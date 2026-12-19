import { firebaseConfig } from "./firebase-config.js";
import { connectCloud } from "./firebase-sync.js";
import { renderCloudCard, authErrorMessage } from "./src/auth-ui.js";
import {
  initial,
  normalizeState,
  localDate,
  activeDate,
  pct,
  bookPct,
  coursePct,
  bookStatus,
  courseStatus,
  contributed,
  calculateGrowthStats,
  calculateWeekPages,
  calculateWeekHours,
  calculateNextForecast,
} from "./src/model.js";
import { L } from "./src/i18n.js";
import { normalizeProfile, photoFromFile } from "./src/profile.js";
import { renderProfileCard } from "./src/profile-ui.js";
import { createXlsx } from "./src/xlsx.js";

const KEY = "meu-plano-2027-v1";
let hadLocalData = false;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = normalizeState(JSON.parse(raw));
      hadLocalData = true;
      return saved;
    }
  } catch (e) {
    console.warn("Saved data could not be loaded", e);
  }
  return initial();
}
let state = load(),
  view = "dashboard",
  filter = "all",
  cloud = null,
  authUser = null,
  authReady = false,
  verificationPending = false,
  migrationPending = false;
let modalReturnFocus = null;
let profilePhotoDraft;
const el = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const safeUrl = (s) => {
  try {
    const u = new URL(s);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : "id-" + Date.now() + "-" + Math.random().toString(36).slice(2);
const t = (k) => L[state.settings.lang || "pt"][k] || k;
const fmtDate = (d) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Intl.DateTimeFormat(
    state.settings.lang === "en" ? "en-US" : "pt-BR",
    { day: "2-digit", month: "short", timeZone: "UTC" },
  ).format(new Date(Date.UTC(y, m - 1, day)));
};
const growthRecords = () =>
  Array.isArray(state.growthSessions) ? state.growthSessions : [];
const growthStats = () => calculateGrowthStats(growthRecords());
const statusLabel = (kind, s) =>
  kind === "book"
    ? {
        planned: t("plannedStatus"),
        reading: t("readingStatusValue"),
        done: t("doneStatus"),
      }[s]
    : {
        planned: t("notStarted"),
        active: t("activeStatus"),
        done: t("completedStatus"),
      }[s];
function persist(sync = true) {
  state.updatedAt = Date.now();
  hadLocalData = true;
  localStorage.setItem(KEY, JSON.stringify(state));
  render();
  if (sync && cloud && authUser) cloud.save(state);
}
function toast(msg) {
  const box = el("toast");
  box.textContent = msg;
  box.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove("show"), 2600);
}
function percentBar(n, green = false) {
  return `<div class="progress ${green ? "green" : ""}"><span style="width:${pct(n)}%"></span></div>`;
}
const weekPages = () => calculateWeekPages(state.sessions, activeDate());
const weekHours = () =>
  calculateWeekHours(state.studySessions || [], activeDate());
const nextForecast = () =>
  calculateNextForecast(state.books, state.settings.goal, activeDate());
function renderChrome() {
  const name = state.settings.name?.trim() || "";
  const displayName = name || t("profilePlaceholder");
  const initials = name
    ? name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("")
    : "";
  document.body.dataset.theme = state.settings.theme || "dark";
  document.documentElement.lang = state.settings.lang === "en" ? "en" : "pt-BR";
  document.title =
    state.settings.lang === "en"
      ? "My Study Plan 2027"
      : "Meu Plano de Estudos 2027";
  el("brand-name").textContent = displayName;
  el("profile-name").textContent = displayName;
  for (const id of ["brand-avatar", "sidebar-avatar", "mobile-avatar"]) {
    const target = el(id);
    const picture = state.settings.profile?.photo;
    if (picture) {
      const img = document.createElement("img");
      img.src = picture;
      img.alt = displayName;
      img.className = "profile-photo";
      target.replaceChildren(img);
    } else if (initials) {
      const span = document.createElement("span");
      span.textContent = initials;
      target.replaceChildren(span);
    } else {
      const image = document.createElement("img");
      image.src = "avatar-placeholder.svg";
      image.alt = "";
      target.replaceChildren(image);
    }
  }
  document
    .querySelector(".nav")
    .setAttribute(
      "aria-label",
      state.settings.lang === "en" ? "Navigation" : "Navegação",
    );
  document
    .querySelector('[data-control="theme"]')
    .setAttribute(
      "aria-label",
      state.settings.lang === "en" ? "Theme" : "Tema",
    );
  document
    .querySelector('[data-control="language"]')
    .setAttribute(
      "aria-label",
      state.settings.lang === "en" ? "Language" : "Idioma",
    );
  document
    .querySelectorAll("[data-i18n]")
    .forEach((x) => (x.textContent = t(x.dataset.i18n)));
  document.querySelectorAll(".nav-item").forEach((x) => {
    const active = x.dataset.view === view;
    x.classList.toggle("active", active);
    if (active) x.setAttribute("aria-current", "page");
    else x.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-theme-choice]").forEach((x) => {
    const active = x.dataset.themeChoice === state.settings.theme;
    x.classList.toggle("active", active);
    x.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-lang-choice]").forEach((x) => {
    const active = x.dataset.langChoice === state.settings.lang;
    x.classList.toggle("active", active);
    x.setAttribute("aria-pressed", String(active));
  });
  el("today-label").textContent = new Intl.DateTimeFormat(
    state.settings.lang === "en" ? "en-US" : "pt-BR",
    { day: "numeric", month: "long", year: "numeric" },
  ).format(new Date());
  el("brand-subtitle").textContent =
    state.settings.lang === "en"
      ? "Personal plan · 2027"
      : "Plano pessoal · 2027";
  el("sync-label").textContent = authUser
    ? verificationPending
      ? t("verifyPending")
      : migrationPending
        ? t("migrationPending")
        : t("cloudOnline")
    : t("cloudLocal");
  el("auth-banner").hidden = !authReady || Boolean(authUser) || !firebaseConfig;
}
function renderDashboard() {
  const booksDone = state.books.filter((b) => bookStatus(b) === "done").length,
    coursesActive = state.courses.filter(
      (c) => courseStatus(c) === "active",
    ).length,
    weekly = weekPages(),
    hours = weekHours(),
    weeklyTarget = Math.max(0, Number(state.settings.goal) || 0) * 5;
  const shown = [
    ...state.books.map((b) => ({
      ...b,
      kind: "book",
      p: bookPct(b),
      s: bookStatus(b),
    })),
    ...state.courses.map((c) => ({
      ...c,
      kind: "course",
      p: coursePct(c),
      s: courseStatus(c),
    })),
  ].filter((x) => filter === "all" || x.kind === filter || x.s === filter);
  const counts = {
    done: booksDone,
    reading: state.books.filter((b) => bookStatus(b) === "reading").length,
    planned: state.books.filter((b) => bookStatus(b) === "planned").length,
  };
  const total = state.books.length || 1;
  const a = (counts.done / total) * 100,
    b = (counts.reading / total) * 100;
  const forecast = nextForecast();
  const labels = L[state.settings.lang].weekdays.split(",");
  const base = new Date(activeDate() + "T12:00:00");
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    const key = localDate(d);
    daily.push({
      day: labels[d.getDay()],
      pages: state.sessions
        .filter((s) => s.date === key)
        .reduce((n, s) => n + Number(s.pages || 0), 0),
    });
  }
  const max = Math.max(3, ...daily.map((x) => x.pages));
  const firstName = state.settings.name?.trim().split(/\s+/)[0];
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("hello")}${firstName ? `, ${esc(firstName)}` : ""}.</h1><p>${t("intro")}</p></div><div class="actions"><button class="btn ghost" data-action="${state.courses.length ? "study" : "course"}">${t(state.courses.length ? "logStudy" : "addCourse")}</button><button class="btn primary" data-action="${state.books.length ? "reading" : "book"}">${t(state.books.length ? "logReading" : "addBook")}</button></div></div>
<section class="grid-kpi"><div class="card kpi"><div class="label">${t("booksPlanned")}</div><div class="value">${state.books.length}</div><div class="detail">${t("bookList")}</div></div><div class="card kpi"><div class="label">${t("booksDone")}</div><div class="value">${booksDone}</div><div class="detail">${t("booksDoneSub")}</div></div><div class="card kpi"><div class="label">${t("coursesActive")}</div><div class="value">${coursesActive}</div><div class="detail">${t("coursesSub")}</div></div><div class="card kpi"><div class="label">${t("hoursWeek")}</div><div class="value">${new Intl.NumberFormat(state.settings.lang === "en" ? "en-US" : "pt-BR", { maximumFractionDigits: 1 }).format(hours)} h</div><div class="detail">${t("historyIntro")}</div></div></section>
<section class="card goal-strip"><div class="goal-copy"><strong>${t("weeklyGoal")}</strong><small>${Number(state.settings.goal) || 3} ${state.settings.lang === "en" ? "pages per weekday" : "páginas por dia útil"}</small></div><div class="goal-track">${percentBar(weeklyTarget ? (weekly / weeklyTarget) * 100 : 0, true)}</div><div class="goal-num">${weekly} / ${weeklyTarget} <small>${t("pages")}</small></div></section>
<div class="dashboard-grid"><section class="card panel"><div class="panel-header"><div><h2>${t("progress")}</h2><p>${t("progressSub")}</p></div><span class="badge">${shown.length} ${t("items")}</span></div><div class="filters">${[
    ["all", t("all")],
    ["book", t("books")],
    ["course", t("courses")],
    ["reading", t("reading")],
    ["done", t("done")],
  ]
    .map(
      ([id, label]) =>
        `<button class="chip ${filter === id ? "active" : ""}" data-filter="${id}">${label}</button>`,
    )
    .join(
      "",
    )}</div><div class="item-list">${shown.length ? shown.map((x) => `<div class="item-row"><div class="item-main"><strong>${esc(x.title)}${x.kind === "course" ? ` <span>· ${esc(x.provider)}</span>` : ""}</strong><span class="pct">${x.p}%</span></div>${percentBar(x.p, x.s === "done")}<div class="item-sub"><span>${x.kind === "book" ? (x.total ? `${x.current} / ${x.total} ${t("pages")}` : t("noPages")) : `${t("progressPercent")}: ${x.p}%`}</span><span class="status-dot ${x.s}">${statusLabel(x.kind, x.s)}</span></div></div>`).join("") : `<div class="chart-empty">${t("emptyList")}</div>`}</div></section>
<div class="stack"><section class="card panel"><div class="panel-header"><div><h2>${t("readingStatus")}</h2><p>${t("readingStatusSub")}</p></div></div><div class="donut-layout"><div class="donut" style="background:${state.books.length ? `conic-gradient(var(--green) 0 ${a}%,var(--blue) ${a}% ${a + b}%,var(--gold) ${a + b}% 100%)` : "var(--track)"}"><div class="donut-inner"><strong>${state.books.length}</strong><small>${t("books")}</small></div></div><div class="legend"><div class="legend-row"><i class="swatch" style="background:var(--green)"></i>${t("finished")}<strong>${counts.done}</strong></div><div class="legend-row"><i class="swatch" style="background:var(--blue)"></i>${t("inProgress")}<strong>${counts.reading}</strong></div><div class="legend-row"><i class="swatch" style="background:var(--gold)"></i>${t("toRead")}<strong>${counts.planned}</strong></div></div></div></section>
<section class="card panel"><div class="panel-header"><div><h2>${t("readingRhythm")}</h2><p>${t("rhythmSub")}</p></div></div><div class="bar-chart">${daily.map((d) => `<div class="bar-wrap"><div class="bar-value">${d.pages || ""}</div><div class="bar"><span style="height:${Math.max(3, (d.pages / max) * 100)}%"></span></div><small>${d.day}</small></div>`).join("")}</div></section>
<section class="card panel"><div class="panel-header"><div><h2>${t("forecast")}</h2><p>${t("forecastSub")}</p></div></div><div class="forecast">${forecast ? `${t("forecastText")}<strong>${esc(forecast.title)}</strong>${fmtDate(forecast.date)} · ${forecast.left} ${t("pages")}` : t("forecastEmpty")}</div></section></div></div>`;
}
function renderBooks() {
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("myBooks")}</h1><p>${t("booksIntro")}</p></div><div class="actions"><button class="btn primary" data-action="book">${t("addBook")}</button></div></div>${state.books.length ? `<div class="content-grid">${state.books.map((b) => `<div class="card entry-card"><div class="topline"><div><h3>${esc(b.title)}</h3><p>${b.author ? `${esc(b.author)} · ` : ""}${t(b.format === "digital" ? "digitalBook" : "physicalBook")}</p></div><span class="badge">${statusLabel("book", bookStatus(b))}</span></div><div class="barline">${percentBar(bookPct(b), bookStatus(b) === "done")}<div class="bottomline"><span>${b.total ? `${b.current} / ${b.total} ${t("pages")}` : t("noPages")}</span><strong>${bookPct(b)}%</strong></div></div><div class="actionline"><button class="small-btn" data-action="reading" data-id="${esc(b.id)}">+ ${t("register")}</button><button class="small-btn" data-action="book" data-id="${esc(b.id)}">${t("edit")}</button>${safeUrl(b.link) ? `<a class="small-btn" href="${esc(safeUrl(b.link))}" target="_blank" rel="noopener">${t("link")} ↗</a>` : ""}</div></div>`).join("")}</div>` : `<div class="card empty"><strong>${t("noBooks")}</strong>${t("noBooksSub")}</div>`}`;
}
function renderGrowthPreview() {
  const s = growthStats();
  return `<section class="card growth-preview"><div><strong>${t("growthDashboard")}</strong><small>${t("growthDashboardSub")} ${s.participated} / ${s.meetings} ${t("growthMeetings").toLowerCase()}.</small></div><button class="btn ghost" data-view="growth">${t("growth")} ↗</button></section>`;
}
function renderGrowth() {
  const s = growthStats(),
    rate = s.meetings ? Math.round((s.participated / s.meetings) * 100) : 0,
    all = [...growthRecords()].sort(
      (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
    );
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("growthTitle")}</h1><p>${t("growthIntro")}</p></div><div class="actions"><button class="btn primary" data-action="growth-entry">${t("growthAdd")}</button></div></div><section class="card growth-intro"><div class="kicker">${t("growthFocus")}</div><h2>${t("growthDashboard")}</h2><p>${t("growthFocusText")}</p></section><div class="growth-grid"><div class="card growth-metric"><small>${t("growthMeetings")}</small><strong>${s.meetings}</strong></div><div class="card growth-metric"><small>${t("growthParticipation")}</small><strong>${rate}%</strong><small>${s.participated} / ${s.meetings}</small></div><div class="card growth-metric"><small>${t("growthQuestions")}</small><strong>${s.questions}</strong></div><div class="card growth-metric"><small>${t("growthPoints")}</small><strong>${s.points}</strong></div></div><section class="card goal-strip"><div class="goal-copy"><strong>${t("growthGoal")}</strong><small>${t("growthGoalHint")}</small></div><div class="goal-track">${percentBar(rate, true)}</div><div class="goal-num">${rate}%</div></section><div class="growth-plan"><section class="card"><h2>${t("growthPlan")}</h2><ul class="growth-checklist"><li>${t("growthBefore")}</li><li>${t("growthDuring")}</li><li>${t("growthAfter")}</li></ul></section><section class="card"><h2>${t("growthPractice")}</h2><p>${all.find((x) => x.nextStep)?.nextStep ? esc(all.find((x) => x.nextStep).nextStep) : t("growthFocusText")}</p></section></div><section class="card growth-log"><div class="panel-header"><h2>${t("growthLog")}</h2><button class="btn ghost" data-action="growth-entry">${t("growthAdd")}</button></div>${all.length ? all.map((x) => `<div class="growth-entry"><div><strong>${esc(x.meeting)}</strong><small>${fmtDate(x.date)} · ${contributed(x) ? t("growthYouParticipated") : t("growthNoParticipation")}</small>${x.note ? `<small>${esc(x.note)}</small>` : ""}<div class="growth-tags">${x.spoke ? `<span class="growth-tag">${t("growthSpoke")}</span>` : ""}${x.asked ? `<span class="growth-tag">${t("growthAsked")}</span>` : ""}${x.highlighted ? `<span class="growth-tag">${t("growthHighlighted")}</span>` : ""}${x.assertive ? `<span class="growth-tag">${t("growthAssertive")}</span>` : ""}</div></div><button class="small-btn" data-action="growth-entry" data-id="${esc(x.id)}">${t("edit")}</button></div>`).join("") : `<div class="chart-empty">${t("growthEmpty")}</div>`}</section>`;
}
function renderCourses() {
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("myCourses")}</h1><p>${t("coursesIntro")}</p></div><div class="actions"><button class="btn primary" data-action="course">${t("addCourse")}</button></div></div>${state.courses.length ? `<div class="content-grid">${state.courses.map((c) => `<div class="card entry-card"><div class="topline"><div><h3>${esc(c.title)}</h3><p>${esc(c.provider)}</p></div><span class="badge">${statusLabel("course", courseStatus(c))}</span></div><div class="barline">${percentBar(coursePct(c), courseStatus(c) === "done")}<div class="bottomline"><span>${t("progressPercent")}</span><strong>${coursePct(c)}%</strong></div></div><div class="actionline"><button class="small-btn" data-action="study" data-id="${esc(c.id)}">+ ${t("register")}</button><button class="small-btn" data-action="course" data-id="${esc(c.id)}">${t("edit")}</button>${safeUrl(c.link) ? `<a class="small-btn" href="${esc(safeUrl(c.link))}" target="_blank" rel="noopener">${t("link")} ↗</a>` : ""}</div></div>`).join("")}</div>` : `<div class="card empty"><strong>${t("noCourses")}</strong>${t("noCoursesSub")}</div>`}`;
}
function renderHistory() {
  const sessions = [
    ...state.sessions.map((s) => ({ ...s, kind: "reading" })),
    ...(state.studySessions || []).map((s) => ({ ...s, kind: "study" })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("latest")}</h1><p>${t("historyIntro")}</p></div><div class="actions"><button class="btn ghost" data-action="study">${t("logStudy")}</button><button class="btn primary" data-action="reading">${t("logReading")}</button></div></div>${
    sessions.length
      ? `<div class="history-list">${sessions
          .map((s) => {
            const item =
              s.kind === "reading"
                ? state.books.find((x) => x.id === s.bookId)
                : state.courses.find((x) => x.id === s.courseId);
            return `<div class="card history-row"><span class="history-date">${fmtDate(s.date)}</span><span class="history-desc"><strong>${esc(item?.title || t(s.kind === "reading" ? "book" : "course"))}</strong>${s.note ? `<small>${esc(s.note)}</small>` : ""}</span><span class="history-pages">${s.kind === "reading" ? `+${s.pages} ${t("pages")}` : `${new Intl.NumberFormat(state.settings.lang === "en" ? "en-US" : "pt-BR", { maximumFractionDigits: 1 }).format(s.minutes / 60)} h`}</span><button class="small-btn" data-action="${s.kind === "reading" ? "delete-session" : "delete-study"}" data-id="${esc(s.id)}" aria-label="${t("delete")}">×</button></div>`;
          })
          .join("")}</div>`
      : `<div class="card empty"><strong>${t("noHistory")}</strong>${t("noHistorySub")}</div>`
  }`;
}
function renderSettings() {
  return `<div class="page-head"><div><div class="kicker">${t("eyebrow")}</div><h1>${t("settingsTitle")}</h1><p>${t("settingsIntro")}</p></div></div><div class="settings-grid">${renderProfileCard(state.settings, t, esc)}<section class="card settings-block"><h2>${t("dailyGoal")}</h2><p>${t("dailyGoalHint")}</p><form id="goal-form"><div class="field"><label for="goal-input">${t("pages")}</label><input id="goal-input" type="number" min="1" max="100" value="${Number(state.settings.goal) || 3}" required></div><button class="btn primary">${t("save")}</button></form></section>${renderCloudCard({ t, esc, user: authUser, config: firebaseConfig, verificationPending, migrationPending })}<section class="card settings-block"><h2>${t("backup")}</h2><p>${t("backupIntro")}</p><div class="actions"><button class="btn" data-action="export">${t("export")}</button><button class="btn ghost" data-action="export-xlsx">${t("exportXlsx")}</button><button class="btn ghost" data-action="import">${t("import")}</button></div><input id="import-file" type="file" accept="application/json,.json" hidden></section></div>`;
}
function render() {
  renderChrome();
  el("view").innerHTML =
    {
      dashboard: renderDashboard,
      books: renderBooks,
      courses: renderCourses,
      growth: renderGrowth,
      history: renderHistory,
      settings: renderSettings,
    }[view]() + (view === "dashboard" ? renderGrowthPreview() : "");
}
function modal(title, body, onSubmit, { remove = null } = {}) {
  modalReturnFocus = document.activeElement;
  el("modal-root").innerHTML =
    `<div class="modal-overlay"><form class="modal" id="modal-form" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><h2 id="dialog-title">${title}</h2><button type="button" class="close-btn" data-close aria-label="${t("cancel")}">×</button></div>${body}<div class="modal-actions">${remove ? `<button type="button" class="btn danger" id="modal-delete">${t("delete")}</button>` : ""}<button type="button" class="btn ghost" data-close>${t("cancel")}</button><button class="btn primary">${t("save")}</button></div></form></div>`;
  const form = el("modal-form");
  form.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
    }
    if (event.key !== "Tab") return;
    const focusable = [
      ...form.querySelectorAll(
        "button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]",
      ),
    ];
    if (!focusable.length) return;
    const first = focusable[0],
      last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    onSubmit(new FormData(form));
  });
  form
    .querySelectorAll("[data-close]")
    .forEach((x) => (x.onclick = closeModal));
  if (remove) el("modal-delete").onclick = remove;
  el("modal-root")
    .querySelector(".modal-overlay")
    .addEventListener("click", (e) => {
      if (e.target.classList.contains("modal-overlay")) closeModal();
    });
  form.querySelector("input,select,textarea")?.focus();
}
function closeModal() {
  el("modal-root").innerHTML = "";
  if (modalReturnFocus?.isConnected) modalReturnFocus.focus();
  modalReturnFocus = null;
}
function field(name, label, value = "", type = "text", extra = "") {
  return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
}
function selectField(name, label, value, options) {
  return `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">${options.map(([v, l]) => `<option value="${v}" ${v === value ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
}
function openBook(id) {
  const b = state.books.find((x) => x.id === id),
    obj = b || {
      title: "",
      author: "",
      format: "physical",
      total: 0,
      current: 0,
      status: "planned",
      notes: "",
      link: "",
    };
  modal(
    t("bookForm"),
    `${field("title", t("title"), obj.title, "text", 'required maxlength="180"')}${field("author", t("author"), obj.author)}${selectField(
      "format",
      t("bookFormat"),
      obj.format || "physical",
      [
        ["physical", t("physicalBook")],
        ["digital", t("digitalBook")],
      ],
    )}<div class="form-grid">${field("total", t("totalPages"), obj.total || "", "number", 'min="0"')}${field("current", t("currentPage"), obj.current || 0, "number", 'min="0"')}</div>${selectField(
      "status",
      t("status"),
      obj.status,
      [
        ["planned", t("plannedStatus")],
        ["reading", t("readingStatusValue")],
        ["done", t("doneStatus")],
      ],
    )}${field("link", t("link"), obj.link, "url")}<div class="field"><label for="f-notes">${t("notes")}</label><textarea id="f-notes" name="notes">${esc(obj.notes)}</textarea></div>`,
    (f) => {
      const total = Number(f.get("total") || 0),
        current = Number(f.get("current") || 0);
      if (total < 0 || current < 0 || (total && current > total)) {
        toast(t("invalid"));
        return;
      }
      const data = {
        id: b?.id || uid(),
        title: String(f.get("title")).trim(),
        author: String(f.get("author")).trim(),
        format: String(f.get("format")) === "digital" ? "digital" : "physical",
        total,
        current,
        status: String(f.get("status")),
        link: String(f.get("link")).trim(),
        notes: String(f.get("notes")).trim(),
      };
      if (!data.title) return;
      if (data.status === "done" && total) data.current = total;
      if (b) Object.assign(b, data);
      else state.books.push(data);
      closeModal();
      persist();
      toast(t("saved"));
    },
    {
      remove: b
        ? () => {
            if (confirm(t("confirmDelete"))) {
              state.books = state.books.filter((x) => x.id !== b.id);
              state.sessions = state.sessions.filter((x) => x.bookId !== b.id);
              closeModal();
              persist();
              toast(t("deleted"));
            }
          }
        : null,
    },
  );
}
function openCourse(id) {
  const c = state.courses.find((x) => x.id === id),
    obj = c || {
      title: "",
      provider: "",
      progress: 0,
      status: "planned",
      notes: "",
      link: "",
    };
  modal(
    t("courseForm"),
    `${field("title", t("title"), obj.title, "text", 'required maxlength="180"')}${field("provider", t("provider"), obj.provider)}<div class="form-grid">${field("progress", t("progressPercent"), obj.progress, "number", 'min="0" max="100"')}${selectField(
      "status",
      t("status"),
      obj.status,
      [
        ["planned", t("notStarted")],
        ["active", t("activeStatus")],
        ["done", t("completedStatus")],
      ],
    )}</div>${field("link", t("link"), obj.link, "url")}<div class="field"><label for="f-notes">${t("notes")}</label><textarea id="f-notes" name="notes">${esc(obj.notes)}</textarea></div>`,
    (f) => {
      const progress = Number(f.get("progress"));
      if (progress < 0 || progress > 100) {
        toast(t("invalid"));
        return;
      }
      const data = {
        id: c?.id || uid(),
        title: String(f.get("title")).trim(),
        provider: String(f.get("provider")).trim(),
        progress: progress || 0,
        status: String(f.get("status")),
        link: String(f.get("link")).trim(),
        notes: String(f.get("notes")).trim(),
      };
      if (!data.title) return;
      if (data.status === "done") data.progress = 100;
      if (c) Object.assign(c, data);
      else state.courses.push(data);
      closeModal();
      persist();
      toast(t("saved"));
    },
    {
      remove: c
        ? () => {
            if (confirm(t("confirmDelete"))) {
              state.courses = state.courses.filter((x) => x.id !== c.id);
              state.studySessions = state.studySessions.filter(
                (x) => x.courseId !== c.id,
              );
              closeModal();
              persist();
              toast(t("deleted"));
            }
          }
        : null,
    },
  );
}
function openReading(id) {
  if (!state.books.length) {
    openBook();
    return;
  }
  const date = activeDate();
  modal(
    t("readingForm"),
    `${selectField(
      "bookId",
      t("chooseBook"),
      id || state.books[0].id,
      state.books.map((b) => [b.id, b.title]),
    )}<div class="form-grid">${field("date", t("date"), date, "date", "required")}${field("pages", t("pagesRead"), "3", "number", 'min="1" required')}</div><div class="field"><label for="f-note">${t("readingNote")}</label><textarea id="f-note" name="note"></textarea></div>`,
    (f) => {
      const b = state.books.find((x) => x.id === f.get("bookId")),
        pages = Number(f.get("pages")),
        date = String(f.get("date"));
      if (
        !b ||
        !Number.isInteger(pages) ||
        pages < 1 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        (b.total && b.current + pages > b.total)
      ) {
        toast(t("invalid"));
        return;
      }
      state.sessions.push({
        id: uid(),
        bookId: b.id,
        date,
        pages,
        note: String(f.get("note")).trim(),
      });
      b.current += pages;
      b.status = b.total && b.current >= b.total ? "done" : "reading";
      closeModal();
      persist();
      toast(t("saved"));
    },
  );
}
function openStudy(id) {
  if (!state.courses.length) {
    openCourse();
    return;
  }
  modal(
    t("studyForm"),
    `${selectField(
      "courseId",
      t("chooseCourse"),
      id || state.courses[0].id,
      state.courses.map((c) => [c.id, c.title]),
    )}<div class="form-grid">${field("date", t("date"), activeDate(), "date", "required")}${field("hours", t("studyHours"), "1", "number", 'min="0.25" max="24" step="0.25" required')}</div><div class="field"><label for="f-note">${t("studyNote")}</label><textarea id="f-note" name="note"></textarea></div>`,
    (f) => {
      const c = state.courses.find((x) => x.id === f.get("courseId")),
        hours = Number(f.get("hours")),
        date = String(f.get("date"));
      if (
        !c ||
        !Number.isFinite(hours) ||
        hours < 0.25 ||
        hours > 24 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ) {
        toast(t("invalid"));
        return;
      }
      state.studySessions ||= [];
      state.studySessions.push({
        id: uid(),
        courseId: c.id,
        date,
        minutes: Math.round(hours * 60),
        note: String(f.get("note")).trim(),
      });
      if (c.status === "planned") c.status = "active";
      closeModal();
      persist();
      toast(t("saved"));
    },
  );
}
function openGrowth(id) {
  const entry = growthRecords().find((x) => x.id === id),
    x = entry || {
      meeting: "",
      date: activeDate(),
      spoke: false,
      asked: false,
      highlighted: false,
      assertive: false,
      note: "",
      nextStep: "",
    };
  const check = (key, label) =>
    `<label class="check-option"><input type="checkbox" name="${key}" ${x[key] ? "checked" : ""}><span>${label}</span></label>`;
  modal(
    entry ? t("growthEdit") : t("growthRecord"),
    `${field("meeting", t("growthMeeting"), x.meeting, "text", 'required maxlength="180"')}${field("date", t("date"), x.date, "date", 'required min="2027-01-01" max="2027-12-31"')}<div class="check-grid">${check("spoke", t("growthSpoke"))}${check("asked", t("growthAsked"))}${check("highlighted", t("growthHighlighted"))}${check("assertive", t("growthAssertive"))}</div><div class="field"><label for="f-note">${t("growthWhat")}</label><textarea id="f-note" name="note">${esc(x.note)}</textarea></div><div class="field"><label for="f-nextStep">${t("growthNext")}</label><textarea id="f-nextStep" name="nextStep">${esc(x.nextStep)}</textarea></div>`,
    (f) => {
      const meeting = String(f.get("meeting") || "").trim(),
        date = String(f.get("date") || "");
      if (
        !meeting ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        date < "2027-01-01" ||
        date > "2027-12-31"
      ) {
        toast(t("invalid"));
        return;
      }
      const data = {
        id: entry?.id || uid(),
        meeting,
        date,
        spoke: f.has("spoke"),
        asked: f.has("asked"),
        highlighted: f.has("highlighted"),
        assertive: f.has("assertive"),
        note: String(f.get("note") || "").trim(),
        nextStep: String(f.get("nextStep") || "").trim(),
      };
      state.growthSessions ||= [];
      if (entry) Object.assign(entry, data);
      else state.growthSessions.push(data);
      closeModal();
      persist();
      toast(t("saved"));
    },
    {
      remove: entry
        ? () => {
            if (confirm(t("confirmDelete"))) {
              state.growthSessions = state.growthSessions.filter(
                (y) => y.id !== entry.id,
              );
              closeModal();
              persist();
              toast(t("deleted"));
            }
          }
        : null,
    },
  );
}
async function signIn() {
  if (!cloud) {
    toast(t("cloudError"));
    return;
  }
  try {
    await cloud.signIn();
  } catch (e) {
    console.error(e);
    toast(t("cloudError"));
  }
}
function openEmailAuth(mode) {
  const signup = mode === "signup";
  modal(
    signup ? t("signUpHere") : t("emailSignIn"),
    `<p>${t(signup ? "signUpHint" : "emailSignInHint")}</p>${field("email", t("authEmail"), "", "email", 'required autocomplete="email"')}${field("password", t("authPassword"), "", "password", `required minlength="6" autocomplete="${signup ? "new-password" : "current-password"}"`)}${signup ? field("confirm", t("authConfirm"), "", "password", 'required minlength="6" autocomplete="new-password"') : `<button type="button" class="text-button" data-action="email-reset">${t("forgotPassword")}</button>`}<p class="form-error" id="auth-form-error" role="alert" hidden></p>`,
    async (data) => {
      const email = String(data.get("email") || "").trim();
      const password = String(data.get("password") || "");
      const errorBox = el("auth-form-error");
      if (signup && password !== data.get("confirm")) {
        errorBox.textContent = t("authPasswordMismatch");
        errorBox.hidden = false;
        return;
      }
      const button = el("modal-form").querySelector(
        'button[type="submit"], .modal-actions .primary',
      );
      button.disabled = true;
      try {
        if (signup) await cloud.signUp(email, password);
        else await cloud.signInEmail(email, password);
        closeModal();
        if (signup) {
          view = "settings";
          render();
          toast(t("verifySent"));
        }
      } catch (error) {
        errorBox.textContent = authErrorMessage(error, t);
        errorBox.hidden = false;
      } finally {
        if (button.isConnected) button.disabled = false;
      }
    },
  );
  el("modal-form").querySelector(".modal-actions .primary").textContent = t(
    signup ? "createAccount" : "emailSignIn",
  );
}
function openEmailReset() {
  modal(
    t("forgotPassword"),
    `${field("email", t("authEmail"), "", "email", 'required autocomplete="email"')}<p class="form-error" id="auth-form-error" role="alert" hidden></p>`,
    async (data) => {
      try {
        await cloud.resetPassword(String(data.get("email") || "").trim());
        closeModal();
        toast(t("resetSent"));
      } catch (error) {
        const box = el("auth-form-error");
        box.textContent = authErrorMessage(error, t);
        box.hidden = false;
      }
    },
  );
  el("modal-form").querySelector(".modal-actions .primary").textContent =
    t("sendReset");
}
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "meu-plano-2027.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportXlsx() {
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(createXlsx(state));
    a.download = "meu-plano-2027.xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (error) {
    console.error(error);
    toast(t("exportError"));
  }
}
function showProfilePhotoPreview() {
  const target = el("profile-photo-preview");
  if (!target) return;
  const photo =
    profilePhotoDraft === undefined
      ? state.settings.profile?.photo
      : profilePhotoDraft;
  if (photo) {
    const image = document.createElement("img");
    image.src = photo;
    image.alt = t("profilePhoto");
    target.replaceChildren(image);
  } else {
    const initials = (state.settings.name || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
    if (initials) {
      const span = document.createElement("span");
      span.textContent = initials;
      target.replaceChildren(span);
    } else {
      const image = document.createElement("img");
      image.src = "avatar-placeholder.svg";
      image.alt = "";
      target.replaceChildren(image);
    }
  }
  const remove = document.querySelector('[data-action="profile-photo-remove"]');
  if (remove) remove.disabled = !photo;
}
function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const x = JSON.parse(reader.result);
      if (
        !Array.isArray(x.books) ||
        !Array.isArray(x.courses) ||
        !Array.isArray(x.sessions) ||
        !x.settings
      )
        throw Error("schema");
      if (!confirm(t("sureImport"))) return;
      state = normalizeState(x);
      state.settings.theme ||= "dark";
      state.settings.lang ||= "pt";
      persist();
      toast(t("imported"));
    } catch {
      toast(t("invalidFile"));
    }
  };
  reader.readAsText(file);
}
document.addEventListener("click", async (e) => {
  const themeChoice = e.target.closest("[data-theme-choice]");
  if (themeChoice) {
    state.settings.theme = themeChoice.dataset.themeChoice;
    persist();
    return;
  }
  const langChoice = e.target.closest("[data-lang-choice]");
  if (langChoice) {
    state.settings.lang = langChoice.dataset.langChoice;
    persist();
    return;
  }
  const nav = e.target.closest("[data-view]");
  if (nav) {
    view = nav.dataset.view;
    if (view !== "settings") profilePhotoDraft = undefined;
    render();
    window.scrollTo(0, 0);
    return;
  }
  const chip = e.target.closest("[data-filter]");
  if (chip) {
    filter = chip.dataset.filter;
    render();
    return;
  }
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const id = b.dataset.id;
  switch (b.dataset.action) {
    case "book":
      openBook(id);
      break;
    case "course":
      openCourse(id);
      break;
    case "growth-entry":
      openGrowth(id);
      break;
    case "reading":
      openReading(id);
      break;
    case "study":
      openStudy(id);
      break;
    case "delete-session":
      if (confirm(t("confirmDelete"))) {
        const s = state.sessions.find((x) => x.id === id),
          book = state.books.find((x) => x.id === s?.bookId);
        if (book) {
          book.current = Math.max(0, book.current - s.pages);
          if (
            book.status === "done" &&
            (!book.total || book.current < book.total)
          )
            book.status = "reading";
        }
        state.sessions = state.sessions.filter((x) => x.id !== id);
        persist();
        toast(t("deleted"));
      }
      break;
    case "delete-study":
      if (confirm(t("confirmDelete"))) {
        state.studySessions = state.studySessions.filter((x) => x.id !== id);
        persist();
        toast(t("deleted"));
      }
      break;
    case "export":
      exportData();
      break;
    case "export-xlsx":
      exportXlsx();
      break;
    case "profile-photo-remove":
      profilePhotoDraft = "";
      showProfilePhotoPreview();
      break;
    case "profile-photo-choose":
      el("profile-photo-input").click();
      break;
    case "import":
      el("import-file").click();
      break;
    case "signin":
      await signIn();
      break;
    case "email-signin":
      openEmailAuth("signin");
      break;
    case "email-signup":
      openEmailAuth("signup");
      break;
    case "email-reset":
      openEmailReset();
      break;
    case "verify-resend":
      try {
        await cloud?.resendVerification();
        toast(t("verifySent"));
      } catch (error) {
        toast(authErrorMessage(error, t));
      }
      break;
    case "verify-refresh":
      try {
        await cloud?.refreshVerification();
        if (verificationPending) toast(t("verifyStillPending"));
      } catch (error) {
        toast(authErrorMessage(error, t));
      }
      break;
    case "signout":
      await cloud?.signOut();
      break;
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "import-file") importData(e.target.files?.[0]);
  if (e.target.id === "profile-photo-input" && e.target.files?.[0]) {
    try {
      profilePhotoDraft = await photoFromFile(e.target.files[0]);
      showProfilePhotoPreview();
    } catch {
      toast(t("profilePhotoError"));
    }
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "profile-form") {
    e.preventDefault();
    const name = el("profile-name-input").value.trim();
    if (!name) return toast(t("invalid"));
    state.settings.name = name.slice(0, 80);
    const values = Object.fromEntries(
      [
        "birthDate",
        "phone",
        "linkedin",
        "portfolio",
        "github",
        "instagram",
      ].map((key) => [key, el(`profile-${key}`).value]),
    );
    state.settings.profile = normalizeProfile({
      ...values,
      photo:
        profilePhotoDraft === undefined
          ? state.settings.profile?.photo
          : profilePhotoDraft,
    });
    profilePhotoDraft = undefined;
    persist();
    toast(t("saved"));
    return;
  }
  if (e.target.id === "goal-form") {
    e.preventDefault();
    const n = Number(el("goal-input").value);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      toast(t("invalid"));
      return;
    }
    state.settings.goal = n;
    persist();
    toast(t("saved"));
  }
});
render();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
if (firebaseConfig) {
  connectCloud(firebaseConfig, {
    onAuth: (
      user,
      remote,
      service,
      {
        loadFailed = false,
        verificationPending: pending = false,
        migrationPending: migration = false,
      } = {},
    ) => {
      authUser = user;
      authReady = true;
      verificationPending = pending;
      migrationPending = migration;
      if (pending || migration) {
        view = "settings";
        render();
        return;
      }
      if (loadFailed) {
        render();
        return;
      }
      if (
        user &&
        localStorage.getItem(KEY + "-owner") &&
        localStorage.getItem(KEY + "-owner") !== user.uid
      ) {
        state = initial();
        hadLocalData = false;
        localStorage.setItem(KEY, JSON.stringify(state));
      }
      if (user) localStorage.setItem(KEY + "-owner", user.uid);
      if (user && remote) {
        if (!hadLocalData || (remote.updatedAt || 0) > (state.updatedAt || 0)) {
          state = normalizeState(remote);
          hadLocalData = true;
          localStorage.setItem(KEY, JSON.stringify(state));
        }
        if (Number(remote.version || 0) < 2) {
          state.updatedAt = Math.max(
            Date.now(),
            (state.updatedAt || 0) + 1,
            (remote.updatedAt || 0) + 1,
          );
          localStorage.setItem(KEY, JSON.stringify(state));
          service.save(state);
        } else if (state.updatedAt > remote.updatedAt) service.save(state);
      } else if (user && !remote) service.save(state);
      render();
    },
    onRemote: (remote) => {
      if (remote && (remote.updatedAt || 0) > (state.updatedAt || 0)) {
        state = normalizeState(remote);
        hadLocalData = true;
        if (Number(remote.version || 0) < 2) {
          state.updatedAt = Math.max(Date.now(), (remote.updatedAt || 0) + 1);
          cloud?.save(state);
        }
        localStorage.setItem(KEY, JSON.stringify(state));
        render();
      }
    },
    onError: (e) => console.error(e),
  })
    .then((c) => {
      cloud = c;
    })
    .catch((e) => console.error(e));
}

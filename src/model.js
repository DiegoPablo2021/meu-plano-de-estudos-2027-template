import { emptyProfile, normalizeProfile } from "./profile.js";

export const YEAR = 2027;

export function initial() {
  return {
    version: 2,
    updatedAt: Date.now(),
    settings: {
      name: "",
      goal: 3,
      theme: "dark",
      lang: "pt",
      profile: emptyProfile(),
    },
    books: [],
    courses: [],
    sessions: [],
    studySessions: [],
    growthSessions: [],
  };
}

function hasIds(items) {
  return (
    Array.isArray(items) &&
    items.every(
      (item) => item && typeof item === "object" && typeof item.id === "string",
    )
  );
}

export function normalizeState(input) {
  if (
    !input ||
    typeof input !== "object" ||
    !hasIds(input.books) ||
    !hasIds(input.courses) ||
    !hasIds(input.sessions) ||
    (input.studySessions !== undefined && !hasIds(input.studySessions)) ||
    (input.growthSessions !== undefined && !hasIds(input.growthSessions))
  ) {
    throw new TypeError("Invalid app data");
  }
  const defaults = initial().settings;
  const saved =
    input.settings && typeof input.settings === "object" ? input.settings : {};
  const goal = Number(saved.goal);
  return {
    ...input,
    version: 2,
    books: input.books.map((book) => ({
      ...book,
      total: Math.max(0, Number(book.total) || 0),
      format: book.format === "digital" ? "digital" : "physical",
    })),
    courses: input.courses.map((course) => ({ ...course })),
    settings: {
      ...defaults,
      ...saved,
      profile: normalizeProfile(saved.profile),
      name:
        typeof saved.name === "string" ? saved.name.trim().slice(0, 80) : "",
      goal: Number.isInteger(goal) && goal >= 1 && goal <= 100 ? goal : 3,
      theme: saved.theme === "light" ? "light" : "dark",
      lang: saved.lang === "en" ? "en" : "pt",
    },
    studySessions: input.studySessions ?? [],
    growthSessions: input.growthSessions ?? [],
  };
}

export const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function activeDate(now = new Date()) {
  if (now.getFullYear() < YEAR) return "2027-01-04";
  if (now.getFullYear() > YEAR) return "2027-12-31";
  return localDate(now);
}

export function weekStart(dateStr) {
  const date = new Date(`${dateStr}T12:00:00`);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDate(date);
}

export const pct = (value) => Math.max(0, Math.min(100, Number(value) || 0));
export const bookPct = (book) =>
  book.total > 0
    ? Math.round((100 * Math.min(book.current, book.total)) / book.total)
    : book.status === "done"
      ? 100
      : 0;
export const coursePct = (course) => pct(course.progress);
export const bookStatus = (book) =>
  book.status === "done" || (book.total > 0 && book.current >= book.total)
    ? "done"
    : book.status === "reading" || book.current > 0
      ? "reading"
      : "planned";
export const courseStatus = (course) =>
  course.status === "done" || coursePct(course) === 100
    ? "done"
    : course.status === "active" || coursePct(course) > 0
      ? "active"
      : "planned";

export const contributed = (item) =>
  !!(item.spoke || item.asked || item.highlighted || item.assertive);

export function calculateGrowthStats(records = []) {
  return {
    meetings: records.length,
    participated: records.filter(contributed).length,
    questions: records.filter((item) => item.asked).length,
    points: records.filter((item) => item.highlighted).length,
  };
}

function weekEnd(dateStr) {
  const date = new Date(`${weekStart(dateStr)}T12:00:00`);
  date.setDate(date.getDate() + 7);
  return localDate(date);
}

export function calculateWeekPages(sessions, dateStr) {
  const start = weekStart(dateStr);
  const end = weekEnd(dateStr);
  return sessions
    .filter(
      (item) =>
        item.date >= start && item.date < end && item.date.startsWith("2027-"),
    )
    .reduce((total, item) => total + (Number(item.pages) || 0), 0);
}

export function calculateWeekHours(sessions, dateStr) {
  const start = weekStart(dateStr);
  const end = weekEnd(dateStr);
  return (
    sessions
      .filter(
        (item) =>
          item.date >= start &&
          item.date < end &&
          item.date.startsWith("2027-"),
      )
      .reduce((total, item) => total + (Number(item.minutes) || 0), 0) / 60
  );
}

export function calculateNextForecast(books, dailyGoal, dateStr) {
  const goal = Math.max(1, Number(dailyGoal) || 3);
  const options = books
    .filter((book) => book.total > 0 && book.current < book.total)
    .map((book) => ({ book, left: book.total - book.current }))
    .sort((a, b) => a.left - b.left);
  if (!options.length) return null;
  const chosen = options[0];
  const date = new Date(`${dateStr}T12:00:00`);
  let days = 0;
  while (days < Math.ceil(chosen.left / goal)) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) days++;
  }
  return { title: chosen.book.title, date: localDate(date), left: chosen.left };
}

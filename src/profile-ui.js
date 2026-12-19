export function renderProfileCard(settings, t, esc, fallbackPhoto = "") {
  const profile = settings.profile || {};
  const photo = profile.photo || fallbackPhoto;
  const initials = (settings.name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
  const fields = [
    ["birthDate", "date", "profileBirthDate"],
    ["phone", "tel", "profilePhone"],
    ["linkedin", "url", "profileLinkedIn"],
    ["portfolio", "url", "profilePortfolio"],
    ["github", "url", "profileGitHub"],
    ["instagram", "url", "profileInstagram"],
  ];
  const inputs = fields
    .map(
      ([key, type, label]) =>
        `<div class="field"><label for="profile-${key}">${t(label)}</label><input id="profile-${key}" name="${key}" type="${type}" ${key === "phone" ? 'autocomplete="tel" maxlength="32"' : ""} value="${esc(profile[key] || "")}" placeholder="${type === "url" ? "https://" : ""}"></div>`,
    )
    .join("");
  const links = ["linkedin", "portfolio", "github", "instagram"]
    .filter((key) => profile[key])
    .map(
      (key) =>
        `<a class="profile-link" href="${esc(profile[key])}" target="_blank" rel="noopener noreferrer">${t({ linkedin: "profileLinkedIn", portfolio: "profilePortfolio", github: "profileGitHub", instagram: "profileInstagram" }[key])} ↗</a>`,
    )
    .join("");
  return `<section class="card settings-block profile-card"><h2>${t("profileTitle")}</h2><p>${t("profileIntro")}</p><form id="profile-form"><div class="profile-photo-row"><div class="profile-photo-preview" id="profile-photo-preview">${photo ? `<img src="${esc(photo)}" alt="${t("profilePhoto")}">` : initials ? `<span>${esc(initials)}</span>` : `<img src="avatar-placeholder.svg" alt="">`}</div><div class="profile-photo-controls"><button class="btn ghost profile-upload" type="button" data-action="profile-photo-choose">${t("profilePhotoChoose")}</button><input id="profile-photo-input" type="file" accept="image/jpeg,image/png,image/webp" hidden><button class="btn ghost" type="button" data-action="profile-photo-remove" ${profile.photo ? "" : "disabled"}>${t("profilePhotoRemove")}</button><small>${t("profilePhotoHint")}</small></div></div><div class="profile-fields"><div class="field"><label for="profile-name-input">${t("profileName")}</label><input id="profile-name-input" type="text" maxlength="80" value="${esc(settings.name || "")}" placeholder="${t("profilePlaceholder")}" required></div>${inputs}</div><div class="profile-form-footer"><button class="btn primary">${t("save")}</button><span>${t("profilePrivacy")}</span></div></form>${links ? `<div class="profile-links">${links}</div>` : ""}</section>`;
}

export function renderCloudCard({
  t,
  esc,
  user,
  config,
  verificationPending,
  migrationPending,
  accessDenied,
}) {
  let status = config ? t("cloudLocal") : t("cloudUnavailable");
  if (user)
    status = `${accessDenied ? t("authEmailNotAllowed") : verificationPending ? t("verifyPending") : migrationPending ? t("migrationPending") : t("cloudOnline")} · ${esc(user.email || "")}`;
  let controls;
  if (user && verificationPending) {
    controls = `<div class="actions"><button class="btn primary" data-action="verify-refresh">${t("verifyRefresh")}</button><button class="btn ghost" data-action="verify-resend">${t("verifyResend")}</button><button class="btn ghost" data-action="signout">${t("signOut")}</button></div>`;
  } else if (user) {
    controls = `<div class="actions"><button class="btn ghost" data-action="signout">${t("signOut")}</button></div>`;
  } else {
    const disabled = config ? "" : "disabled";
    controls = `<div class="actions auth-actions"><button class="btn primary" data-action="signin" ${disabled}>${t("signIn")}</button><button class="btn ghost" data-action="email-signin" ${disabled}>${t("emailSignIn")}</button><button class="btn ghost" data-action="email-signup" ${disabled}>${t("signUpHere")}</button></div>`;
  }
  return `<section class="card settings-block"><h2>${t("cloud")}</h2><p>${t("cloudIntro")}</p><div class="cloud-status ${user && !verificationPending && !migrationPending && !accessDenied ? "online" : ""}">${status}</div>${controls}</section>`;
}

export function authErrorMessage(error, t) {
  const key = {
    "auth/email-already-in-use": "authEmailUsed",
    "auth/invalid-email": "authInvalidEmail",
    "auth/weak-password": "authWeakPassword",
    "auth/invalid-credential": "authInvalidCredentials",
    "auth/wrong-password": "authInvalidCredentials",
    "auth/user-not-found": "authInvalidCredentials",
    "auth/too-many-requests": "authTooManyRequests",
    "auth/operation-not-allowed": "authProviderDisabled",
    "app/email-not-allowed": "authEmailNotAllowed",
  }[error?.code];
  return t(key || "cloudError");
}

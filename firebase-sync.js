// Módulos oficiais do Firebase, carregados somente quando firebase-config.js for preenchido.
export async function connectCloud(
  config,
  { onAuth, onRemote, onError },
  options = {},
) {
  const [
    { initializeApp },
    {
      getAuth,
      GoogleAuthProvider,
      onAuthStateChanged,
      signInWithPopup,
      signInWithRedirect,
      signOut,
      createUserWithEmailAndPassword,
      signInWithEmailAndPassword,
      sendEmailVerification,
      sendPasswordResetEmail,
      reload,
      getIdToken,
    },
    {
      initializeFirestore,
      persistentLocalCache,
      persistentMultipleTabManager,
      doc,
      getDoc,
      setDoc,
      onSnapshot,
    },
  ] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js"),
  ]);
  const app = initializeApp(config),
    auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
  let current = null,
    unsubscribe = null,
    timer = null,
    pending = null,
    writable = false;
  const ref = (userId) =>
    options.sharedPlanPath
      ? doc(db, ...options.sharedPlanPath)
      : doc(db, "users", userId, "data", "main");
  const clearPending = () => {
    clearTimeout(timer);
    timer = null;
    pending = null;
  };
  const api = {
    async signIn() {
      const provider = new GoogleAuthProvider();
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        if (
          [
            "auth/popup-blocked",
            "auth/operation-not-supported-in-this-environment",
          ].includes(e.code)
        )
          await signInWithRedirect(auth, provider);
        else throw e;
      }
    },
    async signOut() {
      clearPending();
      await signOut(auth);
    },
    async signUp(email, password) {
      if (
        options.allowedEmails &&
        !options.allowedEmails.includes(email.trim().toLowerCase())
      )
        throw { code: "app/email-not-allowed" };
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      await sendEmailVerification(credential.user);
    },
    async signInEmail(email, password) {
      if (
        options.allowedEmails &&
        !options.allowedEmails.includes(email.trim().toLowerCase())
      )
        throw { code: "app/email-not-allowed" };
      await signInWithEmailAndPassword(auth, email, password);
    },
    async resetPassword(email) {
      await sendPasswordResetEmail(auth, email);
    },
    async resendVerification() {
      if (auth.currentUser && !auth.currentUser.emailVerified)
        await sendEmailVerification(auth.currentUser);
    },
    async refreshVerification() {
      if (!auth.currentUser) return;
      await reload(auth.currentUser);
      await getIdToken(auth.currentUser, true);
      await loadUser(auth.currentUser);
    },
    save(data) {
      if (!current || !current.emailVerified || !writable) return;
      const userId = current.uid;
      pending = structuredClone(data);
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!current || current.uid !== userId || !pending) return;
        const x = pending;
        pending = null;
        try {
          await setDoc(ref(userId), x);
        } catch (e) {
          onError(e);
        }
      }, 500);
    },
  };
  async function loadUser(user) {
    writable = false;
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    if (current?.uid !== user?.uid) clearPending();
    current = user;
    if (!user) {
      onAuth(null, null, api);
      return;
    }
    if (!user.emailVerified) {
      onAuth(user, null, api, { verificationPending: true });
      return;
    }
    if (
      options.allowedEmails &&
      !options.allowedEmails.includes(user.email?.toLowerCase())
    ) {
      onAuth(user, null, api, { accessDenied: true });
      return;
    }
    try {
      const target = ref(user.uid);
      let snap = await getDoc(target);
      if (current?.uid !== user.uid) return;
      if (options.sharedPlanPath && !snap.exists()) {
        if (user.email?.toLowerCase() !== options.migrationEmail) {
          onAuth(user, null, api, { migrationPending: true });
          return;
        }
        const legacy = await getDoc(doc(db, "users", user.uid, "data", "main"));
        if (legacy.exists()) {
          await setDoc(target, legacy.data());
          snap = await getDoc(target);
        }
      }
      if (current?.uid !== user.uid) return;
      writable = true;
      onAuth(user, snap.exists() ? snap.data() : null, api);
      unsubscribe = onSnapshot(
        target,
        (s) => {
          if (s.exists() && !s.metadata.hasPendingWrites) onRemote(s.data());
        },
        onError,
      );
    } catch (e) {
      if (current?.uid !== user.uid) return;
      onError(e);
      onAuth(user, null, api, { loadFailed: true });
    }
  }
  onAuthStateChanged(auth, loadUser, onError);
  return api;
}

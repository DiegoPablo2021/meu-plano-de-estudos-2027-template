// Módulos oficiais do Firebase, carregados somente quando firebase-config.js for preenchido.
export async function connectCloud(config, { onAuth, onRemote, onError }) {
  const [
    { initializeApp },
    {
      getAuth,
      GoogleAuthProvider,
      onAuthStateChanged,
      signInWithPopup,
      signInWithRedirect,
      signOut,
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
    pending = null;
  const ref = (userId) => doc(db, "users", userId, "data", "main");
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
    save(data) {
      if (!current) return;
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
  onAuthStateChanged(
    auth,
    async (user) => {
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
      try {
        const snap = await getDoc(ref(user.uid));
        if (current?.uid !== user.uid) return;
        const remote = snap.exists() ? snap.data() : null;
        onAuth(user, remote, api);
        unsubscribe = onSnapshot(
          ref(user.uid),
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
    },
    onError,
  );
  return api;
}

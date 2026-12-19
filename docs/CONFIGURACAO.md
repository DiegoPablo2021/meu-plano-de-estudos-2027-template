# Configuração do Firebase

O app funciona localmente sem Firebase. Configure as etapas abaixo apenas se quiser login Google, sincronização entre aparelhos e um endereço HTTPS próprio.

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/) e escolha o plano Spark, se quiser permanecer nas cotas gratuitas.
2. Registre um app **Web** no projeto. Copie o objeto `firebaseConfig` fornecido pelo console para [`firebase-config.js`](../firebase-config.js), substituindo `null`.
3. Em **Authentication**, ative o provedor **Google** e escolha o e-mail de suporte do seu próprio projeto. Em **Settings > Authorized domains**, confira se o domínio em que o app será aberto está autorizado.
4. Crie o banco **Cloud Firestore** padrão. Escolha o modo de produção. Não use regras abertas de teste para seus dados pessoais.
5. Instale a [Firebase CLI](https://firebase.google.com/docs/cli), entre em sua conta e publique a partir da pasta do projeto:

```bash
npm ci
npm run check
npm install -g firebase-tools
firebase login
firebase deploy --only hosting,firestore:rules --project SEU_ID_DO_PROJETO
```

O comando de publicação executa `npm run build` automaticamente. Abra o endereço `https://SEU_ID_DO_PROJETO.web.app` e entre com sua conta Google. Use essa mesma conta nos outros aparelhos.

As regras incluídas permitem que um usuário autenticado leia e altere apenas seu documento `users/{uid}/data/main`. Se outra pessoa entrar no mesmo site, ela terá um documento separado. Revise as regras antes de adaptá-las.

## Antes de publicar

- Confirme que `firebase-config.js` aponta para **seu** projeto, nunca para o projeto de outra pessoa.
- Execute `npm run check` e `npm run build`.
- Teste o login e um registro em **Livros** ou **Cursos**.
- Faça uma exportação JSON em **Ajustes** para guardar uma cópia.

Se o login Google não abrir, verifique os domínios autorizados e a configuração do provedor em Authentication.

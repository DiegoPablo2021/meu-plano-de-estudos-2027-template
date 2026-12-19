# Configuração do Firebase

O app funciona localmente sem Firebase. Configure as etapas abaixo para ativar login, sincronização entre aparelhos e um endereço HTTPS próprio.

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/) e escolha o plano Spark, se quiser permanecer nas cotas gratuitas.
2. Registre um app **Web** no projeto. Copie o objeto `firebaseConfig` fornecido pelo console para [`firebase-config.js`](../firebase-config.js), substituindo `null`.
3. Em **Authentication > Método de login**, ative **Google** e **E-mail/senha**. Escolha o e-mail de suporte para o Google. Em **Configurações > Domínios autorizados**, confira o domínio em que o app será aberto.
4. Crie o banco **Cloud Firestore** padrão. Escolha o modo de produção. Não use regras abertas de teste para seus dados pessoais.
5. Instale a [Firebase CLI](https://firebase.google.com/docs/cli), entre em sua conta e publique a partir da pasta do projeto:

```bash
npm ci
npm run check
npm install -g firebase-tools
firebase login
firebase deploy --only hosting,firestore:rules --project SEU_ID_DO_PROJETO
```

O comando de publicação executa `npm run build` automaticamente. Abra o endereço `https://SEU_ID_DO_PROJETO.web.app`. Entre com Google ou use **Cadastre-se aqui** para criar uma conta com e-mail e senha. Abra o link de verificação enviado ao seu e-mail e volte ao app para clicar em **Já confirmei meu e-mail**. Use a mesma conta nos outros aparelhos. O app também oferece redefinição de senha por e-mail.

O valor de `firebaseConfig` deve ser o objeto Web copiado do **seu** Firebase, com campos como `apiKey`, `authDomain`, `projectId` e `appId`. Ele identifica o projeto, mas não é uma chave de administrador. Não copie a configuração do projeto de outra pessoa. Se quiser testar o login no servidor local, adicione `localhost` aos domínios autorizados do Authentication. Para o celular, publique em HTTPS: `localhost` no telefone se refere ao próprio telefone, não ao seu computador.

Se já cadastrou itens no servidor local, exporte JSON em `localhost:8765`. Depois abra o site HTTPS, entre na conta e importe esse arquivo em **Ajustes**. O site e o servidor local não compartilham o mesmo `localStorage`.

As regras incluídas permitem que um usuário com e-mail verificado leia e altere apenas seu documento `users/{uid}/data/main`. Se outra pessoa entrar no mesmo site, ela terá um documento separado. Cada conta tem um UID próprio, mesmo que a pessoa use outro e-mail. Revise as regras antes de adaptá-las.

## Antes de publicar

- Confirme que `firebase-config.js` aponta para **seu** projeto, nunca para o projeto de outra pessoa.
- Execute `npm run check` e `npm run build`.
- Teste o login e um registro em **Livros** ou **Cursos**.
- Faça uma exportação JSON em **Ajustes** para guardar uma cópia.

Se o login Google não abrir, verifique os domínios autorizados e a configuração do provedor em Authentication. Se o login por e-mail não funcionar, confira se **E-mail/senha** está ativado. A verificação de e-mail é necessária para que as regras liberem a sincronização.

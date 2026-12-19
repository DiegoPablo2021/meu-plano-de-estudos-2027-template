# Arquitetura

O front-end é uma PWA estática em JavaScript, HTML e CSS. `app.js` cuida da interface e dos formulários. `src/model.js` contém o estado inicial e os cálculos. `src/i18n.js` reúne os textos em português e inglês.

Os dados são salvos primeiro no `localStorage`. Quando o usuário configura Firebase e entra com Google, `firebase-sync.js` sincroniza o estado com `users/{uid}/data/main` no Firestore. `firestore.rules` limita cada documento ao UID autenticado.

`scripts/build.mjs` copia uma lista explícita de arquivos para `dist/`. O Firebase Hosting publica apenas essa pasta. Arquivos de desenvolvimento, testes, documentação e metadados Git não são enviados ao site.

## Limites

O documento único simplifica o uso pessoal. Se o número de registros crescer muito, mova sessões e reuniões para documentos próprios e adicione paginação. O algoritmo atual usa `updatedAt` do aparelho para resolver duas edições feitas em dispositivos diferentes. Evite editar o mesmo dado simultaneamente.

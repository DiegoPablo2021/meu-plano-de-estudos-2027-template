# Arquitetura

![Arquitetura](imagens/arquitetura.svg)

O front-end é uma PWA estática em JavaScript, HTML e CSS. `app.js` cuida da interface e dos formulários. `src/model.js` contém o estado inicial e os cálculos. `src/i18n.js` reúne os textos em português e inglês. `src/auth-ui.js` monta as opções de login. `src/profile.js` valida os contatos e reduz a foto; `src/profile-ui.js` renderiza o formulário. `src/xlsx.js` cria a exportação Excel no navegador.

Os dados são salvos primeiro no `localStorage`. Quando o usuário configura Firebase e entra com Google ou com e-mail e senha verificados, `firebase-sync.js` sincroniza o estado com `users/{uid}/data/main` no Firestore. `firestore.rules` exige o UID e o e-mail verificado. Ao trocar de conta no mesmo navegador, o app não envia a cópia local da conta anterior à nova conta.

`scripts/build.mjs` copia uma lista explícita de arquivos para `dist/`. O Firebase Hosting publica apenas essa pasta. Arquivos de desenvolvimento, testes, documentação e metadados Git não são enviados ao site.

O JSON inclui todos os dados do perfil e pode ser importado para restauração. O arquivo Excel tem abas de perfil, livros, cursos e lançamentos, mas não inclui os pixels da foto.

O endereço local `localhost` e o endereço HTTPS publicado usam armazenamentos locais diferentes. A pessoa pode levar os registros criados localmente ao site publicado exportando JSON e importando depois de entrar. No app publicado, `firebase-sync.js` só lê e grava dados remotos quando o e-mail está verificado. Sem Firebase configurado, o app permanece local.

## Limites

O documento único simplifica o uso pessoal. Se o número de registros crescer muito, mova sessões e reuniões para documentos próprios e adicione paginação. O algoritmo atual usa `updatedAt` do aparelho para resolver duas edições feitas em dispositivos diferentes. Evite editar o mesmo dado simultaneamente.

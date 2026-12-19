# Meu Plano de Estudos 2027

Template gratuito para acompanhar livros, cursos, horas de estudo e desenvolvimento pessoal em 2027. O app começa sem livros, cursos ou dados pessoais. Cada pessoa preenche o próprio plano.

Funciona no navegador do computador. Para usar também no celular e sincronizar os dados, cada pessoa configura **seu próprio projeto Firebase gratuito**. O template não usa o banco de dados de Diego.

## Prévia

As imagens mostram uma instalação nova, sem dados de exemplo.

| Desktop | Mobile |
| --- | --- |
| ![Dashboard do template no desktop](docs/imagens/dashboard-desktop.jpg) | <img src="docs/imagens/dashboard-mobile.jpg" width="280" alt="Dashboard do template no mobile"> |

Veja também os [Ajustes no desktop](docs/imagens/ajustes-desktop.jpg) e [no mobile](docs/imagens/ajustes-mobile.jpg), com perfil, sincronização e cópia dos dados.

## Baixar e abrir no computador

1. Nesta página do GitHub, clique em **Code → Download ZIP**. Quem usa Git pode escolher **Use this template** e clonar o novo repositório.
2. Extraia o ZIP para uma pasta sua, por exemplo `Documentos/Meu Plano de Estudos 2027`. Não execute o app dentro do ZIP.
3. Instale o [Node.js](https://nodejs.org/) se ainda não o tiver. Confira no terminal com `node --version`.
4. No Windows, abra a pasta extraída e dê dois cliques em `iniciar.cmd`. Uma janela do servidor deve permanecer aberta durante o uso. Se o navegador não abrir sozinho, acesse [http://localhost:8765](http://localhost:8765).
5. No macOS ou Linux, abra o terminal na pasta extraída, execute `node server.js` e acesse [http://localhost:8765](http://localhost:8765).

O endereço `localhost` só funciona **no mesmo computador** onde o servidor está ligado. Não abra `index.html` diretamente. Use sempre `localhost:8765`; trocar para `127.0.0.1` cria outro espaço de armazenamento no navegador.

## Criar seu plano

1. Em **Ajustes**, informe seu nome, uma meta diária de páginas e, se quiser, foto, data de nascimento e links profissionais. Os campos extras são opcionais.
2. Em **Livros**, cadastre título, autor, formato, total de páginas, situação, link e observações. Depois registre cada leitura com data e páginas lidas.
3. Em **Cursos**, cadastre suas formações. Registre as horas estudadas e atualize manualmente o percentual concluído.
4. Em **Evolução**, registre reuniões ou práticas de comunicação que queira acompanhar.
5. Consulte a **Visão geral** para ver indicadores, meta semanal, barras de progresso, gráficos e previsão de leitura. Use **Histórico** para revisar os lançamentos.
6. Em **Ajustes → Cópia dos dados**, exporte JSON para restaurar todos os dados depois. Exporte Excel (.xlsx) para consultar os registros em planilha. O Excel não contém a imagem da foto.

Sem Firebase, tudo fica salvo apenas nesse navegador. Limpar os dados do navegador ou trocar de computador pode apagar a cópia local. Guarde uma exportação JSON periódica.

## Usar no celular e sincronizar

Para acessar **o mesmo plano** no computador e no celular, siga o [guia do Firebase](docs/CONFIGURACAO.md). Em resumo:

1. Crie um projeto Firebase no plano Spark e registre um app Web.
2. Ative os provedores **Google** e **E-mail/senha** no Firebase Authentication.
3. Crie o Cloud Firestore e publique as regras privadas deste repositório.
4. Copie a configuração Web do seu projeto para `firebase-config.js` e publique o app no Firebase Hosting.
5. Abra o endereço `https://SEU_ID.web.app` no computador e no celular. Use **a mesma conta** nos dois aparelhos. Você pode entrar com Google ou escolher **Cadastre-se aqui**, confirmar o link enviado por e-mail e entrar com sua senha.

No Android, abra o site HTTPS no Chrome e use o menu **Instalar app** ou **Adicionar à tela inicial**. No iPhone, abra no Safari e use **Compartilhar → Adicionar à Tela de Início**. A opção de instalação depende do navegador e da primeira visita online. O servidor local `localhost` não sincroniza automaticamente com o celular.

Cada pessoa precisa configurar o próprio Firebase. Os botões de login ficam desativados enquanto `firebase-config.js` estiver com `null`. As regras incluídas permitem que cada conta verificada acesse apenas `users/{uid}/data/main`, o seu próprio documento.

## Recursos

- Interface responsiva em desktop e mobile, com temas claro e escuro e idiomas PT-BR e EN.
- Dashboard com quatro indicadores, meta semanal, barras de progresso, gráficos e previsão de leitura.
- Livros físicos ou digitais, cursos, histórico de sessões e área de comunicação em reuniões.
- Perfil opcional com foto, telefone, data de nascimento, LinkedIn, portfólio, GitHub e Instagram.
- Login Google ou cadastro por e-mail e senha com verificação, recuperação de senha e sincronização privada após configurar o Firebase.
- Exportação e importação JSON e exportação Excel (.xlsx).

## Desenvolvimento e documentação

Para verificar o código antes de publicar:

```bash
npm ci
npm run format:check
npm run check
npm run build
```

`dist/` contém apenas os arquivos do site. Não é versionada. Consulte o [índice da documentação](docs/README.md) para o MVP, fluxos, diagramas, arquitetura, configuração e verificações.

O [histórico de alterações](CHANGELOG.md) resume a evolução do modelo compartilhável.

## Privacidade e limites

O template não contém foto, e-mail, livros, cursos, dados de login nem credenciais de Diego. A configuração Web do Firebase identifica o projeto de quem o instalou, mas não substitui as regras de acesso. Nunca coloque chaves de conta de serviço ou senhas no repositório.

Os registros ficam em um documento Firestore por conta. Edições simultâneas em aparelhos diferentes podem sobrescrever a edição anterior. Para históricos muito grandes ou colaboração, o modelo de dados precisa ser dividido em documentos menores. O Firebase Spark tem cotas gratuitas; confira os [limites oficiais](https://firebase.google.com/pricing) antes de usar.

## Licença e autoria

Código distribuído sob a [licença MIT](LICENSE). Template criado por [Diego Pablo](https://github.com/DiegoPablo2021).

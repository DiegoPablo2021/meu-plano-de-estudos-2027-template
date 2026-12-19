# Meu Plano de Estudos 2027

Template gratuito para acompanhar livros, cursos, horas de estudo e comunicação em reuniões em 2027. O cadastro começa vazio. Cada pessoa pode informar seu nome, adicionar livros e cursos e registrar o próprio progresso.

O aplicativo funciona no navegador do computador e do celular. Sem Firebase, os dados ficam apenas no navegador em uso. Para sincronizar aparelhos, configure um projeto Firebase próprio seguindo o [guia de configuração](docs/CONFIGURACAO.md).

## Começar

1. Use **Use this template** no GitHub ou baixe o ZIP do repositório.
2. Instale [Node.js](https://nodejs.org/) e execute `node server.js` na pasta do projeto. No Windows, você também pode abrir `iniciar.cmd`.
3. Abra `http://localhost:8765`.
4. Em **Ajustes**, informe seu nome e a meta diária de leitura. Se quiser, adicione uma foto e contatos.
5. Em **Livros** e **Cursos**, cadastre os itens que deseja acompanhar.

Não abra `index.html` diretamente como arquivo. O servidor local é necessário para carregar os módulos JavaScript e a PWA corretamente.

## Recursos

- Dashboard com indicadores, meta semanal, barras de progresso, gráficos e previsão de leitura.
- Cadastro de livros físicos ou digitais, páginas, situação, notas e links.
- Cadastro de cursos, percentual concluído, horas estudadas, notas e links.
- Perfil opcional com foto, data de nascimento, telefone, LinkedIn, portfólio, GitHub e Instagram.
- Histórico de leituras e estudos, com exportação e importação de JSON e exportação Excel (.xlsx).
- Área opcional para acompanhar a participação e a comunicação em reuniões.
- Temas claro e escuro e interface em português e inglês.
- PWA instalável no celular após publicação em HTTPS. Login Google ou cadastro por e-mail e senha, com confirmação por e-mail e recuperação de senha.

## Sincronização e publicação

Cada pessoa deve usar **seu próprio projeto Firebase**. O arquivo [`firebase-config.js`](firebase-config.js) começa com `null`, então o app não se conecta ao projeto de outra pessoa. O [guia de configuração](docs/CONFIGURACAO.md) cobre os provedores Google e E-mail/senha, Firestore, regras de acesso e Hosting. Os dados de cada usuário ficam em `users/{uid}/data/main`, acessíveis apenas ao próprio UID com e-mail verificado conforme [`firestore.rules`](firestore.rules). Sem Firebase configurado, os botões de login aparecem desativados e os dados permanecem neste navegador.

## Desenvolvimento

```bash
npm ci
npm run format:check
npm run check
npm run build
```

`dist/` contém apenas os arquivos usados no site e não é versionada. Os testes verificam o estado vazio, a importação de dados e os cálculos do dashboard.

## Privacidade e limites

O projeto não contém foto, e-mail, livros, cursos ou credenciais do autor. A configuração Web do Firebase que cada usuário adicionar identifica seu projeto, mas não substitui as regras de segurança. A exportação JSON oferece uma cópia portátil de todos os registros, incluindo a foto personalizada. O Excel é para consulta e análise e não inclui a imagem.

Os campos do perfil são opcionais. A foto é reduzida antes de salvar e os dados do perfil são sincronizados com o Firebase da própria pessoa quando essa função está ativada.

O estado inteiro fica em um documento Firestore. Essa estrutura é adequada ao uso pessoal, mas edições simultâneas em vários aparelhos podem sobrescrever a edição anterior. Para históricos extensos ou colaboração, o modelo de dados precisará ser dividido em documentos.

## Licença e autoria

Código distribuído sob a [licença MIT](LICENSE). Template criado por [Diego Pablo](https://github.com/DiegoPablo2021).

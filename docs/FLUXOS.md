# Fluxos de uso

![Fluxo de uso](imagens/fluxo.svg)

## Primeiro uso no computador

1. Baixar e extrair o projeto. Instalar Node.js, se necessário.
2. Executar `iniciar.cmd` no Windows ou `node server.js` no terminal.
3. Abrir `http://localhost:8765`, preencher perfil e meta em **Ajustes**.
4. Cadastrar livros e cursos. Registrar leituras, horas e reuniões ao longo de 2027.
5. Exportar JSON periodicamente em **Ajustes**.

## Conta e sincronização opcionais

1. Criar um projeto Firebase próprio, configurar `firebase-config.js`, Authentication, Firestore e Hosting conforme [Configuração](CONFIGURACAO.md).
2. Abrir o endereço HTTPS publicado. Entrar com Google ou escolher **Cadastre-se aqui**.
3. No cadastro por e-mail, abrir o link de confirmação e clicar em **Já confirmei meu e-mail**. Até verificar, o app não lê nem grava dados na nuvem.
4. Entrar com a mesma conta no outro aparelho. Cada UID recebe um documento `users/{uid}/data/main`.
5. Se esquecer a senha, usar **Entrar com e-mail → Esqueceu a senha?**. O Firebase envia um link de redefinição.

O servidor local e o site publicado têm origens diferentes no navegador. Para levar dados criados em `localhost` para o site HTTPS, exporte JSON no local e importe o arquivo no site publicado depois de entrar na conta. Confirme os dados antes de continuar.

## Cópia e restauração

- **Exportar JSON:** cópia completa, inclusive foto e preferências.
- **Importar JSON:** substitui o plano atual após confirmação. Confira o arquivo antes de importar.
- **Exportar Excel (.xlsx):** planilha para consulta; não serve como importação e não inclui a imagem da foto.

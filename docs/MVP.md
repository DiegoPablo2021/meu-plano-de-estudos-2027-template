# MVP do Meu Plano de Estudos 2027

## Objetivo

Permitir que uma pessoa planeje e acompanhe livros, cursos, horas de estudo e comunicação em reuniões, no desktop e no mobile, sem dados de exemplo que pareçam progresso real.

## Jornada ponta a ponta

| Etapa | Ação | Resultado |
| --- | --- | --- |
| Abrir | Baixa o ZIP, extrai e executa `iniciar.cmd` ou `node server.js` | O app abre em `localhost:8765` com listas vazias |
| Personalizar | Informa nome, meta e dados opcionais do perfil | O cabeçalho e os indicadores refletem suas escolhas |
| Planejar | Cadastra livros e cursos | O dashboard mostra os itens planejados |
| Registrar | Lança páginas lidas, horas estudadas e práticas em reuniões | Barras, gráficos, histórico e indicadores são recalculados |
| Proteger | Exporta JSON ou Excel | Tem backup restaurável ou planilha de consulta |
| Sincronizar | Configura Firebase próprio e entra com Google ou e-mail verificado | O mesmo UID acessa o plano em desktop e mobile |

## Telas

- **Visão geral:** quatro indicadores, meta semanal, filtros, progresso, situação das leituras, gráfico diário e previsão.
- **Livros:** cadastro, edição, páginas, formato, situação, link, notas e registro de leitura.
- **Cursos:** cadastro, edição, percentual informado manualmente, link e registro de estudo.
- **Evolução:** participação e comunicação em reuniões, observações e próximos passos.
- **Histórico:** revisão e exclusão de lançamentos.
- **Ajustes:** perfil, meta diária, autenticação e cópias JSON e Excel.

## Critérios de aceite

1. A instalação nova não contém livros, cursos, foto ou dados pessoais do autor.
2. Desktop e mobile mostram as mesmas funções sem transbordamento horizontal.
3. Os botões de sincronização e backup têm espaçamento consistente. No mobile, três ações ocupam duas colunas e uma linha inteira.
4. A leitura registrada altera páginas atuais, percentual, meta semanal, gráfico e histórico.
5. A sessão de estudo altera horas semanais e histórico; o percentual do curso continua sob controle da pessoa.
6. O JSON restaura o plano completo; o Excel apresenta os dados para consulta sem incorporar a imagem da foto.
7. Sem Firebase, o app funciona localmente e informa que a sincronização precisa ser configurada.
8. Com Firebase próprio, Google e E-mail/senha permitem login; o segundo exige verificação. As regras negam outro UID ou e-mail não verificado.

## Limites do MVP

Não há integração automática com plataformas de cursos, captura de ISBN, backup programado ou colaboração simultânea. A meta semanal considera segunda a sexta, sem feriados.

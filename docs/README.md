# Documentação do template

| Documento | Conteúdo |
| --- | --- |
| [MVP](MVP.md) | Funcionalidades, jornada e critérios de aceite |
| [Fluxos](FLUXOS.md) | Primeiro uso, cadastro, sincronização e recuperação |
| [Arquitetura](ARQUITETURA.md) | Componentes, persistência e limites |
| [Configuração](CONFIGURACAO.md) | Firebase próprio e publicação gratuita |
| [Verificação](VERIFICACAO.md) | Testes realizados e pendências práticas |

## Diagramas editáveis

Os arquivos em `diagramas/` são fontes Graphviz. As imagens em `imagens/` são versões prontas para consulta:

- [Fluxo de uso](imagens/fluxo.svg) · [PNG](imagens/fluxo.png)
- [Arquitetura](imagens/arquitetura.svg) · [PNG](imagens/arquitetura.png)
- [Modelo de dados](imagens/modelo-dados.svg) · [PNG](imagens/modelo-dados.png)

## Capturas da interface

- [Dashboard desktop](imagens/dashboard-desktop.jpg) · [Dashboard mobile](imagens/dashboard-mobile.jpg)
- [Ajustes desktop](imagens/ajustes-desktop.jpg) · [Ajustes mobile](imagens/ajustes-mobile.jpg)

Para gerar novamente: `dot -Tsvg docs/diagramas/fluxo.dot -o docs/imagens/fluxo.svg`. Troque `fluxo` pelo nome de outro diagrama. Para PNG, use `-Tpng`.

# Verificação

## Cobertura automatizada

`npm run format:check`, `npm run check` e `npm run build` verificam formatação, sintaxe, cálculos do estado, perfil, exportação Excel e geração de `dist/`.

## Conferência visual

- Avatar neutro sem foto no cabeçalho, no rodapé e no formulário de perfil.
- Layout de **Ajustes** em 1440 px e 390 px, inclusive botões de login e de backup. Os dois grupos têm 8 px de intervalo no desktop. No mobile, os pares de botões têm topo e altura alinhados, e não há transbordamento horizontal.
- Dashboard inicial vazio, sem progresso inventado.
- Alternância entre tema claro/escuro e PT-BR/EN.

## Etapas que exigem uma instalação própria

- Configurar Firebase próprio e testar cadastro por e-mail, confirmação, recuperação de senha e login Google.
- Confirmar sincronização entre dois aparelhos físicos e instalação PWA no celular.
- Testar uma restauração JSON com uma cópia de teste antes de depender dela como backup.

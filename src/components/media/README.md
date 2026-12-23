# Componentes · media

Multimedia: iconos, imagenes, video, audio y codigos.

## Componentes

<!-- generado:componentes -->
| Tag | Título | Documento |
|---|---|---|
| `iswc-icon` | Icon | [icon.md](icon.md) |
| `iswc-icon-explorer` | Explorador de iconos | [icon-explorer.md](icon-explorer.md) |
<!-- /generado:componentes -->

## Reglas del dominio

- Los cuatro archivos de cada componente: `<nombre>.ts`, `<nombre>.scss`, `<nombre>.md` y `<nombre>.json`.
- El `.md` del componente es su ficha: props, eventos, slots y ejemplos.
- El `.json` es el contrato que leen la galeria, el audit y el constructor de apps.
- El SCSS entra por `@use 'iswc:css'` (el alias) o por el modulo compartido `kit`.
- El `.ts` lleva la cabecera `// @contexto INDICE.md · <md del dominio>`.

## Guardianes

- `agents/tests/governance/structure/four-files-contract.test.ts` — los cuatro archivos de cada componente.
- `tests/gobernanza/componentes-contrato.test.ts` — props, eventos y slots contra el `.json`.
- `agents/tests/governance/structure/no-dead-code.test.ts` — nada sin importador ni export sin consumidor.
- `agents/tests/governance/structure/index-md.test.ts` — cada tag tiene su md y el indice esta al dia.

## Documentos relacionados

- [INDICE.md](../../../../INDICE.md) — el indice de todos los documentos del kit.
- [agents/specs/constitution.md](../../../../agents/specs/constitution.md) — lo que no se negocia.

---
title: skills — las skills del kit
tags: [iswc-base, skills]
aliases: [README, readme]
---

# skills — las skills del kit

Las skills son lo que un agente lee para saber como usar el kit. La principal es
`agents/skills/iswc-base/SKILL.md`; las demas cubren un caso concreto:

| Skill | Cuando usarla |
|---|---|
| `iswc-base` | la principal: el kit por dentro, el bootstrap y el indice |
| `build-component` | construir y documentar un componente |
| `is-cdn-install` | instalar el kit por CDN en una app |
| `iswc-foundation` | los cimientos: registro, carga, tokens, estilos |
| `iswc-server` | el perfil `server`: vendor, pines y la pagina `/api/docs` |
| `iswc-diagramas-enriquecidos` | los diagramas con contenido real |
| `iswc-crm-foundation` | adaptar el CRM a cada tipo de empresa (tenant, catalogo de tiquetes, campos, flujos, textos, paleta, modulos y onboarding) |
| `iswc-migrar-plugin` | separar un grupo de componentes del kit a su propio plugin (protocolo 17), con su verificador por paso |

## Alias (skills absorbidas)

Estas carpetas ya no son skills: su contenido vive en otra skill. Se conservan como
**alias** para que los enlaces antiguos sigan apuntando a algo cierto.

| Alias | Vive en |
|---|---|
| `document-component` | [[transversales/iswc-full/base/is-webcomponents/agents/skills/build-component/SKILL|build-component]], seccion «11. Documentar el componente» |
| `iswc-server-api-docs` | [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-server/SKILL|iswc-server]], seccion «La pagina de la API» |

## Reglas

- La skill principal relaciona a las demas: es el mapa.
- Cada skill tiene su `SKILL.md` con su proposito, su cuando y sus enlaces.
- Un alias no se edita: se edita la skill que lo absorbe.
- Los cambios en una skill se propagan al catalogo (`deno task readmes` y el sincronizador).
- `deno task test:foundation` comprueba que las skills siguen siendo ciertas.

<!-- eco:inicio -->
## Los md que cubre cada skill

Cada skill dice que md cubre en su propio `SKILL.md` (bloque «Los md que cubre esta skill»).
El mapa completo del ecosistema esta en [INDICE.md](../../INDICE.md) y su fuente de verdad es
`agents/scripts/quality/ecosistema.json`.

| Skill | Que cubre | Md que cubre |
|---|---|---|
| `iswc-base` | La skill principal: el kit por dentro, el catalogo y el runtime | [iswc-base/SKILL.md](iswc-base/SKILL.md) · 22 del repo + las fichas de cada componente |
| `build-component` | Construir y documentar un componente del kit | [build-component/SKILL.md](build-component/SKILL.md) · 17 del repo |
| `is-cdn-install` | Instalar y consumir el kit solo por CDN | [is-cdn-install/SKILL.md](is-cdn-install/SKILL.md) · 7 del repo |
| `iswc-foundation` | El estandar de las APPS sobre el kit | [iswc-foundation/SKILL.md](iswc-foundation/SKILL.md) · 26 del repo + 6 de otro repo |
| `iswc-server` | El perfil server: vendor, pines y la pagina /api/docs | [iswc-server/SKILL.md](iswc-server/SKILL.md) · 5 del repo + 1 de otro repo |
| `iswc-diagramas-enriquecidos` | La gramatica de los diagramas con contenido real | [iswc-diagramas-enriquecidos/SKILL.md](iswc-diagramas-enriquecidos/SKILL.md) · 2 del repo + 4 de otro repo |
| `iswc-crm-foundation` | Adaptar el CRM a cada tipo de empresa (tenant) | [iswc-crm-foundation/SKILL.md](iswc-crm-foundation/SKILL.md) · 5 de otro repo |
| `iswc-migrar-plugin` | Separar un grupo de componentes a su propio plugin (protocolo 17) | [iswc-migrar-plugin/SKILL.md](iswc-migrar-plugin/SKILL.md) · 5 del repo |
<!-- eco:fin -->

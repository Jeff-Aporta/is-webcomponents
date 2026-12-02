---
title: skills — las skills del kit
tags: [iswc-base, skills]
aliases: [README, readme]
---

# skills — las skills del kit

Las skills son lo que un agente lee para saber como usar el kit. La principal es
`skills/iswc-base/SKILL.md`; las demas cubren un caso concreto:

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
| `document-component` | [[transversales/iswc-base/skills/build-component/SKILL|build-component]], seccion «11. Documentar el componente» |
| `iswc-server-api-docs` | [[transversales/iswc-base/skills/iswc-server/SKILL|iswc-server]], seccion «La pagina de la API» |

## Reglas

- La skill principal relaciona a las demas: es el mapa.
- Cada skill tiene su `SKILL.md` con su proposito, su cuando y sus enlaces.
- Un alias no se edita: se edita la skill que lo absorbe.
- Los cambios en una skill se propagan al catalogo (`deno task readmes` y el sincronizador).
- `deno task test:foundation` comprueba que las skills siguen siendo ciertas.

---
title: estilos-de-riel — la demo de los estilos de riel
tags: [iswc-base, demos, diagramas]
aliases: [estilos-de-riel]
---

# estilos-de-riel — la demo de los estilos de riel

El mismo diagrama de componentes en los cuatro estilos de riel del kit:

| Estilo | Qué hace |
|---|---|
| `orthogonal` | el recorrido tal cual |
| `curved` | cada giro redondeado con radio 12 px |
| `bezier` | cada giro con la curva más amplia que cabe (mitad de sus tramos, tope `BEZIER_MAX` = 40 px) |
| `sketch` | `look="sketch"` (servilleta): bezier por defecto + trazo a mano |

Se elige con `edgeStyle` en el payload (`layout.edgeStyle` también vale). Sin `edgeStyle`, un host con
`look="sketch"` usa `bezier`.

**El router no cambia entre estilos**: las curvas siguen exactamente su recorrido y los extremos
quedan rectos, así las puntas y los conectores no se mueven.

- Demo: `estilos-de-riel.html` (el plugin `iswd-component-diagram` lo carga `../_plugin.js`).
- Reglas: `agents/specs/diagramas/spec.md` (S-D2) y la skill `iswc-diagramas-enriquecidos` (§ 8b).
- Guardián: `rieles-curvos.test.ts` (en el repo del plugin, `iswc-data-kit`).

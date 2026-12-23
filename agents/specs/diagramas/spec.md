---
title: Spec — diagramas
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — diagramas

Comportamiento exigido a los diagramas del kit (`src/components/diagrams/`). Diario: [[lessons|lessons.md]].

## Contexto

Los diagramas documentan sistemas reales (ISS, ISW): rutas de endpoints, clases, DER, componentes,
secuencias. Quien los lee necesita ver qué fluye, hacia dónde y entre qué piezas, con la misma
gramática visual en todos. Quien los escribe necesita JSON validado que apunte a la fuente de verdad
(código, DER) en vez de copiarla.

## WHAT

### S-D1 Rieles con flujo

Todo riel de todo diagrama muestra hacia dónde va lo que transporta: el punteado avanza y el
continuo lleva una línea de puntos que avanza. Viaja en el SVG exportado; se apaga con movimiento
reducido o `flow-anim="off"`.

Sentido estándar, invertible por arista con `reverse`:

| Diagrama | Sentido |
|---|---|
| flujo, componentes | del origen a la punta |
| secuencia | del emisor al receptor |
| clases | herencia y realización del padre al hijo; el resto, con el trazo |
| DER | del lado N al lado 1; en 1:1 del lado opcional al obligatorio |

### S-D2 Estilos de riel sobre el mismo recorrido

Un riel puede ser `orthogonal`, `curved`, `bezier` o `sketch` (servilleta). El recorrido es siempre el
del router: el estilo solo cambia cómo se dibujan los giros. Los extremos quedan rectos, así las
puntas y los conectores no se mueven. Sin estilo declarado, la servilleta es `bezier`.

### S-D3 Ningún texto se corta ni se sale

Los miembros de una clase son una lista: la visibilidad (`+ - # ~`) es la viñeta, con sangría
colgante; la firma va en su renglón y el tipo debajo como texto secundario. Lo largo salta de línea.

### S-D4 Fuentes de verdad por referencia

Un diagrama puede tomar una pieza (clase, tabla, componente) de otro JSON con
`{ path, query, actions }`: `query` siempre resuelve un valor; si da `null`, el diagrama falla con
error visible (nunca dibuja un hueco).

### S-D5b Diagrama de flujo en vector

Un vector de columnas: cada columna es un sub-diagrama restringido a los tipos de entidad que acepta
(clientes, componentes, flujo, controllers, modelos, tablas, o los que defina el consumidor) y las
aristas son los puentes entre columnas. Una entidad en una columna que no la acepta es un error
visible. Doc: `src/components/diagrams/utils/vector-flow.md`.

### S-D5 Un diagrama general; los demás son vistas restringidas *(plan)*

Existe un diagrama **general enriquecido** abierto a cualquier entidad (acción, decisión, clase,
tabla, componente, línea de vida, punto de paso, diagrama anidado…) y cualquier conexión entre ellas.
Flujo, secuencia y DER son **diagramas restringidos**: un JSON con su propio esquema, más estricto,
que se traduce al general. Todos comparten los mismos algoritmos de rieles: ruteo, animación,
etiquetas y curvas.

- Secuencia: las líneas de vida son carriles; cada paso numerado es una entidad (punto) sobre su
  línea de vida; los mensajes son rieles entre puntos.
- Servilleta: el mismo diagrama con rieles `bezier` y trazo a mano.

### S-D6 Convenciones homogéneas de los diagramas enriquecidos

Todo diagrama enriquecido de cualquier proyecto sigue las mismas convenciones: carriles en orden
(quien llama → servicio → BD → externos), controller con su POJO, tablas solo a través de su
controller dueño, detalles (`sqlDetalle`) desde el controller maestro y en el DER como 1 a N con su
arreglo, sistemas externos como un componente por API conectado por `-(O-`, abanico en las puntas
compartidas, ningún riel sobre una caja ajena y clases resumidas (5 miembros + «N más»). La guía
para agentes es el skill `agents/skills/iswc-diagramas-enriquecidos/SKILL.md`.

### S-D7 El estilo se llama `paradigm`

El estilo visual de los diagramas (el de Visual Paradigm) se pide por su nombre: `paradigm`
(`diagram-style="paradigm"`, o el atributo heredado `theme="paradigm"`). El nombre viejo `insoft`
sigue funcionando como **alias deprecado**: resuelve al mismo estilo y avisa por consola, para no
romper a los consumidores que lo piden (el DER). El alias se retira en la próxima mayor.

El estilo vale para todo tipo de diagrama. En el DER pinta tablas con PK/FK y aristas de
cardinalidad (pata de gallo), y el SVG exportado es estático (con el CSS del tema embebido): es lo
que el DER publica en su build.

> Los guardianes de los diagramas viven en el plugin de diagramas (repo `iswc-diagrams`, carpeta `tests/diagramas/`), no en este kit: el kit solo fija el QUÉ (esta tabla).

## HOW

**HOW débil** (cómo se piensa hacer hoy; puede cambiar sin tocar el WHAT):

1. Extraer del flowchart (`flowchart-spec.ts`) el núcleo general: nodos con `kind` libre, carriles,
   grupos, router con `fixedRails` y etiquetas. Los `kind` especiales (clase, tabla, componente,
   anidado) ya se incrustan con `_shared/diagram-embed.ts`.
2. Cada restringido valida su JSON con zod y compila a la entrada del general (`toGeneral()`); el
   restringido conserva su propio pintor solo mientras el general no lo iguale en las pruebas visuales.
3. Secuencia primero (la más distinta): carriles verticales = líneas de vida, puntos = nodos `step`.
4. DER y clases después: la caja ya existe como `kind`; falta su ruteo de cardinalidades en el general.

**HOW fuerte** (contratos que no cambian sin ADR):

| Pieza | Contrato |
|---|---|
| `_shared/diagram-flow.ts` | `animarRielEn(g, path, { punteado, reverse })` (puntos DETRÁS del riel), `pulsoRadar(cx, cy, r, color)` y `flujoActivo(host)`; un único helper para todos los diagramas |
| `_shared/diagram-socket.ts` | `pintarSocket(g, { tip, dir, medidas, color, ancho, pulso, clase })`: el único pintor de `-(O-` / `-(O=` (palo, socket, pulso, bola) |
| `_shared/diagram-arrow.ts` | `arrowHeadPoints` (sólida) y `openArrowHeadPoints` (abierta): ninguna punta se calcula a mano en un pintor |
| `_shared/diagram-grid.ts` | rejilla y geometría comunes: `snapDiagramGrid`, `ceilDiagramGrid`, `rectsOverlap(a, b, padX, padY)`, `boundsOf(rects)`; prohibido redefinir `snap8`/solapes por diagrama |
| `_shared/diagram-graph.ts` | `aristasDeRetorno(ids, edges)` y `grafoDirigido(ids, edges, { orden, termina })` (`siguientes`, `alcanzables`, `reunion`, `fuentes`): todo recorrido del flujo (capas, reprocesos, índices, Seq derivada) usa este grafo |
| `_shared/diagram-text-wrap.ts` | `estimateTextWidth(text, size, ratio)`: el único estimador sin DOM |
| `vendor-distributions/client/tools/render-lab.ts` | `jobsDeEditables(dir, opts)` + `renderLab(dir, jobs, opts)`: arma los jobs desde los editables de un proyecto y pinta el lote (SVG/PNG). Lo usan las apps para publicar sus diagramas |
| `_shared/diagram-curve.ts` | `styledEdgePath(d, estilo)`; no mueve tramos ni extremos; `BEZIER_MAX` = 40 |
| `diagram-vocab.ts` | `edgeStyleFor(host, payload)`: el payload gana; la servilleta usa `bezier` |
| `class-spec.ts` | `partirMiembro(row)` → `{ vis, firma, tipo }`; secciones con `members` |
| Refs | `{ path, query, actions }` resueltas con `Obj.getValue`; `null` → error |

## Aceptación

| Caso | Resultado | Verificación |
|---|---|---|
| Sentido del flujo por diagrama | S-D1 | `flow-anim-sentido.test.ts` (plugin `iswc-data-kit`) |
| Flujo activo por defecto | S-D1 | `flowchart-lanes.test.ts` (plugin `iswc-data-kit`) (A1) |
| Estilos sobre el mismo recorrido | S-D2 | `rieles-curvos.test.ts` (plugin `iswc-data-kit`) |
| Miembros como lista, nada fuera | S-D3 | `class-miembros.test.ts` (plugin `iswc-data-kit`) |
| Refs con null fallan | S-D4 | `agents/tests/governance/quality/obj.test.ts` |
| Demo visual de estilos | S-D2 | `demos/diagramas/rail-styles/` (los cuatro estilos del mismo recorrido) |
| `-(O-` a componentes con interfaz | S-D6 | `flowchart-lanes.test.ts` (plugin `iswc-data-kit`) (K1) |
| Ningún riel sobre una caja ajena | S-D6 | `flowchart-lanes.test.ts` (plugin `iswc-data-kit`) (X1) |
| Vector estricto por columnas | S-D5b | `vector-flow.test.ts` (plugin `iswc-data-kit`) |
| Índices jerárquicos automáticos | S-D6 | `flowchart-indices.test.ts` (plugin `iswc-data-kit`) |
| Clases resumidas (N más) | S-D6 | `class-miembros.test.ts` (plugin `iswc-data-kit`) (M5) |
| El estilo se llama `paradigm` | S-D7 | `agents/tests/governance/structure/diagram-style-name.test.ts` (kit) · `theme-paradigm` (plugin `iswc-data-kit`) |
| `insoft` es alias deprecado (avisa) | S-D7 | `theme-paradigm` (plugin `iswc-data-kit`) |

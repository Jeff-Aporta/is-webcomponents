---
title: Spec — el ecosistema ISWC
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — el ecosistema ISWC

El kit (`iswc-base`) es una LIB mas del ecosistema: hay otras libs y hay apps. Este spec dice como
se reparten, como se distribuyen y como se documentan, para que ningun agente redefina lo que ya
existe ni se quede sin contexto.

Diario: [[lessons|lessons.md]]. Reglas del kit: [[constitution|constitution.md]] ·
[[constraints|constraints.md]].

## Contexto

El autor decidio (30-nov-2026) que **todo** el ecosistema ISWC sea homogeneo, mantenible, escalable,
coherente y **cero redundante**: se reusa al maximo lo que ya existe en otras libs o apps y nunca
se redefine un componente que ya se distribuye en otra parte.

Alrededor del kit hay dos tipos de proyecto, con folderizacion distinta:

| Tipo | Que es | Como se reparte | Distribucion |
|---|---|---|---|
| **LIB** | libreria de componentes: `iswc-base`, `iswc-diagrams` y los repos de dominio que salgan de `iswc-base` | su propia carpeta, su prefijo de tags (`iswd-`, `iswdt-`, …) | **loader plugin** (`iswcLoader.loadPlugin`) |
| **APP** | aplicativo funcional: `crm`, `muestralo` | su propia carpeta, sus vistas, sus componentes propios (`crm-`, `m2-`) | **loader plugin** (tambien las apps base) |

Las libs se incorporan al kit **por loader plugin** (descentralizado): el nucleo no copia el codigo
de la lib, la pide. Las apps base (`crm`, `muestralo`) se distribuyen igual, como plugin.

## WHAT

### S-E1 Homogeneidad: se reusa, no se redefine

Ningun componente se reimplementa si ya existe en otra lib o app del ecosistema. Antes de crear
algo, se busca en el catalogo del kit ([[componentes|componentes.md]]), en el registro de plugins
(`agents/scripts/quality/plugins.json`) y en la lib o app donde vive.

### S-E2 Distribucion por loader plugin

Toda lib y todo componente de app se distribuyen por `iswcLoader.loadPlugin`. El kit publica el
registro (`agents/scripts/quality/plugins.json` → `dist/cdn/plugins.json`); el loader resuelve el tag que pide la
pagina y carga el plugin que lo trae. El pin es un **SHA de 40 hex** verificado, nunca `main`.

Detalle del contrato: [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn.md]] y `src/cdn/loader.md`.

### S-E3 Demos estandarizadas

Todas las demos del ecosistema son la misma: `iswc-doc-demo` + `montarGaleria` con el manifiesto de
la app. La referencia es `iswc-diagrams/index.html` (commit `8fbea1b`): una lib consumidora ya
alineada. La guia: `agents/skills/iswc-foundation/references/17-demo-compartida.md`.

### S-E4 Los md bien referenciados desde las skills

Todo md del ecosistema esta referenciado: cada componente tiene su `.md`, cada skill dice que md
cubre y el indice los Junta. Un md sin referencia es un md que nadie lee.

### S-E5 El indice de TODO

En `iswc-base`, `INDICE.md` es el indice de **todo**: los componentes (con su `.md`, la skill que
los cubre y su demo), las skills (con los md que cubren), las libs y las apps (con sus md y sus
demos). Un agente que solo lea `INDICE.md` no pierde contexto.

### S-E6 Especificar al QUE

Los specs y las pruebas son del **QUE** (el comportamiento exigido), no del COMO. Los pines son
SHA al commit verificado funcional.

### S-E7 Una sola fuente del mapa

El mapa del ecosistema (que skill cubre que md, que libs y que apps hay) vive en **un** sitio:
`agents/scripts/quality/ecosistema.json`. El indice y las skills lo leen de ahi; nadie lo escribe a mano.

### S-E10 El registro vigila los pines de todo el ecosistema

`agents/scripts/quality/plugins.json` es el registro: que plugins hay (repo, rama, prefijo, SHA de 40 hex y los
tags que trae), que apps los consumen (`consumidores[]`: quien, en que archivo esta su pin y con
que comando se sube) y el pin del kit.

Lo que se exige (guardián `agents/tests/governance/structure/consumer-registry.test.ts`):

- **C1** todo plugin dice de donde viene y con que pin: repo `dueno/nombre`, rama, prefijo con
  guion final y **SHA de 40 hex** (nunca `main`, ni un SHA corto);
- **C2** todo consumidor declara a quien pinnea (`kit` o el `app` de un plugin del registro), en que
  archivo vive ese pin y con que comando se sube;
- **C3** el pin de un consumidor es un SHA de 40 hex del repo que pinnea, y es **el del registro**;
- **C4** el `PIN` del kit no es huerfano (es un commit de este repo);
- **C5** un tag lo trae un solo plugin.

Un consumidor que no esta en `consumidores[]` no lo vigila nadie: por eso la lista tiene que
incluir a todas las apps que consumen (las de cliente, las de backoffice, las de avatar...).
Una fila que apunte a un fichero que ya no existe se **borra** (no se deja muerta).

## HOW

### S-E8 Los tres comandos

| Comando | Que hace |
|---|---|
| `deno task indice` | regenera `INDICE.md` (componentes con md + skill + demo, libs, apps, skills) |
| `deno task skills:ecosistema` | escribe el bloque «Los md que cubre esta skill» en cada `SKILL.md` y el indice de `agents/skills/README.md` |
| `deno task verificar:ecosistema` | comprueba que el mapa sigue siendo cierto (que las rutas existen en el repo y en los repos hermanos) |

### S-E9 Anadir un componente, una lib o una app al mapa

1. Se edita `agents/scripts/quality/ecosistema.json` (la fuente unica).
2. `deno task indice` y `deno task skills:ecosistema`.
3. `deno task verificar:ecosistema`.

Un md nuevo sin referenciar rompe el guardián `agents/tests/governance/structure/index-md.test.ts` (I1: todo md
versionado esta indexado; I2: ningun enlace del indice esta roto; I5: el indice es idempotente).

## Que NO se hace

- **No** se copia el codigo de una lib al kit: la lib se carga por plugin.
- **No** se redefine un componente que ya se distribuye en otra parte.
- **No** se escribe a mano el indice ni el bloque de md de una skill: los genera el script.
- **No** se edita `dist/`: se genera.

## Guardianes

- `agents/tests/governance/structure/index-md.test.ts` — el indice esta al dia, sin enlaces rotos y es idempotente.
- `agents/tests/governance/structure/specs-sdd.test.ts` — este spec esta en el mapa de `agents/specs/README.md` y cita su guardián.
- `agents/tests/governance/quality/skills-merge.test.ts` — las skills vigentes y sus alias.
- `agents/tests/governance/cdn/loader-plugin-tags.test.ts` — el registro de plugins del kit.
- `agents/tests/governance/structure/consumer-registry.test.ts` — el registro vigila los pines de todo el ecosistema (C1..C5).

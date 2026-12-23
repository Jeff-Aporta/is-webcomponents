# Cambios de las apps (entregables)

La sesión no pudo escribir fuera de `iswc-base` (el sandbox solo concede escritura en la carpeta de trabajo), así
que los cambios de **muestralo-v2** y **front-crm** están aquí como ficheros completos, listos para copiar.

- `cuestralo-v2/` → los ficheros, con su ruta dentro del repo de la app.
- `front-crm/` → lo mismo.
- `aplicar.mjs` → los copia a los repos de las apps.

## Cómo aplicarlos

```bash
# 1) Ver qué cambiaría (no escribe nada):
node iswc-base/entregables/apps/aplicar.mjs

# 2) Aplicar:
node iswc-base/entregables/apps/aplicar.mjs --aplicar
```

El script copia cada fichero a su repo, creando las carpetas que falten. Con `--aplicar` solo escribe; sin él,
informa. La ruta de cada repo se pasa por variable de entorno (`MUSTRALO_V2_DIR`, `FRONT_CRM_DIR`) o por
`--repo=<app>=<ruta>`: lo versionado no puede nombrar la carpeta de trabajo de una máquina.

Después, en cada app:

```bash
cd <raiz-local>/transversales/muestralo-full/base/muestralo-cli   # o el repo del front-crm
deno task build      # el manifiesto del plugin sale con deps, chunks y hashes
deno task test:all   # el guardián del contrato de rendimiento tiene que estar en verde
```

## Cambio manual (el HTML)

El bloque `iswc:precarga` lo reescribe el build, así que los HTML no se tocan (salvo esta línea, que está FUERA del
bloque y la reescribe el build con su `?v=`).

**muestralo-v2 · `index.html`**: la hoja de la app no debe bloquear el primer pintado (el splash va con CSS en
línea, así que la pantalla se pinta igual de rápido). Sustituye:

```html
<link rel="stylesheet" href="./dist/cdn/styles/app.css?v=w3vayt">
```

por:

```html
<link rel="preload" as="style" href="./dist/cdn/styles/app.css?v=w3vayt" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="./dist/cdn/styles/app.css?v=w3vayt"></noscript>
```

(el `?v=` lo vuelve a poner el build; deja el que haya).

**front-crm · `index.html`**: NO se toca. Su splash usa el estilo de `styles/app.css`, así que esa hoja tiene que
bloquear el primer pintado (el splash debe verse con su aspecto).

## Qué cambia, en corto

### cuestralo-v2

| Fichero | Qué |
| --- | --- |
| `src/utils/build.ts` | cada página precarga `src/js/kit-tags.ts` (el módulo que el HTML importa al arrancar): su `import()` deja de ser un nivel de red |
| `scripts/build/publicar-plugin.ts` | el manifiesto `plugin.json` publica `deps` (el cierre de cada tag), `chunks` (la lista completa) y `hashes` (el hash de contenido), con el hash del MISMO kit que el build (si no coincide, el build falla) |
| `tests/contrato/contrato-rendimiento.test.ts` | guardián nuevo: manifiesto sin hash, sin cierre, rutas que no existen, HTML que carga un módulo sin precargar |
| `README.md` | el proceso del build y el contrato de rendimiento |
| `index.html` | (manual) la hoja de la app no bloquea el primer pintado |

### front-crm

| Fichero | Qué |
| --- | --- |
| `src/utils/build.ts` | cada página precarga `src/js/kit-tags.ts`; el plugin declara `paletas: 'src/palettes'` |
| `src/utils/plugin-manifiesto.ts` | el manifiesto publica `deps`, `chunks` y `hashes` (además de `version`, `ruta` y `vistas`), con el hash del MISMO kit que el build |
| `src/palettes/crm-riogo24.json` | la paleta de MARCA de la app, como paleta de plugin (el prefijo `crm-` evita que choque con la de otra app de la misma marca) |
| `tests/plugin/contrato-rendimiento.test.ts` | guardián nuevo: el mismo contrato, sobre lo publicado |
| `README.md` | el proceso del build, el contrato de rendimiento y cómo montar el CRM como plugin desde otra app (con `ruta`, por ser monorepo) |

## Lo que falta y no depende de estas apps

- El kit tiene que estar **publicado** (commit + push) para que las apps puedan re-pinarse al SHA nuevo y el
  `construirApp` de ese pin escriba el manifiesto con `deps`/`chunks`/`hashes` por su cuenta. Hasta entonces, las
  apps los escriben ellas (lo que hacen estos cambios) y el resultado es el mismo.
- `deno task pin` de cada app se mueve al SHA nuevo del kit cuando se publique.

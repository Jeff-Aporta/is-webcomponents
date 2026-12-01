// @contexto INDICE.md · tests/componentes/README.md
// tests/responsive-shell.test.ts
//
// El layout de la galería se compacta en dos escalones: en tablet el índice
// (TOC) se muda a un drawer derecho y en móvil el catálogo a uno izquierdo.
// Estos invariantes vigilan las piezas que lo hacen posible, incluidas dos
// regresiones ya vividas en <iswc-drawer>:
//   1. `:host([placement="top"]),` (coma en vez de descendiente) dejaba al
//      drawer superior sin tamaño ni posición.
//   2. El keyframe oculto se calculaba con el signo invertido al cerrar, así
//      que el cierre generaba transformaciones inválidas o hacia el lado malo.

import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { leerCssCompilado } from './_css-compilado.ts';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const __dirname = dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(join(__dirname, '..', '..', ...p), 'utf8');

// CSS compilado normalizado: Sass emite `[placement=start]` sin comillas.
const css = (rel) => leerCssCompilado(join(__dirname, '..', '..'), rel);
const drawerCss = css('src/components/layout/drawer.css');
const drawerJs = read('src', 'components', 'layout', 'drawer.ts');
// `iswc-drawer` extiende ModalBase: el ciclo de apertura/cierre vive ahí.
const modalBaseJs = read('src', 'components', 'layout', 'utils', 'modal-base.ts');
const splitJs = read('src', 'components', 'layout', 'split-panel.ts');
const splitCss = css('src/components/layout/split-panel.css');
const previewJs = read('src', 'components', 'layout', 'preview-component.ts');
const previewCss = css('src/components/layout/preview-component.css');
// index.html solo monta <iswc-doc-demo>; la barra, el catálogo y sus
// herramientas los renderiza la plantilla de doc-demo.ts.
const indexHtml = read('index.html');
const shellHtml = read('src', 'components', 'layout', 'doc-demo.ts');
const shellCss = css('src/styles/shell.css');

test('galería: index.html monta el shell <iswc-doc-demo>', () => {
  assert.ok(/<iswc-doc-demo\b/.test(indexHtml), 'index.html debe montar <iswc-doc-demo>');
});

const PLACEMENTS = ['start', 'end', 'top', 'bottom'];

test('iswc-drawer: los cuatro placements dimensionan .drawer, no el host', () => {
  for (const p of PLACEMENTS) {
    const rule = new RegExp(`:host\\(\\[placement="${p}"\\]\\)\\s+\\.drawer`);
    assert.ok(rule.test(drawerCss), `falta la regla de .drawer para placement="${p}"`);
    const suelto = new RegExp(`:host\\(\\[placement="${p}"\\]\\)\\s*,`);
    assert.ok(
      !suelto.test(drawerCss),
      `placement="${p}" agrupado con coma: el selector apunta al host y el panel queda sin estilo`,
    );
  }
});

test('iswc-drawer: cada placement sale por su propio borde', () => {
  const esperado = {
    start: 'translateX(-100%)',
    end: 'translateX(100%)',
    top: 'translateY(-100%)',
    bottom: 'translateY(100%)',
  };
  // El keyframe oculto vive en `#fuera()`: una rama por placement (el `end` es el
  // que no tiene rama propia: es el resto). Se mira la forma real del código.
  for (const [placement, transform] of Object.entries(esperado)) {
    const escapado = transform.replace(/[()%\\]/g, (c) => `\\${c}`);
    if (placement === 'end') {
      // `end` es el resto: la última rama (la que no nombra un placement).
      assert.ok(
        /return \{ transform: 'translateX\(100%\)' \};/.test(drawerJs),
        `el keyframe oculto de "end" debería ser ${transform}`,
      );
      continue;
    }
    const rama = new RegExp(
      `placement === '${placement}'\\) return \\{ transform: '${escapado}' \\};`,
    );
    assert.ok(rama.test(drawerJs), `el keyframe oculto de "${placement}" debería ser ${transform}`);
  }
  assert.ok(
    !/#startKeyframe\(\s*open\s*\)/.test(drawerJs),
    'el keyframe oculto no debe depender de si se abre o se cierra',
  );
});

test('iswc-drawer: cerrar quitando el atributo open sí cierra', () => {
  // Con `if (!this.open) return`, un removeAttribute('open') externo entraba a
  // #doClose cuando el atributo YA no estaba y salía por su propia guarda: el
  // drawer se quedaba pintado. El arreglo vive en ModalBase, no duplicado en
  // cada subclase.
  assert.ok(
    /extends ModalBase/.test(drawerJs),
    'iswc-drawer debe extender ModalBase en vez de reimplementar el ciclo del modal',
  );
  assert.ok(
    /#doClose\(attrAlreadyRemoved(?::\s*boolean)?\s*=\s*false\)/.test(modalBaseJs),
    '#doClose debe poder saltarse la guarda cuando el atributo ya se removió',
  );
  assert.ok(
    /else this\.#doClose\(true\);/.test(modalBaseJs),
    'el observer de `open` debe forzar el cierre al venir el cambio desde fuera',
  );
});

test('iswc-split-panel: collapse observado, con getter y sin drag', () => {
  assert.ok(/OBSERVED(?::\s*[\w[\]]+)?\s*=\s*\[[^\]]*'collapse'/.test(splitJs), 'collapse debe estar en observedAttributes');
  assert.ok(/get collapse\(\)/.test(splitJs) && /set collapse\(/.test(splitJs), 'falta la propiedad collapse');
  assert.ok(
    /_handlePointerDown\(event(?::\s*\w+)?\)(?::\s*\w+)?\s*\{\s*if \(this\.disabled \|\| this\.collapse\) return;/.test(splitJs),
    'con un panel colapsado no debe poder arrastrarse el divisor',
  );
  assert.ok(
    /_handleKeyDown\(event(?::\s*\w+)?\)(?::\s*\w+)?\s*\{\s*if \(this\.disabled \|\| this\.collapse\) return;/.test(splitJs),
    'con un panel colapsado el divisor no debe responder al teclado',
  );
  for (const side of ['start', 'end']) {
    assert.ok(
      new RegExp(`:host\\(\\[collapse="${side}"\\]\\) \\[part~="${side}"\\]`).test(splitCss),
      `falta ocultar el panel ${side} al colapsarlo`,
    );
  }
  assert.ok(/:host\(\[collapse="start"\]\) \.divider/.test(splitCss), 'el divisor debe irse con el panel');
});

test('iswc-preview-component: el índice se muda a un drawer derecho en compacto', () => {
  assert.ok(/iswc-drawer class="toc-drawer"[^>]*placement="end"/.test(previewJs), 'el TOC abre por la derecha');
  assert.ok(/max-width: 900px/.test(previewJs), 'el escalón tablet vive en el componente');
  assert.ok(
    /aside\.removeAttribute\('slot'\);[\s\S]{0,80}drawer\.append\(aside\)/.test(previewJs),
    'sin quitar slot="end" el drawer no asigna el aside a su slot por defecto',
  );
  assert.ok(
    /panel\.setAttribute\('collapse', 'end'\)/.test(previewJs) && /panel\.removeAttribute\('collapse'\)/.test(previewJs),
    'el split debe colapsar y volver según el ancho',
  );
  assert.ok(/> \.toc-toggle/.test(previewCss), 'la hamburguesa del índice necesita estilo propio');
  assert.ok(
    /<iswc-button[^>]*class="toc-toggle"[^>]*color="brand"[^>]*variant="plain"/.test(previewJs)
      || /<iswc-button[^>]*class="toc-toggle"[^>]*variant="plain"[^>]*color="brand"/.test(previewJs),
    'toc-toggle debe ser iswc-button plain con color brand',
  );
  assert.ok(
    /withoutToc/.test(previewJs) && /sections\?\.length/.test(previewJs) && /dataset\.layout = 'full'/.test(previewJs),
    'withoutToc o una sola seccion deben forzar layout full sin panel derecho',
  );
});

test('galería: el catálogo se muda a un drawer izquierdo en móvil', () => {
  // El catálogo drawer vive en index.html (su elemento host), pero la
  // lógica del escalón móvil (matchMedia, setAttribute, hide?.()) vive en
  // app/app.ts (bundle del SPA). El guardián verifica AMBAS piezas.
  const gallery = read('src', 'app', 'app.ts');
  assert.ok(/<iswc-drawer\b[^>]*id="navDrawer"[^>]*placement="start"/.test(shellHtml), 'el catálogo abre por la izquierda');
  assert.ok(/id="navToggle"/.test(shellHtml), 'falta la hamburguesa del catálogo');
  assert.ok(
    /<iswc-button[^>]*id="navToggle"[^>]*variant="plain"/.test(shellHtml),
    'navToggle debe ser iswc-button variant=plain',
  );
  assert.ok(/matchMedia\('\(max-width: 640px\)'\)/.test(gallery), 'el escalón móvil es 640px (en app/app.ts)');
  assert.ok(
    /mainSplit\.setAttribute\('collapse', 'start'\)/.test(gallery),
    'en móvil el split cede todo el ancho al preview (en app/app.ts)',
  );
  assert.ok(
    /navDrawer'\)\?\.hide\?\.\(\)/.test(gallery),
    'elegir un componente debe cerrar el catálogo (en app/app.ts)',
  );
  assert.ok(
    !/mainSplit\.orientation = mql\.matches/.test(gallery),
    'el apilado vertical en móvil quedó reemplazado por el drawer (en app/app.ts)',
  );
  assert.ok(/\.shell-menu-btn/.test(shellCss), 'la hamburguesa del shell necesita estilo propio');
});

test('galería: header sticky con herramienta para compactar paneles (TTL 1h)', () => {
  const gallery = read('src', 'app', 'app.ts');
  const estado = read('src', 'components', 'layout', 'utils', 'doc-demo-estado.ts');
  assert.ok(/id="panelsCompactBtn"/.test(shellHtml), 'falta el btn de compactar paneles');
  assert.ok(/class="shell-tools"/.test(shellHtml), 'falta el cluster shell-tools en el header');
  assert.ok(/position:\s*sticky/.test(shellCss), 'shell-bar debe ser sticky');
  assert.ok(/PANELS_TTL_MS\s*=\s*3_600_000/.test(estado), 'TTL de paneles debe ser 1h');
  assert.ok(/panelsCompact/.test(estado) && /savedAt/.test(estado), 'prefs de paneles con savedAt');
  assert.ok(
    /getComponentPrefs/.test(estado) && /setComponentPrefs/.test(estado),
    'galería debe persistir vía prefs compartidas (no setItem suelto)',
  );
  assert.ok(
    /dataset\.panelsCompact/.test(gallery) && /iswc-panels-compact-change/.test(gallery),
    'debe notificar al preview-component el modo compacto forzado',
  );
  const preview = read('src', 'components', 'layout', 'preview-component.ts');
  assert.ok(
    /#isForceCompact|dataset\?\.panelsCompact/.test(preview),
    'preview-component debe respetar body.dataset.panelsCompact',
  );
});

export default lista();

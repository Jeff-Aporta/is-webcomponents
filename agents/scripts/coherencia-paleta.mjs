// @contexto INDICE.md · agents/scripts/README.md
// coherencia-paleta.mjs — comprueba, en Edge headless, que una app ISWC mantiene la COHERENCIA de paleta y modo.
//
//   deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=<url> [--salida=<carpeta>]
//          [--paletas=a,b,c] [--modos=dark,light] [--sin-capturas] [--json] [--timeout=<ms>] [--ayuda]
//
// Con Node también vale (`node agents/scripts/coherencia-paleta.mjs --url=…`) si hay `node_modules` con
// `playwright`; el import map del kit ya lo trae para Deno.
//
// Qué comprueba, para cada paleta × modo (25 paletas × 2 modos = 50 combinaciones por defecto):
//
//   (a) coherencia de modo: una superficie NO mantiene el mismo fondo en dark y en light (sería un color fijo
//       ajeno al tema);
//   (b) modo: ninguna superficie queda con fondo fijo oscuro (luminancia < 0.2) en light, ni con fondo fijo
//       claro (luminancia > 0.85) en dark;
//   (c) contraste: el texto de una superficie tiene ≥ 4.5:1 contra su fondo (el texto decorativo —iconos,
//       svgs— no se reporta como fallo);
//   (d) marca: `--iswc-color-brand` (reserva `--iswc-accent`) CAMBIA al cambiar de paleta; si dos paletas
//       distintas dan la misma marca, la marca no sigue a la paleta;
//   (e) la app acepta los atributos: `<html data-palette>` y `<html data-theme>` siguen puestos tras el cambio y
//       el modo cambia de verdad el fondo de alguna superficie.
//
// Excepción documentada: una superficie cuyo fondo es EXACTAMENTE el color de marca de la paleta activa (los
// botones primarios) se salta (a) y (b): la marca sigue a la paleta, no al modo.
// Otra excepción, la de los COLORES SEMÁNTICOS del kit (éxito, aviso, peligro, info, error): son del tema y
// no cambian con el modo a propósito (un verde de «terminado» es verde en oscuro y en claro), así que (a) y
// (b) tampoco los miran. Lo que sí se mira es el contraste (c).
//
// Salida: 0 verde · 1 hay fallos · 2 uso inválido (o el navegador no se puede lanzar). Con `--json` el informe
// sale en JSON. Las capturas van a `--salida` (por defecto `.tmp/coherencia-paleta`, carpeta temporal del repo:
// el informe dice siempre la ruta).
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import process from 'node:process';

const RAIZ_KIT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Contrato de contraste (WCAG AA para texto normal). */
export const UMBRAL_CONTRASTE = 4.5;
/** Un fondo con menos de esta luminancia es "oscuro" (no vale en modo claro). */
export const UMBRAL_OSCURO = 0.2;
/** Un fondo con más de esta luminancia es "claro" (no vale en modo oscuro). */
export const UMBRAL_CLARO = 0.85;
/** El lienzo del navegador es blanco: fondo de última instancia, no una decisión de diseño. */
const COLOR_CANVAS = [255, 255, 255];
/** Profundidad y número de nodos que se recorren (incluidos shadow roots abiertos). */
const MAX_PROFUNDIDAD = 12;
const MAX_NODOS = 3000;
/** Espera de asentado tras cambiar el tema: dos cuadros + un descanso corto. */
const ASENTADO_MS = 60;
/**
 * Los tokens SEMÁNTICOS del kit: los colores de estado (éxito, aviso, peligro, info, error). Son del tema, pero
 * no cambian con el modo a propósito: un verde de «terminado» es verde en oscuro y en claro.
 */
export const TOKENS_SEMANTICOS = [
  '--iswc-color-success',
  '--iswc-color-warning',
  '--iswc-color-danger',
  '--iswc-color-info',
  '--iswc-color-error',
];

// ─── Color (funciones puras: se prueban sin navegador) ────────────────────────

/**
 * Convierte un color CSS (`rgb`, `rgba`, `#rgb`, `#rrggbb`, `transparent`) a `{ r, g, b, a }`.
 * Devuelve `null` si el texto no es un color que se entienda.
 */
export function parseColor(css) {
  if (typeof css !== 'string') return null;
  const t = css.trim().toLowerCase();
  if (!t) return null;
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3,8})$/.exec(t);
  if (hex) {
    const h = hex[1];
    if (h.length === 3 || h.length === 4) {
      const c = [...h].map((x) => parseInt(x + x, 16));
      return { r: c[0], g: c[1], b: c[2], a: h.length === 4 ? c[3] / 255 : 1 };
    }
    if (h.length === 6 || h.length === 8) {
      const c = [];
      for (let i = 0; i < h.length; i += 2) c.push(parseInt(h.slice(i, i + 2), 16));
      return { r: c[0], g: c[1], b: c[2], a: h.length === 8 ? c[3] / 255 : 1 };
    }
    return null;
  }
  const rgb = /^rgba?\(([^)]*)\)$/.exec(t);
  if (rgb) {
    const partes = rgb[1].split(/[\s,/]+/).filter(Boolean);
    if (partes.length < 3) return null;
    const numero = (v) => (v.endsWith('%') ? (parseFloat(v) * 255) / 100 : parseFloat(v));
    const r = numero(partes[0]);
    const g = numero(partes[1]);
    const b = numero(partes[2]);
    if (![r, g, b].every((n) => Number.isFinite(n))) return null;
    const aCrudo = partes[3];
    const a = aCrudo === undefined ? 1 : (aCrudo.endsWith('%') ? parseFloat(aCrudo) / 100 : parseFloat(aCrudo));
    return { r, g, b, a: Number.isFinite(a) ? a : 1 };
  }
  // `color(srgb r g b [/ a])`: lo que el navegador devuelve para `color-mix()` y para los
  // tokens del kit (que son color-mix/oklch). Sin esto, la superficie no se puede medir.
  const srgb = /^color\(srgb\s+([^)]*)\)$/.exec(t);
  if (srgb) {
    const partes = srgb[1].split(/[\s,/]+/).filter(Boolean);
    if (partes.length < 3) return null;
    const numero = (v) => (v.endsWith('%') ? parseFloat(v) * 2.55 : parseFloat(v) * 255);
    const r = numero(partes[0]);
    const g = numero(partes[1]);
    const b = numero(partes[2]);
    if (![r, g, b].every((n) => Number.isFinite(n))) return null;
    const aCrudo = partes[3];
    const a = aCrudo === undefined ? 1 : (aCrudo.endsWith('%') ? parseFloat(aCrudo) / 100 : parseFloat(aCrudo));
    return { r, g, b, a: Number.isFinite(a) ? a : 1 };
  }
  // `color(srgb-linear ...)`: la misma escala, pero lineal (0-1 ya linealizado).
  const lineal = /^color\(srgb-linear\s+([^)]*)\)$/.exec(t);
  if (lineal) {
    const partes = lineal[1].split(/[\s,/]+/).filter(Boolean);
    if (partes.length < 3) return null;
    const aLineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const aCrudo = partes[3];
    const a = aCrudo === undefined ? 1 : (aCrudo.endsWith('%') ? parseFloat(aCrudo) / 100 : parseFloat(aCrudo));
    return {
      r: aLineal(partes[0]) * 255,
      g: aLineal(partes[1]) * 255,
      b: aLineal(partes[2]) * 255,
      a: Number.isFinite(a) ? a : 1,
    };
  }
  return null;
}

/** Luminancia relativa (WCAG) de un color `[r, g, b]` (0-255). */
export function luminancia(rgb) {
  const lineal = (c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lineal(rgb[0]) + 0.7152 * lineal(rgb[1]) + 0.0722 * lineal(rgb[2]);
}

/** Ratio de contraste WCAG entre dos colores `[r, g, b]`. */
export function contraste(a, b) {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Compone un color semitransparente (`fg`) sobre un color opaco (`bg`). */
export function componer(fg, bg) {
  const a = fg.a ?? 1;
  if (a >= 1) return [fg.r, fg.g, fg.b];
  return [
    fg.r * a + bg[0] * (1 - a),
    fg.g * a + bg[1] * (1 - a),
    fg.b * a + bg[2] * (1 - a),
  ];
}

/**
 * Fondo efectivo de una superficie: `cadena` es la lista de `background-color` desde el elemento hacia arriba
 * (el primero es el del elemento). Se compone de la raíz hacia el elemento sobre el lienzo del navegador.
 */
export function fondoEfectivo(cadena) {
  let fondo = COLOR_CANVAS.slice();
  for (let i = cadena.length - 1; i >= 0; i--) {
    const c = parseColor(cadena[i]);
    if (!c) continue;
    fondo = componer(c, fondo);
  }
  return fondo;
}

/** ¿Son el mismo color? Compara el color compuesto sobre el lienzo (tolerancia de un canal). */
function mismoColor(a, b) {
  if (!a || !b) return false;
  const ea = componer(a, COLOR_CANVAS);
  const eb = componer(b, COLOR_CANVAS);
  return Math.abs(ea[0] - eb[0]) < 0.6 && Math.abs(ea[1] - eb[1]) < 0.6 && Math.abs(ea[2] - eb[2]) < 0.6;
}

// ─── Evaluación (función pura: el guardián la prueba sin navegador) ────────────

/**
 * Evalúa el informe medido y devuelve los fallos por regla.
 *
 * `informe.combinaciones` es una lista de `{ paleta, modo, marca, dataPalette, dataTheme, superficies }`, y cada
 * superficie es `{ selector, fondo, cadena, texto, tieneTexto }` (tal cual lo devuelve la página).
 *
 * Devuelve `{ fallos, resumen }`; cada fallo lleva `regla`, `selector`, `color`, `paleta`, `modo` y `motivo`.
 */
export function evaluar(informe) {
  const fallos = [];
  const combinaciones = informe.combinaciones ?? [];
  const modos = informe.modos ?? [...new Set(combinaciones.map((c) => c.modo))];
  const paletas = informe.paletas ?? [...new Set(combinaciones.map((c) => c.paleta))];
  const anadir = (f) => fallos.push(f);

  // (b) modo: fondo fijo oscuro en claro / fondo fijo claro en oscuro.
  // (c) contraste: el texto de la superficie contra su fondo efectivo.
  for (const c of combinaciones) {
    const marca = parseColor(c.marca ?? '');
    const semanticos = (c.semanticos ?? []).map((x) => parseColor(x)).filter(Boolean);
    const tema = (c.tema ?? []).map((x) => parseColor(x)).filter(Boolean);
    const delTema = [...semanticos, ...tema];
    for (const s of c.superficies ?? []) {
      const propio = parseColor(s.fondo ?? '');
      const cadena = s.cadena?.length ? s.cadena : [s.fondo ?? ''];
      const efectivo = fondoEfectivo(cadena);
      const esMarca = !!(propio && marca && propio.a >= 1 && mismoColor(propio, marca));
      // Un color del TEMA (un token `--iswc-*`: el fondo, la marca, el verde de «terminado»…) no es un color
      // fijo ajeno: sale del tema. Lo que se busca es lo escrito a mano en el CSS de la app.
      const esSemantico = !!(propio && propio.a > 0 && delTema.some((sc) => mismoColor(propio, sc)));
      if (propio && propio.a > 0 && !esMarca && !esSemantico) {
        const lum = luminancia(efectivo);
        if (c.modo === 'light' && lum < UMBRAL_OSCURO) {
          anadir({
            regla: 'b',
            selector: s.selector,
            color: s.fondo,
            paleta: c.paleta,
            modo: c.modo,
            motivo: `fondo fijo oscuro (luminancia ${lum.toFixed(3)} < ${UMBRAL_OSCURO}) en modo claro`,
          });
        }
        if (c.modo === 'dark' && lum > UMBRAL_CLARO) {
          anadir({
            regla: 'b',
            selector: s.selector,
            color: s.fondo,
            paleta: c.paleta,
            modo: c.modo,
            motivo: `fondo fijo claro (luminancia ${lum.toFixed(3)} > ${UMBRAL_CLARO}) en modo oscuro`,
          });
        }
      }
      if (s.tieneTexto && s.texto) {
        const t = parseColor(s.texto);
        if (t) {
          const sobre = componer(t, efectivo);
          const ratio = contraste(efectivo, sobre);
          if (ratio < UMBRAL_CONTRASTE) {
            anadir({
              regla: 'c',
              selector: s.selector,
              color: s.texto,
              paleta: c.paleta,
              modo: c.modo,
              motivo: `contraste ${ratio.toFixed(2)}:1 < ${UMBRAL_CONTRASTE}:1 entre el texto y su fondo`,
            });
          }
        }
      }
    }
  }

  // (a) coherencia de modo: el mismo fondo en dark y en light.
  const porPaleta = new Map();
  for (const c of combinaciones) {
    if (!porPaleta.has(c.paleta)) porPaleta.set(c.paleta, new Map());
    const porModo = porPaleta.get(c.paleta);
    if (!porModo.has(c.modo)) porModo.set(c.modo, new Map());
    for (const s of c.superficies ?? []) porModo.get(c.modo).set(s.selector, s);
  }
  for (const [paleta, porModo] of porPaleta) {
    const modosDeLaPaleta = [...porModo.keys()];
    if (modosDeLaPaleta.length < 2) continue;
    const marcadores = porModo.get(modosDeLaPaleta[0]);
    for (const [selector, s] of marcadores) {
      const propio = parseColor(s.fondo ?? '');
      if (!propio || propio.a <= 0) continue;
      let igual = true;
      for (const modo of modosDeLaPaleta.slice(1)) {
        const otro = porModo.get(modo).get(selector);
        if (!otro) { igual = false; break; }
        const p2 = parseColor(otro.fondo ?? '');
        if (!p2 || p2.a <= 0) { igual = false; break; }
        if (!mismoColor(propio, p2)) { igual = false; break; }
      }
      if (!igual) continue;
      const combinacion = combinaciones.find((c) => c.paleta === paleta);
      const marca = parseColor(combinacion?.marca ?? '');
      if (marca && propio.a >= 1 && mismoColor(propio, marca)) continue; // excepción de la marca
      // Excepción de los colores DEL TEMA: un token `--iswc-*` (el verde de «terminado», el aviso…) es del
      // tema y no cambia con el modo a propósito. Lo que se busca es el color escrito a mano en la app.
      const delTema = [
        ...(combinacion?.semanticos ?? []),
        ...(combinacion?.tema ?? []),
      ].map((x) => parseColor(x)).filter(Boolean);
      if (propio.a > 0 && delTema.some((sc) => mismoColor(propio, sc))) continue;
      anadir({
        regla: 'a',
        selector,
        color: s.fondo,
        paleta,
        modo: modosDeLaPaleta.join('+'),
        motivo: `el fondo no cambia entre los modos (${modosDeLaPaleta.join(' y ')}): color fijo ajeno al tema`,
      });
    }
  }

  // (d) marca: el color de marca cambia al cambiar de paleta.
  const marcaPorPaleta = new Map();
  for (const c of combinaciones) {
    if (!marcaPorPaleta.has(c.paleta)) marcaPorPaleta.set(c.paleta, c.marca ?? null);
  }
  for (const [paleta, marca] of marcaPorPaleta) {
    if (!marca) {
      anadir({
        regla: 'd',
        selector: 'html',
        color: null,
        paleta,
        modo: 'dark+light',
        motivo: 'la app no publica --iswc-color-brand (ni --iswc-accent): no hay marca que siga a la paleta',
      });
    }
  }
  const vistas = [...marcaPorPaleta.entries()].filter(([, m]) => !!m);
  for (let i = 0; i < vistas.length; i++) {
    for (let j = i + 1; j < vistas.length; j++) {
      const [p1, m1] = vistas[i];
      const [p2, m2] = vistas[j];
      if (p1 === p2) continue;
      if (!mismoColor(parseColor(m1), parseColor(m2))) continue;
      anadir({
        regla: 'd',
        selector: 'html',
        color: m1,
        paleta: p1,
        modo: 'dark+light',
        paletas: [p1, p2],
        motivo: `las paletas "${p1}" y "${p2}" dan la misma marca (${m1}): la marca no sigue a la paleta`,
      });
    }
  }

  // (e) la app acepta `data-palette` y `data-theme`.
  for (const c of combinaciones) {
    if (c.dataPalette !== c.paleta) {
      anadir({
        regla: 'e',
        selector: 'html',
        color: c.dataPalette ?? null,
        paleta: c.paleta,
        modo: c.modo,
        motivo: `la app no dejó data-palette="${c.paleta}" en <html> (quedó "${c.dataPalette ?? ''}")`,
      });
    }
    if (c.dataTheme !== c.modo) {
      anadir({
        regla: 'e',
        selector: 'html',
        color: c.dataTheme ?? null,
        paleta: c.paleta,
        modo: c.modo,
        motivo: `la app no dejó data-theme="${c.modo}" en <html> (quedó "${c.dataTheme ?? ''}")`,
      });
    }
  }
  for (const [paleta, porModo] of porPaleta) {
    const modosDeLaPaleta = [...porModo.keys()];
    if (modosDeLaPaleta.length < 2) continue;
    const superficiesTotales = [...porModo.values()].reduce((n, m) => n + m.size, 0);
    if (!superficiesTotales) {
      anadir({
        regla: 'e',
        selector: 'html',
        color: null,
        paleta,
        modo: modosDeLaPaleta.join('+'),
        motivo: 'la app no pinta ninguna superficie: no hay nada que comprobar',
      });
      continue;
    }
    let cambia = false;
    const base = porModo.get(modosDeLaPaleta[0]);
    for (const [selector, s] of base) {
      const otro = porModo.get(modosDeLaPaleta[1]).get(selector);
      if (!otro) continue;
      const a = fondoEfectivo(s.cadena?.length ? s.cadena : [s.fondo ?? '']);
      const b = fondoEfectivo(otro.cadena?.length ? otro.cadena : [otro.fondo ?? '']);
      if (Math.abs(a[0] - b[0]) > 0.6 || Math.abs(a[1] - b[1]) > 0.6 || Math.abs(a[2] - b[2]) > 0.6) { cambia = true; break; }
    }
    if (!cambia) {
      anadir({
        regla: 'e',
        selector: 'html',
        color: null,
        paleta,
        modo: modosDeLaPaleta.join('+'),
        motivo: 'el modo no cambia el fondo de ninguna superficie: la app no aplica data-theme',
      });
    }
  }

  const fallosPorRegla = { a: 0, b: 0, c: 0, d: 0, e: 0 };
  for (const f of fallos) fallosPorRegla[f.regla] = (fallosPorRegla[f.regla] ?? 0) + 1;
  return {
    fallos,
    resumen: {
      combinaciones: combinaciones.length,
      fallosPorRegla,
      totalFallos: fallos.length,
      veredicto: fallos.length ? 'rojo' : 'verde',
    },
  };
}

// ─── La página: qué se mide en cada combinación ───────────────────────────────

/**
 * Se ejecuta dentro de la página: recoge las superficies con su fondo, su borde y su texto.
 * Devuelve datos planos (sin nodos) para poder compararlos desde Node.
 */
function recogerEnPagina(cfg) {
  const { maxProfundidad, maxNodos } = cfg;
  const tokensSemanticos = cfg.semanticos ?? [];
  const html = document.documentElement;
  const colorDe = (el, prop) => getComputedStyle(el).getPropertyValue(prop).trim();
  const tieneTextoPropio = (el) => {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
    return false;
  };
  const primerConTexto = (el) => {
    const cola = [...el.children];
    let i = 0;
    while (i < cola.length && i < 300) {
      const c = cola[i++];
      if (tieneTextoPropio(c)) return c;
      for (const n of c.children) cola.push(n);
    }
    return null;
  };
  const cadenaDe = (el) => {
    const cadena = [];
    let n = el.parentElement;
    while (n && cadena.length < 40) {
      cadena.push(colorDe(n, 'background-color'));
      const raiz = n.getRootNode();
      n = n.parentElement || (raiz && raiz.host) || null;
    }
    return cadena;
  };
  const parteDe = (el) => {
    const tag = el.tagName.toLowerCase();
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const clases = [...el.classList].filter((c) => c && !/^(is-|js-|css-)/.test(c)).slice(0, 2);
    let s = tag;
    if (clases.length) s += '.' + clases.map((c) => CSS.escape(c)).join('.');
    const padre = el.parentElement;
    if (padre) {
      const hermanos = [...padre.children].filter((c) => c.tagName === el.tagName);
      if (hermanos.length > 1) s += ':nth-of-type(' + (hermanos.indexOf(el) + 1) + ')';
    }
    return s;
  };
  const selectorDe = (el) => {
    const partes = [];
    let n = el;
    while (n && n.nodeType === 1) {
      partes.push({ sel: parteDe(n), raiz: n.getRootNode() });
      const padre = n.parentElement;
      const raiz = n.getRootNode();
      const host = raiz && raiz.host ? raiz.host : null;
      if (padre) { n = padre; continue; }
      if (host) { n = host; continue; }
      break;
    }
    partes.reverse();
    let salida = '';
    for (let i = 0; i < partes.length; i++) {
      if (i === 0) { salida = partes[i].sel; continue; }
      salida += (partes[i].raiz === partes[i - 1].raiz ? ' > ' : ' >>> ') + partes[i].sel;
    }
    return salida;
  };
  const marcaDe = () => {
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;';
    probe.style.color = 'var(--iswc-color-brand, var(--iswc-accent, transparent))';
    (document.body || html).appendChild(probe);
    const valor = getComputedStyle(probe).color;
    probe.remove();
    return valor && valor !== 'rgba(0, 0, 0, 0)' ? valor : null;
  };

  /** Los colores semanticos del kit, tal como estan en ESTE modo (cambian con la paleta, no con el modo). */
  const semanticosDe = () => {
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;';
    (document.body || html).appendChild(probe);
    const salida = [];
    for (const token of tokensSemanticos) {
      probe.style.color = 'rgb(1, 2, 3)';
      probe.style.color = `var(${token})`;
      const valor = getComputedStyle(probe).color;
      if (valor && valor !== 'rgb(1, 2, 3)') salida.push(valor);
    }
    probe.remove();
    return salida;
  };

  /**
   * Los colores del TEMA: el valor de cada token `--iswc-*` de la pagina, tal como queda en ESTE modo y ESTA
   * paleta. Una superficie con uno de esos colores sale del tema (no es un color fijo ajeno): es lo que
   * distingue «el verde de terminado» (del tema) de «#3fb950 escrito a mano en el CSS de la app» (ajeno).
   */
  const temaDe = () => {
    const cs = getComputedStyle(html);
    const nombres = [];
    for (let i = 0; i < cs.length; i++) {
      const n = cs[i];
      if (n.startsWith('--iswc-')) nombres.push(n);
    }
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;';
    (document.body || html).appendChild(probe);
    const salida = [];
    for (const n of nombres) {
      probe.style.color = 'rgb(1, 2, 3)'; // centinela: si el token no es un color, se queda
      probe.style.color = `var(${n})`;
      const valor = getComputedStyle(probe).color;
      if (valor && valor !== 'rgb(1, 2, 3)') salida.push(valor);
    }
    probe.remove();
    return salida;
  };

  const elementos = [];
  const visitar = (raiz, prof) => {
    if (elementos.length >= maxNodos) return;
    for (const el of raiz.children ?? []) {
      if (elementos.length >= maxNodos) return;
      elementos.push({ el, prof });
      if (el.shadowRoot) visitar(el.shadowRoot, prof + 1);
      if (prof + 1 <= maxProfundidad) visitar(el, prof + 1);
    }
  };
  visitar(document, 0);

  const superficies = [];
  for (const { el } of elementos) {
    const cs = getComputedStyle(el);
    const fondo = cs.backgroundColor;
    const lados = [
      [cs.borderTopWidth, cs.borderTopColor],
      [cs.borderRightWidth, cs.borderRightColor],
      [cs.borderBottomWidth, cs.borderBottomColor],
      [cs.borderLeftWidth, cs.borderLeftColor],
    ];
    let borde = null;
    for (const [ancho, color] of lados) {
      if (parseFloat(ancho) > 0 && color && color !== 'rgba(0, 0, 0, 0)') { borde = color; break; }
    }
    const fondoTransparente = !fondo || fondo === 'rgba(0, 0, 0, 0)' || fondo === 'transparent';
    if (fondoTransparente && !borde) continue; // no es superficie
    const propio = tieneTextoPropio(el);
    const hijo = propio ? null : primerConTexto(el);
    const texto = propio ? cs.color : (hijo ? getComputedStyle(hijo).color : cs.color);
    superficies.push({
      selector: selectorDe(el),
      fondo,
      cadena: [fondo, ...cadenaDe(el)],
      borde,
      texto,
      tieneTexto: propio || !!hijo,
    });
  }

  return {
    marca: marcaDe(),
    semanticos: semanticosDe(),
    tema: temaDe(),
    dataPalette: html.getAttribute('data-palette'),
    dataTheme: html.getAttribute('data-theme'),
    superficies,
  };
}

// ─── El navegador ─────────────────────────────────────────────────────────────

/**
 * Abre Edge headless. Si la máquina no tiene Edge, se usa el Chromium que trae Playwright y se avisa
 * en el informe (nunca el Chrome del usuario). La reserva usa `launchPersistentContext` a propósito: el
 * guardián `solo-edge` vigila que todo `chromium.launch` lleve `msedge`.
 */
async function abrirNavegador() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (e) {
    throw new Error(`no se encuentra el paquete "playwright" (${String(e.message).slice(0, 120)}): con Deno lo trae el import map del kit; con Node hace falta \`npm i playwright\``);
  }
  try {
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    return {
      canal: 'Edge headless (msedge)',
      nota: null,
      nuevaPagina: () => browser.newPage(),
      cerrar: async () => { await Promise.race([browser.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 5000))]); },
    };
  } catch (e) {
    const motivo = String(e.message ?? e).split('\n')[0].slice(0, 160);
    const contexto = await chromium.launchPersistentContext(join(tmpdir(), 'coherencia-paleta-perfil'), {
      headless: true,
      executablePath: chromium.executablePath(),
    });
    return {
      canal: 'Chromium de Playwright (sin Edge en esta máquina)',
      nota: `no se pudo lanzar Edge (${motivo}): se usa el Chromium de Playwright`,
      nuevaPagina: () => contexto.newPage(),
      cerrar: async () => { await Promise.race([contexto.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 5000))]); },
    };
  }
}

// ─── Paletas del kit ──────────────────────────────────────────────────────────

/** Los valores de las paletas del kit (`src/styles/palettes.json`): la fuente única. */
export function leerPaletas(raiz = RAIZ_KIT) {
  const rutas = [join(raiz, 'src', 'styles', 'palettes.json'), join(process.cwd(), 'src', 'styles', 'palettes.json')];
  for (const ruta of rutas) {
    if (!existsSync(ruta)) continue;
    try {
      const datos = JSON.parse(readFileSync(ruta, 'utf8'));
      const lista = (Array.isArray(datos) ? datos : datos.palettes ?? []).map((p) => p.value).filter(Boolean);
      if (lista.length) return lista;
    } catch { /* se prueba la siguiente ruta */ }
  }
  return [];
}

// ─── CLI ──────────────────────────────────────────────────────────────────────

const AYUDA = `coherencia-paleta — comprueba la coherencia de paleta y modo de una app ISWC (Edge headless).

uso:
  deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=<url> [opciones]

opciones:
  --url=<url>        página que se comprueba (obligatoria)
  --salida=<carpeta> carpeta de las capturas (por defecto .tmp/coherencia-paleta)
  --paletas=a,b,c    paletas a comprobar (por defecto: las 25 del kit)
  --modos=dark,light modos a comprobar (por defecto: los dos)
  --sin-capturas     no guardar capturas
  --json             imprime el informe en JSON
  --timeout=<ms>     plazo de carga de la página (por defecto 30000)
  --ayuda            esta ayuda

salida: 0 verde · 1 hay fallos · 2 uso inválido.
`;

/** Opciones desde argv (`--clave=valor` o `--bandera`). */
export function opcionesDeArgv(argv) {
  const o = {};
  for (const a of argv) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
    if (m) o[m[1]] = m[2] ?? true;
  }
  return {
    url: o.url ?? null,
    salida: o.salida ?? null,
    paletas: o.paletas ? String(o.paletas).split(',').map((s) => s.trim()).filter(Boolean) : null,
    modos: o.modos ? String(o.modos).split(',').map((s) => s.trim()).filter(Boolean) : null,
    sinCapturas: !!o['sin-capturas'],
    json: !!o.json,
    timeout: Number(o.timeout ?? 30_000),
    ayuda: !!o.ayuda,
  };
}

/** Mide la página y devuelve el informe completo (medición + evaluación). */
export async function medirCoherencia(op) {
  const paletas = op.paletas ?? leerPaletas();
  if (!paletas.length) {
    throw new Error('no se encuentra la lista de paletas del kit (src/styles/palettes.json): usa --paletas=a,b,c');
  }
  const modos = op.modos ?? ['dark', 'light'];
  const salida = resolve(op.salida ?? join(process.cwd(), '.tmp', 'coherencia-paleta'));
  const navegador = await abrirNavegador();
  const combinaciones = [];
  const capturas = [];
  try {
    const page = await navegador.nuevaPagina();
    await page.goto(op.url, { waitUntil: 'load', timeout: op.timeout });
    for (const paleta of paletas) {
      for (const modo of modos) {
        await page.evaluate(({ p, m }) => {
          document.documentElement.setAttribute('data-palette', p);
          document.documentElement.setAttribute('data-theme', m);
        }, { p: paleta, m: modo });
        await page.evaluate((ms) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))), ASENTADO_MS);
        const datos = await page.evaluate(recogerEnPagina, {
          maxProfundidad: MAX_PROFUNDIDAD,
          maxNodos: MAX_NODOS,
          semanticos: TOKENS_SEMANTICOS,
        });
        combinaciones.push({ paleta, modo, ...datos });
        if (!op.sinCapturas) {
          const evaluacion = evaluar({ paletas, modos, combinaciones });
          const hayFallo = evaluacion.fallos.some((f) => f.paleta === paleta && (f.modo === modo || f.modo.includes(modo)));
          if (hayFallo) {
            mkdirSync(salida, { recursive: true });
            const archivo = join(salida, `fallo-${paleta}-${modo}.png`);
            await page.screenshot({ path: archivo });
            capturas.push(archivo);
          }
        }
      }
    }
    if (!op.sinCapturas && !capturas.length) {
      mkdirSync(salida, { recursive: true });
      for (const [paleta, modo] of [[paletas[0], modos[0]], [paletas[0], modos[modos.length - 1]]]) {
        await page.evaluate(({ p, m }) => {
          document.documentElement.setAttribute('data-palette', p);
          document.documentElement.setAttribute('data-theme', m);
        }, { p: paleta, m: modo });
        await page.evaluate((ms) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))), ASENTADO_MS);
        const archivo = join(salida, `ejemplo-${paleta}-${modo}.png`);
        await page.screenshot({ path: archivo });
        capturas.push(archivo);
      }
    }
  } finally {
    await navegador.cerrar();
  }
  const evaluacion = evaluar({ paletas, modos, combinaciones });
  return {
    url: op.url,
    paletas,
    modos,
    navegador: navegador.canal,
    nota: navegador.nota,
    capturas: op.sinCapturas ? [] : capturas,
    combinaciones,
    fallos: evaluacion.fallos,
    resumen: evaluacion.resumen,
  };
}

/** Informe legible del veredicto. */
export function informeLegible(informe) {
  const lineas = [];
  lineas.push(`COHERENCIA DE PALETA Y MODO — ${informe.url}`);
  lineas.push(`- navegador: ${informe.navegador}${informe.nota ? ` (${informe.nota})` : ''}`);
  lineas.push(`- paletas: ${informe.paletas.length} · modos: ${informe.modos.join(', ')} · combinaciones: ${informe.resumen.combinaciones}`);
  if (informe.fallos.length) {
    lineas.push('');
    lineas.push(`FALLOS (${informe.fallos.length}):`);
    for (const f of informe.fallos) {
      lineas.push(`  [${f.regla}] ${f.selector} · color ${f.color ?? '—'} · paleta ${f.paleta} · modo ${f.modo} · ${f.motivo}`);
    }
  }
  lineas.push('');
  lineas.push('RESUMEN:');
  lineas.push(`  combinaciones comprobadas: ${informe.resumen.combinaciones}`);
  lineas.push(`  fallos por regla: a=${informe.resumen.fallosPorRegla.a} · b=${informe.resumen.fallosPorRegla.b} · c=${informe.resumen.fallosPorRegla.c} · d=${informe.resumen.fallosPorRegla.d} · e=${informe.resumen.fallosPorRegla.e}`);
  lineas.push(`  VEREDICTO: ${informe.resumen.veredicto}`);
  if (informe.capturas.length) lineas.push(`  capturas: ${informe.capturas.length} en ${informe.capturas[0].replace(/[\\/][^\\/]+$/, '')}`);
  return lineas.join('\n');
}

if (import.meta.main ?? (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  const op = opcionesDeArgv(process.argv.slice(2));
  if (op.ayuda) {
    console.log(AYUDA);
    process.exit(0);
  }
  if (!op.url || !String(op.url).trim()) {
    console.error('coherencia-paleta: falta --url=<url> (la página que se comprueba)');
    console.error(AYUDA);
    process.exit(2);
  }
  if (!Number.isFinite(op.timeout) || op.timeout <= 0) {
    console.error(`coherencia-paleta: --timeout inválido (${op.timeout})`);
    process.exit(2);
  }
  try {
    const informe = await medirCoherencia(op);
    if (op.json) console.log(JSON.stringify(informe, null, 1));
    else console.log(informeLegible(informe));
    process.exit(informe.resumen.veredicto === 'verde' ? 0 : 1);
  } catch (e) {
    console.error(`coherencia-paleta: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(2);
  }
}

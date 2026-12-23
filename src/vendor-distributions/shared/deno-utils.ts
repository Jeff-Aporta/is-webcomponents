// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/specs/repo/spec.md
// deno-utils.ts — el PIN del MÓDULO COMPARTIDO `deno-utils` (repo público `Jeff-Aporta/deno-utils`).
//
// El módulo vive UNA sola vez, en su repo: el kit NO lo copia (no hay carpeta `vendor/` en este repo).
// Se consume POR CDN con pin por SHA: la URL literal va en el `import` de quien lo usa (los specifiers
// no se pueden calcular en un import, así que el SHA está escrito a mano y aquí; el guardián
// `agents/tests/governance/quality/deno-utils-pin.test.ts` comprueba que NO se desincronicen).
//
// Perfil: shared. Vendor: `dist/cdn/vendor-distributions/shared/deno-utils.ts` → carpeta `ISU/` del consumidor.
// Skill: agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
// Doc: https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/specs/repo/spec.md

/** Repo del módulo compartido (único, público). */
export const DENO_UTILS_REPO = "Jeff-Aporta/deno-utils";

/** SHA pineado (40 hex): el commit donde el módulo cambió por última vez. */
export const DENO_UTILS_SHA = "6d23b28c6b0793446ad641e262a9498e27037fce";

/** Base del consumo por CDN (jsDelivr, GitHub, pin por SHA). */
export const DENO_UTILS_BASE = `https://cdn.jsdelivr.net/gh/${DENO_UTILS_REPO}@${DENO_UTILS_SHA}/`;

/** Módulos que consume el kit del módulo compartido. */
export const DENO_UTILS_MODULES = ["ficheros", "reintentos"] as const;

/** Ficheros que consume el kit del módulo compartido (`<modulo>/<fichero>`). */
export const DENO_UTILS_FILES = ["ficheros/atomico.mjs", "reintentos/reintentar.mjs"] as const;

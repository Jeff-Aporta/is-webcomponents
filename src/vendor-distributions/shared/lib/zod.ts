// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main src/vendor-distributions/shared/lib/zod.ts
// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/05-zod-y-tipos.md
// Una sola copia de Zod en el CDN: los bundles de componentes la importan como
// `../lib/zod.min.mjs` (ver `external-components` en agents/scripts/build/build.mjs) en vez de
// inlinear ~300 KB cada uno.
//
// Perfil: shared. Vendor: `dist/cdn/vendor-distributions/shared/lib/zod.ts` → carpeta `ISU/` del consumidor (`tools/vendor.ts`, pin por fecha ISO). Sin imports relativos.
// Skill: agents/skills/iswc-foundation/references/05-zod-y-tipos.md
// Doc: https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/05-zod-y-tipos.md
export * from 'zod';

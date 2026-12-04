// @contexto INDICE.md · src/components/feedback/README.md
/**
 * Prompt canónico para agentes + helpers de ensamblaje.
 * Fuente de verdad en prosa: `agents/skills/iswc-base/PROMPT.md`
 * (se copia a `dist/cdn/skills/` en el build).
 */

/** Doc individual de skill/prompt referenciada por el prompt canónico. */

/** Doc general del kit. El MD del módulo lo aporta el panel (config.docs). Solo dos. */
import type { SkillDoc, LoadAgentPromptOpts, BuildLlmPromptOpts } from "@jeff-aporta/iswc-base/components/feedback/schemas/llm-agent-prompt.schemas.js";
export const SKILL_DOCS: readonly SkillDoc[] = [
  {
    label: 'Skill · kit (general)',
    url: 'https://github.com/Jeff-Aporta/is-webcomponents/blob/main/agents/skills/iswc-base/SKILL.md',
  },
];

/** Fallback corto si no se puede fetch de PROMPT.md. */
export const LLM_PROMPT_FALLBACK: string = [
  '# ISWC (Instrucciones para LLM)',
  '',
  'Utiliza **ISWC** exclusivamente mediante **CDN** (o `/iswc-base:local`).',
  'Nunca npm, npx, Bun, pnpm, Yarn, Vite, Webpack ni gestores de paquetes del kit.',
  'Reutiliza tags `is-*`. No inventes API. Lee skills + LLM.md de categoría + MD del módulo.',
  'Herramientas: `/iswc-base:build` · `/iswc-base:migrate` · `/iswc-base:local`.',
  'Iconos: `<iswc-icon icon="mdi:…">`. Tema: `data-theme` / `data-palette`.',
].join('\n');

let cachedPromptMd: string | null = null;
let loadPromise: Promise<string> | null = null;

/**
 * Resuelve URLs candidatas de PROMPT.md (src gallery + dist CDN).
 */
export function promptMdCandidates(importMetaUrl: string = import.meta.url): string[] {
  const list = [
    // dist/cdn/feedback/*.min.js → dist/cdn/skills/...
    // El layout PUBLICADO no cambia (dist/cdn/skills/): es el contrato de consumo.
    new URL('../skills/iswc-base/PROMPT.md', importMetaUrl).href,
    // dist/cdn/all.min.js → dist/cdn/skills/...
    new URL('./skills/iswc-base/PROMPT.md', importMetaUrl).href,
  ];
  const loc = globalThis as { location?: { origin?: string } };
  const origin = loc.location?.origin;
  if (typeof origin === 'string') {
    // En GitHub Pages se sirve la raíz del repo: la skill vive bajo `agents/skills/`.
    list.push(`${origin}/agents/skills/iswc-base/PROMPT.md`);
    list.push(`${origin}/dist/cdn/skills/iswc-base/PROMPT.md`);
  }
  return list;
}

/**
 * Carga y cachea el PROMPT.md canónico.
 */
export async function loadAgentPromptMd(opts: LoadAgentPromptOpts = {}): Promise<string> {
  if (cachedPromptMd && !opts.force) return cachedPromptMd;
  if (loadPromise && !opts.force) return loadPromise;

  loadPromise = (async () => {
    const urls = promptMdCandidates(opts.importMetaUrl || import.meta.url);
    for (const url of urls) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) continue;
        const text = await res.text();
        if (text && text.length > 80) {
          cachedPromptMd = text;
          return cachedPromptMd;
        }
      } catch { /* siguiente candidato */ }
    }
    cachedPromptMd = LLM_PROMPT_FALLBACK;
    return cachedPromptMd;
  })();

  try {
    return await loadPromise;
  } finally {
    loadPromise = null;
  }
}

/**
 * Ensambla el prompt copiable: PROMPT.md + SHA + docs del módulo.
 */
export function buildLlmPrompt(docs: readonly SkillDoc[], opts: BuildLlmPromptOpts = {}): string {
  const sha = opts.sha || 'main';
  let base = opts.base || cachedPromptMd || LLM_PROMPT_FALLBACK;
  base = base.replaceAll('{{SHA}}', sha);

  const lines = [base.trimEnd(), '', '## Referencias de este componente', ''];
  for (const d of docs || []) {
    if (!d?.url) continue;
    lines.push(`- ${d.label || 'Documentación'}: ${d.url}`);
  }
  return lines.join('\n');
}

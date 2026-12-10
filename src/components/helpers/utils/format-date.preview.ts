// @contexto INDICE.md · src/components/helpers/README.md
/**
 * Behavior de iswc-format-date: locales dinámicos + reloj en vivo (1 s).
 */
import type { PreviewMountContext } from '@jeff-aporta/iswc-base/previews/_kit/schemas/preview.schemas.ts';

let liveTimer: ReturnType<typeof setInterval> | null = null;
let mainRoot: HTMLElement | null = null;

function tickNow(): void {
  if (!mainRoot) return;
  const now = new Date().toISOString();
  for (const el of mainRoot.querySelectorAll<HTMLElement>('iswc-format-date')) {
    el.setAttribute('date', now);
  }
}

export async function mount(ctx: PreviewMountContext): Promise<void> {
  mainRoot = ctx.main;
  await customElements.whenDefined('iswc-format-date');

  const CANDIDATES: readonly string[] = [
    'es', 'es-CO', 'es-MX', 'es-AR',
    'en', 'en-US', 'en-GB',
    'pt-BR', 'pt-PT',
    'fr', 'fr-CA',
    'de', 'it', 'nl',
    'ja', 'zh-CN', 'zh-TW', 'ko',
    'ar', 'he', 'hi', 'th', 'tr', 'ru', 'uk', 'pl',
    'sv', 'fi', 'da', 'nb',
  ];

  const uiLang = document.documentElement.lang || 'es';
  const supported = Intl.DateTimeFormat.supportedLocalesOf([...CANDIDATES], { localeMatcher: 'lookup' });
  const names: Intl.DisplayNames | null = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames([uiLang], { type: 'language' })
    : null;

  const grid = mainRoot.querySelector<HTMLElement>('#localeGrid');
  const caption = mainRoot.querySelector<HTMLElement>('#localeCaption');
  const hints = mainRoot.querySelector<HTMLElement>('#localeHints');

  if (caption) {
    caption.textContent = `${supported.length} locales soportados de ${CANDIDATES.length} pedidos (supportedLocalesOf). Hora en vivo.`;
  }

  if (grid) {
    grid.replaceChildren();
    for (const tag of supported) {
      const card = document.createElement('div');
      card.className = 'demo-locale-card';
      const label: string = names?.of(tag) || tag;
      card.innerHTML = `
        <div class="demo-locale-card__meta">
          <span class="demo-locale-card__name"></span>
          <span class="demo-locale-card__code"></span>
        </div>
        <iswc-format-date weekday="long" year="numeric" month="long" day="numeric"
          hour="numeric" minute="numeric" second="numeric"></iswc-format-date>
      `;
      const nameEl = card.querySelector<HTMLElement>('.demo-locale-card__name');
      const codeEl = card.querySelector<HTMLElement>('.demo-locale-card__code');
      const fmtEl = card.querySelector<HTMLElement>('iswc-format-date');
      if (nameEl) nameEl.textContent = label;
      if (codeEl) codeEl.textContent = tag;
      fmtEl?.setAttribute('locale', tag);
      grid.appendChild(card);

      if (hints) {
        const opt = document.createElement('option');
        opt.value = tag;
        hints.appendChild(opt);
      }
    }
  }

  const probe = mainRoot.querySelector<HTMLInputElement>('#localeProbe');
  const probeOut = mainRoot.querySelector<HTMLElement>('#localeProbeOut');
  const renderProbe = (): void => {
    if (!probe || !probeOut) return;
    const tag = probe.value.trim();
    if (!tag) {
      probeOut.textContent = '';
      return;
    }
    const ok = Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0;
    probeOut.replaceChildren();
    if (!ok) {
      probeOut.textContent = 'no soportado por este motor';
      return;
    }
    const chip = document.createElement('span');
    chip.className = 'demo-label';
    chip.textContent = names?.of(tag) || tag;
    const fmt = document.createElement('iswc-format-date');
    fmt.setAttribute('locale', tag);
    fmt.setAttribute('weekday', 'long');
    fmt.setAttribute('year', 'numeric');
    fmt.setAttribute('month', 'long');
    fmt.setAttribute('day', 'numeric');
    fmt.setAttribute('hour', 'numeric');
    fmt.setAttribute('minute', 'numeric');
    fmt.setAttribute('second', 'numeric');
    probeOut.append(chip, document.createTextNode(' '), fmt);
    tickNow();
  };
  probe?.addEventListener('input', renderProbe);
  renderProbe();

  tickNow();
  liveTimer = setInterval(tickNow, 1000);
}

export function unmount(): void {
  if (liveTimer != null) {
    clearInterval(liveTimer);
    liveTimer = null;
  }
  mainRoot = null;
}

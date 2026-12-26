// @contexto INDICE.md
await import('../../../dist/cdn/media/icon.min.mjs?v=jdvesh');
await customElements.whenDefined('iswc-icon');

await new Promise((r) => setTimeout(r, 300));

document.documentElement.dataset.iconReady = '1';

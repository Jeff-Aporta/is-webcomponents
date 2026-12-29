// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/media/icon.min.mjs?v=0xve62');
await customElements.whenDefined('iswc-icon');

await new Promise((r) => setTimeout(r, 300));

document.documentElement.dataset.iconReady = '1';

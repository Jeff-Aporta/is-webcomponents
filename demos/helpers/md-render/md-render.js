// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/helpers/md-render.min.mjs?v=8f92lw');
await customElements.whenDefined('iswc-md-render');

const main = document.querySelector('main');

function addSection(title, desc, builder) {
  const sec = document.createElement('section');
  const h2 = document.createElement('h2');
  h2.textContent = title;
  sec.appendChild(h2);
  if (desc) {
    const d = document.createElement('span');
    d.className = 'desc';
    d.textContent = desc;
    sec.appendChild(d);
  }
  builder(sec);
  main.appendChild(sec);
}

// 1) Solo lectura con value markdown
addSection('Solo lectura · markdown', 'value con markdown → HTML renderizado', (sec) => {
  const el = document.createElement('iswc-md-render');
  el.value = '# Título\n\nHola **mundo** y *cursiva* con `código`.';
  sec.appendChild(el);
});

// 2) Solo lectura con chips de variables {{var}}
addSection('Solo lectura · chips {{var}}', '{{nombre}} se renderiza como chip', (sec) => {
  const el = document.createElement('iswc-md-render');
  el.value = 'Hola {{nombre}}, tu **pedido #{{id}}** está listo.';
  sec.appendChild(el);
});

// 3) Vacío (placeholder)
addSection('Solo lectura · vacío', 'value="" muestra placeholder', (sec) => {
  const el = document.createElement('iswc-md-render');
  el.placeholder = 'Sin contenido aún';
  sec.appendChild(el);
});

// 4) Hidratado desde <script type="text/markdown">
addSection('Hidratado · <script type="text/markdown">', 'value implícito desde hijo', (sec) => {
  const el = document.createElement('iswc-md-render');
  const s = document.createElement('script');
  s.type = 'text/markdown';
  s.textContent = 'Lista:\n\n- item A\n- item B\n- item C';
  el.appendChild(s);
  sec.appendChild(el);
});

// 5) can-edit: editable in-place
addSection('can-edit · editable', 'contenteditable, eventos iswc-input / iswc-change', (sec) => {
  const el = document.createElement('iswc-md-render');
  el.setAttribute('can-edit', '');
  el.value = 'Edita este texto y verás eventos **iswc-input**.';
  sec.appendChild(el);
  el.addEventListener('iswc-input', (e) => console.log('[md-render] iswc-input', e.detail?.value?.slice(0, 40)));
  el.addEventListener('iswc-change', (e) => console.log('[md-render] iswc-change', e.detail?.value?.slice(0, 40)));
});

// 6) readonly: combina con can-edit, gana readonly
addSection('readonly · bloquea edición', 'can-edit + readonly → readonly gana', (sec) => {
  const el = document.createElement('iswc-md-render');
  el.setAttribute('can-edit', '');
  el.setAttribute('readonly', '');
  el.value = 'Esto NO debe ser editable.';
  sec.appendChild(el);
});

document.documentElement.dataset.mdRenderReady = '1';

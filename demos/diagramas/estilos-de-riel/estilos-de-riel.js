// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-component-diagram']);
await customElements.whenDefined('iswd-component-diagram');

/** El MISMO diagrama en los cuatro estilos: solo cambia `edgeStyle` (o el look, en `sketch`). */
const payload = {
  componentDiagram: {
    title: 'Autenticación',
    subtitle: '3 componentes · 3 aristas · el mismo recorrido',
    components: [
      { id: 'api', name: 'AuthAPI', stereotype: 'component', x: 60, y: 40, w: 170, h: 60 },
      { id: 'svc', name: 'AuthService', stereotype: 'component', x: 300, y: 150, w: 190, h: 60 },
      { id: 'db', name: 'UserDB', stereotype: 'component', x: 560, y: 40, w: 140, h: 60 },
      { id: 'mail', name: 'Mailer', stereotype: 'component', x: 300, y: 270, w: 190, h: 60 },
    ],
    edges: [
      { id: 'e1', from: 'api', to: 'svc', kind: 'dependency' },
      { id: 'e2', from: 'svc', to: 'db', kind: 'dependency' },
      { id: 'e3', from: 'svc', to: 'mail', kind: 'dependency' },
    ],
  },
};

const ESTILOS = [
  { id: 'orthogonal', titulo: 'orthogonal · el recorrido tal cual', attrs: {} },
  { id: 'curved', titulo: 'curved · cada giro redondeado (radio 12 px)', attrs: {} },
  { id: 'bezier', titulo: 'bezier · la curva más amplia que cabe (tope 40 px)', attrs: {} },
  { id: 'sketch', titulo: 'sketch · look="sketch" (bezier + trazo a mano)', attrs: { look: 'sketch' } },
];

const main = document.querySelector('main');
for (const estilo of ESTILOS) {
  const fig = document.createElement('figure');
  const cap = document.createElement('figcaption');
  cap.innerHTML = `<code>${estilo.titulo}</code>`;
  const el = document.createElement('iswd-component-diagram');
  for (const [k, v] of Object.entries(estilo.attrs)) el.setAttribute(k, v);
  // `sketch` no fija edgeStyle: lo elige el look (bezier).
  el.payload = estilo.id === 'sketch' ? payload : { ...payload, edgeStyle: estilo.id };
  fig.append(cap, el);
  main.appendChild(fig);
}

document.documentElement.dataset.estilosDeRielReady = '1';

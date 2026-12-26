// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-sequence-diagram']);
await customElements.whenDefined('iswd-sequence-diagram');

const el = document.createElement('iswd-sequence-diagram');
el.payload = {
  sequence: {
    title: 'Login de usuario',
    subtitle: '4 actores · 5 mensajes · 1 rama alt',
    actors: [
      { id: 'u', label: 'Usuario' },
      { id: 'a', label: 'AuthAPI' },
      { id: 'db', label: 'DB' },
      { id: 'mail', label: 'Mailer' },
    ],
    messages: [
      { id: 'm1', from: 'u', to: 'a', label: 'login(email, pwd)' },
      { id: 'm2', from: 'a', to: 'db', label: 'buscarUsuario(email)' },
      { id: 'm3', from: 'db', to: 'a', label: 'row', kind: 'return' },
    ],
    alt: {
      branches: [
        {
          condition: 'pwd OK',
          messages: [
            { id: 'm4', from: 'a', to: 'u', label: 'session = JWT(...)', kind: 'return' },
          ],
        },
        {
          condition: 'pwd FAIL',
          messages: [
            { id: 'm5', from: 'a', to: 'mail', label: 'enviarAlerta()', kind: 'async' },
          ],
        },
      ],
    },
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.sequenceReady = '1';

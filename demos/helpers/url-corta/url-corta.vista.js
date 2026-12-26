// @contexto INDICE.md · demos/README.md
// El marcado de la página: se pone donde está este script, antes de seguir leyendo el HTML.
document.currentScript.insertAdjacentHTML('beforebegin', `
<section>
  <h2>Casos</h2>
  <ul class="casos">
    <li><a href="#u-pago-000007">Pago activo</a> <code>#u-pago-000007</code></li>
    <li><a href="#u-pago-000008">Pago anulado</a> <code>#u-pago-000008</code></li>
    <li><a href="#u-login-000009">Acceso de un solo uso ya usado</a> <code>#u-login-000009</code></li>
    <li><a href="#u-pago-000010">Pago caducado</a> <code>#u-pago-000010</code></li>
    <li><a href="#u-pago-999999">Enlace que no existe</a> <code>#u-pago-999999</code></li>
  </ul>
</section>

<section id="destino" hidden>
  <h2>Destino alcanzado</h2>
  <p id="destino-texto"></p>
</section>

<section>
  <h2>Estado del enlace</h2>
  <div id="estado-caja"></div>
</section>

<section>
  <h2>Cómo lo declara la app</h2>
  <pre>import { initUrlCorta } from '@jeff-aporta/iswc-base/core/url-corta.js';

initUrlCorta({ server: 'https://api.miapp.com/api' });</pre>
</section>
`);

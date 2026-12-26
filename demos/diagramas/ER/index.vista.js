// @contexto INDICE.md · demos/README.md
// El marcado de la página: se pone donde está este script, antes de seguir leyendo el HTML.
document.currentScript.insertAdjacentHTML('beforebegin', `
<h1>Demos de diagramas · iswc-base</h1>
<p class="lead">Laboratorio de diagramas editables, alineado con archify. Cada demo tiene tests exhaustivos (Playwright determinista).</p>

<div class="grid">
  <a title="Editor · FULL Editor visual ER Drag para mover · Shift+click para multi-select · Doble-click para editar texto · Click-to-connect · Undo/redo (Ctrl+Z) · Panel de estilos · Export JSON + SVG con animación CSS embebida." class="card" href="./er-editor.html">
    <span class="tag">Editor · FULL</span>
    <h2>Editor visual ER</h2>
    <p>Drag para mover · Shift+click para multi-select · Doble-click para editar texto · Click-to-connect · Undo/redo (Ctrl+Z) · Panel de estilos · Export JSON + SVG con animación CSS embebida.</p>
  </a>
  <a title="Lite · read-only Vista estática con animación Componente &lt;iswd-er-diagram&gt; en modo lectura. Aristas dashStyle: &quot;dashed&quot; animan via CSS embebido en el SVG. Mix de rutas ( straight , orthogonal-h , orthogonal-v ) y estilos por arista." class="card" href="./er-static.html">
    <span class="tag">Lite · read-only</span>
    <h2>Vista estática con animación</h2>
    <p>Componente <code>&lt;iswd-er-diagram&gt;</code> en modo lectura. Aristas <code>dashStyle: "dashed"</code> animan via CSS embebido en el SVG. Mix de rutas (<code>straight</code>, <code>orthogonal-h</code>, <code>orthogonal-v</code>) y estilos por arista.</p>
  </a>
</div>

<div class="meta">
  <p><strong>Arquitectura lite / full con core compartido:</strong></p>
  <ul>
    <li><code>er-archify.ts</code> — funciones puras: spec, layout, route helpers, serialización determinista, CSS embebible.</li>
    <li><code>&lt;iswd-er-diagram&gt;</code> — LITE. Renderiza SVG desde el payload. Sin UI de edición.</li>
    <li><code>&lt;iswd-er-editor&gt;</code> — FULL. Compone <code>&lt;iswd-er-diagram&gt;</code> en su shadow DOM y añade: state, drag, click-to-connect, multi-select, undo/redo, panel de estilos, export JSON/SVG.</li>
  </ul>
  <p style="margin-top:0.875em;">Garantía visual: <strong>mismo payload → mismo SVG</strong> en ambos componentes (comparten spec, layout y SVG builder).</p>
</div>
`);

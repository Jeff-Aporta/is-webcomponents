// @contexto INDICE.md · demos/README.md
// El marcado de la página: se pone donde está este script, antes de seguir leyendo el HTML.
document.currentScript.insertAdjacentHTML('beforebegin', `
<section>
  <h2>Monocromáticos (currentColor)</h2>
  <div class="row lg">
    <iswc-icon icon="mdi:home" label="Inicio"></iswc-icon>
    <iswc-icon icon="mdi:account" label="Cuenta"></iswc-icon>
    <iswc-icon icon="mdi:cog-outline" label="Ajustes"></iswc-icon>
    <iswc-icon icon="mdi:star" label="Favorito"></iswc-icon>
    <iswc-icon icon="mdi:bell-outline" label="Notificaciones"></iswc-icon>
    <iswc-icon icon="mdi:magnify" label="Buscar"></iswc-icon>
  </div>
</section>
<section>
  <h2>Con label (accesible)</h2>
  <div class="row lg">
    <iswc-icon icon="mdi:play" label="Reproducir"></iswc-icon>
    <iswc-icon icon="mdi:pause" label="Pausar"></iswc-icon>
    <iswc-icon icon="mdi:skip-next" label="Siguiente"></iswc-icon>
  </div>
</section>
<section>
  <h2>Sobre fondo claro (legibilidad)</h2>
  <div class="row lg swatch-light">
    <iswc-icon icon="mdi:home"></iswc-icon>
    <iswc-icon icon="mdi:cog-outline"></iswc-icon>
    <iswc-icon icon="mdi:star"></iswc-icon>
  </div>
</section>
<section>
  <h2>Compat name + library</h2>
  <div class="row lg">
    <iswc-icon name="github" library="mdi" label="GitHub"></iswc-icon>
    <iswc-icon name="robot" library="mdi"></iswc-icon>
    <iswc-icon name="cloud" library="mdi"></iswc-icon>
  </div>
</section>
`);

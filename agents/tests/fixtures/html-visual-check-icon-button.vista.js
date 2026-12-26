// @contexto INDICE.md · agents/tests/README.md
// El marcado de la página: se pone donde está este script, antes de seguir leyendo el HTML.
document.currentScript.insertAdjacentHTML('beforebegin', `
<section>
  <h2>estados</h2>
  <div class="row" id="estados"></div>
</section>

<section>
  <h2>sobre fondo claro / chrome oscura</h2>
  <div class="row">
    <div class="claro">
      <iswc-check-icon-button icon="mdi:play" checked-icon="mdi:pause" label="Reproducir"></iswc-check-icon-button>
      <iswc-check-icon-button checked icon="mdi:play" checked-icon="mdi:pause" label="Pausar"></iswc-check-icon-button>
    </div>
    <div class="oscuro-chrome">
      <iswc-check-icon-button variant="plain" icon="mdi:volume-high" checked-icon="mdi:volume-off" label="Silenciar"></iswc-check-icon-button>
      <iswc-check-icon-button variant="plain" checked icon="mdi:volume-high" checked-icon="mdi:volume-off" label="Sonido"></iswc-check-icon-button>
    </div>
  </div>
</section>

<section>
  <h2>consumidores</h2>
  <div class="row">
    <div class="cell">
      <iswc-theme-toggle></iswc-theme-toggle>
      <small>iswc-theme-toggle</small>
    </div>
    <div class="cell">
      <iswc-speed-dial>
        <iswc-speed-dial-action icon="mdi:content-copy" label="Copiar"></iswc-speed-dial-action>
        <iswc-speed-dial-action icon="mdi:pencil" label="Editar"></iswc-speed-dial-action>
      </iswc-speed-dial>
      <small>iswc-speed-dial (trigger)</small>
    </div>
    <div class="cell">
      <iswc-speed-dial open>
        <iswc-speed-dial-action icon="mdi:content-copy" label="Copiar"></iswc-speed-dial-action>
      </iswc-speed-dial>
      <small>iswc-speed-dial abierto</small>
    </div>
  </div>
</section>
`);

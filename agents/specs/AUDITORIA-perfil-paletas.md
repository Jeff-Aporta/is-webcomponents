# Auditoría del perfil de paletas (fases 7 a 10)

Encargo `pal-14-auditoria-perfil` (solo lectura, 2026-12-23). Se audita lo publicado: kit `a095db1a22` y ui-kit `e6675216`
(jsDelivr). Plan: [[PLAN-paletas-declarativas|PLAN-paletas-declarativas.md]].

| Punto | Estado | Evidencia |
|---|---|---|
| Fase 7: perfil por entidad (`derivarPerfil`, `perfilCss`, `sonDistintas`) en el CDN | ✅ | `dist/cdn/styles/palette-perfil.min.mjs` responde 200 al SHA del kit; W-PERF-01..07 verdes |
| Fase 7: la base derivada coincide con el color calculado por el navegador | ✅ | W-PERFNAV-01/02 (diferencia de ±3 por canal vía canvas) |
| Fase 8: controles `iswc-angle-dial` e `iswc-color-range` | ✅ | e2e W-POL-01..05 verdes; página `view/controles-polares` |
| Fase 9: variantes bajo su base, `init` al elegir, panel «Ajustar», persistencia y «Restablecer» | ✅ | e2e W-ADJ-01..04 verdes en el gate completo del ui-kit |
| Fase 10: 30 bases nuevas `iswu-*` con `init`, 7 variantes (cardenal con 3) | ✅ | `src/palettes-uikit.json`; W-PUK-01..05 (+W-PUK-06, el prefijo); catálogo publicado = 25 del kit + 37 propias |
| Fase 10: unicidad (ΔE2000 >= 20 o tono >= 18° con saturación > 25) y contraste AA con y sin Panda, claro y oscuro | ✅ | W-PUK-02 y W-PUK-04 sobre todo el catálogo propio |
| Fase 10: capturas de cada paleta en claro y oscuro | ✅ | ui-kit `4caf9edd`: `agents/evidencias/paletas/` (134 capturas, 0 errores de página) con README e índice |
| Capturas de cardenal y 5 paletas nuevas con y sin perfil | ✅ | Cardenal frente a `iswu-cardenal-noche/-brasa/-seda`; neón menta, noche índigo, algodón, brasa y ciruela frente a su copia `sp-*` sin `init` |
| Kit: palettes.json del plugin aplicado al catálogo del kit | ✅ | `vendor-paletas.mjs` une las 25 del kit con las propias; W-PAL-03 |
| Gate completo | ✅ | kit 988/988 al cierre de la fase 7; ui-kit `test:all` en verde (build, check, pin, health, e2e) |

## Pendientes

Ninguno de esta auditoría. Nota: en las capturas `sp-*` el selector muestra una etiqueta ajena (la paleta `sp-*` no está en su lista); el color aplicado sí es el de la paleta.

## Reparación del 24-dic-2026 (`pal-17`): el prefijo de las propias no era el del plugin

**El ❌ que faltaba.** La auditoría anterior dio la fase 10 por buena porque miró el catálogo y sus pruebas, pero no
miró el prefijo: las 37 propias se llamaban `uikit-*` y el plugin se declara `iswu-` (`plugin.json → prefijo`). El
loader (`cargarPluginExterno`) rechaza el archivo entero si alguna paleta no empieza por el prefijo del plugin:

```
cargarPlugin(Jeff-Aporta/iswc-ui-kit@c8d1a196): la paleta uikit-neon-menta, uikit-noche-indigo, … debe empezar por
iswu- (el prefijo del plugin)
```

Con ese error no se registraba NINGUNA paleta del plugin (ni las 25 del kit que republica): cualquier consumidor que
declarase `"paletas": ["*"]` —el visor del DER entre ellos— veía el selector vacío. El pin del ui-kit en el visor del
DER (`fcc6fc9c`, anterior a la fase 10) enmascaraba el fallo: servía las 25 del kit, que sí pueden republicarse tal cual.

**El arreglo** (ui-kit `08f86f89`, con `dist/cdn/palettes.json` republicado):

- las 37 propias pasan a `iswu-*` (el prefijo del plugin); las 7 variantes siguen apuntando a su base del kit
  (cardenal, delfin, esmeralda, amatista, ambar);
- `src/palettes.json` se regenera (25 del kit + 37 propias) y `dist/cdn/palettes.json` se publica con su hash;
- W-PUK-06 (nueva): las propias empiezan por el prefijo del manifiesto (el que declara `dist/cdn/plugin.json`) — el
  fallo vuelve a estar en el gate, no en el navegador.

**Evidencia** (25-dic-2026, `pal-17`): el `dist/cdn/palettes.json` que sirve el pin del visor (`54bb88ee`, ui-kit)
trae **62 entradas, 37 con `init`** (las 25 del kit copiadas tal cual + las 37 propias: 30 bases y 7 variantes). Con
Playwright sobre el visor del DER servido en local (`docs/`): el selector lista **62 opciones** (**55 bases**: 25 del
kit + 30 propias; las 7 variantes agrupadas bajo su base), elegir `iswu-neon-menta` la aplica (`data-palette` del
`<html>` y `iswc:app-cfg`) y **tras recargar sigue elegida** (0 errores de página). El loader registra 62 paletas
(37 con `init`, 7 variantes, 55 bases).

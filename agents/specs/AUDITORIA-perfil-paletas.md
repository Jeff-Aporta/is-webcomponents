# Auditoría del perfil de paletas (fases 7 a 10)

Encargo `pal-14-auditoria-perfil` (solo lectura, 2026-12-23). Se audita lo publicado: kit `a095db1a22` y ui-kit `e6675216`
(jsDelivr). Plan: [[PLAN-paletas-declarativas|PLAN-paletas-declarativas.md]].

| Punto | Estado | Evidencia |
|---|---|---|
| Fase 7: perfil por entidad (`derivarPerfil`, `perfilCss`, `sonDistintas`) en el CDN | ✅ | `dist/cdn/styles/palette-perfil.min.mjs` responde 200 al SHA del kit; W-PERF-01..07 verdes |
| Fase 7: la base derivada coincide con el color calculado por el navegador | ✅ | W-PERFNAV-01/02 (diferencia de ±3 por canal vía canvas) |
| Fase 8: controles `iswc-angle-dial` e `iswc-color-range` | ✅ | e2e W-POL-01..05 verdes; página `view/controles-polares` |
| Fase 9: variantes bajo su base, `init` al elegir, panel «Ajustar», persistencia y «Restablecer» | ✅ | e2e W-ADJ-01..04 verdes en el gate completo del ui-kit |
| Fase 10: 30 bases nuevas `uikit-*` con `init`, 7 variantes (cardenal con 3) | ✅ | `src/palettes-uikit.json`; W-PUK-01..05; catálogo publicado = 25 del kit + 37 propias |
| Fase 10: unicidad (ΔE2000 >= 20 o tono >= 18° con saturación > 25) y contraste AA con y sin Panda, claro y oscuro | ✅ | W-PUK-02 y W-PUK-04 sobre todo el catálogo propio |
| Fase 10: capturas de cada paleta en claro y oscuro | ✅ | ui-kit `4caf9edd`: `agents/evidencias/paletas/` (134 capturas, 0 errores de página) con README e índice |
| Capturas de cardenal y 5 paletas nuevas con y sin perfil | ✅ | Cardenal frente a `uikit-cardenal-noche/-brasa/-seda`; neón menta, noche índigo, algodón, brasa y ciruela frente a su copia `sp-*` sin `init` |
| Kit: palettes.json del plugin aplicado al catálogo del kit | ✅ | `vendor-paletas.mjs` une las 25 del kit con las propias; W-PAL-03 |
| Gate completo | ✅ | kit 988/988 al cierre de la fase 7; ui-kit `test:all` en verde (build, check, pin, health, e2e) |

## Pendientes

Ninguno de esta auditoría. Nota: en las capturas `sp-*` el selector muestra una etiqueta ajena (la paleta `sp-*` no está en su lista); el color aplicado sí es el de la paleta.

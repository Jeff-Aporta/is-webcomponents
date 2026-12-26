// @contexto INDICE.md · demos/README.md
const { cargados, errores } = await globalThis.iswcLoader.cargarDeclarativos();
document.getElementById('estado').textContent = errores.length
  ? `El API no respondió y la página sigue con las paletas del kit: ${errores[0].error.message}`
  : `Paletas registradas desde ${cargados[0].api}: ${cargados[0].paletas.join(', ')}`;
document.documentElement.dataset.appReady = '1';

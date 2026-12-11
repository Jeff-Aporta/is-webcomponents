// Bundle autocontenido de agents/skills/iswc-diagramas-enriquecidos/tools/rutas-ricas.mjs (agents/scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-diagramas-enriquecidos/tools/rutas-ricas.mjs.

// agents/skills/iswc-diagramas-enriquecidos/tools/rutas-ricas.mjs
import { join, relative, resolve, sep } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
var arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
var ISS = resolve(arg("dir") ?? "docs-experimental/diagramas");
var FUENTES = resolve(arg("fuentes") ?? join(ISS, "..", "fuentes"));
var SALIDA = resolve(arg("salida") ?? "rutas-ricas");
var leer = async (f) => JSON.parse(await readFile(join(ISS, f), "utf8")).payload;
var componentes = new Map((await leer("componentes.json")).componentDiagram.components.map((c) => [c.id, c]));
var clases = new Map((await leer("clases.json")).classDiagram.classes.flatMap((c) => [[c.id, c], ...c.alias ? [[c.alias, c]] : []]));
var der = (await leer("der.json")).erDiagram;
var tablas = new Map(der.entities.map((e) => [e.name, e]));
var grupoDer = new Map(der.groups.map((g) => [g.id, g]));
var dominioDe = (tabla) => {
  const g = grupoDer.get(tablas.get(tabla)?.group);
  if (!g) return "BD";
  let raiz = g;
  while (raiz.parent && grupoDer.get(raiz.parent)) raiz = grupoDer.get(raiz.parent);
  return raiz === g ? g.name : `${raiz.name} \xB7 ${g.name}`;
};
var diagComp = await leer("componentes.json");
var paquetes = new Map(diagComp.componentDiagram.packages.map((p) => [p.id, p]));
var grupoComponente = (ref) => {
  const p = paquetes.get(componentes.get(ref)?.package);
  if (!p) return "Componentes";
  let raiz = p;
  while (raiz.parent && paquetes.get(raiz.parent)) raiz = paquetes.get(raiz.parent);
  const externo = raiz.id === "pkg-ext";
  return externo ? p.id === raiz.id ? "Externos" : p.name : `Propios (${p.name})`;
};
var codigo = JSON.parse(await readFile(join(FUENTES, "codigo.json"), "utf8"));
var enCodigo = new Set(codigo.clases.map((c) => c.name));
var pojoDe = new Map(codigo.pares.map((p) => [p.controller, p.pojo]));
var duenoDe = new Map(codigo.pares.filter((p) => p.nTbl).map((p) => [p.nTbl, p.controller]));
var detalleDe = new Map(codigo.pares.flatMap((p) => (p.detalles ?? []).map((d) => [d.nTbl, { maestro: p.controller, arreglo: d.arreglo, clave: d.clave }])));
var refComponente = (ref, campo) => ({ path: "./componentes.json", query: { payload: { componentDiagram: { components: { [`[id=${ref}]`]: campo ? { [campo]: true } : true } } } } });
var refTabla = (nombre, campo) => ({ path: "./der.json", query: { payload: { erDiagram: { entities: { [`[name=${nombre}]`]: campo ? { [campo]: true } : true } } } } });
var refClase = (nombre, campo) => ({ path: "../fuentes/codigo.json", query: { clases: { [`[name=${nombre}]`]: campo ? { uml: { [campo]: true } } : { uml: true } } } });
function ruta(meta, componer) {
  const nodes = [];
  const edges = [];
  const porClase = /* @__PURE__ */ new Map();
  const tablaDe = /* @__PURE__ */ new Map();
  const alias = /* @__PURE__ */ new Map();
  const real = (id) => alias.get(id) ?? id;
  const n = (x) => (nodes.push(x), x.id);
  const arista = (e) => {
    const x = { ...e, from: real(e.from), to: real(e.to) };
    if (!edges.some((y) => y.from === x.from && y.to === x.to && (y.kind ?? "") === (x.kind ?? ""))) edges.push(x);
  };
  const nombreDe = (ref) => {
    const c = clases.get(ref);
    const selector = c && typeof c.name !== "string" ? Object.keys(c.name.query.clases)[0] : "";
    const crudo = !c ? ref : typeof c.name === "string" ? c.name : selector.startsWith("[file=") ? codigo.clases.find((x) => x.file === selector.slice(6, -1))?.name ?? ref : selector.slice(6, -1);
    const name = crudo.replace(/<.*>$/, "");
    const real2 = enCodigo.has(name) ? name : [`${name}_`].find((x) => enCodigo.has(x));
    if (!real2) throw new Error(`clase ${ref} (${name}) no est\xE1 en fuentes/codigo.json`);
    if (real2 !== name) console.warn(`[rutas] clases.json dice ${name}; en el c\xF3digo es ${real2}`);
    return real2;
  };
  const b = {
    componente(id, ref, lane, items) {
      if (!componentes.has(ref)) throw new Error(`componente ${ref} no est\xE1 en componentes.json`);
      const component = { ...refComponente(ref), actions: [{ op: "get", query: { name: true, stereotype: true, items: true, provides: true, icon: true } }, ...items ? [{ op: "insert", valor: { items } }] : []] };
      return n({ id, label: refComponente(ref, "name"), kind: "component", lane, component, ref });
    },
    clase(id, ref, lane, fill) {
      const name = nombreDe(ref);
      if (porClase.has(name)) {
        alias.set(id, porClase.get(name));
        return porClase.get(name);
      }
      porClase.set(name, id);
      void fill;
      n({ id, label: name, kind: "class", lane, class: refClase(name) });
      const pojo = pojoDe.get(name);
      if (pojo && !porClase.has(pojo)) {
        const pid = `${id}-pojo`;
        porClase.set(pojo, pid);
        n({ id: pid, label: pojo, kind: "class", lane, class: refClase(pojo) });
        arista({ from: id, to: pid, kind: "dashed", label: "\xABuses\xBB" });
      }
      return id;
    },
    tabla(id, nombre, lane, columnas) {
      const t = tablas.get(nombre);
      if (!t) throw new Error(`tabla ${nombre} no est\xE1 en der.json`);
      for (const c of columnas ?? []) if (!t.attributes.some((a) => a.name === c)) throw new Error(`columna ${c} no est\xE1 en ${nombre} (der.json)`);
      const table = { ...refTabla(nombre), actions: [{ op: "get", query: { name: true, attributes: columnas ? Object.fromEntries(columnas.map((c) => [`[name=${c}]`, true])) : true } }] };
      tablaDe.set(id, nombre);
      return n({ id, label: refTabla(nombre, "name"), kind: "tableder", lane, table });
    },
    paso: (id, label, lane, icon) => n({ id, label, lane, ...icon ? { icon } : {} }),
    /** Declaración de variables (config que se lee y se usa más adelante en el flujo). */
    vars: (id, label, lane, vars) => n({ id, label, shape: "vars", lane, vars }),
    decision: (id, label, lane) => n({ id, label, shape: "diamond", lane }),
    inicio: (id, lane) => n({ id, label: "Inicio", shape: "start", lane }),
    fin: (id, lane) => n({ id, label: "Fin", shape: "end", lane }),
    barra: (id, lane) => n({ id, label: "", shape: "bar", lane }),
    nota: (id, about, label) => n({ id, label, shape: "comment", about: real(about) }),
    flujo: (from, to, label) => arista({ from, to, ...label ? { label } : {} }),
    uso: (from, to, label) => arista({ from, to, kind: "dashed", label }),
    cadena: (...ids) => ids.slice(1).forEach((to, i) => arista({ from: ids[i], to }))
  };
  componer(b);
  const VERBO = { SELECT: "R", INSERT: "C", UPDATE: "U", DELETE: "D" };
  const ACCION = { R: "leer()", C: "insertar()", U: "actualizar()", D: "borrar()" };
  const puente = (controller, op, lane) => {
    const ctlId = porClase.get(controller) ?? b.clase(`dueno-${controller}`, controller, lane);
    const id = `${ctlId}-${op}`;
    if (!nodes.some((x) => x.id === id)) n({ id, label: ACCION[op], shape: "bridge", of: ctlId, op, lane: nodes.find((x) => x.id === ctlId)?.lane ?? lane });
    return id;
  };
  for (const e of [...edges]) {
    const tabla = e.kind === "dashed" ? tablaDe.get(e.to) : null;
    const dueno = tabla && duenoDe.get(tabla);
    if (!dueno) continue;
    edges.splice(edges.indexOf(e), 1);
    const texto = String(e.label ?? "");
    const verbos = [...new Set(texto.match(/SELECT|INSERT|UPDATE|DELETE/g) ?? ["SELECT"])];
    const resto = texto.replace(/SELECT|INSERT|UPDATE|DELETE|·/g, " ").replace(/\s+/g, " ").trim();
    const lane = nodes.find((x) => x.id === e.from)?.lane;
    for (const verbo of verbos) {
      const op = VERBO[verbo];
      const p = puente(dueno, op, lane);
      const det = detalleDe.get(tabla);
      if (det && porClase.has(det.maestro) && det.maestro !== dueno) {
        const maestro = puente(det.maestro, op, lane);
        arista({ from: e.from, to: maestro, kind: "dashed", label: verbo });
        arista({ from: maestro, to: p, kind: "dashed", label: `detalle ${det.arreglo}` });
      } else {
        arista({ from: e.from, to: p, kind: "dashed", label: [verbo, resto].filter(Boolean).join(" ") });
      }
      arista({ from: p, to: e.to, kind: "dashed" });
    }
  }
  const esPojo = (x) => x.kind === "class" && !/Controller$/.test(x.label) && !/Client$/.test(x.label);
  const pojos = new Set(nodes.filter(esPojo).map((x) => x.id));
  for (const id of pojos) nodes.splice(nodes.findIndex((x) => x.id === id), 1);
  for (let k = edges.length - 1; k >= 0; k--) if (pojos.has(edges[k].from) || pojos.has(edges[k].to)) edges.splice(k, 1);
  for (const nd of [...nodes]) {
    if (nd.shape === "diamond" || nd.shape === "bar" || nd.shape === "comment") continue;
    const salen = edges.filter((e) => e.from === nd.id && e.kind !== "dashed");
    if (salen.length < 2) continue;
    const bar = `${nd.id}-par`;
    nodes.splice(nodes.indexOf(nd) + 1, 0, { id: bar, label: "", shape: "bar", lane: nd.lane });
    for (const e of salen) e.from = bar;
    edges.push({ from: nd.id, to: bar });
    console.warn(`[rutas] ${meta.slug}: ${nd.id} reparte a ${salen.length} procesos \u2192 barra ${bar}`);
  }
  let lanes = [...meta.lanes];
  const clasesEn = nodes.filter((x) => x.kind === "class");
  const principal = clasesEn.find((x) => /Controller$/.test(x.label));
  if (principal) {
    const servicio = principal.lane;
    const i = lanes.findIndex((l) => l.id === servicio);
    lanes.splice(i + 1, 0, { id: "controllers", label: "Controllers" }, { id: "modelos", label: "Modelos" });
    for (const c of clasesEn) c.lane = /Controller$/.test(c.label) ? "controllers" : "modelos";
    for (const pz of nodes.filter((x) => x.shape === "bridge")) pz.lane = "controllers";
  }
  const hayComponentes = nodes.some((x) => x.kind === "component");
  let llamador = nodes.some((x) => x.kind === "component" && x.lane === lanes[0]?.id) ? lanes[0].id : null;
  if (!llamador && hayComponentes) {
    llamador = "componentes";
    lanes.unshift({ id: "componentes", label: "Componentes" });
  }
  for (const c of nodes.filter((x) => x.kind === "component")) {
    c.lane = llamador;
    c.context = grupoComponente(c.ref);
  }
  for (const t of nodes.filter((x) => x.kind === "tableder")) t.context = dominioDe(tablaDe.get(t.id));
  for (const [tid, tabla] of tablaDe) {
    const det = detalleDe.get(tabla);
    if (!det) continue;
    const maestroTabla = codigo.pares.find((p) => p.controller === det.maestro)?.nTbl;
    const maestro = [...tablaDe].find(([, nombre]) => nombre === maestroTabla)?.[0];
    if (maestro) arista({ from: maestro, to: tid, kind: "dashed", label: `detalle ${det.arreglo}`, labelVertical: true });
  }
  const opsDe = (tabla) => {
    const ids = [...tablaDe].filter(([, nombre]) => nombre === tabla).map(([id]) => id);
    const verbos = edges.filter((e) => ids.includes(e.to)).flatMap((e) => String(e.label ?? "").match(/SELECT|INSERT|UPDATE|DELETE/g) ?? []);
    return [...new Set(verbos)];
  };
  for (const e of edges.filter((x) => x.label === "\xABuses\xBB")) {
    const ctl = nodes.find((x) => x.id === e.from)?.label;
    const tabla = codigo.pares.find((p) => p.controller === ctl)?.nTbl;
    const ops = tabla ? opsDe(tabla) : [];
    e.label = ops.length ? `klass \xB7 ${ops.join(", ")}` : "klass";
  }
  for (const p of codigo.pares) {
    for (const d of p.detalles ?? []) {
      const m = porClase.get(p.pojo);
      const det = porClase.get(codigo.pares.find((x) => x.controller === d.controller)?.pojo);
      if (!m || !det || !nodes.some((x) => x.id === m) || !nodes.some((x) => x.id === det)) continue;
      const ops = opsDe(d.nTbl);
      arista({ from: m, to: det, kind: "dashed", label: `detalle ${d.arreglo}${ops.length ? ` \xB7 ${ops.join(", ")}` : ""}` });
    }
  }
  lanes = lanes.filter((l) => l.id === llamador || nodes.some((x) => x.lane === l.id) || l.id === "cliente");
  for (const c of nodes.filter((x) => x.lane === "cliente")) c.context = "";
  if (llamador) for (const f of nodes.filter((x) => x.shape === "end")) f.lane = llamador;
  const pojoPrincipal = principal ? pojoDe.get(principal.label) : null;
  const cliente = meta.cliente ?? codigo.clientes?.find((c) => c.pojo === pojoPrincipal && c.client !== "TBasePatyIA")?.client;
  const componenteInicial = nodes.find((x) => x.kind === "component" && x.lane === llamador);
  if (cliente && componenteInicial) {
    lanes.unshift({ id: "cliente", label: "Cliente", align: "center" });
    nodes.unshift({ id: "cliente", label: cliente, kind: "class", lane: "cliente", class: refClase(cliente) });
    const items = componenteInicial.component?.actions?.find((x) => x.op === "insert")?.valor?.items ?? [];
    const llamado = items[0] ? `HTTP ${String(items[0]).replace(/\|/g, " \xB7 ")}` : "HTTP";
    edges.unshift({ from: "cliente", to: componenteInicial.id, label: llamado });
  }
  return {
    slug: `ruta-${meta.slug}`,
    module: meta.module,
    tag: "iswc-flowchart",
    script: "diagrams/flowchart.min.mjs",
    attrs: { "diagram-style": "paradigm" },
    payload: { vectorFlow: aVector(meta.title, lanes, nodes, edges, llamador) }
  };
}
function aVector(title, lanes, nodes, edges, llamador) {
  const tipoDeNodo = (n) => {
    if (n.kind === "component") return "componente";
    if (n.kind === "tableder") return "tabla";
    if (n.kind === "class") return /Client$/.test(n.label) ? "cliente" : /Controller$/.test(n.label) ? "controller" : "pojo";
    if (n.shape === "bridge") return "puente";
    return "flujo";
  };
  const tipoColumna = (l, ns) => {
    if (l.id === "cliente") return "clientes";
    if (l.id === llamador) return "componentes";
    if (l.id === "controllers") return "controllers";
    if (l.id === "modelos") return "modelos";
    const tipos = new Set(ns.filter((n) => n.shape !== "comment").map(tipoDeNodo));
    if (tipos.size === 1 && tipos.has("tabla")) return "tablas";
    if ([...tipos].every((t) => t === "flujo")) return "flujo";
    return "custom";
  };
  const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  for (const n of nodes) if (n.shape === "comment" && !n.lane) n.lane = nodes.find((x) => x.id === n.about)?.lane;
  const columns = lanes.map((l) => {
    const ns = nodes.filter((n) => n.lane === l.id);
    const tipo = tipoColumna(l, ns);
    const contextos = [...new Set(ns.map((n) => n.context).filter(Boolean))];
    const custom = tipo === "custom" ? { accepts: [...new Set(ns.map((n) => {
      const t = tipoDeNodo(n);
      if (t !== "flujo") return t;
      return n.shape === "diamond" ? "decision" : n.shape === "vars" ? "variables" : n.shape === "bar" ? "barra" : n.shape === "end" ? "fin" : n.shape === "start" ? "inicio" : n.shape === "comment" ? "nota" : n.kind === "nested" ? "anidado" : "paso";
    }))] } : {};
    return {
      id: l.id,
      label: l.label,
      tipo,
      ...custom,
      ...l.align ? { align: l.align } : {},
      ...contextos.length ? { groups: contextos.map((c) => ({ id: slug(c), label: c })) } : {},
      nodes: ns.map(({ lane: _l, context, ...n }) => ({ ...n, ...context ? { group: slug(context) } : {} }))
    };
  });
  return { title, steps: "auto", columns, edges: edges.map((e, k) => ({ id: e.id ?? `e${k + 1}`, ...e })) };
}
var RUTAS = [];
RUTAS.push(ruta({
  slug: "conversacion-tiquete",
  module: "020-Conversaciones",
  title: "Alta del tiquete",
  lanes: [{ id: "P", label: "Portal" }, { id: "T", label: "ISS \xB7 TConversationTicketController" }, { id: "D", label: "PostgreSQL" }]
}, (b) => {
  b.componente("api", "grp-mensaje-tiquete", "P", ["POST /tiquete"]);
  b.clase("ctl", "tiq", "T", "app");
  b.clase("pojo", "m_tiq", "T", "leaf");
  b.paso("val", "Valida el body: iconversacion e itiquete enteros positivos", "T", "mdi:shield-check-outline");
  b.paso("lee", "Lee la conversaci\xF3n", "T", "mdi:database-search-outline");
  b.tabla("tconv", "patyia_conversaciones", "D", ["iconversacion", "itercero", "icontacto", "itdestado", "bautoriza_visualizacion"]);
  b.decision("dec", "\xBFEstado de la conversaci\xF3n?", "T");
  b.paso("e401", "401 \xB7 solo el propietario crea tiquetes", "T", "mdi:account-cancel-outline");
  b.paso("e404", "404 (500 si no se pudo leer)", "T", "mdi:file-question-outline");
  b.paso("e400", "400 \xB7 cerrada o eliminada", "T", "mdi:lock-outline");
  b.paso("ins", "Inserta el tiquete (si ya existe ese n\xFAmero, lo relee)", "T", "mdi:ticket-confirmation-outline");
  b.tabla("ttiq", "patyia_tiquetesconversacion", "D");
  b.paso("cierra", "Cierra y/o autoriza la visualizaci\xF3n, si se pidi\xF3", "T", "mdi:check-decagram-outline");
  b.paso("ok", "{ ticket, sideEffects }", "T", "mdi:reply-outline");
  b.fin("fin", "T");
  b.flujo("api", "ctl", "POST /tiquete");
  b.uso("ctl", "pojo", "\xABuses\xBB");
  b.cadena("ctl", "val", "lee", "dec");
  b.uso("lee", "tconv", "SELECT");
  b.flujo("dec", "e401", "no es del due\xF1o estricto");
  b.flujo("dec", "e404", "no existe");
  b.flujo("dec", "e400", "cerrada o eliminada");
  b.flujo("dec", "ins", "abierta y del due\xF1o");
  b.uso("ins", "ttiq", "INSERT");
  b.cadena("ins", "cierra", "ok", "fin");
  b.uso("cierra", "tconv", "UPDATE");
  for (const e of ["e401", "e404", "e400"]) b.flujo(e, "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "conversacion-turno",
  module: "020-Conversaciones",
  title: "Turno de conversaci\xF3n",
  lanes: [{ id: "C", label: "Portal" }, { id: "T", label: "ISS \xB7 TConversacionController" }, { id: "P", label: "PostgreSQL" }, { id: "O", label: "OpenAI" }]
}, (b) => {
  b.componente("api", "grp-conv-portal", "C", ["POST /conversacion"]);
  b.clase("ctl", "conv", "T", "app");
  b.clase("pojo", "m_conv", "T", "leaf");
  b.paso("seg", "Puerta SEG, body estricto, contexto, prompt o adjuntos, modo libre", "T", "mdi:shield-check-outline");
  b.decision("dec", "\xBFContin\xFAa una conversaci\xF3n?", "T");
  b.paso("sigue", "Valida que es del due\xF1o y est\xE1 abierta; fhultact = ahora", "T", "mdi:database-edit-outline");
  b.paso("nueva", "Alta: t\xEDtulo e hilo provisionales, qmensajes = 1", "T", "mdi:database-plus-outline");
  b.tabla("tconv", "patyia_conversaciones", "P", ["iconversacion", "itercero", "icontacto", "titulo", "hilo", "qmensajes", "qtokens", "fhultact"]);
  b.paso("begin", "200 text/event-stream \xB7 begin y los log que esperaban", "T", "mdi:broadcast");
  b.vars("cfg", "Config del turno", "T", [
    { name: "openaiCfg", value: "TSysValueController.getOpenaiCfg()", desc: "cliente del proveedor; null si est\xE1 degradado" },
    { name: "convModel", value: "TConversacionController.runtimeOpenai().conversationModel", desc: "modelo de la respuesta" },
    { name: "opModel", value: "TConversacionController.runtimeOpenai().operativeModel", desc: "clasificar y titular" }
  ]);
  b.tabla("tprov", "patyia_providers", "P");
  b.tabla("tsys", "patyia_sys_values", "P");
  b.componente("ai-voz", "openai-whisper", "O");
  b.componente("ai-op", "openai-completions", "O");
  b.componente("ai-hilo", "openai-conversations", "O");
  b.componente("ai-resp", "openai-responses", "O");
  b.decision("dvoz", "\xBFTrae notas de voz?", "T");
  b.paso("voz", "Transcribe cada nota con {{openaiCfg}} y valida el texto", "T", "mdi:microphone-outline");
  b.decision("dctx", "\xBFModo libre o contexto forzado?", "T");
  b.paso("clasif", "Clasifica la consulta con {{opModel}} (tdconsulta) y elige vector stores", "T", "mdi:tag-search-outline");
  b.decision("dhilo", "\xBFLa conversaci\xF3n ya tiene hilo de OpenAI?", "T");
  b.paso("hilo", "Crea el hilo y lo guarda en la conversaci\xF3n", "T", "mdi:forum-outline");
  b.paso("resp", "Responses API en stream con {{convModel}}, instrucciones y file_search", "T", "mdi:robot-outline");
  b.paso("delta", "Reenv\xEDa cada delta al cliente (message)", "T", "mdi:message-arrow-right-outline");
  b.nota("n-delta", "delta", "Se repite por cada fragmento del stream");
  b.decision("dok", "\xBFEl turno sali\xF3 bien?", "T");
  b.vars("vn", "T\xEDtulo", "T", [{ name: "N", value: 'TSysValueController.valor("conversacion").recalcularTituloCadaMensajesUsuario', desc: "cada cu\xE1ntos mensajes se retitula" }]);
  b.decision("dtit", "\xBF(qmensajes \u2212 1) % {{N}} = 0?", "T");
  b.paso("titulo", "Regenera el t\xEDtulo con {{opModel}} (operativo 9999.1)", "T", "mdi:format-title");
  b.paso("consultas", "Extrae y clasifica las consultas del mensaje", "T", "mdi:text-search");
  b.tabla("tqry", "patyia_consultas", "P");
  b.paso("hist", "Guarda el historial del turno, bajo bloqueo", "T", "mdi:database-lock-outline");
  b.tabla("tlog", "patyia_conversacion_log", "P");
  b.paso("cuenta", "Actualiza qmensajes, qtokens, hilo, t\xEDtulo y fhultact", "T", "mdi:database-edit-outline");
  b.paso("end", "end \xB7 meta con traza, imensaje y stream_ok", "T", "mdi:flag-checkered");
  b.nota("n-log", "begin", "Cada paso emite adem\xE1s un evento log");
  b.fin("fin", "T");
  b.flujo("api", "ctl", "POST /conversacion");
  b.uso("ctl", "pojo", "\xABuses\xBB");
  b.cadena("ctl", "seg", "dec");
  b.flujo("dec", "sigue", "contin\xFAa");
  b.flujo("dec", "nueva", "nueva");
  b.uso("sigue", "tconv", "UPDATE");
  b.uso("nueva", "tconv", "INSERT");
  b.flujo("sigue", "begin");
  b.flujo("nueva", "begin");
  b.cadena("begin", "cfg", "dvoz");
  b.uso("cfg", "tprov", "SELECT");
  b.uso("cfg", "tsys", "SELECT");
  b.flujo("dvoz", "voz", "s\xED");
  b.flujo("dvoz", "dctx", "no");
  b.uso("voz", "ai-voz", "transcribe");
  b.flujo("voz", "dctx");
  b.flujo("dctx", "clasif", "no");
  b.flujo("dctx", "dhilo", "s\xED");
  b.uso("clasif", "ai-op", "clasifica");
  b.flujo("clasif", "dhilo");
  b.flujo("dhilo", "hilo", "no");
  b.flujo("dhilo", "resp", "s\xED");
  b.uso("hilo", "ai-hilo", "create");
  b.uso("hilo", "tconv", "UPDATE");
  b.flujo("hilo", "resp");
  b.uso("resp", "ai-resp", "stream");
  b.cadena("resp", "delta", "dok");
  b.flujo("dok", "vn", "s\xED");
  b.flujo("dok", "hist", "no");
  b.uso("vn", "tsys", "SELECT");
  b.flujo("vn", "dtit");
  b.flujo("dtit", "titulo", "s\xED");
  b.flujo("dtit", "consultas", "no");
  b.uso("titulo", "ai-op", "generarTitulo");
  b.flujo("titulo", "consultas");
  b.uso("consultas", "ai-op", "extrae y clasifica");
  b.uso("consultas", "tqry", "INSERT");
  b.flujo("consultas", "hist");
  b.uso("hist", "tlog", "INSERT");
  b.cadena("hist", "cuenta", "end", "fin");
  b.uso("cuenta", "tconv", "UPDATE");
  b.flujo("fin", "api", "respuesta (stream)");
}));
RUTAS.push(ruta({
  slug: "traza-turno",
  module: "020-Conversaciones",
  title: "Traza del turno",
  lanes: [{ id: "C", label: "Portal (SSE)" }, { id: "T", label: "ISS \xB7 TConversacionController" }, { id: "H", label: "Historial" }]
}, (b) => {
  b.componente("api", "grp-conv-portal", "C", ["POST /conversacion"]);
  b.paso("begin", "Emite begin", "T", "mdi:broadcast");
  b.paso("ev", "Emite un event log (seq, ms, nivel, etapa, mensaje)", "T", "mdi:text-box-search-outline");
  b.nota("n-ev", "ev", "Se repite en cada paso del pipeline");
  b.paso("guarda", "Guarda el mensaje assistant con others.traza hasta ese momento", "T", "mdi:database-plus-outline");
  b.tabla("tlog", "patyia_conversacion_log", "H");
  b.paso("termina", "Emite event log \xB7 Turno terminado (con dur)", "T", "mdi:timer-check-outline");
  b.paso("end", "Emite end con meta.traza = la traza completa", "T", "mdi:flag-checkered");
  b.fin("fin", "T");
  b.flujo("api", "begin", "POST /conversacion");
  b.cadena("begin", "ev", "guarda", "termina", "end", "fin");
  b.uso("guarda", "tlog", "INSERT");
  b.flujo("fin", "api", "eventos SSE");
}));
RUTAS.push(ruta({
  slug: "calificacion-mensaje",
  module: "020-Conversaciones",
  title: "Calificaci\xF3n de un mensaje",
  lanes: [{ id: "P", label: "Portal" }, { id: "T", label: "ISS \xB7 TQualifiedMessageController" }, { id: "D", label: "PostgreSQL" }]
}, (b) => {
  b.componente("api", "grp-mensaje-tiquete", "P", ["POST /mensaje"]);
  b.clase("ctl", "msg", "T", "app");
  b.clase("pojo", "m_msg", "T", "leaf");
  b.decision("d1", "\xBFBody estricto y token?", "T");
  b.paso("r1", "400 \xB7 401", "T", "mdi:shield-alert-outline");
  b.paso("lee", "Lee la conversaci\xF3n", "T", "mdi:database-search-outline");
  b.tabla("tconv", "patyia_conversaciones", "D", ["iconversacion", "itercero", "icontacto", "itdestado"]);
  b.decision("d2", "\xBFExiste y no est\xE1 borrada?", "T");
  b.paso("r2", "400", "T", "mdi:file-question-outline");
  b.decision("d3", "\xBFEst\xE1 cerrada?", "T");
  b.paso("r3", "400 \xB7 cerrada", "T", "mdi:lock-outline");
  b.paso("r4", "401 \xB7 sin alcance de auditor\xEDa", "T", "mdi:shield-account-outline");
  b.decision("d4", "\xBFEs el due\xF1o estricto?", "T");
  b.paso("r5", "401 \xB7 solo el propietario puede calificarla", "T", "mdi:account-cancel-outline");
  b.decision("d5", "\xBFEs una respuesta del asistente, sin calificar?", "T");
  b.tabla("tlog", "patyia_conversacion_log", "D");
  b.paso("r6", "400 \xB7 no calificable", "T", "mdi:message-alert-outline");
  b.paso("ins", "Registra la calificaci\xF3n", "T", "mdi:thumb-up-outline");
  b.tabla("tmsg", "patyia_mensajescalificados", "D");
  b.fin("fin", "T");
  b.flujo("api", "ctl", "POST /mensaje");
  b.uso("ctl", "pojo", "\xABuses\xBB");
  b.flujo("ctl", "d1");
  b.flujo("d1", "r1", "no");
  b.flujo("d1", "lee", "s\xED");
  b.uso("lee", "tconv", "SELECT");
  b.flujo("lee", "d2");
  b.flujo("d2", "r2", "no");
  b.flujo("d2", "d3", "s\xED");
  b.flujo("d3", "r3", "s\xED, sin calificar tarde");
  b.flujo("d3", "r4", "s\xED, con bandera sin auditor\xEDa");
  b.flujo("d3", "d4", "no, o con bandera y alcance");
  b.flujo("d4", "r5", "no");
  b.flujo("d4", "d5", "s\xED");
  b.uso("d5", "tlog", "SELECT");
  b.flujo("d5", "r6", "no");
  b.flujo("d5", "ins", "s\xED");
  b.uso("ins", "tmsg", "INSERT");
  for (const r of ["r1", "r2", "r3", "r4", "r5", "r6", "ins"]) b.flujo(r, "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "seguridad-conversaciones",
  module: "020-Conversaciones",
  title: "Acceso a una conversaci\xF3n",
  lanes: [{ id: "P", label: "Portal" }, { id: "T", label: "ISS \xB7 TConversacionController" }, { id: "D", label: "PostgreSQL" }]
}, (b) => {
  b.componente("api", "grp-conv-portal", "P", ["GET|DELETE /conversacion/{iconversacion}"]);
  b.clase("ctl", "conv", "T", "app");
  b.paso("lee", "Lee la conversaci\xF3n pedida", "T", "mdi:database-search-outline");
  b.tabla("tconv", "patyia_conversaciones", "D", ["iconversacion", "itercero", "icontacto", "bautoriza_visualizacion"]);
  b.decision("d1", "\xBFExiste?", "T");
  b.paso("n404", "404", "T", "mdi:file-question-outline");
  b.decision("d2", "\xBFMismo itercero e icontacto que el token?", "T");
  b.paso("duenio", "Due\xF1o: puede leer e interactuar", "T", "mdi:account-check-outline");
  b.decision("d3", "\xBFLa operaci\xF3n solo lee?", "T");
  b.paso("u401", "401 \xB7 solo el propietario puede\u2026", "T", "mdi:account-cancel-outline");
  b.decision("d4", "\xBFCapacidad auditoria (o logsAjenos para el historial)?", "T");
  b.decision("d5", "\xBFMismo itercero y bautoriza_visualizacion?", "T");
  b.paso("lectura", "Lee", "T", "mdi:eye-outline");
  b.paso("u401b", "401", "T", "mdi:shield-alert-outline");
  b.fin("fin", "T");
  b.flujo("api", "ctl", "petici\xF3n con token");
  b.cadena("ctl", "lee", "d1");
  b.uso("lee", "tconv", "SELECT");
  b.flujo("d1", "n404", "no");
  b.flujo("d1", "d2", "s\xED");
  b.flujo("d2", "duenio", "s\xED");
  b.flujo("d2", "d3", "no");
  b.flujo("d3", "u401", "no");
  b.flujo("d3", "d4", "s\xED");
  b.flujo("d4", "lectura", "s\xED");
  b.flujo("d4", "d5", "no");
  b.flujo("d5", "lectura", "s\xED");
  b.flujo("d5", "u401b", "no");
  for (const r of ["n404", "duenio", "u401", "lectura", "u401b"]) b.flujo(r, "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "seguridad-autorizacion",
  module: "010-General",
  title: "Autorizaci\xF3n de una ruta (puerta SEG)",
  lanes: [{ id: "C", label: "Cliente" }, { id: "B", label: "ISS \xB7 TBasePatyIA" }, { id: "P", label: "PostgreSQL \xB7 seg_*" }]
}, (b) => {
  b.componente("api", "grp-permisos", "C");
  b.clase("base", "base", "B", "app");
  b.clase("perm", "perm", "B", "service");
  b.paso("id", "Id SEG por prefijo (METHOD:/ruta \xB7 QUERY:/ruta \xB7 CFG:/ruta)", "B", "mdi:identifier");
  b.paso("fila", "Busca la fila de USR para el id", "B", "mdi:database-search-outline");
  b.tabla("trec", "seg_accionesrecursos", "P", ["isysrecurso", "iaccion", "itdvalor", "valordefecto"]);
  b.decision("d1", "\xBFLa ruta exige JWT?", "B");
  b.paso("publica", "Pasa sin token (ruta p\xFAblica)", "B", "mdi:door-open");
  b.paso("jwt", "Verifica el JWT HS384 (sin token o inv\xE1lido: 401)", "B", "mdi:key-chain-variant");
  b.paso("rol", "Rol vigente del contacto (sin rol: USR; lectura fallida: 503)", "B", "mdi:shield-account-outline");
  b.tabla("trol", "seg_rolescontacto", "P", ["itercero", "irol", "icontacto", "finicial", "ffinal", "bprincipal"]);
  b.paso("valor", "Valor efectivo del id para el rol y el verbo", "B", "mdi:scale-balance");
  b.tabla("tacc", "seg_accionesxrol", "P", ["itercero", "isysrecurso", "iaccion", "irol", "valor"]);
  b.decision("d2", "\xBFQu\xE9 permite el valor efectivo?", "B");
  b.paso("deny", "401 \xB7 Sin permiso", "B", "mdi:account-cancel-outline");
  b.paso("handler", "Corre el handler", "B", "mdi:cog-play-outline");
  b.fin("fin", "B");
  b.flujo("api", "base", "petici\xF3n (con o sin Authorization)");
  b.uso("base", "perm", "\xABuses\xBB");
  b.cadena("base", "id", "fila", "d1");
  b.uso("fila", "trec", "SELECT");
  b.flujo("d1", "publica", "sin fila o protected false");
  b.flujo("d1", "jwt", "exige JWT");
  b.cadena("jwt", "rol", "valor", "d2");
  b.uso("rol", "trol", "SELECT");
  b.uso("valor", "tacc", "SELECT");
  b.flujo("d2", "deny", "false");
  b.flujo("d2", "handler", "protected, true o capacidad");
  b.flujo("publica", "handler");
  b.flujo("handler", "fin");
  b.flujo("deny", "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "seguridad-jwt",
  module: "010-General",
  title: "Token de servidor (POST /JWT)",
  lanes: [{ id: "C", label: "Portal / ISW" }, { id: "I", label: "ISS \xB7 TIdentityController" }, { id: "D", label: "DataSnap DSCLIENTES" }]
}, (b) => {
  b.componente("api", "grp-identidad", "C");
  b.clase("ctl", "ident", "I", "app");
  b.decision("d1", "\xBFLlegan controlKey, iapp e idmaquina?", "I");
  b.paso("e400", "400", "I", "mdi:form-textbox");
  b.paso("login", "Consulta la sesi\xF3n en DataSnap", "I", "mdi:server-network");
  b.componente("ds", "ds-login", "D");
  b.decision("d2", "\xBFQu\xE9 responde DataSnap?", "I");
  b.paso("e503", "503 \xB7 reintentar", "I", "mdi:cloud-alert-outline");
  b.paso("e401", "401 \xB7 volver a iniciar sesi\xF3n", "I", "mdi:account-cancel-outline");
  b.paso("firma", "Firma HS384, 24 h, con el secreto del c\xF3digo", "I", "mdi:key-chain-variant");
  b.paso("token", "{ respuesta: { token } }", "I", "mdi:reply-outline");
  b.fin("fin", "I");
  b.flujo("api", "ctl", "POST /JWT");
  b.flujo("ctl", "d1");
  b.flujo("d1", "e400", "falta un dato");
  b.flujo("d1", "login", "completos");
  b.uso("login", "ds", "LogInContacto");
  b.flujo("login", "d2");
  b.flujo("d2", "e503", "no responde o vac\xEDa");
  b.flujo("d2", "e401", "rechaza la llave");
  b.flujo("d2", "firma", "identidad v\xE1lida");
  b.cadena("firma", "token", "fin");
  b.flujo("e400", "fin");
  b.flujo("e503", "fin");
  b.flujo("e401", "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "seguridad-portal-login",
  module: "010-General",
  title: "Login del portal (POST /auth/portal-login)",
  lanes: [{ id: "P", label: "Portal / ISW" }, { id: "I", label: "ISS \xB7 TIdentityController" }, { id: "D", label: "DataSnap DSCLIENTES" }]
}, (b) => {
  b.componente("api", "grp-login", "P");
  b.clase("ctl", "ident", "I", "app");
  b.paso("norm", "Normaliza el correo (sin @ \u2192 @portal.com) y cifra la contrase\xF1a (MD5)", "I", "mdi:email-edit-outline");
  b.paso("existe", "\xBFExiste el contacto y tiene acceso web?", "I", "mdi:account-search-outline");
  b.componente("ds", "ds-login", "D");
  b.nota("n-ds", "existe", "DataSnap se consulta antes de validar las credenciales");
  b.paso("empresas", "Empresas a las que pertenece el contacto", "I", "mdi:domain");
  b.decision("d1", "\xBFCu\xE1ntas empresas?", "I");
  b.paso("multi", "409 MULTI_EMPRESA \xB7 lista de empresas para que el portal pregunte y reintente", "I", "mdi:office-building-cog-outline");
  b.paso("valida", "Valida las credenciales", "I", "mdi:account-key-outline");
  b.paso("firma", "Firma el token (HS384, 24 h)", "I", "mdi:key-chain-variant");
  b.paso("entrega", "Entrega el token con usuario, nombre, vencimiento y claims", "I", "mdi:reply-outline");
  b.fin("fin", "I");
  b.flujo("api", "ctl", "correo y contrase\xF1a (y empresa)");
  b.cadena("ctl", "norm", "existe", "empresas", "d1");
  b.uso("existe", "ds", "contacto");
  b.uso("empresas", "ds", "empresas");
  b.flujo("d1", "multi", "varias, sin itercero");
  b.flujo("d1", "valida", "una, o itercero elegido");
  b.uso("valida", "ds", "LogInContacto");
  b.cadena("valida", "firma", "entrega", "fin");
  b.flujo("multi", "fin");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "captura-errores",
  module: "010-General",
  title: "Captura de errores 5xx",
  lanes: [{ id: "C", label: "Cliente" }, { id: "W", label: "Host \xB7 makeDispatchHandler" }, { id: "E", label: "ISS \xB7 TErrorController" }, { id: "H", label: "Controller de la ruta" }, { id: "P", label: "PostgreSQL" }]
}, (b) => {
  b.componente("api", "grp-ops", "C", ["cualquier ruta propia"]);
  b.paso("llega", "Llega la petici\xF3n y pasa la puerta SEG", "W", "mdi:door-open");
  b.clase("err", "err", "E", "app");
  b.clase("pojo", "m_err", "E", "leaf");
  b.paso("envuelve", "Envuelve el controller con la captura de errores", "E", "mdi:shield-bug-outline");
  b.nota("n-timer", "envuelve", "Los timers pasan por la misma envoltura: referencia TIMER:/<nombre> y el host sigue");
  b.paso("ejecuta", "Ejecuta el m\xE9todo del controller", "H", "mdi:cog-play-outline");
  b.paso("lanza", "Lanza un 5xx inesperado (sin status o \u2265 500)", "H", "mdi:alert-octagon-outline");
  b.nota("n-4xx", "lanza", "Los 4xx son errores del cliente: no se persisten");
  b.paso("excluye", "Excluye 503 y 4xx; tambi\xE9n POST /error y GET|DELETE /errores", "E", "mdi:filter-remove-outline");
  b.paso("censura", "Censura tokens, hashes, claves de API y bearer del cuerpo", "E", "mdi:eye-off-outline");
  b.paso("guarda", "Registra el error (referencia METHOD:/ruta)", "E", "mdi:database-plus-outline");
  b.tabla("terr", "patyia_errores", "P", ["ierror", "jerror", "batendido", "fhcre", "referencia", "resumen"]);
  b.nota("n-dup", "terr", "\xCDndice \xFAnico parcial por referencia: el mismo fallo no se duplica");
  b.paso("relanza", "Vuelve a lanzar el error para el envelope", "E", "mdi:replay");
  b.paso("responde", "Responde 500 (o 503 si era una Rst503_)", "W", "mdi:reply-outline");
  b.nota("n-stack", "responde", "Rutas montadas por el stack: capturarRespuesta ancla la 5xx (salvo 503)");
  b.fin("fin", "W");
  b.flujo("api", "llega", "petici\xF3n");
  b.cadena("llega", "err");
  b.uso("err", "pojo", "\xABuses\xBB");
  b.cadena("err", "envuelve", "ejecuta", "lanza", "excluye", "censura", "guarda", "relanza", "responde", "fin");
  b.uso("guarda", "terr", "INSERT");
  b.flujo("fin", "api", "respuesta");
}));
RUTAS.push(ruta({
  slug: "tareas-programadas",
  module: "010-General",
  title: "Tareas programadas",
  lanes: [{ id: "H", label: "Host (func start)" }, { id: "R", label: "Runner de parches" }, { id: "T", label: "Timers" }, { id: "P", label: "PostgreSQL" }]
}, (b) => {
  b.inicio("ini", "H");
  b.paso("start", "app.hook.appStart, sin esperar el trabajo", "H", "mdi:rocket-launch-outline");
  b.barra("fork", "H");
  b.paso("runner", "applyPendingPatches(): patchdb y parches pendientes, por controllers", "R", "mdi:database-cog-outline");
  b.paso("estado", "Publica el estado del runner (/api/info)", "H", "mdi:information-outline");
  b.paso("barrido", "Barrido de cierre inmediato", "H", "mdi:broom");
  b.fin("fin-arranque", "H");
  b.clase("cconv", "conv", "T", "app");
  b.clase("clog", "log", "T", "app");
  b.paso("flag", "Lee runtime.timers (flag ausente = encendido)", "T", "mdi:timer-cog-outline");
  b.nota("n-cada", "flag", "Cada 30 minutos, los dos timers en paralelo");
  b.tabla("tsys", "patyia_sys_values", "P");
  b.decision("d1", "\xBFFlag encendido?", "T");
  b.paso("nada", "Sale sin hacer nada", "T", "mdi:skip-next-outline");
  b.paso("cierra", "Cierra las conversaciones inactivas", "T", "mdi:archive-lock-outline");
  b.paso("purga", "Purga el log de conversaciones", "T", "mdi:delete-sweep-outline");
  b.tabla("tconv", "patyia_conversaciones", "P", ["iconversacion", "itdestado", "fhultact"]);
  b.tabla("tlog", "patyia_conversacion_log", "P");
  b.fin("fin", "T");
  b.cadena("ini", "start", "fork");
  b.flujo("fork", "runner", "trabajo de arranque en segundo plano");
  b.cadena("runner", "estado", "barrido", "fin-arranque");
  b.uso("barrido", "tconv", "UPDATE");
  b.flujo("fork", "cconv", "timers");
  b.uso("cconv", "clog", "\xABuses\xBB");
  b.cadena("cconv", "flag", "d1");
  b.uso("flag", "tsys", "SELECT");
  b.flujo("d1", "nada", "false");
  b.flujo("d1", "cierra", "encendido");
  b.cadena("cierra", "purga", "fin");
  b.uso("cierra", "tconv", "UPDATE");
  b.uso("purga", "tlog", "DELETE");
  b.flujo("nada", "fin");
}));
RUTAS.push(ruta({
  slug: "parches-de-datos",
  module: "010-General",
  title: "Parches de datos",
  lanes: [{ id: "R", label: "Runner de parches \xB7 ZPatch" }, { id: "P", label: "PostgreSQL" }]
}, (b) => {
  b.inicio("ini", "R");
  b.paso("a", "El parche .sql.ts devuelve un TPatch", "R", "mdi:file-code-outline");
  b.decision("b", "\xBFZPatch valida el objeto completo?", "R");
  b.paso("x", "Falla sin escribir: va a la bandeja de errores", "R", "mdi:alert-octagon-outline");
  b.tabla("terr", "patyia_errores", "P", ["ierror", "jerror", "referencia", "resumen"]);
  b.paso("c", "Pasada 1: solo lee y planifica, tabla por tabla", "R", "mdi:clipboard-search-outline");
  b.componente("pg", "db-pg", "P");
  b.decision("d", "\xBFHay bloqueos?", "R");
  b.paso("f", "Pasada 2: aplica y cada operaci\xF3n vuelve a leer", "R", "mdi:database-sync-outline");
  b.paso("g", "Registra el parche en patchdb", "R", "mdi:database-check-outline");
  b.fin("fin", "R");
  b.cadena("ini", "a", "b");
  b.flujo("b", "x", "no");
  b.flujo("b", "c", "s\xED");
  b.uso("c", "pg", "SELECT");
  b.flujo("c", "d");
  b.flujo("d", "x", "s\xED");
  b.flujo("d", "f", "no");
  b.uso("f", "pg", "INSERT \xB7 UPDATE");
  b.cadena("f", "g", "fin");
  b.uso("g", "pg", "INSERT patchdb");
  b.uso("x", "terr", "INSERT");
  b.flujo("x", "fin");
}));
RUTAS.push(ruta({
  slug: "gate-entregable",
  module: "010-General",
  title: "Gate del entregable",
  lanes: [{ id: "S", label: "sync:entregable" }, { id: "G", label: "Gate (pruebas)" }, { id: "E", label: "Entregable y mirror" }]
}, (b) => {
  b.inicio("ini", "S");
  b.paso("s", "npm run sync:entregable", "S", "mdi:console");
  b.decision("v", "\xBFRemotos del mirror y dependencias del compilado en orden?", "S");
  b.paso("x", "Exit 4 \xB7 el entregable no se toca", "S", "mdi:cancel");
  b.paso("g1", "pre:vendor: vendor del kit, build y bundle", "S", "mdi:package-variant-closed");
  b.paso("g2", "docs:diagramas y docs:publicar", "S", "mdi:file-document-multiple-outline");
  b.paso("g3", "mirror-guardian", "S", "mdi:shield-sync-outline");
  b.paso("g4", "check-inbox-cero: local, staging y prod", "S", "mdi:inbox-outline");
  b.paso("g5", "patch-cleanup", "S", "mdi:broom");
  b.decision("h", "\xBFHay otro host en el puerto del gate?", "G");
  b.paso("h2", "Arranca su propio host y espera /api/info", "G", "mdi:server-plus");
  b.paso("t1", "oxlint", "G", "mdi:format-list-checks");
  b.paso("t2", "test:all", "G", "mdi:test-tube");
  b.paso("t3", "tsc --noEmit", "G", "mdi:language-typescript");
  b.paso("baja", "Baja el host siempre", "G", "mdi:server-off");
  b.decision("q", "\xBFTodo en verde?", "G");
  b.paso("w", "Escribe en el entregable solo lo que cambi\xF3", "E", "mdi:content-save-move-outline");
  b.paso("p", "Post: dependencias en package.json, renombres de may\xFAsculas y estado", "E", "mdi:cog-transfer-outline");
  b.paso("c", "Checkpoint: commit y push del mirror", "E", "mdi:source-commit");
  b.fin("fin", "E");
  b.fin("fin-x", "S");
  b.cadena("ini", "s", "v");
  b.flujo("v", "x", "falla");
  b.flujo("v", "g1", "ok");
  b.cadena("g1", "g2", "g3", "g4", "g5", "h");
  b.flujo("h", "x", "s\xED");
  b.flujo("h", "h2", "no");
  b.cadena("h2", "t1", "t2", "t3", "baja", "q");
  b.flujo("q", "x", "no");
  b.flujo("q", "w", "s\xED");
  b.cadena("w", "p", "c", "fin");
  b.flujo("x", "fin-x");
}));
var GENERICOS = /* @__PURE__ */ new Set(["leer()", "insertar()", "actualizar()", "borrar()"]);
async function conservarFunciones(r) {
  let previo = null;
  for (const dir of [ISS, SALIDA]) {
    try {
      previo = JSON.parse(await readFile(join(dir, `${r.slug}.json`), "utf8"));
      break;
    } catch {
    }
  }
  const curadas = new Map((previo?.payload?.vectorFlow?.columns ?? []).flatMap((c) => c.nodes).filter((x) => x.shape === "bridge").map((x) => [x.id, x.label]));
  for (const c of r.payload?.vectorFlow?.columns ?? []) {
    for (const x of c.nodes) {
      if (x.shape !== "bridge") continue;
      const f = curadas.get(x.id);
      if (f && !GENERICOS.has(f)) x.label = f;
      else console.warn(`[rutas] ${r.slug}: el puente ${x.id} no tiene la funci\xF3n del controller (queda ${x.label})`);
    }
  }
}
async function escribir(editables) {
  await mkdir(SALIDA, { recursive: true });
  const destinos = [SALIDA, ...process.argv.includes("--iss") ? [ISS] : []];
  const haciaIss = relative(SALIDA, FUENTES).split(sep).join("/");
  const paraLab = (v) => Array.isArray(v) ? v.map(paraLab) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "path" && typeof x === "string" && x.startsWith(".") ? `${haciaIss}/${x}`.replace(/\/\.\//g, "/") : paraLab(x)])) : v;
  for (const r of editables) {
    await conservarFunciones(r);
    for (const d of destinos) await writeFile(join(d, `${r.slug}.json`), `${JSON.stringify(d === ISS ? r : paraLab(r), null, 2)}
`);
    console.log(`OK ${r.slug}`);
  }
}
if (import.meta.main) {
  for (const r of RUTAS) if (r.slug === "ruta-gate-entregable") r.oficial = false;
  await escribir(RUTAS);
  console.log(`${RUTAS.length} rutas ricas desde ${ISS}`);
}
export {
  FUENTES,
  ISS,
  SALIDA,
  escribir,
  ruta
};

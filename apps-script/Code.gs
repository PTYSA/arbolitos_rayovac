// Google Apps Script: recibe las fotos del arbolito, las guarda en Drive (una carpeta por PDV)
// y registra cada envío en la hoja "Fotos", con el autocontrol del repositor por lado.
// También atiende la página de revisión de supervisores (revision.html):
//   GET  ?accion=listar&clave=...            → envíos para revisar (JSON)
//   GET  ?accion=foto&id=...&clave=...       → una foto (base64), solo de la carpeta de fotos
//   POST {accion:"revisar", clave, fila, id_envio, estado, revisor, obs} → marca Aprobado/Observado
// La clave de supervisores se guarda en Propiedades del script: CLAVE_SUPERVISOR.
var CARPETA_RAIZ = "Fotos Arbolito Rayovac";
var HOJA = "Fotos";
var LADOS_CTL = ["A", "B"];
var CAMPOS_CTL = ["carga_completa", "ganchos_vacios", "ganchos_cant", "faltan_productos", "productos_faltantes", "respeta_planograma"];
var COLS = ["fecha_envio","fecha_relevamiento","repositor","cod_cliente","pdv","zona","supervisor","coordinador","foto_lado_A","foto_lado_B","comentarios","otras_fotos",
  "id_envio","planograma"]
  .concat(LADOS_CTL.reduce(function (a, l) { return a.concat(CAMPOS_CTL.map(function (c) { return l + "_" + c; })); }, []))
  .concat(["estado_revision","revisado_por","fecha_revision","obs_revision","ia_sugerencia"]);
var ESTADOS = { APROBADO: "Aprobado", OBSERVADO: "Observado" };

function carpeta_(padre, nombre) {
  var it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hoja_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
  // Encabezados: si la hoja ya existe, se agregan al final las columnas nuevas que falten.
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); return sh; }
  var ancho = Math.max(sh.getLastColumn(), 1);
  var enc = sh.getRange(1, 1, 1, ancho).getValues()[0].map(String);
  var faltan = COLS.filter(function (c) { return enc.indexOf(c) < 0; });
  if (faltan.length) sh.getRange(1, ancho + 1, 1, faltan.length).setValues([faltan]);
  return sh;
}
function indices_(sh) {
  var enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), m = {};
  enc.forEach(function (c, i) { if (c && !(c in m)) m[c] = i; });
  return m;
}
function claveOk_(clave) {
  var c = PropertiesService.getScriptProperties().getProperty("CLAVE_SUPERVISOR");
  if (!c) throw new Error("Falta configurar CLAVE_SUPERVISOR en las propiedades del script.");
  if (String(clave || "") !== c) throw new Error("Clave incorrecta.");
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!p.accion) return ContentService.createTextOutput("Servicio activo");
  try {
    claveOk_(p.clave);
    if (p.accion === "listar") return json_({ ok: true, envios: listar_(p) });
    if (p.accion === "foto") return json_(foto_(p.id));
    return json_({ ok: false, error: "Acción desconocida." });
  } catch (err) { return json_({ ok: false, error: err.message }); }
}
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return ContentService.createTextOutput("error: datos inválidos"); }
  if (d.accion === "revisar") {
    try { claveOk_(d.clave); return json_(revisar_(d)); } catch (err) { return json_({ ok: false, error: err.message }); }
  }
  try { return guardar_(d); } catch (err) { return ContentService.createTextOutput("error: " + err.message); }
}

function guardar_(d) {
  var raiz = DriveApp.getFoldersByName(CARPETA_RAIZ);
  raiz = raiz.hasNext() ? raiz.next() : DriveApp.createFolder(CARPETA_RAIZ);
  var nombre = String(d.cod_cliente) + " - " + String(d.pdv).replace(/[\\\/:*?"<>|]/g, "");
  var dir = carpeta_(raiz, nombre);
  var links = {};
  d.fotos.forEach(function (f) {
    var bytes = Utilities.base64Decode(f.data);
    var etiqueta = f.lado === "X" ? "Otra" : (f.lado === "A" ? "Pilas" : "Focos");
    var blob = Utilities.newBlob(bytes, "image/jpeg", d.fecha_iso + "_" + etiqueta + (f.n || 1) + "_" + new Date().getTime() + ".jpg");
    (links[f.lado] = links[f.lado] || []).push(dir.createFile(blob).getUrl());
  });
  var fila = {
    fecha_envio: new Date(), fecha_relevamiento: d.fecha, repositor: d.repositor, cod_cliente: d.cod_cliente, pdv: d.pdv, zona: d.zona,
    supervisor: d.supervisor, coordinador: d.coordinador, foto_lado_A: (links["A"] || []).join("\n"), foto_lado_B: (links["B"] || []).join("\n"),
    comentarios: d.comentarios || "", otras_fotos: (links["X"] || []).join("\n"),
    id_envio: Utilities.getUuid(), planograma: d.planograma || "", estado_revision: "Pendiente"
  };
  var ctl = d.control || {};
  LADOS_CTL.forEach(function (l) { CAMPOS_CTL.forEach(function (c) { fila[l + "_" + c] = (ctl[l] && ctl[l][c]) || ""; }); });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(), idx = indices_(sh), fil = [];
    for (var i = 0; i < sh.getLastColumn(); i++) fil.push("");
    Object.keys(fila).forEach(function (k) { if (k in idx) fil[idx[k]] = fila[k]; });
    sh.appendRow(fil);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput("ok");
}

// ---- Revisión de supervisores ----
function idsDrive_(txt) {
  return String(txt || "").split(/\s+/).map(function (u) { var m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/); return m ? m[1] : null; }).filter(Boolean);
}
function fecha_(v, dia) { return v instanceof Date ? Utilities.formatDate(v, "America/Asuncion", dia ? "dd/MM/yyyy" : "dd/MM/yyyy HH:mm") : String(v || ""); }
function listar_(p) {
  var sh = hoja_(), n = sh.getLastRow();
  if (n < 2) return [];
  var idx = indices_(sh), vals = sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues();
  var g = function (r, k) { return k in idx ? r[idx[k]] : ""; };
  var est = String(p.estado || "Pendiente"), sup = String(p.supervisor || ""), max = Math.min(parseInt(p.max, 10) || 150, 500);
  var out = [];
  for (var i = vals.length - 1; i >= 0 && out.length < max; i--) {
    var r = vals[i], estado = String(g(r, "estado_revision") || "Pendiente");
    if (est !== "Todos" && estado !== est) continue;
    if (sup && String(g(r, "supervisor")) !== sup) continue;
    var o = { fila: i + 2, id_envio: String(g(r, "id_envio")), fecha_envio: fecha_(g(r, "fecha_envio")), fecha_relevamiento: fecha_(g(r, "fecha_relevamiento"), true),
      repositor: String(g(r, "repositor")), cod_cliente: String(g(r, "cod_cliente")), pdv: String(g(r, "pdv")), zona: String(g(r, "zona")),
      supervisor: String(g(r, "supervisor")), comentarios: String(g(r, "comentarios")), planograma: String(g(r, "planograma")),
      estado: estado, revisado_por: String(g(r, "revisado_por")), fecha_revision: fecha_(g(r, "fecha_revision")), obs_revision: String(g(r, "obs_revision")),
      ia_sugerencia: String(g(r, "ia_sugerencia")),
      fotos: { A: idsDrive_(g(r, "foto_lado_A")), B: idsDrive_(g(r, "foto_lado_B")), X: idsDrive_(g(r, "otras_fotos")) }, control: {} };
    LADOS_CTL.forEach(function (l) { o.control[l] = {}; CAMPOS_CTL.forEach(function (c) { o.control[l][c] = String(g(r, l + "_" + c)); }); });
    out.push(o);
  }
  return out;
}
function enCarpetaFotos_(file) {
  var ps = file.getParents();
  while (ps.hasNext()) {
    var gp = ps.next().getParents();
    while (gp.hasNext()) if (gp.next().getName() === CARPETA_RAIZ) return true;
  }
  return false;
}
function foto_(id) {
  if (!/^[\w-]{10,}$/.test(String(id || ""))) return { ok: false, error: "Foto inválida." };
  var f = DriveApp.getFileById(id);
  if (!enCarpetaFotos_(f)) return { ok: false, error: "Esa foto no es del arbolito." };
  var b = f.getBlob();
  return { ok: true, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
function revisar_(d) {
  var estado = ESTADOS[String(d.estado || "").toUpperCase()];
  if (!estado) return { ok: false, error: "Estado inválido." };
  var revisor = String(d.revisor || "").trim(), obs = String(d.obs || "").trim();
  if (!revisor) return { ok: false, error: "Poné tu nombre." };
  if (estado === "Observado" && !obs) return { ok: false, error: "Escribí qué hay que corregir." };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(), idx = indices_(sh), fila = parseInt(d.fila, 10);
    if (!(fila >= 2 && fila <= sh.getLastRow())) return { ok: false, error: "No se encontró el envío." };
    var r = sh.getRange(fila, 1, 1, sh.getLastColumn()).getValues()[0];
    // Se verifica que la fila sea el mismo envío (por id, o por código de cliente en envíos viejos sin id).
    var mismo = d.id_envio ? String(r[idx.id_envio]) === String(d.id_envio) : String(r[idx.cod_cliente]) === String(d.cod_cliente);
    if (!mismo) return { ok: false, error: "La planilla cambió. Recargá la página." };
    var set = function (k, v) { sh.getRange(fila, idx[k] + 1).setValue(v); };
    set("estado_revision", estado); set("revisado_por", revisor); set("fecha_revision", new Date()); set("obs_revision", obs);
  } finally { lock.releaseLock(); }
  return { ok: true, estado: estado };
}

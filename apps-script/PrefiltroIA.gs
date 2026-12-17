// PRUEBA (opcional): prefiltro con IA de los envíos pendientes.
// No aprueba ni observa nada: solo escribe una sugerencia en la columna "ia_sugerencia",
// que la página de revisión muestra como ayuda al supervisor.
// Está apagado hasta que se configure. Para probarlo:
//   1. Propiedades del script → ANTHROPIC_API_KEY (clave de la API de Claude; cada análisis tiene costo).
//   2. Las imágenes de los planogramas están en planogramas/ del repo (las toma de la página publicada).
//   3. Ejecutar a mano la función prefiltroIA() desde el editor de Apps Script (analiza hasta 5 envíos por vez).
var IA_MODELO = "claude-opus-5-5";
var IA_MAX_POR_CORRIDA = 5;
var IA_FOTOS_POR_LADO = 2;
var NOMBRE_LADO = { A: "pilas", B: "focos/linternas" };
var PAGINA_URL = "https://ptysa.github.io/arbolitos_rayovac/";
var PLANOGRAMA_IMG = { "Planograma 1": "planogramas/planograma1.jpg", "Planograma 2 (Stock San Lorenzo)": "planogramas/planograma2.jpg" };

function prefiltroIA() {
  var key = PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY");
  if (!key) { Logger.log("Prefiltro IA apagado: falta ANTHROPIC_API_KEY en las propiedades del script."); return; }
  var sh = hoja_(), idx = indices_(sh), n = sh.getLastRow();
  if (n < 2) return;
  var vals = sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues(), hechos = 0;
  for (var i = vals.length - 1; i >= 0 && hechos < IA_MAX_POR_CORRIDA; i--) {
    var r = vals[i];
    if (String(r[idx.estado_revision] || "Pendiente") !== "Pendiente" || String(r[idx.ia_sugerencia] || "")) continue;
    var plan = PLANOGRAMA_IMG[String(r[idx.planograma])];
    if (!plan) continue; // sin planograma asignado: no hay contra qué comparar
    var texto;
    try { texto = analizarEnvio_(key, r, idx, plan); } catch (err) { texto = "Sin análisis: " + err.message; }
    sh.getRange(i + 2, idx.ia_sugerencia + 1).setValue(texto);
    hechos++;
  }
  Logger.log("Prefiltro IA: " + hechos + " envío(s) analizados.");
}

function imgBloque_(blob) {
  return { type: "image", source: { type: "base64", media_type: blob.getContentType() || "image/jpeg", data: Utilities.base64Encode(blob.getBytes()) } };
}
function analizarEnvio_(key, r, idx, plan) {
  var planResp = UrlFetchApp.fetch(PAGINA_URL + plan, { muteHttpExceptions: true });
  if (planResp.getResponseCode() !== 200) throw new Error("no se encontró la imagen del planograma");
  var contenido = [{ type: "text", text: "Planograma de referencia:" }, imgBloque_(planResp.getBlob())];
  ["A", "B"].forEach(function (l) {
    var ids = idsDrive_(r[idx["foto_lado_" + l]]).slice(0, IA_FOTOS_POR_LADO);
    contenido.push({ type: "text", text: "Fotos del lado " + NOMBRE_LADO[l] + " (" + ids.length + "):" });
    ids.forEach(function (id) { contenido.push(imgBloque_(DriveApp.getFileById(id).getBlob())); });
    contenido.push({ type: "text", text: "Autocontrol del repositor, lado " + NOMBRE_LADO[l] + ": carga completa=" + r[idx[l + "_carga_completa"]] +
      ", ganchos vacíos=" + r[idx[l + "_ganchos_vacios"]] + " " + r[idx[l + "_ganchos_cant"]] + ", faltan productos=" + r[idx[l + "_faltan_productos"]] +
      " " + r[idx[l + "_productos_faltantes"]] + ", respeta planograma=" + r[idx[l + "_respeta_planograma"]] });
  });
  contenido.push({ type: "text", text: "Compará cada lado del exhibidor Rayovac (arbolito) con el planograma. Un lado del arbolito lleva solo pilas y el otro solo focos/linternas; en el planograma cada lado tiene su parte A y B. " +
    "Fijate si hay ganchos vacíos, productos faltantes o fuera de lugar. Si la foto no deja ver bien algo, decilo. " +
    "Respondé en español, breve. veredicto=REVISAR si ves cualquier problema o duda, OK solo si todo coincide." });
  var cuerpo = {
    model: IA_MODELO, max_tokens: 16000, fallbacks: "default",
    messages: [{ role: "user", content: contenido }],
    output_config: { format: { type: "json_schema", schema: {
      type: "object", additionalProperties: false, required: ["veredicto", "pilas", "focos_linternas", "coincide_con_autocontrol"],
      properties: { veredicto: { type: "string", enum: ["OK", "REVISAR"] }, pilas: { type: "string" }, focos_linternas: { type: "string" },
        coincide_con_autocontrol: { type: "boolean" } } } } }
  };
  var resp = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", {
    method: "post", contentType: "application/json", muteHttpExceptions: true, payload: JSON.stringify(cuerpo),
    headers: { "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" }
  });
  if (resp.getResponseCode() !== 200) throw new Error("API " + resp.getResponseCode());
  var j = JSON.parse(resp.getContentText());
  if (j.stop_reason === "refusal") return "Sin análisis (la IA no respondió).";
  var t = (j.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
  var o = JSON.parse(t);
  return o.veredicto + " · Pilas: " + o.pilas + " · Focos/linternas: " + o.focos_linternas + (o.coincide_con_autocontrol ? "" : " · No coincide con el autocontrol del repositor.");
}

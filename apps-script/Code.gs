// Google Apps Script: recibe las fotos del arbolito, las guarda en Drive (una carpeta por PDV)
// y registra cada envío en la hoja "Fotos".
var CARPETA_RAIZ = "Fotos Arbolito Rayovac";
var COLS = ["fecha_envio","fecha_relevamiento","repositor","cod_cliente","pdv","zona","supervisor","coordinador","foto_lado_A","foto_lado_B","comentarios"];

function carpeta_(padre, nombre) {
  var it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}
function doGet() { return ContentService.createTextOutput("Servicio activo"); }
function doPost(e) {
  try { return guardar_(e); } catch (err) { return ContentService.createTextOutput("error: " + err.message); }
}
function guardar_(e) {
  var d = JSON.parse(e.postData.contents);
  var raiz = DriveApp.getFoldersByName(CARPETA_RAIZ);
  raiz = raiz.hasNext() ? raiz.next() : DriveApp.createFolder(CARPETA_RAIZ);
  var nombre = String(d.cod_cliente) + " - " + String(d.pdv).replace(/[\\\/:*?"<>|]/g, "");
  var dir = carpeta_(raiz, nombre);
  var links = {};
  d.fotos.forEach(function (f) {
    var bytes = Utilities.base64Decode(f.data);
    var blob = Utilities.newBlob(bytes, "image/jpeg", d.fecha_iso + "_Lado" + f.lado + "_" + new Date().getTime() + ".jpg");
    links[f.lado] = dir.createFile(blob).getUrl();
  });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName("Fotos") || ss.insertSheet("Fotos");
  if (sh.getLastRow() === 0) sh.appendRow(COLS);
  sh.appendRow([new Date(), d.fecha, d.repositor, d.cod_cliente, d.pdv, d.zona, d.supervisor, d.coordinador, links["A"] || "", links["B"] || "", d.comentarios || ""]);
  return ContentService.createTextOutput("ok");
}

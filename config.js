// ENDPOINT = URL de la aplicación web de Google Apps Script (termina en /exec).
// PLANOGRAMAS: cada cliente de clientes.js apunta a uno con su campo "plano".
//   img = ruta de la imagen del planograma en este repo (subila a la carpeta planogramas/).
window.CONFIG = {
  ENDPOINT: "https://script.google.com/macros/s/AKfycbwf46VgdLVbmgsOdimZ6dcQgg-zNuX9vj9I5gC5M1CxpvsO4QTp-6JK7LLsMBFDTsKW/exec",
  PLANOGRAMAS: {
    P1: { nombre: "Planograma 1", img: "planogramas/planograma1.jpg" },
    P2: { nombre: "Planograma 2 (Stock San Lorenzo)", img: "planogramas/planograma2.jpg" }
  }
};

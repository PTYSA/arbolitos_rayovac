// ENDPOINT = URL de la aplicación web de Google Apps Script (termina en /exec).
// PLANOGRAMAS: cada cliente de clientes.js apunta a uno con su campo "plano".
//   img = ruta de la imagen del planograma en este repo (carpeta planogramas/).
//   productos = lo que va en cada lado según el planograma; el repositor elige de esta lista cuáles faltan.
window.CONFIG = {
  ENDPOINT: "https://script.google.com/macros/s/AKfycbwf46VgdLVbmgsOdimZ6dcQgg-zNuX9vj9I5gC5M1CxpvsO4QTp-6JK7LLsMBFDTsKW/exec",
  PLANOGRAMAS: {
    P1: { nombre: "Planograma 1", img: "planogramas/planograma1.jpg",
      productos: {
        A: { "Pilas": ["AAX4", "AAX2"], "Focos/Lint": ["11W", "9W"] },
        B: { "Pilas": ["AAAX4", "AAAX2", "AAX2"], "Focos/Lint": ["11W", "9W", "LIN 2AA"] } } },
    P2: { nombre: "Planograma 2 (Stock San Lorenzo)", img: "planogramas/planograma2.jpg",
      productos: {
        A: { "Pilas": ["AAX6", "AAX4", "AAX2", "AAAX2"], "Focos/Lint": ["13W", "11W", "9W", "4,9W BL", "4,9W AM"] },
        B: { "Pilas": ["AAAX6", "AAAX4", "AAAX2"], "Focos/Lint": ["13W", "11W", "9W", "4,9W AM", "LIN 2AA"] } } }
  },
  // Para los PDV sin planograma asignado se muestran todos los productos.
  PRODUCTOS_TODOS: { "Pilas": ["AAAX6", "AAAX4", "AAAX2", "AAX6", "AAX4", "AAX2"], "Focos/Lint": ["13W", "11W", "9W", "4,9W BL", "4,9W AM", "LIN 2AA"] }
};

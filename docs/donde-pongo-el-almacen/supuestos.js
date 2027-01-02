// Las cifras de partida de cada tipo de producto. Las marcadas como supuesto en la página las puede cambiar quien la use.
(function (raiz) {
  const COMUN = { eurKm: 1.53, renta: 1, m2: 1.6, tasa: .2, islas: false, plazo: 24, preparacion: 14, servicio: .95 };
  const SECTORES = {
    online: { es: 'Tienda online', en: 'Online shop', toneladas: 20000, cargaEntrada: 14, cargaSalida: 5, rotacion: 10, valor: 12, diasStock: 12, fijo: 350000 },
    comida: { es: 'Alimentación', en: 'Food', toneladas: 200000, cargaEntrada: 22, cargaSalida: 14, rotacion: 24, valor: 2, diasStock: 6, fijo: 700000 },
    farma: { es: 'Farmacia', en: 'Pharma', toneladas: 8000, cargaEntrada: 12, cargaSalida: 3, rotacion: 12, valor: 60, diasStock: 15, fijo: 600000 },
    recambio: { es: 'Recambios', en: 'Spare parts', toneladas: 15000, cargaEntrada: 16, cargaSalida: 4, rotacion: 5, valor: 15, diasStock: 25, fijo: 300000 }
  };
  const api = { COMUN, SECTORES, parte: s => Object.assign({}, COMUN, SECTORES[s]) };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SUPUESTOS = api;
})(typeof self !== 'undefined' ? self : this);

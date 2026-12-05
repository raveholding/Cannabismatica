/* Sistema VB ONG · Menú ordenado como el Sistema Vincular Business · 2026-12-05
   Sólo cambia el ORDEN y las SECCIONES del menú: no se quita ninguna pantalla, no cambian las direcciones (#/...)
   ni los permisos. Una pantalla que no esté en la lista (un módulo nuevo) queda al final, en «Más». */
(function (g) {
  'use strict';
  var CM = g.CM; if (!CM || !Array.isArray(CM.NAV)) return;
  var ORDEN = [
    [null, ['inicio', 'dispensa']],
    ['Pacientes', ['pacientes', 'reprocann', 'dispensaciones', 'solicitudes']],
    ['Donaciones y caja', ['aportes', 'caja', 'cajas-tr', 'cierre', 'cajas-cerradas']],
    ['Producción y stock', ['cultivo', 'trazabilidad', 'inventario']],
    ['Equipo', ['personal', 'tareas']],
    ['Comunidad', ['fidelizacion', 'menu-publico']],
    ['Reportes', ['dashboard', 'auditoria']],
    ['Sistema', ['ajustes', 'usuarios', 'nube', 'perifericos', 'integraciones', 'importexport']]
  ];
  function ordenar() {
    var por = {}, usados = {}, out = [];
    CM.NAV.forEach(function (n) { if (n[0] !== '-') por[n[0]] = n; });
    ORDEN.forEach(function (sec) {
      var items = sec[1].filter(function (k) { return por[k]; });
      if (!items.length) return;
      if (sec[0]) out.push(['-', sec[0]]);
      items.forEach(function (k) { out.push(por[k]); usados[k] = 1; });
    });
    var resto = CM.NAV.filter(function (n) { return n[0] !== '-' && !usados[n[0]]; });
    if (resto.length) { out.push(['-', 'Más']); resto.forEach(function (n) { out.push(n); }); }
    CM.NAV.length = 0; out.forEach(function (n) { CM.NAV.push(n); });
  }
  ordenar();
  CM.ordenarMenu = ordenar; /* por si un módulo agrega pantallas después */
})(window);

// ============================================================
//  CONFIGURACIÓN DE LA EMPRESA
//  Edita estos valores para personalizar tus cotizaciones.
// ============================================================
window.CONFIG = {
  // Nombre que se muestra como logo si no existe assets/logo.png
  empresaNombre: "Salfa",
  // Ruta del logo (pon tu imagen en la carpeta assets con este nombre)
  logo: "assets/logo.png",
  // Nombre usado en las condiciones legales
  empresaLegal: "Salinas y Fabres",

  sucursalPorDefecto: "SANTIAGO PAINE",
  formaPagoPorDefecto: "30 días",
  ivaPorcentaje: 19,

  // Secciones que trae una cotización nueva
  seccionesPorDefecto: ["SERVICIOS", "SERV REPUESTOS"],

  // Pie de página
  pieSucursales:
    "IQUIQUE • CALAMA • ANTOFAGASTA • COPIAPO • LA SERENA • SANTIAGO • TALCA • CONCEPCION • LOS ANGELES • TEMUCO • PUERTO MONTT • COYHAIQUE • PUNTA ARENAS",
  pieContacto:
    "<b>CASA MATRIZ</b> Beaucheff 1877 - Santiago <b>INFORMACIONES</b> Fono: (2) 2810 9000 • Atención Cliente: 600 360 6200 • www.salfa.cl",

  // Notas al pie del detalle
  notas: [
    "Precios sujetos a cambio sin previo aviso.",
    "Cotización válida por 30 días.",
    "* : Stock en {empresa}, disponible en sucursal 24 horas.",
    "** : Consultar a vendedor para confirmar su disponibilidad en fábrica.",
    "(O): Artículo sobredimensionado, restringido su traslado aéreo.",
    "(H): Artículo peligroso, restringido su traslado aéreo.",
    "(S): Componente electrónico, solo con garantía si es instalado por Servicio Técnico.",
  ],
  notaFinal:
    "Los ítems no disponibles serán trasladados y/o comprados a fábrica previa aceptación del presupuesto y su correspondiente Orden de Compra.",

  // Condiciones (página 1). {legal} se reemplaza por empresaLegal.
  condiciones: [
    "{legal} no es responsable por objetos no declarados y no debidamente identificados en esta Orden de Trabajo.",
    "{legal} no será responsable por los defectos no visibles, que puede tener el vehículo al momento de la recepción del taller.",
    "{legal} aplicará las normas estándares establecidos por nuestro representado para toda reparación y/o mantenimiento.",
    "El cliente se compromete a pagar los trabajos expresados en la Orden de Trabajo y por aquellas adiciones que autorice incluso verbalmente.",
    "{legal} es ajena de toda desavenencia cualquiera que sea, que pueda sobrevenir entre una compañía de seguros y el cliente que haya ordenado una reparación a su vehículo causa de un accidente. No obstante el propietario del vehículo es el único responsable del pago integral de las reparaciones frente a {legal}.",
    "Los repuestos cuyo reemplazo fue pagado por el cliente están a su disposición en el momento de la entrega. Los repuestos no reclamados en ese momento son destruidos y, por lo tanto, no se puede tomar en consideración posterior al respecto. No se podrá imputar al costo de la reparación parte alguna de los repuestos remplazados.",
    "El cliente deberá retirar el vehículo en un plazo máximo de 30 días, contados desde la fecha de término del trabajo o desde que se haya comunicado esta determinación por escrito. Pasado este plazo {legal} se reserva el derecho de cobrar estacionamiento a precio de mercado e incluido en la facturación del servicio prestado.",
    "El cliente autoriza la circulación del vehículo individualizado en esta Orden de Trabajo por calles, carreteras y otros lugares dentro del radio urbano, a fin de efectuar pruebas e inspecciones.",
  ],
};

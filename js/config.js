// ============================================================
//  CONFIGURACIÓN DE LA EMPRESA
//  Edita estos valores para personalizar tus cotizaciones.
// ============================================================
window.CONFIG = {
  empresa: {
    nombre: "AgroCosecha SpA",
    rut: "78.398.924-7",
    giro: "Arriendo, Mantención y Prestación de servicios agrícolas.",
    direccion: "San Francisco De Asís #303, Santo Tomás.",
    telefono: "(569) 8435 4071",
    correo: "",
  },
  logo: "assets/logo.png",
  titulo: "Cotización de Servicios",

  ivaPorcentaje: 19,
  // Si no hay cotizaciones guardadas, la primera nueva usa este número
  numeroInicial: 26,

  // Secciones que trae una cotización nueva y sugerencias al crear otras
  seccionesPorDefecto: ["Repuestos"],
  seccionesSugeridas: ["Repuestos", "Trabajos", "Mano de obra", "Fabricación / Fierros / Pernos / Lonas", "Servicios"],

  // Texto por defecto del monto global (cuando no se cobra ítem por ítem)
  etiquetaMontoGlobal: "Materiales y mano de obra",

  // Condiciones que trae una cotización nueva (se pueden editar en cada una)
  condicionesPorDefecto:
    "El petróleo necesario para realizar los trabajos es de exclusiva responsabilidad y cargo del cliente. " +
    "El tractor se entregará en el campo con el estanque lleno, debiendo ser devuelto en las mismas condiciones al finalizar el servicio. " +
    "El traslado de la maquinaria es de exclusiva responsabilidad del cliente. " +
    "La viña deberá emitir las órdenes de compra correspondientes al trabajo realizado durante la semana, " +
    "para así proceder con la emisión de las facturas de servicios de forma semanal.",
  formaPagoPorDefecto: "",
  validezPorDefecto: "",
};

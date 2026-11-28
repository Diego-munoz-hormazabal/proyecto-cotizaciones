// ============================================================
//  CONFIGURACIÓN DE LA EMPRESA
//  Edita estos valores para personalizar tus cotizaciones.
// ============================================================
const CONDICIONES_SERVICIOS =
  "El petróleo necesario para realizar los trabajos es de exclusiva responsabilidad y cargo del cliente. " +
  "El tractor se entregará en el campo con el estanque lleno, debiendo ser devuelto en las mismas condiciones al finalizar el servicio. " +
  "El traslado de la maquinaria es de exclusiva responsabilidad del cliente. " +
  "La viña deberá emitir las órdenes de compra correspondientes al trabajo realizado durante la semana, " +
  "para así proceder con la emisión de las facturas de servicios de forma semanal.";

const CONDICIONES_REPARACION =
  "Los valores indicados son netos; el IVA se agrega al total. " +
  "Los repuestos y materiales están sujetos a disponibilidad y a variación de precios de los proveedores. " +
  "Cualquier trabajo adicional que se detecte durante la mantención será informado y cotizado al cliente antes de realizarse. " +
  "El traslado de la maquinaria es de exclusiva responsabilidad del cliente.";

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
  // Número de la primera cotización si aún no hay ninguna guardada.
  // Después se incrementa solo (no se repite aunque borres cotizaciones).
  numeroInicial: 26,

  // Secciones que trae una cotización nueva, según el tipo
  seccionesPorDefecto: {
    reparacion: ["Repuestos"],
    servicios: ["Servicios"],
  },
  seccionesSugeridas: ["Repuestos", "Trabajos", "Mano de obra", "Fabricación / Fierros / Pernos / Lonas", "Servicios", "Arriendo de equipos"],

  // Unidades sugeridas para cotizaciones de servicios
  unidades: ["por hectárea", "por metro lineal", "por jornada", "por día", "por hora", "por mes", "global"],

  // Texto por defecto del monto global (cuando no se cobra ítem por ítem)
  etiquetaMontoGlobal: "Materiales y mano de obra",

  // Condiciones que trae una cotización nueva, según el tipo (se pueden editar en cada una)
  // (Desde la app puedes cambiarlas con "Guardar como predefinido"; eso tiene prioridad sobre este archivo.)
  condicionesPorDefecto: {
    reparacion: CONDICIONES_REPARACION,
    servicios: CONDICIONES_SERVICIOS,
  },
  formaPagoPorDefecto: "",
  validezPorDefecto: "",
};

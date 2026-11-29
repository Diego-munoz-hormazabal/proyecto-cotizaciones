# Cotizador

Aplicación para crear las cotizaciones de servicios de **AgroCosecha SpA**: datos del cliente (viñedo, representante, correo), tipo de trabajo y campo, lista de repuestos/trabajos y totales con IVA.

Es una app de escritorio (Electron): se abre en su propia ventana, sin navegador ni servidor, y funciona 100 % local.

## Instalación (solo la primera vez)

Requisito: [Node.js](https://nodejs.org).

```powershell
npm install
```
```powershell
npm run acceso-directo
```

Esto descarga Electron y crea el ícono **AgroCosecha Cotizaciones** en el escritorio. Doble clic en él para abrir la app.
Si ya está abierta, el ícono trae la ventana al frente.

También se puede abrir desde VS Code con `npm start`.

## Instalador para otro computador (.exe)

```powershell
npm run instalador
```

Genera `dist\AgroCosecha-Cotizaciones-Setup-<versión>.exe`. En el otro computador basta con hacer doble clic:
se instala con su ícono en el escritorio y en el menú Inicio, sin necesidad de Node.js.

- Incluye `js/config.local.js` (datos bancarios) si existe; por eso la carpeta `dist/` no se sube a GitHub.
- Para actualizar: sube `version` en `package.json`, genera otro instalador e instálalo encima. Las cotizaciones no se pierden (viven en `%APPDATA%\cotizador`, aparte del programa).
- Windows puede mostrar "Windows protegió su PC" porque el programa no tiene firma digital: **Más información → Ejecutar de todas formas**.
- El historial se pasa de un computador a otro con **Respaldar (JSON)** → **Importar**.

## Dónde quedan los datos

Las cotizaciones se guardan dentro de la app (carpeta `%APPDATA%\cotizador`). Usa **Respaldar (JSON)** de vez en cuando para tener una copia; con **Importar** las recuperas.

## Tipos de cotización

Arriba del editor eliges el tipo:

- **Reparación / mantención** — repuestos y trabajos (cantidad como `NA`, `5mts`), precio por ítem opcional y/o un monto global de materiales y mano de obra.
- **Servicios / tarifas** — cada servicio con **valor neto** y **unidad** (por hectárea, por metro lineal, por jornada, por día…). El PDF muestra también el valor con IVA. La **cantidad** es opcional: si la indicas (ej: 12 hectáreas) se calcula el total; si no, el servicio queda como tarifa.

## Uso

1. El **N° de cotización** se asigna solo (el siguiente al último usado; no se repite aunque borres una).
2. Completa fecha, tipo de trabajo, campo y cliente. Si escribes un viñedo ya usado, se rellenan sus datos.
3. Agrega ítems por sección. **Enter** en una fila agrega otra; ⧉ duplica la fila. Las descripciones ya usadas completan su último precio (y unidad).
4. **Monto global** (opcional): un solo monto para cobrar el trabajo completo sin poner precio a cada ítem. Se suma a los ítems con precio y sobre el total se calcula el IVA.
5. **Condiciones y observaciones**: traen el texto de las cotizaciones de AgroCosecha (petróleo, tractor, traslado y órdenes de compra). Puedes editarlo solo para esa cotización, **↺ Restaurar** el predefinido, o **★ Guardar como predefinido** para las próximas cotizaciones de ese tipo.
6. **Datos para transferencia**: el PDF muestra los datos bancarios junto a los totales. Se pueden ocultar en cada cotización con la casilla "Incluir datos para transferencia".
7. **Guardar** (o Ctrl+S), **Guardar PDF**, **Duplicar** (copia con N° nuevo), **Respaldar / Importar**.

## Historial

El botón **Historial** muestra todas las cotizaciones guardadas con buscador y filtros por tipo, estado y año, más un resumen (total cotizado, aceptadas, pendientes).
Cada cotización tiene un **estado** (Pendiente / Aceptada / Rechazada) que se cambia directamente en la tabla. Desde ahí se puede abrir, duplicar o borrar.

## Personalizar

- `js/config.local.js` — **datos bancarios** (archivo local, no se sube a GitHub). En otro computador, copia `js/config.local.ejemplo.js` como `js/config.local.js` y complétalo.
- `js/config.js` — datos de la empresa (RUT, giro, dirección, teléfono), N° inicial, IVA, unidades, secciones sugeridas y condiciones por defecto de cada tipo.
- Logo: `assets/logo.png`.
- Ícono de la app: `assets/icono.ico`, generado desde el logo con `npm run icono` (después ejecuta `npm run acceso-directo`).

## Cálculos

| Concepto | Fórmula |
|---|---|
| Total ítem (reparación) | Cantidad × Precio − Desc.% (cantidad "NA" cuenta como 1) |
| Total ítem (servicios) | Cantidad × Valor neto (sin cantidad = solo tarifa, no suma) |
| Valor + IVA (servicios) | Valor neto × 1,19 |
| Total neto | suma de ítems + monto global |
| IVA | neto × 19 % (redondeado) |
| Total | neto + IVA |

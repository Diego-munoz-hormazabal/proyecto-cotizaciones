# Cotizador

Aplicación para crear cotizaciones con el formato de "Cotización Reparación Grupo de Cables" (resumen por sección en la página 1, detalle de ítems en las siguientes, totales con IVA y condiciones).

Es una app de escritorio (Electron): se abre en su propia ventana, sin navegador ni servidor, y funciona 100 % local.

## Instalación (solo la primera vez)

Requisito: [Node.js](https://nodejs.org).

```powershell
npm install
```
```powershell
npm run acceso-directo
```

Esto descarga Electron y crea el ícono **Cotizador** en el escritorio. Doble clic en él para abrir la app.
Si ya está abierta, el ícono trae la ventana al frente.

También se puede abrir desde VS Code con `npm start`.

## Dónde quedan los datos

Las cotizaciones se guardan dentro de la app (carpeta `%APPDATA%\cotizador`). Usa **Respaldar (JSON)** de vez en cuando para tener una copia; con **Importar** las recuperas.

## Uso

1. Completa los datos de la cotización, cliente y equipo en el panel izquierdo.
2. Agrega ítems en cada sección (SERVICIOS, SERV REPUESTOS, o crea otras).
   - **Total línea** = Cant. × Precio Un. − Desc.%
   - Marca **Ex.** si el ítem es exento de IVA.
3. La vista previa de la derecha se actualiza al instante.
4. **Guardar** — guarda la cotización.
5. **Guardar PDF** — elige dónde guardar; el PDF se abre al terminar. **Imprimir** abre el diálogo de impresión.
6. **Mis cotizaciones** — buscar, abrir o borrar cotizaciones guardadas.
7. **Duplicar** — copia la cotización actual con un N° de pedido nuevo.
8. **Respaldar (JSON)** / **Importar** — copia de seguridad de todas las cotizaciones.

Si escribes un código de ítem que ya usaste en una cotización guardada, se autocompletan descripción, precio y descuento.

## Personalizar

- `js/config.js` — nombre de empresa, sucursal por defecto, IVA, condiciones, notas y pie de página.
- Logo: guarda tu imagen como `assets/logo.png` (si no existe se muestra el nombre en texto).
- Ícono del acceso directo: `assets/icono.ico` (se regenera con `node scripts/generar-icono.js`).

## Cálculos

| Concepto | Fórmula |
|---|---|
| Afecto / Exento | suma de líneas según la marca Ex. |
| Total Neto | suma afecto |
| Total IVA | Neto × 19 % (redondeado) |
| Total Pago | Neto + IVA + Exento |

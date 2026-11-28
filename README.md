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

Esto descarga Electron y crea el ícono **Cotizador** en el escritorio. Doble clic en él para abrir la app.
Si ya está abierta, el ícono trae la ventana al frente.

También se puede abrir desde VS Code con `npm start`.

## Dónde quedan los datos

Las cotizaciones se guardan dentro de la app (carpeta `%APPDATA%\cotizador`). Usa **Respaldar (JSON)** de vez en cuando para tener una copia; con **Importar** las recuperas.

## Uso

1. Completa el N° de cotización, fecha, tipo de trabajo y campo.
2. Completa el cliente. Si escribes un viñedo que ya usaste, se rellenan representante, correo, etc.
3. Agrega ítems por sección (Repuestos, Trabajos, Fabricación…):
   - **Cantidad** acepta texto: `NA`, `5mts`, `-`.
   - **Precio** es opcional. Si lo dejas vacío no aparece en el PDF.
   - **Enter** en una fila agrega otra debajo; ⧉ duplica la fila.
   - Si escribes una descripción ya usada, se completa su último precio.
4. **Monto global**: para cotizar "Materiales y mano de obra" como un solo monto (se suma a los ítems con precio).
5. **Condiciones**: vienen con el texto del petróleo y traslado; se pueden editar en cada cotización.
6. **Guardar**, **Guardar PDF**, **Mis cotizaciones**, **Duplicar** (copia con N° nuevo) y **Respaldar / Importar**.

Si una cotización no tiene montos (por ejemplo, una lista de tarifas por hectárea), el PDF no muestra totales.

## Personalizar

- `js/config.js` — datos de la empresa (RUT, giro, dirección, teléfono), N° inicial, IVA, secciones sugeridas y condiciones por defecto.
- Logo: `assets/logo.png`.
- Ícono del acceso directo: `assets/icono.ico` (se regenera con `node scripts/generar-icono.js`).

## Cálculos

| Concepto | Fórmula |
|---|---|
| Total ítem | Cantidad × Precio − Desc.% (cantidad "NA" cuenta como 1) |
| Total neto | suma de ítems + monto global |
| IVA | neto × 19 % (redondeado) |
| Total | neto + IVA |

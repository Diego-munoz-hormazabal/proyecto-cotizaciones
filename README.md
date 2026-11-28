# Cotizador

Aplicación web local para crear cotizaciones con el formato de "Cotización Reparación Grupo de Cables" (resumen por sección en la página 1, detalle de ítems en las siguientes, totales con IVA y condiciones).

Es HTML + CSS + JavaScript, con un pequeño servidor en Node.js sin dependencias. Funciona 100 % local.

## Cómo abrirlo

Requisito: tener [Node.js](https://nodejs.org) instalado.

**Acceso directo en el escritorio (recomendado)**

1. Crear el acceso directo (solo la primera vez):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\crear-acceso-directo.ps1
   ```
2. Doble clic en **Cotizador** en el escritorio: levanta el servidor local en segundo plano y abre el navegador en http://localhost:5577.
   Si ya estaba corriendo, solo abre el navegador.
3. Para apagar el servidor: doble clic en `detener.vbs` (opcional; consume muy poco).

Todo funciona solo en este computador: el servidor escucha únicamente en 127.0.0.1.

**Desde VS Code**

```powershell
npm start
```
y abre http://localhost:5577.

> Las cotizaciones se guardan en el navegador asociadas a la dirección http://localhost:5577. Usa siempre el mismo navegador y esa dirección.

## Uso

1. Completa los datos de la cotización, cliente y equipo en el panel izquierdo.
2. Agrega ítems en cada sección (SERVICIOS, SERV REPUESTOS, o crea otras).
   - **Total línea** = Cant. × Precio Un. − Desc.%
   - Marca **Ex.** si el ítem es exento de IVA.
3. La vista previa de la derecha se actualiza al instante.
4. **Guardar** — guarda la cotización en el navegador.
5. **Imprimir / PDF** — en el diálogo elige *Guardar como PDF*, tamaño *Carta*, márgenes *Ninguno* y activa *Gráficos de fondo*.
6. **Mis cotizaciones** — buscar, abrir o borrar cotizaciones guardadas.
7. **Duplicar** — copia la cotización actual con un N° de pedido nuevo.
8. **Respaldar (JSON)** / **Importar** — copia de seguridad (las cotizaciones viven en el navegador: si borras los datos del navegador se pierden).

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

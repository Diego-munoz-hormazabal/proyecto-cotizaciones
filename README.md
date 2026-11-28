# Cotizador

Aplicación web local para crear cotizaciones con el formato de "Cotización Reparación Grupo de Cables" (resumen por sección en la página 1, detalle de ítems en las siguientes, totales con IVA y condiciones).

No necesita instalar nada: es HTML + CSS + JavaScript.

## Cómo abrirlo

**Opción A (más simple):** doble clic en `index.html`.

**Opción B (desde VS Code):**
1. Abre la carpeta `Proyecto_cotizacion` en VS Code.
2. Instala la extensión recomendada **Live Server** (VS Code te la sugerirá).
3. Clic derecho en `index.html` → **Open with Live Server**.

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

## Cálculos

| Concepto | Fórmula |
|---|---|
| Afecto / Exento | suma de líneas según la marca Ex. |
| Total Neto | suma afecto |
| Total IVA | Neto × 19 % (redondeado) |
| Total Pago | Neto + IVA + Exento |

/* =========================================================
   Cotizador — lógica principal
   Las cotizaciones se guardan dentro de la app (localStorage).
   Usa "Respaldar (JSON)" para tener copia de seguridad.
   ========================================================= */
(function () {
  "use strict";
  const C = window.CONFIG;
  const E = C.empresa;
  const LS_KEY = "cotizador.cotizaciones.v1";
  const LS_CURRENT = "cotizador.actual.v1";
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // ---------- utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (v) => {
    if (typeof v === "number") return v;
    const n = parseFloat(String(v ?? "").replace(/\./g, "").replace(",", "."));
    return isNaN(n) ? 0 : n;
  };
  // Cantidad en texto ("5mts", "NA", "2,5") → número para calcular (NA o vacío = 1)
  const cantNum = (v) => {
    const n = parseFloat(String(v ?? "").replace(",", "."));
    return isNaN(n) ? 1 : n;
  };
  const clp = (n) => "$" + Math.round(n).toLocaleString("es-CL");
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const fechaCorta = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
  const fechaLarga = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} de ${MESES[m - 1]} de ${y}`;
  };
  const get = (o, path) => path.split(".").reduce((a, k) => (a ? a[k] : undefined), o);
  const set = (o, path, v) => {
    const ks = path.split(".");
    const last = ks.pop();
    ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v;
  };
  const toast = (msg) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  };

  // ---------- almacenamiento ----------
  const cargarTodas = () => {
    try { return (JSON.parse(localStorage.getItem(LS_KEY)) || []).map(normalizar); } catch { return []; }
  };
  const guardarTodas = (arr) => localStorage.setItem(LS_KEY, JSON.stringify(arr));
  const guardarBorrador = () => { try { localStorage.setItem(LS_CURRENT, JSON.stringify(q)); } catch {} };

  const siguienteNumero = () => {
    const nums = cargarTodas().map((c) => parseInt(c.numero, 10)).filter((n) => !isNaN(n));
    return String(nums.length ? Math.max(...nums) + 1 : C.numeroInicial);
  };

  const nuevoItem = () => ({ cant: "1", descripcion: "", precio: "", desc: "" });
  const nuevaCotizacion = () => normalizar({
    id: uid(),
    numero: siguienteNumero(),
    fecha: hoy(),
    secciones: C.seccionesPorDefecto.map((n) => ({ nombre: n, items: [nuevoItem()] })),
  });

  // Completa campos faltantes (también adapta cotizaciones de versiones anteriores)
  function normalizar(c) {
    c = c || {};
    const cl = c.cliente || {};
    const eq = c.equipo || {};
    return {
      id: c.id || uid(),
      numero: c.numero ?? c.pedido ?? "",
      fecha: c.fecha || hoy(),
      tipoTrabajo: c.tipoTrabajo ?? c.concepto ?? "",
      campo: c.campo ?? "",
      cliente: {
        vinedo: cl.vinedo ?? cl.nombre ?? "",
        representante: cl.representante ?? "",
        correo: cl.correo ?? "",
        rut: cl.rut ?? "",
        telefono: cl.telefono ?? "",
        direccion: cl.direccion ?? "",
      },
      equipo: {
        nombre: eq.nombre ?? eq.tipo ?? "",
        marca: eq.marca ?? "",
        modelo: eq.modelo ?? "",
        serie: eq.serie ?? eq.patente ?? "",
        horas: eq.horas ?? "",
      },
      secciones: (c.secciones && c.secciones.length ? c.secciones : [{ nombre: C.seccionesPorDefecto[0], items: [] }]).map((s) => ({
        nombre: s.nombre ?? "",
        items: (s.items || []).map((it) => ({
          cant: String(it.cant ?? ""),
          descripcion: it.descripcion ?? "",
          precio: it.precio === 0 || it.precio === "0" ? "" : String(it.precio ?? ""),
          desc: it.desc === 0 || it.desc === "0" ? "" : String(it.desc ?? ""),
        })),
      })),
      montoGlobal: c.montoGlobal ?? "",
      montoGlobalEtiqueta: c.montoGlobalEtiqueta ?? C.etiquetaMontoGlobal,
      condiciones: c.condiciones ?? C.condicionesPorDefecto,
      formaPago: c.formaPago ?? C.formaPagoPorDefecto,
      validez: c.validez ?? C.validezPorDefecto,
      actualizado: c.actualizado,
    };
  }

  let q;
  try { q = JSON.parse(localStorage.getItem(LS_CURRENT)); } catch { q = null; }
  q = q ? normalizar(q) : nuevaCotizacion();

  // ---------- cálculos ----------
  function calcItem(it) {
    const conPrecio = String(it.precio).trim() !== "" && num(it.precio) > 0;
    const total = conPrecio ? Math.round(cantNum(it.cant) * num(it.precio) * (1 - num(it.desc) / 100)) : 0;
    return { conPrecio, total };
  }
  const calcSeccion = (s) => s.items.reduce((a, it) => a + calcItem(it).total, 0);
  function calcTotales(c = q) {
    const items = c.secciones.reduce((a, s) => a + calcSeccion(s), 0);
    const global = num(c.montoGlobal);
    const neto = items + global;
    const iva = Math.round((neto * C.ivaPorcentaje) / 100);
    return { items, global, neto, iva, total: neto + iva };
  }

  // ---------- editor: campos simples ----------
  function pintarCampos() {
    document.querySelectorAll("[data-f]").forEach((el) => (el.value = get(q, el.dataset.f) ?? ""));
  }
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el.dataset.f) return;
    set(q, el.dataset.f, el.value);
    if (el.dataset.f === "cliente.vinedo") autocompletarCliente(el.value);
    refrescar();
  });

  // ---------- editor: secciones e ítems ----------
  function pintarSecciones() {
    $("#secciones").innerHTML = q.secciones.map((s, si) => `
      <div class="seccion">
        <div class="sec-head">
          <input class="sec-nombre" data-si="${si}" list="lstSecciones" value="${esc(s.nombre)}" placeholder="Nombre de la sección" />
          <span class="sec-actions">
            <button class="small" data-act="up" data-si="${si}" title="Subir sección">↑</button>
            <button class="small" data-act="down" data-si="${si}" title="Bajar sección">↓</button>
            <button class="small danger" data-act="delsec" data-si="${si}">Eliminar sección</button>
          </span>
        </div>
        <table class="items">
          <thead><tr>
            <th style="width:11%">Cant.</th><th>Descripción</th>
            <th style="width:15%">Precio Un.</th><th style="width:9%">Desc.%</th>
            <th style="width:13%" class="r">Total</th><th style="width:7%"></th>
          </tr></thead>
          <tbody>
            ${s.items.map((it, ii) => `
              <tr data-si="${si}" data-ii="${ii}">
                <td><input data-k="cant" value="${esc(it.cant)}" /></td>
                <td><input data-k="descripcion" list="catalogo" value="${esc(it.descripcion)}" /></td>
                <td><input data-k="precio" type="number" step="any" min="0" value="${esc(it.precio)}" placeholder="—" /></td>
                <td><input data-k="desc" type="number" step="any" min="0" max="100" value="${esc(it.desc)}" placeholder="0" /></td>
                <td class="r line-total">${calcItem(it).conPrecio ? clp(calcItem(it).total) : "—"}</td>
                <td class="nowrap">
                  <button class="small" data-act="dupitem" title="Duplicar fila">⧉</button>
                  <button class="small danger" data-act="delitem" title="Quitar fila">×</button>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
        <button class="small" data-act="additem" data-si="${si}">+ Agregar ítem</button>
      </div>`).join("");
  }

  const seccionesEl = $("#secciones");
  seccionesEl.addEventListener("input", (e) => {
    const el = e.target;
    if (el.classList.contains("sec-nombre")) {
      q.secciones[el.dataset.si].nombre = el.value;
      return refrescar();
    }
    const tr = el.closest("tr[data-ii]");
    if (!tr || !el.dataset.k) return;
    const it = q.secciones[tr.dataset.si].items[tr.dataset.ii];
    it[el.dataset.k] = el.value;
    if (el.dataset.k === "descripcion") autocompletarItem(it, tr);
    const c = calcItem(it);
    tr.querySelector(".line-total").textContent = c.conPrecio ? clp(c.total) : "—";
    refrescar();
  });
  // Enter en la última fila agrega otra
  seccionesEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const tr = e.target.closest("tr[data-ii]");
    if (!tr) return;
    e.preventDefault();
    const si = +tr.dataset.si, ii = +tr.dataset.ii;
    q.secciones[si].items.splice(ii + 1, 0, nuevoItem());
    pintarSecciones();
    refrescar();
    $(`tr[data-si="${si}"][data-ii="${ii + 1}"] [data-k="cant"]`)?.focus();
  });
  seccionesEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    const tr = b.closest("tr[data-ii]");
    const si = +(b.dataset.si ?? tr?.dataset.si);
    const ii = tr ? +tr.dataset.ii : -1;
    const items = q.secciones[si].items;
    if (act === "additem") items.push(nuevoItem());
    if (act === "dupitem") items.splice(ii + 1, 0, { ...items[ii] });
    if (act === "delitem") items.splice(ii, 1);
    if (act === "delsec" && confirm(`¿Eliminar la sección "${q.secciones[si].nombre}"?`)) q.secciones.splice(si, 1);
    if (act === "up" && si > 0) [q.secciones[si - 1], q.secciones[si]] = [q.secciones[si], q.secciones[si - 1]];
    if (act === "down" && si < q.secciones.length - 1) [q.secciones[si + 1], q.secciones[si]] = [q.secciones[si], q.secciones[si + 1]];
    pintarSecciones();
    refrescar();
    if (act === "additem") {
      const rows = document.querySelectorAll(`tr[data-si="${si}"]`);
      rows[rows.length - 1]?.querySelector("input")?.focus();
    }
  });
  $("#btnAddSeccion").onclick = () => {
    q.secciones.push({ nombre: "", items: [nuevoItem()] });
    pintarSecciones();
    refrescar();
    const inputs = document.querySelectorAll(".sec-nombre");
    inputs[inputs.length - 1].focus();
  };

  // ---------- autocompletar desde cotizaciones guardadas ----------
  let catalogo = {}, clientes = {};
  function construirCatalogo() {
    catalogo = {}; clientes = {};
    const todas = cargarTodas().sort((a, b) => (a.actualizado || "").localeCompare(b.actualizado || ""));
    todas.forEach((c) => {
      if (c.cliente.vinedo) clientes[c.cliente.vinedo.trim().toLowerCase()] = c.cliente;
      c.secciones.forEach((s) => s.items.forEach((it) => {
        const k = it.descripcion.trim();
        if (k && (!catalogo[k] || calcItem(it).conPrecio)) catalogo[k] = it;
      }));
    });
    $("#catalogo").innerHTML = Object.entries(catalogo)
      .map(([k, it]) => `<option value="${esc(k)}">${calcItem(it).conPrecio ? clp(num(it.precio)) : ""}</option>`).join("");
    $("#lstVinedos").innerHTML = Object.values(clientes).map((c) => `<option value="${esc(c.vinedo)}"></option>`).join("");
    $("#lstSecciones").innerHTML = C.seccionesSugeridas.map((s) => `<option value="${esc(s)}"></option>`).join("");
  }
  function autocompletarItem(it, tr) {
    const ref = catalogo[it.descripcion.trim()];
    if (!ref || String(it.precio).trim()) return;
    it.precio = ref.precio;
    tr.querySelector('[data-k="precio"]').value = ref.precio;
  }
  function autocompletarCliente(nombre) {
    const ref = clientes[nombre.trim().toLowerCase()];
    if (!ref) return;
    for (const k of ["representante", "correo", "rut", "telefono", "direccion"]) {
      if (!q.cliente[k] && ref[k]) {
        q.cliente[k] = ref[k];
        const el = document.querySelector(`[data-f="cliente.${k}"]`);
        if (el) el.value = ref[k];
      }
    }
  }

  // ---------- documento ----------
  const TOT = "%%TOTAL%%"; // marcador del total de páginas

  const logoHTML = () =>
    `<img class="logo-img" src="${esc(C.logo)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'logo-txt',textContent:${esc(JSON.stringify(E.nombre))}}))" />`;

  function cabeceraCompleta() {
    return `
      <div class="doc-top">
        <div class="logo">${logoHTML()}</div>
        <div class="doc-titulo">
          <div class="titulo">${esc(C.titulo)}</div>
          <div class="numero">N° ${esc(q.numero)}</div>
          <div class="fecha">${esc(fechaLarga(q.fecha))}</div>
        </div>
      </div>
      <div class="empresa">
        <b>${esc(E.nombre)}</b> · RUT ${esc(E.rut)} · ${esc(E.giro)}<br/>
        ${esc(E.direccion)} · Tel. ${esc(E.telefono)}${E.correo ? " · " + esc(E.correo) : ""}
      </div>`;
  }
  function cabeceraContinuacion() {
    return `
      <div class="doc-top compacta">
        <div class="logo">${logoHTML()}</div>
        <div class="doc-titulo">
          <div class="numero">${esc(C.titulo)} N° ${esc(q.numero)}</div>
          <div class="fecha">${esc(fechaCorta(q.fecha))} · ${esc(q.cliente.vinedo)}</div>
        </div>
      </div>`;
  }
  function bloqueCliente() {
    const fila = (l, v) => (v ? `<tr><th>${l}</th><td>${esc(v)}</td></tr>` : "");
    const c = q.cliente, e = q.equipo;
    const equipo = [e.nombre, e.marca, e.modelo].filter(Boolean).join(" ");
    const der = fila("Campo", q.campo) + fila("Equipo", equipo) + fila("N° serie", e.serie) + fila("Horas", e.horas);
    return `
      <div class="cliente">
        <div class="caja">
          <div class="caja-tit">Datos del cliente</div>
          <table class="kv">
            ${fila("Viñedo", c.vinedo || " ")}${fila("RUT", c.rut)}${fila("Representante", c.representante)}
            ${fila("Correo", c.correo)}${fila("Teléfono", c.telefono)}${fila("Dirección", c.direccion)}
          </table>
        </div>
        ${der ? `<div class="caja"><div class="caja-tit">Lugar de trabajo</div><table class="kv">${der}</table></div>` : ""}
      </div>
      <p class="intro">De acuerdo a lo solicitado, tenemos el agrado de cotizar lo siguiente por concepto de:</p>
      <div class="trabajo">${esc(q.tipoTrabajo || "—")}${q.campo ? ` <span>· Campo ${esc(q.campo)}</span>` : ""}</div>`;
  }
  const pie = (pag) => `
    <div class="pagnum">Página ${pag} de ${TOT}</div>
    <div class="doc-footer">
      <div>${esc(E.nombre)} · RUT ${esc(E.rut)} · ${esc(E.direccion)} · Tel. ${esc(E.telefono)}</div>
      <div class="barra"></div>
    </div>`;

  // Columnas visibles según lo que se usa
  function columnas() {
    const todos = q.secciones.flatMap((s) => s.items);
    return {
      precio: todos.some((it) => calcItem(it).conPrecio),
      desc: todos.some((it) => num(it.desc) > 0 && calcItem(it).conPrecio),
    };
  }
  function cabeceraTabla(col) {
    return `<thead><tr>
      <th class="c" style="width:12%">Cantidad</th><th>Descripción</th>
      ${col.precio ? `<th class="r" style="width:15%">Precio Un.</th>` : ""}
      ${col.desc ? `<th class="r" style="width:9%">Desc.</th>` : ""}
      ${col.precio ? `<th class="r" style="width:16%">Total</th>` : ""}
    </tr></thead>`;
  }
  function filasTabla(col) {
    const ncol = 2 + (col.precio ? 2 : 0) + (col.desc ? 1 : 0);
    const filas = [];
    const conSubtotal = q.secciones.filter((s) => calcSeccion(s) > 0).length > 1;
    q.secciones.forEach((s) => {
      const items = s.items.filter((it) => it.descripcion.trim() || String(it.precio).trim());
      if (!items.length) return;
      if (s.nombre.trim()) filas.push({ tipo: "sec", html: `<tr class="sec"><td colspan="${ncol}">${esc(s.nombre)}</td></tr>` });
      items.forEach((it) => {
        const c = calcItem(it);
        filas.push({ tipo: "item", html: `<tr>
          <td class="c">${esc(it.cant || "")}</td><td>${esc(it.descripcion)}</td>
          ${col.precio ? `<td class="r">${c.conPrecio ? clp(num(it.precio)) : ""}</td>` : ""}
          ${col.desc ? `<td class="r">${c.conPrecio && num(it.desc) ? num(it.desc) + "%" : ""}</td>` : ""}
          ${col.precio ? `<td class="r">${c.conPrecio ? clp(c.total) : ""}</td>` : ""}
        </tr>` });
      });
      const sub = calcSeccion(s);
      if (col.precio && sub && conSubtotal)
        filas.push({ tipo: "sub", html: `<tr class="sub"><td colspan="${ncol - 1}">Subtotal ${esc(s.nombre)}</td><td class="r">${clp(sub)}</td></tr>` });
    });
    return filas;
  }
  function cierre(t) {
    const filas = [];
    if (t.global && t.items) {
      filas.push(["Repuestos y materiales", clp(t.items)], [q.montoGlobalEtiqueta || "Mano de obra", clp(t.global)], ["Total neto", clp(t.neto), "b"]);
    } else {
      filas.push([(t.global ? q.montoGlobalEtiqueta : "Total") + " neto", clp(t.neto), "b"]);
    }
    filas.push([`IVA (${C.ivaPorcentaje}%)`, clp(t.iva)], ["Total neto + IVA", clp(t.total), "total"]);
    const totales = t.neto
      ? `<table class="tot">${filas.map(([l, v, cls]) => `<tr class="${cls || ""}"><td>${esc(l)}</td><td>${v}</td></tr>`).join("")}</table>`
      : "";
    const extras = [q.formaPago && `<b>Forma de pago:</b> ${esc(q.formaPago)}`, q.validez && `<b>Validez de la cotización:</b> ${esc(q.validez)}`]
      .filter(Boolean).join("<br/>");
    return `
      <div class="cierre">
        ${totales}
        ${extras ? `<p class="extras">${extras}</p>` : ""}
        ${q.condiciones.trim() ? `<div class="condiciones"><div class="caja-tit">Condiciones</div><div class="cond-txt">${esc(q.condiciones).replace(/\n/g, "<br/>")}</div></div>` : ""}
      </div>`;
  }
  function pagina(primera, filas, col, pag, conCierre, t) {
    const tabla = filas.length ? `<table class="detalle">${cabeceraTabla(col)}<tbody>${filas.map((f) => f.html).join("")}</tbody></table>` : "";
    return `
      <div class="page">
        ${primera ? cabeceraCompleta() + bloqueCliente() : cabeceraContinuacion()}
        ${tabla}
        ${conCierre ? cierre(t) : ""}
        <div class="spacer"></div>
        ${pie(pag)}
      </div>`;
  }
  function cabe(html) {
    const m = $("#medidor");
    m.innerHTML = html;
    const p = m.firstElementChild;
    return p.scrollHeight <= p.clientHeight + 1;
  }

  function render() {
    const t = calcTotales();
    const col = columnas();
    const filas = filasTabla(col);

    // Reparte filas en hojas según lo que realmente cabe
    let html = "", pag = 1, i = 0;
    for (;;) {
      const primera = pag === 1;
      const resto = filas.slice(i);
      if (cabe(pagina(primera, resto, col, pag, true, t))) {
        html += pagina(primera, resto, col, pag, true, t);
        break;
      }
      let n = resto.length;
      while (n > 0 && !cabe(pagina(primera, resto.slice(0, n), col, pag, false, t))) n--;
      // No separar un subtotal de su sección ni dejar un título de sección al final de la hoja
      while (n > 1 && n < resto.length && (resto[n].tipo === "sub" || resto[n - 1].tipo === "sec")) n--;
      if (n === 0 && !primera) n = 1; // evita bucle si una fila no cabe sola
      html += pagina(primera, resto.slice(0, n), col, pag, false, t);
      i += n;
      pag++;
      if (i >= filas.length) {
        // Todas las filas listas pero el cierre no cupo: hoja aparte
        html += pagina(false, [], col, pag, true, t);
        break;
      }
    }
    $("#medidor").innerHTML = "";
    $("#preview").innerHTML = html.replaceAll(TOT, String(pag));

    $("#totalsBox").innerHTML = `
      <div><span>Neto</span><b>${clp(t.neto)}</b></div>
      <div><span>IVA ${C.ivaPorcentaje}%</span><b>${clp(t.iva)}</b></div>
      <div class="big"><span>Total</span><b>${clp(t.total)}</b></div>`;
  }

  // ---------- refresco + autoguardado del borrador ----------
  let tRender;
  function refrescar() {
    clearTimeout(tRender);
    tRender = setTimeout(() => { render(); guardarBorrador(); }, 120);
  }
  function cargar(cot) {
    q = normalizar(cot);
    pintarCampos();
    pintarSecciones();
    render();
    guardarBorrador();
  }

  // ---------- acciones de barra ----------
  $("#btnNueva").onclick = () => {
    if (!confirm("¿Crear una cotización nueva? Los cambios no guardados de la actual se perderán.")) return;
    cargar(nuevaCotizacion());
    toast("Nueva cotización creada");
  };
  $("#btnDuplicar").onclick = () => {
    const copia = JSON.parse(JSON.stringify(q));
    Object.assign(copia, { id: uid(), numero: siguienteNumero(), fecha: hoy(), actualizado: undefined });
    cargar(copia);
    toast(`Copia creada como N° ${copia.numero} (aún no guardada)`);
  };
  $("#btnGuardar").onclick = () => {
    const todas = cargarTodas();
    if (todas.some((c) => c.id !== q.id && String(c.numero) === String(q.numero)) &&
        !confirm(`Ya existe otra cotización con el N° ${q.numero}. ¿Guardar igual?`)) return;
    const i = todas.findIndex((c) => c.id === q.id);
    q.actualizado = new Date().toISOString();
    if (i >= 0) todas[i] = q; else todas.push(q);
    guardarTodas(todas);
    construirCatalogo();
    toast(`Cotización N° ${q.numero} guardada`);
  };
  const nombreArchivo = () =>
    [`Cotización ${q.numero}`, q.tipoTrabajo, q.campo && `Campo ${q.campo}`].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]/g, "");
  $("#btnImprimir").onclick = () => {
    const prev = document.title;
    document.title = nombreArchivo();
    window.print();
    document.title = prev;
  };
  if (window.escritorio) {
    $("#btnImprimir").textContent = "Imprimir";
    $("#btnImprimir").classList.remove("accent");
    $("#btnPDF").hidden = false;
    $("#btnPDF").onclick = async () => {
      const r = await window.escritorio.guardarPDF(nombreArchivo());
      if (r.ok) toast("PDF guardado");
    };
  }
  $("#btnExportar").onclick = () => {
    const blob = new Blob([JSON.stringify(cargarTodas(), null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `cotizaciones-respaldo-${hoy()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $("#fileImport").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const datos = JSON.parse(await f.text());
      const lista = (Array.isArray(datos) ? datos : [datos]).filter((c) => c && c.secciones).map(normalizar);
      const todas = cargarTodas();
      lista.forEach((c) => {
        const i = todas.findIndex((x) => x.id === c.id);
        if (i >= 0) todas[i] = c; else todas.push(c);
      });
      guardarTodas(todas);
      construirCatalogo();
      toast(`${lista.length} cotización(es) importada(s)`);
    } catch {
      alert("El archivo no es un respaldo válido.");
    }
    e.target.value = "";
  };

  // ---------- lista ----------
  const dlg = $("#dlgLista");
  function pintarLista() {
    const filtro = $("#buscar").value.toLowerCase();
    const todas = cargarTodas()
      .filter((c) => [c.numero, c.cliente.vinedo, c.tipoTrabajo, c.campo].join(" ").toLowerCase().includes(filtro))
      .sort((a, b) => (parseInt(b.numero, 10) || 0) - (parseInt(a.numero, 10) || 0));
    $("#listaBody").innerHTML = todas.length
      ? todas.map((c) => `<tr><td>${esc(c.numero)}</td><td>${esc(fechaCorta(c.fecha))}</td><td>${esc(c.cliente.vinedo)}</td>
          <td>${esc(c.tipoTrabajo)}${c.campo ? ` · ${esc(c.campo)}` : ""}</td><td class="r">${clp(calcTotales(c).total)}</td>
          <td class="r"><button class="small" data-open="${esc(c.id)}">Abrir</button> <button class="small danger" data-del="${esc(c.id)}">Borrar</button></td></tr>`).join("")
      : `<tr><td colspan="6" class="vacio">No hay cotizaciones guardadas.</td></tr>`;
  }
  $("#btnLista").onclick = () => { $("#buscar").value = ""; pintarLista(); dlg.showModal(); };
  $("#btnCerrarLista").onclick = () => dlg.close();
  $("#buscar").oninput = pintarLista;
  $("#listaBody").onclick = (e) => {
    const open = e.target.dataset.open, del = e.target.dataset.del;
    if (open) { cargar(cargarTodas().find((c) => c.id === open)); dlg.close(); }
    if (del && confirm("¿Borrar esta cotización? No se puede deshacer.")) {
      guardarTodas(cargarTodas().filter((c) => c.id !== del));
      pintarLista();
    }
  };

  // ---------- la hoja se ajusta al ancho disponible ----------
  function ajustarZoom() {
    const disponible = $(".preview-wrap").clientWidth - 48;
    $("#preview").style.zoom = Math.min(1, Math.max(0.4, disponible / 816)); // 816px = 216 mm
  }
  window.addEventListener("resize", ajustarZoom);

  // ---------- inicio ----------
  ajustarZoom();
  construirCatalogo();
  cargar(q);
})();

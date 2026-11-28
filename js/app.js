/* =========================================================
   Cotizador — lógica principal
   Todo se guarda en el navegador (localStorage).
   Usa "Respaldar (JSON)" para tener copia de seguridad.
   ========================================================= */
(function () {
  "use strict";
  const C = window.CONFIG;
  const LS_KEY = "cotizador.cotizaciones.v1";
  const LS_CURRENT = "cotizador.actual.v1";
  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  // ---------- utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (v) => {
    if (typeof v === "number") return v;
    const n = parseFloat(String(v ?? "").replace(/\./g, "").replace(",", "."));
    return isNaN(n) ? 0 : n;
  };
  const clp = (n) => Math.round(n).toLocaleString("es-CL");
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const fechaLarga = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const f = new Date(y, m - 1, d);
    return `${DIAS[f.getDay()]}, ${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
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
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; }
  };
  const guardarTodas = (arr) => localStorage.setItem(LS_KEY, JSON.stringify(arr));

  const siguientePedido = () => {
    const nums = cargarTodas().map((q) => parseInt(q.pedido, 10)).filter((n) => !isNaN(n));
    return nums.length ? String(Math.max(...nums) + 1) : "1";
  };

  const nuevoItem = () => ({ codigo: "", disp: "", descripcion: "", cant: 1, precio: 0, desc: 0, exento: false });
  const nuevaCotizacion = () => ({
    id: uid(),
    pedido: siguientePedido(),
    fecha: hoy(),
    sucursal: C.sucursalPorDefecto,
    formaPago: C.formaPagoPorDefecto,
    aviso: "", orden: "", responsable: "", noPedido: "", concepto: "",
    cliente: { nombre: "", rut: "", direccion: "", region: "Región Metropolitana - CHILE", telefono: "" },
    equipo: { marca: "", modelo: "", patente: "", vin: "", kms: "", horas: "", anio: "", comb: "", tipo: "" },
    secciones: C.seccionesPorDefecto.map((n) => ({ nombre: n, items: [nuevoItem()] })),
  });

  let q;
  try { q = JSON.parse(localStorage.getItem(LS_CURRENT)); } catch { q = null; }
  if (!q || !q.secciones) q = nuevaCotizacion();

  // ---------- cálculos ----------
  function calcItem(it) {
    const bruto = num(it.cant) * num(it.precio);
    const neto = Math.round(bruto * (1 - num(it.desc) / 100));
    return { bruto: Math.round(bruto), neto, exento: it.exento ? neto : 0, afecto: it.exento ? 0 : neto };
  }
  function calcSeccion(s) {
    const r = { bruto: 0, exento: 0, afecto: 0 };
    s.items.forEach((it) => {
      const c = calcItem(it);
      r.bruto += c.bruto; r.exento += c.exento; r.afecto += c.afecto;
    });
    r.descPct = r.bruto ? Math.round((1 - (r.exento + r.afecto) / r.bruto) * 100) : 0;
    return r;
  }
  function calcTotales() {
    const secs = q.secciones.map(calcSeccion);
    const t = secs.reduce((a, s) => ({ bruto: a.bruto + s.bruto, exento: a.exento + s.exento, afecto: a.afecto + s.afecto }), { bruto: 0, exento: 0, afecto: 0 });
    t.descPct = t.bruto ? Math.round((1 - (t.exento + t.afecto) / t.bruto) * 100) : 0;
    t.neto = t.afecto;
    t.iva = Math.round((t.neto * C.ivaPorcentaje) / 100);
    t.pago = t.neto + t.iva + t.exento;
    return { secs, t };
  }

  // ---------- editor ----------
  function pintarCampos() {
    document.querySelectorAll("[data-f]").forEach((el) => (el.value = get(q, el.dataset.f) ?? ""));
  }
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.f) { set(q, el.dataset.f, el.value); refrescar(); }
  });

  function pintarSecciones() {
    const cont = $("#secciones");
    cont.innerHTML = q.secciones.map((s, si) => `
      <div class="seccion" data-si="${si}">
        <div class="sec-head">
          <input class="sec-nombre" data-si="${si}" value="${esc(s.nombre)}" />
          <span class="sec-actions">
            <button class="small" data-act="up" data-si="${si}" title="Subir">↑</button>
            <button class="small" data-act="down" data-si="${si}" title="Bajar">↓</button>
            <button class="small danger" data-act="delsec" data-si="${si}">Eliminar sección</button>
          </span>
        </div>
        <table class="items">
          <thead><tr>
            <th style="width:13%">Código</th><th style="width:6%">Disp.</th><th>Descripción</th>
            <th style="width:7%">Cant.</th><th style="width:12%">Precio Un.</th><th style="width:7%">Desc.%</th>
            <th style="width:4%">Ex.</th><th style="width:11%" class="r">Total</th><th style="width:3%"></th>
          </tr></thead>
          <tbody>
            ${s.items.map((it, ii) => `
              <tr data-si="${si}" data-ii="${ii}">
                <td><input data-k="codigo" list="catalogo" value="${esc(it.codigo)}" /></td>
                <td><select data-k="disp">
                  ${["", "*", "**"].map((o) => `<option ${o === it.disp ? "selected" : ""}>${o}</option>`).join("")}
                </select></td>
                <td><input data-k="descripcion" value="${esc(it.descripcion)}" /></td>
                <td><input data-k="cant" type="number" step="any" min="0" value="${esc(it.cant)}" /></td>
                <td><input data-k="precio" type="number" step="any" min="0" value="${esc(it.precio)}" /></td>
                <td><input data-k="desc" type="number" step="any" min="0" max="100" value="${esc(it.desc)}" /></td>
                <td class="c"><input data-k="exento" type="checkbox" ${it.exento ? "checked" : ""} /></td>
                <td class="r line-total">${clp(calcItem(it).neto)}</td>
                <td><button class="small danger" data-act="delitem" title="Quitar">×</button></td>
              </tr>`).join("")}
          </tbody>
        </table>
        <button class="small" data-act="additem" data-si="${si}">+ Agregar ítem</button>
      </div>`).join("");
  }

  const seccionesEl = $("#secciones");
  function onItemInput(e) {
    const el = e.target;
    if (el.classList.contains("sec-nombre")) {
      q.secciones[el.dataset.si].nombre = el.value;
      return refrescar();
    }
    const tr = el.closest("tr[data-ii]");
    if (!tr || !el.dataset.k) return;
    const it = q.secciones[tr.dataset.si].items[tr.dataset.ii];
    it[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value;
    if (el.dataset.k === "codigo") autocompletar(it, tr);
    tr.querySelector(".line-total").textContent = clp(calcItem(it).neto);
    refrescar();
  }
  seccionesEl.addEventListener("input", onItemInput);
  seccionesEl.addEventListener("change", (e) => {
    if (e.target.type === "checkbox" || e.target.tagName === "SELECT") onItemInput(e);
  });
  seccionesEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    const tr = b.closest("tr[data-ii]");
    const si = +(b.dataset.si ?? tr?.dataset.si);
    if (act === "additem") q.secciones[si].items.push(nuevoItem());
    if (act === "delitem") q.secciones[si].items.splice(+tr.dataset.ii, 1);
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
    q.secciones.push({ nombre: "NUEVA SECCIÓN", items: [nuevoItem()] });
    pintarSecciones();
    refrescar();
    // Deja el nombre seleccionado para escribir el definitivo
    const inputs = document.querySelectorAll(".sec-nombre");
    const ultimo = inputs[inputs.length - 1];
    ultimo.focus();
    ultimo.select();
  };

  // ---------- catálogo (ítems usados antes) ----------
  let catalogo = {};
  function construirCatalogo() {
    catalogo = {};
    cargarTodas().forEach((c) =>
      c.secciones.forEach((s) =>
        s.items.forEach((it) => { if (it.codigo) catalogo[it.codigo.trim().toUpperCase()] = it; })));
    $("#catalogo").innerHTML = Object.entries(catalogo)
      .map(([k, it]) => `<option value="${esc(k)}">${esc(it.descripcion)} — $${clp(num(it.precio))}</option>`).join("");
  }
  function autocompletar(it, tr) {
    const ref = catalogo[String(it.codigo).trim().toUpperCase()];
    if (!ref || it.descripcion) return;
    Object.assign(it, { descripcion: ref.descripcion, precio: ref.precio, disp: ref.disp, desc: ref.desc, exento: ref.exento });
    tr.querySelector('[data-k="descripcion"]').value = ref.descripcion;
    tr.querySelector('[data-k="precio"]').value = ref.precio;
    tr.querySelector('[data-k="disp"]').value = ref.disp || "";
    tr.querySelector('[data-k="desc"]').value = ref.desc;
    tr.querySelector('[data-k="exento"]').checked = !!ref.exento;
  }

  // ---------- vista previa / documento ----------
  const logoHTML = () =>
    `<img class="logo-img" src="${esc(C.logo)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'logo-txt',textContent:${esc(JSON.stringify(C.empresaNombre))}}))" />`;

  function cabecera(conCliente = true) {
    return `
      <div class="doc-top">
        <div class="logo">${logoHTML()}</div>
        <div class="pedido"><b>Pedido : # ${esc(q.pedido)}</b><br/>${esc(q.sucursal)}, ${esc(fechaLarga(q.fecha))}</div>
      </div>
      ${conCliente ? `
      <div class="doc-cliente">
        <div>
          <b>Estimado Cliente:</b><br/>
          <b>${esc(q.cliente.nombre)}</b>
          <div class="mono">${esc(q.cliente.rut)}<br/>${esc(q.cliente.direccion)}<br/>${esc(q.cliente.region)}<br/>${esc(q.cliente.telefono)}</div>
        </div>
        <div class="refs">
          <span>N° Aviso</span>: ${esc(q.aviso)}<br/>
          <span>N° Orden</span>: ${esc(q.orden)}<br/>
          <span>Responsable</span>: <b>${esc(q.responsable)}</b><br/>
          <span>No. Pedido</span>: ${esc(q.noPedido)}
        </div>
      </div>` : ""}`;
  }
  function bloqueEquipo() {
    const e = q.equipo;
    const f = (l, v) => `<span class="lbl">${l}</span>: ${esc(v)}`;
    return `
      <div class="equipo mono">
        <div>${f("Marca", e.marca)}<br/>${f("Modelo", e.modelo)}<br/>${f("Patente", e.patente)}</div>
        <div>${f("# Vin", e.vin)}<br/>${f("Kmts", e.kms)}<br/>${f("Horas", e.horas)}</div>
        <div>${f("Año Fab", e.anio)}<br/>${f("Tipo Comb.", e.comb)}<br/>${f("Tipo", e.tipo)}</div>
      </div>`;
  }
  const pie = (pag, total) => `
    <div class="pagnum mono">Página : ${pag} / ${total}</div>
    <div class="doc-footer">
      <div class="suc">${esc(C.pieSucursales)}</div>
      <div class="contacto">${C.pieContacto}</div>
      <div class="barra"><span></span></div>
    </div>`;
  const notasHTML = () => `
    <div class="notas">
      ${C.notas.map((n) => `<b>${esc(n.replace("{empresa}", C.empresaNombre))}</b>`).join("<br/>")}
      <br/>${esc(C.notaFinal)}
    </div>`;
  const totalesHTML = (t) => `
    <table class="tot">
      <tr><td>Total Neto</td><td>${clp(t.neto)}</td></tr>
      <tr><td>Total IVA</td><td>${clp(t.iva)}</td></tr>
      <tr><td>Total Exento</td><td>${clp(t.exento)}</td></tr>
      <tr><td>Total Pago</td><td>${clp(t.pago)}</td></tr>
    </table>`;

  const TOT = "%%TOTAL%%"; // marcador del total de páginas, se reemplaza al final

  function filaDetalle(r) {
    if (r.tipo === "sec") return `<tr class="sec"><td colspan="8">${esc(r.nombre)}</td></tr>`;
    if (r.tipo === "sub") return `<tr class="sub"><td colspan="6">SUBTOTAL</td><td class="r">${clp(r.s.exento)}</td><td class="r">${clp(r.s.afecto)}</td></tr><tr class="gap"><td colspan="8"></td></tr>`;
    const it = r.it;
    return `<tr><td>${esc(it.codigo)}</td><td class="c">${esc(it.disp)}</td><td>${esc(it.descripcion)}</td><td class="r">${esc(it.cant)}</td><td class="r">${clp(num(it.precio))}</td><td class="r">${num(it.desc)}%</td><td class="r">${clp(r.c.exento)}</td><td class="r">${clp(r.c.afecto)}</td></tr>`;
  }
  function paginaDetalle(rows, pag, t) {
    return `
      <div class="page">
        ${cabecera()}
        ${bloqueEquipo()}
        <table class="detalle">
          <thead><tr><th style="width:13%">Código</th><th style="width:6%">Disp.</th><th>Descripción</th><th class="r" style="width:6%">Cant.</th><th class="r" style="width:11%">Precio Un.</th><th class="r" style="width:10%">Descto.(%)</th><th class="r" style="width:10%">Exento</th><th class="r" style="width:12%">Afecto</th></tr></thead>
          <tbody>${rows.map(filaDetalle).join("")}</tbody>
        </table>
        ${t ? `<hr/>${totalesHTML(t)}` : ""}
        <div class="spacer"></div>
        ${notasHTML()}
        ${pie(pag, TOT)}
      </div>`;
  }
  // Mide si una hoja se desborda, usando un contenedor oculto
  function cabe(html) {
    const m = $("#medidor");
    m.innerHTML = html;
    const p = m.firstElementChild;
    return p.scrollHeight <= p.clientHeight + 1;
  }

  function render() {
    const { secs, t } = calcTotales();

    const filas = [];
    q.secciones.forEach((s, si) => {
      filas.push({ tipo: "sec", nombre: s.nombre });
      s.items.forEach((it) => filas.push({ tipo: "item", it, c: calcItem(it) }));
      filas.push({ tipo: "sub", s: secs[si] });
    });

    const legal = C.condiciones.map((c, i) => `<b>(${i + 1})</b> ${esc(c.replaceAll("{legal}", C.empresaLegal))}`).join(" ");

    let html = `
      <div class="page">
        ${cabecera()}
        <p class="intro mono">De acuerdo a lo solicitado, tenemos el agrado de cotizar lo siguiente por concepto de:<br/><b>${esc(q.concepto)}</b></p>
        <hr/>${bloqueEquipo()}<hr/>
        <table class="resumen">
          <thead><tr><th>Descripcion</th><th class="r">Precio Neto</th><th class="r">Dscto.(%)</th><th class="r">Exento</th><th class="r">Afecto</th></tr></thead>
          <tbody>
            ${q.secciones.map((s, i) => `<tr><td>${esc(s.nombre)}</td><td class="r">${clp(secs[i].bruto)}</td><td class="r">${secs[i].descPct}%</td><td class="r">${clp(secs[i].exento)}</td><td class="r">${clp(secs[i].afecto)}</td></tr>`).join("")}
          </tbody>
          <tfoot><tr><td>Total</td><td class="r">${clp(t.bruto)}</td><td class="r">${t.descPct}%</td><td class="r">${clp(t.exento)}</td><td class="r">${clp(t.afecto)}</td></tr></tfoot>
        </table>
        ${totalesHTML(t)}
        <p class="forma mono"><b>Forma de pago: ${esc(q.formaPago)}</b></p>
        <div class="legal">${legal}</div>
        ${pie(1, TOT)}
      </div>`;

    // Reparte las filas de detalle en hojas según lo que realmente cabe
    let pag = 2, i = 0;
    while (i < filas.length) {
      let n = filas.length - i;
      while (n > 1 && !cabe(paginaDetalle(filas.slice(i, i + n), pag))) n--;
      const rows = filas.slice(i, i + n);
      i += n;
      const ultima = i >= filas.length;
      if (ultima && cabe(paginaDetalle(rows, pag, t))) {
        html += paginaDetalle(rows, pag, t);
      } else {
        html += paginaDetalle(rows, pag);
        if (ultima) {
          // Los totales no caben: van en una hoja aparte (como el original)
          pag++;
          html += `
            <div class="page">
              ${cabecera(false)}
              <hr style="margin-top:8mm"/>${totalesHTML(t)}
              <div class="spacer"></div>
              ${notasHTML()}
              ${pie(pag, TOT)}
            </div>`;
        }
      }
      pag++;
    }
    $("#medidor").innerHTML = "";
    $("#preview").innerHTML = html.replaceAll(TOT, String(pag - 1 || 1));

    $("#totalsBox").innerHTML = `
      <div><span>Neto</span><b>$${clp(t.neto)}</b></div>
      <div><span>IVA ${C.ivaPorcentaje}%</span><b>$${clp(t.iva)}</b></div>
      <div><span>Exento</span><b>$${clp(t.exento)}</b></div>
      <div class="big"><span>Total Pago</span><b>$${clp(t.pago)}</b></div>`;
  }

  // ---------- refresco + autoguardado del borrador ----------
  let tRender;
  function refrescar() {
    clearTimeout(tRender);
    tRender = setTimeout(() => {
      render();
      try { localStorage.setItem(LS_CURRENT, JSON.stringify(q)); } catch {}
    }, 120);
  }
  function cargar(cot) {
    q = cot;
    pintarCampos();
    pintarSecciones();
    render();
    try { localStorage.setItem(LS_CURRENT, JSON.stringify(q)); } catch {}
  }

  // ---------- acciones de barra ----------
  $("#btnNueva").onclick = () => {
    if (!confirm("¿Crear una cotización nueva? Los cambios no guardados de la actual se perderán.")) return;
    cargar(nuevaCotizacion());
    toast("Nueva cotización creada");
  };
  $("#btnDuplicar").onclick = () => {
    const copia = JSON.parse(JSON.stringify(q));
    Object.assign(copia, { id: uid(), pedido: siguientePedido(), fecha: hoy() });
    cargar(copia);
    toast("Cotización duplicada (aún no guardada)");
  };
  $("#btnGuardar").onclick = () => {
    const todas = cargarTodas();
    const i = todas.findIndex((c) => c.id === q.id);
    q.actualizado = new Date().toISOString();
    if (i >= 0) todas[i] = q; else todas.push(q);
    guardarTodas(todas);
    construirCatalogo();
    toast(`Cotización #${q.pedido} guardada`);
  };
  const nombreArchivo = () =>
    `Cotización ${[q.concepto || "Cotizacion", q.cliente.nombre, q.pedido].filter(Boolean).join(" - ")}`.replace(/[\\/:*?"<>|]/g, "");
  $("#btnImprimir").onclick = () => {
    const prev = document.title;
    document.title = nombreArchivo();
    window.print();
    document.title = prev;
  };
  // En la app de escritorio: guardar PDF directo (sin diálogo de impresión)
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
      const lista = Array.isArray(datos) ? datos : [datos];
      const todas = cargarTodas();
      lista.forEach((c) => {
        if (!c.secciones) return;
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
      .filter((c) => [c.pedido, c.cliente?.nombre, c.concepto, c.equipo?.patente].join(" ").toLowerCase().includes(filtro))
      .sort((a, b) => (b.actualizado || "").localeCompare(a.actualizado || ""));
    const prevQ = q;
    $("#listaBody").innerHTML = todas.length
      ? todas.map((c) => {
          q = c; const { t } = calcTotales(); q = prevQ;
          return `<tr><td>#${esc(c.pedido)}</td><td>${esc(c.fecha)}</td><td>${esc(c.cliente?.nombre)}</td><td>${esc(c.concepto)}</td><td class="r">$${clp(t.pago)}</td>
            <td class="r"><button class="small" data-open="${esc(c.id)}">Abrir</button> <button class="small danger" data-del="${esc(c.id)}">Borrar</button></td></tr>`;
        }).join("")
      : `<tr><td colspan="6" class="vacio">No hay cotizaciones guardadas.</td></tr>`;
  }
  $("#btnLista").onclick = () => { $("#buscar").value = ""; pintarLista(); dlg.showModal(); };
  $("#btnCerrarLista").onclick = () => dlg.close();
  $("#buscar").oninput = pintarLista;
  $("#listaBody").onclick = (e) => {
    const open = e.target.dataset.open, del = e.target.dataset.del;
    if (open) { cargar(JSON.parse(JSON.stringify(cargarTodas().find((c) => c.id === open)))); dlg.close(); }
    if (del && confirm("¿Borrar esta cotización? No se puede deshacer.")) {
      guardarTodas(cargarTodas().filter((c) => c.id !== del));
      pintarLista();
    }
  };

  // ---------- la hoja se ajusta al ancho disponible ----------
  function ajustarZoom() {
    const disponible = $(".preview-wrap").clientWidth - 48;
    const anchoHoja = 816; // 216 mm
    $("#preview").style.zoom = Math.min(1, Math.max(0.4, disponible / anchoHoja));
  }
  window.addEventListener("resize", ajustarZoom);

  // ---------- inicio ----------
  ajustarZoom();
  construirCatalogo();
  cargar(q);
})();

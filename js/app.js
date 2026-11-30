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

  // ---------- numeración automática ----------
  // Se recuerda el último número usado, así no se repite aunque se borre una cotización.
  const LS_NUM = "cotizador.ultimoNumero";
  const ultimoNumero = () => {
    const nums = cargarTodas().map((c) => parseInt(c.numero, 10)).filter((n) => !isNaN(n));
    let guardado = NaN;
    try { guardado = parseInt(localStorage.getItem(LS_NUM), 10); } catch {}
    return Math.max(C.numeroInicial - 1, isNaN(guardado) ? 0 : guardado, ...nums);
  };
  const siguienteNumero = () => String(ultimoNumero() + 1);
  const registrarNumero = (n) => {
    const v = parseInt(n, 10);
    if (isNaN(v)) return;
    try {
      const guardado = parseInt(localStorage.getItem(LS_NUM), 10);
      if (isNaN(guardado) || v > guardado) localStorage.setItem(LS_NUM, String(v));
    } catch {}
  };

  // Texto predefinido de condiciones: el guardado desde la app o, si no hay, el de config.js
  const LS_COND = "cotizador.condicionesPredef.";
  const condPredef = (tipo) => {
    try { const v = localStorage.getItem(LS_COND + tipo); if (v !== null) return v; } catch {}
    return C.condicionesPorDefecto[tipo] ?? "";
  };

  const TIPOS = { reparacion: "Reparación / mantención", servicios: "Servicios / tarifas" };
  const nuevoItem = (tipo = q?.tipo) => ({ cant: tipo === "servicios" ? "" : "1", descripcion: "", unidad: "", precio: "", desc: "" });
  const nuevaCotizacion = (tipo = "reparacion") => normalizar({
    id: uid(),
    tipo,
    numero: siguienteNumero(),
    fecha: hoy(),
    condiciones: condPredef(tipo),
    secciones: C.seccionesPorDefecto[tipo].map((n) => ({ nombre: n, items: [nuevoItem(tipo)] })),
  });

  // Nombres de sección de la primera versión (formato Salfa) → nombres actuales
  function nombreSeccion(nombre, tipo) {
    const n = nombre.trim().toUpperCase();
    if (n === "SERV REPUESTOS") return "Repuestos";
    if (nombre.trim() === "SERVICIOS") return tipo === "servicios" ? "Servicios" : "Mano de obra";
    return nombre;
  }

  // Completa campos faltantes (también adapta cotizaciones de versiones anteriores)
  function normalizar(c) {
    c = c || {};
    const cl = c.cliente || {};
    const eq = c.equipo || {};
    const tipo = c.tipo === "servicios" ? "servicios" : "reparacion";
    return {
      id: c.id || uid(),
      tipo,
      estado: c.estado || "pendiente",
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
      secciones: (c.secciones && c.secciones.length ? c.secciones : [{ nombre: C.seccionesPorDefecto[tipo][0], items: [] }]).map((s) => ({
        nombre: nombreSeccion(s.nombre ?? "", tipo),
        items: (s.items || []).map((it) => ({
          cant: String(it.cant ?? ""),
          descripcion: it.descripcion ?? "",
          unidad: it.unidad ?? "",
          precio: it.precio === 0 || it.precio === "0" ? "" : String(it.precio ?? ""),
          desc: it.desc === 0 || it.desc === "0" ? "" : String(it.desc ?? ""),
        })),
      })),
      manoObra: (c.manoObra || []).map((m) => ({
        descripcion: m.descripcion ?? "",
        cant: String(m.cant ?? ""),
        unidad: m.unidad ?? "",
        precio: m.precio === 0 || m.precio === "0" ? "" : String(m.precio ?? ""),
      })),
      montoGlobal: c.montoGlobal ?? "",
      montoGlobalEtiqueta: c.montoGlobalEtiqueta ?? C.etiquetaMontoGlobal,
      // El texto provisorio de una versión anterior se reemplaza por el predefinido
      condiciones: c.condiciones == null || c.condiciones.startsWith("Los valores indicados son netos; el IVA se agrega al total.")
        ? condPredef(tipo) : c.condiciones,
      formaPago: c.formaPago ?? C.formaPagoPorDefecto,
      mostrarBanco: c.mostrarBanco ?? true,
      validez: c.validez ?? C.validezPorDefecto,
      actualizado: c.actualizado,
    };
  }

  let q;
  try { q = JSON.parse(localStorage.getItem(LS_CURRENT)); } catch { q = null; }
  q = q ? normalizar(q) : nuevaCotizacion();

  // ---------- cálculos ----------
  // En "servicios" la cantidad es opcional: sin cantidad numérica el ítem es solo una tarifa (no suma)
  function calcItem(it, tipo = q.tipo) {
    const conPrecio = String(it.precio).trim() !== "" && num(it.precio) > 0;
    const cantidad = parseFloat(String(it.cant ?? "").replace(",", "."));
    const conCant = !isNaN(cantidad);
    const suma = conPrecio && (tipo !== "servicios" || conCant);
    const total = suma ? Math.round((tipo === "servicios" ? cantidad : cantNum(it.cant)) * num(it.precio) * (1 - num(it.desc) / 100)) : 0;
    return { conPrecio, suma, total, conIva: Math.round(num(it.precio) * (1 + C.ivaPorcentaje / 100)) };
  }
  const calcSeccion = (s, tipo) => s.items.reduce((a, it) => a + calcItem(it, tipo).total, 0);
  // Mano de obra: cantidad (horas, días…) × valor; sin cantidad cuenta como 1
  const calcMO = (m) => (num(m.precio) > 0 ? Math.round(cantNum(m.cant) * num(m.precio)) : 0);
  const totalMO = (c = q) => (c.manoObra || []).reduce((a, m) => a + calcMO(m), 0);
  function calcTotales(c = q) {
    const items = c.secciones.reduce((a, s) => a + calcSeccion(s, c.tipo), 0);
    const mo = totalMO(c);
    const global = num(c.montoGlobal);
    const neto = items + mo + global;
    const iva = Math.round((neto * C.ivaPorcentaje) / 100);
    return { items, mo, global, neto, iva, total: neto + iva };
  }

  // ---------- editor: campos simples ----------
  function pintarCampos() {
    document.querySelectorAll("[data-f]").forEach((el) => {
      if (el.type === "checkbox") el.checked = !!get(q, el.dataset.f);
      else el.value = get(q, el.dataset.f) ?? "";
    });
    validarTelefono($('[data-f="cliente.telefono"]'));
  }
  // ---------- teléfono chileno: 9 dígitos (+56 opcional) ----------
  const telLocal = (v) => {
    const d = String(v ?? "").replace(/\D/g, "");
    return d.startsWith("56") && d.length > 9 ? d.slice(2) : d;
  };
  // Mientras se escribe: solo dígitos, espacios y "+", máximo 9 dígitos (11 si empieza con 56)
  function limitarTelefono(v) {
    v = v.replace(/[^\d+ ]/g, "");
    const max = v.replace(/\D/g, "").startsWith("56") ? 11 : 9;
    let n = 0;
    return v.replace(/\d/g, (d) => (++n <= max ? d : ""));
  }
  // Al salir del campo: formato +56 9 1234 5678
  function formatearTelefono(v) {
    const l = telLocal(v);
    return l.length === 9 ? `+56 ${l[0]} ${l.slice(1, 5)} ${l.slice(5)}` : v.trim();
  }
  function validarTelefono(el) {
    const ok = !el.value.trim() || telLocal(el.value).length === 9;
    el.classList.toggle("invalido", !ok);
    $("#avisoTelefono").hidden = ok;
  }
  document.addEventListener("focusout", (e) => {
    const el = e.target;
    if (el.dataset.f !== "cliente.telefono") return;
    el.value = formatearTelefono(el.value);
    set(q, el.dataset.f, el.value);
    validarTelefono(el);
    refrescar();
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el.dataset.f) return;
    if (el.dataset.f === "cliente.telefono") {
      el.value = limitarTelefono(el.value);
      if (!el.classList.contains("invalido")) $("#avisoTelefono").hidden = true;
      else validarTelefono(el);
    }
    set(q, el.dataset.f, el.type === "checkbox" ? el.checked : el.value);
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
          <thead><tr>${q.tipo === "servicios" ? `
            <th>Servicio</th><th style="width:19%">Unidad</th><th style="width:15%">Valor neto</th>
            <th style="width:10%" title="Opcional: hectáreas, metros, días… para calcular un total">Cant.</th>` : `
            <th style="width:11%">Cant.</th><th>Descripción</th>
            <th style="width:15%">Precio Un.</th><th style="width:9%">Desc.%</th>`}
            <th style="width:13%" class="r">Total</th><th style="width:7%"></th>
          </tr></thead>
          <tbody>
            ${s.items.map((it, ii) => `
              <tr data-si="${si}" data-ii="${ii}">${q.tipo === "servicios" ? `
                <td><input data-k="descripcion" list="catalogo" value="${esc(it.descripcion)}" placeholder="Ej: Desbrote químico" /></td>
                <td><input data-k="unidad" spellcheck="false" list="lstUnidades" value="${esc(it.unidad)}" placeholder="por hectárea" /></td>
                <td><input data-k="precio" type="number" step="any" min="0" value="${esc(it.precio)}" placeholder="—" /></td>
                <td><input data-k="cant" spellcheck="false" value="${esc(it.cant)}" placeholder="—" /></td>` : `
                <td><input data-k="cant" spellcheck="false" value="${esc(it.cant)}" /></td>
                <td><input data-k="descripcion" list="catalogo" value="${esc(it.descripcion)}" /></td>
                <td><input data-k="precio" type="number" step="any" min="0" value="${esc(it.precio)}" placeholder="—" /></td>
                <td><input data-k="desc" type="number" step="any" min="0" max="100" value="${esc(it.desc)}" placeholder="0" /></td>`}
                <td class="r line-total">${totalLinea(it)}</td>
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
    tr.querySelector(".line-total").textContent = totalLinea(it);
    refrescar();
  });
  // Texto de la columna Total del editor
  function totalLinea(it) {
    const c = calcItem(it);
    if (c.suma) return clp(c.total);
    if (c.conPrecio && q.tipo === "servicios") return "tarifa";
    return "—";
  }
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
    $(`tr[data-si="${si}"][data-ii="${ii + 1}"] input`)?.focus();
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

  // ---------- editor: mano de obra ----------
  const nuevaMO = () => ({ descripcion: "", cant: "", unidad: "por hora", precio: "" });
  function pintarMO() {
    $("#manoObra").innerHTML = q.manoObra.length ? `
      <thead><tr>
        <th>Trabajo</th><th style="width:10%" title="Horas, días o jornadas">Cant.</th>
        <th style="width:19%">Unidad</th><th style="width:15%">Valor neto</th>
        <th style="width:13%" class="r">Total</th><th style="width:7%"></th>
      </tr></thead>
      <tbody>${q.manoObra.map((m, i) => `
        <tr data-mi="${i}">
          <td><input data-k="descripcion" list="catalogoMO" value="${esc(m.descripcion)}" placeholder="Ej: Mecánico" /></td>
          <td><input data-k="cant" spellcheck="false" value="${esc(m.cant)}" placeholder="1" /></td>
          <td><input data-k="unidad" spellcheck="false" list="lstUnidades" value="${esc(m.unidad)}" placeholder="por hora" /></td>
          <td><input data-k="precio" type="number" step="any" min="0" value="${esc(m.precio)}" placeholder="—" /></td>
          <td class="r line-total">${calcMO(m) ? clp(calcMO(m)) : "—"}</td>
          <td class="nowrap">
            <button class="small" data-act="dupmo" title="Duplicar fila">⧉</button>
            <button class="small danger" data-act="delmo" title="Quitar fila">×</button>
          </td>
        </tr>`).join("")}
      </tbody>` : "";
  }
  const moEl = $("#manoObra");
  moEl.addEventListener("input", (e) => {
    const el = e.target, tr = el.closest("tr[data-mi]");
    if (!tr || !el.dataset.k) return;
    const m = q.manoObra[tr.dataset.mi];
    m[el.dataset.k] = el.value;
    if (el.dataset.k === "descripcion") {
      const ref = catalogoMO[m.descripcion.trim()];
      if (ref && !String(m.precio).trim()) {
        m.precio = ref.precio; tr.querySelector('[data-k="precio"]').value = ref.precio;
        if (ref.unidad) { m.unidad = ref.unidad; tr.querySelector('[data-k="unidad"]').value = ref.unidad; }
      }
    }
    tr.querySelector(".line-total").textContent = calcMO(m) ? clp(calcMO(m)) : "—";
    refrescar();
  });
  moEl.addEventListener("keydown", (e) => {
    const tr = e.target.closest("tr[data-mi]");
    if (e.key !== "Enter" || !tr) return;
    e.preventDefault();
    const i = +tr.dataset.mi;
    q.manoObra.splice(i + 1, 0, nuevaMO());
    pintarMO();
    refrescar();
    $(`tr[data-mi="${i + 1}"] input`)?.focus();
  });
  moEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const i = +b.closest("tr[data-mi]").dataset.mi;
    if (b.dataset.act === "dupmo") q.manoObra.splice(i + 1, 0, { ...q.manoObra[i] });
    if (b.dataset.act === "delmo") q.manoObra.splice(i, 1);
    pintarMO();
    refrescar();
  });
  $("#btnAddMO").onclick = () => {
    q.manoObra.push(nuevaMO());
    pintarMO();
    refrescar();
    $(`tr[data-mi="${q.manoObra.length - 1}"] input`)?.focus();
  };

  // ---------- clientes guardados ----------
  const LS_CLIENTES = "cotizador.clientes.v1";
  const claveCliente = (v) => String(v ?? "").trim().toLowerCase();
  const cargarClientes = () => {
    try { return JSON.parse(localStorage.getItem(LS_CLIENTES)) || []; } catch { return []; }
  };
  // Desplegable propio (un <select> no permite poner un botón × en cada opción)
  function pintarClientes() {
    const lista = cargarClientes().sort((a, b) => a.vinedo.localeCompare(b.vinedo, "es"));
    const actual = lista.find((c) => claveCliente(c.vinedo) === claveCliente(q.cliente.vinedo));
    $("#selCliente summary").textContent = actual ? actual.vinedo : "Seleccionar…";
    $("#selCliente ul").innerHTML = lista.length
      ? lista.map((c) => `<li>
          <button type="button" class="elegir" data-elegir="${esc(claveCliente(c.vinedo))}">${esc(c.vinedo)}</button>
          <button type="button" class="borrar" data-borrar="${esc(claveCliente(c.vinedo))}" title="Eliminar cliente guardado" aria-label="Eliminar ${esc(c.vinedo)}">×</button>
        </li>`).join("")
      : `<li class="vacio">Aún no hay clientes guardados</li>`;
  }
  $("#selCliente ul").onclick = (e) => {
    const { elegir, borrar } = e.target.dataset;
    const lista = cargarClientes();
    const c = lista.find((x) => claveCliente(x.vinedo) === (elegir || borrar));
    if (!c) return;
    if (elegir) {
      q.cliente = { ...c };
      pintarCampos();
      refrescar();
      $("#selCliente").open = false;
    } else {
      if (!confirm(`¿Eliminar a "${c.vinedo}" de los clientes guardados?`)) return;
      localStorage.setItem(LS_CLIENTES, JSON.stringify(lista.filter((x) => x !== c)));
      construirCatalogo();
      toast("Cliente eliminado");
    }
    pintarClientes();
  };
  document.addEventListener("click", (e) => {
    // composedPath: la fila pulsada puede haberse redibujado antes de llegar aquí
    if (!e.composedPath().includes($("#selCliente"))) $("#selCliente").open = false;
  });
  $("#btnGuardarCliente").onclick = () => {
    const vinedo = q.cliente.vinedo.trim();
    if (!vinedo) { toast("Escribe el Viñedo / Empresa para guardar el cliente"); return; }
    const lista = cargarClientes();
    const i = lista.findIndex((c) => claveCliente(c.vinedo) === claveCliente(vinedo));
    if (i >= 0 && !confirm(`"${lista[i].vinedo}" ya está guardado. ¿Actualizar sus datos?`)) return;
    const cliente = { ...q.cliente, vinedo };
    if (i >= 0) lista[i] = cliente; else lista.push(cliente);
    localStorage.setItem(LS_CLIENTES, JSON.stringify(lista));
    construirCatalogo();
    pintarClientes();
    toast(i >= 0 ? "Cliente actualizado" : "Cliente guardado");
  };

  // Vacía los campos del cliente en esta cotización (no borra clientes guardados)
  $("#btnLimpiarCliente").onclick = () => {
    for (const k in q.cliente) q.cliente[k] = "";
    pintarCampos();
    pintarClientes();
    refrescar();
  };

  // ---------- autocompletar desde cotizaciones guardadas ----------
  let catalogo = {}, clientes = {}, catalogoMO = {};
  function construirCatalogo() {
    catalogo = {}; clientes = {}; catalogoMO = {};
    const todas = cargarTodas().sort((a, b) => (a.actualizado || "").localeCompare(b.actualizado || ""));
    todas.forEach((c) => {
      if (c.cliente.vinedo) clientes[c.cliente.vinedo.trim().toLowerCase()] = c.cliente;
      c.manoObra.forEach((m) => {
        const k = m.descripcion.trim();
        if (k && num(m.precio) > 0) catalogoMO[k] = m;
      });
      c.secciones.forEach((s) => s.items.forEach((it) => {
        const k = it.descripcion.trim();
        if (k && (!catalogo[k] || calcItem(it).conPrecio)) catalogo[k] = it;
      }));
    });
    cargarClientes().forEach((c) => { clientes[claveCliente(c.vinedo)] = c; });
    $("#lstUnidades").innerHTML = C.unidades.map((u) => `<option value="${esc(u)}"></option>`).join("");
    $("#catalogo").innerHTML = Object.entries(catalogo)
      .map(([k, it]) => `<option value="${esc(k)}">${calcItem(it).conPrecio ? clp(num(it.precio)) : ""}</option>`).join("");
    $("#lstVinedos").innerHTML = Object.values(clientes).map((c) => `<option value="${esc(c.vinedo)}"></option>`).join("");
    $("#catalogoMO").innerHTML = Object.entries(catalogoMO)
      .map(([k, m]) => `<option value="${esc(k)}">${clp(num(m.precio))} ${esc(m.unidad)}</option>`).join("");
    $("#lstSecciones").innerHTML =C.seccionesSugeridas.map((s) => `<option value="${esc(s)}"></option>`).join("");
  }
  function autocompletarItem(it, tr) {
    const ref = catalogo[it.descripcion.trim()];
    if (!ref || String(it.precio).trim()) return;
    it.precio = ref.precio;
    tr.querySelector('[data-k="precio"]').value = ref.precio;
    const u = tr.querySelector('[data-k="unidad"]');
    if (u && !it.unidad && ref.unidad) { it.unidad = ref.unidad; u.value = ref.unidad; }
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
    const der = fila("Campo", q.campo) + fila("Equipo", equipo) + fila("N° serie", e.serie);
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
      servicios: q.tipo === "servicios",
      precio: todos.some((it) => calcItem(it).conPrecio),
      desc: q.tipo !== "servicios" && todos.some((it) => num(it.desc) > 0 && calcItem(it).conPrecio),
      cant: todos.some((it) => calcItem(it).suma),
    };
  }
  function cabeceraTabla(col) {
    if (col.servicios) return `<thead><tr>
      <th>Servicio</th>
      ${col.precio ? `<th class="r" style="width:14%">Valor neto</th><th style="width:17%">Unidad</th><th class="r" style="width:14%">Valor + IVA</th>` : ""}
      ${col.cant ? `<th class="c" style="width:9%">Cant.</th><th class="r" style="width:14%">Total neto</th>` : ""}
    </tr></thead>`;
    return `<thead><tr>
      <th class="c" style="width:12%">Cantidad</th><th>Descripción</th>
      ${col.precio ? `<th class="r" style="width:15%">Precio Un.</th>` : ""}
      ${col.desc ? `<th class="r" style="width:9%">Desc.</th>` : ""}
      ${col.precio ? `<th class="r" style="width:16%">Total</th>` : ""}
    </tr></thead>`;
  }
  function filasTabla(col) {
    const ncol = col.servicios
      ? 1 + (col.precio ? 3 : 0) + (col.cant ? 2 : 0)
      : 2 + (col.precio ? 2 : 0) + (col.desc ? 1 : 0);
    const filas = [];
    const conSubtotal = q.secciones.filter((s) => calcSeccion(s) > 0).length > 1;
    q.secciones.forEach((s) => {
      const items = s.items.filter((it) => it.descripcion.trim() || String(it.precio).trim());
      if (!items.length) return;
      if (s.nombre.trim()) filas.push({ tipo: "sec", html: `<tr class="sec"><td colspan="${ncol}">${esc(s.nombre)}</td></tr>` });
      items.forEach((it) => {
        const c = calcItem(it);
        if (col.servicios) {
          filas.push({ tipo: "item", html: `<tr>
            <td>${esc(it.descripcion)}</td>
            ${col.precio ? `<td class="r">${c.conPrecio ? clp(num(it.precio)) : ""}</td><td>${esc(it.unidad)}</td>
              <td class="r">${c.conPrecio ? clp(c.conIva) : ""}</td>` : ""}
            ${col.cant ? `<td class="c">${c.suma ? esc(it.cant) : ""}</td><td class="r">${c.suma ? clp(c.total) : ""}</td>` : ""}
          </tr>` });
          return;
        }
        filas.push({ tipo: "item", html: `<tr>
          <td class="c">${esc(it.cant || "")}</td><td>${esc(it.descripcion)}</td>
          ${col.precio ? `<td class="r">${c.conPrecio ? clp(num(it.precio)) : ""}</td>` : ""}
          ${col.desc ? `<td class="r">${c.conPrecio && num(it.desc) ? num(it.desc) + "%" : ""}</td>` : ""}
          ${col.precio ? `<td class="r">${c.conPrecio ? clp(c.total) : ""}</td>` : ""}
        </tr>` });
      });
      const sub = calcSeccion(s);
      if ((col.servicios ? col.cant : col.precio) && sub && conSubtotal)
        filas.push({ tipo: "sub", html: `<tr class="sub"><td colspan="${ncol - 1}">Subtotal ${esc(s.nombre)}</td><td class="r">${clp(sub)}</td></tr>` });
    });
    filas.forEach((f) => (f.tabla = "det"));
    return filas;
  }
  // Tabla aparte de mano de obra
  const cabeceraMO = `<thead><tr>
      <th>Mano de obra</th><th class="c" style="width:10%">Cant.</th><th style="width:17%">Unidad</th>
      <th class="r" style="width:15%">Valor Un.</th><th class="r" style="width:16%">Total</th>
    </tr></thead>`;
  function filasMO() {
    const lista = q.manoObra.filter((m) => m.descripcion.trim() || String(m.precio).trim());
    const filas = lista.map((m) => ({ tabla: "mo", tipo: "item", html: `<tr>
      <td>${esc(m.descripcion)}</td><td class="c">${esc(m.cant)}</td><td>${esc(m.unidad)}</td>
      <td class="r">${num(m.precio) > 0 ? clp(num(m.precio)) : ""}</td><td class="r">${calcMO(m) ? clp(calcMO(m)) : ""}</td>
    </tr>` }));
    const sub = totalMO();
    if (filas.length > 1 && sub)
      filas.push({ tabla: "mo", tipo: "sub", html: `<tr class="sub"><td colspan="4">Subtotal mano de obra</td><td class="r">${clp(sub)}</td></tr>` });
    return filas;
  }
  function cierre(t) {
    const filas = [];
    const servicios = q.tipo === "servicios";
    const partes = [
      t.items && [servicios ? "Servicios" : "Repuestos y materiales", clp(t.items)],
      t.mo && ["Mano de obra", clp(t.mo)],
      t.global && [q.montoGlobalEtiqueta || "Monto global", clp(t.global)],
    ].filter(Boolean);
    if (partes.length > 1) {
      filas.push(...partes, ["Total neto", clp(t.neto), "b"]);
    } else {
      filas.push([(t.global ? q.montoGlobalEtiqueta : t.mo ? "Mano de obra" : "Total") + " neto", clp(t.neto), "b"]);
    }
    filas.push([`IVA (${C.ivaPorcentaje}%)`, clp(t.iva)], ["Total neto + IVA", clp(t.total), "total"]);
    const totales = t.neto
      ? `<table class="tot">${filas.map(([l, v, cls]) => `<tr class="${cls || ""}"><td>${esc(l)}</td><td>${v}</td></tr>`).join("")}</table>`
      : "";
    const hayTarifas = servicios && q.secciones.some((s) => s.items.some((it) => calcItem(it).conPrecio && !calcItem(it).suma));
    const extras = [
      hayTarifas && `Los valores son netos por la unidad indicada; la columna "Valor + IVA" incluye el IVA (${C.ivaPorcentaje}%).`,
      q.formaPago && `<b>Forma de pago:</b> ${esc(q.formaPago)}`,
      q.validez && `<b>Validez de la cotización:</b> ${esc(q.validez)}`,
    ].filter(Boolean).join("<br/>");
    return `
      <div class="cierre">
        ${totales}
        ${q.mostrarBanco ? bloqueBanco() : ""}
        ${extras ? `<p class="extras">${extras}</p>` : ""}
        ${q.condiciones.trim() ? `<div class="condiciones"><div class="caja-tit">Condiciones</div><div class="cond-txt">${esc(q.condiciones).replace(/\n/g, "<br/>")}</div></div>` : ""}
      </div>`;
  }
  function bloqueBanco() {
    const b = C.banco;
    if (!b || !b.numero) return "";
    const fila = (l, v) => (v ? `<tr><th>${l}</th><td>${esc(v)}</td></tr>` : "");
    return `
      <div class="caja banco">
        <div class="caja-tit">Datos para transferencia</div>
        <table class="kv">
          ${fila("Titular", b.titular)}${fila("RUT", b.rut)}${fila("Banco", b.banco)}
          ${fila("Tipo de cuenta", b.tipoCuenta)}${fila("N° de cuenta", b.numero)}${fila("Correo", b.correo)}
        </table>
      </div>`;
  }
  function pagina(primera, filas, col, pag, conCierre, t) {
    // Agrupa filas seguidas de la misma tabla (detalle / mano de obra), cada una con su encabezado
    const grupos = [];
    filas.forEach((f) => {
      const g = grupos[grupos.length - 1];
      if (g && g.tabla === f.tabla) g.filas.push(f); else grupos.push({ tabla: f.tabla, filas: [f] });
    });
    const tabla = grupos.map((g) =>
      `<table class="detalle">${g.tabla === "mo" ? cabeceraMO : cabeceraTabla(col)}<tbody>${g.filas.map((f) => f.html).join("")}</tbody></table>`).join("");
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
    const filas = [...filasTabla(col), ...filasMO()];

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

    pintarEstadoCond();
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
    pintarClientes();
    pintarTipo();
    pintarSecciones();
    pintarMO();
    render();
    guardarBorrador();
  }

  // ---------- tipo de cotización ----------
  function pintarTipo() {
    document.querySelectorAll("#tipoSel button").forEach((b) => b.classList.toggle("activo", b.dataset.tipo === q.tipo));
    const secciones = 'Las <b>secciones</b> son solo títulos para agrupar los ítems en el PDF ' +
      (q.tipo === "servicios" ? '(ej: "Servicios", "Arriendo de equipos")' : '(ej: "Repuestos", "Mano de obra", "Fabricación")') +
      '. Puedes renombrarlas, agregar otras o borrarlas; no cambian los cálculos.<br/>';
    $("#hintItems").innerHTML = secciones + (q.tipo === "servicios"
      ? 'Indica el <b>valor neto</b> y la <b>unidad</b> (por hectárea, por metro lineal, por día…). La <b>cantidad</b> es opcional: si la pones (ej: 12 hectáreas) se calcula el total; si no, el servicio queda como tarifa.'
      : 'Cantidad acepta texto (ej: <code>NA</code>, <code>5mts</code>). El precio es opcional: si cobras un monto global, déjalo vacío y usa el campo de abajo.');
  }
  $("#tipoSel").onclick = (e) => {
    const b = e.target.closest("button[data-tipo]");
    if (!b || b.dataset.tipo === q.tipo) return;
    const anterior = q.tipo, nuevo = b.dataset.tipo;
    q.tipo = nuevo;
    // Ajusta lo que todavía está con los valores por defecto del tipo anterior
    if (!q.condiciones.trim() || q.condiciones === condPredef(anterior)) q.condiciones = condPredef(nuevo);
    q.secciones.forEach((s, i) => {
      if (s.nombre === C.seccionesPorDefecto[anterior][i]) s.nombre = C.seccionesPorDefecto[nuevo][i] ?? s.nombre;
      s.items.forEach((it) => {
        const vacio = !it.descripcion.trim() && !String(it.precio).trim();
        if (vacio) it.cant = nuevo === "servicios" ? "" : "1";
      });
    });
    pintarCampos();
    pintarTipo();
    pintarSecciones();
    refrescar();
  };

  // ---------- condiciones predefinidas ----------
  function pintarEstadoCond() {
    const igual = q.condiciones === condPredef(q.tipo);
    $("#condEstado").textContent = igual ? "Usando el texto predefinido" : "Modificado solo para esta cotización";
    $("#btnCondRestaurar").disabled = igual;
    $("#btnCondPredef").disabled = igual;
  }
  $("#btnCondRestaurar").onclick = () => {
    q.condiciones = condPredef(q.tipo);
    pintarCampos();
    refrescar();
  };
  $("#btnCondPredef").onclick = () => {
    const nombre = TIPOS[q.tipo];
    if (!confirm(`¿Usar este texto como predefinido para las próximas cotizaciones de "${nombre}"?`)) return;
    try { localStorage.setItem(LS_COND + q.tipo, q.condiciones); } catch {}
    toast(`Texto predefinido actualizado (${nombre})`);
    pintarEstadoCond();
  };

  // ---------- datos bancarios (guardados en este dispositivo) ----------
  // Prioridad: lo escrito en la app > js/config.local.js
  const LS_BANCO = "cotizador.banco.v1";
  try { const b = JSON.parse(localStorage.getItem(LS_BANCO)); if (b) C.banco = b; } catch {}
  document.querySelectorAll("[data-b]").forEach((inp) => {
    inp.value = (C.banco && C.banco[inp.dataset.b]) || "";
    inp.addEventListener("input", () => {
      C.banco = { ...(C.banco || {}), [inp.dataset.b]: inp.value.trim() };
      try { localStorage.setItem(LS_BANCO, JSON.stringify(C.banco)); } catch {}
      refrescar();
    });
  });
  if (!C.banco || !C.banco.numero) $("#bancoEdit").open = true;

  // ---------- acciones de barra ----------
  $("#btnNueva").onclick = () => {
    if (!confirm("¿Crear una cotización nueva? Los cambios no guardados de la actual se perderán.")) return;
    cargar(nuevaCotizacion(q.tipo));
    toast(`Nueva cotización N° ${q.numero} (${TIPOS[q.tipo]})`);
  };
  function duplicar(origen) {
    const copia = JSON.parse(JSON.stringify(origen));
    Object.assign(copia, { id: uid(), numero: siguienteNumero(), fecha: hoy(), estado: "pendiente", actualizado: undefined });
    cargar(copia);
    toast(`Copia creada como N° ${copia.numero} (aún no guardada)`);
  }
  $("#btnDuplicar").onclick = () => duplicar(q);
  function guardar() {
    const todas = cargarTodas();
    const i = todas.findIndex((c) => c.id === q.id);
    const repetido = todas.some((c) => c.id !== q.id && String(c.numero) === String(q.numero));
    if (repetido && i < 0) {
      // Cotización nueva cuyo número ya se usó: toma el siguiente disponible
      const anterior = q.numero;
      q.numero = siguienteNumero();
      pintarCampos();
      toast(`El N° ${anterior} ya existía; se guardó como N° ${q.numero}`);
    } else if (repetido && !confirm(`Ya existe otra cotización con el N° ${q.numero}. ¿Guardar igual?`)) {
      return;
    } else {
      toast(`Cotización N° ${q.numero} guardada`);
    }
    q.actualizado = new Date().toISOString();
    if (i >= 0) todas[i] = q; else todas.push(q);
    guardarTodas(todas);
    registrarNumero(q.numero);
    construirCatalogo();
    render();
  }
  $("#btnGuardar").onclick = guardar;
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); guardar(); }
  });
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

  // ---------- historial ----------
  const ESTADOS = { pendiente: "Pendiente", aceptada: "Aceptada", rechazada: "Rechazada" };
  const dlg = $("#dlgLista");
  function pintarLista() {
    const filtro = $("#buscar").value.toLowerCase();
    const fTipo = $("#fTipo").value, fEstado = $("#fEstado").value, fAnio = $("#fAnio").value;
    const todas = cargarTodas();

    // Opciones de año según lo guardado
    const anios = [...new Set(todas.map((c) => c.fecha.slice(0, 4)))].sort().reverse();
    $("#fAnio").innerHTML = `<option value="">Todos los años</option>` +
      anios.map((a) => `<option ${a === fAnio ? "selected" : ""}>${a}</option>`).join("");

    const lista = todas
      .filter((c) => [c.numero, c.cliente.vinedo, c.cliente.representante, c.tipoTrabajo, c.campo].join(" ").toLowerCase().includes(filtro))
      .filter((c) => !fTipo || c.tipo === fTipo)
      .filter((c) => !fEstado || c.estado === fEstado)
      .filter((c) => !fAnio || c.fecha.startsWith(fAnio))
      .sort((a, b) => (parseInt(b.numero, 10) || 0) - (parseInt(a.numero, 10) || 0) || b.fecha.localeCompare(a.fecha));

    const suma = (arr) => arr.reduce((a, c) => a + calcTotales(c).total, 0);
    const aceptadas = lista.filter((c) => c.estado === "aceptada");
    $("#resumenHist").innerHTML = `
      <div><span>Cotizaciones</span><b>${lista.length}</b></div>
      <div><span>Total cotizado</span><b>${clp(suma(lista))}</b></div>
      <div><span>Aceptadas</span><b>${aceptadas.length} · ${clp(suma(aceptadas))}</b></div>
      <div><span>Pendientes</span><b>${lista.filter((c) => c.estado === "pendiente").length}</b></div>`;

    $("#listaBody").innerHTML = lista.length
      ? lista.map((c) => {
          const t = calcTotales(c);
          return `<tr class="${c.id === q.id ? "actual" : ""}">
            <td><b>${esc(c.numero)}</b></td>
            <td class="nowrap">${esc(fechaCorta(c.fecha))}</td>
            <td><span class="chip ${c.tipo}">${c.tipo === "servicios" ? "Servicios" : "Reparación"}</span></td>
            <td>${esc(c.cliente.vinedo)}</td>
            <td>${esc(c.tipoTrabajo)}${c.campo ? ` <span class="muted">· ${esc(c.campo)}</span>` : ""}</td>
            <td class="r">${t.total ? clp(t.total) : `<span class="muted">tarifas</span>`}</td>
            <td><select data-estado="${esc(c.id)}" class="estado ${c.estado}">
              ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${k === c.estado ? "selected" : ""}>${v}</option>`).join("")}
            </select></td>
            <td class="r nowrap">
              <button class="small" data-open="${esc(c.id)}">Abrir</button>
              <button class="small" data-dup="${esc(c.id)}" title="Crear una copia con número nuevo">Duplicar</button>
              <button class="small danger" data-del="${esc(c.id)}" title="Borrar">×</button>
            </td></tr>`;
        }).join("")
      : `<tr><td colspan="8" class="vacio">${todas.length ? "Ninguna cotización coincide con los filtros." : "Aún no hay cotizaciones guardadas."}</td></tr>`;
  }
  $("#btnLista").onclick = () => { $("#buscar").value = ""; pintarLista(); dlg.showModal(); $("#buscar").focus(); };
  $("#btnCerrarLista").onclick = () => dlg.close();
  ["#buscar", "#fTipo", "#fEstado", "#fAnio"].forEach((s) => ($(s).oninput = pintarLista));
  $("#listaBody").onchange = (e) => {
    const id = e.target.dataset.estado;
    if (!id) return;
    const todas = cargarTodas();
    const c = todas.find((x) => x.id === id);
    c.estado = e.target.value;
    guardarTodas(todas);
    if (q.id === id) { q.estado = c.estado; guardarBorrador(); }
    pintarLista();
  };
  $("#listaBody").onclick = (e) => {
    const { open, dup, del } = e.target.dataset;
    const buscar = (id) => cargarTodas().find((c) => c.id === id);
    if (open) { cargar(buscar(open)); dlg.close(); }
    if (dup) { duplicar(buscar(dup)); dlg.close(); }
    if (del && confirm("¿Borrar esta cotización? No se puede deshacer.")) {
      guardarTodas(cargarTodas().filter((c) => c.id !== del));
      construirCatalogo();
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

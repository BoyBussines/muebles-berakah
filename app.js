const tieneInvGuardado = localStorage.getItem(CLAVE_INV) !== null;
let muebles = tieneInvGuardado
  ? JSON.parse(localStorage.getItem(CLAVE_INV))
  : structuredClone(inventarioInicial);
let facturas = JSON.parse(localStorage.getItem(CLAVE_FAC)) || [];
let clientes = JSON.parse(localStorage.getItem(CLAVE_CLI)) || {};
let registrosOperarioInv = JSON.parse(localStorage.getItem(CLAVE_OP_INGRESOS)) || [];

let catActual = "Todos";
let cotizacion = [];
let accesoSitioConcedido = false;
let perfilSeleccionadoLogin = null;
let operarioAutenticado = false;
let adminAutenticado = false;
let subvistaOperadorActual = "ventas";
let subvistaAdminActual = "resumen";

const DESCUENTOS_PERMITIDOS = [0, 10000, 20000, 30000, 40000, 50000];

const formatoCOP = (n) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

/* --- FIREBASE CLOUD FIRESTORE --- */
let dbFirestore = null;
let firestoreActivo = false;

function inicializarFirestore() {
  try {
    if (
      typeof firebase === "undefined" ||
      typeof firebaseConfig === "undefined" ||
      !firebaseConfig.apiKey ||
      !firebaseConfig.projectId
    ) {
      return;
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    dbFirestore = firebase.firestore();
    firestoreActivo = true;
    escucharColeccionesFirestore();
  } catch (err) {
    console.warn("Firestore no disponible, usando caché local:", err);
    firestoreActivo = false;
  }
}

function refrescarTodasLasVistas() {
  actualizarContadorFacturasTop();
  renderCatalogo();
  renderCotizacion();
  renderInventarioOperador();
  renderFacturasOperador();
  if (adminAutenticado) {
    renderResumenAdmin();
    renderInventarioAdmin();
    renderFacturasAdmin();
  }
}

function escucharColeccionesFirestore() {
  if (!firestoreActivo || !dbFirestore) return;

  // 1. Inventario
  dbFirestore.collection("inventario").onSnapshot(
    (snap) => {
      if (!snap.empty) {
        muebles = snap.docs
          .map((d) => ({ ...d.data(), id: Number(d.data().id ?? d.id) }))
          .sort((a, b) => a.id - b.id);
        localStorage.setItem(CLAVE_INV, JSON.stringify(muebles));
        refrescarTodasLasVistas();
      } else if (!tieneInvGuardado) {
        muebles = structuredClone(inventarioInicial);
        localStorage.setItem(CLAVE_INV, JSON.stringify(muebles));
        muebles.forEach((m) => guardarMuebleFirestore(m));
        refrescarTodasLasVistas();
      }
    },
    (err) => console.error("Error escuchando inventario:", err)
  );

  // 2. Facturas
  dbFirestore.collection("facturas").onSnapshot(
    (snap) => {
      const lista = snap.docs.map((d) => d.data());
      lista.sort((a, b) => String(b.numero || "").localeCompare(String(a.numero || "")));
      facturas = lista;
      localStorage.setItem(CLAVE_FAC, JSON.stringify(facturas));
      refrescarTodasLasVistas();
    },
    (err) => console.error("Error escuchando facturas:", err)
  );

  // 3. Clientes
  dbFirestore.collection("clientes").onSnapshot(
    (snap) => {
      const mapa = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        const ced = String(data.cedula || d.id);
        mapa[ced] = { nombre: data.nombre || "", telefono: data.telefono || "" };
      });
      clientes = mapa;
      localStorage.setItem(CLAVE_CLI, JSON.stringify(clientes));
      refrescarTodasLasVistas();
    },
    (err) => console.error("Error escuchando clientes:", err)
  );

  // 4. Auditoría / Cambios del operario en inventario
  dbFirestore.collection("auditoria_operario").onSnapshot(
    (snap) => {
      const regs = snap.docs.map((d) => ({ ...d.data(), _ts: d.data().timestamp || 0 }));
      regs.sort((a, b) => b._ts - a._ts);
      registrosOperarioInv = regs.map(({ _ts, ...rest }) => rest);
      localStorage.setItem(CLAVE_OP_INGRESOS, JSON.stringify(registrosOperarioInv));
      if (adminAutenticado) renderResumenAdmin();
    },
    (err) => console.error("Error escuchando auditoría:", err)
  );
}

function guardarMuebleFirestore(mueble) {
  if (!firestoreActivo || !dbFirestore || !mueble) return;
  dbFirestore
    .collection("inventario")
    .doc(String(mueble.id))
    .set(mueble)
    .catch((err) => console.error("Error guardando mueble en Firestore:", err));
}

function borrarMuebleFirestore(id) {
  if (!firestoreActivo || !dbFirestore) return;
  dbFirestore
    .collection("inventario")
    .doc(String(id))
    .delete()
    .catch((err) => console.error("Error borrando mueble en Firestore:", err));
}

function guardarFacturaFirestore(factura) {
  if (!firestoreActivo || !dbFirestore || !factura) return;
  dbFirestore
    .collection("facturas")
    .doc(String(factura.numero))
    .set(factura)
    .catch((err) => console.error("Error guardando factura en Firestore:", err));
}

function borrarFacturaFirestore(numeroFactura) {
  if (!firestoreActivo || !dbFirestore || !numeroFactura) return;
  dbFirestore
    .collection("facturas")
    .doc(String(numeroFactura))
    .delete()
    .catch((err) => console.error("Error borrando factura en Firestore:", err));
}

function guardarClienteFirestore(cedula, info) {
  if (!firestoreActivo || !dbFirestore || !cedula) return;
  const obj = typeof info === "string" ? { nombre: info, telefono: "" } : info;
  dbFirestore
    .collection("clientes")
    .doc(String(cedula))
    .set({
      cedula: String(cedula),
      nombre: obj.nombre || "",
      telefono: obj.telefono || ""
    })
    .catch((err) => console.error("Error guardando cliente en Firestore:", err));
}

function guardarAuditoriaFirestore(registro) {
  if (!firestoreActivo || !dbFirestore || !registro) return;
  dbFirestore
    .collection("auditoria_operario")
    .add({
      ...registro,
      timestamp: Date.now()
    })
    .catch((err) => console.error("Error guardando auditoría en Firestore:", err));
}

async function borrarAuditoriaFirestore() {
  if (!firestoreActivo || !dbFirestore) return;
  try {
    const snap = await dbFirestore.collection("auditoria_operario").get();
    if (snap.empty) return;
    const batch = dbFirestore.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  } catch (err) {
    console.error("Error borrando auditoría en Firestore:", err);
  }
}

function aplicarStockManualDeCodigo() {
  muebles = structuredClone(inventarioInicial);
  cotizacion = [];
  guardarDatos();
  muebles.forEach((m) => guardarMuebleFirestore(m));
  refrescarTodasLasVistas();
}

/* --- ACCESO AL SITIO Y PERFILES --- */
function validarAccesoSitio() {
  const input = document.getElementById("clave-sitio-input");
  const msg = document.getElementById("msg-clave-sitio");
  const clave = input.value.trim();

  if (clave === CLAVE_ACCESO_SITIO) {
    accesoSitioConcedido = true;
    input.value = "";
    msg.textContent = "";
    document.getElementById("paso-clave-sitio").classList.add("hidden");
    document.getElementById("paso-seleccion-perfil").classList.remove("hidden");
  } else {
    msg.textContent = "Contraseña del sitio incorrecta.";
  }
}

function seleccionarPerfil(perfil) {
  if (!accesoSitioConcedido) return;
  perfilSeleccionadoLogin = perfil;

  document.getElementById("card-perfil-operario").classList.toggle("selected", perfil === "operario");
  document.getElementById("card-perfil-admin").classList.toggle("selected", perfil === "admin");

  const formPanel = document.getElementById("form-clave-perfil");
  const titulo = document.getElementById("titulo-clave-perfil");
  const desc = document.getElementById("desc-clave-perfil");
  const input = document.getElementById("clave-perfil-input");
  const msg = document.getElementById("msg-clave-perfil");

  formPanel.classList.remove("hidden");
  input.value = "";
  msg.textContent = "";

  if (perfil === "admin") {
    titulo.textContent = "Contraseña de Administrador";
    desc.textContent = "Ingresa la contraseña del perfil Administrador para entrar.";
    input.placeholder = "Contraseña de Administrador";
  } else {
    titulo.textContent = "Contraseña de Operario";
    desc.textContent = "Ingresa la contraseña del perfil Operario para entrar.";
    input.placeholder = "Contraseña de Operario";
  }

  input.focus();
}

function mostrarAplicacionConRol(rol) {
  document.getElementById("pantalla-acceso-sitio").classList.add("hidden");
  document.getElementById("aplicacion-principal").classList.remove("hidden");

  const btnOp = document.getElementById("btn-nav-operador");
  const btnAd = document.getElementById("btn-nav-admin");
  const indicador = document.getElementById("indicador-rol");

  document.querySelectorAll("main > section").forEach((sec) => sec.classList.add("hidden"));
  btnOp.classList.remove("active");
  btnAd.classList.remove("active");

  if (rol === "admin") {
    adminAutenticado = true;
    btnAd.classList.add("active");
    document.getElementById("vista-admin").classList.remove("hidden");
    document.getElementById("bloqueo-admin").classList.add("hidden");
    indicador.textContent = "Rol: Administrador";
    abrirSubvistaAdmin(subvistaAdminActual);
  } else {
    operarioAutenticado = true;
    btnOp.classList.add("active");
    indicador.textContent = "Rol: Operador";
    abrirSubvistaOperador(subvistaOperadorActual);
  }
}

function ingresarConPerfil() {
  if (!accesoSitioConcedido || !perfilSeleccionadoLogin) return;

  const input = document.getElementById("clave-perfil-input");
  const msg = document.getElementById("msg-clave-perfil");
  const clave = input.value.trim();

  if (perfilSeleccionadoLogin === "operario") {
    if (clave === CLAVE_OPERARIO) {
      input.value = "";
      msg.textContent = "";
      mostrarAplicacionConRol("operario");
    } else {
      msg.textContent = "Contraseña de Operario incorrecta.";
    }
  } else if (perfilSeleccionadoLogin === "admin") {
    if (clave === PIN_ADMIN) {
      input.value = "";
      msg.textContent = "";
      mostrarAplicacionConRol("admin");
    } else {
      msg.textContent = "Contraseña de Administrador incorrecta.";
    }
  }
}

function cerrarSesionGeneral() {
  accesoSitioConcedido = false;
  perfilSeleccionadoLogin = null;
  operarioAutenticado = false;
  adminAutenticado = false;

  document.getElementById("aplicacion-principal").classList.add("hidden");
  document.getElementById("pantalla-acceso-sitio").classList.remove("hidden");
  document.getElementById("paso-seleccion-perfil").classList.add("hidden");
  document.getElementById("form-clave-perfil").classList.add("hidden");
  document.getElementById("paso-clave-sitio").classList.remove("hidden");
  document.getElementById("clave-sitio-input").value = "";
  document.getElementById("clave-perfil-input").value = "";
  document.getElementById("msg-clave-sitio").textContent = "";
  document.getElementById("msg-clave-perfil").textContent = "";
  document.getElementById("card-perfil-operario").classList.remove("selected");
  document.getElementById("card-perfil-admin").classList.remove("selected");
}

function guardarDatos() {
  localStorage.setItem(CLAVE_INV, JSON.stringify(muebles));
  localStorage.setItem(CLAVE_FAC, JSON.stringify(facturas));
  localStorage.setItem(CLAVE_CLI, JSON.stringify(clientes));
  localStorage.setItem(CLAVE_OP_INGRESOS, JSON.stringify(registrosOperarioInv));
}

function actualizarContadorFacturasTop() {
  document.getElementById("contador-facturas-top").textContent = `Facturas hechas: ${facturas.length}`;
}

function obtenerDescuentoSeleccionado() {
  const val = Number(document.getElementById("descuento-venta")?.value || 0);
  return DESCUENTOS_PERMITIDOS.includes(val) ? val : 0;
}

function calcularTotalesVenta() {
  const subtotal = cotizacion.reduce((acc, i) => acc + i.precioUnitario * i.cant, 0);
  const descuentoSolicitado = subtotal > 0 ? obtenerDescuentoSeleccionado() : 0;
  const descuento = Math.min(descuentoSolicitado, subtotal);
  const total = Math.max(subtotal - descuento, 0);
  const pagado = Number(document.getElementById("dinero-pagado")?.value) || 0;
  const devuelta = Math.max(pagado - total, 0);

  document.getElementById("subtotal-cotizacion").textContent = formatoCOP(subtotal);
  document.getElementById("descuento-cotizacion").textContent = descuento > 0 ? `-${formatoCOP(descuento)}` : "$0";
  document.getElementById("total-cotizacion").textContent = formatoCOP(total);
  document.getElementById("texto-devuelta").textContent = `Devuelta: ${formatoCOP(devuelta)}`;

  return { subtotal, descuento, total, pagado, devuelta };
}

/* --- IMPRESIÓN, PDF Y WHATSAPP --- */
function imprimirFactura(numeroFactura) {
  const f = facturas.find((fac) => fac.numero === numeroFactura);
  const contImpresion = document.getElementById("contenedor-impresion-factura");
  if (!f || !contImpresion) return;

  contImpresion.innerHTML = renderizarDocumentoFactura(f, false);
  const tarjeta = contImpresion.querySelector(".factura-card");
  if (tarjeta) tarjeta.classList.add("factura-imprimiendo");

  contImpresion.classList.remove("hidden");
  document.body.classList.add("imprimiendo-factura");

  const limpiarImpresion = () => {
    document.body.classList.remove("imprimiendo-factura");
    contImpresion.classList.add("hidden");
    contImpresion.innerHTML = "";
    window.removeEventListener("afterprint", limpiarImpresion);
  };

  window.addEventListener("afterprint", limpiarImpresion);
  window.print();
}

function normalizarTelefonoWhatsApp(telefono) {
  let soloDigitos = String(telefono || "").replace(/\D/g, "");
  if (!soloDigitos) return "";
  if (soloDigitos.startsWith("00")) soloDigitos = soloDigitos.slice(2);
  if (soloDigitos.length === 10) return `57${soloDigitos}`;
  return soloDigitos;
}

function descargarFacturaPDF(numeroFactura) {
  const f = facturas.find((fac) => fac.numero === numeroFactura);
  if (!f) return;

  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert("No se pudo cargar el generador de PDF. Verifica tu conexión a internet.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: [226, 440] });
  const subtotalFactura = typeof f.subtotal === "number" ? f.subtotal : f.total + (f.descuento || 0);
  const descuentoFactura = f.descuento || 0;
  const xIzq = 12;
  const xDer = 214;

  let y = 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(21, 101, 192);
  doc.text("Muebles Berakah", 113, y, { align: "center" });

  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(90, 105, 120);
  doc.text("Lugar de Bendición para tu hogar", 113, y, { align: "center" });
  y += 10;
  doc.text("Comprobante de Venta", 113, y, { align: "center" });

  y += 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(27, 42, 56);
  doc.text(`Factura: ${f.numero}`, xIzq, y);
  y += 11;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Fecha: ${f.fecha}`, xIzq, y);

  y += 13;
  doc.text(`Cliente: ${String(f.cliente).slice(0, 28)}`, xIzq, y);
  y += 10;
  doc.text(`CC: ${f.cedula} | Tel: ${f.telefono || "N/A"}`, xIzq, y);
  y += 10;
  doc.text(`Pago: ${f.metodo}`, xIzq, y);

  y += 12;
  doc.setDrawColor(185, 212, 238);
  doc.line(xIzq, y, xDer, y);
  y += 11;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("Cant. / Mueble", xIzq, y);
  doc.text("Subtotal", xDer, y, { align: "right" });
  y += 10;

  doc.setFont("helvetica", "normal");
  f.items.forEach((it) => {
    const descItem = `${it.cant}x ${it.nombre}`;
    doc.text(descItem.slice(0, 28), xIzq, y);
    doc.text(formatoCOP(it.subtotal), xDer, y, { align: "right" });
    y += 11;
  });

  y += 4;
  doc.line(xIzq, y, xDer, y);
  y += 12;

  doc.setFontSize(8);
  doc.text("Subtotal:", xIzq, y);
  doc.text(formatoCOP(subtotalFactura), xDer, y, { align: "right" });
  y += 11;

  doc.text("Descuento:", xIzq, y);
  doc.text(descuentoFactura > 0 ? `-${formatoCOP(descuentoFactura)}` : formatoCOP(0), xDer, y, { align: "right" });
  y += 11;

  doc.text("Pagado:", xIzq, y);
  doc.text(formatoCOP(f.dineroPagado), xDer, y, { align: "right" });
  y += 11;

  doc.text("Devuelta:", xIzq, y);
  doc.text(formatoCOP(f.devuelta), xDer, y, { align: "right" });

  y += 14;
  doc.line(xIzq, y - 4, xDer, y - 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(21, 101, 192);
  doc.text("TOTAL:", xIzq, y);
  doc.text(formatoCOP(f.total), xDer, y, { align: "right" });

  doc.save(`${f.numero}.pdf`);
}

function enviarFacturaWhatsApp(numeroFactura) {
  const f = facturas.find((fac) => fac.numero === numeroFactura);
  if (!f) return;

  descargarFacturaPDF(numeroFactura);

  const resumenItems = f.items
    .map((it) => `- ${it.cant}x ${it.nombre} (${formatoCOP(it.subtotal)})`)
    .join("\n");

  const mensaje = [
    `*Muebles Berakah* - Lugar de Bendición para tu hogar`,
    `Comprobante *${f.numero}* (${f.fecha})`,
    `Cliente: ${f.cliente} (CC ${f.cedula})`,
    `Medio de pago: ${f.metodo}`,
    ``,
    `Detalle:`,
    resumenItems,
    ``,
    `*Total: ${formatoCOP(f.total)}*`,
    `Te adjunto el archivo *${f.numero}.pdf*.`
  ].join("\n");

  const telWA = normalizarTelefonoWhatsApp(f.telefono);
  const url = telWA
    ? `https://web.whatsapp.com/send?phone=${telWA}&text=${encodeURIComponent(mensaje)}`
    : `https://web.whatsapp.com/send?text=${encodeURIComponent(mensaje)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

function eliminarFacturaAdmin(numeroFactura) {
  if (!adminAutenticado || !numeroFactura) return;
  facturas = facturas.filter((fac) => fac.numero !== numeroFactura);
  guardarDatos();
  borrarFacturaFirestore(numeroFactura);
  refrescarTodasLasVistas();
}

function renderizarDocumentoFactura(f, permitirEliminarAdmin = false) {
  const filasItems = f.items
    .map(
      (it) => `
      <tr>
        <td><strong>${it.cant}</strong></td>
        <td>
          <strong>${it.nombre}</strong>
          <div class="specs">${it.cat} • ${it.medidas} • ${it.mat}</div>
        </td>
        <td>${formatoCOP(it.precioUnitario)}</td>
        <td><strong>${formatoCOP(it.subtotal)}</strong></td>
      </tr>`
    )
    .join("");

  const subtotalFactura = typeof f.subtotal === "number"
    ? f.subtotal
    : f.total + (f.descuento || 0);
  const descuentoFactura = f.descuento || 0;

  const botonEliminarAdmin = permitirEliminarAdmin
    ? `<button type="button" class="btn btn-danger btn-sm" style="grid-column:1 / -1;" onclick="eliminarFacturaAdmin('${f.numero}')">
         Eliminar factura
       </button>`
    : "";

  return `
    <article class="factura-card">
      <div class="factura-doc-header">
        <div class="factura-empresa">
          <img src="LogoMuebleBerakah.jpeg" alt="Logo Muebles Berakah" class="logo-factura">
          <div>
            <strong>Muebles Berakah</strong>
            <span>Lugar de Bendición para tu hogar</span>
            <span>Comprobante de Venta</span>
          </div>
        </div>
        <div class="factura-meta-badge">
          <div class="factura-numero">${f.numero}</div>
          <div class="specs">${f.fecha}</div>
        </div>
      </div>

      <div class="factura-cliente-box">
        <div class="factura-cliente-fila">
          <span>Cliente</span>
          <strong>${f.cliente}</strong>
        </div>
        <div class="factura-cliente-fila">
          <span>Cédula</span>
          <strong>${f.cedula}</strong>
        </div>
        <div class="factura-cliente-fila">
          <span>Teléfono</span>
          <strong>${f.telefono || "Sin teléfono"}</strong>
        </div>
        <div class="factura-cliente-fila">
          <span>Medio de pago</span>
          <strong>${f.metodo}</strong>
        </div>
      </div>

      <div style="overflow-x:auto;">
        <table class="factura-tabla">
          <thead>
            <tr>
              <th style="width:42px;">Cant.</th>
              <th>Mueble</th>
              <th>Unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>${filasItems}</tbody>
        </table>
      </div>

      <div class="factura-resumen">
        <div class="factura-resumen-linea">
          <span class="specs">Subtotal:</span>
          <strong>${formatoCOP(subtotalFactura)}</strong>
        </div>
        <div class="factura-resumen-linea">
          <span class="specs">Descuento / Rebaja:</span>
          <strong>${descuentoFactura > 0 ? `-${formatoCOP(descuentoFactura)}` : formatoCOP(0)}</strong>
        </div>
        <div class="factura-resumen-linea">
          <span class="specs">Dinero pagado:</span>
          <strong>${formatoCOP(f.dineroPagado)}</strong>
        </div>
        <div class="factura-resumen-linea">
          <span class="specs">Devuelta:</span>
          <strong>${formatoCOP(f.devuelta)}</strong>
        </div>
        <div class="factura-total-final">
          <span>TOTAL:</span>
          <span>${formatoCOP(f.total)}</span>
        </div>
      </div>

      <div class="factura-acciones no-imprimir">
        <button type="button" class="btn btn-confirm btn-sm" onclick="imprimirFactura('${f.numero}')">
          Imprimir
        </button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="descargarFacturaPDF('${f.numero}')">
          Descargar PDF
        </button>
        <button type="button" class="btn btn-add btn-sm" onclick="enviarFacturaWhatsApp('${f.numero}')">
          WhatsApp + PDF
        </button>
        ${botonEliminarAdmin}
      </div>
    </article>`;
}

function filtrarFacturasPorTexto(texto) {
  const consulta = (texto || "").trim().toLowerCase();
  if (!consulta) return facturas;

  return facturas.filter((f) => {
    const num = String(f.numero || "").toLowerCase();
    const ced = String(f.cedula || "").toLowerCase();
    return num.includes(consulta) || ced.includes(consulta);
  });
}

function limpiarBusquedaFactura(inputId, callbackRender) {
  const input = document.getElementById(inputId);
  if (input) input.value = "";
  if (typeof callbackRender === "function") callbackRender();
}

function renderFacturasOperador() {
  const badge = document.getElementById("total-facturas-op");
  const cont = document.getElementById("lista-facturas-operador");
  const consulta = document.getElementById("buscar-factura-op")?.value.trim() || "";
  const filtradas = filtrarFacturasPorTexto(consulta);

  badge.textContent = consulta
    ? `${filtradas.length} de ${facturas.length}`
    : `${facturas.length} ${facturas.length === 1 ? "factura" : "facturas"}`;

  if (facturas.length === 0) {
    cont.innerHTML = `<p class="specs">Aún no hay facturas registradas.</p>`;
    return;
  }

  if (filtradas.length === 0) {
    cont.innerHTML = `<p class="specs">No se encontraron facturas con "${consulta}".</p>`;
    return;
  }

  cont.innerHTML = `<div class="facturas-grid">${filtradas.map((f) => renderizarDocumentoFactura(f, false)).join("")}</div>`;
}

function renderFacturasAdmin() {
  document.getElementById("total-facturas").textContent = facturas.length;
  const recaudado = facturas.reduce((acc, f) => acc + f.total, 0);
  document.getElementById("total-recaudado").textContent = `Total histórico: ${formatoCOP(recaudado)}`;

  const listaFacturas = document.getElementById("lista-facturas");
  const consulta = document.getElementById("buscar-factura-admin")?.value.trim() || "";
  const filtradas = filtrarFacturasPorTexto(consulta);

  if (facturas.length === 0) {
    listaFacturas.innerHTML = `<p class="specs">Aún no hay facturas registradas.</p>`;
    return;
  }

  if (filtradas.length === 0) {
    listaFacturas.innerHTML = `<p class="specs">No se encontraron facturas con "${consulta}".</p>`;
    return;
  }

  listaFacturas.innerHTML = `<div class="facturas-grid">${filtradas.map((f) => renderizarDocumentoFactura(f, true)).join("")}</div>`;
}

function ocultarTodasVistasOperador() {
  document.getElementById("vista-operador").classList.add("hidden");
  document.getElementById("vista-operador-facturas").classList.add("hidden");
  document.getElementById("vista-operador-inventario").classList.add("hidden");
}

function abrirSubvistaOperador(subvista) {
  subvistaOperadorActual = subvista;
  ocultarTodasVistasOperador();

  if (subvista === "facturas") {
    document.getElementById("vista-operador-facturas").classList.remove("hidden");
    renderFacturasOperador();
  } else if (subvista === "inventario") {
    document.getElementById("vista-operador-inventario").classList.remove("hidden");
    renderInventarioOperador();
  } else {
    document.getElementById("vista-operador").classList.remove("hidden");
    renderCatalogo();
    renderCotizacion();
  }
}

function ocultarTodasSubvistasAdmin() {
  document.getElementById("contenido-admin").classList.add("hidden");
  document.getElementById("admin-vista-facturas").classList.add("hidden");
  document.getElementById("admin-vista-inventario").classList.add("hidden");
}

function abrirSubvistaAdmin(subvista) {
  if (!adminAutenticado) return;
  subvistaAdminActual = subvista;
  ocultarTodasSubvistasAdmin();

  if (subvista === "facturas") {
    document.getElementById("admin-vista-facturas").classList.remove("hidden");
    renderFacturasAdmin();
  } else if (subvista === "inventario") {
    document.getElementById("admin-vista-inventario").classList.remove("hidden");
    renderInventarioAdmin();
  } else {
    document.getElementById("contenido-admin").classList.remove("hidden");
    renderResumenAdmin();
  }
}

function cambiarVista(vista, btn) {
  document.querySelectorAll("main > section").forEach((sec) => sec.classList.add("hidden"));

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  const indicador = document.getElementById("indicador-rol");
  if (vista === "admin") {
    document.getElementById("vista-admin").classList.remove("hidden");
    if (adminAutenticado) {
      document.getElementById("bloqueo-admin").classList.add("hidden");
      indicador.textContent = "Rol: Administrador";
      abrirSubvistaAdmin(subvistaAdminActual);
    } else {
      ocultarTodasSubvistasAdmin();
      document.getElementById("bloqueo-admin").classList.remove("hidden");
      indicador.textContent = "Rol: Admin (Bloqueado)";
    }
  } else {
    indicador.textContent = "Rol: Operador";
    abrirSubvistaOperador(subvistaOperadorActual);
  }
}

function desbloquearAdmin() {
  const pin = document.getElementById("pin-admin").value.trim();
  if (pin === PIN_ADMIN) {
    adminAutenticado = true;
    subvistaAdminActual = "resumen";
    document.getElementById("pin-admin").value = "";
    document.getElementById("msg-pin").textContent = "";
    document.getElementById("bloqueo-admin").classList.add("hidden");
    document.getElementById("indicador-rol").textContent = "Rol: Administrador";
    abrirSubvistaAdmin("resumen");
  } else {
    document.getElementById("msg-pin").textContent = "Contraseña de administrador incorrecta.";
  }
}

function cerrarSesionAdmin() {
  adminAutenticado = false;
  subvistaAdminActual = "resumen";
  ocultarTodasSubvistasAdmin();
  document.getElementById("bloqueo-admin").classList.remove("hidden");
  document.getElementById("indicador-rol").textContent = "Rol: Admin (Bloqueado)";
}

/* --- OPERADOR: INVENTARIO Y CAMBIOS --- */
function registrarAccionOperarioInv(detalle) {
  const registro = {
    fecha: new Date().toLocaleString("es-CO"),
    detalle: `El operador cambió el inventario: ${detalle}`
  };
  registrosOperarioInv.unshift(registro);
  guardarDatos();
  guardarAuditoriaFirestore(registro);
  if (adminAutenticado) renderResumenAdmin();
}

function borrarHistorialOperario() {
  if (!adminAutenticado) return;
  registrosOperarioInv = [];
  guardarDatos();
  borrarAuditoriaFirestore();
  renderResumenAdmin();
}

function renderInventarioOperador() {
  const tbody = document.getElementById("tabla-inv-operador");
  tbody.innerHTML = muebles
    .map(
      (m) => `
      <tr>
        <td><strong>${m.nombre}</strong><br><span class="specs">${m.cat}</span></td>
        <td><strong>${m.stock}</strong></td>
        <td>
          <div class="action-group">
            <button class="btn btn-secondary btn-sm" onclick="ajustarStockOperador(${m.id}, 1)">+1</button>
            <button class="btn btn-secondary btn-sm" onclick="ajustarStockOperador(${m.id}, 5)">+5</button>
            <button class="btn btn-secondary btn-sm" onclick="ajustarStockOperador(${m.id}, -1)">-1</button>
          </div>
        </td>
      </tr>`
    )
    .join("");
}

function ajustarStockOperador(id, delta) {
  const prod = muebles.find((m) => m.id === id);
  if (!prod) return;
  const stockAnterior = prod.stock;
  prod.stock = Math.max(prod.stock + delta, 0);
  guardarDatos();
  guardarMuebleFirestore(prod);
  renderCatalogo();
  renderInventarioOperador();
  if (adminAutenticado) renderInventarioAdmin();
  registrarAccionOperarioInv(
    `ajustó el stock de "${prod.nombre}" de ${stockAnterior} a ${prod.stock} (${delta > 0 ? "+" + delta : delta})`
  );
}

function agregarMuebleDesdeOperador() {
  const nombre = document.getElementById("op-inv-nombre").value.trim();
  const cat = document.getElementById("op-inv-cat").value;
  const precio = Number(document.getElementById("op-inv-precio").value);
  const stock = Number(document.getElementById("op-inv-stock").value);
  const medidas = document.getElementById("op-inv-medidas").value.trim() || "Medidas estándar";
  const mat = document.getElementById("op-inv-mat").value.trim() || "Material de almacén";
  const msg = document.getElementById("msg-op-inv");

  if (!nombre || precio <= 0 || isNaN(stock) || stock < 0) {
    msg.style.color = "var(--danger)";
    msg.textContent = "Completa nombre, precio válido y stock.";
    return;
  }

  const nuevoId = muebles.length ? Math.max(...muebles.map((m) => m.id)) + 1 : 1;
  const nuevoMueble = { id: nuevoId, nombre, cat, precio, stock, medidas, mat };
  muebles.push(nuevoMueble);

  ["op-inv-nombre", "op-inv-precio", "op-inv-stock", "op-inv-medidas", "op-inv-mat"].forEach((id) => {
    document.getElementById(id).value = "";
  });

  guardarDatos();
  guardarMuebleFirestore(nuevoMueble);
  renderCatalogo();
  renderInventarioOperador();
  if (adminAutenticado) renderInventarioAdmin();
  registrarAccionOperarioInv(
    `agregó "${nombre}" (${cat}) con precio ${formatoCOP(precio)} y stock ${stock}`
  );

  msg.style.color = "var(--success)";
  msg.textContent = `"${nombre}" agregado al inventario.`;
}

/* --- CLIENTE POR CÉDULA --- */
function buscarClientePorCedula() {
  const cedula = document.getElementById("cliente-cedula").value.trim();
  const nombreInput = document.getElementById("cliente-nombre");
  const telInput = document.getElementById("cliente-telefono");
  const estadoEl = document.getElementById("estado-cliente");

  if (!cedula) {
    estadoEl.textContent = "Ingresa la cédula para autocompletar nombre y teléfono.";
    return;
  }

  const encontrado = clientes[cedula];
  if (encontrado) {
    if (typeof encontrado === "string") {
      nombreInput.value = encontrado;
    } else {
      nombreInput.value = encontrado.nombre || "";
      if (encontrado.telefono) telInput.value = encontrado.telefono;
    }
    estadoEl.textContent = `Cliente encontrado: ${nombreInput.value}`;
  } else {
    estadoEl.textContent = "Cédula nueva: escribe nombre y teléfono del cliente.";
  }
}

/* --- OPERADOR: CATÁLOGO Y VENTA --- */
function filtrarCat(cat, btn) {
  catActual = cat;
  document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  renderCatalogo();
}

function renderCatalogo() {
  const texto = document.getElementById("buscador").value.toLowerCase();
  const filtrados = muebles.filter((m) => {
    const okCat = catActual === "Todos" || m.cat === catActual;
    const okTxt =
      m.nombre.toLowerCase().includes(texto) ||
      m.medidas.toLowerCase().includes(texto) ||
      m.mat.toLowerCase().includes(texto);
    return okCat && okTxt;
  });

  const grid = document.getElementById("grid-muebles");
  if (filtrados.length === 0) {
    grid.innerHTML = `<div class="panel-box"><p class="specs">No hay muebles o colchones que coincidan con el filtro.</p></div>`;
    return;
  }

  grid.innerHTML = filtrados
    .map(
      (m) => `
      <article class="card">
        <div>
          <span class="tag">${m.cat} • Stock: ${m.stock}</span>
          <h3>${m.nombre}</h3>
          <p class="specs">Medidas: ${m.medidas}<br>Material: ${m.mat}</p>
        </div>
        <div>
          <div class="price">${formatoCOP(m.precio)}</div>
          <button class="btn btn-add" style="margin-top:8px;" ${m.stock <= 0 ? "disabled" : ""} onclick="agregarAlTicket(${m.id})">
            ${m.stock <= 0 ? "Sin stock" : "Agregar a venta"}
          </button>
        </div>
      </article>`
    )
    .join("");
}

function agregarAlTicket(id) {
  const prod = muebles.find((m) => m.id === id);
  if (!prod || prod.stock <= 0) return;

  const item = cotizacion.find((c) => c.id === id);
  if (item) {
    if (item.cant < prod.stock) item.cant++;
  } else {
    cotizacion.push({
      id: prod.id,
      nombre: prod.nombre,
      cat: prod.cat,
      medidas: prod.medidas,
      mat: prod.mat,
      precioUnitario: prod.precio,
      cant: 1
    });
  }
  document.getElementById("mensaje-pedido").textContent = "";
  renderCotizacion();
}

function cambiarCantTicket(id, delta) {
  const prod = muebles.find((m) => m.id === id);
  const item = cotizacion.find((c) => c.id === id);
  if (!item) return;

  item.cant += delta;
  if (prod && item.cant > prod.stock) item.cant = prod.stock;
  if (item.cant <= 0) cotizacion = cotizacion.filter((c) => c.id !== id);
  renderCotizacion();
}

function renderCotizacion() {
  const cont = document.getElementById("lista-cotizacion");
  const totalCant = cotizacion.reduce((acc, i) => acc + i.cant, 0);
  document.getElementById("contador-items").textContent =
    `${totalCant} ${totalCant === 1 ? "mueble" : "muebles"} en venta`;

  if (cotizacion.length === 0) {
    cont.innerHTML = `<p class="specs">Aún no has agregado muebles al ticket.</p>`;
    calcularTotalesVenta();
    return;
  }

  cont.innerHTML = cotizacion
    .map(
      (i) => `
      <div class="quote-item">
        <div>
          <strong>${i.nombre}</strong>
          <div class="specs">${i.cant} x ${formatoCOP(i.precioUnitario)} = ${formatoCOP(i.precioUnitario * i.cant)}</div>
        </div>
        <div class="qty-btns">
          <button onclick="cambiarCantTicket(${i.id}, -1)">-</button>
          <span>${i.cant}</span>
          <button onclick="cambiarCantTicket(${i.id}, 1)">+</button>
        </div>
      </div>`
    )
    .join("");

  calcularTotalesVenta();
}

function registrarFactura() {
  const msg = document.getElementById("mensaje-pedido");
  if (cotizacion.length === 0) {
    msg.style.color = "var(--danger)";
    msg.textContent = "Agrega al menos un mueble o colchón para registrar la venta.";
    return;
  }

  const cedula = document.getElementById("cliente-cedula").value.trim();
  const nombreCliente = document.getElementById("cliente-nombre").value.trim();
  const telefono = document.getElementById("cliente-telefono").value.trim();
  const metodo = document.getElementById("metodo-venta").value;
  const dineroPagadoRaw = document.getElementById("dinero-pagado").value.trim();

  if (!cedula || !nombreCliente || !telefono || dineroPagadoRaw === "") {
    msg.style.color = "var(--danger)";
    msg.textContent = "Por favor llena todos los campos de la factura (cédula, nombre, teléfono y dinero pagado).";
    return;
  }

  const { subtotal, descuento, total, pagado, devuelta } = calcularTotalesVenta();

  if (metodo !== "Plan Separado" && pagado < total) {
    msg.style.color = "var(--danger)";
    msg.textContent = "El dinero pagado por el cliente es menor al total a pagar.";
    return;
  }

  clientes[cedula] = { nombre: nombreCliente, telefono };
  guardarClienteFirestore(cedula, clientes[cedula]);

  cotizacion.forEach((item) => {
    const prod = muebles.find((m) => m.id === item.id);
    if (prod) {
      prod.stock = Math.max(prod.stock - item.cant, 0);
      guardarMuebleFirestore(prod);
    }
  });

  const ahora = new Date();
  const numero = `FAC-${String(facturas.length + 1).padStart(3, "0")}`;
  const fecha = ahora.toLocaleString("es-CO");

  const nuevaFactura = {
    numero,
    fecha,
    anio: ahora.getFullYear(),
    mes: ahora.getMonth(),
    cedula,
    cliente: nombreCliente,
    telefono,
    metodo,
    subtotal,
    descuento,
    dineroPagado: pagado,
    devuelta,
    items: cotizacion.map((i) => ({
      nombre: i.nombre,
      cat: i.cat,
      medidas: i.medidas,
      mat: i.mat,
      precioUnitario: i.precioUnitario,
      cant: i.cant,
      subtotal: i.precioUnitario * i.cant
    })),
    total
  };

  facturas.unshift(nuevaFactura);
  guardarFacturaFirestore(nuevaFactura);

  cotizacion = [];
  document.getElementById("cliente-cedula").value = "";
  document.getElementById("cliente-nombre").value = "";
  document.getElementById("cliente-telefono").value = "";
  document.getElementById("descuento-venta").value = "0";
  document.getElementById("dinero-pagado").value = "";
  document.getElementById("estado-cliente").textContent = "Ingresa la cédula para autocompletar nombre y teléfono.";

  guardarDatos();
  refrescarTodasLasVistas();

  msg.style.color = "var(--success)";
  msg.textContent = `${numero} registrada • Rebaja: ${formatoCOP(descuento)} • Devuelta: ${formatoCOP(devuelta)}`;
}

/* --- ADMINISTRADOR --- */
function agregarNuevoMueble() {
  const nombre = document.getElementById("inv-nombre").value.trim();
  const cat = document.getElementById("inv-cat").value;
  const precio = Number(document.getElementById("inv-precio").value);
  const stock = Number(document.getElementById("inv-stock").value);
  const medidas = document.getElementById("inv-medidas").value.trim() || "Medidas estándar";
  const mat = document.getElementById("inv-mat").value.trim() || "Material de almacén";
  const msgInv = document.getElementById("msg-inv");

  if (!nombre || precio <= 0 || isNaN(stock) || stock < 0) {
    msgInv.style.color = "var(--danger)";
    msgInv.textContent = "Completa nombre, precio mayor a 0 y stock válido.";
    return;
  }

  const nuevoId = muebles.length ? Math.max(...muebles.map((m) => m.id)) + 1 : 1;
  const nuevoMueble = { id: nuevoId, nombre, cat, precio, stock, medidas, mat };
  muebles.push(nuevoMueble);

  ["inv-nombre", "inv-precio", "inv-stock", "inv-medidas", "inv-mat"].forEach((id) => {
    document.getElementById(id).value = "";
  });

  guardarDatos();
  guardarMuebleFirestore(nuevoMueble);
  renderCatalogo();
  renderInventarioOperador();
  renderInventarioAdmin();

  msgInv.style.color = "var(--success)";
  msgInv.textContent = `"${nombre}" agregado al inventario.`;
}

function ajustarStock(id, delta) {
  const prod = muebles.find((m) => m.id === id);
  if (!prod) return;
  prod.stock = Math.max(prod.stock + delta, 0);
  guardarDatos();
  guardarMuebleFirestore(prod);
  renderCatalogo();
  renderInventarioOperador();
  renderInventarioAdmin();
}

function eliminarMueble(id) {
  muebles = muebles.filter((m) => m.id !== id);
  cotizacion = cotizacion.filter((c) => c.id !== id);
  guardarDatos();
  borrarMuebleFirestore(id);
  renderCatalogo();
  renderCotizacion();
  renderInventarioOperador();
  renderInventarioAdmin();
}

function renderResumenAdmin() {
  const ahora = new Date();
  const mesActual = ahora.getMonth();
  const anioActual = ahora.getFullYear();
  const nombreMes = ahora.toLocaleDateString("es-CO", { month: "long", year: "numeric" });

  document.getElementById("etiqueta-mes-actual").textContent = nombreMes;

  const facturasMes = facturas.filter((f) => {
    if (typeof f.mes === "number" && typeof f.anio === "number") {
      return f.mes === mesActual && f.anio === anioActual;
    }
    return true;
  });

  const gananciasMes = facturasMes.reduce((acc, f) => acc + f.total, 0);
  document.getElementById("conteo-facturas-mes").textContent = `Facturas del mes: ${facturasMes.length}`;
  document.getElementById("ganancias-mes").textContent = formatoCOP(gananciasMes);
  document.getElementById("detalle-ganancias-mes").textContent =
    `${facturasMes.length} ${facturasMes.length === 1 ? "factura registrada" : "facturas registradas"} en ${nombreMes}.`;

  const histEl = document.getElementById("historial-ingresos-op");
  if (registrosOperarioInv.length === 0) {
    histEl.textContent = "El operador aún no ha realizado cambios en el inventario.";
  } else {
    histEl.innerHTML = registrosOperarioInv
      .map((r) => `<div style="margin-bottom:6px;">• <strong>${r.fecha}</strong> — ${r.detalle}</div>`)
      .join("");
  }

  const entradasClientes = Object.entries(clientes);
  const consultaCliente = (document.getElementById("buscar-cliente-admin")?.value || "").trim().toLowerCase();
  const clientesFiltrados = consultaCliente
    ? entradasClientes.filter(([cedula, info]) => {
        const nombre = typeof info === "string" ? info : info.nombre || "";
        return String(cedula).toLowerCase().includes(consultaCliente) || nombre.toLowerCase().includes(consultaCliente);
      })
    : entradasClientes;

  document.getElementById("total-clientes").textContent = consultaCliente
    ? `${clientesFiltrados.length} de ${entradasClientes.length}`
    : entradasClientes.length;

  const tbodyClientes = document.getElementById("tabla-clientes-admin");

  if (entradasClientes.length === 0) {
    tbodyClientes.innerHTML = `<tr><td colspan="2" class="specs">No hay clientes registrados.</td></tr>`;
  } else if (clientesFiltrados.length === 0) {
    tbodyClientes.innerHTML = `<tr><td colspan="2" class="specs">No se encontraron clientes con "${consultaCliente}".</td></tr>`;
  } else {
    tbodyClientes.innerHTML = clientesFiltrados
      .map(([cedula, info]) => {
        const nombre = typeof info === "string" ? info : info.nombre;
        return `
          <tr>
            <td><strong>${cedula}</strong></td>
            <td>${nombre}</td>
          </tr>`;
      })
      .join("");
  }
}

function renderInventarioAdmin() {
  document.getElementById("total-referencias").textContent = muebles.length;

  const tbody = document.getElementById("tabla-inventario");
  tbody.innerHTML = muebles
    .map(
      (m) => `
      <tr>
        <td><strong>${m.nombre}</strong><br><span class="specs">${m.cat}</span></td>
        <td>${formatoCOP(m.precio)}</td>
        <td><strong>${m.stock}</strong></td>
        <td>
          <div class="action-group">
            <button class="btn btn-secondary btn-sm" onclick="ajustarStock(${m.id}, 1)">+1</button>
            <button class="btn btn-secondary btn-sm" onclick="ajustarStock(${m.id}, 5)">+5</button>
            <button class="btn btn-secondary btn-sm" onclick="ajustarStock(${m.id}, -1)">-1</button>
            <button class="btn btn-danger btn-sm" onclick="eliminarMueble(${m.id})">Borrar</button>
          </div>
        </td>
      </tr>`
    )
    .join("");
}

function renderAdmin() {
  renderResumenAdmin();
  renderInventarioAdmin();
  renderFacturasAdmin();
}

// Inicialización
actualizarContadorFacturasTop();
renderCatalogo();
renderCotizacion();
renderInventarioOperador();
renderFacturasOperador();
inicializarFirestore();
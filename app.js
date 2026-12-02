let muebles = JSON.parse(localStorage.getItem(CLAVE_INV)) || structuredClone(inventarioInicial);
let facturas = JSON.parse(localStorage.getItem(CLAVE_FAC)) || [];
let clientes = JSON.parse(localStorage.getItem(CLAVE_CLI)) || structuredClone(clientesIniciales);
let registrosOperarioInv = JSON.parse(localStorage.getItem(CLAVE_OP_INGRESOS)) || [];

let catActual = "Todos";
let cotizacion = [];
let adminAutenticado = false;
let invOperadorAbierto = false;

const formatoCOP = (n) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

function guardarDatos() {
  localStorage.setItem(CLAVE_INV, JSON.stringify(muebles));
  localStorage.setItem(CLAVE_FAC, JSON.stringify(facturas));
  localStorage.setItem(CLAVE_CLI, JSON.stringify(clientes));
  localStorage.setItem(CLAVE_OP_INGRESOS, JSON.stringify(registrosOperarioInv));
}

function actualizarContadorFacturasTop() {
  document.getElementById("contador-facturas-top").textContent = `Facturas hechas: ${facturas.length}`;
}

function cambiarVista(vista, btn) {
  document.querySelectorAll("main > section").forEach((sec) => sec.classList.add("hidden"));
  document.getElementById("vista-" + vista).classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");

  const indicador = document.getElementById("indicador-rol");
  if (vista === "admin") {
    indicador.textContent = adminAutenticado ? "Rol: Administrador" : "Rol: Admin (Bloqueado)";
    if (adminAutenticado) renderAdmin();
  } else {
    indicador.textContent = "Rol: Operador";
    renderCatalogo();
    renderCotizacion();
  }
}

function desbloquearAdmin() {
  const pin = document.getElementById("pin-admin").value.trim();
  if (pin === PIN_ADMIN) {
    adminAutenticado = true;
    document.getElementById("pin-admin").value = "";
    document.getElementById("msg-pin").textContent = "";
    document.getElementById("bloqueo-admin").classList.add("hidden");
    document.getElementById("contenido-admin").classList.remove("hidden");
    document.getElementById("indicador-rol").textContent = "Rol: Administrador";
    renderAdmin();
  } else {
    document.getElementById("msg-pin").textContent = "PIN incorrecto. Usa 1234.";
  }
}

function cerrarSesionAdmin() {
  adminAutenticado = false;
  document.getElementById("contenido-admin").classList.add("hidden");
  document.getElementById("bloqueo-admin").classList.remove("hidden");
  document.getElementById("indicador-rol").textContent = "Rol: Admin (Bloqueado)";
}

function restaurarDemo() {
  muebles = structuredClone(inventarioInicial);
  facturas = [];
  clientes = structuredClone(clientesIniciales);
  registrosOperarioInv = [];
  cotizacion = [];
  guardarDatos();
  actualizarContadorFacturasTop();
  renderCatalogo();
  renderCotizacion();
  renderInventarioOperador();
  renderAdmin();
}

/* --- OPERADOR: INVENTARIO Y AUDITORÍA --- */
function toggleInventarioOperador() {
  invOperadorAbierto = !invOperadorAbierto;
  const panel = document.getElementById("panel-inv-operador");
  panel.classList.toggle("hidden", !invOperadorAbierto);

  if (invOperadorAbierto) {
    registrosOperarioInv.unshift({
      fecha: new Date().toLocaleString("es-CO"),
      detalle: "Ingresó a la sección de inventario"
    });
    guardarDatos();
    document.getElementById("estado-ingreso-op").textContent =
      `Ingresos registrados al admin: ${registrosOperarioInv.length}`;
    renderInventarioOperador();
    if (adminAutenticado) renderAdmin();
  }
}

function registrarAccionOperarioInv(detalle) {
  registrosOperarioInv.unshift({
    fecha: new Date().toLocaleString("es-CO"),
    detalle
  });
  guardarDatos();
  document.getElementById("estado-ingreso-op").textContent =
    `Ingresos/acciones registrados al admin: ${registrosOperarioInv.length}`;
  if (adminAutenticado) renderAdmin();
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
  prod.stock = Math.max(prod.stock + delta, 0);
  guardarDatos();
  renderCatalogo();
  renderInventarioOperador();
  registrarAccionOperarioInv(`Ajustó stock (${delta > 0 ? "+" + delta : delta}) en "${prod.nombre}" -> Stock: ${prod.stock}`);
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
  muebles.push({ id: nuevoId, nombre, cat, precio, stock, medidas, mat });

  ["op-inv-nombre", "op-inv-precio", "op-inv-stock", "op-inv-medidas", "op-inv-mat"].forEach((id) => {
    document.getElementById(id).value = "";
  });

  guardarDatos();
  renderCatalogo();
  renderInventarioOperador();
  registrarAccionOperarioInv(`Agregó nuevo mueble "${nombre}" con stock ${stock}`);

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
    const okTxt = m.nombre.toLowerCase().includes(texto) || m.mat.toLowerCase().includes(texto);
    return okCat && okTxt;
  });

  const grid = document.getElementById("grid-muebles");
  if (filtrados.length === 0) {
    grid.innerHTML = `<div class="panel-box"><p class="specs">No hay muebles que coincidan con el filtro.</p></div>`;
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

function calcularDevuelta() {
  const total = cotizacion.reduce((acc, i) => acc + i.precioUnitario * i.cant, 0);
  const pagado = Number(document.getElementById("dinero-pagado").value) || 0;
  const devuelta = Math.max(pagado - total, 0);
  document.getElementById("texto-devuelta").textContent = `Devuelta: ${formatoCOP(devuelta)}`;
  return { total, pagado, devuelta };
}

function renderCotizacion() {
  const cont = document.getElementById("lista-cotizacion");
  const totalCant = cotizacion.reduce((acc, i) => acc + i.cant, 0);
  document.getElementById("contador-items").textContent =
    `${totalCant} ${totalCant === 1 ? "mueble" : "muebles"} en venta`;

  if (cotizacion.length === 0) {
    cont.innerHTML = `<p class="specs">Aún no has agregado muebles al ticket.</p>`;
    document.getElementById("total-cotizacion").textContent = formatoCOP(0);
    calcularDevuelta();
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

  const { total } = calcularDevuelta();
  document.getElementById("total-cotizacion").textContent = formatoCOP(total);
}

function imprimirFactura(numero) {
  const fac = facturas.find((f) => f.numero === numero);
  if (!fac) return;

  const ventana = window.open("", "_blank", "width=420,height=640");
  if (!ventana) return;

  const filas = fac.items
    .map(
      (it) => `
      <tr>
        <td>${it.cant}x ${it.nombre}</td>
        <td style="text-align:right;">${formatoCOP(it.subtotal)}</td>
      </tr>`
    )
    .join("");

  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>${fac.numero} - Muebles BERAKAH</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 16px; color: #111; font-size: 13px; }
        h2 { margin: 0 0 4px; text-align: center; }
        .center { text-align: center; color: #444; margin-bottom: 12px; }
        .linea { border-top: 1px dashed #333; margin: 10px 0; }
        table { width: 100%; border-collapse: collapse; }
        td { padding: 4px 0; vertical-align: top; }
        .total { font-size: 16px; font-weight: bold; }
      </style>
    </head>
    <body>
      <h2>Muebles BERAKAH</h2>
      <div class="center">Lugar de Bendición para tu hogar<br>Factura: <strong>${fac.numero}</strong></div>
      <div>Fecha: ${fac.fecha}</div>
      <div>Cliente: <strong>${fac.cliente}</strong></div>
      <div>Cédula: <strong>${fac.cedula}</strong></div>
      <div>Teléfono: <strong>${fac.telefono || "Sin teléfono"}</strong></div>
      <div>Medio de pago: <strong>${fac.metodo}</strong></div>
      <div class="linea"></div>
      <table>${filas}</table>
      <div class="linea"></div>
      <table>
        <tr class="total"><td>Total (Sin IVA):</td><td style="text-align:right;">${formatoCOP(fac.total)}</td></tr>
        <tr><td>Dinero pagado:</td><td style="text-align:right;">${formatoCOP(fac.dineroPagado)}</td></tr>
        <tr><td>Devuelta:</td><td style="text-align:right;">${formatoCOP(fac.devuelta)}</td></tr>
      </table>
      <div class="center" style="margin-top:16px;">¡Gracias por su compra!</div>
      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() { window.close(); };
        };
      <\/script>
    </body>
    </html>
  `);
  ventana.document.close();
}

function registrarFactura() {
  const msg = document.getElementById("mensaje-pedido");
  if (cotizacion.length === 0) {
    msg.style.color = "var(--danger)";
    msg.textContent = "Agrega al menos un mueble para registrar la venta.";
    return;
  }

  const { total, pagado, devuelta } = calcularDevuelta();
  const metodo = document.getElementById("metodo-venta").value;

  if (metodo !== "Plan Separado" && pagado < total) {
    msg.style.color = "var(--danger)";
    msg.textContent = "El dinero pagado por el cliente es menor al total.";
    return;
  }

  const cedula = document.getElementById("cliente-cedula").value.trim() || "Sin cédula";
  const nombreCliente = document.getElementById("cliente-nombre").value.trim() || "Consumidor Final";
  const telefono = document.getElementById("cliente-telefono").value.trim() || "Sin teléfono";

  if (cedula !== "Sin cédula" && nombreCliente !== "Consumidor Final") {
    clientes[cedula] = { nombre: nombreCliente, telefono };
  }

  cotizacion.forEach((item) => {
    const prod = muebles.find((m) => m.id === item.id);
    if (prod) prod.stock = Math.max(prod.stock - item.cant, 0);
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

  cotizacion = [];
  document.getElementById("cliente-cedula").value = "";
  document.getElementById("cliente-nombre").value = "";
  document.getElementById("cliente-telefono").value = "";
  document.getElementById("dinero-pagado").value = "";
  document.getElementById("estado-cliente").textContent = "Ingresa la cédula para autocompletar nombre y teléfono.";

  guardarDatos();
  actualizarContadorFacturasTop();
  renderCatalogo();
  renderCotizacion();
  renderInventarioOperador();
  if (adminAutenticado) renderAdmin();

  msg.style.color = "var(--success)";
  msg.textContent = `${numero} registrada • Pago: ${metodo} • Devuelta: ${formatoCOP(devuelta)}`;
  imprimirFactura(numero);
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
  muebles.push({ id: nuevoId, nombre, cat, precio, stock, medidas, mat });

  ["inv-nombre", "inv-precio", "inv-stock", "inv-medidas", "inv-mat"].forEach((id) => {
    document.getElementById(id).value = "";
  });

  guardarDatos();
  renderCatalogo();
  renderInventarioOperador();
  renderAdmin();

  msgInv.style.color = "var(--success)";
  msgInv.textContent = `"${nombre}" agregado al inventario.`;
}

function ajustarStock(id, delta) {
  const prod = muebles.find((m) => m.id === id);
  if (!prod) return;
  prod.stock = Math.max(prod.stock + delta, 0);
  guardarDatos();
  renderCatalogo();
  renderInventarioOperador();
  renderAdmin();
}

function eliminarMueble(id) {
  muebles = muebles.filter((m) => m.id !== id);
  cotizacion = cotizacion.filter((c) => c.id !== id);
  guardarDatos();
  renderCatalogo();
  renderCotizacion();
  renderInventarioOperador();
  renderAdmin();
}

function renderAdmin() {
  // Ganancias del mes actual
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
    `${facturasMes.length} ${facturasMes.length === 1 ? "factura registrada" : "facturas registradas"} en ${nombreMes} (Sin IVA).`;

  // Auditoría de ingresos del operario al inventario
  document.getElementById("conteo-ingresos-op").textContent =
    `Ingresos del operario al inventario: ${registrosOperarioInv.length}`;

  const histEl = document.getElementById("historial-ingresos-op");
  if (registrosOperarioInv.length === 0) {
    histEl.textContent = "Sin registros de ingreso del operario al inventario aún.";
  } else {
    histEl.innerHTML = registrosOperarioInv
      .slice(0, 8)
      .map((r) => `<div>• <strong>${r.fecha}</strong> — ${r.detalle}</div>`)
      .join("");
  }

  // Apartado de Clientes: solo cédula + nombre
  const entradasClientes = Object.entries(clientes);
  document.getElementById("total-clientes").textContent = entradasClientes.length;
  const tbodyClientes = document.getElementById("tabla-clientes-admin");

  if (entradasClientes.length === 0) {
    tbodyClientes.innerHTML = `<tr><td colspan="2" class="specs">No hay clientes registrados.</td></tr>`;
  } else {
    tbodyClientes.innerHTML = entradasClientes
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

  // Inventario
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

  // Facturas realizadas (solo administrador)
  document.getElementById("total-facturas").textContent = facturas.length;
  const recaudado = facturas.reduce((acc, f) => acc + f.total, 0);
  document.getElementById("total-recaudado").textContent = `Total histórico: ${formatoCOP(recaudado)}`;

  const listaFacturas = document.getElementById("lista-facturas");
  if (facturas.length === 0) {
    listaFacturas.innerHTML = `<p class="specs">Aún no hay facturas registradas.</p>`;
    return;
  }

  listaFacturas.innerHTML = facturas
    .map(
      (f) => `
      <div class="factura-card">
        <div class="factura-head">
          <span>${f.numero} • ${f.cliente} (CC: ${f.cedula})</span>
          <div class="action-group">
            <span style="color:var(--primary-dark);">Total: ${formatoCOP(f.total)}</span>
            <button class="btn btn-secondary btn-sm" onclick="imprimirFactura('${f.numero}')">Imprimir</button>
          </div>
        </div>
        <div class="specs">
          Tel: <strong>${f.telefono || "Sin teléfono"}</strong> • ${f.fecha} • Medio de venta: <strong>${f.metodo}</strong> • Pagó: <strong>${formatoCOP(f.dineroPagado)}</strong> • Devuelta: <strong>${formatoCOP(f.devuelta)}</strong> • Sin IVA
        </div>
        <ul class="factura-items">
          ${f.items
            .map(
              (it) =>
                `<li>${it.cant}x ${it.nombre} (${it.cat} | ${it.medidas} | ${it.mat}) — Unitario: ${formatoCOP(it.precioUnitario)} — Subtotal: ${formatoCOP(it.subtotal)}</li>`
            )
            .join("")}
        </ul>
      </div>`
    )
    .join("");
}

// Inicialización
actualizarContadorFacturasTop();
renderCatalogo();
renderCotizacion();
renderInventarioOperador();
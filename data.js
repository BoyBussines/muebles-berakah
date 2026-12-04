const CLAVE_ACCESO_SITIO = "mueblesberakah123";
const CLAVE_OPERARIO = "operario123";
const PIN_ADMIN = "admin123";

const CLAVE_INV = "berakah_inv_v6";
const CLAVE_FAC = "berakah_fac_v6";
const CLAVE_CLI = "berakah_cli_v6";
const CLAVE_OP_INGRESOS = "berakah_op_ingresos_v6";

const firebaseConfig = {
  apiKey: "AIzaSyAjR0dA926PjC-9FjOnHgM-GTnN-24dD98",
  authDomain: "muebles-berakah.firebaseapp.com",
  projectId: "muebles-berakah",
  storageBucket: "muebles-berakah.firebasestorage.app",
  messagingSenderId: "1063938185958",
  appId: "1:1063938185958:web:4f89ccb513e6657bd8f927"
};

const inventarioInicial = [
  { id: 1, nombre: "Sala Modular Confort", cat: "Salas", precio: 2450000, stock: 5, medidas: "240 x 160 x 85 cm", mat: "Madera y tela gris" },
  { id: 2, nombre: "Comedor 6 Puestos Cedro", cat: "Comedores", precio: 1890000, stock: 4, medidas: "160 x 90 x 76 cm", mat: "Madera cedro" },
  { id: 3, nombre: "Cama Doble Imperial", cat: "Alcobas", precio: 1650000, stock: 6, medidas: "140 x 190 cm", mat: "Madera flormorado" },
  { id: 4, nombre: "Escritorio Ejecutivo", cat: "Oficina", precio: 680000, stock: 10, medidas: "120 x 60 x 75 cm", mat: "Melamina y metal" },
  { id: 5, nombre: "Poltrona Nórdica", cat: "Salas", precio: 790000, stock: 7, medidas: "75 x 80 x 85 cm", mat: "Pino y lino" },
  { id: 6, nombre: "Clóset 4 Puertas", cat: "Alcobas", precio: 2100000, stock: 3, medidas: "180 x 200 x 55 cm", mat: "MDF laminado" }
];

const clientesIniciales = {
  "1082990123": { nombre: "Carlos Alberto Gómez Pérez", telefono: "3004567890" },
  "1082456789": { nombre: "María Fernanda López Ruiz", telefono: "3127894561" },
  "1004321987": { nombre: "Jhon Andris Agudelo Herrera", telefono: "3156543210" }
};
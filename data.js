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
  { id: 1, nombre: "Sala Modular Confort", cat: "Sala", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 2, nombre: "Comedor 6 Puestos Cedro", cat: "Comedores", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 3, nombre: "Cama Doble Imperial", cat: "Alcobas", precio: 0, stock: 0, medidas: "140 x 190 cm", mat: "null" },
  { id: 4, nombre: "Escritorio Ejecutivo", cat: "Oficina", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 5, nombre: "Cama Dakota x1.40", cat: "Alcobas", precio: 0, stock: 0, medidas: "140 x 190 cm", mat: "null" },
  { id: 6, nombre: "Cama Dakota x1.00", cat: "Alcobas", precio: 0, stock: 0, medidas: "140 x 190 cm", mat: "null" },
  { id: 7, nombre: "Clóset 5 Puertas", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 8, nombre: "Clóset 4 Puertas", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 9, nombre: "Clóset 3 Puertas Alto", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 10, nombre: "Clóset 3 Puertas Enano", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 11, nombre: "Clóset Mediano", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 12, nombre: "Clóset Pequeño", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 13, nombre: "Hollywood", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 14, nombre: "Comodas", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" },
  { id: 15, nombre: "Cuadros", cat: "Sala", precio: 0, stock: 0, medidas: "null x null cm", mat: "null" },
  { id: 16, nombre: "Somier x1.00", cat: "Alcobas", precio: 0, stock: 0, medidas: "100 x 190 cm", mat: "null" },
  { id: 17, nombre: "Somier x1.40", cat: "Alcobas", precio: 0, stock: 0, medidas: "140 x 190 cm", mat: "null" },
  { id: 18, nombre: "Somier 2x2", cat: "Alcobas", precio: 0, stock: 0, medidas: "200 x 200 cm", mat: "null" },
  { id: 19, nombre: "Mesedora Sebastiana", cat: "Sala", precio: 0, stock: 0, medidas: "null", mat: "null" },
  { id: 20, nombre: "Mesedora Catalana", cat: "Sala", precio: 0, stock: 0, medidas: "null", mat: "null" },
  { id: 21, nombre: "Mesedora Palitos", cat: "Sala", precio: 0, stock: 0, medidas: "null", mat: "null" },
  { id: 22, nombre: "Mesedora de niños", cat: "Sala", precio: 0, stock: 0, medidas: "null", mat: "null" },
  { id: 23, nombre: "Almohadas", cat: "Alcobas", precio: 0, stock: 0, medidas: "null x null x null cm", mat: "null" }

];
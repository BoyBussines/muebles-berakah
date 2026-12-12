const CLAVE_ACCESO_SITIO = "mueblesberakah2026";
const CLAVE_OPERARIO = "operadorm191";
const PIN_ADMIN = "Administrador159";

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
  { id: 1, nombre: "Closet KinSay", cat: "Alcobas", precio: 800000, stock: 0, medidas: "190 x 185 x 46 cm", mat: "MDF+Triple" },
  { id: 2, nombre: "Closet 5 Puertas", cat: "Alcobas", precio: 700000, stock: 0, medidas: "180 x 172 x 45 cm", mat: "MDF+Triple" },
  { id: 3, nombre: "Closet 4 Puertas", cat: "Alcobas", precio: 580000, stock: 0, medidas: "180 x 140 x 44 cm", mat: "MDF+Triple" },
  { id: 4, nombre: "Closet 3 Puertas Altos", cat: "Alcobas", precio: 520000, stock: 0, medidas: "180 x 119 x 44 cm", mat: "MDF+Triple" },
  { id: 5, nombre: "Closet 3 Puertas Pequeño", cat: "Alcobas", precio: 420000, stock: 0, medidas: "147 x 120 x 42 cm", mat: "MDF+Triple" },
  { id: 6, nombre: "Closet Mediano", cat: "Alcobas", precio: 410000, stock: 0, medidas: "181 x 82 x 42 cm", mat: "MDF+Triple" },
  { id: 7, nombre: "Closet Pequeño", cat: "Alcobas", precio: 330000, stock: 0, medidas: "146 x 82 x 42 cm", mat: "MDF+Triple" },
  { id: 8, nombre: "Cuadros Grande", cat: "Salas", precio: 280000, stock: 0, mat: "Madera" },
  { id: 9, nombre: "Cuadro Mediano", cat: "Salas", precio: 180000, stock: 0, mat: "Madera" },
  { id: 10, nombre: "Cuadro Pequeño", cat: "Salas", precio: 120000, stock: 0, mat: "Madera" },
  { id: 11, nombre: "Sofa Pitufo con Puff", cat: "Salas", precio: 1100000, stock: 0, mat: "Roble" },
  { id: 12, nombre: "Sofa Pitufo con Silla", cat: "Salas", precio: 1100000, stock: 0, mat: "Roble" },
  { id: 13, nombre: "Sofa Chester con Silla Reina", cat: "Salas", precio: 1450000, stock: 0, mat: "Roble" },
  { id: 14, nombre: "Sofa Chester con Poltrona", cat: "Salas", precio: 1350000, stock: 0, mat: "Roble" },
  { id: 15, nombre: "Sofa Sala Curva Mediana", cat: "Salas", precio: 1500000, stock: 0, mat: "Roble" },
  { id: 16, nombre: "Sofa Sala Curva Grande", cat: "Salas", precio: 1900000, stock: 0, mat: "Roble" },
  { id: 17, nombre: "Sofa Sala Grabriel", cat: "Salas", precio: 2100000, stock: 0, mat: "Roble" },
  { id: 18, nombre: "Sofa Sala L Pequeña", cat: "Salas", precio: 1200000, stock: 0, mat: "Roble" },
  { id: 19, nombre: "Sofa Sala L Grande", cat: "Salas", precio: 1800000, stock: 0, mat: "Roble" },
  { id: 20, nombre: "Sofa Sala Venecia", cat: "Salas", precio: 1200000, stock: 0, mat: "Roble" },
  { id: 21, nombre: "Comoda", cat: "Alcobas", precio: 290000, stock: 0, mat: "MDF" },
  { id: 22, nombre: "Nochero", cat: "Alcobas", precio: 150000, stock: 0, mat: "MDF" },
  { id: 23, nombre: "Nocheros 3 Gabetas Madera", cat: "Alcobas", precio: 300000, stock: 0, mat: "Madera" },
  { id: 24, nombre: "Nocheros 3 Gabetas Champan", cat: "Alcobas", precio: 300000, stock: 0, mat: "Madera" },
  { id: 25, nombre: "Hollywood 9 Gabetas", cat: "Alcobas", precio: 750000, stock: 0, mat: "MDF" },
  { id: 26, nombre: "Hollywood 5 Gabetas", cat: "Alcobas", precio: 650000, stock: 0, mat: "MDF" },
  { id: 27, nombre: "Comedor Eco x4Pts", cat: "Salas", precio: 800000, stock: 0, mat: "Roble" },
  { id: 28, nombre: "Comedor Sebastian x4Pts", cat: "Salas", precio: 890000, stock: 0, mat: "Roble" },
  { id: 29, nombre: "Comedor Sebastian x6Pts", cat: "Salas", precio: 1300000, stock: 0, mat: "Roble" },
  { id: 30, nombre: "Comedor Taylor x4Pts", cat: "Salas", precio: 1100000, stock: 0, mat: "Roble" },
  { id: 31, nombre: "Comedor Taylor x6Pts", cat: "Salas", precio: 1620000, stock: 0, mat: "Roble" },
  { id: 32, nombre: "Comedor Reyna x4Pts", cat: "Salas", precio: 1500000, stock: 0, mat: "Roble" },
  { id: 33, nombre: "Comedor Reyna x6Pts", cat: "Salas", precio: 2500000, stock: 0, mat: "Roble" },
  { id: 34, nombre: "Comedor Reiber x4Pts", cat: "Salas", precio: 1650000, stock: 0, mat: "Roble" },
  { id: 35, nombre: "Comedor Reiber x6Pts", cat: "Salas", precio: 2500000, stock: 0, mat: "Roble" },
  { id: 36, nombre: "Comedor Huevito x4Pts", cat: "Salas", precio: 1560000, stock: 0, mat: "Roble" },
  { id: 37, nombre: "Comedor Huevito x6Pts", cat: "Salas", precio: 2200000, stock: 0, mat: "Roble" },
  { id: 38, nombre: "Comedor Reinita x4Pts", cat: "Salas", precio: 1200000, stock: 0, mat: "Roble" },
  { id: 39, nombre: "Puff", cat: "Alcobas", precio: 130000, stock: 0, mat: "Triple" },
  { id: 40, nombre: "Tocador con Estantes", cat: "Alcobas", precio: 850000, stock: 0, mat: "Madera" },
  { id: 41, nombre: "Tocador Inclinado", cat: "Alcobas", precio: 950000, stock: 0, mat: "Madera" },
  { id: 42, nombre: "Tocador Deslizante", cat: "Alcobas", precio: 950000, stock: 0, mat: "Madera" },
  { id: 43, nombre: "Somier x100", cat: "Alcobas", precio: 170000, stock: 0, medidas: "100 x 190 cm", mat: "Triple" },
  { id: 44, nombre: "Somier x120", cat: "Alcobas", precio: 180000, stock: 0, medidas: "120 x 190 cm", mat: "Triple" },
  { id: 45, nombre: "Somier x140", cat: "Alcobas", precio: 190000, stock: 0, medidas: "140 x 190 cm", mat: "Triple" },
  { id: 46, nombre: "Somier x160", cat: "Alcobas", precio: 250000, stock: 0, medidas: "160 x 190 cm", mat: "Triple" },
  { id: 47, nombre: "Somier 2x2", cat: "Alcobas", precio: 350000, stock: 0, medidas: "200 x 200 cm", mat: "Triple" },
  { id: 48, nombre: "Cabecero x100", cat: "Alcobas", precio: 230000, stock: 0, mat: "Triple" },
  { id: 49, nombre: "Cabecero x120", cat: "Alcobas", precio: 300000, stock: 0, mat: "Triple" },
  { id: 50, nombre: "Cabecero x140", cat: "Alcobas", precio: 320000, stock: 0, mat: "Triple" },
  { id: 51, nombre: "Cabecero x160", cat: "Alcobas", precio: 450000, stock: 0, mat: "Triple" },
  { id: 52, nombre: "Cabecero x160 Vidrio", cat: "Alcobas", precio: 600000, stock: 0, mat: "Triple" },
  { id: 53, nombre: "Cabecero 2x2", cat: "Alcobas", precio: 650000, stock: 0, mat: "Triple" },
  { id: 54, nombre: "Cama Dakota x100", cat: "Alcobas", precio: 950000, stock: 0, medidas: "100 x 190 cm", mat: "Roble" },
  { id: 55, nombre: "Cama Dakota x140", cat: "Alcobas", precio: 950000, stock: 0, medidas: "140 x 190 cm", mat: "Roble" },
  { id: 56, nombre: "Cama Tablero x140", cat: "Alcobas", precio: 950000, stock: 0, medidas: "140 x 190 cm", mat: "Roble" },
  { id: 57, nombre: "Cama Cuadrada x100", cat: "Alcobas", precio: 950000, stock: 0, medidas: "100 x 190 cm", mat: "Roble" },
  { id: 58, nombre: "Cama Cuadrada x140", cat: "Alcobas", precio: 950000, stock: 0, medidas: "140 x 190 cm", mat: "Roble" },
  { id: 59, nombre: "Cama Tapizada con Vidrio x140", cat: "Alcobas", precio: 950000, stock: 0, medidas: "140 x 190 cm", mat: "Madera" },
  { id: 60, nombre: "Cama x160", cat: "Alcobas", precio: 1100000, stock: 0, medidas: "160 x 190 cm", mat: "Roble" },
  { id: 61, nombre: "Cama 2x2", cat: "Alcobas", precio: 1350000, stock: 0, medidas: "200 x 200 cm", mat: "Roble" },
  { id: 62, nombre: "Mesedora Catalana", cat: "Salas", precio: 250000, stock: 0, mat: "Madera" },
  { id: 63, nombre: "Mesedora Sebastiana", cat: "Salas", precio: 340000, stock: 0, mat: "Madera" }
];
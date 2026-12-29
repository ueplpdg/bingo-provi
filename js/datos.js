// Datos y lógica pura del bingo: sin pantalla ni red.
const FRASES = [null,
"el palito solito","el patito","los Reyes Magos","las patas de la mesa","los deditos de la mano","la media docena","los días de la semana","el muñeco de nieve","los meses de la dulce espera","el taco y la bola",
"los dos tacos","los apóstoles","el Día del Maestro","los enamorados","la quinceañera","empieza la Novena","casi mayor de edad","la mayoría de edad","a uno de los veinte","el veinte sobre veinte de los de antes",
"el siglo en que vivimos","los dos patitos","la camiseta de Jordan","la Nochebuena","la Navidad","el recalentado","las letras del abecedario","los Santos Inocentes","el febrero bisiesto","el día de pago",
"el Año Viejo","la dentadura completa","la edad de Cristo","los Reyes Magos y la sillita","a medio camino de los setenta","las tres docenas","la temperatura normal","ya tiene fiebre","el que no quiere cumplir cuarenta","los días de la Cuaresma",
"recién estrenando los cuarenta","la maratón","la sillita y los Reyes Magos","las dos sillitas","un tiempo de fútbol","los cromosomas","la sillita y la semana","las cuatro docenas","siete por siete","las bodas de oro",
"la manito y el taco","las semanas del año","la manito y los Reyes Magos","los cuadritos del cubo de Rubik","las dos manitos","siete por ocho, la que nadie se sabe","la manito y la semana","la manito y el muñeco de nieve","el último minuto","la hora completa",
"una hora y un minutito","la media docena y el patito","siete por nueve","el tablero de ajedrez","la jubilación","la famosa ruta","la media docena y la semana","la media docena y el muñeco de nieve","el año de la llegada a la Luna","setenta veces siete, para perdonar",
"la semana y el taco","las seis docenas","la semana y los Reyes Magos","la semana y la sillita","tres cuartos del camino","la semana y la media docena","las dos banderitas","la semana y el muñeco de nieve","a uno de los ochenta","la vuelta al mundo",
"nueve por nueve","el muñeco de nieve y el patito","el muñeco de nieve y los Reyes Magos","las siete docenas","el muñeco de nieve y la manito","el muñeco de nieve y la media docena","el muñeco de nieve y la semana","los dos muñecos de nieve","casi, casi el último","el abuelito"];
const LETRAS = ["B","I","N","G","O"];
const letra = n => LETRAS[Math.floor((n - 1) / 18)];
const TOTAL_TABLAS = 300;
const idTabla = i => "T" + String(i).padStart(3, "0");
const numTabla = id => Number(String(id).slice(1));

// 300 tablas fijas (las primeras 200 son las mismas de la cena): siempre las mismas en todos los celulares y en el papel.
// Cada una es un arreglo de 25 casillas por filas; 0 es el centro libre.
const TABLAS = (() => {
  let s = 20261224;
  const azar = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const salida = {}, vistas = new Set();
  for (let k = 1; k <= TOTAL_TABLAS;) {
    const cols = LETRAS.map((_, c) => {
      const a = Array.from({ length: 18 }, (_, i) => c * 18 + i + 1);
      for (let i = 17; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, 5).sort((x, y) => x - y);
    });
    const t = Array.from({ length: 25 }, (_, i) => i === 12 ? 0 : cols[i % 5][Math.floor(i / 5)]);
    const clave = t.join();
    if (vistas.has(clave)) continue;
    vistas.add(clave); salida[idTabla(k++)] = t;
  }
  return salida;
})();

const filas = [0,1,2,3,4].map(f => [0,1,2,3,4].map(c => f * 5 + c));
const columnas = [0,1,2,3,4].map(c => [0,1,2,3,4].map(f => f * 5 + c));
const diagonales = [[0,6,12,18,24],[4,8,12,16,20]];
const MODOS = {
  linea:    { nombre: "Línea", ayuda: "Una fila, una columna o una diagonal completa", grupos: [...filas, ...columnas, ...diagonales] },
  esquinas: { nombre: "Cuatro esquinas", ayuda: "Las cuatro esquinas de la tabla", grupos: [[0,4,20,24]] },
  equis:    { nombre: "Letra X", ayuda: "Las dos diagonales", grupos: [[...new Set(diagonales.flat())]] },
  marco:    { nombre: "Marco", ayuda: "Todo el borde de la tabla", grupos: [[0,1,2,3,4,5,9,10,14,15,19,20,21,22,23,24]] },
  llena:    { nombre: "Tabla llena", ayuda: "Todos los números de la tabla", grupos: [Array.from({ length: 25 }, (_, i) => i)] }
};
const aBolas = txt => String(txt || "").split(",").filter(Boolean).map(Number);
// Devuelve el grupo ganador o null.
function revisar(tabla, bolas, modo) {
  const t = TABLAS[tabla], m = MODOS[modo]; if (!t || !m) return null;
  const s = new Set(bolas);
  return m.grupos.find(g => g.every(i => t[i] === 0 || s.has(t[i]))) || null;
}
function faltan(tabla, bolas, modo) {
  const s = new Set(bolas), t = TABLAS[tabla];
  return Math.min(...MODOS[modo].grupos.map(g => g.filter(i => t[i] && !s.has(t[i])).length));
}
// Azar criptográfico sin sesgo: entero de 0 a n-1.
function azarSeguro(n) {
  const tope = Math.floor(4294967296 / n) * n, b = new Uint32Array(1);
  do crypto.getRandomValues(b); while (b[0] >= tope);
  return b[0] % n;
}
function sacarBola(bolas) {
  const quedan = []; for (let i = 1; i <= 90; i++) if (!bolas.includes(i)) quedan.push(i);
  return quedan.length ? quedan[azarSeguro(quedan.length)] : null;
}
if (typeof module !== "undefined") module.exports = { FRASES, TABLAS, MODOS, revisar, sacarBola, letra, aBolas, faltan, idTabla };

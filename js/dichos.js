// Dichos de cada bola. "n" son los normales y "p" los picantes, uno por línea.
// "e": 0 común, 1 especial, 2 especial solo con los picantes encendidos.
// "texto = así suena" permite que la voz lea algo distinto de lo que se ve.
const EXTRA_N = {
  5: ["cinco minutitos más, profe", "los deditos de la mano"], 7: ["la hora de entrada", "los días de la semana"],
  8: ["el Chavo del 8 = el Chavo del ocho", "el muñeco de nieve"], 20: ["veinte sobre veinte"], 45: ["¡profe, ya timbró!", "un tiempo de fútbol"],
  56: ["siete por ocho, la que nadie se sabe"], 67: ["six seven = sics séven"]
};
const EXTRA_P = {
  2: "donde caben dos", 6: "solo un cafecito, y ya", 9: "nueve meses después de la cena", 11: "las piernas de la vecina", 14: "14 de febrero: ya no hay cupo = catorce de febrero, ya no hay cupo",
  19: "reunión a puerta cerrada", 24: "la Nochebuena… y la madrugada, mejor", 28: "te juro que es solo un amigo", 29: "la reunión que pudo ser un mensaje", 40: "el segundo aire",
  41: "mejor con la luz apagada", 43: "mi ex cuando me ve feliz", 44: "las dos sillitas, bien juntitas", 46: "toda la noche… calificando", 50: "medio siglo y todavía funciona",
  51: "medio siglo y uno encima", 55: "las dos manitos… ¡quietas!", 57: "ya no es como antes", 58: "solitos en la sala de profesores", 61: "todavía sin pastillita", 62: "ahora sí, con pastillita",
  66: "sin apuro, que la noche es larga", 69: "los golositos", 70: "promete más de lo que cumple", 73: "¿quién le puso seguro a la puerta?", 78: "se le subió… la presión", 88: "los dos bien abrazaditos"
};
// Animación de cada bola: aparece solo si el dicho contiene esa palabra.
const ANIMA = {
  8: ["ocho", /chavo/], 10: ["taco", /taco/], 13: ["pizarra", /maestro|profe/], 20: ["examen", /veinte sobre/], 22: ["patos", /patito/], 25: ["regalo", /navidad/], 30: ["billete", /pago|sueldo|quincena/],
  31: ["viejo", /viejo/], 38: ["fiebre", /fiebre/], 45: ["campana", /timbr|campana/], 56: ["calcu", /siete por ocho/], 67: ["seisiete", /six|seven|sics/], 80: ["mundo", /mundo/], 90: ["abuelo", /abuel/]
};
const SOLO_PICANTE = [9, 28, 46, 51, 55, 61, 62, 69, 73];
const dichoBase = n => ({ n: (EXTRA_N[n] || [FRASES[n]]).join("\n"), p: EXTRA_P[n] || "", e: ANIMA[n] ? 1 : SOLO_PICANTE.includes(n) ? 2 : 0 });
const animDe = (n, texto) => ANIMA[n] && ANIMA[n][1].test(plano(texto)) ? ANIMA[n][0] : "";
const leerDichos = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => { const i = x.indexOf("="); const ver = (i > 0 ? x.slice(0, i) : x).trim().slice(0, 90); return { ver, oir: (i > 0 && x.slice(i + 1).trim().slice(0, 120)) || ver }; }).filter(d => d.ver);

// Voz del cantor: primero el audio grabado de esa bola; si no hay, la voz del navegador.
// Se escriben con tilde y en minúscula porque las voces leen "I" como número romano ("primera") y "Be" en inglés ("bi").
const LETRA_VOZ = { B: "bé", I: "í", N: "ene", G: "gé", O: "ó" };
const DIGITOS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
// Números en palabras, de 0 a 999: así ninguna voz dice "primero" por "1.".
function enPalabras(n) {
  const u = [...DIGITOS, "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
  if (n < 30) return u[n];
  if (n < 100) return ["treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"][Math.floor(n / 10) - 3] + (n % 10 ? " y " + u[n % 10] : "");
  if (n === 100) return "cien";
  return ["ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"][Math.floor(n / 100) - 1] + (n % 100 ? " " + enPalabras(n % 100) : "");
}
const Voz = (() => {
  let bd = null, sonando = null, turno = 0, cortar = null;
  const ajustes = Object.assign({ voz: "", velocidad: 0.9, tono: 0.8, volumen: 1, digitos: false, letras: {} }, leerJSON("bingo-voz", {}));
  const decirLetra = l => ajustes.letras[l] || LETRA_VOZ[l];
  const abrir = () => bd ||= new Promise((ok, mal) => {
    const p = indexedDB.open("bingo-audios", 1);
    p.onupgradeneeded = () => p.result.createObjectStore("clips");
    p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error);
  });
  const tx = async (modo, f) => { const b = await abrir(); return new Promise((ok, mal) => {
    const t = b.transaction("clips", modo), r = f(t.objectStore("clips"));
    t.oncomplete = () => ok(r.result); t.onerror = () => mal(t.error); }); };
  const clip = n => tx("readonly", s => s.get(n)).catch(() => null);
  const guardarClip = (n, blob) => tx("readwrite", s => s.put(blob, n));
  const claves = () => tx("readonly", s => s.getAllKeys()).catch(() => []);
  const borrar = () => tx("readwrite", s => s.clear());
  const voces = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => /^es/i.test(v.lang));
  const HOMBRE = /luis|jorge|gonzalo|ra[uú]l|tom[aá]s|alex|juan|diego|carlos|pablo|male|hombre/i;
  function preferida() {
    const l = voces(), nota = v => (/es-EC/i.test(v.lang) ? 6 : /es-(MX|419|CO|PE|US)/i.test(v.lang) ? 4 : /es-ES/i.test(v.lang) ? 0 : 3)
      + (HOMBRE.test(v.name) ? 5 : 0) + (/natural/i.test(v.name) ? 3 : 0);
    return l.find(v => v.voiceURI === ajustes.voz) || l.sort((a, b) => nota(b) - nota(a))[0];
  }
  function callar() { turno++; if (cortar) cortar(); if (sonando) { sonando.pause(); sonando = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
  async function hablar(texto) {
    if (!window.speechSynthesis) return;
    const t = turno; await dormir(50); if (t !== turno) return; // Chrome pierde la frase si se habla justo después de callar
    return new Promise(ok => {
      const u = new SpeechSynthesisUtterance(texto), v = preferida(); let limite;
      const fin = () => { Reloj.quitar(limite); cortar = null; ok(); };
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "es-MX";
      u.rate = ajustes.velocidad; u.pitch = ajustes.tono; u.volume = ajustes.volumen;
      u.onend = u.onerror = fin; cortar = fin;
      limite = Reloj.poner(fin, 2500 + texto.length * 120 / ajustes.velocidad); // algunos navegadores nunca avisan que terminaron
      speechSynthesis.resume(); speechSynthesis.speak(u);
    });
  }
  function tocar(blob) {
    return new Promise((ok, mal) => {
      const url = URL.createObjectURL(blob), a = sonando = new Audio(url); a.volume = ajustes.volumen;
      const fin = f => () => { URL.revokeObjectURL(url); f(); };
      a.onended = fin(ok); a.onpause = () => { if (!a.ended) ok(); }; a.onerror = fin(mal); a.play().catch(mal);
    });
  }
  // Los audios grabados se guardan por tipo: "n8" es el número solo y "d8" es el canto con dicho.
  async function clipO(clave, texto) {
    callar(); const t = turno, b = await clip(clave); if (t !== turno) return;
    if (b) try { return await tocar(b); } catch { if (t !== turno) return; }
    return hablar(texto);
  }
  const numero = n => clipO("n" + n, `En la ${decirLetra(letra(n))}, el ${enPalabras(n)}.${ajustes.digitos && n > 9 ? ` ${[...String(n)].map(d => DIGITOS[d]).join(", ")}.` : ""}`);
  // "conClip": el audio grabado solo corresponde al primer dicho normal de la bola; los demás los dice la voz del navegador.
  const dicho = (n, texto, suelto, conClip) => { const f = /[.!?…]$/.test(texto) ? texto : texto + ".", t = suelto ? `${f} ¡El ${enPalabras(n)}!` : `En la ${decirLetra(letra(n))}, ${f} ¡El ${enPalabras(n)}!`;
    return clipO(conClip ? "d" + n : "-", t); };
  // Corta una grabación larga en `cuantos` clips usando las pausas más largas.
  function cortes(x, hz, cuantos) {
    const paso = Math.round(hz * 0.02), v = [];
    for (let i = 0; i + paso <= x.length; i += paso) { let s = 0; for (let j = i; j < i + paso; j++) s += x[j] * x[j]; v.push(Math.sqrt(s / paso)); }
    const orden = [...v].sort((a, b) => a - b), alto = orden[Math.floor(orden.length * 0.95)] || 0, umbral = alto * 0.06;
    let ini = v.findIndex(y => y > umbral), fin = v.length - 1; while (fin > 0 && v[fin] <= umbral) fin--;
    if (ini < 0) return { error: "El audio parece estar en silencio." };
    const huecos = [];
    for (let i = ini, a = -1; i <= fin; i++) { if (v[i] <= umbral) { if (a < 0) a = i; } else if (a >= 0) { huecos.push([a, i]); a = -1; } }
    huecos.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
    if (huecos.length < cuantos - 1) return { error: `Solo encontré ${huecos.length + 1} frases y esperaba ${cuantos}.` };
    const largo = h => h ? h[1] - h[0] : 0, corte = huecos.slice(0, cuantos - 1);
    const dudoso = cuantos > 1 && largo(corte.at(-1)) < 1.25 * largo(huecos[cuantos - 1]);
    corte.sort((p, q) => p[0] - q[0]);
    const borde = 5, partes = []; let a = ini;
    for (const h of [...corte, [fin + 1, 0]]) { partes.push([Math.max(0, a - borde) * paso, Math.min(x.length, (h[0] + borde) * paso)]); a = h[1]; }
    return { partes, dudoso };
  }
  function wav(x, hz) {
    const d = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
    t(0, "RIFF"); d.setUint32(4, 36 + x.length * 2, true); t(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, hz, true); d.setUint32(28, hz * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, "data"); d.setUint32(40, x.length * 2, true);
    x.forEach((y, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y)) * 32767, true));
    return new Blob([d], { type: "audio/wav" });
  }
  async function cargar(archivo, tipo, numeros) {
    const ctx = new OfflineAudioContext(1, 1, 24000), b = await ctx.decodeAudioData(await archivo.arrayBuffer());
    const x = b.getChannelData(0), r = cortes(x, b.sampleRate, numeros.length);
    if (r.error) throw new Error(r.error);
    for (let i = 0; i < numeros.length; i++) await guardarClip(tipo + numeros[i], wav(x.slice(...r.partes[i]), b.sampleRate));
    return r.dudoso;
  }
  return { ajustes, decirLetra, voces, preferida, numero, dicho, hablar, callar, cargar, claves, borrar, cortes,
    guardarAjustes: () => localStorage.setItem("bingo-voz", JSON.stringify(ajustes)) };
})();

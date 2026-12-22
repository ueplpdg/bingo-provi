// Utilidades compartidas por las tres vistas.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const app = $("#app"), CFG = window.BINGO_CONFIG;
function leerJSON(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
let relojAviso;
function avisar(t, malo) { const a = $("#aviso"); a.textContent = t; a.className = "ver" + (malo ? " malo" : ""); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.className = "", 4200); }
const base = () => location.href.split("#")[0];
const ganadoresDe = g => Object.entries(g || {}).map(([pid, x]) => ({ pid, ...x })).sort((a, b) => a.t - b.t);
// Una ronda puede tener varias etapas (línea y luego tabla llena) con las mismas tablas y bolas. Cada etapa tiene sus propios ganadores.
const gidDe = r => r ? r.id + (r.etapa ? "-" + r.etapa : "") : "";
const plano = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
function confeti() {
  if (quieto || $(".confeti")) return;
  const c = document.createElement("div"); c.className = "confeti"; c.setAttribute("aria-hidden", "true");
  c.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${["#F0AA00", "#fff", "#e5484d", "#8fa2ff"][i % 4]};animation-delay:${Math.random() * 1.2}s;animation-duration:${2.2 + Math.random() * 2}s"></i>`).join("");
  document.body.append(c); setTimeout(() => c.remove(), 6000);
}
const ESTRELLA = `<svg class="estrella" viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="lam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#F0AA00"/><stop offset="1" stop-color="#b97c00"/></linearGradient></defs><path d="M60 0L68 46L92 28L74 52L120 60L74 68L92 92L68 74L60 150L52 74L28 92L46 68L0 60L46 52L28 28L52 46Z" fill="url(#lam)"/><path d="M60 0L60 150L52 74L28 92L46 68L0 60L60 60Z" fill="#fff" opacity=".28"/></svg>`;
const enLa = n => `En la ${letra(n)}, el ${n}`;
// Reloj en segundo plano: el navegador frena los temporizadores de una pestaña tapada, y el automático no debe frenarse.
const Reloj = (() => {
  let w = null, id = 0; const pend = new Map();
  try { w = new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
    w.onmessage = e => { const f = pend.get(e.data); pend.delete(e.data); f && f(); }; w.onerror = () => { w = null; pend.forEach(f => f()); pend.clear(); }; } catch { w = null; }
  return { poner(f, ms) { const k = ++id; pend.set(k, f); w ? w.postMessage({ id: k, ms }) : setTimeout(() => { const g = pend.get(k); pend.delete(k); g && g(); }, ms); return k; }, quitar(k) { pend.delete(k); } };
})();
const dormir = ms => new Promise(ok => Reloj.poner(ok, ms));
const LUCES = `<svg class="luces" viewBox="0 0 1200 46" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 4${Array.from({ length: 6 }, (_, i) => `Q${i * 200 + 100} 44 ${(i + 1) * 200} 4`).join("")}" fill="none" stroke="#0a1040" stroke-width="2.5"/>${Array.from({ length: 36 }, (_, i) => { const u = (i % 6 + .5) / 6, x = Math.floor(i / 6) * 200 + u * 200, y = 4 + 80 * u * (1 - u); return `<g transform="translate(${x} ${y})"><rect x="-3" y="-1" width="6" height="6" fill="#0f1747"/><path d="M0 4C7 9 6 17 0 21C-6 17-7 9 0 4" fill="${["#F0AA00", "#fff", "#e5484d"][i % 3]}"/></g>`; }).join("")}</svg>`;
function qr(texto) { const q = qrcode(0, "M"); q.addData(texto); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
const bola = (n, extra = "") => n ? `<div class="bola ${extra}"><span>${letra(n)}</span><b>${n}</b></div>` : `<div class="bola vacia ${extra}"><b>·</b></div>`;
function tablaHTML(id, { marcas = [], gana = null, tocar = false, pista = [] } = {}) {
  return `<div class="tabla" data-t="${id}"><div class="cab">${LETRAS.map(l => `<b>${l}</b>`).join("")}</div><div class="casillas">${TABLAS[id].map((n, i) => {
    const m = n === 0 || marcas.includes(n), c = `${n ? "" : "libre "}${m ? "si " : ""}${gana && gana.includes(i) ? "gana " : ""}${!m && pista.includes(n) ? "pista" : ""}`;
    const v = n || `<svg viewBox="0 0 24 24" aria-label="Libre"><path d="M12 1l3 7.5 8 .6-6.200 5.200 2 7.900L12 17.800 5.200 22.200l2-7.900L1 9.100l8-.6z"/></svg>`;
    return tocar && n ? `<button class="${c}" data-n="${n}" aria-pressed="${m}">${v}</button>` : `<span class="${c}">${v}</span>`; }).join("")}</div><small>Tabla ${numTabla(id)}</small></div>`;
}
const tableroHTML = (bolas, ultima) => `<div class="tablero">${LETRAS.map((l, f) => `<b class="l">${l}</b>` + Array.from({ length: 18 }, (_, i) => { const n = f * 18 + i + 1; return `<span class="${bolas.includes(n) ? "ya" : ""} ${n === ultima ? "ult" : ""}">${n}</span>`; }).join("")).join("")}</div>`;
// Escribe solo si cambió, para no perder toques ni foco cuando llega una consulta igual.
function poner(el, h) { if (el._h !== h) { el._h = h; el.innerHTML = h; } }

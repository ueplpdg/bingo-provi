// Boletos: lo que comparten la venta, el juego y el panel.
// boletos/CODIGO = { n: nombre, t: { a: "T045" }, p: { T045: true }, ts }. "p" son las tablas pagadas; si vale el id de
// una ronda, se pagó con esa ronda ya empezada y juega desde la siguiente.
const EVENTO0 = { nombre: "Bingo solidario", precio: 3, abierto: false, cuando: "", wa: "", pago: "", meta: 0 };
const MAX_PEDIDO = 6, SLOTS = "abcdef";
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codigoNuevo = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => ALFA[x % 32]).join("");
const limpiarCodigo = t => { const c = String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-HJ-NP-Z2-9]{8}$/.test(c) ? c : ""; };
const verCodigo = c => c.slice(0, 4) + "-" + c.slice(4);
const tablasDe = b => [...new Set(Object.values((b && b.t) || {}))].filter(t => TABLAS[t]).sort();
const pagada = (b, t) => !!(b && b.p && b.p[t]);
const juega = (b, t, r) => pagada(b, t) && !(r && b.p[t] === r.id);
const plata = n => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const listar = (l, y = "y") => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + ` ${y} ` + l.at(-1);
const numeros = ts => listar(ts.map(numTabla));
const cuantas = n => n === 1 ? "1 tabla" : n + " tablas";
// Celulares de Ecuador: 099… o 99… pasan a 59399…
const waNumero = t => { const d = String(t || "").replace(/\D/g, ""); return /^09\d{8}$/.test(d) ? "593" + d.slice(1) : /^9\d{8}$/.test(d) ? "593" + d : d; };
const waLink = (tel, texto) => `https://wa.me/${waNumero(tel)}?text=${encodeURIComponent(texto)}`;
const enlaceBoleto = cods => base() + "#b-" + [].concat(cods).join(".");
const ventaAbierta = ev => !!ev.abierto && !(ev.cierra && ev.cierra < Date.now());
const copiarTexto = async t => { try { await navigator.clipboard.writeText(t); avisar("Copiado"); } catch { const a = document.createElement("textarea"); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); avisar(ok ? "Copiado" : "No se pudo copiar.", !ok); } };
const metaBarra = ev => ev.meta > 0 && ev.recaudado >= 0 ? `<div class="metab" role="img" aria-label="Recaudado ${plata(ev.recaudado)} de ${plata(ev.meta)}"><i style="width:${Math.min(100, ev.recaudado / ev.meta * 100)}%"></i><b>${plata(ev.recaudado)} de ${plata(ev.meta)} recaudados</b></div>` : "";

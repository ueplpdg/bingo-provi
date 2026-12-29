// Conexión por consultas cortas (API REST de Firebase). Los celulares preguntan cada segundo y medio en vez
// de mantener un canal abierto, porque el plan gratuito limita los canales abiertos a 100.
const idSesion = () => { const b = crypto.getRandomValues(new Uint32Array(3)); return "l" + [...b].map(x => x.toString(36)).join(""); };
// El bingo solidario vive en su propio nodo. Los dichos editados siguen donde estaban, junto a los datos de la cena.
const RUTA = r => !r ? "solidario" : /^dichos(\/|$)/.test(r) ? "bingo/" + r : "solidario/" + r;
const conRutas = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [RUTA(k), v]));
function conectar(cfg, papel) { return cfg.firebase && cfg.firebase.apiKey ? conectarFirebase(cfg.firebase, papel) : conectarLocal(); }

function conectarFirebase(conf, papel) {
  const K = "bingo-sesion-" + papel, URLB = conf.databaseURL.replace(/\/+$/, "");
  let ses = papel === "control" ? leerJSON(K, null) : null, renovando = null;
  const pedir = async (url, op = {}) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try {
      const r = await fetch(url, { cache: "no-store", ...op, signal: c.signal });
      const j = r.status === 204 ? null : await r.json().catch(() => null);
      if (!r.ok) { const e = new Error((j && j.error && (j.error.message || j.error)) || "HTTP " + r.status); e.estado = r.status; throw e; }
      return j;
    } finally { clearTimeout(t); }
  };
  const recordar = (id, tok, ref, dura) => { ses = { uid: id, tok, ref, vence: Date.now() + (Number(dura) - 300) * 1000 }; localStorage.setItem(K, JSON.stringify(ses)); };
  const cuenta = (accion, cuerpo) => pedir(`https://identitytoolkit.googleapis.com/v1/accounts:${accion}?key=${conf.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...cuerpo, returnSecureToken: true }) })
    .then(j => recordar(j.localId, j.idToken, j.refreshToken, j.expiresIn));
  async function ficha() {
    if (!ses) return "";
    if (Date.now() > ses.vence) await (renovando ||= pedir(`https://securetoken.googleapis.com/v1/token?key=${conf.apiKey}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(ses.ref)}` })
      .then(j => recordar(j.user_id, j.id_token, j.refresh_token, j.expires_in)).finally(() => renovando = null));
    return ses.tok;
  }
  const PUBLICO = /^(ronda|ganadores|tablas|evento|boletos|veredictos)(\/|$)/;
  const dir = async (ruta, publica, q = "") => { const t = publica ? "" : await ficha(), p = [q, t && "auth=" + t].filter(Boolean).join("&"); return `${URLB}/${ruta}.json${p ? "?" + p : ""}`; };
  return {
    modo: "firebase", ts: { ".sv": "timestamp" }, uid: () => ses && ses.uid,
    // Quien compra o juega no crea cuenta: su permiso es el código secreto del boleto. Así no hay tope de celulares por wifi.
    entrarAdmin: (email, password) => cuenta("signInWithPassword", { email, password }),
    salir: async () => { ses = null; localStorage.removeItem(K); },
    esAdmin: async () => !!ses && (await pedir(await dir("admins/" + ses.uid))) === true,
    leer: async r => pedir(await dir(RUTA(r), PUBLICO.test(r))),
    claves: async r => Object.keys(await pedir(await dir(RUTA(r), true, "shallow=true")) || {}),
    guardar: async cambios => pedir(await dir("", false, "print=silent"), { method: "PATCH", body: JSON.stringify(conRutas(cambios)) })
  };
}
function conectarLocal() {
  const K = "bingo-sol-local", TS = { ts: 1 };
  const arbol = () => leerJSON(K, {});
  let uid = sessionStorage.getItem("bingo-uid"); if (!uid) sessionStorage.setItem("bingo-uid", uid = idSesion());
  const poner = v => v === TS ? Date.now() : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, poner(x)])) : v;
  const leer = async r => RUTA(r).split("/").reduce((x, k) => x == null ? null : x[k] ?? null, arbol());
  return {
    modo: "local", ts: TS, uid: () => uid, esAdmin: async () => true, salir: async () => {}, leer,
    claves: async r => Object.keys(await leer(r) || {}),
    guardar: async cambios => {
      const a = arbol();
      for (const [r, v] of Object.entries(conRutas(cambios))) {
        const p = r.split("/"), f = p.pop(); let x = a;
        for (const k of p) x = x[k] && typeof x[k] === "object" ? x[k] : (x[k] = {});
        if (v === null) delete x[f]; else x[f] = poner(v);
      }
      localStorage.setItem(K, JSON.stringify(a));
    }
  };
}
// Repite una tarea sin encimarla. Si falla la red, espera más y avisa; al volver a la app, consulta enseguida.
function ciclo(tarea, ms, enLinea = () => {}) {
  let reloj, corriendo = false, otra = false, fallos = 0;
  async function vuelta() {
    clearTimeout(reloj); if (corriendo) { otra = true; return; } corriendo = true;
    try { await tarea(); fallos = 0; enLinea(true); } catch (e) { console.warn("consulta", e.message); if (++fallos > 1) enLinea(false, e); }
    corriendo = false;
    if (otra) { otra = false; return vuelta(); }
    if (document.visibilityState === "visible" || ms < 1200) reloj = setTimeout(vuelta, (fallos ? Math.min(6000, ms * (1 + fallos)) : ms) * (0.9 + Math.random() * 0.2));
  }
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && vuelta());
  addEventListener("online", vuelta); vuelta(); return vuelta;
}

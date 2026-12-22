async function vistaJugador(net) {
  document.body.className = "jugador";
  const S = { ronda: null, pid: null, nombre: "", mias: {}, tomadas: new Set(), gente: null, gan: {}, ver: null, linea: true, oferta: [], suerte: "", todas: false, eligiendo: null };
  let visto = null, listo = false, vuelta = 0, confirmar = false, relojBingo, ocupado = false, esperando = null, firma = "", idMias = "", gvVisto = "";
  const nube = document.createElement("div"); nube.id = "nube"; nube.setAttribute("role", "status"); nube.setAttribute("aria-live", "assertive"); document.body.append(nube);
  let relojNube;
  const ESTADOS = { sala: "Elige tu tabla", jugando: "En juego", pausa: "En pausa", revision: "Revisando un bingo", fin: "Ronda terminada" };
  const claveM = t => `bingo-m-${S.ronda.id}-${t}`, marcas = t => leerJSON(claveM(t), []);
  const mias = () => Object.entries(S.mias || {}).sort(), libres = () => Object.keys(TABLAS).filter(t => !S.tomadas.has(t));

  // ---------- Consulta periódica ----------
  async function consultar() {
    vuelta++;
    if (!listo) {
      if (net.uid()) { const a = await net.leer("accesos/" + net.uid()); if (a) S.pid = a.pid; }
      if (S.pid) S.nombre = await net.leer(`jugadores/${S.pid}/nombre`) || "";
    } else if (S.pid && vuelta % 12 === 0 && await net.leer(`jugadores/${S.pid}/uid`) !== net.uid()) {
      S.pid = null; S.mias = {}; S.gente = null; avisar("Tu nombre fue liberado. Vuelve a elegirlo.", true);
    }
    if (!S.pid) {
      if (!S.gente || vuelta % 3 === 0) S.gente = await net.leer("jugadores") || {};
      listo = true; return pintar();
    }
    const antes = S.ronda, r = await net.leer("ronda");
    const etapa = r && antes && antes.id === r.id && gidDe(antes) !== gidDe(r);
    const nueva = r && (!antes || antes.id !== r.id), cambio = r && (nueva || antes.estado !== r.estado);
    if (r && (cambio || idMias !== r.id || (!mias().length && vuelta % 3 === 0))) { S.mias = await net.leer("jugadas/" + S.pid) || {}; idMias = r.id; }
    if (nueva || etapa) $("#triunfo")?.remove();
    if (etapa) { S.ver = await net.leer("veredictos/" + S.pid); S.gan = {}; gvVisto = ""; esperando = null; confirmar = false; avisar(`Ahora vamos por ${MODOS[r.modo].nombre.toLowerCase()}. Sigue con tu misma tabla.`); navigator.vibrate?.([60, 60, 60]); }
    if (nueva) { S.ver = await net.leer("veredictos/" + S.pid); S.gan = {}; gvVisto = ""; esperando = null; S.oferta = []; }
    if (r && r.estado === "sala") S.tomadas = new Set(await net.claves("tablas"));
    if (r && r.gv && gvVisto !== gidDe(r) + r.gv) { S.gan = await net.leer("ganadores/" + gidDe(r)) || {}; gvVisto = gidDe(r) + r.gv; }
    if (esperando) {
      const v = await net.leer("veredictos/" + S.pid);
      if (v && v.n !== esperando.previo) { S.ver = v; esperando = null; if (!v.ok) avisar(v.tarde ? "¡Tu tabla era bingo! Pero alguien cantó primero." : "Esa tabla todavía no completa el bingo.", true); }
      else if (Date.now() - esperando.desde > 15000) { esperando = null; avisar("El control no respondió. Levanta la mano y avisa.", true); }
    }
    S.ronda = r; listo = true; if (r && S.gan[S.pid] && r.estado !== "sala") festejar();
    if (r) {
      const antesV = visto; visto = { id: r.id, total: r.total || 0, frase: r.frase || "" };
      if (antesV && r.ultima && r.estado !== "fin") {
        const desde = antesV.id === r.id ? antesV.total : 0;
        if (visto.total > desde) burbuja(r, aBolas(r.bolas).slice(desde, -1));
        else if (visto.frase && visto.frase !== antesV.frase) burbuja(r, [], true);
      }
    }
    pintar();
  }
  let festejado = "";
  function festejar() {
    if (festejado === gidDe(S.ronda)) return; const r = S.ronda, g = S.gan[S.pid]; festejado = gidDe(r); nube.className = "";
    const d = document.createElement("div"); d.id = "triunfo"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Ganaste");
    d.innerHTML = `${ESTRELLA}<h2>¡Bingo!</h2><p><b>${esc(S.nombre)}</b></p>${tablaHTML(g.tabla, { marcas: aBolas(r.bolas), gana: revisar(g.tabla, aBolas(r.bolas), r.modo) })}<p>${r.premio ? "Premio: " + esc(r.premio) : "Muestra esta pantalla para recibir tu premio."}</p><button class="oro">Volver al juego</button>`;
    d.querySelector("button").onclick = () => d.remove(); document.body.append(d); d.querySelector("button").focus({ preventScroll: true });
    confeti(); navigator.vibrate?.([200, 100, 200, 100, 400]);
  }

  // ---------- Nube con la bola recién cantada ----------
  function burbuja(r, perdidas = [], soloDicho) {
    const tengo = r.ayuda !== "manual" && mias().some(([, id]) => TABLAS[id].includes(r.ultima));
    const esc2 = r.frase && r.anim ? escenaHTML(r.anim) : "";
    nube.innerHTML = `<div class="nb ${esc2 ? "anim" : ""}">${bola(r.ultima, "n")}${esc2}<div><p class="frase">${esc(r.frase || enLa(r.ultima))}</p>${tengo ? `<p class="si">¡Lo tienes${r.ayuda === "auto" ? "!" : ", márcalo!"}</p>` : ""}${perdidas.length ? `<p class="per2">También ${perdidas.length > 1 ? "salieron" : "salió"} ${perdidas.slice(-4).map(n => letra(n) + n).join(", ")}</p>` : ""}</div></div>`;
    nube.className = ""; void nube.offsetWidth; nube.className = soloDicho ? "ver suave" : "ver";
    if (!soloDicho) navigator.vibrate?.(tengo ? [90, 60, 90] : 60);
    clearTimeout(relojNube); relojNube = setTimeout(() => nube.className = "", esc2 ? 5000 : 4200);
  }

  // ---------- Entrada: elegir el nombre ----------
  function pintarNombres() {
    const q = plano($("#busca").value.trim()), l = Object.entries(S.gente).map(([pid, x]) => ({ pid, ...x })).filter(x => !q || plano(x.nombre).includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const h = l.map(x => `<button data-soy="${esc(x.pid)}" ${x.uid ? "disabled" : ""}><span>${esc(x.nombre)}</span>${x.uid ? "<small>Ya entró</small>" : ""}</button>`).join("") || `<p>${Object.keys(S.gente).length ? "No hay nadie con ese nombre. Prueba con el apellido." : "La lista de docentes todavía no está cargada."}</p>`;
    if ($("#nombres").dataset.h !== h) { $("#nombres").innerHTML = h; $("#nombres").dataset.h = h; }
  }
  function pintarEntrada() {
    if (S.eligiendo) {
      if ($("#fsoy")) return;
      app.innerHTML = `<header class="portada">${LUCES}${ESTRELLA}<h1>Hola, ${esc(S.eligiendo.nombre)}</h1></header><main class="caja"><form id="fsoy"><p>Tu nombre quedará unido a este celular durante todo el bingo. Si ganas, lo diremos por el parlante.</p>
        <label for="clave">Clave de la noche, si te la dieron</label><input id="clave" autocomplete="off" autocapitalize="characters" maxlength="12"><button class="oro">Sí, soy yo</button><button type="button" class="linea" id="atras">No soy yo, volver</button></form></main>`;
      return;
    }
    if (!$("#busca")) app.innerHTML = `<header class="portada">${LUCES}${ESTRELLA}<p>${esc(CFG.institucion)}</p><h1>Bingo navideño</h1></header><main class="caja entrada"><label for="busca">¿Quién eres?</label><input id="busca" type="search" placeholder="Busca tu nombre o apellido" autocomplete="off"><div id="nombres"></div></main>`;
    pintarNombres();
  }
  async function entrar(clave) {
    const x = S.eligiendo; if (ocupado) return; ocupado = true;
    try {
      await net.asegurar();
      if (await net.leer(`jugadores/${x.pid}/uid`)) { S.eligiendo = null; S.gente = null; avisar("Ese nombre ya entró en otro celular. Avisa a quien organiza.", true); }
      else { const a = { pid: x.pid }; if (clave) a.clave = clave; await net.guardar({ ["accesos/" + net.uid()]: a, [`jugadores/${x.pid}/uid`]: net.uid() }); S.pid = x.pid; S.nombre = x.nombre; S.eligiendo = null; S.ronda = null; visto = null; }
    } catch (e) { console.warn(e); avisar(e.estado === 401 || e.estado === 403 ? "Clave incorrecta o nombre ya ocupado." : /OPERATION_NOT_ALLOWED|ADMIN_ONLY/.test(e.message) ? "Falta habilitar el acceso Anónimo en Firebase." : /TOO_MANY/.test(e.message) ? "Hay demasiados ingresos desde este wifi. Entra con tus datos móviles." : "No se pudo entrar. Revisa tu conexión.", true); }
    ocupado = false; pulsar();
  }
  async function salir() {
    const c = { ["accesos/" + net.uid()]: null, [`jugadores/${S.pid}/uid`]: null };
    mias().forEach(([s, id]) => { c["tablas/" + id] = null; c[`jugadas/${S.pid}/${s}`] = null; });
    try { await net.guardar(c); S.pid = null; S.mias = {}; S.gente = null; S.eligiendo = null; pulsar(); } catch { avisar("Con el juego empezado ya no se puede cambiar de nombre.", true); }
  }

  // ---------- Elegir tabla ----------
  function barajar() {
    const n = Number(S.suerte), l = libres().filter(t => !n || TABLAS[t].includes(n)); S.oferta = [];
    while (S.oferta.length < 6 && l.length) S.oferta.push(l.splice(azarSeguro(l.length), 1)[0]);
  }
  async function tomar(id) {
    const s = ["a", "b"].slice(0, S.ronda.max || 1).find(x => !S.mias[x]); if (!s || ocupado) return;
    if (S.tomadas.has(id)) return avisar("Alguien acaba de tomar esa tabla.", true);
    ocupado = true;
    try { await net.guardar({ ["tablas/" + id]: { p: S.pid, s }, [`jugadas/${S.pid}/${s}`]: id }); S.mias = { ...S.mias, [s]: id }; S.tomadas.add(id); S.oferta = []; S.todas = false; navigator.vibrate?.(60); avisar(`La tabla ${numTabla(id)} es tuya`); scrollTo(0, 0); }
    catch { S.tomadas = new Set(await net.claves("tablas").catch(() => [...S.tomadas])); S.oferta = []; avisar("Te la ganaron. Elige otra.", true); }
    ocupado = false; pintar(true);
  }
  async function soltar(s) {
    const id = S.mias[s];
    try { await net.guardar({ ["tablas/" + id]: null, [`jugadas/${S.pid}/${s}`]: null }); const m = { ...S.mias }; delete m[s]; S.mias = m; S.tomadas.delete(id); } catch { avisar("Ya no se puede cambiar la tabla.", true); }
    pintar(true);
  }
  function salaHTML(r) {
    const l = mias(), pide = (r.max || 1) - l.length;
    if (pide > 0 && !S.oferta.length) barajar();
    return `${l.length ? `<section class="mias">${l.map(([s, id]) => `<div>${tablaHTML(id)}<button class="linea" data-soltar="${s}">Cambiar esta tabla</button></div>`).join("")}</section>` : ""}
      ${pide > 0 ? `<section><h2>Elige ${l.length ? "tu segunda tabla" : "tu tabla"}</h2><button class="oro" id="azar">Dame una al azar</button>
        <div class="carrusel">${S.oferta.map(id => `<div>${tablaHTML(id)}<button class="oro" data-tomar="${id}">Quiero la ${numTabla(id)}</button></div>`).join("") || `<p>No hay tablas libres con ese número.</p>`}</div>
        <div class="fila"><button id="otras">Ver otras 6</button><label class="suerte">Que tenga el<select id="suerte"><option value="">que sea</option>${Array.from({ length: 90 }, (_, i) => `<option ${S.suerte == i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label></div>
        <button class="linea" id="todas" aria-expanded="${S.todas}">${S.todas ? "Ocultar los números" : "Buscar por número de tabla"}</button>${S.todas ? `<div class="rejilla">${Object.keys(TABLAS).map(id => `<button data-ver="${id}">${numTabla(id)}</button>`).join("")}</div>` : ""}</section>`
      : `<p class="listo"><b>Ya estás en el juego.</b> Empieza cuando lo indique el locutor.</p>`}<button class="linea" id="nosoy">No soy ${esc(S.nombre)}</button>`;
  }
  const ocupadas = () => { $$("[data-ver]").forEach(b => b.disabled = S.tomadas.has(b.dataset.ver)); $$("[data-tomar]").forEach(b => { if (S.tomadas.has(b.dataset.tomar)) { b.disabled = true; b.textContent = "Ya la tomaron"; } }); };

  // ---------- Juego ----------
  async function cantarBingo() {
    const r = S.ronda, bs = aBolas(r.bolas), l = mias(); if (!l.length || esperando) return;
    if (!confirmar) { confirmar = true; pintar(true); relojBingo = setTimeout(() => { confirmar = false; pintar(true); }, 4000); return; }
    clearTimeout(relojBingo); confirmar = false;
    const s = (l.find(([, id]) => revisar(id, bs, r.modo)) || l[0])[0];
    esperando = { previo: S.ver ? S.ver.n : undefined, desde: Date.now() }; pintar(true);
    try { await net.guardar({ ["reclamos/" + S.pid]: { s, t: net.ts, g: gidDe(r) } }); } catch { esperando = null; avisar("No se pudo cantar. Intenta otra vez.", true); }
    pulsar();
  }
  function juegoHTML(r) {
    const l = mias(), bs = aBolas(r.bolas), gs = ganadoresDe(S.gan), gane = gs.some(g => g.pid === S.pid), campeon = gs.length > 1 && gs.every(g => g.desempate) ? [...gs].sort((a, b) => b.desempate - a.desempate)[0] : null, vivo = r.estado !== "fin", auto = r.ayuda === "auto", manual = r.ayuda === "manual";
    const castigo = Math.max(0, ((S.ver && S.ver.hasta) || 0) - (r.total || 0)), cerca = !manual && vivo && l.length ? Math.min(...l.map(([, id]) => faltan(id, bs, r.modo))) : 9;
    const lleno = !gane && r.estado === "revision" && r.cupo && gs.length >= r.cupo;
    const boton = lleno ? "Ya hay ganador" : gane ? "¡Bingo válido!" : esperando ? "Revisando tu tabla…" : castigo ? `No era bingo: espera ${castigo} ${castigo > 1 ? "bolas" : "bola"}` : confirmar ? "Toca otra vez para confirmar" : "¡BINGO!";
    return `<main>${gs.length ? `<div class="gano">${campeon ? `<b>Desempate:</b> gana ${esc(campeon.nombre)} con el ${campeon.desempate}` : gane ? "<b>¡Ganaste!</b> Acércate con tu celular por el premio." : `<b>¡Bingo!</b> ${gs.map(g => `${esc(g.nombre)} (tabla ${numTabla(g.tabla)})`).join(", ")}`}</div>` : ""}
      <div class="ultima">${bola(r.ultima)}<div><p class="frase">${r.ultima ? esc(r.frase || enLa(r.ultima)) : "Atentos, ya empieza"}</p><p class="antes">${bs.slice(-6, -1).reverse().map(n => `<i>${letra(n)}${n}</i>`).join("")}</p><small>${bs.length} de 90 bolas</small></div></div>
      ${!gane && cerca === 0 && !lleno ? `<p class="cerca ya">¡Lo tienes completo! Canta bingo</p>` : cerca === 1 ? `<p class="cerca">¡Te falta un solo número!</p>` : ""}
      ${l.length ? `<div class="juego">${l.map(([, id]) => tablaHTML(id, { tocar: vivo && !auto, marcas: auto ? bs : marcas(id), pista: r.ayuda === "pista" && vivo && !gane ? bs : [], gana: !vivo || gane ? revisar(id, bs, r.modo) : null })).join("")}</div>` : `<p class="caja">La ronda ya empezó. Podrás elegir tabla en la siguiente, no te vayas.</p>`}${metaHTML(r)}
      ${bs.length ? `<details><summary>Todas las bolas que han salido</summary>${tableroHTML(bs, r.ultima)}</details>` : ""}</main>
      ${l.length && vivo ? `<footer><button id="bingo" class="${confirmar ? "seguro" : cerca === 0 && !lleno ? "late" : ""}" ${castigo || gane || esperando || lleno ? "disabled" : ""}>${boton}</button></footer>` : ""}`;
  }
  const metaHTML = r => `<p class="meta"><b>Ronda ${r.n}: ${MODOS[r.modo].nombre}</b> ${esc(MODOS[r.modo].ayuda)}${r.premio ? `<br>Premio: ${esc(r.premio)}` : ""}</p>`;
  function pintar(ya) {
    if (!listo) return;
    if (!S.pid) { firma = ""; return pintarEntrada(); }
    const r = S.ronda, f = JSON.stringify([S.nombre, S.linea, r, S.mias, S.gan, S.ver, !!esperando]);
    if (!ya && f === firma) { ocupadas(); return; }
    // No redibujar mientras el selector de número está abierto.
    if (!ya && document.activeElement?.id === "suerte" && r?.estado === "sala") { ocupadas(); return; }
    firma = f;
    const x = $(".carrusel")?.scrollLeft || 0, y = $(".rejilla")?.scrollTop || 0, abierto = $("details")?.open;
    const cab = `<header class="barra"><b>${esc(S.nombre)}</b><span class="est ${r ? r.estado : ""}">${!S.linea ? "Sin conexión" : r ? ESTADOS[r.estado] : "Esperando"}</span></header>`;
    app.innerHTML = cab + (!r ? `<main><div class="caja"><h2>Ya estás dentro</h2><p>Deja esta página abierta. La primera ronda aparecerá aquí sola.</p></div><button class="linea" id="nosoy">No soy ${esc(S.nombre)}</button></main>` : r.estado === "sala" ? `<main>${metaHTML(r)}${salaHTML(r)}</main>` : juegoHTML(r));
    if ($(".carrusel")) $(".carrusel").scrollLeft = x; if ($(".rejilla")) $(".rejilla").scrollTop = y; if (abierto && $("details")) $("details").open = true;
    ocupadas();
  }

  app.addEventListener("input", e => { if (e.target.id === "busca") pintarNombres(); });
  app.addEventListener("change", e => { if (e.target.id === "suerte") { S.suerte = e.target.value; e.target.blur(); barajar(); pintar(true); if ($(".carrusel")) $(".carrusel").scrollLeft = 0; } });
  app.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "fsoy") entrar($("#clave").value.trim().toUpperCase()); });
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.soy) { S.eligiendo = { pid: d.soy, nombre: S.gente[d.soy].nombre }; pintarEntrada(); scrollTo(0, 0); }
    else if (b.id === "atras") { S.eligiendo = null; pintarEntrada(); }
    else if (b.id === "nosoy") salir();
    else if (d.tomar) tomar(d.tomar);
    else if (d.ver) { S.oferta = [d.ver, ...S.oferta.filter(x => x !== d.ver)].slice(0, 6); pintar(true); $(".carrusel").scrollLeft = 0; $(".carrusel").scrollIntoView({ block: "center" }); }
    else if (b.id === "azar") { const l = libres(); l.length ? tomar(l[azarSeguro(l.length)]) : avisar("Ya no quedan tablas libres.", true); }
    else if (b.id === "otras") { barajar(); pintar(true); $(".carrusel").scrollLeft = 0; }
    else if (b.id === "todas") { S.todas = !S.todas; pintar(true); }
    else if (d.soltar) soltar(d.soltar);
    else if (b.id === "bingo") cantarBingo();
    else if (d.n) {
      const n = Number(d.n), id = b.closest(".tabla").dataset.t, m = marcas(id);
      if (!m.includes(n) && !aBolas(S.ronda.bolas).includes(n)) { b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 350); return avisar(`El ${n} todavía no sale.`, true); }
      try { localStorage.setItem(claveM(id), JSON.stringify(m.includes(n) ? m.filter(x => x !== n) : [...m, n])); } catch {}
      navigator.vibrate?.(25); pintar(true);
    }
  });
  const pulsar = ciclo(consultar, 1400, (x, e) => { if (!x && e && (e.estado === 401 || e.estado === 403)) avisar("Firebase rechazó la consulta. Revisa que las reglas estén publicadas.", true); if (S.linea !== x) { S.linea = x; if (listo) pintar(); else if (!x) app.innerHTML = `<p class="espera">Sin conexión. Reintentando…</p>`; } });
  // Mantiene encendida la pantalla del celular, donde el navegador lo permita.
  const despierta = () => navigator.wakeLock && document.visibilityState === "visible" && navigator.wakeLock.request("screen").catch(() => {});
  document.addEventListener("visibilitychange", despierta); document.addEventListener("click", despierta, { once: true });
}

// Vista del público: comprar, ver el boleto y jugar con una o varias tablas a la vez.
async function vistaJugador(net) {
  document.body.className = "jugador";
  const GUARDA = "bingo-sol-boletos", deEnlace = (location.hash.match(/^#b-(.+)$/) || ["", ""])[1].split(".").map(limpiarCodigo).filter(Boolean);
  const S = { cods: [...new Set([...deEnlace, ...leerJSON(GUARDA, []).map(limpiarCodigo).filter(Boolean)])], bol: {}, ev: null, ronda: null, tab: {}, ver: {}, gan: {}, linea: true, comprar: false, paso: "elige", carro: [], suerte: "" };
  let visto = null, listo = false, vuelta = 0, confirmar = false, relojBingo, ocupado = false, esperando = null, firma = "", gvVisto = "", actual = 0;
  const nube = document.createElement("div"); nube.id = "nube"; nube.setAttribute("role", "status"); nube.setAttribute("aria-live", "assertive"); document.body.append(nube);
  let relojNube;
  const recordar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(S.cods)); } catch {} };
  const ESTADOS = { sala: "Por empezar", jugando: "En juego", pausa: "En pausa", revision: "Revisando un bingo", fin: "Ronda terminada" };
  // Lo marcado vale para todas las tablas: tocar un número en una lo marca en las demás que lo tengan.
  const claveM = () => `bingo-sol-m-${S.ronda.id}`, marcas = () => leerJSON(claveM(), []);
  const todas = () => S.cods.flatMap(v => tablasDe(S.bol[v]).map(id => ({ id, v })));
  const mias = () => todas().filter(x => juega(S.bol[x.v], x.id, S.ronda));
  const precio = () => Number(S.ev.precio) || 0, nombre = () => (S.bol[S.cods[0]] || {}).n || "";
  const vistaJ = n => { const g = localStorage.getItem("bingo-sol-vista"); return n < 2 ? "una" : g === "una" || g === "juntas" ? g : n === 2 ? "juntas" : "una"; };
  const seMarca = r => r.ayuda === "auto" || (r.ayuda !== "manual" && localStorage.getItem("bingo-sol-auto") === "1");
  const enTienda = () => S.comprar || !S.cods.length;

  // ---------- Consulta periódica ----------
  async function leerBoletos() {
    for (const v of [...S.cods]) {
      const b = await net.leer("boletos/" + v);
      if (b) S.bol[v] = b; else { S.cods = S.cods.filter(x => x !== v); if (S.bol[v] || deEnlace.includes(v)) avisar("Un boleto fue liberado o su código no existe. Avisa a quien organiza.", true); delete S.bol[v]; }
    }
    recordar();
  }
  async function consultar() {
    vuelta++;
    if (!S.ev || vuelta % 10 === 0) S.ev = { ...EVENTO0, ...(await net.leer("evento") || {}) };
    const debe = todas().some(x => !pagada(S.bol[x.v], x.id));
    if (S.cods.length && (!listo || vuelta % (debe ? 4 : 14) === 0)) await leerBoletos();
    if (enTienda()) { if (!listo || vuelta % 3 === 0 || !Object.keys(S.tab).length) S.tab = await net.leer("tablas") || {}; quitarTomadas(); if (!S.cods.length) { listo = true; return pintar(); } }
    const antes = S.ronda, r = await net.leer("ronda");
    const nueva = r && (!antes || antes.id !== r.id), etapa = r && antes && antes.id === r.id && gidDe(antes) !== gidDe(r);
    if (nueva || etapa) {
      $("#triunfo")?.remove(); S.gan = {}; gvVisto = ""; esperando = null; confirmar = false;
      if (antes) await leerBoletos(); S.ver = {}; for (const v of S.cods) S.ver[v] = await net.leer("veredictos/" + v);
      if (etapa) { avisar(`Ahora vamos por ${MODOS[r.modo].nombre.toLowerCase()}. Sigue con ${todas().length > 1 ? "tus mismas tablas" : "tu misma tabla"}.`); navigator.vibrate?.([60, 60, 60]); }
    }
    if (r && r.gv && gvVisto !== gidDe(r) + r.gv) { S.gan = await net.leer("ganadores/" + gidDe(r)) || {}; gvVisto = gidDe(r) + r.gv; }
    if (esperando) {
      const v = await net.leer("veredictos/" + esperando.v);
      if (v && v.n !== esperando.previo) { S.ver[esperando.v] = v; esperando = null; if (!v.ok) avisar(v.tarde ? "¡Tu tabla era bingo! Pero alguien cantó primero." : "Ninguna de tus tablas completa todavía el bingo.", true); }
      else if (Date.now() - esperando.desde > 15000) { esperando = null; avisar("El control no respondió. Levanta la mano y avisa.", true); }
    }
    S.ronda = r; listo = true;
    if (vuelta % 40 === 1 || nueva) S.cods.filter(v => S.bol[v].p).forEach(v => net.guardar({ ["presentes/" + v]: net.ts }).catch(() => {}));
    if (r && r.estado !== "sala" && ganadas().length) festejar();
    if (r) {
      const antesV = visto; visto = { id: r.id, total: r.total || 0, frase: r.frase || "" };
      if (antesV && r.ultima && r.estado !== "fin" && !enTienda() && mias().length) {
        const desde = antesV.id === r.id ? antesV.total : 0;
        if (visto.total > desde) burbuja(r, aBolas(r.bolas).slice(desde, -1));
        else if (visto.frase && visto.frase !== antesV.frase) burbuja(r, [], true);
      }
    }
    pintar();
  }
  const ganadas = () => todas().filter(x => S.gan[x.id]).map(x => x.id);
  let festejado = "";
  function festejar() {
    const r = S.ronda, l = ganadas(), k = gidDe(r) + l.join(); if (festejado === k) return; festejado = k; nube.className = "";
    const d = document.createElement("div"); d.id = "triunfo"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Ganaste");
    d.innerHTML = `${ESTRELLA}<h2>¡Bingo!</h2><p><b>${esc(S.gan[l[0]].nombre)}</b></p>${tablaHTML(l[0], { marcas: aBolas(r.bolas), gana: revisar(l[0], aBolas(r.bolas), S.gan[l[0]].modo || r.modo) })}<p>${r.premio ? "Premio: " + esc(r.premio) : "Muestra esta pantalla para recibir tu premio."}</p><button class="oro">Volver al juego</button>`;
    d.querySelector("button").onclick = () => d.remove(); document.body.append(d); d.querySelector("button").focus({ preventScroll: true });
    confeti(); navigator.vibrate?.([200, 100, 200, 100, 400]);
  }

  // ---------- Nube con la bola recién cantada ----------
  function burbuja(r, perdidas = [], soloDicho) {
    const l = mias(), tengo = r.ayuda !== "manual" ? l.filter(x => TABLAS[x.id].includes(r.ultima)).map(x => x.id) : [];
    const esc2 = r.frase && r.anim ? escenaHTML(r.anim) : "", solo = seMarca(r);
    const texto = !tengo.length ? "" : l.length > 1 ? `¡Está en la ${tengo.length > 4 ? numTabla(tengo[0]) + " y " + (tengo.length - 1) + " más" : numeros(tengo)}!` : `¡Lo tienes${solo ? "!" : ", márcalo!"}`;
    nube.innerHTML = `<div class="nb ${esc2 ? "anim" : ""}">${bola(r.ultima, "n")}${esc2}<div><p class="frase">${esc(r.frase || enLa(r.ultima))}</p>${texto ? `<p class="si">${texto}</p>` : ""}${perdidas.length ? `<p class="per2">También ${perdidas.length > 1 ? "salieron" : "salió"} ${perdidas.slice(-4).map(n => letra(n) + n).join(", ")}</p>` : ""}</div></div>`;
    nube.className = ""; void nube.offsetWidth; nube.className = soloDicho ? "ver suave" : "ver";
    if (!soloDicho) navigator.vibrate?.(tengo.length ? [90, 60, 90] : 60);
    clearTimeout(relojNube); relojNube = setTimeout(() => nube.className = "", esc2 ? 5000 : l.length > 1 ? 3000 : 4200);
  }

  // ---------- Comprar ----------
  const libres = () => Object.keys(TABLAS).filter(t => !S.tab[t] && !S.carro.includes(t));
  function quitarTomadas() {
    const ya = S.carro.filter(t => S.tab[t]); if (!ya.length || ocupado) return;
    S.carro = S.carro.filter(t => !S.tab[t]); avisar(`La ${numeros(ya)} se acaba de ocupar. Elige otra.`, true); if (!S.carro.length) S.paso = "elige"; pintar(true);
  }
  function poner1(id) {
    if (S.carro.includes(id)) S.carro = S.carro.filter(x => x !== id);
    else if (S.carro.length >= MAX_PEDIDO) return avisar(`Puedes separar hasta ${MAX_PEDIDO} tablas por pedido.`, true);
    else if (S.tab[id]) return avisar("Esa tabla ya está ocupada.", true);
    else S.carro.push(id);
    pintar(true);
  }
  const tengoCodigo = () => `<form id="fcod" class="caja"><label for="cod">¿Ya tienes tu boleto? Escribe el código</label><div class="fila junta"><input id="cod" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="ABCD-2345"><button>Entrar</button></div></form>`;
  function tiendaHTML() {
    const ev = S.ev, l = S.carro, n = l.length, abierta = ventaAbierta(ev), quedan = TOTAL_TABLAS - Object.keys(S.tab).length;
    const cab = `<header class="portada">${LUCES}<p>${esc(CFG.institucion)}</p><h1>${esc(ev.nombre)}</h1>${ev.cuando ? `<p class="cuando">${esc(ev.cuando)}</p>` : ""}<p class="precio"><b>${plata(precio())}</b> cada tabla, válida para todas las rondas</p>${metaBarra(ev)}</header>`;
    const volver = S.cods.length ? `<button class="linea" id="volver">Volver a mis tablas</button>` : "";
    if (!abierta) return `${cab}<main><div class="caja"><h2>La venta por este enlace está cerrada</h2><p>${ev.wa ? "Escríbele a quien organiza para saber si quedan tablas." : "Consulta con quien organiza el bingo."}</p>${ev.wa ? `<a class="btn wa" href="${esc(waLink(ev.wa, `Hola, quiero comprar tablas para el ${ev.nombre}.`))}" target="_blank" rel="noopener">Escribir por WhatsApp</a>` : ""}</div>${tengoCodigo()}${volver}</main>`;
    if (S.paso === "datos") return `${cab}<main><form id="fdatos" class="caja"><h2>${cuantas(n)}: ${plata(n * precio())}</h2><p>${n > 1 ? "Números" : "Número"} ${numeros([...l].sort())}</p>
      <label for="nom">Nombre y apellido</label><input id="nom" maxlength="60" autocomplete="name" required minlength="3"><label for="tel">Tu WhatsApp</label><input id="tel" type="tel" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="099 123 4567" required>
      <p class="nota">Tu número solo lo ve quien organiza. Si ganas, se anuncia tu nombre.</p><button class="oro">Separar ${n > 1 ? "mis tablas" : "mi tabla"}</button><button type="button" class="linea" id="atras">Cambiar las tablas</button></form></main>`;
    return `${cab}<main>${S.cods.length ? volver : ""}<section><h2>Elige tus tablas</h2><p>Toca los números que quieras. Quedan ${quedan} libres.</p>
      ${n ? `<div class="elegidas">${l.map(id => `<div>${tablaHTML(id)}<button class="linea" data-pon="${id}">Quitar</button></div>`).join("")}</div>` : ""}
      <div class="fila"><button id="azar" class="${n ? "" : "oro"}">${n ? "Agregar otra al azar" : "Dame una al azar"}</button><label class="suerte">Que tenga el<select id="suerte"><option value="">que sea</option>${Array.from({ length: 90 }, (_, i) => `<option ${S.suerte == i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label></div>
      <div class="rejilla larga">${Object.keys(TABLAS).filter(id => !S.suerte || TABLAS[id].includes(Number(S.suerte))).map(id => `<button data-pon="${id}" class="${l.includes(id) ? "mia" : ""}" aria-pressed="${l.includes(id)}">${numTabla(id)}</button>`).join("")}</div></section>
      ${S.cods.length ? "" : tengoCodigo()}</main>${n ? `<footer><button class="oro" id="seguir">${cuantas(n)}, ${plata(n * precio())}. Continuar</button></footer>` : ""}`;
  }
  async function separar(n, tel) {
    if (ocupado) return; ocupado = true; const v = codigoNuevo(), l = [...S.carro].sort(), c = {};
    const b = { n, ts: net.ts, t: {} }; l.forEach((id, i) => { b.t[SLOTS[i]] = id; c["duenos/" + id] = { v, s: SLOTS[i] }; c["tablas/" + id] = "s"; });
    c["boletos/" + v] = b; c["contactos/" + v] = { tel };
    const btn = $("#fdatos .oro"); if (btn) { btn.disabled = true; btn.textContent = "Separando…"; }
    try {
      await net.guardar(c); await quedo(v);
    } catch (e) {
      console.warn(e); let ya = null; try { ya = await net.leer("boletos/" + v); } catch {}
      if (ya) await quedo(v); // se guardó, pero la respuesta no llegó
      else {
        S.tab = await net.leer("tablas").catch(() => S.tab) || {}; S.ev = { ...EVENTO0, ...(await net.leer("evento").catch(() => S.ev) || {}) }; const tomada = S.carro.some(t => S.tab[t]);
        ocupado = false; if (tomada) quitarTomadas(); else avisar(e.estado === 401 || e.estado === 403 ? "No se pudo separar. Puede que la venta se haya cerrado." : "No se guardó. Revisa tu internet e intenta otra vez.", true);
        if (btn) { btn.disabled = false; btn.textContent = "Separar"; }
      }
    }
    ocupado = false;
  }
  async function quedo(v) { S.bol[v] = await net.leer("boletos/" + v); S.cods.push(v); recordar(); history.replaceState(null, "", "#b-" + S.cods.join(".")); S.carro = []; S.paso = "elige"; S.comprar = false; ocupado = false; avisar("¡Listo! Tus tablas están separadas"); pintar(true); scrollTo(0, 0); }

  // ---------- Mi boleto, antes de jugar ----------
  function boletoHTML() {
    const ev = S.ev, r = S.ronda, l = todas(), sin = l.filter(x => !pagada(S.bol[x.v], x.id)), espera = r && r.estado !== "sala" && r.estado !== "fin" ? l.filter(x => pagada(S.bol[x.v], x.id) && !juega(S.bol[x.v], x.id, r)) : [];
    const debe = sin.length * precio(), msj = `Hola, soy ${nombre()}. Separé ${sin.length > 1 ? "las tablas" : "la tabla"} ${numeros(sin.map(x => x.id))} del ${ev.nombre}. Total: ${plata(debe)}.`;
    return `<main>${sin.length ? `<div class="caja debe"><h2>Falta tu pago: ${plata(debe)}</h2><p>${sin.length > 1 ? "Las tablas" : "La tabla"} ${numeros(sin.map(x => x.id))} ${sin.length > 1 ? "están separadas" : "está separada"} a tu nombre. Cuando se confirme el pago, ${sin.length > 1 ? "se activan solas" : "se activa sola"} aquí.</p>${ev.pago ? `<p class="comopago">${esc(ev.pago)}</p>` : ""}${ev.wa ? `<a class="btn wa" href="${esc(waLink(ev.wa, msj))}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : ""}</div>`
      : espera.length === l.length && espera.length ? `<div class="caja"><h2>Entras en la próxima ronda</h2><p>Pagaste con la ronda ya empezada. No cierres esta página: aquí mismo aparecerá.</p></div>`
      : `<div class="caja lista"><h2>¡Todo listo, ${esc(nombre().split(" ")[0])}!</h2><p>${r && r.estado === "sala" ? "La ronda está por empezar. Deja esta página abierta." : `Abre este mismo enlace${ev.cuando ? ": " + esc(ev.cuando) : " el día del bingo"}. El juego aparece aquí solo.`}</p></div>`}
      ${r && r.estado === "sala" ? metaHTML(r) : ""}
      <section class="elegidas mis">${l.map(x => `<div>${tablaHTML(x.id)}<span class="sello ${pagada(S.bol[x.v], x.id) ? "ok" : ""}">${pagada(S.bol[x.v], x.id) ? "Pagada" : "Falta el pago"}</span></div>`).join("")}</section>
      <div class="caja"><h3>Guarda tu enlace</h3><p>Con él entras desde cualquier celular. No lo publiques: quien lo tenga puede ver y jugar tus tablas.</p><p class="codg">${S.cods.map(verCodigo).join("<br>")}</p><div class="fila"><button id="copiarB">Copiar mi enlace</button><a class="btn" href="https://wa.me/?text=${encodeURIComponent(`Mis tablas del ${ev.nombre} (${numeros(l.map(x => x.id))}): ${enlaceBoleto(S.cods)}`)}" target="_blank" rel="noopener">Enviármelo por WhatsApp</a></div></div>
      ${ventaAbierta(ev) ? `<button id="mas">Comprar más tablas</button>` : ""}
      <details><summary>Agregar otro boleto o quitar uno</summary><div class="caja">${tengoCodigo().replace(/ class="caja"/, "").replace("¿Ya tienes tu boleto? Escribe el código", "Jugar también con otro boleto")}
        ${S.cods.map(v => { const b = S.bol[v], ts = tablasDe(b); return `<div class="fila"><span>${esc(b.n)}: ${numeros(ts)}</span><button class="linea" data-olvida="${v}">Quitar de este celular</button>${b.p ? "" : `<button class="linea" data-cancela="${v}">Cancelar esta separación</button>`}</div>`; }).join("")}</div></details></main>`;
  }

  // ---------- Juego ----------
  // Se canta con el boleto que tiene la tabla completa; si ninguna está completa, con la más cercana.
  const objetivo = () => { const r = S.ronda, bs = aBolas(r.bolas); return mias().map(x => ({ ...x, f: faltan(x.id, bs, r.modo) })).sort((a, b) => a.f - b.f)[0]; };
  async function cantarBingo() {
    const r = S.ronda, x = objetivo(); if (!x || esperando) return;
    if (!confirmar) { confirmar = true; pintar(true); relojBingo = setTimeout(() => { confirmar = false; pintar(true); }, 4000); return; }
    clearTimeout(relojBingo); confirmar = false;
    esperando = { v: x.v, previo: S.ver[x.v] ? S.ver[x.v].n : undefined, desde: Date.now() }; pintar(true);
    try { await net.guardar({ ["reclamos/" + x.v]: { t: net.ts, g: gidDe(r) } }); } catch (e) { esperando = null; avisar(e.estado === 401 ? "No se pudo cantar. Espera un momento e intenta otra vez." : "No se pudo cantar. Revisa tu internet.", true); }
    pulsar();
  }
  function juegoHTML(r) {
    const l = mias(), bs = aBolas(r.bolas), gs = ganadoresDe(S.gan), mg = ganadas(), gane = mg.length > 0, campeon = gs.length > 1 && gs.every(g => g.desempate) ? [...gs].sort((a, b) => b.desempate - a.desempate)[0] : null;
    const vivo = r.estado !== "fin", solo = seMarca(r), manual = r.ayuda === "manual", obj = objetivo(), v0 = S.ver[obj.v], castigo = Math.max(0, ((v0 && v0.hasta) || 0) - (r.total || 0));
    const f = Object.fromEntries(l.map(x => [x.id, faltan(x.id, bs, r.modo)])), cerca = !manual && vivo ? Math.min(...Object.values(f)) : 9, cercanas = l.filter(x => f[x.id] === cerca).map(x => x.id);
    const lleno = !gane && r.estado === "revision" && r.cupo && gs.length >= r.cupo, varias = l.length > 1, modo = vistaJ(l.length), mk = solo ? bs : marcas(), fuera = todas().length - l.length;
    const boton = lleno ? "Ya hay ganador" : gane ? "¡Bingo válido!" : esperando ? "Revisando tus tablas…" : castigo ? `No era bingo: espera ${castigo} ${castigo > 1 ? "bolas" : "bola"}` : confirmar ? "Toca otra vez para confirmar" : "¡BINGO!";
    const t = x => tablaHTML(x.id, { tocar: vivo && !solo, marcas: mk, pista: !manual && !solo && vivo && !gane ? bs : [], gana: !vivo || mg.includes(x.id) ? revisar(x.id, bs, r.modo) : null });
    const ficha = (x, i) => `<button data-ir="${i}" class="${!manual && vivo && f[x.id] <= 1 ? "cer" : ""}"><b>${numTabla(x.id)}</b>${manual ? "" : `<small>${f[x.id] ? "faltan " + f[x.id] : "¡completa!"}</small>`}</button>`;
    return `<main class="${varias ? "varias" : ""}">${gs.length ? `<div class="gano">${campeon ? `<b>Desempate:</b> gana ${esc(campeon.nombre)} con el ${campeon.desempate}` : gane ? `<b>¡Ganaste con la ${numeros(mg)}!</b> Acércate con tu celular por el premio.` : `<b>¡Bingo!</b> ${gs.map(g => `${esc(g.nombre)} (tabla ${numTabla(g.tabla)})`).join(", ")}`}</div>` : ""}
      <div class="ultima">${bola(r.ultima)}<div><p class="frase">${r.ultima ? esc(r.frase || enLa(r.ultima)) : "Atentos, ya empieza"}</p><p class="antes">${bs.slice(-6, -1).reverse().map(n => `<i>${letra(n)}${n}</i>`).join("")}</p><small>${bs.length} de 90 bolas. ${MODOS[r.modo].nombre}</small></div></div>
      ${!gane && cerca === 0 && !lleno ? `<p class="cerca ya">¡${varias ? `La ${numeros(cercanas)} está completa` : "Lo tienes completo"}! Canta bingo</p>` : cerca === 1 ? `<p class="cerca">¡${varias ? `A la ${cercanas.length > 3 ? "de abajo" : numeros(cercanas)} le falta` : "Te falta"} un solo número!</p>` : ""}
      ${modo === "juntas" ? `<div class="juntas n${Math.min(l.length, 3)}">${l.map(t).join("")}</div>` : varias ? `<div class="fichas">${l.map(ficha).join("")}</div><div class="carrusel pase">${l.map(x => `<div>${t(x)}</div>`).join("")}</div>` : `<div class="juego">${l.map(t).join("")}</div>`}
      ${varias ? `<div class="cambia" role="radiogroup" aria-label="Cómo ver tus tablas"><button role="radio" data-vista="juntas" aria-checked="${modo === "juntas"}">Todas a la vez</button><button role="radio" data-vista="una" aria-checked="${modo === "una"}">De una en una</button></div>` : ""}
      ${r.ayuda === "pista" && vivo ? `<label class="chk"><input type="checkbox" id="autom" ${solo ? "checked" : ""}> Marcar mis números automáticamente</label>` : ""}
      ${fuera ? `<p class="nota">${fuera === 1 ? "Una tabla tuya no juega" : `${fuera} tablas tuyas no juegan`} esta ronda, por falta de pago o porque se ${fuera === 1 ? "pagó" : "pagaron"} con la ronda empezada.</p>` : ""}${metaHTML(r)}
      ${bs.length ? `<details><summary>Todas las bolas que han salido</summary>${tableroHTML(bs, r.ultima)}</details>` : ""}${!vivo ? `<button id="verB">Ver mi boleto</button>` : ""}</main>
      ${vivo ? `<footer><button id="bingo" class="${confirmar ? "seguro" : cerca === 0 && !lleno ? "late" : ""}" ${castigo || gane || esperando || lleno ? "disabled" : ""}>${boton}</button></footer>` : ""}`;
  }
  const metaHTML = r => `<p class="meta"><b>Ronda ${r.n}: ${MODOS[r.modo].nombre}</b> ${esc(MODOS[r.modo].ayuda)}${r.premio ? `<br>Premio: ${esc(r.premio)}` : ""}</p>`;
  const ocupadas = () => $$(".rejilla [data-pon]").forEach(b => b.disabled = !!S.tab[b.dataset.pon]);
  let verBoleto = "";
  function pintar(ya) {
    if (!listo) return;
    const r = S.ronda, tienda = enTienda(), juego = !tienda && r && r.estado !== "sala" && mias().length > 0 && verBoleto !== r.id + r.estado;
    if (tienda && S.paso === "datos" && $("#fdatos") && !ya) return;
    const f = tienda ? JSON.stringify(["T", S.paso, S.ev, S.carro, S.suerte, S.cods, Object.keys(S.tab).length]) : JSON.stringify([S.ev, S.linea, juego, r, S.bol, S.gan, S.ver, !!esperando]);
    if (!ya && f === firma) return;
    // No redibujar mientras se escribe o hay un selector abierto.
    if (!ya && /^(INPUT|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "checkbox" && !juego) { if (tienda) ocupadas(); return; }
    const cod = $("#cod")?.value, x = $(".carrusel")?.scrollLeft || 0, y = $(".rejilla")?.scrollTop || 0, abierto = $("details")?.open; firma = f;
    app.innerHTML = tienda ? tiendaHTML() : `<header class="barra"><b>${esc(nombre())}</b><span class="est ${r ? r.estado : ""}">${!S.linea ? "Sin conexión" : r ? ESTADOS[r.estado] : cuantas(todas().length)}</span></header>` + (juego ? juegoHTML(r) : boletoHTML());
    if (cod && $("#cod")) $("#cod").value = cod;
    if ($(".carrusel")) { $(".carrusel").scrollLeft = x; $(".carrusel").addEventListener("scroll", fichaActual, { passive: true }); fichaActual(); } if ($(".rejilla")) $(".rejilla").scrollTop = y; if (abierto && $("details")) $("details").open = true;
    if (tienda) ocupadas();
  }
  function fichaActual() { const c = $(".pase"); if (!c) return; actual = Math.round(c.scrollLeft / Math.max(1, (c.scrollWidth - c.clientWidth) / Math.max(1, c.children.length - 1))); $$("[data-ir]").forEach((b, i) => b.classList.toggle("act", i === actual)); }

  app.addEventListener("change", e => {
    if (e.target.id === "suerte") { S.suerte = e.target.value; e.target.blur(); pintar(true); if ($(".rejilla")) $(".rejilla").scrollTop = 0; }
    else if (e.target.id === "autom") { localStorage.setItem("bingo-sol-auto", e.target.checked ? "1" : "0"); if (!e.target.checked) localStorage.setItem(claveM(), JSON.stringify(aBolas(S.ronda.bolas))); pintar(true); }
  });
  app.addEventListener("submit", async e => {
    e.preventDefault();
    if (e.target.id === "fdatos") {
      const n = $("#nom").value.replace(/\s+/g, " ").trim(), tel = $("#tel").value.trim();
      if (n.length < 3) return avisar("Escribe tu nombre y apellido.", true); if (waNumero(tel).length < 9) return avisar("Revisa tu número de WhatsApp.", true);
      return separar(n, tel);
    }
    if (e.target.id === "fcod") {
      const v = limpiarCodigo($("#cod").value); if (!v) return avisar("El código tiene 8 letras y números.", true);
      try { const b = await net.leer("boletos/" + v); if (!b) return avisar("No existe un boleto con ese código.", true); document.activeElement?.blur(); if (!S.cods.includes(v)) S.cods.push(v); S.bol[v] = b; S.comprar = false; S.ver = {}; recordar(); history.replaceState(null, "", "#b-" + S.cods.join(".")); pintar(true); scrollTo(0, 0); pulsar(); } catch { avisar("Sin conexión. Intenta otra vez.", true); }
    }
  });
  app.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.pon) poner1(d.pon);
    else if (b.id === "azar") { const n = Number(S.suerte), l = libres().filter(t => !n || TABLAS[t].includes(n)); l.length ? poner1(l[azarSeguro(l.length)]) : avisar("No quedan tablas libres con ese número.", true); }
    else if (b.id === "seguir") { S.paso = "datos"; pintar(true); scrollTo(0, 0); $("#nom")?.focus(); }
    else if (b.id === "atras") { S.paso = "elige"; pintar(true); }
    else if (b.id === "mas") { S.comprar = true; S.tab = {}; try { S.tab = await net.leer("tablas") || {}; } catch {} pintar(true); scrollTo(0, 0); }
    else if (b.id === "volver") { S.comprar = false; S.paso = "elige"; S.carro = []; pintar(true); scrollTo(0, 0); }
    else if (b.id === "copiarB") copiarTexto(enlaceBoleto(S.cods));
    else if (b.id === "verB") { verBoleto = S.ronda.id + S.ronda.estado; pintar(true); scrollTo(0, 0); }
    else if (d.olvida) { if (!confirm("¿Quitar este boleto de este celular? Seguirá siendo válido: podrás volver con su código " + verCodigo(d.olvida) + ".")) return; S.cods = S.cods.filter(x => x !== d.olvida); delete S.bol[d.olvida]; recordar(); history.replaceState(null, "", S.cods.length ? "#b-" + S.cods.join(".") : location.pathname + location.search); pintar(true); pulsar(); }
    else if (d.cancela) {
      const v = d.cancela, c = { ["boletos/" + v]: null, ["contactos/" + v]: null }; if (!confirm(`¿Cancelar la separación de ${numeros(tablasDe(S.bol[v]))}? Quedarán libres para otra persona.`)) return;
      tablasDe(S.bol[v]).forEach(t => { c["duenos/" + t] = null; c["tablas/" + t] = null; });
      try { await net.guardar(c); S.cods = S.cods.filter(x => x !== v); delete S.bol[v]; S.tab = {}; recordar(); history.replaceState(null, "", S.cods.length ? "#b-" + S.cods.join(".") : location.pathname + location.search); avisar("Separación cancelada"); pintar(true); pulsar(); } catch { avisar("No se pudo cancelar. Escribe a quien organiza.", true); }
    }
    else if (d.vista) { localStorage.setItem("bingo-sol-vista", d.vista); pintar(true); }
    else if (d.ir) { const c = $(".pase"); c.scrollTo({ left: (c.scrollWidth - c.clientWidth) / Math.max(1, c.children.length - 1) * Number(d.ir), behavior: quieto ? "auto" : "smooth" }); }
    else if (b.id === "bingo") cantarBingo();
    else if (d.n) {
      const n = Number(d.n), m = marcas();
      if (!m.includes(n) && !aBolas(S.ronda.bolas).includes(n)) { b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 350); return avisar(`El ${n} todavía no sale.`, true); }
      try { localStorage.setItem(claveM(), JSON.stringify(m.includes(n) ? m.filter(x => x !== n) : [...m, n])); } catch {}
      navigator.vibrate?.(25); pintar(true);
    }
  });
  const pulsar = ciclo(consultar, 1400, (x, e) => { if (!x && e && (e.estado === 401 || e.estado === 403)) avisar("Firebase rechazó la consulta. Avisa a quien organiza.", true); if (S.linea !== x) { S.linea = x; if (listo) pintar(); else if (!x) app.innerHTML = `<p class="espera">Sin conexión. Reintentando…</p>`; } });
  // Mantiene encendida la pantalla del celular, donde el navegador lo permita.
  const despierta = () => navigator.wakeLock && document.visibilityState === "visible" && navigator.wakeLock.request("screen").catch(() => {});
  document.addEventListener("visibilitychange", despierta); document.addEventListener("click", despierta, { once: true });
}

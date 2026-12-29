const ESTILO_VOZ = "Voz de hombre latinoamericano de unos 60 años, locutor de radio y animador de bingos de barrio. Acento latino neutro con calidez andina, voz grave, algo ronca, alegre y pícara, dicción muy clara. Dice la letra con fuerza, la frase con gracia y remata el número con energía, alargando un poco la última palabra. Ritmo pausado. Entre una línea y la siguiente deja una pausa de silencio total de 3 segundos. Dentro de una misma línea no hace pausas mayores a medio segundo. Sin música, sin efectos, sin risas y sin agregar ni omitir palabras.";
const YO = (() => { let y = localStorage.getItem("bingo-sol-equipo"); if (!y) try { localStorage.setItem("bingo-sol-equipo", y = idSesion()); } catch { y = idSesion(); } return y; })();
// Con "soloVentas" (#ventas) este equipo solo vende: no saca bolas ni revisa bingos.
async function vistaControl(net, soloVentas = false) {
  document.body.className = "control";
  if (!(await net.esAdmin())) return entradaAdmin(net);
  const S = { ronda: null, evento: null, boletos: {}, contactos: {}, tablas: {}, duenos: {}, reclamos: {}, ganadores: {}, presentes: {}, dichos: {} }; let generacion = 0;
  let reloj;
  // Motor de canto: una sola cosa suena a la vez. "turno" cambia cuando algo interrumpe (un bingo, otra ronda).
  let auto = false, autoPrevio = false, ocupado = false, turno = 0, dichoPend = false, sinCantar = 0, dueno = !soloVentas, avisado90 = "";
  const CANTOS = { numero: ["Solo número", "«En la B, el 8»"], especial: ["Especiales", ""], dicho: ["Con dicho", "Siempre con su dicho"], sorpresa: ["Sorpresa", "Dice el dicho una de cada tres veces"], mudo: ["Sin voz", "Canta una persona; la app solo muestra"] };
  let canto = localStorage.getItem("bingo-canto"); if (!CANTOS[canto]) canto = "numero";
  const vistos = new Set(),
    // Dichos: los tuyos se guardan en la base (dichos/b8); los que no tocaste salen de dichos.js.
    datosDicho = n => S.dichos["b" + n] || dichoBase(n), normales = n => leerDichos(datosDicho(n).n), picantes = n => leerDichos(datosDicho(n).p);
  let picante = sessionStorage.getItem("bingo-picante") === "1", conAnim = localStorage.getItem("bingo-anim") !== "0";
  const usados = (() => { try { return JSON.parse(sessionStorage.getItem("bingo-usados")) || {}; } catch { return {}; } })();
  // Elige un dicho sin repetir hasta usar todos. Con los picantes encendidos, esos salen primero.
  function elegirDicho(n) {
    const a = normales(n), b = picante ? picantes(n) : [], todos = [...b, ...a]; if (!todos.length) return null;
    let u = usados[n] || []; if (todos.every(d => u.includes(d.ver))) u = todos.length > 1 ? u.slice(-1) : [];
    const libres = l => l.filter(d => !u.includes(d.ver)), l = libres(b).length ? libres(b) : libres(a).length ? libres(a) : todos, d = l[azarSeguro(l.length)];
    usados[n] = [...u, d.ver]; sessionStorage.setItem("bingo-usados", JSON.stringify(usados));
    return { ...d, clip: !!a[0] && a[0].ver === d.ver, anim: conAnim ? animDe(n, d.ver) : "" };
  }
  const buscarDicho = (n, ver) => { const a = normales(n), d = [...a, ...picantes(n)].find(x => x.ver === ver) || { ver, oir: ver }; return { ...d, clip: !!a[0] && a[0].ver === ver }; };
  const esEspecial = n => { const e = Number(datosDicho(n).e) || 0; return (e === 1 || (e === 2 && picante)) && (normales(n).length + (picante ? picantes(n).length : 0)) > 0; };
  const cuantasEsp = () => Array.from({ length: 90 }, (_, i) => i + 1).filter(esEspecial).length;
  // Una lectura que empezó antes de una escritura llega vieja: se descarta para no repetir bolas.
  async function traer() {
    const g = generacion, t = await net.leer("") || {}; if (g !== generacion) return;
    for (const k of Object.keys(S)) if (k !== "dichos") S[k] = t[k] ?? vacio(k);
    leido = true;
    pintar(); await revisarReclamos();
  }
  // Durante el juego se consulta cada segundo solo lo urgente; la lista completa de ventas, cada cinco.
  let vuelta = 0, leido = false;
  async function consultar() {
    if (!vuelta) S.dichos = await net.leer("dichos").catch(() => null) || {};
    if (vuelta++ % (soloVentas ? 4 : 5) === 0) return traer();
    if (soloVentas) return;
    const g = generacion, q = await net.leer("reclamos"); if (g !== generacion) return;
    if (q && Object.entries(q).some(([v, x]) => !vistos.has(v + x.t))) return traer();
    const r = await net.leer("ronda"); if (g === generacion && JSON.stringify(r) !== JSON.stringify(S.ronda)) { S.ronda = r; pintar(); }
  }
  const vacio = k => k === "ronda" || k === "evento" ? null : {};
  function aplicar(c) {
    for (const [ruta, v] of Object.entries(c)) {
      const p = ruta.split("/"), k = p[0]; if (!(k in S)) continue;
      if (p.length === 1) { S[k] = v ?? vacio(k); continue; }
      let x = S[k] || (S[k] = {}); for (const y of p.slice(1, -1)) x = x[y] && typeof x[y] === "object" ? x[y] : (x[y] = {});
      if (v === null) { delete x[p.at(-1)]; if (p.length === 3 && !Object.keys(x).length) delete S[k][p[1]]; } else x[p.at(-1)] = v;
    }
  }
  async function guardar(c, callado) {
    generacion++;
    try { await net.guardar(c); aplicar(c); }
    catch (e) { console.warn("guardar", e.message); if (!callado) avisar(e.estado === 401 || e.estado === 403 ? "Firebase no dio permiso. Revisa las reglas y tu usuario en admins." : "No se guardó. Revisa la conexión.", true); throw e; }
    finally { generacion++; }
    pintar();
  }
  const ganRonda = () => ganadoresDe(S.ronda && S.ganadores[gidDe(S.ronda)]);

  app.innerHTML = `<header class="barra"><b>${soloVentas ? "Venta de tablas" : "Control del bingo"}</b><nav>${(soloVentas ? [["ventas", "Ventas"], ["evento", "Evento"], ["papel", "Imprimir"]] : [["ventas", "Ventas"], ["juego", "Juego"], ["evento", "Evento"], ["papel", "Imprimir"], ["voz", "Voz"], ["frases", "Dichos"]]).map(([i, t]) => `<button data-tab="${i}">${t}</button>`).join("")}</nav>${soloVentas ? "" : `<a href="#pantalla" target="_blank" rel="noopener">Abrir proyector</a>`}${net.modo === "firebase" ? `<button class="linea" id="salir">Salir</button>` : ""}</header>
  <main>
  ${seccionesVenta()}
  <section data-p="juego">
    <div class="mesa"><div class="canto"><div id="actual"></div><div id="mini"></div><p class="frase" id="fr"></p>
      <button class="oro" id="sacar">Sacar bola</button><div id="cuenta"><i></i></div>
      <button id="dicho">Soltar el dicho</button>
      <div class="fila tres"><button id="auto">Automático</button><button id="pausa">Pausar</button><button id="repetir">Repetir</button></div>
      <div class="modos" role="radiogroup" aria-label="Cómo se canta">${Object.entries(CANTOS).map(([k, [t]]) => `<button role="radio" data-canto="${k}">${t}</button>`).join("")}</div><p class="nota" id="cantoN"></p><div class="dos"><button id="picante"></button><button id="anima"></button></div>
      <label for="espera">Pausa entre bolas: <output id="esperaV"></output> s</label><input type="range" id="espera" min="1" max="15" value="${Number(localStorage.getItem("bingo-espera")) || 5}">
      <p class="nota">Teclas: espacio saca, D suelta el dicho, R repite, A automático.</p></div>
      <div><p id="otro" class="cerca" hidden>Ya hay otra pestaña de control abierta. Usa solo una; esta se activará cuando cierres la otra.</p><p class="meta" id="info"></p><div id="tablero"></div><div id="ganan"></div><div id="completas"></div>
      <form id="fetapa" class="caja" hidden><h2>Seguir con las mismas tablas</h2><p>Continúan las bolas que ya salieron. Nadie cambia de tabla ni borra lo marcado.</p><div class="campos"><label>Ahora se gana con<select id="modo2">${Object.entries(MODOS).map(([k, m]) => `<option value="${k}">${m.nombre}</option>`).join("")}</select></label><label>Premio (opcional)<input id="premio2" maxlength="60"></label></div><button class="oro" id="irEtapa">Continuar</button></form>
      <div id="antesG"></div>
      <form id="fver" class="fila"><label for="nver">Verificar tabla</label><input id="nver" type="number" min="1" max="${TOTAL_TABLAS}" inputmode="numeric" required><button>Revisar</button></form><div id="rver"></div></div></div>
    <form id="fronda" class="caja"><h2>Preparar ronda nueva</h2><div class="campos">
      <label>Se gana con<select id="modo">${Object.entries(MODOS).map(([k, m]) => `<option value="${k}">${m.nombre}</option>`).join("")}</select></label>
      <label>Premio (opcional)<input id="premio" maxlength="60"></label>

      <label>Marcado en el celular<select id="ayuda"><option value="pista">Con pista: avisa si lo tienes</option><option value="manual">Sin ayuda, como en papel</option><option value="auto">Se marca solo</option></select></label>
      <label>Si varios completan a la vez<select id="empate"><option value="uno">Un solo ganador: el primero que cante</option><option value="varios" ${localStorage.getItem("bingo-empate") === "varios" ? "selected" : ""}>Valen todos (empate)</option></select></label></div>
      <button class="oro">Abrir la ronda</button><p class="nota">Juegan todas las tablas pagadas, en celular y en papel, y son las mismas en cada ronda.</p></form>
  </section>
  <section data-p="voz"><div class="caja"><h2>Voz del navegador</h2><div class="campos"><label>Voz<select id="vz"></select></label>
      <label>Velocidad<input type="range" id="vv" min="0.6" max="1.3" step="0.05"></label><label>Tono (más bajo, más grave)<input type="range" id="vt" min="0.4" max="1.4" step="0.05"></label><label>Volumen<input type="range" id="vo" min="0" max="1" step="0.05"></label></div>
      <label class="chk"><input type="checkbox" id="vd"> Repetir el número dígito por dígito («67. Seis, siete»)</label><h3>Cómo se pronuncia cada letra</h3><p class="nota">Si una letra suena mal con tu voz, escríbela como quieres que suene y pulsa Oír.</p><div class="campos">${LETRAS.map(l => `<label>${l}<span class="fila letra"><input id="lv${l}" data-lv="${l}" maxlength="12" autocomplete="off"><button data-oirl="${l}">Oír</button></span></label>`).join("")}</div><div class="fila"><button id="probar">Probar número</button><button id="probarD">Probar con dicho</button></div></div>
    <div class="caja"><h2>Voz de locutor con IA</h2><p>Es opcional. Crea en Google AI Studio un audio por letra y súbelo aquí: la app lo corta sola en 18 cantos. Hay dos juegos, número solo y con dicho; carga solo los que vayas a usar.</p>
      <div class="fila"><button id="cestilo">Copiar estilo de voz</button><a href="https://aistudio.google.com/generate-speech" target="_blank" rel="noopener">Abrir AI Studio</a></div>
      <div id="bloques"></div><button class="linea" id="borrarA">Borrar los audios cargados</button><p class="nota">Los audios quedan guardados en este navegador. Cárgalos en la misma laptop que usarás esa noche.</p></div></section>
  <section data-p="frases"><div class="caja"><h2>Dichos de cada bola</h2><p>Escribe <b>un dicho por línea</b>; puedes poner varios. Se guardan solos al salir del cuadro, en cualquier laptop donde entres.</p><p class="nota">Si la voz lee mal algo, escribe cómo suena después de un igual: <b>six seven = sics séven</b>.</p>
    <label for="fdic">Mostrar</label><select id="fdic"><option value="todas">Todas las bolas</option><option value="esp">Solo especiales</option><option value="anim">Solo con animación</option><option value="pic">Solo con picantes</option></select>
    <div id="ldichos">${Array.from({ length: 90 }, (_, i) => { const n = i + 1, x = dichoBase(n); return `<div class="dch" data-n="${n}"><b>${letra(n)} ${n}${ANIMA[n] ? "<small>Con animación</small>" : ""}</b><label>Normales<textarea id="dn${n}" data-dn="${n}" data-c="n" maxlength="600">${esc(x.n)}</textarea></label><label>Picantes<textarea id="dp${n}" data-dn="${n}" data-c="p" maxlength="600">${esc(x.p)}</textarea></label><div><label>En modo Especiales<select id="de${n}" data-dn="${n}" data-c="e"><option value="0" ${x.e === 0 ? "selected" : ""}>No</option><option value="1" ${x.e === 1 ? "selected" : ""}>★ Sí</option><option value="2" ${x.e === 2 ? "selected" : ""}>★ Solo con picantes</option></select></label><button data-verd="${n}">Probar</button></div></div>`; }).join("")}</div><button class="linea" id="originales">Volver a los dichos originales</button></div></section>

  </main><div id="hojas"></div>`;

  const tab = t => { $$("[data-p]").forEach(p => p.hidden = p.dataset.p !== t); $$("[data-tab]").forEach(b => b.classList.toggle("act", b.dataset.tab === t)); };
  tab(soloVentas ? "ventas" : sessionStorage.getItem("bingo-sol-tab") || "ventas");
  const activa = () => ["jugando", "pausa", "revision"].includes((S.ronda || {}).estado);
  const V = panelVentas({ S, leido: () => leido, guardar, traer, pintar: () => pintar() });
  const cuentaCerca = (bs, modo) => V.activas(S.ronda).filter(x => faltan(x.t, bs, modo) === 1).length;
  // Un solo equipo maneja el juego. Si otro toma el mando, este se detiene solo.
  const mando = () => !!S.ronda && (!S.ronda.mando || S.ronda.mando === YO);
  async function tomarMando() {
    if (!S.ronda || S.ronda.mando === YO) return true; if (S.ronda.mando && activa() && !confirm("El juego se está manejando en otro equipo. ¿Pasarlo a este? El otro se detendrá.")) return false;
    try { await guardar({ "ronda/mando": YO }); return true; } catch { return false; }
  }

  function pintar() {
    const r = S.ronda, bs = aBolas(r && r.bolas), gs = ganRonda(), e = r && r.estado;
    poner($("#actual"), `<div class="halo">${bola(r && r.ultima, "xl")}</div>`); $("#fr").textContent = r && r.ultima ? r.frase || enLa(r.ultima) : "";
    poner($("#tablero"), tableroHTML(bs, r && r.ultima));
    const act = r ? V.activas(r) : [], T = V.totales(), dentro = Object.values(S.presentes).filter(t => t > Date.now() - 150000).length;
    if (r && r.mando && r.mando !== YO && auto) { parar(); avisar("El juego pasó a otro equipo.", true); }
    $("#info").innerHTML = r ? `<b>Ronda ${r.n}: ${MODOS[r.modo].nombre}</b> ${cuantas(act.length)} en juego (${act.filter(x => x.papel).length} en papel), ${dentro} ${dentro === 1 ? "celular conectado" : "celulares conectados"}${T.debe ? `, ${T.debe} sin pagar` : ""}. ${bs.length} de 90 bolas.${r.cerca ? ` <strong>${r.cerca === 1 ? "1 tabla" : r.cerca + " tablas"} a un número del bingo.</strong>` : ""}` : "Prepara la primera ronda aquí abajo.";
    const s = $("#sacar"); s.textContent = !r ? "Sin ronda" : e === "sala" ? "Empezar el juego" : e === "revision" ? "Revisando bingo" : e === "fin" ? "Ronda terminada" : e === "pausa" ? "Continuar" : "Sacar bola";
    s.disabled = !dueno || ocupado || !r || e === "revision" || e === "fin" || (e === "jugando" && bs.length >= 90);
    if (e === "jugando" && bs.length >= 90) s.textContent = "Salieron las 90";
    const dc = $("#dicho"); dc.disabled = !dueno || dichoPend || !(r && r.ultima && (e === "jugando" || e === "pausa")); const cuantos = r && r.ultima ? normales(r.ultima).length + (picante ? picantes(r.ultima).length : 0) : 1; if (!cuantos) dc.disabled = true;
    dc.textContent = dichoPend ? "Dicho en camino…" : !cuantos ? "Esta bola no tiene dicho" : r && r.frase ? (cuantos > 1 ? "Soltar otro dicho" : "Repetir el dicho") : "Soltar el dicho";
    const bp = $("#picante"), ba = $("#anima"); bp.setAttribute("aria-pressed", picante); bp.textContent = picante ? "Picantes: sí" : "Picantes: no"; ba.setAttribute("aria-pressed", conAnim); ba.textContent = conAnim ? "Animaciones: sí" : "Animaciones: no";
    poner($("#mini"), r && r.frase && r.anim && e === "jugando" ? escenaHTML(r.anim) : "");
    $$("[data-canto]").forEach(b => b.setAttribute("aria-checked", b.dataset.canto === canto)); $("#cantoN").textContent = canto === "especial" ? `Canta normal y suelta el dicho en ${cuantasEsp()} bolas` : CANTOS[canto][1]; $("#otro").hidden = dueno;
    $("#repetir").disabled = !dueno || ocupado || !(r && r.ultima); $("#pausa").disabled = !dueno || e !== "jugando"; $("#auto").disabled = !dueno || e !== "jugando" || bs.length >= 90;
    $("#auto").textContent = auto ? "Detener automático" : "Automático"; $("#auto").classList.toggle("act", auto);
    poner($("#ganan"), gs.length ? `<div class="gano"><b>${gs.length > 1 ? "Bingos válidos, en orden de llegada" : "Bingo válido"}</b><ol>${gs.map((g, i) => `<li>${esc(g.nombre)}, tabla ${numTabla(g.tabla)}, bola ${g.bola}${i && g.t && gs[0].t ? `, ${((g.t - gs[0].t) / 1000).toFixed(1)} s después` : ""}${g.desempate ? `, desempate: <b>${g.desempate}</b>` : ""}</li>`).join("")}</ol>
      <div class="fila">${e === "revision" ? `<button class="oro" id="cerrar">Cerrar ronda</button><button id="seguir">Buscar otro ganador de ${MODOS[r.modo].nombre.toLowerCase()}</button>` : ""}${gs.length > 1 ? `<button id="desempate">Desempatar por bola mayor</button>` : ""}</div></div>` : "");
    const puede = !!r && dueno && gs.length > 0 && (e === "revision" || e === "fin") && bs.length < 90 && r.modo !== "llena";
    if ($("#fetapa").hidden === puede) { $("#fetapa").hidden = !puede; if (puede) { $("#modo2").value = "llena"; $("#premio2").value = ""; textoEtapa(); } }
    const previas = r ? Array.from({ length: r.etapa || 0 }, (_, i) => ganadoresDe(S.ganadores[gidDe({ id: r.id, etapa: i })])).flat() : [];
    poner($("#antesG"), previas.length ? `<p class="meta"><b>Ganadores de esta ronda</b>${previas.map(g => `${esc((MODOS[g.modo] || {}).nombre || "Antes")}: ${esc(g.nombre)}, tabla ${numTabla(g.tabla)}`).join("<br>")}</p>` : "");
    // Tablas que ya completaron y nadie ha cantado: ayuda a no pasar por alto una de papel.
    const comp = r && activa() && !(r.cupo && gs.length >= r.cupo) ? act.filter(x => !(S.ganadores[gidDe(r)] || {})[x.t] && revisar(x.t, bs, r.modo)) : [];
    poner($("#completas"), comp.length ? `<div class="caja comp"><b>Completas sin cantar (solo lo ves tú)</b><p>${comp.map(x => `${numTabla(x.t)}, ${esc(x.n)}${x.papel ? " (papel)" : ""}`).join("; ")}</p></div>` : "");
    V.pintar(); pintarDichos();
  }
  const textoEtapa = () => { $("#irEtapa").textContent = "Continuar por " + MODOS[$("#modo2").value].nombre.toLowerCase(); };
  // Muestra lo guardado sin pisar el cuadro donde estás escribiendo.
  let hDichos = "";
  function pintarDichos() {
    const h = JSON.stringify(S.dichos); if (h === hDichos) return; hDichos = h;
    $$("[data-dn]").forEach(i => { if (i !== document.activeElement) i.value = datosDicho(Number(i.dataset.dn))[i.dataset.c]; });
  }
  function filtrarDichos() { const f = $("#fdic").value; $$(".dch").forEach(d => { const n = Number(d.dataset.n), x = datosDicho(n); d.hidden = !(f === "todas" || (f === "esp" && Number(x.e)) || (f === "anim" && ANIMA[n]) || (f === "pic" && x.p)); }); }
  const TIPOS = { n: "Número solo", d: "Con dicho" };
  async function pintarBloques() {
    const k = new Set(await Voz.claves());
    $("#bloques").innerHTML = Object.entries(TIPOS).map(([t, nom]) => `<h3>${nom}</h3>` + LETRAS.map((l, i) => { const n = Array.from({ length: 18 }, (_, j) => i * 18 + j + 1), c = n.filter(x => k.has(t + x)).length;
      return `<div class="per"><div><b>${l}, del ${n[0]} al ${n[17]}</b><small>${c ? c + " cantos cargados" : "sin audio, usa la voz del navegador"}</small></div><div class="fila"><button data-guion="${i}" data-tipo="${t}">Copiar guion</button><label class="btn">Subir audio<input type="file" accept="audio/*" data-audio="${i}" data-tipo="${t}"></label>${c ? `<button data-oir="${i}" data-tipo="${t}">Escuchar</button>` : ""}</div></div>`; }).join("")).join("");
  }
  const guion = (i, t) => Array.from({ length: 18 }, (_, j) => { const n = i * 18 + j + 1, l = Voz.decirLetra(LETRAS[i]); return t === "n" ? `¡En la ${l}, el ${enPalabras(n)}!` : `¡En la ${l}, ${(normales(n)[0] || { oir: FRASES[n] }).oir}, el ${enPalabras(n)}!`; }).join("\n<long pause>\n");
  const copiar = copiarTexto;

  const jugando = () => S.ronda && S.ronda.estado === "jugando";
  const anunciar = t => canto === "mudo" ? Promise.resolve() : (Voz.callar(), Voz.hablar(t));
  function quitarCuenta() { Reloj.quitar(reloj); $("#cuenta").className = ""; }
  function programar() {
    quitarCuenta(); if (!auto || ocupado || !jugando()) return;
    if (aBolas(S.ronda.bolas).length >= 90) return terminarBolas();
    const s = Number($("#espera").value), c = $("#cuenta"); void c.offsetWidth; c.style.setProperty("--s", s + "s"); c.className = "va";
    reloj = Reloj.poner(sacar, s * 1000);
  }
  function parar() { auto = false; dichoPend = false; quitarCuenta(); }
  function interrumpir() { turno++; dichoPend = false; quitarCuenta(); Voz.callar(); }
  function terminarBolas() { parar(); pintar(); if (avisado90 !== S.ronda.id) { avisado90 = S.ronda.id; anunciar("Ya salieron las noventa bolas. Revisen sus tablas."); } }
  // Hace algo con voz sin que el automático se le encime; al terminar, la cuenta regresiva empieza de nuevo.
  async function conVoz(f) {
    if (ocupado) return; ocupado = true; quitarCuenta(); pintar();
    try { await f(turno); } catch (e) { console.warn(e); }
    ocupado = false; pintar(); programar();
  }
  const decir = (n, d) => canto === "mudo" ? dormir(d ? 3000 : 1200) : d ? Voz.dicho(n, d.oir, false, d.clip) : Voz.numero(n);
  // Con animación, la siguiente bola espera a que se vea completa.
  const conEscena = (d, f) => d && d.anim ? Promise.all([f, dormirSi(4200)]) : f;
  const dormirSi = async ms => { const t = turno; for (let i = 0; i < ms && t === turno; i += 200) await dormir(200); };
  async function contarDicho(n) {
    const d = elegirDicho(n); if (!d) return; const visto = S.ronda.frase === d.ver; // la animación ya se vio: repetir el dicho no vuelve a esperarla
    const g = guardar({ "ronda/frase": d.ver, "ronda/anim": d.anim }, true).catch(() => {});
    await Promise.all([g, conEscena(visto ? null : d, canto === "mudo" ? dormir(3000) : Voz.dicho(n, d.oir, true, d.clip))]);
  }
  function soltarDicho() {
    const r = S.ronda; if (!dueno || !r || !r.ultima || !["jugando", "pausa"].includes(r.estado)) return;
    if (ocupado) { dichoPend = true; return pintar(); } // todavía suena el número: el dicho sale enseguida
    return conVoz(() => contarDicho(r.ultima));
  }
  const colaDicho = async (n, t) => { while (dichoPend && t === turno) { dichoPend = false; pintar(); await contarDicho(n); } };
  // Guarda la bola aunque la red falle: insiste con la MISMA bola, nunca sortea otra.
  async function guardarBola(c, n, id, t) {
    for (let i = 0; i < 40; i++) {
      try { await guardar(c, true); return true; } catch (e) {
        if (e.estado === 401 || e.estado === 403) { avisar("Firebase no dio permiso para sacar la bola.", true); parar(); return false; }
        avisar("Sin conexión. La bola se guardará sola al volver la señal.", true);
      }
      await dormir(2000);
      try { await traer(); } catch { continue; }
      if (t !== turno || !S.ronda || S.ronda.id !== id || S.ronda.estado === "revision" || S.ronda.estado === "fin") return false;
      if (aBolas(S.ronda.bolas).includes(n)) return true;
    }
    parar(); return false;
  }
  async function empezar(r) {
    await traer().catch(() => {}); const act = V.activas(r), T = V.totales();
    if (!act.length) return avisar("Todavía no hay tablas pagadas para jugar.", true);
    if (T.debe && !confirm(`Hay ${cuantas(T.debe)} sin pagar: no ${T.debe === 1 ? "jugará" : "jugarán"} esta ronda. ¿Empezamos con ${cuantas(act.length)}?`)) return;
    await conVoz(async () => { await guardar({ "ronda/estado": "jugando" }); await anunciar(`¡Atención! Empieza la ronda ${enPalabras(r.n)}. Se gana con ${MODOS[r.modo].nombre}. ¡Mucha suerte!`); });
  }
  // Vuelve de una pausa o de un bingo revisado, y retoma el automático si estaba activo.
  const reanudar = (extra, aviso) => conVoz(async t => {
    await guardar({ "ronda/estado": "jugando", ...extra }); auto = autoPrevio; autoPrevio = false; const n = S.ronda.ultima;
    await anunciar(aviso || "¡Continuamos!");
    if (sinCantar && sinCantar === n && t === turno) { sinCantar = 0; await decir(n, S.ronda.frase ? buscarDicho(n, S.ronda.frase) : null); }
  });
  async function sacar() {
    const r = S.ronda; if (!r || ocupado || !dueno) return; if (!mando()) return parar();
    if (r.estado === "pausa") return reanudar();
    if (r.estado === "sala") return empezar(r).catch(() => {});
    if (r.estado !== "jugando") return;
    const bs = aBolas(r.bolas), n = sacarBola(bs); if (!n) return terminarBolas();
    await conVoz(async t => {
      const con = canto === "dicho" || (canto === "especial" && esEspecial(n)) || (canto === "sorpresa" && azarSeguro(3) === 0) ? elegirDicho(n) : null, van = [...bs, n];
      const cerca = cuentaCerca(van, r.modo);
      if (!await guardarBola({ "ronda/cerca": cerca, "ronda/bolas": van.join(","), "ronda/ultima": n, "ronda/total": van.length, "ronda/frase": con ? con.ver : "", "ronda/anim": con ? con.anim : "" }, n, r.id, t)) return;
      if (t === turno) { await conEscena(con, decir(n, con)); await colaDicho(n, t); }
      if (t !== turno && S.ronda && S.ronda.id === r.id && S.ronda.ultima === n) sinCantar = n; // un bingo la interrumpió: se canta al seguir
    });
  }
  // Todo bingo se valida aquí, con la tabla registrada y las bolas que salieron; el celular solo avisa.
  async function revisarReclamos() {
    if (!S.ronda || !dueno || !mando()) return;
    for (const [v, q] of Object.entries(S.reclamos).sort((a, b) => a[1].t - b[1].t)) {
      const k = v + q.t; if (vistos.has(k)) continue; vistos.add(k);
      const r = S.ronda, bs = aBolas(r.bolas), gid = gidDe(r), activo = activa() && (!q.g || q.g === gid); // un reclamo de la etapa anterior no gana ni castiga
      const x = V.boletos().find(y => y.v === v), nombre = x ? x.n : "Alguien", ya = ganRonda(), c = { ["reclamos/" + v]: null };
      try {
        const buenas = activo && x ? x.ts.filter(t => juega(x.b, t, r) && revisar(t, bs, r.modo)) : [], nuevas = buenas.filter(t => !ya.some(g => g.tabla === t));
        if (buenas.length && !nuevas.length) { c["veredictos/" + v] = { ok: true, n: q.t }; await guardar(c, true); continue; }
        // Un solo ganador: el orden lo da la hora del servidor, no la del celular. "cupo" 0 significa que valen todos.
        if (nuevas.length && r.cupo && ya.length >= r.cupo) { c["veredictos/" + v] = { ok: false, tarde: true, n: q.t, hasta: 0 }; await guardar(c, true); avisar(`${nombre} también tenía bingo, pero cantó después.`); continue; }
        if (nuevas.length) {
          if (r.estado !== "revision") autoPrevio = r.estado === "pausa" ? autoPrevio : auto;
          parar(); interrumpir(); const van = r.cupo ? nuevas.slice(0, 1) : nuevas;
          van.forEach(t => c[`ganadores/${gid}/${t}`] = { nombre, tabla: t, bola: r.total, t: q.t, modo: r.modo }); c["veredictos/" + v] = { ok: true, n: q.t }; c["ronda/gv"] = Date.now(); c["ronda/estado"] = "revision";
          await guardar(c, true); anunciar(`¡Bingo! ¡Tenemos bingo de ${nombre}, con la tabla ${listar(van.map(t => enPalabras(numTabla(t))))}!`);
        } else {
          c["veredictos/" + v] = { ok: false, n: q.t, hasta: activo ? (r.total || 0) + 3 : 0 }; await guardar(c, true); if (activo) avisar(`${nombre} cantó bingo, pero no es válido.`, true);
        }
      } catch { vistos.delete(k); return; } // sin red: se revisa de nuevo en la próxima consulta
    }
  }
  const repetir = () => S.ronda && S.ronda.ultima && conVoz(() => { const n = S.ronda.ultima, d = S.ronda.frase && buscarDicho(n, S.ronda.frase); return d ? Voz.dicho(n, d.oir, false, d.clip) : Voz.numero(n); });
  function alternarAuto() { auto = !auto; pintar(); if (!auto) quitarCuenta(); else if (!ocupado) sacar(); }
  $("#fronda").onsubmit = async e => {
    e.preventDefault(); const r = S.ronda;
    if (r && ["jugando", "pausa", "revision"].includes(r.estado) && !confirm("Hay una ronda en curso. ¿Terminarla y abrir otra?")) return;
    parar(); interrumpir(); autoPrevio = false; sinCantar = 0; localStorage.setItem("bingo-empate", $("#empate").value);
    const c = { ronda: { id: Date.now().toString(36), n: ((r && r.n) || 0) + 1, estado: "sala", mando: YO, cupo: $("#empate").value === "uno" ? 1 : 0, etapa: 0, modo: $("#modo").value, premio: $("#premio").value.trim(), ayuda: $("#ayuda").value, cerca: 0, gv: 0, bolas: "", ultima: 0, total: 0, frase: "" }, reclamos: null, veredictos: null };
    try { await guardar(c); $("#premio").value = ""; $("#rver").innerHTML = ""; avisar("Ronda abierta. Pulsa Empezar el juego cuando estén listos"); scrollTo(0, 0); } catch {}
  };
  $("#modo2").onchange = textoEtapa;
  // Pasa a otra forma de ganar (de línea a tabla llena) sin tocar tablas, marcas ni bolas.
  $("#fetapa").onsubmit = async e => {
    e.preventDefault(); const r = S.ronda, m = $("#modo2").value; if (!r || ocupado || !["revision", "fin"].includes(r.estado) || !await tomarMando()) return;
    if (m === r.modo) return avisar("Esa es la forma que ya se jugó. Elige otra.", true);
    const premio = $("#premio2").value.trim(), bs = aBolas(r.bolas);
    const cerca = cuentaCerca(bs, m);
    await reanudar({ "ronda/modo": m, "ronda/etapa": (r.etapa || 0) + 1, "ronda/cupo": r.cupo ? 1 : 0, "ronda/premio": premio, "ronda/gv": 0, "ronda/cerca": cerca, reclamos: null, veredictos: null }, `¡Seguimos con la misma tabla! Ahora se gana con ${MODOS[m].nombre}.`);
    $("#rver").innerHTML = "";
  };
  $("#fver").onsubmit = e => { e.preventDefault(); const r = S.ronda, id = idTabla(Number($("#nver").value)); if (!r || !TABLAS[id]) return;
    const bs = aBolas(r.bolas), g = revisar(id, bs, r.modo), f = faltan(id, bs, r.modo), x = V.boletos().find(y => y.ts.includes(id)), sirve = !!x && juega(x.b, id, r);
    const nom = !x ? "Esta tabla no se ha vendido: no juega." : !pagada(x.b, id) ? `${x.n}. Está separada, pero sin pagar: no juega.` : !sirve ? `${x.n}. Se pagó con la ronda empezada: juega desde la próxima.` : `${x.n}${x.papel ? ", en papel" : ""}. Pagada.`;
    $("#rver").innerHTML = `<div class="ver ${g && sirve ? "ok" : ""}"><p><b>${g ? sirve ? "Sí es bingo" : "Está completa, pero no juega" : `No es bingo: ${f === 1 ? "le falta 1 número" : `le faltan ${f} números`}`}</b><br>${esc(nom)}</p>${g && sirve && activa() && !(S.ganadores[gidDe(r)] || {})[id] ? `<button class="oro" data-gpapel="${id}">Registrar ganador</button>` : ""}${tablaHTML(id, { marcas: bs, gana: g })}</div>`; };
  app.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.type === "submit" && b.form) return; const d = b.dataset, r = S.ronda;
    try {
      if (["sacar", "auto", "pausa", "dicho", "cerrar", "seguir", "desempate"].includes(b.id) || d.gpapel) if (!await tomarMando()) return;
      if (d.tab) { tab(d.tab); sessionStorage.setItem("bingo-sol-tab", d.tab); scrollTo(0, 0); pintar(); if (d.tab === "voz") { pintarBloques(); pintarVoz(); } }
      else if (b.id === "sacar") await sacar();
      else if (b.id === "repetir") repetir();
      else if (b.id === "dicho") await soltarDicho();
      else if (d.canto) { canto = d.canto; localStorage.setItem("bingo-canto", canto); pintar(); }
      else if (b.id === "auto") alternarAuto();
      else if (b.id === "pausa") { const a = auto; parar(); autoPrevio = a; pintar(); await guardar({ "ronda/estado": "pausa" }); }
      else if (b.id === "cerrar") { await guardar({ "ronda/estado": "fin" }); }
      else if (b.id === "seguir") await reanudar(r.cupo ? { "ronda/cupo": ganRonda().length + 1 } : {});
      else if (b.id === "desempate") { const u = [], c = {}; for (const g of ganRonda()) { const n = sacarBola(u); u.push(n); c[`ganadores/${gidDe(r)}/${g.tabla}/desempate`] = n; } c["ronda/gv"] = Date.now(); await guardar(c); const w = ganRonda().sort((x, y) => y.desempate - x.desempate)[0]; anunciar(`Desempate: gana ${w.nombre} con el ${enPalabras(w.desempate)}.`); }
      else if (b.id === "salir") { await net.salir(); location.reload(); }

      else if (d.gpapel) { const id = d.gpapel, x = V.boletos().find(y => y.ts.includes(id)), ya = ganRonda(); if (!x || (r.cupo && ya.length >= r.cupo && !confirm(`${ya.at(-1).nombre} ya está como ganador. ¿Agregar también la tabla ${numTabla(id)}? Hazlo solo si cantó antes o si deciden compartir el premio.`))) return; if (r.estado === "jugando") autoPrevio = auto; parar(); interrumpir(); await guardar({ [`ganadores/${gidDe(r)}/${id}`]: { nombre: x.n, tabla: id, bola: r.total, t: Date.now(), modo: r.modo }, "ronda/estado": "revision", "ronda/gv": Date.now() }); $("#rver").innerHTML = ""; $("#nver").value = ""; anunciar(`¡Bingo! ¡Tenemos bingo de ${x.n}, con la tabla ${enPalabras(numTabla(id))}!`); }
      else if (b.id === "borrarTodo") { const T = V.totales(); if (prompt(`Se borrarán ${T.l.length} compradores, ${plata(T.plata)} en ventas y todas las rondas. Los dichos se conservan. Descarga antes la lista. Para confirmar, escribe BORRAR`) !== "BORRAR") return; parar(); interrumpir(); await guardar(Object.fromEntries(["ronda", "boletos", "contactos", "duenos", "tablas", "reclamos", "veredictos", "ganadores", "presentes", "evento/recaudado"].map(k => [k, null]))); avisar("Datos borrados"); }


      else if (b.id === "probar") Voz.numero(67);
      else if (d.oirl) { const l = LETRAS.indexOf(d.oirl); Voz.callar(); Voz.hablar(`En la ${Voz.decirLetra(d.oirl)}, el ${enPalabras(l * 18 + 10)}.`); }
      else if (b.id === "probarD") Voz.dicho(10, FRASES[10]);
      else if (b.id === "picante") { picante = !picante; sessionStorage.setItem("bingo-picante", picante ? "1" : "0"); pintar(); }
      else if (b.id === "anima") { conAnim = !conAnim; localStorage.setItem("bingo-anim", conAnim ? "1" : "0"); pintar(); }
      else if (d.verd) { if (ocupado || auto) return avisar("Detén el juego para probar dichos.", true); const n = Number(d.verd), l = [...normales(n), ...picantes(n)], i = Number(d.i || 0) % (l.length || 1); if (!l.length) return avisar("Esta bola no tiene dicho.", true); d.i = i + 1; const x = l[i], an = animDe(n, x.ver); an ? mostrarEscena(an, x.ver, n) : quitarEscena(); avisar(`${letra(n)} ${n}: ${x.ver}`); Voz.dicho(n, x.oir); }
      else if (b.id === "cestilo") copiar(ESTILO_VOZ);
      else if (d.guion) copiar(guion(Number(d.guion), d.tipo));
      else if (d.oir) { for (let j = 1; j <= 18; j++) { const n = Number(d.oir) * 18 + j; const x = normales(n)[0]; avisar(`${letra(n)} ${n}${d.tipo === "n" || !x ? "" : ": " + x.ver}`); await (d.tipo === "n" || !x ? Voz.numero(n) : Voz.dicho(n, x.oir, false, true)); if ($("[data-p=voz]").hidden) break; } }
      else if (b.id === "borrarA") { if (confirm("¿Borrar todos los audios cargados?")) { await Voz.borrar(); pintarBloques(); } }
      else if (b.id === "originales") { if (confirm("¿Descartar todos tus cambios en los dichos?")) { await guardar({ dichos: null }); avisar("Dichos originales restaurados"); } }
      else await V.clic(b);
    } catch (x) { console.error(x); }
  });
  app.addEventListener("change", async e => {
    const i = e.target;
    if (i.id === "fdic") return filtrarDichos();
    if (i.dataset.dn) { const n = i.dataset.dn, f = t => $(`[data-dn="${n}"][data-c="${t}"]`).value, v = { n: f("n").trim(), p: f("p").trim(), e: Number(f("e")) }; try { await guardar({ ["dichos/b" + n]: v }); avisar(`Bola ${n} guardada`); } catch {} return; }
    if (i.dataset.audio === undefined || !i.files[0]) return;
    const k = Number(i.dataset.audio); avisar("Cortando el audio…");
    try { const dudoso = await Voz.cargar(i.files[0], i.dataset.tipo, Array.from({ length: 18 }, (_, j) => k * 18 + j + 1)); avisar(dudoso ? "Cargado, pero algunas pausas son cortas. Escúchalo para confirmar los cortes." : "18 cantos cargados", dudoso); }
    catch (x) { avisar(x.message || "No se pudo leer ese audio.", true); }
    pintarBloques();
  });
  app.addEventListener("input", e => { const i = e.target;
    if (i.id === "espera") { $("#esperaV").textContent = i.value; localStorage.setItem("bingo-espera", i.value); if (auto) programar(); }
    else if (i.dataset.lv) { const t = i.value.trim(); if (t) Voz.ajustes.letras[i.dataset.lv] = t; else delete Voz.ajustes.letras[i.dataset.lv]; Voz.guardarAjustes(); }
    else if (i.id === "vd") { Voz.ajustes.digitos = i.checked; Voz.guardarAjustes(); }
    else if (["vz", "vv", "vt", "vo"].includes(i.id)) { Object.assign(Voz.ajustes, { voz: $("#vz").value, velocidad: +$("#vv").value, tono: +$("#vt").value, volumen: +$("#vo").value }); Voz.guardarAjustes(); } });
  function pintarVoz() { if (document.activeElement?.id === "vz") return; const p = Voz.preferida(), a = Voz.ajustes; $("#vz").innerHTML = Voz.voces().map(v => `<option value="${esc(v.voiceURI)}" ${v === p ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("") || "<option value=''>Este navegador no tiene voces en español</option>"; $("#vd").checked = a.digitos; LETRAS.forEach(l => { const i = $("#lv" + l); if (document.activeElement !== i) i.value = Voz.decirLetra(l); }); $("#vv").value = a.velocidad; $("#vt").value = a.tono; $("#vo").value = a.volumen; }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = pintarVoz;
  $("#esperaV").textContent = $("#espera").value; pintarVoz();
  ciclo(consultar, soloVentas ? 1500 : 1000, (x, e) => { document.body.classList.toggle("sinred", !x); if (!x && e && (e.estado === 401 || e.estado === 403)) avisar("Firebase rechazó la consulta. Revisa las reglas publicadas.", true); });
  // Una sola pestaña de control manda; si hay otra abierta, esta espera su turno.
  if (!soloVentas) try { navigator.locks?.request("bingo-control", { ifAvailable: true }, l => { if (l) return new Promise(() => {}); dueno = false; pintar(); return Promise.resolve().then(() => { navigator.locks.request("bingo-control", () => { dueno = true; pintar(); return new Promise(() => {}); }); }); })?.catch(() => {}); } catch {}
  const despierta = () => navigator.wakeLock && document.visibilityState === "visible" && navigator.wakeLock.request("screen").catch(() => {});
  document.addEventListener("visibilitychange", despierta); document.addEventListener("click", despierta, { once: true });
  addEventListener("beforeunload", e => { if (auto) e.preventDefault(); });
  document.addEventListener("keydown", e => { if ((/^(TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target.tagName === "INPUT" && e.target.type !== "range")) || $("[data-p=juego]").hidden || e.repeat) return;
    const t = { Space: "#sacar", KeyD: "#dicho", KeyR: "#repetir", KeyA: "#auto" }[e.code]; if (t && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!$(t).disabled) $(t).click(); } });
}
function entradaAdmin(net) {
  const u = net.uid();
  app.innerHTML = `<header class="portada">${LUCES}${ESTRELLA}<h1>Control del bingo</h1></header><main class="caja"><form id="fadm"><label for="correo">Correo</label><input id="correo" type="email" autocomplete="username" required><label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="current-password" required><button class="oro">Entrar</button></form><p class="nota" id="sinpermiso">${u ? `Esta sesión no tiene permiso de control. Si es la tuya, agrega este UID en "admins" de la base de datos: <b>${esc(u)}</b>` : ""}</p></main>`;
  $("#fadm").onsubmit = async e => { e.preventDefault(); try { await net.entrarAdmin($("#correo").value.trim(), $("#clave").value); location.reload(); } catch (x) { avisar(/OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/.test(x.message) ? "Falta habilitar Correo electrónico/contraseña en Firebase." : /API.?key/i.test(x.message) ? "La apiKey de config.js no es válida." : /INVALID|NOT_FOUND/.test(x.message) ? "Correo o contraseña incorrectos." : "No se pudo entrar. Revisa la conexión.", true); } };
}

// Venta de tablas en el panel: lista de compradores, cobros, venta rápida, evento e impresión.
// "k" trae del control: S (datos), guardar, traer y si hay una ronda en juego.
function seccionesVenta() {
  return `<section data-p="ventas"><div id="cifras"></div>
    <div class="caja"><div class="fila"><h2>Enlace para comprar y jugar</h2><span id="abiertaN" class="sello"></span></div><p class="dir">${esc(base())}</p><div class="fila"><button class="oro" id="copiarE">Copiar invitación</button><a class="btn" id="waE" target="_blank" rel="noopener">Enviar por WhatsApp</a><button id="abrirV"></button></div></div>
    <details id="dvr" ${innerWidth > 820 ? "open" : ""}><summary>Venta rápida</summary><form id="fventa" class="caja"><div class="campos"><label>Nombre<input id="vn" maxlength="60" required minlength="2" autocomplete="off"></label><label>WhatsApp (opcional)<input id="vtel" type="tel" maxlength="16" autocomplete="off"></label>
      <label>Tablas<span class="fila letra"><input id="vt2" inputmode="text" placeholder="45, 46" autocomplete="off" required><button type="button" id="vazar">Al azar</button></span></label><label>Donación extra ($)<input id="vdon" type="number" min="0" step="0.5" inputmode="decimal"></label></div>
      <div class="fila"><label class="chk"><input type="checkbox" id="vpag" checked> Ya pagó</label><label class="chk"><input type="checkbox" id="vpap"> Juega en papel</label></div><p class="nota" id="vtot"></p><button class="oro">Guardar venta</button></form></details>
    <details><summary>Pegar una lista que ya tengo</summary><form id="flista" class="caja"><p>Una persona por línea: <b>nombre; tablas; pagó; WhatsApp</b>. Lo último es opcional. Si no dice "pagó", queda pendiente.</p><textarea id="vlista" rows="6" placeholder="Rosa Pérez; 45, 46; pagó; 0991234567&#10;Luis Mora; 120"></textarea><button class="oro">Agregar a las ventas</button><p class="nota" id="nlista"></p></form></details>
    <details id="dmapa"><summary>Ver qué tablas están libres</summary><div class="caja"><p class="nota">Dorada: libre. Clara: separada sin pagar. Azul: pagada. Toca una libre para sumarla a la venta rápida, u otra para ver de quién es.</p><div id="mapa" class="rejilla larga"></div></div></details>
    <div class="fila"><div class="filtros" role="radiogroup" aria-label="Filtrar ventas">${[["todas", "Todas"], ["debe", "Sin pagar"], ["pago", "Pagadas"], ["papel", "En papel"]].map(([k, t]) => `<button role="radio" data-filtro="${k}">${t}</button>`).join("")}</div><input id="filtro" type="search" placeholder="Nombre o número de tabla" aria-label="Buscar por nombre o tabla"></div><div id="lista"></div>
    <div class="fila"><button id="csv">Descargar la lista en Excel (CSV)</button><button class="linea" id="soltarP">Liberar todas las que no han pagado</button></div></section>
  <section data-p="evento"><form id="fev" class="caja"><h2>Tu evento</h2><div class="campos"><label>Nombre<input id="evn" maxlength="50" required></label><label>Día, hora y lugar<input id="evc" maxlength="90" placeholder="Martes 29, 19h00, coliseo"></label><label>Precio por tabla ($)<input id="evp" type="number" min="0" step="0.25" required></label>
      <label>WhatsApp que recibe los pedidos<input id="evw" type="tel" maxlength="16" placeholder="099 123 4567"></label><label>La venta se cierra (opcional)<input id="evh" type="datetime-local"></label><label>Meta a recaudar ($, opcional)<input id="evm" type="number" min="0" step="1"></label></div>
      <label>Cómo pagar (opcional)<textarea id="evg" maxlength="300" rows="3" placeholder="Paga en secretaría o coordina por WhatsApp."></textarea></label><p class="nota">Todo esto lo ve cualquiera que abra el enlace, también el WhatsApp. No escribas aquí nombres de los estudiantes ni números de cuenta que no quieras publicar. Con una meta, el proyector y el enlace muestran cuánto se ha recaudado.</p><button class="oro">Guardar</button></form>
    <button class="linea" id="borrarTodo">Borrar todas las ventas y rondas de este bingo</button></section>
  <section data-p="papel"><div class="caja"><h2>Tablas en papel</h2><p>Salen cuatro por hoja A4, con el nombre de cada comprador. Son las mismas tablas de los celulares: el número manda.</p><p id="npapel"></p><div class="fila"><button class="oro" id="impP">Imprimir las vendidas en papel</button><button id="impT">Imprimir todas las pagadas</button></div></div>
    <form id="fpapel" class="caja"><h2>Imprimir por número</h2><p>Sirve para llevar tablas libres y venderlas en la puerta. Al venderlas, regístralas en Venta rápida.</p><div class="campos"><label>Desde<input id="pde" type="number" min="1" max="${TOTAL_TABLAS}" value="261"></label><label>Hasta<input id="pha" type="number" min="1" max="${TOTAL_TABLAS}" value="300"></label></div><label class="chk"><input type="checkbox" id="pvac" checked> Solo las que siguen libres</label><button class="oro">Imprimir o guardar PDF</button></form>
    <div class="caja"><h2>Por si se va la luz</h2><p>Bolas de papel para recortar, hoja de control y la lista de compradores.</p><div class="fila"><button id="kit">Imprimir bolas y hoja de control</button><button id="impL">Imprimir lista de compradores</button></div></div></section>`;
}
function panelVentas(k) {
  const S = k.S; let filtro = "todas", abierta = "", hLista = "", hMapa = "", llenoEv = false;
  const ev = () => ({ ...EVENTO0, ...(S.evento || {}) }), precio = () => Number(ev().precio) || 0;
  const boletos = () => Object.entries(S.boletos).map(([v, b]) => { const ts = tablasDe(b).filter(t => (S.duenos[t] || {}).v === v), c = S.contactos[v] || {}, pag = ts.filter(t => pagada(b, t)); return { v, b, n: b.n || "Sin nombre", ts, pag, debe: ts.length - pag.length, tel: c.tel || "", papel: !!c.papel, don: Number(c.don) || 0, ts0: b.ts || 0 }; });
  const totales = () => { const l = boletos(), pag = l.reduce((a, x) => a + x.pag.length, 0), debe = l.reduce((a, x) => a + x.debe, 0), don = l.reduce((a, x) => a + x.don, 0); return { l, pag, debe, don, plata: pag * precio() + don, libres: TOTAL_TABLAS - Object.keys(S.tablas).length }; };
  // Lo que se paga con la ronda ya empezada entra en la siguiente: nadie compra una tabla sabiendo qué bolas salieron.
  const valorPago = () => { const r = S.ronda; return r && ["jugando", "pausa", "revision"].includes(r.estado) && r.total > 0 ? r.id : true; };
  const avisoRonda = () => valorPago() === true ? "" : " Juega desde la próxima ronda.";
  const slot = b => { const u = new Set(Object.keys((b && b.t) || {})); let i = 1; while (u.has("m" + i)) i++; return "m" + i; };
  const leerNums = t => { const l = [...new Set((String(t).match(/\d+/g) || []).map(Number))]; return { ids: l.filter(n => n >= 1 && n <= TOTAL_TABLAS).map(idTabla), malos: l.filter(n => n < 1 || n > TOTAL_TABLAS) }; };
  function sumar(c, v, b, ids, pago) { for (const id of ids) { const s = slot(b); b.t[s] = id; c["duenos/" + id] = { v, s }; c["tablas/" + id] = pago ? "p" : "s"; if (pago) (b.p ||= {})[id] = valorPago(); } }
  function nueva(c, { n, tel, ids, pago, papel, don }) { const v = codigoNuevo(), b = { n: n.slice(0, 60), ts: Date.now(), t: {} }; sumar(c, v, b, ids, pago); c["boletos/" + v] = b; const x = {}; if (tel) x.tel = tel.slice(0, 20); if (papel) x.papel = true; if (don > 0) x.don = don; if (Object.keys(x).length) c["contactos/" + v] = x; return v; }
  async function vender(c, ok) {
    try { await k.guardar(c, true); }
    catch (e) { await k.traer().catch(() => {}); avisar(e.estado === 401 || e.estado === 403 ? "No se guardó: alguna tabla se acaba de ocupar. Revisa e intenta otra vez." : "No se guardó. Revisa la conexión.", true); return false; }
    const t = totales().plata; if (ev().meta > 0 ? ev().recaudado !== t : ev().recaudado !== undefined) await k.guardar({ "evento/recaudado": ev().meta > 0 ? t : null }, true).catch(() => {});
    if (ok) avisar(ok); return true;
  }
  const quitarC = x => { const c = { ["boletos/" + x.v]: null, ["contactos/" + x.v]: null, ["presentes/" + x.v]: null }; x.ts.forEach(t => { c["duenos/" + t] = null; c["tablas/" + t] = null; }); return c; };
  const invitacion = () => { const e = ev(); return `${e.nombre} de la ${CFG.institucion}.${e.cuando ? ` ${e.cuando}.` : ""} Cada tabla cuesta ${plata(precio())} y sirve para todas las rondas. Elige y separa las tuyas aquí: ${base()}`; };
  const textoBoleto = x => x.debe ? `Hola ${x.n.split(" ")[0]}, tienes ${x.debe === 1 ? "separada la tabla" : "separadas las tablas"} ${numeros(x.ts.filter(t => !pagada(x.b, t)))} del ${ev().nombre}. Falta confirmar el pago de ${plata(x.debe * precio())}. Tu boleto: ${enlaceBoleto(x.v)}`
    : `¡Gracias por tu apoyo, ${x.n.split(" ")[0]}! ${x.ts.length > 1 ? "Tus tablas son" : "Tu tabla es"} la ${numeros(x.ts)} del ${ev().nombre}.${ev().cuando ? ` ${ev().cuando}.` : ""} ${x.papel ? "Jugarás en papel. Si quieres verlas en el celular" : "Entra a jugar con tu enlace personal, no lo compartas"}: ${enlaceBoleto(x.v)}`;

  function pintar() {
    const T = totales(), e = ev(), ab = ventaAbierta(e);
    poner($("#cifras"), `<div class="cifras"><div><b>${plata(T.plata)}</b><span>recaudado${T.don ? `, ${plata(T.don)} en donaciones` : ""}</span></div><div><b>${T.pag}</b><span>${T.pag === 1 ? "pagada" : "pagadas"}</span></div><div><b>${T.debe}</b><span>sin pagar (${plata(T.debe * precio())})</span></div><div><b>${T.libres}</b><span>libres</span></div></div>${metaBarra({ ...e, recaudado: T.plata })}`);
    $("#abiertaN").textContent = ab ? "Venta abierta" : "Venta cerrada"; $("#abiertaN").className = "sello " + (ab ? "ok" : ""); $("#abrirV").textContent = ab ? "Cerrar la venta por enlace" : "Abrir la venta por enlace";
    $("#waE").href = "https://wa.me/?text=" + encodeURIComponent(invitacion());
    const np = T.l.filter(x => x.papel); $("#npapel").textContent = np.length ? `${cuantas(np.reduce((a, x) => a + x.pag.length, 0))} en papel ya pagadas, de ${np.length} ${np.length === 1 ? "persona" : "personas"}.${np.some(x => x.debe) ? " Las que no han pagado no se imprimen." : ""}` : "Todavía no marcas a nadie como «En papel».";
    $$("[data-filtro]").forEach(b => b.setAttribute("aria-checked", b.dataset.filtro === filtro));
    if (k.leido() && !llenoEv) { llenoEv = true; $("#evn").value = e.nombre; $("#evc").value = e.cuando; $("#evp").value = e.precio; $("#evw").value = e.wa; $("#evm").value = e.meta || ""; $("#evg").value = e.pago; $("#evh").value = e.cierra ? new Date(e.cierra - new Date(e.cierra).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""; }
    pintarLista(T.l); if ($("#dmapa").open) pintarMapa(); total();
  }
  function pintarLista(l) {
    if ($("#lista").contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const q = plano($("#filtro").value.trim()), num = /^\d+$/.test(q) ? idTabla(Number(q)) : "";
    const h = l.filter(x => (filtro === "todas" || (filtro === "debe" && x.debe) || (filtro === "pago" && !x.debe) || (filtro === "papel" && x.papel)) && (!q || (num ? x.ts.includes(num) : plano(x.n).includes(q) || x.v === q.toUpperCase().replace("-", ""))))
      .sort((a, b) => !b.debe - !a.debe ? (a.debe ? -1 : 1) : b.ts0 - a.ts0).map(x => {
        const ab = abierta === x.v, dentro = S.presentes[x.v] > Date.now() - 150000;
        return `<article class="venta ${x.debe ? "debe" : ""}"><div class="vcab"><div><b>${esc(x.n)}</b><small>${x.ts.length > 1 ? "Tablas" : "Tabla"} ${numeros(x.ts) || "ninguna"}${x.papel ? ", en papel" : ""}${dentro ? ", conectado" : ""}${x.don ? `, donó ${plata(x.don)}` : ""}</small></div><span class="sello ${x.debe ? "" : "ok"}">${x.debe ? "Debe " + plata(x.debe * precio()) : "Pagó " + plata(x.pag.length * precio())}</span></div>
          <div class="fila">${x.debe ? `<button class="oro" data-pago="${x.v}">Pagó ${plata(x.debe * precio())}</button>` : ""}<a class="btn" href="${esc(x.tel ? waLink(x.tel, textoBoleto(x)) : "https://wa.me/?text=" + encodeURIComponent(textoBoleto(x)))}" target="_blank" rel="noopener">${x.debe ? "Recordar por WhatsApp" : "Enviar boleto"}</a><button data-papel="${x.v}" aria-pressed="${x.papel}">${x.papel ? "En papel: sí" : "En papel: no"}</button><button class="linea" data-abre="${x.v}" aria-expanded="${ab}">${ab ? "Menos" : "Más"}</button></div>
          ${ab ? `<div class="vmas"><p>Código ${verCodigo(x.v)}${x.tel ? `. WhatsApp ${esc(x.tel)}` : ""}</p><div class="fila">${x.ts.map(t => `<button data-quita="${x.v}" data-t="${t}">Quitar la ${numTabla(t)}</button>`).join("")}</div>
            <form class="fila junta" data-suma="${x.v}"><input inputmode="text" placeholder="Agregar tablas: 47, 48" aria-label="Tablas para agregar" required><button>Agregar</button></form><form class="fila junta" data-dona="${x.v}"><input type="number" min="0" step="0.5" value="${x.don || ""}" placeholder="Donación extra en dólares" aria-label="Donación extra"><button>Guardar donación</button></form>
            <div class="fila"><button data-copia="${x.v}">Copiar su enlace</button>${x.pag.length ? `<button data-nopago="${x.v}">Deshacer el pago</button>` : ""}<button class="linea" data-libera="${x.v}">Liberar y borrar</button></div></div>` : ""}</article>`; }).join("") || `<p class="nota">${l.length ? "Nada coincide con esta búsqueda." : "Aquí aparecerá cada persona que separe o compre tablas."}</p>`;
    if (h !== hLista) $("#lista").innerHTML = hLista = h;
  }
  function pintarMapa() { const h = Object.keys(TABLAS).map(t => `<button data-mapa="${t}" class="${S.tablas[t] === "p" ? "pg" : S.tablas[t] ? "sp" : "li"}">${numTabla(t)}</button>`).join(""); if (h !== hMapa) $("#mapa").innerHTML = hMapa = h; }
  function total() { const { ids, malos } = leerNums($("#vt2").value), oc = ids.filter(t => S.tablas[t]); $("#vtot").textContent = malos.length ? `No existe la ${listar(malos)}. Van del 1 al ${TOTAL_TABLAS}.` : oc.length ? `Ya ocupada: ${numeros(oc)}.` : ids.length ? `${cuantas(ids.length)}, ${plata(ids.length * precio() + (Number($("#vdon").value) || 0))}.` : ""; return !malos.length && !oc.length && ids.length > 0; }

  const HOJA = (t, quien) => `<div class="ht">${t ? `<p>${esc(ev().nombre)}${quien ? `<b>${esc(quien)}</b>` : ""}</p><div class="hg">${LETRAS.map(l => `<b>${l}</b>`).join("")}${TABLAS[t].map(n => n ? `<i>${n}</i>` : `<i class="hl">★</i>`).join("")}</div><h3>Tabla ${numTabla(t)}</h3>` : ""}</div>`;
  const imprimir = h => { $("#hojas").innerHTML = h; setTimeout(print, 80); };
  // Orden por montones: al cortar el bloque completo, cada montón queda en orden.
  const hojas = l => { if (!l.length) return avisar("No hay tablas para imprimir.", true); const H = Math.ceil(l.length / 4); imprimir(Array.from({ length: H }, (_, h) => `<article class="h4">${[0, 1, 2, 3].map(p => HOJA(...(l[p * H + h] || [""]))).join("")}</article>`).join("")); };
  const vendidas = soloPapel => boletos().filter(x => !soloPapel || x.papel).sort((a, b) => a.n.localeCompare(b.n, "es")).flatMap(x => x.pag.map(t => [t, x.n]));
  const kit = () => imprimir(`<article class="hb">${Array.from({ length: 90 }, (_, i) => `<div><b>${letra(i + 1)}</b><i>${i + 1}</i></div>`).join("")}</article><article class="hc"><h2>Control del bingo</h2><p>Marca cada bola con una ficha cuando salga.</p><div>${LETRAS.map((l, j) => `<div><b>${l}</b>${Array.from({ length: 18 }, (_, i) => `<i>${j * 18 + i + 1}</i>`).join("")}</div>`).join("")}</div><table><tr><th>Ronda</th><th>Se gana con</th><th>Premio</th><th>Tabla ganadora</th></tr>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(8)}</table></article>`);
  function listaPapel() { const l = boletos().sort((a, b) => a.n.localeCompare(b.n, "es")), H = []; if (!l.length) return avisar("Todavía no hay ventas.", true); for (let i = 0; i < l.length; i += 30) H.push(l.slice(i, i + 30));
    imprimir(H.map((p, i) => `<article class="hl2"><h2>${esc(ev().nombre)}: compradores</h2><p>Hoja ${i + 1} de ${H.length}. ${plata(totales().plata)} recaudados.</p><table><tr><th>Nombre</th><th>Tablas</th><th>Estado</th><th>Premio o firma</th></tr>${p.map(x => `<tr><td>${esc(x.n)}</td><td>${numeros(x.ts)}</td><td>${x.debe ? "Debe " + plata(x.debe * precio()) : "Pagó"}${x.papel ? ", papel" : ""}</td><td></td></tr>`).join("")}</table></article>`).join("")); }
  function csv() {
    const c = t => { t = String(t); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; }, f = [["Nombre", "WhatsApp", "Tablas", "Cantidad", "Pagadas", "Debe", "Pagado", "Donación", "En papel", "Código"], ...boletos().sort((a, b) => a.n.localeCompare(b.n, "es")).map(x => [x.n, x.tel, x.ts.map(numTabla).join(" "), x.ts.length, x.pag.length, x.debe * precio(), x.pag.length * precio(), x.don, x.papel ? "Sí" : "No", verCodigo(x.v)])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + f.map(x => x.map(c).join(";")).join("\r\n")], { type: "text/csv" })); a.download = "ventas-bingo.csv"; a.click();
  }
  $("#filtro").oninput = () => pintarLista(boletos()); $("#vt2").oninput = $("#vdon").oninput = total; $("#dmapa").ontoggle = pintarMapa;
  $("#fventa").onsubmit = async e => {
    e.preventDefault(); if (!total()) return avisar($("#vtot").textContent || "Escribe los números de tabla.", true); const b = $("#fventa .oro"); if (b.disabled) return; b.disabled = true;
    const c = {}, ids = leerNums($("#vt2").value).ids, n = $("#vn").value.replace(/\s+/g, " ").trim(), pago = $("#vpag").checked; const v = nueva(c, { n, tel: $("#vtel").value.trim(), ids, pago, papel: $("#vpap").checked, don: Number($("#vdon").value) || 0 });
    const papel = $("#vpap").checked; if (await vender(c, `${n}: ${cuantas(ids.length)} ${pago ? "pagada" : "separada"}${ids.length > 1 ? "s" : ""}.${pago ? avisoRonda() : ""}`)) { $("#fventa").reset(); $("#vpap").checked = papel; abierta = ""; total(); k.pintar(); $("#vn").focus(); } b.disabled = false; return v;
  };
  $("#flista").onsubmit = async e => {
    e.preventDefault(); const c = {}, usadas = new Set(), quedan = [], mal = []; let ok = 0;
    for (const linea of $("#vlista").value.split("\n")) {
      if (!linea.trim()) continue; let n, resto;
      if (/[;\t]/.test(linea)) { const p = linea.split(/[;\t]/); n = p[0]; resto = p.slice(1).join(" ; "); } else { const m = linea.match(/^\s*(?:\d+[.)]\s+)?([^\d]+?)[\s,:-]*(\d.*)$/); n = m ? m[1] : linea; resto = m ? m[2] : ""; }
      n = n.replace(/^\s*\d+[.)]\s+/, "").replace(/\s+/g, " ").trim(); let tel = ""; resto = resto.replace(/\+?\d[\d ]{7,}\d/g, x => { const d = x.replace(/\D/g, ""); if (/^(\+?593|09)/.test(x.trim()) && d.length >= 9 && d.length <= 13) { tel = x.trim(); return " "; } return x; });
      const pago = /pag[oóa]/i.test(resto) && !/\b(no|falta|sin|debe|pendiente)\b/i.test(resto), { ids, malos } = leerNums(resto), oc = ids.filter(t => S.tablas[t] || usadas.has(t));
      const por = n.length < 2 ? "falta el nombre" : malos.length ? `no existe la ${listar(malos)}` : !ids.length ? "faltan los números de tabla" : oc.length ? `ya ocupada: ${numeros(oc)}` : "";
      if (por) { quedan.push(linea); mal.push(`${n || linea}: ${por}`); continue; } ids.forEach(t => usadas.add(t)); nueva(c, { n, tel, ids, pago, papel: false, don: 0 }); ok++;
    }
    if (ok && !await vender(c, `${ok} ${ok === 1 ? "venta agregada" : "ventas agregadas"}`)) return;
    $("#vlista").value = quedan.join("\n"); $("#nlista").textContent = mal.length ? `Quedaron por corregir: ${mal.join(". ")}.` : ""; if (!ok && !mal.length) avisar("Pega primero la lista.", true);
  };
  $("#fev").onsubmit = async e => {
    e.preventDefault(); const h = $("#evh").value, wa = $("#evw").value.trim(); if (wa && waNumero(wa).length < 9) return avisar("Revisa el número de WhatsApp.", true);
    const primera = !S.evento || S.evento.abierto === undefined, x = { nombre: $("#evn").value.trim() || EVENTO0.nombre, cuando: $("#evc").value.trim(), precio: Math.max(0, Number($("#evp").value) || 0), wa, pago: $("#evg").value.trim(), meta: Math.max(0, Number($("#evm").value) || 0), cierra: h ? new Date(h).getTime() : null, abierto: primera ? true : !!S.evento.abierto };
    const c = Object.fromEntries(Object.entries(x).map(([a, b]) => ["evento/" + a, b])); if (await vender(c, primera ? "Guardado. La venta por enlace ya está abierta" : "Evento guardado")) if (h && x.cierra < Date.now()) avisar("Ojo: la hora de cierre ya pasó, así que la venta está cerrada.", true);
  };
  $("#fpapel").onsubmit = e => { e.preventDefault(); const a = Math.max(1, Number($("#pde").value) || 1), b = Math.min(TOTAL_TABLAS, Number($("#pha").value) || TOTAL_TABLAS); if (b < a) return avisar("Revisa el rango.", true); const q = Object.fromEntries(vendidas()); hojas(Array.from({ length: b - a + 1 }, (_, i) => idTabla(a + i)).filter(t => !$("#pvac").checked || !S.tablas[t]).map(t => [t, q[t] || ""])); };
  app.addEventListener("submit", async e => {
    const d = e.target.dataset, v = d.suma || d.dona; if (!v) return; e.preventDefault(); const x = boletos().find(y => y.v === v), i = e.target.querySelector("input"); if (!x) return;
    if (d.dona) { const n = Math.max(0, Number(i.value) || 0); i.blur(); return vender({ [`contactos/${v}/don`]: n || null }, "Donación guardada"); }
    const { ids, malos } = leerNums(i.value), oc = ids.filter(t => S.tablas[t]); if (malos.length || oc.length || !ids.length) return avisar(malos.length ? `No existe la ${listar(malos)}.` : oc.length ? `Ya ocupada: ${numeros(oc)}.` : "Escribe los números.", true);
    const c = {}, b = { t: { ...x.b.t } }; i.blur(); for (const id of ids) { const s = slot(b); b.t[s] = id; c[`boletos/${v}/t/${s}`] = id; c["duenos/" + id] = { v, s }; c["tablas/" + id] = "s"; } await vender(c, "Agregadas, falta confirmar el pago");
  });
  async function clic(b) {
    const d = b.dataset, x = v => boletos().find(y => y.v === v); let y;
    if (d.filtro) { filtro = d.filtro; pintar(); }
    else if (d.abre) { abierta = abierta === d.abre ? "" : d.abre; pintarLista(boletos()); }
    else if (d.pago && (y = x(d.pago))) { const c = {}; y.ts.filter(t => !pagada(y.b, t)).forEach(t => { c[`boletos/${y.v}/p/${t}`] = valorPago(); c["tablas/" + t] = "p"; }); b.disabled = true; await vender(c, `${y.n} pagó ${plata(y.debe * precio())}.${avisoRonda()}`); b.disabled = false; }
    else if (d.nopago && (y = x(d.nopago))) { if (!confirm(`¿Deshacer el pago de ${y.n}? Sus tablas quedan separadas y no jugarán.`)) return true; const c = { [`boletos/${y.v}/p`]: null }; y.ts.forEach(t => c["tablas/" + t] = "s"); await vender(c, "Pago deshecho"); }
    else if (d.papel && (y = x(d.papel))) await vender({ [`contactos/${y.v}/papel`]: y.papel ? null : true });
    else if (d.quita && (y = x(d.quita))) { const t = d.t; if (y.ts.length === 1) return avisar("Es su única tabla. Usa Liberar y borrar.", true), true; if (!confirm(`¿Quitarle la tabla ${numTabla(t)} a ${y.n}?`)) return true; const c = { ["duenos/" + t]: null, ["tablas/" + t]: null }; Object.entries(y.b.t).forEach(([s, id]) => { if (id === t) c[`boletos/${y.v}/t/${s}`] = null; }); if (pagada(y.b, t)) c[`boletos/${y.v}/p/${t}`] = null; await vender(c, `La ${numTabla(t)} quedó libre`); }
    else if (d.libera && (y = x(d.libera))) { if (confirm(`¿Borrar la compra de ${y.n} y liberar ${numeros(y.ts)}?${y.pag.length ? ` Ya pagó ${plata(y.pag.length * precio())}.` : ""}`)) await vender(quitarC(y), "Tablas liberadas"); }
    else if (d.copia) copiarTexto(enlaceBoleto(d.copia));
    else if (d.mapa) { const t = d.mapa, o = S.duenos[t]; if (o) { $("#filtro").value = numTabla(t); filtro = "todas"; pintar(); avisar(`La ${numTabla(t)} es de ${(S.boletos[o.v] || {}).n || "alguien"}`); } else { $("#vt2").value = [...leerNums($("#vt2").value).ids.filter(i => i !== t), t].map(numTabla).join(", "); $("#dvr").open = true; total(); avisar(`La ${numTabla(t)} pasó a la venta rápida`); } }
    else if (b.id === "vazar") { const ya = leerNums($("#vt2").value).ids, l = Object.keys(TABLAS).filter(t => !S.tablas[t] && !ya.includes(t)); if (!l.length) avisar("No quedan tablas libres.", true); else { $("#vt2").value = [...ya, l[azarSeguro(l.length)]].map(numTabla).join(", "); total(); } }
    else if (b.id === "copiarE") copiarTexto(invitacion());
    else if (b.id === "abrirV") { const ab = ventaAbierta(ev()); const c = { "evento/abierto": !ab }; if (!ab && ev().cierra && ev().cierra < Date.now()) { c["evento/cierra"] = null; $("#evh").value = ""; } if (!S.evento) for (const [a, z] of Object.entries(EVENTO0)) c["evento/" + a] ??= z; await vender(c, ab ? "Venta por enlace cerrada" : "Venta por enlace abierta"); }
    else if (b.id === "csv") csv();
    else if (b.id === "soltarP") { const l = boletos().filter(z => z.debe); if (!l.length) return avisar("No hay tablas pendientes de pago."), true; if (!confirm(`¿Liberar las tablas sin pagar de ${l.length} ${l.length === 1 ? "persona" : "personas"}? Lo ya pagado no se toca.`)) return true;
      const c = {}; for (const z of l) { if (!z.pag.length && !z.don) Object.assign(c, quitarC(z)); else for (const [s, t] of Object.entries(z.b.t)) if (!pagada(z.b, t)) { if (z.pag.length) c[`boletos/${z.v}/t/${s}`] = null; if (z.pag.length) { c["duenos/" + t] = null; c["tablas/" + t] = null; } } } if (Object.keys(c).length) await vender(c, "Tablas liberadas"); }
    else if (b.id === "impP") hojas(vendidas(true));
    else if (b.id === "impT") hojas(vendidas());
    else if (b.id === "kit") kit();
    else if (b.id === "impL") listaPapel();
    else return false;
    return true;
  }
  return { pintar, clic, boletos, totales, activas: r => boletos().flatMap(x => x.ts.filter(t => juega(x.b, t, r)).map(t => ({ t, v: x.v, n: x.n, papel: x.papel }))) };
}

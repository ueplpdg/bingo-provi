async function vistaPantalla(net) {
  document.body.className = "pantalla";
  let esceV = null, ultV = 0, vistoT = -1, firma = "", gv = "", gan = {}, tomadas = 0, v = 0, ev = { ...EVENTO0 }, festejo = "";
  ciclo(async () => {
    const r = await net.leer("ronda"), sala = !r || r.estado === "sala"; v++;
    if (r && gv !== gidDe(r) + (r.gv || 0)) { gan = r.gv ? await net.leer("ganadores/" + gidDe(r)) || {} : {}; gv = gidDe(r) + (r.gv || 0); }
    if (v % 8 === 1) ev = { ...EVENTO0, ...(await net.leer("evento") || {}) };
    if (sala && v % 4 === 1) tomadas = (await net.claves("tablas")).length;
    const f = JSON.stringify([r, gan, tomadas, ev]); if (f === firma) return; firma = f;
    const bs = aBolas(r && r.bolas), gs = ganadoresDe(gan);
    app.innerHTML = `${LUCES}<header><p>${esc(CFG.institucion)}</p><h1>${r ? `Ronda ${r.n}: ${MODOS[r.modo].nombre}` : esc(ev.nombre)}</h1><p>${r && r.premio ? "Premio: " + esc(r.premio) : esc(r ? ev.nombre : ev.cuando || "Gracias por estar aquí")}</p></header>` +
      (sala ? `<main class="invita"><div class="qr">${qr(base())}</div><div><h2>${ventaAbierta(ev) ? "Escanea, compra tu tabla y juega" : "Escanea y entra con tu boleto"}</h2><p class="dir">${esc(base().replace(/^https?:\/\//, ""))}</p><p><b>${tomadas}</b> tablas ya tienen dueño${ventaAbierta(ev) ? `. Cada una cuesta ${plata(Number(ev.precio) || 0)}` : ""}</p>${metaBarra(ev)}</div></main>`
        : `<main><section class="grande"><div class="halo">${bola(r.ultima, "xl" + (r.total !== vistoT ? " entra" : ""))}</div><p class="frase">${r.ultima ? esc(r.frase || enLa(r.ultima)) : "Atentos, ya empieza"}</p><div class="antes">${bs.slice(-5, -1).reverse().map(n => bola(n, "s")).join("")}</div></section><section>${tableroHTML(bs, r.ultima)}${r.cerca && !gs.length ? `<p class="tension">${r.cerca === 1 ? "Una tabla está a un número del bingo" : `${r.cerca} tablas están a un número del bingo`}</p>` : ""}</section></main>`) +
      (gs.length ? `<div class="gano"><b>¡Bingo!</b> ${gs.map(g => `${esc(g.nombre)}, tabla ${numTabla(g.tabla)}${g.desempate ? ` (desempate: ${g.desempate})` : ""}`).join(" · ")}</div>` : "");
    const esce = r && r.estado === "jugando" || r && r.estado === "pausa" ? r.id + r.total + (r.frase || "") : "";
    if (esce && esceV !== null && esce !== esceV && r.anim && r.frase) mostrarEscena(r.anim, r.frase, r.ultima); else if (!esce || (esce !== esceV && r.ultima !== ultV)) quitarEscena();
    esceV = esce; ultV = r ? r.ultima : 0; vistoT = r ? r.total : -1;
    if (gs.length && festejo !== gv) { festejo = gv; confeti(); }
  }, 1000);
  document.addEventListener("dblclick", () => document.documentElement.requestFullscreen?.().catch(() => {}));
}

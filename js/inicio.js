(async () => {
  try {
    if (CFG.firebase.apiKey && !/^https?:\/\/.+/.test(CFG.firebase.databaseURL || "")) throw new Error("Falta databaseURL en config.js. Cópialo de Realtime Database > Datos.");
    const h = location.hash, net = conectar(CFG, h === "#control" || h === "#ventas" ? "control" : "jugador");
    addEventListener("hashchange", () => location.reload());
    if (net.modo === "local") document.body.dataset.prueba = "1";
    if (h === "#control" || h === "#ventas") await vistaControl(net, h === "#ventas");
    else if (h === "#pantalla") await vistaPantalla(net);
    else await vistaJugador(net);
    if (net.modo === "local") document.body.insertAdjacentHTML("afterbegin", `<p class="prueba">Modo de prueba: solo funciona en este navegador. <a href="#control">Control</a> <a href="#ventas">Ventas</a> <a href="#pantalla">Proyector</a> <a href="#">Comprar y jugar</a></p>`);
  } catch (e) {
    console.error(e);
    app.innerHTML = `<main class="caja"><h2>No se pudo conectar</h2><p>Revisa el internet y recarga la página. Si eres quien organiza, revisa config.js y las reglas en Firebase.</p><p class="nota">${esc(e.code || e.message)}</p></main>`;
  }
})();

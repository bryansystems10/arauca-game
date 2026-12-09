/* Arauca_Game — motor del juego */
(() => {
  "use strict";

  const C = window.CONFIG;
  const D = window.ARAUCA_DATA;
  const MISIONES = D.misiones;
  const CLAVE_LS = "arauca_game_v1";
  const $ = (id) => document.getElementById(id);

  // ---------- Estado ----------
  const estado = cargar() || {
    nombre: "",
    resultados: {},          // id -> { aciertos, puntos }
    activa: MISIONES[0].id,
    pos: { lat: D.inicio.lat, lng: D.inicio.lng },
    heading: D.inicio.heading
  };
  let modo = null;            // "google" | "embed"
  let pano = null, svService = null;
  let mapa = null, marcaJugador = null;
  const marcasMision = {};
  let misionCerca = null;
  let animacion = null;
  let timerFrame = null;

  function guardar() { try { localStorage.setItem(CLAVE_LS, JSON.stringify(estado)); } catch (_) {} }
  function cargar() { try { return JSON.parse(localStorage.getItem(CLAVE_LS)); } catch (_) { return null; } }

  // ---------- Geo ----------
  const R = 6371000, rad = (g) => g * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  function distancia(a, b) {
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function rumbo(a, b) {
    const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  function avanzar(p, heading, metros) {
    const d = metros / R, h = rad(heading), la = rad(p.lat), lo = rad(p.lng);
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(h));
    const lo2 = lo + Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    return { lat: deg(la2), lng: deg(lo2) };
  }
  const fmtDist = (m) => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Utilidades UI ----------
  let toastT = null;
  function toast(msg, ms = 2800) {
    const t = $("toast"); t.textContent = msg; t.classList.add("ver");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("ver"), ms);
  }
  const misionPor = (id) => MISIONES.find((m) => m.id === id);
  const totalPuntos = () => Object.values(estado.resultados).reduce((s, r) => s + r.puntos, 0);
  const completadas = () => MISIONES.filter((m) => estado.resultados[m.id]).length;

  function actualizarHUD() {
    $("hudNombre").textContent = estado.nombre || "Llanero";
    $("hudPuntos").textContent = totalPuntos();
    $("hudMisiones").textContent = `${completadas()}/${MISIONES.length}`;
  }

  // ---------- Inicio ----------
  $("inNombre").value = estado.nombre || "";
  $("inClave").value = C.GOOGLE_MAPS_API_KEY || localStorage.getItem("arauca_game_clave") || "";
  $("btnJugar").addEventListener("click", empezar);
  $("inNombre").addEventListener("keydown", (e) => { if (e.key === "Enter") empezar(); });

  function empezar() {
    estado.nombre = $("inNombre").value.trim() || "Llanero sin nombre";
    const clave = $("inClave").value.trim();
    if (clave && !C.GOOGLE_MAPS_API_KEY) localStorage.setItem("arauca_game_clave", clave);
    if (!clave) localStorage.removeItem("arauca_game_clave");
    guardar();
    $("inicio").hidden = true;
    ["hud", "brujula", "minimapaWrap"].forEach((id) => ($(id).hidden = false));
    crearMinimapa();
    pintarLista();
    actualizarHUD();
    if (clave) cargarGoogle(clave); else iniciarEmbed();
    setTimeout(() => toast(`¡Bienvenido, ${estado.nombre}! Abre 📜 Misiones y camina hasta el primer lugar.`, 4500), 600);
  }

  // ---------- Minimapa (Leaflet + OSM) ----------
  function iconoMision(m) {
    const hecha = !!estado.resultados[m.id], activa = estado.activa === m.id;
    return L.divIcon({
      className: "",
      html: `<div class="mision-pin ${hecha ? "hecha" : ""} ${activa ? "activa" : ""}"><span>${hecha ? "✔" : D.guias[m.guia].emoji}</span></div>`,
      iconSize: [30, 30], iconAnchor: [15, 30]
    });
  }
  function crearMinimapa() {
    mapa = L.map("minimapa", { zoomControl: false, attributionControl: true }).setView([estado.pos.lat, estado.pos.lng], 17);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap"
    }).addTo(mapa);
    MISIONES.forEach((m) => {
      marcasMision[m.id] = L.marker([m.lat, m.lng], { icon: iconoMision(m), title: m.lugar })
        .addTo(mapa)
        .on("click", () => fijarActiva(m.id))
        .bindTooltip(m.lugar, { direction: "top", offset: [0, -28] });
      L.circle([m.lat, m.lng], { radius: C.RADIO_LLEGADA, color: "#c2462b", weight: 1, fillOpacity: .08 }).addTo(mapa);
    });
    marcaJugador = L.marker([estado.pos.lat, estado.pos.lng], {
      icon: L.divIcon({ className: "jugador-icono", html: '<div class="cono" id="conoJugador"></div>', iconSize: [34, 34], iconAnchor: [17, 17] }),
      zIndexOffset: 1000, interactive: false
    }).addTo(mapa);
    mapa.on("click", (e) => irA({ lat: e.latlng.lat, lng: e.latlng.lng }));
    $("btnAgrandar").addEventListener("click", () => {
      $("minimapaWrap").classList.toggle("grande");
      setTimeout(() => mapa.invalidateSize(), 280);
    });
  }
  function refrescarMarcas() { MISIONES.forEach((m) => marcasMision[m.id].setIcon(iconoMision(m))); }

  // ---------- Posición del jugador ----------
  function alMoverse(pos, heading, centrar = true) {
    estado.pos = pos;
    if (heading != null) estado.heading = heading;
    marcaJugador.setLatLng([pos.lat, pos.lng]);
    const cono = document.getElementById("conoJugador");
    if (cono) cono.style.transform = `rotate(${estado.heading}deg)`;
    if (centrar && !$("minimapaWrap").classList.contains("grande")) mapa.panTo([pos.lat, pos.lng], { animate: false });
    actualizarBrujula();
    revisarLlegada();
    guardarPosDiferido();
  }
  let tGuardar = null;
  function guardarPosDiferido() { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 800); }

  function actualizarBrujula() {
    const m = misionPor(estado.activa);
    if (!m) { $("brujulaLugar").textContent = "¡Todas las misiones listas!"; $("brujulaDist").textContent = ""; return; }
    const d = distancia(estado.pos, m), r = rumbo(estado.pos, m);
    $("brujulaGuia").textContent = `${D.guias[m.guia].nombre} te espera en`;
    $("brujulaLugar").textContent = m.lugar;
    $("brujulaDist").textContent = d <= C.RADIO_LLEGADA ? "¡Llegaste!" : fmtDist(d);
    $("flecha").style.transform = `rotate(${r - estado.heading - 90}deg)`;
  }

  function revisarLlegada() {
    let cerca = null, mejor = Infinity;
    for (const m of MISIONES) {
      const d = distancia(estado.pos, m);
      if (d <= C.RADIO_LLEGADA && d < mejor) { mejor = d; cerca = m; }
    }
    if (cerca && (!misionCerca || misionCerca.id !== cerca.id)) {
      misionCerca = cerca;
      $("llegadaAvatar").textContent = D.guias[cerca.guia].emoji;
      $("llegadaLugar").textContent = cerca.lugar;
      $("btnHablar").textContent = estado.resultados[cerca.id] ? "Repetir misión" : `Hablar con ${D.guias[cerca.guia].nombre}`;
      $("llegada").hidden = false;
      if (!estado.resultados[cerca.id]) toast(`📍 Llegaste a ${cerca.lugar}`);
    } else if (!cerca && misionCerca) {
      misionCerca = null; $("llegada").hidden = true;
    }
  }
  $("btnHablar").addEventListener("click", () => misionCerca && abrirMision(misionCerca));

  // ---------- Modo Google Maps JavaScript API ----------
  function cargarGoogle(clave) {
    window.gm_authFailure = () => {
      toast("La clave de Google Maps fue rechazada. Seguimos con el Street View embebido.", 5000);
      localStorage.removeItem("arauca_game_clave");
      iniciarEmbed();
    };
    window.__araucaGoogleListo = iniciarGoogle;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(clave)}&callback=__araucaGoogleListo&v=weekly&language=es&region=CO&loading=async`;
    s.async = true;
    s.onerror = () => { toast("No se pudo cargar Google Maps. Usando Street View embebido.", 4500); iniciarEmbed(); };
    document.head.appendChild(s);
  }

  function iniciarGoogle() {
    if (modo === "embed") return;
    modo = "google";
    $("modoTxt").textContent = "Street View · clic en el mapa para saltar";
    $("sv").hidden = false; $("svFrame").hidden = true; $("mando").hidden = true;
    svService = new google.maps.StreetViewService();
    pano = new google.maps.StreetViewPanorama($("sv"), {
      pov: { heading: estado.heading, pitch: 0 },
      addressControl: false, fullscreenControl: false, motionTracking: false,
      showRoadLabels: true, linksControl: true, clickToGo: true, zoomControl: true,
      panControl: false, enableCloseButton: false
    });
    pano.addListener("position_changed", () => {
      const p = pano.getPosition(); if (p) alMoverse({ lat: p.lat(), lng: p.lng() }, null);
    });
    pano.addListener("pov_changed", () => {
      estado.heading = pano.getPov().heading;
      const cono = document.getElementById("conoJugador");
      if (cono) cono.style.transform = `rotate(${estado.heading}deg)`;
      actualizarBrujula();
    });
    buscarPano(estado.pos, 150, (ok) => {
      if (!ok) buscarPano(D.inicio, 400, (ok2) => { if (!ok2) toast("No hay Street View cerca. Usa el minimapa para moverte.", 5000); });
    });
  }

  function buscarPano(pos, radio, cb) {
    svService.getPanorama({
      location: pos, radius: radio,
      preference: google.maps.StreetViewPreference.NEAREST,
      sources: [google.maps.StreetViewSource.OUTDOOR]
    }, (data, status) => {
      if (status === google.maps.StreetViewStatus.OK) { pano.setPano(data.location.pano); pano.setVisible(true); cb && cb(true); }
      else cb && cb(false);
    });
  }

  // ---------- Modo Street View embebido (sin clave) ----------
  function iniciarEmbed() {
    modo = "embed";
    $("sv").hidden = true; $("svFrame").hidden = false; $("mando").hidden = false;
    $("modoTxt").textContent = "WASD / flechas · clic en el mapa para cabalgar";
    actualizarFrame(true);
    alMoverse(estado.pos, estado.heading);
  }
  function urlEmbed(p, h) {
    return `https://www.google.com/maps?layer=c&cbll=${p.lat.toFixed(6)},${p.lng.toFixed(6)}&cbp=11,${Math.round(h)},0,0,0&output=svembed`;
  }
  function actualizarFrame(ya) {
    if (modo !== "embed") return;
    clearTimeout(timerFrame);
    timerFrame = setTimeout(() => { $("svFrame").src = urlEmbed(estado.pos, estado.heading); }, ya ? 0 : 650);
  }
  function paso(metros) {
    cancelarAnimacion();
    alMoverse(avanzar(estado.pos, estado.heading, metros), estado.heading);
    actualizarFrame();
  }
  function girar(grados) {
    cancelarAnimacion();
    estado.heading = (estado.heading + grados + 360) % 360;
    alMoverse(estado.pos, estado.heading, false);
    actualizarFrame();
  }
  function cancelarAnimacion() { if (animacion) { cancelAnimationFrame(animacion); animacion = null; } }

  // Ir a un punto del minimapa
  function irA(destino) {
    if (modo === "google") {
      const d = distancia(estado.pos, destino);
      if (d > C.SALTO_MAX_METROS) { toast(`Muy lejos (${fmtDist(d)}). Camina por las calles o haz clic más cerca.`); return; }
      buscarPano(destino, 60, (ok) => { if (!ok) toast("Ahí no hay Street View. Prueba sobre una calle."); });
      return;
    }
    cancelarAnimacion();
    const origen = { ...estado.pos }, total = distancia(origen, destino);
    if (total < 2) return;
    const h = rumbo(origen, destino), dur = (total / C.VELOCIDAD_CABALLO) * 1000;
    const t0 = performance.now();
    toast(`🐎 Cabalgando ${fmtDist(total)}…`, Math.min(dur + 600, 4000));
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      alMoverse({ lat: origen.lat + (destino.lat - origen.lat) * k, lng: origen.lng + (destino.lng - origen.lng) * k }, h);
      if (k < 1) animacion = requestAnimationFrame(tick);
      else { animacion = null; actualizarFrame(true); }
    };
    animacion = requestAnimationFrame(tick);
  }

  // Teclado y mando
  window.addEventListener("keydown", (e) => {
    if (modo !== "embed" || !$("modal").hidden || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") paso(C.PASO_METROS);
    else if (k === "s" || k === "arrowdown") paso(-C.PASO_METROS);
    else if (k === "a" || k === "arrowleft") girar(-30);
    else if (k === "d" || k === "arrowright") girar(30);
    else return;
    e.preventDefault();
  });
  document.querySelectorAll("#mando button").forEach((b) => {
    const acc = { adelante: () => paso(C.PASO_METROS), atras: () => paso(-C.PASO_METROS), izq: () => girar(-30), der: () => girar(30) }[b.dataset.acc];
    let rep = null;
    const parar = () => clearInterval(rep);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); acc(); rep = setInterval(acc, 220); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, parar));
  });

  // ---------- Lista de misiones ----------
  function pintarLista() {
    const ul = $("listaMisiones"); ul.innerHTML = "";
    MISIONES.forEach((m, i) => {
      const r = estado.resultados[m.id];
      const li = document.createElement("li");
      li.className = `${estado.activa === m.id ? "activa" : ""} ${r ? "hecha" : ""}`;
      const d = distancia(estado.pos, m);
      li.innerHTML = `
        <div class="avatar">${r ? "✔" : D.guias[m.guia].emoji}</div>
        <div class="info"><b>${i + 1}. ${esc(m.titulo)}</b><small>${esc(m.lugar)}</small><br><span class="tag">${esc(m.categoria)}</span></div>
        <div class="estado">${r ? `${"★".repeat(r.aciertos)}${"☆".repeat(m.preguntas.length - r.aciertos)}` : fmtDist(d)}</div>`;
      li.addEventListener("click", () => { fijarActiva(m.id); $("panel").hidden = true; });
      ul.appendChild(li);
    });
  }
  function fijarActiva(id) {
    estado.activa = id; guardar(); refrescarMarcas(); actualizarBrujula(); pintarLista();
    const m = misionPor(id);
    toast(`🎯 Misión: ${m.titulo} — camina hasta ${m.lugar} (${fmtDist(distancia(estado.pos, m))})`, 3800);
  }
  function siguientePendiente() {
    const pend = MISIONES.filter((m) => !estado.resultados[m.id]);
    if (!pend.length) return null;
    return pend.reduce((a, b) => (distancia(estado.pos, a) < distancia(estado.pos, b) ? a : b));
  }

  // ---------- Misión (preguntas) ----------
  let sesion = null;
  function abrirMision(m) {
    const g = D.guias[m.guia];
    $("mAvatar").textContent = g.emoji; $("mGuia").textContent = g.nombre;
    $("mGuiaRol").textContent = g.rol; $("mCategoria").textContent = m.categoria;
    sesion = { m, i: 0, aciertos: 0, marcas: [] };
    $("mBody").innerHTML = `
      <div class="lugar">${esc(m.lugar)}</div>
      <h4>${esc(m.titulo)}</h4>
      <p class="dialogo">“${esc(m.intro)}”</p>
      <div class="acciones"><button class="btn" id="mEmpezar">Echar pa'lante →</button></div>`;
    $("modal").hidden = false;
    $("mEmpezar").focus();
    $("mEmpezar").addEventListener("click", () => pregunta());
  }
  function barra() {
    return `<div class="progreso">${sesion.m.preguntas.map((_, k) =>
      `<i class="${sesion.marcas[k] === true ? "ok" : sesion.marcas[k] === false ? "mal" : k === sesion.i ? "ahora" : ""}"></i>`).join("")}</div>`;
  }
  function pregunta() {
    const p = sesion.m.preguntas[sesion.i];
    $("mBody").innerHTML = `
      ${barra()}
      <div class="lugar">Pregunta ${sesion.i + 1} de ${sesion.m.preguntas.length}</div>
      <h4>${esc(p.q)}</h4>
      <div class="opciones">${p.o.map((t, k) => `<button class="opcion" data-k="${k}">${String.fromCharCode(65 + k)}. ${esc(t)}</button>`).join("")}</div>
      <div id="mFeedback"></div>`;
    $("mBody").querySelectorAll(".opcion").forEach((b) => b.addEventListener("click", () => responder(+b.dataset.k)));
  }
  function responder(k) {
    const p = sesion.m.preguntas[sesion.i], bien = k === p.correcta;
    sesion.marcas[sesion.i] = bien; if (bien) sesion.aciertos++;
    $("mBody").querySelectorAll(".opcion").forEach((b) => {
      b.disabled = true;
      const kk = +b.dataset.k;
      if (kk === p.correcta) b.classList.add("bien");
      else if (kk === k) b.classList.add("mal");
    });
    $("mBody").querySelector(".progreso").outerHTML = barra();
    const ultima = sesion.i === sesion.m.preguntas.length - 1;
    $("mFeedback").innerHTML = `
      <div class="saber"><b>${bien ? "¡Eso es, compa! " : "¡Ay, se le fue el toro! "}</b>${esc(p.saber)}</div>
      <div class="acciones"><button class="btn" id="mSig">${ultima ? "Ver resultado" : "Siguiente →"}</button></div>`;
    $("mSig").focus();
    $("mSig").addEventListener("click", () => { if (ultima) terminar(); else { sesion.i++; pregunta(); } });
  }
  function terminar() {
    const { m, aciertos } = sesion, n = m.preguntas.length;
    const puntos = aciertos * C.PUNTOS_POR_ACIERTO;
    const previo = estado.resultados[m.id];
    if (!previo || previo.puntos < puntos) estado.resultados[m.id] = { aciertos, puntos };
    const sig = siguientePendiente();
    estado.activa = sig ? sig.id : null;
    guardar(); actualizarHUD(); refrescarMarcas(); pintarLista(); actualizarBrujula();
    const frase = aciertos === n ? "¡Llanero de pura cepa! Ni el más baquiano lo hace mejor."
      : aciertos >= n - 1 ? "¡Bien jineteado! Le faltó poquito."
      : "No se me achicopale: el que no se cae no aprende a montar.";
    $("mBody").innerHTML = `
      ${barra()}
      <div class="estrellas">${"★".repeat(aciertos)}${"☆".repeat(n - aciertos)}</div>
      <h4 style="text-align:center">${aciertos} de ${n} · +${puntos} puntos</h4>
      <p class="dialogo">“${frase}”</p>
      <div class="acciones">
        <button class="btn ghost" id="mOtra">Repetir</button>
        ${sig ? `<button class="btn" id="mSigMision">Siguiente: ${esc(sig.lugar)} →</button>`
              : `<button class="btn" id="mCert">🏅 Ver certificado</button>`}
      </div>`;
    $("mOtra").addEventListener("click", () => abrirMision(m));
    if (sig) $("mSigMision").addEventListener("click", () => { cerrarModal(); fijarActiva(sig.id); });
    else $("mCert").addEventListener("click", certificado);
  }
  function cerrarModal() { $("modal").hidden = true; sesion = null; }
  $("mCerrar").addEventListener("click", cerrarModal);
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") cerrarModal(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") { cerrarModal(); $("panel").hidden = true; $("menu").hidden = true; } });

  // ---------- Certificado y ayuda ----------
  function titulo(pct) {
    if (pct >= .9) return "Llanero de pura cepa";
    if (pct >= .7) return "Coleador de sabana";
    if (pct >= .4) return "Cabrestero en camino";
    return "Becerro en aprendizaje";
  }
  function certificado() {
    const max = MISIONES.reduce((s, m) => s + m.preguntas.length, 0) * C.PUNTOS_POR_ACIERTO;
    const pts = totalPuntos();
    $("mAvatar").textContent = "🏅"; $("mGuia").textContent = "Certificado"; $("mGuiaRol").textContent = "Arauca_Game"; $("mCategoria").textContent = "Araucanidad";
    $("mBody").innerHTML = `
      <div class="certificado">
        <small>La Villa de Santa Bárbara de Arauca certifica que</small>
        <div class="nombre">${esc(estado.nombre)}</div>
        <small>completó ${completadas()} de ${MISIONES.length} misiones llaneras con</small>
        <h4>${pts} / ${max} puntos</h4>
        <div class="tag" style="font-size:.9rem">${titulo(pts / max)}</div>
        <p class="nota" style="color:#5a3b22">${new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}</p>
      </div>
      <div class="acciones"><button class="btn ghost" id="mImprimir">🖨 Imprimir</button><button class="btn" id="mOk">Seguir jugando</button></div>`;
    $("modal").hidden = false; $("menu").hidden = true;
    $("mImprimir").addEventListener("click", () => window.print());
    $("mOk").addEventListener("click", cerrarModal);
  }
  function ayuda() {
    $("mAvatar").textContent = "🤠"; $("mGuia").textContent = "Cómo se juega"; $("mGuiaRol").textContent = "Don Ceferino explica"; $("mCategoria").textContent = "Ayuda";
    $("mBody").innerHTML = `
      <p class="dialogo">“Mire, compa: esto es caminar el pueblo y saber de lo nuestro.”</p>
      <ol style="line-height:1.6">
        <li>Abre <b>📜 Misiones</b> y elige una. La <b>brújula</b> de arriba te señala hacia dónde ir y a cuántos metros está.</li>
        <li><b>Camina</b> por Arauca:
          <ul>
            <li>Con clave de Google: usa las flechas blancas sobre la calle en Street View, o haz clic en el minimapa (hasta ${C.SALTO_MAX_METROS} m).</li>
            <li>Sin clave: <b>W/↑</b> avanzar, <b>S/↓</b> retroceder, <b>A/←</b> y <b>D/→</b> girar, o haz clic en el minimapa para cabalgar. Arrastra la vista 360° para mirar alrededor (luego haz clic fuera para volver al teclado).</li>
          </ul></li>
        <li>Al estar a ${C.RADIO_LLEGADA} m del lugar, aparece el guía. Responde sus 3 preguntas: cada acierto vale ${C.PUNTOS_POR_ACIERTO} puntos.</li>
        <li>Completa las ${MISIONES.length} misiones y saca tu <b>certificado</b> de llanero.</li>
      </ol>
      <div class="acciones"><button class="btn" id="mOk">¡Listo!</button></div>`;
    $("modal").hidden = false; $("menu").hidden = true;
    $("mOk").addEventListener("click", cerrarModal);
  }

  // ---------- Botones generales ----------
  $("btnMisiones").addEventListener("click", () => { pintarLista(); $("menu").hidden = true; $("panel").hidden = !$("panel").hidden; });
  $("btnMenu").addEventListener("click", () => { $("panel").hidden = true; $("menu").hidden = !$("menu").hidden; });
  document.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => ($(b.dataset.cerrar).hidden = true)));
  $("btnCertificado").addEventListener("click", certificado);
  $("btnAyuda").addEventListener("click", ayuda);
  $("btnInicio").addEventListener("click", () => {
    $("menu").hidden = true;
    if (modo === "google") buscarPano(D.inicio, 150);
    else { cancelarAnimacion(); alMoverse({ lat: D.inicio.lat, lng: D.inicio.lng }, D.inicio.heading); actualizarFrame(true); }
  });
  $("btnReiniciar").addEventListener("click", () => {
    if (!confirm("¿Borrar tu progreso y empezar de nuevo?")) return;
    localStorage.removeItem(CLAVE_LS); location.reload();
  });
})();

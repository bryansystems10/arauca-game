/* Arauca_Game — motor del juego */
(() => {
  "use strict";

  const C = window.CONFIG;
  const D = window.ARAUCA_DATA;
  const MISIONES = D.misiones;
  const CLAVE_LS = "arauca_game_v1";
  const $ = (id) => document.getElementById(id);
  const VELOCIDAD = { paso: 4, trote: 9, galope: 18 };   // m/s en el juego
  const NOMBRE_AND = { paso: "al paso", trote: "al trote", galope: "al galope" };
  const CADA_VISTA_M = 32;                                  // metros entre fotos de Street View al cabalgar

  // ---------- Estado ----------
  const estado = Object.assign({
    nombre: "",
    resultados: {},
    activa: MISIONES[0].id,
    pos: { lat: D.inicio.lat, lng: D.inicio.lng },
    heading: D.inicio.heading,
    andadura: "trote"
  }, cargar() || {});
  let modo = null;                 // "google" | "embed"
  let pano = null, svService = null;
  let mapa = null, marcaJugador = null, lineaRutaFondo = null, lineaRuta = null, marcaDestino = null;
  const marcasMision = {};
  let misionCerca = null;

  // Ruta
  let ruta = null, sRuta = 0, destino = null;    // destino: { lat, lng, nombre, mision? }
  let cabalgando = false, rafCabalgar = null, ultimoT = 0, sUltimaVista = 0, ultimoRecalculo = 0;

  function guardar() { try { localStorage.setItem(CLAVE_LS, JSON.stringify(estado)); } catch (_) {} }
  function cargar() { try { return JSON.parse(localStorage.getItem(CLAVE_LS)); } catch (_) { return null; } }

  // ---------- Geo ----------
  const R = 6371000, rad = (g) => g * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  function distancia(a, b) {
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function avanzar(p, heading, metros) {
    const d = metros / R, h = rad(heading), la = rad(p.lat), lo = rad(p.lng);
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(h));
    const lo2 = lo + Math.atan2(Math.sin(h) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    return { lat: deg(la2), lng: deg(lo2) };
  }
  const difAng = (a, b) => ((b - a + 540) % 360) - 180;
  const fmtDist = (m) => m < 1000 ? `${Math.max(0, Math.round(m / 5) * 5)} m` : `${(m / 1000).toFixed(1)} km`;
  const fmtTiempo = (s) => s < 60 ? "menos de 1 min" : `${Math.round(s / 60)} min`;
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

  // Íconos de maniobra (flechas estilo navegador)
  const FLECHAS = {
    salida: '<path d="M12 21V7M6 12l6-6 6 6"/>',
    recto: '<path d="M12 21V4M6 10l6-6 6 6"/>',
    der: '<path d="M7 21v-8a4 4 0 0 1 4-4h9M15 4l5 5-5 5"/>',
    izq: '<path d="M17 21v-8a4 4 0 0 0-4-4H4M9 4L4 9l5 5"/>',
    "leve-der": '<path d="M8 21v-7l9-9M10 5h7v7"/>',
    "leve-izq": '<path d="M16 21v-7L7 5M14 5H7v7"/>',
    vuelta: '<path d="M8 21V9a4 4 0 0 1 8 0v6M12 12l4 4 4-4"/>',
    llegada: '<path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  const icono = (tipo, color = "currentColor") =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${FLECHAS[tipo] || FLECHAS.recto}</svg>`;

  // ---------- Inicio ----------
  $("inNombre").value = estado.nombre || "";
  // Si otra página mete el juego en un iframe, Google ve nuestro dominio y cobraría a nuestra clave.
  const enMarco = (() => { try { return window.top !== window.self; } catch (_) { return true; } })();
  // Con la clave del juego en config.js, el campo de clave sobra (y solo invitaría a copiarla).
  if (C.GOOGLE_MAPS_API_KEY) $("claveBox").hidden = true;
  else $("inClave").value = localStorage.getItem("arauca_game_clave") || "";
  $("btnJugar").addEventListener("click", empezar);
  $("inNombre").addEventListener("keydown", (e) => { if (e.key === "Enter") empezar(); });
  Llanero.crear($("llaneroWrap"));
  const callesListas = Rutas.cargar("data/calles.json?v=7").catch(() => toast("No se pudo cargar el mapa de calles.", 5000));

  function empezar() {
    estado.nombre = $("inNombre").value.trim() || "Llanero sin nombre";
    const propia = $("inClave").value.trim();
    if (!C.GOOGLE_MAPS_API_KEY) {
      if (propia) localStorage.setItem("arauca_game_clave", propia); else localStorage.removeItem("arauca_game_clave");
    }
    const clave = enMarco ? "" : (C.GOOGLE_MAPS_API_KEY || propia);
    if (enMarco) setTimeout(() => toast("Para la vista completa de Street View abre el juego en bryansystems10.github.io/arauca-game", 7000), 5200);
    guardar();
    $("inicio").hidden = true;
    ["hud", "ruta", "minimapaWrap"].forEach((id) => ($(id).hidden = false));
    crearMinimapa();
    pintarLista();
    actualizarHUD();
    marcarAndadura();
    if (clave) cargarGoogle(clave); else iniciarEmbed();
    callesListas.then(() => fijarDestinoMision(estado.activa, false));
    setTimeout(() => toast(`¡Bienvenido, ${estado.nombre}! Pulsa ▶ Cabalgar y el llanero te lleva por las calles.`, 4500), 600);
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
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapa);
    lineaRutaFondo = L.polyline([], { color: "#1557b0", weight: 9, opacity: .9, lineCap: "round", lineJoin: "round" }).addTo(mapa);
    lineaRuta = L.polyline([], { color: "#4f9bff", weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(mapa);
    MISIONES.forEach((m) => {
      marcasMision[m.id] = L.marker([m.lat, m.lng], { icon: iconoMision(m), title: m.lugar })
        .addTo(mapa)
        .on("click", () => fijarActiva(m.id))
        .bindTooltip(m.lugar, { direction: "top", offset: [0, -28] });
      L.circle([m.lat, m.lng], { radius: C.RADIO_LLEGADA, color: "#c2462b", weight: 1, fillOpacity: .08, interactive: false }).addTo(mapa);
    });
    marcaJugador = L.marker([estado.pos.lat, estado.pos.lng], {
      icon: L.divIcon({ className: "jugador-icono", html: '<div class="cono" id="conoJugador"></div><div class="jinetito">🏇</div>', iconSize: [34, 34], iconAnchor: [17, 17] }),
      zIndexOffset: 1000, interactive: false
    }).addTo(mapa);
    mapa.on("click", (e) => irAPunto({ lat: e.latlng.lat, lng: e.latlng.lng }));
    $("btnAgrandar").addEventListener("click", () => {
      $("minimapaWrap").classList.toggle("grande");
      setTimeout(() => { mapa.invalidateSize(); if (ruta) encuadrarRuta(); }, 280);
    });
  }
  function refrescarMarcas() { MISIONES.forEach((m) => marcasMision[m.id].setIcon(iconoMision(m))); }
  function encuadrarRuta() {
    if (!ruta || !$("minimapaWrap").classList.contains("grande")) return;
    mapa.fitBounds(L.latLngBounds(ruta.puntos.map((p) => [p.lat, p.lng])), { padding: [20, 20] });
  }

  // ---------- Posición del jugador ----------
  function alMoverse(pos, heading) {
    const antes = estado.heading;
    estado.pos = { lat: pos.lat, lng: pos.lng };
    if (heading != null) {
      estado.heading = (heading + 360) % 360;
      Llanero.girar(difAng(antes, estado.heading));
    }
    marcaJugador.setLatLng([pos.lat, pos.lng]);
    const cono = document.getElementById("conoJugador");
    if (cono) cono.style.transform = `rotate(${estado.heading}deg)`;
    if (!$("minimapaWrap").classList.contains("grande")) mapa.panTo([pos.lat, pos.lng], { animate: false });
    if (!cabalgando) seguirRutaManual();
    actualizarRutaUI();
    revisarLlegada();
    guardarPosDiferido();
  }
  let tGuardar = null;
  function guardarPosDiferido() { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 800); }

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
      if (!estado.resultados[cerca.id]) {
        toast(`📍 Llegaste a ${cerca.lugar}`);
        if (cabalgando && destino && destino.mision === cerca.id) detenerCabalgata(true);
      }
    } else if (!cerca && misionCerca) {
      misionCerca = null; $("llegada").hidden = true;
    }
  }
  $("btnHablar").addEventListener("click", () => misionCerca && abrirMision(misionCerca));

  // ---------- Rutas (tipo Google Maps) ----------
  function fijarDestinoMision(id, avisar = true) {
    const m = misionPor(id);
    if (!m) { destino = null; ruta = null; dibujarRuta(); actualizarRutaUI(); return; }
    destino = { lat: m.lat, lng: m.lng, nombre: m.lugar, mision: m.id };
    recalcularRuta();
    if (avisar && ruta) toast(`🎯 ${m.titulo}: ${fmtDist(ruta.total)} hasta ${m.lugar}`, 3500);
  }
  function recalcularRuta() {
    if (!destino || !Rutas.listo) return;
    ultimoRecalculo = performance.now();
    ruta = Rutas.calcular(estado.pos, destino, destino.nombre);
    sRuta = 0; sUltimaVista = 0;
    dibujarRuta(); pintarPasos(); actualizarRutaUI(); encuadrarRuta();
    if (marcaDestino) { mapa.removeLayer(marcaDestino); marcaDestino = null; }
    if (destino && !destino.mision) {
      marcaDestino = L.circleMarker([destino.lat, destino.lng], { radius: 7, color: "#fff", weight: 3, fillColor: "#ea4335", fillOpacity: 1 }).addTo(mapa);
    }
  }
  let tDibujo = 0;
  function dibujarRuta(forzar = true) {
    if (!lineaRuta) return;
    const ahora = performance.now();
    if (!forzar && ahora - tDibujo < 120) return;
    tDibujo = ahora;
    const pts = ruta ? Rutas.restante(ruta, sRuta) : [];
    lineaRuta.setLatLngs(pts); lineaRutaFondo.setLatLngs(pts);
  }
  function pasoSiguiente() {
    if (!ruta) return null;
    return ruta.pasos.find((p) => p.en > sRuta + 4) || ruta.pasos[ruta.pasos.length - 1];
  }
  function actualizarRutaUI() {
    if (!ruta) {
      $("rIcono").innerHTML = icono("llegada");
      $("rEn").textContent = destino ? "Sin ruta" : "¡Misiones completas!";
      $("rTxt").textContent = destino ? "Muévete hasta una calle para calcular la ruta." : "Eres llanero de pura cepa.";
      $("rTiempo").textContent = ""; $("rDist").textContent = ""; $("rDestino").textContent = "";
      return;
    }
    const p = pasoSiguiente(), falta = Math.max(0, ruta.total - sRuta);
    $("rIcono").innerHTML = icono(p.tipo);
    $("rEn").textContent = p.tipo === "llegada" && falta < 15 ? "Llegaste" : fmtDist(p.en - sRuta);
    $("rTxt").textContent = p.txt;
    $("rTiempo").textContent = fmtTiempo(falta / VELOCIDAD[estado.andadura]);
    $("rDist").textContent = `(${fmtDist(falta)}) ${NOMBRE_AND[estado.andadura]}`;
    $("rDestino").textContent = `Hacia ${destino.nombre}`;
    const items = $("rPasos").children;
    ruta.pasos.forEach((q, k) => items[k] && items[k].classList.toggle("hecho", q.en <= sRuta + 4 && q.tipo !== "llegada"));
  }
  function pintarPasos() {
    $("rPasos").innerHTML = ruta ? ruta.pasos.map((p, k) => {
      const sig = ruta.pasos[k + 1];
      return `<li>${icono(p.tipo, "#1a73e8")}<span>${esc(p.txt)}</span><small>${sig ? fmtDist(sig.en - p.en) : ""}</small></li>`;
    }).join("") : "";
  }
  // Al caminar a mano: sigue el avance sobre la ruta o recalcula si se desvía.
  function seguirRutaManual() {
    if (!ruta) return;
    const pr = Rutas.proyectar(ruta, estado.pos);
    if (pr.d > 30 && performance.now() - ultimoRecalculo > 1500) recalcularRuta();
    else { sRuta = Math.max(sRuta, pr.s); dibujarRuta(false); }
  }

  // ---------- Cabalgata automática por la ruta ----------
  function cabalgar() {
    if (!ruta) { recalcularRuta(); if (!ruta) { toast("No encuentro camino por las calles hasta allá."); return; } }
    if (ruta.total - sRuta < 3) { toast("Ya estás en el destino."); return; }
    cabalgando = true; ultimoT = performance.now();
    $("btnCabalgar").textContent = "⏸ Parar"; $("btnCabalgar").classList.add("parar");
    Llanero.andar(estado.andadura);
    rafCabalgar = requestAnimationFrame(pasoCabalgata);
  }
  function pasoCabalgata(t) {
    if (!cabalgando) return;
    const dt = Math.min(0.1, (t - ultimoT) / 1000); ultimoT = t;
    sRuta = Math.min(ruta.total, sRuta + VELOCIDAD[estado.andadura] * dt);
    const p = Rutas.enRuta(ruta, sRuta);
    const giro = difAng(estado.heading, p.rumbo);
    alMoverse(p, estado.heading + giro * Math.min(1, dt * 6));   // gira suave
    dibujarRuta(false);
    if (sRuta - sUltimaVista >= CADA_VISTA_M) { sUltimaVista = sRuta; actualizarVista(); }
    if (sRuta >= ruta.total - 0.5) { detenerCabalgata(true); return; }
    rafCabalgar = requestAnimationFrame(pasoCabalgata);
  }
  function detenerCabalgata(llego = false) {
    if (!cabalgando) return;
    cabalgando = false; cancelAnimationFrame(rafCabalgar);
    $("btnCabalgar").textContent = "▶ Cabalgar"; $("btnCabalgar").classList.remove("parar");
    Llanero.andar("quieto");
    actualizarVista(true);
    if (llego) {
      Llanero.saludar();
      if (destino && !destino.mision) {
        // Llegó a un punto libre: vuelve a trazar hacia la misión activa.
        setTimeout(() => fijarDestinoMision(estado.activa, false), 400);
      }
    }
  }
  $("btnCabalgar").addEventListener("click", () => (cabalgando ? detenerCabalgata() : cabalgar()));
  $("btnPasos").addEventListener("click", () => {
    const abierta = $("ruta").classList.toggle("abierta");
    $("btnPasos").textContent = abierta ? "Ocultar ▴" : "Indicaciones ▾";
  });
  document.querySelectorAll("#ruta .andaduras button").forEach((b) => b.addEventListener("click", () => {
    estado.andadura = b.dataset.and; guardar(); marcarAndadura(); actualizarRutaUI();
    if (cabalgando) Llanero.andar(estado.andadura);
  }));
  function marcarAndadura() {
    document.querySelectorAll("#ruta .andaduras button").forEach((b) => b.classList.toggle("sel", b.dataset.and === estado.andadura));
  }
  $("btnSonido").addEventListener("click", () => { $("btnSonido").textContent = Llanero.alternarSonido() ? "🔊" : "🔇"; });

  // Clic en el minimapa: traza ruta hasta ese punto y arranca.
  function irAPunto(p) {
    if (!Rutas.listo) return;
    if (modo === "google" && distancia(estado.pos, p) > 2500) { toast("Muy lejos: elige un punto más cerca."); return; }
    detenerCabalgata();
    const m = MISIONES.find((q) => distancia(q, p) < 25);
    destino = m ? { lat: m.lat, lng: m.lng, nombre: m.lugar, mision: m.id } : { lat: p.lat, lng: p.lng, nombre: "el punto marcado" };
    recalcularRuta();
    if (ruta) { toast(`🐎 Ruta de ${fmtDist(ruta.total)} por las calles`); cabalgar(); }
    else toast("No hay camino por las calles hasta ese punto.");
  }

  // ---------- Vista: Google Maps JavaScript API ----------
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
    $("modoTxt").textContent = "Flechas de Street View · clic en el mapa para cabalgar";
    $("sv").hidden = false; $("svFrameA").hidden = true; $("svFrameB").hidden = true; $("mando").hidden = true;
    svService = new google.maps.StreetViewService();
    pano = new google.maps.StreetViewPanorama($("sv"), {
      pov: { heading: estado.heading, pitch: 0 },
      addressControl: false, fullscreenControl: false, motionTracking: false,
      showRoadLabels: true, linksControl: true, clickToGo: true, zoomControl: true,
      panControl: false, enableCloseButton: false
    });
    let tAndar = null;
    pano.addListener("position_changed", () => {
      if (cabalgando) return; // durante la cabalgata manda la ruta
      const p = pano.getPosition(); if (!p) return;
      Llanero.andar("paso"); clearTimeout(tAndar); tAndar = setTimeout(() => Llanero.andar("quieto"), 900);
      alMoverse({ lat: p.lat(), lng: p.lng() }, null);
    });
    pano.addListener("pov_changed", () => {
      if (cabalgando) return;
      estado.heading = pano.getPov().heading;
      const cono = document.getElementById("conoJugador");
      if (cono) cono.style.transform = `rotate(${estado.heading}deg)`;
    });
    buscarPano(estado.pos, 150, (ok) => {
      if (!ok) buscarPano(D.inicio, 400, (ok2) => { if (!ok2) toast("No hay Street View cerca. Usa el minimapa para moverte.", 5000); });
    });
  }
  function buscarPano(pos, radio, cb, heading) {
    svService.getPanorama({
      location: pos, radius: radio,
      preference: google.maps.StreetViewPreference.NEAREST,
      // Solo fotos oficiales de Google tomadas en la calle (sin interiores ni fotos de usuarios).
      sources: [google.maps.StreetViewSource.GOOGLE || google.maps.StreetViewSource.OUTDOOR]
    }, (data, status) => {
      if (status === google.maps.StreetViewStatus.OK) {
        pano.setPano(data.location.pano);
        if (heading != null) pano.setPov({ heading, pitch: 0 });
        pano.setVisible(true); cb && cb(true);
      } else cb && cb(false);
    });
  }

  // ---------- Vista: Street View embebido (sin clave), con fundido entre fotos ----------
  let frameFrente = null, frameAtras = null, cargandoFrame = false, urlPendiente = null, tVista = null;
  function iniciarEmbed() {
    modo = "embed";
    $("sv").hidden = true; $("mando").hidden = false;
    frameFrente = $("svFrameA"); frameAtras = $("svFrameB");
    frameFrente.hidden = false; frameAtras.hidden = false;
    $("modoTxt").textContent = "▶ Cabalgar · WASD / flechas · clic en el mapa";
    frameFrente.src = urlEmbed(estado.pos, estado.heading);
    alMoverse(estado.pos, estado.heading);
  }
  // Sin clave, Google muestra la foto más cercana aunque sea un interior subido por usuarios.
  // Lugares conocidos donde pasa eso, con un punto de calle que sí da foto de exteriores.
  // El jugador puede agregar más con el botón 📷 (se guardan en su navegador).
  const SUSTITUTOS_BASE = (D.sustitutosVista || []);
  const sustitutos = () => SUSTITUTOS_BASE.concat(estado.sustitutos || []);
  function puntoVista(p) {
    for (const s of sustitutos()) if (distancia(p, s) < (s.radio || 30)) return s.alt;
    return p;
  }
  function urlEmbed(p, h) {
    const q = puntoVista(p);
    return `https://www.google.com/maps?layer=c&cbll=${q.lat.toFixed(6)},${q.lng.toFixed(6)}&cbp=11,${Math.round((h + 360) % 360)},0,0,0&output=svembed`;
  }
  // Botón 📷: prueba otra foto cercana y recuerda el cambio para este punto.
  const DESVIOS = [[0, 18], [180, 18], [90, 14], [270, 14], [0, 35], [180, 35]];
  let iDesvio = 0;
  function otraVista() {
    if (modo === "google") { buscarPano(avanzar(estado.pos, estado.heading, 15), 40, null, estado.heading); return; }
    const [ang, m] = DESVIOS[iDesvio++ % DESVIOS.length];
    const base = Rutas.ajustar(avanzar(estado.pos, estado.heading + ang, m), 25) || avanzar(estado.pos, estado.heading + ang, m);
    const alt = { lat: base.lat, lng: base.lng };
    estado.sustitutos = (estado.sustitutos || []).filter((s) => distancia(s, estado.pos) > 10);
    estado.sustitutos.push({ lat: estado.pos.lat, lng: estado.pos.lng, radio: 25, alt });
    guardar();
    toast("📷 Buscando otra foto de la calle…");
    cargarFrame(urlEmbed(estado.pos, estado.heading));
  }
  function actualizarVista(inmediato = false) {
    if (modo === "google") {
      if (cabalgando || inmediato) buscarPano(estado.pos, 35, null, estado.heading);
      return;
    }
    if (modo !== "embed") return;
    clearTimeout(tVista);
    tVista = setTimeout(() => cargarFrame(urlEmbed(estado.pos, estado.heading)), inmediato || cabalgando ? 0 : 600);
  }
  function cargarFrame(url) {
    if (cargandoFrame) { urlPendiente = url; return; }
    cargandoFrame = true;
    const atras = frameAtras;
    const listo = () => {
      atras.removeEventListener("load", listo);
      // Espera a que pinte la panorámica antes del fundido.
      setTimeout(() => {
        atras.classList.remove("atras"); frameFrente.classList.add("atras");
        frameAtras = frameFrente; frameFrente = atras;
        cargandoFrame = false;
        if (urlPendiente) { const u = urlPendiente; urlPendiente = null; cargarFrame(u); }
      }, 2600);
    };
    atras.addEventListener("load", listo);
    atras.src = url;
  }

  // Caminar a mano, pegado a las calles
  let tQuieto = null;
  function paso(metros) {
    detenerCabalgata();
    let nueva = avanzar(estado.pos, estado.heading, metros), h = estado.heading;
    const aj = Rutas.ajustar(nueva, 22);
    if (aj) {
      nueva = aj;
      const opciones = [aj.rumbo, (aj.rumbo + 180) % 360];
      const mejor = opciones.reduce((a, b) => (Math.abs(difAng(h, a)) < Math.abs(difAng(h, b)) ? a : b));
      if (Math.abs(difAng(h, mejor)) < 50) h = metros >= 0 ? mejor : h;
    }
    Llanero.andar("paso"); clearTimeout(tQuieto); tQuieto = setTimeout(() => Llanero.andar("quieto"), 450);
    alMoverse(nueva, h);
    actualizarVista();
  }
  function girar(grados) {
    detenerCabalgata();
    alMoverse(estado.pos, estado.heading + grados);
    actualizarVista();
  }
  window.addEventListener("keydown", (e) => {
    if (modo !== "embed" || !$("modal").hidden || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") paso(C.PASO_METROS);
    else if (k === "s" || k === "arrowdown") paso(-C.PASO_METROS);
    else if (k === "a" || k === "arrowleft") girar(-30);
    else if (k === "d" || k === "arrowright") girar(30);
    else if (k === " ") { cabalgando ? detenerCabalgata() : cabalgar(); }
    else if (k === "f") otraVista();
    else return;
    e.preventDefault();
  });
  document.querySelectorAll("#mando button").forEach((b) => {
    if (b.dataset.acc === "vista") { b.addEventListener("click", otraVista); return; }
    const acc = { adelante: () => paso(C.PASO_METROS), atras: () => paso(-C.PASO_METROS), izq: () => girar(-30), der: () => girar(30) }[b.dataset.acc];
    let rep = null;
    const parar = () => clearInterval(rep);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); acc(); rep = setInterval(acc, 260); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, parar));
  });

  // ---------- Lista de misiones ----------
  function pintarLista() {
    const ul = $("listaMisiones"); ul.innerHTML = "";
    MISIONES.forEach((m, i) => {
      const r = estado.resultados[m.id];
      const li = document.createElement("li");
      li.className = `${estado.activa === m.id ? "activa" : ""} ${r ? "hecha" : ""}`;
      li.innerHTML = `
        <div class="avatar">${r ? "✔" : D.guias[m.guia].emoji}</div>
        <div class="info"><b>${i + 1}. ${esc(m.titulo)}</b><small>${esc(m.lugar)}</small><br><span class="tag">${esc(m.categoria)}</span></div>
        <div class="estado">${r ? `${"★".repeat(r.aciertos)}${"☆".repeat(m.preguntas.length - r.aciertos)}` : fmtDist(distancia(estado.pos, m))}</div>`;
      li.addEventListener("click", () => { fijarActiva(m.id); $("panel").hidden = true; });
      ul.appendChild(li);
    });
  }
  function fijarActiva(id) {
    detenerCabalgata();
    estado.activa = id; guardar(); refrescarMarcas(); pintarLista();
    fijarDestinoMision(id);
  }
  function siguientePendiente() {
    const pend = MISIONES.filter((m) => !estado.resultados[m.id]);
    if (!pend.length) return null;
    return pend.reduce((a, b) => (distancia(estado.pos, a) < distancia(estado.pos, b) ? a : b));
  }

  // ---------- Misión (preguntas) ----------
  let sesion = null;
  function abrirMision(m) {
    detenerCabalgata();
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
    guardar(); actualizarHUD(); refrescarMarcas(); pintarLista();
    fijarDestinoMision(estado.activa, false);
    if (aciertos === n) Llanero.saludar();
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
        ${sig ? `<button class="btn" id="mSigMision">🐎 Cabalgar a ${esc(sig.lugar)} →</button>`
              : `<button class="btn" id="mCert">🏅 Ver certificado</button>`}
      </div>`;
    $("mOtra").addEventListener("click", () => abrirMision(m));
    if (sig) $("mSigMision").addEventListener("click", () => { cerrarModal(); fijarActiva(sig.id); cabalgar(); });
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
      <p class="dialogo">“Mire, compa: esto es recorrer el pueblo a caballo y saber de lo nuestro.”</p>
      <ol style="line-height:1.6">
        <li>Arriba a la izquierda verás la <b>ruta</b> hasta la misión, con cada giro por las calles de Arauca, como un navegador.</li>
        <li>Pulsa <b>▶ Cabalgar</b> (o la barra espaciadora) y el llanero te lleva por la ruta. Elige <b>Paso, Trote o Galope</b>.</li>
        <li>También puedes ir a mano: <b>W/↑</b> avanzar, <b>S/↓</b> retroceder, <b>A/←</b> y <b>D/→</b> girar. O haz clic en el minimapa para cabalgar hasta ese punto.</li>
        <li>Al llegar (${C.RADIO_LLEGADA} m) aparece el guía. Responde sus 3 preguntas: cada acierto vale ${C.PUNTOS_POR_ACIERTO} puntos.</li>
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
    $("menu").hidden = true; detenerCabalgata();
    alMoverse({ lat: D.inicio.lat, lng: D.inicio.lng }, D.inicio.heading);
    actualizarVista(true); recalcularRuta();
  });
  $("btnReiniciar").addEventListener("click", () => {
    if (!confirm("¿Borrar tu progreso y empezar de nuevo?")) return;
    localStorage.removeItem(CLAVE_LS); location.reload();
  });
})();

/*
 * El llanero a caballo: personaje animado en tercera persona (visto de espaldas)
 * que va delante de la cámara de Street View. Estados: quieto, paso, trote, galope.
 */
window.Llanero = (() => {
  "use strict";

  const SVG = `
<svg viewBox="0 0 240 262" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="llPelo" cx="50%" cy="35%" r="70%">
      <stop offset="0" stop-color="#9a6238"/><stop offset=".65" stop-color="#7a4a2b"/><stop offset="1" stop-color="#4f2e19"/>
    </radialGradient>
    <linearGradient id="llCamisa" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#f7f0df"/><stop offset="1" stop-color="#ddd0b2"/>
    </linearGradient>
    <linearGradient id="llPantalon" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#cdb98f"/><stop offset="1" stop-color="#a8956c"/>
    </linearGradient>
  </defs>

  <ellipse class="sombra" cx="120" cy="248" rx="74" ry="11" fill="rgba(0,0,0,.38)"/>
  <g class="polvo"><circle cx="78" cy="244" r="7"/><circle cx="164" cy="244" r="7"/><circle cx="120" cy="250" r="5"/></g>

  <g class="todo">
    <!-- Cabeza y cuello del caballo, asomando a la derecha del jinete -->
    <g class="cabeza">
      <path d="M128 98 C134 74 146 54 160 44 L174 52 C166 66 156 82 150 100 Z" fill="#6e4226"/>
      <path d="M150 40 C158 30 172 30 182 38 C188 46 186 58 178 62 L162 58 Z" fill="#7a4a2b"/>
      <path d="M156 36 L158 18 L166 34 Z" fill="#5b361f"/>
      <path d="M172 34 L180 17 L182 37 Z" fill="#5b361f"/>
      <path d="M131 96 C136 76 146 58 158 46" stroke="#24150b" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M160 52 C150 66 140 82 132 98" stroke="#3a2414" stroke-width="2" fill="none"/>
    </g>

    <!-- Patas delanteras (lejanas) -->
    <g class="pata-del pata-del-i"><rect x="98" y="186" width="11" height="44" rx="5" fill="#5b361f"/><rect x="96" y="226" width="15" height="8" rx="3" fill="#1d120a"/></g>
    <g class="pata-del pata-del-d"><rect x="131" y="186" width="11" height="44" rx="5" fill="#5b361f"/><rect x="129" y="226" width="15" height="8" rx="3" fill="#1d120a"/></g>

    <!-- Patas traseras -->
    <g class="pata-tra pata-tra-i">
      <path d="M66 162 C64 186 70 206 76 226 L92 226 C94 204 96 184 98 168 Z" fill="#6e4226"/>
      <rect x="73" y="224" width="22" height="12" rx="4" fill="#1d120a"/>
      <rect x="74" y="216" width="20" height="8" rx="3" fill="#efe6d2" opacity=".85"/>
    </g>
    <g class="pata-tra pata-tra-d">
      <path d="M174 162 C176 186 170 206 164 226 L148 226 C146 204 144 184 142 168 Z" fill="#6e4226"/>
      <rect x="145" y="224" width="22" height="12" rx="4" fill="#1d120a"/>
    </g>

    <!-- Ancas del caballo -->
    <path d="M58 122 C56 92 92 82 120 92 C148 82 184 92 182 122 L178 172 C174 194 150 200 138 194 L120 170 L102 194 C90 200 66 194 62 172 Z" fill="url(#llPelo)"/>
    <ellipse cx="88" cy="130" rx="20" ry="26" fill="#a56b3f" opacity=".35"/>
    <ellipse cx="152" cy="130" rx="20" ry="26" fill="#a56b3f" opacity=".35"/>
    <path d="M120 96 L120 168" stroke="#4f2e19" stroke-width="2" opacity=".6"/>

    <!-- Cola -->
    <g class="cola">
      <path d="M120 100 C112 128 126 150 116 176 C112 190 118 204 114 214" stroke="#22140a" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M120 104 C128 132 112 156 124 182 C128 194 122 206 126 216" stroke="#3a2414" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Sudadero (cobija) y soga -->
    <path d="M74 90 L166 90 L170 112 L70 112 Z" fill="#a3322a"/>
    <path d="M72 101 L168 101" stroke="#f2c76b" stroke-width="3"/>
    <circle class="soga" cx="168" cy="122" r="11" fill="none" stroke="#c9a46a" stroke-width="4"/>
    <circle cx="168" cy="122" r="6" fill="none" stroke="#b08a52" stroke-width="2.5"/>

    <!-- Jinete -->
    <g class="jinete">
      <!-- piernas -->
      <path d="M100 96 C86 104 74 120 66 146 L78 150 C86 128 96 114 108 106 Z" fill="url(#llPantalon)"/>
      <path d="M140 96 C154 104 166 120 174 146 L162 150 C154 128 144 114 132 106 Z" fill="url(#llPantalon)"/>
      <path d="M60 146 L82 146 L84 156 L58 156 Z" fill="#3b2616"/>
      <path d="M158 146 L180 146 L182 156 L156 156 Z" fill="#3b2616"/>
      <path d="M62 158 L80 158" stroke="#9b9b9b" stroke-width="3"/>
      <path d="M160 158 L178 158" stroke="#9b9b9b" stroke-width="3"/>
      <!-- torso (liqui-liqui) -->
      <path d="M98 100 C94 84 90 66 92 54 C100 46 140 46 148 54 C150 66 146 84 142 100 Z" fill="url(#llCamisa)"/>
      <path d="M120 52 L120 98" stroke="#cbbd9c" stroke-width="2"/>
      <rect x="97" y="94" width="46" height="8" rx="3" fill="#5a3b22"/>
      <rect x="116" y="94" width="8" height="8" fill="#d9a441"/>
      <!-- brazos -->
      <path class="brazo-i" d="M95 56 C84 64 80 78 84 88 C90 94 100 92 104 86" stroke="#e9dfc8" stroke-width="13" fill="none" stroke-linecap="round"/>
      <g class="brazo-d">
        <path d="M145 56 C156 64 160 78 156 88 C150 94 140 92 136 86" stroke="#e9dfc8" stroke-width="13" fill="none" stroke-linecap="round"/>
      </g>
      <!-- cuello, pañuelo, cabeza -->
      <path d="M112 40 L128 40 L130 52 L110 52 Z" fill="#8a5a3c"/>
      <path d="M106 50 C114 56 126 56 134 50 L130 58 C124 62 116 62 110 58 Z" fill="#c2462b"/>
      <ellipse cx="120" cy="34" rx="12" ry="13" fill="#2a1a10"/>
      <!-- sombrero llanero -->
      <g class="sombrero">
        <ellipse cx="120" cy="28" rx="36" ry="8.5" fill="#4a321e"/>
        <ellipse cx="120" cy="26.5" rx="36" ry="7" fill="#5e4027"/>
        <path d="M103 27 C102 16 106 6 120 5 C134 6 138 16 137 27 Z" fill="#5e4027"/>
        <path d="M112 8 C116 12 124 12 128 8" stroke="#4a321e" stroke-width="2" fill="none"/>
        <rect x="103" y="21" width="34" height="5" fill="#22140a"/>
      </g>
    </g>
  </g>
</svg>`;

  let el = null, estado = "quieto", inclinacion = 0, audio = null, sonido = true, tClop = null;

  function crear(contenedor) {
    el = document.createElement("div");
    el.id = "llanero";
    el.className = "llanero quieto";
    el.innerHTML = SVG;
    contenedor.appendChild(el);
    return el;
  }

  // Ritmo del casco según la andadura (ms entre pisadas).
  const RITMO = { paso: 520, trote: 300, galope: 210 };

  function andar(nuevo) {
    if (!el || nuevo === estado) return;
    el.classList.remove(estado); estado = nuevo; el.classList.add(estado);
    iniciarClop();
  }
  function iniciarClop() {
    clearInterval(tClop);
    if (sonido && RITMO[estado]) {
      let k = 0;
      tClop = setInterval(() => clop(k++ % 2), RITMO[estado]);
    }
  }

  // Inclina al jinete al girar (grados de cambio de rumbo).
  function girar(delta) {
    if (!el) return;
    inclinacion = Math.max(-10, Math.min(10, inclinacion + delta * 0.25));
    el.style.setProperty("--incl", `${inclinacion}deg`);
    clearTimeout(girar.t);
    girar.t = setTimeout(() => { inclinacion = 0; el.style.setProperty("--incl", "0deg"); }, 380);
  }

  function saludar() {
    if (!el) return;
    el.classList.remove("saluda"); void el.offsetWidth; el.classList.add("saluda");
    relincho();
  }

  // ---- Sonido sintetizado (sin archivos) ----
  function ctx() {
    if (!sonido) return null;
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  function clop(alto) {
    const a = ctx(); if (!a || document.hidden) return;
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = "triangle"; o.frequency.setValueAtTime(alto ? 520 : 430, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.07);
    f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.1);
  }
  function relincho() {
    const a = ctx(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(950, t + 0.25); o.frequency.linearRampToValueAtTime(420, t + 0.9);
    lfo.frequency.value = 22; lg.gain.value = 60; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2200;
    o.connect(f).connect(g).connect(a.destination); o.start(t); lfo.start(t); o.stop(t + 1); lfo.stop(t + 1);
  }
  function alternarSonido() { sonido = !sonido; iniciarClop(); return sonido; }

  return { crear, andar, girar, saludar, alternarSonido, get estado() { return estado; } };
})();

/*
 * Rutas por las calles reales de Arauca (red vial de OpenStreetMap en data/calles.json).
 * Calcula el camino más corto (A*) e indicaciones paso a paso, como un navegador.
 */
window.Rutas = (() => {
  "use strict";
  const R = 6371000, rad = (g) => g * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  const CELDA = 0.0015; // ~165 m
  let lat = [], lng = [], adj = [], nombres = [], tipos = [];
  const celdas = new Map();      // nodos por celda
  const aristasCelda = new Map(); // aristas por celda (para ajustar a la calle)
  let listo = false;

  function dist(aLat, aLng, bLat, bLng) {
    const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function rumbo(aLat, aLng, bLat, bLng) {
    const y = Math.sin(rad(bLng - aLng)) * Math.cos(rad(bLat));
    const x = Math.cos(rad(aLat)) * Math.sin(rad(bLat)) - Math.sin(rad(aLat)) * Math.cos(rad(bLat)) * Math.cos(rad(bLng - aLng));
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  const clave = (la, lo) => `${Math.floor(la / CELDA)}|${Math.floor(lo / CELDA)}`;
  function meter(mapa, k, v) { let a = mapa.get(k); if (!a) mapa.set(k, (a = [])); a.push(v); }

  async function cargar(url) {
    const d = await (await fetch(url)).json();
    const [bLat, bLng] = d.base, p = d.puntos, n = p.length / 2;
    nombres = d.nombres; tipos = d.tipos;
    lat = new Float64Array(n); lng = new Float64Array(n);
    adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      lat[i] = bLat + p[2 * i] / 1e6; lng[i] = bLng + p[2 * i + 1] / 1e6;
      meter(celdas, clave(lat[i], lng[i]), i);
    }
    for (const v of d.vias) {
      const via = v[0], tipo = tipos[v[1]];
      // Penaliza un poco trochas y servicios para preferir calles.
      const factor = tipo === "track" || tipo === "service" ? 1.25 : 1;
      for (let k = 2; k < v.length - 1; k++) {
        const a = v[k], b = v[k + 1], w = dist(lat[a], lng[a], lat[b], lng[b]);
        adj[a].push({ to: b, w, c: w * factor, via });
        adj[b].push({ to: a, w, c: w * factor, via });
        const e = [a, b, via];
        meter(aristasCelda, clave(lat[a], lng[a]), e);
        if (clave(lat[b], lng[b]) !== clave(lat[a], lng[a])) meter(aristasCelda, clave(lat[b], lng[b]), e);
      }
    }
    listo = true;
  }

  function vecinosCelda(la, lo, mapa, radio = 1) {
    const ci = Math.floor(la / CELDA), cj = Math.floor(lo / CELDA), out = [];
    for (let i = -radio; i <= radio; i++) for (let j = -radio; j <= radio; j++) {
      const a = mapa.get(`${ci + i}|${cj + j}`); if (a) out.push(...a);
    }
    return out;
  }

  function nodoCercano(p) {
    for (let r = 1; r <= 6; r++) {
      const cand = vecinosCelda(p.lat, p.lng, celdas, r);
      if (!cand.length) continue;
      let mejor = -1, md = Infinity;
      for (const i of cand) {
        if (!adj[i].length) continue;
        const d = dist(p.lat, p.lng, lat[i], lng[i]);
        if (d < md) { md = d; mejor = i; }
      }
      if (mejor >= 0) return mejor;
    }
    return -1;
  }

  // Proyecta un punto sobre la calle más cercana.
  function ajustar(p, maxM = 25) {
    if (!listo) return null;
    const cosLat = Math.cos(rad(p.lat)), mx = 111320 * cosLat, my = 110540;
    let mejor = null, md = Infinity;
    for (const [a, b, via] of vecinosCelda(p.lat, p.lng, aristasCelda, 1)) {
      const ax = (lng[a] - p.lng) * mx, ay = (lat[a] - p.lat) * my;
      const bx = (lng[b] - p.lng) * mx, by = (lat[b] - p.lat) * my;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L));
      const px = ax + t * dx, py = ay + t * dy, d = Math.hypot(px, py);
      if (d < md) {
        md = d;
        mejor = {
          lat: p.lat + py / my, lng: p.lng + px / mx, d,
          rumbo: rumbo(lat[a], lng[a], lat[b], lng[b]), via: nombres[via] || ""
        };
      }
    }
    return mejor && md <= maxM ? mejor : null;
  }

  // A* con montículo binario.
  function aEstrella(s, t) {
    const n = adj.length, g = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
    const prevVia = new Int32Array(n).fill(0), cerrado = new Uint8Array(n);
    const h = (i) => dist(lat[i], lng[i], lat[t], lng[t]);
    const heap = [[h(s), s]]; g[s] = 0;
    const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [, u] = pop();
      if (cerrado[u]) continue; cerrado[u] = 1;
      if (u === t) break;
      for (const e of adj[u]) {
        const ng = g[u] + e.c;
        if (ng < g[e.to]) { g[e.to] = ng; prev[e.to] = u; prevVia[e.to] = e.via; push([ng + h(e.to), e.to]); }
      }
    }
    if (s !== t && prev[t] < 0) return null;
    const camino = []; let u = t;
    while (u >= 0) { camino.push({ i: u, via: prevVia[u] }); if (u === s) break; u = prev[u]; }
    return camino.reverse();
  }

  const PUNTOS = ["norte", "nororiente", "oriente", "suroriente", "sur", "suroccidente", "occidente", "noroccidente"];
  const cardinal = (b) => PUNTOS[Math.round(b / 45) % 8];
  const nombreVia = (v) => (v ? (/^(calle|carrera|avenida|diagonal|transversal|v[ií]a|camino|malec)/i.test(v) ? `la ${v}` : v) : "");

  function giro(delta) {
    const a = Math.abs(delta);
    if (a < 25) return { tipo: "recto", txt: "Sigue derecho" };
    if (a < 60) return delta > 0 ? { tipo: "leve-der", txt: "Gira levemente a la derecha" } : { tipo: "leve-izq", txt: "Gira levemente a la izquierda" };
    if (a < 150) return delta > 0 ? { tipo: "der", txt: "Gira a la derecha" } : { tipo: "izq", txt: "Gira a la izquierda" };
    return { tipo: "vuelta", txt: "Da la vuelta" };
  }

  // Calcula la ruta desde un punto a otro, con indicaciones.
  function calcular(origen, destino, nombreDestino) {
    if (!listo) return null;
    const s = nodoCercano(origen), t = nodoCercano(destino);
    if (s < 0 || t < 0) return null;
    const cam = aEstrella(s, t);
    if (!cam) return null;

    const pts = [{ lat: origen.lat, lng: origen.lng, via: cam[1] ? cam[1].via : 0 }];
    cam.forEach((c, k) => pts.push({ lat: lat[c.i], lng: lng[c.i], via: (cam[k + 1] || c).via, nodo: c.i }));
    pts.push({ lat: destino.lat, lng: destino.lng, via: -1 });
    // Quita puntos repetidos.
    const P = pts.filter((p, k) => k === 0 || dist(p.lat, p.lng, pts[k - 1].lat, pts[k - 1].lng) > 0.5);
    const cum = [0];
    for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + dist(P[k - 1].lat, P[k - 1].lng, P[k].lat, P[k].lng));
    const total = cum[cum.length - 1];

    // Rumbo de llegada/salida en un punto, mirando ~12 m.
    const rumboEn = (k, dir) => {
      let j = k; const base = cum[k];
      while (j + dir >= 0 && j + dir < P.length && Math.abs(cum[j + dir] - base) < 12) j += dir;
      j = Math.max(0, Math.min(P.length - 1, j + dir));
      return dir > 0 ? rumbo(P[k].lat, P[k].lng, P[j].lat, P[j].lng) : rumbo(P[j].lat, P[j].lng, P[k].lat, P[k].lng);
    };

    const pasos = [];
    const v0 = nombres[P[0].via] || "";
    pasos.push({ tipo: "salida", en: 0, txt: `Sal hacia el ${cardinal(rumboEn(0, 1))}${v0 ? ` por ${nombreVia(v0)}` : ""}` });
    let viaActual = P[0].via;
    for (let k = 1; k < P.length - 1; k++) {
      const viaSig = P[k].via;
      const grado = P[k].nodo != null ? adj[P[k].nodo].length : 0;
      const delta = ((rumboEn(k, 1) - rumboEn(k, -1) + 540) % 360) - 180;
      const cambiaNombre = viaSig !== viaActual && (nombres[viaSig] || "") !== (nombres[viaActual] || "");
      const esquina = grado > 2 && Math.abs(delta) > 55;
      if ((cambiaNombre && Math.abs(delta) > 20) || esquina) {
        const gi = giro(delta), nv = nombres[viaSig] || "";
        if (pasos.length && cum[k] - pasos[pasos.length - 1].en < 8) pasos.pop(); // evita giros pegados
        pasos.push({ tipo: gi.tipo, en: cum[k], txt: `${gi.txt}${nv ? ` en ${nombreVia(nv)}` : ""}` });
      }
      viaActual = viaSig;
    }
    pasos.push({ tipo: "llegada", en: total, txt: `Llegas a ${nombreDestino || "tu destino"}` });
    return { puntos: P, cum, total, pasos };
  }

  // Posición y rumbo a una distancia s sobre la ruta.
  function enRuta(ruta, s) {
    const { puntos: P, cum } = ruta;
    s = Math.max(0, Math.min(ruta.total, s));
    let k = 1; while (k < P.length - 1 && cum[k] < s) k++;
    const a = P[k - 1], b = P[k], L = cum[k] - cum[k - 1] || 1, f = (s - cum[k - 1]) / L;
    // Rumbo mirando un poco adelante para que la vista no tiemble.
    let j = k; while (j < P.length - 1 && cum[j] - s < 10) j++;
    const pos = { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
    return { ...pos, rumbo: rumbo(pos.lat, pos.lng, P[j].lat, P[j].lng) };
  }

  // Proyecta una posición sobre la ruta: distancia recorrida y separación.
  function proyectar(ruta, p) {
    const { puntos: P, cum } = ruta, cosLat = Math.cos(rad(p.lat)), mx = 111320 * cosLat, my = 110540;
    let mejor = { s: 0, d: Infinity };
    for (let k = 1; k < P.length; k++) {
      const ax = (P[k - 1].lng - p.lng) * mx, ay = (P[k - 1].lat - p.lat) * my;
      const bx = (P[k].lng - p.lng) * mx, by = (P[k].lat - p.lat) * my;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < mejor.d) mejor = { s: cum[k - 1] + t * Math.sqrt(L), d };
    }
    return mejor;
  }

  // Puntos de la ruta desde s hasta el final (para dibujar lo que falta).
  function restante(ruta, s) {
    const out = [enRuta(ruta, s)];
    ruta.puntos.forEach((p, k) => { if (ruta.cum[k] > s) out.push(p); });
    return out.map((p) => [p.lat, p.lng]);
  }

  return { cargar, calcular, enRuta, proyectar, restante, ajustar, get listo() { return listo; } };
})();

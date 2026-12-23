const RoofMap = (() => {
  let map = null, capaTemporal = null, capaTejado = null, capaPaneles = null;
  let markerBusqueda = null;
  let dibujando = false, puntos = [], poligonoCerrado = null, onChangeCallback = null;

  function latlngsToMeters(latlngs) {
    const R = 6378137;
    const toRad = d => d * Math.PI / 180;
    const lat0 = toRad(latlngs.reduce((s, p) => s + p.lat, 0) / latlngs.length);
    const lon0 = toRad(latlngs.reduce((s, p) => s + p.lng, 0) / latlngs.length);
    return latlngs.map(p => ({ x: R * (toRad(p.lng) - lon0) * Math.cos(lat0), y: R * (toRad(p.lat) - lat0), lat0, lon0, R }));
  }

  function metersToLatLng(x, y, ref) {
    return [(ref.lat0 + y / ref.R) * 180 / Math.PI, (ref.lon0 + x / (ref.R * Math.cos(ref.lat0))) * 180 / Math.PI];
  }

  function areaPoligonoM2(ptsM) {
    let sum = 0;
    for (let i = 0; i < ptsM.length; i++) {
      const a = ptsM[i], b = ptsM[(i + 1) % ptsM.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum) / 2;
  }

  function anguloLadoMasLargo(ptsM) {
    let maxLen = -1, ang = 0;
    for (let i = 0; i < ptsM.length; i++) {
      const a = ptsM[i], b = ptsM[(i + 1) % ptsM.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len > maxLen) { maxLen = len; ang = Math.atan2(b.y - a.y, b.x - a.x); }
    }
    return ang;
  }

  function puntoEnPoligono(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function redibujarTemporal() {
    if (!capaTemporal) return;
    capaTemporal.clearLayers();
    puntos.forEach(p => L.circleMarker(p, { radius: 5 }).addTo(capaTemporal));
    if (puntos.length > 1) L.polyline(puntos, { color: "#e08a00", weight: 3 }).addTo(capaTemporal);
  }

  function init(onChange) {
    onChangeCallback = onChange;
    if (!window.L) return;
    try {
      map = L.map("map").setView([40.4168, -3.7038], 18);
      const satelite = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 20, attribution: "Tiles &copy; Esri" });
      const callejero = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { maxZoom: 20, attribution: "&copy; OpenStreetMap &copy; CARTO" });
      satelite.addTo(map);
      L.control.layers({ "Satélite (Esri)": satelite, "Callejero (CARTO)": callejero }).addTo(map);
      capaTemporal = L.layerGroup().addTo(map);
      capaTejado = L.layerGroup().addTo(map);
      capaPaneles = L.layerGroup().addTo(map);
      map.on("click", e => { if (dibujando) { puntos.push(e.latlng); redibujarTemporal(); } });
    } catch (_) {}
  }

  function irA(lat, lon, etiqueta = "Ubicación") {
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
    map.setView([lat, lon], 19);
    if (markerBusqueda) map.removeLayer(markerBusqueda);
    markerBusqueda = L.marker([lat, lon]).addTo(map).bindPopup(etiqueta).openPopup();
  }

  function empezarDibujo() {
    dibujando = true; puntos = []; poligonoCerrado = null;
    [capaTemporal, capaTejado, capaPaneles].forEach(c => c && c.clearLayers());
    onChangeCallback?.();
  }

  function deshacer() {
    if (poligonoCerrado) {
      poligonoCerrado = null;
      [capaTejado, capaPaneles].forEach(c => c && c.clearLayers());
      dibujando = true; redibujarTemporal(); onChangeCallback?.();
      return;
    }
    if (puntos.length) { puntos.pop(); redibujarTemporal(); }
  }

  function cerrarPoligono() {
    dibujando = false;
    if (puntos.length < 3) return;
    poligonoCerrado = [...puntos];
    capaTemporal?.clearLayers();
    if (capaTejado) {
      capaTejado.clearLayers();
      L.polygon(poligonoCerrado, { color: "#e08a00", weight: 2, fillOpacity: 0.12 }).addTo(capaTejado);
    }
    onChangeCallback?.();
  }

  function limpiar() {
    dibujando = false; puntos = []; poligonoCerrado = null;
    [capaTemporal, capaTejado, capaPaneles].forEach(c => c && c.clearLayers());
    if (markerBusqueda && map) { map.removeLayer(markerBusqueda); markerBusqueda = null; }
    onChangeCallback?.();
  }

  function evaluar(orientacion, separacion) {
    if (!poligonoCerrado || poligonoCerrado.length < 3) return null;
    const ptsM = latlngsToMeters(poligonoCerrado);
    const ref = ptsM[0];
    const ang = anguloLadoMasLargo(ptsM);
    const cosA = Math.cos(-ang), sinA = Math.sin(-ang);
    const rot = ptsM.map(p => ({ x: p.x * cosA - p.y * sinA, y: p.x * sinA + p.y * cosA }));

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    rot.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });

    const horiz = orientacion === "horizontal";
    const pw = horiz ? SOLAR_CONFIG.panelLargoM : SOLAR_CONFIG.panelAnchoM;
    const ph = horiz ? SOLAR_CONFIG.panelAnchoM : SOLAR_CONFIG.panelLargoM;
    const stepX = pw + Math.max(0, separacion);
    const stepY = ph + Math.max(0, separacion);
    const cosB = Math.cos(ang), sinB = Math.sin(ang);
    const panelesCoords = [];

    for (let y = minY; y + ph <= maxY; y += stepY) {
      for (let x = minX; x + pw <= maxX; x += stepX) {
        const pts = [{ x, y }, { x: x + pw, y }, { x: x + pw, y: y + ph }, { x, y: y + ph }, { x: x + pw / 2, y: y + ph / 2 }];
        if (pts.every(c => puntoEnPoligono(c.x, c.y, rot))) {
          panelesCoords.push(pts.slice(0, 4).map(c => metersToLatLng(c.x * cosB - c.y * sinB, c.x * sinB + c.y * cosB, ref)));
        }
      }
    }
    return { areaPlanta: areaPoligonoM2(ptsM), cabida: panelesCoords.length, panelesCoords };
  }

  function pintarPaneles(coordsList, destacados) {
    if (!capaPaneles) return;
    capaPaneles.clearLayers();
    coordsList.forEach((poly, i) => {
      const ok = i < destacados;
      L.polygon(poly, { color: ok ? "#0f4c81" : "#9aa7b2", weight: 1, fillColor: ok ? "#1d6fa5" : "#cfd8dc", fillOpacity: ok ? 0.72 : 0.35 }).addTo(capaPaneles);
    });
  }

  return { init, irA, empezarDibujo, deshacer, cerrarPoligono, limpiar, evaluar, pintarPaneles };
})();

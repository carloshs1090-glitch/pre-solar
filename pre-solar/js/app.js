const el = {
  consumo: document.getElementById("consumo"),
  precioKwh: document.getElementById("precioKwh"),
  provincia: document.getElementById("provincia"),
  orientacionPanel: document.getElementById("orientacionPanel"),
  separacion: document.getElementById("separacion"),
  inclinacion: document.getElementById("inclinacion"),
  limitarTejado: document.getElementById("limitarTejado")
};

function poblarProvincias() {
  const provs = Object.keys(SOLAR_CONFIG.rendimientoProvincias).sort((a, b) => a.localeCompare(b, "es"));
  el.provincia.innerHTML = provs
    .map(p => `<option value="${p}">${p} (${SOLAR_CONFIG.rendimientoProvincias[p]} kWh/kWp)</option>`)
    .join("");
  el.provincia.value = SOLAR_CONFIG.defaults.provincia;
}

function cargarEstado() {
  try {
    const saved = JSON.parse(localStorage.getItem(SOLAR_CONFIG.storageKey) || "null");
    if (!saved) return;
    for (const k of ["consumo", "precioKwh", "orientacionPanel", "separacion", "inclinacion"]) {
      if (saved[k] !== undefined) el[k].value = saved[k];
    }
    if (saved.provincia && SOLAR_CONFIG.rendimientoProvincias[saved.provincia]) el.provincia.value = saved.provincia;
    if (typeof saved.limitarTejado === "boolean") el.limitarTejado.checked = saved.limitarTejado;
  } catch (_) {}
}

function guardarEstado() {
  localStorage.setItem(SOLAR_CONFIG.storageKey, JSON.stringify({
    consumo: el.consumo.value,
    precioKwh: el.precioKwh.value,
    provincia: el.provincia.value,
    orientacionPanel: el.orientacionPanel.value,
    separacion: el.separacion.value,
    inclinacion: el.inclinacion.value,
    limitarTejado: el.limitarTejado.checked
  }));
}

function calcular() {
  const consumo = Math.max(0, Number(el.consumo.value) || 0);
  const precio = Math.max(0, Number(el.precioKwh.value) || 0.22);
  const provincia = el.provincia.value;
  const ratio = SOLAR_CONFIG.rendimientoProvincias[provincia] || 1500;
  const inc = Math.min(60, Math.max(0, Number(el.inclinacion.value) || 0));
  const sep = Math.max(0, Number(el.separacion.value) || 0);

  document.getElementById("infoProvincia").textContent =
    `Rendimiento medio de referencia en ${provincia}: ${ratio.toLocaleString("es-ES")} kWh/kWp·año.`;

  const panelesPropuestos = Math.max(1, Math.ceil(((consumo / ratio) * 1000) / SOLAR_CONFIG.panelWp));
  const colocacion = window.RoofMap?.evaluar ? RoofMap.evaluar(el.orientacionPanel.value, sep) : null;

  const alerta = document.getElementById("alertaCabida");
  alerta.style.display = "none";

  let panelesFinales = panelesPropuestos;
  let cabidaTexto = "Sin medir";

  if (colocacion) {
    cabidaTexto = `${colocacion.cabida} uds`;
    const areaIncl = colocacion.areaPlanta / Math.cos(inc * Math.PI / 180);
    document.getElementById("infoMapa").textContent =
      `Tejado: ${colocacion.areaPlanta.toFixed(1)} m² en planta (~${areaIncl.toFixed(1)} m² a ${inc}°) · Caben ${colocacion.cabida} paneles de 500 W.`;

    if (panelesPropuestos > colocacion.cabida) {
      alerta.textContent = `Alerta de espacio: se proponen ${panelesPropuestos} paneles, pero en el tejado solo entran ${colocacion.cabida} (faltan ${panelesPropuestos - colocacion.cabida} por tamaño o colocación).`;
      alerta.style.display = "block";
      if (el.limitarTejado.checked) panelesFinales = colocacion.cabida;
    }
  } else {
    document.getElementById("infoMapa").textContent = "Sin tejado dibujado: no se ha comprobado cabida física.";
  }

  const kwpReal = (panelesFinales * SOLAR_CONFIG.panelWp) / 1000;
  const prodAnual = kwpReal * ratio;
  const ahorroEur = Math.min(consumo, prodAnual) * 0.6 * precio;

  document.getElementById("outPaneles").textContent = `${panelesFinales} uds`;
  document.getElementById("outCabida").textContent = cabidaTexto;
  document.getElementById("outKwp").textContent = `${kwpReal.toFixed(2)} kWp`;
  document.getElementById("outProd").textContent = `${Math.round(prodAnual).toLocaleString("es-ES")} kWh/año`;
  document.getElementById("outAhorro").textContent = `~${Math.round(ahorroEur).toLocaleString("es-ES")} €/año`;

  try { renderChartMensual(prodAnual, consumo); } catch (_) {}
  window.RoofMap?.pintarPaneles?.(colocacion ? colocacion.panelesCoords : [], panelesFinales);
  guardarEstado();
}

document.getElementById("btnDibujar").addEventListener("click", RoofMap.empezarDibujo);
document.getElementById("btnDeshacer").addEventListener("click", RoofMap.deshacer);
document.getElementById("btnCerrar").addEventListener("click", RoofMap.cerrarPoligono);
document.getElementById("btnLimpiar").addEventListener("click", RoofMap.limpiar);

document.getElementById("btnCopiar").addEventListener("click", async () => {
  const geo = document.getElementById("geoInput")?.value.trim();
  const texto = [
    `Pre-dimensionado fotovoltaico (${el.provincia.value}, ${SOLAR_CONFIG.panelWp} W):`,
    geo ? `- Dirección: ${geo}` : null,
    `- Paneles propuestos/finales: ${document.getElementById("outPaneles").textContent}`,
    `- Cabida real en tejado: ${document.getElementById("outCabida").textContent}`,
    `- Potencia: ${document.getElementById("outKwp").textContent}`,
    `- Producción est.: ${document.getElementById("outProd").textContent}`,
    `- Ahorro est.: ${document.getElementById("outAhorro").textContent}`
  ].filter(Boolean).join("\n");
  try {
    await navigator.clipboard.writeText(texto);
    document.getElementById("msg").textContent = "Resumen copiado al portapapeles.";
  } catch (_) {
    document.getElementById("msg").textContent = "No se pudo copiar automáticamente.";
  }
});

document.getElementById("btnReset").addEventListener("click", () => {
  localStorage.removeItem(SOLAR_CONFIG.storageKey);
  el.consumo.value = SOLAR_CONFIG.defaults.consumo;
  el.precioKwh.value = SOLAR_CONFIG.defaults.precioKwh;
  el.provincia.value = SOLAR_CONFIG.defaults.provincia;
  el.orientacionPanel.value = SOLAR_CONFIG.defaults.orientacionPanel;
  el.separacion.value = SOLAR_CONFIG.defaults.separacion;
  el.inclinacion.value = SOLAR_CONFIG.defaults.inclinacion;
  el.limitarTejado.checked = SOLAR_CONFIG.defaults.limitarTejado;
  const geoInput = document.getElementById("geoInput");
  const geoClear = document.getElementById("geoClear");
  if (geoInput) geoInput.value = "";
  if (geoClear) geoClear.hidden = true;
  RoofMap.limpiar();
  calcular();
  document.getElementById("msg").textContent = "Valores restablecidos.";
});

Object.values(el).forEach(node => node.addEventListener("input", calcular));
poblarProvincias();
cargarEstado();
RoofMap.init(calcular);
window.Geocoder?.init(({ lat, lon, label, provincia }) => {
  RoofMap.irA?.(lat, lon, label);
  if (provincia && SOLAR_CONFIG.rendimientoProvincias[provincia]) {
    el.provincia.value = provincia;
    calcular();
  }
});
calcular();

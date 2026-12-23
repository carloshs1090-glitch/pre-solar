const Geocoder = (() => {
  let timer = null;
  let controller = null;
  let onSelectCallback = null;

  function normalizar(texto) {
    return (texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function detectarProvincia(address) {
    if (!address || !window.SOLAR_CONFIG) return null;
    const candidatos = [address.province, address.county, address.state].filter(Boolean);
    const provincias = Object.keys(SOLAR_CONFIG.rendimientoProvincias);

    for (const cand of candidatos) {
      const cNorm = normalizar(cand);
      const match = provincias.find(p => {
        const pNorm = normalizar(p);
        return cNorm.includes(pNorm) || pNorm.includes(cNorm);
      });
      if (match) return match;
    }
    return null;
  }

  function limpiarResultados(lista, estado) {
    if (lista) {
      lista.innerHTML = "";
      lista.classList.remove("is-open");
    }
    if (estado) estado.textContent = "";
  }

  async function buscar(query, ui, { forzar = false } = {}) {
    const q = (query || "").trim();
    if (q.length < 3) {
      limpiarResultados(ui.lista, ui.estado);
      if (forzar && ui.estado) {
        ui.estado.textContent = "Escribe al menos 3 caracteres (calle, número o localidad).";
      }
      return;
    }

    if (controller) controller.abort();
    controller = new AbortController();
    if (ui.estado) ui.estado.textContent = "Buscando...";

    try {
      const url =
        "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=es&limit=5&q=" +
        encodeURIComponent(q);
      const resp = await fetch(url, { signal: controller.signal, headers: { "Accept-Language": "es" } });
      if (!resp.ok) throw new Error("HTTP " + resp.status);

      const datos = await resp.json();
      if (!Array.isArray(datos) || datos.length === 0) {
        if (ui.lista) {
          ui.lista.innerHTML = "";
          ui.lista.classList.remove("is-open");
        }
        if (ui.estado) ui.estado.textContent = "Sin resultados. Prueba con calle, número y municipio.";
        return;
      }

      if (ui.estado) ui.estado.textContent = "";
      if (!ui.lista) return;

      ui.lista.innerHTML = datos
        .map((item, i) => {
          const partes = (item.display_name || "").split(",");
          const titulo = partes.slice(0, 2).join(",").trim() || item.display_name;
          const subtitulo = partes.slice(2, 5).join(",").trim();
          return `<button type="button" class="geo-item" data-idx="${i}"><strong>${titulo}</strong>${subtitulo ? `<span>${subtitulo}</span>` : ""}</button>`;
        })
        .join("");
      ui.lista.classList.add("is-open");

      ui.lista.querySelectorAll(".geo-item").forEach(btn => {
        btn.addEventListener("click", () => {
          const item = datos[Number(btn.dataset.idx)];
          if (!item) return;
          ui.input.value = item.display_name;
          if (ui.btnClear) ui.btnClear.hidden = false;
          limpiarResultados(ui.lista, ui.estado);
          onSelectCallback?.({
            lat: Number(item.lat),
            lon: Number(item.lon),
            label: item.display_name,
            provincia: detectarProvincia(item.address)
          });
        });
      });
    } catch (err) {
      if (err && err.name === "AbortError") return;
      if (ui.estado) ui.estado.textContent = "No se pudo consultar el buscador ahora mismo.";
    }
  }

  function init(onSelect) {
    onSelectCallback = onSelect;
    const input = document.getElementById("geoInput");
    const btnClear = document.getElementById("geoClear");
    const lista = document.getElementById("geoResults");
    const estado = document.getElementById("geoStatus");
    if (!input || !lista) return;

    const ui = { input, btnClear, lista, estado };

    input.addEventListener("input", () => {
      clearTimeout(timer);
      const val = input.value.trim();
      if (btnClear) btnClear.hidden = val.length === 0;
      if (val.length < 3) {
        limpiarResultados(lista, estado);
        return;
      }
      timer = setTimeout(() => buscar(val, ui), 450);
    });

    input.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(timer);
        buscar(input.value, ui, { forzar: true });
      } else if (e.key === "Escape") {
        limpiarResultados(lista, estado);
      }
    });

    btnClear?.addEventListener("click", () => {
      input.value = "";
      btnClear.hidden = true;
      limpiarResultados(lista, estado);
      input.focus();
    });

    document.addEventListener("click", e => {
      if (!e.target.closest(".geo-box")) limpiarResultados(lista, estado);
    });
  }

  return { init };
})();

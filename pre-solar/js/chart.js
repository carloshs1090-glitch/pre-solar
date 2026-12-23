function normalizarPesos(arr) {
  const sum = arr.reduce((a, b) => a + b, 0);
  if (!sum) return arr.map(() => 1 / arr.length);
  return arr.map(v => v / sum);
}

const PESOS_PROD_NORM = normalizarPesos(SOLAR_CONFIG.pesosProd);
const PESOS_CONS_NORM = normalizarPesos(SOLAR_CONFIG.pesosCons);

function renderChartMensual(prodAnual, consumoAnual) {
  const svg = document.getElementById("chartMensual");
  if (!svg) return;

  const prodTotal = Number.isFinite(Number(prodAnual)) ? Math.max(0, Number(prodAnual)) : 0;
  const consTotal = Number.isFinite(Number(consumoAnual)) ? Math.max(0, Number(consumoAnual)) : 0;

  const prodMensual = PESOS_PROD_NORM.map(p => prodTotal * p);
  const consMensual = PESOS_CONS_NORM.map(c => consTotal * c);

  const W = 640, H = 250, padL = 46, padR = 14, padT = 16, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = Math.max(100, ...prodMensual, ...consMensual) * 1.1;
  const stepX = plotW / 12;
  const barW = Math.max(6, (stepX - 10) / 2);

  const ns = "http://www.w3.org/2000/svg";
  const elSvg = (tag, attrs = {}) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };

  svg.replaceChildren();

  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padT + plotH - (val / maxVal) * plotH;
    svg.appendChild(elSvg("line", {
      x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1), stroke: "#e6ecf0"
    }));
    const label = elSvg("text", {
      x: padL - 6, y: (y + 4).toFixed(1), "text-anchor": "end", "font-size": "10", fill: "#5c6b73"
    });
    label.textContent = String(Math.round(val));
    svg.appendChild(label);
  }

  for (let m = 0; m < 12; m++) {
    const gx = padL + m * stepX;
    const pH = (prodMensual[m] / maxVal) * plotH;
    const cH = (consMensual[m] / maxVal) * plotH;
    const mes = SOLAR_CONFIG.meses[m];

    const rProd = elSvg("rect", {
      x: (gx + 4).toFixed(1),
      y: (padT + plotH - pH).toFixed(1),
      width: barW.toFixed(1),
      height: Math.max(0, pH).toFixed(1),
      rx: 2,
      fill: "#e08a00"
    });
    const tProd = elSvg("title");
    tProd.textContent = `${mes} Prod: ${Math.round(prodMensual[m])} kWh`;
    rProd.appendChild(tProd);

    const rCons = elSvg("rect", {
      x: (gx + 6 + barW).toFixed(1),
      y: (padT + plotH - cH).toFixed(1),
      width: barW.toFixed(1),
      height: Math.max(0, cH).toFixed(1),
      rx: 2,
      fill: "#4a6b82"
    });
    const tCons = elSvg("title");
    tCons.textContent = `${mes} Cons: ${Math.round(consMensual[m])} kWh`;
    rCons.appendChild(tCons);

    const txt = elSvg("text", {
      x: (gx + stepX / 2).toFixed(1),
      y: H - 12,
      "text-anchor": "middle",
      "font-size": "11",
      fill: "#182026"
    });
    txt.textContent = mes;

    svg.append(rProd, rCons, txt);
  }
}


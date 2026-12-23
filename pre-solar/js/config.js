const SOLAR_CONFIG = {
  panelWp: 500,
  panelLargoM: 2.27,
  panelAnchoM: 1.13,
  storageKey: "pre_solar_mod_v1",
  defaults: {
    consumo: 4500,
    precioKwh: 0.22,
    provincia: "Madrid",
    orientacionPanel: "vertical",
    separacion: "0.04",
    inclinacion: 20,
    limitarTejado: false
  },
  meses: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
  pesosProd: [0.055, 0.068, 0.088, 0.098, 0.112, 0.118, 0.122, 0.110, 0.090, 0.068, 0.046, 0.025],
  pesosCons: [0.105, 0.092, 0.084, 0.074, 0.072, 0.082, 0.095, 0.096, 0.076, 0.074, 0.082, 0.067],
  rendimientoProvincias: {
    "A Coruña": 1251, "Álava": 1217, "Albacete": 1567, "Alicante": 1559,
    "Almería": 1623, "Asturias": 1140, "Ávila": 1484, "Badajoz": 1539,
    "Baleares": 1509, "Barcelona": 1484, "Bizkaia": 1113, "Burgos": 1405,
    "Cáceres": 1538, "Cádiz": 1655, "Cantabria": 1144, "Castellón": 1524,
    "Ceuta": 1548, "Ciudad Real": 1555, "Córdoba": 1587, "Cuenca": 1542,
    "Girona": 1449, "Granada": 1589, "Guadalajara": 1524, "Gipuzkoa": 1122,
    "Huelva": 1629, "Huesca": 1572, "Jaén": 1565, "La Rioja": 1365,
    "Las Palmas": 1541, "León": 1494, "Lleida": 1509, "Lugo": 1259,
    "Madrid": 1560, "Málaga": 1586, "Melilla": 1553, "Murcia": 1544,
    "Navarra": 1342, "Ourense": 1299, "Palencia": 1484, "Pontevedra": 1319,
    "Salamanca": 1519, "Santa Cruz de Tenerife": 1700, "Segovia": 1367,
    "Sevilla": 1584, "Soria": 1475, "Tarragona": 1518, "Teruel": 1522,
    "Toledo": 1547, "Valencia": 1540, "Valladolid": 1491, "Zamora": 1510,
    "Zaragoza": 1567
  }
};

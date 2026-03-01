import { DRILL_SITES, GEOLOGICAL_CHARACTERISTICS } from '../constants/geology';

// ─── Formation lithology templates ────────────────────────────────────────
const FORMATION_TEMPLATES = {
  overburden:   { lithology: 'Clay / Alluvium',    lithologyRu: 'Глина / Аллювий',     gr: [60, 90],   res: [2, 6],    por: [15, 25] },
  intermediate: { lithology: 'Siltstone / Shale',  lithologyRu: 'Алевролит / Аргиллит', gr: [70, 110],  res: [1, 4],    por: [5, 12]  },
  caprock:      { lithology: 'Shale / Evaporite',  lithologyRu: 'Аргиллит / Эвапорит',  gr: [90, 130],  res: [1, 3],    por: [1, 6]   },
  reservoir_oil:{ lithology: 'Sandstone',           lithologyRu: 'Песчаник',             gr: [15, 40],   res: [50, 200], por: [15, 28]  },
  reservoir_dry:{ lithology: 'Sandstone',           lithologyRu: 'Песчаник',             gr: [25, 55],   res: [2, 8],    por: [8, 18]   },
  basement:     { lithology: 'Shale / Basement',    lithologyRu: 'Аргиллит / Фундамент', gr: [80, 120],  res: [1, 5],    por: [1, 5]   },
};

// ─── Dry hole causes ──────────────────────────────────────────────────────
const DRY_HOLE_CAUSES = [
  {
    reason: 'Water-bearing reservoir',
    reasonRu: 'Водонасыщенный коллектор',
    explanation: 'Oil-water contact (OWC) is above the structural crest. The reservoir interval is fully saturated with formation water. No hydrocarbon column present.',
    explanationRu: 'Водо-нефтяной контакт (ВНК) расположен выше свода структуры. Коллектор полностью водонасыщен. Нефтяная залежь отсутствует.',
  },
  {
    reason: 'Seal integrity failure',
    reasonRu: 'Негерметичность покрышки',
    explanation: 'The cap rock is fractured or too thin to retain hydrocarbons. Migration pathways through seal allowed hydrocarbons to escape to shallower formations.',
    explanationRu: 'Покрышка разрушена или слишком тонкая для удержания углеводородов. Пути миграции через покрышку позволили углеводородам уйти в вышележащие горизонты.',
  },
  {
    reason: 'Porosity below cutoff',
    reasonRu: 'Пористость ниже критической',
    explanation: 'Reservoir porosity is below the commercial threshold (< 5%). The formation is too tight for economic flow rates. Diagenesis has cemented the pore space.',
    explanationRu: 'Пористость коллектора ниже промышленного порога (<5%). Пласт слишком плотный для экономически рентабельных дебитов. Диагенез зацементировал поровое пространство.',
  },
  {
    reason: 'Trap not charged',
    reasonRu: 'Ловушка не заполнена',
    explanation: 'No migration pathway connects the source rock to this structural trap. The trap is valid but was never charged with hydrocarbons from the kitchen area.',
    explanationRu: 'Отсутствует путь миграции от нефтематеринской породы к данной структурной ловушке. Ловушка валидна, но никогда не заполнялась углеводородами из области генерации.',
  },
  {
    reason: 'Incomplete structural closure',
    reasonRu: 'Неполное структурное замыкание',
    explanation: 'Seismic interpretation overestimated the structural closure. The actual dip shows a spill point that prevents hydrocarbon accumulation at this location.',
    explanationRu: 'Сейсмическая интерпретация переоценила структурное замыкание. Фактический наклон показывает точку перелива, препятствующую накоплению углеводородов.',
  },
  {
    reason: 'Reservoir facies change',
    reasonRu: 'Фациальное замещение коллектора',
    explanation: 'The reservoir sandstone grades laterally into non-reservoir siltstone at this location. The depositional environment changed, resulting in poor rock quality.',
    explanationRu: 'Коллектор-песчаник латерально замещается непроницаемым алевролитом в данной точке. Изменение условий осадконакопления привело к плохим коллекторским свойствам.',
  },
];

// ─── Fluid property ranges by oil quality ─────────────────────────────────
const FLUID_PROPERTIES = {
  light:  { api: [35, 42], sulfur: [0.1, 0.5], gor: [500, 2000], viscosity: [1, 5],   pourPoint: [-30, -5],  wax: [2, 8]   },
  medium: { api: [22, 34], sulfur: [0.5, 2.0], gor: [200, 500],  viscosity: [5, 25],   pourPoint: [-10, 15],  wax: [5, 15]  },
  heavy:  { api: [10, 21], sulfur: [2.0, 4.5], gor: [30, 200],   viscosity: [25, 500],  pourPoint: [5, 30],    wax: [8, 25]  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────
function rand(min, max) { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function lerp(a, b, t) { return a + (b - a) * t; }

/**
 * Generate a complete well report after exploration drilling.
 */
export function generateWellReport({
  seismicInterpretation,
  geologicalType,
  drillSite,
  success,
  reserves,
  oilQuality,
  drillingCost,
}) {
  const interp = seismicInterpretation || {};
  const geo = geologicalType ? GEOLOGICAL_CHARACTERISTICS[geologicalType] : null;
  const site = drillSite && DRILL_SITES[drillSite] ? DRILL_SITES[drillSite] : null;

  // ── Depths ──────────────────────────────────────────────
  const reservoirDepth = interp.reservoirDepth || randInt(1500, 3000);
  const reservoirThickness = interp.reservoirThickness || randInt(30, 80);
  const depthUncertainty = interp.depthUncertainty || 50;

  // Actual reservoir top (offset from seismic estimate)
  const actualReservoirTop = reservoirDepth + randInt(-depthUncertainty, depthUncertainty);
  const actualReservoirBottom = actualReservoirTop + reservoirThickness;

  // Overburden / intermediate boundaries
  const overbTop = 0;
  const overbBottom = randInt(200, Math.min(600, actualReservoirTop * 0.2));
  const intermBottom = actualReservoirTop - randInt(50, 150); // cap rock starts here
  const capTop = intermBottom;
  const capBottom = actualReservoirTop;

  // TD = some distance below reservoir
  const td = actualReservoirBottom + randInt(100, 400);

  // ── Formations ──────────────────────────────────────────
  const formations = [
    {
      name: 'Overburden', nameRu: 'Покровные отложения',
      top: overbTop, bottom: overbBottom,
      thickness: overbBottom - overbTop,
      lithology: FORMATION_TEMPLATES.overburden.lithology,
      lithologyRu: FORMATION_TEMPLATES.overburden.lithologyRu,
      description: 'Unconsolidated surface deposits',
      descriptionRu: 'Неконсолидированные покровные отложения',
    },
    {
      name: 'Intermediate Formation', nameRu: 'Промежуточная толща',
      top: overbBottom, bottom: capTop,
      thickness: capTop - overbBottom,
      lithology: FORMATION_TEMPLATES.intermediate.lithology,
      lithologyRu: FORMATION_TEMPLATES.intermediate.lithologyRu,
      description: 'Marine shale and siltstone sequence',
      descriptionRu: 'Морская глинисто-алевролитовая толща',
    },
    {
      name: 'Cap Rock (Seal)', nameRu: 'Покрышка (Флюидоупор)',
      top: capTop, bottom: capBottom,
      thickness: capBottom - capTop,
      lithology: FORMATION_TEMPLATES.caprock.lithology,
      lithologyRu: FORMATION_TEMPLATES.caprock.lithologyRu,
      description: 'Sealing formation above reservoir',
      descriptionRu: 'Экранирующая толща над коллектором',
    },
    {
      name: 'Reservoir', nameRu: 'Коллектор (Целевой пласт)',
      top: actualReservoirTop, bottom: actualReservoirBottom,
      thickness: reservoirThickness,
      lithology: success ? FORMATION_TEMPLATES.reservoir_oil.lithology : FORMATION_TEMPLATES.reservoir_dry.lithology,
      lithologyRu: success ? FORMATION_TEMPLATES.reservoir_oil.lithologyRu : FORMATION_TEMPLATES.reservoir_dry.lithologyRu,
      description: success ? 'Oil-bearing sandstone with good porosity' : 'Tight / water-bearing sandstone',
      descriptionRu: success ? 'Нефтенасыщенный песчаник с хорошей пористостью' : 'Плотный / водонасыщенный песчаник',
    },
    {
      name: 'Sub-reservoir', nameRu: 'Подстилающие породы',
      top: actualReservoirBottom, bottom: td,
      thickness: td - actualReservoirBottom,
      lithology: FORMATION_TEMPLATES.basement.lithology,
      lithologyRu: FORMATION_TEMPLATES.basement.lithologyRu,
      description: 'Underlying shale / basement rock',
      descriptionRu: 'Подстилающие аргиллиты / фундамент',
    },
  ];

  // ── Well Logs (100 points) ──────────────────────────────
  const numPoints = 100;
  const depths = [];
  const gammaRay = [];
  const resistivity = [];
  const porosity = [];

  for (let i = 0; i < numPoints; i++) {
    const depth = (i / (numPoints - 1)) * td;
    depths.push(Math.round(depth));

    // Determine which formation this depth falls in
    let template;
    if (depth < overbBottom) {
      template = FORMATION_TEMPLATES.overburden;
    } else if (depth < capTop) {
      template = FORMATION_TEMPLATES.intermediate;
    } else if (depth < actualReservoirTop) {
      template = FORMATION_TEMPLATES.caprock;
    } else if (depth < actualReservoirBottom) {
      template = success ? FORMATION_TEMPLATES.reservoir_oil : FORMATION_TEMPLATES.reservoir_dry;
    } else {
      template = FORMATION_TEMPLATES.basement;
    }

    // Base values + noise
    const noise = 0.12;
    const grVal = rand(template.gr[0], template.gr[1]) * (1 + rand(-noise, noise));
    const resVal = rand(template.res[0], template.res[1]) * (1 + rand(-noise, noise));
    const porVal = rand(template.por[0], template.por[1]) * (1 + rand(-noise, noise));

    gammaRay.push(Math.max(0, Math.round(grVal * 10) / 10));
    resistivity.push(Math.max(0.1, Math.round(resVal * 10) / 10));
    porosity.push(Math.max(0, Math.round(porVal * 10) / 10));
  }

  // Smooth transitions between formations (3-point running average)
  const smooth = (arr) => {
    const result = [...arr];
    for (let i = 1; i < result.length - 1; i++) {
      result[i] = (arr[i - 1] + arr[i] + arr[i + 1]) / 3;
    }
    return result.map(v => Math.round(v * 10) / 10);
  };
  const logs = {
    depths,
    gammaRay: smooth(gammaRay),
    resistivity: smooth(resistivity),
    porosity: smooth(porosity),
  };

  // ── Mud Gas Log ─────────────────────────────────────────
  const c1 = [];
  const c2 = [];
  const totalGas = [];

  for (let i = 0; i < numPoints; i++) {
    const depth = depths[i];
    const isReservoir = depth >= actualReservoirTop && depth <= actualReservoirBottom;

    if (isReservoir && success) {
      const c1Val = rand(5, 15);
      const c2Val = rand(1, 4);
      c1.push(Math.round(c1Val * 10) / 10);
      c2.push(Math.round(c2Val * 10) / 10);
      totalGas.push(Math.round((c1Val + c2Val + rand(0.5, 2)) * 10) / 10);
    } else {
      const bgC1 = rand(0.05, 0.5);
      c1.push(Math.round(bgC1 * 100) / 100);
      c2.push(Math.round(rand(0, 0.05) * 100) / 100);
      totalGas.push(Math.round((bgC1 + rand(0, 0.1)) * 100) / 100);
    }
  }
  const mudGas = { depths, c1, c2, totalGas };

  // ── Fluid Analysis (success only) ──────────────────────
  let fluidAnalysis = null;
  if (success && oilQuality) {
    const fp = FLUID_PROPERTIES[oilQuality] || FLUID_PROPERTIES.medium;
    fluidAnalysis = {
      apiGravity:  Math.round(rand(fp.api[0], fp.api[1]) * 10) / 10,
      sulfur:      Math.round(rand(fp.sulfur[0], fp.sulfur[1]) * 100) / 100,
      gor:         Math.round(rand(fp.gor[0], fp.gor[1])),
      viscosity:   Math.round(rand(fp.viscosity[0], fp.viscosity[1]) * 10) / 10,
      pourPoint:   Math.round(rand(fp.pourPoint[0], fp.pourPoint[1])),
      waxContent:  Math.round(rand(fp.wax[0], fp.wax[1]) * 10) / 10,
    };
  }

  // ── Pressure & Temperature ─────────────────────────────
  const normalGradient = 10.5; // kPa/m hydrostatic
  const isOverpressured = Math.random() < 0.25;
  const actualGradient = isOverpressured
    ? rand(12.0, 14.5)
    : rand(9.5, 11.0);
  const reservoirMidpoint = (actualReservoirTop + actualReservoirBottom) / 2;
  const formationPressure = Math.round(actualGradient * reservoirMidpoint / 1000 * 10) / 10; // MPa
  const surfaceTemp = rand(15, 25);
  const tempGradient = rand(25, 35); // °C per km
  const reservoirTemp = Math.round(surfaceTemp + (reservoirMidpoint / 1000) * tempGradient);

  const pressure = {
    formationPressureMPa: formationPressure,
    gradientKPaM: Math.round(actualGradient * 10) / 10,
    normalGradientKPaM: normalGradient,
    isOverpressured,
    temperatureC: reservoirTemp,
    tempGradientCkm: Math.round(tempGradient),
    depthMeasured: Math.round(reservoirMidpoint),
  };

  // ── Drilling Summary ───────────────────────────────────
  const baseDays = Math.round(td / 60); // ~60m per day drilling rate
  const drillingDays = baseDays + randInt(-5, 10);

  const drillingSummary = {
    td,
    targetDepth: reservoirDepth,
    actualReservoirTop,
    actualReservoirBottom,
    cost: drillingCost,
    site: drillSite,
    siteLabel: site ? site.label : drillSite,
    siteLabelRu: site ? (site.labelRu || site.label) : drillSite,
    durationDays: Math.max(15, drillingDays),
    geologicalType: geologicalType,
    geologicalName: geo ? geo.name : geologicalType,
    geologicalNameRu: geo ? (geo.nameRu || geo.name) : geologicalType,
  };

  // ── Dry Hole Cause (failure only) ──────────────────────
  let dryHoleCause = null;
  if (!success) {
    dryHoleCause = DRY_HOLE_CAUSES[Math.floor(Math.random() * DRY_HOLE_CAUSES.length)];
  }

  return {
    formations,
    logs,
    mudGas,
    fluidAnalysis,
    pressure,
    drillingSummary,
    dryHoleCause,
    success,
    reserves,
    oilQuality,
  };
}

// ─── Recovery factor base by geological type ─────────────────────────────
const RF_BASE = {
  proven_basin:    { min: 0.25, max: 0.40 },
  frontier_basin:  { min: 0.20, max: 0.35 },
  unconventional:  { min: 0.08, max: 0.20 },
  deepwater:       { min: 0.15, max: 0.30 },
};

/**
 * Generate technical appraisal data after appraisal drilling.
 * Uses exploration wellReport data + seismic interpretation for volumetrics.
 */
export function generateAppraisalData({
  wellReport,
  seismicInterpretation,
  geologicalType,
  appraisalStrategy,   // 'minimal' | 'standard' | 'comprehensive'
  wellTestType,         // 'dst' | 'extended' | null
  reserveEstimateP50,
  oilQuality,
}) {
  const wr = wellReport || {};
  const interp = seismicInterpretation || {};
  const pressure = wr.pressure || {};
  const fluid = wr.fluidAnalysis || {};

  // Strategy-dependent noise factor: comprehensive → tighter
  const noiseFactor = appraisalStrategy === 'comprehensive' ? 0.05
                    : appraisalStrategy === 'standard'      ? 0.10
                    : 0.18;

  // ── Reservoir Parameters ─────────────────────────────────
  const grossThickness = interp.reservoirThickness || randInt(30, 80);

  // NTG depends on strategy (more wells → better delineation)
  const ntgBase = appraisalStrategy === 'comprehensive' ? 0.75
                : appraisalStrategy === 'standard'      ? 0.65
                : 0.55;
  const ntg = Math.round((ntgBase + rand(-0.05, 0.05)) * 100) / 100;
  const netPay = Math.round(grossThickness * ntg);

  // Porosity: average from well log data in reservoir interval, ± strategy noise
  let porosityAvg;
  if (wr.logs && wr.logs.porosity && wr.logs.depths) {
    const resTop = wr.drillingSummary?.actualReservoirTop || 0;
    const resBot = wr.drillingSummary?.actualReservoirBottom || 9999;
    const resPorValues = [];
    for (let i = 0; i < wr.logs.depths.length; i++) {
      if (wr.logs.depths[i] >= resTop && wr.logs.depths[i] <= resBot) {
        resPorValues.push(wr.logs.porosity[i]);
      }
    }
    porosityAvg = resPorValues.length > 0
      ? resPorValues.reduce((s, v) => s + v, 0) / resPorValues.length
      : rand(15, 22);
  } else {
    porosityAvg = rand(15, 22);
  }
  porosityAvg = Math.round((porosityAvg * (1 + rand(-noiseFactor, noiseFactor))) * 10) / 10;
  porosityAvg = Math.max(5, Math.min(30, porosityAvg));

  // Permeability: simplified Timur-like correlation
  const porFrac = porosityAvg / 100;
  const geoMod = geologicalType === 'unconventional' ? 0.15
               : geologicalType === 'deepwater'      ? 1.2
               : geologicalType === 'frontier_basin'  ? 0.8
               : 1.0;
  const kBase = Math.pow(10, porFrac * 12 - 1.5) * geoMod;
  const permeability = Math.round(Math.max(1, Math.min(2000, kBase * (1 + rand(-noiseFactor * 2, noiseFactor * 2)))));

  // Water saturation: depends on oil quality
  const swBase = oilQuality === 'light' ? 0.20 : oilQuality === 'heavy' ? 0.40 : 0.30;
  const waterSaturation = Math.round((swBase + rand(-0.05, 0.05)) * 100) / 100;
  const oilSaturation = Math.round((1 - waterSaturation) * 100) / 100;

  const reservoir = {
    netPay,
    grossThickness,
    ntg,
    porosity: porosityAvg,
    permeability,
    waterSaturation,
    oilSaturation,
  };

  // ── STOIIP Calculation ───────────────────────────────────
  const areaAcres = interp.closureArea || randInt(500, 2500);
  const areaM2 = areaAcres * 4046.86; // 1 acre = 4046.86 m²
  const gor = fluid.gor || (oilQuality === 'light' ? rand(500, 2000) : oilQuality === 'heavy' ? rand(30, 200) : rand(200, 500));
  const bo = Math.round((1.0 + gor * 0.0002) * 1000) / 1000; // simplified Bo correlation

  // STOIIP in m³ then convert to bbl  (1 m³ = 6.28981 bbl)
  const stoiipM3 = (areaM2 * netPay * (porFrac) * oilSaturation) / bo;
  const stoiipBbl = Math.round(stoiipM3 * 6.28981);

  const stoiip = {
    areaAcres,
    netPay,
    porosity: porosityAvg,
    oilSaturation,
    bo,
    stoiipBbl,
  };

  // ── Recovery Factor ──────────────────────────────────────
  const rfRange = RF_BASE[geologicalType] || RF_BASE.proven_basin;
  let rf = rand(rfRange.min, rfRange.max);

  // Quality modifier: light oil flows better → higher RF
  if (oilQuality === 'light') rf *= 1.10;
  if (oilQuality === 'heavy') rf *= 0.85;

  // Permeability modifier: higher k → better sweep
  if (permeability > 500)  rf *= 1.05;
  if (permeability < 50)   rf *= 0.90;

  rf = Math.round(Math.min(0.50, Math.max(0.05, rf)) * 1000) / 1000;

  const recoverableReserves = Math.round(stoiipBbl * rf);
  const methodLabel = appraisalStrategy === 'comprehensive' ? 'Simulation' : 'Analogue';

  const recoveryFactor = {
    rf,
    recoverableReserves,
    method: methodLabel,
    methodRu: methodLabel === 'Simulation' ? 'Моделирование' : 'Аналоги',
    stoiipBbl,
    reserveEstimateP50: reserveEstimateP50,
  };

  // ── Well Test Results ────────────────────────────────────
  let wellTest = null;
  if (wellTestType) {
    const resPressure = pressure.formationPressureMPa || rand(15, 35);
    const visc = fluid.viscosity || (oilQuality === 'light' ? rand(1, 5) : oilQuality === 'heavy' ? rand(25, 200) : rand(5, 25));

    // Darcy-simplified IP: k * h * ΔP / (μ * ln(re/rw))  → simplified
    const kh = permeability * netPay;
    const ipBase = (kh * resPressure) / (visc * 8);  // simplified constant
    const ip = Math.round(Math.max(100, Math.min(5000, ipBase * (1 + rand(-0.15, 0.15)))));

    wellTest = {
      ip,
      reservoirPressureMPa: Math.round(resPressure * 10) / 10,
      kh: Math.round(kh),
    };

    // Extended test gives extra data
    if (wellTestType === 'extended') {
      wellTest.skinFactor = Math.round(rand(-2, 8) * 10) / 10;
      wellTest.radiusOfInvestigation = Math.round(rand(200, 1500));
      wellTest.stabilizedRate = Math.round(ip * rand(0.7, 0.9));
    }
  }

  // ── PVT Summary ──────────────────────────────────────────
  const apiGravity = fluid.apiGravity || rand(20, 40);
  const pvtGor = fluid.gor || Math.round(gor);
  const pvtViscosity = fluid.viscosity || rand(1, 50);
  const resPressure_ = pressure.formationPressureMPa || 25;
  const bubblePointPressure = Math.round(rand(8, resPressure_) * 10) / 10;
  const oilDensity = Math.round((141.5 / (apiGravity + 131.5)) * 1000); // kg/m³ from API

  const pvt = {
    apiGravity: Math.round(apiGravity * 10) / 10,
    gor: Math.round(pvtGor),
    viscosity: Math.round(pvtViscosity * 10) / 10,
    bo,
    bubblePointPressure,
    oilDensity,
  };

  return {
    reservoir,
    stoiip,
    recoveryFactor,
    wellTest,
    pvt,
  };
}

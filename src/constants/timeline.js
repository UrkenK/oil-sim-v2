// Timeline structure
export const QUARTERS = [
  { id: 'Q1_Y1', name: 'Q1 Year 1', nameRu: 'Фаза 1: Лицензирование', phase: 'exploration', gate: 'GATE_1' },
  { id: 'Q2_Y1', name: 'Q2 Year 1', nameRu: 'Фаза 2: Сейсморазведка', phase: 'exploration', gate: null },
  { id: 'Q3_Y1', name: 'Q3 Year 1', nameRu: 'Фаза 3: Интерпретация', phase: 'exploration', gate: null },
  { id: 'Q4_Y1', name: 'Q4 Year 1', nameRu: 'Фаза 4: Разведочное бурение', phase: 'exploration', gate: 'GATE_2' },
  { id: 'H1_Y2', name: 'H1 Year 2', nameRu: 'Фаза 5: Оценка', phase: 'appraisal', gate: 'GATE_3', duration: 180 },
  { id: 'H2_Y2', name: 'H2 Year 2', nameRu: 'Фаза 6: Планирование разработки', phase: 'development', gate: 'GATE_4', duration: 180 },
  { id: 'H1_Y3', name: 'H1 Year 3', nameRu: 'Фаза 7: Строительство', phase: 'construction', gate: null, duration: 180 },
  { id: 'H2_Y3', name: 'H2 Year 3', nameRu: 'Фаза 8: Ввод в эксплуатацию', phase: 'startup', gate: 'GATE_5', duration: 180 },
  { id: 'PROD', name: 'Production Phase', nameRu: 'Добыча', phase: 'production', gate: null, duration: null }
];

// Base phase durations (months) by geological type. Sums match timeToFirstOil.
export const PHASE_DURATIONS = {
  proven_basin:   { Q1_Y1: 1, Q2_Y1: 2, Q3_Y1: 1, Q4_Y1: 2, H1_Y2: 3, H2_Y2: 2, H1_Y3: 5,  H2_Y3: 2 }, // =18
  frontier_basin: { Q1_Y1: 2, Q2_Y1: 3, Q3_Y1: 2, Q4_Y1: 6, H1_Y2: 6, H2_Y2: 6, H1_Y3: 15, H2_Y3: 8 }, // =48
  deepwater:      { Q1_Y1: 3, Q2_Y1: 4, Q3_Y1: 2, Q4_Y1: 8, H1_Y2: 8, H2_Y2: 8, H1_Y3: 20, H2_Y3: 7 }, // =60
  unconventional: { Q1_Y1: 1, Q2_Y1: 2, Q3_Y1: 1, Q4_Y1: 3, H1_Y2: 4, H2_Y2: 3, H1_Y3: 7,  H2_Y3: 3 }, // =24
};

// Pre-production fixed OPEX per day (carrying cost during delays)
export const CARRYING_COST_DAILY = 15000;

import { useMemo } from 'react';
import { QUARTERS, PHASE_DURATIONS, CARRYING_COST_DAILY } from '../constants/timeline';
import { GEOLOGICAL_CHARACTERISTICS } from '../constants/geology';
import { useGame } from '../context/GameContext';

/**
 * Pure derived hook — calculates project timeline metrics from game state.
 * No internal state; all values are computed from projectData + currentQuarterIndex.
 */
export const useTimeline = () => {
  const { projectData, currentQuarterIndex } = useGame();
  const geoType = projectData.geologicalType;

  return useMemo(() => {
    if (!geoType) {
      return {
        baselineMonths: 0,
        elapsedMonths: 0,
        delayMonths: 0,
        actualMonths: 0,
        carryingCostTotal: 0,
        phases: [],
      };
    }

    const geo = GEOLOGICAL_CHARACTERISTICS[geoType];
    const durations = PHASE_DURATIONS[geoType];
    if (!durations) {
      return { baselineMonths: 0, elapsedMonths: 0, delayMonths: 0, actualMonths: 0, carryingCostTotal: 0, phases: [] };
    }

    const delays = projectData.delays || [];
    const playablePhases = QUARTERS.filter(q => q.id !== 'PROD');

    // Sum of all delay months
    const delayMonths = delays.reduce((sum, d) => sum + d.months, 0);

    // Baseline total (= timeToFirstOil)
    const baselineMonths = Object.values(durations).reduce((s, v) => s + v, 0);

    // Elapsed baseline months (sum of completed phases)
    let elapsedMonths = 0;
    for (let i = 0; i < currentQuarterIndex && i < playablePhases.length; i++) {
      elapsedMonths += durations[playablePhases[i].id] || 0;
    }

    // Add current phase progress (halfway through = half the base)
    // For simplicity we show full elapsed for completed phases only
    const actualMonths = elapsedMonths + delayMonths;

    // Carrying cost: daily OPEX * 30 days/month * delay months * geological multiplier
    const opexMultiplier = geo.dailyOPEXMultiplier || 1.0;
    const carryingCostTotal = Math.round(CARRYING_COST_DAILY * 30 * delayMonths * opexMultiplier);

    // Phase breakdown for visual display
    const phases = playablePhases.map((q, idx) => {
      const baseMonths = durations[q.id] || 0;
      const phaseDelays = delays
        .filter(d => d.phase === q.id)
        .reduce((s, d) => s + d.months, 0);

      let status;
      if (idx < currentQuarterIndex) status = 'done';
      else if (idx === currentQuarterIndex) status = 'current';
      else status = 'future';

      return {
        id: q.id,
        name: q.name,
        nameRu: q.nameRu,
        phase: q.phase,
        gate: q.gate,
        baseMonths,
        delayMonths: phaseDelays,
        totalMonths: baseMonths + phaseDelays,
        status,
      };
    });

    return {
      baselineMonths,
      elapsedMonths,
      delayMonths,
      actualMonths,
      carryingCostTotal,
      phases,
    };
  }, [geoType, currentQuarterIndex, projectData.delays]);
};

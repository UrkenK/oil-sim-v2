import { WELL_CONFIG } from '../constants/wellConfig';
import { WELL_ZONES } from '../constants/geology';

/**
 * Generate array of individual well objects with randomized properties.
 * @param {number} wellCount - number of wells (4, 8, or 12)
 * @param {object} geo - GEOLOGICAL_CHARACTERISTICS entry (or null)
 * @param {object} [zoneAllocation] - optional { crest: N, flank: N, perimeter: N, downdip: N }
 * @returns {Array<object>} wells array
 */
export function generateIndividualWells(wellCount, geo, zoneAllocation) {
  const { ip, decline, waterCut, health } = WELL_CONFIG;
  const geoMultiplier = geo?.wellProductivityMultiplier || 1.0;
  const baseDecline = geo?.declineRateAnnual || 0.08;

  const makeWell = (idx, zoneId) => {
    const zone = zoneId ? WELL_ZONES[zoneId] : null;
    const id = `W-${idx}`;

    // IP: random base × geo multiplier × zone multiplier
    const baseIP = ip.baseMin + Math.random() * (ip.baseMax - ip.baseMin);
    const wellIP = Math.round(baseIP * geoMultiplier * (zone?.ipMultiplier || 1.0));

    // Decline: geo base × zone multiplier ± variance
    const varianceMult = 1 + (Math.random() * 2 - 1) * decline.varianceFraction;
    const wellDecline = Math.max(0.01, baseDecline * (zone?.declineMultiplier || 1.0) * varianceMult);

    // Water cut
    const initialWC = waterCut.initialMin +
      Math.random() * (waterCut.initialMax - waterCut.initialMin);
    const wcGrowthVariance = 1 + (Math.random() * 2 - 1) * waterCut.dailyGrowthVariance;
    const wcDailyGrowth = waterCut.dailyGrowthBase * (zone?.waterCutMultiplier || 1.0) * wcGrowthVariance;

    return {
      id,
      name: zone ? `${id} (${zone.name})` : id,
      zone: zoneId || null,
      ip: wellIP,
      originalIP: wellIP,
      declineRate: wellDecline,
      waterCut: initialWC,
      waterCutGrowthRate: wcDailyGrowth,
      health: health.initial,
      status: WELL_CONFIG.STATUSES.PRODUCING,
      workoverCount: 0,
      daysProducing: 0,
      actionDowntimeRemaining: 0,
      stimulationBoost: 0,
      stimulationDaysRemaining: 0,
      productionModifier: 1.0,
      cumulativeProduction: 0,
      dailyProduction: 0,
    };
  };

  // Zone-based allocation
  if (zoneAllocation) {
    const wells = [];
    let idx = 0;
    for (const [zoneId, count] of Object.entries(zoneAllocation)) {
      if (!count) continue;
      for (let i = 0; i < count; i++) {
        idx++;
        wells.push(makeWell(idx, zoneId));
      }
    }
    return wells;
  }

  // Default: no zone allocation (backward compatible)
  const wells = [];
  for (let i = 0; i < wellCount; i++) {
    wells.push(makeWell(i + 1, null));
  }
  return wells;
}

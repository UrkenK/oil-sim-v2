import { WELL_CONFIG } from '../constants/wellConfig';
import { WELL_ZONES } from '../constants/geology';

// Geological reasons for substandard wells
const SUBSTANDARD_REASONS = [
  { reason: 'Low permeability zone', reasonRu: 'Зона низкой проницаемости' },
  { reason: 'Thin pay zone', reasonRu: 'Тонкий продуктивный пласт' },
  { reason: 'Near-fault damage', reasonRu: 'Приразломное разрушение' },
  { reason: 'Poor cement bond', reasonRu: 'Некачественное цементирование' },
  { reason: 'Formation damage during drilling', reasonRu: 'Повреждение пласта при бурении' },
  { reason: 'Unexpected shale barrier', reasonRu: 'Непредвиденный глинистый экран' },
];

// Zone-specific extra risk for substandard wells
const ZONE_SUBSTANDARD_BONUS = {
  crest: 0.0,
  flank: 0.0,
  perimeter: 0.05,
  downdip: 0.10,
};

/**
 * Generate a single well with randomized properties.
 * Extracted for reuse in sidetrack/replace operations.
 * @param {number} idx - well index number
 * @param {string|null} zoneId - zone ID or null
 * @param {object} geo - GEOLOGICAL_CHARACTERISTICS entry (or null)
 * @param {number} [appraisalUncertainty=0.15] - uncertainty range
 * @param {number|null} [substandardOverride=null] - override substandard probability (e.g., 0.15 for sidetrack)
 * @returns {object} well object
 */
export function generateSingleWell(idx, zoneId, geo, appraisalUncertainty = 0.15, substandardOverride = null) {
  const { ip, decline, waterCut, health } = WELL_CONFIG;
  const geoMultiplier = geo?.wellProductivityMultiplier || 1.0;
  const baseDecline = geo?.declineRateAnnual || 0.08;

  const zone = zoneId ? WELL_ZONES[zoneId] : null;
  const id = `W-${idx}`;

  // Check for substandard well
  const baseSubstandardProb = substandardOverride !== null
    ? substandardOverride
    : appraisalUncertainty * 0.5;
  const zoneBonus = zoneId ? (ZONE_SUBSTANDARD_BONUS[zoneId] || 0) : 0;
  const substandardProb = baseSubstandardProb + zoneBonus;
  const isSubstandard = Math.random() < substandardProb;

  // Substandard modifiers
  const substandardIPMult = isSubstandard ? (0.4 + Math.random() * 0.3) : 1.0;
  const substandardDeclineMult = isSubstandard ? (1.3 + Math.random() * 0.2) : 1.0;
  const substandardWCMult = isSubstandard ? 1.5 : 1.0;

  // IP: random base × geo multiplier × zone multiplier × substandard
  const baseIP = ip.baseMin + Math.random() * (ip.baseMax - ip.baseMin);
  const expectedIP = Math.round(baseIP * geoMultiplier * (zone?.ipMultiplier || 1.0));
  const wellIP = Math.round(expectedIP * substandardIPMult);

  // Decline: geo base × zone multiplier × substandard ± variance
  const varianceMult = 1 + (Math.random() * 2 - 1) * decline.varianceFraction;
  const wellDecline = Math.max(0.01, baseDecline * (zone?.declineMultiplier || 1.0) * substandardDeclineMult * varianceMult);

  // Water cut
  const initialWC = waterCut.initialMin +
    Math.random() * (waterCut.initialMax - waterCut.initialMin);
  const wcGrowthVariance = 1 + (Math.random() * 2 - 1) * waterCut.dailyGrowthVariance;
  const wcDailyGrowth = waterCut.dailyGrowthBase * (zone?.waterCutMultiplier || 1.0) * substandardWCMult * wcGrowthVariance;

  // Pick a random reason for substandard wells
  const substandardInfo = isSubstandard
    ? SUBSTANDARD_REASONS[Math.floor(Math.random() * SUBSTANDARD_REASONS.length)]
    : null;

  return {
    id,
    name: zone ? `${id} (${zone.name})` : id,
    zone: zoneId || null,
    ip: wellIP,
    originalIP: wellIP,
    expectedIP: isSubstandard ? expectedIP : null,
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
    stimulationCount: 0,
    shutInDay: null,
    productionModifier: 1.0,
    cumulativeProduction: 0,
    dailyProduction: 0,
    substandard: isSubstandard,
    substandardReason: substandardInfo?.reason || null,
    substandardReasonRu: substandardInfo?.reasonRu || null,
  };
}

/**
 * Generate array of individual well objects with randomized properties.
 * @param {number} wellCount - number of wells (4, 8, or 12)
 * @param {object} geo - GEOLOGICAL_CHARACTERISTICS entry (or null)
 * @param {object} [zoneAllocation] - optional { crest: N, flank: N, perimeter: N, downdip: N }
 * @param {number} [appraisalUncertainty=0.15] - uncertainty range from appraisal (0.08/0.15/0.30)
 * @returns {Array<object>} wells array
 */
export function generateIndividualWells(wellCount, geo, zoneAllocation, appraisalUncertainty = 0.15) {
  // Zone-based allocation
  if (zoneAllocation) {
    const wells = [];
    let idx = 0;
    for (const [zoneId, count] of Object.entries(zoneAllocation)) {
      if (!count) continue;
      for (let i = 0; i < count; i++) {
        idx++;
        wells.push(generateSingleWell(idx, zoneId, geo, appraisalUncertainty));
      }
    }
    return wells;
  }

  // Default: no zone allocation (backward compatible)
  const wells = [];
  for (let i = 0; i < wellCount; i++) {
    wells.push(generateSingleWell(i + 1, null, geo, appraisalUncertainty));
  }
  return wells;
}

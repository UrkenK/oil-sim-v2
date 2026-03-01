import React, { useState, useMemo } from 'react';

import { COSTS } from '../../constants/economics';
import { WELL_ZONES } from '../../constants/geology';
import { WELL_CONFIG } from '../../constants/wellConfig';

import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const H2Y2Development = () => {
  const {
    projectData,
  } = useGame();

  const {
    calculateNPV,
    approveDevelopmentPlan,
    confirmWellZones,
    getGeoCharacteristics,
    dispatchSetShowDecisionGate,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  // Local state for zone allocation (before confirm)
  const [zoneAlloc, setZoneAlloc] = useState({ crest: 0, flank: 0, perimeter: 0, downdip: 0 });

  const plan = projectData.developmentPlan;
  const totalPlaced = Object.values(zoneAlloc).reduce((s, n) => s + n, 0);
  const remaining = plan ? plan.wellCount - totalPlaced : 0;

  // Running cost total based on zone allocation
  const zoneDrillCost = Object.entries(zoneAlloc).reduce((sum, [zoneId, count]) => {
    if (!count) return sum;
    return sum + count * COSTS.developmentWell * (WELL_ZONES[zoneId]?.costMultiplier || 1.0);
  }, 0);

  const geo = useMemo(() => {
    try { return getGeoCharacteristics(); } catch { return null; }
  }, [getGeoCharacteristics]);

  // Seismic-based geologist hints
  const seismicHints = useMemo(() => {
    const interp = projectData.seismicInterpretation;
    if (!interp) return [];
    const hints = [];
    if (interp.fourWayDipClosure) {
      hints.push({ zone: 'crest', text: t('Confirmed 4-way closure — best IP potential', 'Подтверждённое 4-стороннее замыкание — лучший потенциал дебита'), color: '#10b981' });
    }
    if (interp.amplitudeStrength === 'strong') {
      hints.push({ zone: 'flank', text: t('Strong amplitude supports high productivity in Crest/Flank zones', 'Сильная амплитуда подтверждает высокую продуктивность в зонах Свод/Крыло'), color: '#3b82f6' });
    }
    if (interp.faultSealing === 'uncertain' || interp.faultSealing === 'no') {
      hints.push({ zone: 'perimeter', text: t('Fault seal uncertain — water breakthrough risk near perimeter', 'Герметичность разлома неопределённа — риск прорыва воды у периметра'), color: '#f59e0b' });
    }
    if (interp.compartmentalization === 'yes') {
      hints.push({ zone: null, text: t('Compartmentalized reservoir — spread wells for better drainage', 'Секционированный коллектор — распределите скважины для лучшего дренирования'), color: '#8b5cf6' });
    }
    if (interp.waterContactDepth && interp.waterContactDepth < 2200) {
      hints.push({ zone: 'downdip', text: t('Shallow water contact — high water risk in downdip zone', 'Неглубокий ВНК — высокий риск обводнения в зоне погружения'), color: '#ef4444' });
    }
    return hints;
  }, [projectData.seismicInterpretation, t]);

  // Expected well parameters per zone
  const zoneParams = useMemo(() => {
    const { ip, waterCut } = WELL_CONFIG;
    const geoMult = geo?.wellProductivityMultiplier || 1.0;
    const baseDecline = geo?.declineRateAnnual || 0.08;
    const avgBaseIP = (ip.baseMin + ip.baseMax) / 2;
    return Object.entries(WELL_ZONES).map(([id, zone]) => ({
      id,
      ...zone,
      expectedIP: Math.round(avgBaseIP * geoMult * zone.ipMultiplier),
      expectedDecline: (baseDecline * zone.declineMultiplier * 100).toFixed(1),
      expectedWC: ((waterCut.initialMin + waterCut.initialMax) / 2 * 100).toFixed(1),
      wellCost: COSTS.developmentWell * zone.costMultiplier,
    }));
  }, [geo]);

  const adjustZone = (zoneId, delta) => {
    setZoneAlloc(prev => {
      const cur = prev[zoneId] || 0;
      const maxForZone = WELL_ZONES[zoneId].maxWells;
      const newVal = Math.max(0, Math.min(maxForZone, cur + delta));
      // Don't exceed total well count
      const otherTotal = Object.entries(prev).reduce((s, [k, v]) => k === zoneId ? s : s + v, 0);
      if (newVal + otherTotal > plan.wellCount) return prev;
      return { ...prev, [zoneId]: newVal };
    });
  };

  const handleConfirmZones = (mode) => {
    if (mode === 'auto') {
      confirmWellZones('auto', null);
    } else {
      confirmWellZones('manual', zoneAlloc);
    }
  };

  // Placement mode already set?
  const placementDone = projectData.wellPlacementMode !== null;

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4">{t('H2 Year 2: Development Planning', 'Фаза 6: Планирование разработки')}</h3>

      {/* Step 1: Select development scenario */}
      <RoleSection roles={['finance', 'operations']}>
        <label className="block text-sm font-semibold mb-2">{t('Select Development Scenario', 'Выберите сценарий разработки')}</label>
        <div className="space-y-3">
          {[
            { wells: 4, name: t('Conservative', 'Консервативный'), desc: t('Lower risk, lower return', 'Ниже риск, ниже доходность') },
            { wells: 8, name: t('Base Case', 'Базовый сценарий'), desc: t('Balanced approach', 'Сбалансированный подход') },
            { wells: 12, name: t('Aggressive', 'Агрессивный'), desc: t('Maximum production', 'Максимальная добыча') }
          ].map(scenario => {
            const npv = calculateNPV(projectData.reserveEstimate, scenario.wells, scenario.wells * 2000);
            const cost = scenario.wells * COSTS.developmentWell + COSTS.facility;
            return (
              <button
                key={scenario.wells}
                onClick={() => approveDevelopmentPlan(scenario.wells)}
                disabled={projectData.developmentPlan !== null || authProps('approveDevelopmentPlan').disabled}
                title={authProps('approveDevelopmentPlan').title}
                className="w-full p-4 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 rounded-lg transition-all text-left"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold">{scenario.name} - {scenario.wells} {t('Wells', 'скважин')}</div>
                    <div className="text-sm text-slate-400">{scenario.desc}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {t('Production:', 'Добыча:')} ~{(scenario.wells * 2000).toLocaleString()} {t('bpd', 'б/д')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-slate-400">CAPEX</div>
                    <div className="font-bold text-orange-400">${(cost/1e6).toFixed(1)}M</div>
                    <div className="text-sm text-slate-400 mt-1">NPV</div>
                    <div className={`font-bold ${npv > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      ${(npv/1e6).toFixed(1)}M
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </RoleSection>

      {/* Step 2: Well placement mode (after scenario selected, before placement confirmed) */}
      {plan && !placementDone && (
        <div className="mt-6 bg-slate-900/50 rounded-lg p-5 border border-slate-700">
          <h4 className="font-bold text-lg mb-3 text-blue-400">{t('Well Placement Strategy', 'Стратегия размещения скважин')}</h4>
          <p className="text-sm text-slate-400 mb-4">
            {t(`Choose how to distribute ${plan.wellCount} production wells across the reservoir.`,
               `Выберите, как распределить ${plan.wellCount} добывающих скважин по коллектору.`)}
          </p>

          <RoleSection roles={['engineer', 'geologist']}>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {/* Auto button */}
              <button
                onClick={() => handleConfirmZones('auto')}
                disabled={authProps('confirmWellZones').disabled}
                title={authProps('confirmWellZones').title}
                className="p-4 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 rounded-lg border border-slate-600 hover:border-blue-500 transition-all text-left"
              >
                <div className="font-bold text-blue-400 mb-1">{t('Automatic Placement', 'Автоматическое размещение')}</div>
                <div className="text-xs text-slate-400">
                  {t('Wells distributed randomly. Quick, no zone control. Standard risk profile.', 'Скважины распределяются случайно. Быстро, без контроля зон. Стандартный профиль риска.')}
                </div>
              </button>
              {/* Manual header */}
              <div className="p-4 bg-emerald-900/20 rounded-lg border border-emerald-600/50 text-left">
                <div className="font-bold text-emerald-400 mb-1">{t('Manual Placement', 'Ручное размещение')}</div>
                <div className="text-xs text-slate-400">
                  {t('Choose zone allocation below. Optimize IP, manage water risk, control costs.', 'Выберите распределение по зонам ниже. Оптимизируйте дебит, управляйте обводнением, контролируйте затраты.')}
                </div>
              </div>
            </div>

            {/* Zone map + allocation controls */}
            <div className="flex gap-4">
              {/* SVG Zone Map */}
              <svg viewBox="0 0 100 100" className="flex-1 rounded-lg border border-slate-700" style={{ maxHeight: '280px', background: '#0f172a' }}>
                {[20,40,60,80].map(v => (
                  <g key={v}>
                    <line x1={v} y1="0" x2={v} y2="100" stroke="rgba(255,255,255,0.05)" strokeWidth="0.3" />
                    <line x1="0" y1={v} x2="100" y2={v} stroke="rgba(255,255,255,0.05)" strokeWidth="0.3" />
                  </g>
                ))}
                {/* Contour lines */}
                <ellipse cx="50" cy="45" rx="40" ry="35" fill="none" stroke="#4ade80" strokeWidth="0.3" opacity="0.25" />
                <ellipse cx="50" cy="43" rx="33" ry="28" fill="none" stroke="#4ade80" strokeWidth="0.4" opacity="0.35" />
                <ellipse cx="50" cy="41" rx="26" ry="22" fill="none" stroke="#4ade80" strokeWidth="0.4" opacity="0.45" />
                <ellipse cx="50" cy="39" rx="19" ry="16" fill="none" stroke="#4ade80" strokeWidth="0.5" opacity="0.55" />
                <ellipse cx="50" cy="37" rx="12" ry="10" fill="none" stroke="#4ade80" strokeWidth="0.5" opacity="0.7" />
                <ellipse cx="50" cy="36" rx="6" ry="5" fill="none" stroke="#4ade80" strokeWidth="0.6" opacity="0.85" />
                {/* Zone markers */}
                {Object.entries(WELL_ZONES).map(([id, zone]) => {
                  const count = zoneAlloc[id] || 0;
                  return (
                    <g key={id}>
                      <circle cx={zone.x} cy={zone.y} r={count > 0 ? 5 : 3.5} fill={count > 0 ? zone.color : 'transparent'} stroke={zone.color} strokeWidth={count > 0 ? 1 : 0.6} opacity={count > 0 ? 0.8 : 0.5} />
                      {count > 0 && (
                        <text x={zone.x} y={zone.y + 1.2} fill="white" fontSize="3.5" textAnchor="middle" fontWeight="bold">{count}</text>
                      )}
                      <text x={zone.x + 6} y={zone.y + 1} fill={zone.color} fontSize="2.8" fontWeight="bold">{ts(zone, 'name')}</text>
                    </g>
                  );
                })}
                {/* North arrow + scale */}
                <polygon points="93,3 95,8 91,8" fill="white" opacity="0.6" />
                <text x="91" y="11" fill="white" fontSize="2.5" opacity="0.6">N</text>
                <line x1="5" y1="95" x2="25" y2="95" stroke="white" strokeWidth="0.4" opacity="0.5" />
                <text x="5" y="93" fill="white" fontSize="2" opacity="0.5">2 km</text>
              </svg>

              {/* Zone controls */}
              <div className="w-56 space-y-2">
                {zoneParams.map(zone => (
                  <div key={zone.id} className="p-2 rounded-lg border border-slate-700 bg-slate-800/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm" style={{ color: zone.color }}>{ts(zone, 'name')}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => adjustZone(zone.id, -1)}
                          disabled={zoneAlloc[zone.id] <= 0}
                          className="w-6 h-6 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-30 text-xs font-bold"
                        >-</button>
                        <span className="w-6 text-center font-bold text-sm">{zoneAlloc[zone.id]}</span>
                        <button
                          onClick={() => adjustZone(zone.id, 1)}
                          disabled={remaining <= 0 || zoneAlloc[zone.id] >= zone.maxWells}
                          className="w-6 h-6 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-30 text-xs font-bold"
                        >+</button>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400">{ts(zone, 'desc')}</div>
                    <div className="flex gap-3 mt-1 text-xs">
                      <span className="text-emerald-400">IP: ~{zone.expectedIP.toLocaleString()}</span>
                      <span className="text-orange-400">D: {zone.expectedDecline}%/yr</span>
                      <span className="text-blue-400">{zone.ipMultiplier}x</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {t('Max:', 'Макс:')} {zone.maxWells} {t('wells', 'скважин')} | {t('Cost:', 'Стоимость:')} ${(zone.wellCost / 1e6).toFixed(1)}M {t('each', 'каждая')}
                    </div>
                  </div>
                ))}
                <div className={`text-center font-bold text-sm py-1 ${remaining > 0 ? 'text-yellow-400' : 'text-emerald-400'}`}>
                  {remaining > 0 ? t(`${remaining} wells remaining`, `Осталось скважин: ${remaining}`) : t('All wells placed', 'Все скважины размещены')}
                </div>
                {totalPlaced > 0 && (
                  <div className="text-xs text-center mt-1 text-slate-500">
                    {t('Drilling:', 'Бурение:')} ${(zoneDrillCost/1e6).toFixed(1)}M + {t('Facilities:', 'Обустройство:')} ${(COSTS.facility/1e6).toFixed(0)}M = <span className="text-orange-400 font-bold">${((zoneDrillCost + COSTS.facility)/1e6).toFixed(1)}M</span>
                    {zoneDrillCost < totalPlaced * COSTS.developmentWell && (
                      <span className="text-emerald-400 ml-1">({t('saving', 'экономия')} ${((totalPlaced * COSTS.developmentWell - zoneDrillCost)/1e6).toFixed(1)}M)</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Seismic hints from geologist */}
            {seismicHints.length > 0 && (
              <div className="mt-3 bg-slate-900/70 rounded-lg p-3 border border-slate-600">
                <div className="text-xs font-bold text-purple-400 mb-1">{t('Geologist Recommendations (based on seismic data)', 'Рекомендации геолога (по данным сейсмики)')}</div>
                {seismicHints.map((hint, i) => (
                  <div key={i} className="text-xs text-slate-300 mt-1 flex items-start gap-1">
                    <span style={{ color: hint.color }}>&#9679;</span>
                    <span>{hint.text}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Confirm manual placement */}
            <button
              onClick={() => handleConfirmZones('manual')}
              disabled={remaining > 0 || authProps('confirmWellZones').disabled}
              title={remaining > 0 ? `Place all ${plan.wellCount} wells first` : authProps('confirmWellZones').title}
              className="w-full mt-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-bold py-3 rounded-lg transition-all"
            >
              {t(`Confirm Manual Placement (${totalPlaced}/${plan.wellCount} wells)`, `Подтвердить ручное размещение (${totalPlaced}/${plan.wellCount} скважин)`)}
            </button>
          </RoleSection>
        </div>
      )}

      {/* Step 3: Placement summary with cost breakdown (after confirmed) */}
      {plan && placementDone && (
        <div className="mt-4 bg-slate-900/50 rounded-lg p-4 border border-slate-700">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-bold text-sm text-blue-400">{t('Well Placement:', 'Размещение скважин:')}</span>
            <span className="text-sm text-slate-300">
              {projectData.wellPlacementMode === 'auto' ? t('Automatic', 'Автоматическое') : t('Manual', 'Ручное')}
            </span>
          </div>

          {projectData.wellPlacementMode === 'manual' && projectData.wellZoneAllocation && (() => {
            const alloc = projectData.wellZoneAllocation;
            const zones = Object.entries(alloc).filter(([, n]) => n > 0);
            const wellTotal = zones.reduce((sum, [zoneId, count]) =>
              sum + count * COSTS.developmentWell * (WELL_ZONES[zoneId]?.costMultiplier || 1.0), 0);
            const uniformTotal = plan.wellCount * COSTS.developmentWell;
            const saving = uniformTotal - wellTotal;
            const totalCapex = wellTotal + COSTS.facility;
            return (
              <div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-500 text-xs">
                      <th className="text-left py-1 font-normal">{t('Zone', 'Зона')}</th>
                      <th className="text-center py-1 font-normal">{t('Wells', 'Скв.')}</th>
                      <th className="text-center py-1 font-normal">{t('Cost mult', 'Множитель')}</th>
                      <th className="text-right py-1 font-normal">{t('Per well', 'За скв.')}</th>
                      <th className="text-right py-1 font-normal">{t('Subtotal', 'Итого')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zones.map(([zoneId, count]) => {
                      const zone = WELL_ZONES[zoneId];
                      const mult = zone?.costMultiplier || 1.0;
                      const perWell = COSTS.developmentWell * mult;
                      const subtotal = count * perWell;
                      return (
                        <tr key={zoneId} className="border-t border-slate-700/50">
                          <td className="py-1.5" style={{ color: zone?.color }}>{ts(zone, 'name')}</td>
                          <td className="text-center py-1.5">{count}</td>
                          <td className="text-center py-1.5 text-slate-400">×{mult.toFixed(2)}</td>
                          <td className="text-right py-1.5 text-slate-400">${(perWell/1e6).toFixed(1)}M</td>
                          <td className="text-right py-1.5">${(subtotal/1e6).toFixed(1)}M</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t border-slate-600">
                      <td className="py-1.5 text-slate-400" colSpan="4">{t('Drilling subtotal', 'Итого бурение')}</td>
                      <td className="text-right py-1.5 font-bold">${(wellTotal/1e6).toFixed(1)}M</td>
                    </tr>
                    <tr className="border-t border-slate-700/50">
                      <td className="py-1.5 text-slate-400" colSpan="4">{t('Facilities', 'Обустройство')}</td>
                      <td className="text-right py-1.5">${(COSTS.facility/1e6).toFixed(1)}M</td>
                    </tr>
                    <tr className="border-t border-slate-600 font-bold">
                      <td className="py-1.5" colSpan="4">{t('Total CAPEX', 'Итого CAPEX')}</td>
                      <td className="text-right py-1.5 text-orange-400">${(totalCapex/1e6).toFixed(1)}M</td>
                    </tr>
                  </tbody>
                </table>
                {saving > 0.01 && (
                  <div className="text-xs text-emerald-400 mt-2 text-right">
                    {t(`Saving $${(saving/1e6).toFixed(1)}M vs uniform well cost`, `Экономия $${(saving/1e6).toFixed(1)}M по сравнению с равномерной стоимостью`)}
                  </div>
                )}
              </div>
            );
          })()}

          {projectData.wellPlacementMode === 'auto' && (
            <div className="text-sm text-slate-400">
              {plan.wellCount} {t('wells', 'скважин')} × ${(COSTS.developmentWell/1e6).toFixed(0)}M + {t('Facilities', 'Обустройство')} ${(COSTS.facility/1e6).toFixed(0)}M = <span className="text-orange-400 font-bold">${(plan.estimatedCost/1e6).toFixed(1)}M</span>
            </div>
          )}
        </div>
      )}

      {/* Gate 4 button (after scenario + placement are both set) */}
      {plan && placementDone && (
        <button
          onClick={() => dispatchSetShowDecisionGate(true)}
          title={authProps('advanceWithoutGate').title}
          disabled={authProps('advanceWithoutGate').disabled}
          className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-bold py-4 rounded-lg transition-all mt-4"
        >
          {t('Proceed to Decision Gate 4 - Final Investment Decision', 'Перейти к FID 4 — Окончательное инвестиционное решение')}
        </button>
      )}
    </div>
  );
};

export default H2Y2Development;

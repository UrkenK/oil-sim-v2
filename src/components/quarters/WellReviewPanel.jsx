import React from 'react';
import { AlertTriangle } from 'lucide-react';

import { COMPLETION_TYPES, STARTUP_GROUPS } from '../../constants/wellReviewConfig';
import { WELL_ZONES } from '../../constants/geology';
import { COSTS } from '../../constants/economics';
import { SIDETRACK_CONFIG } from '../../constants/wellReviewConfig';

import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const WellReviewPanel = () => {
  const { projectData, budget, individualWells } = useGame();
  const {
    sidetrackWell,
    setWellCompletion,
    setBatchCompletion,
    setWellStartupGroup,
    confirmWellReview,
  } = useGameActions();
  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  const completionSelections = projectData.wellCompletionSelections || {};
  const startupGroups = projectData.wellStartupGroups || {};
  const sidetrackHistory = projectData.sidetrackHistory || [];

  const wells = individualWells || [];
  const substandardWells = wells.filter(w => w.substandard);
  const unreviewedSubstandard = substandardWells.filter(
    w => !sidetrackHistory.find(r => r.wellId === w.id)
  );

  // Summary stats
  const totalIP = wells.reduce((s, w) => s + w.ip, 0);
  const avgIP = wells.length ? Math.round(totalIP / wells.length) : 0;
  const minIP = wells.length ? Math.min(...wells.map(w => w.ip)) : 0;
  const maxIP = wells.length ? Math.max(...wells.map(w => w.ip)) : 0;

  // Completion cost estimate
  const estimateCompletionCost = (compId) => {
    const comp = COMPLETION_TYPES[compId];
    if (!comp) return 0;
    if (comp.costPerWellMin) return (comp.costPerWellMin + comp.costPerWellMax) / 2;
    return comp.costPerWell || 0;
  };
  const totalCompletionCost = wells.reduce((s, w) => {
    const sel = completionSelections[w.id] || 'standard';
    return s + estimateCompletionCost(sel);
  }, 0);

  const sidetrackCosts = sidetrackHistory.reduce((s, r) => s + r.cost, 0);

  // Zone label helper
  const zoneLabel = (zoneId) => {
    if (!zoneId) return '—';
    const z = WELL_ZONES[zoneId];
    return z ? ts(z, 'name') : zoneId;
  };

  // Startup group counts
  const groupCounts = { A: 0, B: 0, C: 0 };
  wells.forEach(w => {
    const g = startupGroups[w.id] || 'A';
    groupCounts[g] = (groupCounts[g] || 0) + 1;
  });

  return (
    <div className="bg-slate-900/60 border border-slate-600 rounded-lg p-4 mb-4 space-y-4">
      <h4 className="text-lg font-bold text-blue-400">
        {t('Well Drilling Results', 'Результаты бурения скважин')}
      </h4>

      {/* ─── Summary Stats ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="bg-slate-800 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-white">{wells.length}</div>
          <div className="text-[10px] text-slate-400">{t('Wells', 'Скважин')}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-emerald-400">{totalIP.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400">{t('Total IP (bpd)', 'Общий дебит (б/д)')}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-white">{avgIP.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400">{t('Avg IP', 'Средний дебит')}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-2 text-center">
          <div className="text-sm font-bold text-slate-300">{minIP.toLocaleString()} – {maxIP.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400">{t('Min – Max', 'Мин – Макс')}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-2 text-center">
          <div className={`text-lg font-bold ${substandardWells.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {substandardWells.length}
          </div>
          <div className="text-[10px] text-slate-400">{t('Substandard', 'Субстандартных')}</div>
        </div>
      </div>

      {/* ─── Well Table ─── */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 px-1 text-left">ID</th>
              <th className="py-2 px-1 text-left">{t('Zone', 'Зона')}</th>
              <th className="py-2 px-1 text-right">{t('IP (bpd)', 'Дебит (б/д)')}</th>
              <th className="py-2 px-1 text-right">{t('Decline', 'Падение')}</th>
              <th className="py-2 px-1 text-right">{t('WC%', 'Обв.%')}</th>
              <th className="py-2 px-1 text-center">{t('Completion', 'Заканчивание')}</th>
              <th className="py-2 px-1 text-center">{t('Group', 'Группа')}</th>
              <th className="py-2 px-1 text-center"></th>
            </tr>
          </thead>
          <tbody>
            {wells.map(w => {
              const isSubstandard = w.substandard;
              const isReviewed = sidetrackHistory.find(r => r.wellId === w.id);
              const rowColor = isSubstandard
                ? (isReviewed ? 'bg-yellow-900/20' : 'bg-red-900/20')
                : w.ip >= avgIP * 1.1 ? 'bg-emerald-900/10' : '';
              const selComp = completionSelections[w.id] || 'standard';
              const selGroup = startupGroups[w.id] || 'A';
              return (
                <tr key={w.id} className={`border-b border-slate-800 ${rowColor}`}>
                  <td className="py-1.5 px-1 font-bold text-white">{w.id}</td>
                  <td className="py-1.5 px-1 text-slate-300">{zoneLabel(w.zone)}</td>
                  <td className={`py-1.5 px-1 text-right font-bold ${isSubstandard ? 'text-red-400' : 'text-emerald-400'}`}>
                    {w.ip.toLocaleString()}
                    {isSubstandard && w.expectedIP && (
                      <span className="text-slate-500 text-[10px] ml-1">({w.expectedIP.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="py-1.5 px-1 text-right text-slate-300">{(w.declineRate * 100).toFixed(1)}%</td>
                  <td className="py-1.5 px-1 text-right text-slate-300">{(w.waterCut * 100).toFixed(1)}%</td>
                  <td className="py-1.5 px-1 text-center">
                    <select
                      value={selComp}
                      onChange={e => setWellCompletion(w.id, e.target.value)}
                      disabled={authProps('setWellCompletion').disabled}
                      className="bg-slate-700 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white"
                    >
                      {Object.entries(COMPLETION_TYPES).map(([cId, comp]) => (
                        <option key={cId} value={cId}>{ts(comp, 'badge')}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1.5 px-1 text-center">
                    <select
                      value={selGroup}
                      onChange={e => setWellStartupGroup(w.id, e.target.value)}
                      disabled={authProps('setWellStartupGroup').disabled}
                      className="bg-slate-700 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white"
                    >
                      {Object.entries(STARTUP_GROUPS).map(([gId, g]) => (
                        <option key={gId} value={gId}>{gId}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1.5 px-1 text-center">
                    {isSubstandard && !isReviewed && <AlertTriangle className="text-red-400 inline" size={14} />}
                    {isSubstandard && isReviewed && <span className="text-emerald-400 text-[10px]">✓</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ─── Substandard Well Decisions ─── */}
      {substandardWells.length > 0 && (
        <div className="space-y-2">
          <h5 className="font-bold text-red-400 text-sm flex items-center gap-1">
            <AlertTriangle size={14} />
            {t('Substandard Wells — Action Required', 'Субстандартные скважины — требуется решение')}
            <span className="text-xs text-slate-400 font-normal ml-2">
              ({sidetrackHistory.length}/{substandardWells.length} {t('reviewed', 'рассмотрено')})
            </span>
          </h5>
          {substandardWells.map(w => {
            const reviewed = sidetrackHistory.find(r => r.wellId === w.id);
            if (reviewed) {
              const actionLabel = reviewed.action === 'accept'
                ? t('Accepted', 'Принято')
                : reviewed.action === 'sidetrack'
                ? t('Sidetracked', 'Зарезка')
                : t('Replaced', 'Заменена');
              return (
                <div key={w.id} className="bg-slate-800/50 border border-slate-700 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white text-sm">{w.id}</span>
                    <span className="text-slate-400 text-xs ml-2">
                      {reviewed.oldIP} → {reviewed.newIP} {t('bpd', 'б/д')}
                    </span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    reviewed.action === 'accept' ? 'bg-yellow-800 text-yellow-200'
                    : 'bg-emerald-800 text-emerald-200'
                  }`}>
                    {actionLabel} {reviewed.cost > 0 && `($${(reviewed.cost/1e6).toFixed(1)}M)`}
                  </span>
                </div>
              );
            }

            const sidetrackCostEst = Math.round((SIDETRACK_CONFIG.sidetrackCostMin + SIDETRACK_CONFIG.sidetrackCostMax) / 2);
            const zoneMult = w.zone ? (WELL_ZONES[w.zone]?.costMultiplier || 1.0) : 1.0;
            const replaceCostEst = Math.round(
              (SIDETRACK_CONFIG.abandonCostMin + SIDETRACK_CONFIG.abandonCostMax) / 2 +
              COSTS.developmentWell * zoneMult
            );

            return (
              <div key={w.id} className="bg-red-900/20 border border-red-700/50 rounded-lg p-3">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="font-bold text-white text-sm">{w.id}</span>
                    {w.zone && <span className="text-slate-400 text-xs ml-1">({zoneLabel(w.zone)})</span>}
                    <div className="text-xs text-red-400">
                      IP: {w.ip.toLocaleString()} {t('bpd', 'б/д')}
                      {w.expectedIP && (
                        <span className="text-slate-500"> ({t('expected', 'ожидалось')} {w.expectedIP.toLocaleString()})</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {t(w.substandardReason, w.substandardReasonRu)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => sidetrackWell(w.id, 'accept')}
                    disabled={authProps('sidetrackWell').disabled}
                    title={authProps('sidetrackWell').title}
                    className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:cursor-not-allowed text-white text-xs py-2 rounded transition-all"
                  >
                    {t('Accept', 'Принять')}
                    <div className="text-[10px] text-slate-400">{t('Free', 'Бесплатно')}</div>
                  </button>
                  <button
                    onClick={() => sidetrackWell(w.id, 'sidetrack')}
                    disabled={authProps('sidetrackWell').disabled}
                    title={authProps('sidetrackWell').title}
                    className="bg-orange-700 hover:bg-orange-600 disabled:bg-slate-800 disabled:cursor-not-allowed text-white text-xs py-2 rounded transition-all"
                  >
                    {t('Sidetrack', 'Зарезка')}
                    <div className="text-[10px] text-orange-200">~${(sidetrackCostEst/1e6).toFixed(1)}M</div>
                  </button>
                  <button
                    onClick={() => sidetrackWell(w.id, 'replace')}
                    disabled={authProps('sidetrackWell').disabled}
                    title={authProps('sidetrackWell').title}
                    className="bg-red-700 hover:bg-red-600 disabled:bg-slate-800 disabled:cursor-not-allowed text-white text-xs py-2 rounded transition-all"
                  >
                    {t('P&A + Replace', 'Ликв. + Замена')}
                    <div className="text-[10px] text-red-200">~${(replaceCostEst/1e6).toFixed(1)}M</div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Batch Selection ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Completion batch */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-3">
          <div className="text-xs font-bold text-blue-400 mb-2">{t('Batch Completion Type', 'Тип заканчивания (все)')}</div>
          <div className="grid grid-cols-3 gap-1">
            {Object.entries(COMPLETION_TYPES).map(([cId, comp]) => (
              <button key={cId}
                onClick={() => setBatchCompletion(cId)}
                disabled={authProps('setBatchCompletion').disabled}
                title={authProps('setBatchCompletion').title}
                className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:cursor-not-allowed text-white text-xs py-2 rounded transition-all border border-slate-600"
              >
                <div className="font-bold">{ts(comp, 'badge')}</div>
                <div className="text-[10px] text-slate-400">
                  {comp.costPerWellMin
                    ? `$${(comp.costPerWellMin/1e6).toFixed(1)}-${(comp.costPerWellMax/1e6).toFixed(1)}M`
                    : t('Free', 'Бесплатно')}
                </div>
              </button>
            ))}
          </div>
          <div className="text-[10px] text-slate-500 mt-2 space-y-0.5">
            <div>{t('HF: +25-35% IP, +15% decline', 'ГРП: +25-35% дебит, +15% падение')}</div>
            <div>{t('Premium: water cut growth ×0.6', 'Премиум: рост обводнённости ×0.6')}</div>
          </div>
        </div>

        {/* Startup groups info */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-3">
          <div className="text-xs font-bold text-blue-400 mb-2">{t('Startup Groups', 'Группы запуска')}</div>
          <div className="space-y-1.5">
            {Object.entries(STARTUP_GROUPS).map(([gId, g]) => (
              <div key={gId} className="flex items-center justify-between text-xs">
                <div>
                  <span className={`inline-block w-5 h-3 rounded mr-1 bg-${g.color}-500`}></span>
                  <span className="text-slate-300">{gId}: {ts(g, 'name')}</span>
                </div>
                <span className="text-slate-400">{groupCounts[gId]} {t('wells', 'скв.')}</span>
              </div>
            ))}
          </div>
          <div className="text-[10px] text-slate-500 mt-2">
            {t('Deferred wells reduce peak but extend plateau.', 'Отложенные скважины снижают пик, но удлиняют плато.')}
          </div>
        </div>
      </div>

      {/* ─── Cost Summary ─── */}
      <div className="bg-slate-800/50 border border-amber-600/30 rounded-lg p-3">
        <div className="text-xs font-bold text-amber-400 mb-2">{t('Additional Costs', 'Дополнительные затраты')}</div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="text-center">
            <div className="font-bold text-white">${(sidetrackCosts/1e6).toFixed(1)}M</div>
            <div className="text-[10px] text-slate-400">{t('Sidetracks', 'Зарезки')}</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-white">${(totalCompletionCost/1e6).toFixed(1)}M</div>
            <div className="text-[10px] text-slate-400">{t('Completion', 'Заканчивание')}</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-amber-400">${((sidetrackCosts + totalCompletionCost)/1e6).toFixed(1)}M</div>
            <div className="text-[10px] text-slate-400">{t('Total Extra', 'Итого доп.')}</div>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 mt-1 text-center">
          {t('Budget:', 'Бюджет:')} ${(budget/1e6).toFixed(1)}M
          {totalCompletionCost > 0 && (
            <span> → ${((budget - totalCompletionCost)/1e6).toFixed(1)}M</span>
          )}
        </div>
      </div>

      {/* ─── Educational Note ─── */}
      <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
        <div className="text-xs font-bold text-blue-400 mb-1">{t('How to Read', 'Как читать')}</div>
        <div className="text-[11px] text-slate-400 space-y-1">
          <p>{t(
            'HF increases initial production but accelerates decline — good for high-quality reservoirs. Premium completion (ICD/Gravel Pack) controls water production — best for high water-cut risk zones (perimeter, downdip).',
            'ГРП увеличивает начальный дебит, но ускоряет падение — хорош для качественных коллекторов. Премиум заканчивание (ICD/Гравийный фильтр) контролирует обводнение — лучше для зон с высоким риском воды (периметр, погружение).'
          )}</p>
          <p>{t(
            'Deferred startup (Groups B/C) reduces peak production but extends the plateau period. This preserves reservoir pressure and can increase total recovery.',
            'Отложенный запуск (Группы B/C) снижает пик добычи, но удлиняет период плато. Это сохраняет пластовое давление и может увеличить общую нефтеотдачу.'
          )}</p>
        </div>
      </div>

      {/* ─── Confirm Button ─── */}
      <RoleSection roles="operations">
        <button
          onClick={confirmWellReview}
          disabled={unreviewedSubstandard.length > 0 || authProps('confirmWellReview').disabled}
          title={authProps('confirmWellReview').title}
          className="w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
        >
          {unreviewedSubstandard.length > 0
            ? t(`Review ${unreviewedSubstandard.length} substandard well(s) first`, `Сначала рассмотрите ${unreviewedSubstandard.length} субстандартных скважин(ы)`)
            : t('Confirm & Proceed to Facilities', 'Подтвердить и перейти к обустройству')}
        </button>
      </RoleSection>
    </div>
  );
};

export default WellReviewPanel;

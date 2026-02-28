import React from 'react';
import { Activity, ArrowRight, GitBranch, ArrowDown, XCircle } from 'lucide-react';
import { DRILL_SITES } from '../../constants/geology';
import { COSTS } from '../../constants/economics';
import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useTranslation } from '../../i18n/I18nProvider';

const LWD_INFO = {
  strong: {
    title: 'Strong Shows',
    color: 'text-emerald-400',
    border: 'border-emerald-500',
    bg: 'bg-emerald-900/20',
    desc: 'Strong hydrocarbon shows detected. Gas readings elevated, high resistivity in target zone. Formation looks promising.',
    confidence: 'High confidence',
  },
  moderate: {
    title: 'Moderate Shows',
    color: 'text-yellow-400',
    border: 'border-yellow-500',
    bg: 'bg-yellow-900/20',
    desc: 'Some hydrocarbon indications. Gas readings fluctuating, intermittent shows. Could be commercial or sub-commercial.',
    confidence: 'Uncertain',
  },
  poor: {
    title: 'Poor Shows',
    color: 'text-red-400',
    border: 'border-red-500',
    bg: 'bg-red-900/20',
    desc: 'Minimal hydrocarbon shows. Low gas readings, no clear pay zone identified. Risk of dry hole is elevated.',
    confidence: 'Low confidence',
  },
};

const MidDrillCheckpoint = () => {
  const { t } = useTranslation();
  const { explorationDrillState, budget } = useGame();
  const { continueDrilling, sidetrackDrill, deepenDrill, abandonDrill, applyGeoCost } = useGameActions();

  if (!explorationDrillState) return null;

  const { phase, site, lwdResult, progress } = explorationDrillState;
  const siteData = DRILL_SITES[site];

  // Calculate correction costs
  const baseCost = applyGeoCost(COSTS.explorationWell, 'explorationWell') * (siteData?.costMultiplier || 1);
  const sidetrackCost = baseCost * 0.30;
  const deepenCost = baseCost * 0.20;

  // Sidetrack neighbor info
  const siteKeys = Object.keys(DRILL_SITES);
  const neighborIdx = (siteKeys.indexOf(site) + 1) % siteKeys.length;
  const neighborKey = siteKeys[neighborIdx];
  const neighborSite = DRILL_SITES[neighborKey];

  // Drilling animation phases
  if (phase === 'drilling_to_checkpoint' || phase === 'drilling_final') {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-slate-800 rounded-xl p-8 border border-slate-700">
          <div className="text-center">
            <div className="mb-6">
              <div className="w-20 h-20 mx-auto rounded-full border-4 border-blue-400 border-t-transparent animate-spin" />
            </div>
            <h3 className="text-2xl font-bold mb-2 text-blue-300">
              {phase === 'drilling_to_checkpoint' ? t('drilling.drillingToCheckpoint') : t('drilling.drillingFinal', null, 'Completing Well...')}
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              {t('drilling.siteLabel', null, 'Site')} {site}: {siteData?.label || site}
            </p>
            <div className="w-80 mx-auto bg-slate-700 rounded-full h-4 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%`, background: progress < 100 ? '#3b82f6' : '#22c55e' }}
              />
            </div>
            <p className="text-sm text-slate-500 mt-2">{progress}% {t('drilling.depthLabel', null, 'depth')}</p>
          </div>
        </div>
      </div>
    );
  }

  // Checkpoint phase: LWD report + decisions
  const lwd = LWD_INFO[lwdResult] || LWD_INFO.moderate;

  return (
    <div className="max-w-4xl mx-auto mt-8">
      <div className="bg-slate-800 rounded-xl p-8 border border-slate-700">
        {/* Header */}
        <div className="text-center mb-6">
          <Activity size={48} className="text-blue-400 mx-auto mb-3" />
          <h2 className="text-3xl font-bold mb-2">{t('drilling.lwdReport')}</h2>
          <p className="text-slate-400">{t('drilling.lwdReportDesc', null, 'At ~40% target depth. Logging-While-Drilling data available.')}</p>
          <p className="text-xs text-slate-500 mt-1">{t('drilling.siteLabel', null, 'Site')} {site}: {siteData?.label || site}</p>
        </div>

        {/* LWD Result */}
        <div className={`rounded-lg p-6 mb-6 border-2 ${lwd.border} ${lwd.bg}`}>
          <h3 className={`text-xl font-bold ${lwd.color} mb-2`}>{t(`drilling.${lwdResult}Shows`, null, lwd.title)}</h3>
          <p className="text-slate-300 text-sm mb-3">{t(`drilling.${lwdResult}ShowsDesc`, null, lwd.desc)}</p>
          <div className="flex justify-between text-xs text-slate-400">
            <span>{t('drilling.confidence', null, 'Confidence')}: <span className={lwd.color}>{t(`drilling.confidence_${lwdResult}`, null, lwd.confidence)}</span></span>
            <span>{t('drilling.siteRisk', null, 'Site Risk')}: {siteData?.risk || '—'}</span>
          </div>
        </div>

        {/* Decision Options */}
        <h3 className="text-lg font-bold mb-4 text-center text-slate-300">{t('drilling.chooseAction', null, 'Choose Your Action')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Continue */}
          <div className="bg-slate-700/50 rounded-lg p-5 border border-slate-600">
            <div className="flex items-center gap-2 mb-2">
              <ArrowRight className="text-blue-400" size={22} />
              <h4 className="font-bold text-blue-400">{t('drilling.continue')}</h4>
            </div>
            <p className="text-xs text-slate-300 mb-3">{t('drilling.continueDesc')}</p>
            <div className="text-xs text-slate-400 space-y-1 mb-3">
              <div className="flex justify-between"><span>{t('drilling.extraCost', null, 'Extra cost')}:</span><span className="text-emerald-400">{t('ui.none', null, 'None')}</span></div>
              <div className="flex justify-between"><span>{t('drilling.extraTime', null, 'Extra time')}:</span><span className="text-emerald-400">{t('ui.none', null, 'None')}</span></div>
            </div>
            <button onClick={continueDrilling}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition-all">
              {t('drilling.continue')}
            </button>
          </div>

          {/* Sidetrack */}
          <div className="bg-slate-700/50 rounded-lg p-5 border border-slate-600">
            <div className="flex items-center gap-2 mb-2">
              <GitBranch className="text-amber-400" size={22} />
              <h4 className="font-bold text-amber-400">{t('drilling.sidetrackTo', null, 'Sidetrack to')} {neighborKey}</h4>
            </div>
            <p className="text-xs text-slate-300 mb-3">
              {t('drilling.sidetrackDesc2', { zone: neighborSite?.label?.split(' — ')[1] || neighborKey })}
            </p>
            <div className="text-xs text-slate-400 space-y-1 mb-3">
              <div className="flex justify-between"><span>{t('drilling.extraCost', null, 'Extra cost')}:</span><span className="text-orange-400">${(sidetrackCost / 1e6).toFixed(1)}M (+30%)</span></div>
              <div className="flex justify-between"><span>{t('drilling.extraTime', null, 'Extra time')}:</span><span className="text-orange-400">{t('drilling.plus2Months', null, '+2 months')}</span></div>
              <div className="flex justify-between"><span>{t('drilling.newProbMod', null, 'New prob mod')}:</span><span className="text-slate-300">{neighborSite?.probMod >= 0 ? '+' : ''}{(neighborSite?.probMod * 100).toFixed(0)}%</span></div>
            </div>
            {budget < sidetrackCost && <div className="text-xs text-red-400 mb-2">{t('notifications.insufficientBudget')}</div>}
            <button onClick={sidetrackDrill}
              disabled={budget < sidetrackCost}
              className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2 rounded-lg transition-all">
              {t('drilling.sidetrack')}
            </button>
          </div>

          {/* Deepen */}
          <div className="bg-slate-700/50 rounded-lg p-5 border border-slate-600">
            <div className="flex items-center gap-2 mb-2">
              <ArrowDown className="text-purple-400" size={22} />
              <h4 className="font-bold text-purple-400">{t('drilling.deepen')}</h4>
            </div>
            <p className="text-xs text-slate-300 mb-3">{t('drilling.deepenDesc')}</p>
            <div className="text-xs text-slate-400 space-y-1 mb-3">
              <div className="flex justify-between"><span>{t('drilling.extraCost', null, 'Extra cost')}:</span><span className="text-orange-400">${(deepenCost / 1e6).toFixed(1)}M (+20%)</span></div>
              <div className="flex justify-between"><span>{t('drilling.extraTime', null, 'Extra time')}:</span><span className="text-orange-400">{t('drilling.plus1Month', null, '+1 month')}</span></div>
              <div className="flex justify-between"><span>{t('drilling.probability', null, 'Probability')}:</span><span className="text-red-400">-5%</span></div>
              <div className="flex justify-between"><span>{t('drilling.reservesIfHit', null, 'Reserves if hit')}:</span><span className="text-emerald-400">+25%</span></div>
            </div>
            {budget < deepenCost && <div className="text-xs text-red-400 mb-2">{t('notifications.insufficientBudget')}</div>}
            <button onClick={deepenDrill}
              disabled={budget < deepenCost}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2 rounded-lg transition-all">
              {t('drilling.deepen')}
            </button>
          </div>

          {/* Abandon */}
          <div className="bg-slate-700/50 rounded-lg p-5 border border-slate-600">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="text-red-400" size={22} />
              <h4 className="font-bold text-red-400">{t('drilling.abandonWell')}</h4>
            </div>
            <p className="text-xs text-slate-300 mb-3">{t('drilling.abandonWellDesc')}</p>
            <div className="text-xs text-slate-400 space-y-1 mb-3">
              <div className="flex justify-between"><span>{t('drilling.extraCost', null, 'Extra cost')}:</span><span className="text-emerald-400">{t('drilling.sunkCostLost', null, 'None (sunk cost lost)')}</span></div>
              <div className="flex justify-between"><span>{t('drilling.outcome', null, 'Outcome')}:</span><span className="text-slate-300">{t('drilling.dryHoleOptions', null, 'Dry hole options')}</span></div>
            </div>
            <button onClick={abandonDrill}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-all">
              {t('drilling.abandonWell')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MidDrillCheckpoint;

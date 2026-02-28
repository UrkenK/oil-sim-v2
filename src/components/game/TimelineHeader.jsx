import React from 'react';
import { Calendar, AlertTriangle, Clock, DollarSign } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useTimeline } from '../../hooks/useTimeline';
import { useTranslation } from '../../i18n/I18nProvider';

const TimelineHeader = () => {
  const { currentQuarterIndex } = useGame();
  const { currentQuarter } = useRoleHelpers();
  const { t, ts } = useTranslation();
  const {
    baselineMonths,
    elapsedMonths,
    delayMonths,
    actualMonths,
    carryingCostTotal,
    phases,
  } = useTimeline();

  // Before geological type is selected, show simple header
  if (!baselineMonths || phases.length === 0) {
    return (
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="flex items-center gap-3">
          <Calendar className="text-blue-400" size={24} />
          <div>
            <div className="font-bold text-lg">{ts(currentQuarter, 'name')}</div>
            <div className="text-sm text-slate-400">{t('Phase', 'Фаза')}: {currentQuarter.phase}</div>
          </div>
        </div>
      </div>
    );
  }

  const projectedTotal = baselineMonths + delayMonths;
  const isDelayed = delayMonths > 0;
  const isAhead = delayMonths < 0;

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      {/* Header row: phase name + month counter */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <Calendar className="text-blue-400" size={24} />
          <div>
            <div className="font-bold text-lg">{ts(currentQuarter, 'name')}</div>
            <div className="text-sm text-slate-400">{t('Phase', 'Фаза')}: {currentQuarter.phase}</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {currentQuarter.gate && (
            <div className="flex items-center gap-2 text-orange-400">
              <AlertTriangle size={18} />
              <span className="font-semibold text-sm">{t('Gate', 'FID')}</span>
            </div>
          )}
          <div className="text-right">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Clock size={16} />
              <span className="font-mono font-bold">
                {actualMonths.toFixed(1)} / {baselineMonths} {t('mo', 'мес')}
              </span>
            </div>
            {isDelayed && (
              <div className="text-xs text-red-400 font-semibold">
                +{delayMonths.toFixed(1)} {t('mo delay', 'мес задержка')}
              </div>
            )}
            {isAhead && (
              <div className="text-xs text-emerald-400 font-semibold">
                {delayMonths.toFixed(1)} {t('mo ahead', 'мес опережение')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dual progress bars */}
      <div className="space-y-1.5 mb-3">
        {/* Baseline bar */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 w-14 text-right">{t('Base', 'План')}</span>
          <div className="flex-1 bg-slate-900 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((elapsedMonths / baselineMonths) * 100, 100)}%` }}
            />
          </div>
          <span className="text-xs text-slate-500 w-12 font-mono">{baselineMonths}{t('mo', 'мес')}</span>
        </div>
        {/* Actual bar (shows delays) */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 w-14 text-right">{t('Actual', 'Факт')}</span>
          <div className="flex-1 bg-slate-900 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isDelayed ? 'bg-red-500' : isAhead ? 'bg-emerald-400' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min((actualMonths / projectedTotal) * 100, 100)}%` }}
            />
          </div>
          <span className={`text-xs w-12 font-mono ${isDelayed ? 'text-red-400' : 'text-slate-500'}`}>
            {projectedTotal.toFixed(1)}{t('mo', 'мес')}
          </span>
        </div>
      </div>

      {/* Phase blocks — proportional width */}
      <div className="flex gap-0.5 mb-2">
        {phases.map((p, idx) => {
          const widthPct = (p.baseMonths / baselineMonths) * 100;
          return (
            <div
              key={p.id}
              className={`relative rounded overflow-hidden transition-all ${
                p.status === 'done' ? 'bg-emerald-700' :
                p.status === 'current' ? 'bg-blue-600 ring-1 ring-blue-400' :
                'bg-slate-700'
              }`}
              style={{ width: `${widthPct}%`, minWidth: 28 }}
              title={`${ts(p, 'name')} — ${p.baseMonths}${t('mo', 'мес')}${p.delayMonths ? ` (+${p.delayMonths.toFixed(1)})` : ''}`}
            >
              <div className="text-center py-1">
                <div className="text-[10px] font-bold text-white/90 leading-none">
                  {t(`P${idx + 1}`, `Ф${idx + 1}`)}
                </div>
                <div className="text-[9px] text-white/60 leading-none mt-0.5">
                  {p.baseMonths}{p.delayMonths > 0 && <span className="text-red-300">+{p.delayMonths.toFixed(1)}</span>}
                </div>
              </div>
              {/* Delay indicator stripe */}
              {p.delayMonths > 0 && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-400" />
              )}
            </div>
          );
        })}
      </div>

      {/* Carrying costs (only show when there are delays) */}
      {carryingCostTotal > 0 && (
        <div className="flex items-center gap-2 text-sm text-amber-400 bg-amber-900/20 rounded px-3 py-1.5 border border-amber-800/40">
          <DollarSign size={14} />
          <span>
            {t('Carrying costs from delays', 'Дополнительные расходы от задержек')}: <span className="font-bold">${(carryingCostTotal / 1e6).toFixed(1)}M</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default TimelineHeader;

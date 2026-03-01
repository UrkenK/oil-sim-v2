import React from 'react';

import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useAuthority } from '../../hooks/useAuthority';
import { PRODUCTION_LIMIT_DAYS } from '../../hooks/useProductionSimulation';
import { COSTS, LEASE_OPTIONS, calculateRoyaltyRate, FID_OPTIONS } from '../../constants/economics';
import { GEOLOGICAL_CHARACTERISTICS } from '../../constants/geology';
import { WELL_CONFIG, RIG_OPERATIONS } from '../../constants/wellConfig';
import { useTranslation } from '../../i18n/I18nProvider';

const ProductionPhase = () => {
  const {
    production,
    totalSpent,
    revenue,
    budget,
    wells,
    projectData,
    leaseTerms,
    fidSelections,
    setShowReport,
    individualWells,
    pendingWellEvents,
    oilPrice,
    currentMarketEvent,
  } = useGame();

  const financialHistory = production.financialHistory || [];

  const { calculateNPV, shutInWell, restartWell, workoverWell, stimulateWell, abandonWell, repairWell, dismissWellEvent, continueProduction, rentExtraRig, releaseExtraRig } = useGameActions();
  const { hasRole, getRoleBonus } = useRoleHelpers();
  const { authProps } = useAuthority();
  const { t } = useTranslation();

  // Current declined production
  const currentDaily = production.currentDaily || production.daily;
  const peakDaily = production.daily;

  // Decline info
  const geo = projectData.geologicalType
    ? GEOLOGICAL_CHARACTERISTICS[projectData.geologicalType]
    : null;
  const baseDeclineRate = geo ? geo.declineRateAnnual : 0.05;
  const declineRate = baseDeclineRate + (projectData.riskDeclineBonus || 0);

  // Calculate current daily economics based on declined production
  const grossDailyRev = currentDaily * oilPrice;
  const royaltyOption = leaseTerms?.royaltyTerms
    ? LEASE_OPTIONS.royaltyTerms.options[leaseTerms.royaltyTerms]
    : null;
  const royaltyRate = calculateRoyaltyRate(royaltyOption, oilPrice);
  const dailyRoyalty = grossDailyRev * royaltyRate;
  const netDailyRev = grossDailyRev - dailyRoyalty;

  // OPEX: fixed + variable per-barrel
  let fixedOPEX = COSTS.dailyOPEX * (geo ? geo.dailyOPEXMultiplier : 1);
  let variableOPEX = currentDaily * COSTS.opexPerBarrel;
  let dailyOPEX = fixedOPEX + variableOPEX;
  if (projectData.facilityOpexModifier) {
    dailyOPEX *= (1 + projectData.facilityOpexModifier);
  }
  if (projectData.riskOpexModifier) {
    dailyOPEX *= (1 + projectData.riskOpexModifier);
  }
  if (hasRole('operations')) {
    dailyOPEX *= (1 - getRoleBonus('operatingCostReduction'));
  }
  if (hasRole('finance')) {
    dailyOPEX *= (1 - getRoleBonus('budgetEfficiency'));
  }

  // Tax on operating profit
  const dailyOperatingProfit = netDailyRev - dailyOPEX;
  const dailyTax = dailyOperatingProfit > 0 ? dailyOperatingProfit * COSTS.taxRate : 0;
  const dailyNet = netDailyRev - dailyOPEX - dailyTax;

  // Cumulative values
  const cumulativeOPEX = production.totalOPEX || 0;
  const cumulativeRoyalties = production.totalRoyalties || 0;
  const cumulativeTax = production.totalTax || 0;
  const grossRevenue = revenue + cumulativeRoyalties; // revenue is already net of royalties
  const netOperating = revenue - cumulativeOPEX - cumulativeTax;
  const totalAllCosts = totalSpent + cumulativeOPEX + cumulativeRoyalties + cumulativeTax;
  const netProfit = grossRevenue - totalAllCosts;

  // Loan info
  const hasLoan = projectData.loanAmount > 0;
  const financingName = fidSelections?.financingStructure
    ? FID_OPTIONS.financingStructure.options[fidSelections.financingStructure]?.name
    : null;

  // Turn-based review mode
  const isTurnBased = projectData.productionReviewMode && projectData.productionReviewMode !== 'continuous';
  const isReviewPause = isTurnBased && production.paused;
  const reviewPeriod = production.reviewPeriod || 0;
  const reviewDays = projectData.productionReviewMode === 'annual' ? 365 : 182;
  const reviewMonths = projectData.productionReviewMode === 'annual' ? 12 : 6;
  // Actions allowed: in continuous mode always, in turn-based only during pause
  const actionsAllowed = !isTurnBased || isReviewPause;
  // Rig slots exhausted (turn-based only)
  const noRigSlots = isTurnBased && isReviewPause
    && (production.rigSlotsUsed || 0) >= (production.rigSlotsAvailable || 1);

  // Period summary from financial history (last N months of the period)
  const periodMonthCount = reviewMonths;
  const periodHistory = financialHistory.slice(-periodMonthCount);
  const periodRevenue = periodHistory.reduce((s, m) => s + m.revenue, 0);
  const periodExpenses = periodHistory.reduce((s, m) => s + m.opex + m.royalties + m.tax, 0);
  const periodNet = periodRevenue - periodExpenses;

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      {/* Oil Price Banner */}
      <div className={`rounded-lg p-3 mb-4 border flex items-center justify-between ${
        currentMarketEvent && currentMarketEvent.id !== 'stable_market'
          ? (currentMarketEvent.impactMin > 0
              ? 'bg-emerald-900/20 border-emerald-600/50'
              : 'bg-red-900/20 border-red-600/50')
          : 'bg-slate-900/50 border-slate-600'
      }`}>
        <div className="flex items-center gap-3">
          <div>
            <span className="text-2xl font-bold">${oilPrice.toFixed(2)}</span>
            <span className="text-sm text-slate-400 ml-1">/bbl</span>
          </div>
          {currentMarketEvent && (
            <div className="text-sm">
              <span className="mr-1">{currentMarketEvent.icon}</span>
              <span className={currentMarketEvent.color}>{currentMarketEvent.name}</span>
              <span className="text-slate-500 ml-2 text-xs">({t('Day', 'День')} {currentMarketEvent.day})</span>
            </div>
          )}
        </div>
        <div className="text-xs text-slate-500">{t('Range:', 'Диапазон:')} $30–$130</div>
      </div>

      {/* Reserve surprise & facility sizing issue */}
      {projectData.facilitySizingIssue === 'oversized' && (
        <div className="bg-yellow-900/20 border border-yellow-600/50 rounded-lg p-3 mb-4 text-sm text-yellow-300">
          <span className="font-bold">{t('Oversized facilities', 'Избыточные объекты')}: </span>
          {t('Actual reserves lower than estimated — excess processing capacity increases operating costs (OPEX +15%). Better appraisal data would have prevented this.', 'Фактические запасы ниже оценки — избыточные мощности увеличивают операционные расходы (OPEX +15%). Более качественная оценка помогла бы избежать этого.')}
        </div>
      )}
      {projectData.facilitySizingIssue === 'undersized' && (
        <div className="bg-red-900/20 border border-red-600/50 rounded-lg p-3 mb-4 text-sm text-red-300">
          <span className="font-bold">{t('Undersized facilities', 'Недостаточные объекты')}: </span>
          {t('Actual reserves higher than estimated — production capped at 80% of potential due to processing bottleneck. Consider facility upgrade.', 'Фактические запасы выше оценки — добыча ограничена 80% потенциала из-за узких мест. Рассмотрите модернизацию объектов.')}
        </div>
      )}
      {projectData.reserveSurprise && Math.abs(projectData.reserveSurprise - 1) > 0.05 && (
        <div className={`rounded-lg p-3 mb-4 text-sm border ${projectData.reserveSurprise > 1 ? 'bg-emerald-900/20 border-emerald-600/50 text-emerald-300' : 'bg-orange-900/20 border-orange-600/50 text-orange-300'}`}>
          <span className="font-bold">{t('Reserve revision', 'Пересмотр запасов')}: </span>
          {t(`Actual reserves ${projectData.reserveSurprise > 1 ? 'higher' : 'lower'} than P50 estimate by ${Math.abs(Math.round((projectData.reserveSurprise - 1) * 100))}% (${(projectData.actualReserves/1e6).toFixed(1)}M bbl vs ${(projectData.appraisalP50/1e6).toFixed(1)}M bbl estimated)`,
             `Фактические запасы ${projectData.reserveSurprise > 1 ? 'выше' : 'ниже'} оценки P50 на ${Math.abs(Math.round((projectData.reserveSurprise - 1) * 100))}% (${(projectData.actualReserves/1e6).toFixed(1)}M бар факт vs ${(projectData.appraisalP50/1e6).toFixed(1)}M бар оценка)`)}
        </div>
      )}

      <h3 className="text-xl font-bold mb-2">
        {production.days >= PRODUCTION_LIMIT_DAYS ? t('Production Complete — 10 Year Summary', 'Добыча завершена — итоги за 10 лет') : t('Full Production Operations', 'Промышленная добыча')}
      </h3>

      {/* Production timeline progress */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>{t('Year', 'Год')} {Math.min(Math.floor(production.days / 365) + 1, 10)} {t('of', 'из')} 10</span>
          <span>{production.days} / {PRODUCTION_LIMIT_DAYS} days</span>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${Math.min((production.days / PRODUCTION_LIMIT_DAYS) * 100, 100)}%`,
              background: production.days >= PRODUCTION_LIMIT_DAYS ? '#22c55e' : '#3b82f6'
            }}
          />
        </div>
      </div>

      {/* Turn-based review banner */}
      {isReviewPause && (
        <div className="bg-amber-900/30 border border-amber-600 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-lg font-bold text-amber-400">
                {t(`Review Period ${reviewPeriod}`, `Обзорный период ${reviewPeriod}`)}
              </span>
              <span className="text-sm text-slate-400 ml-2">
                ({t('Month', 'Месяц')} {Math.round(production.days / 30)})
              </span>
            </div>
            <span className="text-xs px-2 py-1 bg-amber-700 rounded text-amber-200">
              {t('PAUSED — make decisions', 'ПАУЗА — принимайте решения')}
            </span>
          </div>

          {periodHistory.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3">
              <div className="bg-slate-800/50 rounded p-2">
                <div className="text-slate-500">{t('Period Revenue', 'Выручка за период')}</div>
                <div className="font-bold text-emerald-400">${(periodRevenue/1e6).toFixed(1)}M</div>
              </div>
              <div className="bg-slate-800/50 rounded p-2">
                <div className="text-slate-500">{t('Period Expenses', 'Расходы за период')}</div>
                <div className="font-bold text-red-400">${(periodExpenses/1e6).toFixed(1)}M</div>
              </div>
              <div className="bg-slate-800/50 rounded p-2">
                <div className="text-slate-500">{t('Period Net', 'Чистая за период')}</div>
                <div className={`font-bold ${periodNet >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>${(periodNet/1e6).toFixed(1)}M</div>
              </div>
              <div className="bg-slate-800/50 rounded p-2">
                <div className="text-slate-500">{t('Production', 'Добыча')}</div>
                <div className="font-bold text-blue-400">{currentDaily.toLocaleString()} {t('bpd', 'б/д')}</div>
              </div>
            </div>
          )}

          {/* Rig Operations Status */}
          <div className="bg-slate-800/50 rounded-lg p-3 mb-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-amber-300">
                  {t('Rig Operations', 'Буровые бригады')}
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300">
                  {production.rigSlotsUsed || 0} / {production.rigSlotsAvailable || 1} {t('used', 'использовано')}
                </span>
              </div>
              <div className="flex gap-2">
                {(production.extraRigsRented || 0) < RIG_OPERATIONS.rentalTiers.length - 1 && (
                  <button
                    onClick={rentExtraRig}
                    disabled={authProps('rentExtraRig').disabled}
                    title={authProps('rentExtraRig').title}
                    className="px-2 py-1 bg-amber-700 hover:bg-amber-600 disabled:bg-slate-600 disabled:cursor-not-allowed rounded text-[10px] text-amber-200"
                  >
                    {t('Hire Rig', 'Нанять бригаду')} (+${((RIG_OPERATIONS.rentalTiers[(production.extraRigsRented || 0) + 1]?.costPerPeriod || 0) / 1e6).toFixed(1)}M)
                  </button>
                )}
                {(production.extraRigsRented || 0) > 0 && (
                  <button
                    onClick={releaseExtraRig}
                    disabled={authProps('releaseExtraRig').disabled}
                    title={authProps('releaseExtraRig').title}
                    className="px-2 py-1 bg-slate-600 hover:bg-slate-500 disabled:opacity-50 rounded text-[10px] text-slate-300"
                  >
                    {t('Release Rig', 'Отпустить')}
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: production.rigSlotsAvailable || 1 }, (_, i) => (
                <div key={i} className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${
                  i < (production.rigSlotsUsed || 0)
                    ? 'bg-amber-600 text-amber-100'
                    : 'bg-slate-700 text-slate-500 border border-dashed border-slate-500'
                }`}>
                  {i < (production.rigSlotsUsed || 0) ? '\u2713' : (i + 1)}
                </div>
              ))}
            </div>
            {noRigSlots && (
              <div className="text-[10px] text-red-400 mt-1.5">
                {t('All rig slots used this period. Hire an additional rig or continue to next period.',
                   'Все бригады заняты. Наймите дополнительную бригаду или продолжите к следующему периоду.')}
              </div>
            )}
          </div>

          {pendingWellEvents && pendingWellEvents.length > 0 && (
            <div className="text-xs text-amber-300 mb-2">
              {t(`${pendingWellEvents.length} event(s) require attention`, `${pendingWellEvents.length} событие(й) требуют внимания`)}
            </div>
          )}
        </div>
      )}

      {/* Simulation running indicator (turn-based, not paused) */}
      {isTurnBased && !production.paused && production.days < PRODUCTION_LIMIT_DAYS && production.days > 0 && (
        <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-3 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></div>
            <span className="text-sm text-blue-300">
              {t(`Simulating period ${reviewPeriod + 1}...`, `Симуляция периода ${reviewPeriod + 1}...`)}
            </span>
          </div>
          <span className="text-xs text-slate-400">
            {t(`Next review at day ${(reviewPeriod + 1) * reviewDays}`, `Следующий обзор на день ${(reviewPeriod + 1) * reviewDays}`)}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-emerald-900/30 border border-emerald-600 rounded-lg p-4">
          <div className="text-sm text-emerald-200">{t('Current Production', 'Текущая добыча')}</div>
          <div className="text-3xl font-bold">{currentDaily.toLocaleString()} {t('bpd', 'б/д')}</div>
          {currentDaily < peakDaily && (
            <div className="text-xs text-slate-400 mt-1">
              {t('Peak:', 'Пик:')} {peakDaily.toLocaleString()} {t('bpd', 'б/д')} ({(declineRate * 100).toFixed(0)}% {t('/yr decline', 'годовое падение')})
            </div>
          )}
        </div>
        <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4">
          <div className="text-sm text-blue-200">{t('Cumulative Production', 'Накопленная добыча')}</div>
          <div className="text-3xl font-bold">{(production.cumulative/1e6).toFixed(2)}M {t('bbl', 'бар')}</div>
        </div>
        <div className="bg-purple-900/30 border border-purple-600 rounded-lg p-4">
          <div className="text-sm text-purple-200">{t('Production Days', 'Дней добычи')}</div>
          <div className="text-3xl font-bold">{production.days}</div>
        </div>
        <div className="bg-orange-900/30 border border-orange-600 rounded-lg p-4">
          <div className="text-sm text-orange-200">{t('Project NPV', 'NPV проекта')}</div>
          <div className={`text-3xl font-bold ${
            calculateNPV(projectData.reserveEstimate, wells.production, production.daily) > 0
              ? 'text-emerald-400' : 'text-red-400'
          }`}>
            ${(calculateNPV(projectData.reserveEstimate, wells.production, production.daily)/1e6).toFixed(1)}M
          </div>
        </div>
      </div>

      {/* Operating Economics */}
      <div className="bg-slate-900/50 p-4 rounded-lg mb-4">
        <h4 className="font-bold mb-3 text-blue-400">{t('Operating Economics', 'Операционная экономика')}</h4>

        {/* Daily rates */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs mb-3">
          <div className="bg-slate-800/50 rounded-lg p-2">
            <div className="text-slate-500">{t('Gross Revenue', 'Валовая выручка')}</div>
            <div className="font-bold text-emerald-400">${(grossDailyRev/1000).toFixed(0)}K/{t('day', 'день')}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-2">
            <div className="text-slate-500">{t('Royalties', 'Роялти')} ({(royaltyRate * 100).toFixed(0)}%)</div>
            <div className="font-bold text-yellow-400">-${(dailyRoyalty/1000).toFixed(0)}K/{t('day', 'день')}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-2">
            <div className="text-slate-500">OPEX</div>
            <div className="font-bold text-red-400">-${(dailyOPEX/1000).toFixed(0)}K/{t('day', 'день')}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-2">
            <div className="text-slate-500">{t('Tax', 'Налог')} ({(COSTS.taxRate * 100).toFixed(0)}%)</div>
            <div className="font-bold text-orange-400">-${(dailyTax/1000).toFixed(0)}K/{t('day', 'день')}</div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-2">
            <div className="text-slate-500">{t('Daily Net', 'Суточный чистый')}</div>
            <div className={`font-bold ${dailyNet >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              ${(dailyNet/1000).toFixed(0)}K/day
            </div>
          </div>
        </div>

        {/* Cumulative breakdown */}
        <div className="space-y-1.5 text-sm">
          <div className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">{t('Cumulative Breakdown', 'Накопительный итог')}</div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Gross Revenue', 'Валовая выручка')}</span>
            <span className="text-emerald-400 font-semibold">${(grossRevenue/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Royalties', 'Роялти')}</span>
            <span className="text-yellow-400">-${(cumulativeRoyalties/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Operating Costs (OPEX)', 'Операционные расходы (OPEX)')}</span>
            <span className="text-red-400">-${(cumulativeOPEX/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Income Tax', 'Налог на прибыль')}</span>
            <span className="text-orange-400">-${(cumulativeTax/1e6).toFixed(1)}M</span>
          </div>
          <div className="border-t border-slate-700 my-1"></div>
          <div className="flex justify-between font-bold">
            <span className="text-slate-300">{t('Net Operating Income', 'Чистая операционная прибыль')}</span>
            <span className={netOperating >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              ${(netOperating/1e6).toFixed(1)}M
            </span>
          </div>

          {hasLoan && (
            <>
              <div className="border-t border-slate-700 my-1"></div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Loan Principal', 'Основной долг')}{financingName ? ` (${financingName})` : ''}</span>
                <span className="text-orange-400">${(projectData.loanAmount/1e6).toFixed(1)}M</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Interest Paid', 'Процент уплачен')}</span>
                <span className="text-red-400">-${(projectData.loanInterest/1e6).toFixed(1)}M</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Financial History Chart */}
      {financialHistory && financialHistory.length >= 2 && (() => {
        const width = 700;
        const height = 250;
        const pad = { top: 20, right: 20, bottom: 35, left: 55 };
        const chartW = width - pad.left - pad.right;
        const chartH = height - pad.top - pad.bottom;

        const revData = financialHistory.map(d => d.revenue);
        const expData = financialHistory.map(d => d.opex + d.royalties + d.tax);
        const allVals = [...revData, ...expData];
        const maxVal = Math.max(...allVals) * 1.1;
        const minVal = 0;
        const valRange = maxVal - minVal || 1;

        const x = (i) => pad.left + (i / (financialHistory.length - 1)) * chartW;
        const y = (v) => pad.top + chartH - ((v - minVal) / valRange) * chartH;

        const revPoints = financialHistory.map((d, i) => `${x(i)},${y(d.revenue)}`).join(' ');
        const expPoints = financialHistory.map((d, i) => `${x(i)},${y(d.opex + d.royalties + d.tax)}`).join(' ');

        // Grid lines
        const gridCount = 4;
        const gridLines = Array.from({ length: gridCount + 1 }, (_, i) => minVal + (valRange * i) / gridCount);

        // Year labels on X axis
        const yearLabels = [];
        for (let i = 0; i < financialHistory.length; i++) {
          if (financialHistory[i].month % 12 === 0) {
            yearLabels.push({ i, year: financialHistory[i].month / 12 });
          }
        }

        return (
          <div className="bg-slate-900/50 p-4 rounded-lg mb-4">
            <h4 className="font-bold mb-3 text-blue-400">{t('Monthly Revenue vs Expenses', 'Месячный график: выручка vs расходы')}</h4>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: '300px' }}>
              {gridLines.map((v, i) => (
                <g key={i}>
                  <line x1={pad.left} y1={y(v)} x2={width - pad.right} y2={y(v)}
                    stroke="#334155" strokeWidth="1" strokeDasharray="4,4" />
                  <text x={pad.left - 5} y={y(v) + 4} textAnchor="end"
                    fill="#64748b" fontSize="10">${(v / 1e6).toFixed(1)}M</text>
                </g>
              ))}
              {yearLabels.map(({ i, year }) => (
                <g key={year}>
                  <line x1={x(i)} y1={pad.top} x2={x(i)} y2={pad.top + chartH}
                    stroke="#334155" strokeWidth="1" strokeDasharray="2,4" />
                  <text x={x(i)} y={height - 5} textAnchor="middle"
                    fill="#64748b" fontSize="10">Y{year}</text>
                </g>
              ))}
              <polyline points={revPoints} fill="none" stroke="#10b981" strokeWidth="2" />
              <polyline points={expPoints} fill="none" stroke="#ef4444" strokeWidth="2" />
            </svg>
            <div className="flex justify-center gap-6 mt-2 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-0.5 bg-emerald-500"></div>
                <span className="text-slate-400">{t('Gross Revenue', 'Валовая выручка')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-0.5 bg-red-500"></div>
                <span className="text-slate-400">{t('Total Expenses (OPEX + Royalties + Tax)', 'Общие расходы (OPEX + Роялти + Налог)')}</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Individual Well Management */}
      {projectData.detailedWellMode && individualWells && individualWells.length > 0 && (
        <div className="bg-slate-900/50 p-4 rounded-lg mb-4">
          <h4 className="font-bold mb-3 text-amber-400">
            {t('Well Management', 'Управление скважинами')} ({individualWells.filter(w => w.status === 'producing').length} {t('producing', 'добывающие')} / {individualWells.filter(w => !['abandoned','failed'].includes(w.status)).length} {t('active', 'активные')} / {individualWells.length} {t('total', 'всего')})
          </h4>

          {/* Pending Events */}
          {pendingWellEvents && pendingWellEvents.length > 0 && (
            <div className="bg-red-900/30 border border-red-600 rounded-lg p-3 mb-3">
              <div className="font-bold text-red-400 text-sm mb-2">{t('Active Events', 'Активные события')} ({pendingWellEvents.length})</div>
              {pendingWellEvents.map(event => (
                <div key={event.id} className="flex items-center justify-between text-xs bg-slate-800/50 rounded p-2 mt-1">
                  <div>
                    <span className="text-red-300 font-bold">{event.name}</span>
                    <span className="text-slate-400 ml-2">{event.wellName || event.wellId}</span>
                    <span className="text-slate-500 ml-2">— {event.description}</span>
                  </div>
                  <div className="flex gap-2 ml-2 shrink-0">
                    {event.repairCost && (
                      <button
                        onClick={() => repairWell(event.wellId, event.id)}
                        disabled={!actionsAllowed || authProps('repairWell').disabled || noRigSlots}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 rounded text-white text-xs"
                        title={noRigSlots ? t('No rig slots', 'Нет бригад') : ''}
                      >
                        {t('Repair', 'Ремонт')} (${(event.repairCost/1e6).toFixed(1)}M)
                      </button>
                    )}
                    {event.effect === 'choice' && (
                      <button
                        onClick={() => abandonWell(event.wellId)}
                        disabled={!actionsAllowed || authProps('abandonWell').disabled || noRigSlots}
                        className="px-2 py-1 bg-red-600 hover:bg-red-700 disabled:bg-slate-600 rounded text-white text-xs"
                        title={noRigSlots ? t('No rig slots', 'Нет бригад') : ''}
                      >
                        {t('Abandon', 'Ликвидировать')}
                      </button>
                    )}
                    {event.effect === 'production_loss' && event.requiresWorkover && (
                      <button
                        onClick={() => workoverWell(event.wellId)}
                        disabled={!actionsAllowed || authProps('workoverWell').disabled || noRigSlots}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 rounded text-white text-xs"
                        title={noRigSlots ? t('No rig slots', 'Нет бригад') : ''}
                      >
                        {t('Workover', 'Капремонт')}
                      </button>
                    )}
                    {(event.effect === 'water_cut_jump' || event.effect === 'production_loss') && (
                      <button
                        onClick={() => dismissWellEvent(event.id)}
                        disabled={!actionsAllowed}
                        className="px-2 py-1 bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700 rounded text-white text-xs"
                      >
                        {t('Dismiss', 'Пропустить')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Well Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {individualWells.map(well => {
              const isActive = well.status === 'producing';
              const isShutIn = well.status === 'shut_in';
              const isDeferred = well.status === 'deferred';
              const isDown = ['workover', 'stimulation', 'repair'].includes(well.status);
              const isDead = ['failed', 'abandoned'].includes(well.status);

              const borderColor = well.substandard ? 'border-orange-600' :
                isActive ? 'border-emerald-600' :
                isDeferred ? 'border-purple-600' :
                isShutIn ? 'border-yellow-600' :
                isDown ? 'border-blue-600' : 'border-red-600';
              const bgColor = well.substandard ? 'bg-orange-900/20' :
                isActive ? 'bg-emerald-900/20' :
                isDeferred ? 'bg-purple-900/20' :
                isShutIn ? 'bg-yellow-900/20' :
                isDown ? 'bg-blue-900/20' : 'bg-red-900/20';

              return (
                <div key={well.id} className={`rounded-lg p-3 border ${borderColor} ${bgColor} ${isDead ? 'opacity-50' : ''}`}>
                  <div className="flex justify-between items-start mb-1">
                    <div className="font-bold text-sm">{well.name}</div>
                    <div className="flex gap-1 items-center">
                      {well.substandard && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-700 text-orange-200">
                          {t('substandard', 'проблемная')}
                        </span>
                      )}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        isActive ? 'bg-emerald-700 text-emerald-200' :
                        isDeferred ? 'bg-purple-700 text-purple-200' :
                        isShutIn ? 'bg-yellow-700 text-yellow-200' :
                        isDown ? 'bg-blue-700 text-blue-200' :
                        'bg-red-700 text-red-200'
                      }`}>
                        {well.status === 'deferred' ? t('deferred', 'отложена') : well.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Substandard reason */}
                  {well.substandard && (
                    <div className="text-[10px] text-orange-400 mb-1">
                      {t(well.substandardReason, well.substandardReasonRu)}
                      {well.expectedIP && (
                        <span className="text-slate-500 ml-1">
                          ({t('expected', 'ожидалось')} {well.expectedIP.toLocaleString()} {t('bpd', 'б/д')})
                        </span>
                      )}
                    </div>
                  )}

                  {/* Production */}
                  <div className={`text-lg font-bold ${well.substandard ? 'text-orange-400' : 'text-emerald-400'}`}>
                    {(well.dailyProduction || 0).toLocaleString()} <span className="text-xs font-normal text-slate-400">{t('bpd', 'б/д')}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    IP: {well.ip.toLocaleString()} | {t('Cum', 'Нак')}: {(well.cumulativeProduction / 1e6).toFixed(2)}M {t('bbl', 'бар')}
                  </div>

                  {/* Health + Water Cut bars */}
                  <div className="grid grid-cols-2 gap-1.5 mt-2 text-[10px]">
                    <div>
                      <div className="flex justify-between text-slate-500">
                        <span>{t('Health', 'Состояние')}</span>
                        <span>{well.health.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-700 rounded-full h-1.5">
                        <div className="h-full rounded-full transition-all" style={{
                          width: `${well.health}%`,
                          background: well.health > 60 ? '#10b981' : well.health > 30 ? '#f59e0b' : '#ef4444'
                        }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-slate-500">
                        <span>{t('Water', 'Вода')}</span>
                        <span>{(well.waterCut * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-700 rounded-full h-1.5">
                        <div className="h-full rounded-full bg-blue-500 transition-all"
                          style={{ width: `${Math.min(well.waterCut * 100, 100)}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Stimulation indicator */}
                  {well.stimulationDaysRemaining > 0 && (
                    <div className="text-[10px] text-purple-400 mt-1">
                      {t('Stim:', 'Стим:')} +{(well.stimulationBoost*100).toFixed(0)}% ({well.stimulationDaysRemaining}{t('d left', 'д ост.')})
                    </div>
                  )}

                  {/* Downtime */}
                  {well.actionDowntimeRemaining > 0 && (
                    <div className="text-[10px] text-blue-400 mt-1">
                      {well.actionDowntimeRemaining} {t('days remaining', 'дней осталось')}
                    </div>
                  )}

                  {/* Diminishing returns info */}
                  {(well.workoverCount > 0 || (well.stimulationCount || 0) > 0) && (
                    <div className="text-[10px] text-slate-500 mt-1">
                      {well.workoverCount > 0 && <span>{t('WO:', 'КР:')} ×{well.workoverCount} </span>}
                      {(well.stimulationCount || 0) > 0 && <span>{t('Stim:', 'Стим:')} ×{well.stimulationCount} </span>}
                    </div>
                  )}

                  {/* Long shut-in warning */}
                  {isShutIn && well.shutInDay != null && (production.days - well.shutInDay) > 180 && (
                    <div className="text-[10px] text-red-400 mt-1">
                      {t('Shut-in >180d — workover required', 'Простой >180д — нужен капремонт')}
                    </div>
                  )}

                  {/* Action buttons */}
                  {!isDead && actionsAllowed && production.days < PRODUCTION_LIMIT_DAYS && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {isActive && (
                        <button onClick={() => shutInWell(well.id)}
                          disabled={authProps('shutInWell').disabled}
                          className="px-1.5 py-0.5 bg-yellow-700 hover:bg-yellow-600 disabled:bg-slate-700 rounded text-[10px] text-yellow-200">
                          {t('Shut-in', 'Остановка')}
                        </button>
                      )}
                      {isShutIn && (
                        <button onClick={() => restartWell(well.id)}
                          disabled={authProps('restartWell').disabled}
                          className="px-1.5 py-0.5 bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-700 rounded text-[10px] text-emerald-200">
                          {t('Restart', 'Запуск')}
                        </button>
                      )}
                      {(isActive || isShutIn) && (
                        <>
                          <button onClick={() => workoverWell(well.id)}
                            disabled={authProps('workoverWell').disabled || well.health < WELL_CONFIG.actions.workover.minHealth || noRigSlots}
                            className="px-1.5 py-0.5 bg-blue-700 hover:bg-blue-600 disabled:bg-slate-700 rounded text-[10px] text-blue-200"
                            title={noRigSlots ? t('No rig slots', 'Нет бригад') : well.health < WELL_CONFIG.actions.workover.minHealth ? t('Health too low', 'Состояние слишком низкое') : ''}>
                            {t('Workover', 'Капремонт')}{well.workoverCount > 0 ? ` #${well.workoverCount + 1}` : ''}
                          </button>
                          <button onClick={() => stimulateWell(well.id)}
                            disabled={authProps('stimulateWell').disabled || well.waterCut > WELL_CONFIG.actions.stimulation.maxWaterCut || noRigSlots}
                            className="px-1.5 py-0.5 bg-purple-700 hover:bg-purple-600 disabled:bg-slate-700 rounded text-[10px] text-purple-200"
                            title={noRigSlots ? t('No rig slots', 'Нет бригад') : well.waterCut > WELL_CONFIG.actions.stimulation.maxWaterCut ? t('Water cut too high', 'Обводнённость слишком высокая') : ''}>
                            {t('Stimulate', 'Стимуляция')}{(well.stimulationCount || 0) > 0 ? ` #${(well.stimulationCount || 0) + 1}` : ''}
                          </button>
                          <button onClick={() => abandonWell(well.id)}
                            disabled={authProps('abandonWell').disabled || noRigSlots}
                            className="px-1.5 py-0.5 bg-red-700 hover:bg-red-600 disabled:bg-slate-700 rounded text-[10px] text-red-200"
                            title={noRigSlots ? t('No rig slots', 'Нет бригад') : ''}>
                            P&A
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Continue button (turn-based mode) */}
      {isReviewPause && production.days < PRODUCTION_LIMIT_DAYS && (
        <div className="mb-4 text-center">
          <button
            onClick={continueProduction}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-lg text-sm transition-all"
          >
            {t(`Continue to Period ${reviewPeriod + 1}`, `Продолжить к периоду ${reviewPeriod + 1}`)}
          </button>
          <div className="text-xs text-slate-500 mt-1">
            {t(`Next ${reviewMonths} months will simulate automatically`, `Следующие ${reviewMonths} месяцев пройдут автоматически`)}
          </div>
        </div>
      )}

      {/* Project Summary */}
      <div className="bg-slate-900/50 p-4 rounded-lg">
        <h4 className="font-bold mb-3">{t('Project Summary', 'Итоги проекта')}</h4>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">{t('CAPEX (Investment)', 'CAPEX (Инвестиции)')}</span>
            <span className="text-orange-400">${(totalSpent/1e6).toFixed(1)}M</span>
          </div>
          {hasLoan && (
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 pl-3">{t('incl. Loan Interest', 'в т.ч. проценты по кредиту')}</span>
              <span className="text-slate-500">${(projectData.loanInterest/1e6).toFixed(1)}M</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-400">{t('OPEX (Cumulative)', 'OPEX (накопительный)')}</span>
            <span className="text-red-400">${(cumulativeOPEX/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Royalties', 'Роялти')}</span>
            <span className="text-yellow-400">${(cumulativeRoyalties/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Income Tax', 'Налог на прибыль')}</span>
            <span className="text-orange-400">${(cumulativeTax/1e6).toFixed(1)}M</span>
          </div>
          <div className="border-t border-slate-700 my-1"></div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Total Costs', 'Общие расходы')}</span>
            <span className="text-red-400">${(totalAllCosts/1e6).toFixed(1)}M</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('Gross Revenue', 'Валовая выручка')}</span>
            <span className="text-emerald-400">${(grossRevenue/1e6).toFixed(1)}M</span>
          </div>
          <div className="border-t border-slate-700 my-1"></div>
          <div className="flex justify-between font-bold text-base">
            <span className="text-slate-200">{t('Net Profit', 'Чистая прибыль')}</span>
            <span className={netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              ${(netProfit/1e6).toFixed(1)}M
            </span>
          </div>
          <div className="flex justify-between font-bold">
            <span className="text-slate-300">ROI</span>
            <span className={netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {totalAllCosts > 0 ? ((netProfit / totalAllCosts) * 100).toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>
      </div>

      {production.days >= PRODUCTION_LIMIT_DAYS && (
        <div className="mt-4 bg-emerald-900/30 border border-emerald-600 rounded-lg p-4">
          <div className="text-center">
            <div className="text-lg font-bold text-emerald-400 mb-2">{t('10-Year Production Cycle Complete', '10-летний цикл добычи завершён')}</div>
            <p className="text-sm text-slate-300 mb-3">
              {t('The field has reached the end of its planned production period. Final project economics are shown above.',
                 'Месторождение достигло конца планового периода добычи. Итоговая экономика проекта показана выше.')}
            </p>
            <div className={`text-2xl font-bold ${netProfit > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {netProfit > 0 ? t('Project Profitable', 'Проект прибыльный') : t('Project Unprofitable', 'Проект убыточный')}
            </div>
            <div className="flex gap-3 mt-4 justify-center">
              <button
                onClick={() => setShowReport(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-lg transition-all"
              >
                {t('View Full Project Report', 'Полный отчёт по проекту')}
              </button>
              <button
                onClick={() => window.location.reload()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-all"
              >
                {t('Start New Project', 'Начать новый проект')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionPhase;

import React from 'react';
import { AlertTriangle, DollarSign, Users } from 'lucide-react';

import { APPRAISAL_STRATEGIES, WELL_TEST_TYPES } from '../../constants/economics';

import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const H1Y2Appraisal = () => {
  const {
    projectData,
    budget,
    appraisalStrategy,
    wellTestType,
    loanAssessment,
  } = useGame();

  const { hasRole, getRoleBonus } = useRoleHelpers();

  const {
    applyGeoCost,
    drillAppraisalWells,
    secureAppraisalLoan,
    appraisalPartner,
    dispatchSetAppraisalStrategy,
    dispatchSetWellTestType,
    dispatchSetLoanAssessment,
    dispatchSetShowDecisionGate,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4">{t('H1 Year 2: Appraisal Program', 'Фаза 5: Программа оценки')}</h3>

      {/* Discovery Summary */}
      <div className="bg-emerald-900/30 border border-emerald-600 rounded-lg p-4 mb-4">
        <h4 className="font-bold mb-2">{t('Discovery Summary', 'Результаты открытия')}</h4>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-slate-400">{t('Reserve Estimate:', 'Оценка запасов:')}</span>
            <div className="font-bold text-lg">{(projectData.reserveEstimate/1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
          </div>
          <div>
            <span className="text-slate-400">{t('Oil Quality:', 'Качество нефти:')}</span>
            <div className="font-bold text-lg">{projectData.oilQuality === 'light' ? t('Light', 'Лёгкая') : projectData.oilQuality === 'medium' ? t('Medium', 'Средняя') : t('Heavy', 'Тяжёлая')}</div>
          </div>
          <div>
            <span className="text-slate-400">{t('Probability of Success:', 'Вероятность успеха:')}</span>
            <div className="font-bold text-lg text-emerald-400">{((projectData.probabilityOfSuccess || 0) * 100).toFixed(0)}%</div>
          </div>
        </div>
      </div>

      {/* Pre-appraisal Uncertainty Range */}
      {!projectData.appraisalComplete && (
        <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-4">
          <h4 className="font-bold mb-2 text-blue-400">{t('Pre-Appraisal Uncertainty', 'Неопределённость до оценки')}</h4>
          <p className="text-xs text-slate-400 mb-3">{t('Current reserve estimate has high uncertainty. Appraisal will narrow this range.', 'Текущая оценка запасов имеет высокую неопределённость. Программа оценки сузит этот диапазон.')}</p>
          <div className="relative h-8 bg-slate-700 rounded-full overflow-hidden mb-2">
            <div className="absolute left-[15%] right-[15%] h-full bg-yellow-600/40 rounded-full"></div>
            <div className="absolute left-[30%] right-[30%] h-full bg-yellow-500/50 rounded-full"></div>
            <div className="absolute left-[48%] w-[4%] h-full bg-emerald-400 rounded-full"></div>
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>P10: {(projectData.reserveEstimate * 0.5 / 1e6).toFixed(0)}M</span>
            <span className="text-emerald-400 font-bold">P50: {(projectData.reserveEstimate / 1e6).toFixed(0)}M</span>
            <span>P90: {(projectData.reserveEstimate * 1.8 / 1e6).toFixed(0)}M</span>
          </div>
        </div>
      )}

      {/* Appraisal Strategy Selection */}
      {!projectData.appraisalComplete && (
        <div className="mb-4">
          <h4 className="font-bold text-blue-400 mb-1">{t('1. Select Appraisal Strategy', '1. Выберите стратегию оценки')}</h4>
          <p className="text-xs text-slate-400 mb-3">{t('More comprehensive appraisal reduces uncertainty but costs more.', 'Более комплексная оценка снижает неопределённость, но стоит дороже.')}</p>
          <div className="grid grid-cols-3 gap-3">
            {Object.entries(APPRAISAL_STRATEGIES).map(([sId, strat]) => {
              const isSelected = appraisalStrategy === sId;
              const totalCost = applyGeoCost(strat.baseCost, "appraisalWell");
              return (
                <button key={sId} onClick={() => dispatchSetAppraisalStrategy(sId)}
                  title={authProps('setAppraisalStrategy').title}
                  disabled={authProps('setAppraisalStrategy').disabled}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${isSelected ? "border-emerald-400 bg-emerald-900/30" : "border-slate-600 bg-slate-700/50 hover:border-blue-500"}`}>
                  <div className="flex justify-between items-start mb-1">
                    <div className="font-bold text-sm">{ts(strat, 'name')}</div>
                    <span className={`text-xs px-2 py-0.5 rounded ${strat.badgeColor}`}>{ts(strat, 'badge')}</span>
                  </div>
                  <div className="text-xs text-slate-400 mb-2">{ts(strat, 'description')}</div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">{t('Wells:', 'Скважины:')}</span><span>{strat.wells}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">{t('Base cost:', 'Базовая стоимость:')}</span><span className="font-bold">${(totalCost/1e6).toFixed(1)}M</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">{t('Uncertainty:', 'Неопределённость:')}</span><span>+/- {Math.round(strat.uncertaintyRange * 100)}%</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">{t('Risk reduction:', 'Снижение риска:')}</span><span className={`${strat.riskReduction === "High" ? "text-emerald-400" : strat.riskReduction === "Medium" ? "text-yellow-400" : "text-red-400"}`}>{strat.riskReduction}</span></div>
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    {strat.activities.map((a, i) => <span key={i} className="inline-block bg-slate-600/50 rounded px-1.5 py-0.5 mr-1 mb-1">{a}</span>)}
                  </div>
                  {isSelected && <div className="text-xs text-emerald-400 mt-1 font-bold">{t('Selected', 'Выбрано')}</div>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Well Test Type Selection */}
      {!projectData.appraisalComplete && appraisalStrategy && APPRAISAL_STRATEGIES[appraisalStrategy]?.includesWellTest && (
        <div className="mb-4">
          <h4 className="font-bold text-blue-400 mb-1">{t('2. Select Well Test Type', '2. Выберите тип испытания')}</h4>
          <p className="text-xs text-slate-400 mb-3">{t('Well testing measures how the reservoir flows. Extended tests give more data but cost more.', 'Испытание скважины измеряет характеристики притока. Расширенные испытания дают больше данных, но стоят дороже.')}</p>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(WELL_TEST_TYPES).map(([tId, test]) => {
              const isSelected = wellTestType === tId;
              return (
                <button key={tId} onClick={() => dispatchSetWellTestType(tId)}
                  title={authProps('setWellTestType').title}
                  disabled={authProps('setWellTestType').disabled}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${isSelected ? "border-emerald-400 bg-emerald-900/30" : "border-slate-600 bg-slate-700/50 hover:border-blue-500"}`}>
                  <div className="font-bold text-sm mb-1">{ts(test, 'name')}</div>
                  <div className="text-xs text-slate-400 mb-2">{ts(test, 'description')}</div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">{t('Cost:', 'Стоимость:')}</span><span>${(test.cost/1e6).toFixed(1)}M</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">{t('Duration:', 'Длительность:')}</span><span>{test.duration}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">{t('Accuracy bonus:', 'Бонус точности:')}</span><span className="text-emerald-400">+{Math.round(test.accuracyBonus * 100)}%</span></div>
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    {test.dataProducts.map((d, i) => <span key={i} className="inline-block bg-slate-600/50 rounded px-1.5 py-0.5 mr-1 mb-1">{d}</span>)}
                  </div>
                  {isSelected && <div className="text-xs text-emerald-400 mt-1 font-bold">{t('Selected', 'Выбрано')}</div>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Risk Summary */}
      {!projectData.appraisalComplete && appraisalStrategy && (
        <div className="bg-orange-900/20 border border-orange-600/50 rounded-lg p-4 mb-4">
          <h4 className="font-bold text-orange-400 mb-2">{t('Key Appraisal Risks', 'Ключевые риски оценки')}</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { name: t("Reservoir connectivity", "Связность коллектора"), minimal: "High", standard: "Medium", comprehensive: "Low" },
              { name: t("Fluid contact uncertainty", "Неопределённость контакта флюидов"), minimal: "High", standard: "Medium", comprehensive: "Low" },
              { name: t("Permeability variation", "Вариации проницаемости"), minimal: "High", standard: "Low-Med", comprehensive: "Low" },
              { name: t("Reserve volume uncertainty", "Неопределённость объёма запасов"), minimal: "High", standard: "Medium", comprehensive: "Low" },
            ].map((risk, i) => {
              const level = risk[appraisalStrategy];
              const color = level === "Low" ? "text-emerald-400" : level === "Medium" || level === "Low-Med" ? "text-yellow-400" : "text-red-400";
              return (
                <div key={i} className="flex justify-between bg-slate-800/50 rounded p-2">
                  <span className="text-slate-400">{risk.name}</span>
                  <span className={color}>{level}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Budget Impact */}
      {!projectData.appraisalComplete && appraisalStrategy && (
        <div className="bg-slate-800/80 rounded-xl p-4 border border-amber-600/50 mb-4">
          <h4 className="font-bold text-amber-400 mb-2">{t('Budget Impact', 'Влияние на бюджет')}</h4>
          {(() => {
            const strat = APPRAISAL_STRATEGIES[appraisalStrategy];
            let totalCost = applyGeoCost(strat.baseCost, "appraisalWell");
            if (strat.includesWellTest && wellTestType) totalCost += WELL_TEST_TYPES[wellTestType]?.cost || 0;
            if (hasRole("engineer")) totalCost *= (1 - getRoleBonus("drillingCostReduction"));
            const remaining = budget - totalCost;
            return (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">{t('Current budget:', 'Текущий бюджет:')}</span><span className="font-bold">${(budget/1e6).toFixed(1)}M</span></div>
                <div className="flex justify-between"><span className="text-slate-400">{t('Appraisal program:', 'Программа оценки:')}</span><span className="text-red-400">-${(totalCost/1e6).toFixed(1)}M</span></div>
                <div className="border-t border-slate-600 my-1"></div>
                <div className="flex justify-between font-bold"><span>{t('Remaining:', 'Остаток:')}</span><span className={`${remaining > 0 ? "text-emerald-400" : "text-red-400"}`}>${(remaining/1e6).toFixed(1)}M</span></div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Financing Required — shows when budget < appraisal cost */}
      {!projectData.appraisalComplete && appraisalStrategy && (() => {
        const strat = APPRAISAL_STRATEGIES[appraisalStrategy];
        let totalCost = applyGeoCost(strat.baseCost, 'appraisalWell');
        if (strat.includesWellTest && wellTestType) totalCost += WELL_TEST_TYPES[wellTestType]?.cost || 0;
        if (hasRole('engineer')) totalCost *= (1 - getRoleBonus('drillingCostReduction'));

        if (budget >= totalCost) return null;

        const shortfall = totalCost - budget;

        // Loan parameters
        const loanAmount = Math.ceil(shortfall * 1.3);
        const baseRate = 0.15;
        const financeDiscount = hasRole('finance') ? getRoleBonus('betterFinancing') : 0;
        const effectiveRate = baseRate - financeDiscount;
        const totalRepayment = Math.floor(loanAmount * (1 + effectiveRate));
        const interestCost = totalRepayment - loanAmount;
        const assessmentComplete = Object.values(loanAssessment).filter(v => v !== null).length >= 2;

        // Partner parameters
        const partnerContribution = Math.ceil(totalCost * 0.6);

        return (
          <div className="bg-orange-900/30 border border-orange-600 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="text-orange-400" size={20} />
              <span className="font-bold text-orange-400">{t('Insufficient Budget — Financing Required', 'Недостаточно средств — требуется финансирование')}</span>
            </div>
            <p className="text-sm text-slate-300 mb-4">
              {t(`Appraisal program costs $${(totalCost/1e6).toFixed(1)}M but your budget is only $${(budget/1e6).toFixed(1)}M. Choose a financing option to proceed.`,
                 `Программа оценки стоит $${(totalCost/1e6).toFixed(1)}M, но ваш бюджет только $${(budget/1e6).toFixed(1)}M. Выберите вариант финансирования.`)}
            </p>

            <div className="grid grid-cols-2 gap-4">
              {/* Column 1: Exploration Finance Loan */}
              <div className="bg-slate-900/50 border border-orange-600/50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="text-orange-400" size={18} />
                  <h5 className="font-bold text-orange-400">{t('Exploration Finance Loan', 'Кредит на разведку')}</h5>
                </div>
                <p className="text-xs text-slate-400 mb-3">{t('Higher interest rate (15%) — no confirmed reserves as collateral yet.', 'Повышенная ставка (15%) — подтверждённых запасов в качестве залога пока нет.')}</p>

                <div className="text-xs text-slate-400 space-y-1 mb-4">
                  <div className="flex justify-between">
                    <span>{t('Appraisal cost:', 'Стоимость оценки:')}</span>
                    <span className="text-red-400 font-semibold">${(totalCost/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Current budget:', 'Текущий бюджет:')}</span>
                    <span className="text-emerald-400 font-semibold">${(budget/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Shortfall:', 'Дефицит:')}</span>
                    <span className="text-orange-400 font-semibold">${(shortfall/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="border-t border-slate-700 my-2"></div>
                  <div className="flex justify-between">
                    <span>{t('Loan amount (+30% buffer):', 'Сумма кредита (+30% буфер):')}</span>
                    <span className="text-yellow-400 font-semibold">${(loanAmount/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Interest rate:', 'Процентная ставка:')}</span>
                    <span className={financeDiscount > 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                      {(effectiveRate * 100).toFixed(1)}%{financeDiscount > 0 && t(' (Finance Mgr)', ' (Фин. директор)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Interest cost:', 'Стоимость процентов:')}</span>
                    <span className="text-red-400 font-semibold">${(interestCost/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm">
                    <span className="text-slate-300">{t('Total repayment:', 'Полное погашение:')}</span>
                    <span className="text-orange-400">${(totalRepayment/1e6).toFixed(1)}M</span>
                  </div>
                </div>

                {/* Team Assessment */}
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700 mb-3">
                  <h6 className="font-bold text-xs text-purple-400 mb-2">{t('Team Assessment (answer 2 of 3)', 'Оценка команды (ответьте на 2 из 3)')}</h6>
                  <div className="mb-3">
                    <div className="text-xs text-slate-400 mb-1">{t('1. Risk of taking on exploration debt?', '1. Риск принятия долга на этапе разведки?')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'accept', label: t('Acceptable', 'Приемлемый') },
                        { id: 'cautious', label: t('Cautious', 'Осторожный') },
                        { id: 'reject', label: t('High risk', 'Высокий риск') }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('riskAcceptance', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-1.5 rounded border text-xs transition-all ${
                            loanAssessment.riskAcceptance === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-3">
                    <div className="text-xs text-slate-400 mb-1">{t('2. How will you repay?', '2. Как вы планируете погашать?')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'production', label: t('Oil revenue', 'Доход от нефти') },
                        { id: 'partner', label: t('Partner', 'Партнёр') },
                        { id: 'phased', label: t('Phased', 'Поэтапно') }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('repaymentSource', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-1.5 rounded border text-xs transition-all ${
                            loanAssessment.repaymentSource === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">{t('3. Debt tolerance?', '3. Допустимый уровень долга?')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'low', label: '< 30%' },
                        { id: 'medium', label: '30-60%' },
                        { id: 'high', label: '> 60%' }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('debtTolerance', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-1.5 rounded border text-xs transition-all ${
                            loanAssessment.debtTolerance === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {hasRole('finance') && (
                  <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-lg p-2 mb-3">
                    <div className="text-xs font-bold text-emerald-400 mb-1">{t('Finance Manager Insight:', 'Мнение финансового директора:')}</div>
                    <div className="text-xs text-slate-300">
                      {t(`Negotiated rate of ${(effectiveRate * 100).toFixed(1)}% saves $${((financeDiscount * loanAmount)/1e6).toFixed(1)}M. Exploration loans are riskier — repayment depends on appraisal success.`,
                         `Договорная ставка ${(effectiveRate * 100).toFixed(1)}% экономит $${((financeDiscount * loanAmount)/1e6).toFixed(1)}M. Кредиты на разведку рискованнее — погашение зависит от успеха оценки.`)}
                    </div>
                  </div>
                )}

                <RoleSection roles="finance">
                  <button
                    onClick={secureAppraisalLoan}
                    disabled={!assessmentComplete || authProps('secureAppraisalLoan').disabled}
                    title={authProps('secureAppraisalLoan').title}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <DollarSign size={16} />
                    {assessmentComplete ? t('Secure Exploration Loan', 'Получить кредит на разведку') : t('Complete assessment (2 of 3)', 'Завершите оценку (2 из 3)')}
                  </button>
                </RoleSection>
              </div>

              {/* Column 2: Appraisal Partner */}
              <div className="bg-slate-900/50 border border-purple-600/50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="text-purple-400" size={18} />
                  <h5 className="font-bold text-purple-400">{t('Appraisal Partner (Farm-in)', 'Партнёр по оценке (Farm-in)')}</h5>
                </div>
                <p className="text-xs text-slate-400 mb-3">{t('Partner brings capital and technical expertise in exchange for a share of reserves.', 'Партнёр привносит капитал и техническую экспертизу в обмен на долю запасов.')}</p>

                <div className="text-xs text-slate-400 space-y-1 mb-4">
                  <div className="flex justify-between">
                    <span>{t('Partner pays:', 'Партнёр платит:')}</span>
                    <span className="text-emerald-400 font-semibold">{t(`60% of cost ($${(partnerContribution/1e6).toFixed(1)}M)`, `60% стоимости ($${(partnerContribution/1e6).toFixed(1)}M)`)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('You pay:', 'Вы платите:')}</span>
                    <span className="text-yellow-400 font-semibold">40% (${((totalCost - partnerContribution)/1e6).toFixed(1)}M)</span>
                  </div>
                  <div className="border-t border-slate-700 my-2"></div>
                  <div className="flex justify-between">
                    <span>{t('Partner reserve share:', 'Доля партнёра в запасах:')}</span>
                    <span className="text-red-400 font-semibold">{t('25% of reserves', '25% запасов')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Current reserves:', 'Текущие запасы:')}</span>
                    <span className="font-semibold">{(projectData.reserveEstimate/1e6).toFixed(1)}M {t('bbl', 'бар')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('After partner:', 'После партнёра:')}</span>
                    <span className="text-yellow-400 font-semibold">{(projectData.reserveEstimate * 0.75/1e6).toFixed(1)}M {t('bbl', 'бар')}</span>
                  </div>
                  <div className="border-t border-slate-700 my-2"></div>
                  <div className="flex justify-between">
                    <span>{t('Probability bonus:', 'Бонус вероятности:')}</span>
                    <span className="text-emerald-400 font-semibold">{t('+5% (partner expertise)', '+5% (экспертиза партнёра)')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('No debt:', 'Без долга:')}</span>
                    <span className="text-emerald-400 font-semibold">{t('No interest payments', 'Без процентных платежей')}</span>
                  </div>
                </div>

                <div className="bg-purple-900/20 border border-purple-600/30 rounded-lg p-3 mb-3">
                  <div className="text-xs font-bold text-purple-400 mb-1">{t('Trade-off Summary', 'Итог компромисса')}</div>
                  <div className="text-xs text-slate-300">
                    {t('No debt obligations, but you permanently lose 25% of reserves. Partner\'s expertise increases probability of success by 5%.',
                       'Без долговых обязательств, но вы безвозвратно теряете 25% запасов. Экспертиза партнёра увеличивает вероятность успеха на 5%.')}
                  </div>
                </div>

                <button
                  onClick={appraisalPartner}
                  title={authProps('appraisalPartner').title}
                  disabled={authProps('appraisalPartner').disabled}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Users size={16} />
                  {t('Invite Appraisal Partner', 'Пригласить партнёра по оценке')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Execute Appraisal Button */}
      {!projectData.appraisalComplete && appraisalStrategy && (
        <RoleSection roles="engineer" className="mb-4">
          <button
            onClick={() => drillAppraisalWells()}
            disabled={(APPRAISAL_STRATEGIES[appraisalStrategy]?.includesWellTest && !wellTestType) || authProps('drillAppraisalWells').disabled}
            title={authProps('drillAppraisalWells').title}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-all"
          >
            {t('Execute Appraisal Program:', 'Выполнить программу оценки:')} {ts(APPRAISAL_STRATEGIES[appraisalStrategy] || {}, 'name')}
          </button>
        </RoleSection>
      )}

      {/* Post-appraisal Results */}
      {projectData.appraisalComplete && (
        <div className="bg-emerald-900/20 border border-emerald-600 rounded-lg p-4 mb-4">
          <h4 className="font-bold text-emerald-400 mb-2">{t('Appraisal Results — Refined Reserve Estimate', 'Результаты оценки — уточнённая оценка запасов')}</h4>
          <div className="relative h-8 bg-slate-700 rounded-full overflow-hidden mb-2">
            {(() => {
              const p10 = projectData.appraisalP10 || projectData.reserveEstimate * 0.7;
              const p50 = projectData.appraisalP50 || projectData.reserveEstimate;
              const p90 = projectData.appraisalP90 || projectData.reserveEstimate * 1.3;
              const max = p90 * 1.3;
              const p10pct = (p10 / max) * 100;
              const p90pct = (p90 / max) * 100;
              const p50pct = (p50 / max) * 100;
              return (
                <>
                  <div style={{left: p10pct + "%", width: (p90pct - p10pct) + "%"}} className="absolute h-full bg-emerald-600/40 rounded-full"></div>
                  <div style={{left: (p50pct - 1) + "%", width: "2%"}} className="absolute h-full bg-emerald-400 rounded-full"></div>
                </>
              );
            })()}
          </div>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="text-center">
              <div className="text-slate-400 text-xs">{t('P10 (low)', 'P10 (мин.)')}</div>
              <div className="font-bold text-yellow-400">{((projectData.appraisalP10 || projectData.reserveEstimate * 0.7)/1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
            </div>
            <div className="text-center">
              <div className="text-slate-400 text-xs">{t('P50 (most likely)', 'P50 (наиб. вероятн.)')}</div>
              <div className="font-bold text-emerald-400 text-lg">{((projectData.appraisalP50 || projectData.reserveEstimate)/1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
            </div>
            <div className="text-center">
              <div className="text-slate-400 text-xs">{t('P90 (high)', 'P90 (макс.)')}</div>
              <div className="font-bold text-blue-400">{((projectData.appraisalP90 || projectData.reserveEstimate * 1.3)/1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-2 text-center">
            {t('Strategy:', 'Стратегия:')} {ts(APPRAISAL_STRATEGIES[projectData.appraisalStrategy] || {}, 'name') || "N/A"}
            {projectData.wellTestType && (" | " + t('Well Test:', 'Испытание:') + " " + (ts(WELL_TEST_TYPES[projectData.wellTestType] || {}, 'name') || ""))}
          </div>
        </div>
      )}

      {/* Technical Appraisal Data Panel */}
      {projectData.appraisalComplete && projectData.appraisalTechData && (() => {
        const td = projectData.appraisalTechData;
        const res = td.reservoir;
        const st = td.stoiip;
        const rf = td.recoveryFactor;
        const wt = td.wellTest;
        const pvt = td.pvt;
        return (
          <div className="bg-slate-900/60 border border-slate-600 rounded-lg p-4 mb-4 space-y-4">
            {/* Reservoir Parameters */}
            <div>
              <h4 className="font-bold text-blue-400 mb-2 text-sm">{t('Reservoir Parameters', 'Параметры коллектора')}</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">{res.netPay} {t('m', 'м')}</div>
                  <div className="text-xs text-slate-400">{t('Net Pay', 'Эфф. мощность')}</div>
                  <div className="text-[10px] text-slate-500">h<sub>eff</sub> (NTG {res.ntg})</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">{res.porosity}%</div>
                  <div className="text-xs text-slate-400">{t('Porosity', 'Пористость')}</div>
                  <div className="text-[10px] text-slate-500">φ</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">{res.permeability} {t('mD', 'мД')}</div>
                  <div className="text-xs text-slate-400">{t('Permeability', 'Проницаемость')}</div>
                  <div className="text-[10px] text-slate-500">k</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-white">{res.waterSaturation} / {res.oilSaturation}</div>
                  <div className="text-xs text-slate-400">Sw / So</div>
                  <div className="text-[10px] text-slate-500">{t('Saturation', 'Насыщенность')}</div>
                </div>
              </div>
            </div>

            {/* STOIIP Volumetric */}
            <div>
              <h4 className="font-bold text-amber-400 mb-2 text-sm">{t('STOIIP — Volumetric Calculation', 'STOIIP — Объёмный расчёт')}</h4>
              <div className="bg-slate-800 rounded-lg p-3">
                <div className="font-mono text-xs text-slate-300 mb-2">
                  STOIIP = (A × h × φ × S<sub>o</sub>) / B<sub>o</sub>
                </div>
                <div className="font-mono text-xs text-amber-300 mb-3">
                  = ({st.areaAcres}{t('ac', 'акр')} × {st.netPay}{t('m', 'м')} × {(st.porosity / 100).toFixed(3)} × {st.oilSaturation}) / {st.bo}
                </div>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div className="text-center">
                    <div className="font-bold text-amber-400">{(st.stoiipBbl / 1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
                    <div className="text-xs text-slate-400">{t('STOIIP (in-place)', 'STOIIP (на месте)')}</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-emerald-400">{(rf.rf * 100).toFixed(1)}%</div>
                    <div className="text-xs text-slate-400">{t('Recovery Factor', 'Коэф. извлечения')}</div>
                    <div className="text-[10px] text-slate-500">{t(rf.method, rf.methodRu)}</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-emerald-300">{(rf.recoverableReserves / 1e6).toFixed(1)}M {t('bbl', 'бар')}</div>
                    <div className="text-xs text-slate-400">{t('Recoverable', 'Извлекаемые')}</div>
                    <div className="text-[10px] text-slate-500">
                      {t('vs P50:', 'ср. P50:')} {(rf.reserveEstimateP50 / 1e6).toFixed(1)}M
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* PVT Properties */}
            <div>
              <h4 className="font-bold text-purple-400 mb-2 text-sm">{t('PVT Properties', 'PVT-свойства')}</h4>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.apiGravity}°</div>
                  <div className="text-[10px] text-slate-400">API</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.gor}</div>
                  <div className="text-[10px] text-slate-400">{t('GOR scf/bbl', 'ГФ м³/м³')}</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.viscosity} {t('cP', 'сПз')}</div>
                  <div className="text-[10px] text-slate-400">{t('Viscosity', 'Вязкость')}</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.bo}</div>
                  <div className="text-[10px] text-slate-400">B<sub>o</sub></div>
                </div>
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.bubblePointPressure} {t('MPa', 'МПа')}</div>
                  <div className="text-[10px] text-slate-400">{t('Pb', 'Рнас')}</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <div className="font-bold text-white text-sm">{pvt.oilDensity}</div>
                  <div className="text-[10px] text-slate-400">{t('kg/m³', 'кг/м³')}</div>
                </div>
              </div>
            </div>

            {/* Well Test Results */}
            {wt && (
              <div>
                <h4 className="font-bold text-cyan-400 mb-2 text-sm">{t('Well Test Results', 'Результаты испытания пласта')}</h4>
                <div className={`grid gap-2 ${wt.skinFactor !== undefined ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3'}`}>
                  <div className="bg-slate-800 rounded-lg p-2 text-center">
                    <div className="font-bold text-white text-sm">{wt.ip}</div>
                    <div className="text-[10px] text-slate-400">{t('IP (bpd)', 'Нач. дебит (б/д)')}</div>
                  </div>
                  <div className="bg-slate-800 rounded-lg p-2 text-center">
                    <div className="font-bold text-white text-sm">{wt.reservoirPressureMPa} {t('MPa', 'МПа')}</div>
                    <div className="text-[10px] text-slate-400">{t('Pres', 'Рпл')}</div>
                  </div>
                  <div className="bg-slate-800 rounded-lg p-2 text-center">
                    <div className="font-bold text-white text-sm">{wt.kh}</div>
                    <div className="text-[10px] text-slate-400">{t('kh (mD·m)', 'kh (мД·м)')}</div>
                  </div>
                  {wt.skinFactor !== undefined && (
                    <>
                      <div className="bg-slate-800 rounded-lg p-2 text-center">
                        <div className="font-bold text-white text-sm">{wt.skinFactor}</div>
                        <div className="text-[10px] text-slate-400">{t('Skin', 'Скин')}</div>
                      </div>
                      <div className="bg-slate-800 rounded-lg p-2 text-center">
                        <div className="font-bold text-white text-sm">{wt.radiusOfInvestigation} {t('m', 'м')}</div>
                        <div className="text-[10px] text-slate-400">{t('R inv', 'R исс')}</div>
                      </div>
                      <div className="bg-slate-800 rounded-lg p-2 text-center">
                        <div className="font-bold text-white text-sm">{wt.stabilizedRate}</div>
                        <div className="text-[10px] text-slate-400">{t('Stab. (bpd)', 'Стаб. (б/д)')}</div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Educational Note */}
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
              <div className="text-xs font-bold text-blue-400 mb-1">{t('How to Read', 'Как читать')}</div>
              <div className="text-[11px] text-slate-400 space-y-1">
                <p>{t(
                  'STOIIP (Stock Tank Oil Initially In Place) estimates total oil volume in the reservoir. Recovery Factor determines what fraction can be produced. Compare Recoverable reserves with P50 estimate — they should be in the same range.',
                  'STOIIP (начальные геологические запасы) оценивает общий объём нефти в коллекторе. Коэффициент извлечения определяет, какая доля может быть добыта. Сравните извлекаемые запасы с оценкой P50 — они должны быть в одном диапазоне.'
                )}</p>
                <p>{t(
                  'Higher permeability (k) and lower viscosity → better flow rates. Net Pay × NTG tells you how much of the reservoir actually holds oil.',
                  'Высокая проницаемость (k) и низкая вязкость → лучшие дебиты. Эфф. мощность × NTG показывает, какая часть коллектора реально содержит нефть.'
                )}</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Proceed to Gate 3 */}
      {projectData.appraisalComplete && (
        <button
          onClick={() => dispatchSetShowDecisionGate(true)}
          title={authProps('advanceWithoutGate').title}
          disabled={authProps('advanceWithoutGate').disabled}
          className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-bold py-4 rounded-lg transition-all"
        >
          {t('Proceed to Decision Gate 3', 'Перейти к FID 3')}
        </button>
      )}
    </div>
  );
};

export default H1Y2Appraisal;

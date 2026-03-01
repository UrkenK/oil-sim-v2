import React from 'react';
import { AlertTriangle, DollarSign, CheckCircle } from 'lucide-react';
import { COSTS, FACILITY_OPTIONS, FID_OPTIONS, FEED_STUDY_OPTIONS } from '../../constants/economics';
import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';
import WellReviewPanel from './WellReviewPanel';

const H1Y3Construction = () => {
  const {
    projectData,
    budget,
    loanAssessment,
    selectedFacilities,
    fidSelections,
    feedStudy,
  } = useGame();

  const { hasRole, getRoleBonus } = useRoleHelpers();

  const {
    executeWellDrilling,
    selectFacility,
    confirmFacilities,
    secureLoan,
    advanceWithoutGate,
    applyGeoCost,
    dispatchSetLoanAssessment,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  const plan = projectData.developmentPlan;
  let wellCost = plan.wellCount * COSTS.developmentWell;
  if (hasRole('engineer')) {
    wellCost = Math.floor(wellCost * (1 - getRoleBonus('drillingCostReduction')));
  }

  // Calculate facility totals for display
  const facilityEntries = Object.entries(FACILITY_OPTIONS);
  const requiredFacilities = facilityEntries.filter(([, f]) => f.required);
  const allRequiredSelected = requiredFacilities.every(([id]) => selectedFacilities[id]);

  const feedCostMod = feedStudy && FEED_STUDY_OPTIONS[feedStudy]
    ? FEED_STUDY_OPTIONS[feedStudy].costOverrunRisk : 0;

  let totalFacilityCAPEX = 0;
  let combinedOpexMod = 0;
  let combinedProdMod = 0;
  Object.entries(selectedFacilities).forEach(([facilityId, tierId]) => {
    const f = FACILITY_OPTIONS[facilityId];
    if (!f) return;
    const t = f.tiers[tierId];
    if (!t) return;
    totalFacilityCAPEX += applyGeoCost(t.cost, 'facility') * (1 + feedCostMod);
    combinedOpexMod += t.opexModifier;
    combinedProdMod += t.productionModifier;
  });

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4">{t('H1 Year 3: Field Construction', 'Фаза 7: Строительство')}</h3>

      {/* Development Plan Summary */}
      <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-4">
        <h4 className="font-bold mb-2">{t('Development Plan Sanctioned', 'План разработки утверждён')}</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-slate-400">{t('Production Wells:', 'Добывающие скважины:')}</span>
            <div className="font-bold">{plan.wellCount}</div>
          </div>
          <div>
            <span className="text-slate-400">{t('Target Production:', 'Целевая добыча:')}</span>
            <div className="font-bold">{plan.estimatedProduction.toLocaleString()} {t('bpd', 'б/д')}</div>
          </div>
        </div>
      </div>

      {/* FID Decisions Summary — shows what was approved at Gate 4 */}
      {fidSelections.developmentConcept && fidSelections.executionStrategy && fidSelections.financingStructure && (() => {
        const concept = FID_OPTIONS.developmentConcept.options[fidSelections.developmentConcept];
        const execution = FID_OPTIONS.executionStrategy.options[fidSelections.executionStrategy];
        const financing = FID_OPTIONS.financingStructure.options[fidSelections.financingStructure];
        return (
          <div className="bg-purple-900/20 border border-purple-600/50 rounded-lg p-4 mb-4">
            <h4 className="font-bold text-purple-400 mb-3 text-sm">{t('FID Decisions (Gate 4)', 'Решения FID (FID 4)')}</h4>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-900/50 rounded-lg p-2">
                <div className="text-slate-500 mb-1">{t('Concept', 'Концепция')}</div>
                <div className="font-bold text-slate-200">{ts(concept, 'name')}</div>
                <div className="text-purple-400 mt-1">${(concept.cost / 1e6).toFixed(0)}M</div>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-2">
                <div className="text-slate-500 mb-1">{t('Execution', 'Реализация')}</div>
                <div className="font-bold text-slate-200">{ts(execution, 'name')}</div>
                {execution.capexModifier !== 0 && (
                  <div className={`mt-1 ${execution.capexModifier > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    CAPEX {execution.capexModifier > 0 ? '+' : ''}{(execution.capexModifier * 100).toFixed(0)}%
                  </div>
                )}
              </div>
              <div className="bg-slate-900/50 rounded-lg p-2">
                <div className="text-slate-500 mb-1">{t('Financing', 'Финансирование')}</div>
                <div className="font-bold text-slate-200">{ts(financing, 'name')}</div>
                {financing.debtRatio > 0 ? (
                  <div className="text-yellow-400 mt-1">{(financing.interestRate * 100).toFixed(0)}% {t('interest', 'процент')}</div>
                ) : (
                  <div className="text-emerald-400 mt-1">{t('Equity funded', 'Собственный капитал')}</div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* FEED impact on construction costs */}
      {feedCostMod !== 0 && (
        <div className={`rounded-lg p-3 mb-4 border text-sm ${feedCostMod > 0 ? 'bg-yellow-900/20 border-yellow-600/50 text-yellow-300' : 'bg-emerald-900/20 border-emerald-600/50 text-emerald-300'}`}>
          {feedCostMod > 0
            ? t(`FEED impact: Desktop study adds +${(feedCostMod*100).toFixed(0)}% to all facility costs (poor planning → construction surprises)`, `Влияние FEED: кабинетное исследование добавляет +${(feedCostMod*100).toFixed(0)}% ко всем объектам (слабое планирование → непредвиденные расходы)`)
            : t(`FEED impact: Full FEED saves ${Math.abs(feedCostMod*100).toFixed(0)}% on all facility costs (detailed planning → fewer surprises)`, `Влияние FEED: полный FEED экономит ${Math.abs(feedCostMod*100).toFixed(0)}% на всех объектах (детальное планирование → меньше сюрпризов)`)
          }
        </div>
      )}

      {/* ===== PHASE 1: Well Drilling ===== */}
      {!projectData.wellsComplete && (
        <>
          <RoleSection roles="engineer">
            <button
              onClick={executeWellDrilling}
              disabled={budget < wellCost || authProps('executeWellDrilling').disabled}
              title={authProps('executeWellDrilling').title}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-all"
            >
              {t(`Drill ${plan.wellCount} Production Wells ($${(wellCost/1e6).toFixed(1)}M)`, `Бурение ${plan.wellCount} добывающих скважин ($${(wellCost/1e6).toFixed(1)}M)`)}
            </button>
          </RoleSection>

          {/* Loan section if budget insufficient for wells */}
          {budget < wellCost && (() => {
            const shortfall = wellCost - budget;
            const loanAmount = Math.ceil(shortfall * 1.2);
            const baseRate = 0.12;
            const financeDiscount = hasRole('finance') ? getRoleBonus('betterFinancing') : 0;
            const effectiveRate = baseRate - financeDiscount;
            const totalRepayment = Math.floor(loanAmount * (1 + effectiveRate));
            const interestCost = totalRepayment - loanAmount;
            const assessmentComplete = Object.values(loanAssessment).filter(v => v !== null).length >= 2;

            return (
              <div className="bg-orange-900/30 border border-orange-600 rounded-lg p-4 mt-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="text-orange-400" size={20} />
                  <span className="font-bold text-orange-400">{t('Insufficient Budget — Financing Required', 'Недостаточно средств — требуется финансирование')}</span>
                </div>
                <p className="text-sm text-slate-300 mb-3">
                  {t('Well drilling costs exceed your remaining budget. Review the loan terms and assess the risks.', 'Стоимость бурения превышает ваш остаток бюджета. Ознакомьтесь с условиями кредита и оцените риски.')}
                </p>

                <div className="text-xs text-slate-400 mb-4 space-y-1 bg-slate-900/50 rounded p-3">
                  <div className="font-bold text-sm text-slate-300 mb-2">{t('Loan Terms Summary', 'Условия кредита')}</div>
                  <div className="flex justify-between">
                    <span>{t('Well drilling cost:', 'Стоимость бурения:')}</span>
                    <span className="text-red-400 font-semibold">${(wellCost/1e6).toFixed(1)}M</span>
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
                    <span>{t('Loan amount (+ 20% buffer):', 'Сумма кредита (+ 20% буфер):')}</span>
                    <span className="text-yellow-400 font-semibold">${(loanAmount/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Interest rate:', 'Процентная ставка:')}</span>
                    <span className={financeDiscount > 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                      {(effectiveRate * 100).toFixed(1)}%{financeDiscount > 0 && t(' (Finance Mgr discount)', ' (скидка Фин. директора)')}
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

                <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700 mb-4">
                  <h4 className="font-bold text-sm mb-3 text-purple-400">{t('Team Assessment', 'Оценка команды')}</h4>
                  <div className="mb-4">
                    <div className="text-xs text-slate-400 mb-2">{t('1. Risk assessment for taking on this debt?', '1. Оценка риска принятия этого долга?')}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'accept', label: t('Acceptable risk', 'Приемлемый риск'), desc: t('Revenue will cover repayment', 'Выручка покроет погашение') },
                        { id: 'cautious', label: t('Cautious', 'Осторожный'), desc: t('Tight margins, some risk', 'Узкие маржи, есть риск') },
                        { id: 'reject', label: t('High risk', 'Высокий риск'), desc: t('Debt may jeopardize project', 'Долг может поставить проект под угрозу') }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('riskAcceptance', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-2 rounded-lg border text-xs transition-all text-left ${
                            loanAssessment.riskAcceptance === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          <div className="font-bold">{opt.label}</div>
                          <div className="text-slate-500 mt-1">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-4">
                    <div className="text-xs text-slate-400 mb-2">{t('2. How do you plan to service the debt?', '2. Как вы планируете обслуживать долг?')}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'production', label: t('Production revenue', 'Доход от добычи'), desc: t('Pay from oil sales', 'Платить из продаж нефти') },
                        { id: 'partner', label: t('Bring partner', 'Привлечь партнёра'), desc: t('Share costs & revenue', 'Разделить затраты и выручку') },
                        { id: 'phased', label: t('Phased development', 'Поэтапная разработка'), desc: t('Build in stages', 'Строить этапами') }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('repaymentSource', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-2 rounded-lg border text-xs transition-all text-left ${
                            loanAssessment.repaymentSource === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          <div className="font-bold">{opt.label}</div>
                          <div className="text-slate-500 mt-1">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-3">
                    <div className="text-xs text-slate-400 mb-2">{t('3. Acceptable debt-to-equity level?', '3. Допустимый уровень долг/капитал?')}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'low', label: t('Low (< 30%)', 'Низкий (< 30%)'), desc: t('Conservative approach', 'Консервативный подход') },
                        { id: 'medium', label: t('Medium (30-60%)', 'Средний (30-60%)'), desc: t('Balanced leverage', 'Сбалансированный рычаг') },
                        { id: 'high', label: t('High (> 60%)', 'Высокий (> 60%)'), desc: t('Aggressive leverage', 'Агрессивный рычаг') }
                      ].map(opt => (
                        <button key={opt.id}
                          onClick={() => dispatchSetLoanAssessment('debtTolerance', opt.id)}
                          title={authProps('setLoanAssessment').title}
                          disabled={authProps('setLoanAssessment').disabled}
                          className={`p-2 rounded-lg border text-xs transition-all text-left ${
                            loanAssessment.debtTolerance === opt.id
                              ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                              : 'border-slate-600 hover:border-slate-500 text-slate-400'
                          }`}>
                          <div className="font-bold">{opt.label}</div>
                          <div className="text-slate-500 mt-1">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  {hasRole('finance') && (
                    <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-lg p-3 mt-3">
                      <div className="text-xs font-bold text-emerald-400 mb-1">{t('Finance Manager Insight:', 'Мнение финансового директора:')}</div>
                      <div className="text-xs text-slate-300">
                        {t(`Our negotiated rate of ${(effectiveRate * 100).toFixed(1)}% saves $${((financeDiscount * loanAmount)/1e6).toFixed(1)}M in interest. The project NPV of $${(plan.npv/1e6).toFixed(0)}M should cover the $${(totalRepayment/1e6).toFixed(1)}M repayment if production targets are met.`,
                           `Наша договорная ставка ${(effectiveRate * 100).toFixed(1)}% экономит $${((financeDiscount * loanAmount)/1e6).toFixed(1)}M на процентах. NPV проекта $${(plan.npv/1e6).toFixed(0)}M должен покрыть погашение $${(totalRepayment/1e6).toFixed(1)}M при выполнении плана добычи.`)}
                      </div>
                    </div>
                  )}
                </div>

                <RoleSection roles="finance">
                  <button
                    onClick={secureLoan}
                    disabled={!assessmentComplete || authProps('secureLoan').disabled}
                    title={authProps('secureLoan').title}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2"
                  >
                    <DollarSign size={18} />
                    {assessmentComplete ? t('Secure Project Finance Loan', 'Получить проектный кредит') : t('Complete assessment to proceed (min. 2 answers)', 'Завершите оценку для продолжения (мин. 2 ответа)')}
                  </button>
                </RoleSection>
              </div>
            );
          })()}
        </>
      )}

      {/* ===== PHASE 1.5: Well Review ===== */}
      {projectData.wellsComplete && !projectData.wellReviewComplete && (
        <WellReviewPanel />
      )}

      {/* ===== PHASE 2: Facility Selection ===== */}
      {projectData.wellReviewComplete && !projectData.facilitiesComplete && (
        <RoleSection roles={['operations', 'engineer']} className="space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle size={20} className="text-emerald-400" />
            <span className="text-emerald-400 font-semibold">{t(`${plan.wellCount} production wells drilled`, `${plan.wellCount} добывающих скважин пробурено`)}</span>
          </div>

          <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4">
            <h4 className="font-bold text-blue-400 mb-1">{t('Select Production Facilities', 'Выберите производственные объекты')}</h4>
            <p className="text-sm text-slate-300">
              {t('Choose infrastructure modules for your oil field. Each facility affects construction cost (CAPEX), daily operating cost (OPEX), and production efficiency. Required facilities must be selected.',
                 'Выберите инфраструктурные модули для вашего месторождения. Каждый объект влияет на капзатраты (CAPEX), операционные расходы (OPEX) и эффективность добычи. Обязательные объекты должны быть выбраны.')}
            </p>
          </div>

          {/* Running Total Bar with Budget Waterfall */}
          {(() => {
            const drillCost = projectData.wellDrillingCost || wellCost;
            const budgetBeforeWells = budget + drillCost;
            const budgetAfter = budget - totalFacilityCAPEX;
            const isDeficit = budgetAfter < 0;
            const baseMonthlyOPEX = COSTS.dailyOPEX * 30;
            const opexDelta = baseMonthlyOPEX * combinedOpexMod;
            const baseProd = plan.estimatedProduction;
            const prodDelta = Math.round(baseProd * combinedProdMod);
            const totalPhase7 = drillCost + totalFacilityCAPEX;
            const spentPct = Math.min(100, (totalPhase7 / Math.max(budgetBeforeWells, 1)) * 100);
            return (
              <div className={`rounded-lg p-3 border sticky top-0 z-10 ${isDeficit ? 'bg-red-900/30 border-red-600' : 'bg-slate-900/50 border-slate-600'}`}>
                {/* Budget waterfall */}
                <div className="space-y-1 text-xs mb-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Budget at phase start:', 'Бюджет на начало фазы:')}</span>
                    <span className="text-slate-300">${(budgetBeforeWells/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t(`Well drilling (${plan.wellCount} wells):`, `Бурение скважин (${plan.wellCount} шт.):`)}</span>
                    <span className="text-red-400">-${(drillCost/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Facilities selected:', 'Выбранные объекты:')}</span>
                    <span className="text-orange-400">-${(totalFacilityCAPEX/1e6).toFixed(1)}M</span>
                  </div>
                  <div className="border-t border-slate-600 pt-1 flex justify-between font-bold">
                    <span className={isDeficit ? 'text-red-400' : 'text-slate-200'}>{isDeficit ? t('Deficit:', 'Дефицит:') : t('Remaining:', 'Остаток:')}</span>
                    <span className={isDeficit ? 'text-red-400' : 'text-emerald-400'}>${(budgetAfter/1e6).toFixed(1)}M</span>
                  </div>
                </div>

                {/* Visual bar: total phase 7 spend vs budget */}
                <div className="w-full bg-slate-700 rounded-full h-2 mb-1">
                  {(() => {
                    const drillPct = Math.min(100, (drillCost / Math.max(budgetBeforeWells, 1)) * 100);
                    const facPct = Math.min(100 - drillPct, (totalFacilityCAPEX / Math.max(budgetBeforeWells, 1)) * 100);
                    return (
                      <>
                        <div className="h-full rounded-l-full bg-blue-500 float-left" style={{ width: `${drillPct}%` }} title={t('Wells', 'Скважины')} />
                        <div className={`h-full ${isDeficit ? 'bg-red-500' : 'bg-orange-500'} float-left ${facPct + drillPct >= 99 ? 'rounded-r-full' : ''}`} style={{ width: `${facPct}%` }} title={t('Facilities', 'Объекты')} />
                      </>
                    );
                  })()}
                </div>
                <div className="flex gap-3 text-[10px] text-slate-500 mb-2">
                  <span><span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1" />{t('Wells', 'Скважины')}</span>
                  <span><span className={`inline-block w-2 h-2 rounded-full ${isDeficit ? 'bg-red-500' : 'bg-orange-500'} mr-1`} />{t('Facilities', 'Объекты')}</span>
                </div>

                {isDeficit && (
                  <div className="text-xs text-red-400 font-bold mb-2">
                    {t(`Financing required: $${(Math.abs(budgetAfter)/1e6).toFixed(1)}M`, `Требуется финансирование: $${(Math.abs(budgetAfter)/1e6).toFixed(1)}M`)}
                  </div>
                )}

                {/* OPEX + Production impact */}
                <div className="grid grid-cols-2 gap-3 text-center border-t border-slate-700 pt-2">
                  <div>
                    <div className="text-[10px] text-slate-500">{t('OPEX impact', 'Влияние на OPEX')}</div>
                    <div className={`text-sm font-bold ${combinedOpexMod < 0 ? 'text-emerald-400' : combinedOpexMod > 0 ? 'text-red-400' : 'text-slate-400'}`}>
                      {combinedOpexMod >= 0 ? '+' : ''}{(combinedOpexMod * 100).toFixed(0)}%
                      {opexDelta !== 0 && <span className="text-[10px] font-normal ml-1">({opexDelta < 0 ? '' : '+'}{(opexDelta/1e3).toFixed(0)}K/{t('mo', 'мес')})</span>}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">{t('Production impact', 'Влияние на добычу')}</div>
                    <div className={`text-sm font-bold ${combinedProdMod > 0 ? 'text-emerald-400' : combinedProdMod < 0 ? 'text-red-400' : 'text-slate-400'}`}>
                      {combinedProdMod >= 0 ? '+' : ''}{(combinedProdMod * 100).toFixed(0)}%
                      {prodDelta !== 0 && <span className="text-[10px] font-normal ml-1">({prodDelta > 0 ? '+' : ''}{prodDelta.toLocaleString()} {t('bpd', 'б/д')})</span>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Facility Cards */}
          {facilityEntries.map(([facilityId, facility]) => {
            const selectedTier = selectedFacilities[facilityId];
            return (
              <div key={facilityId} className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{facility.icon}</span>
                    <div>
                      <h4 className="font-bold">{ts(facility, 'name')}</h4>
                      <p className="text-xs text-slate-400">{ts(facility, 'description')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded ${facility.category === 'core' ? 'bg-blue-700 text-blue-200' : facility.category === 'safety' ? 'bg-red-700 text-red-200' : facility.category === 'utilities' ? 'bg-yellow-700 text-yellow-200' : 'bg-slate-600 text-slate-300'}`}>
                      {facility.category}
                    </span>
                    {facility.required && (
                      <span className="text-xs px-2 py-0.5 rounded bg-orange-700 text-orange-200">{t('Required', 'Обязательно')}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
                  {Object.entries(facility.tiers).map(([tierId, tier]) => {
                    const isSelected = selectedTier === tierId;
                    const tierCost = applyGeoCost(tier.cost, 'facility') * (1 + feedCostMod);
                    return (
                      <button
                        key={tierId}
                        onClick={() => selectFacility(facilityId, tierId)}
                        title={authProps('selectFacility').title}
                        disabled={authProps('selectFacility').disabled}
                        className={`p-3 rounded-lg border-2 text-left transition-all ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-900/30'
                            : 'border-slate-600 bg-slate-700/50 hover:border-blue-500'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <div className="font-bold text-sm">{ts(tier, 'name')}</div>
                          <span className={`text-xs px-2 py-0.5 rounded ${tier.badgeColor}`}>{ts(tier, 'badge')}</span>
                        </div>
                        <div className="text-xs text-slate-400 mb-2">{ts(tier, 'description')}</div>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-500">{t('Cost:', 'Стоимость:')}</span>
                            <span className={`font-bold ${tierCost > 0 ? 'text-orange-400' : 'text-slate-400'}`}>
                              {tierCost > 0 ? `$${(tierCost/1e6).toFixed(1)}M` : t('Free', 'Бесплатно')}
                            </span>
                          </div>
                          {tier.opexModifier !== 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">OPEX:</span>
                              <span className={tier.opexModifier < 0 ? 'text-emerald-400' : 'text-red-400'}>
                                {tier.opexModifier > 0 ? '+' : ''}{(tier.opexModifier * 100).toFixed(0)}%
                              </span>
                            </div>
                          )}
                          {tier.productionModifier !== 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">{t('Production:', 'Добыча:')}</span>
                              <span className={tier.productionModifier > 0 ? 'text-emerald-400' : 'text-red-400'}>
                                {tier.productionModifier > 0 ? '+' : ''}{(tier.productionModifier * 100).toFixed(0)}%
                              </span>
                            </div>
                          )}
                        </div>
                        {isSelected && <div className="text-xs text-emerald-400 mt-2 font-bold">{t('Selected', 'Выбрано')}</div>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Role Insights */}
          {hasRole('operations') && (
            <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-lg p-3">
              <div className="text-xs font-bold text-emerald-400 mb-1">{t('Operations Director Insight:', 'Мнение директора по эксплуатации:')}</div>
              <div className="text-xs text-slate-300">
                {t('Invest in water re-injection and advanced monitoring to maximize long-term production and reduce OPEX. The savings compound over 10 years of production.',
                   'Инвестируйте в систему заводнения и продвинутый мониторинг для максимизации долгосрочной добычи и снижения OPEX. Экономия накапливается за 10 лет добычи.')}
              </div>
            </div>
          )}
          {hasRole('engineer') && (
            <div className="bg-blue-900/20 border border-blue-600/50 rounded-lg p-3">
              <div className="text-xs font-bold text-blue-400 mb-1">{t('Drilling Engineer Insight:', 'Мнение бурового инженера:')}</div>
              <div className="text-xs text-slate-300">
                {t('The processing plant tier directly affects how much oil we can handle. An advanced plant with gas turbine power gives the best efficiency per dollar.',
                   'Уровень установки подготовки напрямую влияет на объём переработки. Комплексная установка с газовой турбиной даёт лучшую эффективность на доллар.')}
              </div>
            </div>
          )}

          {/* Confirm Button */}
          <button
            onClick={confirmFacilities}
            disabled={!allRequiredSelected || authProps('confirmFacilities').disabled}
            title={authProps('confirmFacilities').title}
            className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-all"
          >
            {allRequiredSelected
              ? t(`Confirm & Commission Facilities ($${(totalFacilityCAPEX/1e6).toFixed(1)}M)`, `Подтвердить объекты ($${(totalFacilityCAPEX/1e6).toFixed(1)}M)`)
              : t('Select all required facilities to continue', 'Выберите все обязательные объекты для продолжения')
            }
          </button>
        </RoleSection>
      )}

      {/* ===== PHASE 3: Construction Complete ===== */}
      {projectData.facilitiesComplete && (
        <div className="space-y-3">
          <div className="bg-emerald-900/30 border border-emerald-600 rounded-lg p-4">
            <h4 className="font-bold text-emerald-400 mb-2">{t('Construction Complete', 'Строительство завершено')}</h4>
            <div className="grid grid-cols-3 gap-3 text-sm text-center">
              <div>
                <div className="text-slate-400 text-xs">{t('Facility CAPEX', 'CAPEX объектов')}</div>
                <div className="font-bold text-orange-400">${(projectData.facilityInvestment/1e6).toFixed(1)}M</div>
              </div>
              <div>
                <div className="text-slate-400 text-xs">{t('OPEX Impact', 'Влияние на OPEX')}</div>
                <div className={`font-bold ${projectData.facilityOpexModifier < 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {projectData.facilityOpexModifier >= 0 ? '+' : ''}{(projectData.facilityOpexModifier * 100).toFixed(0)}%
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-xs">{t('Production Impact', 'Влияние на добычу')}</div>
                <div className="font-bold text-emerald-400">
                  +{(projectData.facilityProductionModifier * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          </div>
          <button
            onClick={advanceWithoutGate}
            title={authProps('advanceWithoutGate').title}
            disabled={authProps('advanceWithoutGate').disabled}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 rounded-lg transition-all"
          >
            {t('Advance to H2 Year 3', 'Перейти к фазе 8')}
          </button>
        </div>
      )}
    </div>
  );
};

export default H1Y3Construction;

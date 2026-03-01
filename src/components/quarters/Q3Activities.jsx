import React from 'react';
import { FileText, AlertTriangle } from 'lucide-react';

import { SEISMIC_PACKAGES, RISK_EFFECTS } from '../../constants/seismic';

import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const Q3Activities = () => {
  const {
    projectData,
    riskAssessment,
    additionalStudy,
  } = useGame();

  const { hasRole } = useRoleHelpers();

  const {
    runAdditionalStudy,
    obtainDrillingPermit,
    advanceWithoutGate,
    dispatchSetRiskAssessment,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  const obsLabel = (id) => {
    const map = {
      strong: t('Strong', 'Сильная'), moderate: t('Moderate', 'Умеренная'), weak: t('Weak', 'Слабая'),
      likely: t('Likely sealed', 'Вероятно герметичны'), uncertain: t('Uncertain', 'Неопределённо'),
      anticline: t('Anticline', 'Антиклиналь'), 'fault trap': t('Fault trap', 'Сбросовая ловушка'), 'stratigraphic trap': t('Stratigraphic trap', 'Стратиграфическая ловушка'),
    };
    return map[id] || id || '—';
  };

  const dhiLabel = (dhi) => {
    const map = {
      'Flat spot (fluid contact)': t('Flat spot (fluid contact)', 'Плоское пятно (контакт флюидов)'),
      'Bright spot (gas accumulation)': t('Bright spot (gas accumulation)', 'Яркое пятно (газовая шапка)'),
      'Amplitude anomaly': t('Amplitude anomaly', 'Амплитудная аномалия'),
    };
    return map[dhi] || dhi;
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4">{t('Q3 Activities: Seismic Interpretation & Analysis', 'Фаза 3: Интерпретация сейсмических данных')}</h3>

      <div className="space-y-4">
        {projectData.seismicComplete && projectData.seismicInterpretation && (
          <>
            <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4">
              <h4 className="font-bold mb-3 flex items-center gap-2">
                <FileText className="text-blue-400" />
                {t('Seismic Interpretation Report', 'Отчёт интерпретации сейсмики')}
              </h4>

              {/* Summary */}
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <div className="text-slate-400">{t('Package Selected', 'Выбранный пакет')}:</div>
                  <div className="font-bold">{SEISMIC_PACKAGES[projectData.seismicPackage] ? ts(SEISMIC_PACKAGES[projectData.seismicPackage], 'name') : 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-400">{t('Combined Probability', 'Совокупная вероятность')}:</div>
                  <div className="font-bold text-emerald-400 text-xl">
                    {(projectData.probabilityOfSuccess * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Structural Analysis */}
              <div className="bg-slate-900/50 rounded p-3 mb-3">
                <div className="font-semibold text-purple-400 mb-2">📐 {t('Structural Analysis', 'Структурный анализ')}</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Closure Identified', 'Замыкание определено')}:</span>
                    <span className={projectData.seismicInterpretation.closureIdentified ? 'text-emerald-400' : 'text-red-400'}>
                      {projectData.seismicInterpretation.closureIdentified ? t('✓ Yes', '✓ Да') : t('✗ No', '✗ Нет')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Closure Area', 'Площадь замыкания')}:</span>
                    <span className="text-blue-300">
                      {projectData.seismicInterpretation.closureArea} {t('acres', 'акров')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Trap Type', 'Тип ловушки')}:</span>
                    <span className="text-emerald-300">
                      {obsLabel(projectData.seismicInterpretation.structuralType)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('4-Way Closure', 'Четырёхстороннее замыкание')}:</span>
                    <span className={projectData.seismicInterpretation.fourWayDipClosure ? 'text-emerald-400' : 'text-yellow-400'}>
                      {projectData.seismicInterpretation.fourWayDipClosure ? t('✓ Confirmed', '✓ Подтверждено') : t('~ Partial', '~ Частичное')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Hydrocarbon Indicators */}
              <div className="bg-slate-900/50 rounded p-3 mb-3">
                <div className="font-semibold text-orange-400 mb-2">🔍 {t('Hydrocarbon Indicators (DHI)', 'Прямые индикаторы углеводородов (DHI)')}</div>
                {projectData.seismicInterpretation.dhiPresent ? (
                  <div>
                    <div className="text-emerald-400 text-sm mb-2 font-semibold">
                      {t('✓ Direct Hydrocarbon Indicators Detected', '✓ Прямые индикаторы углеводородов обнаружены')}
                    </div>
                    <div className="space-y-1 text-xs">
                      {projectData.seismicInterpretation.dhiTypes.map((dhi, idx) => (
                        <div key={idx} className="text-slate-300">• {dhiLabel(dhi)}</div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-yellow-400 text-sm">
                    {t('No direct hydrocarbon indicators observed', 'Прямые индикаторы углеводородов не обнаружены')}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs mt-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Amplitude Anomaly', 'Амплитудная аномалия')}:</span>
                    <span className={projectData.seismicInterpretation.amplitudeAnomaly ? 'text-emerald-400' : 'text-slate-500'}>
                      {projectData.seismicInterpretation.amplitudeAnomaly ?
                        obsLabel(projectData.seismicInterpretation.amplitudeStrength) : t('None', 'Нет')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Flat Spot', 'Флэт-спот')}:</span>
                    <span className={projectData.seismicInterpretation.flatSpot ? 'text-emerald-400' : 'text-slate-500'}>
                      {projectData.seismicInterpretation.flatSpot ? t('✓ Detected', '✓ Обнаружен') : t('Not seen', 'Не обнаружен')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reservoir Parameters */}
              <div className="bg-slate-900/50 rounded p-3 mb-3">
                <div className="font-semibold text-blue-400 mb-2">📏 {t('Reservoir Parameters', 'Параметры коллектора')}</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Depth', 'Глубина')} (TVDSS):</span>
                    <span className="text-blue-300">
                      {projectData.seismicInterpretation.reservoirDepth}{t('m', ' м')} ± {projectData.seismicInterpretation.depthUncertainty}{t('m', ' м')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Thickness', 'Мощность')}:</span>
                    <span className="text-emerald-300">
                      {projectData.seismicInterpretation.reservoirThickness}{t('m (gross)', ' м (валовая)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Fault Count', 'Количество разломов')}:</span>
                    <span className="text-purple-300">
                      {projectData.seismicInterpretation.faultsIdentified} {t('identified', 'выявлено')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{t('Fault Sealing', 'Герметичность разломов')}:</span>
                    <span className={
                      projectData.seismicInterpretation.faultSealing === 'likely' ? 'text-emerald-400' : 'text-yellow-400'
                    }>
                      {obsLabel(projectData.seismicInterpretation.faultSealing)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Confidence Levels */}
              <div className="bg-slate-900/50 rounded p-3 mb-3">
                <div className="font-semibold text-emerald-400 mb-2">📊 {t('Confidence Assessment', 'Оценка достоверности')}</div>
                <div className="space-y-2">
                  {[
                    { label: t('Structural', 'Структурная'), value: projectData.seismicInterpretation.structuralConfidence },
                    { label: t('Volumetric', 'Объёмная'), value: projectData.seismicInterpretation.volumetricConfidence },
                    { label: t('Fluid', 'Флюидная'), value: projectData.seismicInterpretation.fluidConfidence }
                  ].map((conf, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">{conf.label}:</span>
                        <span className="font-semibold">{(conf.value * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            conf.value > 0.7 ? 'bg-emerald-500' :
                            conf.value > 0.4 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${conf.value * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Risk Factors */}
              {projectData.seismicInterpretation.risks.length > 0 && (
                <div className="bg-red-900/20 border border-red-600 rounded p-3">
                  <div className="font-semibold text-red-400 mb-2 flex items-center gap-2">
                    <AlertTriangle size={16} />
                    {t('Risk Factors', 'Факторы риска')} ({projectData.seismicInterpretation.risks.length})
                  </div>
                  <ul className="space-y-2 text-xs">
                    {projectData.seismicInterpretation.risks.map((risk, idx) => {
                      const effect = RISK_EFFECTS[risk];
                      return (
                        <li key={idx}>
                          <div className="text-red-300 font-semibold">• {effect ? ts(effect, 'name') : risk}</div>
                          {effect && (
                            <div className="ml-3 mt-0.5 space-y-0.5">
                              <div className="text-slate-400">
                                {ts(effect, 'desc')}
                                {` | ${t('Drilling', 'Бурение')}: `}
                                <span className="text-red-400">{(effect.probPenalty * 100).toFixed(0)}%</span>
                                {effect.reserveModifier && (
                                  <span className="text-yellow-400"> | {t('Reserves', 'Запасы')}: {(effect.reserveModifier * 100).toFixed(0)}%</span>
                                )}
                                {effect.opexModifier && (
                                  <span className="text-orange-400"> | OPEX: +{(effect.opexModifier * 100).toFixed(0)}%</span>
                                )}
                                {effect.productionModifier && (
                                  <span className="text-orange-400"> | {t('Production', 'Добыча')}: {(effect.productionModifier * 100).toFixed(0)}%</span>
                                )}
                                {effect.declineRateBonus && (
                                  <span className="text-orange-400"> | {t('Decline', 'Снижение')}: +{(effect.declineRateBonus * 100).toFixed(0)}%/{t('yr', 'г')}</span>
                                )}
                              </div>
                              <div className="text-blue-400">
                                {effect.mitigatedBy === 'additionalStudy' && t('→ Mitigate: Run Additional Study', '→ Снижение: провести дополнительное исследование')}
                                {effect.mitigatedBy === 'riskAssessmentFavorable' && t('→ Mitigate: Favorable assessment + Geologist on team', '→ Снижение: благоприятная оценка + геолог в команде')}
                                {!effect.mitigatedBy && t('→ Cannot be fully mitigated at this stage', '→ На данном этапе полностью не снижается')}
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {(() => {
                    let totalPenalty = 0;
                    projectData.seismicInterpretation.risks.forEach(r => {
                      const e = RISK_EFFECTS[r];
                      if (e) totalPenalty += e.probPenalty;
                    });
                    return totalPenalty !== 0 ? (
                      <div className="mt-2 pt-2 border-t border-red-800 text-xs font-bold text-red-300">
                        {t('Combined drilling probability penalty', 'Суммарный штраф к вероятности бурения')}: {(totalPenalty * 100).toFixed(0)}%
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
              {projectData.seismicInterpretation.risks.length === 0 && (
                <div className="bg-emerald-900/20 border border-emerald-600 rounded p-3">
                  <div className="font-semibold text-emerald-400 text-sm flex items-center gap-2">
                    {t('✓ All identified risks have been mitigated', '✓ Все выявленные риски снижены')}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Participant Decisions */}
        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
          <h4 className="font-bold text-sm mb-3 text-purple-400">{t('Your Analysis & Decisions', 'Ваш анализ и решения')}</h4>

          {/* Risk Assessment */}
          <div className="mb-4">
            <div className="text-xs text-slate-400 mb-2">{t('1. Based on the seismic report above, what is your risk assessment?', '1. На основании сейсмического отчёта, какова ваша оценка рисков?')}</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'favorable', label: t('Favorable', 'Благоприятно'), desc: t('Data supports drilling', 'Данные подтверждают бурение'), color: 'emerald' },
                { id: 'marginal', label: t('Marginal', 'Маржинально'), desc: t('Mixed signals, proceed with caution', 'Неоднозначные сигналы, действовать осторожно'), color: 'yellow' },
                { id: 'unfavorable', label: t('Unfavorable', 'Неблагоприятно'), desc: t('High risk, reconsider', 'Высокий риск, пересмотреть'), color: 'red' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => dispatchSetRiskAssessment(opt.id)}
                  disabled={authProps('setRiskAssessment').disabled}
                  title={authProps('setRiskAssessment').title}
                  className={'p-3 rounded-lg border text-xs text-left transition-all ' + (riskAssessment === opt.id ? 'border-' + opt.color + '-400 bg-' + opt.color + '-900/30' : 'border-slate-600 hover:border-slate-500')}
                >
                  <div className={'font-bold text-' + opt.color + '-400'}>{opt.label}</div>
                  <div className="text-slate-400 mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Additional Study Option */}
          <RoleSection roles="geologist" className="mb-4">
            <div className="text-xs text-slate-400 mb-2">{t('2. Request additional seismic reprocessing? ($2M — improves confidence levels)', '2. Заказать дополнительную обработку сейсмики? ($2M — повышает достоверность)')}</div>
            <button
              onClick={runAdditionalStudy}
              disabled={additionalStudy || authProps('runAdditionalStudy').disabled}
              title={authProps('runAdditionalStudy').title}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-sm font-bold py-2 rounded-lg transition-all"
            >
              {additionalStudy ? t('✓ Additional Study Complete — Confidence Improved', '✓ Дополнительное исследование завершено — достоверность повышена') : t('Run Additional Seismic Reprocessing ($2M)', 'Заказать дополнительную обработку сейсмики ($2M)')}
            </button>
          </RoleSection>

          {/* Geologist recommendation if on team */}
          {hasRole('geologist') && riskAssessment && (
            <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-lg p-3 mb-4">
              <div className="text-xs font-bold text-emerald-400 mb-1">{t('Geologist Recommendation:', 'Рекомендация геолога:')}</div>
              <div className="text-xs text-slate-300">
                {projectData.probabilityOfSuccess > 0.25
                  ? t('The structural closure and reservoir indicators are promising. I recommend proceeding to drill.', 'Структурное замыкание и индикаторы коллектора выглядят перспективно. Рекомендую перейти к бурению.')
                  : projectData.probabilityOfSuccess > 0.15
                  ? t('Data is marginal. Consider additional studies or accept higher risk. The trap geometry needs further evaluation.', 'Данные маржинальные. Рассмотрите дополнительные исследования или примите повышенный риск. Геометрия ловушки требует дальнейшей оценки.')
                  : t('Significant uncertainties remain. The probability of success is low. Consider whether the potential upside justifies the drilling cost.', 'Остаются значительные неопределённости. Вероятность успеха низка. Оцените, оправдывает ли потенциал затраты на бурение.')}
              </div>
            </div>
          )}

          <div className="text-xs text-slate-500 text-center">{t('Complete your assessment, then apply for the drilling permit below.', 'Завершите оценку, затем подайте заявку на разрешение бурения ниже.')}</div>
        </div>

        <RoleSection roles="operations">
          {!projectData.drillingPermit && !riskAssessment && (
            <div className="text-xs text-yellow-400 mb-2 text-center">
              {t('Select your risk assessment above (Favorable / Marginal / Unfavorable) before applying for a permit.', 'Выберите вашу оценку рисков выше (Благоприятно / Маржинально / Неблагоприятно) перед подачей заявки на разрешение.')}
            </div>
          )}
          <button
            onClick={obtainDrillingPermit}
            disabled={projectData.drillingPermit || !riskAssessment || authProps('obtainDrillingPermit').disabled}
            title={authProps('obtainDrillingPermit').title || (!riskAssessment ? t('Select a risk assessment first', 'Сначала выберите оценку рисков') : '')}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            {projectData.drillingPermit ? t('✓ Drilling Permit Approved', '✓ Разрешение на бурение получено') : t('Apply for Drilling Permit', 'Подать заявку на разрешение бурения')}
          </button>
        </RoleSection>

        <button
          onClick={advanceWithoutGate}
          disabled={!projectData.drillingPermit || authProps('advanceWithoutGate').disabled}
          title={authProps('advanceWithoutGate').title}
          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
        >
          {t('Complete Q3 → Advance to Q4', 'Завершить фазу 3 → Перейти к фазе 4')}
        </button>
      </div>
    </div>
  );
};

export default Q3Activities;

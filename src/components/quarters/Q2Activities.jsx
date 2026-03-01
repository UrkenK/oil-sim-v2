import React from 'react';
import { FileText, CheckCircle, Zap } from 'lucide-react';

import { SEISMIC_PACKAGES, PROCESSING_WORKFLOWS, SEISMIC_CONTRACTORS } from '../../constants/seismic';
import RawSeismicSection from '../visualizations/RawSeismicSection';

import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const Q2Activities = () => {
  const {
    seismicStep,
    seismicInProgress,
    rawSeismicData,
    seismicObservations,
    selectedSeismicPkg,
    selectedContractor,
    projectData,
  } = useGame();

  const { hasRole } = useRoleHelpers();

  const {
    startSeismicAcquisition,
    startSeismicProcessing,
    advanceWithoutGate,
    applyGeoCost,
    dispatchSetSeismicObservation,
    dispatchSetSeismicStep,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  // Translate observation IDs to display labels
  const obsLabel = (id) => {
    const map = {
      yes: t('Yes', 'Да'), maybe: t('Maybe', 'Возможно'), no: t('No', 'Нет'),
      shallow: t('Shallow', 'Мелко'), medium: t('Medium', 'Средне'), deep: t('Deep', 'Глубоко'),
      promising: t('Promising', 'Перспективно'), uncertain: t('Uncertain', 'Неопределённо'), poor: t('Poor', 'Неблагоприятно'),
      strong: t('Strong', 'Сильная'), moderate: t('Moderate', 'Умеренная'), weak: t('Weak', 'Слабая'),
    };
    return map[id] || id || '—';
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 relative">
      <h3 className="text-xl font-bold mb-4">{t('Q2 Activities: Seismic Acquisition & Processing', 'Фаза 2: Сейсморазведка и обработка')}</h3>

      {/* Progress indicator */}
      <div className="flex items-center justify-between mb-6 bg-slate-900/50 rounded-lg p-3">
        {[t('Package', 'Пакет'), t('Acquisition', 'Съёмка'), t('Raw Review', 'Сырые данные'), t('Processing', 'Обработка'), t('Complete', 'Готово')].map((label, idx) => (
          <div key={idx} className="flex items-center">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
              seismicStep > idx ? 'bg-emerald-600 border-emerald-400 text-white' :
              seismicStep === idx ? 'bg-blue-600 border-blue-400 text-white' :
              'bg-slate-700 border-slate-500 text-slate-400'
            }`}>
              {seismicStep > idx ? '\u2713' : idx + 1}
            </div>
            <span className={`ml-1 text-xs hidden sm:inline ${seismicStep >= idx ? 'text-slate-200' : 'text-slate-500'}`}>
              {label}
            </span>
            {idx < 4 && <div className={`w-6 h-0.5 mx-1 ${seismicStep > idx ? 'bg-emerald-500' : 'bg-slate-600'}`} />}
          </div>
        ))}
      </div>

      {/* Seismic Step Checklist Overlay */}
      {seismicInProgress && (
        <div className="absolute inset-0 bg-slate-900/95 rounded-xl flex items-center justify-center z-10 overflow-auto">
          <div className="w-full max-w-lg p-6">
            <h3 className="text-lg font-bold mb-1 text-blue-300">
              {seismicInProgress.phase === 'acquisition'
                ? t('Field Acquisition', 'Полевая съёмка')
                : t('Data Processing', 'Обработка данных')}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {seismicInProgress.phase === 'acquisition'
                ? t('Seismic crew operations in the field', 'Работа сейсмической партии в поле')
                : t('Processing center computations', 'Вычисления в центре обработки')}
            </p>

            {/* Step checklist */}
            <div className="space-y-1.5 mb-4">
              {(seismicInProgress.messagesEn || []).map((msgEn, idx) => {
                const msgRu = seismicInProgress.messagesRu?.[idx] || msgEn;
                const currentStep = seismicInProgress.currentStep ?? 0;
                const isDone = idx < currentStep || seismicInProgress.progress >= 100;
                const isCurrent = idx === currentStep && seismicInProgress.progress < 100;
                const isPending = idx > currentStep && seismicInProgress.progress < 100;

                return (
                  <div key={idx} className={`flex items-center gap-3 px-3 py-1.5 rounded-lg transition-all duration-300 ${
                    isDone ? 'bg-emerald-900/20' :
                    isCurrent ? 'bg-blue-900/30 border border-blue-700/50' :
                    'opacity-40'
                  }`}>
                    <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                      {isDone && (
                        <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      {isCurrent && (
                        <div className="w-4 h-4 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
                      )}
                      {isPending && (
                        <div className="w-3 h-3 rounded-full bg-slate-600" />
                      )}
                    </div>
                    <span className={`text-sm ${
                      isDone ? 'text-emerald-300' :
                      isCurrent ? 'text-blue-200 font-medium' :
                      'text-slate-500'
                    }`}>
                      {t(msgEn, msgRu)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Progress bar */}
            <div className="bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${seismicInProgress.progress}%`,
                  background: seismicInProgress.progress < 100 ? '#3b82f6' : '#22c55e'
                }}
              />
            </div>
            <p className="text-xs text-slate-400 mt-1.5 text-right">{seismicInProgress.progress}%</p>
          </div>
        </div>
      )}

      {/* STEP 0: Package Selection / Execute */}
      {seismicStep === 0 && (
        <RoleSection roles="geologist">
          {selectedSeismicPkg ? (
            <div className="bg-emerald-900/30 border border-emerald-600 rounded-lg p-4 mb-4">
              <p className="text-sm text-emerald-300 mb-2">
                {t('Seismic package', 'Сейсмический пакет')} <strong>{SEISMIC_PACKAGES[selectedSeismicPkg] ? ts(SEISMIC_PACKAGES[selectedSeismicPkg], 'name') : 'N/A'}</strong> {t('was selected at FID 1.', 'выбран при FID 1.')}
                {' '}{t('Contractor', 'Подрядчик')}: <strong>{selectedContractor && SEISMIC_CONTRACTORS[selectedContractor] ? ts(SEISMIC_CONTRACTORS[selectedContractor], 'name') : 'N/A'}</strong>
              </p>
              <button onClick={() => startSeismicAcquisition(selectedSeismicPkg)}
                title={authProps('startSeismicAcquisition').title}
                disabled={authProps('startSeismicAcquisition').disabled}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg text-sm">
                {t('Begin Seismic Acquisition', 'Начать сейсмическую съёмку')}
              </button>
            </div>
          ) : (
            <>
              <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="text-blue-400" />
                  <span className="font-bold">{t('Investment Decision: Seismic Package Selection', 'Инвестиционное решение: выбор сейсмического пакета')}</span>
                </div>
                <p className="text-sm text-slate-300 mt-1">
                  {t('Better seismic data costs more but provides higher confidence in drilling decisions. This data will be presented to your team for analysis before drilling.', 'Более качественные сейсмические данные стоят дороже, но обеспечивают большую уверенность при принятии решений о бурении. Данные будут представлены вашей команде для анализа.')}
                </p>
              </div>
              <div className="space-y-3">
                <label className="block text-sm font-semibold mb-2">
                  {t('Select Seismic Package (Higher cost = Better data quality)', 'Выберите сейсмический пакет (выше стоимость = лучше качество данных)')}
                </label>
                {Object.entries(SEISMIC_PACKAGES).map(([packageId, pkg]) => {
                  const totalCost = applyGeoCost(pkg.cost + pkg.processingCost, 'seismic');
                  return (
                    <button
                      key={packageId}
                      onClick={() => startSeismicAcquisition(packageId)}
                      title={authProps('startSeismicAcquisition').title}
                      disabled={authProps('startSeismicAcquisition').disabled}
                      className="w-full p-4 rounded-lg border-2 transition-all text-left border-slate-600 bg-slate-700 hover:border-blue-500"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-bold text-lg">{ts(pkg, 'name')}</div>
                          <div className="text-xs text-slate-400">{ts(pkg, 'description')}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-xl font-bold ${
                            totalCost > 10000000 ? 'text-red-400' :
                            totalCost > 6000000 ? 'text-orange-400' :
                            'text-emerald-400'
                          }`}>
                            ${(totalCost/1e6).toFixed(1)}M
                          </div>
                          <div className="text-xs text-slate-400">{t('Total Cost', 'Общая стоимость')}</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                        <div className="flex justify-between">
                          <span className="text-slate-400">{t('Structural Clarity', 'Структурная ясность')}:</span>
                          <span className="font-semibold text-blue-300">{(pkg.interpretation.structuralClarity * 100).toFixed(0)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">{t('Amplitude Confidence', 'Достоверность амплитуд')}:</span>
                          <span className="font-semibold text-purple-300">{(pkg.interpretation.amplitudeConfidence * 100).toFixed(0)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">{t('Fault Resolution', 'Разрешение разломов')}:</span>
                          <span className="font-semibold text-emerald-300">{(pkg.interpretation.faultResolution * 100).toFixed(0)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">{t('Depth Accuracy', 'Точность глубин')}:</span>
                          <span className="font-semibold text-orange-300">{(pkg.interpretation.depthAccuracy * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                      <div className="text-xs text-slate-400 mt-2">
                        <span className="font-semibold">{t('Deliverables', 'Результаты')}:</span> {pkg.dataProducts.slice(0, 3).join(', ')}
                        {pkg.dataProducts.length > 3 && ` +${pkg.dataProducts.length - 3} ${t('more', 'ещё')}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </RoleSection>
      )}

      {/* STEP 2: Raw Data Review & Observations */}
      {seismicStep === 2 && rawSeismicData && (
        <RoleSection roles="geologist" className="space-y-4">
          <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4">
            <h4 className="font-bold mb-2 flex items-center gap-2">
              <FileText className="text-blue-400" />
              {t('Raw Seismic Data — Your Interpretation', 'Сырые сейсмические данные — ваша интерпретация')}
            </h4>
            <p className="text-sm text-slate-300">
              {t('Below is the raw field data from your seismic survey. Before computer processing, examine the section and record your initial observations. In real exploration, geophysicists review raw data to check quality and form initial hypotheses.', 'Ниже представлены сырые данные вашей сейсмической съёмки. Перед компьютерной обработкой изучите разрез и запишите свои наблюдения. В реальной разведке геофизики анализируют сырые данные для проверки качества и формирования первоначальных гипотез.')}
            </p>
          </div>

          <RawSeismicSection data={rawSeismicData} processed={false} />

          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
            <h4 className="font-bold text-sm mb-3 text-purple-400">{t('Your Observations', 'Ваши наблюдения')}</h4>

            <div className="mb-4">
              <div className="text-xs text-slate-400 mb-2">
                {t('1. Can you identify a structural closure (anticline/dome) in the reflectors?', '1. Можете ли вы определить структурное замыкание (антиклиналь/купол) в отражающих горизонтах?')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'yes', label: t('Yes, clearly', 'Да, чётко') },
                  { id: 'maybe', label: t('Possibly', 'Возможно') },
                  { id: 'no', label: t('No / Unclear', 'Нет / Неясно') }
                ].map(opt => (
                  <button key={opt.id}
                    onClick={() => dispatchSetSeismicObservation('structureVisible', opt.id)}
                    title={authProps('setSeismicObservation').title}
                    disabled={authProps('setSeismicObservation').disabled}
                    className={`p-2 rounded-lg border text-xs font-bold transition-all ${
                      seismicObservations.structureVisible === opt.id
                        ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                        : 'border-slate-600 hover:border-slate-500 text-slate-400'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-xs text-slate-400 mb-2">
                {t('2. Do you see any amplitude anomalies (bright spots) in the target zone?', '2. Видите ли вы амплитудные аномалии (яркие пятна) в целевой зоне?')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'yes', label: t('Yes, bright spot', 'Да, яркое пятно') },
                  { id: 'maybe', label: t('Possibly', 'Возможно') },
                  { id: 'no', label: t('No anomaly', 'Нет аномалии') }
                ].map(opt => (
                  <button key={opt.id}
                    onClick={() => dispatchSetSeismicObservation('amplitudeAnomaly', opt.id)}
                    title={authProps('setSeismicObservation').title}
                    disabled={authProps('setSeismicObservation').disabled}
                    className={`p-2 rounded-lg border text-xs font-bold transition-all ${
                      seismicObservations.amplitudeAnomaly === opt.id
                        ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                        : 'border-slate-600 hover:border-slate-500 text-slate-400'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-xs text-slate-400 mb-2">
                {t('3. Are there any visible discontinuities suggesting faults?', '3. Видны ли разрывы, указывающие на наличие разломов?')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'yes', label: t('Yes, faults visible', 'Да, разломы видны') },
                  { id: 'maybe', label: t('Possibly', 'Возможно') },
                  { id: 'no', label: t('No faults seen', 'Разломов не видно') }
                ].map(opt => (
                  <button key={opt.id}
                    onClick={() => dispatchSetSeismicObservation('faultsVisible', opt.id)}
                    title={authProps('setSeismicObservation').title}
                    disabled={authProps('setSeismicObservation').disabled}
                    className={`p-2 rounded-lg border text-xs font-bold transition-all ${
                      seismicObservations.faultsVisible === opt.id
                        ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                        : 'border-slate-600 hover:border-slate-500 text-slate-400'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-xs text-slate-400 mb-2">
                {t('4. What is your estimate for the target reservoir depth?', '4. Какова ваша оценка глубины целевого коллектора?')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'shallow', label: t('< 1500m', '< 1500 м') },
                  { id: 'medium', label: t('1500 - 3000m', '1500 - 3000 м') },
                  { id: 'deep', label: t('> 3000m', '> 3000 м') }
                ].map(opt => (
                  <button key={opt.id}
                    onClick={() => dispatchSetSeismicObservation('estimatedDepth', opt.id)}
                    title={authProps('setSeismicObservation').title}
                    disabled={authProps('setSeismicObservation').disabled}
                    className={`p-2 rounded-lg border text-xs font-bold transition-all ${
                      seismicObservations.estimatedDepth === opt.id
                        ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                        : 'border-slate-600 hover:border-slate-500 text-slate-400'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-xs text-slate-400 mb-2">
                {t('5. Overall, how promising does this prospect look based on the raw data?', '5. В целом, насколько перспективен этот объект по сырым данным?')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'promising', label: t('Promising', 'Перспективно') },
                  { id: 'uncertain', label: t('Uncertain', 'Неопределённо') },
                  { id: 'poor', label: t('Poor', 'Неблагоприятно') }
                ].map(opt => (
                  <button key={opt.id}
                    onClick={() => dispatchSetSeismicObservation('overallAssessment', opt.id)}
                    title={authProps('setSeismicObservation').title}
                    disabled={authProps('setSeismicObservation').disabled}
                    className={`p-2 rounded-lg border text-xs font-bold transition-all ${
                      seismicObservations.overallAssessment === opt.id
                        ? 'border-blue-400 bg-blue-900/30 text-blue-300'
                        : 'border-slate-600 hover:border-slate-500 text-slate-400'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {hasRole('geologist') && (
              <div className="bg-emerald-900/20 border border-emerald-600/50 rounded-lg p-3 mb-3">
                <div className="text-xs font-bold text-emerald-400 mb-1">{t('Geologist Tip:', 'Совет геолога:')}</div>
                <div className="text-xs text-slate-300">
                  {t('Look at the continuity of reflectors around the center of the section. A structural high could indicate an anticline trap. Also check for amplitude brightening at the reservoir level compared to the flanks — this may suggest hydrocarbon presence.', 'Обратите внимание на непрерывность отражающих горизонтов в центре разреза. Структурное поднятие может указывать на антиклинальную ловушку. Также проверьте усиление амплитуд на уровне коллектора по сравнению с крыльями — это может свидетельствовать о наличии углеводородов.')}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => dispatchSetSeismicStep(3)}
            disabled={Object.values(seismicObservations).filter(v => v !== null).length < 3 || authProps('setSeismicObservation').disabled}
            title={authProps('setSeismicObservation').title}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            {t('Submit Observations & Proceed to Data Processing', 'Подтвердить наблюдения и перейти к обработке данных')}
          </button>
        </RoleSection>
      )}

      {/* STEP 3: Processing Workflow Selection */}
      {seismicStep === 3 && (
        <RoleSection roles="geologist" className="space-y-4">
          <div className="bg-indigo-900/30 border border-indigo-600 rounded-lg p-4">
            <h4 className="font-bold mb-2 flex items-center gap-2">
              <Zap className="text-indigo-400" />
              {t('Select Data Processing Workflow', 'Выберите способ обработки')}
            </h4>
            <p className="text-sm text-slate-300">
              {t('Raw seismic data needs computer processing to produce interpretable images. More advanced processing takes longer but produces clearer results.', 'Сырые сейсмические данные требуют компьютерной обработки для получения интерпретируемых изображений. Более продвинутая обработка занимает больше времени, но даёт более чёткие результаты.')}
            </p>
          </div>

          <div className="bg-slate-900/50 rounded p-3 border border-slate-700">
            <div className="text-xs font-bold text-slate-400 mb-2">{t('Your Observations Summary:', 'Сводка ваших наблюдений:')}</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>{t('Structure visible', 'Структура видна')}: <span className="text-blue-300">{obsLabel(seismicObservations.structureVisible)}</span></div>
              <div>{t('Amplitude anomaly', 'Амплитудная аномалия')}: <span className="text-blue-300">{obsLabel(seismicObservations.amplitudeAnomaly)}</span></div>
              <div>{t('Faults visible', 'Разломы видны')}: <span className="text-blue-300">{obsLabel(seismicObservations.faultsVisible)}</span></div>
              <div>{t('Est. depth', 'Оц. глубина')}: <span className="text-blue-300">{obsLabel(seismicObservations.estimatedDepth)}</span></div>
              <div className="col-span-2">{t('Overall', 'В целом')}: <span className="text-blue-300">{obsLabel(seismicObservations.overallAssessment)}</span></div>
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(PROCESSING_WORKFLOWS).map(([wfId, wf]) => (
              <button key={wfId}
                onClick={() => startSeismicProcessing(wfId)}
                title={authProps('startSeismicProcessing').title}
                disabled={authProps('startSeismicProcessing').disabled}
                className="w-full p-4 rounded-lg border-2 border-slate-600 bg-slate-700 hover:border-indigo-500 transition-all text-left"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="font-bold text-lg">{ts(wf, 'name')}</div>
                    <div className="text-xs text-slate-400">{ts(wf, 'description')}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-orange-400">${(applyGeoCost(wf.cost || 0, 'seismic')/1e6).toFixed(1)}M</div>
                    <div className="text-xs text-indigo-400">{ts(wf, 'timeCost')}</div>
                    <div className="text-xs text-slate-400">
                      {wf.qualityMultiplier > 1 ? `+${((wf.qualityMultiplier - 1) * 100).toFixed(0)}% ${t('confidence', 'достоверность')}` : t('Baseline', 'Базовый')}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </RoleSection>
      )}

      {/* STEP 5: Processing Complete — Results */}
      {seismicStep === 5 && (
        <div className="space-y-4">
          <div className="bg-emerald-900/30 border border-emerald-600 rounded-lg p-4">
            <h4 className="font-bold mb-2 flex items-center gap-2">
              <CheckCircle className="text-emerald-400" />
              {t('Seismic Processing Complete', 'Обработка сейсмики завершена')}
            </h4>
            <p className="text-sm text-slate-300">
              {t('Data processing is finished. Compare the processed section below with the raw data you reviewed earlier. The full interpretation report will be presented in Q3 for your detailed analysis.', 'Обработка данных завершена. Сравните обработанный разрез ниже с сырыми данными, которые вы просматривали ранее. Полный отчёт интерпретации будет представлен в фазе 3 для детального анализа.')}
            </p>
          </div>

          <RawSeismicSection data={rawSeismicData} processed={true} />

          <div className="bg-slate-900/50 rounded p-4 border border-slate-700">
            <div className="text-xs font-bold text-purple-400 mb-2">{t('How did your observations compare?', 'Сравнение ваших наблюдений')}</div>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Structure visible', 'Структура видна')}:</span>
                <span>
                  <span className="text-blue-300">{obsLabel(seismicObservations.structureVisible)}</span>
                  <span className="text-slate-500 mx-2">|</span>
                  <span className="text-emerald-300">
                    {t('Actual', 'Факт')}: {projectData.seismicInterpretation?.closureIdentified ? t('Closure found', 'Замыкание найдено') : t('No clear closure', 'Замыкание не выявлено')}
                  </span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Amplitude anomaly', 'Амплитудная аномалия')}:</span>
                <span>
                  <span className="text-blue-300">{obsLabel(seismicObservations.amplitudeAnomaly)}</span>
                  <span className="text-slate-500 mx-2">|</span>
                  <span className="text-emerald-300">
                    {t('Actual', 'Факт')}: {projectData.seismicInterpretation?.amplitudeAnomaly ? `${t('Detected', 'Обнаружена')} (${obsLabel(projectData.seismicInterpretation.amplitudeStrength)})` : t('None', 'Нет')}
                  </span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Faults', 'Разломы')}:</span>
                <span>
                  <span className="text-blue-300">{obsLabel(seismicObservations.faultsVisible)}</span>
                  <span className="text-slate-500 mx-2">|</span>
                  <span className="text-emerald-300">
                    {t('Actual', 'Факт')}: {projectData.seismicInterpretation?.faultsIdentified > 0 ? `${projectData.seismicInterpretation.faultsIdentified} ${t('identified', 'выявлено')}` : t('None', 'Нет')}
                  </span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('Depth estimate', 'Оценка глубины')}:</span>
                <span>
                  <span className="text-blue-300">{obsLabel(seismicObservations.estimatedDepth)}</span>
                  <span className="text-slate-500 mx-2">|</span>
                  <span className="text-emerald-300">
                    {t('Actual', 'Факт')}: {projectData.seismicInterpretation?.reservoirDepth}{t('m', ' м')}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={advanceWithoutGate}
            disabled={!projectData.seismicComplete || authProps('advanceWithoutGate').disabled}
            title={authProps('advanceWithoutGate').title}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            {t('Complete Q2 → Advance to Q3 (Full Interpretation Report)', 'Завершить фазу 2 → Перейти к фазе 3 (Полный отчёт интерпретации)')}
          </button>
        </div>
      )}
    </div>
  );
};

export default Q2Activities;

import React from 'react';
import { AlertTriangle, Target } from 'lucide-react';

import { PROBABILITIES, COSTS, LEASE_OPTIONS, calculateRoyaltyRate } from '../../constants/economics';
import { GEOLOGICAL_CHARACTERISTICS } from '../../constants/geology';
import GeologicalMap from '../visualizations/GeologicalMap';

import { useGame } from '../../context/GameContext';
import { useRoleHelpers } from '../../hooks/useRoleHelpers';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';

const Q1Activities = () => {
  const {
    projectData,
    leaseTerms,
    oilPrice,
  } = useGame();

  const { hasRole } = useRoleHelpers();

  const {
    selectGeological,
    secureLease,
    revokeLease,
    applyGeoCost,
    dispatchSetShowDecisionGate,
    dispatchSetLeaseTermField,
  } = useGameActions();

  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4">{t('Q1 Activities: Lease & Planning', 'Фаза 1: Лицензирование и планирование')}</h3>

      <div className="space-y-4">
        <RoleSection roles="geologist">
          <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-4">
          <p className="text-sm text-slate-300 mb-2"><span className="font-bold text-blue-400">{t('Your first strategic decision.', 'Ваше первое стратегическое решение.')}</span> {t('Each geological area has a unique risk/reward profile. High probability areas have smaller reserves, while risky areas can yield massive discoveries.', 'Каждая геологическая область имеет уникальный профиль риска и доходности. Высоковероятные зоны имеют меньшие запасы, а рискованные могут дать крупные открытия.')}</p>
          <div className="flex items-center gap-2 text-xs mt-2">
            <span className="bg-emerald-600/30 text-emerald-400 px-2 py-1 rounded">{t('Low Risk', 'Низкий риск')}</span>
            <span className="text-slate-500">{t('Proven Basin', 'Зрелый бассейн')}</span>
            <span className="text-slate-600 mx-1">&rarr;</span>
            <span className="text-slate-500">{t('Frontier', 'Фронтирный')}</span>
            <span className="text-slate-600 mx-1">&rarr;</span>
            <span className="text-slate-500">{t('Deepwater', 'Глубоководный')}</span>
            <span className="text-slate-600 mx-1">&rarr;</span>
            <span className="text-slate-500">{t('Unconventional', 'ТРИЗ')}</span>
            <span className="bg-red-600/30 text-red-400 px-2 py-1 rounded">{t('High Risk', 'Высокий риск')}</span>
          </div>
          <p className="text-xs text-emerald-400 mt-2">{t('Recommendation', 'Рекомендация')}: {t('Start with', 'Начните с')} <span className="font-bold">{t('Proven Basin', 'Зрелый бассейн')}</span> — {t('highest success rate (40%).', 'наивысшая вероятность успеха (40%).')}</p>
        </div>

        <label className="block text-sm font-semibold mb-2">{t('1. Select Geological Area', '1. Выберите геологическую область')}</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.keys(PROBABILITIES.geological).map(type => {
              const geo = GEOLOGICAL_CHARACTERISTICS[type];
              return (
                <button
                  key={type}
                  onClick={() => selectGeological(type)}
                  title={authProps('selectGeological').title}
                  disabled={authProps('selectGeological').disabled}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    projectData.geologicalType === type
                      ? 'border-emerald-400 bg-emerald-900/30'
                      : 'border-slate-600 bg-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1"><div className="font-bold text-lg">{ts(geo, 'name')}</div><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${geo.probability >= 0.30 ? 'bg-emerald-600/30 text-emerald-400' : geo.probability >= 0.15 ? 'bg-yellow-600/30 text-yellow-400' : geo.probability >= 0.12 ? 'bg-orange-600/30 text-orange-400' : 'bg-red-600/30 text-red-400'}`}>{geo.probability >= 0.30 ? t('Beginner', 'Начальный') : geo.probability >= 0.15 ? t('Moderate', 'Средний') : geo.probability >= 0.12 ? t('Advanced', 'Продвинутый') : t('Expert', 'Эксперт')}</span></div>
                  <div className="text-xs text-slate-400 mb-3">{ts(geo, 'description')}</div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t('Success Probability', 'Вероятность успеха')} <span className="text-slate-500">{t('(chance of finding oil)', '(шанс найти нефть)')}</span>:</span>
                      <span className={`font-semibold ${
                        geo.probability >= 0.30 ? 'text-emerald-400' :
                        geo.probability >= 0.15 ? 'text-yellow-400' :
                        'text-orange-400'
                      }`}>{(geo.probability * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t('Reserve Size', 'Размер запасов')} <span className="text-slate-500">{t('(potential volume)', '(потенциальный объём)')}</span>:</span>
                      <span className="font-semibold text-blue-400">
                        {(geo.reserveRangeMin/1e6).toFixed(0)}-{(geo.reserveRangeMax/1e6).toFixed(0)}M {t('bbl', 'бар')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t('Exploration Well', 'Разведочная скважина')}:</span>
                      <span className={`font-semibold ${
                        geo.explorationWellMultiplier > 2 ? 'text-red-400' :
                        geo.explorationWellMultiplier > 1 ? 'text-orange-400' :
                        'text-emerald-400'
                      }`}>
                        ${(COSTS.explorationWell * geo.explorationWellMultiplier / 1e6).toFixed(0)}M
                        {geo.explorationWellMultiplier !== 1.0 && ` (${geo.explorationWellMultiplier}x)`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t('Typical Oil Quality', 'Типичное качество нефти')}:</span>
                      <span className="font-semibold text-purple-400">
                        {geo.oilQualityWeights.light > 0.5 ? t('Light', 'Лёгкая') :
                         geo.oilQualityWeights.heavy > 0.4 ? t('Heavy', 'Тяжёлая') : t('Mixed', 'Смешанная')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t('Time to First Oil', 'Срок до первой нефти')}:</span>
                      <span className="font-semibold text-slate-300">
                        {Math.floor(geo.timeToFirstOil / 12)}{t('yr', 'г')} {geo.timeToFirstOil % 12}{t('mo', 'мес')}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </RoleSection>

        {projectData.geologicalType && (
          <GeologicalMap geoType={projectData.geologicalType} />
        )}

        <div>
          <label className="block text-sm font-semibold mb-3">
            {t('2. Lease & Permit Terms', '2. Условия лицензии')} <span className="text-slate-400 font-normal text-xs">{t('(configure before securing)', '(настройте перед оформлением)')}</span>
          </label>

          {!projectData.leaseSecured && projectData.geologicalType && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {Object.entries(LEASE_OPTIONS).map(([fieldKey, category]) => (
                <RoleSection key={fieldKey} roles={category.role}>
                  <h5 className="text-sm font-bold mb-2 text-slate-200">{ts(category, 'label')}</h5>
                  <div className="space-y-2">
                    {Object.entries(category.options).map(([optId, opt]) => {
                      const isSelected = leaseTerms[fieldKey] === optId;
                      const geoCost = applyGeoCost(opt.cost + (opt.permitCost || 0), 'lease');
                      return (
                        <button
                          key={optId}
                          onClick={() => dispatchSetLeaseTermField(fieldKey, optId)}
                          disabled={authProps('setLeaseTermField').disabled}
                          title={authProps('setLeaseTermField').title}
                          className={`w-full p-3 rounded-lg border-2 text-left transition-all text-xs ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-900/30'
                              : 'border-slate-600 bg-slate-700/50 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-sm">{ts(opt, 'name')}</span>
                            <span className="text-orange-400 font-semibold">${(geoCost/1e6).toFixed(1)}M</span>
                          </div>
                          <div className="text-slate-400">{ts(opt, 'desc')}</div>
                          {opt.rate !== undefined && (
                            <div className="mt-1 text-yellow-400">{t('Royalty', 'Роялти')}: {(opt.rate * 100).toFixed(0)}%</div>
                          )}
                          {opt.type === 'sliding' && (
                            <div className="mt-1 text-yellow-400">{t('Royalty', 'Роялти')}: 8-20% ({t('oil-price dependent', 'зависит от цены нефти')})</div>
                          )}
                          {opt.reserveMultiplier !== undefined && (
                            <div className="mt-1 text-blue-400">{t('Reserve multiplier', 'Множитель запасов')}: {opt.reserveMultiplier}x</div>
                          )}
                          {opt.delayRisk !== undefined && (
                            <div className="mt-1 text-red-400">{t('Regulatory delay risk', 'Риск задержки регулятора')}: {(opt.delayRisk * 100).toFixed(0)}%</div>
                          )}
                          {opt.renegotiable && (
                            <div className="mt-1 text-emerald-400">{t('Renegotiable at FID', 'Пересмотр при FID')}</div>
                          )}
                          {opt.partnerWI && (
                            <div className="mt-1 text-purple-400">{t(`Partner takes ${(opt.partnerWI * 100).toFixed(0)}% working interest`, `Доля партнёра ${(opt.partnerWI * 100).toFixed(0)}%`)}</div>
                          )}
                          {isSelected && <div className="text-emerald-400 mt-1 font-bold">{t('Selected', 'Выбрано')}</div>}
                        </button>
                      );
                    })}
                  </div>
                </RoleSection>
              ))}
            </div>
          )}

          {/* Cost Summary */}
          {!projectData.leaseSecured && projectData.geologicalType && (() => {
            const lt = leaseTerms;
            const allSelected = lt.licenseType && lt.environmentalScope && lt.blockSize && lt.royaltyTerms;
            if (!allSelected) {
              const remaining = [
                !lt.licenseType && t('License Type', 'Тип лицензии'),
                !lt.environmentalScope && t('Environmental Assessment', 'Экологическая оценка'),
                !lt.blockSize && t('Block Size', 'Размер блока'),
                !lt.royaltyTerms && t('Royalty Terms', 'Условия роялти'),
              ].filter(Boolean);
              return (
                <div className="bg-slate-900/50 rounded-lg p-3 mb-3 text-sm text-slate-400">
                  {t('Still needed', 'Ещё нужно')}: {remaining.join(', ')}
                </div>
              );
            }
            const lic = LEASE_OPTIONS.licenseType.options[lt.licenseType];
            const env = LEASE_OPTIONS.environmentalScope.options[lt.environmentalScope];
            const blk = LEASE_OPTIONS.blockSize.options[lt.blockSize];
            const roy = LEASE_OPTIONS.royaltyTerms.options[lt.royaltyTerms];
            const baseCost = lic.cost + env.cost + blk.cost + blk.permitCost + roy.cost;
            const totalCost = applyGeoCost(baseCost, 'lease');
            const royaltyRate = calculateRoyaltyRate(roy, oilPrice);
            return (
              <div className="bg-slate-900/50 rounded-lg p-4 mb-3 border border-slate-700">
                <h5 className="text-sm font-bold text-slate-200 mb-2">{t('Cost Summary', 'Итого по затратам')}</h5>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-slate-400">{t('License', 'Лицензия')} ({ts(lic, 'name')}):</span><span>${(applyGeoCost(lic.cost, 'lease')/1e6).toFixed(1)}M</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">{t('EIA', 'ОВОС')} ({ts(env, 'name')}):</span><span>${(applyGeoCost(env.cost, 'lease')/1e6).toFixed(1)}M</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">{t('Block', 'Блок')} ({ts(blk, 'name')}):</span><span>${(applyGeoCost(blk.cost + blk.permitCost, 'lease')/1e6).toFixed(1)}M</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">{t('Royalty & Signing', 'Роялти и подписание')} ({ts(roy, 'name')}):</span><span>${(applyGeoCost(roy.cost, 'lease')/1e6).toFixed(1)}M</span></div>
                  <div className="border-t border-slate-600 my-1"></div>
                  <div className="flex justify-between font-bold"><span>{t('Total', 'Итого')}:</span><span className="text-orange-400">${(totalCost/1e6).toFixed(1)}M</span></div>
                  <div className="flex justify-between text-yellow-400"><span>{t('Effective Royalty', 'Эффективное роялти')}:</span><span>{(royaltyRate * 100).toFixed(1)}%</span></div>
                  <div className="flex justify-between text-blue-400"><span>{t('Reserve multiplier', 'Множитель запасов')}:</span><span>{blk.reserveMultiplier}x</span></div>
                </div>
              </div>
            );
          })()}

          <RoleSection roles={['geologist', 'finance']}>
            <button
              onClick={secureLease}
              disabled={
                !projectData.geologicalType ||
                projectData.leaseSecured ||
                !leaseTerms.licenseType ||
                !leaseTerms.environmentalScope ||
                !leaseTerms.blockSize ||
                !leaseTerms.royaltyTerms ||
                authProps('secureLease').disabled
              }
              title={authProps('secureLease').title}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
            >
              {projectData.leaseSecured ? t('✓ Lease Secured', '✓ Лицензия получена') : t('Secure Lease & Environmental Permits', 'Получить лицензию и экологические разрешения')}
            </button>
            {projectData.leaseSecured && (
              <button
                onClick={revokeLease}
                title={authProps('revokeLease').title}
                disabled={authProps('revokeLease').disabled}
                className="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white text-sm py-2 rounded-lg transition-all border border-slate-600"
              >
                {t('Cancel Lease & Change Area', 'Отозвать лицензию и сменить область')}
              </button>
            )}
          </RoleSection>

          {/* Lease secured summary */}
          {projectData.leaseSecured && (() => {
            const lt = leaseTerms;
            const lic = lt.licenseType ? LEASE_OPTIONS.licenseType.options[lt.licenseType] : null;
            const env = lt.environmentalScope ? LEASE_OPTIONS.environmentalScope.options[lt.environmentalScope] : null;
            const blk = lt.blockSize ? LEASE_OPTIONS.blockSize.options[lt.blockSize] : null;
            const roy = lt.royaltyTerms ? LEASE_OPTIONS.royaltyTerms.options[lt.royaltyTerms] : null;
            if (!lic || !env || !blk || !roy) return null;
            return (
              <div className="bg-emerald-900/20 border border-emerald-600 rounded-lg p-3 mt-3 text-xs">
                <div className="font-bold text-emerald-400 mb-2">{t('Lease Terms Secured', 'Условия лицензии оформлены')}</div>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-slate-400">{t('License', 'Лицензия')}:</span> <span className="text-slate-200">{ts(lic, 'name')}</span></div>
                  <div><span className="text-slate-400">{t('EIA', 'ОВОС')}:</span> <span className="text-slate-200">{ts(env, 'name')}</span></div>
                  <div><span className="text-slate-400">{t('Block', 'Блок')}:</span> <span className="text-slate-200">{ts(blk, 'name')}</span></div>
                  <div><span className="text-slate-400">{t('Royalty', 'Роялти')}:</span> <span className="text-slate-200">{ts(roy, 'name')}</span></div>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="bg-orange-900/30 border border-orange-600 rounded-lg p-4 mt-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="text-orange-400" />
            <span className="font-bold">{t('Decision Gate 1 Ahead', 'Впереди — решение (Gate 1)')}</span>
          </div>
          <p className="text-sm text-slate-300">
            {t('After completing Q1 activities, you\'ll face your first major decision: whether to invest $6.5M in seismic surveys.', 'Заполните все условия лицензии и получите разрешения перед переходом к FID 1.')}
          </p>
        </div>

        <button
          onClick={() => dispatchSetShowDecisionGate(true)}
          disabled={!projectData.leaseSecured || !projectData.geologicalType || authProps('advanceWithoutGate').disabled}
          title={authProps('advanceWithoutGate').title}
          className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2"
        >
          <Target size={20} />
          {t('Proceed to Decision Gate 1', 'Перейти к решению Gate 1')}
        </button>
      </div>
    </div>
  );
};

export default Q1Activities;

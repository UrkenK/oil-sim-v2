import React from 'react';
import { AlertTriangle, RefreshCw, Users, MapPin } from 'lucide-react';
import { GEOLOGICAL_CHARACTERISTICS, DRILL_SITES } from '../../constants/geology';
import { COSTS } from '../../constants/economics';
import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useAuthority } from '../../hooks/useAuthority';
import { useTranslation } from '../../i18n/I18nProvider';
import RoleSection from '../game/RoleSection';
import DrillSiteMap from '../visualizations/DrillSiteMap';

const DryHoleScreen = () => {
  const {
    budget, totalSpent, wells,
    projectData, drillingInProgress, dryHoleHistory,
    selectedDrillSite,
  } = useGame();
  const {
    applyGeoCost, drillAnotherWell, relocateExploration,
    farmOut, abandonProject, dispatchSetSelectedDrillSite,
  } = useGameActions();
  const { authProps } = useAuthority();
  const { t, ts } = useTranslation();

  // Which sites have already been tried
  const triedSites = [...new Set(dryHoleHistory.filter(h => h.site).map(h => h.site))];
  const currentSiteData = selectedDrillSite && DRILL_SITES[selectedDrillSite] ? DRILL_SITES[selectedDrillSite] : null;

  return (
    <div className="bg-slate-800 rounded-xl p-8 border-4 border-orange-500 relative">

      {/* Drilling Animation Overlay */}
      {drillingInProgress && (
        <div className="absolute inset-0 bg-slate-900/90 rounded-xl flex items-center justify-center z-10">
          <div className="text-center p-8">
            <div className="animate-pulse mb-6">
              <div className="w-20 h-20 mx-auto rounded-full border-4 border-blue-400 border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-2xl font-bold mb-2 text-blue-300">{drillingInProgress.message}</h3>
            <div className="w-80 mx-auto bg-slate-700 rounded-full h-4 mt-4 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${drillingInProgress.progress}%`, background: drillingInProgress.progress < 100 ? '#3b82f6' : '#22c55e' }}
              />
            </div>
            <p className="text-sm text-slate-400 mt-2">{drillingInProgress.progress}% {t('complete', 'завершено')}</p>
          </div>
        </div>
      )}

      <div className="text-center mb-8">
        <AlertTriangle size={64} className="text-orange-400 mx-auto mb-4" />
        <h2 className="text-3xl font-bold mb-2">{t('Dry Hole - Well Unsuccessful', 'Сухая скважина — безуспешная')}</h2>
        <p className="text-slate-300 mb-4">
          {t(
            "Exploration well was dry. No commercial hydrocarbons at this location. But the project doesn't have to end here — in real exploration, companies have options.",
            'Разведочная скважина не обнаружила промышленных запасов нефти. Но проект не обязательно заканчивается — в реальной разведке у компаний есть варианты.'
          )}
        </p>

        <div className="bg-slate-900/50 rounded-lg p-4 mb-6 inline-block">
          <div className="grid grid-cols-3 gap-6 text-sm">
            <div>
              <div className="text-slate-400">{t('Budget Remaining', 'Остаток бюджета')}</div>
              <div className="text-2xl font-bold text-emerald-400">${(budget/1e6).toFixed(1)}M</div>
            </div>
            <div>
              <div className="text-slate-400">{t('Total Spent', 'Общие расходы')}</div>
              <div className="text-2xl font-bold text-red-400">${(totalSpent/1e6).toFixed(1)}M</div>
            </div>
            <div>
              <div className="text-slate-400">{t('Wells Drilled', 'Пробурено скважин')}</div>
              <div className="text-2xl font-bold">{wells.exploration} ({wells.dry} {t('dry', 'пустых')})</div>
            </div>
          </div>
        </div>
      </div>
      {/* Drilling History Log */}
      {dryHoleHistory.length > 0 && (
        <div className="mb-6 bg-slate-900/50 rounded-lg p-4">
          <h4 className="text-sm font-bold text-slate-300 mb-3">{t('Drilling History', 'История бурения')}</h4>
          <div className="space-y-2">
            {dryHoleHistory.map((h, i) => (
              <div key={i} className={`flex items-center justify-between text-xs p-2 rounded ${h.success ? 'bg-emerald-900/30 border border-emerald-700' : 'bg-red-900/30 border border-red-700'}`}>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-300">#{h.attempt}</span>
                  <span className="text-slate-400">{h.type}</span>
                  {h.site && <span className="text-blue-400">({t('Site', 'Уч.')} {h.site})</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-orange-400">${(h.cost/1e6).toFixed(1)}M</span>
                  <span className={h.success ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>{h.result}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-xl font-bold mb-4 text-center">{t('Choose Your Strategy', 'Выберите стратегию')}</h3>

      {/* Option 1: Drill another well — with site selection (full width) */}
      <div className="mb-6">
        <RoleSection roles="engineer" className="bg-slate-700/50 rounded-lg p-6 border-2 border-slate-600 hover:border-blue-500 transition-all">
          <div className="flex items-center gap-3 mb-3">
            <RefreshCw className="text-blue-400" size={28} />
            <h4 className="text-lg font-bold text-blue-400">{t('Drill Another Well', 'Бурить ещё одну скважину')}</h4>
          </div>
          <p className="text-sm text-slate-300 mb-3">
            {t(
              'Select a different drill site on the same lease. Seismic data suggests other potential targets.',
              'Выберите другой участок на той же лицензии. Сейсмические данные указывают на другие потенциальные цели.'
            )}
          </p>

          {/* Tried sites warning */}
          {triedSites.length > 0 && (
            <div className="bg-orange-900/20 border border-orange-700/50 rounded-lg p-2 mb-3 text-xs text-orange-300">
              {t('Already drilled at:', 'Уже бурили на:')} {triedSites.map(s => t(`Site ${s}`, `Уч. ${s}`)).join(', ')}
            </div>
          )}

          {/* Drill site map */}
          <DrillSiteMap
            geoType={projectData.geologicalType}
            selected={selectedDrillSite}
            onSelect={dispatchSetSelectedDrillSite}
          />

          {/* Cost/probability info for selected site */}
          {currentSiteData && (() => {
            const siteCost = applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult;
            const wasTried = triedSites.includes(selectedDrillSite);
            return (
              <div className="text-xs text-slate-400 space-y-1 mb-4">
                <div className="flex justify-between">
                  <span>{t('Cost:', 'Стоимость:')}</span>
                  <span className="text-orange-400 font-semibold">
                    ~${(siteCost/1e6).toFixed(1)}M
                    {currentSiteData.costMult !== 1 && <span className="text-slate-500 ml-1">(×{currentSiteData.costMult.toFixed(2)})</span>}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t('Probability modifier:', 'Модификатор вероятности:')}</span>
                  <span className={`font-semibold ${currentSiteData.probMod > 0 ? 'text-emerald-400' : currentSiteData.probMod < 0 ? 'text-red-400' : 'text-slate-300'}`}>
                    {currentSiteData.probMod >= 0 ? '+' : ''}{(currentSiteData.probMod * 100).toFixed(0)}%
                    <span className="text-yellow-500 ml-1">({t('×0.85 re-drill penalty', '×0.85 штраф повторного бурения')})</span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t('Reserve potential:', 'Потенциал запасов:')}</span>
                  <span className={`font-semibold ${currentSiteData.reserveMult > 1 ? 'text-emerald-400' : currentSiteData.reserveMult < 1 ? 'text-orange-400' : 'text-slate-300'}`}>
                    ×{currentSiteData.reserveMult.toFixed(2)}
                  </span>
                </div>
                {wasTried && (
                  <div className="flex items-center gap-1 text-yellow-400 font-semibold">
                    <AlertTriangle size={12} />
                    {t('This site was already drilled without success!', 'На этом участке уже бурили безуспешно!')}
                  </div>
                )}
              </div>
            );
          })()}

          {!currentSiteData && (
            <div className="text-xs text-slate-500 mb-4">{t('Select a drill site on the map above', 'Выберите участок на карте выше')}</div>
          )}

          {currentSiteData && budget < applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult && (
            <div className="bg-red-900/30 border border-red-700 rounded-lg p-2 mb-3 text-xs text-red-300 flex items-center gap-2">
              <AlertTriangle size={14} />
              <span>{t(
                `Insufficient budget. Need $${(applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult /1e6).toFixed(1)}M but only $${(budget/1e6).toFixed(1)}M available.`,
                `Недостаточно средств. Нужно $${(applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult /1e6).toFixed(1)}M, доступно только $${(budget/1e6).toFixed(1)}M.`
              )}</span>
            </div>
          )}
          <button
            onClick={drillAnotherWell}
            disabled={!selectedDrillSite || (currentSiteData && budget < applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult) || drillingInProgress || authProps('drillAnotherWell').disabled}
            title={authProps('drillAnotherWell').title}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            {!selectedDrillSite
              ? t('Select a Drill Site', 'Выберите участок')
              : currentSiteData && budget < applyGeoCost(COSTS.explorationWell, 'explorationWell') * currentSiteData.costMult
                ? t('Insufficient Budget', 'Недостаточно средств')
                : t(`Drill at Site ${selectedDrillSite}`, `Бурить на участке ${selectedDrillSite}`)}
          </button>
        </RoleSection>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Option 2: Farm-out */}
        <RoleSection roles="finance" className="bg-slate-700/50 rounded-lg p-6 border-2 border-slate-600 hover:border-purple-500 transition-all">
          <div className="flex items-center gap-3 mb-3">
            <Users className="text-purple-400" size={28} />
            <h4 className="text-lg font-bold text-purple-400">{t('Farm-Out (Joint Venture)', 'Фарм-аут (совместное предприятие)')}</h4>
          </div>
          <p className="text-sm text-slate-300 mb-3">
            {t(
              'Bring in a partner to share risk and costs. They pay 50% of drilling but take 40% of any discovery.',
              'Привлечь партнёра для разделения рисков и затрат. Партнёр оплачивает 50% бурения, но получает 40% от открытия.'
            )}
          </p>
          <div className="text-xs text-slate-400 space-y-1 mb-4">
            <div className="flex justify-between">
              <span>{t('Your cost:', 'Ваша стоимость:')}</span>
              <span className="text-emerald-400 font-semibold">
                ~${(applyGeoCost(COSTS.explorationWell, 'explorationWell') * 0.5 /1e6).toFixed(1)}M
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t('Partner brings:', 'Партнёр вносит:')}</span>
              <span className="text-emerald-400 font-semibold">+${(budget * 0.5/1e6).toFixed(1)}M {t('budget', 'бюджета')}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('Trade-off:', 'Компромисс:')}</span>
              <span className="text-yellow-400">{t('Only 60% of reserves if found', 'Только 60% запасов при открытии')}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('Bonus:', 'Бонус:')}</span>
              <span className="text-emerald-400">{t('+8% probability (partner expertise)', '+8% вероятность (экспертиза партнёра)')}</span>
            </div>
          </div>
          <button
            onClick={farmOut}
            disabled={drillingInProgress || authProps('farmOut').disabled}
            title={authProps('farmOut').title}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            {t('Find a Partner', 'Найти партнёра')}
          </button>
        </RoleSection>

        {/* Option 3: Relocate */}
        <RoleSection roles="geologist" className="bg-slate-700/50 rounded-lg p-6 border-2 border-slate-600 hover:border-emerald-500 transition-all md:col-span-2">
          <div className="flex items-center gap-3 mb-3">
            <MapPin className="text-emerald-400" size={28} />
            <h4 className="text-lg font-bold text-emerald-400">{t('Relocate to New Area', 'Переехать на новый участок')}</h4>
          </div>
          <p className="text-sm text-slate-300 mb-4">
            {t(
              'Abandon current lease and move to a different geological area. Requires new lease and fast-track seismic.',
              'Отказаться от текущего участка и перейти в другую геологическую область. Требуется новая лицензия и ускоренная сейсморазведка.'
            )}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(GEOLOGICAL_CHARACTERISTICS)
              .filter(([key]) => key !== projectData.geologicalType)
              .map(([key, geo]) => {
                const cost = (applyGeoCost(COSTS.lease + COSTS.environmental + COSTS.permits, 'lease') * 0.7 +
                             applyGeoCost(COSTS.seismic + COSTS.dataProcessing, 'seismic') * 0.5);
                const canAfford = budget >= cost;
                return (
                  <div key={key} className="relative">
                    <button
                      onClick={() => relocateExploration(key)}
                      disabled={!canAfford || drillingInProgress || authProps('relocateExploration').disabled}
                      title={authProps('relocateExploration').title}
                      className="w-full p-3 rounded-lg border border-slate-500 hover:border-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-left bg-slate-800"
                    >
                      <div className="font-bold text-sm mb-1">{ts(geo, 'name')}</div>
                      <div className="text-xs text-slate-400 mb-2">
                        P(success): {(geo.probability * 100).toFixed(0)}%
                      </div>
                      <div className={`text-xs ${canAfford ? 'text-orange-400' : 'text-red-400'}`}>
                        ~${(cost/1e6).toFixed(1)}M
                      </div>
                      {!canAfford && (
                        <div className="text-xs text-red-400 mt-1 font-bold">{t("Can't afford", 'Не хватает средств')}</div>
                      )}
                    </button>
                  </div>
                );
              })}
          </div>
        </RoleSection>
      </div>

      {/* Abandon option */}
      <div className="text-center pt-4 border-t border-slate-700">
        <button
          onClick={abandonProject}
          disabled={drillingInProgress || authProps('abandonProject').disabled}
          title={authProps('abandonProject').title}
          className="text-slate-400 hover:text-red-400 text-sm underline transition-all disabled:opacity-50"
        >
          {t('Abandon Project Entirely (cut losses)', 'Полностью прекратить проект (зафиксировать убытки)')}
        </button>
      </div>
    </div>
  );
};

export default DryHoleScreen;

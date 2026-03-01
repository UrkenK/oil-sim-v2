import React from 'react';
import { FileText, ChevronRight, Droplet, Thermometer, Gauge, FlaskConical, Layers, Activity } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useGameActions } from '../../hooks/useGameActions';
import { useTranslation } from '../../i18n/I18nProvider';

// ─── SVG Well Log Visualization ─────────────────────────────────────────────
const WellLogsSVG = ({ logs, formations, mudGas, success }) => {
  if (!logs || !logs.depths || logs.depths.length === 0) return null;

  const { t } = useTranslation();
  const td = logs.depths[logs.depths.length - 1];
  const W = 700;
  const H = 500;
  const depthAxisW = 50;
  const trackW = (W - depthAxisW - 30) / 4; // 4 tracks: GR, Res, Por, Gas
  const topPad = 30;
  const botPad = 20;
  const plotH = H - topPad - botPad;

  const depthToY = (d) => topPad + (d / td) * plotH;

  // Build polyline points for a track
  const buildPath = (values, minVal, maxVal, xOffset, useLog = false) => {
    return values.map((v, i) => {
      const depth = logs.depths[i];
      const y = depthToY(depth);
      let norm;
      if (useLog) {
        const logMin = Math.log10(Math.max(0.1, minVal));
        const logMax = Math.log10(Math.max(0.1, maxVal));
        const logV = Math.log10(Math.max(0.1, v));
        norm = (logV - logMin) / (logMax - logMin);
      } else {
        norm = (v - minVal) / (maxVal - minVal);
      }
      norm = Math.max(0, Math.min(1, norm));
      const x = xOffset + norm * (trackW - 10);
      return `${x},${y}`;
    }).join(' ');
  };

  // Build filled area polygon
  const buildArea = (values, minVal, maxVal, xOffset, useLog = false) => {
    const points = values.map((v, i) => {
      const depth = logs.depths[i];
      const y = depthToY(depth);
      let norm;
      if (useLog) {
        const logMin = Math.log10(Math.max(0.1, minVal));
        const logMax = Math.log10(Math.max(0.1, maxVal));
        const logV = Math.log10(Math.max(0.1, v));
        norm = (logV - logMin) / (logMax - logMin);
      } else {
        norm = (v - minVal) / (maxVal - minVal);
      }
      norm = Math.max(0, Math.min(1, norm));
      const x = xOffset + norm * (trackW - 10);
      return { x, y };
    });
    const baseline = xOffset;
    const topPoint = `${baseline},${points[0].y}`;
    const botPoint = `${baseline},${points[points.length - 1].y}`;
    const path = points.map(p => `${p.x},${p.y}`).join(' ');
    return `${topPoint} ${path} ${botPoint}`;
  };

  const track1X = depthAxisW + 5;
  const track2X = track1X + trackW;
  const track3X = track2X + trackW;
  const track4X = track3X + trackW;

  // Reservoir formation for highlighting
  const resFm = formations.find(f => f.name === 'Reservoir');
  const resTopY = resFm ? depthToY(resFm.top) : 0;
  const resBotY = resFm ? depthToY(resFm.bottom) : 0;

  // Depth grid lines (every 500m)
  const depthGridLines = [];
  for (let d = 0; d <= td; d += 500) {
    depthGridLines.push(d);
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: '500px' }}>
      {/* Background */}
      <rect x="0" y="0" width={W} height={H} fill="#0f172a" rx="8" />

      {/* Reservoir interval highlight */}
      {resFm && (
        <rect
          x={depthAxisW}
          y={resTopY}
          width={W - depthAxisW - 10}
          height={resBotY - resTopY}
          fill={success ? 'rgba(234, 179, 8, 0.08)' : 'rgba(100, 116, 139, 0.08)'}
          stroke={success ? 'rgba(234, 179, 8, 0.3)' : 'rgba(100, 116, 139, 0.3)'}
          strokeWidth="0.5"
          strokeDasharray="4 2"
        />
      )}

      {/* Depth axis labels + grid */}
      {depthGridLines.map(d => (
        <g key={d}>
          <line x1={depthAxisW} y1={depthToY(d)} x2={W - 10} y2={depthToY(d)} stroke="#334155" strokeWidth="0.5" strokeDasharray="3 3" />
          <text x={depthAxisW - 5} y={depthToY(d) + 3} fill="#94a3b8" fontSize="8" textAnchor="end">{d}m</text>
        </g>
      ))}

      {/* Formation boundaries */}
      {formations.map((fm, i) => (
        i > 0 && (
          <line key={fm.name} x1={depthAxisW} y1={depthToY(fm.top)} x2={W - 10} y2={depthToY(fm.top)}
            stroke={fm.name === 'Reservoir' ? '#eab308' : '#475569'} strokeWidth={fm.name === 'Reservoir' ? '1' : '0.5'} strokeDasharray="6 3" />
        )
      ))}

      {/* Track headers */}
      <text x={track1X + trackW / 2} y={14} fill="#4ade80" fontSize="9" textAnchor="middle" fontWeight="bold">GR (API)</text>
      <text x={track2X + trackW / 2} y={14} fill="#f87171" fontSize="9" textAnchor="middle" fontWeight="bold">{t('Res (Ohm·m)', 'Сопр (Ом·м)')}</text>
      <text x={track3X + trackW / 2} y={14} fill="#60a5fa" fontSize="9" textAnchor="middle" fontWeight="bold">{t('Por (%)', 'Пор (%)')}</text>
      <text x={track4X + trackW / 2} y={14} fill="#fb923c" fontSize="9" textAnchor="middle" fontWeight="bold">{t('Gas (%)', 'Газ (%)')}</text>

      {/* Scale labels */}
      <text x={track1X} y={24} fill="#64748b" fontSize="6">0</text>
      <text x={track1X + trackW - 14} y={24} fill="#64748b" fontSize="6">150</text>
      <text x={track2X} y={24} fill="#64748b" fontSize="6">0.1</text>
      <text x={track2X + trackW - 14} y={24} fill="#64748b" fontSize="6">200</text>
      <text x={track3X} y={24} fill="#64748b" fontSize="6">0</text>
      <text x={track3X + trackW - 10} y={24} fill="#64748b" fontSize="6">40</text>
      <text x={track4X} y={24} fill="#64748b" fontSize="6">0</text>
      <text x={track4X + trackW - 10} y={24} fill="#64748b" fontSize="6">15</text>

      {/* Track separators */}
      {[track1X, track2X, track3X, track4X].map((x, i) => (
        <line key={i} x1={x - 2} y1={topPad} x2={x - 2} y2={H - botPad} stroke="#334155" strokeWidth="0.5" />
      ))}

      {/* Gamma Ray — green area */}
      <polygon points={buildArea(logs.gammaRay, 0, 150, track1X)} fill="rgba(74, 222, 128, 0.3)" stroke="#4ade80" strokeWidth="0.8" />

      {/* Resistivity — red area (log scale) */}
      <polygon points={buildArea(logs.resistivity, 0.1, 200, track2X, true)} fill="rgba(248, 113, 113, 0.3)" stroke="#f87171" strokeWidth="0.8" />

      {/* Porosity — blue area */}
      <polygon points={buildArea(logs.porosity, 0, 40, track3X)} fill="rgba(96, 165, 250, 0.3)" stroke="#60a5fa" strokeWidth="0.8" />

      {/* Mud Gas C1 — orange area */}
      {mudGas && (
        <polygon points={buildArea(mudGas.c1, 0, 15, track4X)} fill="rgba(251, 146, 60, 0.3)" stroke="#fb923c" strokeWidth="0.8" />
      )}

      {/* Reservoir label */}
      {resFm && (
        <text x={W - 15} y={(resTopY + resBotY) / 2 + 3} fill={success ? '#eab308' : '#64748b'} fontSize="7" textAnchor="end" fontWeight="bold">
          {t('RESERVOIR', 'КОЛЛЕКТОР')}
        </text>
      )}

      {/* Depth axis title */}
      <text x={8} y={H / 2} fill="#94a3b8" fontSize="8" textAnchor="middle" transform={`rotate(-90, 8, ${H / 2})`}>
        {t('Depth (m)', 'Глубина (м)')}
      </text>
    </svg>
  );
};

// ─── Main WellReport Component ──────────────────────────────────────────────
const WellReport = () => {
  const { wellReport, showWellReport } = useGame();
  const { dismissWellReport } = useGameActions();
  const { t, ts } = useTranslation();

  if (!showWellReport || !wellReport) return null;

  const { formations, logs, mudGas, fluidAnalysis, pressure, drillingSummary, dryHoleCause, success, reserves, oilQuality } = wellReport;

  const qualityLabel = oilQuality === 'light' ? t('Light', 'Лёгкая')
    : oilQuality === 'medium' ? t('Medium', 'Средняя')
    : oilQuality === 'heavy' ? t('Heavy', 'Тяжёлая') : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4 md:p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-5">

        {/* ── Header ── */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <FileText size={28} className="text-blue-400" />
            <h1 className="text-2xl font-bold">{t('Exploration Well Report', 'Отчёт по разведочной скважине')}</h1>
          </div>
          <p className="text-sm text-slate-400">
            {drillingSummary.geologicalName && t(
              `${drillingSummary.geologicalName} — Site ${drillingSummary.siteLabel}`,
              `${drillingSummary.geologicalNameRu || drillingSummary.geologicalName} — Участок ${drillingSummary.siteLabelRu || drillingSummary.siteLabel}`
            )}
          </p>
        </div>

        {/* ── Drilling Summary ── */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
            <Activity size={16} className="text-blue-400" />
            {t('Drilling Summary', 'Сводка бурения')}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Total Depth (TD)', 'Забой (TD)')}</div>
              <div className="text-lg font-bold">{drillingSummary.td.toLocaleString()} m</div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Target Depth', 'Целевая глубина')}</div>
              <div className="text-lg font-bold">{drillingSummary.targetDepth.toLocaleString()} m</div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Drilling Cost', 'Стоимость бурения')}</div>
              <div className="text-lg font-bold text-amber-400">${(drillingSummary.cost / 1e6).toFixed(1)}M</div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Duration', 'Продолжительность')}</div>
              <div className="text-lg font-bold">{drillingSummary.durationDays} {t('days', 'дней')}</div>
            </div>
          </div>
        </div>

        {/* ── Result Banner ── */}
        {success ? (
          <div className="bg-emerald-900/30 border-2 border-emerald-500/50 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <Droplet size={32} className="text-emerald-400" />
              <div>
                <div className="text-xl font-bold text-emerald-400">{t('OIL DISCOVERED', 'НЕФТЬ ОБНАРУЖЕНА')}</div>
                <div className="text-sm text-emerald-300">
                  {reserves && `${(reserves / 1e6).toFixed(1)}M ${t('barrels', 'баррелей')} — ${qualityLabel} ${t('crude', 'нефть')}`}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-red-900/30 border-2 border-red-500/50 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                <span className="text-red-400 text-lg font-bold">!</span>
              </div>
              <div className="text-xl font-bold text-red-400">{t('DRY HOLE', 'СУХАЯ СКВАЖИНА')}</div>
            </div>
            {dryHoleCause && (
              <div className="bg-red-900/20 rounded-lg p-3 space-y-1">
                <div className="text-sm font-semibold text-red-300">
                  {t('Cause', 'Причина')}: {t(dryHoleCause.reason, dryHoleCause.reasonRu)}
                </div>
                <div className="text-xs text-red-200/70">
                  {t(dryHoleCause.explanation, dryHoleCause.explanationRu)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Formation Tops ── */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
            <Layers size={16} className="text-amber-400" />
            {t('Formation Tops', 'Стратиграфическая колонка')}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-700">
                  <th className="text-left py-2 px-2">{t('Depth (m)', 'Глубина (м)')}</th>
                  <th className="text-left py-2 px-2">{t('Formation', 'Пласт')}</th>
                  <th className="text-left py-2 px-2">{t('Lithology', 'Литология')}</th>
                  <th className="text-right py-2 px-2">{t('Thickness', 'Мощность')}</th>
                  <th className="text-left py-2 px-2">{t('Description', 'Описание')}</th>
                </tr>
              </thead>
              <tbody>
                {formations.map((fm, i) => {
                  const isRes = fm.name === 'Reservoir';
                  return (
                    <tr key={i} className={`border-b border-slate-800 ${isRes ? (success ? 'bg-emerald-900/15' : 'bg-red-900/10') : ''}`}>
                      <td className="py-2 px-2 font-mono text-slate-300">{fm.top}–{fm.bottom}</td>
                      <td className={`py-2 px-2 font-semibold ${isRes ? (success ? 'text-emerald-400' : 'text-red-400') : 'text-slate-300'}`}>
                        {t(fm.name, fm.nameRu)}
                      </td>
                      <td className="py-2 px-2 text-slate-400">{t(fm.lithology, fm.lithologyRu)}</td>
                      <td className="py-2 px-2 text-right text-slate-300">{fm.thickness}m</td>
                      <td className="py-2 px-2 text-slate-500 italic">{t(fm.description, fm.descriptionRu)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Well Logs (SVG) ── */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
            <Activity size={16} className="text-emerald-400" />
            {t('Well Logs & Mud Gas', 'Каротажные диаграммы и газовый каротаж')}
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            {t(
              'GR = Gamma Ray (lithology), Res = Resistivity (hydrocarbons vs water), Por = Porosity (storage capacity), Gas = Mud gas shows (C1)',
              'GR = Гамма-каротаж (литология), Сопр = Сопротивление (УВ vs вода), Пор = Пористость (ёмкость), Газ = Газопоказания (C1)'
            )}
          </p>
          <WellLogsSVG logs={logs} formations={formations} mudGas={mudGas} success={success} />

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-3 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400/50 border border-green-400 inline-block"></span> {t('Gamma Ray', 'Гамма-каротаж')}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400/50 border border-red-400 inline-block"></span> {t('Resistivity', 'Сопротивление')}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-400/50 border border-blue-400 inline-block"></span> {t('Porosity', 'Пористость')}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-400/50 border border-orange-400 inline-block"></span> {t('Gas Shows', 'Газопоказания')}</span>
            <span className="flex items-center gap-1"><span className="w-6 h-0.5 bg-yellow-500 inline-block" style={{ borderTop: '1px dashed #eab308' }}></span> {t('Reservoir interval', 'Интервал коллектора')}</span>
          </div>
        </div>

        {/* ── Fluid Analysis (success only) ── */}
        {fluidAnalysis && (
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <h2 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
              <FlaskConical size={16} className="text-purple-400" />
              {t('Fluid Analysis', 'Анализ флюидов')}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">API Gravity</div>
                <div className="text-lg font-bold">{fluidAnalysis.apiGravity}°</div>
                <div className="text-[10px] text-slate-500">{qualityLabel} {t('crude', 'нефть')}</div>
              </div>
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">{t('Sulfur Content', 'Содержание серы')}</div>
                <div className="text-lg font-bold">{fluidAnalysis.sulfur}%</div>
                <div className="text-[10px] text-slate-500">{fluidAnalysis.sulfur < 0.5 ? t('Sweet', 'Малосернистая') : t('Sour', 'Сернистая')}</div>
              </div>
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">{t('Gas-Oil Ratio', 'Газовый фактор')}</div>
                <div className="text-lg font-bold">{fluidAnalysis.gor.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500">scf/bbl</div>
              </div>
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">{t('Viscosity', 'Вязкость')}</div>
                <div className="text-lg font-bold">{fluidAnalysis.viscosity} cp</div>
              </div>
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">{t('Pour Point', 'Температура застывания')}</div>
                <div className="text-lg font-bold">{fluidAnalysis.pourPoint}°C</div>
              </div>
              <div className="bg-slate-900/50 rounded p-3">
                <div className="text-xs text-slate-400">{t('Wax Content', 'Содержание парафинов')}</div>
                <div className="text-lg font-bold">{fluidAnalysis.waxContent}%</div>
              </div>
            </div>
          </div>
        )}

        {/* ── Pressure & Temperature ── */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
            <Gauge size={16} className="text-cyan-400" />
            {t('Pressure & Temperature', 'Давление и температура')}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Formation Pressure', 'Пластовое давление')}</div>
              <div className="text-lg font-bold">{pressure.formationPressureMPa} {t('MPa', 'МПа')}</div>
              <div className="text-[10px] text-slate-500">{t('at', 'на')} {pressure.depthMeasured}m</div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Pressure Gradient', 'Градиент давления')}</div>
              <div className="text-lg font-bold">{pressure.gradientKPaM} {t('kPa/m', 'кПа/м')}</div>
              <div className={`text-[10px] ${pressure.isOverpressured ? 'text-amber-400' : 'text-slate-500'}`}>
                {pressure.isOverpressured ? t('OVERPRESSURED', 'АВПД') : t('Normal', 'Нормальное')}
              </div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Reservoir Temperature', 'Пластовая температура')}</div>
              <div className="text-lg font-bold flex items-center gap-1">
                <Thermometer size={14} className="text-red-400" />
                {pressure.temperatureC}°C
              </div>
            </div>
            <div className="bg-slate-900/50 rounded p-3">
              <div className="text-xs text-slate-400">{t('Temp. Gradient', 'Геотермический градиент')}</div>
              <div className="text-lg font-bold">{pressure.tempGradientCkm} °C/km</div>
            </div>
          </div>
          {pressure.isOverpressured && (
            <div className="mt-3 bg-amber-900/20 border border-amber-700/40 rounded p-2 text-xs text-amber-300">
              {t(
                'Abnormally high pressure detected. Additional well control measures and heavier mud weight may be required during development drilling.',
                'Обнаружено аномально высокое пластовое давление (АВПД). При разработке потребуются дополнительные меры контроля скважины и утяжелённый буровой раствор.'
              )}
            </div>
          )}
        </div>

        {/* ── Educational Notes ── */}
        <div className="bg-blue-900/20 border border-blue-700/40 rounded-xl p-4 text-xs text-blue-200/80 space-y-2">
          <div className="font-bold text-blue-300 text-sm">{t('How to Read This Report', 'Как читать отчёт')}</div>
          <ul className="list-disc list-inside space-y-1">
            <li>{t(
              'Low Gamma Ray (GR) values indicate sandstone (potential reservoir), high values indicate shale (seal rock)',
              'Низкие значения ГК (гамма-каротаж) — песчаник (потенциальный коллектор), высокие — глины (покрышка)'
            )}</li>
            <li>{t(
              'High Resistivity in the reservoir interval suggests oil saturation; low resistivity means water',
              'Высокое сопротивление в интервале коллектора — признак нефтенасыщения; низкое — вода'
            )}</li>
            <li>{t(
              'Porosity shows the storage capacity of the rock; higher is better for production',
              'Пористость показывает ёмкость породы; чем выше, тем лучше для добычи'
            )}</li>
            <li>{t(
              'Gas shows (C1 methane) spike in the reservoir zone when hydrocarbons are present',
              'Газопоказания (C1 метан) резко возрастают в интервале коллектора при наличии углеводородов'
            )}</li>
          </ul>
        </div>

        {/* ── Continue Button ── */}
        <div className="text-center pb-6">
          <button
            onClick={dismissWellReport}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold transition-colors flex items-center gap-2 mx-auto"
          >
            {t('Continue', 'Продолжить')}
            <ChevronRight size={18} />
          </button>
          <p className="text-xs text-slate-500 mt-2">
            {success
              ? t('Proceed to appraisal planning', 'Перейти к планированию оценки')
              : t('Review dry hole options', 'Рассмотреть варианты после сухой скважины')
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default WellReport;

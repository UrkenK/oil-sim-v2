import { QUARTERS } from '../constants/timeline';
import { ROLES } from '../constants/roles';
import { GEOLOGICAL_CHARACTERISTICS, DRILL_SITES, WELL_ZONES } from '../constants/geology';
import { SEISMIC_PACKAGES, SEISMIC_ACQUISITION_MESSAGES, PROCESSING_WORKFLOWS, SEISMIC_CONTRACTORS, RISK_EFFECTS } from '../constants/seismic';
import { PROBABILITIES, COSTS, APPRAISAL_STRATEGIES, WELL_TEST_TYPES, FACILITY_OPTIONS, FEED_STUDY_OPTIONS, LEASE_OPTIONS, calculateRoyaltyRate, FID_OPTIONS } from '../constants/economics';
import { generateSeismicInterpretation, generateRawSeismicData } from '../utils/seismicGenerator';
import { generateIndividualWells, generateSingleWell } from '../utils/wellGenerator';
import { COMPLETION_TYPES, STARTUP_GROUPS, SIDETRACK_CONFIG } from '../constants/wellReviewConfig';
import { generateWellReport, generateAppraisalData } from '../utils/wellReportGenerator';
import { WELL_CONFIG, RIG_OPERATIONS } from '../constants/wellConfig';
import { useGame } from '../context/GameContext';
import { useRoleHelpers } from './useRoleHelpers';
import { canExecute, getAuthorityMessage } from '../multiplayer/ActionRouter';
import { useTranslation } from '../i18n/I18nProvider';

export const useGameActions = () => {
  const {
    gameState, setGameState,
    gameMode,
    currentQuarterIndex, setCurrentQuarterIndex,
    teamComposition, setTeamComposition,
    showDecisionGate, setShowDecisionGate,
    gateDecision, setGateDecision,
    roleApprovals, setRoleApprovals,
    selectedDrillSite, setSelectedDrillSite,
    selectedSeismicPkg, setSelectedSeismicPkg,
    selectedContractor, setSelectedContractor,
    appraisalStrategy, setAppraisalStrategy,
    wellTestType, setWellTestType,
    riskAssessment, setRiskAssessment,
    additionalStudy, setAdditionalStudy,
    drillingInProgress, setDrillingInProgress,
    dryHoleHistory, setDryHoleHistory,
    seismicStep, setSeismicStep,
    seismicInProgress, setSeismicInProgress,
    rawSeismicData, setRawSeismicData,
    seismicObservations, setSeismicObservations,
    processingWorkflow, setProcessingWorkflow,
    budget, setBudget,
    totalSpent, setTotalSpent,
    revenue, setRevenue,
    projectData, setProjectData,
    wells, setWells,
    individualWells, setIndividualWells,
    pendingWellEvents, setPendingWellEvents,
    production, setProduction,
    decisions, setDecisions,
    notifications, setNotifications,
    justification, setJustification,
    selectedFacilities, setSelectedFacilities,
    feedStudy, setFeedStudy,
    wellReport, setWellReport,
    showWellReport, setShowWellReport,
    loanAssessment, setLoanAssessment,
    leaseTerms, setLeaseTerms,
    fidSelections, setFidSelections,
    multiplayerState,
    actionDispatchRef,
    oilPrice: contextOilPrice,
  } = useGame();

  // Multiplayer dispatch: if we're a peer, send action to host instead of executing locally
  const isPeer = gameMode === 'multiplayer' && !multiplayerState?.isHost;

  const dispatch = (actionName, ...args) => {
    if (isPeer && actionDispatchRef?.current) {
      actionDispatchRef.current(actionName, args);
      return '__dispatched__';
    }
    return null; // execute locally
  };

  const {
    currentQuarter,
    currentGate,
    hasRole,
    getRoleBonus,
    checkGateRoleRequirements,
    getRoleApprovalCount,
  } = useRoleHelpers();

  const { t, ts } = useTranslation();

  // Authority check for multiplayer — in solo mode always returns true
  const playerRole = multiplayerState?.playerRole || null;
  const isMultiplayer = gameMode === 'multiplayer';

  const checkAuthority = (actionName, context = {}) => {
    if (!isMultiplayer) return true;
    return canExecute(playerRole, actionName, context);
  };

  const isAuthorized = (actionName, context = {}) => {
    if (!isMultiplayer) return true;
    return canExecute(playerRole, actionName, context);
  };

  const getAuthMessage = (actionName) => {
    if (!isMultiplayer) return '';
    return getAuthorityMessage(actionName);
  };

  // Helper to get geological characteristics
  const getGeoCharacteristics = () => {
    return projectData.geologicalType
      ? GEOLOGICAL_CHARACTERISTICS[projectData.geologicalType]
      : null;
  };

  // Apply geological cost multiplier
  const applyGeoCost = (baseCost, costType) => {
    const geo = getGeoCharacteristics();
    if (!geo) return baseCost;

    const multiplierMap = {
      lease: geo.leaseCostMultiplier,
      seismic: geo.seismicCostMultiplier,
      explorationWell: geo.explorationWellMultiplier,
      appraisalWell: geo.explorationWellMultiplier,
      developmentWell: geo.developmentWellMultiplier,
      facility: geo.facilityMultiplier,
      dailyOPEX: geo.dailyOPEXMultiplier
    };

    return baseCost * (multiplierMap[costType] || 1.0);
  };

  // Rig slot helpers (turn-based mode only)
  const checkRigSlot = (actionType) => {
    if (!RIG_OPERATIONS.rigRequired[actionType]) return true;
    if (!projectData.productionReviewMode || projectData.productionReviewMode === 'continuous') return true;
    return (production.rigSlotsUsed || 0) < (production.rigSlotsAvailable || 1);
  };
  const consumeRigSlot = () => {
    setProduction(prev => ({ ...prev, rigSlotsUsed: (prev.rigSlotsUsed || 0) + 1 }));
  };

  // Calculate dynamic gate cost (seismic for Gate 1, drilling for Gate 2)
  const getGateDynamicCost = (gateId) => {
    if (gateId === 'GATE_1') {
      const pkg = selectedSeismicPkg ? SEISMIC_PACKAGES[selectedSeismicPkg] : null;
      const ctr = selectedContractor ? SEISMIC_CONTRACTORS[selectedContractor] : null;
      if (!pkg) return 0;
      const seismicCost = applyGeoCost(pkg.cost + pkg.processingCost, 'seismic');
      const contractorCost = ctr ? (ctr.mobilization + ctr.dailyRate * 35) : 0;
      return seismicCost + contractorCost;
    }
    if (gateId === 'GATE_2') {
      let cost = applyGeoCost(COSTS.explorationWell, 'explorationWell');
      const site = selectedDrillSite && DRILL_SITES[selectedDrillSite] ? DRILL_SITES[selectedDrillSite] : null;
      if (site) cost *= site.costMult;
      if (hasRole('engineer')) {
        cost *= (1 - getRoleBonus('drillingCostReduction'));
      }
      return cost;
    }
    return 0;
  };

  // Notifications & decisions
  const addNotification = (message, type = 'info') => {
    setNotifications(prev => [{
      id: Date.now(),
      message,
      type,
      quarter: currentQuarter.name,
      timestamp: new Date().toLocaleTimeString()
    }, ...prev].slice(0, 15));
  };

  const logDecision = (action, cost, outcome, risks, approvedBy = []) => {
    setDecisions(prev => [{
      id: Date.now(),
      quarter: currentQuarter.name,
      action,
      cost,
      outcome,
      risks,
      budget: budget - cost,
      timestamp: new Date().toLocaleString(),
      justification,
      approvedBy
    }, ...prev]);
    setJustification('');
  };

  const calculateProbability = () => {
    const seismicQuality = projectData.seismicQuality;
    const geologicalType = projectData.geologicalType;

    if (!seismicQuality || !geologicalType) return 0;

    const seismicProb = PROBABILITIES.seismic[seismicQuality] || 0;
    const geoProb = PROBABILITIES.geological[geologicalType] || 0;
    return Math.min(0.95, (seismicProb + geoProb) / 2 + (Math.random() * 0.1 - 0.05));
  };

  const calculateNPV = (reserves, wellCount, dailyProd) => {
    const years = 20;
    const geo = getGeoCharacteristics();

    const annualProd = dailyProd * 365;
    const currentOilPrice = contextOilPrice + (geo ? geo.oilPriceDiscount : 0);

    // Royalty deduction
    const royaltyOption = leaseTerms.royaltyTerms
      ? LEASE_OPTIONS.royaltyTerms.options[leaseTerms.royaltyTerms]
      : null;
    const royaltyRate = calculateRoyaltyRate(royaltyOption, currentOilPrice);

    // Fixed OPEX (annual)
    let fixedOPEX = COSTS.dailyOPEX * 365;
    if (geo) fixedOPEX *= geo.dailyOPEXMultiplier;

    // Variable OPEX (annual, at peak)
    let variableOPEX = dailyProd * COSTS.opexPerBarrel * 365;

    let totalOPEX = fixedOPEX + variableOPEX;
    if (hasRole('operations')) {
      totalOPEX *= (1 - getRoleBonus('operatingCostReduction'));
    }
    if (hasRole('finance')) {
      totalOPEX *= (1 - getRoleBonus('budgetEfficiency'));
    }

    let devCost = wellCount * COSTS.developmentWell + COSTS.facility;
    if (geo) {
      devCost = wellCount * applyGeoCost(COSTS.developmentWell, 'developmentWell') +
                applyGeoCost(COSTS.facility, 'facility');
    }

    if (hasRole('engineer')) {
      devCost *= (1 - getRoleBonus('drillingCostReduction'));
    }

    const baseDeclineRate = geo ? geo.declineRateAnnual : 0.05;
    const declineRate = baseDeclineRate + (projectData.riskDeclineBonus || 0);

    // Apply risk OPEX modifier
    if (projectData.riskOpexModifier) {
      totalOPEX *= (1 + projectData.riskOpexModifier);
    }

    let npv = -totalSpent - devCost;
    for (let year = 1; year <= years; year++) {
      const decline = Math.pow(1 - declineRate, year);
      const declinedRevenue = annualProd * currentOilPrice * (1 - royaltyRate) * decline;
      // Fixed OPEX stays constant, variable scales with decline
      let declinedOPEX = fixedOPEX + variableOPEX * decline;
      if (projectData.riskOpexModifier) declinedOPEX *= (1 + projectData.riskOpexModifier);
      let adjustedOPEX = declinedOPEX;
      if (hasRole('operations')) adjustedOPEX *= (1 - getRoleBonus('operatingCostReduction'));
      if (hasRole('finance')) adjustedOPEX *= (1 - getRoleBonus('budgetEfficiency'));

      const operatingProfit = declinedRevenue - adjustedOPEX;
      const tax = operatingProfit > 0 ? operatingProfit * COSTS.taxRate : 0;
      const netCash = operatingProfit - tax;
      npv += netCash / Math.pow(1 + COSTS.discountRate, year);
    }

    if (geo) {
      npv -= geo.abandonmentCost / Math.pow(1 + COSTS.discountRate, years);
    }

    return npv;
  };

  // Start game
  const startGame = () => {
    if (dispatch('startGame') === '__dispatched__') return;
    if (teamComposition.length === 0) {
      addNotification(t('Please select at least one team role!', 'Выберите хотя бы одну роль в команде!'), 'error');
      return;
    }
    setGameState('playing');
    setShowDecisionGate(false);
    addNotification(t(`Project launched! Current period: ${currentQuarter.name}`, `Проект запущен! Текущий период: ${currentQuarter.name}`), 'success');
    addNotification(t('Complete Phase 1 activities, then proceed to Decision Gate 1', 'Выполните задачи Этапа 1, затем перейдите к Инвестиционному решению 1'), 'info');
  };

  const toggleRole = (roleId) => {
    setTeamComposition(prev =>
      prev.includes(roleId) ? prev.filter(r => r !== roleId) : [...prev, roleId]
    );
  };

  const toggleRoleApproval = (roleId) => {
    if (dispatch('toggleRoleApproval', roleId) === '__dispatched__') return;
    const currentGateId = currentQuarter?.gate;
    if (!currentGateId) return;

    setRoleApprovals(prev => ({
      ...prev,
      [currentGateId]: {
        ...(prev[currentGateId] || {}),
        [roleId]: !(prev[currentGateId]?.[roleId] || false)
      }
    }));
  };

  // Quarter actions
  const selectGeological = (type) => {
    if (dispatch('selectGeological', type) === '__dispatched__') return;
    setProjectData(prev => ({ ...prev, geologicalType: type }));
    addNotification(t(`Geological area selected: ${type.replace('_', ' ')}`, `Выбрана геологическая область: ${type.replace('_', ' ')}`), 'info');
  };

  const secureLease = () => {
    if (dispatch('secureLease') === '__dispatched__') return;
    const lt = leaseTerms;

    // Check all terms are selected
    if (!lt.licenseType || !lt.environmentalScope || !lt.blockSize || !lt.royaltyTerms) {
      addNotification(t('Please complete all lease term selections first!', 'Заполните все условия лицензии!'), 'error');
      return;
    }

    const lic = LEASE_OPTIONS.licenseType.options[lt.licenseType];
    const env = LEASE_OPTIONS.environmentalScope.options[lt.environmentalScope];
    const blk = LEASE_OPTIONS.blockSize.options[lt.blockSize];
    const roy = LEASE_OPTIONS.royaltyTerms.options[lt.royaltyTerms];

    const baseCost = lic.cost + env.cost + blk.cost + blk.permitCost + roy.cost;
    const cost = applyGeoCost(baseCost, 'lease');

    if (budget < cost) {
      addNotification(t('Insufficient budget!', 'Недостаточно бюджета!'), 'error');
      return;
    }
    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setProjectData(prev => ({
      ...prev,
      leaseSecured: true,
      blockReserveMultiplier: blk.reserveMultiplier,
      environmentalDelayRisk: env.delayRisk,
      environmentalDelayDays: env.delayDays,
      licenseRenegotiable: lic.renegotiable || false,
      partnerWI: lic.partnerWI || 0,
    }));

    const geo = getGeoCharacteristics();
    const costNote = geo && geo.leaseCostMultiplier !== 1.0
      ? ` (${geo.leaseCostMultiplier}x ${t('for', 'для')} ${geo.name})`
      : '';

    addNotification(t(`Lease secured and permits obtained ($${(cost/1e6).toFixed(1)}M${costNote})`, `Лицензия получена, разрешения оформлены ($${(cost/1e6).toFixed(1)}M${costNote})`), 'success');
    logDecision(
      t('Secure Lease & Permits', 'Лицензия и разрешения'),
      cost,
      t(`License: ${lic.name}, EIA: ${env.name}, Block: ${blk.name}, Royalty: ${roy.name}`, `Лицензия: ${lic.name}, ОВОС: ${env.name}, Блок: ${blk.name}, Роялти: ${roy.name}`),
      t(`Royalty: ${roy.type === 'sliding' ? '8-20%' : (roy.rate * 100) + '%'}, Env delay risk: ${(env.delayRisk * 100).toFixed(0)}%`, `Роялти: ${roy.type === 'sliding' ? '8-20%' : (roy.rate * 100) + '%'}, Риск эколог. задержки: ${(env.delayRisk * 100).toFixed(0)}%`)
    );
  };

  const revokeLease = () => {
    if (dispatch('revokeLease') === '__dispatched__') return;
    if (!projectData.leaseSecured) return;

    // Recalculate cost from lease terms
    const lt = leaseTerms;
    const lic = LEASE_OPTIONS.licenseType.options[lt.licenseType];
    const env = LEASE_OPTIONS.environmentalScope.options[lt.environmentalScope];
    const blk = LEASE_OPTIONS.blockSize.options[lt.blockSize];
    const roy = LEASE_OPTIONS.royaltyTerms.options[lt.royaltyTerms];
    const baseCost = (lic?.cost || 0) + (env?.cost || 0) + (blk?.cost || 0) + (blk?.permitCost || 0) + (roy?.cost || 0);
    const cost = applyGeoCost(baseCost, 'lease');

    setBudget(prev => prev + cost);
    setTotalSpent(prev => prev - cost);
    setProjectData(prev => ({
      ...prev,
      leaseSecured: false,
      geologicalType: null,
      blockReserveMultiplier: undefined,
      environmentalDelayRisk: undefined,
      environmentalDelayDays: undefined,
      licenseRenegotiable: undefined,
      partnerWI: undefined,
    }));
    setLeaseTerms({ licenseType: null, environmentalScope: null, blockSize: null, royaltyTerms: null });
    addNotification(t('Lease revoked. Budget refunded. You can select a different area.', 'Лицензия отозвана. Бюджет возвращён. Можно выбрать другую область.'), 'info');
  };

  const startSeismicAcquisition = (packageType) => {
    if (dispatch('startSeismicAcquisition', packageType) === '__dispatched__') return;
    const alreadyPaid = decisions.some(d => d.action.includes('FID 1'));
    const pkg = SEISMIC_PACKAGES[packageType];
    const baseCost = pkg.cost + pkg.processingCost;
    const cost = alreadyPaid ? 0 : applyGeoCost(baseCost, 'seismic');

    if (!alreadyPaid && budget < cost) {
      addNotification(t('Insufficient budget for seismic survey!', 'Недостаточно бюджета для сейсморазведки!'), 'error');
      return;
    }

    const geoType = projectData.geologicalType;
    if (!geoType) {
      addNotification(t('Error: Geological type not selected!', 'Ошибка: геологический тип не выбран!'), 'error');
      return;
    }

    if (!alreadyPaid) {
      setBudget(prev => prev - cost);
      setTotalSpent(prev => prev + cost);
    }

    // Environmental delay risk from lease terms
    const envDelayRisk = projectData.environmentalDelayRisk || 0;
    let envDelayMonths = 0;
    if (envDelayRisk > 0 && Math.random() < envDelayRisk) {
      const delayCost = applyGeoCost(500000, 'lease');
      setBudget(prev => prev - delayCost);
      setTotalSpent(prev => prev + delayCost);
      envDelayMonths = 0.5 + Math.random() * 0.5; // 0.5–1.0 months
      addNotification(t(`Regulatory delay! Environmental compliance issue added $${(delayCost/1e6).toFixed(1)}M to costs.`, `Регуляторная задержка! Проблема экологического соответствия: +$${(delayCost/1e6).toFixed(1)}M к затратам.`), 'warning');
    }

    // Contractor schedule impact (standard = base, budget = slower, premium = faster)
    let contractorDelayMonths = 0;
    if (selectedContractor === 'geoscan') contractorDelayMonths = 1.5;
    else if (selectedContractor === 'seismictech') contractorDelayMonths = -0.5;

    const newDelays = [];
    if (contractorDelayMonths !== 0) {
      newDelays.push({ phase: 'Q2_Y1', months: contractorDelayMonths, reason: contractorDelayMonths > 0 ? 'Budget contractor (slower mobilization)' : 'Premium contractor (faster execution)', reasonRu: contractorDelayMonths > 0 ? 'Бюджетный подрядчик (медленная мобилизация)' : 'Премиум подрядчик (ускоренное выполнение)' });
    }
    if (envDelayMonths > 0) {
      newDelays.push({ phase: 'Q2_Y1', months: Math.round(envDelayMonths * 10) / 10, reason: 'Environmental compliance delay', reasonRu: 'Задержка из-за экологических требований' });
    }

    setProjectData(prev => ({
      ...prev,
      seismicPackage: packageType,
      seismicQuality: pkg.quality,
      delays: [...(prev.delays || []), ...newDelays],
    }));

    setSeismicStep(1);
    const msgData = SEISMIC_ACQUISITION_MESSAGES[packageType] || SEISMIC_ACQUISITION_MESSAGES.standard_3d;
    const messagesEn = msgData.en || msgData;
    const messagesRu = msgData.ru || messagesEn;
    setSeismicInProgress({ phase: 'acquisition', message: messagesEn[0], progress: 0, currentStep: 0, messagesEn, messagesRu });

    let step = 0;
    const interval = setInterval(() => {
      step++;
      const msgIndex = Math.min(step, messagesEn.length - 1);
      setSeismicInProgress(prev => prev ? {
        ...prev,
        progress: Math.min(step * 10, 90),
        message: messagesEn[msgIndex],
        currentStep: msgIndex,
      } : prev);
    }, 400);

    setTimeout(() => {
      clearInterval(interval);
      setSeismicInProgress(prev => prev ? {
        ...prev,
        progress: 100,
        message: t('Acquisition complete — data ready for review', 'Съёмка завершена — данные готовы к анализу')
      } : prev);

      setTimeout(() => {
        const rawData = generateRawSeismicData(packageType, geoType);
        setRawSeismicData(rawData);

        let seismicProb = pkg.qualityScore;
        if (selectedContractor && SEISMIC_CONTRACTORS[selectedContractor]) {
          seismicProb += SEISMIC_CONTRACTORS[selectedContractor].qualityMod;
        }
        const geoProb = PROBABILITIES.geological[geoType] || 0;
        if (hasRole('geologist')) {
          seismicProb += getRoleBonus('seismicQualityBoost');
        }
        const combinedProb = Math.min(0.95, (seismicProb + geoProb) / 2 + (Math.random() * 0.1 - 0.05));
        const interpretation = generateSeismicInterpretation(packageType, geoType);

        setProjectData(prev => ({
          ...prev,
          seismicInterpretation: interpretation,
          probabilityOfSuccess: combinedProb
        }));

        const geo = getGeoCharacteristics();
        const costMsg = alreadyPaid
          ? t('(already funded at Gate 1)', '(уже оплачено на FID 1)')
          : geo && geo.seismicCostMultiplier !== 1.0
            ? `($${(cost/1e6).toFixed(1)}M - ${geo.seismicCostMultiplier}x ${t('for', 'для')} ${geo.name})`
            : `($${(cost/1e6).toFixed(1)}M)`;
        addNotification(t(`Seismic ${pkg.name} acquired ${costMsg}`, `Сейсмические данные ${pkg.name} получены ${costMsg}`), 'success');
        addNotification(t('Raw field data ready for your review. Examine the seismic section below.', 'Полевые данные готовы к анализу. Изучите сейсмический разрез ниже.'), 'info');
        if (hasRole('geologist')) {
          addNotification(t('Geologist expertise: Enhanced seismic interpretation (+10%)', 'Геолог: улучшенная интерпретация сейсмики (+10%)'), 'success');
        }

        setSeismicInProgress(null);
        setSeismicStep(2);
      }, 500);
    }, 4000);
  };

  const startSeismicProcessing = (workflowId) => {
    if (dispatch('startSeismicProcessing', workflowId) === '__dispatched__') return;
    const workflow = PROCESSING_WORKFLOWS[workflowId];

    const processingCost = applyGeoCost(workflow.cost || 0, 'seismic');
    if (processingCost > 0) {
      if (budget < processingCost) {
        addNotification(t(`Insufficient budget for ${workflow.name}! Need $${(processingCost/1e6).toFixed(1)}M`, `Недостаточно бюджета на ${workflow.name}! Нужно $${(processingCost/1e6).toFixed(1)}M`), 'error');
        return;
      }
      setBudget(prev => prev - processingCost);
      setTotalSpent(prev => prev + processingCost);
    }

    // Processing schedule impact (standard = base, advanced/psdm = extra time)
    let processingDelayMonths = 0;
    if (workflowId === 'psdm') processingDelayMonths = 1.5;
    else if (workflowId === 'advanced') processingDelayMonths = 0.5;
    if (processingDelayMonths > 0) {
      setProjectData(prev => ({
        ...prev,
        delays: [...(prev.delays || []), { phase: 'Q2_Y1', months: processingDelayMonths, reason: `${workflow.name} (extended processing)`, reasonRu: `${workflow.nameRu} (расширенная обработка)` }],
      }));
    }

    setProcessingWorkflow(workflowId);
    setSeismicStep(4);

    const messagesEn = workflow.messages;
    const messagesRu = workflow.messagesRu || messagesEn;
    setSeismicInProgress({ phase: 'processing', message: messagesEn[0], progress: 0, currentStep: 0, messagesEn, messagesRu });

    let step = 0;
    const totalSteps = messagesEn.length;
    const interval = setInterval(() => {
      step++;
      const msgIndex = Math.min(step, messagesEn.length - 1);
      setSeismicInProgress(prev => prev ? {
        ...prev,
        progress: Math.min(Math.floor((step / totalSteps) * 90), 90),
        message: messagesEn[msgIndex],
        currentStep: msgIndex,
      } : prev);
    }, 500);

    setTimeout(() => {
      clearInterval(interval);
      setSeismicInProgress(prev => prev ? {
        ...prev,
        progress: 100,
        message: t('Processing complete — results ready', 'Обработка завершена — результаты готовы')
      } : prev);

      setTimeout(() => {
        const multiplier = workflow.qualityMultiplier;
        setProjectData(prev => {
          const interp = { ...prev.seismicInterpretation };
          interp.structuralConfidence = Math.min(0.95, interp.structuralConfidence * multiplier);
          interp.volumetricConfidence = Math.min(0.95, interp.volumetricConfidence * multiplier);
          interp.fluidConfidence = Math.min(0.95, interp.fluidConfidence * multiplier);
          return {
            ...prev,
            seismicInterpretation: interp,
            seismicComplete: true
          };
        });

        addNotification(t(`${workflow.name} complete ($${(processingCost/1e6).toFixed(1)}M). Seismic processing finished.`, `${workflow.name} завершена ($${(processingCost/1e6).toFixed(1)}M). Обработка сейсмики завершена.`), 'info');

        setSeismicInProgress(null);
        setSeismicStep(5);
      }, 500);
    }, totalSteps * 500 + 1000);
  };

  const runAdditionalStudy = () => {
    if (dispatch('runAdditionalStudy') === '__dispatched__') return;
    const cost = 2000000;
    if (budget < cost) {
      addNotification(t('Insufficient budget for additional study!', 'Недостаточно бюджета для дополнительного исследования!'), 'error');
      return;
    }

    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setAdditionalStudy(true);

    setProjectData(prev => {
      const interp = { ...prev.seismicInterpretation };
      interp.structuralConfidence = Math.min(0.95, interp.structuralConfidence + 0.15);
      interp.volumetricConfidence = Math.min(0.95, interp.volumetricConfidence + 0.12);
      interp.fluidConfidence = Math.min(0.95, interp.fluidConfidence + 0.10);
      if (!interp.dhiPresent && Math.random() < 0.3) {
        interp.dhiPresent = true;
        interp.dhiTypes = ['Amplitude anomaly (reprocessed)'];
      }
      // Remove first risk that can be mitigated by additional study
      if (interp.risks.length > 0) {
        const idx = interp.risks.findIndex(r => {
          const effect = RISK_EFFECTS[r];
          return effect && effect.mitigatedBy === 'additionalStudy';
        });
        if (idx >= 0) {
          interp.risks = [...interp.risks.slice(0, idx), ...interp.risks.slice(idx + 1)];
        }
      }
      const newProb = Math.min(0.95, prev.probabilityOfSuccess + 0.05);
      return { ...prev, seismicInterpretation: interp, probabilityOfSuccess: newProb };
    });

    addNotification(t('Additional seismic reprocessing complete. Confidence levels improved (+5% probability).', 'Дополнительная переобработка сейсмики завершена. Достоверность повышена (+5% вероятности).'), 'success');
    logDecision(t('Additional Seismic Study', 'Дополнительное сейсмическое исследование'), cost, t('Confidence improved', 'Достоверность повышена'), t('Reduced uncertainty', 'Снижение неопределённости'));
  };

  const obtainDrillingPermit = () => {
    if (dispatch('obtainDrillingPermit') === '__dispatched__') return;

    // Fault seal mitigation: favorable assessment + geologist → remove 'Fault seal uncertainty'
    if (riskAssessment === 'favorable' && hasRole('geologist')) {
      setProjectData(prev => {
        const interp = prev.seismicInterpretation ? { ...prev.seismicInterpretation } : null;
        if (interp && interp.risks) {
          const idx = interp.risks.indexOf('Fault seal uncertainty');
          if (idx >= 0) {
            interp.risks = [...interp.risks.slice(0, idx), ...interp.risks.slice(idx + 1)];
            addNotification(t('Geologist analysis + favorable assessment: Fault seal risk mitigated', 'Анализ геолога + благоприятная оценка: риск герметичности разлома снижен'), 'success');
          }
        }
        return { ...prev, drillingPermit: true, seismicInterpretation: interp || prev.seismicInterpretation };
      });
    } else {
      setProjectData(prev => ({ ...prev, drillingPermit: true }));
    }

    addNotification(t('Drilling permit approved', 'Разрешение на бурение получено'), 'success');
  };

  const drillExplorationWell = (alreadyPaid = false) => {
    if (dispatch('drillExplorationWell', alreadyPaid) === '__dispatched__') return;
    const baseCost = COSTS.explorationWell;
    let cost = applyGeoCost(baseCost, 'explorationWell');

    // Drill site cost multiplier
    const siteData = selectedDrillSite && DRILL_SITES[selectedDrillSite] ? DRILL_SITES[selectedDrillSite] : null;
    if (siteData) {
      cost *= siteData.costMult;
    }

    if (hasRole('engineer') && !alreadyPaid) {
      const reduction = getRoleBonus('drillingCostReduction');
      cost = cost * (1 - reduction);
      addNotification(t(`Engineer expertise: Drilling cost optimized (-${(reduction*100).toFixed(0)}%)`, `Буровой инженер: стоимость бурения оптимизирована (-${(reduction*100).toFixed(0)}%)`), 'success');
    }

    if (!alreadyPaid) {
      if (budget < cost) {
        addNotification(t('Insufficient budget!', 'Недостаточно бюджета!'), 'error');
        return false;
      }

      setBudget(prev => prev - cost);
      setTotalSpent(prev => prev + cost);
    }

    let prob = projectData.probabilityOfSuccess || calculateProbability();

    if (siteData) {
      prob += siteData.probMod;
      const costPct = siteData.costMult !== 1.0 ? `, ${t('cost', 'стоимость')} ×${siteData.costMult.toFixed(2)}` : '';
      addNotification(t('Drilling at ' + siteData.label + ' (probability: ' + (siteData.probMod >= 0 ? '+' : '') + (siteData.probMod * 100).toFixed(0) + '%' + costPct + ')', 'Бурение на ' + (siteData.labelRu || siteData.label) + ' (вероятность: ' + (siteData.probMod >= 0 ? '+' : '') + (siteData.probMod * 100).toFixed(0) + '%' + costPct + ')'), 'info');
      // Drill site schedule delay
      if (siteData.timeMo > 0) {
        setProjectData(prev => ({
          ...prev,
          delays: [...(prev.delays || []), { phase: 'Q4_Y1', months: siteData.timeMo, reason: `Drill site ${selectedDrillSite} (deeper target)`, reasonRu: `Участок ${selectedDrillSite} (глубокая цель)` }],
        }));
      }
    }

    if (hasRole('geologist')) {
      prob += getRoleBonus('probabilityBoost');
      prob = Math.min(0.95, prob);
    }

    // Apply seismic risk penalties
    const interp = projectData.seismicInterpretation;
    let riskOpexMod = 0, riskProdMod = 0, riskDeclineBonus = 0;
    if (interp && interp.risks && interp.risks.length > 0) {
      let totalPenalty = 0;
      interp.risks.forEach(riskName => {
        const effect = RISK_EFFECTS[riskName];
        if (effect) {
          totalPenalty += effect.probPenalty;
          if (effect.opexModifier) riskOpexMod += effect.opexModifier;
          if (effect.productionModifier) riskProdMod += effect.productionModifier;
          if (effect.declineRateBonus) riskDeclineBonus += effect.declineRateBonus;
        }
      });
      prob += totalPenalty;
      if (totalPenalty !== 0) {
        addNotification(t(`Seismic risks (${interp.risks.length}): ${(totalPenalty*100).toFixed(0)}% probability adjustment`, `Сейсмические риски (${interp.risks.length}): ${(totalPenalty*100).toFixed(0)}% корректировка вероятности`), 'warning');
      }
    }
    prob = Math.max(0.01, prob);

    const success = Math.random() < prob;

    if (success) {
      const geo = getGeoCharacteristics();

      const minReserves = geo ? geo.reserveRangeMin : 10000000;
      const maxReserves = geo ? geo.reserveRangeMax : 60000000;
      const blockMult = projectData.blockReserveMultiplier || 1.0;
      const siteMult = siteData ? siteData.reserveMult : 1.0;
      let reserves = Math.floor(Math.random() * (maxReserves - minReserves) + minReserves) * blockMult * siteMult;

      if (hasRole('geologist')) {
        const accuracyBonus = getRoleBonus('reserveAccuracy');
        const variation = (1 - accuracyBonus) * 0.3;
        reserves = reserves * (1 + (Math.random() * variation * 2 - variation));
      }

      // Apply risk effects to reserves
      if (interp && interp.risks) {
        interp.risks.forEach(riskName => {
          const effect = RISK_EFFECTS[riskName];
          if (effect && effect.reserveModifier) {
            reserves = Math.floor(reserves * (1 + effect.reserveModifier));
          }
        });
      }

      let quality = 'medium';
      if (geo && geo.oilQualityWeights) {
        const rand = Math.random();
        const weights = geo.oilQualityWeights;
        if (rand < weights.heavy) quality = 'heavy';
        else if (rand < weights.heavy + weights.medium) quality = 'medium';
        else quality = 'light';
      } else {
        quality = Math.random() > 0.5 ? 'light' : Math.random() > 0.5 ? 'medium' : 'heavy';
      }

      setProjectData(prev => ({
        ...prev,
        oilDiscovered: true,
        reserveEstimate: Math.floor(reserves),
        oilQuality: quality,
        riskOpexModifier: riskOpexMod,
        riskProductionModifier: riskProdMod,
        riskDeclineBonus: riskDeclineBonus,
      }));
      setWells(prev => ({ ...prev, exploration: prev.exploration + 1, successful: prev.successful + 1 }));

      // Generate well report for student review
      const report = generateWellReport({
        seismicInterpretation: interp,
        geologicalType: projectData.geologicalType,
        drillSite: selectedDrillSite,
        success: true,
        reserves: Math.floor(reserves),
        oilQuality: quality,
        drillingCost: cost,
      });
      setWellReport(report);
      setShowWellReport(true);

      const geoNote = geo ? t(` (${geo.name} typical range)`, ` (${geo.name} типичный диапазон)`) : '';
      const qualityRu = quality === 'light' ? 'лёгкой' : quality === 'medium' ? 'средней' : 'тяжёлой';
      addNotification(t(`OIL DISCOVERED! Estimated ${(reserves/1e6).toFixed(1)}M barrels of ${quality} crude${geoNote}`, `НЕФТЬ ОБНАРУЖЕНА! Оценка ${(reserves/1e6).toFixed(1)}M баррелей ${qualityRu} нефти${geoNote}`), 'success');
      return true;
    } else {
      setWells(prev => ({ ...prev, exploration: prev.exploration + 1, dry: prev.dry + 1 }));
      setProjectData(prev => ({ ...prev, oilDiscovered: false }));
      setDryHoleHistory(prev => [...prev, { attempt: prev.length + 1, type: t('Exploration', 'Разведка'), site: selectedDrillSite, cost, result: t('DRY HOLE', 'СУХАЯ СКВАЖИНА'), success: false }]);
      addNotification(t('Dry hole - no commercial oil found. Consider your options.', 'Сухая скважина — промышленная нефть не обнаружена. Рассмотрите варианты.'), 'warning');

      // Generate well report — show before transitioning to dry_hole
      const reportDry = generateWellReport({
        seismicInterpretation: interp,
        geologicalType: projectData.geologicalType,
        drillSite: selectedDrillSite,
        success: false,
        reserves: null,
        oilQuality: null,
        drillingCost: cost,
      });
      setWellReport(reportDry);
      setShowWellReport(true);
      // Note: setGameState('dry_hole') is deferred to dismissWellReport
      return false;
    }
  };

  const drillAppraisalWells = () => {
    if (dispatch('drillAppraisalWells') === '__dispatched__') return;
    if (!appraisalStrategy) {
      addNotification(t('Please select an appraisal strategy first!', 'Сначала выберите стратегию оценки!'), 'error');
      return;
    }
    const strat = APPRAISAL_STRATEGIES[appraisalStrategy];
    if (!strat) return;

    let totalCost = applyGeoCost(strat.baseCost, 'appraisalWell');
    if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
      totalCost *= (1 + FEED_STUDY_OPTIONS[feedStudy].appraisalCostMod);
    }
    if (strat.includesWellTest && wellTestType) {
      totalCost += WELL_TEST_TYPES[wellTestType]?.cost || 0;
    }
    if (hasRole('engineer')) {
      totalCost *= (1 - getRoleBonus('drillingCostReduction'));
    }

    if (budget < totalCost) {
      addNotification(t('Insufficient budget for appraisal program!', 'Недостаточно бюджета для программы оценки!'), 'error');
      return;
    }

    setBudget(prev => prev - totalCost);
    setTotalSpent(prev => prev + totalCost);
    setWells(prev => ({ ...prev, appraisal: strat.wells }));

    // Schedule delays from appraisal choices (standard = base, premium = extra)
    const appraisalDelays = [];
    if (appraisalStrategy === 'comprehensive') {
      appraisalDelays.push({ phase: 'H1_Y2', months: 1.5, reason: 'Comprehensive appraisal (3 wells + extended testing)', reasonRu: 'Комплексная оценка (3 скважины + расширенные испытания)' });
    }
    if (strat.includesWellTest && wellTestType === 'extended') {
      appraisalDelays.push({ phase: 'H1_Y2', months: 0.75, reason: 'Extended Well Test (2–4 weeks)', reasonRu: 'Расширенное испытание ГДИС (2–4 недели)' });
    }
    if (appraisalDelays.length > 0) {
      setProjectData(prev => ({
        ...prev,
        delays: [...(prev.delays || []), ...appraisalDelays],
      }));
    }

    let range = strat.uncertaintyRange;
    if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
      range *= (1 - FEED_STUDY_OPTIONS[feedStudy].uncertaintyReduction);
    }
    if (strat.includesWellTest && wellTestType) {
      range -= WELL_TEST_TYPES[wellTestType]?.accuracyBonus || 0;
      range = Math.max(0.03, range);
    }
    if (hasRole('geologist')) {
      range *= (1 - getRoleBonus('reserveAccuracy') * 0.5);
    }
    if (hasRole('engineer')) {
      range *= 0.9;
    }

    const refinement = 1 + (Math.random() * range * 2 - range);
    const p50 = Math.floor(projectData.reserveEstimate * refinement);
    const p10 = Math.floor(p50 * (1 - range));
    const p90 = Math.floor(p50 * (1 + range));

    // Generate technical appraisal data
    const appraisalTechData = generateAppraisalData({
      wellReport,
      seismicInterpretation: projectData.seismicInterpretation,
      geologicalType: projectData.geologicalType,
      appraisalStrategy,
      wellTestType: strat.includesWellTest ? wellTestType : null,
      reserveEstimateP50: p50,
      oilQuality: projectData.oilQuality,
    });

    setProjectData(prev => ({
      ...prev,
      reserveEstimate: p50,
      appraisalComplete: true,
      appraisalStrategy: appraisalStrategy,
      appraisalWellTest: wellTestType,
      appraisalP10: p10,
      appraisalP50: p50,
      appraisalP90: p90,
      appraisalUncertaintyRange: range,
      appraisalTechData,
    }));

    addNotification(t(`Appraisal complete: ${strat.name} (${strat.wells} wells). Reserves refined to ${(p50/1e6).toFixed(1)}M bbl (P10: ${(p10/1e6).toFixed(1)}M, P90: ${(p90/1e6).toFixed(1)}M)`, `Оценка завершена: ${strat.name} (${strat.wells} скважин). Запасы уточнены до ${(p50/1e6).toFixed(1)}M бар (P10: ${(p10/1e6).toFixed(1)}M, P90: ${(p90/1e6).toFixed(1)}M)`), 'success');
  };

  const approveDevelopmentPlan = (wellCount) => {
    if (dispatch('approveDevelopmentPlan', wellCount) === '__dispatched__') return;
    const devCost = wellCount * COSTS.developmentWell + COSTS.facility;
    const estimatedProd = wellCount * 2000;
    const npv = calculateNPV(projectData.reserveEstimate, wellCount, estimatedProd);

    setProjectData(prev => ({
      ...prev,
      costEstimate: true,
      developmentPlan: {
        wellCount,
        estimatedCost: devCost,
        estimatedProduction: estimatedProd,
        npv
      }
    }));

    addNotification(t(`Development plan approved: ${wellCount} wells, NPV: $${(npv/1e6).toFixed(1)}M`, `План разработки утверждён: ${wellCount} скважин, NPV: $${(npv/1e6).toFixed(1)}M`), 'success');
  };

  const confirmWellZones = (mode, allocation) => {
    if (dispatch('confirmWellZones', mode, allocation) === '__dispatched__') return;
    setProjectData(prev => ({
      ...prev,
      wellPlacementMode: mode,
      wellZoneAllocation: mode === 'manual' ? allocation : null,
    }));

    if (mode === 'manual' && allocation) {
      const parts = Object.entries(allocation)
        .filter(([, n]) => n > 0)
        .map(([z, n]) => `${ts(WELL_ZONES[z], 'name')}: ${n}`);
      logDecision(t('Well Zone Placement', 'Размещение скважин по зонам'), 0, t(`Manual — ${parts.join(', ')}`, `Ручное — ${parts.join(', ')}`), t('Zone-specific production variance', 'Зональная вариация добычи'));
      addNotification(t(`Well placement confirmed: ${parts.join(', ')}`, `Размещение скважин подтверждено: ${parts.join(', ')}`), 'success');
    } else {
      logDecision(t('Well Zone Placement', 'Размещение скважин по зонам'), 0, t('Automatic placement', 'Автоматическое размещение'), t('Random zone distribution', 'Случайное распределение по зонам'));
      addNotification(t('Automatic well placement selected', 'Выбрано автоматическое размещение скважин'), 'info');
    }
  };

  const secureLoan = () => {
    if (dispatch('secureLoan') === '__dispatched__') return;
    const plan = projectData.developmentPlan;
    if (!plan) return;

    let cost = plan.estimatedCost;
    if (hasRole('engineer')) {
      cost = cost * (1 - getRoleBonus('drillingCostReduction'));
    }

    const shortfall = cost - budget;
    if (shortfall <= 0) {
      addNotification(t('Budget is sufficient — no loan needed.', 'Бюджет достаточен — кредит не нужен.'), 'info');
      return;
    }

    const loanAmount = Math.ceil(shortfall * 1.2);
    let interestRate = 0.12;

    if (hasRole('finance')) {
      interestRate -= getRoleBonus('betterFinancing');
      addNotification(t(`Finance Manager: Negotiated better loan terms (${(interestRate * 100).toFixed(1)}% vs 12%)`, `Финансовый директор: договорился о лучших условиях кредита (${(interestRate * 100).toFixed(1)}% вместо 12%)`), 'success');
    }

    const totalRepayment = Math.floor(loanAmount * (1 + interestRate));

    const loanInterestAmount = totalRepayment - loanAmount;

    setBudget(prev => prev + loanAmount);
    setTotalSpent(prev => prev + loanInterestAmount);

    // Store loan info for display during production
    setProjectData(prev => ({
      ...prev,
      loanAmount: (prev.loanAmount || 0) + loanAmount,
      loanInterest: (prev.loanInterest || 0) + loanInterestAmount,
      loanSource: prev.loanSource || 'h1y3',
    }));

    addNotification(
      t(`Project finance secured: $${(loanAmount/1e6).toFixed(1)}M loan at ${(interestRate*100).toFixed(1)}% interest. Repayment: $${(totalRepayment/1e6).toFixed(1)}M`, `Проектное финансирование получено: кредит $${(loanAmount/1e6).toFixed(1)}M под ${(interestRate*100).toFixed(1)}%. Погашение: $${(totalRepayment/1e6).toFixed(1)}M`),
      'success'
    );
    logDecision(
      t('Secure Project Finance Loan', 'Проектный кредит'),
      loanInterestAmount,
      t(`Loan: $${(loanAmount/1e6).toFixed(1)}M, Interest: $${(loanInterestAmount/1e6).toFixed(1)}M`, `Кредит: $${(loanAmount/1e6).toFixed(1)}M, Проценты: $${(loanInterestAmount/1e6).toFixed(1)}M`),
      t('Debt increases project risk, reduces NPV', 'Долг увеличивает риск проекта, снижает NPV')
    );
  };

  // Pre-appraisal financing: exploration loan (higher rate, pre-reserves)
  const secureAppraisalLoan = () => {
    if (dispatch('secureAppraisalLoan') === '__dispatched__') return;
    if (!appraisalStrategy) return;

    const strat = APPRAISAL_STRATEGIES[appraisalStrategy];
    let totalCost = applyGeoCost(strat.baseCost, 'appraisalWell');
    if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
      totalCost *= (1 + FEED_STUDY_OPTIONS[feedStudy].appraisalCostMod);
    }
    if (strat.includesWellTest && wellTestType) {
      totalCost += WELL_TEST_TYPES[wellTestType]?.cost || 0;
    }
    if (hasRole('engineer')) {
      totalCost *= (1 - getRoleBonus('drillingCostReduction'));
    }

    const shortfall = totalCost - budget;
    if (shortfall <= 0) {
      addNotification(t('Budget is sufficient — no loan needed.', 'Бюджет достаточен — кредит не нужен.'), 'info');
      return;
    }

    const loanAmount = Math.ceil(shortfall * 1.3); // 30% buffer (higher risk pre-appraisal)
    let interestRate = 0.15; // 15% — higher than 12% project finance (no confirmed reserves)

    if (hasRole('finance')) {
      interestRate -= getRoleBonus('betterFinancing');
      addNotification(t(`Finance Manager: Negotiated better loan terms (${(interestRate * 100).toFixed(1)}% vs 15%)`, `Финансовый директор: договорился о лучших условиях кредита (${(interestRate * 100).toFixed(1)}% вместо 15%)`), 'success');
    }

    const totalRepayment = Math.floor(loanAmount * (1 + interestRate));
    const interestCost = totalRepayment - loanAmount;

    setBudget(prev => prev + loanAmount);
    setTotalSpent(prev => prev + interestCost);
    setProjectData(prev => ({
      ...prev,
      loanAmount: (prev.loanAmount || 0) + loanAmount,
      loanInterest: (prev.loanInterest || 0) + interestCost,
      loanSource: prev.loanSource || 'appraisal',
    }));

    addNotification(
      t(`Exploration finance secured: $${(loanAmount/1e6).toFixed(1)}M loan at ${(interestRate*100).toFixed(1)}% interest. Repayment: $${(totalRepayment/1e6).toFixed(1)}M`, `Разведочное финансирование получено: кредит $${(loanAmount/1e6).toFixed(1)}M под ${(interestRate*100).toFixed(1)}%. Погашение: $${(totalRepayment/1e6).toFixed(1)}M`),
      'success'
    );
    logDecision(
      t('Secure Appraisal Finance', 'Финансирование оценки'),
      interestCost,
      t(`Loan: $${(loanAmount/1e6).toFixed(1)}M at ${(interestRate*100).toFixed(1)}%, Interest: $${(interestCost/1e6).toFixed(1)}M`, `Кредит: $${(loanAmount/1e6).toFixed(1)}M под ${(interestRate*100).toFixed(1)}%, Проценты: $${(interestCost/1e6).toFixed(1)}M`),
      t('Pre-appraisal debt — higher rate due to unconfirmed reserves', 'Долг до оценки — повышенная ставка из-за неподтверждённых запасов')
    );
  };

  // Pre-appraisal partner (farm-in): partner funds 60% of appraisal cost, takes 25% reserves
  const appraisalPartner = () => {
    if (dispatch('appraisalPartner') === '__dispatched__') return;
    if (!appraisalStrategy) return;

    const strat = APPRAISAL_STRATEGIES[appraisalStrategy];
    let totalCost = applyGeoCost(strat.baseCost, 'appraisalWell');
    if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
      totalCost *= (1 + FEED_STUDY_OPTIONS[feedStudy].appraisalCostMod);
    }
    if (strat.includesWellTest && wellTestType) {
      totalCost += WELL_TEST_TYPES[wellTestType]?.cost || 0;
    }
    if (hasRole('engineer')) {
      totalCost *= (1 - getRoleBonus('drillingCostReduction'));
    }

    const partnerContribution = Math.ceil(totalCost * 0.6); // Partner pays 60%

    setBudget(prev => prev + partnerContribution);
    setProjectData(prev => ({
      ...prev,
      reserveEstimate: Math.floor(prev.reserveEstimate * 0.75), // Partner takes 25%
      probabilityOfSuccess: Math.min(0.95, (prev.probabilityOfSuccess || 0) + 0.05),
      appraisalPartnerUsed: true,
    }));

    addNotification(
      t(`Appraisal partner secured! +$${(partnerContribution/1e6).toFixed(1)}M funding. Partner takes 25% reserve interest, +5% probability bonus.`, `Партнёр по оценке привлечён! +$${(partnerContribution/1e6).toFixed(1)}M финансирования. Партнёр получает 25% запасов, +5% бонус вероятности.`),
      'success'
    );
    logDecision(
      t('Invite Appraisal Partner (Farm-in)', 'Привлечение партнёра (Farm-in)'),
      0,
      t(`Partner contributes $${(partnerContribution/1e6).toFixed(1)}M (60% of appraisal). Reserves reduced by 25%, probability +5%`, `Партнёр вносит $${(partnerContribution/1e6).toFixed(1)}M (60% оценки). Запасы -25%, вероятность +5%`),
      t('Reserve dilution in exchange for funding and expertise', 'Размытие запасов в обмен на финансирование и экспертизу')
    );
  };

  // Phase 1: Drill production wells only
  const executeWellDrilling = () => {
    if (dispatch('executeWellDrilling') === '__dispatched__') return;
    const plan = projectData.developmentPlan;
    if (!plan) return;

    // Calculate cost with zone cost multipliers if manual placement
    const zoneAlloc = projectData.wellZoneAllocation;
    let wellCost;
    if (zoneAlloc) {
      wellCost = Object.entries(zoneAlloc).reduce((sum, [zoneId, count]) => {
        if (!count) return sum;
        const zoneMult = WELL_ZONES[zoneId]?.costMultiplier || 1.0;
        return sum + count * COSTS.developmentWell * zoneMult;
      }, 0);
    } else {
      wellCost = plan.wellCount * COSTS.developmentWell;
    }

    // Apply execution strategy modifier from FID
    if (projectData.executionCapexModifier) {
      wellCost *= (1 + projectData.executionCapexModifier);
    }

    if (hasRole('engineer')) {
      const reduction = getRoleBonus('drillingCostReduction');
      wellCost = Math.floor(wellCost * (1 - reduction));
      addNotification(t(`Engineer: Drilling costs optimized (-${(reduction*100).toFixed(0)}%)`, `Инженер: затраты на бурение оптимизированы (-${(reduction*100).toFixed(0)}%)`), 'success');
    }

    if (budget < wellCost) {
      addNotification(t('Insufficient budget for well drilling!', 'Недостаточно бюджета для бурения скважин!'), 'error');
      return;
    }

    setBudget(prev => prev - wellCost);
    setTotalSpent(prev => prev + wellCost);
    setWells(prev => ({ ...prev, production: plan.wellCount }));
    setProjectData(prev => ({
      ...prev,
      wellsComplete: true,
      wellDrillingCost: wellCost,
      detailedWellMode: true,
      wellCompletionSelections: {},
      wellStartupGroups: {},
      sidetrackHistory: [],
      wellReviewCosts: 0,
    }));

    // Always generate individual wells for well review step
    const geo = getGeoCharacteristics();
    const uncertainty = projectData.appraisalUncertaintyRange || 0.15;
    const newWells = generateIndividualWells(plan.wellCount, geo, zoneAlloc, uncertainty);
    setIndividualWells(newWells);

    const ipRange = newWells.map(w => w.ip);
    addNotification(
      t(`${plan.wellCount} wells drilled. IP range: ${Math.min(...ipRange).toLocaleString()}-${Math.max(...ipRange).toLocaleString()} bpd`,
        `${plan.wellCount} скважин пробурено. Диапазон дебитов: ${Math.min(...ipRange).toLocaleString()}-${Math.max(...ipRange).toLocaleString()} б/д`),
      'success'
    );
    const badWells = newWells.filter(w => w.substandard);
    if (badWells.length > 0) {
      const names = badWells.map(w => w.id).join(', ');
      addNotification(
        t(`Warning: ${badWells.length} well(s) substandard (${names}). Actual IP below expectations.`,
          `Внимание: ${badWells.length} скважин(а) ниже ожиданий (${names}). Фактический дебит ниже прогноза.`),
        'warning'
      );
    }

    logDecision(t('Drill Production Wells', 'Бурение добывающих скважин'), wellCost, t(`${plan.wellCount} wells drilled`, `${plan.wellCount} скважин пробурено`), t('Well performance risk', 'Риск производительности скважин'));
  };

  // ── Well Review actions (between drilling and facilities) ──────────────

  const sidetrackWell = (wellId, action) => {
    if (dispatch('sidetrackWell', wellId, action) === '__dispatched__') return;
    const well = individualWells.find(w => w.id === wellId);
    if (!well || !well.substandard) return;

    if (action === 'accept') {
      setProjectData(prev => ({
        ...prev,
        sidetrackHistory: [...(prev.sidetrackHistory || []), {
          wellId, action: 'accept', cost: 0, oldIP: well.ip, newIP: well.ip,
        }],
      }));
      addNotification(t(`${wellId}: Accepted as-is (IP: ${well.ip} bpd)`, `${wellId}: Принято как есть (дебит: ${well.ip} б/д)`), 'info');
      return;
    }

    if (action === 'sidetrack') {
      const cost = Math.floor(SIDETRACK_CONFIG.sidetrackCostMin +
        Math.random() * (SIDETRACK_CONFIG.sidetrackCostMax - SIDETRACK_CONFIG.sidetrackCostMin));
      if (budget < cost) {
        addNotification(t('Insufficient budget for sidetrack!', 'Недостаточно бюджета для зарезки!'), 'error');
        return;
      }
      const geo = getGeoCharacteristics();
      const newWell = generateSingleWell(
        parseInt(wellId.replace('W-', '')),
        well.zone,
        geo,
        projectData.appraisalUncertaintyRange || 0.15,
        SIDETRACK_CONFIG.sidetrackSubstandardChance
      );
      setBudget(prev => prev - cost);
      setTotalSpent(prev => prev + cost);
      setIndividualWells(prev => prev.map(w =>
        w.id === wellId ? { ...newWell, id: wellId, name: well.name } : w
      ));
      setProjectData(prev => ({
        ...prev,
        sidetrackHistory: [...(prev.sidetrackHistory || []), {
          wellId, action: 'sidetrack', cost, oldIP: well.ip, newIP: newWell.ip,
        }],
        wellReviewCosts: (prev.wellReviewCosts || 0) + cost,
      }));
      addNotification(
        t(`${wellId}: Sidetracked ($${(cost/1e6).toFixed(1)}M). New IP: ${newWell.ip} bpd${newWell.substandard ? ' (still substandard)' : ''}`,
          `${wellId}: Зарезка ($${(cost/1e6).toFixed(1)}M). Новый дебит: ${newWell.ip} б/д${newWell.substandard ? ' (всё ещё субстандартная)' : ''}`),
        newWell.substandard ? 'warning' : 'success'
      );
      return;
    }

    if (action === 'replace') {
      const abandonCost = Math.floor(SIDETRACK_CONFIG.abandonCostMin +
        Math.random() * (SIDETRACK_CONFIG.abandonCostMax - SIDETRACK_CONFIG.abandonCostMin));
      const zoneMult = well.zone ? (WELL_ZONES[well.zone]?.costMultiplier || 1.0) : 1.0;
      const drillCost = Math.floor(COSTS.developmentWell * zoneMult);
      const totalCost = abandonCost + drillCost;
      if (budget < totalCost) {
        addNotification(t('Insufficient budget to replace well!', 'Недостаточно бюджета для замены скважины!'), 'error');
        return;
      }
      const geo = getGeoCharacteristics();
      const newWell = generateSingleWell(
        parseInt(wellId.replace('W-', '')),
        well.zone,
        geo,
        projectData.appraisalUncertaintyRange || 0.15,
        null // normal substandard probability
      );
      setBudget(prev => prev - totalCost);
      setTotalSpent(prev => prev + totalCost);
      setIndividualWells(prev => prev.map(w =>
        w.id === wellId ? { ...newWell, id: wellId, name: well.name } : w
      ));
      setProjectData(prev => ({
        ...prev,
        sidetrackHistory: [...(prev.sidetrackHistory || []), {
          wellId, action: 'replace', cost: totalCost, oldIP: well.ip, newIP: newWell.ip,
        }],
        wellReviewCosts: (prev.wellReviewCosts || 0) + totalCost,
      }));
      addNotification(
        t(`${wellId}: Replaced ($${(totalCost/1e6).toFixed(1)}M). New IP: ${newWell.ip} bpd`,
          `${wellId}: Заменена ($${(totalCost/1e6).toFixed(1)}M). Новый дебит: ${newWell.ip} б/д`),
        'success'
      );
    }
  };

  const setWellCompletion = (wellId, completionType) => {
    if (dispatch('setWellCompletion', wellId, completionType) === '__dispatched__') return;
    setProjectData(prev => ({
      ...prev,
      wellCompletionSelections: { ...(prev.wellCompletionSelections || {}), [wellId]: completionType },
    }));
  };

  const setBatchCompletion = (completionType) => {
    if (dispatch('setBatchCompletion', completionType) === '__dispatched__') return;
    const selections = {};
    individualWells.forEach(w => { selections[w.id] = completionType; });
    setProjectData(prev => ({ ...prev, wellCompletionSelections: selections }));
  };

  const setWellStartupGroup = (wellId, group) => {
    if (dispatch('setWellStartupGroup', wellId, group) === '__dispatched__') return;
    setProjectData(prev => ({
      ...prev,
      wellStartupGroups: { ...(prev.wellStartupGroups || {}), [wellId]: group },
    }));
  };

  const confirmWellReview = () => {
    if (dispatch('confirmWellReview') === '__dispatched__') return;

    // Validate: all substandard wells must be reviewed
    const substandardWells = individualWells.filter(w => w.substandard);
    const reviewed = projectData.sidetrackHistory || [];
    const unreviewed = substandardWells.filter(w => !reviewed.find(r => r.wellId === w.id));
    if (unreviewed.length > 0) {
      addNotification(t('Please review all substandard wells before confirming.', 'Рассмотрите все субстандартные скважины перед подтверждением.'), 'error');
      return;
    }

    // Calculate completion costs & apply modifiers
    const completionSelections = projectData.wellCompletionSelections || {};
    const startupGroups = projectData.wellStartupGroups || {};
    let totalCompletionCost = 0;

    setIndividualWells(prev => prev.map(w => {
      const compId = completionSelections[w.id] || 'standard';
      const comp = COMPLETION_TYPES[compId];
      const groupId = startupGroups[w.id] || 'A';
      const group = STARTUP_GROUPS[groupId];

      // Completion cost
      let compCost = comp.costPerWell || 0;
      if (comp.costPerWellMin) {
        compCost = Math.floor(comp.costPerWellMin + Math.random() * (comp.costPerWellMax - comp.costPerWellMin));
      }
      totalCompletionCost += compCost;

      // IP modifier (HF has range)
      let newIP = w.ip;
      if (comp.ipModifierMin) {
        const ipMod = comp.ipModifierMin + Math.random() * (comp.ipModifierMax - comp.ipModifierMin);
        newIP = Math.round(w.ip * ipMod);
      } else if (comp.ipModifier && comp.ipModifier !== 1.0) {
        newIP = Math.round(w.ip * comp.ipModifier);
      }

      return {
        ...w,
        ip: newIP,
        originalIP: newIP,
        declineRate: w.declineRate * (comp.declineModifier || 1.0) * (group.declineModifier || 1.0),
        waterCutGrowthRate: w.waterCutGrowthRate * (comp.waterCutGrowthModifier || 1.0),
        completionType: compId,
        startupGroup: groupId,
        startupDelay: group.startDay,
        status: group.startDay > 0 ? 'deferred' : 'producing',
      };
    }));

    if (totalCompletionCost > 0) {
      setBudget(prev => prev - totalCompletionCost);
      setTotalSpent(prev => prev + totalCompletionCost);
    }

    setProjectData(prev => ({
      ...prev,
      wellReviewComplete: true,
      wellReviewCosts: (prev.wellReviewCosts || 0) + totalCompletionCost,
    }));

    addNotification(
      t(`Well review complete. Completion cost: $${(totalCompletionCost/1e6).toFixed(1)}M`,
        `Обзор скважин завершён. Стоимость заканчивания: $${(totalCompletionCost/1e6).toFixed(1)}M`),
      'success'
    );
    logDecision(
      t('Well Review & Completion', 'Обзор и заканчивание скважин'),
      totalCompletionCost,
      t(`Completion cost: $${(totalCompletionCost/1e6).toFixed(1)}M`, `Стоимость заканчивания: $${(totalCompletionCost/1e6).toFixed(1)}M`),
      t('Completion type affects decline and water management', 'Тип заканчивания влияет на падение и контроль обводнённости')
    );
  };

  // Phase 2: Select/replace individual facility
  const selectFacility = (facilityId, tierId) => {
    if (dispatch('selectFacility', facilityId, tierId) === '__dispatched__') return;
    const facilityDef = FACILITY_OPTIONS[facilityId];
    if (!facilityDef) return;
    const tierDef = facilityDef.tiers[tierId];
    if (!tierDef) return;

    let cost = applyGeoCost(tierDef.cost, 'facility');
    if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
      cost *= (1 + FEED_STUDY_OPTIONS[feedStudy].costOverrunRisk);
    }

    // If replacing a previous selection, refund it
    const prevTierId = selectedFacilities[facilityId];
    let refund = 0;
    if (prevTierId) {
      const prevTierDef = facilityDef.tiers[prevTierId];
      refund = applyGeoCost(prevTierDef.cost, 'facility');
      if (feedStudy && FEED_STUDY_OPTIONS[feedStudy]) {
        refund *= (1 + FEED_STUDY_OPTIONS[feedStudy].costOverrunRisk);
      }
    }

    const netCost = cost - refund;

    // Use ref-based budget check to avoid stale closure issues
    let rejected = false;
    setBudget(prev => {
      if (netCost > 0 && prev < netCost) {
        rejected = true;
        return prev; // no change
      }
      return prev - netCost;
    });

    // setBudget is synchronous within React's batching, so rejected is set immediately
    if (rejected) {
      addNotification(t(`Insufficient budget for ${facilityDef.name}!`, `Недостаточно бюджета на ${ts(facilityDef, 'name')}!`), 'error');
      return;
    }

    setTotalSpent(prev => prev + netCost);
    setSelectedFacilities(prev => ({ ...prev, [facilityId]: tierId }));

    addNotification(t(`${facilityDef.name}: ${tierDef.name} selected ($${(cost/1e6).toFixed(1)}M)`, `${ts(facilityDef, 'name')}: ${ts(tierDef, 'name')} выбрано ($${(cost/1e6).toFixed(1)}M)`), 'info');
  };

  // Phase 3: Confirm all facilities and set production
  const confirmFacilities = () => {
    if (dispatch('confirmFacilities') === '__dispatched__') return;
    // Check all required facilities are selected
    const requiredFacilities = Object.values(FACILITY_OPTIONS).filter(f => f.required);
    const missingRequired = requiredFacilities.filter(f => !selectedFacilities[f.id]);
    if (missingRequired.length > 0) {
      addNotification(t(`Missing required: ${missingRequired.map(f => f.name).join(', ')}`, `Не хватает обязательного: ${missingRequired.map(f => ts(f, 'name')).join(', ')}`), 'error');
      return;
    }

    // Calculate combined modifiers
    let totalFacilityCost = 0;
    let combinedOpexMod = 0;
    let combinedProdMod = 0;
    let hasSafetyCert = false;

    const feedCostMod = feedStudy && FEED_STUDY_OPTIONS[feedStudy]
      ? FEED_STUDY_OPTIONS[feedStudy].costOverrunRisk : 0;

    Object.entries(selectedFacilities).forEach(([facilityId, tierId]) => {
      const facilityDef = FACILITY_OPTIONS[facilityId];
      if (!facilityDef) return;
      const tierDef = facilityDef.tiers[tierId];
      if (!tierDef) return;
      totalFacilityCost += applyGeoCost(tierDef.cost, 'facility') * (1 + feedCostMod);
      combinedOpexMod += tierDef.opexModifier;
      combinedProdMod += tierDef.productionModifier;
      if (tierDef.certifiesSafety) hasSafetyCert = true;
    });

    // Apply FID concept + execution modifiers
    combinedOpexMod += projectData.conceptOpexModifier || 0;
    combinedProdMod += projectData.conceptProductionModifier || 0;
    combinedProdMod += projectData.executionProductionModifier || 0;

    // Calculate daily production with role bonuses + facility bonus
    let dailyProd = projectData.developmentPlan.estimatedProduction;

    if (hasRole('operations')) {
      const boost = getRoleBonus('productionOptimization');
      dailyProd = Math.floor(dailyProd * (1 + boost));
      addNotification(t(`Operations: Production optimized (+${(boost*100).toFixed(0)}%)`, `Операции: добыча оптимизирована (+${(boost*100).toFixed(0)}%)`), 'success');
    }

    if (hasRole('engineer')) {
      const boost = getRoleBonus('wellPerformanceBoost');
      dailyProd = Math.floor(dailyProd * (1 + boost));
      addNotification(t(`Engineer: Well productivity enhanced (+${(boost*100).toFixed(0)}%)`, `Инженер: производительность скважин повышена (+${(boost*100).toFixed(0)}%)`), 'success');
    }

    // Apply facility production modifier
    dailyProd = Math.floor(dailyProd * (1 + combinedProdMod));

    // Apply risk-based production modifier (e.g., compartmentalization)
    if (projectData.riskProductionModifier) {
      const riskProdMod = projectData.riskProductionModifier;
      dailyProd = Math.floor(dailyProd * (1 + riskProdMod));
      if (riskProdMod !== 0) {
        addNotification(t(`Risk factor impact on production: ${(riskProdMod*100).toFixed(0)}%`, `Влияние фактора риска на добычу: ${(riskProdMod*100).toFixed(0)}%`), 'warning');
      }
    }

    // In detailed mode, recalculate from individual well IPs
    if (projectData.detailedWellMode && individualWells.length > 0) {
      // Only count producing wells (not deferred) for initial daily production
      const wellSum = individualWells.filter(w => w.status !== 'deferred' && w.status !== 'abandoned').reduce((s, w) => s + w.ip, 0);
      dailyProd = wellSum;
      // Apply facility + risk modifiers to aggregate
      dailyProd = Math.floor(dailyProd * (1 + combinedProdMod));
      if (projectData.riskProductionModifier) {
        dailyProd = Math.floor(dailyProd * (1 + projectData.riskProductionModifier));
      }
    }

    setProduction(prev => ({ ...prev, daily: dailyProd }));
    setProjectData(prev => ({
      ...prev,
      facilitiesComplete: true,
      safetyCertified: hasSafetyCert,
      proceduresApproved: true,
      facilityInvestment: totalFacilityCost,
      facilityOpexModifier: combinedOpexMod,
      facilityProductionModifier: combinedProdMod,
    }));

    addNotification(
      t(`Facilities commissioned! CAPEX: $${(totalFacilityCost/1e6).toFixed(1)}M | Production: ${dailyProd.toLocaleString()} bpd | OPEX: ${combinedOpexMod >= 0 ? '+' : ''}${(combinedOpexMod*100).toFixed(0)}%`, `Объекты введены! CAPEX: $${(totalFacilityCost/1e6).toFixed(1)}M | Добыча: ${dailyProd.toLocaleString()} бар/сут | OPEX: ${combinedOpexMod >= 0 ? '+' : ''}${(combinedOpexMod*100).toFixed(0)}%`),
      'success'
    );
    logDecision(
      t('Commission Facilities', 'Ввод объектов'),
      0,
      t(`${Object.keys(selectedFacilities).length} modules. OPEX: ${(combinedOpexMod*100).toFixed(0)}%, Prod: +${(combinedProdMod*100).toFixed(0)}%`, `${Object.keys(selectedFacilities).length} модулей. OPEX: ${(combinedOpexMod*100).toFixed(0)}%, Добыча: +${(combinedProdMod*100).toFixed(0)}%`),
      t('Facility performance risk', 'Риск производительности объектов')
    );
  };

  // ===== Well Actions (detailed mode) =====

  const shutInWell = (wellId) => {
    if (dispatch('shutInWell', wellId) === '__dispatched__') return;
    setIndividualWells(prev => prev.map(w =>
      w.id === wellId && w.status === 'producing'
        ? { ...w, status: 'shut_in', shutInDay: production.days }
        : w
    ));
    addNotification(t(`Well ${wellId} shut in`, `Скважина ${wellId} остановлена`), 'info');
    logDecision(t(`Shut-in ${wellId}`, `Остановка ${wellId}`), 0, t('Well shut in for standby', 'Скважина остановлена в резерв'), t('Production reduced', 'Добыча снижена'));
  };

  const restartWell = (wellId) => {
    if (dispatch('restartWell', wellId) === '__dispatched__') return;
    // Check for long shut-in (>180 days requires workover first)
    const well = individualWells.find(w => w.id === wellId);
    if (well && well.shutInDay != null && (production.days - well.shutInDay) > 180) {
      addNotification(t(`Well ${wellId}: shut-in >180 days — workover required before restart`, `Скважина ${wellId}: простой >180 дней — перед запуском нужен капремонт`), 'error');
      return;
    }
    const cost = WELL_CONFIG.actions.restart.cost;
    if (budget < cost) {
      addNotification(t('Insufficient budget for restart!', 'Недостаточно бюджета для перезапуска!'), 'error');
      return;
    }
    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setIndividualWells(prev => prev.map(w =>
      w.id === wellId && w.status === 'shut_in'
        ? { ...w, status: 'producing', shutInDay: null }
        : w
    ));
    addNotification(t(`Well ${wellId} restarted ($${(cost/1000).toFixed(0)}K)`, `Скважина ${wellId} перезапущена ($${(cost/1000).toFixed(0)}K)`), 'success');
  };

  const workoverWell = (wellId) => {
    if (dispatch('workoverWell', wellId) === '__dispatched__') return;
    if (!checkRigSlot('workover')) {
      addNotification(t('No rig slots available this period!', 'Нет доступных буровых бригад в этом периоде!'), 'error');
      return;
    }
    const woConfig = WELL_CONFIG.actions.workover;
    const { costMin, costMax, downtimeMin, downtimeMax, ipRestorationMin, ipRestorationMax, waterCutReduction, healthRestore } = woConfig;

    // Check health gate
    const well = individualWells.find(w => w.id === wellId);
    if (well && well.health < woConfig.minHealth) {
      addNotification(t(`Well ${wellId}: health too low for workover (${well.health.toFixed(0)}% < ${woConfig.minHealth}%)`, `Скважина ${wellId}: состояние слишком низкое для капремонта (${well.health.toFixed(0)}% < ${woConfig.minHealth}%)`), 'error');
      return;
    }

    // Diminishing returns based on workover count
    const woCount = well ? well.workoverCount : 0;
    const idx = Math.min(woCount, woConfig.restorationMult.length - 1);
    const resMult = woConfig.restorationMult[idx];
    const cMult = woConfig.costMult[idx];

    const baseCost = Math.floor(costMin + Math.random() * (costMax - costMin));
    const cost = Math.floor(baseCost * cMult);
    const downtime = Math.floor(downtimeMin + Math.random() * (downtimeMax - downtimeMin));

    if (budget < cost) {
      addNotification(t('Insufficient budget for workover!', 'Недостаточно бюджета для капремонта!'), 'error');
      return;
    }

    const baseRestoration = ipRestorationMin + Math.random() * (ipRestorationMax - ipRestorationMin);
    const restoration = baseRestoration * resMult;

    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setIndividualWells(prev => prev.map(w => {
      if (w.id !== wellId) return w;
      return {
        ...w,
        status: 'workover',
        actionDowntimeRemaining: downtime,
        ip: Math.round(w.originalIP * restoration),
        waterCut: w.waterCut * (1 - waterCutReduction),
        health: Math.min(100, w.health + healthRestore),
        workoverCount: w.workoverCount + 1,
        shutInDay: null,
        productionModifier: 1.0,
      };
    }));
    consumeRigSlot();
    const woNum = woCount + 1;
    addNotification(t(`Well ${wellId}: Workover #${woNum} ($${(cost/1e6).toFixed(1)}M, ${downtime}d, restore ${(restoration*100).toFixed(0)}%)`, `Скважина ${wellId}: капремонт #${woNum} ($${(cost/1e6).toFixed(1)}M, ${downtime}д, восст. ${(restoration*100).toFixed(0)}%)`), 'info');
    logDecision(t(`Workover #${woNum} ${wellId}`, `Капремонт #${woNum} ${wellId}`), cost, t(`${downtime}-day workover, IP restore ${(restoration*100).toFixed(0)}%${cMult > 1 ? `, cost ×${cMult.toFixed(1)}` : ''}`, `${downtime}-дн. капремонт, восстановление ${(restoration*100).toFixed(0)}%${cMult > 1 ? `, стоимость ×${cMult.toFixed(1)}` : ''}`), t('Production downtime', 'Простой добычи'));
  };

  const stimulateWell = (wellId) => {
    if (dispatch('stimulateWell', wellId) === '__dispatched__') return;
    if (!checkRigSlot('stimulation')) {
      addNotification(t('No rig slots available this period!', 'Нет доступных буровых бригад в этом периоде!'), 'error');
      return;
    }
    const stimConfig = WELL_CONFIG.actions.stimulation;
    const { costMin, costMax, downtime, ipBoostMin, ipBoostMax, boostDurationMin, boostDurationMax } = stimConfig;

    // Check water cut gate
    const well = individualWells.find(w => w.id === wellId);
    if (well && well.waterCut > stimConfig.maxWaterCut) {
      addNotification(t(`Well ${wellId}: water cut too high for stimulation (${(well.waterCut*100).toFixed(0)}% > ${(stimConfig.maxWaterCut*100).toFixed(0)}%)`, `Скважина ${wellId}: обводнённость слишком высокая для стимуляции (${(well.waterCut*100).toFixed(0)}% > ${(stimConfig.maxWaterCut*100).toFixed(0)}%)`), 'error');
      return;
    }

    // Diminishing returns based on stimulation count
    const stimCount = well ? (well.stimulationCount || 0) : 0;
    const idx = Math.min(stimCount, stimConfig.boostMult.length - 1);
    const bMult = stimConfig.boostMult[idx];
    const dMult = stimConfig.durationMult[idx];

    const cost = Math.floor(costMin + Math.random() * (costMax - costMin));

    if (budget < cost) {
      addNotification(t('Insufficient budget for stimulation!', 'Недостаточно бюджета для стимуляции!'), 'error');
      return;
    }

    const baseBoost = ipBoostMin + Math.random() * (ipBoostMax - ipBoostMin);
    const boost = baseBoost * bMult;
    const baseDuration = Math.floor(boostDurationMin + Math.random() * (boostDurationMax - boostDurationMin));
    const duration = Math.floor(baseDuration * dMult);

    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setIndividualWells(prev => prev.map(w => {
      if (w.id !== wellId) return w;
      return {
        ...w,
        status: 'stimulation',
        actionDowntimeRemaining: downtime,
        stimulationBoost: boost,
        stimulationDaysRemaining: duration,
        stimulationCount: (w.stimulationCount || 0) + 1,
      };
    }));
    consumeRigSlot();
    const stimNum = stimCount + 1;
    addNotification(t(`Well ${wellId}: Stimulation #${stimNum} ($${(cost/1e6).toFixed(1)}M, +${(boost*100).toFixed(0)}% for ${Math.round(duration/365*10)/10}yr)`, `Скважина ${wellId}: стимуляция #${stimNum} ($${(cost/1e6).toFixed(1)}M, +${(boost*100).toFixed(0)}% на ${Math.round(duration/365*10)/10} г.)`), 'info');
    logDecision(t(`Stimulate #${stimNum} ${wellId}`, `Стимуляция #${stimNum} ${wellId}`), cost, t(`+${(boost*100).toFixed(0)}% boost for ${duration} days${bMult < 1 ? ` (diminished)` : ''}`, `+${(boost*100).toFixed(0)}% прирост на ${duration} дней${bMult < 1 ? ` (снижен)` : ''}`), t('Short-term gain', 'Краткосрочный эффект'));
  };

  const abandonWell = (wellId) => {
    if (dispatch('abandonWell', wellId) === '__dispatched__') return;
    if (!checkRigSlot('abandon')) {
      addNotification(t('No rig slots available this period!', 'Нет доступных буровых бригад в этом периоде!'), 'error');
      return;
    }
    const { costMin, costMax } = WELL_CONFIG.actions.abandon;
    const cost = Math.floor(costMin + Math.random() * (costMax - costMin));

    if (budget < cost) {
      addNotification(t('Insufficient budget for P&A!', 'Недостаточно бюджета для ликвидации!'), 'error');
      return;
    }

    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setIndividualWells(prev => prev.map(w =>
      w.id === wellId ? { ...w, status: 'abandoned', dailyProduction: 0 } : w
    ));
    // Also remove any pending events for this well
    setPendingWellEvents(prev => prev.filter(e => e.wellId !== wellId));
    consumeRigSlot();
    addNotification(t(`Well ${wellId} plugged & abandoned ($${(cost/1e6).toFixed(1)}M)`, `Скважина ${wellId} ликвидирована ($${(cost/1e6).toFixed(1)}M)`), 'warning');
    logDecision(t(`Abandon ${wellId}`, `Ликвидация ${wellId}`), cost, t('P&A complete', 'Ликвидация завершена'), t('Well removed', 'Скважина выведена'));
  };

  const repairWell = (wellId, eventId) => {
    if (dispatch('repairWell', wellId, eventId) === '__dispatched__') return;
    if (!checkRigSlot('repair')) {
      addNotification(t('No rig slots available this period!', 'Нет доступных буровых бригад в этом периоде!'), 'error');
      return;
    }
    const event = pendingWellEvents.find(e => e.id === eventId);
    if (!event) return;

    const cost = event.repairCost || 0;
    if (budget < cost) {
      addNotification(t('Insufficient budget for repair!', 'Недостаточно бюджета для ремонта!'), 'error');
      return;
    }

    setBudget(prev => prev - cost);
    setTotalSpent(prev => prev + cost);
    setIndividualWells(prev => prev.map(w => {
      if (w.id !== wellId) return w;
      return {
        ...w,
        status: 'repair',
        actionDowntimeRemaining: event.repairDays || 7,
      };
    }));
    setPendingWellEvents(prev => prev.filter(e => e.id !== eventId));
    consumeRigSlot();
    addNotification(t(`Well ${wellId}: Repair started ($${(cost/1e6).toFixed(1)}M, ${event.repairDays || 7} days)`, `Скважина ${wellId}: ремонт начат ($${(cost/1e6).toFixed(1)}M, ${event.repairDays || 7} дней)`), 'info');
  };

  const dismissWellEvent = (eventId) => {
    if (dispatch('dismissWellEvent', eventId) === '__dispatched__') return;
    setPendingWellEvents(prev => prev.filter(e => e.id !== eventId));
  };

  const dismissWellReport = () => {
    if (dispatch('dismissWellReport') === '__dispatched__') return;
    setShowWellReport(false);
    if (wellReport && !wellReport.success) {
      // Re-drill success: transition to appraisal
      // is already handled by drillAnotherWell setting state directly.
      // For initial drill dry hole or re-drill dry hole:
      if (gameState !== 'playing') {
        setGameState('dry_hole');
      }
    } else if (wellReport && wellReport.success && gameState === 'dry_hole') {
      // Re-drill success from dry hole screen
      setGameState('playing');
      setCurrentQuarterIndex(4);
      setShowDecisionGate(false);
    }
  };

  const continueProduction = () => {
    if (dispatch('continueProduction') === '__dispatched__') return;
    setProduction(prev => ({ ...prev, paused: false, rigSlotsUsed: 0 }));
  };

  const rentExtraRig = () => {
    if (dispatch('rentExtraRig') === '__dispatched__') return;
    const currentExtra = production.extraRigsRented || 0;
    if (currentExtra >= RIG_OPERATIONS.rentalTiers.length - 1) {
      addNotification(t('Maximum rigs already rented!', 'Максимум бригад уже арендовано!'), 'error');
      return;
    }
    const nextTier = RIG_OPERATIONS.rentalTiers[currentExtra + 1];
    const rentalCost = nextTier.costPerPeriod;
    if (budget < rentalCost) {
      addNotification(t('Insufficient budget for rig rental!', 'Недостаточно бюджета для аренды бригады!'), 'error');
      return;
    }
    setBudget(prev => prev - rentalCost);
    setTotalSpent(prev => prev + rentalCost);
    setProduction(prev => ({
      ...prev,
      extraRigsRented: (prev.extraRigsRented || 0) + 1,
      rigSlotsAvailable: RIG_OPERATIONS.baseRigCount + (prev.extraRigsRented || 0) + 1,
    }));
    addNotification(
      t(`Extra rig rented ($${(rentalCost/1e6).toFixed(1)}M). Now ${currentExtra + 2} rigs available.`,
        `Дополнительная бригада арендована ($${(rentalCost/1e6).toFixed(1)}M). Теперь ${currentExtra + 2} бригад.`),
      'success'
    );
    logDecision(t('Rent extra rig', 'Аренда доп. бригады'), rentalCost, t(`${currentExtra + 2} rigs per period`, `${currentExtra + 2} бригад за период`), t('Recurring cost each period', 'Повторяющиеся расходы'));
  };

  const releaseExtraRig = () => {
    if (dispatch('releaseExtraRig') === '__dispatched__') return;
    const currentExtra = production.extraRigsRented || 0;
    if (currentExtra <= 0) return;
    setProduction(prev => ({
      ...prev,
      extraRigsRented: Math.max(0, (prev.extraRigsRented || 0) - 1),
      rigSlotsAvailable: RIG_OPERATIONS.baseRigCount + Math.max(0, (prev.extraRigsRented || 0) - 1),
    }));
    addNotification(
      t(`Extra rig released. Now ${currentExtra} rig(s).`, `Бригада отпущена. Теперь ${currentExtra} бригад.`),
      'info'
    );
  };

  // Decision gate handling
  const evaluateGate = () => {
    if (!currentGate) return { canProceed: true, missing: [] };

    const missing = [];
    for (const req of currentGate.requirements) {
      if (req.key === 'budgetCheck') {
        const requiredAmount = req.amount === 'dynamic'
          ? getGateDynamicCost(currentQuarter.gate)
          : req.amount;
        if (requiredAmount > 0 && budget < requiredAmount) missing.push(t(`Budget insufficient (need $${(requiredAmount/1e6).toFixed(1)}M)`, `Недостаточно бюджета (нужно $${(requiredAmount/1e6).toFixed(1)}M)`));
      } else if (req.key === 'probabilityCalculated') {
        if (projectData.probabilityOfSuccess === 0) missing.push(t('Probability not calculated', 'Вероятность не рассчитана'));
      } else if (req.key === 'preliminaryNPV') {
        const npv = calculateNPV(projectData.reserveEstimate || 0, 5, 10000);
        if (npv < req.threshold) missing.push(t('NPV does not meet threshold', 'NPV не достигает порога'));
      } else if (req.key === 'reservesEstimated') {
        if (!projectData.reserveEstimate || projectData.reserveEstimate === 0) missing.push(t('Reserves not estimated', 'Запасы не оценены'));
      } else if (req.key === 'npvApproved') {
        if (!projectData.developmentPlan || projectData.developmentPlan.npv < req.threshold) {
          missing.push(t(`NPV below hurdle rate (need $${(req.threshold/1e6).toFixed(0)}M)`, `NPV ниже пороговой ставки (нужно $${(req.threshold/1e6).toFixed(0)}M)`));
        }
      } else if (!projectData[req.key]) {
        missing.push(req.item);
      }
    }

    if (currentQuarter.gate === 'GATE_1') {
      if (!selectedSeismicPkg) {
        missing.push(t('Seismic package not selected', 'Сейсмический пакет не выбран'));
      }
      if (!selectedContractor) {
        missing.push(t('Seismic contractor not selected', 'Сейсмический подрядчик не выбран'));
      }
    }

    if (currentQuarter.gate === 'GATE_2' && !selectedDrillSite) {
      missing.push(t('Drill site location not selected (use the map above)', 'Площадка бурения не выбрана (используйте карту выше)'));
    }

    if (currentQuarter.gate === 'GATE_3' && !feedStudy) {
      missing.push(t('FEED study scope not selected', 'Объём FEED-исследования не выбран'));
    }

    if (currentQuarter.gate === 'GATE_4') {
      if (!fidSelections.developmentConcept) missing.push(t('Development concept not selected', 'Концепция разработки не выбрана'));
      if (!fidSelections.executionStrategy) missing.push(t('Execution strategy not selected', 'Стратегия реализации не выбрана'));
      if (!fidSelections.financingStructure) missing.push(t('Financing structure not selected', 'Структура финансирования не выбрана'));
    }

    return { canProceed: missing.length === 0, missing };
  };

  // Dry Hole Recovery Options
  const drillAnotherWell = () => {
    if (dispatch('drillAnotherWell') === '__dispatched__') return;
    const baseCost = COSTS.explorationWell;
    let cost = applyGeoCost(baseCost, 'explorationWell');

    // Drill site cost multiplier
    const siteData2 = selectedDrillSite && DRILL_SITES[selectedDrillSite] ? DRILL_SITES[selectedDrillSite] : null;
    if (siteData2) cost *= siteData2.costMult;

    if (hasRole('engineer')) {
      const reduction = getRoleBonus('drillingCostReduction');
      cost = cost * (1 - reduction);
    }

    if (budget < cost) {
      addNotification(t('Insufficient budget for another exploration well!', 'Недостаточно бюджета для ещё одной разведочной скважины!'), 'error');
      return;
    }

    const siteName = siteData2 ? (siteData2.labelRu || siteData2.label) : '';
    setDrillingInProgress({ type: 'solo', message: t('Drilling exploration well...', 'Бурение разведочной скважины...'), progress: 0 });

    let step = 0;
    const interval = setInterval(() => {
      step++;
      setDrillingInProgress(prev => prev ? { ...prev, progress: Math.min(step * 10, 90), message: step < 4 ? t('Setting up rig...', 'Подготовка буровой...') : step < 7 ? t('Drilling in progress...', 'Бурение...') : t('Analyzing core samples...', 'Анализ керна...') } : prev);
    }, 300);

    setTimeout(() => {
      clearInterval(interval);
      setDrillingInProgress(prev => prev ? { ...prev, progress: 100, message: t('Evaluating results...', 'Оценка результатов...') } : prev);

      setTimeout(() => {
        setBudget(prev => prev - cost);
        setTotalSpent(prev => prev + cost);

        let prob = (projectData.probabilityOfSuccess || 0.20) * 0.85;
        // Apply drill site probability modifier
        if (siteData2) prob += siteData2.probMod;
        if (hasRole('geologist')) {
          prob += getRoleBonus('probabilityBoost');
        }

        // Apply seismic risk penalties
        const redrillInterp = projectData.seismicInterpretation;
        let redrillRiskOpex = 0, redrillRiskProd = 0, redrillRiskDecline = 0;
        if (redrillInterp && redrillInterp.risks && redrillInterp.risks.length > 0) {
          let totalPenalty = 0;
          redrillInterp.risks.forEach(riskName => {
            const effect = RISK_EFFECTS[riskName];
            if (effect) {
              totalPenalty += effect.probPenalty;
              if (effect.opexModifier) redrillRiskOpex += effect.opexModifier;
              if (effect.productionModifier) redrillRiskProd += effect.productionModifier;
              if (effect.declineRateBonus) redrillRiskDecline += effect.declineRateBonus;
            }
          });
          prob += totalPenalty;
        }
        prob = Math.min(0.95, Math.max(0.01, prob));

        const success = Math.random() < prob;

        if (success) {
          const geo = getGeoCharacteristics();
          const minReserves = geo ? geo.reserveRangeMin : 10000000;
          const maxReserves = geo ? geo.reserveRangeMax : 60000000;
          const blockMult = projectData.blockReserveMultiplier || 1.0;
          const siteMult = siteData2 ? siteData2.reserveMult : 1.0;
          let reserves = Math.floor(Math.random() * (maxReserves - minReserves) + minReserves) * blockMult * siteMult;

          if (hasRole('geologist')) {
            const accuracyBonus = getRoleBonus('reserveAccuracy');
            const variation = (1 - accuracyBonus) * 0.3;
            reserves = reserves * (1 + (Math.random() * variation * 2 - variation));
          }

          // Apply risk effects to reserves
          if (redrillInterp && redrillInterp.risks) {
            redrillInterp.risks.forEach(riskName => {
              const effect = RISK_EFFECTS[riskName];
              if (effect && effect.reserveModifier) {
                reserves = Math.floor(reserves * (1 + effect.reserveModifier));
              }
            });
          }

          let quality = 'medium';
          if (geo && geo.oilQualityWeights) {
            const rand = Math.random();
            const weights = geo.oilQualityWeights;
            if (rand < weights.heavy) quality = 'heavy';
            else if (rand < weights.heavy + weights.medium) quality = 'medium';
            else quality = 'light';
          }

          setProjectData(prev => ({
            ...prev,
            oilDiscovered: true,
            reserveEstimate: Math.floor(reserves),
            oilQuality: quality,
            riskOpexModifier: redrillRiskOpex,
            riskProductionModifier: redrillRiskProd,
            riskDeclineBonus: redrillRiskDecline,
          }));
          setWells(prev => ({ ...prev, exploration: prev.exploration + 1, successful: prev.successful + 1 }));
          setDryHoleHistory(prev => [...prev, { attempt: prev.length + 1, type: t('Solo Drill', 'Повторное бурение'), site: selectedDrillSite, cost, result: t('OIL FOUND', 'НЕФТЬ НАЙДЕНА'), success: true }]);

          // Generate well report for re-drill success
          const redrillReport = generateWellReport({
            seismicInterpretation: redrillInterp,
            geologicalType: projectData.geologicalType,
            drillSite: selectedDrillSite,
            success: true,
            reserves: Math.floor(reserves),
            oilQuality: quality,
            drillingCost: cost,
          });
          setWellReport(redrillReport);
          setShowWellReport(true);

          const qualityRu2 = quality === 'light' ? 'лёгкой' : quality === 'medium' ? 'средней' : 'тяжёлой';
          addNotification(t(`OIL DISCOVERED on re-drill! Estimated ${(reserves/1e6).toFixed(1)}M barrels of ${quality} crude`, `НЕФТЬ ОБНАРУЖЕНА при повторном бурении! Оценка ${(reserves/1e6).toFixed(1)}M баррелей ${qualityRu2} нефти`), 'success');
          // Note: setGameState('playing') deferred to dismissWellReport
        } else {
          setWells(prev => ({ ...prev, exploration: prev.exploration + 1, dry: prev.dry + 1 }));
          setDryHoleHistory(prev => [...prev, { attempt: prev.length + 1, type: t('Solo Drill', 'Повторное бурение'), site: selectedDrillSite, cost, result: t('DRY HOLE', 'СУХАЯ СКВАЖИНА'), success: false }]);

          // Generate well report for re-drill failure
          const redrillReportDry = generateWellReport({
            seismicInterpretation: redrillInterp,
            geologicalType: projectData.geologicalType,
            drillSite: selectedDrillSite,
            success: false,
            reserves: null,
            oilQuality: null,
            drillingCost: cost,
          });
          setWellReport(redrillReportDry);
          setShowWellReport(true);

          addNotification(t('Well was dry. Consider a different strategy.', 'Скважина сухая. Рассмотрите другую стратегию.'), 'warning');
        }

        logDecision(
          t(`Drill Another Well at ${selectedDrillSite || '?'} (Same Lease)`, `Бурение на участке ${selectedDrillSite || '?'} (та же лицензия)`),
          cost,
          success ? t('Oil Discovered!', 'Нефть обнаружена!') : t('Dry Hole', 'Сухая скважина'),
          t('Re-drill risk on existing lease', 'Риск повторного бурения на текущей лицензии')
        );

        setDrillingInProgress(null);
      }, 500);
    }, 3000);
  };

  const relocateExploration = (newGeoType) => {
    if (dispatch('relocateExploration', newGeoType) === '__dispatched__') return;
    const geo = GEOLOGICAL_CHARACTERISTICS[newGeoType];
    const relocationCost = applyGeoCost(COSTS.lease + COSTS.environmental + COSTS.permits, 'lease') * 0.7;
    const seismicCost = applyGeoCost(COSTS.seismic + COSTS.dataProcessing, 'seismic') * 0.5;
    const totalCost = relocationCost + seismicCost;

    if (budget < totalCost) {
      addNotification(t('Insufficient budget for relocation!', 'Недостаточно бюджета для переезда!'), 'error');
      return;
    }

    setBudget(prev => prev - totalCost);
    setTotalSpent(prev => prev + totalCost);

    setProjectData(prev => ({
      ...prev,
      geologicalType: newGeoType,
      leaseSecured: true,
      seismicComplete: true,
      seismicPackage: prev.seismicPackage,
      seismicQuality: prev.seismicQuality,
      oilDiscovered: false,
      probabilityOfSuccess: geo.probability + (PROBABILITIES.seismic[prev.seismicQuality] || 0.10),
      reserveEstimate: 0,
      oilQuality: null,
      appraisalComplete: false,
      developmentPlan: null
    }));

    addNotification(t(`Relocated to ${geo.name}. New lease and fast-track seismic complete ($${(totalCost/1e6).toFixed(1)}M)`, `Переезд на ${geo.name}. Новая лицензия и экспресс-сейсмика ($${(totalCost/1e6).toFixed(1)}M)`), 'success');
    logDecision(
      t(`Relocate to ${geo.name}`, `Переезд на ${geo.name}`),
      totalCost,
      t('New exploration area secured', 'Новый участок разведки получен'),
      t('Fresh geological risk, prior investment lost', 'Новый геологический риск, предыдущие инвестиции потеряны')
    );

    setSeismicStep(5);
    setSeismicInProgress(null);
    setRawSeismicData(null);
    setSeismicObservations({ structureVisible: null, amplitudeAnomaly: null, faultsVisible: null, estimatedDepth: null, overallAssessment: null });
    setProcessingWorkflow(null);

    setGameState('playing');
    setCurrentQuarterIndex(3);
    setShowDecisionGate(false);
  };

  const farmOut = () => {
    if (dispatch('farmOut') === '__dispatched__') return;
    const partnerContribution = budget * 0.5;
    const drillingCost = applyGeoCost(COSTS.explorationWell, 'explorationWell');
    const ourCost = drillingCost * 0.5;

    if (budget + partnerContribution < ourCost) {
      addNotification(t('Insufficient budget even with partner!', 'Недостаточно бюджета даже с партнёром!'), 'error');
      return;
    }

    setDrillingInProgress({ type: 'partner', message: t('Negotiating partnership terms...', 'Согласование условий партнёрства...'), progress: 0 });

    let step = 0;
    const interval = setInterval(() => {
      step++;
      setDrillingInProgress(prev => prev ? { ...prev, progress: Math.min(step * 10, 90), message: step < 3 ? t('Negotiating partnership terms...', 'Согласование условий партнёрства...') : step < 5 ? t('Partner signed. Mobilizing rig...', 'Партнёр подписал. Мобилизация буровой...') : step < 8 ? t('Joint venture drilling...', 'Совместное бурение...') : t('Analyzing results...', 'Анализ результатов...') } : prev);
    }, 300);

    setTimeout(() => {
      clearInterval(interval);
      setDrillingInProgress(prev => prev ? { ...prev, progress: 100, message: t('Evaluating results...', 'Оценка результатов...') } : prev);

      setTimeout(() => {
        setBudget(prev => prev + partnerContribution - ourCost);
        setTotalSpent(prev => prev + ourCost);

        let prob = (projectData.probabilityOfSuccess || 0.20) * 0.9;
        prob += 0.08;
        if (hasRole('geologist')) {
          prob += getRoleBonus('probabilityBoost');
        }
        prob = Math.min(0.95, prob);

        const success = Math.random() < prob;

        if (success) {
          const geo = getGeoCharacteristics();
          const minReserves = geo ? geo.reserveRangeMin : 10000000;
          const maxReserves = geo ? geo.reserveRangeMax : 60000000;
          let reserves = Math.floor(Math.random() * (maxReserves - minReserves) + minReserves) * 0.6;

          let quality = 'medium';
          if (geo && geo.oilQualityWeights) {
            const rand = Math.random();
            const weights = geo.oilQualityWeights;
            if (rand < weights.heavy) quality = 'heavy';
            else if (rand < weights.heavy + weights.medium) quality = 'medium';
            else quality = 'light';
          }

          setProjectData(prev => ({
            ...prev,
            oilDiscovered: true,
            reserveEstimate: Math.floor(reserves),
            oilQuality: quality
          }));
          setWells(prev => ({ ...prev, exploration: prev.exploration + 1, successful: prev.successful + 1 }));
          setDryHoleHistory(prev => [...prev, { attempt: prev.length + 1, type: 'Farm-Out', cost: ourCost, result: 'OIL FOUND (60/40)', success: true }]);

          // Generate well report for farm-out success
          const farmOutReport = generateWellReport({
            seismicInterpretation: projectData.seismicInterpretation,
            geologicalType: projectData.geologicalType,
            drillSite: selectedDrillSite,
            success: true,
            reserves: Math.floor(reserves),
            oilQuality: quality,
            drillingCost: ourCost,
          });
          setWellReport(farmOutReport);
          setShowWellReport(true);

          addNotification(t(`OIL DISCOVERED with partner! Your share: ${(reserves/1e6).toFixed(1)}M barrels (60/40 split)`, `НЕФТЬ ОБНАРУЖЕНА с партнёром! Ваша доля: ${(reserves/1e6).toFixed(1)}M баррелей (60/40)`), 'success');
          // Note: state transition deferred to dismissWellReport
        } else {
          setWells(prev => ({ ...prev, exploration: prev.exploration + 1, dry: prev.dry + 1 }));
          setDryHoleHistory(prev => [...prev, { attempt: prev.length + 1, type: 'Farm-Out', cost: ourCost, result: 'DRY HOLE (shared loss)', success: false }]);

          // Generate well report for farm-out failure
          const farmOutReportDry = generateWellReport({
            seismicInterpretation: projectData.seismicInterpretation,
            geologicalType: projectData.geologicalType,
            drillSite: selectedDrillSite,
            success: false,
            reserves: null,
            oilQuality: null,
            drillingCost: ourCost,
          });
          setWellReport(farmOutReportDry);
          setShowWellReport(true);

          addNotification(t('Joint venture well was dry. Partner absorbs shared losses.', 'Совместная скважина сухая. Партнёр разделяет убытки.'), 'warning');
        }

        logDecision(
          t('Farm-Out: Joint Venture Well', 'Farm-Out: совместная скважина'),
          ourCost,
          success ? t('Oil Discovered (60/40 split)', 'Нефть обнаружена (60/40)') : t('Dry Hole (shared loss)', 'Сухая скважина (общие убытки)'),
          t('Shared risk with partner, reduced upside', 'Разделённый риск с партнёром, сниженный потенциал')
        );

        setDrillingInProgress(null);
      }, 500);
    }, 3500);
  };

  const abandonProject = () => {
    if (dispatch('abandonProject') === '__dispatched__') return;
    logDecision(t('Abandon Project', 'Прекращение проекта'), 0, t('Project Abandoned after dry hole', 'Проект прекращён после сухой скважины'), t('Cut losses', 'Фиксация убытков'));
    addNotification(t('Project abandoned. All exploration costs are sunk.', 'Проект прекращён. Все разведочные затраты невозвратны.'), 'error');
    setGameState('ended');
  };

  const makeGateDecision = (proceed) => {
    if (dispatch('makeGateDecision', proceed) === '__dispatched__') return;
    if (proceed) {
      const evaluation = evaluateGate();
      if (!evaluation.canProceed) {
        addNotification(t(`Cannot proceed: ${evaluation.missing.join(', ')}`, `Невозможно продолжить: ${evaluation.missing.join(', ')}`), 'error');
        return;
      }

      const approvalCount = getRoleApprovalCount();
      const roleReqs = checkGateRoleRequirements();

      if (approvalCount < roleReqs.requiresSignatures) {
        addNotification(
          t(`Insufficient approvals: Need ${roleReqs.requiresSignatures}, have ${approvalCount}`, `Недостаточно согласований: нужно ${roleReqs.requiresSignatures}, есть ${approvalCount}`),
          'error'
        );
        return;
      }

      if (!roleReqs.met) {
        const missingRoleNames = roleReqs.missing.map(rid => {
          const role = ROLES.find(r => r.id === rid);
          return role ? ts(role, 'name') : rid;
        }).join(', ');
        const shouldProceed = window.confirm(
          t(`WARNING: You are missing required roles (${missingRoleNames}). This increases project risk. Proceed anyway?`, `ВНИМАНИЕ: Отсутствуют необходимые роли (${missingRoleNames}). Это увеличивает риск проекта. Продолжить?`)
        );
        if (!shouldProceed) return;
      }

      // Calculate actual cost for this gate (dynamic for Gate 1 & 2)
      const dynamicCost = getGateDynamicCost(currentQuarter.gate);
      const gateCost = dynamicCost > 0 ? dynamicCost : currentGate.cost;

      if (gateCost > 0) {
        if (budget < gateCost) {
          addNotification(t('Insufficient budget for this decision!', 'Недостаточно бюджета для этого решения!'), 'error');
          return;
        }
        setBudget(prev => prev - gateCost);
        setTotalSpent(prev => prev + gateCost);
      }

      // Gate-specific actions
      if (currentQuarter.gate === 'GATE_1') {
        if (selectedSeismicPkg) {
          setProjectData(prev => ({ ...prev, seismicPackage: selectedSeismicPkg }));
        }
        const ctr = selectedContractor ? SEISMIC_CONTRACTORS[selectedContractor] : null;
        const ctrName = ctr ? ctr.name : t('Default', 'Стандартный');
        addNotification(t('Seismic survey contract awarded to ' + ctrName, 'Контракт на сейсморазведку заключён с ' + ctrName), 'success');
      } else if (currentQuarter.gate === 'GATE_2') {
        const drillSuccess = drillExplorationWell(true);
        // Log the exploration well decision regardless of outcome
        logDecision(
          t('Drill Exploration Well', 'Бурение разведочной скважины'),
          gateCost,
          drillSuccess ? t('Oil Discovered!', 'Нефть обнаружена!') : t('Dry Hole', 'Сухая скважина'),
          t('Exploration risk', 'Разведочный риск')
        );
        if (!drillSuccess) {
          setTimeout(() => {
            setShowDecisionGate(false);
          }, 2000);
          return;
        }
      } else if (currentQuarter.gate === 'GATE_3' && feedStudy) {
        const feedOpt = FEED_STUDY_OPTIONS[feedStudy];
        if (feedOpt) {
          const feedCost = feedOpt.cost;
          if (budget < feedCost) {
            addNotification(t('Insufficient budget for FEED study!', 'Недостаточно бюджета для FEED-исследования!'), 'error');
            return;
          }
          setBudget(prev => prev - feedCost);
          setTotalSpent(prev => prev + feedCost);
          // FEED comprehensive adds extra time vs standard
          if (feedStudy === 'comprehensive') {
            setProjectData(prev => ({
              ...prev,
              delays: [...(prev.delays || []), { phase: 'H1_Y2', months: 1.0, reason: 'Full FEED + EPCI Strategy (extended engineering)', reasonRu: 'Полный FEED + EPCI (расширенное проектирование)' }],
            }));
          }
          addNotification(t(`${feedOpt.name} completed ($${(feedCost/1e6).toFixed(1)}M)`, `${feedOpt.name} завершено ($${(feedCost/1e6).toFixed(1)}M)`), 'success');
        }
      } else if (currentQuarter.gate === 'GATE_4') {
        const concept = FID_OPTIONS.developmentConcept.options[fidSelections.developmentConcept];
        const execution = FID_OPTIONS.executionStrategy.options[fidSelections.executionStrategy];
        const financing = FID_OPTIONS.financingStructure.options[fidSelections.financingStructure];

        const conceptCost = applyGeoCost(concept.cost, 'facility');
        const plan = projectData.developmentPlan;
        const wellCost = plan.wellCount * applyGeoCost(COSTS.developmentWell, 'developmentWell') * (1 + execution.capexModifier);

        // Minimum facilities estimate (required facilities at basic tier)
        const minFacilityCost = Object.values(FACILITY_OPTIONS)
          .filter(f => f.required)
          .reduce((sum, f) => {
            const cheapestTier = Object.values(f.tiers).reduce((min, t) => t.cost < min ? t.cost : min, Infinity);
            return sum + applyGeoCost(cheapestTier, 'facility');
          }, 0);

        const totalProjectCost = conceptCost + wellCost + minFacilityCost;
        const budgetAfterConcept = budget - conceptCost;

        // Store modifiers for downstream use
        setProjectData(prev => ({
          ...prev,
          conceptOpexModifier: concept.opexModifier,
          conceptProductionModifier: concept.productionModifier,
          executionCapexModifier: execution.capexModifier,
          executionProductionModifier: execution.productionModifier,
        }));

        // Apply financing: loan covers shortfall for entire project (concept + wells + facilities)
        let loanAmount = 0;
        let loanInterest = 0;
        if (financing.debtRatio > 0) {
          const shortfall = totalProjectCost - budget;
          if (shortfall > 0) {
            loanAmount = Math.ceil(shortfall * financing.loanMultiplier);
            let interestRate = financing.interestRate;
            if (hasRole('finance')) {
              interestRate -= getRoleBonus('betterFinancing');
            }
            loanInterest = Math.floor(loanAmount * interestRate);
            setBudget(prev => prev + loanAmount - conceptCost);
            setTotalSpent(prev => prev + conceptCost + loanInterest);
            addNotification(
              t(`${financing.name}: $${(loanAmount/1e6).toFixed(1)}M loan at ${(interestRate*100).toFixed(1)}%. Interest: $${(loanInterest/1e6).toFixed(1)}M`, `${financing.name}: кредит $${(loanAmount/1e6).toFixed(1)}M под ${(interestRate*100).toFixed(1)}%. Проценты: $${(loanInterest/1e6).toFixed(1)}M`),
              'success'
            );
          } else {
            // No shortfall — just deduct concept cost
            setBudget(prev => prev - conceptCost);
            setTotalSpent(prev => prev + conceptCost);
          }
        } else {
          // Corporate finance (equity only) — just deduct concept cost
          setBudget(prev => prev - conceptCost);
          setTotalSpent(prev => prev + conceptCost);
        }

        // Store loan info for display during production
        if (loanAmount > 0) {
          setProjectData(prev => ({
            ...prev,
            loanAmount,
            loanInterest,
            loanSource: 'gate4',
          }));
        }

        addNotification(t(`FID approved: ${concept.name} + ${execution.name} + ${financing.name}`, `FID утверждён: ${concept.name} + ${execution.name} + ${financing.name}`), 'success');
      }

      // === GATE_5: Reserve surprise based on appraisal uncertainty ===
      if (currentQuarter.gate === 'GATE_5') {
        const range = projectData.appraisalUncertaintyRange || 0.15;
        const surprise = 1 + (Math.random() * 2 - 1) * range; // 1 ± range
        const p50 = projectData.reserveEstimate;
        const actualReserves = Math.floor(p50 * surprise);
        const pctDiff = Math.round((surprise - 1) * 100);

        setProjectData(prev => ({
          ...prev,
          actualReserves,
          reserveSurprise: surprise,
        }));

        if (Math.abs(pctDiff) <= 5) {
          addNotification(t(`Production data confirms reserves: ${(actualReserves/1e6).toFixed(1)}M bbl (within estimates)`, `Промысловые данные подтверждают запасы: ${(actualReserves/1e6).toFixed(1)}M бар (в пределах оценки)`), 'success');
        } else if (pctDiff > 5) {
          addNotification(t(`Reserve upside! Actual: ${(actualReserves/1e6).toFixed(1)}M bbl (+${pctDiff}% vs estimate)`, `Запасы выше ожиданий! Факт: ${(actualReserves/1e6).toFixed(1)}M бар (+${pctDiff}% от оценки)`), 'success');
        } else {
          addNotification(t(`Reserve downside! Actual: ${(actualReserves/1e6).toFixed(1)}M bbl (${pctDiff}% vs estimate)`, `Запасы ниже ожиданий! Факт: ${(actualReserves/1e6).toFixed(1)}M бар (${pctDiff}% от оценки)`), 'error');
        }

        // Facility sizing mismatch effects
        const ratio = actualReserves / p50;
        if (ratio < 0.80) {
          // Oversized facilities — paying for capacity you don't need
          const opexPenalty = 0.15;
          setProjectData(prev => ({
            ...prev,
            facilityOpexModifier: (prev.facilityOpexModifier || 0) + opexPenalty,
            facilitySizingIssue: 'oversized',
          }));
          addNotification(t(`Facilities oversized for actual reserves — OPEX +${(opexPenalty*100).toFixed(0)}% (excess capacity)`, `Объекты избыточны для фактических запасов — OPEX +${(opexPenalty*100).toFixed(0)}% (лишние мощности)`), 'warning');
        } else if (ratio > 1.20) {
          // Undersized facilities — production bottleneck
          const prodPenalty = -0.20;
          setProjectData(prev => ({
            ...prev,
            facilityProductionModifier: (prev.facilityProductionModifier || 0) + prodPenalty,
            facilitySizingIssue: 'undersized',
          }));
          addNotification(t(`Facilities undersized! Production capped at 80% of potential — consider facility upgrade`, `Объекты недостаточны! Добыча ограничена 80% потенциала — рассмотрите модернизацию`), 'warning');
        }
      }

      const currentGateId = currentQuarter.gate;
      const approvedRoles = Object.keys(roleApprovals[currentGateId] || {}).filter(
        roleId => roleApprovals[currentGateId][roleId] === true
      );
      logDecision(
        currentGate.name,
        gateCost,
        t(`Approved - Proceed (${approvalCount} team approvals)`, `Утверждено — продолжить (${approvalCount} согласований)`),
        currentGate.risks.map(r => r.name).join(', '),
        approvedRoles
      );
      addNotification(t(`${currentGate.name} - APPROVED by ${approvalCount} team members`, `${currentGate.name} — УТВЕРЖДЕНО ${approvalCount} членами команды`), 'success');
      setGateDecision('approved');

      setTimeout(() => {
        setShowDecisionGate(false);
        setGateDecision(null);
        if (currentQuarterIndex < QUARTERS.length - 1) {
          setCurrentQuarterIndex(prev => prev + 1);
          setTimeout(() => {
            if (QUARTERS[currentQuarterIndex + 1].gate && !["GATE_3", "GATE_4", "GATE_5"].includes(QUARTERS[currentQuarterIndex + 1].gate)) {
              setShowDecisionGate(true);
            }
          }, 1000);
        }
      }, 2000);

    } else {
      logDecision(
        currentGate.name,
        0,
        t('Rejected - Project Terminated', 'Отклонено — проект прекращён'),
        t('Risk mitigation: Exit before further investment', 'Снижение рисков: выход до дальнейших инвестиций')
      );
      addNotification(t(`${currentGate.name} - REJECTED. Project terminated.`, `${currentGate.name} — ОТКЛОНЕНО. Проект прекращён.`), 'error');
      setGameState('ended');
    }
  };

  const advanceWithoutGate = () => {
    if (dispatch('advanceWithoutGate') === '__dispatched__') return;
    if (currentQuarterIndex < QUARTERS.length - 1) {
      setCurrentQuarterIndex(prev => prev + 1);
      addNotification(t(`Advanced to ${QUARTERS[currentQuarterIndex + 1].name}`, `Переход к ${QUARTERS[currentQuarterIndex + 1].name}`), 'info');
      if (QUARTERS[currentQuarterIndex + 1].gate) {
        setTimeout(() => setShowDecisionGate(true), 500);
      }
    }
  };

  const exportSession = () => {
    const sessionData = {
      exportDate: new Date().toISOString(),
      version: 'v1',
      team: teamComposition,
      geologicalType: projectData.geologicalType,
      outcome: gameState === 'ended' ? 'terminated' :
               revenue > totalSpent ? 'profitable' : 'unprofitable',
      financials: { budget, totalSpent, revenue },
      production: { daily: production.daily, cumulative: production.cumulative, days: production.days },
      wells,
      decisions: [...decisions].reverse(),
      roleApprovals,
      choices: {
        seismicPackage: selectedSeismicPkg,
        contractor: selectedContractor,
        drillSite: selectedDrillSite,
        appraisalStrategy,
        wellTestType,
        processingWorkflow,
        selectedFacilities,
        feedStudy
      },
      participantAssessments: { seismicObservations, riskAssessment, loanAssessment },
      dryHoleHistory
    };
    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oil-sim-${projectData.geologicalType || 'session'}-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Action registry for multiplayer Host — maps action names to functions
  const actionRegistry = {
    startGame,
    toggleRoleApproval,
    selectGeological,
    secureLease,
    revokeLease,
    startSeismicAcquisition,
    startSeismicProcessing,
    runAdditionalStudy,
    obtainDrillingPermit,
    drillExplorationWell,
    drillAppraisalWells,
    approveDevelopmentPlan,
    confirmWellZones,
    secureLoan,
    secureAppraisalLoan,
    appraisalPartner,
    executeWellDrilling,
    sidetrackWell,
    setWellCompletion,
    setBatchCompletion,
    setWellStartupGroup,
    confirmWellReview,
    selectFacility,
    confirmFacilities,
    drillAnotherWell,
    relocateExploration,
    farmOut,
    abandonProject,
    makeGateDecision,
    advanceWithoutGate,
    // Well management
    shutInWell,
    restartWell,
    workoverWell,
    stimulateWell,
    abandonWell,
    repairWell,
    dismissWellEvent,
    dismissWellReport,
    continueProduction,
    rentExtraRig,
    releaseExtraRig,
    // Direct setter wrappers
    setSelectedSeismicPkg: (pkgId) => setSelectedSeismicPkg(pkgId),
    setSelectedContractor: (cId) => setSelectedContractor(cId),
    setFeedStudy: (feedId) => setFeedStudy(feedId),
    setSelectedDrillSite: (siteId) => setSelectedDrillSite(siteId),
    setRiskAssessment: (value) => setRiskAssessment(value),
    setSeismicObservation: (field, value) => setSeismicObservations(prev => ({ ...prev, [field]: value })),
    setAppraisalStrategy: (stratId) => setAppraisalStrategy(stratId),
    setWellTestType: (typeId) => setWellTestType(typeId),
    setLoanAssessment: (field, value) => setLoanAssessment(prev => ({ ...prev, [field]: value })),
    setJustification: (text) => setJustification(text),
    setShowDecisionGate: (show) => setShowDecisionGate(show),
    setSeismicStep: (step) => setSeismicStep(step),
    setLeaseTermField: (field, value) => setLeaseTerms(prev => ({ ...prev, [field]: value })),
    setFidSelection: (field, value) => setFidSelections(prev => ({ ...prev, [field]: value })),
  };

  // Dispatch-aware wrappers for direct state setters (used by components)
  const dispatchSetSelectedSeismicPkg = (pkgId) => {
    if (dispatch('setSelectedSeismicPkg', pkgId) === '__dispatched__') return;
    setSelectedSeismicPkg(pkgId);
  };
  const dispatchSetSelectedContractor = (cId) => {
    if (dispatch('setSelectedContractor', cId) === '__dispatched__') return;
    setSelectedContractor(cId);
  };
  const dispatchSetFeedStudy = (feedId) => {
    if (dispatch('setFeedStudy', feedId) === '__dispatched__') return;
    setFeedStudy(feedId);
  };
  const dispatchSetSelectedDrillSite = (siteId) => {
    if (dispatch('setSelectedDrillSite', siteId) === '__dispatched__') return;
    setSelectedDrillSite(siteId);
  };
  const dispatchSetRiskAssessment = (value) => {
    if (dispatch('setRiskAssessment', value) === '__dispatched__') return;
    setRiskAssessment(value);
  };
  const dispatchSetSeismicObservation = (field, value) => {
    if (dispatch('setSeismicObservation', field, value) === '__dispatched__') return;
    setSeismicObservations(prev => ({ ...prev, [field]: value }));
  };
  const dispatchSetAppraisalStrategy = (stratId) => {
    if (dispatch('setAppraisalStrategy', stratId) === '__dispatched__') return;
    setAppraisalStrategy(stratId);
  };
  const dispatchSetWellTestType = (typeId) => {
    if (dispatch('setWellTestType', typeId) === '__dispatched__') return;
    setWellTestType(typeId);
  };
  const dispatchSetLoanAssessment = (field, value) => {
    if (dispatch('setLoanAssessment', field, value) === '__dispatched__') return;
    setLoanAssessment(prev => ({ ...prev, [field]: value }));
  };
  const dispatchSetJustification = (text) => {
    if (dispatch('setJustification', text) === '__dispatched__') return;
    setJustification(text);
  };
  const dispatchSetShowDecisionGate = (show) => {
    if (dispatch('setShowDecisionGate', show) === '__dispatched__') return;
    setShowDecisionGate(show);
  };
  const dispatchSetSeismicStep = (step) => {
    if (dispatch('setSeismicStep', step) === '__dispatched__') return;
    setSeismicStep(step);
  };
  const dispatchSetLeaseTermField = (field, value) => {
    if (dispatch('setLeaseTermField', field, value) === '__dispatched__') return;
    setLeaseTerms(prev => ({ ...prev, [field]: value }));
  };
  const dispatchSetFidSelection = (field, value) => {
    if (dispatch('setFidSelection', field, value) === '__dispatched__') return;
    setFidSelections(prev => ({ ...prev, [field]: value }));
  };

  return {
    // Geo helpers
    getGeoCharacteristics,
    applyGeoCost,
    getGateDynamicCost,
    // Notifications
    addNotification,
    logDecision,
    // Calculations
    calculateProbability,
    calculateNPV,
    // Game flow
    startGame,
    toggleRole,
    toggleRoleApproval,
    // Q1
    selectGeological,
    secureLease,
    revokeLease,
    // Q2 - Seismic
    startSeismicAcquisition,
    startSeismicProcessing,
    runAdditionalStudy,
    // Q3
    obtainDrillingPermit,
    // Q4 / Drilling
    drillExplorationWell,
    // Appraisal
    drillAppraisalWells,
    secureAppraisalLoan,
    appraisalPartner,
    // Development
    approveDevelopmentPlan,
    confirmWellZones,
    secureLoan,
    executeWellDrilling,
    sidetrackWell,
    setWellCompletion,
    setBatchCompletion,
    setWellStartupGroup,
    confirmWellReview,
    selectFacility,
    confirmFacilities,
    // Gates
    evaluateGate,
    makeGateDecision,
    advanceWithoutGate,
    // Dry hole
    drillAnotherWell,
    relocateExploration,
    farmOut,
    abandonProject,
    // Well management (detailed mode)
    shutInWell,
    restartWell,
    workoverWell,
    stimulateWell,
    abandonWell,
    repairWell,
    dismissWellEvent,
    dismissWellReport,
    continueProduction,
    rentExtraRig,
    releaseExtraRig,
    checkRigSlot,
    // Export
    exportSession,
    // Authority (multiplayer)
    isAuthorized,
    getAuthMessage,
    checkAuthority,
    // Multiplayer
    actionRegistry,
    // Dispatch-aware setters (for multiplayer sync)
    dispatchSetSelectedSeismicPkg,
    dispatchSetSelectedContractor,
    dispatchSetFeedStudy,
    dispatchSetSelectedDrillSite,
    dispatchSetRiskAssessment,
    dispatchSetSeismicObservation,
    dispatchSetAppraisalStrategy,
    dispatchSetWellTestType,
    dispatchSetLoanAssessment,
    dispatchSetJustification,
    dispatchSetShowDecisionGate,
    dispatchSetSeismicStep,
    dispatchSetLeaseTermField,
    dispatchSetFidSelection,
  };
};

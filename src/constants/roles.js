export const ROLES = [
  {
    id: 'geologist',
    name: 'Geologist',
    nameRu: 'Геолог',
    color: '#10b981',
    icon: '🔬',
    description: 'Analyzes geological data and recommends drilling locations',
    descriptionRu: 'Анализирует геологические данные и рекомендует места бурения',
    authorityAreas: ['geological_selection', 'seismic_interpretation', 'reserve_estimation'],
    skillBonuses: {
      probabilityBoost: 0.05,
      seismicQualityBoost: 0.10,
      reserveAccuracy: 0.15
    },
    insights: {
      Q1: 'Recommends geological areas based on basin maturity and hydrocarbon potential',
      Q2: 'Interprets seismic data quality and identifies drilling targets',
      Q3: 'Provides confidence levels on prospect viability',
      Q4: 'Calculates risk-adjusted success probability'
    },
    insightsRu: {
      Q1: 'Рекомендует геологические области на основе зрелости бассейна и потенциала',
      Q2: 'Интерпретирует качество сейсмических данных и определяет цели бурения',
      Q3: 'Оценивает уровень достоверности перспективности',
      Q4: 'Рассчитывает скорректированную на риск вероятность успеха'
    }
  },
  {
    id: 'engineer',
    name: 'Drilling Engineer',
    nameRu: 'Буровой инженер',
    color: '#f59e0b',
    icon: '⚙️',
    description: 'Manages drilling operations and technical decisions',
    descriptionRu: 'Управляет буровыми операциями и техническими решениями',
    authorityAreas: ['drilling_operations', 'well_design', 'completion_strategy'],
    skillBonuses: {
      drillingCostReduction: 0.10,
      technicalRiskReduction: 0.15,
      wellPerformanceBoost: 0.12
    },
    insights: {
      Q4: 'Provides drilling cost estimates and technical risk assessment',
      H1_Y2: 'Recommends optimal appraisal well locations',
      H2_Y2: 'Designs production well completion strategy',
      H1_Y3: 'Manages construction execution and quality'
    },
    insightsRu: {
      Q4: 'Предоставляет оценку стоимости бурения и технических рисков',
      H1_Y2: 'Рекомендует оптимальное расположение оценочных скважин',
      H2_Y2: 'Проектирует стратегию заканчивания добывающих скважин',
      H1_Y3: 'Управляет строительством и контролем качества'
    }
  },
  {
    id: 'finance',
    name: 'Finance Manager',
    nameRu: 'Финансовый директор',
    color: '#3b82f6',
    icon: '💰',
    description: 'Handles budget allocation and financial analysis',
    descriptionRu: 'Управляет бюджетом и финансовым анализом',
    authorityAreas: ['budget_approval', 'npv_analysis', 'risk_assessment'],
    skillBonuses: {
      costOverrunProtection: 0.20,
      betterFinancing: 0.05,
      budgetEfficiency: 0.08
    },
    insights: {
      all: 'Provides NPV sensitivity analysis and break-even calculations',
      GATE_1: 'Analyzes exploration risk vs. expected value',
      GATE_3: 'Recommends optimal development scenario based on economics',
      GATE_4: 'Final investment decision modeling with price scenarios'
    },
    insightsRu: {
      all: 'Проводит анализ чувствительности NPV и расчёт точки безубыточности',
      GATE_1: 'Анализирует разведочный риск vs. ожидаемую стоимость',
      GATE_3: 'Рекомендует оптимальный сценарий разработки по экономике',
      GATE_4: 'Моделирование инвестиционного решения с ценовыми сценариями'
    }
  },
  {
    id: 'operations',
    name: 'Operations Director',
    nameRu: 'Операционный директор',
    color: '#8b5cf6',
    icon: '📊',
    description: 'Oversees production and strategic planning',
    descriptionRu: 'Контролирует добычу и стратегическое планирование',
    authorityAreas: ['production_strategy', 'facility_design', 'operational_excellence'],
    skillBonuses: {
      productionOptimization: 0.15,
      operatingCostReduction: 0.12,
      uptimeImprovement: 0.10
    },
    insights: {
      H2_Y2: 'Optimizes field development plan for maximum NPV',
      H1_Y3: 'Ensures facilities are designed for operational efficiency',
      H2_Y3: 'Production startup and ramp-up planning',
      PROD: 'Continuous production optimization and cost management'
    },
    insightsRu: {
      H2_Y2: 'Оптимизирует план разработки для максимального NPV',
      H1_Y3: 'Обеспечивает проектирование объектов для операционной эффективности',
      H2_Y3: 'Планирование запуска и выхода на мощность',
      PROD: 'Постоянная оптимизация добычи и управление затратами'
    }
  }
];

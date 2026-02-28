export const DECISION_GATES = {
  GATE_1: {
    name: 'FID 1: Proceed with Seismic Survey?',
    nameRu: 'FID 1: Провести сейсморазведку?',
    description: 'Decision to invest in seismic data acquisition',
    descriptionRu: 'Решение об инвестициях в сейсмические данные',
    cost: 0, // dynamic — calculated from selected seismic package + contractor + geo multiplier
    risks: [
      { name: 'Exploration Risk', nameRu: 'Разведочный риск', level: 'high', impact: 'Project failure if no oil found', impactRu: 'Неудача проекта при отсутствии нефти' },
      { name: 'Capital Risk', nameRu: 'Капитальный риск', level: 'medium', impact: 'Non-recoverable seismic investment', impactRu: 'Невозвратные инвестиции в сейсмику' },
      { name: 'Regulatory Risk', nameRu: 'Регуляторный риск', level: 'low', impact: 'Permit delays possible', impactRu: 'Возможные задержки с разрешениями' }
    ],
    requirements: [
      { item: 'Geological area selected', itemRu: 'Выбрана геологическая область', key: 'geologicalType' },
      { item: 'Budget allocation approved', itemRu: 'Бюджет утверждён', key: 'budgetCheck', amount: 'dynamic' }
    ],
    keyQuestions: [
      'Does the geological assessment support potential hydrocarbon presence?',
      'Is the budget adequate for full exploration program?',
      'Are regulatory requirements understood and manageable?',
      'What is our risk tolerance for this investment?'
    ],
    keyQuestionsRu: [
      'Подтверждает ли геологическая оценка наличие углеводородов?',
      'Достаточен ли бюджет для полной программы разведки?',
      'Понятны ли и управляемы ли регуляторные требования?',
      'Какова наша толерантность к риску?'
    ]
  },
  GATE_2: {
    name: 'FID 2: Drill Exploration Well?',
    nameRu: 'FID 2: Бурить разведочную скважину?',
    description: 'Decision to drill first exploration well',
    descriptionRu: 'Решение о бурении первой разведочной скважины',
    cost: 0, // dynamic — calculated from geo multiplier + role bonuses
    risks: [
      { name: 'Dry Hole Risk', nameRu: 'Риск сухой скважины', level: 'high', impact: 'Total loss of drilling investment', impactRu: 'Полная потеря инвестиций в бурение' },
      { name: 'Technical Risk', nameRu: 'Технический риск', level: 'medium', impact: 'Drilling complications or well control', impactRu: 'Осложнения при бурении' },
      { name: 'Environmental Risk', nameRu: 'Экологический риск', level: 'medium', impact: 'Spill or environmental incident', impactRu: 'Разлив или экологический инцидент' }
    ],
    requirements: [
      { item: 'Seismic data acquired and interpreted', itemRu: 'Сейсмические данные получены и интерпретированы', key: 'seismicComplete' },
      { item: 'Probability of success calculated', itemRu: 'Вероятность успеха рассчитана', key: 'probabilityCalculated' },
      { item: 'Drilling permits secured', itemRu: 'Разрешения на бурение получены', key: 'drillingPermit' },
      { item: 'Budget sufficient for drilling', itemRu: 'Бюджет достаточен для бурения', key: 'budgetCheck', amount: 'dynamic' }
    ],
    keyQuestions: [
      'What is the probability of finding commercial oil?',
      'Is the seismic interpretation confidence level acceptable?',
      'Do we have contingency plans if the well is dry?',
      'Should we farm out to reduce risk?'
    ],
    keyQuestionsRu: [
      'Какова вероятность обнаружения промышленной нефти?',
      'Приемлем ли уровень достоверности сейсмической интерпретации?',
      'Есть ли план действий при сухой скважине?',
      'Стоит ли привлечь партнёра для снижения риска?'
    ]
  },
  GATE_3: {
    name: 'FID 3: Proceed to Appraisal & Development Planning?',
    nameRu: 'FID 3: Перейти к оценке и планированию?',
    description: 'Select FEED study scope and proceed to appraisal',
    descriptionRu: 'Выбор объёма FEED-исследования и переход к оценке',
    cost: 0,
    risks: [
      { name: 'Reservoir Risk', nameRu: 'Риск коллектора', level: 'medium', impact: 'Lower reserves than estimated', impactRu: 'Запасы меньше ожидаемых' },
      { name: 'Commercial Risk', nameRu: 'Коммерческий риск', level: 'medium', impact: 'Project economics marginal', impactRu: 'Маржинальная экономика проекта' },
      { name: 'Market Risk', nameRu: 'Рыночный риск', level: 'high', impact: 'Oil price volatility affects NPV', impactRu: 'Волатильность цен на нефть влияет на NPV' }
    ],
    requirements: [
      { item: 'Oil discovered in exploration well', itemRu: 'Нефть обнаружена в разведочной скважине', key: 'oilDiscovered' },
      { item: 'Initial reserve estimate completed', itemRu: 'Первичная оценка запасов проведена', key: 'reservesEstimated' },
      { item: 'Preliminary economics positive', itemRu: 'Предварительная экономика положительная', key: 'preliminaryNPV', threshold: 0 }
    ],
    keyQuestions: [
      'Are the reserves sufficient for commercial development?',
      'What is the oil quality and market value?',
      'What is the range of NPV outcomes under different scenarios?',
      'Should we drill appraisal wells to reduce uncertainty?'
    ],
    keyQuestionsRu: [
      'Достаточны ли запасы для коммерческой разработки?',
      'Каково качество нефти и рыночная стоимость?',
      'Каков диапазон NPV при разных сценариях?',
      'Нужны ли оценочные скважины для снижения неопределённости?'
    ]
  },
  GATE_4: {
    name: 'FID 4: Sanction Field Development?',
    nameRu: 'FID 4: Санкционировать разработку месторождения?',
    description: 'Final Investment Decision - commit to field development',
    descriptionRu: 'Окончательное инвестиционное решение — обязательство по разработке',
    cost: 0,
    risks: [
      { name: 'Execution Risk', nameRu: 'Риск исполнения', level: 'high', impact: 'Cost overruns or delays', impactRu: 'Перерасход или задержки' },
      { name: 'Production Risk', nameRu: 'Производственный риск', level: 'medium', impact: 'Wells underperform expectations', impactRu: 'Скважины не оправдают ожиданий' },
      { name: 'Price Risk', nameRu: 'Ценовой риск', level: 'high', impact: 'Oil price crash during development', impactRu: 'Обвал цен во время разработки' },
      { name: 'Political Risk', nameRu: 'Политический риск', level: 'low', impact: 'Regulatory changes or government intervention', impactRu: 'Изменения регулирования или вмешательство' }
    ],
    requirements: [
      { item: 'Appraisal program completed', itemRu: 'Программа оценки завершена', key: 'appraisalComplete' },
      { item: 'Development plan finalized', itemRu: 'План разработки финализирован', key: 'developmentPlan' },
      { item: 'Detailed cost estimate approved', itemRu: 'Детальная смета утверждена', key: 'costEstimate' },
      { item: 'NPV exceeds hurdle rate', itemRu: 'NPV превышает пороговую доходность', key: 'npvApproved', threshold: 50000000 }
    ],
    keyQuestions: [
      'Is the development NPV robust across price scenarios?',
      'Do we have the technical capability to execute?',
      'What is our exit strategy if the project underperforms?',
      'Should we phase the development to manage risk?'
    ],
    keyQuestionsRu: [
      'Устойчив ли NPV разработки при разных ценовых сценариях?',
      'Есть ли техническая возможность для реализации?',
      'Какова стратегия выхода при слабых результатах?',
      'Стоит ли разделить разработку на фазы для управления риском?'
    ]
  },
  GATE_5: {
    name: 'FID 5: Commence Production Operations?',
    nameRu: 'FID 5: Начать промышленную добычу?',
    description: 'Decision to start production operations',
    descriptionRu: 'Решение о начале добычи',
    cost: 0,
    risks: [
      { name: 'Operational Risk', nameRu: 'Операционный риск', level: 'medium', impact: 'Early production issues', impactRu: 'Проблемы на старте добычи' },
      { name: 'Safety Risk', nameRu: 'Риск безопасности', level: 'high', impact: 'Incidents affect operations', impactRu: 'Инциденты влияют на работу' },
      { name: 'Performance Risk', nameRu: 'Риск производительности', level: 'medium', impact: 'Production below forecast', impactRu: 'Добыча ниже прогноза' }
    ],
    requirements: [
      { item: 'All wells drilled and completed', itemRu: 'Все скважины пробурены и обустроены', key: 'wellsComplete' },
      { item: 'Facilities constructed and tested', itemRu: 'Объекты построены и испытаны', key: 'facilitiesComplete' },
      { item: 'Safety systems certified', itemRu: 'Системы безопасности сертифицированы', key: 'safetyCertified' },
      { item: 'Operating procedures approved', itemRu: 'Процедуры эксплуатации утверждены', key: 'proceduresApproved' }
    ],
    keyQuestions: [
      'Are all safety systems tested and operational?',
      'Is the operating team trained and ready?',
      'What is the production ramp-up plan?',
      'Are offtake agreements in place?'
    ],
    keyQuestionsRu: [
      'Все ли системы безопасности протестированы и работоспособны?',
      'Готова ли операционная команда?',
      'Каков план выхода на проектную мощность?',
      'Заключены ли контракты на отгрузку?'
    ]
  }
};

// Role requirements for each decision gate
export const GATE_ROLE_REQUIREMENTS = {
  GATE_1: {
    required: ['geologist', 'finance'],
    recommended: ['operations'],
    minimumSignatures: 2
  },
  GATE_2: {
    required: ['geologist', 'engineer', 'finance'],
    recommended: [],
    minimumSignatures: 2
  },
  GATE_3: {
    required: ['geologist', 'finance', 'operations'],
    recommended: ['engineer'],
    minimumSignatures: 3
  },
  GATE_4: {
    required: ['finance', 'operations', 'engineer'],
    recommended: ['geologist'],
    minimumSignatures: 3
  },
  GATE_5: {
    required: ['operations', 'engineer'],
    recommended: [],
    minimumSignatures: 2
  }
};

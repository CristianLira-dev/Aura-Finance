import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaBullseye,
  FaChartPie,
  FaChartLine,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaExchangeAlt,
  FaFileAlt,
  FaHistory,
  FaHome,
  FaLayerGroup,
  FaLock,
  FaMoneyBillWave,
  FaQuestionCircle,
  FaQuoteLeft,
  FaShieldAlt,
  FaWallet,
} from "react-icons/fa";
import styles from "./LandingPage.module.css";
import SideRays from "../SideRays/SideRays";
import ThemeToggle from "../Theme/ThemeToggle";

const features = [
  { icon: FaWallet, eyebrow: "01", title: "Controle financeiro", description: "Tenha uma visão clara do que entra, do que sai e do que merece sua atenção.", accent: "mint" },
  { icon: FaExchangeAlt, eyebrow: "02", title: "Receitas e despesas", description: "Registre cada movimentação com categorias e valores organizados em poucos segundos.", accent: "blue" },
  { icon: FaLayerGroup, eyebrow: "03", title: "Categorias que fazem sentido", description: "Enxergue os padrões por trás dos seus hábitos e transforme informação em decisão.", accent: "violet" },
  { icon: FaChartLine, eyebrow: "04", title: "Dashboard inteligente", description: "Acompanhe saldo, evolução e indicadores em uma experiência simples e objetiva.", accent: "mint" },
  { icon: FaFileAlt, eyebrow: "05", title: "Relatórios exportáveis", description: "Leve seus dados com você em PDF, CSV ou OFX sempre que precisar.", accent: "blue" },
  { icon: FaBullseye, eyebrow: "06", title: "Metas e caixinhas", description: "Separe seus objetivos e dê um destino mais consciente para o seu dinheiro.", accent: "violet" },
];

const slides = [
  {
    eyebrow: "Visão geral",
    title: "Tudo o que importa em um só painel.",
    description: "Receitas, despesas, saldo e evolução apresentados com clareza para você agir sem ruído.",
    type: "dashboard",
  },
  {
    eyebrow: "Leitura inteligente",
    title: "Entenda seus hábitos sem planilhas complexas.",
    description: "Categorias e tendências revelam onde seu dinheiro está trabalhando — ou escapando.",
    type: "categories",
  },
  {
    eyebrow: "Privacidade por padrão",
    title: "Seu dinheiro, do seu jeito.",
    description: "Oculte os valores na tela quando estiver em público e mantenha o controle sempre com você.",
    type: "privacy",
  },
];

const plans = [
  {
    name: "Grátis",
    description: "Para começar a organizar sua vida financeira.",
    price: "R$ 0",
    suffix: "/ sempre",
    features: ["Dashboard essencial", "Receitas e despesas", "Categorias", "Histórico de lançamentos"],
    cta: "Começar grátis",
  },
  {
    name: "Pro",
    description: "Para quem quer transformar clareza em consistência.",
    price: "R$ 19,90",
    suffix: "/ mês",
    features: ["Tudo do Grátis", "Relatórios em PDF, CSV e OFX", "Evolução financeira", "Caixinhas de investimento"],
    cta: "Escolher Pro",
    recommended: true,
  },
  {
    name: "Premium",
    description: "Para uma visão completa e decisões mais ambiciosas.",
    price: "R$ 39,90",
    suffix: "/ mês",
    features: ["Tudo do Pro", "Metas avançadas", "Insights personalizados", "Suporte prioritário"],
    cta: "Conhecer Premium",
  },
];

const testimonials = [
  { quote: "Finalmente parei de abrir cinco planilhas para responder uma pergunta simples: para onde meu dinheiro está indo?", name: "Marina Alves", role: "Usuária beta · São Paulo" },
  { quote: "O AuraFinance transformou o fechamento do mês em um ritual rápido, visual e muito menos estressante.", name: "Rafael Mendes", role: "Profissional autônomo · Curitiba" },
  { quote: "A sensação é de ter uma visão de produto sobre a minha própria vida financeira. Direto ao ponto e muito bonito.", name: "Camila Rocha", role: "Empreendedora · Recife" },
];

function Brand({ compact = false }) {
  return (
    <Link to="/" className={`${styles.brand} ${compact ? styles.brandCompact : ""}`} aria-label="AuraFinance início">
      <span className={styles.brandText}>Aura<span className={styles.brandAccent}>Finance</span></span>
    </Link>
  );
}

function SectionHeader({ eyebrow, title, description, align = "left", className = "" }) {
  return (
    <div className={`${styles.sectionHeader} ${align === "center" ? styles.centered : ""} ${className}`.trim()}>
      <span className={styles.eyebrow}>{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

const dashboardDemoPeriods = {
  month: {
    label: "Ago 2026",
    range: "Últimos 6 meses",
    metrics: { balance: "R$ 7.842,90", income: "R$ 4.280,00", expense: "R$ 2.996,40", savings: "R$ 1.283,60" },
    deltas: { balance: "+12,8% no mês", income: "+8,4% vs. Jul", expense: "-4,6% vs. Jul", savings: "+15,2% no mês" },
    chartLabels: ["Mar", "Abr", "Mai", "Jun", "Jul", "Ago"],
    balance: [6400, 6700, 7050, 7420, 7360, 7842.9],
    income: [3230, 3460, 3680, 3890, 3948, 4280],
    expense: [3120, 3010, 2940, 3160, 3139, 2996],
    categories: [
      { label: "Moradia", percent: 39, amount: "R$ 1.168", color: "mint" },
      { label: "Alimentação", percent: 25, amount: "R$ 749", color: "blue" },
      { label: "Transporte", percent: 15, amount: "R$ 449", color: "violet" },
      { label: "Outros", percent: 21, amount: "R$ 630", color: "gray" },
    ],
    projection: [
      { label: "Saldo projetado", value: "R$ 8.720", delta: "+11,2%", tone: "mint", points: [7842, 8070, 8360, 8720] },
      { label: "Economia mensal", value: "R$ 1.612", delta: "+25,6%", tone: "violet", points: [1283, 1402, 1496, 1612] },
      { label: "Receitas previstas", value: "R$ 4.630", delta: "+8,2%", tone: "blue", points: [4280, 4380, 4520, 4630] },
    ],
  },
  quarter: {
    label: "Jun – Ago 2026",
    range: "Últimos 3 meses",
    metrics: { balance: "R$ 7.842,90", income: "R$ 11.980,00", expense: "R$ 8.724,60", savings: "R$ 3.255,40" },
    deltas: { balance: "+18,6% no período", income: "+10,1% vs. anterior", expense: "-2,8% vs. anterior", savings: "+24,2% no período" },
    chartLabels: ["Jun", "Jul", "Ago"],
    balance: [7420, 7360, 7842.9],
    income: [3890, 3948, 4280],
    expense: [3160, 3139, 2996],
    categories: [
      { label: "Moradia", percent: 37, amount: "R$ 3.228", color: "mint" },
      { label: "Alimentação", percent: 26, amount: "R$ 2.268", color: "blue" },
      { label: "Transporte", percent: 16, amount: "R$ 1.396", color: "violet" },
      { label: "Outros", percent: 21, amount: "R$ 1.832", color: "gray" },
    ],
    projection: [
      { label: "Saldo projetado", value: "R$ 8.720", delta: "+11,2%", tone: "mint", points: [7842, 8070, 8360, 8720] },
      { label: "Economia mensal", value: "R$ 1.612", delta: "+25,6%", tone: "violet", points: [1283, 1402, 1496, 1612] },
      { label: "Receitas previstas", value: "R$ 4.630", delta: "+8,2%", tone: "blue", points: [4280, 4380, 4520, 4630] },
    ],
  },
  semester: {
    label: "Mar – Ago 2026",
    range: "Últimos 6 meses",
    metrics: { balance: "R$ 7.842,90", income: "R$ 22.488,00", expense: "R$ 17.365,40", savings: "R$ 5.122,60" },
    deltas: { balance: "+31,4% no período", income: "+14,7% vs. anterior", expense: "-1,9% vs. anterior", savings: "+39,8% no período" },
    chartLabels: ["Mar", "Abr", "Mai", "Jun", "Jul", "Ago"],
    balance: [5960, 6210, 6640, 7420, 7360, 7842.9],
    income: [3180, 3360, 3650, 3890, 3948, 4280],
    expense: [3210, 3050, 2975, 3160, 3139, 2996],
    categories: [
      { label: "Moradia", percent: 38, amount: "R$ 6.599", color: "mint" },
      { label: "Alimentação", percent: 24, amount: "R$ 4.168", color: "blue" },
      { label: "Transporte", percent: 17, amount: "R$ 2.952", color: "violet" },
      { label: "Outros", percent: 21, amount: "R$ 3.646", color: "gray" },
    ],
    projection: [
      { label: "Saldo projetado", value: "R$ 8.720", delta: "+11,2%", tone: "mint", points: [7842, 8070, 8360, 8720] },
      { label: "Economia mensal", value: "R$ 1.612", delta: "+25,6%", tone: "violet", points: [1283, 1402, 1496, 1612] },
      { label: "Receitas previstas", value: "R$ 4.630", delta: "+8,2%", tone: "blue", points: [4280, 4380, 4520, 4630] },
    ],
  },
};

function DemoMetric({ label, value, delta, tone }) {
  return (
    <div className={`${styles.demoMetric} ${styles[tone] || ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <em>{delta}</em>
    </div>
  );
}

function DemoEvolutionChart({ period }) {
  const toPoints = (values) => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values.map((value, index) => {
      const x = values.length === 1 ? 180 : 10 + (index * 340) / (values.length - 1);
      const y = 118 - ((value - min) / span) * 86;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
  };

  const balancePoints = toPoints(period.balance);
  const incomePoints = toPoints(period.income);
  const expensePoints = toPoints(period.expense);
  const lastBalancePoint = balancePoints.at(-1).split(",");

  return (
    <div className={styles.demoEvolutionChart} role="img" aria-label={`Evolução positiva do saldo acumulado em ${period.range}`}>
      <svg viewBox="0 0 360 150" preserveAspectRatio="none" aria-hidden="true">
        <line x1="10" y1="30" x2="350" y2="30" />
        <line x1="10" y1="67" x2="350" y2="67" />
        <line x1="10" y1="104" x2="350" y2="104" />
        <polygon points={`${balancePoints.join(" ")} 350,128 10,128`} className={styles.demoChartArea} />
        <polyline points={balancePoints.join(" ")} className={styles.demoBalanceLine} />
        <polyline points={incomePoints.join(" ")} className={styles.demoIncomeLine} />
        <polyline points={expensePoints.join(" ")} className={styles.demoExpenseLine} />
        <circle cx={lastBalancePoint[0]} cy={lastBalancePoint[1]} r="4" className={styles.demoChartPoint} />
      </svg>
      <div className={styles.demoChartLabels}>{period.chartLabels.map((label) => <span key={label}>{label}</span>)}</div>
    </div>
  );
}

function DemoBarChart({ period }) {
  const max = Math.max(...period.income, ...period.expense);
  const bars = period.chartLabels.map((month, index) => ({
    month,
    income: `${Math.max(22, (period.income[index] / max) * 92)}%`,
    expense: `${Math.max(18, (period.expense[index] / max) * 78)}%`,
  }));

  return (
    <div className={styles.demoBarChart} role="img" aria-label={`Comparativo de receitas e despesas em ${period.range}`}>
      <div className={styles.demoBarLegend}><span><i className={styles.legendMint} />Receitas</span><span><i className={styles.legendBlue} />Despesas</span></div>
      <div className={styles.demoBars}>
        {bars.map((bar) => (
          <div className={styles.demoBarGroup} key={bar.month}>
            <div className={styles.demoBarColumns}><i className={styles.demoIncomeBar} style={{ height: bar.income }} /><i className={styles.demoExpenseBar} style={{ height: bar.expense }} /></div>
            <span>{bar.month}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DemoSpendingChart({ period }) {
  const circumference = 219.9;
  let offset = 0;
  const segments = period.categories.map((category) => {
    const length = (category.percent / 100) * circumference;
    const segment = { ...category, length, offset };
    offset += length;
    return segment;
  });
  const total = period.metrics.expense.replace(/,\d{2}$/, "");

  return (
    <div className={styles.demoSpendingChart} role="img" aria-label={`Distribuição demonstrativa das despesas em ${period.label}`}>
      <svg viewBox="0 0 100 100" className={styles.demoDonut} aria-hidden="true">
        <circle cx="50" cy="50" r="35" className={styles.donutTrack} />
        {segments.map((segment) => (
          <circle
            key={segment.label}
            cx="50"
            cy="50"
            r="35"
            className={`${styles.donutSegment} ${styles[`donut${segment.color[0].toUpperCase()}${segment.color.slice(1)}`]}`}
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
          />
        ))}
      </svg>
      <div className={styles.demoDonutLabel}><strong>{total}</strong><span>despesas</span></div>
    </div>
  );
}

const dashboardSteps = [
  { id: 0, label: "Visão geral" },
  { id: 1, label: "Evolução financeira" },
  { id: 2, label: "Receitas e movimentações" },
];

const dashboardTourSteps = [
  { key: "summary", title: "Resumo em um olhar", description: "Os cards mostram saldo, receitas, despesas e economia para você entender o momento financeiro rapidamente." },
  { key: "controls", title: "Filtros que acompanham seu ritmo", description: "Alterne o período e o tipo de movimentação para explorar uma leitura mais específica do dashboard." },
  { key: "projection", title: "Próximos passos visíveis", description: "As projeções indicam como saldo, economia e receitas podem evoluir mantendo o ritmo atual." },
];

function TourTooltip({ step, currentIndex, onBack, onNext, onClose }) {
  const isLastStep = currentIndex === dashboardTourSteps.length - 1;
  return (
    <div className={styles.tourTooltip} role="dialog" aria-label={`Tour do dashboard: ${step.title}`}>
      <div className={styles.tourTooltipHeader}><span>Tour AuraFinance</span><button type="button" onClick={onClose} aria-label="Fechar tour">×</button></div>
      <strong>{step.title}</strong>
      <p>{step.description}</p>
      <div className={styles.tourTooltipFooter}>
        <span>{currentIndex + 1} / {dashboardTourSteps.length}</span>
        <div><button type="button" onClick={onBack} disabled={currentIndex === 0}>Voltar</button><button type="button" className={styles.tourNextButton} onClick={onNext}>{isLastStep ? "Concluir" : "Próximo"}</button></div>
      </div>
    </div>
  );
}

function DashboardVisual() {
  const [activePeriod, setActivePeriod] = useState("month");
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeStage, setActiveStage] = useState(0);
  const [tourStepIndex, setTourStepIndex] = useState(-1);
  const period = dashboardDemoPeriods[activePeriod];
  const tourStep = tourStepIndex >= 0 ? dashboardTourSteps[tourStepIndex] : null;
  const startTour = () => setTourStepIndex(0);
  const closeTour = () => setTourStepIndex(-1);
  const advanceTour = () => setTourStepIndex((current) => current >= dashboardTourSteps.length - 1 ? -1 : current + 1);
  const previousTour = () => setTourStepIndex((current) => Math.max(0, current - 1));
  const periodOptions = [
    { id: "month", label: "Mês" },
    { id: "quarter", label: "3 meses" },
    { id: "semester", label: "6 meses" },
  ];
  const filterOptions = [
    { id: "all", label: "Tudo" },
    { id: "income", label: "Receitas" },
    { id: "expense", label: "Despesas" },
  ];
  const filterLabels = { all: "Todos", income: "Receitas", expense: "Despesas" };
  const recordsByFilter = {
    all: [
      { icon: "↗", tone: "activityMint", label: "Salário recebido", detail: "Hoje, 09:42 · Receita", amount: "+ R$ 4.280" },
      { icon: "↗", tone: "activityBlue", label: "Reserva mensal", detail: "Ontem, 18:20 · Caixinha", amount: "R$ 1.283" },
      { icon: "↘", tone: "activityViolet", label: "Mercado", detail: "12 Ago, 10:15 · Alimentação", amount: "- R$ 184" },
    ],
    income: [
      { icon: "↗", tone: "activityMint", label: "Salário recebido", detail: "Hoje, 09:42 · Receita", amount: "+ R$ 4.280" },
      { icon: "↗", tone: "activityMint", label: "Freelance", detail: "08 Ago, 16:20 · Receita", amount: "+ R$ 620" },
      { icon: "↗", tone: "activityBlue", label: "Cashback", detail: "03 Ago, 08:15 · Receita", amount: "+ R$ 84" },
    ],
    expense: [
      { icon: "↘", tone: "activityViolet", label: "Mercado", detail: "12 Ago, 10:15 · Alimentação", amount: "- R$ 184" },
      { icon: "↘", tone: "activityBlue", label: "Transporte", detail: "10 Ago, 07:40 · Mobilidade", amount: "- R$ 96" },
      { icon: "↘", tone: "activityViolet", label: "Assinaturas", detail: "05 Ago, 12:05 · Serviços", amount: "- R$ 49" },
    ],
  };
  const activeRecords = recordsByFilter[activeFilter];

  return (
    <div className={styles.dashboardVisual} data-period={activePeriod} aria-label="Prévia demonstrativa do dashboard interno AuraFinance">
      <div className={styles.visualTopbar}>
        <div className={styles.visualDots}><span /><span /><span /></div>
        <span className={styles.visualUrl}>app / overview</span>
        <div className={styles.visualTopbarActions}>
          <span className={styles.liveBadge}><i /> Dados demonstrativos</span>
          <button type="button" className={styles.tourTrigger} onClick={startTour} aria-label="Abrir tour guiado do dashboard"><FaQuestionCircle /> Tour guiado</button>
        </div>
      </div>
      <div className={styles.visualBody}>
        <aside className={styles.visualSidebar} aria-label="Navegação demonstrativa">
          <div className={styles.visualLogo}>A</div>
          <span className={`${styles.visualNavIcon} ${styles.visualNavActive}`} aria-label="Resumo"><FaHome /></span>
          <span className={styles.visualNavIcon} aria-label="Despesas"><FaMoneyBillWave /></span>
          <span className={styles.visualNavIcon} aria-label="Categorias"><FaChartPie /></span>
          <span className={styles.visualNavIcon} aria-label="Evolução"><FaChartLine /></span>
          <span className={styles.visualNavIcon} aria-label="Extrato"><FaFileAlt /></span>
        </aside>
          <div className={`${styles.visualContent} ${styles.demoContentAnimated}`} key={`${activeStage}-${activePeriod}-${activeFilter}`}>
            <div className={styles.visualHeading}>
              <div><small>Visão financeira</small><strong>{dashboardSteps[activeStage].label}</strong></div>
              <span className={styles.visualDate}>{period.label}</span>
            </div>
            <div className={`${styles.demoControlBar} ${tourStep?.key === "controls" ? styles.tourTarget : ""}`}>
              <div className={styles.demoPeriodTabs} role="group" aria-label="Selecionar período demonstrativo">
                {periodOptions.map((option) => <button type="button" key={option.id} className={activePeriod === option.id ? styles.demoTabActive : ""} onClick={() => setActivePeriod(option.id)} aria-pressed={activePeriod === option.id}>{option.label}</button>)}
              </div>
              <div className={styles.demoFilterTabs} role="group" aria-label="Filtrar movimentações demonstrativas">
                {filterOptions.map((option) => <button type="button" key={option.id} className={activeFilter === option.id ? styles.demoFilterActive : ""} onClick={() => setActiveFilter(option.id)} aria-pressed={activeFilter === option.id}>{option.label}</button>)}
              </div>
            </div>

            {activeStage === 0 && (
              <>
                <div className={`${styles.visualMetrics} ${tourStep?.key === "summary" ? styles.tourTarget : ""}`}>
                  <DemoMetric label="Saldo disponível" value={period.metrics.balance} delta={period.deltas.balance} tone="demoBalance" />
                  <DemoMetric label="Receitas" value={period.metrics.income} delta={period.deltas.income} tone="demoIncome" />
                  <DemoMetric label="Despesas" value={period.metrics.expense} delta={period.deltas.expense} tone="demoExpense" />
                  <DemoMetric label="Economia" value={period.metrics.savings} delta={period.deltas.savings} tone="demoSavings" />
                </div>
                <div className={styles.visualMainGrid}>
                  <div className={`${styles.visualPanel} ${styles.visualEvolutionPanel}`}>
                    <div className={styles.visualCardTitle}><span>Evolução financeira</span><small>{period.range}</small></div>
                    <div className={styles.demoChartLegend}><span><i className={styles.legendMint} />Saldo acumulado</span><span><i className={styles.legendBlue} />Receitas</span><span><i className={styles.legendGray} />Despesas</span></div>
                    <DemoEvolutionChart period={period} />
                  </div>
                  <div className={`${styles.visualPanel} ${styles.visualSpendingPanel}`}>
                    <div className={styles.visualCardTitle}><span>Despesas por categoria</span><small>{period.label}</small></div>
                    <div className={styles.spendingLayout}><DemoSpendingChart period={period} /><div className={styles.spendingList}>{period.categories.map((category) => <div key={category.label}><i className={styles[`dot${category.color[0].toUpperCase()}${category.color.slice(1)}`]} /><span>{category.label}<small>{category.percent}%</small></span><strong>{category.amount}</strong></div>)}</div></div>
                  </div>
                </div>
                <div className={styles.visualBottomGrid}>
                  <div className={`${styles.visualPanel} ${styles.visualActivity}`}>
                    <div className={styles.visualCardTitle}><span>Receitas x despesas</span><small>{period.range}</small></div>
                    <DemoBarChart period={period} />
                  </div>
                  <div className={`${styles.visualPanel} ${styles.visualRecent}`}>
                    <div className={styles.visualCardTitle}><span>Movimentações recentes</span><small>Exibindo {filterLabels[activeFilter]}</small></div>
                    {activeRecords.map((record) => <div className={styles.activityRow} key={`${activeFilter}-${record.label}`}><i className={styles[record.tone]}>{record.icon}</i><span>{record.label}<small>{record.detail}</small></span><strong>{record.amount}</strong></div>)}
                  </div>
                </div>
              </>
            )}

            {activeStage === 1 && (
              <div className={`${styles.visualStagePanel} ${tourStep?.key === "projection" ? styles.tourTarget : ""}`}>
                <div className={styles.visualStageIntro}><span>Leitura do período</span><small>Dados demonstrativos otimistas</small></div>
                <div className={styles.visualMainGrid}>
                  <div className={`${styles.visualPanel} ${styles.visualEvolutionPanel}`}>
                    <div className={styles.visualCardTitle}><span>Evolução financeira</span><small>{period.range}</small></div>
                    <div className={styles.demoChartLegend}><span><i className={styles.legendMint} />Saldo acumulado</span><span><i className={styles.legendBlue} />Receitas</span><span><i className={styles.legendGray} />Despesas</span></div>
                    <DemoEvolutionChart period={period} />
                  </div>
                  <div className={`${styles.visualPanel} ${styles.visualSpendingPanel}`}>
                    <div className={styles.visualCardTitle}><span>Despesas por categoria</span><small>{period.label}</small></div>
                    <div className={styles.spendingLayout}><DemoSpendingChart period={period} /><div className={styles.spendingList}>{period.categories.map((category) => <div key={category.label}><i className={styles[`dot${category.color[0].toUpperCase()}${category.color.slice(1)}`]} /><span>{category.label}<small>{category.percent}%</small></span><strong>{category.amount}</strong></div>)}</div></div>
                  </div>
                </div>
              </div>
            )}

            {activeStage === 2 && (
              <div className={styles.visualStagePanel}>
                <div className={styles.visualStageIntro}><span>Movimentações do período</span><small>Registros fictícios para demonstração</small></div>
                <div className={styles.visualBottomGrid}>
                  <div className={`${styles.visualPanel} ${styles.visualActivity}`}>
                    <div className={styles.visualCardTitle}><span>Receitas x despesas</span><small>{period.range}</small></div>
                    <DemoBarChart period={period} />
                  </div>
                  <div className={`${styles.visualPanel} ${styles.visualRecent}`}>
                    <div className={styles.visualCardTitle}><span>Movimentações recentes</span><small>Exibindo {filterLabels[activeFilter]}</small></div>
                    {activeRecords.map((record) => <div className={styles.activityRow} key={`${activeFilter}-${record.label}`}><i className={styles[record.tone]}>{record.icon}</i><span>{record.label}<small>{record.detail}</small></span><strong>{record.amount}</strong></div>)}
                  </div>
                </div>
              </div>
            )}

            <nav className={styles.visualStepNavigation} aria-label="Etapas do dashboard demonstrativo">
              <button type="button" className={styles.stepNavButton} onClick={() => setActiveStage((current) => Math.max(0, current - 1))} disabled={activeStage === 0} aria-label="Voltar para a etapa anterior">Anterior</button>
              <div className={styles.visualStepIndicators} role="tablist" aria-label="Selecionar etapa do dashboard">
                {dashboardSteps.map((step) => <button type="button" key={step.id} className={`${styles.visualStepIndicator} ${activeStage === step.id ? styles.visualStepIndicatorActive : ""}`} onClick={() => setActiveStage(step.id)} role="tab" aria-selected={activeStage === step.id} aria-label={`Ir para ${step.label}`}><span>{step.id + 1}/3</span><small>{step.label}</small></button>)}
              </div>
              <button type="button" className={`${styles.stepNavButton} ${styles.stepNavPrimary}`} onClick={() => setActiveStage((current) => current < dashboardSteps.length - 1 ? current + 1 : 0)}>{activeStage === dashboardSteps.length - 1 ? "Visão geral" : "Próximo"}</button>
            </nav>
          </div>
      </div>
      <div className={styles.floatCard}><span className={styles.floatIcon}><FaShieldAlt /></span><span><small>Privacidade ativa</small><strong>Seus dados sob controle</strong></span></div>
      {tourStep && <TourTooltip step={tourStep} currentIndex={tourStepIndex} onBack={previousTour} onNext={advanceTour} onClose={closeTour} />}
    </div>
  );
}

function CarouselVisual({ type }) {
  if (type === "categories") {
    return (
      <div className={styles.carouselVisual}>
        <div className={styles.miniWindowTop}><span>Despesas por categoria</span><small>Agosto 2026</small></div>
        <div className={styles.categoryVisualBody}>
          <div className={styles.categoryDonut}><span>R$ 2.819<small>total</small></span></div>
          <div className={styles.categoryList}>
            <div><i className={styles.dotMint} /><span>Moradia<small>42%</small></span><strong>R$ 1.184</strong></div>
            <div><i className={styles.dotBlue} /><span>Alimentação<small>24%</small></span><strong>R$ 676</strong></div>
            <div><i className={styles.dotViolet} /><span>Transporte<small>18%</small></span><strong>R$ 507</strong></div>
            <div><i className={styles.dotGray} /><span>Outros<small>16%</small></span><strong>R$ 452</strong></div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "privacy") {
    return (
      <div className={styles.carouselVisual}>
        <div className={styles.miniWindowTop}><span>Modo de privacidade</span><small><FaLock /> Ativo</small></div>
        <div className={styles.privacyVisualBody}>
          <div className={styles.privacyMainValue}><small>Saldo disponível</small><strong>******</strong><span>Seus valores, sob seu controle.</span></div>
          <div className={styles.privacyRows}><div><i>↗</i><span>Receitas<strong>******</strong></span></div><div><i>↓</i><span>Despesas<strong>******</strong></span></div><div><i>◎</i><span>Investimentos<strong>******</strong></span></div></div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.carouselVisual}>
      <div className={styles.miniWindowTop}><span>Evolução financeira</span><small>6 meses <FaChevronRight /></small></div>
      <div className={styles.lineVisualBody}>
        <div className={styles.lineVisualLegend}><span><i className={styles.legendMint} />Saldo acumulado</span><span><i className={styles.legendBlue} />Receitas</span><span><i className={styles.legendGray} />Despesas</span></div>
        <div className={styles.largeLineChart}><span className={styles.largeLineOne} /><span className={styles.largeLineTwo} /><span className={styles.largeLineThree} /><div className={styles.lineAxis}><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span></div></div>
      </div>
    </div>
  );
}

function FeatureCard({ feature, className = "" }) {
  const Icon = feature.icon;
  return (
    <article className={`${styles.featureCard} ${className}`.trim()}>
      <div className={`${styles.featureIcon} ${styles[feature.accent]}`}><Icon /></div>
      <span className={styles.featureNumber}>{feature.eyebrow}</span>
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
      <span className={styles.cardArrow}><FaArrowRight /></span>
    </article>
  );
}

function PlanCard({ plan, className = "" }) {
  return (
    <article className={`${styles.planCard} ${plan.recommended ? styles.planRecommended : ""} ${className}`.trim()}>
      {plan.recommended && <span className={styles.recommendedBadge}>Mais escolhido</span>}
      <span className={styles.planName}>{plan.name}</span>
      <p>{plan.description}</p>
      <div className={styles.planPrice}><strong>{plan.price}</strong><span>{plan.suffix}</span></div>
      <Link to="/registrar" className={plan.recommended ? styles.primaryButton : styles.secondaryButton}>{plan.cta}<FaArrowRight /></Link>
      <div className={styles.planDivider} />
      <span className={styles.planIncludes}>Inclui:</span>
      <ul>{plan.features.map((feature) => <li key={feature}><FaCheck /> {feature}</li>)}</ul>
    </article>
  );
}

function LandingPage() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const activeCarouselSlide = slides[activeSlide];

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!window.ScrollReveal) return undefined;

    const sr = window.ScrollReveal();
    sr.reveal(".reveal", {
      origin: "bottom",
      distance: "32px",
      duration: 850,
      delay: 120,
      interval: 80,
      easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
      scale: 1,
      mobile: true,
      reset: false,
      cleanup: true,
    });

    return () => {
      if (typeof sr.destroy === "function") {
        sr.destroy();
      }
    };
  }, []);

  const changeSlide = (direction) => {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  };

  return (
    <div className={styles.page}>
      <header className={styles.navbar}>
        <div className={styles.navInner}>
          <Brand />
          <button type="button" className={styles.menuButton} onClick={() => setMenuOpen((current) => !current)} aria-expanded={isMenuOpen} aria-controls="landing-navigation" aria-label="Abrir menu">
            <span /><span />
          </button>
          <nav id="landing-navigation" className={`${styles.navLinks} ${isMenuOpen ? styles.navOpen : ""}`}>
            <a href="#produto" onClick={() => setMenuOpen(false)}>Produto</a>
            <a href="#funcionalidades" onClick={() => setMenuOpen(false)}>Funcionalidades</a>
            <a href="#planos" onClick={() => setMenuOpen(false)}>Planos</a>
            <a href="#depoimentos" onClick={() => setMenuOpen(false)}>Histórias</a>
          </nav>
          <div className={styles.navActions}>
            <ThemeToggle compact />
            <Link to="/login" className={styles.loginLink}>Entrar</Link>
            <Link to="/registrar" className={styles.navCta}>Começar agora <FaArrowRight /></Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <SideRays
            className={styles.heroRays}
            speed={0.65}
            rayColor1="#3ecf8e"
            rayColor2="#75aaf9"
            intensity={1.1}
            spread={1.35}
            origin="top-right"
            tilt={-9}
            saturation={1.1}
            blend={0.62}
            falloff={1.9}
            opacity={0.52}
          />
          <div className={styles.heroInner}>
            <div className={`${styles.heroCopy} reveal`}>
              <h1>Seu dinheiro merece <span>um lugar melhor.</span></h1>
              <p>O AuraFinance transforma movimentações em clareza para você organizar sua vida, acompanhar seus objetivos e decidir com mais confiança.</p>
              <div className={styles.heroActions}>
                <Link to="/registrar" className={styles.primaryButton}>Começar agora <FaArrowRight /></Link>
                <a href="#produto" className={styles.textButton}>Conhecer a plataforma <FaArrowRight /></a>
              </div>
              <div className={styles.heroProof}><div className={styles.avatarStack}><span>MA</span><span>RM</span><span>CR</span><b>+</b></div><span>Feito para decisões mais tranquilas.</span></div>
            </div>
            <div className={`${styles.heroVisualWrap} reveal`}><div className={styles.heroOrb} /><DashboardVisual /></div>
          </div>
          <div className={styles.heroRail}><span>PLANEJE</span><i /><span>ACOMPANHE</span><i /><span>EVOLUA</span></div>
        </section>

        <section className={styles.logoStrip} aria-label="Princípios do AuraFinance">
          <span>UMA VISÃO MAIS CLARA PARA</span><strong>ROTINA</strong><strong>OBJETIVOS</strong><strong>DECISÕES</strong><strong>FUTURO</strong>
        </section>

        <section className={`${styles.section} ${styles.introSection}`} id="produto">
          <div className={styles.sectionGrid}>
            <SectionHeader className="reveal" eyebrow="O produto" title="Menos ansiedade. Mais contexto." description="O AuraFinance nasceu para tirar o peso de controlar o dinheiro e devolver a sensação de direção. Uma experiência simples para enxergar o presente e construir o próximo passo." />
            <div className={`${styles.introStatement} reveal`}><span>01 —</span><p>Organização não precisa ser complicada. Precisa ser constante.</p><Link to="/registrar" className={styles.inlineLink}>Comece em poucos minutos <FaArrowRight /></Link></div>
          </div>
          <div className={styles.principleGrid}><div className={`${styles.principleCard} reveal`}><span>01</span><strong>Veja o todo</strong><p>Um painel que transforma números dispersos em uma narrativa financeira fácil de entender.</p></div><div className={`${styles.principleCard} reveal`}><span>02</span><strong>Escolha melhor</strong><p>Dados bem organizados criam espaço para decisões mais conscientes e menos impulsivas.</p></div><div className={`${styles.principleCard} reveal`}><span>03</span><strong>Avance sempre</strong><p>Metas, caixinhas e histórico tornam cada pequena evolução visível ao longo do tempo.</p></div></div>
        </section>

        <section className={`${styles.section} ${styles.featuresSection}`} id="funcionalidades">
          <SectionHeader className="reveal" eyebrow="Tudo conectado" title="Uma base sólida para a sua vida financeira." description="Tudo que você precisa para sair do improviso e criar uma rotina financeira que acompanha o seu ritmo." />
          <div className={styles.featureGrid}>{features.map((feature) => <FeatureCard key={feature.title} feature={feature} className="reveal" />)}</div>
        </section>

        <section className={`${styles.section} ${styles.carouselSection}`}>
          <div className={styles.carouselIntro}><SectionHeader className="reveal" eyebrow={activeCarouselSlide.eyebrow} title={activeCarouselSlide.title} description={activeCarouselSlide.description} /><div className={`${styles.carouselControls} reveal`}><button type="button" onClick={() => changeSlide(-1)} aria-label="Destaque anterior"><FaChevronLeft /></button><button type="button" onClick={() => changeSlide(1)} aria-label="Próximo destaque"><FaChevronRight /></button></div></div>
          <div className={`${styles.carouselFrame} reveal`}>
            <div key={activeCarouselSlide.type} className={styles.carouselStage}>
              <CarouselVisual type={activeCarouselSlide.type} />
            </div>
          </div>
          <div className={`${styles.carouselFooter} reveal`}><span>{String(activeSlide + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span><div className={styles.carouselIndicators}>{slides.map((slide, index) => <button type="button" key={slide.type} className={index === activeSlide ? styles.indicatorActive : ""} onClick={() => setActiveSlide(index)} aria-label={`Ir para destaque ${index + 1}`} aria-current={index === activeSlide ? "true" : undefined} />)}</div><span>Explore o seu ritmo <FaArrowRight /></span></div>
        </section>

        <section className={`${styles.section} ${styles.benefitSection}`}>
          <div className={`${styles.benefitVisual} reveal`}><div className={styles.benefitRing}><span>+</span><strong>12,8%</strong><small>evolução no mês</small></div><div className={`${styles.benefitTag} ${styles.benefitTagOne}`}><FaChartLine /> Visão em tempo real</div><div className={`${styles.benefitTag} ${styles.benefitTagTwo}`}><FaLock /> Privacidade por padrão</div></div>
          <div className={`${styles.benefitCopy} reveal`}><SectionHeader eyebrow="Por que AuraFinance" title="A tecnologia trabalha para deixar tudo mais humano." description="Você não precisa gostar de planilhas para cuidar bem do seu dinheiro. Precisa de uma ferramenta que respeite seu tempo e ajude a revelar o que realmente importa." /><div className={styles.benefitList}><div><i><FaHistory /></i><span><strong>Histórico sem ruído</strong><small>Registre, encontre e compreenda cada movimentação.</small></span></div><div><i><FaBullseye /></i><span><strong>Objetivos visíveis</strong><small>Transforme planos abstratos em passos acompanháveis.</small></span></div><div><i><FaShieldAlt /></i><span><strong>Controle de verdade</strong><small>Privacidade, contexto e autonomia na mesma experiência.</small></span></div></div></div>
        </section>

        <section className={`${styles.section} ${styles.pricingSection}`} id="planos">
          <SectionHeader className="reveal" eyebrow="Planos demonstrativos" title="Comece simples. Cresça quando fizer sentido." description="Uma estrutura clara para cada momento da sua jornada — sem letras pequenas, sem complicação." align="center" />
          <div className={styles.planGrid}>{plans.map((plan) => <PlanCard key={plan.name} plan={plan} className="reveal" />)}</div>
          <p className={`${styles.demoNote} reveal`}>Valores meramente demonstrativos para a apresentação do produto.</p>
        </section>

        <section className={`${styles.section} ${styles.testimonialsSection}`} id="depoimentos">
          <SectionHeader className="reveal" eyebrow="Histórias reais, por enquanto fictícias" title="A clareza muda a conversa." description="Depoimentos demonstrativos que representam o tipo de experiência que o AuraFinance quer construir." />
          <div className={styles.testimonialGrid}>{testimonials.map((testimonial) => <article className={`${styles.testimonialCard} reveal`} key={testimonial.name}><FaQuoteLeft className={styles.quoteIcon} /><p>“{testimonial.quote}”</p><div><span className={styles.testimonialAvatar}>{testimonial.name.split(" ").map((part) => part[0]).join("")}</span><span><strong>{testimonial.name}</strong><small>{testimonial.role}</small></span></div></article>)}</div>
        </section>

        <section className={`${styles.finalCta} reveal`}><div><span className={styles.eyebrow}>Seu próximo passo começa aqui</span><h2>Organize o presente.<br /><span>Construa o próximo.</span></h2></div><Link to="/registrar" className={styles.primaryButton}>Começar agora <FaArrowRight /></Link></section>
      </main>

      <footer className={styles.footer}><div className={styles.footerTop}><Brand compact /><p>Uma forma mais clara de cuidar do seu dinheiro.</p><div className={styles.footerLinks}><div><strong>Produto</strong><a href="#funcionalidades">Funcionalidades</a><a href="#planos">Planos</a><a href="#depoimentos">Histórias</a></div><div><strong>Conta</strong><Link to="/login">Entrar</Link><Link to="/registrar">Criar conta</Link><Link to="/aura">Abrir painel</Link></div><div><strong>Institucional</strong><a href="#produto">Sobre o AuraFinance</a><a href="#produto">Privacidade</a><a href="#produto">Contato</a></div></div></div><div className={styles.footerBottom}><span>© 2026 AuraFinance. Projeto demonstrativo.</span><span>Feito para decisões mais tranquilas. <span className={styles.footerDot}>●</span></span></div></footer>
    </div>
  );
}

export default LandingPage;

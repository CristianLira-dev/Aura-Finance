import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaBullseye,
  FaChartLine,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaExchangeAlt,
  FaFileAlt,
  FaHistory,
  FaLayerGroup,
  FaLock,
  FaQuoteLeft,
  FaShieldAlt,
  FaWallet,
} from "react-icons/fa";
import styles from "./LandingPage.module.css";
import SideRays from "../SideRays/SideRays";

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

function DashboardVisual() {
  return (
    <div className={styles.dashboardVisual} aria-label="Prévia visual do dashboard AuraFinance">
      <div className={styles.visualTopbar}>
        <div className={styles.visualDots}><span /><span /><span /></div>
        <span className={styles.visualUrl}>app / overview</span>
        <span className={styles.liveBadge}><i /> Live</span>
      </div>
      <div className={styles.visualBody}>
        <aside className={styles.visualSidebar}>
          <div className={styles.visualLogo}>A</div>
          <span className={styles.visualNavActive} />
          <span /><span /><span /><span />
        </aside>
        <div className={styles.visualContent}>
          <div className={styles.visualHeading}>
            <div><small>Visão financeira</small><strong>Resumo geral</strong></div>
            <span className={styles.visualDate}>Ago 2026</span>
          </div>
          <div className={styles.visualMetrics}>
            <div><small>Saldo</small><strong>R$ 6.784</strong><em>+12,8%</em></div>
            <div><small>Receitas</small><strong>R$ 3.322</strong><em>+8,2%</em></div>
            <div><small>Despesas</small><strong>R$ 2.819</strong><em className={styles.metricDown}>-4,1%</em></div>
          </div>
          <div className={styles.visualLowerGrid}>
            <div className={styles.visualChart}>
              <div className={styles.visualCardTitle}><span>Evolução</span><small>Últimos 6 meses</small></div>
              <div className={styles.chartArea}>
                <span className={styles.chartLine} />
                <div className={styles.chartBars}><i style={{ height: "32%" }} /><i style={{ height: "48%" }} /><i style={{ height: "42%" }} /><i style={{ height: "70%" }} /><i style={{ height: "58%" }} /><i style={{ height: "88%" }} /></div>
              </div>
              <div className={styles.chartLabels}><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span></div>
            </div>
            <div className={styles.visualActivity}>
              <div className={styles.visualCardTitle}><span>Atividade</span><small>Ver tudo</small></div>
              <div className={styles.activityRow}><i className={styles.activityMint}>↗</i><span>Receita recebida<small>Hoje, 09:42</small></span><strong>+ R$ 850</strong></div>
              <div className={styles.activityRow}><i className={styles.activityBlue}>↗</i><span>Mercado<small>Ontem, 18:20</small></span><strong>- R$ 124</strong></div>
              <div className={styles.activityRow}><i className={styles.activityViolet}>↗</i><span>Caixinha<small>12 Ago, 10:15</small></span><strong>R$ 300</strong></div>
            </div>
          </div>
        </div>
      </div>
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
              <div className={styles.statusPill}><span className={styles.statusDot} /> Clareza financeira, todos os dias</div>
              <h1>Seu dinheiro merece <span>um lugar melhor.</span></h1>
              <p>O AuraFinance transforma movimentações em clareza para você organizar sua vida, acompanhar seus objetivos e decidir com mais confiança.</p>
              <div className={styles.heroActions}>
                <Link to="/registrar" className={styles.primaryButton}>Começar agora <FaArrowRight /></Link>
                <a href="#produto" className={styles.textButton}>Conhecer a plataforma <FaArrowRight /></a>
              </div>
              <div className={styles.heroProof}><div className={styles.avatarStack}><span>MA</span><span>RM</span><span>CR</span><b>+</b></div><span>Feito para decisões mais tranquilas.</span></div>
            </div>
            <div className={`${styles.heroVisualWrap} reveal`}><div className={styles.heroOrb} /><DashboardVisual /><div className={styles.floatCard}><span className={styles.floatIcon}><FaShieldAlt /></span><span><small>Privacidade ativa</small><strong>Seus dados sob controle</strong></span></div></div>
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

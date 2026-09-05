import styles from "./DataSkeleton.module.css";

function SkeletonBlock({ className = "" }) {
  return <span className={`${styles.skeleton} ${className}`} aria-hidden="true" />;
}

function DashboardSkeleton() {
  return (
    <section className={styles.page} aria-busy="true" aria-label="Carregando dados financeiros">
      <div className={styles.header}>
        <SkeletonBlock className={styles.lineMedium} />
        <SkeletonBlock className={styles.lineLarge} />
      </div>
      <div className={styles.cards}>
        {Array.from({ length: 5 }, (_, index) => (
          <article className={styles.card} key={index}>
            <SkeletonBlock className={styles.lineSmall} />
            <SkeletonBlock className={styles.value} />
          </article>
        ))}
      </div>
      <div className={styles.dashboardGrid}>
        <div className={styles.chartCard}>
          <SkeletonBlock className={styles.chartCircle} />
          <div className={styles.stack}>
            <SkeletonBlock className={styles.lineMedium} />
            <SkeletonBlock className={styles.lineLarge} />
            <SkeletonBlock className={styles.lineLarge} />
            <SkeletonBlock className={styles.lineMedium} />
          </div>
        </div>
        <div className={styles.tableCard}>
          <SkeletonBlock className={styles.lineMedium} />
          {Array.from({ length: 5 }, (_, index) => (
            <SkeletonBlock className={styles.row} key={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TableSkeleton() {
  return (
    <section className={styles.page} aria-busy="true" aria-label="Carregando registros">
      <div className={styles.header}>
        <SkeletonBlock className={styles.lineSmall} />
        <SkeletonBlock className={styles.lineLarge} />
      </div>
      <div className={styles.tableCard}>
        <SkeletonBlock className={styles.lineMedium} />
        {Array.from({ length: 7 }, (_, index) => (
          <SkeletonBlock className={styles.row} key={index} />
        ))}
      </div>
    </section>
  );
}

function ChartSkeleton() {
  return (
    <section className={styles.page} aria-busy="true" aria-label="Carregando análise financeira">
      <div className={styles.header}>
        <SkeletonBlock className={styles.lineSmall} />
        <SkeletonBlock className={styles.lineLarge} />
      </div>
      <div className={styles.cards}>
        {Array.from({ length: 3 }, (_, index) => (
          <article className={styles.card} key={index}>
            <SkeletonBlock className={styles.lineSmall} />
            <SkeletonBlock className={styles.value} />
          </article>
        ))}
      </div>
      <div className={styles.chartWide}>
        <SkeletonBlock className={styles.chartArea} />
      </div>
    </section>
  );
}

function DataSkeleton({ variant = "chart" }) {
  if (variant === "dashboard") return <DashboardSkeleton />;
  if (variant === "table") return <TableSkeleton />;
  return <ChartSkeleton />;
}

export default DataSkeleton;

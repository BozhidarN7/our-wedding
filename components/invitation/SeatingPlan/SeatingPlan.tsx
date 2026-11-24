import styles from './SeatingPlan.module.css';

const guestTableCount = 12;
const chairsPerTable = 8;
const chairAngles = Array.from(
  { length: chairsPerTable },
  (_, index) => (360 / chairsPerTable) * index,
);

export function SeatingPlan() {
  return (
    <section
      className={`site-shell ${styles.section}`}
      id="seating-plan"
      aria-labelledby="seating-plan-title"
    >
      <div className={styles.heading}>
        <p className="eyebrow">04 / За празничната вечеря</p>
        <h2 id="seating-plan-title">План на местата</h2>
        <p className={styles.notice}>
          Разпределението по маси и места ще бъде достъпно един месец преди
          сватбата.
        </p>
      </div>
      <figure className={styles.plan}>
        <svg
          className={styles.diagram}
          viewBox="0 0 408 552"
          aria-hidden="true"
        >
          {Array.from({ length: guestTableCount }, (_, index) => {
            const x = 72 + (index % 3) * 132;
            const y = 58 + Math.floor(index / 3) * 114;

            return (
              <g key={index + 1} transform={`translate(${x} ${y})`}>
                {chairAngles.map((angle) => (
                  <rect
                    key={angle}
                    className={styles.chair}
                    x="-7"
                    y="-44"
                    width="14"
                    height="10"
                    rx="3"
                    transform={`rotate(${angle})`}
                  />
                ))}
                <circle className={styles.table} r="27" />
                <text
                  className={styles.number}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {index + 1}
                </text>
              </g>
            );
          })}
          <g transform="translate(336 504)">
            <circle className={styles.teamTable} r="31" />
            <text
              className={styles.teamLabel}
              textAnchor="middle"
              dominantBaseline="central"
            >
              Екип
            </text>
          </g>
        </svg>
        <figcaption>
          Схематичен план: {guestTableCount} маси за гости с по {chairsPerTable}{' '}
          места и отделна маса за екипа в ъгъла.
        </figcaption>
      </figure>
    </section>
  );
}

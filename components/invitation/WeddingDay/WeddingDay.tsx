import styles from './WeddingDay.module.css';
import {
  schedule,
  weddingEvents,
} from '@/components/invitation/wedding-content';

export function WeddingDay() {
  return (
    <>
      <section
        className={`site-shell ${styles.celebration}`}
        id="celebration"
        aria-labelledby="celebration-title"
      >
        <p className="eyebrow">01 / Празникът</p>
        <h2 id="celebration-title">Сватбеният ден</h2>
        <div className={styles.eventGrid}>
          {weddingEvents.map((event) => (
            <section
              className={styles.event}
              id={event.id}
              key={event.id}
              aria-labelledby={`${event.id}-title`}
            >
              <h3 id={`${event.id}-title`}>{event.title}</h3>
              <p>{event.description}</p>
              <dl>
                <div>
                  <dt>Час</dt>
                  <dd>{event.time}</dd>
                </div>
                <div>
                  <dt>Място</dt>
                  <dd>{event.place}</dd>
                </div>
              </dl>
            </section>
          ))}
        </div>
      </section>

      <section
        className={styles.schedule}
        id="schedule"
        aria-labelledby="schedule-title"
        tabIndex={-1}
      >
        <div className={`site-shell ${styles.scheduleLayout}`}>
          <div>
            <p className="eyebrow">02 / Ред на събитията</p>
            <h2 id="schedule-title" data-couple-cue="details">
              Програма
            </h2>
            <p className={styles.placeholder}>
              Примерна програма. Часовете още не са потвърдени.
            </p>
          </div>
          <ol className={styles.timeline}>
            {schedule.map(({ title, description }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

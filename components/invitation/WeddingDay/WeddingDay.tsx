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
                  <dd className={styles.location}>
                    <span>{event.place.name}</span>
                    <span>{event.place.address}</span>
                    <a
                      aria-label={`Отвори на картата: ${event.place.name}`}
                      className={styles.mapLink}
                      href={event.place.mapUrl}
                    >
                      <svg
                        aria-hidden="true"
                        fill="none"
                        height="16"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                        width="16"
                      >
                        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>Отвори на картата</span>
                    </a>
                  </dd>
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
          </div>
          <ol className={styles.timeline}>
            {schedule.map(({ time, title }) => (
              <li key={title}>
                <time dateTime={time}>{time}</time>
                <h3>{title}</h3>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

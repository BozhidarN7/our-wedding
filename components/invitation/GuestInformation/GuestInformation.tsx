import styles from './GuestInformation.module.css';
import { SeatingPlan } from '@/components/invitation/SeatingPlan';
import { guestNotes, questions } from '@/components/invitation/wedding-content';

export function GuestInformation() {
  return (
    <>
      <section
        className={`site-shell ${styles.guide}`}
        id="guest-information"
        aria-labelledby="guest-information-title"
        tabIndex={-1}
      >
        <p className="eyebrow" id="guest-information-title">
          <span aria-hidden="true">03 / </span>За гостите
        </p>
        <div className={styles.guideGrid}>
          {guestNotes.map(({ id, title, paragraphs }) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`}>{title}</h2>
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {id === 'dress-code' && (
                <svg
                  aria-label="Сватбени цветове: пепел от рози и салвиево зелено"
                  className={styles.palette}
                  role="img"
                  viewBox="0 0 92 40"
                  width="92"
                  height="40"
                >
                  <circle className={styles.dustyRose} cx="20" cy="20" r="20" />
                  <circle className={styles.sage} cx="72" cy="20" r="20" />
                </svg>
              )}
            </section>
          ))}
        </div>
      </section>

      <SeatingPlan />

      <section
        className={`site-shell ${styles.faq}`}
        id="faq"
        aria-labelledby="faq-title"
        tabIndex={-1}
      >
        <div>
          <p className="eyebrow">05 / Добре е да знаете</p>
          <h2 id="faq-title">Често задавани въпроси</h2>
        </div>
        <div className={styles.disclosures}>
          {questions.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

import styles from './GuestInformation.module.css';
import { guestNotes, questions } from '@/components/invitation/wedding-content';

export function GuestInformation() {
  return (
    <>
      <div className={`site-shell ${styles.guide}`}>
        <p className="eyebrow">03 / За гостите</p>
        <div className={styles.guideGrid}>
          {guestNotes.map(({ id, title, description }) => (
            <section
              key={id}
              id={id}
              aria-labelledby={`${id}-title`}
              tabIndex={id === 'venues' ? -1 : undefined}
            >
              <h2 id={`${id}-title`}>{title}</h2>
              <p>{description}</p>
            </section>
          ))}
        </div>
      </div>

      <section
        className={`site-shell ${styles.faq}`}
        id="faq"
        aria-labelledby="faq-title"
        tabIndex={-1}
      >
        <div>
          <p className="eyebrow">04 / Добре е да знаете</p>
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

import styles from '../RsvpForm.module.css';
import { type AnswersByGuest, type Guest, dietOptions } from '../rsvpDraft';

type RsvpReviewProps = {
  submitter: string;
  guests: Guest[];
  answers: AnswersByGuest;
  isSubmitting: boolean;
  onEditNames: () => void;
  onEditGuest: (guestId: number) => void;
};

export function RsvpReview({
  submitter,
  guests,
  answers,
  isSubmitting,
  onEditNames,
  onEditGuest,
}: RsvpReviewProps) {
  return (
    <div className={styles.fields}>
      <div className={styles.reviewHeader}>
        <p>
          Отговорът е попълнен от: <strong>{submitter}</strong>
        </p>
        <button
          className={styles.secondary}
          type="button"
          disabled={isSubmitting}
          onClick={onEditNames}
        >
          Редактирайте имената
        </button>
      </div>
      <ol className={styles.reviewList} role="list">
        {guests.map((guest, index) => {
          const answer = answers[guest.id];
          return (
            <li className={styles.reviewGuest} key={guest.id}>
              <h3>
                Гост {index + 1}: {guest.name}
              </h3>
              <dl className={styles.details}>
                <div>
                  <dt>Присъствие</dt>
                  <dd>
                    {answer?.attendance === 'yes'
                      ? 'Ще присъства'
                      : 'Няма да присъства'}
                  </dd>
                </div>
                {answer?.attendance === 'yes' && (
                  <>
                    <div>
                      <dt>Нужда от настаняване</dt>
                      <dd>{answer.accommodation === 'yes' ? 'Да' : 'Не'}</dd>
                    </div>
                    <div>
                      <dt>Хранителен режим</dt>
                      <dd>
                        {
                          dietOptions.find(({ value }) => value === answer.diet)
                            ?.label
                        }
                        {answer.diet === 'other' && `: ${answer.other}`}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
              <button
                className={styles.secondary}
                type="button"
                disabled={isSubmitting}
                aria-label={`Редактирайте отговорите за гост ${index + 1}: ${guest.name}`}
                onClick={() => onEditGuest(guest.id)}
              >
                Редактирайте отговорите
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

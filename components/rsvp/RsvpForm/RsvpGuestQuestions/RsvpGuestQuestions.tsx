import styles from '../RsvpForm.module.css';
import {
  type Answers,
  type FieldIssue,
  NOTES_LIMIT,
  OTHER_LIMIT,
  dietOptions,
  yesNoOptions,
} from '../rsvpDraft';

type RsvpGuestQuestionsProps = {
  id: string;
  answers: Answers;
  issues: FieldIssue[];
  onChange: (answers: Answers) => void;
};

export function RsvpGuestQuestions({
  id,
  answers,
  issues,
  onChange,
}: RsvpGuestQuestionsProps) {
  function radioQuestion<T extends string>(
    field: string,
    question: string,
    options: readonly { value: T; label: string }[],
    selected: T | undefined,
    select: (value: T) => void,
    hint?: string,
  ) {
    const fieldId = `${id}-${field}`;
    const error = issues.find((issue) => issue.field === field)?.message;
    const description =
      [hint && `${fieldId}-hint`, error && `${fieldId}-error`]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
      <fieldset
        className={styles.question}
        aria-invalid={error ? true : undefined}
        aria-describedby={description}
      >
        <legend>
          {question}{' '}
          <span className={styles.cue} aria-hidden="true">
            Задължително
          </span>
        </legend>
        {hint && (
          <p className={styles.hint} id={`${fieldId}-hint`}>
            {hint}
          </p>
        )}
        <div className={styles.options}>
          {options.map(({ value, label }, index) => (
            <label className={styles.option} key={value}>
              <input
                type="radio"
                name={fieldId}
                id={index === 0 ? fieldId : `${fieldId}-${value}`}
                value={value}
                checked={selected === value}
                required
                aria-describedby={description}
                onChange={() => select(value)}
              />
              {label}
            </label>
          ))}
        </div>
        {error && (
          <p className={styles.error} id={`${fieldId}-error`}>
            {error}
          </p>
        )}
      </fieldset>
    );
  }

  const otherError = issues.find(({ field }) => field === 'other')?.message;

  return (
    <div className={styles.fields}>
      {radioQuestion(
        'attendance',
        'Ще присъствате ли?',
        yesNoOptions,
        answers.attendance,
        (attendance) =>
          onChange(
            attendance === 'no' ? { attendance } : { ...answers, attendance },
          ),
      )}
      {answers.attendance === 'yes' && (
        <>
          {radioQuestion(
            'accommodation',
            'Имате ли нужда от настаняване?',
            yesNoOptions,
            answers.accommodation,
            (accommodation) => onChange({ ...answers, accommodation }),
            'Този отговор не е резервация. Ако имате нужда от настаняване, ще се свържем с вас за подробностите.',
          )}
          {radioQuestion(
            'diet',
            'Какво ядете?',
            dietOptions,
            answers.diet,
            (diet) =>
              onChange({
                ...answers,
                diet,
                other: diet === 'other' ? answers.other : undefined,
              }),
          )}
          {answers.diet === 'other' && (
            <div className={styles.field}>
              <label htmlFor={`${id}-other`}>
                Какъв е хранителният ви режим?{' '}
                <span className={styles.cue} aria-hidden="true">
                  Задължително
                </span>
              </label>
              <input
                className={styles.textControl}
                id={`${id}-other`}
                type="text"
                required
                maxLength={OTHER_LIMIT}
                value={answers.other ?? ''}
                aria-invalid={otherError ? true : undefined}
                aria-describedby={otherError ? `${id}-other-error` : undefined}
                onChange={(event) =>
                  onChange({
                    ...answers,
                    other: event.target.value.slice(0, OTHER_LIMIT),
                  })
                }
              />
              {otherError && (
                <p className={styles.error} id={`${id}-other-error`}>
                  {otherError}
                </p>
              )}
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor={`${id}-notes`}>
              Алергии или непоносимости{' '}
              <span className={styles.cue}>По желание</span>
            </label>
            <textarea
              className={styles.textControl}
              id={`${id}-notes`}
              rows={3}
              maxLength={NOTES_LIMIT}
              value={answers.notes ?? ''}
              onChange={(event) =>
                onChange({
                  ...answers,
                  notes: event.target.value.slice(0, NOTES_LIMIT),
                })
              }
            />
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import { useEffect, useId, useRef, useState } from 'react';
import styles from './RsvpDemo.module.css';

const invitees = [
  { id: 'mila', name: 'Мила Петрова' },
  { id: 'nikola', name: 'Никола Петров' },
] as const;

const options = [
  { value: 'attending', label: 'Ще присъства' },
  { value: 'declining', label: 'Няма да присъства' },
] as const;

type InviteeId = (typeof invitees)[number]['id'];
type Choice = (typeof options)[number]['value'];
type FocusTarget = InviteeId | 'heading';

export function RsvpDemo() {
  const id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRadios = useRef<
    Partial<Record<InviteeId, HTMLInputElement | null>>
  >({});
  const [choices, setChoices] = useState<Partial<Record<InviteeId, Choice>>>(
    {},
  );
  const [showErrors, setShowErrors] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{
    target: FocusTarget;
  } | null>(null);

  useEffect(() => {
    if (!focusRequest) return;

    const target =
      focusRequest.target === 'heading'
        ? headingRef.current
        : firstRadios.current[focusRequest.target];

    target?.focus();
  }, [focusRequest]);

  function viewSummary() {
    const unanswered = invitees.find((invitee) => !choices[invitee.id]);

    if (unanswered) {
      setShowErrors(true);
      setFocusRequest({ target: unanswered.id });
      return;
    }

    setShowErrors(false);
    setShowSummary(true);
    setFocusRequest({ target: 'heading' });
  }

  function reset() {
    setChoices({});
    setShowErrors(false);
    setShowSummary(false);
    setFocusRequest({ target: invitees[0].id });
  }

  return (
    <section
      className={`${styles.card} ${styles.demo}`}
      aria-labelledby={`${id}-heading`}
    >
      <h2
        key={showSummary ? 'summary' : 'choices'}
        className={styles.cardHeading}
        id={`${id}-heading`}
        ref={headingRef}
        tabIndex={-1}
      >
        {showSummary ? 'Примерен резултат' : 'Присъствие на гостите'}
      </h2>

      {showSummary ? (
        <>
          <p className={styles.note}>
            Това е само демонстрация. Нищо не е изпратено или запазено.
          </p>
          <dl className={styles.summary}>
            {invitees.map((invitee) => {
              const choice = choices[invitee.id];

              return (
                <div className={styles.summaryRow} key={invitee.id}>
                  <dt>{invitee.name}</dt>
                  <dd data-choice={choice}>
                    {options.find((option) => option.value === choice)?.label}
                  </dd>
                </div>
              );
            })}
          </dl>
        </>
      ) : (
        <>
          <p className={styles.note}>Изберете по един отговор за всеки гост.</p>
          <div className={styles.guests}>
            {invitees.map((invitee) => {
              const invalid = showErrors && !choices[invitee.id];
              const name = `${id}-${invitee.id}`;
              const errorId = `${name}-error`;

              return (
                <fieldset
                  className={styles.guest}
                  key={invitee.id}
                  role="radiogroup"
                  aria-invalid={invalid || undefined}
                >
                  <legend>{invitee.name}</legend>
                  <div className={styles.options}>
                    {options.map((option, index) => (
                      <label className={styles.option} key={option.value}>
                        <input
                          ref={
                            index === 0
                              ? (radio) => {
                                  firstRadios.current[invitee.id] = radio;
                                }
                              : undefined
                          }
                          type="radio"
                          name={name}
                          value={option.value}
                          checked={choices[invitee.id] === option.value}
                          autoComplete="off"
                          aria-describedby={invalid ? errorId : undefined}
                          onChange={() =>
                            setChoices((previous) => ({
                              ...previous,
                              [invitee.id]: option.value,
                            }))
                          }
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                  {invalid && (
                    <p className={styles.error} id={errorId}>
                      Изберете отговор за този гост.
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>
        </>
      )}

      <div className={styles.actions}>
        {showSummary ? (
          <button
            className={`button-primary ${styles.primaryAction}`}
            type="button"
            onClick={() => {
              setShowSummary(false);
              setFocusRequest({ target: 'heading' });
            }}
          >
            Редактирайте отговорите
          </button>
        ) : (
          <button
            className={`button-primary ${styles.primaryAction}`}
            type="button"
            onClick={viewSummary}
          >
            Вижте примерния резултат
          </button>
        )}
        <button className={styles.resetAction} type="button" onClick={reset}>
          Започнете отначало
        </button>
      </div>
    </section>
  );
}

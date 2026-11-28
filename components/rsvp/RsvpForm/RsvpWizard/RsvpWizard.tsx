import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import {
  type Answers,
  type AnswersByGuest,
  type FieldIssue,
  type Guest,
  MAX_GUESTS,
  NAME_LIMIT,
  answerIssues,
  confirmRoster,
  emptyRoster,
  incompleteGuestIds,
  listedGuests,
  rosterIssues,
  submissionSnapshot,
  trimAnswers,
} from '../rsvpDraft';
import styles from '../RsvpForm.module.css';
import { useRsvpSubmission } from './useRsvpSubmission';
import { RsvpConfirmation } from '@/components/rsvp/RsvpForm/RsvpConfirmation';
import { RsvpGuestQuestions } from '@/components/rsvp/RsvpForm/RsvpGuestQuestions';
import { RsvpReview } from '@/components/rsvp/RsvpForm/RsvpReview';
import { RsvpRoster } from '@/components/rsvp/RsvpForm/RsvpRoster';

type Stage =
  | { kind: 'roster'; fromReview: boolean }
  | { kind: 'questions'; guestId: number; repairIds?: number[] }
  | { kind: 'edit'; guestId: number; answers: Answers }
  | { kind: 'review' }
  | { kind: 'complete' };

export function RsvpWizard() {
  const id = useId();
  const nextGuestId = useRef(1);
  const [roster, setRoster] = useState(emptyRoster);
  const [confirmedGuests, setConfirmedGuests] = useState<Guest[]>([]);
  const [answers, setAnswers] = useState<AnswersByGuest>({});
  const [stage, setStage] = useState<Stage>({
    kind: 'roster',
    fromReview: false,
  });
  const [showErrors, setShowErrors] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string }>();
  const [announcement, setAnnouncement] = useState('');
  const { isSubmitting, error, clearError, save } = useRsvpSubmission();

  const guests = listedGuests(roster);
  const guestIndex =
    'guestId' in stage
      ? guests.findIndex(({ id }) => id === stage.guestId)
      : -1;
  const guest = guests[guestIndex];
  const currentAnswers =
    stage.kind === 'edit'
      ? stage.answers
      : ((guest && answers[guest.id]) ?? {});
  const path =
    stage.kind === 'questions'
      ? (stage.repairIds ?? guests.map(({ id }) => id))
      : [];
  const pathIndex = guest ? path.indexOf(guest.id) : -1;

  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  function move(next: Stage) {
    setStage(next);
    setShowErrors(false);
    setAnnouncement('');
    clearError();
    setFocusRequest({ id: `${id}-heading` });
  }

  function block(issue: FieldIssue, prefix = id) {
    const target = `${prefix}-${issue.field}`;
    setShowErrors(true);
    setAnnouncement(document.activeElement?.id === target ? issue.message : '');
    setFocusRequest({ id: target });
  }

  function addGuest() {
    if (guests.length >= MAX_GUESTS) return;
    const newGuest = { id: nextGuestId.current++, name: '' };
    setRoster({ ...roster, additional: [...roster.additional, newGuest] });
    setFocusRequest({ id: `${id}-name-${newGuest.id}` });
  }

  function removeGuest(guestId: number) {
    const index = roster.additional.findIndex(({ id }) => id === guestId);
    const additional = roster.additional.filter(({ id }) => id !== guestId);
    const neighbor = additional[index] ?? additional[index - 1];
    setRoster({ ...roster, additional });
    discardAnswers(guestId);
    setFocusRequest({
      id: `${id}-${neighbor ? `name-${neighbor.id}` : 'add'}`,
    });
  }

  function changeName(guestId: number, value: string) {
    const name = value.slice(0, NAME_LIMIT);
    if (guestId === roster.submitter.id) {
      setRoster({ ...roster, submitter: { id: guestId, name } });
    } else {
      const additional = roster.additional.map((item) =>
        item.id === guestId ? { ...item, name } : item,
      );
      setRoster({ ...roster, additional });
    }
    setAnnouncement('');
  }

  function discardAnswers(guestId: number) {
    setAnswers((previous) => {
      const next = { ...previous };
      delete next[guestId];
      return next;
    });
  }

  function includeSubmitter(include: boolean) {
    if (include && roster.additional.length >= MAX_GUESTS) return;
    if (!include) discardAnswers(roster.submitter.id);
    setRoster({ ...roster, includeSubmitter: include });
  }

  function changeAnswers(next: Answers) {
    if (stage.kind === 'edit') {
      setStage({ ...stage, answers: next });
    } else if (stage.kind === 'questions') {
      setAnswers({ ...answers, [stage.guestId]: next });
    }
    setAnnouncement('');
  }

  function reviewWhenComplete(list: Guest[], responses: AnswersByGuest) {
    const missing = incompleteGuestIds(list, responses);
    move(
      missing.length
        ? { kind: 'questions', guestId: missing[0], repairIds: missing }
        : { kind: 'review' },
    );
  }

  function goBack() {
    if (stage.kind === 'edit') {
      move({ kind: 'review' });
    } else if (stage.kind === 'questions') {
      const previousGuest = path[pathIndex - 1];
      move(
        previousGuest === undefined
          ? { kind: 'roster', fromReview: Boolean(stage.repairIds) }
          : { ...stage, guestId: previousGuest },
      );
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (stage.kind === 'roster') {
      const [issue] = rosterIssues(roster);
      if (issue) return block(issue);

      const confirmed = confirmRoster(roster, confirmedGuests, answers);
      setRoster(confirmed.roster);
      setConfirmedGuests(confirmed.guests);
      setAnswers(confirmed.answers);
      if (stage.fromReview)
        reviewWhenComplete(confirmed.guests, confirmed.answers);
      else move({ kind: 'questions', guestId: confirmed.guests[0].id });
    } else if (stage.kind === 'questions' || stage.kind === 'edit') {
      const [issue] = answerIssues(currentAnswers);
      if (issue) return block(issue, `${id}-guest-${stage.guestId}`);

      const nextAnswers = {
        ...answers,
        [stage.guestId]: trimAnswers(currentAnswers),
      };
      setAnswers(nextAnswers);
      const nextGuest = path[pathIndex + 1];
      if (stage.kind === 'questions' && nextGuest !== undefined) {
        move({ ...stage, guestId: nextGuest });
      } else {
        reviewWhenComplete(guests, nextAnswers);
      }
    } else if (stage.kind === 'review') {
      const [issue] = rosterIssues(roster);
      if (issue) {
        move({ kind: 'roster', fromReview: true });
        return block(issue);
      }
      const snapshot = submissionSnapshot(roster, answers);
      if (!snapshot) return reviewWhenComplete(guests, answers);
      if (await save(snapshot)) {
        setRoster(emptyRoster);
        setConfirmedGuests([]);
        setAnswers({});
        move({ kind: 'complete' });
      }
    }
  }

  if (stage.kind === 'complete') return <RsvpConfirmation id={id} />;

  const rosterStep = stage.kind === 'roster';
  const reviewStep = stage.kind === 'review';
  const editingGuest = stage.kind === 'edit';
  let submitLabel = 'Напред';
  if (reviewStep)
    submitLabel = error ? 'Опитайте отново' : 'Изпратете отговора';
  else if (editingGuest) submitLabel = 'Запазете промените';
  else if (rosterStep && stage.fromReview) submitLabel = 'Потвърдете имената';
  else if (guest && pathIndex + 1 === path.length) submitLabel = 'Към прегледа';
  const progress = rosterStep
    ? '01 / 03 · Имена'
    : reviewStep
      ? '03 / 03 · Преглед'
      : '02 / 03 · Отговори';
  const issues = !showErrors
    ? []
    : rosterStep
      ? rosterIssues(roster)
      : answerIssues(currentAnswers);

  return (
    <form
      className={styles.panel}
      aria-labelledby={`${id}-heading`}
      autoComplete="off"
      noValidate
      onSubmit={submit}
    >
      <div className={styles.header}>
        <p className={`eyebrow ${styles.progress}`} id={`${id}-progress`}>
          {progress}
        </p>
        {guest && (
          <p className={styles.position} id={`${id}-position`}>
            Гост {guestIndex + 1} от {guests.length}
          </p>
        )}
      </div>
      <h2
        id={`${id}-heading`}
        aria-describedby={
          guest ? `${id}-progress ${id}-position` : `${id}-progress`
        }
        tabIndex={-1}
      >
        {rosterStep
          ? 'Кой е в списъка?'
          : reviewStep
            ? 'Преглед на отговора'
            : guest.name}
      </h2>
      <p className={styles.srOnly} role="status">
        {isSubmitting ? 'Отговорът се изпраща.' : announcement}
      </p>

      {stage.kind === 'roster' ? (
        <RsvpRoster
          id={id}
          roster={roster}
          issues={issues}
          onName={changeName}
          onInclude={includeSubmitter}
          onAdd={addGuest}
          onRemove={removeGuest}
        />
      ) : stage.kind === 'review' ? (
        <RsvpReview
          submitter={roster.submitter.name}
          guests={guests}
          answers={answers}
          isSubmitting={isSubmitting}
          onEditNames={() => move({ kind: 'roster', fromReview: true })}
          onEditGuest={(guestId) =>
            move({ kind: 'edit', guestId, answers: answers[guestId] ?? {} })
          }
        />
      ) : (
        <RsvpGuestQuestions
          key={guest.id}
          id={`${id}-guest-${guest.id}`}
          answers={currentAnswers}
          issues={issues}
          onChange={changeAnswers}
        />
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        {guest && (
          <button className={styles.secondary} type="button" onClick={goBack}>
            {editingGuest ? 'Откажете промените' : 'Назад'}
          </button>
        )}
        <button
          className="button-primary"
          type="submit"
          aria-disabled={isSubmitting || undefined}
        >
          {isSubmitting ? 'Изпращане…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

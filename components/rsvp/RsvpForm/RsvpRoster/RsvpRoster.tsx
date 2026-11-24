import styles from '../RsvpForm.module.css';
import {
  type FieldIssue,
  MAX_GUESTS,
  NAME_LIMIT,
  type Roster,
} from '../rsvpDraft';

type RsvpRosterProps = {
  id: string;
  roster: Roster;
  issues: FieldIssue[];
  onName: (guestId: number, value: string) => void;
  onInclude: (include: boolean) => void;
  onAdd: () => void;
  onRemove: (guestId: number) => void;
};

export function RsvpRoster({
  id,
  roster,
  issues,
  onName,
  onInclude,
  onAdd,
  onRemove,
}: RsvpRosterProps) {
  const { submitter, includeSubmitter, additional } = roster;
  const count = additional.length + Number(includeSubmitter);
  const atCapacity = count >= MAX_GUESTS;
  const includeBlocked = !includeSubmitter && atCapacity;
  const limitId = `${id}-limit`;
  const addId = `${id}-add`;
  const addError = issues.find(({ field }) => field === 'add')?.message;

  function nameField(guest: typeof submitter, guestNumber?: number) {
    const field = `name-${guest.id}`;
    const fieldId = `${id}-${field}`;
    const error = issues.find((issue) => issue.field === field)?.message;

    return (
      <div className={styles.field}>
        <label htmlFor={fieldId}>
          {guestNumber === undefined
            ? 'Вашето пълно име'
            : `Пълно име на гост ${guestNumber}`}{' '}
          <span className={styles.cue} aria-hidden="true">
            Задължително
          </span>
        </label>
        <input
          className={styles.textControl}
          id={fieldId}
          type="text"
          value={guest.name}
          required
          maxLength={NAME_LIMIT}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          onChange={(event) => onName(guest.id, event.target.value)}
        />
        {error && (
          <p className={styles.error} id={`${fieldId}-error`}>
            {error}
          </p>
        )}
        {guestNumber !== undefined && (
          <button
            className={styles.secondary}
            type="button"
            aria-label={`Премахнете гост ${guestNumber}`}
            onClick={() => onRemove(guest.id)}
          >
            Премахнете
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.fields}>
      {nameField(submitter)}
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={includeSubmitter}
          disabled={includeBlocked}
          aria-describedby={includeBlocked ? limitId : undefined}
          onChange={(event) => onInclude(event.target.checked)}
        />
        Включете ме в списъка с гости
      </label>

      {additional.map((guest, index) => {
        const number = index + 1 + Number(includeSubmitter);
        return (
          <div className={styles.rosterRow} key={guest.id}>
            {nameField(guest, number)}
          </div>
        );
      })}

      <div className={styles.rosterControls}>
        <p className={styles.count} role="status">
          {count} от {MAX_GUESTS} гости
        </p>
        {atCapacity && (
          <p className={styles.hint} id={limitId}>
            {includeBlocked
              ? 'За да включите себе си или да добавите друг гост, първо премахнете един от изброените гости.'
              : 'За да добавите друг гост, премахнете гост или изключете себе си от списъка.'}
          </p>
        )}
        <button
          className={styles.secondary}
          id={addId}
          type="button"
          disabled={atCapacity}
          aria-describedby={
            addError ? `${addId}-error` : atCapacity ? limitId : undefined
          }
          onClick={onAdd}
        >
          Добавете още един гост
        </button>
        {addError && (
          <p className={styles.error} id={`${addId}-error`}>
            {addError}
          </p>
        )}
      </div>
    </div>
  );
}

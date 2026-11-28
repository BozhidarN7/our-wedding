import styles from './RsvpAdminInbox.module.css';

import { dietOptions, yesNoOptions } from '@/components/rsvp/rsvpSubmission';
import { RsvpAdminAuthButton } from '@/components/rsvp/RsvpAdminAuthButton';
import { RsvpAdminPrivateContent } from '@/components/rsvp/RsvpAdminPrivateContent';
import { requireRsvpAdmin } from '@/components/rsvp/server/rsvpAdminAuth';
import {
  InvalidRsvpCursorError,
  listRsvpSubmissions,
} from '@/components/rsvp/server/rsvpStorage';

type RsvpAdminInboxProps = {
  searchParams: Promise<{ cursor?: string | string[] }>;
};

const dateFormat = new Intl.DateTimeFormat('bg-BG', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Sofia',
});

export async function RsvpAdminInbox({ searchParams }: RsvpAdminInboxProps) {
  const { logoutUrl } = await requireRsvpAdmin();
  const { cursor } = await searchParams;
  let page: Awaited<ReturnType<typeof listRsvpSubmissions>> | undefined;
  let error: string | undefined;

  if (Array.isArray(cursor)) {
    error = 'Връзката към тази страница е невалидна.';
  } else {
    try {
      page = await listRsvpSubmissions(cursor);
    } catch (cause) {
      error =
        cause instanceof InvalidRsvpCursorError
          ? 'Връзката към тази страница е невалидна.'
          : 'Отговорите не могат да бъдат заредени в момента. Опитайте отново.';
    }
  }

  return (
    <RsvpAdminPrivateContent>
      <div className={styles.inbox}>
        <div className={styles.toolbar}>
          <p>
            Всеки запис е отделен отговор. Един гост може да присъства в повече
            от един запис.
          </p>
          <RsvpAdminAuthButton mode="logout" logoutUrl={logoutUrl} />
        </div>

        {error && <p role="alert">{error}</p>}
        {page && (
          <>
            <p>
              Новите отговори може да се появят с кратко закъснение. Часовете са
              за София.
            </p>
            {page.submissions.length === 0 ? (
              <p>
                {page.nextCursor
                  ? 'На тази страница няма налични отговори.'
                  : 'Няма налични отговори.'}
              </p>
            ) : (
              <ul className={styles.submissions}>
                {page.submissions.map((submission) => (
                  <li
                    className={styles.submission}
                    key={submission.submissionId}
                  >
                    <time dateTime={submission.createdAt}>
                      {dateFormat.format(new Date(submission.createdAt))}
                    </time>
                    <h2>Подадено от {submission.submitterName}</h2>
                    <ol className={styles.guests}>
                      {submission.guests.map((guest, index) => (
                        <li key={`${submission.submissionId}:${index + 1}`}>
                          <h3>{guest.name}</h3>
                          <dl className={styles.answers}>
                            <div>
                              <dt>Присъствие</dt>
                              <dd>
                                {
                                  yesNoOptions.find(
                                    ({ value }) => value === guest.attendance,
                                  )?.label
                                }
                              </dd>
                            </div>
                            {guest.attendance === 'yes' && (
                              <>
                                <div>
                                  <dt>Настаняване</dt>
                                  <dd>
                                    {
                                      yesNoOptions.find(
                                        ({ value }) =>
                                          value === guest.accommodation,
                                      )?.label
                                    }
                                  </dd>
                                </div>
                                <div>
                                  <dt>Меню</dt>
                                  <dd>
                                    {
                                      dietOptions.find(
                                        ({ value }) => value === guest.diet,
                                      )?.label
                                    }
                                  </dd>
                                </div>
                                {guest.diet === 'other' && (
                                  <div>
                                    <dt>Описание</dt>
                                    <dd>{guest.other}</dd>
                                  </div>
                                )}
                              </>
                            )}
                          </dl>
                        </li>
                      ))}
                    </ol>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {(cursor !== undefined || page?.nextCursor) && (
          <nav className={styles.pagination} aria-label="Страници с отговори">
            {/* Native links force a new document instead of retaining RSVP data in the router. */}
            {cursor !== undefined && (
              <a href="/admin/rsvps">Най-нови отговори</a>
            )}
            {page?.nextCursor && (
              <a
                href={`/admin/rsvps?${new URLSearchParams({ cursor: page.nextCursor })}`}
              >
                По-стари отговори
              </a>
            )}
          </nav>
        )}
      </div>
    </RsvpAdminPrivateContent>
  );
}

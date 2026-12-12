import { Button } from '@ui-sdk/react/button';
import { useLayoutEffect, useRef, useState } from 'react';
import { opening } from '../opening';
import styles from './OurStoryOpening.module.css';

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 12"
      fill="none"
      width="20"
      height="12"
    >
      <path
        d={back ? 'M19 6H2m0 0 4-4M2 6l4 4' : 'M1 6h17m0 0-4-4m4 4-4 4'}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OurStoryOpening() {
  const [position, setPosition] = useState(0);
  const page = opening[position];
  const lastPage = opening.length - 1;
  const heading = useRef<HTMLHeadingElement>(null);
  const previousPage = useRef(page.id);

  useLayoutEffect(() => {
    if (previousPage.current !== page.id) heading.current?.focus();
    previousPage.current = page.id;
  }, [page.id]);

  function turn(step: -1 | 1) {
    setPosition((current) => Math.min(lastPage, Math.max(0, current + step)));
  }

  return (
    <main className={styles.shell}>
      <header className={styles.masthead}>
        <p>Божидар и Сиси</p>
        <p>Локален макет</p>
      </header>

      <div className={styles.desk}>
        {page.kind === 'cover' ? (
          <>
            <article className={styles.cover} aria-labelledby="album-title">
              <div className={styles.coverImprint}>
                <span className={styles.monogram} aria-hidden="true">
                  Б·С
                </span>
                <h1
                  className={styles.coverTitle}
                  id="album-title"
                  ref={heading}
                  tabIndex={-1}
                >
                  Нашата <em>история</em>
                </h1>
                <span className={styles.coverRule} aria-hidden="true" />
                <p className={styles.coverNames}>Божидар и Сиси</p>
              </div>
            </article>
            <div className={styles.entry}>
              <p>Един албум с наши спомени.</p>
              <Button
                className={`button-primary ${styles.control}`}
                onClick={() => turn(1)}
              >
                Отвори албума <Arrow />
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className={styles.srOnly}>Нашата история</h1>
            <article
              className={styles.book}
              data-page={page.id}
              aria-labelledby="page-title"
            >
              <div className={styles.leaves}>
                {page.kind === 'letter' ? (
                  <div className={`${styles.leaf} ${styles.letter}`}>
                    <h2
                      className={styles.letterDate}
                      id="page-title"
                      aria-describedby="page-position"
                      ref={heading}
                      tabIndex={-1}
                    >
                      <time dateTime={page.dateTime}>{page.date}</time>
                    </h2>
                    <p>{page.copy}</p>
                  </div>
                ) : (
                  <div
                    className={`${styles.leaf} ${page.kind === 'note' ? styles.noteLeaf : styles.birthdayLeaf}`}
                  >
                    <header className={styles.leafHeading}>
                      <h2
                        id="page-title"
                        aria-describedby="page-position"
                        ref={heading}
                        tabIndex={-1}
                      >
                        {page.title}
                      </h2>
                      <time dateTime={page.dateTime}>{page.date}</time>
                    </header>
                    {page.kind === 'note' ? (
                      <figure className={styles.noteMount}>
                        <blockquote className={styles.note}>
                          <p>{page.greeting}</p>
                          <p>{page.signature}</p>
                        </blockquote>
                        <figcaption>
                          Набран препис · оригиналът не е показан
                        </figcaption>
                      </figure>
                    ) : (
                      <div className={styles.prints}>
                        {page.prints.map((print) => (
                          <figure
                            className={styles.print}
                            data-tone={print.tone}
                            key={print.id}
                          >
                            <div className={styles.exposure}>
                              <span>Място за архивна снимка</span>
                            </div>
                            <figcaption>{print.title}</figcaption>
                          </figure>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>

            <nav className={styles.rail} aria-label="Разлистване на албума">
              <Button className={styles.control} onClick={() => turn(-1)}>
                <Arrow back /> Назад
              </Button>
              <p className={styles.count}>
                <span aria-hidden="true">
                  0{position}
                  <span className={styles.slash}>/</span>0{lastPage}
                </span>
                <span className={styles.srOnly} id="page-position">
                  Страница {position} от {lastPage}
                </span>
              </p>
              <Button
                className={styles.control}
                disabled={position === lastPage}
                onClick={() => turn(1)}
              >
                Напред <Arrow />
              </Button>
            </nav>
          </>
        )}
      </div>
    </main>
  );
}

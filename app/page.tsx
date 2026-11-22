import styles from './page.module.css';

export default function Home() {
  return (
    <>
      <header className={styles.header}>
        <div className={`site-shell ${styles.headerInner}`}>
          <p className={styles.wordmark}>
            <span aria-hidden="true" className={styles.mark}>
              &amp;
            </span>
            Our Wedding
          </p>
          <nav aria-label="Main">
            <a className={styles.navLink} href="#celebration">
              The celebration
            </a>
          </nav>
        </div>
      </header>

      <main className="site-shell">
        <div className={styles.hero}>
          <div className={styles.intro}>
            <p className={`eyebrow ${styles.kicker}`}>A wedding invitation</p>
            <h1 className={styles.title}>
              Together, <em>with love.</em>
            </h1>
            <p className={styles.lead}>
              We&apos;re getting married, and we&apos;d love to celebrate with
              you.
            </p>
            <a className="button-primary" href="#celebration">
              Wedding details
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 3v10m-4-4 4 4 4-4" />
              </svg>
            </a>
          </div>

          <div className={styles.art} aria-hidden="true">
            <svg viewBox="0 0 400 360" fill="none">
              <path
                className={styles.artFrame}
                d="M70 332V151a130 130 0 0 1 260 0v181H70Z"
              />
              <circle className={styles.artSun} cx="231" cy="118" r="47" />
              <g className={styles.artLeaves}>
                <path d="M174 278c-36-3-59-21-70-44 32 2 60 18 70 44Z" />
                <path d="M161 246c-32-9-50-29-55-53 28 8 48 27 55 53Z" />
                <path d="M150 211c-29-15-42-39-41-61 25 15 38 37 41 61Z" />
                <path d="M145 176c-22-18-28-43-23-66 21 19 27 40 23 66Z" />
                <path d="M149 162c-8-30 0-57 22-74 7 30-3 56-22 74Z" />
                <path d="M149 202c6-29 23-48 48-55-5 27-24 47-48 55Z" />
                <path d="M158 235c9-28 26-44 50-48-8 25-26 42-50 48Z" />
                <path d="M199 288c28-19 55-20 80-11-19 18-50 21-80 11Z" />
                <path d="M224 260c25-25 53-33 76-28-15 24-47 33-76 28Z" />
                <path d="M248 227c18-26 40-37 61-38-11 24-35 39-61 38Z" />
                <path d="M261 203c2-33 18-55 43-65-4 28-18 53-43 65Z" />
                <path d="M248 225c-16-25-15-48-3-68 14 23 16 45 3 68Z" />
                <path d="M225 260c-12-26-9-46 5-65 12 24 10 46-5 65Z" />
              </g>
              <path
                className={styles.artVeins}
                strokeWidth="1"
                strokeLinecap="round"
                d="M200 316c-26-34-50-86-55-135-2-25 6-52 19-75m-20 69c-7-15-14-26-17-45m22 81c-15-13-23-30-32-44m44 79c-17-12-33-24-44-41m57 73c-15-11-33-21-54-32m29-44c11-16 22-29 36-42m-27 75c13-14 25-27 39-38m-22 119c37-37 68-74 89-117 10-21 21-36 32-49m-48 75c4-19 3-33-1-55m1 57c17-6 34-18 50-31m-73 64c5-17 8-34 6-53m-7 53c25-6 47-12 64-22m-89 50c21-3 45-4 67-8"
              />
            </svg>
          </div>
        </div>

        <section
          aria-labelledby="celebration-title"
          className={styles.details}
          id="celebration"
          tabIndex={-1}
        >
          <div>
            <p className="eyebrow">Wedding details</p>
            <h2 id="celebration-title">The celebration</h2>
          </div>
          <p className={styles.detailsCopy}>
            We&apos;ll share the date, venue, and everything you need to plan
            your visit here once the details are ready.
          </p>
        </section>
      </main>
    </>
  );
}

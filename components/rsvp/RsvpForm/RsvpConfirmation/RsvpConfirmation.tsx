import Link from 'next/link';
import styles from '../RsvpForm.module.css';

type RsvpConfirmationProps = { id: string };

export function RsvpConfirmation({ id }: RsvpConfirmationProps) {
  return (
    <section className={styles.panel} aria-labelledby={`${id}-heading`}>
      <h2
        id={`${id}-heading`}
        aria-describedby={`${id}-confirmation`}
        tabIndex={-1}
      >
        Отговорът ви е запазен
      </h2>
      <p id={`${id}-confirmation`}>
        Благодарим, че отговорихте на поканата ни!
      </p>
      <Link
        className={`button-primary ${styles.returnAction}`}
        href="/"
        prefetch={false}
      >
        Към поканата
      </Link>
    </section>
  );
}

import styles from './AlbumKeepsake.module.css';

export const albumEntryClass = styles.entry;

export function AlbumKeepsake() {
  return (
    <>
      <span className={styles.book} data-album-miniature="" aria-hidden="true">
        Б · С
        <span className={styles.cover}>
          <span className={styles.print}>Б · С</span>
        </span>
      </span>
      <span className={styles.copy}>
        Нашата <em>история</em>
        <span>Разлистете албума</span>
      </span>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </>
  );
}

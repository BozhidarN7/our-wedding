import styles from './StoryBackCover.module.css';
import { WeddingCountdown } from '@/components/invitation/WeddingCountdown';

export function StoryBackCover() {
  return (
    <div className={styles.cover}>
      <div className={styles.imprint}>
        <p>Затваряме албума, а най-хубавото тепърва ще пишем заедно.</p>
        <WeddingCountdown className={styles.countdown} />
      </div>
    </div>
  );
}

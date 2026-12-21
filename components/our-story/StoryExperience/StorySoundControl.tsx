import { Button } from '@ui-sdk/react/button';
import styles from './StoryExperience.module.css';
import readerStyles from '@/components/our-story/StoryAlbumReader/StoryAlbumReader.module.css';

type StorySoundControlProps = { enabled: boolean; onToggle: () => void };

export function StorySoundControl({
  enabled,
  onToggle,
}: StorySoundControlProps) {
  return (
    <Button
      className={`${readerStyles.control} ${styles.music}`}
      aria-label="Музика"
      aria-pressed={enabled}
      onClick={onToggle}
    >
      Музика: {enabled ? 'вкл.' : 'изкл.'}
    </Button>
  );
}

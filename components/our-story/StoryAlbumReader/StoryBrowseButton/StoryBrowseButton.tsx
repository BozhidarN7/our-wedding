import { Button } from '@ui-sdk/react/button';
import type { Ref } from 'react';
import { AlbumArrow } from '@/components/our-story/StoryAlbumReader/albumControls';
import { getReaderCoverBounds } from '@/components/our-story/StoryReaderEntrance';

type StoryBrowseButtonProps = {
  className: string;
  buttonRef: Ref<HTMLButtonElement>;
  disabled?: boolean;
  onOpen: (bounds?: DOMRectReadOnly) => void;
};

export function StoryBrowseButton({
  className,
  buttonRef,
  disabled,
  onOpen,
}: StoryBrowseButtonProps) {
  return (
    <Button
      className={className}
      ref={buttonRef}
      disabled={disabled}
      onClick={(event) => onOpen(getReaderCoverBounds(event.currentTarget))}
    >
      Отвори албума <AlbumArrow />
    </Button>
  );
}

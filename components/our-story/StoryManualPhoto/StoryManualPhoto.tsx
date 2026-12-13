'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog';
import type { ReactNode } from 'react';
import styles from './StoryManualPhoto.module.css';
import type { StoryImageSource } from '@/components/our-story/content';

type StoryManualPhotoProps = {
  source?: StoryImageSource;
  description: string;
  placeholder: string;
  exposureClassName: string;
  children: ReactNode;
};

export function StoryManualPhoto({
  source,
  description,
  placeholder,
  exposureClassName,
  children,
}: StoryManualPhotoProps) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={`Разгледай снимката: ${description}`}
        className={`${exposureClassName} ${styles.trigger}`}
      >
        {children}
      </DialogTrigger>
      <DialogContent className={styles.detail} data-story-photo-detail="">
        <DialogTitle className={styles.title}>{description}</DialogTitle>
        <div className={styles.photo}>
          {source && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              {...source}
              alt=""
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          )}
          <span>{placeholder}</span>
        </div>
        <DialogClose className={styles.close}>Затвори снимката</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

type ImageAsset = {
  readonly kind: 'photo' | 'artifact';
  readonly description: string;
  readonly transcript?: string;
  readonly printLabel?: string;
} & (
  | { readonly approval: 'approved'; readonly matchGroup?: string }
  | { readonly approval: 'rejected' }
  | {
      readonly approval: 'pending' | 'placeholder';
      readonly placeholderLabel: string;
    }
);

export type StoryImageSource = {
  src: string;
  filmSrc?: string;
  width: number;
  height: number;
};
export type StoryImageResolver = (
  assetId: string,
) => StoryImageSource | undefined;

export type StoryAsset = { readonly id: string } & (
  | ImageAsset
  | {
      readonly kind: 'audio';
      readonly approval: 'approved' | 'pending' | 'placeholder' | 'rejected';
    }
);

export type StoryPrint = {
  readonly assetId: string;
  readonly wideOnly?: true;
  readonly omitOnShortScreen?: true;
  readonly frame?: readonly [
    x: number,
    y: number,
    width: number,
    height: number,
  ];
} & (
  | {
      readonly role: 'artifact';
      readonly inspect?: never;
      readonly motion?: never;
      readonly reframe?: never;
    }
  | {
      readonly role: 'hero' | 'supporting' | 'montage' | 'collective';
      // Mark where inspection resumes, not every beat in which a print is visible.
      readonly inspect?: true;
      readonly motion?: 'ken-burns' | 'parallax';
      readonly reframe?: {
        readonly fromMs: number;
        readonly toMs: number;
        readonly scale: number;
        readonly focus: readonly [x: number, y: number];
      };
    }
);

export type StoryComposition =
  | { readonly layout: 'text' | 'date-card'; readonly prints?: never }
  | {
      readonly layout:
        | 'artifact'
        | 'single'
        | 'pair'
        | 'montage'
        | 'scrapbook'
        | 'sequence'
        | 'hero-with-support'
        | 'time-passage'
        | 'before-after';
      readonly prints: readonly StoryPrint[];
    };

export type StoryAudioCue = {
  readonly id: string;
  readonly assetId: string;
  readonly offsetMs: number;
} & (
  | { readonly action: 'start'; readonly trackOffsetMs?: number }
  | { readonly action: 'fade-out'; readonly durationMs: number }
);

export type StoryBeat = {
  readonly id: string;
  // The reveal occupies the start of this duration; the rest is the hold.
  readonly durationMs: number;
  readonly revealMs?: number;
  // Omission reveals only new elements. A dissolve retains the preceding shot.
  readonly transition?: 'cut' | 'dissolve' | 'match-cut';
  // Omission inherits page copy. Null explicitly hides it for this beat.
  readonly caption?: string | null;
  readonly captionSide?: 'left' | 'right';
  readonly captionWindow?: {
    readonly fromMs: number;
    readonly toMs: number;
    readonly fadeInMs?: number;
    readonly fadeOutMs?: number;
  };
  readonly date?: string | null;
  readonly dateTime?: string;
  readonly emphasizeDate?: true;
  readonly leftPrints?: number;
  readonly composition: StoryComposition;
  readonly reducedMotion: 'still' | 'cut' | 'fade';
  // Hold this montage still until the next anchor when motion is reduced.
  readonly reducedMotionAnchor?: true;
  readonly audioCues?: readonly StoryAudioCue[];
};

type StoryTurn = {
  readonly id: string;
  readonly durationMs: number;
  readonly reducedMotion: 'hold-and-cut' | 'fade';
};

export type StoryPage = {
  readonly id: string;
  readonly title?: string;
  readonly desktopSpread?: 'note-detail' | 'photo-pair' | 'chapter';
  // Authored display copy; an event can be dated to a month without a capture date.
  readonly date?: string;
  readonly dateTime?: string;
  readonly emphasizeDate?: true;
  readonly caption?: string;
  readonly beats: readonly StoryBeat[];
  readonly manualBeats?: readonly StoryBeat[];
  readonly turn?: StoryTurn;
};

export type StoryChapter = {
  readonly id: string;
  readonly title: string;
  readonly pages: readonly StoryPage[];
};

export type StoryAlbum = {
  readonly id: string;
  readonly title: string;
  readonly cover?: {
    readonly titleAccent: string;
    readonly names: string;
    readonly monogram: string;
    readonly introduction: string;
  };
  readonly assets: readonly StoryAsset[];
  readonly opening?: StoryTurn;
  readonly endpaperTurn?: StoryTurn;
  readonly chapters: readonly StoryChapter[];
};

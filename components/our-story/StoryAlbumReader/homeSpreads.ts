import type { MemorySpread } from './memorySpreads';
import { homeChapter } from '@/components/our-story/homeChapter';

const [page] = homeChapter.pages;
const [opening, rooms, kitchen, bedroom] = page.beats;
const [pinkRoom, blueRoom, oldKitchen] = rooms.composition.prints;

export const home: readonly MemorySpread[] = [
  {
    id: 'home',
    chapter: 'V',
    date: { label: opening.date, dateTime: opening.dateTime },
    caption: page.caption,
    left: [],
    right: [[pinkRoom.assetId, 'ivory', [50, 49, 89, 86, -1.2]]],
  },
  {
    id: 'unfinished',
    heading: 'Преди ремонта',
    left: [
      [pinkRoom.assetId, 'white', [46, 37, 76, 32, -1.6], [47, 35, 85, 32, -1]],
      [blueRoom.assetId, 'ivory', [59, 75, 63, 34, 1.5], [56, 71, 72, 36, 1.5]],
    ],
    right: [[oldKitchen.assetId, 'ivory', [50, 49, 88, 85, 0.6]]],
  },
  {
    id: 'kitchen',
    heading: 'Кухнята',
    date: { label: 'Декември 2023', dateTime: kitchen.dateTime },
    left: [
      [
        oldKitchen.assetId,
        'white',
        [50, 55, 62, 54, -1],
        undefined,
        'Преди ремонта',
      ],
    ],
    right: [
      [
        kitchen.composition.prints[1].assetId,
        'ivory',
        [50, 47, 90, 75, 0.5],
        undefined,
        'След ремонта',
      ],
    ],
  },
  {
    id: 'bedroom',
    heading: 'Спалнята',
    left: [
      [
        pinkRoom.assetId,
        'white',
        [50, 48, 73, 54, -1],
        undefined,
        'Преди ремонта',
      ],
    ],
    right: [
      [
        bedroom.composition.prints[1].assetId,
        'ivory',
        [50, 45, 88, 78, 0.5],
        undefined,
        'След ремонта',
      ],
    ],
  },
];

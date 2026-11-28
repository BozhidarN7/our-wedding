type WeddingEvent = {
  id: 'church-ceremony' | 'ceremony';
  title: string;
  description: string;
  time: string;
  place: { name: string; address: string; mapUrl: string };
};

export const invitation = {
  names: ['Божидар', 'Сиси'],
  message: {
    title: 'Нашата история продължава с вас…',
    paragraphs: [
      'Всяка любов има своя история, а нашата ни доведе до един от най-красивите моменти в живота ни.',
      'С много любов, вълнение и усмивки ви каним да бъдете част от деня, в който ще си кажем най-важното „Да!“.',
      'Защото най-хубавите моменти са още по-специални, когато са споделени с любимите хора.',
    ],
    closing: 'Нека отпразнуваме любовта заедно!',
  },
  date: '15.05.2027',
  startsAt: '2027-05-15T17:00:00+03:00',
  timeZone: 'Europe/Sofia',
} as const;

const churchVenue = {
  name: 'Храм „Свето Възнесение Господне“',
  address: 'ул. „Славянска“ 14, Пловдив',
  mapUrl: 'https://maps.app.goo.gl/6VDKr4M1Vgnqja6Q8',
};

const weddingVenue = {
  name: 'Сватбен дом "Водолей"',
  address: 'бул. „Асеновградско шосе“, разклон за Крумово',
  mapUrl: 'https://maps.app.goo.gl/w2WZzU9d7jQYWzz1A',
};

export const weddingEvents: WeddingEvent[] = [
  {
    id: 'church-ceremony',
    title: 'Църковен брак',
    description: 'Нашето венчание.',
    time: '15:00',
    place: churchVenue,
  },
  {
    id: 'ceremony',
    title: 'Церемония',
    description: 'Моментът, в който ще си кажем „да“.',
    time: '17:00',
    place: weddingVenue,
  },
];

export const schedule: ReadonlyArray<{ time: string; title: string }> = [
  { time: '15:00', title: 'Венчавка' },
  { time: '16:00', title: 'Welcome drink' },
  { time: '17:00', title: 'Граждански брак' },
  { time: '17:30', title: 'Снимки с булката и младоженеца' },
  { time: '18:30', title: 'Вечеря и танци' },
];

export const guestNotes = [
  {
    id: 'dress-code',
    title: 'Дрескод',
    paragraphs: [
      'Няма задължителен дрескод. Изберете облекло в цвят, в който се чувствате красиви.',
      'Ако искате да сте в тон със сватбената ни палитра, можете да изберете един от тези два цвята:',
    ],
  },
  {
    id: 'parking',
    title: 'Паркиране',
    paragraphs: [
      'Църквата няма собствен паркинг. Можете да паркирате само на свободни места по околните улици.',
      `За гражданската церемония има обособен паркинг на място в ${weddingVenue.name}.`,
    ],
  },
] as const;

export const questions: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'В колко часа започват церемониите?',
    answer:
      'Часовете за двете церемонии са посочени в раздел „Сватбеният ден“.',
  },
  {
    question: 'Мога ли да отговоря от името на други гости?',
    answer:
      'Да. В един формуляр можете да отговорите за 1 до 10 гости, със или без да включите себе си.',
  },
  {
    question: 'Къде ще намеря адресите?',
    answer:
      'В раздел „Сватбеният ден“ ще намерите адрес и връзка към картата за всяко място.',
  },
  {
    question: 'Ще има ли настаняване за гостите?',
    answer:
      'С радост ще поемем разходите за настаняването ви. Сватбеният дом „Водолей“ също разполага с места за нощувка. Отбелязаната нужда от настаняване във формуляра не е резервация.',
  },
];

export const contact = {
  title: 'Контакт',
  description:
    'За алергии, корекции или други въпроси ни пишете лично по канала, по който сте получили поканата.',
} as const;

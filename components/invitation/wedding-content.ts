type WeddingEvent = {
  id: 'ceremony' | 'reception';
  title: string;
  description: string;
  time: string;
  place: string;
};

export const invitation = {
  names: ['Божидар', 'Сиси'],
  isSample: true,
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

export const weddingEvents: WeddingEvent[] = [
  {
    id: 'ceremony',
    title: 'Церемония',
    description: 'Моментът, в който ще си кажем „да“.',
    time: 'Предстои да бъде обявен',
    place: 'Предстои да бъде обявено',
  },
  {
    id: 'reception',
    title: 'Празненство',
    description: 'Вечеря, наздравици и танци с любимите ни хора.',
    time: 'Предстои да бъде обявен',
    place: 'Предстои да бъде обявено',
  },
];

export const schedule: ReadonlyArray<{ title: string; description: string }> = [
  { title: 'Посрещане на гостите', description: 'Време за първите прегръдки.' },
  { title: 'Сватбена церемония', description: 'Нашето „да“.' },
  { title: 'Вечеря и танци', description: 'Празнуваме заедно.' },
];

export const guestNotes = [
  {
    id: 'venues',
    title: 'Места и упътвания',
    description:
      'Местата за церемонията и празненството още не са потвърдени. Адреси и упътвания ще бъдат добавени тук.',
  },
  {
    id: 'dress-code',
    title: 'Дрескод',
    description:
      'Насоки за облеклото ще добавим, когато уточним подробностите.',
  },
  {
    id: 'parking',
    title: 'Паркиране',
    description:
      'Информация за паркирането ще има след потвърждение на местата.',
  },
] as const;

export const questions: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'Кога ще бъдат обявени часовете?',
    answer:
      'Ще добавим часовете за церемонията и празненството, след като бъдат потвърдени. Засега програмата е само примерна.',
  },
  {
    question: 'Мога ли да потвърдя присъствие сега?',
    answer:
      'Не. Можете да пробвате демото с измислени гости, но то не изпраща и не запазва отговори.',
  },
  {
    question: 'Къде ще намеря адресите?',
    answer:
      'Адресите и упътванията ще се появят в раздел „Места и упътвания“, когато местата бъдат потвърдени.',
  },
];

export const contact = {
  title: 'Контакт',
  description: 'Канал за връзка ще бъде добавен към окончателната покана.',
} as const;

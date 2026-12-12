export const opening = [
  {
    id: 'c01-cover',
    kind: 'cover',
  },
  {
    id: 'c01-p01-note',
    kind: 'note',
    date: '29 март 2019',
    dateTime: '2019-03-29',
    title: 'Здравей!',
    greeting: 'Здравей',
    signature: 'С.',
  },
  {
    id: 'c01-p02-walk',
    kind: 'letter',
    date: '16 април 2019',
    dateTime: '2019-04-16',
    copy: 'След училище се разходихме. Изпратих те до вкъщи.',
  },
  {
    id: 'c01-p03-kiss',
    kind: 'letter',
    date: '15 май 2019',
    dateTime: '2019-05-15',
    copy: 'Целунахме се за първи път. От този ден сме заедно.',
  },
  {
    id: 'c01-p04-birthday',
    kind: 'birthday',
    date: 'Юни 2019',
    dateTime: '2019-06',
    title: 'Рожденият ти ден',
    prints: [
      { id: 'a01-portrait', title: 'Портрет', tone: 'portrait' },
      { id: 'a01-cake', title: 'Снимка с тортата', tone: 'cake' },
    ],
  },
] as const;

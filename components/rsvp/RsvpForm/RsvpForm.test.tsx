import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Activity } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { RsvpForm } from '.';
import type { RsvpSubmission } from '@/components/rsvp/rsvpSubmission';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock
    .mockReset()
    .mockImplementation(async () => Response.json({ ok: true }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const name = 'Вашето пълно име';
const included = 'Включете ме в списъка с гости';
const add = 'Добавете още един гост';
const next = 'Напред';
const toReview = 'Към прегледа';
const review = 'Преглед на отговора';
const send = 'Изпратете отговора';
const saved = 'Отговорът ви е запазен';
const attendance = 'Ще присъствате ли?';
const accommodation = 'Имате ли нужда от настаняване?';
const diet = 'Какво ядете?';
const other = 'Какъв е хранителният ви режим?';
const otherHint = 'Не включвайте алергии или друга медицинска информация.';

function button(label: string | RegExp) {
  return screen.getByRole<HTMLButtonElement>('button', { name: label });
}

function click(label: string | RegExp) {
  fireEvent.click(button(label));
}

function textbox(label: string | RegExp) {
  return screen.getByRole<HTMLInputElement | HTMLTextAreaElement>('textbox', {
    name: label,
  });
}

function fill(label: string | RegExp, value: string) {
  fireEvent.change(textbox(label), { target: { value } });
}

function radio(group: string, label: string) {
  return within(
    screen.getByRole('group', { name: group }),
  ).getByRole<HTMLInputElement>('radio', { name: label });
}

function choose(group: string, label: string) {
  fireEvent.click(radio(group, label));
}

function expectFocus(heading: string, description?: string | RegExp) {
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: heading, description }),
  );
}

function declineThrough(count: number) {
  for (let i = 1; i <= count; i++) {
    expect(screen.getByText(`Гост ${i} от ${count}`)).toBeDefined();
    choose(attendance, 'Не');
    click(i === count ? toReview : next);
  }
}

function requestBody(index = 0): RsvpSubmission {
  return JSON.parse(String(fetchMock.mock.calls[index][1]?.body));
}

test('adds the form only after hydration and does not post from the roster', async () => {
  const container = document.createElement('div');
  container.innerHTML = renderToString(<RsvpForm />);
  document.body.append(container);
  expect(within(container).queryByRole('textbox')).toBeNull();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(container, <RsvpForm />);
    });
    expect(textbox(name).value).toBe('');
    const form = screen.getByRole('form');
    expect(form.hasAttribute('action')).toBe(false);
    expect(fireEvent.submit(form)).toBe(false);
    expect(document.activeElement).toBe(textbox(name));
    expect(fetchMock).not.toHaveBeenCalled();
  } finally {
    await act(async () => root?.unmount());
    container.remove();
  }
});

test('starts a fresh draft when a cached route is revisited or restored', async () => {
  const view = render(
    <Activity mode="visible">
      <RsvpForm />
    </Activity>,
  );
  fill(name, 'Демо за връщане');
  view.rerender(
    <Activity mode="hidden">
      <RsvpForm />
    </Activity>,
  );
  view.rerender(
    <Activity mode="visible">
      <RsvpForm />
    </Activity>,
  );
  expect(textbox(name).value).toBe('');

  fill(name, 'Демо за завършване');
  click(next);
  declineThrough(1);
  click(send);
  await waitFor(() => expectFocus(saved));
  view.rerender(
    <Activity mode="hidden">
      <RsvpForm />
    </Activity>,
  );
  view.rerender(
    <Activity mode="visible">
      <RsvpForm />
    </Activity>,
  );
  expect(textbox(name).value).toBe('');

  fill(name, 'Демо за историята');
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  expect(textbox(name).value).toBe('');
});

test('requires the submitter and at least one guest, and focuses added or surviving rows', () => {
  render(<RsvpForm />);
  expect(screen.getByText('1 от 10 гости')).toBeDefined();
  expect(textbox(name).maxLength).toBe(120);
  fill(name, '   ');
  click(next);
  expect(document.activeElement).toBe(textbox(name));
  expect(textbox(name).getAttribute('aria-invalid')).toBe('true');
  expect(
    screen.getByRole('textbox', { name, description: 'Въведете име.' }),
  ).toBe(textbox(name));

  fill(name, '  Водещ  ');
  fireEvent.click(screen.getByRole('checkbox', { name: included }));
  click(next);
  expect(document.activeElement).toBe(
    screen.getByRole('button', {
      name: add,
      description: 'Добавете поне един гост.',
    }),
  );
  expect(screen.getByText('0 от 10 гости')).toBeDefined();

  for (let i = 1; i <= 3; i++) {
    click(add);
    expect(document.activeElement).toBe(textbox(`Пълно име на гост ${i}`));
  }
  const lastRow = textbox('Пълно име на гост 3');
  click('Премахнете гост 2');
  expect(document.activeElement).toBe(lastRow);
  const firstRow = textbox('Пълно име на гост 1');
  click('Премахнете гост 2');
  expect(document.activeElement).toBe(firstRow);
  click('Премахнете гост 1');
  expect(document.activeElement).toBe(button(add));

  click(add);
  fill('Пълно име на гост 1', '\u00a0  ');
  click(next);
  expect(document.activeElement).toBe(
    screen.getByRole('textbox', {
      name: 'Пълно име на гост 1',
      description: 'Въведете име.',
    }),
  );
  fill('Пълно име на гост 1', '  李・O’Neil  ');
  click(next);
  expectFocus('李・O’Neil', /Гост 1 от 1/);
  declineThrough(1);
  expect(screen.getByText('Водещ')).toBeDefined();
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('enforces the 10-guest cap and accepts an all-declined group', async () => {
  render(<RsvpForm />);
  fill(name, 'Мила Демо');
  for (let number = 2; number <= 10; number++) {
    click(add);
    fill(`Пълно име на гост ${number}`, `Пример ${number}`);
    expect(screen.getByText(`${number} от 10 гости`)).toBeDefined();
  }
  const include = screen.getByRole<HTMLInputElement>('checkbox', {
    name: included,
  });
  expect(button(add).disabled).toBe(true);
  expect(include.disabled).toBe(false);
  expect(
    screen.getByText(/премахнете гост или изключете себе си/),
  ).toBeDefined();

  fireEvent.click(include);
  click(add);
  fill('Пълно име на гост 10', 'Последен пример');
  expect(button(add).disabled).toBe(true);
  expect(include.disabled).toBe(true);
  expect(include.checked).toBe(false);
  expect(
    screen.getByRole('checkbox', {
      name: included,
      description: /първо премахнете един/,
    }),
  ).toBe(include);
  expect(screen.getAllByRole('textbox')).toHaveLength(11);
  expect(textbox('Пълно име на гост 1').value).toBe('Пример 2');

  click('Премахнете гост 9');
  expect(include.disabled).toBe(false);
  fireEvent.click(include);
  expect(textbox('Пълно име на гост 10').value).toBe('Последен пример');
  click(next);
  declineThrough(10);
  expect(screen.getAllByText('Няма да присъства')).toHaveLength(10);
  click(send);
  await screen.findByRole('heading', { name: saved });
  expect(requestBody().guests).toHaveLength(10);
  expect(
    requestBody().guests.every(({ attendance }) => attendance === 'no'),
  ).toBe(true);
});

test('validates attendee questions, clears Other, and focuses the confirmation after saving', async () => {
  render(<RsvpForm />);
  fill(name, '  Мила Демо  ');
  click(next);
  expectFocus('Мила Демо', /Гост 1 от 1/);
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(2);
  click(toReview);
  const first = radio(attendance, 'Да');
  expect(document.activeElement).toBe(first);
  expect(
    screen.getByRole('radio', {
      name: 'Да',
      description: 'Посочете дали гостът ще присъства.',
    }),
  ).toBe(first);
  expect(
    screen
      .getByRole('group', {
        name: attendance,
        description: 'Посочете дали гостът ще присъства.',
      })
      .getAttribute('aria-invalid'),
  ).toBe('true');

  choose(attendance, 'Да');
  expect(screen.getByRole('heading', { name: 'Мила Демо' })).toBeDefined();
  click(toReview);
  expect(document.activeElement).toBe(radio(accommodation, 'Да'));
  expect(
    screen.getByRole('group', {
      name: accommodation,
      description:
        /ще се свържем с вас за подробностите.*Посочете дали гостът има нужда/,
    }),
  ).toBeDefined();
  choose(accommodation, 'Не');
  click(toReview);
  expect(document.activeElement).toBe(radio(diet, 'Ям месо'));
  expect(screen.queryByRole('textbox')).toBeNull();

  choose(diet, 'Друг режим');
  expect(
    screen.getByRole<HTMLInputElement>('textbox', {
      name: other,
      description: /Не включвайте алергии или друга медицинска информация\./,
    }).maxLength,
  ).toBe(200);
  fill(other, '  ');
  click(toReview);
  expect(document.activeElement).toBe(
    screen.getByRole('textbox', {
      name: other,
      description: `Опишете накратко хранителния режим. ${otherHint}`,
    }),
  );
  fill(other, 'Нещо, което впоследствие се изтрива');
  choose(diet, 'Вегетариански режим');
  expect(screen.queryByRole('textbox', { name: other })).toBeNull();
  choose(diet, 'Друг режим');
  expect(textbox(other).value).toBe('');
  fill(other, '  Примерен режим  ');
  click(toReview);
  expectFocus(review);
  expect(screen.getByText('Друг режим: Примерен режим')).toBeDefined();
  expect(screen.queryByText(/Алергии или непоносимости/)).toBeNull();

  click(send);
  await waitFor(() =>
    expectFocus(saved, 'Благодарим, че отговорихте на поканата ни!'),
  );
  expect(requestBody()).toEqual({
    submissionId: expect.any(String),
    submitterName: 'Мила Демо',
    guests: [
      {
        name: 'Мила Демо',
        attendance: 'yes',
        accommodation: 'no',
        diet: 'other',
        other: 'Примерен режим',
      },
    ],
  });
  expect(
    screen.getByRole('link', { name: 'Към поканата' }).getAttribute('href'),
  ).toBe('/');
  expect(screen.queryByRole('form')).toBeNull();
  expect(screen.queryByText(/Мила Демо|Примерен режим/)).toBeNull();
});

test('keeps answers on Back and sends same-name guests separately in roster order', async () => {
  render(<RsvpForm />);
  fill(name, 'Мила');
  click(add);
  fill('Пълно име на гост 2', 'Мила');
  click(next);
  choose(attendance, 'Да');
  choose(accommodation, 'Да');
  choose(diet, 'Друг режим');
  fill(other, 'Пример');
  click(next);
  expectFocus('Мила', /Гост 2 от 2/);
  choose(attendance, 'Не');
  click('Назад');
  expectFocus('Мила', /Гост 1 от 2/);
  expect(radio(diet, 'Друг режим').checked).toBe(true);
  expect(textbox(other).value).toBe('Пример');
  click('Назад');
  expectFocus('Кой е в списъка?');
  click(next);
  expect(radio(attendance, 'Да').checked).toBe(true);
  click(next);
  expect(radio(attendance, 'Не').checked).toBe(true);
  expect(screen.queryByRole('group', { name: accommodation })).toBeNull();
  click(toReview);

  const first = 'Редактирайте отговорите за гост 1: Мила';
  const second = 'Редактирайте отговорите за гост 2: Мила';
  const [firstSummary, secondSummary] = screen
    .getAllByRole('listitem')
    .map((item) => within(item));
  expect(firstSummary.getByText('Ще присъства')).toBeDefined();
  expect(secondSummary.getByText('Няма да присъства')).toBeDefined();
  expect(secondSummary.queryByText('Нужда от настаняване')).toBeNull();
  click(first);
  choose(attendance, 'Не');
  click('Откажете промените');
  expectFocus(review);
  expect(screen.getByText('Друг режим: Пример')).toBeDefined();

  click(first);
  choose(attendance, 'Не');
  expect(screen.queryByRole('textbox', { name: other })).toBeNull();
  choose(attendance, 'Да');
  expect(radio(accommodation, 'Да').checked).toBe(false);
  expect(radio(diet, 'Друг режим').checked).toBe(false);
  expect(screen.queryByRole('textbox')).toBeNull();
  click('Запазете промените');
  expect(document.activeElement).toBe(radio(accommodation, 'Да'));
  choose(attendance, 'Не');
  click('Запазете промените');
  expectFocus(review);
  expect(screen.queryByText('Друг режим: Пример')).toBeNull();

  click(second);
  expect(radio(attendance, 'Не').checked).toBe(true);
  choose(attendance, 'Да');
  choose(accommodation, 'Не');
  choose(diet, 'Вегански режим');
  click('Запазете промените');
  expectFocus(review);
  expect(screen.getByText('Вегански режим')).toBeDefined();
  expect(screen.getAllByText('Няма да присъства')).toHaveLength(1);
  click(send);
  await screen.findByRole('heading', { name: saved });
  expect(requestBody().guests).toEqual([
    { name: 'Мила', attendance: 'no' },
    { name: 'Мила', attendance: 'yes', accommodation: 'no', diet: 'vegan' },
  ]);
});

test('re-asks only renamed guests in roster order and retains normalized name corrections', () => {
  render(<RsvpForm />);
  fill(name, 'Мила');
  for (const [number, value] of [
    [2, 'Straße Ć'],
    [3, 'Пример'],
    [4, 'Виктор  Демо'],
  ] as const) {
    click(add);
    fill(`Пълно име на гост ${number}`, value);
  }
  click(next);
  declineThrough(4);

  click('Редактирайте имената');
  fill(name, 'Друго име');
  fill('Пълно име на гост 2', '  STRASSE C\u0301  ');
  fill('Пълно име на гост 3', 'Нов пример');
  fill('Пълно име на гост 4', '  ВИКТОР ДЕМО  ');
  click('Потвърдете имената');
  expectFocus('Друго име', /Гост 1 от 4/);
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(2);
  choose(attendance, 'Не');
  click(next);
  expectFocus('Нов пример', /Гост 3 от 4/);
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(2);
  click('Назад');
  expectFocus('Друго име', /Гост 1 от 4/);
  expect(radio(attendance, 'Не').checked).toBe(true);
  click(next);
  choose(attendance, 'Не');
  click(toReview);
  expectFocus(review);

  click('Редактирайте имената');
  fill(name, '  ДРУГО    ИМЕ  ');
  click('Потвърдете имената');
  expectFocus(review);
  expect(screen.getAllByText('Няма да присъства')).toHaveLength(4);
});

test('discards answers when a guest is excluded or removed, even if the same name comes back', () => {
  render(<RsvpForm />);
  fill(name, 'Мила');
  click(add);
  fill('Пълно име на гост 2', 'Иван');
  click(add);
  fill('Пълно име на гост 3', 'Оля');
  click(next);
  declineThrough(3);

  click('Редактирайте имената');
  const include = screen.getByRole('checkbox', { name: included });
  fireEvent.click(include);
  fireEvent.click(include);
  click('Премахнете гост 2');
  click(add);
  fill('Пълно име на гост 3', 'Иван');
  click('Потвърдете имената');
  expectFocus('Мила', /Гост 1 от 3/);
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(2);
  choose(attendance, 'Не');
  click(next);
  expectFocus('Иван', /Гост 3 от 3/);
  expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(2);
  choose(attendance, 'Не');
  click(toReview);
  expect(screen.getAllByText('Няма да присъства')).toHaveLength(3);
});

test('posts only at final review, blocks duplicate sends and edits, and retries an unchanged draft', async () => {
  const attempt = Promise.withResolvers<Response>();
  fetchMock.mockReturnValueOnce(attempt.promise);
  render(<RsvpForm />);
  fill(name, '  Подател  ');
  fireEvent.click(screen.getByRole('checkbox', { name: included }));
  click(add);
  fill('Пълно име на гост 1', '  Мила  ');
  click(next);
  declineThrough(1);
  expect(fetchMock).not.toHaveBeenCalled();

  const form = screen.getByRole('form');
  const submitButton = button(send);
  const editNames = button('Редактирайте имената');
  const editGuest = button('Редактирайте отговорите за гост 1: Мила');
  submitButton.focus();
  fireEvent.click(submitButton);
  expect(document.activeElement).toBe(submitButton);
  expect(button('Изпращане…').getAttribute('aria-disabled')).toBe('true');
  expect(editNames.disabled).toBe(true);
  expect(editGuest.disabled).toBe(true);
  expect(screen.getByRole('status').textContent).toBe('Отговорът се изпраща.');
  fireEvent.click(editNames);
  fireEvent.click(editGuest);
  fireEvent.click(submitButton);
  fireEvent.submit(form);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/rsvp',
    expect.objectContaining({
      method: 'POST',
      mode: 'same-origin',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  expect(requestBody()).toEqual({
    submissionId: expect.stringMatching(
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i,
    ),
    submitterName: 'Подател',
    guests: [{ name: 'Мила', attendance: 'no' }],
  });
  expect(screen.queryByRole('heading', { name: saved })).toBeNull();

  attempt.resolve(new Response('Too Many Requests', { status: 429 }));
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Твърде много опити',
  );
  expect(screen.getByRole('heading', { name: review })).toBeDefined();
  expect(screen.getByText('Гост 1: Мила')).toBeDefined();
  expect(screen.getByText('Няма да присъства')).toBeDefined();
  expect(editNames.disabled).toBe(false);
  expect(editGuest.disabled).toBe(false);
  expect(button('Опитайте отново')).toBe(submitButton);
  expect(document.activeElement).toBe(submitButton);

  click('Опитайте отново');
  await waitFor(() => expectFocus(saved));
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(requestBody(1)).toEqual(requestBody(0));
});

test('uses a new request ID when retrying with changed answers after an unavailable response', async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ code: 'unavailable' }, { status: 503 }),
  );
  render(<RsvpForm />);
  fill(name, 'Мила');
  click(next);
  declineThrough(1);
  click(send);
  expect((await screen.findByRole('alert')).textContent).toContain(
    'В момента не можем да приемем отговора ви.',
  );

  click('Редактирайте отговорите за гост 1: Мила');
  expect(radio(attendance, 'Не').checked).toBe(true);
  choose(attendance, 'Да');
  choose(accommodation, 'Да');
  choose(diet, 'Ям месо');
  click('Запазете промените');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  click(send);
  await screen.findByRole('heading', { name: saved });
  expect(requestBody(1).submissionId).not.toBe(requestBody(0).submissionId);
  expect(requestBody(1).guests).toEqual([
    { name: 'Мила', attendance: 'yes', accommodation: 'yes', diet: 'meat' },
  ]);
});

test.each([
  ['network failure', () => Promise.reject(new Error('offline'))],
  ['unacknowledged HTTP 200', async () => Response.json({ ok: false })],
  [
    'unexpected HTTP 201',
    async () => Response.json({ ok: true }, { status: 201 }),
  ],
])('keeps review available to retry on %s', async (_label, result) => {
  fetchMock.mockImplementationOnce(result);
  render(<RsvpForm />);
  fill(name, 'Мила');
  click(next);
  declineThrough(1);
  click(send);
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Не получихме потвърждение, че отговорът е запазен.',
  );
  expect(screen.queryByRole('heading', { name: saved })).toBeNull();
  expect(screen.getByText('Гост 1: Мила')).toBeDefined();
  expect(button('Опитайте отново').hasAttribute('aria-disabled')).toBe(false);
});

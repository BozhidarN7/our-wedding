import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { Activity } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, test } from 'vitest';
import { RsvpForm } from '.';

afterEach(cleanup);

const name = 'Вашето пълно име';
const included = 'Включете ме в списъка с гости';
const add = 'Добавете още един гост';
const next = 'Напред';
const toReview = 'Към прегледа';
const review = 'Преглед на отговора';
const attendance = 'Ще присъствате ли?';
const accommodation = 'Имате ли нужда от настаняване?';
const diet = 'Какво ядете?';
const other = 'Какъв е хранителният ви режим?';
const notes = /Алергии или непоносимости/;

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

test('adds the form only after hydration and handles submission locally', async () => {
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
  } finally {
    await act(async () => root?.unmount());
    container.remove();
  }
});

test('starts a fresh draft when a cached route is revisited or restored', () => {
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
  click('Завършете отговора');
  expectFocus('Отговорът е попълнен успешно');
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

test('enforces the 10-guest cap on both paths without removing anyone', () => {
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
  click('Завършете отговора');
  expectFocus('Отговорът е попълнен успешно');
});

test('validates attendee questions, clears Other, and focuses the local confirmation', () => {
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
  expect(textbox(notes).maxLength).toBe(500);
  fill(notes, '  Пример: ядки  ');

  choose(diet, 'Друг режим');
  expect(textbox(other).maxLength).toBe(200);
  fill(other, '  ');
  click(toReview);
  expect(document.activeElement).toBe(
    screen.getByRole('textbox', {
      name: other,
      description: 'Опишете накратко хранителния режим.',
    }),
  );
  fill(other, 'Нещо, което впоследствие се изтрива');
  choose(diet, 'Вегетариански режим');
  expect(screen.queryByRole('textbox', { name: other })).toBeNull();
  choose(diet, 'Друг режим');
  expect(textbox(other).value).toBe('');
  expect(textbox(notes).value).toBe('  Пример: ядки  ');
  fill(other, '  Примерен режим  ');
  click(toReview);
  expectFocus(review);
  expect(screen.getByText('Друг режим: Примерен режим')).toBeDefined();
  expect(screen.getByText('Пример: ядки')).toBeDefined();

  click('Завършете отговора');
  expectFocus(
    'Отговорът е попълнен успешно',
    'Това е предварителен преглед. Отговорът не е изпратен и не е запазен.',
  );
  expect(
    screen.getByRole('link', { name: 'Към поканата' }).getAttribute('href'),
  ).toBe('/');
  expect(screen.queryByRole('form')).toBeNull();
  expect(screen.queryByText(/Мила Демо|Пример: ядки/)).toBeNull();
});

test('keeps answers on Back and cancels review edits without mixing same-name guests', () => {
  render(<RsvpForm />);
  fill(name, 'Мила');
  click(add);
  fill('Пълно име на гост 2', 'Мила');
  click(next);
  choose(attendance, 'Да');
  choose(accommodation, 'Да');
  choose(diet, 'Друг режим');
  fill(other, 'Пример');
  fill(notes, 'Бележка');
  click(next);
  expectFocus('Мила', /Гост 2 от 2/);
  choose(attendance, 'Не');
  click('Назад');
  expectFocus('Мила', /Гост 1 от 2/);
  expect(radio(diet, 'Друг режим').checked).toBe(true);
  expect(textbox(notes).value).toBe('Бележка');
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
  expect(screen.getByText('Бележка')).toBeDefined();

  click(first);
  choose(attendance, 'Не');
  expect(screen.queryByRole('textbox', { name: notes })).toBeNull();
  choose(attendance, 'Да');
  expect(radio(accommodation, 'Да').checked).toBe(false);
  expect(radio(diet, 'Друг режим').checked).toBe(false);
  expect(textbox(notes).value).toBe('');
  click('Запазете промените');
  expect(document.activeElement).toBe(radio(accommodation, 'Да'));
  choose(attendance, 'Не');
  click('Запазете промените');
  expectFocus(review);
  expect(screen.queryByText('Бележка')).toBeNull();

  click(second);
  expect(radio(attendance, 'Не').checked).toBe(true);
  choose(attendance, 'Да');
  choose(accommodation, 'Не');
  choose(diet, 'Вегански режим');
  click('Запазете промените');
  expectFocus(review);
  expect(screen.getByText('Вегански режим')).toBeDefined();
  expect(screen.getAllByText('Няма да присъства')).toHaveLength(1);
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

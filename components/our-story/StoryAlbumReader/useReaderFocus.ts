import { useLayoutEffect, useRef } from 'react';

export function useReaderFocus(
  index: number | null,
  opening: boolean,
  firstPageTitleId: string,
) {
  const shell = useRef<HTMLElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const lastIndex = useRef<number | null | 'opening'>(null);

  useLayoutEffect(() => {
    if (opening) {
      lastIndex.current = 'opening';
      shell.current?.focus({ preventScroll: true });
      return;
    }
    if (lastIndex.current === index) return;
    const opened = lastIndex.current === 'opening';
    lastIndex.current = index;
    if (index === null) openButton.current?.focus();
    else
      document
        .getElementById(firstPageTitleId)
        ?.focus({ preventScroll: opened });
  }, [index, firstPageTitleId, opening]);

  function rememberIndex(index: number) {
    lastIndex.current = index;
  }

  return { shell, openButton, rememberIndex };
}

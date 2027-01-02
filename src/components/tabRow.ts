const SELECTED =
  '[aria-selected="true"],[aria-pressed="true"],[aria-current="page"]';

/**
 * `ref` for a row of tabs or chips. On phones these rows scroll sideways
 * instead of wrapping: keeps the selected one in view.
 */
export function tabRow(row: HTMLElement | null) {
  if (!row) return;
  const show = (tab: Element | null | undefined, behavior: ScrollBehavior) => {
    if (!tab || row.scrollWidth <= row.clientWidth) return;
    const box = row.getBoundingClientRect(),
      own = tab.getBoundingClientRect();
    const left =
      row.scrollLeft + own.left - box.left - (box.width - own.width) / 2;
    row.scrollTo({ left, behavior });
  };
  show(row.querySelector(SELECTED), "instant");
  const onClick = (event: MouseEvent) => {
    const tab = (event.target as Element).closest("button");
    if (tab && row.contains(tab)) show(tab, "smooth");
  };
  row.addEventListener("click", onClick);
  return () => row.removeEventListener("click", onClick);
}

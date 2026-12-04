export const EXCEL_CELL_LIMIT = 32767;
const NOTE = "\n[Shortened to fit an Excel cell. Use Export Raw Data on the dashboard for the complete value.]";

/** Excel cannot store more than 32,767 characters in a cell. */
export function fitCell(value: string) {
  if (value.length <= EXCEL_CELL_LIMIT) return value;
  let end = EXCEL_CELL_LIMIT - NOTE.length;
  const previous = value.charCodeAt(end - 1);
  if (previous >= 0xd800 && previous <= 0xdbff) end -= 1;
  return value.slice(0, end) + NOTE;
}

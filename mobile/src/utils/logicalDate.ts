export function getLogicalDate(
  date: Date = new Date(),
  dayCutoffHour: number = 0
): string {
  const shifted = new Date(date.getTime() - dayCutoffHour * 60 * 60 * 1000);
  const year = shifted.getFullYear();
  const month = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortDateBR(logicalDate: string): string {
  const [y, m, d] = logicalDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDayMonthBR(logicalDate: string): string {
  const [, m, d] = logicalDate.split('-');
  return `${d}/${m}`;
}

export function addDaysToLogicalDate(logicalDate: string, deltaDays: number): string {
  const [y, m, d] = logicalDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function getLastNDates(endDate: string, count: number): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(addDaysToLogicalDate(endDate, -i));
  }
  return result;
}

export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

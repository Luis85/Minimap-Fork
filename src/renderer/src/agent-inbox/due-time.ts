export const delays = ['half', 'hour', 'afternoon', 'morning', 'workday'] as const
export function dueTime(delay: (typeof delays)[number], now: number) {
  if (delay === 'half') return now + 30 * 60_000
  if (delay === 'hour') return now + 60 * 60_000
  const due = new Date(now)
  if (delay === 'afternoon') {
    due.setHours(15, 0, 0, 0)
    return due.getTime()
  }
  due.setDate(due.getDate() + 1)
  due.setHours(9, 0, 0, 0)
  if (delay === 'workday') while (due.getDay() === 0 || due.getDay() === 6) due.setDate(due.getDate() + 1)
  return due.getTime()
}

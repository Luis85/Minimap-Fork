export const reviewList = {
  count: (n: number) => n + ' zu prüfen',
  chip: 'zur Prüfung',
  title: 'Zu prüfen',
  empty: 'Nichts zu prüfen',
  less: 'Weniger anzeigen',
  more: (count: number) => 'und ' + count + ' weitere',
  criteria: (met: number, total: number) => met + ' von ' + total + ' Kriterien',
  since: (when: string) => 'Zur Prüfung seit ' + when,
  unknown: 'Wartezeit unbekannt'
}

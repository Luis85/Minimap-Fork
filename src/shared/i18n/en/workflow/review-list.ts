import type { Messages } from '../../de'
export const reviewList: Messages['workflow']['reviewList'] = {
  count: (n: number) => n + ' to review',
  chip: 'for review',
  title: 'To review',
  empty: 'Nothing to review',
  less: 'Show less',
  more: (count) => 'and ' + count + ' more',
  criteria: (met, total) => met + ' of ' + total + ' criteria',
  since: (when) => 'In review since ' + when,
  unknown: 'Waiting time unknown'
}

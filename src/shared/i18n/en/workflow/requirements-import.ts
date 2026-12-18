/** Texts: see ../../index.ts. Section `workflow`: "Import requirements" in the Feature Backlog (workflow-board/59–63). */
import type { Messages } from '../../de'

const files = (count: number): string => (count === 1 ? '1 file' : `${count} files`)

export const requirementsImport: Messages['workflow']['requirementsImport'] = {
  open: 'Import requirements …',
  more: 'More actions',
  title: 'Import requirements',
  source: {
    label: 'Source',
    choose: 'Choose folder …',
    none: 'No folder chosen',
    reading: 'Reading files …',
    read: (count: number) => `${files(count)} read`
  },
  fields: {
    title: 'Fields',
    type: 'Type',
    parent: 'Parent',
    status: 'Status',
    name: 'Title',
    description: 'Description',
    order: 'Order'
  },
  types: {
    title: 'Types',
    type: 'Type',
    count: 'Count',
    target: 'Becomes',
    kind: 'Kind',
    untyped: 'no type',
    none: 'No types found',
    targets: {
      epic: 'Epic',
      feature: 'Feature',
      ticket: 'Ticket',
      skip: "Don't import"
    }
  },
  statuses: {
    title: 'Status',
    value: 'Value',
    count: 'Count',
    target: 'Status in Minimap',
    empty: 'empty',
    none: 'No tickets'
  },
  preview: {
    title: 'Preview',
    compute: 'Preview',
    epics: (count: number) => (count === 1 ? '1 epic' : `${count} epics`),
    epicsSplit: (fresh: number, reused: number) => `${fresh} new · ${reused} reused`,
    features: (count: number) => (count === 1 ? '1 feature' : `${count} features`),
    tickets: (count: number) => (count === 1 ? '1 ticket' : `${count} tickets`),
    skipped: (count: number) => `${count} skipped`,
    alreadyImported: (count: number) => `${count} already imported`,
    parentMissing: (count: number) => `${count} parent not found`,
    duplicateNames: (count: number) => (count === 1 ? '1 duplicate name' : `${count} duplicate names`),
    withoutFeature: (count: number) => `${count} without feature`,
    more: (count: number) => `and ${count} more`
  },
  submit: 'Import',
  writing: (done: number, total: number) => `${done} of ${files(total)}`,
  result: {
    created: (count: number) => `${files(count)} created`,
    failed: (count: number) => `${files(count)} failed`,
    toBacklog: 'Go to Feature Backlog'
  },
  file: {
    origin: 'Origin',
    partOf: (number: string) => `Part of #${number}`
  },
  withoutFeature: 'Without feature'
}

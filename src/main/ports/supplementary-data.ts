import { APP_FILES, type AppData } from './app-data'

/** Beim Abgleich mit main hinzugekommene Bestände. Der Übergang erlaubt nur
 * diese Schlüssel. Neue Bestände erhalten ihren eigenen fachlichen Port. */
export const supplementaryFiles = {
  reviewHistory: APP_FILES.reviewHistory,
  reviewHistoryOff: APP_FILES.reviewHistoryOff,
  reviewTimes: APP_FILES.reviewTimes,
  assignments: APP_FILES.assignments,
  independentReviews: APP_FILES.independentReviews,
  reviewChatLinks: APP_FILES.reviewChatLinks,
  pointEvidence: APP_FILES.pointEvidence,
  reviewNotes: APP_FILES.reviewNotes,
  epicSessions: APP_FILES.epicSessions,
  prices: APP_FILES.prices,
  machineLabel: APP_FILES.machineLabel,
  rightSidebar: APP_FILES.rightSidebar,
  extraChoices: APP_FILES.extraChoices,
  fileReviews: APP_FILES.fileReviews,
  extensionTrust: APP_FILES.extensionTrust,
  extensionTools: APP_FILES.extensionTools,
  extensionDevelopment: APP_FILES.extensionDevelopment
}

export type SupplementaryFile =
  | (typeof supplementaryFiles)[keyof typeof supplementaryFiles]
  | `cost-book-${string}.json`
  | `extension-data/${string}/settings.json`
  | `extension-data/${string}/data.json`

export type SupplementaryData = Pick<AppData<SupplementaryFile>, 'read' | 'readChecked' | 'update' | 'setKey'>

import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { grantJournalConformance } from '@tests/grant-journal/conformance'

grantJournalConformance('memoryGrantJournalFile', () => memoryGrantJournalFile())

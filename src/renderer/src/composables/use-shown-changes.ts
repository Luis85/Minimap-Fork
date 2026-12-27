import { watchEffect } from 'vue'
import type { NativeChangeSet } from '../../../shared/sessions/native-changes'
import { useShownFilesStore } from '../stores/shown-files'

/** Auch Verweise aus dem Arbeitsordner der tatsächlichen Antwort müssen geprüft werden. */
export function useShownChanges(visible: () => NativeChangeSet | undefined) {
  const shownFiles = useShownFilesStore()
  watchEffect(
    (cleanup) => {
      const changes = visible()
      if (changes)
        cleanup(
          shownFiles.showCompanion(
            changes.cwd,
            changes.files.map((file) => changes.cwd + '/' + file.entry)
          )
        )
    },
    { flush: 'sync' }
  )
}

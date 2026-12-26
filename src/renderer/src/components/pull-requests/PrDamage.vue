<script setup lang="ts">
/**
 * Der Hinweis in der Einzelansicht, dass sich am Datensatz nichts speichern lässt, bis seine Datei repariert ist
 * (native-pull-requests/29): Wirkung, Art und Ort des Fehlers, dazu der Weg zur Datei, auch in einem anderen Ordner.
 */
import { computed } from 'vue'
import { pathPlatformFor } from '../../../../shared/path-containment'
import type { PullRequest } from '../../../../shared/pull-requests'
import { api } from '../../app/api'
import { useOpenFile } from '../../composables/use-open-file'
import { usePrMessages } from '../../composables/use-pr-messages'
import { damageNote } from '../../pull-requests/list'
import { fileTarget, placeOf } from '../../sessions/worktree-details'
import { useEnvironmentStore } from '../../stores/environment'
import { useWorktreeFilesStore } from '../../stores/worktree-files'

const props = defineProps<{ damage: NonNullable<PullRequest['damage']> }>()
const t = usePrMessages()
const environment = useEnvironmentStore()
const worktreeFiles = useWorktreeFilesStore()
const openFile = useOpenFile()
const words = computed(() => t.value.pullRequests.damage)
const note = computed(() => damageNote(props.damage.kind, t.value.pullRequests))
const reason = computed(() => {
  const { kind, line, field } = props.damage
  return [words.value.reasons[kind] + (field ? ` (${field})` : ''), line !== undefined && words.value.line(line)]
    .filter(Boolean)
    .join(', ')
})

/** Im Projekt in der Vorschau, in einem Ordner daneben wie jede Datei eines Worktrees dort. */
async function open(): Promise<void> {
  const { file, folder = null } = props.damage
  const place = placeOf(environment.environment?.path ?? '', folder, pathPlatformFor(api.host.id))
  const target = fileTarget(place, { path: file, change: 'modified' })
  if (target?.kind === 'preview') await openFile(target.entry)
  else if (target) await worktreeFiles.openFile(target, undefined)
}
</script>
<template>
  <div class="pr-panel" role="note" :aria-label="note.title">
    <strong class="pr-warning">{{ note.title }}</strong>
    <p>{{ note.effect }}</p>
    <p>{{ reason }}: <code>{{ damage.file }}</code><template v-if="damage.folder"> · {{ damage.folder }}</template></p>
    <p v-if="damage.shown">{{ words.shown }}: {{ damage.shown }}</p>
    <button type="button" class="button" @click="open">{{ words.open }}</button>
  </div>
</template>

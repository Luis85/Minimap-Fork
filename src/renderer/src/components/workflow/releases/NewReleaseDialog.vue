<script setup lang="ts">
/**
 * „Neues Release …“ (UC1, D8): Version, Name und Zieldatum, dann der Diff der neuen Datei, erst danach entsteht sie.
 * Lehnt der Hauptprozess ab, steht der Grund an den Feldern, und die Eingabe bleibt.
 */
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import type { DiffView } from '../../../../../shared/git/diff-lines'
import type { NewRelease, ReleaseWriteReason } from '../../../../../shared/releases/change'
import { releaseFileName } from '../../../../../shared/releases/version'
import { useMessages } from '../../../composables/use-i18n'
import { useReleasesStore } from '../../../stores/releases'
import { useWorkflowNavigationStore } from '../../../stores/workflow-navigation'
import { useWorkflowStateStore } from '../../../stores/workflow-state'
import { versionProblem } from '../../../workflow/releases-view'
import DiffBody from '../../ui/DiffBody.vue'
import WorkflowDialog from '../WorkflowDialog.vue'

const emit = defineEmits<{ close: [] }>()

const releases = useReleasesStore()
const navigation = useWorkflowNavigationStore()
const board = useWorkflowStateStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases)

const version = ref('')
const name = ref('')
const planned = ref('')
const busy = ref(false)
/** Warum der letzte Schritt nicht ging; die nächste Eingabe nimmt ihn weg. */
const refused = ref<ReleaseWriteReason>()
/** Der gezeigte Diff mit genau den Angaben, die er zeigt; ohne ihn stehen die Felder da. */
const preview = shallowRef<{ release: NewRelease; fileName: string; diff: DiffView }>()
const confirm = useTemplateRef('confirm')
const versionField = useTemplateRef('versionField')

const typed = computed(() => version.value.trim())
const invalid = computed(() => versionProblem(typed.value, releases.folder?.files ?? []))
const reason = computed(() => invalid.value ?? refused.value)
const pathOf = (fileName: string): string =>
  `${board.config?.root ?? board.snapshot?.root ?? ''}/releases/plan/${fileName}`

async function showDiff(): Promise<void> {
  if (busy.value || !typed.value || invalid.value) return
  const release = { version: typed.value, name: name.value.trim() || null, plannedReleaseDate: planned.value || null }
  busy.value = true
  const found = await releases.previewCreate(release)
  busy.value = false
  if ('reason' in found) return void (refused.value = found.reason)
  preview.value = { release, ...found }
  await nextTick()
  confirm.value?.focus()
}

async function backToFields(): Promise<void> {
  preview.value = undefined
  await nextTick()
  versionField.value?.focus()
}

async function create(release: NewRelease): Promise<void> {
  if (busy.value) return
  busy.value = true
  const made = await releases.create(release)
  busy.value = false
  if ('reason' in made) {
    refused.value = made.reason
    return backToFields()
  }
  emit('close')
  navigation.showReleases('open')
}

const submit = (): Promise<void> => (preview.value ? create(preview.value.release) : showDiff())
</script>

<template>
  <WorkflowDialog
    :title="words.create.title"
    :wide="!!preview"
    :busy="busy"
    return-focus
    @close="emit('close')"
    @submit="submit"
  >
    <template v-if="preview">
      <p class="path">{{ pathOf(preview.fileName) }}</p>
      <DiffBody
        class="release-diff"
        :label="preview.fileName"
        :view="preview.diff"
        :truncated="false"
        :failure="undefined"
        :words="{ binary: '', empty: words.common.unchanged, truncated: '' }"
        wrap
      />
    </template>
    <template v-else>
      <label class="field">
        <span class="caption">{{ words.fields.version }}</span>
        <input
          ref="versionField"
          v-model="version"
          type="text"
          maxlength="100"
          spellcheck="false"
          required
          autofocus
          :aria-invalid="!!invalid"
          :aria-describedby="reason && 'release-problem'"
          @input="refused = undefined"
        />
      </label>
      <label class="field">
        <span class="caption">{{ words.fields.name }} <small>{{ t.workflow.newTicket.optional }}</small></span>
        <input v-model="name" type="text" maxlength="200" @input="refused = undefined" />
      </label>
      <label class="field">
        <span class="caption"
          >{{ words.fields.planned_release_date }} <small>{{ t.workflow.newTicket.optional }}</small></span
        >
        <input v-model="planned" type="date" @input="refused = undefined" />
      </label>
      <div v-if="typed && !invalid" class="field">
        <span class="caption">{{ words.create.file }}</span>
        <p class="path">{{ pathOf(releaseFileName(typed)) }}</p>
      </div>
      <p v-if="reason" id="release-problem" class="error" role="alert">
        {{ reason === 'failed' ? words.create.failed : words.common.reasons[reason] }}
      </p>
    </template>
    <template #actions="{ keys }">
      <button v-if="preview" type="button" class="button quiet" :disabled="busy" @click="backToFields">
        {{ words.common.back }}
      </button>
      <button v-else type="button" class="button quiet" :disabled="busy" @click="emit('close')">
        {{ t.workflow.cancel }} <kbd>{{ keys.cancel }}</kbd>
      </button>
      <button ref="confirm" type="submit" class="button primary" :disabled="busy || !typed || !!invalid">
        {{ preview ? words.create.confirm : words.create.next }} <kbd v-if="!busy">{{ keys.submit }}</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>

<style scoped>
.release-diff {
  max-height: min(420px, 55vh);
}
</style>

<script setup lang="ts">
/** Das Formular eines eigenen Checks (checks/21): Art, Titel, Wert, Einordnung, Pflicht. Die Datei schreibt der Rechner. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, useId } from 'vue'
import { FORM_KINDS, type CheckFields } from '../../../../../shared/pr-checks'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import { useRemoteText } from '../../composables/use-remote-text'
import { draftOf, emptyDraft, fieldsOf } from '../../pulls/pull-checks'
import BottomSheet from '../frame/BottomSheet.vue'
import FormField from '../ui/FormField.vue'

const props = defineProps<{
  /** Der geänderte; ohne ihn entsteht ein neuer. */
  check: ProjectCheckView | undefined
  /** Die offene Gruppe, in der er steht (checks/25); ihre Pflicht gilt auch für ihn. */
  group: ProjectCheckView | undefined
  locked: boolean
  problem: string | undefined
}>()
const emit = defineEmits<{ close: []; save: [fields: CheckFields] }>()
const t = useRemoteText()
const words = computed(() => t.value.pulls.checks)
const draft = ref(props.check ? draftOf(props.check) : emptyDraft(props.group && 'confirm'))
/** Nach einem Versuch: das Feld, das noch leer ist. */
const tried = ref(false)
const missing = computed(() => {
  const read = fieldsOf(draft.value)
  return tried.value && 'missing' in read ? read.missing : undefined
})
const lacking = (field: 'title' | 'value') => (missing.value === field ? words.value.missing : undefined)
const kind = useId()

function save(): void {
  const read = fieldsOf(draft.value)
  tried.value = true
  if ('fields' in read) emit('save', read.fields)
}
</script>

<template>
  <BottomSheet :title="check ? words.edit : words.add" @close="$emit('close')">
    <form class="grid gap-4 px-4 pt-1 pb-4" novalidate @submit.prevent="save">
      <fieldset v-if="draft.kind" :disabled="locked" class="m-0 min-w-0 border-0 p-0">
        <legend class="p-0 text-sm font-medium">{{ words.kind }}</legend>
        <label v-for="one in FORM_KINDS" :key="one" class="flex min-h-11 items-center gap-3"
          ><input v-model="draft.kind" type="radio" class="m-0 size-5 flex-none" :name="kind" :value="one" />{{
            words.kinds[one]
          }}</label
        >
      </fieldset>
      <p v-else-if="check?.does" class="m-0 wrap-anywhere">
        {{ words.value[check.does.kind] }}: <code>{{ check.does.value }}</code>
        <small class="block text-muted">{{ words.byAgent }}</small>
      </p>
      <FormField v-slot="{ field }" :label="words.title" :error="lacking('title')">
        <input v-bind="field" v-model="draft.title" type="text" maxlength="200" autocomplete="off" :disabled="locked" />
      </FormField>
      <FormField v-if="draft.kind" v-slot="{ field }" :label="words.value[draft.kind]" :error="lacking('value')">
        <textarea
          v-bind="field"
          v-model="draft.value"
          class="field-sizing-content min-h-11 resize-none"
          rows="1"
          maxlength="2000"
          :autocapitalize="draft.kind === 'confirm' ? 'sentences' : 'off'"
          :spellcheck="draft.kind === 'confirm'"
          :placeholder="words.example[draft.kind]"
          :disabled="locked"
        ></textarea>
      </FormField>
      <FormField :label="words.category">
        <input v-model="draft.category" type="text" maxlength="50" autocomplete="off" :disabled="locked" />
      </FormField>
      <FormField :label="words.labels">
        <input v-model="draft.labels" type="text" maxlength="500" autocomplete="off" :disabled="locked" />
      </FormField>
      <p v-if="group" class="m-0 text-sm text-muted">{{ words.group.at(group.title) }}</p>
      <label v-else class="flex min-h-11 items-center gap-3"
        ><input v-model="draft.required" type="checkbox" class="m-0 size-5 flex-none" :disabled="locked" />{{
          words.required
        }}</label
      >
      <p class="m-0 text-sm text-muted">{{ words.commit }}</p>
      <p v-if="problem" class="m-0 text-error" role="alert">{{ problem }}</p>
      <UButton type="submit" block :loading="locked" :disabled="locked">{{ t.save }}</UButton>
    </form>
  </BottomSheet>
</template>

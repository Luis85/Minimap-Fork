<script setup lang="ts">
/** Titel und Pflicht einer offenen Gruppe (checks/25). */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { OpenGroupRow } from '../../../../../shared/pr-checks'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import FormField from '../ui/FormField.vue'

const props = defineProps<{ group: OpenGroupRow | undefined; locked: boolean; problem: string | undefined }>()
const emit = defineEmits<{ close: []; save: [fields: { title: string; required: boolean }] }>()
const t = useRemoteText()
const words = computed(() => t.value.checks.groups)
const title = ref(props.group?.title ?? '')
const required = ref(props.group?.required ?? true)
const tried = ref(false)
const lacking = computed(() => (tried.value && !title.value.trim() ? words.value.missing : undefined))

function save(): void {
  tried.value = true
  const written = title.value.trim()
  if (written) emit('save', { title: written, required: required.value })
}
</script>

<template>
  <BottomSheet :title="group ? words.edit : words.add" @close="$emit('close')">
    <form class="grid gap-4 px-4 pt-1 pb-4" novalidate @submit.prevent="save">
      <p class="m-0 text-muted">{{ words.intro }}</p>
      <FormField v-slot="{ field }" :label="words.name" :error="lacking">
        <input
          v-bind="field"
          v-model="title"
          type="text"
          maxlength="200"
          autocomplete="off"
          :placeholder="words.example"
          :disabled="locked"
        />
      </FormField>
      <label class="flex min-h-11 items-center gap-3"
        ><input v-model="required" type="checkbox" class="m-0 size-5 flex-none" :disabled="locked" />{{
          words.required
        }}</label
      >
      <p class="m-0 text-sm text-muted">{{ words.blocks }}</p>
      <p v-if="problem" class="m-0 text-error" role="alert">{{ problem }}</p>
      <UButton type="submit" block :loading="locked" :disabled="locked">{{ t.save }}</UButton>
    </form>
  </BottomSheet>
</template>

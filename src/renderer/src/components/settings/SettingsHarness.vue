<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useHarnessSettings } from '../../composables/use-harness-settings'
import HarnessLimits from './HarnessLimits.vue'
import SettingsRow from './SettingsRow.vue'

const t = useMessages()
const page = computed(() => t.value.settingsPage)
const words = computed(() => page.value.harness)
const { values, edits, effective, busy, failed, states, load, save } = useHarnessSettings()
const sections = ['all', 'folder', 'patterns'] as const
const scopes = computed(() => sections.filter((scope) => values.value?.[scope] !== undefined))
const showNotice = computed(() => Boolean(values.value?.patterns?.length || edits.value.patterns))
const blocked = computed(() => values.value && Object.values(values.value).includes(null))
const status = (scope: (typeof sections)[number]) => {
  const state = states.value[scope]
  if (!state) return ''
  return state === 'failed' ? page.value.notSaved : words.value[state]
}
</script>

<template>
  <h2 data-setting="harness">{{ words.title }}</h2>
  <p v-if="failed" role="alert">
    {{ page.notLoaded }}
    <button class="button" type="button" :disabled="busy" @click="load(failed === 'initial' ? undefined : failed)">
      {{ words.reload }}
    </button>
  </p>
  <p v-if="blocked" role="alert">{{ words.blocked }}</p>
  <form
    v-for="scope in scopes"
    :key="scope"
    :data-harness="scope"
    @submit.prevent="save(scope)"
    @input="delete states[scope]"
  >
    <SettingsRow
      v-if="scope === 'patterns'"
      :label="words.patterns"
      :note="words.lines"
      setting="harness-patterns"
      scope="all"
    >
      <textarea
        v-model="edits.patterns"
        rows="4"
        spellcheck="false"
        :disabled="busy"
        :aria-invalid="states.patterns === 'invalid'"
      />
    </SettingsRow>
    <HarnessLimits v-else v-model="edits[scope]" :scope="scope" :effective="blocked ? {} : effective" :busy="busy" />
    <p v-if="scope === 'patterns' && showNotice" role="note">
      {{ words.redactionScope }}
    </p>
    <div class="actions">
      <span role="status">{{ status(scope) }}</span>
      <button v-if="states[scope] === 'stale'" type="button" class="button" :disabled="busy" @click="load(scope)">
        {{ words.reload }}
      </button>
      <button type="submit" class="button" :disabled="busy">{{ words.save }}</button>
    </div>
  </form>
</template>

<style scoped>
.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 8px 0;
}
textarea {
  width: 280px;
  max-width: 100%;
  resize: vertical;
  box-sizing: border-box;
}
</style>

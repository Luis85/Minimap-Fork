<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { limitFields, useHarnessSettings } from '../../composables/use-harness-settings'
import SettingsRow from './SettingsRow.vue'

const t = useMessages()
const page = computed(() => t.value.settingsPage)
const words = computed(() => page.value.harness)
const { values, edits, effective, busy, failed, states, load, save } = useHarnessSettings()
const scopes = ['all', 'folder', 'patterns'] as const
const blocked = computed(() => values.value && Object.values(values.value).includes(null))
const status = (scope: (typeof scopes)[number]) => {
  const state = states.value[scope]
  if (!state) return ''
  return state === 'failed' ? page.value.notSaved : words.value[state]
}
</script>

<template>
  <h2 data-setting="harness">{{ words.title }}</h2>
  <p v-if="failed" role="alert">
    {{ page.notLoaded }} <button class="button" type="button" @click="load">{{ words.reload }}</button>
  </p>
  <p v-if="blocked" role="alert">{{ words.blocked }}</p>
  <template v-if="values">
    <template v-for="scope in scopes" :key="scope">
      <form
        v-if="values[scope] !== undefined"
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
        <template v-else>
          <SettingsRow
            v-for="key in limitFields"
            :key="key"
            :label="words[key]"
            :setting="`harness-${scope}-${key}`"
            :scope="scope"
          >
            <span v-if="!blocked && effective[key] !== undefined" class="state"
              >{{ words.effective }} {{ effective[key] }}</span
            >
            <input
              v-model="edits[scope][key]"
              type="number"
              :name="key"
              :disabled="busy"
              :placeholder="page.noLimit"
              :min="key === 'costUSD' ? Number.MIN_VALUE : 1"
              :step="key === 'costUSD' ? 'any' : 1"
            />
          </SettingsRow>
        </template>
        <p v-if="scope === 'patterns' && (values.patterns?.length || edits.patterns)" role="note">
          {{ words.redactionScope }}
        </p>
        <div class="actions">
          <span role="status">{{ status(scope) }}</span>
          <button v-if="states[scope] === 'stale'" type="button" class="button" :disabled="busy" @click="load">
            {{ words.reload }}
          </button>
          <button type="submit" class="button" :disabled="busy">{{ words.save }}</button>
        </div>
      </form>
    </template>
  </template>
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

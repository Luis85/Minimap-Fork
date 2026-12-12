<script setup lang="ts">
import { computed } from 'vue'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useMessages } from '../../composables/use-i18n'
import { sameTarget, targets, type SavePreferences } from '../../../../shared/provider-settings'
import type { ProviderTarget } from '../../../../shared/sessions/provider-offer'
import { providerName } from '../../sessions/session-identity'
const draft = defineModel<SavePreferences>({ required: true })
const store = useProviderSettingsStore()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
function label(target: ProviderTarget) {
  return providerName(target.instanceId, words.value) + ' · ' + words.value[target.kind]
}
const choices = computed(() => store.choices.filter((item) => draft.value.direct || !sameTarget(item, targets.direct)))
</script>
<template>
  <section>
    <h2>{{ words.defaults }}</h2>
    <div class="fields">
      <label class="field"
        ><span class="caption">{{ words.global }}</span>
        <select v-model="draft.primary">
          <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
        </select>
      </label>
      <label class="field"
        ><span class="caption">{{ words.folder }}</span>
        <select v-model="draft.folder">
          <option :value="null">{{ words.inherit }}</option>
          <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
        </select>
      </label>
    </div>
    <label><input v-model="draft.remember" type="checkbox" />{{ words.remember }}</label>
  </section>
</template>
<style scoped src="./provider-preferences.css"></style>

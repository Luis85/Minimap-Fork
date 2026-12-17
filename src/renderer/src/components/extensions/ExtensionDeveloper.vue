<script setup lang="ts">
/**
 * Abschnitt „Entwicklung“ der Liste der Erweiterungen (erweiterungen/06, Q25, Q36; gebaut mit 13): Entwicklermodus
 * und Entwicklungsordner. Aus `SettingsExtensions.vue` herausgelöst, damit deren Vorlage schlicht bleibt.
 */
import { computed, useId } from 'vue'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ developer?: boolean; developerFolder?: string | undefined }>()
const emit = defineEmits<{ 'update:developer': [on: boolean]; chooseFolder: [] }>()

const messages = useMessages()
const t = computed(() => messages.value.extensions)
const headingId = useId()
</script>

<template>
  <section data-origin="developer" :aria-labelledby="headingId">
    <h3 :id="headingId">{{ t.developer.title }}</h3>
    <div class="settings-fields">
      <label class="check"
        ><input
          type="checkbox"
          name="extensions-developer"
          :checked="developer"
          @change="emit('update:developer', ($event.target as HTMLInputElement).checked)"
        />{{ t.developer.mode }}</label
      >
      <div v-if="developer" class="folder">
        <span>{{ t.developer.folder }}</span>
        <code class="path">{{ developerFolder }}</code>
        <button type="button" class="button" @click="emit('chooseFolder')">{{ t.developer.choose }}</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.folder {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}

.folder .path {
  flex: 1;
  min-width: 0;
  color: var(--muted);
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}
</style>

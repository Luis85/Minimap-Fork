<script setup lang="ts">
/** Womit ein neuer Chat auf diesem Gerät beginnt, mit denselben Auswahlen wie unter dem Eingabefeld. */
import { GitBranch } from '@lucide/vue'
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useOffer } from '../../composables/use-offer'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartDefaults } from '../../composables/use-start-defaults'
import FormField from '../ui/FormField.vue'
import ComposerChoice from '../composer/ComposerChoice.vue'
import { chosen } from '../../start/start-choice'
import AccessOption from '../start/AccessOption.vue'
import EffortOption from '../start/EffortOption.vue'
import ModelOption from '../start/ModelOption.vue'

const t = useRemoteText()
const messages = useMessages()
const words = computed(() => messages.value.nativeOptions)
// Anbieter und Modelle gehören zum Rechner; welches Projekt sie nennt, ist gleich.
const { offer } = useOffer({})
const { defaults, change } = useStartDefaults()
const shown = computed(() => {
  const choice = offer.value && chosen(offer.value, defaults.value)
  const provider = offer.value?.providers.find(({ id }) => id === choice?.provider)
  if (!offer.value || !choice || !provider) return undefined
  const efforts = provider.models.find(({ id }) => id === choice.model)?.efforts ?? []
  const folder: 'main' | 'worktree' = choice.folder === 'worktree' ? 'worktree' : 'main'
  return { offer: offer.value, choice, provider, folder, graded: efforts.length > 0 }
})
/** Ein Aufwand gilt nur für sein Modell. */
function changeEffort(effort: string | null): void {
  if (shown.value) change({ provider: shown.value.provider.id, model: shown.value.choice.model, effort })
}
</script>

<template>
  <section v-if="shown" class="px-3">
    <h3 class="m-0 pt-2 pb-2 text-base font-semibold text-highlighted">{{ t.newChats }}</h3>
    <div class="grid grid-cols-2 gap-3 max-[359px]:grid-cols-1">
      <FormField class="col-span-full" :label="words.model">
        <ModelOption :providers="shown.offer.providers" :choice="shown.choice" field @pick="change" />
      </FormField>
      <FormField v-if="shown.graded" :label="words.effort">
        <EffortOption :provider="shown.provider" :choice="shown.choice" field @pick="changeEffort" />
      </FormField>
      <FormField :label="words.access">
        <AccessOption :provider="shown.provider" :choice="shown.choice" field @pick="change({ profile: $event })" />
      </FormField>
      <FormField v-if="shown.offer.worktree" :label="t.folder">
        <ComposerChoice
          :label="t.folder"
          :value="shown.folder"
          :shown="t.folders[shown.folder]"
          field
          @pick="change({ folder: $event === 'worktree' ? 'worktree' : 'main' })"
        >
          <template #icon><GitBranch aria-hidden="true" /></template>
          <option value="main">{{ t.folders.main }}</option>
          <option value="worktree">{{ t.folders.worktree }}</option>
        </ComposerChoice>
      </FormField>
    </div>
  </section>
</template>

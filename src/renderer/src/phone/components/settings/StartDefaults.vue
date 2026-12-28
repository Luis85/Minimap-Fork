<script setup lang="ts">
/**
 * Womit ein neuer Chat auf diesem Gerät beginnt, mit denselben Auswahlen wie unter dem Eingabefeld. Alle Felder stehen
 * vom ersten Bild an da (remote-control/287): erst mit dem zuletzt Bekannten und gesperrt, bis der Rechner antwortet.
 */
import { GitBranch, ShieldCheck } from '@lucide/vue'
import { computed, watch } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useConnection } from '../../composables/use-connection'
import { useKnown } from '../../composables/use-known'
import { useOffer } from '../../composables/use-offer'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartDefaults } from '../../composables/use-start-defaults'
import FormField from '../ui/FormField.vue'
import ComposerChoice from '../composer/ComposerChoice.vue'
import { chosen } from '../../start/start-choice'
import AccessOption from '../start/AccessOption.vue'
import EffortOption from '../start/EffortOption.vue'
import ModelOption from '../start/ModelOption.vue'

/** Steht in einem Feld, das noch keinen Wert hat oder keinen kennt. */
const NOTHING = '–'
const t = useRemoteText()
const messages = useMessages()
const words = computed(() => messages.value.nativeOptions)
const { device } = useConnection()
const known = useKnown()
const { offer, hint } = useOffer({ named: usePhone().projects.name.value || undefined, any: true })
const { defaults, change } = useStartDefaults()
watch(offer, (now) => {
  if (now) known.offer = now
})
const shown = computed(() => {
  const from = offer.value ?? known.offer
  const choice = from && chosen(from, defaults.value)
  const provider = from?.providers.find(({ id }) => id === choice?.provider)
  if (!from || !choice || !provider) return undefined
  const efforts = provider.models.find(({ id }) => id === choice.model)?.efforts ?? []
  return { offer: from, choice, provider, graded: efforts.length > 0 }
})
const folder = computed(() => (shown.value?.choice.folder === 'worktree' ? 'worktree' : 'main'))
const place = computed(() =>
  shown.value
    ? { value: folder.value, shown: t.value.folders[folder.value], disabled: !shown.value.offer.worktree }
    : { value: '', shown: NOTHING, disabled: true }
)
/** Warum die Felder gesperrt sind. */
const why = computed(() => hint.value ?? (shown.value ? undefined : t.value.noProvider))
/** Dass geladen wird, sagt neben den alten Werten nur der Vorleser. */
const quiet = computed(() => !!shown.value && why.value === t.value.loading)
/** Ein Aufwand gilt nur für sein Modell. */
function changeEffort(effort: string | null): void {
  if (shown.value) change({ provider: shown.value.provider.id, model: shown.value.choice.model, effort })
}
</script>

<template>
  <section v-if="device.start" class="px-3" :aria-busy="!offer">
    <div class="flex items-baseline justify-between gap-3 pt-2 pb-2">
      <h3 class="m-0 flex-none text-base font-semibold text-highlighted">{{ t.newChats }}</h3>
      <span class="min-w-0 truncate text-sm text-muted" role="status"
        ><span :class="{ 'visually-hidden': quiet }">{{ why }}</span></span
      >
    </div>
    <fieldset :disabled="!offer" class="m-0 grid min-w-0 grid-cols-2 gap-3 border-0 p-0 max-[359px]:grid-cols-1">
      <FormField class="col-span-full" :label="words.model">
        <ModelOption v-if="shown" :providers="shown.offer.providers" :choice="shown.choice" field @pick="change" />
        <ComposerChoice v-else :label="words.model" value="" :shown="NOTHING" field disabled />
      </FormField>
      <FormField :label="words.effort">
        <EffortOption
          v-if="shown?.graded"
          :provider="shown.provider"
          :choice="shown.choice"
          field
          @pick="changeEffort"
        />
        <ComposerChoice v-else :label="words.effort" value="" :shown="NOTHING" field disabled />
      </FormField>
      <FormField :label="words.access">
        <AccessOption
          v-if="shown"
          :provider="shown.provider"
          :choice="shown.choice"
          field
          @pick="change({ profile: $event })"
        />
        <ComposerChoice v-else :label="words.access" value="" :shown="NOTHING" field disabled
          ><template #icon><ShieldCheck aria-hidden="true" /></template
        ></ComposerChoice>
      </FormField>
      <FormField :label="t.folder">
        <ComposerChoice
          :label="t.folder"
          v-bind="place"
          field
          @pick="change({ folder: $event === 'worktree' ? 'worktree' : 'main' })"
        >
          <template #icon><GitBranch aria-hidden="true" /></template>
          <option value="main">{{ t.folders.main }}</option>
          <option value="worktree">{{ t.folders.worktree }}</option>
        </ComposerChoice>
      </FormField>
    </fieldset>
  </section>
</template>

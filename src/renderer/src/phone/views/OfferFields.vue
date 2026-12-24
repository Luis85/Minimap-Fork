<script setup lang="ts">
/** Arbeitsordner und Anbieter aus dem Angebot des Rechners, darunter, was der gewählte Anbieter zur Wahl stellt. */
import { computed } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { useMessages } from '../../composables/use-i18n'
import { providerShortName } from '../../sessions/session-identity'
import { useRemoteText } from '../composables/use-remote-text'
import { selectValue } from '../select-value'
import type { StartChoice } from '../start-choice'
import ModelFields from './ModelFields.vue'

const props = defineProps<{
  offer: RemoteOffer
  choice: StartChoice | undefined
  /** Im Worktree eines Pull Requests: Der Ordner steht fest. */
  inPull: boolean
}>()
defineEmits<{ pick: [part: Partial<StartChoice>] }>()
const t = useRemoteText()
const messages = useMessages()
const provider = computed(() => props.offer.providers.find(({ id }) => id === props.choice?.provider))
const name = (id: string) => providerShortName(id, messages.value.providerSettings)
/** Anbieter, die sich gerade nicht wählen lassen, mit ihrem Zustand als Wort. */
const missing = computed(() =>
  props.offer.providers.flatMap(({ id, state }) =>
    state === 'ready' ? [] : [`${name(id)} ${t.value.providerState[state]}`]
  )
)
const folderOf = (event: Event): StartChoice['folder'] => (selectValue(event) === 'worktree' ? 'worktree' : 'main')
</script>

<template>
  <label v-if="choice" class="field"
    ><span>{{ t.folder }}</span
    ><select v-if="inPull" disabled>
      <option>{{ t.folders.pull }}</option></select
    ><select v-else :value="choice.folder" @change="$emit('pick', { folder: folderOf($event) })">
      <option value="main">{{ t.folders.main }}</option>
      <option v-if="offer.worktree" value="worktree">{{ t.folders.worktree }}</option>
    </select>
  </label>
  <fieldset v-if="offer.providers.length" class="field">
    <legend>{{ t.provider }}</legend>
    <div class="segmented">
      <button
        v-for="item in offer.providers"
        :key="item.id"
        type="button"
        :aria-pressed="choice?.provider === item.id"
        :disabled="item.state !== 'ready'"
        @click="$emit('pick', { provider: item.id })"
      >
        <NativeProviderMark :provider="item.id" />{{ name(item.id) }}
      </button>
    </div>
    <p v-for="line in missing" :key="line" class="state">{{ line }}</p>
  </fieldset>
  <ModelFields v-if="choice && provider" :provider="provider" :choice="choice" @pick="$emit('pick', $event)" />
</template>

<script setup lang="ts">
/**
 * Der untere Rand mit dem Eingabefeld, an jedem Ort derselbe: Was dort steht, sagt `composer-places.ts`; was zur Wahl
 * steht, gibt der Ort als Slot mit diesem Namen. Ohne das Recht zu starten steht dort der Weg zu den Rechten.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, inject, onBeforeUnmount, provide, shallowRef, ref, watch } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import { composerField } from '../../composables/use-recipient-menu'
import { agentAside, agentDraftKey, type SetAgentAside } from '../../composables/use-agent-draft'
import { usePhone } from '../../composables/use-phone'
import { useComposerAgent } from '../../composables/use-composer-agent'
import AgentRecipient from '../agent-chats/AgentRecipient.vue'
import AgentMessage from './AgentMessage.vue'
import {
  COMPOSER_PLACES,
  composerWords,
  type ComposerAbove,
  type ComposerBelow,
  type ComposerPlaceName,
  type ComposerWords
} from '../../composer/composer-places'
import type { ImageInput } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import TargetChoice from '../target/TargetChoice.vue'
import PhoneComposer from './PhoneComposer.vue'

const props = withDefaults(
  defineProps<{
    at: ComposerPlaceName
    ready: boolean
    freeStart?: boolean
    agentProject?: string | undefined
    members?: InboxContact[] | undefined
    recipient?: InboxContact | undefined
    locked?: boolean
    /** Was hier schreibt, lädt noch. */
    waits?: boolean
    allowed?: boolean
    words?: Partial<ComposerWords> | undefined
    images?: ImageInput | undefined
    imagesWait?: boolean
    interruptible?: boolean
    focused?: boolean
  }>(),
  { allowed: true, words: undefined, images: undefined }
)
const emit = defineEmits<{ recipient: [address: string]; device: []; send: []; interrupt: [] }>()
const slots =
  defineSlots<
    Partial<Record<ComposerAbove | Exclude<ComposerBelow, 'target'> | 'keys' | 'way' | 'toolbar', () => unknown>>
  >()
provide(composerField, shallowRef<HTMLTextAreaElement | null>(null))
const text = defineModel<string>({ required: true })
const t = useRemoteText()
const separate = computed(
  () =>
    ['question', 'talk-question', 'pull-question', 'terminal', 'busy-terminal'].includes(props.at) ||
    !!props.images?.count ||
    !!props.images?.mentions.list.length
)

const { contacts, recipient, direct, pick, reset } = useComposerAgent(
  props,
  () => separate.value,
  (address) => emit('recipient', address)
)
const { drafts } = usePhone().sessions
const setAside: SetAgentAside = () => {
  if (!direct.value) return false
  const key = agentDraftKey(direct.value, recipient.value?.address)
  const shared = !separate.value && !drafts.has(key)
  if (shared && text.value.trim()) drafts.set(key, text.value)
  reset()
  return shared
}
const aside = inject(agentAside, undefined)
if (aside) aside.value = setAside
onBeforeUnmount(() => {
  if (aside?.value === setAside) aside.value = undefined
})
const confirmation = ref('')
function sent(name: string) {
  reset()
  confirmation.value = t.value.chats.people.sentTo(name)
}
watch(
  [text, direct, () => props.at],
  () => {
    confirmation.value = ''
  },
  { flush: 'sync' }
)
const place = computed(() => COMPOSER_PLACES[props.at])
const shown = computed(() => composerWords(props.at, t.value, props.words))
const attachable = computed(() => (place.value.files ? props.images : undefined))
/** Der Weg zu einer laufenden Session; er steht immer vorn. */
const targets = computed(() => place.value.below.some((one) => one === 'target'))
/** Was hier etwas Neues beginnt oder in die Inbox geht, steht fest, solange es unterwegs ist. */
const form = computed(() => props.at === 'form' || targets.value)
const frame = computed(() => ({
  is: form.value ? ('fieldset' as const) : ('div' as const),
  disabled: (form.value && props.locked) || undefined
}))
/** Bei jedem Zeichnen gefragt: Ein Slot kommt oft erst mit der Antwort des Rechners, und das meldet Vue nicht. */
const hasToolbar = () => !!slots.toolbar || contacts.value.length > 0
function parts() {
  const above = place.value.above.filter((one) => slots[one])
  const below = place.value.below.filter((one) => one !== 'target').filter((one) => slots[one])
  return [
    ...(slots.way ? [{ name: 'way', slots: ['way'] } as const] : []),
    ...(above.length ? [{ name: 'place', slots: above } as const] : []),
    ...(form.value || below.length ? [{ name: 'options', slots: below, targets: targets.value } as const] : [])
  ]
}
</script>

<template>
  <ScreenDock v-if="!allowed">
    <p>{{ t.noRight }}</p>
    <UButton color="neutral" variant="outline" @click="$emit('device')">{{ t.toDevice }}</UButton>
  </ScreenDock>
  <ScreenDock v-else-if="direct">
    <p role="status" class="m-0 pb-1 text-sm text-muted empty:hidden">{{ confirmation }}</p>
    <AgentMessage
      :fresh="freeStart"
      :focused="focused"
      :key="direct"
      v-model="text"
      :separate="separate"
      :project="direct"
      :recipient="recipient"
      :contacts="contacts"
      :members="members"
      :locked="!!locked"
      @pick="pick"
      @sent="sent"
    />
  </ScreenDock>
  <ScreenDock v-else v-bind="frame">
    <p role="status" class="m-0 pb-1 text-sm text-muted empty:hidden">{{ confirmation }}</p>
    <slot name="keys" />
    <PhoneComposer
      v-model="text"
      :label="shown.name"
      :placeholder="shown.empty"
      :action="shown.button"
      :labelled="!!shown.button"
      :silent="place.button === 'none'"
      :ready="ready"
      :locked="locked"
      :waits="waits"
      :focused="focused"
      :images="attachable"
      :images-wait="imagesWait"
      :interruptible="interruptible"
      @send="$emit('send')"
      @interrupt="$emit('interrupt')"
    >
      <template v-if="hasToolbar()" #toolbar>
        <slot name="toolbar">
          <AgentRecipient
            :contacts="contacts"
            :members="members"
            :recipient="recipient"
            :fresh="freeStart"
            :standard="!members"
            :disabled="!!locked"
            @pick="pick"
          />
        </slot>
      </template>
      <template v-for="part in parts()" :key="part.name" #[part.name]>
        <TargetChoice v-if="part.targets" />
        <slot v-for="one in part.slots" :key="one" :name="one" />
      </template>
    </PhoneComposer>
  </ScreenDock>
</template>

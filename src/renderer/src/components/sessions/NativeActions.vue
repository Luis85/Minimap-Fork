<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, useTemplateRef } from 'vue'
import { Ellipsis, Monitor, ArrowRightLeft, Users, CalendarClock } from '@lucide/vue'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { Draft } from '../../stores/native-chat'
import type { NativeRow } from '../../sessions/native-timeline'
import { useMessages } from '../../composables/use-i18n'
import { menuKey, menuToggleKey } from '../../menus/menu-keyboard'
import NativePopover from './NativePopover.vue'

const props = defineProps<{
  snapshot: NativeSnapshot
  draft: Draft
  title: string
  rows: NativeRow[]
  texts: Map<string, string>
  cwd?: string | undefined
  disabled: boolean
  capabilities: NativeCapabilities | undefined
}>()
const emit = defineEmits<{ focus: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeActions)
const dialogs = {
  preview: defineAsyncComponent(() => import('./NativePreview.vue')),
  handoff: defineAsyncComponent(() => import('./NativeHandoff.vue')),
  team: defineAsyncComponent(() => import('./NativeTeam.vue')),
  automation: defineAsyncComponent(() => import('./NativeAutomations.vue'))
}
type Choice = keyof typeof dialogs
const choices = [
  { id: 'preview', icon: Monitor },
  { id: 'handoff', icon: ArrowRightLeft },
  { id: 'team', icon: Users },
  { id: 'automation', icon: CalendarClock }
] as const
const trigger = useTemplateRef('trigger')
const list = useTemplateRef('list')
const open = ref(false)
const chosen = ref<Choice>()
const bindings = computed(() => {
  const { capabilities, rows, texts, cwd, ...base } = props
  if (chosen.value === 'handoff') return { ...base, rows, texts, cwd }
  return chosen.value === 'preview' ? { ...base, capabilities } : { ...base, cwd }
})
function toggle(event: MouseEvent | KeyboardEvent) {
  const action = event instanceof KeyboardEvent ? menuToggleKey(event.key) : 'current'
  if (!action) return
  event.preventDefault()
  open.value = !open.value
  void nextTick(() => list.value?.querySelectorAll('button')[action === 'last' ? choices.length - 1 : 0]?.focus())
}
function move(event: KeyboardEvent) {
  const buttons = Array.from(list.value?.querySelectorAll('button') ?? [])
  const action = menuKey(
    event,
    buttons.findIndex((el) => el === document.activeElement),
    buttons.length,
    choices.map(({ id }) => t.value[id])
  )
  if (!action) return
  if (action.kind === 'focus') {
    event.preventDefault()
    buttons[action.index]?.focus()
  } else {
    open.value = false
    trigger.value?.focus()
  }
}
function select(id: Choice) {
  open.value = false
  trigger.value?.focus()
  chosen.value = id
}
function close(focus?: boolean) {
  chosen.value = undefined
  if (focus) void nextTick(() => emit('focus'))
}
</script>
<template>
  <button
    ref="trigger"
    class="button quiet square session-actions"
    type="button"
    :aria-label="t.title"
    :title="t.title"
    :aria-expanded="open"
    aria-haspopup="menu"
    :disabled="disabled"
    @keydown="toggle"
    @click="toggle"
  >
    <Ellipsis :size="16" aria-hidden="true" />
  </button>
  <NativePopover v-if="open && trigger" :anchor="trigger" :width="224" right @dismiss="open = false">
    <div ref="list" role="menu" :aria-label="t.title" @keydown="move">
      <button
        v-for="item in choices"
        :key="item.id"
        class="button quiet session-action"
        type="button"
        role="menuitem"
        :data-action="item.id"
        tabindex="-1"
        @click="select(item.id)"
      >
        <component :is="item.icon" :size="15" aria-hidden="true" />{{ t[item.id] }}
      </button>
    </div>
  </NativePopover>
  <component v-if="chosen" :is="dialogs[chosen]" v-bind="bindings" @close="close" />
</template>
<style scoped>
.session-action {
  display: flex;
  width: 100%;
  justify-content: flex-start;
  padding: 6px 9px;
  min-height: 32px;
  gap: 9px;
  color: var(--text);
  outline-offset: -2px;
  margin-bottom: 2px;
  font-size: var(--text-m);
}
.session-action svg {
  color: var(--muted);
}
</style>

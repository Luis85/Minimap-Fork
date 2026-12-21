<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { Check } from '@lucide/vue'
import { menuKey } from '../../menus/menu-keyboard'
import type { OptionItem, OptionKind } from '../../composables/use-native-options'
import NativePopover from './NativePopover.vue'
import FullConfirmation from './FullConfirmation.vue'
type Group = {
  kind: OptionKind
  title: string
  selected: string
  items: OptionItem[]
  locked: boolean
  hint: string | undefined
  /** Der Eintrag, dessen Wahl auf ihre Bestätigung in seiner Zeile wartet (cli-aufrufe/40). */
  pending?: string | undefined
}
const props = defineProps<{
  anchor: HTMLElement
  groups: Group[]
  last: boolean
  wide: boolean
}>()
const emit = defineEmits<{ select: [kind: OptionKind, key: string]; dismiss: []; confirm: []; cancel: [] }>()
const list = useTemplateRef('list')
// Die Knöpfe einer Bestätigung zählen mit, damit die Pfeiltasten sie erreichen.
const buttons = () => Array.from(list.value?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]') ?? [])
const confirmation = useTemplateRef('confirmation')
function focus(el: HTMLElement | undefined) {
  el?.focus({ preventScroll: true })
  el?.scrollIntoView?.({ block: 'nearest' })
}
onMounted(() => {
  const rows = buttons()
  focus(props.last ? rows.at(-1) : (rows.find((item) => item.getAttribute('aria-checked') === 'true') ?? rows[0]))
})
function keyboard(event: KeyboardEvent) {
  const rows = buttons()
  const action = menuKey(
    event,
    rows.findIndex((item) => item === document.activeElement),
    rows.length,
    rows.map((row) => row.textContent?.trim() ?? '')
  )
  if (!action) return
  if (action.kind === 'leave') {
    props.anchor.focus()
    emit('dismiss')
  } else if (action.kind === 'focus') {
    event.preventDefault()
    focus(rows[action.index])
  }
}
const pendingKey = () => props.groups.find((group) => group.pending)?.pending
// Wartet eine Wahl, geht der Fokus an „Bestätigen“; danach zurück an ihre Zeile.
watch(pendingKey, async (key, before) => {
  await nextTick()
  if (key) return confirmation.value?.[0]?.focus()
  focus(list.value?.querySelector<HTMLElement>(`[data-option="${before}"]`) ?? undefined)
})
function select(group: Group, item: OptionItem) {
  if (group.locked || item.disabled) return
  emit('select', group.kind, item.key)
  props.anchor.focus({ preventScroll: true })
}
</script>
<template>
  <NativePopover
    class="option-popover"
    :right="!wide"
    :width="wide ? 310 : 232"
    :anchor="anchor"
    @dismiss="emit('dismiss')"
  >
    <div ref="list" role="menu" :aria-label="groups[0]?.title" @keydown="keyboard">
      <div v-for="group in groups" :key="group.kind" role="group" :aria-label="group.title">
        <strong><slot v-if="group.kind === 'selection'" />{{ group.title }}</strong>
        <template v-for="item in group.items" :key="item.key">
          <button
            :data-option="item.key"
            type="button"
            class="button quiet"
            role="menuitemradio"
            tabindex="-1"
            :aria-checked="group.selected === item.key"
            :aria-disabled="group.locked || !!item.disabled"
            @click="select(group, item)"
          >
            <span>{{ item.label }}<small v-if="item.detail">{{ item.detail }}</small></span>
            <Check v-if="group.selected === item.key" aria-hidden="true" />
          </button>
          <FullConfirmation
            v-if="group.pending === item.key"
            ref="confirmation"
            :label="item.label"
            item
            @confirm="emit('confirm')"
            @cancel="emit('cancel')"
          />
        </template>
      </div>
      <p v-if="groups[0]?.hint">{{ groups[0].hint }}</p>
    </div>
  </NativePopover>
</template>
<style scoped>
strong,
p,
small {
  display: block;
  color: var(--composer-label);
  font-size: var(--text-s);
  font-weight: 400;
  line-height: 1.45;
}
strong {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 9px 6px;
}
[role='group'] + [role='group'] {
  border-top: 1px solid var(--composer-edge);
  margin-top: 5px;
  padding-top: 5px;
}
p {
  padding: 8px 9px 4px;
  margin: 5px 0 0;
  border-top: 1px solid var(--composer-edge);
}
.button.quiet {
  display: flex;
  width: 100%;
  min-height: 32px;
  justify-content: space-between;
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: left;
  padding: 6px 8px;
  color: var(--text);
  line-height: 1.4;
  outline-offset: -2px;
}
.button[aria-checked='true'] {
  background: var(--selected);
}
.button[aria-disabled='false']:hover {
  background: var(--hover);
}
small {
  margin-top: 2px;
}
.button svg {
  flex: none;
  width: 16px;
  height: 16px;
}
</style>

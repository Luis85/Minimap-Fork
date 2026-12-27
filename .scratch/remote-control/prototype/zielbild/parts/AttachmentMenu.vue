<script setup lang="ts">
/** Zwei Wege am Plus (243). Das native Popover überlagert den Verlauf, ohne das Feld zu vergrößern. */
import { nextTick, useId, useTemplateRef } from 'vue'
import type { ImageInput } from '../../../../../src/renderer/src/phone/composables/use-images'
import { say } from '../store'

const props = defineProps<{ images?: ImageInput | undefined }>()
const id = useId()
const menu = useTemplateRef<HTMLElement>('menu')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const picker = useTemplateRef<HTMLInputElement>('picker')
const clipboard = navigator.clipboard
const field = () => trigger.value?.form?.querySelector('textarea')

function position() {
  const box = trigger.value?.getBoundingClientRect()
  if (!menu.value || !box) return
  menu.value.style.left = Math.max(8, Math.min(box.left, innerWidth - 244)) + 'px'
  menu.value.style.bottom = Math.max(8, innerHeight - box.top + 6) + 'px'
  menu.value.style.maxHeight = Math.max(44, box.top - 14) + 'px'
}
function select() {
  menu.value?.hidePopover()
  picker.value?.click()
}
async function pick() {
  const files = [...(picker.value?.files ?? [])]
  if (picker.value) picker.value.value = ''
  if (files.length) await props.images?.add(files)
  field()?.focus()
}
async function paste() {
  menu.value?.hidePopover()
  const input = field()
  if (!input || !clipboard) return
  try {
    const items = clipboard.read ? await clipboard.read() : []
    const plain = items.find((item) => item.types.includes('text/plain'))
    const text = plain ? await (await plain.getType('text/plain')).text() : !items.length ? await clipboard.readText() : ''
    if (!input.isConnected) return
    if (text) {
      const room = input.maxLength - input.value.length + input.selectionEnd - input.selectionStart
      if (text.length > room) return say('Der Text ist zu lang. Füge einen kürzeren Ausschnitt ein.')
      input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    } else {
      const pictures = items.flatMap((item) =>
        item.types.filter((type) => type.startsWith('image/')).map((type) => item.getType(type))
      )
      if (!props.images || !pictures.length) return say('Hier lässt sich nur Text einfügen.')
      await props.images.add(await Promise.all(pictures))
    }
    await nextTick()
    input.focus()
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotAllowedError')) say('Einfügen geht hier über das Textfeld.')
  }
}
</script>

<template>
  <button
    ref="trigger"
    class="attach-button"
    type="button"
    aria-label="Anhängen"
    :popovertarget="id"
    @mousedown.prevent
    @click="position"
  >
    <UIcon name="i-lucide-plus" class="size-[22px]" />
  </button>
  <input ref="picker" hidden multiple type="file" @change="pick" />
  <div :id="id" ref="menu" popover="auto" class="attachment-menu" @mousedown.prevent>
    <p v-if="images?.full">Fünf Anhänge sind das Maximum. Entferne zuerst einen.</p>
    <template v-else>
      <button v-if="clipboard && ('read' in clipboard || 'readText' in clipboard)" type="button" @click="paste">
        <UIcon name="i-lucide-clipboard-paste" class="size-5" />Einfügen
      </button>
      <button v-if="images" type="button" @click="select"><UIcon name="i-lucide-paperclip" class="size-5" />Foto oder Datei</button>
      <p v-else>Dieses Feld nimmt nur Text an.</p>
    </template>
  </div>
</template>

<style scoped>
.attachment-menu {
  position: fixed;
  inset: auto;
  margin: 0;
  width: min(236px, calc(100vw - 16px));
  overflow: auto;
  background: var(--ui-bg-elevated);
  border: 1px solid var(--ui-border-accented);
  border-radius: 16px;
  color: var(--ui-text);
  padding: 4px;
}
.attachment-menu :is(button, p) {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  width: 100%;
  padding: 8px 12px;
  border-radius: 12px;
}
.attachment-menu button:is(:hover, :focus-visible) {
  background: var(--ui-bg-accented);
}
</style>

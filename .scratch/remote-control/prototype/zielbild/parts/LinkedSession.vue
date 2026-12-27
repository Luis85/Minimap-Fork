<script setup lang="ts">
/** Zwei Zeilen über dem unveränderten Feld. Das Ziel bleibt auch bei einem Fehler gebunden. */
import { computed, onMounted, onBeforeUnmount, useTemplateRef, ref } from 'vue'
import { titleFrom, type Chat } from '../data'
import { openLinked, postChat, projectName, s } from '../store'
import { chatWord } from './words'
import MessageBox from './MessageBox.vue'

const props = defineProps<{ chat: Chat }>()
const active = computed(() => s.projects.some((p) => p.id === props.chat.project && p.open) && !props.chat.archived)
const blocked = computed(() => {
  const chat = props.chat
  if (chat.archived) return 'Archiviert. Text bleibt hier.'
  if (!active.value) return 'Projekt geschlossen. Text bleibt hier.'
  if (s.is.offline) return 'Getrennt. Text bleibt hier.'
  if (chat.status === 'ended' || chat.readOnly) return 'Nimmt keine Nachrichten an.'
  if (chat.request || chat.status === 'needs-you')
    return chat.request?.kind === 'approval' ? 'Freigabe im Chat öffnen' : 'Im Chat antworten'
})
const last = computed(() => {
  const chat = props.chat
  if (blocked.value) return blocked.value
  if (chat.queued?.length) return 'Wartet · ' + chat.queued.at(-1)
  const message = chat.messages.findLast((entry) => entry.from !== 'tool')
  return message ? (message.from === 'me' ? 'Du · ' : '') + message.text : chat.gist
})
// Zwei kurze Vorschauen. Der vollständige Wortlaut bleibt über den Namen und im Chat verfügbar.
const destination = computed(() => props.chat.title + ' · ' + projectName(props.chat.project))
function excerpt(key: string, words: () => string) {
  const box = useTemplateRef<HTMLElement>(key)
  const width = ref(0)
  const watchSize = new ResizeObserver(([entry]) => {
    width.value = entry?.contentRect.width ?? 0
  })
  onMounted(() => {
    if (box.value) watchSize.observe(box.value)
  })
  onBeforeUnmount(() => watchSize.disconnect())
  return computed(() => {
    const source = words().replace(/\s+/g, ' ')
    const node = box.value
    if (!node || !width.value) return ''
    const ctx = document.createElement('canvas').getContext('2d')
    if (!ctx) return titleFrom(source, 12)
    const style = getComputedStyle(node)
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    let min = 3,
      max = Math.min(source.length, 180)
    while (min < max) {
      const n = Math.ceil((min + max) / 2)
      if (ctx.measureText(titleFrom(source, n)).width <= width.value - 1) min = n
      else max = n - 1
    }
    return titleFrom(source, min)
  })
}
const recipient = excerpt('to', () => destination.value)
const summary = excerpt('line', () => last.value)
</script>
<template>
  <MessageBox
    :place="chat.id"
    :label="chat.status === 'running' ? 'Nächste Nachricht' : 'Nachricht'"
    attach
    :wait="chat.status === 'running'"
    :blocked="blocked"
    @send="postChat(chat, $event)"
  >
    <template #above>
      <div class="mb-1 flex items-center gap-1">
        <UButton
          type="button"
          variant="ghost"
          color="neutral"
          class="min-w-0 flex-1 justify-start px-2 text-left"
          :aria-description="
            [destination === recipient ? '' : destination, last === summary ? '' : last].filter(Boolean).join(' · ') || undefined
          "
          :title="destination + ' · ' + last"
          :disabled="!active"
          @click="openLinked"
        >
          <span class="block min-w-0 flex-1 text-sm">
            <span class="flex items-center gap-1 max-[18rem]:flex-wrap">
              <span class="sr-only">Schreiben an </span>
              <strong ref="to" class="block min-w-0 flex-1 truncate max-[18rem]:hidden">{{ recipient }}</strong>
              <strong class="hidden whitespace-normal wrap-anywhere max-[18rem]:block">{{ destination }}</strong>
              <span class="ml-auto shrink-0 text-muted">{{ chatWord(chat).label }}</span>
            </span>
            <span
              ref="line"
              class="block truncate font-normal"
              :class="blocked ? 'text-warning' : 'text-muted'"
              aria-live="polite"
              >{{ summary }}</span
            >
          </span>
        </UButton>
        <UButton
          icon="i-lucide-x"
          square
          color="neutral"
          variant="ghost"
          aria-label="Verknüpfung lösen"
          @click="s.target = undefined"
        />
      </div>
    </template>
  </MessageBox>
</template>

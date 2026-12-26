<script setup lang="ts">
/** Eine Session als Zeile, überall gleich: Titel, was sie gerade will, Projekt, ihr Pull Request, Ort und wie lange sie ruht. */
import { computed, useTemplateRef } from 'vue'
import { Lock, Split } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import NativeProviderMark from '../../../components/sessions/NativeProviderMark.vue'
import { statusClass } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import { pullNumber } from '../../pulls/pull-words'
import { stateWord, waitingText } from '../../sessions/row-words'
import { isReadOnly } from '../../sessions/session-groups'
import AgeWord from '../ui/AgeWord.vue'

const props = defineProps<{
  row: RemoteRow
  selected?: boolean
  /** Die Zeile nennt den Status selbst, weil ihn keine Überschrift nennt. */
  stated?: boolean
  /** Das nennt schon die Überschrift oder die Ansicht. */
  without?: readonly ('project' | 'pull')[]
  /** Der Titel des Chats, aus dem dieser abzweigte, wenn sie unter ihm steht. */
  origin?: string
}>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
useRowFocus(useTemplateRef('button'), () => props.row.id)
const locked = computed(() => isReadOnly(props.row))
const word = computed(() => stateWord(props.row, t.value))
/** Der Chat selbst ist der Normalfall und braucht kein Wort. */
const place = computed(() => {
  const { idea, place: where } = props.row
  if (idea) return t.value.idea.one
  return where && where !== 'chat' ? t.value.place[where] : undefined
})
const waiting = computed(() => waitingText(props.row, t.value))
</script>

<template>
  <button ref="button" type="button" class="row-button" :aria-current="selected || undefined" @click="$emit('open')">
    <span class="row-title"
      ><Split v-if="origin !== undefined" class="split" :size="14" role="img" :aria-label="t.tree.of(origin)" />{{
        row.title
      }}</span
    >
    <span v-if="waiting" class="waiting">{{ waiting }}</span>
    <span class="row-meta">
      <span v-if="stated" class="status-label" :class="statusClass(row.status)"
        ><span class="status-dot" /><span class="status-word">{{ word }}</span></span
      >
      <span class="word"
        ><NativeProviderMark :provider="row.provider" /><template v-if="!without?.includes('project')">{{
          row.project
        }}</template></span
      >
      <span v-if="!without?.includes('pull') && row.pull?.number !== undefined">{{ pullNumber(row.pull) }}</span>
      <span v-if="place || locked" class="word"
        ><Lock v-if="locked" :size="13" role="img" :aria-label="t.readOnly" />{{ place }}</span
      >
      <AgeWord v-if="row.quietMs !== undefined" class="age" :ms="row.quietMs" />
    </span>
  </button>
</template>

<style scoped>
.split {
  margin-right: 6px;
  color: var(--muted);
  vertical-align: -1px;
}

.waiting {
  display: -webkit-box;
  margin-top: 2px;
  overflow: hidden;
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>

<script setup lang="ts">
/** Ein Chat in der Mindmap: sein Titel, was er zuletzt sagte oder fragt, und sein Stand oder sein Pull Request. */
import { computed } from 'vue'
import { Check, GitPullRequest, PenLine } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber } from '../../pulls/pull-words'
import { stateWord, waitingText } from '../../sessions/row-words'
import { chatLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  row: RemoteRow
  /** Die Chats, aus denen er entstand; die Linien der Karte sagen es nur den Augen. */
  from: string[]
  /** Ihm gilt das Eingabefeld. */
  here: boolean
  /** Was er sagt, seit ihm von der Karte aus geschrieben wurde. */
  told: string | undefined
  /** Ob er zur Auswahl gehört; ohne Angabe wird gerade nicht ausgewählt. */
  picked: boolean | undefined
}>()
defineEmits<{ tap: [] }>()
const t = useRemoteText()
const core = computed(() => waitingText(props.row, t.value) ?? props.told ?? props.row.gist)
/** Beim Zusammenführen zählt nur, was dafür gewählt ist. */
const active = computed(() => props.here && props.picked === undefined)
const pull = computed(() => (props.row.pull?.number === undefined ? undefined : pullNumber(props.row.pull)))
/** Ruht der Chat, sagt sein Pull Request mehr als „frei“. */
const stated = computed(() => !pull.value || props.row.status !== 'free')
</script>

<template>
  <button
    type="button"
    data-slot="node"
    class="node absolute m-4 flex cursor-pointer flex-col gap-1 rounded-xl border-2 border-solid bg-elevated px-3 py-2 text-left text-default"
    :class="(picked ?? here) ? 'border-primary' : 'border-default'"
    :aria-current="active || undefined"
    :aria-pressed="picked"
    @click="$emit('tap')"
  >
    <span class="flex items-start gap-2">
      <span class="line-clamp-2 flex-1 text-sm leading-tight font-semibold wrap-anywhere text-highlighted">{{
        row.title
      }}</span>
      <span
        v-if="active"
        data-slot="active"
        class="grid size-5 flex-none place-items-center rounded-full bg-primary text-inverted"
        ><PenLine class="size-3" aria-hidden="true"
      /></span>
    </span>
    <span v-if="core" class="line-clamp-2 text-xs leading-tight wrap-anywhere text-muted">{{ core }}</span>
    <span class="mt-auto flex items-center justify-between gap-2 text-xs whitespace-nowrap">
      <StateWord v-if="stated" class="text-xs" :look="chatLooks[row.status]" :text="stateWord(row, t)" />
      <span v-if="pull" class="inline-flex items-center gap-1"
        ><GitPullRequest class="size-3.5" aria-hidden="true" />{{ pull }}</span
      >
      <span
        v-if="picked !== undefined"
        class="grid size-5 flex-none place-items-center rounded-full border border-solid"
        :class="picked ? 'border-primary bg-primary text-inverted' : 'border-accented'"
        ><Check v-if="picked" class="size-3.5" aria-hidden="true"
      /></span>
    </span>
    <span v-if="active" class="sr-only">{{ t.tree.active }}</span>
    <span v-for="title in from" :key="title" class="sr-only">{{ t.tree.from(title) }}</span>
  </button>
</template>

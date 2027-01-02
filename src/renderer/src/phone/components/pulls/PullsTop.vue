<script setup lang="ts">
/** Der Kopf des Backlogs: das Projekt, was anderswo wartet und die Aktionen der gewählten Ansicht. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronsDownUp, ChevronsUpDown, Lightbulb, RefreshCw } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTurning } from '../../composables/use-turning'
import { createRow, useRowFocus } from '../../composables/use-view-focus'
import type { foldState } from '../../tree-list'
import ScreenTop from '../frame/ScreenTop.vue'

const props = defineProps<{
  /** Das gewählte Projekt; leer: alle. */
  chosen: string | undefined
  /** So viele warten in anderen Projekten auf dich. */
  elsewhere: number
  /** Ohne Baum (`none`) gibt es nichts zuzuklappen; der Knopf behält seinen Platz. */
  folded: ReturnType<typeof foldState>
  /** Beim Lesen der Roadmap führt der Knopf direkt zu ihrer Datei. */
  roadmap?: { loading: boolean; canReload: boolean } | undefined
}>()
const emit = defineEmits<{ fold: []; reload: [] }>()
const { navigation, backlog } = usePhone()
/** `syncing`: Der Abgleich, den jemand hier verlangte, läuft. */
const { syncing, loading, failed } = backlog
const t = useRemoteText()
const messages = usePrMessages()
const { online } = useConnection()
/** Auch das Laden von selbst kündigt den neuen Stand an; Vorleser hören nur den verlangten Abgleich. */
const turning = useTurning(
  () => props.roadmap?.loading ?? (syncing.value || loading.value),
  () => !online.value || (!props.roadmap && failed.value && !loading.value)
)
const busy = computed(() => props.roadmap?.loading ?? syncing.value)
const refreshable = computed(() => online.value && !busy.value && (props.roadmap?.canReload ?? true))
const create = useTemplateRef<{ $el: HTMLElement }>('create')
useRowFocus(
  computed(() => create.value?.$el ?? null),
  () => createRow
)
const toggle = computed(() => {
  const { unfold, foldAll } = t.value.pulls
  return props.folded === 'shut' ? { icon: ChevronsUpDown, word: unfold } : { icon: ChevronsDownUp, word: foldAll }
})
function refresh(): void {
  if (props.roadmap) emit('reload')
  else void backlog.sync()
}
</script>

<template>
  <ScreenTop :title="chosen || t.tabs.pulls" root>
    <!-- Was woanders wartet, bleibt ganz lesbar: Auf schmalem Schirm weicht ihm der Name des Reiters. -->
    <span v-if="chosen" :class="{ 'max-[379px]:hidden': elsewhere }">{{ t.tabs.pulls }}</span>
    <span v-if="elsewhere" class="min-w-0 shrink truncate font-semibold text-warning">{{
      t.elsewhere(elsewhere)
    }}</span>
    <template #end>
      <UButton
        v-if="!roadmap"
        :icon="toggle.icon"
        color="neutral"
        variant="ghost"
        square
        :aria-label="toggle.word"
        :disabled="folded === 'none'"
        @click="$emit('fold')"
      />
      <UButton
        :icon="RefreshCw"
        color="neutral"
        variant="ghost"
        square
        :ui="{ leadingIcon: turning ? 'motion-safe:animate-spin motion-reduce:opacity-50' : '' }"
        :aria-label="roadmap ? t.pulls.roadmap.reload : messages.pullRequests.sync(undefined)"
        :aria-busy="busy"
        :disabled="!refreshable"
        @click="refresh"
      />
      <UButton
        v-if="!roadmap"
        ref="create"
        :icon="Lightbulb"
        color="neutral"
        variant="ghost"
        square
        :aria-label="t.newIdea"
        :disabled="!online"
        @click="navigation.go({ tab: 'pulls', form: true, idea: true })"
      />
    </template>
  </ScreenTop>
</template>

<script setup lang="ts">
/** „Mehr“ in C3. Die häufigsten Aktionen stehen vor den Änderungen am Chat (260). */
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { Chat } from '../data'
import { back, go, openTab, pathTo, pullName, pullOf, s, say, swap } from '../store'
import { firstChat, revision } from '../first-project'
import RowButton from './RowButton.vue'
import { pullWord } from './words'

const props = defineProps<{ chat: Chat }>()
const pull = computed(() => pullOf(props.chat.pull))
const descendants = computed(() =>
  s.chats.filter((other) => other !== props.chat && !other.archived && pathTo(other.id).some((item) => item.id === props.chat.id))
)
const mayEdit = computed(() => s.is.canApprove && !props.chat.archived && !props.chat.readOnly && !props.chat.terminal)
const reason = computed(() => {
  if (s.is.offline) return 'Getrennt. Änderungen sind erst mit Verbindung möglich.'
  if (s.first && [firstChat, revision.value?.chat].includes(props.chat.id))
    return 'Dieses Gespräch belegt die Entscheidung im laufenden Beispiel.'
  if (props.chat.status === 'running') return 'Warte mit dem Archivieren auf das Ende des Laufs.'
  if (props.chat.request) return 'Beantworte vor dem Archivieren die offene Anfrage.'
  if (descendants.value.some((one) => one.status === 'running' || one.status === 'needs-you'))
    return 'Ein Zweig arbeitet noch oder braucht deine Antwort. Öffne den Pfad, um ihn zu finden.'
  if ([props.chat, ...descendants.value].some((one) => one.queued?.length || one.messages.some((item) => item.pending)))
    return 'In diesem Gespräch warten noch Nachrichten.'
  return ''
})
const mode = ref<'menu' | 'name' | 'archive'>('menu')
const title = ref(props.chat.title)
const area = useTemplateRef<HTMLElement>('area')

async function show(next: typeof mode.value) {
  mode.value = next
  await nextTick()
  area.value?.querySelector<HTMLElement>('input, [data-initial]')?.focus()
}
function rename() {
  if (!title.value.trim() || !mayEdit.value || s.is.offline) return
  props.chat.title = title.value.trim()
  back()
  say('Name geändert')
}
function archive() {
  if (!mayEdit.value || reason.value) return
  const family = [props.chat, ...descendants.value]
  for (const one of family) one.archived = true
  s.mapPick = s.mapPick?.filter((id) => !family.some((one) => one.id === id))
  s.mapFocus = props.chat.id
  s.mapView = undefined
  s.last = undefined
  openTab('C1')
  say('Archiviert')
}
function map() {
  s.mapFocus = props.chat.id
  s.mapView = undefined
  swap('C2')
}
</script>

<template>
  <div ref="area" class="grid min-w-0 gap-1">
    <template v-if="mode === 'menu'">
      <RowButton
        v-if="pull && !s.is.noBacklog && !(s.is.noGit && pull.number)"
        :title="pullName(pull) + ' · ' + pull.title"
        icon="i-lucide-git-pull-request"
        @click="go('B2', pull.id)"
      >
        Arbeitsstand · {{ pullWord(pull).label }}
      </RowButton>
      <UButton block color="neutral" variant="ghost" icon="i-lucide-route" class="!justify-start" @click="swap('C6', chat.id)"
        >Pfad · wie es dazu kam</UButton
      >
      <UButton block color="neutral" variant="ghost" icon="i-lucide-workflow" class="!justify-start" @click="map"
        >Auf Karte zeigen</UButton
      >
      <UButton block color="neutral" variant="ghost" icon="i-lucide-megaphone" class="!justify-start" @click="swap('F1')"
        >Feedback zu Minimap</UButton
      >
      <template v-if="mayEdit">
        <UButton
          block
          color="neutral"
          variant="ghost"
          icon="i-lucide-pencil"
          class="!justify-start"
          :disabled="s.is.offline"
          @click="show('name')"
          >Umbenennen</UButton
        >
        <div class="px-3"><USwitch v-model="chat.wake" :disabled="s.is.offline" label="Bei Änderung wecken" /></div>
        <p v-if="chat.wake" class="px-3 pb-2 text-sm text-muted">
          Bei einer Änderung im Arbeitsordner bekommt der Chat eine Nachricht von dir.
        </p>
        <div class="mt-1 border-t border-default pt-1">
          <UButton
            block
            color="error"
            variant="ghost"
            icon="i-lucide-archive"
            class="!justify-start"
            :disabled="!!reason"
            @click="show('archive')"
            >Archivieren</UButton
          >
          <p v-if="reason" class="px-3 text-sm text-muted">{{ reason }}</p>
        </div>
      </template>
    </template>
    <form v-else-if="mode === 'name'" class="grid gap-3" @submit.prevent="rename">
      <UFormField label="Name" :error="title.trim() ? undefined : 'Gib dem Chat einen Namen.'">
        <UInput v-model="title" class="w-full" />
      </UFormField>
      <UButton type="submit" block :disabled="!title.trim() || s.is.offline || !mayEdit">Sichern</UButton>
      <UButton color="neutral" variant="outline" block @click="back">Abbrechen</UButton>
    </form>
    <template v-else>
      <p class="mb-2">
        Der Chat
        {{ descendants.length ? 'mit ' + descendants.length + (descendants.length === 1 ? ' Zweig' : ' Zweigen') : '' }}
        verschwindet aus der Liste. Auf der Karte bleibt der Verlauf lesbar. Dort kannst du ihn wiederherstellen.
      </p>
      <UButton data-initial color="neutral" variant="outline" block @click="back">Abbrechen</UButton>
      <UButton block color="error" :disabled="!!reason || !mayEdit" @click="archive">Archivieren</UButton>
    </template>
  </div>
</template>

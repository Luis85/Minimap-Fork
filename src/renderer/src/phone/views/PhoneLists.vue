<script setup lang="ts">
/** Der gewählte Reiter: Chats, Backlog oder Einstellungen. Breit steht er links, auf dem Handy verdeckt ihn das Geöffnete. */
import type { RemoteRow } from '../../../../shared/remote'
import type { usePulls } from '../composables/use-pulls'
import type { Route, Tab } from '../route'
import NoticeLine from './NoticeLine.vue'
import PullList from './PullList.vue'
import SessionList from './SessionList.vue'
import SettingsView from './SettingsView.vue'

defineProps<{
  tab: Tab
  /** Was gerade geschah oder schiefging. */
  notice: string | undefined
  /** Fehlt, bis die erste Liste da ist. */
  sessions: RemoteRow[] | undefined
  /** Ihre Liste ließ sich nicht lesen. */
  unread: boolean
  pulls: Pick<ReturnType<typeof usePulls>, 'list' | 'filter' | 'choose' | 'failed' | 'syncing' | 'sync' | 'refresh'>
  /** Die Kennung des Geöffneten. */
  selected: string | undefined
  installed: boolean
  needsHelp: boolean
}>()
defineEmits<{ go: [next: Route]; install: []; retry: [] }>()
/** Das Eingabefeld darunter. */
defineSlots<{ default(): unknown }>()
/** Das gewählte Projekt, dasselbe für Sessions und Backlog. */
const project = defineModel<string>('project', { required: true })
</script>

<template>
  <div class="master">
    <NoticeLine :text="notice" />
    <SessionList
      v-if="tab === 'chats'"
      v-model:project="project"
      :rows="sessions"
      :failed="unread"
      @retry="$emit('retry')"
      :selected="selected"
      @open="$emit('go', { tab: 'chats', session: $event })"
      @map="$emit('go', { tab: 'chats', session: $event, map: true })"
      @device="$emit('go', { tab: 'device' })"
    />
    <PullList
      v-else-if="tab === 'pulls'"
      v-model:project="project"
      :filter="pulls.filter.value"
      :list="pulls.list.value"
      :failed="pulls.failed.value"
      :selected="selected"
      :syncing="pulls.syncing.value"
      @open="$emit('go', { tab: 'pulls', pull: $event })"
      @create="$emit('go', { tab: 'pulls', form: true, idea: true })"
      @update:filter="pulls.choose"
      @sync="pulls.sync"
      @retry="pulls.refresh"
    />
    <SettingsView v-else :installed="installed" :needs-help="needsHelp" @install="$emit('install')" />
    <slot />
  </div>
</template>

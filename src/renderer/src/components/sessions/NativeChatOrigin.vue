<script setup lang="ts">
/** Wie der Hauptchat und was aus ihm abzweigte zueinander führen (remote-control/38): dort die Anzahl mit Menü, hier der Weg zurück. */
import { computed, useTemplateRef } from 'vue'
import type { Session } from '../../../../shared/session'
import { useMainChat } from '../../composables/use-main-chat'
import { useMessages } from '../../composables/use-i18n'
import { useButtonMenu } from '../../composables/use-button-menu'
import type { MenuItem } from '../../menus/menu-items'
import { sessionStatusWord, titleOf } from '../../sessions/status'
import AppIcon from '../ui/AppIcon.vue'
import ContextMenu from '../ui/ContextMenu.vue'

defineProps<{ session: Session | undefined }>()
const t = useMessages()
const { branches, open, openSession } = useMainChat()
const button = useTemplateRef('button')
const { at, toggle, close } = useButtonMenu(button)
const label = computed(() => t.value.sidebar.mainChat.branches(branches.value.length))
const items = computed<MenuItem[]>(() =>
  branches.value.map((session) => ({
    id: `branch-${session.id}`,
    label: [titleOf(session), session.status && sessionStatusWord(session.status)].filter(Boolean).join(' · '),
    run: () => openSession(session)
  }))
)
</script>

<template>
  <button v-if="session?.fromMain" type="button" class="button quiet small origin" @click="open">
    <AppIcon name="chat" />{{ t.sidebar.mainChat.from }}
  </button>
  <template v-else-if="session?.main && branches.length">
    <button
      ref="button"
      type="button"
      class="button quiet small origin"
      :aria-label="label"
      :title="label"
      aria-haspopup="menu"
      :aria-expanded="!!at"
      @pointerdown.stop
      @click="toggle"
    >
      <AppIcon name="branch" />{{ branches.length }}
    </button>
    <Teleport to="body">
      <ContextMenu v-if="at" :items="items" :x="at.x" :y="at.y" :label="label" @close="close" />
    </Teleport>
  </template>
</template>

<style scoped>
.origin {
  flex: none;
}
</style>

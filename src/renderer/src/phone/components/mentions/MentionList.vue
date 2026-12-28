<script setup lang="ts">
/** Die gewählten Einträge am Eingabefeld (remote-control/246), jeder mit Zeichen, Titel und einem Knopf zum Entfernen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import type { MentionInput } from '../../composables/use-mentions'
import type { Mention } from '../../mentions-store'
import { mentionKey } from '../../../../../shared/remote/mentions'
import { useRemoteText } from '../../composables/use-remote-text'
import MentionIcon from './MentionIcon.vue'

const props = defineProps<{ mentions: MentionInput; locked: boolean }>()
const emit = defineEmits<{ emptied: [] }>()
const t = useRemoteText()
/** Der Knopf verschwindet mit seinem Eintrag: Der Fokus geht ins Textfeld. */
function remove(one: Mention): void {
  props.mentions.remove(one)
  emit('emptied')
}
</script>

<template>
  <ul class="mentions">
    <li v-for="one in mentions.list" :key="mentionKey(one)">
      <MentionIcon :kind="one.kind" />
      <span class="visually-hidden">{{ t.mentions.kinds[one.kind] }}</span>
      <span class="truncate">{{ one.title }}</span>
      <span v-if="mentions.foreign(one)" class="gone">{{ t.mentions.view.foreign }}</span>
      <span v-if="one.gone" class="gone">{{ t.mentions.gone }}</span>
      <UButton
        class="flex-none"
        square
        :icon="X"
        color="neutral"
        variant="ghost"
        :aria-label="t.mentions.remove(one.title)"
        :disabled="locked"
        @mousedown.prevent
        @click="remove(one)"
      />
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: grid;
  gap: 4px;
  min-width: 0;
  max-height: min(180px, 24dvh);
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

li {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding-left: 10px;
  font-size: var(--text-m);
  background: var(--composer-control);
  border-radius: var(--radius-m);
}

li > svg {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.truncate {
  flex: 1;
  min-width: 0;
}

.gone {
  flex: none;
  color: var(--amber);
  font-weight: 600;
}
</style>

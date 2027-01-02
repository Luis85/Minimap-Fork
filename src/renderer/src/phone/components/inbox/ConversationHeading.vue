<script setup lang="ts">
import InboxState from '../inbox/InboxState.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { Archive } from '@lucide/vue'
import ScreenTop from '../frame/ScreenTop.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
defineProps<{ row: RemoteInboxRow; context: string; allowed: boolean; locked: boolean }>()
defineEmits<{ back: []; archive: [] }>()
const t = useRemoteText()
</script>
<template>
  <ScreenTop :title="row.primary ? t.chats.people.main : row.title" long @back="$emit('back')">
    <span role="status" class="min-w-0 truncate"><InboxState :row="row">{{ context }}</InboxState></span>
    <template #end>
      <UButton
        v-if="allowed && !row.primary"
        square
        :icon="Archive"
        color="neutral"
        variant="ghost"
        :aria-label="t.inbox.archiveIt"
        :disabled="locked"
        @click="$emit('archive')"
      />
    </template>
  </ScreenTop>
</template>

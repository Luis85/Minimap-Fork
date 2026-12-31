<script setup lang="ts">
import { computed } from 'vue'
import { UserRoundCog } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'
import UButton from '@nuxt/ui/components/Button.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
defineProps<{ agent: InboxContact; archive?: boolean; note: string }>()
defineEmits<{ back: []; profile: [] }>()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
</script>
<template>
  <ScreenTop :title="archive ? t.inbox.archive : agent.name" @back="$emit('back')">
    <span class="truncate">{{ note }}</span>
    <template #end
      ><slot /><UButton
        v-if="!archive"
        square
        :icon="UserRoundCog"
        variant="ghost"
        color="neutral"
        :aria-label="words.profile"
        @click="$emit('profile')"
    /></template>
  </ScreenTop>
</template>

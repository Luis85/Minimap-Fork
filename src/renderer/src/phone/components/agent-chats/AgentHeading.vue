<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import UButton from '@nuxt/ui/components/Button.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import AgentPortrait from './AgentPortrait.vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
defineProps<{ agent: InboxContact; archive?: boolean; note: string }>()
defineEmits<{ back: [] }>()
const profile = ref(false)
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
</script>
<template>
  <ScreenTop :title="archive ? t.inbox.archive : agent.name" @back="$emit('back')">
    <span class="truncate">{{ note }}</span>
    <template #end
      ><slot /><UButton variant="ghost" color="neutral" :aria-label="words.profile" @click="profile = !profile"
        ><AgentPortrait :address="agent.address" :name="agent.name" small /></UButton
    ></template>
  </ScreenTop>
  <p v-if="profile" class="mx-4 my-2 text-sm wrap-anywhere">
    {{ agent.name }} · {{ agent.address }} · {{ agent.role }}
  </p>
</template>

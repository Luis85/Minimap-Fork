<script setup lang="ts">
/** Mehrere Gespräche ohne Agenten auf einmal an diesen hängen (remote-control/535). */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, shallowRef } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import type { NotAssigned } from '../../api/session-agents'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import type { ChatProject } from '../../inbox/agent-chats'
import { stateWord } from '../../sessions/row-words'
import BottomSheet from '../frame/BottomSheet.vue'
import AgeWord from '../ui/AgeWord.vue'

const props = defineProps<{ project: ChatProject; agent: InboxContact }>()
/** `done`: So viele gehören jetzt zu ihm. */
const emit = defineEmits<{ close: []; done: [count: number] }>()
const { owners } = usePhone()
const { underway } = owners
const { online } = useConnection()
const t = useRemoteText()
const query = ref('')
const problem = shallowRef<NotAssigned>()
const chosen = ref<string[]>([])
const free = computed(() => owners.treesWith(props.project))
const shown = computed(() => {
  const words = query.value.toLowerCase().split(/\s+/u)
  return free.value.filter(({ root }) => words.every((word) => root.title.toLowerCase().includes(word)))
})
/** Was inzwischen zu jemandem gehört, zählt nicht mehr mit. */
const picked = computed(() => free.value.filter(({ root }) => chosen.value.includes(root.id)))

async function attach(): Promise<void> {
  const count = picked.value.length
  problem.value = await owners.assign(picked.value, props.agent.address)
  if (!problem.value) emit('done', count)
}
</script>

<template>
  <BottomSheet :title="t.owners.choose" :note="agent.name" steady @close="$emit('close')">
    <!-- Hier rollt nur die Liste: Der Auslauf des Blatts (24 px) liegt unter dem Knopf, statt ihn abzublenden. -->
    <form class="relative z-1 -mb-6 flex h-dvh max-h-full flex-col" @submit.prevent="attach">
      <div v-if="free.length" class="flex-none px-4 pt-1 pb-2">
        <input
          v-model="query"
          class="w-full rounded-xl border-accented bg-elevated px-3 text-default placeholder:text-dimmed"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          :placeholder="t.owners.search"
          :aria-label="t.owners.search"
          @keydown.enter.prevent
        />
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        <label
          v-for="{ root } in shown"
          :key="root.id"
          class="flex min-h-14 cursor-pointer items-center gap-3 border-b border-default py-2"
        >
          <input v-model="chosen" class="size-5 flex-none" type="checkbox" :value="root.id" :disabled="underway" />
          <span class="min-w-0 flex-1">
            <span class="line-clamp-2 wrap-anywhere text-default">{{ root.title }}</span>
            <span class="flex flex-wrap gap-x-2 text-sm text-muted"
              ><span>{{ stateWord(root, t) }}</span><AgeWord v-if="root.quietMs !== undefined" :ms="root.quietMs"
            /></span>
          </span>
        </label>
        <p v-if="!shown.length" class="m-0 py-2.5 text-muted" role="status">
          {{ free.length ? t.owners.noHit : t.owners.none }}
        </p>
      </div>
      <div class="flex-none px-4 pt-2 pb-3">
        <p v-if="problem" class="mt-0 mb-2 text-error" role="alert">{{ t.owners.reason[problem] }}</p>
        <UButton type="submit" block size="lg" :loading="underway" :disabled="!picked.length || !online">{{
          t.owners.confirm(picked.length)
        }}</UButton>
      </div>
    </form>
  </BottomSheet>
</template>

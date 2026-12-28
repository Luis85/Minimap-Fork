<script setup lang="ts">
/** Ein Feature zum Lesen (remote-control/326): zuerst, was dich braucht, dann seine Arbeit, seine Chats und seine Tickets. Leeres fehlt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteRow } from '../../../../../shared/remote'
import type { RemoteFeature, RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import FactRow from '../ui/FactRow.vue'
import FeatureMenu from './FeatureMenu.vue'
import PullGroup from './PullGroup.vue'
import PullNeed from './PullNeed.vue'
import PullSessions from './PullSessions.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const props = defineProps<{
  feature: RemoteFeature
  /** Der Name seines Epics. */
  epic: string | undefined
  /** `across`: an vier und mehr Features, auch an diesem. */
  work: Record<'yours' | 'other' | 'across', RemotePull[]>
  /** Es kann in der Rangfolge ganz nach oben. */
  rises: boolean
  /** Seine letzten Chats. */
  chats: RemoteRow[]
}>()
defineEmits<{ back: []; top: []; chat: [row: RemoteRow]; pull: [pull: RemotePull] }>()
defineSlots<{ note?(): unknown }>()
const t = useRemoteText()
const messages = usePrMessages()
const words = computed(() => t.value.pulls.features)
/** Der Chat ohne offene Arbeit, der auf dich wartet. */
const asking = computed(() => {
  if (props.feature.chat !== 'waiting') return undefined
  const waiting = props.chats.filter(({ status }) => status === 'needs-you')
  return waiting.find(({ pull }) => !pull) ?? waiting[0]
})
const tickets = computed(() =>
  (['open', 'built', 'human'] as const).flatMap((kind) => {
    const count = props.feature.tickets[kind]
    return count ? [{ name: words.value.tickets[kind], count }] : []
  })
)
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="feature.title" whole @back="$emit('back')">
        <span class="flex-none">{{ words.one }}</span>
        <span v-if="epic" class="min-w-0 truncate">{{ epic }}</span>
        <template #end><FeatureMenu :one="feature" :rises="rises" @top="$emit('top')" /></template>
      </ScreenTop>
    </template>
    <ScreenContent :steady="feature">
      <PullNeed v-if="feature.chat === 'waiting'" :text="words.chatWaits">
        <UButton v-if="asking" block @click="$emit('chat', asking)">{{ t.reply }}</UButton>
      </PullNeed>
      <PullGroup v-if="work.yours.length" :title="words.yours" :pulls="work.yours" @open="$emit('pull', $event)" />
      <PullGroup
        v-if="work.other.length"
        :title="work.yours.length ? words.besides : words.work"
        :pulls="work.other"
        @open="$emit('pull', $event)"
      />
      <PullSessions v-if="chats.length" :sessions="chats" @open="$emit('chat', $event)" />
      <section v-if="tickets.length" class="mt-5">
        <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.tickets }}</h2>
        <dl class="m-0 flex flex-col gap-2">
          <FactRow v-for="{ name, count } in tickets" :key="name" :name="name">{{ count }}</FactRow>
        </dl>
      </section>
      <PullGroup v-if="work.across.length" :title="words.affected" :pulls="work.across" @open="$emit('pull', $event)" />
      <section v-if="feature.text" class="mt-5">
        <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ messages.pullRequests.description }}</h2>
        <p class="m-0 wrap-anywhere">{{ feature.text }}</p>
      </section>
    </ScreenContent>
    <template #footer><slot name="note" /></template>
  </ScreenView>
</template>

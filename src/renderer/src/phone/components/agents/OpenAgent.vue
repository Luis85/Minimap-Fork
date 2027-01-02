<script setup lang="ts">
/** Ein Agent im Ganzen, oder ein neuer: das Formular, darüber eine offene Freigabe, unten Speichern. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { AgentPlace } from '../../route'
import { computed, ref, onBeforeUnmount } from 'vue'
import { useAgent } from '../../composables/use-agent'
import { useConnection } from '../../composables/use-connection'
import { agentKey } from '../../composables/use-agents'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { withTemplate } from '../../agents/agent-fields'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import WaitingLine from '../ui/WaitingLine.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import AgentDock from './AgentDock.vue'
import AgentFields from './AgentFields.vue'
import AgentReviewCard from './AgentReviewCard.vue'

const t = useRemoteText()
const { online, device } = useConnection()
const { navigation, agents, inbox } = usePhone()
const props = defineProps<{ fromChat?: AgentPlace }>()
const emit = defineEmits<{ back: []; created: [id: string] }>()
if (props.fromChat) {
  agents.fromChat.value = true
  onBeforeUnmount(() => {
    agents.fromChat.value = false
  })
}
const place = props.fromChat ?? navigation.route.value.agent ?? { project: '' }
const { loaded, settled, failed, problem, acting, draft, changed, load, edit, write, discard, save, approve } =
  useAgent(place, agents.drafts, () =>
    props.fromChat ? emit('back') : navigation.lost({ tab: 'device', agents: true }, t.value.agents.gone)
  )
const project = computed(() => agents.projects.value?.find(({ id }) => id === place.project))
const allowed = computed(() => device.value.control && device.value.start)
const team = computed(() => inbox.projects.value.find((p) => p.id === place.project))
const address = 'agent:' + place.id
const selectable = computed(
  () => device.value.start && !!place.id && team.value?.contacts?.some((c) => c.address === address)
)
const preferred = computed({
  get: () => inbox.preferred(team.value)?.address === address,
  set: (on: boolean) => inbox.prefer(place.project, on ? address : undefined)
})
const isNew = place.id === undefined
const title = computed(() => {
  if (isNew) return t.value.agents.create
  return loaded.value?.fields.name ?? project.value?.team?.agents.find(({ id }) => id === place.id)?.name ?? ''
})
const templates = computed(() => (isNew ? (project.value?.team?.templates ?? []) : []))
/** Du, jeder andere Agent des Projekts und was sonst schon eingetragen ist. */
const targets = computed(() => {
  const names = new Map([['human:owner', t.value.agents.you]])
  for (const { id, name } of project.value?.team?.agents ?? []) if (id !== place.id) names.set(`agent:${id}`, name)
  for (const target of draft.value?.fields.allowedTargets ?? []) if (!names.has(target)) names.set(target, target)
  return [...names].map(([value, label]) => ({ value, label }))
})
/** Das Speichern wartet auf ein Ja zu den Rechten. */
const asking = ref(false)
const widens = computed(() =>
  asking.value && draft.value ? t.value.agents.right[draft.value.fields.capabilityProfile] : undefined
)
const saved = ref(false)
const savedNow = computed(() => saved.value && !changed.value)
const avatarBusy = ref(false)
const locked = computed(() => avatarBusy.value || acting.value || !online.value || !settled.value)
const readOnly = computed(() => acting.value || asking.value || !allowed.value || !settled.value)
const stale = computed(() => !!draft.value && failed.value)
/** Es wurde versucht, ohne Namen zu speichern. */
const nameless = ref(false)
/** Ein Fehler, der zu einem Feld gehört, steht dort; der Rest steht über dem Formular. */
const errors = computed(() => {
  const words = t.value.agents
  if (nameless.value && !draft.value?.fields.name.trim()) return { name: words.nameMissing }
  if (problem.value === 'exists') return { name: words.problem.exists }
  return problem.value === 'too-large' ? { prompt: words.problem['too-large'] } : {}
})
const notice = computed(() =>
  problem.value && problem.value !== 'exists' && problem.value !== 'too-large'
    ? t.value.agents.problem[problem.value]
    : undefined
)

function pickTemplate(id: string): void {
  if (!draft.value) return
  const template = templates.value.find((one) => one.id === id)
  edit({ template: id, fields: withTemplate(draft.value.fields, template) })
}
async function store(confirmed: boolean): Promise<void> {
  if (avatarBusy.value) return
  saved.value = false
  nameless.value = !draft.value?.fields.name.trim()
  if (nameless.value) return
  const { id, confirm } = await save(confirmed)
  asking.value = !!confirm
  if (id === undefined) return
  saved.value = true
  void agents.refresh()
  if (!props.fromChat) void inbox.refresh()
  // Den neuen gibt es jetzt: Hier geht es mit ihm weiter, etwa zur Freigabe.
  if (isNew && props.fromChat) return emit('created', id)
  const here = navigation.route.value.agent
  if (isNew && here && agentKey(here) === agentKey(place)) navigation.openAgent({ project: place.project, id })
}
async function release(): Promise<void> {
  await approve()
  void agents.refresh()
}
function reset(): void {
  discard()
  if (isNew) back()
}
async function reload(): Promise<void> {
  discard()
  await load()
}
const back = (): void =>
  props.fromChat ? emit('back') : navigation.openAgents(place.id === undefined ? undefined : agentKey(place))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="title" @back="back">
        <span v-if="project" class="truncate">{{ project.name }}</span>
      </ScreenTop>
      <ScreenNotice alert :text="notice">
        <UButton v-if="problem === 'changed'" color="neutral" variant="ghost" @click="reload">{{
          t.agents.reload
        }}</UButton>
      </ScreenNotice>
      <StaleNotice :stale="stale" @retry="load" />
    </template>
    <ScreenContent chat>
      <LoadingState v-if="!draft" :text="t.waits.details" form="fields" :failed="failed" @retry="load" />
      <div v-else class="grid gap-5 py-4">
        <AgentReviewCard v-if="loaded?.review && !changed" :review="loaded.review" />
        <label v-if="selectable" class="flex min-h-11 cursor-pointer items-center justify-between gap-3">
          <span>{{ t.agents.projectDefault }}<small class="block text-muted">{{ t.agents.onDevice }}</small></span>
          <input v-model="preferred" type="checkbox" class="size-5 shrink-0" :aria-label="t.agents.projectDefault" />
        </label>
        <AgentFields
          :draft="draft"
          :templates="templates"
          :targets="targets"
          :locked="readOnly"
          :errors="errors"
          @avatar-busy="avatarBusy = $event"
          @write="write"
          @template="pickTemplate"
        />
      </div>
    </ScreenContent>
    <template v-if="draft" #footer>
      <WaitingLine v-if="acting" class="mx-4 py-1" :text="t.working" :late="t.waits.late" />
      <span v-else-if="savedNow" class="mx-4 py-2 text-sm text-success" role="status">{{ t.agents.saved }}</span>
      <AgentDock
        :allowed="allowed"
        :changed="changed || isNew"
        :waits="!!loaded?.review"
        :widens="widens"
        :locked="locked"
        @save="store"
        @discard="reset"
        @keep="asking = false"
        @approve="release"
        @device="navigation.toSettings"
      />
    </template>
  </ScreenView>
</template>

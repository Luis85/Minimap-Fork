<script setup lang="ts">
/**
 * Welcher Rechner den Pull Request beansprucht (workflows/85), mit „Freigeben“. Ohne Anspruch, und wenn GitHub beim Laden
 * nicht antwortet, steht hier nichts.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { PullClaim } from '../../../../shared/pull-request-claim'
import type { PrGithub } from '../../../../shared/pull-requests'
import { pullRequestClaimTexts } from '../../../../shared/i18n/pull-request-claims'
import { api } from '../../app/api'
import { currentLanguage } from '../../composables/use-i18n'
import { requestClient } from '../../pull-requests/client'
import { useDialogsStore } from '../../stores/dialogs'
import { formatTime, formatWhen } from '../../util/format'

const props = defineProps<{ github: PrGithub }>()
const dialogs = useDialogsStore()
const t = computed(() => pullRequestClaimTexts[currentLanguage()])
const claim = shallowRef<PullClaim | null>(null)
const problem = ref('')
const busy = ref(false)

const target = () => ({ repository: props.github.repository, number: props.github.number })
const key = () => `${props.github.repository}#${props.github.number}`

async function load() {
  const shown = key()
  const reply = await requestClient(api).claim(target())
  if (key() === shown) claim.value = 'value' in reply ? reply.value : null
}
watch(
  key,
  () => {
    claim.value = null
    problem.value = ''
    void load()
  },
  { immediate: true }
)

const holder = computed(() => {
  const { machine, own } = claim.value ?? {}
  return [machine ?? t.value.unknown, own && t.value.own].filter(Boolean).join(' · ')
})

async function release() {
  const found = claim.value
  if (!found) return
  const shown = key()
  const pull = target()
  const sure = await dialogs.confirm({
    title: t.value.question(pull.number),
    body: found.own ? t.value.free : t.value.foreign(found.machine ?? t.value.unknown),
    action: t.value.release,
    preferCancel: true
  })
  if (!sure) return
  busy.value = true
  const reply = await requestClient(api)
    .releaseClaim({ ...pull, tag: found.tag })
    .finally(() => (busy.value = false))
  if (key() !== shown) return
  if ('value' in reply) {
    claim.value = null
    problem.value = ''
    return
  }
  problem.value = reply.reason === 'stale' ? t.value.stale : t.value.reasons[reply.reason]
  if (reply.reason === 'stale') await load()
}
</script>
<template>
  <div v-if="claim || problem" class="pr-row">
    <template v-if="claim">
      <span>{{ t.title }} {{ holder }}</span>
      <time v-if="claim.since !== null" :title="formatTime(claim.since)">{{ formatWhen(claim.since) }}</time>
      <button class="button" :disabled="busy" @click="release">{{ t.release }}</button>
    </template>
    <p v-if="problem" class="pr-warning" role="status">{{ problem }}</p>
  </div>
</template>

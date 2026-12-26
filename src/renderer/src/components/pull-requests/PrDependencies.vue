<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import PrEditConflict from './PrEditConflict.vue'
import { focusNextEdit, usePrEdits } from '../../composables/use-pr-edits'
import { entriesOf, sameValue } from '../../pull-requests/edits'
import type { PullRequest } from '../../../../shared/pull-requests'
import { validDependencies, type PrDependency } from '../../../../shared/pr-dependencies'
import { api } from '../../app/api'
import { active, dependencies } from '../../pull-requests/list'

const props = defineProps<{ pr: PullRequest }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prDependencies)
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const { value, input, inConflict, save } = usePrEdits(() => props.pr, change)
const base = computed({ get: () => value('base'), set: (text) => input('base', text) })
const refs = computed({ get: () => value('blockers'), set: (text) => input('blockers', text) })
const options = ref<string[]>([])
const listId = useId()
const updated = ref(false)
/** Das Formular, bei dem ein Grund steht. */
const asked = ref<PrDependency['op']>()
const reasonAt = (op: PrDependency['op']) => (op === asked.value ? problem.value : undefined)
const busy = computed(() => store.saving || store.loading)
const parent = computed(() => dependencies(store.items, props.pr).parent)
const suggested = computed(() => (parent.value?.merged ? parent.value.base : null))
const retarget = computed<PrDependency>(() => ({ op: 'retarget', base: base.value.trim() }))
const blockers = computed<PrDependency>(() => ({
  op: 'blockers',
  refs: entriesOf(refs.value)
}))
const changed = computed(() => base.value.trim() && base.value.trim() !== props.pr.base)
const invalid = computed(() => changed.value && !validDependencies(props.pr, store.items, retarget.value))
const invalidRefs = computed(() => !validDependencies(props.pr, store.items, blockers.value))
const editable = computed(() => props.pr.local && active(props.pr))
const forbidBase = computed(() => busy.value || !changed.value || !!invalid.value)
const forbidRefs = computed(
  () => busy.value || invalidRefs.value || sameValue('blockers', refs.value, props.pr.blockers.join('\n'))
)
const error = computed(() => invalid.value || invalidRefs.value)
watch(
  () => props.pr.id,
  () => (updated.value = false)
)
async function branches() {
  try {
    const reply = await api.gitBar.branches()
    options.value = reply.ok ? reply.local.map((branch) => branch.name).filter((name) => name !== props.pr.branch) : []
  } catch {
    options.value = []
  }
}
async function apply(request: PrDependency, { currentTarget }: Event) {
  asked.value = request.op
  updated.value = false
  const field = request.op === 'retarget' ? 'base' : 'blockers'
  const action = { kind: 'dependencies' as const, id: props.pr.id, request }
  if (await save([field], action, currentTarget as Element)) {
    updated.value = true
    if (request.op === 'retarget') await store.inspect()
  }
}
</script>
<template>
  <details v-if="editable" @toggle="branches">
    <summary>{{ words.heading }}</summary>
    <p>{{ words.impact }}</p>
    <p v-if="pr.platform">{{ words.remote }}</p>
    <form v-else @submit.prevent="apply(retarget, $event)" class="pr-row">
      <label
        >{{ words.base }}
        <input
          :value="base"
          @input="base = ($event.target as HTMLInputElement).value"
          :list="listId"
          required
          maxlength="512"
      /></label>
      <datalist :id="listId"><option v-for="name in options" :key="name" :value="name" /></datalist>
      <button type="button" class="button quiet" v-if="suggested" @click="base = suggested">
        {{ words.merged }} → {{ suggested }}
      </button>
      <button class="button" :disabled="forbidBase">{{ words.change }}</button>
      <PrEditConflict :pr="pr" field="base" :label="words.base" @chosen="focusNextEdit" />
      <p v-if="inConflict(['base'])" class="pr-warning" role="alert">{{ messages.prEdits.changed }}</p>
      <PrProblem :reason="reasonAt('retarget')" />
    </form>
    <form @submit.prevent="apply(blockers, $event)">
      <label
        >{{ words.refs
        }}<textarea :value="refs" @input="refs = ($event.target as HTMLTextAreaElement).value" rows="3" />
      </label>
      <PrEditConflict :pr="pr" field="blockers" :label="words.refs" @chosen="focusNextEdit" />
      <p v-if="inConflict(['blockers'])" class="pr-warning" role="alert">{{ messages.prEdits.changed }}</p>
      <button class="button" :disabled="forbidRefs">
        {{ words.apply }}
      </button>
      <PrProblem :reason="reasonAt('blockers')" />
    </form>
    <p v-if="error" class="pr-warning" role="alert">{{ words.invalid }}</p>
    <p v-else-if="updated" role="status">{{ words.updated }}</p>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
}
textarea {
  display: block;
  width: 100%;
  margin: 6px 0;
}
form {
  margin: 12px 0;
}
</style>

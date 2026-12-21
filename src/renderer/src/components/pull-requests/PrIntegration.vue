<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { passed } from '../../../../shared/pr-checks'
import { active } from '../../pull-requests/list'
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
type Intent = 'push' | 'publish' | 'merge'
const intent = ref<Intent>()
const strategy = ref<'squash' | 'merge'>('squash')
const review = computed(() => store.inspection)
const approved = computed(() => review.value && props.pr.approval === review.value.head + ':' + review.value.base)
const mergeBlocked = computed(
  () =>
    !passed(review.value?.workflows ?? []) ||
    !approved.value ||
    !!props.pr.blockers.length ||
    props.pr.notes.some((n) => !n.resolved)
)
watch([review, () => props.pr], () => {
  intent.value = undefined
})
async function confirm() {
  const content = review.value
  const kind = intent.value
  if (!content || !kind) return
  if (
    await store.change({
      kind,
      id: props.pr.id,
      head: content.head,
      base: content.base,
      ...(content.repository ? { repository: content.repository } : {}),
      strategy: strategy.value
    })
  )
    intent.value = undefined
}
</script>
<template>
  <section>
    <h2>{{ m.actions }}</h2>
    <p v-if="pr.approval && !approved" class="pr-warning">{{ m.staleApproval }}</p>
    <p v-if="!review">{{ m.unavailable }}</p>
    <template v-else>
      <p>{{ review.dirty ? m.dirty : m.clean }} · {{ approved ? m.approved : m.errors.unapproved }}</p>
      <div v-if="active(pr)" class="pr-row">
        <button
          v-if="!pr.github"
          class="button"
          :disabled="!review.repository || review.dirty"
          @click="intent = 'push'"
        >
          {{ m.push }}
        </button>
        <button
          v-if="!pr.github"
          class="button"
          :disabled="!review.repository || review.dirty"
          @click="intent = 'publish'"
        >
          {{ m.publish }}
        </button>
        <button
          class="button"
          :disabled="mergeBlocked || review.dirty || (!!pr.github && !review.repository)"
          @click="intent = 'merge'"
        >
          {{ pr.github ? m.merge : m.localMerge }}
        </button>
      </div>
      <div class="pr-panel" v-if="intent">
        <h3>{{ m.preview }} · {{ m[intent] }}</h3>
        <p>{{ m.repo }} · {{ intent === 'merge' && !pr.github ? m.onlyLocal : review.repository }}</p>
        <p>{{ m.source }} · {{ pr.branch }} · <code>{{ review.head }}</code></p>
        <p>{{ m.target }} · {{ pr.base }} · <code>{{ review.base }}</code></p>
        <template v-if="intent === 'publish'"
          ><strong>{{ pr.title }}</strong>
          <pre>{{ pr.description }}</pre>
        </template>
        <label v-if="intent === 'merge'"
          >{{ m.strategy }}
          <select v-model="strategy">
            <option value="squash">{{ m.squash }}</option>
            <option value="merge">{{ m.mergeCommit }}</option>
          </select></label
        >
        <div class="pr-row">
          <button class="button" @click="intent = undefined">{{ m.cancel }}</button>
          <button class="button primary" :disabled="store.saving || store.loading" @click="confirm">
            {{ m.confirm }} · {{ m[intent] }}
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

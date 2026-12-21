<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { passed } from '../../../../shared/pr-checks'
import { active } from '../../pull-requests/list'
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrExternalMerge from './PrExternalMerge.vue'
import PrConfirmation from './PrConfirmation.vue'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
type Intent = 'push' | 'publish' | 'merge'
const intent = ref<Intent>()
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
const cannotMerge = computed(
  () =>
    mergeBlocked.value ||
    review.value?.dirty ||
    !!(props.pr.github && (!review.value?.repository || props.pr.github.draft))
)
</script>
<template>
  <section>
    <h2>{{ m.actions }}</h2>
    <p v-if="pr.approval && !approved" class="pr-warning">{{ m.staleApproval }}</p>
    <p v-if="!review">{{ m.unavailable }}</p>
    <template v-else>
      <p>{{ review.dirty ? m.dirty : m.clean }} · {{ approved ? m.approved : m.errors.unapproved }}</p>
      <PrExternalMerge v-if="active(pr) && pr.local && !pr.github" :pr="pr" :review="review" />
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
        <button class="button" :disabled="cannotMerge" @click="intent = 'merge'">
          {{ pr.github ? m.merge : m.localMerge }}
        </button>
      </div>
      <PrConfirmation
        v-if="intent"
        :key="intent"
        :intent="intent"
        :pr="pr"
        :review="review"
        @cancel="intent = undefined"
      />
    </template>
  </section>
</template>

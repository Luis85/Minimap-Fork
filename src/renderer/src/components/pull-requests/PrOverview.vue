<script setup lang="ts">
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { active, nameOf, dependencies } from '../../pull-requests/list'
import PrDependencies from './PrDependencies.vue'
import PrIntegration from './PrIntegration.vue'
import { computed } from 'vue'
import { githubOf } from '../../../../shared/pr-platform'
import type { PullRequest } from '../../../../shared/pull-requests'
import PrDescription from './PrDescription.vue'
import PrAssignment from './PrAssignment.vue'
import PrClaim from './PrClaim.vue'
import PrFacts from './PrFacts.vue'
import PrFastlane from './PrFastlane.vue'
import PrNextStep from './PrNextStep.vue'
import PrSessions from './PrSessions.vue'
import PrTickets from './PrTickets.vue'
/**
 * Der Überblick in derselben Folge wie am Handy (remote-control/532): Details, Sessions, Fortschritt, Beschreibung, danach
 * alles Weitere.
 */
const props = defineProps<{ pr: PullRequest }>()
const emit = defineEmits<{ prepare: [text: string] }>()
/** `default`: was zum Stand der Plattform zu sagen ist, unter den Details. */
defineSlots<{ default?(): unknown }>()
const store = usePullRequestsStore()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
const github = computed(() => githubOf(props.pr))
const stack = computed(() => dependencies(store.items, props.pr))
</script>
<template>
  <section>
    <PrFacts :pr="pr" />
    <slot />
    <PrSessions :pr="pr">
      <template #title><h2>{{ m.progress.sessions }}</h2></template>
    </PrSessions>
    <PrTickets :pr="pr" />
    <PrDescription :pr="pr" />
    <PrNextStep :pr="pr" @prepare="emit('prepare', $event)" />
    <button class="button quiet" v-if="stack.parent" @click="store.open(stack.parent.id)">
      {{ m.parent }} · {{ nameOf(stack.parent) }}
    </button>
    <details v-if="stack.children.length">
      <summary>{{ m.children }} · {{ stack.children.length }}</summary>
      <button class="pr-entry" v-for="p in stack.children" :key="p.id" @click="store.open(p.id)">
        {{ nameOf(p) }}
      </button>
    </details>
    <PrAssignment v-if="active(pr)" :pr="pr" />
    <PrFastlane v-if="github && active(pr)" :id="pr.id" :github="github" />
    <PrClaim v-if="github" :github="github" />
    <PrDependencies v-if="pr.local && active(pr)" :pr="pr" />
    <PrIntegration :pr="pr" />
  </section>
</template>

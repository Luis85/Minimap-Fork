<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { useResearchPoolStore } from '../../stores/research-pool'
import { useStudioIdeasStore } from '../../stores/studio-ideas'
import { useMessages } from '../../composables/use-i18n'
import StudioIdeaResults from './StudioIdeaResults.vue'
import AppIcon from '../ui/AppIcon.vue'

const pool = useResearchPoolStore()
const store = useStudioIdeasStore()
const t = useMessages()
const words = computed(() => t.value.studio.ideas)
const design = computed(() => t.value.studio.designSystems.idea)
/** „Designsystem zu groß (n / 24 KB)“ oder „Tokens ungültig“ (D12, D20): dann entsteht nichts. */
const designProblem = computed(() => {
  const problem = store.designProblem
  if (!problem) return undefined
  return problem.kind === 'too-large'
    ? design.value.tooLarge(problem.size, problem.limit)
    : t.value.studio.designSystems.invalid
})
const input = useTemplateRef('input')
const action = computed(() => {
  if (store.error) return words.value.retry
  return store.current ? words.value.next : words.value.create
})
function add(text: string): void {
  store.draft = store.draft ? store.draft + '\n' + text : text
  input.value?.focus()
}
onMounted(() => input.value?.focus())
</script>

<template>
  <section class="ideas" :aria-label="words.heading">
    <header>
      <h3>{{ words.heading }}</h3>
      <button class="text-button" type="button" data-research-open @click="pool.show()">
        {{ t.studio.pool.entry }}
      </button>
      <button
        class="icon-button"
        type="button"
        :title="words.close"
        :aria-label="words.close"
        @click="store.visible = false"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="content">
      <div v-if="store.current" class="selected">
        <div class="line">
          <strong>{{ words.version(store.current.number) }}</strong>
          <button class="text-button" type="button" :disabled="store.pending" @click="store.select()">
            {{ words.fresh }}
          </button>
        </div>
        <p>{{ store.current.version.idea }}</p>
      </div>
      <form @submit.prevent="store.submit()">
        <label for="idea-text">{{ store.current ? words.feedback : words.idea }}</label>
        <textarea
          id="idea-text"
          ref="input"
          v-model="store.draft"
          :disabled="store.pending"
          :placeholder="store.current ? undefined : words.placeholder"
          maxlength="4000"
          rows="4"
          data-idea-input
        />
        <label v-if="!store.current" class="check">
          <input v-model="store.includeResearch" type="checkbox" :disabled="store.pending" data-idea-research />
          {{ words.research }}
        </label>
        <small v-if="!store.current && store.includeResearch">{{ words.sources }}</small>
        <label for="idea-design-system">{{ design.designSystem }}</label>
        <select id="idea-design-system" v-model="store.designSystem" :disabled="store.pending" data-idea-design-system>
          <option v-for="option in store.designOptions" :key="option.id" :value="option.id" :disabled="option.invalid">
            {{ option.name }}{{ option.isDefault ? design.defaultSuffix : ''
            }}{{ option.invalid ? design.invalidSuffix : '' }}
          </option>
          <option :value="null">{{ design.none }}</option>
        </select>
        <p v-if="designProblem" class="design-problem" role="status" data-idea-design-problem>{{ designProblem }}</p>
        <p v-if="store.pending || store.error" role="status" data-idea-status>
          {{ store.error ? words.error[store.error] : store.job ? words.running : words.waiting }}
        </p>
        <button v-if="store.pending" type="button" class="button" data-idea-cancel @click="store.cancel()">
          {{ words.cancel }}
        </button>
        <button
          v-else
          type="submit"
          class="button primary"
          :disabled="!store.draft.trim() || !!store.designProblem"
          data-idea-submit
        >
          {{ action }}
        </button>
      </form>
      <StudioIdeaResults @add="add" />
    </div>
  </section>
</template>

<style scoped src="./studio-ideas.css"></style>

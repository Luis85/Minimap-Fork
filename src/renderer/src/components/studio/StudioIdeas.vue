<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { useStudioIdeasStore } from '../../stores/studio-ideas'
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'

const store = useStudioIdeasStore()
const t = useMessages()
const words = computed(() => t.value.studio.ideas)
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
      <h2>{{ words.heading }}</h2>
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
        <p v-if="store.pending || store.error" role="status" data-idea-status>
          {{ store.error ? words.error[store.error] : store.job ? words.running : words.waiting }}
        </p>
        <button v-if="store.pending" type="button" class="button" data-idea-cancel @click="store.cancel()">
          {{ words.cancel }}
        </button>
        <button v-else type="submit" class="button primary" :disabled="!store.draft.trim()" data-idea-submit>
          {{ action }}
        </button>
      </form>
      <div v-if="store.research" class="research">
        <div class="line">
          <strong role="status" data-idea-research-status>{{ words.status[store.research.status] }}</strong>
          <button
            v-if="store.research.status === 'running' && !store.pending"
            type="button"
            class="icon-button"
            :title="words.stop"
            :aria-label="words.stop"
            @click="store.stopResearch()"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <div v-for="(insight, index) in store.research.insights" :key="index">
          <p>{{ insight }}</p>
          <button
            v-if="store.current"
            type="button"
            class="text-button"
            :disabled="store.pending || store.draft.length + insight.length + (store.draft ? 1 : 0) > 4000"
            data-idea-insight
            @click="add(insight)"
          >
            {{ words.add }}
          </button>
        </div>
      </div>
      <p v-else-if="!store.includeResearch" class="quiet" data-idea-research-status>{{ words.off }}</p>
      <section v-if="store.rows.length || store.historyError" class="history">
        <h3>{{ words.history }}</h3>
        <button v-if="store.historyError" type="button" class="text-button" @click="store.show()">
          {{ words.historyFailed }} · {{ words.retry }}
        </button>
        <button
          v-for="row in store.rows"
          :key="row.version.id"
          type="button"
          class="version"
          data-idea-version
          :aria-current="row === store.current"
          :disabled="store.pending"
          :title="row.version.feedback ?? row.version.idea"
          @click="store.open(row)"
        >
          <strong>{{ row.from ? words.change(row.from, row.number) : words.version(row.number) }}</strong>
          <span>{{ row.version.feedback ?? row.version.idea }}</span>
        </button>
      </section>
    </div>
  </section>
</template>

<style scoped>
.ideas {
  display: flex;
  flex-direction: column;
  min-height: 0;
  font-size: var(--text-m);
}
header,
.line,
.check {
  display: flex;
  align-items: center;
  gap: 6px;
}
header,
.line {
  justify-content: space-between;
}
header {
  padding: 0 12px 6px 16px;
}
h2,
h3,
p {
  margin: 0;
  font-size: inherit;
}
.content {
  padding: 4px 16px 16px;
  overflow: auto;
  overflow-wrap: anywhere;
  line-height: 1.45;
}
form,
.selected,
.research,
.history {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.selected {
  margin-bottom: 14px;
}
.selected p,
.version span {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
textarea {
  width: 100%;
  line-height: 1.45;
}
.check input {
  margin: 0;
}
.text-button {
  color: var(--accent);
  font-size: var(--text-s);
}
.quiet,
.history h3,
.version strong {
  color: var(--muted);
  font-size: var(--text-s);
}
.quiet {
  margin-top: 6px;
}
.research,
.history {
  border-top: 1px solid var(--line);
  margin-top: 14px;
  padding-top: 12px;
}
.version {
  display: grid;
  gap: 3px;
  padding: 7px 9px;
  margin: 0 -6px;
  border: 0;
  border-left: 2px solid transparent;
  border-radius: var(--radius-s);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.version:hover,
.version[aria-current='true'] {
  background: var(--hover);
}
.version[aria-current='true'] {
  border-left-color: var(--accent);
}
.version[aria-current='true'] strong {
  color: var(--accent);
}
</style>

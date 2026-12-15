<script setup lang="ts">
import { computed } from 'vue'
import { useStudioIdeasStore } from '../../stores/studio-ideas'
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'
const store = useStudioIdeasStore()
const t = useMessages()
const words = computed(() => t.value.studio.ideas)
const emit = defineEmits<{ add: [text: string] }>()
function canInsert(text: string) {
  return !store.pending && store.draft.length + text.length + (store.draft ? 1 : 0) <= 4000
}
</script>
<template>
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
        :disabled="!canInsert(insight)"
        data-idea-insight
        @click="emit('add', insight)"
      >
        {{ words.add }}
      </button>
    </div>
  </div>
  <p v-else-if="store.current || !store.includeResearch" class="quiet" data-idea-research-status>{{ words.off }}</p>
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
</template>
<style scoped src="./studio-ideas.css"></style>

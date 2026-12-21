<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ImportRun } from '../../../../shared/outside-import'
import { useMessages } from '../../composables/use-i18n'
import { useImportStore } from '../../stores/outside-import'
import { report } from '../../outside-import/report'
import { bytesLabel } from '../../outside-import/plan'
const confirm = ref(false)
const unavailable = computed(
  () => props.run.items.filter((i) => i.status === 'copied' && i.targetStamp && !i.backup && !i.directory).length
)
const limit = ref(100)
const props = defineProps<{ run: ImportRun }>()
const store = useImportStore()
const messages = useMessages()
const t = computed(() => messages.value.outsideImport)
const counts = computed(() => report(props.run.items))
</script>
<template>
  <article :data-run-status="run.status">
    <header>
      <strong>{{ t.status[run.status] }}</strong><time>{{ new Date(run.started).toLocaleString() }}</time>
    </header>
    <p>{{ run.sources.join(', ') }} → {{ run.options.target || t.root }}</p>
    <p v-if="run.reason" role="alert">{{ t.reason[run.reason] }}</p>
    <div>{{ t.report(counts.files, bytesLabel(counts.bytes)) }}</div>
    <div class="counts">
      <span v-for="(label, key) in t.step" :key="key" v-show="counts[key]">{{ label }} {{ counts[key] }}</span>
    </div>
    <div v-if="run.status === 'running'" class="counts">
      <progress :value="counts.files - counts.pending - counts.copying" :max="counts.files || 1"></progress>
      <button type="button" class="button" data-import="cancel" @click="store.control(run.id, 'cancel')">
        {{ t.cancel }}
      </button>
    </div>
    <details v-if="store.history">
      <summary>{{ t.details }}</summary>
      <div v-for="(item, index) in run.items.slice(0, limit)" :key="index" class="detail">
        {{ t.step[item.status] }} · {{ item.source }} → {{ item.target }}
        <span v-if="item.reason">{{ t.reason[item.reason] }}</span>
      </div>
      <button type="button" v-if="limit < run.items.length" class="button" @click="limit += 100">{{ t.more }}</button>
    </details>
    <button
      v-if="run.status !== 'running'"
      type="button"
      class="button"
      data-import="repeat"
      :disabled="store.busy"
      @click="store.repeat(run)"
    >
      {{ t.repeat }}
    </button>
    <button
      v-if="run.status === 'interrupted' || (run.status === 'partial' && counts.pending)"
      type="button"
      class="button"
      data-import="resume"
      :disabled="store.busy"
      @click="store.control(run.id, 'resume')"
    >
      {{ t.resume }}
    </button>
    <template v-if="run.status !== 'running' && run.items.some((i) => i.status === 'copied')">
      <button type="button" class="button" data-import="undo" :disabled="store.busy" @click="confirm = true">
        {{ t.undo }}
      </button>
      <p v-if="unavailable">{{ t.unavailable(unavailable) }}</p>
      <div v-if="confirm" class="counts">
        {{ t.undoNote }}
        <button type="button" class="button" :disabled="store.busy" @click="confirm = false">{{ t.cancel }}</button>
        <button
          type="button"
          class="button"
          data-import="confirm-undo"
          :disabled="store.busy"
          @click="
            confirm = false;
            store.control(run.id, 'undo')
          "
        >
          {{ t.undo }}
        </button>
      </div>
    </template>
  </article>
</template>
<style scoped>
button + button {
  margin: 4px;
}
details {
  margin: 12px 0;
}
.detail {
  padding: 6px 0;
  font-size: var(--text-s);
}
article {
  padding: 14px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}
header,
.counts {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
time,
.counts {
  font-size: var(--text-s);
  color: var(--muted);
}
.counts {
  margin: 8px 0;
}
progress {
  flex: 1;
}
</style>

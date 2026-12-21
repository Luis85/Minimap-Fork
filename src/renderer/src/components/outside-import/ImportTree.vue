<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import {
  localOverwrite,
  applyChoice,
  visibleRows,
  changeSelection,
  totals,
  bytesLabel
} from '../../outside-import/plan'
import { useImportStore } from '../../stores/outside-import'
const store = useImportStore()
const messages = useMessages()
const t = computed(() => messages.value.outsideImport)
const collapsed = ref(new Set<string>())
const indices = computed(() => visibleRows(store.rows, collapsed.value))
const summary = computed(() => totals(store.rows))
const top = ref(0)
const list = useTemplateRef('list')
const rowHeight = 64
const first = computed(() => Math.max(0, Math.floor(top.value / rowHeight) - 2))
const windowRows = computed(() =>
  indices.value.slice(first.value, first.value + 12).map((index) => ({ index, row: store.rows[index]! }))
)
function toggle(path: string) {
  if (!collapsed.value.delete(path)) collapsed.value.add(path)
}
function navigate(event: KeyboardEvent) {
  const current = Number((event.target as HTMLElement).closest('[data-position]')?.getAttribute('data-position') ?? -1)
  const next = Math.max(0, Math.min(indices.value.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)))
  if (!list.value) return
  event.preventDefault()
  list.value.scrollTop = next * rowHeight
  top.value = list.value.scrollTop
  void nextTick(() =>
    list.value?.querySelector<HTMLElement>('[data-position="' + next + '"]')?.focus({ preventScroll: true })
  )
}
import { nextTick } from 'vue'
watch(
  () => store.scanId,
  () => {
    collapsed.value.clear()
    top.value = 0
  }
)
</script>
<template>
  <div>
    <p role="status">{{ t.summary(summary.files, bytesLabel(summary.bytes), summary.conflicts) }}</p>
    <label v-if="summary.conflicts"
      >{{ t.all }}
      <select
        :value="'ask'"
        @change="applyChoice(store.rows, ($event.target as HTMLSelectElement).value as typeof store.options.conflict)"
      >
        <option v-for="(label, key) in t.choices" :key="key" :value="key">{{ label }}</option>
      </select></label
    >
    <p v-if="store.partial">{{ t.partial }}</p>
    <div
      ref="list"
      class="list"
      tabindex="0"
      @scroll="top = list?.scrollTop ?? 0"
      @keydown.down.self="navigate"
      @keydown.up.self="navigate"
    >
      <div :style="{ height: indices.length * rowHeight + 'px' }">
        <div :style="{ transform: 'translateY(' + first * rowHeight + 'px)' }">
          <div
            v-for="({ row, index }, offset) in windowRows"
            :key="index"
            :data-position="first + offset"
            :data-target="row.item.target"
            tabindex="-1"
            class="row"
            :style="{ paddingLeft: 8 + Math.min(5, row.item.target.split('/').length - 1) * 12 + 'px' }"
            @keydown.down.self="navigate"
            @keydown.up.self="navigate"
          >
            <button
              v-if="row.item.directory"
              type="button"
              class="fold"
              :aria-label="row.item.target"
              :aria-expanded="!collapsed.has(row.item.target)"
              @click="toggle(row.item.target)"
            >
              {{ collapsed.has(row.item.target) ? '▸' : '▾' }}
            </button>
            <input
              type="checkbox"
              :aria-label="row.item.target"
              :checked="row.selected"
              :disabled="row.item.status !== 'pending' && (!row.item.directory || row.item.conflict !== 'none')"
              @change="changeSelection(store.rows, index, !row.selected)"
              @keydown.down="navigate"
              @keydown.up="navigate"
            />
            <div class="path">
              <div class="truncate" :title="row.item.source">{{ row.item.target }}</div>
              <small class="truncate"
                ><strong v-if="row.item.conflict !== 'none'">{{ t.conflicts[row.item.conflict] }} · </strong></small
              >
              <small class="truncate"
                ><strong v-if="row.item.sensitive">{{ t.sensitive }} · </strong
                >{{
                  row.item.reason
                    ? t.reason[row.item.reason]
                    : row.item.directory
                      ? t.directory
                      : bytesLabel(row.item.size)
                }}
                · {{ t.git[row.item.git] }}</small
              >
            </div>
            <div
              v-if="row.item.conflict !== 'none' && row.item.status === 'pending' && row.selected"
              class="resolution"
            >
              <select v-model="row.choice" :aria-label="t.conflicts[row.item.conflict]" @change="row.approved = false">
                <option
                  v-for="(label, key) in t.choices"
                  :key="key"
                  :value="key"
                  :disabled="key === 'overwrite' && row.item.conflict === 'duplicate'"
                >
                  {{ label }}
                </option>
              </select>
              <label v-if="localOverwrite(row)"
                ><input v-model="row.approved" type="checkbox" data-confirm />{{ t.confirm }}</label
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.resolution {
  display: grid;
  font-size: var(--text-s);
  gap: 2px;
}
.resolution select {
  min-height: 26px;
  padding: 2px;
}
.list {
  max-height: 384px;
  overflow: auto;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  height: 64px;
  border-bottom: 1px solid var(--line);
  padding-right: 8px;
}
.row:hover,
.row:focus-within {
  background: var(--hover);
}
.path {
  flex: 1;
  min-width: 0;
}
small {
  display: block;
  color: var(--muted);
  font-size: var(--text-s);
}
strong {
  color: var(--amber);
}
.fold {
  background: none;
  color: var(--text);
  border: 0;
}
</style>

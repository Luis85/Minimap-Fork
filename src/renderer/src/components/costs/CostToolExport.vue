<script setup lang="ts">
/** Werkzeugauswahl nur auf Klick exportieren. Die Vorschau-Freigabe gilt für genau einen Versuch. */
import { computed, ref, useId, watch } from 'vue'
import { toolDataset } from '../../../../shared/costs/tool-dataset'
import type { ToolDetails } from '../../../../shared/costs/tool-details'
import type { ToolGroup } from '../../../../shared/costs/tool-group'
import { useMessages } from '../../composables/use-i18n'
import type { CostContext } from '../../costs/cost-totals'
import { exportNoticeText, type CostExportNotice } from '../../costs/csv'
import { useCostsStore } from '../../stores/costs'

const props = defineProps<{
  context: CostContext
  group: ToolGroup
  session: string
  selected: string
  previews: ToolDetails | undefined
}>()
const store = useCostsStore()
const t = useMessages()
const words = computed(() => t.value.costs.toolExport)
const warningId = useId()
const include = ref(false)
const pending = ref(false)
const notice = ref<CostExportNotice>()

watch(
  [() => props.previews, () => props.group, () => props.session, () => props.selected, () => props.context.range],
  () => {
    include.value = false
    notice.value = undefined
  }
)

async function save() {
  if (pending.value) return
  pending.value = true
  notice.value = undefined
  const { context, group, session, selected } = props
  const previews = include.value && props.previews?.enabled ? props.previews : undefined
  include.value = false
  try {
    const dataset = toolDataset(context.data, { range: context.range, group, session, selected }, previews)
    const result = await store.exportTools(JSON.stringify(dataset))
    if (result.kind !== 'cancelled') notice.value = result
  } catch {
    // IPC-Fehler können vertrauliche Vorschauen enthalten.
    notice.value = { kind: 'failed', reason: 'unknown' }
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="tool-export">
    <p :id="warningId" class="cost-footnote">{{ words.warning }}</p>
    <div class="actions">
      <label v-if="previews?.enabled">
        <input v-model="include" type="checkbox" :disabled="pending" :aria-describedby="warningId" />
        {{ words.include }}
      </label>
      <button
        type="button"
        class="button"
        data-tool-export
        :disabled="pending"
        :aria-describedby="warningId"
        @click="save"
      >
        {{ words.button }}
      </button>
      <span v-if="notice" role="status">{{ notice.kind === 'saved' ? words.saved : exportNoticeText(notice) }}</span>
    </div>
  </div>
</template>

<style scoped>
.tool-export {
  margin-top: 12px;
}
.actions,
label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.cost-footnote {
  max-width: none;
}
</style>

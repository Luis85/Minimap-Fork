<script setup lang="ts">
/** Aufbewahrung der inhaltsfreien Messungen für die aktuelle Umgebung. */
import { computed, ref, watch } from 'vue'
import { useCostsStore } from '../../stores/costs'
import { useMessages } from '../../composables/use-i18n'
import LoadingNotice from '../ui/LoadingNotice.vue'

const store = useCostsStore()
const t = useMessages()
const words = computed(() => t.value.costs.retention)
const days = ref(30)
const forever = ref(false)
const status = ref<'saved' | 'failed' | 'pending'>()
watch(
  () => store.data?.callRetentionDays,
  (value) => {
    days.value = typeof value === 'number' ? value : 30
    forever.value = value === 'all'
  },
  { immediate: true }
)
async function save() {
  if (status.value === 'pending') return
  status.value = 'pending'
  try {
    status.value = (await store.setCallRetention(forever.value ? 'all' : days.value)) ? 'saved' : 'failed'
  } catch {
    status.value = 'failed'
  }
}
</script>
<template>
  <form class="cost-retention" @submit.prevent="save" @input="status = undefined">
    <h3>{{ words.title }}</h3>
    <p class="cost-footnote">{{ words.hint }}</p>
    <div class="options">
      <label
        >{{ words.days }}
        <input
          v-model.number="days"
          type="number"
          min="1"
          max="3650"
          required
          :disabled="forever || status === 'pending'"
      /></label>
      <label><input v-model="forever" type="checkbox" :disabled="status === 'pending'" /> {{ words.forever }}</label>
      <button type="submit" class="button" :disabled="status === 'pending'">{{ words.save }}</button>
      <LoadingNotice v-if="status === 'pending'" :label="t.costs.details.loading" />
      <span v-else-if="status" role="status">{{ words[status] }}</span>
    </div>
  </form>
</template>
<style scoped>
.options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
input[type='number'] {
  width: 7em;
}
</style>

<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import { useInboxViewStore } from '../../stores/inbox-view'
const t = useMessages()
const memory = useInboxViewStore()
const choices = [0, 30, 90, 180] as const
function select(event: Event) {
  const field = event.target
  if (!(field instanceof HTMLSelectElement)) return
  const days = choices.find((value) => value === Number(field.value))
  if (days !== undefined) memory.update({ kind: 'archiveDays', days })
}
</script>
<template>
  <label class="row"
    >{{ t.inbox.view.overview
    }}<input
      type="checkbox"
      name="overview"
      :checked="!!memory.preferences.overview"
      @change="memory.configure({ overview: !memory.preferences.overview })"
  /></label>
  <label class="row"
    >{{ t.inbox.view.archiveIdle }}
    <select class="inbox-select" :value="memory.state.archiveDays ?? 0" @change="select">
      <option v-for="days in choices" :key="days" :value="days">
        {{ days ? t.inbox.view.days(days) : t.inbox.view.never }}
      </option>
    </select>
  </label>
</template>
<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-height: 50px;
  padding: 8px 0;
  border-top: 1px solid var(--line);
}
</style>

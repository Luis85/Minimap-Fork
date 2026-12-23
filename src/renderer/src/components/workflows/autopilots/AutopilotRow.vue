<script setup lang="ts">
import { computed } from 'vue'
import SwitchButton from '../../ui/SwitchButton.vue'
import { isOn, type Autopilot } from '../../../../../shared/workflows/autopilots/list'
import { stateLine } from '../../../workflows/autopilots/lines'
import { texts } from '../../../workflows/autopilots/texts'

// Eine Zeile der Autopiloten: Name, Auslöser, Zustand als Wort, Lauf und Schalter (workflows/76).
const props = defineProps<{
  name: string
  trigger: string
  state: Autopilot['state']
  reason?: Autopilot['reason'] | undefined
  run?: string | undefined
  busy?: boolean | undefined
}>()
defineEmits<{ open: []; toggle: [on: boolean] }>()
const t = computed(texts)
const on = computed(() => isOn(props))
const tone = computed(() => (props.state === 'running' || props.state === 'needs-you' ? 'status-' + props.state : ''))
</script>
<template>
  <li class="row">
    <button type="button" class="open" @click="$emit('open')">
      <strong class="truncate">{{ name }}</strong>
      <span class="trigger">{{ trigger }}</span>
      <span class="state" :class="tone">
        <span v-if="tone" class="status-dot" aria-hidden="true"></span>
        <span class="status-word">{{ stateLine(props) }}</span>
        <span v-if="run">{{ run }}</span>
      </span>
    </button>
    <SwitchButton :on="on" :label="on ? t.on : t.off" :name="name" :disabled="busy" @toggle="$emit('toggle', $event)" />
  </li>
</template>
<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 12px;
  border-bottom: 1px solid var(--line);
}
.row:last-child {
  border-bottom: 0;
}
.open {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 2px 16px;
  padding: 12px 14px;
  text-align: left;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.open:hover {
  background: var(--hover);
}
.trigger {
  color: var(--muted);
  overflow-wrap: anywhere;
}
.state {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  color: var(--muted);
  font-size: var(--text-m);
}
@container (max-width: 620px) {
  .open {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

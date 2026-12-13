<script setup lang="ts">
import { useId } from 'vue'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ available: boolean; locked: boolean }>()
const enabled = defineModel<boolean>({ required: true })
const hint = useId()
const t = useMessages()
</script>
<template>
  <div v-if="available" class="shell-permission">
    <label>
      <input type="checkbox" v-model="enabled" :disabled="locked" :aria-describedby="hint" />
      {{ t.nativeOptions.askCommands }}
    </label>
    <p :id="hint">{{ t.nativeOptions.shellWarning }}</p>
  </div>
</template>
<style scoped>
.shell-permission {
  border-top: 1px solid var(--line);
  padding-top: 12px;
}
label {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
p {
  margin: 8px 0 0;
  font-size: var(--text-m);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useObjectMessages } from '../../../composables/use-object-messages'
import { readObjects } from '../../../../../shared/studio/ecs-objects'
import ObjectProperties from './ObjectProperties.vue'
import ObjectIndex from './ObjectIndex.vue'
const props = defineProps<{
  environment?: string | undefined
  model: string
  selected?: string | undefined
  allowed?: readonly string[] | undefined
}>()
const emit = defineEmits<{ change: [model: string]; select: [id: string] }>()
const t = useObjectMessages()
const data = computed(() => readObjects(props.model))
const chosen = ref(props.selected)
const editing = ref<'new' | 'edit'>()
const current = computed(() => data.value?.types.find((row) => row.id === chosen.value) ?? data.value?.types[0])
watch(
  () => props.selected,
  (id) => (chosen.value = id)
)
watch(
  () => [props.environment, props.allowed, props.model],
  () => (editing.value = undefined)
)
function choose(id: string) {
  chosen.value = id
  editing.value = undefined
  emit('select', id)
}
function save(json: string, id: string) {
  emit('change', json)
  choose(id)
}
</script>
<template>
  <section v-if="data" class="objects">
    <header>
      <span v-if="!environment">{{ t.example }}</span>
      <label v-if="current"
        >{{ t.type
        }}<select :value="current.id" @change="choose(($event.target as HTMLSelectElement).value)">
          <option v-for="row in data.types" :key="row.id" :value="row.id">{{ row.title }}</option>
        </select></label
      >
      <button v-if="!allowed && !editing" type="button" @click="editing = 'new'">{{ t.newType }}</button>
      <button v-if="current && !allowed && !editing" type="button" @click="editing = 'edit'">{{ t.properties }}</button>
    </header>
    <ObjectProperties
      v-if="editing && !allowed"
      :key="current?.id ?? 'new'"
      :current="editing === 'edit' ? current : undefined"
      :data="data"
      @save="save"
      @cancel="editing = undefined"
    />
    <ObjectIndex
      v-if="current && !editing"
      :key="JSON.stringify([environment, current.id])"
      :data="data"
      :type="current"
      :allowed="allowed"
      @change="emit('change', $event)"
    />
  </section>
  <p v-else role="alert">{{ t.invalid }}</p>
</template>
<style scoped>
.objects {
  display: grid;
  gap: 12px;
  min-width: 0;
  color: var(--text);
  font-size: var(--text-s);
}
.objects :deep(:is(header, footer, fieldset, nav)) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: end;
  min-width: 0;
}
.objects :deep(fieldset) {
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  padding: 12px;
}
.objects :deep(form) {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.objects :deep(label) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  color: var(--muted);
  min-width: 0;
}
.objects :deep(:is(input:not([type='checkbox']), select, button)) {
  padding: 6px 9px;
  border-radius: var(--radius-m);
  color: var(--text);
  border: 1px solid var(--field-line);
  background: var(--inset);
  min-width: 0;
  max-width: 100%;
  font: inherit;
}
.objects :deep(button) {
  cursor: pointer;
  overflow-wrap: anywhere;
}
.objects :deep(button:hover:not(:disabled)) {
  border-color: var(--text);
}
.objects :deep(button:disabled) {
  opacity: 0.55;
  cursor: default;
}
.objects :deep(small) {
  display: block;
  color: var(--text);
  width: 100%;
}
</style>

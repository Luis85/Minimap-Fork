<script setup lang="ts">
import { computed, ref } from 'vue'
import { useObjectMessages } from '../../../composables/use-object-messages'
import { valueIssue, type ObjectEntry, type ObjectType } from '../../../../../shared/studio/ecs-objects'
const props = defineProps<{ type: ObjectType; current?: ObjectEntry | undefined; entries: ObjectEntry[] }>()
const emit = defineEmits<{ save: [row: ObjectEntry]; cancel: [] }>()
const t = useObjectMessages()
const title = ref(props.current?.title ?? '')
const values = ref<Record<string, string>>({ ...props.current?.values })
const statuses = ['open', 'active', 'done'] as const
const issues = computed(() => props.type.fields.map((f) => valueIssue(props.entries, f, values.value[f.id])))
const invalid = computed(() => !title.value.trim() || issues.value.some(Boolean))
function save() {
  if (invalid.value) return
  emit('save', {
    type: props.type.id,
    id: props.current?.id ?? crypto.randomUUID(),
    title: title.value.trim(),
    revision: (props.current?.revision ?? 0) + 1,
    values: values.value
  })
}
</script>
<template>
  <form @submit.prevent="save">
    <label>{{ t.name }}<input v-model="title" required /></label>
    <label v-for="(f, i) in type.fields" :key="f.id">
      {{ f.title }}
      <select v-if="f.kind === 'reference'" v-model="values[f.id]">
        <option value="">{{ t.choose }}</option>
        <option v-for="row in entries.filter((e) => e.type === f.target)" :key="row.id" :value="row.id">
          {{ row.title }}
        </option>
      </select>
      <select v-else-if="f.kind === 'status'" v-model="values[f.id]">
        <option value="">{{ t.choose }}</option>
        <option v-for="key in statuses" :key="key" :value="key">{{ t[key] }}</option>
      </select>
      <input v-else-if="f.kind === 'date'" type="date" v-model="values[f.id]" />
      <input v-else v-model="values[f.id]" :inputmode="f.kind === 'number' ? 'decimal' : 'text'" />
      <span v-if="f.required">{{ t.mandatory }}</span>
      <small v-if="issues[i]">{{ t[issues[i]!] }}</small>
    </label>
    <footer>
      <button type="submit" :disabled="invalid">{{ t.save }}</button
      ><button type="button" @click="emit('cancel')">{{ t.cancel }}</button>
    </footer>
  </form>
</template>

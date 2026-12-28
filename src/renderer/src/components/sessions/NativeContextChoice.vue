<script setup lang="ts">
/** Die Wahl des Arbeitsstands in Übergabe und Fortsetzen, mit „ohne Arbeitsstand“ zuerst (M15). */
defineProps<{
  label: string
  none: string
  options: readonly { id: string; title: string }[]
  disabled?: boolean
  requireContext?: boolean
}>()
const chosen = defineModel<string>({ required: true })
</script>
<template>
  <label
    >{{ label
    }}<select v-model="chosen" class="work-context" :disabled="disabled">
      <option value="" :disabled="requireContext">{{ none }}</option>
      <option v-for="item in options" :key="item.id" :value="item.id">{{ item.title }}</option>
    </select></label
  >
</template>
<style scoped>
select {
  box-sizing: border-box;
  min-width: 0;
  width: 100%;
}
</style>

<script setup lang="ts">
import { m } from '../composables/use-i18n'
import { renderMessageMarkdown } from '../preview/markdown-message'
import DiffTable from '../components/ui/DiffTable.vue'
const html = renderMessageMarkdown('**x**', 'de')
</script>
<template>
  <h1 class="probe">{{ m().status.session.free }}{{ html }}</h1>
  <DiffTable :view="{ hunks: [] } as never" />
</template>
<style scoped>
.probe {
  color: var(--green);
}
</style>

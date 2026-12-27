<script setup lang="ts">
/** Ein Verweis im Bericht; „Zurück“ führt den Fokus wieder auf ihn. */
import { useTemplateRef } from 'vue'
import type { RemotePageLink } from '../../../../../shared/remote/pages'
import { useRowFocus } from '../../composables/use-view-focus'

const props = defineProps<{ text: string; to: RemotePageLink }>()
defineEmits<{ open: [] }>()
useRowFocus(useTemplateRef('link'), () => (props.to.kind === 'ticket' ? props.to.ticket : `#${props.to.pull.number}`))
</script>

<template>
  <button ref="link" type="button" data-slot="page-link" class="page-link" @click="$emit('open')">{{ text }}</button>
</template>

<style scoped>
/* Fingerbreit, ohne die Zeile höher zu machen. */
.page-link {
  display: inline;
  margin: -10px -4px;
  padding: 10px 4px;
  color: var(--accent);
  font: inherit;
  text-align: start;
  text-decoration: underline;
  text-underline-offset: 3px;
  background: none;
  border: 0;
  cursor: pointer;
}
</style>

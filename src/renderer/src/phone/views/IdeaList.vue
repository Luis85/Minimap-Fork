<script setup lang="ts">
/** Der Anfang: Ideen, die noch im Gespräch sind. Was dich braucht, steht oben. */
import { computed } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useRemoteText } from '../composables/use-remote-text'
import { sessionGroups } from '../session-groups'
import SessionRow from './SessionRow.vue'

const props = defineProps<{ ideas: RemoteRow[]; selected: string | undefined }>()
defineEmits<{ open: [row: RemoteRow]; another: [] }>()
const t = useRemoteText()
const sorted = computed(() => sessionGroups(props.ideas).flatMap(({ rows }) => rows))
</script>

<template>
  <header class="top">
    <h1 tabindex="-1">{{ t.idea.heading }}</h1>
    <button v-if="selected" type="button" class="button another" @click="$emit('another')">
      <AppIcon name="plus" />{{ t.idea.another }}
    </button>
  </header>
  <div class="scroll">
    <section v-if="sorted.length">
      <h2>{{ t.idea.talking }}</h2>
      <ul class="rows">
        <li v-for="row in sorted" :key="row.id">
          <SessionRow :row="row" stated :selected="selected === row.id" @open="$emit('open', row)" />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.another {
  flex: none;
}
</style>

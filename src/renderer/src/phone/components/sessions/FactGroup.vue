<script setup lang="ts">
/** Ein Abschnitt mit Angaben zu einem Chat, je mit Namen und Wert. */
import type { factsOf } from '../../sessions/facts'
import SheetFact from '../ui/SheetFact.vue'
import SheetGroup from '../ui/SheetGroup.vue'

defineProps<{ title: string; facts: NonNullable<ReturnType<typeof factsOf>['usage']> }>()
</script>

<template>
  <SheetGroup :title="title">
    <dl class="m-0 divide-y divide-default">
      <SheetFact v-for="[name, value, note] in facts" :key="name" :name="name" :value="value" :note="note" />
    </dl>
  </SheetGroup>
</template>

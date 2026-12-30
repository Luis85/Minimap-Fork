<script setup lang="ts">
/** Ein Abschnitt im Menü eines Chats, mit oder ohne Überschrift. */
import type { Component } from 'vue'
import MenuEntry from './MenuEntry.vue'

defineProps<{
  title?: string | undefined
  entries: {
    key: string
    title: string
    icon: Component
    /** Der Stand, etwa „08:00“. */
    state?: string | undefined
    /** Warum es gerade nicht geht. */
    refused?: string | undefined
    run: () => void
  }[]
}>()
</script>

<template>
  <section class="border-t border-default py-1 first:border-t-0" :aria-label="title">
    <h3 v-if="title" class="m-0 pt-1 text-xs font-medium text-muted">{{ title }}</h3>
    <MenuEntry
      v-for="entry in entries"
      :key="entry.key"
      :title="entry.title"
      :icon="entry.icon"
      :state="entry.state"
      :refused="entry.refused"
      @run="entry.run"
    />
  </section>
</template>

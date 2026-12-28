<script setup lang="ts">
/** Ein gezählter Abschnitt im Entwurf einer Idee: ihre Entscheidungen oder ihre Tickets. */
defineProps<{ title: string; items: { text: string; topic?: string | undefined }[] }>()
</script>

<template>
  <section>
    <h2 class="m-0 mb-1.5 text-lg font-bold text-highlighted">{{ title }}</h2>
    <ol class="m-0 grid list-none gap-2 p-0">
      <li
        v-for="(item, index) in items"
        :key="index"
        class="flex gap-3 rounded-lg border border-default bg-elevated px-3 py-2"
      >
        <span class="min-w-[2ch] flex-none text-right text-muted tabular-nums">{{ index + 1 }}</span
        ><span class="min-w-0"
          ><small v-if="item.topic" class="block text-sm text-muted">{{ item.topic }}</small>{{ item.text }}</span
        >
      </li>
    </ol>
  </section>
</template>

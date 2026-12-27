<script setup lang="ts">
/** Die Sessions, denen sich von hier aus schreiben lässt, zuletzt benutzte zuerst, mit Suche (remote-control/269). */
import { computed, ref } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import SessionRow from '../sessions/SessionRow.vue'

defineEmits<{ close: [] }>()
const t = useRemoteText()
const { target } = usePhone()
const query = ref('')
const wanted = computed(() => query.value.trim().toLocaleLowerCase())
const found = computed(() =>
  target.choices.value.filter(({ title, project }) => `${title} ${project}`.toLocaleLowerCase().includes(wanted.value))
)
</script>

<template>
  <BottomSheet :title="t.target.choose" steady @close="$emit('close')">
    <div class="sticky top-0 z-1 bg-elevated px-4 pt-1 pb-2">
      <input
        v-model="query"
        class="w-full rounded-xl border-accented bg-elevated px-3 text-default placeholder:text-dimmed"
        type="search"
        enterkeyhint="search"
        autocapitalize="off"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
        :placeholder="t.target.find"
        :aria-label="t.target.find"
        @keydown.enter.prevent
      />
    </div>
    <div class="px-1">
      <SessionRow v-for="row in found" :key="row.id" :row="row" @open="target.choose(row)" />
    </div>
    <p v-if="!found.length" class="m-0 px-4 py-2.5 text-sm text-muted" role="status">
      {{ wanted ? t.target.none : t.target.empty }}
    </p>
  </BottomSheet>
</template>

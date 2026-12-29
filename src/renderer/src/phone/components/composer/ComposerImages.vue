<script setup lang="ts">
/** Bilder und Dateien über dem Text eines Eingabefelds und was über sie zu sagen ist. */
import type { ImageInput } from '../../composables/use-images'
import FileList from './FileList.vue'
import ImageList from './ImageList.vue'
import MentionList from '../mentions/MentionList.vue'

defineProps<{
  images: ImageInput
  locked: boolean
  /** Was die Nachricht aufhält oder schiefging, oder ein bloßer Stand. */
  note: string | undefined
  problem: boolean
}>()
defineEmits<{ emptied: [] }>()
</script>

<template>
  <div v-if="images.count || images.mentions.list.length || images.reading || note" class="images">
    <ImageList
      v-if="images.list.length || images.reading"
      :images="images"
      :locked="locked"
      @emptied="$emit('emptied')"
    />
    <FileList v-if="images.files.length" :images="images" :locked="locked" @emptied="$emit('emptied')" />
    <MentionList
      v-if="images.mentions.list.length"
      :mentions="images.mentions"
      :locked="locked"
      @emptied="$emit('emptied')"
    />
    <p v-if="note" :class="{ problem }">{{ note }}</p>
  </div>
</template>

<style scoped>
.images {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 6px 4px 4px;
}

p {
  margin: 0;
  padding: 0 4px;
  color: var(--muted);
  font-size: var(--text-m);
}

.problem {
  color: var(--amber);
  font-weight: 600;
}

/* Wenig Höhe, quer oder neben der Tastatur: Bilder klein, der Hinweis daneben. */
:global(:root[data-low='true'] .remote .phone-composer .images) {
  grid-template-columns: minmax(0, auto) minmax(min-content, 1fr);
  align-items: center;
}

:global(:root[data-low='true'] .remote .phone-composer .images li) {
  width: 56px;
  height: 56px;
}
</style>

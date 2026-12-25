<script setup lang="ts">
/**
 * Die Bilder über dem Text eines Eingabefelds und, nach dem Plus, woher ein weiteres kommt: aus der Zwischenablage oder
 * aus den Fotos. „Einfügen“ braucht einen eigenen Knopf, weil iOS es im Textfeld bei einem Bild nicht anbietet.
 */
import { computed } from 'vue'
import { ClipboardPaste, Image, X } from '@lucide/vue'
import type { ImageInput } from '../composables/use-images'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  images: ImageInput
  /** Ob die Knöpfe für ein weiteres dastehen. */
  adding: boolean
  locked: boolean
  /** Die Nachricht wartet, bis der laufende Auftrag fertig ist. */
  waits: boolean
}>()
const emit = defineEmits<{ added: [] }>()
const t = useRemoteText()
const note = computed(() => {
  const { problem, reading, list, allowed } = props.images
  if (reading) return t.value.images.reading
  if (problem) return t.value.images.problem[problem]
  if (list.length && !allowed) return t.value.images.problem.model
  return props.waits && list.length ? t.value.images.waits : undefined
})
async function take(work: Promise<void>): Promise<void> {
  await work
  if (!props.images.problem) emit('added')
}
function pick(event: Event): void {
  const field = event.target
  if (!(field instanceof HTMLInputElement)) return
  const files = [...(field.files ?? [])]
  // Dasselbe Foto noch einmal zu wählen, soll wieder zählen.
  field.value = ''
  if (files.length) void take(props.images.add(files))
}
</script>

<template>
  <div v-if="images.list.length || adding || note" class="images">
    <ul v-if="images.list.length" :aria-label="t.images.attached(images.list.length)">
      <li v-for="(url, index) in images.list" :key="url">
        <img :src="url" :alt="t.images.one(index + 1)" />
        <button
          type="button"
          :aria-label="t.images.remove(index + 1)"
          :disabled="locked"
          @mousedown.prevent
          @click="images.remove(index)"
        >
          <X aria-hidden="true" />
        </button>
      </li>
    </ul>
    <div v-if="adding" class="ways">
      <button
        v-if="images.pastes"
        type="button"
        class="button"
        :disabled="locked || images.reading"
        @mousedown.prevent
        @click="take(images.paste())"
      >
        <ClipboardPaste aria-hidden="true" />{{ t.images.paste }}
      </button>
      <label class="button" :class="{ disabled: locked || images.reading }">
        <Image aria-hidden="true" />{{ t.images.pick }}
        <input type="file" accept="image/*" multiple :disabled="locked || images.reading" @change="pick" />
      </label>
    </div>
    <p v-if="note" role="status">{{ note }}</p>
  </div>
</template>

<style scoped>
.images {
  display: grid;
  flex: 1 0 100%;
  gap: 8px;
  min-width: 0;
  padding: 6px 4px 4px;
}

ul {
  display: flex;
  gap: 10px;
  margin: 0;
  padding: 0;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
}

li {
  position: relative;
  flex: none;
  width: 64px;
  height: 64px;
}

img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  box-sizing: border-box;
}

/* Der Knopf füllt die Ecke fingerbreit, zu sehen ist nur der Kreis. */
li button {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  width: 44px;
  height: 44px;
  padding: 4px;
  color: var(--text);
  background: none;
  border: 0;
  border-radius: var(--radius-l);
}

li button svg {
  width: 20px;
  height: 20px;
  padding: 3px;
  box-sizing: border-box;
  background: var(--base);
  border-radius: var(--radius-round);
}

.ways {
  display: flex;
  gap: 8px;
}

.ways .button {
  position: relative;
  flex: 1;
  justify-content: center;
  gap: 8px;
}

.ways svg {
  width: 18px;
  height: 18px;
}

.ways input {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

.ways .button:has(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.ways .disabled {
  opacity: 0.6;
}

p {
  margin: 0;
  padding: 0 4px;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>

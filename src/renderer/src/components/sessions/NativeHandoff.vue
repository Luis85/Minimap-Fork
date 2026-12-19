<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useNativeHandoff, type HandoffProps } from '../../composables/use-native-handoff'
import NativeHandoffForm from './NativeHandoffForm.vue'
import NativeHandoffLinks from './NativeHandoffLinks.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import { scopeHeading, scopeSourceLine } from '../../sessions/native-handoff-scope'
const props = defineProps<HandoffProps>()
const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeHandoff)
const close = () => emit('close')
const form = useNativeHandoff(props, close)
const {
  info,
  preview,
  created,
  files,
  target,
  place,
  terminal,
  content,
  long,
  stale,
  ready,
  blocked,
  busy,
  failure,
  label,
  prepare,
  confirm,
  pinned,
  changed,
  words
} = form
const links = computed(() => (created.value ? [created.value] : (info.value?.links ?? [])))
const reviewing = computed(() => !!preview.value && !created.value)
const paused = computed(() => props.snapshot.phase === 'active')
const problem = computed(() => {
  if (stale.value) return t.value.changed
  if (changed.value) return t.value.scopeChanged
  return long.value ? t.value.tooLong : failure.value
})
const name = computed(() => target.value && label(target.value))
const description = computed(() => (terminal.value ? t.value.cli : t.value.mode))
const action = computed(() => (terminal.value ? t.value.send : t.value.confirm))
</script>
<template>
  <ModalDialog class="modal-dialog handoff" :aria-label="t.title" :busy="busy" return-focus @close="close">
    <h2>{{ t.title }}</h2>
    <p v-if="created" role="status">{{ t.success }}</p>
    <template v-else-if="preview">
      <strong>{{ name }}</strong>
      <code>{{ place?.path }}</code>
      <p>{{ description }}</p>
      <ul v-if="pinned.length" class="chosen" :aria-label="t.chosen">
        <li v-for="item in pinned" :key="item.key">
          <strong>{{ scopeHeading(item, words) }}</strong>
          <span v-for="source in item.sources" :key="source.sourceId">{{ scopeSourceLine(source, words) }}</span>
        </li>
      </ul>
      <pre>{{ content }}</pre>
      <p v-if="!terminal">{{ files.join(' · ') }}</p>
      <p>{{ t.sensitive }}</p>
    </template>
    <NativeHandoffForm v-else :form="form" />
    <NativeHandoffLinks v-if="!reviewing" :links="links" :session-id="snapshot.sessionId" @close="close" />
    <p v-if="problem" role="alert">{{ problem }}</p>
    <p v-if="paused" role="status">{{ t.paused }}</p>
    <div class="buttons">
      <button class="button quiet" type="button" :disabled="busy" @click="close">{{ t.dismiss }}</button>
      <template v-if="reviewing">
        <button class="button" type="button" :disabled="busy" @click="preview = undefined">{{ t.back }}</button>
        <button class="button primary confirm" type="button" :disabled="busy || blocked" @click="confirm">
          {{ action }}
        </button>
      </template>
      <button v-else-if="!created" class="button primary prepare" type="button" :disabled="!ready" @click="prepare">
        {{ t.prepare }}
      </button>
    </div>
  </ModalDialog>
</template>
<style scoped>
.handoff[open] {
  width: min(580px, 92vw);
  max-height: 85vh;
  overflow: auto;
  display: grid;
  gap: 12px;
  padding: 18px;
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
h2 {
  font-size: var(--text-base);
  margin: 0;
}
pre {
  max-height: 22vh;
  overflow: auto;
  background: var(--inset);
  padding: 10px;
  border-radius: var(--radius-m);
  white-space: pre-wrap;
  user-select: text;
}
p {
  color: var(--muted);
  margin: 0;
  line-height: 1.55;
}
.buttons {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.buttons {
  justify-content: flex-end;
}
.chosen {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.chosen li {
  display: grid;
  gap: 2px;
}
.chosen span {
  color: var(--muted);
  font-size: var(--text-s);
}
[role='alert'] {
  color: var(--red);
}
</style>

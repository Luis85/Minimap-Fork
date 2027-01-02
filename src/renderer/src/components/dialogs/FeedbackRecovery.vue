<script setup lang="ts">
/** Bei einer unlesbaren Entwurfsdatei bleibt der Editor gesperrt, bis das Profil wieder lesbar ist. */
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { trapTab } from '../../menus/focus-trap'
import { useFeedbackStore } from '../../stores/feedback'
import LoadingNotice from '../ui/LoadingNotice.vue'

const emit = defineEmits<{ retry: []; restart: [token: string] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const retry = useTemplateRef('retry')
const question = useTemplateRef('question')
const cancel = useTemplateRef('cancel')
const backup = computed(() => (feedback.recovery?.kind === 'backup' ? feedback.recovery : undefined))
const move = computed(() => (feedback.recovery?.kind === 'move' ? feedback.recovery : undefined))
const progress = computed(() => {
  const action = feedback.activity
  if (action === 'preparing' || action === 'backingUp') return words.value[action]
  return undefined
})
const problem = computed(() => {
  if (feedback.reason === 'feedback-changed') return words.value.backupChanged
  if (feedback.reason === 'feedback-busy') return words.value.backupBusy
  return feedback.message
})

function focus() {
  if (cancel.value) cancel.value.focus()
  else retry.value?.focus()
}

onMounted(focus)
watch(
  () => feedback.activity,
  (action) => {
    if (!action) focus()
  },
  { flush: 'post' }
)

async function back() {
  feedback.cancelRestart()
  await nextTick()
  focus()
}

// Der Klick muss zum gezeigten Sicherungsziel gehören, auch nach Abbruch und neuer Vorbereitung.
const confirmation = computed(() => {
  const token = backup.value?.token
  return {
    click(event: MouseEvent) {
      if (!token || event.detail > 1) return
      emit('restart', token)
    }
  }
})

defineExpose({ back })
</script>

<template>
  <div
    v-if="backup"
    class="recovery"
    ref="question"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="feedback-backup-title"
    aria-describedby="feedback-backup-effect feedback-backup-files"
    @keydown.tab="trapTab(question, $event, { preventScroll: false })"
  >
    <h2 id="feedback-backup-title">{{ words.backupTitle }}</h2>
    <p id="feedback-backup-effect">{{ words.backupWarning }}</p>
    <dl id="feedback-backup-files">
      <dt>{{ words.source }}</dt>
      <dd>{{ backup.source }}</dd>
      <dt>{{ words.backupPath }}</dt>
      <dd>{{ backup.path }}</dd>
    </dl>
    <div class="choices">
      <button ref="cancel" type="button" class="button" @click="back">{{ words.cancel }}</button>
      <button :key="backup.token" type="button" class="button danger" v-on="confirmation">{{ words.restart }}</button>
    </div>
  </div>
  <div v-else class="recovery">
    <LoadingNotice v-if="progress" :label="progress" />
    <p v-else role="alert">{{ problem }}</p>
    <template v-if="move">
      <p>{{ words.moveFile }}</p>
      <p class="path">{{ move.path }}</p>
    </template>
    <p v-else>{{ words.backupHelp }}</p>
    <div class="choices">
      <button
        v-if="!move"
        type="button"
        class="button"
        :disabled="!!feedback.activity"
        @click="feedback.prepareRestart()"
      >
        {{ words.prepareBackup }}
      </button>
      <button ref="retry" type="button" class="button" :disabled="!!feedback.activity" @click="emit('retry')">
        {{ words.retryOpen }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.recovery {
  display: grid;
  gap: 12px;
  padding: 16px;
  overflow-wrap: anywhere;
}

h2,
p,
dl,
dd {
  margin: 0;
}

dl {
  display: grid;
  gap: 4px;
}

dt {
  color: var(--muted);
}

dd,
.path {
  user-select: text;
  white-space: pre-wrap;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.button {
  max-width: 100%;
  white-space: normal;
}
</style>

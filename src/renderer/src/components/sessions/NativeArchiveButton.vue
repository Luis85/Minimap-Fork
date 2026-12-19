<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Session } from '../../../../shared/session'
import { useMessages } from '../../composables/use-i18n'
import { useSessionsStore } from '../../stores/sessions'
import { useNoticesStore, NOTICE_TTL } from '../../stores/notices'

/** Archivieren unter „Beendet“, Wiederherstellen im Archiv: für Agenten-Sessions (native-agent-sessions/56). */
const props = defineProps<{ session: Session }>()
const sessions = useSessionsStore()
const notices = useNoticesStore()
const t = useMessages()
const restore = computed(() => !!props.session.archived)
const pending = ref(false)

async function submit() {
  if (pending.value) return
  pending.value = true
  try {
    const { id } = props.session
    const result = await (restore.value ? sessions.unarchive(id) : sessions.archive(id))
    if (!result.ok)
      notices.show({ kind: 'window', tone: 'error', text: result.failure.message, ttl: NOTICE_TTL.window })
  } catch {
    const text = t.value.nativeChat.nativeManagement.failed
    notices.show({ kind: 'window', tone: 'error', text, ttl: NOTICE_TTL.window })
  } finally {
    pending.value = false
  }
}
</script>
<template>
  <button type="button" class="button quiet" :disabled="pending" @click.stop="submit">
    {{ restore ? t.sidebar.menu.unarchive : t.sidebar.menu.archive }}
  </button>
</template>

<script setup lang="ts">
/** Die Freigabe gilt für den geprüften Stand. Profil und Baum bleiben Text, auch wenn sie Markup enthalten. */
import { computed, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { covers, GRANT_LEVELS, type GrantLevel } from '../../../../shared/agent-api/access'
import type { AgentOverview } from '../../../../shared/contract/minimap-agents'
import { useInboxProfileMessages } from '../../composables/use-inbox-profile-messages'
import { useEnvironmentStore } from '../../stores/environment'
import { useInboxAgents } from '../../stores/inbox-agents'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ agent: string; access: NonNullable<AgentOverview['activation']> }>()
const emit = defineEmits<{ close: [] }>()
const t = useInboxProfileMessages()
const words = computed(() => t.value.inboxProfile.minimapAgent.activation)
const title = useId()
const agents = useInboxAgents()
const folder = useEnvironmentStore()
const preview = shallowRef<Awaited<ReturnType<typeof agents.previewActivation>>>()
const loading = ref(props.access.canActivate)
const busy = ref(false)
const failed = ref(false)
const level = ref<GrantLevel>('view')
const levels = computed(() => GRANT_LEVELS.filter((one) => preview.value && covers(preview.value.requested, one)))

watch(
  () => folder.environment?.path,
  () => emit('close')
)
onMounted(async () => {
  if (!props.access.canActivate) return
  const next = await agents.previewActivation(props.agent)
  preview.value = next
  if (next?.granted && props.access.state === 'active' && covers(next.requested, next.granted))
    level.value = next.granted
  loading.value = false
})

async function apply(action: 'activate' | 'revoke') {
  if (busy.value) return
  const current = preview.value
  if (action === 'activate' && (!props.access.canActivate || !current || !levels.value.includes(level.value))) return
  if (action === 'revoke' && !props.access.canRevoke) return
  busy.value = true
  failed.value = false
  try {
    const ok =
      action === 'revoke'
        ? await agents.revokeActivation(props.agent)
        : current && (await agents.activate(props.agent, current.revision, level.value))
    if (ok) emit('close')
    else failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <ModalDialog
    class="modal-dialog activation-dialog"
    :aria-labelledby="title"
    :busy="busy"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 :id="title">{{ words.title }}</h1>
      <button
        type="button"
        class="button quiet close"
        :disabled="busy"
        :aria-label="t.inboxProfile.close"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <section>
      <p class="identity">@{{ agent }}<span v-if="folder.environment"> · {{ folder.environment.path }}</span></p>
      <dl>
        <dt>{{ words.effective }}</dt>
        <dd>{{ t.agentAccess.levels[access.effective] }}</dd>
        <template v-if="preview && access.canActivate">
          <dt>{{ words.requested }}</dt>
          <dd>{{ t.agentAccess.levels[preview.requested] }}</dd>
          <dt>{{ words.grant }}</dt>
          <dd class="segmented" role="group" :aria-label="words.grant">
            <button
              type="button"
              v-for="one in levels"
              :key="one"
              :aria-pressed="level === one"
              :disabled="busy"
              @click="level = one"
            >
              {{ t.agentAccess.levels[one] }}
            </button>
          </dd>
        </template>
      </dl>
      <template v-if="access.canActivate && preview">
        <h2>{{ words.profile }}</h2>
        <pre>{{ preview.profile }}</pre>
        <h2>{{ words.tree }}</h2>
        <pre>{{ preview.tree }}</pre>
        <h2>{{ words.tools }}</h2>
        <ul v-if="preview.tools.length">
          <li v-for="tool in preview.tools" :key="tool">{{ tool }}</li>
        </ul>
        <p v-else>{{ words.empty }}</p>
      </template>
      <p v-else-if="access.canActivate" role="status">{{ loading ? words.loading : words.unavailable }}</p>
    </section>
    <footer class="dialog-actions">
      <span v-if="failed" role="alert">{{ words.failed }}</span>
      <button v-if="access.canRevoke" type="button" class="button" :disabled="busy" @click="apply('revoke')">
        {{ words.revoke }}
      </button>
      <button
        v-if="access.canActivate && preview"
        type="button"
        class="button primary"
        :disabled="busy"
        @click="apply('activate')"
      >
        {{ access.state === 'inactive' ? words.activate : words.renew }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.activation-dialog {
  width: min(660px, calc(100vw - 24px));
  overflow-wrap: anywhere;
}
.activation-dialog[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
}
section {
  padding: 14px 16px;
  background: var(--base);
  overflow: auto;
}
.identity {
  margin: 0;
  font-weight: 600;
}
dl {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 1fr);
  gap: 8px 16px;
  align-items: center;
}
dt {
  color: var(--muted);
}
dd {
  margin: 0;
  justify-self: start;
}
h2 {
  margin: 18px 0 6px;
  font-size: var(--text-m);
}
pre {
  margin: 0;
  padding: 12px;
  white-space: pre-wrap;
  background: var(--inset);
  border-radius: var(--radius-m);
}
@media (max-width: 480px) {
  dl {
    grid-template-columns: 1fr;
  }
}
</style>

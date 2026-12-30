<script setup lang="ts">
/**
 * Eine Bitte prüfen und entscheiden (checks/11). Der Dialog behält, was er zeigte: Ändert es sich, sagt er das, und
 * freigeben geht erst mit dem neuen Stand vor Augen.
 */
import { computed, ref, shallowRef } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowGrantRequestsStore, type DecideProblem } from '../../../stores/workflow-grant-requests'
import type { GrantRequest } from '../../../../../shared/workflows/grant-requests'
import AppIcon from '../../ui/AppIcon.vue'
import ModalDialog from '../../ui/ModalDialog.vue'
import GrantRequestRights from './GrantRequestRights.vue'
import GrantRequestSources from './GrantRequestSources.vue'

const props = defineProps<{ request: GrantRequest }>()
const emit = defineEmits<{ close: [] }>()
const store = useWorkflowGrantRequestsStore()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const shown = shallowRef(props.request)
const problem = ref<DecideProblem>()
const current = computed(() => store.items.find(({ id }) => id === shown.value.id))
const outdated = computed(() => !!current.value && current.value.seen !== shown.value.seen)
const gone = computed(() => !store.busy && !current.value)
const notice = computed(() => {
  if (gone.value) return l.value.gone
  if (outdated.value) return l.value.outdated
  return problem.value ? l.value.failed : ''
})
function showCurrent() {
  if (current.value) shown.value = current.value
  problem.value = undefined
}
async function decide(decision: 'grant' | 'decline') {
  problem.value = await store.decide({ request: shown.value.id, seen: shown.value.seen, decision })
  if (!problem.value) emit('close')
}
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog grant-request"
    aria-labelledby="grant-request-title"
    :busy="store.busy"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <div>
        <h1 id="grant-request-title">{{ l.heading(shown.name) }}</h1>
        <p class="subtitle">{{ l.asks(shown.askers.join(', ')) }}: {{ shown.reason }}</p>
      </div>
      <button class="button quiet close" type="button" :aria-label="l.close" @click="emit('close')">
        <AppIcon name="close" />
      </button>
    </header>
    <div class="content">
      <p v-if="notice" class="notice" role="alert">
        {{ notice }}
        <button v-if="outdated" class="button" type="button" data-action="show-current" @click="showCurrent">
          {{ l.show }}
        </button>
      </p>
      <GrantRequestRights :rights="shown.rights" />
      <GrantRequestSources :request="shown" />
    </div>
    <footer class="dialog-actions">
      <button
        class="button"
        type="button"
        data-decision="decline"
        :disabled="store.busy || gone"
        @click="decide('decline')"
      >
        {{ l.decline }}
      </button>
      <button
        class="button primary"
        type="button"
        data-decision="grant"
        :disabled="store.busy || gone || outdated"
        @click="decide('grant')"
      >
        {{ l.approve }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.grant-request {
  width: min(760px, calc(100vw - 32px));
  max-height: calc(100vh - 36px);
}
/* `[open]`, damit ein geschlossener Dialog verborgen bleibt. */
.grant-request[open] {
  display: flex;
  flex-direction: column;
}
.subtitle {
  overflow-wrap: anywhere;
}
.content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 14px;
  overflow: auto;
}
.notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
}
</style>

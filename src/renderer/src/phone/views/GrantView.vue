<script setup lang="ts">
/**
 * Eine Bitte prüfen und entscheiden (checks/11): dieselben Rechte und Änderungen wie am Rechner. Freigeben fragt ein
 * zweites Mal. Fehlt Inhalt, geht es nur am Rechner. Was gezeigt ist, bleibt stehen, bis man den neuen Stand holt.
 */
import { computed, ref, shallowRef } from 'vue'
import { fullyShown } from '../../../../shared/workflows/grant-requests'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import { useMessages } from '../../composables/use-i18n'
import GrantRequestRights from '../../components/workflows/grants/GrantRequestRights.vue'
import GrantRequestSources from '../../components/workflows/grants/GrantRequestSources.vue'
import { sendGrant, type GrantOutcome } from '../api/grants'
import { useConnection } from '../composables/use-connection'
import ConfirmDock from '../docks/ConfirmDock.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  grant: RemoteGrant
  /** Der heutige Stand in der Liste; ohne ihn ist die Bitte nicht mehr offen. */
  current: RemoteGrant | undefined
}>()
const emit = defineEmits<{
  back: []
  /** Entschieden; der Text sagt, wie. */
  decided: [text: string]
  /** Die Liste neu lesen. */
  refresh: []
}>()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const { online, send } = useConnection()
const shown = shallowRef(props.grant)
const request = computed(() => shown.value.request)
const complete = computed(() => fullyShown(request.value))
const outdated = computed(() => !!props.current && props.current.request.seen !== request.value.seen)
const asking = ref(false)
const busy = ref(false)
const problem = ref<Exclude<GrantOutcome, 'done'>>()
const gone = computed(() => !busy.value && !props.current)
const notice = computed(() => {
  if (gone.value) return l.value.gone
  if (outdated.value) return l.value.outdated
  if (problem.value) return problem.value === 'incomplete' ? l.value.onComputer : l.value.failed
  return complete.value ? '' : l.value.onComputer
})
const locked = computed(() => !online.value || busy.value || gone.value || outdated.value)

function showCurrent(): void {
  if (props.current) shown.value = props.current
  problem.value = undefined
  asking.value = false
}
async function decide(decision: 'grant' | 'decline'): Promise<void> {
  asking.value = false
  busy.value = true
  const outcome = await sendGrant(send, shown.value, decision)
  busy.value = false
  emit('refresh')
  if (outcome === 'done') emit('decided', decision === 'grant' ? l.value.approved : l.value.declined)
  else problem.value = outcome
}
</script>

<template>
  <article>
    <ViewHeader :title="l.heading(request.name)" @back="$emit('back')" />
    <div v-if="notice" class="notice line" role="alert">
      <span>{{ notice }}</span>
      <button v-if="outdated" type="button" class="button" data-action="show-current" @click="showCurrent">
        {{ l.show }}
      </button>
    </div>
    <div class="scroll content" tabindex="0" :aria-label="request.name">
      <p>{{ l.asks(request.askers.join(', ')) }} · {{ shown.project }}: {{ request.reason }}</p>
      <GrantRequestRights :rights="request.rights" />
      <GrantRequestSources :request="request" />
    </div>
    <ConfirmDock
      v-if="asking"
      :question="l.confirm"
      :action="l.confirmYes"
      :locked="locked"
      @confirm="decide('grant')"
      @cancel="asking = false"
    />
    <div v-else class="dock choice">
      <button type="button" class="button" data-decision="decline" :disabled="locked" @click="decide('decline')">
        {{ l.decline }}
      </button>
      <button
        type="button"
        class="button primary"
        data-decision="grant"
        :disabled="locked || !complete"
        @click="asking = true"
      >
        {{ l.approve }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 12px;
}

p {
  margin: 0;
  overflow-wrap: anywhere;
}

.line {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
</style>

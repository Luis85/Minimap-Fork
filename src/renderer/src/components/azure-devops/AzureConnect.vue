<script setup lang="ts">
/**
 * Verbinden (azure-devops/02): Organisation und Projekt, vorbelegt aus `origin`; die laufende Prüfung; oder die
 * Verbindung aus dem Repository, die auf diesem Rechner noch niemand bestätigt hat. Verbunden wird erst nach der Rückfrage.
 */
import { computed, ref, watch } from 'vue'
import {
  BACKLOG_PATH,
  CONNECTION_PATH,
  isOrganization,
  isProject,
  organizationUrl,
  type AzureConnection
} from '../../../../shared/azure-devops/connection'
import { useMessages } from '../../composables/use-i18n'
import { useAzureDevOpsStore } from '../../stores/azure-devops'
import LoadingNotice from '../ui/LoadingNotice.vue'
import AzureQuestion from './AzureQuestion.vue'
import AzureReason from './AzureReason.vue'

const t = useMessages()
const store = useAzureDevOpsStore()
const organization = ref('')
const project = ref('')
const suggestion = computed(() => (store.state?.kind === 'none' ? store.state.suggestion : undefined))
const given = computed(() => (store.state?.kind === 'unconfirmed' ? store.state : undefined))
// Nur in leere Felder: Was der Nutzer schrieb, bleibt.
watch(
  suggestion,
  (next) => {
    if (!next || organization.value || project.value) return
    organization.value = next.organization
    project.value = next.project
  },
  { immediate: true }
)

const typed = computed<AzureConnection>(() => ({
  organization: organization.value.trim(),
  project: project.value.trim()
}))
const invalidOrganization = computed(() => !!typed.value.organization && !isOrganization(typed.value.organization))
const invalidProject = computed(() => !!typed.value.project && !isProject(typed.value.project))
const ready = computed(() => isOrganization(typed.value.organization) && isProject(typed.value.project))

/** Was die Rückfrage nennt, steht fest, solange sie offen ist: Bestätigt wird genau das Gezeigte. */
const asked = ref<AzureConnection>()
function ask(target: AzureConnection): void {
  asked.value = { ...target }
}
function confirm(): void {
  const target = asked.value
  asked.value = undefined
  if (target) void store.connect(target)
}
</script>

<template>
  <div v-if="store.state?.kind === 'checking'" class="given">
    <dl>
      <dt>{{ t.azureDevOps.organization }}</dt>
      <dd>{{ store.state.connection.organization }}</dd>
      <dt>{{ t.azureDevOps.project }}</dt>
      <dd>{{ store.state.connection.project }}</dd>
    </dl>
    <LoadingNotice :label="t.azureDevOps.checking" />
    <button type="button" class="button" @click="store.cancel()">{{ t.azureDevOps.cancel }}</button>
  </div>
  <div v-else-if="given" class="given">
    <p class="attention" role="status">
      {{ given.before ? t.azureDevOps.changedConnection : t.azureDevOps.unconfirmed }}
    </p>
    <dl>
      <dt>{{ t.azureDevOps.organization }}</dt>
      <dd>{{ given.connection.organization }}</dd>
      <dt>{{ t.azureDevOps.project }}</dt>
      <dd>{{ given.connection.project }}</dd>
      <template v-if="given.before">
        <dt>{{ t.azureDevOps.before }}</dt>
        <dd>{{ given.before.organization }} / {{ given.before.project }}</dd>
      </template>
    </dl>
    <AzureReason v-if="store.reason" :reason="store.reason" />
    <button type="button" class="button primary" @click="ask(given.connection)">{{ t.azureDevOps.review }}</button>
  </div>
  <form v-else class="form-dialog" @submit.prevent="ready && ask(typed)">
    <label class="field">
      <span class="caption"
        >{{ t.azureDevOps.organization
        }}<small v-if="suggestion && organization === suggestion.organization">
          · {{ t.azureDevOps.fromOrigin }}</small
        ></span
      >
      <input
        v-model="organization"
        autocomplete="off"
        spellcheck="false"
        :aria-invalid="invalidOrganization"
        aria-describedby="azure-organization-error"
      />
      <span id="azure-organization-error" class="error" role="alert">{{
        invalidOrganization ? t.azureDevOps.invalidName : ''
      }}</span>
    </label>
    <label class="field">
      <span class="caption"
        >{{ t.azureDevOps.project
        }}<small v-if="suggestion && project === suggestion.project"> · {{ t.azureDevOps.fromOrigin }}</small></span
      >
      <input
        v-model="project"
        autocomplete="off"
        spellcheck="false"
        :aria-invalid="invalidProject"
        aria-describedby="azure-project-error"
      />
      <span id="azure-project-error" class="error" role="alert">{{
        invalidProject ? t.azureDevOps.invalidProject : ''
      }}</span>
    </label>
    <AzureReason v-if="store.reason" :reason="store.reason" />
    <button type="submit" class="button primary" :disabled="!ready">
      {{ store.reason ? t.azureDevOps.retry : t.azureDevOps.connect }}
    </button>
  </form>
  <AzureQuestion
    v-if="asked"
    :title="t.azureDevOps.confirmTitle"
    :action="t.azureDevOps.connect"
    @close="asked = undefined"
    @confirm="confirm"
  >
    <dl class="facts">
      <dt>{{ t.azureDevOps.organization }}</dt>
      <dd>{{ asked.organization }}</dd>
      <dt>{{ t.azureDevOps.project }}</dt>
      <dd>{{ asked.project }}</dd>
      <dt>{{ t.azureDevOps.address }}</dt>
      <dd class="mono">{{ organizationUrl(asked.organization) }}</dd>
      <dt>{{ t.azureDevOps.inRepository }}</dt>
      <dd class="mono">
        <ul>
          <li>{{ CONNECTION_PATH }}</li>
          <li>{{ BACKLOG_PATH }}*.md</li>
        </ul>
      </dd>
      <dt>{{ t.azureDevOps.visibleTo }}</dt>
      <dd>{{ t.azureDevOps.everyone }}</dd>
    </dl>
  </AzureQuestion>
</template>

<style scoped>
form,
.given {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 420px;
}
form > .button,
.given > .button {
  align-self: flex-start;
}
.error:empty {
  display: none;
}
.given p {
  margin: 0;
}
.attention {
  color: var(--amber);
}
.given dl {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 6px 14px;
  margin: 0;
}
.given dt {
  color: var(--muted);
}
.given dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>

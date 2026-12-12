<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxStore } from '../../stores/inbox'
import {
  changed,
  contact,
  contactsOf,
  deadEnds,
  newTeam,
  teamCommand,
  teams,
  type TeamName,
  type Member
} from '../../agent-inbox/team'
import { profileProblem } from '../../agent-inbox/profiles'
import type { InboxProfileWrite } from '../../../../shared/agent-inbox/profile-edit'
import type { InboxDiagnostic } from '../../../../shared/agent-inbox/model'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ mode: 'team' | 'matrix' }>()
const emit = defineEmits<{ close: [] }>()
const store = useInboxStore()
const t = useMessages()
const words = computed(() => t.value.inboxProfile)
const team = ref<TeamName>('review')
const matrix = props.mode === 'matrix'
const members = ref<Member[]>([])
const pending = ref(false)
const warning = ref<InboxDiagnostic['reason']>()
const prepared = ref<InboxProfileWrite[]>([])
const reviewing = computed(() => prepared.value.length > 0)
const saved = ref(new Set<string>())
const selected = computed(() => members.value.filter((m) => m.chosen))
const changes = computed(() => selected.value.filter((row) => !locked(row) && changed(row)))
const targets = computed(() => {
  const map = new Map(store.profiles.map((p) => ['agent:' + p.id, p.name]))
  for (const row of selected.value) map.set('agent:' + row.id, row.fields.name)
  map.set('human:owner', t.value.inbox.owner)
  return [...map.entries()].map(([id, name]) => ({ id, name }))
})
const blocked = computed(() => {
  const nodes = new Map(store.profiles.map((p) => [p.id, p.allowedTargets]))
  for (const row of selected.value) nodes.set(row.id, contactsOf(row, members.value))
  return deadEnds([...nodes].map(([id, targets]) => ({ id, targets })))
})
function locked(row: Member) {
  return (!matrix && !!row.existing) || saved.value.has(row.id)
}
function rebuild() {
  members.value = matrix ? store.profiles.map(contact) : newTeam(team.value, words.value.presets, store.profiles)
  warning.value = undefined
  prepared.value = []
}
watch(team, rebuild, { immediate: true })
watch(
  () => store.profiles,
  () => {
    if (matrix && !members.value.length) rebuild()
  }
)

async function prepare(
  row: Member
): Promise<{ command: InboxProfileWrite; reason?: never } | { reason: InboxDiagnostic['reason']; command?: never }> {
  let version: string | undefined
  if (row.existing) {
    const current = await store.openProfile(row.id)
    if ('reason' in current) return current
    if (!current.profile || JSON.stringify(current.profile) !== JSON.stringify(row.existing))
      return { reason: 'changed' } as const
    version = current.version
  }
  const command = teamCommand(row, members.value, version)
  const preview = await store.previewProfile(command)
  if ('reason' in preview) return preview
  return { command: { ...command, approval: preview.approval } }
}
async function inspect() {
  if (pending.value || !changes.value.length) return
  warning.value = undefined
  pending.value = true
  const checked: InboxProfileWrite[] = []
  for (const row of changes.value) {
    const result = await prepare(row)
    if (result.command) checked.push(result.command)
    else {
      warning.value = result.reason
      break
    }
  }
  if (!warning.value) prepared.value = checked
  pending.value = false
}
async function apply() {
  if (pending.value || !reviewing.value) return
  pending.value = true
  for (const command of prepared.value) {
    const result = await store.saveProfile(command)
    if ('reason' in result) {
      warning.value = result.reason
      break
    }
    saved.value.add(result.id)
  }
  pending.value = false
  prepared.value = []
  if (!warning.value) emit('close')
}
function back() {
  if (reviewing.value) prepared.value = []
  else emit('close')
}
</script>
<template>
  <ModalDialog
    class="modal-dialog team-dialog"
    aria-labelledby="team-title"
    :busy="pending"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="team-title">{{ reviewing ? words.reviewTeam : matrix ? words.matrix : words.newTeam }}</h1>
      <button class="button quiet close" :disabled="pending" :aria-label="words.close" @click="emit('close')">
        <AppIcon name="close" />
      </button>
    </header>
    <div class="body">
      <template v-if="reviewing">
        <section v-for="command in prepared" :key="command.id">
          <strong>{{ command.fields.name }} · @{{ command.id }}</strong>
          <p>
            {{ words.capabilities[command.fields.capabilityProfile] }} ·
            {{ t.inbox.involvement[command.fields.activation] }}
          </p>
          <p>{{ words.targets }} · {{ command.fields.allowedTargets.join(', ') || '–' }}</p>
          <span v-if="command.approval" class="warning">{{ words.rightsTitle }}</span>
        </section>
      </template>
      <template v-else>
        <label v-if="!matrix" class="field"
          >{{ words.template }}
          <select v-model="team" name="team" :disabled="pending || !!saved.size">
            <option v-for="(_, name) in teams" :key="name" :value="name">{{ words.teams[name] }}</option>
          </select>
        </label>
        <p v-if="!members.length">{{ t.inbox.noMatches }}</p>
        <section v-for="(row, index) in members" :key="team + row.id" :data-member="row.id">
          <label v-if="!matrix" class="member">
            <input type="checkbox" v-model="row.chosen" :disabled="pending || locked(row)" />
            <strong>{{ row.fields.name || row.id }}</strong>
            <span v-if="locked(row)">{{ saved.has(row.id) ? words.created : words.existing }}</span>
          </label>
          <details v-if="row.chosen" :open="index === 0 && !matrix">
            <summary>
              {{ matrix ? row.fields.name : '@' + row.id }} · {{ contactsOf(row, members).length }}
              <span v-if="blocked.has(row.id)" class="warning">{{ words.deadEnd }}</span>
            </summary>
            <fieldset :disabled="pending || locked(row)">
              <template v-if="!matrix && !row.existing">
                <label class="field"
                  >{{ words.name }}<input type="text" v-model="row.fields.name" maxlength="1000"
                /></label>
                <label class="field"
                  >{{ words.prompt }}<textarea v-model="row.fields.body" rows="3" maxlength="65536" />
                </label>
                <label class="field"
                  >{{ words.activation }}
                  <select v-model="row.fields.activation">
                    <option value="manual">{{ t.inbox.involvement.manual }}</option>
                    <option value="addressed">{{ t.inbox.involvement.addressed }}</option>
                    <option value="disabled">{{ t.inbox.involvement.disabled }}</option>
                  </select>
                </label>
                <label class="field"
                  >{{ words.capability }}
                  <select v-model="row.fields.capabilityProfile">
                    <option value="read-only">{{ words.capabilities['read-only'] }}</option>
                    <option value="edit">{{ words.capabilities.edit }}</option>
                  </select>
                </label>
              </template>
              <span class="caption">{{ words.targets }}</span>
              <div class="contacts">
                <label v-for="target in targets.filter((t) => t.id !== 'agent:' + row.id)" :key="target.id">
                  <input type="checkbox" v-model="row.fields.allowedTargets" :value="target.id" />{{ target.name }}
                </label>
              </div>
            </fieldset>
          </details>
        </section>
        <p v-if="warning" role="alert">{{ profileProblem(warning, t) }}</p>
      </template>
    </div>
    <footer>
      <button class="button" :disabled="pending" @click="back">{{ words.cancel }}</button>
      <button v-if="reviewing" class="button primary apply" :disabled="pending" @click="apply">
        {{ words.applyTeam }}
      </button>
      <button
        v-else
        class="button primary review"
        :disabled="pending || !changes.length || changes.some((m) => !m.fields.name.trim())"
        @click="inspect"
      >
        {{ words.reviewTeam }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.team-dialog {
  padding: 0;
  width: min(540px, calc(100vw - 24px));
  max-height: calc(100vh - 32px);
  overflow: hidden;
}
.team-dialog[open] {
  display: flex;
  flex-direction: column;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 14px 20px;
  justify-content: space-between;
}
footer {
  justify-content: flex-end;
  border-top: 1px solid var(--line);
}
h1 {
  font-size: var(--text-l);
  margin: 0;
}
.body {
  padding: 8px 20px;
  overflow: auto;
  background: var(--base);
  overscroll-behavior: contain;
}
section {
  padding: 10px 0;
  overflow-wrap: anywhere;
}
section + section {
  border-top: 1px solid var(--line);
}
.member,
.contacts label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
}
summary {
  cursor: pointer;
  padding: 8px 0;
}
fieldset {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 0 12px;
  border: 0;
}
.contacts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 4px;
}
.contacts label:hover {
  background: var(--hover);
}
.field {
  display: grid;
  gap: 6px;
  margin-block: 8px;
}
input[type='text'],
textarea,
select {
  width: 100%;
  padding: 8px;
  background: var(--inset);
  color: var(--text);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: inherit;
}
.warning {
  color: var(--amber);
  margin-left: 8px;
}
</style>

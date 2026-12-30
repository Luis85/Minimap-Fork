<script setup lang="ts">
/**
 * Die Checks auf dem Rechner (checks/06): zuerst die, die nur dieser Pull Request hat, mit den Wegen, sie zu ändern
 * (checks/21), darunter die des Projekts. Oben steht, wie viele der Pflicht-Checks bestanden sind.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { CheckFields } from '../../../../../shared/pr-checks'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { usePullChecks } from '../../composables/use-pull-checks'
import { useRemoteText } from '../../composables/use-remote-text'
import { filterWords, fitsFilter } from '../../pulls/pull-checks'
import type { CheckPlace } from '../../route'
import FilterChip from '../ui/FilterChip.vue'
import PullCheckPart from './PullCheckPart.vue'
import PullCheckForm from './PullCheckForm.vue'
import PullCheckRemoval from './PullCheckRemoval.vue'
import PullOpenGroup from './PullOpenGroup.vue'

const props = defineProps<{
  checks: ProjectCheckView[]
  pull: string
  /** Die Kennung seines Projekts; fehlt, bis der volle Stand da ist. */
  project: string | undefined
  /** Eigene lassen sich anlegen: Er ist offen, und sein Branch liegt auf dem Rechner. */
  open: boolean
  /** Übernommen oder geschlossen. */
  done: boolean
}>()
const emit = defineEmits<{ changed: [] }>()
const messages = usePrMessages()
const t = useRemoteText()
const words = computed(() => messages.value.prChecks.local)
const own = computed(() => t.value.pulls.checks)
const { online, device } = useConnection()
const { busy, problem, said, change, forget } = usePullChecks(
  () => props.pull,
  () => emit('changed')
)
const refused = computed(() => problem.value && own.value.refused[problem.value])
const locked = computed(() => busy.value || !online.value)

const visible = computed(() => props.checks.length > 0 || props.open)
const required = computed(() => props.checks.filter((check) => check.required))
const passed = computed(() => required.value.filter(({ state }) => state === 'passed').length)
const summary = computed(() => {
  if (!required.value.length) return words.value.optionalOnly
  return passed.value < required.value.length
    ? words.value.progress(passed.value, required.value.length)
    : words.value.allPassed
})

const picked = ref<string>()
const filters = computed(() => filterWords(props.checks).map((word) => ({ value: word, name: word })))
/** Verschwindet das gewählte Wort mit dem letzten Check, gilt wieder alles. */
const word = computed(() => filters.value.find(({ value }) => value === picked.value)?.value)
const shown = computed(() => props.checks.filter((check) => fitsFilter(check, word.value)))
/** Die Gruppen, die diese Arbeit füllt (checks/25), auch leere. */
const groups = computed(() =>
  props.checks
    .filter((check) => check.open !== undefined)
    .map((group) => ({ group, checks: shown.value.filter((check) => check.own && check.group === group.open) }))
)
const groupOf = (check: ProjectCheckView | undefined): ProjectCheckView | undefined =>
  check?.own && check.group !== undefined ? props.checks.find(({ open }) => open === check.group) : undefined
const alone = computed(() => props.checks.filter((check) => check.own && !groupOf(check)))
const ownPart = computed(() => ({
  ...{ key: 'own', title: own.value.own, note: undefined },
  checks: alone.value.filter((check) => shown.value.includes(check)),
  empty: alone.value.length ? own.value.noMatch : own.value.none
}))
const projectPart = computed(() => ({
  ...{ key: 'project', title: own.value.project, note: own.value.projectNote },
  checks: shown.value.filter((check) => !check.own && check.open === undefined),
  empty: own.value.noMatch
}))
const changeable = computed(() => props.open && device.value.control)
const fixed = computed(() => !changeable.value || locked.value)
/** Warum hier nichts hinzukommt; nichts, solange es geht. */
const hint = computed(() => {
  if (props.done) return own.value.done
  if (!props.open) return own.value.noBranch
  return device.value.control ? undefined : own.value.noRight
})

const { navigation } = usePhone()
/** Ein Dokument öffnet sich auch, wenn es zum Projekt gehört; jeder andere Check nur als eigener. */
function placeOf({ edit: at, document, own: mine }: ProjectCheckView): CheckPlace | undefined {
  const { project, pull } = props
  if (!project) return undefined
  if (document) return { project, ...document, ...(mine && { pull }) }
  return at && { project, name: at.name, pull }
}

/** Das offene Blatt: das Formular (ohne `check` ein neuer) oder die Rückfrage vor dem Löschen. */
const sheet = ref<{ kind: 'form' | 'removal'; check?: ProjectCheckView; group?: ProjectCheckView }>()
function show(kind: 'form' | 'removal', check?: ProjectCheckView, group = groupOf(check)): void {
  forget()
  sheet.value = { kind, ...(check && { check }), ...(group && { group }) }
}
const removing = computed(() => sheet.value?.check?.title ?? '')
async function save(fields: CheckFields): Promise<void> {
  const { check, group } = sheet.value ?? {}
  const at = check?.edit
  const added = { ...fields, ...(group?.open !== undefined && { group: group.open }) }
  if (await change(at ? { kind: 'edit', ...at, fields } : { kind: 'add', fields: added }, fields.title))
    sheet.value = undefined
}
async function remove(): Promise<void> {
  const { edit: at, title = '' } = sheet.value?.check ?? {}
  if (at && (await change({ kind: 'remove', ...at }, title))) sheet.value = undefined
}
</script>

<template>
  <section v-if="visible" class="mb-4.5">
    <h2 class="text-lg">{{ words.title }}</h2>
    <p v-if="checks.length" role="status">{{ summary }}</p>
    <FilterChip v-if="filters.length" :label="own.filter" :value="word" :options="filters" @pick="picked = $event" />
    <p v-if="said" class="my-2" role="status">{{ said }}</p>
    <PullOpenGroup
      v-for="one in groups"
      :key="one.group.open ?? ''"
      :group="one.group"
      :checks="one.checks"
      :changeable="changeable"
      :locked="fixed"
      :place-of="placeOf"
      @open="navigation.openCheck"
      @change="show('form', $event)"
      @remove="show('removal', $event)"
      @add="show('form', undefined, one.group)"
    />
    <PullCheckPart
      :part="ownPart"
      :locked="fixed"
      :place-of="placeOf"
      @open="navigation.openCheck"
      @change="show('form', $event)"
      @remove="show('removal', $event)"
    >
      <UButton v-if="changeable" class="my-2" :disabled="locked" @click="show('form')">{{ own.add }}</UButton>
      <p v-else-if="hint" class="m-0 mt-1 text-sm text-muted">{{ hint }}</p>
    </PullCheckPart>
    <PullCheckPart :part="projectPart" :locked="true" :place-of="placeOf" @open="navigation.openCheck" />
    <PullCheckForm
      v-if="sheet?.kind === 'form'"
      :check="sheet.check"
      :group="sheet.group"
      :locked="locked"
      :problem="refused"
      @close="sheet = undefined"
      @save="save"
    />
    <PullCheckRemoval
      v-else-if="sheet"
      :title="removing"
      :locked="locked"
      :problem="refused"
      @close="sheet = undefined"
      @remove="remove"
    />
  </section>
</template>

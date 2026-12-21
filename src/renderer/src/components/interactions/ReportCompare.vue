<script setup lang="ts">
/**
 * Der Vergleich zweier Berichtsstände (agent-driven-interactions/31, fuehrung.md „Bericht“): eine frühere Fassung aus
 * der Versionshistorie (Ticket 17) gegen die gezeigte. Je Zustand die Befunde, Zustand immer als Wort; ein
 * verschiedener Prüfumfang steht benannt daneben. Liest nur; ohne frühere Fassung zeigt der Baustein nichts.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { COMPARED_STATES, type ReportComparison } from '../../../../shared/interactions/report-compare'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{ item: FrameItem }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.report.compare)
const earlier = ref<number[]>([])
const chosen = ref<number>()
const comparison = shallowRef<ReportComparison>()
const loading = ref(false)
const failed = ref(false)

const groups = computed(() =>
  COMPARED_STATES.map((state) => ({
    state,
    items: (comparison.value?.findings ?? []).filter((each) => each.state === state)
  })).filter((group) => group.items.length > 0)
)
const scopes = computed(() => {
  const scope = comparison.value?.scope
  if (!scope) return []
  return (['earlierOnly', 'laterOnly', 'ranEarlierOnly', 'ranLaterOnly'] as const).flatMap((key) =>
    scope[key].length ? [{ key, label: t.value.scope[key], checks: scope[key] }] : []
  )
})

watch(
  () => [props.item.interactionId, props.item.version] as const,
  async ([interactionId, version]) => {
    comparison.value = undefined
    chosen.value = undefined
    failed.value = false
    const listed = await api.interactions.versions({ interactionId }).catch(() => [])
    if (version !== props.item.version) return
    earlier.value = Array.isArray(listed) ? listed.filter((entry) => !entry.current).map((entry) => entry.version) : []
  },
  { immediate: true }
)

async function compare(version: number | undefined): Promise<void> {
  chosen.value = version
  comparison.value = undefined
  failed.value = false
  if (version === undefined) return
  loading.value = true
  try {
    const result = await api.interactionReport.compare({ interactionId: props.item.interactionId, version })
    if (chosen.value !== version) return
    if ('reason' in result) failed.value = true
    else comparison.value = result.comparison
  } catch (error) {
    reportError('Bericht: Vergleich', error)
    failed.value = true
  } finally {
    loading.value = false
  }
}

const onPick = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value
  void compare(value === '' ? undefined : Number(value))
}
</script>

<template>
  <section v-if="earlier.length" class="compare" data-test="report-compare" :aria-label="t.title">
    <label class="head">
      <span class="label">{{ t.with }}</span>
      <select :value="chosen ?? ''" data-test="compare-version" @change="onPick">
        <option value="">{{ t.none }}</option>
        <option v-for="version in earlier" :key="version" :value="version">{{ t.version(version) }}</option>
      </select>
    </label>
    <LoadingNotice v-if="loading" :label="t.loading" />
    <p v-else-if="failed" class="problem" role="alert">{{ t.failed }}</p>
    <template v-else-if="comparison">
      <p class="muted" data-test="compare-states">
        {{ t.states(comparison.earlier.revision, comparison.later.revision) }}
      </p>
      <p v-if="comparison.sameScope" class="muted" data-test="compare-scope">{{ t.sameScope }}</p>
      <dl v-else class="scope" data-test="compare-scope">
        <template v-for="scope in scopes" :key="scope.key">
          <dt>{{ scope.label }}</dt>
          <dd v-for="check in scope.checks" :key="check.id" dir="auto">{{ check.requirement }}</dd>
        </template>
      </dl>
      <div v-for="group in groups" :key="group.state" class="group" :data-test="`compare-${group.state}`">
        <h4>{{ t.state[group.state] }} · {{ group.items.length }}</h4>
        <ul>
          <li v-for="entry in group.items" :key="entry.id" :data-id="entry.id">
            <span dir="auto">{{ entry.finding.text }}</span>
            <span v-if="entry.revised" class="muted">{{ t.revised }}</span>
            <span v-if="entry.check" class="muted">{{ t.provenBy(entry.check) }}</span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<style scoped>
.compare,
.group {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.compare {
  padding-top: 8px;
  border-top: 1px solid var(--line);
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
}
.label,
h4 {
  font-weight: 600;
}
h4,
ul,
dl,
dd {
  margin: 0;
}
h4 {
  font-size: var(--text-s);
}
ul {
  padding-inline-start: 16px;
}
li {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}
.muted,
dt {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
.problem {
  margin: 0;
  color: var(--red);
}
</style>

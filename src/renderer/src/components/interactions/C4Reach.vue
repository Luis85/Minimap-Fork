<script setup lang="ts">
/**
 * Erreichbarkeit des gewählten Elements in beiden Richtungen (agent-driven-interactions/52): was es über Beziehungen
 * des Modells erreicht und wovon es erreicht wird, mit der Zahl der Schritte. Grundlage ist allein das Modell, die
 * Überschrift sagt es; ein Laufzeitnachweis ist das nicht. Ohne gewähltes Element steht nichts da.
 */
import { computed } from 'vue'
import type { C4Model } from '../../../../shared/interactions/c4/model'
import { c4Reach } from '../../../../shared/interactions/c4/reach'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ model: C4Model; elementId?: string | undefined }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.architectureReview)
const labels = computed(() => new Map(props.model.elements.map((element) => [element.id, element.label])))
const reach = computed(() => c4Reach(props.model, props.elementId ?? ''))
const rows = computed(() => [
  { key: 'downstream', word: t.value.downstream, items: reach.value.downstream },
  { key: 'upstream', word: t.value.upstream, items: reach.value.upstream }
])
</script>

<template>
  <section v-if="elementId !== undefined" class="c4-reach" :aria-label="t.reach" data-test="c4-reach">
    <h4>{{ t.reach }}</h4>
    <dl>
      <template v-for="row in rows" :key="row.key">
        <dt>{{ row.word }}</dt>
        <dd :data-test="`c4-reach-${row.key}`">
          <template v-if="row.items.length">
            <span v-for="(item, index) in row.items" :key="item.id">
              {{ labels.get(item.id) ?? item.id }} ({{ t.steps(item.distance) }}){{
                index < row.items.length - 1 ? ', ' : ''
              }}
            </span>
          </template>
          <span v-else class="muted">{{ t.none }}</span>
        </dd>
      </template>
    </dl>
  </section>
</template>

<style scoped>
.c4-reach {
  display: grid;
  gap: 4px;
  min-width: 0;
  font-size: var(--text-s);
}
.c4-reach h4 {
  margin: 0;
  font-size: var(--text-s);
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 2px 12px;
  margin: 0;
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>

<script setup lang="ts">
/**
 * Eine Kostenzeile wie in der Feature-Liste (kosten/06, Variante A): links Titel, Zusatz,
 * Ordner und leise die Kennzahlen aus kosten/12, rechts Betrag, „Tokens · % des Ordners“ und
 * ein neutraler Balken. Wohin ein Klick führt, bauen die Seiten aus kosten/07; bis dahin
 * ist die Zeile kein Knopf.
 */
import type { CostRow } from '../../costs/overview'
import CostRowFigures from './CostRowFigures.vue'

defineProps<{
  row: Pick<CostRow, 'title' | 'total' | 'share'>
  detail?: string | undefined
  path?: string | undefined
  metrics?: string | undefined
}>()
</script>

<template>
  <div class="cost-row">
    <span class="label">
      <strong>{{ row.title }}</strong>
      <span v-if="detail" class="detail">{{ detail }}</span>
      <code v-if="path" class="path">{{ path }}</code>
      <span v-if="metrics" class="metrics">{{ metrics }}</span>
    </span>
    <CostRowFigures :amount="row.total.amount" :tokens="row.total.money.tokens" :share="row.share" share-of="folder" />
  </div>
</template>

<style scoped>
.cost-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(220px, 34%, 340px);
  align-items: center;
  gap: 12px 16px;
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

strong {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.detail {
  color: var(--muted);
  font-size: var(--text-m);
}

.path {
  color: var(--hidden);
  font-family: var(--mono);
  font-size: var(--text-s);
}

.metrics {
  color: var(--muted);
  font-size: var(--text-s);
}

@container (max-width: 560px) {
  .cost-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<script setup lang="ts">
/**
 * Die Aufschlüsselungen der Übersicht (kosten/06): nach Ticket-Typ, Provider, Modell und
 * Effort je eine Tabelle mit Tokens, Betrag und Anteil (neutraler Balken), dazu die
 * Werkzeuge mit Aufrufen und Fehlern (kosten/12).
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { Breakdown } from '../../costs/breakdowns'
import type { ToolRow } from '../../costs/figures'
import { formatCount, formatShare, formatTokens } from '../../costs/format'
import { moneyAmount } from '../../costs/money'
import CostAmount from './CostAmount.vue'
import CostBar from './CostBar.vue'
import './cost-page.css'

const props = defineProps<{
  breakdowns: readonly Breakdown[]
  tools: readonly ToolRow[]
  /** Zählt eine Session bei mehreren Ticket-Typen, steht der Satz dazu unter der Tabelle. */
  typesOverlap: boolean
}>()
const t = useMessages()

const TITLES = { ticketType: 'byTicketType', provider: 'byProvider', model: 'byModel', effort: 'byEffort' } as const
const shown = computed(() => props.breakdowns.filter((breakdown) => breakdown.rows.length))
</script>

<template>
  <section class="cost-section cost-breakdowns" aria-labelledby="cost-breakdowns-title">
    <h2 id="cost-breakdowns-title" class="visually-hidden">{{ t.costs.page.breakdowns }}</h2>
    <div class="columns">
      <div v-for="breakdown in shown" :key="breakdown.kind" :data-cost-breakdown="breakdown.kind">
        <h3>{{ t.costs.sections[TITLES[breakdown.kind]] }}</h3>
        <table class="cost-table">
          <thead>
            <tr>
              <th scope="col">{{ t.costs.columns[breakdown.kind] }}</th>
              <th scope="col" class="end">{{ t.costs.columns.tokens }}</th>
              <th scope="col" class="end">{{ t.costs.columns.amount }}</th>
              <th scope="col" class="share">{{ t.costs.columns.share }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in breakdown.rows" :key="row.key">
              <td>{{ row.label }}</td>
              <td class="end">{{ formatTokens(row.money.tokens) }}</td>
              <td class="end"><CostAmount :amount="moneyAmount(row.money)" /></td>
              <td class="share">
                <span class="share-cell"><CostBar :ratio="row.share" />{{ formatShare(row.share) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="breakdown.kind === 'ticketType' && typesOverlap" class="cost-footnote">
          {{ t.costs.page.overlapNote }}
        </p>
      </div>
      <div v-if="tools.length" data-cost-breakdown="tool">
        <h3>{{ t.costs.sections.byTool }}</h3>
        <table class="cost-table">
          <thead>
            <tr>
              <th scope="col">{{ t.costs.columns.tool }}</th>
              <th scope="col" class="end">{{ t.costs.columns.calls }}</th>
              <th scope="col" class="end">{{ t.costs.columns.errors }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tool in tools" :key="tool.name">
              <td class="tool">{{ tool.name }}</td>
              <td class="end">{{ formatCount(tool.calls) }}</td>
              <td class="end">{{ formatCount(tool.failed) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 24px;
}

h3 {
  margin: 0 0 10px;
  font-size: var(--text-m);
  font-weight: 700;
}

.share-cell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: var(--text-s);
}

.tool {
  font-family: var(--mono);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}
</style>

<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useHarnessMessages } from '../../composables/use-harness-messages'
import { currentLocale } from '../../composables/use-i18n'
import type { Turn } from '../../../../shared/harness/turns'
import { clockTime, formatElapsed } from './run-time'
import { useCostPricesStore } from '../../stores/cost-prices'
import { estimateCost, findPrice, type PriceTable } from '../../../../shared/costs/estimate'
import { noTokens } from '../../../../shared/claude-data/usage-sums'
import { priceTableOf } from '../../costs/money'
import { formatUsd } from '../../costs/format'
const props = defineProps<{ turn: Turn }>()
const messages = useHarnessMessages()
const c = computed(() => messages.value.harnessDetails)
const store = useCostPricesStore()
const prices = shallowRef<PriceTable>()
onMounted(async () => {
  if (props.turn.provider !== 'claude' || props.turn.costUSD != null) return
  if (!store.prices) await store.load()
  if (store.prices) prices.value = priceTableOf({ prices: store.prices })
})
const estimate = computed(() => {
  const t = props.turn
  if (!prices.value || t.inputTokens == null || t.outputTokens == null) return undefined
  const entry = findPrice(prices.value, t.model, 'anthropic')
  const amount = estimateCost({ ...noTokens(), input: t.inputTokens, output: t.outputTokens }, entry)
  return amount.kind === 'estimated' ? amount.usd : undefined
})
const elapsed = computed(() => {
  const { at } = props.turn
  const endedAt = props.turn.endedAt ?? props.turn.sampledAt
  if (at == null || endedAt == null || endedAt < at) return c.value.unknown
  return formatElapsed(endedAt - at, currentLocale(), c.value)
})
const amount = computed(() => props.turn.costUSD ?? estimate.value)
const basis = computed(() => (props.turn.costUSD != null ? c.value.reported : c.value.estimate))
</script>
<template>
  <dl>
    <div>
      <dt>{{ c.started }}</dt>
      <dd>{{ clockTime(turn.at, currentLocale()) || c.unknown }}</dd>
    </div>
    <div>
      <dt>{{ c.ended }}</dt>
      <dd>{{ clockTime(turn.endedAt, currentLocale()) || c.unknown }}</dd>
    </div>
    <div>
      <dt>{{ c.duration }}</dt>
      <dd>{{ elapsed }}</dd>
    </div>
    <div>
      <dt>{{ c.cost }}</dt>
      <dd>{{ amount != null ? formatUsd(amount) : c.unknown }}</dd>
    </div>
  </dl>
  <p>{{ amount != null ? basis : c.noCost }}</p>
</template>
<style scoped>
dl {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 12px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
dt,
p {
  color: var(--muted);
}
dd {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
p {
  margin: 6px 0 20px;
  font-size: 12px;
}
@container (max-width:610px) {
  dl {
    grid-template-columns: 1fr 1fr;
  }
}
</style>

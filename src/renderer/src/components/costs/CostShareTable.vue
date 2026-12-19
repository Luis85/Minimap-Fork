<script setup lang="ts">
/**
 * Eine Aufschlüsselung als Tabelle (kosten/06, 07): je Zeile Name mit leisen Hinweisen, Tokens,
 * Betrag und Anteil (neutraler Balken). Eine Zeile ganz ohne Preis bietet „Preis eintragen“ an
 * und öffnet den Preisdialog aus kosten/08 mit ihrem Modell.
 */
import { useMessages } from '../../composables/use-i18n'
import { formatShare, formatTokens } from '../../costs/format'
import { moneyAmount } from '../../costs/money'
import type { ShareRow } from '../../costs/breakdowns'
import { useDialogsStore } from '../../stores/dialogs'
import CostAmount from './CostAmount.vue'
import CostBar from './CostBar.vue'
import './cost-page.css'

defineProps<{ title: string; column: string; shareLabel: string; rows: readonly ShareRow[] }>()
defineSlots<{ default?(): unknown }>()
const t = useMessages()
const dialogs = useDialogsStore()
</script>

<template>
  <div>
    <h3>{{ title }}</h3>
    <table class="cost-table">
      <thead>
        <tr>
          <th scope="col">{{ column }}</th>
          <th scope="col" class="end">{{ t.costs.columns.tokens }}</th>
          <th scope="col" class="end">{{ t.costs.columns.amount }}</th>
          <th scope="col" class="share">{{ shareLabel }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.key">
          <td>
            <span :class="{ mono: row.mono }">{{ row.label }}</span>
            {{ ' ' }}
            <span v-if="row.notes?.length" class="cost-notes">
              <span v-for="note in row.notes" :key="note" class="cost-note">{{ note }}</span>
            </span>
          </td>
          <td class="end">{{ formatTokens(row.money.tokens) }}</td>
          <td class="end">
            <button
              v-if="row.priceModel"
              type="button"
              class="enter-price"
              @click="dialogs.show({ kind: 'cost-prices', model: row.priceModel })"
            >
              {{ t.costs.actions.enterPrice }}
            </button>
            <template v-else-if="!row.money.tokens">{{ t.costs.amount.missing }}</template>
            <CostAmount v-else :amount="moneyAmount(row.money)" />
          </td>
          <td class="share">
            <span class="share-cell"><CostBar :ratio="row.share" />{{ formatShare(row.share) }}</span>
          </td>
        </tr>
      </tbody>
    </table>
    <slot />
  </div>
</template>

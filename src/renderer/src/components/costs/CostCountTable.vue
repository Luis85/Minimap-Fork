<script setup lang="ts">
/**
 * Zahlen je Name als Tabelle (kosten/06, 07, Kennzahlen aus kosten/12): Werkzeuge mit Aufrufen
 * und Fehlern, Subagenten je Typ, Skills. Namen stehen in Festbreitenschrift.
 */
import { formatCount } from '../../costs/format'
import './cost-page.css'

defineProps<{
  title: string
  column: string
  countLabel: string
  /** Mit Beschriftung eine Spalte für die Fehler. */
  failedLabel?: string | undefined
  rows: readonly { name: string; count: number; failed?: number }[]
}>()
</script>

<template>
  <div>
    <h3>{{ title }}</h3>
    <table class="cost-table">
      <thead>
        <tr>
          <th scope="col">{{ column }}</th>
          <th scope="col" class="end">{{ countLabel }}</th>
          <th v-if="failedLabel" scope="col" class="end">{{ failedLabel }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.name">
          <td class="mono name">{{ row.name }}</td>
          <td class="end">{{ formatCount(row.count) }}</td>
          <td v-if="failedLabel" class="end">{{ formatCount(row.failed ?? 0) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.name {
  overflow-wrap: anywhere;
}
</style>

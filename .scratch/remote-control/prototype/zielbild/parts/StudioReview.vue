<script setup lang="ts">
/** Eine Person prüft die gespielte Fassung. Der Agent kann sie nicht selbst abnehmen. */
import { computed, ref, useTemplateRef, watch, nextTick } from 'vue'
import type { Pull } from '../data'
import { go, s } from '../store'
import { beforeWork, changes, decide, locate, preview, openPlan } from '../studio'
import { latest, replay, studioState } from '../studio-model'
import NativeField from './NativeField.vue'
import BottomSheet from './BottomSheet.vue'
const props = defineProps<{ pull: Pull }>()
const book = props.pull.studio!
const head = computed(() => latest(book))
const point = computed(() => head.value.feedback)
const previous = computed(() => book.editions.at(-2))
const page = computed(() => point.value?.page ?? book.last)
const ticket = computed(() => s.tickets.find((t) => t.source?.version === head.value.number && t.source.pull === props.pull.id))
const blocked = computed(() => beforeWork(props.pull, true))
const confirm = ref<number>()
const heading = useTemplateRef<HTMLElement>('heading')
// Nach einer Entscheidung rückt der neue Stand ins Blickfeld statt eines zweiten, flüchtigen Hinweises.
watch(
  () => head.value.decision,
  async () => {
    await nextTick()
    heading.value?.focus({ preventScroll: true })
    heading.value?.scrollIntoView({ block: 'start' })
  },
  { flush: 'post' }
)
function accept() {
  if (!confirm.value) return
  decide(props.pull, confirm.value, true, head.value.review ?? '')
  confirm.value = undefined
}
</script>
<template>
  <section class="grid min-w-0 gap-2">
    <h2 aria-live="polite" aria-atomic="true" tabindex="-1" ref="heading" class="text-lg font-bold text-highlighted">
      Fassung {{ head.number }} · {{ studioState(book) }}
    </h2>
    <p v-if="book.accepted && book.accepted !== head.number" class="text-sm text-muted">
      Abgenommen bleibt Fassung {{ book.accepted }}. Bestehende Tickets behalten ihre Grundlage.
    </p>
    <p v-if="previous?.review?.trim()" class="text-sm text-muted">
      Unter „Fassungen“ findest du deine offene Prüfnotiz zu Fassung {{ previous.number }}.
    </p>
    <template v-if="point">
      <p class="font-semibold text-primary">{{ locate(point) }}</p>
      <p v-if="point.flow" class="text-sm text-muted">
        {{ point.justStep ? 'Nur dieser Schritt. Spiele den Ablauf bis zu dieser Stelle.' : 'Ganze Seite' }}
      </p>
      <p v-if="point.observed" class="wrap-anywhere"><strong>Beobachtung</strong> · {{ point.observed }}</p>
      <p class="wrap-anywhere"><strong>Vorschlag</strong> · {{ point.proposal }}</p>
      <p v-for="[label, , now] in changes(book, head)" :key="label" class="wrap-anywhere">{{ label }} · {{ now }}</p>
    </template>
    <p v-else class="wrap-anywhere">{{ book.purpose }}</p>
    <p v-if="head.comment" class="text-sm wrap-anywhere">
      {{ head.decision === 'accepted' ? 'Abnahme' : 'Bitte ändern' }} · {{ head.comment }}
    </p>
    <div class="grid gap-2" :class="previous && 'grid-cols-2'">
      <UButton v-if="previous" color="neutral" variant="outline" @click="preview(pull, page, previous.number, replay(head))"
        >Vorher · {{ previous.number }}</UButton
      >
      <UButton :variant="head.seen ? 'soft' : 'solid'" @click="preview(pull, page, head.number, replay(head))">{{
        previous ? 'Öffnen · ' + head.number : 'Clickdummy öffnen'
      }}</UButton>
    </div>
    <UButton v-if="point?.flow && !point.justStep" block variant="soft" @click="preview(pull, page, head.number, point.flow)"
      >Im Ablauf prüfen · {{ point.flow }}</UButton
    >
    <template v-if="!head.decision">
      <p v-if="!head.seen" class="text-sm text-muted">Öffne {{ page }} und prüfe diese Fassung vor der Abnahme.</p>
      <template v-else>
        <NativeField label="Prüfnotiz" :rows="2" v-model="head.review" placeholder="Was soll bleiben oder sich ändern?" />
        <p v-if="blocked" class="text-warning text-sm" role="status">{{ blocked }}</p>
        <UButton block :disabled="!!blocked" icon="i-lucide-check" @click="confirm = head.number">Fassung abnehmen</UButton>
        <UButton
          block
          color="neutral"
          variant="outline"
          :disabled="!!blocked || !head.review?.trim()"
          @click="decide(pull, head.number, false, head.review ?? '')"
          >Nachbessern</UButton
        >
        <p v-if="!head.review?.trim()" class="text-sm text-muted">Zum Nachbessern eine Prüfnotiz eingeben.</p>
      </template>
    </template>
    <UButton v-else-if="head.decision === 'revise'" block @click="preview(pull, page, head.number, replay(head))"
      >Weiter bearbeiten</UButton
    >
    <UButton v-else-if="ticket" block @click="go('B6', ticket.id)">Umsetzungsticket öffnen</UButton>
    <UButton v-else-if="pull.phase !== 'done'" block @click="openPlan(pull, head.number)">Umsetzung planen</UButton>
  </section>
  <BottomSheet
    :open="!!confirm"
    @update:open="confirm = undefined"
    :title="'Fassung ' + confirm + ' abnehmen?'"
    description="Das Studio hält diese Fassung als Grundlage fest. Erst danach kannst du die Umsetzung planen."
  >
    <UButton block :disabled="!!blocked || head.number !== confirm" @click="accept">Abnahme bestätigen</UButton>
    <UButton block color="neutral" variant="ghost" @click="confirm = undefined">Abbrechen</UButton>
  </BottomSheet>
</template>

<script setup lang="ts">
/**
 * Inbox › Ausführung auf der Seite Einstellungen (app-rahmen/87, Plan Entscheidungen 4 und 6; Entwurf
 * `AbschnittInbox.vue`): die Grenzen als Zahlenfelder (`settings/inbox-limits.ts`). Ein gültiger Wert gilt beim
 * Verlassen des Feldes; eine geleerte freie Grenze heißt „Ohne Grenze“ und verliert ihren Schlüssel; ein ungültiger
 * Wert nennt den Bereich und schreibt nicht. Pausieren und Notstopp stehen in der Inbox selbst (Entscheidung 12).
 * Bis die Zustellungen geladen sind, sind die Felder gesperrt: Sonst schriebe der Anfangszustand alle Grenzen zurück.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { INBOX_LIMITS, limitSetting, shownLimit, withLimit, type InboxLimitKey } from '../../settings/inbox-limits'
import SettingsNumber from './SettingsNumber.vue'

const t = useMessages()
const delivery = useInboxDelivery()
const settings = computed(() => delivery.snapshot.settings)
const failed = ref(false)

async function setLimit(key: InboxLimitKey, value: number | undefined): Promise<void> {
  failed.value = 'reason' in (await delivery.configure(withLimit(settings.value, key, value)))
}
</script>

<template>
  <h2 data-setting="limits">{{ t.inbox.delivery.settings.limits }}</h2>
  <SettingsNumber
    v-for="limit in INBOX_LIMITS"
    :key="limit.key"
    :label="t.inbox.delivery.settings.fields[limit.key]"
    :setting="limitSetting(limit.key)"
    :model-value="shownLimit(settings, limit.key)"
    :min="limit.min"
    :max="limit.max"
    :optional="'optional' in limit"
    :disabled="!delivery.loaded"
    @update:model-value="setLimit(limit.key, $event)"
    @clear="setLimit(limit.key, undefined)"
  />
  <p v-if="failed" class="state error" role="alert">{{ t.inbox.delivery.commandFailed }}</p>
</template>

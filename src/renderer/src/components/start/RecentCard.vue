<script setup lang="ts">
import { commandKeys } from '../../../../shared/commands'
import type { RecentEnvironment } from '../../../../shared/environment'
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import type { OrphanedSandbox } from '../../../../shared/sandbox/orphan'
import type { SessionOverview } from '../../../../shared/session'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { statusClass } from '../../sessions/status'
import AppIcon from '../ui/AppIcon.vue'
import StartCardDetails from './StartCardDetails.vue'
import StartCardLabel from './StartCardLabel.vue'

/**
 * Ein zuletzt geöffneter Ordner auf der Startseite, mit seiner Übersicht, soweit es eine gibt. Eine Sandbox trägt ihren
 * Chip und, sobald sie bekannt sind, ihre Änderungen (sandbox-projekt/03). Neben ✕ löscht ein Knopf sie
 * nach Rückfrage (sandbox-projekt/08). Eine verwaiste öffnet nichts, sie bietet „Behalten …“ und „Löschen“
 * (sandbox-projekt/06).
 */
defineProps<{
  environment: RecentEnvironment
  overview?: SessionOverview | undefined
  changes?: SandboxChangesReply | undefined
  /** Der Ordner, der gerade geöffnet wird. Solange geht keine Karte. */
  opening?: string | undefined
  orphan?: OrphanedSandbox | undefined
  /** In der verwaisten arbeitet Fremdes, oder es lässt sich nicht nachsehen: Dann löscht Minimap sie nicht. */
  foreign?: boolean
  /** Die verwaiste, an der Minimap gerade arbeitet. Solange geht an keiner etwas. */
  working?: string | undefined
  /** Minimap sieht nach, was mit dieser Sandbox verloren ginge. */
  checking?: boolean
  /** Minimap löscht diese Sandbox gerade. */
  removing?: boolean
}>()
defineEmits<{ open: []; forget: []; keep: []; remove: [] }>()
const t = useMessages()
const forgetKey = commandKeys(api.host.id, 'recent-forget')
</script>

<template>
  <li>
    <div v-if="orphan" class="card orphan status-needs-you" :aria-busy="working === environment.path">
      <AppIcon name="folder" class="folder" />
      <StartCardLabel :name="environment.name" :path="environment.path">
        <StartCardDetails :environment="environment" :changes="changes" :orphan="orphan" :foreign="foreign" />
      </StartCardLabel>
      <span v-if="working === environment.path" class="spinner" aria-hidden="true"></span>
      <span class="actions" role="group" :aria-label="environment.name">
        <button type="button" class="button" data-entry :disabled="working !== undefined" @click="$emit('keep')">
          {{ t.sandbox.orphan.keep }}
        </button>
        <button
          type="button"
          class="button quiet"
          :disabled="foreign || working !== undefined"
          @click="$emit('remove')"
        >
          {{ t.sandbox.orphan.remove }}
        </button>
      </span>
    </div>
    <!-- Ein fehlender Ordner öffnet nichts. Die Karte sagt es und bietet das Entfernen an (U19). -->
    <div v-else-if="environment.missing" class="card missing">
      <AppIcon name="folder" class="folder" />
      <StartCardLabel :name="environment.name" :path="environment.path">
        <StartCardDetails :environment="environment" />
      </StartCardLabel>
      <button
        type="button"
        class="button remove-missing"
        data-entry
        @click="$emit('forget')"
        @keydown.delete.prevent="$emit('forget')"
      >
        {{ t.start.forget }}
      </button>
    </div>
    <template v-else>
      <button
        type="button"
        class="card"
        :class="statusClass(overview?.status)"
        :disabled="opening !== undefined || removing"
        :aria-busy="opening === environment.path || checking || removing"
        :aria-keyshortcuts="forgetKey"
        data-entry
        @click="$emit('open')"
        @keydown.delete.prevent="$emit('forget')"
      >
        <AppIcon name="folder" class="folder" />
        <StartCardLabel :name="environment.name" :path="environment.path">
          <StartCardDetails :environment="environment" :overview="overview" :changes="changes" :removing="removing" />
        </StartCardLabel>
        <!-- Platz für ✕, das über der Karte liegt: Name und Pfad laufen nicht darunter. -->
        <span class="forget-slot" :class="{ two: environment.sandbox }" aria-hidden="true"></span>
        <span v-if="opening === environment.path || checking || removing" class="spinner" aria-hidden="true"></span>
        <AppIcon v-else name="right" class="arrow" />
      </button>
      <button
        v-if="environment.sandbox"
        type="button"
        class="button quiet forget remove"
        :aria-label="t.sandbox.removal.named(environment.name)"
        :title="t.sandbox.removal.action"
        :disabled="opening !== undefined || checking || removing"
        @click="$emit('remove')"
      >
        <AppIcon name="trash" class="small" />
      </button>
      <button
        type="button"
        class="button quiet forget"
        :aria-label="t.start.forgetNamed(environment.name)"
        :title="t.start.forget"
        :disabled="opening !== undefined || removing"
        @click="$emit('forget')"
      >
        <AppIcon name="close" class="small" />
      </button>
    </template>
  </li>
</template>

<style scoped>
.card {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  cursor: pointer;
  transition:
    background-color 120ms ease,
    border-color 120ms ease;
}

.card:hover:not(:disabled) {
  background: var(--hover);
  border-color: var(--line-hover);
}

.card:disabled {
  cursor: wait;
}

/* Eine Session in diesem Ordner braucht dich: der Rahmen der Kachel, das Wort steht in der Zeile. */
.card.status-needs-you {
  background: var(--amber-bg);
  border-color: var(--amber-line-strong);
}

.card.status-needs-you:hover:not(:disabled) {
  background: var(--amber-bg-strong);
}

.card.missing,
.card.orphan {
  cursor: default;
}

.actions {
  display: inline-flex;
  flex: none;
  gap: 6px;
}

@media (max-width: 560px) {
  .card.orphan {
    flex-wrap: wrap;
  }
}

.card.missing .folder {
  color: var(--hidden);
}

.forget-slot {
  flex: none;
  width: 28px;
}

.forget-slot.two {
  width: 60px;
}

/* Ruhig, bis die Zeile gemeint ist: beim Zeigen auf die Karte oder mit der Tastatur. */
.forget {
  position: absolute;
  top: 50%;
  right: 41px;
  width: 30px;
  min-height: 30px;
  height: 30px;
  padding: 0;
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity 120ms ease;
}

.forget.remove {
  right: 73px;
}

.cards li:hover .forget,
.forget:focus-visible {
  opacity: 1;
}

/* Name und Pfad: StartCardLabel.vue, die Zeile darunter: StartCardDetails.vue. */
.folder,
.arrow {
  color: var(--muted);
}

.card:hover:not(:disabled) .arrow,
.card:focus-visible .arrow {
  color: var(--accent);
}

/* Der Kreis selbst: `.spinner` in styles/utilities.css. Mit dem Rand so breit wie der Pfeil, den er ersetzt. */
.spinner {
  margin: 1px;
}

@media (prefers-reduced-motion: reduce) {
  .card,
  .forget {
    transition: none;
  }
}
</style>

<script setup lang="ts">
/**
 * Die Designregeln einer Stilauswahl (agent-driven-interactions/48, gestaltung-c4.md „DESIGN.md als Textentwurf
 * prüfen und auf Wunsch speichern“): der Entwurf als Text zum gezeigten Stand, jederzeit und ohne Anfrage. Nach dem
 * Senden lässt er sich ins Projekt (`DESIGN.md`) oder als neuer Prototyp ins Studio übergeben, erst nach der Vorschau
 * des Hauptprozesses und „Übergeben“; „Abbrechen“ schreibt nichts. Den geschriebenen Text baut der Hauptprozess aus
 * der gesendeten Antwort, nicht aus diesem Entwurf.
 */
import { computed, ref } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { stylePayloadOf } from '../../../../shared/interactions/quick/style'
import {
  DESIGN_FILE,
  STYLE_RULE_TARGETS,
  styleRuleLines,
  type StyleRuleTarget
} from '../../../../shared/interactions/quick/style-rules'
import { useMessages } from '../../composables/use-i18n'
import { useStyleRules, type RulesProblem } from '../../composables/use-style-rules'
import DiffBody from '../ui/DiffBody.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

const props = defineProps<{ item: FrameItem }>()

const t = useMessages()
const words = computed(() => t.value.interactions.styleChecks)
const open = ref(false)
const target = ref<StyleRuleTarget>('project')
const { phase, preview, problem, written, location, review, cancel, confirm } = useStyleRules(() => props.item)

/** Der gesendete Stand, sonst der Entwurf; ohne vollständigen Stand kein Text. */
const answered = computed(() => props.item.state === 'answered' && props.item.sent?.kind === 'answer')
const text = computed(() => {
  const frame = props.item.style
  const values = answered.value ? props.item.sent?.values : props.item.values
  const payload = frame && stylePayloadOf(frame, values)
  return payload && styleRuleLines(frame, payload, words.value.rules).join('\n')
})
const shown = computed(() => (phase.value === 'review' || phase.value === 'writing' ? preview.value : undefined))
const status = computed(() => {
  if (phase.value !== 'done') return undefined
  return written.value === false ? words.value.unchangedFile : words.value.done
})

function problemWord(reason: RulesProblem): string {
  const failed = words.value.failed
  if (reason === 'changed') return words.value.changed
  if (reason === 'unauthorized' || reason === 'unsupported' || reason === 'unavailable' || reason === 'conflict')
    return failed[reason]
  return failed.other
}

function choose(next: StyleRuleTarget): void {
  if (phase.value === 'writing') return
  target.value = next
  cancel()
}
</script>

<template>
  <section v-if="text" class="style-rules" :aria-label="words.rulesHeading" data-test="style-rules">
    <div class="head">
      <span class="label">{{ words.rulesHeading }}</span>
      <code dir="ltr">{{ DESIGN_FILE }}</code>
      <button
        type="button"
        class="button quiet push"
        :aria-expanded="open"
        data-test="style-rules-toggle"
        @click="open = !open"
      >
        {{ open ? words.hideRules : words.showRules }}
      </button>
    </div>
    <pre v-if="open" class="text" dir="auto" data-test="style-rules-text">{{ text }}</pre>
    <template v-if="answered">
      <div class="head">
        <div class="segments" role="group" :aria-label="words.rulesHeading">
          <button
            v-for="each in STYLE_RULE_TARGETS"
            :key="each"
            type="button"
            class="button quiet"
            :aria-pressed="target === each"
            :data-test="`style-rules-target-${each}`"
            @click="choose(each)"
          >
            {{ words.ruleTargets[each] }}
          </button>
        </div>
        <span v-if="status" class="status" role="status" data-test="style-rules-status">{{ status }}</span>
        <code v-if="status && location" class="status" dir="ltr" data-test="style-rules-location">{{ location }}</code>
      </div>
      <p v-if="problem" class="problem" role="alert" data-test="style-rules-problem">{{ problemWord(problem) }}</p>
      <LoadingNotice v-if="phase === 'loading'" :label="words.loading" />
      <template v-else-if="shown">
        <p v-if="shown.fileVersion === null" class="muted">
          {{ shown.target === 'studio' ? words.newPrototype : words.newFile }}
        </p>
        <DiffBody
          :label="words.diff(shown.path)"
          :view="shown.diff"
          :truncated="false"
          :failure="undefined"
          :words="{ binary: '', empty: words.unchangedFile, truncated: '' }"
          wrap
        />
        <div class="actions">
          <button type="button" class="button quiet" :disabled="phase === 'writing'" @click="cancel">
            {{ words.cancel }}
          </button>
          <button
            type="button"
            class="button primary"
            :disabled="phase === 'writing'"
            data-test="style-rules-confirm"
            @click="confirm"
          >
            {{ words.confirm }}
          </button>
        </div>
      </template>
      <div v-else-if="phase === 'idle'" class="actions">
        <button type="button" class="button" data-test="style-rules-review" @click="review(target)">
          {{ words.review }}
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.style-rules {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  min-width: 0;
}
.label {
  font-weight: 600;
}
.push {
  margin-left: auto;
}
.segments {
  display: flex;
  gap: 4px;
}
.text {
  margin: 0;
  padding: 8px;
  overflow-x: auto;
  border-radius: var(--radius-m);
  background: var(--surface);
  font-family: var(--mono);
  font-size: var(--text-s);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.status,
.muted {
  color: var(--muted);
  font-size: var(--text-s);
}
.problem,
.muted {
  margin: 0;
}
.problem {
  color: var(--red);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>

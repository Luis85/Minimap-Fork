<script setup lang="ts">
/**
 * „Aufruf“: der volle Aufruf des Wegs als Vorschau (cli-aufrufe/10, Spec „Zusammensetzung und Start“), nur lesend und
 * kopierbar. Wort für Wort aus `cliCalls.preview`; Werte je Aufruf stehen als Platzhalter (`<model>`), Tokens gekürzt,
 * beides leiser gesetzt. Lange Aufrufe brechen zwischen den Wörtern um und rollen nie seitlich. Proben und Befehle
 * der Sessions zeigen je Aufruf eine eigene Zeile (Q19). Kopiert wird unter Windows in PowerShell-Schreibweise, sonst
 * wie eine POSIX-Shell (Q24). Darunter die Vorlagenvariablen, die die Zusätze des Wegs nennen, mit Verweis auf ihren
 * Eintrag (Q23). Bei Codex stehen die RPC-Werte darunter, nur lesend, je gewähltem Profil (Q7).
 */
import { computed, ref } from 'vue'
import type { ProfileId } from '../../../../shared/cli-calls/types'
import { api } from '../../app/api'
import { currentLanguage, useMessages } from '../../composables/use-i18n'
import { shownWord, variableLink, variableName, wordParts, type CallProvider } from '../../settings/call-view'
import { copyLine, shellOf } from '../../settings/copy-line'
import { useSettingsPageStore } from '../../stores/settings-page'
import SettingsRow from './SettingsRow.vue'

interface Preview {
  env: { name: string; value: string }[]
  args: string[]
  stdin: string
  rpc?: Record<string, string> | undefined
}

const props = defineProps<{
  preview: Preview
  calls?: { call: string; preview: Preview }[] | undefined
  variables: string[]
  profiles: ProfileId[]
  program?: string | undefined
  provider: CallProvider
}>()
const profile = defineModel<ProfileId | undefined>('profile')
const t = useMessages()
const words = computed(() => t.value.cliCalls.view)
const page = useSettingsPageStore()
const copied = ref(false)

/** Ohne gefundenes Programm steht der Name der CLI da. */
const command = computed(
  () => props.program ?? { claude: 'claude', codex: 'codex', antigravity: 'agy' }[props.provider]
)
const lines = computed(() => (props.calls ?? [{ call: '', preview: props.preview }]).map((item) => item.preview))
/** Die Wörter jeder Zeile zum Zeigen: Variablen vorn, dann Programm, Argumente und Eingabe. */
const shown = computed(() =>
  lines.value.map((line) => [
    ...line.env.map((variable) => ({
      kind: 'variable',
      prefix: variable.name + '=',
      parts: wordParts(shownWord(variable.value)),
      long: false
    })),
    { kind: 'program', prefix: '', parts: [{ text: command.value, kind: 'plain' }], long: command.value.length > 40 },
    ...line.args.map((word) => ({
      kind: 'arg',
      prefix: '',
      parts: wordParts(shownWord(word)),
      long: word.length > 40
    })),
    ...(line.stdin
      ? [{ kind: 'stdin', prefix: '', parts: [{ text: '< ' + line.stdin, kind: 'placeholder' }], long: false }]
      : [])
  ])
)
const rpc = computed(() => Object.entries(props.preview.rpc ?? {}))
const named = computed(() => props.variables.map((id) => ({ id, name: variableName(id, currentLanguage()) })))

async function copy(): Promise<void> {
  const shell = shellOf(api.host.id)
  const text = lines.value.map((line) => copyLine({ ...line, program: command.value }, shell)).join('\n')
  const written = await api.clipboard.writeText(text).catch(() => undefined)
  copied.value = written?.ok === true
  if (copied.value) setTimeout(() => (copied.value = false), 1500)
}

function open(id: string): void {
  const link = variableLink(id)
  page.open(link.section, link.setting)
}
</script>

<template>
  <h2 class="with-action" data-setting="call-preview">
    {{ words.call }}
    <span class="heading-end">
      <span v-if="copied" class="state" role="status">{{ words.copied }}</span>
      <button class="button quiet" type="button" @click="copy">{{ words.copy }}</button>
    </span>
  </h2>
  <code v-for="(line, index) in shown" :key="index" class="call-line" :aria-label="words.call"
    ><template v-for="(word, at) in line" :key="at"
      >{{ at ? ' ' : ''
      }}<span class="call-word" :data-word="word.kind" :data-long="word.long ? '' : undefined"
        >{{ word.prefix
        }}<span v-for="(part, partAt) in word.parts" :key="partAt" :data-kind="part.kind">{{ part.text }}</span></span
      ></template
    ></code
  >
  <p v-if="named.length" class="call-template-variables" data-setting="call-template-variables">
    <span class="call-template-label">{{ words.templateVariables }}</span>
    <a
      v-for="variable in named"
      :key="variable.id"
      href="#"
      class="call-template-link"
      :data-variable="variable.id"
      @click.prevent="open(variable.id)"
      >{{ variable.name }}</a
    >
  </p>
  <template v-if="rpc.length">
    <SettingsRow v-if="profiles.length" :label="words.profile" setting="call-profile">
      <select v-model="profile" name="call-profile">
        <option :value="undefined">–</option>
        <option v-for="id in profiles" :key="id" :value="id">{{ t.nativeOptions.profiles[id] }}</option>
      </select>
    </SettingsRow>
    <dl class="call-rpc">
      <div v-for="[name, value] in rpc" :key="name" class="call-rpc-row">
        <dt>
          <code>{{ name }}</code>
        </dt>
        <dd>
          <code
            ><span v-for="(part, at) in wordParts(value)" :key="at" :data-kind="part.kind">{{ part.text }}</span></code
          >
          <span class="state">{{ words.states.fixed }}</span>
        </dd>
      </div>
    </dl>
  </template>
</template>

<style scoped>
.call-line {
  display: block;
  margin: 10px 0 4px;
  padding: 10px 12px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  font: var(--text-s) / 1.6 var(--mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

/* Kurze Wörter brechen nie am Bindestrich; lange (JSON in `--settings`) brechen, wo sie müssen. */
.call-word:not([data-long]) {
  white-space: nowrap;
}

.call-word[data-word='program'] {
  font-weight: 600;
}

.call-word[data-word='variable'] {
  color: var(--muted);
}

.call-line [data-kind='placeholder'],
.call-line [data-kind='secret'] {
  color: var(--muted);
}

.call-template-variables {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  margin: 6px 0 0;
  font-size: var(--text-s);
}

.call-template-label {
  color: var(--muted);
}

.call-template-link {
  font-family: var(--mono);
}

.call-rpc {
  display: grid;
  margin: 0;
}

.call-rpc-row {
  display: grid;
  gap: 2px;
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
}

.call-rpc dt code,
.call-rpc dd code {
  font: var(--text-s) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.call-rpc dd {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  min-width: 0;
  margin: 0;
}

.call-rpc dd code {
  min-width: 0;
}

.call-rpc [data-kind='placeholder'] {
  color: var(--muted);
}

.call-rpc .state {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>

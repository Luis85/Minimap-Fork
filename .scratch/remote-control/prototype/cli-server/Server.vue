<script setup lang="ts">
/** Zwei Perspektiven auf eine Freigabe. Die Terminalaktionen unten simulieren die Person am Rechner. */
import { computed, ref } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import ScreenHeader from '@src/renderer/src/phone/components/frame/ScreenHeader.vue'
import ScreenNotice from '@src/renderer/src/phone/components/frame/ScreenNotice.vue'
import '@src/renderer/src/phone/phone.css'

const { state, load } = useClickdummy()
const code = ref('')
const error = ref('')
const draft = ref('Bitte prüfe auch die schmale Ansicht.')
const messages = ref<string[]>([])
const project = ref('Website')
const projects = load ? ['Website', ...Array.from({ length: 11 }, (_, i) => 'Dokumentation ' + (i + 1))] : ['Website']
const inChat = computed(() => ['chat', 'update'].includes(state.value))
const connected = computed(() => !['koppeln', 'pruefen', 'entzogen'].includes(state.value))
const selected = ref(false)
const allowStart = ref(['projekte', 'chat', 'update'].includes(state.value))
const available = ref(false)
const updated = ref(false)

function pair() {
  if (code.value !== '426813') {
    error.value = 'Der Code stimmt nicht. Bitte am Rechner prüfen.'
    return
  }
  error.value = ''
  state.value = 'pruefen'
}

function send() {
  if (!draft.value.trim()) return
  messages.value.push(draft.value.trim())
  draft.value = ''
}

function restart() {
  updated.value = true
  state.value = 'chat'
}
</script>

<template>
  <main class="demo">
    <section class="remote phone" aria-label="Handy">
      <ScreenHeader v-if="inChat || state === 'lesen'" :title="project" @back="state = 'projekte'"
        >Verbunden · Büro</ScreenHeader
      >
      <ScreenHeader v-else title="Remote Control" root>Minimap · Büro</ScreenHeader>
      <ScreenNotice
        v-if="state === 'update'"
        text="Remote Control wurde aktualisiert. Bitte starte die App neu, um die neue Version zu nutzen."
      >
        <button
          class="button quiet"
          @click="
            available = true;
            state = 'chat'
          "
        >
          Schließen
        </button>
      </ScreenNotice>
      <div class="content">
        <form v-if="state === 'koppeln'" @submit.prevent="pair">
          <h2>Mit dem Rechner verbinden</h2>
          <p>Gib den sechsstelligen Code aus dem Terminal ein.</p>
          <label
            >Zugangscode<input
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              placeholder="000000"
          /></label>
          <p v-if="error" role="alert">{{ error }}</p>
          <button class="button primary" :disabled="code.length !== 6">Verbinden</button>
        </form>
        <template v-else-if="state === 'pruefen'">
          <h2>Bestätigung ausstehend</h2>
          <p>Vergleiche die Gerätekennung mit dem Terminal am Rechner.</p>
          <strong class="key">B7K4D2</strong>
          <p>Erst danach siehst du die freigegebenen Projekte.</p>
        </template>
        <template v-else-if="state === 'projekte'">
          <h2>Projekt wählen</h2>
          <button
            v-for="name in projects"
            :key="name"
            class="button quiet row"
            @click="
              project = name;
              state = allowStart ? 'chat' : 'lesen'
            "
          >
            {{ name }} <span>Öffnen ›</span>
          </button>
        </template>
        <template v-else-if="state === 'lesen'">
          <h2>Sessions</h2>
          <p>Noch keine Session. Für einen neuen Chat muss am Rechner „Sessions starten“ erlaubt sein.</p>
        </template>
        <template v-else-if="inChat">
          <h2>Navigation prüfen</h2>
          <p class="meta">Triage · {{ messages.length ? 'Arbeitet' : 'Bereit' }}</p>
          <p class="reply">Die Navigation passt auf das Tablet. Welche Ansicht soll ich noch prüfen?</p>
          <p v-for="(message, index) in messages" :key="index" class="sent">{{ message }}</p>
        </template>
        <template v-else>
          <h2>Zugriff beendet</h2>
          <p>Dieses Gerät wurde am Rechner entfernt. Zum Verbinden brauchst du einen neuen Code.</p>
        </template>
      </div>
      <form v-if="inChat" class="composer" @submit.prevent="send">
        <textarea v-model="draft" rows="2" aria-label="Nachricht" placeholder="Nachricht schreiben"></textarea>
        <button class="button primary" :disabled="!draft.trim()" type="submit">Senden</button>
      </form>
    </section>
    <aside class="remote console">
      <h2>Am Rechner</h2>
      <pre>
$ minimap serve --remote --folder ./Website --folder ./Archiv
Bereit · https://buero:47831</pre>
      <template v-if="state === 'koppeln'">
        <pre>Einmalcode 426813 · 30 Minuten gültig</pre>
        <p>Im Beispiel ist das Terminal bereits im Kopplungsmodus.</p>
      </template>
      <template v-else-if="state === 'pruefen'">
        <pre>
Neues Gerät · B7K4D2
Auswahl · {{ selected ? (load ? '12 Projekte' : 'Website') : 'keine' }}
Archiv · gesperrt</pre>
        <label
          ><input v-model="selected" type="checkbox" @change="allowStart = false" />
          {{ load ? '12 Projekte' : 'Website' }} freigeben</label
        >
        <label><input v-model="allowStart" type="checkbox" :disabled="!selected" /> Sessions starten</label>
        <p>Aufträge können im Terminal Befehle in deinem Konto ausführen. Zusatzrechte bleiben aus.</p>
        <button class="button primary" :disabled="!selected" @click="state = 'projekte'">
          Kennung stimmt · Freigeben
        </button>
        <button class="button quiet" @click="state = 'entzogen'">Ablehnen</button>
      </template>
      <template v-else-if="connected">
        <pre>
B7K4D2 · {{ project }}
Sessions starten · {{ allowStart ? 'erlaubt' : 'aus' }}
Handy · {{ updated ? 'Version 2' : 'Version 1' }}</pre>
        <button
          v-if="state === 'lesen'"
          class="button primary"
          @click="
            allowStart = true;
            state = 'chat'
          "
        >
          Sessions starten erlauben
        </button>
        <button
          v-if="inChat && !updated && !available && state !== 'update'"
          class="button quiet"
          @click="
            available = true;
            state = 'update'
          "
        >
          Update simulieren
        </button>
        <button v-if="inChat && !updated && (available || state === 'update')" class="button quiet" @click="restart">
          Neustart am Handy simulieren
        </button>
        <button
          class="button quiet"
          @click="
            state = 'entzogen';
            draft = '';
            messages = []
          "
        >
          Gerät entfernen
        </button>
      </template>
      <p v-else>Kein Gerät verbunden.</p>
      <p class="meta">Clickdummy · Die Schaltflächen simulieren lokale Eingaben. Keine echte Verbindung.</p>
    </aside>
  </main>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 32px;
  height: 100dvh;
  overflow: auto;
  background: var(--sidebar);
  padding: 16px;
  box-sizing: border-box;
}
.phone,
.console {
  width: min(100%, 390px);
  min-width: 0;
  box-sizing: border-box;
}
.phone {
  height: min(790px, calc(100dvh - 32px));
  border: 1px solid var(--line-strong);
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  background: var(--base);
  overflow: hidden;
}
.content {
  flex: 1;
  overflow: auto;
  padding: 20px;
}
.console,
form,
label {
  display: grid;
  gap: 14px;
}
.console {
  padding: 12px;
}
h2,
p,
pre {
  margin: 0;
  overflow-wrap: anywhere;
  line-height: 1.55;
}
h2 {
  font-size: var(--text-l);
}
p,
pre,
label {
  font-size: var(--text-m);
}
.content > * + * {
  margin-top: 14px;
}
pre,
.reply,
.sent {
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--base);
  white-space: pre-wrap;
}
.sent {
  margin-left: 20px;
  background: var(--sidebar);
}
.meta,
.row span {
  color: var(--muted);
}
.row {
  width: 100%;
  justify-content: space-between;
}
input:not([type='checkbox']),
textarea {
  box-sizing: border-box;
  width: 100%;
  background: var(--base);
  color: inherit;
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  font: inherit;
  font-size: 16px;
  padding: 12px;
}
.key {
  display: block;
  font: 600 24px monospace;
  letter-spacing: 4px;
}
.composer {
  padding: 16px;
  border-top: 1px solid var(--line);
}
.console label {
  display: flex;
  align-items: center;
  min-height: 44px;
}
@media (max-width: 500px) {
  .demo {
    padding: 0;
    gap: 12px;
  }
  .phone {
    width: 100%;
    height: 100dvh;
    border: 0;
    border-radius: 0;
  }
}
</style>

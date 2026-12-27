<script setup lang="ts">
/** Der lebende Teil des Design-Systems (A6): jeder Baustein mit seinen Zuständen. Die Regeln stehen in `design-system.md`. */
import { computed, ref } from 'vue'
import ApprovalCard from '../parts/ApprovalCard.vue'
import NativeField from '../parts/NativeField.vue'
import type { Request } from '../data'
import { viewIds, type ViewId } from '../map'
import ChatTools from '../parts/ChatTools.vue'
import BottomSheet from '../parts/BottomSheet.vue'
import GroupTitle from '../parts/GroupTitle.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import TabBar from '../parts/TabBar.vue'
import { statusWords, ticketWords } from '../parts/words'
const sheet = ref(false)
const tab = ref<ViewId>('C1')
const example = ref<'details' | 'actions'>()
const open = computed({
  get: () => !!example.value,
  set: (value: boolean) => {
    if (!value) example.value = undefined
  }
})
const selected = ref('')
const notice = ref('')
const message = ref('')
const alertAction = ref('')
const running = ref(true)
function interrupt() {
  running.value = false
  message.value = 'Beispiel unterbrochen. Du kannst einen neuen Auftrag schreiben.'
}
function submit() {
  running.value = true
  message.value = 'Beispiel gesendet. Der Agent arbeitet.'
}

const text = ref('')
const agent = ref('')
const kind = ref('Befehl')
const picked = ref(false)
const examples = [
  ['Befehl', 'Darf der Agent die Tests für die Suche ausführen?', 'npm test -- suche'],
  ['Datei', 'Darf der Agent diese Zeile ändern?', 'suche.ts\n- limit = 5\n+ limit = 10'],
  ['Werkzeug', 'Darf der Agent das Ticket lesen?', 'Ticket 17 · Suchindex prüfen'],
  ['Zweig', 'Einen neuen Chat von hier abzweigen?', 'Filter im Shop'],
  ['Abo', 'Diesen Chat wecken, wenn die Prüfungen fertig sind?', 'Pull Request #41'],
  [
    'Langer Inhalt',
    'Darf der Agent diese Datei anlegen?',
    'suchwerte.txt\n' + Array.from({ length: 28 }, (_, i) => 'Suchbegriff ' + (i + 1)).join('\n')
  ]
] as const
const request = computed<Request>(() => {
  const [, message, content] = examples.find(([name]) => name === kind.value) ?? examples[0]
  return { kind: 'approval', text: message, command: content }
})
const frame = 'overflow-hidden rounded-lg border border-default bg-default'
</script>

<template>
  <article id="phone" class="mx-auto grid max-w-3xl gap-10 p-5 pb-16">
    <header>
      <h1 class="text-3xl font-bold text-highlighted">Design-System</h1>
      <p class="mt-2 text-muted">
        Die Bausteine der {{ viewIds.length }} Ansichten. Nuxt UI gibt die Farben und Standardaktionen vor.
      </p>
    </header>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Kopf</h2>
      <p class="mb-3 text-muted">
        Titel, Stand und höchstens zwei Aktionen. Probiere den Kontextkreis und „Mehr“ aus. Der laufende Ablauf bleibt an seiner
        Stelle.
      </p>
      <div class="grid gap-3">
        <div :class="frame">
          <ScreenTop title="Chats" project="Shop" root>
            <template #end
              ><UButton icon="i-lucide-workflow" color="neutral" variant="ghost" @click="selected = 'Karte · C2'"
                >Karte</UButton
              ></template
            >
          </ScreenTop>
        </div>
        <div :class="frame">
          <ScreenTop title="Suchindex bauen" :return-to="() => (selected = 'Chatliste · C1')">
            <StateWord :word="statusWords['needs-you']" quiet />
            <template #end
              ><ChatTools :reading="{ context: 61 }" :shown="example" @details="example = 'details'" @actions="example = 'actions'"
            /></template>
          </ScreenTop>
        </div>
      </div>
      <p class="mt-2 text-sm text-muted" role="status">{{ selected ? 'Ziel im Beispiel · ' + selected : '' }}</p>
      <BottomSheet
        v-model:open="open"
        :title="example === 'details' ? 'Angaben zum Chat' : 'Mehr zum Chat'"
        description="Beispiel · C8"
      >
        <p v-if="example === 'details'">
          „Stand“ zeigt 61 % belegten Kontext, Ordner, Branch und Arbeitsstand. Daneben liegen „Verlauf“ und „Umgebung“.
        </p>
        <p v-else>Der verknüpfte Pull Request #41 steht oben. Hier findest du auch Pfad, Karte und Feedback.</p>
      </BottomSheet>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Navigation</h2>
      <p class="mb-3 text-muted">
        Leiste n2 mit UIcon und UBadge. Nur die aktive Kapsel liegt auf einer Fläche. Alle Zeichen haben Namen für Screenreader.
      </p>
      <TabBar v-model:example="tab" />
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Zeile und Gruppe</h2>
      <p class="mb-3 text-muted">
        Die Frage folgt direkt auf den Titel. Die ganze Zeile öffnet, ein Menü daneben wäre ein eigenes Ziel.
      </p>
      <div :class="frame">
        <GroupTitle>Braucht dich</GroupTitle>
        <RowButton title="Suchindex bauen" @click="notice = 'Chat mit Freigabe · C3'">
          <span class="waiting-question basis-full">Darf der Agent die Tests für die Suche ausführen?</span>
          <StateWord :word="statusWords['needs-you']" quiet /><span>gerade eben</span>
        </RowButton>
        <GroupTitle>Weitere Chats</GroupTitle>
        <RowButton title="Suchergebnisse nach Preis und Verfügbarkeit filtern" @click="notice = 'Laufender Chat · C3'">
          <StateWord :word="statusWords.running" quiet />
        </RowButton>
      </div>
      <p class="mt-2 text-sm text-muted" role="status">{{ notice ? 'Ziel im Beispiel · ' + notice : '' }}</p>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Stand als Wort</h2>
      <p class="mb-3 text-muted">UBadge oder UIcon mit Text.</p>
      <div class="flex flex-wrap gap-3">
        <StateWord v-for="word in statusWords" :key="word.label" :word="word" /><StateWord
          v-for="word in ticketWords"
          :key="word.label"
          :word="word"
          quiet
        />
      </div>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Eingabefeld</h2>
      <p class="mb-3 text-muted">
        Feld a mit feiner Linie. PhoneComposer und ScreenDock erhalten den Entwurf. Das Plus zeigt „Einfügen“ und „Foto oder Datei“.
        Im Lauf wird aus „Senden“ bei leerem Feld „Unterbrechen“.
      </p>
      <h3 class="text-sm font-semibold">Bereit</h3>
      <MessageBox place="ds1" label="Nachricht" attach @send="message = 'Beispiel gesendet.'" />
      <h3 class="mt-3 text-sm font-semibold">{{ running ? 'Agent arbeitet' : 'Unterbrochen' }}</h3>
      <MessageBox place="ds2" label="Nächster Auftrag" :running="running" @send="submit" @stop="interrupt" />
      <p role="status" class="text-sm text-muted">{{ message }}</p>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Freigabe C</h2>
      <p class="mb-3 text-muted">
        Am Platz des Felds steht jede Antwort offen in einer Zeile. Der genaue Inhalt kann separat rollen.
      </p>
      <NativeField
        v-model="kind"
        label="Beispiel"
        class="mb-4"
        :items="examples.map(([name]) => name)"
        @update:model-value="picked = false"
      />
      <UButton v-if="picked" block variant="soft" @click="picked = false">Noch einmal ansehen</UButton>
      <ApprovalCard v-else :request="request" @decide="picked = true" />
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Aktionen</h2>
      <p class="mb-3 text-muted">UButton. Eine helle Hauptaktion je Ansicht.</p>
      <div class="flex flex-wrap gap-2">
        <UButton>Hauptaktion</UButton><UButton variant="soft">Nächster Schritt</UButton
        ><UButton color="neutral" variant="outline">Andere Wahl</UButton
        ><UButton color="neutral" variant="ghost" icon="i-lucide-copy">Beiläufig</UButton
        ><UButton color="error" variant="ghost">Löschen</UButton><UButton loading>Lädt</UButton><UButton disabled>Gesperrt</UButton>
      </div>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Hinweis und leerer Zustand</h2>
      <p class="mb-3 text-muted">UAlert, UEmpty. Beide nennen den Grund und den nächsten Schritt.</p>
      <div class="grid gap-3">
        <UAlert
          color="warning"
          variant="subtle"
          icon="i-lucide-wifi-off"
          title="Getrennt"
          description="Stand von eben. Lesen geht, Gesendetes wartet."
        /><UAlert
          color="error"
          variant="subtle"
          icon="i-lucide-x"
          title="Eine Prüfung ist rot"
          description="Unit-Tests"
          :actions="[
            {
              label: 'Im Chat beheben',
              color: 'error',
              variant: 'soft',
              onClick: () => (alertAction = 'Fehler im Chat beheben · C3')
            }
          ]"
        /><UEmpty
          icon="i-lucide-list-checks"
          title="Noch nichts geplant"
          description="Plane hier einen Pull Request, bevor es ihn gibt."
          :actions="[{ label: 'PR planen', onClick: () => (alertAction = 'Plan anlegen · B7') }]"
        />
        <p role="status" class="text-sm text-muted">{{ alertAction }}</p>
      </div>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Formular</h2>
      <p class="mb-3 text-muted">
        Native Felder und Auswahllisten nutzen die Tastatur und Auswahl des Geräts. UCheckbox ergänzt die Auswahl.
      </p>
      <div class="grid gap-4">
        <NativeField v-model="text" label="Titel" required placeholder="Was ist danach anders?" /><NativeField
          v-model="agent"
          label="Agent"
          :error="agent ? undefined : 'Wähle, wer den Chat führt.'"
          placeholder="Agent wählen"
          :items="['Planer', 'Prüfer']"
        /><UCheckbox label="Letzte Nachricht" />
      </div>
    </section>
    <section>
      <h2 class="text-xl font-bold text-highlighted">Blatt</h2>
      <p class="mb-3 text-muted">Ein eigener Dialog für kurze Rückfragen und „Mehr“. Schließen führt zur selben Stelle zurück.</p>
      <UButton color="neutral" variant="outline" @click="sheet = true">Blatt öffnen</UButton
      ><BottomSheet v-model:open="sheet" title="Öffentlich teilen?" description="Lesbar für alle mit Zugriff auf das Repository."
        ><div class="grid grid-cols-2 gap-2">
          <UButton @click="sheet = false">Veröffentlichen</UButton
          ><UButton color="neutral" variant="outline" @click="sheet = false">Abbrechen</UButton>
        </div></BottomSheet
      >
    </section>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import RibbonButton from '@src/renderer/src/components/frame/RibbonButton.vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'

const { state, load, isOn } = useClickdummy()
const offline = isOn('offline')
const stages = ['Idee', 'Design', 'Refinement', 'Entwicklung', 'Review']
const tabs = ['Übersicht', 'Entwicklung', 'Änderungen', 'Diskussion', 'Review', 'Historie']
const actions = [
  'Idee konkretisieren',
  'Interview fortsetzen',
  'Tickets vorbereiten',
  'Umsetzung planen',
  'Geführt prüfen'
]
const make = (name: string, area: string, branch: string, number = 0, stage = 0) => ({
  name,
  area,
  branch,
  number,
  stage,
  star: number === 41,
  merged: false,
  proof: 0,
  history: [] as string[],
  notes: [] as string[],
  jobs: [] as string[],
  draft: '',
  author: number === 52 ? 'Kim' : 'Luis'
})
type Pr = ReturnType<typeof make>
const home = 'Rechnungen exportieren'
const csv = make('CSV-Format', home, 'feature/csv', 41, 4)
csv.history.push('Sonderzeichen prüfen', 'CSV-Format implementieren')
const prs = ref([
  csv,
  make('Exportvorschau', home, 'feature/vorschau', 0, 1),
  make('Anmeldung per Link', 'Anmeldung vereinfachen', 'login/link', 46, 3),
  make('Import korrigieren', '', 'fix/import', 52, 4)
])
if (load)
  for (let i = 0; i < 12; i++) prs.value.push(make('Exportvariante ' + (i + 1), home, 'export/' + i, 60 + i, i % 5))
const current = ref(prs.value[0]!)
const areas = computed(() => [...new Set(prs.value.map((p) => p.area).filter(Boolean))])
const area = ref(home)
const recent = ref<Record<string, string>>({})
const related = computed(() => prs.value.filter((p) => p.area === area.value))
const page = ref('start')
const tab = ref(0)
const search = ref('')
const filter = ref('Alle')
const grouped = ref(false)
const closed = ref(false)
const drafts = ref<Record<string, string>>({})
const target = ref('pr')
const base = ref('main')
const chat = ref('')
const author = ref('Claude Code')
const note = ref('')
const archived = ref<string[]>([])
const paused = ref<string[]>([])
const tickets = ['Zeichensatz festlegen', 'Export implementieren', 'Export testen']
const selected = ref(tickets.slice(0, 2))
const mode = ref('Automatisch')
const origin = ref('start')

const label = (p: Pr) => (p.number ? '#' + p.number + ' ' : '') + p.name
const status = (p: Pr) => (p.merged ? 'Gemergt' : !p.number ? 'Unveröffentlicht' : stages[p.stage])
const visible = computed(() =>
  prs.value.filter(
    (p) =>
      (closed.value || !p.merged) &&
      [label(p), p.area, p.author].join(' ').toLowerCase().includes(search.value.toLowerCase()) &&
      (filter.value === 'Alle' ||
        (filter.value === 'Meine' && p.author === 'Luis') ||
        (filter.value === 'Review' && p.stage === 4) ||
        (filter.value === 'Favoriten' && p.star) ||
        (filter.value === 'Lokal' && !p.number))
  )
)
const key = computed(() =>
  page.value === 'neu' ? 'neu' : target.value === 'pr' ? current.value.branch : area.value + target.value
)
function go(to: string) {
  page.value = to
}
function choose(p: Pr) {
  current.value = p
  if (p.area) {
    area.value = p.area
    recent.value[p.area] = p.branch
  }
  target.value = p.merged ? 'plan' : 'pr'
}
function open(p: Pr) {
  if (page.value !== 'detail') origin.value = page.value === 'liste' ? 'liste' : 'start'
  choose(p)
  tab.value = 0
  go('detail')
}
function enter(a: string) {
  const found =
    prs.value.find((p) => p.area === a && p.branch === recent.value[a] && !p.merged) ??
    prs.value.find((p) => p.area === a && !p.merged) ??
    prs.value.find((p) => p.area === a)
  if (found) choose(found)
  go('start')
}
function send() {
  const text = drafts.value[key.value]?.trim()
  if (!text) return
  drafts.value[key.value] = ''
  if (page.value === 'neu' || target.value === 'new') {
    const title = text.split(/[.!?]/)[0]?.slice(0, 48) || text.slice(0, 48)
    let name = title
    if (page.value === 'neu' && areas.value.includes(name)) name += ' · ' + (prs.value.length + 1)
    const p = make(title, page.value === 'neu' ? name : area.value, 'feature/pr-' + (prs.value.length + 1))
    p.notes.push('Basis · ' + base.value)
    prs.value.push(p)
    choose(prs.value[prs.value.length - 1]!)
    base.value = 'main'
  }
  chat.value = text
  if (target.value === 'plan') plans.value.unshift({ area: area.value, text })
  else current.value.history.unshift(text)
  go('chat')
}
const plans = ref<{ area: string; text: string }[]>([])
function prepare() {
  if (current.value.stage === 4) {
    tab.value = 4
    return
  }
  if (current.value.stage === 3) {
    go('pilot')
    return
  }
  drafts.value[key.value] = actions[current.value.stage] + ' · ' + current.value.name
}
function showState(s: string) {
  choose(prs.value[0]!)
  tab.value = s === 'review' ? 4 : 0
  go(s === 'review' ? 'detail' : s)
}
watch(state, showState, { immediate: true })
</script>
<template>
  <div class="flow">
    <aside>
      <div class="brand"><AppIcon name="folder" /> Werkstatt</div>
      <RibbonButton icon="plus" name="Neuer Arbeitsstand" open @click="go('neu')" />
      <RibbonButton icon="diff" name="Pull Requests" open @click="go('liste')" />
      <h3>Arbeitsstände</h3>
      <button
        v-for="a in areas.filter((x) => !archived.includes(x))"
        :key="a"
        :class="{ active: a === area && page === 'start' }"
        @click="enter(a)"
      >
        {{ a }}
      </button>
      <details open>
        <summary>Favorisierte PRs</summary>
        <button v-for="p in prs.filter((x) => x.star)" :key="p.branch" @click="open(p)">
          ★ {{ label(p) }}<small>{{ status(p) }}</small>
        </button>
      </details>
      <RibbonButton icon="archive" name="Archiv" open @click="go('archiv')" />
    </aside>
    <main>
      <header>
        <span
          >Werkstatt　/　{{
            page === 'liste'
              ? 'Pull Requests'
              : page === 'neu'
                ? 'Neuer Arbeitsstand'
                : page === 'archiv'
                  ? 'Archiv'
                  : current.area || 'GitHub'
          }}</span
        >
        <span>{{ offline ? 'GitHub offline' : 'GitHub verbunden' }}</span>
      </header>
      <article>
        <template v-if="page === 'start' || page === 'neu'">
          <div class="row">
            <h1>{{ page === 'neu' ? 'Neuer Arbeitsstand' : area }}</h1>
            <template v-if="page === 'start'">
              <button v-if="archived.includes(area)" @click="archived = archived.filter((a) => a !== area)">
                Reaktivieren
              </button>
              <template v-else>
                <button
                  @click="paused.includes(area) ? (paused = paused.filter((a) => a !== area)) : paused.push(area)"
                >
                  {{ paused.includes(area) ? 'Fortsetzen' : 'Pausieren' }}
                </button>
                <button @click="go('close')">Abschließen</button>
              </template></template
            >
          </div>
        </template>
        <template v-if="page === 'chat'">
          <button @click="go('start')">← {{ area }}</button>
          <h1>{{ target === 'plan' ? 'Übergreifende Planung' : label(current) }}</h1>
          <div class="box">{{ chat }}</div>
          <h3>{{ author }}</h3>
          <p>
            {{
              target === 'plan' ? 'Planung über alle PRs · kein Schreibziel' : current.branch + ' · Session gestartet'
            }}
          </p>
          <button v-if="target !== 'plan'" @click="open(current)">Zum PR →</button>
        </template>
        <template v-if="page === 'liste'">
          <div class="row">
            <h1>Pull Requests</h1>
            <button @click="go('pick')">+ Neuer PR</button>
          </div>
          <div class="row">
            <input aria-label="Suche" v-model="search" placeholder="Titel, Nummer, Arbeitsstand" />
            <select aria-label="Filter" v-model="filter">
              <option v-for="f in ['Alle', 'Meine', 'Review', 'Favoriten', 'Lokal']" :key="f">{{ f }}</option>
            </select>
            <button @click="grouped = !grouped">{{ grouped ? 'Liste' : 'Board' }}</button>
            <label><input type="checkbox" v-model="closed" /> Gemergte</label>
          </div>
          <div :class="{ board: grouped }">
            <section v-for="(s, i) in grouped ? stages : ['Alle']" :key="s">
              <h3 v-if="grouped">{{ s }}</h3>
              <div v-for="p in visible.filter((x) => !grouped || x.stage === i)" :key="p.branch" class="item">
                <button :aria-label="'Favorit ' + p.name" :aria-pressed="p.star" @click="p.star = !p.star">
                  {{ p.star ? '★' : '☆' }}
                </button>
                <button class="grow" @click="open(p)">
                  {{ label(p) }}<small>{{ p.area || 'Ohne Zuordnung' }} · {{ p.author }}</small></button
                ><span>{{ status(p) }}</span>
              </div>
            </section>
          </div>
          <p v-if="!visible.length">Keine Treffer</p>
        </template>
        <template v-if="page === 'pick'">
          <h1>Neuer PR</h1>
          <button @click="go('neu')">+ Neuer Arbeitsstand</button>
          <button
            class="block"
            v-for="a in areas.filter((x) => !archived.includes(x))"
            :key="a"
            @click="
              enter(a);
              target = 'new'
            "
          >
            {{ a }}
          </button>
        </template>
        <template v-if="page === 'detail'">
          <button @click="origin === 'liste' || !current.area ? go('liste') : go('start')">← Zurück</button>
          <div class="row">
            <h1>{{ label(current) }}</h1>
            <button aria-label="Favorit" @click="current.star = !current.star">{{ current.star ? '★' : '☆' }}</button>
            <button
              v-if="!current.number && !archived.includes(current.area)"
              :disabled="offline"
              @click="go('publish')"
            >
              Veröffentlichen
            </button>
          </div>
          <p>
            {{ current.branch }} → {{ current.notes.find((n) => n.startsWith('Basis'))?.slice(8) || 'main' }} ·
            {{ current.author }} · {{ status(current) }}
          </p>
          <div class="row" v-if="!current.merged">
            <button
              :aria-label="'Stufe ' + s"
              v-for="(s, i) in stages"
              :key="s"
              :class="{ active: i === current.stage }"
              @click="current.stage = i"
            >
              {{ s }}
            </button>
          </div>
          <nav>
            <button v-for="(t, i) in tabs" :key="t" :class="{ active: tab === i }" @click="tab = i">{{ t }}</button>
          </nav>
          <template v-if="tab === 0">
            <h2>{{ current.name }}</h2>
            <p v-if="current.number === 41">Rechnungen als CSV exportieren und Firmennamen unverändert übernehmen.</p>
            <div class="row" v-if="!current.merged && current.area && !archived.includes(current.area)">
              <button @click="prepare">{{ actions[current.stage] }}</button>
              <button @click="go('start')">Im Arbeitsstand öffnen</button>
            </div>
            <button
              v-if="!current.area"
              @click="
                current.area = current.name;
                enter(current.area)
              "
            >
              Arbeitsstand aus PR erstellen
            </button>
          </template>
          <template v-if="tab === 1">
            <h2>Aufträge</h2>
            <p v-if="!current.jobs.length">Keine laufenden Aufträge</p>
            <button
              v-if="current.jobs.length"
              @click="
                current.history.unshift('Aufträge geprüft');
                current.jobs = []
              "
            >
              Prüfung abschließen
            </button>
            <div class="item" v-for="(j, i) in current.jobs" :key="j">
              {{ j }} · {{ paused.includes(area) ? 'Pausiert' : i ? 'Wartet' : 'In Arbeit' }}
            </div>
            <button v-if="current.area && !current.merged && !archived.includes(current.area)" @click="go('pilot')">
              Autopilot konfigurieren
            </button>
          </template>
          <template v-if="tab === 2"
            ><h2>{{ current.branch }}</h2>
            <pre>{{ current.number === 41 ? '+ export.csv   +32  −4' : 'Keine lokalen Änderungen' }}</pre>
          </template>
          <template v-if="tab === 3"
            ><h2>Diskussion</h2>
            <p v-for="(n, i) in current.notes" :key="i">{{ n }}</p>
            <input v-model="note" aria-label="Lokale Notiz" placeholder="Lokale Notiz" /><button
              :disabled="!note.trim()"
              @click="
                current.notes.push(note);
                note = ''
              "
            >
              Speichern
            </button></template
          >
          <template v-if="tab === 4">
            <h2 v-if="current.merged">Gemergt</h2>
            <template v-else-if="current.number === 41">
              <h3>Produktreview · 1 von 1</h3>
              <h2>Sonderzeichen im Firmennamen</h2>
              <div class="box">
                <small>Erwartet</small>Müller &amp; Söhne GmbH
                <hr />
                <small>CSV · {{ current.proof ? 'Nachprüfung' : 'Erster Export' }}</small>
                <strong :class="current.proof ? 'good' : 'warn'">{{
                  current.proof ? 'Müller & Söhne GmbH' : 'MÃ¼ller & Söhne GmbH'
                }}</strong>
              </div>
              <button
                v-if="!current.proof"
                @click="
                  current.proof = 1;
                  current.history.unshift('Zeichensatz korrigiert')
                "
              >
                Korrektur anfordern
              </button>
              <button v-else-if="current.proof === 1" @click="current.proof = 2">Nachprüfung akzeptieren</button>
              <button v-else-if="current.proof === 2" @click="current.proof = 3">PR freigeben</button>
              <button v-else :disabled="offline" @click="go('merge')">Merge vorbereiten</button>
            </template>
            <p v-else>Prüfplan ausstehend</p>
          </template>
          <template v-if="tab === 5"
            ><h2>Historie</h2>
            <p v-for="(h, i) in current.history" :key="i">{{ h }}</p></template
          >
        </template>

        <form
          v-if="
            page === 'neu' ||
            (['start', 'detail'].includes(page) &&
              current.area &&
              !archived.includes(area) &&
              (!current.merged || page === 'start'))
          "
          @submit.prevent="send"
        >
          <textarea
            v-model="drafts[key]"
            :placeholder="page === 'neu' ? 'Was möchtest du erreichen?' : 'Was möchtest du als Nächstes tun?'"
            aria-label="Nachricht"
          />
          <div class="row">
            <select
              v-if="page === 'start'"
              aria-label="Arbeitskontext"
              :value="target === 'pr' ? current.branch : target"
              @change="
                (e) => {
                  const v = (e.target as HTMLSelectElement).value
                  const p = related.find((x) => x.branch === v)
                  if (p) choose(p)
                  else target = v
                }
              "
            >
              <option v-for="p in related.filter((x) => !x.merged)" :key="p.branch" :value="p.branch">
                {{ label(p) }}
              </option>
              <option value="new">+ Neuen PR erstellen</option>
              <option value="plan">Übergreifend planen</option>
            </select>
            <select v-if="page === 'neu' || target === 'new'" aria-label="Basis" v-model="base">
              <option>main</option>
              <option v-for="p in prs" :key="p.branch">{{ p.branch }}</option>
            </select>
            <select aria-label="Anbieter" v-model="author">
              <option>Claude Code</option>
              <option>Codex</option>
            </select>
            <button class="submit" :disabled="!drafts[key]?.trim()">Senden ↑</button>
          </div>
        </form>
        <template v-if="page === 'start'">
          <h2>Historie</h2>
          <button
            class="block"
            v-for="(plan, i) in plans.filter((x) => x.area === area)"
            :key="i"
            @click="
              target = 'plan';
              chat = plan.text;
              go('chat')
            "
          >
            {{ plan.text }} · Planung
          </button>
          <template v-for="p in related" :key="p.branch"
            ><button
              class="block"
              v-for="(h, i) in p.history"
              :key="i"
              @click="
                choose(p);
                target = 'pr';
                chat = h;
                go('chat')
              "
            >
              {{ h }} <small>{{ label(p) }}</small>
            </button></template
          >
          <h2>Zugehörige Pull Requests</h2>
          <div class="item" v-for="p in related" :key="p.branch">
            <button :aria-label="'Favorit ' + p.name" @click="p.star = !p.star">{{ p.star ? '★' : '☆' }}</button
            ><button class="grow" @click="open(p)">{{ label(p) }}</button><span>{{ status(p) }}</span>
          </div>
          <h2>Änderungen</h2>
          <p>
            {{
              target === 'pr'
                ? current.branch +
                  (current.number === 41 && !current.merged ? ' · export.csv · +32 −4' : ' · Keine Änderungen')
                : 'Kein Schreibziel'
            }}
          </p>
        </template>
        <template v-if="page === 'pilot'">
          <h1>Autopilot · {{ current.name }}</h1>
          <p>{{ current.branch }} · {{ selected.length }} von {{ tickets.length }} ausgewählt</p>
          <select v-model="mode" aria-label="Betriebsart">
            <option>Manuell</option>
            <option>Assistiert</option>
            <option>Automatisch</option>
            <option>Bis zum Review</option>
          </select>
          <label class="block" v-for="t in tickets" :key="t"
            ><input type="checkbox" v-model="selected" :value="t" /> {{ t }}</label
          >
          <p>Darstellung abnehmen · Person erforderlich</p>
          <button
            :disabled="!selected.length || paused.includes(area) || mode === 'Manuell'"
            @click="
              if (mode === 'Assistiert') {
                current.notes.push('Vorgemerkt · ' + selected.join(', '))
                tab = 3
              } else {
                current.jobs = [...selected]
                current.stage = 3
                tab = 1
              };
              go('detail')
            "
          >
            {{ selected.length }} Tickets {{ mode === 'Assistiert' ? 'vormerken' : 'übergeben' }}
          </button>
          <button @click="go('detail')">Abbrechen</button>
        </template>
        <template v-if="page === 'publish' || page === 'merge'">
          <h1>{{ page === 'merge' ? 'Merge bestätigen' : 'Auf GitHub veröffentlichen' }}</h1>
          <div class="box">
            {{ current.name }} · {{ current.branch }}
            <p>{{ page === 'merge' ? 'Squash · Ziel main · Freigegeben' : 'Draft · Beschreibung und Stufe' }}</p>
          </div>
          <button
            :disabled="offline"
            @click="
              if (page === 'merge') {
                current.merged = true
                current.jobs = []
                enter(area)
              } else {
                current.number = Math.max(...prs.map((p) => p.number)) + 1
                go('detail')
              };
            "
          >
            {{ page === 'merge' ? 'Zusammenführen' : 'Draft veröffentlichen' }}
          </button>
          <button @click="go('detail')">Abbrechen</button></template
        >
        <template v-if="page === 'close'">
          <h1>{{ area }} abschließen?</h1>
          <p>
            {{ related.filter((p) => !p.merged).length }} offene PRs ·
            {{ related.flatMap((p) => p.jobs).length }} Aufträge
          </p>
          <button
            :disabled="related.some((p) => p.jobs.length)"
            @click="
              archived.push(area);
              go('archiv')
            "
          >
            Archivieren
          </button>
          <button @click="go('start')">Weiterarbeiten</button></template
        >
        <template v-if="page === 'archiv'"
          ><h1>Archiv</h1>
          <p v-if="!archived.length">Keine abgeschlossenen Arbeitsstände</p>
          <button v-for="a in archived" :key="a" @click="enter(a)">{{ a }}</button></template
        >
      </article>
    </main>
  </div>
</template>
<style scoped>
.flow {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  height: 100vh;
  background: var(--base);
  color: var(--text);
  font:
    14px/1.5 Inter,
    sans-serif;
}
aside,
main {
  overflow: auto;
  min-width: 0;
}
aside {
  background: var(--sidebar);
  padding: 16px 10px;
  border-right: 1px solid var(--line);
}
.brand,
header,
.row,
.item,
nav {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.brand {
  font-weight: 600;
  margin: 0 10px 24px;
}
header {
  padding: 12px 22px;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  font-size: 12px;
  color: var(--muted);
}
article {
  max-width: 900px;
  margin: auto;
  padding: 28px clamp(14px, 4vw, 48px) 90px;
  overflow-wrap: anywhere;
}
h1 {
  font-size: 23px;
  font-weight: 600;
  margin: 0 auto 10px 0;
  letter-spacing: -0.6px;
}
h2 {
  font-size: 16px;
  margin: 26px 0 8px;
}
h3,
summary {
  font-size: 12px;
  margin: 22px 10px 8px;
  color: var(--muted);
  font-weight: 500;
}
button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
  max-width: 100%;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 7px 10px;
}
button,
summary,
select {
  cursor: pointer;
}
button {
  text-align: left;
  overflow-wrap: anywhere;
}
button:hover {
  background: var(--hover);
}
button.active {
  background: var(--selected);
  color: var(--accent);
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
aside button,
.block,
.item button,
nav button {
  background: transparent;
  border-color: transparent;
}
aside button,
.block {
  display: block;
  width: 100%;
  margin: 2px 0;
}
.block,
.item,
nav {
  border-bottom: 1px solid var(--line);
  border-radius: 0;
  padding: 9px 0;
}
nav {
  margin: 18px 0;
}
nav button {
  font-size: 13px;
}
.grow {
  flex: 1;
  min-width: 110px;
}
small,
p,
.item span {
  color: var(--muted);
  font-size: 13px;
}
small {
  display: block;
  margin: 3px 0;
}
form,
.box {
  border: 1px solid var(--line-strong);
  padding: 12px;
  background: var(--surface);
  border-radius: 12px;
  margin: 18px 0;
}
form:focus-within {
  border-color: var(--accent);
}
textarea {
  width: 100%;
  resize: vertical;
  min-height: 74px;
  border: none;
  background: transparent;
}
.submit {
  margin-left: auto;
  background: var(--accent);
  color: var(--base);
  font-weight: 600;
}
.submit:hover {
  background: var(--blue);
}
.board {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}
.warn {
  color: var(--amber);
}
.good {
  color: var(--green);
}
@media (max-width: 760px) {
  .flow {
    grid-template-columns: 165px minmax(0, 1fr);
  }
  article {
    padding: 18px 12px 72px;
  }
}
@media (max-width: 530px) {
  .flow {
    display: block;
    overflow: auto;
  }
  aside,
  main {
    overflow: visible;
  }
  aside button {
    display: inline-block;
    width: auto;
  }
  aside h3 {
    margin-top: 8px;
  }
}
</style>

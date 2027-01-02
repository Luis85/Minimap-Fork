<script setup lang="ts">
/** Was zum Skill gehört: Notizen zuerst (sie sind der Anlass), dann Verweise, Rechte, Dateien und Nutzung. */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { embeddedIn, foldersOf, isBroad, isCounted, kindWords, openNotes, referencesIn, runWords, useModel } from './modell'

const model = useModel()
const { draft, readOnly } = model
const skill = computed(() => model.skill.value!)
const showDone = ref(false)
const references = computed(() => referencesIn(draft.text))
const done = computed(() => skill.value.notes.filter((note) => note.done))
const embedded = computed(() => embeddedIn(draft.text))
const perRun = (notes: number, runs: number) => `${runWords(runs)}, ${notes} ${notes === 1 ? 'Notiz' : 'Notizen'}`
const revoke = (grant: string) => (draft.grants = draft.grants.filter((entry) => entry !== grant))
</script>
<template>
  <aside aria-label="Zum Skill">
    <section>
      <h2>Notizen {{ openNotes(skill).length || '' }}</h2>
      <p v-if="!openNotes(skill).length" class="none">Keine offenen Notizen</p>
      <ul>
        <li v-for="note in openNotes(skill)" :key="note.id" class="note">
          <p>{{ note.text }}</p>
          <div class="line">
            <button class="text-button">{{ note.session }}</button>
            <span>{{ note.date }}</span>
            <button class="button small" @click="note.done = true">Erledigt</button>
          </div>
        </li>
      </ul>
      <button v-if="done.length" class="text-button muted" :aria-expanded="showDone" @click="showDone = !showDone">
        {{ done.length }} erledigt
      </button>
      <ul v-if="showDone">
        <li v-for="note in done" :key="note.id" class="note muted">
          <p>{{ note.text }}</p>
          <div class="line">
            <span>{{ note.date }}</span>
            <button class="button small quiet" @click="note.done = false">Wieder öffnen</button>
          </div>
        </li>
      </ul>
    </section>
    <section>
      <h2>Verweise {{ references.length || '' }}</h2>
      <p v-if="!references.length" class="none">Keine Verweise</p>
      <ul>
        <li v-for="(ref, at) in references" :key="at" class="line">
          <button class="text-button target" :disabled="ref.missing">{{ ref.target }}</button>
          <strong v-if="ref.missing">fehlt</strong>
          <span>{{ kindWords[ref.kind] }}</span>
        </li>
      </ul>
    </section>
    <section>
      <h2>Läuft ohne Rückfrage</h2>
      <p v-if="!draft.grants.length && !skill.hooks.length && !embedded.length" class="none">Nichts</p>
      <ul>
        <li v-for="grant in draft.grants" :key="grant" class="line">
          <code class="target">{{ grant }}</code>
          <strong v-if="isBroad(grant)">breit</strong>
          <span v-if="!skill.grants.includes(grant)">neu</span>
          <span>Freigabe</span>
          <button v-if="!readOnly" class="icon-button" :aria-label="'Entfernen · ' + grant" title="Entfernen" @click="revoke(grant)">
            <AppIcon name="close" />
          </button>
        </li>
        <li v-for="hook in skill.hooks" :key="hook" class="line"><code class="target">{{ hook }}</code><span>Hook</span></li>
        <li v-for="command in embedded" :key="command" class="line">
          <code class="target">{{ command }}</code><span>beim Laden</span>
        </li>
      </ul>
      <button v-if="!readOnly" class="button small" @click="model.dialog.value = { kind: 'grant' }">Freigabe hinzufügen …</button>
    </section>
    <section v-if="skill.files.length">
      <h2>Begleitdateien {{ skill.files.length }}</h2>
      <ul>
        <li v-for="file in skill.files" :key="file" class="line"><button class="text-button target">{{ file }}</button></li>
      </ul>
    </section>
    <section>
      <h2>Nutzung</h2>
      <p v-if="!isCounted(skill)" class="none">Keine Daten</p>
      <dl v-else>
        <template v-if="foldersOf(skill).length === 2">
          <dt>Gezählt</dt>
          <dd>nur Claude Code</dd>
        </template>
        <dt>Zuletzt</dt>
        <dd>{{ skill.usage.last || 'nie' }}</dd>
        <dt>Seit {{ skill.usage.changed }}</dt>
        <dd>{{ perRun(openNotes(skill).length, skill.usage.since) }}</dd>
        <template v-if="skill.usage.before">
          <dt>Davor</dt>
          <dd>{{ perRun(skill.usage.notesBefore, skill.usage.before) }}</dd>
        </template>
      </dl>
    </section>
  </aside>
</template>
<style scoped>
aside {
  min-width: 0;
  min-height: 0;
  padding: 0 16px 24px;
  overflow: auto;
  font-size: var(--text-m);
}
section {
  padding: 14px 0;
}
section + section {
  border-top: 1px solid var(--line);
}
h2 {
  margin: 0 0 8px;
  font-size: var(--text-m);
  font-weight: 650;
}
ul,
p {
  margin: 0;
  padding: 0;
  list-style: none;
}
.none,
.muted,
.line,
dt {
  color: var(--muted);
}
.note {
  margin-bottom: 8px;
  padding: 10px 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
}
.line strong {
  color: var(--text);
}
.note .line {
  margin-top: 6px;
}
.note .button {
  margin-left: auto;
}
.note .text-button {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.target {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--text);
}
code {
  font-family: var(--mono);
  font-size: var(--text-s);
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 6px 14px;
  margin: 0;
}
dd {
  margin: 0;
}
</style>

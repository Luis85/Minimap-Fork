<script setup lang="ts">
/** Ein Pull Request (B2) mit vier Reitern; die Übersicht beginnt mit dem, was zu tun ist. */
import { revision } from '../first-project'
import { activity } from '../data'
import { computed, ref } from 'vue'
import BottomSheet from '../parts/BottomSheet.vue'
import TargetChoice from '../parts/TargetChoice.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { checkWords, pullWord, ticketWords } from '../parts/words'
import { chatOfPull, checkingPull, go, here, linked, mergeLabel, newId, onSync, pathTo, pullName, pullOf, s, say } from '../store'

const pull = computed(() => pullOf(here.value.id))
const first = computed(() => !!pull.value && s.first?.request === pull.value.id)
const chat = computed(() => pull.value && chatOfPull(pull.value.id))
const origin = computed(() => pull.value && pathTo(pull.value.id).length > 1)
const hasExample = computed(() => pull.value?.id === 'p41')
const part = computed({
  get: () => s.pullTab[here.value.id ?? ''] ?? 'overview',
  set: (value: string) => {
    if (pull.value) s.pullTab[pull.value.id] = value
  }
})
const parts = [
  { label: 'Übersicht', value: 'overview' },
  { label: 'Änderungen', value: 'changes' },
  { label: 'Prüfungen', value: 'checks' },
  { label: 'Diskussion', value: 'talk' }
]
const tickets = computed(() => s.tickets.filter(({ id }) => pull.value?.tickets.includes(id)))
const feature = computed(() => s.features.find((one) => one.tickets.some((id) => pull.value?.tickets.includes(id))))
const confirming = ref(false)
const unavailable = computed(() =>
  s.is.offline
    ? 'Getrennt. Verbinde den Rechner, um fortzufahren.'
    : !s.is.canStart
      ? 'Erlaube am Rechner „Sessions starten“.'
      : undefined
)
const blockedBy = computed(() =>
  unavailable.value
    ? unavailable.value
    : pull.value?.blocker
      ? 'Dieser PR ' + pull.value.blocker + '.'
      : chat.value?.request
        ? 'Im Chat ist noch eine Frage offen.'
        : chat.value?.status === 'running'
          ? 'Hier arbeitet noch ein Chat.'
          : !tickets.value.length
            ? 'Der Autopilot braucht mindestens ein Ticket.'
            : undefined
)

function give() {
  if (blockedBy.value) return
  const one = pull.value!
  one.phase = 'autopilot'
  one.activity = activity('Autopilot gestartet')
  confirming.value = false
  say('An den Autopiloten gegeben')
  onSync(() => {
    if (one.phase !== 'autopilot' || one.outcome) return
    one.activity = activity('Autopilot hat eine Frage')
    one.phase = 'needs-you'
    one.question =
      s.first?.request === one.id
        ? 'Soll ich das Prüfziel als Test aufnehmen?'
        : 'Soll ich die Änderung auch mit einem ungültigen Wert prüfen?'
  })
}
function answer(text: string) {
  if (unavailable.value || !pull.value?.question) return
  const one = pull.value!
  one.decision = { question: pull.value.question, answer: text }
  one.activity = activity('Frage beantwortet')
  one.question = undefined
  one.phase = 'autopilot'
  say(`Antwort „${text}“ steht im Ticket`)
  const assigned = s.tickets.filter((ticket) => one.tickets.includes(ticket.id))
  onSync(() => {
    if (one.phase !== 'autopilot' || one.outcome) return
    one.activity = activity('Arbeit zur Prüfung bereitgestellt')
    one.phase = 'review'
    // Die Übergabe zur Prüfung ist weder ein Testergebnis noch die Abnahme durch einen Menschen.
    for (const ticket of assigned) if (ticket.state !== 'done') ticket.state = 'review'
  })
}
function begin(draft?: string) {
  const one = pull.value!
  if (!chat.value && !s.is.canStart) return say('Erlaube am Rechner „Sessions starten“.')
  if (!chat.value && s.is.offline) return say('Getrennt. Verbinde den Rechner zum Starten.')
  let id = chat.value?.id
  if (!id) {
    id = newId('chat')
    s.chats.unshift({
      id,
      project: one.project,
      title: one.title,
      gist: one.gist,
      status: 'ready',
      provider: 'Claude',
      age: 'gerade eben',
      parent: one.id,
      pull: one.id,
      model: 'Opus',
      context: 3,
      messages: [{ from: 'agent', text: `Ich arbeite im Worktree von ${one.branch}. Womit fange ich an?` }]
    })
  }
  if (draft && !s.drafts[id]) s.drafts[id] = draft
  go('C3', id)
}
function close() {
  const one = pull.value!
  if (one.number || unavailable.value) return
  one.phase = one.phase === 'done' ? 'open' : 'done'
  one.activity = activity(one.phase === 'done' ? 'Abgeschlossen' : 'Wieder geöffnet')
  say(one.phase === 'done' ? 'Lokal abgeschlossen' : 'Wieder geöffnet')
}
</script>

<template>
  <template v-if="pull">
    <ScreenTop v-if="pull.workItem" :title="`${pullName(pull)} · ${pull.title}`">
      <StateWord :word="pullWord(pull)" quiet />
    </ScreenTop>
    <ScreenTop v-else :title="pull.title"
      ><StateWord :word="pullWord(pull)" quiet /><span class="truncate">{{ pullName(pull) }} · {{ pull.branch }}</span></ScreenTop
    >
    <div class="pull-parts shrink-0 px-1 pt-1">
      <UTabs
        v-model="part"
        :items="parts"
        :content="false"
        variant="link"
        :ui="{ trigger: 'px-1 text-sm', label: 'overflow-visible', indicator: 'hidden', active: 'bg-accented' }"
      />
    </div>
    <ScreenBody
      :key="part"
      :section="part"
      role="region"
      :aria-label="parts.find((item) => item.value === part)?.label"
      :tabindex="part === 'overview' ? undefined : 0"
    >
      <div v-if="part === 'overview'" class="grid gap-5 p-4">
        <section v-if="pull.question" class="grid gap-2 rounded-xl border border-warning bg-warning/10 p-4">
          <h2 class="font-semibold text-highlighted">Der Autopilot fragt</h2>
          <p>{{ pull.question }}</p>
          <p v-if="unavailable" class="text-sm">{{ unavailable }}</p>
          <div v-else class="grid grid-cols-2 gap-2">
            <UButton color="neutral" variant="outline" @click="answer('Ja')">Ja</UButton
            ><UButton color="neutral" variant="outline" @click="answer('Nein')">Nein</UButton>
          </div>
        </section>
        <UAlert
          v-if="pull.checks === 'red'"
          color="error"
          variant="subtle"
          icon="i-lucide-x"
          title="Eine Prüfung ist rot"
          description="Unit-Tests: „Kurze Wörter liefern keinen Unsinn“"
          :actions="[
            {
              label: 'Im Chat beheben',
              color: 'error',
              variant: 'soft',
              onClick: () => begin('Behebe den roten Test „Kurze Wörter liefern keinen Unsinn“.')
            }
          ]"
        />
        <UAlert
          v-if="pull.blocker"
          color="neutral"
          variant="subtle"
          icon="i-lucide-lock"
          title="Blockiert"
          :description="pull.blocker"
        />
        <section v-if="first" data-evidence="outcome" class="grid gap-1">
          <h2 class="font-semibold text-highlighted">
            {{
              pull.outcome === 'merged'
                ? mergeLabel(pull)
                : pull.outcome === 'closed'
                  ? 'Ohne Merge geschlossen'
                  : 'Aus dem ersten Gespräch'
            }}
          </h2>
          <p v-if="pull.outcome" class="text-sm text-muted">
            {{
              pull.outcome === 'merged'
                ? 'Die Änderung ist in main. Die Abnahme hältst du im Ticket fest.'
                : 'Die Umsetzung ist offen. Der bestätigte Prüfstand bleibt erhalten.'
            }}
          </p>
          <p v-else-if="pull.phase === 'review'" class="text-sm text-muted">
            Die Entscheidung fällt am Rechner. Der Stand erscheint danach hier.
          </p>
          <p v-else class="text-sm text-muted">Prüfziel bestätigt · Studio, Stand {{ revision?.number }}</p>
          <UButton block variant="soft" icon="i-lucide-route" @click="go('C6', pull.id)">Pfad zur Idee</UButton>
        </section>
        <p v-if="!first && pull.outcome" class="font-semibold">
          {{ pull.outcome === 'merged' ? mergeLabel(pull) : 'Ohne Merge geschlossen' }}
        </p>
        <section v-if="pull.workItem">
          <h2 class="font-semibold text-highlighted">{{ pull.workItem.title }}</h2>
          <p
            v-if="!pull.outcome || ![mergeLabel(pull), 'Ohne Merge geschlossen'].includes(pull.activity.text)"
            class="mt-1 text-sm text-muted"
          >
            {{ pull.activity.text }}
          </p>
        </section>
        <p class="leading-relaxed wrap-anywhere whitespace-pre-wrap">{{ pull.body }}</p>
        <UButton v-if="!first && origin" block variant="soft" icon="i-lucide-route" @click="go('C6', pull.id)"
          >Pfad zur Idee</UButton
        >
        <section v-if="pull.decision" data-evidence="decision">
          <h2 class="font-semibold text-highlighted">Antwort an den Autopiloten</h2>
          <p>{{ pull.decision.question }}</p>
          <p class="font-semibold text-primary">{{ pull.decision.answer }}</p>
        </section>
        <section>
          <h2 class="mb-1 font-semibold text-highlighted">Tickets</h2>
          <p v-if="!tickets.length" class="text-muted">
            {{
              pull.number && pull.phase === 'open'
                ? 'Keine Tickets. Für den Autopiloten brauchst du mindestens eins.'
                : 'Keine Tickets'
            }}
          </p>
          <RowButton v-for="ticket in tickets" :key="ticket.id" class="-mx-3" :title="ticket.title" @click="go('B6', ticket.id)"
            ><StateWord :word="ticketWords[ticket.state]" quiet
          /></RowButton>
        </section>
        <dl class="grid publication-facts">
          <template v-if="pull.workItem"
            ><dt>Branch</dt>
            <dd class="min-w-0 wrap-anywhere">{{ pull.branch }}</dd></template
          >
          <dt>Baut auf</dt>
          <dd>{{ pull.base }}</dd>
          <template v-if="feature"
            ><dt>Feature</dt>
            <dd>
              <UButton variant="link" class="p-0 text-left" @click="go('B4', feature.id)">{{ feature.title }}</UButton>
            </dd></template
          >
          <template v-if="pull.number && !pull.outcome">
            <dt>Mergen</dt>
            <dd>am Rechner oder auf GitHub</dd>
          </template>
        </dl>
        <div class="grid gap-2">
          <TargetChoice v-if="!linked" label="An eine Session schreiben" />
          <UButton
            v-if="s.is.canStart && pull.number"
            color="neutral"
            variant="outline"
            icon="i-lucide-git-branch"
            @click="go('C7', pull.id)"
            >{{ checkingPull(pull.id) ? 'PR-Status prüfen' : 'PR abzweigen' }}</UButton
          >
          <UButton v-if="!pull.number && s.is.canStart" :disabled="s.is.offline" color="neutral" variant="outline" @click="close">{{
            pull.phase === 'done' ? 'Lokal wieder öffnen' : 'Lokal abschließen'
          }}</UButton>
        </div>
      </div>
      <UEmpty
        v-else-if="!pull.number"
        title="Nur auf diesem Rechner"
        description="Für einen lokalen Pull Request gibt es hier noch keine GitHub-Daten."
        variant="naked"
      />
      <section v-else-if="first && part === 'changes'" class="grid gap-2 p-4">
        <h2 class="font-semibold">Prüfziel · Stand {{ revision?.number }}</h2>
        <p class="wrap-anywhere">{{ revision?.goal }}</p>
        <p class="text-sm text-muted">Beispiel für einen Entwurf. Der Clickdummy verändert keine Dateien.</p>
      </section>
      <UEmpty
        v-else-if="first && part === 'talk'"
        title="Noch keine Beiträge"
        description="Die Abstimmung steht im Prüfchat."
        variant="naked"
      />
      <UEmpty
        v-else-if="part === 'changes' && !hasExample"
        variant="naked"
        title="Keine Dateivorschau"
        description="Für diesen Entwurf liegen keine Dateiinhalte vor."
      />
      <div v-else-if="part === 'changes'" class="grid gap-3 p-4">
        <p class="text-sm text-muted">Gegen {{ pull.base }}: 2 Dateien, +96 −14</p>
        <pre
          class="overflow-x-auto rounded-lg border border-default bg-muted p-3 font-mono text-sm leading-6"
        ><b>src/suche/index.ts</b>
<span class="text-error">- return wort === eingabe</span>
<span class="text-success">+ return abstand(wort, eingabe) &lt;= 1</span></pre>
      </div>
      <UEmpty
        v-else-if="part === 'checks' && pull.checks === 'none'"
        title="Noch keine Prüfergebnisse"
        variant="naked"
        :description="
          pull.decision
            ? 'Die Entscheidung im Ticket hält den Auftrag fest. Ein Ergebnis der CI steht noch aus.'
            : 'Hier erscheinen die Ergebnisse der CI für diesen Pull Request.'
        "
      />
      <div v-else-if="part === 'checks'" class="grid gap-1 p-2">
        <RowButton
          v-if="pull.checks === 'red'"
          title="Unit-Tests"
          @click="begin('Behebe den roten Test „Kurze Wörter liefern keinen Unsinn“.')"
        >
          <StateWord :word="checkWords.red" quiet /><span>1 Min. 12 s</span
          ><span class="basis-full text-primary">Im Chat beheben</span>
        </RowButton>
        <div v-else class="grid gap-1 px-3 py-2">
          <h2 class="font-semibold">{{ hasExample ? 'Unit-Tests' : 'Stand der CI' }}</h2>
          <StateWord :word="checkWords[pull.checks]" quiet />
        </div>
        <div v-if="hasExample" class="grid gap-1 px-3 py-2">
          <h2 class="font-semibold">Format und Typen</h2>
          <div class="flex gap-2 text-sm text-muted"><StateWord :word="checkWords.green" quiet />38 s</div>
        </div>
      </div>
      <UEmpty
        v-else-if="!hasExample"
        title="Noch keine Beiträge"
        description="Kommentare zu diesem Pull Request erscheinen hier."
        variant="naked"
      />
      <div v-else class="grid gap-3 p-4">
        <article class="rounded-xl border border-default bg-elevated px-4 py-3">
          <p class="text-sm text-muted"><b>Mara</b> · gestern</p>
          <p class="mt-1">Gefällt mir. Können wir „Meintest du“ dazuschreiben?</p>
        </article>
        <p class="text-sm text-muted">Kommentieren geht am Rechner oder auf GitHub.</p>
      </div>
    </ScreenBody>
    <ScreenDock v-if="!linked" class="form-actions grid grid-cols-2">
      <UButton
        v-if="
          s.is.canStart &&
          tickets.length &&
          (pull.phase === 'open' || (pull.phase === 'needs-you' && !pull.question)) &&
          pull.number
        "
        class="flex-1"
        color="neutral"
        variant="outline"
        :disabled="s.is.offline"
        @click="confirming = true"
        >An Autopilot geben</UButton
      >
      <UButton class="flex-1 only:col-span-full" :disabled="!chat && !!unavailable" @click="begin()">{{
        chat ? 'Zur Session' : 'Session starten'
      }}</UButton>
    </ScreenDock>
    <BottomSheet
      v-model:open="confirming"
      title="An den Autopiloten geben?"
      :description="blockedBy ?? 'Der Autopilot beginnt im Beispiel sofort. Er bearbeitet die Tickets nacheinander.'"
    >
      <div class="grid grid-cols-2 gap-2">
        <UButton v-if="!blockedBy" @click="give">Übergeben</UButton><UButton v-else-if="chat" @click="begin()">Zum Chat</UButton
        ><UButton class="only:col-span-full" color="neutral" variant="outline" @click="confirming = false">Abbrechen</UButton>
      </div>
    </BottomSheet>
  </template>
</template>

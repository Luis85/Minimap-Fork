<script setup lang="ts">
/** Der lebende Teil des Design-Systems (A6): jeder Baustein mit seinen Zuständen. Die Regeln stehen in `design-system.md`. */
import { ref } from 'vue'
import BottomSheet from '../parts/BottomSheet.vue'
import GroupTitle from '../parts/GroupTitle.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import TabBar from '../parts/TabBar.vue'
import { statusWords, ticketWords } from '../parts/words'
const sheet = ref(false)
const text = ref('')
const frame = 'overflow-hidden rounded-lg border border-default bg-default'
</script>

<template>
  <article id="phone" class="mx-auto grid max-w-3xl gap-10 p-5 pb-16">
    <header><h1 class="text-3xl font-bold text-highlighted">Design-System</h1><p class="mt-2 text-muted">Neun Bausteine tragen alle Ansichten. Jeder nennt, was er von Nuxt UI nutzt.</p></header>
    <section><h2 class="text-xl font-bold text-highlighted">Kopf</h2><p class="mb-3 text-muted">UButton. Ergänzt: Titel, Stand, höchstens zwei Aktionen.</p>
      <div class="grid gap-3"><div :class="frame"><ScreenTop title="Shop" root>Chats<template #end><UButton icon="i-lucide-workflow" color="neutral" variant="ghost">Karte</UButton></template></ScreenTop></div><div :class="frame"><ScreenTop title="Suchindex bauen"><StateWord :word="statusWords['needs-you']" quiet />Claude<template #end><UButton color="neutral" variant="soft" icon="i-lucide-git-pull-request" class="px-3">#41</UButton></template></ScreenTop></div></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Navigation</h2><p class="mb-3 text-muted">UBadge, UIcon. Ergänzt: fünf gleich hohe Ziele, das Haus ganz links.</p><div :class="frame"><TabBar /></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Zeile und Gruppe</h2><p class="mb-3 text-muted">UCard fasst die Pull Requests eines Arbeitsstands zusammen. Jede Zeile öffnet ihren Pull Request. UIcon zeigt die Richtung. Die ganze Zeile öffnet, ein Menü daneben ist ein eigenes Ziel.</p><div :class="frame"><GroupTitle>Braucht dich</GroupTitle><RowButton title="Suchindex bauen"><StateWord :word="statusWords['needs-you']" quiet /><span>gerade eben</span><span class="basis-full text-default">npm test -- suche</span></RowButton><RowButton title="Ein sehr langer Titel, der auf einem schmalen Handy in zwei Zeilen passt und danach endet"><StateWord :word="statusWords.running" quiet /></RowButton></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Stand als Wort</h2><p class="mb-3 text-muted">UBadge oder UIcon mit Text.</p><div class="flex flex-wrap gap-3"><StateWord v-for="word in statusWords" :key="word.label" :word="word" /><StateWord v-for="word in ticketWords" :key="word.label" :word="word" quiet /></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Eingabefeld</h2><p class="mb-3 text-muted">Nach PhoneComposer und ScreenDock der Handyseite, vereinfacht. Im Lauf wird aus „Senden“ bei leerem Feld „Unterbrechen“.</p><div class="grid gap-3"><div :class="frame"><MessageBox place="ds1" label="Nachricht" attach /></div><div :class="frame"><MessageBox place="ds2" label="Nachricht" running /></div></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Aktionen</h2><p class="mb-3 text-muted">UButton. Eine helle Hauptaktion je Ansicht.</p><div class="flex flex-wrap gap-2"><UButton>Hauptaktion</UButton><UButton variant="soft">Nächster Schritt</UButton><UButton color="neutral" variant="outline">Andere Wahl</UButton><UButton color="neutral" variant="ghost" icon="i-lucide-copy">Beiläufig</UButton><UButton color="error" variant="ghost">Löschen</UButton><UButton loading>Lädt</UButton><UButton disabled>Gesperrt</UButton></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Hinweis und leerer Zustand</h2><p class="mb-3 text-muted">UAlert, UEmpty. Beide nennen den Grund und den nächsten Schritt.</p><div class="grid gap-3"><UAlert color="warning" variant="subtle" icon="i-lucide-wifi-off" title="Getrennt" description="Stand von eben. Lesen geht, Gesendetes wartet." /><UAlert color="error" variant="subtle" icon="i-lucide-x" title="Eine Prüfung ist rot" description="Unit-Tests" :actions="[{ label: 'Im Chat beheben', color: 'error', variant: 'soft' }]" /><UEmpty icon="i-lucide-list-checks" title="Noch nichts geplant" description="Plane hier einen Pull Request, bevor es ihn gibt." :actions="[{ label: 'PR planen' }]" /></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Formular</h2><p class="mb-3 text-muted">UFormField, UInput, USelect, UCheckbox. Fehler stehen am Feld.</p><div class="grid gap-4"><UFormField label="Titel" required><UInput v-model="text" placeholder="Was ist danach anders?" /></UFormField><UFormField label="Agent" error="Wähle, wer den Chat führt."><USelect placeholder="Agent wählen" :items="['Planer', 'Prüfer']" portal="#phone" /></UFormField><UCheckbox label="Letzte Nachricht" /></div></section>
    <section><h2 class="text-xl font-bold text-highlighted">Blatt</h2><p class="mb-3 text-muted">UDrawer. Für Rückfragen und „Mehr“; „Zurück“ schließt es.</p><UButton color="neutral" variant="outline" @click="sheet = true">Blatt öffnen</UButton><BottomSheet v-model:open="sheet" title="Öffentlich teilen?" description="Lesbar für alle mit Zugriff auf das Repository."><div class="grid grid-cols-2 gap-2"><UButton @click="sheet = false">Veröffentlichen</UButton><UButton color="neutral" variant="outline" @click="sheet = false">Abbrechen</UButton></div></BottomSheet></section>
  </article>
</template>

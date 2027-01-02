---
stage: verify
---

# 237: Worktree einer Session sehen und ihren Arbeitsstand öffnen

**What to build:** Am Handy steht bei einer Session, in welchem Worktree und auf welchem Branch sie arbeitet, und ein Tipp darauf öffnet den zugehörigen Arbeitsstand im Backlog.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-041 · Verwandt: 13 (Session zu einem Pull Request), 212 („PR erstellen“ neben „Senden“), 214 (Pull Request öffnet aus Git), 221 (Angaben zur Session), 133, 134 und 135 (Ansichten nach dem Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „ich möchte auch sehen auf welchem worktree eine session ist und den zugehörigen Arbeitsstand öffnen können“

**Nutzen:** Wer mehrere Sessions nebeneinander laufen hat, erkennt, welche woran arbeitet und welche sich einen Ordner teilen, und kommt ohne Suche im Backlog zu ihren Änderungen.

## Befund

**Belegt** (Code gelesen):

- „Mehr zum Chat“ nennt Projekt, Branch und nur die Art des Ordners (`folder: 'main' | 'worktree'` in `src/shared/remote/about.ts`). Der Name des Worktrees geht nicht ans Handy.
- Die Zeile in der Liste (`SessionRow.vue`, `remoteRow`) kennt weder Branch noch Worktree.
- Der Pull Request steht in „Mehr zum Chat“ nur als Text. Antippen lässt er sich im Kopf und neben „Senden“, aber nur, wenn die Session mit einem verknüpft ist (`linked` in `use-idea-draft.ts`).
- Verknüpft ist laut Vertrag nur ein offener Pull Request (`remoteRow.pull`).

**Vermutet** (nicht nachgestellt): Ist der Pull Request gemergt oder geschlossen, führt von der Session kein Weg mehr zu ihm. Ein Arbeitsstand ohne Nummer, den es nur auf dem Rechner gibt, ist in der Liste nicht zu erkennen, weil die Zeile nur Nummern zeigt.

## Abnahmekriterien

- [ ] „Mehr zum Chat“ nennt den Namen des Worktrees, sonst „Hauptordner“, und den Branch. Lange Namen sind ganz lesbar und schieben nichts aus dem Bild.
  - Prüfung: standard · Unit-Test und E2E bei 390 und 320 px
- [ ] Auch ohne das Blatt zu öffnen, ist der Worktree erkennbar: in der Zeile der Liste oder im Kopf des Chats, knapp und gekürzt. Der Hauptordner braucht dort kein Wort.
  - Prüfung: standard · E2E bei 390 und 320 px
- [ ] Ein Tipp auf den Arbeitsstand in „Mehr zum Chat“ öffnet ihn im Backlog, ob Pull Request auf GitHub oder nur auf dem Rechner. „Zurück“ führt in denselben Chat an dieselbe Stelle.
  - Prüfung: standard · E2E je Fall
- [x] Ist der Pull Request gemergt oder geschlossen, steht das dabei, und er lässt sich weiter öffnen.
  - Prüfung: standard · Unit-Test
- [x] Gibt es keinen Arbeitsstand, steht das da. Kann aus der Session einer entstehen, führt ein Tipp zu „PR erstellen“ (212).
  - Prüfung: standard · Unit-Test
- [x] Arbeiten mehrere Sessions im selben Worktree, zeigen sie denselben Namen. Zwei gleich benannte Worktrees verschiedener Projekte sind über das Projekt unterscheidbar.
  - Prüfung: standard · Unit-Test
- [x] Wechselt der Branch, während das Handy verbunden ist, stimmt die Anzeige danach, und der Tipp öffnet nie den Arbeitsstand des vorigen Branches.
  - Prüfung: critical · Unit-Test
- [x] Ans Handy geht nur der Name des Worktrees, nie ein Pfad des Rechners. Ein Gerät sieht ihn und den Arbeitsstand nur bei Sessions und Projekten, für die es berechtigt ist.
  - Prüfung: critical · Unit-Test
- [ ] Worktree und Branch stehen ohne Warten auf GitHub da, und die Liste öffnet nicht langsamer als heute.
  - Prüfung: standard · Messung vorher und nachher
- [ ] Der Tipp auf den Arbeitsstand hat mindestens 44 px Höhe, ist mit Tastatur und VoiceOver bedienbar und auf Deutsch und Englisch benannt.
  - Prüfung: standard · E2E

## Comments

- 27.12.2026, Feedback: Annahmen: „Arbeitsstand“ meint den Eintrag im Backlog, also den Pull Request oder den nur lokalen Stand. Mit dem Namen des Worktrees ist der letzte Teil seines Ordners gemeint. Vorschlag: die Anzeige in der Liste mit 133, Blatt und Öffnen mit 134, wo der verknüpfte Pull Request ohnehin ins Blatt kommt.
- 27.12.2026, Projektleitung: Angenommen in der vorgeschlagenen Aufteilung: Anzeige in der Liste mit 133, Blatt und Öffnen mit 134.
- 27.12.2026, Umsetzung: **Teil der Liste gebaut**, mit 133, örtlich auf `halt/133`: In der Zeile steht der Ordnername des Worktrees mit Zeichen, gekürzt; im Hauptordner nichts. Ans Handy geht nur der Name. Blatt und Öffnen kommen mit 134.
- 27.12.2026, Umsetzung: **Blatt und Öffnen gebaut.** Örtlich gebaut auf `halt/134`, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an.
  - „Mehr zum Chat“ nennt unter „Ordner“ den Namen des Worktrees, sonst „Hauptordner“. Ein eigener Abschnitt „Arbeitsstand“ nennt den Pull Request mit Nummer und Titel, auch „Gemergt“ oder „Geschlossen“ oder „Nur auf dem Rechner“. Ein Tipp öffnet ihn, „Zurück“ führt in das Blatt desselben Chats.
  - Ohne Arbeitsstand steht „Keiner“ da, mit „PR erstellen“ nur, wenn aus dem Chat gerade einer entstehen kann.
  - Vor dem Öffnen fragt das Handy den Rechner noch einmal nach dem Stand. In einem Worktree zählt nur der Branch: Ein ausdrücklich verknüpfter Pull Request eines anderen Branches steht nur unter „Verknüpft mit“. Im Hauptordner zählt nur die Verknüpfung.
  - Gelesen wird nur der Stand auf dem Rechner. Die Zeit zum Öffnen habe ich nicht vorher und nachher gemessen, E2E ist nicht gelaufen.
  - Ein Branch ganz ohne Datensatz gilt als „Keiner“, denn das Backlog am Handy kann ihn nicht öffnen.
  - Offen: Der Knopf im Kopf nimmt weiter den Pull Request aus der Liste, der bis zu 15 Sekunden alt sein kann und Verknüpfungen vorzieht. Er kann nach einem Branchwechsel vom Blatt abweichen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 4, 5, 7, 8 belegt. Offen: 6: Test mit zwei gleich benannten Worktrees. 9: Messung. 1–3, 10: E2E.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`about.test.ts`): Zwei gleich benannte Worktrees unterscheiden sich über den Namen ihres Projekts (6). Heißen auch die Projekte gleich, unterscheidet das Handy sie nicht. Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 6. Der Rest braucht das iPhone oder VoiceOver.

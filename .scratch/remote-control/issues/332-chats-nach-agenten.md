# 332: Chats: zwischen „Sessions“ und „Agenten“ wechseln

**What to build:** Die Chatübersicht hat zwei Ansichten: „Sessions“ ist der heutige Baum, „Agenten“ gruppiert alle Chats unter dem Agenten, mit dem man spricht, wie in WhatsApp. Man wechselt mit demselben Knopf wie im Backlog zwischen „Arbeit“ und „Features“.

**Type:** task

**Blocked by:** 268, 325

**Status:** needs-triage

Meldung: FB-121 · Verwandt: 268 (Agent im neuen Chat wählen), 282 (Bild des Agenten), 294 (Ungelesenes), 281 und 286 (Baum der Chats), 325 (Knopf zum Wechseln), 333 (Gruppenchats), ADR 0034 (Chat und Inbox), #395

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „In der chat overview möchte ich zwischen Session oder Agent View wechseln können. Die Session View ist die Baumstruktur die Agent View soll wie Whatsapp alle chats unter agenten gruppieren und auch gruppen chats erlauben. Der Schalter soll so gelöst werden wie im Backlog der work/feature schalter“

**Nutzen:** Man findet ein Gespräch über den, mit dem man es führt, statt über seinen Platz im Baum.

## Befund

**Belegt** (nur gelesen):

- Den Knopf gibt es: Im Backlog ist er der erste in der Reihe über der Liste (`PullFilters.vue`, `FilterChip` im Platz `first` von `ListBar.vue`). Die Chatübersicht hat eine eigene Reihe (`ChatFilters.vue`) ohne diesen Platz.
- Die Übersicht gruppiert heute nach nichts, Projekt, Pull Request oder eigenen Gruppen (`chatGroupings`), nicht nach Agent.
- Die Zeile vom Rechner nennt keinen Agenten (282). Sessions ohne eigenen Agenten laufen unter der Kennung `minimap`.
- Einen Chat mit einem anderen Agenten beginnt man am Handy heute nur in der Inbox. Nach ADR 0034 soll die Unterhaltung der Inbox im Chat aufgehen.

**Folgerung:** Bis 268 stünden alle Sessions unter Minimap. Die Ansicht hilft erst mit der Agentenwahl aus #395.

## Abnahmekriterien

- [ ] Vor dem Bau probiert der Nutzer einen Clickdummy am iPhone: beide Ansichten, Gruppen je Agent und ein Gruppenchat (mit 333).
  - Prüfung: critical · Clickdummy · Nutzer
- [ ] Der erste Knopf über der Liste wechselt zwischen „Sessions“ und „Agenten“. Er sieht aus und bedient sich wie der im Backlog und ist derselbe Baustein. Das Gerät merkt sich die Wahl.
  - Prüfung: standard · Komponententest, review · Nutzer
- [ ] „Sessions“ zeigt die Übersicht wie bisher, mit Baum, Gruppen, Sortierung und eigener Reihenfolge. Ein Wechsel hin und zurück ändert daran nichts.
  - Prüfung: critical · Komponententest
- [ ] „Agenten“ zeigt je Agent eine Gruppe mit Bild und Namen, darunter seine Chats, die neuesten zuerst. Der Agent mit der jüngsten Nachricht steht oben. Gruppen lassen sich zuklappen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Jeder Chat des gewählten Projekts steht in genau einer Gruppe, auch Zweige, Terminals und Unterhaltungen aus der Inbox. Ist der Agent unbekannt oder gelöscht, bleibt der Chat sichtbar.
  - Prüfung: critical · Unit-Test je Art
- [ ] Eine Zeile nennt Titel, Uhrzeit, den Anfang der letzten Nachricht, Ungelesenes und ob der Chat dich braucht. Eine zugeklappte Gruppe nennt, wie viele darin dich brauchen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Zahl am Reiter und „Braucht dich“ sind in beiden Ansichten gleich.
  - Prüfung: critical · Komponententest
- [ ] Ein Tipp öffnet den Chat, „Zurück“ führt an dieselbe Stelle derselben Ansicht.
  - Prüfung: standard · Komponententest
- [ ] Von einer Agentengruppe aus beginnt man einen neuen Chat mit diesem Agenten, nach den Regeln aus 268.
  - Prüfung: critical · Komponententest, Test am Hauptprozess

## Comments

- 28.12.2026, Feedback: Annahmen: „Agent“ ist der Agent mit seiner Rolle, nicht Claude oder Codex. Die Ansicht folgt dem gewählten Projekt. Der Anfang der letzten Nachricht gehört dazu, weil der Nutzer WhatsApp als Vorbild nennt. Umhängen und Unterordnen gibt es nur in „Sessions“.
- 28.12.2026, Feedback: Vorschlag: nach dem Umbau der Architektur und #395, zusammen mit 268 und 282. Der Clickdummy kann früher entstehen.
- 28.12.2026, Projektleitung: Angenommen, wartet auf den Umbau der Architektur und #395. Danach zuerst ein gemeinsamer Clickdummy mit 268, 282 und 333, erst dann die Freigabe.

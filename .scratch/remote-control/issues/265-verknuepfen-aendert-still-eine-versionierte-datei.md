---
stage: verify
---

# 265: Verknüpfen mit einem Feature ändert still eine Datei im Hauptordner

**What to build:** Verknüpft ein Agent seinen Chat, bleibt der Arbeitsstand des Hauptordners sauber. Wo eine Datei geändert werden muss, sagt das Werkzeug es vorher.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-067 · Verwandt: 238 (Verknüpfungen, FB-042), 264 (Gründe beim Scheitern)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Ein Agent arbeitete im Worktree seines Pull Requests und verknüpfte seinen Chat mit einem Feature. Minimap schrieb dafür eine Zeile `sessions:` mit der Kennung der Session in die `spec.md` des Features, und zwar im Hauptordner auf `main`. Die Antwort des Werkzeugs erwähnt das nicht.

## Was passieren sollte

Ein Agent verändert den Hauptordner nicht nebenbei. Kennungen von Sessions geraten nicht unbemerkt in ein öffentliches Repository.

## Schritte zum Nachstellen

1. In einem Chat mit eigenem Worktree `chat_links` mit `{kind: "feature", id: "<Bereich>"}` aufrufen.
2. Im Hauptordner `git status` ansehen: `spec.md` ist geändert.

## Ursache

**Belegt:** Die Änderung liegt noch uncommittet im Hauptordner (`git diff` gelesen, nichts geändert). Tickets und Features merken sich ihre Sessions in der eigenen Datei (`writesFile` in `chat-links.ts`), und geschrieben wird immer im Ordner des Projekts, nicht im Worktree des Chats. Die Beschreibung des Werkzeugs deutet es nur an („whose files would change“).

238 verlangt, dass Kennungen von Sessions nicht neu ins Repository kommen. Für Tickets und Features ist das noch offen.

## Abnahmekriterien

- [x] Setzt ein Agent eine Verknüpfung mit einem Ticket oder Feature, ändert sich keine versionierte Datei. Gemerkt wird sie auf dem Rechner, wie bei Branch und Worktree.
  - Prüfung: critical · Unit-Test, `git status` danach leer
- [x] Handy, Board und „Mehr zum Chat“ zeigen solche Verknüpfungen wie bisher, auch nach Neustart.
  - Prüfung: standard · Integrationstest
- [x] Verknüpfungen, die schon in Dateien stehen, gelten weiter und lassen sich lösen.
  - Prüfung: critical · Unit-Test
- [x] Wird doch eine Datei geändert, nennt die Antwort sie mit ihrem Pfad im Projekt.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Aus dem Eingang anderer Sessions. Annahme: Auf dem Rechner merken ist besser als die Datei im Worktree zu ändern, weil dieselbe Zeile sonst in Pull Requests landet. Die geänderte `spec.md` im Hauptordner habe ich nicht angefasst.
- 27.12.2026, Projektleitung: Freigegeben, direkt nach 263 und vor 264, weil das Repository öffentlich ist. Die Annahme gilt: Verknüpfungen eines Agenten merkt sich der Rechner. Die schon geänderte `spec.md` im Hauptordner bleibt unberührt, darüber entscheidet der Nutzer.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - Verknüpfungen eines Agenten mit Ticket oder Feature stehen in `board-sessions.json` in den App-Daten, je Projekt. Das Board legt sie beim Lesen über die Dateien, darum sehen Handy, Karten und Kosten sie wie bisher. Zieht ein Ticket um, folgt die Verknüpfung dem Titel.
  - Eine Verknüpfung aus einer Datei gilt weiter. Löst oder ersetzt ein Agent sie, nennt die Antwort die Datei: `wouldChange` vor dem Ersetzen, `changed` danach, auch wenn der Mensch erst später Ja sagt. Beim bloßen Lösen gibt es keine Vorschau, nur `changed`.
  - Neu möglich: Ein Chat, der nur lesen darf, kann sich mit Tickets und Features verknüpfen, denn dabei ändert sich keine Datei. Lösen darf er weiter nichts, was in einer Datei steht.
  - Nebenbei behoben: Eine Verknüpfung unter einer früheren Kennung der Session ließ sich nicht lösen.
  - **Nicht geändert:** Was der Mensch am Board verknüpft und was der Autopilot beim Start einträgt, steht weiter in den Dateien.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4 belegt.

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

- [ ] Setzt ein Agent eine Verknüpfung mit einem Ticket oder Feature, ändert sich keine versionierte Datei. Gemerkt wird sie auf dem Rechner, wie bei Branch und Worktree.
  - Prüfung: critical · Unit-Test, `git status` danach leer
- [ ] Handy, Board und „Mehr zum Chat“ zeigen solche Verknüpfungen wie bisher, auch nach Neustart.
  - Prüfung: standard · Integrationstest
- [ ] Verknüpfungen, die schon in Dateien stehen, gelten weiter und lassen sich lösen.
  - Prüfung: critical · Unit-Test
- [ ] Wird doch eine Datei geändert, nennt die Antwort sie mit ihrem Pfad im Projekt.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Aus dem Eingang anderer Sessions. Annahme: Auf dem Rechner merken ist besser als die Datei im Worktree zu ändern, weil dieselbe Zeile sonst in Pull Requests landet. Die geänderte `spec.md` im Hauptordner habe ich nicht angefasst.
- 27.12.2026, Projektleitung: Freigegeben, direkt nach 263 und vor 264, weil das Repository öffentlich ist. Die Annahme gilt: Verknüpfungen eines Agenten merkt sich der Rechner. Die schon geänderte `spec.md` im Hauptordner bleibt unberührt, darüber entscheidet der Nutzer.

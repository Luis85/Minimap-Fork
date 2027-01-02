# 25: Format des Kanals als Vertrag

**What to build:** Das Format des Kanals ist beschrieben, trägt eine Nummer und hat Beispieldateien, an denen jedes Programm sich prüfen kann.

**Type:** task

**Status:** ready-for-human

Plan: [Kanal in der Inbox](../specs/kanal-in-der-inbox.md)

**Anforderungen:** A2, A4

**Wo:** `.claude/skills/session-channel/`, Beispiele unter `fixtures/session-channel/`.

**Grenzen:** Das Format ändert sich nicht, es wird nur festgeschrieben. Ein Feld für „Frage an den Nutzer“ kommt aus Ticket 22.

## Abnahmekriterien

- [x] Nachricht, Rollen, Stand, Pause, Lesezeichen und Dokumente sind mit Pflichtfeldern und Grenzen beschrieben.
  - Prüfung: standard · Lesen · manual
  - Beleg: manuell · gelesen gegen channel.mjs, `.claude/skills/session-channel/references/format.md`
- [x] Der Kanal nennt die Nummer seines Formats. Ein Programm, das sie nicht kennt, sagt das und schreibt nichts.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-format.platform.test.ts`, „unbekannt: jeder Befehl sagt es, und keiner schreibt“, vorher rot · 56abca7e22
- [x] Beispieldateien decken gültige, unvollständige und bösartige Nachrichten ab, und der Kanal-Befehl besteht sie.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-format.platform.test.ts`, „liest gültige, unvollständige und bösartige Nachrichten wie beschrieben“ und „erkennt eine Pause“ · 56abca7e22
- [x] Ein Kanal ohne Nummer gilt als das Format von heute.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-format.platform.test.ts`, „steht im Kanal; ohne sie gilt das Format von heute“ · 56abca7e22
- [x] Unbekannte Felder bleiben erhalten und werden nicht abgelehnt.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-format.platform.test.ts`, „lässt unbekannte Felder in der Rollendatei stehen“ und die Beispiele · 56abca7e22

## Comments

- 2027-01-01 · Der Nutzer hat den Beginn vor dem ersten Release freigegeben: „Ja, 25 darf vor dem ersten Release beginnen, zusammen mit 44.“
- Die Beispiele fanden einen Fehler: Ein Feld `id` im Kopf konnte eine Nachricht für eine andere ausgeben. Jetzt zählt nur der Dateiname.
- Ein Kanal-Befehl vor 1.5 prüft die Nummer nicht. Das steht im Vertrag und betrifft erst ein Format 2.

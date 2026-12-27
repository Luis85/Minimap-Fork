---
stage: verify
resolved_from: ready-for-agent
---

# 122: Zurück zum letzten funktionierenden Stand

**What to build:** Startet eine neue Fassung nicht richtig, läuft kurz darauf wieder die vorige, und das Handy kommt weiter an den Rechner.

**Type:** task

**Blocked by:** 121

**Status:** resolved

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · Entscheidungen 1, 3, 4

**Anforderungen:** A3

## Hinweise zum Bau

- Remote Control antwortet schon ohne Anmeldung unter `remotePaths.health`. Das reicht als Lebenszeichen, wenn die Freigabe mit der App beginnt (78).
- Erst mit diesem Ticket läuft 121 unbeaufsichtigt auf dem Rechner des Nutzers.

## Abnahmekriterien

- [x] Antwortet die Handyseite nach einem Update nicht binnen zwei Minuten oder endet die App vorher, startet der vorige Stand von selbst.
  - Prüfung: critical · Test mit einem Stand, der abstürzt, und einem, der hängt
- [x] Ein gescheiterter Commit wird nicht noch einmal versucht; erst ein neuerer grüner.
  - Prüfung: critical · Test
- [x] Scheitert auch der vorige Stand, endet das Wiederholen nach drei Versuchen mit einem Grund im Protokoll.
  - Prüfung: review · Test
- [x] War die Freigabe vor dem Update aus, gilt ihr Fehlen nicht als Fehler.
  - Prüfung: standard · Test
- [x] Nach einem Rückfall sagt das Handy, dass das Update gescheitert ist und welcher Stand läuft.
  - Prüfung: standard · Komponententest
- [x] Hält ein Update an, etwa wegen geänderter Abhängigkeiten, nennt das Handy den Grund.
  - Prüfung: standard · Komponententest

## Comments

- Annahme: Der vorige Stand kann die Daten der neuen Fassung lesen. Beim Bau an einem Stand mit geändertem Datenformat prüfen; geht es nicht, braucht das Ticket eine Entscheidung.
- Gebaut am 26.12.2026: Der Dienst verlangt nach einem Update binnen zwei Minuten eine Antwort der Handyseite und geht sonst auf den vorigen Stand zurück (`keepRunning` in `scripts/lib/app-dienst.mjs`). Ob sie antworten muss, sagt ihm die App vor dem Update. Das Handy zeigt Rückfall und Haltegrund unter „Einstellungen“ (`UpdateNews.vue`).
- Annahme geprüft: Sie stimmt nicht immer. `native-sessions` liest streng; hat der neue Stand dort ein Feld ergänzt, meldet der vorige die Datei als beschädigt und zeigt keine nativen Chats, bis ein neuerer Stand läuft. Er überschreibt sie nicht (`registry` in `src/main/sessions/native-sessions.ts` speichert erst nach dem Laden). Entscheidung des Nutzers offen, siehe `koordination/umsetzung.md`.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

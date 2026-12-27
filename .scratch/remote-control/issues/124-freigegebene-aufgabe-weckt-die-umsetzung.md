---
stage: verify
resolved_from: ready-for-agent
---

# 124: Eine freigegebene Aufgabe weckt die Umsetzung

**What to build:** Ändert die Projektleitung ihre Reihenfolge, bekommt der Chat der Umsetzung von selbst eine Nachricht und arbeitet weiter.

**Type:** task

**Blocked by:** None

**Status:** resolved

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A4

## Anlass

Ein nativer Chat arbeitet nur, wenn jemand schreibt. Hintergrundaufgaben sind dort abgeschaltet (`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` in `src/shared/cli-calls/claude.ts`), er kann also nicht selbst auf eine Datei warten. Heute muss der Nutzer jede Übergabe von Hand anstoßen.

## Vorgaben

- Der Mensch schaltet das Wecken je Chat ein: eine Datei des Projekts, ein fester Text. Es ist anfangs aus.
- Vorhandene Ereignisse und die Warteschlange aus 64 nutzen, kein zweiter Beobachter.
- Abgrenzung zum Watcher (#383): Der beginnt bei jedem Treffer eine neue Session. Hier geht ein bestehender Chat weiter, samt seinem Wissen.

## Abnahmekriterien

- [x] Ändert sich die gewählte Datei, während der Chat frei ist, geht der Text genau einmal ab. Mehrere Änderungen kurz nacheinander ergeben eine Nachricht.
  - Prüfung: standard · Unit-Test
- [x] Läuft der Chat gerade, wartet die Nachricht auf das Ende des Laufs.
  - Prüfung: standard · Unit-Test
- [x] Ändert der Chat die Datei selbst, weckt ihn das nicht. Nach fünf Weckungen ohne Nachricht des Menschen hält das Wecken an und sagt es.
  - Prüfung: critical · Unit-Test
- [x] Der Dateiinhalt gelangt nie in die Nachricht, nur der feste Text. Freigaben bleiben, wie sie für den Chat gelten.
  - Prüfung: critical · Unit-Test
- [x] Einschalten braucht am Handy „Freigaben und Terminaleingaben erlauben“. Der Chat zeigt als Wort, dass er geweckt wird, und es lässt sich dort ausschalten.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest
- [x] Die Einstellung übersteht einen Neustart der App. Eine Änderung während des Neustarts geht nicht verloren.
  - Prüfung: critical · Unit-Test

## Comments

- Gebaut am 26.12.2026: `src/main/remote-control/wakes.ts`, Ablage `chat-wakes.json`. Am Handy im Chat oben rechts auf den Kontext tippen, dann „Bei Änderung wecken“: Datei ab dem Projekt, Nachricht, „Wecken“. Im Kopf steht „Wird geweckt“ oder „Wecken angehalten“.
- Eigene Änderungen erkennt Minimap an den Werkzeugen des Chats: ein Schreiben dieser Datei oder ein Befehl, der ihren Namen nennt. Ändert ein Befehl die Datei, ohne sie zu nennen (etwa ein Skript oder `git pull`), weckt das einmal; danach begrenzt es die Grenze von fünf.
- Gilt nur bei laufendem Remote Control und offenem Projekt. Was sich sonst ändert, holt das Wecken nach. Nach einem abgebrochenen oder gescheiterten Lauf wartet es auf den nächsten abgeschlossenen, wie die Warteschlange aus 64.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

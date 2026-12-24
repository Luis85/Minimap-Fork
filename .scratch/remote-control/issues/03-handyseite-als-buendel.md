---
stage: build
---

# 03: Handyseite als Vue-Bündel

**What to build:** Die Handyseite kommt als gebautes Vue-Bündel mit Tokens, Texten und Komponenten der App und kann alles, was die heutige Seite kann.

**Type:** task

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 6

**Anforderungen:** A1, A3

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/`, Zustand `sessions` und `chat`. Listen, die erst spätere Tickets füllen (PRs, Neue Session), noch nicht zeigen.
- Heute: `src/main/adapters/remote-control/` (`page.ts`, `phone-controls.ts`, `index.ts`).
- Zuschnitt: eigener Vite-Bau nach `out/phone` nach `electron-vite build`, kein zweiter Renderer-Eingang (der Bericht `index` des Einstiegsbudgets würde mehrdeutig). Ort `src/renderer/src/phone/`, eigene Zone in `.fallowrc.jsonc`. Entwicklungs- und E2E-Lauf brauchen den Bau auch.
- Der Server liefert nur eine feste Liste gebauter Dateien. Die Richtlinie braucht zusätzlich `style-src 'self'` und `font-src 'self'`; `'unsafe-inline'` fällt möglichst weg.
- `MarkdownView` greift bei Links und entfernten Bildern auf `window.minimap` und Stores zu. Auf dem Handy darf davon nichts werfen oder nachladen.
- Das Zugangstoken liegt heute in `localStorage` des Handys; ESLint verbietet das im Renderer, die Ausnahme braucht eine Begründung.

## Abnahmekriterien

- [ ] Koppeln, Sessionliste, Chat, Freigaben, Rückfragen und Terminaltasten gehen wie vorher.
  - Prüfung: critical · jeder heutige Ablauf hat einen Test an der neuen Seite · manual
- [ ] Die Seite lädt im gepackten Programm und im Entwicklungsmodus vom lokalen Server, ohne Zugriff ins Internet.
  - Prüfung: standard · Start aus dem Paket und aus dem Dev-Lauf · manual
- [ ] Die Inhaltsrichtlinie der Seite wird nicht gelockert: kein Inline-Skript, kein eval.
  - Prüfung: critical · Test der Antwort-Header · manual
- [ ] Bei 320 px Breite ist nichts abgeschnitten, Tippziele sind mindestens 44 px hoch.
  - Prüfung: standard · Bilder bei 320 und 390 px · manual
- [ ] `page.ts` und seine Hilfen sind entfernt.
  - Prüfung: standard · kein toter Code laut fallow · manual

## Comments

- Gebaut in Welle 1 (2a82aeeca, f4c902fc7, 0df6e1c36, 79c9cc366), Prüfung am Ende. Offen: Start aus dem Paket, echtes Handy, WebKit.
- Start der gebauten App (`npm run build`, `--test-remote-control`, eigenes Netz): Seite, Skript, Stile, Manifest 200 mit der erwarteten Richtlinie, `/sessions` ohne Anmeldung 401. Der Start aus dem Paket (asar) steht noch aus.

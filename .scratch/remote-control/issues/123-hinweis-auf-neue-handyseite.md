---
stage: verify
---

# 123: Das Handy weist auf die neue Fassung hin

**What to build:** Nach einem Update sagt die offene Handyseite, dass es eine neue Fassung gibt. Ein Tipp lädt sie, und man steht wieder an derselben Stelle.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · Entscheidung 5

**Anforderungen:** A1, A2

## Hinweise zum Bau

- Weg und nicht abgeschickte Texte überstehen ein Neuladen bereits (`src/renderer/src/phone/place-store.ts`). Die Seite kennt bisher nur `MINIMAP_VERSION`; die bleibt zwischen zwei Commits gleich und taugt nicht als Kennung.
- Den Verbindungsweg nutzen, den `use-live.ts` nach einem Neustart ohnehin wieder aufbaut.

## Abnahmekriterien

- [x] Verbindet sich eine ältere Seite mit einem neueren Stand, erscheint ein Hinweis, der sich schließen lässt, je Fassung einmal. Bei gleicher Fassung erscheint nichts.
  - Prüfung: standard · Komponententest
- [x] Ein Tipp auf den Hinweis lädt neu. Projekt, Chat und ungesendeter Text sind danach unverändert, und nichts geht doppelt ab.
  - Prüfung: critical · E2E
- [x] Von selbst lädt die Seite nie neu.
  - Prüfung: critical · Komponententest
- [x] Gehen beim Neuladen ausgewählte Anhänge verloren, warnt die Seite vorher.
  - Prüfung: standard · Komponententest
- [ ] Bei 390 und 320 px verdeckt der Hinweis weder Eingabefeld noch Senden, auch bei offener Tastatur.
  - Prüfung: review · Bilder der Handyseite und iPhone

## Comments
- Gebaut am 26.12.2026: Der Server bildet aus den Dateien der Seite eine Kennung und nennt sie mit jedem Strom der Änderungen; die Seite vergleicht sie mit ihrer eigenen. „Neu laden“ ist gesperrt, solange ein Auftrag unterwegs ist, damit nichts doppelt abgeht. Bilder bei 390 und 320 px, auch mit 380 px Höhe wie bei offener Tastatur: Der Hinweis steht über dem Kopf der Ansicht, Eingabefeld und Senden bleiben frei. Offen: iPhone. Eine Seite von vor diesem Stand kennt den Hinweis noch nicht und muss einmal von Hand geladen werden.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux. Offen von Hand: die Bilder sind geprüft, das iPhone fehlt.

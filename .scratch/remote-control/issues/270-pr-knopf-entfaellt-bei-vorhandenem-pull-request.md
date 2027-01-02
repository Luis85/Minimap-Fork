---
stage: verify
---

# 270: „PR erstellen“ entfällt im Eingabefeld, sobald der Chat einen Pull Request hat

**What to build:** Hat ein Chat schon einen offenen Pull Request, steht im Eingabefeld kein PR-Knopf mehr. Der Weg zum vorhandenen Pull Request bleibt im Menü „⋯“ des Chats.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-075 · Verwandt: 212 (Knopf „PR erstellen“), 249 (Blatt für neue Pull Requests), 250 (weiterer Pull Request), 260 (Menü „⋯“), 267 (Zeichen ausrichten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Wenn eine Session bereits einen PR hat wird der PR button im composer nicht angezeigt.“ Auf Rückfrage bestätigt: Der Knopf soll dann verschwinden.

**Nutzen:** Neben „Senden“ steht nur, was dort gebraucht wird.

**Geändert gegenüber 212:** Dort führt der Knopf bei vorhandenem Pull Request zu ihm.

## Befund

**Belegt** (nur gelesen): Bei vorhandenem Pull Request zeigt `PullButton.vue` heute ein anderes Zeichen und öffnet ihn (`tap` in `use-work.ts`). Das Menü „⋯“ hat dafür schon einen eigenen Eintrag (`ChatMenu.vue`).

## Abnahmekriterien

- [x] Hat der Chat einen offenen Pull Request, fehlt der Knopf im Eingabefeld, in Ruhe und beim Schreiben. „Senden“ bleibt an seiner Stelle.
  - Prüfung: standard · Komponententest
- [x] Das gilt auch direkt nach dem Anlegen vom Handy, ohne die Seite neu zu laden.
  - Prüfung: standard · Komponententest
- [x] Der vorhandene Pull Request lässt sich in jedem dieser Fälle über das Menü „⋯“ öffnen.
  - Prüfung: standard · Komponententest
- [x] Ist der Pull Request gemergt oder geschlossen, steht der Knopf wieder da.
  - Prüfung: standard · Komponententest
- [x] Solange noch nicht feststeht, ob es einen gibt, blitzt der Knopf nicht kurz auf.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahme: Ein weiterer Pull Request (FB-053) beginnt dann über einen Eintrag im Menü „⋯“; er kommt mit 249 und 250.
- 27.12.2026, Projektleitung: Freigegeben, mit dem Push von 259. Der Stand mit 150 und 265 bis 267 ist schon gepusht und wird nicht aufgehalten.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - Der Knopf erscheint erst, wenn der Rechner gesagt hat, dass es keinen offenen Pull Request gibt. Der Rechner antwortet dafür jetzt aus dem, was er lokal weiß, auch während der Agent arbeitet und auch für einen, den nur Git kennt.
  - **Dabei behoben:** Der Rechner merkte sich einen vom Handy angelegten Pull Request bis zum Programmende. Nach dem Merge wäre der Knopf nicht zurückgekommen.
  - Das Menü „⋯“ führt auch dann hin, wenn die Zeile des Chats ihn noch nicht nennt.
  - Browser bei 390 und 320 px: In Ruhe, beim Schreiben, mehrzeilig und im Lauf steht nur „Senden“ oder „Unterbrechen“ da, an derselben Stelle. Am iPhone offen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4, 5 belegt.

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

- [ ] Hat der Chat einen offenen Pull Request, fehlt der Knopf im Eingabefeld, in Ruhe und beim Schreiben. „Senden“ bleibt an seiner Stelle.
  - Prüfung: standard · Komponententest
- [ ] Das gilt auch direkt nach dem Anlegen vom Handy, ohne die Seite neu zu laden.
  - Prüfung: standard · Komponententest
- [ ] Der vorhandene Pull Request lässt sich in jedem dieser Fälle über das Menü „⋯“ öffnen.
  - Prüfung: standard · Komponententest
- [ ] Ist der Pull Request gemergt oder geschlossen, steht der Knopf wieder da.
  - Prüfung: standard · Komponententest
- [ ] Solange noch nicht feststeht, ob es einen gibt, blitzt der Knopf nicht kurz auf.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahme: Ein weiterer Pull Request (FB-053) beginnt dann über einen Eintrag im Menü „⋯“; er kommt mit 249 und 250.
- 27.12.2026, Projektleitung: Freigegeben, mit dem Push von 259. Der Stand mit 150 und 265 bis 267 ist schon gepusht und wird nicht aufgehalten.

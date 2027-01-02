---
stage: verify
---

# 284: Im neuen Chat gibt es keine Wahl von Ordner, Branch oder Worktree

**What to build:** Das Eingabefeld außerhalb eines Chats fragt nicht mehr nach dem Ort. Zur Wahl steht dort nur, statt eines neuen Chats eine andere Session anzusprechen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-091 · Verwandt: 30 (Arbeitsordner), 45 (Vorgaben je Gerät), 49, 52, 208 (Projektauswahl), 269, 283

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Im neuer chat composer will ich kein ordner, branch, worktree wählen. Nur eine andere session.“

**Nutzen:** Ein neuer Chat beginnt mit der Nachricht, nicht mit Fragen zur Ablage.

## Befund

- Über dem Text stehen heute drei Auswahlen: das Ziel („Neuer Chat“ oder eine Session, `TargetChoice.vue`), das Projekt mit Ordner-Symbol und der Arbeitsordner mit Branch-Symbol (beide `StartPlace.vue`).
- Der Arbeitsordner bietet „Hauptordner“, „Neuer Worktree“ und „Idee mit Draft-PR“. Für die ersten beiden gibt es schon eine Vorgabe je Gerät in den Einstellungen (`StartDefaults.vue`).
- Eine Idee lässt sich auch über den Knopf im Kopf des Backlogs beginnen (`PullList.vue`).
- Das Projekt ist seit 208 schon durch die Projektauswahl bestimmt.
- Arbeitet im Hauptordner schon jemand, sagt das heute nur das Wort an dieser Auswahl (`shared`). Dieser Hinweis ginge verloren.

## Abnahmekriterien

- [ ] Im Eingabefeld für neue Chats stehen auf keiner Seite Projekt, Ordner, Branch oder Worktree zur Wahl. Die Auswahl einer Session (269) bleibt.
  - Prüfung: standard · Komponententest je Seite · Nutzer
- [x] Ein neuer Chat beginnt im gewählten Projekt und mit dem Arbeitsordner aus den Einstellungen des Geräts. Am Pull Request beginnt er wie bisher in dessen Worktree.
  - Prüfung: critical · Komponententest und Test am Hauptprozess
- [x] Der Platzhalter nennt das Projekt, sobald mehrere zur Wahl stehen. Ohne gewähltes Projekt beginnt nichts im falschen: Das Feld führt zur Projektauswahl und behält den Text.
  - Prüfung: critical · Komponententest
- [x] Eine früher im Feld gewählte Abweichung wirkt nicht unsichtbar weiter.
  - Prüfung: critical · Komponententest mit gespeicherter alter Wahl
- [x] Arbeitet im Hauptordner schon jemand und würde der neue Chat dort beginnen, steht das vor dem Senden kurz da.
  - Prüfung: standard · Komponententest
- [x] Eine Idee mit Draft-PR beginnt weiter über den Knopf im Backlog; dieses Formular bleibt unverändert.
  - Prüfung: standard · vorhandene Tests
- [x] In den Einstellungen bleibt die Vorgabe für den Arbeitsordner.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Annahme: Auch die Auswahl des Projekts entfällt. Sie trägt im Feld das Ordner-Symbol, und „nur eine andere session“ lässt nichts anderes übrig. Berechtigung, Modell und Aufwand hat der Nutzer hier nicht genannt; sie bleiben und werden nach 283 zu Symbolen. Die künftige Agentenwahl (268) ist sein eigener Wunsch und bleibt geplant.
- 27.12.2026, Feedback: Vorschlag: zuerst dieses Ticket, dann 283. Es ist kleiner und nimmt zwei der sechs Auswahlen weg.
- 27.12.2026, Projektleitung: Freigegeben, nach 274, 275 und 278, vor 279. Die Annahmen gelten.
- 27.12.2026, Umsetzung: Gebaut. „In neuem Chat fortsetzen“ begann bisher immer in einem neuen Worktree. Weil die Wahl entfällt, folgt es wie jeder neue Chat dem Arbeitsordner aus den Einstellungen des Geräts. Die Projektleitung ist einverstanden; Pflicht ist der Hinweis vor dem Senden, wenn im Hauptordner schon jemand arbeitet. Er ist gebaut.
- 27.12.2026, Umsetzung: Gepusht mit `9ae1fc5d24`, Lauf 52170182108 im zweiten Versuch grün, die App läuft darauf. Im ersten Versuch scheiterten zwei Fälle zu Workspaces, die einzeln wiederholt grün waren. Offen: der Blick des Nutzers, und beim zweiten Kriterium der ausdrückliche Test am Hauptprozess für diesen Weg.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`session-start.test.ts`): Der Chat beginnt im gewählten Projekt und an keinem anderen Ort (2). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 2. Der Rest braucht das iPhone oder VoiceOver.

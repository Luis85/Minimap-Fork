---
stage: verify
resolved_from: ready-for-agent
---

# 139: Ein Chat wird nach Zeit geweckt und kann sich selbst wieder vorlegen

**What to build:** Der Nutzer legt eine tägliche Uhrzeit fest, und der Agent darf sich mit seiner Erlaubnis einmalig wieder vorlegen, etwa „in 30 Minuten noch einmal nachsehen“.

**Type:** task

**Blocked by:** 138

**Status:** resolved

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A5

## Vorgaben

- Es gilt dieselbe einmalige Erlaubnis je Chat wie in 138, keine zweite.
- Werkzeug des `minimap`-Servers für den eigenen Chat, nach dem Muster von `chat_rename` und `chat_branch`: vorlegen, ansehen, zurücknehmen. Ein anderer Chat ist nicht wählbar.
- Grenzen: höchstens eine offene Wiedervorlage je Chat, frühestens nach 5 Minuten, spätestens nach 24 Stunden.
- Der Grund, den der Agent angibt, ist eine Zeile und am Handy sichtbar.
- Wiedervorlagen und Uhrzeiten zählen zur Tagesgrenze aus 138.

## Abnahmekriterien

- [x] Eine tägliche Uhrzeit weckt den Chat einmal am Tag, auch nach einem Wechsel der Sommerzeit.
  - Prüfung: standard · Unit-Test mit gestellter Uhr
- [x] Ohne Erlaubnis des Nutzers lehnt das Werkzeug ab und nennt den Grund. Der Agent kann sich die Erlaubnis nicht selbst geben.
  - Prüfung: critical · Unit-Test
- [x] Die Grenzen für Anzahl und Dauer gelten; ein Verstoß nennt die Grenze.
  - Prüfung: critical · Unit-Test
- [x] Der Chat zeigt am Handy Zeitpunkt und Grund. Der Nutzer kann die Wiedervorlage dort löschen.
  - Prüfung: standard · Komponententest
- [x] War die App zum Zeitpunkt aus oder der Rechner im Ruhezustand, wird genau einmal nachgeholt.
  - Prüfung: critical · Unit-Test
- [x] Eine offene Wiedervorlage übersteht einen Neustart und hält kein Update auf.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Projektleitung: Vom Nutzer angenommen, nach 132 und vor 85.
- 26.12.2026, Umsetzung: Gebaut, wartet auf die CI.
  - **Täglich:** Der Nutzer legt Uhrzeit und Text unter „Mehr zum Chat → Täglich wecken“ fest; das braucht keine Erlaubnis des Agenten. Es gilt die Uhr des Rechners. Gibt es die Uhrzeit am Tag der Umstellung nicht, kommt sie eine Stunde später.
  - **Wiedervorlage:** `chat_schedule` (Minuten und Grund), `chat_scheduled`, `chat_unschedule`. Sie nutzt die Erlaubnis aus 138; die Rückfrage heißt jetzt „Sich selbst wecken lassen?“, die Liste am Handy „Wecken durch den Agenten“. Dort steht sie mit Zeitpunkt und Grund und lässt sich löschen.
  - **Grenzen:** `too-soon`, `too-late` und `already-scheduled`. Uhrzeit, Wiedervorlage und Abos zählen zusammen zur Tagesgrenze.
  - **Ruhezustand:** Der Wecker schläft höchstens eine Minute und vergleicht dann die Uhr.
  - Die Fassung der Agenten-API ist 1.10.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Alle Kriterien belegt. Am iPhone noch nicht angesehen.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

# 347: Die Zahl am Reiter „Chats“ zählt auch ungelesene Antworten

**What to build:** Am Reiter „Chats“ steht, in wie vielen Chats eine ungelesene Antwort liegt oder etwas den Nutzer braucht. Wer eine Antwort liest, sieht die Zahl sofort sinken.

**Type:** task

**Status:** needs-triage

Meldung: FB-131 · Verwandt: 294 (Ungelesenes in der Chatliste), 346 („Ready“ bei ungelesener Antwort), 35 (was dich braucht, überall sehen), 232 (Leiste nur mit Zeichen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „ungelesene antworten werden als nummer am chat nav button angezeigt“

**Nutzen:** Von jeder Seite aus ist zu sehen, ob neue Ergebnisse da sind, ohne die Chatliste zu öffnen.

## Befund

**Belegt** (nur gelesen):

- Die Zahl am Reiter zählt heute nur Gespräche mit dem Stand „braucht dich“ (`use-sessions.ts`). Eine fertige, ungelesene Antwort zählt nicht.
- Ob ein Chat Ungelesenes hat, steht seit 294 in jeder Zeile, die das Handy schon lädt (`unread`). 294 ließ die Zahl am Reiter ausdrücklich unverändert; das nimmt der Nutzer hiermit zurück.

## Abnahmekriterien

- [ ] Die Zahl nennt die Chats mit ungelesener Antwort oder offener Frage oder Freigabe. Ein Chat zählt einmal, auch wenn beides zutrifft oder mehrere Antworten warten.
  - Prüfung: critical · Unit-Test je Fall · Nutzer
- [ ] Ist eine Antwort nach der Regel aus 294 gelesen, sinkt die Zahl ohne Neuladen, auch wenn sie am Rechner gelesen wurde. „Braucht dich“ zählt weiter, bis es beantwortet ist.
  - Prüfung: critical · Komponententest
- [ ] Braucht mindestens ein Chat den Nutzer, hat die Zahl die Farbe wie heute; sonst Grün wie „Ready“ (346). Der Unterschied steht auch im vorgelesenen Text.
  - Prüfung: review · Komponententest, Bilder hell und dunkel · Nutzer
- [ ] Liegt Ungelesenes nur in einem Zweig, zählt dieser mit und ist in der Liste zu finden.
  - Prüfung: standard · Komponententest
- [ ] Ohne Ungelesenes und ohne offene Fragen steht keine Zahl da. Ab 100 steht „99+“, und der Reiter wird nicht breiter.
  - Prüfung: standard · Komponententest
- [ ] Zahl und Liste zählen dieselben Projekte. Der Hinweis auf andere Projekte im Kopf nennt weiter nur, was den Nutzer braucht.
  - Prüfung: standard · Komponententest
- [ ] Die Zahlen an Backlog und Inbox bleiben, wie sie sind.
  - Prüfung: standard · vorhandene Tests

## Comments

- 28.12.2026, Feedback: Annahmen: Gezählt werden Chats, nicht einzelne Antworten. „Braucht dich“ bleibt in der Zahl enthalten, damit am Reiter nur eine Zahl steht. Sessions im Terminal zählen nur mit „braucht dich“, weil ihr Gelesen-Stand fehlt.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau zusammen mit 346.
- 29.12.2026, Feedback: Vom Nutzer am 28.12.2026 bestätigt (Eingang, 18:50 Uhr): Die Zahl zählt beides zusammen, jeden Chat einmal, der ungelesen ist oder „braucht dich“. Die Annahme oben gilt damit als entschieden.

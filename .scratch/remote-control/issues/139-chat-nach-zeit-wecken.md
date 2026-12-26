# 139: Ein Chat wird nach Zeit geweckt und kann sich selbst wieder vorlegen

**What to build:** Der Nutzer legt eine tägliche Uhrzeit fest, und der Agent darf sich mit seiner Erlaubnis einmalig wieder vorlegen, etwa „in 30 Minuten noch einmal nachsehen“.

**Type:** task

**Blocked by:** 138

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A5

## Vorgaben

- Es gilt dieselbe einmalige Erlaubnis je Chat wie in 138, keine zweite.
- Werkzeug des `minimap`-Servers für den eigenen Chat, nach dem Muster von `chat_rename` und `chat_branch`: vorlegen, ansehen, zurücknehmen. Ein anderer Chat ist nicht wählbar.
- Grenzen: höchstens eine offene Wiedervorlage je Chat, frühestens nach 5 Minuten, spätestens nach 24 Stunden.
- Der Grund, den der Agent angibt, ist eine Zeile und am Handy sichtbar.
- Wiedervorlagen und Uhrzeiten zählen zur Tagesgrenze aus 138.

## Abnahmekriterien

- [ ] Eine tägliche Uhrzeit weckt den Chat einmal am Tag, auch nach einem Wechsel der Sommerzeit.
  - Prüfung: standard · Unit-Test mit gestellter Uhr
- [ ] Ohne Erlaubnis des Nutzers lehnt das Werkzeug ab und nennt den Grund. Der Agent kann sich die Erlaubnis nicht selbst geben.
  - Prüfung: critical · Unit-Test
- [ ] Die Grenzen für Anzahl und Dauer gelten; ein Verstoß nennt die Grenze.
  - Prüfung: critical · Unit-Test
- [ ] Der Chat zeigt am Handy Zeitpunkt und Grund. Der Nutzer kann die Wiedervorlage dort löschen.
  - Prüfung: standard · Komponententest
- [ ] War die App zum Zeitpunkt aus oder der Rechner im Ruhezustand, wird genau einmal nachgeholt.
  - Prüfung: critical · Unit-Test
- [ ] Eine offene Wiedervorlage übersteht einen Neustart und hält kein Update auf.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Projektleitung: Vom Nutzer angenommen, nach 132 und vor 85.

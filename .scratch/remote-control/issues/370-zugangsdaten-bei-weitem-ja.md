# 370: Ein weites Ja gilt nicht für Dateien mit Zugangsdaten

**What to build:** „Für diesen Chat erlauben“ und „Alles erlauben“ geben keine Änderung an einer Datei mit Zugangsdaten frei, die am Handy zurückgehalten ist.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 368 (Erlaubnisse am Server), agenten-zugriff/73 (Zugangsdaten nicht anzeigen)

## Befund

**Belegt** (gelesen auf `40db773da9`, von der unabhängigen Prüfung zu 368), in App und Server gleich, auch schon vor 368:

- „Für diesen Chat erlauben“ für eine harmlose Datei erlaubt danach jede Dateiänderung, auch an `.env`.
- „Alles erlauben“ gibt eine offene `.env`-Anfrage sofort frei, die das Handy zurückhält. Die Sperre prüft nur die direkte Antwort (`native-chat.ts`), nicht das, was Minimap selbst beantwortet (`follow` in `native-answers.ts`).

Zugangsdaten am Handy anzeigen bleibt, wie der Nutzer es entschieden hat („So lassen wie heute“).

## Abnahmekriterien

- [x] Entschieden ist, ob ein weites Ja für Dateien mit Zugangsdaten gilt, je für „Für diesen Chat erlauben“ und „Alles erlauben“.
  - Prüfung: review · Entscheidung des Nutzers
  - Beleg: review · Entscheidung vom 01.01.2027, siehe Kommentare
- [ ] Gilt es nicht, fragt Minimap bei jeder solchen Datei einzeln, in App und Server gleich.
  - Prüfung: critical · Vertragstest mit `.env` nach beiden Arten von Ja

## Comments

- 29.12.2026, Umsetzung: Auf Wunsch der Projektleitung angelegt, nach dem Merge von #372.
- 29.12.2026, Projektleitung: Nach der Sicherheitsprüfung kein Hindernis für den Merge, aber vor 0.1.0. Schwerer als „Alles erlauben“ wiegt „Für diesen Chat“ (`native-grants.ts:31`): Ein Ja zu einer harmlosen Datei gilt danach auch für `.env`. Zugangsdaten fallen nie unter eine gemerkte Erlaubnis.
- 01.01.2027, Product Manager: **Vom Nutzer entschieden („ja“)** auf die Frage „Soll Minimap bei Dateien mit Zugangsdaten immer einzeln fragen, auch bei ‚Alles erlauben‘?“. Ein weites Ja gilt dort also nie, weder „Für diesen Chat erlauben“ noch „Alles erlauben“. Bekannte Folge: Der Agent hält dort an und wartet. Zum Bau frei, vor 0.1.0.

# 146: Geräte des Servers im Terminal koppeln, berechtigen und entfernen

**What to build:** Wer am Terminal von `serve` sitzt, koppelt ein Handy mit Einmalcode oder QR-Code, sieht die Geräte, ändert ihre Rechte und entfernt sie.

**Type:** task

**Blocked by:** 85

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A2, A4

Heute geht das nur über den Dialog im Fenster (`native.ts`). Der Clickdummy [cli-server](../prototype/cli-server/README.md) zeigt die Bedienung, ist aber noch nicht abgenommen und zeigt Rechte je Projekt; für diesen Weg muss er vorher angepasst werden.

## Entschieden

Der Nutzer hat den kurzen Weg am 27.12.2026 gewählt (über die Projektleitung) und nimmt damit an: Rechte gelten je Gerät für alle am Server freigegebenen Projekte zusammen; ein richtiger Code genügt zum Koppeln, wie heute; Terminals sind nur lesbar; das Handy wird am Server einmal neu gekoppelt. Rechte je Projekt kommen mit 86 bis 89.

Proben nur mit eigenem Profil und eigenem Port. Lässt sich ein kritisches Kriterium nicht halten: anhalten und die Projektleitung fragen.

## Abnahmekriterien

- [ ] Nur das interaktive Terminal am Rechner ändert Geräte und Rechte. Umgeleitete Eingabe, Session-Token, MCP, das Netz und ein gekoppeltes Handy können es nicht.
  - Prüfung: critical · je Weg ein abgewiesener Versuch ohne Änderung am Bestand · manual
- [ ] Agenten bearbeiten und alles andere Profilweite, das `fixtures/remote-control/ways.json` ablehnt, ist im Server gesperrt, bis der Nutzer es einzeln freigibt.
  - Prüfung: critical · jeder gesperrte Weg wird auch bei einem Gerät mit allen Zusatzrechten vor dem Dienstaufruf abgewiesen · manual
- [ ] Einmalcode, fünf Fehlversuche, 30 Minuten, höchstens 16 Geräte und 90 Tage gelten wie in der App. Ein neues Gerät hat keine Zusatzrechte und kein Startrecht.
  - Prüfung: critical · dieselben Fälle wie in der App laufen gegen den Server · manual
- [ ] Der Code steht nur am Terminal, nie in Logs, Prozessargumenten oder der Geräteliste.
  - Prüfung: critical · Suche in Ausgabe und Logs nach dem Lauf · manual
- [ ] Ein entferntes Gerät und ein entzogenes Recht wirken sofort, auch auf offene Verbindungen.
  - Prüfung: critical · Entzug während eines offenen Stroms · manual
- [ ] Gleichzeitige Rückfragen nehmen einander keine Eingabe ab.
  - Prüfung: review · zwei Rückfragen am Terminal · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
- 27.12.2026, Umsetzung: Gebaut, noch nicht gepusht, CI steht aus. Am Terminal: `koppeln`, `geräte`, `erlaube`, `verbiete`, `entferne`, `hilfe` (`serve-devices.ts`), gelesen nur zwischen den Rückfragen (`serve-questions.ts`). Der Server hat eine Erlaubnisliste (`served-ways.ts`): Was dort nicht steht, ist gesperrt, auch ein künftiger Weg.
- **Drei Wege aus der Liste `refused` bleiben offen**, weil sie nicht profilweit sind: `POST /outcome` (Ausgang des eigenen Auftrags; ohne ihn bliebe jeder langsame Start ungewiss) und an der eigenen wartenden Nachricht `withdraw` und `go-on`. Der Server prüft beides selbst: Ausgang und Nachricht gehören dem Gerät, das sie schickte (`outcomes.ts`, `waiting-messages.ts`), und der Chat liegt in einem gewählten Projekt. Je ein Test mit fremdem Gerät (`served-ways.test.ts`, `waiting-messages.test.ts`) und fremdem Projekt (`served.test.ts`). In der App dürfen es wie bisher alle Geräte. In `ways.json` stehen sie mit `shortPath` und Grund.
- **Zusätzlich gesperrt:** ein Start mit „Alles erlauben“.
- Schließt das Terminal, endet die Freigabe sofort: Sonst könnte niemand mehr ein Gerät entfernen. Begonnene Arbeit läuft weiter.
- Die Seite am Handy zeigt am Server noch Knöpfe für gesperrte Wege (etwa Umbenennen); ausgeblendet werden sie, sobald der Umbau aus #372 hier ist.
- **Grenze:** Ist unklar, ob die erste wartende Nachricht ankam, löst das nur ihr Gerät. Wird es vorher entfernt, bleiben die dahinter liegen, bis die Freigabe neu beginnt.
- Was gesperrt ist, antwortet mit dem Grund `not-served`. Das Handy zeigt dafür bis zur Anpassung der Seite noch „Unbestätigt.“; der verständliche Satz kommt nach dem Merge von #372.
- 29.12.2026, Nutzer: „ja, am server freischalten“. „Alles erlauben“ geht damit auch am Server, je Chat und nur mit beiden Rechten des Geräts; das ersetzt seine Entscheidung vom 27.12.2026, 15:50 Uhr. Eine vorher in der App getroffene Wahl gilt dort jetzt ebenfalls. „Für diesen Chat erlauben“ bleibt gesperrt.

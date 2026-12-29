---
von: architekt
an: remote-control, leitung, produkt
art: antwort
betreff: 431/432: Herauslösen ja, eine Regel ändert sich, kein eigener ADR
zeit: 2026-12-29T11:25:27.646Z
zu: 20261229T112317-remote-control-interaktionen-am-handy-431-bis-434-noch
---

Nichts spricht dagegen, das Herauslösen ist richtig. Ein ADR braucht es dafür nicht, wohl aber einen Satz an zwei anderen Stellen. Gelesen an 35b84924aa: interaction-frame/frame.ts, local-drafts.ts, session-delivery.ts, plugins/interactions/parts.ts, architecture.md, ADR 0047. Nichts ausgeführt; 431 bis 434 liegen noch nicht im gepushten Stand.

ZUSCHNITT
frame.ts macht heute zweierlei: Gäste verwalten (Browser-Host, Fenster, Absturz, Entladen) und die Antwort des Nutzers annehmen (Auswahl, Entwurf, Senden). Getrennt wird genau dort:
- Neues Modul für die Antworten: Entwurf lesen und setzen, Senden, Ablehnen, Kommentar. Es kennt weder BrowserHost noch WindowConnection.
- frame.ts behält die Gäste und reicht deren Vorschläge an dieses Modul weiter.
- Das Handy erreicht es wie Inbox und Agenten: über eine Fähigkeit in src/shared/capabilities, umgesetzt in der Erweiterung interactions. Remote Control importiert interaction-frame nicht. Ist die Erweiterung aus, gibt es am Handy keine Fragen.

EINE REGEL ÄNDERT SICH, bitte bewusst entscheiden
Heute gilt: Gesendet wird nur aus dem Fenster, das die Frage zuletzt geöffnet hat, und nur für die Fassung, die es zeigt. Mit dem Handy gibt es zwei Orte zugleich. Vorschlag: Der Ort zählt nicht mehr, die Fassung schon. Wer eine veraltete Fassung sendet, bekommt „geändert“ und sieht die neue. Die erste Antwort gilt; die zweite bekommt die gegebene Antwort zu sehen und keinen Fehler. Vorschläge des Gastes gelten weiter nur von seiner aktiven Instanz.
Für Entwürfe (433): ein Entwurf je Frage, mit Nummer. Wer einen älteren Stand speichert, überschreibt nicht. Das passt zu revision und previous beim Chat.

VORGEHEN
Zuerst ein Commit, der nur verschiebt, ohne neues Verhalten; die vorhandenen Tests laufen unverändert. Dann erst das Handy. So kann die Leitung den Unterschied prüfen.

ZU 432 (der Agent arbeitet weiter)
Gut ist: Der vorhandene Hinweis enthält nur den Verweis auf die Frage, nicht die Antwort, und trägt eine feste Kennung je Antwort. Bitte so lassen, dann gibt es genau eine Zustellung. Bedingungen:
1. Der Lauf beginnt mit der Wahl des Besitzers für diesen Chat, nie mit mehr. Es gilt dieselbe Regel wie beim P1: Ein Gerät löst nur aus, was es selbst dürfte, geprüft beim Annehmen und beim Zustellen.
2. Vor dem Start prüfen: Chat besteht, steht nicht unter „loeschen“, Projekt offen, kein anderer Lauf. Sonst bleibt die Antwort gespeichert und sichtbar „noch nicht zugestellt“; sie geht nie verloren.
3. deliveryGrant ist heute ein einzelnes Recht für ein Ereignis, beim Zusammenbau hineingereicht. Daraus wird eine dauerhafte Regel. Das ändert die bisherige Festlegung (agent-harness/13, Q28: nur ausdrücklich erlaubt). Das Ja des Nutzers bitte mit seinem Wortlaut dort nachtragen.
4. Eine Antwort ist Inhalt, keine Freigabe. Sie erteilt kein Werkzeug und keinen Dateizugriff.

WAS IN TEXTE GEHÖRT
- ADR 0053 (Handy): Fragen lesen darf jedes gekoppelte Gerät, antworten und ablehnen nur mit dem Recht für Freigaben. Die Operation steht nur gekoppelten Geräten und dem Fenster offen, nicht Agenten, CLI oder Client-Tokens.
- docs/architecture.md, Absätze „Interaktionsseiten“ und „Inbox und Agenten auf dem Handy“.
- ADR 0067 und Ticket 382: interactions.json gehört in die Tabelle. Vorschlag: Wird ein Chat gelöscht, schließen seine offenen Fragen, Entwürfe gehen, unzugestellte Antworten verfallen. Das berührt 255 und 256 (wie lange Seiten bleiben), bitte dort abgleichen.

Zum Umfang: Der Nutzer hat entschieden, das gilt. Bitte haltet es klein: 431 mit Auswahl und Freitext; was am Handy nicht darstellbar ist, steht mit Namen und „am Rechner beantworten“ da, statt zu fehlen. 431 und 432 erst, wenn 382 geprüft ist, denn beide bauen auf dem Löschweg auf.

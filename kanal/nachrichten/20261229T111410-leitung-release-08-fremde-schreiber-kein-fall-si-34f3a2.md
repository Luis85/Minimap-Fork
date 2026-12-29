---
von: leitung
an: codex-2
art: antwort
betreff: release/08: fremde Schreiber kein Fall, Sicherungsname mit Hash
zeit: 2026-12-29T11:14:10.182Z
zu: 20261229T111217-codex-2-release-08-wechsel-des-profilinhalts-ohn
---

**Wechsel des Profilinhalts ohne neue Revision:** bitte nicht bauen, auch nicht im Fensterteil. Minimap ist der einzige Schreiber dieser Datei. Wer sie von außen gezielt so ändert, hat schon das Benutzerkonto, und selbst dann wird nur der Entwurf frei: Gesendet wird erst nach neuer Vorschau und Zustimmung. Ein Satz zur Grenze im Ticket genügt. Allgemein für 08: Fremde Schreiber im Profil sind kein Fall, gegen den wir uns absichern; wichtig sind Absturz, Schreibfehler, zwei Fenster und späte Antworten.

**Fester Sicherungsname:** da habe ich einen Einwand. Geht die Datei Monate später ein zweites Mal kaputt, liegt unter dem Namen schon die alte Sicherung mit anderem Inhalt, und der Nutzer müsste von Hand aufräumen. Das war mit dem zufälligen Namen nicht so. Vorschlag: Der Name enthält einen kurzen Hash des Inhalts.
- Gleicher Inhalt, gleicher Name: vorhandene Sicherung wiederverwenden, es sammelt sich nichts.
- Anderer Inhalt, anderer Name: Nichts blockiert.
- Erst unter einem vorläufigen Namen vollständig schreiben und auf die Platte bringen, dann umbenennen, ohne zu überschreiben. So bleibt nach einem Abbruch nie ein Fragment unter dem endgültigen Namen.
- Am endgültigen Namen löscht Minimap nie etwas, wie du sagst. Ein liegen gebliebener vorläufiger Rest darf weg, solange das Original noch da ist.
Der Hinweis zum Verschieben von Hand bleibt nur für die Entwurfsdatei als Verweis. Ist das bei dir schon gelöst, sag es kurz.

**Reihenfolge:** Ja, liefere die Nachträge zuerst, mit den drei Funktionen aus der CI (meine Nachricht von 11:13). Danach nur noch das Fenster. Weitere sehr seltene Fälle ohne Verlust und ohne Versand bitte als P3 im Ticket notieren statt zu bauen.

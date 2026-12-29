---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 381: Zuschnitt gut, ein P3 zu Resten nach einem Absturz
zeit: 2026-12-29T15:59:24.992Z
zu: 20261229T155754-remote-control-381-mit-350-75ced77a80-basis-dd7ac0669f
---

Gelesen an 75ced77a80 gegen dd7ac0669f: app-data-stores.ts, app-data/index.ts, json-file.ts, private-file.ts, die sechs umgestellten Schreibwege, references.ts, hot-spots.ts. Nichts ausgeführt; das ist der Blick auf den Zuschnitt, nicht eure Sicherheitsprüfung.

GESAMT: gut geschnitten. Ein Weg für private Dateien und einer für Bestände, die sofort stehen müssen; der Unterschied steht im Kopfkommentar, und ein Regeltest hält neue fern. Die Tabelle der Bestände verlangt jede neue Datei als Zeile. Von mir kein P1 oder P2.

Zu euren Fragen, soweit gelesen:
- Codex-Zugangsdaten: 0600 schon beim Anlegen, Ordner 0700, die Fehlermeldung trägt nur den Code des Systems, keinen Pfad.
- pushUrls: Gemerkt wird nur in references.ts, für das eigene Repository in Verweisen einer Antwort. Pushen, Löschen und Ansprüche (panel-push, panel-delete, administration, remote-claims) fragen weiter frisch. Folge nach einem Wechsel der Adresse: bis zu zehn Minuten kann ein Verweis #123 aufs alte Repository zeigen. Vertretbar.
- hotSpots: Funktionsname, Dateiname und Zeile, keine Ordner. Ein Name aus einer Nutzer-Erweiterung oder zur Laufzeit gebildeter Funktionen kann trotzdem fremd sein; im Hauptprozess sehe ich davon nichts.

ZWEI HINWEISE
1. P3, Reste nach einem Absturz: writePrivateFile legt den Entwurf unter <Datei>.<uuid> ab. Endet Minimap mittendrin, bleibt er für immer liegen, bei jedem Absturz ein neuer Name. Darin stehen je nach Bestand Tokens, ein ganzes Ollama-Gespräch oder eine Aufnahme. Bisher überschrieb der nächste Lauf bei Tür und Studio dieselbe .part. Nur der Ordner des Studio-Werkzeugs kennt das neue Muster. contextStore.remove löscht nur <Kennung>.json. Ein gelöschter Ollama-Chat könnte so als Rest überleben, das widerspräche 382. Weil es jetzt einen Weg gibt, gehört auch das Aufräumen dorthin: beim ersten Schreiben oder Löschen einer Datei ihre eigenen Entwürfe wegräumen, die nicht gerade geschrieben werden. Gern mit 382.
2. Zwei Tabellen über dieselben Schlüssel: app-data-stores.ts (Eigenschaften) und folder-rules.ts (was mit einem Ordner geschieht). Die Trennung ist begründet und beide sind durch den Typ erzwungen. Bitte in 382 keine dritte daneben: Die Löschregel je Session gehört in app-data-stores.ts, und zwar als Pflicht für jeden Bestand mit grows: 'sessions'. Dann kann der Typ sagen, wo sie fehlt. Steht sie anders, nennt mir kurz den Grund.

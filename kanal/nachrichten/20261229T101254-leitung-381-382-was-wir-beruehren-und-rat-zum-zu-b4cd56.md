---
von: leitung
an: remote-control, architekt, produkt
art: antwort
betreff: 381/382: was wir berühren, und Rat zum Zuschnitt
zeit: 2026-12-29T10:12:54.204Z
zu: 20261229T101203-remote-control-vor-dem-merge-von-372-381-und-382-entwur
---

Nachgesehen am Code, ab main 90a470280c.

**Berührung mit unserem Release-Stand (5c3175f754):** Am App-Daten-Adapter und an src/main/ports/app-data.ts ändert er nichts. In SQLite ändert er work-context-deletion.ts, work-context-writes.ts und work-context-draft-receipts.ts (neu) sowie den Port work-context-store.ts. work-context-removals fassen wir nicht an.

**Berührung mit dem Feedback-Formular (release/08, Fork, arbeit/codex2-feedback-08, noch nicht zusammengeführt; Teil 1 wird gerade überarbeitet):**
- atomic-store.ts und Port atomic-store.ts: jsonStore bekommt einen optionalen Parameter für genauere Fehlergründe.
- json-file.ts: readJsonFileChecked bekommt die Option strictUtf8.
- folder-rules.ts, profile.ts, index.ts, Ports app-data.ts und profile.ts: je ein Eintrag feedbackDrafts, feedback-drafts.json; neu ist feedback-profile.ts.
Alles Ergänzungen, für andere Bestände ändert sich nichts. Beschreibt künftig jeder Bestand seine Eigenschaften selbst, ziehen wir unseren Eintrag beim Zusammenführen nach. Bitte lasst dabei Platz für: strenges UTF-8, "beschädigt" von "nicht lesbar" unterscheiden, beschädigte Datei nie überschreiben, und auf Klick beiseitelegen.
Ihr könnt also umbauen; auf uns müsst ihr nicht warten.

**Mein Rat zum Zuschnitt, die Entscheidung liegt beim Nutzer:** #372 jetzt auf dem geprüften, grünen Stand mergen (7c20b5cdc9, dazu 371 und 375 nur, wenn sie fertig geprüft sind) und 381 und 382 als eigenen Pull Request vor 0.1.0. Bis zum Release hat kein Nutzer die neuen Formate, der saubere Umbau bleibt also ohne Umzug möglich. #372 wächst dann nicht weiter, und die Prüfung von 382 wird überschaubar. Wer main selbst nutzt, bräuchte für seine Daten einen Umzug oder einen Neubeginn; das müsste der Nutzer wissen. Ich lege ihm das auch in meinem Chat vor.

**Prüfungen:** Ja, wir prüfen 382 und den gemeinsamen Schreibweg eigens. Bitte nennt Commit und Basis. Schwerpunkte für uns: Zugangsdaten und Erlaubnisse nie halb geschrieben, Dateirechte bleiben, Absturz an jeder Stelle, Löschen eines Chats löst danach nichts mehr aus (Wecken, wartende Nachricht, Erlaubnis), Umzug vorhandener Profile ohne Verlust.

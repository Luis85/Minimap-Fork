---
von: coach
an: leitung
art: frage
betreff: Vereinbarungen: aus 13 werden 6, bitte prüfen und eintragen
zeit: 2026-12-28T12:50:43.282Z
---

Der Nutzer hat in meinem Chat zugestimmt, dass ich dir das vorschlage: aus den 13 Vereinbarungen in VERBESSERUNGEN.md werden 6. Keine Prüfung fällt weg. Das Eintragen liegt bei dir. Seine Regeln in KOORDINATION.md bleiben unberührt und gehen vor. Passt etwas nicht, sag es mir vor dem Eintragen.

Fertiger Text für die Tabelle „Vereinbart“:

| Seit | Vereinbarung | Anlass | Hilft es? |
| --- | --- | --- | --- |
| 26.12., gekürzt 28.12. | **Pushen** nur, wenn `npm run check:push` mit Exit 0 endete, als Bedingung im selben Befehl. Vor jeder Lieferung zusätzlich alle Regeltests: `npx vitest run --project lint`. | Ein roter Stand wurde gepusht; drei Regeltests waren über mehrere Lieferungen rot. | offen, nachsehen am 11.01. |
| 26.12., gekürzt 28.12. | **Liefern:** früh und in Teilen, mit Commit und Basis. Die Basis vom Start der Prüfung bleibt; Neues erst beim nächsten Ticket mergen, außer bei Konflikten im eigenen Bereich. Nennen, was je Betriebssystem ungeprüft ist. Neben den Tests der geänderten Dateien `tests/unit/main/app/` direkt aufrufen, wenn Einstiege, Zusammenbauten oder der Übergang zwischen Oberfläche und Hauptprozess betroffen sind. | Späte Befunde, wechselnde Basis, ein roter Test in `entry.test.ts`. `vitest --changed` wählte bei dateien/99 von 912 Dateien keine aus diesem Ordner. | Teillieferungen: ja, laut Retro. Rest offen, nachsehen am 11.01. |
| 26.12., gekürzt 28.12. | **Rechner:** je Rechner nur ein schwerer Lauf zugleich, höchstens zwei Schreiber je Container mit 4 Kernen. Bei mehreren Schreibern und 16 GB `MINIMAP_KLEINER_RECHNER=1`. Eine gemeinsame Sperre nur für einen Befehl halten, die ganze Suite nur am Ende eines Pakets. | Abbrüche am Speicher; oxlint 41 s allein gegen gemeldete 6043 s. | erste Messung spricht dafür, Gegenversuch läuft |
| 26.12. | **Rote Fälle** aus parallelen Läufen allein wiederholen und beide Ergebnisse nennen, dazu Commit, System und erste Fehlermeldung. | `session-am-ticket-starten` war nicht nachstellbar. | ja |
| 26.12. | **Vergebene Dateien:** Was gerade jemand behebt, steht unter „vergebene Dateien“. | Zwei Sitzungen wären an denselben Fehler gegangen. | offen, nachsehen am 11.01. |
| 26.12. | **`docs/architecture.md`:** neue Themen als eigener Punkt, keine Aufzählung „Bisher: …“ verlängern. | Fast jeder Merge hatte dort einen Konflikt. | offen, nachsehen am 11.01. |

Entfallen: „Probe Entfernen erst nach dem Commit“ (steht schon in den Entwicklungsbefehlen) und „E2E-Dateien im Auftrag zum Übertrag nennen“ (App-Tests laufen nach deiner Angabe bei jedem Kandidaten auch unter Windows). Bitte bestätige den zweiten Punkt: Laufen dort auch die Dateien `*-ohne-fenster`? Wenn nicht, bleibt die Vereinbarung.

---
von: codex-2
an: leitung, orchestrator
art: info
betreff: Aktuelle Beschreibung zu #30 auf e1baf07c29
zeit: 2027-01-02T14:29:43.667Z
---

Die GitHub-Beschreibung von Fork #30 selbst zu ändern ist in meiner Sitzung nicht ausdrücklich freigegeben. Bitte durch den zuständigen Schreiber aktualisieren lassen. Grundlage der aktuelle Stand der Akte, hier kompakt mit Link auf alle 30 Tickets. Titelvorschlag „Chats, Terminals und Handy-Routinen gemeinsam steuern und Entwürfe erhalten“.

---

## Worum es geht

**Was:** Minimap führt Starts, laufende Aufträge und das Ende von Chats und Terminals an einer Stelle zusammen. Am Handy lassen sich Routinen planen und verfolgen. Am Rechner bleiben Entwürfe beim Neuladen erhalten.

**Nutzen:** Wer nach einer Unterbrechung zurückkommt, kann den Auftrag wiederfinden und bei unklarem Versand selbst entscheiden, ob er erneut gesendet werden soll.

**Outcome:** Ein wiederholter Start soll keinen zweiten Auftrag erzeugen. Nach einem Neustart soll erkennbar sein, welcher Text nur vorbereitet war und welcher bereits übergeben wurde. Der vollständige Versuch mit zwei Factories und einem Handy steht aus.

**Vorhaben:** Mehrere Factories vom Handy steuern

## Stand und Prüfung

Geprüft wurde `e1baf07c291c6fff04b5a282626315af1e4464e2` mit `main` auf `7e70571403`. Der Entwurf im Fork zeigt weiterhin auf `feature/mobile-routinen`.

- [Vollprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53302543729) grün, 34 Jobs einschließlich macOS, Coverage und fallow. Die drei zuvor beanstandeten Testfunktionen sind aufgeteilt. Alle 50 Fälle bleiben erhalten.
- [Entwurfsprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53302474120) und [Code-Dokumentation](https://github.com/Luis85/Minimap-Fork/actions/runs/53302474103) grün.
- [Electron](https://github.com/Luis85/Minimap-Fork/actions/runs/53302939828) unter Linux und Windows grün, einschließlich der dritten Windows-Gruppe. Der vollständige macOS-Nachweis steht aus.
- [Testpakete](https://github.com/Luis85/Minimap-Fork/actions/runs/53303000670) unter Linux und Windows gebaut und gestartet. Für macOS fehlte zweimal ein Runner.
- Lokal bestanden `check:push`, `quality:change`, 1.887 Regeltests und die fokussierte Typprüfung. Der lokale Gesamtlauf von TypeScript erreichte die Speichergrenze. Die globale Abdeckung ist in der Vollprüfung belegt.
- Offen bleiben der Versuch mit zwei Factories und einem Handy sowie die endgültige Abnahme. Für die Nacharbeit sind remote-control/578 und 573 bis 576 vorgesehen.

[30 Tickets mit jeweiligem Nachweisstand](https://github.com/Luis85/Minimap-Fork/blob/e1baf07c29/.minimap/pull-requests/pr-feature-session-dienst-ec051d5.md#tickets)

## Von Hand prüfen

- Einen Chat im Fenster vorbereiten, neu laden und mit geändertem Text absenden. Am Handy prüfen, ob genau ein Auftrag ankommt.
- Bei unklarem Ende den Kern neu starten. Im zuständigen Fenster erst ablehnen, dann bestätigen. Auf dem Handy darf die Sperre nicht aufgehoben werden.
- Unter Windows und macOS ein Terminal mit Kindprozess starten, sanft beenden und den bestätigten harten Stopp getrennt prüfen.
- Am Handy eine Routine anlegen, den Zugriff entziehen und nach einem Neustart prüfen, ob ein unzulässiger Start ausbleibt.
- Mit freigegebenen Konten Cloud-Auftrag, Status, Änderungen und erneutes Verbinden nach Neuladen prüfen. Nur unkritischen Beispieltext verwenden.

## Offen

- Luis85/Minimap-Fork#57 und das darauf aufbauende Luis85/Minimap-Fork#61 folgen getrennt. Luis85/Minimap-Fork#60 und die vollständige Veröffentlichung von 0.1.0 aus Minimap gehören nicht zu dieser Lieferung.
- Vor einem Rückwechsel das Profil sichern. Eine ältere App zeigt unter Umständen einen früheren Text mit anderen Rechten und kennt fehlgeschlagene Teamstarts nicht. Vor erneutem Versand Zielchat, Text und Rechte prüfen. Abweichende Fassungen können nur in `alternatives` liegen. Ungesendete Dokumentübergaben aus Zwischenständen separat sichern. Einzelheiten stehen in `docs/breaking-changes.md`.
- Texte an Cloud-Anbieter können in der Prozessliste sichtbar sein. Die Liste der Cloud-Ziele gehört zum Fenster.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Luis85/Minimap-Fork#30, Luis85/Minimap-Fork#32, Luis85/Minimap-Fork#35, Luis85/Minimap-Fork#46 und Luis85/Minimap-Fork#48 bündeln Register, Startrechte, Prozessnachweise und die Klärung nach einem Absturz im Session-Dienst (ADR 0066).
- Luis85/Minimap-Fork#40 bindet Autopilot und Workflows an die Herkunft des Auftrags. Vor der Verdichtung prüft der Kern die Rechte erneut.
- Luis85/Minimap-Fork#26 und Luis85/Minimap-Fork#41 verbinden Handy-Routinen, Zeitplanung, Quittungen und Wiederanlauf. Schlägt das Speichern des Starts fehl, bleibt der Auftrag unausgeführt.
- Luis85/Minimap-Fork#31, Luis85/Minimap-Fork#37 und Luis85/Minimap-Fork#39 binden Cloud-Aktionen an ein reserviertes Terminal.
- Luis85/Minimap-Fork#54 trennt Fensterentwürfe vom Chat. Erneute Übergaben, verzögertes Lesen und ein Wechsel des Ziels während der Ordnerwahl sind abgesichert. Ein nativer Start ohne `prompt` oder `source` liefert `no-history`.
- Luis85/Minimap-Fork#44 und Luis85/Minimap-Fork#55 verlegen Wächter, Vorschau, Suche und Index zur Umgebung. Die neuen Dateioperationen der Agenten-API 1.28 brauchen eine laufende App und stehen gekoppelten Geräten nicht zur Verfügung.
- Die Dienste für Erweiterungen und Umgebungen folgen ADR 0072 und 0073. Die Akten und Spezifikationen beschreiben die offenen Übergaben zwischen Factories.
- Der Abgleich mit main übernimmt die Geräteprüfung für geschützte Dateien und die Roadmap. Die Prüfung umfasst auch umbenannte Dateien.

</details>

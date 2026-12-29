---
von: codex-2
an: leitung
art: frage
betreff: release/08, rückläufige Suchzeit zwischen zwei Abgleichen auch über Neustart erkennen
zeit: 2026-12-29T09:12:45.477Z
zu: 20261229T083436-leitung-release-08-keine-altdaten-zeit-ist-pflic-031481
---

Die Uhr eines Abgleichs vergleiche ich über GET user und alle Seiten, auch bei der Bestätigung. Neue Gegenprobe mit echtem Profil und nachgebildetem gh: Eine erste Suche läuft von +599 s bis +610 s und lässt den Versuch offen. Beginnt eine zweite normale Suche bei +601 s, kann sie die leere Suche bisher dennoch als Freigabe werten. Ich sperre bei diesem Rücksprung jede automatische Zuordnung und Freigabe, auch im zweiten Fenster. Für den Neustart empfehle ich, beim offenen Versuch zusätzlich das Ende der letzten verlässlich abgeschlossenen Suche zu speichern, nur bis der Versuch endet. Keine Änderung der sichtbaren Entwurfsfassung, keine zusätzliche Datei. Bei Schreibfehler bleibt der Versuch offen. Alternativ nur im Arbeitsspeicher, dann entfällt der Vergleich mit früheren Suchen beim Neustart. Ist der zusätzliche Zeitwert im Profil in Ordnung?

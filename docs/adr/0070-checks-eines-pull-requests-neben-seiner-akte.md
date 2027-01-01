# Checks eines Pull Requests liegen neben seiner Akte

30. Dezember 2026 · [Lokale Checks](../../.scratch/checks/spec.md), E11, E12, V9 und V12 · vom Nutzer angenommen am 30. Dezember 2026

## Ausgangslage

Mensch und Agent sollen an einem gewählten Pull Request eigene Checks anlegen können. Sie gelten nur dort. Die Checks des Projekts ([ADR 0068](0068-checks-als-kern-erweiterung.md)) stehen in jedem Pull Request und sind dort fest.

## Entscheidung

**Ort:** `.minimap/pull-requests/<id>/checks/<name>.yaml`, im Branch des Pull Requests neben seiner Akte. Form, Übersetzung in einen Workflow und Freigabe sind dieselben wie beim Projekt.

**Zu Hause ist er in dem Ordner, in dem sein Branch ausgecheckt ist.** Nennt die Akte dort einen anderen Branch, gelten die Dateien nicht. So wirken die Checks gemergter Pull Requests nicht weiter, auch wenn ihre Dateien im Ziel-Branch liegen.

**Projekt zuerst:** Ein eigener Check darf keinen Namen des Projekts tragen. Seine Gruppen dürfen Checks des Projekts nennen, nicht umgekehrt.

**Änderbar nur, solange der Pull Request offen ist.** Einen Pflicht-Check löschen oder lockern darf nur der Mensch.

**Vom Handy aus ist jede Änderung ein eigener Commit,** nur mit dieser Datei, und er wird gepusht. Hat der Branch noch andere Commits, die niemand pushte, bleibt der Push aus: Minimap veröffentlicht nicht nebenbei fremde Arbeit. Verlangt das Projekt Hooks oder Signaturen, schreibt Minimap nichts.

## Folgen

- Eigene Checks stehen im Diff des Pull Requests und kommen mit ihm in den Ziel-Branch.
- Der Schutz der Pflicht gilt nur über Minimap. Wer die Datei im Branch ändert, umgeht ihn; das steht im Diff.
- Jeder Commit vom Handy startet die CI neu und lässt frühere Ergebnisse veralten.
- Ohne Ordner mit dem Branch lassen sich eigene Checks nur ansehen.

## Verworfen

- **Nur auf dem Rechner speichern:** Andere und die CI sähen die Checks nicht, und mit dem Rechner gingen sie verloren.
- **In der Akte selbst:** Zwei Arten von Inhalt in einer Datei, und jede Änderung an einem Check stieße an den Abgleich der Akte.
- **Unter `.minimap/checks/` mit Verweis auf den Pull Request:** Nach dem Merge blieben sie als Checks des Projekts stehen.

---
stage: verify
---

# 30: Studio lesen: Prototypen, Rückmeldungen, Aufträge und Prüftab

**What to build:** Prototypen, Rückmeldungen, Aufträge mit Zustelljournal, der Stand der Prüftab-Freigabe und das Dev-Browser-Ziel einer Session sind über Fenster, CLI und MCP lesbar.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 127, 97, 107

**Anforderungen:** A2, A4, A5

Einträge (6): `studio.show`, `studio.resolveSource`, `studioNotes.show`, `studioHandoffs.show`, `studioCheck.show`, `studioDev.target`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-studio.md), Gruppe ST-1. `studio.resolveSource` nennt den Arbeitsordner der zugeordneten Session, `studioDev.target` auch, ob der Agent der Session das Werkzeug „studio“ hat. Die `ecs.*`-Operationen und die Tickets studio-ecs/33 und 35 stehen bei 33.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · read-calls.test.ts, design-studio-dev.test.ts und serve-core.studio.test.ts bestanden · 4a9caa5452
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Rechte und Antwortformen in c-studio.md und im Ticket abgeglichen · 1a5b93f95f
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · serve-core.studio.test.ts mit zwei Arbeitsordnern bestanden · 4a9caa5452
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · read-access.platform.test.ts bestanden · 4a9caa5452
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · read-streams.test.ts und serve-core.studio.test.ts bestanden · 4a9caa5452
- [x] `studioCheck.show` gilt je Fenster und ab `view`: Die Operation braucht ein Fenster und antwortet ohne Fenster mit `no-window`.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual
  - Beleg: test · serve-core.studio.test.ts und read-access.platform.test.ts bestanden · 4a9caa5452

## Comments

### 2027-01-02 · Dienstprüfung und Zuordnung für ST-1

- `studio.show` beobachtet Prototypen und Clickdummies. Nur das Fenster übernimmt neue Clickdummies automatisch.
- `studioNotes.show` liefert die Rückmeldungen des Projektordners.
- `studioHandoffs.show` verbindet Aufträge, Ergebnisdateien und Zustelljournal. Eine externe Abfrage darf weder das Journal noch den Review ändern.
- `studio.resolveSource` liefert eine URL oder die Datei mit dem Arbeitsordner der zugeordneten Session.
- `studioDev.target` nennt das Ziel und über `via` den Weg per Werkzeug oder Datei.
- Diese fünf Wege brauchen `see`. `studioCheck.show` liest ab `view` die Freigabe genau eines Fensters. Ohne passendes Fenster gilt `no-window`. Ein vorhandenes Fenster ohne Freigabe liefert `null`.

Die Stufen bleiben erhalten. MCP bietet Ströme gemäß [Agenten-API](../../../docs/howto/neue-operation-der-agenten-api.md) nicht als Werkzeug an. Wie abgestimmt erhalten die vier Ströme je eine einmalige Abfrage über denselben Lesedienst. Damit ergeben sich zehn Operationen für sechs Einträge. Die [Tabelle](../../architecture/research/einordnung/c-studio.md) nennt beide Formen. Designsysteme bleiben in design-studio/40.

[Entwurfsprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53282941223) für 4a9caa5452 bestanden.

[Schnellprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53277969035) mit `✗ 3 duplicate pairs` durch eindeutig benannte Exporte korrigiert. [Unit-Tests 1/2](https://github.com/Luis85/Minimap-Fork/actions/runs/53279761178) mit `data-folder.platform.test.ts — AssertionError: expected [ Array(337) ] to deeply equal [ Array(327) ]` durch die zehn Studio-Einträge samt Reihenfolge korrigiert.

Lokal auf früheren Ständen traten fünf Zeitfehler bei Unit-Tests, TS2739 im Studio-Testprofil und drei E2E-Fehler auf. Der Rastertest brauchte 1844 ms bei 500 ms Grenze und scheiterte auch auf #57. Ansichten speichern und Datei neben einem Terminal liefen in Zeitgrenzen. Die alten lokalen Läufe wurden abgebrochen, das Testprofil ergänzt und die vollständige Linux-Prüfung in der CI wiederholt.

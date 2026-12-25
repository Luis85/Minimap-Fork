# Minimap bearbeitet Projekt-Skills auf Klick

25. Dezember 2026 · Entschieden im Grilling des Bereichs [Skills bearbeiten und verwalten](../../.scratch/skills/spec.md) (D2 bis D11). Noch nicht gebaut. Ergänzt [ADR 0035](0035-eigene-skill-ordner-fuer-workflows.md) und [ADR 0028](0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Anlass

Agenten legen während der Arbeit Skills an, und der Nutzer verfeinert sie später gezielt. ADR 0035 lässt Minimap nur Skill-Ordner schreiben, die es selbst aus einem Workflow erzeugt hat; alle anderen bleiben Byte für Byte, wie sie sind. Ein Editor für Skills braucht eine weitere, ebenso eng begrenzte Erlaubnis.

## Entscheidung

- **Nur im Projekt.** Minimap schreibt unter `.claude/skills/<name>/` und `.agents/skills/<name>/` der Umgebung, auch in Skills ohne seinen Marker. Persönliche Skills im Benutzerordner zeigt es nur an.
- **Nur auf Klick.** Geschrieben wird, wenn der Nutzer speichert oder einen Schritt bestätigt, nie beim Öffnen, beim Start oder weil ein Agent etwas geändert hat.
- **Vorschau bei heiklen Schritten.** Eine Textänderung speichert Minimap ohne Vorschau und nennt die geschriebenen Dateien. Den Unterschied mit Bestätigung zeigt es bei geänderten Freigaben, einer neuen Fassung für einen weiteren Agenten, dem Auflösen einer Abweichung, beim Umbenennen und beim Löschen.
- **Nie über fremde Änderungen.** Hat sich eine Datei seit dem Lesen geändert, schreibt Minimap sie nicht, sondern bietet das Zusammenführen des Markdown-Editors an.
- **Unbekanntes bleibt.** Angaben im Kopf der `SKILL.md`, die Minimap nicht kennt, bleiben beim Speichern unverändert.
- **Abgleich ohne führenden Ordner.** Liegt ein Skill in beiden Ordnern, sind Name, Beschreibung, Anleitung und Begleitdateien gemeinsam. Angaben für einen Agenten bleiben in dessen Fassung. Waren die gemeinsamen Teile gleich, schreibt Minimap beide; sonst zeigt es „abweichend“, und der Nutzer entscheidet.
- **Workflow-Skills sind nur lesbar.** Für Ordner mit dem Marker `minimap-workflow` gilt weiter ADR 0035. Der Nutzer kann einen Skill vom Workflow lösen: Minimap entfernt dann auf Klick den Marker, und der Skill ist ein normaler Projekt-Skill.
- **Löschen mit Warnung.** Hat ein Skill Änderungen, die nicht in Git stehen, sagt Minimap vor dem Löschen, dass sie verloren gehen.

## Was ohne Rückfrage läuft

Claude Code wendet `allowed-tools` und `hooks` eines Projekt-Skills auch in Ordnern an, denen der Nutzer nicht vertraut hat, und führt eingebettete Befehle (`` !`cmd` ``) schon beim Laden aus ([Recherche](../../.scratch/workflows/research/workflows-als-skills/agent-skills.md)). Darum gilt:

- **Alles sichtbar.** Der Bereich „Läuft ohne Rückfrage“ zeigt Freigaben, Hooks und eingebettete Befehle. Die Übersicht kennzeichnet jeden Skill, der etwas davon enthält.
- **Freigaben sind ein eigener Schritt.** Ein Verweis auf ein Werkzeug im Text gibt nichts frei. Minimap schlägt die engste Form vor (`Bash(npm test:*)` statt `Bash`); eine breite Freigabe braucht eine zusätzliche Bestätigung.
- **Keine Hilfe für Hooks und eingebettete Befehle.** Vorhandene bleiben erhalten, neue bietet Minimap nicht an.
- **Erzeugte Workflow-Skills bleiben ohne Rechte,** wie in ADR 0035 festgelegt.

## Verworfen

- **Alles nur mit Vorschau:** Beim Verfeinern speichert man oft; eine ständige Vorschau würde ungelesen bestätigt.
- **Ein führender Ordner oder „die neuere Fassung gewinnt“:** Agenten schreiben in beide Ordner, dabei gingen Änderungen verloren.
- **Persönliche Skills bearbeiten:** Sie gelten für alle Projekte und liegen meist nicht in Git.
- **Breite Freigaben sperren:** Der Nutzer müsste dafür die Datei von Hand ändern und verlöre die Anzeige der Folgen.
- **Eigene Verweise, die nur Minimap auflöst:** Der Skill liefe nicht mehr in jedem Agenten.

## Folgen

- Mit der Umsetzung bekommen ADR 0028 und ADR 0035 einen Nachtrag, und `PRODUCT.md` nennt die weitere Ausnahme in der Zusage zur Zurückhaltung.
- Ein weiterer Skill-Ordner eines Agenten bekommt wie bisher ein eigenes Ticket.
- Erweiterungen schreiben weiterhin keine Skill-Ordner; das bleibt ein Weg des Kerns.

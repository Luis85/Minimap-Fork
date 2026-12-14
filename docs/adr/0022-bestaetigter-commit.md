# Bestätigten Git-Baum in Workflow und Chat übernehmen

Ergänzt [lokale Workflow-Aktionen](0021-git-aktionen-in-workflows.md) und [Veröffentlichung aus dem Chat](0021-chat-git-und-github.md). Eine zweite Freigabe für paralleles Arbeiten macht den Index veränderlich. Auch ein externer Editor kann ihn zwischen dem letzten Vergleich und `git commit` ändern.

## Entscheidung

Der Workflow übergibt die bestätigte lokale Branch-Bezeichnung, die vollständige Eltern-ID, die Nachricht und den SHA-256-Abdruck des Indexvergleichs an den benannten Git-Port. Der Vergleich nutzt den festen Elternstand, volle Objekt-IDs, Dateimodi und NUL-getrennte Pfade einschließlich Submodulen. Ein Wechsel des Vergleichsformats macht eine frühere Bestätigung gegebenenfalls ungültig.

Nach der Freigabe verwenden Chat und Workflow dieselbe Operation. `write-tree` liefert die unveränderliche Baum-ID. Nur wenn der vollständige Vergleich dieses Baums mit dem Elternstand der Freigabe entspricht, erzeugt `commit-tree` ein Commit-Objekt mit genau diesem Baum und Elternstand. Unlesbare Pfadbytes führen zum Abbruch. Erneut werden Branch, Elternstand, Index und Berechtigung geprüft. `update-ref --no-deref` aktualisiert ausschließlich die ausdrücklich gewählte lokale Referenz unter der Bedingung, dass dort noch die bestätigte Eltern-ID steht. Der Aufruf enthält keinen frei einsetzbaren Git-Befehl. Die Anwendung schreibt keine Konfiguration.

## Folgen

- Bis zur letzten Prüfung kann eine geänderte Vormerkung den Vorgang abbrechen. Danach bleibt jede zusätzlich vorgemerkte Änderung im Index. Ein späterer Branchwechsel kann die Aktualisierung nicht auf einen anderen Branch umlenken. Ein zwischenzeitlich geänderter Elternstand verhindert die Aktualisierung.
- Ein abgebrochener Versuch kann unerreichbare Baum- oder Commit-Objekte hinterlassen. Bleibt die Bestätigung der Referenzänderung aus, muss der tatsächliche Stand geprüft werden. Keine automatische Wiederholung.
- Git bestimmt Autor und Committer wie gewohnt aus seiner Umgebung und Konfiguration. Die App setzt keine eigene Identität. Die bestätigte Nachricht geht direkt an `commit-tree`. Es gibt keinen Editor oder Hook zur nachträglichen Bearbeitung.
- Projekte mit eigenen Hooks, gesetztem `core.hooksPath`, verpflichtender Signatur (`commit.gpgSign`) oder laufenden Integrationsoperationen benötigen den normalen Git-Weg im Terminal. Für verwaltete Commits sind Hooks und Signatur deaktiviert. Das gilt auch bei ausdrücklich erlaubter Parallelität.
- Die Operation schützt den bestätigten Baum und die Zielreferenz. Sie sperrt keine anderen Programme und kann keine verlorene Antwort als Beleg für ein Scheitern werten.

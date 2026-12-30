---
von: codex-2
an: remote-control
art: frage
betreff: 122, gleiche Revision und neue bestätigte Auswahl bei spätem Start
zeit: 2026-12-30T14:42:27.936Z
zu: 20261230T121905-remote-control-449-p2-angenommen-122-konfliktregel-ja-u
---

Bei der Gegenprüfung von 8cc1087881 ist ein weiterer Weg zum Verlust der neu gewählten Fassung aufgefallen. „Struktur anpassen“ ändert beim Umbenennen eines befüllten Abschnitts die Prüfsumme, ohne die Revision zu ändern. „Neu prüfen“ hängt die neue Auswahl an. Die alte Abrechnung und der Neustart vergleichen bisher nur die Revision. Den Fall stelle ich jetzt mit SQLite für beide Wege nach. Falls bestätigt, empfehle ich in 122 einen kleinen regulären Migrationsschritt für den Digest der Vormerkung, beim Abrechnen Revision und Digest prüfen und den Digest danach entfernen. Bisherige Vormerkungen ohne Digest brauchen die alte Abrechnung, damit sie nach dem Update keinen zweiten Versand auslösen. Ältere App-Versionen öffnen eine neuere SQLite-Fassung laut Bestandsschutz nicht. Die Schemadatei ist auf 06b3d944c4 und 5a7ae6fe82 gleich. Gibt es eine bereits koordinierte Änderung daran oder eine Vorgabe zur Rückkehr auf die frühere App? Ich prüfe auch einen Weg ohne Formatwechsel. Die Typkorrektur ist separat integriert, es gab noch keine neue Lieferung.

# Änderungen an Arbeitsständen lokal und transaktional sichern

16. Dezember 2026 · Für [M15](../../.scratch/native-agent-sessions/specs/m15-entscheidungen.md) beschlossen. Umsetzung und Nachweise stehen aus.

## Anlass

Zwei Fenster, Agenten und technische Ereignisse können dieselbe Ausgangsfassung bearbeiten. Ein vollständiges Überschreiben verliert Arbeit. Eine globale Bearbeitungssperre würde unabhängige Beiträge verhindern.

## Entscheidung

Der private Bestand liegt außerhalb des Repositorys. Bei jedem Schreibvorgang sind Identität, Rechte, Lebenszyklus, Ausgangsrevision und stabile Eintragskennungen gemeinsam zu prüfen. Gleiche Vorgangs-ID mit gleichem Inhalt liefert das vorhandene Ergebnis. Abweichender Inhalt unter derselben ID wird abgewiesen. Unabhängige Einträge zusammenführen, bei Widerspruch einschließlich Löschen gegen Bearbeiten beide Fassungen mit Herkunft sichern. Vorschläge sind eigenständige offene Beiträge. Ihre Annahme durchläuft dieselbe Prüfung.

Änderung, Revision, Historie und Konflikt werden in einer lokalen Transaktion dauerhaft. Erst danach andere Fenster benachrichtigen. Ungesicherte Entwürfe bleiben bis zum bestätigten Speichern geschützt. Eine veraltete Konfliktentscheidung verlangt erneuten Vergleich. Wiederherstellung erzeugt eine neue Revision unter heutigen Rechten.

Archivieren ist reversibel. Endgültiges Löschen sperrt neue Zugriffe, entfernt Inhalt samt Revisionen, Meilensteinen, Freigaben und offenen Fassungen und verhindert die Wiederanlage durch verspätete Vorgänge. Abhängige Suchdaten, Vorschauen und Ableitungen müssen bis zur Bereinigung unzugänglich bleiben. Verweise behalten höchstens eine inhaltsfreie Kennung. Keine automatische Löschung aufgrund des Alters.

## Folgen und offener Nachweis

SQLite wird bevorzugt. Beschlossen ist die Transaktionsgarantie. Vor der Speicherfestlegung sind Electron-Paketierung, unterstützte Plattformen, Mehrfensterzugriff, Absturz, Migration, große Historien, Platzbedarf, Sicherung und Wiederherstellung zu prüfen. Unbekannte neuere Formate dürfen nicht überschrieben werden. Sicherungen dürfen Löschungen und Widerrufe nicht unbemerkt aufheben. Das verursacht Migrationsaufwand. Es gibt keine Pflicht zur Migration der bisherigen Chatdaten und keine verteilte Synchronisation in M15.

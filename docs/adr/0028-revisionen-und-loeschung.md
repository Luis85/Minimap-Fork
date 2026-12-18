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

## Umsetzung des endgültigen Löschens (Ticket 72)

Archivieren und Wiederherstellen bleiben im Lebenszyklus. Endgültiges Löschen ist ein eigener Weg: Minimap liest zuerst den Umfang (Versionen, Meilensteine, offene Vorschläge, Verknüpfungen, dazu Konflikte, Entwürfe, Freigaben, Sessions und abhängige Ableitungen, falls vorhanden). Das Lesen schreibt nichts. Gelöscht wird nur der bestätigte Umfang; hat er sich inzwischen geändert, zeigt Minimap ihn neu. Der Zustand des Stands spielt keine Rolle, auch ein archivierter lässt sich löschen.

Eine Transaktion entfernt jede Zeile mit Bezug auf den Stand (`DELETION_PLAN` in `src/main/adapters/sqlite/work-context-deletion.ts`). Ein Test vergleicht die Liste mit dem Schema; eine neue Tabelle mit Spalte `contextId` oder Fremdschlüssel auf `contexts` lässt ihn scheitern, bis sie in der Liste steht. Ableitungen anderer Stände, die aus dem gelöschten schöpften, entfallen. Nur ein ausdrücklich freigegebener redigierter Text bleibt, weil der Nutzer ihn als eigenständige Fassung geprüft hat; seine Herkunft behält die Kennung der Quelle ohne Prüfsumme.

Zurück bleibt ein Löschstand ohne Namen: Kennung, Projekt, Generation und Zeitpunkt, die Vorgangs-IDs des Stands und je Session die Art des früheren Bezugs mit Fassung und Ergebnis der letzten Verwendung. Daraus zeigen Sessions „Quelle gelöscht“. Eine verspätete Wiederholung des Anlegens legt den Stand nicht neu an; jede andere verspätete Änderung, Archivwiederherstellung oder Versionswiederherstellung findet ihn nicht mehr. Den Namen nennt nur die kurze Erfolgsmeldung des bestätigenden Fensters, die nichts speichert. Andere Fenster erhalten nur die Kennung.

Minimap löscht mit `secure_delete` und leert danach das WAL. Die freigegebenen Seiten bleiben in der Datei und werden wiederverwendet; die Datei schrumpft dadurch nicht. Platz belegt eine Datei `work-contexts.sqlite` mit WAL im Nutzerdatenordner. Ein Stand wächst mit jeder Revision um die geänderten Einträge, Historie und Meilensteine entfallen erst mit dem endgültigen Löschen. Eine Löschung aufgrund des Alters gibt es nicht.

Grenzen: Chats, Tickets, Git-Verlauf und Dateien im Projekt, auch exportierte Markdown-Dateien, bleiben bestehen. Die Austauschzeilen (`exchanges`, Ticket 67) gehören zum Stand und gehen mit. Vorher nennt der Umfangsdialog jede exportierte Datei `.minimap/contexts/<id>.md`, die in einer Arbeitskopie aus `exchanges` noch als Datei liegt. Der Pfad stammt aus der Zuordnung, sonst aus der bekannten Arbeitskopie, und gelesen wird nur über den Dateiport. Die Liste gehört nicht zum bestätigten Umfang. Ihre Entfernung bestätigt der Nutzer gesondert im Explorer. Bereits an einen Anbieter gesendete Inhalte liegen außerhalb von Minimap. Eine Sicherung des Nutzerdatenordners (etwa Time Machine, Dateiversionsverlauf oder ein Cloud-Ordner) enthält ältere Fassungen der Datei. Spielt jemand eine solche Kopie zurück, kehren gelöschte Stände und widerrufene Freigaben zurück. Minimap erkennt das bisher nicht; eine eigene Rücksicherung gibt es nicht. Eine vollständige physische Vernichtung aller Kopien sichert Minimap nicht zu.

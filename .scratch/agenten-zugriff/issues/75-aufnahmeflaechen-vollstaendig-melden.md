---
stage: verify
---

# 75: Flächen bei Aufnahmen vollständig melden

**What to build:** Bei einer Aufnahme für einen Agenten meldet das Fenster mögliche Dateiinhalte von sich aus. Nur eine geschlossene Liste nachweislich unbedenklicher oder vollständig erfasster Flächen ist ausgenommen. Der Hauptprozess prüft die Angaben und verwirft bei Unsicherheit das Bild.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Blockiert Kriterium 13 von [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Auftrag der Leitung vom 27.12., 04:11 UTC nach der Prüfung von [74](74-angedockte-begleiter-bei-aufnahmen-erfassen.md). A5 (persönliche Whiteboards) bleibt bei whiteboards/12.

## Abnahmekriterien

- [x] A1 und A2. Die Dateiauswahl mit @, die Vorschau beim Überfahren eines Links und die Liste „Verweise“ sind erfasst, auch wenn sie nur zwischen den beiden Fragen der Aufnahme erscheinen.
- [x] A3. Die Antwort nennt die Umgebung. Ein Wechsel während der Aufnahme oder eine abweichende Umgebung verhindert die Ausgabe des Bildes.
- [x] A4. Auch bei einer Datei im Hauptbereich sind alle Seitenbereiche berücksichtigt.
- [x] A6. Namen und Miniaturen von Anhängen im Chat sind erfasst. Die Grenze bei frei erzeugter Ausgabe im eigenen Terminal ist dokumentiert.
- [x] A7 und A8. Jeder Feldinhalt ist ausdrücklich behandelt. Unbekannte Flächen, Seitenbereiche, Menüs, Popover, Vorschaukarten und Hinweise melden von selbst `other`. Ein Regeltest erzwingt die vollständige Behandlung und die geschlossene Liste der Ausnahmen.
- [x] Tests mit synthetischen Daten belegen für jede betroffene Fläche den Schutz, den unbeteiligten Fall und die unveränderte Aufnahme durch den Besitzer. Die Sichtprüfung verwendet ausschließlich Testdaten.

## Prüfung

- A1, A2, A6. Die DOM-Tests `NativeReferences`, `MarkdownView.links` und `ShownSurfaces` prüfen Dateivorschläge, Linkziele, Verweise, Anhänge mit und ohne Originalpfad sowie Hinweise mit synthetischen Daten. Das Fenster meldet jede eingeblendete Fläche als `other` und bekannte Pfade zusätzlich. Passt ein externer Anhang nicht mehr in die Antwort, ist die Aufnahme gesperrt.
- A3. `shown.platform` und `shown-files` prüfen beide Antworten, auch einen Wechsel mit sofortiger Rückkehr, den eigenen Zugriff des Besitzers und den unbeteiligten Ordner. Der Hauptprozess gibt bei abweichender oder fehlender Umgebung kein Bild heraus.
- A4, A7, A8. `stores/shown-files` prüft Seitenleisten neben einer offenen Datei, Menü, Hinweis und Popover während der ersten Frage. Der Regeltest `aufnahmen` prüft Feldarten, Listen der Ausnahmen, Meldungen und Gegenbeispiele.
- Grenzen wie bei 74. Aus frei erzeugter Ausgabe im eigenen Terminal kann die Anwendung keine Quelldatei ermitteln. Bereits versandte und eingefügte Bilder ohne Originalpfad kennt sie nur als weitere Fläche. Persönliche Whiteboards bleiben bei whiteboards/12. Linux mit Testdaten. Keine manuelle Sichtprüfung auf Windows oder macOS.
- Gegenprüfung nach der Zusammenführung mit 61 und 62 auf `e83b06a30b` unter Linux. 163 gezielte Tests grün. Die Regel erkennt neue Oberflächen unter anderem an Komponentenname, Rolle und `Teleport`. Eine frei benannte neue Komponente ohne diese Merkmale kann der statischen Erkennung entgehen. Bei der Prüfung neuer Oberflächen zusätzlich die Meldung während des Einblendens kontrollieren.

- Nachprüfung 11:46 UTC · `36fc014d8c`, `4cc0d66f85` · Bei einem Sessionfeld gilt nur ein bekanntes Terminal als dateifrei. Ein nativer Chat meldet weitere mögliche Inhalte. Review ist aus der Liste der vollständig erfassten Ansichten entfernt. Die Ticketdetails melden sich für die gesamte Dauer ihrer Anzeige. Vor jeder Antwort ermittelt das Fenster neu, welche Popover noch offen sind. Ein zuvor geöffnetes bleibt für die laufende Aufnahme vorgemerkt.
- `64f4b49c1d` · Die Komponenten für Prüfung, Freigabe und Aktivität melden die bekannten Pfade und ihren Arbeitsordner. Die fünf Fälle in `NativeShownPaths.test.ts` prüfen auch Pfade außerhalb der Umgebung und den fehlenden Arbeitsordner.
- `24a7850d54` · Die Regel prüft jede Fläche einzeln. Neun neue Gegenproben waren vor der Änderung rot, danach bestanden 41 Tests. Die Regel prüft unter anderem feste Seitenflächen, dynamische Rollen, wirkungslose Meldungen und die tatsächliche Abfrage der registrierten Flächen bei der Antwort.
- `ddce966aae` · Die Freigabe prüft auch einen wörtlichen Pfeil im Dateinamen. Enthält sie mehrere Zeilen, lassen sich weitere Pfade und Patch nicht sicher trennen. Die Aufnahme bleibt dann gesperrt. Die Gegenprobe in `NativeShownPaths.test.ts` war zuerst rot, danach bestanden alle fünf Fälle.
- `aa10f7e872` und Folgeprüfung · Auch gebundene Stile, unerreichbare Anmeldungen und ein stets geschlossen gemeldetes Overlay gehören zu den 55 bestandenen Regelproben.
- Nachprüfung 13:00 UTC · `eee1a2fc19` · Die frühere Sperre für jede mehrzeilige Dateifreigabe war zu weit. Codex prüft in `fileProposal` alle Pfade und Umbenennungen gegen den Arbeitsordner. Die offene Freigabe und ihr Verlauf behalten daher den bekannten Ordner. Bei einem anderen Anbieter oder fehlendem Arbeitsordner bleibt die Zuordnung unklar. Zwei Gegenproben zuerst rot, anschließend 72 Tests für Freigaben, Aktivitäten und Aufnahmen grün.
- `8de0c40b9c` · Die synchrone Beobachtung läuft nur während einer Aufnahme. 28 Tests grün, darunter 1.000 Zeilen ohne erneutes Lesen, sich überschneidende Aufnahmen und Ablauf der Wartezeit.
- Die Flächenregel erkennt feste Positionen an beliebigen Elementen, auch über CSS-Klassen und gemeinsame Stylesheets. Sechs Gegenproben zuerst rot, danach 62 Regeltests und 33 Komponententests grün. Ziehfläche, Statusanzeige und Whiteboard melden ihren sichtbaren Zustand. A5 bleibt bei whiteboards/12.
- Auch gebundene Kennungen und Klassennamen aus einer Textkonstanten werden erfasst. Zwei weitere Gegenproben zuerst rot, danach 64 Regeltests grün. App.test.ts:99 überschritt unter Last fünf Sekunden, beim Wiederholen der Datei mit unveränderter Frist 25/25 grün.

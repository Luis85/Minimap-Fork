# Update mit zwei GitHub-Vorabversionen prüfen

## Freigabe und Grenzen

Die Vorbereitung ist lokal. **Vor jedem Eingriff in ein Repository die Freigabe des Nutzers für Ziel, Teststände in `main`, Veröffentlichungen und Aufräumen einholen.** Der Vorschlag verwendet den öffentlichen Fork `Luis85/Minimap-Fork`. Kann sein `main` die Teststände nicht aufnehmen, hier stoppen und ein eigenes öffentliches Test-Repository abstimmen. Für ein anderes Ziel den [Testpatch](../../.scratch/updates/testfeed.patch) samt Schutz und Tests neu prüfen.

Zwei öffentliche Vorabversionen erscheinen im Atom-Feed und können Benachrichtigungen auslösen. Keine regulären Nutzer an diesen Feed anbinden. Vorher klären, ob sich Veröffentlichungen und Tags wieder entfernen lassen. Eine unveränderliche Veröffentlichung kann das verhindern. Für den Versuch leere Windows- und Linux-Testsysteme mit eigenen Profilen und leerem Update-Cache verwenden. Die Testpakete teilen sich die App-Kennung mit den regulären Paketen.

## Zwei Entwürfe bauen

1. Im Test-Repository Releases, Entwürfe, Tags und `releases.atom` prüfen. Zwei freie, aufsteigende Versionen A und B derselben Beta-Reihe wählen, etwa `0.1.0-beta.21` und `0.1.0-beta.22`. Beide müssen höher als alle konkurrierenden Releases im Feed sein. Die Beispielnummern sind nicht reserviert. Den Ausgangsstand und die vorhandenen Tags festhalten.
2. In einer sauberen Arbeitskopie des Test-Repositorys den Patch einmal anwenden. Er setzt nur für diesen Bau das Ziel des GitHub-Feeds und die Erwartungen der Paketprüfungen. Der Entwurfsbefehl akzeptiert damit ausschließlich `Luis85/Minimap-Fork` und Versionen der Form `X.Y.Z-beta.N`. Das Produkt erhält keinen Schalter. Lokale Builds bleiben ohne Feed.

   ```sh
   git apply --check .scratch/updates/testfeed.patch
   git apply .scratch/updates/testfeed.patch
   git diff --stat
   npx --no-install vitest run --maxWorkers=1 tests/unit/scripts/check-update-feed.test.ts tests/unit/scripts/update-files.test.ts
   ```

3. Nur die fünf Dateien aus dem Patch und die Versionsangaben in `package.json` und `package-lock.json` ändern. Im Lockfile auch die Version des Wurzelpakets setzen. Für A und danach B je einen eigenen geprüften Commit im Test-`main` verwenden. Der Workflow verlangt, dass HEAD dem ausgewählten Commit entspricht und dieser in `origin/main` liegt. Den Workflow für A starten, solange der ausgewählte Branch noch auf A steht. Erst nach dem erfolgreichen Entwurf für A den Stand B übernehmen. Die Teststände müssen im Test-Repository bleiben.
4. Je Version nach [Release-Entwurf](release-entwurf.md) den Workflow `pakete.yml` mit der Art **Release-Entwurf** starten. Der separate Beta-Workflow erzeugt Pakete ohne Feed. In beiden Entwürfen die Testkennzeichnung, Ziel-SHA, freien Tag `v<Version>`, Vorabmarkierung und alle sechs Dateien prüfen. Die Herkunft und die Prüfsummen beider Pakete prüfen. Im entpackten Paket muss `resources/app-update.yml` den Anbieter `github`, Eigentümer `Luis85` und Repository `Minimap-Fork` nennen. Für B eine eindeutig erkennbare Liste mit Hervorhebung und Link in die Release-Notizen aufnehmen.
5. Erst nach Freigabe A als Vorabversion veröffentlichen. A auf beiden Testsystemen installieren und unter „Über Minimap“ prüfen. Eine Arbeitsumgebung und eine Einstellung speichern. Diesen Zustand für Wiederholungen sichern. Dann B als Vorabversion veröffentlichen. Für jede Veröffentlichung Release-ID, Tag, vollständigen Commit, Lauf und Zeitpunkt notieren. Unter `https://github.com/Luis85/Minimap-Fork/releases.atom` und über die Download-Links anonym prüfen, dass B mit `latest.yml`, `latest-linux.yml`, Installer, Windows-Blockmap und AppImage erreichbar ist.

## Von A nach B

Jeden unabhängigen Versuch wieder bei A mit leerem Download-Cache beginnen. Den Stand, die beobachtete Meldung und das Ergebnis je System festhalten.

- Bei ausgeschalteten Vorabversionen darf B nicht angeboten werden. Fehlt im Test-Repository ein stabiles Release, kann die Abfrage von `releases/latest` mit 404 enden. Dies gesondert festhalten. Ein Fehler allein belegt die Filterung nicht.
- Vorabversionen einschalten und erneut prüfen. Die Notizen von B müssen als lesbarer Text mit Liste, Hervorhebung und Link erscheinen. „Update bereit“ darf erst nach vollständigem Download erscheinen. Der GitHub-Anbieter kann nach einer fehlenden kanalbezogenen Datei auf `latest.yml` beziehungsweise `latest-linux.yml` zurückfallen.
- Unter Windows als normaler Benutzer ohne UAC und unter Linux mit beschreibbarem AppImage einmal normal beenden und wieder öffnen. In einem zweiten Versuch „Neu starten und aktualisieren“ wählen. Vorher eine echte Hintergrund-Session starten. Die Rückfrage und nach dem Neustart Version B, Projekt, Einstellung und fortsetzbare Session prüfen.
- Unter Windows eine Claude-Session mit aktivem MCP-Server `minimap` und die Paket-CLI einzeln prüfen. Beim normalen Beenden bleibt A installiert und das jeweilige Programm läuft weiter. Bei ausdrücklichem Neustart die Warnung samt Programmnamen prüfen und abbrechen. Nach Ende des Programms in A erneut prüfen und mit offenem Terminal installieren.
- Unter Linux mit einem für den Testbenutzer schreibgeschützten Installationsordner nur den Hinweis erwarten. Die festen Release-Links der App zeigen weiter auf das Hauptprojekt. Darüber kein Paket für den Versuch beziehen. Der Test belegt diese Links und den macOS-Hinweis nicht.

## Aufräumen

Testsysteme und Profile entsorgen. Nur nach Freigabe im Test-Repository B und dann A anhand der notierten IDs entfernen. Vor jedem Löschen Repository, Tag und Commit erneut vergleichen. Nur die beiden zugehörigen Test-Tags entfernen, sofern sie noch auf denselben Commit zeigen. Bei jeder Abweichung stoppen. Die Teständerungen und Versionsangaben in einem geprüften Folgecommit zurücknehmen. Kein Umschreiben der Historie. Feed, Releases, Tags und den ursprünglichen Anbieter in der Baukonfiguration kontrollieren. Ergebnisse und offene Punkte im [Ticket 07](../../.scratch/updates/issues/07-pruefung-mit-echtem-release.md) festhalten.

# Release-Entwurf für Windows und Linux

1. Die Version mit einem Pull Request in `package.json` und dem Lockfile erhöhen. Vorabversionen müssen mit `alpha` oder `beta` beginnen, etwa `0.2.0-beta.1`. Das erste volle Release `0.1.0` trägt „Early Access“ im Titel. Nach dem Merge den vollständigen SHA des Commits in `main` kopieren.
2. Unter Actions den Workflow `pakete.yml` auf dem dazugehörigen Stand starten. Als Art „Release-Entwurf“ wählen, den vollständigen Commit und die Version ohne `v` eintragen. Der ausgewählte Branch muss auf diesem Commit stehen. So laufen auch die beiden aufgerufenen Workflows und der Paketbau genau dort. Die Prüfung bricht bei einem abweichenden Stand, einer falschen Version oder einem vorhandenen Tag ab.
3. Der Lauf wartet auf Checks und Electron E2E einschließlich der Update-Proben unter Windows und Linux. Die beiden Teile von Checks schließen die vollständigen Windows-Unit-Tests ein. Die macOS-Jobs mit dem Browser-Rauchtest bleiben im separaten Lauf für alle Systeme. Erst danach baut er beide Pakete mit GitHub-Feed. Für das erste Release gibt es kein macOS-Paket. Nach beiden erfolgreichen Bauten prüft der letzte Job alle fünf Dateien, schreibt die Prüfsummen, bescheinigt die Herkunft, legt den Tag an und erstellt einen Entwurf. Eine Version mit Bindestrich wird als Vorabversion markiert.
4. Den englischen Entwurf von Hand ergänzen und prüfen. Zu beiden Paketen gehören `latest.yml`, `latest-linux.yml`, die Windows-Blockmap und `SHA256SUMS.txt`. Das AppImage enthält seine Blockmap. Die Dateien nachträglich weder umbenennen noch austauschen. Scheitert der Lauf nach dem Anlegen des Tags, zuerst Tag, Ziel-Commit und eventuell vorhandenen Entwurf prüfen. Ein erneuter Lauf ersetzt keinen Tag.
5. Vor der ersten Veröffentlichung die Entscheidung über den Schlüssel für signierte Update-Manifeste erneut einholen. Der Windows-Installer ist unsigniert. Ohne Schlüssel prüft die App die Integrität anhand des Feeds, aber nicht die Identität des Herausgebers. Erst nach Freigabe den Entwurf auf GitHub von Hand veröffentlichen.

Für Test-Builds und die bisherigen Beta-Entwürfe gilt weiterhin [Beta-Release](beta-release.md). Deren Pakete prüfen keine Updates.

## Verwaister Tag nach einem abgebrochenen Lauf

Scheitert `gh release create`, kann der Tag schon bestehen. Im richtigen Repository mit dem Konto für die Veröffentlichung prüfen. Im Beispiel die Werte durch das Repository des Laufs, dessen Tag und den vollständigen Commit aus dem Lauf ersetzen.

```sh
repo=OWNER/REPOSITORY
tag=v0.2.0-beta.1
commit=VOLLSTAENDIGER_COMMIT
gh api "repos/$repo/git/ref/tags/$tag" --jq '.object'
gh api "repos/$repo/releases" --paginate --jq ".[] | select(.tag_name == \"$tag\") | {id, draft, html_url}"
```

Bei einem Fehler der Abfrage, unklaren Rechten, einem abweichenden Ziel oder einem vorhandenen Entwurf oder Release aufhören. Mit Schreibzugriff zeigt die zweite Abfrage auch Entwürfe. Einen veröffentlichten Tag niemals löschen. Für einen erwiesenermaßen verwaisten Tag erst die Freigabe zur Löschung einholen und parallele Läufe ausschließen. Dann nur den Tag des fehlgeschlagenen Laufs entfernen.

```sh
test "$(gh api "repos/$repo/git/ref/tags/$tag" --jq '.object.sha')" = "$commit" &&
  gh api --method DELETE "repos/$repo/git/refs/tags/$tag"
```

Danach den Workflow mit demselben Commit und derselben Version neu starten.

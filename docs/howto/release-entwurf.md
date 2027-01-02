# Release-Entwurf für Windows und Linux

1. Die Version mit einem Pull Request in `package.json` und `package-lock.json` erhöhen. Im Lockfile müssen die Version oben und die des Wurzelpakets übereinstimmen. Für Vorabversionen sind die Kanäle `alpha` und `beta` zulässig, etwa `0.2.0-beta.1`. Das erste volle Release `0.1.0` trägt „Early Access“ im Titel. Nach dem Merge den vollständigen SHA des Commits in `main` kopieren.
2. Unter Actions den Workflow `pakete.yml` auf dem dazugehörigen Stand starten. Als Art „Release-Entwurf“ wählen, den vollständigen Commit und die Version ohne `v` eintragen. Der ausgewählte Branch muss auf diesem Commit stehen. So laufen auch die beiden aufgerufenen Workflows und der Paketbau genau dort.
3. Der Lauf wartet auf Checks und Electron E2E einschließlich der Update-Proben unter Windows und Linux. Die beiden Teile von Checks schließen die vollständigen Windows-Unit-Tests ein. Die macOS-Jobs mit dem Browser-Rauchtest bleiben im separaten Lauf für alle Systeme. Erst danach baut der Workflow beide Pakete mit GitHub-Feed. Für das erste Release gibt es kein macOS-Paket.
4. Nach beiden erfolgreichen Bauten prüft der letzte Job alle fünf Dateien, schreibt die Prüfsummen und bescheinigt die Herkunft. Er erstellt einen Entwurf mit `--target` auf dem geprüften Commit. Ein vorhandener Tag, Entwurf oder ein Release derselben Version stoppt den Job vor dem Schreiben auf GitHub. Bei einem abgebrochenen Lauf zuerst unter Releases nach einem unvollständigen Entwurf suchen. Ein neuer Lauf überschreibt ihn nicht.
5. Den englischen Entwurf von Hand ergänzen. Zu beiden Paketen gehören `latest.yml`, `latest-linux.yml`, die Windows-Blockmap und `SHA256SUMS.txt`. Das AppImage enthält seine Blockmap. Die Dateien nachträglich weder umbenennen noch austauschen.
6. Vor der ersten Veröffentlichung die Entscheidung über den Schlüssel für signierte Update-Manifeste erneut einholen. Der Windows-Installer ist unsigniert. Ohne Schlüssel prüft die App die Integrität anhand des Feeds, aber nicht die Identität des Herausgebers.

## Tag und Ziel vor dem Veröffentlichen prüfen

Direkt vor dem Klick auf „Veröffentlichen“ den Entwurf auf GitHub mit dem erfolgreichen Lauf vergleichen. Das Tag-Feld muss `v<Version>` enthalten, das Ziel den vollständigen geprüften Commit. Für eine Vorabversion muss „Pre-release“ ausgewählt sein. **Der Tag muss noch frei sein.** GitHub legt ihn beim Veröffentlichen an.

Mit der GitHub CLI lassen sich die Angaben auch bei gekürzter Anzeige prüfen. Dafür das Konto mit Schreibzugriff verwenden und Repository und Tag im Beispiel ersetzen.

```sh
repo=OWNER/REPOSITORY
tag=v0.2.0-beta.1
gh api "repos/$repo/releases" --paginate --jq ".[] | select(.tag_name == \"$tag\") | {tag_name, target_commitish, draft, prerelease, html_url}"
gh api "repos/$repo/git/matching-refs/tags/$tag" --jq ".[] | select(.ref == \"refs/tags/$tag\")"
```

Die erste Abfrage muss genau den vorgesehenen Entwurf mit `draft: true` und dem vollständigen Commit unter `target_commitish` zeigen. Die zweite muss erfolgreich und ohne Ausgabe enden. Bei einem Fehler, einem bestehenden Tag oder einer Abweichung die Veröffentlichung stoppen. Erst nach Freigabe den geprüften Entwurf von Hand veröffentlichen.

## Nach dem Veröffentlichen

Sofort den Commit hinter dem veröffentlichten Tag mit dem vollständigen SHA des geprüften Laufs vergleichen. Die folgende Abfrage löst auch einen annotierten Tag zum Commit auf.

```sh
gh api "repos/$repo/commits/$tag" --jq .sha
```

**Bei abweichendem Commit das Release sofort zurücknehmen.** Prüfe zuerst, dass `repo` und `tag` genau das betroffene Release bezeichnen. Entferne mit folgendem Befehl das Release samt Downloads. Prüfe die Rückfrage und bestätige sie. Der Git-Tag bleibt erhalten.

```sh
gh release delete "$tag" --repo "$repo"
```

Prüfe anschließend auf der Release-Seite, dass das Release verschwunden ist. **Bereits heruntergeladene Updates bleiben davon unberührt** und können noch installiert werden. Informiere betroffene Nutzer und verlinke die [Anleitung zur Wiederherstellung](update-wiederherstellen.md). Den Tag nicht nachträglich verschieben. Die Abweichung dokumentieren und vor einem neuen Versuch die Ursache klären. Die zurückgenommene Version ist verbraucht. Für den nächsten Versuch eine neue Version verwenden.

Für Test-Builds und die bisherigen Beta-Entwürfe gilt weiterhin [Beta-Release](beta-release.md). Deren Pakete prüfen keine Updates.

# 31: Stufenwechsel stellt in der Akte ältere Werte von GitHub wieder her

**What to build:** Hat das Skript `pr-record.mjs` einen Datensatz mit GitHub abgeglichen und Minimap selbst noch nicht, schreibt ein Stufenwechsel in Minimap die älteren Werte zurück: `head_sha`, `draft`, `labels` und die Zuweisungen in der Akte stehen wieder auf dem Stand des letzten Abgleichs der App.

**Type:** bug

**Status:** needs-triage

## Was passiert

Hat das Skript `pr-record.mjs` einen Datensatz mit GitHub abgeglichen und Minimap selbst noch nicht, schreibt ein Stufenwechsel in Minimap die älteren Werte zurück: `head_sha`, `draft`, `labels` und die Zuweisungen in der Akte stehen wieder auf dem Stand des letzten Abgleichs der App.

Dasselbe geschieht beim Bearbeiten von Titel und Text, beim Ändern der Blocker, beim Zuordnen eines Arbeitsstands und beim Übernehmen der Beschreibung von der Plattform. Bei Azure DevOps fallen `head_sha` und `draft` ebenso zurück; die Zuweisungen bleiben dort, weil Minimap sie aus der Akte nimmt. Das Speichern meldet Erfolg. Die übrigen Werte im Block `github`, auch `synced_at`, bleiben auf dem neuen Stand; die Akte sieht damit frisch abgeglichen aus und enthält doch alte Werte. Richtig wird sie erst wieder, wenn das Skript erneut abgleicht oder Minimap nach einem eigenen Abgleich erneut speichert.

Ursache: `combine` in `src/main/pull-requests/state.ts` legt für die Anzeige den gemerkten Stand der Plattform über den Datensatz, gleich welcher neuer ist. `saveRecord` in `src/main/pull-requests/index.ts` speichert diesen gemischten Stand, und `githubFields` in `src/main/pull-requests/records.ts` schreibt daraus den Block `github`.

## Was passieren sollte

Ein Schritt ändert in der Akte nur, was er setzt. Wer die Stufe wechselt, ändert die Stufe, nicht den Spiegel von GitHub.

## Schritte zum Nachstellen

1. Einen mit GitHub verknüpften Pull Request mit eigener Akte in Minimap abgleichen.
2. Auf GitHub ein Label hinzufügen und den Entwurf auf bereit stellen, dann ohne Abgleich in Minimap die Akte mit dem Skript auffrischen: `gh pr view <pr> --json "$(node .claude/skills/claim-pr/pr-record.mjs --fields)" | node .claude/skills/claim-pr/pr-record.mjs --sync`. In der Akte stehen das neue Label und `draft: false`.
3. In Minimap die Stufe des Pull Requests ändern, bevor Minimap erneut abgleicht.
4. Die Akte öffnen: Das Label fehlt, und `draft` steht wieder auf `true`.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über `createPullRequests` mit echter Datei: Abgleich in der App, neuerer Block `github` in der Datei, dann Stufenwechsel · manual
- [ ] Jeder Schritt, der nichts auf der Plattform ändert (Stufe, Titel und Text, Tickets, Blocker, Arbeitsstand, Übernehmen der Beschreibung von der Plattform), lässt den Block der Plattform in der Akte (`github`, `azure_devops`) mit allen Werten stehen, auch `state`, und legt außer `updated_at` kein Feld neu fest, das er nicht setzt.
  - Prüfung: review · Test je Schritt und Plattform: In Datei und gemerktem Stand unterscheidet sich jeder Wert, den beide führen; Kopf davor und danach als Ganzes verglichen, nicht nur eine Liste von Feldern · manual
- [ ] Das gilt, ob der gemerkte Stand älter oder neuer ist als die Akte und ob der Pull Request dort offen oder geschlossen steht. Lehnt Minimap den Schritt ab, etwa eine neue Basis bei einem verknüpften Pull Request, bleibt die Datei bytegleich.
  - Prüfung: standard · Dieselben Tests mit vertauschtem Alter und mit abweichendem Zustand · manual
- [ ] Ein Schritt, der auf der Plattform schreibt oder die Kopplung ändert (Veröffentlichen, Koppeln, Lösen, Merge auf Azure DevOps), trägt sein Ergebnis weiter in die Akte ein. Werte, die er nicht vom Dienst bekommen hat, ersetzt er nicht durch gemerkte.
  - Prüfung: review · Test je Schritt mit abweichendem gemerktem Stand; die vorhandenen Tests in `tests/unit/main/pull-requests/` bleiben grün · manual
- [ ] Liste und Einzelansicht zeigen nach einem Abgleich in Minimap weiter den Stand der Plattform, auch wenn die Akte älter ist.
  - Prüfung: standard · Vorhandene Tests zu Abgleich und Anzeige in `tests/unit/main/pull-requests/` unverändert grün, dazu ein Test mit älterer Akte · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` auf PR #369), dort Befund M2-34 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Im Umbau (PR #369) ist die Behebung unter dieser Kennung vorgesehen und stand am 25.12.2026 dort noch auf „offen“; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt über `createPullRequests` mit echter Datei und einem gestellten Abgleich: Nach Stufenwechsel, Bearbeiten, Ändern der Blocker und Zuordnen eines Arbeitsstands standen `head_sha`, `draft`, `labels` und `assignees` jedes Mal auf dem alten Stand, `synced_at` und `review_decision` auf dem neuen. Titel und Zustand sind nicht nachgestellt. Bei der Prüfung des Tickets kamen dazu: Übernehmen der Beschreibung von GitHub (dieselben vier Werte alt) und Azure DevOps (`head_sha` und `draft` alt, die neue Zuweisung blieb). `combine` nimmt die Zuweisungen nur bei GitHub aus dem gemerkten Stand. Eine neue Basis lehnt Minimap bei einem verknüpften Pull Request ab (`retarget` in `src/main/pull-requests/dependencies.ts`), die Datei bleibt bytegleich.

25.12.2026 · Genauer als der Befund: Ein Abgleich in Minimap allein schreibt bei GitHub nichts in die Akte (`recordMerges` trägt nur Merges auf Azure DevOps ein). Er heilt die Anzeige; die Akte erst das nächste Speichern oder das Skript.

25.12.2026 · Offen für die Triage: Heute bringt ein Stufenwechsel auch neuere Werte aus dem Profil in eine ältere Akte. Die Kriterien oben schließen das aus, weil es den Spiegel nur zum Teil auffrischt und `synced_at` stehen lässt; den Abgleich der Akte macht `sync-prs`. Ebenfalls offen: Soll die Ansicht den neueren Stand der Akte zeigen, wenn Minimap länger nicht abgeglichen hat? Heute zeigt sie den gemerkten.

26.12.2026 · Bekannte Grenze: Wird ein geschlossener, nicht gemergter Pull Request entkoppelt, bleibt seine Akte lokal offen.

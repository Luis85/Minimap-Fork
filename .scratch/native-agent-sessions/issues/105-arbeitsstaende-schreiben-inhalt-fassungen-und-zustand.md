# 105: Arbeitsstände schreiben: Inhalt, Fassungen und Zustand

**What to build:** Ein Aufrufer mit `control` legt Arbeitsstände an, ändert ihren Inhalt, setzt ihren Zustand, benennt Meilensteine und stellt frühere Fassungen wieder her.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 107

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 120, 146, 97, 107

**Anforderungen:** A2, A4, A11

Einträge (7): `workContexts.create`, `workContexts.update`, `workContexts.saveDraft`, `workContexts.discardDraft`, `workContexts.setState`, `workContexts.mark`, `workContexts.restore`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/b-arbeitsstaende.md), Gruppe WS1. Die Erhebung ordnet die Einträge nach Name, Kommentar und Route ein, nicht nach dem Dienst `src/main/work-contexts/`; das Kriterium „am Dienst bestätigt“ trägt hier die ganze Einordnung. `workContexts.saveDraft` und `workContexts.discardDraft` stehen nach der Erhebung hier (Hinweis H1); A2 nennt Entwürfe als fensterprivat, E122 dazu aber nur die Entwürfe von Vorschau und Inbox-Chat. Archiviert wird mit `workContexts.setState`.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Ein `minimap-agent` wird von jeder Operation der Gruppe mit einem geschlossenen Grund abgewiesen (106, E120); `external` handelt als Nutzer mit seiner Stufe.
  - Prüfung: critical · Test je Operation mit `minimap-agent` und mit `external` · manual
- [ ] `workContexts.update` schreibt gegen die gelesene Revision: Ein Widerspruch bleibt als Konflikt erhalten und überschreibt nichts. `workContexts.restore` legt eine neue Revision an, seither Geändertes wird zum Konflikt. `workContexts.create` legt mit derselben Vorgangs-ID nur einmal an.
  - Prüfung: critical · Test mit zwei Schreibern auf derselben Revision; Test mit wiederholter Vorgangs-ID · manual
- [ ] Gespeicherte Arbeitsstände alter Form bleiben lesbar und schreibbar (A28).
  - Prüfung: critical · Test mit Daten alter Form unter `fixtures/` · manual

## Comments

- 2026-12-27, vorab behoben (Fund von Codex 2, von der Leitung als erster Punkt von Paket 10 zugeordnet): **Verlust beim Bestätigen.** Bestätigte ein Fenster seinen Entwurf, entfiel die gesicherte Zeile auch dann, wenn ein zweites Fenster sie inzwischen neu gesichert hatte; die Wiederholung nach verlorener Antwort löschte sie ebenso.
  - `work-contexts.update` nennt jetzt mit `draftSaved` den Sicherungsstand, den die Änderung bestätigt. Der Bestand löscht nur diese Fassung, ohne `draftSaved` keine. Der Stand zählt nicht zum Inhalt des Vorgangs: Eine Wiederholung bleibt dieselbe, auch wenn das Fenster dazwischen noch einmal sicherte. Kein neuer Schritt am Schema.
  - Das Fenster wartet vor dem Bestätigen auf sein laufendes Sichern, höchstens drei Sekunden. Steht in seiner Zeile schon Späteres als das, was es abgleicht, nennt es keinen Stand; der Rest sichert dann über sie.
  - **Unabhängig geprüft,** mit einer Zufallsprobe über zwei Fenster. Behoben ist eine Lücke daran (nach dem Übernehmen eines gesicherten Entwurfs galt eine spätere Zeile als bestätigt) und drei ältere Verluste im selben Ablauf: Zweimal bestätigen und dazwischen tippen nahm den eben bestätigten neuen Eintrag wieder heraus. Nach unklarem Ausgang und dem Übernehmen eines anderen Entwurfs geschah dasselbe. Verworfenes mit unklarem Ausgang schrieb der nächste Abgleich doch.
  - Tests: `tests/unit/main/adapters/sqlite/work-context-drafts.test.ts` (zwei Fenster, Wiederholung, ohne Stand), `work-context-revisions.test.ts`, `tests/unit/renderer/src/stores/work-context-drafts.node.test.ts`.
  - **Grenzen:** Bestätigt ein Fenster ohne Antwort auf sein Sichern, oder nimmt der Nutzer nach einem unklaren Ausgang seine spätere Änderung zurück, kann ein erledigter Entwurf in der Liste der gesicherten stehen bleiben; ebenso, wenn nur die Antwort auf das Bestätigen verloren ging, wie schon bisher. Verloren geht dabei nichts. Bestätigt eine ältere App mit demselben Profil, löscht sie weiter auch neuere Fassungen: Sie kennt den Sicherungsstand nicht. Verwirft ein Fenster seine alte Fassung, löscht es noch die neuere eines anderen in derselben Zeile (erledigt mit [118](118-verwerfen-nur-mit-bekanntem-stand.md)); auch das und Verwerfen und Wiederanlage in derselben Millisekunde löst oberflaechen-architektur/85 (Codex 2). Ein übernommener Entwurf, der einen inzwischen bestätigten neuen Eintrag mit anderem Text anlegt, wird immer abgewiesen: Ticket [117](117-uebernommener-entwurf-mit-schon-angelegtem-eintrag.md).
  - **Nach der Prüfung der Leitung behoben**, zwei Funde, je mit Test, der ohne die Behebung scheitert: (1) Übernahm ein Fenster seine eigene, ältere Zeile, während der Ausgang einer Bestätigung offen war, nahm der Abgleich einen schon bestätigten Eintrag wieder heraus. Damit gilt erst jetzt, dass die drei älteren Verluste oben zu sind. (2) Bestätigen und sofort schließen legte den bestätigten Entwurf unter neuer ID noch einmal an; das Sichern wartet jetzt höchstens eine Sekunde (`CONFIRM_WAIT_MS`) auf die Antwort.
  - **Eine weitere unabhängige Prüfung** fand in dieser Behebung noch zwei Wege zum selben Verlust, beide jetzt mit Test zu: eine ältere Zeile, die inzwischen weiter bearbeitet wurde, und der Rest nach einer Bestätigung, während der alte Entwurf noch einmal bestätigt wird (`lineage` und `isFrom` in `src/renderer/src/stores/work-context-drafts.ts` prüfen jetzt die Abstammung statt der Reihenfolge). Außerdem fragt das Schließen nicht mehr nach, wenn eine langsame Bestätigung doch gelang. Zufallsprobe mit langen Antwortzeiten, Fehlern und zwei Fenstern: kein Verlust in 10 500 Abläufen, außer 9 durch Verwerfen (oberflaechen-architektur/85).
  - **Grenze:** Dauert die Bestätigung eines noch nicht gesicherten Entwurfs länger als eine Sekunde und schließt der Nutzer in dieser Zeit das Fenster, bleibt der bestätigte Entwurf zusätzlich als Zeile stehen.
  - **Probe zum Nachprüfen:** `tests/unit/renderer/src/stores/work-context-drafts.random.testutil.ts` (`randomDrafts(seed)`), derselbe Startwert ergibt denselben Ablauf. Der Test daneben (`work-context-drafts.random.node.test.ts`) läuft 60 Abläufe und die bekannten Fälle; mehr mit `ENTWUERFE_VON` und `ENTWUERFE_BIS`. Die neun Abläufe, in denen Verwerfen Text verliert, nennt `LOST_BY_DISCARD`; ihr Ergebnis steht unter `discarded`. Behebt oberflaechen-architektur/85 das, ist `discarded` dort leer (erledigt mit [118](118-verwerfen-nur-mit-bekanntem-stand.md): Liste und Feld gibt es nicht mehr). Mit vorhersagbaren Kennungen neu gesucht: 31878 fiel weg, 52487 kam dazu.
  - **Nach der Prüfung von `f602dee8ce` behoben**, je mit Test: Ein bestätigter Entwurf verschwindet jetzt auch aus der schon gelesenen Liste der gesicherten; bisher bot sie ihn nach einem Fensterwechsel weiter an, und „Übernehmen“ öffnete ihn wieder. Beim Schließen sicherte ein Fenster danach nur noch Ungesichertes (das war falsch, siehe unten); vorher stand ein Entwurf, den inzwischen ein anderes Fenster bestätigt hatte, unter neuer ID wieder da. Die Zufallsprobe nimmt drei weitere Startwerte des alten Fehlers auf und wird rot, wenn Verwerfen an einem nicht gelisteten Startwert etwas verliert.
  - **Nach der Prüfung von `cddfabe573` behoben**, je mit Test (`work-context-drafts.leave.node.test.ts`, zwei Fenster bis zum echten Bestand): Nur Ungesichertes zu sichern verlor Text, wenn ein anderes Fenster die gemeinsame Zeile verworfen hatte. Jetzt sieht das Fenster vor dem Schließen nach, ob das Gesicherte noch in einer Zeile oder im bestätigten Inhalt steht, und sichert es sonst neu, auch wenn das Nachsehen scheitert. Was während des Sicherns an einem anderen Stand getippt wird, ist auch gesichert. Eine Liste von vor einer Bestätigung zeigt das Bestätigte nicht wieder.
  - **Probe:** Schließen ist jetzt ein Schritt (`randomDrafts(seed, true)`). 4500 Abläufe mit Schließen und 10 500 ohne: kein Verlust, außer durch Verwerfen (2, davon einmal während das andere Fenster schloss, und 4). Weil das Fenster Listen jetzt öfter liest, gelten andere Startwerte als bisher; Text, den ein anderes Fenster beim Verwerfen noch zeigte, zählt nicht mehr dazu.
  - **Grenzen:**
    - Endet die Seite ohne Rückfrage, etwa durch einen Absturz des Fensters, schickt sie alles noch einmal an den Bestand. Hat ein anderes Fenster die Zeile inzwischen gelöscht, weist er das als veraltet ab, und der Text ist weg, weil die Seite die Antwort nicht mehr bekommt. Das gehört zu oberflaechen-architektur/85. Erledigt mit [118](118-verwerfen-nur-mit-bekanntem-stand.md).
    - Verwirft ein anderes Fenster die Zeile in den Sekunden zwischen Nachsehen und Ende, ist der Text ebenso weg (85). Dasselbe kleine Zeitfenster gibt es beim Übernehmen eines anderen Entwurfs (`adopt`); Startwerte der Leitung mit Schließen: 800646, 805711 und 809231. Erledigt mit [118](118-verwerfen-nur-mit-bekanntem-stand.md).
    - Bestätigtes kann nach dem Schließen wieder in der Liste stehen, wenn ein anderes Fenster den bestätigten Eintrag danach weiter änderte: Dann steht der Text des ersten Fensters so nirgends mehr, und es sichert ihn im Zweifel.

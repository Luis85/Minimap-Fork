# Meilenstein M1, Umbau: Belege

**Freigegeben: `4576046ce26124dd54c3928e0c73a1d461f89d09`**, 25. Dezember 2026. Kein offener P0 oder P1, den der Umbau verursacht. Der Baum ist gleich `2e7face128c5dcd9e50352e36da565332e99bafa` (= `d8695a76f` + `82b638b07` + `e2ce81ffa`); der letzte Commit verbindet nur den Stand von #369 im Hauptprojekt (`8627f3f87`). `main` ist mit `b26e44f0d` enthalten.

**Tickets (17):** geteilte-domaene/10, 12 bis 17; mcp-server/18; agenten-zugriff/22, 37, 58; kosten/23; agents-actors-and-personas/71; sessions/94; erweiterungen/63; studio-ecs/33, 35.

| Beleg | Ergebnis auf dem Schnitt |
| --- | --- |
| CI-Lauf 51837270091 | `Entwurf grün`: 39.434 Unit-Tests in zwei Teilen, E2E 264 von 264, Build, PTY, Lauf `kern` (59 grün). Auch die 13 Fälle, die auf der Prüfmaschine rot sind, sind dort grün |
| Volle Prüfung (`npm run check`) | auf `c6cb93d23` bis auf die 13 Fälle und QUALITAET-4 bestanden; danach änderten sich nur Dokumente, drei Zeilen in `plugin-removal.json` und die Behebung. Auf dem Schnitt neu: `quality:static`, `quality:health` mit der Coverage jenes Laufs (0 Funktionen über einer Schwelle), alle 1296 Regeltests, E2E-Typen |
| Probe „Entfernen“ | `inbox` und `interactions` selbst gefahren, grün. Geduldet sind bei `inbox` dieselben 32 Dateien wie auf `main`, bei `interactions` keine |
| U-A1 (Anteil M1) | Lauf `kern` in der CI grün; Gegenprobe: `electron` in `src/main/agents` macht ESLint rot |
| U-A8, U-A24 (Anteil M1) | Gegenprobe: `PtyHandle.write` außerhalb von `src/main/terminal` macht ESLint rot; Tests aus sessions/94 grün |
| U-A11 (Anteil M1) | mcp-server/18 und agenten-zugriff/58: Tests grün, `::1` in der CI belegt. Einen Regeltest für die Zählung der schreibenden Operationen gibt es noch nicht (Anforderung insgesamt erst M4) |
| U-A13 (Anteil M1) | Vorlage des Kits gleich dem Bündel, 615.800 Bytes; 118 Tests; mit Node allein in fremden Ordnern gefahren, auch mit einer Akte der Fassung 4 |
| `npm run wertstrom:spur` | 28 von 28 Anforderungen mit Ticket; drei Lücken: erweiterungen/96, 97 und sessions/96 nennen keine Anforderung (alle später) |

**Schon in `main`, offen, je mit Ticket (E279):** P0: native-pull-requests/27, 28, 29 (KIT-27, AKTE-1, AKTE-2: PR-Akten verlieren Felder oder werden zurückgestuft). P1: azure-devops/20, reliability/17, design-studio/41, agent-inbox/66 (vier Stellen halten Minimap beim Lesen fremder Dateien an), agent-driven-interactions/82 (Quiz verliert Antworten).

**Offen mit Entscheidung:** sessions/94, Kriterium 2, die Aufnahmen von Codex und Gemini (E255). Bis dahin lehnt Minimap dort mit geschlossenem Grund ab und tippt nichts.

**Nicht geprüft:** macOS, Windows, das gebaute Paket, eine echte Azure-DevOps-Organisation. Die Proben „Entfernen“ der übrigen Kern-Erweiterungen liefen auf diesem Stand nicht. Coverage und volles ESLint fährt die CI erst an einem bereiten Pull Request; belegt sind sie nur durch den vollen lokalen Lauf auf `c6cb93d23`.

**Geänderte Erwartungen gegenüber `main` (Abweichung 11):** Gezählt mit `git diff b26e44f0d -- tests`. Der Baubericht nennt KIT-16, REL-49 und #336. Dort fehlen, alle gelesen, richtig und nicht schwächer (**BERICHT-1, P2, owner art-director**, nachzutragen):

- `endpoint.test.ts`: `[::1]` mit eigenem Port ist erlaubt (mcp-server/18).
- `minimap-cli.test.ts`: `minimap ecs` fragt immer die App, ohne sie `app-not-running` (studio-ecs/35, steht in `breaking-changes.md`); Agenten-API 1.6, auch in `interaction-operations.test.ts`.
- `remote-control/terminal.test.ts`: Grund `command` statt `unsuited`, wenn ein Auftrag als Befehl gälte (sessions/94).
- `grenzen.test.ts`, `luecken-der-regeln.test.ts`: `electron` auch im Zusammenbau nur noch für die Ausnahmeliste, strenger (agenten-zugriff/37).
- `write-plan.test.ts`: Fälle nach `board-folders.test.ts` umgezogen (geteilte-domaene/15). `pr-record.test.ts`, `pr-record-fassung-4.test.ts`: `parseRecord` heißt `parseRecordFile`.

**Weitere P2 für nach dem Übertrag:** Die PR-Akte sagt noch „Gebaut ist noch keins“ (Hinweis der Release-Sitzung).

## Verlauf: Schnitt M1 auf `d8695a76f9fe8188ac6ff147e421ca45c2f9df2f`, 25. Dezember 2026, 18:45 UTC

**Hält wegen QUALITAET-4 (P1, owner improvement).** CI-Lauf 51828361282 grün (Entwurf: Schnellprüfung, Build, betroffene Unit-Tests, E2E: die ganze erste Stufe, 264 von 264 Fällen, auch `vorschlag-einschalten` und `dev-browser-fassung:85`).

- **QUALITAET-4 (P1):** *Regel: Jeder Befund zu Komplexität oder CRAP blockiert (`npm run check`; „Coverage und fallow“ in der CI).* `npm run quality:health` mit der Coverage des vollen Laufs endet mit 1, auch auf genau diesem Commit: `scripts/project-kit/run.ts:98` `runKit` (zyklomatisch 12, CRAP 43,1) und `scripts/dev/wertstrom-command.ts:13` `wertstrom` (11, CRAP 37,1). Beide Dateien sind neu, nicht aus `main`. Der Entwurf überspringt diesen Job, ein bereiter Pull Request würde daran rot. Beide Funktionen sind voll getestet (67 von 67 und 16 von 16 Anweisungen). `vitest.config.ts` misst unter `scripts/` aber nur `.mjs`, darum schätzt fallow. Vorschlag: beide teilen, bis je Funktion höchstens 9 zyklomatisch bleiben (10 ergäbe 31,6 bei Grenze 30). Alle `.ts` unter `scripts/` mitzumessen ist kein kleiner Weg: In der Probe meldete es 13 andere Funktionen.
- **Volle Prüfung** (`npm run check`, `MINIMAP_TEST_WORKERS=2`) auf dem Stand, der sich vom Schnitt nur in Ticket 37, `baubericht.md` und drei Zeilen in `plugin-removal.json` unterscheidet: Abhängigkeiten, Format, Typen, Lint, Build und Budget bestanden. Tests: 40.712 grün, 13 rot, genau die von dieser Maschine bekannten. Sieben davon sind ohne das Vorrecht von root auf dem Schnitt selbst grün; die sechs aus `git-launch` und `git-terminal` bleiben hier rot. Statische Prüfungen grün, CRAP rot wie oben.
- **Auf dem Schnitt grün:** `quality:static`, 642 Regeltests, 54 Tests um die zurückgeholten Dateien, E2E-Typen; Proben „Entfernen“ für `inbox` und `interactions` laut Merge.
- **Eigenes Versäumnis:** Die geschätzten CRAP-Werte führt `quality:change` in einer eigenen, nicht blockierenden Gruppe. Bei der Freigabe des Kits habe ich sie nicht als Hindernis erkannt.

**Dokumente zum Schnitt, `pr-369/m1-dokumente` `82b638b0724274ff5b09ae55b9a1e34d6e582e12`: mergebar.** Umfang `d8695a76f..82b638b07`, nur `.md`, drei Merges ohne Konflikt: Plan mit E278 bis E290 (gleich dem geprüften Stand), acht Tickets zu Fehlern aus `main` (E279), Baubericht, Zahlen in `docs/architecture.md` (144 Freigaben, 83 Dateien, nachgezählt), gekürzte Rechnerpfade. Zwei gebaute M1-Tickets bekommen je ein Kriterium, beide erfüllt: geteilte-domaene/12 (Fassung 4 im Parser, `azure-records.test.ts`) und 17 (Fassung 4 im Kit, Test und Probe mit der ausgelieferten Vorlage). 1296 Regeltests und `quality:static` grün.

**QUALITAET-4 behoben, `pr-369/befunde-komplex-m1` `e2ce81ffac785f3d49d0fe8e4e6300c221dbdcee`: mergebar.** Nur `run.ts`, `wertstrom-command.ts` und das neu gebaute Kit. `quality:health` mit der Coverage der vollen Suite: 0 Funktionen über einer Schwelle. `quality:static` und 118 Tests grün, keine `expect(`-Zeile geändert. Vorlage neu gebaut gleich der eingecheckten. Alt gegen neu: Kit in 66 Aufrufen gleich bis auf die eigene Prüfsumme in `version`, `wertstrom:spur` in fünf Aufrufen gleich.

## Commits der Pakete in der Laufdatei angeglichen, 25. Dezember 2026

`review.commit` nennt für `main`, `ecs`, `agent`, `kit`, `leitstand` und `rahmen-1` jetzt den letzten Merge aus `merge.json`. Vorher je Paket nachgesehen: Der gemergte Zweig ist ganz geprüft (dazugekommen sind `3e8265055` bei `main`, `4b52f551c` bei `ecs`, `e2ce81ffa` bei `kit`, je mit eigenem Urteil), kein Merge ändert etwas von Hand außer der neu gebauten Prüfsumme des Kits in `1db700e7e` und den drei geprüften Dokumenten in `4881e884f`, und alle stecken in `4576046ce` oder `4881e884f`.

**Ergänzt um `abfragen`, `tueren`, `kern`, `terminal`, `rahmen-1`:** Auch diese Pakete stecken ganz im Schnitt `4576046ce`, `rahmen-1` in `bee4e796d`. Alle 25 Merges und der eine direkte Commit der ersten vier sind nachgesehen, die meisten tragen ihr Urteil in den Dateien der Pakete. Jetzt nachgelesen sind `b928615ac` (ADR 0024 und `breaking-changes.md`, behebt Befund 5 und 6), `e74ea3394` (`originOf` geteilt, gleiches Verhalten) und `489728563` (eine Zeile im Ticket). Zwei Merges haben eine Auflösung von Hand, `4a0d83b60` (Doku) und `870328d8b` (Workflows); beide behalten beide Seiten.

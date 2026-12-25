# Stand `pr-369/stand-m2`

## `a676482a21dc210f73adba33b570a59ed44e9e7d`, 25. Dezember 2026

**Ohne Befund, kein Schnitt.** Die Gründe aus [stand-m2.md](stand-m2.md) sind weg: `64f70a7b2` (Kit) und `1fbc82dbc` (Agent) sind enthalten, QUALITAET-3 ebenso.

- Sechs Merges seit `3ea4f1665` nachgerechnet: Fünf gleichen dem automatischen Ergebnis. Der Handkonflikt in app-rahmen/132 (5636b6797) nimmt die Fassung mit releases/15 und azure-devops/18; aus der anderen Seite geht nichts verloren.
- Alles Gemergte war vorher frei oder mergebar. Keine Laufdatei im Baum.
- Hier gefahren: 1296 Regeltests, alle Typprüfungen, `quality:static`, `quality:health`, alles grün. Unit-Tests laut Merge-Koordinator (vier rot, auf dieser Maschine bekannt oder nur unter Last), nicht wiederholt. E2E und CI: noch kein Lauf.

## `21c7251f81bd0b91fe9b7d0e58b125ed7b35635b`, 25. Dezember 2026

**Ohne Befund, kein Schnitt.** Vier Merges seit `a676482a2`: der Schnitt M1 bis `4576046ce` und `entscheidungen-291` bis `663bd6a5a`. Der eine Handkonflikt (`baubericht.md`) ist richtig gelöst, die übrigen gleichen dem automatischen Ergebnis. Code kommt nur aus M1 dazu (Projekt-Kit, `wertstrom-command.ts`); ihn prüft das erste Review. 1296 Regeltests hier grün; Typen, `check:push` und `quality:static` laut Merge-Koordinator. E2E und CI stehen aus.

## `e8b05e8e52701381c03068e75332014a76aca70b`, 25. Dezember 2026

**Ohne Befund, kein Schnitt.** Sieben Merges seit `21c7251f8`, alle gleich dem automatischen Ergebnis, alles vorher frei oder mergebar. Ein eigener Commit (`f22987ee0`) trägt einen Test der Inbox in `plugin-removal.json` ein, richtig. Keine Laufdatei im Baum. 1299 Regeltests, Typprüfungen und `quality:static` hier grün; Unit-Tests zu App, Pull Requests, Azure, Skripten und Beenden 4067 grün, 30 rot, alle auf dieser Maschine bekannt. E2E auf diesem Commit und CI stehen aus.

## `44192f946f7aa557868116bc084e4772cca665b6`, 25. Dezember 2026

**Ohne Befund, kein Schnitt.** Acht Merges seit `e8b05e8e5`, alles vorher frei oder mergebar. Sieben gleichen dem automatischen Ergebnis. Im Nachtrag (`55a91b315`) sind beide Handkonflikte richtig: ADR 0059 trägt die Sätze beider Seiten, workflow-board/72 die Fassung von 67. Keine Laufdatei im Baum. Typen, `quality:static`, `check:push` und Regeltests laut Merge-Koordinator grün, hier nicht wiederholt. Der erste CI-Lauf (51853755300 auf `55a91b315`) lief beim Schreiben noch.

## CI-Lauf 51853755300 auf `55a91b315afe2be3404955a0b229f6fc401afa3b`: rot

137 von 138 Fällen in E2E-Teil 2 grün, Teil 1 abgebrochen, Schnellprüfung, Build und Unit-Tests grün. Der rote Fall ist auf `44192f946` hier dreimal von drei nachgestellt.

### M2-58 (P1, owner improvement): „Beenden mit Sandbox-Projekten“ scheitert an einem Fehler im Protokoll

- **Regel:** Der Schnitt braucht eine grüne CI; ein unerwarteter Fehler im Protokoll macht eine Journey rot (testarchitektur/75).
- **Ursache:** Der Ersatz für `git` im Testprofil (`tests/fakes/platform.ts`) beantwortet `git worktree list` in einem Sandbox-Projekt mit einem Fehler. Der Koordinator der Inbox bekommt dort nie einen Stamm (`gitCheckout` in `inbox-root.ts`). Früher blieb das still. Seit AGENT-35 (`befunde-agent-stand`, `186f60f1c`) nennt der Agent nach dem zweiten Versuch `delivery-waiting` und schreibt `agents.halted` als Fehler. Gemessen mit Ausgaben im Testbau.
- **Einordnung:** ein Fehler des Testgerüsts, nicht der App: Ein echtes Sandbox-Projekt ist ein Repository mit einem ersten Commit. Am echten Git ist das hier nicht nachgestellt.
- **Vorschlag:** den Ersatz `worktree list` für Sandbox-Ordner beantworten lassen, passend zu `.git/HEAD` dort. Den Fehler im Test nicht erlauben und die Meldung nicht abschwächen.
- **Übersehen:** Bei der Prüfung von `befunde-agent-stand` lief diese Journey nicht.

## `84ffeda51711dbf2559484813db65912e0d17e7a`, mit `main` bis `b7c74b58d` (#381)

**Merge von `main`: mergebar.** Der Handkonflikt in `entwicklungsbefehle.md` behält `kit:build` und nimmt die Zeilen aus #381. Der Folgecommit ändert ein Literal, weil `check:push` jetzt fünf Regeltests fährt; der Test bleibt gleich streng. Keine Laufdatei im Baum.

- **Läufe hier:** 1303 Regeltests, darunter der neue zu erzeugten Dateien, alle Typprüfungen, `quality:static`, `check:push` und 2518 Tests zu Skripten grün.
- **M2-59 (P2, owner improvement):** #381 nimmt `*.log` aus der `.gitignore`. `scripts/lib/record-file.mjs` (M2-33) nennt seine Sperr- und Hilfsdateien in `.minimap/pull-requests/` gerade deshalb `.log`, weil Git sie übergehe. Das stimmt nicht mehr: Bleibt nach einem harten Abbruch eine liegen, zeigt `git status` sie, und `git add -A` nähme sie mit (nachgestellt). Vorschlag: `.sperre-*` und `.akte-*` dort eng ausschließen und den Kommentar berichtigen.

### M2-58 behoben, `b1a57187a6d03f539476c0a8f871bcd074ba23c8`: mergebar

Der Ersatz für `git` nennt in einer Sandbox ihren Worktree mit Branch und Commit. Nur `tests/fakes/platform.ts`, keine Erwartung und keine Meldung geändert. Hier: die ganzen Ordner „Nichts verlieren“ und „Projekt aufnehmen“ 21 von 21, darunter der rote Fall und alle Sandbox-Journeys; Typprüfungen grün; 1507 Tests grün, 1 rot (ssh-keygen). Konfliktfrei gegen `84ffeda51`.

## `c5b3a993fee248ba75ccb7d3dfd5b2a28a2fa598` und CI-Lauf 51860399655

Merge von M2-58 gleich dem automatischen Ergebnis. Die CI ist rot: E2E-Teil 2 ganz grün, Teil 1 erstmals durchgelaufen, 155 von 156.

- **M2-60 (P1, owner improvement):** `inkrement-planen.e2e.mjs` scheitert wie M2-58 an `agents.halted: delivery-waiting`, hier nachgestellt. Wieder ein nachgebautes Repository (`usePackageRepo`); die genaue Stelle ist nicht nachgemessen. Im Testgerüst beheben, die Meldung nicht abschwächen.
- **M2-61 (P2, owner improvement):** `erweiterungen-vertrauen.e2e.mjs` fällt hier oft um: 4 von 7 Läufen auf dem Stand ohne 43, 2 von 7 mit 43. Nach dem Neustart ist die Seitenleiste mit „Beendet (“ nicht sichtbar. In der CI war der Fall grün. Ursache offen.

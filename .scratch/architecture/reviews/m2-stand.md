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

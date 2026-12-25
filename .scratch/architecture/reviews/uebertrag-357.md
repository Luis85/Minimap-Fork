# Übertrag von #357 ins Hauptprojekt

**Stand:** **Angehalten, nicht übertragen.** `main` steht seit dem 25. Dezember 2026, 22:10 UTC auf `b7c74b58d7ba084c492bd6defbee4215484fe576` (#381) und hat Konflikte mit dem Commit unten. Es kommt ein neuer Commit. Jeder Übertrag braucht ein eigenes grünes Licht des Nutzers mit dem vollen Commit.

Der App-Rahmen entsteht im Fork `Luis85/Minimap-Fork`, weil die Cloud-Sitzungen nicht nach `MichaelKayos/Minimap` pushen dürfen. Eine lokale Sitzung überträgt je Meilenstein einen freigegebenen Commit auf den Branch von Pull Request #357. Der Stand enthält den ersten Meilenstein von #369 (`4576046ce26124dd54c3928e0c73a1d461f89d09`), der dort schon liegt. Nach `main` geht #369 zuerst, #357 danach (Entscheidung 76 des Plans).

| | |
| --- | --- |
| Quelle | `Luis85/Minimap-Fork`, Branch `pr-357/freigegeben` |
| Freigegebener Commit | **überholt, nicht übertragen:** `4881e884f2cba18294066472a1aea9ae758363b2`; der neue folgt |
| Ziel | `MichaelKayos/Minimap`, Branch `feature/app-rahmen-als-huelle` (#357) |
| Enthaltenes `main` | `b26e44f0d50cc3a9063ae69d25b791922f88ae05` (#336); Schritt 3 prüft es vor dem Push |
| Freigaben | [Prüfung am Schnitt](release-rahmen-m1-schnitt.md), [Übersicht](release-uebersicht.md) |
| Beschreibung | [pr-357-beschreibung.md](pr-357-beschreibung.md) |

## Prompt für die lokale Sitzung

Für eine Sitzung ohne Vorbereitung. Wartet schon eine vorbereitete Sitzung, braucht sie ihn nicht: Der Nutzer gibt ihr grünes Licht mit dem vollen Commit, sie holt `pr-369/release` neu, vergleicht den Commit mit dem hier und beginnt bei Schritt 1.

Im Hauptordner des Klons von `MichaelKayos/Minimap` starten und einfügen:

```text
Übertrag einen freigegebenen Stand auf Pull Request #357 von MichaelKayos/Minimap.
Hol dazu den Branch pr-369/release aus https://github.com/Luis85/Minimap-Fork und lies
.scratch/architecture/reviews/uebertrag-357.md ganz. Führ den Abschnitt „Ablauf“ Schritt für
Schritt aus, mit dem Commit, der dort steht. Weicht ein Ergebnis vom erwarteten ab, halte an und
melde es mir; löse keinen Konflikt, ändere keinen Code und pushe nie mit Gewalt. Zeig mir vor dem
Push (Schritt 5) die Ergebnisse der Schritte 2 bis 4 und vor Schritt 7 die Beschreibung und warte
jeweils auf mein Ja. Setz den Pull Request nicht bereit, merge nicht und schließ kein Ticket.
```

## Ablauf

Die Befehle sind unter macOS (zsh) und Windows (PowerShell) gleich, außer wo zwei stehen. Alle laufen im Hauptordner des Klons, bis Schritt 4 etwas anderes sagt. Der Ordner selbst wechselt den Branch nicht; offene Änderungen darin bleiben unberührt. Voraussetzung: Node 24 oder 26, Git ab 2.45, `gh` angemeldet mit Schreibrecht. `.github/workflows/checks.yml` ist geändert (kommt aus #369): Pusht Git über HTTPS mit einem Token, braucht es die Berechtigung `workflow` (`gh auth refresh -s workflow`).

**Zurzeit nicht beginnen:** Der Commit in den Befehlen ist überholt (siehe „Stand“).

**1. Holen**

```sh
git remote add fork https://github.com/Luis85/Minimap-Fork.git
git fetch origin
git fetch fork pr-357/freigegeben pr-369/release
```

Meldet der erste Befehl „remote fork already exists“, zeigt `git remote get-url fork`, ob die Adresse stimmt.

**2. Der Commit ist der freigegebene**

```sh
git rev-parse fork/pr-357/freigegeben
```

Erwartet: genau `4881e884f2cba18294066472a1aea9ae758363b2`. Sonst anhalten.

**3. Nichts geht verloren**

```sh
git rev-list --count 4881e884f2cba18294066472a1aea9ae758363b2..origin/feature/app-rahmen-als-huelle
git rev-list --count 4881e884f2cba18294066472a1aea9ae758363b2..origin/main
```

Erwartet: beide Male `0`.

- Erste Zahl größer: Auf dem Branch von #357 liegt etwas, das der Stand nicht kennt. Anhalten; `git log --oneline 4881e884f2cba18294066472a1aea9ae758363b2..origin/feature/app-rahmen-als-huelle` in die Meldung.
- Zweite Zahl größer: `main` ist weitergelaufen. Anhalten; die Rahmen-Sitzung holt `main` in ihren Stand, danach gibt es einen neuen Commit.

**4. Prüfen**, in einem eigenen Arbeitsbaum neben dem Klon:

```sh
git worktree add --detach ../minimap-uebertrag-357 4881e884f2cba18294066472a1aea9ae758363b2
cd ../minimap-uebertrag-357
git rev-parse HEAD
git ls-files ".scratch/*/factory/*"
npm ci
npm run check:push -- --voll
```

`git ls-files` gibt nichts aus, sonst anhalten: Laufdateien der Sitzungen gehören nicht ins Hauptprojekt.

Gibt es den Arbeitsbaum schon, etwa aus der Vorbereitung, ersetzt diese Zeile die erste; `npm ci` läuft trotzdem noch einmal:

```sh
git -C ../minimap-uebertrag-357 switch --detach 4881e884f2cba18294066472a1aea9ae758363b2
```

`git rev-parse HEAD` nennt genau `4881e884f2cba18294066472a1aea9ae758363b2`. Lehnt `switch` wegen geänderter Dateien ab, anhalten und melden, nichts verwerfen.

Erwartet: Exit 0, kein gescheiterter Schritt. `--voll` nimmt Typen und die statische Prüfung dazu, an denen die CI zuerst scheitert; das braucht mehr als 12 GB Speicher, sonst überspringt der Befehl einen Teil und sagt es. Nichts Schweres daneben laufen lassen: Bei hoher Last scheitern Regeltests an ihrer Zeitgrenze. Bricht `oxlint` mit `SIGKILL` ab, fehlte Speicher (es braucht neben den Typprüfungen rund 7 GB, so bei 16 GB hier geschehen); dann allein wiederholen: `node node_modules/oxlint/bin/oxlint`, erwartet Exit 0. Läuft `feste-texte.test.ts` in die Zeitgrenze: `npx vitest run --project lint tests/lint/feste-texte.test.ts`. Danach die Punkte aus „Hier nicht prüfbar“, die der eigene Rechner kann.

**5. Übertragen**, nach dem Ja des Nutzers und nur, wenn auf dem Branch kein Lauf läuft:

```sh
gh run list --repo MichaelKayos/Minimap --branch feature/app-rahmen-als-huelle --limit 5
git push origin 4881e884f2cba18294066472a1aea9ae758363b2:refs/heads/feature/app-rahmen-als-huelle
```

Lehnt Git den Push ab, ist jemand dazwischengekommen: anhalten, zurück zu Schritt 1. Nie `--force`.

**6. Auf die CI warten**

```sh
gh pr checks 357 --repo MichaelKayos/Minimap --watch
```

Erwartet: `Entwurf grün`. Bei Rot: Name und Ausgabe des Jobs melden, nichts selbst beheben.

**7. Beschreibung setzen**, nach dem Ja des Nutzers. Zuerst die heutige Beschreibung ansehen: Die neue Fassung wurde aus der Beschreibung vom 25. Dezember 2026 (21:35 UTC) geschrieben. Hat sich seither etwas geändert, die Ergänzungen in die neue übernehmen; der Nutzer überarbeitet sie auch selbst.

```sh
gh pr view 357 --repo MichaelKayos/Minimap --json body --jq .body
git worktree add --detach ../minimap-uebertrag-doku fork/pr-369/release
gh pr edit 357 --repo MichaelKayos/Minimap --body-file ../minimap-uebertrag-doku/.scratch/architecture/reviews/pr-357-beschreibung.md
```

**8. Aufräumen**

```sh
cd <Hauptordner des Klons>
git worktree remove ../minimap-uebertrag-357
git worktree remove ../minimap-uebertrag-doku
```

## Was der Stand außer den elf Tickets enthält

- **Den Umbau M1 aus #369:** Solange #369 nicht in `main` ist, zeigt GitHub seine Änderungen auch in #357.
- **Den Entwurf der nächsten Stufe (G5) mit ADR 0060,** nur Dokumente. Er stammt vom Nutzer (`aceba676f`) und lag bisher nur im Fork. Gebaut ist davon noch nichts.
- **Nicht dabei:** Ticket 21 und 26 (Stufe 1) und die Laufdateien der Sitzungen.
- **In der Historie:** Gegenüber #369 kommen keine Laufdateien, Kosten oder Links auf Sitzungen in Dateien dazu.

## Nur im Hauptprojekt möglich

- **Stufe:** #357 steht auf `refinement`, gebaut wird schon. `stage-pr` setzt `in-development` am Label und in der Akte. Die Akte ist ein Commit auf dem Branch: Der Fork muss ihn danach holen, sonst hält Schritt 3 beim nächsten Übertrag an.
- **Bereit setzen und mergen:** nur der Nutzer, nicht nach diesem Meilenstein, und nie vor #369.

## Hier nicht prüfbar, lokal nachzuholen

Die Cloud-Maschinen laufen als root und nur unter Linux. In Schritt 4 im Arbeitsbaum:

| Was fehlt | Befehl | Erwartet |
| --- | --- | --- |
| macOS und Windows | `npx vitest run --project platform` | grün |
| Umgezogene Zugdaten und Schreibschutz ohne root | `npm run build:e2e`, dann `node tests/e2e/run.mjs --files=04,07` | grün; unter Windows ist das Kopieren aus der Dateivorschau schon in `main` rot (testing/104) |

## Trockenprobe

Am 25. Dezember 2026 unter Linux mit frischem Klon des Hauptprojekts und genau diesem Commit, Push nur in ein lokales Ziel:

- Schritt 3: beide Zählungen `0`. Schritt 4: keine Laufdatei; `oxlint` und `feste-texte.test.ts` scheiterten neben einer laufenden App an Speicher und Zeitgrenze und liefen allein durch, alles andere grün.
- Schritt 5: Push `da8824a49..4881e884f`, vorwärts, ohne Gewalt.
- Nicht geprobt: die `gh`-Befehle in den Schritten 5 bis 7, das Aufräumen, macOS, Windows, PowerShell.

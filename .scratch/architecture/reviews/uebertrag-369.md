# Übertrag von #369 ins Hauptprojekt

**Stand:** M2, erster Teil „Kern ohne Fenster“, ist freigegeben (26. Dezember 2026) und wartet auf den Übertrag. Der Schnitt ist neu: `546abeec3` hielt an, weil `minimap serve` unter Windows nicht lief; zwei Commits darauf beheben das (`d8595f657`, `83620e702`). Übertragen ist bisher M1 (`4576046ce26124dd54c3928e0c73a1d461f89d09`, 25. Dezember 2026). Jeder Übertrag braucht ein eigenes grünes Licht des Nutzers mit dem vollen Commit.

Der Umbau der Zielarchitektur entsteht im Fork `Luis85/Minimap-Fork`, weil die Cloud-Sitzungen nicht nach `MichaelKayos/Minimap` pushen dürfen. Eine lokale Sitzung überträgt je Meilenstein einen freigegebenen Commit auf den Branch von Pull Request #369. #369 geht vor #357.

| | |
| --- | --- |
| Quelle | `Luis85/Minimap-Fork`, Branch `pr-369/freigegeben` |
| Freigegebener Commit | `83620e702cab90e5befe1739cd21a6a74080a7ff` |
| Ziel | `MichaelKayos/Minimap`, Branch `feature/zielarchitektur-umbau-tickets` (#369) |
| Enthaltenes `main` | `b7c74b58d7ba084c492bd6defbee4215484fe576` (#381), vor der Freigabe erneut geprüft; Schritt 3 prüft es vor dem Push |
| Freigaben | [Prüfung am Schnitt](release-umbau-m2-schnitt.md), [Übersicht](release-uebersicht.md) |
| Beschreibung | [pr-369-beschreibung.md](pr-369-beschreibung.md) |

## Prompt für die lokale Sitzung

Für eine Sitzung ohne Vorbereitung. Wartet schon eine vorbereitete Sitzung, braucht sie ihn nicht: Der Nutzer gibt ihr grünes Licht mit dem vollen Commit, sie holt `pr-369/release` neu, vergleicht den Commit mit dem hier und beginnt bei Schritt 1.

Im Hauptordner des Klons von `MichaelKayos/Minimap` starten und einfügen:

```text
Übertrag einen freigegebenen Stand auf Pull Request #369 von MichaelKayos/Minimap.
Hol dazu den Branch pr-369/release aus https://github.com/Luis85/Minimap-Fork und lies
.scratch/architecture/reviews/uebertrag-369.md ganz. Führ den Abschnitt „Ablauf“ Schritt für
Schritt aus, mit dem Commit, der dort steht. Weicht ein Ergebnis vom erwarteten ab, halte an und
melde es mir; löse keinen Konflikt, ändere keinen Code und pushe nie mit Gewalt. Zeig mir vor dem
Push (Schritt 5) die Ergebnisse der Schritte 2 bis 4 und vor Schritt 7 die Beschreibung und warte
jeweils auf mein Ja. Setz den Pull Request nicht bereit, merge nicht und schließ kein Ticket.
```

## Ablauf

Die Befehle sind unter macOS (zsh) und Windows (PowerShell) gleich, außer wo zwei stehen. Alle laufen im Hauptordner des Klons, bis Schritt 4 etwas anderes sagt. Der Ordner selbst wechselt den Branch nicht; offene Änderungen darin bleiben unberührt. Voraussetzung: Node 24 oder 26, Git ab 2.45, `gh` angemeldet mit Schreibrecht. `.github/workflows/checks.yml` ist geändert: Pusht Git über HTTPS mit einem Token, braucht es die Berechtigung `workflow` (`gh auth refresh -s workflow`).

**1. Holen**

```sh
git remote add fork https://github.com/Luis85/Minimap-Fork.git
git fetch origin
git fetch fork pr-369/freigegeben pr-369/release
```

Meldet der erste Befehl „remote fork already exists“, zeigt `git remote get-url fork`, ob die Adresse stimmt.

**2. Der Commit ist der freigegebene**

```sh
git rev-parse fork/pr-369/freigegeben
```

Erwartet: genau `83620e702cab90e5befe1739cd21a6a74080a7ff`. Sonst anhalten.

**3. Nichts geht verloren**

```sh
git rev-list --count 83620e702cab90e5befe1739cd21a6a74080a7ff..origin/feature/zielarchitektur-umbau-tickets
git rev-list --count 83620e702cab90e5befe1739cd21a6a74080a7ff..origin/main
```

Erwartet: beide Male `0`.

- Erste Zahl größer: Auf dem Branch von #369 liegt etwas, das der Stand nicht kennt. Anhalten; `git log --oneline 83620e702cab90e5befe1739cd21a6a74080a7ff..origin/feature/zielarchitektur-umbau-tickets` in die Meldung.
- Zweite Zahl größer: `main` ist weitergelaufen. Anhalten; die Umbau-Sitzung holt `main` in ihren Stand, danach gibt es einen neuen Commit.

**4. Prüfen**, in einem eigenen Arbeitsbaum neben dem Klon:

```sh
git worktree add --detach ../minimap-uebertrag-369 83620e702cab90e5befe1739cd21a6a74080a7ff
cd ../minimap-uebertrag-369
git rev-parse HEAD
git ls-files ".scratch/*/factory/*"
npm ci
npm run check:push -- --voll
```

`git ls-files` gibt nichts aus, sonst anhalten: Laufdateien der Sitzungen gehören nicht ins Hauptprojekt.

Gibt es den Arbeitsbaum schon, etwa aus der Vorbereitung, ersetzt diese Zeile die erste; `npm ci` läuft trotzdem noch einmal:

```sh
git -C ../minimap-uebertrag-369 switch --detach 83620e702cab90e5befe1739cd21a6a74080a7ff
```

`git rev-parse HEAD` nennt genau `83620e702cab90e5befe1739cd21a6a74080a7ff`. Lehnt `switch` wegen geänderter Dateien ab, anhalten und melden, nichts verwerfen.

Erwartet: Exit 0, kein gescheiterter Schritt. `--voll` nimmt Typen und die statische Prüfung dazu, an denen die CI zuerst scheitert; das braucht mehr als 12 GB Speicher, sonst überspringt der Befehl einen Teil und sagt es. Nichts Schweres daneben laufen lassen: Bei hoher Last scheitern Regeltests an ihrer Zeitgrenze. Bricht `oxlint` mit `SIGKILL` ab, fehlte Speicher (es braucht neben den Typprüfungen rund 7 GB, so bei 16 GB hier geschehen); dann allein wiederholen: `node node_modules/oxlint/bin/oxlint`, erwartet Exit 0. Danach die Punkte aus „Hier nicht prüfbar“, die der eigene Rechner kann.

**5. Übertragen**, nach dem Ja des Nutzers und nur, wenn auf dem Branch kein Lauf läuft:

```sh
gh run list --repo MichaelKayos/Minimap --branch feature/zielarchitektur-umbau-tickets --limit 5
git push origin 83620e702cab90e5befe1739cd21a6a74080a7ff:refs/heads/feature/zielarchitektur-umbau-tickets
```

Lehnt Git den Push ab, ist jemand dazwischengekommen: anhalten, zurück zu Schritt 1. Nie `--force`.

**6. Auf die CI warten**

```sh
gh pr checks 369 --repo MichaelKayos/Minimap --watch
```

Erwartet: `Entwurf grün`. Bei Rot: Name und Ausgabe des Jobs melden, nichts selbst beheben.

**7. Beschreibung setzen**, nach dem Ja des Nutzers. Zuerst die heutige Beschreibung ansehen: Weicht sie von der Fassung des vorigen Übertrags ab, die Ergänzungen in die neue übernehmen; der Nutzer überarbeitet sie auch selbst.

```sh
gh pr view 369 --repo MichaelKayos/Minimap --json body --jq .body
git worktree add --detach ../minimap-uebertrag-doku fork/pr-369/release
gh pr edit 369 --repo MichaelKayos/Minimap --body-file ../minimap-uebertrag-doku/.scratch/architecture/reviews/pr-369-beschreibung.md
```

**8. Aufräumen**

```sh
cd <Hauptordner des Klons>
git worktree remove ../minimap-uebertrag-369
git worktree remove ../minimap-uebertrag-doku
```

## Was der Stand außer den Tickets enthält

- **Skill `factory` samt Leitstand** (`.claude/skills/factory/`), noch in der alten Fassung, die der nächste Übertrag ersetzt: gehört zu keinem Ticket des Umbaus. Der Nutzer hat am 25. Dezember 2026 entschieden, dass er mit #369 kommt und nicht als eigener Pull Request. Die Beschreibung nennt ihn eigens.
- **Nicht dabei:** der zweite Teil von M2 (Rückfrage im Terminal, Hypothesentest) und die Laufdateien der Sitzungen (Branches `factory/zielarchitektur/*` im Fork). Schritt 4 prüft das; das Hauptprojekt ist öffentlich.

- **Idee „Page Widgets“** (`.scratch/page-widgets/`, nur Dokumente, kein Code): gehört zu keinem Ticket. Der Nutzer hat am 25. Dezember 2026 entschieden, dass sie mit #369 kommt; die Beschreibung nennt sie eigens.
- **In der Historie:** Gegenüber M1 kommen keine Laufdateien, Kosten oder Links auf Sitzungen dazu. Was mit M1 sichtbar wurde, liegt schon im Hauptprojekt.

## Nur im Hauptprojekt möglich

- **Stufe:** #369 steht auf `refinement`, gebaut wird schon. Der Skill `stage-pr` setzt `in-development` am Label und in der Akte. Die Akte ist ein Commit auf dem Branch: Der Fork muss ihn danach holen, sonst hält Schritt 3 beim nächsten Übertrag an.
- **Marker:** `claimed` bleibt; ob `ready-for-dev` noch passt, entscheidet der Nutzer.
- **Bild:** noch keins festgelegt. `npm run pr:bild` legt es im Hauptprojekt ab und macht es sofort öffentlich.
- **Kommentare:** keine nötig.
- **Bereit setzen und mergen:** nur der Nutzer, und erst wenn der ganze Umbau gebaut ist (M6), nicht nach einem Meilenstein davor.

## Hier nicht prüfbar, lokal nachzuholen

Die Cloud-Maschinen laufen als root, mit Git 2.43, ohne IPv6 und ohne `ssh-keygen`, nur unter Linux. In Schritt 4 im Arbeitsbaum auszuführen:

| Was fehlt | Befehl | Erwartet |
| --- | --- | --- |
| Git ab 2.45 | `npx vitest run --project node tests/unit/main/pull-requests/service.test.ts` | grün |
| `ssh-keygen` (signierte Commits) | `npx vitest run --project node tests/unit/main/app/git-panel-native.test.ts` | grün |
| Schreibschutz ohne root | `npm run build:e2e`, dann `node tests/e2e/run.mjs --files=04,07` | grün, darunter `dateien-loeschen`, `ticket-anlegen`, `ticket-weiterschieben` |
| Echter Fall mit `::1` (mcp-server/18) | App starten, MCP-Server in den Einstellungen einschalten, `curl -i "http://[::1]:47615/mcp/extensions"` (Windows: `curl.exe`) | eine HTTP-Antwort, die ohne Token abweist; kein Verbindungsfehler |
| macOS und Windows | `npx vitest run --project platform` | grün |
| Was neu ist, unter Windows oder macOS | nach `npm run build:e2e`: `node tests/e2e/run.mjs --files=eigenschaften/kern-ohne-fenster,eigenschaften/sessions-ohne-fenster,eigenschaften/tokens-ohne-fenster` | grün; unter Windows vom Autor der Behebung schon gefahren (24 von 24) und in der CI des Forks |
| Kern ohne Fenster auf dem eigenen System | im gebauten Paket `minimap serve`, in einem zweiten Terminal `minimap stop` | „Kern bereit“, danach „Kern beendet“; vorher Minimap schließen |
| Bildschirme von Codex und Gemini (sessions/94, Kriterium 2) | `scripts/fixtures/record-prompt-screen.mjs` nach `docs/howto/eingabe-eines-anbieters.md`, auf einem Rechner mit angemeldeten CLIs | je drei Aufnahmen; bis dahin tippt Minimap dort keine Aufträge |

Der letzte Punkt ergibt neue Dateien. Sie gehören nicht in den Übertrag, sondern als eigener Beitrag zum Ticket.

## Trockenprobe

Am 26. Dezember 2026 unter Linux mit frischem Klon des Hauptprojekts und dem Vorgänger `546abeec3` (zwei Commits vor dem heutigen Schnitt, der nicht eigens geprobt ist), Push nur in ein lokales Ziel:

- Schritt 3: beide Zählungen `0`. Schritt 4: keine Laufdatei; `oxlint` scheiterte am Speicher und lief allein durch, alles andere grün.
- Schritt 5: Push `4576046ce..546abeec3`, vorwärts, ohne Gewalt.
- Nicht geprobt: die `gh`-Befehle in den Schritten 5 bis 7, das Aufräumen, macOS, Windows, PowerShell.

# Akten-Bündel: REL-146, REL-150, REL-153 und ältere Behebungen

Geprüft: `pr-369/befunde-akten-gesamt-2`, `be1af7b84e2562a489e33f5f0950cce034731f0c`, Basis `546abeec3dc254bc64683bf88fce3a0d4ea2741c`. Zwei unabhängige Prüfer (Skripte und Dateiköpfe, App und Oberfläche) mit eigenen Proben.

**Urteil: hält wegen M2-86.** Kein P0. Sonst nichts Haltendes; am nächsten Stand zählt nur der Unterschied.

## Hält

- **M2-86 (P1), `src/main/pull-requests/files.ts`, `joinUnread`:** Hat irgendein anderer Ordner eine ganz unlesbare Kopie (`stage: geplant`, Kopf ohne Ende), sperrt sie die geltende Akte. Nach der Reparatur im geöffneten Ordner bleibt es bei `damaged`, weil `workspaces/root` die alte Kopie hält. Bei einem noch lesbaren Schaden geht es. Verfehlt native-pull-requests/33, Kriterien 2 und 5. In `main` zählte eine solche Kopie nur mit. Vorschlag: nur sperren, wenn die unlesbare Datei im maßgeblichen Ordner liegt oder keine Kopie führt.

## Schon in `main`, hält nach E279 nicht, braucht ein Ticket

- **M2-37 (jetzt P1):** `--set` im Skript löscht den Abschnitt „Kommentare auf GitHub“ samt eigenem Text darunter und ersetzt eine eigene erste Überschrift, Exit 0 ohne Meldung. Selbst nachgestellt. Ein PR-Text mit `## Kommentare` verdoppelt sich bei jedem `--sync`. P1 statt P0, weil der Abschnitt als Spiegel gekennzeichnet ist.
- **M2-38 (jetzt P1):** Zahlen ohne Anführungszeichen ändern ihre Schreibweise, im Skript auch in bekannten Feldern: Aus `branch: 0042` wird `branch: 42`, die Akte nennt danach einen anderen Branch. Selbst nachgestellt.

## P2

- **M2-87:** `copies` kommt in `src/main/ipc/plugins/pull-requests/sessions.ts` als `unavailable` an, `damaged` ebenso in `view.ts`.
- **M2-88:** Scheitert der persönliche Pull Request mit `conflict`, bleiben Branch, Worktree, Arbeitsstand und Zuordnung zurück.
- **M2-89:** Ist seine Akte später unlesbar, heißt der Grund `conflict` statt `damaged`.
- **M2-90:** Zwei Fassungen mit verschiedenem Branch: Für den zweiten Branch entsteht eine weitere Akte.
- **M2-91:** Ein nicht lesbarer Ordner des Branchs schützt nur bei mehreren sichtbaren Fassungen; der Kommentar an `leading` sagt es anders.
- **M2-92:** `renameDesignText` gibt bei `name: |` und bei einem Kopf in `{}` einen Text zurück, der sich nicht mehr liest oder ein erfundenes Feld hat. Selbst nachgestellt; die Quelldatei bleibt heil.
- **M2-93:** Ändern einer Liste in `ENVIRONMENT.md` löscht die Kommentare darin.
- **M2-39 (Rest):** `__proto__`, BOM und ein Kopf über der Grenze gelten in App und Skript verschieden.
- **M2-94:** `--triage` hinterlässt bei CRLF gemischte Zeilenenden. **M2-95:** `.minimap/ideas/` fehlt in `.gitignore`.

## Erledigt

M2-32, M2-35, M2-36, M2-42, M2-43, M2-44, M2-59, dazu REL-146 bis auf M2-86, REL-150 und REL-153 (E298).

- **REL-146 in der echten App:** drei Stufenwechsel hintereinander gespeichert, die zweite Kopie unverändert.
- **E298:** Neben einer beschädigten Akte entsteht auf keinem geprüften Weg eine zweite; andere Branches gehen weiter.
- **Kommentare:** 20.000 Zufallsakten durch App und Skript, 60.000 Köpfe durch `patchYamlHead`, ohne echten Verlust in den angesehenen Fällen.
- **Gleichzeitig und Abbruch:** 24 Aufrufe zugleich ergaben 24 Blocker; nach 25 harten Abbrüchen war die Akte immer ganz.

## Läufe

Typen, `quality:static`, `quality:change` und Build grün. E2E 94 von 94 (Jobs 02, 07, 08, 12, 17, 18). Unit-Tests: 44.362 grün, 56 rot, nur die auf dieser Maschine bekannten Fälle. Azure-Fälle: hier nicht messbar, Improvement meldet sie mit Git 2.56 auf `857a3798d5a6393b353df36fde91fb5fbd78e67a` grün. Nicht geprüft: macOS, Windows.

## Zusammenführen

Mit `stand-m3` gibt es Konflikte in `docs/architecture.md` und `files.ts`. In `collect` muss `agentView(files)` stehen bleiben, sonst fällt dort die Sperre des Datenordners weg (agenten-zugriff/65).

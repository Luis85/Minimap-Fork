# 123: Schlüsselbund-Port und die Art `secret`

**What to build:** Ein Port für den Schlüsselbund des Systems hält die Werte der Art `secret`; die Datei hält nur einen Verweis.

**Type:** task

**Blocked by:** 118

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 4, 82, 134

**Anforderungen:** A14, A28

## Abnahmekriterien

- [ ] Schreiben legt den Wert im Schlüsselbund ab (Windows, macOS, Linux mit Anzeige); Lesen über jede Tür antwortet mit „gesetzt“ oder „nicht gesetzt“, nie mit dem Wert.
  - Prüfung: critical · Konformitätstest des Ports je System; Test der Operationen · manual
- [x] Ohne Schlüsselbund (etwa Linux ohne Anzeige) antwortet Schreiben mit einem geschlossenen Grund; ein Klartext in einer Datei entsteht nie.
  - Prüfung: critical · Test mit einem Port, der „nicht verfügbar“ meldet · manual
  - Beleg: test · `tests/unit/main/settings/secrets.test.ts`: „nennt Setzen `unavailable`“ und „entsteht unter Linux ohne Anzeige auch nicht als Rückfall in einer Datei“; `tests/unit/main/adapters/app-data/secret-store.test.ts`: „schreibt unter Linux ohne Anzeige nichts“, bestanden · e9a015370
- [ ] Der Umzug eines Klartextwerts in den Schlüsselbund ist ein Baustein mit Sicherung: Scheitert er, bleibt der alte Wert unverändert liegen, und das Fenster zeigt es als Wort. Die drei Stellen aus E134 ziehen damit im Schritt ihres Tickets um: `ollamaMcpServers[].env` und `ollamaFolderMcpServers[].env` in 133, die Variablen aus `cli-calls.json` in 138.
  - Prüfung: critical · Test des Bausteins mit einem Profil alter Form und einem Schlüsselbund, der scheitert · manual
  - Beleg: test · `tests/unit/main/settings/secret-move.test.ts` mit `fixtures/app-settings/plaintext-secrets-2026-12.json`: „Ein Umzug, der scheitert, lässt den alten Wert liegen“ und „Bleibt der Klartext nach dem Umzug stehen“, bestanden · e9a015370
  - Beleg: test · `tests/unit/main/settings/secret-move.test.ts`: „Kommt nach einem Lauf wieder Klartext an den alten Ort“, bestanden · d1cacd8a1
  - Beleg: test · `tests/unit/renderer/src/components/settings/SecretMoveState.test.ts`: das Wort je Grund, deutsch und englisch, bestanden; die Zeilen dazu bringen 133 und 138 · e9a015370
- [x] Ein Geheimnis erscheint in keinem Log, Journal oder Ereignis.
  - Prüfung: critical · Test sucht den Wert in allen drei · manual
  - Beleg: test · `tests/unit/main/settings/secrets.test.ts`: „Der Wert in Dateien, Protokoll, Journal und Ereignissen“ mit echten Dateien und Ereignisjournal, bestanden · e9a015370

## Comments

- 2026-12-27, Umsetzung: Port `src/main/ports/secret-store.ts`, Adapter `sealedSecretStore` (`src/main/adapters/app-data/secret-store.ts`), Fake `tests/fakes/secret-store.ts`, Konformitätssuite `tests/secret-store/conformance.ts`, die Art `secret` in `src/main/settings/layer.ts` (`get`, `set`, `openSecret`), Umzug `moveToSecretStore` (`src/main/settings/secret-move.ts`), Wort im Fenster `SecretMoveState.vue`.
- Keine neue Abhängigkeit: Der Adapter nutzt den Port `WorkflowCipher` mit `safeStorage`, wie schon die Geheimnisse der Workflows. Der Schlüssel liegt im Schlüsselbund des Systems, die damit verschlüsselten Werte in `secrets.json` im Profil. Der Adapter selbst kennt Electron nicht; ein Kern unter Node bringt nur eine andere Verschlüsselung mit.
- **Frage:** Reicht das für E4 und E134 („liegen im Schlüsselbund des Systems“), oder soll jeder Wert selbst ein Eintrag im Schlüsselbund sein? Letzteres bräuchte ein natives Paket. Empfehlung: es reicht. Ohne den Schlüssel des Systems ist die Datei wertlos, und der Port ließe einen Wechsel später zu.
- **Frage:** Wer darf ein Geheimnis setzen? Plan und Ticket sagen es nicht. Gebaut ist die strengere Fassung: nur der Besitzer, wie bei `workflows.save-secret` (E123). Empfehlung: so lassen; 122 übernimmt es für `settings.set`.
- **Frage:** Ein Geheimnis je Ordner liegt immer im Profil (`local: true`), nie im Projektordner, auch nicht der Verweis: Er wäre für das Team wertlos, und wer seinen setzt, überschriebe den der anderen. Der Typ verlangt es, `storageOf` erzwingt es für fremde Daten. Der Plan nennt den Fall nicht. Empfehlung: so lassen, auch für das Manifest der Erweiterungen (E134).
- **Frage** vor 133 und 138: Dort stecken die Geheimnisse in Listen, die Rechte tragen (`env` je Server, je Weg). Das Format kennt `secret` nur als ganze Einstellung, nicht als Feld (117), und hier bleibt das so. Empfehlung: In der Liste steht je Variable der Verweis in der Form `secretRefSchema`, wie ihn der Umzug liefert; eine eigene Art `secret` für Felder erst, wenn die Seite sie zeichnen muss.
- **Frage** vor 133 und 138: Der Umzug aus 120 sichert die alte Datei, und diese Sicherung enthielte den Klartext. Der Baustein legt darum keine Kopie an: Der alte Wert selbst ist die Sicherung, bis alle Werte im Schlüsselbund liegen, gleich zurückkamen und die Verweise geschrieben sind. Empfehlung: `clear` entfernt den Klartext auch aus der Sicherung von 120.
- Über die vier Gründe des Plans hinaus nennt `set` ohne Schlüsselbund `unavailable`, damit das Fenster es von einem Schreibfehler unterscheiden kann.
- Nicht im Zusammenbau: Die Schicht selbst ist es noch nicht (120), und kein Schlüssel ist von der Art `secret`. Wer den ersten bringt, übergibt `createSettingsLayer` `secrets: sealedSecretStore(data, electronWorkflowCipher(safeStorage, platform.id))`; ohne das ist jedes Setzen `unavailable`.
- Gemessen mit dem echten Electron in diesem Container (Linux ohne Anzeige, `--ozone-platform=headless`, Wegwerfskript um den Adapter): `safeStorage` meldet sich als verfügbar, mit dem Backend `basic_text`, also ohne Schutz. Der Adapter antwortet `unavailable`, und es entsteht keine Datei.
- **Kriterium 1 bleibt offen.** Die Suite läuft je System nur gegen einen Nachbau von `safeStorage` (`tests/support/safe-storage.ts`); den echten Schlüsselbund unter Windows, macOS und Linux mit Anzeige hat niemand geprüft. „Jede Tür“ gibt es erst mit 122; geprüft ist die Antwort der Schicht, aus der alle Türen lesen. Vorschlag: ein Lauf der Suite im echten Electron je System, nach dem Vorbild von `npm run test:pty`.
- Grenzen: Bricht die App zwischen Ablegen und Schreiben des Verweises ab, oder verschwindet ein Ordner mit seinen Einstellungen, bleibt der verschlüsselte Wert verwaist in `secrets.json` liegen; niemand räumt ihn auf. Dasselbe Geheimnis noch einmal zu setzen meldet `setting.changed`, weil der Vergleich den alten Wert öffnen müsste.
- Gelaufen: Typen, ESLint und oxlint über die geänderten Dateien, `quality:change` (kein neuer Befund), die genannten Tests und die Nachbarn unter `tests/unit/main/settings`, `tests/unit/main/adapters/app-data` und `tests/unit/shared/setting-definitions`, einzeln acht Regeltests. Nicht geprüft: die ganze Suite, E2E, Bau, CI, Windows und macOS.
- 2026-12-27, Befunde der unabhängigen Prüfung behoben, alle drei trafen zu:
  - Umzug: Ein späterer Lauf löschte Klartext, der nie in den Schlüsselbund kam. Jetzt legt er fehlende Werte erst ab und schreibt ihre Verweise zu den vorhandenen; scheitert das, bleibt alles liegen. Dieselbe Lücke bestand für einen Wert, der vom abgelegten abweicht: Dann bleibt der Klartext, und das Ergebnis ist `plaintext-left`. `clear` entfernt laut Vertrag genau `values`; 133 und 138 müssen das einhalten.
  - Öffnen: `openSecret` antwortet `failed`, wenn die Datei der Einstellungen nicht lesbar ist, und ein Geheimnis kommt nie mehr aus dem gemerkten Stand. `get` sagt dann `unset` mit `invalid`. Setzen und Entfernen lehnen bei `io` mit `failed` ab, sonst ginge der alte Verweis verloren und sein Wert bliebe liegen.
  - Entfernen: Bleibt ein alter Wert im Schlüsselbund, steht `secrets.remove` im Protokoll, ohne Wert, und das nächste Setzen oder Entfernen eines Geheimnisses versucht es erneut; auch nach einem gescheiterten Umzug steht es im Protokoll (`moveToSecretStore` nimmt dafür `log`). Grenze: Der Merker lebt bis zum Ende der App, danach bleibt der verschlüsselte Wert verwaist.
- **Frage** vor 133 und 138: Weicht ein Klartext vom abgelegten Wert ab, weiß der Baustein nicht, welcher neuer ist (ältere Fassung der App oder neue Eingabe des Nutzers). Empfehlung: so lassen; der abgelegte gilt, und der Klartext bleibt, bis der Nutzer ihn entfernt. Die Zeile der Einstellungsseite sagt „Im Klartext · Umzug unvollständig“.
- Gelaufen nach der Behebung: `quality:change` gegen den Stand davor (kein neuer Befund; gegen `main` meldet es drei fremde Einträge in `.fallowrc.jsonc`), Typen, ESLint und oxlint über die geänderten Dateien, `tests/unit/main/settings`, `tests/unit/main/adapters/app-data` und `tests/unit/shared/setting-definitions`, `tests/lint/einstellungsschicht.test.ts` und `doku-suite.test.ts`; 13 Fälle in `secrets.test.ts` und `secret-move.test.ts` scheitern am Quellstand davor. Nicht geprüft: die ganze Suite, E2E, Bau, CI, Windows und macOS.
- 2026-12-27, nach dem Bericht zu `2bff065529`: Kriterium 3 ist wieder offen. Der Baustein ist belegt, aber `SecretMoveState.vue` ist noch in keine Seite eingebaut; das Fenster zeigt das Wort also noch nicht. Die Zeilen bringen app-rahmen/133 (MCP-Server) und 138 (CLI-Aufrufe); mit ihnen wird es abgehakt.

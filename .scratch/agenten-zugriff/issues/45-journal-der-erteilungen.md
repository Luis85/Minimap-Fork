# 45: Journal der Erteilungen

**What to build:** Der Kern schreibt jede Erteilung, jede Hebung und jedes Ende einer Stufe und jedes Anlegen und Widerrufen eines Tokens in ein Journal im Profil; das Fenster zeigt es.

**Type:** task

**Blocked by:** 43, workflow-board/67

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84

**Anforderungen:** A11, A23, A28

Das Journal macht eine erschlichene Stufe sichtbar; es verhindert sie nicht (E84). Client-Tokens und das Register der Zugriffe hat Pull Request #351 nicht geändert. Die Operation zum Lesen steht im Katalog des Kerns (E146). Geteilte Dateien: `src/shared/agent-api/kernel-operations.ts`, `src/main/agent-api/handlers.ts` und die Zeile `AGENT_API_VERSION` in `src/shared/agent-api/define-operation.ts` (eine neue Operation erhöht die Nebennummer) mit 34, 39, 42, 44 und workflow-board/67. Reihenfolge der Schreiber an diesen Dateien, als Blocker gesetzt: 34, 39, workflow-board/67, 45, 44, 42. Der Blocker workflow-board/67 steht nur für diese Reihenfolge; das Merkmal „nur der Mensch“ kommt aus 40.

## Abnahmekriterien

- [ ] Jeder Weg schreibt einen Eintrag mit Zeit, Halter, Ordner, Stufe und Weg: die Karte im Fenster, die Einstellungen (`agentApiAccess`), `minimap token create --level see` und die Rückfrage am Terminal.
  - Prüfung: critical · Test je Weg · manual
- [ ] Beim Start gleicht der Kern `agentApiAccess` mit dem Journal ab: Eine Erteilung in der Datei ohne Zeile im Journal wird als „außerhalb von Minimap geändert“ eingetragen und im Fenster als Wort gezeigt. Der Abgleich liest auch die gedrehten Dateien des Journals; sonst gälte eine ehrliche Erteilung nach dem Drehen als fremd.
  - Prüfung: review · Test mit einer von Hand geänderten Datei · manual
- [ ] Das Journal wird nur angehängt, hat eine Grenze für seine Größe und wandert nur vorwärts (A28).
  - Prüfung: standard · Test: Drehen der Datei bei der Grenze, alte Datei bleibt · manual
- [ ] Das Lesen des Journals ist eine Operation mit dem Merkmal „nur der Mensch“.
  - Prüfung: standard · Unit-Test am Eintrag; die Abweisung am Tor prüft 44, das nach diesem Ticket läuft · manual

## Comments

- 2026-12-25 (agenten-zugriff/31): `minimap token grant` ist ein weiterer Weg, der eine Stufe erteilt (ADR `0059-kern-ohne-fenster-mit-lokaler-tuer`). Kriterium 1 zählt ihn nicht auf; auch er schreibt einen Eintrag ins Journal.
- 2026-12-26 (Bau, ohne Anzeige im Fenster): Das Journal steht unter `userData/agent-api/grants-0001.jsonl` und folgenden, nur angehängt; ab 1 MiB beginnt die nächste Datei, eine alte bleibt für immer. Dienst `src/main/agent-api/grant-journal.ts`, Port `src/main/ports/grant-journal.ts`, Adapter `src/main/adapters/grant-journal/`, Form `src/shared/agent-api/grant-journal.ts`, Operation `access.journal` in `src/shared/agent-api/operations/see-who-has-access.ts`. Leitsatz: Was gibt oder hebt, gilt erst, wenn seine Zeile steht (Grund `not-recorded`, im Fenster als Satz an der Karte und unter „Vorab erteilt“, am Terminal `write-failed`); was nimmt, wirkt sofort, und seine Zeile kommt notfalls nach.
  - **Belege:** je Weg durch den ganzen Zusammenbau `tests/unit/main/app/grant-journal.test.ts` (Karte, „Vorab erteilt“, allgemeiner Kanal `settings.set`, `minimap token create`, `grant` und `revoke`, Client-Token im Fenster, „Beenden“ und „Alle beenden“, Ablehnen, Frist, Ende des Kerns; dazu eine von Hand geänderte `settings.json` über echten gedrehten Dateien, kein Token, Hash oder Kürzel in Journal und Protokoll). Abgleich, erster Start, Absturz, unlesbare und neuere Stände: `tests/unit/main/agent-api/grant-journal.test.ts`. Drehen, abgerissenes Ende, kaputte Zeile, zwei Schreiber im Wechsel, Rechte 0600 und 0700: `tests/unit/main/adapters/grant-journal/journal.platform.test.ts`. Abweisung jedes Agenten: `tests/unit/main/agent-api/access/handlers.test.ts` und `tests/unit/main/app/face-parity.test.ts`. 31 gezielte Eingriffe in den Code ließen jeweils einen dieser Tests scheitern.
  - **Abweichungen vom Entwurf:** (1) Der Weg ist am Register selbst freiwillig, denn rund 50 bestehende Testaufrufe nennen keinen; Pflicht ist er in `GrantingRegister` und `ManagedClientTokens`, die Route, Karte und `minimap token` nehmen. (2) `access.journal` trägt `asksForAccess: false`, bis 44 am Tor abweist: Sonst öffnete jeder Versuch eines Agenten eine Anfrage, die nichts bewirkt. (3) `minimap autopilot` bekommt kein Journal: Dort erteilt niemand, und es schreibt nur der eine Kern des Profils. (4) Ein Scheitern von `fsync` gilt nicht als gescheitertes Schreiben.
  - **Grenzen:** Das Fenster zeigt das Journal noch nicht, also auch „außerhalb von Minimap geändert“ nicht als Wort; dafür gibt es keinen Entwurf. Damit sind Kriterium 2 und der Satz „das Fenster zeigt es“ offen. Die Rückfrage am Terminal (Kriterium 1) baut 46; ihr Weg `terminal` steht schon im Schema. Abgeglichen wird nur `agentApiAccess`, nicht die Datei der Client-Tokens. Was sich beim Ende des Kerns nicht schreiben ließ, trägt der nächste Start als `core-ended` nach. Wer im selben Benutzerkonto schreibt, kann das Journal ändern oder löschen (E84); fehlt es ganz, gilt der nächste Start als erster.
  - **Rot durch die neue Fassung:** `AGENT_API_VERSION` ist 1.9 (eigener Commit). Neun Fälle halten `1.8` wörtlich und sind darum rot, die Erwartungen sind nicht geändert (Entscheidung 116): `tests/unit/shared/agent-api/cli-face.test.ts` (1), `tests/unit/shared/plugins/interaction-operations.test.ts` (1), `tests/unit/main/app/minimap-cli.test.ts` (7). Mit 1.8 sind alle drei Dateien grün. Dieselbe Zahl steht in `tests/e2e/jobs/05-agenten-kontext-geben/ansicht-an-einen-fremden-agenten-geben.e2e.mjs` (Zeilen 58 und 117); E2E lief hier nicht.
  - **Läufe (lokal, Linux):** Projekt `lint` grün (1400 Fälle); `check:push -- --voll` grün; `quality:change` gegen `33c30a311a` ohne sicheren neuen Befund, zwei nur aus geschätzter Coverage (`readFile` im Adapter, `preGrant` im Register, CRAP 31,6); 39 Dateien, die Doku und Tickets lesen, grün. Unit-Tests mit `--changed`: 32629 grün, 61 rot in 19 Dateien. Davon neun Fälle in drei Dateien durch die Fassung (oben), 51 in Dateien, die in dieser Umgebung schon als rot bekannt sind, und einer in `tests/unit/main/app/agent-lock.real-git.test.ts` („nennt beim gewöhnlichen Öffnen nie eine Sperre“), der allein grün ist, hier wie auf der Basis. Kein CI-Lauf, kein E2E, kein Blick in die laufende App.

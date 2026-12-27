---
stage: verify
---

# 73: Dateien mit Zugangsdaten nach einer pflegbaren Liste sperren

**What to build:** Eine Liste mit Mustern und Ausnahmen sagt, welche Dateien Zugangsdaten enthalten. Der Nutzer pflegt sie in den Einstellungen. Jede Operation, die Inhalte von Projektdateien herausgibt, fragt sie an einer Stelle; außer dem Besitzer bekommt niemand eine Datei der Liste.

**Type:** task

**Blocked by:** app-rahmen/120

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 126, 278, 325, 330, 331

Heute gibt `git.inspect` mit `working` mit „Sehen“ jede Textdatei des Projekts heraus, auch eine `.env` (`src/main/git/git-inspect.ts`). Dieselbe Frage stellt sich bei den Vergleichen (`git.diff`, `git.worktree-diff`, `git.review-diff`, `git.worktree-text`), bei Verlauf und Stash, wenn die Datei eingecheckt ist, und später bei dateien/93 bis 97 und beim Lesen vom Handy (agenten-zugriff/53). Eine Sperre aller ignorierten Dateien ist verworfen (E330).

**Grenze:** Die Liste gilt für Minimaps Schnittstelle. Ein Agent, der selbst im Ordner arbeitet, liest nach seinen eigenen Rechten. Ein Geheimnis in einer Datei mit anderem Namen erkennt sie nicht.

## Abnahmekriterien

- [x] Die Vorgabe sperrt `.env` und `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519` und `id_ecdsa`, `.npmrc`, `.netrc` und `.pgpass`, in jedem Unterordner; `.env.example`, `.env.sample`, `.env.template` und `*.pub` sind Ausnahmen.
  - Prüfung: critical · Test je Muster und Ausnahme, auch in Unterordnern und mit anderer Groß- und Kleinschreibung · manual
  - Beleg: test · `npx vitest run tests/unit/shared/credential-files.test.ts`: je Muster und Ausnahme, in Unterordnern und mit anderer Schreibung, bestanden · 71f0b250c
- [x] Der Nutzer ergänzt, ändert und entfernt Muster und Ausnahmen in den Einstellungen, sieht, was die Vorgabe ist, und stellt sie mit einem Klick wieder her. Ein ungültiges Muster nennt seinen Grund und wird nicht gespeichert.
  - Prüfung: standard · Komponententest; Sichtprüfung in der laufenden App · manual
  - Beleg: test · `npx vitest run tests/unit/renderer/src/components/settings/SettingsCredentialFiles.test.ts tests/unit/main/settings`: bestanden · 28cdead52
  - Beleg: manuell · Gebaute App mit dem Beispielprojekt Nordlicht unter Linux, von einem Playwright-Skript bedient, Bilder angesehen: Vorgabe, Muster ergänzt, geändert und entfernt, `secrets/x` und `*` mit Grund abgelehnt, Ausnahme ergänzt, Vorgabe wiederhergestellt; 640, 1024 und 1500 Pixel breit, deutsch und englisch · 28cdead52
- [x] Nur der Mensch im Fenster ändert die Liste: `settings.set` lehnt sie für Agenten, externe Clients, Geräte und Erweiterungen ab, denn die Einstellung trägt Rechte (E325).
  - Prüfung: critical · Test je Art des Aufrufers · manual
  - Beleg: test · `npx vitest run tests/unit/main/settings/credential-files.test.ts` („wer sie ändert“, sechs Arten von Aufrufern) und `tests/unit/shared/setting-definitions`: bestanden · 71f0b250c
- [x] Eine Änderung gilt ab dem nächsten Aufruf, auch in einem zweiten Minimap mit demselben Profil. Ist die Liste nicht lesbar, gilt die Vorgabe, nie eine leere Liste.
  - Prüfung: critical · Test mit zwei Schreibern und mit beschädigter Datei · manual
  - Beleg: test · `npx vitest run tests/unit/main/settings/credential-files.test.ts` („zwei Minimap mit demselben Profil“, „unlesbar“): bestanden · 71f0b250c
  - Beleg: test · `npx vitest run tests/unit/main/app/mcp-server-mode.platform.test.ts`: Der Server „folder“ liest die Liste bei jedem Aufruf neu, bestanden · 71f0b250c
  - Beleg: test · `npx vitest run tests/unit/main/app/compose.credential-files.test.ts tests/unit/main/workflow/review-reading.test.ts`: Ein Muster, das sich nicht speichern ließ, sperrt in der laufenden App; ein vorher festgehaltener Auftrag folgt der Liste von jetzt, bestanden · bfe505475
- [x] Jede Operation, die Inhalt einer Projektdatei herausgibt, fragt dieselbe Funktion und antwortet für eine Datei der Liste mit einem geschlossenen Grund, der die Liste nennt. Geprüft wird auch der alte Name einer Umbenennung und das Ziel eines Verweises. Dass es die Datei gibt, darf sie nennen.
  - Prüfung: critical · Regeltest: Eine Operation mit Dateiinhalt ohne diese Prüfung scheitert; Test je Operation und Art des Aufrufers · manual
  - Beleg: test · `npx vitest run tests/unit/main/app/data-folder tests/unit/main/data-folder tests/unit/main/ipc/plugins/git/data-folder.platform.test.ts tests/unit/main/ipc/plugins/pull-requests/data-folder.platform.test.ts`: Die gemeinsame Probe ruft jede Operation mit Dateiinhalt je Art des Aufrufers mit den Dateien in der Liste auf; bestanden · 71f0b250c
  - Beleg: test · `npx vitest run tests/unit/shared/git tests/unit/main/pull-requests/changed-files.test.ts tests/unit/main/data-folder/credentials.platform.test.ts`: alter Name einer Umbenennung und Ziel eines Verweises, bestanden · 71f0b250c
  - Beleg: test · `npx vitest run tests/unit/main/remote-control/credential-request.test.ts tests/unit/main/git/commit-suggest.real-git.test.ts`: Anfragen in der Form von Codex am Handy, abgelehnte Freigabe, Commit-Vorschlag mit `diff.noprefix` und echtem Git, bestanden · 05e67221d
  - Beleg: test · `npx vitest run tests/unit/main/remote-control tests/unit/main/sessions/device-orders.test.ts`: Sperre am Gerätetor nach agenten-zugriff/61, auch im Lauf eines vorgemerkten Auftrags und bei wiederholter Freigabe, bestanden · 28cdead52
  - Beleg: test · `npx vitest run tests/unit/main/remote-control/credential-request.test.ts tests/unit/main/git/submodule-diffs.real-git.test.ts tests/unit/main/independent-review tests/unit/main/app/wire-reviews.test.ts tests/unit/main/pull-requests/seen-pull-request.test.ts tests/unit/shared/pull-request-excerpt.test.ts tests/unit/main/ipc/plugins/pull-requests/data-folder.platform.test.ts`: Codex am echten Chat, Submodule mit echtem Git, Material der Review, alter Name im Zitat, bestanden · bfe505475
- [x] Der Besitzer im Fenster sieht und bearbeitet jede Datei wie bisher.
  - Prüfung: critical · Test am Weg des Fensters · manual
  - Beleg: test · `npx vitest run tests/unit/main/data-folder/credentials.platform.test.ts` („der Besitzer liest und schreibt sie wie bisher“) und die Zeilen des Fensters in `tests/unit/main/ipc`: bestanden · 71f0b250c
- [x] `docs/breaking-changes.md` und die Beschreibung der Operationen nennen die Regel und ihre Grenze.
  - Prüfung: standard · Dokumente im Diff · manual
  - Beleg: commit · `docs/breaking-changes.md`, dazu die Beschreibungen von `git.*`, `pull-requests.inspect`, `pull-requests.workflow-logs` und `sessions.send` · 71f0b250c

## Comments

- 2026-12-27: Aus der Prüfung von Paket 08 (`369016128f`). Der Nutzer hat entschieden (E331): nur Dateien mit Zugangsdaten sperren, und die Liste muss pflegbar sein. Die Liste gilt für die ganze App (Geltung `app`); eine eigene Liste je Projekt ist nicht entschieden und hier nicht enthalten.
- 2026-12-27, gebaut in `71f0b250c`. **Wo:** Muster und Prüfung stehen in `src/shared/credential-files.ts`, die Einstellung `core.credentialFiles` in `src/shared/setting-definitions/credential-files.ts`. Gesperrt wird an der Stelle des Datenordners (`src/main/data-folder/`, Port `src/main/ports/data-folder.ts`, Tür der Dateien). Der Grund heißt überall `credential-file`.
- 2026-12-27, **strengster Wert:** Hier ist es die Vorgabe, denn leer wäre das Offenste. Das passt zum Merkmal der Schicht (`rights` mit `strictest`): Mehr Muster gelten als strenger, mehr Ausnahmen als offener. Der Nutzer darf die Liste am Fenster selbst leeren; unlesbar gilt immer die Vorgabe. Die Einstellung hat keinen Schritt im Umzug aus `settings.json`, weil es sie dort nie gab (`NEW_KEYS` in `src/main/settings/moves.ts`).
- 2026-12-27, **was die Regel sonst sperrt:** Auch Schreiben, Anlegen, Löschen und Umbenennen einer Datei der Liste lehnt Minimap für andere ab. Ein Ticket, dessen Datei auf der Liste steht, ist für sie zu. Das Anhängen in der Inbox lehnt sie auch nach einem Klick des Nutzers ab, weil der Empfänger zählt. Material einer unabhängigen Review nennt solche Dateien als nicht geprüft. Am Handy erscheint eine wartende Änderung daran ohne Inhalt und lässt sich dort nicht freigeben.
- 2026-12-27, **Rohtexte:** Aus einem Diff entfällt der Inhalt je Datei, alter und neuer Name zählen; bei Pull Requests steht der Name in `credentialFiles`. Grenzen, die sich am Text nicht erkennen lassen:
  - CI-Protokolle: Bekannte Tokens werden maskiert, den ausgegebenen Inhalt einer Datei erkennt die Prüfung nicht.
  - Ein Geheimnis in einer Datei mit anderem Namen, auch nach einer Umbenennung in einem früheren Commit; in Commit-Nachrichten und anderen freien Texten.
  - Ein Agent mit eigenem Terminal und der Verlauf seiner Session (E278).
  - Zwischenglieder einer Kette von Verweisen: Es zählen der genannte Name und das Ziel.
  - Beim Bild des Fensters (`view.capture`) meldet Minimap eine offene Datei der Liste; Flächen, die sich nur als „other“ melden, und Reiter der Chat-Vorschau gehören zu agenten-zugriff/75.
- 2026-12-27, **`.worktreeinclude`:** Eine `.env` kopiert Minimap weiter in einen neuen Worktree, unter demselben Namen; dort bleibt sie ebenso gesperrt.
- 2026-12-27, **Frage:** Sollen Muster auch Ordner nennen können, etwa `.aws/credentials` oder `secrets/*`? Das Ticket verlangt nur Namen. Empfehlung: bei Namen bleiben, bis jemand es braucht; ein Muster mit Schrägstrich lehnt die Einstellung heute mit Grund ab.
- 2026-12-27, **Dateien anderer Arbeiten**, nur die kleinste nötige Änderung: am Tor `src/main/agent-api/board/{feature-handlers,review-write-handlers,ticket-change}.ts`, `sessions/{approval,turns}.ts`, `view/private-files.ts`, `workflows/reading-handlers.ts`, `src/shared/agent-api/define-operation.ts` und drei Dateien unter `operations/`; an den Geräten `src/main/device-sessions/{directory,native-chat,sources}.ts`; an Dateien und Inbox sechs Dateien unter `src/main/adapters/node-files/`, `src/shared/agent-inbox/artifacts.ts`, `src/shared/contract/preview.ts` und `src/main/explorer/preview.ts`. `AGENT_API_VERSION` ist nicht erhöht.
- 2026-12-27, **offen und nicht geprüft** (Stand `71f0b250c`, das Kriterium ist inzwischen belegt)**:** Das zweite Kriterium bleibt offen. Sein Komponententest (`SettingsCredentialFiles.test.ts`) besteht, die Sichtprüfung in der laufenden App fehlt. Nicht gelaufen sind E2E, Build und alles unter macOS und Windows. In diesem Container scheitern 18 Tests mit echtem Git, ebenso ohne diese Änderung (Git 2.43); die Zeilen mit echtem Git für diese Regel prüft darum erst die CI.
- 2026-12-27, **nach einer unabhängigen Prüfung behoben**, drei Befunde, alle am Code bestätigt:
  - **Codex am Handy:** Codex legt Namen und Diff in den Betreff der Anfrage, ohne `change`; das Handy bekam darum den Inhalt einer `.env` samt Freigabe. Jetzt zählt jede Anfrage zu einer Datei (`src/main/device-sessions/request-files.ts`), auch mit mehreren Dateien und dem alten Namen einer Umbenennung. Der Text allein sagt nicht, welche Zeile ein Name ist, weil Codex den Inhalt einer neuen Datei ohne Vorzeichen schickt. Die Pfade kommen darum aus den Werkzeugmeldungen desselben Laufs und gelten nur, wenn sich der Betreff daraus genau zusammensetzen lässt; sonst bleibt der Inhalt zurück.
  - **Freigabe am Rechner geprüft:** `act` lehnt `approve` zu einer zurückgehaltenen Anfrage mit `unsuited` ab, auch von einem Gerät, das die Anzeige umgeht. Ablehnen darf es weiter.
  - **Commit-Vorschlag:** Mit `diff.noprefix=true` blieb der Inhalt einer `.env` im Diff an das Modell. Alle Diffs der Git-Leiste haben jetzt feste Vorsätze, wie schon die der Pull Requests.
- 2026-12-27, **Nachbarstellen angesehen:** Das Tor (`src/main/agent-api/sessions/approval.ts`) hält zusammengesetzte Betreffe schon zurück. Die übrigen Diffs (`src/main/adapters/git-cli/git-cli.ts`) laufen je Datei nach einem geprüften Pfad; niemand liest den Pfad aus ihrem Text. **Grenzen:** Ein Shellbefehl oder die Eingabe eines anderen Werkzeugs, die auf eine Freigabe wartet, steht am Handy weiter im Wortlaut, auch wenn ein Geheimnis darin steht. Und eine wartende Änderung prüft das Handy nur gegen die Liste der Zugangsdaten, nicht gegen Minimaps Datenordner (agenten-zugriff/65).
- 2026-12-27, **Prüfung der Behebung** (`05e67221d`): Typen des Hauptprozesses und der Tests, `quality:change` gegen den Commit davor und ESLint bestehen. `vue-tsc -p tsconfig.web.json` meldet drei Fehler in `src/main/adapters/platform/win32.ts` und `win32-launch.ts`: Sie kommen über `tests/support/extension-settings.ts` herein (erweiterungen/52), das in der Ausnahmeliste von `tsconfig.web.json` fehlt, nicht aus diesem Ticket. Nicht gelaufen: E2E, Build und die Sichtprüfung am Handy.
- 2026-12-27, **mit dem Stand von agenten-zugriff/61 zusammengeführt** (`bfbdef87c6`, dann `pr-369/stand-m3` bei `9d4625e0a`): Der Aufbau der Aufträge vom Handy gilt, die Sperre sitzt wieder darin. Aufträge vom Gerät tragen nur Text und nie Dateien; angenommen und herausgegeben wird Dateiinhalt allein über wartende Anfragen (`src/main/device-sessions/native-chat.ts`), auch im Lauf eines vorgemerkten Auftrags.
- 2026-12-27, **neu dazugekommene Wege durchsucht:** Die Geräteansichten für Pull Requests, Projekte, Anbieter und Starts geben keinen Dateiinhalt heraus. Die Werte einer Erweiterung im Projektordner (erweiterungen/52) liest die Schicht für ihren Hauptteil durch dieselbe Tür; der neue Blick auf alte Werte mit Rechten sagt nur, ob einer dasteht. Autopilot, Inbox und Umzug der Einstellungen lesen keine weiteren Projektdateien für andere. Das ist eine Durchsicht des Unterschieds, kein Beweis; neue Operationen fängt der Regeltest.
- 2026-12-27, **bei der Sichtprüfung behoben** (`28cdead52`): Ein geändertes Muster sprang ans Ende der Liste, unter dem Cursor stand dann ein anderes; jetzt bleibt es in seiner Zeile, und die Vorgabe steht nach dem Wiederherstellen in ihrer Folge. Das Feld für ein neues Muster war schmaler als die übrigen, und die Knöpfe standen nicht in einer Flucht.
- 2026-12-27, **Grenzen der Sichtprüfung:** Die Oberfläche kennt nur ein dunkles Aussehen (`nativeTheme.themeSource` ist fest); ein helles gibt es nicht zu prüfen. Die englischen Bilder entstanden vor der letzten kleinen Änderung, die nur die Knöpfe rechts ausrichtet. Das Fenster ließ sich nicht schmaler als 640 Pixel stellen.
- 2026-12-27, **Prüfungen am zusammengeführten Stand:** Typprüfung aller Teile, `vue-tsc` ohne Fehler (`tests/support/extension-settings.ts` prüft jetzt `tsconfig.node.json`), `quality:change` ohne neuen Befund. E2E `--files=13,16`: 30 von 31 bestanden; `chat-vorschau-ohne-studio` scheiterte einmal, weil der Startdialog „Der gewählte Worktree ist nicht verfügbar“ zeigte, und bestand allein wiederholt. Dieses Ticket berührt den Startdialog nicht; die Ursache ist nicht geklärt. Nicht geprüft: macOS, Windows, ein echtes Handy.
- 2026-12-27, **nach einer zweiten unabhängigen Prüfung behoben** (`79eaaf7e6`, `bfe505475`), sechs Befunde, alle am Code bestätigt; jeder hat einen Test, der ohne die Behebung scheitert:
  - **Codex am Handy war ganz gesperrt:** Der Verlauf behält keinen Diff, darum ging das Zusammensetzen aus den Werkzeugmeldungen nie auf. Jetzt nennt der Adapter die Dateien an der Anfrage (`files`, mit dem alten Namen). Gewöhnliche Änderungen gehen wieder mit Diff und Freigabe hinaus. Das Feld bleibt im Speicher; `native-sessions.json` und der Verlauf bekommen es nicht, weil ältere Fassungen streng lesen.
  - **Festgehaltener Auftrag:** `board.assignment`, `board.return-history` und das Material der unabhängigen Review prüfen die verknüpften Dateien beim Herausgeben gegen die Liste von jetzt, nach Name und Ziel eines Verweises. Es bleibt der Name; Inhalt und Prüfsumme fehlen. Die Review nennt sie als ungeprüft, statt auszufallen.
  - **Submodule:** Alle Diffs mit Inhalt legen `--submodule=short` fest.
  - **Ordner durch eine Datei ersetzt:** Das Material der Review prüft jede Zeile, die der Diff mit zeigt. Dieselbe Lücke hatte der Code einer Rückgabe (`codeSeen`), auch sie ist zu.
  - **Nicht gespeichertes Muster:** Die laufende App fragt die Einstellungen, auch für Ollama und die Dateikopien der interaktiven Seiten. Eine beschädigte Datei ergibt weiter die Vorgabe; zur vorübergehend nicht lesbaren siehe die dritte Prüfung.
  - **Zitat in einer Notiz:** Über jedem neuen Zitat stehen beide Namen, nicht nur bei einer Umbenennung: Sonst wäre ein neues nicht von einem älteren zu unterscheiden, dem die Angabe fehlt. Der Besitzer sieht darum eine Zeile mehr. Ältere Zitate gehen an andere nur noch, wenn sie allein aus neuen Zeilen bestehen.
- 2026-12-27, **Grenzen dieser Behebung:** Eine Dateikopie, die der Nutzer einer interaktiven Seite vor der Änderung der Liste freigab, bleibt für diese Seite lesbar, bis sie schließt. Die Ablage für Werte einer Erweiterung im Projektordner fragt die Liste weiter aus der Datei, denn aus ihr entstehen die Einstellungen erst. In diesem Container scheitern 17 Tests mit echtem Git (2.43), dieselben auch ohne diese Änderung. Nicht gelaufen: E2E, Build, macOS, Windows und ein echtes Handy.
- 2026-12-27, **nach einer dritten unabhängigen Prüfung behoben**, zwei Befunde, beide mit Test:
  - **Liste im Lauf vorübergehend nicht lesbar:** Bisher galt die zuletzt bekannte, auch eine leere oder kürzere. Jetzt gelten ihre Muster und die der Vorgabe, Ausnahmen nur, wenn beide sie nennen. Das Fenster zeigt weiter den bekannten Wert.
  - **Zitat ab der ersten Zeile `@@`:** Es verlor den Namen seiner Datei. Jetzt steht er darüber; eine Auswahl, die im Kopf des Diffs beginnt, nennt weiter keinen und geht darum nur an den Besitzer.

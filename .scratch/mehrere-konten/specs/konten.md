# Mehrere Konten: Entwurf

Im Grilling vom 20. Dezember 2026 in zwei Runden entschieden (Q1 bis Q20). Grundlage sind die [Recherche](../research/konten/anbieter-und-bedingungen.md) und der heutige Code (Stand `8aac74c63`).

## Ausgangslage im Code

Der Vertrag trennt schon heute Instanz, Konto und Speicherbereich ([ADR 0020](../../../docs/adr/0020-agent-provider.md), [Speicherung](../../agent-providers/specs/speicherung.md)). Die Schreibreservierung schlüsselt Gespräche nach Anbieter, Speicherbereich, Konto und Thread (`src/main/providers/ownership.ts`). Die Kontokennung von Claude ist ein Hash aus Organisation und E-Mail, gelesen aus `claude auth status` (`src/main/adapters/claude-native/access.ts`). Ein Fortsetzen unter abweichender Identität ist gesperrt. Das Kontingent wird je Instanz gelesen (`src/main/providers/quota.ts`, `src/main/adapters/quota/`).

Von genau einem gehen aus:

- **Claude:** Es gibt eine feste Instanz `claude` und einen Konfigurationsordner (`claudeDir()` in `src/main/adapters/platform/`, sonst `CLAUDE_CONFIG_DIR` der Login-Shell). Aus diesem einen Ordner liest Minimap Sessions, Transkripte, Verbrauch, Jobs und Einstellungen. Das Agent SDK (`listSessions`, `getSessionInfo`) nimmt mit `dir` einen Projektordner entgegen, aber keinen Konfigurationsordner (offen, Ticket 01).
- **Codex:** Die CLI nutzt `~/.codex`. Der native Chat läuft dagegen in einem isolierten `CODEX_HOME` mit **einer eigenen ChatGPT-Anmeldung durch Minimap**, deren Tokens verschlüsselt in den App-Daten liegen (`src/main/adapters/codex/credentials.ts`, `plan-login.ts`). Das weicht von Q6 ab, siehe Offene Fragen.
- **Ollama:** Ollama gibt es nur auf `feature/ollama-integration`. Dort spricht Minimap allein den lokalen Server an (ADR 0029 G5), ohne Konto.

## Was die Anbieter erlauben (Kurzfassung der Recherche)

| | Mehrere Konten auf einem Rechner | Trennung | Status und Kontingent |
|---|---|---|---|
| Claude Code | Dokumentiert: ein `CLAUDE_CONFIG_DIR` je Konto, gleichzeitig möglich | Je Ordner Anmeldung (Schlüsselbund-Eintrag bzw. `.credentials.json`), Einstellungen, `projects/`, `sessions/`, `jobs/`, eigene Agentenansicht. Ausnahmen: `child-logs/` und Console-Profile ohne API-Schlüssel | `claude auth status` (JSON mit `configDirectory`, `authMethod`, `loginExpiresAt`), `rate_limit_event` im Stream, Statusline mit 5-Stunden- und Wochenfenster. Eine öffentliche Kontingent-API gibt es nicht |
| Codex CLI | Je `CODEX_HOME` ein Konto (abgeleitet). `--profile` wechselt nur Einstellungen | Anmeldung, Einstellungen, Sessions und Skills unter `CODEX_HOME` | `codex login status`, App-Server `account/read`, `account/rateLimits/read` |
| Ollama | Laut Preisseite ein Konto pro Person. Lokale Server brauchen kein Konto | `OLLAMA_HOST` je Server | Cloud: `/api/usage` mit API-Schlüssel (nicht Teil dieses Bereichs) |

Vorrang bei Claude: Ein `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` oder `CLAUDE_CODE_OAUTH_TOKEN` in der Umgebung oder ein `apiKeyHelper` in den Einstellungen geht der Anmeldung des Ordners vor.

## Was die Bedingungen sagen

Belegt sind die Stellen in der Recherche. Fünf Kernzitate wurden am 20. Dezember 2026 noch einmal auf den Originalseiten geprüft.

- **Erlaubt:** Eine Person meldet sich mit ihrem eigenen Abo an der unveränderten Claude Code CLI an. Für Arbeit und Privat dokumentiert Claude Code getrennte Konfigurationsordner ausdrücklich. Bei Claude und Codex ist es erlaubt, von Hand zwischen eigenen Konten zu wechseln.
- **Verboten:** Konten automatisch zu rotieren, um Limits zu umgehen. Anthropic schreibt dazu „Intentionally bypass or interfere with … restrictions“, OpenAI „circumventing any rate limits or restrictions“. Ebenso verboten: mehrere Konten anlegen, um Erkennung oder Schutzmaßnahmen zu umgehen (Anthropic Usage Policy, „create multiple accounts, to avoid detection“), Anmeldedaten teilen und Anfragen über Verbraucher-Abos für andere leiten. Drittanbieter dürfen außerdem keine claude.ai-Anmeldung in ihrer eigenen App anbieten.
- **Unklar:**
  - Mehrere private Claude-Abos derselben Person, nur um mehr Kontingent zu haben. Die beworbenen Limits „assume ordinary, individual usage“. Ein Verbot gibt es nicht, eine Erlaubnis auch nicht. Bei OpenAI regelt keine Klausel mehrere Konten.
  - Die Klausel im Agent SDK, dass Drittanbieter „claude.ai login or rate limits“ nicht anbieten dürfen. Unklar ist, ob die Anzeige des Abo-Kontingents je Konto und der native Claude-Chat über die CLI-Anmeldung darunter fallen.
  - Die eigene ChatGPT-Anmeldung von Minimap im Codex-Chat. OpenAI äußert sich dazu nicht. Sie widerspricht außerdem Q6.
  - Die Bedingungen von Ollama zu Rotation und Automatisierung sind nicht geprüft. Gesichert ist nur das FAQ der Preisseite.

Minimap bleibt neutral (Q19). Es verwaltet Konten, aber es bündelt nichts, schlägt nichts vor und rotiert nicht. Die offenen Fragen klärt der Nutzer bei Bedarf selbst mit dem Anbieter.

## Entscheidungen

**Q1 · Umfang:** Ein Konto hinzufügen und benennen, über den eigenen Weg des Anbieters anmelden, Status und Kontingent ansehen, das Konto je Session wählen, ein Standardkonto je Ordner festlegen und ein Konto entfernen. Minimap legt kein Konto beim Anbieter an und schließt kein Abo ab.

**Q2 · Ein Konto, ein Konfigurationsordner:** Jedes Claude-Konto ist eine eigene Instanz mit eigenem `CLAUDE_CONFIG_DIR`. Das erste Konto ist der Ordner, den Minimap heute auflöst. Das ist `~/.claude` oder das `CLAUDE_CONFIG_DIR` der Login-Shell, und Minimap übernimmt ihn beim Update. Den Ordner eines neuen Kontos wählt der Nutzer, vorgeschlagen ist `~/.claude-<name>`. Minimap legt ihn nur auf Klick und nur als leeren Ordner an. Einstellungen, persönliche `CLAUDE.md`, Plugins, MCP-Server und der Verlauf gelten je Ordner. Minimap kopiert nichts zwischen den Ordnern.

**Q3 · Wer wählt:** Hat ein Anbieter mehr als ein Konto, zeigt der Startdialog eine Kontowahl. Vorbelegt ist das Standardkonto des Ordners, sonst das globale Standardkonto. Autopilot, Inbox und Workflows nehmen immer das Standardkonto des Ordners. Fehlt es oder ist es nicht bereit, wartet der Lauf mit „braucht dich“ und weicht nie auf ein anderes Konto aus. Tickets und Vorlagen nennen kein Konto.

**Q4 · Limit in einer laufenden Session:** Die Session bleibt an ihr Konto gebunden. Ihr Status wird „braucht dich“ mit dem Grund „Limit bis 14:00“. Minimap schickt nichts automatisch erneut und bietet kein „In anderem Konto fortsetzen“ an. Wer weitermachen will, startet selbst eine neue Session.

**Q5 · Kein Wechsel durch Minimap:** Minimap wechselt nie selbst, rotiert nie und gibt keinen Hinweis wie „Konto B hat noch Kontingent“. Das Kontingent wird nur angezeigt.

**Q6 · Anmeldedaten:** Sie bleiben nur im Speicher des Anbieters. Minimap speichert je Konto Name, Anbieter, Ordnerpfad und die gehashte Kontokennung. Angemeldet wird mit dem Befehl der CLI in einem Terminal, das die Umgebung der Instanz bekommt.

**Q7 · Anzeige:** Unter Einstellungen › Anbieter › Konten steht je Konto eine Zeile mit selbst vergebenem Namen, Anbieter, Kontozustand als Wort und den Kontingentfenstern. Kachel und Startdialog nennen den Kontonamen nur, wenn der Anbieter mehr als ein Konto hat. Eine E-Mail-Adresse zeigt Minimap nie.

**Q8 · Sessions von außerhalb:** Minimap liest den Verlauf aller registrierten Konfigurationsordner. Eine Session aus einem fremden Terminal mit eigenem `CLAUDE_CONFIG_DIR` erscheint so mit ihrem Konto. Ordner, die nicht registriert sind, liest Minimap nicht.

**Q9 · ADR 0028:** „Konto hinzufügen“ legt höchstens einen leeren Ordner an. Minimap schreibt nie in diesen Ordner, in `.claude.json` oder in `settings.json`. Entfernen trägt das Konto nur aus Minimap aus. Siehe [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md).

**Q10 · Ollama:** Ollama ist eine Instanz ohne Konto. Hier gilt nur der lokale Server. Entfernte Hosts gehören zu `ollama-integration/16`, Ollama-Cloud kommt später.

**Q11 · Zugang aus der Umgebung:** Vor jedem Start prüft Minimap den Zugang mit `claude auth status`, und zwar in derselben Umgebung und mit denselben Einstellungsquellen wie die Session. Die heutige Probe mit `--setting-sources ''` und gefilterter Umgebung sieht weder einen `apiKeyHelper` noch einen Schlüssel aus der Shell und reicht dafür nicht. Meldet die CLI eine andere Zugangsart oder ein anderes Konto als hinterlegt, startet Minimap nicht und nennt den Grund „anderer Zugang“. Variablen entfernt Minimap nicht.

**Q12 · Codex jetzt:** Für Codex wird nichts Neues gebaut. Codex erscheint in der Kontenliste mit seinen beiden heutigen Zugängen, der CLI-Anmeldung in `~/.codex` und der Chat-Anmeldung von Minimap, je mit Kontozustand und Kontingent. Mehrere Codex-Konten je `CODEX_HOME` sind ein eigenes Ticket.

**Q13 · Entfernen:** Solange eine Session des Kontos läuft, lehnt Minimap das Entfernen ab. Danach verschwinden die Sessions des Kontos aus dem Raster. Der Ordner bleibt bestehen, und wer das Konto wieder hinzufügt, sieht sie erneut. Das erste Konto lässt sich nur umbenennen.

**Q14 · Autopilot am Limit:** Ein laufender Turn wird nicht erneut geschickt. Neue Tickets startet der Autopilot erst nach dem Zurücksetzen, im selben Konto. Den Zeitpunkt nimmt er aus dem zuletzt gelesenen `resetsAt` und fragt dafür nicht im Hintergrund nach. Bis dahin zeigt er „wartet · Limit bis 14:00“.

**Q15 · Ort des Standardkontos:** Nur in den App-Daten von Minimap (`provider-settings`, Schlüssel je Ordner), nie im Repository.

**Q16 · Kontingent:** Minimap liest das Kontingent je Konto mit dem heutigen Zwischenspeicher. Es fragt nur, wenn die Einstellungen oder der Startdialog offen sind oder ein Turn endet. Es fragt nicht im Hintergrund nach und zeigt keine Summe über die Konten.

**Q17 · Anmelden:** „Anmelden …“ öffnet ein Minimap-Terminal mit dem Anmeldebefehl der CLI. Darin ist `CLAUDE_CONFIG_DIR` auf den Ordner des Kontos gesetzt. Welchen Befehl die CLI anbietet, erkennt Minimap über `--help` und nicht über die Version. Danach liest Minimap `claude auth status`. Abmelden läuft genauso.

**Q18 · Dasselbe Konto zweimal:** Ein zweiter Ordner mit derselben Kontokennung bekommt den Zustand „gleiches Konto wie ‚Arbeit‘“ und wird beim Start nicht angeboten.

**Q19 · Neutral bleiben:** Die Frage, ob mehrere private Abos nur für mehr Kontingent zulässig sind, bleibt offen. Minimap bündelt nichts, schlägt nichts vor und rotiert nicht.

**Q20 · Clickdummy:** Er kommt als eigenes Ticket vom Typ `prototype` (Ticket 05), bevor die Oberfläche gebaut wird.

**R1 · Sessions je Ordner lesen** (Übergabe vom 20. Dezember 2026): SDK-Aufrufe je Konto in einem Worker-Thread mit eigener Umgebung; nie `process.env` zur Laufzeit ändern (Ticket 01).

**R2 · Prüftiefe:** Wie in den Tickets vorgeschlagen; critical nur für Anmeldedaten, anderen Zugang, kein Ausweichen, kein Kontingentvergleich, kein erneutes Senden und die Abnahme.

**R3 · Fragen an die Anbieter:** Offene Frage 1 und 2 klärt der Nutzer beim Anbieter. Der Bau wartet nicht darauf, weil Minimap neutral bleibt.

**R4 · Übergabe:** 02, 03, 04, 07, 09, 10, 11 an den Autopilot; 05, 12, 13 an den Nutzer; 06 und 08 warten auf den Clickdummy.

**C1 · Codex-Chat nur in der Kontenliste** (Sichtung des Clickdummys, 20. Dezember 2026): Anmelden und Abmelden des Codex-Chats stehen nur noch in der Kontenliste. Unter „Verbindungen und Diagnose“ bleibt für den Chat nur die Prüfung der Verbindung (Ticket 11).

**C2 · Ort des Standardkontos:** Unter der Liste der Claude-Konten stehen zwei Zeilen „Standardkonto“, eine für alle Ordner und eine für diesen Ordner. Sie erscheinen nur bei mehr als einem Konto (Ticket 06).

**C3 · Kontowahl im Startdialog:** Sie steht unter der Statuszeile von Anbieter und Art, darunter die Kontingentfenster des gewählten Kontos. Ist das vorbelegte Standardkonto nicht bereit, bleibt es gewählt und „Starten“ gesperrt (Ticket 08).

**C4 · Clickdummy abgenommen:** Der [Clickdummy](../prototype/kontenliste/README.md) (Ticket 05) gilt als Vorlage für 06, 08 und 11. Seine Entwürfe ziehen beim Bau nach `src/`.

## Kontozustände

Die Kontozustände sind keine Sessionstatus. Eine Session behält ihre vier Statuswörter, und der Kontozustand erscheint dort nur als Grund. Die Wörter gelten in den Einstellungen und im Startdialog:

| Zustand | Deutsch | Englisch | Start möglich |
|---|---|---|---|
| `signed-in` | angemeldet | signed in | ja |
| `signed-out` | abgemeldet | signed out | nein |
| `limited` | Limit bis {Zeit} | limit until {time} | nein |
| `unreachable` | nicht erreichbar | unreachable | nein |
| `duplicate` | gleiches Konto wie „{Name}“ | same account as "{name}" | nein |
| `other-access` | anderer Zugang | other access | nein |

## Abgrenzung

- **API-Schlüssel und Console-Anmeldungen** sind keine Konten im Sinn dieses Bereichs. Console-Profile ohne API-Schlüssel liegen außerhalb des Konfigurationsordners, getrennte Ordner halten sie also nicht auseinander. Meldet ein Ordner einen solchen Zugang, ist sein Zustand „anderer Zugang“.
- Gemini, entfernte Ollama-Hosts und Ollama-Cloud gehören nicht dazu.
- Es gibt kein Gesamtkontingent, keinen Vorschlag für ein freies Konto, keine Übergabe eines Gesprächs an ein anderes Konto und kein Kopieren von Einstellungen zwischen Ordnern.

## Beim Anbieter offen

Die Fragen 1 und 2 klärt der Nutzer beim Anbieter (R3), Frage 3 klärt Ticket 12, Frage 4 ist mit R1 entschieden.

1. Darf eine Person mehrere private Claude-Abos halten, nur um mehr Kontingent zu haben? Das muss der Nutzer mit Anthropic klären, Minimap bleibt neutral.
2. Fallen die Anzeige des Abo-Kontingents je Konto und der native Claude-Chat unter die Klausel zum Agent SDK („claude.ai login or rate limits“)? Beides gibt es schon heute. Bei Bedarf fragt der Nutzer bei Anthropic nach.
3. Die eigene ChatGPT-Anmeldung von Minimap im Codex-Chat widerspricht Q6 und ist in den Bedingungen von OpenAI nicht geregelt. Ticket 12 entscheidet, ob mehrere Codex-Konten über die CLI-Anmeldung je `CODEX_HOME` laufen und ob der Chat dorthin wechselt.
4. Kann das Agent SDK Sessions eines anderen Konfigurationsordners lesen, umbenennen und archivieren, ohne die Umgebung des Hauptprozesses zu ändern? Entschieden mit R1: nein, daher je Konto ein Worker-Thread mit eigener Umgebung.

## Tickets

| Nr. | Ticket | Blockiert durch |
|---|---|---|
| 01 | Sessions je Konfigurationsordner lesen (Recherche) | – |
| 02 | Kontenregister | – |
| 03 | Sessions aller Konten im Raster | 01, 02 |
| 04 | Start im gewählten Konto mit Zugangsprüfung | 02 |
| 05 | Clickdummy Kontenliste und Kontowahl | – |
| 06 | Einstellungen › Konten | 02, 05 |
| 07 | Anmelden und Abmelden im Terminal | 04, 06 |
| 08 | Kontowahl im Startdialog und Standardkonto je Ordner | 04, 05 |
| 09 | Kontingent je Konto | 02 |
| 10 | Limit erreicht: Session und Autopilot warten | 04, 09 |
| 11 | Codex-Zugänge in der Kontenliste | 06 |
| 12 | Mehrere Codex-Konten (Grilling) | 11 |
| 13 | Abnahme mit echten Konten | 03, 06, 07, 08, 10 |

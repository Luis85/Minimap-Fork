# Vorprüfung „Minimap läuft ohne Fenster“ (Umbau, zweiter Meilenstein)

Stand `2b62f33dcfc52b3861fe2061abdb5686e8194072` (`pr-369/stand-m2`), 26. Dezember 2026, gegenüber `4576046ce26124dd54c3928e0c73a1d461f89d09`. Kein Schnitt und keine Freigabe: Am `cut` wird der Unterschied geprüft. Drei nur lesende Prüfer: Architektur und Rechte (fertig), Kommandozeile (fertig), App (fertig).

## Befunde

| Nr. | Schwere | Befund | Stelle | Vorschlag |
| --- | --- | --- | --- | --- |
| REL-138 | P1, erst nach dem Merge mit dem App-Rahmen | Der Rahmen importiert neu in einen Bereich (ADR 0060, Liste des Rahmens): `stores/window-reload.ts` aus erweiterungen/96. Probe-Merge mit `bee4e796d`: zwei Fälle in `rahmen-liste.test.ts` rot, 359 Importe statt 357. Weder in `4576046ce` noch in `main` | `src/renderer/src/stores/extension-trust.ts:24`, `src/renderer/src/composables/use-extension-list.ts:32` | Die Frage nach offenen Zeichnungen meldet der Bereich Whiteboard an, etwa über `leave-guards` (nicht erprobt); nur in `classes.json` eintragen hilft nicht (dann 360). Sonst Entscheidung des Nutzers |
| REL-139 | P2, Sicherheit, schon in `main` | Die CLI schickt ein Token an die Adresse aus einer veralteten `door.json`, ohne die Gegenstelle zu prüfen. Nachgestellt mit einem Socket eines fremden Kontos; braucht vorher einen harten Abbruch und ein geleertes `/tmp` | `src/main/adapters/agent-api-door/client.ts` | macOS und Linux: Besitzer und Rechte des Ordners vor dem Verbinden prüfen, sonst `app-not-running`; Windows eigenes Ticket |
| REL-140 | P2 | `docs/breaking-changes.md` nennt nicht: `AGENT_API_VERSION` 1.6 auf 1.8, `core.status`, `catalog.*`, `board.*`, Ströme, `too-many-streams`; `destructiveHint` ist jetzt `false`, wo es `true` war; Vertrauen zurücknehmen lädt jedes Fenster des Ordners neu | `docs/breaking-changes.md`, `mcp-face.ts:119` | mit dem Satz zur unbelegten Hypothese nachtragen |
| REL-141 | P2 | ADR sagt, den Lauf ohne Anzeige belege erst Ticket 36; das ist geschehen | `docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md:62` | Satz ersetzen |
| REL-142 | P1 | Ohne Fenster kann der Mensch „Steuern“ nicht erteilen (ADR 0059, E97; agenten-zugriff/46 ist nicht gebaut). Der erste Schreibversuch eines Skripts sperrt nach einem Neustart auch „Sehen“: `grant` antwortet „eine offene Anfrage verlangt mehr“, `board show` bleibt `access-pending`. Kein Text nennt den Ausweg. Nachstellung: `serve`; `token create --folder . --name Skript`; `stop`; `serve`; `board create-ticket …`; `token grant --client=…` | `src/main/agent-api/access-register.ts:280`, `src/shared/i18n/de/agent-cli.ts:80`, `src/shared/i18n/de/agent-reasons.ts:15` | 46 vor dem Schnitt bauen, oder: beide Texte nennen den Ort der Freigabe (Projekt in Minimap öffnen, „Zugriff erteilen“), und Hilfe, ADR 0059, `docs/breaking-changes.md` und Beschreibung sagen „Tickets schreiben: erst im Fenster freigeben“ |
| REL-143 | P2 | `--folder` wird still übergangen: Mit einem Token für ein anderes Projekt landet das Ticket dort, Exit 0. Die Hilfe verspricht etwas anderes | `src/shared/i18n/de/agent-cli.ts:19` | fremden Ordner mit `outside-scope` ablehnen oder die Umgebung in der Antwort nennen; Hilfe berichtigen |
| REL-144 | P2 | Der Einstieg führt nicht weiter: `no-caller`, `serve --help` und `token --help` nennen `MINIMAP_CLIENT_TOKEN` nicht; README und `docs/howto` kennen die Befehle nicht | `agent-cli.ts`, `agent-reasons.ts` | Dreischritt anlegen, Variable setzen, aufrufen zeigen |
| REL-145 | P2 | Kleinere Texte: doppelter Tokenname ohne Hinweis und mit wirkungslosem Rat bei `revoke`; unbekannter Schalter ohne Namen; „Kern läuft schon“ neben der App, obwohl er mit ihr endet; `board show` ohne `--json` ist rohes JSON; `token create` nimmt Unterordner an; `--help` nennt die nötige Stufe nicht | `agent-cli.ts:82`, `src/shared/agent-api/cli-face.ts:210` | je Text ergänzen |
| REL-146 | P1, schon in `main` | Eine PR-Akte lässt sich nur einmal ändern, danach meldet jede Änderung „Der Stand hat sich geändert. Bitte neu laden.“, auch nach „Neu laden“; der Kopf zählt die heile Akte als „nicht lesbar“. Nachstellung: frisches Repo, eine heile, eingecheckte Akte, deren Branch nirgends ausgecheckt ist; Stufe zweimal ändern. Die Kopie im Worktree `workspaces/root`, den Minimap selbst anlegt, gilt dann als Konflikt. Live gleich in `4576046ce`; dieselbe Zeile steht in `main`. Bricht Kriterium 4 von native-pull-requests/29 (nach der Reparatur wieder speichern) | `src/main/pull-requests/files.ts:59` und `:154` | Ist der Branch nicht ausgecheckt, gilt die Kopie im geöffneten Ordner; sonst eigener Grund mit dem Ordner der zweiten Kopie. Konflikte getrennt von „nicht lesbar“ zählen |
| REL-147 | P1 | Wer den Text einer beschädigten Akte speichert, sieht keinen Grund: Die Meldung steht 383 px über dem sichtbaren Bereich, der Fokus fällt auf `body`. Bricht Kriterium 3 von native-pull-requests/29. Der Ort der Meldung ist alt, der Grund „beschädigt“ neu | `src/renderer/src/components/pull-requests/PrHeading.vue:35` | Grund neben „Speichern“, Fokus halten; besser Bearbeiten, Stufe und Zuordnen bei Schaden sperren |
| REL-148 | P2, schon in `main` | Ein widerrufener Client bleibt unter „Vorab erteilt“ mit roher Kennung wählbar; danach meldet die Statusleiste, er steuere. Zugriff entsteht nicht | `src/main/agent-api/access-window.ts:87` | Widerrufene aus der Liste nehmen |
| REL-149 | P2 | Nach dem Widerruf bietet „Nur jetzt sichtbar“ das ungültige Token weiter zum Kopieren an | `ClientTokenSettings.vue`, `revoke` | Anzeige beim Widerruf schließen |
| REL-150 | P2 | Beschädigte Akte: Der Pfad ist nur Text, kein Weg zur Datei; darunter steht zusätzlich ein allgemeiner Fehlersatz | `PrDamage.vue` | Knopf zum Öffnen, Satz weglassen |
| REL-151 | P2 | Fokus auf `body` nach Erteilen und Ablehnen eines Zugriffs, nach dem Notstopp, nach Esc in „Speichern oder verwerfen?“ und bei „Neues Ticket“. Letzteres löst voraussichtlich die Fokus-Vorgabe des App-Rahmens | mehrere Dialoge | nach dem Merge mit dem Rahmen neu ansehen |
| REL-152 | P2 | Kleineres: „noch 16 Min.“ direkt nach dem Erteilen von 15 (auch in `main`); „Prüfung planen“ und das „×“ am Empfänger mit schwachem Kontrast; abgemeldeter Agent zeigt in der Liste nur „Wartet“; Markierung in der Liste der Entscheidungen zu niedrig | `access-view.ts`, `CriterionPlan.vue:47` | je Stelle |

Schon beim Review bekannt und in diesem Stand enthalten: M2-62 (P1), die Route `trust` nimmt während des Neuladens weiter an. Vor dem Schnitt zu beheben.

**Entschieden** (Art-Director, 26. Dezember 2026, 00:29 UTC): Der Schnitt kommt ohne agenten-zugriff/46, aber mit ehrlichen Texten. REL-142 hält ihn auf, bis Meldungen, Hilfe, ADR 0059, `docs/breaking-changes.md` und Beschreibung sagen: Tickets schreiben erst nach einmaliger Freigabe im Fenster. REL-138 löst der App-Rahmen vor seinem nächsten Schnitt, REL-139 bekommt ein Ticket, die übrigen behebt Improvement.

## Architektur und Rechte

- **Ein Tor:** hält. Die Regel aus agenten-zugriff/50 wird bei eingebauten Verstößen rot. Am Tor vorbei gehen nur die benannten Ausnahmen `stop` und `token`.
- **Rechte:** Über die Tür lässt sich höchstens „Sehen“ erteilen, Widerruf wirkt sofort, gespeichert wird nur der Hash. Bekannte Grenze (E84): Ein Prozess im selben Konto kann sich „Sehen“ holen.
- **Ein Prozess je Profil:** hält nach Lesen und Unit-Tests, nicht mit echten Abstürzen.
- **Schichten:** keine Ausnahmeliste gewachsen, eine Ausnahme weniger.
- **Mit dem App-Rahmen:** Konflikte nur in `docs/architecture.md` und `docs/howto/entwicklungsbefehle.md`; dazu REL-138.
- **Tests:** 597 grün auf dem Stand; im Probe-Merge 379 grün, 2 rot (REL-138).
- **Nicht geprüft:** Windows, macOS, gebautes Paket, E2E, Typen und `quality:static`, echte Abstürze, Schreibsperre zwischen Kern und `minimap autopilot`.

## Kommandozeile

Linux, echter Build, als root unter Xvfb, eigenes Profil, nachgebautes `claude`, Beispielprojekt.

- **Trägt:** `serve` ist nach rund einer Sekunde bereit, auch ohne Terminal. Ein zweites `serve`, die App daneben, Strg+C, SIGTERM, geschlossenes Terminal und `kill -9` der CLI verhalten sich verständlich; es bleibt kein Kern zurück. `token create`, `list`, `grant` und `revoke` halten die Rechte ein, der Widerruf wirkt sofort.
- **Tickets mit „Steuern“, erteilt im Fenster:** acht gleichzeitige Anlagen ergaben acht Nummern; Änderungen von Hand führen zu `revision-changed`, der Text blieb. Die App zeigte danach dieselben Tickets.
- **Trägt nicht:** Tickets schreiben ganz ohne Fenster, siehe REL-142.
- **Restrisiko, kein neuer Befund:** Hängt ein anderes Programm während eines Wechsels dauernd Zeilen an, ging eine von 110 verloren, obwohl der Wechsel gelang. `src/main/adapters/node-files/write.ts` ist gleich wie in `main`.
- **Nicht geprüft:** Windows, macOS, gebautes Paket, Ende bei laufender Session oder ungespeicherter Datei, Kern ohne Anzeige, HTTP und stdio-MCP, Zugriff „Aus“.

## App

Linux, Dev-App unter Xvfb, Maus und Tastatur, Beispielprojekt, Deutsch und Englisch, 1200 und 720 px.

- **Trägt:** Board anlegen, ziehen und von außen ändern, ohne Verlust, auch nicht am offenen Entwurf. Freigaben erteilen, ablehnen, entziehen: jede Stufe mit der Kommandozeile gegengeprüft, wirkt sofort, steht als Wort da. Vertrauen entziehen fragt bei Ungespeichertem. Notstopp und Stoppen beenden den nachgebauten Lauf, die Pause gilt nach dem Neustart weiter. Vier Arten beschädigter Akten bleiben sichtbar, alle Dateien bytegleich. Quiz-Antworten überstehen Seitenwechsel und Neustart. 14 Seiten ohne Fehler in der Konsole.
- **Trägt nicht ganz:** Pull-Request-Akten, siehe REL-146 und REL-147.
- **Hell und dunkel:** Die App ist immer dunkel; hell gibt es nur als Lesethema für Dateien, das wurde nicht angesehen.
- **Zwischenfall:** Bei den ersten zwei Starten fand die App trotz Vorkehrung für etwa eine Minute das echte `claude` der Prüfmaschine, mit leerem Profil und ohne Anmeldung. Eine Session ist nicht nachzuweisen, Sessions des Nutzers waren nicht betroffen. Das Startskript setzt den Nachbau jetzt auch für die Login-Shell und bricht sonst ab.
- **Nicht geprüft:** Windows, macOS, gebautes Paket, echte Anbieter, Azure DevOps mit Verbindung, mehrere Fenster, Handy, nicht jeder Dialog auf Englisch oder schmal.

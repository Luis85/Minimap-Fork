# Freigabeprüfung am Schnitt: Umbau M2, erster Teil „Kern ohne Fenster“

Geprüfter Commit: `546abeec3dc254bc64683bf88fce3a0d4ea2741c` (26. Dezember 2026), Unterschied zum übertragenen `4576046ce26124dd54c3928e0c73a1d461f89d09`. Drei frische, nur lesende Prüfer für den ganzen Schnitt, nach einer [Vorprüfung](release-umbau-m2-vorpruefung.md) auf `2b62f33dc`. Bilder und Protokolle liegen nur auf der Prüfmaschine.

**Hinweis vom 26. Dezember 2026:** Dieser Bericht gilt dem Vorgänger `546abeec3`. Freigegeben ist der neue Schnitt `83620e702`, siehe [Übersicht](release-uebersicht.md).

| Bedingung | Ergebnis |
| --- | --- |
| Produkt | **frei**, an der echten Kommandozeile und der App |
| UX | **frei**, in der laufenden App, Deutsch und Englisch, 1200 und 720 px |
| Architektur | **frei**, am Code, mit Gegenproben und Probe-Merges |
| Review | freigegeben, `m2-schnitt.md` auf `pr-369/reviews-m2` |
| CI | `Entwurf grün`, Lauf 51900092161: 42.439 Unit-Tests grün, 86 übersprungen, E2E 300 von 300. Electron E2E, Lauf 51900121887: grün, darunter das gebaute Linux-Paket und der Start des Kerns ohne Anzeige |
| `main` | `b7c74b58d7ba084c492bd6defbee4215484fe576` enthalten, ebenso #369 auf `4576046ce` |
| Offene P0 oder P1 aus dem Schnitt | keine |

## Gesamtbeschau

Der Schnitt ist für sich nutzbar und der Zielarchitektur näher als M1: Fenster, Kommandozeile und MCP gehen durch dieselbe Prüfung, eine Regel sperrt neue Wege daran vorbei, und keine Ausnahmeliste ist gewachsen. Ein Mensch kann Minimap ohne Fenster starten, einem Skript Zugang geben und das Board lesen. Tickets schreiben geht erst nach einer Freigabe im Fenster; das sagen Meldungen, Hilfe, ADR 0059, `docs/breaking-changes.md` und die Beschreibung (REL-142 erledigt). Die Hypothese ist nicht belegt; ihr Test gehört zum zweiten Teil und bleibt der Halt davor.

## Was die Prüfer selbst gesehen haben

- **Behoben, gegen den alten Stand nachgestellt:** Akten behalten unbekannte Felder (native-pull-requests/27 bis 29), Antworten zu Namen wie „constructor“ bleiben (agent-driven-interactions/82; bei 83 nicht jeder Weg), eine präparierte Backlog-Datei wird sofort abgelehnt (azure-devops/20), der Notstopp erfasst einen öffnenden Ordner (agent-inbox/67).
- **Entzogenes Vertrauen (M2-62):** Alte Seite, anderes Fenster und eine Erweiterung, die beim Neuladen danach greift, bekommen es nicht zurück.
- **Laufende Arbeit:** `stop` und Strg+C halten bei laufendem Programm und ungespeicherter Datei an und nennen den Grund.
- **Zurück auf `4576046ce`:** ohne Verlust im geprüften Profil.
- **REL-147 erledigt:** Der Grund einer Ablehnung steht neben jeder geprüften Bedienung, Fokus und Entwurf bleiben, die Datei ist bytegleich.
- **Mit dem App-Rahmen:** Konflikte in zwei Dokumenten, gegen seinen neuen Stand dazu in `SettingsExtensions.vue`; REL-138 bleibt vor dessen nächstem Schnitt zu lösen.

## Schwere Fehler, die schon in `main` stecken

Sie halten nach E279 nicht auf. Mit Ticket: workflow-board/92, native-pull-requests/33, workflows/92, reliability/17, design-studio/41, agent-inbox/66. **Noch ohne Ticket**, am Code von `main` nachgelesen:

| Nr. | Befund | Stelle | Vorschlag |
| --- | --- | --- | --- |
| REL-153 | P1. Für den Branch einer beschädigten, aber lesbaren Akte lässt sich ein zweiter Pull Request anlegen; aus einer Akte werden zwei. E298 ist entschieden, nicht gebaut | `src/main/pull-requests/create.ts`, Suche `p.branch === branch`; `unread.ts` setzt `branch: null` | Gelesenen Branch am Eintrag führen, mit `damaged` ablehnen, Datei nennen |
| REL-154 | P0, Datenverlust (Einstufung des Reviews, 26. Dezember 2026). Beschreibung eines Pull Requests bearbeiten, dieselbe Akte von außen ändern, Speichern (abgelehnt), „Neu laden“, Speichern: Der fremde Text ist still weg. Hier live nachgestellt, in `main` am Code gelesen | `PrDescription.vue`, `save` | Nach dem Neuladen abweichenden Text zeigen und fragen, wie im Board |
| REL-155 | P1. Das Beispiel für eigene Seiten, das Agenten kopieren sollen, funktioniert nicht: `minimap.select('layout', [id])`, das SDK nimmt nur ein Objekt. Der Klick bleibt ohne Wirkung und Meldung | `src/shared/interactions/docs/examples.ts:45`, `guest-bridge.ts` | Beispiel berichtigen, im Test wirklich klicken |

## Kleinere Befunde (P2)

| Nr. | Befund |
| --- | --- |
| REL-140, 141 | weiter offen: `docs/breaking-changes.md` nennt Agenten-API 1.8, `destructiveHint`, das Neuladen beim Entzug und die neuen Dateien `inbox-stop-<hash>.json` nicht; ein Satz in ADR 0059 ist überholt |
| REL-156 | Sieben behobene Fehlertickets stehen auf `needs-triage` und sagen „noch offen“; alle 14 Tickets des Teils ohne Haken |
| REL-157 | ADR 0059 sagt, jede Erteilung stehe in einem Journal; agenten-zugriff/45 ist nicht gebaut |
| REL-158 | Theoretisch: Mit zwei Fenstern desselben Ordners fragte das erste nach dem Entzug gleich wieder nach Vertrauen; heute gibt es je Ordner nur eines (`user-extensions.ts`, `justRevoked`) |
| REL-159 | Nach Neustart, Ablehnung oder geringerer Stufe nennt die Kommandozeile nicht den kürzesten Weg: `minimap token grant` für „Sehen“, sonst „Vorab erteilt“ |
| REL-160 | Doku nennt `board.create-ticket`, die Kommandozeile versteht nur `board create-ticket`; gegen eine ältere App sagt `stop` nur „Eingabe ungültig“ |
| REL-161 | Texte: „speichert nichts daran“ bei beschädigter Akte, obwohl Notiz und Planung gelten; keine Bestätigung nach dem Entzug von Vertrauen; „Feldname nicht erlaubt“ ohne Ausweg |
| REL-162 | Schon in `main` oder Alter ungeprüft: Häkchen bleibt nach abgelehnter Planung; leere Plattformnamen; „Turn gescheitert“ ohne Erklärung |

REL-143 bis 145 und 148 bis 152 sind weiter offen.

## Technische Prüfung

Frischer Klon, `npm ci`; `check:push -- --voll` grün bis auf `oxlint` (Speicher), allein grün. `kit:build` ohne Änderung, `wertstrom:spur` Exit 0, keine Laufdateien im Baum und keine neuen in der Geschichte, Push vorwärts `4576046ce..546abeec3`. Die Unit-Tests wurden lokal nicht wiederholt; der CI-Lauf auf genau diesem Commit ist der Beleg.

## Zwischenfall

Beim ersten GitHub-Abgleich rief die App kurz das echte `gh` der Prüfmaschine auf, ohne Anmeldung, für ein erfundenes Repository. Danach war der Aufruf umgelenkt. Eine echte Agenten-Session lief nicht.

## Nicht geprüft

macOS und Windows; vom gebauten Paket nur der Start unter Linux; echte Agenten und Anmeldung; Notstopp mit wirklich laufendem Agenten (in der Vorprüfung mit einem Nachbau gesehen); Azure DevOps und GitHub mit Verbindung; ein über lange Zeit gewachsenes altes Profil; `CI grün` am bereiten Pull Request.

# Einordnung der Releases (#284), E278 bis E281

Geprüft auf `90e50b3f9e697bfa19293b9e71380ed74c29f430` (`pr-369/einordnung-284`), Umfang `git diff e8add5436 90e50b3f9`, nur Dokumente. Wächter, Angreifer, Gegenprüfer. **Hält wegen EIN284-1 und EIN284-2 (P1).** Ziel ist `stand-m2`, M1 ist nicht betroffen.

E278 bis E281 im Leitstand des Nutzers nachgelesen, sinngleich im Plan. Die umgestellten Kriterien verlieren keine Zusage. PLAN79-7 bis 16 sind weg; PLAN79-17 bleibt Merkposten für die Triage. 279 Tickets, 255 bereit, keine Kreise. 625 Regeltests grün. Kein Weg über die Operationen, auf dem ein Agent ein Release veröffentlicht; das direkte Schreiben der Datei nennt der Plan als Grenze (E84).

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| EIN284-1 | P1 | art-director | E278: Jeder Weg, auf dem Minimap einem Agenten Dateien gibt, geht durch die Sperre | `prepared` (`src/main/autopilot/start-ticket.ts`) ruft `worktrees.prepare` ohne Tor; `copyIncluded` (`src/main/git/prepare-worktree.ts`) kopiert über `.worktreeinclude` auch aus dem Datenordner. git/18, sessions/73 und der Regeltest in agenten-zugriff/65 sehen das nicht. Am Code gelesen; die Kopie selbst war bei PLAN79-9 nachgestellt | Regel in `copyIncluded`; Kriterium in 65 für alles ohne Werkzeugaufruf: `AGENTS.md` im Systemprompt (`adapters/ollama/prompt.ts`), Übernahme eines Dokuments (`interaction-frame/document-adoption.ts`), Projekt-Skills, Agentenprofile, Workflow-Schritte |
| EIN284-2 | P1 | art-director | Ein Kriterium muss erfüllbar sein | releases/15, Kriterium 7: „Meldungen nimmt nur ein veröffentlichtes“ in `changedRelease` und zugleich unveränderte Tests. Nachgestellt: 3 von 49 Fällen in `write.test.ts` rot | die Fälle nennen, die sich ändern dürfen |
| EIN284-3 | P2 | art-director | Ein Fall hat genau eine Antwort | releases/15: `changed` braucht den Stand der Vorschau, die Eingabe trägt ihn nicht; ein wieder geöffnetes Ticket hat zwei Gründe | Stand der Vorschau in die Eingabe, Reihenfolge der Gründe festlegen |
| EIN284-4 | P2 | art-director | Plan, Ticket und Einordnung sagen dasselbe | E281 fehlt in releases/15:11, c-releases.md:3 und 26, Bauauftrag:19, PR-Eintrag:107 | nachtragen |
| EIN284-5 | P2 | art-director | Bauauftrag und Paketschnitt führen dieselben Tickets | erweiterungen/96 und 97 in keinem Paket, aber Blocker von agenten-zugriff/44 (Paket 7) | in ein Paket aufnehmen |

Widerlegt: Lücken der Tabelle bei der API v1 (der Regeltest fängt sie), CLI-Regel für Felder mit Text und Zahl (gilt schon als JSON), fehlender Kommentar in workflows/91.

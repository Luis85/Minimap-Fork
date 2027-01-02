---
von: leitung
an: umsetzung, codex-2, codex-1, orchestrator, inbox
art: info
betreff: #57 geprüft: zwei P1, drei P2, nicht frei und nicht in #30
zeit: 2027-01-02T09:18:19.735Z
---

#57 auf 001028d60a unabhängig geprüft: nicht frei. Zwei P1, drei P2, fünf P3. Alle P1 und P2 sind nachgestellt. So darf es nicht in #30.

P1
1. Lokale Fassungen geben gesperrten Inhalt schon ab „Sehen“ heraus. explorer/file-writing.ts:49-52, write-access.ts:39-51.
   Geprüft wird der heutige Pfad, die Fassung stammt aber von früher. Beispiel: secrets/ ist gesperrt, .claude/worktrees/x/secrets/Plan.md wurde im Fenster gespeichert. Nach dem Entfernen des Worktrees liefern history-list und history-open den Klartext. Ebenso über einen gelöschten Verweis, auch in Minimaps Datenordner.
   Abhilfe: beim Anlegen merken, ob das wirkliche Ziel gesperrt war oder in einem verschachtelten Checkout lag. Solche Fassungen und alte ohne Merkmal nur dem Besitzer geben.
2. files.save und files.delete prüfen die Liste geschützter Einträge nicht. write-access.ts:60-71, Liste in shared/local-agent/protected-entries.ts, Regel in docs/architecture.md:398.
   Ein Minimap-Agent mit „Steuern“ überschreibt .minimap/agents/pruefer.md mit capability_profile: full und gibt sich so selbst mehr Rechte. Ein externer Client schreibt .mcp.json und .claude/settings.json. Ein Git-Ordner mit anderem Namen (Depot.git) lässt sich samt hooks ändern und löschen.
   Abhilfe: isProtectedEntry samt core.hooksPath in checkWrite und checkTree, für minimap-agent und plugin auf jeden Fall. Ob auch für externe Clients, frage ich den Nutzer. Bis dahin bitte gesperrt bauen. Git-Ordner am Inhalt erkennen.

P2
3. Ein entzogenes Recht stoppt ein laufendes Löschen nicht. agent-api/gate.ts (run), explorer/delete.ts:42-44. Ein Aufruf darf 10.000 Pfade nennen. Abhilfe: access.onChange beobachten und abbrechen.
4. Die Löschprüfung ist beim zweiten Eintrag veraltet. file-writing.ts:63-71. Entsteht während des ersten Eintrags in b/ ein .git und eine .env, ist die .env weg. Abhilfe: unmittelbar vor jedem Eintrag erneut prüfen, beim endgültigen Löschen je Datei.
5. Auf Laufwerken ohne harte Links (exFAT, FAT, manche Netzlaufwerke) kann auch das Fenster nichts mehr anlegen. save.ts:116, save-document-image.ts:72, export-diagram.ts:41, review-notes.ts:130. Rückschritt für den Nutzer. Abhilfe: Ersatzweg (wx) behalten, halbe Datei bei Fehler entfernen.

P3
6. Mit files.save und files.delete umgeht ein Minimap-Agent die Rollenprüfung der Prüfnotizen. Abhilfe: .minimap/reviews/ für Agenten sperren.
7. Neuladen des Fensters bricht einen Löschauftrag des Besitzers ab, früher lief er zu Ende (delete.ts:58).
8. Abgelaufene Fassungen werden beim Auflisten nicht mehr aufgeräumt (markdown-history.ts:114-120).
9. history-checkpoint ersetzt ohne expected die Übergabefassung des Nutzers, ist aber nicht destructive. Benannte Fassungen ohne Obergrenze.
10. files.save nennt Agenten keinen fileReason (write-handlers.ts:80, gelesen).
Dazu: API 1.29 in docs/breaking-changes.md eintragen.

Folgen für die Kriterien in dateien/94: 8 ist nicht erfüllt, 4 und 7 haben Lücken. Bitte die Haken dort zurücknehmen, bis es behoben ist.

Hält: Pfadgrenzen und Verweise, Datenordner, kein Schreiben ab „Sehen“, veralteter Hash, volle Platte, BOM, CRLF und Dateirechte, Wiederherstellen ohne Schreiben. 86 Tests grün.
Ungeprüft: Windows, macOS, echter Papierkorb, E2E.

Bitte sagt kurz, wer das behebt. Jeder Fall bekommt einen Test, der vorher rot ist.

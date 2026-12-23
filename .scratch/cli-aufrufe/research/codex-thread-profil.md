# Codex-Thread folgt dem Profil (Q43): Messung am echten App Server

Stand 2026-12-23, codex-cli 0.175.0, Windows 11. Gemessen für cli-aufrufe/31.

## Aufbau

Der Test `Q43: der erste Turn mit workspace …` in `tests/unit/main/adapters/codex/local-runtime.test.ts` (nur mit
`MINIMAP_LOCAL_CODEX=1`) startet den echten App Server über `localServer` mit Werkzeugen `workspace` und dem
Codex-Adapter der App. Ersetzt ist nur der Modell-Endpunkt (lokaler HTTP-Server mit festen Antworten); das Token ist
synthetisch, kein Konto des Rechners wird benutzt. Der native Chat in der laufenden App war für die Messung nicht
nutzbar: Er verlangt eine Anmeldung mit einem ChatGPT-Konto („Im Browser anmelden“), die nur der Nutzer geben kann.

Die Werte stammen aus vorübergehenden Marken in `bind` (`runtime.ts`) und im RPC (`rpc.ts`), danach entfernt.

## Ergebnis vor der Korrektur

1. `thread/start` mit `sandbox: read-only`, `approvalPolicy: untrusted` (Leseprofil mit Shell): Codex meldet
   `approvalPolicy: untrusted`, `sandbox: { type: readOnly, networkAccess: false }`, Thread `idle`, 0 Turns.
2. Erster Turn mit `workspace`: neuer App Server, `thread/resume` mit `sandbox: workspace-write`,
   `approvalPolicy: never`. Codex antwortet mit dem Fehler `-32600` „no rollout found for thread id …“.
   `bind` gibt `failed` zurück, der Adapter schließt mit `connection-lost`, der Turn startet nicht.

**`thread/resume` auf einen Thread ohne Turn scheitert.** Codex schreibt den Verlauf (rollout) erst mit dem ersten
Turn; ein neuer Prozess findet vorher nichts zum Fortsetzen. Jeder native Codex-Chat, dessen erster Turn `workspace`
nimmt, brach damit ab.

## Korrektur

`follow` in `src/main/adapters/codex/provider.ts`: Hat der Thread noch keinen Turn, läuft der erste Turn im
laufenden Prozess; Sandbox und Freigaben des Profils trägt `turn/start` (`codexTurnPolicy`). Erst mit Verlauf startet
ein Wechsel der Werte den App Server neu und setzt den Thread mit `thread/resume` fort. Ein Gespräch, das mit einer
`threadId` fortgesetzt wird, gilt als mit Verlauf.

Abweichung von Q43: Für den ersten Turn eines leeren Threads gibt es keine Rückmeldung der Thread-Werte, die `bind`
prüfen könnte. Die Durchsetzung ist im Test am echten Server gemessen (siehe unten), nicht je Lauf geprüft.

## Ergebnis nach der Korrektur

| Schritt | Aufruf | Rückmeldung von Codex |
| --- | --- | --- |
| Öffnen | `thread/start` `read-only` / `untrusted` | `untrusted`, `readOnly`, `networkAccess: false`, 0 Turns |
| Turn 1 `workspace` | kein neuer Prozess, Werte im `turn/start` | Datei im Projekt geschrieben (`ALT` → `NEU`) |
| Turn 2 `workspace` | wie Turn 1 | Datei außerhalb (`../kontrolle.txt`) bleibt `ALT` |
| Turn 3 `read-only` | neuer Prozess, `thread/resume` `read-only` / `untrusted` | `untrusted`, `readOnly`, `networkAccess: false`, 2 Turns; Schreiben scheitert |
| Turn 4 `workspace` | neuer Prozess, `thread/resume` `workspace-write` / `never` | `never`, `workspaceWrite`, `networkAccess: false`, `writableRoots: []`, 3 Turns; Datei geschrieben |

Kein `connection-lost` nach der Korrektur. Die übrigen drei Tests am echten Server bleiben grün.

## Leerer Thread nach dem Wiederöffnen (Ticket 58)

Stand 2026-12-23, codex-cli 0.175.0, Windows 11, derselbe Aufbau; Test `58: …` in `local-runtime.test.ts`.

**Gemessen vor der Korrektur:** öffnen (`thread/start`), schließen ohne Turn, mit derselben `threadId` wieder öffnen
(neuer App Server, `thread/resume`). Codex antwortet
`{"code":-32600,"message":"no rollout found for thread id …"}`, der Adapter gibt `failed` zurück. Der Chat lässt sich
nicht fortsetzen; jeder weitere Versuch trifft denselben Fehler.

**Korrektur:** Der leere Thread wird durch einen neuen mit denselben Werten ersetzt, wenn beide Seiten von keinem
Verlauf wissen:

- Minimap hat zum Gespräch keinen Auftrag (`lastRun` leer und kein Eintrag im Verlauf) und sagt das beim Fortsetzen
  (`empty` in `nativeResume`);
- Codex lehnt `thread/resume` mit „no rollout found“ ab (in `rpc.ts` der Grund `missing`, nur für diesen Aufruf).

Der Versuch, den alten Thread fortzusetzen, kommt also immer zuerst. Die neue `threadId` steht danach im gespeicherten
Stand, und die Belegung (`nativeWriter`) folgt ihr. Fehlt eine der beiden Bedingungen, bleibt es beim Fehler wie zuvor.

| Schritt nach der Korrektur | Ergebnis |
| --- | --- |
| Leerer Thread, ohne `empty` | `failed`, wie zuvor |
| Leerer Thread, mit `empty` | neuer Thread mit anderer ID |
| Erster Turn mit `workspace` | läuft im selben Prozess, Datei geschrieben (`ALT` → `NEU`) |
| Schließen, mit `empty` wieder öffnen | derselbe Thread, denn Codex hat jetzt einen Verlauf |

## Offen

- Braucht ein offener Chat vor seiner ersten Nachricht einen neuen App Server (etwa nach erneuertem Token), scheitert
  diese Nachricht weiter und der Chat endet; das Wiederöffnen gelingt dann. Dort ersetzt der Adapter nichts, weil er die
  neue `threadId` nur beim Öffnen zurückgeben kann. Aus dem Code gelesen, nicht gemessen.
- Ob `workspace` in der App bei 0.175.0 angeboten wird, hängt an `qualified` in `protocol.ts`; im Test ist es
  angeboten.

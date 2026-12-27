---
stage: verify
---

# 44: Was nur der Mensch auslöst: Abweisung am Tor

**What to build:** Das Tor nimmt eine Operation mit dem Merkmal „nur der Mensch“ nur von `owner` an und weist sie für jeden anderen Aufrufer mit einem geschlossenen Grund ab, gleich mit welcher Stufe.

**Type:** task

**Blocked by:** 43, 40, 35, 39, 45, erweiterungen/96, erweiterungen/97

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 85, 87, 107

**Anforderungen:** A3, A4, A23

Baut auf Pull Request #351 auf: Die Frage „wer darf überhaupt“ steht dort schon für `callers: 'own-runs'` (`open` in `src/main/agent-api/gate.ts`, vor Eingabe und Register), und `available` nutzt dieselbe Funktion. Dieses Ticket erweitert beide, statt einen zweiten Weg zu bauen. Die Operationen dieses Tickets stehen im Katalog des Kerns (E146). Geteilte Dateien: `gate.ts` mit 38 und 43; `src/shared/agent-api/kernel-operations.ts`, `src/main/agent-api/handlers.ts` und die Zeile `AGENT_API_VERSION` in `src/shared/agent-api/define-operation.ts` (nach #351 `1.3`; eine neue Operation erhöht die Nebennummer) mit 34, 39, 42, 45 und workflow-board/67. Reihenfolge der Schreiber an diesen Dateien, als Blocker gesetzt: 34, 39, workflow-board/67, 45, 44, 42.

**Wartet auf:** Pull Request #351 in `main` (E109, E143)

## Abnahmekriterien

- [x] Ein Aufrufer der Art `minimap-agent` oder `external` bekommt für eine Operation mit Merkmal einen eigenen geschlossenen Grund, auch mit der Stufe `control`. Der Grund ist ein allgemeiner Grund des Tors (`AGENT_API_REASONS`, mit Klasse und Wort in beiden Sprachen). Das Tor gibt ihn ohne Anfrage an den Nutzer, an der Stelle, an der es seit Pull Request #351 Operationen nur für eigene Läufe mit `no-access` abweist.
  - Prüfung: critical · Test je Art und Stufe; Test: im Register ist danach keine Anfrage offen · manual
  - Beleg: test · `human-only.test.ts`: je Art und Stufe `human-only`, im Register keine Anfrage · ccd8cab4
- [x] Zugriff erteilen, eine Stufe heben, Client-Tokens anlegen und widerrufen sind Operationen mit Merkmal; das Fenster ruft sie durch das Tor, die alten Routen entfallen oder zeigen darauf.
  - Prüfung: standard · Bestehende Tests der Karte im Fenster und der Token-Verwaltung laufen · manual
  - Beleg: test · `client-tokens.test.ts`, `access-writer.test.ts`, `erteilen-nur-am-tor.test.ts` bestanden · ccd8cab4
- [x] `gate.available` nennt Operationen mit Merkmal nur einem Aufrufer der Art `owner`; daraus folgen `tools/list`, der Rahmen `list` der Tür, die Hilfe der CLI und `catalog.list`.
  - Prüfung: standard · Test mit `owner` und `external` an `gate.available` und über `catalog.list` · manual
  - Beleg: test · `human-only.test.ts` und `catalog-handlers.test.ts`: nur `owner` sieht sie · ccd8cab4
- [x] Die Befehle `minimap token …` und `minimap stop` bleiben die benannte Ausnahme: Sie laufen an der Tür, nicht durch das Tor, und nur an einem interaktiven Terminal (A3).
  - Prüfung: review · Test: derselbe Befehl ohne interaktives Terminal wird abgewiesen · manual
  - Beleg: test · `minimap-token.test.ts`, `minimap-stop.test.ts` und `face-parity.test.ts` bestanden · ccd8cab4

## Comments

- 2026-12-26 (Bau, auf `workflow-board-76` mit 45, 46, 47, 54, 65):
  - **Schon vorher erfüllt:** Kriterium 4 ganz: `minimap token …` und `minimap stop` laufen als eigene Rahmen der Tür und nur am Terminal (33, 35; `minimap-token.test.ts`, `minimap-stop.test.ts`, Regel in `face-parity.test.ts`). Aus 45 gab es `callers: 'human'` mit `access.journal`, dessen Handler selbst abwies, mit `no-access`.
  - **Grund:** `human-only`, Klasse `access` (Exitcode 3), an derselben Stelle wie die Abweisung für eigene Läufe. Ein beendetes Token je Session bekommt weiter `access-revoked`, ein widerrufenes Client-Token `no-caller`: Das Tor erkennt dann niemanden. Ein beendeter Zugriff mit gültigem Token bekommt `human-only`.
  - **Operationen:** `access.grant`, `access.pre-grant` (auch heben, senken und „Aus“), `client-tokens.create`, `client-tokens.revoke`. `AGENT_API_VERSION` bleibt 1.8, der Satz oben dazu ist überholt.
  - **Alte Routen zeigen auf das Tor:** Die Einträge `agent-access.grant`, `agent-access.set-pre-grant`, `client-tokens.create` und `client-tokens.revoke` behalten Kanal und Antwort, ihre Route fragt das Tor. So laufen die Tests der Karte und der Token-Verwaltung unverändert. Ablehnen, „Beenden“, „Alle beenden“ und die Listen gehen weiter direkt an das Register: Sie geben nichts, und das Ticket nennt sie nicht.
  - **Allgemeiner Kanal der Einstellungen geschlossen:** `settings.set` setzte `agentApiAccess` am Tor vorbei, in jedem Ordner, auch aus einer Erweiterung im Fenster; ins Journal kam es. Der Vertrag nimmt den Schlüssel nicht mehr an, kein Teil der Oberfläche nutzte ihn dort. Geänderte Erwartungen aus 45: der Fall „der allgemeine Kanal“ erwartet jetzt nichts statt einer Zeile, der Fall ohne schreibbares Journal über diesen Kanal entfällt, und die zwei Fälle „hebt und beendet zugleich“ stehen mit denselben Erwartungen am Schreiber selbst (`access-writer.test.ts`). Dort steht auch der Fall zu M2-81, in dem „Steuern“ nach „Beenden“ wieder in der Einstellung steht: Über `settings.set` kommt es dorthin nicht mehr.
  - **Weiter wahr:** Eine Erweiterung im Fenster, der der Nutzer vertraut, zählt als `owner` und kann im Ordner des Fensters erteilen und Tokens anlegen (E86).
  - **Hilfe der CLI:** Antwortet keine App, lässt die Übersicht diese Operationen selbst weg. `minimap access grant --help` zeigt weiter seinen Text aus dem Programm.
  - **Belege:** `tests/unit/main/agent-api/human-only.test.ts` (je Art und Stufe, Token, Eingabe, Register), `tests/unit/main/app/human-only.test.ts` (Klartext an keinem Ort, Schalter aus, CLI), `tests/lint/erteilen-nur-am-tor.test.ts`. Zehn gezielte Eingriffe ließen jeweils einen Fall scheitern. E2E unter Linux: 75 Fälle grün (die Specs ohne Fenster, Jobs 05 und 16, `vorschlag-einschalten`).

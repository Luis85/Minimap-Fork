# 10: Harness-Laufzeit als Port über den heutigen Adaptern

**What to build:** Ein Port „Harness-Laufzeit“ führt jeden Lauf einer nativen Session aus dem Composer: Er startet und beendet den Lauf über den heutigen Adapter, hält ihn im Session-Register und meldet Zustand und Zeitleiste als Ereignisse.

**Type:** task

**Blocked by:** sessions/69

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 25, 26, 27, 46, 54

**Anforderungen:** A6, A7, A17

Naht: `NativeAgentProvider` und `src/main/sessions/native-sessions.ts`. agent-harness/03 (Katalog der Laufereignisse) und 04 (gemeinsame Bausteine) sind gebaut; der Port nutzt beide.

## Abnahmekriterien

- [ ] Eine native Session aus dem Composer läuft über den Port, für `claude -p`, `codex app-server` und Ollama; das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · Bestehende E2E der nativen Sessions laufen; die betroffenen E2E-Journeys · manual
- [ ] Jedes Backend nennt seine Fähigkeiten als Daten (System-Prompt setzbar, Freigaben, Unterbrechen mit neuer Nachricht, Eingriff vor jedem Modellaufruf); der Harness fragt die Fähigkeit ab, statt den Anbieter zu kennen.
  - Prüfung: standard · Unit-Test je Backend gegen die Fakes unter `tests/fakes/` · manual
- [ ] Für jedes Backend gilt das Minimum aus A17: starten und beenden, der eine MCP-Server mit Token der Session, eine Zeitgrenze, Zustand und Zeitleiste als Ereignisse.
  - Prüfung: critical · Konformitätstest, den jedes Backend besteht · manual
- [ ] Der Harness verändert keine Konfiguration und setzt keinen Hook in einem Werkzeug eines Herstellers (ADR `0028-eigene-eintraege-in-projektdateien-von-agenten`).
  - Prüfung: critical · Test: Nach einem Lauf sind die Konfigurationsdateien der Anbieter im Testprofil unverändert · manual
- [x] `GLOSSARY.md` nennt „Agenten-Laufzeit“ und „Harness-Laufzeit“ als interne Begriffe (E54).
  - Prüfung: standard · Einträge im Glossar · manual
  - Beleg: review · GLOSSARY.md, beide internen Begriffe · a377e81db9

## Comments

Teillieferung a377e81db9. tests/unit/main/sessions/harness-runtime.test.ts prüft drei Anbieter mit Ersatzteilen, parallelen Start und Abbruch an der Frist. Ohne vorgegebene Frist gelten 24 Stunden und zwei Sekunden zum Beenden. Ausstehend sind der Livevergleich aller Anbieter, der Nachweis der MCP-Bindung und der Vergleich der Konfigurationsdateien. Begriffe in GLOSSARY.md ergänzt.

Offene Frage an den Nutzer: Soll die Frist für den gesamten Lauf bei 24 Stunden bleiben?

- 2026-12-28, vom Solution Architekt an `5cb9607a57` gelesen, nichts ausgeführt: Der Harness startet jeden Lauf, die Ereignisse gehen aber vom Adapter direkt an `native-conversation.ts` (`receive`); `harnessRuntime` sieht nur den Zustandswechsel. Der Plan gibt die Zeitleiste dem Harness, und Schritte zählen, Schwärzen und Auswerten brauchen dieselbe Stelle. Vorschlag: die Ereignisse im offenen ersten Teil dieses Tickets durch den Harness führen, bevor 15 und 17 übernommen werden, mit einem Vergleich, dass jedes Ereignis genau einmal und in derselben Folge ankommt. Nicht vor dem ersten Release. Zu klären ist, ob 17 das schon löst.

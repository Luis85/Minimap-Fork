# 76: Eigene Kennung je Agent am Tor

**What to build:** Jeder Agent ruft das Tor mit der `id` aus seinem Profil; der mitgelieferte Agent heißt `assistant`, und Sessions ohne eigene Wahl gehören dem Standardagenten `minimap`.

**Type:** task

**Blocked by:** 75, agenten-zugriff/22

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 34, 89, 376, 380

**Anforderungen:** A16, A22

Heute: `SESSION_AGENT_ID` in `src/shared/agent-api/caller-tokens.ts`; `minimapAgentCaller` in `src/main/agent-api/callers.ts` ist vorbereitet.

## Abnahmekriterien

- [ ] Ein Lauf eines Agenten bekommt ein Token mit seiner Kennung; ein Zugriff, der einem Agenten erteilt ist, gilt nicht für einen anderen.
  - Prüfung: critical · Test mit zwei Agenten in einer Umgebung · manual
- [ ] Der mitgelieferte Agent trägt die Kennung `assistant` und den Anzeigenamen „Minimap-Agent“ und erbt keine Erteilung von `minimap` (E89, E380).
  - Prüfung: critical · Test: Erteilung für `minimap`, Aufruf als `assistant` wird abgewiesen · manual
- [ ] Sessions ohne eigene Wahl laufen unverändert unter dem Standardagenten `minimap` (E376).
  - Prüfung: standard · Bestehende Tests der Tokens je Session laufen · manual
- [ ] Oberfläche und Prompttexte nennen alle Agenten, die Minimap ausführt, „Agenten“ (en „Agents“) und Programme von außen „Fremde Programme“ (en „Outside programs“): `src/shared/i18n/*/agent-access.ts` und `workflow/prompt-texts.ts` (E380). Die Art `minimap-agent` am Tor bleibt.
  - Prüfung: review · Texte im Diff; Suche nach „Minimap-Agenten“ in den Katalogen · manual

## Comments

- 2026-12-28: E370 widerspricht „Sessions ohne Agenten laufen unverändert unter `minimap`“: Jede Session hat einen Agenten, ohne Wahl den mitgelieferten. Dieser eine Punkt wartet auf den Nutzer (als wer rufen sie, was wird aus bestehenden Erteilungen); der Rest geht weiter.
- 2026-12-28, geklärt (E376): `minimap` ist selbst der Standardagent. „Laufen unverändert unter `minimap`“ gilt, nur die Begründung ändert sich: Die Session hat einen Agenten, eben `minimap`. Der Punkt kann gebaut werden.
- 2026-12-28 (Schnitt zu Paket 20): Anzeigename und Wörter nach E380 angepasst. Das Feld am Eintrag der Session baut sessions/120, die Anmeldung fremder Programme sessions/123. „Outside programs“ folgt „Outside session“ im Glossar; der UX Designer bestätigt es.

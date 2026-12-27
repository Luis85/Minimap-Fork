# 76: Eigene Kennung je Agent am Tor

**What to build:** Jeder Agent ruft das Tor mit der `id` aus seinem Profil; der mitgelieferte Agent heißt `assistant`, und Sessions ohne Agenten bleiben `minimap`.

**Type:** task

**Blocked by:** 75, agenten-zugriff/22

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 34, 89

**Anforderungen:** A16, A22

Heute: `SESSION_AGENT_ID` in `src/shared/agent-api/caller-tokens.ts`; `minimapAgentCaller` in `src/main/agent-api/callers.ts` ist vorbereitet.

## Abnahmekriterien

- [ ] Ein Lauf eines Agenten bekommt ein Token mit seiner Kennung; ein Zugriff, der einem Agenten erteilt ist, gilt nicht für einen anderen.
  - Prüfung: critical · Test mit zwei Agenten in einer Umgebung · manual
- [ ] Der mitgelieferte Agent trägt die Kennung `assistant` und den Anzeigenamen „Minimap“ und erbt keine Erteilung von `minimap` (E89).
  - Prüfung: critical · Test: Erteilung für `minimap`, Aufruf als `assistant` wird abgewiesen · manual
- [ ] Sessions ohne Agenten laufen unverändert unter `minimap`.
  - Prüfung: standard · Bestehende Tests der Tokens je Session laufen · manual

## Comments

### 27.12.2026 · Getrennte Zugriffe im selben Ordner

- `dc5d4673b2` verwendet die bereits vorhandenen Wege über `tokenOfAgent` und `minimapAgentCaller`. Beide und die Auswahl der Voraberteilungen weisen die für gewöhnliche Sessions reservierte Profilkennung `minimap` ab. Beim Einlesen wird keine Projektdatei umbenannt.
- Der mitgelieferte Agent heißt in der Verwaltung „Minimap“. Sein Token und sein Mini-Brain tragen `assistant`. Die Erteilungsanzeige nennt wie bisher die Kennung, denn ein gleichnamiges Projektprofil kann die Adresse belegen.
- Linux, 58 Tests in `app/minimap-agents-parts.test.ts`, `app/access-parts.test.ts`, `agent-api/callers.test.ts` und `agent-api/callers-session-tokens.test.ts` bestanden. Im selben Ordner darf bei einer Erteilung nur für `minimap` allein der gewöhnliche Chat `view.capture` ausführen. Nach einer Erteilung für `assistant` bleibt `reviewer` ausgeschlossen. Auch das Ende des Tokens nach dem Gedanken ist geprüft. Aktivierung und Umstellung der Voraberteilungen folgen in /77.

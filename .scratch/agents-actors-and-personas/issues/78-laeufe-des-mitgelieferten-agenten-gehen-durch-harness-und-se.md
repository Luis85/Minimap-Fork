# 78: Läufe des mitgelieferten Agenten gehen durch Harness und Session-Kern

**What to build:** Jeder Gedanke des mitgelieferten Agenten läuft über den Harness, und sein Chat ist ein Eintrag im Session-Register mit seiner Kennung.

**Type:** task

**Blocked by:** 71, 77, agent-harness/11, agenten-zugriff/39, agenten-zugriff/42

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 27, 28, 31, 41

**Anforderungen:** A16, A17, A22, A26

Ticket 71 baut den Agenten mit eigener Laufzeit (`tick`, Journal, Ausführer) und entstand vor E27; dieses Ticket hängt ihn an Harness und Register.

## Abnahmekriterien

- [ ] Ein Gedanke startet über `sessions.send` in der Session des Chats; im Chat läuft höchstens ein Gedanke, eine neue Nachricht wird vorgemerkt (E41).
  - Prüfung: standard · Test mit dem Fake-Anbieter · manual
- [ ] Der Agent liest Zustand über `catalog.list`, Operationen und abonnierte Ereignisse, nie an Tor und Katalog vorbei (A22).
  - Prüfung: critical · Grenztest: `src/main/agents/` importiert keinen Fachdienst direkt · manual
- [ ] Acht Agenten in Ruhe brauchen zusammen unter 1 % CPU (A26).
  - Prüfung: review · Messung über 60 s, Wert im Kommentar des Tickets · manual
- [ ] Ohne Big-Brain antwortet der Agent ohne Modellaufruf; kein Lauf entsteht im Harness.
  - Prüfung: standard · Test: kein Eintrag eines Laufs · manual

## Comments

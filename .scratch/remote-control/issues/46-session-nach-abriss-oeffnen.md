# 46: Session nach unklarem Ausgang öffnen

**What to build:** Eine native Session, deren letzter Lauf die Verbindung verlor, lässt sich öffnen und fortsetzen. Bisher blieb sie als Zeile ohne Status stehen, die nicht aufging.

**Type:** bug

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md)

**Anforderungen:** A1

## Abnahmekriterien

- [x] Nach einem Lauf mit unklarem Ausgang nennt die Liste den Ort, der Status bleibt „unbekannt“.
  - Prüfung: standard · Unit-Test · `native-overview.test.ts`
- [ ] Die Session öffnet sich in der App und lässt sich dort fortsetzen.
  - Prüfung: review · echte App

## Comments

- 25.12.2026, vom Nutzer: „ich habe nun eine zombie session in der app, ich kann sie nicht öffnen“. Ursache: `native-overview.ts` ließ den Ort weg, und ohne Ort gilt eine Session als nicht öffenbar (`canOpen`). Warum die Verbindung um 20:03 abriss, ist offen; das Protokoll nennt keinen Grund.

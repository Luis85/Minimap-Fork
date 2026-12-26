# 12: `sessions.answer`: Freigaben als gespeicherte Unterbrechung

**What to build:** Eine Freigabe, die ein Backend meldet, liegt als Unterbrechung im Journal der Session und wird über `sessions.answer` beantwortet.

**Type:** task

**Blocked by:** 11

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 33, 99, 148

**Anforderungen:** A12, A17, A23

## Abnahmekriterien

- [x] Eine offene Freigabe überdauert einen Neustart des Kerns, soweit das Backend den Lauf noch hält; sonst steht sie als verfallen im Journal.
  - Prüfung: standard · Test mit Neustart zwischen Frage und Antwort · manual
  - Beleg: test · tests/unit/main/sessions/harness-approvals.test.ts · Wiederanlauf mit und ohne bestätigten Lauf · 3872b7debc
- [ ] `sessions.answer` nimmt das Tor vom Fenster und von einem `external`-Aufrufer mit `control` an; ein Gerät mit dem Schalter „Zusatzrechte“ kommt mit agenten-zugriff/49 dazu. Ein Aufrufer der Art `minimap-agent` wird immer abgewiesen, auch für die eigene Session (E99).
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [x] Die offene Freigabe nennt, welche Antworten zulässig sind (`availableDecisions`); `sessions.answer` weist jede andere ab.
  - Prüfung: critical · Test mit einer Antwort außerhalb der Liste · manual
  - Beleg: test · tests/unit/main/agent-api/session-turns.test.ts · unzulässige Entscheidung · 3872b7debc
- [x] Zwei Antworten auf dieselbe Freigabe: Die erste gilt, die zweite bekommt einen geschlossenen Grund.
  - Prüfung: review · Test mit zwei gleichzeitigen Antworten · manual
  - Beleg: test · tests/unit/main/agent-api/session-turns.test.ts · zwei gleichzeitige Antworten · 3872b7debc
- [ ] Die Karte im Fenster beantwortet Freigaben über dieselbe Operation.
  - Prüfung: standard · Bestehende Tests der Freigabe-Karte laufen · manual

## Comments

Teillieferung 3872b7debc und 12297f2cfa. Die Karte antwortet über native-commands.ts und sessions.answer. Der Nachweis für gekoppelte Geräte und die vollständige Prüfung der Karte im Fenster stehen aus.

Offene Frage an den Nutzer: Soll die Frist für unbeantwortete Freigaben 24 Stunden betragen? Derzeit unterstützt keiner der drei produktiven Adapter `recover`. Nach einem Neustart verfallen daher die offenen Freigaben. Der positive Nachweis der Wiederaufnahme stammt aus Tests mit einem Ersatzanbieter.

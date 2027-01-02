---
stage: verify
resolved_from: ready-for-agent
---

# 129: Nach einem Rückfall sind die Chats sofort da

**What to build:** Der Dienst hebt vor jedem Update eine Kopie der Chats auf und setzt sie ein, wenn er auf den vorigen Stand zurückgeht.

**Type:** task

**Status:** resolved

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · Ergänzt 122, vor 126

Vom Nutzer entschieden am 26.12.2026 („alles ja“ zur Empfehlung der Umsetzung). Grund: Hat die neue Fassung das Format der Chats erweitert, kann die vorige sie nicht lesen, und die nativen Chats fehlen (Befund in den Comments von 122).

## Abnahmekriterien

- [x] Vor jedem Update liegt eine vollständige Kopie der Chats vor. Gelingt sie nicht, unterbleibt das Update, und das Handy nennt den Grund.
  - Prüfung: critical · Test mit gescheiterter Kopie
- [x] Nach einem Rückfall zeigt die vorige Fassung alle Chats vom Stand vor dem Update.
  - Prüfung: critical · Test mit einem Format, das die vorige Fassung nicht liest
- [x] Die Datei der gescheiterten Fassung bleibt erhalten und wird nicht überschrieben.
  - Prüfung: critical · Test
- [x] Nach einem gelungenen Update wird nichts zurückgesetzt.
  - Prüfung: critical · Test
- [x] Es bleiben nur wenige Kopien liegen; die Zahl steht in `docs/howto/app-dienst.md`.
  - Prüfung: standard · Test

## Comments

- Gebaut am 26.12.2026: `scripts/lib/app-dienst-chats.mjs` kopiert `native-sessions.json` und den Kontext von Ollama vor dem Update und setzt beides beim Rückfall ein. Die Chats der gescheiterten Fassung liegen danach unter `~/.local/state/minimap-app/chats/gescheitert-…`. Von Kopien und gescheiterten Fassungen bleiben je die letzten drei.
- Gelingt die Kopie nicht, startet der alte Stand wieder. Die App wird erst erneut zum Beenden gebeten, wenn eine Probe der Kopie gelingt; sonst beendete sie sich alle zwei Minuten umsonst.
- „Entfernen“ des Dienstes löscht die Kopien nicht mehr mit.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `1d81957885` ([Lauf 51987757849](https://github.com/MichaelKayos/Minimap/actions/runs/51987757849)).
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

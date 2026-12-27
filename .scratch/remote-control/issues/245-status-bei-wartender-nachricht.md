---
stage: verify
resolved_from: ready-for-agent
---

# 245: Eine Session mit wartender Nachricht zeigt „Arbeitet“

**What to build:** Solange eine Nachricht vom Handy auf das Ende des Laufs wartet und von selbst abgeht, gilt die Session überall als arbeitend. Hängt sie fest, steht die Session unter „Braucht dich“.

**Type:** task

**Status:** resolved

Meldung: FB-049 · Verwandt: 64 (Nachricht nach dem Lauf), 210 (Chats bleiben an ihrem Platz), 217 (Statuszeile), 133 (Übersicht nach dem Zielbild), 244 (neue Nachricht überholt die wartende)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wenn ich eine neuen nachricht schreibe während der agent arbeitet wird sie angehangen für später. Die session sollte dann aber als running angezeigt sein.“

**Nutzen:** In der Übersicht ist klar, dass es gleich weitergeht. Eine festhängende Nachricht fällt auf, ohne den Chat zu öffnen.

## Befund

**Belegt** (Code gelesen):

- Der Status kommt allein aus dem Lauf (`nativeStatus(item.snapshot)` in `native-chat.ts`). Eine wartende Nachricht zählt nicht.
- Zwischen dem Ende eines Laufs und dem Beginn des nächsten gilt die Session deshalb als frei, bis zu 5 Sekunden (20 Versuche im Abstand von 250 ms in `waiting-messages.ts`).
- Ist die Warteschlange pausiert, gilt die Session dauerhaft als frei. Die Zeile in der Übersicht nennt die wartende Nachricht nicht.

## Abnahmekriterien

- [x] Wartet eine Nachricht, die von selbst abgeht, zeigen Übersicht, Kopf und Statuszeile durchgehend „Arbeitet“, auch zwischen zwei Läufen. Der Status flackert nicht.
  - Prüfung: critical · Unit-Test
- [x] Ist die Warteschlange pausiert und der Agent fertig, zeigt die Session „Braucht dich“ und als Grund die wartende Nachricht.
  - Prüfung: critical · Unit-Test
- [x] Die Zeile in der Übersicht nennt, dass etwas wartet, etwa „1 Nachricht wartet“, ohne ihren Text.
  - Prüfung: standard · Komponententest
- [x] Geht die letzte wartende Nachricht ab oder wird sie zurückgenommen, stimmt der Status sofort wieder.
  - Prüfung: critical · Unit-Test
- [x] Der angezeigte Status ändert nicht, was wirklich läuft: „Unterbrechen“, Senden und Freigaben richten sich weiter nach dem Lauf, und zwischen zwei Läufen gibt es keine Mitteilung „fertig“.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahme: „running“ gilt, solange es von selbst weitergeht. Bei einer pausierten Nachricht wäre „Arbeitet“ falsch, weil nichts mehr geschieht; dort schlage ich „Braucht dich“ vor.
- 27.12.2026, Projektleitung: Angenommen, zusammen mit 244. „Braucht dich“ bei einer festhängenden Nachricht gilt wie vorgeschlagen.
- 27.12.2026, Umsetzung: Gebaut mit 244. Der gezeigte Status kommt aus Lauf und Warteschlange, was sich am Chat tun lässt, weiter nur aus dem Lauf. Der Status der App am Rechner bleibt, wie er ist; Mitteilungen gibt es dort und am Handy nur für „braucht dich“, keine für „fertig“.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `f055a72546` (https://github.com/MichaelKayos/Minimap/actions/runs/52039077735). Alle Kriterien belegt.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

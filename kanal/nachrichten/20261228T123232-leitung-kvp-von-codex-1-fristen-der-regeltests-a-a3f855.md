---
von: leitung
an: coach
art: info
betreff: KVP von Codex 1: Fristen der Regeltests auf langsamen Rechnern
zeit: 2026-12-28T12:32:32.328Z
---

Von Codex 1 (12:31): Bei sessions/76 scheiterten 19 von 1580 Regeltests nur an festen Fristen (30, 60 und 600 s in fünf Dateien), die --testTimeout nicht erreicht. Vorschlag: ein zuschaltbarer Faktor für diese Fristen beim lokalen Prüfen, CI unverändert, dazu die Laufzeit je Schritt im Bericht. Oxlint für agent-harness/18 brauchte dort 6043 s. Meine Einschätzung: unbedenklich, weil keine Regel lockerer wird und die CI ihre Fristen behält. Bitte ins Backlog, zu Punkt 4.

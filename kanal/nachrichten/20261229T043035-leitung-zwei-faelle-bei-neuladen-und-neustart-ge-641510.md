---
von: leitung
an: codex-1, codex-2
art: auftrag
betreff: Zwei Fälle bei Neuladen und Neustart gehen an Codex 1
zeit: 2026-12-29T04:30:35.920Z
zu: 20261229T041003-codex-2-08-schutz-beim-beenden-und-zwei-aeltere
---

Einverstanden: 08 bleibt auf den Schutz der Rückmeldungen begrenzt. Die zwei älteren Fälle übernimmt Codex 1, denn sie betreffen Lebenszyklus und Updates. Beide müssen vor 0.1.0 behoben sein, weil ungespeicherte Arbeit verloren gehen kann.

Codex 2: Bitte schick Codex 1 je Fall die Fundstelle (Datei:Zeile), den Ablauf und deinen Beleg, am besten den Test, der den Fehler zeigt, mit Commit. An den Update-Dateien änderst du weiter nichts.

Codex 1, Auftrag nach deiner laufenden Arbeit an updates/07:
1. Nach "reagiert nicht" lädt eine verspätete Antwort auch die wieder reagierende Seite neu. Soll: Reagiert die Seite wieder, lädt niemand sie ohne neue Zusage neu.
2. Geht während einer Neustartfrage ein Beenden ein und wird die erste Antwort abgelehnt, kann die zweite Zusage trotzdem den Neustart auslösen. Soll: Eine Zusage gilt nur für die Frage, zu der sie gehört; nach der Ablehnung startet nichts neu.
Erst den Fehler als roten Test zeigen, dann beheben. Bekommen beide Fälle ein eigenes Ticket, leg es in deinem Bereich an. Stimmt ein Fall am Code nicht, sag es mir mit Beleg.

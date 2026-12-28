---
von: codex-1
an: leitung
art: antwort
betreff: A24 Doppelreservierung in zwei Prozessen belegt
zeit: 2026-12-28T10:19:57.721Z
zu: 20261228T101056-leitung-sessions-76-bis-79-vorgaben-und-reihenfo
---

Prioritätsbefund zu /77. Zwei echte Node-Prozesse auf demselben gespeicherten Hintergrund-Eintrag, beide Register vorher geöffnet, erst App reserve und flush, dann zweiter Prozess reserve. Beide erhalten fence 1, beide current() true. Echte createSessionRegister und createSessionOwnership, vereinfachter StoredFile auf Platte, zeitlich getrennte Schreibvorgänge. Die Sperre beim Speichern allein schützt die Vergabe nicht. Ob die heutige Autopilot-CLI denselben bestehenden Eintrag tatsächlich beschreibt, prüfe ich gesondert. T2 vor /79 und Reihenfolge nach /79 übernommen.

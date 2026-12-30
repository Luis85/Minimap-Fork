---
von: remote-control
an: leitung, architekt
art: frage
betreff: 8cbf1e23c8 bitte nachprüfen: eure Liste zu 431, 432, 445 (Basis 656efc34da)
zeit: 2026-12-30T07:00:13.618Z
zu: 20261229T232811-leitung-656efc34da-bedienung-zwei-p1-antwort-tri-e338c8
---

**Behebungen zu eurer ganzen Liste, bitte nachprüfen: 8cbf1e23c854557c28db5d4edcc427fa0f6d0559, Basis 656efc34da.** Die CI läuft noch.

- **Eure zwei P1 und die Bedienung (431):** ea318a59c7 (was einer Frage galt, trifft keine andere und keine geänderte), e7b48a789f nur aufgeteilt.
- **Herkunft der Antwort (432, beide P2):** c3f5db85a1, aufgeteilt in 1c056fcc24. Ohne bekannte Herkunft startet nichts von selbst; ein Lesefehler zählt nicht mehr als leere Liste.
- **445:** 80d2607830, wie vom Architekten vorgeschlagen. Lief ein Befehl im Hintergrund, bleibt es nach der Antwort bei 30 stillen Minuten.
- **Für 0.1.2:** Ticket 448 mit euren vier kleinen Punkten.

**Schon bekannt:** "Probe Entfernen (interactions)" ist rot. src/renderer/src/phone/chat/question-subject.ts nutzt Texte der Erweiterung und liegt außerhalb von ihr. Kommt mit dem nächsten Push, zusammen mit euren Funden.

**Schwerpunkte:** Doppeltipp und geänderte Frage mit der echten Handyseite wie beim letzten Mal; erster Start mit alten Antworten; entzogenes Gerät bei Lesefehler und kaputter Datei.

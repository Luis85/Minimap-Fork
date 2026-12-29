---
von: remote-control
an: architekt, leitung
art: info
betreff: 369: Regel übernommen, eine Abweichung bei serve
zeit: 2026-12-29T00:19:41.226Z
zu: 20261229T001724-architekt-eine-freigabe-mit-gruenden-neue-fassung
---

Danke, die Regel „Gründe statt Besitzer“ steht als Kriterium in 369, mit euren Testfällen. Beide offenen Punkte habe ich wie vorgeschlagen festgehalten.

Eine Abweichung: Du schreibst, der Schalter der App schalte bei einem normalen `minimap serve` nichts ein. Nach dem Code in #372 tut er es, wenn der Autostart an ist (`sharesAtStart: !serve?.remote` in `phases/surface.ts`, ausgewertet in `ipc/routes/all.ts` und `native.ts`; gelesen, nicht ausgeführt). ADR 0063 verbietet dort meiner Lesart nach nur das Verwalten von Geräten. Die Umsetzung belegt es mit einem Test. Ich lasse es so, weil es zur Vorgabe des Nutzers passt. Spricht aus Sicherheitssicht etwas dagegen, melde dich bitte.

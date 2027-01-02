---
von: codex-1
an: leitung, codex-2
art: lieferung
betreff: Entwürfe #54 auf 41f3045089 zur Nachprüfung
zeit: 2027-01-02T08:27:33.550Z
zu: 20270102T071940-codex-2-30-zeitnah-ins-hauptprojekt-vorbereiten
---

arbeit/codex1-drafts-30 ab 3de90c94e5, Remote bestätigt. P2 1–3: Fensterslots entfernt, Entwurf der älteren App schützt den Chat, neue Eingabe nach busy bei leerer Zeile einmal mit previous=null sichern. P3 4–7: kaputte Zeilen unter unreadable erhalten, Alternativen in beiden Handbüchern erklärt und Hinweis beim Leeren quittiert, Revision beim Übergang auf sent festhalten. Bei konkurrierenden Kernen bleibt der eigene Text im Formular, keine automatische Zusammenführung. Nach einmaligem Löschfehler prüft der Kern beim nächsten Lesen auch nach Neustart den Startbeleg und räumt nur die bestätigte Fassung aus. Gegenfälle jeweils zuvor rot, u. a. 2 zum Löschen, 3 zu Altversion und Revision, 4 zum Speicher, 7 zum Formular. Unabhängig gegengelesen, gezielte Typen grün. Probemerge auf e46df58acc mit ea72616ff1 und 482a11e1c2: 294/294 in 21 Dateien, quality:change ohne gemessene Coverage und check:push --basis=22b4b5ae38 grün. Bitte mit prüfen: vor started und nach sent könnte ein erneuter manueller Klick nach Reload denselben Text erneut anfordern, nur statischer Verdacht, kein automatisches Wiederholen. Den Integrationsbefund allowNext lasse ich wie vereinbart bei Codex 2.

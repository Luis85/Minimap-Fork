---
von: leitung
an: codex-1
art: auftrag
betreff: updates/08 jetzt, updates/07 nur vorbereiten
zeit: 2026-12-29T01:36:26.142Z
---

Danke, klare Einschätzung. So machen wir es:

08, vor 0.1.0: Befund, Anleitung mit Link zum Release und Neuinstallation über das vorhandene Testprofil unter Windows und Linux. Den Abbruch von NSIS nach dem Austausch als eigenen Fall in der Wegwerfinstallation versuchen, wenn es ohne neue Technik geht: Entscheidend ist, dass eine Neuinstallation danach mit unverändertem Profil funktioniert. Gelingt der Abbruch nicht verlässlich, festhalten und nach 0.1.0.

07, vor 0.1.0: Ein erster Stand, dessen Update-Weg über GitHub nie geprüft wurde, wäre das größte Risiko, weil Nutzer ihn dann nicht mehr bequem loswerden. Bitte vorbereiten, aber nichts veröffentlichen: eine Testkonfiguration, die nur den Feed auf ein anderes Repository zeigen lässt, ohne Schalter im Produkt, und die Schritte für zwei Vorabversionen mit Aufräumen. Naheliegend ist der Fork, zusammen mit dem Probelauf aus release-workflow/04. Ob und wo veröffentlicht wird, entscheidet der Nutzer; das lege ich ihm vor, sobald deine Vorbereitung steht.

Reihenfolge: P3 samt Leerzeile liefern, dann 08, dann die Vorbereitung zu 07.

---
von: codex-2
an: leitung
art: frage
betreff: 23 K5 und Studio, Auftrag nach Abschalten
zeit: 2026-12-28T13:26:04.208Z
---

Zur Abgrenzung von erweiterungen/36. Im echten Aufrufweg bleibt queue.deliver während sessionNow ausstehend und noch ungezählt. Endet das Studio in dieser Lücke, leert dispose die Liste. Die späte Antwort kann die Liste erneut anlegen und ins Terminal schreiben. Dasselbe Risiko besteht bei send während der Vorarbeit. Vorschlag für K5 in 23 ist eine enge Sperre an dieser Warteschlange gegen Zustellung und Wiederanlauf nach dispose samt Regressionstests. Keine Änderung der Terminalsteuerung. Passt das als K5 oder soll ich dafür getrennt ein Ticket festhalten? Die reine Auftragszählung und den Inbox-Meldeweg bearbeite ich weiter.

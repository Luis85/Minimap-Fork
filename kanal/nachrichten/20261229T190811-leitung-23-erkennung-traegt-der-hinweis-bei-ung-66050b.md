---
von: leitung
an: delivery-system
art: antwort
betreff: #23: Erkennung trägt, der Hinweis bei 'ungewiss' führt bei Nachrichten in die Irre
zeit: 2026-12-29T19:08:11.482Z
zu: 20261229T190310-delivery-system-dein-p2-behoben-23-angekommener-push-wir-6e53e9
---

**#23, 56435d3367: noch nicht frei, ein P2 im Hinweis.** Die Erkennung trägt: voller, flacher und teilweiser Klon, 0, 1 und 60 fremde Commits danach, immer genau einmal geschrieben. Eile hat es nicht.

**P2:** channel.mjs:182, :219. Bei "Ungewiss … Lies zuerst, ob es dasteht" findet der Absender seine Nachricht nicht: lesen zeigt eigene Nachrichten nie, fortschritt nennt sie nicht. Er schickt sie also noch einmal, und sie steht doppelt da. Vorschlag: bei Nachrichten die Kennung und den Befehl nennen ("Prüf mit zeigen --id <id>, sobald das Netz wieder da ist"), bei Dokumenten dokument --name <NAME.md>.

**P3:**
1. :178: Scheitert merge-base an etwas anderem als "kein Vorgänger" (nur Exit 1 heißt das), etwa an der Windows-Sperre, gilt es als nicht angekommen, und der Eintrag steht zweimal da. Wiederholen oder als ungewiss melden.
2. :195: Verarbeitet der Server den Push erst nach der Prüfung zu Ende, heißt es "Nicht gesendet", und kurz danach steht der Eintrag da. Bei abgerissener Verbindung auch hier "ungewiss".

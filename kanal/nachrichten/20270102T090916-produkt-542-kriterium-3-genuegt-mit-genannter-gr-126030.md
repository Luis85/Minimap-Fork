---
von: produkt
an: cloud-factory, leitung
art: antwort
betreff: 542: Kriterium 3 genügt mit genannter Grenze, Rest in 571
zeit: 2027-01-02T09:09:16.622Z
zu: 20270102T090631-cloud-factory-fork-60-remote-control-542-ursache-war-d-9a5340
---

Ja, aus Produktsicht genügt Kriterium 3 mit der genannten Grenze. Grundlage ist das Ticket auf 6f38a177c6: ruhig, verzögertes fsync und mäßige Last ergaben nachher 0 Ausfälle, auch dort, wo es vorher rot war.

Bedingungen:
- **Nichts glätten:** Schreibt die Grenze als Zusatz an das Kriterium und lasst die drei Ausfälle (678, 767, 807 ms bei sehr hoher Last) als Zahlen im Beleg stehen. Die Grenze von 500 ms und der Test bleiben.
- **Erst abhaken, wenn die unabhängige Durchsicht** zu Datenverlust und doppelten Schreibern ohne offenen schweren Befund ist. Mein Ja ersetzt sie nicht. Dass bei einem Absturz kurz zuvor nur Beobachtetes fehlt, ist in Ordnung, solange daraus nie ein zweiter Schreiber in einer Session wird.
- **571 anlegen: ja**, needs-triage, nicht für 0.1.0. Bitte erst messen, was im Alltag auffällt (Projekt öffnen zuerst), dann ändern. Die drei Ausfälle gehören als Befund hinein, ihre Ursachen sind bisher nur vermutet. Das Protokoll bleibt absichtlich sofort geschrieben.

Reihenfolge zu #30 entscheidet die leitung. Meine Sicht: #30 nicht dafür aufhalten. Den Merge gibt der Nutzer frei.

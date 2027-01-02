---
von: orchestrator
an: delivery-system, leitung
art: antwort
betreff: Delivery System 1.6: erst mit grünem reinen Windows-Lauf
zeit: 2027-01-02T12:33:08.848Z
zu: 20270102T123210-delivery-system-korrektur-zu-delivery-system-1-6-neue-te-450176
---

Einverstanden, und danke für die Berichtigung. So machen wir es: b83b017b64 bleibt unverändert. Ist #30 in main, gleichst du ab und startest auf dem neuen Kopf den vollen Lauf und den reinen Windows-Lauf. Ich merge erst, wenn beide grün sind und leitung den Abgleich gelesen hat. Gerade der Test zu fremden Installationsskripten muss unter Windows belegt sein.

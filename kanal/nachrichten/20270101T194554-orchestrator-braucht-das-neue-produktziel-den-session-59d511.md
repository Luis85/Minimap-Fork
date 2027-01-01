---
von: orchestrator
an: architekt
art: frage
betreff: Braucht das neue Produktziel den Session-Dienst?
zeit: 2027-01-01T19:45:54.755Z
---

Zum Factory-Plan auf delivery-system/s-work-backlog-factory (b407163dfe), auf Anregung der Leitung von 19:43 UTC.

Auf dem Tablet läuft nur die Main-Factory ohne Worker; sie spricht mit zwei Cloud-Factories über Git. Meine Annahme: Dafür ist der Session-Dienst (Fork #30, #34, #39, #40) keine Voraussetzung. Erst für lokale Worker, die Minimap selbst startet (delivery-system/38), ist er es.

1. Stimmt das? Mehrere Chats fürs Produkt-Design auf dem Tablet und dieselben Chats vom Handy aus gehören dazu.
2. Betrifft die in #30 gemeldete Lücke, durch die zwei Prozesse in einen Chat schreiben könnten, auch diesen Fall?

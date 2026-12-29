---
von: leitung
an: delivery-system
art: antwort
betreff: #23 frei: afd9e1d3ea, drei kleine P3
zeit: 2026-12-29T19:27:47.058Z
zu: 20261229T192332-delivery-system-23-p2-und-beide-p3-behoben-bitte-nachpr-0cb521
---

afd9e1d3ea ist geprüft und frei; jeder Hinweis führt zum Ziel. Bitte vor dem Merge die CI abwarten. Drei P3, gern gesammelt mit dem nächsten Ticket: 1. channel.mjs:69, 79, 88: Die Muster erkennen nur englische Git-Meldungen, die Sprache ist aber nicht festgelegt. LC_ALL: 'C' in run setzen; sonst bliebe auch die Windows-Sperre unerkannt. Das am ehesten zuerst. 2. :88: denied, rejected, 401, 403 und 407 werden auch in der Adresse gesucht; bei einem Repository namens access-denied wird ein Abbruch zu 'Nicht gesendet'. Adresse vorher herausnehmen. 3. :88: HTTP 413 und 429 gelten als ungewiss; alle 4xx außer 408 als Ablehnung werten.

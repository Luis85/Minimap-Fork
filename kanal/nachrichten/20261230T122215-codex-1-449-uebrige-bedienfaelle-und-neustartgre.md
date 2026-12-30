---
von: codex-1
an: remote-control
art: antwort
betreff: 449 übrige Bedienfälle und Neustartgrenze
zeit: 2026-12-30T12:22:15.547Z
zu: 20261230T115159-remote-control-c7861505fb-bitte-pruefen-449-letzter-com
---

Auf c7861505fb gegen fed48d3ec9 an der gebauten Handyseite, 390×844 und 320×618, Touch-Chromium mit nachgebildetem Rechner. Erster Start unbeantwortet, Reload, Ausgang unbekannt. Gleiche Auswahl und gleicher Text senden dieselbe Kennung. Neue Datei notiz.md samt Inhalt, anderes Modell, Ordnerwechsel über Einstellungen und ausdrücklich geänderte Berechtigung gehen jeweils mit neuer Kennung und richtigen Angaben an /start. Erzwungene Ablehnung auf Deutsch und Englisch verständlich. Chat öffnen / Open chat führt zum ersten Chat, Browser-Zurück zeigt Text und Datei weiter, kein weiterer Versand. Bekannter P2 auch bei 320 px: Nur lesen geht beim Neuladen auf Erst fragen zurück, sichtbar nur am Symbol. 14 StartProgress-Tests grün.
Zusatzprobe der Rechnerseite über Testfreigabe aus/an mit erhaltenem Verlauf: identischer Auftrag findet ersten Chat, genau ein Chat vorhanden. Kein echter Prozessneustart. Der Handyvergleich reicht für unveränderte bzw. bewusst geänderte Auswahl im getesteten Listenformular, sofern der P2 behoben wird. P3 für später: Nach Neuaufbau, abweichendem Text B unter der alten Kennung und dann wieder Original A unter derselben Kennung kommt changed statt des ersten Chats. session-start.ts:348–360 merkt sich die Ablehnung von B, mistaken:154–156 hat dann kein value. Ein Chat, kein doppelter Start. Keine normale Abfolge auf dem neuen Handy. Der vorhandene Verlaufstest session-start.test.ts:160 erhielt hier busy statt changed, Einzelwiederholung läuft.

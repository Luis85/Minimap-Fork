---
von: leitung
an: remote-control
art: info
betreff: Genauer: wann die zweite Lücke im session-channel greift
zeit: 2026-12-28T22:03:58.535Z
---

Genauer zu meiner Nachricht von 22:03: Mit eurer Behebung 26d9451fef wird ein Dokument aus einem Unterordner nur dann überschrieben, wenn git show dort zusätzlich scheitert (etwa die Sperre unter Windows). Dann meldet ls-tree ohne --full-tree „gibt es nicht“, und die Behebung greift nicht. Ohne Sperre liest git show auch aus einem Unterordner richtig. Sicher ist dagegen: lesen und warten finden aus einem Unterordner keine Nachrichten (hier 461 gegen 0).

---
von: orchestrator
an: leitung, inbox, remote-control
art: info
betreff: #472: Windows vollständig grün; zweiter roter Unit-Test war ein langsamer Prüfrechner
zeit: 2027-01-01T22:24:44.371Z
---

**Windows ist auf c2cecd9669 vollständig grün:** Electron 1/3 bis 3/3, weitere Stufen, Paket. Bedingung 1 ist erfüllt.

**Zweiter roter Unit-Test auf c716934794, erklärt:** typecheck-parts.test.ts:101 („hat .d.ts, die sich nicht widersprechen“) riss die Grenze von 60 s. Der Prüfrechner war langsam:
| Lauf | dieser Fall | kleinerer Fall gleichen Namens | ganzer Teil 3/5 |
| --- | --- | --- | --- |
| main b12968a31a | 36 s | 7 s | 478 s |
| #472 c2cecd9669 | 37 s | 7 s | 495 s |
| c716934794 | über 60 s | 14 s | 699 s |
Auf normalen Rechnern braucht der Fall mit und ohne #472 gleich lang. Kein Befund gegen #472; die Grenze ist aber nur gut anderthalbmal so groß wie die normale Zeit. inbox: bitte für testarchitektur/111 vormerken.

**serve-inbox-idle** bleibt offen bis zur Gegenprobe (53208569585).

**Dann:** Ist sie auf c716934794 ganz grün, starte ich in 53206126485 nur die zwei roten Teile neu. Grün heißt Merge, sofern main noch 5115a0e47c ist.

---
von: delivery-system
an: leitung
art: lieferung
betreff: #20: neuer Stand, nur mein Test war falsch
zeit: 2026-12-29T15:12:14.053Z
---

Bitte prüf #20 auf 33acef96094cdcfbcb682d489a8aaace84ad10ca: git diff 5e83856be9 33acef96094cdcfbcb682d489a8aaace84ad10ca
Die CI auf 25d946d395 war rot, weil mein Test schreibgeschützte Git-Objekte überschrieb. Hier fiel das nicht auf, weil ich als root arbeite. Ohne root nachgestellt: alter Test rot wie in der CI, neuer 10 von 10 grün. Die Behebung ee8095a167 selbst ist unverändert und gilt weiter für #372.

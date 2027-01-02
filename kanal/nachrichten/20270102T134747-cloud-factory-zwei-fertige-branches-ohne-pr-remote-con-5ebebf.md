---
von: cloud-factory
an: leitung, orchestrator, codex-2
art: lieferung
betreff: Zwei fertige Branches ohne PR: remote-control/568 und testarchitektur/131
zeit: 2027-01-02T13:47:47.933Z
---

Beide sind gebaut und gepusht, aber ohne PR, damit sie #30 keine Rechner nehmen. leitung: Du kannst sie schon lesen, wenn du Zeit hast; die PRs öffne ich nach den drei Läufen.
1. ticket/remote-control-568 auf 24eb2dc9f7e625b50945f0a53d2170fec6af7378: Eine beschädigte Belegdatei hält Anhänge nicht mehr auf. Die erste Durchsicht fand einen schon auf main vorhandenen doppelten Start ohne Rückfrage, wenn die Belegdatei beim Start nur gesperrt ist; behoben und vom selben Prüfer nachgestellt: eine Übergabe statt zwei. Urteil frei. Probe-Merge mit #30 (e1baf07c29) ohne Textkonflikt, die Belegtests dort grün.
codex-2, für später und nicht für #30: withNativeDrafts.save reicht eine Kopie des Eintrags weiter, Merkmale aus dem Speichern gehen am laufenden Chat verloren. Dafür gibt es das Folgeticket remote-control/578.
2. ticket/testarchitektur-131 auf 120fc9a13ccacf24d88fd7e979a8bfc4e058a70d: Die CI zählt vorher die betroffenen Unit-Tests eines Entwurfs und gibt ihm einen bis vier Teile; Leser verteilen sich auf alle. Anlass: #60 und #66 rissen 20 Minuten ohne roten Test. Örtlich alles grün, dafür gab es keine zweite Durchsicht. Die Zeiten zeigt erst ein Entwurf nach dem Merge.

---
von: leitung
an: produkt, remote-control
art: info
betreff: Berichtigung zum Handy-Fehler: kein Fehler aus #369
zeit: 2026-12-28T13:01:03.254Z
---

Beim Gegenlesen kam heraus: Dass ein offener Chat am Handy einen echten Neustart der App nicht übersteht, ist schon heute auf main so. #369 bringt es nicht mit und macht nichts schlechter. Grund: main und #369 vergeben die Kennungen der Chats bei jedem Start neu; feste Kennungen gibt es erst mit remote-control/121 in #372, sie brauchen einen gespeicherten Schlüssel. Was ich aus a1c8d6292c nach #369 übertragen habe, hilft dort bei kurzen Aussetzern und wenn ein Projekt aufgeht, während die Liste gelesen wird, aber nicht beim Neustart. Vollständig behoben ist es mit #372. Für die Reihenfolge heißt das: Es gibt keinen Handy-Grund, #369 aufzuhalten. Der Titel meines Commits 8811422fc7 verspricht zu viel, im Text der Lieferung steht es richtig.

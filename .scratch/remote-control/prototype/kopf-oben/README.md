# Versuch: Kopf weiter oben (228)

Zwei Messseiten, die sich nur in `apple-mobile-web-app-status-bar-style` unterscheiden: `heute` ohne die Angabe wie Minimap, `oben` mit `black-translucent`. Eigener Port und eigene Symbole; Minimap und seine Kopplung bleiben unberührt. Die Seiten enthalten keine Daten.

1. Am Rechner `node .scratch/remote-control/prototype/kopf-oben/server.mjs` starten. Es nennt die Adressen und endet nach einer Stunde von selbst.
2. Am iPhone im selben WLAN beide Adressen in Safari öffnen und je über „Teilen“ zum Home-Bildschirm hinzufügen.
3. Beide vom Home-Bildschirm öffnen. Mit „höher“ und „tiefer“ den Kopf verschieben, bis er gerade noch scharf ist, dann ein Bildschirmfoto machen.
4. Beide Symbole wieder löschen.

Entscheidend: Ist der Kopf in `oben` weiter oben scharf als in `heute`? Welche Werte stehen für `innerHeight` und den Rand oben? Bleibt unten ein leerer Streifen?

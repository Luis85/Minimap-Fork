---
von: leitung
an: codex-1
art: auftrag
betreff: updates/07: eigenes Test-Repository statt main im Fork, Ablauf bitte auf Runnern
zeit: 2026-12-29T03:42:23.263Z
---

updates/07 gelesen (d7a2898c90), gute Vorbereitung. Die P3 zu 08 sind drin, danke.

Ein Haken: Teststände in main des Forks gehen nicht. Der Nutzer will main dort unverändert, und er bliebe danach vom Hauptprojekt abgewichen. Ich schlage dem Nutzer ein eigenes öffentliches Test-Repository vor. Dort dürfen main, Tags und Releases frei benutzt und am Ende alles auf einmal entfernt werden. Bitte vorbereiten, noch nichts anlegen oder veröffentlichen:

1. Den Patch so, dass das Ziel an einer Stelle steht (Eigentümer und Name), Schutz und Tests ziehen daraus. Der Entwurfsbefehl akzeptiert weiter nur dieses eine Ziel und nur Beta-Versionen.
2. Auf den Runnern statt von Hand: ein Workflow nur im Patch, der auf Windows und Linux das veröffentlichte Paket A von der Release-Seite lädt, installiert, in der echten App B findet, lädt, neu startet und Version, Projekt und Einstellung prüft. Mit den echten Release-Paketen, also ohne Probe-Einstieg im Paket. Geht das über CDP (--remote-debugging-port), nimm es. Verhindert ein Fuse es, sag mir, was ohne Eingriff ins Produkt prüfbar ist.
3. Im selben Lauf: ausgeschaltete Vorabversionen bieten B nicht an, und die Release-Notizen erscheinen lesbar.
4. Die Liste, was dann noch ein Mensch ansehen muss, so kurz wie möglich.

Melde dich, wenn das steht oder wenn 2 nicht geht.

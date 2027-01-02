# Clickdummy: Composer und Verlauf auf der Handyseite (composer/05)

Bauen: `node .scratch/composer/prototype/handy/build.mjs`, Ergebnis `dist/clickdummy.html`. Nicht mit `npm run clickdummy`: Die Werkbank kennt Nuxt UI nicht, das die Handyseite braucht.

Composer, Kontextmenü und Verlauf sind dieselben Dateien wie am Rechner, siehe [neuer-chat](../../../sessions/prototype/neuer-chat/README.md). Hier stehen sie in der echten Handyseite von Remote Control.

## Durchklicken

- `#liste`, `#neu`: Unter der Liste beginnt ein neuer Chat. Vorschläge erscheinen erst beim Schreiben.
- `#chat`: der Composer in Ruhe, darüber die Zähler, unter der Antwort die Daumen. `#schreiben`: derselbe geöffnet.
- `#verknuepft`: Ein Zähler ist offen. `#laeuft`: Der Agent arbeitet, eine Nachricht wartet. `#freigabe`: Er braucht eine Freigabe. `#entscheidung`, `#clickdummy`: Karten im Verlauf.
- `#menue`, `#suche`: Kontextmenü und Projektsuche.
- `#auftrag`: „Fehler beheben“ mit zwei Angaben.
- `#pull`: derselbe Composer an einer Lieferung, mit anderen Vorschlägen.

## Echt und erfunden

Echt sind Rahmen, Kopf, Listenzeilen und Reiter der Handyseite. Neu sind Composer, Menü und Verlauf. Erfunden sind Chats, Antworten und die Lieferung. Start, Inbox und Einstellungen sind hier leer: Ihre Reiter tun nichts.

## Was sich gegenüber heute ändert

- **Plus:** statt vier Einträgen das ganze Kontextmenü. `AttachMenu.vue` und `MentionSheet.vue` entfallen.
- **Kreis im Kopf:** entfällt. Den Füllstand zeigt der Ring über dem Composer; „Mehr zum Chat“ zieht ins Menü „⋯“.
- **Zähler:** neu über dem Feld.
- **Verlauf:** Arbeit steht in einer Zeile zum Aufklappen.

## Nicht gezeigt

Fragen mit mehreren Möglichkeiten, Mindmap, Terminal und Anhängen von Bildern. Die Statuswörter sind die heutigen der Handyseite („frei“); „bereit“ und „wartet“ kommen mit sessions/130. Die Bildschirmtastatur ist im Entwurf nicht nachgebildet.

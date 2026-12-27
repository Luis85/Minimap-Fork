/**
 * Der MCP-Server „folder“ (agent-inbox/17): der Ordner, auf den er begrenzt ist, kommt als Variable in seinen Eintrag;
 * kein Werkzeug nimmt einen anderen entgegen.
 */
export const FOLDER_SERVER_NAME = 'minimap_folder'
export const FOLDER_SERVER_VARIABLE = 'MINIMAP_TURN_FOLDER'
/**
 * Minimaps Datenordner und der Ordner seiner Sandboxes, wie die laufende App sie kennt (agenten-zugriff/65): Der Server
 * läuft mit eigenem Profil und fände sonst den falschen. Fehlt eine Angabe, endet er vor der ersten Antwort.
 */
export const FOLDER_SERVER_DATA = 'MINIMAP_TURN_DATA_FOLDER'
export const FOLDER_SERVER_SANDBOXES = 'MINIMAP_TURN_SANDBOXES'
/**
 * Schaltet das Schreiben ein: die Ordner aus `core.hooksPath` als JSON-Liste, meist `[]`. Fehlt die Variable oder ist sie
 * nicht lesbar, liest der Server nur.
 */
export const FOLDER_SERVER_WRITES = 'MINIMAP_TURN_WRITES'

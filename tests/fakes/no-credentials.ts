const none = {}

/** Der Teil einer nachgestellten Regel zur Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73): Keine Datei steht darauf. */
export const noCredentials = {
  credentials: async (): Promise<boolean> => false,
  credentialsIn: async () => (): boolean => false,
  credentialNames: () => (): boolean => false,
  credentialsNow: (): object => none
}

/**
 * Lädt das Renderer-Bündel einer Nutzer-Erweiterung als ES-Modul über das eigene Protokoll (erweiterungen/10, Q14).
 * Vorher legt der Store `user-extensions` die gemeinsamen Bibliotheken bereit, auf die der Hauptprozess die Importe
 * des Bündels umbiegt (`src/shared/extension-api/hosting.ts`). Erst beim ersten Gebrauch (Q17).
 *
 * Scheitert es, kann es vorher schon Code gestartet haben (erweiterungen/97, M2-63): `delivered` läuft dann, wenn der
 * Browser das Bündel bekam. Das sagt ein `<script type="module">` derselben Adresse, ohne eine Meldung zu deuten: Er
 * nimmt das schon geladene Modul, ohne es noch einmal auszuführen, und meldet `error` nur, wenn das Bündel oder ein
 * Import fehlt, sonst `load`, auch wenn der Code warf. Ein Bündel mit Syntaxfehler zählt darum als ausgeliefert.
 */
export async function loadBundle(url: string, delivered: () => void): Promise<unknown> {
  try {
    return await import(/* @vite-ignore */ url)
  } catch (error) {
    if (await wasDelivered(url)) delivered()
    throw error
  }
}

function wasDelivered(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const script = document.createElement('script')
    const settle = (delivered: boolean) => {
      script.remove()
      resolve(delivered)
    }
    script.addEventListener('load', () => settle(true), { once: true })
    script.addEventListener('error', () => settle(false), { once: true })
    script.type = 'module'
    script.src = url
    document.head.append(script)
  })
}

/**
 * Bekam das Fenster ein Bündel, das nicht lädt (erweiterungen/97, M2-63)? Dann kann es schon Code gestartet haben, der
 * bis zum Neuladen bleibt. Der Fehler von `import()` sagt es nicht ohne Deuten seiner Meldung, ein
 * `<script type="module">` derselben Adresse schon: Er nimmt das geladene Modul, ohne es noch einmal auszuführen, und
 * meldet `error` nur, wenn das Bündel oder ein Import fehlt, sonst `load`, auch wenn der Code warf. Ein Bündel mit
 * Syntaxfehler zählt darum als ausgeliefert.
 */
export function bundleDelivered(url: string): Promise<boolean> {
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

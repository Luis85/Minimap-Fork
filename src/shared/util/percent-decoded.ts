/**
 * Der Text mit aufgelösten Prozentzeichen, wie ein Pfad in einer Adresse steht (`%20` für ein Leerzeichen). Anders als
 * `decodeURIComponent` wirft es nie: Was keine gültige Folge ist, bleibt, wie es dasteht.
 */
export const percentDecoded = (text: string): string =>
  text.replace(/(?:%[0-9a-f]{2})+/gi, (codes) => {
    try {
      return decodeURIComponent(codes)
    } catch {
      return codes
    }
  })

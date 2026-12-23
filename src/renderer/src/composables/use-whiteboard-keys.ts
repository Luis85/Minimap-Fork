/** Die Tasten des Whiteboards am Fenster (app-whiteboards/02); was sie bedeuten, steht in `whiteboard/keys.ts`. */
import { isTypingTarget } from '../util/typing-target'
import { whiteboardKey, type WhiteboardAction } from '../whiteboard/keys'
import { useOverlay } from './use-overlay'
import { useWindowKey } from './use-window-key'

/** Die Tasten des Whiteboards (app-whiteboards/02): Es liegt im Stapel der Overlays, die App darunter bekommt keine. */
export function useWhiteboardKeys(run: (action: WhiteboardAction) => void): void {
  const overlay = useOverlay('dialog')
  useWindowKey(
    (event) => {
      if (isTypingTarget(event.target as HTMLElement | null)) return
      const action = whiteboardKey(event)
      if (!action) return
      event.preventDefault()
      event.stopPropagation()
      run(action)
    },
    { owner: overlay, capture: true }
  )
}

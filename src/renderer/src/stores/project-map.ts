import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { boardWatchMap } from '../../../shared/agent-api/operations/watch-the-board'
import { followStream } from '../app/follow-stream'
import type { MapData } from '../../../shared/project-map'

function empty(): MapData {
  return { nodes: [], folded: {} }
}

export const useProjectMapStore = defineStore('project-map', () => {
  const data = shallowRef<MapData>(empty())
  const state = ref<'ready' | 'loading' | 'failed'>('loading')
  let stop: (() => void) | undefined

  function hide() {
    stop?.()
    stop = undefined
  }
  function reset() {
    hide()
    data.value = empty()
    state.value = 'loading'
  }
  function show(days = 30) {
    hide()
    let shown = false
    function use(next: MapData) {
      shown = true
      data.value = next
      state.value = 'ready'
    }
    stop = followStream<typeof boardWatchMap>(
      'board.watch-map',
      { days },
      {
        snapshot: use,
        change: use,
        failed() {
          // Eine Karte, die schon da ist, bleibt stehen, bis der nächste Versuch gelingt.
          if (shown) return
          data.value = empty()
          state.value = 'failed'
        }
      }
    )
  }
  return { data, state, show, hide, reset }
})

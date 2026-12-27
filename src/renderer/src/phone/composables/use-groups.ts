/** Eigene Gruppen (remote-control/120): welche es gibt, welche gerade einen Namen bekommt und wohin ein Gespräch geht. */
import { computed, shallowRef, type ShallowRef } from 'vue'
import type { RemoteGroup, RemoteGroupOrder } from '../../../../shared/remote/groups'
import { orderGroup, type GroupRefusal } from '../api/groups'
import type { ChatTree } from '../sessions/tree'
import { useConnection } from './use-connection'

/** Mit `group` bekommt sie einen anderen Namen, sonst entsteht eine neue; `tree` kommt gleich hinein. */
export interface GroupEditing {
  group?: RemoteGroup
  tree?: ChatTree
}
interface Around {
  list: Readonly<ShallowRef<RemoteGroup[]>>
  /** Lädt Sessions und Gruppen neu. */
  refresh: () => Promise<unknown>
  /** Sagt über der Liste, warum es nicht ging. */
  refused: (reason: GroupRefusal) => void
}

const idsOf = ({ members }: ChatTree): string[] => members.map(({ id }) => id)

export function useGroups({ list, refresh, refused }: Around) {
  const { send, device } = useConnection()
  const open = shallowRef<GroupEditing>()
  async function order(wanted: RemoteGroupOrder): Promise<GroupRefusal | undefined> {
    const reason = await orderGroup(send, wanted)
    await refresh()
    return reason
  }
  return {
    list,
    /** Ohne das Recht dazu geht das offene Feld wieder zu. */
    editing: computed(() => (device.value.control ? open.value : undefined)),
    edit: (what: GroupEditing | undefined): void => void (open.value = what),
    /** Ohne Grund steht der Name. */
    save: (name: string, { group, tree }: GroupEditing) =>
      order(
        group ? { do: 'rename', group: group.id, name } : { do: 'create', name, ...(tree && { sessions: idsOf(tree) }) }
      ),
    remove: ({ id }: RemoteGroup) => order({ do: 'delete', group: id }),
    /** Legt ein Gespräch mit allen Zweigen in die Gruppe, ohne `group` in keine. */
    async put(tree: ChatTree, group: string | undefined): Promise<void> {
      const reason = await order({ do: 'put', sessions: idsOf(tree), ...(group && { group }) })
      if (reason) refused(reason)
    }
  }
}

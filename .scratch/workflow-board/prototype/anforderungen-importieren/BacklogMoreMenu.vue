<script setup lang="ts">
/**
 * „⋯“ in der Kopfzeile des Feature Backlogs (Spec Entscheidung 12): ein kleines Menü mit „Anforderungen importieren …“.
 * Die Kopfzeile hat heute kein Menü; beim Bau (workflow-board/62) kommt der Knopf in `FeatureBacklogHeader.vue` und
 * der Eintrag ins Befehls-Register, damit ihn auch die Suche findet.
 */
import { nextTick, ref, useId } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { usePopupMenu } from '@src/renderer/src/composables/use-popup-menu'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { placeWithoutAnchor } from '@src/renderer/src/terminal/anchor-placement'

const emit = defineEmits<{ import: [] }>()
const t = useMessages()
const menuId = useId()

const root = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const items = ref<HTMLButtonElement[]>([])
const menu = ref<HTMLElement>()
const { open, hide, onToggleKey, onMenuKey } = usePopupMenu(root, toggle, {
  items: () => items.value,
  show: () => void show(true),
  letters: false
})

async function show(focusFirst: boolean): Promise<void> {
  open.value = true
  await nextTick()
  placeWithoutAnchor(menu.value, toggle.value, { align: 'end' })
  if (focusFirst) items.value[0]?.focus()
}

function pick(): void {
  hide(true)
  emit('import')
}
</script>

<template>
  <div ref="root" class="backlog-more">
    <button
      ref="toggle"
      type="button"
      class="button quiet square"
      :aria-label="t.workflow.requirementsImport.more"
      :title="t.workflow.requirementsImport.more"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="open ? hide(false) : show(false)"
      @keydown="onToggleKey"
    >
      <AppIcon name="more" />
    </button>
    <div v-if="open" :id="menuId" ref="menu" class="menu popup-menu" role="menu" @keydown="onMenuKey">
      <button ref="items" type="button" role="menuitem" class="menu-item" data-command="backlog-import" @click="pick">
        {{ t.workflow.requirementsImport.open }}
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Die Kopfzeile schneidet ab: Das Menü steht fest am Knopf, rechtsbündig (wie `SessionFilterMenu.vue`). */
.backlog-more {
  display: inline-flex;
}

.backlog-more > .button {
  anchor-name: --backlog-more;
}

.menu {
  position: fixed;
  position-anchor: --backlog-more;
  top: calc(anchor(bottom) + 4px);
  right: anchor(right);
  position-try-fallbacks: flip-inline;
  z-index: 60;
}

.menu-item {
  display: flex;
  padding: 0 10px;
  white-space: nowrap;
}
</style>

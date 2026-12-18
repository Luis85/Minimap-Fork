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

const emit = defineEmits<{ import: [] }>()
const t = useMessages()
const menuId = useId()

const root = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const items = ref<HTMLButtonElement[]>([])
const { open, hide, onToggleKey, onMenuKey } = usePopupMenu(root, toggle, {
  items: () => items.value,
  show: () => void show(true),
  letters: false
})

async function show(focusFirst: boolean): Promise<void> {
  open.value = true
  await nextTick()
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
    <div v-if="open" :id="menuId" class="menu popup-menu" role="menu" @keydown="onMenuKey">
      <button ref="items" type="button" role="menuitem" class="menu-item" data-command="backlog-import" @click="pick">
        <AppIcon name="down" class="small" /> {{ t.workflow.requirementsImport.open }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.backlog-more {
  position: relative;
}

.menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 5;
}

.menu-item {
  display: flex;
  padding: 0 10px;
  white-space: nowrap;
}
</style>

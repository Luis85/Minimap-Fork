<script setup lang="ts">
/** Der gemeinsame Rahmen der Dialoge: echter ModalDialog mit Kopf, Inhalt und Knöpfen. */
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'

defineProps<{ title: string; subtitle?: string; confirm: string; blocked?: boolean; danger?: boolean; wide?: boolean }>()
const emit = defineEmits<{ close: []; confirm: [] }>()
</script>
<template>
  <ModalDialog class="modal-dialog form-dialog frame" :class="{ wide }" aria-labelledby="skill-dialog-title" @close="emit('close')">
    <form @submit.prevent="emit('confirm')">
      <header class="dialog-heading">
        <div>
          <h1 id="skill-dialog-title">{{ title }}</h1>
          <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
        </div>
        <button class="button quiet close" type="button" aria-label="Schließen" @click="emit('close')"><AppIcon name="close" /></button>
      </header>
      <div class="content"><slot /></div>
      <footer class="dialog-actions">
        <button class="button quiet" type="button" @click="emit('close')">Abbrechen</button>
        <slot name="actions" />
        <button v-if="confirm" type="submit" class="button" :class="danger ? 'danger' : 'primary'" :disabled="blocked">{{ confirm }}</button>
      </footer>
    </form>
  </ModalDialog>
</template>
<style scoped>
.frame {
  width: min(528px, calc(100vw - 32px));
}
.frame.wide {
  width: min(820px, calc(100vw - 32px));
}
form {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 34px);
}
.content {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 16px;
  overflow: auto;
}
</style>

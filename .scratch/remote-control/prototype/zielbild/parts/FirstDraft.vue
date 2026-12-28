<script setup lang="ts">
/** C5. Vor der ersten Übergabe sieht man alle Angaben, die der Agent im neuen Gespräch bekommen soll. */
import { computed } from 'vue'
import { agentBlock, assistant, hasReadingList, revision, sendToStudio, startBlock } from '../first-project'
import { back, go, s } from '../store'
import NativeField from './NativeField.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from './ScreenBody.vue'
import ScreenTop from './ScreenTop.vue'

const first = computed(() => s.first!)
const editing = computed(() => !revision.value || revision.value.result === 'revise')
const blocked = computed(() => startBlock.value || agentBlock.value)
</script>

<template>
  <ScreenTop title="Entwurf">{{ first.name }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <section>
        <h2 class="font-semibold text-highlighted">Erste Idee</h2>
        <p class="mt-1 wrap-anywhere">{{ first.idea }}</p>
      </section>
      <details v-if="first.revisions.length" :open="revision?.result === 'revise'">
        <summary class="cursor-pointer py-3 font-semibold text-primary">Prüfstände · {{ first.revisions.length }}</summary>
        <section v-for="stand of first.revisions" :key="stand.number" class="grid gap-1 border-t border-default py-2">
          <h3 class="font-semibold">
            Stand {{ stand.number }} ·
            {{ stand.result === 'accepted' ? 'bestätigt' : stand.result === 'revise' ? 'Änderung gewünscht' : 'offen' }}
          </h3>
          <p class="wrap-anywhere">{{ stand.goal }}</p>
          <p class="wrap-anywhere text-muted">{{ stand.observation }}</p>
        </section>
      </details>
      <template v-if="editing">
        <NativeField
          v-model="first.criterion"
          label="Prüfziel"
          required
          :rows="3"
          :help="
            !first.criterion.trim() || hasReadingList(first.criterion)
              ? undefined
              : 'Prüfe deinen Entwurf außerhalb des Clickdummys. Im Prüfchat hältst du das Ergebnis fest.'
          "
        />
        <p class="text-sm text-muted">{{ assistant?.name }} erhält nur Idee und Prüfziel. Die Dateien bleiben unverändert.</p>
        <p v-if="blocked" role="alert" class="text-warning">{{ blocked }}</p>
      </template>
    </div>
  </ScreenBody>
  <ScreenDock class="form-actions grid">
    <UButton v-if="editing" block :disabled="!!blocked || !first.criterion.trim()" @click="sendToStudio">{{
      revision ? 'Neue Fassung prüfen' : 'Prüfchat starten'
    }}</UButton>
    <UButton v-else-if="revision" block @click="go('C3', revision.chat)">Prüfchat öffnen</UButton>
    <UButton block variant="ghost" color="neutral" @click="back">Zum Gespräch</UButton>
  </ScreenDock>
</template>

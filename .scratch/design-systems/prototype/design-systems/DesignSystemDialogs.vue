<script setup lang="ts">
/**
 * Die Dialoge des Entwurfs: „Neue Session“ mit vorbelegtem Startauftrag für „Aus Beschreibung“ und „Aus dem Projekt
 * ableiten“ (D8, D21), „DESIGN.md importieren“, „Duplizieren“, „DESIGN.md einrichten“ mit „Verknüpfen“ vorgewählt
 * (D13), „Löschen“ mit Umhängen (D15) und „Designsystem wählen“ am Prototyp (D11).
 */
import { computed, ref, watch } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import '@src/renderer/src/components/studio/studio-dialog.css'
import { useModel } from './model'

const { model, t } = useModel()
const app = useMessages()
const s = model.state
const dialog = computed(() => s.dialog)

const name = ref('')
const description = ref('')
const request = ref('')
const requestEdited = ref(false)
const file = ref('')
const linkMode = ref<'link' | 'import'>('link')
const target = ref<string | null>(null)

const others = computed(() => (dialog.value?.kind === 'delete' ? s.systems.filter((x) => x.id !== (dialog.value as { id: string }).id) : []))
const affected = computed(() => (dialog.value?.kind === 'delete' ? model.linked(dialog.value.id) : []))
const importable = computed(() => [...new Set([...s.unset, 'packages/ui/DESIGN.md'])])

const folderOf = (value: string) =>
  `.minimap/studio/design-systems/ds-01jfx9${value.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) || 'neu'}`

function draftRequest(): string {
  const kind = dialog.value?.kind
  const extra = kind === 'derive' ? t.deriveExtra : `${t.describeExtra}\n\n${description.value}`
  return t.requestText(name.value || '…', folderOf(name.value), extra)
}

watch(
  dialog,
  (now) => {
    requestEdited.value = false
    description.value = ''
    linkMode.value = 'link'
    if (!now) return
    if (now.kind === 'describe') name.value = 'Kundenportal dunkel'
    if (now.kind === 'derive') name.value = 'Minimap'
    if (now.kind === 'import') {
      file.value = importable.value[0] ?? ''
      name.value = 'Marke'
    }
    if (now.kind === 'duplicate') name.value = t.duplicateDialog.copy(model.system(now.from)?.name ?? '')
    if (now.kind === 'link') name.value = now.file === 'DESIGN.md' ? 'Minimap' : 'Marke'
    if (now.kind === 'delete') target.value = s.defaultId === now.id ? (others.value[0]?.id ?? null) : s.defaultId
    if (now.kind === 'choose') target.value = model.prototype(now.prototype)?.designSystem ?? s.defaultId
    if (now.kind === 'describe') description.value = 'Dunkle Variante des Kundenportals für den Abendmodus, gleiche Komponenten.'
    request.value = draftRequest()
  },
  { immediate: true }
)
watch([name, description], () => {
  if (!requestEdited.value) request.value = draftRequest()
})

const title = computed(() => {
  const kind = dialog.value?.kind
  if (kind === 'describe' || kind === 'derive') return t.newSession.title
  if (kind === 'import') return t.importDialog.title
  if (kind === 'duplicate') return t.duplicateDialog.title
  if (kind === 'link') return t.linkDialog.title
  if (kind === 'delete') return t.deleteDialog.title
  return t.chooseDialog.title
})
const subtitle = computed(() => {
  const d = dialog.value
  if (!d) return ''
  if (d.kind === 'describe') return t.newSession.describeSubtitle
  if (d.kind === 'derive') return t.newSession.deriveSubtitle
  if (d.kind === 'link') return d.file
  if (d.kind === 'delete') return model.system(d.id)?.name ?? ''
  if (d.kind === 'choose') return model.prototype(d.prototype)?.name ?? ''
  if (d.kind === 'duplicate') return model.system(d.from)?.name ?? ''
  return ''
})
const submitLabel = computed(() => {
  const kind = dialog.value?.kind
  if (kind === 'describe' || kind === 'derive') return t.newSession.start
  if (kind === 'import') return t.importDialog.submit
  if (kind === 'duplicate') return t.duplicateDialog.submit
  if (kind === 'link') return t.linkDialog.submit
  if (kind === 'delete') return t.deleteDialog.submit
  return t.chooseDialog.submit
})
const needsName = computed(() => ['describe', 'derive', 'import', 'duplicate', 'link'].includes(dialog.value?.kind ?? ''))
const canSubmit = computed(() => !needsName.value || !!name.value.trim())

function close(): void {
  s.dialog = null
}

function submit(): void {
  const d = dialog.value
  if (!d || !canSubmit.value) return
  close()
  if (d.kind === 'describe' || d.kind === 'derive') model.add(name.value.trim(), { session: true })
  if (d.kind === 'import') model.add(name.value.trim(), {})
  if (d.kind === 'duplicate') model.add(name.value.trim(), { copyOf: d.from })
  if (d.kind === 'link') {
    s.unset = s.unset.filter((f) => f !== d.file)
    model.add(name.value.trim(), linkMode.value === 'link' ? { linkedFile: d.file } : {})
  }
  if (d.kind === 'delete' && target.value) model.remove(d.id, target.value)
  if (d.kind === 'choose') model.choose(d.prototype, target.value)
}
</script>

<template>
  <ModalDialog
    v-if="dialog"
    :key="dialog.kind"
    class="modal-dialog form-dialog studio-dialog ds-dialog"
    aria-labelledby="ds-dialog-title"
    @close="close"
  >
    <header class="dialog-heading">
      <div class="heading-text">
        <h1 id="ds-dialog-title">{{ title }}</h1>
        <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
      </div>
      <button type="button" class="button quiet close" :aria-label="app.sessionDialogs.closeDialog" @click="close">
        <AppIcon name="close" />
      </button>
    </header>
    <form @submit.prevent="submit">
      <div class="fields">
        <template v-if="dialog.kind === 'link'">
          <div class="choices" role="radiogroup">
            <label class="choice"><input v-model="linkMode" type="radio" value="link" />{{ t.linkDialog.link }}</label>
            <label class="choice"><input v-model="linkMode" type="radio" value="import" />{{ t.linkDialog.import }}</label>
          </div>
        </template>
        <template v-if="dialog.kind === 'import'">
          <fieldset class="group">
            <legend>{{ t.importDialog.file }}</legend>
            <label v-for="path in importable" :key="path" class="choice">
              <input v-model="file" type="radio" :value="path" /><code>{{ path }}</code>
            </label>
          </fieldset>
        </template>
        <label v-if="needsName" class="field">
          <span>{{ t.newSession.name }}</span>
          <input v-model="name" type="text" />
        </label>
        <label v-if="dialog.kind === 'describe'" class="field">
          <span>{{ t.newSession.description }}</span>
          <textarea v-model="description" rows="3"></textarea>
        </label>
        <label v-if="dialog.kind === 'describe' || dialog.kind === 'derive'" class="field">
          <span>{{ t.newSession.request }}</span>
          <textarea v-model="request" rows="7" class="request" @input="requestEdited = true"></textarea>
        </label>
        <template v-if="dialog.kind === 'delete'">
          <template v-if="affected.length">
            <label class="field">
              <span>{{ t.deleteDialog.move(affected.length) }}</span>
              <select v-model="target">
                <option v-for="x in others" :key="x.id" :value="x.id">
                  {{ x.name }}{{ s.defaultId === x.id ? t.idea.defaultSuffix : '' }}
                </option>
              </select>
            </label>
            <ul class="affected">
              <li v-for="p in affected" :key="p.id">{{ p.name }}</li>
            </ul>
          </template>
        </template>
        <fieldset v-if="dialog.kind === 'choose'" class="group">
          <legend class="visually-hidden">{{ t.chooseDialog.title }}</legend>
          <label v-for="x in s.systems" :key="x.id" class="choice">
            <input v-model="target" type="radio" :value="x.id" />
            <span>{{ x.name }}</span>
            <small v-if="s.defaultId === x.id">{{ t.isDefault }}</small>
          </label>
          <label class="choice">
            <input v-model="target" type="radio" :value="null" />
            <span>{{ t.bar.none }}</span>
          </label>
        </fieldset>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button" @click="close">{{ t.newSession.cancel }}</button>
        <button type="submit" class="button" :class="dialog.kind === 'delete' ? 'danger' : 'primary'" :disabled="!canSubmit">
          {{ submitLabel }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.field {
  display: grid;
  gap: 4px;
}

.field > span,
legend {
  color: var(--muted);
  font-size: var(--text-s);
}

.field textarea {
  width: 100%;
  box-sizing: border-box;
}

.request {
  font-family: var(--mono);
  font-size: var(--text-s);
}

.group {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
}

.choices {
  display: flex;
  gap: 16px;
}

.choice {
  display: flex;
  gap: 8px;
  align-items: center;
}

.choice small {
  color: var(--accent);
}

.affected {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}
</style>

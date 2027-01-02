<script setup lang="ts">
/** Das Formular eines Agenten, von oben: wer er ist, womit er läuft, was er darf. */
import { computed, useTemplateRef, watch } from 'vue'
import type { AgentTemplate } from '../../../../../shared/agent-editing'
import { inboxActivations, inboxProfileModels } from '../../../../../shared/agent-inbox/profile-edit'
import type { InboxProfileFields } from '../../../../../shared/agent-inbox/profile-edit'
import { namesOwnModels, offeredCapabilities, offeredEfforts } from '../../../../../shared/agent-inbox/profile-fields'
import { profileProviders } from '../../../../../shared/agent-profiles/model'
import { modelAliases } from '../../../../../shared/new-session'
import { shownModel, toggled, withProvider, type AgentDraft } from '../../agents/agent-fields'
import { useRemoteText } from '../../composables/use-remote-text'
import AgentAvatarPicker from '../../../agent-avatars/AgentAvatarPicker.vue'
import { currentLanguage } from '../../../composables/use-i18n'
import AbilityField from './AbilityField.vue'
import FormField from '../ui/FormField.vue'
import SelectField from '../ui/SelectField.vue'

const props = defineProps<{
  draft: AgentDraft
  /** Zur Wahl, solange es ihn noch nicht gibt. */
  templates: AgentTemplate[]
  /** An wen er schreiben kann: Adresse und Name. */
  targets: { value: string; label: string }[]
  /** Nur lesen, oder es speichert gerade. */
  locked: boolean
  /** Was nach einem Versuch nicht stimmt, je Feld. */
  errors: { name?: string | undefined; prompt?: string | undefined }
}>()
const emit = defineEmits<{
  write: [part: Partial<InboxProfileFields>]
  template: [id: string]
  avatarBusy: [busy: boolean]
}>()
function changeAvatar(avatar: string | undefined) {
  if (!props.locked) emit('write', { avatar, removeAvatar: avatar === undefined ? true : undefined })
}
const t = useRemoteText()
const fields = computed(() => props.draft.fields)
const provider = computed(() => fields.value.provider ?? 'claude-code')
const mailbox = computed(() => provider.value === 'mailbox')
const named = <Value extends string>(values: readonly Value[], words: Record<Value, string>) =>
  values.map((value) => ({ value, name: words[value] }))
const words = computed(() => t.value.agents)
const templates = computed(() => [
  { value: '', name: words.value.noTemplate },
  ...props.templates.map(({ id, name }) => ({ value: id, name }))
])
const providers = computed(() => named(profileProviders, words.value.providers))
const models = computed(() =>
  inboxProfileModels.map((value) => ({
    value,
    name: value === 'default' ? words.value.standard : modelAliases[value].name
  }))
)
const efforts = computed(() => named(offeredEfforts(provider.value), words.value.efforts))
const rights = computed(() => named(offeredCapabilities(provider.value), words.value.right))
const activations = computed(() => named(inboxActivations, words.value.activations))
const name = useTemplateRef('name')
const prompt = useTemplateRef('prompt')
/** Der Versuch führt zu dem Feld, an dem er scheiterte; erst danach ist das Formular wieder offen. */
watch(
  () => props.errors,
  (errors) => {
    if (errors.name) name.value?.focus()
    else if (errors.prompt) prompt.value?.focus()
  },
  { flush: 'post' }
)
</script>

<template>
  <fieldset :disabled="locked" class="m-0 grid min-w-0 gap-5 border-0 p-0">
    <SelectField
      v-if="props.templates.length"
      :label="words.template"
      :value="draft.template"
      :options="templates"
      :locked="locked"
      @pick="$emit('template', $event)"
    />
    <FormField v-slot="{ field }" :label="words.name" :error="errors.name">
      <input
        v-bind="field"
        ref="name"
        type="text"
        :value="fields.name"
        maxlength="120"
        autocomplete="off"
        enterkeyhint="next"
        @input="emit('write', { name: ($event.target as HTMLInputElement).value })"
      />
    </FormField>
    <AgentAvatarPicker
      :name="fields.name"
      :avatar="fields.avatar"
      :language="currentLanguage()"
      :disabled="locked"
      @busy="emit('avatarBusy', $event)"
      @change="changeAvatar"
    />
    <FormField :label="words.description">
      <input
        type="text"
        :value="fields.description"
        maxlength="1000"
        autocomplete="off"
        @input="emit('write', { description: ($event.target as HTMLInputElement).value })"
      />
    </FormField>
    <FormField v-if="!mailbox" v-slot="{ field }" :label="words.prompt" :error="errors.prompt">
      <textarea
        v-bind="field"
        ref="prompt"
        class="field-sizing-content max-h-[60dvh] min-h-40 resize-y leading-normal"
        :value="fields.body"
        rows="6"
        @input="emit('write', { body: ($event.target as HTMLTextAreaElement).value })"
      />
    </FormField>
    <section>
      <h2 class="m-0 mb-2 text-base font-semibold text-highlighted">{{ words.run }}</h2>
      <div class="grid grid-cols-2 gap-3 max-[359px]:grid-cols-1">
        <SelectField
          :label="words.provider"
          :value="provider"
          :options="providers"
          :locked="locked"
          @pick="emit('write', withProvider(fields, $event))"
        />
        <template v-if="!mailbox">
          <FormField v-if="namesOwnModels(provider)" :label="words.model">
            <input
              type="text"
              :value="shownModel(fields)"
              :placeholder="words.standard"
              maxlength="200"
              autocapitalize="off"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              @input="emit('write', { model: ($event.target as HTMLInputElement).value || 'default' })"
            />
          </FormField>
          <SelectField
            v-else
            :label="words.model"
            :value="shownModel(fields)"
            :options="models"
            :locked="locked"
            @pick="emit('write', { model: $event })"
          />
          <SelectField
            :label="words.effort"
            :value="fields.effort"
            :options="efforts"
            :locked="locked"
            @pick="emit('write', { effort: $event })"
          />
          <SelectField
            :label="words.rights"
            :value="fields.capabilityProfile"
            :options="rights"
            :locked="locked"
            @pick="emit('write', { capabilityProfile: $event })"
          />
          <SelectField
            :label="words.activation"
            :value="fields.activation"
            :options="activations"
            :locked="locked"
            @pick="emit('write', { activation: $event })"
          />
        </template>
      </div>
    </section>
    <section role="group" aria-labelledby="agent-targets">
      <h2 id="agent-targets" class="m-0 mb-1 text-base font-semibold text-highlighted">{{ words.targets }}</h2>
      <label v-for="target in targets" :key="target.value" class="flex min-h-11 items-center gap-3"
        ><input
          type="checkbox"
          class="m-0 size-5 flex-none"
          :checked="fields.allowedTargets.includes(target.value)"
          @change="emit('write', { allowedTargets: toggled(fields.allowedTargets, target.value) })"
        /><span class="min-w-0 wrap-anywhere">{{ target.label }}</span></label
      >
    </section>
    <AbilityField
      :label="words.abilities"
      :abilities="fields.capabilities ?? []"
      @write="emit('write', { capabilities: $event })"
    />
  </fieldset>
</template>

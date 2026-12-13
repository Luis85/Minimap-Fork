<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { Monitor, Files, Users, ListChecks, PanelRightClose, PanelRightOpen } from '@lucide/vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativePlan } from '../../../../shared/sessions/native-plan'
import type { Draft } from '../../sessions/native-queue'
import { useNativeDesk, type Companion } from '../../composables/use-native-desk'
import { useMessages } from '../../composables/use-i18n'
import NativeCompanions from './NativeCompanions.vue'
const props = defineProps<{
  sessionId: SessionId
  snapshot: NativeSnapshot | undefined
  draft: Draft
  title: string
  cwd?: string | undefined
  capabilities: NativeCapabilities | undefined
  disabled: boolean
  busy: boolean
  planPanel:
    | { plan: NativePlan; draft: Draft; locked: boolean; capabilities: NativeCapabilities | undefined }
    | undefined
}>()
const emit = defineEmits<{ focus: []; implement: []; dismiss: [] }>()
const messages = useMessages()
const t = computed(() => ({ ...messages.value.nativeActions, ...messages.value.nativeDesk }))
const { active, collapsed, visited, show, close } = useNativeDesk(
  props.sessionId,
  () => props.cwd,
  () => !!props.planPanel
)
const icons = { preview: Monitor, changes: Files, team: Users, plan: ListChecks }
const choices = computed<Companion[]>(() =>
  props.planPanel ? ['preview', 'changes', 'team', 'plan'] : ['preview', 'changes', 'team']
)
const desk = computed(() => (props.disabled ? undefined : active.value))
const inlinePlan = computed(() => (!collapsed.value && desk.value === 'plan' ? undefined : props.planPanel))
const visible = computed(() => !props.disabled && active.value && !collapsed.value)
const panel = useTemplateRef('panel')
function hide() {
  collapsed.value = true
  void nextTick(() => emit('focus'))
}
function finish(key: Companion, focus = false) {
  close(key)
  if (focus) void nextTick(() => emit('focus'))
}
watch([active, collapsed], () => {
  if (visible.value) void nextTick(() => panel.value?.focus({ preventScroll: true }))
})
</script>
<template>
  <div class="native-workspace" :class="{ expanded: visible }">
    <div class="lane"><slot :inline-plan="inlinePlan" /></div>
    <template v-if="desk && snapshot">
      <button
        v-if="collapsed"
        class="button restore-desk"
        type="button"
        :aria-label="t.restore"
        @click="collapsed = false"
      >
        <PanelRightOpen :size="14" />{{ t[desk] }}
      </button>
      <aside
        v-show="!collapsed"
        ref="panel"
        class="native-desk"
        :aria-label="t.workspace"
        tabindex="-1"
        @keydown.esc.self.prevent="hide"
      >
        <nav :aria-label="t.workspace">
          <button
            v-for="item of choices"
            :key="item"
            type="button"
            class="button quiet"
            :data-companion="item"
            :title="t[item]"
            :aria-label="t[item]"
            :aria-pressed="active === item"
            @click="show(item)"
          >
            <component :is="icons[item]" :size="15" aria-hidden="true" /><span v-if="active === item">{{
              t[item]
            }}</span>
          </button>
          <button class="button quiet square fold" type="button" :title="t.hide" :aria-label="t.hide" @click="hide">
            <PanelRightClose :size="15" />
          </button>
        </nav>
        <NativeCompanions
          :snapshot="snapshot"
          :draft="draft"
          :title="title"
          :cwd="cwd"
          :disabled="disabled"
          :busy="busy"
          :capabilities="capabilities"
          :plan-panel="planPanel"
          :active="desk"
          :visited="visited"
          :collapsed="collapsed"
          @finish="finish"
          @implement="emit('implement')"
          @dismiss="emit('dismiss')"
        />
      </aside>
    </template>
  </div>
</template>
<style scoped>
.native-workspace {
  display: flex;
  position: relative;
  min-width: 0;
  min-height: 0;
  flex: 1;
  container: workspace / inline-size;
  background: var(--base);
}
.lane {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.native-desk {
  width: 53%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-left: 1px solid var(--line);
  container: desk / inline-size;
  outline: none;
}
nav {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 5px 8px;
  border-bottom: 1px solid var(--line);
  flex-wrap: wrap;
}
nav .button {
  min-height: 28px;
  padding: 3px 8px;
  font-size: var(--text-s);
  gap: 6px;
  color: var(--muted);
}
nav .button[aria-pressed='true'] {
  background: var(--selected);
  color: var(--accent);
}
.fold {
  margin-left: auto;
}
.restore-desk {
  position: absolute;
  right: 12px;
  top: 50px;
  z-index: 2;
  gap: 6px;
  font-size: var(--text-s);
  min-height: 28px;
}
@container workspace (max-width:820px) {
  .native-desk {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: auto;
    border: 0;
  }
  .expanded > .lane {
    visibility: hidden;
  }
}
</style>

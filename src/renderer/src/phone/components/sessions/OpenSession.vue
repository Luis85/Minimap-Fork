<script setup lang="ts">
/** Die offene Session mit ihren Wegen: zurück, in die Mindmap, zum Pull Request, in einen neuen Chat. */
import { answerKey } from '../../composer/composer-places'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { sessionInSight } from '../../route'
import OpenImage from '../chat/OpenImage.vue'
import SessionView from './SessionView.vue'

const t = useRemoteText()
const { navigation, opened, sessions, starts } = usePhone()
const { route, go, origin } = navigation
const { session } = opened
const { rows, drafts, draftOf } = sessions
const { starting, problem } = starts

/** Mit dem Chat gingen seine Zweige. */
function leave(id: string): void {
  sessions.archived(id)
  go(origin())
}
</script>

<template>
  <SessionView
    v-if="session"
    :session="session"
    :covered="sessionInSight(route) !== session.id"
    :rows="rows"
    :next="sessions.nextAfter(session.id)"
    :begin="starts.begin"
    :starting="starting"
    :unstarted="problem"
    :draft="draftOf(session.id)"
    :reply="draftOf(answerKey(session.id))"
    :shows-draft="!!route.draft"
    :about="!!route.about"
    :menu="route.menu"
    :delivered="sessions.clearDraft"
    @update:draft="drafts.set(session.id, $event)"
    @update:reply="drafts.set(answerKey(session!.id), $event)"
    @update:shows-draft="navigation.showDraft"
    @update:about="navigation.showAbout"
    @update:menu="navigation.showMenu"
    @understood="starts.understood"
    @retry="starts.again"
    @archived="leave(session.id)"
    @map="navigation.openMap(session)"
    @open="navigation.openSession"
    @next="navigation.openNext"
    @pull="(number, known) => navigation.openPull(session!.project, number, known)"
    @continue="go({ ...origin(), session, form: true, from: $event })"
    @device="navigation.toSettings"
    @back="navigation.closeSession(session.id)"
    @gone="navigation.lost(origin(), t.gone)"
  >
    <OpenImage v-if="route.picture" :session="session.id" :picture="route.picture" @close="navigation.closePicture()" />
  </SessionView>
</template>

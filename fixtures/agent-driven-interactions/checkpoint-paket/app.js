// Prüfseite für Ticket 09: füllt Schritt und Felder aus dem Checkpoint und meldet jede Eingabe als neuen Stand.
const loaded = new Promise((done) => document.addEventListener('DOMContentLoaded', done, { once: true }))
window.__ready = Promise.all([globalThis.minimap.restoreState(), loaded]).then(([state]) => {
  if (state) {
    document.getElementById('schritt').textContent = state.step || 'start'
    for (const [id, value] of Object.entries(state.values || {})) {
      const field = document.getElementById(id)
      if (field) field.value = String(value)
    }
  }
  const save = () =>
    globalThis.minimap.saveState({
      step: document.getElementById('schritt').textContent,
      values: { name: document.getElementById('name').value, ort: document.getElementById('ort').value }
    })
  document.addEventListener('input', save)
  return 'bereit'
})

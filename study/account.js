let signed = false
const synced = new Set()
async function api(name, body) {
  const res = await fetch(
    '/api/' + name,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : { signal: AbortSignal.timeout(3500) },
  )
  if (!res.ok) throw Error('Account unavailable')
  return res.json()
}
export async function record(number) {
  if (!signed || synced.has(number)) return
  synced.add(number)
  try {
    await api('progress', { number })
  } catch {
    synced.delete(number)
    document.getElementById('login').title =
      'Progress sync failed. Reload to reconnect.'
  }
}
export async function connect(apply) {
  const button = document.getElementById('login')
  const dialog = document.createElement('dialog')
  dialog.className = 'accountBox'
  document.body.append(dialog)
  dialog.innerHTML =
    '<h2></h2><p></p><div class="row"><button class="primary"></button><button>Close</button></div>'
  const action = dialog.querySelector('button')
  dialog.querySelector('button:last-child').onclick = () => dialog.close()
  let available = false
  button.onclick = () => {
    dialog.querySelector('h2').textContent = signed
      ? 'Study account'
      : 'Sign in'
    dialog.querySelector('p').textContent = signed
      ? 'Completed lessons sync to your Google account. Code drafts stay in this browser.'
      : 'Sign in with Google to save completed lessons across devices. Your Python code stays on this device.'
    if (!available && !signed)
      dialog.querySelector('p').textContent =
        'Google sign-in is not configured on this server yet. You can study as a guest and keep your progress in this browser.'
    action.style.display = available || signed ? 'flex' : 'none'
    action.textContent = signed ? 'Sign out' : 'Continue with Google'
    dialog.showModal()
  }
  action.onclick = async () => {
    if (signed) {
      try {
        await api('logout', {})
        location.reload()
      } catch {
        dialog.querySelector('p').textContent = 'Could not sign out. Try again.'
      }
      return
    }
    const popup = window.open(
      '/api/google/start',
      'rlLogin',
      'popup,width=480,height=640',
    )
    if (!popup) {
      dialog.querySelector('p').textContent =
        'Allow pop-ups to continue with Google.'
      return
    }
    const timer = setInterval(async () => {
      if (!popup.closed) return
      clearInterval(timer)
      try {
        if ((await api('account')).signed) return location.reload()
      } catch {}
      dialog.querySelector('p').textContent =
        'Sign-in was not completed. Try again.'
    }, 500)
  }
  try {
    const info = await api('account')
    available = info.configured && info.matchingHost
    if (info.signed) {
      signed = true
      button.textContent = 'Account'
      for (const n of info.completed || []) synced.add(n)
      apply([...synced], info.scope)
    }
  } catch {}
}

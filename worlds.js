import { level, levels } from './learn.js'
const $ = (id) => document.getElementById(id)
export async function apiCall(path, data) {
  const r = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )
  const body = await r.json()
  if (!r.ok) throw Error(body.error || 'Please try again.')
  return body
}

function postcard(w, images) {
  const canvas = document.createElement('canvas')
  canvas.width = 550
  canvas.height = 340
  const g = canvas.getContext('2d')
  g.translate(275, 165)
  g.rotate(-0.08)
  g.scale(1, 0.72)
  g.translate(-220, -180)
  g.fillStyle = '#af6a40'
  g.beginPath()
  g.roundRect(0, 8, 440, 366, 12)
  g.fill()
  const pieces = []
  w.map.forEach((k, i) => {
    const x = (i % 11) * 40,
      y = Math.floor(i / 11) * 40
    g.fillStyle = i % 2 ? '#9de466' : '#89d354'
    g.beginPath()
    g.roundRect(x, y, 40, 40, 4)
    g.fill()
    if (k >= 0) pieces.push([k, x, y])
  })
  for (const [k, x, y] of pieces) {
    const img = new Image()
    img.onload = () => g.drawImage(img, x - 3, y - (k === 4 ? 26 : 14), 46, 55)
    img.src = images[k]
  }
  return canvas
}

export function communityUI({
  images,
  btn,
  show,
  icons,
  modal,
  openWorld,
  current,
  author,
  onAuth,
  build,
}) {
  let account = {},
    mine = false,
    latest = [],
    requestNumber = 0
  const gallery = $('gallery')
  async function refresh() {
    if (window.initialAccount) {
      const initial = window.initialAccount
      window.initialAccount = null
      account = await initial
      if (!account) {
        account = {}
        throw Error('Account unavailable')
      }
    } else account = await apiCall('account')
    $('signin').textContent = account.signed ? 'Account' : 'Sign in'
    return account
  }
  async function signIn() {
    show('Sign in', '<p>Checking sign-in…</p>')
    try {
      await refresh()
      if (account.signed) {
        show(
          'Your account',
          '<p>You’re signed in with Google. Your bot nickname is public on worlds and ranked scores.</p><p>' +
            account.remaining +
            ' of 3 uploads left today.</p>' +
            btn(
              'myWorlds',
              'boxes',
              'My worlds',
              () => {
                modal.close()
                browse(true)
              },
              'primary wide',
            ) +
            btn(
              'logout',
              '',
              'Sign out',
              async () => {
                await apiCall('logout', {})

                await refresh()
                modal.close()
                onAuth()
                if (!gallery.hidden) browse()
              },
              'soft wide',
            ),
        )
        return
      }
      if (!account.configured) {
        show(
          'Sign in with Google',
          '<p>Google sign-in hasn’t been configured on this server yet. You can explore and remix worlds. Publishing requires sign-in.</p>' +
            btn('closeAuth', '', 'Got it', () => modal.close(), 'primary wide'),
        )
        return
      }
      if (!account.matchingHost) {
        show(
          'Sign in with Google',
          '<p>Open the site at the address registered for Google sign-in. The host or port here is different.</p>',
        )
        return
      }
      show(
        'Sign in with Google',
        '<p>Only your bot nickname appears on published worlds. Your Google account lets you manage them across devices.</p>' +
          btn(
            'googleStart',
            '',
            'Continue with Google',
            () => {
              const popup = window.open(
                '/api/google/start',
                'rlGoogle',
                'popup,width=500,height=650',
              )
              const status = $('authStatus')
              if (!popup) {
                status.textContent = 'Allow popups to continue.'
                return
              }
              const button = modal.querySelector('[data-act=googleStart]')
              button.disabled = true
              status.textContent = 'Finish signing in in the Google window.'
              const until = Date.now() + 600000
              async function poll() {
                if (!button.isConnected) return
                try {
                  const current = await refresh()
                  if (current.signed) {
                    if (localStorage.walkthrough === '1')
                      await apiCall('walkthrough', {})
                    modal.close()
                    onAuth()
                    if (!gallery.hidden) browse()
                    return
                  }
                } catch {}
                if (Date.now() > until || popup.closed) {
                  button.disabled = false
                  status.textContent = 'Sign-in didn’t finish. Try again.'
                } else setTimeout(poll, 1200)
              }
              setTimeout(poll, 800)
            },
            'primary wide',
          ) +
          '<p role="status" id="authStatus"></p>',
      )
    } catch {
      show(
        'Sign in',
        '<p>Could not connect to Google sign-in. Please try again.</p>',
      )
    }
  }
  $('signin').onclick = signIn
  function publish() {
    if (!account.signed) return signIn()
    if (!account.remaining)
      return show(
        'Daily limit reached',
        '<p>You can publish three worlds per day. Uploads reset at midnight UTC.</p>',
      )
    const w = current()
    show(
      'Publish your world',
      '<div class="cardPreview" id="publishPreview"></div><label class="nickname">World title<input id="worldTitle" maxlength="40"></label><label class="nickname">Bot nickname<input id="worldAuthor" maxlength="16"></label><p>Your map, bot design, rewards and nickname will be public. Training history stays on this device.</p><p id="worldError" role="alert"></p>' +
        btn(
          'uploadWorld',
          'share-2',
          'Publish',
          async () => {
            const button = modal.querySelector('[data-act=uploadWorld]')
            button.disabled = true
            try {
              const by = $('worldAuthor').value.trim()
              await apiCall('worlds', {
                title: $('worldTitle').value.trim(),
                author: by,
                w,
              })
              localStorage.botName = by
              modal.close()
              browse(true)
            } catch (e) {
              $('worldError').textContent = e.message
              button.disabled = false
            }
          },
          'primary wide',
        ),
    )
    $('worldTitle').value = levels[w.i][0]
    $('worldAuthor').value = author()
    $('publishPreview').append(postcard(w, images))
  }
  function render() {
    const rows = mine ? latest.filter((r) => r.mine) : latest
    gallery.innerHTML =
      '<div class="shelf"><div class="row between"><div><h1>Worlds</h1><p>Find a challenge or share one you built.</p></div><div class="row">' +
      btn('newWorld', 'plus', 'Build a world', build, 'soft') +
      btn(
        'publish',
        'share-2',
        account.signed ? 'Publish world' : 'Sign in to publish',
        publish,
        'primary',
      ) +
      '</div></div>' +
      '<div class="row">' +
      btn(
        'allWorlds',
        '',
        'Explore',
        () => {
          mine = false
          render()
        },
        mine ? '' : 'active',
      ) +
      (account.signed
        ? btn(
            'ownWorlds',
            '',
            'My worlds',
            () => {
              mine = true
              render()
            },
            mine ? 'active' : '',
          )
        : '') +
      btn(
        'refreshWorlds',
        'rotate-ccw',
        '',
        () => browse(mine),
        '',
        'Refresh worlds',
      ) +
      (account.signed
        ? '<small>' +
          account.remaining +
          ' of 3 uploads left today · resets at 00:00 UTC</small>'
        : '') +
      '</div>' +
      '<div id="worldGrid"></div></div>'
    const grid = $('worldGrid')
    if (!rows.length) {
      const empty = document.createElement('p')
      empty.textContent = mine
        ? 'You haven’t published a world yet.'
        : 'No community worlds yet. Try one of these starter maps.'
      grid.before(empty)
    }
    const display =
      rows.length || mine
        ? rows
        : levels.map(([title], i) => ({
            title,
            w: level(i),
            author: 'Starter map',
            starter: true,
          }))
    display.forEach((r, i) => {
      const card = document.createElement('article')
      card.innerHTML =
        '<div class="cardPreview"></div><div class="row between"><div><h3></h3><small></small></div>' +
        btn('remix' + i, 'boxes', 'Remix', () => openWorld(r.w), 'soft') +
        '</div>' +
        (r.mine
          ? btn(
              'removeWorld' + i,
              'trash-2',
              'Unpublish',
              () =>
                show(
                  'Unpublish this world?',
                  '<p>This removes the public copy. Your daily upload count stays the same.</p>' +
                    btn(
                      'confirmRemove',
                      '',
                      'Unpublish',
                      async () => {
                        try {
                          await apiCall('worlds/remove', { id: r.id })
                          modal.close()
                          browse(mine)
                        } catch (e) {
                          modal.querySelector('p').textContent = e.message
                        }
                      },
                      'primary wide',
                    ),
                ),
              'wide',
            )
          : '')
      card.querySelector('h3').textContent = r.title
      card.querySelector('small').textContent = r.starter
        ? r.author
        : 'By ' + r.author
      card.firstChild.append(postcard(r.w, images))
      grid.append(card)
    })
    icons()
  }
  async function browse(own = false) {
    const id = ++requestNumber
    mine = own
    gallery.hidden = false
    document.querySelector('main').hidden = true
    $('actions').hidden = true
    for (const b of document.querySelectorAll('nav button'))
      b.classList.toggle('on', b.id === 'worlds')
    gallery.innerHTML = '<div class="shelf">Loading worlds…</div>'
    try {
      const [, rows] = await Promise.all([refresh(), apiCall('worlds')])
      if (id !== requestNumber || gallery.hidden) return
      latest = rows
      if (!account.signed) mine = false
      render()
    } catch {
      gallery.innerHTML =
        '<div class="shelf">Worlds couldn’t load. ' +
        btn('retryWorlds', '', 'Try again', () => browse(), 'soft') +
        '</div>'
    }
  }
  return { browse, refresh }
}

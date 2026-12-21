import { dailyGuide, dailyResults, slides } from './daily-guide.js'
const labQuery = new URLSearchParams(location.search)
const labSettings = {}
for (const name of ['alpha','gamma']) {
  const raw = labQuery.get(name)
  if(labQuery.has('sandbox') && raw && +raw >= 0 && +raw <= 1) labSettings[name] = +raw
}
if(Object.keys(labSettings).length === 2){
 const back = document.querySelector('header a')
 if(back) back.href='/#learn/06'
 if(back) back.textContent = '← Learn  ·  α '+labSettings.alpha+'  γ '+labSettings.gamma
}
import { communityUI, apiCall } from './worlds.js'
import { validName } from './profile.js'
const playerName = () =>
  validName(localStorage.botName) ? localStorage.botName : ''
import '@fontsource-variable/nunito'
import './style.css'
import {
  createIcons,
  Boxes,
  Globe,
  Trophy,
  Share2,
  Save,
  Undo2,
  Redo2,
  ChevronDown,
  Map,
  MousePointer2,
  Hand,
  Eraser,
  Plus,
  Minus,
  House,
  Box,
  Brain,
  Play,
  RotateCcw,
  X,
  Trash2,
  Flag,
  Waypoints,
  Car,
  Flame,
  Goal,
  Snowflake,
  SquareDashed,
  Pause,
  Eye,
  Camera,
  Gamepad2,
  HelpCircle,
  Info,
  Download,
  Copy,
  ChevronRight,
  Settings2,
  Move3d,
  History,
  Video,
} from 'lucide'
import {
  level,
  levels,
  engine,
  types,
  names,
  events,
  availableEvents,
  liveLeader,
} from './learn.js'
import { daily } from './daily.js'
import {
  cam,
  cameraGestures,
  home,
  controls,
  objects,
  actors,
  pos,
  rebuild,
  mark,
  pick,
  robot,
  render,
  thumbnails,
  ghost,
  crown,
} from './scene'
const $ = (id) => document.getElementById(id),
  panel = document.querySelector('aside'),
  modal = document.querySelector('dialog')
const icons = () =>
  createIcons({
    icons: {
      Boxes,
      Globe,
      Trophy,
      Share2,
      Save,
      Undo2,
      Redo2,
      ChevronDown,
      Map,
      MousePointer2,
      Hand,
      Eraser,
      Plus,
      Minus,
      House,
      Box,
      Brain,
      Play,
      RotateCcw,
      X,
      Trash2,
      Flag,
      Waypoints,
      Car,
      Flame,
      Goal,
      Snowflake,
      SquareDashed,
      Pause,
      Eye,
      Camera,
      Gamepad2,
      HelpCircle,
      Info,
      Download,
      Copy,
      ChevronRight,
      Settings2,
      Move3d,
      History,
      Video,
    },
  })
const icon = (n) => '<i data-lucide="' + n + '"></i>'
const actions = {}
function btn(id, ic, label, fn, cls = '', tip = label) {
  tip = tip.replace(/<[^>]*>/g, '').replace(/["<>]/g, '')
  actions[id] = fn
  return (
    '<button data-act="' +
    id +
    '" class="' +
    cls +
    '" title="' +
    tip +
    '" aria-label="' +
    tip +
    '">' +
    (ic ? icon(ic) : '') +
    label +
    '</button>'
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (b) actions[b.dataset.act]?.()
})
function toast(s) {
  $('toast').hidden = false
  $('toast').textContent = s
  clearTimeout(toast.t)
  toast.t = setTimeout(() => ($('toast').hidden = true), 3600)
}
function head(title, close) {
  return (
    '<div class="row between"><h2>' +
    title +
    '</h2>' +
    btn('close' + title, 'x', '', close, '', 'Close') +
    '</div>'
  )
}
function show(title, content) {
  modal.innerHTML = head(title, () => modal.close()) + content
  icons()
  if (!modal.open) modal.showModal()
}
function side(title, content) {
  panel.innerHTML = head(title, () => (panel.hidden = true)) + content
  panel.hidden = false
  icons()
}
const options = (items, current) =>
  items
    .map(
      (x, i) =>
        '<option value="' +
        i +
        '" ' +
        (current === i ? 'selected' : '') +
        '>' +
        x +
        '</option>',
    )
    .join('')
function appearance({ color, eyeColor, body }) {
  return { color, eyeColor, body }
}
function fresh(i) {
  const world = level(i)
  try {
    const saved = JSON.parse(localStorage.botStyle)
    if (
      saved &&
      [saved.color, saved.eyeColor].every((c) => /^#[0-9a-f]{6}$/i.test(c))
    )
      Object.assign(world, { color: saved.color, eyeColor: saved.eyeColor })
  } catch {}
  return world
}
let w = fresh(0),
  mode = 0,
  tool = -2,
  undo = [],
  redo = [],
  demo = [],
  snap = null,
  past = [],
  worker,
  training = false,
  paused = false,
  speed = 1,
  bots = [],
  leader = null,
  marker = null,
  sim,
  manual = false,
  follow = 0,
  challenge = null,
  freeSave = null,
  preview = false
const images = thumbnails(w),
  clone = structuredClone
const project = () => ({ w, demo, snap: snap && { ...snap, runs: [] }, past })
let dailyStage = null
function stop() {
  dailyStage = null
  if (challenge && training && !snap?.results) snap = null
  if (recording?.state === 'recording') recording.stop()
  worker?.terminate()
  worker = null
  training = false
  manual = false
  paused = false
  bots = []
  leader = null
  marker = null
  actors.clear()
  objects.forEach((o) => (o.visible = true))
  $('feedback').textContent = ''
  if (follow) home()
  follow = 0
  controls.enabled = true
}
function invalidate() {
  stop()
  snap = null
  past = []
  demo = []
  preview = false
}
function edit(change) {
  undo.push(clone(w))
  if (undo.length > 70) undo.shift()
  redo = []
  invalidate()
  change()
  rebuild(w)
  draw()
}
function history(from, to) {
  if (!from.length) return
  to.push(w)
  invalidate()
  w = from.pop()
  panel.hidden = true
  rebuild(w)
  draw()
}
function load(project) {
  stop()
  w = project.w
  // Older saves stored an optional Finish toggle as the third field.
  const hadBall = w.map.includes(6)
  if (hadBall) {
    w.map = w.map.map((k) => (k === 6 ? -1 : k))
    project.demo = []
    project.snap = null
    project.past = []
    toast('This older map now uses the flag. Train a new route.')
  }
  w.eyeColor ??= '#93ffff'
  w.rules = w.rules
    .filter(([event]) => event !== 'Push')
    .map(([event, points]) => [event, points])
  demo = project.demo || []
  snap = project.snap
  past = project.past || []
  undo = []
  redo = []
  preview = false
  home()
  rebuild(w)
  setMode(challenge ? 1 : 0)
}
function setMode(i) {
  if (i === 2 && mode === 2) return
  if (challenge && i === 0) return
  stop()
  mode = i
  tool = -2
  panel.hidden = true
  mark(-1)
  draw()
  if (mode === 1) teach()
  if (mode === 2) {
    if (snap) replay()
    else train()
  }
}
function templates() {
  show(
    'Choose a playground',
    '<p>Pick a challenge or start with a blank island. Save your current world first if you want to keep it.</p><div class="grid">' +
      levels
        .map(([name, hint], i) =>
          btn(
            'map' + i,
            ['waypoints', 'car', 'flame', 'goal', 'snowflake', 'square-dashed'][
              i
            ],
            '<b>' + name + '</b><small>' + hint + '</small>',
            () => {
              modal.close()
              load({ w: fresh(i) })
            },
          ),
        )
        .join('') +
      '</div>' +
      btn('saves', 'history', 'My saved worlds', saves, 'soft wide'),
  )
}
function saves() {
  const list = JSON.parse(localStorage.worlds || '[]')
  show(
    'My saved worlds',
    list
      .map(
        (x, i) =>
          '<div class="card">' +
          btn('open' + i, 'map', levels[x.w.i][0], () => {
            modal.close()
            load(x)
          }) +
          new Date(x.time).toLocaleDateString() +
          btn(
            'del' + i,
            'trash-2',
            '',
            () => {
              list.splice(i, 1)
              localStorage.worlds = JSON.stringify(list)
              saves()
            },
            '',
            'Delete saved copy',
          ) +
          '</div>',
      )
      .join('') ||
      '<p>Use Save to keep a world and its learned brain on this device.</p>',
  )
}
function save() {
  try {
    const list = JSON.parse(localStorage.worlds || '[]')
    list.unshift({ ...project(), time: Date.now() })
    localStorage.worlds = JSON.stringify(list)
    toast('Saved on this device • Find it under My saved worlds')
  } catch {
    toast('Storage full. Remove a saved world first.')
  }
}
async function share() {
  const data = new Blob([JSON.stringify(project())])
    .stream()
    .pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(data).arrayBuffer())
  const url =
    location.href.split('#')[0] +
    '#world=' +
    btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
  if (url.length > 60000)
    return toast('This world is too large for a link. Save it locally.')
  copy(url)
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copied!')
  } catch {
    prompt('Copy this text', text)
  }
}
function help() {
  const guide = [
    'Drag your bot to set its starting tile. Choose Bot to change its body and colors.',
    'Stops walking, sliding and jumping. Find a way around it.',
    'Collect it once per try for the points you set in Teach.',
    'Landing here ends the try. You can jump over it.',
    'Reach the flag to finish. Visit all gates first if the map has any.',
    'Blocks walking and sliding. Jump over it with a spring or thrusters.',
    null,
    'Launches your next move. Skip one tile, or two when gravity is below 7. Land on an open tile.',
    'Slide straight until you reach dry ground or an obstacle.',
    'Pass through each blue gate once, in any order, to unlock the flag.',
  ]
  show(
    'How to play',
    '<p><b>Build</b> Pick a piece, then tap a tile. Click the same tile again with the same piece to remove it. Drag to rotate the map, right-drag to pan and scroll to zoom. Select lets you drag a piece to move it.</p><p><b>Teach</b> Set points for each move. Closer to flag also subtracts points for moving away.</p><p><b>Play</b> The crown marks the highest score in the group. Even the top bot can fail. Choose Stop &amp; test to watch what it learned.</p><h3>Meet the pieces</h3>' +
      types
        .map((type, i) =>
          type
            ? '<div class="guide"><img alt="" src="' +
              images[i] +
              '"><div><b>' +
              type +
              '</b><p>' +
              guide[i] +
              '</p></div></div>'
            : '',
        )
        .join('') +
      '<h3>Bot bodies</h3><p>Wheels roll and legs walk one tile per move. Thrusters let your bot choose to jump as well. Every body can use springs. Daily uses wheels for everyone.</p>' +
      btn(
        'tourHelp',
        'map',
        'Show walkthrough',
        () => tour(0, true),
        'soft wide',
      ) +
      btn('helpDone', '', 'Got it', () => modal.close(), 'primary wide'),
  )
}
$('free').innerHTML = icon('boxes') + 'Playground'
$('daily').innerHTML = icon('trophy') + 'Daily'
$('worlds').innerHTML = icon('globe') + 'Worlds'
function leaveGallery() {
  $('gallery').hidden = true
  document.querySelector('main').hidden = false
  $('actions').hidden = false
  $('worlds').classList.remove('on')
  draw()
  window.dispatchEvent(new Event('resize'))
}
$('free').onclick = () => {
  if (!$('gallery').hidden) {
    leaveGallery()
    if (!challenge) return
  }
  if (lab) lab.exit()
  if (challenge) {
    challenge = null
    load(freeSave)
  } else templates()
}
$('daily').onclick = () => {
  if (!$('gallery').hidden) leaveGallery()
  challenge ? board() : join()
}
function zoom(n) {
  cam.zoom = Math.min(4, Math.max(0.45, cam.zoom * n))
  cam.updateProjectionMatrix()
}
function choose(k) {
  lastBuild = null
  tool = k
  panel.hidden = true
  mark(-1)
  draw()
}
let thumbKey
function draw() {
  cameraGestures(mode === 0 && tool === -3)
  const key = JSON.stringify(appearance(w))
  if (key !== thumbKey) {
    images[0] = thumbnails({ ...w, eyes: false }, true)[0]
    thumbKey = key
  }
  const d = !!challenge
  $('daily').classList.toggle('on', d)
  $('free').classList.toggle('on', !d)
  $('actions').innerHTML = d
    ? btn('rank', 'trophy', 'Leaderboard', ranks, 'primary')
    : btn('undo', 'undo-2', '', () => history(undo, redo), '', 'Undo') +
      btn('redo', 'redo-2', '', () => history(redo, undo), '', 'Redo') +
      '<div class="sep"></div>' +
      btn('save', 'save', 'Save', save) +
      btn('share', 'share-2', 'Share', share, 'primary')
  if (!d) {
    document.querySelector('[data-act=undo]').disabled = !undo.length
    document.querySelector('[data-act=redo]').disabled = !redo.length
  }
  $('title').innerHTML = btn(
    'title',
    d ? 'trophy' : 'map',
    (d ? 'Daily' : levels[w.i][0]) + icon('chevron-down'),
    d ? board : templates,
  )
  $('modes').innerHTML = ['Build', 'Teach', 'Play']
    .map((v, i) =>
      d && i === 0
        ? ''
        : btn(
            'mode' + i,
            ['box', 'brain', 'play'][i],
            v,
            () => setMode(i),
            mode === i ? 'active' : '',
          ),
    )
    .join('')
  $('camera').innerHTML =
    btn('plus', 'plus', 'Zoom in', () => zoom(1.22), '', 'Zoom in') +
    btn('minus', 'minus', 'Zoom out', () => zoom(0.82), '', 'Zoom out') +
    btn(
      'home',
      'house',
      'Reset view',
      () => {
        follow = 0
        home()
        if (mode === 2) playBar()
      },
      '',
      'Reset view',
    ) +
    btn('help', 'help-circle', 'Help', help, '', 'Help')
  $('tools').hidden = mode !== 0
  $('tools').innerHTML =
    [
      ['mouse-pointer-2', 'Select and move', -2],
      ['hand', 'Pan', -3],
      ['eraser', 'Erase', -1],
    ]
      .map(([ic, t, k]) =>
        btn(
          'tool' + k,
          ic,
          k === -2 ? 'Select' : t,
          () => choose(k),
          tool === k ? 'active' : '',
          t,
        ),
      )
      .join('') +
    btn('settings', 'settings-2', 'Settings', environment, '', 'World settings')
  $('world').style.cursor =
    tool === -3 ? 'grab' : tool >= -1 ? 'crosshair' : 'default'
  if (!mode)
    $('tray').innerHTML = types
      .map((type, i) =>
        !type
          ? ''
          : btn(
              'part' + i,
              '',
              '<img src="' + images[i] + '" alt="">' + type,
              () => {
                if (i === 0) {
                  body()
                  return
                }
                choose(tool === i ? -2 : i)
              },
              'piece ' + (tool === i ? 'active' : ''),
              type,
            ),
      )
      .join('')
  if (mode === 1)
    $('tray').innerHTML =
      btn('openTeach', 'brain', 'Rewards', teach, 'soft') +
      btn(
        'startTeach',
        'play',
        snap ? 'Watch learned run' : 'Start learning',
        () => setMode(2),
        'green',
      )
  if (mode === 2) playBar()
  icons()
}
function environment() {
  side(
    'World settings',
    '<p>' +
      levels[w.i][1] +
      '</p>' +
      range('Gravity', 'gravity', 4, 18) +
      range('Steps per try', 'limit', 20, 150) +
      '<p>Light gravity makes spring pads and thrusters jump farther.</p>' +
      btn(
        'resetWorld',
        'rotate-ccw',
        'Reset map',
        () => {
          edit(() => (w = fresh(w.i)))
          panel.hidden = true
        },
        'soft wide',
      ),
  )
  wire()
}
function range(label, key, min, max) {
  return (
    '<label class="card">' +
    label +
    '<input data-k="' +
    key +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    w[key] +
    '"><span>' +
    w[key] +
    '</span></label>'
  )
}
function wire() {
  panel.querySelectorAll('[data-k]').forEach((el) => {
    el.oninput = () => {
      if (el.type === 'range') el.nextElementSibling.textContent = el.value
    }
    el.onchange = () =>
      edit(
        () =>
          (w[el.dataset.k] =
            el.type === 'range'
              ? +el.value
              : el.type === 'checkbox'
                ? el.checked
                : el.value),
      )
  })
}
function body() {
  choose(-2)
  side(
    playerName() || 'My bot',
    btn(
      'styleBot',
      'settings-2',
      'Customize bot',
      () => designer(false),
      'soft wide',
    ) +
      '<p>Drag your bot on the island to choose a starting spot.</p><label class="card">Movement<select data-k="body">' +
      ['Wheels', 'Legs', 'Thrusters']
        .map(
          (x) =>
            '<option ' +
            (x === w.body ? 'selected' : '') +
            '>' +
            x +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      range('Hip swing', 'hinge', 5, 75) +
      '<label class="card">Show sight lines<input type="checkbox" data-k="eyes" ' +
      (w.eyes ? 'checked' : '') +
      '></label><p>Wheels and legs move one tile. Thrusters add four jump actions. Hip swing animates the legs. Sight lines are a visual guide.</p>' +
      btn('joint', 'move-3d', 'Joint workshop', workshop, 'soft wide'),
  )
  wire()
}
const distanceTip = document.createElement('div')
distanceTip.id = 'distanceTip'
distanceTip.setAttribute('role', 'tooltip')
distanceTip.hidden = true
document.body.append(distanceTip)
let infoButton, pinned = false
function closeDistance() {
  infoButton?.setAttribute('aria-expanded', 'false')
  infoButton = null
  pinned = false
  distanceTip.hidden = true
}
function showDistance(button) {
  if (infoButton !== button) closeDistance()
  infoButton = button
  const v = w.rules[button.dataset.hint][1]
  const sign = n => n > 0 ? '+' + n : String(n)
  distanceTip.innerHTML = '<strong>Manhattan distance</strong>' +
    '<div>d = |x₁ − x₂| + |y₁ − y₂|</div>' +
    'Add the horizontal and vertical gaps between the bot and flag, ignoring walls.' +
    '<div>Reward = ' + v + ' × (old d − new d)</div>' +
    'One tile closer → ' + sign(v) + ' pts<br>One tile farther → ' + sign(-v) + ' pts'
  button.setAttribute('aria-expanded', 'true')
  distanceTip.hidden = false
  const r = button.getBoundingClientRect()
  const left = Math.max(8, Math.min(innerWidth - distanceTip.offsetWidth - 8, r.left - distanceTip.offsetWidth / 2))
  const above = r.top - distanceTip.offsetHeight - 6
  distanceTip.style.left = left + 'px'
  distanceTip.style.top = (above >= 8 ? above : Math.min(r.bottom + 6, innerHeight-distanceTip.offsetHeight-8)) + 'px'
}
document.addEventListener('pointerdown', e => {
  if (!infoButton?.contains(e.target) && !distanceTip.contains(e.target)) closeDistance()
})
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !infoButton) return
  e.stopPropagation()
  closeDistance()
}, true)
panel.addEventListener('scroll', closeDistance)
window.addEventListener('resize', closeDistance)
function teach() {
  closeDistance()
  const allowed = availableEvents(w)
  const labels = allowed.map((event) => names[events.indexOf(event)])
  // Keep original indexes for edits, saved settings and Daily's fixed scoring format.
  const visible = w.rules
    .map((rule, i) => ({ rule, i }))
    .filter(({ rule }) => allowed.includes(rule[0]))
  const d = !!challenge
  side(
    d ? 'Daily rewards' : 'Teach your bot',
    '<p>' +
      (d
        ? 'Tune the points, then test your bot. Only the official score counts.'
        : 'Give points for good moves. Take them away for mistakes.') +
      '</p>' +
      '<p>' +
      (w.map.includes(3) ? 'Touching lava ends the try. ' : '') +
      (w.map.includes(9) ? 'Pass every gate first. ' : '') +
      'Reach the flag to finish.' +
      '</p>' +
      visible
        .map(
          ({ rule: [e, v], i }) =>
            '<div class="card"><div class="rewardLabel">' +
            (d
              ? names[events.indexOf(e)]
              : '<select style="max-width:136px" data-event="' +
                i +
                '">' +
                options(labels, allowed.indexOf(e)) +
                '</select>') +
            '<button type="button" class="distanceInfo" aria-label="Manhattan distance" aria-describedby="distanceTip" aria-expanded="false" data-hint="' + i + '"' +
            (e === 'Closer' ? '' : ' hidden') + '><span>i</span></button>' +
            '</div><input aria-label="' +
            names[events.indexOf(e)] +
            '" type="number" min="-200" max="200" step="0.1" data-val="' +
            i +
            '" value="' +
            v +
            '">' +
            (d
              ? ''
              : btn(
                  'remove' + i,
                  'x',
                  '',
                  () => {
                    edit(() => w.rules.splice(i, 1))
                    teach()
                  },
                  '',
                  'Remove rule',
                )) +
            '</div>',
        )
        .join('') +
      (d
        ? btn('official', 'trophy', 'How to score', () => dailySlide(2), 'soft wide')
        : btn(
            'add',
            'plus',
            'Add a rule',
            () => {
              if (w.rules.length >= 20) return toast('20 rules maximum')
              const next =
                allowed.find((event) => !w.rules.some(([e]) => e === event)) ??
                'Step'
              edit(() => w.rules.push([next, 1]))
              teach()
            },
            'soft wide',
          )),
  )
  panel.querySelectorAll('[data-hint]').forEach(button => {
    button.onpointerenter = e => { if (e.pointerType === 'mouse') showDistance(button) }
    button.onpointerleave = () => { if (!pinned && infoButton === button) closeDistance() }
    button.onfocus = () => { if (button.matches(':focus-visible')) showDistance(button) }
    button.onblur = () => { if (infoButton === button) closeDistance() }
    button.onclick = () => {
      if (pinned && infoButton === button) return closeDistance()
      showDistance(button)
      pinned = true
    }
  })
  panel.querySelectorAll('input,select').forEach(
    (el) =>
      (el.onchange = () => {
        const a = el.dataset
        edit(() => {
          if (a.val != null) {
            el.value = Math.max(-200, Math.min(200, Number(el.value) || 0))
            w.rules[a.val][1] = +el.value
          }
          if (a.event != null) w.rules[a.event][0] = allowed[el.value]
          const i = a.event ?? a.val
          if (i != null) {
            const hint = panel.querySelector('[data-hint="' + i + '"]')
            hint.hidden = w.rules[i][0] !== 'Closer'
            if (hint === infoButton) closeDistance()
            panel
              .querySelector('[data-val="' + i + '"]')
              .setAttribute('aria-label', names[events.indexOf(w.rules[i][0])])
          }
        })
      }),
  )
}
function place(i, k, from = -1) {
  if (i < 0 || from === i || (from < 0 && w.map[i] === k)) return
  if (w.map[i] === 0 || w.map[i] === 4)
    return toast('Move the bot or flag to another tile first.')
  if (
    [2, 9].includes(k) &&
    from < 0 &&
    w.map.filter((x) => x === 2 || x === 9).length >= 8
  )
    return toast('Up to 8 stars and gates per map')
  edit(() => {
    if (from >= 0) w.map[from] = -1
    if ([0, 4].includes(k) && w.map.includes(k)) w.map[w.map.indexOf(k)] = -1
    w.map[i] = k
  })
}
let down, lastBuild
function buildAt(i) {
  const now = performance.now()
  const repeat = lastBuild?.i === i && now - lastBuild.time < 2200
  lastBuild = { i, time: now, count: repeat ? lastBuild.count + 1 : 1 }
  const remove = w.map[i] === tool && tool !== 4
  place(i, remove ? -1 : tool)
  if (lastBuild.count >= 2) {
    toast(
      'Drag to rotate the map and reach hidden tiles.',
    )
    lastBuild = null
  }
}
$('world').addEventListener(
  'pointerdown',
  (e) => {
    if (!e.isPrimary) {
      if (down) down.dragged = true
      return
    }
    if (mode !== 0 || e.button !== 0 || tool === -3) return
    const i = pick(e, tool >= 0),
      moving = i >= 0 && w.map[i] >= 0 && tool === -2
    if (tool === -1) mark(i, true)
    down = {
      i,
      x: e.clientX,
      y: e.clientY,
      moving,
      id: e.pointerId,
      dragged: false,
    }
    if (moving) {
      controls.enabled = false
      $('world').setPointerCapture(e.pointerId)
    }
  },
  true,
)
$('world').onpointermove = (e) => {
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5)
    down.dragged = true
  if (down?.dragged && !down.moving) {
    mark(-1)
    lastBuild = null
    return
  }
  if (!mode && (tool >= -1 || down?.moving))
    mark(pick(e, tool >= 0 || down?.moving), tool === -1)
}
$('world').onpointerleave = () => mark(-1)
$('world').onpointercancel = () => {
  mark(-1)
  controls.enabled = true
  down = null
}
$('world').onpointerup = (e) => {
  if (!down || down.id !== e.pointerId) return
  controls.enabled = true
  const { x, y, moving, i: from, dragged } = down
  const i = pick(
    e,
    tool >= 0 || (moving && Math.hypot(e.clientX - x, e.clientY - y) > 5),
  )
  down = null
  const moved = dragged || Math.hypot(e.clientX - x, e.clientY - y) > 5
  if (mode || i < 0) return
  if (moving && moved) place(i, w.map[from], from)
  else if (moved) return
  else if (tool >= 0) buildAt(i)
  else if (tool === -1) place(i, -1)
  else if (!moved) {
    panel.hidden = true
    if (w.map[i] === 0) body()
    else if (w.map[i] >= 0)
      side(
        types[w.map[i]],
        '<p>Drag to move this piece.</p>' +
          btn(
            'ruleHere',
            'brain',
            'Edit rewards',
            () => setMode(1),
            'soft wide',
          ) +
          btn(
            'removeHere',
            'trash-2',
            'Remove',
            () => {
              place(i, -1)
              panel.hidden = true
            },
            'wide',
          ),
      )
  }
}
async function request(data) {
  const res = await fetch(
    '/api/daily',
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )
  const obj = await res.json()
  if (!res.ok) throw Error(obj.error || 'Could not load leaderboard')
  return obj
}
async function join() {
  if (lab) lab.exit()
  try {
    const info = await request()
    freeSave = project()
    challenge = info
    const style = fresh(0)
    load({
      w: { ...daily(info.date), color: style.color, eyeColor: style.eyeColor },
    })
    dailySlide(0)
  } catch {
    toast('Daily needs the leaderboard server. Playground works offline.')
  }
}
function dailySlide(i) {
  const last = i === slides.length - 1
  const start = () => {
    modal.close()
    if (mode !== 1) setMode(1)
    else teach()
  }
  show(
    'Daily',
    dailyGuide(i) + '<div class="dailyNav">' +
    (i ? btn('prevDaily','','Back',()=>dailySlide(i-1)) : btn('backDaily','','Skip guide',start)) +
    (last ? btn('backDaily','','Set my rewards',start,'primary') : btn('nextDaily','','Next →',()=>dailySlide(i+1),'primary')) +
    '</div>'
  )
  modal.querySelector('.dailyNav .primary').focus({preventScroll:true})
}
function board() {
  if (!snap?.results) return ranks()
  const {date,me,alias}=challenge
  show('Daily results',
      dailyResults(snap) +
      (me ? '<p class="dailyMeta">Submitted · #'+me.rank+' · '+me.points+' points</p>' : '<p class="dailyMeta">Retry freely. Submit once before midnight UTC.</p>') +
          (!me
            ? btn(
                'submit',
                'trophy',
                'Submit as ' + (playerName() || alias),
                submit,
                'primary wide',
              )
            : btn(
                'copyRank',
                'copy',
                'Share result',
                () =>
                  copy(
                    'RL Playground • ' +
                      date +
                      ' • ' +
                      me.points +
                      ' points • #' +
                      me.rank +
                      '\n' +
                      location.origin +
                      '/#daily',
                  ),
                'soft wide',
              ))
      + btn('backDaily', 'play', 'Watch the final test', () => {
        modal.close()
        if (mode === 2) replay()
        else setMode(2)
      }, 'soft wide')
      + btn('dailyRanks','','Leaderboard',ranks,'wide')
  )
}
function ranks(){
  const {date,rows,me}=challenge
  show('Daily leaderboard',
      (me?'<p>You’re #'+me.rank+' · '+me.points+' points</p>':'') +
      btn('dailyRules','','How to play',()=>dailySlide(0),'soft wide') +
      (snap?.results?btn('dailyScores','','My results',board,'wide'):'') +
      '<div class="row between"><h3>Top 100</h3>' +
      btn(
        'refresh',
        'rotate-ccw',
        '',
        async () => {
          try {
            const info = await request()
            if (info.date !== date) return location.reload()
            challenge = info
            ranks()
          } catch {
            toast('Could not refresh')
          }
        },
        '',
        'Refresh',
      ) +
      '</div>' +
      (rows
        .map(
          (r) =>
            '<div class="card"><b>#' +
            r.rank +
            ' ' +
            r.alias +
            (r.mine ? ' (you)' : '') +
            '</b>' +
            r.points +
            '</div>',
        )
        .join('') || '<p>No scores yet. Set the first one!</p>'),
  )
}
async function submit() {
  try {
    challenge = await request({
      date: challenge.date,
      name: playerName() || undefined,
      values: w.rules.map((r) => r[1]),
    })
    board()
  } catch (e) {
    alert(e.message)
  }
}
function playBar() {
  const d = !!challenge
  $('tray').innerHTML =
    '<div class="row">' +
    (manual
      ? btn(
          'finishDemo',
          'brain',
          'Learn my route',
          () => {
            if (!demo.length) return toast('Drive a few steps first')
            stop()
            train()
          },
          'green',
        ) +
        ['→', '↓', '←', '↑']
          .map((l, i) => btn('drive' + i, '', l, () => drive(i)))
          .join('')
      : btn(
          'pause',
          paused ? 'play' : 'pause',
          '',
          () => {
            if (!training && bots.length && bots.every((b) => b.done)) replay()
            else {
              paused = !paused
              playBar()
            }
          },
          'soft',
          paused ? 'Resume' : 'Pause',
        ) +
        btn('speed', '', speed + '×', () => {
          speed = speed === 1 ? 3 : speed === 3 ? 10 : 1
          playBar()
        }) +
        (d && training ? btn('skipTraining','play','Skip to results',()=>{
          if (!dailyStage || dailyStage.finishing) return
          dailyStage.finishing = true
          worker.postMessage({finish:true})
        },'soft') : btn(
          'replay',
          training ? 'play' : 'rotate-ccw',
          training ? 'Stop &amp; test' : 'Replay',
          () => replay(),
          training ? 'green' : 'soft',
          training ? 'End practice and test the current brain' : 'Replay',
        )) +
        (d
          ? training ? '' : btn(
              'results',
              'trophy',
              snap ? snap.score + ' pts' : 'Testing…',
              board,
              'primary',
            )
          : (training
              ? ''
              : btn('practice', 'play', 'Practice again', train, 'green')) +
            btn('drive', 'gamepad-2', 'Show how', demonstrate) +
            btn('race', 'history', 'Race', race)) +
        btn(
          'follow',
          'camera',
          ['Follow', 'Bot view', 'Orbit'][follow],
          () => {
            follow = (follow + 1) % 3
            if (follow !== 2) home()
            playBar()
            toast(['Orbit view', 'Follow cam', 'Bot view'][follow])
          },
          '',
          'Change camera',
        ) +
        btn('stats', 'brain', 'Stats', stats, '', 'Learning progress')) +
    '</div>'
  icons()
}
function stats() {
  if (!snap) return
  const chart = snap.history,
    min = Math.min(...chart),
    max = Math.max(...chart)
  side(
    'Practice log',
    '<div class="card">Attempts <b>' +
      snap.count +
      '</b></div><div class="card">Finishes <b>' +
      snap.success +
      '</b></div><div class="card">Best reward <b>' +
      snap.best.toFixed(1) +
      '</b></div><div class="chart">' +
      chart
        .map(
          (v) =>
            '<i style="height:' +
            (5 + (95 * (v - min)) / (max - min || 1)) +
            '%"></i>',
        )
        .join('') +
      '</div><p>Points from the last ' +
      chart.length +
      ' attempts. A high reward doesn’t always mean the bot finished!</p>' +
      (challenge
        ? btn('rankNow', 'trophy', 'See scores', board, 'primary wide')
        : btn(
            'bestRun',
            'play',
            'Watch best attempt',
            () => {
              stop()
              spawn([snap.record], false, 'Best attempt')
              panel.hidden = true
              playBar()
            },
            'soft wide',
          ) +
          btn('clip', 'video', 'Record race', recordRace, 'soft wide') +
          btn(
            'forget',
            'rotate-ccw',
            'Start a fresh brain',
            () => {
              invalidate()
              panel.hidden = true
              train()
            },
            'wide',
          )),
  )
  panel.dataset.stats = '1'
}
function train() {
  stop()
  training = true
  if (challenge) dailyStage = {waiting:true}
  panel.hidden = true
  past = []
  snap = null
  playBar()
  const d = challenge
  worker = new Worker(new URL('./worker.js', import.meta.url), {
    type: 'module',
  })
  const session = worker
  worker.onmessage = ({ data }) => {
    if (session !== worker) return
    if (d && !data.results) {
      if (dailyStage.finishing) return
      dailyStage = { elapsed:0, test:data.test, number:data.number }
      if (data.test) {
        spawn([data.test.moves])
      } else {
        snap=data
        if (data.count % 100 === 25) spawn(data.runs)
        else updateLeader()
        if (!panel.hidden && panel.dataset.stats) stats()
      }
      return
    }
    snap = data
    if (data.results) {
      dailyStage = null
      paused = false
      training = false
      past = data.results.map((r) => r.moves)
      worker.terminate()
      worker = null
      spawn([past[3]], false, 'Daily test')
      playBar()
      board()
      return
    }
    if (data.count <= 26 || data.count % 100 < 25) past.push(route())
    if (past.length > 12) past.splice(1, 1)
    if (!bots.length) spawn(data.runs)
    if (!panel.hidden && panel.dataset.stats) stats()
    if (data.count >= 1200) {
      replay()
      toast('Practice complete! Watching the learned brain.')
      return
    }
    const ref = worker
    function next() {
      if (worker !== ref) return
      if (!paused) ref.postMessage({ batch: 25 })
      else setTimeout(next, 200)
    }
    setTimeout(next, Math.max(60, 490 / speed))
  }
  worker.onerror = () => {
    stop()
    toast('Practice could not start. Reload and try again.')
  }
  worker.postMessage(
    d
      ? { date: d.date, values: w.rules.map((r) => r[1]) }
      : { w, demo, batch: 25, settings: labSettings },
  )
}
function route() {
  const e = engine(w),
    moves = [],
    seen = new Set()
  let s = e.start()
  for (let j = 0; j < w.limit; j++) {
    const a = snap.policy[e.key(s)] ?? 0
    moves.push(a)
    s = e.step(s, a, seen)
    if (s.end) break
  }
  return moves
}
function replay() {
  if (!snap) return
  stop()
  spawn([challenge ? snap.results[3].moves : route()])
  playBar()
}
function recordRace() {
  if (!window.MediaRecorder || !$('world').captureStream)
    return toast('Recording is unavailable in this browser.')
  if (!past.length) return toast('Practice first.')
  panel.hidden = true
  race()
  const stream = $('world').captureStream(30),
    chunks = []
  const rec = (recording = new MediaRecorder(stream))
  rec.ondataavailable = (e) => chunks.push(e.data)
  rec.onstop = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))
    link.download =
      'RL-Playground.' + (rec.mimeType.includes('mp4') ? 'mp4' : 'webm')
    link.click()
    stream.getTracks().forEach((t) => t.stop())
    setTimeout(() => URL.revokeObjectURL(link.href), 20000)
  }
  rec.start()
  setTimeout(() => {
    if (rec.state === 'recording') rec.stop()
  }, 15000)
  toast('Recording up to 15 seconds of your race')
}
function race() {
  if (!past.length) return toast('Start practice first.')
  stop()
  spawn([past[0], past[Math.floor(past.length / 2)], route()], true)
  toast('Red = early • Blue = midway • Gold = latest')
  playBar()
}
function spawn(runs, racing = false, caption = 'Learned run') {
  sim = engine(w)
  objects[sim.start().p].visible = false
  actors.clear()
  ended = 0
  bots = runs.map((moves, original) => {
    const model = robot(actors, {
      ...w,
      color: racing ? ['#ff425a', '#258aff', '#ffbe00'][original] : w.color,
    })
    if (original) styleRunner(model, false)
    const s = sim.start()
    model.position.set(...pos(s.p))
    return {
      model,
      arrived: s,
      caption: training ? 'Practice' : caption,
      heading: 0,
      turn: 0,
      rolled: 0,
      label: racing
        ? ['Early', 'Midway', 'Latest'][original]
        : 'Bot ' + (original + 1),
      s,
      prev: s,
      moves,
      steps: 0,
      index: 0,
      total: 0,
      seen: new Set([s.p]),
      time: 1,
      done: false,
    }
  })
  leader = bots[0]
  marker = bots.length > 1 ? crown(leader.model) : null
  updateLeader()
}
function styleRunner(model, solid) {
  ghost(model, !solid)
  model.scale.setScalar(solid ? 1 : 0.86)
  for (const child of model.children)
    if (child.userData.sight) child.visible = solid
}
function updateLeader() {
  const next = liveLeader(bots, leader)
  if (next !== leader) {
    styleRunner(leader.model, false)
    styleRunner(next.model, true)
    next.model.add(marker)
    leader = next
  }
  const b = leader,
    s = b.arrived
  sim.items.forEach((j, k) => (objects[j].visible = !(s.mask & (1 << k))))
  const change = Number((s.r ?? 0).toFixed(1))
  if(dailyStage) {
    const test=dailyStage.test
    $('feedback').textContent=test
      ? 'Test '+dailyStage.number+'/4 · '+(b.done ? (test.win?'Finished':'Missed flag')+' · '+test.points+' pts' : 'Step '+b.steps)
      : 'Practice '+snap.count+'/400 · '+snap.success+' finishes'
    return
  }
  const label = marker ? '<b>♛ ' + b.label + '</b>' : b.caption
  const info = s.win
    ? '🏁 Finished'
    : s.flags?.Lava
      ? 'Hit lava'
      : b.done
        ? 'Out of steps'
        : (training ? 'Practice · ' : '') + 'Step ' + b.steps
  $('feedback').innerHTML =
    label +
    ' · ' +
    info +
    ' · ' +
    b.total.toFixed(1) +
    ' pts' +
    (change
      ? '<span class="' +
        (change < 0 ? 'loss' : '') +
        '">' +
        (change > 0 ? '+' : '') +
        change +
        '</span>'
      : '')
}
function demonstrate() {
  invalidate()
  manual = true
  spawn([demo], false, 'Your turn')
  playBar()
  toast('Drive with arrow keys or WASD. Press Learn my route when ready.')
}
function drive(a) {
  if (!manual || bots[0].s.end || demo.length >= w.limit) return
  demo.push(a)
}
window.onkeydown = (e) => {
  if (
    !$('gallery').hidden ||
    lab ||
    modal.open ||
    ['INPUT', 'SELECT'].includes(e.target.tagName)
  )
    return
  const a = [
    'arrowright',
    'arrowdown',
    'arrowleft',
    'arrowup',
    'd',
    's',
    'a',
    'w',
  ].indexOf(e.key.toLowerCase())
  if (a >= 0) drive(a % 4)
  if (e.key === 'Escape') {
    panel.hidden = true
    choose(-2)
  }
}
function advance(b, dt) {
  if (b.done) return
  b.time += dt
  const body = b.model
  while (b.time >= 1) {
    if (b.index) {
      const from = pos(b.prev.p),
        to = pos(b.s.p)
      b.rolled += Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.2
      if (b.steps < b.index) {
        b.arrived = b.s
        b.steps = b.index
        b.total += b.s.r
      }
    }
    if (b.index >= b.moves.length || b.s.end) {
      body.position.set(...pos(b.s.p))
      body.rotation.set(0, b.heading, 0)
      body.userData.legs.forEach((part) => (part.rotation.x = 0))
      if (!manual) b.done = true
      b.time = 1
      return
    }
    b.time -= 1
    b.prev = b.s
    const a = b.moves[b.index++]
    b.s = sim.step(b.s, a, b.seen)
    const angle = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][a % 4] - b.heading
    b.turn = Math.atan2(Math.sin(angle), Math.cos(angle))
    b.heading += b.turn
  }
  const t = b.time,
    u = pos(b.prev.p),
    v = pos(b.s.p)
  const straight = b.moves[b.index] === b.moves[b.index - 1]
  const ease = t * t * (3 - 2 * t)
  const stride = b.s.jump
    ? t
    : straight
      ? 0.8 * t + 0.2 * ease
      : 0.35 * t + 0.65 * ease
  const mix = (x, y) => x + (y - x) * stride
  const phase = Math.min(1, t / 0.64)
  const yaw = b.heading - b.turn * (1 - phase * phase * (3 - 2 * phase))
  const wave = Math.sin(Math.PI * t)
  const crash = b.s.flags.Crash
  const bump = crash ? 0.13 * wave : 0
  const lift = b.s.jump
    ? 4 * t * (1 - t) * 1.45
    : w.body === 'Legs'
      ? 0.11 * wave
      : w.body === 'Thrusters'
        ? 0.085 + 0.035 * wave
        : 0
  body.position.set(
    mix(u[0], v[0]) + Math.sin(yaw) * bump,
    lift,
    mix(u[2], v[2]) + Math.cos(yaw) * bump,
  )
  const pitch = crash
    ? -0.15 * wave
    : b.s.jump
      ? -0.24 * Math.sin(Math.PI * 2 * t)
      : 0.028 * wave
  body.rotation.set(
    pitch,
    yaw,
    -0.095 * Math.sin(Math.PI * phase) * Math.sign(b.turn),
    'YXZ',
  )
  const distance = Math.hypot(v[0] - u[0], v[2] - u[2])
  body.userData.legs.forEach((part, j) => {
    if (w.body === 'Legs')
      part.rotation.x =
        (Math.sin((b.index + t + j) * Math.PI) * w.hinge * Math.PI) / 180
    if (w.body === 'Wheels')
      part.rotation.x = b.rolled + (distance * stride) / 0.2
  })
}
let last = 0,
  ended = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (bots.length && !paused && !modal.open) {
    // Check the scores after all runners have landed, even at turbo speed.
    const rate = dailyStage?.test ? Math.max(11, leader.moves.length/3) : dailyStage ? 9 : 5
    let remaining = dt * (manual ? 10 : rate * speed)
    while (remaining > 0) {
      const slice = Math.min(1, remaining)
      let landed = false
      for (const bot of bots) {
        const before = bot.steps
        advance(bot, slice)
        if (bot.steps !== before) landed = true
      }
      if (landed) updateLeader()
      remaining -= slice
    }
    // Coincident translucent copies would otherwise pile up into a solid bot.
    leader.model.visible = true
    const occupied = [leader.model.position]
    for (const b of bots) {
      if (b === leader) continue
      b.model.visible = !occupied.some(
        (p) => p.distanceToSquared(b.model.position) < 0.3,
      )
      if (b.model.visible) occupied.push(b.model.position)
    }
    if (dailyStage) {
      const stage = dailyStage
      if (!stage.waiting && !stage.finishing) {
        if (!stage.test || leader.done) stage.elapsed += dt * speed
        if (stage.elapsed >= (stage.test ? 0.85 : 0.6)) {
          stage.waiting=true
          worker.postMessage({next:true})
        }
      }
    } else if (bots.every((b) => b.done)) {
      ended += dt
      if (ended > 0.95) {
        ended = 0
        if (training) spawn(snap.runs)
        else {
          paused = true
          if (recording?.state === 'recording') recording.stop()
          playBar()
        }
      }
    } else ended = 0
    if (follow) {
      const m = leader.model,
        t = m.position.clone()
      t.y += 1.05
      controls.target.lerp(t, 1 - Math.exp(-12 * dt))
      cam.position.copy(controls.target)
      if (follow === 1) {
        cam.position.z += 6
        cam.position.y += 5
        cam.zoom = 1.7
      } else {
        const heading = m.rotation.y
        cam.position.x -= Math.sin(heading) * 4
        cam.position.z -= Math.cos(heading) * 4
        cam.position.y += 1.2
        cam.zoom = 2.6
      }
      cam.updateProjectionMatrix()
    }
  }
  if (lab?.frames) {
    lab.time += dt
    if (lab.time >= lab.frames.length / 30) {
      lab.time = 0
      if (lab.next) {
        lab.frames = lab.next
        lab.next = null
      }
    }
    pose(lab.frames[Math.floor(lab.time * 30)])
  }
  if (!$('gallery').hidden) {
    requestAnimationFrame(frame)
    return
  }
  render(now, follow === 2 ? leader?.model : null)
  requestAnimationFrame(frame)
}
let lab, pose, recording
load({ w })
requestAnimationFrame(frame)
const community = communityUI({
  images,
  btn,
  show,
  icons,
  modal,
  current: () => (challenge ? freeSave.w : w),
  author: playerName,
  onAuth: () => {
    if (challenge) {
      challenge = null
      load(freeSave)
    }
  },
  openWorld: (world) => {
    const previous = challenge ? freeSave : project()
    try {
      const saves = JSON.parse(localStorage.worlds || '[]')
      saves.unshift({ ...previous, time: Date.now() })
      localStorage.worlds = JSON.stringify(saves)
    } catch {
      return show(
        'Storage full',
        '<p>Free up space in My saved worlds before opening another map.</p>',
      )
    }
    challenge = null
    leaveGallery()
    load({ w: clone(world) })
    toast('Remix ready. Your previous world is in My saved worlds.')
  },
  build: () => {
    leaveGallery()
    if (challenge) {
      challenge = null
      load(freeSave)
    }
    templates()
  },
})
$('worlds').onclick = () => {
  if (lab) lab.exit()
  if (mode === 2) setMode(challenge ? 1 : 0)
  community.browse()
}
function destination() {
  if (location.hash === '#daily') join()
  else if (location.hash.startsWith('#world=')) importLink()
  else if (location.hash === '#worlds') community.browse()
}
async function startPage() {
  if(labQuery.has('study') && location.hash==='#daily')return join()

  const account = await community.refresh().catch(() => null)
  const seen = account?.signed ? account.seen : localStorage.walkthrough === '1'
  if (seen) {
    localStorage.walkthrough = '1'
    return destination()
  }
  tour(0)
  localStorage.walkthrough = '1'
  if (account?.signed) apiCall('walkthrough', {}).catch(() => {})
  modal.addEventListener('close', destination, { once: true })
}
startPage()
async function importLink() {
  try {
    const bytes = Uint8Array.from(atob(location.hash.slice(7)), (c) =>
      c.charCodeAt(0),
    )
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream('gzip'))
    let raw = ''
    for await (const chunk of stream) {
      raw += new TextDecoder().decode(chunk)
      if (raw.length > 1500000) throw Error()
    }
    const data = JSON.parse(raw),
      v = data.w
    if (
      v.rig &&
      (!Number.isInteger(v.rig.pairs) ||
        v.rig.pairs < 1 ||
        v.rig.pairs > 3 ||
        ![
          'length',
          'angle',
          'power',
          'gravity',
          'forward',
          'balance',
          'cost',
        ].every(
          (k) => Number.isFinite(v.rig[k]) && v.rig[k] >= 0 && v.rig[k] <= 150,
        ))
    )
      throw Error()
    if (
      !Array.isArray(v.map) ||
      v.map.length !== 99 ||
      v.map.some((k) => !Number.isInteger(k) || k < -1 || k > 9) ||
      ![0, 4].every((k) => v.map.filter((t) => t === k).length === 1) ||
      !Number.isInteger(v.i) ||
      !levels[v.i] ||
      !['Wheels', 'Legs', 'Thrusters'].includes(v.body) ||
      !/^#[0-9a-f]{6}$/i.test(v.color) ||
      (v.eyeColor !== undefined && !/^#[0-9a-f]{6}$/i.test(v.eyeColor)) ||
      ![v.hinge, v.limit, v.gravity].every(
        (x) => Number.isInteger(x) && x >= 1 && x <= 150,
      ) ||
      !Array.isArray(v.rules) ||
      v.rules.length > 20 ||
      v.rules.some(
        (a) =>
          !Array.isArray(a) ||
          (!events.includes(a[0]) && a[0] !== 'Push') ||
          !Number.isFinite(a[1]) ||
          Math.abs(a[1]) > 200 ||
          (a.length !== 2 && !(a.length === 3 && typeof a[2] === 'boolean')),
      )
    )
      throw Error()
    const valid = (a) =>
      Array.isArray(a) &&
      a.length <= 150 &&
      a.every((x) => Number.isInteger(x) && x >= 0 && x <= 7)
    if (
      !valid(data.demo) ||
      !Array.isArray(data.past) ||
      !data.past.every(valid)
    )
      throw Error()
    const s = data.snap
    if (
      s &&
      (!valid(s.record) ||
        !Object.values(s.policy).every(
          (x) => Number.isInteger(x) && x >= 0 && x < 8,
        ) ||
        ![s.count, s.success, s.best, ...s.history].every(Number.isFinite) ||
        !Array.isArray(s.history))
    )
      throw Error()
    load(data)
    toast('Remix loaded!')
  } catch {
    toast('Could not open this world link.')
  }
}
import { rig } from './scene'
function workshop() {
  stop()
  home()
  panel.hidden = true
  mode = 3
  objects.forEach((o) => (o.visible = false))
  $('tools').hidden = $('modes').hidden = $('title').hidden = true
  $('actions').hidden = true
  const cfg = w.rig || {
    pairs: 2,
    length: 76,
    angle: 45,
    power: 24,
    gravity: w.gravity,
    forward: 4,
    balance: 2,
    cost: 0,
  }
  w.rig = cfg
  function exit() {
    lab = null
    pose = null
    stop()
    $('modes').hidden = $('title').hidden = $('actions').hidden = false
    setMode(0)
  }
  lab = { exit, playing: false }
  function restart() {
    worker?.terminate()
    worker = new Worker(new URL('./gait.js', import.meta.url), {
      type: 'module',
    })
    actors.clear()
    pose = rig(actors, cfg, w.color, w.eyeColor)
    lab.frames = null
    lab.playing = false
    $('feedback').textContent = 'Trying leg movements…'
    worker.onmessage = ({ data }) => {
      if (!lab) return
      if (!lab.frames) {
        lab.frames = data.frames
        lab.time = 0
      } else lab.next = data.frames
      $('feedback').textContent =
        'Round ' +
        data.gen +
        ' • ' +
        data.x.toFixed(2) +
        ' m • ' +
        data.fitness.toFixed(1) +
        ' points'
      if (lab.playing && data.gen < 100) worker.postMessage({})
      else if (data.gen >= 100) {
        lab.playing = false
        bar()
      }
    }
    worker.onerror = () => toast('Could not load the workshop. Please reload.')
    worker.postMessage({ config: cfg })
    bar()
  }
  function bar() {
    $('tray').innerHTML =
      btn('tune', 'settings-2', 'Parts', parts, 'soft') +
      btn(
        'gaitRun',
        lab.playing ? 'pause' : 'play',
        lab.playing ? 'Pause' : 'Evolve',
        () => {
          lab.playing = !lab.playing
          if (lab.playing) worker.postMessage({})
          bar()
        },
        'green',
      ) +
      btn('leave', 'x', 'Done', exit)
    icons()
  }
  function parts() {
    side(
      'Joint workshop',
      '<p>Build a walker. Each round tests seven motor patterns in 3D physics. The best pattern gets new variations. This is evolution, a different way to learn.</p>' +
        [
          ['pairs', 'Leg pairs', 1, 3],
          ['length', 'Leg length', 35, 125],
          ['angle', 'Hip bend', 10, 85],
          ['power', 'Strength', 5, 55],
          ['forward', 'Go right', 0, 10],
          ['balance', 'Stay up', 0, 10],
          ['cost', 'Save effort', 0, 10],
        ]
          .map(
            ([k, label, min, max]) =>
              '<label class="card">' +
              label +
              '<input type="range" data-rig="' +
              k +
              '" min="' +
              min +
              '" max="' +
              max +
              '" value="' +
              cfg[k] +
              '"><span>' +
              cfg[k] +
              '</span></label>',
          )
          .join('') +
        '<p>Changes restart the search. Parts stay in this workshop.</p>',
    )
    panel.querySelectorAll('input').forEach((el) => {
      el.oninput = () => (el.nextElementSibling.textContent = el.value)
      el.onchange = () => {
        cfg[el.dataset.rig] = +el.value
        lab.next = null
        restart()
      }
    })
  }
  parts()
  restart()
}

function designer(first) {
  const draft = appearance(w)
  const colors = [
    '#ffba17',
    '#ff6046',
    '#fc70b1',
    '#9259ff',
    '#348cff',
    '#19c28c',
    '#f5fbff',
  ]
  const eyes = [
    '#93ffff',
    '#fff9e5',
    '#ffd338',
    '#ff78ae',
    '#c4a7ff',
    '#83ff82',
    '#ff7741',
  ]
  function palette(key, label, choices) {
    return (
      '<div class="paint"><b>' +
      label +
      '</b><div>' +
      choices
        .map(
          (c, i) =>
            '<button type="button" aria-label="' +
            label +
            ' ' +
            ['gold', 'coral', 'pink', 'purple', 'blue', 'green', 'white'][i] +
            '" data-paint="' +
            key +
            '" data-color="' +
            c +
            '" style="background:' +
            c +
            '"></button>',
        )
        .join('') +
      '<input type="color" aria-label="Custom ' +
      label +
      '" value="' +
      draft[key] +
      '" data-custom="' +
      key +
      '"></div></div>'
    )
  }
  show(
    first ? 'Make your bot' : 'Customize your bot',
    '<div class="designer"><div class="studio"><img id="preview" alt="Your bot"></div><div class="nickname"><span><label for="botName">Bot name</label><button type="button" id="nameInfo" aria-label="About your bot name" aria-describedby="nameTip">' +
      icon('info') +
      '</button></span><input id="botName" aria-describedby="nameHint" maxlength="16" placeholder="Pick a nickname" autocomplete="off" spellcheck="false"></div><div id="nameTip" role="tooltip">Choose a nickname. It’ll appear on the Daily leaderboard when you submit a score.</div><p id="nameHint" role="alert"></p>' +
      palette('color', 'Body color', colors) +
      palette('eyeColor', 'Eye color', eyes) +
      '<div class="tourActions">' +
      (first ? btn('tourBack', '', 'Back', () => tour(2), 'soft') : '') +
      btn(
        'applyBot',
        'play',
        first ? 'Start building' : 'Save my bot',
        () => {
          const name = $('botName').value.trim()
          if (!validName(name)) {
            $('nameHint').textContent =
              'Use 2–16 letters or numbers. You can also add a dash or underscore after the first character.'
            $('nameHint').className = 'invalid'
            $('botName').focus()
            return
          }
          localStorage.botName = name
          localStorage.botStyle = JSON.stringify({
            color: draft.color,
            eyeColor: draft.eyeColor,
          })
          Object.assign(w, draft)
          modal.close()
          rebuild(w)
          draw()
          if (!first) body()
        },
        'primary',
      ) +
      '</div></div>',
  )
  const info = $('nameInfo')
  info.onclick = () => info.classList.toggle('pinned')
  info.onblur = () => info.classList.remove('pinned')
  info.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      info.blur()
    }
  }
  $('botName').oninput = () => {
    $('nameHint').textContent = ''
  }
  $('botName').value =
    playerName() || 'Pixel' + Math.floor(1000 + Math.random() * 9000)
  $('botName').onfocus = (e) => e.target.select()
  $('botName').onkeydown = (e) => {
    if (e.key === 'Enter') actions.applyBot()
  }
  const update = () => {
    $('preview').src = thumbnails(draft, true)[0]
    modal
      .querySelectorAll('[data-paint]')
      .forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          draft[b.dataset.paint] === b.dataset.color,
        ),
      )
    modal
      .querySelectorAll('[data-custom]')
      .forEach((el) => (el.value = draft[el.dataset.custom]))
  }
  modal.querySelectorAll('[data-paint]').forEach((b) => {
    const { paint, color } = b.dataset
    b.setAttribute(
      'aria-label',
      (paint === 'color' ? 'Body' : 'Eyes') +
        ' ' +
        (paint === 'color'
          ? ['gold', 'coral', 'pink', 'purple', 'blue', 'green', 'white'][
              colors.indexOf(color)
            ]
          : ['aqua', 'white', 'yellow', 'pink', 'lavender', 'green', 'orange'][
              eyes.indexOf(color)
            ]),
    )
    b.onclick = () => {
      draft[paint] = color
      update()
    }
  })
  modal.querySelectorAll('[data-custom]').forEach(
    (el) =>
      (el.onchange = () => {
        draft[el.dataset.custom] = el.value
        update()
      }),
  )
  update()
}

function tour(step = 0, revisit = false) {
  const chapters = [
    [
      'Build',
      'Make a world',
      'Choose a piece from the tray and tap a tile to place it. Drag the bot to its starting spot. Leave a path to the flag.',
    ],
    [
      'Teach',
      'Give points for good moves',
      'Your bot learns by trying things. Give it points for picking up stars and take points away for hitting lava. Lava always ends a try.',
    ],
    [
      'Play',
      'Watch your bot learn',
      'Press Play to start practice. The crown follows the highest score after each move. Stop &amp; test shows what your bot has learned.',
    ],
  ]
  const picture = (i, alt) => '<img src="' + images[i] + '" alt="' + alt + '">'
  const art = [
    '<div class="island">' +
      [5, 1, 4, 0, 2, -1]
        .map((i) => '<div>' + (i < 0 ? '' : picture(i, types[i])) + '</div>')
        .join('') +
      '</div>',
    '<div class="examples">' +
      picture(0, 'Bot') +
      '<div><b>' +
      picture(2, 'Star') +
      ' +12</b><b>' +
      picture(3, 'Lava') +
      ' −30</b></div></div>',
    '<div class="finish"><div>👑' +
      picture(0, 'Leading bot') +
      '</div><span>• • • •</span>' +
      picture(4, 'Flag') +
      '</div>',
  ]
  const [name, title, description] = chapters[step]
  show(
    'Welcome to RL Playground',
    '<p>Teach a robot through trial and error. That’s reinforcement learning!</p>' +
      '<div class="tourTabs">' +
      chapters
        .map(([text], i) =>
          btn(
            'chapter' + i,
            ['box', 'brain', 'play'][i],
            text,
            () => tour(i, revisit),
            i === step ? 'active' : '',
          ),
        )
        .join('') +
      '</div>' +
      '<div class="tourArt">' +
      art[step] +
      '</div><h3>' +
      title +
      '</h3><p>' +
      description +
      '</p>' +
      '<div class="tourActions">' +
      btn(
        'backStep',
        '',
        step ? 'Back' : revisit ? 'Close' : 'Skip tour',
        () => {
          if (step) tour(step - 1, revisit)
          else if (revisit) modal.close()
          else designer(true)
        },
        'soft',
      ) +
      btn(
        'nextStep',
        '',
        step < 2
          ? 'Next · ' + chapters[step + 1][0]
          : revisit
            ? 'Got it'
            : 'Make my bot',
        () => {
          if (step < 2) tour(step + 1, revisit)
          else if (revisit) modal.close()
          else designer(true)
        },
        'primary',
      ) +
      '</div>',
  )
  modal.scrollTop = 0
}

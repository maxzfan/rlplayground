import '@fontsource-variable/nunito'
import './style.css'
import {
  createIcons,
  Boxes,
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
  Download,
  Copy,
  ChevronRight,
  Settings2,
  Move3d,
  History,
  Video,
} from 'lucide'
import { level, levels, engine, types, names, events } from './learn.js'
import { daily } from './daily.js'
import {
  cam,
  home,
  controls,
  objects,
  actors,
  pos,
  rebuild,
  mark,
  pick,
  robot,
  object,
  render,
  thumbnails,
} from './scene'
const $ = (id) => document.getElementById(id),
  panel = document.querySelector('aside'),
  modal = document.querySelector('dialog')
const icons = () =>
  createIcons({
    icons: {
      Boxes,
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
let w = level(0),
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
  sim,
  manual = false,
  follow = 0,
  challenge = null,
  freeSave = null,
  preview = false
const images = thumbnails(w),
  clone = structuredClone
const project = () => ({ w, demo, snap: snap && { ...snap, runs: [] }, past })
function stop() {
  if (recording?.state === 'recording') recording.stop()
  worker?.terminate()
  worker = null
  training = false
  manual = false
  paused = false
  bots = []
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
              load({ w: level(i) })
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
  show(
    'How to play',
    '<p><b>1 · Build</b> Pick a piece below and tap a tile. Drag pieces to move them. Drag empty space to orbit, right-drag to pan and scroll to zoom.</p><p><b>2 · Teach</b> Pick what earns points. Goal progress also takes points away for going backwards. The bot memorizes which moves earn the most future points from each spot.</p><p><b>3 · Play</b> Watch practice runs. Try a race against the earlier brains or show a route using arrow keys. Editing the world or its rules starts a new brain.</p><p>Spring pads launch the next move over one tile. Ice slides until dry ground. Collect all blue gates before finishing. When a ball is present, get it to the flag.</p>' +
      btn('helpDone', '', 'Got it', () => modal.close(), 'primary wide'),
  )
}
$('free').innerHTML = icon('boxes') + 'Playground'
$('daily').innerHTML = icon('trophy') + 'Daily'
$('free').onclick = () => {
  if (lab) lab.exit()
  if (challenge) {
    challenge = null
    load(freeSave)
  } else templates()
}
$('daily').onclick = () => (challenge ? board() : join())
function zoom(n) {
  cam.zoom = Math.min(4, Math.max(0.45, cam.zoom * n))
  cam.updateProjectionMatrix()
}
function choose(k) {
  tool = k
  panel.hidden = true
  mark(-1)
  draw()
}
function draw() {
  const d = !!challenge
  $('daily').classList.toggle('on', d)
  $('free').classList.toggle('on', !d)
  $('actions').innerHTML = d
    ? btn('rank', 'trophy', 'Leaderboard', board, 'primary')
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
    (d ? 'Daily · ' + challenge.date : levels[w.i][0]) + icon('chevron-down'),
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
    btn('plus', 'plus', '', () => zoom(1.22), '', 'Zoom in') +
    btn('minus', 'minus', '', () => zoom(0.82), '', 'Zoom out') +
    btn(
      'home',
      'house',
      '',
      () => {
        follow = 0
        home()
      },
      '',
      'Reset view',
    ) +
    btn('help', 'help-circle', '', help, '', 'Help')
  $('tools').hidden = mode !== 0
  $('tools').innerHTML =
    [
      ['mouse-pointer-2', 'Select and move', -2],
      ['hand', 'Pan', -3],
      ['eraser', 'Erase', -1],
    ]
      .map(([ic, t, k]) =>
        btn('tool' + k, ic, '', () => choose(k), tool === k ? 'active' : '', t),
      )
      .join('') +
    btn('settings', 'settings-2', '', environment, '', 'World settings')
  controls.mouseButtons.LEFT = tool === -3 ? 2 : 0
  $('world').style.cursor =
    tool === -3 ? 'grab' : tool >= -1 ? 'crosshair' : 'default'
  if (!mode)
    $('tray').innerHTML = types
      .map((type, i) =>
        btn(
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
        d ? 'Test my rewards' : 'Start learning',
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
          edit(() => (w = level(w.i)))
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
    'My bot',
    '<p>Drag your bot on the island to choose a starting spot.</p><label class="card">Color <input data-k="color" type="color" value="' +
      w.color +
      '"></label><label class="card">Body<select data-k="body">' +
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
function teach() {
  const d = !!challenge
  side(
    d ? 'Daily rewards' : 'Teach your bot',
    '<p>' +
      (d
        ? 'Tune the points, then test your bot. Only the official score counts.'
        : 'Give points for good moves. Take them away for mistakes. Tick Finish to end a try.') +
      '</p>' +
      w.rules
        .map(
          ([e, v, t], i) =>
            '<div class="card"><div>' +
            (d
              ? names[events.indexOf(e)]
              : '<select style="max-width:136px" data-event="' +
                i +
                '">' +
                options(names, events.indexOf(e)) +
                '</select><br><label><input data-end="' +
                i +
                '" type="checkbox" ' +
                (t ? 'checked' : '') +
                '>Finish</label>') +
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
        ? btn('official', 'trophy', 'Scoring & ranks', board, 'soft wide')
        : btn(
            'add',
            'plus',
            'Add a rule',
            () => {
              if (w.rules.length >= 20) return toast('20 rules maximum')
              edit(() => w.rules.push(['Jump', 1, false]))
              teach()
            },
            'soft wide',
          )) +
      '<p>Goal progress is positive toward the flag and negative away from it.</p>',
  )
  panel.querySelectorAll('input,select').forEach(
    (el) =>
      (el.onchange = () => {
        const a = el.dataset
        edit(() => {
          if (a.val != null) {
            el.value = Math.max(-200, Math.min(200, Number(el.value) || 0))
            w.rules[a.val][1] = +el.value
          }
          if (a.event != null) w.rules[a.event][0] = events[el.value]
          if (a.end != null) w.rules[a.end][2] = el.checked
        })
      }),
  )
}
function place(i, k, from = -1) {
  if (i < 0 || from === i) return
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
    if ([0, 4, 6].includes(k) && w.map.includes(k)) w.map[w.map.indexOf(k)] = -1
    w.map[i] = k
  })
}
let down
$('world').addEventListener(
  'pointerdown',
  (e) => {
    if (mode !== 0 || e.button !== 0 || tool === -3) return
    const i = pick(e),
      moving = i >= 0 && w.map[i] >= 0 && tool === -2
    down = { i, x: e.clientX, y: e.clientY, moving }
    if (moving || tool >= -1) {
      controls.enabled = false
      $('world').setPointerCapture(e.pointerId)
    }
  },
  true,
)
$('world').onpointermove = (e) => {
  if (!mode && (tool >= -1 || down?.moving)) mark(pick(e))
}
$('world').onpointerleave = () => mark(-1)
$('world').onpointercancel = () => {
  controls.enabled = true
  down = null
}
$('world').onpointerup = (e) => {
  if (!down) return
  controls.enabled = true
  const i = pick(e),
    { x, y, moving, i: from } = down
  down = null
  const moved = Math.hypot(e.clientX - x, e.clientY - y) > 5
  if (mode || i < 0) return
  if (moving && moved) place(i, w.map[from], from)
  else if (tool >= -1) place(i, tool)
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
    load({ w: daily(info.date) })
    board()
  } catch {
    toast('Daily needs the leaderboard server. Playground works offline.')
  }
}
function board() {
  const { date, rows, me, alias } = challenge
  show(
    'Daily · ' + date,
    '<p>Everyone gets the same map, 400 practice attempts and four tests. Tune the six rewards. Test as often as you like, then submit once per browser. Resets at midnight UTC.</p><div class="card">Each finish earns 200 + 50 per star − steps. No finish earns zero.</div><p>You’re ' +
      alias +
      (me ? ' · Rank #' + me.rank + ' · ' + me.points + ' points' : '') +
      '</p>' +
      (snap?.results
        ? '<h3>Your test • ' +
          snap.score +
          ' points</h3><p>' +
          snap.results
            .map((r, i) => 'Try ' + (i + 1) * 100 + ' → ' + r.points)
            .join(' · ') +
          '</p>' +
          (!me
            ? btn(
                'submit',
                'trophy',
                'Submit my ranked score',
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
        : '') +
      btn(
        'backDaily',
        'brain',
        snap ? 'Back to playground' : 'Tune rewards',
        () => modal.close(),
        'soft wide',
      ) +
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
            board()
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
            if (bots.length && bots.every((b) => b.done)) replay()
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
        btn('replay', 'rotate-ccw', 'Replay', () => replay(), 'soft') +
        (d
          ? btn(
              'results',
              'trophy',
              snap ? snap.score + ' pts' : 'Testing…',
              board,
              'primary',
            )
          : btn(
              'practice',
              'play',
              training ? 'End practice' : 'Practice',
              () => (training ? replay() : train()),
              'green',
            ) +
            btn('drive', 'gamepad-2', 'Show how', demonstrate) +
            btn('race', 'history', 'Race', race)) +
        btn(
          'follow',
          'camera',
          '',
          () => {
            follow = (follow + 1) % 3
            if (follow !== 2) home()
            toast(['Orbit view', 'Follow cam', 'Bot view'][follow])
          },
          '',
          'Change camera',
        ) +
        btn('stats', 'brain', '', stats, '', 'Learning progress')) +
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
              spawn([snap.record])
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
  panel.hidden = true
  past = []
  snap = null
  playBar()
  const d = challenge
  worker = new Worker(new URL('./worker.js', import.meta.url), {
    type: 'module',
  })
  worker.onmessage = ({ data }) => {
    snap = data
    if (data.results) {
      training = false
      past = data.results.map((r) => r.moves)
      worker.terminate()
      worker = null
      spawn([past[3]])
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
      : { w, demo, batch: 25 },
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
function spawn(runs, racing = false) {
  sim = engine(w)
  objects[sim.start().p].visible = false
  if (sim.start().b >= 0) objects[sim.start().b].visible = false
  actors.clear()
  bots = runs.map((moves, i) => {
    const model = robot(actors, {
      ...w,
      color: racing ? ['#ff425a', '#258aff', '#ffbe00'][i] : w.color,
      eyes: w.eyes && i === 0,
    })
    if (i && !racing) model.scale.setScalar(0.68)
    const s = sim.start()
    model.position.set(...pos(s.p))
    let ball
    if (s.b >= 0) {
      ball = new model.constructor()
      actors.add(ball)
      object(ball, 6)
      ball.position.set(...pos(s.b))
    }
    return {
      model,
      ball,
      s,
      prev: s,
      moves,
      index: 0,
      total: 0,
      seen: new Set([s.p]),
      time: 1,
      done: false,
    }
  })
}
function demonstrate() {
  invalidate()
  manual = true
  spawn([demo])
  playBar()
  toast('Drive with arrow keys or WASD. Press Learn my route when ready.')
}
function drive(a) {
  if (!manual || bots[0].s.end || demo.length >= w.limit) return
  demo.push(a)
}
window.onkeydown = (e) => {
  if (lab || modal.open || ['INPUT', 'SELECT'].includes(e.target.tagName))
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
function advance(b, dt, i) {
  if (b.done) return
  b.time += dt
  if (b.time >= 1) {
    if (b.index >= b.moves.length || b.s.end) {
      b.model.position.set(...pos(b.s.p))
      if (b.ball) b.ball.position.set(...pos(b.s.b))
      if (!manual) b.done = true
      return
    }
    b.time = 0
    b.prev = b.s
    const a = b.moves[b.index++]
    b.s = sim.step(b.s, a, b.seen)
    b.total += b.s.r
    b.model.rotation.y = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][a % 4]
    if (!i) {
      sim.items.forEach((j, k) => (objects[j].visible = !(b.s.mask & (1 << k))))
      $('feedback').textContent =
        (training ? 'Try ' + snap.count + '  ·  ' : '') +
        (b.s.win ? '🏁 ' : '') +
        b.total.toFixed(1) +
        ' pts  ' +
        (b.s.r >= 0 ? '+' : '') +
        Number(b.s.r.toFixed(1))
    }
  }
  const t = Math.min(1, b.time),
    u = pos(b.prev.p),
    v = pos(b.s.p)
  const mix = (a, b) => a + (b - a) * t
  b.model.position.set(
    mix(u[0], v[0]),
    Math.sin(t * Math.PI) * (b.s.jump ? 1.45 : 0.075),
    mix(u[2], v[2]),
  )
  if (w.body === 'Legs')
    b.model.userData.legs.forEach(
      (p, j) =>
        (p.rotation.x =
          (Math.sin((b.index + t + j) * Math.PI) * w.hinge * Math.PI) / 180),
    )
  if (b.ball) {
    const a = pos(b.prev.b),
      c = pos(b.s.b)
    b.ball.position.set(mix(a[0], c[0]), 0, mix(a[2], c[2]))
  }
}
let last = 0,
  ended = 0
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (bots.length && !paused && !modal.open) {
    bots.forEach((b, i) => advance(b, dt * (manual ? 10 : 5 * speed), i))
    if (bots.every((b) => b.done)) {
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
      const m = bots[0].model,
        t = m.position.clone()
      t.y += 1.05
      cam.position.copy(t)
      controls.target.copy(t)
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
  render(now, follow === 2 ? bots[0]?.model : null)
  requestAnimationFrame(frame)
}
let lab, pose, recording
load({ w })
requestAnimationFrame(frame)
if (location.hash === '#daily') join()
else if (location.hash.startsWith('#world=')) importLink()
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
      ![v.hinge, v.limit, v.gravity].every(
        (x) => Number.isInteger(x) && x >= 1 && x <= 150,
      ) ||
      !Array.isArray(v.rules) ||
      v.rules.length > 20 ||
      v.rules.some(
        (a) =>
          !Array.isArray(a) ||
          !events.includes(a[0]) ||
          !Number.isFinite(a[1]) ||
          Math.abs(a[1]) > 200 ||
          typeof a[2] !== 'boolean',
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
    pose = rig(actors, cfg, w.color)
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

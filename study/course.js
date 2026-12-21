import { explain } from './feedback.js'
import { guide } from './guide.js'
import { face, moveBot } from './robot.js'
import { connect, record } from './account.js'
import { predict, project } from './practice.js'
let projectEditor
import '@fontsource-variable/nunito'
import 'katex/dist/katex.min.css'
import './study.css'
import katex from 'katex'
import { lessons, units } from './lessons.js'
import { calculate } from './python.js'
import { editor } from './editor.js'
import { paths, graph, num, animateRoute } from './visual.js'
import {
  createIcons,
  BookOpen,
  Play,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  RotateCcw,
  CodeXml,
  CalendarDays,
  PanelLeft,
  Blocks,
  ArrowRight,
  X,
  Lightbulb,
} from 'lucide'
const $ = (s) => document.getElementById(s)
const icon = (s) => '<i data-lucide="' + s + '"></i>'
function icons() {
  createIcons({
    icons: {
      BookOpen,
      Play,
      Check,
      ChevronRight,
      ChevronLeft,
      ArrowUpRight,
      RotateCcw,
      CodeXml,
      CalendarDays,
      PanelLeft,
      Blocks,
      ArrowRight,
      X,
      Lightbulb,
    },
  })
}
let store = 'rl.study.v1'
let data
try {
  data = JSON.parse(localStorage.getItem(store))
} catch {}
data ??= { current: 0, progress: {} }
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(data))
  } catch {
    $('progress').title = 'Storage unavailable. Progress is temporary.'
  }
}
let index,
  lesson,
  state,
  view,
  cm,
  revision = 0,
  model,
  program,
  changed,
  exercise = false,
  sequence = 0
const key = (i) => lessons[i].number
const done = (i) => data.progress[key(i)]?.quiz && data.progress[key(i)]?.lab
function progress() {
  const count = lessons.filter((_, i) => done(i)).length
  const milestone = $('milestone')
  if (milestone) {
    milestone.textContent = done(index)
      ? count === lessons.length
        ? 'Course complete! You finished all ' + count + ' lessons.'
        : 'Lesson complete · ' + count + ' of ' + lessons.length
      : state.lab
        ? 'Answer the question above to finish.'
        : state.quiz
          ? 'Finish the exercise to complete this lesson.'
          : 'Complete the exercise and the question.'
    milestone.classList.toggle('earned', !!done(index))
  }
  $('progress').innerHTML =
    '<b>' +
    count +
    ' / ' +
    lessons.length +
    '</b> complete<progress value="' +
    count +
    '" max="' +
    lessons.length +
    '"></progress>'
  document.querySelectorAll('[data-lesson]').forEach((b, i) => {
    b.classList.toggle('selected', i === index)
    b.querySelector('span').textContent = done(i) ? '✓' : key(i)
    b.classList.toggle('complete', !!done(i))
    if (i === index) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  })
}
function layout() {
  document.body.innerHTML = `
 <header><a class="brand" href="/" aria-label="RL Playground home">${face} RL Playground</a>
 <nav aria-label="Study mode"><button id="read">${icon('book-open')} Learn</button><button id="play">${icon('play')} Lab</button><a class="daily" href="?study#daily">${icon('calendar-days')} Daily</a></nav><div class="rightNav">
<button id="login">Sign in</button></div></header>
 <div class="shell"><aside id="sidebar">
 <div class="courseTitle"><strong>CS224R: Reinforcement Learning</strong><div id="progress"></div></div>
 <div class="chapters"><svg class="trail" width="64" aria-hidden="true"><path fill="none" stroke="#b7c7d4" stroke-width="2" stroke-dasharray="3 4"/></svg><div id="walker">${face}</div>${units.map((unit, n) => '<h3>' + unit + '</h3>' + lessons.map((l, i) => (n === l.unit ? '<button data-lesson="' + i + '"><span>' + l.number + '</span>' + l.short + '</button>' : '')).join('')).join('')}</div>
 </aside><button id="shade" aria-label="Close lesson list"></button>
 <main id="content"></main></div>`
  $('read').onclick = () => navigate(index, 'learn')
  $('play').onclick = () => navigate(index, 'play')
  $('shade').onclick = () => {
    if (!document.body.classList.contains('drawer')) return
    document.body.classList.remove('drawer')
    $('list').setAttribute('aria-expanded','false')
    $('list').focus({preventScroll:true})
  }
  document
    .querySelectorAll('[data-lesson]')
    .forEach((b) => (b.onclick = () => navigate(+b.dataset.lesson, view)))
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('shade').click()
  })
}
function navigate(i, v) {
  const hash = '#' + v + '/' + key(i)
  if (location.hash === hash) $('shade').click()
  else location.hash = hash
}
let readingPosition = 0,
  expanded = []
function route() {
  const [, v, n] = location.hash.match(/^#(learn|play)\/(\d+)$/) || []
  const i = lessons.findIndex((l) => l.number === n)
  if (!location.hash && !location.search) return location.reload()
  if (i < 0) {
    history.replaceState({}, '', '/#learn/' + key(data.current))
    return route()
  }
  document.body.classList.remove('drawer')
  if (index === i && view === 'learn' && v === 'play') {
    readingPosition = $('content').scrollTop
    expanded = Array.from(
      document.querySelectorAll('main details'),
      (el) => el.open,
    )
  }
  if (index !== i) {
    readingPosition = 0
    expanded = []
    index = i
    lesson = lessons[i]
    data.current = i
    state = data.progress[key(i)] ??= {
      x: lesson.inputs[0][4],
      y: lesson.inputs[1][4],
    }
    model = null
    program = lesson.code
    changed = false
    exercise = false
    revision++
  }
  view = v
  save()
  render()
}
function render() {
  sequence++
  projectEditor?.destroy()
  projectEditor = null
  cm?.destroy()
  cm = null
  const l = lesson,
    play = view === 'play'
  document.body.classList.toggle('playing', play)
  document.title = l.short + ' · RL Playground'
  $('read').setAttribute('aria-pressed', !play)
  $('play').setAttribute('aria-pressed', play)
  $('content').innerHTML = `
 <div class="page">
 <div class="breadcrumb"><button id="list" aria-label="Table of contents" aria-controls="sidebar" aria-expanded="false">${icon('panel-left')} Contents</button><span>${units[l.unit]}</span>${icon('chevron-right')} <b>${l.short}</b>
 <div class="stepper"><button id="prev" aria-label="Previous lesson" ${index ? '' : 'disabled'}>${icon('chevron-left')}</button><button id="next" aria-label="Next lesson" ${index === lessons.length - 1 ? 'disabled' : ''}>${icon('chevron-right')}</button></div></div>
 <div class="columns">
 <article>
 <div class="eyebrow">LECTURE ${l.number}</div>
 <h1>${play ? l.title : l.short}</h1><p class="lead">${l.intro}</p>
 <section id="theory">
 <details class="guide"><summary>How to use this course</summary>
 <p>Start with States &amp; rewards and follow the robot down the chapter list. You’ll need basic algebra. The lessons introduce probability and Python as you go. No installation or prior work in reinforcement learning is required.</p>
 <p>Read the example, predict what the robot will do, then adjust the sliders. Complete the exercise and answer the question at the end to finish a lesson. Lab opens the same experiment with a prediction game.</p>
 <p>In Python, <code>def solve(x, y):</code> starts a function with two inputs. Indent its instructions. Use <code>=</code> to store a value, <code>*</code> to multiply, <code>**</code> for powers, and <code>return a, b</code> to send two results back to the graph. Run the example first, then try writing your own.</p>
 </details><h2>${l.title}</h2><p>${l.concept}</p>
 <div class="math">${katex.renderToString(l.formula, { displayMode: true, throwOnError: true, output: 'htmlAndMathml' })}</div>
 <p>${l.meaning}</p><details class="guide"><summary>Read the equation</summary><p>${guide[l.number][0]}</p></details>
 <div class="example"><h2>Example</h2><p>${index === 0 ? 'Suppose the bot has to wait three extra steps. With a discount factor of 0.8, the five-point prize is worth' : l.example}</p>
 ${index === 0 ? '<div class="math">' + katex.renderToString(String.raw`5 \times 0.8^3 = 2.56 > 2.`, { displayMode: true }) + '</div><p>Waiting pays off. Lower the discount factor to 0.6 and the same prize is worth only 1.08 points. At what discount factor would the bot be indifferent?</p><details><summary>Show the calculation</summary><div class="math">' + katex.renderToString(String.raw`5\gamma^3=2 \quad\Longrightarrow\quad \gamma=\sqrt[3]{2/5}\approx 0.737`, { displayMode: true }) + '</div></details>' : ''}</div>
 </section>
 <section id="challenge"></section><section id="predict"></section>
 </article>
 <section class="lab">
 <div class="labhead"><strong>Interactive model</strong><button id="reset">${icon('rotate-ccw')} Reset</button></div>
 <div id="figure"></div>
 <div class="labcontent">
 <div class="metrics">${l.outputs.map((o, i) => '<div><span>' + o + '</span><b id="value' + i + '">…</b></div>').join('')}</div>
 ${l.inputs.map(([name, min, max, step], i) => `<label>${name}<output id="out${i}"></output><input id="param${i}" type="range" min="${min}" max="${max}" step="${step}" value="${i ? state.y : state.x}"></label>`).join('')}
 <div id="verdict" aria-live="polite"></div>
 <button id="tryIt" class="primary"></button>
 <div id="status" role="status"></div></div>
 </section>
 <div class="reading"><details class="guide"><summary>Show a solution</summary><p>${guide[l.number][1]}</p></details><section id="codeLab">
 <div class="row"><h2>Try it in Python</h2><button id="task"></button></div>
 <p id="prompt"></p>
 <div class="codebox">
 <div class="codehead"><strong>${icon('code-xml')} Python</strong><button id="restore">Restore example</button><button id="run">${icon('play')} Run code</button></div>
 <div id="editor"></div><pre id="console" aria-live="polite"></pre></div>
 <p class="fine">MicroPython runs on this device. Press Ctrl / ⌘ + Enter to run. Your changes stay in this browser.</p>
 </section>
 <section id="project"></section><section id="check"><h2>Check your understanding</h2><p>${l.question}</p>
 ${l.answers.map((s, i) => '<button data-answer="' + i + '"><b>' + ['A', 'B', 'C'][i] + '</b>' + s + '</button>').join('')}<p id="why" aria-live="polite"></p></section>
 <div class="bottom"><small id="milestone" aria-live="polite"></small><button class="primary" id="continue">${index === lessons.length - 1 ? 'Review labs' : 'Next lesson'} ${icon('arrow-right')}</button></div>
 <footer>RL Playground · An independent course inspired by Stanford CS224R.</footer>
 </div></div></div>`
  const figure = $('figure')
  if (index) {
    figure.title = 'Drag the robot to change ' + l.inputs[0][0]
    figure.style.touchAction = 'pan-y'
    const drag = (e) => {
      if (!figure.querySelector('.chartArt')) return
      const box = figure.getBoundingClientRect(),
        input = $('param0')
      const fraction = (((e.clientX - box.left) / box.width) * 420 - 46) / 346
      input.value = +input.min + fraction * (input.max - input.min)
      input.dispatchEvent(new Event('input'))
    }
    figure.onpointerdown = (e) => {
      figure.setPointerCapture(e.pointerId)
      drag(e)
    }
    figure.onpointermove = (e) => {
      if (figure.hasPointerCapture(e.pointerId)) drag(e)
    }
  }
  $('list').onclick = () => {
    $('list').setAttribute('aria-expanded',String(document.body.classList.toggle('drawer')))
    if (document.body.classList.contains('drawer')) {
      moveBot()
      const selected = document.querySelector('.selected')
      selected.scrollIntoView({ block: 'center' })
      selected.focus({ preventScroll: true })
    }
  }
  $('prev').onclick = () => navigate(index - 1, view)
  $('next').onclick = () => navigate(index + 1, view)
  $('continue').onclick = () => {
    let i = index + 1
    if (i === lessons.length) {
      i = lessons.findIndex((_, n) => !done(n))
      if (i < 0) i = 0
    }
    navigate(i, 'learn')
  }
  $('tryIt').onclick = () => {
    if (index === 0)
      animateRoute(model.pair[1] > model.pair[0], state.y, state.x, changed)
  }
  $('reset').onclick = () => {
    sequence++
    if (!play)
      $('console').textContent =
        'Experiment reset. Your code is still in the editor.'
    state.x = l.inputs[0][4]
    state.y = l.inputs[1][4]
    $('param0').value = state.x
    $('param1').value = state.y
    program = l.code
    changed = false
    model = null
    refresh()
  }
  for (const i of [0, 1])
    $('param' + i).oninput = (e) => {
      state[i ? 'y' : 'x'] = +e.target.value
      refresh()
    }
  $('challenge').innerHTML =
    '<strong id="goalTitle"></strong><p>' +
    l.goal +
    '</p><div id="target"></div><button id="switch"></button>'
  $('switch').onclick = () => navigate(index, play ? 'learn' : 'play')
  if (!play) {
    setupEditor()
    if (index === 5) projectEditor = project($('project'), state, save)
    document.querySelectorAll('[data-answer]').forEach(
      (b) =>
        (b.onclick = () => {
          state.answer = +b.dataset.answer
          state.quiz ||= state.answer === l.correct
          if (done(index)) record(key(index))
          feedback()
          save()
          progress()
        }),
    )
    feedback()
  }
  icons()
  progress()
  const selected = document.querySelector('.selected')
  moveBot()
  if (selected) selected.scrollIntoView({ block: 'nearest' })
  if (!play)
    document
      .querySelectorAll('main details')
      .forEach((el, i) => (el.open = !!expanded[i]))
  $('content').scrollTop = play ? 0 : readingPosition
  window.scrollTo(0, 0)
  refresh()
}
function feedback() {
  const l = lesson
  document.querySelectorAll('[data-answer]').forEach((b, i) => {
    b.className = i === state.answer ? (i === l.correct ? 'yes' : 'no') : ''
  })
  $('why').textContent =
    state.answer === undefined
      ? ''
      : state.answer === l.correct
        ? 'Correct. ' + l.why
        : 'Try again. ' + l.why
}
function inputs() {
  const [, min, max, step] = lesson.inputs[0]
  return Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => [
    Number((min + i * step).toFixed(6)),
    state.y,
  ])
}
function curveUpdate(out) {
  model = { out, y: state.y }
  paint()
}
let scheduled
function refresh() {
  save()
  for (const [i, v] of [state.x, state.y].entries())
    $('out' + i).textContent = num(v)
  clearTimeout(scheduled)
  const id = ++revision
  if (model?.y === state.y) {
    paint()
    return
  }
  $('status').classList.remove('earned')
  $('tryIt').disabled = true
  $('status').textContent = 'Calculating…'
  const code = program
  scheduled = setTimeout(async () => {
    try {
      const { out } = await calculate(code, inputs())
      if (id === revision) curveUpdate(out)
    } catch (e) {
      if (id === revision) {
        $('target').textContent = ''
        $('predict').replaceChildren()
        $('figure').replaceChildren()
        $('value0').textContent = $('value1').textContent = '—'
        $('status').textContent = e.message
        $('verdict').textContent = 'Reset the example or edit your code.'
      }
    }
  }, 50)
}
function paint() {
  const [x, y] = [state.x, state.y]
  const [, min, , step] = lesson.inputs[0]
  const pair = model.out[Math.round((x - min) / step)]
  model.pair = pair
  if (view === 'play') predict($('predict'), lesson, model, x)
  const [a, b] = pair
  $('value0').textContent = num(a)
  $('value1').textContent = num(b)
  $('figure').innerHTML =
    index === 0 ? paths(y, pair) : graph(model.out, lesson.inputs, x)
  const hit = !changed && lesson.passes(x, y, pair)
  $('verdict').textContent = changed
    ? 'Your function returned ' + num(a) + ' and ' + num(b) + '.'
    : explain(lesson.number, x, y, pair)
  $('tryIt').disabled = false
  $('tryIt').hidden = index !== 0
  $('tryIt').style.display = index === 0 ? 'flex' : 'none'
  $('tryIt').textContent = '▶ Run the route'
  $('status').textContent = changed
    ? 'Showing your Python results'
    : hit
      ? '✓ Exercise solved'
      : ''
  $('status').classList.toggle('earned', hit)
  if (hit) {
    state.lab = true
    if (state.quiz) record(key(index))
    progress()
    save()
  }
  $('goalTitle').textContent = view === 'play' ? 'Challenge' : 'Exercise'
  $('target').textContent = changed
    ? 'Reset the model to check your answer.'
    : !hit && state.lab
      ? 'Previously solved'
      : ''
  $('switch').textContent =
    view === 'play' ? 'Read the chapter →' : 'Open in Lab →'
  if (index === 5)
    $('target').innerHTML +=
      ' <a id="sandbox" href="?sandbox&alpha=' +
      x +
      '&gamma=' +
      y +
      '">Train the 3D bot with these settings ↗</a>'
}
function setupEditor() {
  const l = lesson
  const template =
    l.code.slice(0, l.code.indexOf('):\n') + 3) +
    '    # Return ' +
    l.outputs.join(' and ') +
    '\n    return 0, 0'
  function mount() {
    sequence++
    cm?.destroy()
    $('editor').replaceChildren()
    $('task').textContent = exercise
      ? 'View solution'
      : state.solved
        ? '✓ Practice again'
        : 'Code it yourself'
    $('prompt').textContent = exercise
      ? 'Implement solve using the equation. Return both values in order. Run your code to check it against the reference.'
      : 'Edit solve and run it to update the live experiment. The two arguments come from the sliders.'
    const k = exercise ? 'solution' : 'draft'
    cm = editor(
      $('editor'),
      state[k] ?? (exercise ? template : l.code),
      (code) => {
        sequence++
        state[k] = code
        save()
        $('console').textContent = 'Edited · run to update'
      },
      run,
    )
    $('console').textContent =
      state[k] && state[k] !== program
        ? 'Saved code · run to update the model'
        : 'Ready to run'
  }
  $('restore').onclick = () => {
    exercise = false
    delete state.draft
    program = l.code
    changed = false
    model = null
    mount()
    refresh()
  }
  $('task').onclick = () => {
    exercise = !exercise
    mount()
  }
  async function run() {
    const code = cm.state.doc.toString(),
      id = ++sequence
    $('console').textContent = 'Running…'
    const args = inputs(),
      v = state.y
    const tests = [0, 0.25, 0.5, 0.75, 1].map((f) =>
      l.inputs.map(([, min, max, step]) =>
        Number((min + step * Math.round(((max - min) * f) / step)).toFixed(5)),
      ),
    )
    try {
      const [actual, ref] = await Promise.all([
        calculate(code, args.concat(tests)),
        calculate(l.code, args.concat(tests)),
      ])
      if (id !== sequence) return
      if (v !== state.y) {
        $('console').textContent = 'Inputs changed. Run again.'
        return
      }
      const wrong = ref.out.findIndex((p, i) =>
        p.some(
          (n, j) =>
            Math.abs(n - actual.out[i][j]) > 0.0001 * Math.max(1, Math.abs(n)),
        ),
      )
      const msg =
        wrong < 0
          ? 'All ' + ref.out.length + ' checks passed.'
          : 'At (' +
            args.concat(tests)[wrong].join(', ') +
            ') expected ' +
            ref.out[wrong].map(num).join(', ') +
            ', got ' +
            actual.out[wrong].map(num).join(', ') +
            '.'
      program = code
      changed = code !== l.code && wrong >= 0
      revision++
      clearTimeout(scheduled)
      curveUpdate(actual.out.slice(0, args.length))
      $('console').textContent =
        'solve(' +
        state.x +
        ', ' +
        state.y +
        ') → ' +
        model.pair.map(num).join(', ') +
        '\n' +
        msg +
        (actual.log ? '\n' + actual.log : '')
      if (wrong < 0 && exercise) {
        state.solved = true
        save()
        $('task').textContent = '✓ View solution'
      }
    } catch (e) {
      if (id === sequence) $('console').textContent = e.message
    }
  }
  $('run').onclick = run
  mount()
}
layout()
new ResizeObserver(moveBot).observe(document.querySelector('.chapters'))
connect((numbers, scope) => {
  store += '.' + scope
  try {
    data = JSON.parse(localStorage.getItem(store))
  } catch {
    data = null
  }
  data ??= { current: 0, progress: {} }

  for (const n of numbers) {
    const l = lessons.find((l) => l.number === n)
    if (!l) continue
    const saved = (data.progress[n] ??= {
      x: l.inputs[0][4],
      y: l.inputs[1][4],
    })
    saved.lab = saved.quiz = true
  }
}).finally(() => {
  window.addEventListener('hashchange', route)
  route()
})

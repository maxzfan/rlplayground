import { num } from './visual.js'
import { calculate } from './python.js'
import { editor } from './editor.js'

export function predict(root, l, model, x) {
  const [, min, , step] = l.inputs[0]
  const current = Math.round((x - min) / step)
  const candidates = model.out
    .map((pair, i) => ({ pair, i }))
    .filter((o) => o.i !== current)
  const other = candidates[Math.floor(Math.random() * candidates.length)]
  const j =
    Math.abs(other.pair[1] - model.pair[1]) >=
    Math.abs(other.pair[0] - model.pair[0])
      ? 1
      : 0
  const before = +num(model.pair[j]),
    after = +num(other.pair[j])
  const correct = Math.sign(after - before) + 1
  root.innerHTML =
    '<strong>Predict the next move</strong><p></p><div></div><small aria-live="polite"></small>'
  root.querySelector('p').textContent =
    'If you move ' +
    l.inputs[0][0] +
    ' from ' +
    num(x) +
    ' to ' +
    num(min + step * other.i) +
    ', what happens to “' +
    l.outputs[j] +
    '” at the precision shown?'
  for (const [i, label] of ['Lower', 'Same', 'Higher'].entries()) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => {
      root.querySelectorAll('button').forEach((b) => (b.disabled = true))
      root.querySelectorAll('button')[correct].className = 'answer'
      root.querySelector('small').textContent =
        (i === correct ? 'Correct! ' : 'Check the result. ') +
        before +
        ' → ' +
        after +
        '    '
      const next = document.createElement('button')
      next.textContent = 'Another round'
      next.onclick = () => predict(root, l, model, x)
      root.querySelector('small').append(next)
    }
    root.querySelector('div').append(button)
  }
}
const chain = `def solve(alpha, gamma):
    # From A, take 2 now or go A → B → C → prize.
    # The last transition pays 5. Others pay 0.
    q = [0.0, 0.0, 0.0]
    for episode in range(1, 9):
        for s in range(3):
            target = 5 if s == 2 else gamma * q[s+1]
            q[s] += alpha * (target - q[s])
        print(episode, [round(v, 3) for v in q])
    return 2, q[0]`
export function project(root, state, save) {
  root.innerHTML = `<h2>Mini project · Train a route</h2>
 <p>At A, your bot can take 2 and stop or follow a corridor to collect 5. Train on eight trips down the corridor. Each row prints the trip number and the estimated values of moving forward at A, B and C.</p>
 <p>Set α to 1 and γ to 0.9 with the sliders. Why does A stay at zero until trip three? Try reversing the order of updates with <code>range(2, -1, -1)</code>. Here you can replay the transitions because the route is fixed.</p>
 <div class="codebox"><div class="codehead"><strong>Python</strong><button id="restartChain">Restore</button><button id="trainChain">Train route</button></div><div id="chainEditor"></div><pre aria-live="polite" id="training">Run to see the estimates at A, B and C.</pre></div>
 <details><summary>Why the order matters</summary><p>On the first forward pass, only C sees the prize. B uses C’s new estimate on the second trip. A can finally use B’s on the third. Backward replay carries the signal all the way to A in one pass. At α = 1 and γ = 0.9 the long route is worth 5 × 0.9² = 4.05.</p></details>`
  const result = root.querySelector('pre')
  const cm = editor(
    root.querySelector('#chainEditor'),
    state.chain ?? chain,
    (code) => {
      state.chain = code
      save()
    },
    run,
  )
  root.querySelector('#restartChain').onclick = () => {
    cm.dispatch({
      changes: { from: 0, to: cm.state.doc.length, insert: chain },
    })
    result.textContent = 'Example restored.'
  }
  async function run() {
    const { x, y } = state
    result.textContent = 'Training…'
    try {
      const {
        log,
        out: [[a, b]],
      } = await calculate(cm.state.doc.toString(), [[x, y]])
      result.textContent =
        'α = ' +
        x +
        '   γ = ' +
        y +
        '\nTrip   [A, B, C]\n' +
        log +
        '\nTake now ' +
        num(a) +
        ' · Corridor ' +
        num(b) +
        '\n' +
        (a === b
          ? 'Tie'
          : a > b
            ? 'Take the immediate prize.'
            : 'Choose the corridor.')
    } catch (e) {
      result.textContent = e.message
    }
  }
  root.querySelector('#trainChain').onclick = run
  return cm
}

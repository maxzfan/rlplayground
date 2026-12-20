import { flight } from './flight.js'
import '@fontsource-variable/nunito'
import './home.css'
import island from './island.png'
import { face } from './robot.js'
import { connect } from './account.js'
import { lessons } from './lessons.js'
document.body.innerHTML = `
<header><strong>${face}RL Playground</strong><a href="?study#daily">Daily game ↗</a><button id="login">Sign in</button></header>
<main>
<h1>How does a robot learn?</h1>
<p>Explore reinforcement learning by training a bot or taking the course.</p>
<div class="choices">
<a href="?sandbox" id="game"><img src="${island}" alt="A yellow robot navigating a 3D maze with stars, lava and a flag">
<h2>Play the game <span>→</span></h2>
<p>Build a world, set rewards, and watch your robot learn a route to the flag.</p></a>
<a href="?course" id="course">
<svg viewBox="0 0 500 292" role="img" aria-label="Two paths through a state diagram with different rewards">
<defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#ffffff" opacity=".09"/></pattern>
<marker id="point" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3"><path d="M0 0L6 3L0 6" fill="none" stroke="#b6dacd"/></marker></defs>
<rect width="500" height="292" fill="#183e3c"/><rect width="500" height="292" fill="url(#grid)"/>
<g fill="none" stroke="#b6dacd" stroke-width="2" marker-end="url(#point)">
<path d="M108 120Q140 65 205 65"/><path d="M110 139Q147 178 205 178"/><path d="M270 178H372"/></g>
<g fill="#214b49" stroke="#ecf6ea" stroke-width="2"><circle cx="83" cy="130" r="30"/><circle cx="238" cy="65" r="26"/><circle cx="238" cy="178" r="26"/><circle cx="405" cy="178" r="26"/></g>
<g fill="#f9fbef" font-family="Georgia,serif" text-anchor="middle" font-size="24" font-style="italic"><text x="83" y="137">s₀</text><text x="238" y="185">s₁</text>
<g fill="#ffcf61" font-style="normal"><text x="238" y="73">+2</text><text x="405" y="186">+5</text></g>
<text x="250" y="256" font-size="26">V(s₀) = max { 2, 5γ }</text></g>
<g fill="#bed8d2" font-family="Nunito Variable" font-size="14"><text x="98" y="62">stop</text><text x="102" y="194">wait</text><text x="292" y="165">collect</text></g></svg>
<h2><b id="courseAction">Begin learning</b> <span>→</span></h2>
<p id="summary">Learn the math, run Python, and test your ideas in 17 interactive lessons.</p></a>
</div></main>`
let scope = ''
let completed = []
connect((numbers, id) => {
  completed = numbers
  scope = '.' + id
}).finally(() => {
  try {
    const state = JSON.parse(localStorage.getItem('rl.study.v1' + scope))
    const lesson = lessons[state?.current]
    const started =
      completed.length ||
      Object.values(state?.progress ?? {}).some(
        (s) =>
          s.started ||
          s.lab ||
          s.quiz ||
          s.answer !== undefined ||
          s.draft ||
          s.solution ||
          s.chain,
      )
    if (started && lesson) {
      document.querySelector('#courseAction').textContent =
        'Continue the course'
      document.querySelector('#summary').textContent =
        'Lesson ' + lesson.number + ' · ' + lesson.short
    } else if (started)
      document.querySelector('#courseAction').textContent =
        'Continue the course'
  } catch {}
})
window.addEventListener('hashchange', () => location.reload())

flight()

import { contest } from './daily.js'
import { trainer } from './learn.js'
let brain
onmessage = ({ data }) => {
  if (data.date) return postMessage(contest(data.date, data.values))
  if (data.w) brain = trainer(data.w, data.demo, Math.random, data.settings)
  const runs = []
  for (let i = 0; i < data.batch; i++) {
    const r = brain.episode()
    if (i < 16) runs.push(r)
  }
  postMessage({ ...brain.snapshot(), runs })
}

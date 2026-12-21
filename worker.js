import { dailyTraining } from './daily.js'
import { trainer } from './learn.js'
let brain, dailySession
onmessage = ({ data }) => {
  if (data.date) dailySession = dailyTraining(data.date, data.values)
  if (dailySession) {
    let step = dailySession.next()
    while (data.finish && !step.done) step = dailySession.next()
    postMessage(step.value)
    if (step.done) dailySession = null
    return
  }
  if (data.w) brain = trainer(data.w, data.demo, Math.random, data.settings)
  const runs = []
  for (let i = 0; i < data.batch; i++) {
    const r = brain.episode()
    if (i < 16) runs.push(r)
  }
  postMessage({ ...brain.snapshot(), runs })
}

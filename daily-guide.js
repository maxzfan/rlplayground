import { face } from './study/robot.js'
import './daily-guide.css'

function routes() {
  const tiles = Array.from({ length: 10 }, (_, i) => {
    const x = 39 + (i % 5) * 49,
      y = i < 5 ? 37 : 91
    return `<rect x="${x - 23}" y="${y - 22}" width="46" height="47" rx="9" fill="#c2d6be"/><rect x="${x - 23}" y="${y - 23}" width="46" height="44" rx="9" fill="${i < 5 ? '#e8f6d5' : '#d7efbc'}"/>`
  }).join('')
  return `<svg class="dailyMap" viewBox="0 0 275 130" role="img" aria-label="The robot can go four steps straight to the flag or take six steps via a star.">
  ${tiles}
  <path d="M39 37H235" stroke="#6251bb" stroke-width="4" stroke-dasharray="5 7" stroke-linecap="round"/>
  <path d="M39 37V81Q39 91 49 91H225Q235 91 235 81V37" stroke="#087965" stroke-width="4" stroke-linejoin="round" fill="none"/>
  <path d="M92 31l8 6-8 6M190 31l8 6-8 6" fill="#6251bb"/>
  <path d="M85 84l9 7-9 7M183 84l9 7-9 7M228 69l7-9 7 9" fill="#087965"/>
  <g transform="translate(137 90)"><path d="M0-17 5-6 17-5 8 4 10 16 0 10-10 16-8 4-17-5-5-6Z" fill="#ffcf30" stroke="#d38a06" stroke-linejoin="round" stroke-width="2"/></g>
  <ellipse cx="235" cy="42" rx="11" ry="4" fill="#97b996"/>
  <path d="M235 41V8" stroke="#25304b" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M236 9q7-4 13 0t12 0v16q-6 4-12 0t-13 0Z" fill="#f14453"/>
  ${face.replace('<svg', '<svg x="20" y="5" width="38" height="41"')}
  </svg>`
}

export const slides = [
  {
    title: 'Set rewards. Shape the route.',
    art: routes(),
    text: 'Reward stars to encourage detours. Give each step a penalty to favor shortcuts.',
  },
  {
    title: 'Watch your bot learn',
    art: `<div class="practicePath">${face}<div>${[100, 200, 300, 400].map((n) => '<span>' + n + '</span>').join('')}</div>Practice runs</div>`,
    text: 'Tap <b>Start learning</b>. Your bot practices 400 times and tests its best moves every 100 tries.',
  },
  {
    title: 'Make every step count',
    art: '<div class="scoreSketch"><div>🚩<b>200</b>finish</div><div>⭐<b>+50</b>per star</div><div>👣<b>−1</b>per step</div></div>',
    text: 'All four test scores add up. Miss the flag and that test earns zero.',
  },
]
export function dailyGuide(i) {
  const slide = slides[i]
  return `<section class="dailyGuide" aria-live="polite">
 <div class="dailyArt">${slide.art}</div>
 <h3>${slide.title}</h3><p>${slide.text}</p>
 </section>`
}
export function dailyResults(snap) {
  return `<div class="dailyResults"><strong>${snap.score} points</strong>
 <details><summary>See all four tests</summary>
 ${snap.results.map((r, i) => `<div><span>After ${(i + 1) * 100} tries</span><span>${r.win ? r.stars + ' ' + (r.stars === 1 ? 'star' : 'stars') + ' · ' + r.moves.length + ' steps' : 'Missed flag'}</span><b>${r.points} pts</b></div>`).join('')}
 </details></div>`
}

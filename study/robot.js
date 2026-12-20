export const face = `<svg viewBox="0 0 52 54" aria-hidden="true" class="mascot">
<ellipse cx="26" cy="50" rx="19" ry="3" fill="#172744" opacity=".14"/>
<path d="M26 14V5" stroke="#1a2b40" stroke-width="3"/><circle cx="26" cy="5" r="4" fill="#ff593c"/>
<rect x="10" y="37" width="11" height="13" rx="4" fill="#18283b"/><rect x="31" y="37" width="11" height="13" rx="4" fill="#18283b"/>
<rect x="1" y="21" width="50" height="13" rx="5" fill="#e4941e"/>
<rect x="4" y="11" width="44" height="34" rx="11" fill="#ed9a17"/>
<rect x="4" y="10" width="44" height="32" rx="11" fill="#ffca43"/>
<rect x="8" y="15" width="36" height="23" rx="8" fill="#17273e"/>
<path d="M19 23v7m14-7v7" stroke="#8bfaff" stroke-width="4" stroke-linecap="round"/></svg>`

export function moveBot() {
  const track = document.querySelector('.chapters'),
    bot = document.querySelector('#walker')
  const nodes = [...track.querySelectorAll('button span')]
  if (!track.clientWidth || !track.querySelector('.selected')) return
  const points = nodes.map((el) => [
    el.parentNode.offsetLeft + el.offsetLeft + el.offsetWidth / 2,
    el.parentNode.offsetTop + el.offsetTop + el.offsetHeight / 2,
  ])
  const path = track.querySelector('svg.trail')
  path.setAttribute('height', points.at(-1)[1])
  path
    .querySelector('path')
    .setAttribute(
      'd',
      points
        .map(([x, y], i) =>
          i
            ? 'C' +
              points[i - 1][0] +
              ' ' +
              (points[i - 1][1] + y) / 2 +
              ' ' +
              x +
              ' ' +
              (points[i - 1][1] + y) / 2 +
              ' ' +
              x +
              ' ' +
              y
            : 'M' + x + ' ' + y,
        )
        .join(' '),
    )
  const [x, y] =
    points[nodes.findIndex((n) => n.parentNode.matches('.selected'))]
  const dx = bot.offsetLeft - x + 20,
    dy = bot.offsetTop - y + 25
  if (
    bot.style.top &&
    (dx || dy) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    bot.animate(
      [
        { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
        {
          transform:
            'translate(' +
            (dx / 2 + 13) +
            'px,' +
            (dy / 2 - 26) +
            'px) rotate(12deg)',
        },
        { transform: 'translateY(2px) scale(1.08,.9)' },
        { transform: 'none' },
      ],
      { duration: 460, easing: 'ease-in-out' },
    )
  }
  bot.style.left = x - 20 + 'px'
  bot.style.top = y - 25 + 'px'
}

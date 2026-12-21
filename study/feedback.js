import { num } from './visual.js'

// Explain the implication of the current numbers in the language of each exercise.
export function explain(number, x, y, [a, b]) {
  const gap = num(Math.abs(b - a))
  const same = gap === '0'
  const direction = b > a ? 'increases' : 'decreases'
  const winner = (first, second) =>
    same
      ? 'Both options have the same value.'
      : (a > b ? first : second) + ' wins by ' + gap + ' points.'
  switch (number) {
    case '01':
      return winner('Taking 2 now', 'Waiting for 5')
    case '02':
      return (
        'About ' +
        Math.round(a * 10) +
        ' of 1,000 routes finish without a wrong turn.'
      )
    case '03':
      return (
        'Advantage = ' +
        num(x - y) +
        '. ' +
        (same
          ? 'The policy stays the same.'
          : 'The chance of A ' +
            direction +
            ' by ' +
            gap +
            ' percentage points.')
      )
    case '04':
      return (
        'TD error = ' +
        num(b - a) +
        '. ' +
        (same
          ? 'The prediction matches the target.'
          : b > a
            ? 'The critic underestimated the return.'
            : 'The critic overestimated the return.')
      )
    case '05':
      return (
        'Weight = ' +
        num(y / x) +
        '. ' +
        (y > 3 * x + 1e-9
          ? 'Clipping caps it at 3.'
          : 'The weight stays within the cap of 3.')
      )
    case '06':
      return (
        'Target = ' +
        num(-1 + 7 * y) +
        '. ' +
        (x === 0
          ? 'With α = 0, the estimate cannot change.'
          : same
            ? 'The estimate matches the target.'
            : 'The estimate moves ' +
              num(x * 100) +
              '% of the way to the target.')
      )
    case '07':
      return winner('The familiar route', 'The shortcut')
    case '08':
      return same
        ? 'Equal scores give each clip a 50% chance.'
        : 'The model favors clip ' +
            (a > b ? 'A' : 'B') +
            ' by ' +
            gap +
            ' percentage points.'
    case '09':
      return same
        ? 'The policy matches the reference.'
        : 'A is ' +
            (x > y ? 'more' : 'less') +
            ' likely than in the reference. Loss ' +
            direction +
            ' by ' +
            gap +
            '.'
    case '10':
      return (
        'Chance of no success after ' +
        y +
        (y === 1 ? ' attempt' : ' attempts') +
        ' = ' +
        num(100 - b) +
        '%.'
      )
    case '11':
      return winner('The safe plan', 'The bridge')
    case '12':
      return (
        'You landed ' +
        Math.abs(x - 9) +
        (Math.abs(x - 9) === 1 ? ' tile' : ' tiles') +
        ' from the original target. ' +
        (a
          ? 'Both goals earn a reward.'
          : 'Only the relabeled goal earns a reward.')
      )
    case '13':
      return same
        ? 'The update leaves the loss unchanged.'
        : b > a
          ? 'The update overshoots. Loss rises by ' + gap + '.'
          : 'The update reduces loss by ' + gap + '.'
    case '15':
      return winner('The short option', 'The long option')
    case '16':
      return winner(
        'Training at a fixed load',
        'Training across different loads',
      )
    case '17':
      return same
        ? 'The two cues cancel out. Both directions are equally likely.'
        : 'Combined cue = ' +
            num(x + y) +
            '. The robot favors ' +
            (a > b ? 'left' : 'right') +
            '.'
    case '18':
      return a > 0
        ? 'The entire interval is above zero, supporting a gain.'
        : b < 0
          ? 'The entire interval is below zero, supporting a loss.'
          : 'The interval includes zero. These results are consistent with no change.'
  }
}

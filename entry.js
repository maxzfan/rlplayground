const query = new URLSearchParams(location.search)
const legacy = query.has('community') || /^#(world|daily)/.test(location.hash)
async function openApp() {
  if (legacy || query.has('sandbox')) {
    if (!legacy || query.has('study')) {
      document.querySelector('header nav').hidden = true
      document.querySelector('#signin').hidden = true
      const back = document.createElement('a')
      back.href = '/'
      back.textContent = '← Home'
      back.style.cssText = 'font-weight:700;color:inherit;text-decoration:none'
      document.querySelector('.brand').replaceWith(back)
      const style = document.createElement('style')
      style.textContent = 'header nav,#signin{display:none!important}'
      document.head.append(style)
    }
    document.body.style.visibility = 'visible'
    await import('./app.js')
  } else if (!location.hash && !query.has('course')) {
    await import('./study/home.js')
    document.body.style.visibility = 'visible'
  } else {
    await import('./study/course.js')
    document.body.style.visibility = 'visible'
  }
}
openApp().catch((error) => {
  document.body.style.visibility = 'visible'
  document.body.textContent = 'Could not load RL Playground. Please refresh.'
  console.error(error)
})

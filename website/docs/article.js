const contents = document.querySelector('aside details')
if (contents) {
  const compact = matchMedia('(max-width: 760px)')
  function adaptContents() {
    contents.open = !compact.matches
  }
  adaptContents()
  compact.addEventListener('change', adaptContents)
  contents.addEventListener('click', event => {
    if (compact.matches && event.target.closest('a') && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      // Collapse before the browser scrolls to the fragment in the new layout.
      contents.open = false
    }
  })
}

const localeLink = document.querySelector('.locale')
const headings = [...document.querySelectorAll('article :is(h2,h3,h4,.help-faq)[id]')]
const links = new Map([...document.querySelectorAll('aside a')].map(a => [a.hash.slice(1), a]))
let selected
function updateContents() {
  const top = document.querySelector('header').offsetHeight
  // Short closing sections cannot always scroll to the top of the viewport.
  const target = document.getElementById(location.hash.slice(1))?.closest('h2,h3,h4,.help-faq')
  const rect = target?.getBoundingClientRect()
  const heading = rect && rect.bottom > top && rect.top < innerHeight
    ? target
    : headings.findLast(el => el.getBoundingClientRect().top <= top + 56)
  if (heading === selected) return
  links.get(selected?.id)?.removeAttribute('aria-current')
  selected = heading
  localeLink.hash = heading?.id ?? ''
  const active = links.get(heading?.id)
  if (!active) return
  active.setAttribute('aria-current', 'location')
  const panel = contents.parentElement
  if (contents.open && !contents.matches(':hover, :focus-within')) {
    const offset = active.offsetTop - panel.scrollTop
    if (offset < 0 || offset + active.offsetHeight > panel.clientHeight) {
      panel.scrollTop = active.offsetTop - panel.clientHeight / 2
    }
  }
}
window.addEventListener('scroll', updateContents, { passive: true })
window.addEventListener('resize', updateContents)
window.addEventListener('hashchange', updateContents)
window.addEventListener('load', updateContents)
updateContents()

const viewer = document.querySelector('dialog')
if (viewer) {
  const original = viewer.querySelector('a[target="_blank"]')
  const picture = viewer.querySelector('img')
  for (const link of document.querySelectorAll('.zoom')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return
      event.preventDefault()
      original.href = picture.src = link.href
      picture.alt = link.querySelector('img').alt
      viewer.showModal()
      viewer.querySelector('button').focus()
    })
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close()
  })
}

for (const code of document.querySelectorAll('article pre code')) {
  const { copy, copied, selected, copyLabel } = code.closest('article').dataset
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-live', 'polite')
  function label(text) {
    button.textContent = text
    button.setAttribute('aria-label', text === copy ? copyLabel : text)
  }
  label(copy)
  code.before(button)
  let timer
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      label(copied)
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      label(selected)
    }
    clearTimeout(timer)
    timer = setTimeout(() => label(copy), 2000)
  })
}

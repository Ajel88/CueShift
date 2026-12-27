const el = (id) => document.getElementById(id)
let doc, output, filename
function showError(e) {
  output = null
  el('track').replaceChildren()
  el('caption').replaceChildren()
  el('download').disabled = true
  el('result').replaceChildren()
  el('summary').textContent = e.message
}
function preview() {
  if (!doc) return
  try {
    const a = +el('a').value,
      b = +el('b').value
    el('y').disabled = a === b
    const x = parseTime(el('x').value),
      y = a === b ? x : parseTime(el('y').value)
    output = retime(doc, a, b, x, y)
    el('summary').textContent =
      doc.cues.length + ' cues · ' + (output.scale * 100).toFixed(3) + '% duration'
    el('result').replaceChildren()
    draw()
    el('download').disabled = false
  } catch (e) {
    showError(e)
  }
}
function load(text, name) {
  el('query').value = ''
  el('matches').textContent = ''
  doc = null
  el('name').textContent = name
  el('a').replaceChildren()
  el('b').replaceChildren()
  try {
    doc = readSrt(text)
    filename = name.replace(/\.srt$/i, '') + '-synced.srt'
    for (const id of ['a', 'b']) {
      const select = el(id)
      const frag = document.createDocumentFragment()
      doc.cues.forEach((c, i) =>
        frag.append(new Option(i + 1 + ' · ' + stamp(c.start) + ' ' + c.label.slice(0, 45), i)),
      )
      select.append(frag)
      select.selectedIndex = id === 'a' ? 0 : doc.cues.length - 1
      const input = el(id === 'a' ? 'x' : 'y')
      input.value = stamp(doc.cues[select.selectedIndex].start)
      select.onchange = () => {
        input.value = stamp(doc.cues[select.selectedIndex].start)
        preview()
      }
    }
    preview()
    if (output && !url) jump(output.times[0])
  } catch (e) {
    showError(e)
  }
}
el('x').oninput = el('y').oninput = preview
el('open').onclick = () => el('file').click()
el('file').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  e.target.value = ''
  try {
    if (f.size > 5 * 1024 * 1024) throw Error('Choose a file under 5 MiB.')
    load(new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer()), f.name)
  } catch (e) {
    doc = null
    showError(e)
  }
}
el('sample').onclick = () => {
  resetPlayer()
  load(
    '1\n00:00:05,000 --> 00:00:07,200\nDid you hear that?\n\n2\n00:05:05,000 --> 00:05:08,000\nThe train is late again.\n\n3\n00:10:05,000 --> 00:10:07,000\nThere it is.\n',
    'example.srt',
  )
  el('x').value = '00:00:06,000'
  el('y').value = '00:10:08,000'
  preview()
  jump(6000)
}
el('download').onclick = () => {
  const link = document.createElement('a')
  link.download = filename
  link.href = URL.createObjectURL(new Blob([output.text], { type: 'text/plain;charset=utf-8' }))
  link.click()
  el('download').textContent = '✓ SRT ready'
  setTimeout(() => (el('download').textContent = 'Export SRT ↓'), 1800)
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

const video = el('video'),
  seek = el('seek')
let url = '',
  timer

function stop() {
  clearInterval(timer)
  timer = null
  if (url) video.pause()
  el('play').classList.remove('playing')
  el('playLabel').textContent = 'Play'
}
function resetPlayer() {
  stop()
  if (url) {
    URL.revokeObjectURL(url)
    url = ''
    video.removeAttribute('src')
    video.load()
  }
  video.hidden = true
  el('scene').style.display = ''
  el('badge').textContent = 'DEMO SCENE'
  el('hint').textContent = 'Select a line below to jump to its corrected time.'
  el('videoOpen').textContent = '＋ Add local video'
}
el('query').oninput = () => {
  if (output) draw()
}
function draw() {
  const query = el('query').value.trim().toLowerCase()
  let matches = 0
  const track = el('track')
  track.replaceChildren()
  if (!url) seek.max = output.ends.reduce((a, b) => Math.max(a, b), 0) + 1500
  el('duration').textContent = stamp(+seek.max)
  el('result').replaceChildren()
  const step = Math.max(1, Math.ceil(doc.cues.length / 800))
  doc.cues.forEach((c, i) => {
    if (i % step === 0) {
      const mark = document.createElement('i')
      mark.style.left = (output.times[i] / seek.max) * 100 + '%'
      mark.style.width = ((output.ends[i] - output.times[i]) / seek.max) * 100 + '%'
      track.append(mark)
    }
    if (query) {
      if (!c.label.toLowerCase().includes(query)) return
      if (++matches > 100) return
    } else if (
      i >= 100 &&
      i !== +el('a').value &&
      i !== +el('b').value &&
      i !== doc.cues.length - 1
    )
      return
    const row = document.createElement('button')
    row.dataset.cue = i
    const diff = output.times[i] - c.start
    for (const [tag, value, cls] of [
      ['span', i + 1, 'dim'],
      ['span', c.label, ''],
      ['time', stamp(output.times[i]), ''],
      ['span', (diff >= 0 ? '+' : '') + (diff / 1000).toFixed(2) + ' s', 'delta'],
    ]) {
      const cell = document.createElement(tag)
      cell.textContent = value
      cell.className = cls
      row.append(cell)
    }
    row.onclick = () => jump(output.times[i])
    el('result').append(row)
  })
  el('matches').textContent = query
    ? matches + ' matches' + (matches > 100 ? ' · showing first 100' : '')
    : ''
  if (!query && doc.cues.length > 100)
    el('result').append(
      'First 100 captions plus sync points and final line. Export includes all captions.',
    )
  display()
}
function display() {
  const t = +seek.value
  el('clock').textContent = stamp(t)
  if (!output) return
  const i = output.times.findIndex((start, i) => start <= t && t < output.ends[i])
  el('caption').replaceChildren()
  if (i >= 0) {
    const text = document.createElement('span')
    text.textContent = doc.cues[i].label.replace(/<\/?[ibu]>/gi, '')
    el('caption').append(text)
  }
  for (const row of el('result').querySelectorAll('button'))
    row.classList.toggle('active', +row.dataset.cue === i)
}
let origin = 0
function jump(t, automatic = false) {
  if (timer && !automatic) origin = Date.now() - t
  seek.value = t
  if (url && video.readyState) video.currentTime = +seek.value / 1000
  display()
}
el('track').onclick = (e) => {
  const rect = el('track').getBoundingClientRect()
  jump(Math.round(((e.clientX - rect.left) / rect.width) * seek.max))
}
seek.oninput = () => jump(+seek.value)
el('play').onclick = async () => {
  if (timer || (url && !video.paused)) return stop()
  if (+seek.value >= +seek.max) jump(0)
  if (url) {
    try {
      await video.play()
    } catch {
      el('hint').textContent = 'Cannot play this video. Try an MP4.'
      return
    }
  } else {
    origin = Date.now() - Number(seek.value)
    timer = setInterval(() => {
      jump(Date.now() - origin, true)
      if (+seek.value >= +seek.max) stop()
    }, 80)
  }
  el('play').classList.add('playing')
  el('playLabel').textContent = 'Pause'
}
el('videoOpen').onclick = () => el('movie').click()
el('movie').onchange = (e) => {
  const file = e.target.files[0]
  if (!file) return
  resetPlayer()
  url = URL.createObjectURL(file)
  video.src = url
  e.target.value = ''
  video.hidden = false
  el('scene').style.display = 'none'
  el('badge').textContent = 'LOCAL VIDEO'
  el('videoOpen').textContent = 'Replace video'
}
video.onloadedmetadata = () => {
  if (!url) return
  seek.max = Math.round(video.duration * 1000)
  seek.value = 0
  if (output) draw()
}
video.ontimeupdate = () => {
  if (url) {
    seek.value = Math.round(video.currentTime * 1000)
    display()
  }
}
video.onended = stop
video.onerror = () => {
  if (url) {
    resetPlayer()
    el('hint').textContent = 'Unsupported video. Try another format.'
    if (output) draw()
  }
}
for (const btn of document.querySelectorAll('[data-shift]'))
  btn.onclick = () => {
    const input = el(+btn.dataset.i ? 'y' : 'x')
    if (input.disabled || !doc) return
    try {
      input.value = stamp(
        +btn.dataset.shift ? parseTime(input.value) + Number(btn.dataset.shift) : +seek.value,
      )
      preview()
    } catch (e) {
      el('hint').textContent = e.message
    }
  }
el('reset').onclick = () => {
  if (doc) {
    el('a').onchange()
    el('b').onchange()
  }
}
el('sample').click()

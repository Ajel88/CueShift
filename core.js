function parseTime(value) {
  const match = /^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(value)
  if (!match) throw Error('Use HH:MM:SS,mmm for both video times.')
  const [, h, m, s, ms] = match
  const n = +h * 3600000 + +m * 60000 + +s * 1000 + +ms
  if (!Number.isSafeInteger(n)) throw Error('Timestamp too large.')
  return n
}
function stamp(n) {
  if (!Number.isSafeInteger(n) || n < 0)
    throw Error('A cue would start before zero or exceed the time range. Adjust the anchors.')
  return (
    [Math.floor(n / 3600000), Math.floor(n / 60000) % 60, Math.floor(n / 1000) % 60]
      .map((part) => String(part).padStart(2, '0'))
      .join(':') +
    ',' +
    String(n % 1000).padStart(3, '0')
  )
}
function caption(rows, start) {
  let end = start
  while (end < rows.length && rows[end].trim() && !rows[end].includes('-->')) end++
  return rows.slice(start, end).join('\n')
}
function readSrt(text) {
  const rows = text.split(/\r?\n/),
    cues = []
  rows.forEach((line, i) => {
    if (!line.includes('-->')) return
    const m = /^(\s*)(\d{2,}:\d\d:\d\d[,.]\d{3})(\s+-->\s+)(\d{2,}:\d\d:\d\d[,.]\d{3})(.*)$/.exec(
      line,
    )
    if (!m) {
      if (/^\s*\d/.test(line)) throw Error('Invalid timing at line ' + (i + 1))
      return
    }
    const start = parseTime(m[2]),
      end = parseTime(m[4])
    if (end <= start) throw Error('Check the duration on line ' + (i + 1))
    cues.push({
      i,
      start,
      end,
      label: caption(rows, i + 1),
      prefix: m[1],
      arrow: m[3],
      suffix: m[5],
    })
  })
  if (!cues.length) throw Error('Choose an SRT file with at least one timed caption.')
  return { rows, cues, eol: text.includes('\r\n') ? '\r\n' : '\n' }
}
function retime(doc, a, b, x, y) {
  const origin = doc.cues[a].start
  const scale = a === b ? 1 : (y - x) / (doc.cues[b].start - origin)
  if (!Number.isFinite(scale) || scale <= 0)
    throw Error('The two video times must follow the order of the original cues.')
  const shift = (t) => Math.round(x + (t - origin) * scale)
  const rows = doc.rows.slice()
  const ends = []
  const times = doc.cues.map((c) => {
    const start = shift(c.start),
      end = shift(c.end)
    if (end <= start) throw Error('A caption would be shorter than one millisecond.')
    ends.push(end)
    rows[c.i] = c.prefix + stamp(start) + c.arrow + stamp(end) + c.suffix
    return start
  })
  return { text: rows.join(doc.eol), scale, times, ends }
}
if (typeof module !== 'undefined') module.exports = { readSrt, retime, stamp, parseTime }

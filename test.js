const { readSrt, retime, stamp, parseTime } = require('./core'),
  assert = require('node:assert/strict')
const text =
  '1\r\n00:00:01,000 --> 00:00:02,000\r\n雨\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n<i>Hi</i>'
const doc = readSrt(text)
assert.equal(retime(doc, 0, 1, 1000, 3000).text, text)
assert.deepEqual(retime(doc, 0, 1, 2000, 6000).times, [2000, 6000])
assert.deepEqual(retime(doc, 1, 1, 4000).times, [2000, 4000])
assert.throws(() => retime(doc, 1, 1, 0))
assert.throws(() => retime(doc, 0, 1, 4000, 1000))
assert.throws(() => parseTime('00:64:00,100'))
assert.equal(stamp(parseTime('101:00:59,999')), '101:00:59,999')
assert.throws(() => readSrt('not an SRT'))
assert.deepEqual(retime(doc, 0, 1, 2000, 6000).ends, [4000, 8000])
assert.equal(readSrt(text.replace('雨','Rain\r\nFalls')).cues[0].label, 'Rain\nFalls')

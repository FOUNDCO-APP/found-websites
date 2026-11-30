import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { execFileSync } from 'node:child_process'

// Actual restored helper; deterministic browser boundaries, no device or network.
const sourcePath = 'src/lib/cameraOrientation.ts'
const originalSource = fs.readFileSync(sourcePath, 'utf8')
let now = 0, nextId = 0, privateVideo, created = 0, revoked = 0
const tasks = new Map()
const schedule = (fn, delay) => { const id = ++nextId; tasks.set(id, { at: now + delay, fn }); return id }
const cancel = id => tasks.delete(id)
function load(source) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText, { module, exports: module.exports, performance: { now: () => now },
    setTimeout: schedule, clearTimeout: cancel, AbortController,
    document: { createElement: () => privateVideo },
    URL: { createObjectURL() { created++; return 'blob:fixture' }, revokeObjectURL() { revoked++ } },
  })
  return module.exports
}
const { verifyCameraOrientation, verifyRecordedOrientation } = load(originalSource)
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve() }
async function advance(ms) {
  const end = now + ms
  while (true) {
    const due = [...tasks].filter(([, task]) => task.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
    if (!due) break
    now = due[1].at; tasks.delete(due[0]); due[1].fn(); await flush()
  }
  now = end; await flush()
}
class Video extends EventTarget {
  videoWidth = 1080; videoHeight = 1920; readyState = 2; error = null
  currentTime = 0; callbacks = new Set(); callbackRequests = 0; removed = false; paused = false; playCalls = 0
  constructor(channel = 'silent') { super(); this.channel = channel }
  requestVideoFrameCallback(fn) {
    this.callbackRequests++
    const id = schedule(() => {
      this.callbacks.delete(id)
      if (this.channel === 'constant') fn(now, { mediaTime: 0 })
    }, 33)
    this.callbacks.add(id); return id
  }
  cancelVideoFrameCallback(id) { this.callbacks.delete(id); cancel(id) }
  load() {}
  play() { this.playCalls++; return Promise.reject(Error('play deliberately rejected')) }
  pause() { this.paused = true }
  removeAttribute() {}
  remove() { this.removed = true }
}
const track = () => ({ readyState: 'live', getSettings: () => ({ width: 1920, height: 1080, deviceId: 'PRIVATE' }) })
const opts = { timeoutMs: 800, minWaitMs: 500, settleMs: 250 }
async function run(video, portrait = true, t = track(), options = opts) {
  const pending = verifyCameraOrientation(video, t, portrait, options)
  await advance(850); return pending
}
for (const channel of ['silent', 'constant', 'absent']) {
  for (const [width, height, portrait, status] of [
    [1080,1920,true,'verified'], [1920,1080,false,'verified'],
    [1080,1440,true,'verified'], [1440,1080,false,'verified'],
    [1920,1080,true,'mismatch'], [1080,1920,false,'mismatch'],
    [1000,1000,true,'mismatch'], [1000,1000,false,'mismatch'],
  ]) {
    const video = new Video(channel); video.videoWidth = width; video.videoHeight = height
    if (channel === 'absent') video.requestVideoFrameCallback = undefined
    const result = await run(video, portrait)
    assert.equal(result.status, status)
    assert.equal(result.requested, portrait ? 'portrait' : 'landscape')
    assert.equal(result.uprightContentVerified, false)
    assert.equal(video.callbackRequests, 0, 'Restored dimensions observer must not depend on rVFC')
    assert.ok(!JSON.stringify(result).includes('PRIVATE'))
  }
}
// Acceptance of static dimensions is prior compatibility behavior, NOT evidence
// of moving frames, upright content, exact 9:16, or physical Safari correctness.
for (const scenario of ['no-frames', 'zero-width', 'ended', 'abort', 'pre-abort', 'stale', 'throws', 'error', 'settings-reject', 'changing']) {
  const video = new Video(), t = track(), controller = new AbortController()
  let active = true
  if (scenario === 'no-frames') video.readyState = 0
  if (scenario === 'zero-width') video.videoWidth = 0
  if (scenario === 'pre-abort') controller.abort()
  if (scenario === 'settings-reject') t.getSettings = () => { throw Error('settings unavailable') }
  const pending = verifyCameraOrientation(video, t, true, { ...opts, signal: controller.signal,
    isCurrent: () => { if (scenario === 'throws') throw Error('unsupported'); return active },
  })
  if (scenario === 'changing') for (const at of [100, 300, 500, 700]) schedule(() => { video.videoHeight++ }, at)
  schedule(() => {
    if (scenario === 'ended') t.readyState = 'ended'
    if (scenario === 'abort') controller.abort()
    if (scenario === 'stale') active = false
    if (scenario === 'error') video.dispatchEvent(new Event('error'))
  }, 100)
  await advance(850)
  const result = await pending
  assert.equal(result.reason, { 'no-frames':'timeout', 'zero-width':'timeout', ended:'ended', abort:'cancelled', 'pre-abort':'cancelled', stale:'stale', throws:'unsupported', error:'decode-error', 'settings-reject':'aspect-match', changing:'timeout' }[scenario])
  if (scenario === 'settings-reject') assert.equal(result.track, null)
  assert.equal(tasks.size, 0)
}
const delayed = new Video()
schedule(() => { delayed.videoWidth = 1920; delayed.videoHeight = 1080 }, 450)
const delayedPending = verifyCameraOrientation(delayed, track(), false, opts)
let finished = false; delayedPending.then(() => { finished = true })
await advance(550); assert.equal(finished, false, 'Late geometry restarts settling')
await advance(300); assert.equal((await delayedPending).status, 'verified')
const missing = new Video(); missing.readyState = 0
let defaultFinished = false
const defaultPending = verifyCameraOrientation(missing, track(), true).then(result => { defaultFinished = true; return result })
await advance(2400); assert.equal(defaultFinished, false)
await advance(100); assert.equal((await defaultPending).reason, 'timeout')

const original = new Blob([Uint8Array.from([0, 255, 23, 42, 128, 1])], { type: 'video/mp4' })
const retainedBytes = new Uint8Array(await original.arrayBuffer())
for (const scenario of ['match', 'opposite', 'no-frames', 'abort', 'stale', 'error', 'load-reject']) {
  privateVideo = new Video()
  if (scenario === 'opposite') { privateVideo.videoWidth = 1920; privateVideo.videoHeight = 1080 }
  if (scenario === 'no-frames') privateVideo.readyState = 0
  if (scenario === 'load-reject') privateVideo.load = () => { throw Error('load failed') }
  const controller = new AbortController(); let active = true
  const pending = verifyRecordedOrientation(original, true, { ...opts, signal: controller.signal, isCurrent: () => active })
  schedule(() => {
    if (scenario === 'abort') controller.abort()
    if (scenario === 'stale') active = false
    if (scenario === 'error') privateVideo.dispatchEvent(new Event('error'))
  }, 100)
  await advance(850)
  assert.equal((await pending).reason, { match:'aspect-match', opposite:'aspect-mismatch', 'no-frames':'timeout', abort:'cancelled', stale:'stale', error:'decode-error', 'load-reject':'decode-error' }[scenario])
  assert.equal(privateVideo.playCalls, 0, 'Restored metadata observer never calls play, including a rejecting play implementation')
  assert.equal(privateVideo.paused, true)
  if (scenario !== 'load-reject') assert.equal(privateVideo.removed, true)
  assert.equal(created, revoked)
  assert.deepEqual(new Uint8Array(await original.arrayBuffer()), retainedBytes, 'Diagnostics preserve caller-retained original bytes')
}
const before = created, aborted = new AbortController(); aborted.abort()
assert.equal((await verifyRecordedOrientation(original, true, { signal: aborted.signal })).reason, 'cancelled')
assert.equal((await verifyRecordedOrientation(original, true, { isCurrent: () => false })).reason, 'stale')
assert.equal(created, before)

// Execute the actual historical strict implementation; do not approximate it by
// replacing a predicate. git show is read-only and source stays only in memory.
const historical = execFileSync('git', ['show', '032c77f:src/lib/cameraOrientation.ts'], { encoding: 'utf8' })
const strict = load(historical)
assert.equal(typeof strict.verifyVideoFrame, 'function')
for (const channel of ['silent', 'constant']) {
  const video = new Video(channel)
  const pending = strict.verifyVideoFrame(video, track(), opts)
  await advance(850)
  const result = await pending
  assert.equal(result.status, 'unavailable')
  assert.equal(result.reason, 'frozen', 'Historical strict source rejects the same valid-dimension static-timeline compatibility fixture')
  assert.ok(video.callbackRequests > 0)
  assert.equal(video.callbacks.size, 0)
}
assert.equal(tasks.size, 0)
assert.equal(fs.readFileSync(sourcePath, 'utf8'), originalSource, 'Helper source unchanged during tests')
console.log('PASS restored observer: silent/constant/absent rVFC, both orientations, prior 3:4 acceptance and square/opposite rejection; no moving/upright safety claim')
console.log('PASS bounded lifecycle: missing/invalid dimensions, settle reset, ended, abort/stale/error/unsupported, settings rejection and default deadline')
console.log('PASS playback diagnostics: no play dependency, load rejection, timeout/lifecycle, URL cleanup and caller-retained original bytes')
console.log('PASS historical 032c77f strict-source negative: silent and constant timeline both frozen; current helper source unchanged')

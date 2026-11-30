import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

// Deterministic clock and browser boundaries; actual exported helper code.
let now = 0, nextId = 0, privateVideo, created = 0, revoked = 0
const tasks = new Map()
const schedule = (fn, delay) => { const id = ++nextId; tasks.set(id, { at: now + delay, fn }); return id }
const cancel = id => tasks.delete(id)
const module = { exports: {} }
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraOrientation.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module, exports: module.exports, performance: { now: () => now },
  setTimeout: schedule, clearTimeout: cancel, AbortController,
  document: { createElement: () => privateVideo },
  URL: { createObjectURL() { created++; return 'blob:fixture' }, revokeObjectURL() { revoked++ } },
})
const { verifyVideoFrame, verifyRecordedVideoFrame, verifyCameraOrientation, verifyRecordedOrientation } = module.exports
assert.equal(typeof verifyCameraOrientation, 'function')
assert.equal(typeof verifyRecordedOrientation, 'function')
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
  moving = true; mediaTime = 0; callbacks = new Set(); removed = false; paused = false
  get currentTime() { return this.moving ? now / 1000 : this.mediaTime }
  requestVideoFrameCallback(fn) {
    const id = schedule(() => { this.callbacks.delete(id); if (this.moving) this.mediaTime += .033; fn(now, { mediaTime: this.mediaTime }) }, 33)
    this.callbacks.add(id); return id
  }
  cancelVideoFrameCallback(id) { this.callbacks.delete(id); cancel(id) }
  load() {}
  play() { return Promise.resolve() }
  pause() { this.paused = true }
  removeAttribute() {}
  remove() { this.removed = true }
}
const track = () => ({ readyState: 'live', getSettings: () => ({ width: 1920, height: 1080, deviceId: 'PRIVATE' }) })
const opts = { timeoutMs: 800, minWaitMs: 500, settleMs: 250 }
async function run(video, t = track(), options = opts) {
  const p = verifyVideoFrame(video, t, options); await advance(850); return p
}
for (const [width, height, status, orientation, ratio] of [
  [1080,1920,'verified','portrait','9:16'], [1920,1080,'verified','landscape','16:9'],
  [1081,1920,'verified','portrait','9:16'], [1082,1920,'mismatch','portrait',null],
  [1920,1081,'verified','landscape','16:9'], [1920,1082,'mismatch','landscape',null],
  [3024,4032,'mismatch','portrait',null], [4032,3024,'mismatch','landscape',null],
  [1000,1000,'mismatch',null,null], [1,1,'mismatch',null,null],
]) {
  const video = new Video(); video.videoWidth = width; video.videoHeight = height
  const result = await run(video)
  assert.equal(result.status, status); assert.equal(result.orientation, orientation); assert.equal(result.ratio, ratio)
  assert.equal(result.uprightContentVerified, false)
  assert.ok(!JSON.stringify(result).includes('PRIVATE'))
  assert.equal(video.callbacks.size, 0)
}
for (const fallback of ['time', 'quality']) {
  const video = new Video(); video.requestVideoFrameCallback = undefined
  if (fallback === 'quality') video.getVideoPlaybackQuality = () => ({ totalVideoFrames: Math.floor(now / 33) })
  assert.equal((await run(video)).status, 'verified')
  video.moving = false
  if (fallback === 'quality') video.getVideoPlaybackQuality = () => ({ totalVideoFrames: 5 })
  assert.equal((await run(video)).reason, 'frozen')
}
const frozen = new Video(); frozen.moving = false
assert.equal((await run(frozen)).reason, 'frozen')
const previouslyVerified = new Video()
assert.equal((await run(previouslyVerified)).status, 'verified')
previouslyVerified.moving = false
assert.equal((await run(previouslyVerified)).reason, 'frozen', 'a new explicit-start check cannot reuse prior advancement')
assert.equal((await run(new Video(), track(), { ...opts, isCurrent() { throw Error('unsupported') } })).reason, 'unsupported')
const settingsUnavailable = track(); settingsUnavailable.getSettings = () => { throw Error('unavailable settings') }
const withoutSettings = await run(new Video(), settingsUnavailable)
assert.equal(withoutSettings.status, 'verified'); assert.equal(withoutSettings.track, null)
const defaultVideo = new Video(); defaultVideo.moving = false
let defaultFinished = false
const defaultWait = verifyVideoFrame(defaultVideo, track()).then(result => { defaultFinished = true; return result })
await advance(2400); assert.equal(defaultFinished, false)
await advance(150); assert.equal((await defaultWait).reason, 'frozen', 'default wait is bounded at 2500ms')
const brieflyMoving = new Video()
schedule(() => { brieflyMoving.moving = false }, 120)
assert.equal((await run(brieflyMoving)).reason, 'frozen', 'early advancement cannot authorize later frozen preview')
// Independent delivery timestamps expose slow/irregular movement without a
// continuously advancing synthetic clock masking gaps in actual delivery.
class ScheduledVideo extends Video {
  constructor(deliveries, channel) {
    super()
    const start = now
    const deliveredCount = () => deliveries.filter(at => at <= now - start).length
    Object.defineProperty(this, 'currentTime', { get: () => deliveredCount() / 30 })
    if (channel !== 'rvfc') this.requestVideoFrameCallback = undefined
    if (channel === 'quality') this.getVideoPlaybackQuality = () => ({ totalVideoFrames: deliveredCount() })
    this.nextDelivery = () => deliveries.find(at => at > now - start)
    this.elapsed = () => now - start
  }
  requestVideoFrameCallback(fn) {
    const next = this.nextDelivery()
    const id = schedule(() => {
      this.callbacks.delete(id)
      fn(now, { mediaTime: this.currentTime })
    }, next === undefined ? 10000 : next - this.elapsed())
    this.callbacks.add(id)
    return id
  }
}
for (const channel of ['rvfc', 'quality', 'time']) {
  for (const deliveries of [[200, 400, 600], [300, 600], [40, 180, 370, 690]]) {
    const video = new ScheduledVideo(deliveries, channel)
    const result = await run(video)
    assert.equal(result.status, 'verified', `${channel}: slow/irregular fresh delivery qualifies within the original deadline`)
    assert.equal(video.callbacks.size, 0)
  }
  for (const deliveries of [[], [40, 80], [40, 180, 320]]) {
    const video = new ScheduledVideo(deliveries, channel)
    let finished = false
    const pending = verifyVideoFrame(video, track(), opts).then(result => { finished = true; return result })
    await advance(799)
    assert.equal(finished, false, `${channel}: frozen observation retains its bounded recovery opportunity`)
    await advance(1)
    assert.equal((await pending).reason, 'frozen', `${channel}: stale early movement cannot authorize recording`)
    assert.equal(video.callbacks.size, 0)
  }
}
const empty = new Video(); empty.readyState = 0
assert.equal((await run(empty)).reason, 'no-frames')
const rotating = new Video()
schedule(() => { rotating.videoWidth = 1920; rotating.videoHeight = 1080 }, 450)
const rotatingPromise = verifyVideoFrame(rotating, track(), opts)
await advance(550)
let settled = false; rotatingPromise.then(() => { settled = true }); await flush()
assert.equal(settled, false, 'dimension change restarts settling and advancement')
await advance(300)
assert.equal((await rotatingPromise).orientation, 'landscape')
for (const lifecycle of ['abort', 'stale', 'ended', 'error']) {
  const video = new Video(), t = track(), controller = new AbortController()
  let active = true
  const p = verifyVideoFrame(video, t, { ...opts, signal: controller.signal, isCurrent: () => active })
  schedule(() => {
    if (lifecycle === 'abort') controller.abort()
    if (lifecycle === 'stale') active = false
    if (lifecycle === 'ended') t.readyState = 'ended'
    if (lifecycle === 'error') video.dispatchEvent(new Event('error'))
  }, 100)
  await advance(850)
  assert.equal((await p).reason, { abort:'cancelled', stale:'stale', ended:'ended', error:'decode-error' }[lifecycle])
  assert.equal(video.callbacks.size, 0)
}
const original = new Blob(['original bytes'], { type: 'video/mp4' })
for (const scenario of ['match', 'opposite', 'wrong-ratio', 'frozen', 'play-reject', 'play-hang', 'abort', 'decode-error', 'stale']) {
  privateVideo = new Video()
  if (scenario === 'opposite') { privateVideo.videoWidth = 1920; privateVideo.videoHeight = 1080 }
  if (scenario === 'wrong-ratio') { privateVideo.videoWidth = 3024; privateVideo.videoHeight = 4032 }
  if (scenario === 'frozen' || scenario === 'play-hang') privateVideo.moving = false
  if (scenario === 'play-reject') privateVideo.play = () => Promise.reject(Error('blocked'))
  if (scenario === 'play-hang') privateVideo.play = () => new Promise(() => {})
  const controller = new AbortController()
  let active = true
  const p = verifyRecordedVideoFrame(original, 'portrait', { ...opts, signal: controller.signal, isCurrent: () => active })
  if (scenario === 'abort') schedule(() => controller.abort(), 100)
  if (scenario === 'stale') schedule(() => { active = false }, 100)
  if (scenario === 'decode-error') schedule(() => privateVideo.dispatchEvent(new Event('error')), 100)
  await advance(850)
  const result = await p
  assert.equal(result.reason, { match:'aspect-match', opposite:'orientation-mismatch', 'wrong-ratio':'aspect-mismatch', frozen:'frozen', 'play-reject':'decode-error', 'play-hang':'frozen', abort:'cancelled', 'decode-error':'decode-error', stale:'stale' }[scenario])
  assert.equal(result.status, scenario === 'match' ? 'verified' : ['opposite','wrong-ratio'].includes(scenario) ? 'mismatch' : 'unavailable')
  assert.equal(privateVideo.removed, true); assert.equal(privateVideo.paused, true)
  assert.equal(privateVideo.callbacks.size, 0); assert.equal(created, revoked)
  assert.equal(await original.text(), 'original bytes')
}
const before = created
assert.equal((await verifyRecordedVideoFrame(original, 'portrait', { isCurrent: () => false })).reason, 'stale')
const aborted = new AbortController(); aborted.abort()
assert.equal((await verifyRecordedVideoFrame(original, 'portrait', { signal: aborted.signal })).reason, 'cancelled')
assert.equal(created, before)
assert.equal(tasks.size, 0)
console.log('PASS strict video frames: both exact aspects, one-pixel boundaries, independent sensor/frame dimensions, 3:4/4:3/square negatives')
console.log('PASS fresh advancement: rVFC, quality/time fallback, frozen/early-freeze/no-frame, rotation settling, abort/stale/ended/error cleanup')
console.log('PASS slow/irregular delivery: rVFC, quality/time fallback qualify 200/300ms cadence and irregular gaps; absent/stopped progression remains frozen at deadline')
console.log('PASS recorded frame: expected snapshot orientation, strict aspect mismatch, play rejection/hang deadline, abort/stale, decoder/URL cleanup and original retention')

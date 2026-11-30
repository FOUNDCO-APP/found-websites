import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const module = { exports: {} }
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraRecordingProfile.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module, exports: module.exports, setTimeout, clearTimeout })
const { cameraProfileConstraints: constraints, createProfiledRecorder, recordingMime, recordingMeasurement, createCameraProfileGuard } = module.exports
const plain = value => JSON.parse(JSON.stringify(value))
const zoomModule = { exports: {} }
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraZoom.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { module: zoomModule, exports: zoomModule.exports })
assert.deepEqual(plain(constraints('photo', true)), { width: { ideal: 4096 }, height: { ideal: 3072 } })
const caps = { width: { min: 1, max: 4096 }, height: { min: 1, max: 3072 }, aspectRatio: { min: .5, max: 2 } }
const normalizedVideoProfile = { width: { ideal: 1920 }, height: { ideal: 1080 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } }
const sensorCaps = { width: { min: 640, max: 1920 }, height: { min: 480, max: 1080 }, aspectRatio: { min: 1, max: 2 } }
for (const portrait of [true, false]) {
  for (const metadata of [undefined, {}, caps, sensorCaps]) {
    assert.deepEqual(plain(constraints('video', portrait, metadata)), normalizedVideoProfile,
      'primary-orientation request stays normalized independently of selected output and capability metadata')
  }
}
assert.equal(constraints('video').frameRate.ideal, 30)
assert.ok(!JSON.stringify(constraints('video')).match(/exact|min|max/))

const attempts = []
class Recorder {
  static isTypeSupported(mime) { return mime === 'video/mp4' || mime === 'video/webm' }
  constructor(stream, options) {
    attempts.push(options)
    if (options.videoBitsPerSecond) throw Error('bitrate unsupported')
    if (options.mimeType === 'video/mp4') throw Error('codec unavailable')
    this.mimeType = 'video/webm;codecs=vp8,opus'
    this.videoBitsPerSecond = 4100000
    this.audioBitsPerSecond = 96000
  }
}
const recorder = createProfiledRecorder({}, Recorder)
assert.equal(attempts[0].videoBitsPerSecond, 5000000)
assert.equal(attempts[0].audioBitsPerSecond, 128000)
assert.equal(attempts.length, 4)
assert.equal(recordingMime(recorder, []), 'video/webm;codecs=vp8,opus')
assert.equal(recordingMime({ mimeType: '' }, [new Blob(['abc'], { type: 'video/mp4' })]), 'video/mp4')
assert.equal(recordingMime({ mimeType: 'secret/device' }, []), '')
class DefaultRecorder {
  static isTypeSupported() { throw Error('unsupported API') }
  constructor(stream, options) { assert.equal(options.mimeType, undefined); this.mimeType = 'video/mp4' }
}
assert.equal(createProfiledRecorder({}, DefaultRecorder).mimeType, 'video/mp4')
class BrokenRecorder extends DefaultRecorder { constructor() { super({}, {}); throw Error('unavailable') } }
assert.throws(() => createProfiledRecorder({}, BrokenRecorder), /unavailable/)
const blob = new Blob(['abc'], { type: recordingMime(recorder, []) })
const measured = recordingMeasurement(recorder, { getSettings: () => ({ ...{ width: 1080, height: 1920, frameRate: 29.97, aspectRatio: 9 / 16 }, deviceId: 'PRIVATE', groupId: 'PRIVATE' }) }, blob)
assert.equal(measured.blobBytes, 3)
assert.equal(measured.videoBitsPerSecond, 4100000)
assert.equal(measured.track.frameRate, 29.97)
assert.ok(!JSON.stringify(measured).includes('PRIVATE'))
assert.equal(recordingMeasurement({ mimeType: 'secret', videoBitsPerSecond: NaN }, { getSettings() { throw Error('secret') } }).track.width, null)

const guard = createCameraProfileGuard()
let release
const applied = []
const track = { readyState: 'live', getCapabilities: () => caps, applyConstraints(value) { applied.push(value); return applied.length === 1 ? new Promise(resolve => { release = resolve }) : Promise.resolve() } }
const first = guard.request(track, 'video', true, () => true)
await Promise.resolve()
const latest = guard.request(track, 'photo', false, () => true)
assert.equal(applied.length, 1)
release()
assert.equal((await first).status, 'stale')
assert.equal((await latest).status, 'applied')
assert.equal(applied[1].width.ideal, 4096)
const closed = guard.request(track, 'video', false, () => true)
guard.invalidate()
assert.equal((await closed).status, 'stale')
assert.equal(applied.length, 2)
const accepted = await guard.request(track, 'photo', false, () => true)
guard.invalidate()
assert.equal(accepted.isCurrent(), false)
assert.equal((await guard.request({ ...track, applyConstraints: async () => { throw Error('unsupported') } }, 'video', false, () => true)).status, 'fallback')
assert.equal((await guard.request({ ...track, readyState: 'ended' }, 'video', false, () => true)).status, 'stale')
assert.equal((await guard.request(track, 'video', false, () => false)).status, 'stale')

// Deterministic deadline tests: production policy stays eight seconds; no sleeps.
const deadlineModule = { exports: {} }
let clock = 0, timerId = 0
const deadlines = new Map()
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraRecordingProfile.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: deadlineModule, exports: deadlineModule.exports,
  setTimeout(fn, delay) { const id = ++timerId; deadlines.set(id, { at: clock + delay, fn }); return id },
  clearTimeout(id) { deadlines.delete(id) },
})
assert.equal(deadlineModule.exports.CAMERA_PROFILE_WAIT_MS, 8000)
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve() }
const advance = async ms => {
  clock += ms
  for (const [id, task] of [...deadlines]) if (task.at <= clock) { deadlines.delete(id); task.fn() }
  await flush()
}
for (const settle of ['resolve', 'reject', 'never']) {
  for (const invalidated of [false, true]) {
    const boundedGuard = deadlineModule.exports.createCameraProfileGuard()
    let finish, fail, calls = 0, inFlight = 0, maximum = 0, active = true
    const hungTrack = { readyState: 'live', applyConstraints() {
      calls++; maximum = Math.max(maximum, ++inFlight)
      return new Promise((resolve, reject) => { finish = () => { inFlight--; resolve() }; fail = () => { inFlight--; reject(Error('late failure')) } })
    } }
    const pending = boundedGuard.request(hungTrack, 'photo', true, () => active)
    await flush()
    await advance(1000)
    const queued = boundedGuard.request(hungTrack, 'video', true, () => active)
    if (invalidated) { active = false; boundedGuard.invalidate() } // close/invalidate while pending
    await advance(7000)
    const timedOut = await pending
    assert.equal(timedOut.status, 'timeout')
    assert.equal(timedOut.isCurrent(), false)
    await advance(1000)
    const queuedTimeout = await queued
    assert.equal(queuedTimeout.status, 'timeout', 'queued request has its own enqueue deadline')
    assert.equal(queuedTimeout.isCurrent(), false)
    assert.equal(calls, 1, 'queued work never overlaps hung browser operation')
    assert.equal((await boundedGuard.request(hungTrack, 'photo', true, () => true)).status, 'timeout')
    const freshTrack = { readyState: 'live', applyConstraints: async () => {} }
    const recovered = await boundedGuard.request(freshTrack, 'video', false, () => true)
    assert.equal(recovered.status, 'applied', 'fresh track recovers despite unresolved old lane')
    assert.equal(recovered.isCurrent(), true)
    if (settle === 'resolve') finish()
    if (settle === 'reject') fail()
    await flush()
    assert.equal(timedOut.isCurrent(), false, 'late settlement cannot authorize timed-out capture')
    assert.equal(queuedTimeout.isCurrent(), false)
    assert.equal(recovered.isCurrent(), true, 'late old completion cannot revoke fresh authorization')
    assert.equal((await boundedGuard.request(hungTrack, 'video', false, () => true)).status, 'timeout', 'poisoned track never reused even after settlement')
    assert.equal(calls, 1)
    assert.equal(maximum, 1)
    assert.equal(deadlines.size, 0, 'settled caller deadlines are cleaned up')
  }
}
console.log('PASS bounded profile wait: enqueue deadlines, hung queue, no overlap, permanent track retirement, late resolve/reject/close and fresh-track recovery')

// Execute the current CameraSheet acquisition block, rather than a copy of it.
// This release preserves audio-at-open, including photo mode, with silent fallback.
const cameraSource = fs.readFileSync('src/components/dashboard/CameraSheet.tsx', 'utf8')
const acquisitionStart = cameraSource.indexOf('      const videoConstraints =')
const acquisitionEnd = cameraSource.indexOf('      streamRef.current = stream', acquisitionStart)
assert.ok(acquisitionStart >= 0 && acquisitionEnd > acquisitionStart, 'CameraSheet acquisition block remains inspectable')
const acquisition = cameraSource.slice(acquisitionStart, acquisitionEnd)
async function openCamera({ failAudio = false, failVideo = false, alive = true } = {}) {
  const calls = [], errors = []
  let stops = 0
  const stream = { getTracks: () => [{ stop() { stops++ } }] }
  const scope = { facing: 'environment', alive, DOMException, setError: value => errors.push(value), blockedCameraMessage: () => 'blocked',
    navigator: { mediaDevices: { async getUserMedia(options) {
      calls.push(options)
      if (options.audio ? failAudio : failVideo) throw new DOMException('denied', 'NotAllowedError')
      return stream
    } } } }
  const run = vm.runInNewContext(ts.transpileModule(`(async () => { ${acquisition}\nreturn stream })()`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, scope)
  return { result: await run, stream, calls, errors, stops }
}
const audioOpen = await openCamera()
assert.equal(audioOpen.calls.length, 1)
assert.equal(audioOpen.calls[0].audio, true, 'microphone requested on initial photo open')
assert.equal(audioOpen.result, audioOpen.stream)
const silentOpen = await openCamera({ failAudio: true })
assert.deepEqual(silentOpen.calls.map(call => call.audio), [true, false])
assert.equal(silentOpen.calls[1].video.width.ideal, 4096)
assert.equal(silentOpen.calls[1].video.height.ideal, 3072)
assert.equal(silentOpen.result, silentOpen.stream)
assert.equal(silentOpen.errors.length, 0)
const deniedOpen = await openCamera({ failAudio: true, failVideo: true })
assert.equal(deniedOpen.result, undefined)
assert.deepEqual(deniedOpen.errors, ['blocked'])
const closedOpen = await openCamera({ failAudio: true, alive: false })
assert.equal(closedOpen.result, undefined)
assert.equal(closedOpen.stops, 1, 'late acquisition is stopped after close')

// Recorder gets the already-acquired stream even when it has no audio track.
// It must neither reacquire a microphone nor add/remove/stop stream tracks.
const silentStream = new Proxy({ getAudioTracks: () => [] }, {
  get(target, key) { assert.equal(key, 'getAudioTracks'); return target[key] },
})
class SilentRecorder extends DefaultRecorder {
  constructor(stream, options) { super(stream, options); assert.equal(stream, silentStream); assert.equal(stream.getAudioTracks().length, 0) }
}
createProfiledRecorder(silentStream, SilentRecorder)
const helperSource = fs.readFileSync('src/lib/cameraRecordingProfile.ts', 'utf8')
assert.ok(!/getUserMedia|navigator\.|fetch\(|console\.|localStorage|sessionStorage/.test(helperSource), 'helper performs no acquisition, logging or persistence')

// Advanced controls share the same queue/profile and cannot authorize stale work.
const advancedGuard = createCameraProfileGuard()
const advancedCalls = []
let finishAdvanced
const advancedTrack = { ...track, applyConstraints(value) {
  advancedCalls.push(plain(value))
  return advancedCalls.length === 1 ? new Promise(resolve => { finishAdvanced = resolve }) : Promise.resolve()
} }
const zoomRequest = advancedGuard.request(advancedTrack, 'video', true, () => true, { zoom: 2, torch: false })
await Promise.resolve()
assert.deepEqual(advancedCalls[0].advanced, [{ zoom: 2, torch: false }])
assert.equal(advancedCalls[0].height.ideal, 1080)
const torchRequest = advancedGuard.request(advancedTrack, 'photo', false, () => true, { torch: true })
assert.equal(advancedCalls.length, 1, 'advanced changes are serialized')
finishAdvanced()
assert.equal((await zoomRequest).status, 'stale')
assert.equal((await torchRequest).status, 'applied')
assert.equal(advancedCalls[1].width.ideal, 4096)
assert.deepEqual(advancedCalls[1].advanced, [{ torch: true }])
const cancelledAdvanced = advancedGuard.request(advancedTrack, 'video', false, () => true, { zoom: 3 })
advancedGuard.invalidate()
assert.equal((await cancelledAdvanced).status, 'stale')
assert.equal(advancedCalls.length, 2)
assert.equal((await advancedGuard.request({ ...advancedTrack, applyConstraints: async () => { throw Error('unsupported advanced') } }, 'video', false, () => true, { torch: true })).status, 'fallback')

// Run actual component functions with local browser boundaries. This covers the
// component-to-retainCapture handoff; IndexedDB durability is a separate suite.
const cameraAst = ts.createSourceFile('CameraSheet.tsx', cameraSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
function extractFunction(name) {
  const found = []
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found.push(node.getText(cameraAst))
    ts.forEachChild(node, visit)
  }
  visit(cameraAst)
  assert.equal(found.length, 1, `one actual ${name}`)
  return found[0]
}
function recordingHarness({ mime = 'video/webm', retentionThrows = false, startThrows = false } = {}) {
  const retained = [], notices = []
  const playbackChecks = [], captureRows = []
  let previewChecks = 0
  let running = false, timer = false, settingsReads = 0
  const liveTrack = { getSettings() {
    settingsReads++
    assert.equal(mr.state, 'inactive', 'measurement precedes recorder start')
    return { width: 1080, height: 1920, frameRate: 30, deviceId: 'PRIVATE' }
  } }
  const mr = { mimeType: mime, videoBitsPerSecond: 5000000, audioBitsPerSecond: 128000, state: 'inactive',
    start(timeslice) { assert.equal(timeslice, 250); if (startThrows) throw Error('start failed'); this.state = 'recording' },
    stop() { this.state = 'inactive' },
  }
  const scope = {
    Blob, crypto: { randomUUID: () => 'fixture-uuid' },
    profileAvailable: { current: true }, encoding: { current: 0 }, mounted: { current: true },
    requestedMode: { current: null }, setEncodingBusy() {}, setPendingMode() {},
    portrait: true, orientationRef: { current: { status: 'verified', requested: 'portrait' } },
    videoRef: { current: { readyState: 2, videoWidth: 1080, videoHeight: 1920 } },
    checkPreviewOrientation() { previewChecks++ },
    streamRef: { current: { getVideoTracks: () => [liveTrack] } }, recorderRef: { current: null },
    chunksRef: { current: [] }, timerRef: { current: null }, recordingDetails: { current: null },
    createProfiledRecorder: () => mr, recordingMime, recordingMeasurement,
    retainCapture(blob, fileName) {
      if (retentionThrows) throw Error('retention failed')
      const id = `capture-${retained.length}`
      retained.push({ blob, fileName }); captureRows.push({ id }); return id
    },
    verifyRecordedOrientation(blob, portrait, options) {
      assert.ok(retained.some(c => c.blob.size === blob.size && c.blob.type === blob.type), 'retain original before asynchronous decoder')
      return new Promise(resolve => playbackChecks.push({ blob, portrait, options, resolve }))
    },
    updateCaptures(change) { const next = change(captureRows); captureRows.splice(0, captureRows.length, ...next) },
    setRecording(value) { running = value }, setRecSecs() {},
    setCloseNotice(value) { notices.push(value) },
    setInterval() { timer = true; return 1 }, clearInterval() { timer = false },
  }
  vm.createContext(scope)
  vm.runInContext(ts.transpileModule(['startRecording', 'stopRecording', 'uploadVideo', 'beginEncoding', 'finishEncoding'].map(extractFunction).join('\n'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, scope)
  return { scope, mr, retained, notices, playbackChecks, captureRows, previewChecks: () => previewChecks, start: () => scope.startRecording(), stop: () => scope.stopRecording(),
    snapshot: () => ({ running, timer, settingsReads }),
    chunk: (value, type = mime) => mr.ondataavailable({ data: new Blob([value], { type }) }),
    finalize() { mr.state = 'inactive'; mr.onstop() },
  }
}
for (const mime of ['video/webm;codecs=vp8,opus', 'video/mp4', '']) {
  const h = recordingHarness({ mime })
  h.start()
  assert.equal(h.snapshot().settingsReads, 1)
  assert.equal(h.scope.recordingDetails.current.track.height, 1920)
  h.chunk('first-')
  h.stop()
  assert.equal(h.scope.encoding.current, 1)
  h.start()
  h.chunk('final') // final dataavailable arrives after stop(), before onstop.
  h.finalize()
  assert.equal(h.retained.length, 1)
  assert.equal(await h.retained[0].blob.text(), 'first-final')
  assert.equal(h.retained[0].blob.type, mime)
  assert.equal(h.retained[0].fileName, `video-fixture-uuid.${mime.includes('mp4') ? 'mp4' : mime ? 'webm' : 'bin'}`)
  assert.equal(h.scope.encoding.current, 0)
  assert.deepEqual(h.snapshot(), { running: false, timer: false, settingsReads: 1 })
  assert.equal(h.scope.recordingDetails.current.blobBytes, 11)
  assert.equal(h.scope.recordingDetails.current.blobMime, mime || null)
  assert.ok(!JSON.stringify(h.scope.recordingDetails.current).includes('PRIVATE'))
  assert.equal(h.scope.chunksRef.current.length, 0)
  if (!mime) assert.deepEqual(h.notices, ['Video format needs attention. Keep Found open while saving.'], 'unknown-format notice must not claim verified device storage')
  else assert.deepEqual(h.notices, [])
  assert.equal(h.playbackChecks.length, mime ? 1 : 0)
  if (mime) {
    assert.equal(h.playbackChecks[0].portrait, true)
    h.playbackChecks[0].resolve({ status: 'mismatch' })
    await Promise.resolve()
    assert.equal(h.captureRows[0].playbackOrientation, 'mismatch')
    assert.equal(await h.retained[0].blob.text(), 'first-final', 'decoder mismatch preserves original')
  }
  h.start()
  h.chunk('second')
  h.stop()
  h.finalize()
  assert.equal(await h.retained[1].blob.text(), 'second', 'new recording does not inherit old chunks')
}
const spontaneous = recordingHarness()
spontaneous.start(); spontaneous.chunk('recovered'); spontaneous.finalize()
assert.deepEqual(spontaneous.snapshot(), { running: false, timer: false, settingsReads: 1 })
assert.equal(spontaneous.scope.encoding.current, 0)
assert.equal(spontaneous.retained.length, 1)
const emptyRecording = recordingHarness()
emptyRecording.start(); emptyRecording.stop(); emptyRecording.finalize()
assert.equal(emptyRecording.retained.length, 0)
assert.equal(emptyRecording.scope.encoding.current, 0)
assert.ok(emptyRecording.notices.length)
for (const mime of ['video/webm', '']) {
  const failedRetention = recordingHarness({ mime, retentionThrows: true })
  failedRetention.start(); failedRetention.chunk('preserve'); failedRetention.stop()
  assert.throws(() => failedRetention.finalize(), /retention failed/)
  assert.equal(failedRetention.scope.encoding.current, 0, 'finally releases encoding even if retention throws')
  assert.equal(failedRetention.snapshot().timer, false)
}
const failedStart = recordingHarness({ startThrows: true })
failedStart.start()
assert.equal(failedStart.scope.recorderRef.current, null)
assert.equal(failedStart.scope.encoding.current, 0)
assert.equal(failedStart.snapshot().timer, false)
assert.ok(failedStart.notices.length)
for (const invalid of ['unverified', 'wrong-request', 'landscape-frame', 'not-ready']) {
  const h = recordingHarness()
  if (invalid === 'unverified') h.scope.orientationRef.current = null
  if (invalid === 'wrong-request') h.scope.orientationRef.current.requested = 'landscape'
  if (invalid === 'landscape-frame') { h.scope.videoRef.current.videoWidth = 1920; h.scope.videoRef.current.videoHeight = 1080 }
  if (invalid === 'not-ready') h.scope.videoRef.current.readyState = 1
  h.start()
  assert.equal(h.mr.state, 'inactive', `start blocked: ${invalid}`)
  assert.equal(h.previewChecks(), 1)
}
const closingPlayback = recordingHarness()
closingPlayback.start(); closingPlayback.chunk('original'); closingPlayback.stop(); closingPlayback.finalize()
closingPlayback.scope.mounted.current = false
assert.equal(closingPlayback.playbackChecks[0].options.isCurrent(), false)
closingPlayback.playbackChecks[0].resolve({ status: 'mismatch' })
await Promise.resolve()
assert.equal(closingPlayback.captureRows[0].playbackOrientation, undefined, 'decoder completion after close cannot update UI')
const chunkMimeFallback = recordingHarness({ mime: '' })
chunkMimeFallback.start(); chunkMimeFallback.chunk('mp4 bytes', 'video/mp4'); chunkMimeFallback.stop(); chunkMimeFallback.finalize()
assert.equal(chunkMimeFallback.retained[0].fileName, 'video-fixture-uuid.mp4')
assert.equal(chunkMimeFallback.retained[0].blob.type, 'video/mp4', 'emitted MIME overrides missing recorder MIME')
console.log('PASS camera recording profile: capabilities, aspect, recorder fallback, actual MIME, sanitized measurement, serialized mode/close races')
console.log('PASS microphone timing: actual photo-open acquisition, audio-denial fallback, total denial, late close, existing silent stream')
console.log('PASS advanced constraints: serialized zoom/torch, preserved profile, stale cancellation and rejection fallback')
console.log('PASS actual CameraSheet recording: final chunk, raw unknown MIME, local details, session separation, spontaneous stop and cleanup failures')

// Orientation checks observe settled delivered frames, not sensor capabilities.
const orientationModule = { exports: {} }
let privateVideo, createdUrls = 0, revokedUrls = 0
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraOrientation.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: orientationModule, exports: orientationModule.exports, performance, setTimeout, clearTimeout,
  document: { createElement(name) { assert.equal(name, 'video'); return privateVideo } },
  URL: { createObjectURL() { createdUrls++; return 'blob:local' }, revokeObjectURL(url) { assert.equal(url, 'blob:local'); revokedUrls++ } },
})
const { verifyCameraOrientation, verifyRecordedOrientation } = orientationModule.exports
class OrientationVideo extends EventTarget {
  videoWidth = 1080; videoHeight = 1920; readyState = 2; error = null
  removed = false; paused = false; loads = 0
  load() { this.loads++ }
  pause() { this.paused = true }
  removeAttribute(name) { assert.equal(name, 'src'); this.src = '' }
  remove() { this.removed = true }
}
const shortWait = { timeoutMs: 400, minWaitMs: 100, settleMs: 50 }
// Output dimensions are independent fixture inputs, never copied from ideals.
// W3C primary-orientation constraints do not promise a delivered orientation.
// These are behavioral simulations, not physical iPhone qualification.
for (const metadata of ['missing', 'sensor']) {
  for (const portrait of [true, false]) {
    for (const delivered of ['portrait', 'landscape']) {
      const profileGuard = createCameraProfileGuard()
      const requests = []
      const sensorTrack = {
        readyState: 'live',
        ...(metadata === 'sensor' ? { getCapabilities: () => sensorCaps } : {}),
        getSettings: () => ({ width: 1920, height: 1080 }),
        async applyConstraints(value) { requests.push(plain(value)) },
      }
      const appliedProfile = await profileGuard.request(sensorTrack, 'video', portrait, () => true)
      assert.equal(appliedProfile.status, 'applied')
      assert.equal(appliedProfile.isCurrent(), true)
      assert.deepEqual(requests, [normalizedVideoProfile])
      const deliveredVideo = new OrientationVideo()
      if (delivered === 'landscape') { deliveredVideo.videoWidth = 1920; deliveredVideo.videoHeight = 1080 }
      const observed = await verifyCameraOrientation(deliveredVideo, sensorTrack, portrait,
        { ...shortWait, isCurrent: appliedProfile.isCurrent })
      assert.equal(observed.status, portrait === (delivered === 'portrait') ? 'verified' : 'mismatch',
        `${metadata}/${portrait}/${delivered}: accepted normalized profile cannot certify output shape`)
      assert.equal(observed.track.width, 1920)
      assert.equal(observed.frame.width, delivered === 'portrait' ? 1080 : 1920)
      assert.equal(observed.uprightContentVerified, false)
      profileGuard.invalidate()
      assert.equal(appliedProfile.isCurrent(), false)
      assert.equal((await verifyCameraOrientation(deliveredVideo, sensorTrack, portrait,
        { ...shortWait, isCurrent: appliedProfile.isCurrent })).reason, 'stale')
    }
  }
}
// First-frame settings can change after acquisition (WebKit 323550 comment 6).
const settlingGuard = createCameraProfileGuard()
let deliveredSettings = { width: 1920, height: 1080 }
const settlingTrack = { readyState: 'live', getSettings: () => deliveredSettings,
  async applyConstraints(value) { assert.deepEqual(plain(value), normalizedVideoProfile) } }
const settlingProfile = await settlingGuard.request(settlingTrack, 'video', true, () => true)
const settlingVideo = new OrientationVideo()
settlingVideo.readyState = 0
setTimeout(() => { deliveredSettings = { width: 1080, height: 1920 }; settlingVideo.readyState = 2 }, 70)
const settledDelivery = await verifyCameraOrientation(settlingVideo, settlingTrack, true,
  { ...shortWait, minWaitMs: 180, isCurrent: settlingProfile.isCurrent })
assert.equal(settledDelivery.status, 'verified')
assert.equal(settledDelivery.track.width, 1080)
assert.equal(settledDelivery.uprightContentVerified, false)
console.log('PASS normalized profile: both selections, absent/sensor capabilities, independent delivered matches/mismatches, first-frame settings change and stale suppression; no device-cause claim')
const orientationTrack = { readyState: 'live', getSettings: () => ({ width: 1920, height: 1080, deviceId: 'PRIVATE' }) }
const deliveredPortrait = await verifyCameraOrientation(new OrientationVideo(), orientationTrack, true, shortWait)
assert.equal(deliveredPortrait.status, 'verified', 'delivered frame, not sensor orientation, determines result')
assert.equal(deliveredPortrait.track.width, 1920)
assert.equal(deliveredPortrait.frame.width, 1080)
assert.equal(deliveredPortrait.uprightContentVerified, false)
assert.ok(!JSON.stringify(deliveredPortrait).includes('PRIVATE'))
const lateResize = new OrientationVideo()
lateResize.videoWidth = 1920; lateResize.videoHeight = 1080
setTimeout(() => { lateResize.videoWidth = 1080; lateResize.videoHeight = 1920 }, 70)
assert.equal((await verifyCameraOrientation(lateResize, orientationTrack, true, { ...shortWait, minWaitMs: 180 })).status, 'verified', 'late resize settles before classification')
const ignoredIdeals = new OrientationVideo()
ignoredIdeals.videoWidth = 1920; ignoredIdeals.videoHeight = 1080
assert.equal((await verifyCameraOrientation(ignoredIdeals, orientationTrack, true, shortWait)).status, 'mismatch', 'successful constraints do not certify portrait')
const noFrames = new OrientationVideo(); noFrames.readyState = 0
assert.equal((await verifyCameraOrientation(noFrames, orientationTrack, true, { timeoutMs: 80 })).reason, 'timeout')
let currentOrientation = true
const staleOrientation = verifyCameraOrientation(new OrientationVideo(), orientationTrack, true, { ...shortWait, isCurrent: () => currentOrientation })
currentOrientation = false
assert.equal((await staleOrientation).reason, 'stale')
const abortOrientation = new AbortController()
const pendingOrientation = verifyCameraOrientation(new OrientationVideo(), orientationTrack, true, { ...shortWait, signal: abortOrientation.signal })
abortOrientation.abort()
assert.equal((await pendingOrientation).reason, 'cancelled')
assert.equal((await verifyCameraOrientation(new OrientationVideo(), { ...orientationTrack, readyState: 'ended' }, true)).reason, 'ended')
const brokenVideo = new OrientationVideo(); brokenVideo.error = {}
assert.equal((await verifyCameraOrientation(brokenVideo, orientationTrack, true)).reason, 'decode-error')
const rawOriginal = new Blob(['original bytes'], { type: 'video/webm' })
for (const scenario of ['match', 'mismatch', 'timeout', 'cancel', 'decode-error']) {
  privateVideo = new OrientationVideo()
  if (scenario === 'mismatch') { privateVideo.videoWidth = 1920; privateVideo.videoHeight = 1080 }
  if (scenario === 'timeout') privateVideo.readyState = 0
  const controller = new AbortController()
  const check = verifyRecordedOrientation(rawOriginal, true, { ...shortWait, timeoutMs: scenario === 'timeout' ? 80 : 400, signal: controller.signal })
  if (scenario === 'cancel') controller.abort()
  if (scenario === 'decode-error') privateVideo.dispatchEvent(new Event('error'))
  const observed = await check
  assert.equal(observed.status, scenario === 'match' ? 'verified' : scenario === 'mismatch' ? 'mismatch' : 'unavailable')
  assert.equal(observed.scope, 'decoded-playback-aspect')
  assert.equal(observed.uprightContentVerified, false)
  assert.equal(privateVideo.removed, true)
  assert.equal(privateVideo.paused, true)
  assert.equal(privateVideo.src, '')
  assert.equal(createdUrls, revokedUrls, 'object URLs released on every outcome')
  assert.equal(await rawOriginal.text(), 'original bytes', 'verification never alters or discards the original')
}
const priorUrls = createdUrls
assert.equal((await verifyRecordedOrientation(rawOriginal, true, { isCurrent: () => false })).reason, 'stale')
assert.equal(createdUrls, priorUrls, 'stale work does not allocate decoder resources')
console.log('PASS orientation: missing-capability ideals, delivered vs sensor dimensions, late resize, ignored ideals, stale/abort/timeout and decoder cleanup; no upright-content claim')

// Actual extracted controls must restart verification after constraints, even
// when a resize was skipped while profileAvailable was false.
function controlHarness() {
  const checks = []
  let finishConstraint
  const currentTrack = { readyState: 'live', actualZoom: 1, getCapabilities: () => ({ zoom: {min:.5,max:8,step:.5} }), getSettings() { return {zoom:this.actualZoom} } }
  const scope = { AbortController, videoTarget: { current: true },
    videoRef: { current: { videoWidth: 1080, videoHeight: 1920, readyState: 2 } },
    streamRef: { current: { getVideoTracks: () => [currentTrack] } },
    profileAvailable: { current: true }, orientationGeneration: { current: 0 },
    orientationAbort: { current: null }, orientationRef: { current: null },
    mounted: { current: true }, encoding: { current: 0 }, hwZoomRef: { current: false },
    hardwareZoomLevels:[.5,1,2,4,8], ...zoomModule.exports,
    setHardwareZoomLevels(value) { scope.hardwareZoomLevels = typeof value === 'function' ? value(scope.hardwareZoomLevels) : value },
    zoomUncertain:false, setZoomUncertain(value) { scope.zoomUncertain=value },
    requestedMode: { current: null }, captureError: 'prior error', pendingMode: null,
    encodingBusy: false, profileError: false, invalidations: 0,
    setCaptureError(value) { scope.captureError = value },
    setPendingMode(value) { scope.pendingMode = value },
    setEncodingBusy(value) { scope.encodingBusy = value },
    setProfileError(value) { scope.profileError = value },
    profileBusy: false, recording: false, mode: 'video', portrait: true, zoom: 1, torchOk: true, torchOn: false,
    setProfileBusy(value) { scope.profileBusy = value }, setZoom(value) { scope.zoom = value },
    setTorchOn(value) { scope.torchOn = value }, setOrientation(value) { scope.observed = value },
    setMode(value) { scope.mode = value },
    verifyCameraOrientation(video, track, portrait, options) {
      assert.equal(video, scope.videoRef.current); assert.equal(track, currentTrack)
      return new Promise(resolve => checks.push({ resolve, options }))
    },
    profileGuard: { current: {
      invalidate() { scope.invalidations++ },
      request(_track,_mode,_portrait,_active,advanced) { scope.lastAdvanced=advanced;return new Promise(resolve => { finishConstraint = result => { if(result.status==='applied'&&!scope.ignoreZoom&&typeof advanced?.zoom==='number')currentTrack.actualZoom=advanced.zoom; resolve(result) } }) },
    } },
  }
  vm.createContext(scope)
  vm.runInContext(ts.transpileModule(['checkPreviewOrientation', 'applyZoom', 'toggleTorch', 'changeMode', 'applyMode', 'beginEncoding', 'finishEncoding'].map(extractFunction).join('\n'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, scope)
  return { scope, checks, currentTrack, finishConstraint: (status = 'applied', current = true) => finishConstraint({ status, isCurrent: () => current }) }
}
for (const control of ['applyZoom', 'toggleTorch']) {
  for (const status of ['applied', 'fallback']) {
    const h = controlHarness()
    const earlier = h.scope.checkPreviewOrientation(h.currentTrack)
    const action = h.scope[control](2)
    assert.equal(h.scope.profileAvailable.current, false)
    assert.equal(h.checks[0].options.isCurrent(), false)
    h.checks[0].resolve({ status: 'unavailable', reason: 'stale' })
    await earlier
    h.finishConstraint(status)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(h.checks.length, 2, `${control}/${status} restarts orientation without a resize event`)
    assert.equal(h.checks[0].options.signal.aborted, true)
    h.checks[1].resolve({ status: 'verified', requested: 'portrait' })
    await action
    assert.equal(h.scope.orientationRef.current.status, 'verified')
    assert.equal(h.scope.profileAvailable.current, true)
    assert.equal(h.scope.profileBusy, false)
  }
  const late = controlHarness()
  const oldCheck = late.scope.checkPreviewOrientation(late.currentTrack)
  const action = late.scope[control](2)
  late.finishConstraint()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(late.checks.length, 2)
  late.checks[1].resolve({ status: 'verified', requested: 'portrait' })
  await action
  late.checks[0].resolve({ status: 'mismatch', requested: 'portrait' })
  await oldCheck
  assert.equal(late.scope.orientationRef.current.status, 'verified', 'old result cannot overwrite new check')
  const cancelled = controlHarness()
  const staleAction = cancelled.scope[control](2)
  cancelled.finishConstraint('applied', false)
  await staleAction
  assert.equal(cancelled.checks.length, 0, 'stale control completion cannot start verification')
  for (const lifecycle of ['current', 'closed', 'replaced']) {
    const timed = controlHarness()
    const timeoutAction = timed.scope[control](2)
    if (lifecycle === 'closed') timed.scope.mounted.current = false
    if (lifecycle === 'replaced') timed.scope.streamRef.current = { getVideoTracks: () => [{}] }
    timed.finishConstraint('timeout', false)
    await timeoutAction
    assert.equal(timed.scope.profileError, lifecycle === 'current', `${control}: timeout error only for mounted current track`)
    assert.equal(timed.scope.profileAvailable.current, false)
    assert.equal(timed.checks.length, 0, 'timeout never begins verification')
    if (lifecycle === 'current') assert.equal(timed.scope.profileBusy, false)
  }
}
const modeCancellation = controlHarness()
const beforeMode = modeCancellation.scope.checkPreviewOrientation(modeCancellation.currentTrack)
modeCancellation.scope.changeMode('photo')
assert.equal(modeCancellation.scope.mode, 'photo', 'actual applyMode executes')
assert.equal(modeCancellation.scope.invalidations, 1)
assert.equal(modeCancellation.scope.profileAvailable.current, false)
assert.equal(modeCancellation.scope.profileBusy, true)
assert.equal(modeCancellation.scope.captureError, null)
assert.equal(modeCancellation.scope.requestedMode.current, null)
assert.equal(modeCancellation.scope.pendingMode, null)
assert.equal(modeCancellation.checks[0].options.signal.aborted, true)
modeCancellation.checks[0].resolve({ status: 'verified', requested: 'portrait' })
await beforeMode
assert.equal(modeCancellation.scope.orientationRef.current, null)
assert.equal(modeCancellation.scope.observed, null, 'mode switch prevents obsolete UI result')
for (const outcome of ['switch', 'cancel', 'close']) {
  const deferred = controlHarness()
  const observation = deferred.scope.checkPreviewOrientation(deferred.currentTrack)
  deferred.scope.beginEncoding()
  deferred.scope.changeMode('photo')
  assert.equal(deferred.scope.requestedMode.current, 'photo')
  assert.equal(deferred.scope.pendingMode, 'photo')
  assert.equal(deferred.scope.mode, 'video', 'mode stays unchanged during encoding')
  assert.equal(deferred.scope.encodingBusy, true)
  assert.equal(deferred.scope.invalidations, 0)
  if (outcome === 'cancel') deferred.scope.changeMode('video')
  if (outcome === 'close') deferred.scope.mounted.current = false
  deferred.scope.finishEncoding()
  assert.equal(deferred.scope.encoding.current, 0)
  assert.equal(deferred.scope.mode, outcome === 'switch' ? 'photo' : 'video')
  assert.equal(deferred.scope.invalidations, outcome === 'switch' ? 1 : 0)
  if (outcome !== 'close') {
    assert.equal(deferred.scope.encodingBusy, false)
    assert.equal(deferred.scope.requestedMode.current, null)
    assert.equal(deferred.scope.pendingMode, null)
  }
  assert.equal(deferred.checks[0].options.signal.aborted, outcome === 'switch')
  deferred.checks[0].resolve({ status: 'verified', requested: 'portrait' })
  await observation
  assert.equal(deferred.scope.orientationRef.current?.status, outcome === 'cancel' ? 'verified' : undefined,
    'actual deferred switch/close suppresses old observation; cancelled switch preserves valid observation')
}
console.log('PASS actual zoom/torch race: applied/fallback retry without resize, old-result suppression, stale controls and mode cancellation')
for(const actual of [1.5, undefined]){
 const h=controlHarness();h.scope.mode='photo';h.scope.ignoreZoom=true
 const action=h.scope.applyZoom(2);h.currentTrack.actualZoom=actual;h.finishConstraint()
 await action
 assert.equal(h.scope.hwZoomRef.current,true,'Unexpected hardware state cannot become software baseline')
 assert.equal(h.scope.zoomUncertain,true,'Unexpected readback cannot claim the old selected level')
 h.scope.hardwareZoomLevels=[.5,1,2]
 h.currentTrack.getCapabilities=()=>({zoom:{min:.5,max:2,step:.5}})
 const fallback=h.scope.applyZoom(8)
 assert.equal(h.scope.profileAvailable.current,false,'Digital fallback first resets uncertain hardware')
 h.currentTrack.actualZoom=1;h.finishConstraint();await fallback
 assert.equal(h.scope.zoom,8);assert.equal(h.scope.hwZoomRef.current,false);assert.equal(h.scope.zoomUncertain,false)
}
{
 const h=controlHarness();h.scope.mode='photo';h.scope.hwZoomRef.current=true;h.scope.zoomUncertain=true;h.scope.ignoreZoom=true
 h.scope.hardwareZoomLevels=[1,2];h.currentTrack.getCapabilities=()=>({zoom:{min:1,max:2,step:1}});h.currentTrack.actualZoom=1.5
 const action=h.scope.applyZoom(8);h.finishConstraint();await action
 assert.notEqual(h.scope.zoom,8,'Unverified base reset must withhold digital 8x')
 assert.equal(h.scope.hwZoomRef.current,true);assert.equal(h.scope.zoomUncertain,true)
}
{
 const h=controlHarness();h.scope.hardwareZoomLevels=[];h.currentTrack.getCapabilities=()=>({});h.scope.mode='photo'
 await h.scope.applyZoom(.5);assert.equal(h.scope.zoom,1,'Unsupported zoom-out cannot become out-of-bounds digital crop')
 await h.scope.applyZoom(4);assert.equal(h.scope.zoom,4,'Unmodified baseline supports existing Photo crop')
 h.scope.mode='video';await h.scope.applyZoom(8);assert.equal(h.scope.zoom,4,'Video has no software zoom fallback')
}
console.log('PASS actual zoom handlers: nonpreset/missing readback, verified baseline reset before Photo fallback, withheld unverified reset and unsupported Video/zoom-out')
for(const uncertain of [false,true]){
 const h=controlHarness();h.scope.mode='photo';h.scope.hwZoomRef.current=true;h.scope.zoom=2;h.scope.zoomUncertain=uncertain;h.scope.ignoreZoom=true;h.currentTrack.actualZoom=1.5
 const action=h.scope.toggleTorch()
 assert.equal(Object.hasOwn(h.scope.lastAdvanced,'zoom'),!uncertain,'Torch cannot resend a stale zoom value')
 h.finishConstraint();await action
 assert.equal(h.scope.hwZoomRef.current,true);assert.equal(h.scope.zoomUncertain,true,'Torch reconciles changed hardware readback')
}
{
 const h=controlHarness();h.scope.mode='photo';h.scope.zoom=4
 const action=h.scope.toggleTorch();h.finishConstraint();await action
 assert.equal(h.scope.zoom,4,'Torch preserves software Photo crop when baseline is unchanged')
 assert.equal(h.scope.hwZoomRef.current,false)
}
console.log('PASS torch/zoom interaction: no stale constraint while uncertain, changed readback reconciled, digital Photo crop preserved')
console.log('PASS actual mode helper chain: observable setters, deferred switch, cancel, close, orientation invalidation and zoom/torch timeout lifecycle')

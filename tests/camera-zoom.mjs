import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const module = { exports: {} }
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/cameraZoom.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module, exports: module.exports })
const { CAMERA_ZOOM_LEVELS, readZoomRange, supportsHardwareZoom, appliedZoomMatches, readActualZoom, readZoomState } = module.exports
assert.deepEqual(Array.from(CAMERA_ZOOM_LEVELS), [0.5, 1, 2, 4, 8])
const track = (zoom, actual) => ({ getCapabilities: () => ({ zoom }), getSettings: () => ({ zoom: actual }) })
const range = { min: 0.5, max: 8, step: 0.5 }
assert.deepEqual(JSON.parse(JSON.stringify(readZoomRange(track(range)))), range)
for (const level of CAMERA_ZOOM_LEVELS) {
  assert.equal(supportsHardwareZoom(track(range), level), true)
  assert.equal(appliedZoomMatches(track(range, level), level), true)
}
for (const value of [undefined, null, {}, { getCapabilities() { throw Error('unsupported') } }]) {
  assert.equal(readZoomRange(value), null)
  assert.equal(supportsHardwareZoom(value, 0.5), false)
  assert.equal(appliedZoomMatches(value, 1), false)
}
for (const invalid of [undefined, null, {}, { min: 1, max: 8 },
  ...['min', 'max', 'step'].flatMap(key => [NaN, Infinity, -Infinity, 0, -1, '1'].map(value => ({ ...range, [key]: value }))),
  { min: 8, max: 1, step: 1 },
]) assert.equal(readZoomRange(track(invalid)), null)
assert.equal(supportsHardwareZoom(track({ min: 1, max: 4, step: 1 }), 0.5), false, 'No fabricated ultrawide below hardware minimum')
assert.equal(supportsHardwareZoom(track({ min: 1, max: 4, step: 1 }), 8), false)
assert.equal(supportsHardwareZoom(track({ min: 0.5, max: 8, step: 1 }), 1), false, 'Step grid starts at min')
assert.equal(supportsHardwareZoom(track({ min: 1, max: 8, step: 0.1 }), 4), true, 'Decimal-step rounding is tolerated')
assert.equal(supportsHardwareZoom(track({ min: 1, max: 1, step: 1 }), 1), true)
assert.equal(supportsHardwareZoom(track({ min: 1, max: 1, step: 1 }), 2), false)
for (const actual of [undefined, null, NaN, Infinity, 0, -1, '4', 1, 8, 4.1]) {
  assert.equal(appliedZoomMatches(track(range, actual), 4), false)
}
assert.equal(appliedZoomMatches({ getSettings() { throw Error('unsupported') } }, 4), false)
assert.equal(appliedZoomMatches(track(range, 1), 4), false, 'Advertised support does not mean the browser applied the request')
assert.equal(appliedZoomMatches(track(undefined, 4), 4), true, 'Readback reports actual settings independently of capabilities')
assert.equal(appliedZoomMatches(track(range, 4.02), 4), true)
assert.equal(appliedZoomMatches(track(range, 0.504), 0.5), true)
assert.equal(appliedZoomMatches(track(range, 0.51), 0.5), false)
assert.equal(supportsHardwareZoom(track(range), NaN), false)
assert.equal(appliedZoomMatches(track(range, 4), NaN), false)
const state = (value, previousHardware) => JSON.parse(JSON.stringify(readZoomState(value, previousHardware)))
for (const level of CAMERA_ZOOM_LEVELS) {
  for (const previousHardware of [false, true]) {
    assert.deepEqual(state(track(range, level), previousHardware), { level, hardware: level !== 1, uncertain: false })
  }
}
for (const actual of [1.5, 0.75, 3, 6, 9, 0.1]) {
  assert.equal(readActualZoom(track(range, actual)), actual)
  for (const previousHardware of [false, true]) {
    assert.deepEqual(state(track(range, actual), previousHardware), { level: null, hardware: true, uncertain: true })
  }
}
for (const value of [undefined, null, {}, { getSettings() { throw Error('unavailable') } },
  ...[undefined, null, NaN, Infinity, -Infinity, 0, -1, '2'].map(actual => track(range, actual)),
]) {
  assert.equal(readActualZoom(value), null)
  assert.deepEqual(state(value, false), { level: 1, hardware: false, uncertain: false })
  assert.deepEqual(state(value, true), { level: null, hardware: true, uncertain: true })
  assert.equal(appliedZoomMatches(value, 1), false, 'Default baseline convention is never verified 1x')
}
assert.deepEqual(state(track(range, 4.02), true), { level: 4, hardware: true, uncertain: false })
assert.deepEqual(state(track(range, 1.005), true), { level: 1, hardware: false, uncertain: false })
assert.deepEqual(state(track(range, 0.504), false), { level: 0.5, hardware: true, uncertain: false })
assert.deepEqual(state(track(range, 0.51), false), { level: null, hardware: true, uncertain: true })
const unexpected = state(track(range, 1.5), false)
assert.deepEqual(state(track(range, undefined), unexpected.hardware), { level: null, hardware: true, uncertain: true }, 'Unexpected 1.5x followed by missing readback cannot clear hardware state')
assert.deepEqual(state(track(range, 1), unexpected.hardware), { level: 1, hardware: false, uncertain: false }, 'Only matching baseline readback clears uncertain hardware state')
console.log('PASS camera zoom: validated ranges/step grid, unknown and throwing APIs, truthful 0.5 support, ignored requests and actual readback tolerance')
console.log('PASS zoom state: preset readback, unexpected 1.5x/nonpreset, unknown after intervention, default versus verified baseline and reset readback')

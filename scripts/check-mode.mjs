// Run: npm test
import assert from 'node:assert/strict'
import { pickMode } from '../src/mode.js'

assert.equal(pickMode('', null), '2d')
assert.equal(pickMode('?v=3d', '2d'), '3d')
assert.equal(pickMode('', '3d'), '3d')
assert.equal(pickMode('?v=x', null), '2d')
assert.equal(pickMode('?v=x', '3d'), '3d')
assert.equal(pickMode('?a=1&v=2d', '3d'), '2d')
assert.equal(pickMode('', 'junk'), '2d')
console.log('mode ok')

// Run: npm test
import assert from 'node:assert/strict'
import { pickMode } from '../src/mode.js'

assert.equal(pickMode('', null), 'classic')
assert.equal(pickMode('?v=folder', 'classic'), 'folder')
assert.equal(pickMode('', 'folder'), 'folder')
assert.equal(pickMode('?v=x', null), 'classic')
assert.equal(pickMode('?v=x', 'folder'), 'folder')
assert.equal(pickMode('?a=1&v=classic', 'folder'), 'classic')
assert.equal(pickMode('', 'junk'), 'classic')
// Old links and saved choices from before the rename still work
assert.equal(pickMode('?v=3d', null), 'folder')
assert.equal(pickMode('?v=game', 'classic'), 'folder')
assert.equal(pickMode('', '2d'), 'classic')
console.log('mode ok')

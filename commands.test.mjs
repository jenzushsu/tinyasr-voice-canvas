import test from 'node:test'
import assert from 'node:assert/strict'
import {parse, spoken} from './dist/commands.mjs'

test('canvas examples in the README match the parser', () => {
  const examples = [
    ['Add a blue square','add'], ['Make it bounce','bounce'], ['Spin it','spin'],
    ['Freeze','freeze'], ['Draw a red triangle','add'], ['Move the square left','move'],
    ['Bounce all','bounce'], ['Add text Hello','add'], ['Undo','undo']
  ]
  for(const [phrase,action] of examples) assert.equal(parse(phrase)?.action,action,phrase)
})
test('motion distinguishes the latest object from all objects', () => {
  assert.equal(parse('Bounce all').all,true)
  assert.equal(parse('Make it bounce').all,false)
})
test('unsupported and negated input', () => {
  assert.equal(parse('draw a spaceship'),null)
  assert.deepEqual(spoken('do not delete it'),[])
})

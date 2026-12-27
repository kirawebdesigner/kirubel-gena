import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readLetter} from '../lib/letter.js'

test('demo letter works without any credentials',()=>{
 for(const key of ['en','am']) assert.ok(readLetter()[key].length>=2)
})

test('a configured letter contains only the two language variants',()=>{
 const letter={en:['Hello','Gena'],am:['ሰላም','ገና']}
 assert.deepEqual(readLetter(JSON.stringify({...letter,unused:'extra'})),letter)
 assert.throws(()=>readLetter('{"en":[]}'))
})

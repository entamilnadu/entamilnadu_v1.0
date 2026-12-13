const assert=require('node:assert/strict');
const {normalizePins,togglePin}=require('./build/launcher-preferences.js');
for(const invalid of [null,undefined,{},'chat',42])assert.deepEqual(normalizePins(invalid),[]);
assert.deepEqual(normalizePins(['chat','chat','tool:gst',{},'../bad','<script>']),['chat','tool:gst']);
assert.equal(normalizePins(Array.from({length:100},(_,i)=>'app:'+i)).length,24);
assert.deepEqual(togglePin(['chat'],'chat'),[]);
assert.deepEqual(togglePin(['chat'],'docs'),['chat','docs']);
assert.deepEqual(togglePin(['chat'],'../bad'),['chat']);
console.log('Launcher preference regression checks passed');

const {pinStorageKey}=require('./build/launcher-preferences.js');
assert.notEqual(pinStorageKey(null),pinStorageKey('guest'));
assert.notEqual(pinStorageKey('a'),pinStorageKey('b'));
assert.notEqual(pinStorageKey('a:b'),pinStorageKey('a%3Ab'));

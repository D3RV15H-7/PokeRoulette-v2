import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('card results show printed numbers without changing catalogue identity', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const start = html.indexOf('function getCardDisplayNumber(');
  assert.ok(start >= 0);
  const display = vm.runInNewContext('(' + html.slice(start, html.indexOf('\n}', start) + 2) + ')');
  const spidops = Object.freeze({id:'svp-9', name:'Spidops', number:'9'});
  assert.equal(display(spidops), '009');
  assert.equal(spidops.number, '9');
  assert.equal(display({id:'me05-12', number:'12'}), '012');
  assert.equal(display({number:'9'}, {id:'sv03pt5'}), '009');
  assert.equal(display({id:'base1-4', number:'4'}), '4');
  assert.equal(display({id:'ecard1-55', number:'55', localId:'055'}), '55');
  assert.equal(display({id:'swsh12tg-TG05', number:'TG05'}), 'TG05');
  assert.equal(display({id:'30th-c-02', number:'3'}), '3');
  assert.equal(display({id:'sp-2', number:'2', printedNumber:'002'}), '002');
});

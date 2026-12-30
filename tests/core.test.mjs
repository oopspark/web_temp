import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dimensions, cycle, patternFor, matchesMBTI, filterMembers, birthdayText, validateCatalog } from '../core.js';

const catalog = JSON.parse(await readFile(new URL('../data/cohort.json', import.meta.url), 'utf8'));

test('the published catalog contains exactly the 28 supplied names and 16 five-line profiles', () => {
  assert.equal(validateCatalog(catalog), catalog);
  const expected = '권예나 권하정 김다은 김민현 김수민 김예빈 김예준 김효영 남지현 노건휘 박나희 박세진 박정환 박지민 박현석 변수현 서지우 신재학 엄지이 이요한 이현민 이혜진 임현호 전지윤 정민지1 정민지2 정희우 황현주'.split(' ');
  assert.deepEqual(catalog.members.map((member) => member.name), expected);
  assert.ok(catalog.members.every((member) => member.isMBTIExample && member.birthdayMonth === null && member.birthdayDay === null));
  assert.equal(catalog.capacity, 30);
});

test('all 81 wildcard combinations match the correct subset of 16 types', () => {
  const types = Object.keys(catalog.profiles);
  let count = 0;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) {
    const pattern = patternFor([a, b, c, d]);
    const specified = [...pattern].filter((letter) => letter !== '-').length;
    const expected = types.filter((type) => [...pattern].every((letter, i) => letter === '-' || letter === type[i]));
    assert.deepEqual(types.filter((type) => matchesMBTI(type, pattern)), expected);
    assert.equal(expected.length, 2 ** (4 - specified));
    assert.equal(matchesMBTI(null, pattern), specified === 0);
    assert.equal(Boolean(catalog.profiles[pattern]), specified === 4);
    count++;
  }
  assert.equal(count, 81);
});

test('wheels wrap both directions without an endpoint', () => {
  for (let steps = -10_000; steps <= 10_000; steps++) {
    assert.ok(cycle(steps) >= 0 && cycle(steps) < 3);
    assert.equal(cycle(steps), cycle(steps + 3));
    assert.equal(cycle(steps), cycle(steps - 3));
  }
  assert.equal(patternFor([2, 2, 2, 2]), '----');
  assert.equal(patternFor([3, 3, 3, 3]), 'ISTJ');
  assert.equal(patternFor([-2, -2, -2, -2]), 'ENFP');
  assert.deepEqual(dimensions.map((item) => item.choices.length), [3, 3, 3, 3]);
});

test('name search, case-insensitive type search, wildcard filter and birthday sorting combine correctly', () => {
  assert.deepEqual(filterMembers(catalog.members, { query: '정민지' }).map((member) => member.name), ['정민지1', '정민지2']);
  assert.equal(filterMembers(catalog.members, { query: ' enfp ' }).length, catalog.members.filter((member) => member.mbti === 'ENFP').length);
  assert.ok(filterMembers(catalog.members, { pattern: 'I---' }).every((member) => member.mbti.startsWith('I')));
  assert.equal(filterMembers(catalog.members, { query: '아무도없음' }).length, 0);
  const fixtures = [{ id: 'c', name: '다', birthdayMonth: null, birthdayDay: null }, { id: 'b', name: '나', birthdayMonth: 2, birthdayDay: 29 }, { id: 'a', name: '가', birthdayMonth: 1, birthdayDay: 1 }];
  assert.deepEqual(filterMembers(fixtures, { order: 'birthday' }).map((member) => member.id), ['a', 'b', 'c']);
  assert.equal(birthdayText(fixtures[1]), '2월 29일');
});

test('duplicate names remain separate while malformed catalog data is rejected', () => {
  assert.throws(() => validateCatalog({ ...catalog, members: [catalog.members[0], catalog.members[0]] }));
  assert.throws(() => validateCatalog({ ...catalog, members: [{ ...catalog.members[0], birthdayMonth: 2, birthdayDay: 30 }] }));
  assert.throws(() => validateCatalog({ ...catalog, members: [{ ...catalog.members[0], mbti: 'XXXX' }] }));
  assert.throws(() => validateCatalog({ ...catalog, profiles: {} }));
});

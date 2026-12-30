import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dimensions, cycle, patternFor, matchesMBTI, filterMembers, birthdayMonths, birthdayText, validateCatalog } from '../core.js';

const catalog = JSON.parse(await readFile(new URL('../data/cohort.json', import.meta.url), 'utf8'));

test('the complete 30-member roster includes the confirmed birthdays and MBTI of both new members', () => {
  assert.equal(validateCatalog(catalog), catalog);
  const expected = '장희우 김예빈 박현석 임현호 권예나 엄지이 전지윤 이현민 박정환 박세진 김민현 정민지2 서지우 김예준 노건휘 변수현 김효영 남지현 김수민 김다은 황현주 권하정 정민지1 박나희 이요한 신재학 이혜진 박지민 이지은 이승은'.split(' ');
  assert.deepEqual(catalog.members.map((member) => member.name), expected);
  assert.ok(catalog.members.every((member) => member.isMBTIExample === false && member.birthdayMonth !== null && member.birthdayDay !== null));
  assert.equal(catalog.members.filter((member) => member.mbti).length, 30);
  for (const [name, birthday, mbti] of [['이지은', '12월 6일', 'INTJ'], ['이승은', '12월 12일', 'ESTJ']]) {
    const member = catalog.members.find((item) => item.name === name);
    assert.equal(birthdayText(member), birthday);
    assert.equal(member.mbti, mbti);
    assert.ok(filterMembers(catalog.members, { pattern: mbti }).some((item) => item.id === member.id));
  }
  assert.equal(catalog.capacity - catalog.members.length, 0);
  const jimin = catalog.members.find((member) => member.name === '박지민');
  assert.equal(birthdayText(jimin), '2월 11일');
  assert.equal(jimin.mbti, 'INFP');
  assert.equal(filterMembers(catalog.members, { pattern: 'INFP' }).some((member) => member.id === jimin.id), true);
  assert.equal(catalog.members.find((member) => member.name === '권예나').mbti, 'ENTJ');
  assert.equal(birthdayText(catalog.members.find((member) => member.name === '박나희')), '11월 20일');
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

test('current and next month birthday lists sort by day and roll December into January', () => {
  const groups = birthdayMonths(catalog.members, new Date(2026, 11, 30));
  assert.deepEqual(groups.map(({ year, month }) => [year, month]), [[2026, 12], [2027, 1]]);
  assert.deepEqual(groups[0].members.map((member) => member.name), ['이지은', '김예준', '이승은']);
  assert.deepEqual(groups[1].members.map((member) => member.name), ['장희우']);
  const january = birthdayMonths(catalog.members, new Date(2027, 0, 4));
  assert.deepEqual(january[1].members.map((member) => member.name), ['박지민']);
  assert.ok(birthdayMonths([], new Date(2026, 11, 30)).every((group) => group.members.length === 0));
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

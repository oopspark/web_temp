export const dimensions = [
  { key: 'energy', label: '에너지', choices: ['I', 'E', '-'] },
  { key: 'perception', label: '인식', choices: ['S', 'N', '-'] },
  { key: 'judgment', label: '판단', choices: ['T', 'F', '-'] },
  { key: 'lifestyle', label: '생활', choices: ['J', 'P', '-'] },
];

export const cycle = (index) => ((index % 3) + 3) % 3;
export const patternFor = (indices) => dimensions.map((dimension, i) => dimension.choices[cycle(indices[i])]).join('');

export function matchesMBTI(mbti, pattern) {
  if (pattern === '----') return true;
  if (typeof mbti !== 'string' || mbti.length !== 4 || pattern.length !== 4) return false;
  return dimensions.every((dimension, i) => dimension.choices.slice(0, 2).includes(mbti[i]) && (pattern[i] === '-' || pattern[i] === mbti[i]));
}

export function birthdayKey(member) {
  return member.birthdayMonth && member.birthdayDay ? member.birthdayMonth * 100 + member.birthdayDay : 1300;
}

export function birthdayText(member) {
  return member.birthdayMonth && member.birthdayDay ? `${member.birthdayMonth}월 ${member.birthdayDay}일` : '생일 미등록';
}

export function birthdayMonths(members, today = new Date()) {
  return [0, 1].map((offset) => {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const month = date.getMonth() + 1;
    return {
      key: offset === 0 ? 'current' : 'next',
      label: offset === 0 ? '이번 달' : '다음 달',
      year: date.getFullYear(),
      month,
      members: members.filter((member) => member.birthdayMonth === month)
        .sort((a, b) => a.birthdayDay - b.birthdayDay || a.name.localeCompare(b.name, 'ko')),
    };
  });
}

export function mbtiText(member) {
  return member.mbti ? `${member.mbti}${member.isMBTIExample ? ' · 예시' : ''}` : 'MBTI 미등록';
}

export function filterMembers(members, { query = '', pattern = '----', order = 'name' } = {}) {
  const term = query.trim().toLocaleLowerCase('ko');
  return members.filter((member) => {
    const textMatches = !term || member.name.toLocaleLowerCase('ko').includes(term) || (member.mbti || '').toLowerCase().includes(term);
    return textMatches && matchesMBTI(member.mbti, pattern);
  }).sort((a, b) => {
    if (order === 'birthday' && birthdayKey(a) !== birthdayKey(b)) return birthdayKey(a) - birthdayKey(b);
    return a.name.localeCompare(b.name, 'ko');
  });
}

export function validateCatalog(data) {
  if (!Array.isArray(data.members) || !Number.isInteger(data.capacity) || data.members.length > data.capacity) throw new Error('명단 형식 오류');
  if (new Set(data.members.map((member) => member.id)).size !== data.members.length) throw new Error('중복된 멤버 ID');
  if (Object.keys(data.profiles).length !== 16) throw new Error('유형 설명 누락');
  for (const [type, lines] of Object.entries(data.profiles)) {
    if (!matchesMBTI(type, type) || !Array.isArray(lines) || lines.length !== 5 || lines.some((line) => typeof line !== 'string' || !line.trim())) throw new Error('유형 설명 형식 오류');
  }
  for (const member of data.members) {
    if (typeof member.id !== 'string' || !member.id || typeof member.name !== 'string' || !member.name.trim() || (member.mbti != null && !data.profiles[member.mbti])) throw new Error('멤버 정보 오류');
    if ((member.birthdayMonth == null) !== (member.birthdayDay == null)) throw new Error('생일 정보 오류');
    if (member.birthdayMonth != null) {
      const date = new Date(2000, member.birthdayMonth - 1, member.birthdayDay);
      if (date.getMonth() !== member.birthdayMonth - 1 || date.getDate() !== member.birthdayDay) throw new Error('생일 날짜 오류');
    }
  }
  return data;
}

import { dimensions, cycle, patternFor, filterMembers, birthdayMonths, birthdayText, mbtiText, validateCatalog } from './core.js?v=photo-birthdays-2';

const $ = (selector) => document.querySelector(selector);
const state = { indices: [2, 2, 2, 2], query: '', order: 'name' };
let catalog;
let currentPanel = null;
const scrollPositions = { home: 0, members: 0 };
const wheelViews = [];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function route() {
  const name = location.hash === '#members' ? 'members' : 'home';
  if (currentPanel === name) return;
  if (currentPanel) scrollPositions[currentPanel] = window.scrollY;
  for (const panel of ['home', 'members']) {
    $(`#${panel}-panel`).hidden = panel !== name;
    $(`#${panel}-tab`).setAttribute('aria-selected', String(panel === name));
    $(`#${panel}-tab`).tabIndex = panel === name ? 0 : -1;
  }
  currentPanel = name;
  document.title = `${name === 'members' ? '동기들' : '우리 48기'} · 무역보험공사 48기`;
  window.scrollTo({ top: scrollPositions[name], behavior: 'instant' });
}

function resetFilters() {
  state.indices = [2, 2, 2, 2];
  for (const wheel of wheelViews) wheel.render();
  updateResults();
}

function makeWheel(dimension, dimensionIndex) {
  const wrapper = element('div', 'wheel-column');
  const label = element('span', 'wheel-label', dimension.label);
  label.id = `wheel-label-${dimensionIndex}`;
  const wheel = element('div', 'wheel');
  wheel.tabIndex = 0;
  wheel.setAttribute('role', 'spinbutton');
  wheel.setAttribute('aria-labelledby', label.id);
  wheel.setAttribute('aria-describedby', 'wheel-help');
  wheel.setAttribute('aria-valuemin', '0');
  wheel.setAttribute('aria-valuemax', '2');
  wheel.dataset.dimension = dimension.key;
  const track = element('div', 'wheel-track');
  track.setAttribute('aria-hidden', 'true');
  const selection = element('div', 'wheel-selection');
  selection.setAttribute('aria-hidden', 'true');
  wheel.append(selection, track);
  wrapper.append(label, wheel);

  let pointer = null;
  let wheelDelta = 0;
  let wheelTimer;
  const rowHeight = 36;

  function render(offset = 0) {
    const index = state.indices[dimensionIndex];
    const choice = dimension.choices[index];
    wheel.setAttribute('aria-valuenow', String(index));
    wheel.setAttribute('aria-valuetext', choice === '-' ? '상관없음' : choice);
    const rows = [];
    for (let i = -3; i <= 3; i++) {
      const row = element('div', `wheel-row${i === 0 ? ' is-selected' : ''}`, dimension.choices[cycle(index + i)]);
      rows.push(row);
    }
    track.replaceChildren(...rows);
    track.style.setProperty('--offset', `${offset}px`);
  }

  function choose(index) {
    const next = cycle(index);
    if (state.indices[dimensionIndex] === next) return;
    state.indices[dimensionIndex] = next;
    updateResults();
  }

  wheel.addEventListener('keydown', (event) => {
    const shifts = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
    if (event.key in shifts) {
      event.preventDefault();
      choose(state.indices[dimensionIndex] + shifts[event.key]);
      render();
    } else if (event.key === 'Home') {
      event.preventDefault();
      choose(2);
      render();
    }
  });

  wheel.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (pointer) return;
    clearTimeout(wheelTimer);
    wheelDelta += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    const steps = Math.trunc(wheelDelta / 30);
    if (steps) {
      wheelDelta -= steps * 30;
      choose(state.indices[dimensionIndex] + steps);
      render();
    }
    wheelTimer = setTimeout(() => { wheelDelta = 0; }, 150);
  }, { passive: false });

  wheel.addEventListener('pointerdown', (event) => {
    if (pointer || (event.pointerType === 'mouse' && event.button !== 0)) return;
    wheel.focus({ preventScroll: true });
    wheel.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, startY: event.clientY, startIndex: state.indices[dimensionIndex], moved: 0 };
    wheel.classList.add('is-dragging');
  });
  wheel.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const distance = event.clientY - pointer.startY;
    pointer.moved = Math.max(pointer.moved, Math.abs(distance));
    const steps = Math.round(-distance / rowHeight);
    choose(pointer.startIndex + steps);
    render(distance + steps * rowHeight);
  });
  function finishPointer(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (pointer.moved < 5 && event.type === 'pointerup') {
      const rect = wheel.getBoundingClientRect();
      const delta = event.clientY - rect.top - rect.height / 2;
      if (Math.abs(delta) > rowHeight / 2) choose(state.indices[dimensionIndex] + Math.sign(delta));
    }
    pointer = null;
    wheel.classList.remove('is-dragging');
    if (wheel.hasPointerCapture(event.pointerId)) wheel.releasePointerCapture(event.pointerId);
    render();
  }
  wheel.addEventListener('pointerup', finishPointer);
  wheel.addEventListener('pointercancel', finishPointer);
  wheel.addEventListener('lostpointercapture', finishPointer);
  render();
  return { wrapper, render };
}

function openMember(member) {
  $('#dialog-avatar').textContent = member.name[0];
  $('#dialog-name').textContent = member.name;
  $('#dialog-birthday').textContent = birthdayText(member);
  $('#dialog-mbti').textContent = mbtiText(member);
  if (!$('#member-dialog').open) $('#member-dialog').showModal();
}

function memberCard(member) {
  const button = element('button', 'member-card');
  button.type = 'button';
  button.dataset.memberId = member.id;
  button.setAttribute('aria-label', `${member.name}, ${birthdayText(member)}, ${mbtiText(member)}. 개인 정보 보기`);
  const top = element('div', 'member-card-top');
  const avatar = element('span', 'member-avatar', member.name[0]);
  avatar.setAttribute('aria-hidden', 'true');
  const arrow = element('span', 'member-arrow', '↗');
  arrow.setAttribute('aria-hidden', 'true');
  top.append(avatar, arrow);
  button.append(top, element('h2', 'member-name', member.name), element('p', 'member-birthday', birthdayText(member)), element('span', `mbti-badge${member.mbti ? '' : ' is-unknown'}`, mbtiText(member)));
  button.addEventListener('click', () => openMember(member));
  return button;
}

function updateProfile(pattern) {
  $('#filter-pattern').textContent = pattern;
  $('#profile-type').textContent = pattern;
  const lines = catalog?.profiles[pattern];
  const container = $('#profile-lines');
  const source = $('#profile-source');
  if (lines) {
    container.replaceChildren(...lines.map((line) => element('p', '', line)));
    source.href = `https://www.mbtionline.com/mbti-types/${pattern.toLowerCase()}`;
    source.hidden = false;
  } else {
    container.replaceChildren(element('p', 'muted', '네 글자를 모두 선택하면 해당 유형의 특징이 보여요.'));
    source.hidden = true;
    source.removeAttribute('href');
  }
}

function updateResults() {
  const pattern = patternFor(state.indices);
  updateProfile(pattern);
  if (!catalog) return;
  const filtered = filterMembers(catalog.members, { query: state.query, order: state.order, pattern });
  $('#results-count').textContent = `동기 ${filtered.length}명`;
  $('#empty-state').hidden = filtered.length !== 0;
  const cards = filtered.map(memberCard);
  if (!state.query.trim() && pattern === '----') {
    for (let i = 0; i < catalog.capacity - catalog.members.length; i++) {
      const pending = element('div', 'pending-card');
      pending.append(element('span', 'pending-symbol', '+'), element('strong', '', '합류 예정'), element('span', '', '곧 만나요'));
      cards.push(pending);
    }
  }
  $('#member-grid').replaceChildren(...cards);
}

function updateCatalog() {
  $('#member-count').textContent = `${catalog.members.length} / ${catalog.capacity}`;
  $('#member-count').setAttribute('aria-label', `정원 ${catalog.capacity}명 중 ${catalog.members.length}명`);
  const remaining = catalog.capacity - catalog.members.length;
  $('#welcome-copy').replaceChildren(
    document.createTextNode(remaining > 0 ? `지금은 ${catalog.members.length}명이 함께하고 있어요.` : '서른 명의 동기가 모두 함께하고 있어요.'),
    document.createElement('br'),
    document.createTextNode(remaining > 0 ? `나머지 ${remaining}명의 만남도 기다리고 있어요.` : '우리 48기의 이야기를 함께 만들어가요.')
  );
  $('#example-note').hidden = !catalog.members.some((member) => member.isMBTIExample);
  const missingBirthdays = catalog.members.filter((member) => !member.birthdayMonth).length;
  const missingMBTIs = catalog.members.filter((member) => !member.mbti).length;
  const missing = [];
  if (missingBirthdays) missing.push(`생일 미등록 ${missingBirthdays}명`);
  if (missingMBTIs) missing.push(`MBTI 미등록 ${missingMBTIs}명`);
  $('.data-note').textContent = missing.length ? `${missing.join(' · ')} · 추가 정보를 기다리고 있어요.` : '전달받은 생일과 MBTI를 표시하고 있어요.';
  for (const group of birthdayMonths(catalog.members)) {
    $(`#birthday-title-${group.key}`).textContent = `${group.label} · ${group.month}월`;
    const list = $(`#birthdays-${group.key}`);
    if (group.members.length) {
      list.replaceChildren(...group.members.map((member) => {
        const button = element('button', 'birthday-person');
        button.type = 'button';
        button.append(element('span', 'birthday-name', member.name), element('span', 'birthday-date', birthdayText(member)));
        button.addEventListener('click', () => openMember(member));
        return button;
      }));
    } else {
      list.replaceChildren(element('p', 'birthday-empty', '등록된 생일이 없어요.'));
    }
  }
  if (catalog.groupPhoto && !$('#group-photo-area img')) {
    const image = element('img', 'group-photo');
    image.alt = '무역보험공사 48기 단체사진';
    image.addEventListener('load', () => {
      $('#group-photo-area').replaceChildren(image);
      $('#group-photo-area').classList.add('has-photo');
    });
    image.src = catalog.groupPhoto;
  }
  updateResults();
}

async function loadCatalog() {
  $('#members-panel').setAttribute('aria-busy', 'true');
  $('#load-error').hidden = true;
  try {
    const response = await fetch(new URL('./data/cohort.json', import.meta.url), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    catalog = validateCatalog(await response.json());
    updateCatalog();
  } catch (error) {
    $('#load-error').hidden = false;
    console.error('Cohort loading failed:', error);
  } finally {
    $('#members-panel').setAttribute('aria-busy', 'false');
  }
}

for (const [index, dimension] of dimensions.entries()) {
  const wheel = makeWheel(dimension, index);
  wheelViews.push(wheel);
  $('#wheels').append(wheel.wrapper);
}

$('#search').addEventListener('input', (event) => { state.query = event.target.value; updateResults(); });
$('#sort').addEventListener('change', (event) => { state.order = event.target.value; updateResults(); });
$('#reset-filter').addEventListener('click', resetFilters);
$('#show-all').addEventListener('click', () => { state.query = ''; $('#search').value = ''; resetFilters(); });
$('#retry').addEventListener('click', loadCatalog);
$('#member-dialog').addEventListener('click', (event) => {
  if (event.target !== $('#member-dialog')) return;
  const rect = event.target.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close();
});
$('.bottom-nav [role="tablist"]').addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 'home' : event.key === 'End' ? 'members' : currentPanel === 'home' ? 'members' : 'home';
  location.hash = next;
  $(`#${next}-tab`).focus();
});
window.addEventListener('hashchange', route);
route();
loadCatalog();

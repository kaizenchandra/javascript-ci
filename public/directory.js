/* global campuses, filterSchools */
const $ = (selector) => document.querySelector(selector);
const results = $('#results');
const empty = $('#empty');
const dialog = $('dialog');
const form = $('form[role=search]');
const storageKey = 'varsity.saved';
const saved = new Set();
let schools = [];
let savedOnly = false;
let ready = false;

const storageWarning = () => {
  $('#notice').textContent = 'Saved schools are available only in this tab.';
};

const showDetails = (row) => {
  $('#title').textContent = row.school;
  $('dialog p').textContent = row.location;
  const list = $('dl');
  list.replaceChildren();
  for (const [label, value] of [
    ['Team', row.nickname], ['Mascot', row.mascot],
    ['NCAA', row.ncaa], ['Conference', row.conference],
    ['Coordinates', row.latlong],
  ]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = value;
    list.append(term, detail);
  }
  $('dialog a').href = '/' + encodeURIComponent(row.guid);
  dialog.showModal();
};

const countSaved = () => {
  $('#count').textContent = saved.size;
};

const setSaveState = (button, row) => {
  const active = saved.has(row.guid);
  button.setAttribute('aria-pressed', active);
  button.setAttribute('aria-label', 'Save ' + row.school);
  button.title = active ? 'Remove from saved' : 'Save school';
};

const toggleSave = (button, row, index) => {
  if (saved.has(row.guid)) saved.delete(row.guid);
  else saved.add(row.guid);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]));
  } catch {
    storageWarning();
  }
  countSaved();
  if (savedOnly) {
    render();
    const buttons = results.querySelectorAll('.save');
    (buttons[index] || buttons[index - 1] || $('#empty button')).focus();
  } else {
    setSaveState(button, row);
  }
};

const buildRow = (row, index) => {
  const item = $('#row').content.firstElementChild.cloneNode(true);
  const shield = item.querySelector('.shield');
  const words = row.school.split(/[ ,.-]+/).filter((word) =>
    /^[A-Z]/.test(word));
  shield.textContent = words.slice(0, 2).map((word) => word[0]).join('');
  shield.classList.add('color-' + (row.guid.charCodeAt(0) % 7));
  item.querySelector('b').textContent = row.school;
  item.querySelector('small').textContent = row.location.replace(/, USA$/, '');
  item.querySelector('.team').textContent = row.nickname;
  const league = item.querySelector('.league');
  league.textContent = row.conference === 'Southwestern Athletic Conference' ?
    'SWAC' : row.conference.replace(/ Conference$/, '');
  league.dataset.name = league.textContent;
  item.querySelector('.profile').onclick = () => showDetails(row);
  const button = item.querySelector('.save');
  setSaveState(button, row);
  button.onclick = () => toggleSave(button, row, index);
  return item;
};

const showMessage = (message, label, action) => {
  $('#empty p').textContent = message;
  $('#empty button').textContent = label;
  $('#empty button').onclick = action;
  empty.hidden = false;
};

const switchView = (onlySaved) => {
  savedOnly = onlySaved;
  $('#all').setAttribute('aria-pressed', !savedOnly);
  $('#saved').setAttribute('aria-pressed', savedOnly);
  $('h1').textContent = savedOnly ? 'Saved schools' : 'School directory';
  form.reset();
  render();
};

const render = () => {
  if (!ready) return;
  const matches = filterSchools(schools, {
    query: $('#query').value,
    conference: $('#conference').value,
    state: $('#state').value,
    sort: $('#sort').value,
    saved: savedOnly ? saved : null,
  });
  const n = matches.length;
  $('#total').textContent = n + (n === 1 ? ' school' : ' schools');
  results.replaceChildren(...matches.map(buildRow));
  results.hidden = !n;
  $('#columns').hidden = !n;
  empty.hidden = true;
  if (!n) {
    const noSaved = savedOnly && !saved.size;
    showMessage(noSaved ? 'Bookmark a school to find it here.' :
      'No schools match your filters.', noSaved ? 'Browse schools' :
      'Clear filters', () => {
        switchView(noSaved ? false : savedOnly);
        $('#query').focus();
      });
  }
};

const load = async () => {
  empty.hidden = true;
  $('#total').textContent = 'Loading schools…';
  const controls = document.querySelectorAll('nav button, input, select');
  controls.forEach((control) => control.disabled = true);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('/', {signal: controller.signal});
    if (!response.ok) throw new Error('Schools unavailable');
    schools = campuses(await response.json());
  } catch {
    $('#total').textContent = 'Schools unavailable';
    showMessage('Could not load the directory.', 'Try again', load);
    return;
  } finally {
    clearTimeout(timeout);
  }
  for (const field of ['conference', 'state']) {
    const choices = new Set(schools.map((row) => row[field]).filter(Boolean));
    for (const value of [...choices].sort()) {
      $('#' + field).add(new Option(value, value));
    }
  }
  try {
    const ids = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'));
    schools.filter((row) => ids.has(row.guid))
        .forEach((row) => saved.add(row.guid));
  } catch {
    storageWarning();
  }
  countSaved();
  ready = true;
  controls.forEach((control) => control.disabled = false);
  render();
  if (!schools.length) {
    controls.forEach((control) => control.disabled = true);
    showMessage('The directory has no schools yet.', 'Refresh',
        () => location.reload());
  }
};

form.onsubmit = (event) => event.preventDefault();
form.oninput = render;
$('#sort').onchange = render;
$('#saved').onclick = () => switchView(true);
$('#all').onclick = () => switchView(false);
load();

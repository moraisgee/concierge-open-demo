import { answer, categories, changeItinerary, days, extras, filterVenues, initial, money, prompts, sanitize, tasks, toggle, totals, venues } from './model.mjs';

const key = 'concierge-open-demo:v1';
const byId = id => document.getElementById(id);
const lookup = new Map(venues.map(item => [item.id, item]));
let kind = 'todos';
let state = load();

function load() {
  try {
    const value = localStorage.getItem(key);
    return value ? sanitize(JSON.parse(value)) : initial();
  } catch {
    return initial();
  }
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Continues in memory. */ }
}
function announce(text) { byId('feedback').textContent = text; }
function node(tag, text, cls) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function btn(text, fn, cls) {
  const element = node('button', text, cls);
  element.type = 'button';
  element.addEventListener('click', fn);
  return element;
}
function commit(next, message) {
  state = next;
  save();
  renderCards();
  renderItinerary();
  renderCosts();
  renderChecklist();
  if (message) announce(message);
}
function renderFilter() {
  byId('filters').replaceChildren(...categories.map(category => {
    const element = btn(category.label, () => {
      kind = category.id;
      renderFilter();
      byId('filters').querySelector('[aria-pressed=true]')?.focus();
      renderCards();
    });
    element.setAttribute('aria-pressed', String(kind === category.id));
    return element;
  }));
}
function renderCards() {
  const day = Number(byId('add-day').value);
  byId('cards').replaceChildren(...filterVenues(kind).map(venue => {
    const card = node('article', undefined, 'card');
    const head = node('div', undefined, 'card-head ' + venue.kind);
    const icon = node('span', venue.icon, 'icon');
    icon.setAttribute('aria-hidden', 'true');
    head.append(icon, node('span', categories.find(category => category.id === venue.kind).label));
    const body = node('div', undefined, 'card-body');
    const button = btn('Adicionar', () => {
      commit(changeItinerary(state, day, venue.id, true), venue.name + ' adicionada ao dia ' + day + '.');
      byId('add-day').focus();
    });
    const selected = state.itinerary[day].includes(venue.id);
    button.disabled = selected;
    button.textContent = selected ? 'No roteiro' : 'Adicionar';
    button.setAttribute('aria-label', button.textContent + ': ' + venue.name);
    body.append(node('h3', venue.name), node('p', venue.description), node('div', venue.minutes + ' min · ' + (venue.cents ? money(venue.cents) : 'Grátis'), 'card-meta'), button);
    card.append(head, body);
    return card;
  }));
}
function row(label, detail, controls) {
  const wrapper = node('li', undefined, 'row');
  const left = node('div');
  left.append(node('strong', label), node('br'), node('small', detail));
  wrapper.append(left, controls);
  return wrapper;
}
function renderItinerary() {
  byId('itinerary').replaceChildren(...days.map(day => {
    const card = node('article', undefined, 'day');
    card.id = 'dia-' + day;
    card.tabIndex = -1;
    card.append(node('h3', 'Dia ' + day));
    if (!state.itinerary[day].length) {
      card.append(node('p', 'Nenhuma experiência neste dia.', 'empty'));
      return card;
    }
    const list = node('ul', undefined, 'list');
    state.itinerary[day].forEach((id, index) => {
      const venue = lookup.get(id);
      const remove = btn('Remover', () => {
        commit(changeItinerary(state, day, id, false), venue.name + ' removida do dia ' + day + '.');
        byId('dia-' + day).focus();
      }, 'ghost');
      remove.setAttribute('aria-label', 'Remover: ' + venue.name + ' do dia ' + day);
      list.append(row((index + 1) + '. ' + venue.name, venue.minutes + ' min · ' + money(venue.cents), remove));
    });
    card.append(list);
    return card;
  }));
}
function renderCosts() {
  byId('budget').value = state.budget;
  const { itinerary, expenses, total, balance } = totals(state);
  const metrics = [['Experiências', itinerary], ['Despesas extras', expenses], ['Total planejado', total], [balance < 0 ? 'Acima do limite' : 'Saldo planejado', Math.abs(balance)]];
  byId('costs').replaceChildren(...metrics.map(([label, cents], ix) => {
    const tile = node('div', undefined, 'metric' + (ix === 3 && balance < 0 ? ' over' : ''));
    tile.append(node('dt', label), node('dd', money(cents)));
    return tile;
  }));
  byId('expense-opts').replaceChildren(...extras.map(extra => {
    const button = btn('+ ' + extra.name, () => {
      commit(toggle(state, 'expenses', extra.id, true), 'Despesa simulada adicionada.');
      byId('budget').focus();
    });
    button.disabled = state.expenses.includes(extra.id);
    return button;
  }));
  byId('expense-list').replaceChildren(...extras.filter(extra => state.expenses.includes(extra.id)).map(extra => {
    const remove = btn('Remover', () => {
      commit(toggle(state, 'expenses', extra.id, false), 'Despesa simulada removida.');
      byId('budget').focus();
    }, 'ghost');
    remove.setAttribute('aria-label', 'Remover: ' + extra.name);
    return row(extra.name, money(extra.cents), remove);
  }));
}
function renderChecklist() {
  byId('check-progress').textContent = state.tasks.length + ' de ' + tasks.length + ' concluídos';
  byId('check-meter').value = state.tasks.length;
  byId('check-meter').max = tasks.length;
  byId('checklist').replaceChildren(...tasks.map(task => {
    const item = node('li');
    const label = node('label');
    const check = node('input');
    check.type = 'checkbox';
    check.id = 'check-' + task.id;
    check.checked = state.tasks.includes(task.id);
    check.addEventListener('change', () => {
      state = toggle(state, 'tasks', task.id, check.checked);
      save();
      byId('check-progress').textContent = state.tasks.length + ' de ' + tasks.length + ' concluídos';
      byId('check-meter').value = state.tasks.length;
    });
    label.append(check, node('span', task.label));
    item.append(label);
    return item;
  }));
}
byId('prompts').replaceChildren(...prompts.map(prompt => btn(prompt.label, () => {
  const dialogue = byId('dialogue');
  dialogue.append(node('p', prompt.label, 'bubble question'), node('p', answer(prompt.id, state), 'bubble'));
  while (dialogue.children.length > 11) {
    dialogue.children[1]?.remove();
    dialogue.children[1]?.remove();
  }
  dialogue.scrollTop = dialogue.scrollHeight;
})));
byId('add-day').addEventListener('change', renderCards);
byId('budget').addEventListener('change', event => {
  commit(sanitize({ ...state, budget: Number(event.target.value) }), 'Limite simulado atualizado.');
});
byId('reset').addEventListener('click', () => {
  if (!window.confirm('Restaurar o roteiro e apagar as escolhas simuladas deste navegador?')) return;
  try { localStorage.removeItem(key); } catch { /* Nothing to clear. */ }
  kind = 'todos';
  byId('add-day').value = '1';
  byId('dialogue').replaceChildren(node('p', 'Olá! Quer uma ideia para seu roteiro em Vila Nuvem?', 'bubble'));
  renderFilter();
  state = initial();
  renderCards();
  renderItinerary();
  renderCosts();
  renderChecklist();
  announce('Demonstração restaurada.');
});
renderFilter();
renderCards();
renderItinerary();
renderCosts();
renderChecklist();

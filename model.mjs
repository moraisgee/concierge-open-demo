export const categories = Object.freeze([
  { id: 'todos', label: 'Tudo' },
  { id: 'natureza', label: 'Natureza' },
  { id: 'cultura', label: 'Cultura' },
  { id: 'sabores', label: 'Sabores' },
]);
const fixed = (items) => Object.freeze(items.map(Object.freeze));
export const venues = fixed([
  { id: 'varanda', kind: 'natureza', icon: '△', name: 'Varanda das Brumas', description: 'Um mirante inventado para ver as montanhas desenhadas no horizonte.', minutes: 60, cents: 0, covered: false },
  { id: 'museu', kind: 'cultura', icon: '◈', name: 'Museu das Coisas Leves', description: 'Uma coleção imaginária de pipas, pássaros de papel e invenções que quase voam.', minutes: 75, cents: 2400, covered: true },
  { id: 'forno', kind: 'sabores', icon: '✿', name: 'Forno do Vento Manso', description: 'Café fictício com pão de alecrim e doces de casca de nuvem.', minutes: 45, cents: 3200, covered: true },
  { id: 'trilha', kind: 'natureza', icon: '⌁', name: 'Trilha das Cinco Sombras', description: 'Caminho conceitual curto, com copas desenhadas e uma pausa para piquenique.', minutes: 90, cents: 0, covered: false },
  { id: 'atelier', kind: 'cultura', icon: '⊙', name: 'Ateliê dos Azulejos Nublados', description: 'Oficina simulada para combinar cores e criar um azulejo imaginário.', minutes: 90, cents: 4500, covered: true },
  { id: 'mesa', kind: 'sabores', icon: '◇', name: 'Mesa do Cometa Lento', description: 'Almoço inventado com menu de estação e sobremesa de maracujá lunar.', minutes: 75, cents: 5800, covered: true },
]);
export const extras = fixed([
  { id: 'transporte', name: 'Transporte simulado', cents: 3600 },
  { id: 'lanche', name: 'Lanche simulado', cents: 1800 },
  { id: 'lembranca', name: 'Lembrança simulada', cents: 2500 },
]);
export const tasks = fixed([
  { id: 'roteiro', label: 'Escolher as experiências do roteiro' },
  { id: 'orcamento', label: 'Conferir o orçamento simulado' },
  { id: 'bagagem', label: 'Planejar o que levar' },
  { id: 'chuva', label: 'Separar uma alternativa coberta' },
  { id: 'pausas', label: 'Reservar tempo para imprevistos' },
]);
export const prompts = fixed([
  { id: 'gratis', label: 'O que posso fazer de graça?' },
  { id: 'chuva', label: 'E se chover?' },
  { id: 'curto', label: 'Tenho menos de uma hora. O que cabe?' },
  { id: 'saldo', label: 'Quanto sobra no orçamento?' },
]);
export const days = Object.freeze([1, 2, 3]);
export const limits = Object.freeze([20000, 40000, 60000, 100000]);
const ids = (items) => new Set(items.map(item => item.id));
const venueIds = ids(venues), extraIds = ids(extras), taskIds = ids(tasks);
export const initial = () => ({ itinerary: { 1: ['varanda', 'forno'], 2: ['museu'], 3: [] }, expenses: [], tasks: [], budget: 40000 });
function allowedSet(values, allowed) {
  return Array.isArray(values) ? [...new Set(values.filter(value => allowed.has(value)))] : [];
}
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return initial();
  const itinerary = Object.fromEntries(days.map(day => [day, allowedSet(raw.itinerary?.[day], venueIds)]));
  return { itinerary, expenses: allowedSet(raw.expenses, extraIds), tasks: allowedSet(raw.tasks, taskIds), budget: limits.includes(raw.budget) ? raw.budget : 40000 };
}
export function filterVenues(kind) {
  return kind === 'todos' ? [...venues] : venues.filter(venue => venue.kind === kind);
}
export function changeItinerary(state, day, id, add) {
  if (!days.includes(day) || !venueIds.has(id)) return state;
  const list = state.itinerary[day];
  const updated = add ? [...new Set([...list, id])] : list.filter(item => item !== id);
  return { ...state, itinerary: { ...state.itinerary, [day]: updated } };
}
export function toggle(state, collection, id, selected) {
  const allowed = collection === 'tasks' ? taskIds : collection === 'expenses' ? extraIds : null;
  if (!allowed?.has(id)) return state;
  return { ...state, [collection]: selected ? [...new Set([...state[collection], id])] : state[collection].filter(item => item !== id) };
}
export function totals(state) {
  const venuePrices = new Map(venues.map(item => [item.id, item.cents]));
  const extrasPrices = new Map(extras.map(item => [item.id, item.cents]));
  const itinerary = days.flatMap(day => state.itinerary[day]).reduce((sum, id) => sum + (venuePrices.get(id) ?? 0), 0);
  const expenses = state.expenses.reduce((sum, id) => sum + (extrasPrices.get(id) ?? 0), 0);
  return { itinerary, expenses, total: itinerary + expenses, balance: state.budget - itinerary - expenses };
}
export const money = cents => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const names = list => list.map(venue => venue.name).join(' e ');
export function answer(id, state) {
  switch (id) {
    case 'gratis': return 'No cenário fictício, as experiências sem custo são ' + names(venues.filter(item => item.cents === 0)) + '.';
    case 'chuva': return 'Para um dia de chuva inventado, experimente ' + names(venues.filter(item => item.covered && item.kind === 'cultura')) + '.';
    case 'curto': return names(venues.filter(item => item.minutes < 60)) + ' leva 45 minutos no roteiro fictício. Reserve um intervalo para deslocamento.';
    case 'saldo': {
      const { balance } = totals(state);
      return balance < 0 ? 'Seu plano de demonstração está ' + money(-balance) + ' acima do limite selecionado.' : 'Seu plano de demonstração tem ' + money(balance) + ' disponíveis no orçamento selecionado.';
    }
    default: return 'Escolha uma das perguntas sugeridas.';
  }
}

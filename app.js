const KEY = 'roadHistory';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
function store(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
  catch { alert('Storage is full. Delete some history and try again.'); return false; }
}
const label = c => c.replaceAll('_', ' ');
const types = r => [...new Set(r.items.map(i => label(i.type)))].join(', ') || 'No damage';
const conf = r => r.manual ? 'Manual demo' : r.items.length ? Math.round(Math.max(...r.items.map(i => i.score)) * 100) + '%' : '-';
const count = (r, word) => r.items.filter(i => i.type.includes(word)).length;

const nav = [['dashboard','speedometer2','Dashboard'],['detect','camera','Detect'],['results','clipboard-check','Results'],['history','clock-history','History'],['analytics','bar-chart','Analytics'],['about','info-circle','About']];
document.body.insertAdjacentHTML('afterbegin', '<nav class="side"><strong class="d-block mb-3">RoadSense EV</strong>' +
  nav.map(([p, i, t]) => `<a href="${p}.html" class="${document.body.dataset.page === p ? 'on' : ''}"><i class="bi bi-${i}"></i> ${t}</a>`).join('') + '</nav>');

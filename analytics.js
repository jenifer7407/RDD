const data = load();
const el = id => document.getElementById(id);
const total = word => data.reduce((n, r) => n + count(r, word), 0);
const cond = c => data.filter(r => r.condition === c).length;
const chart = (id, type, labels, values, colors) => el(id) && new Chart(el(id), {
  type, data: { labels, datasets: [{ label: 'Count', data: values, backgroundColor: colors }] },
  options: { plugins: { legend: { display: type !== 'bar' } }, scales: type === 'bar' ? { y: { beginAtZero: true, ticks: { precision: 0 } } } : {} }
});

if (el('stats')) el('stats').innerHTML = [['Images scanned', data.length], ['Potholes', total('pothole')], ['Road cracks', total('crack')], ['Damaged roads', data.length - cond('Good')]]
  .map(([t, n]) => `<div class="box"><div class="num">${n}</div>${t}</div>`).join('');
if (el('recent')) el('recent').innerHTML = data.slice(0, 5).map(r => `<li class="list-group-item"><a href="results.html?id=${r.id}">${new Date(r.date).toLocaleString()}</a><br>${types(r)} (${r.condition}${r.manual ? ', demo' : ''})</li>`).join('') || '<li class="list-group-item">No scans yet.</li>';

chart('condition', 'doughnut', ['Good', 'Moderate', 'Poor'], ['Good', 'Moderate', 'Poor'].map(cond), ['#22c55e', '#facc15', '#ef4444']);
chart('types', 'bar', ['Potholes', 'Cracks'], [total('pothole'), total('crack')], ['#ef4444', '#06b6d4']);
chart('good', 'pie', ['Good', 'Damaged'], [cond('Good'), data.length - cond('Good')], ['#22c55e', '#f97316']);
const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d.toDateString(); });
chart('week', 'bar', days.map(d => d.slice(0, 10)), days.map(d => data.filter(r => new Date(r.date).toDateString() === d).length), '#06b6d4');

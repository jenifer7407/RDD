const color = { Good: 'success', Moderate: 'warning', Poor: 'danger' };
const badge = c => `<span class="badge text-bg-${color[c]}">${c}</span>`;
const result = document.getElementById('result');

if (result) {
  const id = +new URLSearchParams(location.search).get('id');
  const list = load(), r = list.find(x => x.id === id) || list[0];
  if (!r) result.innerHTML = '<p>No results yet. <a href="detect.html">Scan a road image</a>.</p>';
  else {
    const p = count(r, 'pothole');
    const msg = r.condition === 'Good' ? 'No damage detected. Road condition good.' :
      r.condition === 'Moderate' ? 'Moderate road damage. Drive carefully.' :
      p >= 2 ? 'Severe potholes detected. Slow down.' : 'Severe road damage detected. Slow down.';
    result.innerHTML = `<div class="alert alert-${color[r.condition]}" role="alert">${msg}</div>
    <div class="grid wide"><section class="box"><h2>Original</h2><img src="${r.original}" alt="Original road"></section>
    <section class="box"><h2>Processed</h2><img src="${r.processed}" alt="Detected damage"></section></div>
    <section class="box"><p>Condition: ${badge(r.condition)}</p><p>Potholes: ${p}. Cracks: ${count(r, 'crack')}.</p><p>Damage: ${types(r)}</p>
    <ul>${r.items.map(i => `<li>${label(i.type)}: ${r.manual ? 'marked manually' : Math.round(i.score * 100) + '% confidence'}</li>`).join('')}</ul></section>`;
  }
}

const rows = document.getElementById('rows');
if (rows) {
  const search = document.getElementById('search'), filter = document.getElementById('filter');
  const render = () => {
    const q = search.value.toLowerCase();
    rows.innerHTML = load().filter(r => (!filter.value || r.condition === filter.value) &&
      `${new Date(r.date).toLocaleString()} ${types(r)}`.toLowerCase().includes(q))
      .map(r => `<tr><td>${new Date(r.date).toLocaleString()}</td><td><a href="results.html?id=${r.id}"><img src="${r.processed}" alt="Open result"></a></td><td>${types(r)}</td><td>${conf(r)}</td><td>${badge(r.condition)}</td><td><button class="btn btn-sm btn-outline-danger" data-id="${r.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No matching records.</td></tr>';
  };
  search.oninput = filter.onchange = render;
  rows.onclick = e => {
    const id = +e.target.dataset.id;
    if (id && confirm('Delete this record?')) { store(load().filter(r => r.id !== id)); render(); }
  };
  render();
}

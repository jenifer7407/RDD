// Class order must match your model (see models/README.md)
const CLASSES = ['longitudinal_crack', 'transverse_crack', 'alligator_crack', 'pothole'];
const SIZE = 640, MIN_SCORE = 0.35;
const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let model, image, stream, marks = [], start;

tf.loadGraphModel('models/model.json')
  .then(m => { model = m; $('status').textContent = 'AI model ready.'; ready(); })
  .catch(() => $('status').textContent = 'No model found in models/. Add one (see README) or turn on manual demo mode.');

const ready = () => $('run').disabled = !image || (!model && !$('demo').checked);

function setImage(source, w, h) {
  const k = Math.min(1, 800 / Math.max(w, h));
  image = document.createElement('canvas');
  image.width = canvas.width = Math.round(w * k);
  image.height = canvas.height = Math.round(h * k);
  image.getContext('2d').drawImage(source, 0, 0, image.width, image.height);
  marks = []; draw([]); ready();
}

function draw(items) {
  ctx.drawImage(image, 0, 0);
  ctx.lineWidth = 3; ctx.font = 'bold 16px sans-serif';
  items.forEach(({ box: [x, y, w, h], type, score }) => {
    ctx.strokeStyle = ctx.fillStyle = type === 'pothole' ? '#ef4444' : '#22d3ee';
    ctx.strokeRect(x, y, w, h);
    ctx.fillText(label(type) + (score ? ' ' + Math.round(score * 100) + '%' : ' (manual)'), x, Math.max(16, y - 5));
  });
}

$('file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => { setImage(img, img.width, img.height); URL.revokeObjectURL(img.src); };
  img.onerror = () => alert('That file could not be read as an image.');
  img.src = URL.createObjectURL(f);
};

$('cam').onclick = async () => {
  try {
    stream ||= await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    $('video').srcObject = stream; $('video').hidden = false; $('snap').disabled = false;
  } catch { alert('Camera unavailable. Allow access and open the app with Live Server.'); }
};
$('snap').onclick = () => {
  const v = $('video');
  if (!v.videoWidth) return;
  setImage(v, v.videoWidth, v.videoHeight);
  stream.getTracks().forEach(t => t.stop()); stream = null;
  v.hidden = true; $('snap').disabled = true;
};

$('demo').onchange = () => { $('type').hidden = !$('demo').checked; marks = []; if (image) draw([]); $('run').textContent = $('demo').checked ? 'Save marked result' : 'Detect damage'; ready(); };
const point = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
canvas.onpointerdown = e => { if ($('demo').checked && image) start = point(e); };
canvas.onpointerup = e => {
  if (!start) return;
  const [a, b] = start, [c, d] = point(e); start = null;
  if (Math.abs(c - a) < 8 || Math.abs(d - b) < 8) return;
  marks.push({ type: $('type').value, box: [Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)] });
  draw(marks);
};

// YOLOv8 TF.js export: output [1, 4 + classes, anchors]
async function detect() {
  const scale = SIZE / Math.max(image.width, image.height);
  const w = Math.round(image.width * scale), h = Math.round(image.height * scale);
  const input = tf.tidy(() => tf.image.resizeBilinear(tf.browser.fromPixels(image), [h, w])
    .pad([[0, SIZE - h], [0, SIZE - w], [0, 0]], 114).div(255).expandDims(0));
  const output = await model.executeAsync(input);
  const t = tf.tidy(() => output.squeeze().transpose());
  const rows = await t.array();
  tf.dispose([input, output, t]);
  if (rows[0].length !== CLASSES.length + 4) throw new Error('Model classes do not match CLASSES');
  const unit = rows.every(r => r[2] <= 2) ? SIZE : 1; // normalised or pixel coordinates
  const found = rows.map(r => {
    const s = r.slice(4), score = Math.max(...s);
    const [cx, cy, bw, bh] = r.slice(0, 4).map(v => v * unit / scale);
    return { type: CLASSES[s.indexOf(score)], score, box: [cx - bw / 2, cy - bh / 2, bw, bh] };
  }).filter(d => d.score >= MIN_SCORE);
  if (!found.length) return [];
  const boxes = tf.tensor2d(found.map(({ box: [x, y, bw, bh] }) => [y, x, y + bh, x + bw]));
  const scores = tf.tensor1d(found.map(d => d.score));
  const keep = await tf.image.nonMaxSuppressionAsync(boxes, scores, 50, 0.45, MIN_SCORE);
  const ids = await keep.data();
  tf.dispose([boxes, scores, keep]);
  return Array.from(ids, i => found[i]);
}

$('run').onclick = async () => {
  const manual = $('demo').checked;
  $('run').disabled = true;
  try {
    const items = manual ? marks : await detect();
    draw(items);
    const potholes = items.filter(i => i.type === 'pothole').length;
    const condition = !items.length ? 'Good' : potholes >= 2 || items.length >= 5 ? 'Poor' : 'Moderate';
    const record = { id: Date.now(), date: new Date().toISOString(), manual, items, condition,
      original: image.toDataURL('image/jpeg', 0.6), processed: canvas.toDataURL('image/jpeg', 0.6) };
    if (store([record, ...load()])) location.href = 'results.html?id=' + record.id;
  } catch (err) { $('status').textContent = 'Detection failed: ' + err.message; }
  ready();
};

{
  // ---- Reflection-board panel drawing ----
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const P = {
    hero: [{x:.3,y:.5,r:.2,a:1.1},{x:.13,y:.74,r:.09,a:.9}],
    park: [{x:.32,y:.55,r:.22,a:1}],
    kapi: [{x:.3,y:.42,r:.12,a:1.4}],
    dolu: Array.from({length:16},()=>({x:.04+rnd()*.46,y:.18+rnd()*.74,r:.05+rnd()*.04,a:1})),
    kaput: [{x:.25,y:.6,r:.32,a:.7}]
  };
  const lineY = (x, y0, W, H, ds) => {
    let y = y0;
    for (const d of ds) {
      const cx = d.x * W, cy = d.y * H, s = d.r * Math.min(W, H) * 1.3;
      const g = Math.exp(-(((x - cx) ** 2) + ((y0 - cy) ** 2)) / (2 * s * s));
      y += d.a * (y0 - cy) * g;
    }
    return y;
  };
  const stripes = (W, H, ds) => {
    let out = '';
    const n = Math.max(7, Math.round(H / 26));
    for (let i = 0; i < n; i++) {
      const y0 = H * .22 + i * (H * .74 / n);
      let pts = [];
      for (let x = -4; x <= W + 8; x += 6) pts.push(x.toFixed(1) + ',' + lineY(x, y0, W, H, ds).toFixed(1));
      const thick = i % 2 === 0;
      out += `<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-opacity="${thick ? .62 : .32}" stroke-width="${thick ? Math.max(4, H / 60) : 1.6}"/>`;
    }
    return out;
  };
  let uid = 0;
  const panel = (W, H, ds, split) => {
    const id = 'p' + (uid++), sx = W * split, wy = H * .15;
    const paint = `<rect x="0" y="${wy}" width="${W}" height="${H - wy}" fill="url(#${id}g)"/>`;
    return `<defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0303a"/><stop offset=".45" stop-color="#b8121c"/><stop offset="1" stop-color="#5e070d"/></linearGradient>
      <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4552"/><stop offset="1" stop-color="#11161c"/></linearGradient>
      <clipPath id="${id}c"><rect x="0" y="0" width="${sx}" height="${H}"/></clipPath>
    </defs>
    <rect width="${W}" height="${wy}" fill="url(#${id}w)"/>
    <path d="M0 ${wy * .35} L${W * .55} ${wy * .1} L${W} ${wy * .3}" stroke="#ffffff" stroke-opacity=".12" stroke-width="${wy * .5}" fill="none"/>
    ${paint}${stripes(W, H, [])}
    <g clip-path="url(#${id}c)">${paint}${stripes(W, H, ds)}</g>
    <rect x="0" y="${wy - 2}" width="${W}" height="4" fill="#2a0306" opacity=".6"/>
    <path d="M0 ${H * .63} Q${W / 2} ${H * .6} ${W} ${H * .64}" stroke="#4a050a" stroke-width="3" fill="none" opacity=".55"/>
    <path d="M0 ${H * .63 + 3} Q${W / 2} ${H * .6 + 3} ${W} ${H * .64 + 3}" stroke="#ff8a8f" stroke-width="1.5" fill="none" opacity=".45"/>
    <rect x="${W * .93}" y="${wy}" width="3" height="${H - wy}" fill="#3a0408" opacity=".7"/>
    <rect x="${W * .74}" y="${H * .32}" width="${Math.max(40, W * .09)}" height="${Math.max(12, H * .045)}" rx="6" fill="#2a0306" opacity=".75"/>
    <rect x="${W * .74 + 3}" y="${H * .32 + 2}" width="${Math.max(40, W * .09) - 6}" height="3" rx="2" fill="#fff" opacity=".35"/>
    <line x1="${sx}" y1="0" x2="${sx}" y2="${H}" stroke="#fff" stroke-width="3"/>
    <circle cx="${sx}" cy="${H / 2}" r="20" fill="#fff"/>
    <path d="M${sx - 6} ${H / 2 - 6} l-6 6 6 6 M${sx + 6} ${H / 2 - 6} l6 6 -6 6" stroke="#cc1520" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const panels = [];
  for (const el of document.querySelectorAll('.cmp')) {
    const s = el.querySelector('svg'), r = el.querySelector('input'), ds = P[el.dataset.p] || [];
    const draw = () => {
      const W = s.clientWidth, H = s.clientHeight;
      if (!W || !H) return;
      s.setAttribute('viewBox', `0 0 ${W} ${H}`);
      s.innerHTML = panel(W, H, ds, r.value / 100);
    };
    r.addEventListener('input', draw);
    const ro = new ResizeObserver(draw);
    ro.observe(s);
    panels.push(ro);
  }

  // ---- Tabs ----
  const fq = document.getElementById('fq'), fr = document.getElementById('fr'), done = document.getElementById('done');
  const tq = document.getElementById('tab-q'), tr = document.getElementById('tab-r');
  const show = (which) => {
    done.innerHTML = '';
    fq.hidden = which !== 'q'; fr.hidden = which !== 'r';
    tq.setAttribute('aria-selected', which === 'q'); tr.setAttribute('aria-selected', which === 'r');
  };
  tq.addEventListener('click', () => show('q'));
  tr.addEventListener('click', () => show('r'));
  for (const a of document.querySelectorAll('[data-tab]')) a.addEventListener('click', () => show(a.dataset.tab));

  const esc = (t) => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const telOk = (t) => t.replace(/\D/g, '').length >= 10;

  // ---- Photos ----
  let files = [];
  const thumbs = document.getElementById('thumbs'), drop = document.getElementById('drop'), inp = document.getElementById('q-photos');
  const renderThumbs = () => {
    thumbs.innerHTML = files.map((f, i) => `<div><img alt="Yüklenen fotoğraf ${i + 1}" src="${f.url}"><button type="button" data-i="${i}" aria-label="Fotoğrafı kaldır">×</button></div>`).join('');
  };
  const addFiles = (list) => {
    for (const f of list) {
      if (!f.type.startsWith('image/') || files.length >= 6) continue;
      files.push({f, url: URL.createObjectURL(f)});
    }
    renderThumbs();
  };
  inp.addEventListener('change', () => { addFiles(inp.files); inp.value = ''; });
  thumbs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const [x] = files.splice(+b.dataset.i, 1); URL.revokeObjectURL(x.url); renderThumbs();
  });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('on'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('on'); addFiles(e.dataTransfer.files); });

  const WA = '905451804818';
  const waUrl = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  const success = (title, lines, msg) => {
    const url = waUrl(msg);
    const w = window.open(url, '_blank');
    fq.hidden = true; fr.hidden = true;
    done.innerHTML = `<div class="ok" role="status"><h3>${esc(title)}</h3>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<a class="btn red" href="${esc(url)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>WhatsApp açılmadıysa buraya dokunun</a><button type="button" class="btn ghost" id="again">Yeni talep</button></div>`;
    document.getElementById('again').addEventListener('click', () => show(title.startsWith('Teklif') ? 'q' : 'r'));
    if (!w) location.href = url;
  };

  fq.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (id) => document.getElementById(id).value.trim();
    const err = document.getElementById('q-err');
    const miss = [];
    if (!v('q-name')) miss.push('adınızı');
    if (!telOk(v('q-tel'))) miss.push('geçerli bir telefon numarası');
    if (miss.length) { err.textContent = 'Lütfen ' + miss.join(', ') + ' ekleyin.'; err.hidden = false; return; }
    err.hidden = true;
    const back = fq.querySelector('input[name=q-back]:checked').value;
    const msg = ['Merhaba, Göçük Ustası 06 sitesinden fiyat teklifi istiyorum.', '',
      `*Ad:* ${v('q-name')}`, `*Telefon:* ${v('q-tel')}`,
      v('q-car') && `*Araç:* ${v('q-car')}`, `*Göçük yeri:* ${v('q-loc')}`,
      v('q-note') && `*Not:* ${v('q-note')}`,
      `*Dönüş:* ${back === 'WhatsApp' ? "WhatsApp'tan yazın" : 'Beni arayın'}`, '',
      files.length ? `${files.length} fotoğrafı bu mesajdan sonra gönderiyorum.` : 'Göçüğün fotoğraflarını bu mesajdan sonra gönderiyorum.'
    ].filter(l => l !== false && l !== undefined).join('\n');
    success("Talebiniz WhatsApp'a hazır", [
      "WhatsApp'ta mesajınız hazır yazılmış olarak açıldı. Göndermek için \"Gönder\"e basın.",
      'Ardından göçüğün fotoğraflarını aynı sohbete ekleyin. Fotoğraflara bakıp size net fiyatı bildiririz.'
    ], msg);
  });

  // ---- Booking ----
  const dIn = document.getElementById('r-date'), slots = document.getElementById('slots'), info = document.getElementById('r-dayinfo');
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (start.getDay() === 0) start.setDate(start.getDate() + 1);
  dIn.min = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  dIn.value = ymd(start);
  const taken = [];
  const renderSlots = () => {
    if (!dIn.value) { slots.innerHTML = ''; info.textContent = 'önce bir gün seçin'; return; }
    const d = parse(dIn.value), wd = d.getDay();
    let hours = wd === 0 ? [] : wd === 6 ? [10, 11, 12, 13, 14, 15] : [9, 10, 11, 12, 13, 14, 15, 16, 17];
    info.textContent = wd === 0 ? 'Pazar günleri kapalıyız, başka bir gün seçin' : d.toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' · saati WhatsApp\'tan onaylarız';
    slots.innerHTML = hours.map(h => { const t = pad(h) + ':00', off = taken.includes(t); return `<label><input type="radio" name="r-time" value="${t}"${off ? ' disabled' : ''}><span>${t}</span></label>`; }).join('');
  };
  dIn.addEventListener('change', renderSlots);
  renderSlots();

  fr.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (id) => document.getElementById(id).value.trim();
    const err = document.getElementById('r-err');
    const t = fr.querySelector('input[name=r-time]:checked');
    const miss = [];
    if (!t) miss.push('bir saat');
    if (!v('r-name')) miss.push('adınızı');
    if (!telOk(v('r-tel'))) miss.push('geçerli bir telefon numarası');
    if (miss.length) { err.textContent = 'Lütfen ' + miss.join(', ') + ' seçin veya yazın.'; err.hidden = false; return; }
    err.hidden = true;
    const day = parse(dIn.value).toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long'});
    const msg = ['Merhaba, Göçük Ustası 06 sitesinden randevu almak istiyorum.', '',
      `*Gün:* ${day}`, `*Saat:* ${t.value}`,
      `*Ad:* ${v('r-name')}`, `*Telefon:* ${v('r-tel')}`,
      v('r-car') && `*Araç:* ${v('r-car')}`
    ].filter(l => l !== false && l !== undefined).join('\n');
    success("Randevu talebiniz WhatsApp'a hazır", [
      `${day}, saat ${t.value} için mesajınız WhatsApp'ta hazır yazılmış olarak açıldı. Göndermek için "Gönder"e basın.`,
      'Randevuyu WhatsApp\'tan onaylarız. Adres: Bişkek Cd. No:99 D:113 (Car Pro Tech), Çankaya.'
    ], msg);
  });
}

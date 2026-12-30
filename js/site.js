// يرسم ملف الطلب على ورق A4 ويحوّله إلى PDF داخل متصفح العميل.
// الرسم على canvas يضمن ظهور الحروف العربية متصلة وبالاتجاه الصحيح.
window.ltPdf = async ({ ref, rows, price, note, logo }) => {
  const W = 1240, H = 1754, K = 1.4, M = 110, LABEL = 270, LINE = 50, BOTTOM = H - 130;
  const INK = '#352B45', SOFT = '#6A5F78', LAV = '#786694';
  await Promise.all(['500 60px Markazi', '400 30px Plex', '600 30px Plex'].flatMap(f => [document.fonts.load(f, 'طلب'), document.fonts.load(f, 'A1')])).catch(() => { });
  const im = new Image(); im.src = logo; await im.decode();

  const pages = []; let c, y;
  const text = (t, x, yy, font, color, align = 'right') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(t, x, yy); };
  const rule = yy => { c.fillStyle = '#DDD3E8'; c.fillRect(M, yy, W - 2 * M, 2); };
  const page = () => {
    const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; c = cv.getContext('2d'); c.scale(K, K); c.direction = 'rtl'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H); c.fillStyle = LAV; c.fillRect(0, 0, W, 14);
    const first = !pages.length, h = first ? 230 : 120, w = h * im.naturalWidth / im.naturalHeight;
    c.drawImage(im, M, 60, w, h);
    text(first ? 'طلب جديد' : 'تابع الطلب', W - M, first ? 165 : 130, `500 ${first ? 88 : 56}px Markazi`, INK);
    if (first) text(`رقم الطلب: \u2066${ref}\u2069`, W - M, 225, '400 30px Plex', SOFT);
    pages.push(cv); y = first ? 340 : 220; rule(y);
  };
  const wrap = (t, max) => {
    c.font = '400 31px Plex'; const out = [];
    for (const para of String(t).split('\n')) {
      let l = '';
      for (let w of para.split(/\s+/)) {
        if (l && c.measureText(l + ' ' + w).width <= max) { l += ' ' + w; continue; }
        if (l) out.push(l);
        // كلمة أطول من السطر، مثل رابط الخرائط
        while (c.measureText(w).width > max) { let n = w.length; while (n > 1 && c.measureText(w.slice(0, n)).width > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
        l = w;
      }
      out.push(l);
    }
    return out;
  };

  page();
  for (const [k, v] of rows) {
    const L = wrap(v, W - 2 * M - LABEL);
    if (y + Math.min(L.length, 3) * LINE + 36 > BOTTOM) page();
    y += 58; text(k, W - M, y, '600 29px Plex', LAV);
    L.forEach((l, i) => {
      if (i) { y += LINE; if (y > BOTTOM) { page(); y += 58; } }
      text(/^[+\d\s-]+$|^https?:|^\S+@\S+$/.test(l) ? `\u2066${l}\u2069` : l, W - M - LABEL, y, '400 31px Plex', INK);
    });
    y += 28; rule(y);
  }
  if (y + 170 > BOTTOM) page();
  c.fillStyle = '#EFE9F5'; c.fillRect(M, y + 36, W - 2 * M, 130);
  text(price, W - M - 36, y + 96, '500 52px Markazi', INK);
  text(note, W - M - 36, y + 140, '400 25px Plex', SOFT);
  pages.forEach((cv, i) => { c = cv.getContext('2d'); text('ليدي توليب، ضيافة وتنسيق مناسبات', W - M, H - 60, '400 24px Plex', SOFT); if (pages.length > 1) text(`\u2066${i + 1} / ${pages.length}\u2069`, M, H - 60, '400 24px Plex', SOFT, 'left'); });

  // تجميع ملف PDF: صورة واحدة لكل صفحة
  const enc = new TextEncoder(), parts = [], at = []; let size = 0;
  const put = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); size += u.length; };
  const obj = (n, ...b) => { at[n] = size; put(`${n} 0 obj\n`); b.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, cv] of pages.entries()) {
    const n = 3 + i * 3, jpg = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .88))).arrayBuffer()), draw = 'q 595 0 0 842 0 0 cm /I Do Q';
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream');
    obj(n + 2, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  }
  const start = size, N = at.length;
  put(`xref\n0 ${N}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
};
window.LT_RUN = (at, go) => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return (window.LT_MEM ||= {})[k] ?? null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { (window.LT_MEM ||= {})[k] = v; } } };
  const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), sar = n => Number(n).toLocaleString('en-US') + ' ريال';
  const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const dl = (box, L) => box.replaceChildren(...L.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
  document.documentElement.classList.add('js');
  const shop = JSON.parse($('#shop').textContent);

  // النبذة: الكلام يبدأ باهت ويضوي كلمة كلمة مع النزول، ويرجع مع الطلوع
  const glow = $('.glow');
  if (glow && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    $$('p', glow).forEach(p => p.replaceChildren(...p.textContent.split(/\s+/).flatMap(w => [el('span', { textContent: w }), ' '])));
    const W = $$('span', glow); let wait;
    const light = () => {
      wait = 0; if (!glow.isConnected) return removeEventListener('scroll', ask);
      const r = glow.getBoundingClientRect(), k = (innerHeight * .8 - r.top) / (r.height + innerHeight * .12) * (W.length + 5);
      W.forEach((w, i) => w.style.opacity = (.2 + .8 * Math.min(1, Math.max(0, (k - i) / 5))).toFixed(2));
    };
    const ask = () => { wait ||= requestAnimationFrame(light); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); light();
  }

  const menu = $('.menu'), nav = $('#nav');
  menu?.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'إغلاق' : 'القائمة'; });
  nav?.addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) menu.click(); });

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    $$('.rise').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); io.observe(e); } });
  }

  // المعرض: تصنيف وتكبير
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.all .shot').forEach(s => s.hidden = !!b.dataset.cat && s.dataset.cat !== b.dataset.cat); }));
  $$('[data-gallery]').forEach(g => g.addEventListener('click', e => {
    const a = e.target.closest('a[data-full]'); if (!a) return; e.preventDefault();
    const L = $$('.shot:not([hidden]) a', g); let i = L.indexOf(a);
    const im = el('img'), cap = el('p'), show = n => { i = (n + L.length) % L.length; im.src = L[i].dataset.full; im.alt = L[i].dataset.alt; cap.textContent = `${L[i].dataset.alt} (${i + 1} من ${L.length})`; };
    const bt = (t, f) => { const b = el('button', { type: 'button', textContent: t }); b.addEventListener('click', f); return b; };
    const d = el('dialog', { ariaLabel: 'عرض الصورة' }, im, el('div', { className: 'bar' }, bt('السابقة', () => show(i - 1)), cap, bt('التالية', () => show(i + 1)), bt('إغلاق', () => d.close())));
    let x0; d.addEventListener('touchstart', t => x0 = t.touches[0].clientX, { passive: true }); d.addEventListener('touchend', t => { const m = t.changedTouches[0].clientX - x0; if (Math.abs(m) > 50) show(i + (m > 0 ? 1 : -1)); });
    d.addEventListener('keydown', k => { if (k.key === 'ArrowLeft') show(i + 1); if (k.key === 'ArrowRight') show(i - 1); });
    d.addEventListener('close', () => { d.remove(); a.focus(); }); document.body.append(d); show(i); d.showModal();
  }));

  // نموذج الطلب
  const f = $('#form');
  if (f) {
    const id = f.dataset.service, KEY = 'lt-draft-' + id, D = store.get(KEY) || { v: {}, img: [] }, kind = f.dataset.kind;
    const checked = n => $$(`input[name="${n}"]:checked`, f), val = n => { const e = f.elements[n]; return e && !(e instanceof RadioNodeList) && !/radio|checkbox/.test(e.type) ? e.value.trim() : checked(n).map(x => x.value).join('، '); };
    const now = new Date(), iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
    f.elements.date.min = iso(now);
    // استرجاع اختيارات العميل
    $$('input,select,textarea', f).forEach(e => { if (e.type === 'file' || !e.name || !(e.name in D.v)) return; const v = D.v[e.name]; if (/radio|checkbox/.test(e.type)) e.checked = [].concat(v).includes(e.value); else e.value = v; });
    const q = new URLSearchParams(at.search); for (const [k, n] of [['p', 'package'], ['design', 'design']]) { const e = q.get(k) && $$(`input[name="${n}"]`, f).find(x => x.value === q.get(k)); if (e) e.checked = true; }
    const adds = () => { const a = val('addon'); return { sweet: a.includes('حلا'), savory: a.includes('موالح') }; };
    const sweets = () => { const a = adds(); return $$('select[data-sweet]', f).filter(s => s.value && a[s.closest('[data-f]').dataset.f]).map(s => ({ t: `${s.dataset.sweet} (${s.value})`, p: +s.selectedOptions[0].dataset.price || 0 })); };
    const lines = () => {
      const L = [], add = (k, v) => v && L.push([k, v]);
      if (kind === 'package') add('التصميم', checked('design')[0]?.dataset.t);
      if (kind === 'coffee') { add('الباقة', checked('package')[0]?.dataset.t); add('المشروبات', val('drinks')); add('الإضافات', val('addon')); add('الأصناف', sweets().map(s => s.t).join('، ')); }
      add(f.dataset.side === 'الأفراد' ? 'نوع المناسبة' : 'نوع الفعالية', f.elements.occasion ? val('occasion') : '');
      if (f.elements.count) add(f.dataset.count, latin(val('count')));
      add('التاريخ', val('date')); add('الموقع', [val('city'), val('place')].filter(Boolean).join('، ')); add('التفاصيل', val('notes'));
      if (D.img.length) add('صور مرجعية', String(D.img.length));
      return L;
    };
    const price = () => {
      const p = +(checked(kind === 'coffee' ? 'package' : 'design')[0]?.dataset.price || 0), s = sweets(), sp = s.reduce((a, x) => a + x.p, 0), a = adds();
      const rest = s.filter(x => !x.p).map(x => x.t); if ((a.sweet || a.savory) && !s.length) rest.push('الإضافات'); if (checked('drinks').length > 3) rest.push('المشروبات الزائدة (' + shop.cup + ' ريال للكوب)');
      return p ? { n: p + sp, rest } : { n: 0, rest: [] };
    };
    const paint = () => {
      const a = adds(); for (const k of ['sweet', 'savory']) { const b = $(`[data-f="${k}"]`, f); if (b) b.hidden = !a[k]; }
      const dn = $('#drinks-n'); if (dn) { const n = checked('drinks').length; dn.textContent = n > 3 ? `اخترت ${n}. الزائد عن ثلاثة بـ${shop.cup} ريال للكوب.` : n ? `اخترت ${n} من 3.` : ''; }
      const dt = val('date'); $('#date-n').hidden = !(dt && new Date(dt + 'T12:00') - now < 7 * 864e5);
      const mail = val('via') === 'إيميل', c = f.elements.contact; $('label[for=contact]').textContent = mail ? 'الإيميل' : val('via') === 'اتصال' ? 'رقم الجوال' : 'رقم الواتساب'; c.type = mail ? 'email' : 'tel'; c.autocomplete = mail ? 'email' : 'tel'; c.placeholder = mail ? 'name@example.com' : '05xxxxxxxx';
      dl($('#tot'), lines().filter(l => l[0] !== 'التفاصيل'));
      const p = price(), s = $('#sum'); s.replaceChildren(p.n ? sar(p.n) : 'السعر بالاتفاق'); s.append(el('small', { textContent: p.n ? (p.rest.length ? `يضاف لها: ${p.rest.join('، ')}` : 'السعر الثابت، قبل التوصيل') : 'حسب العدد والموقع والتفاصيل' }));
    };
    const keep = () => { D.v = {}; $$('input,select,textarea', f).forEach(e => { if (!e.name || e.type === 'file') return; if (/radio|checkbox/.test(e.type)) { if (e.checked) (D.v[e.name] ||= []).push(e.value); } else if (e.value) D.v[e.name] = e.value; }); store.set(KEY, D); };
    const err = (n, m) => { const e = document.getElementById('e-' + n); if (e) e.textContent = m; const i = document.getElementById(n); if (i) m ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); };
    const change = e => { if (e.target.name) err(e.target.name, ''); if (e.target.name === 'via') err('contact', ''); keep(); paint(); };
    f.addEventListener('input', change); f.addEventListener('change', change);

    const th = $('#thumbs'), thumbs = () => th && th.replaceChildren(...D.img.map((x, i) => { const b = el('button', { type: 'button', textContent: 'حذف' }); b.addEventListener('click', () => { D.img.splice(i, 1); keep(); thumbs(); paint(); }); return el('div', {}, el('img', { src: x.t, alt: `صورة مرجعية ${i + 1}` }), b); }));
    const shrink = async (file, max, ql) => { const b = await createImageBitmap(file), k = Math.min(1, max / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c; };
    $('#refs')?.addEventListener('change', async e => {
      err('refs', '');
      for (const file of [...e.target.files]) {
        if (D.img.length >= 3) { err('refs', 'تقدر ترفق حتى 3 صور.'); break; }
        try {
          const c = await shrink(file, 1400), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)), t = (await shrink(file, 180)).toDataURL('image/jpeg', .7);
          const r = await fetch('/api/reference', { method: 'POST', body: blob }), j = await r.json(); if (!r.ok) throw j.error;
          D.img.push({ id: j.id, t }); keep(); thumbs(); paint();
        } catch (x) { err('refs', typeof x === 'string' ? x : 'ما قدرنا نرفع الصورة. جرّب صورة ثانية، أو أرسلها في الواتساب.'); }
      }
      e.target.value = '';
    });

    const check = () => {
      const E = {}, need = (n, m) => { if (f.elements[n] && !val(n)) E[n] = m; };
      need('design', 'اختر تصميماً، أو اختر تصميم خاص.'); need('package', 'اختر عدد الضيوف.'); need('drinks', 'اختر مشروباتك.'); need('addon', 'اختر الإضافات، أو بدون إضافات.'); need('occasion', 'حدّد نوع المناسبة.');
      if (f.elements.count) { const n = latin(val('count')), m = +f.elements.count.dataset.min || 1; if (!/^\d{1,6}$/.test(n) || +n < 1) E.count = 'اكتب العدد بالأرقام.'; else if (+n < m) E.count = `الباقة المتكاملة لعدد ${m} شخص فأكثر.`; }
      need('date', 'اختر التاريخ.'); if (val('date') && val('date') < iso(now)) E.date = 'التاريخ فات، اختر تاريخاً قادماً.'; need('city', 'اختر المدينة.'); need('place', 'اكتب الحي أو رابط الموقع.');
      if (kind !== 'coffee') need('notes', 'اكتب لنا المطلوب ولو بسطر واحد.'); need('org', 'اكتب اسم الجهة.'); need('name', 'اكتب الاسم.');
      need('via', 'اختر طريقة التواصل.');
      if (val('via') === 'إيميل') { if (!/^\S+@\S+\.\S+$/.test(val('contact'))) E.contact = 'اكتب الإيميل كاملاً.'; } else if (!/^\+?\d{9,15}$/.test(latin(val('contact')).replace(/[\s-]/g, ''))) E.contact = 'اكتب الرقم كاملاً، مثل 05xxxxxxxx.';
      $$('[data-f]', f).forEach(b => err(b.dataset.f, E[b.dataset.f] || ''));
      const bad = $$('[data-f]', f).find(b => E[b.dataset.f]); if (bad) { bad.scrollIntoView({ block: 'center' }); $('input,textarea,select', bad)?.focus({ preventScroll: true }); } return !bad;
    };
    f.addEventListener('submit', e => {
      e.preventDefault(); if (!check()) return; keep();
      const p = price(), A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', R = crypto.getRandomValues(new Uint8Array(6));
      const o = { ref: 'LT-' + [...R].map(x => A[x % A.length]).join(''), service: id, serviceName: f.dataset.name, side: f.dataset.side, back: at.pathname, lines: lines(), price: p.n, rest: p.rest, package: checked('package')[0]?.value || '', images: D.img.map(x => x.id), org: val('org'), name: val('name'), via: val('via'), contact: latin(val('contact')) };
      store.set('lt-order', o); go('/review');
    });
    thumbs(); paint();
  }

  // المراجعة والإرسال
  const rv = $('#review'), o = rv && store.get('lt-order');
  if (o) {
    $('#r-empty').remove();
    const who = [...(o.org ? [['الجهة', o.org]] : []), ['الاسم', o.name], ['عرض السعر عبر', o.via], [{ 'إيميل': 'إيميل العميل', 'اتصال': 'جوال العميل' }[o.via] || 'واتساب العميل', o.contact]], all = [['نوع العميل', o.side], ['الخدمة', o.serviceName], ...o.lines, ...who];
    const pr = o.price ? `${sar(o.price)}` : '';
    const msg = ['السلام عليكم، أرغب في الحصول على عرض سعر من ليدي توليب.', '', `رقم الطلب: ${o.ref}`, ...all.map(([a, b]) => `${a}: ${b}`), ...(pr ? [`السعر الثابت: ${pr} (قبل التوصيل)`] : []), ...(o.rest.length ? [`نتفق على سعر: ${o.rest.join('، ')}`] : [])].join('\n');
    const list = el('dl'); dl(list, all);
    const sum = el('p', { className: 'sum' }, pr || 'السعر بالاتفاق', el('small', { textContent: pr ? `${o.rest.length ? `يضاف لها: ${o.rest.join('، ')}. ` : ''}التوصيل يُحدد حسب الموقع.` : 'حسب العدد والموقع والتفاصيل.' }));
    const ok = el('p', { className: 'okay', hidden: true, role: 'status' }), say = t => { ok.textContent = t; ok.hidden = false; };
    const wa = t => `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(t)}`;
    // نجهّز الملف أول ما تفتح الصفحة، ونحفظه فقط لما يضغط العميل إرسال
    const file = window.ltPdf({ ref: o.ref, rows: [...all, ...(o.rest.length ? [['نتفق على سعر', o.rest.join('، ')]] : [])], price: pr || 'السعر بالاتفاق', note: `التوصيل حسب الموقع، والحجز يتأكد بعد الاتفاق.`, logo: $('.foot img').src });
    file.catch(() => { });
    const base64 = f => new Promise((r, j) => { const x = new FileReader(); x.onload = () => r(x.result.split(',')[1]); x.onerror = j; x.readAsDataURL(f); });
    const save = async () => {
      if (o.file) return o.file;
      const pdf = await file.then(base64).catch(() => '');
      const r = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(12000), body: JSON.stringify({ ref: o.ref, service: o.service, package: o.package, name: [o.name, o.org].filter(Boolean).join('، '), contact: `${o.via}: ${o.contact}`, lines: o.lines, images: o.images, pdf }) });
      if (r.ok) { o.file = (await r.json()).file; store.set('lt-order', o); }
      return o.file;
    };
    // لو تعذّر حفظ الملف، تنرسل التفاصيل نصاً حتى ما يضيع الطلب
    const send = el('a', { className: 'btn', textContent: 'إرسال الطلب عبر واتساب', href: wa(['السلام عليكم، أرغب في الحصول على عرض سعر من ليدي توليب.', '', 'ملف الطلب رقم ' + o.ref + ':', '(رابط ملف PDF يظهر هنا بعد نشر الموقع)'].join('\n')), target: '_blank', rel: 'noopener' }); let busy;
    send.addEventListener('click', async e => {
      return say('هذي معاينة. بعد نشر الموقع يكون رابط ملف PDF داخل الرسالة.'); send.textContent = 'نجهّز ملف الطلب…';
      const link = await save().catch(() => ''), short = ['السلام عليكم، أرغب في الحصول على عرض سعر من ليدي توليب.', '', `ملف الطلب رقم ${o.ref}:`, location.origin + link].join('\n');
      busy = false; send.textContent = 'إرسال الطلب عبر واتساب'; say(`فتحنا لك الواتساب والرسالة جاهزة. اضغط إرسال هناك عشان يوصلنا طلبك رقم ${o.ref}.`);
      location.assign(wa(link ? short : msg));
    });
    const acts = el('div', { className: 'acts' }, send, el('a', { className: 'btn line', href: o.back + '#order', textContent: 'تعديل الطلب' }));
    rv.append(el('div', { className: 'sheet' }, list, sum), el('p', { className: 'hint', textContent: 'إرسال الطلب ليس تأكيداً للحجز. نتفق معك على السعر النهائي والموعد، ثم نؤكده.' }), acts, ok);
  }
};
{const P=JSON.parse(document.getElementById('pages').textContent),main=document.getElementById('main'),top=document.querySelector('header.top'),fresh=top.outerHTML;
let cur;const go=u=>{location.hash='#'+u};
const show=()=>{const raw=decodeURIComponent(location.hash.slice(1))||'/',[pq,frag]=raw.split('#'),[path,q]=pq.split('?');const p=P[path];if(!p)return;
if(cur!==pq){cur=pq;document.querySelector('header.top').outerHTML=fresh;document.title=p.t;document.body.className=p.cls;main.innerHTML=p.h;document.querySelectorAll('#nav a').forEach(a=>{a.removeAttribute('aria-current');if(a.getAttribute('href')===path&&!a.classList.contains('cta'))a.setAttribute('aria-current','page')});window.LT_RUN({pathname:path,search:q?'?'+q:''},go)}
const t=frag&&document.getElementById(frag);document.documentElement.style.scrollBehavior='auto';t?t.scrollIntoView():scrollTo(0,0);document.documentElement.style.scrollBehavior=''};
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented)return;const h=a.getAttribute('href');if(h.startsWith('/')){e.preventDefault();const t='#'+h;location.hash===t?show():location.hash=t}else if(h[0]==='#'){e.preventDefault();document.querySelector(h)?.scrollIntoView()}});
addEventListener('hashchange',show);show()}
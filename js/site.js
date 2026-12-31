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
  const cell = (i, n, c) => { const k = i % c, r = Math.floor(i / c), R = Math.ceil(n / c), at = x => x < 1 || x >= R ? x * 16 : x * 16 + [2, -2, 1, -1][(k + x - 1) % 4]; return `${at(r) + 1}/${k + 1}/span ${at(r + 1) - at(r)}`; };
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.all .shot').forEach(s => s.hidden = !!b.dataset.cat && s.dataset.cat !== b.dataset.cat);
    const L = $$('.all .shot:not([hidden])'); L.forEach((s, i) => { s.style.setProperty('--a', cell(i, L.length, 4)); s.style.setProperty('--b', cell(i, L.length, 2)); }); }));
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
    const id = f.dataset.service, KEY = 'lt-draft-' + id, D = store.get(KEY) || { v: {} }, kind = f.dataset.kind;
    const checked = n => $$(`input[name="${n}"]:checked`, f), val = n => { const e = f.elements[n]; return e && !(e instanceof RadioNodeList) && !/radio|checkbox/.test(e.type) ? e.value.trim() : checked(n).map(x => x.value).join('، '); };
    const now = new Date(), iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
    f.elements.date.min = iso(now);
    // استرجاع اختيارات العميل
    $$('input,select,textarea', f).forEach(e => { if (e.type === 'file' || !e.name || !(e.name in D.v)) return; const v = D.v[e.name]; if (/radio|checkbox/.test(e.type)) e.checked = [].concat(v).includes(e.value); else e.value = v; });
    const q = new URLSearchParams(at.search); for (const [k, n] of [['p', 'package'], ['design', 'design']]) { const e = q.get(k) && $$(`input[name="${n}"]`, f).find(x => x.value === q.get(k)); if (e) e.checked = true; }
    const adds = () => { const a = val('addon'); return { sweet: a.includes('حلا'), savory: a.includes('موالح') }; };
    const sweets = () => { const a = adds(); return $$('select[data-sweet]', f).filter(s => s.value && a[s.closest('[data-f]').dataset.f]).map(s => ({ t: `${s.dataset.sweet} (${s.value})`, p: +s.selectedOptions[0].dataset.price || 0 })); };
    // المشروب الزائد عن اثنين: عدد الأكواب × سعر الكوب
    const extra = () => { const on = checked('drinks').length > 2, n = on ? +latin(val('cups')) || 0 : 0; return { on, n, p: n * shop.cup }; };
    const lines = () => {
      const L = [], add = (k, v) => v && L.push([k, v]);
      if (kind === 'package') add('التصميم', checked('design')[0]?.dataset.t);
      if (kind === 'coffee') { add('الباقة', checked('package')[0]?.dataset.t); add('الشاهي', val('teas')); add('المشروبات', val('drinks')); const x = extra(); if (x.p) add('أكواب زيادة', `${x.n} × ${shop.cup} = ${sar(x.p)}`); add('الإضافات', val('addon')); add('الأصناف', sweets().map(s => s.t).join('، ')); }
      add(f.dataset.side === 'الأفراد' ? 'نوع المناسبة' : 'نوع الفعالية', f.elements.occasion ? val('occasion') : '');
      if (f.elements.count) add(f.dataset.count, latin(val('count')));
      add('التاريخ', val('date')); add('الموقع', [val('city'), val('place')].filter(Boolean).join('، ')); add('التفاصيل', val('notes'));
      return L;
    };
    const price = () => {
      const p = +(checked(kind === 'coffee' ? 'package' : 'design')[0]?.dataset.price || 0), s = sweets(), sp = s.reduce((a, x) => a + x.p, 0), a = adds();
      const rest = s.filter(x => !x.p).map(x => x.t); if ((a.sweet || a.savory) && !s.length) rest.push('الإضافات'); const x = extra(); if (x.on && !x.p) rest.push('المشروبات الزائدة (' + shop.cup + ' ريال للكوب)');
      return p ? { n: p + sp + x.p, rest } : { n: 0, rest: [] };
    };
    const paint = () => {
      const a = adds(); for (const k of ['sweet', 'savory']) { const b = $(`[data-f="${k}"]`, f); if (b) b.hidden = !a[k]; }
      const dn = $('#drinks-n'); if (dn) { const n = checked('drinks').length; dn.textContent = n > 2 ? `اخترت ${n}. الزائد عن مشروبين بـ${shop.cup} ريال للكوب.` : n ? `اخترت ${n} من 2.` : ''; }
      const cb = $('[data-f=cups]', f); if (cb) cb.hidden = !extra().on;
      const tn = $('#teas-n'); if (tn) { const n = checked('teas').length; tn.textContent = n ? `اخترت ${n} من 3.` : ''; $$('[name=teas]').forEach(x => { x.disabled = n >= 3 && !x.checked; }); }
      const dt = val('date'); $('#date-n').hidden = !(dt && new Date(dt + 'T12:00') - now < 7 * 864e5);
      const mail = val('via') === 'إيميل', c = f.elements.contact; $('label[for=contact]').textContent = mail ? 'الإيميل' : val('via') === 'اتصال' ? 'رقم الجوال' : 'رقم الواتساب'; c.type = mail ? 'email' : 'tel'; c.autocomplete = mail ? 'email' : 'tel'; c.placeholder = mail ? 'name@example.com' : '05xxxxxxxx';
      dl($('#tot'), lines().filter(l => l[0] !== 'التفاصيل'));
      const p = price(), s = $('#sum'); s.replaceChildren(p.n ? sar(p.n) : 'السعر بالاتفاق'); s.append(el('small', { textContent: p.n ? (p.rest.length ? `يضاف لها: ${p.rest.join('، ')}` : 'السعر الثابت، قبل التوصيل') : 'حسب العدد والموقع والتفاصيل' }));
    };
    const keep = () => { D.v = {}; $$('input,select,textarea', f).forEach(e => { if (!e.name || e.type === 'file') return; if (/radio|checkbox/.test(e.type)) { if (e.checked) (D.v[e.name] ||= []).push(e.value); } else if (e.value) D.v[e.name] = e.value; }); store.set(KEY, D); };
    const err = (n, m) => { const e = document.getElementById('e-' + n); if (e) e.textContent = m; const i = document.getElementById(n); if (i) m ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); };
    const change = e => { if (e.target.name) err(e.target.name, ''); if (e.target.name === 'via') err('contact', ''); keep(); paint(); };
    f.addEventListener('input', change); f.addEventListener('change', change);

    const check = () => {
      const E = {}, need = (n, m) => { if (f.elements[n] && !val(n)) E[n] = m; };
      need('design', 'اختر تصميماً، أو اختر تصميم خاص.'); need('package', 'اختر عدد الضيوف.'); need('teas', 'اختر أنواع الشاهي.'); need('drinks', 'اختر مشروباتك.'); if (extra().on && !/^[1-9]\d{0,4}$/.test(latin(val('cups')))) E.cups = 'اكتب عدد الأكواب بالأرقام.'; need('addon', 'اختر الإضافات، أو بدون إضافات.'); need('occasion', 'حدّد نوع المناسبة.');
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
      const o = { ref: 'LT-' + [...R].map(x => A[x % A.length]).join(''), service: id, serviceName: f.dataset.name, side: f.dataset.side, back: at.pathname, lines: lines(), price: p.n, rest: p.rest, org: val('org'), name: val('name'), via: val('via'), contact: latin(val('contact')) };
      store.set('lt-order', o); go('/review');
    });
    paint();
  }

  // المراجعة والإرسال
  const rv = $('#review'), o = rv && store.get('lt-order');
  if (o) {
    $('#r-empty').remove();
    const who = [...(o.org ? [['الجهة', o.org]] : []), ['الاسم', o.name], ['عرض السعر عبر', o.via], [{ 'إيميل': 'إيميل العميل', 'اتصال': 'جوال العميل' }[o.via] || 'واتساب العميل', o.contact]], all = [['نوع العميل', o.side], ['الخدمة', o.serviceName], ...o.lines, ...who];
    const pr = o.price ? `${sar(o.price)}` : '';
    const part = L => ['', ...L.map(([a, b]) => `${a}: ${b}`)];
    const msg = ['السلام عليكم، أرغب في الحصول على عرض سعر من ليدي توليب.', '', `رقم الطلب: ${o.ref}`, ...part([['نوع العميل', o.side], ['الخدمة', o.serviceName], ...o.lines]), ...part(who), ...(pr || o.rest.length ? [''] : []), ...(pr ? [`السعر الثابت: ${pr} (قبل التوصيل)`] : []), ...(o.rest.length ? [`نتفق على سعر: ${o.rest.join('، ')}`] : [])].join('\n');
    const list = el('dl'); dl(list, all);
    const sum = el('p', { className: 'sum' }, pr || 'السعر بالاتفاق', el('small', { textContent: pr ? `${o.rest.length ? `يضاف لها: ${o.rest.join('، ')}. ` : ''}التوصيل يُحدد حسب الموقع.` : 'حسب العدد والموقع والتفاصيل.' }));
    const ok = el('p', { className: 'okay', hidden: true, role: 'status', textContent: `فتحنا لك الواتساب وطلبك مكتوب. اضغط إرسال هناك عشان يوصلنا طلبك رقم ${o.ref}.` });
    // الطلب يروح من جوال العميل للواتساب مباشرة، والموقع ما يستقبله ولا يحفظه
    const send = el('a', { className: 'btn', textContent: 'إرسال الطلب عبر واتساب', href: `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener' });
    send.addEventListener('click', () => { ok.hidden = false; });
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
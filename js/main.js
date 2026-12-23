// Güldeniz Bektaş, portfolyo. Her bölümün hareketi kendi fonksiyonunda.
const hareketAz = matchMedia('(prefers-reduced-motion: reduce)');

// Açılış bir kez oynar; hareket tercihi sonradan değişirse perde geri gelmesin
hareketAz.addEventListener('change', () => document.documentElement.classList.remove('acilis'));

// 1. Menü: aşağı kaydırınca gizlenir, yukarı kaydırınca ve sayfa sonunda gelir
function menu() {
  const el = document.getElementById('menu');
  if (!el || !document.querySelector('.karsilama')) return;
  let once = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, son = y + innerHeight >= document.documentElement.scrollHeight - 40;
    if (Math.abs(y - once) < 6 && !son) return;
    el.classList.toggle('menu--gizli', y > once && y > 120 && !son && !hareketAz.matches);
    once = y;
  }, { passive: true });
}

// 2. Karşılama: kartlar elips üzerinde saat yönünde çok yavaş döner
function yorunge() {
  const kok = document.querySelector('.yorunge');
  if (!kok || !kok.animate) return;
  const TUR = 90000, ADIM = 180, bolum = kok.parentElement;
  const kartlar = [...kok.querySelectorAll('.kart')];
  let anims = [], onKare = 0, gorunur = true, ustunde = null, odakta = null, kaydir = 0;
  const mod1 = (n) => ((n % 1) + 1) % 1;
  const olcek = (t) => .5 + (Math.sin(t) * .78 + Math.cos(t) * .3 + .84) / 1.68 * .5;

  // Yolu eşit süreli karelere böler. Büyük duran kartlara daha çok yer düşer, ekran dışı hızlı geçilir.
  function yol() {
    const s = getComputedStyle(kok), rx = parseFloat(s.getPropertyValue('--rx')), ry = parseFloat(s.getPropertyValue('--ry'));
    const yari = bolum.clientWidth / 2 + kartlar[1].offsetWidth * .4, N = 1440, top = [0];
    const aci = (i) => -Math.PI / 2 + i / N * 2 * Math.PI;
    for (let i = 0; i < N; i++) {
      const t = aci(i + .5), dis = Math.min(1, Math.max(0, (Math.abs(Math.cos(t)) * rx - yari) / 30));
      top.push(top[i] + Math.hypot(Math.sin(t) * rx, Math.cos(t) * ry) / olcek(t) * (1 - .7 * dis));
    }
    const kareler = [];
    for (let k = 0, i = 0; k <= ADIM; k++) {
      const hedef = k / ADIM * top[N];
      while (i < N - 1 && top[i + 1] < hedef) i++;
      const t = aci(i + (hedef - top[i]) / (top[i + 1] - top[i]));
      kareler.push({ x: Math.cos(t) * rx, y: Math.sin(t) * ry, o: olcek(t) });
    }
    onKare = kareler.reduce((e, p, k) => (p.y > kareler[e].y ? k : e), 0) / ADIM;
    return kareler;
  }

  const zaman = () => (anims[0] ? anims[0].currentTime || 0 : 0);
  const zamanla = (z) => anims.forEach((a) => { a.currentTime = z; });

  function kur() {
    const z = zaman(), kareler = yol();
    anims.forEach((a) => a.cancel());
    anims = kartlar.map((el, i) => {
      const e = el.style.getPropertyValue('--e');
      const a = el.animate(
        kareler.map((p) => ({ transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) translateY(-50%) rotate(${e}) scale(${p.o.toFixed(4)})` })),
        { duration: TUR, iterations: Infinity, delay: -TUR * i / kartlar.length }
      );
      a.pause();
      return a;
    });
    zamanla(z);
    durum();
  }

  function durum() {
    const don = gorunur && !document.hidden && !ustunde && !odakta && !hareketAz.matches;
    const z = zaman();
    anims.forEach((a) => (don ? a.play() : a.pause()));
    if (!don) zamanla(z);
  }

  // Kartı okunaklı boya getirir; ekrandan, menüden ve ortadaki yazıdan taşırmaz
  function buyut(el) {
    const m = new DOMMatrix(getComputedStyle(el).transform), o = Math.hypot(m.a, m.b);
    const b = bolum.getBoundingClientRect(), r = el.getBoundingClientRect();
    const y1 = bolum.querySelector('.dev-ad').getBoundingClientRect(), y2 = bolum.querySelector('.karsilama__cumle').getBoundingClientRect();
    const yazi = { left: Math.min(y1.left, y2.left), right: Math.max(y1.right, y2.right), top: y1.top, bottom: y2.bottom }, ad = el.querySelector('.kart__ad');
    const cx = (r.left + r.right) / 2 - b.left, cy = (r.top + r.bottom) / 2 - b.top;
    const en = el.offsetWidth, boy = el.offsetHeight, adEn = ad ? Math.max(en, ad.offsetWidth) : en, adBoy = ad ? ad.offsetHeight : 0;
    let son = Math.max(1.12, o * 1.12) * (el.classList.contains('kart--reels') ? 1.45 : 1), ust = 84, alt = b.height - 10;
    if (cx + adEn * son > yazi.left - b.left && cx - en * son / 2 < yazi.right - b.left) {
      const yTavan = yazi.top - b.top - 12, yTaban = yazi.bottom - b.top + 8;
      if (cy < yTavan) alt = yTavan; else if (cy > yTaban) ust = yTaban;
    }
    son = Math.max(o, Math.min(son, (alt - ust) / (boy + adBoy)));
    const x = Math.max(10 + en * son / 2, Math.min(b.width - 10 - (adEn - en / 2) * son, cx)) - cx;
    const y = Math.max(ust + boy * son / 2, Math.min(alt - (boy / 2 + adBoy) * son, cy)) - cy;
    el.style.setProperty('--b', (son / o).toFixed(3));
    el.style.setProperty('--x', (x / o).toFixed(1) + 'px');
    el.style.setProperty('--y', (y / o).toFixed(1) + 'px');
  }

  // Klavyeyle seçilen kart ekran dışındaysa yörünge onu öne getirir
  function oneGetir(el) {
    const r = el.getBoundingClientRect(), orta = (r.left + r.right) / 2;
    if (orta > 30 && orta < innerWidth - 30) return buyut(el);
    let fark = mod1(onKare - (zaman() / TUR + kartlar.indexOf(el) / kartlar.length));
    if (fark > .5) fark -= 1;
    const z = mod1(zaman() / TUR) * TUR + TUR, t0 = performance.now(), sure = hareketAz.matches ? 1 : 600;
    (function kare(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / sure));
      zamanla(z + fark * TUR * (1 - (1 - p) ** 3));
      if (p < 1) kaydir = requestAnimationFrame(kare); else buyut(el);
    })(t0);
  }

  kartlar.forEach((el) => {
    el.addEventListener('pointerenter', (o) => {
      if (o.pointerType === 'touch') return;
      ustunde = el; durum(); buyut(el);
    });
    el.addEventListener('pointerleave', () => { if (ustunde === el) { ustunde = null; durum(); } });
    el.addEventListener('focus', () => {
      if (!el.matches(':focus-visible')) return;
      cancelAnimationFrame(kaydir); odakta = el; durum(); oneGetir(el);
    });
    el.addEventListener('blur', () => { if (odakta === el) { cancelAnimationFrame(kaydir); odakta = null; durum(); } });
  });

  new IntersectionObserver(([g]) => { gorunur = g.isIntersecting; durum(); }).observe(bolum);
  document.addEventListener('visibilitychange', durum);
  hareketAz.addEventListener('change', durum);
  let en = 0, boy = 0;
  new ResizeObserver(() => {
    if (bolum.clientWidth === en && bolum.clientHeight === boy) return;
    en = bolum.clientWidth; boy = bolum.clientHeight;
    kur();
  }).observe(bolum);
}

// 2. Karşılama: marka yazısının kenarı 9-14 saniyede bir, üç kare boyunca titrer
function titreme() {
  const ad = document.querySelector('.dev-ad');
  if (!ad) return;
  let gorunur = false;
  new IntersectionObserver(([g]) => { gorunur = g.isIntersecting; }).observe(ad);
  const bekle = (ms) => new Promise((t) => setTimeout(t, ms));
  (async () => {
    for (;;) {
      await bekle(9000 + Math.random() * 5000);
      if (!gorunur || document.hidden || hareketAz.matches) continue;
      for (const k of ['1', '2', '1']) { ad.dataset.titre = k; await bekle(90); }
      delete ad.dataset.titre;
    }
  })();
}

// 4. Ne üretiyorum: kelime seçilince çizgi öteki şekle akar, konular yer değiştirir
function uretim() {
  const bolum = document.querySelector('.uretim');
  if (!bolum) return;
  const govde = bolum.querySelector('.uretim__govde'), kelimeler = [...govde.querySelectorAll('[data-kelime]')];
  const svg = govde.querySelector('.sekil'), yol = svg.querySelector('.sekil__yol');
  const N = 260, SURE = 950, GECIKME = .32; // çizginin sonu, başından biraz geç yola çıkar
  const sekiller = {};
  for (const [ad, d] of Object.entries({ yazi: yol.getAttribute('d'), video: yol.dataset.video, kod: yol.dataset.kod })) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    const boy = p.getTotalLength();
    sekiller[ad] = { d, n: Array.from({ length: N + 1 }, (_, i) => { const q = p.getPointAtLength(boy * i / N); return [q.x, q.y]; }) };
  }
  let simdi = sekiller.yazi.n, kare = 0, gorunur = false;
  const yumusa = (p) => (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);

  function donustur(ad) {
    const hedef = sekiller[ad], bas = simdi;
    cancelAnimationFrame(kare);
    const bitir = () => { simdi = hedef.n; yol.setAttribute('d', hedef.d); svg.classList.add('sekil--acik'); };
    if (hareketAz.matches || !gorunur) return bitir();
    svg.classList.remove('sekil--acik');
    let t0 = 0;
    kare = requestAnimationFrame(function ciz(t) {
      t0 = t0 || t;
      const p = (t - t0) / SURE;
      if (p >= 1) return bitir();
      simdi = bas.map(([x, y], i) => {
        const o = yumusa(Math.min(1, Math.max(0, (p - GECIKME * i / N) / (1 - GECIKME))));
        return [x + (hedef.n[i][0] - x) * o, y + (hedef.n[i][1] - y) * o];
      });
      // Yolun ortasında toparlanıp yeni şekle açılır
      const k = 1 - .42 * Math.sin(Math.PI * p);
      yol.setAttribute('d', 'M' + simdi.map(([a, b]) => [240 + (a - 240) * k, 200 + (b - 200) * k]).map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L'));
      kare = requestAnimationFrame(ciz);
    });
  }

  function sec(ad) {
    if (govde.dataset.secili === ad) return;
    govde.dataset.secili = ad;
    bolum.querySelector('.ornekler').dataset.secili = ad;
    kelimeler.forEach((li) => li.querySelector('button').setAttribute('aria-pressed', String(li.dataset.kelime === ad)));
    donustur(ad);
  }
  kelimeler.forEach((li) => {
    const b = li.querySelector('button'), git = () => sec(li.dataset.kelime);
    // Parmakla kaydırırken yanlışlıkla seçilmesin; dokunmayı click karşılar
    // Kısa bekleme: örneklere inerken üzerinden geçilen kelime seçilmesin
    let bekle = 0;
    b.addEventListener('pointerenter', (o) => { if (o.pointerType !== 'touch') bekle = setTimeout(git, 130); });
    b.addEventListener('pointerleave', () => clearTimeout(bekle));
    b.addEventListener('focus', git);
    b.addEventListener('click', git);
  });

  new IntersectionObserver(([g]) => {
    gorunur = g.isIntersecting;
    bolum.classList.toggle('canli', gorunur);
  }).observe(bolum);
  // Bir kez: alt çizgi çizilir, çizim ekrana girince hacim kazanır
  const birKez = new IntersectionObserver((gler) => gler.forEach((g) => {
    if (!g.isIntersecting) return;
    g.target.classList.add(g.target === svg ? 'sekil--acik' : 'altcizgi--ciz');
    birKez.unobserve(g.target);
  }), { threshold: .6 });
  birKez.observe(svg);
  birKez.observe(bolum.querySelector('.altcizgi'));
}

// 5. Tell Me About AI: hatlar bir kez çizilir, sonra trenler istasyonlarda durarak gidip gelir
function metro() {
  const bolum = document.querySelector('.tmaa');
  if (!bolum || !window.IntersectionObserver) return;
  const harita = bolum.querySelector('.tmaa__harita'), sahne = bolum.querySelector('.metro-sahne'), svg = bolum.querySelector('.metro');
  const CIZIM = 1.9, ARA = .2, VAGON = 14, BOY = 3 * VAGON + 6, UZAK = 50.5;
  const PEMBE = '#FFBBD8', YESIL = '#3FA574', KOYU = '#0A2A1D';
  const daireler = [...svg.querySelectorAll('circle')].map((el) => ({
    el, x: +el.getAttribute('cx'), y: +el.getAttribute('cy'), aktarma: !!el.closest('.aktarmalar'), tren: null,
  }));
  const adlar = [...bolum.querySelectorAll('.hat-adi')].map((el) => ({ el, x: +el.style.getPropertyValue('--x'), y: +el.style.getPropertyValue('--y') }));
  const katman = document.createElementNS(svg.namespaceURI, 'g');
  svg.append(katman);

  const hatlar = [...svg.querySelectorAll('.hat')].map((el, i) => {
    const boy = el.getTotalLength(), renk = el.getAttribute('stroke'), noktalar = [];
    for (let s = 0; s <= boy; s += 2) { const p = el.getPointAtLength(s); noktalar.push([p.x, p.y, s]); }
    // Hattın üzerindeki duraklar, çizimdeki konumlarından bulunur
    const duraklar = [];
    for (const d of daireler) {
      let en = d.aktarma ? 9 : 4, yer = -1; // virajdaki hat aktarmanın ortasından değil, birkaç birim yanından geçer
      for (const [x, y, s] of noktalar) { const u = Math.hypot(x - d.x, y - d.y); if (u < en) { en = u; yer = s; } }
      if (yer >= 0) duraklar.push({ d, s: yer });
    }
    duraklar.sort((a, b) => a.s - b.s);
    const [bx, by] = noktalar[0];
    const ad = adlar.reduce((e, a) => (Math.hypot(a.x - bx, a.y - by) < Math.hypot(e.x - bx, e.y - by) ? a : e));

    // Tren, hattın kendi yolunun kısa bir parçasıdır; böylece virajda kendiliğinden kıvrılır
    const tren = document.createElementNS(svg.namespaceURI, 'g'), P = boy + 200;
    const pembeHat = el.matches('.hat--pembe, .hat--koyu-pembe, .hat--acik');
    tren.setAttribute('class', 'tren');
    tren.style.opacity = 0;
    const parca = (stroke, kalin, desen) => {
      const p = document.createElementNS(svg.namespaceURI, 'path');
      for (const [k, v] of Object.entries({ d: el.getAttribute('d'), stroke, 'stroke-width': kalin, 'stroke-dasharray': desen })) p.setAttribute(k, v);
      tren.append(p);
      return p;
    };
    const parcalar = [
      parca(KOYU, 25, `${BOY + 8} ${P - BOY - 8}`),
      parca(pembeHat ? YESIL : PEMBE, 16, `${VAGON} 3 ${VAGON} 3 ${VAGON} ${P - BOY}`),
    ];
    katman.append(tren);
    const koy = (s) => parcalar.forEach((p, k) => p.setAttribute('stroke-dashoffset', (P - s + BOY / 2 + (k ? 0 : 4)).toFixed(2)));
    const sinirla = (s) => Math.max(BOY / 2, Math.min(boy - BOY / 2, s));
    return { el, boy, renk, noktalar, duraklar, ad, tren, koy, sinirla, bas: i * ARA, bitti: false, i: 0, yon: 1, gidiyor: false, t: 0, sure: .5, s: 0, istek: null };
  });

  // Hattın başka bir hatta UZAK birimden fazla yaklaştığı parçaları aktarmaların bölgesidir; orada aynı anda
  // tek tren bulunur. Tren yalnızca aktarmanın kendisinde ya da bölgelerin dışındaki duraklarda durur, ötekilerden geçer.
  for (const h of hatlar) {
    const yakin = h.noktalar.map(([x, y]) => hatlar.some((o) => o !== h && o.noktalar.some(([u, v], k) => k % 2 === 0 && (u - x) ** 2 + (v - y) ** 2 < UZAK * UZAK)));
    const sira = (s) => Math.min(yakin.length - 1, Math.round(s / 2));
    h.bolgeler = h.duraklar.filter(({ d }) => d.aktarma).map(({ d, s }) => {
      let a = sira(s), b = a;
      while (a > 0 && yakin[a - 1]) a--;
      while (b < yakin.length - 1 && yakin[b + 1]) b++;
      return { d, bas: a * 2, son: b * 2 };
    });
    h.seferler = h.duraklar.filter(({ d, s }) => d.aktarma || !yakin[sira(h.sinirla(s))]);
    h.gecilen = h.duraklar.filter((u) => !h.seferler.includes(u));
  }

  function parla(h, { d }) {
    if (!d.el.animate) return;
    d.el.animate([{ fill: h.renk, strokeWidth: d.aktarma ? 12 : 13, transform: d.aktarma ? 'scale(1.3)' : 'scale(1.5)' }, {}], { duration: 2000, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
  const yumusa = (p) => (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);

  function tamamla(h) {
    h.bitti = true;
    h.el.removeAttribute('stroke-dasharray'); h.el.removeAttribute('stroke-dashoffset');
    h.duraklar.forEach(({ d }) => d.el.classList.remove('bekle'));
    h.ad.el.classList.remove('bekle');
    h.s = h.sinirla(h.seferler[0].s);
    h.koy(h.s);
    h.tren.style.opacity = 1;
  }
  function ciz(h) {
    const p = Math.min(1, Math.max(0, (gecen - h.bas) / CIZIM));
    if (!p) return;
    const uc = yumusa(p) * h.boy;
    h.el.setAttribute('stroke-dashoffset', (h.boy - uc).toFixed(1));
    h.ad.el.classList.remove('bekle');
    for (const { d, s } of h.duraklar) if (s <= uc) d.el.classList.remove('bekle');
    if (p === 1) tamamla(h);
  }
  // Bir sonraki güvenli durağa kadar olan aktarmaların hepsi birden ayrılır; biri doluysa tren hiçbirini tutmadan
  // olduğu yerde bekler, böylece trenler birbirini kilitlemez. Önce bekleyen önce geçer.
  let sayac = 0;
  function yolAcik(h) {
    const liste = [];
    for (let k = h.i + h.yon; h.seferler[k] && h.seferler[k].d.aktarma; k += h.yon) if (h.seferler[k].d.tren !== h) liste.push(h.seferler[k].d);
    if (liste.length) {
      h.istek = h.istek || { liste, sira: ++sayac };
      const oncelikli = hatlar.some((o) => o !== h && o.istek && o.istek.sira < h.istek.sira && o.istek.liste.some((d) => liste.includes(d)));
      if (oncelikli || liste.some((d) => d.tren)) return false;
      liste.forEach((d) => { d.tren = h; });
    }
    h.istek = null;
    return true;
  }
  function ilerlet(h, dt) {
    h.t += dt;
    const bu = h.seferler[h.i];
    if (!h.gidiyor) {
      if (h.t < h.sure) return;
      if (!h.seferler[h.i + h.yon]) h.yon *= -1;
      if (!yolAcik(h)) return;
      const sonraki = h.seferler[h.i + h.yon];
      h.gidiyor = true; h.t = 0; h.sure = .9 + Math.abs(sonraki.s - bu.s) / 60;
      return;
    }
    const sonraki = h.seferler[h.i + h.yon], p = Math.min(1, h.t / h.sure);
    const o = p * p * (3 - 2 * p), a = h.sinirla(bu.s), b = h.sinirla(sonraki.s);
    const eski = h.s;
    h.s = a + (b - a) * o;
    h.koy(h.s);
    for (const u of h.gecilen) if ((eski - u.s) * (h.s - u.s) < 0) parla(h, u);
    // Aktarma, tren bölgesinden çıkınca boşalır
    for (const g of h.bolgeler) if (g.d.tren === h && (h.yon > 0 ? h.s > g.son : h.s < g.bas)) g.d.tren = null;
    if (p < 1) return;
    h.i += h.yon; h.gidiyor = false; h.t = 0;
    h.sure = !h.seferler[h.i + h.yon] ? 1.8 : sonraki.d.aktarma ? 1.2 : .5;
    parla(h, sonraki);
  }

  let gecen = 0, salinim = 0, basladi = false, gorunur = false, kare = 0, onceki = 0;
  const fare = { x: 0, y: 0, hx: 0, hy: 0 };
  function dongu(t) {
    const dt = Math.min(.05, onceki ? (t - onceki) / 1000 : 0);
    onceki = t;
    if (basladi) gecen += dt;
    salinim += dt;
    for (const h of hatlar) if (h.bitti) ilerlet(h, dt); else if (basladi) ciz(h);
    const k = 1 - Math.exp(-dt * 2.6);
    fare.x += (fare.hx - fare.x) * k; fare.y += (fare.hy - fare.y) * k;
    const ry = Math.sin(salinim * .3) * 9 + fare.x * 6, rx = Math.sin(salinim * .21) * 6 - fare.y * 5;
    sahne.style.transform = `perspective(1100px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
    sahne.style.setProperty('--dx', (ry * .45).toFixed(2) + 'px');
    sahne.style.setProperty('--dy', (rx * -.45).toFixed(2) + 'px');
    kare = requestAnimationFrame(dongu);
  }
  function durum() {
    cancelAnimationFrame(kare);
    onceki = 0;
    const az = hareketAz.matches;
    katman.style.display = az ? 'none' : '';
    if (az) { hatlar.forEach((h) => { if (!h.bitti) tamamla(h); }); sahne.removeAttribute('style'); return; }
    if (gorunur && !document.hidden) kare = requestAnimationFrame(dongu);
  }

  if (!hareketAz.matches) {
    hatlar.forEach((h) => { h.el.setAttribute('stroke-dasharray', `${h.boy} ${h.boy + 60}`); h.el.setAttribute('stroke-dashoffset', h.boy + 12); });
    [...daireler, ...adlar].forEach(({ el }) => el.classList.add('bekle'));
  }
  bolum.addEventListener('pointermove', (o) => {
    if (o.pointerType !== 'mouse') return;
    const r = bolum.getBoundingClientRect();
    fare.hx = (o.clientX - r.left) / r.width * 2 - 1; fare.hy = (o.clientY - r.top) / r.height * 2 - 1;
  });
  bolum.addEventListener('pointerleave', () => { fare.hx = fare.hy = 0; });
  new IntersectionObserver((gler) => {
    const g = gler[gler.length - 1];
    if (g.intersectionRatio >= .35) basladi = true;
    if (g.isIntersecting !== gorunur) { gorunur = g.isIntersecting; durum(); }
  }, { threshold: [0, .35] }).observe(harita);
  document.addEventListener('visibilitychange', durum);
  hareketAz.addEventListener('change', durum);
  durum();
}

// 6. Projeler: bölüm ekrana sabitlenir, kartlar 3B bir yay üzerinde sağ arkadan gelip sol öne çıkar.
// Kaydırma tarayıcınındır; burada yalnızca konumu okunur.
function projeler() {
  const bolum = document.querySelector('.projeler');
  if (!bolum || !window.IntersectionObserver || !window.ResizeObserver || !CSS.supports('overflow', 'clip')) return;
  const yol = bolum.querySelector('.projeler__yol'), sahne = bolum.querySelector('.projeler__sahne');
  const galeri = bolum.querySelector('.galeri'), bas = bolum.querySelector('.projeler__bas'), alt = bolum.querySelector('.projeler__alt');
  const no = bolum.querySelector('.sayac__no'), dolu = bolum.querySelector('.sayac__dolu');
  const cizimler = [...bolum.querySelectorAll('.ara-cizim')].map((el) => ({ el, ara: +el.dataset.ara, yollar: [...el.querySelectorAll('.acan')] }));
  // Ekran yüksekliği cinsinden: ilk kartın bekleyişi, iş başına kaydırma, son kartın bekleyişi
  const BAS = .2, ARA = .9, SON = .3, DILIM = 16;
  // Yazı kartın altına sığmayacak kadar küçük ekranda durağan ızgara kalır
  const uygun = matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference), (min-width: 340px) and (min-height: 530px) and (prefers-reduced-motion: no-preference)');
  const sinir = (n, a, b) => Math.min(b, Math.max(a, n));
  const gecis = (n, a, b) => { const p = sinir((n - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };

  const kartlar = [...galeri.querySelectorAll('.proje')].map((el) => ({ el, id: el.id, yazilar: [...el.querySelectorAll('.proje__ust, .proje > p')], dilimler: [], isaret: null }));
  const N = kartlar.length;
  let acik = false, gorunur = false, W = 0, H = 0, w = 0, h = 0, dik = 0, cikma = 0;
  const baslik = bas.querySelector('.baslik');
  let yan = null;                                                      // alçak ekranda kartın solunda duran başlığın kenarları
  let ham = 0, sapma = 0, simdi = 0, kare = 0, onceki = 0, sonKaydirma = 0;

  const yer = (i) => (i ? BAS + ARA * i : 0) * H;                       // i. kartın ortada durduğu kaydırma
  const yolUst = () => yol.getBoundingClientRect().top + scrollY;
  // Kaydırma -> ilerleme (0..N-1). Her kartın çevresinde kısa bir düzlük var, okunacak kadar durur.
  function oku() {
    const g = sinir((-yol.getBoundingClientRect().top / H - BAS) / ARA, 0, N - 1), i = Math.min(N - 2, Math.floor(g));
    return i + gecis(g - i, .08, .92);
  }

  // p: 1 sağda bekliyor, 0 ortada, -1 sol önden çıkmış
  function kartiKoy(k, p) {
    const uzak = p > 1.75 || p < -1.02;
    if (uzak && k.gizli) return;
    k.gizli = uzak;
    k.el.style.visibility = '';
    k.kutu.style.visibility = uzak ? 'hidden' : '';
    k.sol = k.sag = null;
    k.el.classList.toggle('proje--etkin', Math.abs(p) < .3);
    const yaziOp = p > 0 ? 1 - gecis(p, .14, .5) : 1 - gecis(-p, .1, .4);
    for (const y of k.yazilar) y.style.opacity = yaziOp.toFixed(3);
    if (uzak) return;
    k.kutu.style.opacity = (1 - gecis(p, 1.1, 1.7)).toFixed(3);

    const D = 1.7 * w, a = Math.abs(p), duz = a < .0006;
    const b1 = Math.min(p, 1), ileri = Math.max(0, p - 1);
    const beta = (p > 0 ? -32 * b1 - 4 * ileri : 42 * a) * Math.PI / 180;
    const gama = (p > 0 ? 4.5 * b1 : -8 * a) * Math.PI / 180;
    const z = p > 0 ? -.42 * w * b1 - .5 * w * ileri : .36 * w * a;
    const o = 1 / (1 - z / D);                                           // perspektifin büyütmesi
    const e = 1 - (1 - Math.min(1, a)) ** 1.5;
    const ex = p > 0 ? Math.max(.72 * w, W / 2 - .06 * w) * e + .12 * w * ileri : -(W * .52 + .82 * w) * e;
    const ey = (p > 0 ? -cikma * (e + ileri * .3) : (.1 + .3 * dik) * w * a);
    const tx = ex / o, ty = ey / o;
    const cb = Math.cos(beta), sb = Math.sin(beta), cg = Math.cos(gama), sg = Math.sin(gama);
    const matris = (xx, xy, xz, qx, qy, qz) => {
      const nx = qx * cb + qz * sb, sut = (x, y, zz, t) => `${x.toFixed(5)},${y.toFixed(5)},${zz.toFixed(5)},${t.toFixed(8)}`;
      const X = [cb * cg * xx - sg * xy + sb * cg * xz, cb * sg * xx + cg * xy + sb * sg * xz, -sb * xx + cb * xz];
      const Z = [sb * cg, sb * sg, cb];
      const T = [nx * cg - qy * sg + tx, nx * sg + qy * cg + ty, -qx * sb + qz * cb + z];
      return `matrix3d(${sut(X[0], X[1], X[2], -X[2] / D)},${sut(-sg, cg, 0, 0)},${sut(Z[0], Z[1], Z[2], -Z[2] / D)},${sut(T[0], T[1], T[2], 1 - T[2] / D)})`;
    };

    const yuzey = duz ? 'none' : matris(1, 0, 0, 0, 0, 0);
    for (const y of k.yazilar) y.style.transform = yuzey;

    // Bükülme: ortada düz, yolda kavisli; gelirken kenarlar geride, çıkarken önde
    const buk = Math.sign(p) * gecis(a, 0, .55) * w, dw = w / DILIM;
    const nokta = (i) => { const u = 2 * i / DILIM - 1, kv = 1 - u * u; return [u * w / 2, -.022 * buk * kv, .13 * buk * (kv - .5)]; };
    let n0 = nokta(0);
    k.dilimler.forEach((d, i) => {
      if (duz) { d.style.transform = `translate(${-w / 2 + i * dw}px, ${-h / 2}px)`; return; }
      const n1 = nokta(i + 1), xy = (n1[1] - n0[1]) / dw;
      d.style.transform = matris((n1[0] - n0[0]) / dw, xy, (n1[2] - n0[2]) / dw, n0[0], n0[1] - h / 2, n0[2]);
      n0 = n1;
    });
    // Ekrandaki sol ve sağ kenar; kalem çizimi iki kartın arasına bunlarla yerleşir
    const kenar = (qx) => (qx * cb * cg + tx) / (1 - (z - qx * sb) / D);
    k.sol = kenar(-w / 2); k.sag = kenar(w / 2); k.y = ey;
  }

  function ciz() {
    const t = simdi;
    kartlar.forEach((k, i) => kartiKoy(k, i - t));
    for (const c of cizimler) {
      const f = t - c.ara, var_ = f > .1 && f < .95, onc = kartlar[c.ara], son = kartlar[c.ara + 1];
      if (!var_) { c.el.style.opacity = 0; continue; }
      const sag = onc.sag === null ? -W / 2 - .3 * w : onc.sag, x = (sag + son.sol) / 2;
      const y = dik ? sinir((onc.sag === null ? .4 * w : onc.y) * .5 + son.y * .5, -.1 * w, .2 * w) : 0;
      c.el.style.opacity = (gecis(f, .1, .16) * (dik ? 1 - gecis(f, .56, .74) : 1 - gecis(f, .74, .94))).toFixed(3);
      c.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((.5 - f) * 22).toFixed(2)}deg)`;
      c.yollar.forEach((p, i) => {
        const n = c.yollar.length, bas0 = .1 + i * .26 / n;
        p.style.strokeDashoffset = (1.03 * (1 - gecis(f, bas0, bas0 + .28))).toFixed(4);
      });
    }
    // Sola çıkan kart yandaki başlığa yaklaşınca başlık söner, kart geçince geri gelir
    if (yan) {
      let op = 1;
      for (const k of kartlar) if (k.sol !== null) op = Math.min(op, Math.max(gecis(k.sol, yan.sag, yan.sag + yan.pay), 1 - gecis(k.sag, yan.sol - 40, yan.sol)));
      baslik.style.opacity = op.toFixed(3);
    }
    const s = Math.round(t), yazi = String(s + 1).padStart(2, '0');
    if (no.textContent !== yazi) no.textContent = yazi;
    dolu.style.strokeDashoffset = (1.02 * (1 - (t + 1) / N)).toFixed(4);
    bolum.classList.toggle('projeler--son', t > N - 1.4);
  }

  // Görünen konum kaydırmayı ağır ağır izler. Kaydırma durunca en yakın karta oturur: sayfa kaymaz,
  // yalnızca görüntü "sapma" kadar öteye geçer; kaydırma sürünce sapma geri tüketilir.
  function dongu(t) {
    const dt = Math.min(.05, onceki ? (t - onceki) / 1000 : .016);
    onceki = t;
    const bosta = t - sonKaydirma > 260;
    if (bosta) sapma = Math.round(ham + sapma) - ham;
    const hedef = ham + sapma;
    simdi += (hedef - simdi) * (1 - Math.exp(-dt * (bosta ? 4 : 6)));
    const bitti = bosta && Math.abs(hedef - simdi) < .0005;
    if (bitti) simdi = hedef;
    ciz();
    kare = bitti ? 0 : requestAnimationFrame(dongu);
  }
  function uyan() {
    if (!acik || !gorunur || document.hidden || kare) return;
    onceki = 0;
    kare = requestAnimationFrame(dongu);
  }
  function dur() { cancelAnimationFrame(kare); kare = 0; }
  // Bölüm ekranda değilken geçiş oynatmadan doğru karta geçer
  function atla() { ham = oku(); sapma = Math.round(ham) - ham; simdi = Math.round(ham); ciz(); }

  function kaydi() {
    if (!acik || !gorunur) return;
    const yeni = oku(), fark = yeni - ham;
    ham = yeni;
    sapma -= Math.sign(sapma) * Math.min(Math.abs(sapma), Math.abs(fark));
    sonKaydirma = performance.now();
    uyan();
  }

  // Kart, yazısıyla birlikte ekrana sığacak en büyük boyu alır
  function olc() {
    if (!acik) return;
    W = sahne.clientWidth; H = sahne.clientHeight;
    dik = W < 700 ? 1 : 0;
    const s = sahne.getBoundingClientRect().top;
    const bk = baslik.getBoundingClientRect(), yanda = getComputedStyle(baslik).position === 'absolute';
    const ust = yanda ? 82 : bk.bottom - s + (dik ? 20 : 14);           // 82: sabit menünün altı
    const yer0 = alt.getBoundingClientRect().top - s - 12 - ust;
    let enBuyuk = W < 700 ? W - 36 : Math.min(W * (W < 900 ? .76 : .62), 1300);
    if (yanda) enBuyuk = Math.min(enBuyuk, W - 2 * (bk.right + 24));
    let yazi = 0;
    w = enBuyuk;
    for (let i = 0; i < 4; i++) {
      w = Math.max(208, Math.floor(w / DILIM) * DILIM);
      galeri.style.setProperty('--kw', w + 'px');
      yazi = Math.max(...kartlar.map((k) => k.el.offsetHeight - k.img.offsetHeight));
      const sigan = (yer0 - yazi) * 16 / 9;
      if (sigan >= w) break;
      w = sigan;
    }
    h = w * 9 / 16;
    // Kenarlar sahnenin ortasına göre; sönme payı duran kartla başlık arasındaki boşluğu aşmaz
    yan = yanda ? { sol: bk.left - W / 2, sag: bk.right - W / 2, pay: Math.min(90, (W - w) / 2 - bk.right) } : null;
    if (!yan) baslik.style.opacity = '';
    galeri.style.setProperty('--kh', h + 'px');
    const pay = Math.max(0, yer0 - yazi - h) * (dik ? .42 : .5);
    galeri.style.setProperty('--ky', Math.round(ust + pay) + 'px');
    // Bekleyen kart yukarıda durur; dar ekranda başlık satırına değmeyecek kadar
    cikma = dik ? Math.min(.28 * w, pay) : .12 * w;
    cizimler.forEach((c) => { c.el.style.top = Math.round(ust + Math.max(0, yer0 - yazi - h) / 2 + h / 2) + 'px'; });
    const dw = w / DILIM;
    for (const k of kartlar) {
      k.gizli = false;
      // Komşu dilimler bir piksel üst üste biner, arada ince çizgi kalmaz
      k.dilimler.forEach((d, i) => { d.style.width = dw + (i < DILIM - 1 ? 1 : 0) + 'px'; d.style.backgroundPositionX = -i * dw + 'px'; });
      for (const y of k.yazilar) y.style.transformOrigin = `${w / 2 - y.offsetLeft}px ${h / 2 - y.offsetTop}px`;
    }
    kartlar.forEach((k, i) => { k.isaret.style.top = yer(i) + 'px'; });
    ham = oku();
    ciz();
  }

  function ac() {
    acik = true;
    bolum.classList.add('projeler--3b');
    yol.style.setProperty('--ekran', 1 + BAS + ARA * (N - 1) + SON);
    kartlar.forEach((k, i) => {
      const link = k.el.querySelector('.proje__link');
      k.img = link.querySelector('img');
      k.kutu = document.createElement('span');
      k.kutu.className = 'dilimler';
      k.dilimler = Array.from({ length: DILIM }, () => {
        const d = document.createElement('i');
        d.style.backgroundImage = `url("${k.img.getAttribute('src')}")`;
        k.kutu.append(d);
        return d;
      });
      link.prepend(k.kutu);
      k.el.style.zIndex = N - i;
      k.yazilar.forEach((y) => { y.dataset.yazi = ''; });
      // Bağlantı adresi (#proje-...) kartın kaydırma yolundaki yerine taşınır; tarayıcı oraya kendisi gider
      k.isaret = document.createElement('span');
      k.isaret.style.cssText = 'position:absolute;left:0;width:1px;height:1px;pointer-events:none';
      k.el.removeAttribute('id');
      k.isaret.id = k.id;
      yol.prepend(k.isaret);
    });
    yol.style.position = 'relative';
    olc();
    atla();
  }
  function kapat() {
    acik = false;
    dur();
    bolum.classList.remove('projeler--3b', 'projeler--son');
    yan = null; baslik.style.opacity = '';
    yol.removeAttribute('style'); galeri.removeAttribute('style');
    kartlar.forEach((k) => {
      k.kutu.remove(); k.isaret.remove();
      k.el.id = k.id; k.el.removeAttribute('style'); k.el.classList.remove('proje--etkin');
      k.yazilar.forEach((y) => { y.removeAttribute('style'); delete y.dataset.yazi; });
    });
    cizimler.forEach((c) => c.el.removeAttribute('style'));
  }
  // Görünüm değişince okunan yer kaybolmasın
  function durum() {
    if (uygun.matches === acik) return;
    const r = bolum.getBoundingClientRect(), icinde = r.top < innerHeight / 2 && r.bottom > innerHeight / 2, sonra = r.bottom <= innerHeight / 2;
    const y0 = scrollY, sira = Math.round(simdi);
    if (uygun.matches) ac(); else kapat();
    if (icinde) document.getElementById(kartlar[sira].id).scrollIntoView({ behavior: 'instant' });
    else if (sonra) scrollTo({ top: y0 + bolum.offsetHeight - r.height, behavior: 'instant' });
  }

  addEventListener('scroll', kaydi, { passive: true });
  new IntersectionObserver((g) => {
    gorunur = g[g.length - 1].isIntersecting;
    if (!acik) return;
    if (gorunur) { atla(); uyan(); } else dur();
  }).observe(yol);
  document.addEventListener('visibilitychange', () => { if (document.hidden) dur(); else uyan(); });
  new ResizeObserver(() => { if (acik && (sahne.clientWidth !== W || sahne.clientHeight !== H)) { olc(); uyan(); } }).observe(sahne);
  if (document.fonts) document.fonts.ready.then(olc);

  // Klavyeyle gezilince ilgili kart ortaya gelir
  kartlar.forEach((k, i) => k.el.addEventListener('focusin', (o) => {
    if (!acik || !o.target.matches(':focus-visible')) return;
    requestAnimationFrame(() => scrollTo({ top: yolUst() + yer(i) + (i ? 0 : 2), behavior: 'smooth' }));
  }));

  uygun.addEventListener('change', durum);
  durum();
  // Sayfa bir bağlantıyla açıldıysa bölümün yeni boyuna göre yeniden konumlan
  if (acik && location.hash.length > 1) {
    const git = () => { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) el.scrollIntoView({ behavior: 'instant' }); };
    git();
    if (document.readyState !== 'complete') addEventListener('load', git, { once: true });
  }
}

// 7. İçerikler: başlık yüzlerce noktadan oluşur; noktalar hafifçe titreşir, fareden ya da parmaktan kaçıp geri toplanır
function noktaKelime() {
  const bolum = document.querySelector('.icerikler');
  if (!bolum || !window.IntersectionObserver || !window.ResizeObserver || !document.fonts) return;
  const baslik = bolum.querySelector('.nokta-kelime'), liste = bolum.querySelector('.liste');
  const tuval = document.createElement('canvas'), c = tuval.getContext('2d');
  if (!c) return;
  tuval.className = 'nokta-tuval';
  tuval.setAttribute('aria-hidden', 'true');
  tuval.hidden = true;
  bolum.prepend(tuval);
  const GRUP = 6, rast = (a, b) => a + Math.random() * (b - a);
  let gruplar = [], W = 0, H = 0, punto = 0, R = 0, hazir = false, gorunur = false, kare = 0, onceki = 0, sure = 0, birak = 0;
  const fare = { x: 0, y: 0, hx: 0, hy: 0, guc: 0, hguc: 0 };

  // Harfler sayfadaki yerlerinden okunup görünmeyen bir tuvale yazılır, dolu yerlere nokta konur
  function kur() {
    const b = bolum.getBoundingClientRect(), bicim = getComputedStyle(baslik), metin = baslik.firstChild;
    const w = bolum.clientWidth, h = Math.round(liste.getBoundingClientRect().top - b.top), yeni = parseFloat(bicim.fontSize);
    if (w === W && h === H && yeni === punto && gruplar.length) return;
    W = w; H = h; punto = yeni; R = Math.max(54, punto * .5);
    const dpr = Math.min(2, devicePixelRatio || 1);
    tuval.width = W * dpr; tuval.height = H * dpr;
    tuval.style.width = W + 'px'; tuval.style.height = H + 'px';
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    const g = document.createElement('canvas'), k = g.getContext('2d', { willReadFrequently: true });
    g.width = W * 2; g.height = H * 2;
    k.scale(2, 2);
    k.font = `${bicim.fontWeight} ${punto}px ${bicim.fontFamily}`;
    const ust = k.measureText('İ').fontBoundingBoxAscent, aralik = document.createRange();
    for (let i = 0; i < metin.length; i++) {
      aralik.setStart(metin, i); aralik.setEnd(metin, i + 1);
      const r = aralik.getBoundingClientRect();
      k.fillText(metin.data[i], r.left - b.left, r.top - b.top + ust);
    }
    const veri = k.getImageData(0, 0, g.width, g.height).data, adim = Math.max(2.15, punto / 31), oyna = punto < 120 ? .1 : .2;
    gruplar = Array.from({ length: GRUP }, () => []);
    const ekle = (x, y, r, salla, hiz) => gruplar[Math.floor(Math.random() * GRUP)].push({ ex: x, ey: y, x, y, r, salla, hiz, f1: rast(0, 6.28), f2: rast(0, 6.28), v: rast(.7, 1.7), don: rast(-.7, .7), it: rast(.6, 1.15) });
    for (let y = 0, s = 0; y < H; y += adim * .92, s++) for (let x = s % 2 ? adim / 2 : 0; x < W; x += adim) {
      const px = x + rast(-oyna, oyna) * adim, py = y + rast(-oyna, oyna) * adim;
      if (veri[(Math.round(py * 2) * g.width + Math.round(px * 2)) * 4 + 3] > 128) ekle(px, py, adim * rast(.27, .42), adim * oyna * .85, rast(2.6, 6.5));
    }
    // Zemindeki seyrek noktacıklar daha geniş ve yavaş gezinir; yazıların üstüne konmaz
    const dolu = [baslik, bolum.querySelector('.icerikler__giris')].map((e) => { const a = document.createRange(); a.selectNodeContents(e); return a.getBoundingClientRect(); });
    const bos = (x, y) => dolu.every((r) => x < r.left - b.left - 24 || x > r.right - b.left + 24 || y < r.top - b.top - 8 || y > r.bottom - b.top + 24);
    for (let i = 0, n = Math.round(W * H / 13000) + 8; i < n; i++) { const x = rast(0, W), y = rast(0, H); if (bos(x, y)) ekle(x, y, rast(.7, 1.7), rast(8, 20), 2); }
    gruplar.forEach((l) => l.forEach((n) => { if (n.salla > 6) n.v *= .3; }));
  }

  function dongu(t) {
    const dt = Math.min(.05, onceki ? (t - onceki) / 1000 : 0);
    onceki = t; sure += dt;
    if (birak && t > birak) { birak = 0; fare.hguc = 0; }
    const kf = 1 - Math.exp(-dt * 12), kg = 1 - Math.exp(-dt * (fare.hguc ? 7 : 3));
    fare.x += (fare.hx - fare.x) * kf; fare.y += (fare.hy - fare.y) * kf; fare.guc += (fare.hguc - fare.guc) * kg;
    const itiyor = fare.guc > .01;
    c.clearRect(0, 0, W, H);
    gruplar.forEach((l, i) => {
      c.globalAlpha = .9 + .1 * Math.sin(sure * 1.3 + i * 1.05);
      c.fillStyle = i ? '#FFBBD8' : '#FFE1ED';
      c.beginPath();
      for (const n of l) {
        let x = n.ex + Math.sin(sure * n.v + n.f1) * n.salla, y = n.ey + Math.cos(sure * n.v * .83 + n.f2) * n.salla;
        if (itiyor) {
          const dx = n.ex - fare.x, dy = n.ey - fare.y, u = Math.hypot(dx, dy);
          if (u < R) {
            const q = 1 - u / R, g = q * (2 - q) * .62 * R * n.it * fare.guc / (u || 1), cs = Math.cos(n.don), sn = Math.sin(n.don);
            x += (dx * cs - dy * sn) * g; y += (dx * sn + dy * cs) * g;
          }
        }
        const k = Math.min(1, dt * n.hiz);
        n.x += (x - n.x) * k; n.y += (y - n.y) * k;
        c.moveTo(n.x + n.r, n.y);
        c.arc(n.x, n.y, n.r, 0, 6.2832);
      }
      c.fill();
    });
    kare = requestAnimationFrame(dongu);
  }

  function durum() {
    cancelAnimationFrame(kare);
    onceki = 0;
    const canli = hazir && !hareketAz.matches;
    tuval.hidden = !canli;
    bolum.classList.toggle('icerikler--canli', canli);
    if (!canli) return;
    kur();
    if (gorunur && !document.hidden) kare = requestAnimationFrame(dongu);
  }

  function dokun(x, y) {
    const r = tuval.getBoundingClientRect();
    fare.hx = x - r.left; fare.hy = y - r.top;
    if (fare.guc < .05) { fare.x = fare.hx; fare.y = fare.hy; }
    fare.hguc = 1; birak = 0;
  }
  bolum.addEventListener('pointermove', (o) => { if (o.pointerType !== 'touch') dokun(o.clientX, o.clientY); });
  bolum.addEventListener('pointerleave', (o) => { if (o.pointerType !== 'touch') fare.hguc = 0; });
  // Dokunmada sayfa normal kayar; parmak kalkınca dağılma kısa bir süre daha görünür
  for (const ad of ['touchstart', 'touchmove']) bolum.addEventListener(ad, (o) => dokun(o.touches[0].clientX, o.touches[0].clientY), { passive: true });
  for (const ad of ['touchend', 'touchcancel']) bolum.addEventListener(ad, () => { birak = performance.now() + 450; });

  new IntersectionObserver((g) => { gorunur = g[g.length - 1].isIntersecting; durum(); }).observe(baslik);
  document.addEventListener('visibilitychange', durum);
  hareketAz.addEventListener('change', durum);
  new ResizeObserver(() => { if (hazir && !hareketAz.matches) kur(); }).observe(bolum);
  const basla = () => { hazir = true; durum(); };
  document.fonts.load('600 100px Unbounded', baslik.textContent).then(basla, basla);
}

// 8. Hakkımda: başlığın altındaki dalga bir kez çizilir
function hakkimda() {
  const dalga = document.querySelector('.dalga');
  if (!dalga || !window.IntersectionObserver) return;
  dalga.classList.add('dalga--bekle');
  new IntersectionObserver((gler, g) => {
    if (!gler.some((x) => x.isIntersecting)) return;
    dalga.classList.replace('dalga--bekle', 'dalga--ciz');
    g.disconnect();
  }, { threshold: .8 }).observe(dalga);
}

// 9. İletişim: butonun yazısı fareye doğru birkaç piksel kayar
function butonlar() {
  document.querySelectorAll('.buton').forEach((b) => {
    const yazi = b.querySelector('.buton__yazi');
    if (!yazi) return;
    const yaz = (x, y) => { yazi.style.setProperty('--mx', x.toFixed(1) + 'px'); yazi.style.setProperty('--my', y.toFixed(1) + 'px'); };
    b.addEventListener('pointermove', (o) => {
      if (o.pointerType !== 'mouse' || hareketAz.matches) return;
      const r = b.getBoundingClientRect();
      yaz(((o.clientX - r.left) / r.width * 2 - 1) * 9, ((o.clientY - r.top) / r.height * 2 - 1) * 5);
    });
    b.addEventListener('pointerleave', () => yaz(0, 0));
  });
}

menu();
yorunge();
titreme();
uretim();
metro();
projeler();
noktaKelime();
hakkimda();
butonlar();

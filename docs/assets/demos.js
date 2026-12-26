const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));

// Each demo runs only on the page that contains it.

// 1. Payment pipeline. Same rules as projects/webhook-ledger: status codes, one row
// per event ID, 2^attempts retry delay. Payments are made up.
if ($('.track')) {
  const track = $('.track'), stops = [...document.querySelectorAll('.stop')];
  const rows = $('#rows'), total = $('#total'), said = $('#said');
  const money = p => '₹' + (p / 100).toLocaleString('en-IN');
  const prices = [250000, 875000, 64900, 1200000, 430000, 1999900];
  const events = new Map([['evt_2041', { id: 'evt_2041', amount: 450000, status: 'processed', tries: 1 }],
                          ['evt_2042', { id: 'evt_2042', amount: 1200000, status: 'processed', tries: 1 }]]);
  let next = 2043, last = 'evt_2042', turn = 0;

  const draw = hit => {
    const shown = [...events.values()].slice(-5);
    rows.replaceChildren(...Array.from({ length: 5 }, (_, i) => {
      const e = shown[i], tr = document.createElement('tr');
      (e ? [e.id, money(e.amount), e.status, e.tries] : ['', '', '', '']).forEach((text, c) => {
        const td = document.createElement('td');
        td.textContent = text;
        td.className = c === 1 || c === 3 ? 'n' : c === 2 && e ? ({ processed: 'ok', retry: 'bad' }[e.status] || '') : '';
        tr.append(td);
      });
      if (e && e.id === hit) tr.className = 'hit';
      return tr;
    }));
    total.textContent = money([...events.values()].reduce((s, e) => s + (e.status === 'processed' ? e.amount : 0), 0));
  };
  const say = (head, text, bad) => {
    const b = document.createElement('strong');
    b.textContent = head; b.className = bad ? 'bad' : 'ok';
    said.replaceChildren(b, text);
  };
  const flash = (i, cls) => { stops[i].classList.add(cls); setTimeout(() => stops[i].classList.remove(cls), 700); };
  const at = i => (10 + i * 20) + '%';
  const coin = (text, bad, from = 0) => {
    const el = document.createElement('div');
    el.className = 'coin' + (bad ? ' bad' : ''); el.textContent = text; el.style.left = at(from);
    el.setAttribute('aria-hidden', 'true'); track.append(el);
    let pos = from;
    return {
      el,
      async to(i, ms = 520) {
        if (!still) await el.animate({ left: [at(pos), at(i)] }, { duration: ms, easing: 'ease-in-out' }).finished;
        el.style.left = at(i); pos = i;
      },
      async drop() {
        if (!still) await el.animate({ transform: ['translate(-50%,-50%)', 'translate(-50%,90px) rotate(24deg)'], opacity: [1, 0] }, { duration: 520, easing: 'ease-in' }).finished;
        el.remove();
      },
      async fade() { if (!still) await el.animate({ opacity: [1, 0] }, 260).finished; el.remove(); },
    };
  };
  async function send(failures) {
    const e = { id: 'evt_' + next, amount: prices[next++ % prices.length], status: 'pending', tries: 0 };
    last = e.id;
    const c = coin(money(e.amount));
    await c.to(1); flash(1, 'on');
    await c.to(2); flash(2, 'on');
    events.set(e.id, e); draw();
    say('202 Accepted', `${e.id} is saved in the inbox before anything else happens.`);
    for (;;) {
      await wait(350); await c.to(3); e.tries++;
      if (e.tries > failures) break;
      flash(3, 'no'); e.status = 'retry'; draw();
      const s = 2 ** e.tries;
      say('Worker crashed', `${e.id} goes back to the inbox. Try ${e.tries + 1} starts in ${s} seconds.`, true);
      await c.to(2, 380); await wait(s * 1000);
    }
    flash(3, 'on'); await c.to(4); flash(4, 'on'); c.fade();
    e.status = 'processed'; draw(e.id);
    say(failures ? 'Recovered' : 'Recorded', failures ? `${e.id} was written on try ${e.tries}, once.` : `${e.id} is in the ledger. Now try sending it again.`);
  }
  const act = {
    send: () => send(0),
    crash: () => send(2),
    async resend() {
      const e = events.get(last);
      if (!e) return;
      const c = coin(money(e.amount));
      await c.to(1); flash(1, 'on'); await c.to(2); flash(2, 'no');
      say('202 Accepted, duplicate', `${e.id} is already in the inbox, so it stops here. The total does not move.`);
      c.drop();
    },
    async forge() {
      const c = coin('forged', true);
      await c.to(1); flash(1, 'no');
      say('401 Unauthorized', 'The signature does not match the body. Nothing was stored.', true);
      c.drop();
    },
  };
  document.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { turn++; act[b.dataset.act](); }));
  draw();
  // One payment runs on arrival so visitors see what the diagram does.
  if (!still) setTimeout(() => { if (!turn) act.send(); }, 1100);
}

// 2. FuelRoute: replay the saved Los Angeles to Dallas plan.
if ($('#trip')) {
  const { miles, stops } = JSON.parse($('#trip').textContent);
  const way = $('.map .way'), done = $('.map .done'), car = $('.map .car'), map = $('.map');
  const slider = $('#mile'), play = $('#drive');
  const pumps = [...document.querySelectorAll('.map .pump')];
  const length = way.getTotalLength();
  // Mile positions and path positions differ slightly, so interpolate between known stops.
  const marks = [{ mile: 0, at: 0 }, ...stops.map(s => ({ mile: s.mile, at: s.at * length })), { mile: miles, at: length }];
  done.style.strokeDasharray = length;
  let frame = 0;
  const show = mile => {
    let i = marks.findIndex(m => m.mile >= mile); i = Math.max(1, i);
    const a = marks[i - 1], b = marks[i], pos = a.at + (b.at - a.at) * ((mile - a.mile) / (b.mile - a.mile || 1));
    const p = way.getPointAtLength(pos);
    car.setAttribute('transform', `translate(${p.x} ${p.y})`);
    done.style.strokeDashoffset = length - pos;
    let fuel = 50, spent = 0, from = 0;
    stops.forEach((s, k) => {
      const passed = mile >= s.mile;
      pumps[k].classList.toggle('used', passed);
      if (passed) { fuel = s.after; from = s.mile; spent += s.cost; }
    });
    fuel = Math.max(0, fuel - (mile - from) / 10);
    $('#g-mile').textContent = Math.round(mile).toLocaleString('en-US');
    $('#g-fuel').textContent = fuel.toFixed(0) + ' gal';
    $('#g-cost').textContent = '$' + spent.toFixed(2);
    map.classList.toggle('east', mile > miles * .5);
    slider.value = mile;
    slider.setAttribute('aria-valuetext', `Mile ${Math.round(mile)}, ${fuel.toFixed(0)} gallons left, $${spent.toFixed(2)} spent`);
  };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; play.textContent = 'Drive it'; };
  const drive = () => {
    if (frame) return stop();
    if (still) return show(miles);
    let mile = +slider.value >= miles - 1 ? 0 : +slider.value, before = performance.now();
    play.textContent = 'Pause';
    const step = now => {
      mile = Math.min(miles, mile + (now - before) * miles / 9000); before = now; show(mile);
      if (mile < miles) frame = requestAnimationFrame(step); else stop();
    };
    frame = requestAnimationFrame(step);
  };
  play.addEventListener('click', drive);
  slider.addEventListener('input', () => { stop(); show(+slider.value); });
  show(+slider.value);
}

// 3. Voice CRM: replay real extractor output, word by word.
if ($('#samples')) {
  const samples = JSON.parse($('#samples').textContent);
  const booth = $('.booth'), words = $('.words'), play = $('#talk');
  const cells = Object.fromEntries([...document.querySelectorAll('.record [data-f]')].map(d => [d.dataset.f, d]));
  $('.wave').innerHTML = Array.from({ length: 44 }, (_, i) => `<i style="--h:${Math.round(28 + 72 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .43)))}"></i>`).join('');
  let n = 0, run = 0;
  const lay = () => words.replaceChildren(...samples[n].parts.flatMap(([text, field]) => text.split(' ').filter(Boolean).flatMap((w, i, all) => {
    const s = document.createElement('span'); s.textContent = w;
    if (field) { s.dataset.key = field; if (i === all.length - 1) s.dataset.end = field; }
    return [s, ' '];
  })));
  const fill = f => { cells[f].querySelector('dd').textContent = samples[n].out[f]; cells[f].classList.remove('in'); void cells[f].offsetWidth; cells[f].classList.add('in'); };
  const finish = () => { words.querySelectorAll('span').forEach(s => { s.className = s.dataset.key ? 'key' : 'said-word'; }); Object.keys(cells).forEach(f => { cells[f].querySelector('dd').textContent = samples[n].out[f]; }); };
  async function talk() {
    const me = ++run;
    if (still) return finish();
    lay(); Object.values(cells).forEach(d => { d.querySelector('dd').textContent = ''; });
    booth.classList.add('playing');
    for (const s of words.querySelectorAll('span')) {
      await wait(150); if (me !== run) return;
      s.className = s.dataset.key ? 'key' : 'said-word';
      if (s.dataset.end) fill(s.dataset.end);
    }
    booth.classList.remove('playing');
  }
  play.addEventListener('click', talk);
  $('#other').addEventListener('click', () => { n = (n + 1) % samples.length; talk(); });
  lay(); finish();
}

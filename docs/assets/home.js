// The system diagram: draws the connections and sends requests through them.
const plan = document.querySelector('.plan'), svg = plan.querySelector('svg'), tell = document.querySelector('#tell');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const node = id => plan.querySelector(`[data-n=${id}]`);
const edges = ['client nginx', 'nginx api1', 'nginx api2', 'api1 cache', 'api2 db', 'api2 queue', 'queue worker', 'worker db', 'db reports'].map(e => e.split(' '));
const centre = id => { const n = node(id); return [n.offsetLeft + n.offsetWidth / 2, n.offsetTop + n.offsetHeight / 2]; };
const wait = ms => new Promise(r => setTimeout(r, ms));

function draw() {
  svg.querySelectorAll('line').forEach(l => l.remove());
  for (const [a, b] of edges) {
    const l = document.createElementNS(NS, 'line'), [x1, y1] = centre(a), [x2, y2] = centre(b);
    Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v));
    svg.prepend(l);
  }
}
new ResizeObserver(draw).observe(plan);

const flows = {
  page: { text: 'Load a page. Nginx passes the request to an API container. Data people ask for often comes from Redis, so the database is left alone.', routes: [['client', 'nginx', 'api1', 'cache', 'api1', 'nginx', 'client']] },
  job: { text: 'Run a slow job. The API adds it to a queue and replies straight away. A background worker does the work and saves the result.', routes: [['client', 'nginx', 'api2', 'queue', 'worker', 'db']] },
  spike: { text: 'Handle a rush. Nginx spreads requests across API containers, and the queue absorbs the rest. To grow, add containers or workers.', routes: Array.from({ length: 10 }, (_, i) => i % 2 ? ['client', 'nginx', 'api1', 'cache'] : i % 4 ? ['client', 'nginx', 'api2', 'db'] : ['client', 'nginx', 'api2', 'queue', 'worker', 'db']) },
  fail: { text: 'Recover from a failure. If a worker crashes, the job goes back to the queue and is tried again after a pause.', routes: [['client', 'nginx', 'api2', 'queue', '!worker', 'queue', 'worker', 'db']] },
  report: { text: 'Open a report. Indexed queries feed the dashboards that show teams what is happening.', routes: [['worker', 'db', 'reports']] },
};
let run = 0;
async function travel(route, me) {
  const dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', 7); svg.append(dot);
  const ids = route.map(r => r.replace('!', ''));
  for (let i = 1; i < ids.length; i++) {
    const [x1, y1] = centre(ids[i - 1]), [x2, y2] = centre(ids[i]), start = performance.now(), time = 480;
    await new Promise(done => requestAnimationFrame(function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / time));
      dot.setAttribute('cx', x1 + (x2 - x1) * t); dot.setAttribute('cy', y1 + (y2 - y1) * t);
      t < 1 && me === run ? requestAnimationFrame(step) : done();
    }));
    if (me !== run) break;
    const bad = route[i][0] === '!', n = node(ids[i]);
    n.classList.add(bad ? 'fail' : 'on'); dot.classList.toggle('fail', bad);
    setTimeout(() => n.classList.remove('on', 'fail'), bad ? 1000 : 520);
    if (bad) await wait(700);
  }
  dot.remove();
}
function show(name) {
  const me = ++run, flow = flows[name];
  document.querySelectorAll('[data-flow]').forEach(b => b.setAttribute('aria-pressed', b.dataset.flow === name));
  plan.querySelectorAll('.node').forEach(n => n.classList.remove('on', 'fail'));
  tell.textContent = flow.text;
  if (still) return flow.routes.flat().forEach(id => node(id.replace('!', '')).classList.add('on'));
  flow.routes.forEach(async (r, i) => { await wait(i * 170); if (me === run) travel(r, me); });
}
document.querySelectorAll('[data-flow]').forEach(b => b.addEventListener('click', () => show(b.dataset.flow)));
draw();
setTimeout(() => { if (!run) show('job'); }, 900);

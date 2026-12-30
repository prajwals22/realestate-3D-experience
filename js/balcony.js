/* Balcony view by time of day. Load AFTER walk.js. */
(() => {
  // ===== YOUR BALCONY PHOTOS, FLOOR BY FLOOR: replace these paths =====
  // [hour in 24h format, path]
  const BALCONY = {
    // ---------- FLOOR 1 ----------
    1: [
      [6, 'images/balcony/1st Floor/06.jpg'],
      [9, 'images/balcony/1st Floor/09.jpg'],
      [13, 'images/balcony/1st Floor/13.jpg'],
      [18, 'images/balcony/1st Floor/18.jpg'],
      [21, 'images/balcony/1st Floor/21.jpg']
    ],

    // ---------- FLOOR 2 ----------
    2: [
      [6, 'images/balcony/2nd Floor/06.jpg'],
      [9, 'images/balcony/2nd Floor/09.jpg'],
      [13, 'images/balcony/2nd Floor/13.jpg'],
      [18, 'images/balcony/2nd Floor/18.jpg'],
      [21, 'images/balcony/2nd Floor/21.jpg']
    ],

    // ---------- FLOOR 3 ----------
    3: [
      [6, 'images/balcony/3rd Floor/06.jpg'],
      [9, 'images/balcony/3rd Floor/09.jpg'],
      [13, 'images/balcony/3rd Floor/13.jpg'],
      [18, 'images/balcony/3rd Floor/18.jpg'],
      [21, 'images/balcony/3rd Floor/21.jpg']
    ],

    // ---------- FLOOR 4 ----------
    4: [
      [6, 'images/balcony/4th Floor/06.jpg'],
      [9, 'images/balcony/4th Floor/09.jpg'],
      [13, 'images/balcony/4th Floor/13.jpg'],
      [18, 'images/balcony/4th Floor/18.jpg'],
      [21, 'images/balcony/4th Floor/21.jpg']
    ],

    // ---------- FLOOR 5 ----------
    5: [
      [6, 'images/floor/5th Floor/Balcony 6 AM.png'],
      [9, 'images/floor/5th Floor/Balcony 9 AM.png'],
      [13, 'images/floor/5th Floor/Balcony 1 PM.png'],
      [18, 'images/floor/5th Floor/Balcony 6 PM.png'],
      [21, 'images/floor/5th Floor/Balcony 9 PM.png']
    ]
  };

  const css = document.createElement('style');
  css.textContent = `.sky{display:flex;align-items:center;gap:10px;width:min(560px,100%);margin:0 auto 8px;padding:8px 12px;background:rgba(9,28,48,.85);border-radius:30px}
  .sky input{flex:1;min-width:0;accent-color:var(--gold);min-height:32px}
  .sky output{font-size:.78rem;min-width:9.5em;text-align:center}
  @media(max-width:480px){.sky{flex-wrap:wrap;justify-content:center;border-radius:16px}.sky input{flex-basis:60%}.sky output{width:100%}}`;
  document.head.append(css);

  const box = document.createElement('div');
  box.className = 'sky';
  box.hidden = true;
  box.innerHTML = `<button type="button" aria-label="Play the day">▶</button>
    <input type="range" min="6" max="21" step="0.05" value="9" aria-label="Time of day"><output></output>`;
  $('.tour-bottom').prepend(box);
  const play = box.querySelector('button'), slider = box.querySelector('input'), out = box.querySelector('output');

  const blend = document.createElement('canvas'), g = blend.getContext('2d');
  const cache = {};
  let shots = [], playing = 0, last = 0;
  const onBalcony = () => !tour.hidden && rooms[room] && rooms[room][0] === 'Balcony';

  function label() {
    const t = +slider.value;
    const total = Math.round(t * 60), h = Math.floor(total / 60), m = String(total % 60).padStart(2, '0');
    const part = t < 8 ? 'Sunrise' : t < 12 ? 'Morning' : t < 16.5 ? 'Afternoon' : t < 19.5 ? 'Sunset' : 'Night';
    out.textContent = `${part}, ${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
    slider.setAttribute('aria-valuetext', out.textContent);
  }

  // Cross-fade the two photos nearest to the chosen time
  function paint() {
    if (!shots.length) return;
    const t = +slider.value;
    let a = shots[0], b = shots[0];
    for (const s of shots) {
      if (s.hour <= t) a = s;
      b = s;
      if (s.hour >= t) break;
    }
    const mix = b.hour > a.hour ? clamp((t - a.hour) / (b.hour - a.hour), 0, 1) : 0;
    g.globalAlpha = 1;
    g.drawImage(a.img, 0, 0, blend.width, blend.height);
    g.globalAlpha = mix;
    g.drawImage(b.img, 0, 0, blend.width, blend.height);
    g.globalAlpha = 1;
    dirty = true;
  }

  // Swap the single balcony photo for the time-of-day picture
  function apply() {
    if (!onBalcony() || !shots.length) return;
    paint();
    view.img = blend;
    view.pano = Math.abs(blend.width / blend.height - 2) < .06;
    view.x = view.pano ? Math.PI : .5;
    view.y = view.pano ? 0 : .5;
    view.zoom = 1;
    $('#mode').textContent = (view.pano ? '360° view' : 'Balcony view') + ' · slide to change the time';
    dirty = true;
  }

  function load(floor) {
    const list = BALCONY[floor] || [];
    cache[floor] = cache[floor] || Promise.all(list.map(([hour, src]) => new Promise(done => {
      const img = new Image();
      img.onload = () => done({ hour, img });
      img.onerror = () => done(null);
      img.src = src;
    }))).then(all => all.filter(Boolean).sort((a, b) => a.hour - b.hour));
    return cache[floor];
  }

  function stop() {
    cancelAnimationFrame(playing);
    playing = 0;
    play.textContent = '▶';
    play.setAttribute('aria-label', 'Play the day');
  }

  function step(now) {
    if (!onBalcony()) return stop();
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    slider.value = +slider.value >= 21 ? 6 : +slider.value + dt * 1.2; // 1.2 hours per second
    label();
    paint();
    playing = requestAnimationFrame(step);
  }

  const baseOpen = openRoom, baseImage = setImage, baseClose = closeTour;

  setImage = img => { baseImage(img); apply(); };

  openRoom = i => {
    stop();
    shots = [];
    baseOpen(i);
    const floor = current;
    box.hidden = !onBalcony();
    if (box.hidden) return;
    label();
    out.title = '';
    load(floor).then(list => {
      if (!onBalcony() || floor !== current) return;
      shots = list;
      if (!list.length) { out.textContent = 'Time photos not found'; delete cache[floor]; return; }
      blend.width = Math.min(list[0].img.naturalWidth, 4096);
      blend.height = Math.round(blend.width * list[0].img.naturalHeight / list[0].img.naturalWidth);
      apply();
    });
  };

  closeTour = () => { stop(); box.hidden = true; baseClose(); };
  // buttons that were connected before this file loaded
  $('#back').onclick = () => closeTour();
  $('.map').onclick = () => closeTour();
  $('.tx').onclick = () => { closeTour(); closeFloor(); };

  slider.oninput = () => { stop(); setAuto(false); label(); paint(); };
  play.onclick = () => {
    if (playing) return stop();
    setAuto(false);
    play.textContent = '❚❚';
    play.setAttribute('aria-label', 'Pause');
    last = performance.now();
    playing = requestAnimationFrame(step);
  };
})();
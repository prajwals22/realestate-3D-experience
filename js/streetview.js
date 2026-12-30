/* Street View style walking. Load AFTER the main script in index.html. */
(() => {
  const ground = document.createElement('div');
  ground.id = 'ground';
  tour.append(ground);

  const baseOpen = openRoom, baseImage = setImage;
  let arrows = [], arrive = null, busy = false, walking = false, step = 0, down = null;

  // Direction from one room to another on the floor plan (0 = up on the plan)
  const bearing = (a, b) => {
    const [x1, y1] = spot(a), [x2, y2] = spot(b);
    return Math.atan2((x2 - x1) * 1.5, y1 - y2);
  };
  // Direction you are facing now (0 = centre of the 360 photo)
  const heading = () => view.pano ? view.x - Math.PI : (view.x - .5);
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a)); // keep between -180 and 180

  setImage = img => {
    baseImage(img);
    if (arrive !== null && view.pano) view.x = arrive + Math.PI; // keep facing the way you walked
  };

  openRoom = i => {
    if (!walking) arrive = null;
    baseOpen(i);
    spin = false;
  };

  showExits = name => {
    let ids = (LINKS[name] || []).map(n => rooms.findIndex(r => r[0] === n)).filter(i => i >= 0);
    if (!ids.length) ids = rooms.map((r, i) => i).filter(i => i !== room);
    arrows = ids.map(i => {
      const el = makeButton('', () => { setAuto(false); walkTo(i); });
      el.innerHTML = `<i></i><span>${rooms[i][0]}</span>`;
      el.setAttribute('aria-label', 'Walk to ' + rooms[i][0]);
      return { i, el, dir: bearing(rooms[room], rooms[i]) };
    });
    ground.replaceChildren(...arrows.map(a => a.el));
  };

  // Turn towards the door, move forward, then enter the next room
  function walkTo(i) {
    if (busy || tour.hidden || i === room || i < 0) return;
    busy = true;
    const dir = bearing(rooms[room], rooms[i]), floor = current, here = room;
    const x = view.x, z = view.zoom;
    const turn = view.pano ? angle(dir - heading()) : 0;
    const time = reduced.matches ? 0 : 550, start = performance.now();
    (function tick(now) {
      if (tour.hidden || floor !== current || here !== room) { busy = false; return; }
      const t = time ? clamp((now - start) / time, 0, 1) : 1;
      const e = t * t * (3 - 2 * t);
      view.x = x + turn * e;
      view.zoom = z + .3 * e;
      dirty = true;
      if (t < 1) return requestAnimationFrame(tick);
      busy = false;
      arrive = dir;
      walking = true;
      openRoom(i);
      walking = false;
    })(start);
  }

  // Guided walk goes only through connected rooms
  nextOnRoute = () => {
    const path = ['Living Room', 'Balcony', 'Living Room', 'Dining Room', 'Kitchen', 'Dining Room', 'Bedroom', 'Bathroom', 'Dining Room']
      .filter(n => rooms.some(r => r[0] === n))
      .filter((n, i, a) => n !== a[i - 1]);
    const name = rooms[room][0];
    if (path[step] !== name) step = path.indexOf(name);
    step = (step + 1) % path.length;
    return rooms.findIndex(r => r[0] === path[step]);
  };

  setAuto = on => {
    auto = on;
    spin = false;
    clearInterval(timer);
    if (on) timer = setInterval(() => walkTo(nextOnRoute()), 4500);
    autoBtn.textContent = on ? '❚❚ Pause walk' : '▶ Guided walk';
    autoBtn.setAttribute('aria-pressed', on);
  };

  // Keep the floor arrows pointing the right way while you look around
  (function place() {
    requestAnimationFrame(place);
    if (tour.hidden) return;
    const w = tour.clientWidth, h = tour.clientHeight;
    const rx = Math.min(w * .32, 230), ry = Math.min(h * .11, 70);
    arrows.forEach(a => {
      const d = angle(a.dir - heading());
      a.el.style.left = w / 2 + Math.sin(d) * rx + 'px';
      a.el.style.top = h - Math.max(180, h * .25) - Math.cos(d) * ry + 'px';
      a.el.firstChild.style.transform = `scaleY(.6) rotate(${d}rad)`;
    });
  })();

  // Tap or click the scene to walk that way
  canvas.addEventListener('pointerdown', e => down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null);
  canvas.addEventListener('pointerup', e => {
    if (!down || e.timeStamp - down.t > 350 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const f = Math.hypot(w, h) / 2 / Math.tan(.9) * view.zoom;
    const aim = heading() + Math.atan((e.clientX - w / 2) / f);
    const off = a => Math.abs(angle(a.dir - aim));
    const best = [...arrows].sort((a, b) => off(a) - off(b))[0];
    if (best && off(best) < .9) walkTo(best.i);
  });

  // W key walks forward
  canvas.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'w') return;
    const off = a => Math.abs(angle(a.dir - heading()));
    const best = [...arrows].sort((a, b) => off(a) - off(b))[0];
    if (best) { setAuto(false); walkTo(best.i); }
  });
})();
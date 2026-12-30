/* Photo walkthrough using YOUR room images + footer. Load AFTER the main script. */
(() => {
  // ===== YOUR DETAILS =====
  const ME = { insta: 'https://www.instagram.com/YOUR_USERNAME', linkedin: 'https://www.linkedin.com/in/YOUR_PROFILE', email: 'YOUR_EMAIL@example.com' };

  const baseOpen = openRoom, baseRender = render;
  let turn = 0, heading = 0;

  // Work out whether the next room is to the left, right or ahead
  openRoom = i => {
    turn = 0;
    if (!tour.hidden && rooms[room] && i !== room) {
      const [x1, y1] = spot(rooms[room]), [x2, y2] = spot(rooms[i]);
      const next = Math.atan2((x2 - x1) * 1.5, y1 - y2);
      const d = Math.atan2(Math.sin(next - heading), Math.cos(next - heading));
      turn = Math.abs(d) < .6 ? 0 : Math.sign(d);
      heading = next;
    } else heading = 0;
    baseOpen(i);
    spin = false; // no automatic zoom: the photo stays as it is
  };

  // Turn towards the room, walk forward, arrive
  stepIn = () => {
    if (reduced.matches) { fade.hidden = true; return; }
    const opt = { duration: 1100, easing: 'cubic-bezier(.45,0,.2,1)' };
    canvas.animate({ transform: [`translateX(${turn * 45}%) scale(1.12)`, 'none'] }, opt);
    if (!fade.hidden) fade.animate({ transform: ['none', `translateX(${-turn * 70}%) scale(1.6)`], opacity: [1, 0] }, { ...opt, fill: 'forwards' }).onfinish = () => fade.hidden = true;
  };

  // Show the whole photo, uncropped, with a soft copy filling the empty edges
  render = () => {
    if (!view.img || view.pano) return baseRender();
    frame = requestAnimationFrame(render);
    const w = canvas.clientWidth, h = canvas.clientHeight, img = view.img;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
    if (!dirty) return;
    dirty = false;
    const draw = (s, px, py) => {
      const iw = img.width * s, ih = img.height * s;
      ctx.drawImage(img, iw > w ? (w - iw) * px : (w - iw) / 2, ih > h ? (h - ih) * py : (h - ih) / 2, iw, ih);
    };
    ctx.clearRect(0, 0, w, h);
    ctx.filter = 'blur(24px) brightness(.45)';
    draw(Math.max(w / img.width, h / img.height) * 1.1, .5, .5);
    ctx.filter = 'none';
    draw(Math.min(w / img.width, h / img.height) * view.zoom, view.x, view.y);
  };

  // A missing photo shows its file path, not a drawn room
  demoRoom = name => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1600; c.height = 900;
    g.fillStyle = '#091C30'; g.fillRect(0, 0, 1600, 900);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '40px sans-serif';
    g.fillText('Photo not found: ' + name, 800, 420);
    g.font = '28px sans-serif';
    g.fillText((rooms.find(r => r[0] === name) || [])[1] || 'Floor plan image is missing too', 800, 480);
    return c;
  };

  const css = document.createElement('style');
  css.textContent = `.footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;padding:28px var(--pad);background:var(--dark);color:var(--white);border-top:2px solid var(--gold)}
  .footer strong,.footer a:hover{color:var(--gold)}.footer nav{display:flex;flex-wrap:wrap;gap:22px}
  @media(max-width:560px){.tour .map{width:96px}#walk{flex-wrap:nowrap;justify-content:safe center;overflow-x:auto}}`;
  document.head.append(css);

  if (!$('footer')) $('main').insertAdjacentHTML('afterend', `<footer class="footer" id="contact"><p>Designed &amp; Developed by <strong>Prajwal Shendge</strong></p>
  <nav aria-label="Developer contact"><a href="${ME.insta}" target="_blank" rel="noopener">Instagram</a><a href="${ME.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a href="mailto:${ME.email}">Email</a></nav></footer>`);

  // fix duplicate id="home" (icon and hero)
  const icon = $('symbol#home');
  if (icon) { icon.id = 'ico-home'; $$('use[href="#home"]').forEach(u => u.setAttribute('href', '#ico-home')); }
})();
'use strict';

const $ = selector => document.querySelector(selector);
const wheel = $('#wheel');
const rotor = $('#rotor');
const pointer = $('#pointer');
const pin = $('#pin');
const result = $('#result');
const spin = $('#spin');
const modeButton = $('#mode');
const menu = $('#modes');
const choices = [...menu.querySelectorAll('button')];
const modes = ['classic', 'tip', 'gravity', 'together'];
const toRad = Math.PI / 180;
const halfSlice = 18; // 36° / 360° = 10%
const angleMod = angle => (angle % 360 + 360) % 360;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let mode = modes[0];
let round = null;
let pose;

function svg(parent, tag, attrs) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  parent.append(element);
  return element;
}

function decorate() {
  const lights = [0, 1, 2].map(() => svg($('#glows'), 'g', {}));
  for (let i = 0; i < 30; i++) {
    const transform = 'rotate(' + 12 * i + ') translate(0 -355)';
    svg($('#bulbs'), 'use', { href: '#light', transform });
    svg(lights[i % 3], 'circle', { r: 29, fill: 'url(#flare)', transform });
  }
  for (let i = 0; i < 18; i++) {
    svg($('#beams'), 'path', { d: 'M0 0 -30 -330 30 -330Z', fill: '#fff', transform: 'rotate(' + 20*i + ')' });
  }

  const pieces = [
    [9, 19, 1.5, 26, 0], [21, 11, 2.3, -39, 1], [30, 17, .95, 22, 2],
    [4, 39, 2.7, -26, 3], [16, 45, 2.3, 37, 1], [27, 41, 1.3, 18, 0],
    [8, 55, 1.6, 29, 4], [25, 60, 1.3, -32, 2], [4, 81, 2.4, 26, 1],
    [19, 91, 2.2, 62, 3], [33, 83, 1.3, 30, 0], [27, 96, 1.1, -26, 4],
    [72, 10, 2.1, 28, 3], [85, 16, 2.4, 60, 0], [93, 27, 2.5, 23, 1],
    [72, 32, 1.75, -30, 2], [97, 48, 1.7, 58, 0], [78, 53, 2.3, -26, 3],
    [88, 62, 1.5, -45, 2], [72, 68, 1.5, 37, 1], [93, 79, 2.8, 30, 3],
    [85, 92, 1.9, -34, 1], [65, 92, 1.45, 32, 2], [7, 95, 1.4, 58, 2],
    [14, 29, 3.9], [25, 33, 2.5], [33, 7, 1.8], [8, 68, 2.7],
    [21, 55, 4.1], [28, 77, 3.7], [35, 96, 2.1], [69, 20, 3.8],
    [91, 41, 4.6], [72, 45, 2.2], [81, 63, 3], [88, 83, 3.4], [68, 84, 3]
  ];
  const colors = ['#ffe621', '#5df5ff', '#ff995d', '#ff4878', '#c7a0ff'];
  const field = $('.sprinkles');
  pieces.forEach(([x, y, size, tilt, color], i) => {
    const bit = document.createElement('i');
    if (color === undefined) bit.className = 'spark';
    Object.assign(bit.style, {
      left: x + '%', top: y + '%', width: (size * (tilt ? .45 : .83)) + 'vmin',
      height: size + 'vmin', rotate: (tilt || 0) + 'deg',
      background: colors[color] || (i % 3 === 0 ? '#fff482' : '#fff'),
      animationDelay: -(i * 1.3 % 5) + 's'
    });
    field.append(bit);
  });
}

function label(group, win, small, y, flip) {
  group.replaceChildren();
  const size = small ? (win ? 45 : 35) : (win ? 82 : 68);
  const caption = win ? '一等奖' : '谢谢参与';
  const layer = (fill, stroke, width, offset) => {
    // Let the large classic label follow the rim, beyond the reach of the needle.
    const arc = !small && !win;
    const parts = arc ? [...caption] : [caption];
    if (flip) parts.reverse();
    parts.forEach((part, index) => {
      const angle = arc ? (1.5 - index) * 17.5 : 0;
      const text = svg(group, 'text', {
        'font-size': size, y: y + size * .366, fill, stroke, 'stroke-width': width,
        'paint-order': 'stroke fill', 'letter-spacing': small ? 0 : 2,
        transform: 'translate(0 ' + offset + ') rotate(' + angle + ') rotate(' + (flip ? 180 : 0) + ' 0 ' + y + ')'
      });
      text.textContent = part;
    });
  };
  if (win) {
    layer('#b4140b', '#b4140b', small ? 3 : 8, small ? 3 : 6);
    layer('url(#lemon)', small ? 'none' : '#ef6208', 2, 0);
  } else {
    layer('#ec9121', '#f5ac30', small ? 3 : 10, small ? 2 : 6);
    layer('url(#toffee)', '#fffee8', small ? 3 : 10, 0);
  }
}

function placeLabels(flip = false) {
  const classic = mode === 'classic';
  const bottom = mode === 'gravity';
  label($('#minor-label'), classic, true, bottom ? 257 : -257, flip);
  label($('#major-label'), !classic, false, bottom ? -247 : (classic ? 239 : 155), flip);
}

function drawFace() {
  const classic = mode === 'classic';
  const bottom = mode === 'gravity';
  const x = 330 * Math.sin(halfSlice * toRad);
  const y = -330 * Math.cos(halfSlice * toRad);
  const edges = 'M-' + x + ' ' + y + 'L0 0L' + x + ' ' + y;
  $('#wide').setAttribute('fill', classic ? 'url(#vanilla)' : 'url(#ruby)');
  $('#beams').setAttribute('opacity', classic ? .19 : .085);
  $('#sector').setAttribute('transform', bottom ? 'rotate(180)' : 'rotate(0)');
  $('#slice').setAttribute('d', edges + 'L0 -360Z');
  $('#slice').setAttribute('fill', classic ? 'url(#ruby)' : 'url(#vanilla)');
  $('#edge').setAttribute('d', edges);

  const decoration = $('#patterns');
  decoration.replaceChildren();
  for (const side of [-1, 1]) {
    const stars = [[173,-168,.5], [262,-27,.32], [215,112,.45]];
    if (classic) stars.push([69,135,.29]);
    else if (bottom) stars.push([96,143,.4]);
    else stars.push([86,238,.26]);
    const sparks = [[111,-228,.66], [104,-83,.73], [234,-108,.91], [156,39,.95], [271,63,.61], [166,198,.75]];
    function mark([x, y, scale], type) {
      const star = type === 'star';
      const point = (x * side) + ' ' + (bottom ? -y : y);
      svg(decoration, 'use', {
        href: '#' + type, fill: star ? (classic ? '#ffb521' : '#ffcb42') : '#fffde1',
        opacity: star ? .43 : .89,
        transform: 'translate(' + point + ') rotate(' + (star ? side*16 : 0) + ') scale(' + scale + ')'
      });
    }
    stars.forEach(star => mark(star, 'star'));
    sparks.forEach(spark => mark(spark, 'twinkle'));
  }
  if (!bottom) svg(decoration, 'use', {
    href: '#star', fill: classic ? '#ffb628' : '#ffca28', opacity: .85,
    transform: 'translate(0 ' + (classic ? 147 : 243) + ') scale(.41)'
  });
  placeLabels();
  const narrow = classic ? '一等奖' : '谢谢参与';
  const wide = classic ? '谢谢参与' : '一等奖';
  wheel.setAttribute('aria-label', (bottom ? '下' : '上') + '方小扇形为' + narrow + '，其余为' + wide);
}

// Angles are clockwise from 12 o'clock. All coordinates are in the 800-unit SVG.
const lengthOfNeedle = 194;
const tipAnchor = { x: 70, y: -24 };
pin.style.left = (50 + tipAnchor.x / 8) + '%';
pin.style.top = (50 + tipAnchor.y / 8) + '%';
function show(plate, arm, anchor = null) {
  pose = { plate, arm, anchor };
  rotor.style.transform = 'rotate(' + plate + 'deg)';
  const rotation = 'rotate(' + arm + 'deg)';
  pointer.style.transform = anchor
    ? 'translate(' + anchor.x / 8 + '%, ' + anchor.y / 8 + '%) ' + rotation + ' translateY(' + lengthOfNeedle / 8 + '%)'
    : rotation;
  pin.hidden = anchor !== tipAnchor;
}

function landedOnPrize() {
  const direction = pose.anchor ? Math.atan2(pose.anchor.x, -pose.anchor.y) / toRad : pose.arm;
  const center = pose.plate + (mode === 'gravity' ? 180 : 0);
  const distance = Math.abs(angleMod(direction - center + 180) - 180);
  return mode === 'classic' ? distance < halfSlice : distance >= halfSlice;
}

function randomStop() {
  const a = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 360 - 180;
  // Keep an exact 10% winning region while leaving space for the gold divider.
  const d = Math.abs(a);
  const gap = 3;
  const safe = d < halfSlice
    ? d * (halfSlice - gap) / halfSlice
    : d + gap * (180 - d) / (180 - halfSlice);
  return Math.sign(a) * safe;
}

// Integrate a damped pendulum at a fixed rate, independent of display frame rate.
function makeSwing(initialSpeed) {
  const angles = [0];
  const rate = 240;
  let radians = 0;
  let speed = initialSpeed;
  for (let i = 0; i < 6 * rate; i++) {
    const drag = 1.2 + 1.6 * Math.max(0, Math.min(1, (i / rate - 1.75) / 2));
    speed += (58 * Math.sin(radians) - drag * speed) / rate;
    radians += speed / rate;
    angles.push(radians / toRad);
  }
  const down = Math.round((angles.at(-1) - 180) / 360) * 360 + 180;
  return t => {
    if (t >= 1) return down;
    const index = t * (angles.length - 1);
    const i = Math.floor(index);
    return angles[i] + (angles[i+1] - angles[i]) * (index-i);
  };
}
const swing = makeSwing(36);
const gentleSwing = makeSwing(2);

// Continuous speed through acceleration, steady rotation, and braking.
function travel(t) {
  const ramp = .12;
  const brake = .34;
  const area = brake - ramp/2 + (1-brake)/3;
  if (t < ramp) return t*t / (2*ramp*area);
  if (t < brake) return (t-ramp/2) / area;
  return 1 - (1-brake) / (3*area) * ((1-t) / (1-brake)) ** 3;
}

function spinOnTip(t) {
  const catchTime = .132;
  const tilt = Math.atan2(tipAnchor.x, -tipAnchor.y) / toRad;
  if (t < catchTime) {
    const u = (1 - Math.cos(Math.PI * t/catchTime)) / 2;
    show(0, tilt * u, {
      x: tipAnchor.x * u,
      y: tipAnchor.y * u - lengthOfNeedle * (1 - u)
    });
  } else {
    if (pin.hidden) tone(1340, .14, .09);
    const turns = round.gentle ? 1 : 4;
    show(0, tilt + turns * 360 * travel((t-catchTime)/(1-catchTime)), tipAnchor);
  }
}

function replayLabel(text) {
  $('#spin span').textContent = text;
  $('.hint span').textContent = text;
}

function clearResult() {
  document.body.classList.remove('finished');
  result.replaceChildren();
  delete result.dataset.caption;
  result.classList.remove('win');
  clearConfetti();
}

function start() {
  if (round) return;
  closeMenu();
  clearResult();
  prepareAudio();
  tone(550, .13, .075, 0, 870);
  const classic = mode === 'classic';
  const startPlate = classic ? angleMod(pose.plate) : 0;
  show(startPlate, 0);
  if (mode === 'together') placeLabels();
  const destination = classic ? randomStop() : 42 + Math.random() * 276;
  const time = { classic: 4900, tip: 4650, gravity: 6000, together: 4700 };
  const gentle = reducedMotion.matches;
  round = {
    gentle,
    start: performance.now(),
    duration: time[mode],
    from: startPlate,
    distance: (gentle ? 1 : 5) * 360 + angleMod(destination - startPlate),
    lastTick: 0, lastSound: 0, stopping: false
  };
  document.body.classList.add('spinning');
  modeButton.disabled = true;
  spin.disabled = !classic;
  replayLabel(spin.disabled ? '转动中…' : '停止转动');
  requestAnimationFrame(animate);
}

function stopEarly() {
  if (mode !== 'classic' || round.stopping || spin.disabled) return;
  // The original destination stays fixed even when the host skips the wait.
  const now = performance.now();
  const remaining = round.duration - (now - round.start);
  if (remaining > 1600) {
    const delta = angleMod(round.from + round.distance - pose.plate);
    round.from = pose.plate;
    round.distance = delta < 215 ? delta + 360 : delta;
    round.start = now;
    round.duration = Math.min(1550, 560 + round.distance * 1.8);
    round.stopping = true;
  }
  spin.disabled = true;
  replayLabel('即将揭晓');
}

function animate(now) {
  const t = Math.max(0, Math.min(1, (now - round.start) / round.duration));
  // Orient the lettering during the fast part of the turn so it lands upright.
  if (t >= .22 && !round.labelsPlaced && (mode === 'classic' || mode === 'together')) {
    const stop = angleMod(round.from + round.distance);
    placeLabels(stop > 90 && stop < 270);
    round.labelsPlaced = true;
  }
  const progress = round.stopping ? 1 - (1-t) ** 3 : travel(t);
  const plate = round.from + round.distance * progress;
  switch (mode) {
    case 'classic': show(plate, 0); break;
    case 'tip': spinOnTip(t); break;
    case 'gravity': show(0, round.gentle ? gentleSwing(t) : swing(t)); break;
    case 'together': show(plate, plate); break;
  }
  const tick = Math.floor((pose.plate || pose.arm) / 24);
  if (tick !== round.lastTick && now - round.lastSound > 58) {
    tone(860 + 100 * (tick % 3), .045, .057, 0, 430);
    round.lastSound = now;
  }
  round.lastTick = tick;
  if (t < 1) {
    requestAnimationFrame(animate);
    return;
  }
  round = null;
  document.body.classList.remove('spinning');
  document.body.classList.add('finished');
  const won = landedOnPrize();
  result.classList.toggle('win', won);
  result.textContent = won ? '恭喜抽中一等奖' : '谢谢参与';
  result.dataset.caption = result.textContent;
  modeButton.disabled = spin.disabled = false;
  replayLabel('再来一次');
  if (won) celebrate();
  playResult(won);
}

// Short cues synthesized locally so the game works without an audio download.
const sound = $('#sound');
let audio;
let output;
let enabled = true;

function prepareAudio() {
  if (!enabled) return;
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      output = audio.createGain();
      output.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {
    enabled = false;
    sound.hidden = true;
  }
}

function tone(freq, duration, volume, delay = 0, end = freq) {
  if (!enabled || !output) return;
  const at = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(end, at + duration);
  env.gain.setValueAtTime(.0001, at);
  env.gain.exponentialRampToValueAtTime(volume, at + .008);
  env.gain.exponentialRampToValueAtTime(.0001, at + duration);
  osc.connect(env);
  env.connect(output);
  osc.start(at);
  osc.stop(at + duration + .015);
}

function playResult(won) {
  if (won) {
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((note, i) => {
      tone(note, .58, .13, i * .092);
      tone(note / 2, .65, .064, i * .092);
    });
  } else {
    tone(430, .26, .14, 0, 320);
    tone(318, .64, .15, .19, 145);
  }
}

sound.addEventListener('click', () => {
  enabled = !enabled;
  prepareAudio();
  if (output) output.gain.setTargetAtTime(enabled ? 1 : 0, audio.currentTime, .012);
  tone(780, .18, .085);
  sound.setAttribute('aria-pressed', String(enabled));
  sound.title = enabled ? '关闭音效 (M)' : '开启音效 (M)';
  sound.querySelector('use').setAttribute('href', enabled ? '#speaker' : '#mute');
});

const canvas = $('#confetti');
const ctx = canvas.getContext('2d');
let partyFrame;
function clearConfetti() {
  cancelAnimationFrame(partyFrame);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function celebrate() {
  if (reducedMotion.matches) return;
  const colors = ['#ffe919', '#61fcff', '#fe4470', '#fff', '#ff8a09', '#b6ff67', '#fc70ff'];
  const w = canvas.width = innerWidth;
  const h = canvas.height = innerHeight;
  const size = Math.min(w,h) * .016;
  const papers = Array.from({length: 155}, (_, i) => {
    const side = i%2 * 2 - 1;
    return {
      x: w * (.5 - side * .44), vx: side * w * (.08 + Math.random() * .43),
      vy: -h * (1.05 + Math.random() * .92), delay: Math.random() * .27,
      speed: 6 + Math.random() * 12, color: colors[i % colors.length]
    };
  });
  const startTime = performance.now();
  function draw(now) {
    const time = (now - startTime)/1000;
    ctx.clearRect(0, 0, w, h);
    for (const p of papers) {
      const t = time - p.delay;
      if (t < 0) continue;
      ctx.save();
      ctx.translate(p.x + p.vx * t, h * (.8 + .99*t*t) + p.vy*t);
      ctx.rotate(t * p.speed);
      ctx.fillStyle = p.color;
      ctx.fillRect(-size/2, -size/4, size, size * .64 * Math.sin(p.speed * t));
      ctx.restore();
    }
    if (time < 2.6) partyFrame = requestAnimationFrame(draw);
  }
  partyFrame = requestAnimationFrame(draw);
}

function closeMenu() {
  menu.hidden = true;
  modeButton.setAttribute('aria-expanded', 'false');
}

function choose(index) {
  if (round) return;
  closeMenu();
  mode = modes[index];
  const name = choices[index].querySelector('span').firstChild.textContent;
  modeButton.querySelector('span').textContent = name;
  modeButton.setAttribute('aria-label', '切换模式，当前为' + name);
  choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === index)));
  wheel.dataset.mode = mode;
  clearResult();
  drawFace();
  show(0, 0);
  replayLabel('开始抽奖');
}

function toggleMenu() {
  if (!menu.hidden) return closeMenu();
  modeButton.setAttribute('aria-expanded', 'true');
  menu.hidden = false;
  choices[modes.indexOf(mode)].focus({preventScroll: true});
}
modeButton.addEventListener('click', toggleMenu);
choices.forEach((button, index) => button.addEventListener('click', () => choose(index)));
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.mode-picker')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.mode-picker')) closeMenu();
});

const fullscreen = $('#fullscreen');
const root = document.documentElement;
const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
fullscreen.hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function syncFullscreen() {
  const full = isFullscreen();
  fullscreen.title = full ? '退出全屏 (F)' : '进入全屏 (F)';
  fullscreen.setAttribute('aria-pressed', String(full));
  fullscreen.querySelector('use').setAttribute('href', full ? '#shrink' : '#expand');
}
fullscreen.addEventListener('click', async () => {
  if (fullscreen.hidden) return;
  try {
    if (isFullscreen()) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch {
    fullscreen.title = '当前浏览器无法切换全屏';
  }
});
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);

spin.addEventListener('click', () => round ? stopEarly() : start());
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const key = event.key.toLowerCase();
  if (!menu.hidden) {
    if (key === 'escape') {
      closeMenu();
      modeButton.focus();
      return;
    }
    if (key === 'arrowup' || key === 'arrowdown') {
      event.preventDefault();
      const i = choices.indexOf(document.activeElement);
      choices[(i + (key === 'arrowup' ? 3 : 1)) % choices.length].focus();
      return;
    }
    if (key === ' ') return;
  }
  if (key === ' ') event.preventDefault();
  if (event.repeat) return;
  if (key === ' ') spin.click();
  else if (/^[1-4]$/.test(key)) choose(Number(key) - 1);
  else if (key === 'm') sound.click();
  else if (key === 'f') fullscreen.click();
});

decorate();
choose(0);

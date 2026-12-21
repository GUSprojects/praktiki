// One continuous drawing, from the tiny mark to the setting sun.
(() => {
  const canvas = document.querySelector('.sky');
  const ctx = canvas.getContext('2d');
  ctx.scale(3, 3);
  ctx.lineCap = 'round';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = x => (x = Math.min(1, Math.max(0, x)), x*x*x*(10+x*(-15+6*x)));
  const {sin} = Math;
  let frame, progress = 0, target = 0;

  function draw(t) {
    progress = t;
    const expand = ease(t / 1.05);
    const sink = ease((t - .37) / 1.85);
    const drift = ease((t - .1) / 3);
    const horizon = 66 + expand * 30;
    const radius = 9 + expand * 28;
    ctx.clearRect(0, 0, 260, 148);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 260, horizon);
    ctx.clip();
    ctx.fillStyle = '#ffd294';
    ctx.beginPath();
    ctx.arc(130, horizon - radius + 2 + 29*sink, radius, 0, 2*Math.PI);
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < 6; i++) {
      const k = ease((t - .08 - i*.055) / (1.1 + i*.04));
      if (!k && i > 1) continue;
      const width = i ? (i === 1 ? 10 : 0) + (103-i*11)*k : 16 + 98*ease(t/1.26);
      const offset = k * (i ? 11*sin(i*3.8+drift*5) : 0);
      const level = horizon + 1.7 + i*(4.3+2.1*k);
      function wave(x, half, color, alpha, weight) {
        ctx.beginPath();
        for (let j = -56; j <= 56; j++) {
          const point = x + j*half/56;
          const u = (point-offset)/width;
          const y = level + k*((1.5+i*.39)*sin(u*4.2+i*1.22+5*drift)+.44*sin(u*8+i*1.2-3.9*drift));
          ctx.lineTo(130+point, y);
        }
        ctx.lineWidth = weight;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
      wave(offset,width,'#93e5ce',(.92-.125*i)*(i<2?1:k),1.1-i*.08);
      if (i && k) wave(k*6*sin(i*4-drift*3.2),(23-i*3.5)*k,'#ffd294',k*(1-i*.08),1.32);
    }
    ctx.globalAlpha = 1;
  }

  window.sunset = function (open, instant = false) {
    cancelAnimationFrame(frame);
    target = open ? 3.1 : 0;
    if (instant || reduced.matches || progress === target) return draw(target);
    const start = performance.now(), from = progress;
    function animate(now) {
      const fraction = Math.min(1, Math.max(0, now-start)/(open ? (target-from)*1000 : 420));
      draw(from + (target-from)*fraction);
      if (fraction < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  };
  reduced.addEventListener('change', () => window.sunset(!!target, true));
  window.sunset(!!document.querySelector('.library'));
})();

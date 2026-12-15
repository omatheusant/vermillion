const duration = 750;
let audio: AudioContext | undefined;

// Retoma o contexto no gesto do leitor, inclusive se a renderização demorar.
export function preparePaperSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {
    // Áudio opcional.
  }
}

function rustle() {
  try {
    const ctx = audio;
    const prefs = JSON.parse(localStorage.getItem("vermillion:ambient") || "{}");
    if (!ctx || ctx.state !== "running" || prefs.muted || prefs.clicks === false || prefs.volume === 0) return;
    const seconds = duration / 1000;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    const pitch = 0.9 + Math.random() * 0.2;
    let rasp = 0;
    for (let i = 0; i < samples.length; i++) {
      if (i % 320 === 0) rasp = 0.55 + Math.random() * 0.45;
      samples[i] = (Math.random() * 2 - 1) * rasp;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.72;
    const gain = ctx.createGain();
    const level = Math.min(1, prefs.volume ?? 0.35) * 0.16;
    const t = ctx.currentTime;
    // Primeiro a borda desliza, depois a folha se acomoda.
    filter.frequency.setValueAtTime(740 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(3300 * pitch, t + 0.24);
    filter.frequency.exponentialRampToValueAtTime(530 * pitch, t + seconds);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.16);
    gain.gain.linearRampToValueAtTime(level * 0.23, t + 0.38);
    gain.gain.linearRampToValueAtTime(level * 0.86, t + 0.53);
    gain.gain.linearRampToValueAtTime(0, t + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    return () => source.stop();
  } catch {
    // A leitura funciona mesmo sem acesso ao áudio ou ao armazenamento local.
  }
}

// A página de destino já está pintada abaixo da atual. Recortamos a frente
// ao longo de uma curva e desenhamos apenas o verso da dobra no canvas auxiliar.
export function turnPaper(front: HTMLElement, fold: HTMLCanvasElement, back: boolean, finish: () => void) {
  const source = front.querySelector("canvas");
  const ctx = fold.getContext("2d");
  if (!source || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }
  const w = front.clientWidth,
    h = front.clientHeight;
  const ratio = Math.min(devicePixelRatio, 1.5);
  fold.width = Math.ceil(w * ratio);
  fold.height = Math.ceil(h * ratio);

  const stop = rustle();
  const start = performance.now();
  let frame = 0;
  const x = (value: number) => (back ? w - value : value);

  // Faixas alinhadas aos pixels físicos evitam linhas escuras de sobreposição.
  const rows = Math.min(140, fold.height);
  const light = ctx.createLinearGradient(-1, 0, 0.63, 0);
  light.addColorStop(0, "rgba(0,0,0,0)");
  light.addColorStop(0.14, "rgba(34,17,10,.24)");
  light.addColorStop(0.42, "rgba(255,244,223,.19)");
  light.addColorStop(0.58, "rgba(255,255,255,.36)");
  light.addColorStop(0.62, "rgba(24,10,7,.42)");
  light.addColorStop(1, "rgba(0,0,0,0)");
  const draw = (now: number) => {
    const time = Math.min(1, Math.max(0, (now - start) / duration));
    const progress = (1 - Math.cos(time * Math.PI)) / 2;
    const lift = Math.sin(progress * Math.PI);
    const edge = w * (1 - progress);
    const radius = w * 0.16 * lift;
    const points = [x(0) + "px 0"];
    ctx.clearRect(0, 0, fold.width, fold.height);
    for (let i = 0; i <= rows; i++) {
      const y = i / rows;
      const crease = edge + radius * (0.32 * Math.sin(y * Math.PI) - 0.4 * y);
      const curl = radius * (0.66 + 0.38 * y);
      if (i % 5 === 0 || i === rows) points.push(x(crease) + "px " + y * h + "px");
      if (i === rows || curl < 0.1) continue;
      const top = Math.round(y * fold.height);
      const height = Math.round(((i + 1) * fold.height) / rows) - top;
      ctx.save();
      ctx.setTransform(((back ? -1 : 1) * curl * fold.width) / w, 0, 0, 1, (x(crease) * fold.width) / w, top);
      // A textura do verso acompanha a dobra sem alterar as cores da página plana.
      ctx.save();
      ctx.scale(back ? 1 : -1, 1);
      ctx.globalAlpha = 0.68;
      ctx.drawImage(
        source,
        ((back ? w - crease - curl : crease) * source.width) / w,
        y * source.height,
        (curl * source.width) / w,
        source.height / rows,
        back ? -1 : 0,
        0,
        1,
        height,
      );
      ctx.restore();
      ctx.fillStyle = light;
      ctx.fillRect(-1, 0, 1.63, height);
      ctx.restore();
    }
    front.style.clipPath = "polygon(" + points.join(",") + "," + x(0) + "px 100%)";
    if (time < 1) frame = requestAnimationFrame(draw);
    else finish();
  };
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    stop?.();
    front.style.clipPath = "";
    fold.width = fold.height = 0;
  };
}

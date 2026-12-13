// Sopro sintetizado localmente. O ganho de saída já acompanha o volume do site.
export function startReaderWind(ctx: AudioContext, output: GainNode) {
  let timer: number | undefined;
  let active: AudioBufferSourceNode | undefined;

  function breathe() {
    if (document.hidden || active || ctx.state !== "running") return;
    const duration = 3.2 + Math.random() * 1.3;
    const buffer = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    const wind = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    source.buffer = buffer;
    wind.type = "bandpass";
    wind.Q.value = 0.85;
    wind.frequency.setValueAtTime(260 + Math.random() * 80, now);
    wind.frequency.linearRampToValueAtTime(480 + Math.random() * 120, now + duration * .48);
    wind.frequency.linearRampToValueAtTime(220, now + duration);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(.04 + Math.random() * .015, now + duration * .43);
    envelope.gain.linearRampToValueAtTime(0, now + duration);
    source.connect(wind).connect(envelope).connect(output);
    source.onended = () => {
      source.disconnect();
      wind.disconnect();
      envelope.disconnect();
      if (active === source) active = undefined;
    };
    active = source;
    source.start(now);
  }

  function stop() {
    window.clearInterval(timer);
    active?.stop();
    active = undefined;
  }

  function sync() {
    stop();
    if (!document.hidden) timer = window.setInterval(breathe, 10_000);
  }

  sync();
  document.addEventListener("visibilitychange", sync);
  return () => {
    document.removeEventListener("visibilitychange", sync);
    stop();
  };
}

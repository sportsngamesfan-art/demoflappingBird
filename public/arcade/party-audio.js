export function createBeeper(button, key) {
  let audio;
  let muted = false;
  try { muted = localStorage.getItem(key) === 'true'; } catch {}
  const render = () => {
    button.textContent = muted ? 'Unmute' : 'Mute';
    button.setAttribute('aria-pressed', String(muted));
  };
  button.onclick = () => {
    muted = !muted;
    try { localStorage.setItem(key, String(muted)); } catch {}
    render();
  };
  render();
  return (pitch = 550) => {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const note = audio.createOscillator();
      const gain = audio.createGain();
      const time = audio.currentTime;
      note.frequency.value = pitch;
      gain.gain.setValueAtTime(.08, time);
      gain.gain.exponentialRampToValueAtTime(.001, time + .12);
      note.connect(gain);
      gain.connect(audio.destination);
      note.start();
      note.stop(time + .13);
    } catch {}
  };
}

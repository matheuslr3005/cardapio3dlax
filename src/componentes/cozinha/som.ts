"use client";

let audio: AudioContext | null = null;

/** O navegador só deixa tocar som depois de um toque na tela: chame dentro de um clique. */
export async function ligarSom() {
  audio ??= new AudioContext();
  await audio.resume();
}

export const somLigado = () => audio?.state === "running";

/** Duas notas curtas, como a campainha do balcão. */
export function tocarCampainha() {
  if (!audio || !somLigado()) return;
  const inicio = audio.currentTime;
  [988, 1319].forEach((frequencia, i) => {
    const nota = audio!.createOscillator();
    const volume = audio!.createGain();
    const quando = inicio + i * 0.18;
    nota.type = "triangle";
    nota.frequency.value = frequencia;
    volume.gain.setValueAtTime(0.0001, quando);
    volume.gain.exponentialRampToValueAtTime(0.7, quando + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, quando + 0.7);
    nota.connect(volume).connect(audio!.destination);
    nota.start(quando);
    nota.stop(quando + 0.75);
  });
}

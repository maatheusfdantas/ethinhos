export const inicioDoDia = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
/** 0 = segunda. */
export const diaSem = (d) => (new Date(d).getDay() + 6) % 7;
/** Foto enviada pela pessoa: até 960 px e JPEG leve, como na tela antiga. */
export async function reduzFoto(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 960 / i.width), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

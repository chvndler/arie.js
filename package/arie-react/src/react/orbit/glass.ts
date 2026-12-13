// Cache the frosted layers at backing-store resolution. Only the light moves.
export function glassWord(
  word: string,
  width: number,
  height: number,
  dpr: number
) {
  const layer = document.createElement('canvas');
  layer.width = Math.round(width * dpr);
  layer.height = Math.round(height * dpr);
  const ctx = layer.getContext('2d');
  if (!ctx || !word.trim()) return layer;
  ctx.translate(layer.width / 2, layer.height / 2);
  ctx.rotate(-Math.PI / 180);
  const font = 'Georgia, "Times New Roman", serif';
  ctx.font = '100px ' + font;
  const size = Math.min(
    layer.height * 0.45,
    (layer.width * 82) / Math.max(1, ctx.measureText(word).width)
  );
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(word).width + size * 0.52;
  const h = size * 1.35;
  const gradient = (top: string, bottom: string) => {
    const g = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.45);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  };
  ctx.save();
  ctx.shadowBlur = size * 0.25;
  ctx.shadowOffsetY = size * 0.1;
  ctx.shadowColor = 'rgba(30,35,50,.13)';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.21);
  ctx.fillStyle = gradient('#fff', '#f1f1f3');
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = gradient('#fff', '#ffffff99');
  ctx.lineWidth = dpr;
  ctx.stroke();
  const ink = '#1b1b1b';
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.14;
  ctx.filter = `blur(${size * 0.1}px)`;
  ctx.fillText(word, 0, 0);
  ctx.filter = `blur(${size * 0.024}px)`;
  ctx.fillText(word, -size * 0.022, size * 0.022);
  ctx.fillText(word, size * 0.022, -size * 0.022);
  ctx.globalAlpha = 1;
  ctx.fillStyle = gradient('transparent', ink);
  ctx.fillText(word, 0, 0);
  ctx.filter = 'none';
  ctx.fillStyle = gradient(ink, 'transparent');
  ctx.fillText(word, 0, 0);
  ctx.fillStyle = gradient('#ffffff45', 'transparent');
  ctx.fillRect(
    -w / 2 + size * 0.05,
    -h / 2 + size * 0.12,
    w - size * 0.1,
    h * 0.28
  );
  return layer;
}

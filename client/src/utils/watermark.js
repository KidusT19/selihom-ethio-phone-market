/**
 * Stamps a clean "Super Phone Market" top-left badge watermark onto uploaded photos
 * using an offscreen Canvas so channel/web photos stay branded and consistent.
 */
export async function applyMarketWatermark(file, label = 'Super Phone Market') {
  if (!file || !file.type.startsWith('image/')) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const fontSize = Math.max(16, Math.round(width * 0.032));
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const textWidth = ctx.measureText(label).width;
        const padX = Math.round(fontSize * 0.8);
        const padY = Math.round(fontSize * 0.45);
        const boxW = textWidth + padX * 2;
        const boxH = fontSize + padY * 2;
        const margin = Math.round(width * 0.03);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(margin, margin, boxW, boxH, 10);
        ctx.fill();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, margin + padX, margin + boxH / 2 + 1);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const safeName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], safeName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.9
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

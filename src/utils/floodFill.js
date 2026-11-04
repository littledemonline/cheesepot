// 4-way Queue-based Flood Fill Algorithm for HTML5 Canvas

function hexToRgba(hex, alpha = 255) {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  const num = parseInt(c, 16);
  return [
    (num >> 16) & 255,
    (num >> 8) & 255,
    num & 255,
    Math.round(alpha)
  ];
}

function colorMatch(a, b, tolerance = 32) {
  return (
    Math.abs(a[0] - b[0]) <= tolerance &&
    Math.abs(a[1] - b[1]) <= tolerance &&
    Math.abs(a[2] - b[2]) <= tolerance &&
    Math.abs(a[3] - b[3]) <= tolerance
  );
}

export function floodFill(ctx, startX, startY, fillColorHex, opacity = 1.0) {
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;

  startX = Math.floor(startX);
  startY = Math.floor(startY);

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const targetAlpha = Math.round(opacity * 255);
  const fillColor = hexToRgba(fillColorHex, targetAlpha);

  const startIdx = (startY * width + startX) * 4;
  const startColor = [
    data[startIdx],
    data[startIdx + 1],
    data[startIdx + 2],
    data[startIdx + 3]
  ];

  // If start color is already close to fill color, do nothing
  if (colorMatch(startColor, fillColor, 5)) return;

  const pixelQueue = [[startX, startY]];
  const visited = new Uint8Array(width * height);

  while (pixelQueue.length > 0) {
    const [x, y] = pixelQueue.pop();
    const idx = y * width + x;

    if (visited[idx]) continue;
    visited[idx] = 1;

    const currentIdx = idx * 4;
    const currentColor = [
      data[currentIdx],
      data[currentIdx + 1],
      data[currentIdx + 2],
      data[currentIdx + 3]
    ];

    if (!colorMatch(currentColor, startColor, 35)) continue;

    // Set pixel to fill color
    data[currentIdx] = fillColor[0];
    data[currentIdx + 1] = fillColor[1];
    data[currentIdx + 2] = fillColor[2];
    data[currentIdx + 3] = fillColor[3];

    if (x > 0 && !visited[y * width + (x - 1)]) {
      pixelQueue.push([x - 1, y]);
    }
    if (x < width - 1 && !visited[y * width + (x + 1)]) {
      pixelQueue.push([x + 1, y]);
    }
    if (y > 0 && !visited[(y - 1) * width + x]) {
      pixelQueue.push([x, y - 1]);
    }
    if (y < height - 1 && !visited[(y + 1) * width + x]) {
      pixelQueue.push([x, y + 1]);
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

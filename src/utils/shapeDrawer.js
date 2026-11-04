// Geometric Shape Renderer for HTML5 Canvas

// Draw Circle or Ellipse
export function drawCircle(ctx, startX, startY, currentX, currentY, fill = false) {
  const radiusX = Math.abs(currentX - startX) / 2;
  const radiusY = Math.abs(currentY - startY) / 2;
  const centerX = Math.min(startX, currentX) + radiusX;
  const centerY = Math.min(startY, currentY) + radiusY;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  if (fill) ctx.fill();
  ctx.stroke();
}

// Draw Regular Polygon (e.g. Triangle: 3, Square: 4, Pentagon: 5, Hexagon: 6)
export function drawPolygon(ctx, startX, startY, currentX, currentY, sides = 3, fill = false) {
  const radius = Math.hypot(currentX - startX, currentY - startY);
  if (radius < 2) return;

  const angleStep = (Math.PI * 2) / sides;
  const initialAngle = Math.atan2(currentY - startY, currentX - startX) - Math.PI / 2;

  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = initialAngle + i * angleStep;
    const x = startX + radius * Math.cos(angle);
    const y = startY + radius * Math.sin(angle);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  if (fill) ctx.fill();
  ctx.stroke();
}

// Draw Multi-pointed Star (e.g., 5-point star)
export function drawStar(ctx, startX, startY, currentX, currentY, points = 5, fill = false) {
  const outerRadius = Math.hypot(currentX - startX, currentY - startY);
  if (outerRadius < 3) return;
  const innerRadius = outerRadius * 0.45;

  const angleStep = Math.PI / points;
  const initialAngle = Math.atan2(currentY - startY, currentX - startX) - Math.PI / 2;

  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = (i % 2 === 0) ? outerRadius : innerRadius;
    const angle = initialAngle + i * angleStep;
    const x = startX + r * Math.cos(angle);
    const y = startY + r * Math.sin(angle);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  if (fill) ctx.fill();
  ctx.stroke();
}

import type { Map as LibreMap } from 'maplibre-gl';
import type { TravelMark } from '../domain/journal';

export const travelColors = {
  visited: { fill: '#10483f', symbol: '#49d6a6' },
  want: { fill: '#133f66', symbol: '#78b7ff' },
  dream: { fill: '#3c345d', symbol: '#c4b2ff' },
};

export function travelIcon({ visited, wish }: TravelMark) {
  return wish ? (visited ? `visited-${wish}` : wish) : 'visited';
}

export function addTravelImages(map: LibreMap) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 48;
  const pen = canvas.getContext('2d');
  if (!pen) return;

  for (const icon of ['visited', 'want', 'dream', 'visited-want', 'visited-dream'] as const) {
    if (map.hasImage(icon)) continue;
    const shape = icon === 'visited-want' ? 'want' : icon === 'visited-dream' ? 'dream' : icon;
    pen.clearRect(0, 0, 48, 48);
    pen.save();
    pen.scale(2, 2);
    pen.beginPath();
    pen.arc(12, 12, 10, 0, 2 * Math.PI);
    pen.fillStyle = '#111e2b';
    pen.fill();
    pen.strokeStyle = icon.startsWith('visited') ? travelColors.visited.symbol : travelColors[shape].symbol;
    pen.lineWidth = 1.4;
    pen.stroke();

    pen.beginPath();
    pen.strokeStyle = travelColors[shape].symbol;
    pen.lineWidth = 1.7;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    if (shape === 'visited') {
      pen.moveTo(7.6, 12.2);
      pen.lineTo(10.6, 15.2);
      pen.lineTo(16.5, 9.1);
    } else if (shape === 'want') {
      pen.moveTo(8.3, 6.9);
      pen.lineTo(15.7, 6.9);
      pen.lineTo(15.7, 17);
      pen.lineTo(12, 14.2);
      pen.lineTo(8.3, 17);
      pen.closePath();
    } else {
      for (let point = 0; point < 10; point++) {
        const angle = point * Math.PI / 5 - Math.PI / 2;
        const radius = point % 2 ? 2.6 : 5.6;
        const x = 12 + radius * Math.cos(angle);
        const y = 12 + radius * Math.sin(angle);
        if (point === 0) pen.moveTo(x, y);
        else pen.lineTo(x, y);
      }
      pen.closePath();
    }
    pen.stroke();
    pen.restore();
    map.addImage(icon, pen.getImageData(0, 0, 48, 48), { pixelRatio: 2 });
  }
}

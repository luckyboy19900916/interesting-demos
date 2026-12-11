// What the shop has that is warm: as things to hold, and as pictures on buttons.
import { Kit } from './kit.js';

const INK = '#231b3a';
export const FOOD = { bun: { name: '热包子', verb: '想吃' }, milk: { name: '热牛奶', verb: '想喝' }, rice: { name: '饭团', verb: '想吃' }, soup: { name: '红豆汤', verb: '想喝' } };
export function model(kind) {
  const k = new Kit(); const w = 0.62;
  if (kind === 'bun') { k.ball(0, 0.10, 0, 0.17, 0xfff0dc, w, [1.1, 0.8, 1.1]); k.ball(0, 0.235, 0, 0.04, 0xf2d9b8, w); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.rod([Math.cos(a) * 0.03, 0.236, Math.sin(a) * 0.03], [Math.cos(a) * 0.12, 0.19, Math.sin(a) * 0.12], 0.009, 0xe0bb90, w, 5); } }
  if (kind === 'milk') { k.cyl(0, 0, 0, 0.115, 0.24, 0xe9823c, w, 0.13); k.cyl(0, 0.215, 0, 0.11, 0.03, 0xfffaf0, w, 0.11); k.ring(0.16, 0.12, 0, 0.065, 0.022, 0xe9823c, 0, 0, w); }
  if (kind === 'rice') { const g = new Kit(); g.cyl(0, -0.07, 0, 0.2, 0.14, 0xfdfaf2, w, 0.2, 3); k.ball(0, 0.22, 0, 0.1, 0xfdfaf2, w, [1, 1, 0.75], 0.37); for (const s of [-1, 1]) k.ball(s * 0.095, 0.08, 0, 0.1, 0xfdfaf2, w, [1, 0.9, 0.75], 0.37); k.ball(0, 0.13, 0, 0.115, 0xfdfaf2, w, [1, 1, 0.68], 0.37); k.box(0, -0.005, 0, 0.13, 0.13, 0.175, 0x27304a, w); }
  if (kind === 'soup') { k.cyl(0, 0, 0, 0.09, 0.03, 0x2f9a72, w); k.cyl(0, 0.03, 0, 0.10, 0.14, 0xd9483f, w, 0.2); k.cyl(0, 0.155, 0, 0.185, 0.02, 0x7a3038, w); for (let i = 0; i < 5; i++) k.ball(Math.cos(i * 1.256) * 0.09, 0.178, Math.sin(i * 1.256) * 0.09, 0.03, 0xa8485a, w); }
  return k.mesh();
}
/** The same things drawn for a button, 200 by 200. */
export function picture(canvas, kind) {
  canvas.width = canvas.height = 200; const q = canvas.getContext('2d'); q.lineJoin = q.lineCap = 'round'; q.strokeStyle = INK; q.lineWidth = 8;
  const shape = (f, fill, line = true) => { q.beginPath(); f(q); q.fillStyle = fill; q.fill(); if (line) q.stroke(); }; const steam = (xs, y) => { q.save(); q.strokeStyle = '#c9b9a8'; q.lineWidth = 6; for (const x of xs) { q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + 10, y - 9, x - 10, y - 19, x, y - 28); q.stroke(); } q.restore(); };
  const face = (x, y) => { q.fillStyle = INK; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(x + s * 20, y, 5, 7, 0, 0, 7); q.fill(); } q.fillStyle = '#f7a08c'; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(x + s * 36, y + 11, 9, 6, 0, 0, 7); q.fill(); } q.save(); q.lineWidth = 5; q.beginPath(); q.arc(x, y + 6, 7, 0.3, Math.PI - 0.3); q.stroke(); q.restore(); };
  if (kind === 'bun') { steam([72, 100, 128], 50); shape((c) => { c.moveTo(28, 140); c.bezierCurveTo(24, 92, 70, 66, 100, 60); c.bezierCurveTo(130, 66, 176, 92, 172, 140); c.bezierCurveTo(168, 166, 32, 166, 28, 140); }, '#fff3e0'); q.save(); q.lineWidth = 5; for (const s of [-1, 0, 1]) { q.beginPath(); q.moveTo(100, 62); q.quadraticCurveTo(100 + s * 16, 72, 100 + s * 30, 92 - Math.abs(s) * 6); q.stroke(); } q.restore(); face(100, 120); }
  if (kind === 'milk') { steam([76, 104], 48); q.lineWidth = 14; q.beginPath(); q.arc(146, 112, 26, -1.4, 1.5); q.stroke(); q.strokeStyle = '#f08a3c'; q.lineWidth = 0.1; q.strokeStyle = INK; q.lineWidth = 8; shape((c) => { c.moveTo(38, 72); c.lineTo(146, 72); c.lineTo(138, 154); c.quadraticCurveTo(136, 168, 120, 168); c.lineTo(64, 168); c.quadraticCurveTo(48, 168, 46, 154); c.closePath(); }, '#f08a3c'); shape((c) => c.ellipse(92, 72, 54, 15, 0, 0, 7), '#fffaf0'); face(92, 118); }
  if (kind === 'rice') { shape((c) => { c.moveTo(100, 30); c.quadraticCurveTo(122, 32, 136, 60); c.lineTo(174, 132); c.quadraticCurveTo(184, 166, 150, 168); c.lineTo(50, 168); c.quadraticCurveTo(16, 166, 26, 132); c.lineTo(64, 60); c.quadraticCurveTo(78, 32, 100, 30); }, '#fdfaf2'); shape((c) => c.roundRect(68, 130, 64, 38, 4), '#2c3552'); face(100, 96); }
  if (kind === 'soup') { steam([70, 100, 130], 58); shape((c) => { c.moveTo(22, 92); c.quadraticCurveTo(26, 164, 78, 166); c.lineTo(122, 166); c.quadraticCurveTo(174, 164, 178, 92); c.closePath(); }, '#e0564a'); shape((c) => c.ellipse(100, 92, 78, 24, 0, 0, 7), '#7d3440'); q.save(); q.lineWidth = 4; for (const [x, y] of [[62, 92], [86, 100], [112, 86], [136, 96], [100, 80]]) shape((c) => c.ellipse(x, y, 11, 8, 0, 0, 7), '#c25a6a'); q.restore(); face(100, 136); }
  if (kind === 'mother') { shape((c) => { c.moveTo(34, 176); c.bezierCurveTo(38, 132, 162, 132, 166, 176); c.closePath(); }, '#fcf6ea'); shape((c) => c.ellipse(100, 84, 62, 60, 0, 0, 7), '#4a86c8'); shape((c) => c.ellipse(100, 92, 48, 46, 0, 0, 7), '#fcf6ea'); shape((c) => { c.moveTo(100, 144); c.lineTo(74, 132); c.lineTo(72, 160); c.closePath(); c.moveTo(100, 144); c.lineTo(126, 132); c.lineTo(128, 160); c.closePath(); }, '#4a86c8'); face(100, 86); shape((c) => c.ellipse(100, 108, 20, 10, 0, 0, 7), '#f08a3c'); q.save(); q.lineWidth = 4; q.beginPath(); q.moveTo(82, 108); q.quadraticCurveTo(100, 115, 118, 108); q.stroke(); q.restore(); }
  return canvas;
}

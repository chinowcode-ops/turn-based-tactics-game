// All drawing for Taktik Senja: the dusk sky, the kampung rooftops, the
// tactics board with its obstacles and range overlays, the fighters with
// their own silhouettes and HP bars, the side panel with the turn order,
// and the title, level-clear, victory, defeat and pause screens.

import { BOARD, BUTTON_END, FIELD, LEVELS, PALETTE, PANEL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LEVELCLEAR = 'levelclear';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

function tileX(x) {
  return BOARD.x + x * BOARD.cell;
}

function tileY(y) {
  return BOARD.y + y * BOARD.cell;
}

function tileCenter(x, y) {
  return { x: tileX(x) + BOARD.cell / 2, y: tileY(y) + BOARD.cell / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour;
  ctx.font = `${weight ?? 600} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Each kind's silhouette, drawn in dark ink on its coloured token. */
function drawGlyph(ctx, kind, cx, cy, r) {
  ctx.strokeStyle = '#241c2e';
  ctx.fillStyle = '#241c2e';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (kind === 'pendekar') {
    // A sword, point up-right.
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy + r * 0.5);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.15, cy + r * 0.05);
    ctx.lineTo(cx + r * 0.45, cy - r * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - r * 0.5, cy + r * 0.55, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'pemanah') {
    // A bow with its string.
    ctx.beginPath();
    ctx.arc(cx - r * 0.25, cy, r * 0.6, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.25 + r * 0.42, cy - r * 0.55);
    ctx.lineTo(cx - r * 0.25 + r * 0.42, cy + r * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.1, cy);
    ctx.lineTo(cx + r * 0.65, cy);
    ctx.stroke();
  } else if (kind === 'dukun') {
    // A staff topped with a healing orb.
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.6);
    ctx.lineTo(cx, cy - r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.45, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - r * 0.45, cy + r * 0.45, r * 0.12, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.45, cy + r * 0.45, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tikus') {
    // Two round ears and whiskers.
    ctx.beginPath();
    ctx.arc(cx - r * 0.45, cy - r * 0.5, r * 0.28, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.45, cy - r * 0.5, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy + r * 0.15);
    ctx.lineTo(cx - r * 0.15, cy + r * 0.3);
    ctx.moveTo(cx + r * 0.7, cy + r * 0.15);
    ctx.lineTo(cx + r * 0.15, cy + r * 0.3);
    ctx.stroke();
  } else if (kind === 'begundal') {
    // A heavy club.
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + r * 0.5);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.5, cy - r * 0.5, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Siluman: two glowing eyes in the dark.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.3, cy - r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241c2e';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.4, cy + r * 0.4);
    ctx.quadraticCurveTo(cx, cy + r * 0.15, cx + r * 0.4, cy + r * 0.4);
    ctx.stroke();
  }
}

function drawObstacle(ctx, kind, cx, cy) {
  if (kind === 'bambu') {
    ctx.strokeStyle = '#3f7a3a';
    ctx.lineWidth = 5;
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, cy + 24);
      ctx.lineTo(cx + off - 3, cy - 22);
      ctx.stroke();
    }
    ctx.strokeStyle = '#7ddc7a';
    ctx.lineWidth = 2;
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, cy - 22);
      ctx.quadraticCurveTo(cx + off + 12, cy - 32, cx + off + 20, cy - 26);
      ctx.stroke();
    }
  } else if (kind === 'batu') {
    ctx.fillStyle = '#6d6a72';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d8a93';
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy + 3, 13, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rumah kampung: brown walls, a tiled roof, one warm window.
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(cx - 22, cy - 4, 44, 26);
    ctx.fillStyle = '#b3543f';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 4);
    ctx.lineTo(cx, cy - 26);
    ctx.lineTo(cx + 26, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(cx - 6, cy + 6, 12, 12);
  }
}

function drawUnit(ctx, unit, selected, isCurrent) {
  const c = tileCenter(unit.x, unit.y);
  const r = 22;
  if (isCurrent) {
    ctx.fillStyle = PALETTE.playerRing;
    ctx.beginPath();
    ctx.moveTo(c.x - 10, c.y - r - 12);
    ctx.lineTo(c.x + 10, c.y - r - 12);
    ctx.lineTo(c.x, c.y - r - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(c.x, c.y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? '#241c2e' : '#3a0d0d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = unit.colour;
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (isCurrent) {
    ctx.strokeStyle = PALETTE.playerRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawGlyph(ctx, unit.kind, c.x, c.y, r * 0.75);
  // HP bar above the token.
  const bw = 46;
  const pct = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(c.x - bw / 2, c.y - r - 16, bw, 7);
  ctx.fillStyle = pct > 0.5 ? '#7ddc7a' : pct > 0.25 ? '#f2b544' : '#e5534b';
  ctx.fillRect(c.x - bw / 2 + 1, c.y - r - 15, (bw - 2) * pct, 5);
  text(ctx, `${unit.hp}/${unit.maxHp}`, c.x, c.y - r - 21, 10, '#f4ead8', 'center', 700);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.45, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun over the rooftops.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 120, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,122,0.25)';
    ctx.beginPath();
    ctx.arc(1080, 120, 70, 0, Math.PI * 2);
    ctx.fill();
    // Kampung rooftops along the horizon behind the board.
    ctx.fillStyle = '#3a2430';
    for (let i = 0; i < 9; i += 1) {
      const x = 40 + i * 140;
      ctx.beginPath();
      ctx.moveTo(x, 74);
      ctx.lineTo(x + 55, 34);
      ctx.lineTo(x + 110, 74);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTopBar(state, best) {
    ctx.fillStyle = 'rgba(20,12,28,0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    text(ctx, 'TAKTIK SENJA', 28, 26, 26, '#ffd27a', 'left', 800);
    text(ctx, '— Perang Kampung', 218, 27, 18, PALETTE.text, 'left', 600);
    const level = LEVELS[state.level];
    text(ctx, `Peta ${state.level + 1}/3 · ${level.name}`, 28, 50, 13, PALETTE.muted, 'left', 600);
    text(ctx, `Ronde ${state.round}`, 640, 26, 16, PALETTE.text, 'right', 700);
    text(ctx, `Skor ${state.score}   Terbaik ${Math.max(best, state.score)}`, 640, 50, 13, PALETTE.muted, 'right', 600);
    text(ctx, `Musuh tersisa: ${state.units.filter((u) => u.alive && u.side === 'enemy').length}   Regu: ${state.units.filter((u) => u.alive && u.side === 'player').length}`, 1252, 26, 15, PALETTE.text, 'right', 700);
    text(ctx, state.screen === 'play' ? 'Klik unitmu, lalu petak biru untuk gerak, musuh merah untuk serang' : state.message, 1252, 50, 12, PALETTE.muted, 'right', 500);
  }

  function drawBoard(state, current, selected) {
    const boardW = BOARD.cols * BOARD.cell;
    const boardH = BOARD.rows * BOARD.cell;
    ctx.fillStyle = 'rgba(20,12,28,0.55)';
    roundRect(ctx, BOARD.x - 8, BOARD.y - 8, boardW + 16, boardH + 16, 10);
    ctx.fill();
    for (let y = 0; y < BOARD.rows; y += 1) {
      for (let x = 0; x < BOARD.cols; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.boardA : PALETTE.boardB;
        ctx.fillRect(tileX(x), tileY(y), BOARD.cell, BOARD.cell);
        ctx.strokeStyle = PALETTE.gridLine;
        ctx.lineWidth = 1;
        ctx.strokeRect(tileX(x) + 0.5, tileY(y) + 0.5, BOARD.cell - 1, BOARD.cell - 1);
      }
    }
    // Column / row labels.
    for (let x = 0; x < BOARD.cols; x += 1) text(ctx, String(x + 1), tileX(x) + BOARD.cell / 2, BOARD.y - 12, 11, PALETTE.muted, 'center', 600);
    for (let y = 0; y < BOARD.rows; y += 1) text(ctx, String.fromCharCode(65 + y), BOARD.x - 16, tileY(y) + BOARD.cell / 2, 11, PALETTE.muted, 'center', 600);

    // Range overlays for the selected player unit.
    if (selected !== null && selected.side === 'player' && state.screen === 'play') {
      const moves = state.__moves ?? [];
      for (const t of moves) {
        ctx.fillStyle = PALETTE.moveTile;
        ctx.fillRect(tileX(t.x) + 2, tileY(t.y) + 2, BOARD.cell - 4, BOARD.cell - 4);
        ctx.strokeStyle = PALETTE.moveEdge;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tileX(t.x) + 3.5, tileY(t.y) + 3.5, BOARD.cell - 7, BOARD.cell - 7);
      }
      const rangeTiles = state.__range ?? [];
      for (const t of rangeTiles) {
        ctx.fillStyle = 'rgba(255,160,60,0.10)';
        ctx.fillRect(tileX(t.x) + 2, tileY(t.y) + 2, BOARD.cell - 4, BOARD.cell - 4);
      }
      for (const t of state.__healTargets ?? []) {
        ctx.fillStyle = PALETTE.healTile;
        ctx.fillRect(tileX(t.x) + 2, tileY(t.y) + 2, BOARD.cell - 4, BOARD.cell - 4);
        ctx.strokeStyle = PALETTE.healEdge;
        ctx.lineWidth = 2;
        ctx.strokeRect(tileX(t.x) + 3.5, tileY(t.y) + 3.5, BOARD.cell - 7, BOARD.cell - 7);
      }
      for (const t of state.__attackTargets ?? []) {
        ctx.strokeStyle = PALETTE.attackEdge;
        ctx.lineWidth = 3;
        ctx.strokeRect(tileX(t.x) + 2.5, tileY(t.y) + 2.5, BOARD.cell - 5, BOARD.cell - 5);
      }
    }

    for (const o of state.obstacles) {
      const c = tileCenter(o.x, o.y);
      drawObstacle(ctx, o.kind, c.x, c.y);
    }

    // Enemies first, then players, so the player's tokens sit on top.
    for (const u of state.units) if (u.alive && u.side === 'enemy') drawUnit(ctx, u, false, current !== null && u.id === current.id);
    for (const u of state.units) if (u.alive && u.side === 'player') drawUnit(ctx, u, selected !== null && u.id === selected.id, current !== null && u.id === current.id);

    // Keyboard cursor.
    if (state.screen === 'play') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(tileX(state.cursor.x) + 1.5, tileY(state.cursor.y) + 1.5, BOARD.cell - 3, BOARD.cell - 3);
    }

    // Floating damage / heal numbers.
    for (const f of state.fx) {
      const c = tileCenter(f.x, f.y);
      const rise = f.age * 34;
      ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1);
      text(ctx, f.text, c.x, c.y - 34 - rise, 20, f.colour, 'center', 800);
      ctx.globalAlpha = 1;
    }
  }

  function drawPanel(state, current, selected) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
    ctx.stroke();

    let y = PANEL.y + 22;
    text(ctx, 'URUTAN GILIRAN', PANEL.x + 18, y, 13, '#ffd27a', 'left', 800);
    text(ctx, 'siapa jalan sekarang', PANEL.x + PANEL.w - 18, y, 11, PALETTE.muted, 'right', 500);
    y += 22;
    const orderUnits = state.order
      .map((id) => state.units.find((u) => u.id === id))
      .filter((u) => u !== undefined && u.alive);
    for (const u of orderUnits) {
      const isCurrent = current !== null && u.id === current.id;
      if (isCurrent) {
        ctx.fillStyle = 'rgba(255,210,122,0.16)';
        roundRect(ctx, PANEL.x + 10, y - 11, PANEL.w - 20, 22, 5);
        ctx.fill();
      }
      ctx.fillStyle = u.colour;
      ctx.beginPath();
      ctx.arc(PANEL.x + 26, y, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${u.name}${isCurrent ? '  ▶ JALAN' : ''}`, PANEL.x + 40, y, 13, isCurrent ? '#ffd27a' : PALETTE.text, 'left', isCurrent ? 800 : 600);
      const bw = 110;
      const pct = Math.max(0, u.hp / u.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(PANEL.x + PANEL.w - 18 - bw, y - 5, bw, 8);
      ctx.fillStyle = pct > 0.5 ? '#7ddc7a' : pct > 0.25 ? '#f2b544' : '#e5534b';
      ctx.fillRect(PANEL.x + PANEL.w - 17 - bw, y - 4, (bw - 2) * pct, 6);
      text(ctx, `${u.hp}`, PANEL.x + PANEL.w - 24 - bw, y, 11, PALETTE.muted, 'right', 700);
      y += 20;
    }

    y += 8;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 18, y);
    ctx.lineTo(PANEL.x + PANEL.w - 18, y);
    ctx.stroke();
    y += 20;
    text(ctx, 'UNIT TERPILIH', PANEL.x + 18, y, 13, '#ffd27a', 'left', 800);
    y += 20;
    if (selected !== null) {
      text(ctx, `${selected.name}  ·  ${selected.side === 'player' ? 'Regu Kampung' : 'Musuh'}`, PANEL.x + 18, y, 15, PALETTE.text, 'left', 700);
      y += 20;
      text(ctx, `HP ${selected.hp}/${selected.maxHp}   Gerak ${selected.move}   Jangkauan ${selected.range}   Serang ${selected.dmg}${selected.heal ? `   Obat +${selected.heal}` : ''}`, PANEL.x + 18, y, 12, PALETTE.muted, 'left', 600);
      y += 18;
      text(ctx, selected.blurb, PANEL.x + 18, y, 12, PALETTE.muted, 'left', 500);
    } else if (current !== null) {
      text(ctx, `${current.name} sedang jalan — klik unit itu untuk memilihnya.`, PANEL.x + 18, y, 12, PALETTE.muted, 'left', 500);
    } else {
      text(ctx, 'Belum ada unit dipilih.', PANEL.x + 18, y, 12, PALETTE.muted, 'left', 500);
    }

    y += 26;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 18, y);
    ctx.lineTo(PANEL.x + PANEL.w - 18, y);
    ctx.stroke();
    y += 18;
    text(ctx, 'CATATAN PERTEMPURAN', PANEL.x + 18, y, 13, '#ffd27a', 'left', 800);
    y += 18;
    for (const entry of state.log.slice(0, 3)) {
      const colour = entry.kind === 'good' ? PALETTE.logGood : entry.kind === 'bad' ? PALETTE.logBad : PALETTE.muted;
      text(ctx, entry.text.length > 62 ? `${entry.text.slice(0, 62)}…` : entry.text, PANEL.x + 18, y, 12, colour, 'left', 500);
      y += 16;
    }

    // End Turn button.
    const canEnd = current !== null && current.side === 'player' && state.screen === 'play';
    ctx.fillStyle = canEnd ? '#b3543f' : '#4a3a55';
    roundRect(ctx, BUTTON_END.x, BUTTON_END.y, BUTTON_END.w, BUTTON_END.h, 8);
    ctx.fill();
    text(ctx, 'AKHIRI GILIRAN  (Spasi)', BUTTON_END.x + BUTTON_END.w / 2, BUTTON_END.y + BUTTON_END.h / 2 + 1, 15, '#f4ead8', 'center', 800);

    text(ctx, 'Klik: pilih unit · petak biru: gerak · musuh merah: serang · kawan hijau: obat', 28, 668, 12, PALETTE.muted, 'left', 500);
    text(ctx, 'R ulang · P jeda · M suara · Esc batal · Panah: kursor · Enter: pilih', 1252, 668, 12, PALETTE.muted, 'right', 500);
  }

  function overlay(title, lines, accent, hint) {
    ctx.fillStyle = 'rgba(16,10,24,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, title, FIELD.width / 2, 250, 46, accent, 'center', 800);
    let y = 310;
    for (const line of lines) {
      text(ctx, line, FIELD.width / 2, y, 17, PALETTE.text, 'center', 500);
      y += 28;
    }
    if (hint) text(ctx, hint, FIELD.width / 2, y + 18, 14, PALETTE.muted, 'center', 600);
  }

  function draw(state, screen, best) {
    const current = state.order.length > 0
      ? state.units.find((u) => u.id === state.order[state.turnIndex] && u.alive) ?? null
      : null;
    const selected = state.selectedId !== null
      ? state.units.find((u) => u.id === state.selectedId && u.alive) ?? null
      : null;
    drawSky();
    drawTopBar(state, best);
    drawBoard(state, current, selected);
    drawPanel(state, current, selected);

    if (screen === SCREEN_TITLE) {
      overlay('TAKTIK SENJA', [
        'Perang Kampung — turn-based tactics di kampung saat senja.',
        'Pimpin 6 pendekar, pemanah, dan dukun melawan gerombolan siluman',
        'di 3 peta yang berakhir. Gerak sekali, serang sekali tiap giliran.',
        'Habisi semua musuh di peta 3 dan kampung pun tenang kembali.',
      ], '#ffd27a', 'Tekan Spasi atau klik untuk mulai  ·  M suara');
    } else if (screen === SCREEN_LEVELCLEAR) {
      overlay('PETA BERSIH!', [
        state.message,
        `Skor ${state.score}  ·  ${state.units.filter((u) => u.alive && u.side === 'player').length} pendekar selamat`,
      ], '#7ddc7a', 'Tekan Spasi untuk peta berikutnya');
    } else if (screen === SCREEN_VICTORY) {
      overlay('KAMPUNG MENANG!', [
        state.message,
        `Skor akhir ${state.score}  ·  ${state.kills} musuh digulingkan  ·  ${state.turnsUsed} giliran dimainkan`,
        `Terbaik: ${Math.max(best, state.score)}`,
      ], '#ffd27a', 'Tekan Spasi atau R untuk main lagi');
    } else if (screen === SCREEN_DEFEAT) {
      overlay('KAMPUNG JATUH…', [
        state.message,
        `Skor ${state.score}  ·  ${state.kills} musuh digulingkan`,
      ], '#ff8a7a', 'Tekan R untuk mencoba lagi');
    }
    if (state.paused && screen === SCREEN_PLAY) {
      overlay('JEDA', ['Permainan dijeda.'], '#f4ead8', 'Tekan P untuk lanjut');
    }
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_LEVELCLEAR, SCREEN_VICTORY, SCREEN_DEFEAT };
}

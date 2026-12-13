// Keyboard and mouse for Taktik Senja. Mouse clicks are reported as board
// tiles (or the End Turn button); the keyboard reports action bits the main
// loop reads each frame, so a held key never fires twice in one frame.

import { BOARD, BUTTON_END } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;
export const ACTION_CANCEL = 32;
export const ACTION_UP = 64;
export const ACTION_DOWN = 128;
export const ACTION_LEFT = 256;
export const ACTION_RIGHT = 512;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM | ACTION_END_TURN,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
  Escape: ACTION_CANCEL,
  ArrowUp: ACTION_UP,
  ArrowDown: ACTION_DOWN,
  ArrowLeft: ACTION_LEFT,
  ArrowRight: ACTION_RIGHT,
  KeyW: ACTION_UP,
  KeyS: ACTION_DOWN,
  KeyA: ACTION_LEFT,
  KeyD: ACTION_RIGHT,
};

export function createInput(canvas) {
  let actions = 0;
  let click = null;

  function toTile(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    if (x >= BOARD.x && x < BOARD.x + BOARD.cols * BOARD.cell
      && y >= BOARD.y && y < BOARD.y + BOARD.rows * BOARD.cell) {
      return {
        x: Math.floor((x - BOARD.x) / BOARD.cell),
        y: Math.floor((y - BOARD.y) / BOARD.cell),
      };
    }
    return null;
  }

  function onKey(event) {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    event.preventDefault();
    actions |= action;
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    if (x >= BUTTON_END.x && x <= BUTTON_END.x + BUTTON_END.w
      && y >= BUTTON_END.y && y <= BUTTON_END.y + BUTTON_END.h) {
      actions |= ACTION_END_TURN;
      return;
    }
    const tile = toTile(event.clientX, event.clientY);
    if (tile !== null) click = tile;
    else actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}

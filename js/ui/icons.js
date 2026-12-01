/**
 * js/ui/icons.js
 * Một hệ icon duy nhất cho toàn app (Font Awesome 6 Free, đã nạp trong index.html).
 * Icon giao diện dùng <i class="fa-solid ...">; emoji chỉ còn dùng cho
 * phản ứng "Cà khịa", avatar và nội dung chữ của game.
 */

import { escapeHTML } from './safe.js';

const FA = {
  rocket: 'fa-rocket',
  ticket: 'fa-ticket',
  study: 'fa-book-open',
  health: 'fa-heart-pulse',
  finance: 'fa-coins',
  character: 'fa-star',
  image: 'fa-image',
  hourglass: 'fa-hourglass-half',
  timer: 'fa-stopwatch',
  trophy: 'fa-trophy',
  list: 'fa-clipboard-list',
  broadcast: 'fa-tower-broadcast',
  dice: 'fa-dice',
  shield: 'fa-shield-halved',
  bolt: 'fa-bolt',
  leaf: 'fa-leaf',
  snow: 'fa-snowflake',
  skull: 'fa-skull',
  flag: 'fa-flag-checkered',
  warn: 'fa-triangle-exclamation',
  play: 'fa-play',
  plus: 'fa-plus',
  target: 'fa-bullseye',
  chart: 'fa-chart-column',
  ok: 'fa-circle-check',
  no: 'fa-circle-xmark',
  crown: 'fa-crown',
  idea: 'fa-lightbulb',
  lock: 'fa-lock',
  medal: 'fa-medal',
  gift: 'fa-gift',
  next: 'fa-arrow-right',
  cards: 'fa-clone',
  logout: 'fa-right-from-bracket'
};

/** Trả về HTML của 1 icon. Tên không có trong bảng → chuỗi rỗng (không bao giờ ném lỗi). */
export function icon(name, extraClass = '') {
  const fa = FA[name];
  if (!fa) return '';
  return `<i class="fa-solid ${fa} gv-ico ${escapeHTML(extraClass)}" aria-hidden="true"></i>`;
}

/**
 * Escape chuỗi rồi bọc mọi ký tự emoji bằng <span class="gv-emoji">
 * để chúng luôn dùng bộ font emoji riêng, cùng kích thước/căn dòng trên mọi máy.
 */
const PICTOGRAPH = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;

export function richText(value) {
  return escapeHTML(value).replace(PICTOGRAPH, '<span class="gv-emoji" aria-hidden="true">$1</span>');
}

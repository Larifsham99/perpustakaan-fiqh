// Teks gundul dan berbaris berkongsi huruf yang sama; hanya kedudukan aksara berbeza.
const HARAKAT = /[\u064B-\u0652]/g;
export const buangBaris = s => s.replace(HARAKAT, '');

// Kedudukan dalam teks berbaris kepada kedudukan dalam teks gundul.
export const keGundul = (s, i) => buangBaris(s.slice(0, i)).length;

// Kedudukan dalam teks gundul kepada permulaan huruf yang sama dalam teks berbaris.
export function keBerbaris(s, i) {
  let x = 0;
  while (x < s.length && (i > 0 || /[\u064B-\u0652]/.test(s[x]))) {
    if (!/[\u064B-\u0652]/.test(s[x])) i--;
    x++;
  }
  return x;
}

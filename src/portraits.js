const coats = ['#d5a77e', '#fffaf0', '#f4d49b', '#e9d4a4', '#e4b67e'];
export function portrait(index = 0) {
  const coat = coats[index] || '#fffdf6';
  const ears =
    index === 2
      ? '<path d="M45 65 Q13 34 15 65 Q-1 76 22 84 Q12 105 44 96 M115 65 Q147 34 145 65 Q161 76 138 84 Q148 105 116 96"/>'
      : index === 3
        ? '<path d="M50 60 C5 35 0 104 32 106 C65 106 41 68 25 84 M110 60 C155 35 160 104 128 106 C95 106 119 68 135 84"/>'
        : '<path d="M50 64 C28 54 9 54 8 73 C6 96 31 102 53 83 M110 64 C132 54 151 54 152 73 C154 96 129 102 107 83"/>';
  const detail =
    index === 0
      ? '<g fill="#f6c4d8"><path d="M42 52 q-13 -15 -16 -1 q-15 2 -4 12 q-1 14 12 8 q14 7 14 -7 q10 -12 -6 -12 M117 51 q-13 -15 -16 -1 q-15 2 -4 12 q-1 14 12 8 q14 7 14 -7 q10 -12 -6 -12"/></g>'
      : index === 1
        ? '<path d="M75 48 q-9 -23 7 -25 q15 0 3 13" fill="none"/><circle cx="80" cy="88" r="9" fill="#9bd2e8"/>'
        : index === 4
          ? '<path d="M51 52 l8 -27 q20 -11 44 5 l6 22z" fill="#c9d6aa"/><path d="M48 52 h64 v10 H48z" fill="#fff2d8"/>'
          : '';
  return `<svg viewBox="0 0 160 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="80" cy="72" r="64" fill="#f9e8d8"/><g stroke="#ad8059" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="${coat}">${ears}<ellipse cx="80" cy="72" rx="39" ry="32"/><ellipse cx="66" cy="71" rx="3" ry="5" fill="#906d4e" stroke="none"/><ellipse cx="94" cy="71" rx="3" ry="5" fill="#906d4e" stroke="none"/><g fill="#efbbca" stroke="none"><ellipse cx="54" cy="84" rx="8" ry="4"/><ellipse cx="106" cy="84" rx="8" ry="4"/></g><path d="M73 84 q7 10 14 0" fill="none"/>${detail}</g></svg>`;
}
export function vignette(kind) {
  const stars = Array.from(
    { length: 5 },
    (_, i) =>
      `<path transform="translate(${45 + i * 63} ${[65, 38, 20, 38, 65][i]}) scale(.6)" d="M0 -18 L6 -5 L20 -4 L10 6 L13 20 L0 13 L-13 20 L-10 6 L-20 -4 L-6 -5Z" fill="#e8b85d"/>`,
  ).join('');
  return `<svg viewBox="0 0 350 180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M0 165 Q60 80 120 150 Q190 30 270 140 Q310 120 350 160 V180 H0Z" fill="#c7d7bf"/><path d="M130 180 Q180 80 225 180" fill="#e1e8ce"/>${stars}${kind === 'friends' ? [0, 1, 2, 3, 4].map((i) => `<g transform="translate(${i * 64 + 4} 88) scale(.5)">${portrait(i).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`).join('') : '<g stroke="#ad8059" stroke-width="3"><path d="M174 160 V62 M157 62 H191"/><path d="M157 70 Q174 60 191 70 L188 105 Q174 115 160 105Z" fill="#ffe9ac"/><path d="M164 78 L184 98 M184 78 L164 98"/></g>'}</svg>`;
}

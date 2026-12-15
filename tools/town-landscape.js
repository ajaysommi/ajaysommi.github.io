// Reusable ink shapes for the street. Instances share the same paths so a
// camera move only has to reposition the scene, even in the denser woods.
const definitions = `
  <linearGradient id="twDapple" x2=".4" y2="1">
    <stop stop-color="#ffefae" stop-opacity=".32"/><stop offset=".46" stop-color="#e9dc85" stop-opacity=".04"/><stop offset="1" stop-color="#102f38" stop-opacity=".31"/>
  </linearGradient>
  <linearGradient id="twEnamel" x2=".18" y2="1">
    <stop stop-color="#fff6d7" stop-opacity=".32"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#192338" stop-opacity=".24"/>
  </linearGradient>
  <linearGradient id="twWaterWash" x2=".08" y2="1">
    <stop stop-color="#173f52" stop-opacity=".62"/><stop offset=".48" stop-color="#277074" stop-opacity=".24"/><stop offset=".9" stop-color="#dcf5c6" stop-opacity=".45"/><stop offset="1" stop-color="#365b55" stop-opacity=".4"/>
  </linearGradient>
  <g id="twShoreStone">
    <path d="M-12 2Q-9-6-4-6L3-7Q9-6 12 2L9 5Q-3 8-11 5Z" class="tw-rock"/>
    <path d="M-12 2-5 1 2-5 6-5 3 1 9 5Q-3 8-11 5Z" fill="#273840" opacity=".3"/>
    <path d="M-9-1-4-5 2-6-2-3Z" fill="#fff3cd" opacity=".64"/>
  </g>
  <g id="twWaterBloom">
    <path d="M-8 1Q-9-3 1-3L-1 0 4-2Q12 1 4 3T-8 1Z" class="tw-lily"/>
    <path d="M-5-4Q-1-4 0-2Q0-5 2-7L3-3 7-5Q5 2 0 1Q-4 1-5-4" fill="#e69591"/>
    <path d="M-4-3 0-1 1-5 2-1 5-3Q2 3-4-3" fill="#fff0bf"/>
  </g>
  <g id="twMeadowSpray">
    <path d="M-23 1Q-16-2-7-1L6-3 26 0 10 2-6 3Z" fill="#365445" opacity=".21"/>
    <path d="M-13 0Q-14-6-19-8Q-14-7-12-4L-11-11-10-3-5-7-9 0ZM0 1Q-2-5-6-6Q-1-6 1-3L4-10 3-2 9-5 5 1ZM12 0L10-6 14-2Q16-8 21-8L16 0Z" class="tw-leaf2"/>
    <path d="M-14 0-21-4-16-4-10 0-7-4-2-5-6 0ZM1 1Q0-4-4-9Q2-7 3-2L10-6 5 1ZM13 0L16-5 16-1 23-4 18 0Z" class="tw-leaf"/>
    <use href="#twDaisy" transform="translate(-11 -9) scale(1.1)"/><use href="#twDaisy" transform="translate(-5 -5) scale(.72)"/>
    <use href="#twDaisy" transform="translate(4 -8) scale(.88)" style="--c:#fff3d2"/><use href="#twDaisy" transform="translate(15 -6) scale(.65)"/>
  </g>
  <g id="twSwifts" fill="#344b60" opacity=".65">
    <path id="twSwiftWing" d="M-13-5Q-6-6 0-1Q4-7 12-8Q4-4 1 2L-1 2Q-4-2-13-5Z"/>
    <use href="#twSwiftWing" transform="translate(-23 10) rotate(12) scale(.62)"/><use href="#twSwiftWing" transform="translate(25 3) rotate(-9) scale(.76)"/>
  </g>
  <g id="twFirArt">
    <path d="M-21 0Q-8-2 8-1L18 1 0 2Z" fill="#283931" opacity=".29"/>
    <path fill="var(--tw-trunk)" d="M-2 0l1.3-36 2.6-12L2.6-.4l2.5 1-8.8.4z"/>
    <path class="tw-pine2" d="M.8-100Q-.8-92-6-85l3-.9Q-6-77-12-71l5.6-1.8Q-9-66-16-61l3.8-.8-5.6 5.5 8.5-2Q-14-51-23-45l6.4-1.8-4.3 5.2 9.5-2.9Q-17-35-27-29l5.5-.7-3.8 4.6 7.7-1.3-4.2 4.2q10 .4 19.7-5.6l-2 4.7 5.3-2.7 2.5 3.6 1.3-4.1q7 6.1 16.1 6.4l-3.8-3.7 9.4 1.8-4.6-4.5 7 1.3Q19-33 14-43l7.7 2.8-3.6-4.8 6.1 1.5Q15-51 10-60l7.1 2.3-2.8-4.1 4 .9Q10-68 7-74l5 1.2Q6-79 4.1-85.6l2.7 1Q2.8-92 .8-100Z"/>
    <path class="tw-pine1" d="M.7-98q-.7 10-4.1 17.3l3-1.7q-2.2 8.4-9.8 15.4 4.8-.9 8.2-4.9-1.4 8.9-11.6 17.8 9-2.6 13.8-9.1-2.9 12.9-16.6 22.4 8.7-1.7 16.3-10.4-1.8 12.3-19.4 25.5 11.9-2.1 20.2-12.8 4.4 8.3 15.4 12.9-7.3-9.2-9.5-15.7l6.1 3.8q-9.8-10.8-11.5-18.3l6.7 4.1Q1.7-63.2 1.9-72l4.8 3.9Q.6-79.3.7-98z"/>
    <path fill="url(#twDapple)" d="M.8-100Q-.8-92-6-85l3-.9Q-6-77-12-71l5.6-1.8Q-9-66-16-61l3.8-.8-5.6 5.5 8.5-2Q-14-51-23-45l6.4-1.8-4.3 5.2 9.5-2.9Q-17-35-27-29l5.5-.7-3.8 4.6 7.7-1.3-4.2 4.2q10 .4 19.7-5.6l-2 4.7 5.3-2.7 2.5 3.6 1.3-4.1q7 6.1 16.1 6.4l-3.8-3.7 9.4 1.8-4.6-4.5 7 1.3Q19-33 14-43l7.7 2.8-3.6-4.8 6.1 1.5Q15-51 10-60l7.1 2.3-2.8-4.1 4 .9Q10-68 7-74l5 1.2Q6-79 4.1-85.6l2.7 1Q2.8-92 .8-100Z"/>
    <path fill="#122f35" opacity=".28" d="M-18-33q13-4 18-15l-2 9 7 6-6-2-9 5 4-5ZM-11-55l10-9-1 5 7 5-8-3ZM4-72l6 7-5-2Z"/>
    <path fill="#e2dfac" opacity=".48" d="M-19-29l8-7-3 5ZM-11-48l7-7-3 5ZM-7-66l4-6-1 4ZM6-42l7 6-5-2Z"/>
    <path d="M-15-31q5.5-3.4 8.6-7.6m-4.4-6.8 5.4-5.8m-4.2-8.4 5.9-6.2m1.8-10.4 2.3-4m7.1 32.1 4.8 5.6m-6.6 6.3 7.5 6.5" class="tw-needle"/>
  </g>
  <g id="twOakCrown">
    <path class="tw-leaf2" d="M-55-72q-5-12 6-19-2-13 12-17 1-14 14-15 5-14 20-12 11-9 23-2 13 0 15 14 14 2 15 16 15 5 12 19 9 12 0 21 1 15-15 17-7 11-19 7-10 9-22 2-15 6-24-4-15 4-23-8-13-1-12-15z"/>
    <path class="tw-leaf" d="M-55-76q-5-10 6-16-3-12 12-17 2-12 14-14 6-15 20-12 12-10 24-1 12 2 11 12 12 2 10 12 9 9-2 15-5 9-15 6-8 9-20 4-9 12-22 6-8 10-22 5-10 5-16 0z"/>
    <path d="M-55-72q-5-12 6-19-2-13 12-17 1-14 14-15 5-14 20-12 11-9 23-2 13 0 15 14 14 2 15 16 15 5 12 19 9 12 0 21 1 15-15 17-7 11-19 7-10 9-22 2-15 6-24-4-15 4-23-8-13-1-12-15z" fill="url(#twDapple)"/>
    <path d="M-45-91q4-12 15-10-4 6-15 10m22-20q3-9 12-8-2 6-12 8m12 9q8-10 13-6-2 6-13 6m25-24q8-2 11 6-9 0-11-6M-33-82q4-8 10-6-1 5-10 6m44-11q2-8 9-8-1 7-9 8" fill="#ffeda6" opacity=".37"/>
    <path d="M-39-69q12 1 16-5-1 10-16 5m28-9q9-1 14-7 0 9-14 7m34 17q10 0 15-8-2 12-15 8m18-23q7-3 10-8 1 9-10 8" fill="#193e35" opacity=".38"/>
    <path d="M-44-98q4-8 11-7m3-10q5-6 11-5m14-8q6-6 14-3m2 16q6-4 11-1m-57 27q5-6 12-5m4-10q4-6 10-5m16 29q5-5 10-4m11 17q4-3 8-3m-41 7q6-1 8-6" class="tw-leaf-etch"/>
    <path d="M-48-84q6-1 9-5m21 2q6 0 9-5m26 16q6 0 10-7m12-13q5-2 7-6m-66 48q6 2 12-2" class="tw-leaf-vein"/>
  </g>
  <path id="twShrubEdge" d="M-30-2q-4-6 1-10-1-6 6-8 2-7 9-6 4-7 12-5 8-6 13 0 8-1 11 6 7 0 7 8 7 3 5 10-1 6-9 7-12 3-24 1-20 3-31-3z"/>
  <g id="twShrubArt"><use href="#twShrubEdge" class="tw-leaf2"/>
    <path class="tw-leaf" d="M-29-8q-3-6 2-9 1-5 7-5 3-6 9-4 4-7 11-5 8-5 13 1 7 0 9 7 4 2 4 5-3 4-9 2-6 7-13 3-8 6-14 2-9 6-19 3z"/>
    <path d="M-20-17l3-2m5-3 3-1m8 5 3-2m5-5 3 1m8 12 3-1m-32 7 4-1" class="tw-leaf-etch"/>
  </g>
  <g id="twDaisy">
    <path d="M0 4.5Q1 2 0 0m.2 3.4Q-3 3.6-3.1 1.5-.8 1.4.2 3.4z" fill="#53784b" stroke="#53784b" stroke-width=".45"/>
    <path d="M0-.9c-2.8-3.3-4.4.2-1.6 1-3.2.8-.8 3.7.9 1.7.1 3.2 3.1 2.5 2.2-.4 2.9 1.5 3.5-1.6.7-2 2.4-2.1-.9-3.5-2.2-.3z" class="tw-flower"/>
    <circle r=".8" fill="#d99e49"/>
  </g>
  <g id="twTopiaryArt">
    <path d="M0-8.5q3-1.1 5.2 1.1 2.6 0 3.1 3.3 2 2.5.5 5.2.7 3.1-2.1 4.7-1.4 3.3-5.2 2.7-3.1 1.2-5.2-1-3.1.1-4.1-3.6-2-1.8-.7-5 0-3.6 3.1-4.5Q-3.2-8.5 0-8.5z" class="tw-leaf2"/>
    <path d="M-6.7-2q-.2-2.5 2.7-3.8Q-2.3-8 0-7.2 3-8 4.5-5.8 7-5.3 6.1-2.6 4.7-.5 2.7-1 1.5 1.7-.8.8-2.2 3-4 1.2q-3.2 1-2.7-3.2z" class="tw-leaf"/>
    <path d="m-4-3 1-.9m2.5-1.5 1.2-.35M4 1.7l1.3-.8" stroke="#dece94" opacity=".65" stroke-width=".8" stroke-linecap="round"/>
  </g>
  <g id="twCloudArt">
    <path d="M-6 35q4-4 15-4-1-8 11-9 3-15 20-13 5-16 23-12 9-22 29-14 13-15 27-2 10 1 12 14 15-5 23 9 12-1 16 9 14-1 16 6 14 0 19 4-34 4-58 2-22 6-51 3-29 3-51-1-21 2-41-2z"/>
    <path d="M14 31q17 2 27-4 13 5 28-3 12 4 24-5-6 12-21 13-28 6-58-1zm92-6q16 2 29-8 1 8 11 7 12 2 21-1-6 7-20 6-22 4-41-4z" fill="#526b88" opacity=".16"/>
    <path d="M44 5q8-10 19-6m10-8q8-8 17-4m17-2q8-3 13 4" fill="none" stroke="#fff" stroke-opacity=".45" stroke-linecap="round" stroke-width="1.4"/>
  </g>
  <path id="twDistantStand" d="M0 1l3-5 2 4 3-10 3 7 4-14 2 7-1-.4 3 6 3-8 2.5 6 3-13 2.5 8 2-3 2.6 6 3-8 2 6 3-3 2 4 3-5 2.4 5v9H0z"/>
  <pattern id="twStoneFleck" width="47" height="29" patternUnits="userSpaceOnUse">
    <path d="m3 9 2-.5m12 14 1.2-.4m9-14 2-.3m13 8 1.3-.4M9 2l1-.3" fill="none" stroke="#fff1ca" stroke-width=".65" stroke-linecap="round" opacity=".54"/>
    <path d="m6 16 1.3.2m14-12 1.7.3m9 22 2-.6m5-16 1.5.2" stroke="#152e36" stroke-width=".8" opacity=".42"/>
  </pattern>
  <pattern id="twTimber" width="29" height="54" patternUnits="userSpaceOnUse">
    <path d="M5-2q.6 10-.8 16t-.2 17m.4 6 .3 14M13 6q-1 13 .5 21t.2 20M23-4q-1 10 .4 17t-.3 19m-.4 4q-3 4 .2 8 3-4-.2-8z" fill="none" stroke="#352720" stroke-width=".65" opacity=".48"/>
    <path d="M8 3v13m8 11 .2 13m10-31v14" fill="none" stroke="#ffe0a6" stroke-width=".65" opacity=".54"/>
  </pattern>
  <linearGradient id="twMeadowLight" x1="0" y1="0" x2=".1" y2="1">
    <stop stop-color="#f2f6dc" stop-opacity=".14"/><stop offset=".54" stop-color="#fbf3d6" stop-opacity=".03"/><stop offset="1" stop-color="#355340" stop-opacity=".14"/>
  </linearGradient>
  <linearGradient id="twSunDisc" x2=".3" y2="1"><stop stop-color="#fff4bd"/><stop offset=".65" stop-color="#ffdd82"/><stop offset="1" stop-color="#efb96d"/></linearGradient>
`;

const tree = (x, y, s = 1, k = 0) => `<g class="tw-tree" transform="translate(${x} ${y}) scale(${s})">
  <ellipse cx="-4" cy=".5" rx="24" ry="3.2" class="tw-root-shadow"/>
  <path fill="var(--tw-trunk)" d="M-10 1q4-13 3-33l-.8-21-17-24 5 2 15 15 3-28 4 1-2 36 15-16 3 1-17 23Q-1-7 3 1l-7-2z"/>
  <path d="M-5-4q1-12-.1-24m2.8-9 1.4-12" fill="none" stroke="#dfb279" stroke-width="1.2" opacity=".56"/>
  <g class="tw-canopy" style="--k:${k}"><use href="#twOakCrown" transform="scale(${k % 2 ? -1 : 1} 1)"/></g></g>`;
const pine = (x, y, h) => `<use class="tw-pine" href="#twFirArt" transform="translate(${x} ${y}) scale(${((x % 3 === 0 ? -.95 : .94) * h / 100).toFixed(3)} ${h / 100})"/>`;
const bush = (x, y, s = 1) => `<use class="tw-leaf2" href="#twShrubArt" transform="translate(${x} ${y}) scale(${s})"/>`;

// Rolling colour bands and occasional stands of spruce give the valley depth.
const distantWoods = (world) => {
  return [[381, 15, .65], [412, 18, 1], [451, 10, .84]].map(([base, depth, scale], band) => {
    const ground = x => base + depth * Math.sin(x / 178 + band * 2) + 6 * Math.sin(x / 75);
    const ridge = [], trees = [];
    for (let x = -820; x < world + 860; x += 32) {
      ridge.push(`L${x} ${ground(x).toFixed(1)}`);
      if (Math.sin(x / 92 + band) + Math.cos(x / 61) < -.37) continue;
      const slope = (ground(x + 32) - ground(x)) / 32;
      const width = scale * (.88 + .2 * Math.sin(x));
      trees.push(`<use href="#twDistantStand" transform="matrix(${width.toFixed(2)} ${(slope * width).toFixed(2)} 0 ${scale} ${x} ${ground(x).toFixed(1)})"/>`);
    }
    return `<g class="tw-woodland-${band}"><path d="M-820 500 ${ridge.join('')}V500Z"/>${trees.join('')}</g>`;
  }).join('');
};

module.exports = { definitions, tree, bush, pine, distantWoods };

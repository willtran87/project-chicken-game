(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const INK = '#183346';
  const FARM_PALETTES = [
    { pri: '#b83a2a', sec: '#8c271b', acc: '#f2bf49', lit: '#fff5d6', m1: '#fff5d6', m2: '#f2bf49' },
    { pri: '#2f6d4f', sec: '#1f4f38', acc: '#f2c14e', lit: '#fbf3dc', m1: '#fbf3dc', m2: '#f2c14e' },
    { pri: '#2b5d8a', sec: '#1d4163', acc: '#f4c450', lit: '#f6f2e6', m1: '#f6f2e6', m2: '#f4c450' },
    { pri: '#b56f18', sec: '#8a500d', acc: '#ffd452', lit: '#fff7db', m1: '#fff7db', m2: '#ffd452' },
    { pri: '#6e3b68', sec: '#4e264a', acc: '#efb94d', lit: '#faf0e6', m1: '#faf0e6', m2: '#efb94d' },
    { pri: '#247378', sec: '#175257', acc: '#eb7050', lit: '#f7f1e0', m1: '#f7f1e0', m2: '#f2bf49' },
    { pri: '#a64d2b', sec: '#7b341a', acc: '#9ac489', lit: '#fbf4e2', m1: '#fbf4e2', m2: '#f2bf49' },
    { pri: '#3d4c7a', sec: '#283459', acc: '#e88066', lit: '#f9f2e3', m1: '#f9f2e3', m2: '#f2bf49' }
  ];

  function ownerNum(ownerOrId) {
    if (ownerOrId && typeof ownerOrId === 'object' && 'id' in ownerOrId) {
      ownerOrId = ownerOrId.id;
    }
    const n = Number(ownerOrId);
    return Number.isFinite(n) ? Math.trunc(n) : -1;
  }

  function starPath(cx, cy, rOut, rIn) {
    let d = '';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? rOut : rIn;
      const x = (cx + Math.cos(a) * r).toFixed(1);
      const y = (cy + Math.sin(a) * r).toFixed(1);
      d += (i === 0 ? 'M' : 'L') + x + ' ' + y;
    }
    return d + 'Z';
  }

  // --- LEGS (both feet planted firmly on baseline y = 204) ---

  const SHIELD_OUTER = 'M10 9Q32 4 54 9L54 31C54 46 43 55 32 60C21 55 10 46 10 31Z';
  const SHIELD_INNER = 'M13.8 12.2Q32 8 50.2 12.2L50.2 30.8C50.2 43.3 41 51.2 32 55.5C23 51.2 13.8 43.3 13.8 30.8Z';

  function shieldDivision(kind, sec) {
    if (kind === 1) {
      // Top chief band
      return `<path d="M10 9Q32 4 54 9L54 20.5L10 20.5Z" fill="${sec}"/>`;
    }
    if (kind === 2) {
      // Lower chevron base
      return `<path d="M10 31L32 23.5L54 31C54 46 43 55 32 60C21 55 10 46 10 31Z" fill="${sec}"/>`;
    }
    if (kind === 3) {
      // Center fess band
      return `<path d="M10 19L54 19L54 31.5L10 31.5Z" fill="${sec}"/>`;
    }
    // 0: Right vertical split (per pale)
    return `<path d="M32 6.5Q43 6.5 54 9L54 31C54 46 43 55 32 60Z" fill="${sec}"/>`;
  }

  function crestMotif(idx, fp) {
    const c1 = fp.m1;
    const c2 = fp.m2;
    switch (idx) {
      case 0:
        // Golden egg crowned by sparkle star
        return (
          `<path d="M32 21.5C39.5 21.5 42.5 32 41.5 39.5C40.6 45.2 36.8 48.5 32 48.5C27.2 48.5 23.4 45.2 22.5 39.5C21.5 32 24.5 21.5 32 21.5Z" fill="${c2}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>` +
          `<path d="M27.8 28.5Q26.2 33 27 38" fill="none" stroke="${c1}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<path d="${starPath(32, 16, 4.6, 1.8)}" fill="${c1}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
        );
      case 1:
        // Harvest golden corn ear with leafy husks
        return (
          `<path d="M32 18.5C37.2 18.5 39.2 26.5 38 35.5C37.2 41 35 44 32 44C29 44 26.8 41 26 35.5C24.8 26.5 26.8 18.5 32 18.5Z" fill="${c2}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
          `<path d="M28.5 25L35.5 25M27.5 30.5L36.5 30.5M28.2 36L35.8 36" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>` +
          `<path d="M32 45.5C24 44.5 19.5 37 20.5 28.5C24 33 27 37.5 31 40.5Z" fill="${c1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
          `<path d="M32 45.5C40 44.5 44.5 37 43.5 28.5C40 33 37 37.5 33 40.5Z" fill="${c1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
        );
      case 2:
        // Proud poultry crown / rooster comb crest
        return (
          `<path d="M20 42L18 25L26 31L32 20L38 31L46 25L44 42Z" fill="${c2}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>` +
          `<rect x="20" y="38.5" width="24" height="5.5" rx="2.2" fill="${c1}" stroke="${INK}" stroke-width="2.4"/>` +
          `<circle cx="32" cy="19.5" r="2.4" fill="${c1}" stroke="${INK}" stroke-width="1.8"/>` +
          `<circle cx="18.5" cy="24.5" r="2.1" fill="${c1}" stroke="${INK}" stroke-width="1.8"/>` +
          `<circle cx="45.5" cy="24.5" r="2.1" fill="${c1}" stroke="${INK}" stroke-width="1.8"/>`
        );
      case 3:
        // Classic county gambrel barn gable
        return (
          `<path d="M19 46L19 32L23 23L32 18L41 23L45 32L45 46Z" fill="${c1}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>` +
          `<path d="M25.5 46L25.5 33.5L38.5 33.5L38.5 46Z" fill="${c2}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
          `<path d="M26 34L38 45.5M38 34L26 45.5" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>` +
          `<rect x="29.3" y="24" width="5.4" height="5.2" rx="1" fill="${c2}" stroke="${INK}" stroke-width="1.9"/>`
        );
      case 4:
        // Fair-night glowing lantern
        return (
          `<circle cx="32" cy="17" r="3" fill="none" stroke="${INK}" stroke-width="4.4"/>` +
          `<circle cx="32" cy="17" r="3" fill="none" stroke="${c1}" stroke-width="2"/>` +
          `<path d="M23 23.5Q32 18.5 41 23.5L39 26.5L25 26.5Z" fill="${c1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
          `<path d="M25 26.5L39 26.5L37.5 42L26.5 42Z" fill="${c2}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
          `<path d="M29.5 29.5L29.5 39" stroke="${c1}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<rect x="23.5" y="42" width="17" height="4.4" rx="2" fill="${c1}" stroke="${INK}" stroke-width="2.3"/>`
        );
      case 5:
        // Meadow trefoil / pennyroyal sprig
        return (
          `<path d="M32 35L32 48" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>` +
          `<path d="M32 35L32 48" stroke="${c1}" stroke-width="2.6" stroke-linecap="round"/>` +
          `<circle cx="32" cy="23.5" r="6.5" fill="${c2}" stroke="${INK}" stroke-width="2.4"/>` +
          `<circle cx="24.5" cy="33" r="6.3" fill="${c1}" stroke="${INK}" stroke-width="2.4"/>` +
          `<circle cx="39.5" cy="33" r="6.3" fill="${c1}" stroke="${INK}" stroke-width="2.4"/>` +
          `<circle cx="32" cy="31" r="3.2" fill="${c2}" stroke="${INK}" stroke-width="2"/>`
        );
      case 6:
        // County fair prize rosette ribbon
        return (
          `<path d="M26 36L22 49L28 45.5L31.5 49.5L31.5 37Z" fill="${c1}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
          `<path d="M38 36L42 49L36 45.5L32.5 49.5L32.5 37Z" fill="${c1}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
          `<circle cx="32" cy="29" r="11" fill="${c2}" stroke="${INK}" stroke-width="2.6"/>` +
          `<circle cx="32" cy="29" r="7.2" fill="${c1}" stroke="${INK}" stroke-width="2"/>` +
          `<path d="${starPath(32, 29, 4.6, 1.9)}" fill="${c2}"/>`
        );
      default:
        // 7: Crossed racing tail plumes & diamond badge
        return (
          `<path d="M21 44C21 31 30 22 43 20C41 33 32 42 21 44Z" fill="${c1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
          `<path d="M43 44C43 31 34 22 21 20C23 33 32 42 43 44Z" fill="${c1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
          `<path d="M23 42L41 22M41 42L23 22" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>` +
          `<path d="M32 25.5L38.5 32.5L32 39.5L25.5 32.5Z" fill="${c2}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
        );
    }
  }

  // --- PUBLIC: C.crest(ownerId) ---

  function crest(ownerId) {
    const id = ownerNum(ownerId);

    // Moonwing sits outside the 64 generated league shields.
    if (id === 64) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="crest" role="img" aria-label="Moonwing crest">
        <path d="${SHIELD_OUTER}" fill="#ffc54a" stroke="#44213a" stroke-width="3.6"/>
        <path d="${SHIELD_INNER}" fill="#242750" stroke="#fff3a4" stroke-width="1.6"/>
        <path d="M15 23L15 13Q32 9 49 13L49 22L15 35Z" fill="#413878"/>
        <path d="M34 16A16 16 0 1 0 48 33A14 14 0 0 1 34 16Z" fill="#ffbd32"/>
        <path d="M34 16Q13 22 25 39Q24 33 28 32Q33 39 44 35Q31 31 34 16Z" fill="#fff2ac"/>
        <path d="${starPath(41,22,7,2.6)}${starPath(32,50,3.5,1.3)}${starPath(20,17,3,1.1)}" fill="#fffbe2"/>
      </svg>`;
    }

    // Special emblem for hatchery / unowned (-1)
    if (id < 0) {
      return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="crest" role="img" aria-label="County Hatchery crest">` +
        `<path d="${SHIELD_OUTER}" fill="#f2ead6"/>` +
        `<path d="M10 31L32 24.5L54 31C54 46 43 55 32 60C21 55 10 46 10 31Z" fill="#386548"/>` +
        `<path d="${SHIELD_INNER}" fill="none" stroke="#d8c8a2" stroke-width="1.6"/>` +
        `<path d="M32 18C38.5 18 41.2 26.8 40.2 33.5L36 30.5L32 34L28 30.5L23.8 33.5C22.8 26.8 25.5 18 32 18Z" fill="#f3c14b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<path d="M22.5 34L28 30.5L32 34.5L36 30.5L41.5 34C40.5 42.5 36.8 47 32 47C27.2 47 23.5 42.5 22.5 34Z" fill="#fff9e8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<path d="${SHIELD_OUTER}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>` +
        `</svg>`
      );
    }

    const norm = ((id % 64) + 64) % 64;
    const pIdx = (norm * 3) % 8;
    const mIdx = (norm + Math.floor(norm / 8) * 3) % 8;
    const dIdx = (norm * 5 + Math.floor(norm / 8)) % 4;
    const fp = FARM_PALETTES[pIdx];

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="crest" role="img" aria-label="Farm crest ${id + 1}">` +
      `<path d="${SHIELD_OUTER}" fill="${fp.pri}"/>` +
      shieldDivision(dIdx, fp.sec) +
      // Glossy top-left enamel cel sheen
      `<path d="M13 11.5Q22.5 9.2 32 8.8L32 23Q21 24 13 30Z" fill="#ffffff" opacity=".15"/>` +
      `<path d="${SHIELD_INNER}" fill="none" stroke="${fp.lit}" stroke-width="1.6" opacity=".68"/>` +
      crestMotif(mIdx, fp) +
      `<path d="${SHIELD_OUTER}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>` +
      `</svg>`
    );
  }

  Object.assign(C, { crest });
})();

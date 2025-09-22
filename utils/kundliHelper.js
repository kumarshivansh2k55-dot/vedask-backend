// utils/kundliHelper.js
// Simple demo functions to generate a "kundli" object from DOB/TOD/place.
// This is a placeholder — for production, use a proper ephemeris library.

function demoGenerateKundli(dobISO, tob, place) {
  // dobISO: "YYYY-MM-DD", tob: "HH:MM"
  // We'll create fake planet positions mapped to signs using simple deterministic hashing
  const seed = (dobISO || '') + '|' + (tob || '') + '|' + (place || '');
  let s = 0;
  for (let i=0;i<seed.length;i++) s = (s * 31 + seed.charCodeAt(i))|0;
  s = Math.abs(s);

  const signs = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const planets = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
  const kundli = {};
  planets.forEach((p, i) => {
    kundli[p] = signs[(s + i*7) % 12];
  });

  // quick summary based on "Sun" sign
  const sunSign = kundli['Sun'];
  const summary = {
    SunSign: sunSign,
    quick: `Demo summary: Sun in ${sunSign}. Strong focus on ${sunSign==='Aries'?'leadership':'growth'}.`
  };

  return { kundli, summary };
}

function demoGenerateDailyHoroscope(kundli, dateStr) {
  // very simple rule-based daily horoscope
  const sun = kundli.Sun || 'Aries';
  const tips = {
    Career: `Today your focus on ${sun} strengths will help at work.`,
    Finance: 'Avoid big risks today.',
    Love: 'Open communication helps relationships.'
  };
  return tips;
}

module.exports = { demoGenerateKundli, demoGenerateDailyHoroscope };

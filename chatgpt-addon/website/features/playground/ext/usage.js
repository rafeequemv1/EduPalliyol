// Counts the messages you send, per model, so you can see how close you are to
// your plan's limits. Counting is local: nothing leaves your browser.
(() => {
  'use strict';
  const EPG = window.EPG;
  const DAY = 24 * 3600 * 1000;
  let last = 0;

  async function record() {
    const now = Date.now();
    if (now - last < 800) return; // one send can fire both a key and a click
    last = now;
    const m = EPG.dom.model();
    const list = await EPG.store.update('usage', (u) => {
      const keep = (Array.isArray(u) ? u : []).filter((x) => now - x.t < 35 * DAY);
      keep.push({ t: now, m });
      return keep.slice(-5000);
    });
    const cap = EPG.settings.weeklyCap;
    if (cap > 0) {
      const week = list.filter((x) => now - x.t < 7 * DAY).length;
      if (week === cap) EPG.toast(`You've sent ${week} messages this week — your limit of ${cap}.`, 'bad');
      else if (week === Math.ceil(cap * 0.8)) EPG.toast(`Heads up: ${week} of ${cap} weekly messages used.`, 'warn');
    }
  }

  async function stats() {
    const u = await EPG.store.get('usage');
    const now = Date.now();
    const startToday = new Date().setHours(0, 0, 0, 0);
    const byModel = {};
    let week = 0;
    for (const x of u) {
      if (now - x.t < 7 * DAY) {
        week++;
        byModel[x.m] = byModel[x.m] || { week: 0, h3: 0 };
        byModel[x.m].week++;
        if (now - x.t < 3 * 3600 * 1000) byModel[x.m].h3++;
      }
    }
    return {
      today: u.filter((x) => x.t >= startToday).length,
      h3: u.filter((x) => now - x.t < 3 * 3600 * 1000).length,
      week,
      byModel
    };
  }

  EPG.usage = { record, stats };
})();

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

function top10(buf) {
  let cap = 1 << 15;
  let mask = cap - 1;
  let hashes = new Uint32Array(cap);
  let starts = new Int32Array(cap);
  let lens = new Int32Array(cap);
  let counts = new Int32Array(cap);
  let used = 0;

  const grow = () => {
    const oh = hashes, os = starts, ol = lens, oc = counts;
    cap <<= 1; mask = cap - 1;
    hashes = new Uint32Array(cap); starts = new Int32Array(cap);
    lens = new Int32Array(cap); counts = new Int32Array(cap);
    for (let i = 0; i < oh.length; i++) {
      if (!oc[i]) continue;
      let j = oh[i] & mask;
      while (counts[j]) j = (j + 1) & mask;
      hashes[j] = oh[i]; starts[j] = os[i]; lens[j] = ol[i]; counts[j] = oc[i];
    }
  };

  let start = -1, hash = 2166136261;
  for (let i = 0; i <= buf.length; i++) {
    const c = i < buf.length ? buf[i] : 32;
    if (c >= 97 && c <= 122) {
      if (start < 0) { start = i; hash = 2166136261; }
      hash = Math.imul(hash ^ c, 16777619);
    } else if (start >= 0) {
      const len = i - start;
      const h = hash >>> 0 || 1;
      let j = h & mask;
      for (;;) {
        if (!counts[j]) {
          hashes[j] = h; starts[j] = start; lens[j] = len; counts[j] = 1;
          if (++used > cap * 0.7) grow();
          break;
        }
        if (hashes[j] === h && lens[j] === len) {
          let same = true;
          const s = starts[j];
          for (let k = 0; k < len; k++) if (buf[s + k] !== buf[start + k]) { same = false; break; }
          if (same) { counts[j]++; break; }
        }
        j = (j + 1) & mask;
      }
      start = -1;
    }
  }

  const entries = [];
  for (let i = 0; i < cap; i++) {
    if (counts[i]) entries.push([buf.toString('ascii', starts[i], starts[i] + lens[i]), counts[i]]);
  }
  return entries
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 10)
    .map(([w, n]) => `${w} ${n}`)
    .join('\n') + (entries.length ? '\n' : '');
}

if (existsSync('/input')) {
  mkdirSync('/output', { recursive: true });
  for (const name of readdirSync('/input')) {
    if (!name.endsWith('.in')) continue;
    const id = name.slice(0, -3);
    writeFileSync(`/output/${id}.out`, top10(readFileSync(`/input/${id}.in`)));
  }
} else {
  process.stdout.write(top10(readFileSync(0)));
}

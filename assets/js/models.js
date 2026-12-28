/* Four small models, one for each of four papers. They run on the home page.
   They are illustrations: simplified on purpose, with made-up numbers, not the papers' own models or results.
   The site shows these functions as they are written here, so keep them short and readable. */

/* 1. Pain. How many health care visits a patient makes in a given month. */
function visitsInMonth(month, specialist) {
  const build = m => 0.10 + 0.90 * smooth(m / 15);   // untreated pain: visits pile up

  if (month < specialist) return build(month);

  // once a specialist steps in, about a quarter of those visits stop being needed
  const settled = 1 - Math.exp(-(month - specialist) / 2.7);
  return build(month) * (1 - 0.25 * settled);
}

/* 2. Nurses. What can happen each time a nurse sees a patient. */
function visit(nurse, patient, chance, now, random) {
  const contagious = nurse.state === 'incubating';   // infected, but no symptoms yet

  if (patient.ill && nurse.state === 'healthy' && random() < chance) {
    nurse.state = 'incubating';
    nurse.until = now + 7;                            // then symptoms start, and the nurse goes off sick
    nurse.caught = true;
  } else if (contagious && !patient.ill && random() < chance * 1.5) {
    patient.ill = true;                               // nobody saw it coming
    patient.until = now + 16;
  }
}

/* 3. Hotel. One day of cleaning rooms and checking guests in. */
function hotelDay(rooms, starts, cleaning) {
  const free = starts.slice();                        // when each attendant is next free

  // clean rooms in the order guests leave them
  const ready = rooms.map(room => {
    let best = -1, begin = Infinity;
    free.forEach((time, i) => {
      const t = Math.max(time, room.checkout);
      if (t + cleaning <= starts[i] + 8 && t < begin) { begin = t; best = i; }   // 8-hour shifts
    });
    if (best >= 0) free[best] = begin + cleaning;
    return { begin, end: begin + cleaning };
  });

  // arriving guests take the next clean room, or wait for one
  const clean = ready.map(r => r.end).sort((a, b) => a - b);
  const arrivals = rooms.map(room => room.arrival).sort((a, b) => a - b);
  const guests = arrivals.map((t, i) => ({ arrives: t, enters: Math.max(t, clean[i]) }));
  const waiting = guests.reduce((sum, g) => sum + Math.min(g.enters, 22) - g.arrives, 0);

  return { ready, guests, waiting };                  // waiting is in guest-hours
}

/* 4. Learning. Which type of customer to serve next, when their value is unknown. */
function nextCustomer(types, random) {
  let best = null, top = -Infinity;
  for (const type of types) {
    if (type.queue === 0) continue;

    // Thompson sampling: draw a plausible value from what we believe so far
    const value = sampleBeta(1 + type.good, 1 + type.bad, random);

    // a longer line makes serving that type more attractive
    const index = value + 0.012 * type.queue;
    if (index > top) { top = index; best = type; }
  }
  return best;
}

/* Helpers */
function smooth(k) { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }

function randomFrom(seed) {                           // a repeatable stream of random numbers
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

function sampleBeta(a, b, random) {
  const gamma = k => { let s = 0; for (let i = 0; i < k; i++) s -= Math.log(random()); return s; };
  const x = gamma(a);
  return x / (x + gamma(b));
}

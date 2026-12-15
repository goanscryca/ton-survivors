// Загрузчик 100 000 вопросов из чанков Wikidata (packs/wd_000.json .. wd_099.json)
(function () {
  const starter = [
    { cat: 'История', type: 'text', q: 'Как назывался договор о ненападении между СССР и Германией, подписанный в августе 1939 года?', ans: ['пакт молотова-риббентропа', 'пакт молотова — риббентропа', 'молотова-риббентропа'], info: 'Пакт Молотова — Риббентропа был подписан 23 августа 1939 года в Москве.' },
    { cat: 'История', type: 'text', q: 'Как назывался договор 1494 года о разделе сфер влияния в мире между Испанией и Португалией?', ans: ['тордесильясский договор', 'тордесильясский'], info: 'Тордесильясский договор разделил Новые земли по меридиану.' },
    { cat: 'Музыка', type: 'quiz', q: 'Какая симфония Людвига ван Бетховена известна как «Героическая»?', opts: ['Третья', 'Пятая', 'Шестая', 'Девятая'], ans: 0, info: 'Симфония № 3 ми-бемоль мажор («Героическая»), 1803–1804 гг.' },
    { cat: 'Музыка', type: 'quiz', q: 'В какой симфонии Бетховена звучит знаменитая «Ода к радости»?', opts: ['Пятой', 'Седьмой', 'Восьмой', 'Девятой'], ans: 3, info: 'Девятая симфония (1824) — последнее крупное произведение Бетховена.' },
    { cat: 'Спорт', type: 'quiz', q: 'Какая страна выиграла самый первый чемпионат мира по футболу в 1930 году?', opts: ['Бразилия', 'Аргентина', 'Уругвай', 'Италия'], ans: 2, info: 'Уругвай победил Аргентину со счётом 4:2 в финале в Монтевидео.' }
  ];

  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function convertItem(raw, rng) {
    const r = rng();
    if (raw.n && Array.isArray(raw.n) && r < 0.22) {
      const val = Number(raw.n[0]);
      if (!Number.isNaN(val)) {
        const unit = raw.n[1] === 'год' ? 'г.' : (raw.n[1] || '');
        const span = Math.max(10, Math.round(Math.abs(val) * 0.08) || 20);
        const min = unit === 'г.' ? Math.max(0, val - 35) : Math.floor(val - span);
        const max = unit === 'г.' ? Math.min(2026, val + 35) : Math.ceil(val + span);
        const step = Math.abs(max - min) > 100 ? Math.max(1, Math.round((max - min) / 100)) : 1;
        const tol = Math.max(step, Math.round((max - min) * 0.08));
        return {
          cat: raw.c || 'Общее',
          type: 'precision',
          q: raw.q,
          min,
          max,
          step,
          ans: val,
          tol,
          unit,
          info: `Точный ответ: ${raw.a}${unit ? ' ' + unit : ''}.`
        };
      }
    }

    if (raw.o && raw.o.length >= 2 && r < 0.78) {
      const ansIdx = raw.o.indexOf(raw.a);
      if (ansIdx !== -1) {
        return {
          cat: raw.c || 'Общее',
          type: 'quiz',
          q: raw.q,
          opts: raw.o,
          ans: ansIdx,
          info: `Верный ответ: ${raw.a}.`
        };
      }
    }

    const acc = (raw.acc && raw.acc.length ? raw.acc : [raw.a])
      .map(s => String(s).trim().toLowerCase())
      .filter(Boolean);
    return {
      cat: raw.c || 'Общее',
      type: 'text',
      q: raw.q,
      ans: acc,
      info: `Верный ответ: ${raw.a}.`
    };
  }

  window.UNIVERSE_QUESTIONS = starter;
  window.TOTAL_QUESTIONS_COUNT = 100000;

  window.getUniverseQuestion = function (rng, index) {
    return starter[index % starter.length];
  };

  window.loadUniversePack = function (seedStr, makeRngFn, onReady) {
    if (typeof fetch !== 'function') return;
    const chunkIdx = hashStr(String(seedStr)) % 100;
    const padded = String(chunkIdx).padStart(3, '0');
    const url = `packs/wd_${padded}.json`;

    fetch(url)
      .then(res => (res.ok ? res.json() : null))
      .then(items => {
        if (!Array.isArray(items) || !items.length) return;
        const rng = makeRngFn(String(seedStr) + '_q');
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        const converted = copy.slice(0, 120).map(raw => convertItem(raw, rng));
        if (typeof onReady === 'function') onReady(converted);
      })
      .catch(() => {});
  };
})();

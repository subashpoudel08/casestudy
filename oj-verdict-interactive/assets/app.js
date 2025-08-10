/* OJ Verdict Interactive - Client-side rendering for all pages */
/* global window, document */

(() => {
  const data = window.videoData;
  if (!data || !data.timestamps) return;

  const page = document.body.dataset.page;

  const by = {
    timestamp: (a, b) => a.timestamp.localeCompare(b.timestamp),
    topic: (a, b) => a.topic.localeCompare(b.topic) || a.timestamp.localeCompare(b.timestamp),
  };

  function uniqueTopics(timestamps) {
    return Array.from(new Set(timestamps.map(t => t.topic)));
  }

  function mmssToSeconds(mmss) {
    const [m, s] = mmss.split(':').map(Number);
    return (m * 60) + s;
  }

  function secondsToMmss(total) {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function computeStats() {
    const ts = data.timestamps.slice().sort(by.timestamp);
    const start = ts[0]?.timestamp ?? '00:00';
    const end = ts[ts.length - 1]?.timestamp ?? start;
    const span = secondsToMmss(mmssToSeconds(end) - mmssToSeconds(start));
    return {
      count: ts.length,
      start,
      end,
      span,
      topics: uniqueTopics(ts).length,
    };
  }

  function h(tag, className = '', children = []) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (!Array.isArray(children)) children = [children];
    for (const child of children) {
      if (child == null) continue;
      if (typeof child === 'string') el.innerHTML += child;
      else el.appendChild(child);
    }
    return el;
  }

  function makeAnchorId(timestamp, topic) {
    return `t-${timestamp.replace(':', '-')}-${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
    }
  }

  function renderHome() {
    const stats = computeStats();
    const elCount = document.getElementById('stat-timestamps');
    const elSpan = document.getElementById('stat-span');
    const elTopics = document.getElementById('stat-topics');
    if (elCount) elCount.textContent = String(stats.count);
    if (elSpan) elSpan.textContent = `${stats.start}–${stats.end}`;
    if (elTopics) elTopics.textContent = String(stats.topics);
    document.title = `${data.video_title} • OJ Verdict Interactive`;
  }

  function renderTimeline() {
    document.title = `Timeline • ${data.video_title}`;
    const container = document.getElementById('timeline');
    const q = document.getElementById('q');
    const topicFilter = document.getElementById('topicFilter');
    const groupByTopic = document.getElementById('groupByTopic');

    // Populate topic filter
    const topics = ['All topics', ...uniqueTopics(data.timestamps)];
    topicFilter.innerHTML = topics.map((t, i) => `<option value="${i === 0 ? '' : t}">${t}</option>`).join('');

    function matches(item, queryText, topic) {
      const inTopic = !topic || item.topic === topic;
      if (!queryText) return inTopic;
      const hay = [item.timestamp, item.topic, ...(item.details || [])].join(' ').toLowerCase();
      return inTopic && hay.includes(queryText.toLowerCase());
    }

    function card(item) {
      const id = makeAnchorId(item.timestamp, item.topic);
      const detailsList = (item.details || []).map(d => `<li class="leading-relaxed">${d}</li>`).join('');
      const wrapper = h('div', 'group rounded-xl border bg-white p-5 shadow-sm hover:shadow transition');
      wrapper.id = id;
      wrapper.innerHTML = `
        <div class="flex items-start justify-between gap-4">
          <div>
            <a href="#${id}" class="inline-flex items-center gap-2 text-sm font-mono text-indigo-700 hover:underline">
              <span>⏱️</span><span>${item.timestamp}</span>
            </a>
            <h3 class="mt-1 text-lg font-semibold">${item.topic}</h3>
          </div>
          <button class="copy-link text-xs rounded-md border px-2 py-1 text-gray-600 hover:bg-gray-50">Copy link</button>
        </div>
        <ul class="mt-3 list-disc pl-5 text-sm text-gray-700 space-y-1">${detailsList}</ul>
      `;
      wrapper.querySelector('.copy-link').addEventListener('click', () => {
        const url = `${location.origin}${location.pathname}#${id}`;
        copyToClipboard(url);
        const btn = wrapper.querySelector('.copy-link');
        const old = btn.textContent; btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = old; }, 1200);
      });
      return wrapper;
    }

    function groupBy(items, keyFn) {
      const map = new Map();
      for (const it of items) {
        const key = keyFn(it);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(it);
      }
      return map;
    }

    function render() {
      const queryText = q.value.trim();
      const topic = topicFilter.value || '';
      const filtered = data.timestamps.filter(it => matches(it, queryText, topic)).sort(by.timestamp);
      container.innerHTML = '';
      if (groupByTopic.checked) {
        const grouped = groupBy(filtered, it => it.topic);
        for (const [topicName, items] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
          const section = h('section', 'mb-6');
          section.appendChild(h('h2', 'mb-3 text-lg font-semibold flex items-center justify-between', [
            `${topicName} `,
            h('span', 'text-xs text-gray-500', [`(${items.length})`])
          ]));
          const list = h('div', 'grid gap-3');
          for (const it of items.sort(by.timestamp)) list.appendChild(card(it));
          section.appendChild(list);
          container.appendChild(section);
        }
      } else {
        const list = h('div', 'grid gap-3');
        for (const it of filtered) list.appendChild(card(it));
        container.appendChild(list);
      }

      // If hash present, scroll into view
      if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    q.addEventListener('input', render);
    topicFilter.addEventListener('change', render);
    groupByTopic.addEventListener('change', render);
    render();
  }

  function renderThemes() {
    document.title = `Themes • ${data.video_title}`;
    const container = document.getElementById('themes');

    const THEMES = [
      { key: 'race', name: 'Race & LAPD Bias', emoji: '⚖️', keywords: ['race', 'racism', 'lAPD', 'fuhrman', 'bias', 'police misconduct'] },
      { key: 'glove', name: 'The Glove & Reasonable Doubt', emoji: '🧤', keywords: ['glove', "doesn't fit", 'acquit', 'fit'] },
      { key: 'chase', name: 'The White Bronco Chase', emoji: '🚙', keywords: ['bronco', 'chase', '405', 'freeway', 'pursuit'] },
      { key: 'media', name: 'Media & Public Reaction', emoji: '📺', keywords: ['media', 'televised', 'public', 'crowds', 'special report', 'coverage'] },
      { key: 'defense', name: 'Defense Strategy & Dream Team', emoji: '🧠', keywords: ['defense', 'cochran', 'shapiro', 'bailey', 'dershowitz', 'toobin', 'dream team'] },
      { key: 'evidence', name: 'Evidence & Forensics', emoji: '🧬', keywords: ['dna', 'evidence', 'blood', 'contamination', 'chain of custody', 'sock', 'rockingham'] },
      { key: 'verdict', name: 'Verdict & Jury', emoji: '🧑‍⚖️', keywords: ['verdict', 'not guilty', 'juror', 'jury', 'announcement'] },
      { key: 'crime', name: 'Crime Scene & Victims', emoji: '🚧', keywords: ['crime scene', 'bundy', 'victims', 'nicole', 'goldman', 'stabbed', 'slashed'] },
    ];

    function collect(theme) {
      const result = [];
      for (const item of data.timestamps) {
        const text = [item.timestamp, item.topic, ...(item.details || [])].join(' ').toLowerCase();
        if (theme.keywords.some(k => text.includes(k.toLowerCase()))) result.push(item);
      }
      return result;
    }

    for (const theme of THEMES) {
      const items = collect(theme).sort(by.timestamp);
      const first = items[0];
      const card = h('div', 'rounded-xl border bg-white p-5 shadow-sm hover:shadow transition');
      card.innerHTML = `
        <div class="flex items-start justify-between gap-4">
          <div>
            <div class="text-2xl">${theme.emoji}</div>
            <h3 class="mt-2 text-lg font-semibold">${theme.name}</h3>
            <p class="mt-1 text-sm text-gray-600">${items.length ? `${items.length} related moments` : 'No direct matches in this dataset'}</p>
          </div>
          <a class="rounded-md border px-2 py-1 text-xs text-gray-600 hover:bg-gray-50" href="./timeline.html${first ? '#' + makeAnchorId(first.timestamp, first.topic) : ''}">Open</a>
        </div>
        ${items.length ? `<ul class="mt-3 list-disc pl-5 text-sm text-gray-700 space-y-1">${items.slice(0, 4).map(i => `<li><span class='font-mono text-indigo-700'>${i.timestamp}</span> • ${i.topic}</li>`).join('')}</ul>` : ''}
      `;
      container.appendChild(card);
    }
  }

  function renderFigures() {
    document.title = `Key Figures • ${data.video_title}`;
    const container = document.getElementById('figures');

    const NAMES = [
      'O.J. Simpson', 'Johnnie Cochran', 'Robert Shapiro', 'F. Lee Bailey', 'Alan Dershowitz',
      'Jeffery Toobin', 'Judge Lance Ito', 'Tom Lange', 'David Aldana', 'Eric Spilman', 'Mark Fuhrman',
      'Nicole Brown Simpson', 'Ronald Goldman', 'Todd Bridges', 'Jim Brown', 'Michael Jackson', 'Jim Moret'
    ];

    function countMentions(name) {
      let count = 0; const hits = [];
      const needle = name.toLowerCase();
      for (const item of data.timestamps) {
        const text = [item.topic, ...(item.details || [])].join(' ').toLowerCase();
        if (text.includes(needle)) { count += 1; hits.push(item); }
      }
      return { count, hits };
    }

    function initials(name) {
      return name.split(/\s+/).map(p => p[0]).join('').slice(0, 3).toUpperCase();
    }

    for (const name of NAMES) {
      const { count, hits } = countMentions(name);
      const first = hits[0];
      const card = h('div', 'rounded-xl border bg-white p-5 shadow-sm hover:shadow transition');
      card.innerHTML = `
        <div class="flex items-start gap-4">
          <div class="h-12 w-12 shrink-0 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 text-white flex items-center justify-center font-semibold">${initials(name)}</div>
          <div class="flex-1">
            <h3 class="text-lg font-semibold">${name}</h3>
            <p class="text-sm text-gray-600">${count} mention${count === 1 ? '' : 's'}</p>
            ${count ? `<ul class="mt-2 list-disc pl-5 text-sm text-gray-700 space-y-1">${hits.slice(0, 3).map(i => `<li><a class='font-mono text-indigo-700 hover:underline' href='./timeline.html#${makeAnchorId(i.timestamp, i.topic)}'>${i.timestamp}</a> • ${i.topic}</li>`).join('')}</ul>` : ''}
          </div>
        </div>
      `;
      container.appendChild(card);
    }
  }

  // Bootstrap per page
  if (page === 'home') renderHome();
  if (page === 'timeline') renderTimeline();
  if (page === 'themes') renderThemes();
  if (page === 'figures') renderFigures();
  if (page === 'case-study') renderCaseStudy();

  function renderCaseStudy() {
    document.title = `Case Study • ${data.video_title}`;
    const container = document.getElementById('case-study');
    const toc = document.getElementById('toc');

    const stats = computeStats();
    const csCount = document.getElementById('cs-stat-count');
    const csSpan = document.getElementById('cs-stat-span');
    const csTopics = document.getElementById('cs-stat-topics');
    if (csCount) csCount.textContent = `${stats.count} timestamps`;
    if (csSpan) csSpan.textContent = `${stats.start}–${stats.end} (${stats.span})`;
    if (csTopics) csTopics.textContent = `${stats.topics} unique topics`;

    const sections = [
      {
        id: 'summary', emoji: '🧭', title: 'Executive Summary',
        description: 'The trial combined celebrity, violence, race, and unprecedented media coverage. The jury returned a not guilty verdict, while public opinion remained sharply divided.',
        items: () => data.timestamps.slice(0, 1),
      },
      {
        id: 'crime', emoji: '🚧', title: 'Crime Scene & Victims',
        description: 'Bundy Drive became the focal point. Images of the scene and the identification of Nicole Brown Simpson and Ronald Goldman set the tone for the case.',
        keywords: ['bundy', 'crime scene', 'victims', 'nicole', 'goldman', 'stabbed', 'slashed'],
      },
      {
        id: 'evidence', emoji: '🧬', title: 'Evidence & Forensics',
        description: 'DNA results, blood evidence, and the infamous glove dominated the forensic narrative, contested by claims of contamination and chain-of-custody issues.',
        keywords: ['dna', 'evidence', 'blood', 'glove', 'contamination', 'chain of custody', 'sock', 'rockingham'],
      },
      {
        id: 'defense', emoji: '🧠', title: 'Defense Strategy & Dream Team',
        description: 'A star-studded defense used meticulous cross-examination and memorable themes to construct reasonable doubt.',
        keywords: ['defense', 'dream team', 'cochran', 'shapiro', 'bailey', 'dershowitz', 'toobin'],
      },
      {
        id: 'race', emoji: '⚖️', title: 'Race, LAPD & Trust',
        description: 'Allegations of racism and misconduct—centered on the LAPD and Detective Mark Fuhrman—reshaped how jurors weighed the state’s case.',
        keywords: ['race', 'racism', 'lapd', 'fuhrman', 'bias', 'police misconduct'],
      },
      {
        id: 'chase', emoji: '🚙', title: 'The White Bronco Chase',
        description: 'A slow-speed pursuit turned into a national spectacle, forever tying the white Bronco to the case’s mythology.',
        keywords: ['bronco', 'chase', '405', 'freeway', 'pursuit'],
      },
      {
        id: 'verdict', emoji: '🧑‍⚖️', title: 'Verdict & Jury',
        description: 'A jury found O.J. Simpson not guilty. Reactions in court and across the country revealed deep cultural divides.',
        keywords: ['verdict', 'not guilty', 'jury', 'juror', 'announcement'],
      },
      {
        id: 'media', emoji: '📺', title: 'Media & Public Reaction',
        description: 'Wall-to-wall coverage and intense public interest turned the proceedings into a shared national drama.',
        keywords: ['media', 'televised', 'public', 'crowds', 'special report', 'coverage', 'press'],
      },
      {
        id: 'legacy', emoji: '🏛️', title: 'Legacy & Impact',
        description: 'Beyond the courtroom, the trial reshaped expectations around televised justice, celebrity, and race in America.',
        keywords: ['legacy', 'impact', 'cultural', 'phenomenon'],
      }
    ];

    function collectByKeywords(keywords) {
      if (!keywords) return [];
      const res = [];
      for (const item of data.timestamps) {
        const text = [item.timestamp, item.topic, ...(item.details || [])].join(' ').toLowerCase();
        if (keywords.some(k => text.includes(k.toLowerCase()))) res.push(item);
      }
      return res.sort(by.timestamp);
    }

    function entryLink(item) {
      const id = makeAnchorId(item.timestamp, item.topic);
      const url = `./timeline.html#${id}`;
      return `<a class='font-mono text-indigo-700 hover:underline' href='${url}'>${item.timestamp}</a> • ${item.topic}`;
    }

    function renderSection(sec) {
      const sectionEl = h('section', 'rounded-2xl border bg-white p-6 shadow-sm');
      sectionEl.id = `sec-${sec.id}`;
      const header = `
        <div class="flex items-start justify-between gap-4">
          <div>
            <div class="text-2xl">${sec.emoji}</div>
            <h2 class="mt-2 text-xl font-bold">${sec.title}</h2>
            <p class="mt-1 text-gray-600">${sec.description}</p>
          </div>
          <a href="#top" class="hidden sm:inline-flex text-xs rounded-md border px-2 py-1 text-gray-600 hover:bg-gray-50">Top</a>
        </div>`;

      const items = sec.items ? sec.items() : collectByKeywords(sec.keywords);
      const list = items.length
        ? `<ul class="mt-4 list-disc pl-5 text-sm text-gray-700 space-y-1">${items.slice(0, 8).map(entryLink).map(li => `<li>${li}</li>`).join('')}</ul>`
        : `<div class="mt-4 text-sm text-gray-500">No direct matches in this dataset</div>`;

      sectionEl.innerHTML = header + list;
      return sectionEl;
    }

    // Build body
    for (const sec of sections) {
      container.appendChild(renderSection(sec));
    }

    // Build TOC
    if (toc) {
      toc.innerHTML = sections.map(sec => `
        <a href="#sec-${sec.id}" class="block text-sm text-gray-700 hover:text-indigo-700">${sec.emoji} ${sec.title}</a>
      `).join('');
    }
  }
})();



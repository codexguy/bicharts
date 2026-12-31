// BIC generated chart — Selection explainer [D3]
// host contract v1.24.0. A host implementing a DIFFERENT major
// version may not interoperate with this file's mark/slot grammar.
// Regenerate with the MCP generate_chart tool — hand edits are lost.
// bic:keyboard-marks
d3.llmText = function (key, english, vars, count) {
  var fill = function (s, vv) {
    vv = vv || vars;
    return String(s).replace(/\{([a-z][a-z0-9_]*)\}(\.(?!\.))?/g, function (m, k, point) {
      if (!vv || !Object.prototype.hasOwnProperty.call(vv, k)) return m;
      var t = String(vv[k]);
      return point && !/\.$/.test(t) ? t + point : t;
    });
  };
  var en = fill(english);
  var host = d3.llmText.host;
  if (typeof host === 'function') {
    try { var h = host(key, english, vars, count); if (typeof h === 'string' && h !== en && h !== english) return h; } catch (e) {}
  }
  var cat = d3.llmText._cat, lang = d3.llmText._lang;
  if (cat && lang && Object.prototype.hasOwnProperty.call(cat, key)) {
    var v = cat[key];
    if (v && typeof v === 'object') {
      var form = 'other';
      try { form = new Intl.PluralRules(lang).select(typeof count === 'number' ? count : 0); } catch (e) {}
      v = v[form] != null ? v[form] : v.other != null ? v.other : v.many;
    }
    var tv = vars;
    if (vars && typeof vars.grain === 'string' && Object.prototype.hasOwnProperty.call(cat, 'd3.grain.' + vars.grain)
        && typeof cat['d3.grain.' + vars.grain] === 'string' && cat['d3.grain.' + vars.grain]) {
      tv = {};
      for (var vk in vars) if (Object.prototype.hasOwnProperty.call(vars, vk)) tv[vk] = vars[vk];
      tv.grain = cat['d3.grain.' + vars.grain];
      if (vars.grain === 'period' && typeof v === 'string') v = d3.llmText.once(v);
    }
    if (typeof v === 'string' && v) {
      var t = fill(v, tv), left = String(t).match(/\{[a-z][a-z0-9_]*\}/g) || [];
      if (left.every(function (x) { return en.indexOf(x) >= 0; })) return t;
    }
  }
  return en;
};
d3.llmText.once = function (s) {
  var P = '(?:p[e\u00e9]r[i\u00ed]o|jakso|okres|obd|razd|id\u0151szak|d\u00f6nem|\u043f\u0435\u0440[\u0438\u0456]\u043e\u0434|\u03c0\u03b5\u03c1[\u03b9\u03af][\u03bf\u03cc]\u03b4|\u05ea\u05e7\u05d5\u05e4|\u0641\u062a\u0631|\u671f[\u9593\u95f4]|\uae30\uac04|\u0905\u0935\u0927\u093f)(?![a-z_]*\\})';   // not the slot {periods}
  return s.replace(new RegExp('((?:\\S*(?:[^\u00e7]i|[\u0131u\u00fc])n bir )?)\\{grain\\}[- ](\\S*?' + P + '\\S*)', 'gi'), function (m, of, w) {
    return of + (/n bir $/i.test(of) && /^d\u00f6nemi/i.test(w) ? w : w.replace(/(d\u00f6nem(?:ler)?)in?(?=[dei]|[^a-z\u0131]|$)/i, '$1'));
  }).replace(new RegExp('(' + P + '[^.]*?\\.?) ?([(\uff08])\\{grain\\}([)\uff09]|[,:\uff0c\uff1a] ?(?=\\{))', 'gi'), function (m, w, open, end) {
    return /[)\uff09]/.test(end) ? w : w + (open === '(' ? ' (' : open);
  }).replace(new RegExp('(' + P + '[^\\s.,;:\u3000-\u303f]*) \\{grain\\}', 'gi'), '$1')
    .replace(new RegExp('(' + P + '\\S* \\{member\\})[-\u2013]\\{grain\\}', 'gi'), '$1');
};
d3.llmText._lang = null;
d3.llmText._cat = null;
d3.llmText.use = function (lang, catalog) {
  d3.llmText._lang = lang || null; d3.llmText._cat = catalog || null;
  d3.llmText.dates(lang);
};
d3.llmText.dates = function (lang) {
  try {
    var o = d3.llmText._d3orig;
    if (!o) {
      o = d3.llmText._d3orig = { timeFormat: d3.timeFormat, utcFormat: d3.utcFormat, timeParse: d3.timeParse,
        utcParse: d3.utcParse, scaleTime: d3.scaleTime, scaleUtc: d3.scaleUtc };
    }
    var restore = function () { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && o[k]) d3[k] = o[k]; };
    var base = String(lang || '').toLowerCase().split(/[-_]/)[0];
    if (!base || base === 'en' || typeof d3.timeFormatLocale !== 'function' || typeof Intl === 'undefined') { restore(); return; }
    var mk = function (opts) { var x = { timeZone: 'UTC' }; for (var k in opts) x[k] = opts[k]; return new Intl.DateTimeFormat(lang, x); };
    var months = [], shortMonths = [], days = [], shortDays = [], m, w;
    var fM = mk({ month: 'long' }), fMs = mk({ month: 'short' }), fD = mk({ weekday: 'long' }), fDs = mk({ weekday: 'short' });
    for (m = 0; m < 12; m++) { var dm = new Date(Date.UTC(2021, m, 15)); months.push(fM.format(dm)); shortMonths.push(fMs.format(dm)); }
    for (w = 0; w < 7; w++) { var dw = new Date(Date.UTC(2021, 0, 3 + w)); days.push(fD.format(dw)); shortDays.push(fDs.format(dw)); }   // 3 Jan 2021 is a Sunday
    if (months[0] === 'January' && days[0] === 'Sunday') { restore(); return; }   // no names for the language here: keep d3's
    var L = d3.timeFormatLocale({ dateTime: '%x %X', date: '%Y-%m-%d', time: '%H:%M:%S', periods: ['AM', 'PM'],
      days: days, shortDays: shortDays, months: months, shortMonths: shortMonths });
    var wrote = {}, digits = function (spec) { return String(spec).replace(/%[aA],? /, '').replace(/%[bB]/, '%m'); };
    var ordered = function (make, utc) {
      var made = {};   // one formatter for a format: a chart may ask for it again for every mark
      return function (spec) { return Object.prototype.hasOwnProperty.call(made, spec) ? made[spec] : (made[spec] = one(make, utc, spec)); };
    };
    var one = function (make, utc, spec) {
        var plain = make(spec);
        var s = /^([^%]*)(?:%([aA]),? )?%([bB]) (?:%(?:-?d|e)(,? %Y)?|(%Y))((?:[^%]|%-?[HIMSLp%])*)$/.exec(String(spec));
        if (!s) return plain;
        var how = { calendar: 'gregory', numberingSystem: 'latn', month: s[3] === 'b' ? 'short' : 'long' };
        if (utc) how.timeZone = 'UTC';
        if (s[2]) how.weekday = s[2] === 'a' ? 'short' : 'long';
        if (!s[5]) how.day = 'numeric';
        if (s[4] || s[5]) how.year = 'numeric';
        var date = new Intl.DateTimeFormat(lang, how), rest = s[6] ? make(s[6]) : null, inDigits = make(digits(spec));
        var f = function (d) {
          var at = d instanceof Date ? d : new Date(+d);
          if (isNaN(+at)) return plain(d);
          var t = s[1] + date.format(at) + (rest ? rest(at) : '');
          wrote[spec + '\n' + t] = inDigits(at);
          return t;
        };
        f.toString = function () { return String(spec); };
        return f;
    };
    var reads = function (make, english) {
      return function (spec) {
        var p = make(spec), en = english(spec), f = function (t) {
          var k = spec + '\n' + t;
          return Object.prototype.hasOwnProperty.call(wrote, k) ? make(digits(spec))(wrote[k]) : p(t) || en(t);
        };
        f.toString = p.toString;
        return f;
      };
    };
    var inUtc = ordered(L.utcFormat, true), inLocal = ordered(L.format, false);
    d3.timeFormat = inLocal; d3.utcFormat = inUtc; d3.timeParse = reads(L.parse, o.timeParse); d3.utcParse = reads(L.utcParse, o.utcParse);
    var multi = function (utc) {
      var F = utc ? inUtc : inLocal, P = utc ? 'utc' : 'time';
      var iv = function (n) { return d3[P + n]; };
      var fL = F('.%L'), fS = F(':%S'), fMi = F('%H:%M'), fH = F('%H:00'), fDy = F('%a %d'), fW = F('%b %d'), fMo = F('%B'), fY = F('%Y');
      var wk = utc ? d3.utcSunday : d3.timeSunday;
      return function (date) {
        return (iv('Second')(date) < date ? fL : iv('Minute')(date) < date ? fS : iv('Hour')(date) < date ? fMi
          : iv('Day')(date) < date ? fH : iv('Month')(date) < date ? (wk(date) < date ? fDy : fW)
          : iv('Year')(date) < date ? fMo : fY)(date);
      };
    };
    var wrap = function (make, utc) {
      if (typeof make !== 'function') return make;
      var dress = function (sc) {
        var cp = sc.copy;
        sc.tickFormat = function (count, spec) { return spec == null ? multi(utc) : (utc ? inUtc : inLocal)(spec); };
        if (typeof cp === 'function') sc.copy = function () { return dress(cp.apply(sc, arguments)); };
        return sc;
      };
      return function () { return dress(make.apply(this, arguments)); };
    };
    d3.scaleTime = wrap(o.scaleTime, false); d3.scaleUtc = wrap(o.scaleUtc, true);
  } catch (e) {}
};
d3.llmText.touch = function () {
  try { return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches); } catch (e) { return false; }
};
d3.llmFade = function (ink, page, opts) {
  opts = opts || {};
  var need = opts.contrast > 0 ? +opts.contrast : 4.5, k0 = opts.opacity >= 0 && opts.opacity <= 1 ? Math.round(opts.opacity * 100) : 0;
  for (var k = k0; k < 100; k++) if (d3.llmFade.contrast(ink, page, k / 100) >= need + 0.05) return k / 100;   // 0.05: the screen's own rounding
  return 1;
};
d3.llmFade.contrast = function (ink, page, strength) {
  var a = d3.rgb(ink), b = d3.rgb(page), s = strength == null ? 1 : +strength;
  if (isNaN(a.r) || isNaN(b.r)) return 0;
  var part = function (v) { v = Math.round(v) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  var light = function (r, g, l) { return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(l); };
  var x = light(a.r * s + b.r * (1 - s), a.g * s + b.g * (1 - s), a.b * s + b.b * (1 - s)), y = light(b.r, b.g, b.b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
d3.llmFade.hint = function (fg, bg) {
  return d3.llmFade(fg, bg, { contrast: Math.max(4.5, Math.min(5, d3.llmFade.contrast(fg, bg) - 3)) });
};
d3.llmFade.hintOn = function (box, fg, bg) {
  var b = box.node(), css = '.lch-hinted::placeholder{color:inherit;opacity:var(--lch-hint,0.7);}';
  if (!b) return box;
  b.classList.add('lch-hinted');
  b.style.setProperty('--lch-hint', String(d3.llmFade.hint(fg, bg)));
  var sheet = b.ownerDocument.createElementNS('http://www.w3.org/1999/xhtml', 'style');
  b.parentNode.appendChild(sheet);
  try { sheet.sheet.insertRule(css, 0); } catch (e) { sheet.textContent = css; }   // no sheet until the chart is on the page
  return box;
};
d3.llmFade.ringOn = function (box, accent, fg, bg) {
  var b = box.node(), edge = b.style.border, pad = b.style.padding, ring = '2px solid ' + d3.llmFade.edge(accent, fg, bg);
  return box.style('outline', 'none').on('focus.lchring', function () { d3.select(this).style('border', ring).style('padding', '0 3px'); })
    .on('blur.lchring', function () { d3.select(this).style('border', edge).style('padding', pad); });
};
d3.llmFade.page = function (options) {
  var o = options || {}, ok = function (v) { return typeof v === 'string' && v && v !== 'transparent' && !isNaN(d3.rgb(v).r); };
  return ok(o.backgroundColor) ? o.backgroundColor : ok(o.themeBg) ? o.themeBg : '#ffffff';
};
d3.llmFade.text = function (ink, on, opacity) { return d3.llmFade(ink, typeof on === 'string' ? on : d3.llmFade.page(on), { opacity: opacity }); };
d3.llmFade.word = function (color, ink, on) { return d3.llmFade.contrast(color, typeof on === 'string' ? on : d3.llmFade.page(on)) >= 4.5 ? color : ink; };
d3.llmFade.words = function (colors, ink, ons) {
  var own = colors.every(function (c, i) { return d3.llmFade.word(c, null, Array.isArray(ons) ? ons[i] : ons) === c; });
  return colors.map(function (c) { return own ? c : ink; });
};
d3.llmFade.over = function (tint, strength, page) {
  var a = d3.rgb(tint), b = d3.rgb(page);
  return isNaN(a.r) ? page : d3.rgb(a.r * strength + b.r * (1 - strength), a.g * strength + b.g * (1 - strength), a.b * strength + b.b * (1 - strength)).formatHex();
};
d3.llmFade.ink = function (ink, fill) {
  if (d3.llmFade.contrast(ink, fill) >= 4.5) return ink;
  var dark = d3.llmFade.contrast('#111111', fill), light = d3.llmFade.contrast('#ffffff', fill);
  return light > dark ? '#ffffff' : dark >= 4.5 ? '#111111' : '#000000';
};
d3.llmFade.edge = function (accent, ink, page) { return d3.llmFade.contrast(accent, page) >= 3 ? accent : ink; };
d3.llmFade.pointed = function (ink, page) {
  for (var k = 6; k < 100; k++) if (d3.llmFade.contrast(ink, page, k / 100) >= 1.1) break;
  return d3.llmFade.over(ink, k / 100, page);
};
d3.llmFade.checkRoom = function (fontSize) { return Math.round(fontSize * 1.15); };
d3.llmFade.check = function (row, fontSize) {
  return row.append('path').attr('class', 'lch-check').attr('aria-hidden', 'true').attr('pointer-events', 'none').attr('display', 'none')
    .attr('fill', 'none').attr('stroke-width', Math.max(1.5, fontSize / 7)).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
};
d3.llmFade.checkAt = function (mark, x, mid, fontSize) {
  var s = fontSize * 0.3, f = function (v) { return Math.round(v * 10) / 10; };
  return mark.attr('d', 'M' + f(x + s * 0.3) + ',' + f(mid) + 'L' + f(x + s) + ',' + f(mid + s * 0.8) + 'L' + f(x + s * 2.4) + ',' + f(mid - s * 0.9));
};
d3.llmFade.outline = function (rect, ink, options) {
  return rect.attr('fill', 'transparent').attr('stroke', ink).attr('stroke-opacity', d3.llmFade(ink, d3.llmFade.page(options), { opacity: 0.35, contrast: 3 }));
};
d3.llmFade.crisp = function (rect, x, y, w, h) {
  var l = Math.round(x), t = Math.round(y);
  return rect.attr('x', l + 0.5).attr('y', t + 0.5).attr('width', Math.max(0, Math.round(x + w) - l)).attr('height', Math.max(0, Math.round(y + h) - t));
};
d3.llmTextRun = function (text, fontSize, em) {
  var s = String(text == null ? '' : text);
  var wide = (s.match(/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\uffe0-\uffe6]/g) || []).length;
  return (s.length - wide) * fontSize * (em > 0 ? em : 0.6) + wide * fontSize;
};
d3.llmWrapLines = function (svg, text, room, fontSize, most, cut) {
  var TYPE_FLOOR = 10, FS = Math.max(TYPE_FLOOR, +fontSize || TYPE_FLOOR), lines = [], cur = '', gap = '';
  var probe = svg.append('text').attr('font-size', FS).attr('visibility', 'hidden');
  function measure(s) {
    var w = 0;
    probe.text(s);
    try { w = probe.node().getComputedTextLength(); } catch (e) { w = 0; }
    return w > 0 ? w : d3.llmTextRun(s, FS);   // not laid out yet
  }
  var parts = String(text == null ? '' : text).match(/(?:(?![\u00a0\u2003\u2007\u202f])\s)+|\u2003?[\u2e80-\u2fff\u3001-\u9fff\uf900-\ufaff\uff00-\uff60][\u3001\u3002\u3009\u300b\u300d\u300f\u3011\u30fc\uff01\uff09\uff0c\uff0e\uff1a\uff1b\uff1f]*|(?:[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uff60]|[\u00a0\u2003\u2007\u202f]| (?=[%\u066a\u00bb?!:;]+[.,;:)]*(?:\s|$)))+/g) || [];
  if (/[\u0e00-\u0e7f]/.test(text) && typeof Intl.Segmenter === 'function') {
    var words = new Intl.Segmenter('th', { granularity: 'word' });
    parts = [].concat.apply([], parts.map(function (p) { return /[\u0e00-\u0e7f]/.test(p) ? Array.from(words.segment(p), function (w) { return w.segment; }) : [p]; }));
    parts = parts.map(function (p, i) { return i && parts[i - 1] === '\u2003' ? '\u2003' + p : p; }).filter(function (p) { return p !== '\u2003'; });
  }
  function loosen(p) {
    if (!/[\u00a0\u2007\u202f]/.test(p) || !p.trim() || !(measure(p) > room)) return [p];
    var q = p.replace(/([^\d\s(\u00ab\u201c\u201e])[\u00a0\u2007\u202f]+(?=[\p{L}\p{N}])/gu, '$1\n').split('\n');
    if (q.length < 2) return p.split(/[\u00a0\u2007\u202f]+/).join('\n \n').split('\n');
    return [].concat.apply([], q.map(function (s, i) { return i ? [' '].concat(loosen(s)) : loosen(s); }));
  }
  parts = [].concat.apply([], parts.map(loosen));
  parts.forEach(function (p) {
    if (!p.trim()) { gap = cur ? ' ' : ''; return; }
    if (cur && !(most > 0 && lines.length >= most - 1) && measure(cur + gap + p) > room) { lines.push(cur); cur = p; }
    else cur += gap + p;
    gap = '';
  });
  if (cur) lines.push(cur);
  var last = lines[lines.length - 1];
  if (cut && lines.length && measure(last) > room) {
    var head = d3.llmWrapLines(svg, last, room - measure('\u2026'), FS)[0].replace(/[\s,;:.([\u2013\u2014-]+$/, '');
    if (head && measure(head + '\u2026') <= room) lines[lines.length - 1] = head + '\u2026';
  }
  probe.remove();
  return lines;
};
d3.llmSegmented = function (svg, cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px
  cfg = cfg || {};
  var options = cfg.options || {}, container = cfg.container;
  var key = typeof cfg.key === 'string' && cfg.key ? cfg.key : 'segment';
  var onChange = typeof cfg.onChange === 'function' ? cfg.onChange : function () {};
  var offered = Array.isArray(cfg.choices) ? cfg.choices : [];
  var choices = offered.map(d3.llmSegmented.choice).filter(function (c) {
    return c && typeof c.value === 'string' && c.value !== '';
  });
  var noop = { value: function () { return null; }, set: function () {}, g: null,
               bounds: function () { return { left: 0, right: 0, width: 0, height: 0 }; } };
  if (!svg || choices.length < 2) {
    if (svg && offered.length >= 2 && typeof svg.attr === 'function') {
      var inert = svg.attr('data-llm-inert-control');
      svg.attr('data-llm-inert-control', (inert ? inert + ',' : '') + key);
    }
    return noop;
  }
  var fg = options.themeFg || '#252423', accent = options.themeAccent || fg;
  var page = d3.llmFade.page(options), edge = d3.llmFade.edge(accent, fg, page), line = d3.llmFade(fg, page, { opacity: 0.35, contrast: 3 });
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize
    : Math.min(14, Math.min(options.width || 600, options.height || 400) / 55));
  var geo = d3.llmSegmented.measure({ choices: choices, fontSize: fsz, label: cfg.label });
  var x = cfg.x != null ? +cfg.x : 0, y = cfg.y != null ? +cfg.y : 0;
  function isChoice(v) {
    if (typeof v !== 'string') return false;
    for (var i = 0; i < choices.length; i++) if (choices[i].value === v) return true;
    return false;
  }
  var fallback = isChoice(cfg['default']) ? cfg['default'] : choices[0].value;
  var bag = {};
  if (container) {
    if (!container.__lchSegments || typeof container.__lchSegments !== 'object') container.__lchSegments = {};
    bag = container.__lchSegments;
  }
  var ui = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var restoredBag = ui.segments && typeof ui.segments === 'object' ? ui.segments : null;
  var restored = restoredBag && Object.prototype.hasOwnProperty.call(restoredBag, key) ? restoredBag[key] : undefined;
  var cur = isChoice(restored) ? restored : fallback;
  var shown = bag && Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : undefined;
  var codeChange = isChoice(restored) && shown !== undefined && restored !== shown;
  var g = svg.append('g').attr('class', 'llm-segmented').attr('data-segment-key', key);
  var maxW = +cfg.maxWidth > 0 ? +cfg.maxWidth : (+options.width > 0 ? +options.width - x - 4 : Infinity);
  var lay = d3.llmSegmented.layout(geo, maxW);
  var left = x;
  if (cfg.label) {
    g.append('text').attr('class', 'llm-segmented-label')
      .attr('x', left).attr('y', y + fsz * 0.35).attr('font-size', Math.max(TYPE_FLOOR, fsz * 0.9))
      .attr('fill', fg).attr('fill-opacity', d3.llmFade(fg, page, { opacity: 0.75 })).text(String(cfg.label));
    left += geo.labelW;
  }
  var buttons = [];
  choices.forEach(function (c, i) {
    var w = geo.buttonW[i], rowY = y + lay.row[i] * (geo.height + geo.rowGap);
    left = x + lay.left[i];
    var b = g.append('g').attr('class', 'llm-segmented-button lch-control').attr('data-segment-value', c.value)
      .attr('cursor', 'pointer').attr('role', 'button')
      .attr('aria-label', (cfg.label ? String(cfg.label) + ': ' : '') + String(c.label == null ? c.value : c.label));
    b.append('rect').attr('class', 'llm-segmented-hit')
      .call(d3.llmFade.crisp, left, rowY - geo.height / 2, w, geo.height)
      .attr('rx', i === 0 || i === choices.length - 1 ? 3 : 0)
      .attr('stroke', fg).attr('stroke-opacity', line);
    b.append('text').attr('class', 'llm-segmented-text')
      .attr('x', left + w / 2).attr('y', rowY + fsz * 0.35).attr('text-anchor', 'middle')
      .attr('font-size', fsz).text(String(c.label == null ? c.value : c.label));
    if (geo.height < 24) b.append('rect').attr('class', 'llm-press').call(d3.llmFade.crisp, left, rowY - 12, w, 24).attr('fill', 'transparent');
    b.on('click', function (event) {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setCur(c.value, 'click');
    });
    buttons.push({ value: c.value, g: b });
    left += w;
  });
  var chosen = g.append('rect').attr('class', 'llm-segmented-chosen').attr('fill', 'none').attr('stroke', edge).attr('stroke-width', 2)
    .attr('pointer-events', 'none');
  function paint() {
    buttons.forEach(function (bt) {
      var on = bt.value === cur;
      bt.g.attr('aria-pressed', on ? 'true' : 'false');
      var hit = bt.g.select('rect').attr('fill', on ? accent : 'transparent').attr('fill-opacity', on ? 0.18 : 0);
      if (on) ['x', 'y', 'width', 'height', 'rx'].forEach(function (k) { chosen.attr(k, hit.attr(k)); });
      bt.g.select('text').attr('fill', on ? d3.llmFade.ink(fg, d3.llmFade.over(accent, 0.18, page)) : fg).attr('font-weight', on ? 'bold' : 'normal');
    });
  }
  function persist() {
    bag[key] = cur;
    if (typeof options.setUiState !== 'function') return;
    var live = container && container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState
      ? container.__lchUiLive : null;
    var base = live || ui;
    var next = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) next[k] = base[k];
    next.segments = {};
    for (k in bag) if (Object.prototype.hasOwnProperty.call(bag, k)) next.segments[k] = bag[k];
    if (container) { container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState; }
    try { options.setUiState(next); } catch (e) { /* persistence is advisory, never fatal */ }
  }
  function report() {
    if (!options || typeof options.onControlChange !== 'function') return;
    try { options.onControlChange({ control: 'segmented', key: key, value: cur }); }
    catch (e) { /* telemetry is advisory, never fatal */ }
  }
  function setCur(v, phase) {
    if (!isChoice(v)) return;
    if (v === cur && phase !== 'init') return;         // re-clicking the active button does nothing
    cur = v;
    paint();
    if (phase === 'click') { persist(); report(); }
    onChange(cur, phase);
  }
  paint();
  bag[key] = cur;
  if (codeChange) persist();
  onChange(cur, 'init');
  return {
    value: function () { return cur; },
    g: g,
    set: function (v, fire) { setCur(v, fire === false ? 'init' : 'click'); },
    bounds: function () { return { left: x, right: x + lay.width, width: lay.width, height: lay.height }; }
  };
};
d3.llmSegmented.measure = function (cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px - the row draws no smaller, so it reserves no smaller
  cfg = cfg || {};
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize : 11);
  var choices = (Array.isArray(cfg.choices) ? cfg.choices : []).map(d3.llmSegmented.choice);
  var pad = fsz * 0.9;
  var buttonW = choices.map(function (c) {
    var t = String(c && (c.label == null ? c.value : c.label));
    return Math.max(24, Math.round(d3.llmTextRun(t, fsz, 0.6) + pad * 2));
  });
  var labelW = cfg.label ? Math.round(d3.llmTextRun(cfg.label, Math.max(TYPE_FLOOR, fsz * 0.9), 0.6) + fsz * 0.6) : 0;
  var width = labelW + buttonW.reduce(function (a, b) { return a + b; }, 0);
  var tall = Math.max(20, Math.round(fsz * 1.9));
  var geo = { width: width, height: tall, rowGap: Math.max(2, 24 - tall), buttonW: buttonW, labelW: labelW };
  if (!(+cfg.maxWidth > 0)) return geo;
  var lay = d3.llmSegmented.layout(geo, +cfg.maxWidth);
  return { width: lay.width, height: lay.height, buttonW: buttonW, labelW: labelW, rows: lay.rows };
};
d3.llmSegmented.layout = function (geo, maxW) {
  var start = geo.labelW, left = start, row = 0, lefts = [], rows = [], right = start;
  for (var i = 0; i < geo.buttonW.length; i++) {
    var w = geo.buttonW[i];
    if (left + w > maxW && left > start) { row++; left = start; }
    lefts.push(left); rows.push(row); left += w; if (left > right) right = left;
  }
  var n = row + 1;
  return { left: lefts, row: rows, width: right, height: n * geo.height + (n - 1) * geo.rowGap, rows: n };
};
d3.llmSegmented.choice = function (c) { return typeof c === 'string' ? { value: c, label: c } : c; };
d3.llmMenu = function (cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px
  cfg = cfg || {};
  var g = cfg.g;
  if (!g || typeof g.node !== 'function' || !g.node()) return null;
  var items = (cfg.items || []).map(function (it) { return { value: String(it.value), text: String(it.text == null ? it.value : it.text) }; });
  if (!items.length) return null;
  var cls = cfg.cls ? String(cfg.cls) : 'lch-menu', valueAttr = cfg.valueAttr ? String(cfg.valueAttr) : 'data-menu-value';
  var fg = cfg.fg || '#252423', accent = cfg.accent || fg, bg = cfg.bg || '#ffffff';
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize : 12);
  var x = isFinite(+cfg.x) ? +cfg.x : 0, top = isFinite(+cfg.y) ? +cfg.y : 0;
  var width = +cfg.width > 0 ? +cfg.width : 200, frameH = +cfg.frameH > 0 ? +cfg.frameH : Infinity;
  var label = cfg.label == null ? '' : String(cfg.label);
  var hasPinned = cfg.pinned !== undefined && cfg.pinned !== null, pinned = hasPinned ? String(cfg.pinned) : null;
  var useSearch = cfg.search === undefined ? items.length > 12 : !!cfg.search;   // forced on below when the rows do not fit
  var words = cfg.words || {};
  var onPick = typeof cfg.onPick === 'function' ? cfg.onPick : function () {};
  var geo = d3.llmMenu.geometry(fsz), fit = d3.llmMenu.fit;
  var stop = function (ev) { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); };
  var eat = function (ev) { if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); stop(ev); };
  var isPress = function (k) { return k === 'Enter' || k === ' ' || k === 'Spacebar'; };
  var line = d3.llmFade(fg, bg, { opacity: 0.35, contrast: 3 });   // the outline says where the control is, on any page
  function box(sel, bx, by, bw, bh) {
    sel.attr('role', 'button').attr('tabindex', 0).attr('cursor', 'pointer').style('outline', 'none');
    sel.append('rect').attr('class', cls + '-hit').attr('x', bx).attr('y', by).attr('width', bw).attr('height', bh)
      .attr('rx', 3).attr('fill', bg).attr('stroke', fg).attr('stroke-opacity', line);   // an SVG rect with no fill paints black
    var ring = sel.append('rect').attr('class', 'lch-focus-ring').attr('x', bx + 1).attr('y', by + 1)
      .attr('width', Math.max(0, bw - 2)).attr('height', Math.max(0, bh - 2)).attr('rx', 3).attr('fill', 'none')
      .attr('stroke', d3.llmFade.edge(accent, fg, bg)).attr('stroke-width', 2).attr('pointer-events', 'none').attr('visibility', 'hidden');
    sel.on('focus.lchring', function () { ring.attr('visibility', 'visible'); })
       .on('blur.lchring', function () { ring.attr('visibility', 'hidden'); });
    return sel;
  }
  var tw = d3.llmMenu.width(items, width, fsz);
  var toggle = g.append('g').attr('class', cls + '-toggle').attr('aria-expanded', 'false').attr('aria-haspopup', 'true');
  box(toggle, x, top, tw, geo.h);
  var toggleText = toggle.append('text').attr('class', cls + '-text').attr('x', x + geo.padX).attr('y', top + geo.h / 2 + fsz * 0.35)
    .attr('font-size', fsz).attr('fill', fg).attr('pointer-events', 'none');
  var cx = x + tw - geo.padX - geo.caret / 2, cy = top + geo.h / 2;
  toggle.append('path').attr('class', cls + '-caret').attr('pointer-events', 'none').attr('fill', fg)
    .attr('d', 'M' + (cx - geo.caret / 2) + ',' + (cy - geo.caret / 4) + 'L' + (cx + geo.caret / 2) + ',' + (cy - geo.caret / 4)
      + 'L' + cx + ',' + (cy + geo.caret / 4) + 'Z');
  toggle.on('click', function (ev) { stop(ev); if (isOpen) close(true); else open(true); });
  toggle.on('keydown', function (ev) {
    var k = ev && ev.key;
    if (isPress(k) || (k === 'ArrowDown' && !isOpen)) { eat(ev); if (isOpen) close(true); else open(true); }
    else if (k === 'Escape' && isOpen) { eat(ev); close(true); }
  });
  var below = frameH - (top + geo.h + 2), above = top - 2;
  var up = below < geo.h * 5 && above > below;
  var room = Math.min(up ? above : below, geo.h * 14);
  var rowsIn = function (r, withSearch) {
    return Math.floor((r - 8 - (withSearch ? geo.h + 4 + geo.more : 0)) / geo.h);
  };
  if (!useSearch && rowsIn(room, false) < items.length) useSearch = true;
  var cover = false, fits = rowsIn(room, useSearch);
  if (fits < 1 && isFinite(frameH)) { cover = true; room = frameH - 4; fits = rowsIn(room, useSearch); }
  var maxRows = Math.max(1, useSearch ? Math.min(fits, items.length) : items.length);
  var searchH = useSearch ? geo.h + 4 : 0, moreH = useSearch ? geo.more : 0;
  var listH = 4 + searchH + maxRows * geo.h + moreH + 4;
  if (isFinite(frameH) && listH > frameH && moreH) { moreH = 0; listH -= geo.more; }   // the last resort on a tiny frame
  var moreWord = function (n) {
    return words.more != null ? String(words.more).replace('{count}', n)
      : d3.llmText('d3.slicer.more', '{count} more: type to narrow', { count: n }, n);
  };
  var noMatchWord = words.noMatch != null ? String(words.noMatch) : d3.llmText('d3.slicer.no_match', 'No match');
  var longestWord = useSearch && moreH ? Math.max(moreWord(items.length).length, noMatchWord.length) : 0;
  var mark = d3.llmFade.checkRoom(fsz);   // every row keeps room for the chosen one's check mark
  var lw = Math.min(width, Math.max(tw + mark, Math.ceil(longestWord * TYPE_FLOOR * 0.62 + geo.padX * 2 + 8)));
  var ly = cover ? Math.max(0, Math.min(top, frameH - 2 - listH)) : up ? top - 2 - listH : top + geo.h + 2;
  var list = g.append('g').attr('class', cls + '-list').attr('display', 'none');
  list.append('rect').attr('class', cls + '-list-bg').attr('x', x).attr('y', ly).attr('width', lw).attr('height', listH)
    .attr('rx', 3).attr('fill', bg).attr('stroke', fg).attr('stroke-opacity', line);
  var searchNode = null, query = '', isOpen = false, opts = [];
  if (useSearch) {
    var fo = list.append('foreignObject').attr('class', cls + '-search').attr('x', x + 4).attr('y', ly + 4)
      .attr('width', Math.max(0, lw - 8)).attr('height', geo.h);
    var searchWord = words.search != null ? String(words.search) : d3.llmText('d3.slicer.search', 'Search');
    var input = fo.append('xhtml:input').attr('type', 'text').attr('aria-label', searchWord).attr('placeholder', searchWord)
      .attr('style', 'width:100%;height:100%;box-sizing:border-box;margin:0;font-size:' + fsz + 'px;color:' + fg
        + ';background:' + bg + ';border:1px solid ' + fg + ';border-radius:3px;padding:0 4px;');
    d3.llmFade.hintOn(input, fg, bg);
    d3.llmFade.ringOn(input, accent, fg, bg);
    searchNode = input.node();
    input.on('input', function () { query = String(this.value || ''); relayout(); });
    input.on('click', stop);
    input.on('keydown', function (ev) {
      var k = ev && ev.key;
      var shown = listed();
      if (k === 'ArrowDown' && shown.length) { eat(ev); shown[Math.min(hasPinned ? 1 : 0, shown.length - 1)].g.node().focus(); }
      else if (k === 'Enter') { eat(ev); var first = firstPick(shown); if (first) pick(first.value); }
      else if (k === 'Escape') { eat(ev); close(true); }
      else stop(ev);   // typing belongs to the box, never to the host's keyboard
    });
  }
  var rowsTop = ly + 4 + searchH;
  function listed() { return opts.filter(function (p) { return p.g.attr('display') !== 'none'; }); }
  function firstPick(shown) {
    for (var i = 0; i < shown.length; i++) if (!hasPinned || shown[i].value !== pinned) return shown[i];
    return shown[0] || null;
  }
  items.forEach(function (it) {
    var o = list.append('g').attr('class', cls + '-option').attr(valueAttr, it.value)
      .attr('aria-label', label ? label + ': ' + it.text : it.text).attr('display', 'none');
    o.on('click', function (ev) { stop(ev); pick(it.value); });
    o.on('keydown', function (ev) {
      var k = ev && ev.key;
      if (isPress(k)) { eat(ev); pick(it.value); return; }
      var shown = listed(), at = -1;
      for (var i = 0; i < shown.length; i++) if (shown[i].g === o) at = i;
      var to = k === 'ArrowRight' || k === 'ArrowDown' ? at + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? at - 1
        : k === 'Home' ? 0 : k === 'End' ? shown.length - 1 : null;
      if (k === 'Escape') { eat(ev); close(true); return; }
      if (to === null) return;
      eat(ev);
      if (to < 0 && searchNode) { searchNode.focus(); return; }
      var t = shown[Math.max(0, Math.min(shown.length - 1, to))];
      if (t) t.g.node().focus();
    });
    var hit = box(o, x + 4, rowsTop, Math.max(0, lw - 8), geo.h), tick = d3.llmFade.check(o, fsz);
    var t = o.append('text').attr('class', cls + '-text').attr('x', x + 4 + geo.padX + mark).attr('font-size', fsz).attr('fill', fg)
      .attr('pointer-events', 'none').text(fit(it.text, lw - 8 - geo.padX * 2 - mark, fsz));
    var p = { value: it.value, g: o, text: it.text, place: function (rowY) {
      hit.select('rect.' + cls + '-hit').attr('y', rowY);
      hit.select('rect.lch-focus-ring').attr('y', rowY + 1);
      d3.llmFade.checkAt(tick, x + 4 + geo.padX * 0.6, rowY + geo.h / 2, fsz);
      t.attr('y', rowY + geo.h / 2 + fsz * 0.35);
    } };
    opts.push(p);
    o.on('mouseenter.lchhover', function () { point(p); }).on('mouseleave.lchhover', function () { if (pointed === p) point(null); });
  });
  var moreText = list.append('text').attr('class', cls + '-more').attr('x', x + 4 + geo.padX)
    .attr('y', rowsTop + maxRows * geo.h + geo.more * 0.75).attr('display', moreH ? null : 'none').attr('font-size', TYPE_FLOOR).attr('fill', fg).attr('fill-opacity', d3.llmFade(fg, bg, { opacity: 0.7 }));
  function relayout() {
    var q = query.trim().toLowerCase(), n = 0, hiddenCount = 0, matches = 0;
    opts.forEach(function (p) {
      var isPin = hasPinned && p.value === pinned;
      var hit = isPin || !q || p.text.toLowerCase().indexOf(q) >= 0;
      if (hit && !isPin) matches++;
      if (hit && n < maxRows) { p.place(rowsTop + n * geo.h); p.g.attr('display', null); n++; }
      else { p.g.attr('display', 'none'); if (hit) hiddenCount++; }
    });
    var w = hiddenCount > 0 ? moreWord(hiddenCount) : (q && !matches ? noMatchWord : '');
    moreText.text(fit(w, lw - 8 - geo.padX * 2, TYPE_FLOOR));
  }
  var ear = 0, priorEar;
  while ((priorEar = g.on('focusout.lchmenu' + ear)) && priorEar.toggle && g.node().contains(priorEar.toggle)) ear++;
  if (g.attr('tabindex') == null) g.attr('tabindex', -1);   // a browser makes a drawn element that listens for focus a Tab stop of its own, with no name
  var onLeave = function (ev) {
    var to = ev && ev.relatedTarget;
    if (isOpen && (!to || !(toggle.node().contains(to) || list.node().contains(to)))) close(false);
  };
  onLeave.toggle = toggle.node();
  g.on('focusout.lchmenu' + ear, onLeave);
  function lift() {
    try { var had = toggle.node().ownerDocument.activeElement; g.raise(); if (had && had !== had.ownerDocument.activeElement && toggle.node().contains(had)) had.focus(); } catch (e) { /* the order of groups is cosmetic */ }
  }
  function open(focusSearch) {
    if (isOpen) return;
    lift();
    isOpen = true;
    query = '';
    if (searchNode) searchNode.value = '';
    list.attr('display', null);
    toggle.attr('aria-expanded', 'true');
    relayout();
    if (focusSearch && searchNode && typeof searchNode.focus === 'function') searchNode.focus();
    else if (focusSearch) { var f = firstPick(listed()); if (f) f.g.node().focus(); }
  }
  function close(focusToggle) {
    if (!isOpen) return;
    isOpen = false;
    list.attr('display', 'none');
    opts.forEach(function (p) { p.g.attr('display', 'none'); });
    point(null);
    toggle.attr('aria-expanded', 'false');
    if (focusToggle) toggle.node().focus();
  }
  function pick(v) { close(true); onPick(v); }
  function point(p) { var was = pointed; pointed = p; if (was) tone(was); if (p) tone(p); }
  var pointed = null, cur = '';
  function tone(p) {
    var on = p.value === cur, fill = p === pointed ? d3.llmFade.pointed(fg, bg) : bg;
    p.g.attr('aria-pressed', on ? 'true' : 'false');
    p.g.select('rect.' + cls + '-hit').attr('fill', on ? accent : fill).attr('fill-opacity', on ? 0.18 : 1);
    var ink = on ? d3.llmFade.ink(fg, d3.llmFade.over(accent, 0.18, bg)) : fill === bg ? fg : d3.llmFade.ink(fg, fill);
    p.g.select('text').attr('font-weight', on ? 'bold' : 'normal').attr('fill', ink);
    p.g.select('path.lch-check').attr('display', on ? null : 'none').attr('stroke', ink);
  }
  function paint(current, shownText) {
    cur = current == null ? (hasPinned ? pinned : '') : String(current);
    opts.forEach(tone);
    var shown = shownText != null ? String(shownText) : (function () {
      for (var i = 0; i < opts.length; i++) if (opts[i].value === cur) return opts[i].text;
      return '';
    })();
    toggleText.text(fit(shown, tw - geo.padX * 2 - geo.caret - 4, fsz));
    toggle.attr('aria-label', label ? label + ': ' + shown : shown);
  }
  return { g: g, toggle: toggle, width: tw, listWidth: lw, height: geo.h, open: open, close: close, isOpen: function () { return isOpen; },
           paint: paint, options: opts };
};
d3.llmMenu.geometry = function (fsz) {
  var h = Math.max(20, Math.round(fsz * 1.9));
  return { h: h, gap: 4, padX: Math.round(fsz * 0.7), caret: Math.round(fsz * 0.8), labelH: Math.round(Math.max(10, fsz * 0.9) * 1.6),
           more: 14 };
};
d3.llmMenu.fit = function (text, maxW, fs) {
  var s = String(text == null ? '' : text), room = Math.floor(Math.max(0, maxW) / (fs * 0.62));
  if (s.length <= room) return s;
  return room >= 2 ? s.slice(0, room - 1) + '\u2026' : '';
};
d3.llmMenu.width = function (items, width, fsz) {
  var geo = d3.llmMenu.geometry(fsz), n = 0;
  for (var i = 0; i < (items || []).length; i++) n = Math.max(n, String(items[i].text == null ? items[i].value : items[i].text).length);
  return Math.min(width, Math.max(geo.h * 5, Math.ceil(n * fsz * 0.62 + geo.padX * 2 + geo.caret + 8)));
};
d3.llmMenu.restore = function (raw, values, fallback) {
  return typeof raw === 'string' && raw !== '' && Array.isArray(values) && values.indexOf(raw) >= 0 ? raw : fallback;
};
d3.llmContrast = function (data, cfg) {
  cfg = cfg || {};
  if (cfg.viewRows != null && !cfg.__view) {
    var vSrc = cfg.viewRows, vList = [], vAll = Array.isArray(data) ? data : ((data && data.rows) || []);
    if (typeof vSrc === 'string') vSrc = vSrc.split(',');
    if (vSrc && !Array.isArray(vSrc) && typeof vSrc.forEach === 'function') { var vTmp = []; vSrc.forEach(function (v) { vTmp.push(v); }); vSrc = vTmp; }
    var vSeen = new Uint8Array(vAll.length);
    (Array.isArray(vSrc) ? vSrc : []).forEach(function (v) {
      var x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
      if (x === Math.floor(x) && x >= 0 && x < vAll.length && !vSeen[x]) { vSeen[x] = 1; vList.push(x); }
    });
    vList.sort(function (a, b) { return a - b; });
    var vLocal = new Int32Array(vAll.length).fill(-1);
    vList.forEach(function (g, l) { vLocal[g] = l; });
    var vRows = vList.map(function (g) { return vAll[g]; });
    var vData = Array.isArray(data) ? vRows : Object.assign({}, data, { rows: vRows });
    var vCfg = Object.assign({}, cfg, { __view: true });
    var toLocal = function (rowIdxs) {
      var list = rowIdxs, outL = [];
      if (typeof list === 'string') list = list.split(',');
      else if (list && !Array.isArray(list) && typeof list.forEach === 'function') { var t = []; list.forEach(function (v) { t.push(v); }); list = t; }
      (Array.isArray(list) ? list : []).forEach(function (v) {
        var x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
        if (x === Math.floor(x) && x >= 0 && x < vAll.length && vLocal[x] >= 0) outL.push(vLocal[x]);
      });
      return outL;
    };
    var toGlobal = function (idx) { return (idx || []).map(function (l) { return vList[l]; }); };
    var vInner = d3.llmContrast(vData, vCfg), vOut = Object.create(vInner);
    vOut.explain = function (rowIdxs) { return vInner.explain(toLocal(rowIdxs)); };
    vOut.viewRows = vList.slice();
    return vOut;
  }
  var allRows, columns;
  if (Array.isArray(data)) { allRows = data; columns = []; }
  else { columns = (data && data.columns) || []; allRows = (data && data.rows) || []; }
  var n = allRows.length;
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, '$' + k); }
  function get(o, k) { return o['$' + k]; }
  function put(o, k, v) { o['$' + k] = v; }
  var colIdx = {}, colNames = [], ci, cn;
  for (ci = 0; ci < columns.length; ci++) {
    cn = columns[ci] && (columns[ci].name !== undefined ? columns[ci].name : columns[ci]);
    if (cn !== undefined && cn !== null && !has(colIdx, String(cn))) { put(colIdx, String(cn), ci); colNames.push(String(cn)); }
  }
  if (!colNames.length && n && allRows[0] && typeof allRows[0] === 'object' && !Array.isArray(allRows[0])) {
    Object.keys(allRows[0]).forEach(function (c) { put(colIdx, c, -1); colNames.push(c); });
  }
  function cell(row, name) {
    if (row === null || row === undefined) return undefined;
    if (Array.isArray(row)) { var ix = get(colIdx, name); return ix === undefined || ix < 0 ? undefined : row[ix]; }
    return row[name];
  }
  function num(v) {
    if (v === null || v === undefined || typeof v === 'boolean') return NaN;
    if (typeof v === 'string') { v = v.trim(); if (v === '') return NaN; }
    var x = typeof v === 'number' ? v : +v;
    return isFinite(x) ? x : NaN;
  }
  function levelKey(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function norm(s) {
    var t = String(s).toLowerCase();
    if (typeof t.normalize === 'function') t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.replace(/[\s_\-.,;:'"()\[\]{}%#\/\\]+/g, '');
  }
  function resolveName(name) {
    if (name === undefined || name === null) return null;
    var s = String(name);
    if (has(colIdx, s)) return s;
    var t = norm(s), hit = null, count = 0, i;
    if (t === '') return null;
    for (i = 0; i < colNames.length; i++) if (norm(colNames[i]) === t) { hit = colNames[i]; count++; }
    return count === 1 ? hit : null;
  }
  function pick(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  var q = pick(cfg.q, 0.05); if (!(q > 0 && q < 1)) q = 0.05;
  var minStated = typeof cfg.minSelected === 'number' && isFinite(cfg.minSelected);
  var minSelected = Math.max(1, Math.floor(pick(cfg.minSelected, 1)));
  var classicMin = 10;
  function logChoose(a, b) { return lgamma(a + 1) - lgamma(b + 1) - lgamma(a - b + 1); }
  function canReach(k, r) {
    if (!(k >= 1 && r >= 1) || k < minSelected || r < minSelected) return false;
    return Math.log(2) - logChoose(k + r, Math.min(k, r)) < Math.log(q);
  }
  var deltaFloor = pick(cfg.deltaFloor, 0.2);
  var maxLevels = Math.max(1, Math.floor(pick(cfg.maxLevels, 12)));
  var trackRho = pick(cfg.trackRho, 0.7);
  var minLevelRows = pick(cfg.minLevelRows, 5);       // a level under this many rows in view is pooled and not tested
  var minGroupValues = pick(cfg.minGroupValues, 5);   // a measure needs this many non-blank values in each group
  var minSupport = pick(cfg.minSupport, 5);
  var maxBlank = pick(cfg.maxBlank, 0.8);
  var minDescribed = Math.max(2, Math.floor(pick(cfg.minDescribed, 5)));
  var shareGapFloor = pick(cfg.shareGapFloor, 0.1);    // a level's share in the selection vs all rows, 10 points apart
  var shareListed = pick(cfg.shareListed, 0.05);       // a level is described only when it is 5% of either
  var effectFloor = pick(cfg.effectFloor, 0.3);        // |Cliff's delta| for a measure
  var halfShare = pick(cfg.halfShare, 0.7);            // the share of the selection in one half of a measure
  var maxDescribed = Math.max(1, Math.floor(pick(cfg.maxDescribed, 3)));
  var fdrPct = (function () { var v = Math.round(q * 10000) / 100; return String(v); })();
  function lgamma(x) {
    var g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    var a = g[0], t = x + 7.5;
    for (var i = 1; i < 9; i++) a += g[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  var LGAMMA_HALF = 0.5 * Math.log(Math.PI);
  function erfc(x) {
    if (!(x > 0)) return x === 0 ? 1 : (x < 0 ? 2 - erfc(-x) : NaN);
    var u = x * x, i;
    if (u < 1.5) {
      var ap = 0.5, sum = 2, del = 2;
      for (i = 0; i < 500; i++) { ap += 1; del *= u / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-17) break; }
      return 1 - sum * Math.exp(-u + 0.5 * Math.log(u) - LGAMMA_HALF);
    }
    var FP = 1e-300, b = u + 0.5, c = 1 / FP, d = 1 / b, h = d;
    for (i = 1; i < 500; i++) {
      var an = -i * (i - 0.5);
      b += 2; d = an * d + b; if (Math.abs(d) < FP) d = FP;
      c = b + an / c; if (Math.abs(c) < FP) c = FP;
      d = 1 / d;
      var dl = d * c; h *= dl;
      if (Math.abs(dl - 1) < 1e-16) break;
    }
    return Math.exp(-u + 0.5 * Math.log(u) - LGAMMA_HALF) * h;
  }
  function fisherWith(lf, x, k, L, N) {
    if (k <= 0 || L <= 0 || k >= N || L >= N) return 1;
    var lo = Math.max(0, k - (N - L)), hi = Math.min(k, L), base = lf[k] + lf[N - k] + lf[L] + lf[N - L] - lf[N];
    function pmf(t) { return Math.exp(base - lf[t] - lf[L - t] - lf[k - t] - lf[N - L - k + t]); }
    var pobs = pmf(x), cut = pobs * (1 + 1e-7), sum = 0;
    for (var t = lo; t <= hi; t++) { var pt = pmf(t); if (pt <= cut) sum += pt; }
    return sum > 1 ? 1 : sum;
  }
  function logFactorials(upTo) {
    var lf = new Array(upTo + 1);
    lf[0] = 0; if (upTo >= 1) lf[1] = 0;
    for (var i = 2; i <= upTo; i++) lf[i] = lgamma(i + 1);
    return lf;
  }
  var LF = null;
  function fisherP(x, k, L, N) { if (!LF) LF = logFactorials(n); return fisherWith(LF, x, k, L, N); }
  function mwP(U1, n1, n2, tieTerm, ranks) {
    if (ranks && n1 + n2 <= 30) return mwExactP(ranks, n1, U1);
    var nn = n1 + n2, mu = n1 * n2 / 2, U = Math.max(U1, n1 * n2 - U1);
    var s2 = n1 * n2 / 12 * ((nn + 1) - tieTerm / (nn * (nn - 1)));
    if (!(s2 > 0)) return 1;
    var z = (U - mu - 0.5) / Math.sqrt(s2);
    if (!(z > 0)) return 1;
    var p = erfc(z / Math.SQRT2);
    return p > 1 ? 1 : p;
  }
  function mwExactP(ranks, n1, U1) {
    var N = ranks.length, R2 = ranks.map(function (x) { return Math.round(2 * x); }), tot = 0, i, j, s;
    for (i = 0; i < N; i++) tot += R2[i];
    var ways = [];
    for (j = 0; j <= n1; j++) ways.push(new Float64Array(tot + 1));
    ways[0][0] = 1;
    for (i = 0; i < N; i++) for (j = Math.min(n1, i + 1); j >= 1; j--) for (s = tot; s >= R2[i]; s--) ways[j][s] += ways[j - 1][s - R2[i]];
    var all = 0, far = 0, mean = n1 * tot / N, obs = 2 * (U1 + n1 * (n1 + 1) / 2), gap = Math.abs(obs - mean) - 1e-9;
    for (s = 0; s <= tot; s++) { var w = ways[n1][s]; if (!w) continue; all += w; if (Math.abs(s - mean) >= gap) far += w; }
    return all > 0 ? Math.min(1, far / all) : 1;
  }
  function rankOrder(order, vals, size) {
    var ranks = new Float64Array(size), tie = 0, i = 0, m = order.length;
    while (i < m) {
      var j = i;
      while (j + 1 < m && vals[order[j + 1]] === vals[order[i]]) j++;
      var avg = (i + j) / 2 + 1, t = j - i + 1, s;
      for (s = i; s <= j; s++) ranks[order[s]] = avg;
      if (t > 1) tie += t * t * t - t;
      i = j + 1;
    }
    return { ranks: ranks, tie: tie };
  }
  function sortedOrder(vals, present) {
    var order = [], i;
    for (i = 0; i < vals.length; i++) if (present(i)) order.push(i);
    order.sort(function (a, b) { return vals[a] - vals[b] || a - b; });
    return order;
  }
  function pearson(xs, ys, m) {
    var i, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < m; i++) { mx += xs[i]; my += ys[i]; }
    mx /= m; my /= m;
    for (i = 0; i < m; i++) { var dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
  }
  function spearman(xs, ys) {
    var px = [], py = [], i;
    for (i = 0; i < xs.length && i < ys.length; i++) {
      var a = num(xs[i]), b = num(ys[i]);
      if (a === a && b === b) { px.push(a); py.push(b); }
    }
    if (px.length < 3) return NaN;
    var rx = rankOrder(sortedOrder(px, function () { return true; }), px, px.length).ranks;
    var ry = rankOrder(sortedOrder(py, function () { return true; }), py, py.length).ranks;
    return pearson(rx, ry, px.length);
  }
  function benjaminiHochberg(ps, level) {
    var m = ps.length, order = [], i;
    for (i = 0; i < m; i++) order.push(i);
    order.sort(function (a, b) { return ps[a] - ps[b] || a - b; });
    var reject = new Array(m), padj = new Array(m), top = -1, run = Infinity;
    for (i = 0; i < m; i++) if (ps[order[i]] <= ((i + 1) / m) * level) top = i;
    for (i = m - 1; i >= 0; i--) {
      var v = ps[order[i]] * m / (i + 1);
      if (v < run) run = v;
      padj[order[i]] = run > 1 ? 1 : run;
      reject[order[i]] = i <= top;
    }
    return { reject: reject, padj: padj };
  }
  function mannWhitney(xs, ys) {
    var vals = [], i, n1 = 0, n2 = 0;
    for (i = 0; i < xs.length; i++) { var a = num(xs[i]); if (a === a) { vals.push(a); n1++; } }
    for (i = 0; i < ys.length; i++) { var b = num(ys[i]); if (b === b) { vals.push(b); n2++; } }
    var ro = rankOrder(sortedOrder(vals, function () { return true; }), vals, vals.length), r1 = 0;
    for (i = 0; i < n1; i++) r1 += ro.ranks[i];
    var U1 = r1 - n1 * (n1 + 1) / 2;
    return { U: U1, p: mwP(U1, n1, n2, ro.tie), delta: (2 * U1 - n1 * n2) / (n1 * n2), n1: n1, n2: n2 };
  }
  function quantile(sorted, pr) {
    var m = sorted.length;
    if (!m) return NaN;
    var pos = (m - 1) * pr, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  var culture = typeof cfg.culture === 'string' && cfg.culture ? cfg.culture : 'en-US';
  var nfCache = {};
  function nfFor(opts) {
    var key = JSON.stringify(opts);
    if (nfCache[key]) return nfCache[key];
    var f = null;
    if (typeof Intl !== 'undefined' && Intl && typeof Intl.NumberFormat === 'function') {
      try { f = new Intl.NumberFormat(culture, opts); }
      catch (e) { try { f = new Intl.NumberFormat('en-US', opts); } catch (e2) { f = null; } }
    }
    nfCache[key] = f;
    return f;
  }
  function plain(v, maxFrac) {
    var s = String(Math.round(v * Math.pow(10, maxFrac)) / Math.pow(10, maxFrac));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmt(v, opts, maxFrac) {
    var f = nfFor(opts);
    return f ? f.format(v) : plain(v, maxFrac);
  }
  function fmtInt(v) { return fmt(v, { maximumFractionDigits: 0 }, 0); }
  function fmtMag(v, spec) {
    spec = spec || {};
    var x = spec.percent ? v * 100 : v, a = Math.abs(x), s;
    if (typeof spec.fmt === 'function') return spec.fmt(v);   // a format string: the model's own meaning (specOfFormat)
    if (x === 0) s = '0';
    else if (typeof spec.digits === 'number') s = fmt(x, { minimumFractionDigits: spec.fixed ? spec.digits : 0, maximumFractionDigits: spec.digits }, spec.digits);
    else if (a >= 1000000) s = fmt(x, { notation: 'compact', maximumFractionDigits: 1 }, 0);
    else if (a >= 100) s = fmt(x, { maximumFractionDigits: 0 }, 0);
    else if (a >= 10) s = fmt(x, { maximumFractionDigits: 1 }, 1);
    else if (a >= 1) s = fmt(x, { maximumFractionDigits: 2 }, 2);
    else s = fmt(x, { maximumSignificantDigits: 2 }, 3);
    if (spec.percent) s += '%';
    if (spec.prefix && /^[-\u2212]/.test(s)) return s.charAt(0) + spec.prefix + s.slice(1) + (spec.suffix || '');
    return (spec.prefix || '') + s + (spec.suffix || '');
  }
  function fmtShare(share) {
    var pct = share * 100;
    if (pct > 0 && pct < 1) return fmt(pct, { maximumSignificantDigits: 1 }, 1);
    if (pct > 99 && pct < 100) return fmt(Math.min(99.9, pct), { maximumFractionDigits: 1 }, 1);
    return fmtInt(Math.round(pct));
  }
  function plural(count, one, many) { return count === 1 ? one : many; }
  var formats = cfg.formats && typeof cfg.formats === 'object' ? cfg.formats : {};
  function specOfFormat(mf) {
    var f = d3.llmModelFormat(mf, culture, { minus: '-' });
    if (!f) return null;
    var r = d3.llmModelFormat.read(mf);
    return { percent: r.percent, prefix: r.prefix, suffix: r.suffix, model: true, fmt: f, source: mf };
  }
  var specCache = {};
  function specFor(name) {
    if (has(specCache, name)) return get(specCache, name);
    var s = formats[name], spec = null;
    if (typeof s === 'string') spec = specOfFormat(s);
    else if (s && typeof s === 'object') spec = s;
    else {
      var ix = get(colIdx, name), col = ix === undefined || ix < 0 ? null : columns[ix];
      spec = col && typeof col === 'object' ? specOfFormat(col.modelFormat) : null;
    }
    put(specCache, name, spec);
    return spec;
  }
  var axisNames = [], axisVals = [], axisRanks = [], axisFull = [];
  (cfg.axes || []).forEach(function (a) {
    var real = resolveName(a && a.name !== undefined ? a.name : a);
    if (real === null || axisNames.indexOf(real) >= 0) return;
    var vals = new Float64Array(n), cnt = 0, i;
    for (i = 0; i < n; i++) { vals[i] = num(cell(allRows[i], real)); if (vals[i] === vals[i]) cnt++; }
    axisNames.push(real); axisVals.push(vals); axisFull.push(cnt === n);
    axisRanks.push(cnt === n ? rankOrder(sortedOrder(vals, function () { return true; }), vals, n).ranks : null);
  });
  var colorName = cfg.encoded && cfg.encoded.color !== undefined && cfg.encoded.color !== null ? resolveName(cfg.encoded.color) : null;
  function axisSummary(j, mask) {
    var v = [], a = axisVals[j], i;
    for (i = 0; i < n; i++) if (a[i] === a[i] && (!mask || mask[i])) v.push(a[i]);
    if (!v.length) return null;
    v.sort(function (u, w) { return u - w; });
    return { min: v[0], max: v[v.length - 1], median: quantile(v, 0.5), count: v.length };
  }
  var axisAll = axisNames.map(function (a, j) { return axisSummary(j, null); });
  var attrs = [], excluded = [], echoes = [], echoPreps = [], seen = {};
  function drop(name, reason, text) { excluded.push({ name: name, reason: reason, text: d3.llmText('d3.contrast.excluded_field', '{field}: {reason}', { field: name, reason: text }) }); }
  function andList(items) {
    return items.length <= 1 ? items.join('') : d3.llmText('d3.contrast.list_and', '{list} and {last}', { list: items.slice(0, -1).join(', '), last: items[items.length - 1] });
  }
  function guessKind(real) {
    var seenAny = false, i;
    for (i = 0; i < n; i++) {
      var v = cell(allRows[i], real);
      if (levelKey(v) === '') continue;
      seenAny = true;
      if (num(v) !== num(v)) return 'category';
    }
    return seenAny ? 'measure' : 'category';
  }
  function prepCategory(real, order) {
    var keys = new Array(n), counts = {}, distinct = 0, i;
    for (i = 0; i < n; i++) {
      var key = levelKey(cell(allRows[i], real));
      keys[i] = key;
      if (!has(counts, key)) { put(counts, key, 0); distinct++; }
      put(counts, key, get(counts, key) + 1);
    }
    var blanks = has(counts, '') ? get(counts, '') : 0;
    if (n && blanks / n >= maxBlank) return { drop: 'blank', text: d3.llmText('d3.contrast.blank_on', 'blank on {pct}% of rows', { pct: fmtInt(Math.round(100 * blanks / n)) }) };
    if (distinct <= 1) return { drop: 'constant', text: d3.llmText('d3.contrast.same_value', 'the same value on every row') };
    if (n >= 20 && distinct >= 0.9 * n) return { drop: 'identifier', text: d3.llmText('d3.contrast.row_key', 'a row key') };
    var levels = [];
    Object.keys(counts).forEach(function (k) {
      var c = counts[k];
      if (c >= minLevelRows || (n < 4 * minLevelRows && canReach(c, n - c))) levels.push({ key: k.slice(1), count: c });
    });
    levels.sort(function (a, b) {
      var an = a.key === '' ? '(blank)' : a.key, bn = b.key === '' ? '(blank)' : b.key;
      return b.count - a.count || (an < bn ? -1 : an > bn ? 1 : 0);
    });
    levels = levels.slice(0, maxLevels);
    if (!levels.length) return { drop: 'sparse', text: d3.llmText('d3.contrast.too_few_rows', 'too few rows in any value to compare') };
    var map = {}, rowLevel = new Int16Array(n);
    levels.forEach(function (lv, j) { put(map, lv.key, j); lv.name = lv.key === '' ? '(blank)' : lv.key; });
    for (i = 0; i < n; i++) rowLevel[i] = has(map, keys[i]) ? get(map, keys[i]) : -1;
    var binary = levels.length === 2 && levels[0].count + levels[1].count === n;
    return { name: real, kind: 'category', order: order, levels: levels, rowLevel: rowLevel, binary: binary, keys: keys, counts: counts };
  }
  function prepMeasure(real, order) {
    var vals = new Float64Array(n), nn = 0, i, mn = Infinity, mx = -Infinity;
    for (i = 0; i < n; i++) {
      var x = num(cell(allRows[i], real));
      vals[i] = x;
      if (x === x) { nn++; if (x < mn) mn = x; if (x > mx) mx = x; }
    }
    if (n && (n - nn) / n >= maxBlank) return { drop: 'blank', text: d3.llmText('d3.contrast.blank_on', 'blank on {pct}% of rows', { pct: fmtInt(Math.round(100 * (n - nn) / n)) }) };
    if (nn < 2 * minGroupValues && !(n < 4 * minGroupValues && canReach(Math.floor(nn / 2), Math.ceil(nn / 2)))) return { drop: 'sparse', text: d3.llmText('d3.contrast.too_few_values', 'too few values to compare') };
    if (mn === mx) return { drop: 'constant', text: d3.llmText('d3.contrast.same_value', 'the same value on every row') };
    var order_ = sortedOrder(vals, function (j) { return vals[j] === vals[j]; });
    var ro = rankOrder(order_, vals, n);
    var at = { name: real, kind: 'measure', order: order, vals: vals, nn: nn, ranks: ro.ranks, tie: ro.tie, sorted: order_,
      min: mn, max: mx, neverNegative: mn >= 0, track: null };
    var best = null;
    axisNames.forEach(function (axName, j) {
      var rho;
      if (nn === n && axisFull[j]) rho = pearson(ro.ranks, axisRanks[j], n);
      else {
        var px = [], py = [];
        for (var r = 0; r < n; r++) if (vals[r] === vals[r] && axisVals[j][r] === axisVals[j][r]) { px.push(vals[r]); py.push(axisVals[j][r]); }
        rho = px.length < 3 ? NaN : pearson(rankOrder(sortedOrder(px, function () { return true; }), px, px.length).ranks,
          rankOrder(sortedOrder(py, function () { return true; }), py, py.length).ranks, px.length);
      }
      if (rho === rho && Math.abs(rho) >= trackRho && (!best || Math.abs(rho) > Math.abs(best.rho))) best = { axis: axName, rho: rho };
    });
    at.track = best;
    return at;
  }
  (cfg.attributes || []).forEach(function (a, order) {
    var raw = typeof a === 'string' ? a : a && a.name;
    if (raw === undefined || raw === null) return;
    var real = resolveName(raw);
    if (real === null) { drop(String(raw), 'missing', d3.llmText('d3.contrast.not_in_data', 'not in the data')); return; }
    if (has(seen, real)) return;
    put(seen, real, true);
    if (axisNames.indexOf(real) >= 0) { drop(real, 'axis', d3.llmText('d3.contrast.on_axis', 'plotted on an axis')); return; }
    var kind = a && a.kind === 'measure' ? 'measure' : (a && a.kind === 'category' ? 'category' : guessKind(real));
    var prep = kind === 'measure' ? prepMeasure(real, order) : prepCategory(real, order);
    if (prep.drop) { drop(real, prep.drop, prep.text); return; }
    if (prep.kind === 'measure' && prep.track) { echoes.push({ field: real, axis: prep.track.axis, rho: prep.track.rho }); echoPreps.push(prep); return; }
    attrs.push(prep);
  });
  var fieldNames = attrs.map(function (at) { return at.name; });
  var echoText = (function () {
    if (!echoes.length) return null;
    var parts = echoes.map(function (e) { return d3.llmText('d3.contrast.tracks', '{field} tracks {axis}', { field: e.field, axis: e.axis }); });
    var said = andList(parts);
    return d3.llmText('d3.contrast.not_compared', parts.length === 1 ? "{tracks}, so it isn't compared" : "{tracks}, so they aren't compared", { tracks: said }, parts.length);
  })();
  var ZERO_TEXT = d3.llmText('d3.contrast.zero', 'Draw around a group of points to see which of your other fields set them apart');
  var OFF_TEXT = d3.llmText('d3.contrast.lasso_off', 'Lasso is turned off in the settings. Turn it on to draw around a group of points and see which of your other fields set them apart');
  var maxListed = Math.max(1, Math.floor(pick(cfg.maxListed, 8)));
  function fieldsLine() {
    if (!fieldNames.length) return '';
    var shown = fieldNames.slice(0, maxListed).join(', ');
    return d3.llmText('d3.contrast.fields_line', plural(fieldNames.length, '{count} field: {fields}', '{count} fields: {fields}'),
      { count: fmtInt(fieldNames.length), fields: shown + (fieldNames.length > maxListed ? ', ...' : '') }, fieldNames.length);
  }
  function base(k, rest) {
    return { state: '', n: n, k: k, rest: rest, title: null, text: null, findings: [], closest: null, tested: 0, comparisons: 0, footer: null,
      remainder: null, fields: fieldNames.slice(), fieldsText: fieldsLine(), echoes: echoes.map(function (e) { return { field: e.field, axis: e.axis, rho: e.rho }; }),
      echoText: echoText, excluded: excluded.slice(), all: [], share: n ? k / n : 0, headline: null, method: null, ranges: [], measureTable: [] };
  }
  function zero(opts) {
    var r = base(0, n);
    r.state = 'zero';
    r.text = opts && opts.lassoOff ? OFF_TEXT : ZERO_TEXT;
    if (!fieldNames.length) r.text = d3.llmText('d3.contrast.no_fields', 'There are no other fields to compare the points on');
    return r;
  }
  function selectionOf(rowIdxs) {
    var list = rowIdxs, i;
    if (typeof list === 'string') list = list.split(',');
    else if (list && !Array.isArray(list) && typeof list.forEach === 'function') { var tmp = []; list.forEach(function (v) { tmp.push(v); }); list = tmp; }
    var mask = new Uint8Array(n), idx = [];
    if (Array.isArray(list)) {
      for (i = 0; i < list.length; i++) {
        var v = list[i], x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
        if (x !== Math.floor(x) || x < 0 || x >= n) continue;
        if (!mask[x]) { mask[x] = 1; idx.push(x); }
      }
    }
    idx.sort(function (a, b) { return a - b; });
    return { mask: mask, idx: idx, k: idx.length };
  }
  function pKey(p) { return p === 0 ? 0 : Number(p.toPrecision(9)); }
  function better(a, b) {
    var da = Math.abs(a.delta), db = Math.abs(b.delta);
    if (da !== db) return db - da;
    var pa = pKey(a.p), pb = pKey(b.p);
    if (pa !== pb) return pa - pb;
    if (a.at.order !== b.at.order) return a.at.order - b.at.order;
    return a.level < b.level ? -1 : a.level > b.level ? 1 : 0;
  }
  function supportNeed(k, rest) { return Math.min(k, rest) < classicMin ? Math.min(minSupport, Math.max(2, Math.ceil(Math.min(k, rest) / 2))) : minSupport; }
  function categoryTests(at, sel, k, rest, out) {
    var hit = new Array(at.levels.length), j, i;
    for (j = 0; j < hit.length; j++) hit[j] = 0;
    for (i = 0; i < sel.idx.length; i++) { j = at.rowLevel[sel.idx[i]]; if (j >= 0) hit[j]++; }
    var mine = [];
    for (j = 0; j < hit.length; j++) {
      var a = hit[j], L = at.levels[j].count, b = L - a;
      var delta = (a * rest - b * k) / (k * rest);
      mine.push({ at: at, field: at.name, kind: 'category', level: at.levels[j].name, p: fisherP(a, k, L, n), delta: delta,
        a: a, b: b, nS: k, nR: rest, supported: delta > 0 ? a >= supportNeed(k, rest) : k * b >= supportNeed(k, rest) * rest });
    }
    if (at.binary) {
      var over = mine[0].delta >= mine[1].delta ? mine[0] : mine[1], under = over === mine[0] ? mine[1] : mine[0];
      var one = over.supported || !under.supported ? over : under;
      one.supported = over.supported || under.supported;
      mine = [one];
    }
    for (j = 0; j < mine.length; j++) out.push(mine[j]);
  }
  function measureTests(at, sel, out) {
    var r1 = 0, k1 = 0, i;
    for (i = 0; i < sel.idx.length; i++) { var rk = at.ranks[sel.idx[i]]; if (rk > 0) { r1 += rk; k1++; } }
    var n1 = k1, n2 = at.nn - k1;
    var smallGroup = Math.min(sel.k, n - sel.k) < classicMin;
    if (smallGroup ? !canReach(n1, n2) : (n1 < minGroupValues || n2 < minGroupValues)) return;
    var U1 = r1 - n1 * (n1 + 1) / 2;
    var present = [];
    if (n1 + n2 <= 30) for (i = 0; i < n; i++) if (at.ranks[i] > 0) present.push(at.ranks[i]);
    var selRanks = [];
    if (present.length) {
      for (i = 0; i < sel.idx.length; i++) if (at.ranks[sel.idx[i]] > 0) selRanks.push(at.ranks[sel.idx[i]]);
      for (i = 0; i < n; i++) if (at.ranks[i] > 0 && !sel.mask[i]) selRanks.push(at.ranks[i]);
    }
    out.push({ at: at, field: at.name, kind: 'measure', level: '', p: mwP(U1, n1, n2, at.tie, present.length ? selRanks : null), delta: (2 * U1 - n1 * n2) / (n1 * n2),
      nS: n1, nR: n2, supported: true });
  }
  function groupValues(at, mask) {
    var s = [], r = [], i;
    for (i = 0; i < at.sorted.length; i++) { var ix = at.sorted[i]; (mask[ix] ? s : r).push(at.vals[ix]); }
    return { s: s, r: r };
  }
  function describe(c, sel) {
    var at = c.at, f = { field: c.field, kind: c.kind, level: c.level, p: c.p, padj: c.padj, delta: c.delta, tracks: null,
      asColor: colorName !== null && c.field === colorName, note: null, more: 0, moreText: null, others: [] };
    if (c.kind === 'category') {
      f.inSel = c.a; f.inRest = c.b; f.shareSel = c.a / c.nS; f.shareRest = c.b / c.nR;
      f.sentence = d3.llmText('d3.contrast.level_share', '{share_sel}% are {field} = {level}, vs {share_rest}%', { share_sel: fmtShare(f.shareSel), field: c.field, level: c.level, share_rest: fmtShare(f.shareRest) });
    } else {
      var g = groupValues(at, sel.mask), spec = specFor(c.field);
      f.medianSel = quantile(g.s, 0.5); f.medianRest = quantile(g.r, 0.5);
      f.q1Sel = quantile(g.s, 0.25); f.q3Sel = quantile(g.s, 0.75); f.q1Rest = quantile(g.r, 0.25); f.q3Rest = quantile(g.r, 0.75);
      f.min = at.min; f.max = at.max; f.nSel = c.nS; f.nRest = c.nR;
      f.ratio = null;
      var head = { field: c.field, sel: fmtMag(f.medianSel, spec), rest: fmtMag(f.medianRest, spec) };
      if (f.medianSel > 0 && f.medianRest > 0 && at.neverNegative) {
        var ratio = f.medianSel / f.medianRest;
        if (ratio >= 0.1 && ratio <= 10) { f.ratio = ratio; head.ratio = fmt(ratio, { minimumFractionDigits: 1, maximumFractionDigits: 1 }, 1); }
      }
      f.sentence = head.ratio === undefined ? d3.llmText('d3.contrast.median_vs', 'median {field} {sel} vs {rest}', head)
        : d3.llmText('d3.contrast.median_vs_ratio', 'median {field} {sel} vs {rest} ({ratio}x)', head);
    }
    return f;
  }
  function finish(f) {
    if (f.asColor) f.note = d3.llmText('d3.contrast.shown_as_color', '(shown as color)');
    f.text = f.note ? d3.llmText('d3.contrast.with_note', '{sentence} {note}', { sentence: f.sentence, note: f.note }) : f.sentence;
    return f;
  }
  function fmtQ(v) {
    if (!(v < 0.995)) return '1';
    if (v >= 0.1) return fmt(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, 2);
    if (v >= 0.001) return fmt(v, { maximumSignificantDigits: 2 }, 4);
    return '<' + fmt(0.001, { maximumFractionDigits: 3 }, 3);
  }
  var CLOSEST_WHY = { chance: d3.llmText('d3.contrast.why_chance', 'could be chance'), small: d3.llmText('d3.contrast.why_small', 'a small difference'),
    few: d3.llmText('d3.contrast.why_few', 'too few points to count') };
  var NOTHING_HEAD = { chance: d3.llmText('d3.contrast.nothing_chance', 'Nothing passes the test against chance'), small: d3.llmText('d3.contrast.nothing_small', 'Nothing differs by enough to count'),
    few: d3.llmText('d3.contrast.nothing_few', 'Nothing has enough points to count') };
  function closestOf(cmps, sel) {
    var pool = cmps.filter(function (c) { return c.supported; });
    if (!pool.length) pool = cmps.slice();
    pool.sort(function (a, b) { var qa = pKey(a.padj), qb = pKey(b.padj); return qa !== qb ? qa - qb : better(a, b); });
    var c = pool[0], f = describe(c, sel);
    f.notSignificant = true;
    f.reason = !c.bh ? 'chance' : (!c.floor ? 'small' : 'few');
    f.qText = fmtQ(c.padj) === '1' ? d3.llmText('d3.contrast.no_sign', 'no sign of a difference') : 'q' + (c.padj < 0.001 ? '<' : '=') + fmtQ(c.padj).replace(/^</, '');
    f.text = d3.llmText('d3.contrast.closest', 'Closest: {sentence} ({basis}, {q})', { sentence: f.sentence, basis: CLOSEST_WHY[f.reason], q: f.qText });
    return f;
  }
  var DESCRIBED_TITLE = d3.llmText('d3.contrast.described_title', 'Described, not tested');
  function listWords(names) {
    if (names.length <= 1) return names.join('');
    var shown = names.slice(0, maxListed);
    return shown.length < names.length ? shown.join(', ') + ', ...' : andList(shown);
  }
  function byGap(a, b) {
    var d = Math.abs(b.gap) - Math.abs(a.gap);
    if (d) return d;
    if (a.order !== b.order) return a.order - b.order;
    return a.level < b.level ? -1 : a.level > b.level ? 1 : 0;
  }
  function pointsGap(sSh, aSh) {
    var g = Math.round(sSh * 100) - Math.round(aSh * 100);
    return d3.llmText('d3.contrast.points_gap', '{gap} pts', { gap: (g < 0 ? '-' : '+') + fmtInt(Math.abs(g)) });
  }
  function rankSums(at, sel) {
    var r1 = 0, k1 = 0, lo = 0, hi = 0, mid = (at.nn + 1) / 2, i;
    for (i = 0; i < sel.idx.length; i++) {
      var rk = at.ranks[sel.idx[i]];
      if (rk > 0) { r1 += rk; k1++; if (rk < mid) lo++; else if (rk > mid) hi++; }
    }
    var n2 = at.nn - k1;
    var delta = k1 && n2 ? (2 * (r1 - k1 * (k1 + 1) / 2) - k1 * n2) / (k1 * n2) : NaN;
    return { n1: k1, n2: n2, delta: delta, lo: lo, hi: hi };
  }
  function direction(mS, mR, delta) { return mS < mR ? 'lower' : mS > mR ? 'higher' : (delta < 0 ? 'lower' : 'higher'); }
  function describeSelection(sel, k, skip) {
    var shares = [], concs = [], meds = [], echoLines = [];
    attrs.forEach(function (at) {
      if (at.kind !== 'category') return;
      var inSel = {}, best = null, i;
      for (i = 0; i < sel.idx.length; i++) { var key = at.keys[sel.idx[i]]; put(inSel, key, (has(inSel, key) ? get(inSel, key) : 0) + 1); }
      if (Object.keys(inSel).length === 1) return;
      Object.keys(at.counts).sort().forEach(function (pk) {
        var key = pk.slice(1), all = at.counts[pk], cs = has(inSel, key) ? get(inSel, key) : 0;
        var name = key === '' ? '(blank)' : key, sSh = cs / k, aSh = all / n;
        if (cs === k || has(skip, at.name + '\u0001' + name)) return;
        var c = { kind: 'share', field: at.name, level: name, inSel: cs, inAll: all, shareSel: sSh, shareAll: aSh, gap: sSh - aSh, order: at.order };
        if ((sSh >= shareListed || aSh >= shareListed) && Math.abs(c.gap) >= shareGapFloor) shares.push(c);
        if (cs >= 2 && sSh >= 0.4 && sSh >= 1.5 * aSh && (!best || cs > best.inSel)) best = c;
      });
      if (best) concs.push(best);
    });
    concs.forEach(function (c) {
      c.kind = 'concentration';
      c.text = d3.llmText('d3.contrast.concentration', '{in_sel} of {k} are {field} = {level}, which is {share_all}% of all',
        { in_sel: fmtInt(c.inSel), k: fmtInt(k), field: c.field, level: c.level, share_all: fmtShare(c.shareAll) });
    });
    shares = shares.filter(function (c) { return concs.indexOf(c) < 0; }).sort(byGap).slice(0, maxDescribed);
    shares.forEach(function (c) {
      c.text = d3.llmText('d3.contrast.level_shares', '{field} = {level}: {share_sel}% of these, {share_all}% of all ({gap})',
        { field: c.field, level: c.level, share_sel: fmtShare(c.shareSel), share_all: fmtShare(c.shareAll), gap: pointsGap(c.shareSel, c.shareAll) });
    });
    attrs.forEach(function (at) {
      if (at.kind !== 'measure' || has(skip, at.name + '\u0001')) return;
      var rs = rankSums(at, sel);
      if (rs.n1 < 2 || rs.n2 < 2) return;
      var side = rs.lo >= rs.hi ? 'bottom' : 'top', inHalf = Math.max(rs.lo, rs.hi), skewed = inHalf / rs.n1 >= halfShare;
      var strong = Math.abs(rs.delta) >= effectFloor;
      if (!strong && !skewed) return;
      var g = groupValues(at, sel.mask), spec = specFor(at.name);
      var mS = quantile(g.s, 0.5), mR = quantile(g.r, 0.5);
      var d = { kind: strong ? 'median' : 'rank', field: at.name, level: '', delta: rs.delta, medianSel: mS, medianRest: mR,
        inHalf: skewed ? inHalf : null, half: skewed ? side : null, nSel: rs.n1, order: at.order };
      var hv = { in_half: fmtInt(inHalf), of: fmtInt(rs.n1), field: at.name }, low = direction(mS, mR, rs.delta) === 'lower';
      if (strong) {
        hv.sel = fmtMag(mS, spec); hv.rest = fmtMag(mR, spec);
        hv.median = low ? d3.llmText('d3.contrast.median_lower', '{field} lower: median {sel} vs {rest} for the rest', hv)
          : d3.llmText('d3.contrast.median_higher', '{field} higher: median {sel} vs {rest} for the rest', hv);
      }
      d.text = strong
        ? (!skewed ? hv.median : side === 'bottom' ? d3.llmText('d3.contrast.median_bottom_half', '{median}; {in_half} of {of} in the bottom half', hv)
          : d3.llmText('d3.contrast.median_top_half', '{median}; {in_half} of {of} in the top half', hv))
        : side === 'bottom' ? d3.llmText('d3.contrast.sit_bottom_half', '{in_half} of {of} sit in the bottom half of {field}', hv)
          : d3.llmText('d3.contrast.sit_top_half', '{in_half} of {of} sit in the top half of {field}', hv);
      meds.push(d);
    });
    meds.sort(function (a, b) { return Math.abs(b.delta) - Math.abs(a.delta) || a.order - b.order; });
    meds = meds.slice(0, maxDescribed);
    echoPreps.forEach(function (at) {
      var g = groupValues(at, sel.mask);
      if (g.s.length < 2 || g.r.length < 2) return;
      var mS = quantile(g.s, 0.5), mR = quantile(g.r, 0.5);
      if (mS === mR) return;
      var ax = axisNames.indexOf(at.track.axis), as = [], ar = [], i;
      if (ax < 0) return;
      for (i = 0; i < n; i++) { var v = axisVals[ax][i]; if (v === v) (sel.mask[i] ? as : ar).push(v); }
      if (as.length < 2 || ar.length < 2) return;
      as.sort(function (a, b) { return a - b; }); ar.sort(function (a, b) { return a - b; });
      var axisGap = quantile(as, 0.5) - quantile(ar, 0.5);
      if (!axisGap || (axisGap > 0) !== ((mS > mR) === (at.track.rho > 0))) return;
      echoLines.push({ kind: 'echo', field: at.name, level: '', axis: at.track.axis, medianSel: mS, medianRest: mR,
        text: direction(mS, mR, 0) === 'lower' ? d3.llmText('d3.contrast.echo_lower', '{field} is lower too, as expected: it tracks {axis}', { field: at.name, axis: at.track.axis })
          : d3.llmText('d3.contrast.echo_higher', '{field} is higher too, as expected: it tracks {axis}', { field: at.name, axis: at.track.axis }) });
    });
    var list = shares.concat(concs.slice(0, maxDescribed), meds, echoLines);
    list.forEach(function (x) { delete x.order; delete x.gap; });
    return list;
  }
  function withDescribed(out, sel, k, rest, stated) {
    if (k < minDescribed || rest < minDescribed) return out;
    var skip = {};
    (stated || []).forEach(function (f) {
      if (!f) return;
      put(skip, f.field + '\u0001' + (f.kind === 'category' ? f.level : ''), true);
      (f.others || []).forEach(function (o) { put(skip, o.field + '\u0001' + (o.kind === 'category' ? o.level : ''), true); });
    });
    var list = describeSelection(sel, k, skip);
    out.describedTitle = DESCRIBED_TITLE;
    out.described = list;
    var found = !!(out.findings && out.findings.length);
    out.describedText = list.some(function (x) { return x.kind !== 'echo'; }) || found || !fieldNames.length ? null
      : d3.llmText('d3.contrast.looks_like_rest', 'Described: the selection looks like the rest on {fields}', { fields: listWords(fieldNames) });
    return out;
  }
  function rangesOf(sel) {
    var list = [];
    axisNames.forEach(function (a, j) {
      var s = axisSummary(j, sel.mask), all = axisAll[j];
      if (!s || !all) return;
      var sp = specFor(a), f = function (v) { return fmtMag(v, sp); };
      var w = { axis: a, lo: f(s.min), hi: f(s.max), all_lo: f(all.min), all_hi: f(all.max) };
      list.push({ axis: a, min: s.min, max: s.max, median: s.median, allMin: all.min, allMax: all.max, allMedian: all.median,
        text: w.lo === w.hi ? d3.llmText('d3.contrast.axis_value', '{axis}: {lo} in the selection ({all_lo} to {all_hi} in all)', w)
          : d3.llmText('d3.contrast.axis_range', '{axis}: {lo} to {hi} in the selection ({all_lo} to {all_hi} in all)', w) });
    });
    return list;
  }
  function cliffSorted(s, r) {
    var gt = 0, lt = 0, lo = 0, hi = 0, i;
    for (i = 0; i < s.length; i++) {
      while (lo < r.length && r[lo] < s[i]) lo++;
      if (hi < lo) hi = lo;
      while (hi < r.length && r[hi] <= s[i]) hi++;
      gt += lo; lt += r.length - hi;
    }
    return s.length && r.length ? (gt - lt) / (s.length * r.length) : NaN;
  }
  function effectOf(d) { var a = Math.abs(d); return !(a === a) ? 'negligible' : a >= 0.474 ? 'large' : a >= 0.33 ? 'medium' : a >= 0.147 ? 'small' : 'negligible'; }
  var EFFECT_TEXT = { negligible: d3.llmText('d3.contrast.effect_negligible', 'no real difference'), small: d3.llmText('d3.contrast.effect_small', 'a small difference'),
    medium: d3.llmText('d3.contrast.effect_medium', 'a medium difference'), large: d3.llmText('d3.contrast.effect_large', 'a large difference') };
  function tableRow(name, role, s, r, blS, blR, axis) {
    if (s.length < 2 || r.length < 2) return null;
    var spec = specFor(name), d = cliffSorted(s, r), eff = effectOf(d), mS = quantile(s, 0.5), mR = quantile(r, 0.5);
    var w = { field: name, sel: fmtMag(mS, spec), rest: fmtMag(mR, spec), effect: EFFECT_TEXT[eff], axis: axis || '' };
    var text = role === 'axis' ? d3.llmText('d3.contrast.table_axis', '{field}: median {sel} vs {rest}; selected on this axis, so not compared', w)
      : role === 'echo' ? d3.llmText('d3.contrast.table_echo', '{field}: median {sel} vs {rest}; it tracks {axis}, so not compared', w)
      : d3.llmText('d3.contrast.table_measure', '{field}: median {sel} vs {rest}, {effect}', w);
    if (blS || blR) text = d3.llmText('d3.contrast.table_blanks', '{row} ({sel_blank} blank here, {rest_blank} in the rest)', { row: text, sel_blank: fmtInt(blS), rest_blank: fmtInt(blR) });
    return { field: name, role: role, medianSel: mS, medianRest: mR, q1Sel: quantile(s, 0.25), q3Sel: quantile(s, 0.75), q1Rest: quantile(r, 0.25), q3Rest: quantile(r, 0.75),
      min: Math.min(s[0], r[0]), max: Math.max(s[s.length - 1], r[r.length - 1]), delta: d, effect: role === 'tested' ? eff : null,
      blanksSel: blS, blanksRest: blR, axis: axis || null, text: text };
  }
  function measureTableOf(sel, k, rest) {
    var tested = [], echoed = [], plotted = [];
    attrs.forEach(function (at) {
      if (at.kind !== 'measure') return;
      var g = groupValues(at, sel.mask), row = tableRow(at.name, 'tested', g.s, g.r, k - g.s.length, rest - g.r.length, null);
      if (row) { row.order = at.order; tested.push(row); }
    });
    tested.sort(function (a, b) { return Math.abs(b.delta) - Math.abs(a.delta) || a.order - b.order; });
    tested.forEach(function (x) { delete x.order; });
    echoPreps.forEach(function (at) {
      var g = groupValues(at, sel.mask), row = tableRow(at.name, 'echo', g.s, g.r, k - g.s.length, rest - g.r.length, at.track.axis);
      if (row) echoed.push(row);
    });
    axisNames.forEach(function (a, j) {
      var s = [], r = [], bs = 0, br = 0, i, v;
      for (i = 0; i < n; i++) { v = axisVals[j][i]; if (v === v) (sel.mask[i] ? s : r).push(v); else if (sel.mask[i]) bs++; else br++; }
      s.sort(function (p, q2) { return p - q2; }); r.sort(function (p, q2) { return p - q2; });
      var row = tableRow(a, 'axis', s, r, bs, br, null);
      if (row) plotted.push(row);
    });
    return tested.concat(echoed, plotted);
  }
  function explain(rowIdxs) {
    var sel = selectionOf(rowIdxs), k = sel.k, rest = n - k;
    var out = base(k, rest);
    if (k === 0) return zero();
    out.ranges = rangesOf(sel);
    if (k >= 2 && rest >= 2) out.measureTable = measureTableOf(sel, k, rest);
    if (!attrs.length) { out.state = 'noFields'; out.text = d3.llmText('d3.contrast.no_fields', 'There are no other fields to compare the points on'); return out; }
    if (minStated && k < minSelected) {
      out.state = 'underMinimum';
      out.text = d3.llmText('d3.contrast.select_at_least', 'Select at least {min} points to compare ({k} selected)', { min: fmtInt(minSelected), k: fmtInt(k) });
      return withDescribed(out, sel, k, rest, null);
    }
    if (minStated && rest < minSelected) {
      out.state = 'restUnderMinimum';
      out.text = d3.llmText('d3.contrast.leave_at_least', 'Leave at least {min} points outside the selection to compare ({rest} left outside)', { min: fmtInt(minSelected), rest: fmtInt(rest) });
      return withDescribed(out, sel, k, rest, null);
    }
    if (!canReach(k, rest)) {
      var need = 0, kk;
      if (k <= rest) { for (kk = k + 1; kk < n; kk++) if (canReach(kk, n - kk)) { need = kk; break; } }
      else { for (kk = rest + 1; kk < n; kk++) if (canReach(n - kk, kk)) { need = kk; break; } }
      out.state = k <= rest ? 'underMinimum' : 'restUnderMinimum';
      var sv = { count: fmtInt(k <= rest ? k : rest), need: fmtInt(need) };
      out.text = k <= rest
        ? (!need ? d3.llmText('d3.contrast.small_sel_none', 'With {count} selected, the group is too small for any difference to be told from chance at that size - there are too few points to compare a group with the rest', sv)
          : d3.llmText('d3.contrast.small_sel_need', 'With {count} selected, the group is too small for any difference to be told from chance at that size (select at least {need})', sv))
        : (!need ? d3.llmText('d3.contrast.small_rest_none', 'With {count} left outside, the rest is too small for any difference to be told from chance at that size - there are too few points to compare a group with the rest', sv)
          : d3.llmText('d3.contrast.small_rest_need', 'With {count} left outside, the rest is too small for any difference to be told from chance at that size (leave at least {need} outside)', sv));
      return withDescribed(out, sel, k, rest, null);
    }
    var cmps = [], i;
    for (i = 0; i < attrs.length; i++) {
      if (attrs[i].kind === 'category') categoryTests(attrs[i], sel, k, rest, cmps);
      else measureTests(attrs[i], sel, cmps);
    }
    var m = cmps.length, tested = {}, testedCount = 0;
    var bh = benjaminiHochberg(cmps.map(function (c) { return c.p; }), q);
    for (i = 0; i < m; i++) {
      var c = cmps[i];
      c.padj = bh.padj[i]; c.bh = bh.reject[i];
      c.floor = Math.abs(c.delta) >= deltaFloor;
      c.shown = c.bh && c.floor && c.supported;
      if (!has(tested, c.field)) { put(tested, c.field, true); testedCount++; }
    }
    out.tested = testedCount; out.comparisons = m;
    out.title = d3.llmText('d3.contrast.title', 'What sets these {k} points apart from the other {rest}', { k: fmtInt(k), rest: fmtInt(rest) });
    out.footer = m ? d3.llmText('d3.contrast.footer', plural(m, '{count} comparison, false discovery rate {fdr}%', '{count} comparisons, false discovery rate {fdr}%'),
      { count: fmtInt(m), fdr: fdrPct }, m) : null;
    out.headline = d3.llmText('d3.contrast.headline', 'What sets these {k} points ({pct}% of {n}) apart from the other {rest}',
      { k: fmtInt(k), pct: fmtShare(k / n), n: fmtInt(n), rest: fmtInt(rest) });
    out.method = m ? d3.llmText('d3.contrast.method', plural(m,
      '{count} comparison, tested against chance, with at most {fdr}% of findings expected to be false alarms',
      '{count} comparisons, each tested against chance, with at most {fdr}% of findings expected to be false alarms'),
      { count: fmtInt(m), fdr: fdrPct }, m) : null;
    out.all = cmps.map(function (c) {
      return { field: c.field, kind: c.kind, level: c.level, p: c.p, padj: c.padj, bh: c.bh, delta: c.delta, supported: c.supported,
        floor: c.floor, shown: c.shown, inSel: c.a, inRest: c.b, nSel: c.nS, nRest: c.nR };
    });
    if (!m) {
      out.state = 'noComparisons';
      out.text = d3.llmText('d3.contrast.nothing_to_compare', 'Nothing to compare: no field has enough values in both the selection and the rest');
      return withDescribed(out, sel, k, rest, null);
    }
    var byField = {}, lines = [];
    cmps.forEach(function (c) { if (!c.shown) return; if (!has(byField, c.field)) { put(byField, c.field, []); } get(byField, c.field).push(c); });
    attrs.forEach(function (at) {
      if (!has(byField, at.name)) return;
      var list = get(byField, at.name).sort(better);
      var top = finish(describe(list[0], sel));
      top.others = list.slice(1).map(function (c) { return finish(describe(c, sel)); });
      top.more = top.others.length;
      top.moreText = top.more ? d3.llmText('d3.contrast.more', '+{count} more', { count: fmtInt(top.more) }, top.more) : null;
      lines.push({ f: top, c: list[0] });
    });
    lines.sort(function (x, y) { return better(x.c, y.c); });
    out.findings = lines.map(function (l) { return l.f; });
    if (!out.findings.length) {
      out.state = 'nothing';
      out.closest = closestOf(cmps, sel);
      out.text = d3.llmText('d3.contrast.nothing_count', plural(m, '{head} ({count} comparison)', '{head} ({count} comparisons)'),
        { head: NOTHING_HEAD[out.closest.reason], count: fmtInt(m) }, m);
      if (Math.min(k, rest) < classicMin) out.text = k <= rest
        ? d3.llmText('d3.contrast.only_selected', plural(m, 'With only {size} selected, a difference this size can\'t be told from chance ({count} comparison)',
          'With only {size} selected, a difference this size can\'t be told from chance ({count} comparisons)'), { size: fmtInt(k), count: fmtInt(m) }, m)
        : d3.llmText('d3.contrast.only_outside', plural(m, 'With only {size} left outside, a difference this size can\'t be told from chance ({count} comparison)',
          'With only {size} left outside, a difference this size can\'t be told from chance ({count} comparisons)'), { size: fmtInt(rest), count: fmtInt(m) }, m);
      return withDescribed(out, sel, k, rest, [out.closest]);
    }
    out.state = 'found';
    var others = testedCount - out.findings.length;
    out.remainder = others > 0
      ? d3.llmText('d3.contrast.remainder', plural(others, '{count} other field tested; nothing else differs by more than chance',
        '{count} other fields tested; nothing else differs by more than chance'), { count: fmtInt(others) }, others) : null;
    return withDescribed(out, sel, k, rest, out.findings);
  }
  return {
    explain: explain,
    zero: zero,
    n: n,
    fields: fieldNames.slice(),
    excluded: excluded.slice(),
    echoes: echoes.map(function (e) { return { field: e.field, axis: e.axis, rho: e.rho }; }),
    echoText: echoText,
    axes: axisNames.slice(),
    axisStats: axisNames.map(function (a, j) { var s = axisAll[j]; return s ? { axis: a, min: s.min, max: s.max, median: s.median, count: s.count } : null; })
      .filter(function (s) { return s; }),
    format: function (name, intl) {
      var sp = specFor(String(name));
      if (!sp) {
        var pf = function (v) {
          var x = v === null || v === undefined || String(v).trim() === '' ? NaN : +v;
          if (!isFinite(x)) return typeof v === 'string' ? v : '';
          return (intl && typeof intl === 'object' ? fmt(x, intl, 2) : fmtMag(x, null)).replace(/\u2212/g, '-');
        };
        pf.plain = true;
        return pf;
      }
      if (intl && typeof intl === 'object' && typeof sp.source === 'string') { var fi = d3.llmModelFormat(sp.source, culture, { intl: intl, minus: '-' }); if (fi) return fi; }
      return function (v) { return fmtMag(+v, sp); };
    },
    stats: { lgamma: lgamma, erfc: erfc, fisherExact: function (a, b, c, d) {
      var N = a + b + c + d; return fisherWith(logFactorials(N), a, a + b, a + c, N);
    }, mannWhitney: mannWhitney, mannWhitneyExact: function (xs, ys) {
      var all = xs.concat(ys), ord = all.map(function (v, i) { return i; }).sort(function (a, b) { return all[a] - all[b]; });
      var rk = rankOrder(ord, all, all.length).ranks, r1 = 0, i;
      for (i = 0; i < xs.length; i++) r1 += rk[i];
      return mwExactP(Array.prototype.slice.call(rk), xs.length, r1 - xs.length * (xs.length + 1) / 2);
    }, benjaminiHochberg: benjaminiHochberg, spearman: spearman }
  };
};
d3.llmModelFormat = (function () {
    var MINUS = '\u2212';
    function signIn(mf) {
        var sec = mf.split(';')[0], tok = (/\[\$([^\-\]]+)/.exec(sec) || [])[1] || '';
        var text = sec.replace(/\[\$([^\-\]]*)[^\]]*\]/g, function (m0, s) { return s ? '"' + s + '"' : ''; }).replace(/\[[^\]]*\]/g, '')
            .replace(/"[^"]*"|\\[\s\S]|[*_][\s\S]|([A-Za-z]+)(?=[$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF])/g, function (m0, letters) { return letters ? '"' + letters + '"' : m0; });
        var flat = text.replace(/[*_][\s\S]/g, '\u0002').replace(/["\\]/g, '');
        var sym = tok || (/(?:HK|[A-Z]{0,2}[AC-JLN-Z])?\$|[$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF]/.exec(flat) || [''])[0], at = flat.indexOf(sym), after = !!sym && at > flat.search(/[0#?]/), near = flat.charAt(after ? at - 1 : at + sym.length);
        return { text: text, symbol: sym, after: after, gap: sym && /[ \u00A0\u202F]/.test(near) ? near : '' };
    }
    function read(mf) {
        if (typeof mf !== 'string' || !mf.trim()) return null;
        var sign = signIn(mf), sym = sign.symbol, noTok = sign.text;
        var bare = noTok.replace(/"[^"]*"/g, '').replace(/\\./g, '');
        var pct = bare.indexOf('%') >= 0;
        if (!pct && !/[0#]/.test(bare)) return null;
        var dm = /\.([0#]+)/.exec(bare), maxD = dm ? dm[1].length : 0, minD = dm ? dm[1].replace(/#/g, '').length : 0;
        var plus = /^\s*\+/.test(bare);
        var scale = 1, pre = sign.after ? '' : sym + sign.gap, suf = sign.after ? sign.gap + sym : '', grouped = bare, lits = [], li = 0;
        var marked = noTok.replace(/"([^"]*)"|\\(.)/g, function (m0, quoted, escaped) { lits.push(quoted !== undefined ? quoted : escaped); return '\u0001'; });
        var run = /[0#?][0#?,]*(?:\.[0#?]*,*)?/.exec(marked);
        var lead = run ? marked.slice(0, run.index) : '', trail = run ? marked.slice(run.index + run[0].length) : '';
        if (run && !/[0#?]/.test(lead + trail)) {
            var sides = run[0].split('.'), commas = /,*$/.exec(sides[0])[0].length + (sides.length > 1 ? /,*$/.exec(sides[1])[0].length : 0);
            for (var c3 = commas; c3 > 0; c3--) scale *= 1000;
            grouped = sides[0].replace(/,+$/, '');
            var textOf = function (s, withLetters) {
                return s.replace(/[_*]?[\s\S]/g, function (ch) {
                    var last = ch.charAt(ch.length - 1), out = last === '\u0001' ? lits[li++] : last;
                    if (ch.length > 1) return '';
                    return last === '\u0001' || /[ \u00A0\u202F$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF]/.test(last) || (withLetters && /[A-Za-z\u00C0-\uFFFF]/.test(last)) ? out : '';
                });
            };
            pre = textOf(lead, false).replace(/^\s+/, '');
            suf = textOf(trail, true).replace(/\s+$/, '');
        }
        return { prefix: pre, symbol: sym, suffix: suf, symbolAfter: sign.after, symbolGap: sign.gap, scale: scale, percent: pct, minDigits: minD, maxDigits: maxD, grouping: grouped.indexOf(',') >= 0, plus: plus };
    }
    function make(mf, culture, opts) {
        var s = read(mf);
        if (!s) return null;
        opts = opts && typeof opts === 'object' ? opts : {};
        var o = s.percent ? { style: 'percent', minimumFractionDigits: s.minDigits, maximumFractionDigits: s.maxDigits }
            : { minimumFractionDigits: s.minDigits, maximumFractionDigits: s.maxDigits, useGrouping: s.grouping };
        var intl = opts.intl && typeof opts.intl === 'object' ? opts.intl : null;
        if (intl) {
            if (intl.maximumSignificantDigits !== undefined || intl.notation !== undefined) o = s.percent ? { style: 'percent' } : { useGrouping: s.grouping };
            for (var k in intl) if (Object.prototype.hasOwnProperty.call(intl, k)) o[k] = intl[k];
        }
        var nf;
        try { nf = new Intl.NumberFormat(culture || undefined, o); }
        catch (e) { try { nf = new Intl.NumberFormat('en', o); } catch (e2) { return null; } }
        var minus = typeof opts.minus === 'string' ? opts.minus : MINUS;
        var body = function (x) { return nf.format(x / s.scale) + s.suffix; };
        return function (v) { v = +v; return v < 0 ? minus + s.prefix + body(-v) : (s.plus && v > 0 ? '+' : '') + s.prefix + body(v); };
    }
    make.read = read;
    return make;
})();
d3.llmSubgroups = function (data, cfg) {
  cfg = cfg || {};
  if (cfg.viewRows != null && !cfg.__view) {
    var vSrc = cfg.viewRows, vList = [], vAll = Array.isArray(data) ? data : ((data && data.rows) || []);
    if (typeof vSrc === 'string') vSrc = vSrc.split(',');
    if (vSrc && !Array.isArray(vSrc) && typeof vSrc.forEach === 'function') { var vTmp = []; vSrc.forEach(function (v) { vTmp.push(v); }); vSrc = vTmp; }
    var vSeen = new Uint8Array(vAll.length);
    (Array.isArray(vSrc) ? vSrc : []).forEach(function (v) {
      var x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
      if (x === Math.floor(x) && x >= 0 && x < vAll.length && !vSeen[x]) { vSeen[x] = 1; vList.push(x); }
    });
    vList.sort(function (a, b) { return a - b; });
    var vLocal = new Int32Array(vAll.length).fill(-1);
    vList.forEach(function (g, l) { vLocal[g] = l; });
    var vRows = vList.map(function (g) { return vAll[g]; });
    var vData = Array.isArray(data) ? vRows : Object.assign({}, data, { rows: vRows });
    var vCfg = Object.assign({}, cfg, { __view: true });
    var toLocal = function (rowIdxs) {
      var list = rowIdxs, outL = [];
      if (typeof list === 'string') list = list.split(',');
      else if (list && !Array.isArray(list) && typeof list.forEach === 'function') { var t = []; list.forEach(function (v) { t.push(v); }); list = t; }
      (Array.isArray(list) ? list : []).forEach(function (v) {
        var x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
        if (x === Math.floor(x) && x >= 0 && x < vAll.length && vLocal[x] >= 0) outL.push(vLocal[x]);
      });
      return outL;
    };
    var toGlobal = function (idx) { return (idx || []).map(function (l) { return vList[l]; }); };
    var sInner = d3.llmSubgroups(vData, vCfg), sOut = Object.create(sInner);
    sOut.explain = function (rowIdxs, res) {
      var g = sInner.explain(toLocal(rowIdxs), res);
      if (g && Array.isArray(g.rows)) g.rows = toGlobal(g.rows);
      if (g && g.best && Array.isArray(g.best.rows)) g.best.rows = toGlobal(g.best.rows);
      return g;
    };
    sOut.viewRows = vList.slice();
    return sOut;
  }
  var allRows, columns;
  if (Array.isArray(data)) { allRows = data; columns = []; }
  else { columns = (data && data.columns) || []; allRows = (data && data.rows) || []; }
  var N = allRows.length;
  function pick(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  var beamWidth = Math.max(1, Math.floor(pick(cfg.beamWidth, 10)));
  var maxDepth = pick(cfg.maxDepth, 2) === 1 ? 1 : 2;
  var minCoveredCfg = Math.max(1, Math.floor(pick(cfg.minCovered, 5))), minCovered = minCoveredCfg;
  var minSelected = Math.max(1, Math.floor(pick(cfg.minSelected, 1)));
  var classicMin = 10;
  function canReach(k, r) {
    if (!(k >= 1 && r >= 1) || k < minSelected || r < minSelected) return false;
    var lc = 0, m = Math.min(k, r), i;
    for (i = 1; i <= m; i++) lc += Math.log(k + r - m + i) - Math.log(i);
    return Math.log(2) - lc < Math.log(alpha);
  }
  var alpha = pick(cfg.alpha, 0.05); if (!(alpha > 0 && alpha < 1)) alpha = 0.05;
  var shuffles = Math.max(0, Math.floor(pick(cfg.shuffles, 199)));
  var maxLevels = Math.max(1, Math.floor(pick(cfg.maxLevels, 12)));
  var seed = pick(cfg.seed, 0x5eed1121) >>> 0;
  var earlyStop = cfg.earlyStop !== false;
  var deltaFloor = pick(cfg.deltaFloor, 0.2);
  var colIdx = {};
  columns.forEach(function (c, i) { var nm = c && (c.name !== undefined ? c.name : c); if (nm !== undefined && nm !== null && !colIdx.hasOwnProperty('$' + nm)) colIdx['$' + nm] = i; });
  function cell(row, name) {
    if (row === null || row === undefined) return undefined;
    if (Array.isArray(row)) { var ix = colIdx['$' + name]; return ix === undefined ? undefined : row[ix]; }
    return row[name];
  }
  function num(v) {
    if (v === null || v === undefined || typeof v === 'boolean') return NaN;
    if (typeof v === 'string') { v = v.trim(); if (v === '') return NaN; }
    var x = typeof v === 'number' ? v : +v;
    return isFinite(x) ? x : NaN;
  }
  function levelKey(v) { var s = v === null || v === undefined ? '' : String(v).trim(); return s === '' ? '(blank)' : s; }
  var C = cfg.contrast && cfg.contrast.fields ? cfg.contrast : d3.llmContrast(data, cfg);
  var kinds = {};
  (cfg.attributes || []).forEach(function (a) { if (a && typeof a === 'object' && a.name !== undefined) kinds['$' + a.name] = a.kind; });
  var fields = C.fields.slice();
  var culture = typeof cfg.culture === 'string' && cfg.culture ? cfg.culture : 'en-US';
  var nfCache = {};
  function fmt(v, o, maxFrac) {
    var key = JSON.stringify(o), f = nfCache[key];
    if (f === undefined) {
      f = null;
      if (typeof Intl !== 'undefined' && Intl && typeof Intl.NumberFormat === 'function') {
        try { f = new Intl.NumberFormat(culture, o); } catch (e) { try { f = new Intl.NumberFormat('en-US', o); } catch (e2) { f = null; } }
      }
      nfCache[key] = f;
    }
    return f ? f.format(v) : String(Math.round(v * Math.pow(10, maxFrac)) / Math.pow(10, maxFrac));
  }
  var formats = cfg.formats && typeof cfg.formats === 'object' ? cfg.formats : {};
  function fmtMag(v, spec) {
    spec = spec && typeof spec === 'object' ? spec : {};
    var x = spec.percent ? v * 100 : v, a = Math.abs(x), s;
    if (x === 0) s = '0';
    else if (typeof spec.digits === 'number') s = fmt(x, { maximumFractionDigits: spec.digits }, spec.digits);
    else if (a >= 1000000) s = fmt(x, { notation: 'compact', maximumFractionDigits: 1 }, 0);
    else if (a >= 100) s = fmt(x, { maximumFractionDigits: 0 }, 0);
    else if (a >= 10) s = fmt(x, { maximumFractionDigits: 1 }, 1);
    else if (a >= 1) s = fmt(x, { maximumFractionDigits: 2 }, 2);
    else s = fmt(x, { maximumSignificantDigits: 2 }, 3);
    if (spec.percent) s += '%';
    return (spec.prefix || '') + s + (spec.suffix || '');
  }
  function fmtShare(share) {
    var pct = share * 100;
    if (pct > 0 && pct < 1) return fmt(pct, { maximumSignificantDigits: 1 }, 1);
    if (pct > 99 && pct < 100) return fmt(Math.min(99.9, pct), { maximumFractionDigits: 1 }, 1);
    return fmt(Math.round(pct), { maximumFractionDigits: 0 }, 0);
  }
  function fmtP(p) {
    if (p < 0.001) return '< ' + fmt(0.001, { maximumFractionDigits: 3 }, 3);
    return '= ' + (p >= 0.1 ? fmt(p, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, 2) : fmt(p, { maximumSignificantDigits: 2 }, 4));
  }
  var W = (N + 31) >>> 5;
  function pop32(x) {
    x = x - ((x >>> 1) & 0x55555555);
    x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
    return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
  }
  function popAll(a) { var c = 0; for (var i = 0; i < W; i++) c += pop32(a[i]); return c; }
  function popAnd(a, b) { var c = 0; for (var i = 0; i < W; i++) c += pop32(a[i] & b[i]); return c; }
  function popAnd3(a, b, s) { var c = 0; for (var i = 0; i < W; i++) c += pop32(a[i] & b[i] & s[i]); return c; }
  function setBit(a, i) { a[i >>> 5] = (a[i >>> 5] | (1 << (i & 31))) >>> 0; }
  function sig(a) { var s = ''; for (var i = 0; i < W; i++) s += a[i].toString(36) + ','; return s; }
  var conds = [], seenSig = {};
  function addCond(field, fi, kind, op, value, bits) {
    var cov = popAll(bits);
    if (cov === 0 || cov === N) return;
    var s = sig(bits);
    if (seenSig.hasOwnProperty(s)) return;
    seenSig[s] = true;
    conds.push({ field: field, fi: fi, kind: kind, op: op, value: value, bits: bits, cov: cov });
  }
  fields.forEach(function (name, fi) {
    var kind = kinds['$' + name], r;
    var vals = new Array(N);
    for (r = 0; r < N; r++) vals[r] = cell(allRows[r], name);
    if (kind !== 'measure' && kind !== 'category') {
      kind = 'measure';
      var any = false;
      for (r = 0; r < N; r++) { var key = levelKey(vals[r]); if (key === '(blank)') continue; any = true; if (num(vals[r]) !== num(vals[r])) { kind = 'category'; break; } }
      if (!any) kind = 'category';
    }
    if (kind === 'measure') {
      var xs = [], xv = new Float64Array(N);
      for (r = 0; r < N; r++) { xv[r] = num(vals[r]); if (xv[r] === xv[r]) xs.push(xv[r]); }
      if (xs.length < 2) return;
      xs.sort(function (a, b) { return a - b; });
      var cuts = [];
      [0.25, 1 / 3, 0.5, 2 / 3, 0.75].forEach(function (q) {
        var c = xs[Math.floor(q * (xs.length - 1))];
        if (c < xs[xs.length - 1] && cuts.indexOf(c) < 0) cuts.push(c);
      });
      cuts.sort(function (a, b) { return a - b; });
      cuts.forEach(function (c) {
        var le = new Uint32Array(W), gt = new Uint32Array(W);
        for (var j = 0; j < N; j++) { if (xv[j] !== xv[j]) continue; if (xv[j] <= c) setBit(le, j); else setBit(gt, j); }
        addCond(name, fi, 'measure', '<=', c, le);
        addCond(name, fi, 'measure', '>', c, gt);
      });
    } else {
      var counts = {}, order = [], keys = new Array(N);
      for (r = 0; r < N; r++) {
        keys[r] = levelKey(vals[r]);
        if (!counts.hasOwnProperty('$' + keys[r])) { counts['$' + keys[r]] = 0; order.push(keys[r]); }
        counts['$' + keys[r]]++;
      }
      if (order.length < 2) return;
      order.sort(function (a, b) { return counts['$' + b] - counts['$' + a] || (a < b ? -1 : a > b ? 1 : 0); });
      order.slice(0, maxLevels).forEach(function (lvl) {
        var b = new Uint32Array(W);
        for (var j = 0; j < N; j++) if (keys[j] === lvl) setBit(b, j);
        addCond(name, fi, 'category', '=', lvl, b);
      });
    }
  });
  var NC = conds.length;
  var pairCov = {};
  function search(lab, k, keep) {
    var base = k / N, best = { q: -Infinity, a: -1, b: -1, tp: 0, cov: 0 }, singles = [], c, tp, q;
    for (c = 0; c < NC; c++) {
      tp = popAnd(conds[c].bits, lab);
      if (tp < minCovered) continue;
      q = (tp - conds[c].cov * base) / N;
      singles.push({ c: c, q: q });
      if (q > best.q + 1e-12) best = { q: q, a: c, b: -1, tp: tp, cov: conds[c].cov };
    }
    if (maxDepth >= 2 && singles.length > 1) {
      var beam = singles.slice().sort(function (x, y) { return y.q - x.q || x.c - y.c; }).slice(0, beamWidth);
      for (var j = 0; j < beam.length; j++) {
        var A = conds[beam[j].c];
        for (var s = 0; s < singles.length; s++) {
          var bi = singles[s].c, B = conds[bi];
          if (B.fi === A.fi) continue;
          var lo = Math.min(beam[j].c, bi), hi = Math.max(beam[j].c, bi), pk = lo * NC + hi;
          var cv = pairCov[pk];
          if (cv === undefined) { cv = popAnd(A.bits, B.bits); pairCov[pk] = cv; }
          if (cv === A.cov || cv === B.cov) continue;
          tp = popAnd3(A.bits, B.bits, lab);
          if (tp < minCovered) continue;
          q = (tp - cv * base) / N;
          if (q > best.q + 1e-12) best = { q: q, a: lo, b: hi, tp: tp, cov: cv };
        }
      }
    }
    return keep ? best : best.q;
  }
  function selectionOf(rowIdxs) {
    var list = rowIdxs, i;
    if (typeof list === 'string') list = list.split(',');
    else if (list && !Array.isArray(list) && typeof list.forEach === 'function') { var tmp = []; list.forEach(function (v) { tmp.push(v); }); list = tmp; }
    var bits = new Uint32Array(W), idx = [], seen = new Uint8Array(N);
    if (Array.isArray(list)) {
      for (i = 0; i < list.length; i++) {
        var v = list[i], x = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? +v : NaN);
        if (x !== Math.floor(x) || x < 0 || x >= N || seen[x]) continue;
        seen[x] = 1; idx.push(x); setBit(bits, x);
      }
    }
    return { bits: bits, k: idx.length };
  }
  var LE = String.fromCharCode(8804);   // the less-than-or-equal sign
  function condText(c) {
    if (c.op === '=') return c.field + ' = ' + c.value;
    var f = typeof C.format === 'function' ? C.format(c.field) : null;
    return c.field + (c.op === '<=' ? ' ' + LE + ' ' : ' > ') + (f ? f(c.value) : fmtMag(c.value, formats[c.field]));
  }
  function explain(rowIdxs, res) {
    var sel = selectionOf(rowIdxs), k = sel.k, rest = N - k;
    var out = { state: 'none', reason: null, rule: null, sentence: null, text: null, rows: [], repeats: false, aloneText: null, p: null,
      stoppedEarly: false, shareSel: null, shareRest: null, inSel: 0, inRest: 0, k: k, rest: rest, wracc: null, shuffles: 0, candidates: NC, best: null };
    if (!fields.length || !NC) { out.state = 'noFields'; return out; }
    if (!canReach(k, rest)) { out.state = 'underMinimum'; return out; }
    var small = Math.min(k, rest);
    minCovered = small < classicMin ? Math.min(minCoveredCfg, Math.max(2, Math.ceil(small / 2))) : minCoveredCfg;
    var obs = search(sel.bits, k, true);
    if (!(obs.q > 0)) { out.reason = 'nothing'; return out; }
    var list = [conds[obs.a]];
    if (obs.b >= 0) list.push(conds[obs.b]);
    var rule = { conditions: list.map(function (c) { return { field: c.field, kind: c.kind, op: c.op, value: c.value, text: condText(c) }; }),
      text: list.length === 2 ? d3.llmText('d3.subgroups.rule_and', '{first} and {second}', { first: condText(list[0]), second: condText(list[1]) }) : condText(list[0]) };
    out.wracc = obs.q;
    out.inSel = obs.tp; out.inRest = obs.cov - obs.tp; out.shareSel = obs.tp / k; out.shareRest = (obs.cov - obs.tp) / rest;
    if (out.shareSel - out.shareRest < deltaFloor) { out.reason = 'small'; out.best = rule; return out; }
    var rand = (function (a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(seed);
    var perm = new Uint32Array(N), lab = new Uint32Array(W), hits = 0, done = 0, i;
    for (i = 0; i < N; i++) perm[i] = i;
    var stopAt = Math.ceil(alpha * (1 + shuffles) - 1);
    for (var t = 0; t < shuffles; t++) {
      for (i = 0; i < k; i++) { var j = i + Math.floor(rand() * (N - i)), tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp; }
      lab.fill(0);
      for (i = 0; i < k; i++) setBit(lab, perm[i]);
      done++;
      if (search(lab, k, false) >= obs.q - 1e-12) hits++;
      if (earlyStop && stopAt > 0 && hits >= stopAt) break;
    }
    var p = (1 + hits) / (1 + shuffles);
    out.p = p; out.shuffles = done; out.stoppedEarly = done < shuffles;
    if (!(p < alpha) || obs.tp < minCovered) { out.reason = 'chance'; out.best = rule; return out; }
    var cover = list.length === 1 ? list[0].bits : (function () { var b = new Uint32Array(W); for (var w = 0; w < W; w++) b[w] = list[0].bits[w] & list[1].bits[w]; return b; })();
    for (i = 0; i < N; i++) if ((cover[i >>> 5] >>> (i & 31)) & 1) out.rows.push(i);
    out.state = 'found';
    out.rule = rule;
    if (res && typeof res === 'object') {
      var one = list.length === 1 ? list[0] : null;
      out.repeats = !!one && (res.findings || []).some(function (f) { return f.field === one.field && (one.kind !== 'category' || f.level === one.value); });
      if (res.state === 'nothing' && typeof res.text === 'string' && res.text) {
        var lowered = res.text.charAt(0).toLowerCase() + res.text.slice(1);
        out.aloneText = d3.llmText('d3.subgroups.field_by_field', 'Field by field, {result}', { result: lowered });
        if (out.aloneText !== 'Field by field, ' + lowered) out.aloneText = d3.llmText('d3.subgroups.field_by_field', 'Field by field, {result}', { result: res.text });
      }
    }
    out.sentence = d3.llmText('d3.subgroups.rule_share', '{share_sel}% are {rule}, vs {share_rest}% of the rest', { share_sel: fmtShare(out.shareSel), rule: rule.text, share_rest: fmtShare(out.shareRest) });
    out.text = d3.llmText('d3.subgroups.rule_text', '{sentence} ({covered} of {selected} selected; beats chance, p {p})', { sentence: out.sentence, covered: fmt(obs.tp, { maximumFractionDigits: 0 }, 0),
      selected: fmt(k, { maximumFractionDigits: 0 }, 0), p: fmtP(p) });
    return out;
  }
  return { explain: explain, fields: fields.slice(), candidates: NC, n: N };
};
d3.llmFitLabel = function (sel, widthAccessor, opts) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px: a string is fitted at no smaller size than a chart may draw it
  if (widthAccessor != null && typeof widthAccessor === 'object' && !Array.isArray(widthAccessor)) {
    var wobj = widthAccessor, wopts = {};
    for (var wk in wobj) if (Object.prototype.hasOwnProperty.call(wobj, wk) && wk !== 'width' && wk !== 'room') wopts[wk] = wobj[wk];
    if (opts != null && typeof opts === 'object') {
      for (var wk2 in opts) if (Object.prototype.hasOwnProperty.call(opts, wk2)) wopts[wk2] = opts[wk2];
    } else if (typeof opts === 'number' && opts > 0 && wopts.fontSize == null) {
      wopts.fontSize = Math.max(TYPE_FLOOR, opts);
    }
    widthAccessor = wobj.width != null ? wobj.width : wobj.room;
    opts = wopts;
  }
  if (typeof sel === 'string' || typeof sel === 'number') {
    var so = (opts != null && typeof opts === 'object') ? opts
      : ((arguments[3] != null && typeof arguments[3] === 'object') ? arguments[3] : {});
    var sfs = Math.max(TYPE_FLOOR, (typeof opts === 'number' && opts > 0) ? opts : (+so.fontSize > 0 ? +so.fontSize : TYPE_FLOOR));
    var sopts = {};
    for (var sk in so) if (Object.prototype.hasOwnProperty.call(so, sk)) sopts[sk] = so[sk];
    sopts.text = String(sel);
    sopts.shrinkTo = null;
    var holder = null, sn = null;
    try {
      if (typeof document !== 'undefined' && document && document.body && document.createElementNS) {
        holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        holder.setAttribute('width', '0'); holder.setAttribute('height', '0');
        holder.style.position = 'absolute'; holder.style.left = '-10000px'; holder.style.visibility = 'hidden';
        sn = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        holder.appendChild(sn);
        document.body.appendChild(holder);
      }
    } catch (e) { holder = null; sn = null; }
    if (!sn) {
      sn = { textContent: '', style: {}, fs: sfs,
             getAttribute: function (a) { return a === 'font-size' ? String(sn.fs) : null; },
             setAttribute: function (a, v) { if (a === 'font-size') sn.fs = +v; } };
    }
    var fitted;
    try {
      sn.setAttribute('font-size', String(sfs));
      if (so.fontFamily) sn.setAttribute('font-family', String(so.fontFamily));
      if (so.fontWeight) sn.setAttribute('font-weight', String(so.fontWeight));
      d3.llmFitLabel({ each: function (fn) { fn.call(sn, null, 0); return this; } }, widthAccessor, sopts);
      fitted = sn.textContent == null ? '' : String(sn.textContent);
    } catch (e) { fitted = String(sel); }
    try { if (holder && holder.parentNode) holder.parentNode.removeChild(holder); } catch (e) { /* detached */ }
    return fitted;
  }
  opts = opts || {};
  var pad = opts.pad == null ? 4 : opts.pad;
  var minWidth = opts.minWidth == null ? 14 : opts.minWidth;
  var ell = opts.ellipsis == null ? '\u2026' : opts.ellipsis;
  var fallbackFs = opts.fontSize == null ? 10 : opts.fontSize;
  var shrinkTo = opts.shrinkTo == null ? null : +opts.shrinkTo;
  var overflow = opts.overflow === 'drop' ? 'drop' : 'truncate';
  var NEAR_MISS_PX = 1, SHORT_KEEP = 3;   // 1 px, flat: a census of 142 saved generations found 8% of a wide room overprinting long labels
  function nearMiss(w, room) { return overflow !== 'drop' && w <= room + NEAR_MISS_PX; }
  function anchorOf(node) {
    try {
      return node.getAttribute('text-anchor') || (typeof getComputedStyle === 'function' ? getComputedStyle(node).textAnchor : '');
    } catch (e) { return ''; }
  }
  function pastItsRect(node, w, passed) {
    try {
      var x = +node.getAttribute('x') || 0, y = +node.getAttribute('y') || 0, an = anchorOf(node);
      var x0 = an === 'middle' ? x - w / 2 : (an === 'end' ? x - w : x), sib = node.parentNode.childNodes;
      for (var q = 0; q < sib.length; q++) {
        if (String(sib[q].nodeName).toLowerCase() !== 'rect') continue;
        var g = function (a) { return +sib[q].getAttribute(a) || 0; }, rw = g('width');
        if (Math.abs(rw - passed) > 0.5 || x < g('x') - 1 || x > g('x') + rw + 1 || y < g('y') - 1 || y > g('y') + g('height') + 1) continue;
        if (x0 < g('x') - NEAR_MISS_PX || x0 + w > g('x') + rw + NEAR_MISS_PX) return true;
      }
    } catch (e) { /* no geometry here: the room decides */ }
    return false;
  }
  function fitsAsPassed(node, s, passed) {
    var w = measure(node, s), most = anchorOf(node) === 'middle' ? passed - 3
      : (s.length <= SHORT_KEEP ? Math.max(passed * 1.25, passed + NEAR_MISS_PX) : passed + NEAR_MISS_PX);
    return overflow !== 'drop' && opts.pad == null && passed > 0 && w <= most && !pastItsRect(node, w, passed);
  }
  function keepShort(s, w, room) { return overflow !== 'drop' && s.length <= SHORT_KEEP && w <= room * 1.5; }
  var sibs = Array.isArray(opts.distinctFrom) ? opts.distinctFrom : null;
  if (!sel || typeof sel.each !== 'function') return sel;
  var DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF\uFF10-\uFF19]/;
  var JOIN = /[.,'\u00A0\u202F\u2019\u066B\u066C]/;
  var GLUED = /[A-Za-z%\u2030]/;
  var LEAD = /[+\-\u2212$\u20AC\u00A3\u00A5\u20B9]/;
  function numberSafeCut(s, lo) {
    if (!(lo > 0) || lo >= s.length) return lo;
    var a = s.charAt(lo - 1), b = s.charAt(lo);
    var splits = DIGIT.test(a)
      ? (DIGIT.test(b) || GLUED.test(b) || (JOIN.test(b) && DIGIT.test(s.charAt(lo + 1))))
      : (lo >= 2 && JOIN.test(a) && DIGIT.test(s.charAt(lo - 2)) && DIGIT.test(b));
    if (!splits) return lo;
    var i = lo;
    while (i > 0 && (DIGIT.test(s.charAt(i - 1))
                     || (i >= 2 && JOIN.test(s.charAt(i - 1)) && DIGIT.test(s.charAt(i - 2))))) i--;
    while (i > 0 && LEAD.test(s.charAt(i - 1))) i--;
    while (i > 0 && /\s/.test(s.charAt(i - 1))) i--;
    return i;
  }
  var WORDY = /[\p{L}\p{M}\p{N}]/u, MARK = /\p{M}/u, NO_GAPS = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uff60]/, JOINED = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/;
  function inWord(s, i) {
    var a = s.charAt(i - 1), b = s.charAt(i), apos = /['\u2019]/;
    if (!a || !b || NO_GAPS.test(a) || NO_GAPS.test(b)) return false;
    if (apos.test(b)) return WORDY.test(a) && WORDY.test(s.charAt(i + 1));
    return WORDY.test(b) && (WORDY.test(a) || (apos.test(a) && WORDY.test(s.charAt(i - 2))));
  }
  function wordCut(s, lo) {
    if (!(lo > 0) || lo >= s.length) return lo;
    while (lo > 1 && MARK.test(s.charAt(lo))) lo--;            // a mark never leaves its letter
    var note = s.split(/\s+/).filter(function (w) { return WORDY.test(w); }).length >= 5, k = lo;
    if (JOINED.test(s.charAt(lo - 1)) && JOINED.test(s.charAt(lo)) && typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      note = note || s.length >= 24;
      k = 0;
      Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(s)).forEach(function (w) { if (w.index <= lo) k = w.index; });
    } else while (k > 0 && inWord(s, k)) k--;
    if (!note) return lo;
    var strip = function () { while (k > 0 && /[\s,;:.([|\/&+=<>~\u00b1\u00d7\u2248\u00b7\u2022\u2013\u2014-]/.test(s.charAt(k - 1))) k--; };
    strip();
    k = numberSafeCut(s, k);
    var tail = /\s[^\s\d]*(\d[\d.,]*)[^\s\p{L}\d]*(?:\s[x\u00d7])?$/u.exec(s.slice(0, k));
    if (tail && !/^\d{4}$/.test(tail[1]) && tail.index >= 6) { k = tail.index; strip(); }
    if (!/\S/.test(s.slice(k, lo))) return lo;                // the cut stood in the gap after a word already
    return lo >= 16 && k >= 6 ? k : lo;
  }
  function fontSizeOf(node) {
    try {
      var a = parseFloat(node.getAttribute && node.getAttribute('font-size'));
      if (a > 0) return a;
      var s = node.style && node.style.fontSize ? parseFloat(node.style.fontSize) : NaN;
      if (s > 0) return s;
    } catch (e) { /* fall through */ }
    return fallbackFs;
  }
  function setFontSize(node, fs) {
    try { if (node.setAttribute) node.setAttribute('font-size', String(fs)); } catch (e) { /* detached */ }
  }
  function measure(node, txt) {
    try {
      if (typeof node.getComputedTextLength === 'function') {
        var w = node.getComputedTextLength();
        if (w > 0) return w;
      }
    } catch (e) { /* fall through */ }
    return String(txt).length * fontSizeOf(node) * 0.6;
  }
  function ownerSvg(node) {
    try {
      if (node.ownerSVGElement) return node.ownerSVGElement;
      for (var p = node.parentNode; p; p = p.parentNode) {
        if (p.nodeName && String(p.nodeName).toLowerCase() === 'svg') return p;
      }
    } catch (e) { /* detached */ }
    return null;
  }
  function shownText(node) {
    var kids = node && node.childNodes;
    if (!kids || !kids.length) return node.textContent == null ? '' : String(node.textContent);
    var s = '';
    for (var c = 0; c < kids.length; c++) {
      var k = kids[c];
      if (k.nodeType === 3) s += k.nodeValue;
      else if (k.nodeType === 1 && String(k.nodeName).toLowerCase() !== 'title') s += shownText(k);
    }
    return s;
  }
  function setShown(node, s) {
    var kids = node.childNodes, keep = [];
    if (kids && kids.length) {
      for (var c = 0; c < kids.length; c++) {
        if (kids[c].nodeType === 1 && String(kids[c].nodeName).toLowerCase() === 'title') keep.push(kids[c]);
      }
    }
    node.textContent = s;
    for (var q = 0; q < keep.length; q++) node.appendChild(keep[q]);
  }
  function hiddenIn(node, svg) {
    try {
      for (var p = node, hop = 0; p && hop < 64; p = p.parentNode, hop++) {
        if (p.getAttribute && (p.getAttribute('display') === 'none' || p.getAttribute('visibility') === 'hidden')) return true;
        if (p.style && (p.style.display === 'none' || p.style.visibility === 'hidden')) return true;
        if (p === svg) break;
      }
    } catch (e) { /* read as shown */ }
    return false;
  }
  function standsFor(en, name) {
    var v = String(en.visible).replace(/\u200f/g, '');
    if (!v || v === en.full || !en.ell || v.indexOf(en.ell) < 0) return false;
    var p = v.split(en.ell), a = p[0].replace(/\s+$/, ''), z = p[p.length - 1].replace(/^\s+/, '');
    return a.length + z.length <= name.length && name.slice(0, a.length) === a && endsWithText(name, z);
  }
  var RTL = /^[^A-Za-z]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
  function held(s, full, e) {
    if (!s || !e || s === full || !RTL.test(full)) return s;
    if (s.slice(0, e.length) === e) s = '\u200f' + s;
    return endsWithText(s, e) ? s + '\u200f' : s;
  }
  function fittedFrom(node) {
    return node.__llmFitFrom != null ? node.__llmFitFrom : node.__llmFullLabel;
  }
  function live(svg, en) {
    if (shownText(en.node) !== en.visible) return false;
    if (fittedFrom(en.node) != null && String(fittedFrom(en.node)) !== en.full) return false;
    try { if (typeof svg.contains === 'function' && !svg.contains(en.node)) return false; } catch (e) { /* keep */ }
    return true;
  }
  function endsWithText(s, t) { return s.length >= t.length && s.slice(s.length - t.length) === t; }
  function ending(en, others) {
    var f = en.full, n = en.node, E = en.ell;
    if (en.drop) return '';
    var fits = function (s) { setShown(n, s); return measure(n, s) <= en.room; };
    var t = -1;
    for (var s = f.length - 1; s >= 1 && t < 0; s--) {
      var tl = f.slice(s), alone = true;
      for (var o = 0; o < others.length && alone; o++) if (endsWithText(others[o], tl)) alone = false;
      if (alone) t = s;
    }
    if (t < 1) return bothEnds(en, others, fits);
    if (DIGIT.test(f.charAt(t)) && (DIGIT.test(f.charAt(t - 1)) || (t >= 2 && JOIN.test(f.charAt(t - 1)) && DIGIT.test(f.charAt(t - 2))))) {
      while (t > 0 && (DIGIT.test(f.charAt(t - 1)) || (t >= 2 && JOIN.test(f.charAt(t - 1)) && DIGIT.test(f.charAt(t - 2))))) t--;
    }
    if (t < 1) return bothEnds(en, others, fits);
    var ws = t;
    while (ws > 0 && !/\s/.test(f.charAt(ws - 1))) ws--;
    if (ws > 0 && ws < t && fits(E + f.slice(ws))) t = ws;
    else if (!fits(E + f.slice(t))) return bothEnds(en, others, fits);
    var tail = f.slice(t), lo = 0, hi = t - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (fits(f.slice(0, mid) + E + tail)) lo = mid; else hi = mid - 1;
    }
    var head = f.slice(0, numberSafeCut(f, lo)).replace(/\s+$/, '');
    if (head.length < 2) head = '';
    return head + E + tail;
  }
  var respoken = [];   // labels re-fitted because a sibling read the same: their full text is noted again below
  function bothEnds(en, others, fits) {
    var f = en.full, E = en.ell;
    for (var t = f.length - 1; t > 1; t--) {
      if (!/\s/.test(f.charAt(t - 1)) || /\s/.test(f.charAt(t))) continue;
      var tail = f.slice(t), need = 1;
      if (!fits(E + tail)) return '';
      for (var o = 0; o < others.length; o++) {
        if (!endsWithText(others[o], tail)) continue;
        var k = 0;
        while (k < f.length && k < others[o].length && f.charAt(k) === others[o].charAt(k)) k++;
        need = Math.max(need, k + 1);
      }
      while (need < t && numberSafeCut(f, need) !== need) need++;      // a start never ends inside a number
      if (need >= t - 1 || !fits(f.slice(0, need) + E + tail)) continue;
      var lo = need, hi = t - 1;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        if (fits(f.slice(0, mid) + E + tail)) lo = mid; else hi = mid - 1;
      }
      return f.slice(0, Math.max(need, numberSafeCut(f, lo))).replace(/\s+$/, '') + E + tail;
    }
    return '';
  }
  function distinguish(group, names, known) {
    var g, h, s, en, others;
    for (g = 0; g < group.length; g++) {
      en = group[g];
      others = names.filter(function (n) { return n !== en.full; });
      for (h = 0; h < group.length; h++) if (group[h].full !== en.full) others.push(group[h].full);
      try {
        s = ending(en, others);
        var said = { visible: s, full: en.full, ell: en.ell }, twice = function (n) { return n !== en.full && standsFor(said, n); };
        if (s && known.some(twice)) {
          s = ending(en, others.concat(known.filter(function (n) { return n !== en.full; })));
        }
      } catch (e) { s = ''; }
      setShown(en.node, held(s, en.full, en.ell));
      en.visible = shownText(en.node);
      respoken.push(en.node);
      en.told = true;
      en.gone = !en.visible;
    }
    for (g = 0; g < group.length; g++) {
      for (h = g + 1; h < group.length; h++) {
        var a = group[g], b = group[h];
        if (a.visible && asRead(a.visible) === asRead(b.visible) && a.full !== b.full) {
          setShown(a.node, ''); a.visible = ''; a.gone = true;
          setShown(b.node, ''); b.visible = ''; b.gone = true;
        }
      }
    }
  }
  function asRead(s) { return String(s).replace(/\u200f/g, '').replace(/\s+(?=(?:\u2026|\.{3})$)/, ''); }
  function clashes(reg, svg, en) {
    var group = [en], differ = false;
    group.names = [];
    if (hiddenIn(en.node, svg)) return null;
    for (var k = reg.length - 1; k >= 0; k--) {
      var o = reg[k];
      var alike = o !== en && asRead(o.visible) === asRead(en.visible);
      var left = !alike && o !== en && o.full !== en.full && ((o.gone && o.draw === reg.draw) || (en.told && o.told && o.visible)) && standsFor(en, o.full);
      if (!alike && !left) continue;
      if (!live(svg, o)) { reg.splice(k, 1); continue; }
      if (hiddenIn(o.node, svg)) continue;
      if (alike) group.push(o); else group.names.push(o.full);
      if (o.full !== en.full) differ = true;
    }
    return differ ? group : null;
  }
  function unmistakable(reg, svg, me, touched) {
    var plain = !me.told, fitsMe = reg.filter(function (o) { return o.told && !o.stuck && o.visible && o.full !== me.full && standsFor(o, me.full) && live(svg, o); });
    var all = null;
    function names() {
      if (!all) all = reg.filter(function (o) { return live(svg, o) && (o.visible ? !hiddenIn(o.node, svg) : o.draw === reg.draw); }).map(function (o) { return o.full; });
      return all;
    }
    function fitsTwo(en) {
      var one = function (o) { return o.full !== en.full && standsFor(en, o.full); };
      return en.visible && reg.some(one) && names().some(function (n) { return n !== en.full && standsFor(en, n); });
    }
    if (plain && fitsTwo(me)) { if (!fitsMe.length) recut(me); return; }
    touched.concat(fitsMe).forEach(function (en) { if (en.told && !en.stuck && fitsTwo(en)) recut(en); });
    function recut(en) {
      var others = names().filter(function (n) { return n !== en.full; }), was = en.visible;
      var fits = function (t) { setShown(en.node, t); return measure(en.node, t) <= en.room; };
      var alone = function (t) { return t && !others.some(function (n) { return standsFor({ visible: t, full: en.full, ell: en.ell }, n); }); };
      var s = en.drop ? '' : ending(en, others);
      if (!alone(s) && !en.drop) s = bothEnds(en, others, fits);
      if (!alone(s)) { setShown(en.node, was); en.stuck = true; return; }      // more names never make it easier: not tried again
      setShown(en.node, held(s, en.full, en.ell));
      respoken.push(en.node);
      en.visible = shownText(en.node);
      en.told = true;
    }
  }
  function settle(node, room) {
    var svg = ownerSvg(node);
    if (!svg) return;
    var reg = svg.__llmFitRegistry;
    if (!Array.isArray(reg)) { reg = []; svg.__llmFitRegistry = reg; }
    var k;
    for (k = reg.length - 1; k >= 0; k--) if (reg[k].node === node) {
      if (reg.last !== node && reg[k].draw === (reg.draw || 0)) reg.draw = (reg.draw || 0) + 1;
      reg.splice(k, 1);
    }
    reg.draw = reg.draw || 0;
    reg.last = node;
    if (reg.length >= (reg.sweepAt || 256)) {
      for (k = reg.length - 1; k >= 0; k--) if (!live(svg, reg[k])) reg.splice(k, 1);
      reg.sweepAt = Math.max(256, reg.length * 2);
    }
    var vis = shownText(node);
    if (!(room > 0) || !vis) return;
    var me = { node: node, full: fittedFrom(node) == null ? vis : String(fittedFrom(node)),
               visible: vis, room: room, ell: ell, drop: overflow === 'drop', draw: reg.draw };
    reg.push(me);
    var queue = [me], touched = [];
    for (var round = 0; queue.length && round < 32; round++) {
      var en = queue.shift();
      if (!en.visible) continue;
      var known = reg.filter(function (o) { return o.told && (o.visible || o.draw === reg.draw) && live(svg, o); }).map(function (o) { return o.full; });
      var group = clashes(reg, svg, en);
      if (!group) continue;
      distinguish(group, group.names, known);
      group.forEach(function (o) { if (touched.indexOf(o) < 0) touched.push(o); });
      for (var g = 0; g < group.length; g++) if (group[g].visible) queue.push(group[g]);
      reg.forEach(function (o) {
        if (o.told && o.visible && queue.indexOf(o) < 0 && group.some(function (x) { return x.full !== o.full && standsFor(o, x.full); }) && live(svg, o)) queue.push(o);
      });
    }
    if (me.visible) unmistakable(reg, svg, me, touched);
  }
  function fitOne(node, d, i) {
    var full, alts = [];
    if (opts.text != null) {
      try {
        full = typeof opts.text === 'function' ? opts.text.call(node, d, i) : opts.text;
      } catch (e) { full = ''; }
      if (Array.isArray(full)) { alts = full.slice(1); full = full[0]; }
      full = full == null ? '' : String(full);
      node.__llmFullLabel = full;
      node.textContent = full;              // authoritative: an EMPTY label must CLEAR the node,
      if (!full) return;                    // never leave the previous frame's text standing
    } else {
      full = node.__llmFullLabel;
      if (full == null) {
        full = node.textContent == null ? '' : String(node.textContent);
        node.__llmFullLabel = full;
      }
      if (!full) return;
    }
    node.__llmFitFrom = null;
    var fo = opts.forms;
    if (typeof fo === 'function') { try { fo = fo.call(node, d, i); } catch (e) { fo = null; } }
    if (fo != null) alts = alts.concat(Array.isArray(fo) ? fo : [fo]);
    var cands = [full];
    for (var ci = 0; ci < alts.length; ci++) {
      var alt = alts[ci] == null ? '' : String(alts[ci]);
      if (alt && cands.indexOf(alt) < 0) cands.push(alt);
    }
    var room;
    try {
      room = typeof widthAccessor === 'function'
        ? widthAccessor.call(node, d, i)
        : widthAccessor;
    } catch (e) { room = 0; }
    var passed = room == null ? 0 : +room;
    room = passed - pad * 2;
    if (!(room > 0) || room < minWidth) {
      if ((room > 0 || (opts.pad == null && passed > 0)) && opts.minWidth == null) {
        if (shrinkTo != null && node.__llmFullFontSize != null) setFontSize(node, node.__llmFullFontSize);
        node.textContent = full;
        var nw = measure(node, full);
        if (room > 0 && (nw <= room || nearMiss(nw, room))) return room;
        if (fitsAsPassed(node, full, passed)) return passed;
      }
      node.textContent = '';
      return room;
    }
    if (shrinkTo != null) {
      if (node.__llmFullFontSize == null) node.__llmFullFontSize = fontSizeOf(node);
      setFontSize(node, node.__llmFullFontSize);
    }
    node.textContent = full;
    var w = measure(node, full);
    if (w <= room) return room;                                // fits whole - done
    if (nearMiss(w, room)) return room;                        // a near miss is drawn whole
    var c;
    for (c = 1; c < cands.length; c++) {
      node.textContent = cands[c];
      if (measure(node, cands[c]) <= room) { node.__llmFitFrom = cands[c]; return room; }
    }
    if (shrinkTo != null && shrinkTo > 0) {
      for (c = 0; c < cands.length; c++) {
        setFontSize(node, node.__llmFullFontSize);
        node.textContent = cands[c];
        var cur = fontSizeOf(node), wc = measure(node, cands[c]);
        if (!(cur > shrinkTo)) break;
        var fs = Math.max(shrinkTo, Math.floor((cur * room / wc) * 2) / 2);
        for (; fs >= shrinkTo; fs -= 0.5) {
          setFontSize(node, fs);
          if (measure(node, cands[c]) <= room) { if (c) node.__llmFitFrom = cands[c]; return room; }
        }
        setFontSize(node, shrinkTo);
        if (measure(node, cands[c]) <= room) { if (c) node.__llmFitFrom = cands[c]; return room; }
      }
    }
    for (c = 0; c < cands.length; c++) {
      node.textContent = cands[c];
      if (fitsAsPassed(node, cands[c], passed)) { if (c) node.__llmFitFrom = cands[c]; return room; }
    }
    if (cands.length > 1) { full = cands[cands.length - 1]; node.__llmFitFrom = full; }
    node.textContent = full;
    if (overflow === 'drop') { node.textContent = ''; return room; }
    var lo = 0, hi = full.length;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      node.textContent = full.slice(0, mid) + ell;
      if (measure(node, node.textContent) <= room) lo = mid; else hi = mid - 1;
    }
    lo = numberSafeCut(full, lo);
    if (sibs) {
      var shared = 0;
      for (var si = 0; si < sibs.length; si++) {
        var o = sibs[si] == null ? '' : String(sibs[si]);
        if (o === full) continue;
        var k = 0;
        while (k < o.length && k < full.length && o.charAt(k) === full.charAt(k)) k++;
        if (k > shared) shared = k;
      }
      if (shared > 0 && lo <= shared) {
        var a = 1, b = full.length;
        while (a < b) {
          var m = (a + b) >> 1;
          node.textContent = ell + full.slice(m);
          if (measure(node, node.textContent) <= room) b = m; else a = m + 1;
        }
        var inNum = function (i) {
          return i > 0 && i < full.length && DIGIT.test(full.charAt(i))
            && (DIGIT.test(full.charAt(i - 1)) || (i >= 2 && JOIN.test(full.charAt(i - 1)) && DIGIT.test(full.charAt(i - 2))));
        };
        if (inNum(a)) {
          var t0 = a;
          while (t0 > 0 && (DIGIT.test(full.charAt(t0 - 1)) || (t0 >= 2 && JOIN.test(full.charAt(t0 - 1)) && DIGIT.test(full.charAt(t0 - 2))))) t0--;
          node.textContent = ell + full.slice(t0);
          a = measure(node, node.textContent) <= room ? t0 : full.length;
        }
        node.textContent = a < full.length ? held(ell + full.slice(a), full, ell) : (keepShort(full, w, room) ? full : '');
        return room;
      }
    }
    lo = wordCut(full, lo);
    node.textContent = lo > 0 ? held(full.slice(0, lo) + ell, full, ell) : (keepShort(full, w, room) ? full : '');
    return room;
  }
  var cuts = [];
  function noteCut(node) {
    node.__llmFitShown = shownText(node);
    var from = fittedFrom(node);
    if (node.__llmFitSaid != null || (node.__llmFitShown && from != null && node.__llmFitShown !== String(from))) cuts.push(node);
  }
  function speak(node) {
    try {
      var said = node.__llmFitSaid, had = node.getAttribute('aria-label'), from = fittedFrom(node), shown = shownText(node);
      if (had != null && had !== said) return;
      var own = node.hasAttribute('data-row-idx') || node.hasAttribute('tabindex') || /(^|\s)lch-control(\s|$)/.test(node.getAttribute('class') || '');
      var cut = !!shown && from != null && shown === node.__llmFitShown && shown !== String(from) && !node.hasAttribute('data-row-idx');
      if (node.__llmFitRole && (!cut || own)) { if (node.getAttribute('role') === 'img') node.removeAttribute('role'); node.__llmFitRole = false; }
      if (!cut) { if (said != null) { node.removeAttribute('aria-label'); node.__llmFitSaid = null; } return; }
      node.__llmFitSaid = String(node.__llmFullLabel);
      node.setAttribute('aria-label', node.__llmFitSaid);
      if (!own && !node.hasAttribute('role')) { node.setAttribute('role', 'img'); node.__llmFitRole = true; }
    } catch (e) { /* a name for a screen reader never costs the label */ }
  }
  sel.each(function (d, i) {
    var room = fitOne(this, d, i);
    try { settle(this, room); noteCut(this); respoken.forEach(noteCut); respoken.length = 0; } catch (e) { /* a failed sibling check leaves the fit as it stands */ }
  });
  if (cuts.length && typeof Promise === 'function') {
    var home = cuts[0].ownerDocument || {}, wait = home.__llmSpeakLater || (home.__llmSpeakLater = { jobs: [], most: 8, due: false });
    var run = function (j) { try { j.speak(j.node); } catch (e) { /* a name for a screen reader never costs the drawing */ } };
    cuts.forEach(function (node) { wait.jobs.push({ node: node, speak: speak }); });
    if (wait.jobs.length > wait.most) {
      wait.jobs = wait.jobs.filter(function (j) { if (j.node.isConnected !== false) return true; run(j); return false; });
      wait.most = Math.max(8, wait.jobs.length * 2);
    }
    if (!wait.due) { wait.due = true; Promise.resolve().then(function () { var all = wait.jobs; wait.jobs = []; wait.most = 8; wait.due = false; all.forEach(run); }); }
  }
  return sel;
};
d3.llmTooltip = function (container, opts) {
  opts = opts || {};
  var gap = opts.gap == null ? 12 : opts.gap;    // distance from the cursor
  var edge = opts.edge == null ? 4 : opts.edge;  // minimum distance from the container edge
  var routed = false;                            // true while the HOST is showing our content
  var lastContent = '';                          // what to re-send if the host is driving
  var lastEv = null;                             // where the cursor last was, for a re-fit
  var host = (container && typeof container.node === 'function') ? container.node() : container;
  var noop = { show: function () { return this; }, move: function () { return this; }, hide: function () { return this; },
               html: function () { return this; }, text: function () { return this; }, node: null };
  if (!host || !host.appendChild) return noop;
  var mount = host;
  if (mount.tagName && String(mount.tagName).toLowerCase() === 'svg' && mount.parentNode) {
    mount = mount.parentNode;
  }
  if (!mount || !mount.appendChild) return noop;
  try {
    var pos = (typeof getComputedStyle === 'function') ? getComputedStyle(mount).position : '';
    if (!pos || pos === 'static') mount.style.position = 'relative';
  } catch (e) { /* jsdom / exec-gate: no layout engine, positioning is inert anyway */ }
  var tip = mount.__llmTip;
  if (!tip || tip.parentNode !== mount) {
    tip = document.createElement('div');
    tip.className = 'llm-tooltip';
    tip.style.position = 'absolute';
    tip.style.left = '0px';
    tip.style.top = '0px';
    tip.style.pointerEvents = 'none';
    tip.style.visibility = 'hidden';
    tip.style.zIndex = '20';
    tip.style.boxSizing = 'border-box';
    tip.style.whiteSpace = opts.wrap ? 'normal' : 'nowrap';
    tip.style.borderRadius = '4px';
    tip.style.padding = '6px 9px';
    tip.style.boxShadow = '0 2px 6px rgba(0,0,0,0.22)';
    tip.style.fontSize = '12px';
    mount.appendChild(tip);
    mount.__llmTip = tip;
    dress();
  }
  function dress() {
    var on = pageIsDark() ? { background: 'rgba(43,42,41,0.97)', border: '1px solid rgba(255,255,255,0.35)', color: '#f3f2f1' }
      : { background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(0,0,0,0.28)', color: '#222' }, was = tip.__llmDress || {}, now = {};
    Object.keys(on).forEach(function (k) {
      if (tip.style[k] === (was[k] || '')) { tip.style[k] = on[k]; now[k] = tip.style[k]; } else now[k] = was[k];
    });
    tip.__llmDress = now;
  }
  function lightness(c) {   // 0 black to 1 white, the way contrast is reckoned; null where it is no color or is see-through
    var v = null;
    try { v = c && d3.color ? d3.color(c) : null; } catch (e) { v = null; }
    if (!v) return null;
    v = v.rgb();
    if (!(v.opacity > 0.5)) return null;
    var f = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(v.r) + 0.7152 * f(v.g) + 0.0722 * f(v.b);
  }
  function vote(l) { return l > 0.4 ? 1 : l < 0.18 ? -1 : 0; }   // a word reads on white up to 0.18; #808080 is picked on either page and says nothing
  function prose() {   // a table's words are HTML. One on a fill of its own says nothing about the page
    var walk = document.createTreeWalker(mount, 4, null), node, sum = 0, n = 0, seen = 0;
    while (n < 24 && seen < 200 && (node = walk.nextNode())) {   // a table of thousands of filled cells isn't read to its end
      var e = node.parentNode;
      if (!String(node.data).trim()) continue;
      seen++;
      if (tip.contains(e) || !e.closest || e.closest('svg, style, script, button, input, select, .lch-control')) continue;
      for (var p = e; p && p !== mount && lightness(getComputedStyle(p).backgroundColor) === null;) p = p.parentNode;
      var l = p === mount ? lightness(getComputedStyle(e).color) : null;
      if (l === null) continue;
      n++;
      sum += vote(l);
    }
    return sum;
  }
  function pageIsDark() {
    try {
      var ink = function (sel) {   // the words' own verdict: above 0 on a dark page, below 0 on a light one
        var all = mount.querySelectorAll(sel), sum = 0, n = 0;
        for (var i = 0; i < all.length && n < 24; i++) {
          if (all[i].closest('[data-row-idx], .d3-mark, .lch-control')) continue;
          var c = getComputedStyle(all[i]).fill || '';
          for (var p = all[i]; !c && p && p !== mount; p = p.parentNode) c = (p.getAttribute && p.getAttribute('fill')) || '';
          var l = lightness(c);
          if (l === null) continue;
          n++;
          sum += vote(l);
        }
        return sum;
      };
      var said = ink('svg .tick text, svg [class*="axis"] text, svg text[class*="axis"], svg [class*="caption"] text, svg text[class*="caption"], svg text[class*="title"]');
      for (var n = mount; !said && n && n.nodeType === 1; n = n.parentNode) {
        var l = lightness(getComputedStyle(n).backgroundColor);
        if (l !== null) said = l < 0.18 ? 1 : -1;
      }
      return (said || ink('svg text') || prose()) > 0;
    } catch (e) { return false; }   // no layout engine: the light panel
  }
  function hostTip() {
    try {
      var n = mount, guard = 0;
      while (n && guard++ < 8) {
        if (n.__lchHostTip && typeof n.__lchHostTip.show === 'function') return n.__lchHostTip;
        n = n.parentNode;
      }
    } catch (e) { /* detached node / cross-document parent */ }
    return null;
  }
  function metrics() {
    var w = 0, h = 0, cw = 0, ch = 0;
    try {
      var r = mount.getBoundingClientRect();
      cw = r.width; ch = r.height;
    } catch (e) { /* fall through to the client* fallbacks */ }
    if (!cw) cw = mount.clientWidth || 0;
    if (!ch) ch = mount.clientHeight || 0;
    w = tip.offsetWidth || 0;
    h = tip.offsetHeight || 0;
    return { w: w, h: h, cw: cw, ch: ch };
  }
  function local(ev) {
    var x = 0, y = 0;
    try {
      var r = mount.getBoundingClientRect();
      if (ev && ev.clientX != null) { x = ev.clientX - r.left; y = ev.clientY - r.top; }
    } catch (e) {
      if (ev && ev.clientX != null) { x = ev.clientX; y = ev.clientY; }
    }
    return { x: x, y: y };
  }
  function place(ev) {
    var m = metrics();
    if (!m.cw || !m.ch) return;              // no layout to clamp against (exec gate)
    var p = local(ev);
    var left = p.x + gap;
    if (left + m.w > m.cw - edge) left = p.x - gap - m.w;
    if (left < edge) left = edge;
    if (left + m.w > m.cw - edge) left = Math.max(edge, m.cw - m.w - edge);
    var top = p.y + gap;
    if (top + m.h > m.ch - edge) top = p.y - gap - m.h;
    if (top < edge) top = edge;
    if (top + m.h > m.ch - edge) top = Math.max(edge, m.ch - m.h - edge);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }
  function looksLikeEvent(x) {
    return !!x && typeof x === 'object' && !Array.isArray(x)
      && (typeof x.clientX === 'number' || typeof x.type === 'string' || ('target' in x));
  }
  function setContent(content, asText) {
    if (Array.isArray(content)) content = content.map(function (x) { return x == null ? '' : String(x); }).join(asText ? ' ' : '<br/>');
    lastContent = content == null ? '' : String(content);
    if (!asText && typeof content === 'string' && content.indexOf('<') >= 0) tip.innerHTML = lastContent;
    else tip.textContent = lastContent;
  }
  function setAndRefit(self, content, asText) {
    setContent(content, asText);
    if (routed) {
      var hbSet = hostTip();
      if (hbSet && hbSet.show(lastContent, lastEv) === true) return self;
      routed = false;                          // the host let go: the tooltip is still on screen, so draw ours
      return self.show(null, lastEv);
    }
    if (tip.style.visibility === 'visible') return self.show(null, lastEv);
    return self;
  }
  return {
    node: tip,
    html: function (content) { return arguments.length ? setAndRefit(this, content, false) : lastContent; },
    text: function (content) { return arguments.length ? setAndRefit(this, content, true) : (tip.textContent || ''); },
    show: function (content, ev) {
      if (looksLikeEvent(content) && !looksLikeEvent(ev)) { var swapped = content; content = ev; ev = swapped; }
      if (ev) lastEv = ev;
      if (content != null) setContent(content, false);
      if (tip.style.visibility !== 'visible') dress();   // the page may have changed since
      tip.style.maxWidth = 'none';
      tip.style.visibility = 'visible';      // measurable BEFORE placing
      var m = metrics();
      if (m.ch && m.h + (2 * edge) > m.ch) {
        var hbShow = hostTip();
        if (hbShow && hbShow.show(lastContent, ev) === true) {
          routed = true;
          tip.style.visibility = 'hidden';
          return this;
        }
      }
      routed = false;
      if (m.cw) tip.style.maxWidth = Math.max(80, m.cw - (2 * edge)) + 'px';
      place(ev);
      return this;
    },
    move: function (ev) {
      if (ev) lastEv = ev;
      if (routed) { var hbMove = hostTip(); if (hbMove) hbMove.move(ev); return this; }
      if (tip.style.visibility === 'visible') place(ev);
      return this;
    },
    hide: function () {
      if (routed) { var hbHide = hostTip(); if (hbHide) hbHide.hide(); routed = false; }
      tip.style.visibility = 'hidden';
      return this;
    }
  };
};
d3.llmFoldNotes = function (svg, cfg) {
  var given = (cfg.notes || []).map(function (s) { return s && typeof s === 'object' ? s : { text: s }; }).filter(function (s) { return s.text != null && String(s.text) !== ''; });
  var notes = given.map(function (s) { return String(s.text); }), full = cfg.all ? cfg.all.map(String) : notes, plain = d3.llmFoldNotes.plain;
  var TYPE_FLOOR = 10, FS = Math.max(TYPE_FLOOR, +cfg.fontSize || TYPE_FLOOR), LINE = FS * 1.25, room = cfg.width, H = cfg.frame, fg = cfg.fill || 'currentColor';
  var page = cfg.background || '#fff', soft = d3.llmFade(fg, page, { opacity: 0.7 }), edge = d3.llmFade(fg, page, { opacity: 0.5, contrast: 3 });
  var box = cfg.container || svg.node().parentNode, marks = Math.max(1, cfg.marks || 0);
  var PAD = FS * 0.45, GAP = FS * 0.7;   // inside the button, and before it
  function measure(s) {
    var t = svg.append('text').attr('font-size', Math.max(TYPE_FLOOR, FS)).text(s), w = 0;
    try { w = t.node().getComputedTextLength(); } catch (e) { w = 0; }
    t.remove();
    if (w > 0) return w;
    var wide = (String(s).match(/[\u2e80-\uffdc]/g) || []).length;   // not laid out yet: 0.6 em a letter, a whole em for a Japanese one
    return ((String(s).length - wide) * 0.6 + wide) * FS;
  }
  function wrap(s, wide) { return d3.llmWrapLines(svg, s, wide, FS); }   // a Japanese, Chinese or Thai sentence breaks inside, not at its few spaces
  function moreText(count) { return d3.llmText('d3.flipcards.more', '+{count} more', { count: count }, count); }
  var wrapped = notes.map(function (s) { return wrap(s, room); });
  function lay(keep) {
    var lines = [].concat.apply([], wrapped.slice(0, keep)), left = d3.sum(given, function (n, i) { return i < keep ? +n.left || 0 : +n.count || 1; }), btn = null;
    if (left) {
      var text = moreText(left), w = measure(text) + PAD * 2;
      var at = measure(lines[lines.length - 1]) + GAP;
      if (at + w > room) { lines.push(''); at = 0; }   // no room beside the last words: a line of its own
      btn = { text: text, w: w, x: at };
    }
    return { lines: lines, btn: btn };
  }
  var band = function (L, rows) { return FS * 0.25 + Math.max(1, rows || L.lines.length) * LINE + (L.btn ? 4 : 2); };
  var only = cfg.atMost && !cfg.minPlot, kept = box.__lchNoteLines, held = cfg.lines || (!only && kept && kept.w === room && kept.h === H ? kept.lines : 0);
  var most = cfg.lines || Math.max(1, Math.min(cfg.atMost || Infinity, only ? Infinity : Math.floor((cfg.room - (cfg.minPlot || 0) - 4 - FS * 0.25) / LINE)));
  var keep = notes.length, L = lay(keep);
  function tight() {
    if (L.lines.length > most) return true;
    if (only) return false;
    if (held) return L.lines.length > held;
    return band(L) > H / 4 || cfg.room - band(L) < H * (keep > marks ? 0.5 : 0.4);
  }
  while (keep > 1 && tight()) L = lay(--keep);
  var rows = Math.max(1, held, Math.min(most, L.lines.length));
  box.__lchNoteLines = { w: room, h: H, lines: rows };
  var over = L.lines.length > most;   // even the first note is taller than its room: its last line is cut, clear of the button
  if (over && L.btn) L.btn.x = Math.max(0, room - L.btn.w);
  function draw(x, y) {
    d3.select(svg.node().ownerSVGElement || svg.node()).selectAll('.lch-notes-all').remove();   // left open from before a repaint
    var all = plain(full.join('\n')), owner = [], from = 0, g = svg.append('g').attr('class', 'lch-notes');
    wrapped.forEach(function (w, n) { w.forEach(function () { owner.push(given[n]); }); });
    L.lines.slice(0, most).forEach(function (line, k) {
      if (!line) return;
      var t = g.append('text').attr('class', ('lch-caption ' + (owner[k].cls || '')).trim()).attr('x', x).attr('y', y + FS + k * LINE).attr('font-size', Math.max(TYPE_FLOOR, FS))
        .attr('fill', fg).attr('fill-opacity', soft);
      if (k === most - 1 && over) {
        var left = L.btn ? Math.max(FS, L.btn.x - GAP) : room, rest = L.lines.slice(k).join(' ').trim(), cut = d3.llmWrapLines(svg, rest, left, FS, 1, true)[0];
        if (cut !== rest) t.text(cut);   // after a whole word
        else {   // one word wider than the room: cut inside it
          var letters = Array.from(rest), whole = !(measure(rest) > left);
          while (!whole && letters.length > 1 && measure(letters.join('') + '\u2026') > left) letters.pop();
          t.text(whole ? rest : letters.join('').trim() + '\u2026');
        }
      }
      else t.text(line);
      if (k && owner[k] !== owner[k - 1]) from = 0;
      from = d3.llmFoldNotes.swatches(t, owner[k].swatches, from, owner[k].cls);
      if (L.btn || t.text() !== line || all !== plain(notes.join('\n'))) t.append('title').text(all);
    });
    if (L.btn) button(g, x, y + FS + (Math.min(most, L.lines.length) - 1) * LINE, y + band(L, rows), L.btn);
  }
  function button(g, x, by, foot, B) {
    var panel = null, all = plain(full.join('\n')), btn = g.append('g').attr('class', 'lch-notes-more lch-control').attr('role', 'button').attr('aria-expanded', 'false')
      .attr('aria-label', B.text).attr('transform', 'translate(' + (x + B.x) + ',0)').style('cursor', 'pointer');
    var tint = d3.color(fg) && d3.color(page) ? d3.interpolateRgb(page, fg)(0.06) : page;
    btn.append('rect').attr('x', -GAP / 2).attr('y', Math.min(by - FS * 0.35 - 12, B.low || Infinity)).attr('width', B.w + GAP).attr('height', 24).attr('fill', 'transparent');
    btn.append('rect').attr('class', 'lch-notes-pill').attr('y', by - FS * 0.95).attr('width', B.w).attr('height', FS * 1.3).attr('rx', FS * 0.35)
      .attr('fill', tint).attr('stroke', fg).attr('stroke-opacity', edge);
    btn.append('text').attr('x', PAD).attr('y', by).attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg).attr('text-decoration', 'underline').text(B.text);
    function own(sel) { ['mousedown', 'touchstart', 'dblclick'].forEach(function (t) { sel.on(t + '.foldnotes', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); }); }); }
    own(btn);
    function close() {
      if (!panel) return;
      var held = active(), inside = held && panel.node().contains(held);
      panel.remove(); panel = null; btn.attr('aria-expanded', 'false'); d3.select(box).on('pointerdown.foldnotes', null);
      if (inside) focus(btn.node());   // the reader goes on from the button, not from the top of the page
    }
    function active() { return btn.node().ownerDocument.activeElement; }
    function focus(el) { if (el && el.focus) el.focus(); }
    function keys(sel, press) {
      sel.on('keydown.foldnotes', function (ev) {
        var go = press && (ev.key === 'Enter' || ev.key === ' ');
        if (!panel || !go && ev.key !== 'Escape') return;
        ev.preventDefault(); ev.stopPropagation();
        if (go) press(); else close();
      });
    }
    keys(btn, null);
    function open() {
      var px = cfg.panel ? cfg.panel.x : x, pw = cfg.panel ? cfg.panel.width : room, pad = FS * 0.45;
      var node = svg.node(), root = node.ownerSVGElement || node, sx = 0, sy = 0;
      for (var p = node; p && p !== root && p.getAttribute; p = p.parentNode) {
        var m = /translate\(\s*([-+\d.eE]+)(?:[\s,]+([-+\d.eE]+))?/.exec(p.getAttribute('transform') || '');
        if (m) { sx += +m[1]; sy += +(m[2] || 0); }
      }
      var most = H > 0 ? H - 2 - pad * 2 : Infinity, tall = function (lines) { return lines.reduce(function (sum, l) { return sum + LINE + l.gap; }, 0); };
      function paged(left) {   // whole notes on a page, and a note longer than a page over two
        var pages = [[]], used = 0;
        full.forEach(function (n, i) {
          var from = 0, words = wrap(n, pw - FS * 1.5), gap = used ? FS * 0.4 : 0;   // the lines have half a letter of room beside them, and the list no more
          if (used && used + gap + words.length * LINE > left && words.length * LINE <= left) { pages.push([]); used = 0; }
          words.forEach(function (s, k) {
            if (used && used + LINE > left) { pages.push([]); used = 0; }
            var g = used && !k ? gap : 0;
            pages[pages.length - 1].push({ s: s, gap: g, n: i, from: from });   // from: how many of the note's colors stand in the lines before
            from += (s.match(/\u2003/g) || []).length;
            used += LINE + g;
          });
        });
        return pages;
      }
      var FOOT = 24, pages = paged(Infinity);
      if (tall(pages[0]) > most) pages = paged(Math.max(LINE, most - FOOT));
      var many = pages.length > 1, h = pad * 2 + Math.max.apply(null, pages.map(tall)) + (many ? FOOT : 0), at = 0;
      var low = foot + sy, top = Math.max(1, Math.min(low - h, H > 0 ? H - 1 - h : Infinity)), x0 = px - pad, x1 = px + pw + pad;
      clear();
      h = Math.max(h, Math.min(low, H > 0 ? H - 1 : Infinity) - top);
      function clear() {
        var b = root.getBoundingClientRect ? root.getBoundingClientRect() : null, k = b && H > 0 ? b.height / H : 0;
        if (!k) return;
        var over = [].map.call(root.querySelectorAll('text'), function (t) {
          var r = t.closest('.lch-notes, .lch-notes-all') ? null : t.getBoundingClientRect();
          return r && r.height > 0 ? { l: (r.left - b.left) / k - sx, r: (r.right - b.left) / k - sx, t: (r.top - b.top) / k, b: (r.bottom - b.top) / k } : null;
        }).filter(Boolean);
        for (var n = 0; n < 4; n++) over.forEach(function (o) {
          if (o.r <= x0 || o.l >= x1 || o.b <= top || o.t >= low) return;
          if (o.t < top && o.t > 1 && o.b - o.t < LINE * 2) top = o.t - 1;
          if (o.l < x0) x0 = Math.max(1 - sx, o.l - 1);
          if (o.r > x1) x1 = Math.min(b.width / k - 1 - sx, o.r + 1);
        });
      }
      panel = d3.select(root).append('g').attr('class', 'lch-notes-all lch-control').attr('role', many ? 'group' : 'button').attr('transform', 'translate(' + sx + ',0)').style('cursor', many ? 'default' : 'pointer');
      panel.append('rect').attr('x', x0).attr('y', top).attr('width', x1 - x0).attr('height', h).attr('rx', FS * 0.4)
        .attr('fill', page).attr('stroke', fg);   // at full strength: the list opens over colored marks too, and a fade is worked out for the page alone
      var said = panel.append('g'), cross = FS * 0.35, cx = px + pw - FS * 0.4, cy = top + FS * 0.8, fy = top + h - pad / 2 - 12, back, next, count;
      function key(cls, name, x0, y0, path, act) {
        var g = many ? panel.append('g').attr('class', cls + ' lch-control').attr('role', 'button').attr('aria-label', name).style('cursor', 'pointer') : panel;
        if (many) g.append('rect').attr('x', x0 - 12).attr('y', y0 - 12).attr('width', 24).attr('height', 24).attr('fill', 'transparent');
        if (many && act !== close) g.append('rect').attr('x', x0 - 11).attr('y', y0 - 9).attr('width', 22).attr('height', 18).attr('rx', FS * 0.35).attr('fill', tint).attr('stroke', fg).attr('stroke-opacity', edge);
        g.append('path').attr('fill', 'none').attr('stroke', fg).attr('stroke-width', 1.5).attr('d', path);
        if (many) g.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); act(); });
        if (many && btn.attr('tabindex') !== null) keys(g.attr('tabindex', 0), act);
        return g;
      }
      key('lch-notes-close', d3.llmText('d3.grid.close', 'Close'), cx, cy, 'M' + (cx - cross) + ',' + (cy - cross) + 'L' + (cx + cross) + ',' + (cy + cross) + 'M' + (cx + cross) + ',' + (cy - cross) + 'L' + (cx - cross) + ',' + (cy + cross), close);
      if (many) {
        var last = pages.length + ' / ' + pages.length, w = measure(last), nx = px + pw - 12, bx = nx - 24 - w - GAP * 2, a = FS * 0.35;
        back = key('lch-notes-back', d3.llmText('d3.pager.previous_page', 'Previous page'), bx, fy, 'M' + (bx + a * 0.5) + ',' + (fy - a) + 'L' + (bx - a * 0.5) + ',' + fy + 'L' + (bx + a * 0.5) + ',' + (fy + a), function () { show(at - 1); });
        next = key('lch-notes-next', d3.llmText('d3.pager.next_page', 'Next page'), nx, fy, 'M' + (nx - a * 0.5) + ',' + (fy - a) + 'L' + (nx + a * 0.5) + ',' + fy + 'L' + (nx - a * 0.5) + ',' + (fy + a), function () { show(at + 1); });
        count = panel.append('text').attr('class', 'lch-notes-page').attr('x', (bx + nx) / 2).attr('y', fy + FS * 0.35).attr('text-anchor', 'middle').attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg);
      }
      function show(k) {
        at = k;
        panel.attr('aria-label', many ? (k + 1) + ' / ' + pages.length + ': ' + plain(pages[k].map(function (l) { return l.s; }).join(' ')) : d3.llmText('d3.grid.close', 'Close') + ': ' + all);
        said.selectAll('*').remove();
        var ly = top + pad;
        pages[k].forEach(function (l) {
          ly += l.gap;
          var t = said.append('text').attr('x', px).attr('y', ly + FS).attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg).text(l.s);
          d3.llmFoldNotes.swatches(t, (given[l.n] || {}).swatches, l.from);
          ly += LINE;
        });
        if (!many) return;
        count.text((k + 1) + ' / ' + pages.length);
        var held = active();
        back.attr('display', k ? null : 'none'); next.attr('display', k < pages.length - 1 ? null : 'none');
        if (held && (held === next.node() && k === pages.length - 1 || held === back.node() && !k)) focus((k ? back : next).node());
      }
      show(0);
      if (many && next.attr('tabindex') !== null && active() === btn.node()) focus(next.node());
      own(panel);
      panel.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (!many) close(); });
      btn.attr('aria-expanded', 'true');
      d3.select(box).on('pointerdown.foldnotes', function (ev) { var t = ev && ev.target; if (!(t && t.closest && t.closest('.lch-notes-all, .lch-notes-more'))) close(); });
    }
    btn.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (panel) close(); else open(); });
  }
  function more(count) {
    var B = { text: moreText(count), x: 0, low: H - 24 };   // on the chart's last line the finger's room stays inside the frame
    B.w = measure(B.text) + PAD * 2;
    return { width: B.w, draw: function (x, y) { button(svg.append('g').attr('class', 'lch-notes'), x, y, H, B); } };
  }
  return { height: band(L, rows), draw: draw, more: more, whole: !L.btn && !over, cut: over, fits: keep === notes.length && !over, first: Math.min(most, wrapped.length ? wrapped[0].length : 0), line: LINE };
};
d3.llmFoldNotes.plain = function (s) { return String(s).replace(/\u2003/g, ''); };
d3.llmFoldNotes.swatches = function (t, colors, from, cls) {
  if (!colors || !colors.length) return from;
  var node = t.node(), s = node.firstChild ? String(node.firstChild.data) : '', fs = parseFloat(t.attr('font-size')) || 10, side = Math.round(fs * 0.72), parent = d3.select(node.parentNode);
  for (var i = s.indexOf('\u2003'); i >= 0; i = s.indexOf('\u2003', i + 1)) {
    var x = NaN, color = colors[from++];
    try { x = node.getExtentOfChar(i).x; } catch (e) { /* not laid out yet: by the average letter */ }
    if (!isFinite(x)) x = +t.attr('x') + i * fs * 0.6;
    if (color) parent.append('rect').attr('class', ('lch-note-swatch ' + (cls || '')).trim()).attr('x', x + fs * 0.06).attr('y', +t.attr('y') - side + fs * 0.02).attr('width', side).attr('height', side)
      .attr('fill', color).attr('stroke', '#999').attr('stroke-width', 0.5).attr('pointer-events', 'none');
  }
  return from;
};
d3.llmDisplayName = function (name) {
  var s = name === null || name === undefined ? '' : String(name);
  if (!s || /\s/.test(s)) return s.trim();
  var t = s.replace(/[_]+/g, ' ');
  if (/^[a-z0-9]+(?:-+[a-z0-9]+)+$/.test(t)) t = t.replace(/-+/g, ' ');
  t = t.trim();
  if (t !== s) return t.charAt(0).toUpperCase() + t.slice(1);
  var parts = [];
  var whole = /(?:[kKMGT]W[hp]|k(?:W|VA?)(?![A-Z](?![a-z]))|[KMGT]Hz|kHz|[KMG]Pa|kPa|[KM]VA(?:r|h)|kVA(?:r|h)|KMh|[mM]mHg|mAh|dBm|kgCO2e?|[MG]tCO2e?|CO2eq?|[PS][ap]C?O2|FiO2|EtCO2|HbA1c|^pH|^eGFR|^mRNA|[A-Z]{2,12}(?:s|k|m|mn|bn))(?![a-z])/g;
  var plurals = /^(?:API|KPI|GUI|UI|AI|BI|ROI|RFI|EMI|PII|DNI|BMI|CLI|SKU|PLU|[CGN]PU|TPU|[DMW]AU|ICU|SBU|BU|ECU|MCU|TEU|MTU|RTU|BTU|EU|SLA|OLA|CTA|NDA|MBA|CPA|GPA|EPA|MSA|HOA|DMA|FBA|RMA|LTA|KRA|VISA|PTA|EA|PA|QA|TA|RIA|RA)s$/;
  var re = /[a-z][A-Z][a-z]+|[A-Z][a-z][A-Z](?![a-z]|[A-Z](?![a-z]))|[A-Z]+[0-9]+|[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|[0-9]+[A-Z](?![a-z0-9])|[0-9]+|[^A-Za-z0-9]+/g;
  var m;
  var keeps = /^(?:(?:offpe|pe|bre|le|spe|o)ak|(?:b|t|r|bl|fr)ank|(?:l|s|dr|th)ink|(?:tr|ch)unk|(?:p|b|r|st|tr|bl|cr|j|sn)ack|(?:d|ch|sp|n)eck|(?:cl|br|st|p|k|qu|tr|t)ick|(?:st|bl|cl|l|d|sh|r|s)ock|(?:tr|d|l)uck|(?:w|s|cr|gr)eek|(?:b|c|h|l)ook|(?:net|frame)?work|york|fork|(?:p|m|sp|sh|b|d)ark|(?:help)?desk|(?:d|r)isk|(?:t|m)ask|[tw]alk|bulk|(?:m|s)ilk|film|(?:b|t|st|str|cr|s|dr)eam|album|(?:f|al|ch)?arm|(?:r|b|bathr|bedr|classr|z)oom|(?:sys|i|s)tem|(?:plat|f|st)orm|(?:pro|dia)gram|term|(?:cl)?aim|(?:max|min)imum|medium|premium|sum|custom|bottom|atom|drum)$/i;
  function split(text) {
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      if (m[0] === '') { re.lastIndex++; continue; }
      parts.push(m[0]);
    }
  }
  var from = 0, w;
  while ((w = whole.exec(s)) !== null) {
    if (/^[A-Z]/.test(w[0]) && w.index > 0 && /[A-Z]/.test(s[w.index - 1])) { whole.lastIndex = w.index + 1; continue; }   // inside a longer acronym
    if (/[AIU]s$/.test(w[0]) && /[A-Z]/.test(s[whole.lastIndex] || '') && (!plurals.test(w[0]) || /[0-9]/.test(s[w.index - 1] || ''))) continue;
    if (/^[km]/.test(w[0]) && keeps.test((/[A-Z]?[a-z]*$/.exec(s.slice(from, w.index)) || [''])[0] + w[0].charAt(0))) { whole.lastIndex = w.index + 1; continue; }   // the word's own last letter
    split(s.slice(from, w.index)); parts.push(w[0]); from = w.index + w[0].length;
  }
  split(s.slice(from));
  if (parts.length < 2 || parts.join('') !== s) return s;
  var out = '';
  for (var i = 0; i < parts.length; i++) {
    var punct = /^[^A-Za-z0-9]+$/.test(parts[i]), prevPunct = i > 0 && /^[^A-Za-z0-9]+$/.test(parts[i - 1]);
    out += i === 0 || punct || prevPunct ? parts[i] : ' ' + parts[i];
  }
  return out.trim();
};
d3.llmThemeColors = function (options) {
  options = options || {};
  var pick = function (v, d) { return (typeof v === 'string' && v && v !== 'transparent') ? v : d; };
  var bg = pick(options.backgroundColor, pick(options.themeBg, '#ffffff'));
  var fg = pick(options.themeFg, '#252423');
  var hc = !!options.isHighContrast, highContrast = hc;
  var fallback = !(options.palette && options.palette.length);
  var pal = (options.palette && options.palette.length) ? options.palette.slice() : ['#4C78A8', '#e27500', '#54A24B', '#E45756', '#5a9f9a', '#B279A2', '#d3757f', '#9D755D'];
  var rgb = function (c) { var x = null; try { x = d3.rgb(c); } catch (e) { x = null; } return x && isFinite(x.r) ? x : d3.rgb(128, 128, 128); };
  var lum = function (c) {
    var r = rgb(c);
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r.r) + 0.7152 * f(r.g) + 0.0722 * f(r.b);
  };
  var contrast = function (a, b) { var x = lum(a) + 0.05, y = lum(b) + 0.05; return x > y ? x / y : y / x; };
  var legible = function (col, floor) {
    floor = floor || 3;
    var walk = function (step, plain) {
      var c = d3.lab(rgb(col)), i;
      var short = function () { return contrast(c.formatHex(), bg) < floor; };
      for (i = 0; i < 34 && short(); i++) c.l = Math.max(0, Math.min(100, c.l + step));
      for (i = 0; plain && i < 20 && short(); i++) { c.a *= 0.8; c.b *= 0.8; }
      return c.formatHex();
    };
    var step = lum(bg) > 0.18 ? -3 : 3;
    var tries = [[step, false], [-step, false], [step, true], [-step, true]], best = null;
    for (var k = 0; k < tries.length; k++) {
      var got = walk(tries[k][0], tries[k][1]);
      if (contrast(got, bg) >= floor) return got;
      if (best === null || contrast(got, bg) > contrast(best, bg)) best = got;
    }
    return best;
  };
  var good = hc ? pick(options.themeAccent, fg) : legible('#2e7d32');
  var bad = hc ? fg : legible('#c62828');
  var below = hc ? pick(options.themeAccent, fg) : legible(d3.interpolateRgb(bg, fg)(0.5));
  var slot = function (value, n) {
    var h = 2166136261, text = String(value);
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h % n;
  };
  var deltaE2000 = function (x, y) {
    var rad = Math.PI / 180, L1 = x.l, a1 = x.a, b1 = x.b, L2 = y.l, a2 = y.a, b2 = y.b;
    var C1 = Math.sqrt(a1 * a1 + b1 * b1), C2 = Math.sqrt(a2 * a2 + b2 * b2), Cm = (C1 + C2) / 2;
    var G = 0.5 * (1 - Math.sqrt(Math.pow(Cm, 7) / (Math.pow(Cm, 7) + Math.pow(25, 7))));
    var a1p = (1 + G) * a1, a2p = (1 + G) * a2;
    var C1p = Math.sqrt(a1p * a1p + b1 * b1), C2p = Math.sqrt(a2p * a2p + b2 * b2);
    var hp = function (bb, ap) { if (bb === 0 && ap === 0) return 0; var hh = Math.atan2(bb, ap) / rad; return hh < 0 ? hh + 360 : hh; };
    var h1p = hp(b1, a1p), h2p = hp(b2, a2p);
    var dLp = L2 - L1, dCp = C2p - C1p, dhp = 0;
    if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
    var dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
    var Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2, hm = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += (hm < 360 ? 360 : -360); hm /= 2; }
    var T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
    var dTh = 30 * Math.exp(-Math.pow((hm - 275) / 25, 2));
    var Rc = 2 * Math.sqrt(Math.pow(Cmp, 7) / (Math.pow(Cmp, 7) + Math.pow(25, 7)));
    var Sl = 1 + 0.015 * Math.pow(Lm - 50, 2) / Math.sqrt(20 + Math.pow(Lm - 50, 2)), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
    var Rt = -Math.sin(2 * dTh * rad) * Rc;
    var tl = dLp / Sl, tc = dCp / Sc, th = dHp / Sh;
    return Math.sqrt(tl * tl + tc * tc + th * th + Rt * tc * th);
  };
  var strong = function (col, from, strength, way, turn) {
    var h = d3.hcl(rgb(col)), hue = (isFinite(h.h) ? h.h : 0) + (turn || 0), own = isFinite(h.c) ? h.c : 0;
    var sat = d3.hsl(rgb(col)).s, plain = own < 4;   // white, grey and near-grey have no hue to strengthen
    var yellow = Math.max(0, Math.min(1, (40 - Math.abs(((hue % 360) + 360) % 360 - 92)) / 20));
    var gain = Math.max(0, Math.min(1, (own - 4) / (11 - 8 * yellow)));
    var most = own + (Math.max(own, 70) - own) * gain;
    var dir = way || (lum(bg) > 0.18 ? -1 : 1), L = from === undefined ? h.l : from, out = null;
    for (var i = 0; i < 101; i++) {
      var c = strength > 1 ? Math.max(own, 70 * Math.min(1, own / 4)) : most;
      out = d3.hcl(hue, c, L);
      while (c > 1 && (!out.displayable() || (!plain && c > own * (strength || 1) && d3.hsl(out).s > sat * (strength || 1) + 0.005))) { c -= 1; out = d3.hcl(hue, c, L); }
      if (contrast(out.formatHex(), bg) >= 3 || (dir < 0 ? L <= 0 : L >= 100)) break;
      L = Math.max(0, Math.min(100, L + dir));
    }
    return { hex: out.formatHex(), l: L, dir: dir };
  };
  var brand = null, brandOf = {};
  if (Array.isArray(options.brand) && options.brand.length) {
    var given = options.brand.map(function (c) { return rgb(c).formatHex(); });
    var placed = given.filter(function (c) { return contrast(c, bg) >= 3; }).map(function (c) { return d3.lab(c); });
    given.forEach(function (c) {
      if (brandOf[c]) return;
      if (contrast(c, bg) >= 3) { brandOf[c] = c; return; }
      var first = strong(c), best = first, bestGap = -1, pageL = d3.lab(rgb(bg)).l;
      var look = function (low, way, turn, strength) {
        for (var L = way === first.dir ? first.l : strong(c, pageL, strength, way).l; way < 0 ? L >= Math.min(low, first.l) : L <= 96; L += way * 2) {
          var s = strong(c, L, strength, way, turn), gap = Infinity;
          if (contrast(s.hex, bg) < 3) return false;
          for (var q = 0; q < placed.length; q++) gap = Math.min(gap, deltaE2000(d3.lab(s.hex), placed[q]));
          if (gap > bestGap) { best = s; bestGap = gap; }
          if (gap >= 8) return true;
        }
        return false;
      };
      look(40, first.dir, 0, 1) || look(40, first.dir, 0, 0.65) || [26, 8].some(function (low) {
        return [first.dir, -first.dir].some(function (way) {
          return [0, 8, -8].some(function (turn) {
            return look(low, way, turn, 1) || look(low, way, turn, 0.65);
          });
        });
      });
      if (bestGap < 5) [0, 8, -8].some(function (turn) { return look(26, first.dir, turn, 9) || look(26, -first.dir, turn, 9); });
      brandOf[c] = best.hex;
      placed.push(d3.lab(best.hex));
    });
    brand = given.map(function (c) { return brandOf[c]; });
    try { d3.__lchBrand = given.map(function (c, i) { return [c, brand[i]]; }).filter(function (p) { return p[0] === p[1] || deltaE2000(d3.lab(p[0]), d3.lab(p[1])) >= 3; }); } catch (e) { /* a frozen d3 */ }
    pal = brand.filter(function (c, i) { return brand.indexOf(c) === i; });
    fallback = false;
  }
  var brandLegible = function (c, floor) {
    var hx = rgb(c).formatHex(), got = brandOf[hx] || (contrast(hx, bg) >= 3 ? hx : strong(hx).hex);
    return contrast(got, bg) >= floor ? got : legible(got, floor);   // a word asks for more than a mark's 3
  };
  var order = null, pool = null, near = null, inUse = null;
  var brandLevels = function () {
    var edge = d3.lab(strong('#808080').hex).l, far = lum(bg) > 0.18 ? Math.max(12, edge - 34) : Math.min(92, edge + 34);
    return [0, 1, 2, 3].map(function (i) { return edge + (far - edge) * i / 3; });
  };
  var EXTRA_APART = 15, EXTRA_APART_CVD = 15, EXTRA_LEAST = 10, DEFAULT_SHARE = 0.5;
  var CVD = [[0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
             [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998]];
  var seenAs = function (c) {   // the colour as full sight, a deutan and a protan reader see it
    var x = rgb(c), li = [x.r, x.g, x.b].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var out = function (v) { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
    return [d3.lab(x)].concat(CVD.map(function (m) {
      return d3.lab(d3.rgb(out(m[0] * li[0] + m[1] * li[1] + m[2] * li[2]), out(m[3] * li[0] + m[4] * li[1] + m[5] * li[2]), out(m[6] * li[0] + m[7] * li[1] + m[8] * li[2])));
    }));
  };
  var stages = null;
  var brandStages = function () {
    var own = pal.map(function (c) { return d3.hcl(rgb(c)); });
    var chroma = function (h) { return isFinite(h.c) ? h.c : 0; };
    var mid = function (list) { var a = list.slice().sort(function (x, y) { return x - y; }), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    var hued = own.filter(function (h) { return chroma(h) >= 8; }), dark = lum(bg) <= 0.18;
    var usual = mid(own.map(chroma)), most = d3.max(own, chroma), usualL = mid(own.map(function (h) { return h.l; }));
    var edge = strong('#808080').l, far = dark ? 86 : 27, levels = [0, 1, 2, 3, 4, 5].map(function (i) { return edge + (far - edge) * i / 5; });
    var out = [];
    var stage = function (hues, ls, c, apart, limit, cvd) {
      var list = [], had = {};
      hues.forEach(function (h) {
        ls.forEach(function (L) {
          var q = d3.hcl(h, c, L);
          while (q.c > 1 && !q.displayable()) q.c -= 1;
          var hx = q.formatHex();
          if (had[hx] || contrast(hx, bg) < 3) return;
          had[hx] = 1;
          list.push({ hex: hx, seen: seenAs(hx) });
        });
      });
      out.push({ list: list, apart: apart, cvd: cvd || EXTRA_APART_CVD, left: limit || Infinity });
    };
    var circle = d3.range(0, 360, 20);
    if (!hued.length) {
      stage([0], levels, 0, EXTRA_APART, 2);
      ['#4C78A8', '#e27500', '#54A24B', '#E45756', '#5a9f9a', '#B279A2', '#d3757f', '#9D755D'].forEach(function (c) {
        var h = d3.hcl(c);
        stage([h.h], [h.l].concat(levels), h.c * DEFAULT_SHARE, EXTRA_APART, 1);
      });
      usual = most = 45 * DEFAULT_SHARE;   // nothing in a grey style is the loudest colour on the page
    } else {
      var hs = hued.map(function (h) { return h.h; }).sort(function (x, y) { return x - y; }), between = [];
      if (hs.length > 1) hs.forEach(function (h, i) {
        var gap = (i + 1 < hs.length ? hs[i + 1] : hs[0] + 360) - h;
        if (gap >= 20 && gap <= 120) [1 / 3, 1 / 2, 2 / 3].forEach(function (p) { between.push((h + gap * p) % 360); });
      });
      stage(between, [usualL, usualL - 8, usualL + 8], usual, EXTRA_APART);
      stage(hs, levels, usual, EXTRA_APART, hs.length === 1 ? 2 : 0);
      [30, 60, 90].forEach(function (off) {
        stage(hs.map(function (h) { return h + off; }).concat(hs.map(function (h) { return h - off + 360; })), [usualL].concat(levels), usual, EXTRA_APART);
      });
    }
    stage(circle, levels, usual, EXTRA_APART);
    stage(circle, levels, usual, EXTRA_APART, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_APART, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_LEAST, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_LEAST, 0, 1);
    return out;
  };
  var brandExtra = function (used) {
    if (!stages) stages = brandStages();
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s], best = null, gap = -1;
      if (st.left <= 0) continue;
      st.list.forEach(function (q) {
        if (!q.near) { q.near = [Infinity, Infinity, Infinity]; q.done = 0; }
        for (; q.done < used.length; q.done++) for (var v = 0; v < 3; v++) q.near[v] = Math.min(q.near[v], deltaE2000(q.seen[v], used[q.done][v]));
        var cvd = Math.min(q.near[1], q.near[2]);
        if (q.near[0] >= st.apart && cvd >= st.cvd && Math.min(q.near[0], cvd) > gap) { best = q; gap = Math.min(q.near[0], cvd); }
      });
      if (best) { st.left--; return best; }
    }
    return null;
  };
  if (!brand && !fallback && !hc) {
    var hexes = pal.map(function (c) { return rgb(c).formatHex(); }), moved = {};
    var used = hexes.filter(function (c) { return contrast(c, bg) >= 3; }).map(function (c) { var a = seenAs(c); return { was: a, now: a }; });
    hexes.filter(function (c, i) { return hexes.indexOf(c) === i && contrast(c, bg) < 3; }).sort(function (a, b) { return contrast(b, bg) - contrast(a, bg); }).forEach(function (c, i) {
      if (i >= 40) { moved[c] = legible(c); return; }
      var h = d3.hcl(c), way = lum(bg) > 0.18 ? -1 : 1, end = way < 0 ? 27 : 86, was = seenAs(c), best = -Infinity, got = null;
      if (!isFinite(h.h)) h.h = 0;
      if (!isFinite(h.c)) h.c = 0;
      for (var L = h.l; way < 0 ? L >= Math.min(end, h.l) : L <= Math.max(end, h.l); L += way) {
        var q = d3.hcl(h.h, h.c, L);
        while (q.c > 1 && !q.displayable()) q.c -= 1;
        var hx = q.formatHex();
        if (contrast(hx, bg) < 3) continue;
        var as = seenAs(hx), room = Infinity;   // how much of the distance it needs it has, 1 or more is enough
        for (var u = 0; u < used.length; u++) for (var v = 0; v < 3; v++) {
          var need = Math.min(v ? EXTRA_LEAST : EXTRA_APART, deltaE2000(was[v], used[u].was[v]));
          if (need > 0.5) room = Math.min(room, deltaE2000(as[v], used[u].now[v]) / need);
        }
        var worth = Math.min(room, 1) - deltaE2000(as[0], was[0]) / 70;
        if (worth > best) { best = worth; got = hx; }
      }
      moved[c] = got || legible(c);
      used.push({ was: was, now: seenAs(moved[c]) });
    });
    pal = pal.map(function (p, i) { return moved[hexes[i]] || p; });
  }
  var growOrder = function (count) {
    if (!order) {
      order = pal.map(function (c) { return rgb(c).formatHex(); });
      var taken = order.map(function (c) { return d3.lab(c); });
      var seenHex = {};
      order.forEach(function (c) { seenHex[c] = 1; });
      pool = [];
      inUse = order.map(seenAs);
      pal.forEach(function (c) {
        var h = d3.hcl(rgb(c));
        if (!isFinite(h.h)) h.h = 0;
        var chroma = Math.max(isFinite(h.c) ? h.c : 0, 35);
        (brand ? brandLevels() : highContrast || lum(bg) > 0.18 ? [h.l, 38, 52, 66] : [h.l, 52, 66, 80]).forEach(function (L) {
          for (var k = 1; k < 18; k++) {
            var cc = d3.hcl((h.h + k * 20) % 360, chroma, L);
            while (!cc.displayable() && cc.c > 20) cc.c -= 5;
            if (!cc.displayable()) continue;
            var hl = d3.hsl(cc).l;
            var hx = cc.formatHex();
            if ((!highContrast && contrast(hx, bg) < 3) || (!brand && !(hl > 0.15 && hl < 0.85))) continue;
            if (seenHex[hx]) continue;
            seenHex[hx] = 1;
            pool.push({ hex: hx, lab: d3.lab(hx) });
          }
        });
      });
      near = pool.map(function (q) {
        var m = Infinity;
        for (var t = 0; t < taken.length; t++) m = Math.min(m, deltaE2000(q.lab, taken[t]));
        return m;
      });
    }
    while (brand && order.length < count) {
      var made = brandExtra(inUse);
      if (!made) break;
      order.push(made.hex); inUse.push(made.seen);
      for (var r3 = 0; r3 < pool.length; r3++) near[r3] = Math.min(near[r3], deltaE2000(pool[r3].lab, made.seen[0]));
    }
    while (order.length < count && pool.length) {
      var best = 0;
      for (var q = 1; q < pool.length; q++) if (near[q] > near[best]) best = q;
      var picked = pool.splice(best, 1)[0];
      near.splice(best, 1);
      order.push(picked.hex); if (brand) inUse.push(seenAs(picked.hex));
      for (var r2 = 0; r2 < pool.length; r2++) near[r2] = Math.min(near[r2], deltaE2000(pool[r2].lab, picked.lab));
    }
    for (var round = 1; order.length < count && round < 40; round++) {
      for (var e = 0; e < pal.length && order.length < count; e++) {
        var hc = d3.hsl(pal[e]);
        if (!isFinite(hc.h)) hc.h = 0;
        var step = Math.ceil(round / 2) * 0.12 * (round % 2 ? 1 : -1);
        hc.l = Math.max(0.12, Math.min(0.88, hc.l + step));
        hc.h = (hc.h + round * 7) % 360;
        var cx = highContrast ? hc.formatHex() : legible(hc.formatHex());
        if (order.indexOf(cx) < 0) order.push(cx);
      }
    }
  };
  var extended = function (count) {
    if (pal.length >= count) return pal.slice();
    growOrder(count);
    return pal.slice().concat(order.slice(pal.length, count));
  };
  var memory = function () {
    var m = d3.__lchCategorySlots;
    if (!m || !Array.isArray(m.groups)) { m = { groups: [] }; try { d3.__lchCategorySlots = m; } catch (e) { /* a frozen d3: no memory */ } }
    return m;
  };
  var BAD = /\b(?:unhealthy|hazardous|critical|severe|poor|bad|worse|worst|fail|failed|failing|failure|error|danger|dangerous|unsafe|overdue|late|delayed|lost|churned|declined|rejected|denied|cancell?ed|defective|expired|blocked|breach(?:ed)?|fraud(?:ulent)?|unpaid|unfavou?rable|negative|at[ -]risk|high[ -]risk|past[ -]due|out[ -]of[ -]stock|off[ -]track|behind)\b/i;
  var GOOD = /\b(?:healthy|good|better|best|excellent|great|pass|passed|success|successful|safe|won|approved|paid|resolved|favou?rable|positive|low[ -]risk|on[ -]time|on[ -]track|in[ -]stock|ahead)\b/i;
  var stateOf = function (value) {
    var text = String(value).replace(/_/g, ' '), bad = BAD.test(text), good = GOOD.test(text);
    if (bad === good) return null;   // neither, or both ('Good to poor')
    return /\b(?:not|never|no longer)\b/i.test(text) ? (bad ? 'good' : 'bad') : (bad ? 'bad' : 'good');
  };
  var saysOtherwise = function (color, state) {
    var c = d3.hcl(rgb(color)), h = c.h;
    if (!(c.c > 20)) return false;
    return state === 'bad' ? h > 100 && h < 175 : c.c > 40 && (h < 42 || h > 350);
  };
  var categories = function (values) {
    var seen = {}, list = [];
    (values || []).forEach(function (v) { var k = v === null || v === undefined ? '' : String(v); if (!seen[k]) { seen[k] = 1; list.push(k); } });
    list.sort();
    var mem = memory(), group = null, best = 0;
    mem.groups.forEach(function (g) {
      var shared = 0;
      list.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(g.slots, k)) shared++; });
      if (shared > best) { best = shared; group = g; }
    });
    if (!group) {
      group = { slots: {}, used: {}, size: 0 };
      mem.groups.push(group);
      if (mem.groups.length > 32) mem.groups.shift();
    }
    var fresh = list.filter(function (k) { return !Object.prototype.hasOwnProperty.call(group.slots, k); });
    var total = group.size + fresh.length;
    var cols = extended(Math.max(list.length, total));
    var fitMemo = {};
    var fit = function (c) { if (!fallback || contrast(c, bg) >= 3) return c; return fitMemo[c] || (fitMemo[c] = legible(c)); };
    var n = cols.length;
    fresh.forEach(function (k) {
      if (group.size >= 2000) return;   // a category this long is not a palette's job: past it, a value is placed but not remembered
      var i = 0, says = stateOf(k), first = -1;
      while (group.used[i] && i < n) i++;
      if (says) {   // the slots tried run a little past the palette, so a set that fills it still finds one
        first = i;
        for (var tries = 0; tries < 12 && (group.used[i] || saysOtherwise(cols[i], says)); tries++) { i++; if (i >= cols.length) cols = extended(i + 1); }
        if (group.used[i] || !cols[i] || saysOtherwise(cols[i], says)) i = first;
      }
      group.used[i] = 1;
      group.slots[k] = i;
      group.size++;
    });
    var map = {};
    list.forEach(function (k) {
      var i = Object.prototype.hasOwnProperty.call(group.slots, k) ? group.slots[k] : slot(k, n);
      if (i >= cols.length) cols = extended(i + 1);
      map[k] = fit(cols[i % cols.length]);
    });
    return function (v) {
      var k = v === null || v === undefined ? '' : String(v);
      return map[k] || fit(cols[slot(k, n)]);
    };
  };
  var series = function (n, own) {
    var few = own && own.length >= n && !brand && (fallback || pal.length < n), list = (few ? own : extended(n)).slice(0, n);
    for (var k = 0, got = list.length; got && list.length < n; k++) list.push(list[k]);   // a page that holds fewer distinct colours: they repeat
    return list.map(function (c) { return hc || contrast(c, bg) >= 3 ? c : brand ? brandLegible(c, 3) : legible(c); });
  };
  var scaleEnd = function (own) {
    if (brand) return series(1)[0];
    var c = fallback ? own || pal[0] : options.palette[0];
    return hc || contrast(c, bg) >= 3 ? c : legible(c);
  };
  var accent = function (own) {
    var c = options.themeAccent;
    return !c ? scaleEnd(own) : hc || contrast(c, bg) >= 3 ? c : brand ? brandLegible(c, 3) : legible(c);
  };
  return { series: series, scaleEnd: scaleEnd, accent: accent, bg: bg, fg: fg, good: good, bad: bad, above: fg, below: below, categories: categories, legible: function (c, floor) { floor = floor > 0 ? +floor : 3; return brand ? brandLegible(c, floor) : legible(c, floor); }, contrast: contrast, palette: pal, brand: brand };
};
function render(container, data, options) {
  const TYPE_FLOOR = 10;   // the minimum readable type, px: every font size below is Math.max(TYPE_FLOOR, ...)
  if (typeof container.__lchExplainOff === 'function') container.__lchExplainOff();
  container.replaceChildren();
  var AXES = ["Revenue", "RevenueYoY", "TargetAttainment", "ReturnRate", "CSAT"];        // SELECTION ATTRIBUTES: the numeric measures that vary; plot two of them as x and y
  var ATTRIBUTES = [{"name":"Region","kind":"category"},{"name":"Revenue","kind":"measure"},{"name":"RevenueYoY","kind":"measure"},{"name":"TargetAttainment","kind":"measure"},{"name":"ReturnRate","kind":"measure"},{"name":"CSAT","kind":"measure"}];  // SELECTION ATTRIBUTES: [{ name, kind }] every field the panel compares - the WHOLE list goes to the helper
  var EXCLUDED = ["Country: a row key", "CountryCode: a row key"];    // SELECTION ATTRIBUTES: ["Customer: a row key", ...] fields that cannot be compared, printed in the zero state
  var X_NAME = 'Revenue';      // adapt: the AXES field the reader named for x, or '' for the first
  var Y_NAME = 'RevenueYoY';      // adapt: the AXES field the reader named for y, or '' for the next one
  var COLOR_BY = 'Region';    // adapt: the ATTRIBUTES category the reader asked to colour the dots by, 'none' when they asked for one colour, or '' for the default
  var W = options.width, H = options.height;
  var FS = Math.max(TYPE_FLOOR, Math.min(14, Math.min(W, H) / 38));
  var SUB_FS = Math.max(TYPE_FLOOR, FS * 0.9);
  var fg = options.themeFg || '#333';
  var bg = options.themeBg || options.backgroundColor || '#fff';
  var accent = d3.llmThemeColors(options).accent('#4C78A8');
  var loc = options.cultureCode || 'en-US';
  var svg = d3.select(container).append('svg').attr('width', W).attr('height', H);
  function emptyFrame(msg) {
    svg.append('rect').attr('x', 0.5).attr('y', 0.5).attr('width', W - 1).attr('height', H - 1)
      .attr('fill', 'none').attr('stroke', fg).attr('stroke-opacity', 0.25);
    svg.append('text').attr('x', W / 2).attr('y', H / 2).attr('text-anchor', 'middle')
      .attr('font-size', FS).attr('fill', fg).text(msg);
  }
  var columns = data.columns || [], rows = data.rows || [];
  var idx = function (n) { return columns.findIndex(function (c) { return c.name === n; }); };
  if (!AXES.length) AXES = columns.filter(function (c) { return c.isMeasure && c.name !== '__rowIdx__'; }).map(function (c) { return c.name; });
  if (!ATTRIBUTES.length) ATTRIBUTES = columns.filter(function (c) { return c.name !== '__rowIdx__'; }).map(function (c) { return { name: c.name, kind: c.isMeasure ? 'measure' : 'category' }; });
  var axisNames = AXES.filter(function (n) { return idx(n) >= 0; });
  var ONE_COLOR = '__one_color__';
  var uiBag = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var picks = uiBag.explainer && typeof uiBag.explainer === 'object' ? uiBag.explainer : {};
  var xName = d3.llmMenu.restore(picks.x, axisNames, axisNames.indexOf(X_NAME) >= 0 ? X_NAME : axisNames[0]);
  var yName = d3.llmMenu.restore(picks.y, axisNames.filter(function (n) { return n !== xName; }), null)
    || ((axisNames.indexOf(Y_NAME) >= 0 && Y_NAME !== xName) ? Y_NAME : axisNames.filter(function (n) { return n !== xName; })[0]);
  if (!xName || !yName) throw new Error('INVALID:selection explainer needs two numeric measures that vary.');
  if (!rows.length) { emptyFrame(options.noDataText || d3.llmText('d3.explainer.no_data', 'No data')); return; }
  var xi = idx(xName), yi = idx(yName);
  var pts = [];
  rows.forEach(function (r, i) {
    var px = r[xi] === null || r[xi] === '' ? NaN : +r[xi], py = r[yi] === null || r[yi] === '' ? NaN : +r[yi];
    if (isFinite(px) && isFinite(py)) pts.push({ x: px, y: py, i: i });
  });
  if (!pts.length) { emptyFrame(options.noDataText || d3.llmText('d3.explainer.no_data', 'No data')); return; }
  var few = pts.length < 2;
  var dropped = rows.length - pts.length;
  var dropNote = dropped > 0 ? d3.llmText('d3.explainer.rows_not_drawn', dropped === 1 ? '{count} row is not drawn: no value for {x} or {y}' : '{count} rows are not drawn: no value for {x} or {y}',
    { count: dropped, x: d3.llmDisplayName(xName), y: d3.llmDisplayName(yName) }, dropped) : '';
  var MAX_KEYS = 8;
  function levelName(v) { return v === null || v === undefined || String(v).trim() === '' ? '(blank)' : String(v).trim(); }
  function levelsOf(n) {
    var ci = idx(n), seen = {};
    if (ci < 0) return [];
    pts.forEach(function (p) { seen[levelName(rows[p.i][ci])] = 1; });
    return Object.keys(seen).sort(function (a, b) { return a === '(blank)' ? 1 : b === '(blank)' ? -1 : a.localeCompare(b, loc); });
  }
  var colorChoices = ATTRIBUTES.filter(function (a) { return a.kind === 'category'; }).map(function (a) { return a.name; })
    .filter(function (n) { var l = levelsOf(n).length; return l >= 2 && l <= MAX_KEYS; });
  var colorPick = d3.llmMenu.restore(picks.color, colorChoices.concat([ONE_COLOR]), null);
  var colorName = '', colorLevels = [];
  if (colorPick ? colorPick !== ONE_COLOR : COLOR_BY !== 'none') {
    var colorCands = colorPick ? [colorPick] : COLOR_BY ? [COLOR_BY] : ATTRIBUTES.filter(function (a) { return a.kind === 'category'; }).map(function (a) { return a.name; });
    for (var cc = 0; cc < colorCands.length && !colorName; cc++) {
      var lv = levelsOf(colorCands[cc]);
      if (lv.length >= 2 && lv.length <= MAX_KEYS) { colorName = colorCands[cc]; colorLevels = lv; }
    }
  }
  var colorCi = colorName ? idx(colorName) : -1;
  var blankFill = d3.interpolateRgb(bg, fg)(0.45);
  var levelKey = d3.llmThemeColors(options).categories(colorLevels);
  function levelColour(l) { return l === '(blank)' ? blankFill : levelKey(l); }
  function dotFill(p) { return colorCi < 0 ? accent : levelColour(levelName(rows[p.i][colorCi])); }
  var dotOpacity = colorCi < 0 ? 0.6 : 0.8;
  var selPaint = colorCi < 0 ? accent : fg;
  var FORMATS = {};
  columns.forEach(function (c) { if (c && typeof c.modelFormat === 'string' && c.modelFormat) FORMATS[c.name] = c.modelFormat; });
  var C = d3.llmContrast(data, { attributes: ATTRIBUTES, axes: [xName, yName], encoded: colorName ? { color: colorName } : undefined, culture: options.cultureCode, formats: FORMATS });
  var S = d3.llmSubgroups(data, { attributes: ATTRIBUTES, axes: [xName, yName], culture: options.cultureCode, formats: FORMATS, contrast: C });
  var lassoOpt = options.lasso && typeof options.lasso === 'object' ? options.lasso : null;
  var lassoState = !lassoOpt || lassoOpt.capable !== true ? 'unavailable'
    : lassoOpt.enabled === false ? 'off'
    : (+lassoOpt.rowCap > 0 && rows.length > +lassoOpt.rowCap) ? 'overcap' : 'live';
  var nf = new Intl.NumberFormat(loc);
  var tickF = new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 });
  var xF = C.format(xName) || function (v) { return tickF.format(v); };
  var yF = C.format(yName) || function (v) { return tickF.format(v); };
  function tickText(name, scale, count) {
    var f, d = 1, ticks = scale.ticks(count);
    var repeats = function (v, i) { return i > 0 && f(v) === f(ticks[i - 1]); };
    do { f = C.format(name, { notation: 'compact', maximumFractionDigits: d }) || function (v) { return tickF.format(v); }; } while (ticks.some(repeats) && ++d <= 8);
    return f;
  }
  function tw(s, fs) { return d3.llmTextRun(s, fs, 0.54); }   // an estimate: the layout is fixed before anything is drawn
  var PAD = Math.round(FS * 0.6);
  var side = W >= H * 1.2;
  var PW = side ? Math.max(FS * 16, Math.min(W * 0.4, FS * 28)) : W - 2 * PAD;
  var PH = side ? H - 2 * PAD : Math.max(FS * 13, Math.min(H * 0.46, FS * 22));
  var PX = side ? W - PAD - PW : PAD, PY = side ? PAD : H - PAD - PH;
  var RX = PAD, RY = PAD;
  var RW = side ? PX - 2 * PAD : W - 2 * PAD;
  var regionH = side ? H - 2 * PAD : PY - 2 * PAD;
  var STRIP = Math.max(24, FS * 2.4);
  var CLEAR_TXT = d3.llmText('d3.explainer.clear', 'clear');
  function pillTextW(t) { var pr = svg.append('text').attr('font-size', SUB_FS).attr('visibility', 'hidden').text(t), w = 0; try { w = pr.node().getComputedTextLength(); } catch (eW) { w = 0; } pr.remove(); return w > 0 ? w : String(t).length * SUB_FS * 0.6; }   // a pill measures its word: a translation is longer than the English
  var clearW = Math.max(20, FS * 3.6, pillTextW(CLEAR_TXT) + FS * 0.4), clearH = Math.max(20, FS * 1.9);
  var fieldWord = function (k, n) {
    return k === 'x' ? d3.llmText('d3.explainer.pick_x', 'X: {field}', { field: d3.llmDisplayName(n) })
      : k === 'y' ? d3.llmText('d3.explainer.pick_y', 'Y: {field}', { field: d3.llmDisplayName(n) })
      : n === ONE_COLOR ? d3.llmText('d3.explainer.one_color', 'One color')
      : d3.llmText('d3.explainer.pick_color', 'Color: {field}', { field: d3.llmDisplayName(n) });
  };
  var curColor = colorName || ONE_COLOR;
  var pickers = [{ k: 'x', cur: xName, values: axisNames }, { k: 'y', cur: yName, values: axisNames }];
  if (colorChoices.length) pickers.push({ k: 'color', cur: curColor, values: colorChoices.concat([ONE_COLOR]) });
  pickers.forEach(function (pk) { pk.items = pk.values.map(function (v) { return { value: v, text: fieldWord(pk.k, v) }; }); });
  var nf0 = new Intl.NumberFormat(loc);
  var segCfg = { container: container, options: options, key: 'mode',
    choices: [{ value: 'free', label: d3.llmText('d3.explainer.lasso', 'Lasso') }, { value: 'rect', label: d3.llmText('d3.explainer.rectangle', 'Rectangle') }], 'default': 'free',
    fontSize: FS, onChange: function (v) { container.setAttribute('data-lch-lasso-mode', v === 'rect' ? 'rect' : 'free'); } };
  var segW = lassoState === 'live' ? d3.llmSegmented.measure(segCfg).width : 0;
  var PICK_GAP = FS * 0.5, PICK_H = d3.llmMenu.geometry(SUB_FS).h;
  var natural = pickers.map(function (pk) { return d3.llmMenu.width(pk.items, Infinity, SUB_FS); });
  var threeW = natural.reduce(function (a, w) { return a + w; }, 0) + PICK_GAP * (natural.length - 1);
  var allPicks = [];
  pickers.forEach(function (pk) { pk.items.forEach(function (it) { allPicks.push({ value: pk.k + '|' + it.value, text: it.text, on: it.value === pk.cur }); }); });
  var foldNeed = Math.min(d3.llmMenu.width(allPicks, Infinity, SUB_FS), FS * 9);
  var countNeed = pillTextW(d3.llmText('d3.explainer.n_of_m_selected', '{count} of {total} selected', { count: nf0.format(rows.length), total: nf0.format(rows.length) }, rows.length)) + FS;
  var row1Left = RX + (segW ? segW + FS * 0.8 : 0), row1Room = RX + RW - row1Left - clearW - 8 - countNeed;
  var roomy = W >= 600 && H >= 480;
  var pickRow2 = !(threeW <= row1Room) && (roomy && threeW <= RW || foldNeed > row1Room);
  var pillRow2 = pickRow2 && RW < FS * 30;
  var pickLeft = pickRow2 ? RX : row1Left, pickRoom = pickRow2 ? RW - (pillRow2 ? clearW + 8 + countNeed : 0) : row1Room;
  var foldedNow = threeW > pickRoom;
  var foldW = Math.min(pickRoom, d3.llmMenu.width(allPicks, Infinity, SUB_FS));
  var pickRight = pickRow2 && !pillRow2 ? 0 : pickLeft + (foldedNow ? foldW : threeW);   // the count's room starts past it (countRoom)
  var STRIP2 = pickRow2 ? PICK_H + FS * 0.9 : 0;   // the y-axis's top tick label rises half a line above the plot
  var pickY = pickRow2 ? RY + STRIP + FS * 0.2 : RY + STRIP / 2 - PICK_H / 2;
  var pillY = pillRow2 ? pickY + PICK_H / 2 : RY + STRIP / 2;   // the middle of the count and the clear pill
  function spread(ext) { if (ext[0] !== ext[1]) return ext; var d = Math.abs(ext[0]) * 0.1 || 1; return [ext[0] - d, ext[1] + d]; }
  var x = d3.scaleLinear().domain(spread(d3.extent(pts, function (p) { return p.x; }))).nice();
  var y = d3.scaleLinear().domain(spread(d3.extent(pts, function (p) { return p.y; }))).nice();
  var xTick = tickText(xName, x, Math.max(6, Math.round(W / 90))), yTick = tickText(yName, y, 6);
  var tickW = function (s, f) { return d3.max(s.ticks(6), function (v) { return f(v).length; }) * FS * 0.6; };
  var TICK_BAND = 9 + FS * 1.1;
  var KEY_ROW = SUB_FS * 1.45, KEY_GAP = FS * 0.9, SW = SUB_FS * 0.85, MAX_KEY_ROWS = 2;
  function keyLabelW(s) {
    var str = String(s == null ? '' : s), t = svg.append('text').attr('font-size', Math.max(TYPE_FLOOR, SUB_FS)).attr('visibility', 'hidden').text(str);
    var n = t.node(), m = 0;
    try { m = n && n.getComputedTextLength ? n.getComputedTextLength() : 0; } catch (e) { m = 0; }
    t.remove();
    return m > 0 ? m : str.length * SUB_FS * 0.6;
  }
  function keyNamed(nameRoom) {
    var s = svg.append('svg').attr('opacity', 0), all = true;   // not visibility: the fitter compares no hidden labels
    colorLevels.map(function (l) { return line(s, 0, 0, l, SUB_FS, Math.max(FS, nameRoom), {}); })
      .forEach(function (t) { var c = t.node().firstChild; if (!c || c.nodeType !== 3 || !c.nodeValue) all = false; });   // a <title> is no name
    s.remove();
    return all;
  }
  function keyPlan(room) {
    if (!colorLevels.length) return { rows: 0, items: [] };
    var name = d3.llmDisplayName(colorName), nameW = Math.min(room, Math.ceil(keyLabelW(name)) + 1);
    var flow = function (x0, r0) {
      var items = [], r = r0, cx = x0;
      colorLevels.forEach(function (l) {
        var w = SW + FS * 0.4 + Math.ceil(keyLabelW(l)) + 1;   // MEASURED: an estimate cost PG and SG their names
        if (cx > 0 && cx + w > room) { r++; cx = 0; }
        items.push({ level: l, row: r, x: cx, w: Math.min(w, room) });
        cx += w + KEY_GAP;
      });
      return { rows: r + 1, items: items, name: name, nameW: nameW };
    };
    var led = flow(nameW + KEY_GAP, 0), own = flow(0, 1);
    if (led.rows <= MAX_KEY_ROWS && led.rows < own.rows) return led;
    if (own.rows - 1 <= MAX_KEY_ROWS) return own;
    var perRow = Math.ceil(colorLevels.length / MAX_KEY_ROWS);
    while (perRow > 1 && !keyNamed(room / perRow - KEY_GAP - SW - FS * 0.4)) perRow--;
    var cell = room / perRow;
    return { rows: 1 + Math.ceil(colorLevels.length / perRow), name: name, nameW: nameW, items: colorLevels.map(function (l, j) {
      return { level: l, row: 1 + Math.floor(j / perRow), x: (j % perRow) * cell, w: cell - KEY_GAP };
    }) };
  }
  var keyLay = keyPlan(RW);
  var KEY_BAND = keyLay.rows ? FS * 0.4 + keyLay.rows * KEY_ROW : 0;
  var ml = Math.round(FS * 1.5 + tickW(y, yTick) + 9), mr = Math.round(Math.max(FS, tickW(x, xTick) / 2)), mt = Math.round(STRIP + STRIP2 + FS * 0.4);
  var DROP_BAND = dropNote ? SUB_FS * 1.5 : 0;
  var mb = Math.ceil(TICK_BAND + FS * 1.5 + KEY_BAND + DROP_BAND);
  var PLOT_MIN = Math.max(40, FS * 4), keyMore = Math.max(0, keyLay.rows - 1 - MAX_KEY_ROWS);
  if (!side) {
    var still = lassoState === 'unavailable' || few;
    var panelMin = still ? 2 * PAD + FS * (0.6 + 1.3 * Math.ceil(tw(zeroMessage(), FS) * 1.1 / (PW - 2 * PAD))) : FS * 13;
    var want = Math.max(still && keyMore ? FS * 8 : PLOT_MIN, regionH - mt - mb + keyMore * KEY_ROW);
    var lack = Math.min(want + mt + mb - regionH, PH - panelMin);
    if (lack > 0) { PH -= lack; PY += lack; regionH += lack; }
  }
  while (keyMore > 0 && mt + mb + PLOT_MIN > regionH) { keyMore--; keyLay.rows--; KEY_BAND -= KEY_ROW; mb = Math.ceil(TICK_BAND + FS * 1.5 + KEY_BAND + DROP_BAND); }
  var keyShown = keyLay.items.filter(function (it) { return it.row < keyLay.rows; }).length, keyFold = keyLay.items.length - keyShown;
  if (keyFold) { keyFold++; keyShown--; }   // the last place left says how many levels the key left out
  var pw = Math.max(40, RW - ml - mr), ph = Math.max(40, regionH - mt - mb);
  x.range([0, pw]);
  y.range([ph, 0]);
  var Y_TICKS = 5, yt;   // a short plot has fewer ticks, so their numbers stay 4 px apart
  while (Y_TICKS > 1 && (yt = y.ticks(Y_TICKS)).length > 2 && Math.abs(y(yt[0]) - y(yt[1])) < FS + 4) Y_TICKS--;
  var origin = 'translate(' + (RX + ml) + ',' + (RY + mt) + ')';
  var plot = svg.append('g').attr('class', 'lch-plot').attr('transform', origin);
  plot.append('rect').attr('class', 'lch-plot-area').attr('width', pw).attr('height', ph).attr('fill', 'none');
  x.ticks(Math.max(2, Math.round(pw / 90))).forEach(function (v) {
    plot.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', ph).attr('stroke', fg).attr('stroke-opacity', 0.1);
  });
  y.ticks(Y_TICKS).forEach(function (v) {
    plot.append('line').attr('x1', 0).attr('x2', pw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', fg).attr('stroke-opacity', 0.1);
  });
  var medG = plot.append('g').attr('class', 'lch-medians');
  function axisStat(nm) { return (C.axisStats || []).filter(function (s) { return s.axis === nm; })[0] || null; }
  var medX = axisStat(xName), medY = axisStat(yName);
  if (!few && medX && isFinite(medX.median)) medG.append('line').attr('class', 'lch-median-all lch-median-x').attr('x1', x(medX.median)).attr('x2', x(medX.median))
    .attr('y1', 0).attr('y2', ph).attr('stroke', fg).attr('stroke-opacity', 0.45).attr('stroke-dasharray', '4,3')
    .append('title').text(d3.llmText('d3.explainer.median_of', 'median of {field}', { field: d3.llmDisplayName(xName) }));
  if (!few && medY && isFinite(medY.median)) medG.append('line').attr('class', 'lch-median-all lch-median-y').attr('x1', 0).attr('x2', pw)
    .attr('y1', y(medY.median)).attr('y2', y(medY.median)).attr('stroke', fg).attr('stroke-opacity', 0.45).attr('stroke-dasharray', '4,3')
    .append('title').text(d3.llmText('d3.explainer.median_of', 'median of {field}', { field: d3.llmDisplayName(yName) }));
  var CROSS = Math.max(8, FS * 1.1);   // arms long enough to show past the dots of a dense group
  var selCross = medG.append('g').attr('class', 'lch-median-sel').attr('display', 'none');
  [[-CROSS, 0, CROSS, 0], [0, -CROSS, 0, CROSS]].forEach(function (c) {
    selCross.append('line').attr('class', 'lch-median-sel-halo').attr('x1', c[0]).attr('y1', c[1]).attr('x2', c[2]).attr('y2', c[3]).attr('stroke', bg).attr('stroke-width', 5);
  });
  [[-CROSS, 0, CROSS, 0], [0, -CROSS, 0, CROSS]].forEach(function (c) {
    selCross.append('line').attr('x1', c[0]).attr('y1', c[1]).attr('x2', c[2]).attr('y2', c[3]).attr('stroke', selPaint).attr('stroke-width', 2.5);
  });
  var R = Math.max(2, Math.min(5, Math.sqrt(pw * ph / pts.length) / 3.2));
  var marks = plot.selectAll('circle.lch-dot').data(pts).join('circle')
    .attr('class', 'lch-dot d3-mark')
    .attr('data-row-idx', function (p) { return String(p.i); })
    .attr('cx', function (p) { return x(p.x); }).attr('cy', function (p) { return y(p.y); })
    .attr('r', R).attr('fill', dotFill).attr('fill-opacity', dotOpacity).attr('stroke', dotFill).attr('stroke-width', 0.75)
    .style('cursor', 'pointer');
  container.__lchLassoAxes = {
    toData: function (p) { return [x.invert(p[0]), y.invert(p[1])]; },
    toScreen: function (p) { return [x(p[0]), y(p[1])]; },
  };
  var axes = svg.append('g').attr('class', 'lch-axes').attr('transform', origin);
  axes.append('g').call(d3.axisLeft(y).ticks(Y_TICKS).tickSize(0).tickPadding(4).tickFormat(function (v) { return yTick(v); }))
    .call(function (s) { s.select('.domain').attr('stroke', fg).attr('stroke-opacity', 0.35); })
    .selectAll('text').attr('fill', fg).attr('font-size', FS);
  axes.append('g').attr('transform', 'translate(0,' + ph + ')')
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.round(pw / 90))).tickSize(4).tickFormat(function (v) { return xTick(v); }))
    .call(function (s) { s.select('.domain').attr('stroke', fg).attr('stroke-opacity', 0.35); })
    .selectAll('text').attr('fill', fg).attr('font-size', FS);
  function strength(g, o) {
    var lit = g.node().closest('.lch-explain-row-active, .lch-explain-headline-active');
    return d3.llmFade(fg, lit ? d3.interpolateRgb(bg, accent)(0.12) : bg, { opacity: d3.llmFade.text(fg, options, o.dim ? 0.65 : 0.92) });
  }
  function line(g, tx, ty, str, fs, room, o) {
    var fsz = Math.max(TYPE_FLOOR, fs);
    o = o || {};
    var t = g.append('text').attr('x', tx).attr('y', ty).attr('font-size', fsz).attr('fill', fg)
      .attr('fill-opacity', strength(g, o)).attr('text-anchor', o.anchor || 'start');
    if (o.cls) t.attr('class', o.cls);
    if (o.bold) t.attr('font-weight', 600);
    if (o.italic) t.attr('font-style', 'italic');
    var says = /^lch-explain/.test(o.cls) ? d3.llmWrapLines(svg, str, o.bold ? room * 0.93 : room, fsz, 1, true)[0] || '' : str;
    t.text(says);
    if (says === str) d3.llmFitLabel(t, room, { pad: 0, text: str });
    if (t.text() !== str) t.append('title').text(str);
    return t;
  }
  function numLine(g, tx, ty, str, fs, room, o) {
    var fsz = Math.max(TYPE_FLOOR, fs);
    o = o || {};
    var t = g.append('text').attr('x', tx).attr('y', ty).attr('font-size', fsz).attr('fill', fg)
      .attr('fill-opacity', strength(g, o)).attr('text-anchor', o.anchor || 'start');
    if (o.cls) t.attr('class', o.cls);
    t.text(str);
    d3.llmFitLabel(t, room, { pad: 0, text: str, overflow: 'drop' });
    return t;
  }
  function wrap(text, room, fs, maxLines) { return d3.llmWrapLines(svg, text, room, Math.max(TYPE_FLOOR, fs), maxLines); }
  line(svg.append('g').attr('class', 'lch-axis-title'), RX + ml + pw / 2, RY + mt + ph + TICK_BAND + FS * 1.0, d3.llmDisplayName(xName), FS, pw, { anchor: 'middle', dim: true });
  if (dropNote) line(svg.append('g').attr('class', 'lch-drop-note'), RX + ml, RY + mt + ph + TICK_BAND + FS * 1.5 + KEY_BAND + SUB_FS * 1.1, dropNote, SUB_FS, pw, { dim: true });
  var yTitle = svg.append('g').attr('class', 'lch-axis-title').attr('transform', 'rotate(-90)');
  line(yTitle, -(RY + mt + ph / 2), RX + FS * 0.9, d3.llmDisplayName(yName), FS, ph, { anchor: 'middle', dim: true });
  if (keyLay.rows) {
    var keyG = svg.append('g').attr('class', 'lch-legend').attr('data-field', colorName);
    var keyTop = RY + mt + ph + TICK_BAND + FS * 1.5 + FS * 0.4;
    if (keyLay.name) line(keyG, RX, keyTop + KEY_ROW / 2 + SUB_FS * 0.35, keyLay.name, SUB_FS, keyLay.nameW, { cls: 'lch-legend-title', dim: true });
    keyLay.items.forEach(function (it) {
      var cy = keyTop + it.row * KEY_ROW + KEY_ROW / 2, ix = RX + it.x;
      var levelRows = pts.filter(function (p) { return levelName(rows[p.i][colorCi]) === it.level; }).map(function (p) { return p.i; });
      var ig = keyG.append('g').attr('class', 'lch-legend-item d3-legend-mark').attr('data-level', it.level)
        .attr('data-row-idx', levelRows.join(',')).style('cursor', 'pointer');
      ig.append('rect').attr('class', 'lch-legend-swatch').attr('x', ix).attr('y', cy - SW / 2).attr('width', SW).attr('height', SW).attr('rx', 2)
        .attr('fill', levelColour(it.level)).attr('fill-opacity', dotOpacity);
      line(ig, ix + SW + FS * 0.4, cy + SUB_FS * 0.35, it.level, SUB_FS, Math.max(FS, it.w - SW - FS * 0.4), { cls: 'lch-legend-label' });
      ig.append('rect').attr('class', 'lch-legend-hit').attr('x', ix).attr('y', cy - KEY_ROW / 2).attr('width', it.w).attr('height', KEY_ROW)
        .attr('fill', 'transparent');
    });
    if (keyFold) {      // the levels left out were fitted with the rest, so no name drawn could stand for one of them
      var spot = keyLay.items[keyShown], gone = keyLay.items.slice(keyShown).map(function (it) { return it.level; });
      keyG.selectAll('g.lch-legend-item').filter(function (d, i) { return i >= keyShown; }).remove();
      line(keyG, RX + spot.x, keyTop + spot.row * KEY_ROW + KEY_ROW / 2 + SUB_FS * 0.35, d3.llmText('d3.worldbubbles.more', '+{n} more', { n: keyFold }, keyFold), SUB_FS, spot.w, { cls: 'lch-legend-more', dim: true })
        .append('title').text(gone.join(', '));
    }
  }
  var strip = svg.append('g').attr('class', 'lch-strip');
  var seg = null;
  if (lassoState === 'live') {
    seg = d3.llmSegmented(svg, Object.assign({ x: RX, y: RY + STRIP / 2 }, segCfg));
  }
  var countText = strip.append('text').attr('class', 'lch-count').attr('text-anchor', 'end')
    .attr('x', RX + RW).attr('y', pillY + FS * 0.35).attr('font-size', SUB_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.85));
  function countRoom() { return Math.max(FS * 4, RX + RW - Math.max(seg && !pillRow2 ? seg.bounds().right : RX, pickRight) - clearW - 8 - FS); }
  var clearPill = strip.append('g').attr('class', 'lch-clear lch-control').attr('cursor', 'pointer').attr('display', 'none')
    .on('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
  d3.llmFade.outline(d3.llmFade.crisp(clearPill.append('rect').attr('class', 'lch-clear-hit'), 0, 0, clearW, clearH), fg, options).attr('rx', 3);
  clearPill.append('text').attr('x', clearW / 2).attr('y', clearH / 2 + SUB_FS * 0.35).attr('text-anchor', 'middle')
    .attr('font-size', SUB_FS).attr('fill', fg).text(CLEAR_TXT);
  if (clearH < 24) clearPill.append('rect').attr('class', 'llm-press').attr('y', (clearH - 24) / 2).attr('width', clearW).attr('height', 24).attr('fill', 'transparent');
  var panel = svg.append('g').attr('class', 'lch-explain').attr('transform', 'translate(' + PX + ',' + PY + ')');
  var active = null;     // the finding whose matching dots are lit: { field, level, kind }, or { rule: true } for the headline
  var expanded = {};     // finding key -> its other levels are shown
  var picked = 0;        // how many dots the last event enclosed
  var ruleRes = null;    // S.explain's answer for the last selection (null before one)
  var tableOn = false;   // the panel shows every measure side by side (the helper's measureTable) instead of the findings
  function key(f) { return f.field + '|' + (f.level || ''); }
  function levelOf(r, ci) { var v = r[ci]; return v === null || v === undefined ? '' : String(v).trim(); }
  var ramp = [0.3, 0.65, 1].map(function (t) { return d3.interpolateRgb(bg, accent)(t); });
  function applyHit() {
    marks.classed('lch-explain-hit', false).classed('lch-explain-ramp', false)
      .attr('fill', dotFill).attr('fill-opacity', dotOpacity).attr('stroke', dotFill).attr('stroke-width', 0.75);
    if (!active) return;
    if (active.rule) {        // the headline lights every dot its rule covers, selected or not
      var on = {};
      (ruleRes && ruleRes.rows ? ruleRes.rows : []).forEach(function (i) { on[i] = true; });
      marks.filter(function (p) { return on[p.i] === true; })
        .classed('lch-explain-hit', true).attr('stroke', fg).attr('stroke-width', Math.max(1.5, R * 0.5)).attr('fill-opacity', 0.95);
      return;
    }
    var ci = idx(active.field);
    if (ci >= 0) {            // a field the data no longer carries lights nothing (the line stays, the dots keep their paint)
      if (active.kind === 'category') {
        var want = active.level === '(blank)' ? '' : active.level;
        marks.filter(function (p) { return levelOf(rows[p.i], ci) === want; })
          .classed('lch-explain-hit', true).attr('stroke', fg).attr('stroke-width', Math.max(1.5, R * 0.5)).attr('fill-opacity', 0.95);
      } else {
        var vals = [];
        pts.forEach(function (p) { var v = rows[p.i][ci] === null || rows[p.i][ci] === '' ? NaN : +rows[p.i][ci]; if (isFinite(v)) vals.push(v); });
        if (vals.length >= 3) {   // a quantile ramp needs three values to mean anything
          var q = d3.scaleQuantile().domain(vals).range(ramp);
          marks.each(function (p) {
            var v = rows[p.i][ci] === null || rows[p.i][ci] === '' ? NaN : +rows[p.i][ci];
            if (isFinite(v)) d3.select(this).classed('lch-explain-ramp', true).attr('fill', q(v)).attr('fill-opacity', 0.9);
          });
        }
      }
    }
  }
  function zeroMessage() {
    if (lassoState === 'unavailable') return d3.llmText('d3.explainer.lasso_unavailable', 'The lasso is not available in this host, so there is nothing to draw around.');
    if (lassoState === 'overcap') return d3.llmText('d3.explainer.lasso_overcap', 'Lasso selection is off above {cap} rows ({count} here). Filter the rows to a smaller set to use it.', { cap: nf.format(+lassoOpt.rowCap), count: nf.format(rows.length) }, rows.length);
    return C.zero({ lassoOff: lassoState === 'off' }).text;
  }
  function leftOut() {
    var out = EXCLUDED.slice();
    C.excluded.forEach(function (e) { if (e.reason !== 'axis' && out.indexOf(e.text) < 0) out.push(e.text); });
    return out;
  }
  function glyph(g, f, gx, gy, gw) {
    var bh = Math.max(3, FS * 0.3), restFill = fg;
    if (f.kind === 'category') {
      g.append('line').attr('x1', gx).attr('x2', gx + gw).attr('y1', gy + bh).attr('y2', gy + bh).attr('stroke', fg).attr('stroke-opacity', 0.12);
      g.append('rect').attr('class', 'lch-explain-bar-sel').attr('x', gx).attr('y', gy - bh / 2).attr('width', Math.max(1, gw * f.shareSel)).attr('height', bh).attr('fill', selPaint);
      g.append('rect').attr('class', 'lch-explain-bar-rest').attr('x', gx).attr('y', gy + bh / 2 + 1).attr('width', Math.max(1, gw * f.shareRest)).attr('height', bh).attr('fill', restFill).attr('fill-opacity', 0.45);
    } else if (f.max > f.min) {
      var s = d3.scaleLinear().domain([f.min, f.max]).range([gx, gx + gw]).clamp(true);
      [[f.q1Sel, f.medianSel, f.q3Sel, selPaint, 1, 'sel'], [f.q1Rest, f.medianRest, f.q3Rest, restFill, 0.45, 'rest']].forEach(function (d, k) {
        var cy = gy + k * (bh + 2);
        g.append('line').attr('class', 'lch-explain-iqr-' + d[5]).attr('x1', s(d[0])).attr('x2', s(d[2])).attr('y1', cy).attr('y2', cy)
          .attr('stroke', d[3]).attr('stroke-opacity', d[4]).attr('stroke-width', bh);
        g.append('line').attr('class', 'lch-explain-median-' + d[5]).attr('x1', s(d[1])).attr('x2', s(d[1])).attr('y1', cy - bh).attr('y2', cy + bh)
          .attr('stroke', d[3]).attr('stroke-opacity', Math.min(1, d[4] + 0.3)).attr('stroke-width', 1.5);
      });
    }
  }
  function foldTop(n) { return PH - PAD * 0.5 - 4 - SUB_FS * (0.25 + 1.25 * n); }   // where a block of n lines starts
  function foldLines(notes, from) {   // the lines the notes take of the ones free under `from`, one at the least
    var room = PW - 2 * PAD, more = d3.llmText('d3.flipcards.more', '+{count} more', { count: 8 }, 8).replace(/\s/g, '_') + '__', n = 1, sum = 0, used = 1;
    while (foldTop(n + 1) >= from && n < 40) n++;
    for (var i = 0; i < notes.length; i++) {   // whole notes, the last one with the button behind it
      var last = i === notes.length - 1, need = sum + wrap(notes[i] + (last ? '' : ' ' + more), room, SUB_FS).length;
      if (need <= n) used = need;
      sum += wrap(notes[i], room, SUB_FS).length;
    }
    return used;
  }
  function foldNotes(notes, n) {
    if (notes.length) d3.llmFoldNotes(panel, { container: container, notes: notes, width: PW - 2 * PAD, room: PH, frame: H, lines: n, fontSize: SUB_FS, fill: fg, background: bg }).draw(PAD, foldTop(n));
  }
  function paint(res) {
    panel.selectAll('*').remove();
    svg.selectAll('.lch-notes-all').remove();   // an opened list lies on the chart itself, above the panel
    panel.attr('data-state', res.state);
    panel.append('rect').attr('class', 'lch-explain-frame').attr('width', PW).attr('height', PH).attr('rx', 3)
      .attr('fill', 'none').attr('stroke', fg).attr('stroke-opacity', 0.25);
    var tx = PAD, room = PW - 2 * PAD, ty = PAD + FS;
    function block(text, fs, maxLines, o) {
      wrap(text, o && o.bold ? room * 0.93 : room, fs, maxLines).forEach(function (ln) { line(panel, tx, ty, ln, fs, room, o); ty += fs * 1.3; });   // bold letters are wider
    }
    var echoRoom = 0;   // what the line on a field that tracks an axis takes under them
    function describedBlock(limit) {
      limit -= echoRoom;
      var items = (res.ranges || []).map(function (r) { return r.text; }).concat((res.described || []).map(function (d) { return d.text; }));
      if (res.describedText) items.push(res.describedText);
      if (items.length > 0 && ty + FS * 0.4 + SUB_FS <= limit) {
        ty += FS * 0.4;
        line(panel, tx, ty, res.describedTitle, SUB_FS, room, { cls: 'lch-explain-described-title', dim: true, bold: true });
        ty += SUB_FS * 1.3;
        for (var di = 0; di < items.length; di++) {
          var dl = wrap(items[di], room, SUB_FS, 2);
          if (ty + (dl.length - 1) * SUB_FS * 1.3 > limit) break;
          dl.forEach(function (ln) { line(panel, tx, ty, ln, SUB_FS, room, { cls: 'lch-explain-described', dim: true }); ty += SUB_FS * 1.3; });
        }
      }
    }
    if (res.state === 'found' || res.state === 'nothing') block(res.headline || res.title, FS, 3, { cls: 'lch-explain-title', bold: true });
    var footWords = res.method || res.footer, footLines = footWords ? wrap(footWords, room, SUB_FS, 3) : [];
    var tableRows = (res.state === 'found' || res.state === 'nothing') && res.measureTable ? res.measureTable : [];
    var TOGGLE_H = tableRows.length ? SUB_FS * 1.6 : 0;
    function tableToggle(y) {
      if (tableRows.length) {   // no table, no control
        var label = tableOn ? d3.llmText('d3.explainer.back_to_findings', 'Back to the findings')
          : d3.llmText('d3.explainer.all_measures', 'All measures ({count})', { count: nf.format(tableRows.length) }, tableRows.length);
        var tg = panel.append('g').attr('class', 'lch-explain-table-toggle lch-control').attr('cursor', 'pointer')
          .on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); tableOn = !tableOn; paint(res); });
        var tgw = Math.min(room, tw(label, SUB_FS) + FS);
        tg.append('rect').attr('class', 'lch-explain-table-toggle-hit').attr('x', tx + room - tgw).attr('y', y - SUB_FS * 1.05)
          .attr('width', tgw).attr('height', SUB_FS * 1.5).attr('fill', 'transparent');
        line(tg, tx + room, y, label, SUB_FS, room, { anchor: 'end', cls: 'lch-explain-table-toggle-label' });
      }
    }
    var footTop = PH - PAD - (footLines.length - 1) * SUB_FS * 1.3;   // baseline of the first method line
    if (tableOn && tableRows.length) {
      var bhT = Math.max(3, FS * 0.3), tgY = footTop - SUB_FS * 1.5;
      ty += FS * 0.2;
      var tall = tableRows.map(function (t) { return (wrap(t.text, room, SUB_FS, 2).length - 1) * SUB_FS * 1.3 + SUB_FS * 0.6 + 3 * bhT + FS * 0.6; });
      var rowsAbove = function (limit) { var y = ty, n = 0; while (n < tall.length && y + tall[n] <= limit) { y += tall[n] + SUB_FS; n++; } return n; };
      var shownT = rowsAbove(tgY - SUB_FS * 1.3), shortT = rowsAbove(foldTop(1) - SUB_FS * 1.8), foldT = null, linesT = 0;
      if (shownT < tableRows.length && (shortT > shownT || !shownT)) {   // too short: the measures left out go to the notes, before the method
        shownT = shortT;
        foldT = tableRows.slice(shownT).map(function (t) { return t.text; }).concat(footWords || []);
        for (linesT = foldLines(foldT, 0); linesT > 1 && (rowsAbove(foldTop(linesT) - SUB_FS * 1.8) < shownT || foldTop(linesT) - SUB_FS * 1.8 < ty - FS * 1.3); linesT--);
        tgY = foldTop(linesT) - SUB_FS * 0.5;
      }
      tableToggle(tgY);
      tableRows.slice(0, shownT).forEach(function (t) {
        var tl = wrap(t.text, room, SUB_FS, 2);
        var trg = panel.append('g').attr('class', 'lch-explain-table-row').attr('data-field', t.field).attr('data-role', t.role);
        tl.forEach(function (ln, i) { line(trg, tx, ty + i * SUB_FS * 1.3, ln, SUB_FS, room, { cls: 'lch-explain-table-text', dim: t.role !== 'tested' }); });
        var gyT = ty + (tl.length - 1) * SUB_FS * 1.3 + SUB_FS * 0.6 + bhT;
        glyph(trg, { kind: 'measure', min: t.min, max: t.max, q1Sel: t.q1Sel, medianSel: t.medianSel, q3Sel: t.q3Sel, q1Rest: t.q1Rest, medianRest: t.medianRest, q3Rest: t.q3Rest }, tx, gyT, room);
        ty = gyT + 2 * bhT + FS * 0.6 + SUB_FS;
      });
      if (foldT) { foldNotes(foldT, linesT); return; }
      if (shownT < tableRows.length) numLine(panel, tx, Math.min(ty, tgY - SUB_FS * 1.1), d3.llmText('d3.explainer.more_fields', tableRows.length - shownT === 1 ? '+{count} more field' : '+{count} more fields', { count: nf.format(tableRows.length - shownT) }, tableRows.length - shownT), SUB_FS, room, { cls: 'lch-explain-hidden', dim: true });
      footLines.forEach(function (ln, i) { line(panel, tx, footTop + i * SUB_FS * 1.3, ln, SUB_FS, room, { cls: 'lch-explain-footer', dim: true }); });
      return;
    }
    var ruled = (res.state === 'found' || res.state === 'nothing') && !!ruleRes && ruleRes.state === 'found' && !ruleRes.repeats;
    var ruleBars = ruled;
    if (ruled) {
      var ruleOn = !!active && active.rule === true;
      var rLines = wrap(ruleRes.text, room, FS, 3), rTop = ty - FS * 0.6, rH = rLines.length * FS * 1.3 + FS * 1.7;
      if (rTop + rH > foldTop(1) - (res.state === 'found' ? SUB_FS * 1.6 : 0)) { rH -= FS * 1.3; ruleBars = false; }
      var hg = panel.append('g').attr('class', 'lch-explain-headline lch-control' + (ruleOn ? ' lch-explain-headline-active' : ''))
        .attr('data-rule', ruleRes.rule.text).attr('cursor', 'pointer')
        .on('click', function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          active = ruleOn ? null : { rule: true };
          applyHit();
          paint(res);
        });
      hg.append('rect').attr('class', 'lch-explain-headline-hit').attr('x', 2).attr('y', rTop).attr('width', PW - 4).attr('height', Math.max(20, rH))
        .attr('fill', ruleOn ? accent : 'transparent').attr('fill-opacity', ruleOn ? 0.12 : 1);
      rLines.forEach(function (ln, i) { line(hg, tx, rTop + FS * 0.95 + i * FS * 1.3, ln, FS, room, { cls: 'lch-explain-headline-sentence' }); });
      if (ruleBars) glyph(hg, { kind: 'category', shareSel: ruleRes.shareSel, shareRest: ruleRes.shareRest }, tx, rTop + FS * 0.95 + (rLines.length - 1) * FS * 1.3 + FS * 0.9, room);
      ty = rTop + rH + FS * 0.6 + FS * 0.4;
    }
    if (res.state !== 'found') {
      var message = res.state === 'zero' ? zeroMessage() : (ruled && ruleRes.aloneText ? ruleRes.aloneText : res.text);
      var small = [];   // the lines under the message, in the order they are read
      if (res.state === 'nothing' && res.closest) small.push([res.closest.text, 3]);
      if (res.state === 'zero' && lassoState !== 'unavailable' && res.fieldsText) small.push([res.fieldsText, 4]);
      if ((res.state === 'noFields' || res.state === 'zero' && lassoState !== 'unavailable') && res.echoText) small.push([res.echoText, 3]);
      if (res.state === 'zero' && lassoState !== 'unavailable' && leftOut().length) small.push([d3.llmText('d3.explainer.left_out', 'Left out: {fields}', { fields: leftOut().join('; ') }), 4]);
      var says = wrap(message, room, FS, 5).length, ends = ty + (says - 1) * FS * 1.3;   // the baseline of the last line
      small.forEach(function (s, i) { ends += (i ? SUB_FS * 1.3 + FS * 0.3 : FS * 1.6) + (wrap(s[0], room, SUB_FS, s[1]).length - 1) * SUB_FS * 1.3; });
      if (ends > (footLines.length ? footTop - SUB_FS * 1.2 : PH - PAD * 0.5) - (TOGGLE_H ? SUB_FS * 1.35 : 0)) {
        var notes = small.map(function (s) { return s[0]; }).concat(footWords || []);
        if (notes.length && ty + (says - 1) * FS * 1.3 + FS * 0.3 > foldTop(1)) notes.unshift(message);
        else block(message, FS, 5, { cls: 'lch-explain-text' });
        var from = ty - FS * 0.95, over = TOGGLE_H && from + SUB_FS * 1.6 <= foldTop(1) ? SUB_FS * 1.6 : 0, lines = foldLines(notes, from + over);
        if (over) tableToggle(foldTop(lines) - SUB_FS * 0.5);
        foldNotes(notes, lines);
        return;
      }
      block(message, FS, 5, { cls: 'lch-explain-text' });
      if (res.state === 'noFields') echoRoom = ends - ty + SUB_FS * 1.3;
      if (res.state === 'nothing' && res.closest) { ty += FS * 0.3; block(res.closest.text, SUB_FS, 3, { cls: 'lch-explain-closest', dim: true, italic: true }); }
      if (res.state !== 'zero') describedBlock(PH - PAD - SUB_FS * 1.6 - Math.max(0, footLines.length - 1) * SUB_FS * 1.3 - TOGGLE_H);
      tableToggle(footTop - SUB_FS * 1.5);
      if (res.state === 'noFields' && res.echoText) { ty += FS * 0.3; block(res.echoText, SUB_FS, 3, { cls: 'lch-explain-echo', dim: true }); }
      if (res.state === 'zero' && lassoState !== 'unavailable') {
        if (res.fieldsText) { ty += FS * 0.3; block(res.fieldsText, SUB_FS, 4, { cls: 'lch-explain-fields', dim: true }); }
        if (res.echoText) { ty += FS * 0.3; block(res.echoText, SUB_FS, 3, { cls: 'lch-explain-echo', dim: true }); }
        var out = leftOut();
        if (out.length) { ty += FS * 0.3; block(d3.llmText('d3.explainer.left_out', 'Left out: {fields}', { fields: out.join('; ') }), SUB_FS, 4, { cls: 'lch-explain-excluded', dim: true }); }
      }
      footLines.forEach(function (ln, i) { line(panel, tx, PH - PAD - (footLines.length - 1 - i) * SUB_FS * 1.3, ln, SUB_FS, room, { cls: 'lch-explain-footer', dim: true }); });
      return;
    }
    var foot = [];
    if (res.remainder) wrap(res.remainder, room, SUB_FS, 2).forEach(function (ln) { foot.push(ln); });
    footLines.forEach(function (ln) { foot.push(ln); });
    var footY = PH - PAD - (foot.length - 1) * SUB_FS * 1.3;            // baseline of the first foot line
    var keyY = footY - SUB_FS * 1.6;                                    // the colour key sits above the foot
    var toggleY = keyY - TOGGLE_H;                                      // the table's control sits above the key
    var bottom = toggleY - SUB_FS * 1.2;                                // rows must end above it
    var MOREH = Math.max(20, FS * 1.7), GAPH = FS * 1.4;
    var plan = res.findings.map(function (f) {
      var lines = wrap(f.text, room, FS, 2);
      var h = lines.length * FS * 1.3 + FS * 1.7;
      if (expanded[key(f)]) h += f.others.length * FS * 1.4;
      return { f: f, lines: lines, h: h };
    });
    var top0 = ty - FS * 0.6;
    function stand(from, limit, gap) {
      var n = 0, h = 0;
      while (from + n < plan.length && top0 + h + plan[from + n].h + (from + n + 1 < plan.length ? gap : 0) <= limit) { h += plan[from + n].h; n++; }
      return { from: from, fit: n, used: h };
    }
    var held = stand(0, bottom, GAPH), fold = null, foldN = 0, toggled = TOGGLE_H > 0;
    if (held.fit < plan.length) {
      var openAt = -1;
      plan.forEach(function (pl, i) { if (openAt < 0 && expanded[key(pl.f)]) openAt = i; });
      var squeeze = function (toggleH) {   // the rows over one line of notes and the colour key
        var limit = foldTop(1) - SUB_FS * (toggleH ? 1.6 : 1.25) - toggleH, s = stand(0, limit, 0);   // the control's press area is a line and a half
        if (openAt < s.fit) return s;
        s = stand(openAt, limit, 0);       // the finding opened by the reader stays, with as many of its levels as there is room for
        var pl = plan[openAt], left = Math.floor((limit - top0 - (pl.h - pl.f.others.length * FS * 1.4)) / (FS * 1.4));
        return s.fit || left < 0 ? s : { from: openAt, fit: 1, used: pl.h - (pl.f.others.length - left) * FS * 1.4, levels: left };
      };
      var tight = squeeze(0), roomy = TOGGLE_H ? squeeze(TOGGLE_H) : tight;
      if (roomy.fit >= tight.fit && roomy.levels === tight.levels) tight = roomy; else toggled = false;
      if (tight.fit > held.fit || !held.fit) {
        held = tight; fold = [];
        plan.forEach(function (pl, i) {
          if (i < held.from || i >= held.from + held.fit) fold.push(pl.f.text);
          else if (held.levels !== undefined) { pl.levels = held.levels; pl.h = held.used; pl.f.others.slice(held.levels).forEach(function (o) { fold.push(o.text); }); }
        });
        fold = fold.concat(res.remainder || [], footWords || []);
        var keyed = held.fit > 0 || ruleBars;
        foldN = foldLines(fold, top0 + held.used + (keyed ? SUB_FS * 1.25 : 0) + (toggled ? TOGGLE_H + SUB_FS * 0.35 : 0));
        foot = []; footLines = [];
        keyY = foldTop(foldN) - SUB_FS * 0.45;
        toggleY = keyY - (toggled ? TOGGLE_H : 0);
        bottom = toggleY - SUB_FS * (toggled ? 1.15 : 0.8);
      }
    }
    var fit = held.fit, used = held.used;
    var extra = fit ? Math.max(0, Math.min(FS * 2, (bottom - top0 - used - (!fold && fit < plan.length ? GAPH : 0)) / fit)) : 0;
    var top = top0;
    plan.slice(held.from, held.from + fit).forEach(function (pl) {
      var f = pl.f, h = pl.h + extra, k = key(f);
      var isActive = !!active && active.field === f.field && active.level === (f.level || '');
      var rg = panel.append('g').attr('class', 'lch-explain-row lch-control' + (isActive ? ' lch-explain-row-active' : ''))
        .attr('data-field', f.field).attr('data-level', f.level || '').attr('data-kind', f.kind).attr('cursor', 'pointer')
        .on('click', function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          active = isActive ? null : { field: f.field, level: f.level || '', kind: f.kind };
          applyHit();
          paint(res);
        });
      rg.append('rect').attr('class', 'lch-explain-row-hit').attr('x', 2).attr('y', top).attr('width', PW - 4).attr('height', Math.max(20, h))
        .attr('fill', isActive ? accent : 'transparent').attr('fill-opacity', isActive ? 0.12 : 1);
      pl.lines.forEach(function (ln, i) {
        line(rg, tx, top + FS * 0.95 + i * FS * 1.3, ln, FS, room, { cls: 'lch-explain-sentence' });
      });
      var bodyY = top + FS * 0.95 + (pl.lines.length - 1) * FS * 1.3;     // baseline of the sentence's last line
      var gy = bodyY + FS * 0.9;
      var moreSays = !f.more ? '' : expanded[k] ? d3.llmText('d3.explainer.show_less', 'show less')
        : d3.llmText('d3.explainer.more_levels', f.more === 1 ? '+{count} more level' : '+{count} more levels', { count: nf.format(f.more) }, f.more);
      var moreW = f.more ? tw(moreSays, SUB_FS) + 8 : 0;
      var keyW = isActive && f.kind === 'measure' ? FS * 5.5 : 0;
      glyph(rg, f, tx, gy, Math.max(FS * 4, room - moreW - keyW));
      if (keyW) {
        ramp.forEach(function (c, r) {
          rg.append('rect').attr('class', 'lch-explain-key').attr('x', tx + room - moreW - keyW + r * FS * 0.9).attr('y', gy - FS * 0.3)
            .attr('width', FS * 0.8).attr('height', FS * 0.8).attr('fill', c).attr('stroke', fg).attr('stroke-opacity', 0.3);
        });
        line(rg, tx + room - moreW - keyW + FS * 2.8, gy + FS * 0.35, d3.llmText('d3.explainer.low_high', 'low .. high'), SUB_FS, FS * 2.7, { dim: true });
      }
      if (f.more) {
        var mg = rg.append('g').attr('class', 'lch-explain-more lch-control').attr('cursor', 'pointer')
          .on('click', function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            expanded[k] = !expanded[k];
            paint(res);
          });
        mg.append('rect').attr('class', 'lch-explain-more-hit').attr('x', tx + room - moreW - 4).attr('y', gy - MOREH / 2).attr('width', moreW + 8).attr('height', MOREH).attr('fill', 'transparent');
        line(mg, tx + room, gy + SUB_FS * 0.35, moreSays, SUB_FS, moreW + 16, { anchor: 'end', cls: 'lch-explain-morelabel' });
      }
      if (expanded[k]) {
        f.others.slice(0, pl.levels).forEach(function (o, r) {
          line(rg, tx + FS, bodyY + FS * 2.5 + r * FS * 1.4, o.text, SUB_FS, room - FS, { cls: 'lch-explain-other', dim: true });
        });
      }
      top += h;
    });
    if (fold) foldNotes(fold, foldN);
    else if (fit < plan.length) {
      var hidden = plan.slice(fit).map(function (pl) { return pl.f.field; });
      var more = numLine(panel, tx, top + FS * 0.6, d3.llmText('d3.explainer.more_fields', hidden.length === 1 ? '+{count} more field' : '+{count} more fields', { count: nf.format(hidden.length) }, hidden.length), SUB_FS, room, { cls: 'lch-explain-hidden', dim: true });
      more.append('title').text(hidden.join(', '));
    }
    ty = top + FS * 0.6;
    if (!fold && fit === plan.length) describedBlock(toggleY - SUB_FS * 1.4);
    if (fold ? toggled : TOGGLE_H && top + FS * 0.6 <= keyY - SUB_FS * 1.6 - SUB_FS * 1.05) tableToggle(keyY - SUB_FS * 1.6);
    if (fold && !fit && !ruleBars) return;   // nothing drawn in the two colours
    var kx = tx;
    [[d3.llmText('d3.explainer.selected_points', 'the selected points'), selPaint, 1, 'sel'], [d3.llmText('d3.explainer.the_rest', 'the rest'), fg, 0.45, 'rest']].forEach(function (d) {
      panel.append('rect').attr('class', 'lch-explain-legend-' + d[3]).attr('x', kx).attr('y', keyY - SUB_FS * 0.55).attr('width', FS * 1.3).attr('height', Math.max(3, FS * 0.3))
        .attr('fill', d[1]).attr('fill-opacity', d[2]);
      line(panel, kx + FS * 1.6, keyY, d[0], SUB_FS, tx + room - kx - FS * 1.6, { cls: 'lch-explain-legend', dim: true });
      kx += FS * 1.6 + tw(d[0], SUB_FS) + FS * 1.2;
    });
    var MED_TXT = d3.llmText('d3.explainer.medians', 'medians');
    if (kx + FS * 2.6 + tw(MED_TXT, SUB_FS) <= tx + room) {
      var mk = panel.append('g').attr('class', 'lch-explain-legend-medians');
      mk.append('line').attr('x1', kx).attr('x2', kx + FS * 1.1).attr('y1', keyY - SUB_FS * 0.4).attr('y2', keyY - SUB_FS * 0.4)
        .attr('stroke', fg).attr('stroke-opacity', 0.45).attr('stroke-dasharray', '4,3');
      var ccx = kx + FS * 1.6, ccy = keyY - SUB_FS * 0.4, cr = Math.max(3, FS * 0.35);
      mk.append('line').attr('x1', ccx - cr).attr('x2', ccx + cr).attr('y1', ccy).attr('y2', ccy).attr('stroke', selPaint).attr('stroke-width', 2);
      mk.append('line').attr('x1', ccx).attr('x2', ccx).attr('y1', ccy - cr).attr('y2', ccy + cr).attr('stroke', selPaint).attr('stroke-width', 2);
      line(mk, kx + FS * 2.3, keyY, MED_TXT, SUB_FS, tx + room - kx - FS * 2.3, { cls: 'lch-explain-legend', dim: true });
    }
    foot.forEach(function (ln, n) {
      var isFooter = n >= foot.length - footLines.length;
      line(panel, tx, footY + n * SUB_FS * 1.3, ln, SUB_FS, room, { cls: isFooter ? 'lch-explain-footer' : 'lch-explain-remainder', dim: true });
    });
  }
  function explain(rowIdxs, one) {
    picked = rowIdxs.length;
    var res = few ? { state: 'few', text: d3.llmText('d3.explainer.one_point', 'Only one point is in view, so there is no group to set apart from the rest: the explainer needs two or more points to compare.') }
      : rowIdxs.length ? C.explain(rowIdxs) : C.zero({ lassoOff: lassoState === 'off' });
    ruleRes = res.state === 'found' || res.state === 'nothing' ? S.explain(rowIdxs, res) : null;
    expanded = {};
    tableOn = false;
    if (!rowIdxs.length) active = null;
    if (active && active.rule && !(ruleRes && ruleRes.state === 'found' && !ruleRes.repeats)) active = null;
    applyHit();
    if (one) {
      var lead = d3.llmText('d3.explainer.n_selected', '{count} selected', { count: nf.format(1) }, 1), live = lassoState === 'live';
      d3.llmFitLabel(countText, countRoom(), { pad: 0,
        text: live ? d3.llmText('d3.explainer.circle_to_compare', '{selected}: circle two or more to compare', { selected: lead })
          : d3.llmText('d3.explainer.select_to_compare', '{selected}: select two or more to compare', { selected: lead }),
        forms: [live ? d3.llmText('d3.explainer.circle_two', '{selected}: circle two or more', { selected: lead })
          : d3.llmText('d3.explainer.select_two', '{selected}: select two or more', { selected: lead }), lead], overflow: 'drop' });
    } else if (picked) {
      d3.llmFitLabel(countText, countRoom(), { pad: 0,
        text: d3.llmText('d3.explainer.n_of_m_selected', '{count} of {total} selected', { count: nf.format(picked), total: nf.format(rows.length) }, rows.length),
        forms: [d3.llmText('d3.explainer.n_selected', '{count} selected', { count: nf.format(picked) }, picked)], overflow: 'drop' });
    } else countText.text('');
    holding = !!(picked || one || (few && hostHolds));
    clearPill.attr('display', holding ? null : 'none');
    var rgX = (res.ranges || []).filter(function (r) { return r.axis === xName; })[0], rgY = (res.ranges || []).filter(function (r) { return r.axis === yName; })[0];
    if (!few && rowIdxs.length >= 2 && rgX && rgY && isFinite(rgX.median) && isFinite(rgY.median))
      selCross.attr('display', null).attr('transform', 'translate(' + x(rgX.median) + ',' + y(rgY.median) + ')');
    else selCross.attr('display', 'none');
    var cw = 0;
    if (picked || one) { try { cw = countText.node().getComputedTextLength(); } catch (eC) { cw = 0; } if (!(cw > 0)) cw = tw(countText.node().firstChild && countText.node().firstChild.nodeType === 3 ? countText.node().firstChild.nodeValue : countText.text(), SUB_FS); }
    clearPill.attr('transform', 'translate(' + Math.round(RX + RW - cw - 8 - clearW) + ',' + Math.round(pillY - clearH / 2) + ')');
    paint(res);
  }
  var holding = false;    // this chart holds a selection (a group, one row, or one the host keeps): a picker change clears it
  function choosePick(k, v) {
    var st = { x: xName, y: yName, color: curColor };
    if (st[k] === v) return;
    if (k === 'x' && v === yName) st.y = xName;      // X and Y are never one field: picking the other's swaps them
    if (k === 'y' && v === xName) st.x = yName;
    st[k] = v;
    var live = container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState ? container.__lchUiLive : null;
    var base = live || uiBag, next = {}, kk;
    for (kk in base) if (Object.prototype.hasOwnProperty.call(base, kk)) next[kk] = base[kk];
    next.explainer = st;
    container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState;
    try { if (typeof options.setUiState === 'function') options.setUiState(next); } catch (eS) { /* persistence is advisory, never fatal */ }
    if (holding) container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    render(container, data, Object.assign({}, options, { uiState: next, hostSelection: null }));
    var back = container.querySelector('g.lch-explain-picker[data-picker="' + k + '"] g.lch-explain-pick-toggle')
      || container.querySelector('g.lch-explain-picker[data-picker="fields"] g.lch-explain-pick-toggle');
    if (back && typeof back.focus === 'function') back.focus();
  }
  var pickG = svg.append('g').attr('class', 'lch-explain-pickers');
  function pickerMenu(g, cfg) {
    return d3.llmMenu(Object.assign({ g: g, y: pickY, fontSize: SUB_FS, fg: fg, accent: accent, bg: bg, frameH: H,
      cls: 'lch-explain-pick', valueAttr: 'data-pick-value', label: '' }, cfg));
  }
  if (!foldedNow) {
    var px0 = pickLeft;
    pickers.forEach(function (pk, n) {
      var g = pickG.append('g').attr('class', 'lch-explain-picker lch-control').attr('data-picker', pk.k);
      var m = pickerMenu(g, { x: px0, width: natural[n], items: pk.items, onPick: function (v) { choosePick(pk.k, v); } });
      if (!m) return;
      m.paint(pk.cur);
      px0 += m.width + PICK_GAP;
    });
  } else {
    var fg0 = pickG.append('g').attr('class', 'lch-explain-picker lch-control').attr('data-picker', 'fields');
    var fm = pickerMenu(fg0, { x: pickLeft, width: foldW, items: allPicks, search: allPicks.length > 12,
      onPick: function (v) { var bar = v.indexOf('|'); choosePick(v.slice(0, bar), v.slice(bar + 1)); } });
    if (fm) {
      fm.paint(null, d3.llmText('d3.explainer.fields', 'Fields'));
      fm.options.forEach(function (o, n) {
        o.g.attr('aria-pressed', allPicks[n].on ? 'true' : 'false').select('text').attr('font-weight', allPicks[n].on ? 'bold' : 'normal');
        o.g.select('rect.lch-explain-pick-hit').attr('fill', allPicks[n].on ? accent : bg).attr('fill-opacity', allPicks[n].on ? 0.18 : 1);
      });
    }
  }
  var lastKey = '';
  function explainRows(rowIdxs) {
    var key = rowIdxs.slice().sort(function (a, b) { return a - b; }).join(',');
    if (key === lastKey) return;
    lastKey = key;
    explain(rowIdxs);
  }
  var inRange = function (rs) { return (Array.isArray(rs) ? rs : []).filter(function (r) { return Number.isInteger(r) && r >= 0 && r < rows.length; }); };
  function onLasso(ev) {
    var d = (ev && ev.detail) || {};
    explainRows(inRange(d.rows));
  }
  function onHostSelection(fact) {
    if (!fact || !Array.isArray(fact.rows)) return;
    var rs = inRange(fact.rows);
    if (few) { hostHolds = rs.length > 0 || +fact.hidden > 0; lastKey = ''; explain([]); return; }
    if (rs.length < 2) { lastKey = ''; explain([], rs.length === 1); return; }
    explainRows(rs);
  }
  container.addEventListener('llm-lasso', onLasso);
  container.__lchHostSelection = onHostSelection;
  container.__lchExplainOff = function () {
    container.removeEventListener('llm-lasso', onLasso);
    if (container.__lchHostSelection === onHostSelection) container.__lchHostSelection = null;
  };
  var hostHolds = !!options.hostSelection && (inRange(options.hostSelection.rows).length > 0 || +options.hostSelection.hidden > 0);
  explain([]);
  var held = options.hostSelection && inRange(options.hostSelection.rows);
  if (held && held.length >= 2) explainRows(held);
  else if (held && held.length === 1) explain([], true);
  if (options.allowTooltips) {
    var tip = d3.llmTooltip(container);
    marks.on('mouseover', function (e, p) { tip.show(d3.llmDisplayName(xName) + ': ' + xF(p.x) + '<br/>' + d3.llmDisplayName(yName) + ': ' + yF(p.y), e); })
      .on('mousemove', function (e) { tip.move(e); })
      .on('mouseout', function () { tip.hide(); });
  }
}
// VIZTYPE:Selection explainer - a scatter of two measures where the reader draws around a group of points and a panel ranks the other fields that set them apart from the rest, each tested against chance

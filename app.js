/* 단단콩 무료 도구 3종 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var BOM = '\u2800'; // 보이지 않는 공백 문자 (braille blank)
  var won = function (n) { return Number(n).toLocaleString('ko-KR'); };

  function fmtBytes(b) {
    if (!b && b !== 0) return '-';
    if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + 'MB';
    if (b >= 1024) return Math.round(b / 1024) + 'KB';
    return b + 'B';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  function copyText(text) {
    if (!text) { toast('복사할 내용이 없어요'); return Promise.resolve(false); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { toast('복사했어요'); return true; })
        .catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? '복사했어요' : '복사가 안 됐어요. 직접 선택해서 복사해 주세요');
    return ok;
  }

  /* ---------------- tabs ---------------- */
  var tabs = $$('.tab');
  var panels = $$('.panel');

  function activate(name, opts) {
    var tab = null;
    tabs.forEach(function (t) { if (t.dataset.tool === name) tab = t; });
    if (!tab) tab = tabs[0];
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) { p.hidden = p.id !== 'panel-' + tab.dataset.tool; });
    if (history.replaceState) {
      history.replaceState(null, '', '#' + tab.dataset.tool);
    }
    if (opts && opts.scroll) {
      var panel = $('#panel-' + tab.dataset.tool);
      var nav = $('.tabs');
      if (panel) {
        var y = panel.getBoundingClientRect().top + window.pageYOffset - nav.offsetHeight - 6;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { activate(t.dataset.tool, { scroll: true }); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); activate(next.dataset.tool); next.focus(); }
    });
  });

  var initial = (location.hash || '').replace('#', '');
  activate(initial || 'chars', { scroll: false });

  /* ---------------- ① 글자수 · 키워드 ---------------- */
  var postText = $('#postText');
  var keywordInput = $('#keywordInput');
  var kwList = $('#kwList');

  var SAMPLE = [
    '요즘 아침마다 챙겨 먹고 있는 수분크림 후기예요.',
    '',
    '환절기라 볼이랑 입가가 자꾸 당겨서 아무거나 바르다가, 성분표 보면서 이걸로 정착했어요. 일주일 써 보니까 아침에 세수하고 나서도 당김이 덜하더라고요.',
    '',
    '1. 촉촉함',
    '처음 바르면 살짝 미끄럽다가 5분쯤 지나면 쏙 들어가요. 메이크업 전에 올려도 밀리지 않아서 좋았어요.',
    '',
    '2. 향',
    '향이 거의 없어서 남편이나 아이랑 같이 쓰기도 부담 없어요.',
    '',
    '3. 아쉬운 점',
    '용량이 50ml라 매일 쓰면 두 달이면 끝나요. 그래서 저는 내돈내산으로 하나 더 사 뒀어요.',
    '',
    '체험단으로 받아서 써 봤는데, 솔직히 다시 살 만한 가격이면 재구매 의사 있어요. 수분크림 찾고 계신 분들은 성분표 한 번 비교해 보시면 좋을 것 같아요.'
  ].join('\n');

  function stats(text) {
    var withSpace = Array.from(text).length;
    var noSpace = Array.from(text.replace(/\s/g, '')).length;
    var lines = text.length ? text.split(/\r\n|\r|\n/).length : 0;
    var paragraphs = text.split(/\n\s*\n/).filter(function (p) { return p.trim().length > 0; }).length;
    var sheets = noSpace ? Math.ceil(noSpace / 200) : 0;
    var readMin = withSpace ? Math.max(1, Math.round(withSpace / 500)) : 0;
    return { withSpace: withSpace, noSpace: noSpace, lines: lines, paragraphs: paragraphs, sheets: sheets, readMin: readMin };
  }

  function photoRec(noSpace) {
    if (!noSpace) return '—';
    if (noSpace < 500) return '사진 4~6컷';
    if (noSpace < 1000) return '사진 6~8컷';
    if (noSpace < 1500) return '사진 8~10컷';
    if (noSpace < 2500) return '사진 10~15컷';
    return '사진 15컷 이상';
  }

  function setCheck(key, pass, note) {
    var li = $('[data-check="' + key + '"]', $('#checkList'));
    if (!li) return;
    li.classList.toggle('pass', !!pass);
    li.classList.toggle('fail', !pass);
    var em = li.querySelector('em');
    if (em) em.textContent = note || '';
  }

  function parseKeywords(raw) {
    return raw.split(/[,，\n\t]/).map(function (k) { return k.trim(); })
      .filter(function (k, i, arr) { return k.length > 0 && arr.indexOf(k) === i; })
      .slice(0, 5);
  }

  function countOccurrences(hay, needle) {
    if (!needle) return 0;
    var h = hay.toLowerCase();
    var n = needle.toLowerCase();
    var i = 0;
    var c = 0;
    while ((i = h.indexOf(n, i)) !== -1) { c += 1; i += n.length; }
    return c;
  }

  var lastKwSummary = '';

  function renderKeywords(text, s) {
    var words = parseKeywords(keywordInput.value);
    if (!words.length) {
      kwList.innerHTML = '<p class="hint">키워드를 넣으면 본문에 몇 번 나오는지, 너무 많지는 않은지 같이 봐 드려요.</p>';
      lastKwSummary = '';
      setCheck('kw', false, '키워드를 넣으면 확인해 드려요');
      setCheck('over', true, '아직 확인할 키워드가 없어요');
      return;
    }
    var totalHits = 0;
    var tooMany = false;
    var frag = document.createDocumentFragment();
    var summary = [];

    words.forEach(function (word) {
      var count = countOccurrences(text, word);
      totalHits += count;
      var density = s.noSpace ? (count * Array.from(word).length / s.noSpace * 100) : 0;
      var verdict, cls;
      if (count === 0) { verdict = '아직 없음'; cls = 'none'; }
      else if (count < 3) { verdict = (3 - count) + '회 더'; cls = 'low'; }
      else if (count <= 6) { verdict = '좋아요'; cls = 'good'; }
      else { verdict = '많아요'; cls = 'low'; tooMany = true; }

      var row = document.createElement('div');
      row.className = 'kw';
      var name = document.createElement('b');
      name.textContent = word;
      var n = document.createElement('span');
      n.className = 'n';
      n.textContent = count + '회';
      var v = document.createElement('span');
      v.className = 'v ' + cls;
      v.textContent = verdict;
      var d = document.createElement('small');
      d.textContent = density ? density.toFixed(1) + '%' : '0%';
      row.appendChild(name);
      row.appendChild(n);
      row.appendChild(v);
      row.appendChild(d);
      frag.appendChild(row);
      summary.push(word + ' ' + count + '회');
    });

    kwList.innerHTML = '';
    kwList.appendChild(frag);

    lastKwSummary = summary.join(' · ');
    var minHits = words.reduce(function (acc, w) { return Math.min(acc, countOccurrences(text, w)); }, Infinity);
    if (!isFinite(minHits)) minHits = 0;
    setCheck('kw', minHits >= 3, minHits >= 3 ? '키워드가 본문에 ' + minHits + '회 이상 들어갔어요' : '가장 적은 키워드가 ' + minHits + '회예요');
    setCheck('over', !tooMany, tooMany ? '7회 넘는 키워드가 있어요 — 과최적화로 보일 수 있어요' : '키워드가 너무 반복되지는 않았어요');
  }

  function renderChars() {
    var text = postText.value;
    var s = stats(text);
    $('#sWith').textContent = won(s.withSpace);
    $('#sNoSpace').textContent = won(s.noSpace);
    $('#sLines').textContent = won(s.lines);
    $('#sPara').textContent = won(s.paragraphs);
    $('#sSheets').textContent = won(s.sheets);
    $('#sRead').textContent = s.readMin ? String(s.readMin) : '0';
    $('#sPhoto').textContent = photoRec(s.noSpace);

    var remain = 1500 - s.noSpace;
    setCheck('len', s.noSpace >= 1500,
      s.noSpace >= 1500 ? '상위노출에서 자주 말하는 분량을 넘었어요' : won(remain) + '자 더 쓰면 1,500자예요');
    setCheck('para', s.paragraphs >= 5,
      s.paragraphs >= 5 ? '모바일에서 읽기 좋은 문단 수예요' : '문단을 ' + (5 - s.paragraphs) + '개 더 나눠 보세요');

    renderKeywords(text, s);
  }

  if (postText) {
    postText.addEventListener('input', renderChars);
    keywordInput.addEventListener('input', renderChars);

    $('#samplePost').addEventListener('click', function () {
      postText.value = SAMPLE;
      keywordInput.value = '수분크림, 체험단, 내돈내산';
      renderChars();
      postText.focus();
    });

    $('#clearPost').addEventListener('click', function () {
      postText.value = '';
      keywordInput.value = '';
      renderChars();
      postText.focus();
    });

    $('#copyStats').addEventListener('click', function () {
      var t = postText.value;
      if (!t.trim()) { toast('먼저 원고를 붙여 넣어 주세요'); return; }
      var s = stats(t);
      var lines = [
        '[글자수] 공백 포함 ' + won(s.withSpace) + '자 · 공백 제외 ' + won(s.noSpace) + '자',
        '[구성] 줄 ' + won(s.lines) + ' · 문단 ' + won(s.paragraphs) + ' · 원고지 ' + won(s.sheets) + '매 · 읽는 시간 약 ' + s.readMin + '분',
        '[사진 권장] ' + photoRec(s.noSpace)
      ];
      if (lastKwSummary) lines.push('[키워드] ' + lastKwSummary);
      copyText(lines.join('\n'));
    });

    renderChars();
  }

  /* ---------------- ② 사진 용량 줄이기 ---------------- */
  var fileInput = $('#fileInput');
  var drop = $('#drop');
  var fileList = $('#fileList');
  var emptyState = $('#emptyState');
  var summary = $('#summary');
  var maxEdgeSel = $('#maxEdge');
  var qualityRange = $('#quality');
  var qValue = $('#qValue');
  var formatSel = $('#format');
  var formatNote = $('#formatNote');
  var items = [];
  var uid = 0;
  var reencodeTimer = null;

  function currentSettings() {
    return {
      maxEdge: Number(maxEdgeSel.value) || 0,
      quality: Math.min(1, Math.max(0.3, Number(qualityRange.value) / 100)),
      type: formatSel.value
    };
  }

  function extFor(type) {
    if (type === 'image/png') return 'png';
    if (type === 'image/webp') return 'webp';
    return 'jpg';
  }

  function fitInside(w, h, maxEdge) {
    if (!maxEdge || maxEdge >= Math.max(w, h)) return { w: w, h: h };
    var scale = maxEdge / Math.max(w, h);
    return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
  }

  function loadBitmap(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
        return createImageBitmap(file);
      }).catch(function () { return loadViaImage(file); });
    }
    return loadViaImage(file);
  }

  function loadViaImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('decode failed'));
      };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('encode failed'));
      }, type, quality);
    });
  }

  function encodeItem(item) {
    var settings = currentSettings();
    var src = item.bitmap;
    var dim = fitInside(item.origW, item.origH, settings.maxEdge);
    var canvas = document.createElement('canvas');
    canvas.width = dim.w;
    canvas.height = dim.h;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas unavailable');
    if (settings.type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, dim.w, dim.h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, dim.w, dim.h);

    return canvasToBlob(canvas, settings.type, settings.type === 'image/png' ? undefined : settings.quality)
      .then(function (blob) {
        var usedType = settings.type;
        if (settings.type === 'image/webp' && blob.type !== 'image/webp') {
          // WebP 인코딩을 지원하지 않는 브라우저 → JPG로 대신 저장
          usedType = 'image/jpeg';
          return canvasToBlob(canvas, usedType, settings.quality).then(function (b2) {
            item.fallbackJpg = true;
            return { blob: b2, type: usedType };
          });
        }
        return { blob: blob, type: usedType };
      })
      .then(function (res) {
        if (item.outUrl) URL.revokeObjectURL(item.outUrl);
        item.outUrl = URL.createObjectURL(res.blob);
        item.outBlob = res.blob;
        item.outSize = res.blob.size;
        item.outW = dim.w;
        item.outH = dim.h;
        item.outType = res.type;
        item.outExt = extFor(res.type);
        item.error = '';
        item.ready = true;
      });
  }

  function addFiles(fileListObj) {
    var files = Array.prototype.slice.call(fileListObj || []);
    var added = 0;
    files.forEach(function (file) {
      if (!file.type || file.type.indexOf('image/') !== 0) {
        toast('이미지 파일만 넣어 주세요');
        return;
      }
      var item = {
        id: ++uid,
        file: file,
        name: file.name || ('사진-' + uid),
        origSize: file.size,
        ready: false,
        error: '',
        thumbUrl: URL.createObjectURL(file)
      };
      items.push(item);
      added += 1;
      renderList();
      loadBitmap(file).then(function (bitmap) {
        item.bitmap = bitmap;
        item.origW = bitmap.width;
        item.origH = bitmap.height;
        return encodeItem(item);
      }).catch(function () {
        item.error = '이 사진은 브라우저에서 열 수 없어요 (HEIC 등은 폰에서 JPG로 저장 후 넣어 주세요)';
      }).then(function () {
        renderList();
        renderSummary();
      });
    });
    if (added) renderSummary();
  }

  function removeItem(item) {
    items = items.filter(function (it) { return it !== item; });
    if (item.outUrl) URL.revokeObjectURL(item.outUrl);
    if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
    if (item.bitmap && item.bitmap.close) { try { item.bitmap.close(); } catch (e) {} }
    renderList();
    renderSummary();
  }

  function downloadItem(item) {
    if (!item.outUrl) return;
    var base = item.name.replace(/\.[^.]+$/, '');
    var a = document.createElement('a');
    a.href = item.outUrl;
    a.download = base + '_' + item.outW + 'x' + item.outH + '.' + item.outExt;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function renderList() {
    if (!fileList) return;
    fileList.innerHTML = '';
    emptyState.hidden = items.length > 0;

    items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'file';

      var thumb = document.createElement('div');
      thumb.className = 'thumb';
      if (item.thumbUrl) {
        var img = document.createElement('img');
        img.src = item.thumbUrl;
        img.alt = '';
        thumb.appendChild(img);
      }
      row.appendChild(thumb);

      var meta = document.createElement('div');
      meta.className = 'meta';
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = item.name;
      name.title = item.name;
      meta.appendChild(name);

      var sizes = document.createElement('div');
      sizes.className = 'sizes';
      if (item.error) {
        sizes.textContent = item.error;
        sizes.style.color = 'var(--warn)';
      } else if (!item.ready) {
        sizes.textContent = '줄이는 중…';
      } else {
        var orig = document.createElement('s');
        orig.textContent = fmtBytes(item.origSize);
        var arw = document.createElement('span');
        arw.className = 'arw';
        arw.textContent = '→';
        var out = document.createElement('b');
        out.textContent = fmtBytes(item.outSize);
        var dim = document.createElement('span');
        dim.textContent = ' · ' + item.origW + '×' + item.origH + ' → ' + item.outW + '×' + item.outH;
        sizes.appendChild(orig);
        sizes.appendChild(arw);
        sizes.appendChild(out);
        sizes.appendChild(dim);

        var saved = item.origSize ? Math.round((1 - item.outSize / item.origSize) * 100) : 0;
        var badge = document.createElement('span');
        badge.className = 'save-badge' + (saved < 0 ? ' neg' : '');
        badge.textContent = saved >= 0 ? '-' + saved + '%' : '+' + Math.abs(saved) + '%';
        sizes.appendChild(badge);
        if (item.fallbackJpg) {
          var note = document.createElement('span');
          note.textContent = ' (이 브라우저는 WebP 저장이 안 돼 JPG로 저장했어요)';
          note.style.color = 'var(--plum-soft)';
          sizes.appendChild(note);
        }
      }
      meta.appendChild(sizes);
      row.appendChild(meta);

      var acts = document.createElement('div');
      acts.className = 'acts';
      var dl = document.createElement('button');
      dl.type = 'button';
      dl.className = 'icon-btn';
      dl.title = '내려받기';
      dl.setAttribute('aria-label', item.name + ' 내려받기');
      dl.textContent = '↓';
      dl.disabled = !item.ready;
      dl.addEventListener('click', function () { downloadItem(item); });
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'icon-btn';
      rm.title = '목록에서 빼기';
      rm.setAttribute('aria-label', item.name + ' 목록에서 빼기');
      rm.textContent = '×';
      rm.addEventListener('click', function () { removeItem(item); });
      acts.appendChild(dl);
      acts.appendChild(rm);
      row.appendChild(acts);

      fileList.appendChild(row);
    });
  }

  function renderSummary() {
    if (!summary) return;
    var ready = items.filter(function (it) { return it.ready; });
    summary.hidden = items.length === 0;
    if (!ready.length) {
      $('#sumBefore').textContent = fmtBytes(items.reduce(function (a, it) { return a + it.origSize; }, 0));
      $('#sumAfter').textContent = '-';
      $('#sumSaved').textContent = '-';
      $('#downloadAll').disabled = true;
      return;
    }
    var before = 0;
    var after = 0;
    ready.forEach(function (it) { before += it.origSize; after += it.outSize; });
    $('#sumBefore').textContent = fmtBytes(before);
    $('#sumAfter').textContent = fmtBytes(after);
    var rate = before ? Math.round((1 - after / before) * 100) : 0;
    $('#sumSaved').textContent = rate >= 0 ? rate + '% 줄었어요' : '원본보다 커졌어요';
    $('#downloadAll').disabled = !ready.length;
  }

  function reencodeAll() {
    var ready = items.filter(function (it) { return it.bitmap; });
    ready.forEach(function (it) {
      it.ready = false;
      encodeItem(it).catch(function () {
        it.error = '이 사진은 줄이지 못했어요';
      }).then(function () {
        if (items.indexOf(it) === -1) return;
        renderList();
        renderSummary();
      });
    });
    renderList();
  }

  if (fileInput) {
    fileInput.addEventListener('change', function () {
      addFiles(fileInput.files);
      fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });

    qualityRange.addEventListener('input', function () {
      qValue.textContent = qualityRange.value + '%';
      clearTimeout(reencodeTimer);
      reencodeTimer = setTimeout(reencodeAll, 180);
    });
    maxEdgeSel.addEventListener('change', reencodeAll);
    formatSel.addEventListener('change', function () {
      formatNote.textContent = formatSel.value === 'image/png'
        ? 'PNG는 투명 배경이 유지되지만 용량은 많이 줄지 않아요.'
        : (formatSel.value === 'image/webp'
          ? 'WebP는 같은 화질에서 더 작아요. 다만 오래된 앱은 열지 못할 수 있어요.'
          : 'JPG는 투명한 부분이 흰색으로 채워져요.');
      reencodeAll();
    });

    $$('.preset-row button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.dataset.preset;
        var map = {
          blog: [1200, 80, 'image/jpeg'],
          insta: [1080, 85, 'image/jpeg'],
          sns: [800, 70, 'image/jpeg'],
          thumb: [640, 75, 'image/jpeg']
        };
        var p = map[preset];
        if (!p) return;
        maxEdgeSel.value = String(p[0]);
        qualityRange.value = String(p[1]);
        qValue.textContent = p[1] + '%';
        formatSel.value = p[2];
        formatNote.textContent = 'JPG는 투명한 부분이 흰색으로 채워져요.';
        $$('.preset-row button').forEach(function (b) { b.classList.toggle('on', b === btn); });
        reencodeAll();
      });
    });

    $('#downloadAll').addEventListener('click', function () {
      var ready = items.filter(function (it) { return it.ready; });
      if (!ready.length) return;
      toast(ready.length + '장을 차례로 내려받아요');
      ready.forEach(function (it, idx) {
        setTimeout(function () { downloadItem(it); }, idx * 450);
      });
    });

    renderSummary();
  }

  /* ---------------- ③ 줄바꿈 변환기 ---------------- */
  var nlInput = $('#nlInput');
  var nlOutput = $('#nlOutput');
  var inCount = $('#inCount');
  var outCount = $('#outCount');
  var limit = $('.limit');
  var limitBar = $('#limitBar');
  var limitText = $('#limitText');
  var nlMode = 'basic';
  var IG_LIMIT = 2200;
  var THREADS_LIMIT = 500;

  var NL_SAMPLE = [
    '12월에 꼭 해야 할 일 정리해 봤어요 🌙',
    '',
    '1. 연말정산 미리보기',
    '2. 체험단 마감 3건',
    '3. 블로그 글 4편',
    '',
    '저는 이렇게 나눠서 적어 두면 마음이 편하더라고요.',
    '다들 남은 12월 잘 보내요!'
  ].join('\n');

  function convertNewline(text, mode) {
    if (text === '') return '';
    var lines = String(text).split(/\r\n|\r|\n/);
    return lines.map(function (line) {
      var bare = line.replace(/\u2800/g, '');
      if (bare.trim() === '') return BOM;
      var clean = bare.replace(/[\s]+$/, '');
      return mode === 'strong' ? clean + BOM : clean;
    }).join('\n');
  }

  function renderNewline() {
    if (!nlInput) return;
    var raw = nlInput.value;
    nlOutput.value = convertNewline(raw, nlMode);
    var inLen = Array.from(raw).length;
    var outLen = Array.from(nlOutput.value).length;
    inCount.textContent = won(inLen) + '자';
    outCount.textContent = won(outLen) + '자';

    var over = outLen > IG_LIMIT;
    limit.classList.toggle('over', over);
    var pct = Math.min(100, (outLen / IG_LIMIT) * 100);
    limitBar.style.width = pct + '%';

    var blanks = raw ? raw.split(/\r\n|\r|\n/).filter(function (l) { return l.replace(/\u2800/g, '').trim() === ''; }).length : 0;
    var note = $('#filledNote');
    if (note) {
      note.hidden = !(raw && blanks > 0);
      note.textContent = '빈 줄 ' + blanks + '개를 보이지 않는 공백 문자로 채웠어요';
    }
    if (!raw) {
      limitText.textContent = '인스타 캡션은 2,200자까지 · 스레드는 500자까지';
    } else if (outLen > IG_LIMIT) {
      limitText.textContent = '인스타 한도(2,200자)를 ' + won(outLen - IG_LIMIT) + '자 넘었어요';
    } else if (outLen > THREADS_LIMIT) {
      limitText.textContent = '인스타에는 올라가요 (2,200자 중 ' + won(outLen) + '자) · 스레드는 500자까지라 나눠서 올려 주세요';
    } else {
      limitText.textContent = '인스타 2,200자 · 스레드 500자 안에 들어와요';
    }
  }

  if (nlInput) {
    nlInput.addEventListener('input', renderNewline);

    $$('input[name="nlMode"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (radio.checked) { nlMode = radio.value; renderNewline(); }
      });
    });

    $('#sampleNl').addEventListener('click', function () {
      nlInput.value = NL_SAMPLE;
      renderNewline();
      nlInput.focus();
    });

    $('#copyNl').addEventListener('click', function () {
      if (!nlInput.value.trim()) { toast('먼저 문장을 붙여 넣어 주세요'); return; }
      copyText(nlOutput.value);
    });

    $('#undoNl').addEventListener('click', function () {
      var cleaned = nlOutput.value.split('\n').map(function (l) {
        return l.replace(/\u2800/g, '').replace(/[\s]+$/, '');
      }).join('\n');
      nlOutput.value = cleaned;
      toast('공백 문자를 뺐어요');
    });

    renderNewline();
  }
})();

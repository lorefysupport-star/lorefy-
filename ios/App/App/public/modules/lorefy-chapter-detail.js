(function (global) {
  'use strict';
  var doc = global.document;
  var core = global.LorefyChapterDetailCore;
  var metadata = global.LorefyChapterMetadata;
  if (!doc || !core) return;

  var KEY = 'lorefy.user.chapterReviews.v1';
  var PREVIEW_KEY = 'lorefy.demo.chapterDiscussions.v1';
  var scheduled = false;
  var selected = 1;
  var expanded = 0;
  var activeWork = '';
  var readingUndo = null;
  var catalogCache = { source: null, length: 0, id: '', title: '', work: null, idExists: false };

  function el(tag, className, text) {
    var item = doc.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function icon(name, size) {
    var item = el('i'); item.setAttribute('data-lucide', name);
    item.setAttribute('width', String(size || 18)); item.setAttribute('height', String(size || 18));
    item.setAttribute('aria-hidden', 'true'); return item;
  }
  function button(label, className, name, action) {
    var item = el('button', className); item.type = 'button'; item.setAttribute('aria-label', label);
    item.setAttribute('title', label);
    if (name) item.appendChild(icon(name)); item.addEventListener('click', action); return item;
  }
  function refreshIcons(root) {
    try { if (global.lucide && global.lucide.createIcons) global.lucide.createIcons({ nodes: [root] }); } catch (error) {}
  }
  function read() {
    try {
      var value = JSON.parse(global.localStorage.getItem(KEY) || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
  }
  function write(value) {
    try { global.localStorage.setItem(KEY, JSON.stringify(value)); return true; }
    catch (error) { return false; }
  }
  function readPreview() {
    if (!global.LorefyBackend || global.LorefyBackend.mode !== 'demo') return {};
    try { var value = JSON.parse(global.localStorage.getItem(PREVIEW_KEY) || '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
    catch (_) { return {}; }
  }
  function writePreview(value) {
    if (!global.LorefyBackend || global.LorefyBackend.mode !== 'demo') return false;
    try { global.localStorage.setItem(PREVIEW_KEY, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }
  function previewRows(workId, chapter, offset) {
    var saved = (readPreview()[workId] || {})[String(chapter)];
    if (!saved || offset) return [];
    return [{ id:'preview-' + workId + '-' + chapter, user_id:'preview', rating:saved.rating, body:saved.comment, spoiler:saved.spoiler, updated_at:new Date(saved.updatedAt).toISOString(), is_preview:true }];
  }
  function catalogWork(id, title) {
    var catalog = global.LorefyMangaData;
    if (!Array.isArray(catalog)) return null;
    if (catalogCache.source === catalog && catalogCache.length === catalog.length && catalogCache.id === id && catalogCache.title === title) return catalogCache.work;
    var byId = catalog.find(function (work) { return work && String(work.id) === id; });
    var sameTitle = function (work) { return work && [work.title, work.ar, work.en, work.titleEnglish].some(function (value) { return String(value || '').trim() === title; }); };
    var match = sameTitle(byId) ? byId : catalog.find(sameTitle) || null;
    catalogCache = { source: catalog, length: catalog.length, id: id, title: title, work: match, idExists: !!byId };
    return match;
  }
  function context() {
    var content = doc.querySelector('.lf-detail-page .lf-detail-content');
    var title = content && content.querySelector('h1');
    if (!content || !title) return null;
    var label = title.textContent.trim();
    var queryId = new URLSearchParams(global.location.search).get('novel') || '';
    var work = catalogWork(queryId, label);
    var id = work ? String(work.id) : queryId;
    if (queryId && !work && catalogCache.idExists) return null;
    if (!id) return null;
    var facts = content.querySelector('.lf-work-facts');
    var metadataText = facts ? facts.textContent : '';
    var verifiedSource = metadata && metadata.sourceFor(id);
    var record = global.LorefyChapterData && global.LorefyChapterData[id];
    var baseline = metadata && metadata.baselineFor?.(id);
    var savedCount = Math.max(core.total(work, metadataText), core.total(record, ''), baseline?.count || verifiedSource?.count || 0);
    var catalog = metadata && metadata.catalogFor(id);
    var count = Math.max(savedCount, catalog && catalog.total || 0);
    var format = content.querySelector('.lf-work-format');
    var type = work && work.type || format && format.textContent || '';
    if (!count && !/مانجا|مانهوا|كوميكس|ويب نوفل|لايت نوفل|manga|manhwa|comic|web novel|light novel/i.test(type)) return null;
    var page = content.closest('.lf-detail-page');
    var heroImage = page.querySelector('.lf-work-poster img') || page.querySelector('.lf-detail-hero > img');
    return { content: content, id: id, title: label, total: count,
      baseline: baseline, finished: core.isFinished(work,verifiedSource), owner:readingOwner(),
      cover: heroImage && heroImage.getAttribute('src') || '', chapterDetails: {},
      numbers: catalog && catalog.total >= savedCount ? catalog.numbers : null,
      catalogState: catalog ? 'ready' : 'idle' };
  }
  function reviewFor(id, chapter) { return (read()[id] || {})[String(chapter)] || null; }
  function announce(section, text) { var status = section.querySelector('.lf-chapter-status'); if (status) status.textContent = text; }

  function english() { return doc.documentElement.lang === 'en'; }
  function text(ar, en) { return english() ? en : ar; }
  function readingOwner() {
    function identity(key) {
      try { return JSON.parse(global.localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; }
    }
    var backend = global.LorefyBackend;
    return JSON.stringify([global.localStorage.getItem('lorefy.activeUser.v1'), identity('lorefy.session.v1').userId,
      identity('lorefy.identity.v1').id, backend && backend.user && backend.user.id]);
  }
  function readingState() {
    function value(key) {
      var parsed = JSON.parse(global.localStorage.getItem(key) || '{}');
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid reading state');
      return parsed;
    }
    return {library:value('lorefy.user.library.v2'),progress:value('lorefy.user.progress.v2')};
  }
  function notifyReading() {
    ['lorefy.user.library.v2','lorefy.user.progress.v2'].forEach(function (key) {
      global.dispatchEvent(new global.CustomEvent('lorefy:stored-state', {detail:{key:key}}));
    });
  }
  // How many chapters the reader has marked, read fresh so a stale render never unmarks the wrong one.
  function readThrough(info) {
    try {
      var progress = readingState().progress[info.id];
      if (!info.total || info.baseline) {
        var value = typeof progress === 'number' ? progress : progress && (progress.chapter ?? progress.ch);
        return core.validChapter(value, 0) ? Number(value) : 0;
      }
      var next = core.nextUnread(progress, info.total);
      return next ? next - 1 : info.total;
    } catch (_) { return 0; }
  }
  function saveReading(section, info, chapter) {
    try {
      if (info.owner !== readingOwner()) throw new Error('Reading account changed');
      var before = readingState();
      var updated = core.updateReading(before, info.id, chapter, info.baseline ? 0 : info.total, info.finished);
      if (!updated) throw new Error('Invalid chapter');
      core.persistReading(global.localStorage,updated);
      readingUndo = {id:info.id,owner:info.owner,before:before,after:updated};
      notifyReading(); render(section, info);
      announce(section, chapter ? text('تم حفظ القراءة حتى الفصل ', 'Reading saved through chapter ') + chapter : text('تم مسح علامات القراءة', 'Reading marks cleared'));
    } catch (error) {
      announce(section, text('تعذر حفظ القراءة. لم نغيّر تقدمك؛ حاول مجددًا.', 'Could not save reading progress. Try again.'));
    }
  }
  function undoReading(section, info) {
    try {
      if (!readingUndo || readingUndo.id !== info.id) return;
      if (readingUndo.owner !== readingOwner() || info.owner !== readingUndo.owner) throw new Error('Reading account changed');
      var state = readingState(), previous = readingUndo.before;
      if (JSON.stringify(state.progress[info.id]) !== JSON.stringify(readingUndo.after.progress[info.id]) || state.library[info.id] !== readingUndo.after.library[info.id]) {
        throw new Error('Reading changed since action');
      }
      ['library','progress'].forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(previous[key],info.id)) state[key][info.id] = previous[key][info.id];
        else delete state[key][info.id];
      });
      core.persistReading(global.localStorage,state);
      readingUndo = null; notifyReading(); render(section,info);
      announce(section,text('تم التراجع عن تسجيل القراءة','Reading progress undone'));
    } catch (error) { announce(section,text('تعذر التراجع. افتح تقدم القراءة للتحقق.', 'Could not undo. Check your reading progress.')); }
  }
  function chapterDiscussion(info, chapter) {
    var host = el('section', 'lf-chapter-discussion');
    host.setAttribute('aria-label', text('نقاش الفصل', 'Chapter discussion'));
    host.appendChild(el('h3', '', text('نقاش الفصل', 'Chapter discussion')));
    var list = el('div', 'lf-chapter-discussion-list'); host.appendChild(list);
    var offset = 0, loading = false, reloadPending = false, loadedIds = new Set();
    var more = button(text('عرض المزيد', 'Load more'), 'lf-chapter-discussion-more', null, function () { load(true); });
    more.textContent = text('عرض المزيد', 'Load more'); more.hidden = true; host.appendChild(more);
    async function load(append) {
      if (loading) return;
      loading = true; more.disabled = true;
      if (!append) { offset = 0; loadedIds.clear(); list.textContent = ''; }
      var status = el('p', 'lf-chapter-discussion-status', text('جارٍ تحميل التقييمات…', 'Loading reviews…')); list.appendChild(status);
      try {
        var backend = global.LorefyBackend;
        var rows = backend && backend.mode === 'live' ? await backend.listChapterReviews(info.id, chapter, offset) : backend && backend.mode === 'demo' ? previewRows(info.id, chapter, offset) : [];
        if (!host.isConnected) return;
        status.remove();
        if (!rows.length && !offset) list.appendChild(el('p', '', text('لا توجد تقييمات بعد. كن أول من يقيّم الفصل.', 'No reviews yet. Be the first to rate this chapter.')));
        rows.forEach(function (review) {
          if (loadedIds.has(review.id)) return;
          loadedIds.add(review.id);
          var row = el('article', 'lf-chapter-reader-review');
          var author = review.profile || {};
          var head = el('header');
          if (/^https?:\/\//i.test(author.avatar || '')) {
            var avatar = el('img'); avatar.src = author.avatar; avatar.alt = ''; avatar.loading = 'lazy'; avatar.onerror = function () { this.remove(); }; head.appendChild(avatar);
          }
          var name = review.is_preview ? el('strong', 'lf-chapter-reader-name', text('معاينة محلية · أنت', 'Local preview · You')) : button(text('فتح حساب القارئ', 'Open reader profile'), 'lf-chapter-reader-name', null, function () {
            global.dispatchEvent(new global.CustomEvent('lorefy:open-reader-profile', { detail:author }));
          }); if (!review.is_preview) { name.textContent = author.name || author.username || text('قارئ', 'Reader'); name.setAttribute('aria-label', text('فتح حساب ', 'Open profile of ') + name.textContent); } head.appendChild(name);
          if (review.rating) { var rating = el('span', 'lf-chapter-reader-rating'); rating.appendChild(icon('feather', 16)); rating.appendChild(el('span', '', review.rating + '/5')); head.appendChild(rating); }
          row.appendChild(head);
          var date = new Date(review.updated_at);
          if (!isNaN(date.getTime())) { var time = el('time', '', date.toLocaleDateString(english() ? 'en' : 'ar')); time.dateTime = date.toISOString(); row.appendChild(time); }
          if (review.body) {
            var comment = el('p', 'lf-chapter-reader-comment', review.body); comment.dir = 'auto';
            if (review.spoiler) { var reveal = el('details', 'lf-chapter-reader-spoiler'); reveal.appendChild(el('summary', '', text('تعليق يحتوي على حرق · إظهار', 'Spoiler comment · Reveal'))); reveal.appendChild(comment); row.appendChild(reveal); }
            else row.appendChild(comment);
          }
          var actions = el('details', 'lf-chapter-reader-actions');
          if (review.is_preview) { list.appendChild(row); return; }
          var menu = el('summary'); menu.setAttribute('aria-label', text('خيارات التقييم', 'Review options')); menu.appendChild(icon('ellipsis', 18)); actions.appendChild(menu);
          var own = backend && backend.user && String(backend.user.id) === String(review.user_id);
          if (own) {
            var remove = button(text('حذف التقييم المنشور', 'Delete published review'), '', 'trash-2', async function () {
              if (!global.confirm(text('حذف تقييمك المنشور لهذا الفصل؟ تبقى ملاحظتك الخاصة محفوظة.', 'Delete your published review? Your private note will remain.'))) return;
              remove.disabled = true;
              try { await backend.deleteChapterReview(review.id); row.remove(); }
              catch (_) { remove.disabled = false; menu.textContent = text('تعذر الحذف؛ حاول مجددًا', 'Unable to delete; try again'); }
            }); remove.appendChild(el('span', '', text('حذف التقييم المنشور', 'Delete published review'))); actions.appendChild(remove);
          } else {
            var reportForm = el('form', 'lf-chapter-report');
            var reason = el('select'); reason.setAttribute('aria-label', text('سبب البلاغ', 'Report reason'));
            [['spam','محتوى مزعج','Spam'],['abuse','إساءة','Abuse'],['harassment','تحرش','Harassment'],['spoiler','حرق غير معلّم','Unmarked spoiler'],['copyright','حقوق نشر','Copyright']].forEach(function (item) { var option = el('option', '', text(item[1],item[2])); option.value = item[0]; reason.appendChild(option); });
            var report = el('button', '', text('إرسال بلاغ', 'Submit report')); report.type = 'submit'; reportForm.appendChild(reason); reportForm.appendChild(report);
            reportForm.addEventListener('submit', async function (event) {
              event.preventDefault(); if (report.disabled) return; report.disabled = true;
              try { await backend.submitReport({targetType:'profile',targetId:review.user_id,reason:reason.value,note:'Chapter review '+review.id+' | '+info.id+' | chapter '+chapter}); report.textContent = text('تم إرسال البلاغ', 'Report submitted'); }
              catch (_) { report.disabled = false; report.textContent = text('تعذر الإرسال · حاول مجددًا', 'Failed · Retry'); }
            }); actions.appendChild(reportForm);
            var block = button(text('حظر القارئ', 'Block reader'), '', 'user-x', async function () {
              block.disabled = true;
              try { await backend.setProfileBlock(review.user_id, true); await load(false); }
              catch (_) { block.disabled = false; block.textContent = text('تعذر الحظر · حاول مجددًا', 'Failed · Retry'); }
            }); block.appendChild(el('span', '', text('حظر القارئ', 'Block reader'))); actions.appendChild(block);
          }
          row.appendChild(actions);
          list.appendChild(row);
        });
        offset += rows.length; more.hidden = rows.length < 20; refreshIcons(list);
      } catch (_) {
        if (!host.isConnected) return;
        status.textContent = text('تعذر تحميل تقييمات الفصل.', 'Unable to load chapter reviews.');
        var retry = button(text('إعادة المحاولة', 'Retry'), '', null, function () { status.remove(); load(append); });
        retry.textContent = text('إعادة المحاولة', 'Retry'); status.appendChild(retry); more.hidden = true;
      } finally { loading = false; more.disabled = false; if (reloadPending && host.isConnected) { reloadPending = false; load(false); } }
    }
    // Wait until the host is mounted; discarded chapter views never receive results.
    global.setTimeout(function () { if (host.isConnected) load(false); }, 0);
    host.reload = function () { if (loading) { reloadPending = true; return; } return load(false); };
    return host;
  }

  function updateSummary(copy, review) {
    copy.querySelector('.lf-chapter-summary')?.remove();
    var summary = el('span', 'lf-chapter-summary');
    // Only say something when there is something: a rating or a note. An unrated row opens the editor on tap.
    if (review && review.rating) { summary.appendChild(icon('feather', 14)); summary.appendChild(el('span', '', text('تقييمك ', 'You rated ') + review.rating + '/5')); }
    if (review && review.comment) { summary.appendChild(icon('message-circle', 14)); if (!review.rating) summary.appendChild(el('span', '', text('علّقت', 'Noted'))); }
    if (summary.childNodes.length) copy.appendChild(summary);
  }
  function editor(section, info, chapter) {
    function currentReader() {
      if (info.owner === readingOwner()) return true;
      feedback(text('تغيّر الحساب. أعد فتح الفصل للمتابعة.', 'Account changed. Reopen the chapter to continue.'), true);
      return false;
    }
    function reflectRating(){
      global.LorefyWorkGuide?.rated(section,chapter,score);
      var copy=form.parentElement?.querySelector('.lf-chapter-copy');
      if(copy)updateSummary(copy,{rating:score,comment:textarea.value.trim()});
    }
    var previous = (readPreview()[info.id] || {})[String(chapter)] || reviewFor(info.id, chapter) || {};
    var score = Number(previous.rating) || 0;
    var form = el('form', 'lf-chapter-editor');
    var heading = el('div', 'lf-chapter-editor-heading');
    var detail = info.chapterDetails[chapter];
    heading.appendChild(el('strong', '', detail && detail.title || 'الفصل ' + chapter));
    heading.appendChild(el('span', '', 'تقييمك وتعليقك')); form.appendChild(heading);
    var stars = el('div', 'lf-chapter-stars lf-rating-scale'); stars.setAttribute('role', 'group'); stars.setAttribute('aria-label', text('تقييم الفصل من 5', 'Chapter rating out of 5'));
    var scoreText = el('span', 'lf-chapter-score-text');
    var slider = el('input'); slider.type = 'range'; slider.min = 0; slider.max = 5; slider.step = 0.25; slider.value = score;
    slider.setAttribute('aria-label', text('تقييم الفصل من 5', 'Chapter rating out of 5'));
    function paintRating() {
      var caption = score ? score.toFixed(2) + text(' من 5', ' out of 5') : text('اختر تقييمك', 'Choose a rating');
      scoreText.textContent = caption; slider.setAttribute('aria-valuetext', caption);
      slider.setAttribute('style', '--rating-progress:' + (score / 5 * 100) + '%');
    }
    slider.addEventListener('input', function () { score = Number(slider.value); paintRating(); });
    stars.appendChild(slider);
    var ticks = el('div', 'lf-rating-scale-labels'); ticks.setAttribute('aria-hidden', 'true');
    [0,1,2,3,4,5].forEach(function (n) { ticks.appendChild(el('span', '', String(n))); }); stars.appendChild(ticks);
    paintRating();
    var ratingLine = el('div', 'lf-chapter-rating-line'); ratingLine.appendChild(stars); ratingLine.appendChild(scoreText); form.appendChild(ratingLine);
    var noteLabel = el('label', 'lf-chapter-note-label', 'تعليقك');
    var textarea = el('textarea', 'lf-chapter-note'); textarea.maxLength = 1000;
    textarea.setAttribute('aria-label', text('تعليقك على الفصل', 'Your chapter comment'));
    textarea.placeholder = 'رأيك في هذا الفصل'; textarea.value = previous.comment || '';
    noteLabel.appendChild(textarea); form.appendChild(noteLabel);
    var options = el('div', 'lf-chapter-editor-options');
    var spoilerLabel = el('label', 'lf-chapter-spoiler');
    var spoiler = el('input'); spoiler.type = 'checkbox'; spoiler.checked = !!previous.spoiler;
    spoilerLabel.appendChild(spoiler); spoilerLabel.appendChild(el('span', '', 'يحتوي على حرق'));
    options.appendChild(spoilerLabel); options.appendChild(el('small', '', text('التقييم المنشور يظهر في هذا الفصل فقط', 'Published reviews appear only in this chapter'))); form.appendChild(options);
    var quote = button(text('احتفظ باقتباس من هذا الفصل','Save a quote from this chapter') + ' · ' + chapter, 'lf-chapter-quote-action', 'quote', function () {
      if (global.LorefyReadingDiary) global.LorefyReadingDiary.open({ workId: info.id, compose: 'quote', anchorType: 'chapter', anchorValue: chapter });
    });
    quote.appendChild(el('span', '', text('احتفظ باقتباس من هذا الفصل','Save a quote from this chapter'))); form.appendChild(quote);
    var actions = el('div', 'lf-chapter-editor-actions');
    var privateSave = button(text('حفظ خاص', 'Save privately'), 'lf-chapter-private-save', 'lock-keyhole', function () {
      if (!currentReader()) return;
      var updated = core.save(read(), info.id, chapter, score, textarea.value, spoiler.checked, Date.now(), info.baseline ? 0 : info.total);
      if (!updated || !write(updated)) { feedback(text('تعذر الحفظ؛ اختر تقييمًا أو اكتب تعليقًا.', 'Choose a rating or write a comment to save.'), true); return; }
      reflectRating();
      feedback(text('حُفظت ملاحظتك الخاصة ولم تُنشر.', 'Saved privately. Not published.'));
    });
    privateSave.appendChild(el('span', '', text('حفظ خاص', 'Save privately'))); actions.appendChild(privateSave);
    var cancel = button(text('إلغاء', 'Cancel'), '', null, function () {
      expanded = 0; render(section, info);
      section.querySelector('.lf-chapter-row[data-chapter="'+chapter+'"]')?.focus();
    });
    cancel.textContent = text('إلغاء', 'Cancel'); actions.appendChild(cancel);
    var demo = global.LorefyBackend && global.LorefyBackend.mode === 'demo';
    var saveLabel = text('إضافة للفصل', 'Add to chapter');
    var save = el('button', 'lf-chapter-save', saveLabel); save.type = 'submit'; actions.appendChild(save);
    form.appendChild(actions);
    var resultStatus = el('p', 'lf-chapter-publish-status'); resultStatus.setAttribute('role', 'status'); resultStatus.setAttribute('aria-live', 'polite'); form.appendChild(resultStatus);
    if (demo) resultStatus.textContent = text('معاينة محلية: الإضافة تظهر هنا فقط ولا تصل للمستخدمين.', 'Local preview: additions appear here only, not to other users.');
    function feedback(message, error) { resultStatus.textContent = message; resultStatus.setAttribute('data-kind', error ? 'error' : 'success'); }
    var publishing = false;
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (publishing || !currentReader()) return;
      var updated = core.save(read(), info.id, chapter, score, textarea.value, spoiler.checked, Date.now(), info.baseline ? 0 : info.total);
      if (!updated) { feedback(text('اختر تقييمًا أو اكتب تعليقًا أولًا.', 'Choose a rating or write a comment first.'), true); return; }
      var backend = global.LorefyBackend;
      if (!backend || (backend.mode !== 'live' && backend.mode !== 'demo')) { feedback(text('سجّل الدخول لإضافة تعليق للفصل. يمكنك الحفظ الخاص.', 'Sign in to add a chapter comment. You can save privately.'), true); return; }
      publishing = true;
      save.textContent = text('جارٍ الإضافة...', 'Adding...');
      form.setAttribute('aria-busy', 'true');
      Array.from(form.elements).forEach(function (control) { control.disabled = true; });
      try {
        if (backend.mode === 'demo') {
          var preview = core.save(readPreview(), info.id, chapter, score, textarea.value, spoiler.checked, Date.now(), info.baseline ? 0 : info.total);
          if (!preview || !writePreview(preview)) throw new Error('preview_save_failed');
        } else {
          await backend.publishChapterReview(info.id, chapter, score, textarea.value, spoiler.checked);
          if (!currentReader()) return;
          // Preserve other chapter edits made while the network request was pending.
          var latest = read();
          latest[info.id] = Object.assign({}, latest[info.id], { [chapter]: updated[info.id][chapter] });
          write(latest);
        }
        if (!form.isConnected) return;
        if(backend.mode!=='demo')reflectRating();
        var discussion = form.parentElement.querySelector('.lf-chapter-discussion');
        if (discussion) await discussion.reload();
        feedback(backend.mode === 'demo' ? text('أُضيف للنقاش محليًا في المعاينة فقط.', 'Added locally to the chapter preview only.') : text('أُضيف تعليقك إلى نقاش الفصل فقط.', 'Added to this chapter discussion only.'));
      } catch (_) { feedback(text('تعذرت الإضافة. تعليقك لم يُفقد؛ حاول مجددًا.', 'Unable to add. Your comment is still here; try again.'), true); }
      finally { publishing = false; save.textContent = saveLabel; form.setAttribute('aria-busy', 'false'); Array.from(form.elements).forEach(function (control) { control.disabled = false; }); }
    });
    return form;
  }

  function focusChapterEditor(section) {
    var editor = section.querySelector('.lf-chapter-editor');
    if (!editor) return;
    editor.querySelector('input[type="range"]')?.focus({preventScroll:true});
    editor.closest('.lf-chapter-item')?.scrollIntoView({block:'start',behavior:'instant'});
  }
  function readingLabel(info,count) {
    return count > info.total ? text('وصلت للفصل ','Read through chapter ') + count : count + ' / ' + info.total;
  }
  function render(section, info) {
    section.textContent = '';
    var reviews = Object.assign({}, read()[info.id] || {}, readPreview()[info.id] || {});
    var header = el('div', 'lf-chapter-heading');
    var title = el('div', 'lf-chapter-heading-copy');
    title.appendChild(el('h2', '', text('الفصول','Chapters')));
    title.appendChild(el('span', 'lf-chapter-total', info.total ? info.total + text(' فصل',info.total===1?' chapter':' chapters') : info.catalogState === 'loading' ? text('جارٍ تحميل الفصول','Loading chapters') : text('العدد غير متوفر','Chapter count unavailable')));
    if (info.baseline && info.total === info.baseline.count) {
      title.lastChild.textContent = text('موثّق حتى الفصل ', 'Verified through chapter ') + info.total;
    }
    header.appendChild(title);
    var recent = core.latestReviewChapter(reviews, info.baseline ? 0 : info.total);
    if (recent) {
      var resume = button(text('العودة إلى آخر فصل قيّمته، الفصل ','Last rated chapter ')+recent, 'lf-chapter-resume', 'bookmark', function () {
        global.LorefyWorkGuide?.reset(section);selected = recent; expanded = recent; render(section, info);
        focusChapterEditor(section);
      });
      resume.removeAttribute('aria-label'); resume.appendChild(el('span', '', text('آخر تقييم · الفصل ','Last rated · ')+recent)); header.appendChild(resume);
    }
    section.appendChild(header);
    if (info.total) {
      var state;
      try { state = readingState(); } catch (_) { state = {library:{},progress:{}}; }
      var next = core.nextUnread(state.progress[info.id],info.total);
      var readCount = info.baseline ? readThrough(info) : next ? next - 1 : info.total;
      var reading = el('div','lf-chapter-reading');
      var readingCopy = el('div','lf-chapter-reading-copy');
      readingCopy.appendChild(el('strong','',text('تقدم القراءة','Reading progress')));
      readingCopy.appendChild(el('span','',readingLabel(info,readCount)));
      var meter = el('progress'); meter.max=info.total; meter.value=readCount;
      meter.setAttribute('aria-label',text('الفصول المقروءة','Chapters read')); readingCopy.appendChild(meter); reading.appendChild(readingCopy);
      var readingActions = el('div','lf-chapter-reading-actions');
      {
        var continueButton = button(text('الفصل التالي','Next chapter'),'',doc.documentElement.lang === 'en' ? 'arrow-right' : 'arrow-left',function () {
          var latest;
          try { latest=core.nextUnread(readingState().progress[info.id],info.total); } catch (_) { return; }
          if (!latest) { refreshReading(section,info); return; }
          global.LorefyWorkGuide?.reset(section);selected=latest; expanded=latest; render(section,info);
          var target=section.querySelector('.lf-chapter-item.is-expanded'); if(target) target.scrollIntoView({block:'start'});
        });
        continueButton.removeAttribute('aria-label'); continueButton.dataset.readingAction='continue'; continueButton.hidden=!next;
        continueButton.appendChild(el('span','',text('الفصل التالي','Next chapter') + ' · ' + next)); readingActions.appendChild(continueButton);
        var allButton=button(text('قرأت كل الفصول المتاحة','Mark all available chapters read'),'','check-check',function () { saveReading(section,info,info.total); });
        allButton.removeAttribute('aria-label'); allButton.dataset.readingAction='all'; allButton.hidden=!next;
        allButton.appendChild(el('span','',text('قرأت كل المتاح','Mark all read'))); readingActions.appendChild(allButton);
      }
      if(readingUndo && readingUndo.id===info.id && readingUndo.owner===readingOwner()) {
        var undoButton=button(text('تراجع عن تسجيل القراءة','Undo reading progress'),'','undo-2',function(){undoReading(section,info);});
        undoButton.dataset.readingAction='undo';
        undoButton.appendChild(el('span','',text('تراجع','Undo'))); readingActions.appendChild(undoButton);
      }
      reading.appendChild(readingActions); section.appendChild(reading);
    } else {
      readCount = readThrough(info);
      if (readCount) {
        var reached = el('div','lf-chapter-reading');
        var reachedCopy = el('div','lf-chapter-reading-copy');
        reachedCopy.appendChild(el('strong','',text('تقدم القراءة','Reading progress')));
        reachedCopy.appendChild(el('span','',text('وصلت للفصل ','Read through chapter ') + readCount));
        reached.appendChild(reachedCopy); section.appendChild(reached);
      }
    }
    var controls = el('div', 'lf-chapter-controls');
    var jump = el('form', 'lf-chapter-jump'); jump.id = 'lf-chapter-jump';
    var input = el('input'); input.type = 'text'; input.inputMode = 'numeric'; input.enterKeyHint = 'go'; input.autocomplete = 'off';
    if (info.total) {
      // Ranges of ten as a sideways row of chips; the current one is centred and a read range is ticked.
      var ranges = el('div', 'lf-chapter-ranges'); ranges.setAttribute('role', 'group'); ranges.setAttribute('aria-label', text('نطاق الفصول', 'Chapter range'));
      var activeStart = core.range(info.total, selected).start, activeChip = null;
      for (var start = 1; start <= info.total; start += 10) {
        (function (first) {
          var end = Math.min(first + 9, info.total);
          var chip = el('button', 'lf-chapter-range-chip' + (end <= readCount ? ' is-read' : ''), first === end ? String(first) : first + '–' + end);
          chip.type = 'button'; chip.dir = 'ltr'; chip.dataset.last = String(end); chip.setAttribute('aria-pressed', String(first === activeStart));
          chip.addEventListener('click', function () {
            if (first === activeStart) return;
            selected = first; expanded = 0; render(section, info);
            section.querySelector('.lf-chapter-range-chip[aria-pressed="true"]')?.focus({preventScroll:true});
          });
          if (first === activeStart) activeChip = chip;
          ranges.appendChild(chip);
        })(start);
      }
      controls.appendChild(ranges);
      if (activeChip) global.requestAnimationFrame(function () {
        if (!ranges.isConnected) return;
        var box = ranges.getBoundingClientRect(), chipBox = activeChip.getBoundingClientRect();
        ranges.scrollLeft += chipBox.left + chipBox.width / 2 - (box.left + box.width / 2);
      });
      var jumpToggle = button(text('الانتقال إلى رقم فصل','Jump to chapter'), 'lf-chapter-jump-toggle', 'hash', function () {
        jump.hidden = !jump.hidden;
        jumpToggle.setAttribute('aria-expanded', String(!jump.hidden));
        if (!jump.hidden) input.focus();
        else if (jump.dataset.pendingCatalog) {
          render(section, info);
          section.querySelector('.lf-chapter-jump-toggle')?.focus({preventScroll:true});
        }
      });
      jumpToggle.setAttribute('aria-controls', jump.id);
      jumpToggle.setAttribute('aria-expanded', 'false'); controls.appendChild(jumpToggle);
      jump.hidden = true;
    }
    input.placeholder = text('رقم الفصل','Chapter number'); input.setAttribute('aria-label', input.placeholder);
    input.addEventListener('input',function(){input.removeAttribute('aria-invalid');});
    jump.appendChild(input);
    var go = el('button', '', text('انتقال','Go')); go.type = 'submit'; jump.appendChild(go);
    jump.addEventListener('submit', function (event) {
      event.preventDefault();
      var destination = core.parseJump(input.value, info.baseline ? 0 : info.total);
      if (!destination) {
        input.setAttribute('aria-invalid','true'); input.focus();
        announce(section,text('أدخل رقم فصل صحيحًا','Enter a valid chapter number.')); return;
      }
      selected = destination; expanded = selected; render(section, info);
      focusChapterEditor(section);
    });
    controls.appendChild(jump); section.appendChild(controls);
    var list = el('div', 'lf-chapter-list');
    var chapters = core.visibleChapters(info.total, selected, info.numbers, reviews);
    // A publisher snapshot is a lower bound. Keep newer personal entries
    // visible without inventing a verified range or changing the public count.
    if (!info.total || info.baseline) {
      [expanded, readCount].concat(core.knownChapters(reviews)).forEach(function (n) {
        if (n > info.total && chapters.indexOf(n) < 0) chapters.push(n);
      });
    }
    chapters.sort(function (a, b) { return a - b; });
    if (!chapters.length) {
      var empty = info.catalogState === 'loading' ? text('جاري تحميل قائمة الفصول…','Loading chapter list…') :
        info.catalogState === 'error' ? text('تعذر تحميل الفصول. حاول مجددًا.', 'Could not load chapters. Try again.') :
        text('لا تتوفر قائمة فصول موثّقة لهذا العمل بعد. أدخل رقم الفصل لتسجيل تقدّمك.', 'No verified list yet. Enter a chapter number to track your progress.');
      list.appendChild(el('p', 'lf-chapter-unavailable', empty));
    }
    chapters.forEach(function (chapter) {
      (function (number) {
        var item = el('div', 'lf-chapter-item' + (expanded === number ? ' is-expanded' : ''));
        item.classList.toggle('is-read', number <= readCount); if (info.total) item.classList.toggle('is-next', number === next);
        var row = button(text('الفصل ','Chapter ') + number + (expanded === number ? text('، إغلاق التقييم',', close review') : text('، فتح التقييم والتعليق',', open review and discussion')), 'lf-chapter-row', null, function () {
          expanded = expanded === number ? 0 : number; selected = number; render(section, info);
          if (expanded) focusChapterEditor(section);
          else { var restored=section.querySelector('.lf-chapter-row[data-chapter="'+number+'"]'); if(restored)restored.focus({preventScroll:true}); }
        });
        // Let the visible number, title and rating name the row. Hidden spoilers stay hidden.
        row.removeAttribute('aria-label');
        row.dataset.chapter = String(number);
        row.setAttribute('aria-expanded', expanded === number ? 'true' : 'false');
        var art = el('span', 'lf-chapter-art'); art.setAttribute('aria-hidden', 'true');
        var chapterImage = el('img'); chapterImage.loading = 'lazy'; chapterImage.decoding = 'async';
        chapterImage.referrerPolicy = 'no-referrer';
        chapterImage.onload = function () { this.style.display = ''; };
        chapterImage.alt = text('غلاف العمل', 'Work cover');
        chapterImage.onerror = function () {
          this.parentElement?.classList.remove('has-chapter-image');
          if (this.dataset.chapterImage && info.cover && this.getAttribute('src') !== info.cover) {
            this.dataset.chapterImage = ''; this.src = info.cover; this.alt = text('غلاف العمل', 'Work cover');
            art.classList.remove('has-chapter-image');
          } else this.style.display = 'none';
        };
        if (info.cover) chapterImage.src = info.cover;
        art.appendChild(chapterImage);
        // Until real chapter art arrives the tile shows the chapter number, not the work cover again.
        art.insertBefore(el('span', 'lf-chapter-art-number', String(number)), chapterImage);
        row.appendChild(art);
        var copy = el('span', 'lf-chapter-copy');
        var numberLine = el('span', 'lf-chapter-number', text('الفصل ','Chapter ') + number);
        if (info.total && number === next) numberLine.appendChild(el('span', 'lf-chapter-next-badge', text('التالي', 'Up next')));
        copy.appendChild(numberLine);
        var headline = el('span', 'lf-chapter-title');
        headline.dir = 'auto'; copy.appendChild(headline);
        copy.appendChild(el('span', 'lf-chapter-meta', ''));
        copy.appendChild(el('span', 'lf-chapter-date', '')); row.appendChild(copy);
        updateChapterTitle(row, info.chapterDetails[number] && info.chapterDetails[number].title, !!(metadata && metadata.sourceFor(info.id)));
        var review = reviews[String(number)] || null;
        updateSummary(copy,review);
        row.appendChild(icon('chevron-down', 16));
        item.appendChild(row);
        {
          // A round check beside the row: one tap marks everything up to here; tapping the last read chapter unmarks it.
          var last = number === readCount;
          var mark=button(last ? text('إلغاء قراءة الفصل ','Unmark chapter ') + number : text('قرأت حتى الفصل ','Read through chapter ') + number,'lf-chapter-read-mark','check',function(){saveReading(section,info,number === readThrough(info) ? number - 1 : number);});
          mark.setAttribute('aria-pressed',String(number<=readCount));
          item.appendChild(mark);
        }
        if (expanded === number) { item.appendChild(editor(section, info, number)); item.appendChild(chapterDiscussion(info, number)); }
        list.appendChild(item);
      })(chapter);
    });
    section.appendChild(list);
    global.LorefyWorkGuide?.attach(section,info,reviews,readCount,selected,function(n,browseOnly){
      selected=n;expanded=browseOnly?0:n;render(section,info);
      if(browseOnly){
        var target=section.querySelector('.lf-chapter-row[data-chapter="'+n+'"]')||section.querySelector('.lf-chapter-row');
        if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
        return;
      }
      var row=section.querySelector('.lf-chapter-item.is-expanded .lf-chapter-row');
      if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
    });
    if (!info.total && (info.catalogState === 'error' || info.catalogState === 'ready')) {
      var retry = button(text('إعادة المحاولة','Try again'), 'lf-chapter-retry', 'rotate-cw', function () { resolveCatalog(section, info, true); });
      retry.appendChild(el('span', '', text('إعادة المحاولة','Try again'))); section.appendChild(retry);
    }
    enrichRows(section, info, chapters);
    var footer = el('div', 'lf-chapter-footer');
    var diary = button(text('عرض سجل القراءة لهذا العمل','Open reading log'), '', 'notebook-pen', function () {
      if (global.LorefyReadingDiary) global.LorefyReadingDiary.open({ workId: info.id });
    });
    diary.appendChild(el('span', '', text('سجل القراءة','Reading log'))); footer.appendChild(diary);
    var source = metadata && metadata.sourceFor(info.id);
    if (source) {
      var credit = el('a', 'lf-chapter-credit', text('عناوين وأغلفة الفصول: ', 'Chapter titles and art: ') + source.label);
      credit.href = 'https://' + source.domain + '.fandom.com/wiki/Category:Chapters';
      credit.target = '_blank'; credit.rel = 'noopener noreferrer'; footer.appendChild(credit);
    }
    if (info.baseline && info.total === info.baseline.count) {
      var publisher = el('a', 'lf-chapter-credit', info.baseline.label + ' · ' + info.baseline.checkedAt);
      publisher.href = info.baseline.countSourceUrl;
      publisher.target = '_blank'; publisher.rel = 'noopener noreferrer'; footer.appendChild(publisher);
    }
    section.appendChild(footer);
    var status = el('span', 'lf-chapter-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); section.appendChild(status);
    refreshIcons(section);
  }

  function resolveCatalog(section, info, retry) {
    if (!metadata || !metadata.canLoadCatalog(info.id) || info.catalogState === 'loading') return;
    info.catalogState = 'loading'; section.setAttribute('aria-busy', 'true');
    if (!info.total || retry) render(section, info);
    function refreshCatalog() {
      if (section.querySelector('.lf-chapter-editor')) return;
      // A late catalog must not replace the number field while a reader is typing.
      var jump = section.querySelector('.lf-chapter-jump');
      if (jump && !jump.hidden && (jump.matches(':focus-within') || jump.querySelector('input')?.value || section.querySelector('.lf-chapter-jump-toggle'))) {
        jump.dataset.pendingCatalog = 'true';
        return;
      }
      render(section, info);
    }
    metadata.loadCatalog(info.id, global.fetch.bind(global), retry).then(function (catalog) {
      if (!section.isConnected || activeWork !== info.id) return;
      var priorTotal = info.total;
      info.total = Math.max(info.total, catalog.total);
      info.numbers = catalog.total >= priorTotal ? catalog.numbers : null;
      info.catalogState = 'ready'; section.dataset.total = String(info.total);
      section.setAttribute('aria-busy', 'false');
      // Keep the application-wide progress counter in sync with the verified list.
      if (catalog.total > priorTotal) {
        global.LorefyChapterData = global.LorefyChapterData || {};
        global.LorefyChapterData[info.id] = Object.assign({}, global.LorefyChapterData[info.id] || {}, {
          chapters: info.total, latestChapter: info.total, sourceUrl: catalog.sourceUrl
        });
        global.dispatchEvent(new CustomEvent('lorefy:chapter-metadata', {detail: {id: info.id}}));
      }
      refreshCatalog();
    }).catch(function () {
      if (!section.isConnected || activeWork !== info.id) return;
      info.catalogState = 'error'; section.setAttribute('aria-busy', 'false');
      refreshCatalog();
    });
  }

  function updateChapterTitle(row, value, loading) {
    var headline = row.querySelector('.lf-chapter-title');
    var title = String(value || '').trim();
    row.dataset.titleState = title ? 'ready' : loading ? 'loading' : 'missing';
    headline.hidden = !title && !loading;
    headline.textContent = title || (loading ? text('جارٍ تحميل عنوان الفصل…', 'Loading chapter title…') : '');
  }

  function enrichRows(section, info, chapters) {
    if (!metadata || !metadata.sourceFor(info.id) || !chapters.length) return;
    var rangeKey = chapters.join(','); section.dataset.range = rangeKey;
    metadata.load(info.id, chapters, global.fetch.bind(global)).then(function (details) {
      if (!section.isConnected || section.dataset.range !== rangeKey) return;
      Object.assign(info.chapterDetails, details);
      chapters.forEach(function (number) {
        var row = section.querySelector('.lf-chapter-row[data-chapter="' + number + '"]');
        var detail = details[number];
        if (!row) return;
        updateChapterTitle(row, detail && detail.title, false);
        var extra = [];
        if (detail && detail.volume) extra.push((english() ? 'Volume ' : 'المجلد ') + detail.volume);
        if (detail && detail.pages) extra.push(detail.pages + (english() ? ' pages' : ' صفحة'));
        row.querySelector('.lf-chapter-meta').textContent = extra.join(' · ');
        row.querySelector('.lf-chapter-date').textContent = detail && detail.date ? metadata.displayDate(detail.date, english() ? 'en' : 'ar') : '';
        var image = row.querySelector('.lf-chapter-art img');
        if (detail && detail.image && !(global.LorefyRightsSafeMedia && global.LorefyRightsSafeMedia.enabled())) {
          var mediated = global.LorefyDataProxy ? global.LorefyDataProxy.mediaUrl(detail.image) : detail.image;
          image.dataset.chapterImage = '1'; image.src = mediated; image.alt = text('غلاف الفصل ', 'Chapter cover ') + number;
          row.querySelector('.lf-chapter-art').classList.add('has-chapter-image');
        }
        var editorTitle = row.parentNode.querySelector('.lf-chapter-editor-heading strong');
        if (editorTitle && detail && detail.title) editorTitle.textContent = detail.title;
      });
    }).catch(function () {
      if (!section.isConnected || section.dataset.range !== rangeKey) return;
      section.querySelectorAll('.lf-chapter-row').forEach(function (row) {
        var detail = info.chapterDetails[row.dataset.chapter];
        updateChapterTitle(row, detail && detail.title, false);
      });
    });
  }

  function workMenuShift(rect, top, bottom) {
    return Math.max(top - rect.top, Math.min(0, bottom - rect.bottom));
  }
  function enhanceActions(actions) {
    if (!actions) return;
    function addReview(toolbar, reviewTarget) {
      var review = button(text('مراجعة العمل','Review work'), 'lf-chapter-quick-review', 'pen-line', function () {
        var target=doc.querySelector('.lf-detail-actions [data-lorefy-action="write-review"], .lf-detail-actions .lf-review-action-button');
        if(target) target.click();
      });
      review.appendChild(el('span', '', text('مراجعة','Review')));
      toolbar.insertBefore(review, toolbar.querySelector('.lf-chapter-more'));
      refreshIcons(review);
    }
    var toolbar = actions.parentNode.querySelector('.lf-chapter-quick-actions');
    var reviewTarget = actions.querySelector('[data-lorefy-action="write-review"], .lf-review-action-button');
    if (toolbar) {
      if (reviewTarget && !toolbar.querySelector('.lf-chapter-quick-review')) addReview(toolbar, reviewTarget);
      var target = actions.querySelector('button:first-child');
      var label = toolbar.querySelector('.lf-chapter-quick-add span');
      var action=toolbar.querySelector('.lf-chapter-quick-add');
      if(target && action && label && label.textContent!==target.textContent.trim()){
        label.textContent=target.textContent.trim();
        action.setAttribute('aria-label',label.textContent);
        action.setAttribute('title',label.textContent);
      }
      return;
    }
    actions.classList.add('lf-chapter-actions-ready');
    toolbar = el('div', 'lf-chapter-quick-actions');
    var addTarget = actions.querySelector('button:first-child');
    if (addTarget) {
      var addLabel=addTarget.textContent.trim()||text('إضافة للمكتبة','Add to library');
      var add = button(addLabel, 'lf-chapter-quick-add', 'bookmark-plus', function () {
        var target=doc.querySelector('.lf-detail-actions button:first-child'); if(target) target.click();
      });
      add.appendChild(el('span', '', addLabel)); toolbar.appendChild(add);
    }
    if (reviewTarget) addReview(toolbar, reviewTarget);
    var menuSize;
    function fitMenu() {
      var menu = toolbar.querySelector('.lf-chapter-more-menu');
      if (!menu || !menu.isConnected) { dismissMenu(); return; }
      menu.style.setProperty('--lf-menu-shift', '0px');
      var viewport = global.visualViewport, host = toolbar.closest('.lf-app'), bounds = host && host.getBoundingClientRect();
      var top = Math.max(viewport ? viewport.offsetTop : 0, bounds ? bounds.top : 0) + 12;
      var bottom = Math.min(viewport ? viewport.offsetTop + viewport.height : global.innerHeight, bounds ? bounds.bottom : global.innerHeight) - 12;
      menu.style.setProperty('--lf-menu-height', Math.max(100, bottom - top) + 'px');
      // A scale-in animation changes the visual bounds, not the final menu height.
      var anchor = menu.getBoundingClientRect().top;
      menu.style.setProperty('--lf-menu-shift', workMenuShift({top:anchor,bottom:anchor+menu.offsetHeight}, top, bottom) + 'px');
    }
    function dismissMenu(event) {
      if (event && toolbar.contains(event.target)) return;
      var openMenu = toolbar.querySelector('.lf-chapter-more-menu');
      if (menuSize) { menuSize.disconnect(); menuSize=null; }
      if (openMenu) openMenu.remove();
      more.setAttribute('aria-expanded', 'false');
      doc.removeEventListener('pointerdown', dismissMenu);
      global.removeEventListener('resize', fitMenu);
      doc.removeEventListener('scroll', fitMenu, true);
      if(global.visualViewport)global.visualViewport.removeEventListener('resize',fitMenu);
    }
    var more = button(text('المزيد من خيارات العمل','More work options'), 'lf-chapter-more', 'ellipsis', function () {
      var menu = toolbar.querySelector('.lf-chapter-more-menu');
      if (menu) { dismissMenu(); return; }
      menu = el('div', 'lf-chapter-more-menu'); menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label',text('خيارات العمل','Work options'));
      [[text('تقييم الشخصيات','Rate characters'), '.lf-character-action-button:not(.lf-topchars-action-button)', 'users'],
        [text('تغيير الغلاف','Change cover'), 'button[title="تغيير الغلاف"],button[title="Change cover"]', 'image'],
        [text('ترتيب الشخصيات','Character rankings'), '.lf-topchars-action-button', 'list-ordered']].forEach(function (choice) {
        var target = actions.querySelector(choice[1]); if (!target) return;
        var item = button(choice[0], '', choice[2], function () { dismissMenu(); more.focus(); target.click(); });
        item.setAttribute('role', 'menuitem'); item.appendChild(el('span', '', choice[0])); menu.appendChild(item);
      });
      var discussLabel = text('ناقش في المجتمع', 'Discuss in community');
      var discussItem = button(discussLabel, 'lf-work-discuss-action', 'message-square-plus', function () {
        dismissMenu();
        var titleEl = doc.querySelector('.lf-detail-content h1');
        var posterEl = doc.querySelector('.lf-detail-content .lf-work-poster img, .lf-detail-content img.lf-work-poster');
        var params = new URLSearchParams(global.location ? global.location.search : '');
        var wid = params.get('novel') || params.get('work') || '';
        var detail = { kind:'work', workId:wid, title:titleEl ? titleEl.textContent.trim() : '', image:posterEl ? (posterEl.getAttribute('src') || '') : '' };
        if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
          global.dispatchEvent(new global.CustomEvent('lorefy:compose-work', { detail:detail }));
        }
      });
      discussItem.setAttribute('role', 'menuitem');
      discussItem.appendChild(el('span', '', discussLabel));
      menu.appendChild(discussItem);
      var quoteLabel = text('حفظ اقتباس سريع', 'Save quick quote');
      var quoteItem = button(quoteLabel, 'lf-work-quick-quote-action', 'quote', function () {
        dismissMenu();
        if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
          global.dispatchEvent(new global.CustomEvent('lorefy:quick-quote', { detail: {} }));
        }
      });
      quoteItem.setAttribute('role', 'menuitem');
      quoteItem.appendChild(el('span', '', quoteLabel));
      menu.appendChild(quoteItem);
      toolbar.appendChild(menu); refreshIcons(menu); doc.addEventListener('pointerdown', dismissMenu);
      // The share action is appended after the menu is opened.
      if(global.ResizeObserver){menuSize=new global.ResizeObserver(fitMenu);menuSize.observe(menu);}
      fitMenu();global.addEventListener('resize',fitMenu);doc.addEventListener('scroll',fitMenu,true);
      if(global.visualViewport)global.visualViewport.addEventListener('resize',fitMenu);
      more.setAttribute('aria-expanded', 'true');
      var first = menu.querySelector('button'); if (first) first.focus();
    });
    more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
    toolbar.appendChild(more);
    var synopsis = actions.parentNode.querySelector('.lf-detail-scores');
    var relations = actions.parentNode.querySelector('.lf-work-relations');
    var slot=actions.parentNode.querySelector('.lf-work-action-slot');
    if(slot)slot.appendChild(toolbar);else actions.parentNode.insertBefore(toolbar, relations || synopsis && synopsis.nextElementSibling || actions);
    refreshIcons(toolbar);
    toolbar.addEventListener('keydown', function (event) {
      var menu=toolbar.querySelector('.lf-chapter-more-menu');if(!menu)return;
      if(event.key==='Escape'){event.preventDefault();dismissMenu();more.focus();return;}
      var items=Array.from(menu.querySelectorAll('[role="menuitem"]')),index=items.indexOf(event.target),next=index;
      if(event.key === 'ArrowDown')next=(index+1)%items.length;
      else if(event.key === 'ArrowUp')next=(index+items.length-1)%items.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=items.length-1;
      else return;
      if(items[next]){event.preventDefault();items[next].focus();}
    });
    toolbar.addEventListener('focusout',function(event){
      if(event.relatedTarget&&!toolbar.contains(event.relatedTarget))dismissMenu();
    });
  }

  function refreshReading(section, info) {
    var reading=section.querySelector('.lf-chapter-reading'), state;
    if (!reading || !info.total) return;
    try { state=readingState(); } catch (_) { return; }
    var next=core.nextUnread(state.progress[info.id],info.total), count=next?next-1:info.total;
    var copy=reading.querySelector('.lf-chapter-reading-copy > span'), meter=reading.querySelector('progress');
    if (info.baseline) count=readThrough(info);
    global.LorefyWorkGuide?.sync(section,count);
    var label=readingLabel(info,count);
    if (copy && copy.textContent!==label) copy.textContent=label;
    if (meter && meter.value!==Math.min(count,info.total)) meter.value=Math.min(count,info.total);
    var proceed=reading.querySelector('[data-reading-action="continue"]');
    if (proceed) {
      proceed.hidden=!next;
      var caption=proceed.querySelector('span'), value=text('الفصل التالي','Next chapter')+' · '+next;
      if (caption && caption.textContent!==value) caption.textContent=value;
    }
    var all=reading.querySelector('[data-reading-action="all"]'); if (all) all.hidden=!next;
    var undo=reading.querySelector('[data-reading-action="undo"]');
    if (undo) undo.hidden=!(readingUndo && readingUndo.owner===readingOwner() && readingUndo.id===info.id &&
      state.library[info.id]===readingUndo.after.library[info.id] &&
      JSON.stringify(state.progress[info.id])===JSON.stringify(readingUndo.after.progress[info.id]));
    section.querySelectorAll('.lf-chapter-item').forEach(function (item) {
      var row=item.querySelector('.lf-chapter-row'), mark=item.querySelector('.lf-chapter-read-mark');
      if (!row || !mark) return;
      var number=Number(row.dataset.chapter), read=number<=count, pressed=String(read);
      if (mark.getAttribute('aria-pressed')!==pressed) mark.setAttribute('aria-pressed',pressed);
      item.classList.toggle('is-read',read);
      if (item.classList.contains('is-next')!==(number===next)) {
        item.classList.toggle('is-next',number===next);
        var line=row.querySelector('.lf-chapter-number'), badge=line&&line.querySelector('.lf-chapter-next-badge');
        if (badge && number!==next) badge.remove();
        else if (line && !badge && number===next) line.appendChild(el('span','lf-chapter-next-badge',text('التالي','Up next')));
      }
    });
    section.querySelectorAll('.lf-chapter-range-chip').forEach(function (chip) {
      chip.classList.toggle('is-read',Number(chip.dataset.last)<=count);
    });
  }
  function enhance() {
    if (readingUndo && readingUndo.owner !== readingOwner()) readingUndo = null;
    var content=doc.querySelector('.lf-detail-page .lf-detail-content');
    var actions=content&&content.querySelector('.lf-detail-actions');
    if(actions)enhanceActions(actions);
    var info = context();
    if (!actions) return;
    if (!info) {
      var stale=content.querySelector('.lf-chapter-section');
      if(stale){stale.remove();content.dispatchEvent(new Event('lorefy:work-chapters'));}
      return;
    }
    var section = info.content.querySelector('.lf-chapter-section');
    if (section && section.dataset.workId === info.id && Number(section.dataset.total) === info.total && section.dataset.owner === info.owner) {
      refreshReading(section,info); return;
    }
    if (activeWork !== info.id || section && section.dataset.owner !== info.owner) {
      activeWork = info.id; selected = 1; expanded = 0;
      if(info.total)try{selected=core.nextUnread(readingState().progress[info.id],info.total)||info.total;}catch(_){}
    }
    if (section) section.remove();
    section = el('section', 'lf-chapter-section'); section.dataset.workId = info.id;
    section.dataset.owner = info.owner;
    section.dataset.total = String(info.total); section.id='lf-work-panel-chapters';
    section.setAttribute('role','tabpanel'); section.setAttribute('aria-labelledby','lf-work-tab-chapters');
    actions.parentNode.insertBefore(section, actions);
    render(section, info);
    info.content.dispatchEvent(new Event('lorefy:work-chapters'));
    if (!info.total || metadata && (metadata.sourceFor(info.id) || info.baseline) && !metadata.catalogFor(info.id)) resolveCatalog(section, info);
  }
  function syncActions() {
    var actions = doc.querySelector('.lf-detail-page .lf-detail-actions');
    if (actions && !actions.parentNode.querySelector('.lf-chapter-quick-actions')) enhanceActions(actions);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    global.setTimeout(function () { scheduled = false; enhance(); }, 150);
  }
  function start() {
    var screen = doc.getElementById('screen'); if (!screen) return;
    new MutationObserver(function () {
      // Keep the replacement controls in the same paint as the work view.
      syncActions();
      schedule();
    }).observe(screen, { childList: true, subtree: true });
    global.addEventListener('lorefy:routechange', schedule);
    global.addEventListener('storage', schedule);
    global.addEventListener('lorefy:stored-state',function (event) {
      if (event.detail && ['lorefy.user.progress.v2','lorefy.user.library.v2'].indexOf(event.detail.key)!==-1) schedule();
    });
    syncActions();
    schedule();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})(window);

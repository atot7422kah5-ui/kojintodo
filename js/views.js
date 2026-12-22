/**
 * views.js — 画面の HTML を組み立てる（データは変更しない）
 *
 * ユーザーが入力した文字列は必ず esc() を通して埋め込む。
 * 操作は data-action 属性で表し、app.js がまとめて受け取る。
 */
(function (K) {
  'use strict';

  const { escapeHtml: esc, formatShort, formatMonthDay, diffDays, isoToKey, addDays, weekday, WEEKDAYS } = K.utils;
  const S = K.store;
  const R = K.record;

  /* ------------------------------------------------------------------
   * アイコン（インライン SVG）
   * ------------------------------------------------------------------ */
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    repeat: '<path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M3.5 11.5v-1A4.5 4.5 0 0 1 8 6h12.5"/><path d="m7 21.5-3.5-3.5L7 14.5"/><path d="M20.5 12.5v1A4.5 4.5 0 0 1 16 18H3.5"/>',
    list: '<path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="m3.5 6.5 1.5 1.5 2.5-2.5M3.5 12l1.5 1.5L7.5 11M3.5 17.5 5 19l2.5-2.5"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M18 7l-.8 12.2a1.5 1.5 0 0 1-1.5 1.3H8.3a1.5 1.5 0 0 1-1.5-1.3L6 7"/><path d="M10 11v6M14 11v6"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    note: '<path d="M5 6h14M5 10.5h14M5 15h9"/>',
    flame: '<path d="M12 21a6 6 0 0 0 6-6c0-3.6-2.6-5.9-4.2-8.8-.4 2.2-1.3 3.4-2.6 4.2C11 7.8 9.6 5 9 3c-.8 3.8-3 6.4-3 10.5A7.5 7.5 0 0 0 12 21z"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    alert: '<path d="M12 3.5 2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    login: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="m10 16 4-4-4-4"/><path d="M14 12H4"/>',
    mountain: '<path d="m2.5 20 7-12 4.5 7.5 2.5-4 5 8.5z"/><path d="m7.6 11.3 1.9 1.7 1.8-1.6"/>',
    book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14.5H7.5A2.5 2.5 0 0 0 5 20z"/><path d="M5 20a1.5 1.5 0 0 0 1.5 1.5H19v-4"/><path d="M9 7.5h6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m21 16-5-5-8.5 8.5"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.6"/>',
    minus: '<path d="M5 12h14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M9.5 10h.01M12.5 10h.01M15.5 10h.01M17.5 10h.01M7.5 14h9"/>',
    memo: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6"/><path d="M8.5 8.5h7M8.5 12h4"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    moon: '<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.6 10.6 6 3.5h4l2 4.4 2-4.4h4l-2.6 7.1"/><path d="m12 12.6.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>',
    chart: '<path d="M4 20h16"/><path d="M7 16.5V12M12 16.5V7.5M17 16.5V10"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.8M16 6h2.5a2.5 2.5 0 0 1-2.6 3.8M12 13v3.5M8.5 20.5h7M9.5 16.5h5"/>',
  };

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  }

  /* ------------------------------------------------------------------
   * 表示用の定義・補助関数
   * ------------------------------------------------------------------ */
  const QUADRANT_INFO = {
    q1: { title: '今すぐやる', axis: '重要 × 緊急', hint: '締切が迫った重要な仕事' },
    q2: { title: '計画してやる', axis: '重要 × 緊急でない', hint: '成果につながる仕事。時間を確保して進める' },
    q3: { title: '任せる・手早く', axis: '重要でない × 緊急', hint: '依頼・割り込み。短時間で片付けるか任せる' },
    q4: { title: 'やらない・後回し', axis: '重要でない × 緊急でない', hint: '本当に必要か見直す' },
  };
  const Q_ORDER = { q1: 0, q2: 1, q3: 2, q4: 3 };
  const qRank = (t) => (t.quadrant ? Q_ORDER[t.quadrant] : 4);

  const byDue = (a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')
    || qRank(a) - qRank(b)
    || a.createdAt.localeCompare(b.createdAt);
  const byQuadrant = (a, b) => qRank(a) - qRank(b) || byDue(a, b);
  const byCompletedDesc = (a, b) => (b.completedAt || '').localeCompare(a.completedAt || '');

  function dueInfo(due, today, completed) {
    if (!due) return null;
    const diff = diffDays(today, due);
    if (completed) return { label: formatShort(due), cls: '' };
    if (diff < 0) return { label: `${formatShort(due)}・${-diff}日超過`, cls: 'is-overdue' };
    if (diff === 0) return { label: '今日まで', cls: 'is-today' };
    if (diff === 1) return { label: '明日まで', cls: 'is-soon' };
    if (diff < 7) return { label: `${formatShort(due)}まで`, cls: 'is-soon' };
    return { label: `${formatShort(due)}まで`, cls: '' };
  }

  function daysLabel(days) {
    const key = days.join(',');
    if (days.length === 7) return '毎日';
    if (key === '1,2,3,4,5') return '平日';
    if (key === '0,6') return '週末';
    return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => WEEKDAYS[d]).join('・');
  }

  const firstLine = (s) => s.trim().split('\n')[0];

  /** 縦書きラベル。writing-mode はフォントによって文字が重なるため、1文字ずつ縦に並べる */
  const verticalText = (s) => Array.from(s).map((c) => `<span aria-hidden="true">${c}</span>`).join('');

  /** 画面全体で使う集計（ナビの件数表示にも使う） */
  function summarize(state, today) {
    const todays = state.dailies.filter((d) => S.isScheduled(d, today));
    const scheduled = todays.filter((d) => !d.weekly); // 毎日の枠
    const weeklyToday = todays.filter((d) => d.weekly); // 週の枠（今日が予定日のもの）
    const dailyDone = scheduled.filter((d) => S.isDone(d, today)).length;
    const weeklyDone = weeklyToday.filter((d) => S.isDone(d, today)).length;
    const open = state.todos.filter((t) => !t.completed);
    const dueNow = open.filter((t) => t.dueDate && t.dueDate <= today);
    const doneToday = state.todos.filter((t) => t.completed && t.completedAt && isoToKey(t.completedAt) === today);
    return { scheduled, dailyDone, weeklyToday, weeklyDone, open, dueNow, doneToday };
  }

  /* ------------------------------------------------------------------
   * 部品
   * ------------------------------------------------------------------ */
  function viewHeader(title, { eyebrow = '', desc = '' } = {}) {
    return `<header class="view-header">
      ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
      <h1 class="view-title">${title}</h1>
      ${desc ? `<p class="view-desc">${desc}</p>` : ''}
    </header>`;
  }

  function quickAdd(kind, placeholder) {
    return `<form class="quick-add" data-quick="${kind}" autocomplete="off">
      ${icon('plus', 'quick-icon')}
      <input name="title" type="text" maxlength="${S.LIMITS.title}" placeholder="${placeholder}" aria-label="${placeholder}" enterkeyhint="enter">
      <button type="button" class="btn btn-ghost btn-sm" data-action="quick-detail">詳細</button>
      <button type="submit" class="btn btn-primary btn-sm">追加</button>
    </form>`;
  }

  function sectionHead(title, count, extra = '') {
    return `<div class="section-head">
      <h2 class="section-title">${title}</h2>
      ${count !== undefined && count !== null ? `<span class="section-count">${count}</span>` : ''}
      ${extra ? `<span class="spacer"></span>${extra}` : ''}
    </div>`;
  }

  function emptyState(iconName, title, textHtml, actionHtml = '') {
    return `<div class="empty">
      ${icon(iconName)}
      <p class="empty-title">${title}</p>
      ${textHtml ? `<p class="empty-text">${textHtml}</p>` : ''}
      ${actionHtml}
    </div>`;
  }

  function todoItem(t, today, { draggable = false, showQuadrant = true } = {}) {
    const id = esc(t.id);
    const due = dueInfo(t.dueDate, today, t.completed);
    const meta = [];
    if (due) meta.push(`<span class="badge due ${due.cls}">${icon('calendar')}${esc(due.label)}</span>`);
    if (showQuadrant && t.quadrant) {
      meta.push(`<span class="badge quad" data-q="${t.quadrant}"><i class="dot"></i>${QUADRANT_INFO[t.quadrant].title}</span>`);
    }
    if (t.memo.trim()) meta.push(`<span class="badge memo">${icon('note')}<span class="memo-text">${esc(firstLine(t.memo))}</span></span>`);
    const drag = draggable ? ` draggable="true" data-drag-id="${id}"` : '';
    // Firefox は draggable 要素内の <button> からドラッグを開始できないため、ドラッグ対象では div を使う
    const bodyOpen = draggable
      ? `<div role="button" tabindex="0" class="item-body" data-action="edit-todo" data-id="${id}">`
      : `<button type="button" class="item-body" data-action="edit-todo" data-id="${id}">`;
    return `<li class="item${t.completed ? ' is-done' : ''}" data-id="${id}"${drag}>
      <label class="check">
        <input type="checkbox" data-action="toggle-todo" data-id="${id}"${t.completed ? ' checked' : ''} aria-label="「${esc(t.title)}」を完了にする">
        <span class="check-ui">${icon('check')}</span>
      </label>
      ${bodyOpen}
        <span class="item-title">${esc(t.title)}</span>
        ${meta.length ? `<span class="item-meta">${meta.join('')}</span>` : ''}
      ${draggable ? '</div>' : '</button>'}
      <button type="button" class="icon-btn item-del" data-action="delete-todo" data-id="${id}" aria-label="「${esc(t.title)}」を削除" title="削除">${icon('trash')}</button>
    </li>`;
  }

  const HISTORY_LABEL = { done: '完了', missed: '未完了', pending: '未完了（今日）', off: '対象外の曜日', before: '開始前' };

  /** 週の枠の「次の予定日」 */
  function nextLabel(d, today) {
    for (let i = 1; i <= 7; i += 1) {
      const key = addDays(today, i);
      if (S.isScheduled(d, key)) return i === 1 ? '次は明日' : `次は${WEEKDAYS[weekday(key)]}曜`;
    }
    return '今日は対象外';
  }

  function dailyItem(d, today, { showHistory = true } = {}) {
    const id = esc(d.id);
    const scheduled = S.isScheduled(d, today);
    const done = S.isDone(d, today);
    const streak = S.streak(d, today);
    const meta = [`<span class="badge">${icon('repeat')}${daysLabel(d.days)}</span>`];
    if (!scheduled) meta.push(`<span class="badge">${d.weekly ? nextLabel(d, today) : '今日は対象外'}</span>`);
    if (streak >= 2) {
      const unit = d.days.length === 7 ? '日' : '回';
      meta.push(`<span class="badge streak">${icon('flame')}${streak}${unit}連続</span>`);
    }
    if (showHistory) {
      const dots = S.history(d, today, 7)
        .map((h) => `<i class="hd hd-${h.status}" title="${formatShort(h.key)} ${HISTORY_LABEL[h.status]}"></i>`)
        .join('');
      meta.push(`<span class="history" aria-hidden="true">${dots}</span>`);
    }
    return `<li class="item daily${done ? ' is-done' : ''}${scheduled ? '' : ' is-off'}" data-id="${id}">
      <label class="check">
        <input type="checkbox" data-action="toggle-daily" data-id="${id}"${done ? ' checked' : ''}${!scheduled && !done ? ' disabled' : ''} aria-label="「${esc(d.title)}」を今日完了にする">
        <span class="check-ui">${icon('check')}</span>
      </label>
      <button type="button" class="item-body" data-action="edit-daily" data-id="${id}">
        <span class="item-title">${esc(d.title)}</span>
        <span class="item-meta">${meta.join('')}</span>
      </button>
      <button type="button" class="icon-btn item-del" data-action="delete-daily" data-id="${id}" aria-label="「${esc(d.title)}」を削除" title="削除">${icon('trash')}</button>
    </li>`;
  }

  function list(items, renderItem) {
    return `<ul class="list">${items.map(renderItem).join('')}</ul>`;
  }

  function progressRing(pct) {
    const r = 27;
    const c = 2 * Math.PI * r;
    const fg = pct > 0
      ? `<circle class="ring-fg" cx="32" cy="32" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(2)}"/>`
      : '';
    return `<div class="ring" role="img" aria-label="今日の進捗 ${pct}%">
      <svg viewBox="0 0 64 64"><circle class="ring-bg" cx="32" cy="32" r="${r}"/>${fg}</svg>
      <span class="ring-label"><span>${pct}<small>%</small></span></span>
    </div>`;
  }

  function storageBanner(ctx) {
    if (ctx.storageOk) return '';
    return `<div class="banner" role="alert">${icon('alert')}<span>このブラウザではデータを保存できません（プライベートブラウズや容量不足の可能性があります）。ページを閉じると変更が失われます。</span></div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：今日
   * ------------------------------------------------------------------ */
  function viewToday(ctx) {
    const { state, today, ui } = ctx;
    const sum = summarize(state, today);
    const dueNow = sum.dueNow.slice().sort(byDue);
    const dueIds = new Set(dueNow.map((t) => t.id));
    const focusAll = sum.open.filter((t) => !dueIds.has(t.id) && (t.quadrant === 'q1' || t.quadrant === 'q2')).sort(byQuadrant);
    const FOCUS_LIMIT = 5;
    const focus = focusAll.slice(0, FOCUS_LIMIT);
    const doneToday = sum.doneToday.slice().sort(byCompletedDesc);

    const total = sum.scheduled.length + sum.weeklyToday.length + dueNow.length + doneToday.length;
    const done = sum.dailyDone + sum.weeklyDone + doneToday.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const remaining = total - done;
    let message = '今日の予定はまだありません';
    if (total && remaining === 0) message = '今日のタスクはすべて完了しました';
    else if (total) message = `残り ${remaining} 件`;

    const hasAnyData = state.todos.length > 0 || state.dailies.length > 0;
    const hour = new Date().getHours();
    const greeting = hour < 5 ? 'おつかれさまです' : hour < 11 ? 'おはようございます' : hour < 18 ? 'こんにちは' : 'おつかれさまです';

    let body = '';
    if (!hasAnyData) {
      body = emptyState('sparkle', 'ようこそ！まずはタスクを追加しましょう',
        '上の入力欄から「今日やること」を追加できます。<br>毎日のルーティンは <a href="#daily">Daily</a>、優先順位の整理は <a href="#matrix">マトリクス</a> へ。',
        '<button type="button" class="btn btn-secondary btn-sm" data-action="add-sample">サンプルデータで試す</button>');
    } else {
      // Daily
      body += `<section class="section">${sectionHead('Daily', sum.scheduled.length ? `${sum.dailyDone}/${sum.scheduled.length}` : null, '<a class="link" href="#daily">管理する</a>')}
        ${sum.scheduled.length
          ? list(sum.scheduled, (d) => dailyItem(d, today, { showHistory: false }))
          : `<p class="muted-box">今日のDailyタスクはありません。<a href="#daily">Daily</a> で登録できます。</p>`}
      </section>`;

      // 週の枠（今日が予定日のもの）
      if (sum.weeklyToday.length) {
        body += `<section class="section">${sectionHead('週の枠', `${sum.weeklyDone}/${sum.weeklyToday.length}`)}
          ${list(sum.weeklyToday, (d) => dailyItem(d, today, { showHistory: false }))}
        </section>`;
      }

      // 今日やること（期限切れ・今日まで）
      body += `<section class="section">${sectionHead('今日やること', dueNow.length)}
        ${dueNow.length
          ? list(dueNow, (t) => todoItem(t, today))
          : '<p class="muted-box">今日が締切のタスクはありません。</p>'}
      </section>`;

      // 重要タスク
      if (focusAll.length) {
        const more = focusAll.length > FOCUS_LIMIT ? `<a class="link" href="#matrix">ほか${focusAll.length - FOCUS_LIMIT}件</a>` : '<a class="link" href="#matrix">マトリクス</a>';
        body += `<section class="section">${sectionHead('重要なタスク', focusAll.length, more)}
          <p class="section-desc">締切はまだ先でも、成果につながる仕事です。時間を確保して進めましょう。</p>
          ${list(focus, (t) => todoItem(t, today))}
        </section>`;
      }

      // 今日完了
      if (doneToday.length) {
        body += `<details class="section fold" data-fold="doneToday"${ui.folds.doneToday ? ' open' : ''}>
          <summary class="section-head">
            <h2 class="section-title">今日完了</h2><span class="section-count">${doneToday.length}</span>
            <span class="spacer"></span>${icon('chevron', 'fold-chevron')}
          </summary>
          ${list(doneToday, (t) => todoItem(t, today))}
        </details>`;
      }
    }

    const summaryCard = hasAnyData ? `<div class="summary">
        ${progressRing(pct)}
        <div class="summary-main">
          <p class="summary-msg">${message}</p>
          <div class="stats">
            <div class="stat"><span class="stat-value">${sum.scheduled.length ? `${sum.dailyDone}<small>/${sum.scheduled.length}</small>` : '–'}</span><span class="stat-label">Daily</span></div>
            <div class="stat"><span class="stat-value">${dueNow.length}</span><span class="stat-label">今日やること</span></div>
            <div class="stat"><span class="stat-value">${doneToday.length}</span><span class="stat-label">ToDo完了</span></div>
          </div>
        </div>
      </div>` : '';

    return `<div class="view view-today">
      ${storageBanner(ctx)}
      ${viewHeader('今日', { eyebrow: `${formatMonthDay(today)}　${greeting}` })}
      ${summaryCard}
      ${checkinCta(ctx)}
      ${quickAdd('today', '今日やることを追加')}
      ${body}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：Daily
   * ------------------------------------------------------------------ */
  function viewDaily(ctx) {
    const { state, today } = ctx;
    const sum = summarize(state, today);
    const dailies = state.dailies;
    const everyDay = dailies.filter((d) => !d.weekly);
    const weekly = dailies.filter((d) => d.weekly);
    const legend = '<span class="legend"><i class="hd hd-done"></i>完了 <i class="hd hd-missed"></i>未完了 <i class="hd hd-off"></i>対象外</span>';
    const body = dailies.length
      ? `<section class="section">${sectionHead('毎日の枠', everyDay.length, legend)}
          <p class="section-desc">毎日の達成率・パーフェクトは、この枠のルーティンで決まります。</p>
          ${everyDay.length ? list(everyDay, (d) => dailyItem(d, today)) : '<p class="muted-box">毎日やることを、上の入力欄から追加しましょう。</p>'}
        </section>
        <section class="section">${sectionHead('週の枠', weekly.length || null, `<button type="button" class="link" data-action="add-weekly">${icon('plus')}週の枠に追加</button>`)}
          <p class="section-desc">決まった曜日にやること。毎日の達成率とは別に、週ごとに記録します。</p>
          ${weekly.length ? list(weekly, (d) => dailyItem(d, today)) : ''}
        </section>`
      : emptyState('repeat', 'Dailyタスクはまだありません', '毎日（または指定した曜日に）繰り返すルーティンを登録しましょう。<br>完了チェックは日付が変わると自動でリセットされます。<br>1日の終わりに <a href="#record">実績</a> の「チェック」で、できたかどうかを記録できます。');

    return `<div class="view view-daily">
      ${storageBanner(ctx)}
      ${viewHeader('Daily', {
        eyebrow: formatMonthDay(today),
        desc: (sum.scheduled.length ? `今日の対象 ${sum.scheduled.length} 件中 ${sum.dailyDone} 件完了` : '毎日繰り返すルーティン')
          + (sum.weeklyToday.length ? `・週の枠 ${sum.weeklyDone} / ${sum.weeklyToday.length}` : ''),
      })}
      ${checkinCta(ctx)}
      ${quickAdd('daily', 'Dailyタスクを追加')}
      ${body}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：ToDo
   * ------------------------------------------------------------------ */
  function groupByDue(todos, today) {
    const groups = [
      { key: 'overdue', title: '期限切れ', items: [] },
      { key: 'today', title: '今日', items: [] },
      { key: 'tomorrow', title: '明日', items: [] },
      { key: 'week', title: '7日以内', items: [] },
      { key: 'later', title: 'それ以降', items: [] },
      { key: 'none', title: '期限なし', items: [] },
    ];
    const pick = (k) => groups.find((g) => g.key === k).items;
    todos.forEach((t) => {
      if (!t.dueDate) return pick('none').push(t);
      const diff = diffDays(today, t.dueDate);
      if (diff < 0) return pick('overdue').push(t);
      if (diff === 0) return pick('today').push(t);
      if (diff === 1) return pick('tomorrow').push(t);
      if (diff < 7) return pick('week').push(t);
      return pick('later').push(t);
    });
    groups.forEach((g) => g.items.sort(byDue));
    return groups.filter((g) => g.items.length);
  }

  function viewTodo(ctx) {
    const { state, today, ui } = ctx;
    const open = state.todos.filter((t) => !t.completed);
    const done = state.todos.filter((t) => t.completed).sort(byCompletedDesc);
    const filter = ui.todoFilter;

    const seg = (key, label, count) => `<button type="button" class="seg" data-action="set-filter" data-filter="${key}" aria-pressed="${filter === key}">${label}<span class="seg-count">${count}</span></button>`;
    const toolbar = `<div class="toolbar">
      <div class="segmented" role="group" aria-label="表示切り替え">${seg('open', '未完了', open.length)}${seg('done', '完了', done.length)}</div>
      ${filter === 'done' && done.length ? '<button type="button" class="btn btn-ghost btn-sm" data-action="clear-completed">完了済みを削除</button>' : ''}
    </div>`;

    let body;
    if (filter === 'done') {
      body = done.length
        ? `<section class="section">${list(done, (t) => todoItem(t, today))}</section>`
        : emptyState('check', '完了したタスクはまだありません', 'チェックを付けたタスクがここに表示されます。');
    } else if (!open.length) {
      body = emptyState('list', done.length ? '未完了のタスクはありません' : 'ToDoはまだありません',
        done.length ? 'すべて完了しました。おつかれさまです！' : '上の入力欄にタスク名を入れて Enter で追加。<br>締切日や重要度は「詳細」から設定できます。');
    } else {
      body = groupByDue(open, today).map((g) => `<section class="section" data-group="${g.key}">
          ${sectionHead(g.title, g.items.length)}
          ${list(g.items, (t) => todoItem(t, today))}
        </section>`).join('');
    }

    return `<div class="view view-todo">
      ${storageBanner(ctx)}
      ${viewHeader('ToDo', { desc: '締切日ごとに整理されたタスク一覧' })}
      ${quickAdd('todo', 'タスクを追加')}
      ${toolbar}
      ${body}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：マトリクス（重要度 × 緊急度）
   * ------------------------------------------------------------------ */
  function quadrant(q, items, today) {
    const info = QUADRANT_INFO[q];
    return `<section class="quadrant" data-q="${q}" data-drop="${q}" style="grid-area:${q}" aria-label="${info.title}（${info.axis}）">
      <header class="quad-head">
        <div>
          <h2 class="quad-title"><i class="dot"></i>${info.title}</h2>
          <p class="quad-axis">${info.axis}<span class="quad-hint">　${info.hint}</span></p>
        </div>
        <span class="quad-count">${items.length}</span>
      </header>
      ${items.length
        ? `<ul class="quad-list">${items.map((t) => todoItem(t, today, { draggable: true, showQuadrant: false })).join('')}</ul>`
        : '<p class="quad-empty">タスクはありません</p>'}
      <form class="quad-add" data-quick="${q}" autocomplete="off">
        ${icon('plus', 'quick-icon')}
        <input name="title" type="text" maxlength="${S.LIMITS.title}" placeholder="追加" aria-label="「${info.title}」にタスクを追加" enterkeyhint="enter">
      </form>
    </section>`;
  }

  function viewMatrix(ctx) {
    const { state, today } = ctx;
    const open = state.todos.filter((t) => !t.completed);
    const by = (q) => open.filter((t) => t.quadrant === q).sort(byDue);
    const unclassified = by(null);

    const tray = unclassified.length
      ? `<section class="tray" data-drop="none" aria-label="未分類">
          ${sectionHead('未分類', unclassified.length, `<span class="tray-hint">${ctx.touch ? 'タップして象限を選択' : 'ドラッグして象限へ移動'}</span>`)}
          <ul class="quad-list">${unclassified.map((t) => todoItem(t, today, { draggable: true, showQuadrant: false })).join('')}</ul>
        </section>`
      : '';

    return `<div class="view view-matrix view--wide">
      ${storageBanner(ctx)}
      ${viewHeader('マトリクス', { desc: `重要度 × 緊急度で優先順位を整理します。${ctx.touch ? 'タスクをタップすると象限を変更できます。' : 'タスクはドラッグ＆ドロップで移動できます。'}` })}
      ${tray}
      <div class="matrix">
        <span class="axis" style="grid-area:x1">緊急</span>
        <span class="axis" style="grid-area:x2">緊急でない</span>
        <span class="axis axis-side" style="grid-area:y1" aria-label="重要">${verticalText('重要')}</span>
        <span class="axis axis-side" style="grid-area:y2" aria-label="重要でない">${verticalText('重要でない')}</span>
        ${['q1', 'q2', 'q3', 'q4'].map((q) => quadrant(q, by(q), today)).join('')}
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：Vision
   * ------------------------------------------------------------------ */
  const COMPOUND = 1.01;
  // 1.01 の n 乗が節目の倍率に届く日数
  const MILESTONES = [
    { days: 70, label: '2倍' },
    { days: 111, label: '3倍' },
    { days: 162, label: '5倍' },
    { days: 232, label: '10倍' },
    { days: 302, label: '20倍' },
    { days: 365, label: '37.8倍（1年分）' },
  ];

  function formatTimes(x) {
    return x >= 10 ? x.toFixed(1) : x.toFixed(2);
  }

  /** 1%の複利メーター（n = 前進した日数） */
  function compoundMeter(n) {
    const next = MILESTONES.find((m) => m.days > n);
    const prev = MILESTONES.filter((m) => m.days <= n).pop();
    const from = prev ? prev.days : 0;
    const pct = next ? Math.round(((n - from) / (next.days - from)) * 100) : 100;
    const nextText = next ? `あと <b>${next.days - n}</b> 日で ${next.label}` : '1年分の複利を達成しました';
    return `<section class="vcard meter" aria-label="1%の複利メーター">
      <p class="vcard-label">1% better everyday</p>
      <p class="meter-value"><span class="meter-x">×</span>${formatTimes(COMPOUND ** n)}</p>
      <p class="meter-formula">1.01<sup>${n}</sup>　前進した日 ${n} 日</p>
      <div class="meter-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <p class="meter-next">${nextText}</p>
      <p class="vcard-note">Daily をすべて完了した日と、日記に「今日の1%成長」を書いた日を数えます</p>
    </section>`;
  }

  function countdownCard(year, today) {
    if (!year) return '';
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    if (today < start) {
      return `<section class="vcard countdown">
        <p class="vcard-label">${year}年まで</p>
        <p class="countdown-value">あと<b>${diffDays(today, start)}</b>日</p>
        <p class="vcard-note">${year}年1月1日から、ビジョンの1年が始まります</p>
      </section>`;
    }
    if (today <= end) {
      const total = diffDays(start, end) + 1;
      const passed = diffDays(start, today) + 1;
      const pct = Math.round((passed / total) * 100);
      return `<section class="vcard countdown">
        <p class="vcard-label">${year}年の進捗</p>
        <p class="countdown-value"><b>${pct}</b>%</p>
        <div class="meter-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <p class="vcard-note">${passed}日目・残り ${total - passed} 日</p>
      </section>`;
    }
    return `<section class="vcard countdown">
      <p class="vcard-label">${year}年</p>
      <p class="countdown-value countdown-done">完走しました</p>
      <p class="vcard-note">「編集」から新しいビジョンを設定しましょう</p>
    </section>`;
  }

  /* 連続記録で育つ炎（7日・21日・66日でレベルアップ） */
  const FLAME_LEVELS = [
    { min: 0, label: '火種' },
    { min: 1, label: '小さな炎' },
    { min: 7, label: '炎' },
    { min: 21, label: '大きな炎' },
    { min: 66, label: '青い炎' },
  ];

  function flameLevel(days) {
    let level = 0;
    FLAME_LEVELS.forEach((l, i) => { if (days >= l.min) level = i; });
    return level;
  }

  function flameSvg(level) {
    return `<svg class="flame flame-lv${level}" viewBox="0 0 64 80" aria-hidden="true" focusable="false">
      <defs><linearGradient id="flame-grad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="fs1"/><stop offset="1" class="fs2"/></linearGradient></defs>
      <path class="flame-outer" fill="url(#flame-grad)" d="M32 4c4 12 18 20 18 40a18 18 0 0 1-36 0c0-9 4-15 8-19 1 7 5 11 9 11-4-12-3-22 1-32z"/>
      <path class="flame-inner" d="M32 40c2 6 9 10 9 19a9 9 0 0 1-18 0c0-5 3-8 5-10 1 3 2 5 4 5-1-5-1-10 0-14z"/>
    </svg>`;
  }

  function flameCard(days) {
    const level = flameLevel(days);
    const next = FLAME_LEVELS[level + 1];
    const note = next
      ? `あと <b>${next.min - days}</b> 日で Lv.${level + 1}「${next.label}」${next.min === 66 ? '・66日は習慣化の目安' : ''}`
      : '66日を超えました。もう習慣になっています';
    return `<section class="vcard flame-card" aria-label="連続記録">
      <p class="vcard-label">Streak</p>
      <div class="flame-row">
        ${flameSvg(level)}
        <div>
          <p class="flame-days"><b>${days}</b>日連続</p>
          <p class="flame-level">Lv.${level} ${FLAME_LEVELS[level].label}</p>
        </div>
      </div>
      <p class="vcard-note">${note}</p>
    </section>`;
  }

  /* 積み上げのマス目：Daily の達成率と日記で 0〜4 の濃さ */
  function dayLevel(key) {
    const p = S.dailyProgress(key);
    const wrote = Boolean(S.getJournal(key));
    const v = p.total ? (p.done / p.total) * 0.75 + (wrote ? 0.25 : 0) : (wrote ? 0.5 : 0);
    if (v <= 0) return 0;
    if (v < 0.34) return 1;
    if (v < 0.67) return 2;
    if (v < 1) return 3;
    return 4;
  }

  function heatmap(today, visionYear) {
    const inVisionYear = visionYear && today >= `${visionYear}-01-01` && today <= `${visionYear}-12-31`;
    const first = inVisionYear ? `${visionYear}-01-01` : addDays(today, -364);
    const last = inVisionYear ? `${visionYear}-12-31` : today;
    const title = inVisionYear ? `${visionYear}年の積み上げ` : 'この1年の積み上げ';
    const start = S.periodKeyOf('week', first);
    const end = addDays(S.periodKeyOf('week', last), 6);
    const cols = (diffDays(start, end) + 1) / 7; // start は月曜、end は日曜なので必ず整数になる
    const cells = [];
    const months = [];
    let active = 0;
    let lastMonth = '';
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < 7; r += 1) {
        const key = addDays(start, c * 7 + r);
        const month = key.slice(0, 7);
        if (key.slice(8) === '01' || (c === 0 && r === 0)) {
          if (month !== lastMonth && key >= first && key <= last) {
            months.push(`<span style="grid-column:${c + 1} / span 3">${Number(key.slice(5, 7))}月</span>`);
            lastMonth = month;
          }
        }
        if (key < first || key > last) {
          cells.push('<i class="hm is-out"></i>');
        } else if (key > today) {
          cells.push(`<i class="hm is-future" title="${formatShort(key)}"></i>`);
        } else {
          const level = dayLevel(key);
          if (level) active += 1;
          cells.push(`<i class="hm l${level}${key === today ? ' is-today' : ''}" title="${formatShort(key)}"></i>`);
        }
      }
    }
    const legend = [0, 1, 2, 3, 4].map((l) => `<i class="hm l${l}"></i>`).join('');
    return `<section class="vision-section heat-section" aria-label="${title}">
      <div class="section-head">
        <h2 class="section-title">${title}</h2>
        <span class="section-count">${active}日</span>
        <span class="spacer"></span>
        <span class="heat-legend">少${legend}多</span>
      </div>
      <div class="heat-card">
        <div class="heat-scroll">
          <div class="heat-months" style="grid-template-columns:repeat(${cols}, var(--hm))">${months.join('')}</div>
          <div class="heat-grid" style="grid-template-columns:repeat(${cols}, var(--hm))">${cells.join('')}</div>
        </div>
        <p class="vcard-note">Daily の達成率と、日記を書いたかどうかで色の濃さが決まります</p>
      </div>
    </section>`;
  }

  function viewVision(ctx) {
    const { state, today } = ctx;
    const v = state.vision;
    const img = state.visionImage;
    const keywords = v ? v.keywords : [];
    const word = keywords.length ? keywords[diffDays('2000-01-01', today) % keywords.length] : '';
    const title = (v && v.title) || 'My Vision';
    const progress = S.dailyProgress(today);
    const wrote = Boolean(S.getJournal(today));
    const weekGoals = S.goalsFor('week', S.periodKeyOf('week', today));
    const weekDone = weekGoals.filter((g) => S.goalProgress(g).achieved).length;

    const hero = img
      ? `<figure class="vision-hero">
          <button type="button" class="vision-img-btn" data-action="vision-full" aria-label="ボードを全画面で見る">
            <img class="vision-img" src="${img.dataUrl}" alt="ビジョンボード"${img.width ? ` width="${img.width}" height="${img.height}"` : ''}>
          </button>
          <figcaption class="vision-caption">
            <span class="vision-eyebrow">${word ? "Today's word" : 'My vision'}</span>
            <span class="vision-word${[...(word || title)].length > 16 ? ' vision-word--long' : ''}">${esc(word || title)}</span>
          </figcaption>
        </figure>`
      : `<div class="vision-hero vision-hero--empty">
          ${icon('image')}
          <p class="vision-empty-title">ビジョンボードを追加しましょう</p>
          <p class="vision-empty-text">画像を1枚選ぶと、ここに毎日表示されます。<br>写真はこの端末で軽く圧縮してから保存します。</p>
          <button type="button" class="btn btn-primary" data-action="vision-pick-image">${icon('image')}画像を選ぶ</button>
        </div>`;

    const textBlock = v && (keywords.length || v.statement.trim())
      ? `${keywords.length ? `<section class="vision-section">
            <h2 class="section-title">キーワード</h2>
            <ul class="keyword-list">${keywords.map((k) => `<li class="keyword${k === word ? ' is-today' : ''}">${esc(k)}</li>`).join('')}</ul>
          </section>` : ''}
          ${v.statement.trim() ? `<section class="vision-section">
            <h2 class="section-title">なりたい姿</h2>
            <p class="vision-statement">${esc(v.statement)}</p>
          </section>` : ''}`
      : `<section class="vision-section"><p class="muted-box">「編集」から、キーワード（例：1% better everyday、Discipline）となりたい姿を書いておきましょう。キーワードは「今日の言葉」として日替わりで表示されます。</p></section>`;

    return `<div class="view view-vision">
      ${storageBanner(ctx)}
      <header class="view-header view-header--row">
        <div class="view-header-text">
          <p class="eyebrow">${formatMonthDay(today)}</p>
          <h1 class="view-title">${esc(title)}</h1>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="vision-edit">${icon('edit')}編集</button>
      </header>
      ${hero}
      <div class="vision-cards">
        ${compoundMeter(S.growthDays(today).length)}
        ${flameCard(S.growthStreak(today))}
        ${countdownCard(v && v.year, today)}
        <section class="vcard today-card">
          <p class="vcard-label">今日</p>
          <a class="today-link" href="#today"><span>Daily</span><b>${progress.total ? `${progress.done} / ${progress.total}` : '–'}</b>${icon('right')}</a>
          <a class="today-link" href="#goals"><span>今週の目標</span><b>${weekGoals.length ? `${weekDone} / ${weekGoals.length}` : '未設定'}</b>${icon('right')}</a>
          <a class="today-link" href="#journal"><span>日記</span><b>${wrote ? '書きました' : 'まだ'}</b>${icon('right')}</a>
          <a class="today-link" href="#record"><span>夜のチェック</span><b>${S.getCheckin(today) ? 'チェック済み' : 'まだ'}</b>${icon('right')}</a>
        </section>
      </div>
      ${heatmap(today, v && v.year)}
      ${textBlock}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：日記
   * ------------------------------------------------------------------ */
  const MOODS = [
    { value: 1, label: 'しんどい' },
    { value: 2, label: 'いまいち' },
    { value: 3, label: 'ふつう' },
    { value: 4, label: 'いい感じ' },
    { value: 5, label: '最高' },
  ];
  const GOOD_HINTS = ['うれしかったこと', '感謝したいこと', 'うまくいったこと'];
  const EMPTY_JOURNAL = { mood: null, growth: '', good: ['', '', ''], tomorrow: '', memo: '' };
  const pad2 = (n) => String(n).padStart(2, '0');

  function calendar(state, ui, today) {
    const [y, m] = ui.journalMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 月曜始まり
    const entries = new Map(state.journals.map((j) => [j.date, j]));
    const isCurrentMonth = today.slice(0, 7) === ui.journalMonth;
    let written = 0;
    const cells = [];
    for (let i = 0; i < offset; i += 1) cells.push('<span class="cal-blank"></span>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${y}-${pad2(m)}-${pad2(d)}`;
      const entry = entries.get(key);
      if (entry) written += 1;
      const cls = ['cal-day'];
      if (entry) cls.push('has-entry');
      if (key === today) cls.push('is-today');
      if (key === ui.journalDate) cls.push('is-selected');
      const future = key > today;
      cells.push(`<button type="button" class="${cls.join(' ')}" data-action="journal-date" data-date="${key}"${entry && entry.mood ? ` data-mood="${entry.mood}"` : ''}${future ? ' disabled' : ''} aria-label="${m}月${d}日${entry ? '（日記あり）' : ''}">${d}</button>`);
    }
    return `<div class="cal-head">
        <button type="button" class="icon-btn" data-action="journal-month" data-step="-1" aria-label="前の月">${icon('left')}</button>
        <span class="cal-title">${y}年${m}月</span>
        <button type="button" class="icon-btn" data-action="journal-month" data-step="1" aria-label="次の月"${isCurrentMonth ? ' disabled' : ''}>${icon('right')}</button>
      </div>
      <div class="cal-grid">
        ${['月', '火', '水', '木', '金', '土', '日'].map((w) => `<span class="cal-week">${w}</span>`).join('')}
        ${cells.join('')}
      </div>
      <p class="cal-note">この月は ${written} 日書きました・色が濃いほど気分が良かった日</p>`;
  }

  function viewJournal(ctx) {
    const { state, today, ui } = ctx;
    const date = ui.journalDate;
    const saved = S.getJournal(date);
    const j = saved || EMPTY_JOURNAL;
    const p = S.dailyProgress(date);
    const doneTodos = state.todos.filter((t) => t.completed && t.completedAt && isoToKey(t.completedAt) === date).length;
    const streak = S.journalStreak(today);
    const isToday = date === today;

    const moods = MOODS.map((m) => `<label class="mood" data-mood="${m.value}">
        <input type="radio" name="mood" value="${m.value}"${j.mood === m.value ? ' checked' : ''} data-was-checked="${j.mood === m.value}">
        <span class="mood-dot" aria-hidden="true"></span><span class="mood-label">${m.label}</span>
      </label>`).join('');
    const goods = [0, 1, 2].map((i) => `<div class="good-row">
        <span class="good-num" aria-hidden="true">${i + 1}</span>
        <input class="input" name="good${i}" maxlength="${S.LIMITS.journalLine}" value="${esc(j.good[i])}" placeholder="${GOOD_HINTS[i]}" aria-label="良かったこと${i + 1}">
      </div>`).join('');

    return `<div class="view view-journal">
      <div data-part="banner">${storageBanner(ctx)}</div>
      <header class="view-header" data-part="header">
        <p class="eyebrow">${streak ? `<span class="streak-inline">${icon('flame')}連続 ${streak} 日</span>` : '1日3分の振り返り'}</p>
        <h1 class="view-title">日記</h1>
      </header>
      <div class="journal-datebar" data-part="datebar">
        <button type="button" class="icon-btn" data-action="journal-prev" aria-label="前の日">${icon('left')}</button>
        <p class="journal-date">${formatMonthDay(date)}${isToday ? '<span class="pill">今日</span>' : ''}</p>
        <button type="button" class="icon-btn" data-action="journal-next" aria-label="次の日"${isToday ? ' disabled' : ''}>${icon('right')}</button>
        ${isToday ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-action="journal-today">今日へ</button>'}
      </div>
      <div class="journal-auto" data-part="summary">
        <span class="stat-chip">${icon('repeat')}Daily ${p.total ? `${p.done} / ${p.total} 完了` : 'なし'}</span>
        <span class="stat-chip">${icon('check')}ToDo ${doneTodos} 件完了</span>
      </div>
      <form class="journal-form" id="journal-form" data-part="editor" data-keep="journal:${date}" data-date="${date}" autocomplete="off" novalidate>
        <fieldset class="jfield">
          <legend class="jlabel">今日の気分</legend>
          <div class="mood-row">${moods}</div>
        </fieldset>
        <label class="jfield">
          <span class="jlabel">今日の1%成長</span>
          <textarea class="textarea" name="growth" rows="2" maxlength="${S.LIMITS.journalText}" placeholder="昨日の自分より、少しでも前に進めたこと">\n${esc(j.growth)}</textarea>
        </label>
        <fieldset class="jfield">
          <legend class="jlabel">良かったこと</legend>
          <div class="good-list">${goods}</div>
        </fieldset>
        <label class="jfield">
          <span class="jlabel">明日の自分へ一言</span>
          <input class="input" name="tomorrow" maxlength="${S.LIMITS.journalLine}" value="${esc(j.tomorrow)}" placeholder="明日いちばん大事にしたいこと">
        </label>
        <label class="jfield">
          <span class="jlabel">自由メモ</span>
          <textarea class="textarea" name="memo" rows="4" maxlength="${S.LIMITS.journalMemo}" placeholder="考えたこと・出来事など">\n${esc(j.memo)}</textarea>
        </label>
        <p class="journal-status" data-journal-status>${saved ? '保存済み' : '入力すると自動で保存されます'}</p>
      </form>
      <section class="journal-cal" data-part="calendar" aria-label="日記のカレンダー">${calendar(state, ui, today)}</section>
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：目標
   * ------------------------------------------------------------------ */
  const PERIOD_NAMES = { week: '週', month: '月', year: '年' };
  const CURRENT_NAMES = { week: '今週', month: '今月', year: '今年' };
  const GOAL_HINTS = {
    week: '例：朝ランを週4回（Daily の回数）、本を1冊読み切る（達成・未達成）',
    month: '例：月に100km走る（数値）、採用広報の記事を2本公開する',
    year: '例：フルマラソンを完走する、海外に2回行く、本を24冊読む',
  };

  function periodTitle(period, key) {
    if (period === 'week') return `${formatShort(key)}〜${formatShort(addDays(key, 6))}`;
    if (period === 'month') return `${key.slice(0, 4)}年${Number(key.slice(5, 7))}月`;
    return `${key}年`;
  }

  function formatNumber(n) {
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  }

  function goalCard(g) {
    const id = esc(g.id);
    const p = S.goalProgress(g);
    const pct = Math.min(100, Math.round((p.value / p.target) * 100));
    const parent = g.parentId ? S.getGoal(g.parentId) : null;
    let body;
    if (g.measure === 'check') {
      body = `<label class="goal-check check-row">
          <span class="check">
            <input type="checkbox" data-action="toggle-goal" data-id="${id}"${g.done ? ' checked' : ''} aria-label="「${esc(g.title)}」を達成にする">
            <span class="check-ui">${icon('check')}</span>
          </span>
          <span>${g.done ? '達成しました' : '達成したらチェック'}</span>
        </label>`;
    } else {
      const unit = g.measure === 'daily' ? '回' : esc(g.unit);
      const dailies = g.measure === 'daily' ? g.dailyIds.map((d) => S.getDaily(d)).filter(Boolean) : [];
      body = `<div class="goal-progress">
          <div class="goal-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
          <p class="goal-num"><b>${formatNumber(p.value)}</b> / ${formatNumber(p.target)} ${unit}</p>
        </div>
        ${g.measure === 'count' ? `<div class="goal-steps">
          <button type="button" class="step-btn" data-action="goal-dec" data-id="${id}" aria-label="1 減らす">${icon('minus')}</button>
          <button type="button" class="step-btn step-btn--plus" data-action="goal-inc" data-id="${id}" aria-label="1 増やす">${icon('plus')}</button>
        </div>` : ''}
        ${g.measure === 'daily' ? `<p class="goal-dailies">${icon('repeat')}${dailies.length ? dailies.map((d) => esc(d.title)).join('・') : 'ひも付けた Daily がありません'}</p>` : ''}`;
    }
    return `<article class="goal-card${p.achieved ? ' is-achieved' : ''}" data-id="${id}">
      <div class="goal-top">
        ${g.theme ? `<span class="goal-theme">${esc(g.theme)}</span>` : ''}
        ${p.achieved ? `<span class="goal-badge">${icon('check')}達成</span>` : ''}
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-action="edit-goal" data-id="${id}" aria-label="「${esc(g.title)}」を編集">${icon('edit')}</button>
      </div>
      <h3 class="goal-title">${esc(g.title)}</h3>
      ${body}
      ${parent ? `<p class="goal-parent">${icon('up')}${periodTitle(parent.period, parent.periodKey)}：${esc(parent.title)}</p>` : ''}
    </article>`;
  }

  function viewGoals(ctx) {
    const { today, ui } = ctx;
    const { period, key } = ui.goalPeriod;
    const achievedOf = (g) => S.goalProgress(g).achieved;
    const goals = S.goalsFor(period, key).slice()
      .sort((a, b) => Number(achievedOf(a)) - Number(achievedOf(b)) || a.createdAt.localeCompare(b.createdAt));
    const achieved = goals.filter(achievedOf).length;
    const isCurrent = key === S.periodKeyOf(period, today);
    const title = periodTitle(period, key);
    const seg = S.GOAL_PERIODS.map((p) => `<button type="button" class="seg" data-action="goal-period" data-period="${p}" aria-pressed="${p === period}">${PERIOD_NAMES[p]}</button>`).join('');

    return `<div class="view view-goals">
      ${storageBanner(ctx)}
      <header class="view-header view-header--row">
        <div class="view-header-text">
          <p class="eyebrow">Goals</p>
          <h1 class="view-title">目標</h1>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="add-goal">${icon('plus')}目標を追加</button>
      </header>
      <div class="segmented" role="group" aria-label="期間の種類">${seg}</div>
      <div class="goal-periodbar">
        <button type="button" class="icon-btn" data-action="goal-shift" data-step="-1" aria-label="前の${PERIOD_NAMES[period]}">${icon('left')}</button>
        <p class="goal-period-title">${title}${isCurrent ? `<span class="pill">${CURRENT_NAMES[period]}</span>` : ''}</p>
        <button type="button" class="icon-btn" data-action="goal-shift" data-step="1" aria-label="次の${PERIOD_NAMES[period]}">${icon('right')}</button>
        ${isCurrent ? '' : `<button type="button" class="btn btn-ghost btn-sm" data-action="goal-current">${CURRENT_NAMES[period]}へ</button>`}
      </div>
      ${goals.length
        ? `<p class="goal-summary"><b>${achieved}</b> / ${goals.length} 件達成</p>
           <div class="goal-list">${goals.map(goalCard).join('')}</div>`
        : emptyState('target', `${title}の目標はまだありません`, GOAL_HINTS[period],
          '<button type="button" class="btn btn-primary btn-sm" data-action="add-goal">目標を追加</button>')}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：メモ（書く・話す）
   * ------------------------------------------------------------------ */
  const MEMO_SOURCES = {
    text: { icon: 'keyboard', label: 'タイピング' },
    voice: { icon: 'mic', label: '音声' },
  };

  function timeOf(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function memoItem(m) {
    const src = MEMO_SOURCES[m.source] || MEMO_SOURCES.text;
    return `<li class="memo-item" data-id="${esc(m.id)}">
      <div class="memo-meta">
        <span class="memo-time">${timeOf(m.createdAt)}</span>
        <span class="memo-source">${icon(src.icon)}${src.label}</span>
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-action="edit-memo" data-id="${esc(m.id)}" aria-label="${timeOf(m.createdAt)} のメモを編集">${icon('edit')}</button>
      </div>
      <p class="memo-text">${esc(m.text)}</p>
    </li>`;
  }

  function viewMemo(ctx) {
    const { today, ui } = ctx;
    const date = ui.memoDate;
    const isToday = date === today;
    const memos = S.memosFor(date).slice().reverse(); // 新しい順
    const kagami = K.kagami && K.kagami.getConfig && K.kagami.getConfig();
    return `<div class="view view-memo">
      <div data-part="banner">${storageBanner(ctx)}</div>
      <header class="view-header" data-part="header">
        <p class="eyebrow">Memo</p>
        <h1 class="view-title">メモ</h1>
        <p class="view-desc">書く・話すで、思いついたことをすぐ残す</p>
      </header>
      <div class="journal-datebar" data-part="datebar">
        <button type="button" class="icon-btn" data-action="memo-prev" aria-label="前の日">${icon('left')}</button>
        <p class="journal-date">${formatMonthDay(date)}${isToday ? '<span class="pill">今日</span>' : ''}</p>
        <button type="button" class="icon-btn" data-action="memo-next" aria-label="次の日"${isToday ? ' disabled' : ''}>${icon('right')}</button>
        ${isToday ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-action="memo-today">今日へ</button>'}
      </div>
      <section class="memo-composer" data-part="editor" data-keep="memo:${date}" aria-label="メモを書く">
        <textarea class="textarea memo-input" id="memo-text" rows="3" maxlength="${S.LIMITS.memo}" placeholder="${ctx.touch ? '思いついたことを書く' : '思いついたことを書く（Ctrl＋Enter で追加）'}" aria-label="メモ"></textarea>
        <div class="memo-actions">
          <button type="button" class="memo-tool" data-action="memo-voice" aria-pressed="false">${icon('mic')}<span data-voice-label>音声</span></button>
          <span class="spacer"></span>
          <button type="button" class="btn btn-primary" data-action="memo-add">${icon('plus')}追加</button>
        </div>
        <p class="memo-status" data-memo-status role="status" aria-live="polite"></p>
      </section>
      <section class="section" data-part="list">
        ${sectionHead(isToday ? '今日のメモ' : `${formatMonthDay(date)}のメモ`, memos.length)}
        ${memos.length
          ? `<ul class="memo-list">${memos.map(memoItem).join('')}</ul>`
          : '<p class="muted-box">まだメモはありません。上の欄に書くか、「音声」を押して話してください。</p>'}
        ${kagami && kagami.enabled ? '<p class="section-desc memo-kagami">カガミ連携中：メモはその日の日記ファイルに「今日のメモ」として送られます。</p>' : ''}
      </section>
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 夜のチェック・実績
   * ------------------------------------------------------------------ */
  const pctOf = (rate) => (rate == null ? null : Math.round(rate * 100));
  const unitOf = (d) => (d.days.length === 7 ? '日' : '回');

  /** 達成率 → 色の濃さ（0〜4） */
  function rateLevel(st) {
    if (!st.total) return 'none';
    if (st.rate >= 1) return 4;
    if (st.rate >= 0.8) return 3;
    if (st.rate >= 0.5) return 2;
    if (st.rate > 0) return 1;
    return 0;
  }

  /** 今日・Daily 画面に出す、夜のチェックの案内（チェック後は結果の要約） */
  function checkinCta(ctx) {
    const { state, today } = ctx;
    if (!state.dailies.length && !state.checkins.length) return '';
    const target = R.targetDate();
    const checked = S.getCheckin(target);
    if (checked) {
      const st = R.dayStat(target);
      const rank = R.rankOf(st);
      const streak = R.summary(today).checkinStreak;
      return `<a class="checkin-done" href="#record" data-rank="${rank.id}">
        <span class="checkin-done-icon">${icon(rank.id === 'perfect' ? 'star' : 'check')}</span>
        <span class="checkin-done-text"><b>今日のチェック済み</b><span>${st.total ? `${st.done} / ${st.total} できた・` : ''}${st.wtotal ? `週の枠 ${st.wdone} / ${st.wtotal}・` : ''}${rank.label}${streak >= 2 ? `・${streak}日連続` : ''}</span></span>
        ${icon('right')}
      </a>`;
    }
    if (!R.isCheckinTime()) return '';
    const st = R.dayStat(target);
    if (!R.hasRoutines(st) && !state.checkins.length) return '';
    const label = target === today ? '今日' : `昨日（${formatShort(target)}）`;
    return `<section class="checkin-cta" aria-label="夜のチェック">
      <span class="checkin-cta-icon">${icon('moon')}</span>
      <div class="checkin-cta-text">
        <p class="checkin-cta-eyebrow">Night check</p>
        <p class="checkin-cta-title">${label}のルーティンをチェック</p>
        <p class="checkin-cta-sub">${st.total ? `いま ${st.done} / ${st.total} 完了・` : ''}${st.wtotal ? `週の枠 ${st.wtotal}件・` : ''}できたかどうかを記録して、1日をしめくくろう</p>
      </div>
      <button type="button" class="btn btn-primary checkin-cta-btn" data-action="open-checkin" data-date="${target}">チェックする</button>
    </section>`;
  }

  /** 実績画面の「今日のチェック」欄 */
  function recordToday(ctx) {
    const { today } = ctx;
    const target = R.targetDate();
    const st = R.dayStat(target);
    const c = S.getCheckin(target);
    const label = target === today ? '今日' : `昨日（${formatShort(target)}）`;
    let main;
    if (c) {
      const rank = R.rankOf(st);
      main = `<div class="rtoday is-checked" data-rank="${rank.id}">
        <span class="rtoday-stamp" aria-hidden="true">${rank.label}</span>
        <div class="rtoday-text">
          <p class="rtoday-title">${label}のチェック済み</p>
          <p class="rtoday-sub">${st.total ? `${st.done} / ${st.total} できた・` : ''}${st.wtotal ? `週の枠 ${st.wdone} / ${st.wtotal}・` : ''}${rank.title}・+${R.xpOf(c)} XP</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="open-checkin" data-date="${target}">やり直す</button>
      </div>`;
    } else {
      main = `<div class="rtoday">
        <span class="rtoday-icon">${icon('moon')}</span>
        <div class="rtoday-text">
          <p class="rtoday-title">${label}のチェックはまだです</p>
          <p class="rtoday-sub">${st.total ? `ルーティン ${st.done} / ${st.total} 完了・` : ''}${st.wtotal ? `週の枠 ${st.wtotal}件・` : ''}1日の終わりに、できたかどうかを記録しましょう</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-checkin" data-date="${target}">チェックする</button>
      </div>`;
    }
    // 昨日のチェックを忘れていたら、昨日の分もできるようにする（さかのぼれるのは前の日まで）
    const yesterday = addDays(today, -1);
    let late = '';
    if (target === today && !S.getCheckin(yesterday) && R.hasRoutines(R.dayStat(yesterday))) {
      late = `<button type="button" class="rtoday-late" data-action="open-checkin" data-date="${yesterday}">
        ${icon('left')}<span>昨日（${formatShort(yesterday)}）のチェックがまだです。いまチェックする</span>
      </button>`;
    }
    return `<section class="record-today" aria-label="チェック">${main}${late}</section>`;
  }

  function recordHero(sum, hasWeekly) {
    const lv = sum.level;
    return `<section class="record-hero" aria-label="レベル">
      <div class="record-hero-top">
        <span class="record-hero-icon">${icon('trophy')}</span>
        <div>
          <p class="vcard-label">Level</p>
          <p class="record-level">Lv.<b>${lv.level}</b><span class="record-level-title">${esc(lv.title)}</span></p>
        </div>
        <span class="spacer"></span>
        <p class="record-xp-total"><b>${sum.xp.toLocaleString()}</b> XP</p>
      </div>
      <div class="xp-bar" role="img" aria-label="次のレベルまで ${lv.rest} XP"><span style="width:${lv.pct}%"></span></div>
      <p class="record-xp-next">次のレベルまで <b>${lv.rest}</b> XP</p>
      <p class="vcard-note">チェック +${R.XP.checkin} XP・できたルーティン1件 +${R.XP.done} XP・パーフェクト +${R.XP.perfect} XP${hasWeekly ? `・週の枠1件 +${R.XP.weekly} XP` : ''}</p>
    </section>`;
  }

  function recordTiles(sum) {
    const tile = (iconName, label, value, unit, sub, cls = '') => `<div class="rtile ${cls}">
        <span class="rtile-label">${icon(iconName)}${label}</span>
        <span class="rtile-value"><b>${value}</b>${unit}</span>
        <span class="rtile-sub">${sub}</span>
      </div>`;
    const monthPct = pctOf(sum.month.rate);
    return `<div class="rtiles">
      ${tile('flame', 'チェック連続', sum.checkinStreak, '日', `最高 ${sum.bestCheckinStreak} 日`, 'rtile--streak')}
      ${tile('star', 'パーフェクト', sum.perfectDays, '日', sum.perfectStreak >= 2 ? `いま ${sum.perfectStreak} 日連続` : `最高 ${sum.bestPerfectStreak} 日連続`, 'rtile--perfect')}
      ${tile('check', '累計達成', sum.totalDone, '回', `チェック ${sum.checkins} 日`)}
      ${tile('chart', '今月の達成率', monthPct == null ? '–' : monthPct, monthPct == null ? '' : '%', sum.month.total ? `${sum.month.done} / ${sum.month.total}` : 'まだ記録がありません')}
    </div>`;
  }

  const RANK_SHORT = { perfect: 'パーフェクト', great: 'GREAT', good: 'GOOD', step: 'STEP', reset: 'RESET', checked: 'チェック済み' };

  function recordDayDetail(key, today) {
    if (!key || key > today) return '';
    const st = R.dayStat(key);
    const title = `${formatMonthDay(key)}${key === today ? '<span class="pill">今日</span>' : ''}`;
    let head;
    if (st.checked) {
      const rank = R.rankOf(st);
      head = `<p class="rdetail-sub"><span class="rdetail-rank" data-rank="${rank.id}">${RANK_SHORT[rank.id]}</span>${st.total ? `${st.done} / ${st.total} できた` : 'ルーティンなし'}</p>`;
    } else if (!R.hasRoutines(st)) {
      head = '<p class="rdetail-sub">この日のルーティンはありません</p>';
    } else {
      head = `<p class="rdetail-sub">${key === today ? 'まだチェックしていません' : 'チェックしていない日'}${st.total ? `・Daily ${st.done} / ${st.total} 完了` : ''}</p>`;
    }
    const itemList = (items) => `<ul class="rdetail-list">${items.map((i) => `<li class="${i.done ? 'is-done' : 'is-missed'}">${icon(i.done ? 'check' : 'x')}<span>${esc(i.title)}</span></li>`).join('')}</ul>`;
    const daily = st.items.filter((i) => !i.weekly);
    const weekly = st.items.filter((i) => i.weekly);
    const items = (daily.length ? itemList(daily) : '')
      + (weekly.length ? `<p class="rdetail-group">週の枠 ${st.wdone} / ${st.wtotal}</p>${itemList(weekly)}` : '');
    // チェックできるのは今日と前の日まで（寝る前にチェックして、翌朝に直すこともできる）
    let action = '';
    if (key >= addDays(today, -1) && (st.checked || R.hasRoutines(st))) {
      const label = st.checked ? 'この日のチェックをやり直す' : 'この日のチェックをする';
      action = `<button type="button" class="btn btn-secondary btn-sm rdetail-action" data-action="open-checkin" data-date="${key}">${icon('moon')}${label}</button>`;
    }
    return `<div class="rdetail" aria-live="polite">
      <p class="rdetail-title">${title}</p>
      ${head}
      ${items}
      ${action}
    </div>`;
  }

  function recordCalendar(ctx) {
    const { today, ui } = ctx;
    const [y, m] = ui.recordMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 月曜始まり
    const isCurrentMonth = today.slice(0, 7) === ui.recordMonth;
    let checked = 0;
    let perfect = 0;
    const cells = [];
    for (let i = 0; i < offset; i += 1) cells.push('<span class="cal-blank"></span>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${y}-${pad2(m)}-${pad2(d)}`;
      const future = key > today;
      const st = future ? null : R.dayStat(key);
      const cls = ['rcal-day'];
      let mark = '';
      let label = `${m}月${d}日`;
      if (st) {
        cls.push(`l${rateLevel(st)}`);
        if (st.checked) {
          checked += 1;
          cls.push('is-checked');
          label += st.total ? `（チェック済み・${st.done}/${st.total}）` : '（チェック済み）';
        } else if (st.total) {
          label += `（未チェック・${st.done}/${st.total}）`;
        }
        if (st.perfect) {
          perfect += 1;
          cls.push('is-perfect');
          mark = `<span class="rcal-star">${icon('star')}</span>`;
        }
      }
      if (key === today) cls.push('is-today');
      if (key === ui.recordDay) cls.push('is-selected');
      cells.push(`<button type="button" class="${cls.join(' ')}" data-action="record-day" data-date="${key}"${future ? ' disabled' : ''} aria-label="${label}"${key === ui.recordDay ? ' aria-pressed="true"' : ''}><span class="rcal-num">${d}</span>${mark}</button>`);
    }
    return `<section class="section record-cal" aria-label="チェックのカレンダー">
      ${sectionHead('カレンダー', `${checked}日チェック・パーフェクト${perfect}日`)}
      <div class="rcal-card">
        <div class="cal-head">
          <button type="button" class="icon-btn" data-action="record-month" data-step="-1" aria-label="前の月">${icon('left')}</button>
          <span class="cal-title">${y}年${m}月</span>
          <button type="button" class="icon-btn" data-action="record-month" data-step="1" aria-label="次の月"${isCurrentMonth ? ' disabled' : ''}>${icon('right')}</button>
        </div>
        <div class="cal-grid rcal-grid">
          ${['月', '火', '水', '木', '金', '土', '日'].map((w) => `<span class="cal-week">${w}</span>`).join('')}
          ${cells.join('')}
        </div>
        <p class="rcal-legend">
          <span><i class="rcal-swatch l1"></i><i class="rcal-swatch l2"></i><i class="rcal-swatch l3"></i><i class="rcal-swatch l4"></i>達成率</span>
          <span><i class="rcal-swatch is-perfect-swatch">${icon('star')}</i>パーフェクト</span>
          <span><i class="rcal-swatch is-unchecked-swatch"></i>未チェック</span>
        </p>
        ${recordDayDetail(ui.recordDay, today)}
      </div>
    </section>`;
  }

  function recordWeeks(today) {
    const WEEKS = 8;
    const thisMonday = R.mondayOf(today);
    const bars = [];
    let any = false;
    for (let i = WEEKS - 1; i >= 0; i -= 1) {
      const start = addDays(thisMonday, -7 * i);
      const r = R.rangeRate(start, addDays(start, 6), today);
      const pct = pctOf(r.rate);
      if (pct != null) any = true;
      const label = i === 0 ? '今週' : `${Number(start.slice(5, 7))}/${Number(start.slice(8))}`;
      bars.push(`<div class="wbar${i === 0 ? ' is-current' : ''}${pct === 100 ? ' is-full' : ''}" title="${formatShort(start)}〜 ${pct == null ? '記録なし' : `${r.done}/${r.total}`}">
        <span class="wbar-val">${pct == null ? '–' : `${pct}%`}</span>
        <span class="wbar-track"><span class="wbar-fill" style="height:${pct || 0}%"></span></span>
        <span class="wbar-label">${label}</span>
      </div>`);
    }
    return `<section class="section" aria-label="週ごとの達成率">
      ${sectionHead('週ごとの達成率', '直近8週')}
      <div class="wchart-card">
        <div class="wchart">${bars.join('')}</div>
        <p class="vcard-note">${any ? 'チェックした日と、過ぎた日の Daily の記録から計算します（今日はチェックするまで含めません）' : 'まだ記録がありません。チェックを続けると、ここに週ごとの達成率が並びます'}</p>
      </div>
    </section>`;
  }

  function routineChain(d, today) {
    return S.history(d, today, 14)
      .map((h) => `<i class="rc rc-${h.status}" title="${formatShort(h.key)} ${HISTORY_LABEL[h.status]}"></i>`)
      .join('');
  }

  function recordRoutines(ctx) {
    const { state, today } = ctx;
    const dailies = state.dailies.filter((d) => !d.weekly);
    if (!dailies.length) return '';
    const rows = dailies.map((d) => {
      const st = R.routineStats(d, today);
      const unit = unitOf(d);
      const rate = pctOf(st.rate);
      return `<li class="rstat">
        <div class="rstat-head">
          <span class="rstat-title">${esc(d.title)}</span>
          <span class="rstat-days">${daysLabel(d.days)}</span>
        </div>
        <div class="rstat-chain" aria-hidden="true">${routineChain(d, today)}</div>
        <div class="rstat-nums">
          <span class="rstat-streak${st.streak >= 2 ? ' is-hot' : ''}">${icon('flame')}連続 <b>${st.streak}</b>${unit}</span>
          <span>最高 <b>${st.best}</b>${unit}</span>
          <span>30日 <b>${rate == null ? '–' : `${rate}%`}</b></span>
          <span>累計 <b>${st.total}</b>回</span>
        </div>
      </li>`;
    }).join('');
    return `<section class="section" aria-label="ルーティン別の記録">
      ${sectionHead('ルーティン別', dailies.length, '<a class="link" href="#daily">編集する</a>')}
      <p class="section-desc">直近14日の記録。途切れずに並べるほど、連続記録が伸びます。</p>
      <ul class="rstats">${rows}</ul>
    </section>`;
  }

  const WEEK_STATUS = { done: 'すべてできた', part: '一部できた', missed: 'できなかった', pending: 'これから', before: '予定なし' };
  const SLOT_STATUS = { done: 'できた', missed: 'できなかった', pending: '今日', upcoming: 'これから' };
  const weekLabel = (monday) => `${Number(monday.slice(5, 7))}/${Number(monday.slice(8))}`;

  /** 実績画面の「週の枠」：今週の進み具合・直近8週・ルーティンごとの今週の予定 */
  function recordWeekly(ctx) {
    const { state, today } = ctx;
    if (!state.dailies.some((d) => d.weekly)) return '';
    const ws = R.weeklySummary(today);
    const cur = ws.current;
    const pct = cur.total ? Math.round((cur.done / cur.total) * 100) : 0;
    const weeks = ws.weeks.map((w, i) => {
      const isCurrent = i === ws.weeks.length - 1;
      const cls = ['wk-week'];
      if (w.total) cls.push(`l${rateLevel({ total: w.total, rate: w.rate })}`);
      if (w.complete) cls.push('is-complete');
      if (isCurrent) cls.push('is-current');
      if (isCurrent && !w.complete) cls.push('is-open');
      const value = w.complete ? icon('star') : w.total ? `${w.done}/${w.total}` : '–';
      const label = isCurrent ? '今週' : weekLabel(w.monday);
      return `<li class="${cls.join(' ')}" title="${formatShort(w.monday)}〜 ${w.total ? `${w.done} / ${w.total}` : '予定なし'}">
        <span class="wk-cell">${value}</span><span class="wk-label">${label}</span>
      </li>`;
    }).join('');
    const rows = ws.routines.map((r) => {
      const d = r.daily;
      const slots = r.week.slots.length
        ? r.week.slots.map((x) => `<span class="wk-slot is-${x.status}" title="${formatShort(x.key)} ${SLOT_STATUS[x.status]}">${x.status === 'done' ? icon('check') : x.status === 'missed' ? icon('x') : ''}${WEEKDAYS[weekday(x.key)]}${x.status === 'pending' ? '<small>今日</small>' : ''}</span>`).join('')
        : '<span class="wk-slot is-none">今週は予定なし</span>';
      const chain = r.history
        .map((h) => `<i class="rc rc-${h.status === 'before' ? 'off' : h.status}" title="${weekLabel(h.monday)}の週 ${WEEK_STATUS[h.status]}"></i>`)
        .join('');
      const rate = pctOf(r.rate);
      return `<li class="rstat">
        <div class="rstat-head">
          <span class="rstat-title">${esc(d.title)}</span>
          <span class="rstat-days">${daysLabel(d.days)}</span>
        </div>
        <div class="wk-slots"><span class="wk-slots-label">今週</span>${slots}</div>
        <div class="rstat-chain wk-chain" aria-hidden="true">${chain}</div>
        <div class="rstat-nums">
          <span class="rstat-streak${r.streak >= 2 ? ' is-hot' : ''}">${icon('flame')}連続 <b>${r.streak}</b>回</span>
          <span>8週 <b>${r.scheduled ? `${r.done} / ${r.scheduled}` : '–'}</b>${rate == null ? '' : `（${rate}%）`}</span>
        </div>
      </li>`;
    }).join('');
    const end = addDays(cur.monday, 6);
    return `<section class="section" aria-label="週の枠">
      ${sectionHead('週の枠', cur.total ? `今週 ${cur.done} / ${cur.total}` : null, '<a class="link" href="#daily">編集する</a>')}
      <p class="section-desc">決まった曜日にやること。毎日の達成率とは別に、週ごとに数えます。</p>
      <div class="wk-card${cur.complete ? ' is-complete' : ''}">
        <div class="wk-top">
          <div>
            <p class="wk-now-label">今週 ${weekLabel(cur.monday)}〜${weekLabel(end)}</p>
            <p class="wk-now-value">${cur.complete ? `${icon('star')}<b>コンプリート</b>` : cur.total ? `<b>${cur.done}</b> / ${cur.total} できた` : '今週の予定はありません'}</p>
          </div>
          <span class="spacer"></span>
          <p class="wk-streak${ws.streak >= 1 ? ' is-hot' : ''}">${icon('flame')}<span>コンプリート<br><b>${ws.streak}</b>週連続</span></p>
        </div>
        <div class="wk-bar" role="img" aria-label="今週 ${cur.done} / ${cur.total}"><span style="width:${pct}%"></span></div>
        <ol class="wk-weeks" aria-label="直近8週の週の枠">${weeks}</ol>
        <p class="vcard-note">すべてできた週 ${ws.completeWeeks}週・最高 ${ws.best}週連続</p>
      </div>
      <ul class="rstats wk-routines">${rows}</ul>
    </section>`;
  }

  function recordBadges(sum) {
    const earned = sum.badges.filter((b) => b.earned).length;
    const items = sum.badges.map((b) => {
      const pct = Math.min(100, Math.round((Math.min(b.value, b.target) / b.target) * 100));
      return `<li class="medal${b.earned ? ' is-earned' : ''}" title="${esc(b.desc)}">
        <span class="medal-icon">${icon(b.earned ? 'medal' : 'medal')}</span>
        <span class="medal-label">${esc(b.label)}</span>
        ${b.earned
          ? '<span class="medal-sub">獲得</span>'
          : `<span class="medal-bar" aria-hidden="true"><span style="width:${pct}%"></span></span><span class="medal-sub">${Math.min(b.value, b.target)} / ${b.target}</span>`}
      </li>`;
    }).join('');
    return `<section class="section" aria-label="バッジ">
      ${sectionHead('バッジ', `${earned} / ${sum.badges.length}`)}
      <ul class="medals">${items}</ul>
    </section>`;
  }

  function viewRecord(ctx) {
    const { state, today } = ctx;
    const hasAny = state.dailies.length > 0 || state.checkins.length > 0;
    const header = `<header class="view-header view-header--row">
        <div class="view-header-text">
          <p class="eyebrow">Routine record</p>
          <h1 class="view-title">実績</h1>
        </div>
      </header>`;
    if (!hasAny) {
      return `<div class="view view-record">
        ${storageBanner(ctx)}
        ${header}
        ${emptyState('moon', 'ルーティンを登録すると、ここに実績がたまります',
          '<a href="#daily">Daily</a> で毎日やること（ルーティン）を登録し、<br>1日の終わりに「チェック」で、できたかどうかを記録しましょう。<br>チェックするたびに XP がたまり、レベル・連続記録・バッジが育ちます。',
          '<a class="btn btn-primary btn-sm" href="#daily">ルーティンを登録する</a>')}
      </div>`;
    }
    const sum = R.summary(today);
    return `<div class="view view-record">
      ${storageBanner(ctx)}
      ${header}
      ${recordToday(ctx)}
      <div class="record-top">
        ${recordHero(sum, state.dailies.some((d) => d.weekly) || state.checkins.some((c) => c.wtotal > 0))}
        ${recordTiles(sum)}
      </div>
      ${recordCalendar(ctx)}
      ${recordWeeks(today)}
      ${recordWeekly(ctx)}
      ${recordRoutines(ctx)}
      ${recordBadges(sum)}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * チェックのダイアログ（回答 → 結果）
   * ------------------------------------------------------------------ */
  function checkinForm({ date, answers, today }) {
    const all = S.getState().dailies.filter((d) => S.isScheduled(d, date));
    const everyDay = all.filter((d) => !d.weekly);
    const weekly = all.filter((d) => d.weekly);
    const answered = all.filter((d) => typeof answers[d.id] === 'boolean').length;
    const again = Boolean(S.getCheckin(date));
    const dayLabel = date === today ? '今日' : date === addDays(today, -1) ? '昨日' : formatShort(date);
    const row = (d) => {
      const a = answers[d.id];
      const before = R.streakBefore(d, date);
      const unit = unitOf(d);
      const meta = before >= 1
        ? `<span class="crow-meta">${icon('flame')}いま ${before}${unit}連続・できたら <b>${before + 1}${unit}</b></span>`
        : `<span class="crow-meta">${daysLabel(d.days)}</span>`;
      const state = a === true ? 'done' : a === false ? 'missed' : '';
      return `<li class="crow" data-id="${esc(d.id)}" data-answer="${state}">
        <div class="crow-text">
          <span class="crow-title">${esc(d.title)}</span>
          ${meta}
        </div>
        <div class="crow-choice" role="group" aria-label="「${esc(d.title)}」はできた？">
          <button type="button" class="choice choice-done" data-action="checkin-answer" data-id="${esc(d.id)}" data-answer="done" aria-pressed="${a === true}">${icon('check')}できた</button>
          <button type="button" class="choice choice-missed" data-action="checkin-answer" data-id="${esc(d.id)}" data-answer="missed" aria-pressed="${a === false}">${icon('x')}できなかった</button>
        </div>
      </li>`;
    };
    let weeklyBlock = '';
    if (weekly.length) {
      const w = R.weekStat(R.mondayOf(date), today);
      weeklyBlock = `<p class="crows-head"><span>週の枠</span><span class="crows-head-sub">今週 ${w.done} / ${w.total} できた</span></p>
        <ul class="crows">${weekly.map(row).join('')}</ul>`;
    }
    const body = all.length
      ? `<p class="checkin-lead">${dayLabel}のルーティンを、1つずつふりかえりましょう。</p>
         ${everyDay.length ? `<ul class="crows">${everyDay.map(row).join('')}</ul>` : ''}
         ${weeklyBlock}`
      : `<p class="checkin-lead">${dayLabel}のルーティンはありません。チェックだけ記録できます。</p>`;
    return `<header class="sheet-head">
        <div>
          <p class="eyebrow">Night check</p>
          <h2 class="sheet-title" id="checkin-title">${formatMonthDay(date)}のチェック${again ? '<span class="pill">やり直し</span>' : ''}</h2>
        </div>
        <button type="button" class="icon-btn" data-checkin-close aria-label="閉じる">${icon('x')}</button>
      </header>
      <div class="sheet-body checkin-body">${body}</div>
      <footer class="sheet-foot">
        <span class="checkin-progress" data-checkin-progress>${all.length ? `${answered} / ${all.length} 回答` : ''}</span>
        <span class="spacer"></span>
        <button type="button" class="btn btn-ghost" data-checkin-close>あとで</button>
        <button type="button" class="btn btn-primary" data-action="checkin-submit"${answered < all.length ? ' disabled' : ''}>${again ? '記録を更新する' : '記録する'}</button>
      </footer>`;
  }

  /** 結果画面の「週の枠」 */
  function weeklyResult(stat, week) {
    const items = stat.items.filter((i) => i.weekly);
    const now = week && week.after;
    const justCompleted = now && now.complete && !(week.before && week.before.complete);
    let status = '';
    if (now && now.complete) status = `${icon('star')}今週コンプリート`;
    else if (now && now.total) status = `今週 ${now.done} / ${now.total}`;
    return `<div class="result-weekly${now && now.complete ? ' is-complete' : ''}">
      <p class="result-weekly-head"><span>週の枠</span><span class="result-weekly-status">${status}</span></p>
      <ul>${items.map((i) => `<li class="${i.done ? 'is-done' : 'is-missed'}">${icon(i.done ? 'check' : 'x')}<span>${esc(i.title)}</span></li>`).join('')}</ul>
      ${justCompleted ? '<p class="result-weekly-note">今週の週の枠を、すべてやり切りました。</p>' : ''}
    </div>`;
  }

  /** 結果画面。数値のアニメーションは app.js が data-* を見て行う */
  function checkinResult(r) {
    const { date, stat, rank, before, after, newBadges, today, week } = r;
    const pct = stat.total ? Math.round(stat.rate * 100) : 100;
    const ringR = 52;
    const c = 2 * Math.PI * ringR;
    const levelUp = after.level.level > before.level.level;
    const gain = after.xp - before.xp;
    const fromPct = levelUp ? 0 : before.level.pct;
    const chain = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = addDays(date, -i);
      const st = key > today ? null : R.dayStat(key);
      const cls = ['chain-day'];
      if (st) cls.push(`l${rateLevel(st)}`);
      if (st && st.checked) cls.push('is-checked');
      if (st && st.perfect) cls.push('is-perfect');
      if (key === date) cls.push('is-target');
      chain.push(`<li class="${cls.join(' ')}"><span class="chain-box">${st && st.perfect ? icon('star') : st && st.checked ? icon('check') : ''}</span><span class="chain-label">${WEEKDAYS[weekday(key)]}</span></li>`);
    }
    const streaks = [`<li>${icon('flame')}チェック <b>${after.checkinStreak}</b>日連続</li>`];
    if (after.perfectStreak >= 1 && stat.perfect) streaks.push(`<li>${icon('star')}パーフェクト <b>${after.perfectStreak}</b>日連続</li>`);
    streaks.push(`<li>${icon('check')}累計 <b>${after.totalDone}</b>回達成</li>`);
    return `<div class="result" data-rank="${rank.id}">
      <header class="result-head">
        <p class="result-date">${formatMonthDay(date)}のチェック</p>
        <button type="button" class="icon-btn result-close" data-checkin-close aria-label="閉じる">${icon('x')}</button>
      </header>
      <div class="result-main">
        <div class="result-ring" role="img" aria-label="達成率 ${pct}%">
          <svg viewBox="0 0 120 120"><circle class="result-ring-bg" cx="60" cy="60" r="${ringR}"/><circle class="result-ring-fg" cx="60" cy="60" r="${ringR}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${c.toFixed(2)}" data-offset="${(c * (1 - pct / 100)).toFixed(2)}"/></svg>
          <span class="result-ring-label"><span><b data-count-to="${pct}">${pct}</b><small>%</small></span></span>
          <span class="result-stamp" aria-hidden="true">${rank.label}</span>
        </div>
        <p class="result-title">${rank.title}</p>
        ${stat.total ? `<p class="result-count"><b>${stat.done}</b> / ${stat.total} できた</p>` : ''}
        <p class="result-msg">${rank.message}</p>
      </div>
      <div class="result-xp">
        <div class="result-xp-row">
          <span class="result-lv">Lv.<b>${after.level.level}</b> ${esc(after.level.title)}</span>
          <span class="result-gain">${gain > 0 ? `+${gain}` : gain} XP</span>
        </div>
        <div class="xp-bar"><span style="width:${fromPct}%" data-to="${after.level.pct}"></span></div>
        <p class="result-xp-note">次のレベルまで ${after.level.rest} XP・累計 ${after.xp.toLocaleString()} XP</p>
      </div>
      ${stat.wtotal ? weeklyResult(stat, week) : ''}
      ${levelUp ? `<p class="result-levelup">${icon('trophy')}<span><b>LEVEL UP</b> Lv.${before.level.level} → Lv.${after.level.level}${after.level.title !== before.level.title ? `「${esc(after.level.title)}」` : ''}</span></p>` : ''}
      <ul class="result-streaks">${streaks.join('')}</ul>
      <ol class="result-chain" aria-label="直近7日の記録">${chain.join('')}</ol>
      ${newBadges.length ? `<div class="result-badges">
        <p class="result-badges-title">新しいバッジ</p>
        <ul>${newBadges.map((b) => `<li>${icon('medal')}<span><b>${esc(b.label)}</b><small>${esc(b.desc)}</small></span></li>`).join('')}</ul>
      </div>` : ''}
      <div class="result-actions">
        <button type="button" class="btn result-btn-sub" data-action="checkin-journal" data-date="${date}">${icon('book')}日記を書く</button>
        <button type="button" class="btn btn-primary" data-action="checkin-record">${icon('trophy')}実績を見る</button>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------------ */
  const VIEWS = {
    today: viewToday,
    daily: viewDaily,
    todo: viewTodo,
    matrix: viewMatrix,
    vision: viewVision,
    goals: viewGoals,
    journal: viewJournal,
    memo: viewMemo,
    record: viewRecord,
  };

  K.views = {
    icon,
    summarize,
    QUADRANT_INFO,
    COMPOUND,
    formatTimes,
    FLAME_LEVELS,
    flameLevel,
    periodTitle,
    PERIOD_NAMES,
    checkinForm,
    checkinResult,
    render: (name, ctx) => (VIEWS[name] || viewToday)(ctx),
  };
})(window.Kojin = window.Kojin || {});

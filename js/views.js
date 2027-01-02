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
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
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
    memo: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6"/><path d="M8.5 8.5h7M8.5 12h4"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.8M16 6h2.5a2.5 2.5 0 0 1-2.6 3.8M12 13v3.5M8.5 20.5h7M9.5 16.5h5"/>',
  };

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  }

  /* ------------------------------------------------------------------
   * 表示用の定義・補助関数
   * ------------------------------------------------------------------ */
  const QUADRANT_INFO = {
    q1: { title: '今すぐやる', axis: '重要 × 緊急' },
    q2: { title: '計画してやる', axis: '重要 × 緊急でない' },
    q3: { title: '任せる・手早く', axis: '重要でない × 緊急' },
    q4: { title: 'やらない・後回し', axis: '重要でない × 緊急でない' },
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

  /** 連続記録の数え方（毎日なら日、曜日指定なら回） */
  const unitOf = (d) => (d.days.length === 7 ? '日' : '回');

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
  function viewHeader(title, { eyebrow = '', desc = '', action = '' } = {}) {
    return `<header class="view-header${action ? ' view-header--row' : ''}">
      <div class="view-header-text">
        ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
        <h1 class="view-title">${title}</h1>
        ${desc ? `<p class="view-desc">${desc}</p>` : ''}
      </div>
      ${action}
    </header>`;
  }

  /** 行の右端の「›」。行全体を押せることを示す（操作は行のボタンが受け取る） */
  const rowArrow = () => icon('right', 'row-arrow');

  /**
   * 前へ・次へで日付や期間を移る欄（日記・メモ・目標）。
   * 「今日へ」は今日を表示しているときも場所を空けておき、ボタンの位置が動かないようにする。
   */
  function dateBar({ title, now, isNow, prev, next, back, nextDisabled = false }) {
    return `<button type="button" class="icon-btn" ${prev}>${icon('left')}</button>
      <p class="datebar-title">${title}${isNow ? `<span class="datebar-now">${now}</span>` : ''}</p>
      <button type="button" class="icon-btn" ${next}${nextDisabled ? ' disabled' : ''}>${icon('right')}</button>
      <button type="button" class="btn btn-ghost btn-sm datebar-back${isNow ? ' is-off' : ''}" ${back}>${now}へ</button>`;
  }

  function quickAdd(kind, placeholder) {
    return `<form class="quick-add" data-quick="${kind}" autocomplete="off">
      ${icon('plus', 'quick-icon')}
      <input name="title" type="text" maxlength="${S.LIMITS.title}" placeholder="${placeholder}" aria-label="${placeholder}" enterkeyhint="enter">
      <button type="button" class="btn btn-ghost btn-sm" data-action="quick-detail" aria-label="詳細を入力して追加">詳細</button>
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

  function emptyState(title, actionHtml = '') {
    return `<div class="empty">
      <p class="empty-title">${title}</p>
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
      ${rowArrow()}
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

  function dailyItem(d, today, { detail = true } = {}) {
    const id = esc(d.id);
    const scheduled = S.isScheduled(d, today);
    const done = S.isDone(d, today);
    const meta = [];
    if (detail) {
      const streak = S.streak(d, today);
      meta.push(`<span class="badge">${daysLabel(d.days)}</span>`);
      if (!scheduled) meta.push(`<span class="badge">${d.weekly ? nextLabel(d, today) : '今日は対象外'}</span>`);
      if (streak >= 2) meta.push(`<span class="badge">${streak}${unitOf(d)}連続</span>`);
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
        ${meta.length ? `<span class="item-meta">${meta.join('')}</span>` : ''}
      </button>
      <button type="button" class="icon-btn item-del" data-action="delete-daily" data-id="${id}" aria-label="「${esc(d.title)}」を削除" title="削除">${icon('trash')}</button>
      ${rowArrow()}
    </li>`;
  }

  function list(items, renderItem) {
    return `<ul class="list">${items.map(renderItem).join('')}</ul>`;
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
    const progress = total ? `残り ${total - done} 件（${done} / ${total} 完了）` : '今日の予定はありません';

    const hasAnyData = state.todos.length > 0 || state.dailies.length > 0;

    let body = '';
    if (!hasAnyData) {
      body = emptyState('タスクはまだありません',
        '<button type="button" class="btn btn-secondary btn-sm" data-action="add-sample">サンプルデータを追加</button>');
    } else {
      // Daily
      body += `<section class="section">${sectionHead('Daily', sum.scheduled.length ? `${sum.dailyDone}/${sum.scheduled.length}` : null, '<a class="link" href="#daily">Daily を開く</a>')}
        ${sum.scheduled.length
          ? list(sum.scheduled, (d) => dailyItem(d, today, { detail: false }))
          : '<p class="muted-box">今日の Daily はありません</p>'}
      </section>`;

      // 週の枠（今日が予定日のもの）
      if (sum.weeklyToday.length) {
        body += `<section class="section">${sectionHead('週の枠', `${sum.weeklyDone}/${sum.weeklyToday.length}`)}
          ${list(sum.weeklyToday, (d) => dailyItem(d, today, { detail: false }))}
        </section>`;
      }

      // 今日やること（期限切れ・今日まで）
      body += `<section class="section">${sectionHead('今日やること', dueNow.length)}
        ${dueNow.length
          ? list(dueNow, (t) => todoItem(t, today))
          : '<p class="muted-box">今日が締切のタスクはありません</p>'}
      </section>`;

      // 重要タスク
      if (focusAll.length) {
        const rest = focusAll.length - FOCUS_LIMIT;
        const more = `<a class="link" href="#matrix">マトリクスを開く${rest > 0 ? `（ほか${rest}件）` : ''}</a>`;
        body += `<section class="section">${sectionHead('重要なタスク', focusAll.length, more)}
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

    return `<div class="view view-today">
      ${storageBanner(ctx)}
      ${viewHeader('今日', { eyebrow: formatMonthDay(today), desc: progress })}
      ${checkinNotice(ctx)}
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
          ${everyDay.length ? list(everyDay, (d) => dailyItem(d, today)) : '<p class="muted-box">毎日の枠のルーティンはありません</p>'}
        </section>
        <section class="section">${sectionHead('週の枠', weekly.length || null, `<button type="button" class="link" data-action="add-weekly">${icon('plus')}週の枠に追加</button>`)}
          ${weekly.length ? list(weekly, (d) => dailyItem(d, today)) : '<p class="muted-box">週の枠のルーティンはありません</p>'}
        </section>`
      : emptyState('Dailyタスクはまだありません');

    return `<div class="view view-daily">
      ${storageBanner(ctx)}
      ${viewHeader('Daily', {
        eyebrow: formatMonthDay(today),
        desc: (sum.scheduled.length ? `${sum.dailyDone} / ${sum.scheduled.length} 完了` : '今日の対象はありません')
          + (sum.weeklyToday.length ? `・週の枠 ${sum.weeklyDone} / ${sum.weeklyToday.length}` : ''),
      })}
      ${checkinNotice(ctx)}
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
        : emptyState('完了したタスクはまだありません');
    } else if (!open.length) {
      body = emptyState(done.length ? '未完了のタスクはありません' : 'ToDoはまだありません');
    } else {
      body = groupByDue(open, today).map((g) => `<section class="section" data-group="${g.key}">
          ${sectionHead(g.title, g.items.length)}
          ${list(g.items, (t) => todoItem(t, today))}
        </section>`).join('');
    }

    return `<div class="view view-todo">
      ${storageBanner(ctx)}
      ${viewHeader('ToDo')}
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
          <p class="quad-axis">${info.axis}</p>
        </div>
        <span class="quad-count">${items.length}</span>
      </header>
      ${items.length
        ? `<ul class="quad-list">${items.map((t) => todoItem(t, today, { draggable: true, showQuadrant: false })).join('')}</ul>`
        : '<p class="quad-empty">タスクはありません</p>'}
      <form class="quad-add" data-quick="${q}" autocomplete="off">
        ${icon('plus', 'quick-icon')}
        <input name="title" type="text" maxlength="${S.LIMITS.title}" placeholder="タスクを追加" aria-label="「${info.title}」にタスクを追加" enterkeyhint="enter">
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
          ${sectionHead('未分類', unclassified.length)}
          <ul class="quad-list">${unclassified.map((t) => todoItem(t, today, { draggable: true, showQuadrant: false })).join('')}</ul>
        </section>`
      : '';

    return `<div class="view view-matrix view--wide">
      ${storageBanner(ctx)}
      ${viewHeader('マトリクス', { desc: ctx.touch ? '' : 'タスクはドラッグで別の象限へ移せます' })}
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

  /* 連続記録のレベル（7日・21日・66日で上がる） */
  const STREAK_LEVELS = [0, 1, 7, 21, 66];

  function streakLevel(days) {
    return STREAK_LEVELS.filter((min) => days >= min).length - 1;
  }

  /** 「名前・値・補足」を1行ずつ並べる一覧 */
  function numberList(rows) {
    return `<dl class="numbers">${rows.map((r) => `<div class="number">
        <dt>${r.label}</dt>
        <dd class="number-value">${r.value}</dd>
        ${r.sub ? `<dd class="number-sub">${r.sub}</dd>` : ''}
      </div>`).join('')}</dl>`;
  }

  /** 前進した日数と、1.01 の n 乗で見た倍率 */
  function compoundRow(n) {
    const next = MILESTONES.find((m) => m.days > n);
    return {
      label: '前進した日',
      value: `<b>${n}</b>日（×${formatTimes(COMPOUND ** n)}）`,
      sub: `${next ? `${next.label}まであと ${next.days - n} 日` : '1年分に到達'}。Daily をすべて完了した日と、日記に「今日の1%成長」を書いた日を数え、1日ごとに 1.01 倍します`,
    };
  }

  function streakRow(days) {
    const level = streakLevel(days);
    const next = STREAK_LEVELS[level + 1];
    return {
      label: '前進した日の連続',
      value: `<b>${days}</b>日（Lv.${level}）`,
      sub: next ? `Lv.${level + 1}（${next}日）まであと ${next - days} 日` : '',
    };
  }

  function yearRow(year, today) {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    if (today < start) return { label: `${year}年まで`, value: `あと<b>${diffDays(today, start)}</b>日` };
    if (today > end) return { label: `${year}年`, value: '終了' };
    const total = diffDays(start, end) + 1;
    const passed = diffDays(start, today) + 1;
    return { label: `${year}年の経過`, value: `<b>${Math.round((passed / total) * 100)}</b>%`, sub: `${passed}日目・残り ${total - passed} 日` };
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
    return `<section class="section" aria-label="${title}">
      <div class="section-head">
        <h2 class="section-title">${title}</h2>
        <span class="section-count">${active}日</span>
        <span class="spacer"></span>
        <span class="heat-legend">少${legend}多</span>
      </div>
      <div class="panel heat-card">
        <div class="heat-scroll">
          <div class="heat-months" style="grid-template-columns:repeat(${cols}, var(--hm))">${months.join('')}</div>
          <div class="heat-grid" style="grid-template-columns:repeat(${cols}, var(--hm))">${cells.join('')}</div>
        </div>
        <p class="note">Daily の達成率と、日記を書いたかどうかで色の濃さが決まります</p>
      </div>
    </section>`;
  }

  function viewVision(ctx) {
    const { state, today } = ctx;
    const v = state.vision;
    const img = state.visionImage;
    const keywords = v ? v.keywords : [];
    const word = keywords.length ? keywords[diffDays('2000-01-01', today) % keywords.length] : '';
    const title = (v && v.title) || 'Vision';
    const progress = S.dailyProgress(today);
    const wrote = Boolean(S.getJournal(today));
    const weekGoals = S.goalsFor('week', S.periodKeyOf('week', today));
    const weekDone = weekGoals.filter((g) => S.goalProgress(g).achieved).length;

    // 画像がないときも同じ大きさの枠を出す。画像の縦横比は読み込む前に決めておく
    const hero = `<figure class="vision-hero">
        ${img
          ? `<button type="button" class="vision-img-btn" data-action="vision-full" aria-label="ボードを全画面で見る" style="aspect-ratio:${img.width || 16} / ${img.height || 9}">
              <img class="vision-img" src="${img.dataUrl}" alt="ビジョンボード">
            </button>`
          : `<div class="vision-blank">
              <p>ビジョンボードの画像がありません</p>
              <button type="button" class="btn btn-primary" data-action="vision-pick-image">${icon('image')}画像を選ぶ</button>
            </div>`}
        ${word ? `<figcaption class="vision-caption">
          <span class="vision-caption-label">今日の言葉</span>
          <span class="vision-word${[...word].length > 16 ? ' vision-word--long' : ''}">${esc(word)}</span>
        </figcaption>` : ''}
      </figure>`;

    const link = (view, label, value) => `<li><a class="link-row" href="#${view}"><span>${label}</span><b>${value}</b>${rowArrow()}</a></li>`;
    const numbers = [compoundRow(S.growthDays(today).length), streakRow(S.growthStreak(today))];
    if (v && v.year) numbers.push(yearRow(v.year, today));

    return `<div class="view view-vision">
      ${storageBanner(ctx)}
      ${viewHeader(esc(title), { action: `<button type="button" class="btn btn-secondary btn-sm" data-action="vision-edit">${icon('edit')}Vision を編集</button>` })}
      ${hero}
      <section class="section">
        ${sectionHead('今日')}
        <ul class="list">
          ${link('today', 'Daily', progress.total ? `${progress.done} / ${progress.total}` : 'なし')}
          ${link('goals', '今週の目標', weekGoals.length ? `${weekDone} / ${weekGoals.length}` : '未設定')}
          ${link('journal', '日記', wrote ? '' : '未記入')}
          ${link('record', '夜のチェック', S.getCheckin(today) ? '' : '未チェック')}
        </ul>
      </section>
      <section class="section">
        ${sectionHead('積み上げ')}
        ${numberList(numbers)}
      </section>
      ${heatmap(today, v && v.year)}
      <section class="section">
        ${sectionHead('なりたい姿')}
        ${v && v.statement.trim() ? `<p class="panel vision-statement">${esc(v.statement)}</p>` : '<p class="muted-box">未設定</p>'}
      </section>
      <section class="section">
        ${sectionHead('キーワード', keywords.length || null)}
        ${keywords.length
          ? `<ul class="list">${keywords.map((k) => `<li class="keyword"><span>${esc(k)}</span>${k === word ? '<small>今日の言葉</small>' : ''}</li>`).join('')}</ul>`
          : '<p class="muted-box">未設定</p>'}
      </section>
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
  const EMPTY_JOURNAL = { mood: null, growth: '', good: ['', '', ''], forOthers: '', discovery: '', tomorrow: '', memo: '' };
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
      <p class="note">${written} 日記入・色が濃いほど気分が良かった日</p>`;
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
      <div data-part="header">${viewHeader('日記')}</div>
      <div class="datebar" data-part="datebar">
        ${dateBar({
          title: formatMonthDay(date),
          now: '今日',
          isNow: isToday,
          prev: 'data-action="journal-prev" aria-label="前の日"',
          next: 'data-action="journal-next" aria-label="次の日"',
          back: 'data-action="journal-today"',
          nextDisabled: isToday,
        })}
      </div>
      <p class="journal-auto" data-part="summary">Daily ${p.total ? `${p.done} / ${p.total} 完了` : 'なし'}・ToDo ${doneTodos} 件完了・日記の連続 ${streak} 日</p>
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
          <span class="jlabel">今日誰かのために行動したこと<small>（感謝を伝えられなくてもよし）</small></span>
          <textarea class="textarea" name="forOthers" rows="2" maxlength="${S.LIMITS.journalText}">\n${esc(j.forOthers)}</textarea>
        </label>
        <label class="jfield">
          <span class="jlabel">新しい発見を一つ</span>
          <textarea class="textarea" name="discovery" rows="2" maxlength="${S.LIMITS.journalText}">\n${esc(j.discovery)}</textarea>
        </label>
        <label class="jfield">
          <span class="jlabel">明日の自分へ一言</span>
          <input class="input" name="tomorrow" maxlength="${S.LIMITS.journalLine}" value="${esc(j.tomorrow)}" placeholder="明日いちばん大事にしたいこと">
        </label>
        <label class="jfield">
          <span class="jlabel">自由メモ</span>
          <textarea class="textarea" name="memo" rows="4" maxlength="${S.LIMITS.journalMemo}">\n${esc(j.memo)}</textarea>
        </label>
        <p class="journal-status" data-journal-status>${saved ? '保存済み' : '入力すると自動で保存されます'}</p>
      </form>
      <section class="panel journal-cal" data-part="calendar" aria-label="日記のカレンダー">${calendar(state, ui, today)}</section>
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：目標
   * ------------------------------------------------------------------ */
  const PERIOD_NAMES = { week: '週', month: '月', year: '年' };
  const CURRENT_NAMES = { week: '今週', month: '今月', year: '今年' };
  function periodTitle(period, key) {
    if (period === 'week') return `${formatShort(key)}〜${formatShort(addDays(key, 6))}`;
    if (period === 'month') return `${key.slice(0, 4)}年${Number(key.slice(5, 7))}月`;
    return `${key}年`;
  }

  function formatNumber(n) {
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  }

  function goalItem(g) {
    const id = esc(g.id);
    const p = S.goalProgress(g);
    const pct = Math.min(100, Math.round((p.value / p.target) * 100));
    const parent = g.parentId ? S.getGoal(g.parentId) : null;
    const isCheck = g.measure === 'check';
    const unit = g.measure === 'daily' ? '回' : esc(g.unit);
    const meta = [];
    if (g.theme) meta.push(`<span>${esc(g.theme)}</span>`);
    if (g.measure === 'daily') {
      const titles = g.dailyIds.map((d) => S.getDaily(d)).filter(Boolean).map((d) => esc(d.title));
      meta.push(`<span>${titles.length ? `Daily：${titles.join('・')}` : '<b class="is-alert">数える Daily がありません</b>'}</span>`);
    }
    if (parent) meta.push(`<span>${periodTitle(parent.period, parent.periodKey)}の目標：${esc(parent.title)}</span>`);
    return `<li class="item goal${isCheck ? '' : ' goal--number'}${p.achieved ? ' is-achieved' : ''}" data-id="${id}">
      ${isCheck ? `<label class="check">
        <input type="checkbox" data-action="toggle-goal" data-id="${id}"${g.done ? ' checked' : ''} aria-label="「${esc(g.title)}」を達成にする">
        <span class="check-ui">${icon('check')}</span>
      </label>` : ''}
      <button type="button" class="item-body" data-action="edit-goal" data-id="${id}">
        <span class="item-title">${esc(g.title)}</span>
        ${meta.length ? `<span class="item-meta">${meta.join('')}</span>` : ''}
        ${isCheck ? '' : `<span class="goal-progress">
          <span class="goal-bar" aria-hidden="true"><span style="width:${pct}%"></span></span>
          <span class="goal-num"><b>${formatNumber(p.value)}</b> / ${formatNumber(p.target)} ${unit}</span>
        </span>`}
      </button>
      ${g.measure === 'count' ? `<span class="goal-steps">
        <button type="button" class="step-btn" data-action="goal-dec" data-id="${id}" aria-label="「${esc(g.title)}」を1減らす">${icon('minus')}</button>
        <button type="button" class="step-btn" data-action="goal-inc" data-id="${id}" aria-label="「${esc(g.title)}」を1増やす">${icon('plus')}</button>
      </span>` : ''}
      ${rowArrow()}
    </li>`;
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
      ${viewHeader('目標', { action: `<button type="button" class="btn btn-primary btn-sm" data-action="add-goal">${icon('plus')}目標を追加</button>` })}
      <div class="segmented" role="group" aria-label="期間の種類">${seg}</div>
      <div class="datebar">
        ${dateBar({
          title,
          now: CURRENT_NAMES[period],
          isNow: isCurrent,
          prev: `data-action="goal-shift" data-step="-1" aria-label="前の${PERIOD_NAMES[period]}"`,
          next: `data-action="goal-shift" data-step="1" aria-label="次の${PERIOD_NAMES[period]}"`,
          back: 'data-action="goal-current"',
        })}
      </div>
      ${goals.length
        ? `<p class="goal-summary">${achieved} / ${goals.length} 件達成</p>
           ${list(goals, goalItem)}`
        : emptyState(`${title}の目標はまだありません`)}
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 画面：メモ（書く・話す）
   * ------------------------------------------------------------------ */
  function timeOf(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function memoItem(m) {
    const id = esc(m.id);
    return `<li class="item memo-item" data-id="${id}">
      <button type="button" class="item-body" data-action="edit-memo" data-id="${id}">
        <span class="memo-meta">${timeOf(m.createdAt)}${m.source === 'voice' ? '・音声で入力' : ''}</span>
        <span class="memo-body">${esc(m.text)}</span>
      </button>
      ${rowArrow()}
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
      <div data-part="header">${viewHeader('メモ')}</div>
      <div class="datebar" data-part="datebar">
        ${dateBar({
          title: formatMonthDay(date),
          now: '今日',
          isNow: isToday,
          prev: 'data-action="memo-prev" aria-label="前の日"',
          next: 'data-action="memo-next" aria-label="次の日"',
          back: 'data-action="memo-today"',
          nextDisabled: isToday,
        })}
      </div>
      <section class="memo-composer" data-part="editor" data-keep="memo:${date}" aria-label="メモを書く">
        <textarea class="textarea memo-input" id="memo-text" rows="3" maxlength="${S.LIMITS.memo}" placeholder="${ctx.touch ? '' : 'Ctrl＋Enter で追加'}" aria-label="メモ"></textarea>
        <div class="memo-actions">
          <button type="button" class="memo-tool" data-action="memo-voice" aria-pressed="false">${icon('mic')}<span data-voice-label>音声で入力</span></button>
          <span class="spacer"></span>
          <button type="button" class="btn btn-primary" data-action="memo-add">${icon('plus')}メモを追加</button>
        </div>
        <p class="memo-status" data-memo-status role="status" aria-live="polite"></p>
      </section>
      <section class="section" data-part="list">
        ${sectionHead(isToday ? '今日のメモ' : `${formatMonthDay(date)}のメモ`, memos.length)}
        ${memos.length ? list(memos, memoItem) : '<p class="muted-box">まだメモはありません</p>'}
        ${kagami && kagami.enabled ? '<p class="note">メモは、その日の日記ファイルに入れてカガミに送られます。</p>' : ''}
      </section>
    </div>`;
  }

  /* ------------------------------------------------------------------
   * 夜のチェック・実績
   * ------------------------------------------------------------------ */
  const pctOf = (rate) => (rate == null ? null : Math.round(rate * 100));

  /** 達成率 → 色の濃さ（0〜4） */
  function rateLevel(st) {
    if (!st.total) return 'none';
    if (st.rate >= 1) return 4;
    if (st.rate >= 0.8) return 3;
    if (st.rate >= 0.5) return 2;
    if (st.rate > 0) return 1;
    return 0;
  }

  const dayName = (key, today) => (key === today ? '今日' : `昨日（${formatShort(key)}）`);

  /** ルーティンのチェックを始める行（行全体を押せる） */
  function checkinRow(date, title, sub) {
    return `<button type="button" class="link-row checkin-row" data-action="open-checkin" data-date="${date}">
      <span class="checkin-row-text"><span>${title}</span>${sub ? `<small>${sub}</small>` : ''}</span>${rowArrow()}
    </button>`;
  }

  const countText = (st) => [
    st.total ? `${st.done} / ${st.total} 完了` : '',
    st.wtotal ? `週の枠 ${st.wdone} / ${st.wtotal}` : '',
  ].filter(Boolean).join('・');

  /** 今日・Daily 画面の案内。チェックの時刻を過ぎて、まだチェックしていないときだけ出す */
  function checkinNotice(ctx) {
    const { state, today } = ctx;
    const target = R.targetDate();
    if (!R.isCheckinTime() || S.getCheckin(target)) return '';
    const st = R.dayStat(target);
    if (!R.hasRoutines(st) && !state.checkins.length) return '';
    return `<div class="panel checkin-notice">${checkinRow(target, `${dayName(target, today)}のルーティンをチェックする`, countText(st))}</div>`;
  }

  /** 実績画面のいちばん上の、チェックを始める・やり直す行 */
  function recordToday(ctx) {
    const { today } = ctx;
    const target = R.targetDate();
    const c = S.getCheckin(target);
    const counts = countText(R.dayStat(target));
    const rows = [checkinRow(
      target,
      `${dayName(target, today)}のルーティンを${c ? 'チェックし直す' : 'チェックする'}`,
      c ? [counts, `+${R.xpOf(c)} XP`].filter(Boolean).join('・') : counts,
    )];
    // 昨日のチェックを忘れていたら、昨日の分もできるようにする（さかのぼれるのは前の日まで）
    const yesterday = addDays(today, -1);
    const yst = R.dayStat(yesterday);
    if (target === today && !S.getCheckin(yesterday) && R.hasRoutines(yst)) {
      rows.push(checkinRow(yesterday, `${dayName(yesterday, today)}のルーティンをチェックする`, `<b class="is-alert">未チェック</b>${countText(yst) ? `・${countText(yst)}` : ''}`));
    }
    return `<ul class="list">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>`;
  }

  function recordNumbers(sum, hasWeekly) {
    const lv = sum.level;
    const monthPct = pctOf(sum.month.rate);
    return `<section class="section">
      ${sectionHead('記録')}
      ${numberList([
        {
          label: 'レベル',
          value: `Lv.<b>${lv.level}</b> ${esc(lv.title)}`,
          sub: `次のレベルまで ${lv.rest} XP・累計 ${sum.xp.toLocaleString()} XP<br>チェック +${R.XP.checkin}、できたルーティン1件 +${R.XP.done}、パーフェクト +${R.XP.perfect}${hasWeekly ? `、週の枠1件 +${R.XP.weekly}` : ''}`,
        },
        { label: 'チェックの連続', value: `<b>${sum.checkinStreak}</b>日`, sub: `最高 ${sum.bestCheckinStreak} 日・通算 ${sum.checkins} 日` },
        { label: 'パーフェクト', value: `<b>${sum.perfectDays}</b>日`, sub: `連続 ${sum.perfectStreak} 日・最高 ${sum.bestPerfectStreak} 日。毎日の枠をすべてできた日` },
        { label: '今月の達成率', value: monthPct == null ? '–' : `<b>${monthPct}</b>%`, sub: sum.month.total ? `${sum.month.done} / ${sum.month.total}` : '' },
        { label: 'できた回数', value: `<b>${sum.totalDone}</b>回` },
      ])}
    </section>`;
  }

  function recordDayDetail(key, today) {
    if (!key || key > today) return '';
    const st = R.dayStat(key);
    let head;
    if (st.checked) {
      head = `<p class="rdetail-sub">${st.total ? `${st.done} / ${st.total} できた` : 'ルーティンなし'}</p>`;
    } else if (!R.hasRoutines(st)) {
      head = '<p class="rdetail-sub">この日のルーティンはありません</p>';
    } else {
      head = `<p class="rdetail-sub">未チェック${st.total ? `・Daily ${st.done} / ${st.total} 完了` : ''}</p>`;
    }
    const itemList = (items) => `<ul class="rdetail-list">${items.map((i) => `<li class="${i.done ? 'is-done' : 'is-missed'}">${icon(i.done ? 'check' : 'x')}<span>${esc(i.title)}</span></li>`).join('')}</ul>`;
    const daily = st.items.filter((i) => !i.weekly);
    const weekly = st.items.filter((i) => i.weekly);
    const items = (daily.length ? itemList(daily) : '')
      + (weekly.length ? `<p class="rdetail-group">週の枠 ${st.wdone} / ${st.wtotal}</p>${itemList(weekly)}` : '');
    // チェックできるのは今日と前の日まで（寝る前にチェックして、翌朝に直すこともできる）
    let action = '';
    if (key >= addDays(today, -1) && (st.checked || R.hasRoutines(st))) {
      const label = st.checked ? 'この日をチェックし直す' : 'この日をチェックする';
      action = `<button type="button" class="btn btn-secondary btn-sm rdetail-action" data-action="open-checkin" data-date="${key}">${label}</button>`;
    }
    return `<div class="rdetail" aria-live="polite">
      <p class="rdetail-title">${formatMonthDay(key)}</p>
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
        if (st.perfect) perfect += 1;
      }
      if (key === today) cls.push('is-today');
      if (key === ui.recordDay) cls.push('is-selected');
      cells.push(`<button type="button" class="${cls.join(' ')}" data-action="record-day" data-date="${key}"${future ? ' disabled' : ''} aria-label="${label}"${key === ui.recordDay ? ' aria-pressed="true"' : ''}>${d}</button>`);
    }
    return `<section class="section record-cal" aria-label="チェックのカレンダー">
      ${sectionHead('カレンダー', `${checked}日チェック・パーフェクト${perfect}日`)}
      <div class="panel">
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
          <span>達成率　低<i class="rcal-swatch l1"></i><i class="rcal-swatch l2"></i><i class="rcal-swatch l3"></i><i class="rcal-swatch l4"></i>100%</span>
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
      <div class="panel">
        <div class="wchart">${bars.join('')}</div>
        <p class="note">${any ? '今日の分は、チェックすると入ります' : 'まだ記録がありません'}</p>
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
          <span>連続 <b>${st.streak}</b>${unit}</span>
          <span>最高 <b>${st.best}</b>${unit}</span>
          <span>30日 <b>${rate == null ? '–' : `${rate}%`}</b></span>
          <span>累計 <b>${st.total}</b>回</span>
        </div>
      </li>`;
    }).join('');
    return `<section class="section" aria-label="ルーティン別の記録">
      ${sectionHead('ルーティン別', '直近14日', '<a class="link" href="#daily">Daily を開く</a>')}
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
    const weeks = ws.weeks.map((w, i) => {
      const isCurrent = i === ws.weeks.length - 1;
      const cls = ['wk-week'];
      if (w.total) cls.push(`l${rateLevel({ total: w.total, rate: w.rate })}`);
      if (w.complete) cls.push('is-complete');
      if (isCurrent) cls.push('is-current');
      if (isCurrent && !w.complete) cls.push('is-open');
      const value = w.total ? `${w.done}/${w.total}` : '–';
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
          <span>連続 <b>${r.streak}</b>回</span>
          <span>8週 <b>${r.scheduled ? `${r.done} / ${r.scheduled}` : '–'}</b>${rate == null ? '' : `（${rate}%）`}</span>
        </div>
      </li>`;
    }).join('');
    return `<section class="section" aria-label="週の枠">
      ${sectionHead('週の枠', cur.total ? `今週 ${cur.done} / ${cur.total}` : '今週の予定なし', '<a class="link" href="#daily">Daily を開く</a>')}
      <div class="panel">
        <ol class="wk-weeks" aria-label="直近8週の週の枠">${weeks}</ol>
        <p class="note">すべてできた週 ${ws.completeWeeks}週・連続 ${ws.streak}週・最高 ${ws.best}週</p>
      </div>
      <ul class="rstats wk-routines">${rows}</ul>
    </section>`;
  }

  function recordBadges(sum) {
    const earned = sum.badges.filter((b) => b.earned).length;
    const items = sum.badges.map((b) => `<li class="badge-row${b.earned ? '' : ' is-locked'}">
        <span class="badge-text"><span>${esc(b.label)}</span><small>${esc(b.desc)}</small></span>
        <span class="badge-count">${Math.min(b.value, b.target)} / ${b.target}</span>
      </li>`).join('');
    return `<section class="section" aria-label="バッジ">
      ${sectionHead('バッジ', `${earned} / ${sum.badges.length} 獲得`)}
      <ul class="list">${items}</ul>
    </section>`;
  }

  function viewRecord(ctx) {
    const { state, today } = ctx;
    const hasAny = state.dailies.length > 0 || state.checkins.length > 0;
    if (!hasAny) {
      return `<div class="view view-record">
        ${storageBanner(ctx)}
        ${viewHeader('実績')}
        ${emptyState('ルーティンはまだありません', '<a class="btn btn-primary btn-sm" href="#daily">Daily を開く</a>')}
      </div>`;
    }
    const sum = R.summary(today);
    return `<div class="view view-record">
      ${storageBanner(ctx)}
      ${viewHeader('実績')}
      ${recordToday(ctx)}
      ${recordCalendar(ctx)}
      ${recordNumbers(sum, state.dailies.some((d) => d.weekly) || state.checkins.some((c) => c.wtotal > 0))}
      ${recordWeekly(ctx)}
      ${recordRoutines(ctx)}
      ${recordWeeks(today)}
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
    const row = (d) => {
      const a = answers[d.id];
      const before = R.streakBefore(d, date);
      const meta = before >= 1 ? `${before}${unitOf(d)}連続中` : daysLabel(d.days);
      const state = a === true ? 'done' : a === false ? 'missed' : '';
      return `<li class="crow" data-id="${esc(d.id)}" data-answer="${state}">
        <div class="crow-text">
          <span class="crow-title">${esc(d.title)}</span>
          <span class="crow-meta">${meta}</span>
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
      ? `${everyDay.length ? `<ul class="crows">${everyDay.map(row).join('')}</ul>` : ''}
         ${weeklyBlock}`
      : '<p class="checkin-lead">ルーティンはありません。チェックした記録だけを残せます。</p>';
    return `<header class="sheet-head">
        <h2 class="sheet-title" id="checkin-title">${formatMonthDay(date)}のルーティン</h2>
        <button type="button" class="icon-btn" data-checkin-close aria-label="閉じる">${icon('x')}</button>
      </header>
      <div class="sheet-body checkin-body">${body}</div>
      <footer class="sheet-foot">
        <span class="checkin-progress" data-checkin-progress>${all.length ? `${answered} / ${all.length} 回答` : ''}</span>
        <span class="spacer"></span>
        <button type="button" class="btn btn-ghost" data-checkin-close>閉じる</button>
        <button type="button" class="btn btn-primary" data-action="checkin-submit"${answered < all.length ? ' disabled' : ''}>${again ? 'チェックを更新' : 'チェックを記録'}</button>
      </footer>`;
  }

  /** チェックの結果 */
  function checkinResult(r) {
    const { date, stat, before, after, newBadges, today, week } = r;
    const lv = after.level;
    const gain = after.xp - before.xp;
    const chain = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = addDays(date, -i);
      const st = key > today ? null : R.dayStat(key);
      const cls = ['chain-day'];
      if (st && st.checked) cls.push('is-checked', `l${rateLevel(st)}`);
      const text = st && st.checked ? (st.total ? `${Math.round(st.rate * 100)}%` : 'なし') : '–';
      chain.push(`<li class="${cls.join(' ')}"><span class="chain-box">${text}</span><span class="chain-label">${WEEKDAYS[weekday(key)]}</span></li>`);
    }
    const rows = [];
    if (stat.total) rows.push({ label: '達成率', value: `<b>${Math.round(stat.rate * 100)}</b>%`, sub: `${stat.done} / ${stat.total} できた${stat.perfect ? '（パーフェクト）' : ''}` });
    if (stat.wtotal) {
      rows.push({
        label: '週の枠',
        value: `<b>${stat.wdone}</b> / ${stat.wtotal}`,
        sub: week.after.complete ? '今週の予定をすべてできました' : `今週 ${week.after.done} / ${week.after.total}`,
      });
    }
    rows.push({
      label: 'XP',
      value: `<b>${gain >= 0 ? `+${gain}` : gain}</b>`,
      sub: `${lv.level > before.level.level ? `Lv.${before.level.level} から Lv.${lv.level} に上がりました` : `Lv.${lv.level}`}・次のレベルまで ${lv.rest} XP`,
    });
    rows.push({ label: 'チェックの連続', value: `<b>${after.checkinStreak}</b>日` });
    return `<header class="sheet-head">
        <h2 class="sheet-title" id="checkin-title">${formatMonthDay(date)}の結果</h2>
        <button type="button" class="icon-btn" data-checkin-close aria-label="閉じる">${icon('x')}</button>
      </header>
      <div class="sheet-body">
        ${numberList(rows)}
        <section>
          ${sectionHead('直近7日')}
          <ol class="result-chain">${chain.join('')}</ol>
        </section>
        ${newBadges.length ? `<section>
          ${sectionHead('新しいバッジ', newBadges.length)}
          <ul class="list">${newBadges.map((b) => `<li class="badge-row"><span class="badge-text"><span>${esc(b.label)}</span><small>${esc(b.desc)}</small></span></li>`).join('')}</ul>
        </section>` : ''}
      </div>
      <footer class="sheet-foot">
        <button type="button" class="btn btn-secondary" data-action="checkin-record">実績を開く</button>
        <span class="spacer"></span>
        <button type="button" class="btn btn-primary" data-action="checkin-journal" data-date="${date}">日記を開く</button>
      </footer>`;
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
    EMPTY_JOURNAL,
    streakLevel,
    periodTitle,
    PERIOD_NAMES,
    checkinForm,
    checkinResult,
    render: (name, ctx) => (VIEWS[name] || viewToday)(ctx),
  };
})(window.Kojin = window.Kojin || {});

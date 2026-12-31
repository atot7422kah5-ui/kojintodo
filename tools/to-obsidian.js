#!/usr/bin/env node
/**
 * to-obsidian.js — エクスポートした JSON を Obsidian の保管庫（Vault）に変換する
 *
 *   node tools/to-obsidian.js <kojintodo-backup-YYYY-MM-DD.json> <出力フォルダ>
 *
 * - データの読み込み・集計・日記の書式は、アプリ本体（js/）のコードをそのまま使う。
 *   そのため、レベルや連続記録はアプリの画面と、日記はカガミに送っている Markdown と同じになる。
 * - 元の JSON は `_移行元データ/` にそのまま残す。
 * - 最後に「元データの文章がすべて Markdown に入っているか」を確かめ、欠けがあれば終了コード 1 で終わる。
 * - 外部への通信はしない。
 */
'use strict';

// メモの時刻や日付は日本時間で書き出す（実行するパソコンの設定に左右されないようにする）
process.env.TZ = process.env.KOJINTODO_TZ || 'Asia/Tokyo';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS_DIR = path.join(__dirname, '..', 'js');
const QUADRANTS = [
  ['q1', '今すぐやる（重要 × 緊急）'],
  ['q2', '計画してやる（重要 × 緊急でない）'],
  ['q3', '任せる・手早く（重要でない × 緊急）'],
  ['q4', 'やらない・後回し（重要でない × 緊急でない）'],
  [null, '未分類'],
];
const COUNTED = {
  todos: 'ToDo', dailies: 'Daily', goals: '目標', journals: '日記', memos: 'メモ', checkins: '夜のチェック',
};

/* ---------------- アプリ本体の読み込み ---------------- */
function loadApp() {
  const mem = new Map();
  const context = {
    localStorage: {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
    },
    document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] },
    addEventListener() {},
    crypto: globalThis.crypto,
    console,
    setTimeout,
    clearTimeout,
  };
  context.window = context;
  vm.createContext(context);
  ['utils.js', 'store.js', 'record.js', 'kagami.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(JS_DIR, f), 'utf8'), context, { filename: f });
  });
  return context.Kojin;
}

/* ---------------- 書式の補助 ---------------- */
const oneLine = (s) => String(s || '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
const lines = (s) => String(s || '').replace(/\r\n?/g, '\n').trim().split('\n');
const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);
const page = (...parts) => `${parts.flat(Infinity).join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;

/** 複数行の文章を、箇条書きの下の階層に入れる */
function subItem(text, indent = '    ') {
  if (!String(text || '').trim()) return [];
  const [first, ...rest] = lines(text);
  return [`${indent}- ${first}`, ...rest.map((l) => (l.trim() ? `${indent}  ${l}` : ''))];
}

/** ひと続きの日付を月ごとにまとめる（例: - 2026-12：1, 2, 5） */
function datesByMonth(dates) {
  const months = new Map();
  dates.forEach((d) => {
    const m = d.slice(0, 7);
    months.set(m, (months.get(m) || []).concat(Number(d.slice(8))));
  });
  return [...months].map(([m, days]) => `- ${m}：${days.join(', ')}`);
}

/* ---------------- 変換 ---------------- */
function buildVault(K, raw, rawText, today) {
  const S = K.store;
  const { WEEKDAYS, isoToKey } = K.utils;
  const st = S.getState();
  const files = new Map();
  const daysLabel = (d) => (d.days.length === 7 ? '毎日' : [...d.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((n) => WEEKDAYS[n]).join('・'));

  /* ToDo（Tasks プラグインの書式：➕作成日 📅締切 ✅完了日） */
  const todoLine = (t) => [
    `- [${t.completed ? 'x' : ' '}] ${oneLine(t.title)} ➕ ${isoToKey(t.createdAt)}`
      + `${t.dueDate ? ` 📅 ${t.dueDate}` : ''}${t.completed ? ` ✅ ${isoToKey(t.completedAt)}` : ''}`,
    ...subItem(t.memo),
  ];
  const byDue = (a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || a.createdAt.localeCompare(b.createdAt);
  const open = st.todos.filter((t) => !t.completed).sort(byDue);
  const done = st.todos.filter((t) => t.completed).sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  files.set('ToDo.md', page(
    '# ToDo', '',
    '象限を変えるときは、行を別の見出しの下へ移します。終わったらチェックを付けます。', '',
    QUADRANTS.map(([q, label]) => [`## ${label}`, '', open.filter((t) => t.quadrant === q).map(todoLine), '']),
  ));
  if (done.length) {
    const quadrantName = Object.fromEntries(QUADRANTS.map(([q, label]) => [q, label.split('（')[0]]));
    const months = [...new Set(done.map((t) => isoToKey(t.completedAt).slice(0, 7)))];
    files.set('ToDo（完了）.md', page(
      '# 完了した ToDo', '',
      months.map((m) => [
        `## ${m}`, '',
        done.filter((t) => isoToKey(t.completedAt).startsWith(m)).map((t) => {
          const [head, ...memo] = todoLine(t);
          return [head, t.quadrant ? `    - 象限：${quadrantName[t.quadrant]}` : [], ...memo];
        }),
        '',
      ]),
    ));
  }

  /* ルーティン */
  const routine = (d) => {
    const s = K.record.routineStats(d, today);
    return [
      `### ${oneLine(d.title)}`, '',
      `- 曜日：${daysLabel(d)}`,
      `- 開始日：${d.startDate}`,
      `- 連続：${s.streak}回（最高 ${s.best}回）／累計 ${s.total}回／直近30日の達成率 ${pct(s.rate)}`,
      '',
      d.doneDates.length ? ['できた日', '', datesByMonth(d.doneDates), ''] : [],
    ];
  };
  const daily = st.dailies.filter((d) => !d.weekly);
  const weekly = st.dailies.filter((d) => d.weekly);
  files.set('ルーティン.md', page(
    '# ルーティン', '',
    `連続・累計・達成率は、移行した時点（${today}）の値です。自動では増えません。`,
    '日々のチェックは、その日の日記の「今日のルーティン」に付けます。項目を変えるときは [[テンプレート/日記|日記のテンプレート]] を直します。', '',
    daily.length ? ['## 毎日の枠', '', daily.map(routine)] : [],
    weekly.length ? ['## 週の枠', '', weekly.map(routine)] : [],
  ));

  /* 目標 */
  const periodName = (g) => {
    if (g.period === 'year') return `${g.periodKey}年`;
    if (g.period === 'month') return `${Number(g.periodKey.slice(0, 4))}年${Number(g.periodKey.slice(5))}月`;
    const [from, to] = S.periodRange('week', g.periodKey);
    return `${from} 〜 ${to} の週`;
  };
  const goalLine = (g) => {
    const p = S.goalProgress(g);
    const parent = g.parentId && S.getGoal(g.parentId);
    const names = g.dailyIds.map((id) => S.getDaily(id)).filter(Boolean).map((d) => oneLine(d.title));
    const unit = g.measure === 'daily' ? '回' : g.unit;
    return [
      `- [${p.achieved ? 'x' : ' '}] ${oneLine(g.title)}${g.measure === 'check' ? '' : `（${p.value} / ${p.target}${unit}）`}`,
      g.theme ? `    - テーマ：${oneLine(g.theme)}` : [],
      names.length ? `    - 数えるルーティン：${names.join('、')}` : [],
      parent ? `    - つながる目標：${oneLine(parent.title)}（${periodName(parent)}）` : [],
    ];
  };
  const goalGroup = (period, label) => {
    const list = st.goals.filter((g) => g.period === period);
    const keys = [...new Set(list.map((g) => g.periodKey))].sort().reverse();
    return keys.length ? [`## ${label}`, '', keys.map((k) => {
      const group = list.filter((g) => g.periodKey === k);
      return [`### ${periodName(group[0])}`, '', group.map(goalLine), ''];
    })] : [];
  };
  files.set('目標.md', page(
    '# 目標', '', `進み具合の数字は、移行した時点（${today}）の値です。以降は手で書き換えます。`, '',
    goalGroup('year', '年の目標'), goalGroup('month', '月の目標'), goalGroup('week', '週の目標'),
  ));

  /* Vision */
  const v = st.vision;
  const image = st.visionImage && /^data:image\/(\w+);base64,(.+)$/.exec(st.visionImage.dataUrl);
  const imageFile = image ? `添付/vision-board.${image[1] === 'jpeg' ? 'jpg' : image[1]}` : null;
  if (image) files.set(imageFile, Buffer.from(image[2], 'base64'));
  if (v || image) {
    files.set('Vision.md', page(
      `# ${(v && oneLine(v.title)) || 'Vision'}`, '',
      v && v.year ? [`ビジョンの年：${v.year}年`, ''] : [],
      image ? [`![[${imageFile}]]`, ''] : [],
      v && v.statement.trim() ? ['## なりたい姿', '', lines(v.statement), ''] : [],
      v && v.keywords.length ? ['## 今日の言葉（キーワード）', '', v.keywords.map((k) => `- ${oneLine(k)}`), ''] : [],
    ));
  }

  /* 実績 */
  const sum = K.record.summary(today);
  files.set('実績.md', page(
    '# 実績', '',
    `Kojin ToDo で積み上げた記録です（${today} 時点）。Obsidian では自動で増えません。`, '',
    `- レベル：Lv.${sum.level.level}「${sum.level.title}」（${sum.xp} XP）`,
    `- チェックした日：${sum.checkins}日（連続 ${sum.checkinStreak}日・最高 ${sum.bestCheckinStreak}日）`,
    `- パーフェクト：${sum.perfectDays}日（最高 ${sum.bestPerfectStreak}日連続）`,
    `- できたルーティン：累計 ${sum.totalDone}回`,
    `- 前進した日：${S.growthDays(today).length}日（連続 ${S.growthStreak(today)}日）`,
    `- 日記の連続：${S.journalStreak(today)}日`, '',
    '## バッジ', '',
    sum.badges.map((b) => `- [${b.earned ? 'x' : ' '}] ${b.label}：${b.desc}`), '',
    st.checkins.length ? [
      '## 夜のチェックの記録', '',
      '| 日付 | 毎日の枠 | 週の枠 | XP |', '| --- | --- | --- | --- |',
      st.checkins.slice().reverse().map((c) => `| [[日記/${c.date}\\|${c.date}]] | ${c.total ? `${c.done} / ${c.total}` : '—'} | ${c.wtotal ? `${c.wdone} / ${c.wtotal}` : '—'} | ${K.record.xpOf(c)} |`),
    ] : [],
  ));

  /* 日記（カガミに送っている Markdown と同じ書式） */
  const dates = [...new Set([...st.journals, ...st.memos, ...st.checkins].map((x) => x.date))].sort();
  dates.forEach((date) => {
    files.set(`日記/${date}.md`, K.kagami.buildMarkdown(date, S.getJournal(date), S.memosFor(date), S.getCheckin(date)));
  });

  /* 日記のテンプレート（今のルーティンを入れておく） */
  const check = (d) => `- [ ] ${oneLine(d.title)}${d.days.length === 7 ? '' : `（${daysLabel(d)}）`}`;
  files.set('テンプレート/日記.md', page(
    '---', 'date: {{date:YYYY-MM-DD}}', 'mood: ', 'source: obsidian', '---', '',
    '# {{date:YYYY-MM-DD}}（{{date:dd}}）の日記', '',
    '## 今日の気分', '（1 しんどい／2 いまいち／3 ふつう／4 いい感じ／5 最高）', '',
    '## 今日の1%成長', '', '## 良かったこと', '1. ', '2. ', '3. ', '',
    '## 明日の自分へ一言', '', '## 自由メモ', '',
    st.dailies.length ? ['## 今日のルーティン', daily.map(check), weekly.length ? ['', '### 週の枠', weekly.map(check)] : [], ''] : [],
    '## 今日のメモ', '- ',
  ));

  /* ホーム */
  const query = (...q) => ['```tasks', 'not done', 'path includes ToDo', ...q, '```', ''];
  files.set('ホーム.md', page(
    '# ホーム', '',
    `[[ToDo]]　[[ルーティン]]　[[目標]]　${files.has('Vision.md') ? '[[Vision]]　' : ''}[[実績]]`, '',
    '今日の日記は、画面左のデイリーノート（カレンダーのアイコン）から作れます。', '',
    '## 期限切れ・今日まで', '', query('due before tomorrow', 'sort by due'),
    '## これから7日', '', query('due after today', 'due before in 8 days', 'sort by due'),
    '> [!note] 上の一覧には「Tasks」プラグインが必要です',
    '> 設定 → コミュニティプラグイン → 閲覧 で「Tasks」を入れて有効にすると表示されます。入れなくても [[ToDo]] はそのまま使えます。',
  ));

  /* Obsidian の設定（新しい保管庫として開いたときに使われる） */
  const json = (o) => `${JSON.stringify(o, null, 2)}\n`;
  files.set('.obsidian/app.json', json({ attachmentFolderPath: '添付' }));
  files.set('.obsidian/daily-notes.json', json({ folder: '日記', format: 'YYYY-MM-DD', template: 'テンプレート/日記' }));
  files.set('.obsidian/templates.json', json({ folder: 'テンプレート' }));

  files.set('_移行元データ/kojintodo-backup.json', rawText);
  return files;
}

/* ---------------- 確認 ---------------- */
/** 元データの文章を1行ずつ取り出し、Markdown に入っていないものを返す */
function findMissing(raw, files) {
  const corpus = [...files].filter(([name]) => name.endsWith('.md') && !name.startsWith('テンプレート/')).map(([, body]) => body).join('\n');
  const flat = corpus.replace(/\s+/g, ' ');
  const missing = [];
  const need = (where, text) => String(text || '').split(/\r\n?|\n/).map((l) => l.trim()).filter(Boolean)
    .forEach((l) => { if (!flat.includes(l.replace(/\s+/g, ' '))) missing.push(`${where}: ${l}`); });
  const each = (kind, fn) => (Array.isArray(raw[kind]) ? raw[kind] : []).forEach((x) => fn(x || {}));
  each('todos', (t) => { need('ToDo', t.title); need('ToDo のメモ', t.memo); });
  each('dailies', (d) => need('Daily', d.title));
  each('goals', (g) => { need('目標', g.title); need('目標のテーマ', g.theme); });
  each('journals', (j) => [j.growth, ...(j.good || []), j.tomorrow, j.memo].forEach((t) => need(`日記 ${j.date}`, t)));
  each('memos', (m) => need(`メモ ${m.date}`, m.text));
  each('checkins', (c) => (c.items || []).forEach((i) => need(`チェック ${c.date}`, i.title)));
  if (raw.vision) [raw.vision.title, raw.vision.statement, ...(raw.vision.keywords || [])].forEach((t) => need('Vision', t));
  if (raw.visionImage && ![...files.keys()].some((n) => n.startsWith('添付/'))) missing.push('Vision の画像');
  return missing;
}

function main() {
  const [input, outDir] = process.argv.slice(2);
  if (!input || !outDir) {
    console.error('使い方: node tools/to-obsidian.js <エクスポートした JSON> <出力フォルダ>');
    process.exit(2);
  }
  if (fs.existsSync(outDir) && fs.readdirSync(outDir).length) {
    console.error(`出力フォルダが空ではありません（上書きを防ぐため中止しました）: ${outDir}`);
    process.exit(2);
  }
  const rawText = fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, '');
  const raw = JSON.parse(rawText);
  const K = loadApp();
  K.store.importJson(rawText); // 形式が違うファイルはここで例外になる
  const today = K.utils.dateKey(raw.exportedAt ? new Date(raw.exportedAt) : new Date());
  const files = buildVault(K, raw, rawText, today);

  files.forEach((body, name) => {
    const file = path.join(outDir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  });

  const state = K.store.getState();
  let ok = true;
  console.log(`書き出し日: ${today}`);
  Object.entries(COUNTED).forEach(([kind, label]) => {
    const before = Array.isArray(raw[kind]) ? raw[kind].length : 0;
    const after = state[kind].length;
    if (before !== after) ok = false;
    console.log(`${before === after ? 'OK' : '要確認'}  ${label}: ${before} 件 → ${after} 件`);
  });
  const missing = findMissing(raw, files);
  if (missing.length) ok = false;
  console.log(missing.length ? `要確認  見つからない文章: ${missing.length} 件` : 'OK  元データの文章はすべて Markdown に入っています');
  missing.forEach((m) => console.log(`  - ${m}`));
  console.log(`${files.size} ファイルを書き出しました: ${outDir}`);
  process.exitCode = ok ? 0 : 1;
}

main();

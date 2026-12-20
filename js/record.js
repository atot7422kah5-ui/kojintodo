/**
 * record.js — 夜のチェックの集計（XP・レベル・連続記録・バッジ・カレンダー・週ごとの達成率）
 *
 * 集計はすべて保存済みのデータ（Daily の完了日・夜のチェックの記録）から毎回計算する。
 * XP・レベル・バッジは「チェックした日の記録」だけから数えるため、Daily を削除しても
 * それまでに積み上げたポイントは減らない。
 * 達成率・パーフェクト・ランクは「毎日の枠」だけで決め、「週の枠」は週ごとに別に数える。
 */
(function (K) {
  'use strict';

  const { addDays, diffDays, weekday } = K.utils;
  const S = K.store;

  /* ------------------------------------------------------------------
   * XP とレベル
   * ------------------------------------------------------------------ */
  const XP = { checkin: 10, done: 10, perfect: 20, weekly: 20 };

  const isPerfect = (c) => c.total > 0 && c.done === c.total;

  /** その日のチェックで得た XP（チェック 10・できた 1件 10・パーフェクト +20・週の枠 1件 20） */
  function xpOf(c) {
    return XP.checkin + c.done * XP.done + (isPerfect(c) ? XP.perfect : 0) + (c.wdone || 0) * XP.weekly;
  }

  // レベル n → n+1 に必要な XP は 100 + 25×(n−1)
  const needFor = (level) => 100 + 25 * (level - 1);

  const TITLES = [
    { min: 1, label: 'はじめの一歩' },
    { min: 3, label: '芽ばえ' },
    { min: 5, label: '習慣の芽' },
    { min: 10, label: '継続の人' },
    { min: 15, label: '積み上げ職人' },
    { min: 20, label: '鉄の意志' },
    { min: 30, label: 'Discipline' },
    { min: 40, label: '1% Master' },
    { min: 50, label: 'Legend' },
  ];

  function titleOf(level) {
    let label = TITLES[0].label;
    TITLES.forEach((t) => { if (level >= t.min) label = t.label; });
    return label;
  }

  function levelInfo(xp) {
    let level = 1;
    let floor = 0;
    while (xp >= floor + needFor(level) && level < 999) {
      floor += needFor(level);
      level += 1;
    }
    const need = needFor(level);
    const into = xp - floor;
    return { level, xp, into, need, rest: need - into, pct: Math.floor((into / need) * 100), title: titleOf(level) };
  }

  /* ------------------------------------------------------------------
   * バッジ（一度取ったら消えない：最高記録・累計で判定）
   * ------------------------------------------------------------------ */
  const BADGES = [
    { id: 'checkin-1', metric: 'checkins', target: 1, label: 'はじめてのチェック', desc: '1日の終わりに、はじめてチェックした' },
    { id: 'streak-3', metric: 'bestCheckinStreak', target: 3, label: '3日連続', desc: '3日続けてチェックした' },
    { id: 'streak-7', metric: 'bestCheckinStreak', target: 7, label: '1週間連続', desc: '7日続けてチェックした' },
    { id: 'streak-21', metric: 'bestCheckinStreak', target: 21, label: '21日連続', desc: '習慣の入口。21日続けてチェックした' },
    { id: 'streak-66', metric: 'bestCheckinStreak', target: 66, label: '66日連続', desc: '習慣化の目安。66日続けてチェックした' },
    { id: 'streak-100', metric: 'bestCheckinStreak', target: 100, label: '100日連続', desc: '100日続けてチェックした' },
    { id: 'perfect-1', metric: 'perfectDays', target: 1, label: 'はじめてのパーフェクト', desc: 'その日のルーティンをすべてやり切った' },
    { id: 'perfect-week', metric: 'bestPerfectStreak', target: 7, label: 'パーフェクトウィーク', desc: '7日続けてパーフェクト' },
    { id: 'perfect-30', metric: 'perfectDays', target: 30, label: 'パーフェクト30日', desc: 'パーフェクトの日が通算30日' },
    { id: 'done-100', metric: 'totalDone', target: 100, label: '累計100回', desc: 'ルーティンを通算100回やり切った' },
    { id: 'done-500', metric: 'totalDone', target: 500, label: '累計500回', desc: 'ルーティンを通算500回やり切った' },
    { id: 'done-1000', metric: 'totalDone', target: 1000, label: '累計1000回', desc: 'ルーティンを通算1000回やり切った' },
  ];

  /* ------------------------------------------------------------------
   * 日ごとの記録
   * ------------------------------------------------------------------ */

  /**
   * その日の達成状況。チェック済みの日はその記録、まだの日は今の Daily の状態から作る。
   * { key, done, total, rate, checked, perfect, wdone, wtotal, items }
   * done / total / rate / perfect は毎日の枠、wdone / wtotal は週の枠
   */
  function dayStat(key) {
    const c = S.getCheckin(key);
    if (c) {
      return {
        key,
        done: c.done,
        total: c.total,
        rate: c.total ? c.done / c.total : 0,
        checked: true,
        perfect: isPerfect(c),
        wdone: c.wdone || 0,
        wtotal: c.wtotal || 0,
        items: c.items,
      };
    }
    const items = S.checkinItems(key);
    const daily = items.filter((i) => !i.weekly);
    const weekly = items.filter((i) => i.weekly);
    const done = daily.filter((i) => i.done).length;
    return {
      key,
      done,
      total: daily.length,
      rate: daily.length ? done / daily.length : 0,
      checked: false,
      perfect: false,
      wdone: weekly.filter((i) => i.done).length,
      wtotal: weekly.length,
      items,
    };
  }

  /** その日にチェックするルーティンがあるか（毎日の枠・週の枠のどちらか） */
  const hasRoutines = (st) => st.total + st.wtotal > 0;

  /** 集計に含める日か（今日はチェックするまで「途中」とみなして含めない） */
  function countable(stat, today) {
    if (stat.key > today || stat.total === 0) return false;
    return stat.key < today || stat.checked;
  }

  /** 期間の達成率 { done, total, rate, days } */
  function rangeRate(from, to, today) {
    let done = 0;
    let total = 0;
    let days = 0;
    for (let key = from; key <= to && key <= today; key = addDays(key, 1)) {
      const st = dayStat(key);
      if (!countable(st, today)) continue;
      done += st.done;
      total += st.total;
      days += 1;
    }
    return { done, total, rate: total ? done / total : null, days };
  }

  /* ------------------------------------------------------------------
   * 連続記録
   * ------------------------------------------------------------------ */

  /** dates（昇順の日付）の最長連続日数 */
  function bestRun(dates) {
    let best = 0;
    let run = 0;
    let prev = null;
    dates.forEach((d) => {
      run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    });
    return best;
  }

  /** 今日（まだなら昨日）から続いている連続日数 */
  function currentRun(set, today) {
    let key = set.has(today) ? today : addDays(today, -1);
    let n = 0;
    while (set.has(key) && n < 4000) {
      n += 1;
      key = addDays(key, -1);
    }
    return n;
  }

  /** ルーティンごとの最長連続（対象の曜日だけを数える） */
  function routineBest(d, today) {
    let best = 0;
    let run = 0;
    const from = d.doneDates.length && d.doneDates[0] > d.startDate ? d.doneDates[0] : d.startDate;
    for (let key = from; key <= today; key = addDays(key, 1)) {
      if (!S.isScheduled(d, key)) continue;
      if (S.isDone(d, key)) {
        run += 1;
        best = Math.max(best, run);
      } else if (key !== today) {
        run = 0;
      }
    }
    return best;
  }

  /** 対象日 date の前日までに続いている連続（「できたら n 日連続」の表示用） */
  function streakBefore(d, date) {
    let key = addDays(date, -1);
    let n = 0;
    for (let i = 0; i < 400 && key >= d.startDate; i += 1) {
      if (S.isScheduled(d, key)) {
        if (!S.isDone(d, key)) break;
        n += 1;
      }
      key = addDays(key, -1);
    }
    return n;
  }

  /** ルーティンごとの記録（直近30日の達成率・連続・最長） */
  function routineStats(d, today) {
    const from = addDays(today, -29) > d.startDate ? addDays(today, -29) : d.startDate;
    let scheduled = 0;
    let done = 0;
    for (let key = from; key <= today; key = addDays(key, 1)) {
      if (!S.isScheduled(d, key)) continue;
      const isDoneDay = S.isDone(d, key);
      if (key === today && !isDoneDay && !S.getCheckin(today)) continue; // 今日はまだ途中
      scheduled += 1;
      if (isDoneDay) done += 1;
    }
    return {
      streak: S.streak(d, today),
      best: Math.max(routineBest(d, today), S.streak(d, today)),
      rate: scheduled ? done / scheduled : null,
      done,
      scheduled,
      total: d.doneDates.length,
    };
  }

  /* ------------------------------------------------------------------
   * まとめ
   * ------------------------------------------------------------------ */
  function summary(today) {
    const checkins = S.getState().checkins.filter((c) => c.date <= today);
    const dates = checkins.map((c) => c.date);
    const perfectDates = checkins.filter(isPerfect).map((c) => c.date);
    const xp = checkins.reduce((n, c) => n + xpOf(c), 0);
    const monthStart = `${today.slice(0, 7)}-01`;
    const stats = {
      checkins: checkins.length,
      checkinStreak: currentRun(new Set(dates), today),
      bestCheckinStreak: bestRun(dates),
      perfectDays: perfectDates.length,
      perfectStreak: currentRun(new Set(perfectDates), today),
      bestPerfectStreak: bestRun(perfectDates),
      totalDone: checkins.reduce((n, c) => n + c.done + (c.wdone || 0), 0),
      xp,
      level: levelInfo(xp),
      month: rangeRate(monthStart, today, today),
    };
    stats.badges = BADGES.map((b) => ({
      ...b, value: stats[b.metric], earned: stats[b.metric] >= b.target,
    }));
    return stats;
  }

  /* ------------------------------------------------------------------
   * 週の枠（決まった曜日にやること。週ごとに「予定した回数のうち何回できたか」を数える）
   * ------------------------------------------------------------------ */
  const WEEKS_SHOWN = 8;

  const weeklies = () => S.getState().dailies.filter((d) => d.weekly);

  /**
   * monday から始まる週の、週の枠の達成状況。
   * 過ぎた日はチェックの記録（なければ今の Daily）、これからの日は今の予定から数える。
   * { monday, done, total, missed, open, rate, complete, over }
   */
  function weekStat(monday, today) {
    let done = 0;
    let total = 0;
    let open = 0;
    const list = weeklies();
    for (let i = 0; i < 7; i += 1) {
      const key = addDays(monday, i);
      if (key > today) {
        const n = list.filter((d) => S.isScheduled(d, key)).length;
        total += n;
        open += n;
        continue;
      }
      const st = dayStat(key);
      total += st.wtotal;
      done += st.wdone;
      if (key === today && !st.checked) open += st.wtotal - st.wdone; // 今日はチェックするまで「途中」
    }
    return {
      monday,
      done,
      total,
      missed: total - done - open,
      open,
      rate: total ? done / total : null,
      complete: total > 0 && done === total,
      over: addDays(monday, 6) < today,
    };
  }

  /** 1つの週の枠ルーティンの、ある週の予定日と状態 */
  function routineWeek(d, monday, today, checkedToday) {
    const slots = [];
    for (let i = 0; i < 7; i += 1) {
      const key = addDays(monday, i);
      if (!S.isScheduled(d, key)) continue;
      let status;
      if (S.isDone(d, key)) status = 'done';
      else if (key > today) status = 'upcoming';
      else if (key === today && !checkedToday) status = 'pending';
      else status = 'missed';
      slots.push({ key, status });
    }
    const count = (st) => slots.filter((x) => x.status === st).length;
    const done = count('done');
    const missed = count('missed');
    let status = 'before';
    if (slots.length) {
      if (done === slots.length) status = 'done';
      else if (missed && done) status = 'part';
      else if (missed) status = 'missed';
      else status = 'pending';
    }
    return { monday, slots, done, missed, status };
  }

  /** 週の枠のまとめ（今週・直近8週・コンプリートした週の連続） */
  function weeklySummary(today) {
    const thisMonday = mondayOf(today);
    const checkedToday = Boolean(S.getCheckin(today));
    const weeks = [];
    for (let i = WEEKS_SHOWN - 1; i >= 0; i -= 1) weeks.push(weekStat(addDays(thisMonday, -7 * i), today));
    const current = weeks[weeks.length - 1];

    // すべてできた週の連続（今週がまだ途中なら先週から数える）
    let streak = 0;
    let m = current.complete ? thisMonday : addDays(thisMonday, -7);
    for (let i = 0; i < 520; i += 1) {
      if (!weekStat(m, today).complete) break;
      streak += 1;
      m = addDays(m, -7);
    }
    // 最高記録：週の枠をはじめた週から数える
    const starts = weeklies().map((d) => d.startDate)
      .concat(S.getState().checkins.filter((c) => c.wtotal > 0).map((c) => c.date));
    let best = streak;
    let completeWeeks = 0;
    if (starts.length) {
      let run = 0;
      for (let w = mondayOf(starts.sort()[0]); w <= thisMonday; w = addDays(w, 7)) {
        const ws = w === thisMonday ? current : weekStat(w, today);
        if (ws.complete) {
          run += 1;
          completeWeeks += 1;
          best = Math.max(best, run);
        } else if (w !== thisMonday) {
          run = 0;
        }
      }
    }

    const routines = weeklies().map((d) => {
      const history = [];
      let done = 0;
      let missed = 0;
      for (let i = WEEKS_SHOWN - 1; i >= 0; i -= 1) {
        const rw = routineWeek(d, addDays(thisMonday, -7 * i), today, checkedToday);
        history.push(rw);
        done += rw.done;
        missed += rw.missed;
      }
      return {
        daily: d,
        week: history[history.length - 1],
        history,
        done,
        scheduled: done + missed,
        rate: done + missed ? done / (done + missed) : null,
        streak: S.streak(d, today),
      };
    });
    return { current, weeks, streak, best, completeWeeks, routines };
  }

  /* ------------------------------------------------------------------
   * チェックの対象日・結果のランク
   * ------------------------------------------------------------------ */
  const LATE_NIGHT_HOUR = 5; // 0〜5時のチェックは「前の日」のチェックとして扱う

  /** 今チェックするなら何日のチェックか（深夜は、前の日がまだなら前の日） */
  function targetDate(now = new Date()) {
    const today = K.utils.dateKey(now);
    const yesterday = addDays(today, -1);
    if (now.getHours() < LATE_NIGHT_HOUR && !S.getCheckin(yesterday)) return yesterday;
    return today;
  }

  /** チェックの案内を出す時間帯か */
  function isCheckinTime(now = new Date()) {
    const hour = now.getHours();
    return hour >= S.getState().settings.checkinHour || hour < LATE_NIGHT_HOUR;
  }

  const RANKS = [
    { id: 'perfect', min: 1, label: 'PERFECT', title: '完璧な1日', message: 'すべてやり切りました。この積み上げが、未来の自分をつくります。' },
    { id: 'great', min: 0.8, label: 'GREAT', title: 'すばらしい1日', message: 'ほとんどできました。明日はパーフェクトを狙いましょう。' },
    { id: 'good', min: 0.5, label: 'GOOD', title: 'いい1日', message: '半分以上できました。続けることが、いちばんの力になります。' },
    { id: 'step', min: 0.0001, label: 'STEP', title: '前に進んだ1日', message: '一歩でも前へ。できたことを認めて、明日につなげましょう。' },
    { id: 'reset', min: 0, label: 'RESET', title: '明日の準備ができた', message: 'できなかった日も、ふりかえった人が強い。明日また積み上げましょう。' },
  ];
  const RANK_CHECKED = { id: 'checked', label: 'CHECKED', title: 'ふりかえり完了', message: 'この日のルーティンはありませんでした。チェックを記録しました。' };
  const RANK_WEEKLY_ONLY = { ...RANK_CHECKED, message: '毎日の枠のルーティンはない日でした。週の枠の記録を残しました。' };

  function rankOf(stat) {
    if (!stat.total) return stat.wtotal ? RANK_WEEKLY_ONLY : RANK_CHECKED;
    return RANKS.find((r) => stat.rate >= r.min) || RANKS[RANKS.length - 1];
  }

  /** 週の初め（月曜日） */
  const mondayOf = (key) => addDays(key, -((weekday(key) + 6) % 7));

  K.record = {
    XP,
    BADGES,
    TITLES,
    xpOf,
    levelInfo,
    isPerfect,
    dayStat,
    hasRoutines,
    rangeRate,
    routineStats,
    streakBefore,
    summary,
    targetDate,
    isCheckinTime,
    rankOf,
    mondayOf,
    weekStat,
    weeklySummary,
  };
})(window.Kojin = window.Kojin || {});

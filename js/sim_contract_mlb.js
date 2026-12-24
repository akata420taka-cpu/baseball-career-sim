/**
 * NPB1軍での継続的な活躍期間（年数・連続性・主力級シーズン数）を評価する
 */
function evaluateNpbActiveTrackRecord(p = player, lastSeasonStats = null, lastTitles = []) {
  const empty = {
    npbSeasonsTotal: 0,
    activeYearsTotal: 0,
    strongYearsTotal: 0,
    consecutiveActiveYears: 0,
    activeYearsInLast4: 0,
    activeYearsInLast3: 0,
    hasSustained3Years: false,
    hasSustained2Years: false,
    latestSeasonActive: false,
    latestSeasonStrong: false
  };
  if (!p) return empty;

  const isValidTitle = (t) => {
    if (!t) return false;
    if (typeof isValidPreTransferNpbSeasonTitle === "function") {
      return isValidPreTransferNpbSeasonTitle(t);
    }
    const nm = typeof t === "string" ? t : String(t.name || "");
    return Boolean(nm) && !/月間MVP|2軍|二軍|ファーム|イースタン|ウエスタン|兵役完了/.test(nm);
  };

  const addNumericStats = (dst, src) => {
    if (!src || typeof src !== "object") return;
    for (const k of Object.keys(src)) {
      if (k === "teamG") continue;
      const v = src[k];
      if (typeof v === "number" && Number.isFinite(v)) {
        dst[k] = (typeof dst[k] === "number" ? dst[k] : 0) + v;
      }
    }
  };

  const byYear = new Map();
  const allYearsSet = new Set();
  const hist = Array.isArray(p.history) ? p.history : [];

  hist.forEach((h, idx) => {
    if (!h) return;
    const yr = h.year != null ? h.year : `idx_${idx}`;
    const tn = String(h.teamName || "");
    if (tn.includes("尚武") || tn.includes("兵役") || tn.includes("一般現役兵")) return;
    allYearsSet.add(yr);

    const lg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
    if (lg !== "NPB" || tn.includes("NPB2軍")) return;

    let entry = byYear.get(yr);
    if (!entry) {
      entry = { year: yr, stats1: {}, war: 0, hasWar: false, titles: [] };
      byYear.set(yr, entry);
    }
    addNumericStats(entry.stats1, h.stats1);
    let w = typeof h.war === "number" && Number.isFinite(h.war) ? h.war : null;
    if (w === null && typeof calculateHistoryRecordWAR === "function") {
      const calc = calculateHistoryRecordWAR(h, p);
      if (calc && typeof calc.war === "number" && Number.isFinite(calc.war)) {
        w = calc.war;
      }
    }
    if (w !== null) {
      entry.war += w;
      entry.hasWar = true;
    }
    if (Array.isArray(h.titles)) {
      h.titles.forEach(t => {
        if (isValidTitle(t)) entry.titles.push(t);
      });
    }
  });

  // 進行中シーズンまたは未記録シーズン（テスト・プレビュー時）を二重計上せず補完
  const curYr = p.calendarYear ?? 2026;
  if (p.leagueMode === "NPB" && !byYear.has(curYr)) {
    const curSrc = lastSeasonStats || (!p._inOffseasonWrap ? p.current1 : null);
    if (curSrc && ((curSrc.g || 0) > 0 || (curSrc.ipOuts || 0) > 0)) {
      const entry = { year: curYr, stats1: {}, war: 0, hasWar: false, titles: [] };
      addNumericStats(entry.stats1, curSrc);
      if (typeof calculateHistoryRecordWAR === "function") {
        const calc = calculateHistoryRecordWAR({ leagueMode: "NPB", posName: p.posName, posKey: p.posKey, stats1: curSrc }, p);
        if (calc && typeof calc.war === "number" && Number.isFinite(calc.war)) {
          entry.war = calc.war;
          entry.hasWar = true;
        }
      }
      if (Array.isArray(lastTitles)) {
        lastTitles.forEach(t => {
          if (isValidTitle(t)) entry.titles.push(t);
        });
      }
      byYear.set(curYr, entry);
      allYearsSet.add(curYr);
    }
  } else if (p.leagueMode === "NPB" && byYear.has(curYr) && Array.isArray(lastTitles) && lastTitles.length > 0) {
    const curEntry = byYear.get(curYr);
    if (curEntry.titles.length === 0) {
      lastTitles.forEach(t => {
        if (isValidTitle(t)) curEntry.titles.push(t);
      });
    }
  }

  const orderedYears = Array.from(allYearsSet).sort((a, b) => {
    if (typeof a === "number" && typeof b === "number") return a - b;
    return String(a).localeCompare(String(b));
  });

  if (orderedYears.length === 0) return empty;

  const evalResults = orderedYears.map(yr => {
    const entry = byYear.get(yr);
    if (!entry) return { year: yr, isNpb: false, isActive: false, isStrong: false };

    const s1 = entry.stats1;
    const seasonWar = entry.hasWar ? entry.war : 0;
    const hasTitle = entry.titles.length > 0;
    const isPitcherYear = ((s1.ipOuts || 0) >= 30 && (s1.ab || 0) < 100)
      || (Boolean(p.isPitcher) && (s1.ab || 0) <= 20);

    let isActive = false;
    let isStrong = false;
    if (isPitcherYear) {
      const g = s1.g || 0;
      const gs = s1.gs || 0;
      const ipOuts = s1.ipOuts || 0;
      const sv = s1.sv || 0;
      const hld = s1.hld || 0;
      const era = typeof calcPitcherRates === "function" ? parseFloat(calcPitcherRates(s1).era) : NaN;
      const isStarterYear = g > 0 ? (gs >= g * 0.5) : ((p.pitcherRole || "SP") === "SP");

      if (isStarterYear) {
        isActive = (hasTitle && ipOuts >= 240)
          || (ipOuts >= 300 && !isNaN(era) && era <= 3.40)
          || (ipOuts >= 270 && !isNaN(era) && era <= 3.10 && seasonWar >= 2.0)
          || seasonWar >= 2.4;
        isStrong = (hasTitle && ipOuts >= 300)
          || (ipOuts >= 360 && !isNaN(era) && era <= 2.60)
          || seasonWar >= 4.0;
      } else {
        isActive = (hasTitle && g >= 35)
          || (g >= 40 && !isNaN(era) && era <= 3.10 && ((sv + hld) >= 18 || ipOuts >= 120))
          || (g >= 35 && !isNaN(era) && era <= 2.70 && (sv >= 18 || hld >= 18))
          || (g >= 35 && seasonWar >= 1.5);
        isStrong = (hasTitle && g >= 40)
          || (g >= 45 && !isNaN(era) && era <= 2.20 && (sv >= 25 || hld >= 25))
          || seasonWar >= 2.5;
      }
    } else {
      const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
      const hr = s1.hr || 0;
      const ops = typeof calcRates === "function" ? (parseFloat(calcRates(s1).ops) || 0) : 0;
      isActive = (hasTitle && pa >= 280)
        || (pa >= 360 && ops >= 0.740)
        || (pa >= 320 && ops >= 0.700 && seasonWar >= 2.0)
        || seasonWar >= 2.3;
      isStrong = (hasTitle && pa >= 360)
        || (pa >= 400 && (ops >= 0.840 || hr >= 25))
        || seasonWar >= 4.0;
    }

    return { year: yr, isNpb: true, isActive, isStrong };
  });

  const npbOnly = evalResults.filter(r => r.isNpb);
  const npbSeasonsTotal = npbOnly.length;
  const activeYearsTotal = npbOnly.filter(r => r.isActive).length;
  const strongYearsTotal = npbOnly.filter(r => r.isStrong).length;

  let consecutiveActiveYears = 0;
  for (let i = evalResults.length - 1; i >= 0; i--) {
    if (evalResults[i].isNpb && evalResults[i].isActive) {
      consecutiveActiveYears += 1;
    } else {
      break;
    }
  }

  const last4 = evalResults.slice(-4);
  const last3 = evalResults.slice(-3);
  const activeYearsInLast4 = last4.filter(r => r.isNpb && r.isActive).length;
  const activeYearsInLast3 = last3.filter(r => r.isNpb && r.isActive).length;
  const latest = evalResults[evalResults.length - 1];
  const latestSeasonActive = Boolean(latest && latest.isNpb && latest.isActive);
  const latestSeasonStrong = Boolean(latest && latest.isNpb && latest.isStrong);

  const hasSustained3Years = consecutiveActiveYears >= 3
    || (latestSeasonActive && activeYearsInLast4 >= 3 && activeYearsTotal >= 3);
  const hasSustained2Years = consecutiveActiveYears >= 2
    || (latestSeasonActive && activeYearsInLast3 >= 2 && activeYearsTotal >= 2);

  return {
    npbSeasonsTotal,
    activeYearsTotal,
    strongYearsTotal,
    consecutiveActiveYears,
    activeYearsInLast4,
    activeYearsInLast3,
    hasSustained3Years,
    hasSustained2Years,
    latestSeasonActive,
    latestSeasonStrong
  };
}

/**
 * MLB複数球団からのオファーを提示し、移籍先を選択させてMLBモード（162試合）へ移行する。
 * @param {string} routeLabel
 * @returns {Promise<{moved: boolean, log: string}>}
 */
function getMlbAttentionProfile(p) {
  if (!p) return { score: 40, tier: "低" };
  const keys = getStatKeys(Boolean(p.isPitcher));
  const avgStat = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  const lg = p.leagueMode || "NPB";
  let score = avgStat;

  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const refStats = (p.current1 && ((p.current1.g || 0) >= 10 || (p.current1.ipOuts || 0) >= 30))
    ? p.current1
    : (p.lastStats1 || (lastHist && lastHist.stats1) || null);
  const refTitles = (Array.isArray(p.lastTitles) && p.lastTitles.length > 0)
    ? p.lastTitles
    : ((lastHist && Array.isArray(lastHist.titles)) ? lastHist.titles : []);

  // リーグ格差補正：KBO・CPBLはMLBスカウトの評価基準が厳しく、突出した成績がないと注目が上がらない
  if (lg === "KBO") score -= 9;
  else if (lg === "CPBL") score -= 13;

  if (refStats) {
    if (p.isPitcher) {
      const era = parseFloat(calcPitcherRates(refStats).era);
      const ipOuts = refStats.ipOuts || 0;
      const g = refStats.g || 0;
      const sv = refStats.sv || 0;
      if (!isNaN(era)) {
        if (lg === "KBO" || lg === "CPBL") {
          if ((ipOuts >= 360 && era <= 2.20) || (g >= 45 && era <= 1.80 && sv >= 28)) score += 9;
          else if ((ipOuts >= 300 && era <= 2.75) || (g >= 40 && era <= 2.30 && sv >= 20)) score += 5;
          else if (ipOuts >= 240 && era <= 3.20) score += 2;
          else if (era >= 4.20) score -= 7;
        } else {
          if (ipOuts < 240 && g < 30) score -= 5;
          if (era <= 2.20 && (ipOuts >= 330 || g >= 45)) score += 8;
          else if (era <= 2.90 && (ipOuts >= 270 || g >= 35)) score += 4;
          else if (era >= 4.60) score -= 10;
          else if (era >= 3.80) score -= 5;
        }
      }
    } else {
      const ops = parseFloat(calcRates(refStats).ops) || 0;
      const pa = (refStats.ab || 0) + (refStats.bb || 0) + (refStats.hbp || 0) + (refStats.sf || 0);
      const hr = refStats.hr || 0;
      if (lg === "KBO" || lg === "CPBL") {
        if (pa >= 360 && (ops >= 0.980 || (ops >= 0.920 && hr >= 32))) score += 9;
        else if (pa >= 320 && (ops >= 0.900 || hr >= 25)) score += 5;
        else if (pa >= 280 && ops >= 0.840) score += 2;
        else if (ops < 0.750) score -= 6;
      } else {
        if (pa < 250) score -= 5;
        if (ops >= 0.900 && pa >= 360) score += 8;
        else if (ops >= 0.820 && pa >= 320) score += 4;
        else if (ops < 0.650) score -= 10;
        else if (ops < 0.720) score -= 5;
      }
    }
  }

  const nonMonthlyTitles = refTitles.filter(t => t && !String(t.name).startsWith("月間MVP"));
  const hasMvp = nonMonthlyTitles.some(t => String(t.name).startsWith("MVP"));
  if (hasMvp) score += 5;
  if (nonMonthlyTitles.length > 0) score += Math.min(5, nonMonthlyTitles.length * 2.5);
  if (p.wbcProven) score += (lg === "KBO" || lg === "CPBL") ? 5 : 4;
  if (p.isIkusei) score -= 15;
  if ((p.age || 18) >= 34) score -= ((p.age - 33) * 2);

  let npbTrack = null;
  if (lg === "NPB") {
    npbTrack = evaluateNpbActiveTrackRecord(p, refStats, refTitles);
    if (npbTrack.activeYearsTotal === 0) score -= 12;
    else if (!npbTrack.hasSustained2Years) score -= 7;
    else if (!npbTrack.hasSustained3Years) score -= 3;
    else score += npbTrack.strongYearsTotal >= 3 ? 5 : 3;
  }

  const rounded = Math.round(score);
  let tier = rounded >= 76 ? "特" : (rounded >= 66 ? "高" : (rounded >= 55 ? "中" : "低"));
  if (npbTrack) {
    if (npbTrack.activeYearsTotal === 0 && (tier === "特" || tier === "高")) tier = "中";
    else if (!npbTrack.hasSustained3Years && tier === "特") tier = "高";
  }
  return { score: rounded, tier, npbTrack };
}

/**
 * NPB→MLB 挑戦時の選手クラス・不成立率・契約形態割合を判定する（2026年基準）
 * 大型契約（ELITE・フルCORE）には約3年以上の継続したNPB1軍活躍期間も要求する。
 */
function classifyNpbToMlbTier(p = player, lastSeasonStats = null, lastTitles = [], routeLabel = "") {
  const applyOverseasFaBoost = (res) => {
    if (!res || res.trackTier === "RESTRICTED_MINOR") return res;
    let out = { ...res };
    if (routeLabel === "海外FA") {
      // 海外FAは譲渡金不要なためポスティングより交渉不成立率が低く、中堅ローテ層でもメジャー契約率が高い
      const failMult = out.tier === "ROTATION" ? 0.60 : (out.tier === "CORE" ? 0.70 : 0.80);
      const majAdd = out.tier === "ROTATION" ? 0.16 : (out.tier === "CORE" ? 0.05 : 0.02);
      const newMajor = Math.min(0.96, +(out.majorProbGivenOffer + majAdd).toFixed(2));
      const newSplit = Math.min(+(1 - newMajor).toFixed(2), out.splitProbGivenOffer);
      out = {
        ...out,
        failProb: Math.max(0.02, +(out.failProb * failMult).toFixed(2)),
        majorProbGivenOffer: newMajor,
        splitProbGivenOffer: newSplit
      };
    }
    // 34歳以上のMLB初挑戦は年齢リスク（特に野手の速球適応壁）によりメジャー保証率を下げ、スプリット/マイナー比率・不成立率を引き上げる
    const chalAge = (p && p.age) ? p.age : 28;
    const isBatChal = Boolean(p && !p.isPitcher);
    if (chalAge >= 34) {
      let majScale = 1.0;
      let failAdd = 0;
      if (isBatChal) {
        if (chalAge === 34) { majScale = 0.88; failAdd = 0.06; }
        else if (chalAge === 35) { majScale = 0.72; failAdd = 0.14; }
        else if (chalAge === 36) { majScale = 0.55; failAdd = 0.24; }
        else if (chalAge === 37) { majScale = 0.40; failAdd = 0.34; }
        else { majScale = 0.25; failAdd = 0.45; }
      } else {
        // 投手は35歳・菅野智之クラスまでメジャー保証の道が残るが、36歳以降は急減
        if (chalAge === 34) { majScale = 0.94; failAdd = 0.03; }
        else if (chalAge === 35) { majScale = 0.86; failAdd = 0.07; }
        else if (chalAge === 36) { majScale = 0.70; failAdd = 0.16; }
        else if (chalAge === 37) { majScale = 0.52; failAdd = 0.26; }
        else { majScale = 0.35; failAdd = 0.38; }
      }
      const adjMaj = Math.max(0.04, +(out.majorProbGivenOffer * majScale).toFixed(2));
      const shiftedToSplit = Math.max(0, +(out.majorProbGivenOffer - adjMaj).toFixed(2)) * 0.55;
      const adjSplit = Math.min(+(1 - adjMaj).toFixed(2), +(out.splitProbGivenOffer + shiftedToSplit).toFixed(2));
      out = {
        ...out,
        failProb: Math.min(0.92, +(out.failProb + failAdd).toFixed(2)),
        majorProbGivenOffer: adjMaj,
        splitProbGivenOffer: adjSplit
      };
    }
    return out;
  };
  const keys = getStatKeys(Boolean(p && p.isPitcher));
  const ovr = keys.reduce((acc, k) => acc + (p?.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  const nonMonthlyTitles = Array.isArray(lastTitles)
    ? lastTitles.filter(t => t && !String(t.name || "").startsWith("月間MVP"))
    : [];
  const titleCount = nonMonthlyTitles.length;
  const s = lastSeasonStats || p?.current1 || null;
  let seasonWar = 0;
  if (typeof getSeasonTotalWAR === "function" && s) {
    seasonWar = getSeasonTotalWAR(p, p?.calendarYear || null, "NPB", s);
  }
  let isSlump = false;
  if (!s) {
    isSlump = true;
  } else if (p && p.isPitcher) {
    const era = parseFloat(calcPitcherRates(s).era);
    const ipO = s.ipOuts || 0;
    const g = s.g || 0;
    isSlump = (ipO < 150 && g < 25) || (!isNaN(era) && era >= 4.00);
  } else {
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const ops = parseFloat(calcRates(s).ops) || 0;
    isSlump = pa < 250 || ops < 0.700;
  }
  const track = evaluateNpbActiveTrackRecord(p, s, nonMonthlyTitles);
  const trackMeta = {
    ovr,
    seasonWar,
    titleCount,
    isSlump,
    activeYearsTotal: track.activeYearsTotal,
    strongYearsTotal: track.strongYearsTotal,
    consecutiveActiveYears: track.consecutiveActiveYears,
    hasSustained3Years: track.hasSustained3Years,
    hasSustained2Years: track.hasSustained2Years
  };
  const isRestrictedMinorOnly = (typeof isNpbUnprovenForMlb3A === "function" && isNpbUnprovenForMlb3A(p, s))
    || (typeof isNpbMinimalOnlyForMlb2A === "function" && isNpbMinimalOnlyForMlb2A(p, s));
  if (p && !p.isPitcher && routeLabel === "ポスティング" && (p.age || 25) >= 31 && seasonWar < 1.8 && ovr < 56) {
    return {
      ...trackMeta,
      tier: "THIN_SLUMP",
      trackTier: "RESTRICTED_MINOR",
      failProb: (p.age || 25) >= 32 ? 0.93 : 0.86,
      majorProbGivenOffer: 0,
      splitProbGivenOffer: 0
    };
  }
  if (isRestrictedMinorOnly) {
    const tierMin = (!isSlump && (seasonWar >= 1.5 || ovr >= 58)) ? "ROTATION" : "THIN_SLUMP";
    return {
      ...trackMeta,
      tier: tierMin,
      trackTier: "RESTRICTED_MINOR",
      failProb: tierMin === "ROTATION" ? 0.48 : 0.85,
      majorProbGivenOffer: 0,
      splitProbGivenOffer: 0
    };
  }
  const hasMajorNpbAward = nonMonthlyTitles.some(t => /MVP|沢村賞/.test(String(t.name || "")));
  const isEliteQual = !isSlump && (
    (seasonWar >= 6.0 && ovr >= 74) ||
    (hasMajorNpbAward && seasonWar >= 5.5 && ovr >= 72) ||
    (titleCount >= 2 && seasonWar >= 5.5 && ovr >= 74)
  );
  if (isEliteQual) {
    if (track.hasSustained3Years && (track.strongYearsTotal || 0) >= 3) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "ELITE", trackTier: "SUSTAINED_3Y", failProb: 0.02, majorProbGivenOffer: 0.94, splitProbGivenOffer: 0.06 });
    }
    if (track.hasSustained3Years || track.hasSustained2Years) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "CORE", trackTier: track.hasSustained3Years ? "SUSTAINED_3Y" : "SUSTAINED_2Y", failProb: 0.05, majorProbGivenOffer: 0.85, splitProbGivenOffer: 0.12 });
    }
    if (track.activeYearsTotal >= 1) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "CORE", trackTier: "SINGLE_YEAR", failProb: 0.10, majorProbGivenOffer: 0.65, splitProbGivenOffer: 0.23 });
    }
    return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "ROTATION", trackTier: "NO_ACTIVE_YEAR", failProb: 0.22, majorProbGivenOffer: 0.32, splitProbGivenOffer: 0.28 });
  }
  // CORE（千賀・今永・鈴木・吉田・岡本・松井裕樹/藤川クラス＝NPBトップクラス）：WARと能力の両立を必須化（リリーフはWAR上限が低いため3.0+で判定）
  const isRelieverTierCheck = Boolean(p && p.isPitcher && p.pitcherRole && p.pitcherRole !== "SP");
  const isCoreQual = !isSlump && (
    (seasonWar >= 4.2 && ovr >= 68) ||
    (titleCount >= 1 && seasonWar >= (isRelieverTierCheck ? 3.0 : 3.8) && ovr >= 67) ||
    (ovr >= 72 && seasonWar >= (isRelieverTierCheck ? 2.8 : 3.5))
  );
  if (isCoreQual) {
    if (track.hasSustained3Years) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "CORE", trackTier: "SUSTAINED_3Y", failProb: 0.06, majorProbGivenOffer: 0.82, splitProbGivenOffer: 0.12 });
    }
    if (track.hasSustained2Years) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "CORE", trackTier: "SUSTAINED_2Y", failProb: 0.12, majorProbGivenOffer: 0.70, splitProbGivenOffer: 0.18 });
    }
    if (track.activeYearsTotal >= 1) {
      return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "ROTATION", trackTier: "SINGLE_YEAR", failProb: 0.22, majorProbGivenOffer: 0.32, splitProbGivenOffer: 0.28 });
    }
    return applyOverseasFaBoost({ ...trackMeta, hasMajorNpbAward, tier: "ROTATION", trackTier: "NO_ACTIVE_YEAR", failProb: 0.35, majorProbGivenOffer: 0.12, splitProbGivenOffer: 0.22 });
  }
  const batMidTierFailAdd = (p && !p.isPitcher && seasonWar < 3.0) ? 0.08 : 0;
  if (!isSlump && (seasonWar >= 2.0 || ovr >= 60)) {
    if (track.hasSustained3Years) {
      return applyOverseasFaBoost({ ...trackMeta, tier: "ROTATION", trackTier: "SUSTAINED_3Y", failProb: +(0.34 + batMidTierFailAdd).toFixed(2), majorProbGivenOffer: 0.25, splitProbGivenOffer: 0.30 });
    }
    if (track.hasSustained2Years || track.activeYearsTotal >= 1) {
      return applyOverseasFaBoost({ ...trackMeta, tier: "ROTATION", trackTier: "SINGLE_YEAR", failProb: +(0.46 + batMidTierFailAdd).toFixed(2), majorProbGivenOffer: 0.15, splitProbGivenOffer: 0.25 });
    }
    return applyOverseasFaBoost({ ...trackMeta, tier: "THIN_SLUMP", trackTier: "NO_ACTIVE_YEAR", failProb: +(0.62 + batMidTierFailAdd).toFixed(2), majorProbGivenOffer: 0.10, splitProbGivenOffer: 0.18 });
  }
  return {
    ...trackMeta,
    tier: "THIN_SLUMP",
    trackTier: track.hasSustained3Years ? "SUSTAINED_3Y" : "THIN_SLUMP",
    failProb: (p && !p.isPitcher) ? 0.90 : 0.84,
    majorProbGivenOffer: 0.04,
    splitProbGivenOffer: 0.10
  };
}

/**
 * NPB・KBO・CPBL→MLB挑戦時の契約形態・契約金・年俸・契約年数算出（2026年基準）
 */
function calculateMlbChallengeOffer(p = player, opts = {}) {
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const age = p.age || 25;
  // 25歳ルール判定は共通関数に統一（独立リーグ・兵役行除外、キューバ国内年数加算を含む）
  const rule25 = typeof getMlb25RuleStatus === "function"
    ? getMlb25RuleStatus(p, { forNextSeason: true, includeCurrentSeason: false })
    : { isIntlAmateurSubject: true, isUnder25Rule: ((p.age || 25) + 1) < 25 || (p.proYear || 1) < 6, effectiveAge: (p.age || 25) + 1, overseasProYears: p.proYear || 1 };
  const isIntlAmateurSubject = rule25.isIntlAmateurSubject;
  const proYears = rule25.overseasProYears;
  const originLeague = p.leagueMode === "KBO" ? "KBO" : (p.leagueMode === "CPBL" ? "CPBL" : "NPB");
  const lastTitles = Array.isArray(opts.lastTitles) ? opts.lastTitles : [];
  const hasTitles = lastTitles.length > 0 || (p.totalTitles || 0) > 0;
  const isRestrictedIntlAmateur = rule25.isUnder25Rule;
  const agentMultCh = getAgentSalaryMultiplier(p);
  const unprovenMlb3A = isNpbUnprovenForMlb3A(p, opts.lastSeasonStats || null);
  const minimalNpbFor2A = originLeague === "NPB"
    && typeof isNpbMinimalOnlyForMlb2A === "function"
    && isNpbMinimalOnlyForMlb2A(p, opts.lastSeasonStats || null);

  if (unprovenMlb3A || minimalNpbFor2A) {
    const hasMinNpbExp = typeof hasMinimalNpbFirstTeamExperience === "function" && hasMinimalNpbFirstTeamExperience(p);
    const targetMinLvl = (minimalNpbFor2A || ovr >= 55 || hasMinNpbExp) ? "2A" : "1A";
    const minSalUnp = targetMinLvl === "2A" ? 480 : 400;
    const bonusUnp = isRestrictedIntlAmateur ? Math.round((1500 + Math.max(0, ovr - 45) * 450) / 100) * 100 : 0;
    return {
      isRestrictedIntlAmateur,
      originLeague,
      contractType: "MINOR_INVITE",
      contractCategory: "MINOR_NRI",
      startStatus: "MINORS",
      offeredMinorLevel: targetMinLvl,
      years: 1,
      minSal: minSalUnp,
      maxSal: minSalUnp,
      majorSalary: 12000,
      minorSalary: minSalUnp,
      signingBonus: bonusUnp,
      minBonus: bonusUnp,
      maxBonus: Math.max(bonusUnp, 6000),
      hasOptOut: false,
      optOutYear: 0,
      mlbOptOutAfterYear1: false,
      hasNTC: false,
      contractBadge: `🌱 マイナー契約（${targetMinLvl || "3A"}）`,
      salDisp: bonusUnp > 0
        ? `1年 メジャー時${formatMoney(12000)}円 / ${targetMinLvl}時${formatMoney(minSalUnp)}円（契約金${formatMoney(bonusUnp)}円）`
        : `1年 メジャー時${formatMoney(12000)}円 / ${targetMinLvl}時${formatMoney(minSalUnp)}円`
    };
  }

  if (isRestrictedIntlAmateur) {
    let signingBonus = 5000;
    let minBonus = 1500;
    let maxBonus = 15000;
    if (ovr >= 72) {
      minBonus = 60000;
      maxBonus = 110000;
      signingBonus = Math.max(minBonus, Math.min(maxBonus, Math.round(((60000 + Math.max(0, ovr - 72) * 5500 + (hasTitles ? 8000 : 0)) * agentMultCh) / 500) * 500));
    } else if (ovr >= 63) {
      minBonus = 15000;
      maxBonus = 50000;
      signingBonus = Math.max(minBonus, Math.min(maxBonus, Math.round(((15000 + Math.max(0, ovr - 63) * 3800 + (hasTitles ? 4000 : 0)) * agentMultCh) / 500) * 500));
    } else {
      minBonus = 1500;
      maxBonus = 15000;
      signingBonus = Math.max(minBonus, Math.min(maxBonus, Math.round(((1500 + Math.max(0, ovr - 45) * 750) * agentMultCh) / 100) * 100));
    }
    return {
      isRestrictedIntlAmateur: true,
      originLeague,
      contractType: "MINOR_INVITE",
      contractCategory: "MINOR_NRI",
      startStatus: "MINORS",
      offeredMinorLevel: "3A",
      years: 1,
      minSal: 560,
      maxSal: 560,
      majorSalary: 12000,
      minorSalary: 560,
      signingBonus,
      minBonus,
      maxBonus,
      hasOptOut: false,
      optOutYear: 0,
      mlbOptOutAfterYear1: false,
      hasNTC: false,
      contractBadge: "🌱 マイナー契約（3A）",
      salDisp: `1年 メジャー時1.2億円 / 3A時560万円（契約金${formatMoney(signingBonus)}円）`
    };
  }

  // 満25歳以上 かつ プロ6年以上：リーグ別に契約形態（メジャー保証 / スプリット / マイナーNRI）を決定
  const npbTierInfo = originLeague === "NPB" ? classifyNpbToMlbTier(p, opts.lastSeasonStats || null, lastTitles, opts.routeLabel || "") : null;
  let chosenCategory = opts.forcedContractTier || null;
  if (!chosenCategory) {
    if (originLeague === "CPBL") {
      // CPBL旅外：75〜85%はマイナー(2A/3A)またはスプリット、メジャー完全保証は超特例（約15〜25%）のみ
      const isCpblSuperException = (ovr >= 72 && hasTitles && age <= 31) || (ovr >= 75 && age <= 32);
      const rCpbl = Math.random();
      if (isCpblSuperException && rCpbl < 0.22) {
        chosenCategory = "MAJOR";
      } else if ((ovr >= 63 || hasTitles) && rCpbl < 0.52) {
        chosenCategory = "SPLIT";
      } else {
        chosenCategory = "MINOR_NRI";
      }
    } else if (originLeague === "KBO") {
      // KBOポスティング：超大物以外は年俸3〜12億円の2〜4年またはスプリット/マイナーNRI中心
      const isKboMega = ovr >= 75 || (ovr >= 72 && hasTitles);
      const rKbo = Math.random();
      if (isKboMega) {
        chosenCategory = rKbo < 0.90 ? "MAJOR" : "SPLIT";
      } else if (ovr >= 66 && age <= 34) {
        chosenCategory = rKbo < 0.62 ? "MAJOR" : (rKbo < 0.84 ? "SPLIT" : "MINOR_NRI");
      } else if (ovr >= 61 && age <= 35) {
        chosenCategory = rKbo < 0.24 ? "MAJOR" : (rKbo < 0.58 ? "SPLIT" : "MINOR_NRI");
      } else {
        chosenCategory = rKbo < 0.30 ? "SPLIT" : "MINOR_NRI";
      }
    } else {
      // NPB：クラス別（ELITE/CORE/ROTATION/THIN_SLUMP）に応じた契約形態割合
      const rNpb = Math.random();
      if (rNpb < npbTierInfo.majorProbGivenOffer) {
        chosenCategory = "MAJOR";
      } else if (rNpb < npbTierInfo.majorProbGivenOffer + npbTierInfo.splitProbGivenOffer) {
        chosenCategory = "SPLIT";
      } else {
        chosenCategory = "MINOR_NRI";
      }
    }
  }

  if (chosenCategory === "MAJOR") {
    let minSal = 15000;
    let maxSal = 45000;
    let majorSalary = 25000;
    let years = 1;

    if (originLeague === "NPB") {
      // 2024〜2026年実例準拠（山本12年487億 / 吉田5年135億 / 鈴木5年127億 / 千賀5年112億 / 今永4年80億 / 村上2年53億 / 高橋・有原・藤浪3〜8億）
      const isNpbSp = Boolean(p.isPitcher && (!p.pitcherRole || p.pitcherRole === "SP"));
      const isNpbBatter = !p.isPitcher;
      if (npbTierInfo.tier === "ELITE") {
        minSal = isNpbSp ? 210000 : 180000;
        maxSal = isNpbSp ? 400000 : 320000;
        const sustainBonus = Math.min(40000, Math.max(0, (npbTierInfo.strongYearsTotal || 0) - 2) * 12000);
        const baseElite = isNpbSp ? 220000 : 185000;
        const eliteSlope = isNpbSp ? 22000 : 18000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((baseElite + Math.max(0, ovr - 72) * eliteSlope + (hasTitles ? 25000 : 0) + Math.max(0, npbTierInfo.seasonWar - 5.0) * 15000 + sustainBonus) * agentMultCh) / 1000) * 1000));
        if (isNpbSp) {
          // 山本由伸級（前例なき世代屈指の超エース）：26歳以下・OVR80以上・4年以上圧倒的実績・WAR6.5以上・沢村賞/MVP級
          const isGenerationalAce = age <= 26 && ovr >= 80 && (npbTierInfo.strongYearsTotal || 0) >= 4 && npbTierInfo.seasonWar >= 6.5 && Boolean(npbTierInfo.hasMajorNpbAward);
          years = isGenerationalAce ? (Math.random() < 0.50 ? 12 : 10) : (age <= 28 ? 7 : (age <= 30 ? 5 : 4));
        } else {
          // 野手はMLB適応リスクから5〜6年主力型、または村上型の「2〜3年高AAV＋再FA勝負」型に分岐
          const isShortBridgeBet = age <= 27 && Math.random() < 0.25;
          years = isShortBridgeBet ? (Math.random() < 0.5 ? 2 : 3) : (age <= 28 ? 6 : (age <= 30 ? 5 : 4));
          if (isShortBridgeBet) {
            majorSalary = Math.min(maxSal, Math.round((majorSalary * 1.12) / 1000) * 1000);
          }
        }
      } else if (npbTierInfo.tier === "CORE") {
        if (npbTierInfo.trackTier === "SUSTAINED_3Y") {
          // 千賀(5年$75M=年22.5億)・今永(4年80億)・鈴木(5年127億)・吉田(5年135億)・秋山(3年$21M=年10.5億)・福留(4年$48M)準拠
          minSal = isNpbBatter ? 105000 : 120000;
          maxSal = isNpbBatter ? 245000 : 265000;
          const coreBase = isNpbBatter ? 115000 : 130000;
          const coreSlope = isNpbBatter ? 11500 : 12500;
          majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((coreBase + Math.max(0, ovr - 64) * coreSlope + (hasTitles ? 20000 : 0)) * agentMultCh) / 1000) * 1000));
          years = (ovr >= 69 || npbTierInfo.seasonWar >= 4.2) ? (age <= 30 ? 5 : (isNpbBatter ? 3 : 4)) : (ovr >= 66 ? 3 : 2);
        } else if (npbTierInfo.trackTier === "SUSTAINED_2Y") {
          // 2年連続主力クラス：年7.5〜19億円・2〜4年
          minSal = 75000; maxSal = 190000;
          majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((88000 + Math.max(0, ovr - 64) * 11000 + (hasTitles ? 16000 : 0)) * agentMultCh) / 1000) * 1000));
          years = (ovr >= 70 || npbTierInfo.seasonWar >= 4.5) ? (age <= 30 ? 4 : 3) : (ovr >= 66 ? 2 : 1);
        } else if (npbTierInfo.trackTier === "SINGLE_YEAR") {
          // 単年ブレイク挑戦：年4.5〜11.5億円・1〜2年
          minSal = 45000; maxSal = 115000;
          majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((52000 + Math.max(0, ovr - 64) * 7500 + (hasTitles ? 12000 : 0)) * agentMultCh) / 1000) * 1000));
          years = ((ovr >= 70 || npbTierInfo.seasonWar >= 4.5) && age <= 29) ? 2 : 1;
        } else {
          minSal = 25000; maxSal = 60000;
          majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((30000 + Math.max(0, ovr - 64) * 4000) * agentMultCh) / 500) * 500));
          years = 1;
        }
      } else if (npbTierInfo.tier === "ROTATION") {
        // ローテ級・中堅海外FA（高橋光成1年$3M=4.5億・平野佳寿2年$6M=年4.5億・上原2年$10M=年7.5億・澤村2年$3M）準拠
        const isShortTrackRot = npbTierInfo.trackTier === "SINGLE_YEAR" || npbTierInfo.trackTier === "NO_ACTIVE_YEAR";
        minSal = isShortTrackRot ? 25000 : 38000;
        maxSal = isShortTrackRot ? 60000 : 95000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((isShortTrackRot ? 30000 : 45000) + Math.max(0, ovr - 58) * (isShortTrackRot ? 3500 : 5000) + (hasTitles ? 12000 : 0)) * agentMultCh / 500) * 500));
        years = (!isShortTrackRot && age <= 33 && ovr >= 63 && Math.random() < 0.60) ? 2 : 1;
      } else {
        minSal = 18000; maxSal = 40000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((21000 + Math.max(0, ovr - 54) * 2200) * agentMultCh) / 500) * 500));
        years = 1;
      }
      // 海外FAはポスティング譲渡金が不要なため、その分を年俸へ上乗せ（ELITE+5%、CORE+8%、中堅ローテ層+12%）
      const routeLabel = opts.routeLabel || "";
      if (routeLabel === "海外FA") {
        const ofaSalMult = npbTierInfo.tier === "ELITE" ? 1.05 : (npbTierInfo.tier === "CORE" ? 1.08 : 1.12);
        const ofaCapMult = npbTierInfo.tier === "ELITE" ? 1.04 : (npbTierInfo.tier === "CORE" ? 1.08 : 1.12);
        maxSal = Math.round((maxSal * ofaCapMult) / 1000) * 1000;
        majorSalary = Math.min(maxSal, Math.round((majorSalary * ofaSalMult) / 1000) * 1000);
      }
    } else if (originLeague === "KBO") {
      if (ovr >= 75 || (ovr >= 72 && hasTitles)) {
        minSal = 120000; maxSal = 240000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((130000 + Math.max(0, ovr - 72) * 18000 + (hasTitles ? 15000 : 0)) * agentMultCh) / 1000) * 1000));
        years = age <= 29 ? 5 : (age <= 31 ? 4 : 3);
      } else if (ovr >= 66) {
        minSal = 30000; maxSal = 120000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((38000 + Math.max(0, ovr - 66) * 11000 + (hasTitles ? 12000 : 0)) * agentMultCh) / 500) * 500));
        years = ovr >= 70 ? 4 : (ovr >= 68 ? 3 : 2);
      } else {
        minSal = 15000; maxSal = 38000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((18000 + Math.max(0, ovr - 60) * 3200) * agentMultCh) / 500) * 500));
        years = 1;
      }
    } else {
      minSal = 15000; maxSal = 45000;
      majorSalary = Math.max(minSal, Math.min(maxSal, Math.round(((18000 + Math.max(0, ovr - 68) * 4500 + (hasTitles ? 4000 : 0)) * agentMultCh) / 500) * 500));
      years = ovr >= 73 ? 2 : 1;
    }

    const isRelieverChallenge = Boolean(p.isPitcher && p.pitcherRole && p.pitcherRole !== "SP");
    if (isRelieverChallenge) {
      // MLBリリーフ市場は先発・野手よりAAVと年数が抑制される（NPBトップ守護神でも年8〜15億・最大4〜5年規模）
      const relSalMult = p.pitcherRole === "CP" ? 0.40 : 0.34;
      const relCap = p.pitcherRole === "CP" ? 120000 : 85000;
      const relMinFloor = 12000;
      majorSalary = Math.max(relMinFloor, Math.min(relCap, Math.round((majorSalary * relSalMult) / 500) * 500));
      minSal = Math.max(relMinFloor, Math.min(majorSalary, Math.round((minSal * relSalMult) / 500) * 500));
      maxSal = Math.max(majorSalary, Math.min(relCap, Math.round((maxSal * relSalMult) / 500) * 500));
      const maxRelYears = p.pitcherRole === "CP" ? (age <= 29 ? 5 : (age <= 31 ? 4 : 3)) : (age <= 29 ? 4 : 3);
      years = Math.min(years, maxRelYears);
    }

    if (age >= 33) {
      // 33歳以上の海外→MLB初移籍：野手は速球適応の年齢壁（秋山32歳年10.5億・福留31歳年18億）が厳しく、投手は35歳菅野（1年19.5億）まで高単年が残る
      const isBatVetMlb = !p.isPitcher;
      let vetAgeDisc = 1.0;
      let vetSalaryCap = Infinity;
      let vetMaxYears = years;
      if (isBatVetMlb) {
        if (age === 33) { vetAgeDisc = 0.86; vetMaxYears = 3; }
        else if (age === 34) { vetAgeDisc = 0.72; vetSalaryCap = 150000; vetMaxYears = 2; }
        else if (age === 35) { vetAgeDisc = 0.56; vetSalaryCap = 120000; vetMaxYears = 1; }
        else if (age === 36) { vetAgeDisc = 0.42; vetSalaryCap = 85000; vetMaxYears = 1; }
        else if (age === 37) { vetAgeDisc = 0.32; vetSalaryCap = 60000; vetMaxYears = 1; }
        else { vetAgeDisc = 0.24; vetSalaryCap = 40000; vetMaxYears = 1; }
      } else {
        if (age === 33) { vetAgeDisc = 0.94; vetMaxYears = 3; }
        else if (age === 34) { vetAgeDisc = 0.84; vetMaxYears = 2; }
        else if (age === 35) { vetAgeDisc = 0.76; vetSalaryCap = 210000; vetMaxYears = 1; }
        else if (age === 36) { vetAgeDisc = 0.58; vetSalaryCap = 150000; vetMaxYears = 1; }
        else if (age === 37) { vetAgeDisc = 0.44; vetSalaryCap = 100000; vetMaxYears = 1; }
        else { vetAgeDisc = 0.30; vetSalaryCap = 60000; vetMaxYears = 1; }
      }
      if (vetAgeDisc < 1.0 || vetSalaryCap < Infinity) {
        majorSalary = Math.max(15000, Math.min(vetSalaryCap, Math.round((majorSalary * vetAgeDisc) / 500) * 500));
        minSal = Math.max(15000, Math.min(majorSalary, Math.round((minSal * vetAgeDisc) / 500) * 500));
        maxSal = Math.max(minSal, Math.min(vetSalaryCap, Math.round((maxSal * vetAgeDisc) / 500) * 500));
        years = Math.min(vetMaxYears, Math.max(1, years));
      }
    }

    let hasOptOut = false;
    let optOutYear = 0;
    let mlbOptOutAfterYear1 = false;
    if (years >= 3 && majorSalary >= 120000 && Math.random() < 0.70) {
      hasOptOut = true;
      optOutYear = Math.random() < 0.45 ? 1 : 2;
      mlbOptOutAfterYear1 = optOutYear === 1;
    }
    const hasNTC = years >= 3 && majorSalary >= 250000;
    const badge = "👑 メジャー保証";
    return {
      isRestrictedIntlAmateur: false,
      originLeague,
      contractType: "MAJOR_GUARANTEED",
      contractCategory: "MAJOR",
      startStatus: "MAJOR",
      offeredMinorLevel: "3A",
      years,
      minSal,
      maxSal,
      majorSalary,
      minorSalary: majorSalary,
      signingBonus: 0,
      minBonus: 0,
      maxBonus: 0,
      hasOptOut,
      optOutYear,
      mlbOptOutAfterYear1,
      hasNTC,
      contractBadge: badge,
      salDisp: years >= 2
        ? `${years}年 年俸${formatMoney(majorSalary)}円（総額${formatMoney(majorSalary * years)}円）`
        : `単年 年俸${formatMoney(majorSalary)}円`
    };
  }

  const vetPedCh = typeof getTopLeagueVeteranPedigree === "function" ? getTopLeagueVeteranPedigree(p) : null;
  const legacyCh = typeof evaluatePreTransferNpbLegacy === "function" ? evaluatePreTransferNpbLegacy(p) : { tier: "C" };
  const isStrongVetNriCh = Boolean(
    (vetPedCh && (vetPedCh.hasStrongMlbPedigree || vetPedCh.hasStrongNpbPedigree || vetPedCh.isMlbLegendTier || vetPedCh.hasEliteTopLeaguePedigree))
    || ["S", "A"].includes(legacyCh.tier)
    || (p.career1?.g || 0) >= 60
    || (p.mlbServiceDays || 0) >= 172
  );

  // B. スプリット契約（2026年基準：メジャー時1.2〜2.5億 / マイナー時 標準1,500〜2,500万・実績者2,500〜5,000万）
  if (chosenCategory === "SPLIT") {
    const minSal = 12000;
    const maxSal = 25000;
    const majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((12000 + Math.max(0, ovr - 56) * 1400) / 500) * 500));
    const minorSalary = isStrongVetNriCh
      ? Math.max(2500, Math.min(5000, Math.round((2500 + Math.max(0, ovr - 58) * 250) / 100) * 100))
      : Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, ovr - 56) * 140) / 100) * 100));
    return {
      isRestrictedIntlAmateur: false,
      originLeague,
      contractType: "SPLIT_CONTRACT",
      contractCategory: "SPLIT",
      startStatus: "MINORS",
      offeredMinorLevel: "3A",
      years: 1,
      minSal,
      maxSal,
      majorSalary,
      minorSalary,
      signingBonus: 0,
      minBonus: 0,
      maxBonus: 0,
      hasOptOut: true,
      optOutYear: 0,
      mlbOptOutAfterYear1: false,
      hasNTC: false,
      contractBadge: "📝 スプリット（変動）",
      salDisp: `1年 メジャー時${formatMoney(majorSalary)}円 / マイナー時${formatMoney(minorSalary)}円`
    };
  }

  // C. マイナー契約・招待選手（NRI：CPBL下位・中堅は2Aスタートも混在、他は3Aスタート）
  const offeredMinorLvlNri = (originLeague === "CPBL" && ovr < 62) ? "2A" : "3A";
  const minSalNri = 12000;
  const maxSalNri = 25000;
  const majorSalaryNri = Math.max(minSalNri, Math.min(maxSalNri, Math.round((12000 + Math.max(0, ovr - 50) * (isStrongVetNriCh ? 800 : 500)) / 500) * 500));
  const minorSalaryNri = offeredMinorLvlNri === "2A"
    ? 480
    : (isStrongVetNriCh
      ? Math.max(2500, Math.min(5000, Math.round((2500 + Math.max(0, ovr - 54) * 220) / 100) * 100))
      : Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, ovr - 50) * 100) / 100) * 100)));
  return {
    isRestrictedIntlAmateur: false,
    originLeague,
    contractType: "MINOR_INVITE",
    contractCategory: "MINOR_NRI",
    startStatus: "MINORS",
    offeredMinorLevel: offeredMinorLvlNri,
    years: 1,
    minSal: minSalNri,
    maxSal: maxSalNri,
    majorSalary: majorSalaryNri,
    minorSalary: minorSalaryNri,
    signingBonus: 0,
    minBonus: 0,
    maxBonus: 0,
    hasOptOut: true,
    optOutYear: 0,
    mlbOptOutAfterYear1: false,
    hasNTC: false,
    contractBadge: `🌱 マイナー契約（${offeredMinorLvlNri}）`,
    salDisp: `1年 メジャー時${formatMoney(majorSalaryNri)}円 / ${offeredMinorLvlNri}時${formatMoney(minorSalaryNri)}円`
  };
}

function applyEraMlbOfferScale(terms) {
  if (!terms || typeof terms !== "object") return terms;
  const sc = typeof getHistoricalMlbSalaryScale === "function"
    ? getHistoricalMlbSalaryScale(player ? player.calendarYear : null, player)
    : 1.0;
  if (!sc || Math.abs(sc - 1.0) < 0.001) return terms;
  const scaleSal = (v, floorVal) => {
    const num = Number(v);
    if (!Number.isFinite(num) || num <= 0) return v;
    return Math.max(floorVal, Math.round((num * sc) / 100) * 100);
  };
  const minMajFloor = Math.max(2000, Math.round((12000 * sc) / 100) * 100);
  const minMinFloor = Math.max(400, Math.round((1400 * sc) / 100) * 100);
  if (typeof terms.majorSalary === "number") terms.majorSalary = scaleSal(terms.majorSalary, minMajFloor);
  if (typeof terms.minorSalary === "number") terms.minorSalary = scaleSal(terms.minorSalary, minMinFloor);
  if (typeof terms.annualSalary === "number") {
    const isMaj = terms.contractType === "MAJOR_GUARANTEED" || terms.startStatus === "MAJOR";
    terms.annualSalary = scaleSal(terms.annualSalary, isMaj ? minMajFloor : minMinFloor);
  }
  return terms;
}

function buildMlbOfferTerms(lastSeasonStats, lastTitles, customMult = null, routeLabel = "", forcedContractTier = null) {
  return applyEraMlbOfferScale(_buildMlbOfferTermsRaw(lastSeasonStats, lastTitles, customMult, routeLabel, forcedContractTier));
}

function _buildMlbOfferTermsRaw(lastSeasonStats, lastTitles, customMult = null, routeLabel = "", forcedContractTier = null) {
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const hasRecentTitles = Array.isArray(lastTitles) && lastTitles.length > 0;
  let perfBonus = 0;
  let lowOpsMlbMult = 1.0;
  let hasSlumpOrLowSample = false;
  let hasOverwhelmingCreds = hasRecentTitles;
  let hasOverwhelmingStats = false;

  if (lastSeasonStats) {
    if (player.isPitcher) {
      const eraNum = parseFloat(calcPitcherRates(lastSeasonStats).era);
      const ipOutsLast = lastSeasonStats.ipOuts || 0;
      const gLast = lastSeasonStats.g || 0;
      if (!isNaN(eraNum)) perfBonus = Math.max(-9000, Math.round((3.20 - eraNum) * 7500));
      const isRelieverLast = (player.pitcherRole || "SP") !== "SP";
      if (isRelieverLast) {
        if (gLast < 30 || (!isNaN(eraNum) && eraNum >= 3.85)) hasSlumpOrLowSample = true;
        if (gLast >= 45 && !isNaN(eraNum) && eraNum <= 2.30 && ((player.stats?.velocity || 0) >= 75 || (lastSeasonStats.so || 0) >= 65)) {
          hasOverwhelmingCreds = true;
          hasOverwhelmingStats = true;
        }
      } else {
        if (ipOutsLast < 240 || (!isNaN(eraNum) && eraNum >= 3.85)) hasSlumpOrLowSample = true;
        if (ipOutsLast >= 400 && !isNaN(eraNum) && eraNum <= 2.85 && ((player.stats?.velocity || 0) >= 75 || (lastSeasonStats.so || 0) >= 150)) {
          hasOverwhelmingCreds = true;
          hasOverwhelmingStats = true;
        }
      }
    } else {
      const lastOps = parseFloat(calcRates(lastSeasonStats).ops) || 0;
      const paLast = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
      perfBonus = Math.max(-15000, Math.round((lastOps - 0.780) * 80000));
      if (lastOps < 0.650) lowOpsMlbMult = 0.65;
      else if (lastOps < 0.700) lowOpsMlbMult = 0.82;
      if (paLast < 320 || lastOps < 0.740) hasSlumpOrLowSample = true;
      if (paLast >= 420 && (lastOps >= 0.835 || (lastSeasonStats.hr || 0) >= 25)) {
        hasOverwhelmingCreds = true;
        hasOverwhelmingStats = true;
      }
    }
  } else {
    hasSlumpOrLowSample = true;
  }

  const hasRecentInjury = (player.seasonInjuryGames || 0) >= 45 || (player.injuryGamesLeft || 0) > 0;
  const isNpbOriginMove = player.leagueMode === "NPB";
  const isPostingMove = Boolean(routeLabel && routeLabel.includes("ポスティング"));
  const isMinorFaMove = Boolean(routeLabel && routeLabel.includes("マイナーFA"));
  const isNonTenderMove = Boolean(routeLabel && routeLabel.includes("ノンテンダー"));

  const titleBonus = hasRecentTitles ? lastTitles.length * 8000 : 0;
  const ageSalaryMult = player.age >= 36 ? Math.max(0.85, 1.0 - (player.age - 35) * 0.04) : 1.0;
  const tierMult = ((avgAbility < 60 && !hasRecentTitles) ? 0.65 : (avgAbility < 65 && !hasRecentTitles ? 0.82 : 1.0)) * lowOpsMlbMult;
  const wbcMult = (player.wbcProven && isNpbOriginMove) ? 1.20 : 1.0;
  const isRelieverMlb = player.isPitcher && (player.pitcherRole || "SP") !== "SP";
  const isStrongCloserCreds = isRelieverMlb && lastSeasonStats && ((lastSeasonStats.sv || 0) >= 25 || (player.pitcherRole === "CP" && (lastSeasonStats.g || 0) >= 40));
  const npbRelieverMlbMult = isRelieverMlb ? (isStrongCloserCreds ? 0.68 : 0.50) : 1.0;
  const isMlbFaMarket = player.leagueMode === "MLB" && !isMinorFaMove && lastSeasonStats && (lastSeasonStats.g || 0) >= 10;
  const npbBaseAnnual = Math.max(
    15000,
    (22000 + Math.max(0, avgAbility - 52) * 3400 + (player.fanSupport * 85) + perfBonus + titleBonus) * ageSalaryMult * tierMult * wbcMult * npbRelieverMlbMult
  );
  const relieverFaMarketMult = (isMlbFaMarket && isRelieverMlb) ? (isStrongCloserCreds ? 0.82 : 0.56) : 1.0;
  const _lastBatOpsMlb = (!player.isPitcher && lastSeasonStats && typeof calcRates === "function")
    ? (parseFloat(calcRates(lastSeasonStats).ops) || 0)
    : 0;
  const _lastBatHrMlb = (!player.isPitcher && lastSeasonStats) ? (lastSeasonStats.hr || 0) : 0;
  const isVetNonSluggerMlbFa = isMlbFaMarket && !player.isPitcher && (player.age || 25) >= 32 && _lastBatHrMlb < 15 && _lastBatOpsMlb < 0.800;
  const vetNonSluggerSalMult = isVetNonSluggerMlbFa
    ? ((player.age || 25) >= 34 ? 0.68 : ((player.age || 25) >= 33 ? 0.74 : 0.82))
    : 1.0;
  const baseAnnual = isMlbFaMarket
    ? Math.max(15000, calcMlbMarketAnnualSalary(lastSeasonStats, lastTitles || []) * lowOpsMlbMult * relieverFaMarketMult * vetNonSluggerSalMult)
    : npbBaseAnnual;
  const perfLevel = hasRecentTitles ? 3 : (perfBonus >= 6000 ? 2 : 1);
  const isMlbStayOffer = routeLabel === "MLB残留";
  // FA時はオファー方針（短期高額 / 長期安定 / 標準）で年数と金額にバリエーションを出す
  const offerStyleRoll = isMlbStayOffer ? (Math.random() < 0.65 ? 0.85 : 0.5) : (customMult !== null ? 0.5 : Math.random());
  const offerStyle = offerStyleRoll < 0.22 ? "SHORT_HIGH" : (offerStyleRoll > 0.62 ? "LONG_STABLE" : "BALANCED");
  const styleSalMult = offerStyle === "SHORT_HIGH"
    ? (1.16 + Math.random() * 0.22)
    : (offerStyle === "LONG_STABLE" ? (0.86 + Math.random() * 0.16) : (0.92 + Math.random() * 0.32));
  const mult = customMult !== null
    ? (isMlbStayOffer ? customMult * (offerStyle === "LONG_STABLE" ? 1.04 : 1.08) : customMult)
    : ((0.88 + Math.random() * 0.36) * styleSalMult);
  let rawEstSalary = Math.round((baseAnnual * mult) / 100) * 100;
  if (player.isPitcher && lastSeasonStats) {
    const eraChk = parseFloat(calcPitcherRates(lastSeasonStats).era);
    if (!isNaN(eraChk) && eraChk >= 4.00) rawEstSalary = Math.round((rawEstSalary * 0.72) / 100) * 100;
  }
  if (isNonTenderMove) {
    const ntCap = Math.min(65000, Math.max(15000, Math.round(((player.salary || 35000) * (0.45 + Math.random() * 0.25)) / 100) * 100));
    rawEstSalary = Math.min(rawEstSalary, ntCap);
  }
  if (isMlbStayOffer && isMlbFaMarket && player.mlbRosterStatus === "MAJOR" && !hasSlumpOrLowSample && !hasRecentInjury) {
    const stayFloor = Math.round(((player.mlbMajorSalary || player.salary || 0) * (perfBonus >= 0 ? 1.03 : 0.85)) / 100) * 100;
    rawEstSalary = Math.max(rawEstSalary, stayFloor);
  }
  const vetPedMlbOffer = getTopLeagueVeteranPedigree(player);
  if (isMlbStayOffer && (player.age || 25) >= 33) {
    const ageCurMlb = player.age || 33;
    const isStrongMlbVetStay = vetPedMlbOffer.hasStrongMlbPedigree && ageCurMlb <= 38;
    let vetDecay = isStrongMlbVetStay
      ? (vetPedMlbOffer.isMlbLegendTier ? (ageCurMlb >= 36 ? 0.78 : 0.88) : (ageCurMlb >= 36 ? 0.68 : 0.80))
      : (ageCurMlb >= 36
        ? Math.max(0.45, 0.60 - (ageCurMlb - 36) * 0.05)
        : Math.max(0.70, 0.80 - (ageCurMlb - 33) * 0.05));
    if (ageCurMlb <= 35 && (hasRecentTitles || hasOverwhelmingCreds) && !hasSlumpOrLowSample) {
      if ((Array.isArray(lastTitles) && lastTitles.length >= 2) || hasOverwhelmingStats) {
        vetDecay = Math.max(vetDecay, 0.98);
      } else if (hasRecentTitles) {
        vetDecay = Math.max(vetDecay, 0.93);
      }
    } else if (ageCurMlb >= 36 && (hasRecentTitles || hasOverwhelmingCreds) && !hasSlumpOrLowSample) {
      vetDecay = Math.max(vetDecay, 0.88);
    }
    rawEstSalary = Math.round((rawEstSalary * vetDecay) / 100) * 100;
    let vetStayCap = isStrongMlbVetStay && vetPedMlbOffer.isMlbLegendTier
      ? (ageCurMlb >= 36 ? 260000 : 380000)
      : (ageCurMlb >= 36
        ? (hasRecentTitles ? 280000 : (avgAbility >= 64 && !hasSlumpOrLowSample ? 180000 : 100000))
        : (hasRecentTitles ? 420000 : (avgAbility >= 64 && !hasSlumpOrLowSample ? 280000 : 180000)));
    if (ageCurMlb <= 35 && (hasRecentTitles || hasOverwhelmingCreds) && !hasSlumpOrLowSample) {
      vetStayCap = Math.max(vetStayCap, 450000);
    }
    const vetStayFloor = (isStrongMlbVetStay && avgAbility >= 52)
      ? (vetPedMlbOffer.isMlbLegendTier ? (ageCurMlb <= 36 ? 80000 : 50000) : (ageCurMlb <= 36 ? 40000 : 28000))
      : 15000;
    rawEstSalary = Math.max(15000, vetStayFloor, Math.min(rawEstSalary, vetStayCap));
  }

  let contractType = "MINOR_INVITE";
  let startStatus = "MINORS";
  let years = 1;
  let majorSalary = 12000;
  let minorSalary = 1600;
  let hasOptOut = false;
  let optOutYear = 0;
  let hasNTC = false;
  let contractBadge = "🌱 マイナー契約（3A）";

  // 25歳ルール（NPB・KBO・CPBLからMLB挑戦時は2026年基準算出関数を使用）
  const isOverseasMlbEntry = player.leagueMode !== "MLB" && !isMinorFaMove && !isNonTenderMove;
  if (isOverseasMlbEntry) {
    const chOffer = calculateMlbChallengeOffer(player, { routeLabel, lastSeasonStats, lastTitles, forcedContractTier });
    const teamVar = customMult !== null ? 1.0 : (0.95 + Math.random() * 0.10);
    const majSal = chOffer.isRestrictedIntlAmateur
      ? chOffer.majorSalary
      : Math.max(chOffer.minSal, Math.min(chOffer.maxSal, Math.round((chOffer.majorSalary * teamVar) / 100) * 100));
    const minSal = chOffer.minorSalary;
    const bonusSal = chOffer.signingBonus > 0
      ? Math.max(chOffer.minBonus, Math.min(chOffer.maxBonus, Math.round((chOffer.signingBonus * teamVar) / 100) * 100))
      : 0;
    const chMinorLvl = chOffer.offeredMinorLevel || "3A";
    return {
      contractType: chOffer.contractType,
      startStatus: chOffer.startStatus,
      years: chOffer.years,
      annualSalary: chOffer.startStatus === "MAJOR" ? majSal : minSal,
      majorSalary: majSal,
      minorSalary: minSal,
      signingBonus: bonusSal,
      isUnder25Posting: chOffer.isRestrictedIntlAmateur,
      hasOptOut: chOffer.hasOptOut,
      optOutYear: chOffer.optOutYear,
      mlbOptOutAfterYear1: chOffer.mlbOptOutAfterYear1,
      hasNTC: chOffer.hasNTC,
      offeredMinorLevel: chMinorLvl,
      contractBadge: chOffer.contractBadge,
      salDisp: chOffer.contractCategory === "MAJOR"
        ? (chOffer.years >= 2
          ? `${chOffer.years}年 年俸${formatMoney(majSal)}円（総額${formatMoney(majSal * chOffer.years)}円）`
          : `単年 年俸${formatMoney(majSal)}円`)
        : (chOffer.contractCategory === "SPLIT"
          ? `${chOffer.years}年 メジャー時${formatMoney(majSal)}円 / マイナー時${formatMoney(minSal)}円`
          : `${chOffer.years}年 メジャー時${formatMoney(majSal)}円 / ${chMinorLvl}時${formatMoney(minSal)}円${bonusSal > 0 ? `（契約金${formatMoney(bonusSal)}円）` : ""}`)
    };
  }

  const rule25Fallback = typeof getMlb25RuleStatus === "function"
    ? getMlb25RuleStatus(player, { forNextSeason: true, includeCurrentSeason: false })
    : { isUnder25Rule: ((player.age || 25) + 1) < 25 || (player.proYear || 1) < 6 };
  const isUnder25Posting = isPostingMove && rule25Fallback.isUnder25Rule;

  const isStrongVetNriTerms = Boolean(
    (vetPedMlbOffer && (vetPedMlbOffer.hasStrongMlbPedigree || vetPedMlbOffer.hasStrongNpbPedigree || vetPedMlbOffer.isMlbLegendTier || vetPedMlbOffer.hasEliteTopLeaguePedigree))
    || (player.career1?.g || 0) >= 60
    || (player.mlbServiceDays || 0) >= 172
  );

  // マイナーFA時は原則92〜97%がマイナーNRI(3A招待)または2A/3Aマイナー契約
  // メジャー完全保証は「3A圧巻成績＋高能力」または「元MLB主力」の上位3〜8%のみ
  if (isMinorFaMove && player.leagueMode === "MLB") {
    const dom3AMfa = typeof getMlb3ADominationInfo === "function" ? getMlb3ADominationInfo(player) : { is3ADominatingHighOvr: false };
    const mlbSampleMfa = typeof getMlbSampleAndPriorWar === "function" ? getMlbSampleAndPriorWar(player, lastSeasonStats) : { isFormerMlbMainstay: false };
    const isFormerMlbMainMfa = Boolean(
      vetPedMlbOffer.hasStrongMlbPedigree || vetPedMlbOffer.isMlbLegendTier || mlbSampleMfa.isFormerMlbMainstay
    ) && (player.age || 25) <= 37 && avgAbility >= 54;
    if (dom3AMfa.is3ADominatingHighOvr || isFormerMlbMainMfa) {
      const mfaMajorProb = (dom3AMfa.is3ADominatingHighOvr && isFormerMlbMainMfa)
        ? 0.08
        : ((dom3AMfa.is3ADominatingHighOvr || vetPedMlbOffer.isMlbLegendTier) ? 0.06 : 0.04);
      if (Math.random() < mfaMajorProb) {
        const teamVarMfa = customMult !== null ? 1.0 : (0.94 + Math.random() * 0.12);
        const majSalMfa = Math.max(12000, Math.min(25000, Math.round(((13500 + Math.max(0, avgAbility - 56) * 1200) * teamVarMfa) / 500) * 500));
        return {
          contractType: "MAJOR_GUARANTEED",
          startStatus: "MAJOR",
          offeredMinorLevel: "3A",
          years: 1,
          annualSalary: majSalMfa,
          majorSalary: majSalMfa,
          minorSalary: majSalMfa,
          signingBonus: 0,
          isUnder25Posting: false,
          hasOptOut: false,
          optOutYear: 0,
          hasNTC: false,
          contractBadge: "👑 メジャー保証",
          salDisp: `単年 年俸${formatMoney(majSalMfa)}円`
        };
      }
    }
  }

  // マイナー・スプリット契約になりやすい要因（①25歳未満ルール / ②直近怪我・不振 / ③高齢挑戦 / ④ポスティング譲渡金抑止）
  let minorRiskProb = 0;
  let minorRiskTag = "";
  if (isMinorFaMove) {
    minorRiskProb = 1.0;
  } else if (isUnder25Posting) {
    minorRiskProb = 1.0;
    minorRiskTag = "25歳未満ルール・国際枠マイナー契約";
  } else if (isNpbOriginMove) {
    if (hasRecentInjury || hasSlumpOrLowSample) {
      minorRiskProb = hasOverwhelmingCreds ? 0.30 : 0.70;
      minorRiskTag = hasRecentInjury ? "故障明けテスト" : "直近不振・様子見";
    }
    if (player.age >= 31 && !hasOverwhelmingCreds && avgAbility < 72) {
      const ageRisk = player.age >= 33 ? 0.72 : 0.45;
      if (ageRisk > minorRiskProb) {
        minorRiskProb = ageRisk;
        minorRiskTag = "年齢リスク・3Aテスト";
      }
    }
    if (isPostingMove && !hasOverwhelmingCreds && avgAbility < 65 && minorRiskProb < 0.25) {
      minorRiskProb = 0.25;
      minorRiskTag = "譲渡金抑止";
    }
  }
  const pushedToMinorOrSplit = minorRiskProb > 0 && Math.random() < minorRiskProb;

  const isUtilityRole = !player.isPitcher && lowOpsMlbMult <= 0.65
    && ((player.stats?.defense || 0) >= 65 || (player.stats?.speed || 0) >= 65);

  if (isUnder25Posting) {
    const intlBonus = Math.round((3500 + Math.max(0, avgAbility - 55) * 450 + (hasOverwhelmingCreds ? 2500 : 0)) / 100) * 100;
    contractType = "MINOR_INVITE";
    startStatus = "MINORS";
    years = 1;
    majorSalary = 12000;
    minorSalary = 560;
    contractBadge = "🌱 マイナー契約（3A）";
    return {
      contractType,
      startStatus,
      offeredMinorLevel: "3A",
      years,
      annualSalary: minorSalary,
      majorSalary,
      minorSalary,
      signingBonus: intlBonus,
      isUnder25Posting: true,
      hasOptOut: false,
      optOutYear: 0,
      hasNTC: false,
      contractBadge,
      salDisp: `1年 メジャー時${formatMoney(majorSalary)}円 / 3A時${formatMoney(minorSalary)}円（契約金${formatMoney(intlBonus)}円）`
    };
  }

  const isOverseasMlbChallenge = !isMinorFaMove && !isNonTenderMove && player.leagueMode !== "MLB";
  const mlbAtt = isOverseasMlbChallenge ? getMlbAttentionProfile(player) : null;

  // 直近MLB実績ゼロ／極少ガード（野手30打席未満・投手10回未満、前々年までの通算WAR2.5以上の大怪我明け元主力を除く）
  if (player.leagueMode === "MLB" && !isMinorFaMove && !isNonTenderMove) {
    const mlbSample = getMlbSampleAndPriorWar(player, lastSeasonStats);
    if (mlbSample.isZeroOrMinimalCurMlb && !mlbSample.isFormerMlbMainstay) {
      const dom3A = getMlb3ADominationInfo(player);
      const teamVarLow = customMult !== null ? 1.0 : (0.94 + Math.random() * 0.12);
      if (dom3A.is3ADominatingHighOvr) {
        const rawMajDom = Math.round(((15500 + Math.max(0, avgAbility - 63) * 1400) * teamVarLow) / 500) * 500;
        const majDomSal = Math.max(15000, Math.min(25000, rawMajDom));
        return {
          contractType: "MAJOR_GUARANTEED",
          startStatus: "MAJOR",
          offeredMinorLevel: "3A",
          years: 1,
          annualSalary: majDomSal,
          majorSalary: majDomSal,
          minorSalary: majDomSal,
          signingBonus: 0,
          isUnder25Posting: false,
          hasOptOut: false,
          optOutYear: 0,
          hasNTC: false,
          contractBadge: "👑 メジャー保証",
          salDisp: `単年 年俸${formatMoney(majDomSal)}円`
        };
      }
      const unprovenMlb3ALow = isNpbUnprovenForMlb3A(player, lastSeasonStats);
      const splitProb = unprovenMlb3ALow ? 0 : (avgAbility >= 58 ? 0.72 : (avgAbility >= 52 ? 0.45 : 0.20));
      const isSplitZero = Math.random() < splitProb;
      if (isSplitZero) {
        const minSalZ = isStrongVetNriTerms
          ? Math.max(2500, Math.min(5000, Math.round(((2600 + Math.max(0, avgAbility - 54) * 240) * teamVarLow) / 100) * 100))
          : Math.max(1500, Math.min(2500, Math.round(((1700 + Math.max(0, avgAbility - 52) * 100) * teamVarLow) / 100) * 100));
        const majCapZ = avgAbility >= 65 ? 25000 : 22000;
        const majSalZ = Math.max(12000, Math.min(majCapZ, Math.round(((13000 + Math.max(0, avgAbility - 54) * 1000) * teamVarLow) / 500) * 500));
        return {
          contractType: "SPLIT_CONTRACT",
          startStatus: "MINORS",
          years: 1,
          annualSalary: minSalZ,
          majorSalary: majSalZ,
          minorSalary: minSalZ,
          signingBonus: 0,
          isUnder25Posting: false,
          hasOptOut: true,
          optOutYear: 0,
          hasNTC: false,
          offeredMinorLevel: "3A",
          contractBadge: "📝 スプリット（変動）",
          salDisp: `1年 メジャー時${formatMoney(majSalZ)}円 / マイナー時${formatMoney(minSalZ)}円`
        };
      }
      const lowLvlTarget = unprovenMlb3ALow ? (avgAbility >= 55 ? "2A" : "1A") : "3A";
      const minSalNriZ = unprovenMlb3ALow
        ? (lowLvlTarget === "2A" ? 480 : 400)
        : (isStrongVetNriTerms
          ? Math.max(2500, Math.min(5000, Math.round(((2500 + Math.max(0, avgAbility - 52) * 200) * teamVarLow) / 100) * 100))
          : Math.max(1500, Math.min(2500, Math.round(((1600 + Math.max(0, avgAbility - 50) * 90) * teamVarLow) / 100) * 100)));
      const majSalNriZ = Math.max(12000, Math.min(25000, Math.round(((12500 + Math.max(0, avgAbility - 50) * 700) * teamVarLow) / 500) * 500));
      return {
        contractType: "MINOR_INVITE",
        startStatus: "MINORS",
        years: 1,
        annualSalary: minSalNriZ,
        majorSalary: majSalNriZ,
        minorSalary: minSalNriZ,
        signingBonus: 0,
        isUnder25Posting: false,
        hasOptOut: !unprovenMlb3ALow,
        optOutYear: 0,
        hasNTC: false,
        offeredMinorLevel: lowLvlTarget,
        contractBadge: `🌱 マイナー契約（${lowLvlTarget || "3A"}）`,
        salDisp: `1年 メジャー時${formatMoney(majSalNriZ)}円 / ${lowLvlTarget}時${formatMoney(minSalNriZ)}円`
      };
    }
  }

  // 2026年基準 MLB FA 大型契約相場（役割・年齢・能力・WARに応じて1.5億〜70億+へ自然に分散）
  if (isMlbFaMarket && !isMinorFaMove && !isNonTenderMove && player.leagueMode === "MLB") {
    const faAgeM = player.age || 28;
    const projWAR = getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || []);
    const hasQoDeclined = Boolean(player._declinedQOThisOffseason || player.declinedMlbQOThisOffseason) && !isMlbStayOffer;
    const mVar = customMult !== null
      ? (isMlbStayOffer
        ? customMult * (offerStyle === "LONG_STABLE" ? 0.98 : 1.02)
        : customMult * (0.95 + Math.random() * 0.10))
      : (0.90 + Math.random() * 0.20);
    if (player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
    const agentFaMult = getAgentSalaryMultiplier(player);

    if (projWAR <= 0.15 && avgAbility < 57 && !(vetPedMlbOffer.hasStrongMlbPedigree && faAgeM <= 38 && avgAbility >= 51)) {
      const isSplitM = projWAR >= -0.25;
      const majSalM = Math.max(12000, Math.min(25000, Math.round((14000 + Math.max(0, avgAbility - 50) * 1200) / 500) * 500));
      const minSalM = isStrongVetNriTerms
        ? Math.round((2500 + Math.random() * 1500) / 100) * 100
        : (isSplitM ? 2200 : 1500);
      return {
        contractType: isSplitM ? "SPLIT_CONTRACT" : "MINOR_INVITE",
        startStatus: "MINORS",
        offeredMinorLevel: "3A",
        years: 1,
        annualSalary: minSalM,
        majorSalary: majSalM,
        minorSalary: minSalM,
        signingBonus: 0,
        isUnder25Posting: false,
        hasOptOut: true,
        optOutYear: 0,
        hasNTC: false,
        contractBadge: isSplitM ? "📝 スプリット（変動）" : "🌱 マイナー契約（3A）",
        salDisp: isSplitM
          ? `1年 メジャー時${formatMoney(majSalM)}円 / マイナー時${formatMoney(minSalM)}円`
          : `1年 メジャー時${formatMoney(majSalM)}円 / 3A時${formatMoney(minSalM)}円`
      };
    }

    const effWar = Math.max(0.2, projWAR);
    const isMlbStarter = player.isPitcher && !isRelieverMlb;
    // 先発・リリーフそれぞれのMLB FA実相場（エースSP年35〜55億、トップ守護神年15〜26億、ベテランSP年12〜20億）に整合
    const roleFactorFa = isRelieverMlb ? 1.00 : (isMlbStarter ? 0.98 : 1.00);
    let ageFaFactor = faAgeM >= 37 ? (isMlbStarter ? 0.76 : 0.68) : (faAgeM >= 35 ? (isMlbStarter ? 0.86 : 0.78) : (faAgeM >= 33 ? 0.90 : (faAgeM <= 28 ? 1.08 : 1.00)));
    if (isMlbStayOffer && faAgeM >= 33 && (hasRecentTitles || hasOverwhelmingCreds) && !hasSlumpOrLowSample) {
      if (faAgeM <= 35) {
        if ((Array.isArray(lastTitles) && lastTitles.length >= 2) || hasOverwhelmingStats) {
          ageFaFactor = Math.max(ageFaFactor, 0.98);
        } else if (hasRecentTitles) {
          ageFaFactor = Math.max(ageFaFactor, 0.93);
        }
      } else {
        ageFaFactor = Math.max(ageFaFactor, 0.88);
      }
    }
    const ovrFactorFa = Math.max(0.75, Math.min(1.25, 0.92 + (avgAbility - 60) * 0.015));
    // 現代MLBの「短期超高AAV＋オプトアウト型（Tucker/Bregman/Scherzer型）」と「長期総額保証型」のコントラストを明確化
    const styleFaMult = offerStyle === "SHORT_HIGH" ? 1.20 : (offerStyle === "LONG_STABLE" ? 0.90 : 1.00);

    let minAav = 15000, maxAav = 50000, minYrsFa = 1, maxYrsFa = 1, rawFaCenter = 30000;
    let isGenerationalMlbFa = false;
    if (isRelieverMlb) {
      // 2025〜2026年MLBリリーフ実相場（トップ守護神は年25〜33億・3〜5年を維持、非守護神中継ぎは年7.5〜13億・原則1〜2年へ抑制）
      if (effWar >= 2.2 || (isStrongCloserCreds && effWar >= 1.65)) {
        if (isStrongCloserCreds) {
          minAav = 175000; maxAav = 330000;
          rawFaCenter = 195000 + Math.max(0, effWar - 1.9) * 70000 + (hasRecentTitles ? 25000 : 0);
          if (faAgeM <= 30) { minYrsFa = 4; maxYrsFa = 5; }
          else if (faAgeM <= 32) { minYrsFa = 3; maxYrsFa = 4; }
          else if (faAgeM <= 34) { minYrsFa = 2; maxYrsFa = 3; }
          else { minYrsFa = 1; maxYrsFa = 2; }
        } else {
          minAav = 115000; maxAav = 210000;
          rawFaCenter = 125000 + Math.max(0, effWar - 1.9) * 50000 + (hasRecentTitles ? 18000 : 0);
          if (faAgeM <= 32) { minYrsFa = 2; maxYrsFa = 3; }
          else { minYrsFa = 1; maxYrsFa = 2; }
        }
      } else if (effWar >= 1.15 || isStrongCloserCreds) {
        const relMidRatio = Math.max(0, Math.min(1, (effWar - 0.95) / 1.15));
        if (isStrongCloserCreds) {
          minAav = 90000; maxAav = 200000;
          rawFaCenter = 95000 + relMidRatio * 90000;
          if (faAgeM <= 31) { minYrsFa = 2; maxYrsFa = 4; }
          else if (faAgeM <= 34) { minYrsFa = 2; maxYrsFa = 3; }
          else { minYrsFa = 1; maxYrsFa = 2; }
        } else {
          minAav = 65000; maxAav = 145000;
          rawFaCenter = 72000 + relMidRatio * 66000;
          if (effWar >= 1.75 && faAgeM <= 31) { minYrsFa = 2; maxYrsFa = 3; }
          else if (faAgeM <= 34) { minYrsFa = 1; maxYrsFa = 2; }
          else { minYrsFa = 1; maxYrsFa = 1; }
        }
      } else if (effWar >= 0.45) {
        const relLowRatio = Math.max(0, Math.min(1, (effWar - 0.45) / 0.70));
        minAav = isStrongCloserCreds ? 35000 : 30000;
        maxAav = isStrongCloserCreds ? 95000 : 78000;
        rawFaCenter = isStrongCloserCreds ? (38000 + relLowRatio * 52000) : (32000 + relLowRatio * 42000);
        minYrsFa = 1; maxYrsFa = faAgeM <= (isStrongCloserCreds ? 32 : 31) ? 2 : 1;
      } else {
        minAav = 15000; maxAav = 40000;
        rawFaCenter = 20000 + Math.max(0, effWar - 0.15) * 38000;
        minYrsFa = 1; maxYrsFa = 1;
      }
    } else if (isMlbStarter ? (effWar >= 4.5 && avgAbility >= 70) : (effWar >= 5.5 && avgAbility >= 72)) {
      // 2025〜2026年MLBエリートFA相場：通常エリートはSP年33〜54億 / 野手年38〜64億、世代最強クラスは長期でSP60億・野手76億・二刀流85億上限（短期高額時はSP65億・野手85億・二刀流95億）
      const hasTwoWayBatCredsFa = Boolean(
        typeof isTwoWayActive === "function" && isTwoWayActive(player) && (
          (player.batCurrent1 && ((player.batCurrent1.ab || 0) >= 150 || (player.batCurrent1.g || 0) >= 50))
          || (player.batCareer1 && ((player.batCareer1.ab || 0) >= 300 || (player.batCareer1.h || 0) >= 80))
          || (Array.isArray(player.history) && player.history.some(h => h && h.year === (player.calendarYear || 2026) && h.batStats1 && ((h.batStats1.ab || 0) >= 150 || (h.batStats1.g || 0) >= 50)))
        )
      );
      const isTwoWayGenMlbFa = hasTwoWayBatCredsFa && (
        (effWar >= 6.5 && avgAbility >= 75 && hasRecentTitles) ||
        (effWar >= 8.0 && avgAbility >= 74)
      );
      const isTwoWayPlayerFa = typeof isTwoWayActive === "function" && isTwoWayActive(player);
      const isYoungGenQual = !isTwoWayPlayerFa && (faAgeM || player.age || 28) <= 26 && (isMlbStarter
        ? (effWar >= 5.5 && avgAbility >= 76)
        : (effWar >= 6.5 && avgAbility >= 76));
      isGenerationalMlbFa = isTwoWayGenMlbFa || isYoungGenQual || (isMlbStarter
        ? (effWar >= 5.8 && avgAbility >= 78 && hasRecentTitles)
        : (effWar >= 7.0 && avgAbility >= 80 && hasRecentTitles));
      const isShortHighGen = isGenerationalMlbFa && offerStyle === "SHORT_HIGH";
      const isYoungGenerationalFa = Boolean(isGenerationalMlbFa && (faAgeM || player.age || 28) <= 26 && !isShortHighGen);
      minAav = isMlbStarter ? 330000 : 380000;
      maxAav = isMlbStarter
        ? (isTwoWayGenMlbFa
          ? (isShortHighGen ? 950000 : 850000)
          : (isGenerationalMlbFa ? (isShortHighGen ? 650000 : ((isYoungGenerationalFa && !isTwoWayPlayerFa) ? 680000 : 600000)) : 540000))
        : (isGenerationalMlbFa ? (isShortHighGen ? 850000 : (isYoungGenerationalFa ? 820000 : 760000)) : 640000);
      rawFaCenter = isMlbStarter
        ? (315000 + (effWar - 4.5) * 72000 + (hasRecentTitles ? 20000 : 0) + (isGenerationalMlbFa ? 25000 : 0))
        : (380000 + (effWar - 5.5) * 105000 + (hasRecentTitles ? 30000 : 0) + (isGenerationalMlbFa ? 35000 : 0));
      if (isShortHighGen) {
        minYrsFa = isMlbStarter ? 3 : 4;
        maxYrsFa = 5;
      } else if (isMlbStarter) {
        if (isYoungGenerationalFa && !isTwoWayPlayerFa) { minYrsFa = 8; maxYrsFa = 10; }
        else if (faAgeM <= 28) { minYrsFa = isGenerationalMlbFa ? 8 : 6; maxYrsFa = isGenerationalMlbFa ? 10 : 8; }
        else if (faAgeM <= 31) { minYrsFa = isTwoWayGenMlbFa ? 7 : 5; maxYrsFa = isTwoWayGenMlbFa ? 10 : (isGenerationalMlbFa ? 8 : 7); }
        else if (faAgeM <= 33) { minYrsFa = 3; maxYrsFa = 5; }
        else if (faAgeM <= 35) { minYrsFa = 2; maxYrsFa = 3; }
        else { minYrsFa = 1; maxYrsFa = 2; }
      } else {
        if (isYoungGenerationalFa) { minYrsFa = 11; maxYrsFa = 14; }
        else if (faAgeM <= 28) { minYrsFa = isGenerationalMlbFa ? 10 : 7; maxYrsFa = isGenerationalMlbFa ? 13 : 9; }
        else if (faAgeM <= 31) { minYrsFa = 6; maxYrsFa = isGenerationalMlbFa ? 10 : 8; }
        else if (faAgeM <= 33) { minYrsFa = 4; maxYrsFa = 6; }
        else if (faAgeM <= 35) { minYrsFa = 2; maxYrsFa = 3; }
        else { minYrsFa = 1; maxYrsFa = 2; }
      }
    } else if (isMlbStarter ? effWar >= 2.2 : effWar >= 2.6) {
      minAav = isMlbStarter ? 160000 : 210000;
      maxAav = isMlbStarter ? 360000 : 460000;
      rawFaCenter = isMlbStarter
        ? (165000 + ((effWar - 2.2) / 2.3) * 185000)
        : (245000 + ((effWar - 2.6) / 2.9) * 235000);
      if (faAgeM <= 28) { minYrsFa = 4; maxYrsFa = 6; }
      else if (faAgeM <= 31) { minYrsFa = 3; maxYrsFa = 5; }
      else if (faAgeM <= 33) { minYrsFa = 2; maxYrsFa = 4; }
      else if (faAgeM <= 35) { minYrsFa = 2; maxYrsFa = 3; }
      else { minYrsFa = 1; maxYrsFa = 2; }
    } else if (isMlbStarter ? effWar >= 1.0 : effWar >= 1.1) {
      minAav = isMlbStarter ? 85000 : 95000;
      maxAav = isMlbStarter ? 190000 : 250000;
      const semiRatio = isMlbStarter
        ? Math.max(0, Math.min(1, (effWar - 1.0) / 1.0))
        : Math.max(0, Math.min(1, (effWar - 1.1) / 1.5));
      rawFaCenter = isMlbStarter
        ? (95000 + semiRatio * 85000)
        : (110000 + semiRatio * 140000);
      if (faAgeM <= 29) { minYrsFa = 2; maxYrsFa = 4; }
      else if (faAgeM <= 33) { minYrsFa = 2; maxYrsFa = 3; }
      else { minYrsFa = 1; maxYrsFa = 2; }
    } else {
      minAav = isMlbStarter ? 15000 : 35000;
      maxAav = isMlbStarter ? 50000 : 110000;
      const benchRatio = Math.max(0, Math.min(1, (effWar - 0.15) / 0.95));
      rawFaCenter = isMlbStarter
        ? (15000 + benchRatio * 34000)
        : (45000 + benchRatio * 68000);
      minYrsFa = 1; maxYrsFa = faAgeM <= 30 && avgAbility >= 58 ? 2 : 1;
    }

    let qoAavMult = 1.00;
    let qoYearMod = 0;
    if (hasQoDeclined) {
      if (effWar >= 4.5) { qoAavMult = 1.00; qoYearMod = 0; }
      else if (effWar >= 3.0) { qoAavMult = 0.97; qoYearMod = 0; }
      else { qoAavMult = 0.88; qoYearMod = -1; }
    }

    const computedFa = rawFaCenter * roleFactorFa * ageFaFactor * ovrFactorFa * lowOpsMlbMult * mVar * styleFaMult * qoAavMult * agentFaMult;
    let faAav = Math.max(minAav, Math.min(maxAav, Math.round(computedFa / 1000) * 1000));
    let faYears = Math.max(1, minYrsFa + Math.floor(Math.random() * (maxYrsFa - minYrsFa + 1)) + qoYearMod);

    if (vetPedMlbOffer.hasStrongMlbPedigree && faAgeM <= 38 && avgAbility >= 51) {
      const relVetScale = isRelieverMlb ? 0.75 : 1.00;
      const rawPedFloorAav = vetPedMlbOffer.isMlbLegendTier
        ? (faAgeM <= 35 ? 130000 : (faAgeM <= 37 ? 105000 : (effWar >= 1.5 ? 105000 : 60000)))
        : (faAgeM <= 35 ? 60000 : (faAgeM <= 37 ? 40000 : 28000));
      const pedFloorAav = Math.round((rawPedFloorAav * relVetScale * mVar) / 1000) * 1000;
      if (pedFloorAav > faAav) {
        faAav = Math.min(maxAav > pedFloorAav ? maxAav : Math.max(150000, pedFloorAav), pedFloorAav);
      }
      if (vetPedMlbOffer.isMlbLegendTier && faAgeM <= 36 && faYears < 2 && offerStyle !== "SHORT_HIGH" && Math.random() < 0.45) {
        faYears = 2;
      }
    }

    const isInjuryProveItFa = hasRecentInjury && !isGenerationalMlbFa;
    if (isInjuryProveItFa) {
      faYears = Math.min(faYears, effWar >= 3.5 ? 3 : 2);
    }

    let faHasOptOut = false;
    let faOptOutYr = 0;
    let faOptOutYr1 = false;
    let faHasNTC = false;
    const shortOptOutProb = (isInjuryProveItFa && faYears === 2) ? 0.55 : 0.35;
    if (((hasQoDeclined && projWAR < 4.5) || isInjuryProveItFa) && faYears >= 2 && faYears <= 3 && Math.random() < shortOptOutProb) {
      faYears = Math.min(2, faYears);
      faAav = Math.min(maxAav, Math.round((faAav * 1.12) / 1000) * 1000);
      faHasOptOut = true;
      faOptOutYr = 1;
      faOptOutYr1 = true;
    } else if (faYears >= 5 && faAav >= 300000) {
      if (Math.random() < 0.40) {
        faHasOptOut = true;
        faOptOutYr = Math.random() < 0.5 ? 3 : 4;
      }
      if (Math.random() < 0.60) faHasNTC = true;
    }
    if (faYears <= 1 || !faHasOptOut) {
      faHasOptOut = false;
      faOptOutYr = 0;
      faOptOutYr1 = false;
    } else {
      faOptOutYr = Math.max(1, Math.min(faYears - 1, faOptOutYr || 1));
      faOptOutYr1 = faOptOutYr === 1;
    }

    let faHasClubOption = false;
    let faClubOptionSalary = 0;
    let faClubOptionBuyout = 0;
    const clubOptEligible = !faHasOptOut && faYears >= 1 && faYears <= 4 && (faAgeM >= 31 || isRelieverMlb || hasRecentInjury);
    if (clubOptEligible) {
      const clubOptProb = (isRelieverMlb || hasRecentInjury) ? 0.38 : 0.30;
      if (Math.random() < clubOptProb) {
        faHasClubOption = true;
        faClubOptionSalary = Math.round((faAav * (1.05 + Math.random() * 0.15)) / 1000) * 1000;
        faClubOptionBuyout = Math.max(15000, Math.min(80000, Math.round((faAav * 0.15) / 1000) * 1000));
      }
    }

    let faIsDeferred = false;
    let faDeferredRatio = 0;
    let faCashAnnual = faAav;
    let faDeferredAnnual = 0;
    const isTwoWayActiveDef = typeof isTwoWayActive === "function" && isTwoWayActive(player);
    const deferredEligible = (faYears >= 5 && faAav >= 400000) || (isTwoWayActiveDef && faYears >= 5);
    if (deferredEligible) {
      const defTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { marketTier: "MID" };
      const defProb = defTmProf.marketTier === "BIG" ? 0.40 : 0.30;
      if (Math.random() < defProb) {
        faIsDeferred = true;
        const maxDefRatio = (isTwoWayActiveDef || isGenerationalMlbFa) ? 0.65 : 0.55;
        faDeferredRatio = Math.round((0.35 + Math.random() * (maxDefRatio - 0.35)) * 100) / 100;
        const nominalBoost = 1.12 + Math.random() * 0.08;
        faAav = Math.round((faAav * nominalBoost) / 1000) * 1000;
        faCashAnnual = Math.round((faAav * (1 - faDeferredRatio)) / 1000) * 1000;
        faDeferredAnnual = Math.max(0, faAav - faCashAnnual);
      }
    }

    let faContractBadge = "👑 メジャー保証";
    if (faIsDeferred) {
      faContractBadge = "🏦 メジャー保証（後払い）";
    } else if (faHasClubOption) {
      faContractBadge = "📋 メジャー保証（球団OP付）";
    }

    let faSalDisp = faYears >= 2
      ? `${faYears}年 年俸${formatMoney(faAav)}円（総額${formatMoney(faAav * faYears)}円）`
      : `単年 年俸${formatMoney(faAav)}円`;
    if (faIsDeferred) {
      faSalDisp += `｜🏦 後払い契約（名目年俸${formatMoney(faAav)}円 / 当期支給${formatMoney(faCashAnnual)}円＋後払い${formatMoney(faDeferredAnnual)}円）`;
    }
    if (faHasClubOption) {
      faSalDisp += `｜＋球団オプション1年（行使時${formatMoney(faClubOptionSalary)}円 / 破棄時バイアウト${formatMoney(faClubOptionBuyout)}円）`;
    }

    return {
      contractType: "MAJOR_GUARANTEED",
      startStatus: "MAJOR",
      offeredMinorLevel: "3A",
      years: faYears,
      annualSalary: faAav,
      majorSalary: faAav,
      minorSalary: faAav,
      signingBonus: 0,
      isUnder25Posting: false,
      hasOptOut: faHasOptOut,
      optOutYear: faOptOutYr,
      mlbOptOutAfterYear1: faOptOutYr1,
      hasNTC: faHasNTC,
      hasClubOption: faHasClubOption,
      clubOptionSalary: faClubOptionSalary,
      clubOptionBuyout: faClubOptionBuyout,
      isDeferredContract: faIsDeferred,
      deferredRatio: faDeferredRatio,
      cashAnnualSalary: faCashAnnual,
      deferredAnnualAmount: faDeferredAnnual,
      contractBadge: faContractBadge,
      salDisp: faSalDisp
    };
  }

  if (!pushedToMinorOrSplit && isUtilityRole && rawEstSalary < 65000 && (!mlbAtt || mlbAtt.tier === "高" || mlbAtt.tier === "特")) {
    contractType = "MAJOR_GUARANTEED";
    startStatus = "MAJOR";
    years = Math.random() < 0.35 ? 2 : 1;
    majorSalary = Math.max(20000, Math.min(48000, Math.round((rawEstSalary * 0.85) / 100) * 100));
    minorSalary = majorSalary;
    contractBadge = "👑 メジャー保証";
  } else if (mlbAtt && mlbAtt.tier === "中") {
    // MLB注目「中」：マイナーオファー中心＋スプリット契約も混ざる
    if (Math.random() < 0.32) {
      contractType = "SPLIT_CONTRACT";
      years = 1;
      majorSalary = Math.max(12000, Math.min(25000, rawEstSalary));
      minorSalary = isStrongVetNriTerms
        ? Math.round((2500 + Math.random() * 2000) / 100) * 100
        : Math.round((1500 + Math.random() * 1000) / 100) * 100;
      startStatus = "MINORS";
      contractBadge = "📝 スプリット（変動）";
    } else {
      contractType = "MINOR_INVITE";
      startStatus = "MINORS";
    }
  } else if (mlbAtt && mlbAtt.tier === "高") {
    // MLB注目「高」：ほどほどの規模のメジャー契約またはスプリット契約
    if (!pushedToMinorOrSplit && Math.random() < 0.58) {
      contractType = "MAJOR_GUARANTEED";
      startStatus = "MAJOR";
      years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel: Math.min(2, perfLevel), minYears: 1, maxYears: 3 });
      majorSalary = Math.max(18000, Math.min(48000, Math.round((rawEstSalary * 0.72) / 100) * 100));
      minorSalary = majorSalary;
      contractBadge = "👑 メジャー保証";
    } else {
      contractType = "SPLIT_CONTRACT";
      years = 1;
      majorSalary = Math.max(14000, Math.min(25000, rawEstSalary));
      minorSalary = isStrongVetNriTerms
        ? Math.round((2500 + Math.random() * 2500) / 100) * 100
        : Math.round((1600 + Math.random() * 900) / 100) * 100;
      startStatus = Math.random() < 0.40 ? "MAJOR" : "MINORS";
      contractBadge = "📝 スプリット（変動）";
    }
  } else if (mlbAtt && mlbAtt.tier === "特" && (!pushedToMinorOrSplit || Math.random() < 0.92)) {
    // MLB注目「特」：ほぼメジャー契約が来る
    contractType = "MAJOR_GUARANTEED";
    startStatus = "MAJOR";
    const maxMlbYrs = (player.age <= 28 && avgAbility >= 74) ? 10 : ((player.age <= 30 && avgAbility >= 68) ? 8 : 6);
    years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel: Math.max(2, perfLevel), minYears: 2, maxYears: Math.min(7, maxMlbYrs) });
    const mlbMaxSalaryCap = isRelieverMlb ? (isStrongCloserCreds ? 220000 : 120000) : 600000;
    majorSalary = Math.max(45000, Math.min(mlbMaxSalaryCap, rawEstSalary));
    minorSalary = majorSalary;
    if (years >= 3 && majorSalary >= 220000) {
      hasOptOut = true;
      optOutYear = years >= 8 ? 4 : (years >= 5 ? 3 : 2);
    }
    if (years >= 3 && majorSalary >= 280000) hasNTC = true;
    contractBadge = "👑 メジャー保証";
  } else if (!pushedToMinorOrSplit && (isNonTenderMove ? rawEstSalary >= 32000 : (rawEstSalary >= 60000 || (!hasSlumpOrLowSample && avgAbility >= 68 && perfLevel >= 3) || (hasOverwhelmingCreds && avgAbility >= 66)))) {
    contractType = "MAJOR_GUARANTEED";
    startStatus = "MAJOR";
    if (isNonTenderMove || hasSlumpOrLowSample) {
      years = isNonTenderMove ? 1 : calcOfferContractYears({ age: player.age, avgAbility, perfLevel: 0, minYears: 1, maxYears: 2 });
    } else {
      let maxMlbYrs = (player.age <= 28 && avgAbility >= 74) ? 10 : ((player.age <= 30 && avgAbility >= 68) ? 8 : 6);
      if (isVetNonSluggerMlbFa && (player.age || 25) >= 33) {
        maxMlbYrs = Math.min(maxMlbYrs, (player.age || 25) >= 35 ? 2 : 3);
      }
      const balancedMinYrs = (avgAbility >= 66 && perfLevel >= 2 && player.age <= 34 && !(isVetNonSluggerMlbFa && (player.age || 25) >= 33)) ? 2 : 1;
      if (offerStyle === "SHORT_HIGH") {
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: 1, maxYears: 2 });
      } else if (offerStyle === "LONG_STABLE") {
        const longMinYrs = (isVetNonSluggerMlbFa && (player.age || 25) >= 33)
          ? ((player.age || 25) >= 35 ? 1 : 2)
          : ((player.age <= 33 && perfLevel >= 2) ? 3 : 2);
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: longMinYrs, maxYears: maxMlbYrs });
      } else {
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: balancedMinYrs, maxYears: Math.min(7, maxMlbYrs) });
      }
    }
    let mlbMaxSalaryCap = isRelieverMlb ? (isStrongCloserCreds ? 220000 : 120000) : 600000;
    if (isVetNonSluggerMlbFa && (player.age || 25) >= 33) {
      mlbMaxSalaryCap = Math.min(mlbMaxSalaryCap, (player.age || 25) >= 35 ? 220000 : 270000);
    }
    majorSalary = isNonTenderMove ? Math.max(15000, Math.min(65000, rawEstSalary)) : Math.max(35000, Math.min(mlbMaxSalaryCap, rawEstSalary));
    minorSalary = majorSalary;
    if (years >= 3 && majorSalary >= 220000) {
      hasOptOut = true;
      optOutYear = years >= 8 ? 4 : (years >= 5 ? 3 : 2);
    }
    if (years >= 3 && majorSalary >= 280000) {
      hasNTC = true;
    }
    contractBadge = "👑 メジャー保証";
  } else if (!isMinorFaMove && (rawEstSalary >= 22000 || avgAbility >= 62) && (!pushedToMinorOrSplit || Math.random() < 0.45)) {
    contractType = "SPLIT_CONTRACT";
    years = (avgAbility >= 64 && Math.random() < 0.20) ? 2 : 1;
    majorSalary = Math.max(14000, Math.min(25000, rawEstSalary));
    minorSalary = isStrongVetNriTerms
      ? Math.round((2500 + Math.random() * 2500) / 100) * 100
      : Math.round((1500 + Math.random() * 1000) / 100) * 100;
    startStatus = pushedToMinorOrSplit ? "MINORS" : (Math.random() < 0.55 ? "MAJOR" : "MINORS");
    contractBadge = "📝 スプリット（変動）";
  }
  let offeredMinorLevel = "3A";
  const unprovenNonMlbFor3A = isNpbUnprovenForMlb3A(player, lastSeasonStats);
  const minimalNpbNonMlbFor2A = player.leagueMode === "NPB"
    && typeof isNpbMinimalOnlyForMlb2A === "function"
    && isNpbMinimalOnlyForMlb2A(player, lastSeasonStats);
  if (unprovenNonMlbFor3A || minimalNpbNonMlbFor2A) {
    const hasMinNpbExpT = typeof hasMinimalNpbFirstTeamExperience === "function" && hasMinimalNpbFirstTeamExperience(player);
    contractType = "MINOR_INVITE";
    startStatus = "MINORS";
    offeredMinorLevel = (minimalNpbNonMlbFor2A || avgAbility >= 55 || hasMinNpbExpT) ? "2A" : "1A";
  } else if (contractType === "MINOR_INVITE" || startStatus === "MINORS") {
    if (isMinorFaMove && player.leagueMode === "MLB") {
      const curMinLvl = player.mlbRosterStatus === "MINORS" ? getMlbMinorLevel(player) : "3A";
      const usMktProf = typeof evaluateUsMinorMarketOfferProfile === "function"
        ? evaluateUsMinorMarketOfferProfile(player)
        : { isUsHome: false, perfTier: "AVERAGE" };
      if (curMinLvl === "DSL") offeredMinorLevel = (avgAbility >= 43 && Math.random() < 0.45) ? "R" : "DSL";
      else if (curMinLvl === "R") offeredMinorLevel = (avgAbility >= 46 && Math.random() < 0.45) ? "1A" : "R";
      else if (curMinLvl === "1A") offeredMinorLevel = (avgAbility >= 51 && Math.random() < 0.55) ? "2A" : "1A";
      else if (curMinLvl === "2A") {
        if (usMktProf.perfTier === "GOOD") {
          offeredMinorLevel = Math.random() < 0.50 ? "3A" : "2A";
        } else if (usMktProf.perfTier === "AVERAGE") {
          offeredMinorLevel = Math.random() < 0.25 ? "3A" : "2A";
        } else {
          offeredMinorLevel = (usMktProf.isUsHome || Math.random() < 0.80) ? "2A" : "1A";
        }
      } else {
        if (usMktProf.perfTier === "GOOD") {
          offeredMinorLevel = Math.random() < 0.90 ? "3A" : "2A";
        } else if (usMktProf.perfTier === "AVERAGE") {
          offeredMinorLevel = Math.random() < 0.72 ? "3A" : "2A";
        } else {
          offeredMinorLevel = Math.random() < 0.45 ? "3A" : "2A";
        }
      }
    }
  }
  if (contractType === "MINOR_INVITE") {
    years = 1;
    const isNri3AInvite = offeredMinorLevel === "3A" && (
      (player.age || 25) >= 25
      || (player.mlbYearsCount || 1) >= 7
      || (player.mlbServiceDays || 0) >= 1
      || (player.career1?.g || 0) >= 1
      || (player.mlbOutrightedCount || 0) >= 1
      || Boolean(player.npbLastTeamKey || player.hasPlayedNPB || player.hasPlayedKBO || player.hasPlayedCPBL)
    );
    if (isNri3AInvite) {
      majorSalary = isStrongVetNriTerms
        ? Math.max(12000, Math.min(25000, Math.round((13000 + Math.max(0, avgAbility - 54) * 900 + Math.random() * 2000) / 500) * 500))
        : Math.max(12000, Math.min(22000, Math.round((12000 + Math.max(0, avgAbility - 50) * 600 + Math.random() * 2000) / 500) * 500));
      minorSalary = isStrongVetNriTerms
        ? Math.max(2500, Math.min(5000, Math.round((2500 + Math.max(0, avgAbility - 54) * 240 + Math.random() * 500) / 100) * 100))
        : Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, avgAbility - 50) * 80 + Math.random() * 400) / 100) * 100));
      if (isMinorFaMove && (isStrongVetNriTerms || (perfBonus >= 3000 && Math.random() < 0.35))) {
        contractType = "SPLIT_CONTRACT";
        hasOptOut = true;
        contractBadge = "📝 スプリット（変動）";
      } else {
        contractBadge = "🌱 マイナー契約（3A）";
      }
    } else {
      majorSalary = Math.round((12000 + Math.random() * 4000) / 500) * 500;
      minorSalary = offeredMinorLevel === "DSL" ? 120 : (offeredMinorLevel === "R" ? 300 : (offeredMinorLevel === "1A" ? 400 : (offeredMinorLevel === "2A" ? 480 : 560)));
      contractBadge = `🌱 マイナー契約（${offeredMinorLevel || "3A"}）`;
    }
    startStatus = "MINORS";
  }

  if (contractType === "MAJOR_GUARANTEED") {
    if (years <= 1 || !hasOptOut) {
      hasOptOut = false;
      optOutYear = 0;
    } else {
      optOutYear = Math.max(1, Math.min(years - 1, optOutYear || 1));
    }
  }

  const annualSalary = startStatus === "MAJOR" ? majorSalary : minorSalary;
  const salDisp = contractType === "MAJOR_GUARANTEED"
    ? (years >= 2
      ? `${years}年 年俸${formatMoney(majorSalary)}円（総額${formatMoney(majorSalary * years)}円）`
      : `単年 年俸${formatMoney(majorSalary)}円`)
    : `${years}年 メジャー時${formatMoney(majorSalary)}円 / ${contractType === "SPLIT_CONTRACT" ? "マイナー" : offeredMinorLevel}時${formatMoney(minorSalary)}円`;

  return {
    years,
    annualSalary,
    majorSalary,
    minorSalary,
    signingBonus: 0,
    hasOptOut,
    optOutYear,
    hasNTC,
    hasClubOption: false,
    clubOptionSalary: 0,
    clubOptionBuyout: 0,
    isDeferredContract: false,
    deferredRatio: 0,
    cashAnnualSalary: annualSalary,
    deferredAnnualAmount: 0,
    contractType,
    startStatus,
    offeredMinorLevel,
    contractBadge,
    salDisp
  };
}
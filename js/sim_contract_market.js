/**
 * オフシーズン移籍・FA・戦力外オファーの選択肢配列を統一2段フォーマットへ整形する共通ビルダー。
 * @param {object} context - { isReleaseOrCut?: boolean, maxOffers?: number, scoutReason?: string }
 * @param {Array} offers
 * @param {Array} [extraChoices]
 * @returns {Array}
 */
function recordReleasedByTeam(p = player, teamKey = p?.teamKey) {
  if (!p || !teamKey) return;
  if (!Array.isArray(p.releasedByTeams)) p.releasedByTeams = [];
  if (!p.releasedByTeams.includes(teamKey)) {
    p.releasedByTeams.push(teamKey);
  }
}

function removeReleasedByTeam(p = player, teamKey = p?.teamKey) {
  if (!p || !teamKey || !Array.isArray(p.releasedByTeams)) return;
  p.releasedByTeams = p.releasedByTeams.filter(k => k !== teamKey);
}

function isReleasedByTeam(p = player, teamKey) {
  if (!p || !teamKey || !Array.isArray(p.releasedByTeams)) return false;
  return p.releasedByTeams.includes(teamKey);
}

function rollExceptionalReacquireTeam(p = player, statsObj = null, titles = [], opts = {}) {
  if (!p || typeof teamsData === "undefined") return null;
  const releasedList = Array.isArray(p.releasedByTeams)
    ? p.releasedByTeams.filter(k => k && teamsData[k] && k !== opts.excludeKey)
    : [];
  if (releasedList.length === 0) return null;

  const keys = typeof getStatKeys === "function" ? getStatKeys(Boolean(p.isPitcher)) : [];
  const ovr = keys.length > 0
    ? keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length
    : 0;
  if (ovr < 58) return null;

  const titleCnt = Array.isArray(titles) ? titles.length : 0;
  let hasDominantStats = false;
  if (statsObj && typeof statsObj === "object") {
    if (p.isPitcher) {
      const ipOuts = statsObj.ipOuts || 0;
      const era = typeof calcPitcherRates === "function" ? parseFloat(calcPitcherRates(statsObj).era) : NaN;
      hasDominantStats = ipOuts >= 270 && !isNaN(era) && era <= 2.60;
    } else {
      const pa = (statsObj.ab || 0) + (statsObj.bb || 0) + (statsObj.hbp || 0) + (statsObj.sf || 0);
      const ops = typeof calcRates === "function" ? (parseFloat(calcRates(statsObj).ops) || 0) : 0;
      hasDominantStats = pa >= 350 && ops >= 0.850;
    }
  }
  const hasExceptionalPerf = titleCnt >= 1
    || Boolean(opts.hasMvp)
    || Boolean(opts.isOverwhelming)
    || opts.perfGrade === "DOMINANT"
    || hasDominantStats;
  if (!hasExceptionalPerf) return null;

  if (Math.random() >= 0.08) return null;
  return releasedList[Math.floor(Math.random() * releasedList.length)];
}

function getOffseasonPositionTag(reasonHint = "オフ移籍・契約判定", p = player) {
  const elig = typeof getPlayerEligibility === "function"
    ? getPlayerEligibility(p, typeof amateur !== "undefined" ? amateur : {})
    : { currentLeague: p?.leagueMode || "NPB", slotLabel: "ローカル枠" };
  return `【現在の立場：${elig.currentLeague} ${elig.slotLabel} ➔ ${reasonHint}】`;
}

function buildOffseasonTransferChoices(context = {}, offers = [], extraChoices = []) {
  const isLimited = Boolean(context.isReleaseOrCut);
  const maxN = isLimited ? (context.maxOffers || 4) : offers.length;
  const sliced = offers.slice(0, maxN);
  const scoutReason = context.scoutReason || (typeof getPlayerScoutReason === "function" ? getPlayerScoutReason(player) : "");
  const formatted = sliced.map(o => {
    const rawLbl = String(o.label || "");
    const extraMeta = {};
    if (Array.isArray(o.badges) && o.badges.length > 0) extraMeta.badges = o.badges;
    if (o.note) extraMeta.note = o.note;
    if (rawLbl.includes("\n")) return { label: rawLbl, ...extraMeta, value: o };
    const sub = scoutReason ? `💬「${scoutReason}」` : "";
    return { label: sub ? `${rawLbl}\n${sub}` : rawLbl, ...extraMeta, value: o };
  });
  return [...formatted, ...extraChoices];
}

/**
 * 提示年俸と現在の年俸を比較し、矛盾のない契約評価ラベルを返す
 */
function getOfferValuationLabel(offerSalary, currentSalary = 0, targetLeague = "NPB") {
  const offer = Number(offerSalary) || 0;
  const cur = Number(currentSalary) || 0;
  if (cur <= 0 || offer >= cur * 1.1) {
    return "大幅昇給";
  }
  if (offer >= cur * 0.9) {
    return "大型契約";
  }
  if (targetLeague === "NPB") {
    return offer >= 25000 ? "球界トップ級（※前年比減）" : "再起オファー";
  }
  if ((targetLeague === "KBO" && offer >= 10000) || (targetLeague === "CPBL" && offer >= 7000)) {
    return "球界トップ級（※前年比減）";
  }
  return "再起オファー";
}

/**
 * 直近2軍/マイナー成績（stats2）とMLB/アジア1軍実績（経歴ロンダリング有無）を共通評価する。
 * @param {object} [p]
 * @returns {{
 *   minorRank: "GREAT"|"GOOD"|"AVERAGE"|"POOR",
 *   hasMinorSample: boolean,
 *   minorStats: object,
 *   minorSummary: string,
 *   mlbCareerG: number,
 *   mlbCareerIP: number,
 *   isMinorJourneyWithoutTopTier: boolean
 * }}
 */
function evaluateRecentMinorPerfAndPedigree(p = player) {
  if (!p) {
    return {
      minorRank: "AVERAGE",
      hasMinorSample: false,
      minorStats: {},
      minorSummary: "",
      mlbCareerG: 0,
      mlbCareerIP: 0,
      isMinorJourneyWithoutTopTier: true
    };
  }
  const isPitcher = Boolean(p.isPitcher);
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const cur2 = p.current2 || null;
  const hist2 = (lastHist && lastHist.stats2) ? lastHist.stats2 : null;
  const hasMinThreshold = (st) => {
    if (!st) return false;
    return isPitcher ? ((st.ipOuts || 0) >= 45) : ((st.ab || 0) >= 30);
  };
  let minorStats = {};
  if (hasMinThreshold(cur2)) {
    minorStats = cur2;
  } else if (hasMinThreshold(hist2)) {
    minorStats = hist2;
  } else if (cur2 && ((cur2.g || 0) > 0 || (cur2.ab || 0) > 0 || (cur2.ipOuts || 0) > 0)) {
    minorStats = cur2;
  } else if (hist2) {
    minorStats = hist2;
  }

  let minorRank = "AVERAGE";
  let hasMinorSample = false;
  let minorSummary = "";

  if (isPitcher) {
    const ipOuts = minorStats.ipOuts || 0;
    const pr = typeof calcPitcherRates === "function" ? calcPitcherRates(minorStats) : { era: "9.99" };
    const eraNum = parseFloat(pr.era);
    if (ipOuts >= 45 && !isNaN(eraNum)) {
      hasMinorSample = true;
      if (eraNum <= 2.80) minorRank = "GREAT";
      else if (eraNum <= 3.60) minorRank = "GOOD";
      else if (eraNum >= 5.00) minorRank = "POOR";
      else minorRank = "AVERAGE";
      minorSummary = `${typeof formatInnings === "function" ? formatInnings(ipOuts) : (ipOuts / 3).toFixed(1)}回 防御率${pr.era}`;
    }
  } else {
    const ab = minorStats.ab || 0;
    const br = typeof calcRates === "function" ? calcRates(minorStats) : { avg: ".000", ops: "0.000" };
    const avgNum = parseFloat(br.avg) || 0;
    const opsNum = parseFloat(br.ops) || 0;
    if (ab >= 30) {
      hasMinorSample = true;
      if (opsNum >= 0.850 || avgNum >= 0.295) minorRank = "GREAT";
      else if (opsNum >= 0.760) minorRank = "GOOD";
      else if (opsNum < 0.650 || avgNum < 0.215) minorRank = "POOR";
      else minorRank = "AVERAGE";
      minorSummary = `打率${br.avg} ${minorStats.hr || 0}本 OPS ${br.ops}`;
    }
  }

  const mlbPed = typeof getMlbPedigreeForNpb === "function"
    ? getMlbPedigreeForNpb(p)
    : { mlbCareerG: 0, mlbCareerIpOuts: 0 };
  const mlbCareerG = Math.max(
    typeof getMlbCareerGames === "function" ? getMlbCareerGames(p) : 0,
    mlbPed.mlbCareerG || 0
  );
  const mlbCareerIP = (mlbPed.mlbCareerIpOuts || 0) / 3;
  const career1G = p.career1?.g || 0;
  const career1IpOuts = p.career1?.ipOuts || 0;
  const totalTitles = (p.totalTitles || 0) + (p.mlbTitlesCount || 0) + (p.mlbMvpCount || 0);

  const isMinorJourneyWithoutTopTier = !mlbPed.hasMlbPedigree
    && (mlbCareerG < 20 && mlbCareerIP < 20)
    && (career1G < 40 && career1IpOuts < 90 && totalTitles === 0);

  return {
    minorRank,
    hasMinorSample,
    minorStats,
    minorSummary,
    mlbCareerG,
    mlbCareerIP,
    isMinorJourneyWithoutTopTier
  };
}

/**
 * 米国籍（USA）かつ2A/3A到達済み（またはMLB出場歴あり）選手向けの
 * 現実的なマイナー契約（2A/3Aデプス契約）オファー確率・球団数・成績ティアを算出する。
 */
function evaluateUsMinorMarketOfferProfile(p = player) {
  if (!p) {
    return {
      isUsHome: false,
      curLvl: "3A",
      hasMlbExp: false,
      hasReached2Aor3A: false,
      perfTier: "POOR",
      offerProb: 0,
      minTeams: 0,
      maxTeams: 0
    };
  }
  const isUsHome = typeof normalizeHomeCountry === "function"
    ? normalizeHomeCountry(p) === "US"
    : p.nationality === "USA";
  const curLvl = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : (p.mlbMinorLevel || "3A");
  const minorHist = Array.isArray(p.mlbMinorSeasonHistory) ? p.mlbMinorSeasonHistory : [];
  const hasMlbExp = Boolean(
    p.hasPlayedMLB &&
    ((p.career1?.g || 0) >= 1 || (p.current1?.g || 0) >= 1 || (p.mlbServiceDays || 0) > 0 || p.mlbHasReached40Man)
  );
  const hasReached2Aor3A = curLvl === "2A" || curLvl === "3A" || minorHist.includes("2A") || minorHist.includes("3A") || hasMlbExp;

  const isP = Boolean(p.isPitcher);
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const cur2 = p.current2 || null;
  const hist2 = (lastHist && lastHist.stats2) ? lastHist.stats2 : null;
  const cur1 = p.current1 || null;
  const hist1 = (lastHist && lastHist.stats1) ? lastHist.stats1 : null;
  const hasSample = (st) => Boolean(st && (isP ? ((st.ipOuts || 0) >= 24) : ((st.ab || 0) >= 30)));
  let refStats = null;
  if (hasSample(cur2)) refStats = cur2;
  else if (hasSample(hist2)) refStats = hist2;
  else if (hasSample(cur1)) refStats = cur1;
  else if (hasSample(hist1)) refStats = hist1;
  else refStats = cur2 || hist2 || cur1 || hist1 || {};

  let perfTier = "POOR";
  if (isP) {
    const ipOuts = refStats.ipOuts || 0;
    const eraNum = parseFloat(typeof calcPitcherRates === "function" ? calcPitcherRates(refStats).era : "9.99");
    if (ipOuts >= 24 && !isNaN(eraNum)) {
      if (eraNum <= 3.80) perfTier = "GOOD";
      else if (eraNum <= 4.70) perfTier = "AVERAGE";
    }
  } else {
    const ab = refStats.ab || 0;
    const opsNum = parseFloat(typeof calcRates === "function" ? calcRates(refStats).ops : "0") || 0;
    if (ab >= 30) {
      if (opsNum >= 0.760) perfTier = "GOOD";
      else if (opsNum >= 0.680) perfTier = "AVERAGE";
    }
  }

  if (!hasReached2Aor3A) {
    const isYoung1AGood = curLvl === "1A" && (p.age || 25) <= 24 && perfTier === "GOOD";
    return {
      isUsHome,
      curLvl,
      hasMlbExp,
      hasReached2Aor3A,
      perfTier,
      offerProb: isYoung1AGood ? (0.28 + Math.random() * 0.12) : 0,
      minTeams: isYoung1AGood ? 1 : 0,
      maxTeams: isYoung1AGood ? 1 : 0
    };
  }

  const age = p.age || 25;
  let baseProb = 0;
  let minTeams = 1;
  let maxTeams = 2;
  if (perfTier === "GOOD") {
    baseProb = 0.85 + Math.random() * 0.10;
    minTeams = 2;
    maxTeams = 4;
  } else if (perfTier === "AVERAGE") {
    baseProb = 0.65 + Math.random() * 0.15;
    minTeams = 1;
    maxTeams = 3;
  } else {
    if (age <= 32) {
      baseProb = 0.40 + Math.random() * 0.15;
      minTeams = 1;
      maxTeams = 2;
    } else if (age <= 34) {
      baseProb = 0.22 + Math.random() * 0.10;
      minTeams = 1;
      maxTeams = 1;
    } else {
      baseProb = 0.15;
      minTeams = 1;
      maxTeams = 1;
    }
  }

  let offerProb = baseProb;
  if (age === 35) {
    offerProb = Math.max(0, baseProb - 0.15);
  } else if (age === 36) {
    offerProb = Math.max(0, baseProb - 0.30);
  } else if (age >= 37) {
    if (perfTier === "GOOD") {
      offerProb = Math.max(0.08, baseProb - 0.30 - (age - 36) * 0.12);
      minTeams = 1;
      maxTeams = 2;
    } else {
      offerProb = 0;
      minTeams = 0;
      maxTeams = 0;
    }
  }

  if (!isUsHome) {
    offerProb = Math.max(0, offerProb * 0.65);
    maxTeams = Math.max(minTeams, Math.min(maxTeams, perfTier === "GOOD" ? 3 : 2));
  }

  return {
    isUsHome,
    curLvl,
    hasMlbExp,
    hasReached2Aor3A,
    perfTier,
    offerProb,
    minTeams,
    maxTeams
  };
}

/**
 * MLBキャリアの実績グレード（LEGEND / PROVEN / THIN）と直近不振/低WAR状態を共通判定する。
 * - LEGEND: MLB通算WAR 15.0以上、またはMLB通算800試合以上（投手140試合以上または500回以上）、またはタイトル/MVP/サイ・ヤング賞等の主要実績あり
 * - PROVEN: MLB通算WAR 5.0〜14.9、またはMLB通算350〜799試合（投手70〜139試合または250〜499回）
 * - THIN: 上記に満たない場合
 */
function countLeagueSeasonAwardsInHistory(hist, targetLeague) {
  let majorAwards = 0;
  let seasonTitles = 0;
  let games = 0;
  let latestLeagueEntry = null;
  let latestAnyEntry = null;
  (Array.isArray(hist) ? hist : []).forEach(h => {
    if (!h) return;
    latestAnyEntry = h;
    const lg = targetLeague === "NPB" ? (h.leagueMode || "NPB") : h.leagueMode;
    if (lg === targetLeague) {
      latestLeagueEntry = h;
      const tList = Array.isArray(h.titles) ? h.titles : [];
      const nonMonthly = tList.filter(t => t && t.name && (typeof isMonthlyMvpTitleName !== "function" || !isMonthlyMvpTitleName(t.name)));
      const majorCnt = nonMonthly.filter(t => (typeof isSeasonMajorAwardTitleName === "function"
        ? isSeasonMajorAwardTitleName(t.name)
        : /^MVP|沢村賞|サイ・ヤング/.test(t.name))).length;
      majorAwards += majorCnt;
      seasonTitles += nonMonthly.length;
      games += (h.stats1 && h.stats1.g) || 0;
    }
  });
  return { majorAwards, seasonTitles, games, latestLeagueEntry, latestAnyEntry };
}

function getMlbVeteranLegacyTier(p = player) {
  if (!p) {
    return {
      tier: "THIN",
      isLegend: false,
      isProven: false,
      isThin: true,
      age: 25,
      ovr: 50,
      mlbCareerG: 0,
      mlbCareerIP: 0,
      mlbCareerWar: 0,
      effMlbMvp: 0,
      effMlbTitles: 0,
      recentWar: 0,
      recentG: 0,
      isRecentSlumpOrLowWar: false,
      isStrongRecentForm: false
    };
  }

  const age = p.age || 25;
  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 50;
  const isP = Boolean(p.isPitcher);
  const mlbPed = typeof getMlbPedigreeForNpb === "function"
    ? getMlbPedigreeForNpb(p)
    : { mlbCareerG: 0, mlbCareerIpOuts: 0, mlbCareerIP: 0, mlbCareerWar: 0, hasMlbPedigree: false, lastMlbStats1: null };
  const mlbCareerG = Math.max(
    typeof getMlbCareerGames === "function" ? getMlbCareerGames(p) : 0,
    mlbPed.mlbCareerG || 0
  );
  const mlbCareerIP = mlbPed.mlbCareerIP || ((mlbPed.mlbCareerIpOuts || 0) / 3);
  const warSummary = typeof getCareerWARSummary === "function"
    ? getCareerWARSummary(p)
    : { total: 0, byLeague: { NPB: 0, MLB: 0, KBO: 0, CPBL: 0 } };
  const mlbCareerWar = Math.max(
    mlbPed.mlbCareerWar || 0,
    (warSummary && warSummary.byLeague && warSummary.byLeague.MLB) || 0
  );

  const {
    majorAwards: mlbMajorAwardsHist,
    seasonTitles: mlbSeasonTitlesHist,
    latestLeagueEntry: latestMlbHist,
    latestAnyEntry: latestAnyHist
  } = countLeagueSeasonAwardsInHistory(p.history, "MLB");

  const effMlbMvp = Math.max(p.mlbMvpCount || 0, mlbMajorAwardsHist);
  const effMlbTitles = Math.max(p.mlbTitlesCount || 0, mlbSeasonTitlesHist);

  const isLegend = mlbCareerWar >= 15.0
    || effMlbMvp >= 1
    || effMlbTitles >= 1
    || (!isP && mlbCareerG >= 800)
    || (isP && (mlbCareerG >= 140 || mlbCareerIP >= 500));

  const isProven = !isLegend && (
    mlbCareerWar >= 5.0
    || (!isP && mlbCareerG >= 350)
    || (isP && (mlbCareerG >= 70 || mlbCareerIP >= 250))
  );

  const tier = isLegend ? "LEGEND" : (isProven ? "PROVEN" : "THIN");

  // 直近成績・WARの低調判定（例：49試合・打率.250・WARマイナス等を捕捉）
  const curHasActivity = p.current1 && ((p.current1.g || 0) >= 5 || (p.current1.ipOuts || 0) >= 15 || (p.current1.ab || 0) >= 15);
  const refEntry = !curHasActivity ? (latestAnyHist || latestMlbHist) : null;
  const refStats = curHasActivity
    ? p.current1
    : ((refEntry && refEntry.stats1) || mlbPed.lastMlbStats1 || p.current1 || {});
  const refLg = curHasActivity
    ? (p.leagueMode || "MLB")
    : ((refEntry && refEntry.leagueMode) || (p.hasPlayedMLB ? "MLB" : (p.leagueMode || "NPB")));
  const refYr = curHasActivity
    ? (p.calendarYear || null)
    : ((refEntry && refEntry.year) || null);

  let recentWar = 0;
  if (refEntry && typeof refEntry.war === "number") {
    recentWar = refEntry.war;
  } else if (typeof getSeasonTotalWAR === "function" && refStats) {
    recentWar = getSeasonTotalWAR(p, refYr, refLg, refStats);
  }

  let recentG = refStats ? (refStats.g || 0) : 0;
  let isRecentSlumpOrLowWar = false;
  let isStrongRecentForm = false;

  if (!refStats || (isP ? ((refStats.ipOuts || 0) < 15 && recentG < 5) : ((refStats.ab || 0) < 15 && recentG < 5))) {
    isRecentSlumpOrLowWar = true;
  } else if (isP) {
    const ipR = (refStats.ipOuts || 0) / 3;
    const eraR = typeof calcPitcherRates === "function" ? parseFloat(calcPitcherRates(refStats).era) : 4.50;
    const isRelR = typeof isPrimaryReliever === "function" ? isPrimaryReliever(p) : ((p.pitcherRole || "SP") !== "SP");
    const lowUsageP = isRelR ? (recentG < 30 && ipR < 28) : (ipR < 65 && recentG < 14);
    isRecentSlumpOrLowWar = recentWar <= 0.25 || lowUsageP || (!isNaN(eraR) && eraR >= 4.20);
    isStrongRecentForm = !isRecentSlumpOrLowWar && recentWar >= 1.8 && !isNaN(eraR) && eraR <= 3.55;
  } else {
    const paR = (refStats.ab || 0) + (refStats.bb || 0) + (refStats.hbp || 0) + (refStats.sf || 0);
    const brR = typeof calcRates === "function" ? calcRates(refStats) : { avg: ".000", ops: "0.000" };
    const avgR = parseFloat(brR.avg) || 0;
    const opsR = parseFloat(brR.ops) || 0;
    const lowUsageB = recentG < 70 || paR < 220;
    isRecentSlumpOrLowWar = recentWar <= 0.25 || lowUsageB || opsR < 0.725 || (avgR <= 0.255 && opsR < 0.750);
    isStrongRecentForm = !isRecentSlumpOrLowWar && recentWar >= 1.8 && paR >= 300 && opsR >= 0.785;
  }

  return {
    tier,
    isLegend,
    isProven,
    isThin: tier === "THIN",
    age,
    ovr,
    mlbCareerG,
    mlbCareerIP,
    mlbCareerWar,
    effMlbMvp,
    effMlbTitles,
    recentWar,
    recentG,
    isRecentSlumpOrLowWar,
    isStrongRecentForm
  };
}

/**
 * 上位リーグ（MLB / NPB）での通算実績・タイトル・WARから、実績抜群ベテラン判定を共通化する。
 * 直近不振や高齢（34〜38歳前後）でも一律で大きく削らない保護枠と、実績乏しい高齢選手抑制の両立に使用する。
 */
function getTopLeagueVeteranPedigree(p = player) {
  if (!p) {
    return {
      age: 25,
      ovr: 50,
      mlbCareerG: 0,
      mlbCareerIP: 0,
      mlbCareerWar: 0,
      npbCareerWar: 0,
      effMlbMvp: 0,
      effMlbTitles: 0,
      npbMajorAwards: 0,
      npbSeasonTitles: 0,
      isMlbLegendTier: false,
      hasStrongMlbPedigree: false,
      isNpbLegendTier: false,
      hasStrongNpbPedigree: false,
      isTopLeagueLegendTier: false,
      hasEliteTopLeaguePedigree: false,
      isTopLeagueVeteran: false,
      isProtectedVeteranWindow: false,
      mlbLegacyTier: "THIN",
      mlbLegacy: getMlbVeteranLegacyTier(null),
      pedigreeTier: "NONE"
    };
  }
  const mlbLegacy = getMlbVeteranLegacyTier(p);
  const age = mlbLegacy.age;
  const ovr = mlbLegacy.ovr;
  const isP = Boolean(p.isPitcher);
  const isRel = typeof isPrimaryReliever === "function"
    ? isPrimaryReliever(p)
    : (isP && (p.pitcherRole || "SP") !== "SP");

  const mlbPed = typeof getMlbPedigreeForNpb === "function"
    ? getMlbPedigreeForNpb(p)
    : { mlbCareerG: 0, mlbCareerIpOuts: 0, mlbCareerIP: 0, mlbCareerWar: 0, hasMlbPedigree: false };
  const mlbCareerG = mlbLegacy.mlbCareerG;
  const mlbCareerIP = mlbLegacy.mlbCareerIP;
  const mlbCareerWar = mlbLegacy.mlbCareerWar;
  const warSummary = typeof getCareerWARSummary === "function"
    ? getCareerWARSummary(p)
    : { total: 0, byLeague: { NPB: 0, MLB: 0, KBO: 0, CPBL: 0 } };
  const npbCareerWar = (warSummary && warSummary.byLeague && warSummary.byLeague.NPB) || 0;

  const {
    majorAwards: npbMajorAwards,
    seasonTitles: npbSeasonTitles,
    games: npbGamesHist
  } = countLeagueSeasonAwardsInHistory(p.history, "NPB");

  const effMlbMvp = mlbLegacy.effMlbMvp;
  const effMlbTitles = mlbLegacy.effMlbTitles;
  const rankTier = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(p).tier : "C";
  const regLevel = typeof getEstablishedFirstTeamRegularLevel === "function" ? getEstablishedFirstTeamRegularLevel(p) : 0;
  const c1 = p.career1 || {};

  const isMlbLegendTier = mlbLegacy.isLegend;
  const hasStrongMlbPedigree = mlbLegacy.isLegend || mlbLegacy.isProven;

  const isNpbLegendTier = (npbMajorAwards >= 1 && (isRel ? npbCareerWar >= 5.5 : npbCareerWar >= 12.0))
    || (isRel ? npbCareerWar >= 12.0 : npbCareerWar >= 28.0)
    || (npbSeasonTitles >= 3 && (isRel ? npbCareerWar >= 6.0 : npbCareerWar >= 14.0))
    || (Boolean(p.hasPlayedNPB) && rankTier === "SS" && (npbGamesHist >= 800 || (c1.g || 0) >= 800 || (c1.ipOuts || 0) >= 3600));

  const hasStrongNpbPedigree = isNpbLegendTier
    || npbMajorAwards >= 1
    || (isRel ? npbCareerWar >= 6.0 : npbCareerWar >= 15.0)
    || (npbSeasonTitles >= 2 && regLevel >= 2)
    || (Boolean(p.hasPlayedNPB) && (rankTier === "SS" || rankTier === "S") && regLevel >= 2
      && ((c1.h || 0) >= 900 || (c1.ipOuts || 0) >= 2400 || ((c1.sv || 0) + (c1.hld || 0)) >= 120));

  const isTopLeagueLegendTier = isMlbLegendTier || isNpbLegendTier;
  const hasEliteTopLeaguePedigree = hasStrongMlbPedigree || hasStrongNpbPedigree;
  const isTopLeagueVeteran = age >= 33 && hasEliteTopLeaguePedigree;
  const isProtectedVeteranWindow = age >= 33 && age <= 38 && hasEliteTopLeaguePedigree;
  const pedigreeTier = isTopLeagueLegendTier
    ? "LEGEND"
    : (hasEliteTopLeaguePedigree ? "STAR" : (mlbPed.hasMlbPedigree ? "MLB_EXP" : "NONE"));

  return {
    age,
    ovr,
    mlbCareerG,
    mlbCareerIP,
    mlbCareerWar,
    npbCareerWar,
    effMlbMvp,
    effMlbTitles,
    npbMajorAwards,
    npbSeasonTitles,
    isMlbLegendTier,
    hasStrongMlbPedigree,
    isNpbLegendTier,
    hasStrongNpbPedigree,
    isTopLeagueLegendTier,
    hasEliteTopLeaguePedigree,
    isTopLeagueVeteran,
    isProtectedVeteranWindow,
    mlbLegacyTier: mlbLegacy.tier,
    mlbLegacy,
    pedigreeTier
  };
}

/**
 * NPB年間公式タイトル判定（月間MVP・2軍タイトル・兵役完了を除外）
 */
function isValidPreTransferNpbSeasonTitle(titleObj) {
  const name = typeof titleObj === "string" ? titleObj : (titleObj && titleObj.name ? String(titleObj.name) : "");
  if (!name) return false;
  if (typeof isMonthlyMvpTitleName === "function" && isMonthlyMvpTitleName(name)) return false;
  if (/月間MVP|2軍|二軍|ファーム|イースタン|ウエスタン|兵役完了/.test(name)) return false;
  if (typeof isOfficialSeasonTitleName === "function") {
    const wrapped = typeof titleObj === "string" ? { name: titleObj } : titleObj;
    if (!isOfficialSeasonTitleName(wrapped)) return false;
  }
  return true;
}

/**
 * player.history から移籍前のNPB実績（在籍年数・ピーク年俸・公式タイトル・1軍実績・海外連続年数・ティア）を集計する。
 * セーブデータ互換のため新規プロパティに依存せず player.history のみから算出する。
 */
function evaluatePreTransferNpbLegacy(p = player) {
  const emptyVol = { g: 0, h: 0, hr: 0, ab: 0, pa: 0, ipOuts: 0, ip: 0, w: 0, hld: 0, sv: 0, pitchG: 0 };
  if (!p) {
    return {
      npbSeasons: 0,
      peakNpbSalary: 0,
      npbMajorTitles: 0,
      hasNpbMvpOrSawamura: false,
      npbFirstTeamVolume: emptyVol,
      overseasYears: 0,
      lastNpbTeamKey: null,
      tier: "C"
    };
  }

  const hist = Array.isArray(p.history) ? p.history : [];
  const isP = Boolean(p.isPitcher);
  const npbYearSet = new Set();
  let peakNpbSalary = 0;
  let npbMajorTitles = 0;
  let hasNpbMvpOrSawamura = false;
  let lastNpbTeamKey = null;
  let g = 0, h = 0, hr = 0, ab = 0, pa = 0, ipOuts = 0, w = 0, hld = 0, sv = 0;

  hist.forEach((row, idx) => {
    if (!row) return;
    const tn = String(row.teamName || "");
    if (tn.includes("尚武") || tn.includes("兵役") || tn.includes("一般現役兵")) return;
    const lg = row.leagueMode || (row.isMLB ? "MLB" : "NPB");
    if (lg !== "NPB") return;

    npbYearSet.add(row.year != null ? row.year : `idx_${idx}`);
    const rowSal = Number(row.salary) || 0;
    if (rowSal > peakNpbSalary) peakNpbSalary = rowSal;

    if (typeof resolveNpb12TeamKey === "function") {
      const resolvedTk = resolveNpb12TeamKey(row.teamKey, row.teamName, "NPB");
      if (resolvedTk && typeof teamsData !== "undefined" && teamsData[resolvedTk]) {
        lastNpbTeamKey = resolvedTk;
      }
    } else if (row.teamKey && typeof teamsData !== "undefined" && teamsData[row.teamKey]) {
      lastNpbTeamKey = row.teamKey;
    }

    const tList = Array.isArray(row.titles) ? row.titles : [];
    tList.forEach(t => {
      if (!isValidPreTransferNpbSeasonTitle(t)) return;
      npbMajorTitles += 1;
      const tName = typeof t === "string" ? t : String(t.name || "");
      const isMajorAward = typeof isSeasonMajorAwardTitleName === "function"
        ? isSeasonMajorAwardTitleName(tName)
        : /^MVP|沢村賞/.test(tName);
      if (isMajorAward && !/サイ・ヤング/.test(tName)) {
        hasNpbMvpOrSawamura = true;
      }
    });

    const s1 = row.stats1 || {};
    g += s1.g || 0;
    h += s1.h || 0;
    hr += s1.hr || 0;
    ab += s1.ab || 0;
    pa += (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    ipOuts += s1.ipOuts || 0;
    w += s1.w || 0;
    hld += s1.hld || 0;
    sv += s1.sv || 0;
  });

  const overseasYearSet = new Set();
  for (let i = hist.length - 1; i >= 0; i--) {
    const row = hist[i];
    if (!row) continue;
    const lg = row.leagueMode || (row.isMLB ? "MLB" : "NPB");
    if (lg === "NPB") break;
    overseasYearSet.add(row.year != null ? row.year : `ov_${i}`);
  }
  const overseasYears = overseasYearSet.size;
  const ip = ipOuts / 3;
  const npbSeasons = npbYearSet.size;
  const npbFirstTeamVolume = {
    g,
    h,
    hr,
    ab,
    pa,
    ipOuts,
    ip,
    w,
    hld,
    sv,
    pitchG: isP ? g : 0
  };

  let tier = "C";
  if (hasNpbMvpOrSawamura || npbMajorTitles >= 2 || peakNpbSalary >= 20000) {
    tier = "S";
  } else if (
    npbMajorTitles >= 1
    || peakNpbSalary >= 8000
    || (isP ? (ip >= 600 || g >= 250) : (g >= 500))
  ) {
    tier = "A";
  } else if (
    peakNpbSalary >= 3500
    || (isP ? (ip >= 180 || g >= 80) : (g >= 150))
  ) {
    tier = "B";
  }

  if (!lastNpbTeamKey && p.npbLastTeamKey && typeof teamsData !== "undefined" && teamsData[p.npbLastTeamKey]) {
    lastNpbTeamKey = p.npbLastTeamKey;
  }

  return {
    npbSeasons,
    peakNpbSalary,
    npbMajorTitles,
    hasNpbMvpOrSawamura,
    npbFirstTeamVolume,
    overseasYears,
    lastNpbTeamKey,
    tier
  };
}

function getPlayerScoutReason(p = player, context = {}) {
  if (!p || !p.stats) return "総合的な実力と将来性を評価し、獲得打診";
  const s = p.stats;
  const isP = Boolean(p.isPitcher);
  const keys = getStatKeys(isP);
  let topKey = keys[0];
  let topVal = -1;
  keys.forEach(k => {
    const v = s[k] || 0;
    if (v > topVal) {
      topVal = v;
      topKey = k;
    }
  });

  let traitPhrase = "";
  if (isP) {
    if (topKey === "velocity") traitPhrase = `最速${calcPitchSpeedKmh(s.velocity || 50)}km/hの直球の威力を評価`;
    else if (topKey === "control") traitPhrase = "精密な制球力と投球術を評価";
    else if (topKey === "breaking") traitPhrase = "キレ味鋭い変化球と奪三振力を評価";
    else if (topKey === "stamina" || topKey === "recovery") traitPhrase = "タフなスタミナとフル回転できる耐久力を評価";
    else traitPhrase = "堅実なフィールディングとクイックを評価";
  } else {
    if (topKey === "power") traitPhrase = "一発を秘めた長打力とパンチ力を評価";
    else if (topKey === "contact" || topKey === "eye") traitPhrase = "高いミート力と選球眼の良さを評価";
    else if (topKey === "speed") traitPhrase = "球界屈指の俊足と走塁センスを評価";
    else traitPhrase = "安定した守備範囲と強肩を評価";
  }

  const c1 = p.career1 || {};
  const hasExp = (c1.g || 0) >= 100 || (c1.ipOuts || 0) >= 240;
  const hasTitles = (p.totalTitles || 0) > 0;
  if (context.rolePrefix) {
    return `${context.rolePrefix}、${traitPhrase}`;
  }
  if (hasTitles) return `タイトル獲得の実績と${traitPhrase}`;
  if (hasExp) return `1軍での豊富な経験と${traitPhrase}`;
  return `${traitPhrase}し、戦力として獲得打診`;
}

function getAgentSalaryMultiplier(p = player) {
  if (!p) return 1.0;
  return p.agentPolicy === "MONEY" ? 1.12 : 1.0;
}

function isDslOrRookieMinor(p = player) {
  if (!p || p.leagueMode !== "MLB" || p.mlbRosterStatus !== "MINORS") return false;
  const lvl = p.mlbMinorLevel || (typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : "3A");
  return lvl === "DSL" || lvl === "R";
}

function getNpbCombinedFirstTeamStats(p = player) {
  const c1 = p?.career1 || {};
  const cur1 = p?.current1 || {};
  // オフシーズン処理中(_inOffseasonWrap)は既にcareer1へ今季成績が加算済みのため二重計上しない
  const addCur = !p?._inOffseasonWrap;
  return {
    g: (c1.g || 0) + (addCur ? (cur1.g || 0) : 0),
    ab: (c1.ab || 0) + (addCur ? (cur1.ab || 0) : 0),
    h: (c1.h || 0) + (addCur ? (cur1.h || 0) : 0),
    ipOuts: (c1.ipOuts || 0) + (addCur ? (cur1.ipOuts || 0) : 0),
    w: (c1.w || 0) + (addCur ? (cur1.w || 0) : 0),
    sv: (c1.sv || 0) + (addCur ? (cur1.sv || 0) : 0),
    hld: (c1.hld || 0) + (addCur ? (cur1.hld || 0) : 0)
  };
}

function hasMinimalNpbFirstTeamExperience(p = player) {
  if (!p || p.isIkusei || p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP") return false;
  const tot = getNpbCombinedFirstTeamStats(p);
  return p.isPitcher
    ? (tot.ipOuts >= 30 || tot.g >= 10)
    : (tot.g >= 20 || tot.ab >= 40);
}

function isNpbUnprovenForMlb3A(p = player, refStats = null) {
  if (!p || p.leagueMode === "MLB" || p.hasPlayedMLB) return false;
  if (p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP") return true;
  if (p.isIkusei) return true;
  const keys = getStatKeys(Boolean(p.isPitcher));
  const ovr = typeof getPlayerOvr === "function"
    ? getPlayerOvr(p)
    : (keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length));
  const hasTitles = (p.totalTitles || 0) > 0;
  const tot = getNpbCombinedFirstTeamStats(p);
  const lacksExp = p.isPitcher ? (tot.ipOuts < 120 && tot.g < 25) : (tot.g < 50 && tot.ab < 120);
  let poorPerf = false;
  const rs = refStats || p.current1 || {};
  if (rs) {
    if (p.isPitcher) {
      const ipO = rs.ipOuts || 0;
      const era = parseFloat(calcPitcherRates(rs).era);
      if (ipO >= 24 && !isNaN(era) && era >= 4.50) poorPerf = true;
    } else {
      const ab = rs.ab || 0;
      const rates = calcRates(rs);
      const ops = parseFloat(rates.ops) || 0;
      const avg = parseFloat(rates.avg) || 0;
      if (ab >= 30 && (ops < 0.640 || avg < 0.210)) poorPerf = true;
    }
  }
  return (lacksExp || poorPerf) && ovr < 68 && !hasTitles;
}

/**
 * NPBからMLB挑戦時、最低限の1軍実績はあるが本格主力・3Aスタート基準に届かない選手を判定する。
 * 該当選手はオファーが来てもメジャー保証・3Aではなく2Aスタートに制限する。
 */
function isNpbMinimalOnlyForMlb2A(p = player, refStats = null) {
  if (!p || p.leagueMode !== "NPB" || p.hasPlayedMLB || p.isIkusei) return false;
  if (isNpbUnprovenForMlb3A(p, refStats)) return false;

  const keys = getStatKeys(Boolean(p.isPitcher));
  const ovr = typeof getPlayerOvr === "function"
    ? getPlayerOvr(p)
    : (keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length));
  const legacy = typeof evaluatePreTransferNpbLegacy === "function"
    ? evaluatePreTransferNpbLegacy(p)
    : { npbMajorTitles: 0, tier: "C" };
  const hasTitles = (p.totalTitles || 0) > 0 || (legacy.npbMajorTitles || 0) > 0;
  if (hasTitles) return false;
  if (ovr >= 68) return false;

  const tot = getNpbCombinedFirstTeamStats(p);
  if (p.wbcProven && (ovr >= 60 || (p.isPitcher ? tot.g >= 35 : tot.g >= 50))) return false;

  const rs = refStats || p.current1 || {};
  let seasonWar = 0;
  if (typeof getSeasonTotalWAR === "function" && rs) {
    seasonWar = getSeasonTotalWAR(p, p.calendarYear || null, "NPB", rs);
  }
  let isStrongRecent = false;
  let isSolidRecent = false;
  let isPoorRecent = false;
  if (rs) {
    if (p.isPitcher) {
      const ipO = rs.ipOuts || 0;
      const gR = rs.g || 0;
      const era = parseFloat(calcPitcherRates(rs).era);
      if (!isNaN(era)) {
        isStrongRecent = (ipO >= 300 && era <= 2.60) || (gR >= 45 && era <= 2.20) || seasonWar >= 3.2;
        isSolidRecent = (ipO >= 240 && era <= 3.30) || (gR >= 40 && era <= 2.90) || seasonWar >= 2.2;
        isPoorRecent = (ipO < 90 && gR < 20) || era >= 4.20;
      }
    } else {
      const abR = rs.ab || 0;
      const paR = abR + (rs.bb || 0) + (rs.hbp || 0) + (rs.sf || 0);
      const ops = parseFloat(calcRates(rs).ops) || 0;
      isStrongRecent = (paR >= 360 && ops >= 0.840) || seasonWar >= 3.2;
      isSolidRecent = (paR >= 300 && ops >= 0.780) || seasonWar >= 2.2;
      isPoorRecent = paR < 180 || ops < 0.680;
    }
  }

  if (isStrongRecent || (ovr >= 65 && !isPoorRecent)) return false;

  const hasEstablishedCoreTrack = p.isPitcher
    ? (tot.ipOuts >= 450 || tot.g >= 80)
    : (tot.g >= 200 || tot.ab >= 500);
  if (hasEstablishedCoreTrack && !isPoorRecent && (ovr >= 58 || isSolidRecent)) {
    return false;
  }

  return true;
}

function isEligibleForMinorToNpbIkuseiOffer(p = player) {
  if (!p) return false;
  const age = p.age || 25;
  if (age > 24) return false;
  const s = p.stats || {};
  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 45;
  const kmh = (p.isPitcher && typeof calcPitchSpeedKmh === "function")
    ? calcPitchSpeedKmh(s.velocity || 0, p)
    : 0;
  const hasToolOrOvr = ovr >= 52 || (p.isPitcher ? kmh >= 150 : (s.power || 0) >= 70);
  if (!hasToolOrOvr) return false;

  const curLvl = (p.mlbMinorLevel || (typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : "3A"));
  const lvlStats = p.current2ByLevel && p.current2ByLevel[curLvl];
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const candStats = [p.current2, lvlStats, lastHist && lastHist.stats2]
    .find(st => st && (p.isPitcher ? (st.ipOuts || 0) >= 15 : (st.ab || 0) >= 20));
  if (!candStats) return false;

  if (p.isPitcher) {
    const era = parseFloat(calcPitcherRates(candStats).era);
    return !isNaN(era) && era <= 4.50;
  }
  const avg = parseFloat(calcRates(candStats).avg);
  return !isNaN(avg) && avg >= 0.230;
}

function evaluateUnifiedMarketOffers(p = player, opts = {}) {
  const ovr = getPlayerOvr(p);
  const age = p.age || 25;
  const rankInfo = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(p) : { score: 40, tier: "C" };
  const rankScore = rankInfo.score || 40;
  const isP = Boolean(p.isPitcher);
  const c1 = p.career1 || {};
  const c2 = p.current2 || {};
  const hist = Array.isArray(p.history) ? p.history : [];
  const rec1 = hist.slice(-2).reduce((acc, h) => acc + ((h && h.stats1 && h.stats1.g) || 0), 0) + (p.current1?.g || 0);
  const has1stExp = (c1.g || 0) >= 50 || (c1.ipOuts || 0) >= 120;
  const hasRecent1st = rec1 >= 25 || Boolean(opts.hasGoodRecent);
  let goodFarm = false;
  if (!isP) {
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    goodFarm = (c2.ab || 0) >= 60 && ops2 >= 0.750;
  } else {
    const era2 = parseFloat(calcPitcherRates(c2).era);
    goodFarm = (c2.ipOuts || 0) >= 90 && !isNaN(era2) && era2 <= 3.30;
  }
  const hasTitles = (p.totalTitles || 0) > 0;
  const mlbPedU = getMlbPedigreeForNpb(p);
  const vetPedU = getTopLeagueVeteranPedigree(p);
  const forbidIkuseiU = mlbPedU.forbidNpbIkusei || vetPedU.hasStrongMlbPedigree;
  const blockAsianHighInDslR = isDslOrRookieMinor(p);
  const isCuLocked = Boolean(p.cuGovDispatch && !p.cuDefected);
  const isMlbMinorsBelow3A = p.leagueMode === "MLB" && p.mlbRosterStatus === "MINORS" && !mlbPedU.hasMlbPedigree
    && (p.mlbMinorLevel || (typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : "3A")) !== "3A";

  return {
    ovr,
    age,
    rankScore,
    has1stExp,
    hasRecent1st,
    goodFarm,
    mlbMajor: {
      eligible: !isCuLocked && (rankScore >= 78 || ovr >= 72 || (hasTitles && ovr >= 67)),
      reason: isCuLocked
        ? "キューバ野球連盟公式派遣中のためMLB移籍ロック"
        : (ovr < 72 ? `OVR(${ovr})・球界格がメジャー保証基準未達のため` : "実績・指標不足のため")
    },
    mlbMinor3A: {
      eligible: !isCuLocked && !isNpbUnprovenForMlb3A(p) && !isNpbMinimalOnlyForMlb2A(p) && (rankScore >= 60 || ovr >= 62 || has1stExp || Boolean(p.hasPlayedMLB)),
      reason: isCuLocked
        ? "キューバ野球連盟公式派遣中のためMLB移籍ロック"
        : (isNpbUnprovenForMlb3A(p)
          ? "NPB1軍実績不足のため1A〜2Aスタートに制限"
          : (isNpbMinimalOnlyForMlb2A(p) ? "NPB主力実績不足のため2Aスタートに制限" : "MLB 3A招待基準（OVR62+または1軍実績）に届かず"))
    },
    npbLocalReg: {
      eligible: !blockAsianHighInDslR && (ovr >= 54 || has1stExp || goodFarm || Boolean(p.hasPlayedMLB) || mlbPedU.hasMlbPedigree || vetPedU.hasEliteTopLeaguePedigree),
      reason: blockAsianHighInDslR
        ? "DSL・ルーキーリーグ在籍中のためNPB支配下オファー不可"
        : (!hasRecent1st && !goodFarm ? "直近2年の1軍出場・2軍アピールが僅少のため" : `OVR(${ovr})が支配下基準未達のため`)
    },
    npbForeignReg: {
      eligible: !blockAsianHighInDslR && (mlbPedU.hasMlbPedigree || vetPedU.hasEliteTopLeaguePedigree || (ovr >= 60 && (Boolean(opts.isGood3AOrAsian) || ovr >= 63))),
      reason: blockAsianHighInDslR
        ? "DSL・ルーキーリーグ在籍中のためNPB支配下高額オファー不可"
        : (ovr < 60 ? `助っ人外国人枠基準（OVR60+）未達のため` : "直近3A/海外実績が不足のため")
    },
    npbIkusei: {
      eligible: !forbidIkuseiU && (isMlbMinorsBelow3A ? isEligibleForMinorToNpbIkuseiOffer(p) : (age <= 26 ? ovr >= 44 : ovr >= 46)),
      lowProbOnly: age >= 27,
      reason: forbidIkuseiU
        ? "MLB 1軍実績保持者のため育成契約対象外"
        : (isMlbMinorsBelow3A ? "R〜2A育成基準（24歳以下・OVR52+または一芸・好成績）未達" : (age >= 27 ? "年齢面と育成枠優先度により見送り" : "能力評価が育成基準に届かず"))
    },
    kboForeign: {
      eligible: !blockAsianHighInDslR && (ovr >= 60 || vetPedU.hasStrongMlbPedigree || vetPedU.hasStrongNpbPedigree),
      maxSalary: 15000,
      reason: blockAsianHighInDslR ? "DSL・ルーキーリーグ在籍中のためKBO支配下オファー不可" : "KBO一般外国人枠基準（OVR60+）未達のため"
    },
    kboAsiaQuota: {
      eligible: !blockAsianHighInDslR && (vetPedU.hasEliteTopLeaguePedigree || ovr >= 56 || (ovr >= 52 && (has1stExp || (opts.indieTitleCount || 0) >= 1))),
      maxSalary: 3000,
      reason: blockAsianHighInDslR
        ? "DSL・ルーキーリーグ在籍中のためKBOオファー不可"
        : (ovr < 52 ? "KBOアジア枠基準（OVR52+）未達のため" : "OVR56以上または1軍実績・独立Lタイトル実績不足のため")
    },
    cpblForeign: {
      eligible: !blockAsianHighInDslR && (
        (!p.isPitcher && p.posKey === "C")
          ? (vetPedU.hasStrongMlbPedigree || vetPedU.hasStrongNpbPedigree || (ovr >= 60 && has1stExp))
          : (vetPedU.hasStrongMlbPedigree || vetPedU.hasStrongNpbPedigree || ovr >= 56 || (age <= 25 && ovr >= 54) || (ovr >= 50 && (has1stExp || Boolean(opts.is2A3A) || Boolean(opts.isGoodIndie))))
      ),
      minSalary: 1500,
      maxSalary: 5000,
      reason: blockAsianHighInDslR
        ? "DSL・ルーキーリーグ在籍中のためCPBL支配下オファー不可"
        : (ovr < 50 ? "CPBL外国人枠基準（OVR50+）未達のため" : "OVR54〜56以上または1軍・実戦実績不足のため")
    }
  };
}

/**
 * KBO / CPBL のオファー条件を事前生成する（統合オファーボード・入団処理共用）
 */
function buildAsianLeagueOfferPreview(routeType) {
  const isKBO = routeType === "KBO_ASIA" || routeType === "KBO";
  const targetMode = isKBO ? "KBO" : "CPBL";
  const hcAsian = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  if (hcAsian === "KR" && player.militaryStatus === "PENDING" && targetMode !== "KBO") {
    return null;
  }
  if ((hcAsian === "KR" && targetMode === "KBO" && (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "KBO")))
    || (hcAsian === "TW" && targetMode === "CPBL" && (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "CPBL")))) {
    return null;
  }
  const poolObj = isKBO ? kboTeamsData : cpblTeamsData;
  const allKeys = Object.keys(poolObj);
  const availKeys = player.leagueMode === targetMode ? allKeys.filter(k => String(k) !== String(player.teamKey)) : allKeys;
  const pickedKey = availKeys[Math.floor(Math.random() * availKeys.length)] || allKeys[0];
  const teamName = poolObj[pickedKey].name;
  const displayTeamName = typeof formatOfferTeamName === "function"
    ? formatOfferTeamName(pickedKey, targetMode, teamName)
    : teamName;

  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const rankTier = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
  const vetPedPrev = getTopLeagueVeteranPedigree(player);
  const isForeignTarget = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, targetMode);
  const isBfaAsiaCountry = hcAsian === "JP" || hcAsian === "TW" || hcAsian === "KR";
  const isProvenStarForKbo = (player.salary || 0) >= 10000 || ["A", "S", "SS"].includes(rankTier) || vetPedPrev.hasEliteTopLeaguePedigree;
  const isStarForeignTier = isKBO && isForeignTarget && (!isBfaAsiaCountry || player.nationality === "USA" || isProvenStarForKbo);
  const kboSlotType = (isKBO && isForeignTarget) ? (isStarForeignTier ? "FOREIGN" : "ASIA_QUARTER") : null;

  const isCpblIkuseiForeign = !isKBO && isForeignTarget && !player.hasPlayedMLB && player.leagueMode !== "MLB" && !isNpbIkuseiForbiddenByMlbPedigree(player) && !vetPedPrev.hasEliteTopLeaguePedigree && (player.age || 25) <= 27 && avgStat < 54 && rankTier !== "SS" && rankTier !== "S";
  const mlbLegPrevA = vetPedPrev.mlbLegacy || getMlbVeteranLegacyTier(player);

  let offeredSal = 3000;
  if (isKBO) {
    if (!isForeignTarget) {
      offeredSal = Math.max(3000, Math.round((3500 + Math.max(0, avgStat - 48) * 350) / 100) * 100);
    } else if (typeof calculateKboReturnOffer === "function" && (player.leagueMode === "MLB" || player.hasPlayedMLB)) {
      const kboCalc = calculateKboReturnOffer(player, { forceSlotType: kboSlotType });
      offeredSal = kboCalc.salary || 9000;
    } else if (kboSlotType === "FOREIGN") {
      offeredSal = Math.max(9000, Math.min(15000, Math.round((9000 + Math.max(0, avgStat - 52) * 350) / 100) * 100));
    } else {
      offeredSal = Math.max(2200, Math.min(3000, Math.round((2200 + Math.max(0, avgStat - 46) * 50) / 100) * 100));
    }
  } else {
    if (!isForeignTarget) {
      offeredSal = Math.max(1200, Math.round((1500 + Math.max(0, avgStat - 44) * 200) / 100) * 100);
    } else if (typeof calculateCpblReturnOffer === "function" && (player.leagueMode === "MLB" || player.hasPlayedMLB)) {
      const cpblCalc = calculateCpblReturnOffer(player);
      offeredSal = cpblCalc.salary || 3600;
    } else if (isCpblIkuseiForeign) {
      offeredSal = Math.max(1200, Math.min(2000, Math.round((1200 + Math.max(0, avgStat - 42) * 65) / 100) * 100));
    } else if (rankTier === "SS" || vetPedPrev.isTopLeagueLegendTier || mlbLegPrevA.isLegend || (player.totalTitles || 0) >= 2) {
      offeredSal = Math.max(7500, Math.min(9000, Math.round((7500 + Math.max(0, avgStat - 56) * 180) / 100) * 100));
    } else if (rankTier === "S" || (rankTier === "A" && avgStat >= 58) || vetPedPrev.hasEliteTopLeaguePedigree || mlbLegPrevA.isProven || (player.totalTitles || 0) >= 1) {
      offeredSal = Math.max(5000, Math.min(7500, Math.round((5200 + Math.max(0, avgStat - 52) * 200) / 100) * 100));
    } else {
      const isBackupCatcherForeign = !player.isPitcher && player.posKey === "C" && !vetPedPrev.hasStrongMlbPedigree && !vetPedPrev.hasStrongNpbPedigree;
      if (isBackupCatcherForeign) {
        offeredSal = Math.max(2000, Math.min(3200, Math.round((2000 + Math.max(0, avgStat - 48) * 110) / 100) * 100));
      } else {
        offeredSal = Math.max(2400, Math.min(4500, Math.round((2400 + Math.max(0, avgStat - 46) * 140) / 100) * 100));
      }
    }
  }

  if (isForeignTarget && !(typeof calculateKboReturnOffer === "function" && (player.leagueMode === "MLB" || player.hasPlayedMLB))) {
    const mlbLegPrev = vetPedPrev.mlbLegacy || getMlbVeteranLegacyTier(player);
    const agePrevA = player.age || 25;
    const rawAgeDiscAsian = getForeignAgeDiscount(agePrevA, rankTier === "SS" || rankTier === "S" || vetPedPrev.hasEliteTopLeaguePedigree);
    const fAgeDiscAsian = (vetPedPrev.hasEliteTopLeaguePedigree && agePrevA <= 38)
      ? Math.max(vetPedPrev.isTopLeagueLegendTier ? 0.88 : 0.78, rawAgeDiscAsian)
      : rawAgeDiscAsian;
    const eliteMinAsianSal = (vetPedPrev.hasEliteTopLeaguePedigree && agePrevA <= 38)
      ? (isKBO ? (kboSlotType === "FOREIGN" ? (vetPedPrev.isTopLeagueLegendTier ? 11000 : 9000) : 2600) : (vetPedPrev.isTopLeagueLegendTier ? 7500 : 5000))
      : 0;
    const isThinSlumpAsian = mlbLegPrev.isThin && !vetPedPrev.hasStrongNpbPedigree && agePrevA >= 35 && mlbLegPrev.isRecentSlumpOrLowWar;
    const minAsianSal = Math.max(
      eliteMinAsianSal,
      isKBO ? (kboSlotType === "FOREIGN" ? 9000 : 2200) : (isCpblIkuseiForeign ? 1200 : 2800)
    );
    offeredSal = Math.max(minAsianSal, Math.round((offeredSal * fAgeDiscAsian) / 100) * 100);
    if (isThinSlumpAsian) {
      if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.max(9000, Math.min(11000, offeredSal));
      if (!isKBO && !isCpblIkuseiForeign) offeredSal = Math.max(2800, Math.min(4800, offeredSal));
    } else if (mlbLegPrev.isProven && agePrevA >= 35 && mlbLegPrev.isRecentSlumpOrLowWar) {
      if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.max(9000, Math.min(13000, offeredSal));
      if (!isKBO && !isCpblIkuseiForeign) offeredSal = Math.max(4800, Math.min(7200, offeredSal));
    }
    if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.min(15000, offeredSal);
    if (isKBO && kboSlotType === "ASIA_QUARTER") offeredSal = Math.min(3000, offeredSal);
    if (!isKBO && !isCpblIkuseiForeign && player.leagueMode === "KBO" && !vetPedPrev.hasEliteTopLeaguePedigree && !["SS", "S"].includes(rankTier)) {
      const kboCutOrSlump = Boolean(player.asianMidSeasonReleased) || (Array.isArray(player.recentReleaseYears) && player.recentReleaseYears.includes(player.calendarYear));
      if (kboCutOrSlump) {
        const kboAnchorCap = Math.max(2800, Math.min(3500, Math.round(((player.salary || 3000) * 1.10) / 100) * 100));
        offeredSal = Math.min(offeredSal, kboAnchorCap);
      }
    }
    if (!isKBO) offeredSal = Math.min(9500, offeredSal);
  }

  const flag = isKBO ? "🇰🇷" : "🇹🇼";
  const leagueDesc = isKBO ? "KBO（韓国プロ野球・144試合制）" : "CPBL（台湾プロ野球・120試合制）";
  const shortSlot = !isForeignTarget
    ? "ローカル枠"
    : (isKBO ? (kboSlotType === "FOREIGN" ? "一般外国人枠" : "アジアクォーター枠") : (isCpblIkuseiForeign ? "育成洋將" : "外国人枠"));
  const slotDesc = !isForeignTarget
    ? "国内ローカル枠"
    : (isKBO
      ? (kboSlotType === "FOREIGN"
        ? "一般外国人選手枠（初年度上限100万ドル＝約1.5億円）"
        : "アジアクオーター枠（初年度上限20万ドル＝約3,000万円）")
      : (isCpblIkuseiForeign
        ? "育成洋將（育成外国人枠・2軍スタート／831大限までに正式登録を目指す）"
        : "外国人選手枠"));

  return {
    isKBO,
    targetMode,
    pickedKey,
    teamKey: pickedKey,
    leagueMode: targetMode,
    teamName,
    displayTeamName,
    kboSlotType,
    isIkuseiContract: isCpblIkuseiForeign,
    salary: offeredSal,
    years: 1,
    rivalRating: generateRivalRating(false),
    flag,
    leagueDesc,
    shortSlot,
    slotDesc
  };
}
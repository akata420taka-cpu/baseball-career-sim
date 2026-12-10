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
    if (rawLbl.includes("\n")) return { label: rawLbl, value: o };
    const sub = scoutReason ? `💬「${scoutReason}」` : "";
    return { label: sub ? `${rawLbl}\n${sub}` : rawLbl, value: o };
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
 * MLBキャリアの実績グレード（LEGEND / PROVEN / THIN）と直近不振/低WAR状態を共通判定する。
 * - LEGEND: MLB通算WAR 15.0以上、またはMLB通算800試合以上（投手140試合以上または500回以上）、またはタイトル/MVP/サイ・ヤング賞等の主要実績あり
 * - PROVEN: MLB通算WAR 5.0〜14.9、またはMLB通算350〜799試合（投手70〜139試合または250〜499回）
 * - THIN: 上記に満たない場合
 */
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

  let mlbMajorAwardsHist = 0;
  let mlbSeasonTitlesHist = 0;
  let latestMlbHist = null;
  let latestAnyHist = null;
  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(h => {
    if (!h) return;
    latestAnyHist = h;
    if (h.leagueMode === "MLB") {
      latestMlbHist = h;
      const tList = Array.isArray(h.titles) ? h.titles : [];
      const nonMonthly = tList.filter(t => t && t.name && (typeof isMonthlyMvpTitleName !== "function" || !isMonthlyMvpTitleName(t.name)));
      const majorCnt = nonMonthly.filter(t => (typeof isSeasonMajorAwardTitleName === "function"
        ? isSeasonMajorAwardTitleName(t.name)
        : /^MVP|沢村賞|サイ・ヤング/.test(t.name))).length;
      mlbMajorAwardsHist += majorCnt;
      mlbSeasonTitlesHist += nonMonthly.length;
    }
  });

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

  let npbMajorAwards = 0;
  let npbSeasonTitles = 0;
  let npbGamesHist = 0;
  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(h => {
    if (!h) return;
    const lg = h.leagueMode || "NPB";
    if (lg === "NPB") {
      const tList = Array.isArray(h.titles) ? h.titles : [];
      const nonMonthly = tList.filter(t => t && t.name && (typeof isMonthlyMvpTitleName !== "function" || !isMonthlyMvpTitleName(t.name)));
      const majorCnt = nonMonthly.filter(t => (typeof isSeasonMajorAwardTitleName === "function"
        ? isSeasonMajorAwardTitleName(t.name)
        : /^MVP|沢村賞|サイ・ヤング/.test(t.name))).length;
      npbMajorAwards += majorCnt;
      npbSeasonTitles += nonMonthly.length;
      npbGamesHist += (h.stats1 && h.stats1.g) || 0;
    }
  });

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

function isNpbUnprovenForMlb3A(p = player, refStats = null) {
  if (!p || p.leagueMode === "MLB" || p.hasPlayedMLB) return false;
  if (p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP") return true;
  if (p.isIkusei) return true;
  const keys = getStatKeys(Boolean(p.isPitcher));
  const ovr = typeof getPlayerOvr === "function"
    ? getPlayerOvr(p)
    : (keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length));
  const hasTitles = (p.totalTitles || 0) > 0;
  const c1 = p.career1 || {};
  const cur1 = p.current1 || {};
  const totG = (c1.g || 0) + (cur1.g || 0);
  const totIp = (c1.ipOuts || 0) + (cur1.ipOuts || 0);
  const lacksExp = p.isPitcher ? (totIp < 120 && totG < 25) : (totG < 50 && ((c1.ab || 0) + (cur1.ab || 0)) < 120);
  let poorPerf = false;
  const rs = refStats || cur1;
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
      eligible: !isCuLocked && !isNpbUnprovenForMlb3A(p) && (rankScore >= 60 || ovr >= 62 || has1stExp || Boolean(p.hasPlayedMLB)),
      reason: isCuLocked
        ? "キューバ野球連盟公式派遣中のためMLB移籍ロック"
        : (isNpbUnprovenForMlb3A(p) ? "NPB1軍実績不足のため1A〜2Aスタートに制限" : "MLB 3A招待基準（OVR62+または1軍実績）に届かず")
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
      eligible: !blockAsianHighInDslR && (vetPedU.hasStrongMlbPedigree || vetPedU.hasStrongNpbPedigree || ovr >= 56 || (ovr >= 50 && (has1stExp || Boolean(opts.is2A3A) || Boolean(opts.isGoodIndie)))),
      minSalary: 1500,
      maxSalary: 5000,
      reason: blockAsianHighInDslR
        ? "DSL・ルーキーリーグ在籍中のためCPBL支配下オファー不可"
        : (ovr < 50 ? "CPBL外国人枠基準（OVR50+）未達のため" : "OVR56以上または1軍・実戦実績不足のため")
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

  let offeredSal = 1500;
  if (isKBO) {
    if (!isForeignTarget) {
      offeredSal = Math.max(3000, Math.round((3500 + Math.max(0, avgStat - 48) * 350) / 100) * 100);
    } else if (typeof calculateKboReturnOffer === "function" && (player.leagueMode === "MLB" || player.hasPlayedMLB)) {
      const kboCalc = calculateKboReturnOffer(player, { forceSlotType: kboSlotType });
      offeredSal = kboCalc.salary || 3000;
    } else if (kboSlotType === "FOREIGN") {
      offeredSal = Math.max(10000, Math.min(15000, Math.round((10000 + Math.max(0, avgStat - 55) * 350) / 100) * 100));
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
      offeredSal = Math.max(500, Math.min(900, Math.round((550 + Math.max(0, avgStat - 42) * 25) / 50) * 50));
    } else if (rankTier === "SS" || rankTier === "S" || (rankTier === "A" && avgStat >= 58) || vetPedPrev.hasEliteTopLeaguePedigree) {
      offeredSal = Math.max(3600, Math.min(7500, Math.round((4200 + Math.max(0, avgStat - 52) * 220) / 100) * 100));
    } else {
      offeredSal = Math.max(1800, Math.min(3600, Math.round((2000 + Math.max(0, avgStat - 44) * 140) / 100) * 100));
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
      ? (isKBO ? (kboSlotType === "FOREIGN" ? (vetPedPrev.isTopLeagueLegendTier ? 12000 : 8500) : 2600) : (vetPedPrev.isTopLeagueLegendTier ? 5500 : 4000))
      : 0;
    const isThinSlumpAsian = mlbLegPrev.isThin && !vetPedPrev.hasStrongNpbPedigree && agePrevA >= 35 && mlbLegPrev.isRecentSlumpOrLowWar;
    const minAsianSal = Math.max(
      eliteMinAsianSal,
      isKBO ? (kboSlotType === "FOREIGN" ? (isThinSlumpAsian ? 4000 : 10000) : 2200) : (isCpblIkuseiForeign ? 500 : 1800)
    );
    offeredSal = Math.max(minAsianSal, Math.round((offeredSal * fAgeDiscAsian) / 100) * 100);
    if (isThinSlumpAsian) {
      if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.max(4000, Math.min(8000, offeredSal));
      if (!isKBO && !isCpblIkuseiForeign) offeredSal = Math.max(2000, Math.min(4500, offeredSal));
    } else if (mlbLegPrev.isProven && agePrevA >= 35 && mlbLegPrev.isRecentSlumpOrLowWar) {
      if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.max(7500, Math.min(12500, offeredSal));
      if (!isKBO && !isCpblIkuseiForeign) offeredSal = Math.max(3500, Math.min(6000, offeredSal));
    }
    if (isKBO && kboSlotType === "FOREIGN") offeredSal = Math.min(15000, offeredSal);
    if (isKBO && kboSlotType === "ASIA_QUARTER") offeredSal = Math.min(3000, offeredSal);
    if (!isKBO) offeredSal = Math.min(9000, offeredSal);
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

function calcSingleSeasonEvaluation(c, c2, titles, teamRank = 4, isMLB = false) {
  let evaluation = 0;

  if (player.isPitcher) {
    const ip = (c.ipOuts || 0) / 3;
    const regIP = getSeasonGames();
    const isRegIP = ip >= regIP || c.g >= 50;
    const pr = calcPitcherRates(c);
    const eraNum = parseFloat(pr.era);

    if (ip < 10 && c.g < 10) {
      const ip2 = c2 ? Math.floor((c2.ipOuts || 0) / 3) : 0;
      const w2 = c2 ? (c2.w || 0) : 0;
      const sv2 = c2 ? (c2.sv || 0) : 0;
      evaluation = 500 + Math.min(350, (w2 * 25) + (sv2 * 20) + (ip2 * 2));
    } else {
      const isRelieverMain = (c.gs || 0) < (c.g || 0) * 0.4;
      if (isRelieverMain) {
        evaluation = 500 + (c.g * 85) + (ip * 75) + (c.w * 700) + (c.hld * 450) + (c.sv * 560) + (c.so * 25) - (c.l * 220);
        if (ip >= 40 && !isNaN(eraNum) && eraNum < 3.00) {
          evaluation += (3.00 - eraNum) * 3000;
        } else if (ip >= 25 && !isNaN(eraNum) && eraNum >= 4.20) {
          evaluation -= (eraNum - 4.00) * 4500;
        }
        if (c.g >= 55) evaluation += 2500;
        if ((c.hld || 0) >= 25) evaluation += 3000;
        if ((c.sv || 0) >= 25) evaluation += 4500;
        if (c.g < 30 && ip < 30) evaluation *= 0.72;
        evaluation = Math.max(800, evaluation);
      } else {
        evaluation = 700 + (c.g * 160) + (ip * 125) + (c.w * 650) + (c.hld * 460) + (c.sv * 600) + (c.so * 42) - (c.l * 120);
        if (ip >= 45 && !isNaN(eraNum) && eraNum < 3.40) {
          evaluation += (3.40 - eraNum) * 6200;
        } else if (ip >= 45 && !isNaN(eraNum) && eraNum >= 4.20) {
          evaluation -= (eraNum - 3.95) * 6000;
        }
        if (ip >= regIP && c.g >= 24) evaluation += 3500;
        if (ip < 105) evaluation *= 0.75;
        if (c.sho > 0) evaluation += c.sho * 600;
        if ((c.noHitters || 0) > 0) evaluation += c.noHitters * 3000;
        if ((c.perfectGames || 0) > 0) evaluation += c.perfectGames * 6000;
        evaluation = Math.max(800, evaluation);
      }

      let titleBonus = 0;
      (titles || []).forEach(t => {
        if (t.name.startsWith("MVP") || t.name.includes("沢村賞") || t.name.includes("サイ・ヤング賞")) titleBonus += 22000;
        else if (t.name.includes("最優秀防御率") || t.name.includes("最多勝利") || t.name.includes("最多セーブ")) titleBonus += 8000;
        else titleBonus += 4000;
      });
      evaluation += titleBonus;

      evaluation *= (0.88 + (player.fanSupport / 400));
      if (teamRank === 1) evaluation *= 1.10;
      if (isRegIP && evaluation < 4500) evaluation = 4500;
    }
  } else {
    const pa = c.ab + c.bb + (c.hbp || 0) + (c.sf || 0);
    const regPA = isMLB ? 502 : 443;
    const isRegPA = pa >= regPA;
    const denomOBP = c.ab + c.bb + (c.hbp || 0) + (c.sf || 0);
    const myOBP = denomOBP > 0 ? ((c.h + c.bb + (c.hbp || 0)) / denomOBP) : 0;
    const mySLG = c.ab > 0 ? (c.tb / c.ab) : 0;
    const myOPS = myOBP + mySLG;

    if (pa < 50 && (c.g || 0) < 40) {
      const h2 = c2 ? (c2.h || 0) : 0;
      const hr2 = c2 ? (c2.hr || 0) : 0;
      evaluation = 500 + Math.min(350, (h2 * 2) + (hr2 * 15));
    } else {
      evaluation = 800 + (c.g * 35) + (pa * 12) + (c.h * 45) + (c.hr * 280) + (c.rbi * 95) + (c.sb * 85);
      if (pa >= 200) {
        if (myOPS >= 0.700) {
          evaluation += (myOPS - 0.700) * 28000;
        } else {
          evaluation -= (0.700 - myOPS) * 18000;
        }
      }
      evaluation = Math.max(800, evaluation);
      if (isRegPA && (c.g || 0) >= 120) {
        evaluation += 3000;
      } else if (pa < 320 || (c.g || 0) < 90) {
        evaluation *= 0.75;
      }
      evaluation += calcBatterDefenseMarketBonus(player, c, isMLB ? 130 : 120);

      let titleBonus = 0;
      (titles || []).forEach(t => {
        if (t.name === "MVP" || t.name === "MVP(MLB)") titleBonus += 25000;
        else if (["首位打者", "本塁打王", "打点王", "首位打者(MLB)", "本塁打王(MLB)", "打点王(MLB)"].includes(t.name)) titleBonus += 8000;
        else titleBonus += 4000;
      });
      evaluation += titleBonus;

      evaluation *= (0.88 + (player.fanSupport / 400));
      if (teamRank === 1) evaluation *= 1.10;
      if (isRegPA && evaluation < 4500) evaluation = 4500;
    }
  }
  return evaluation;
}

/**
 * 年齢・能力・成績の3本柱から契約年数（1〜maxYears年）を算出する。
 */
function calcOfferContractYears({ age, avgAbility, perfLevel = 1, minYears = 1, maxYears = 5 }) {
  let agePt = 0;
  if (age <= 27) agePt = 2.0;
  else if (age <= 30) agePt = 1.4;
  else if (age <= 32) agePt = 0.8;
  else if (age <= 34) agePt = 0.3;
  else if (age <= 37) agePt = perfLevel >= 2 ? -0.1 : -0.4;
  else agePt = perfLevel >= 3 ? -0.5 : -1.0;

  let abilityPt = 0;
  if (avgAbility >= 76) abilityPt = 2.8;
  else if (avgAbility >= 72) abilityPt = 2.0;
  else if (avgAbility >= 64) abilityPt = 1.1;
  else if (avgAbility >= 56) abilityPt = 0.4;
  else if (avgAbility < 48) abilityPt = -0.6;

  const perfPt = perfLevel >= 3 ? 1.8 : (perfLevel === 2 ? 0.9 : (perfLevel === 1 ? 0.2 : -0.3));
  const rand = Math.random() * 1.8 - 0.6;
  const raw = Math.round(1.6 + agePt + abilityPt + perfPt + rand);
  let cap = maxYears;
  if (age >= 39) {
    cap = Math.min(cap, 1);
  } else if (age === 38) {
    cap = Math.min(cap, (perfLevel >= 3 && avgAbility >= 66) ? 3 : 1);
  } else if (age >= 36) {
    cap = Math.min(cap, (perfLevel >= 3 && avgAbility >= 66) ? 3 : 2);
  } else if (age === 35) {
    cap = Math.min(cap, (perfLevel >= 3 && avgAbility >= 68) ? 4 : (perfLevel >= 2 ? 3 : 2));
  } else if (age >= 33) {
    cap = Math.min(cap, 5);
  } else if (age >= 31) {
    cap = Math.min(cap, 7);
  }
  return Math.max(minYears, Math.min(cap, raw));
}

function applyMlbSuperstarScale(rawYen) {
  let val = Math.max(10000, rawYen);
  if (val > 250000) {
    val = 250000 + (val - 250000) * 1.30;
  }
  return Math.min(600000, Math.round(val));
}

function calcMlbMarketAnnualSalary(seasonStats1, titles = []) {
  const hist = Array.isArray(player && player.history) ? player.history : [];
  const evalCur = calcSingleSeasonEvaluation(seasonStats1, player ? player.current2 : null, titles, 4, true);
  // history末尾が今季分でない場合・今季分の場合を考慮しつつ、直近過去年を加重反映
  const curYr = player ? player.calendarYear : null;
  const past = hist.filter(h => h && h.stats1 && h.year !== curYr);
  const prev1 = past.length >= 1 ? past[past.length - 1] : null;
  const prev2 = past.length >= 2 ? past[past.length - 2] : null;
  let evaluation = evalCur;
  if (prev1 && prev2) {
    evaluation = evalCur * 0.65
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true) * 0.22
      + calcSingleSeasonEvaluation(prev2.stats1, prev2.stats2, prev2.titles, 4, true) * 0.13;
  } else if (prev1) {
    evaluation = evalCur * 0.72
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true) * 0.28;
  }
  const statKeys = getStatKeys(Boolean(player && player.isPitcher));
  const avgAbility = statKeys.reduce((acc, k) => acc + ((player && player.stats && player.stats[k]) || 0), 0) / statKeys.length;
  const abilityBonus = Math.max(0, avgAbility - 45) * 180;
  const abilityMult = Math.max(0.88, Math.min(1.18, 0.94 + (avgAbility - 50) * 0.008));
  if (player && player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
  evaluation = (evaluation + abilityBonus) * abilityMult * getAgentSalaryMultiplier(player);
  let ageEvalMult = 1.0;
  const vetPedMkt = getTopLeagueVeteranPedigree(player);
  if (player && player.age <= 24) ageEvalMult = 1.03;
  else if (player && player.age >= 35) {
    ageEvalMult = (vetPedMkt.isMlbLegendTier && player.age <= 38)
      ? Math.max(0.92, 1.0 - (player.age - 34) * 0.02)
      : Math.max(0.85, 1.0 - (player.age - 34) * 0.03);
  }
  return applyMlbSuperstarScale(evaluation * ageEvalMult * 2.65);
}

function calculateDraftEntryContract(draftRank, background = "高卒") {
  const isHighSchool = background === "高卒" || background === "HIGH_SCHOOL";
  switch (Number(draftRank)) {
    case 1:
      return {
        salary: isHighSchool ? 1300 : 1600,
        signingBonus: isHighSchool ? 8500 : 10000
      };
    case 2:
      return {
        salary: isHighSchool ? 750 : 1200,
        signingBonus: isHighSchool ? 6000 : 7500
      };
    case 3:
    case 4:
      return {
        salary: isHighSchool ? 600 : 900,
        signingBonus: isHighSchool ? 4000 : 5000
      };
    case 5:
    case 6:
      return {
        salary: isHighSchool ? 520 : 700,
        signingBonus: isHighSchool ? 2800 : 3500
      };
    default:
      return {
        salary: isHighSchool ? 480 : 600,
        signingBonus: isHighSchool ? 1800 : 2200
      };
  }
}

function calculateMinimumSalaryBonus(playerObj, salaryPlayed, gamesPlayedInTeam1) {
  if (!playerObj || playerObj.leagueMode !== "NPB" || playerObj.isIkusei) return 0;
  if (salaryPlayed >= 1600 || gamesPlayedInTeam1 <= 0) return 0;
  const gameRatio = Math.min(1.0, gamesPlayedInTeam1 / 130);
  const regRatio = Math.min(1.0, (playerObj.seasonRegDays || 0) / 145);
  const ratio = Math.max(gameRatio, regRatio);
  return Math.max(0, Math.round((1600 - salaryPlayed) * ratio));
}

/**
 * 野手の守備力・捕手肩力・UZRをポジション重要度と出場試合数に応じて年俸査定額（万円）へ加算する。
 */
function calcBatterDefenseMarketBonus(playerObj, stats1, fullGames = 120) {
  if (!playerObj || playerObj.isPitcher) return 0;
  const s = stats1 || {};
  const g = s.g || 0;
  if (g <= 0) return 0;
  const defStat = (playerObj.stats && playerObj.stats.defense) || 50;
  const armStat = (playerObj.stats && playerObj.stats.arm) || 50;
  const uzr = s.uzr || 0;
  const posKey = playerObj.posKey || "OF";

  const posWeight = posKey === "C"
    ? 1.35
    : ((posKey === "SS" || posKey === "2B")
      ? 1.25
      : (posKey === "1B" ? 0.75 : (posKey === "DH" ? 0.25 : 1.0)));
  const playFactor = Math.min(1.25, g / fullGames);

  // 捕手は守備力に加えて肩力も加味
  const effectiveDef = posKey === "C" ? (defStat * 0.75 + armStat * 0.25) : defStat;
  const skillBonus = Math.max(0, effectiveDef - 50) * 42 * posWeight * playFactor;
  const uzrBonus = uzr >= 0
    ? uzr * 165 * posWeight
    : Math.max(-1800, uzr * 100);

  const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
  const ops = pa >= 50 ? (parseFloat(calcRates(s).ops) || 0.500) : 0;
  const batFloorMult = pa >= 50
    ? (ops < 0.540 ? 0.65 : (ops < 0.620 ? 0.85 : 1.0))
    : 0.75;

  return (skillBonus + uzrBonus) * batFloorMult;
}

function evaluateSingleSeasonMarketValue(playerObj, stats1, titles = []) {
  const s = stats1 || {};
  const isP = Boolean(playerObj.isPitcher);
  const seasonTitles = Array.isArray(titles) ? titles.filter(t => t && !isMonthlyMvpTitleName(t.name)) : [];
  const titlesCount = seasonTitles.length;
  const monthlyMvpCount = getMonthlyMvpAwardsCount(titles);
  let value = 600;

  if (!isP) {
    const g = s.g || 0;
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const ops = parseFloat(calcRates(s).ops) || 0.500;
    const hr = s.hr || 0;
    const rbi = s.rbi || 0;
    const sb = s.sb || 0;
    const defStat = (playerObj.stats && playerObj.stats.defense) || 50;
    const defBonus = calcBatterDefenseMarketBonus(playerObj, s, 120);

    if (pa < 50) {
      value = 480 + g * 5 + pa * 10 + sb * 45 + defBonus;
      if (g >= 55 && (sb >= 10 || (s.uzr || 0) >= 2.0 || defStat >= 75)) {
        value += (g - 50) * 10;
      }
      if (pa >= 20 && ops < 0.560 && sb < 12 && (s.uzr || 0) < 3.0 && defStat < 75) {
        value *= Math.max(0.62, 1.0 - (0.560 - ops) * 2.0);
      }
    } else {
      const opsScore = Math.max(0, (ops - 0.650) * 19000);
      const paRatio = Math.min(1.35, pa / 443);
      const gRatio = Math.min(1.20, g / 120);
      let workloadMult = paRatio * 0.82 + gRatio * 0.18;
      if (pa < 250 || g < 75) workloadMult *= 0.65;
      else if (pa < 360 || g < 95) workloadMult *= 0.80;
      const countingBonus = hr * 135 + rbi * 38 + sb * 34 + g * 2.5 + pa * 2.2;
      value = (opsScore + countingBonus) * workloadMult;
      if (pa >= 443) {
        value += Math.max(0, g - 120) * 12 + (pa - 443) * 6;
      }
      if (ops < 0.640 && sb < 15 && (s.uzr || 0) < 3.5 && defStat < 75) {
        value *= Math.max(0.58, 1.0 - (0.640 - ops) * 1.8);
      }
      if (playerObj.posKey === "DH" && ops < 0.720) {
        value *= 0.70;
      }

      if (playerObj.posKey === "C" && pa >= 250) value *= 1.16;
      else if ((playerObj.posKey === "SS" || playerObj.posKey === "2B") && pa >= 350) value *= 1.06;

      value += defBonus * 0.62;
    }
  } else {
    const ip = (s.ipOuts || 0) / 3;
    const pr = calcPitcherRates(s);
    const eraVal = parseFloat(pr.era);
    const era = isNaN(eraVal) ? 5.00 : eraVal;
    const wins = s.w || 0;
    const hld = s.hld || 0;
    const sv = s.sv || 0;
    const so = s.so || 0;
    const g = s.g || 0;
    const isStarter = (playerObj.pitcherRole || "SP") === "SP";

    if (isStarter) {
      if (ip < 15 && g < 5) {
        value = 550 + g * 45 + ip * 35;
      } else {
        const eraFactor = Math.max(0.30, (4.20 - era) / 1.80);
        const ipRatio = Math.min(1.40, ip / 143);
        const gRatio = Math.min(1.20, g / 24);
        let workloadMult = ipRatio * 0.72 + gRatio * 0.28;
        if (ip < 100 || g < 16) workloadMult *= 0.68;
        value = (3600 * eraFactor + wins * 310 + so * 10 + g * 40 + ip * 18) * workloadMult;
        if (ip >= 143 && g >= 22) {
          value += (ip - 140) * 24 + (g - 20) * 50;
          if (era < 2.00) {
            value += (2.00 - era) * 3500;
          }
        }
      }
    } else {
      const leveragePoints = hld + sv * 1.25;
      if (g < 15 && ip < 15) {
        value = 550 + g * 45 + ip * 35;
      } else {
        const cpblGScale = playerObj.leagueMode === "CPBL" ? 36 : 48;
        const eraFactor = Math.max(0.40, (3.70 - era) / 1.50);
        let rpWorkloadMult = Math.max(0.60, Math.min(1.36, (g / cpblGScale) * 0.65 + (ip / cpblGScale) * 0.35));
        if (g < Math.round(cpblGScale * 0.66)) rpWorkloadMult *= 0.68;
        value = (950 + leveragePoints * 215 + g * 80 + ip * 52) * eraFactor * rpWorkloadMult;
        if (g >= 50) value += 1500;
        if (g >= 60) value += 1800;
        const rpCeiling = titlesCount > 0 ? 60000 : 48000;
        value = Math.min(value, rpCeiling);
      }
    }
  }

  const hasMvpOrSawamura = seasonTitles.some(t => isSeasonMajorAwardTitleName(t.name));
  value += titlesCount * 1600 + (hasMvpOrSawamura ? 4500 : 0) + Math.min(3, monthlyMvpCount) * 350;
  return Math.max(420, Math.round(value));
}

function getMaxRaiseMultiplier(prevSalary, titlesCount = 0, hasMajorAward = false) {
  if (prevSalary <= 1600) {
    if (hasMajorAward) return { maxMult: 11.5, hardCap: 9500 };
    return titlesCount > 0 ? { maxMult: 10.5, hardCap: 8500 } : { maxMult: 3.4, hardCap: 5500 };
  }
  if (prevSalary < 3500) {
    if (hasMajorAward) return { maxMult: 4.2, hardCap: 13500 };
    return titlesCount > 0 ? { maxMult: 3.6, hardCap: 12000 } : { maxMult: 2.6, hardCap: 9000 };
  }
  if (prevSalary < 6000) {
    if (hasMajorAward) return { maxMult: 2.7, hardCap: 16000 };
    return titlesCount > 0 ? { maxMult: 2.3, hardCap: 13500 } : { maxMult: 1.9, hardCap: 10500 };
  }
  if (prevSalary < 11000) {
    if (hasMajorAward) return { maxMult: 1.75, hardCap: 16500 };
    return titlesCount > 0 ? { maxMult: 1.65, hardCap: 15000 } : { maxMult: 1.55, hardCap: 14000 };
  }
  if (prevSalary < 22000) {
    if (hasMajorAward) return { maxMult: 1.70, hardCap: 32000 };
    return titlesCount > 0 ? { maxMult: 1.55, hardCap: 28000 } : { maxMult: 1.40, hardCap: 25000 };
  }
  if (prevSalary < 30000) {
    if (hasMajorAward) return { maxMult: 1.55, hardCap: 45000 };
    return titlesCount > 0 ? { maxMult: 1.45, hardCap: 40000 } : { maxMult: 1.35, hardCap: 35000 };
  }
  return hasMajorAward ? { maxMult: 1.40, hardCap: 100000 } : { maxMult: 1.30, hardCap: 100000 };
}

function formatFAStatusForMultiYearOffer() {
  if (!player) return "";
  if (player.leagueMode === "MLB") {
    const srvDays = typeof player.mlbServiceDays === "number"
      ? player.mlbServiceDays
      : Math.max(0, ((player.mlbYearsCount || 1) - 1) * 172);
    const srvY = Math.floor(srvDays / 172);
    const srvD = srvDays % 172;
    let minorFaText = "";
    if (player.mlbRosterStatus === "MINORS" && srvY < 3) {
      const remMinorYrs = Math.max(0, 7 - (player.mlbYearsCount || 1));
      minorFaText = remMinorYrs === 0 ? "\n・マイナーFA：資格あり" : `\n・マイナーFAまで：あと${remMinorYrs}年`;
    }
    if ((player.mlbUnder25Rule || !player.mlbIsVeteranFA) && srvY < 6) {
      const remDays = Math.max(0, 6 * 172 - srvDays);
      const remY = Math.floor(remDays / 172);
      const remD = remDays % 172;
      return `・MLB FAまで：あと${remY}年${remD}日（最短${Math.ceil(remDays / 172)}年）${minorFaText}`;
    }
    return `・MLB FA：取得済（ST ${srvY}年${srvD}日）${minorFaText}`;
  }

  if (player.leagueMode === "KBO") {
    if (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "KBO")) {
      return "・KBO外国人枠（単年・複数年契約／FA権対象外）";
    }
    const curKboYrs = player.kboYearsCount || 1;
    const kboFaSt = typeof getAsianFaStatus === "function"
      ? getAsianFaStatus(player, typeof amateur !== "undefined" ? amateur : null, "KBO")
      : { isReacquireMode: false, remainYears: Math.max(0, (Boolean(player.isFourYearCollegeGrad) ? 7 : 8) - curKboYrs), isEligible: false };
    const remKboPost = Math.max(0, 7 - curKboYrs);
    const kboFaLine = kboFaSt.isEligible
      ? "取得済"
      : (kboFaSt.isReacquireMode ? `再取得まであと${kboFaSt.remainYears}年` : `あと${kboFaSt.remainYears}年`);
    return `・KBO FA資格：${kboFaLine}\n・MLBポスティング：${remKboPost === 0 ? "資格あり" : `あと${remKboPost}年`}`;
  }
  if (player.leagueMode === "CPBL") {
    if (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "CPBL")) {
      return "・CPBL外国人枠（単年・複数年契約／FA権対象外）";
    }
    const curCpblYrs = player.cpblServiceYears || 0;
    const cpblFaSt = typeof getAsianFaStatus === "function"
      ? getAsianFaStatus(player, typeof amateur !== "undefined" ? amateur : null, "CPBL")
      : { isReacquireMode: false, remainYears: Math.max(0, (Boolean(player.isFourYearCollegeGrad) ? 8 : 9) - curCpblYrs), isEligible: false };
    const remCpblPost = Math.max(0, 3 - curCpblYrs);
    const cpblFaLine = cpblFaSt.isEligible
      ? "取得済"
      : (cpblFaSt.isReacquireMode ? `再取得まであと${cpblFaSt.remainYears}年` : `あと${cpblFaSt.remainYears}年`);
    return `・CPBL FA資格：${cpblFaLine}\n・旅外球員資格：${remCpblPost === 0 ? "取得済" : `あと${remCpblPost}年`}`;
  }

  const reqDom = player.faRequirementDays || 1160;
  const curDom = player.faTotalDays || 0;
  const hasDom = Boolean(player.hasDomesticFA) || curDom >= reqDom;
  const domLabel = reqDom === 580 ? "国内FA(再)" : "国内FA";
  let domText = "取得済";
  if (!hasDom) {
    const remDom = Math.max(0, reqDom - curDom);
    domText = `あと${Math.floor(remDom / 145)}年${remDom % 145}日（最短${Math.ceil(remDom / 145)}年）`;
  }

  let ovText = "未取得";
  {
    const reqOv = reqDom === 580 ? 580 : 1305;
    const curOv = typeof getOverseasFaDays === "function"
      ? getOverseasFaDays()
      : (player.overseasFaDays ?? curDom);
    if (curOv >= reqOv) {
      ovText = "取得済";
    } else {
      const remOv = Math.max(0, reqOv - curOv);
      ovText = `あと${Math.floor(remOv / 145)}年${remOv % 145}日（最短${Math.ceil(remOv / 145)}年）`;
    }
  }

  return `・${domLabel}：${domText}\n・海外FA：${ovText}`;
}

function getNPBConsistencyMarketMultiplier(playerObj, currentMarketBase, currentTitles = []) {
  const curTitles = Array.isArray(currentTitles) ? currentTitles.filter(t => t && !isMonthlyMvpTitleName(t.name)) : [];
  const curTitlesCount = curTitles.length;
  const curHasMajor = curTitles.some(t => isSeasonMajorAwardTitleName(t.name));
  const curIsStrong = currentMarketBase >= 11000 || curTitlesCount > 0;
  const curIsReg = currentMarketBase >= 6500;

  let strongStreak = curIsStrong ? 1 : 0;
  let regStreak = curIsReg ? 1 : 0;
  let titleYearsRecent = curTitlesCount > 0 ? 1 : 0;
  let mvpYearsRecent = curHasMajor ? 1 : 0;

  const historyArr = Array.isArray(playerObj && playerObj.history) ? playerObj.history : [];
  const curYear = playerObj ? playerObj.calendarYear : null;
  let pastChecked = 0;
  let streakAlive = curIsStrong;
  let regStreakAlive = curIsReg;

  for (let i = historyArr.length - 1; i >= 0 && pastChecked < 6; i--) {
    const h = historyArr[i];
    if (!h) continue;
    // 今年度分がすでにhistoryにpush済みなら重複カウントを避けるためスキップ
    if (curYear !== null && h.year === curYear && pastChecked === 0 && i === historyArr.length - 1) {
      continue;
    }
    if (h.leagueMode && h.leagueMode !== "NPB") continue;
    pastChecked++;

    const hTitles = (Array.isArray(h.titles) ? h.titles : []).filter(t => t && !isMonthlyMvpTitleName(t.name));
    const hHasTitle = hTitles.length > 0;
    const hHasMajor = hTitles.some(t => isSeasonMajorAwardTitleName(t.name));
    const hMv = evaluateSingleSeasonMarketValue(
      { ...playerObj, stats: h.statsSnapshot || playerObj.stats },
      h.stats1 || {},
      hTitles
    );
    const hIsStrong = hMv >= 11000 || hHasTitle;
    const hIsReg = hMv >= 6500;

    if (streakAlive) {
      if (hIsStrong) strongStreak++;
      else streakAlive = false;
    }
    if (regStreakAlive) {
      if (hIsReg) regStreak++;
      else regStreakAlive = false;
    }
    if (pastChecked <= 4) {
      if (hHasTitle) titleYearsRecent = Math.min(5, titleYearsRecent + 1);
      if (hHasMajor) mvpYearsRecent = Math.min(5, mvpYearsRecent + 1);
    }
  }

  let mult = 1.0;
  if (strongStreak === 2) mult += 0.06;
  else if (strongStreak === 3) mult += 0.13;
  else if (strongStreak === 4) mult += 0.20;
  else if (strongStreak >= 5) mult += Math.min(0.30, 0.25 + (strongStreak - 5) * 0.025);
  else if (regStreak >= 3) {
    mult += regStreak >= 5 ? 0.08 : 0.04;
  }

  if (curTitlesCount > 0 && titleYearsRecent >= 2) {
    const tBonuses = [0, 0, 0.06, 0.13, 0.20, 0.26];
    mult += tBonuses[Math.min(5, titleYearsRecent)];
  }
  if (curHasMajor && mvpYearsRecent >= 2) {
    const mBonuses = [0, 0, 0.10, 0.18, 0.25, 0.28];
    mult += mBonuses[Math.min(5, mvpYearsRecent)];
  }
  return mult;
}

/**
 * プロ1〜4年目のローカル選手（NPB/KBO/CPBL）について、
 * 1軍での出場実績・成績・WARに応じた段階評価（控え/準レギュラー/レギュラー）と
 * 昇給下限・適正市場評価レンジを算出する。
 */
function evaluateEarlyProSalaryPlan(playerObj, seasonStats1, options = {}) {
  const empty = {
    tier: "NONE",
    isSevereSlump: false,
    score: 0,
    minMarketFloor: 0,
    salaryFloor: 0,
    salaryCapAllow: 0
  };
  if (!playerObj || playerObj.isIkusei) return empty;
  const proYr = playerObj.proYear || 1;
  if (proYr > 4) return empty;

  const {
    prevSalary = 1000,
    w0 = 0,
    titlesCount = 0,
    hasMajorAward = false,
    isKBO = false,
    isCPBL = false,
    isAnyForeign = false
  } = options;
  if (isAnyForeign) return empty;

  const s = seasonStats1 || {};
  const isP = Boolean(playerObj.isPitcher);
  const scale = isKBO ? 0.65 : (isCPBL ? 0.35 : 1.0);
  const roundSal = (val) => {
    const v = Math.max(0, val);
    const u = v < 1000 ? 50 : 100;
    return Math.round(v / u) * u;
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  let tier = "NONE";
  let isSevereSlump = false;
  let regIdx = 0;
  let semiScore = 0;
  let benchScore = 0;

  if (!isP) {
    const g = s.g || 0;
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const rates = calcRates(s);
    const ops = parseFloat(rates.ops) || 0;
    const hr = s.hr || 0;
    const rbi = s.rbi || 0;
    const sb = s.sb || 0;
    const uzr = s.uzr || 0;
    const defStat = (playerObj.stats && playerObj.stats.defense) || 50;
    const regPA = isKBO ? 446 : (isCPBL ? 372 : 443);

    isSevereSlump = w0 <= -0.35
      || (pa >= 60 && ops < 0.560 && sb < 12 && uzr < 3.0)
      || (pa >= 150 && ops < 0.605 && w0 < 0.15 && uzr < 4.0)
      || (g >= 20 && pa >= 30 && ops < 0.540 && sb < 8 && uzr < 2.0);

    if (!isSevereSlump) {
      const hasRegVolume = g >= 100 || pa >= regPA || w0 >= 1.8;
      const hasRegQuality = w0 >= 0.70 || ops >= 0.680 || (pa >= regPA && ops >= 0.650)
        || (g >= 100 && (sb >= 20 || uzr >= 4.0) && ops >= 0.620) || titlesCount > 0;
      const hasSemiVolume = g >= 50 || pa >= 150 || w0 >= 0.5;
      const hasSemiQuality = w0 >= 0.15 || ops >= 0.650
        || (sb >= 12 && ops >= 0.590) || (uzr >= 2.5 && ops >= 0.590);
      const hasBenchVolume = g >= 20 && g < 50;
      const hasBenchQuality = w0 >= 0.05 || (pa >= 30 && ops >= 0.660)
        || sb >= 6 || uzr >= 1.5 || (g >= 25 && defStat >= 68 && ops >= 0.580);

      if (hasRegVolume && hasRegQuality) {
        tier = "REGULAR";
        const warPart = Math.max(0, Math.min(1.35, (w0 - 0.8) / 3.2));
        const opsPart = Math.max(0, Math.min(1.20, (ops - 0.680) / 0.220));
        const paPart = clamp01((pa - 300) / Math.max(120, regPA - 240));
        const countPart = Math.max(0, Math.min(1.10, (hr * 0.025) + (rbi * 0.006) + (sb * 0.012) + Math.max(0, uzr) * 0.03));
        const titleBoost = (hasMajorAward ? 0.45 : 0) + Math.min(0.45, titlesCount * 0.22);
        regIdx = warPart * 0.45 + opsPart * 0.25 + paPart * 0.15 + countPart * 0.15 + titleBoost;
      } else if (hasSemiVolume && hasSemiQuality) {
        tier = "SEMI_REGULAR";
        const paPart = clamp01((pa - 120) / 220);
        const gPart = clamp01((g - 45) / 55);
        const opsPart = clamp01((ops - 0.630) / 0.210);
        const warPart = clamp01((w0 - 0.2) / 1.6);
        const utilBonus = (sb >= 15 ? 0.12 : 0) + (uzr >= 3.0 ? 0.12 : 0) + (hr >= 8 ? 0.12 : 0);
        semiScore = clamp01(warPart * 0.40 + opsPart * 0.25 + Math.max(paPart, gPart) * 0.25 + utilBonus);
      } else if (hasBenchVolume && hasBenchQuality) {
        tier = "BENCH";
        const gPart = clamp01((g - 20) / 29);
        const paPart = clamp01((pa - 25) / 115);
        const opsPart = clamp01((ops - 0.600) / 0.200);
        const warPart = clamp01((w0 - 0.05) / 0.44);
        const utilBonus = (sb >= 6 ? 0.12 : 0) + (uzr >= 1.5 ? 0.12 : 0);
        benchScore = clamp01(warPart * 0.35 + opsPart * 0.25 + Math.max(gPart, paPart) * 0.30 + utilBonus);
      }
    }
  } else {
    const g = s.g || 0;
    const gs = s.gs || 0;
    const ip = (s.ipOuts || 0) / 3;
    const eraVal = parseFloat(calcPitcherRates(s).era);
    const era = isNaN(eraVal) ? 5.50 : eraVal;
    const w = s.w || 0;
    const hld = s.hld || 0;
    const sv = s.sv || 0;
    const so = s.so || 0;
    const regIP = isKBO ? 144 : (isCPBL ? 120 : 143);
    const isStarter = gs >= g * 0.4;

    isSevereSlump = w0 <= -0.35
      || (ip >= 20 && era >= 4.90 && hld < 10 && sv < 8)
      || (ip >= 45 && era >= 4.55 && w0 < 0.15 && hld < 12 && sv < 10)
      || (g >= 10 && ip >= 10 && era >= 5.20 && w0 < 0.05);

    if (!isSevereSlump) {
      const hasRegVolume = g >= 40 || ip >= 100 || ip >= regIP || w0 >= 1.8;
      const hasRegQuality = w0 >= 0.70 || era <= 3.90
        || (sv >= 15 && era <= 4.10) || (hld >= 20 && era <= 4.10) || titlesCount > 0;
      const hasSemiVolume = g >= 20 || ip >= 45 || w0 >= 0.5;
      const hasSemiQuality = w0 >= 0.15 || era <= 4.10 || ((hld + sv) >= 8 && era <= 4.35);
      const hasBenchVolume = g >= 10 && g < 20;
      const hasBenchQuality = w0 >= 0.05 || (ip >= 10 && era <= 4.10)
        || ((hld + sv) >= 3 && era <= 4.30) || (w >= 2 && era <= 4.30);

      if (hasRegVolume && hasRegQuality) {
        tier = "REGULAR";
        const warPart = Math.max(0, Math.min(1.35, (w0 - 0.8) / 3.2));
        const eraPart = Math.max(0, Math.min(1.20, (3.80 - era) / 1.80));
        const volPart = isStarter
          ? clamp01((ip - 85) / Math.max(55, regIP - 75))
          : clamp01((g - 35) / 25);
        const impactPart = Math.max(0, Math.min(1.10, (w * 0.05) + (sv * 0.025) + (hld * 0.022) + (so * 0.002)));
        const titleBoost = (hasMajorAward ? 0.45 : 0) + Math.min(0.45, titlesCount * 0.22);
        regIdx = warPart * 0.45 + eraPart * 0.25 + volPart * 0.15 + impactPart * 0.15 + titleBoost;
      } else if (hasSemiVolume && hasSemiQuality) {
        tier = "SEMI_REGULAR";
        const ipPart = clamp01((ip - 35) / 65);
        const gPart = clamp01((g - 18) / 22);
        const eraPart = clamp01((4.10 - era) / 1.90);
        const warPart = clamp01((w0 - 0.2) / 1.6);
        const roleBonus = ((hld + sv) >= 12 ? 0.14 : ((hld + sv) >= 6 ? 0.07 : 0)) + (w >= 5 ? 0.10 : 0);
        semiScore = clamp01(warPart * 0.40 + eraPart * 0.28 + Math.max(ipPart, gPart) * 0.22 + roleBonus);
      } else if (hasBenchVolume && hasBenchQuality) {
        tier = "BENCH";
        const gPart = clamp01((g - 10) / 9);
        const ipPart = clamp01((ip - 10) / 34);
        const eraPart = clamp01((4.20 - era) / 2.00);
        const warPart = clamp01((w0 - 0.05) / 0.44);
        const roleBonus = ((hld + sv) >= 3 ? 0.12 : 0) + (w >= 2 ? 0.10 : 0);
        benchScore = clamp01(warPart * 0.35 + eraPart * 0.25 + Math.max(gPart, ipPart) * 0.30 + roleBonus);
      }
    }
  }

  if (tier === "REGULAR") {
    let baseTarget = 3000 + Math.round(Math.min(1.0, regIdx) * 3200);
    if (regIdx > 1.0) {
      baseTarget += Math.round((regIdx - 1.0) * 7500);
    }
    if (hasMajorAward || (titlesCount >= 2 && w0 >= 3.5)) {
      baseTarget = Math.max(baseTarget, 9000);
    } else if (titlesCount >= 1 && w0 >= 2.8) {
      baseTarget = Math.max(baseTarget, 6500);
    }
    const minRaise = 1200 + Math.round(Math.min(1.2, regIdx) * 1800);
    const capCeiling = Math.max(6000, Math.round(baseTarget * 1.35));

    const scaledTarget = roundSal(baseTarget * scale);
    const scaledMinRaise = roundSal(minRaise * scale);
    const scaledCapCeil = roundSal(capCeiling * scale);
    const minMarketFloor = roundSal(Math.max(scaledTarget, baseTarget * 1.12 * scale));
    const salaryFloor = prevSalary < scaledCapCeil
      ? Math.min(scaledCapCeil, Math.max(scaledTarget, prevSalary + scaledMinRaise))
      : 0;
    return {
      tier,
      isSevereSlump,
      score: regIdx,
      minMarketFloor,
      salaryFloor,
      salaryCapAllow: Math.max(salaryFloor, scaledCapCeil)
    };
  }

  if (tier === "SEMI_REGULAR") {
    const extraGood = (w0 >= 1.3 ? Math.round((w0 - 1.2) * 500) : 0) + (semiScore >= 0.78 ? 300 : 0);
    const baseTarget = 1500 + Math.round(semiScore * 1300) + extraGood;
    const minRaise = 400 + Math.round(semiScore * 800);
    const capCeiling = 2800 + extraGood + 400;

    const scaledTarget = roundSal(baseTarget * scale);
    const scaledMinRaise = roundSal(minRaise * scale);
    const scaledCapCeil = roundSal(capCeiling * scale);
    const minMarketFloor = roundSal(Math.max(scaledTarget, baseTarget * 1.08 * scale));
    const salaryFloor = prevSalary < scaledCapCeil
      ? Math.min(scaledCapCeil, Math.max(scaledTarget, prevSalary + scaledMinRaise))
      : 0;
    return {
      tier,
      isSevereSlump,
      score: semiScore,
      minMarketFloor,
      salaryFloor,
      salaryCapAllow: Math.max(salaryFloor, scaledCapCeil)
    };
  }

  if (tier === "BENCH") {
    const minRaise = 150 + Math.round(benchScore * 250);
    const capCeiling = 2100;
    const scaledMinRaise = roundSal(minRaise * scale);
    const scaledCapCeil = roundSal(capCeiling * scale);
    const salaryFloor = prevSalary < scaledCapCeil
      ? roundSal(Math.min(scaledCapCeil, prevSalary + scaledMinRaise))
      : 0;
    return {
      tier,
      isSevereSlump,
      score: benchScore,
      minMarketFloor: salaryFloor,
      salaryFloor,
      salaryCapAllow: Math.max(salaryFloor, scaledCapCeil)
    };
  }

  return {
    ...empty,
    isSevereSlump
  };
}

function calculateNPBContractRenewal(playerObj, seasonStats1, titles = [], options = {}) {
  const prevSalary = playerObj.salary || 1000;
  const justExpiredMultiYear = Boolean(options.justExpiredMultiYear);
  // 生涯最高年俸を記録（大幅減俸後のV字回復査定に使用）
  playerObj.careerPeakSalary = Math.max(playerObj.careerPeakSalary || 0, prevSalary);
  const teamName = getTeamInfo(playerObj.teamKey).name;
  const finance = getTeamFinanceProfile(teamName);
  const seasonTitles = Array.isArray(titles) ? titles.filter(t => t && !isMonthlyMvpTitleName(t.name)) : [];
  const titlesCount = seasonTitles.length;
  const hasMajorAward = seasonTitles.some(t => isSeasonMajorAwardTitleName(t.name));
  const isOutstandingSeason = hasMajorAward || titlesCount >= 2;

  const targetLgR = playerObj.leagueMode || "NPB";
  const w0 = typeof getSeasonTotalWAR === "function"
    ? getSeasonTotalWAR(playerObj, playerObj.calendarYear || null, targetLgR, seasonStats1)
    : 0;
  const wWAR = typeof getWeightedRecentWAR === "function"
    ? getWeightedRecentWAR(playerObj, targetLgR, seasonStats1, titles)
    : w0;
  const effWAR = Math.max(0, wWAR);
  const proYrR = playerObj.proYear || 1;

  const baseMarketValue = evaluateSingleSeasonMarketValue(playerObj, seasonStats1, titles);
  const consistencyMult = getNPBConsistencyMarketMultiplier(playerObj, baseMarketValue, titles);
  const isKBO = playerObj.leagueMode === "KBO";
  const isCPBL = playerObj.leagueMode === "CPBL";
  const isNpbForeign = playerObj.leagueMode === "NPB" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(playerObj, "NPB");
  const isKboForeign = isKBO && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(playerObj, "KBO"));
  const isCpblForeign = isCPBL && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(playerObj, "CPBL"));
  const isAnyForeignRenewal = isNpbForeign || isKboForeign || isCpblForeign;
  const earlyPlan = evaluateEarlyProSalaryPlan(playerObj, seasonStats1, {
    prevSalary,
    w0,
    titlesCount,
    hasMajorAward,
    isKBO,
    isCPBL,
    isAnyForeign: isAnyForeignRenewal
  });
  const kboCap = isKboForeign ? getKboSalaryCap({ ...playerObj, kboYearsCount: Math.max(2, (playerObj.kboYearsCount || 1) + 1) }) : 100000;
  const kboLocalScale = (titlesCount > 0 || hasMajorAward) ? 0.80 : 0.68;
  const cpblLocalScale = (titlesCount > 0 || hasMajorAward) ? 0.52 : 0.42;
  const leagueSalScale = isKboForeign ? 0.78 : (isKBO ? kboLocalScale : (isCpblForeign ? 0.50 : (isCPBL ? cpblLocalScale : 1.0)));
  const kboLocalCap = isOutstandingSeason ? 40000 : 35000;
  const cpblLocalCap = isOutstandingSeason ? 7500 : 6500;
  const npbLocalSoftCap = isOutstandingSeason ? 100000 : Math.min(finance.maxCap, 70000);
  const leagueMaxCap = isKboForeign ? kboCap : (isKBO ? kboLocalCap : (isCpblForeign ? 11000 : (isCPBL ? cpblLocalCap : (isNpbForeign ? 120000 : npbLocalSoftCap))));
  const leagueMinFloor = isNpbForeign ? 420 : (isKboForeign ? 1500 : (isCpblForeign ? 800 : (isKBO ? 330 : (isCPBL ? 280 : 420))));
  let npbClubEvalMod = 1.0;
  if (playerObj.leagueMode === "NPB") {
    const tIdent = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(playerObj.teamKey) : null;
    if (tIdent) {
      if ((tIdent.faAggression || 1.0) >= 1.20 || finance.budgetFactor >= 1.06) {
        npbClubEvalMod = 1.08 + Math.random() * 0.04; // 資金力球団: 1.08〜1.12倍
      } else if ((tIdent.faAggression || 1.0) <= 0.85 || finance.budgetFactor <= 0.94) {
        npbClubEvalMod = 0.88 + Math.random() * 0.06; // 堅実・育成球団: 0.88〜0.94倍
      }
    }
    if ((playerObj.lastTeamRank || 3) >= 4) {
      npbClubEvalMod *= 0.95; // 前年Bクラス時の渋め査定
    }
  }

  let warMarketValue = 0;
  if (isNpbForeign) {
    // NPB外国人: 1WARあたり 9,000〜12,000万円（上限10〜12億）
    const unitPerWar = 9000 + Math.min(3000, Math.round(effWAR * 450));
    warMarketValue = Math.min(120000, effWAR * unitPerWar);
  } else if (isKboForeign) {
    // KBO外国人・アジア枠: 1WARあたり 5,000〜7,000万円（kboCap準拠）
    const unitPerWar = 5000 + Math.min(2000, Math.round(effWAR * 350));
    warMarketValue = Math.min(kboCap, effWAR * unitPerWar);
  } else if (isCpblForeign) {
    // CPBL洋將枠: 1WARあたり 2,000〜3,500万円（上限1.1億）
    const unitPerWar = 2000 + Math.min(1500, Math.round(effWAR * 300));
    warMarketValue = Math.min(11000, effWAR * unitPerWar);
  } else if (isKBO) {
    // KBOローカル: 若手(1-3年)は活躍段階に応じて評価 / 主力(4年目+) 3,500〜5,000万
    const unitPerWar = (proYrR <= 3 && earlyPlan.tier !== "REGULAR")
      ? (earlyPlan.tier === "SEMI_REGULAR"
        ? (1800 + Math.min(1200, Math.round(effWAR * 240)))
        : (1000 + Math.min(1200, Math.round(effWAR * 220))))
      : (3500 + Math.min(1500, Math.round(effWAR * 260)));
    warMarketValue = Math.min(kboLocalCap, Math.max(leagueMinFloor, effWAR * unitPerWar));
  } else if (isCPBL) {
    // CPBLローカル: 若手(1-3年)は活躍段階に応じて評価 / 主力(4年目+) 850〜1,200万
    const unitPerWar = (proYrR <= 3 && earlyPlan.tier !== "REGULAR")
      ? (earlyPlan.tier === "SEMI_REGULAR"
        ? (650 + Math.min(300, Math.round(effWAR * 60)))
        : (450 + Math.min(250, Math.round(effWAR * 50))))
      : (850 + Math.min(350, Math.round(effWAR * 70)));
    warMarketValue = Math.min(cpblLocalCap, Math.max(leagueMinFloor, effWAR * unitPerWar));
  } else {
    // NPBローカル: 若手(1-3年)は活躍段階に応じて評価 / 主力(4年目+)・レギュラー級 5,000〜8,000万
    let unitPerWar;
    if (earlyPlan.tier === "REGULAR") {
      unitPerWar = 5000 + Math.min(2500, Math.round(effWAR * 380));
    } else if (earlyPlan.tier === "SEMI_REGULAR") {
      unitPerWar = 2800 + Math.min(1600, Math.round(effWAR * 340));
    } else if (proYrR <= 3) {
      unitPerWar = 1800 + Math.min(1700, Math.round(effWAR * 320));
    } else {
      unitPerWar = 6000 + Math.min(2000, Math.round(effWAR * 350));
    }
    warMarketValue = Math.min(isOutstandingSeason ? 100000 : 70000, Math.max(leagueMinFloor, effWAR * unitPerWar));
  }

  const legacyMarketValue = baseMarketValue * consistencyMult * finance.budgetFactor * npbClubEvalMod * leagueSalScale;
  let marketValue = Math.round(warMarketValue * 0.62 + legacyMarketValue * 0.38);
  if (earlyPlan.minMarketFloor > 0) {
    marketValue = Math.max(marketValue, earlyPlan.minMarketFloor);
  }
  let marketWeight = marketValue >= prevSalary
    ? (prevSalary < 3000 ? 0.34 : (prevSalary < 10000 ? 0.38 : (prevSalary < 20000 ? 0.44 : 0.45)))
    : (prevSalary < 3000 ? 0.75 : (prevSalary < 10000 ? 0.60 : 0.50));
  if (marketValue >= prevSalary) {
    if (consistencyMult >= 1.06) marketWeight = Math.min(0.55, marketWeight + 0.06);
    if (hasMajorAward) marketWeight = Math.max(marketWeight, 0.50);
    else if (titlesCount >= 2) marketWeight = Math.max(marketWeight, 0.46);
    else if (titlesCount >= 1) marketWeight = Math.max(marketWeight, 0.42);
    else if (prevSalary <= 2000 && marketValue >= prevSalary * 4.5) {
      marketWeight = Math.max(marketWeight, 0.44);
    } else if (prevSalary < 11000 && marketValue >= prevSalary * 2.8) {
      marketWeight = Math.max(marketWeight, 0.41);
    }
    if (earlyPlan.tier === "REGULAR") {
      marketWeight = Math.max(marketWeight, (hasMajorAward || titlesCount >= 1 || w0 >= 3.5) ? 0.68 : 0.56);
    } else if (earlyPlan.tier === "SEMI_REGULAR") {
      marketWeight = Math.max(marketWeight, 0.48);
    } else if (earlyPlan.tier === "BENCH") {
      marketWeight = Math.max(marketWeight, 0.42);
    }
  }
  const vetPedR = getTopLeagueVeteranPedigree(playerObj);
  const vetRankTierR = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(playerObj).tier : "C";
  const curAgeR = playerObj.age || 22;
  const c1VetR = seasonStats1 || {};
  const car1VetR = playerObj.career1 || {};
  const hasVetCareerTrackR = prevSalary >= 5000
    || ["SS", "S", "A", "B"].includes(vetRankTierR)
    || (playerObj.isPitcher
      ? ((car1VetR.g || 0) >= 150 || (car1VetR.ipOuts || 0) >= 1200)
      : ((car1VetR.g || 0) >= 500 || (car1VetR.h || 0) >= 450));
  const isEstablishedVetR = !isAnyForeignRenewal && curAgeR >= 33 && hasVetCareerTrackR;
  let isVetMainstayActiveR = false;
  let isVetPartialActiveR = false;
  if (isEstablishedVetR) {
    if (playerObj.isPitcher) {
      const ipVetR = (c1VetR.ipOuts || 0) / 3;
      const gVetR = c1VetR.g || 0;
      const eraVetR = parseFloat(calcPitcherRates(c1VetR).era);
      const isSpVetR = (playerObj.pitcherRole || "SP") === "SP";
      isVetMainstayActiveR = isSpVetR
        ? ((ipVetR >= 95 || gVetR >= 16) && (isNaN(eraVetR) || eraVetR <= 4.10))
        : (gVetR >= 35 && (isNaN(eraVetR) || eraVetR <= 3.85));
      isVetPartialActiveR = !isVetMainstayActiveR && (isSpVetR ? (ipVetR >= 50 || gVetR >= 10) : (gVetR >= 20 || ipVetR >= 22));
    } else {
      const gVetR = c1VetR.g || 0;
      const paVetR = (c1VetR.ab || 0) + (c1VetR.bb || 0) + (c1VetR.hbp || 0) + (c1VetR.sf || 0);
      const opsVetR = parseFloat(calcRates(c1VetR).ops) || 0;
      const hasDefVetValR = playerObj.posKey === "C" || (playerObj.stats?.defense || 0) >= 68 || (c1VetR.uzr || 0) >= 2.0;
      isVetMainstayActiveR = (gVetR >= 80 || paVetR >= 280) && (opsVetR >= 0.650 || hasDefVetValR);
      isVetPartialActiveR = !isVetMainstayActiveR && (gVetR >= 45 || paVetR >= 130);
    }
  }
  const vetHighHoldActiveR = isEstablishedVetR && isVetMainstayActiveR && !(justExpiredMultiYear && marketValue < prevSalary * 0.55);

  // 球界格（SS/S/A）が高い選手、または1軍稼働中の実績ベテランは単年の成績低下で急落しにくい「高止まりクッション」を持たせる
  // ただし複数年契約満了時に1軍稼働を失っている場合はクッションを外して現実の「崖」を発生させる
  if (marketValue < prevSalary && (!(justExpiredMultiYear && !isVetMainstayActiveR && marketValue < prevSalary * 0.72) || (vetPedR.isTopLeagueLegendTier && curAgeR <= 38))) {
    let cushion = 1.0;
    if (vetRankTierR === "SS") cushion = 0.56;
    else if (vetRankTierR === "S") cushion = 0.68;
    else if (vetRankTierR === "A") cushion = 0.82;
    if (vetHighHoldActiveR) {
      cushion = Math.min(cushion, (vetRankTierR === "SS" || vetRankTierR === "S") ? 0.30 : 0.42);
    } else if (isEstablishedVetR && isVetPartialActiveR && !justExpiredMultiYear) {
      cushion = Math.min(cushion, 0.68);
    }
    if (vetPedR.hasEliteTopLeaguePedigree && curAgeR <= 38) {
      cushion = Math.min(cushion, vetPedR.isTopLeagueLegendTier ? 0.55 : 0.70);
    }
    marketWeight *= cushion;
  }
  let rawProposed = Math.round(prevSalary * (1 - marketWeight) + marketValue * marketWeight);
  if (earlyPlan.salaryFloor > 0 && !(justExpiredMultiYear && marketValue < prevSalary * 0.72)) {
    rawProposed = Math.max(rawProposed, earlyPlan.salaryFloor);
  }

  if (rawProposed > prevSalary) {
    const { maxMult, hardCap } = getMaxRaiseMultiplier(prevSalary, titlesCount, hasMajorAward);
    let cappedByMult = Math.round(prevSalary * maxMult);
    let effectiveHardCap = hardCap;
    if (earlyPlan.salaryCapAllow > 0) {
      cappedByMult = Math.max(cappedByMult, earlyPlan.salaryCapAllow);
      effectiveHardCap = Math.max(effectiveHardCap, earlyPlan.salaryCapAllow);
    }

    // NPBローカル：3,000万未満ブレイク時 +150%〜+300% / 1億突破後単年 +15%〜+65%
    if (!isKBO && !isCPBL && !isNpbForeign) {
      if (prevSalary < 3000 && (w0 >= 2.5 || marketValue >= prevSalary * 2.5)) {
        const breakMult = w0 >= 4.0 ? 4.0 : (w0 >= 3.0 ? 3.3 : 2.5);
        cappedByMult = Math.max(cappedByMult, Math.round(prevSalary * breakMult));
        effectiveHardCap = Math.max(effectiveHardCap, Math.round(prevSalary * 4.0));
      } else if (prevSalary >= 10000) {
        const post100mMax = (w0 >= 4.5 || isOutstandingSeason) ? 1.65 : (w0 >= 3.0 ? 1.40 : 1.15);
        cappedByMult = Math.min(cappedByMult, Math.round(prevSalary * post100mMax));
      }
    }

    // 過去最高年俸からダウンしていた選手が復活活躍した場合、最高年俸の85%までは回復を許容
    const peakRestoreCeiling = Math.round((playerObj.careerPeakSalary || 0) * 0.85);
    if (peakRestoreCeiling > prevSalary && marketValue >= peakRestoreCeiling) {
      cappedByMult = Math.max(cappedByMult, peakRestoreCeiling);
      effectiveHardCap = Math.max(effectiveHardCap, peakRestoreCeiling);
    }

    if (isNpbForeign) {
      // NPB外国人枠：タイトル級・主力は2〜5億円（超トップ級は5〜12億円）まで単年でも大幅ジャンプを許容
      const isNpbStarF = hasMajorAward || titlesCount >= 1 || w0 >= 3.5 || (!playerObj.isPitcher
        ? ((parseFloat(calcRates(seasonStats1 || {}).ops) || 0) >= 0.850 || (seasonStats1?.hr || 0) >= 25)
        : ((parseFloat(calcPitcherRates(seasonStats1 || {}).era) || 9.9) <= 2.50 || (seasonStats1?.sv || 0) >= 30));
      if (isNpbStarF) {
        const starFloor = (hasMajorAward || titlesCount >= 2 || w0 >= 5.0) ? 50000 : 20000;
        const starCeil = (hasMajorAward || titlesCount >= 2 || w0 >= 6.0) ? 120000 : 55000;
        rawProposed = Math.max(rawProposed, Math.min(starCeil, Math.max(starFloor, Math.round(marketValue / 100) * 100)));
        cappedByMult = Math.max(cappedByMult, starCeil);
        effectiveHardCap = Math.max(effectiveHardCap, starCeil);
      }
    }

    if (isKBO && !isKboForeign && prevSalary <= 500 && marketValue >= prevSalary * 2.5) {
      // KBOローカル：新人最低年俸330万円からのブレイク時は +150%〜+300% の大幅昇給を許可
      cappedByMult = Math.max(cappedByMult, Math.round(prevSalary * 4.0));
      effectiveHardCap = Math.max(effectiveHardCap, 1600);
    } else if (isCPBL && !isCpblForeign && prevSalary <= 600 && marketValue >= prevSalary * 2.0) {
      // CPBLローカル：最低年俸400万円からのブレイク時は +120%〜+200% の昇給を許可
      cappedByMult = Math.max(cappedByMult, Math.round(prevSalary * 3.0));
      effectiveHardCap = Math.max(effectiveHardCap, 1400);
    }

    rawProposed = Math.min(rawProposed, cappedByMult, effectiveHardCap);

    const effectiveTeamCap = isKboForeign
      ? kboCap
      : (isKBO
        ? kboLocalCap
        : (isCpblForeign
          ? (isOutstandingSeason ? 11000 : leagueMaxCap)
          : (isCPBL ? cpblLocalCap : (isNpbForeign ? 120000 : (isOutstandingSeason ? 100000 : Math.min(finance.maxCap, 70000))))));
    rawProposed = Math.min(rawProposed, effectiveTeamCap);
  }
  if (isCpblForeign && rawProposed < 3500) {
    const isCpblMain = !playerObj.isPitcher
      ? ((parseFloat(calcRates(seasonStats1 || {}).ops) || 0) >= 0.800 && (seasonStats1?.g || 0) >= 75)
      : ((parseFloat(calcPitcherRates(seasonStats1 || {}).era) || 9.9) <= 3.30 && (seasonStats1?.ipOuts || 0) >= 270);
    if (isCpblMain) rawProposed = Math.max(rawProposed, hasMajorAward || titlesCount >= 1 ? 8000 : 3500);
  }

  const isKboLeague = playerObj.leagueMode === "KBO";
  const isCpblLeague = playerObj.leagueMode === "CPBL";
  // 減額制限の3リーグ厳密分離：
  // - NPBローカル（協約第92条）：1億円超は最大40%減かつ7,500万円逆転防止下限、1億円以下は最大25%減
  // - KBOローカル：法定40%/25%キャップなし、最大45%減（0.55）まで減額可能
  // - CPBLローカル（CPBL規約）：最大30%減（0.70）厳守
  // - 外国人枠（NPB/KBO/CPBL）：減額制限対象外
  const limitRate = isAnyForeignRenewal
    ? 0
    : (isKboLeague ? 0.55 : (isCpblLeague ? 0.70 : (prevSalary > 10000 ? 0.60 : 0.75)));
  const rawLegalFloor = isAnyForeignRenewal
    ? leagueMinFloor
    : (prevSalary > 10000 && !isKboLeague && !isCpblLeague
      ? Math.max(7500, Math.round(prevSalary * 0.60))
      : Math.round(prevSalary * limitRate));
  const legalFloor = isAnyForeignRenewal ? leagueMinFloor : Math.max(leagueMinFloor, rawLegalFloor);
  let exceedsReductionLimit = false;

  // 複数年契約満了後に成績が現行年俸に見合っていない場合、高くても減額制限ギリギリまで引き下げる
  // ただしMVP・沢村賞/サイヤング賞・2冠以上の大活躍時は強制ダウンさせない
  if (justExpiredMultiYear && !isOutstandingSeason && marketValue < prevSalary * 0.72) {
    rawProposed = Math.min(rawProposed, legalFloor);
  }
  if (isOutstandingSeason && rawProposed < prevSalary) {
    rawProposed = prevSalary;
  }
  let isSolidGoodSeason = false;
  const monthlyMvpCntR = getMonthlyMvpAwardsCount(titles);
  if (!playerObj.isPitcher) {
    const paS = (seasonStats1?.ab || 0) + (seasonStats1?.bb || 0) + (seasonStats1?.hbp || 0) + (seasonStats1?.sf || 0);
    const ratesS = calcRates(seasonStats1 || {});
    const opsS = parseFloat(ratesS.ops) || 0;
    const avgS = parseFloat(ratesS.avg) || 0;
    isSolidGoodSeason = (paS >= 240 && (opsS >= 0.800 || avgS >= 0.300)) || (monthlyMvpCntR > 0 && paS >= 200 && opsS >= 0.760);
  } else {
    const ipS = (seasonStats1?.ipOuts || 0) / 3;
    const eraS = parseFloat(calcPitcherRates(seasonStats1 || {}).era);
    isSolidGoodSeason = !isNaN(eraS) && (
      (eraS <= 3.15 && (ipS >= 90 || (seasonStats1?.g || 0) >= 35)) ||
      ((seasonStats1?.w || 0) >= 10 && eraS <= 3.60) ||
      (monthlyMvpCntR > 0 && eraS <= 3.40 && (ipS >= 70 || (seasonStats1?.g || 0) >= 25))
    );
  }
  if (isSolidGoodSeason && rawProposed < prevSalary) {
    rawProposed = prevSalary;
  }
  // 実績ベテラン（33歳以上・ローカル枠）が1軍主力として好成績を残した場合は、年齢に関わらず現実的な昇給（+5〜12%）を反映
  if (isEstablishedVetR && (isSolidGoodSeason || isOutstandingSeason || (isVetMainstayActiveR && w0 >= 2.0))) {
    const vetRaiseRate = (isOutstandingSeason || w0 >= 3.8) ? 1.12 : ((titlesCount >= 1 || w0 >= 2.5) ? 1.08 : 1.05);
    const vetRaisedTarget = Math.min(
      leagueMaxCap,
      Math.max(prevSalary + (prevSalary >= 10000 ? 1000 : 500), Math.round((prevSalary * vetRaiseRate) / 100) * 100)
    );
    if (rawProposed < vetRaisedTarget) {
      rawProposed = vetRaisedTarget;
    }
  }
  // WAR救済: NPBローカル（投手WAR>=3.5 / 野手WAR>=3.0）、NPB外国人（WAR>=2.0）は減俸させず適正増額・維持
  const isNpbWarSaved = !isKBO && !isCPBL && !isAnyForeignRenewal && ((playerObj.isPitcher && w0 >= 3.5) || (!playerObj.isPitcher && w0 >= 3.0));
  const isForeignWarSaved = isNpbForeign && w0 >= 2.0;
  if (isNpbWarSaved || isForeignWarSaved) {
    if (rawProposed <= prevSalary) {
      const warRaiseBump = w0 >= 4.5 ? 1.12 : (w0 >= 3.0 ? 1.06 : 1.02);
      rawProposed = Math.max(prevSalary, Math.round((prevSalary * warRaiseBump) / 100) * 100);
    }
  }

  const bgText = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) || "高卒";
  const isHighSchool = bgText === "高卒";
  const age = playerObj.age || 22;
  const proYr = playerObj.proYear || 1;
  // 若手時代（高卒は25歳まで、大卒・社卒は4年目まで）
  const isYoungEra = isHighSchool ? (age <= 25) : (proYr <= 4);

  if (rawProposed < prevSalary) {
    const mlbLegR = vetPedR.mlbLegacy || getMlbVeteranLegacyTier(playerObj);
    const isSlumpOrLowWarR = mlbLegR.isRecentSlumpOrLowWar || w0 < 0.8;
    if (isAnyForeignRenewal && !justExpiredMultiYear) {
      // 外国人枠は減額制限なし・単年査定（実績グレード×年齢×直近不振に応じて現実的に保護／抑制）
      if (isNpbForeign && !isSolidGoodSeason && !isOutstandingSeason && !isForeignWarSaved) {
        if (mlbLegR.isLegend && age <= 38) {
          const softCutMinP = Math.round(prevSalary * 0.74);
          const softCutMaxP = Math.round(prevSalary * 0.96);
          const legCap = isSlumpOrLowWarR ? 30000 : 60000;
          rawProposed = Math.max(leagueMinFloor, Math.min(legCap, softCutMaxP, Math.max(softCutMinP, rawProposed)));
          if (mlbLegR.ovr >= 50) {
            rawProposed = Math.max(rawProposed, Math.min(prevSalary, 12000));
          }
        } else if (mlbLegR.isProven && age <= 38) {
          const softCutMinP = Math.round(prevSalary * 0.65);
          const softCutMaxP = Math.round(prevSalary * 0.95);
          const provCap = (age >= 35 && isSlumpOrLowWarR) ? 13000 : 28000;
          rawProposed = Math.max(leagueMinFloor, Math.min(provCap, softCutMaxP, Math.max(softCutMinP, rawProposed)));
          if (mlbLegR.ovr >= 50) {
            rawProposed = Math.max(rawProposed, Math.min(prevSalary, age >= 35 ? 6000 : 8000));
          }
        } else if (mlbLegR.isThin && !vetPedR.hasStrongNpbPedigree && age >= 35 && isSlumpOrLowWarR) {
          const thinCapNpb = age >= 36 ? 6000 : 7000;
          const thinFloorNpb = age >= 36 ? 3000 : 2500;
          rawProposed = Math.max(leagueMinFloor, Math.min(thinCapNpb, Math.max(Math.min(prevSalary, thinFloorNpb), Math.round(rawProposed * 0.75))));
        } else if (w0 >= 0.5) {
          const softCutMin = Math.round(prevSalary * 0.78);
          const softCutMax = Math.round(prevSalary * 0.96);
          rawProposed = Math.max(leagueMinFloor, Math.min(softCutMax, Math.max(softCutMin, rawProposed)));
        } else {
          const cutMin = Math.round(prevSalary * 0.50);
          const cutMax = Math.round(prevSalary * 0.70);
          rawProposed = Math.max(leagueMinFloor, Math.min(cutMax, Math.max(cutMin, rawProposed)));
        }
      }
    } else if (proYr <= 2 && !justExpiredMultiYear) {
      const earlyKeepRate = proYr === 1 ? 0.94 : 0.88;
      const earlyFloor = Math.max(420, Math.round(prevSalary * earlyKeepRate));
      rawProposed = Math.max(rawProposed, earlyFloor);
    }

    if (!isAnyForeignRenewal && age >= 35 && marketValue < prevSalary * 0.80 && !isSolidGoodSeason && !isOutstandingSeason && !vetHighHoldActiveR) {
      // 1軍主力稼働を失った35歳以上のベテランローカル選手のみ年齢減衰を適用
      if (isEstablishedVetR && isVetPartialActiveR && !justExpiredMultiYear) {
        rawProposed = Math.round(rawProposed * 0.96);
      } else if (vetPedR.hasEliteTopLeaguePedigree && age <= 38) {
        const eliteDecay = vetPedR.isTopLeagueLegendTier && age <= 37 ? 1.00 : 0.96;
        rawProposed = Math.round(rawProposed * eliteDecay);
      } else {
        const vetDecay = age >= 38 ? 0.85 : 0.92;
        rawProposed = Math.round(rawProposed * vetDecay);
      }
    }

    // 実績ベテランの高止まり下限：1軍主力稼働中は最大12〜15%減、1軍一戦力稼働中は最大22%減に留める
    if (vetHighHoldActiveR) {
      const highHoldRatio = (vetRankTierR === "SS" || vetRankTierR === "S") ? 0.88 : 0.85;
      rawProposed = Math.max(rawProposed, Math.round(prevSalary * highHoldRatio));
    } else if (isEstablishedVetR && isVetPartialActiveR && !justExpiredMultiYear) {
      rawProposed = Math.max(rawProposed, Math.round(prevSalary * 0.78));
    }

    let canTriggerOverLimitCut = false;
    if (isKboLeague || isCpblLeague || isAnyForeignRenewal) {
      // KBO（最大45%減まで直接査定）・CPBL（同意なし30%超減俸禁止）・外国人枠はNPB減額制限超過拒否イベントを出さない
      canTriggerOverLimitCut = false;
    } else if (proYr <= 2 && !justExpiredMultiYear) {
      canTriggerOverLimitCut = false;
    } else if (vetHighHoldActiveR || (isEstablishedVetR && isVetPartialActiveR && !justExpiredMultiYear && prevSalary < 20000)) {
      // 1軍で稼働している実績ベテランには減額制限超えの大減俸を提示しない
      canTriggerOverLimitCut = false;
    } else if (vetPedR.hasEliteTopLeaguePedigree && age <= 38 && ((seasonStats1?.g || 0) >= 15 || (seasonStats1?.ipOuts || 0) >= 30 || vetPedR.ovr >= 50)) {
      // 上位リーグ実績抜群のベテラン（38歳以下）は極端な未出場・能力崩壊でない限り減額制限超え提示を出さない
      canTriggerOverLimitCut = false;
    } else if (isYoungEra) {
      // 若手時代は減額制限超え提示をほとんど出さない（高年俸かつ極端な不振・未出場時のみ低確率）
      canTriggerOverLimitCut = (rawProposed < legalFloor * 0.65 && prevSalary >= 6000 && Math.random() < 0.15);
    } else if (age <= 29) {
      // 20代のうちは減額制限超え提示を少し減らす
      canTriggerOverLimitCut = (rawProposed < legalFloor * 0.76 && prevSalary >= 4000 && Math.random() < 0.65);
    } else {
      // 30代以降（1軍稼働を失った年・複数年満了後の大幅成績低下時）
      canTriggerOverLimitCut = (rawProposed < legalFloor * 0.85 && prevSalary >= 3000);
    }

    if (canTriggerOverLimitCut) {
      exceedsReductionLimit = true;
      // 減額制限超え提示の場合は実際に法定下限を下回る額を提示（ただし下限の70%・最低420万で底止め）
      rawProposed = Math.max(420, Math.round(legalFloor * 0.70), Math.min(rawProposed, legalFloor - 100));
    } else {
      rawProposed = Math.max(legalFloor, rawProposed);
    }

    if (!isAnyForeignRenewal && !isKboLeague && !isCpblLeague && vetPedR.hasEliteTopLeaguePedigree && age <= 38 && vetPedR.ovr >= 50) {
      const localPedFloor = Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 12000 : 8000);
      if (!(justExpiredMultiYear && marketValue < prevSalary * 0.45)) {
        rawProposed = Math.max(rawProposed, Math.max(legalFloor, localPedFloor));
      }
    }
  }

  const unit = rawProposed < 1000 ? 50 : 100;
  let discountedProposed = rawProposed;
  if (isAnyForeignRenewal) {
    const mlbLegDisc = vetPedR.mlbLegacy || getMlbVeteranLegacyTier(playerObj);
    const isSlumpDisc = (!isSolidGoodSeason && !isOutstandingSeason && !isForeignWarSaved) && (mlbLegDisc.isRecentSlumpOrLowWar || w0 < 0.8);
    const rawFDisc = getForeignAgeDiscount(age, isOutstandingSeason || titlesCount >= 1 || vetPedR.isTopLeagueLegendTier);
    const fDisc = (vetPedR.hasEliteTopLeaguePedigree && age <= 38)
      ? Math.max(vetPedR.isTopLeagueLegendTier ? (age <= 36 ? 0.90 : 0.84) : (age <= 36 ? 0.84 : 0.76), rawFDisc)
      : rawFDisc;
    discountedProposed = Math.max(leagueMinFloor, Math.round((rawProposed * fDisc) / unit) * unit);
    if (mlbLegDisc.isLegend && age <= 38 && mlbLegDisc.ovr >= 50) {
      if (isNpbForeign) {
        const legFloorNpb = Math.min(prevSalary, 12000);
        discountedProposed = Math.max(discountedProposed, legFloorNpb);
        if (age >= 34 && isSlumpDisc) discountedProposed = Math.min(30000, Math.max(12000, discountedProposed));
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        discountedProposed = Math.max(discountedProposed, Math.min(kboCap, Math.min(prevSalary, 12000)));
      } else if (isCpblForeign) {
        discountedProposed = Math.max(discountedProposed, Math.min(11000, Math.min(prevSalary, 5500)));
        if (age >= 34 && isSlumpDisc) discountedProposed = Math.min(8500, Math.max(4500, discountedProposed));
      }
    } else if (mlbLegDisc.isProven && age <= 38 && mlbLegDisc.ovr >= 50) {
      if (isNpbForeign) {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(13000, Math.max(Math.min(prevSalary, 6000), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(prevSalary, 8000));
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(12500, Math.max(Math.min(prevSalary, 7500), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(kboCap, Math.min(prevSalary, 9500)));
      } else if (isCpblForeign) {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(6000, Math.max(Math.min(prevSalary, 3500), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(11000, Math.min(prevSalary, 5000)));
      }
    } else if (mlbLegDisc.isThin && !vetPedR.hasStrongNpbPedigree && age >= 35 && isSlumpDisc) {
      if (isNpbForeign) {
        discountedProposed = Math.min(age >= 36 ? 6000 : 7000, discountedProposed);
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        discountedProposed = Math.min(8000, discountedProposed);
      } else if (isCpblForeign) {
        discountedProposed = Math.min(4500, discountedProposed);
      }
    } else if (vetPedR.hasStrongNpbPedigree && age <= 38 && vetPedR.ovr >= 50) {
      if (isNpbForeign) {
        discountedProposed = Math.max(discountedProposed, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 15000 : 10000));
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        discountedProposed = Math.max(discountedProposed, Math.min(kboCap, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 13000 : 10000)));
      } else if (isCpblForeign) {
        discountedProposed = Math.max(discountedProposed, Math.min(11000, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 7500 : 5500)));
      }
    }
  }
  const finalSalary = Math.max(420, Math.round(discountedProposed / unit) * unit);
  if (finalSalary >= legalFloor) {
    exceedsReductionLimit = false;
  }

  let multiYearOffer = null;
  const allowMultiYear = isKboForeign
    ? (playerObj.kboSlotType === "FOREIGN" && (playerObj.kboYearsCount || 1) >= 2 && finalSalary >= 9000)
    : (playerObj.leagueMode === "CPBL"
      ? (finalSalary >= 5000 && titlesCount >= 1)
      : (isYoungEra
        ? (finalSalary >= 24000 && titlesCount >= 1 && Math.random() < 0.20) // 若手時代は超主力タイトル獲得時のみまれに提示
        : (finalSalary >= 12000)));
  const isLegend38MultiOk = !isAnyForeignRenewal && age === 38
    && (vetRankTierR === "SS" || vetRankTierR === "S")
    && (isSolidGoodSeason || isOutstandingSeason || isVetMainstayActiveR)
    && finalSalary >= 20000;
  if (allowMultiYear && finalSalary >= prevSalary && (age <= 37 || isLegend38MultiOk) && !(isAnyForeignRenewal && age >= 35)) {
    let offerYears = age <= 30 ? 3 : 2;
    if (finalSalary >= 20000 && age <= 33 && (titlesCount >= 1 || hasMajorAward)) {
      offerYears = (age <= 30 && finalSalary >= 30000) ? 5 : 4;
    } else if (!isAnyForeignRenewal && age >= 31 && age <= 35 && finalSalary >= 15000
      && (isSolidGoodSeason || isOutstandingSeason || titlesCount >= 1 || ["SS", "S", "A"].includes(vetRankTierR))) {
      // 31〜35歳の主力ベテランは3年契約を提示（大島・秋山・丸・糸井型）
      offerYears = 3;
    } else if (!isAnyForeignRenewal && age >= 36 && age <= 38
      && (vetRankTierR === "SS" || vetRankTierR === "S")
      && (isOutstandingSeason || (isSolidGoodSeason && finalSalary >= 25000))) {
      // 36〜38歳の球団レジェンド主力は特例で3年契約（青木宣親型）
      offerYears = 3;
    }
    if (!isAnyForeignRenewal && age >= 36 && offerYears > 2) {
      const isLegend3YrOk = (vetRankTierR === "SS" || vetRankTierR === "S")
        && (isOutstandingSeason || (isSolidGoodSeason && finalSalary >= 25000));
      if (!isLegend3YrOk) offerYears = 2;
    }
    const rawMultiSal = Math.round((finalSalary * (age >= 35 ? 1.06 : 1.12)) / 100) * 100;
    const kboMultiPrevCap = (isKBO && !isKboForeign && prevSalary > 0)
      ? Math.round((prevSalary * 4.5) / 100) * 100
      : leagueMaxCap;
    const cappedMultiSal = Math.min(finance.maxCap, leagueMaxCap, kboMultiPrevCap, rawMultiSal);
    multiYearOffer = {
      years: offerYears,
      annualSalary: Math.max(finalSalary, cappedMultiSal),
      note: `※${offerYears}年契約中は年俸が保証されますが、ポスティング移籍は不可になります`
    };
  }

  return {
    newSalary: finalSalary,
    uncappedSalary: Math.max(420, Math.round(rawProposed / unit) * unit),
    diff: finalSalary - prevSalary,
    isMultiYearLocked: false,
    exceedsReductionLimit,
    multiYearOffer,
    marketValue: Math.round(marketValue),
    seasonWar: w0,
    weightedWar: wWAR
  };
}

function calculateMlbMinorNextSalary(playerObj) {
  const mLvl = getMlbMinorLevel(playerObj);
  const cType = playerObj.mlbContractType || "UNDER_25_RULE";
  const base = getMlbMinorSalaryByLevel(mLvl, cType, playerObj);
  if (playerObj.mlbHasReached40Man || (cType === "MINOR_INVITE" && ((playerObj.age || 25) >= 26 || playerObj.npbLastTeamKey))) {
    return base;
  }
  const c2 = playerObj.current2 || {};
  const isP = Boolean(playerObj.isPitcher);
  let perfBonus = 0;
  if (isP) {
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if ((c2.ipOuts || 0) >= 60 && !isNaN(era2)) {
      if (era2 <= 2.90) perfBonus = mLvl === "3A" ? 120 : (mLvl === "2A" ? 80 : 50);
      else if (era2 <= 3.60) perfBonus = mLvl === "3A" ? 60 : 40;
    }
  } else {
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    if ((c2.ab || 0) >= 80) {
      if (ops2 >= 0.830) perfBonus = mLvl === "3A" ? 120 : (mLvl === "2A" ? 80 : 50);
      else if (ops2 >= 0.750) perfBonus = mLvl === "3A" ? 60 : 40;
    }
  }
  const cap = mLvl === "R" ? 380 : (mLvl === "1A" ? 500 : (mLvl === "2A" ? 600 : 750));
  return Math.min(cap, base + perfBonus);
}

function isMlbSuperTwoQualified(p = player) {
  if (!p) return false;
  if (p.isMlbSuperTwo) return true;
  const days = typeof p.mlbServiceDays === "number" ? p.mlbServiceDays : 0;
  // オフシーズン（当季リセット前：current1.teamG > 0）は当季実績 mlbSeasonServiceDays を優先参照（丸1年マイナーの0日も正確に0日として評価）
  // リセット済み（current1.teamG === 0 等）は mlbLastSeasonServiceDays を参照
  const isSeasonUnreset = Boolean(p.current1 && (p.current1.teamG || 0) > 0);
  const lastDays = isSeasonUnreset
    ? (typeof p.mlbSeasonServiceDays === "number" ? p.mlbSeasonServiceDays : (p.mlbLastSeasonServiceDays || 0))
    : ((typeof p.mlbSeasonServiceDays === "number" && p.mlbSeasonServiceDays > 0)
      ? p.mlbSeasonServiceDays
      : (typeof p.mlbLastSeasonServiceDays === "number" ? p.mlbLastSeasonServiceDays : 0));
  // 2026年公式境界：サービスタイム2.133年（477日）以上〜3.000年未満 かつ 前年86日以上
  return days >= 477 && days < 516 && lastDays >= 86;
}

function calculateMLBContractUpdate(playerObj, seasonStats1) {
  const srvYears = getMlbServiceYears(playerObj);
  const srvDays = typeof playerObj.mlbServiceDays === "number" ? playerObj.mlbServiceDays : srvYears * 172;
  const srvRemDays = srvDays % 172;
  const isP = Boolean(playerObj.isPitcher);

  if (playerObj.mlbRosterStatus === "MINORS" && playerObj.mlbContractType !== "MAJOR_GUARANTEED") {
    const mLvl = getMlbMinorLevel(playerObj);
    const minSal = calculateMlbMinorNextSalary(playerObj);
    const has40 = Boolean(playerObj.mlbHasReached40Man);
    const tag40 = has40 ? "40人枠" : "非40人枠";
    return {
      newSalary: minSal,
      isMinorSalary: true,
      statusLabel: `MLBマイナー(${mLvl} / ${tag40})契約（昇格時は最低保証1億2,000万円〜）`
    };
  }

  if ((playerObj.mlbUnder25Rule || playerObj.mlbDraftRound != null || !playerObj.mlbIsVeteranFA) && srvDays < 1032) {
    const isSuper2 = Boolean(playerObj.isMlbSuperTwo || isMlbSuperTwoQualified(playerObj));
    if (srvYears < 3 && !isSuper2) {
      const preSal = Math.min(13500, Math.max(12000, 12000 + srvYears * 500));
      const delayNote = (playerObj.mlbYearsCount || 1) >= 3 ? "・サービスタイム477日/前年86日未達" : "・調停権取得前";
      return {
        newSalary: preSal,
        isPreArb: true,
        statusLabel: `MLB調停前（Pre-Arb・サービスタイム ${srvYears}.${String(srvRemDays).padStart(3, "0")}年${delayNote}）`
      };
    }
    const arbStep = isSuper2 ? Math.min(4, Math.max(1, srvYears - 1)) : Math.min(3, Math.max(1, srvYears - 2));
    const prevBase = Math.max(12000, playerObj.mlbLastArbSalary || playerObj.salary || 12000);
    const s1 = seasonStats1 || playerObj.current1 || {};
    const wWAR = getWeightedRecentWAR(playerObj, "MLB", s1, []);
    const marketVal = Math.max(15000, Math.round(Math.max(0.2, wWAR) * 125000));
    const arbRatio = isSuper2
      ? (arbStep === 1 ? 0.18 : (arbStep === 2 ? 0.34 : (arbStep === 3 ? 0.54 : 0.78)))
      : (arbStep === 1 ? 0.28 : (arbStep === 2 ? 0.48 : 0.72));
    const cutFloor20 = Math.max(12000, Math.round(prevBase * 0.80));
    const rawTargetArb = Math.round((marketVal * arbRatio) / 500) * 500;
    const nextArbSal = Math.min(500000, Math.max(12000, cutFloor20, rawTargetArb));
    const arbNote = wWAR >= 4.5 ? "主力・タイトル級大昇給" : (wWAR >= 2.5 ? "主力定着・昇給" : (nextArbSal <= cutFloor20 && rawTargetArb < prevBase ? "20%減額下限適用" : "堅実査定"));

    return {
      newSalary: nextArbSal,
      arbStep,
      arbRatio,
      wWAR,
      marketVal,
      isArbitration: true,
      statusLabel: `${isSuper2 ? "スーパー2 " : ""}年俸調停 ${arbStep}年目（加重WAR ${wWAR.toFixed(1)}・${arbNote} / サービスタイム ${srvYears}.${String(srvRemDays).padStart(3, "0")}年）`
    };
  }
  return null;
}

function previewNextSeasonSalary(titles, teamRank = 4) {
  const curSal = player.salary || 0;
  const isMLB = player.leagueMode === "MLB";

  if (player.contractYearsLeft > 1) {
    const nextSal = player.contractAnnualSalary || curSal;
    const diff = nextSal - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    return { curSal, newSal: nextSal, diff, pct, note: `複数年契約中（残り${player.contractYearsLeft - 1}年）` };
  }

  if (isMLB && player.mlbRosterStatus === "MINORS" && player.mlbContractType !== "MAJOR_GUARANTEED") {
    const mLvl = getMlbMinorLevel(player);
    const mKeysPrev = getStatKeys(player.isPitcher);
    const mAvgPrev = mKeysPrev.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / mKeysPrev.length;
    const isMinorFaDue = (player.mlbYearsCount || 1) >= 7;
    const isAgeStagnantRisk = (mLvl === "R" && (player.age || 22) >= 21 && mAvgPrev < 48)
      || (mLvl === "1A" && (player.age || 22) >= 23 && mAvgPrev < 50)
      || (mLvl === "2A" && (player.age || 22) >= 26 && mAvgPrev < 52);
    if (isMinorFaDue || isAgeStagnantRisk) {
      return { curSal, newSal: null, diff: 0, pct: null, note: `契約見直し査定中（${isMinorFaDue ? "7年ルール・マイナーFA" : "リリース・昇格査定"}の可能性あり）` };
    }
    const minSal = calculateMlbMinorNextSalary(player);
    const diff = minSal - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    return { curSal, newSal: minSal, diff, pct, note: `MLBマイナー(${mLvl})契約継続（昇格時 1億2,000万円〜）` };
  }

  if (isMLB && (player.mlbUnder25Rule || player.mlbDraftRound != null || !player.mlbIsVeteranFA) && (player.mlbServiceDays || getMlbServiceYears(player) * 172) < 1032) {
    const arbRes = calculateMLBContractUpdate(player, player.current1);
    if (arbRes) {
      const diff = arbRes.newSalary - curSal;
      const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
      return { curSal, newSal: arbRes.newSalary, diff, pct, note: arbRes.statusLabel };
    }
  }

  if (!isMLB && player.isIkusei) {
    return { curSal, newSal: null, diff: 0, pct: null, note: "育成選手契約更改（支配下昇格・再契約を査定中）" };
  }

  if (!isMLB) {
    const c1p = player.current1 || {};
    const pa1p = (c1p.ab || 0) + (c1p.bb || 0) + (c1p.hbp || 0) + (c1p.sf || 0);
    const ipO1p = c1p.ipOuts || 0;
    const keysP = getStatKeys(player.isPitcher);
    const avgP = keysP.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keysP.length;
    const isLowUsageRisk = player.isPitcher ? (ipO1p < 45 && (c1p.g || 0) < 15) : (pa1p < 60 && (c1p.g || 0) < 35);
    const isAsianForeignPreview = (player.leagueMode === "KBO" || player.leagueMode === "CPBL")
      && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, player.leagueMode));
    if (isAsianForeignPreview && player.contractYearsLeft <= 1) {
      let asianRisk = isLowUsageRisk;
      if (!asianRisk && player.isPitcher) {
        const eraP = parseFloat(calcPitcherRates(c1p).era);
        asianRisk = !isNaN(eraP) && eraP >= (player.leagueMode === "KBO" ? 4.70 : 4.20) && ipO1p < 240;
      } else if (!asianRisk && !player.isPitcher) {
        const opsP = parseFloat(calcRates(c1p).ops) || 0;
        asianRisk = opsP < (player.leagueMode === "KBO" ? 0.720 : 0.680) && pa1p < 320;
      }
      if (asianRisk) {
        return { curSal, newSal: null, diff: 0, pct: null, note: "契約見直し査定中（保留権放棄・自由契約の可能性あり）" };
      }
    }
    if ((player.proYear || 1) >= 2 && player.contractYearsLeft <= 1 && !player.hasDomesticFA && isLowUsageRisk && avgP < 54) {
      return { curSal, newSal: null, diff: 0, pct: null, note: "契約見直し査定中（育成降格・戦力外の可能性あり）" };
    }
    const isFinalMultiYearPreview = Boolean(player.isMultiYearContract && player.contractYearsLeft === 1);
    const renewal = calculateNPBContractRenewal(player, player.current1, titles, { justExpiredMultiYear: isFinalMultiYearPreview });
    const diff = renewal.newSalary - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    const note = renewal.exceedsReductionLimit
      ? "減額制限超え提示（自由契約選択可）"
      : (renewal.multiYearOffer ? "単年査定（複数年オファーの可能性あり）" : "単年契約査定");
    return { curSal, newSal: renewal.newSalary, diff, pct, note };
  }

  // MLB通常査定プレビュー
  const c = player.current1;
  const c2 = player.current2;
  const evalCur = calcSingleSeasonEvaluation(c, c2, titles, teamRank, true);
  const hist = Array.isArray(player.history) ? player.history : [];
  const prev1 = hist.length >= 2 ? hist[hist.length - 2] : null;
  const prev2 = hist.length >= 3 ? hist[hist.length - 3] : null;
  let evaluation = evalCur;
  if (prev1 && prev2) {
    evaluation = evalCur * 0.60
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true) * 0.25
      + calcSingleSeasonEvaluation(prev2.stats1, prev2.stats2, prev2.titles, 4, true) * 0.15;
  } else if (prev1) {
    evaluation = evalCur * 0.70
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true) * 0.30;
  }
  const statKeys = getStatKeys(player.isPitcher);
  const avgAbility = statKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / statKeys.length;
  const abilityBonus = Math.max(0, avgAbility - 45) * 180;
  const abilityMult = Math.max(0.88, Math.min(1.18, 0.94 + (avgAbility - 50) * 0.008));
  if (player && player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
  evaluation = (evaluation + abilityBonus) * abilityMult * getAgentSalaryMultiplier(player);
  let ageEvalMult = 1.0;
  const vetPedPrevMlb = getTopLeagueVeteranPedigree(player);
  if (player.age <= 24) ageEvalMult = 1.03;
  else if (player.age >= 35) {
    ageEvalMult = (vetPedPrevMlb.isMlbLegendTier && player.age <= 38)
      ? Math.max(0.92, 1.0 - (player.age - 34) * 0.02)
      : Math.max(0.85, 1.0 - (player.age - 34) * 0.03);
  }
  evaluation = applyMlbSuperstarScale(evaluation * ageEvalMult * 3.8);

  const diffEval = evaluation - curSal;
  let newSal = curSal;
  if (diffEval > 0) {
    let raiseRatio = 0.55;
    if (evaluation >= curSal * 2.0) raiseRatio = 0.70;
    if (titles.length > 0) raiseRatio = Math.min(0.85, raiseRatio + 0.10);
    newSal = curSal + diffEval * raiseRatio;
  } else {
    const isProtectedVetMlb = vetPedPrevMlb.hasStrongMlbPedigree && (player.age || 25) <= 38 && avgAbility >= 52;
    const maxDownRatio = isProtectedVetMlb
      ? (vetPedPrevMlb.isMlbLegendTier ? 0.25 : 0.32)
      : (curSal > 10000 ? 0.40 : 0.25);
    const vetFloorPrev = isProtectedVetMlb
      ? Math.min(curSal, vetPedPrevMlb.isMlbLegendTier ? ((player.age || 25) <= 36 ? 45000 : 30000) : ((player.age || 25) <= 36 ? 25000 : 18000))
      : 10000;
    newSal = Math.max(10000, vetFloorPrev, curSal - Math.min(Math.abs(diffEval) * 0.45, curSal * maxDownRatio));
  }
  newSal = Math.round(newSal / 10) * 10;
  const diff = newSal - curSal;
  const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
  return { curSal, newSal, diff, pct, note: player.contractYearsLeft === 1 ? "契約満了・FA/再契約査定" : "MLB契約査定" };
}

/**
 * 契約更改時の球団査定理由テキストを生成する。
 */
function buildSalaryEvalReason(playerObj, stats1, titles, salaryDiff) {
  const reasons = [];
  const s = stats1 || {};
  const isP = Boolean(playerObj.isPitcher);
  const isMLB = playerObj.leagueMode === "MLB";

  if (Array.isArray(titles) && titles.length > 0) {
    reasons.push(`${titles[0].name}${titles.length > 1 ? `ほか${titles.length}冠` : ""}獲得`);
  }

  if (isP) {
    const ip = (s.ipOuts || 0) / 3;
    const era = parseFloat(calcPitcherRates(s).era);
    const regIP = isMLB ? 162 : (playerObj.leagueMode === "KBO" ? 144 : (playerObj.leagueMode === "CPBL" ? 120 : 143));
    if (ip >= regIP) reasons.push("規定投球回到達");
    if (!isNaN(era) && era <= 2.50 && (ip >= 40 || (s.g || 0) >= 35)) reasons.push(`抜群の安定感（防御率${era.toFixed(2)}）`);
    if ((s.sv || 0) >= 20) reasons.push(`守護神として${s.sv}セーブ`);
    else if ((s.hld || 0) >= 20) reasons.push(`勝利の方程式で${s.hld}ホールド`);
    if ((s.w || 0) >= 12) reasons.push(`${s.w}勝の白星貢献`);
    if (salaryDiff < 0 && ip < 60 && (s.g || 0) < 25) {
      reasons.push((s.g || 0) === 0 ? "1軍登板なし" : ((playerObj.proYear || 1) >= 2 ? "1軍登板数の減少" : "1軍登板機会の少なさ"));
    }
  } else {
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const ops = parseFloat(calcRates(s).ops) || 0;
    const regPA = isMLB ? 502 : (playerObj.leagueMode === "KBO" ? 446 : (playerObj.leagueMode === "CPBL" ? 372 : 443));
    if (pa >= regPA) reasons.push("規定打席到達");
    if (pa >= 200 && ops >= 0.800) reasons.push(`高い打撃生産性（OPS ${ops.toFixed(3)}）`);
    if ((s.hr || 0) >= 20) reasons.push(`${s.hr}本塁打の長打力`);
    if ((s.uzr || 0) >= 5.0 || ((playerObj.stats?.defense || 0) >= 75 && (s.g || 0) >= 90)) {
      reasons.push("高い守備貢献");
    }
    if (salaryDiff < 0 && pa < 200) {
      reasons.push((s.g || 0) === 0 ? "1軍出場なし" : ((playerObj.proYear || 1) >= 2 ? "出場機会・打席数の減少" : "1軍出場機会の少なさ"));
    }
    else if (salaryDiff < 0 && ops < 0.620) reasons.push("打撃成績の低迷");
  }

  if (salaryDiff < 0) {
    if (reasons.length === 0) {
      reasons.push("成績・年俸バランスの見直し");
    } else {
      reasons.unshift("年俸水準・球団財政とのバランス見直し");
    }
  } else if (reasons.length === 0) {
    if (salaryDiff > 0) reasons.push("1軍での着実な貢献と将来性");
    else reasons.push("年俸に見合う安定した働き");
  }
  return reasons.slice(0, 3).join("・");
}

async function negotiateSalary(titles, teamRank = 4, options = {}) {
  const c = player.current1;
  const c2 = player.current2;
  const isMLB = player.leagueMode === "MLB";

  // 単年評価に加えて直近3年（今季60% / 1年前25% / 2年前15%）の成績を加重評価
  const evalCur = calcSingleSeasonEvaluation(c, c2, titles, teamRank, isMLB);
  const hist = Array.isArray(player.history) ? player.history : [];
  // player.history の末尾は今季分がpush済みのため、その1つ前・2つ前を参照
  const prev1 = hist.length >= 2 ? hist[hist.length - 2] : null;
  const prev2 = hist.length >= 3 ? hist[hist.length - 3] : null;

  let evaluation = evalCur;
  if (prev1 && prev2) {
    const eval1 = calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, isMLB);
    const eval2 = calcSingleSeasonEvaluation(prev2.stats1, prev2.stats2, prev2.titles, 4, isMLB);
    evaluation = evalCur * 0.60 + eval1 * 0.25 + eval2 * 0.15;
  } else if (prev1) {
    const eval1 = calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, isMLB);
    evaluation = evalCur * 0.70 + eval1 * 0.30;
  }

  // 能力評価（現在の総合能力に応じた基礎評価＋評価倍率）
  const statKeys = getStatKeys(player.isPitcher);
  const avgAbility = statKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / statKeys.length;
  const abilityBonus = Math.max(0, avgAbility - 45) * 180;
  const abilityMult = Math.max(0.88, Math.min(1.18, 0.94 + (avgAbility - 50) * 0.008));
  if (player && player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
  evaluation = (evaluation + abilityBonus) * abilityMult * getAgentSalaryMultiplier(player);

  // 年齢による年俸評価補正（マイルドな影響に調整）
  let ageEvalMult = 1.0;
  const vetPedNeg = getTopLeagueVeteranPedigree(player);
  if (player.age <= 24) ageEvalMult = 1.03;
  else if (player.age >= 35) {
    ageEvalMult = (vetPedNeg.isMlbLegendTier && player.age <= 38)
      ? Math.max(0.92, 1.0 - (player.age - 34) * 0.02)
      : Math.max(0.85, 1.0 - (player.age - 34) * 0.03);
  }
  evaluation *= ageEvalMult;

  if (isMLB) {
    evaluation = applyMlbSuperstarScale(evaluation * 3.8);
  } else if (player.leagueMode === "KBO") {
    evaluation *= 0.45;
    if (evaluation > 18000) evaluation = 18000 + (evaluation - 18000) * 0.40;
    evaluation = Math.max(1500, Math.min(25000, evaluation));
  } else if (player.leagueMode === "CPBL") {
    evaluation *= 0.30;
    if (evaluation > 7500) evaluation = 7500 + (evaluation - 7500) * 0.35;
    evaluation = Math.max(1000, Math.min(10000, evaluation));
  } else {
    // NPBは現実的な年俸水準（一流で1〜3億円、超主力で4〜5.5億円、上限7億円）に調整
    evaluation *= 0.65;
    if (evaluation > 55000) {
      evaluation = 55000 + (evaluation - 55000) * 0.35;
    }
    evaluation = Math.min(70000, evaluation);
  }

  const curSal = player.salary;
  let newSalary = curSal;
  const diff = evaluation - curSal;
  let logEventStr = "";
  let isFixedMultiYear = false;
  let expiredPrefix = options.expiredPrefixOverride || "";
  let justExpiredMultiYear = Boolean(options.justExpiredMultiYear);

  if (!options.skipContractDecrement && player.contractYearsLeft > 0) {
    player.contractYearsLeft--;
    if (player.contractYearsLeft > 0) {
      isFixedMultiYear = true;
      newSalary = player.contractAnnualSalary;
      let hasGoodPerfBonus = false;
      if (player.isPitcher) {
        const era = parseFloat(calcPitcherRates(c).era);
        const regOuts = (isMLB ? 162 : 143) * 3;
        hasGoodPerfBonus = ((c.ipOuts || 0) >= regOuts && !isNaN(era) && era <= 2.80) || (c.sv || 0) >= 20 || (c.hld || 0) >= 25;
      } else {
        const pa = (c.ab || 0) + (c.bb || 0) + (c.hbp || 0) + (c.sf || 0);
        const ops = parseFloat(calcRates(c).ops) || 0;
        const regPA = isMLB ? 502 : 443;
        hasGoodPerfBonus = pa >= regPA && (ops >= 0.800 || (c.uzr || 0) >= 6.0);
      }
      const titleInc = titles.length * (isMLB ? 4000 : 1500);
      const perfInc = hasGoodPerfBonus ? (isMLB ? 3000 : 1000) : 0;
      const incentive = titleInc + perfInc;
      if (incentive > 0) {
        player.funds = getFunds() + incentive;
        player.totalSalary += incentive;
        logEventStr = `<span style="color: #805ad5; font-weight: bold;">【複数年契約 継続】 現状維持（契約残り${player.contractYearsLeft}年 / 出来高ボーナス +${formatMoney(incentive)}円）</span>`;
      } else {
        logEventStr = `<span style="color: #805ad5; font-weight: bold;">【複数年契約 継続】 現状維持（契約残り${player.contractYearsLeft}年）</span>`;
      }
    } else {
      justExpiredMultiYear = Boolean(player.isMultiYearContract);
      const expireLabel = player.isMultiYearContract ? "【複数年契約 満了】" : "【契約満了】";
      player.contractAnnualSalary = 0;
      player.isMultiYearContract = false;
      expiredPrefix = `<span style="color: #c53030; font-weight: bold;">${expireLabel}</span> `;
    }
  }

  if (!isFixedMultiYear && isMLB && player.mlbRosterStatus === "MINORS" && player.mlbContractType !== "MAJOR_GUARANTEED") {
    const mLvl = getMlbMinorLevel(player);
    newSalary = calculateMlbMinorNextSalary(player);
    player.mlbMinorSalary = newSalary;
    if (!player.mlbMajorSalary) player.mlbMajorSalary = 12000;
    const minDiff = newSalary - curSal;
    const diffTxt = minDiff > 0 ? `（▲ ${formatMoney(minDiff)} アップ）` : (minDiff < 0 ? `（▼ ${formatMoney(Math.abs(minDiff))} ダウン）` : "");
    logEventStr = `<span style="color: #475569; font-weight: bold;">⚾ 【MLBマイナー(${mLvl})契約更新】${diffTxt}</span>`;
    return { old: curSal, new: newSalary, diff: minDiff, exceedsReductionLimit: false, choseFreeAgentByCut: false, evaluation: newSalary, logStr: expiredPrefix + logEventStr };
  } else if (!isFixedMultiYear && isMLB && (player.mlbUnder25Rule || player.mlbDraftRound != null || !player.mlbIsVeteranFA) && (player.mlbServiceDays || getMlbServiceYears(player) * 172) < 1032) {
    const arbRes = calculateMLBContractUpdate(player, c);
    if (arbRes) {
      newSalary = arbRes.newSalary;
      let hearingNote = "";
      if (arbRes.isArbitration) {
        player.mlbArbCount = (player.mlbArbCount || 0) + 1;
        if (Math.random() < 0.30) {
          const clubOffer = Math.max(12000, Math.round((newSalary * 0.88) / 500) * 500);
          const playerAsk = Math.round((newSalary * 1.15) / 500) * 500;
          if (playerAsk > clubOffer) {
            const w0H = getSeasonTotalWAR(player, player.calendarYear, "MLB", c);
            const w1H = getSeasonTotalWAR(player, (player.calendarYear || 2026) - 1, "MLB");
            const tBonusH = Array.isArray(titles) && titles.length > 0 ? 0.08 : 0;
            const injPenH = (player.seasonInjuryGames || 0) >= 30 ? 0.12 : 0;
            const winProbH = Math.max(0.15, Math.min(0.85, 0.50 + (w0H - w1H) * 0.05 + tBonusH - injPenH));
            const arbChoice = await triggerEvent({
              title: "⚖️ 【MLB】年俸調停公聴会（Arbitration Hearing）",
              text: `📊 年俸調停（${arbRes.arbStep}回目・加重WAR ${(arbRes.wWAR || 0).toFixed(1)}）：市場価値換算${formatMoney(arbRes.marketVal || 0)}円 × ${Math.round((arbRes.arbRatio || 0.3) * 100)}% ➔ 基準額${formatMoney(newSalary)}円\n\n・球団提示額：${formatMoney(clubOffer)}円\n・選手希望額：${formatMoney(playerAsk)}円\n\n※公聴会（完全二者択一）に持ち込むと、第三者パネルがどちらか一方の額のみを裁定します。`,
              choices: [
                { label: `🤝 球団提示額（${formatMoney(clubOffer)}円）で公聴会を回避し合意する`, value: "settle" },
                { label: `⚖️ 公聴会（Arbitration Hearing）で勝負する（勝てば ${formatMoney(playerAsk)}円 / 負ければ ${formatMoney(clubOffer)}円）`, value: "hearing" }
              ]
            });
            if (arbChoice === "hearing") {
              const wonHearing = Math.random() < winProbH;
              newSalary = wonHearing ? playerAsk : clubOffer;
              hearingNote = wonHearing
                ? ` ⚖️【調停公聴会 勝利！】希望額 ${formatMoney(playerAsk)}円が認められました！`
                : ` ⚖️【調停公聴会 敗戦】球団提示額 ${formatMoney(clubOffer)}円で裁定されました。`;
              await showAlertModal(
                "⚖️ 年俸調停（公聴会）結果",
                `${wonHearing ? "🎉 選手側の提示額が認められました！（勝訴）" : "📉 球団側の提示額で裁定されました。（敗訴）"}\n\n・選手側提示額：${formatMoney(playerAsk)}円\n・球団側提示額：${formatMoney(clubOffer)}円\n・勝敗：${wonHearing ? "勝利（選手主張採用）" : "敗戦（球団提示採用）"}\n・確定年俸：${formatMoney(newSalary)}円`,
                "結果を確認して進む"
              );
            } else {
              newSalary = clubOffer;
              hearingNote = ` 🤝【調停回避合意】${formatMoney(clubOffer)}円で合意。`;
            }
          }
        }
      }
      if (arbRes.isMinorSalary) {
        player.mlbMinorSalary = newSalary;
      } else {
        player.mlbMajorSalary = newSalary;
        if (getMlbServiceYears(player) >= 3 || player.isMlbSuperTwo || (typeof isMlbSuperTwoQualified === "function" && isMlbSuperTwoQualified(player))) {
          player.mlbLastArbSalary = newSalary;
        }
      }
      const arbDiff = newSalary - curSal;
      const diffTxt = arbDiff > 0 ? `（▲ ${formatMoney(arbDiff)} アップ）` : (arbDiff < 0 ? `（▼ ${formatMoney(Math.abs(arbDiff))} ダウン）` : "");
      logEventStr = `<span style="color: #2b6cb0; font-weight: bold;">🇺🇸 【${arbRes.statusLabel}】${diffTxt}${hearingNote}</span>`;
      return { old: curSal, new: newSalary, diff: arbDiff, exceedsReductionLimit: false, choseFreeAgentByCut: false, evaluation: newSalary, logStr: expiredPrefix + logEventStr };
    }
  }

  if (!isFixedMultiYear && !isMLB) {
    // 前年の単年出来高（インセンティブ）達成チェック
    if (player.leagueMode === "NPB" && player.pendingIncentiveBonus) {
      const inc = player.pendingIncentiveBonus;
      player.pendingIncentiveBonus = null;
      let achieved = titles.length > 0;
      if (!achieved) {
        if (player.isPitcher) {
          achieved = (c.ipOuts || 0) >= 429 || (c.g || 0) >= 50;
        } else {
          const paInc = (c.ab || 0) + (c.bb || 0) + (c.hbp || 0) + (c.sf || 0);
          const opsInc = parseFloat(calcRates(c).ops) || 0;
          achieved = paInc >= 443 || (paInc >= 300 && opsInc >= 0.800);
        }
      }
      if (achieved && inc.bonusAmount > 0) {
        player.salary = Math.max(player.salary, inc.originalOfferSalary || player.salary);
        player.funds = getFunds() + inc.bonusAmount;
        player.totalSalary += inc.bonusAmount;
        expiredPrefix += `<span style="color: #b45309; font-weight: bold;">🎯【出来高達成 +${formatMoney(inc.bonusAmount)}円】</span> `;
        recordCareerHighlight(`🎯 出来高契約の目標を達成し、ボーナス ${formatMoney(inc.bonusAmount)}円 を獲得！`);
      } else {
        expiredPrefix += `<span style="color: #64748b;">（出来高未達）</span> `;
      }
    }

    const renewal = calculateNPBContractRenewal(player, c, titles, { justExpiredMultiYear });
    const warEvalLine = (typeof renewal.seasonWar === "number")
      ? `📊 査定評価：今季WAR ${renewal.seasonWar.toFixed(1)}（加重WAR ${(renewal.weightedWar ?? renewal.seasonWar).toFixed(1)}）`
      : "";
    const warEvalTag = warEvalLine ? ` <span style="color:#475569; font-size:12px;">${warEvalLine}</span>` : "";
    if (renewal.exceedsReductionLimit) {
      const limitPct = curSal > 10000 ? 40 : 25;
      const actualCutPct = curSal > 0 ? Math.round(((curSal - renewal.newSalary) / curSal) * 100) : limitPct;
      const cutDecision = await triggerEvent({
        title: `📉 減額制限（${limitPct}%）超えのダウン提示`,
        text: `【現行】${formatMoney(curSal)}円 ➔ 【提示】${formatMoney(renewal.newSalary)}円（-${actualCutPct}%）\n【市場評価】${formatMoney(renewal.marketValue)}円${warEvalLine ? `\n${warEvalLine}` : ""}\n減額制限を超える提示を受け入れて残留するか、自由契約を選べます。`,
        choices: [
          { label: `🤝 提示（${formatMoney(renewal.newSalary)}円 / -${actualCutPct}%）で残留する`, value: "stay" },
          { label: "🚪 拒否して自由契約を選ぶ", value: "free_agent" }
        ]
      });

      if (cutDecision === "free_agent") {
        return {
          old: curSal,
          new: renewal.newSalary,
          diff: renewal.diff,
          exceedsReductionLimit: true,
          choseFreeAgentByCut: true,
          evaluation: renewal.marketValue,
          logStr: `${expiredPrefix}<span style="color: #c53030; font-weight: bold;">減額制限超えの提示を拒否し自由契約を選択</span>${warEvalTag}`
        };
      }
      newSalary = renewal.newSalary;
      logEventStr = `<span style="color: #c53030; font-weight: bold;">▼ ${formatMoney(curSal - newSalary)} ダウン（-${actualCutPct}% / 減額制限${limitPct}%超えで残留合意）</span>`;
      return { old: curSal, new: newSalary, diff: newSalary - curSal, exceedsReductionLimit: true, choseFreeAgentByCut: false, evaluation: renewal.marketValue, logStr: expiredPrefix + logEventStr + warEvalTag };
    }

    newSalary = renewal.newSalary;
    if (player.leagueMode === "KBO" && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO"))) {
      player.kboYearsCount = (player.kboYearsCount || 1) + 1;
      if (player.kboSlotType === "ASIA_QUARTER") {
        let canPromoteForeign = titles.length > 0;
        if (!canPromoteForeign) {
          if (player.isPitcher) {
            const eraP = parseFloat(calcPitcherRates(c).era);
            canPromoteForeign = !isNaN(eraP) && eraP <= 2.85 && ((c.ipOuts || 0) >= 300 || (c.g || 0) >= 45);
          } else {
            const paP = (c.ab || 0) + (c.bb || 0) + (c.hbp || 0) + (c.sf || 0);
            const opsP = parseFloat(calcRates(c).ops) || 0;
            canPromoteForeign = paP >= 300 && opsP >= 0.880;
          }
        }
        if (canPromoteForeign) {
          const foreignPromotedSal = Math.max(8000, Math.min(15500, Math.round((renewal.uncappedSalary || 9500) / 100) * 100));
          const acceptPromo = await showConfirmModal(
            "🇰🇷 【KBO特別昇格】一般外国人枠への切り替え提示！",
            `今季の圧倒的な活躍を受け、球団は「アジアクオーター枠（年+10万ドル上限）」ではなく、より大型契約が可能な【一般外国人選手枠（上限100万ドル＝約1.55億円）】へ切り替えて引き留めたいと申し出ています！\n\n【提示年俸】 ${formatMoney(foreignPromotedSal)}円\n（※アジア枠上限時: ${formatMoney(newSalary)}円）`,
            `💰 一般外国人枠へ昇格して契約（${formatMoney(foreignPromotedSal)}円）`,
            `📌 アジア枠のまま契約する（${formatMoney(newSalary)}円）`
          );
          if (acceptPromo) {
            player.kboSlotType = "FOREIGN";
            newSalary = foreignPromotedSal;
            recordCareerHighlight(`🇰🇷 KBOでの大活躍により、アジア枠から一般外国人選手枠へ昇格契約（年俸${formatMoney(newSalary)}円）。`);
            logEventStr = `<span style="color: #0f766e; font-weight: bold;">🇰🇷 【KBO一般外国人枠へ昇格！】 </span>`;
          }
        }
      }
      if (player.kboSlotType === "ASIA_QUARTER" && newSalary >= getKboSalaryCap(player)) {
        logEventStr += `<span style="color:#0f766e; font-size:12px;">💬「KBOアジア枠${player.kboYearsCount}年目の上限規定（${formatMoney(newSalary)}円）満額での再契約提示」</span> `;
      }
    }
    if (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, player.leagueMode) && (player.age || 25) >= 35) {
      logEventStr += `<span style="color:#64748b; font-size:12px;">💬「実績は十分だが年齢面のリスクを考慮し、単年・抑えめの条件で提示」</span> `;
    }
    if (renewal.multiYearOffer) {
      const mo = renewal.multiYearOffer;
      const faStatusText = player.leagueMode === "NPB" ? formatFAStatusForMultiYearOffer() : `${player.leagueMode}複数年契約`;
      const isNearFA = player.leagueMode === "NPB" && (player.hasDomesticFA || ((player.faRequirementDays || 1160) - (player.faTotalDays || 0)) <= 290);
      const singleBtnLabel = isNearFA ? "🔥 単年勝負で来オフFA市場に賭ける" : "🔥 単年契約にする";
      const multiLockNote = player.leagueMode === "NPB" ? "※契約期間中はFA・ポスティング移籍不可" : "※契約期間中はFA・他球団移籍不可";
      const acceptMulti = await showConfirmModal(
        "🎉 複数年契約オファー",
        `【${mo.years}年・年俸${formatMoney(mo.annualSalary)}円（総額${formatMoney(mo.annualSalary * mo.years)}円）】\n（単年契約の場合：年俸${formatMoney(renewal.newSalary)}円）\n\n${faStatusText}\n${multiLockNote}`,
        `📝 ${mo.years}年契約を結ぶ`,
        singleBtnLabel
      );
      if (acceptMulti) {
        newSalary = mo.annualSalary;
        player.contractYearsLeft = mo.years;
        player.contractAnnualSalary = mo.annualSalary;
        player.isMultiYearContract = mo.years >= 2;
        logEventStr = `<span style="color: #805ad5; font-weight: bold;">🎉 【大型契約】 ${mo.years}年 総額${formatMoney(mo.annualSalary * mo.years)}円 の複数年契約を締結！</span>`;
      } else {
        const faBetTxt = isNearFA ? "来オフのFA市場を見据えて単年勝負を選択！" : `複数年オファーを固辞し、単年契約（年俸${formatMoney(newSalary)}円）を選択！`;
        logEventStr = `<span style="color: #2b6cb0; font-weight: bold;">🔥 【単年勝負】 ${faBetTxt}</span>`;
      }
    }

    let salaryDiff = newSalary - curSal;
    const evalReasonText = buildSalaryEvalReason(player, c, titles, salaryDiff);
    const didSignMulti = player.isMultiYearContract && player.contractYearsLeft >= 2;
    const canOfferHoldout = !didSignMulti && (curSal >= 1000 || newSalary >= 1000) && !(typeof isFastForwardMode !== "undefined" && isFastForwardMode);

    // 大台突破判定ヘルパー（1億・2億・3億・5億・10億）
    const prevPeakForMilestone = Math.max(curSal, player.careerPeakSalary || 0);
    const getMilestoneHit = (salVal) => {
      const milestones = [
        { val: 100000, label: "10億円" },
        { val: 50000,  label: "5億円" },
        { val: 30000,  label: "3億円" },
        { val: 20000,  label: "2億円" },
        { val: 10000,  label: "1億円" }
      ];
      return milestones.find(m => salVal >= m.val && prevPeakForMilestone < m.val) || null;
    };

    if (canOfferHoldout) {
      const diffLabel = salaryDiff > 0
        ? `▲ ${formatMoney(salaryDiff)} アップ`
        : (salaryDiff < 0 ? `▼ ${formatMoney(Math.abs(salaryDiff))} ダウン` : "現状維持");
      const milestonePreview = getMilestoneHit(newSalary);
      const titleBonusBanner = titles.length > 0
        ? `\n👑 【タイトル特別査定】 ${titles.map(t => t.name).join("・")} の実績が評価に反映！`
        : "";
      const milestoneBanner = milestonePreview
        ? `\n🎉 【大台突破！】 初の年俸 ${milestonePreview.label} プレーヤー到達の提示です！`
        : "";
      const contractChoices = [
        { label: `🤝 サインする（${formatMoney(newSalary)}円）`, value: "sign" },
        { label: "🔥 保留して再交渉する", value: "holdout" }
      ];
      const isVetOrInjuryComeback = (player.age || 25) >= 33 || (player.seasonInjuryGames || 0) >= 25;
      if (player.leagueMode === "NPB" && newSalary >= 2000 && (salaryDiff >= 0 || isVetOrInjuryComeback)) {
        const incBase = Math.round((newSalary * (isVetOrInjuryComeback ? 0.88 : 0.93)) / 100) * 100;
        const incBonus = Math.round((newSalary * (isVetOrInjuryComeback ? 0.28 : 0.22)) / 100) * 100;
        contractChoices.push({
          label: `🎯 出来高契約（基本${formatMoney(incBase)}円＋達成時+${formatMoney(incBonus)}円）`,
          value: "incentive"
        });
      }

      const holdoutChoice = await triggerEvent({
        title: milestonePreview ? `🎉 契約更改（${milestonePreview.label}突破提示）` : "💼 契約更改",
        text: `現行：${formatMoney(curSal)}円 ➔ 提示：${formatMoney(newSalary)}円（${diffLabel}）\n査定：${evalReasonText}${warEvalLine ? `\n${warEvalLine}` : ""}${titleBonusBanner}${milestoneBanner}`,
        choices: contractChoices
      });

      if (holdoutChoice === "incentive") {
        const incBase = Math.round((newSalary * (isVetOrInjuryComeback ? 0.88 : 0.93)) / 100) * 100;
        const incBonus = Math.round((newSalary * (isVetOrInjuryComeback ? 0.28 : 0.22)) / 100) * 100;
        const origOfferSal = newSalary;
        newSalary = incBase;
        salaryDiff = newSalary - curSal;
        player.pendingIncentiveBonus = {
          bonusAmount: incBonus,
          originalOfferSalary: origOfferSal,
          targetLabel: player.isPitcher ? "規定投球回 / 50登板 / タイトル" : "100試合出場 / 規定打席 / OPS.800"
        };
        logEventStr = `<span style="color: #b45309; font-weight: bold;">🎯 【出来高契約】 基本年俸${formatMoney(newSalary)}円＋出来高最大+${formatMoney(incBonus)}円（目標: ${player.pendingIncentiveBonus.targetLabel}）</span>`;
      } else if (holdoutChoice === "holdout") {
        let holdProb = 0.42;
        if (renewal.marketValue > newSalary) holdProb += 0.22;
        if (titles.length > 0) holdProb += 0.15;
        if ((player.managerTrust || 50) >= 70) holdProb += 0.10;
        if (salaryDiff < 0) holdProb -= 0.10;

        if (Math.random() < Math.max(0.20, Math.min(0.85, holdProb))) {
          const boostRate = 0.05 + Math.random() * 0.05;
          const unit = newSalary < 1000 ? 50 : 100;
          const boosted = Math.max(newSalary + unit, Math.round((newSalary * (1 + boostRate)) / unit) * unit);
          const extraGain = boosted - newSalary;
          newSalary = boosted;
          salaryDiff = newSalary - curSal;
          await showAlertModal(
            "✨ 保留交渉成功・上乗せ合意！",
            `粘り強い交渉の末、球団から +${formatMoney(extraGain)}円 の上乗せを引き出しました！\n【合意年俸】 ${formatMoney(newSalary)}円`,
            "サインする"
          );
          logEventStr = `<span style="color: #2f855a; font-weight: bold;">🔥 【保留交渉成功】 ${formatMoney(newSalary)}円（${salaryDiff >= 0 ? `▲ ${formatMoney(salaryDiff)}` : `▼ ${formatMoney(Math.abs(salaryDiff))}`} / 査定: ${evalReasonText}）</span>`;
        } else {
          const secondHoldChoice = await triggerEvent({
            title: "💬 1回目の保留交渉は平行線",
            text: `球団側の査定は固く、1回目の保留交渉では上乗せが認められませんでした。\n\n・提示年俸：${formatMoney(newSalary)}円（現行：${formatMoney(curSal)}円 / 市場評価目安：${formatMoney(renewal.marketValue)}円）\n\n提示額で折れてサインするか、さらに納得せず再保留して年をまたぐ【越年交渉（自費キャンプ覚悟）】へ突入するかを選択してください。`,
            choices: [
              { label: `🤝 提示額で折れてサインする（${formatMoney(newSalary)}円）`, value: "accept" },
              { label: "🔥 納得せず再保留（越年交渉へ突入）", value: "over_year" }
            ]
          });

          if (secondHoldChoice === "over_year") {
            const mktGapRatio = newSalary > 0 ? Math.max(0, (renewal.marketValue - newSalary) / newSalary) : 0;
            const overYearWinProb = Math.max(
              0.25,
              Math.min(0.40, 0.25 + Math.min(0.12, mktGapRatio * 0.45) + (titles.length > 0 ? 0.03 : 0))
            );
            if (Math.random() < overYearWinProb) {
              const overBoostRate = 0.08 + Math.random() * 0.06;
              const unitOY = newSalary < 1000 ? 50 : 100;
              const boostedOY = Math.max(newSalary + unitOY, Math.round((newSalary * (1 + overBoostRate)) / unitOY) * unitOY);
              const extraOY = boostedOY - newSalary;
              newSalary = boostedOY;
              salaryDiff = newSalary - curSal;
              await showAlertModal(
                "🌅 越年交渉・粘り勝ち上乗せ合意！",
                `年をまたいだ長期交渉の末、球団側が折れて +${formatMoney(extraOY)}円（+${Math.round(overBoostRate * 100)}%）の上乗せを勝ち取りました！\n【合意年俸】 ${formatMoney(newSalary)}円`,
                "サインしてキャンプへ"
              );
              recordCareerHighlight(`🔥 年俸更改で越年交渉へ突入し、粘り勝ちの上乗せ合意（年俸${formatMoney(newSalary)}円）。`);
              logEventStr = `<span style="color: #2f855a; font-weight: bold;">🔥 【越年交渉・粘り勝ち！】 ${formatMoney(newSalary)}円（+${formatMoney(extraOY)}上乗せ / ${salaryDiff >= 0 ? `▲ ${formatMoney(salaryDiff)}` : `▼ ${formatMoney(Math.abs(salaryDiff))}`}）</span>`;
            } else {
              const initialOfferOY = newSalary;
              const unitOY = initialOfferOY < 1000 ? 50 : 100;
              const useSlightCut = initialOfferOY >= 1500 && Math.random() < 0.45;
              if (useSlightCut) {
                newSalary = Math.max(420, Math.round((initialOfferOY * (0.95 + Math.random() * 0.02)) / unitOY) * unitOY);
              }
              salaryDiff = newSalary - curSal;
              player.managerTrust = Math.max(10, (player.managerTrust || 50) - 8);
              player.fanSupport = Math.max(10, (player.fanSupport || 50) - 6);
              const settledDescOY = newSalary < initialOfferOY
                ? `当初提示額から微減となる ${formatMoney(newSalary)}円`
                : `当初提示額の ${formatMoney(newSalary)}円`;
              await showAlertModal(
                "⛺ 【越年交渉決裂】1月末の自費キャンプ突入！",
                `年明けの越年交渉も平行線のまま決裂し、ついに【1月末の自費キャンプ突入】という異例の事態となりました。\n世論と首脳陣の心証は厳しく（監督信頼 -8 / ファン支持 -6）、最終的に${settledDescOY}で合意しました。`,
                "苦渋のサインをする"
              );
              recordCareerHighlight(`⛺ 契約更改が越年決裂し1月末の自費キャンプ突入、${settledDescOY}で合意。`);
              logEventStr = `<span style="color: #c53030; font-weight: bold;">⛺ 【越年決裂・1月末自費キャンプ】 ${formatMoney(newSalary)}円（監督信頼-8・ファン支持-6 / 査定: ${evalReasonText}）</span>`;
            }
          } else {
            player.managerTrust = Math.max(15, (player.managerTrust || 50) - 3);
            await showAlertModal(
              "💬 提示額で折れてサイン",
              `再保留には踏み切らず、当初の提示額 ${formatMoney(newSalary)}円 で更改しました（監督信頼 -3）。`,
              "サインする"
            );
            logEventStr = `<span style="color: #744210; font-weight: bold;">💬 【保留後サイン】 ${formatMoney(newSalary)}円（査定: ${evalReasonText}）</span>`;
          }
        }
      }
    }

    const finalMilestone = getMilestoneHit(newSalary);
    let milestonePrefix = "";
    if (finalMilestone && player.leagueMode === "NPB") {
      milestonePrefix = `<span style="color: #b45309; font-weight: bold;">🎉【${finalMilestone.label}突破】</span> `;
      recordCareerHighlight(`💰 契約更改で年俸 ${formatMoney(newSalary)}円 に到達し、初の【${finalMilestone.label}】の大台を突破！`);
    }

    if (logEventStr === "") {
      if (salaryDiff > 0) logEventStr = `<span style="color: #2f855a; font-weight: bold;">▲ ${formatMoney(salaryDiff)} アップ（査定: ${evalReasonText}）</span>`;
      else if (salaryDiff < 0) logEventStr = `<span style="color: #c53030; font-weight: bold;">▼ ${formatMoney(Math.abs(salaryDiff))} ダウン（査定: ${evalReasonText}）</span>`;
      else logEventStr = `<span>現状維持（査定: ${evalReasonText}）</span>`;
    }
    return { old: curSal, new: newSalary, diff: salaryDiff, exceedsReductionLimit: false, choseFreeAgentByCut: false, evaluation: renewal.marketValue, logStr: expiredPrefix + milestonePrefix + logEventStr + warEvalTag };
  }

  if (!isFixedMultiYear) {
    if (diff > 0) {
      let raiseRatio = 0.55;
      if (evaluation >= curSal * 2.0) raiseRatio = 0.70;
      if (titles.length > 0) raiseRatio = Math.min(0.85, raiseRatio + 0.10);

      let rawIncrease = diff * raiseRatio;

      // 現実的な年俸上昇キャップ（若手の異常急騰を防止）
      if (!isMLB) {
        if (curSal < 2000) {
          rawIncrease = Math.min(rawIncrease, curSal * 1.6);
        } else if (curSal < 10000) {
          const maxMult = titles.length > 0 ? 1.1 : 0.75;
          rawIncrease = Math.min(rawIncrease, Math.max(2500, curSal * maxMult));
        }
      }

      newSalary = curSal + rawIncrease;
      
      const multiYearProb = player.fanSupport >= 75 ? 0.45 : 0.30;
      const multiYearThresh = isMLB ? 60000 : 25000;
      if (evaluation >= multiYearThresh && player.age >= 25 && player.age <= 38 && Math.random() < multiYearProb) {
        const perfLevel = titles.length > 0 ? 3 : (evaluation >= multiYearThresh * 1.5 ? 2 : 1);
        const maxOfferYears = isMLB
          ? (evaluation >= 450000 && player.age <= 28 ? 10 : (evaluation >= 300000 && player.age <= 30 ? 8 : 6))
          : 5;
        const years = calcOfferContractYears({
          age: player.age,
          avgAbility,
          perfLevel,
          minYears: 2,
          maxYears: maxOfferYears
        });
        const offeredAnnual = Math.round(newSalary / 10) * 10;
        const restrictNote = isMLB ? "FA移籍・NPB復帰" : "FA・ポスティング移籍";
        const faStatusText = formatFAStatusForMultiYearOffer();
        const acceptMulti = await showConfirmModal(
          "🎉 複数年契約オファー",
          `【${years}年・年俸${formatMoney(offeredAnnual)}円（総額${formatMoney(offeredAnnual * years)}円）】\n\n${faStatusText}\n※契約期間中は${restrictNote}不可`,
          `📝 ${years}年契約を結ぶ`,
          "🔥 単年契約にする"
        );
        if (acceptMulti) {
          player.contractYearsLeft = years;
          player.contractAnnualSalary = offeredAnnual;
          player.isMultiYearContract = years >= 2;
          logEventStr = `<span style="color: #805ad5; font-weight: bold;">🎉 【大型契約】 ${years}年 総額${formatMoney(player.contractAnnualSalary * years)}円 の複数年契約を締結！</span>`;
        } else {
          logEventStr = `<span style="color: #2b6cb0; font-weight: bold;">🔥 【単年契約】 複数年オファーを固辞し、単年契約（年俸${formatMoney(offeredAnnual)}円）を選択！</span>`;
        }
      }
    } else {
      const minSal = isMLB ? 10000 : 500;
      const isProtectedVetNeg = isMLB && vetPedNeg.hasStrongMlbPedigree && (player.age || 25) <= 38 && avgAbility >= 52;
      const maxDownRatio = isProtectedVetNeg
        ? (vetPedNeg.isMlbLegendTier ? 0.25 : 0.32)
        : (curSal > 10000 ? 0.40 : 0.25);
      const desiredDown = Math.abs(diff) * 0.45;
      const limitDown = curSal * maxDownRatio;
      const exceedsReductionLimit = !isMLB && curSal >= 2000 && desiredDown > limitDown;
      const actualDown = Math.min(desiredDown, limitDown);
      const vetFloorNeg = isProtectedVetNeg
        ? Math.min(curSal, vetPedNeg.isMlbLegendTier ? ((player.age || 25) <= 36 ? 45000 : 30000) : ((player.age || 25) <= 36 ? 25000 : 18000))
        : minSal;
      newSalary = Math.max(minSal, vetFloorNeg, curSal - actualDown);

      if (exceedsReductionLimit) {
        const limitSalary = Math.round(newSalary / 10) * 10;
        const uncappedSalary = Math.max(minSal, Math.round((curSal - desiredDown) / 10) * 10);
        const limitPct = curSal > 10000 ? 40 : 25;
        const cutDecision = await triggerEvent({
          title: `📉 契約更改：減額制限（${limitPct}%）超えの大幅ダウン提示`,
          text: `今季の成績を踏まえ、球団から野球協約の減額制限（${limitPct}%）を超える大幅減俸の査定が示されました。\n\n【現行年俸】 ${formatMoney(curSal)}円\n【減額制限いっぱいの提示】 ${formatMoney(limitSalary)}円（-${limitPct}%）\n【球団の制限超え査定目安】 ${formatMoney(uncappedSalary)}円\n\n減額制限いっぱいの提示で残留するか、提示を拒否して自由契約（他球団移籍・トライアウト）を選ぶことができます。`,
          choices: [
            { label: `🤝 減額制限いっぱいの提示（${formatMoney(limitSalary)}円）で残留する`, value: "stay" },
            { label: "🚪 提示を拒否して自由契約を選ぶ", value: "free_agent" }
          ]
        });

        if (cutDecision === "free_agent") {
          return {
            old: curSal,
            new: limitSalary,
            diff: limitSalary - curSal,
            exceedsReductionLimit: true,
            choseFreeAgentByCut: true,
            evaluation,
            logStr: `${expiredPrefix}<span style="color: #c53030; font-weight: bold;">減額制限超えの提示を拒否し自由契約を選択</span>`
          };
        }
        newSalary = limitSalary;
        logEventStr = `<span style="color: #c53030; font-weight: bold;">▼ ${formatMoney(curSal - limitSalary)} ダウン（減額制限${limitPct}%いっぱいで残留合意）</span>`;
      }
    }
  }
  
  newSalary = Math.round(newSalary / 10) * 10;
  const salaryDiff = newSalary - curSal;
  
  if (logEventStr === "") {
    if (salaryDiff > 0) logEventStr = `<span style="color: #2f855a; font-weight: bold;">▲ ${formatMoney(salaryDiff)} アップ</span>`;
    else if (salaryDiff < 0) logEventStr = `<span style="color: #c53030; font-weight: bold;">▼ ${formatMoney(Math.abs(salaryDiff))} ダウン</span>`;
    else logEventStr = `<span>現状維持</span>`;
  }

  return { old: curSal, new: newSalary, diff: salaryDiff, exceedsReductionLimit: false, choseFreeAgentByCut: false, evaluation, logStr: expiredPrefix + logEventStr };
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

  const rounded = Math.round(score);
  const tier = rounded >= 76 ? "特" : (rounded >= 66 ? "高" : (rounded >= 55 ? "中" : "低"));
  return { score: rounded, tier };
}

/**
 * NPB・KBO・CPBL→MLB挑戦時の契約形態・契約金・年俸・契約年数算出（2026年基準）
 */
function calculateMlbChallengeOffer(p = player, opts = {}) {
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const age = p.age || 25;
  const homeCountry = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const isIntlAmateurSubject = homeCountry !== "US" && !p.hasPlayedMLB && p.mlbDraftRound == null;
  // 独立リーグ・兵役行を除いた NPB / KBO / CPBL 実働完了年数でプロ年数を算出
  const isMilTeamName = (tn) => {
    const s = String(tn || "");
    return s.includes("尚武") || s.includes("兵役") || s.includes("一般現役兵");
  };
  const proHistYearsSet = new Set();
  if (Array.isArray(p.history)) {
    p.history.forEach((h, idx) => {
      if (!h || isMilTeamName(h.teamName)) return;
      const lg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
      if (lg === "NPB" || lg === "KBO" || lg === "CPBL") {
        proHistYearsSet.add(h.year != null ? h.year : `idx_${idx}`);
      }
    });
  }
  const cubaDomesticProYrs = (homeCountry === "CU" && p.cuDefected) ? (p.cubaDomesticYears || 0) : 0;
  const proYears = (proHistYearsSet.size > 0
    ? proHistYearsSet.size
    : ((p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP") ? 0 : (p.proYears ?? p.proYear ?? p.kboYearsCount ?? p.cpblServiceYears ?? 0))) + cubaDomesticProYrs;
  const originLeague = p.leagueMode === "KBO" ? "KBO" : (p.leagueMode === "CPBL" ? "CPBL" : "NPB");
  const lastTitles = Array.isArray(opts.lastTitles) ? opts.lastTitles : [];
  const hasTitles = lastTitles.length > 0 || (p.totalTitles || 0) > 0;
  const isRestrictedIntlAmateur = isIntlAmateurSubject && ((age < 25) || (proYears < 6));
  const agentMultCh = getAgentSalaryMultiplier(p);
  const unprovenMlb3A = isNpbUnprovenForMlb3A(p, opts.lastSeasonStats || null);

  if (unprovenMlb3A) {
    const targetMinLvl = ovr >= 55 ? "2A" : "1A";
    const minSalUnp = targetMinLvl === "2A" ? 500 : 420;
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
      minSal: 800,
      maxSal: 800,
      majorSalary: 12000,
      minorSalary: 800,
      signingBonus,
      minBonus,
      maxBonus,
      hasOptOut: false,
      optOutYear: 0,
      mlbOptOutAfterYear1: false,
      hasNTC: false,
      contractBadge: "🌱 マイナー契約（3A）",
      salDisp: `1年 メジャー時1.2億円 / 3A時800万円（契約金${formatMoney(signingBonus)}円）`
    };
  }

  // 満25歳以上 かつ プロ6年以上（34〜36歳でも高能力・実績組は1〜2年のメジャー保証契約を解禁）
  const isBaseMajorAgeEligible = age < 34 && (
    (originLeague === "NPB" && ovr >= 64) ||
    (originLeague === "KBO" && ovr >= 65) ||
    (originLeague === "CPBL" && ovr >= 65)
  );
  const isVetMajorEligible = age >= 34 && age <= 36 && (
    (originLeague === "NPB" && (ovr >= 68 || hasTitles)) ||
    ((originLeague === "KBO" || originLeague === "CPBL") && ovr >= 70)
  );
  const isMajorEligible = isBaseMajorAgeEligible || isVetMajorEligible;

  if (isMajorEligible) {
    let minSal = 30000;
    let maxSal = 90000;
    let majorSalary = 45000;
    let years = 2;

    if (originLeague === "NPB") {
      if (ovr >= 78 || (ovr >= 75 && hasTitles)) {
        minSal = 250000; maxSal = 450000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((250000 + Math.max(0, ovr - 75) * 22000 + (hasTitles ? 25000 : 0)) / 1000) * 1000));
        years = age <= 28 ? 7 : (age <= 30 ? 5 : 4);
      } else if (ovr >= 70) {
        minSal = 100000; maxSal = 220000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((100000 + Math.max(0, ovr - 70) * 15000 + (hasTitles ? 15000 : 0)) / 1000) * 1000));
        years = age <= 29 ? 5 : (age <= 31 ? 4 : 3);
      } else {
        minSal = 30000; maxSal = 90000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((30000 + Math.max(0, ovr - 64) * 10000) / 500) * 500));
        years = ovr >= 67 ? 3 : (ovr >= 65 ? 2 : 1);
      }
    } else if (originLeague === "KBO") {
      if (ovr >= 72) {
        minSal = 120000; maxSal = 280000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((120000 + Math.max(0, ovr - 72) * 18000 + (hasTitles ? 15000 : 0)) / 1000) * 1000));
        years = age <= 29 ? 6 : (age <= 31 ? 5 : 4);
      } else {
        minSal = 45000; maxSal = 90000;
        majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((45000 + Math.max(0, ovr - 65) * 7000) / 500) * 500));
        years = ovr >= 68 ? 4 : (ovr >= 66 ? 3 : 2);
      }
    } else {
      minSal = 15000; maxSal = 45000;
      majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((15000 + Math.max(0, ovr - 65) * 4000 + (hasTitles ? 4000 : 0)) / 500) * 500));
      years = ovr >= 69 ? 2 : 1;
    }

    if (age >= 34) {
      const vetAgeDisc = age === 34 ? 0.85 : (age === 35 ? 0.75 : 0.65);
      majorSalary = Math.max(15000, Math.round((majorSalary * vetAgeDisc) / 500) * 500);
      minSal = Math.max(15000, Math.round((minSal * vetAgeDisc) / 500) * 500);
      maxSal = Math.max(minSal, Math.round((maxSal * vetAgeDisc) / 500) * 500);
      years = age >= 36 ? 1 : Math.min(2, Math.max(1, years));
    }

    let hasOptOut = false;
    let optOutYear = 0;
    let mlbOptOutAfterYear1 = false;
    if (years >= 3 && majorSalary >= 150000 && Math.random() < 0.70) {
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

  // B. スプリット契約（OVR 58〜63、または34歳以上のベテランでOVR 58+、CPBL除く）
  if (originLeague !== "CPBL" && ovr >= 58) {
    const minSal = 12000;
    const maxSal = 25000;
    const majorSalary = Math.max(minSal, Math.min(maxSal, Math.round((12000 + Math.max(0, ovr - 58) * 2200) / 500) * 500));
    const minorSalary = Math.max(1500, Math.min(3500, Math.round((1500 + Math.max(0, ovr - 58) * 350) / 100) * 100));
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

  // C. マイナー契約・招待選手（NRI）
  const minSalNri = 12000;
  const maxSalNri = 18000;
  const majorSalaryNri = Math.max(minSalNri, Math.min(maxSalNri, Math.round((12000 + Math.max(0, ovr - 50) * 500) / 500) * 500));
  const minorSalaryNri = Math.max(1000, Math.min(2500, Math.round((1000 + Math.max(0, ovr - 48) * 140) / 100) * 100));
  return {
    isRestrictedIntlAmateur: false,
    originLeague,
    contractType: "MINOR_INVITE",
    contractCategory: "MINOR_NRI",
    startStatus: "MINORS",
    offeredMinorLevel: "3A",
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
    contractBadge: "🌱 マイナー契約（3A）",
    salDisp: `1年 メジャー時${formatMoney(majorSalaryNri)}円 / マイナー時${formatMoney(minorSalaryNri)}円`
  };
}

function buildMlbOfferTerms(lastSeasonStats, lastTitles, customMult = null, routeLabel = "") {
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const hasRecentTitles = Array.isArray(lastTitles) && lastTitles.length > 0;
  let perfBonus = 0;
  let lowOpsMlbMult = 1.0;
  let hasSlumpOrLowSample = false;
  let hasOverwhelmingCreds = hasRecentTitles;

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
        }
      } else {
        if (ipOutsLast < 240 || (!isNaN(eraNum) && eraNum >= 3.85)) hasSlumpOrLowSample = true;
        if (ipOutsLast >= 400 && !isNaN(eraNum) && eraNum <= 2.85 && ((player.stats?.velocity || 0) >= 75 || (lastSeasonStats.so || 0) >= 150)) {
          hasOverwhelmingCreds = true;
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
  const relieverFaMarketMult = (isMlbFaMarket && isRelieverMlb) ? (isStrongCloserCreds ? 0.82 : 0.68) : 1.0;
  const baseAnnual = isMlbFaMarket
    ? Math.max(15000, calcMlbMarketAnnualSalary(lastSeasonStats, lastTitles || []) * lowOpsMlbMult * relieverFaMarketMult)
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
    const vetDecay = isStrongMlbVetStay
      ? (vetPedMlbOffer.isMlbLegendTier ? (ageCurMlb >= 36 ? 0.78 : 0.88) : (ageCurMlb >= 36 ? 0.68 : 0.80))
      : (ageCurMlb >= 36
        ? Math.max(0.45, 0.60 - (ageCurMlb - 36) * 0.05)
        : Math.max(0.70, 0.80 - (ageCurMlb - 33) * 0.05));
    rawEstSalary = Math.round((rawEstSalary * vetDecay) / 100) * 100;
    const vetStayCap = isStrongMlbVetStay && vetPedMlbOffer.isMlbLegendTier
      ? (ageCurMlb >= 36 ? 260000 : 380000)
      : (ageCurMlb >= 36
        ? (hasRecentTitles ? 280000 : (avgAbility >= 64 && !hasSlumpOrLowSample ? 180000 : 100000))
        : (hasRecentTitles ? 420000 : (avgAbility >= 64 && !hasSlumpOrLowSample ? 280000 : 180000)));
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
    const chOffer = calculateMlbChallengeOffer(player, { routeLabel, lastSeasonStats, lastTitles });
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

  const isUnder25Posting = isPostingMove && player.age < 25;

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
    minorSalary = 1800;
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
        const minSalZ = Math.max(2000, Math.min(5000, Math.round(((2200 + Math.max(0, avgAbility - 54) * 280) * teamVarLow) / 100) * 100));
        const majCapZ = avgAbility >= 65 ? 28000 : 25000;
        const majSalZ = Math.max(13000, Math.min(majCapZ, Math.round(((14000 + Math.max(0, avgAbility - 54) * 1000) * teamVarLow) / 500) * 500));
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
        ? (lowLvlTarget === "2A" ? 500 : 420)
        : Math.max(2000, Math.min(3500, Math.round(((2000 + Math.max(0, avgAbility - 50) * 120) * teamVarLow) / 100) * 100));
      const majSalNriZ = Math.max(12000, Math.min(22000, Math.round(((13000 + Math.max(0, avgAbility - 50) * 600) * teamVarLow) / 500) * 500));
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
    const mVar = customMult !== null ? 1.0 : (0.90 + Math.random() * 0.20);
    if (player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
    const agentFaMult = getAgentSalaryMultiplier(player);

    if (projWAR <= 0.15 && avgAbility < 57 && !(vetPedMlbOffer.hasStrongMlbPedigree && faAgeM <= 38 && avgAbility >= 51)) {
      const isSplitM = projWAR >= -0.25;
      const majSalM = Math.max(12000, Math.min(24000, Math.round((14000 + Math.max(0, avgAbility - 50) * 1200) / 500) * 500));
      const minSalM = isSplitM ? 2400 : 1400;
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
    const roleFactorFa = isRelieverMlb ? (isStrongCloserCreds ? 0.85 : 0.68) : 1.00;
    const ageFaFactor = faAgeM >= 37 ? 0.64 : (faAgeM >= 35 ? 0.76 : (faAgeM >= 33 ? 0.88 : (faAgeM <= 28 ? 1.08 : 1.00)));
    const ovrFactorFa = Math.max(0.75, Math.min(1.25, 0.92 + (avgAbility - 60) * 0.015));
    const styleFaMult = offerStyle === "SHORT_HIGH" ? 1.12 : (offerStyle === "LONG_STABLE" ? 0.92 : 1.00);

    let minAav = 15000, maxAav = 50000, minYrsFa = 1, maxYrsFa = 1, rawFaCenter = 30000;
    if (effWar >= 4.8) {
      minAav = 350000; maxAav = 800000;
      rawFaCenter = 350000 + (effWar - 4.8) * 125000;
      if (faAgeM <= 28) { minYrsFa = 9; maxYrsFa = 13; }
      else if (faAgeM <= 31) { minYrsFa = 6; maxYrsFa = 9; }
      else if (faAgeM <= 33) { minYrsFa = 4; maxYrsFa = 6; }
      else if (faAgeM <= 35) { minYrsFa = 2; maxYrsFa = 3; }
      else { minYrsFa = 1; maxYrsFa = 2; }
    } else if (effWar >= 2.5) {
      minAav = 150000; maxAav = 350000;
      rawFaCenter = 150000 + ((effWar - 2.5) / 2.3) * 195000;
      if (faAgeM <= 28) { minYrsFa = 4; maxYrsFa = 6; }
      else if (faAgeM <= 31) { minYrsFa = 3; maxYrsFa = 5; }
      else if (faAgeM <= 33) { minYrsFa = 2; maxYrsFa = 4; }
      else if (faAgeM <= 35) { minYrsFa = 2; maxYrsFa = 3; }
      else { minYrsFa = 1; maxYrsFa = 2; }
    } else if (effWar >= 1.1 || (isRelieverMlb && effWar >= 0.70)) {
      minAav = 50000; maxAav = 150000;
      const semiRatio = Math.max(0, Math.min(1, (effWar - 0.70) / 1.80));
      rawFaCenter = 50000 + semiRatio * 95000;
      if (faAgeM <= 29) { minYrsFa = 2; maxYrsFa = 4; }
      else if (faAgeM <= 33) { minYrsFa = 2; maxYrsFa = 3; }
      else { minYrsFa = 1; maxYrsFa = 2; }
    } else {
      minAav = 15000; maxAav = 50000;
      const benchRatio = Math.max(0, Math.min(1, (effWar - 0.15) / 0.95));
      rawFaCenter = 15000 + benchRatio * 34000;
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
        ? (faAgeM <= 35 ? 110000 : (faAgeM <= 37 ? 75000 : 50000))
        : (faAgeM <= 35 ? 60000 : (faAgeM <= 37 ? 40000 : 28000));
      const pedFloorAav = Math.round((rawPedFloorAav * relVetScale * mVar) / 1000) * 1000;
      if (pedFloorAav > faAav) {
        faAav = Math.min(maxAav > pedFloorAav ? maxAav : Math.max(150000, pedFloorAav), pedFloorAav);
      }
      if (vetPedMlbOffer.isMlbLegendTier && faAgeM <= 36 && faYears < 2 && offerStyle !== "SHORT_HIGH" && Math.random() < 0.45) {
        faYears = 2;
      }
    }

    let faHasOptOut = false;
    let faOptOutYr = 0;
    let faOptOutYr1 = false;
    let faHasNTC = false;
    if (((hasQoDeclined && projWAR < 4.5) || hasRecentInjury) && faYears <= 3 && Math.random() < 0.35) {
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
      contractBadge: "👑 メジャー保証",
      salDisp: faYears >= 2
        ? `${faYears}年 年俸${formatMoney(faAav)}円（総額${formatMoney(faAav * faYears)}円）`
        : `単年 年俸${formatMoney(faAav)}円`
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
      majorSalary = Math.max(14000, Math.min(28000, rawEstSalary));
      minorSalary = Math.round((1500 + Math.random() * 500) / 100) * 100;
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
      majorSalary = Math.max(16000, Math.min(38000, rawEstSalary));
      minorSalary = Math.round((1600 + Math.random() * 500) / 100) * 100;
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
      const maxMlbYrs = (player.age <= 28 && avgAbility >= 74) ? 10 : ((player.age <= 30 && avgAbility >= 68) ? 8 : 6);
      const balancedMinYrs = (avgAbility >= 66 && perfLevel >= 2 && player.age <= 34) ? 2 : 1;
      if (offerStyle === "SHORT_HIGH") {
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: 1, maxYears: 2 });
      } else if (offerStyle === "LONG_STABLE") {
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: (player.age <= 33 && perfLevel >= 2) ? 3 : 2, maxYears: maxMlbYrs });
      } else {
        years = calcOfferContractYears({ age: player.age, avgAbility, perfLevel, minYears: balancedMinYrs, maxYears: Math.min(7, maxMlbYrs) });
      }
    }
    const mlbMaxSalaryCap = isRelieverMlb ? (isStrongCloserCreds ? 220000 : 120000) : 600000;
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
    majorSalary = Math.max(15000, Math.min(45000, rawEstSalary));
    minorSalary = Math.round((1500 + Math.random() * 500) / 100) * 100;
    startStatus = pushedToMinorOrSplit ? "MINORS" : (Math.random() < 0.55 ? "MAJOR" : "MINORS");
    contractBadge = "📝 スプリット（変動）";
  }
  let offeredMinorLevel = "3A";
  const unprovenNonMlbFor3A = isNpbUnprovenForMlb3A(player, lastSeasonStats);
  if (unprovenNonMlbFor3A) {
    contractType = "MINOR_INVITE";
    startStatus = "MINORS";
    offeredMinorLevel = avgAbility >= 55 ? "2A" : "1A";
  } else if (contractType === "MINOR_INVITE" || startStatus === "MINORS") {
    if (isMinorFaMove && player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") {
      const curMinLvl = getMlbMinorLevel(player);
      if (curMinLvl === "DSL") offeredMinorLevel = (avgAbility >= 43 && Math.random() < 0.45) ? "R" : "DSL";
      else if (curMinLvl === "R") offeredMinorLevel = (avgAbility >= 46 && Math.random() < 0.45) ? "1A" : "R";
      else if (curMinLvl === "1A") offeredMinorLevel = (avgAbility >= 51 && Math.random() < 0.55) ? "2A" : "1A";
      else if (curMinLvl === "2A") {
        const r2a = Math.random();
        offeredMinorLevel = (avgAbility >= 56 && r2a < 0.35) ? "3A" : (r2a < 0.80 ? "2A" : "1A");
      }
      else offeredMinorLevel = "3A";
    }
  }
  if (contractType === "MINOR_INVITE") {
    years = 1;
    majorSalary = Math.round((12000 + Math.random() * 8000) / 100) * 100;
    minorSalary = offeredMinorLevel === "DSL" ? 260 : (offeredMinorLevel === "R" ? 300 : (offeredMinorLevel === "1A" ? 420 : (offeredMinorLevel === "2A" ? 500 : Math.round((1400 + Math.random() * 600) / 100) * 100)));
    startStatus = "MINORS";
    contractBadge = `🌱 マイナー契約（${offeredMinorLevel || "3A"}）`;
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
    contractType,
    startStatus,
    offeredMinorLevel,
    contractBadge,
    salDisp
  };
}

function buildNpbStayOffer(lastSeasonStats, lastTitles) {
  const c = lastSeasonStats || player.current1;
  const renewal = calculateNPBContractRenewal(player, c, lastTitles || []);
  const faRankInfo = typeof getPlayerFARankInfo === "function" ? getPlayerFARankInfo(player) : { faRank: "B" };
  const teamName = getTeamInfo(player.teamKey).name;
  const finance = typeof getTeamFinanceProfile === "function" ? getTeamFinanceProfile(teamName) : { budgetFactor: 1.0, maxCap: 60000 };
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const hasRecentTitles = Array.isArray(lastTitles) && lastTitles.length > 0;

  // FA権利保持者・宣言残留への「引き留めプレミアム」（年齢・前年比上限・リリーフ天井を現実化）
  const stayAge = player.age || 28;
  const stayAgeDecay = stayAge >= 38 ? 0.88 : (stayAge >= 35 ? 0.94 : (stayAge >= 33 ? 0.98 : 1.00));
  const rankStayMult = (faRankInfo.faRank === "A" ? 1.22 : (faRankInfo.faRank === "B" ? 1.16 : 1.12)) * stayAgeDecay;
  const isRelieverOnly = player.isPitcher && (player.pitcherRole || "SP") !== "SP";
  const faStayCap = isRelieverOnly
    ? Math.min(finance.maxCap || 60000, hasRecentTitles ? 40000 : 35000)
    : Math.max(finance.maxCap || 60000, 70000);
  const curSalStay = Math.max(1000, player.salary || 1000);
  const stayMarketBase = isRelieverOnly ? (renewal.marketValue || renewal.newSalary) * 0.85 : (renewal.marketValue || renewal.newSalary);
  const marketStayTarget = Math.round((stayMarketBase * Math.max(1.00, rankStayMult + 0.04)) / 100) * 100;
  const baseStayTarget = Math.round((renewal.newSalary * Math.max(1.02, rankStayMult)) / 100) * 100;
  const stayJumpCapMult = stayAge >= 38 ? 1.20 : (stayAge >= 35 ? 1.35 : (stayAge >= 33 ? 1.55 : 1.85));
  const stayJumpCap = Math.round((curSalStay * stayJumpCapMult) / 100) * 100;
  const blendedStaySal = Math.round(((baseStayTarget * 0.65 + marketStayTarget * 0.35)) / 100) * 100;
  const singleSal = Math.min(
    faStayCap,
    Math.max(renewal.newSalary, Math.min(stayJumpCap, blendedStaySal))
  );
  const singleOffer = {
    years: 1,
    annualSalary: singleSal,
    label: `単年 年俸${formatMoney(singleSal)}円`
  };

  let multiOffer = null;
  const age = player.age || 28;
  const allowStayMultiAge = age <= 37 || (age === 38 && (hasRecentTitles || avgAbility >= 64) && singleSal >= 20000);
  if (allowStayMultiAge && (singleSal >= 5000 || avgAbility >= 54 || hasRecentTitles)) {
    const perfLevel = hasRecentTitles ? 3 : (avgAbility >= 62 ? 2 : 1);
    const maxCapYrs = faRankInfo.faRank === "A" ? 5 : (faRankInfo.faRank === "B" ? 4 : 3);
    const mYrs = renewal.multiYearOffer
      ? Math.max(renewal.multiYearOffer.years, Math.min(maxCapYrs, calcOfferContractYears({ age, avgAbility, perfLevel, minYears: 2, maxYears: maxCapYrs })))
      : calcOfferContractYears({ age, avgAbility, perfLevel, minYears: 2, maxYears: maxCapYrs });
    const multiMult = mYrs >= 4 ? 1.14 : 1.09;
    const mSal = Math.min(faStayCap, Math.max(singleSal, Math.round((singleSal * multiMult) / 100) * 100));
    multiOffer = {
      years: mYrs,
      annualSalary: mSal,
      label: `${mYrs}年 年俸${formatMoney(mSal)}円（総額${formatMoney(mSal * mYrs)}円）`
    };
  }
  const primary = multiOffer || singleOffer;
  return {
    years: primary.years,
    annualSalary: primary.annualSalary,
    label: primary.label,
    singleOffer,
    multiOffer
  };
}

async function chooseNpbStayOfferTerms(stayOffer, contextTitle = "残留契約の選択") {
  if (!stayOffer || !stayOffer.multiOffer) return stayOffer;
  const chosen = await triggerEvent({
    title: `📝 ${contextTitle}`,
    text: "現球団から単年契約・複数年契約の両方が提示されました。\n来季の契約形態を選択してください。\n（※複数年契約中は年俸が保証されますが、期間中のポスティング・FA移籍は不可になります）",
    choices: [
      { label: `🛡️ 複数年契約で残留する（${stayOffer.multiOffer.label}）`, value: stayOffer.multiOffer },
      { label: `✍️ 単年契約で残留する（${stayOffer.singleOffer.label} / 来季もFA・ポスティング可）`, value: stayOffer.singleOffer }
    ]
  });
  return chosen || stayOffer.singleOffer;
}

function applyNpbStayOffer(stayOffer, logPrefix = "") {
  const curSal = player.salary || 0;
  player.salary = stayOffer.annualSalary;
  player.contractYearsLeft = stayOffer.years >= 2 ? stayOffer.years : 0;
  player.contractAnnualSalary = stayOffer.years >= 2 ? stayOffer.annualSalary : 0;
  player.isMultiYearContract = stayOffer.years >= 2;
  const diff = stayOffer.annualSalary - curSal;
  const diffTxt = diff > 0 ? `（▲ ${formatMoney(diff)} アップ）` : (diff < 0 ? `（▼ ${formatMoney(Math.abs(diff))} ダウン）` : "（現状維持）");
  return `${logPrefix} 来季契約：<b>${stayOffer.label}</b> ${diffTxt}<br>`;
}

/**
 * 国籍×移籍イベント別 他リーグオファー確率の統一算出関数
 * （投手・野手のポジション補正は一切入れない）
 */
function calculateCrossLeagueOfferChance(p = player, targetLeague = "NPB", context = {}) {
  if (!p || !targetLeague) return 0;
  const eventType = context.eventType || "MINOR_FA";
  const fromLeague = context.fromLeague || p.leagueMode || "NPB";
  const month = typeof context.month === "number" ? context.month : estimateCurrentMonth(p);
  if (targetLeague === fromLeague && eventType !== "MAJOR_FA") return 0;

  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const homeLg = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(p) : "NPB";
  const hasPlayedHomeTarget = typeof hasPlayedHomeLeague === "function"
    ? hasPlayedHomeLeague(p, targetLeague)
    : (targetLeague === "NPB" ? Boolean(p.hasPlayedNPB) : (targetLeague === "KBO" ? Boolean(p.hasPlayedKBO) : Boolean(p.hasPlayedCPBL)));

  // ① 絶対禁止・期限ガード
  // 1. 母国ドラフト経由必須ガード
  if (targetLeague === homeLg && !hasPlayedHomeTarget) return 0;
  // 2. 韓国兵役未了ガード
  if (hc === "KR" && p.militaryStatus === "PENDING" && targetLeague !== "KBO") return 0;
  // 3. MLB1年目・メジャー契約バイアウト禁止
  if (eventType === "BUYOUT" && fromLeague === "MLB") {
    if (p.mlbContractType === "MAJOR_GUARANTEED" || p.mlbContractType === "MAJOR" || p.mlbRosterStatus === "40MAN"
      || (p.mlbYearsCount || 1) <= 1 || (p.salary || 0) >= 20000) {
      return 0;
    }
  }
  // 4. シーズン途中獲得期限ガード
  if (eventType === "BUYOUT" || eventType === "MIDSEASON_DFA") {
    if (targetLeague === "NPB" && month > 7) return 0;
    if ((targetLeague === "CPBL" || targetLeague === "KBO") && month > 8) return 0;
  }
  if (eventType === "INDIE_MIDSEASON_BUYOUT") {
    if (targetLeague === "NPB" && month > 7) return 0;
    if ((targetLeague === "MLB" || targetLeague === "KBO" || targetLeague === "CPBL") && month > 8) return 0;
  }

  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const age = p.age || 25;

  // 独立リーグ固有イベント（INDIE_MIDSEASON_BUYOUT / INDIE_OFFSEASON_OFFER / TO_US_INDIE_INVITE）
  if (eventType === "TO_US_INDIE_INVITE") {
    if (hc === "KR" && p.militaryStatus === "PENDING") return 0;
    const isUsOrMlbInvite = hc === "US" || Boolean(p.hasPlayedMLB) || p.leagueMode === "MLB";
    const invAgeMult = age >= 37 ? 0.65 : 1.00;
    if (isUsOrMlbInvite) {
      const invHigh = 0.65 + Math.min(0.23, Math.max(0, ovr - 46) * 0.012);
      return Math.max(0.65, Math.min(0.88, invHigh * (age >= 37 ? 0.85 : 1.00)));
    }
    const invLow = 0.08 + Math.min(0.10, Math.max(0, ovr - 46) * 0.005);
    return Math.max(0.08, Math.min(0.18, invLow * invAgeMult));
  }

  if (eventType === "INDIE_MIDSEASON_BUYOUT" || eventType === "INDIE_OFFSEASON_OFFER") {
    const indOps = typeof context.indieOps === "number" ? context.indieOps : null;
    const indEra = typeof context.indieEra === "number" ? context.indieEra : null;
    const hasMajorOrNpb1st = Boolean(p.hasPlayedMLB && (p.career1?.g || 0) >= 1)
      || (hasPlayedHomeLeague(p, "NPB") && (p.career1?.g || 0) >= 30);
    const isPoorIndiePerf = p.isPitcher
      ? (indEra !== null && indEra > 3.80)
      : (indOps !== null && indOps < 0.780);
    if (isPoorIndiePerf && !hasMajorOrNpb1st) return 0;

    let indBase = 0;
    const ovrIndNorm = Math.max(0, Math.min(1, (ovr - 48) / 20));
    const isHomeIndTarget = targetLeague === homeLg && hasPlayedHomeTarget;
    if (fromLeague === "US_INDIE") {
      if (targetLeague === "MLB") {
        const indAgeOk = age <= 32;
        const indBatOk = !p.isPitcher && ((indOps !== null && indOps >= 0.920) || (ovr >= 62 && (indOps === null || indOps >= 0.840)));
        const indPitOk = Boolean(p.isPitcher) && ((indEra !== null && indEra <= 2.40) || (ovr >= 62 && (indEra === null || indEra <= 3.00)));
        if (!indAgeOk || (!indBatOk && !indPitOk)) return 0;
        const tier3ABoost = context.indieLeagueTier === "3A" ? 0.05 : 0;
        indBase = Math.min(0.22, 0.08 + ovrIndNorm * 0.09 + tier3ABoost);
      } else if (targetLeague === "NPB") {
        indBase = isHomeIndTarget ? (0.25 + ovrIndNorm * 0.25) : (0.10 + ovrIndNorm * 0.18);
      } else if (targetLeague === "KBO") {
        indBase = isHomeIndTarget ? (0.25 + ovrIndNorm * 0.25) : (0.18 + ovrIndNorm * 0.22);
      } else if (targetLeague === "CPBL") {
        indBase = isHomeIndTarget ? (0.35 + ovrIndNorm * 0.30) : (0.30 + ovrIndNorm * 0.28);
      }
    } else if (fromLeague === "JP_INDIE") {
      if (targetLeague === "NPB") {
        indBase = isHomeIndTarget ? (0.12 + ovrIndNorm * 0.23) : (0.10 + ovrIndNorm * 0.20);
      } else if (targetLeague === "KBO") {
        const isAsiaSlot = hc === "JP" || hc === "TW";
        indBase = (isHomeIndTarget || isAsiaSlot) ? (0.05 + ovrIndNorm * 0.13) : (0.03 + ovrIndNorm * 0.09);
      } else if (targetLeague === "CPBL") {
        indBase = 0.12 + ovrIndNorm * 0.18;
      } else if (targetLeague === "MLB") {
        indBase = (age <= 24 && ovr >= 62) ? (0.02 + Math.min(0.04, (ovr - 62) * 0.005)) : 0;
      }
    } else if (fromLeague === "KR_INDIE") {
      if (targetLeague === "KBO") {
        indBase = isHomeIndTarget ? (0.12 + ovrIndNorm * 0.20) : 0;
      } else if (targetLeague === "CPBL") {
        indBase = 0.08 + ovrIndNorm * 0.14;
      } else if (targetLeague === "NPB") {
        indBase = (hasPlayedHomeTarget || typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(p, "NPB"))
          ? (0.02 + ovrIndNorm * 0.08)
          : 0;
      } else if (targetLeague === "MLB") {
        indBase = (age <= 23 && ovr >= 62) ? (0.01 + Math.min(0.02, (ovr - 62) * 0.004)) : 0;
      }
    }
    if (indBase <= 0) return 0;

    // 4つの独立リーグ特有補正係数
    let indiePerfMult = 0.95;
    if (p.isPitcher && indEra !== null) {
      indiePerfMult = indEra <= 2.20 ? 1.25 : (indEra <= 3.00 ? 0.95 : 0.35);
    } else if (!p.isPitcher && indOps !== null) {
      indiePerfMult = indOps >= 0.950 ? 1.25 : (indOps >= 0.850 ? 0.95 : 0.35);
    }

    const hasAnyProExp = Boolean(p.hasPlayedMLB || p.hasPlayedNPB || p.hasPlayedKBO || p.hasPlayedCPBL || (p.proYear || 0) > 0);
    const hasMajorOrNpbKboMain = Boolean(p.hasPlayedMLB && (p.career1?.g || 0) >= 1)
      || ((p.hasPlayedNPB || p.hasPlayedKBO) && (p.career1?.g || 0) >= 50);
    const proPedigreeMult = hasMajorOrNpbKboMain ? 1.30 : (hasAnyProExp ? 1.00 : 0.65);

    const stayYr = Math.max(1, p.indieYearsInRow || 1);
    const indieStayMult = stayYr === 1 ? 1.00 : (stayYr === 2 ? 0.70 : (stayYr === 3 ? 0.35 : 0.12));

    let indAgeMult = 1.00;
    if (age <= 27) indAgeMult = 1.00;
    else if (age <= 30) indAgeMult = 0.82;
    else if (age <= 33) indAgeMult = 0.48;
    else if (age <= 35) indAgeMult = 0.20;
    else indAgeMult = 0.05 + (hasMajorOrNpbKboMain ? 0.10 : 0);

    const midBuyoutMult = eventType === "INDIE_MIDSEASON_BUYOUT" ? 0.75 : 1.00;
    let indFinal = indBase * indiePerfMult * proPedigreeMult * indieStayMult * indAgeMult * midBuyoutMult;
    if (isPoorIndiePerf && hasMajorOrNpb1st) indFinal = Math.min(0.05, indFinal);
    const maxCapInd = targetLeague === "MLB" ? 0.25 : 0.95;
    return Math.max(0, Math.min(maxCapInd, indFinal));
  }

  // 5. 格上リーグへの戦力外ステップアップ禁止
  const leagueRank = { MLB: 4, NPB: 3, KBO: 2, CPBL: 1, US_INDIE: 0, JP_INDIE: 0, KR_INDIE: 0, INDIE: 0 };
  const fromRank = leagueRank[fromLeague] ?? 0;
  const targetRank = leagueRank[targetLeague] ?? 0;
  const isYouthStepUpException = eventType === "RELEASE" && targetRank > fromRank
    && age <= 23 && ovr >= 58 && (targetLeague === "MLB" || targetLeague === "NPB");
  if (eventType === "RELEASE" && targetRank > fromRank && !isYouthStepUpException) {
    return 0;
  }

  // ② イベント種別 × リーグ間のベース確率（ポジション補正なし）
  const isHomeTarget = targetLeague === homeLg && hasPlayedHomeTarget;
  const isAsianCountry = hc === "JP" || hc === "KR" || hc === "TW";
  const ovrNorm = Math.max(0, Math.min(1, (ovr - 48) / 24));
  let baseProb = 0;

  const vetPedC = getTopLeagueVeteranPedigree(p);
  const mlbLegC = vetPedC.mlbLegacy || getMlbVeteranLegacyTier(p);
  if (eventType === "BUYOUT") {
    if (isHomeTarget) {
      baseProb = 0.45 + ovrNorm * 0.30;
    } else if (isAsianCountry) {
      baseProb = 0.18 + ovrNorm * 0.22;
    } else if (targetLeague === "NPB") {
      baseProb = 0.22 + ovrNorm * 0.23;
    } else if (targetLeague === "KBO") {
      baseProb = 0.30 + ovrNorm * 0.25;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.40 + ovrNorm * 0.28;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, targetLeague === "NPB" ? 0.85 : 0.80);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.65);
    }
  } else if (eventType === "MIDSEASON_DFA") {
    if (isHomeTarget) {
      baseProb = 0.55 + ovrNorm * 0.30;
    } else if (targetLeague === "NPB") {
      baseProb = 0.25 + ovrNorm * 0.25;
    } else if (targetLeague === "KBO") {
      baseProb = 0.30 + ovrNorm * 0.25;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.35 + ovrNorm * 0.25;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, 0.86);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.68);
    }
  } else if (eventType === "MINOR_FA") {
    if (isHomeTarget) {
      baseProb = 0.65 + ovrNorm * 0.25;
    } else if (isAsianCountry) {
      baseProb = 0.20 + ovrNorm * 0.25;
    } else if (targetLeague === "NPB") {
      baseProb = ovr >= 58 ? (0.20 + ovrNorm * 0.28) : 0.12;
    } else if (targetLeague === "KBO") {
      baseProb = 0.35 + ovrNorm * 0.30;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.50 + ovrNorm * 0.28;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, targetLeague === "NPB" ? 0.88 : 0.82);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.70);
    }
  } else if (eventType === "RELEASE") {
    const has1stExp = (p.career1?.g || 0) >= 20 || (p.current1?.g || 0) >= 10 || (p.career1?.ipOuts || 0) >= 60;
    const isForeignOrigin = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, fromLeague);
    if (fromLeague === "NPB") {
      if (isHomeTarget && (hc === "KR" || hc === "TW")) {
        baseProb = 0.60 + ovrNorm * 0.25;
      } else if (has1stExp && ovr >= 54) {
        if (isForeignOrigin) {
          baseProb = targetLeague === "KBO" ? (0.25 + ovrNorm * 0.25) : (targetLeague === "CPBL" ? (0.35 + ovrNorm * 0.25) : (0.05 + ovrNorm * 0.10));
        } else {
          baseProb = targetLeague === "KBO" ? (0.22 + ovrNorm * 0.23) : (targetLeague === "CPBL" ? (0.30 + ovrNorm * 0.25) : (ovrNorm * 0.06));
        }
      } else {
        baseProb = targetLeague === "KBO" ? (ovrNorm * 0.10) : (targetLeague === "CPBL" ? (0.08 + ovrNorm * 0.14) : 0);
      }
    } else if (fromLeague === "MLB") {
      if (isHomeTarget) {
        baseProb = 0.65 + ovrNorm * 0.25;
      } else if (targetLeague === "NPB") {
        baseProb = mlbLegC.isLegend ? 0.88 : (mlbLegC.isProven ? 0.72 : (ovr >= 56 ? (0.25 + ovrNorm * 0.25) : 0.12));
      } else if (targetLeague === "KBO") {
        baseProb = mlbLegC.isLegend ? 0.84 : (mlbLegC.isProven ? 0.68 : (0.32 + ovrNorm * 0.25));
      } else if (targetLeague === "CPBL") {
        baseProb = mlbLegC.isLegend ? 0.80 : (mlbLegC.isProven ? 0.66 : (0.42 + ovrNorm * 0.25));
      }
    } else if (fromLeague === "KBO") {
      if (targetLeague === "CPBL") baseProb = 0.25 + ovrNorm * 0.25;
      else if (targetLeague === "NPB" && hasPlayedHomeTarget) baseProb = 0.15 + ovrNorm * 0.15;
      else baseProb = isYouthStepUpException ? 0.08 : 0;
    } else if (fromLeague === "CPBL") {
      if ((targetLeague === "NPB" || targetLeague === "KBO") && hasPlayedHomeTarget) baseProb = 0.10 + ovrNorm * 0.15;
      else baseProb = isYouthStepUpException ? 0.08 : 0;
    } else {
      baseProb = isYouthStepUpException ? 0.08 : 0.15;
    }
  } else if (eventType === "MAJOR_FA" || eventType === "POSTING") {
    if (fromLeague === "MLB") {
      baseProb = targetLeague === "NPB" ? (0.45 + ovrNorm * 0.30) : (targetLeague === "KBO" ? (0.50 + ovrNorm * 0.28) : (0.60 + ovrNorm * 0.25));
      if (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL") {
        if (mlbLegC.isLegend) baseProb = Math.max(baseProb, targetLeague === "NPB" ? 0.92 : (targetLeague === "KBO" ? 0.86 : 0.84));
        else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.74);
      }
      if (isHomeTarget) baseProb += 0.20;
    } else if (fromLeague === "NPB" && targetLeague === "MLB") {
      baseProb = ovr >= 66 ? (0.65 + ovrNorm * 0.30) : (0.20 + ovrNorm * 0.25);
    } else if (fromLeague === "KBO") {
      baseProb = targetLeague === "MLB" ? (ovr >= 68 ? (0.35 + ovrNorm * 0.40) : 0.15) : (targetLeague === "NPB" ? (0.30 + ovrNorm * 0.30) : 0.20);
    } else if (fromLeague === "CPBL") {
      baseProb = targetLeague === "NPB" ? (0.25 + ovrNorm * 0.30) : (targetLeague === "KBO" ? (0.30 + ovrNorm * 0.25) : (0.15 + ovrNorm * 0.25));
    }
  }

  if (baseProb <= 0) return 0;

  // ③ 共通補正係数（枠・年齢・直近成績・連続戦力外ペナルティ）
  let slotMult = 1.00;
  if (targetLeague === "NPB" && (hc === "JP" || p.studyAbroadLocalLeague === "NPB")) {
    slotMult = 1.20;
  } else if (targetLeague === "KBO" && (hc === "JP" || hc === "TW")) {
    slotMult = 0.85;
  } else if (isHomeTarget) {
    slotMult = 1.25;
  }

  const isForeignSlotTarget = targetLeague !== homeLg && !(targetLeague === "NPB" && p.studyAbroadLocalLeague === "NPB");
  const hasRecentTitle = (p.mlbTitlesCount || 0) > 0 || (p.totalTitles || 0) > 0;
  let ageMult = 1.00;
  if (mlbLegC.isLegend || (vetPedC.isTopLeagueLegendTier && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL"))) {
    if (isForeignSlotTarget) {
      if (age <= 33) ageMult = 1.00;
      else if (age <= 35) ageMult = 0.96;
      else if (age <= 37) ageMult = 0.90;
      else if (age === 38) ageMult = 0.80;
      else ageMult = 0.45;
    } else {
      if (age <= 35) ageMult = 1.00;
      else if (age <= 37) ageMult = 0.92;
      else if (age === 38) ageMult = 0.82;
      else ageMult = 0.50;
    }
  } else if (mlbLegC.isProven || vetPedC.hasEliteTopLeaguePedigree) {
    if (isForeignSlotTarget) {
      if (age <= 33) ageMult = 0.96;
      else if (age <= 35) ageMult = 0.86;
      else if (age <= 37) ageMult = 0.72;
      else if (age === 38) ageMult = 0.54;
      else ageMult = 0.22;
    } else {
      if (age <= 35) ageMult = 0.96;
      else if (age <= 37) ageMult = 0.80;
      else if (age === 38) ageMult = 0.62;
      else ageMult = 0.32;
    }
  } else if (isForeignSlotTarget) {
    if (age <= 31) ageMult = 1.00;
    else if (age <= 33) ageMult = 0.82;
    else if (age <= 35) ageMult = 0.50;
    else if (age <= 37) ageMult = 0.20;
    else ageMult = 0.05 + (hasRecentTitle ? 0.15 : 0);
  } else {
    if (age <= 33) ageMult = 1.00;
    else if (age <= 35) ageMult = 0.75;
    else if (age <= 37) ageMult = 0.45;
    else ageMult = 0.20 + (hasRecentTitle ? 0.15 : 0);
  }

  // 直近成績補正（ポジション間の優劣なし）
  let perfMult = 1.00;
  const c1 = p.current1 || {};
  const c2 = p.current2 || {};
  if (p.isPitcher) {
    const era1 = parseFloat(calcPitcherRates(c1).era);
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if ((c1.ipOuts || 0) >= 30 && !isNaN(era1) && era1 <= 3.20) perfMult = 1.25;
    else if ((c1.ipOuts || 0) === 0 && (c2.ipOuts || 0) >= 24 && !isNaN(era2) && era2 > 4.80) perfMult = 0.22;
  } else {
    const ops1 = parseFloat(calcRates(c1).ops) || 0;
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    if ((c1.ab || 0) >= 40 && ops1 >= 0.800) perfMult = 1.25;
    else if ((c1.ab || 0) === 0 && (c2.ab || 0) >= 30 && ops2 < 0.650) perfMult = 0.22;
  }
  if ((mlbLegC.isLegend || vetPedC.isTopLeagueLegendTier) && age <= 38) {
    perfMult = Math.max(0.90, perfMult);
  } else if ((mlbLegC.isProven || vetPedC.hasEliteTopLeaguePedigree) && age <= 38) {
    perfMult = Math.max(0.76, perfMult);
  }

  // 連続戦力外（たらい回し）ペナルティ
  const curYr = p.calendarYear || 2026;
  const relCnt = Array.isArray(p.recentReleaseYears)
    ? p.recentReleaseYears.filter(y => y >= curYr - 3).length
    : 0;
  let releaseMult = relCnt === 0 ? 1.00 : (relCnt === 1 ? 0.65 : (relCnt === 2 ? 0.28 : 0.08));
  if ((mlbLegC.isLegend || mlbLegC.isProven) && age <= 38 && relCnt === 1) {
    releaseMult = Math.max(mlbLegC.isLegend ? 0.92 : 0.84, releaseMult);
  }

  let finalProb = baseProb * slotMult * ageMult * perfMult * releaseMult;
  if (mlbLegC.isThin && !vetPedC.hasStrongNpbPedigree && isForeignSlotTarget && age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
    finalProb = Math.min(age >= 36 ? 0.18 : 0.28, finalProb);
  }
  if (isYouthStepUpException) finalProb = Math.min(0.08, finalProb);
  return Math.max(0, Math.min(0.98, finalProb));
}

/**
 * 国籍と元々所属していたリーグに応じた「オファー探索・オファー到着」文言コンテキストを返す
 */
function getOfferWordingContext(p = player, targetLeague = "NPB") {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const homeLg = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(p) : "NPB";
  const originLg = getOriginLeagueMode(p);
  const hist = Array.isArray(p?.history) ? p.history : [];
  const hasPlayedTarget = targetLeague === "NPB"
    ? (typeof hasNpbDraftOrPlayHistory === "function" ? hasNpbDraftOrPlayHistory(p) : Boolean(p?.hasPlayedNPB))
    : (targetLeague === "KBO"
      ? (Boolean(p?.hasPlayedKBO) || hist.some(h => h && h.leagueMode === "KBO"))
      : (targetLeague === "CPBL"
        ? (Boolean(p?.hasPlayedCPBL) || hist.some(h => h && h.leagueMode === "CPBL"))
        : (Boolean(p?.hasPlayedMLB) || hist.some(h => h && h.leagueMode === "MLB"))));

  const isForeignSlot = typeof isForeignPlayerInLeague === "function"
    ? isForeignPlayerInLeague({ ...p, leagueMode: targetLeague }, targetLeague)
    : (targetLeague !== homeLg);

  const lgMeta = {
    NPB: { flag: "🇯🇵", name: "日本球界（NPB）", short: "NPB" },
    MLB: { flag: "🇺🇸", name: "MLB（メジャー）", short: "MLB" },
    KBO: { flag: "🇰🇷", name: "韓国球界（KBO）", short: "KBO" },
    CPBL: { flag: "🇹🇼", name: "台湾球界（CPBL）", short: "CPBL" }
  };
  const meta = lgMeta[targetLeague] || { flag: "🌏", name: targetLeague, short: targetLeague };
  const isHomeTarget = targetLeague === homeLg;
  const isOriginTarget = targetLeague === originLg;

  let searchBtnLabel = "";
  let offerTitle = "";
  let offerArriveText = "";

  if (isHomeTarget) {
    if (hasPlayedTarget) {
      searchBtnLabel = `${meta.flag} 母国・${meta.name}への復帰オファーを探す`;
      offerTitle = `${meta.flag} 【${meta.short} 母国復帰オファー】`;
      offerArriveText = `母国・${meta.name}から復帰オファーが届きました！`;
    } else {
      searchBtnLabel = `${meta.flag} 母国・${meta.name}への入団ルートを探す`;
      offerTitle = `${meta.flag} 【${meta.short} 帰国・入団オファー】`;
      offerArriveText = `母国・${meta.name}への入団ルート・獲得打診が届きました！`;
    }
  } else if (targetLeague === "MLB" && p && p.leagueMode === "MLB") {
    searchBtnLabel = "🗽 MLB他球団からの獲得オファーを探す";
    offerTitle = "🗽 【MLB 獲得オファー】";
    offerArriveText = "MLBでの実績が評価され、MLB球団から獲得オファーが届きました！";
  } else if (isOriginTarget || hasPlayedTarget) {
    const slotTag = isForeignSlot ? "（外国人枠）" : "";
    searchBtnLabel = `${meta.flag} 元所属リーグ・${meta.short}${slotTag}への復帰オファーを探す`;
    offerTitle = `${meta.flag} 【${meta.short}古巣リーグ復帰${slotTag}】`;
    offerArriveText = `かつて所属していた${meta.name}から${isForeignSlot ? "外国人枠での" : ""}復帰オファーが届きました！`;
  } else if (targetLeague === "MLB") {
    searchBtnLabel = `🗽 ${originLg}からMLBへの移籍オファーを探す`;
    offerTitle = `🗽 【MLB 獲得オファー】`;
    offerArriveText = `${originLg}等での実績が評価され、MLB球団から獲得オファーが届きました！`;
  } else {
    const slotLabel = (targetLeague === "KBO" && (hc === "JP" || hc === "TW")) ? "アジアクォーター／外国人枠" : "外国人枠（助っ人）";
    searchBtnLabel = `${meta.flag} ${meta.name}への助っ人移籍オファーを探す`;
    offerTitle = `${meta.flag} 【${meta.short} 助っ人外国人オファー】`;
    offerArriveText = `${meta.name}から${slotLabel}としての獲得オファーが届きました！`;
  }

  return {
    hc,
    homeLg,
    originLg,
    hasPlayedTarget,
    isHomeTarget,
    isOriginTarget,
    isForeignSlot,
    searchBtnLabel,
    offerTitle,
    offerArriveText
  };
}

function getCrossLeagueOfferReasonText(p = player, targetLeague = "NPB", context = {}) {
  const eventType = context.eventType || "MINOR_FA";
  const fromLeague = context.fromLeague || p.leagueMode || "MLB";
  const ctxW = getOfferWordingContext(p, targetLeague);

  if (eventType === "MIDSEASON_DFA") {
    if (ctxW.isHomeTarget) {
      return `💬「${fromLeague}でDFAとなった直後、母国${targetLeague}球団が期限前の緊急復帰オファーを打診」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「${fromLeague}でDFAとなった直後、元所属リーグ${targetLeague}球団が外国人枠での緊急復帰を打診」`;
    }
    return `💬「${fromLeague}でDFAとなった直後、${targetLeague}球団が期限前の緊急助っ人として獲得を打診」`;
  }
  if (eventType === "BUYOUT") {
    if (ctxW.isHomeTarget) {
      return `💬「マイナー（3A）での好成績が評価され、母国${targetLeague}球団がバイアウトで復帰オファー」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「マイナー（3A）での好成績を受け、元所属${targetLeague}球団がバイアウトで再獲得をオファー」`;
    }
    return `💬「マイナー（3A）での好成績が評価され、${targetLeague}球団が契約買い取り（バイアウト）で途中獲得をオファー」`;
  }
  if (eventType === "RELEASE") {
    const slotNote = (targetLeague === "KBO" && (ctxW.hc === "JP" || ctxW.hc === "TW")) ? "アジアクォーター枠での" : (ctxW.isForeignSlot ? "外国人枠での" : "");
    if (ctxW.isHomeTarget) {
      return `💬「${fromLeague}戦力外を受け、母国${targetLeague}球団が復帰オファーを打診」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「${fromLeague}戦力外を受け、元所属リーグ${targetLeague}球団が${slotNote}再獲得を打診」`;
    }
    return `💬「${fromLeague}戦力外を受け、${targetLeague}球団が${slotNote}獲得を打診」`;
  }
  if (eventType === "MINOR_FA") {
    if (ctxW.isHomeTarget) {
      return `💬「マイナーFAとなったタイミングで、母国${targetLeague}の古巣・他球団から復帰オファーが到着」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「マイナーFAとなったタイミングで、かつて所属した${targetLeague}球団から再獲得オファーが到着」`;
    }
    return `💬「マイナーFAとなったタイミングで、${targetLeague}球団から助っ人獲得オファーが到着」`;
  }
  if (ctxW.isHomeTarget) {
    return `💬「${fromLeague}での実績を受け、母国${targetLeague}球団から復帰オファーが到着」`;
  }
  if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
    return `💬「${fromLeague}での実績を受け、元所属リーグ${targetLeague}球団から再獲得オファーが到着」`;
  }
  return `💬「${fromLeague}での実績を受け、${targetLeague}球団から正式オファーが到着」`;
}

/**
 * 統合オファーボード（パターン1：サマリー比較＋「← 統合ボードに戻る」付き詳細画面）
 * @param {object} config { title, text, directActionsTop, groups, directActionsBottom }
 */
async function openUnifiedOfferBoard(config = {}) {
  const {
    title = "📋 【統合オファーボード】移籍・進路比較",
    text = "",
    directActionsTop = [],
    groups = [],
    directActionsBottom = []
  } = config;

  while (true) {
    const boardChoices = [];
    if (Array.isArray(directActionsTop) && directActionsTop.length > 0) {
      boardChoices.push(...directActionsTop);
    }

    const validGroups = Array.isArray(groups) ? groups.filter(g => g && Array.isArray(g.offers) && g.offers.length > 0) : [];
    validGroups.forEach((grp, idx) => {
      if (grp.offers.length === 1 && !grp.alwaysDetail) {
        const single = grp.offers[0];
        const singleLabel = grp.singlePrefix ? `${grp.singlePrefix}${single.label}` : single.label;
        boardChoices.push({ label: singleLabel, value: single.value });
      } else {
        boardChoices.push({
          label: `${grp.summaryLabel} ➔ 詳細（${grp.offers.length}件）を見る`,
          value: { __unifiedGroupIdx: idx }
        });
      }
    });

    if (Array.isArray(directActionsBottom) && directActionsBottom.length > 0) {
      boardChoices.push(...directActionsBottom);
    }

    const picked = await triggerEvent({
      title,
      text,
      choices: boardChoices
    });

    if (picked && typeof picked === "object" && typeof picked.__unifiedGroupIdx === "number") {
      const targetGrp = validGroups[picked.__unifiedGroupIdx];
      if (!targetGrp) continue;
      const detailChoices = [
        ...targetGrp.offers.map(o => ({ label: o.label, value: o.value })),
        { label: "⬅️ 統合オファーボードに戻る", value: "__BACK_TO_UNIFIED_BOARD__" }
      ];
      const detailPicked = await triggerEvent({
        title: targetGrp.detailTitle || targetGrp.summaryLabel,
        text: targetGrp.detailText || "提示されているオファーを比較して選択するか、統合オファーボードに戻って他リーグを確認してください。",
        choices: detailChoices
      });
      if (detailPicked === "__BACK_TO_UNIFIED_BOARD__") {
        continue;
      }
      return detailPicked;
    }

    return picked;
  }
}

/**
 * MLB・KBO・CPBLからのNPB復帰・移籍査定（年俸・契約年数・実績区分・NPB実績フロア・古巣補正）を統一算出する。
 */
function calculateNpbReturnContract(p = player, opts = {}) {
  const sourceLeague = opts.sourceLeague || (p.leagueMode === "KBO" ? "KBO" : (p.leagueMode === "CPBL" ? "CPBL" : "MLB"));
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  const mlbPed = getMlbPedigreeForNpb(p);
  const mlbGames = Math.max(getMlbCareerGames(p), mlbPed.mlbCareerG || 0);
  const age = p.age || 25;
  const legacy = evaluatePreTransferNpbLegacy(p);
  const isReleasedTeam = isReleasedByTeam(p, opts.teamKey);
  const isFormerTeam = !isReleasedTeam && !opts.isExceptionalReacquire && Boolean(
    opts.isFormerTeam || (opts.teamKey && legacy.lastNpbTeamKey && opts.teamKey === legacy.lastNpbTeamKey)
  );
  const hasPlayedNpb = typeof hasNpbDraftOrPlayHistory === "function"
    ? hasNpbDraftOrPlayHistory(p)
    : Boolean(p.hasPlayedNPB || (p.npbServiceYears || 0) > 0);
  const has40ManOrMajor = mlbGames > 0
    || mlbPed.hasMlbPedigree
    || Boolean(p.mlbHasReached40Man)
    || p.mlbContractType === "MAJOR"
    || p.mlbContractType === "MAJOR_GUARANTEED";

  if (hc === "JP" && !hasPlayedNpb && !opts.allowStudyAbroadDirect) {
    return {
      requiresDraft: true,
      isForeign: false,
      tier: "NPB_DRAFT_REQUIRED",
      tierLabel: "NPBドラフト必須（直海外・NPB未経験）",
      salary: 0,
      minSal: 1000,
      maxSal: 1600,
      years: 0,
      minYears: 0,
      maxYears: 0,
      draftSalary: Math.round((1000 + Math.min(600, Math.max(0, ovr - 45) * 30)) / 100) * 100,
      isBiddingWar: false,
      ikuseiSalary: 0,
      legacy,
      sourceLeague,
      isFormerTeam: false
    };
  }

  let leagueFactor = 1.00;
  if (sourceLeague === "KBO") {
    leagueFactor = legacy.tier === "S" ? 0.95 : (legacy.tier === "A" ? 0.91 : (legacy.tier === "B" ? 0.85 : 0.78));
  } else if (sourceLeague === "CPBL") {
    leagueFactor = legacy.tier === "S" ? 0.92 : (legacy.tier === "A" ? 0.86 : (legacy.tier === "B" ? 0.78 : 0.72));
  }

  const hist = Array.isArray(p.history) ? p.history : [];
  let latestSourceHist = null;
  for (let i = hist.length - 1; i >= 0; i--) {
    const row = hist[i];
    if (!row) continue;
    if ((row.leagueMode || "NPB") === sourceLeague) {
      latestSourceHist = row;
      break;
    }
  }
  const latestAnyHist = hist.length > 0 ? hist[hist.length - 1] : null;
  const curHasActivity = p.current1 && ((p.current1.g || 0) >= 5 || (p.current1.ipOuts || 0) >= 15 || (p.current1.ab || 0) >= 15);
  const refStats = opts.lastSeasonStats
    || (curHasActivity ? p.current1 : null)
    || (latestSourceHist && latestSourceHist.stats1)
    || (latestAnyHist && latestAnyHist.stats1)
    || p.current1
    || {};
  const rawRefTitles = (Array.isArray(opts.lastTitles) && opts.lastTitles.length > 0)
    ? opts.lastTitles
    : ((latestSourceHist && Array.isArray(latestSourceHist.titles)) ? latestSourceHist.titles : []);
  const recentTitles = rawRefTitles.filter(t => isValidPreTransferNpbSeasonTitle(t));

  let perfGrade = "AVERAGE";
  if (p.isPitcher) {
    const ipR = (refStats.ipOuts || 0) / 3;
    const gR = refStats.g || 0;
    const eraR = parseFloat(calcPitcherRates(refStats).era);
    const svR = refStats.sv || 0;
    const hldR = refStats.hld || 0;
    if (sourceLeague === "MLB") {
      if (!isNaN(eraR) && ((ipR >= 140 && eraR <= 2.90) || (gR >= 50 && eraR <= 2.40 && (svR + hldR) >= 25)) || (p.mlbMvpCount || 0) > 0) {
        perfGrade = "DOMINANT";
      } else if (!isNaN(eraR) && ((ipR >= 100 && eraR <= 3.60) || (gR >= 40 && eraR <= 3.10))) {
        perfGrade = "GREAT";
      } else if (!isNaN(eraR) && ((ipR >= 50 && eraR <= 4.30) || (gR >= 25 && eraR <= 3.80))) {
        perfGrade = "GOOD";
      } else if ((ipR < 20 && gR < 10) || (!isNaN(eraR) && eraR >= 5.20)) {
        perfGrade = "POOR";
      }
    } else {
      if ((!isNaN(eraR) && ((ipR >= 120 && eraR <= 2.45) || (gR >= 45 && eraR <= 2.00 && svR >= 25))) || recentTitles.length >= 2) {
        perfGrade = "DOMINANT";
      } else if ((!isNaN(eraR) && ((ipR >= 100 && eraR <= 3.10) || (gR >= 40 && eraR <= 2.60 && (svR + hldR) >= 20))) || (recentTitles.length >= 1 && ipR >= 60)) {
        perfGrade = "GREAT";
      } else if (!isNaN(eraR) && ((ipR >= 75 && eraR <= 3.70) || (gR >= 32 && eraR <= 3.20))) {
        perfGrade = "GOOD";
      } else if ((ipR < 30 && gR < 15) || (!isNaN(eraR) && eraR >= 4.70)) {
        perfGrade = "POOR";
      }
    }
  } else {
    const gR = refStats.g || 0;
    const paR = (refStats.ab || 0) + (refStats.bb || 0) + (refStats.hbp || 0) + (refStats.sf || 0);
    const opsR = parseFloat(calcRates(refStats).ops) || 0;
    const hrR = refStats.hr || 0;
    if (sourceLeague === "MLB") {
      if ((paR >= 400 && opsR >= 0.850) || (paR >= 350 && hrR >= 25) || (p.mlbMvpCount || 0) > 0) {
        perfGrade = "DOMINANT";
      } else if (paR >= 320 && opsR >= 0.770) {
        perfGrade = "GREAT";
      } else if (paR >= 180 && opsR >= 0.690) {
        perfGrade = "GOOD";
      } else if ((paR < 60 && gR < 25) || opsR < 0.600) {
        perfGrade = "POOR";
      }
    } else {
      if ((paR >= 350 && (opsR >= 0.960 || hrR >= 30)) || recentTitles.length >= 2) {
        perfGrade = "DOMINANT";
      } else if ((paR >= 300 && (opsR >= 0.860 || hrR >= 22)) || (recentTitles.length >= 1 && paR >= 250)) {
        perfGrade = "GREAT";
      } else if (paR >= 220 && opsR >= 0.770) {
        perfGrade = "GOOD";
      } else if ((paR < 100 && gR < 35) || opsR < 0.660) {
        perfGrade = "POOR";
      }
    }
  }

  const npbHistYears = legacy.npbSeasons;
  const npbTitles = legacy.npbMajorTitles;
  const isJp = hc === "JP" || Boolean(p.hasNpbDomesticForeignExempt) || Boolean(opts.allowStudyAbroadDirect && p.studyAbroadLocalLeague === "NPB");
  const isVeteran = age >= 35;
  const vetPedNpb = getTopLeagueVeteranPedigree(p);
  const mlbLegNpb = vetPedNpb.mlbLegacy || getMlbVeteranLegacyTier(p);
  const isSlumpOrLowWarNpb = mlbLegNpb.isRecentSlumpOrLowWar;
  const minorEval = evaluateRecentMinorPerfAndPedigree(p);

  const hasMajorInjuryGuard = (p.injuryGamesLeft || 0) >= 35
    || Boolean(p.hadMajorInjuryForComeback)
    || (p.seasonInjuryGames || 0) >= 60;
  const isExtremeDecline = ovr < 44 || (age >= 38 && (ovr < 50 || perfGrade === "POOR"));

  let legacyFloor = 0;
  if (["S", "A", "B"].includes(legacy.tier) && legacy.peakNpbSalary > 0 && !isExtremeDecline) {
    const baseKeepRatio = legacy.tier === "S"
      ? ((legacy.hasNpbMvpOrSawamura || legacy.npbMajorTitles >= 2) ? 0.66 : 0.62)
      : (legacy.tier === "A" ? 0.54 : 0.44);
    const effectivePeak = legacy.peakNpbSalary > 60000
      ? 60000 + (legacy.peakNpbSalary - 60000) * 0.45
      : legacy.peakNpbSalary;
    const ageFloorDecay = age <= 33
      ? 1.00
      : (age === 34 ? 0.93 : (age === 35 ? 0.85 : (age === 36 ? 0.75 : (age === 37 ? 0.64 : Math.max(0.28, 0.50 - (age - 38) * 0.10)))));
    const ovYrs = legacy.overseasYears;
    const blankFloorDecay = ovYrs <= 1
      ? 1.00
      : (ovYrs === 2 ? 0.94 : (ovYrs === 3 ? 0.88 : (ovYrs === 4 ? 0.81 : Math.max(0.55, 0.81 - (ovYrs - 4) * 0.06))));
    let injOrSlumpMult = 1.00;
    if (age >= 38) injOrSlumpMult *= 0.60;
    if (hasMajorInjuryGuard) injOrSlumpMult *= 0.60;
    else if (perfGrade === "POOR") injOrSlumpMult *= 0.85;
    const tierFloorCap = legacy.tier === "S"
      ? (hasMajorInjuryGuard || age >= 38 ? 12000 : 30000)
      : (legacy.tier === "A"
        ? (hasMajorInjuryGuard || age >= 38 ? 7000 : 18000)
        : (hasMajorInjuryGuard || age >= 38 ? 3000 : 6000));
    legacyFloor = Math.min(
      tierFloorCap,
      Math.round((effectivePeak * baseKeepRatio * ageFloorDecay * blankFloorDecay * leagueFactor * injOrSlumpMult) / 100) * 100
    );
  }

  let tier = "MINOR_ONLY";
  let tierLabel = "マイナーのみ";
  let minSal = 3500;
  let maxSal = 10000;
  let salary = 5000;
  let minYears = 1;
  let maxYears = 1;
  let years = 1;
  let isBiddingWar = false;
  let ikuseiSalary = 0;

  if (sourceLeague === "MLB") {
    const isPrimeJp = isJp && age >= 26 && age <= 34 && hasPlayedNpb
      && has40ManOrMajor && (ovr >= 72 || mlbGames >= 250 || mlbPed.mlbCareerWar >= 4.0 || (p.mlbTitlesCount || 0) > 0 || (p.mlbMvpCount || 0) > 0);
    const isPrimeForeign = !isJp && age <= 33 && hasPlayedNpb
      && (npbTitles > 0 || npbHistYears >= 2 || ovr >= 64);

    if (minorEval.isMinorJourneyWithoutTopTier && !vetPedNpb.hasEliteTopLeaguePedigree && mlbLegNpb.isThin && legacy.tier === "C") {
      tier = "MINOR_JOURNEY_REBUILD";
      tierLabel = "マイナー帰り・再起枠";
      minYears = 1;
      maxYears = 1;
      years = 1;
      isBiddingWar = false;
      if (age >= 35 || minorEval.minorRank === "POOR") {
        minSal = 500;
        maxSal = 800;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((500 + Math.max(0, ovr - 45) * 15) / 50) * 50));
      } else if (minorEval.minorRank === "AVERAGE") {
        minSal = 650;
        maxSal = 1200;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((700 + Math.max(0, ovr - 46) * 25) / 50) * 50));
      } else if (minorEval.minorRank === "GREAT" && age <= 32) {
        minSal = 1200;
        maxSal = 1800;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((1250 + Math.max(0, ovr - 48) * 35) / 50) * 50));
      } else {
        minSal = 800;
        maxSal = 1500;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((850 + Math.max(0, ovr - 46) * 35) / 50) * 50));
      }
      if ((age >= 34 || minorEval.minorRank === "POOR") && !mlbPed.forbidNpbIkusei) {
        ikuseiSalary = Math.max(350, Math.min(450, Math.round((360 + Math.max(0, ovr - 42) * 5) / 10) * 10));
      }
    } else if (isJp) {
      if (mlbLegNpb.isLegend && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (isSlumpOrLowWarNpb) {
          tierLabel = "MLBレジェンド大物復帰（不振緩和）";
          minSal = 12000;
          maxSal = 30000;
          const rawLegJpS = 16000 + Math.max(0, ovr - 50) * 650 + Math.min(6000, mlbLegNpb.mlbCareerWar * 250);
          const discLegJpS = age <= 35 ? 0.94 : (age <= 37 ? 0.88 : 0.82);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegJpS * discLegJpS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "MLBレジェンド大物復帰";
          minSal = 20000;
          maxSal = 45000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((24000 + Math.max(0, ovr - 52) * 900 + Math.min(10000, mlbLegNpb.mlbCareerWar * 400)) / 500) * 500));
          minYears = 1; maxYears = age <= 36 ? 2 : 1; years = age <= 36 ? 2 : 1;
        }
        isBiddingWar = true;
      } else if (mlbLegNpb.isProven && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (age >= 35 && isSlumpOrLowWarNpb) {
          tierLabel = "MLB主力実績ベテラン復帰（中堅再起）";
          minSal = 6000;
          maxSal = 13000;
          const rawProvJpS = 7500 + Math.max(0, ovr - 50) * 400 + Math.min(2500, mlbLegNpb.mlbCareerWar * 220);
          const discProvJpS = age <= 35 ? 0.92 : (age <= 37 ? 0.84 : 0.76);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawProvJpS * discProvJpS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "MLB主力実績ベテラン復帰";
          minSal = 12000;
          maxSal = age >= 36 ? 20000 : 25000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((13000 + Math.max(0, ovr - 52) * 600 + Math.min(4000, mlbLegNpb.mlbCareerWar * 300)) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isVeteran) {
        if ((vetPedNpb.hasStrongNpbPedigree || legacy.tier === "S" || legacy.tier === "A") && age <= 38) {
          tier = "VETERAN_RETURN";
          tierLabel = "上位リーグ主力実績ベテラン復帰";
          minSal = legacy.tier === "S" ? 12000 : 8500;
          maxSal = isSlumpOrLowWarNpb ? 16000 : 26000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((10500 + Math.max(0, ovr - 52) * 550 + Math.min(4000, vetPedNpb.npbCareerWar * 180)) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else if (mlbLegNpb.isThin && isSlumpOrLowWarNpb) {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン復帰（実績薄・再起査定）";
          minSal = age >= 36 ? 3000 : 2500;
          maxSal = age >= 36 ? 6000 : 7000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((minSal + Math.max(0, ovr - 48) * 180 + Math.min(800, mlbGames * 3)) / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン帰り（35歳以上）";
          minSal = 4500;
          maxSal = 12000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((4500 + Math.max(0, ovr - 50) * 320 + Math.min(2000, mlbGames * 5)) / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isPrimeJp) {
        tier = "PRIME_RETURN";
        tierLabel = "全盛期帰り";
        minSal = 35000;
        maxSal = 60000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((35000 + Math.max(0, ovr - 68) * 1800 + Math.min(8000, mlbGames * 15) + ((p.mlbTitlesCount || 0) * 3000)) / 500) * 500));
        minYears = 2; maxYears = 4;
        years = (ovr >= 76 || (p.mlbTitlesCount || 0) > 0) ? 4 : (ovr >= 72 ? 3 : 2);
        isBiddingWar = true;
      } else if (has40ManOrMajor) {
        tier = "MLB_40MAN";
        const isMlbSemiRegJp = mlbPed.hasMlbPedigree;
        const npbCareerWarJp = Math.max(0, vetPedNpb.npbCareerWar || 0);
        const npbMajorAwardsJp = vetPedNpb.npbMajorAwards || 0;
        const npbPrevBonus = Math.min(
          12000,
          npbCareerWarJp * 350 + npbTitles * 1800 + npbMajorAwardsJp * 3500 + npbHistYears * 450
        );
        const hasStrongNpbPrev = vetPedNpb.hasStrongNpbPedigree || legacy.tier === "S" || legacy.tier === "A" || npbPrevBonus >= 8000 || npbTitles >= 2 || npbMajorAwardsJp >= 1;
        tierLabel = isMlbSemiRegJp
          ? "MLB準レギュラー〜主力帰り"
          : (hasStrongNpbPrev ? "40人枠経験・元NPB主力帰り" : "40人枠経験あり");
        minSal = Math.max(
          isMlbSemiRegJp ? 10000 : 12000,
          legacy.tier === "S" || vetPedNpb.isNpbLegendTier ? 16000 : (hasStrongNpbPrev ? 11000 : 0)
        );
        maxSal = Math.min(45000, 35000 + Math.round((npbPrevBonus >= 4000 ? (npbPrevBonus - 2000) : 0) / 500) * 500);
        const warBoostJp = Math.max(0, mlbPed.mlbCareerWar) * 3500;
        const slumpMult40 = perfGrade === "POOR" ? 0.72 : (perfGrade === "AVERAGE" ? 0.84 : 1.00);
        const rawSal40 = (11000 + Math.max(0, ovr - 52) * 700 + warBoostJp + Math.min(6000, mlbGames * 30) + npbPrevBonus) * slumpMult40;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(rawSal40 / 500) * 500));
        minYears = 1;
        maxYears = hasStrongNpbPrev && age <= 33 ? 4 : 3;
        if (hasStrongNpbPrev && age <= 32 && (ovr >= 66 || vetPedNpb.isNpbLegendTier || npbMajorAwardsJp >= 1 || legacy.tier === "S")) {
          years = 4;
        } else if (ovr >= 66 || npbHistYears >= 5 || mlbPed.mlbCareerWar >= 2.0 || hasStrongNpbPrev) {
          years = 3;
        } else if (ovr >= 58 || mlbGames >= 30 || isMlbSemiRegJp || npbHistYears >= 3 || npbTitles >= 1) {
          years = 2;
        } else {
          years = 1;
        }
        if ((isMlbSemiRegJp || hasStrongNpbPrev) && age <= 33) isBiddingWar = true;
      } else {
        tier = "MINOR_ONLY";
        const npbCareerWarMin = Math.max(0, vetPedNpb.npbCareerWar || 0);
        const npbMajorAwardsMin = vetPedNpb.npbMajorAwards || 0;
        const npbPrevBonusMin = Math.min(
          10000,
          npbCareerWarMin * 280 + npbTitles * 1400 + npbMajorAwardsMin * 2800 + npbHistYears * 350
        );
        const hasSolidNpbPrev = legacy.tier === "B" || npbHistYears >= 3 || npbTitles > 0 || npbCareerWarMin >= 5.0 || vetPedNpb.hasStrongNpbPedigree;
        const hasStrongNpbMinorPrev = legacy.tier === "S" || legacy.tier === "A" || vetPedNpb.hasStrongNpbPedigree || npbPrevBonusMin >= 5500 || npbTitles >= 2 || npbMajorAwardsMin >= 1;
        tierLabel = hasStrongNpbMinorPrev ? "マイナーのみ（元NPB主力実績）" : "マイナーのみ";
        minSal = hasStrongNpbMinorPrev ? (legacy.tier === "S" ? 12000 : 8000) : (hasSolidNpbPrev ? 6000 : 3500);
        maxSal = hasStrongNpbMinorPrev
          ? Math.min(25000, 14000 + Math.round(npbPrevBonusMin / 500) * 500)
          : (hasSolidNpbPrev ? Math.min(15000, 10000 + Math.round((npbPrevBonusMin * 0.5) / 500) * 500) : 6000);
        const baseMinorSal = (hasStrongNpbMinorPrev ? 8500 : (hasSolidNpbPrev ? 6000 : 3500)) + Math.max(0, ovr - 48) * 220 + (hasSolidNpbPrev || hasStrongNpbMinorPrev ? npbPrevBonusMin : 0);
        salary = Math.max(minSal, Math.min(maxSal, Math.round(baseMinorSal / 100) * 100));
        minYears = 1;
        maxYears = hasStrongNpbMinorPrev ? (legacy.tier === "S" ? 3 : 2) : 1;
        years = (hasStrongNpbMinorPrev && (ovr >= 58 || vetPedNpb.isNpbLegendTier || npbMajorAwardsMin >= 1 || legacy.tier === "A" || legacy.tier === "S")) ? 2 : 1;
        if (hasStrongNpbMinorPrev && age <= 33) isBiddingWar = true;
      }
    } else {
      if (mlbLegNpb.isLegend && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (isSlumpOrLowWarNpb) {
          tierLabel = "大物MLBレジェンド助っ人（不振緩和・大型枠）";
          minSal = 12000;
          maxSal = 30000;
          const rawLegFS = 17000 + Math.max(0, ovr - 50) * 650 + Math.min(6000, mlbLegNpb.mlbCareerWar * 250);
          const discLegFS = age <= 35 ? 0.94 : (age <= 37 ? 0.88 : 0.82);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegFS * discLegFS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "大物MLBレジェンド助っ人";
          minSal = 20000;
          maxSal = 45000;
          const rawLegF = 24000 + Math.max(0, ovr - 54) * 850 + Math.min(9000, mlbLegNpb.mlbCareerWar * 400);
          const discLegF = age <= 36 ? 0.92 : (age === 37 ? 0.85 : 0.78);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegF * discLegF) / 500) * 500));
          minYears = 1; maxYears = age <= 36 ? 2 : 1; years = age <= 36 ? 2 : 1;
        }
        isBiddingWar = true;
      } else if (mlbLegNpb.isProven && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (age >= 35 && isSlumpOrLowWarNpb) {
          tierLabel = "MLB主力実績ベテラン助っ人（中堅〜準大型）";
          minSal = 6000;
          maxSal = 13000;
          const rawProvFS = 7500 + Math.max(0, ovr - 50) * 400 + Math.min(3000, mlbLegNpb.mlbCareerWar * 250);
          const discProvFS = age <= 35 ? 0.92 : (age <= 37 ? 0.84 : 0.76);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawProvFS * discProvFS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "MLB主力実績ベテラン助っ人";
          minSal = 11000;
          maxSal = age >= 36 ? 19000 : 24000;
          const rawStarF = 13500 + Math.max(0, ovr - 52) * 550 + Math.min(4000, mlbLegNpb.mlbCareerWar * 300);
          const discStarF = age <= 35 ? 0.92 : (age <= 37 ? 0.84 : 0.74);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawStarF * discStarF) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isVeteran) {
        if (mlbLegNpb.isThin && !vetPedNpb.hasStrongNpbPedigree && isSlumpOrLowWarNpb) {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン外国人・実績薄（再起査定）";
          minSal = age >= 36 ? 3000 : 2500;
          maxSal = age >= 36 ? 6000 : 7000;
          const rawThinF = (age >= 36 ? 3200 : 2800) + Math.max(0, ovr - 48) * 180 + Math.min(800, mlbGames * 3);
          salary = Math.max(minSal, Math.min(maxSal, Math.round(rawThinF / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン外国人（35歳以上）";
          minSal = 4500;
          maxSal = 12000;
          const rawVetF = 6500 + Math.max(0, ovr - 52) * 300 + Math.min(1800, mlbGames * 5);
          const discVetF = getForeignAgeDiscount(age, (p.mlbTitlesCount || 0) > 0 || npbTitles > 0);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawVetF * discVetF) / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isPrimeForeign) {
        tier = "PRIME_RETURN";
        tierLabel = "NPB実績あり再復帰";
        minSal = 25000;
        maxSal = 50000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((25000 + Math.max(0, ovr - 60) * 1400 + npbTitles * 4000) / 500) * 500));
        minYears = 1; maxYears = 2;
        years = (ovr >= 68 || npbTitles >= 1) ? 2 : 1;
        isBiddingWar = true;
      } else if (has40ManOrMajor || mlbLegNpb.isLegend || mlbLegNpb.isProven) {
        tier = "MLB_40MAN";
        const isSuperMlbForeign = mlbLegNpb.isLegend || (ovr >= 72 && mlbGames >= 200) || mlbPed.mlbCareerWar >= 5.0 || (p.mlbTitlesCount || 0) > 0;
        const isMlbSemiRegForeign = mlbLegNpb.isProven || mlbPed.hasMlbPedigree || mlbGames >= 60;
        if (isSuperMlbForeign) {
          tierLabel = "大物MLBスター級（40人枠）";
          minSal = 20000;
          maxSal = 38000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((22000 + Math.max(0, ovr - 64) * 800 + Math.min(8000, mlbPed.mlbCareerWar * 650)) / 500) * 500));
          minYears = 1; maxYears = 2;
          years = age <= 33 ? 2 : 1;
          isBiddingWar = true;
        } else if (isMlbSemiRegForeign) {
          tierLabel = "MLB準レギュラー〜主力級助っ人";
          minSal = 8000;
          maxSal = 25000;
          const warScoreF = Math.max(0, Math.min(4.5, mlbPed.mlbCareerWar)) * 2600;
          const gameScoreF = Math.min(4000, mlbGames * 18);
          const ovrScoreF = Math.max(0, ovr - 52) * 550;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((8500 + warScoreF + gameScoreF + ovrScoreF) / 500) * 500));
          minYears = 1; maxYears = 2;
          years = (age <= 31 && (ovr >= 62 || mlbPed.mlbCareerWar >= 1.6 || mlbGames >= 150)) ? 2 : 1;
          isBiddingWar = true;
        } else {
          tierLabel = "標準4A・メジャー控え級";
          minSal = 8000;
          maxSal = 16000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((8500 + Math.max(0, ovr - 54) * 600 + mlbGames * 60) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else {
        tier = "MINOR_ONLY";
        tierLabel = "マイナーのみ（新規来日）";
        minSal = 4000;
        maxSal = 9000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((4000 + Math.max(0, ovr - 48) * 280) / 100) * 100));
        minYears = 1; maxYears = 1; years = 1;
        if (age <= 23 && !mlbPed.forbidNpbIkusei) {
          ikuseiSalary = Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, ovr - 42) * 80) / 100) * 100));
        }
      }
    }
  } else {
    // KBO / CPBL → NPB 復帰・移籍査定（リーグ係数 × 移籍前NPB実績ティア連動）
    const ageDiscAsian = age <= 33 ? 1.00
      : (age === 34 ? 0.94 : (age === 35 ? 0.86 : (age === 36 ? 0.76 : (age === 37 ? 0.66 : 0.52))));
    const wbcMultAsian = p.wbcProven ? 1.12 : 1.00;
    const perfMapS = { DOMINANT: 20000, GREAT: 16000, GOOD: 13000, AVERAGE: 9500, POOR: 6000 };
    const perfMapA = { DOMINANT: 13500, GREAT: 10500, GOOD: 8000, AVERAGE: 5500, POOR: 3200 };
    const perfMapB = { DOMINANT: 7200, GREAT: 5200, GOOD: 3600, AVERAGE: 2200, POOR: 1200 };
    const perfMapCLocal = { DOMINANT: 2800, GREAT: 2000, GOOD: 1300, AVERAGE: 850, POOR: 550 };
    const perfMapCForeign = { DOMINANT: 8200, GREAT: 5600, GOOD: 3600, AVERAGE: 2400, POOR: 1500 };

    if (legacy.tier === "S") {
      tier = "NPB_LEGACY_S";
      tierLabel = `${sourceLeague}経由・元NPBスター(S級)復帰`;
      const rawS = (perfMapS[perfGrade] + Math.max(0, ovr - 54) * 320 + recentTitles.length * 1200 + Math.min(3000, legacy.npbMajorTitles * 700)) * leagueFactor * ageDiscAsian * wbcMultAsian;
      minSal = 5000;
      maxSal = 38000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(rawS / 500) * 500));
      isBiddingWar = !isExtremeDecline && age <= 36;
    } else if (legacy.tier === "A") {
      tier = "NPB_LEGACY_A";
      tierLabel = `${sourceLeague}経由・元NPB主力(A級)復帰`;
      const rawA = (perfMapA[perfGrade] + Math.max(0, ovr - 52) * 280 + recentTitles.length * 1000 + Math.min(1800, legacy.npbSeasons * 250)) * leagueFactor * ageDiscAsian * wbcMultAsian;
      minSal = 3000;
      maxSal = 25000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(rawA / 500) * 500));
      isBiddingWar = !isExtremeDecline && age <= 35;
    } else if (legacy.tier === "B") {
      tier = "NPB_LEGACY_B";
      tierLabel = `${sourceLeague}経由・元NPB戦力(B級)復帰`;
      const rawB = (perfMapB[perfGrade] + Math.max(0, ovr - 48) * 200 + recentTitles.length * 700) * leagueFactor * ageDiscAsian * wbcMultAsian;
      const baseForeignBumpB = !isJp ? 1500 : 0;
      minSal = !isJp ? 2200 : 1000;
      maxSal = 13000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round((rawB + baseForeignBumpB) / 100) * 100));
    } else if (!isJp && (mlbLegNpb.isLegend || mlbLegNpb.isProven)) {
      tier = "MLB_PEDIGREE_ASIAN_TRANSFER";
      tierLabel = `${sourceLeague}経由・MLB実績助っ人`;
      const baseMlbA = mlbLegNpb.isLegend ? 21000 : 12500;
      const perfBonusMlbA = perfGrade === "DOMINANT" ? 5000 : (perfGrade === "GREAT" ? 2500 : (perfGrade === "POOR" ? -3000 : 0));
      minSal = mlbLegNpb.isLegend ? 10000 : 6000;
      maxSal = mlbLegNpb.isLegend ? 36000 : 24000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(((baseMlbA + perfBonusMlbA + Math.max(0, ovr - 54) * 350) * leagueFactor * ageDiscAsian) / 500) * 500));
      isBiddingWar = age <= 36;
    } else if (!isJp && ((hc === "KR" && sourceLeague === "KBO") || (hc === "TW" && sourceLeague === "CPBL")) && (perfGrade === "DOMINANT" || perfGrade === "GREAT")) {
      tier = "ASIAN_STAR_IMPORT";
      tierLabel = `${sourceLeague}スター助っ人移籍`;
      const starBase = sourceLeague === "KBO"
        ? (perfGrade === "DOMINANT" ? 26000 : 17000)
        : (perfGrade === "DOMINANT" ? 9000 : 6000);
      minSal = sourceLeague === "KBO" ? 8000 : 3500;
      maxSal = sourceLeague === "KBO" ? 40000 : 15000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(((starBase + recentTitles.length * 2500 + Math.max(0, ovr - 56) * 400) * leagueFactor * ageDiscAsian * wbcMultAsian) / 500) * 500));
      isBiddingWar = perfGrade === "DOMINANT" && age <= 32;
    } else {
      tier = isJp ? "UNPROVEN_LOCAL_RETURN" : "ASIAN_IMPORT";
      tierLabel = isJp ? `${sourceLeague}経由・再起復帰（NPB1軍実績薄）` : `${sourceLeague}経由・外国人助っ人`;
      const baseC = isJp
        ? (perfMapCLocal[perfGrade] + Math.max(0, ovr - 48) * 100 + recentTitles.length * 500)
        : (perfMapCForeign[perfGrade] + Math.max(0, ovr - 50) * 180 + recentTitles.length * 700);
      const rawC = baseC * leagueFactor * ageDiscAsian * wbcMultAsian;
      const unitC = rawC < 1000 ? 50 : 100;
      minSal = isJp ? 550 : 1500;
      maxSal = isJp ? (perfGrade === "DOMINANT" ? 5000 : 3500) : (perfGrade === "DOMINANT" ? 12000 : 8000);
      salary = Math.max(minSal, Math.min(maxSal, Math.round(rawC / unitC) * unitC));
      if (!mlbPed.forbidNpbIkusei && age <= 28 && (perfGrade === "POOR" || (perfGrade === "AVERAGE" && ovr < 48))) {
        ikuseiSalary = isJp ? 380 : 1500;
      }
    }

    // 契約年数（KBO / CPBL復帰：S・Aは複数年解放、Cは原則単年中心で無双時のみ2年）
    if (isExtremeDecline || hasMajorInjuryGuard || age >= 38) {
      minYears = 1; maxYears = 1; years = 1;
    } else if (legacy.tier === "S") {
      if (ovr >= 54 && perfGrade !== "POOR") {
        maxYears = age <= 34 ? 4 : (age <= 36 ? 2 : 1);
        years = (age <= 33 && (perfGrade === "DOMINANT" || perfGrade === "GREAT"))
          ? Math.min(maxYears, ovr >= 68 ? 4 : 3)
          : (age <= 35 ? Math.min(maxYears, 2) : 1);
      } else {
        minYears = 1; maxYears = 1; years = 1;
      }
    } else if (legacy.tier === "A") {
      if (ovr >= 52 && perfGrade !== "POOR") {
        maxYears = age <= 34 ? 3 : (age <= 36 ? 2 : 1);
        years = (age <= 34 && (perfGrade === "DOMINANT" || perfGrade === "GREAT" || perfGrade === "GOOD"))
          ? Math.min(maxYears, (ovr >= 64 && perfGrade === "DOMINANT") ? 3 : 2)
          : 1;
      } else {
        minYears = 1; maxYears = 1; years = 1;
      }
    } else if (legacy.tier === "B") {
      maxYears = (age <= 33 && (perfGrade === "DOMINANT" || perfGrade === "GREAT")) ? 2 : 1;
      years = (age <= 31 && perfGrade === "DOMINANT") ? 2 : 1;
    } else {
      const can2YrC = perfGrade === "DOMINANT" && age <= 32 && ovr >= 55;
      minYears = 1;
      maxYears = can2YrC ? 2 : 1;
      years = can2YrC ? 2 : 1;
    }
  }

  if (opts.isFromDFA && tier !== "VETERAN_RETURN") {
    const dfaMult = sourceLeague === "MLB" ? 0.85 : 0.88;
    const unitD = salary < 1000 ? 50 : 100;
    salary = Math.max(minSal, Math.round((salary * dfaMult) / unitD) * unitD);
  }

  // 移籍前ピークNPB年俸による実績フロアで下支え
  if (legacyFloor > 0) {
    maxSal = Math.max(maxSal, legacyFloor);
    salary = Math.max(salary, legacyFloor);
  }

  // 古巣NPB球団補正（S: +15〜20%、A: +10〜15% ＋ 複数年優先）
  if (isFormerTeam && !isExtremeDecline) {
    let formerMult = 1.00;
    if (legacy.tier === "S") {
      formerMult = 1.15 + (opts.applyMarketVariance ? Math.random() * 0.05 : 0.025);
      if (!hasMajorInjuryGuard && age <= 36) {
        maxYears = Math.max(maxYears, age <= 34 ? 4 : 2);
        minYears = Math.max(minYears, age <= 34 ? 2 : 1);
        years = Math.min(maxYears, Math.max(years, age <= 34 ? 3 : 2));
      }
    } else if (legacy.tier === "A") {
      formerMult = 1.10 + (opts.applyMarketVariance ? Math.random() * 0.05 : 0.025);
      if (!hasMajorInjuryGuard && age <= 35) {
        maxYears = Math.max(maxYears, age <= 34 ? 3 : 2);
        minYears = Math.max(minYears, age <= 34 ? 2 : 1);
        years = Math.min(maxYears, Math.max(years, age <= 34 ? 2 : 1));
      }
    } else if (legacy.tier === "B") {
      formerMult = 1.05 + (opts.applyMarketVariance ? Math.random() * 0.03 : 0.015);
    } else {
      formerMult = 1.03;
    }
    const unitF = salary < 1000 ? 50 : 100;
    salary = Math.round((salary * formerMult) / unitF) * unitF;
    maxSal = Math.max(maxSal, salary);
  } else if (opts.applyMarketVariance) {
    const unitV = salary < 1000 ? 50 : 100;
    const jitter = 0.94 + Math.random() * 0.12;
    salary = Math.max(minSal, Math.min(maxSal, Math.round((salary * jitter) / unitV) * unitV));
  }

  // S/A級が極端な衰えでない場合、MLB復帰でもKBO/CPBL復帰でも契約年数の下限整合を確保
  if (sourceLeague === "MLB" && !isExtremeDecline && !hasMajorInjuryGuard && age <= 34) {
    if (legacy.tier === "S" && ovr >= 56 && perfGrade !== "POOR") {
      maxYears = Math.max(maxYears, 4);
      years = Math.max(years, 2);
    } else if (legacy.tier === "A" && ovr >= 54 && perfGrade !== "POOR") {
      maxYears = Math.max(maxYears, 3);
      years = Math.max(years, 2);
    }
  }
  years = Math.max(minYears, Math.min(maxYears, years));

  return {
    requiresDraft: false,
    isForeign: !isJp,
    tier,
    tierLabel,
    salary,
    minSal,
    maxSal,
    years,
    minYears,
    maxYears,
    draftSalary: 0,
    isBiddingWar,
    ikuseiSalary,
    legacy,
    legacyFloor,
    leagueFactor,
    perfGrade,
    sourceLeague,
    isFormerTeam
  };
}

/**
 * MLB→NPB復帰・来日の年俸・契約年数・実績区分（2026年基準）算出（calculateNpbReturnContract へ委譲）
 */
function calculateNpbReturnOffer(p = player, opts = {}) {
  return calculateNpbReturnContract(p, { sourceLeague: "MLB", ...opts });
}

/**
 * MLB→KBO復帰・移籍の年俸・契約年数・ドラフト要否算出（2026年基準）
 */
function calculateKboReturnOffer(p = player, opts = {}) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const mlbGames = getMlbCareerGames(p);
  const age = p.age || 25;
  const minorEvalK = evaluateRecentMinorPerfAndPedigree(p);
  const vetPedK = getTopLeagueVeteranPedigree(p);
  const mlbLegK = vetPedK.mlbLegacy || getMlbVeteranLegacyTier(p);

  if (hc === "KR") {
    const hasPlayedKbo = typeof hasPlayedHomeLeague === "function"
      ? hasPlayedHomeLeague(p, "KBO")
      : Boolean(p.hasPlayedKBO || (p.kboYearsCount || 0) > 0);
    if (!hasPlayedKbo) {
      return {
        requiresDraft: true,
        slotType: "DOMESTIC",
        salary: 0,
        years: 0,
        displayYears: 0,
        yearsLabel: "ドラフト指名",
        draftSalary: 330,
        tier: "KBO_DRAFT_REQUIRED",
        tierLabel: "KBO新人ドラフト必須",
        restrictedTeamKey: null
      };
    }

    const restrictedTeamKey = (p.kboPostedFromTeamKey && kboTeamsData[p.kboPostedFromTeamKey])
      ? p.kboPostedFromTeamKey
      : null;

    let salary = 4500;
    let years = 1;
    let tier = "MINOR_ONLY";
    let tierLabel = "マイナーのみ帰り";

    if (minorEvalK.isMinorJourneyWithoutTopTier && !vetPedK.hasEliteTopLeaguePedigree) {
      years = 1;
      tier = "MINOR_JOURNEY_REBUILD";
      tierLabel = "マイナー帰り・再起枠";
      if (age >= 35 || minorEvalK.minorRank === "POOR") {
        salary = Math.max(330, Math.min(600, Math.round((330 + Math.max(0, ovr - 44) * 14) / 10) * 10));
      } else if (minorEvalK.minorRank === "AVERAGE") {
        salary = Math.max(450, Math.min(850, Math.round((480 + Math.max(0, ovr - 45) * 20) / 10) * 10));
      } else if (minorEvalK.minorRank === "GREAT" && age <= 32) {
        salary = Math.max(900, Math.min(1400, Math.round((950 + Math.max(0, ovr - 48) * 30) / 50) * 50));
      } else {
        salary = Math.max(600, Math.min(1150, Math.round((650 + Math.max(0, ovr - 46) * 28) / 50) * 50));
      }
    } else if (vetPedK.isMlbLegendTier || (vetPedK.hasStrongMlbPedigree && ovr >= 62) || ovr >= 72 || (mlbGames >= 250 && ovr >= 66) || (p.mlbMvpCount || 0) > 0 || (p.mlbTitlesCount || 0) > 0) {
      salary = Math.max(20000, Math.min(30000, Math.round((20000 + Math.max(0, ovr - 64) * 900 + Math.min(4000, mlbGames * 8) + Math.min(4000, vetPedK.mlbCareerWar * 250)) / 500) * 500));
      years = (ovr >= 78 || (p.mlbMvpCount || 0) > 0) ? 6 : (ovr >= 74 ? 5 : 4);
      if (age >= 38) years = 1;
      else if (age >= 36) years = Math.min(2, years);
      else if (age >= 35) years = Math.min(3, years);
      tier = "MLB_LEGEND";
      tierLabel = "MLBレジェンド帰り";
    } else if (mlbGames > 0 || p.mlbHasReached40Man || vetPedK.hasStrongMlbPedigree) {
      const strongFloorKr = (vetPedK.hasStrongMlbPedigree && age <= 38) ? 13000 : 10000;
      salary = Math.max(strongFloorKr, Math.min(18000, Math.round((10000 + Math.max(0, ovr - 55) * 450 + Math.min(3500, mlbGames * 25)) / 500) * 500));
      years = ovr >= 66 ? 4 : ((mlbGames >= 60 || ovr >= 61) ? 3 : ((mlbGames >= 15 || ovr >= 57) ? 2 : 1));
      if (age >= 37) years = 1;
      else if (age >= 35) years = Math.min(2, years);
      tier = "MLB_40MAN";
      tierLabel = "MLB 40人枠経験帰り";
    } else {
      const shallowKbo = (p.kboYearsCount || 0) <= 3 && ovr < 54;
      if (shallowKbo) {
        salary = Math.max(3000, Math.min(4500, Math.round((3000 + Math.max(0, ovr - 45) * 160) / 100) * 100));
      } else {
        salary = Math.max(4500, Math.min(8000, Math.round((4500 + Math.max(0, ovr - 48) * 280) / 100) * 100));
      }
      years = 1;
      tier = "MINOR_ONLY";
      tierLabel = "マイナーのみ帰り";
    }

    return {
      requiresDraft: false,
      slotType: "DOMESTIC",
      salary,
      years,
      displayYears: years,
      yearsLabel: years === 1 ? "単年" : `${years}年`,
      tier,
      tierLabel,
      restrictedTeamKey
    };
  }

  // 外国人選手（通常外国人枠 / アジアクォーター枠）
  const slotType = (opts.forceSlotType === "FOREIGN" || opts.forceSlotType === "ASIA_QUARTER")
    ? opts.forceSlotType
    : ((hc === "JP" || hc === "TW") ? "ASIA_QUARTER" : "FOREIGN");

  let salary = 3000;
  let tier = slotType;
  let tierLabel = "";
  if (minorEvalK.isMinorJourneyWithoutTopTier && !vetPedK.hasEliteTopLeaguePedigree && mlbLegK.isThin) {
    if (age >= 35 || minorEvalK.minorRank === "POOR") {
      salary = Math.max(330, Math.min(600, Math.round((330 + Math.max(0, ovr - 44) * 14) / 10) * 10));
    } else if (minorEvalK.minorRank === "AVERAGE") {
      salary = Math.max(450, Math.min(850, Math.round((480 + Math.max(0, ovr - 45) * 20) / 10) * 10));
    } else if (minorEvalK.minorRank === "GREAT" && age <= 32) {
      salary = Math.max(900, Math.min(1400, Math.round((950 + Math.max(0, ovr - 48) * 30) / 50) * 50));
    } else {
      salary = Math.max(600, Math.min(1150, Math.round((650 + Math.max(0, ovr - 46) * 28) / 50) * 50));
    }
    tierLabel = slotType === "ASIA_QUARTER" ? "アジアクォーター枠（マイナー再起）" : "外国人枠（マイナー再起）";
  } else if (slotType === "ASIA_QUARTER") {
    salary = Math.max(2200, Math.min(3000, Math.round((2200 + Math.max(0, ovr - 48) * 60 + (mlbGames > 0 ? 300 : 0)) / 100) * 100));
    if ((mlbLegK.isLegend || mlbLegK.isProven) && age <= 38) {
      salary = Math.max(mlbLegK.isLegend ? 2700 : 2500, Math.min(3000, salary));
      tierLabel = "アジアクォーター枠・上位実績特例（上限20万ドル）";
    } else if (mlbLegK.isThin && age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
      salary = Math.max(1500, Math.min(2400, Math.round((salary * 0.72) / 100) * 100));
      tierLabel = "アジアクォーター枠（ベテラン再起）";
    } else {
      if (age >= 35) {
        const disc = getForeignAgeDiscount(age, false);
        salary = Math.max(1800, Math.min(3000, Math.round((salary * disc) / 100) * 100));
      }
      tierLabel = "アジアクォーター枠（上限20万ドル）";
    }
  } else {
    salary = Math.max(10000, Math.min(15000, Math.round((10000 + Math.max(0, ovr - 55) * 320 + Math.min(2000, mlbGames * 15)) / 100) * 100));
    if (mlbLegK.isLegend && age <= 38) {
      const kboLegFloor = mlbLegK.isRecentSlumpOrLowWar ? 11500 : 13000;
      const kboLegCeil = mlbLegK.isRecentSlumpOrLowWar ? 14500 : 15000;
      salary = Math.max(kboLegFloor, Math.min(kboLegCeil, Math.round((12000 + Math.max(0, ovr - 50) * 120) / 100) * 100));
      tierLabel = "一般外国人枠・大物MLBレジェンド（初年度上限100万ドル）";
    } else if (mlbLegK.isProven && age <= 38) {
      if (age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
        salary = Math.max(7500, Math.min(12500, Math.round((8500 + Math.max(0, ovr - 50) * 160) / 100) * 100));
        tierLabel = "一般外国人枠・MLB実績ベテラン（中堅査定）";
      } else {
        salary = Math.max(10500, Math.min(15000, Math.round((10500 + Math.max(0, ovr - 52) * 200) / 100) * 100));
        tierLabel = "一般外国人枠・MLB実績ベテラン（初年度上限100万ドル）";
      }
    } else if (mlbLegK.isThin && age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
      salary = Math.max(4000, Math.min(8000, Math.round((4500 + Math.max(0, ovr - 48) * 150) / 100) * 100));
      tierLabel = "一般外国人枠・ベテラン実績薄（再起査定）";
    } else {
      if (age >= 35) {
        const disc = getForeignAgeDiscount(age, ovr >= 68);
        salary = Math.max(4500, Math.min(15000, Math.round((salary * disc) / 100) * 100));
      }
      tierLabel = "一般外国人枠（初年度上限100万ドル）";
    }
  }

  return {
    requiresDraft: false,
    slotType,
    salary,
    years: 1,
    displayYears: 1,
    yearsLabel: "単年",
    tier,
    tierLabel,
    restrictedTeamKey: null
  };
}

/**
 * MLB→CPBL復帰・移籍の年俸・契約年数・ドラフト要否算出（2026年基準）
 */
function calculateCpblReturnOffer(p = player, opts = {}) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const mlbGames = getMlbCareerGames(p);
  const mlbYearsWithGames = getMlbYearsWithGames(p);
  const age = p.age || 25;
  const minorEvalC = evaluateRecentMinorPerfAndPedigree(p);
  const vetPedC = getTopLeagueVeteranPedigree(p);
  const mlbLegC = vetPedC.mlbLegacy || getMlbVeteranLegacyTier(p);

  if (hc === "TW") {
    const hasPlayedCpbl = typeof hasPlayedHomeLeague === "function"
      ? hasPlayedHomeLeague(p, "CPBL")
      : Boolean(p.hasPlayedCPBL || (p.cpblServiceYears || 0) > 0);
    const requiresDraft = !hasPlayedCpbl;
    const isMidSeasonDraft = Boolean(opts.isMidSeasonDraft || requiresDraft);

    let salary = 2000;
    let years = 1;
    let tier = "MINOR_ONLY";
    let tierLabel = "マイナーのみ組";

    if (minorEvalC.isMinorJourneyWithoutTopTier && !vetPedC.hasEliteTopLeaguePedigree) {
      years = 1;
      tier = "MINOR_JOURNEY_REBUILD";
      tierLabel = "マイナー帰り・再起枠";
      if (age >= 35 || minorEvalC.minorRank === "POOR") {
        salary = Math.max(280, Math.min(500, Math.round((280 + Math.max(0, ovr - 44) * 12) / 10) * 10));
      } else if (minorEvalC.minorRank === "AVERAGE") {
        salary = Math.max(380, Math.min(700, Math.round((400 + Math.max(0, ovr - 45) * 18) / 10) * 10));
      } else if (minorEvalC.minorRank === "GREAT" && age <= 32) {
        salary = Math.max(700, Math.min(1100, Math.round((750 + Math.max(0, ovr - 48) * 25) / 50) * 50));
      } else {
        salary = Math.max(480, Math.min(900, Math.round((520 + Math.max(0, ovr - 46) * 22) / 50) * 50));
      }
    } else if (vetPedC.isMlbLegendTier || (vetPedC.hasStrongMlbPedigree && ovr >= 60) || ((mlbYearsWithGames >= 2 || mlbGames >= 120) && ovr >= 70)) {
      salary = Math.max(9500, Math.min(13000, Math.round((10000 + Math.max(0, ovr - 64) * 320 + Math.min(1200, mlbGames * 4)) / 100) * 100));
      years = age >= 37 ? 1 : (age >= 35 ? 2 : 3);
      tier = "MLB_STAR";
      tierLabel = "MLB主力実績組";
    } else if (mlbGames > 0 || p.mlbHasReached40Man || vetPedC.hasStrongMlbPedigree) {
      const strongFloorTw = (vetPedC.hasStrongMlbPedigree && age <= 38) ? 6500 : 4500;
      salary = Math.max(strongFloorTw, Math.min(7500, Math.round((4500 + Math.max(0, ovr - 55) * 200 + Math.min(1200, mlbGames * 15)) / 100) * 100));
      years = (age >= 36) ? 1 : ((ovr >= 62 || mlbGames >= 40) ? 3 : 2);
      tier = "MLB_40MAN";
      tierLabel = "MLB 40人枠経験組";
    } else if (age <= 23 || ovr < 48) {
      salary = Math.max(1200, Math.min(2000, Math.round((1200 + Math.max(0, ovr - 40) * 90) / 100) * 100));
      years = 1;
      tier = "MINOR_YOUNG";
      tierLabel = "マイナー若手組";
    } else {
      salary = Math.max(2000, Math.min(3800, Math.round((2000 + Math.max(0, ovr - 48) * 150) / 100) * 100));
      years = ovr >= 54 ? 2 : 1;
      tier = "MINOR_ONLY";
      tierLabel = "マイナーのみ組";
    }

    const displayYears = isMidSeasonDraft ? years + 0.5 : years;
    return {
      requiresDraft,
      slotType: "DOMESTIC",
      salary,
      years,
      displayYears,
      yearsLabel: `${displayYears}年`,
      tier,
      tierLabel
    };
  }

  // 洋將枠（外国人選手）
  let salary = 4500;
  let tier = "FOREIGN_3A";
  let tierLabel = "洋將枠（3A・マイナー）";
  if (minorEvalC.isMinorJourneyWithoutTopTier && !vetPedC.hasEliteTopLeaguePedigree && mlbLegC.isThin) {
    tier = "MINOR_JOURNEY_REBUILD";
    tierLabel = "洋將枠（マイナー再起）";
    if (age >= 35 || minorEvalC.minorRank === "POOR") {
      salary = Math.max(280, Math.min(500, Math.round((280 + Math.max(0, ovr - 44) * 12) / 10) * 10));
    } else if (minorEvalC.minorRank === "AVERAGE") {
      salary = Math.max(380, Math.min(700, Math.round((400 + Math.max(0, ovr - 45) * 18) / 10) * 10));
    } else if (minorEvalC.minorRank === "GREAT" && age <= 32) {
      salary = Math.max(700, Math.min(1100, Math.round((750 + Math.max(0, ovr - 48) * 25) / 50) * 50));
    } else {
      salary = Math.max(480, Math.min(900, Math.round((520 + Math.max(0, ovr - 46) * 22) / 50) * 50));
    }
  } else if (mlbLegC.isLegend && age <= 38) {
    if (mlbLegC.isRecentSlumpOrLowWar) {
      salary = Math.max(4500, Math.min(8500, Math.round((5500 + Math.max(0, ovr - 50) * 130) / 100) * 100));
      tierLabel = "洋將枠（大物MLBレジェンド・不振緩和）";
    } else {
      salary = Math.max(7500, Math.min(9000, Math.round((7800 + Math.max(0, ovr - 52) * 100) / 100) * 100));
      tierLabel = "洋將枠（大物MLBレジェンド級）";
    }
    tier = "FOREIGN_MLB_STAR";
  } else if (mlbLegC.isProven && age <= 38) {
    if (age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
      salary = Math.max(3500, Math.min(6000, Math.round((4000 + Math.max(0, ovr - 50) * 100) / 100) * 100));
      tierLabel = "洋將枠（MLB実績ベテラン・中堅査定）";
    } else {
      salary = Math.max(5500, Math.min(8500, Math.round((6000 + Math.max(0, ovr - 52) * 140) / 100) * 100));
      tierLabel = "洋將枠（MLB主力実績ベテラン）";
    }
    tier = "FOREIGN_MLB_STAR";
  } else if (mlbLegC.isThin && age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
    salary = Math.max(2000, Math.min(4500, Math.round((2400 + Math.max(0, ovr - 48) * 100) / 100) * 100));
    tier = "FOREIGN_3A";
    tierLabel = "洋將枠（ベテラン実績薄・再起査定）";
  } else {
    if (mlbGames >= 50 || ovr >= 64) {
      salary = Math.max(7000, Math.min(9000, Math.round((7000 + Math.max(0, ovr - 60) * 200 + Math.min(800, mlbGames * 5)) / 100) * 100));
      tier = "FOREIGN_MLB_STAR";
      tierLabel = "洋將枠（MLB主力実績級）";
    } else {
      salary = Math.max(3600, Math.min(6000, Math.round((3600 + Math.max(0, ovr - 48) * 180) / 100) * 100));
    }
    if (age >= 35) {
      const disc = getForeignAgeDiscount(age, ovr >= 68);
      salary = Math.max(2400, Math.min(9000, Math.round((salary * disc) / 100) * 100));
    }
  }

  return {
    requiresDraft: false,
    slotType: "FOREIGN",
    salary,
    years: 1,
    displayYears: 1,
    yearsLabel: "単年",
    tier,
    tierLabel
  };
}

function evaluateAsianImportOffersForMlbPlayer(p = player, opts = {}) {
  const mlbPed = getMlbPedigreeForNpb(p);
  const isAtLeast3A = (p.mlbRosterStatus === "MAJOR") || (getMlbMinorLevel(p) === "3A") || ((p.career1?.g || 0) >= 1) || mlbPed.hasMlbPedigree;
  const s = p.stats || {};
  const keys = getStatKeys(p.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const age = p.age || 27;

  const hcImp = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const blockDirectNpbForUnplayedJp = hcImp === "JP" && !hasNpbDraftOrPlayHistory(p);
  const blockDirectKboForUnplayedKr = hcImp === "KR" && (typeof hasPlayedHomeLeague === "function" ? !hasPlayedHomeLeague(p, "KBO") : !p.hasPlayedKBO);
  const blockDirectCpblForUnplayedTw = hcImp === "TW" && (typeof hasPlayedHomeLeague === "function" ? !hasPlayedHomeLeague(p, "CPBL") : !p.hasPlayedCPBL);
  const hasProTitlesMlb = (p.mlbTitlesCount || 0) > 0 || (p.totalTitles || 0) > 0;
  if (isDslOrRookieMinor(p)) {
    if (!mlbPed.forbidNpbIkusei && !blockDirectNpbForUnplayedJp && !(hcImp === "KR" && p.militaryStatus === "PENDING") && !opts.requireGood3APerf && !hasProTitlesMlb && isEligibleForMinorToNpbIkuseiOffer(p)) {
      const ikCountDsl = age <= 23 && avgStat >= 52 ? 2 : 1;
      const ikKeysDsl = Object.keys(teamsData).filter(k => !isReleasedByTeam(p, k)).sort(() => Math.random() - 0.5).slice(0, ikCountDsl);
      const npbIkDslOffers = ikKeysDsl.map(k => ({
        league: "NPB",
        teamKey: k,
        name: teamsData[k].name,
        salary: Math.round((380 + Math.max(0, avgStat - 48) * 12 + Math.random() * 60) / 10) * 10,
        years: 1,
        isIkusei: true
      }));
      return { isAtLeast3A: false, npbOffers: npbIkDslOffers, kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
    }
    return { isAtLeast3A: false, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
  }
  if (!isAtLeast3A) {
    if (!mlbPed.forbidNpbIkusei && !blockDirectNpbForUnplayedJp && !(hcImp === "KR" && p.militaryStatus === "PENDING") && !opts.requireGood3APerf && !hasProTitlesMlb && isEligibleForMinorToNpbIkuseiOffer(p)) {
      const ikCount = age <= 23 && avgStat >= 52 ? 2 : 1;
      const ikKeys = Object.keys(teamsData).filter(k => !isReleasedByTeam(p, k)).sort(() => Math.random() - 0.5).slice(0, ikCount);
      const npbIkOffers = ikKeys.map(k => ({
        league: "NPB",
        teamKey: k,
        name: teamsData[k].name,
        salary: Math.round((380 + Math.max(0, avgStat - 48) * 12 + Math.random() * 60) / 10) * 10,
        years: 1,
        isIkusei: true
      }));
      return { isAtLeast3A: false, npbOffers: npbIkOffers, kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
    }
    return { isAtLeast3A: false, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
  }

  // 直近の3A成績（または今季2軍/3A成績）およびMLB 1軍実績を参照
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const c2Cur = (p.current2ByLevel && p.current2ByLevel["3A"] && ((p.current2ByLevel["3A"].ab || 0) >= 40 || (p.current2ByLevel["3A"].ipOuts || 0) >= 30))
    ? p.current2ByLevel["3A"]
    : p.current2;
  const c2Hist = (lastHist && lastHist.stats2ByLevel && lastHist.stats2ByLevel["3A"] && ((lastHist.stats2ByLevel["3A"].ab || 0) >= 40 || (lastHist.stats2ByLevel["3A"].ipOuts || 0) >= 30))
    ? lastHist.stats2ByLevel["3A"]
    : (lastHist ? lastHist.stats2 : null);
  const s3A = ((c2Cur && ((c2Cur.ab || 0) >= 50 || (c2Cur.ipOuts || 0) >= 36)) ? c2Cur : c2Hist) || {};

  const c1Mlb = (p.current1 && ((p.current1.ab || 0) >= 60 || (p.current1.ipOuts || 0) >= 45))
    ? p.current1
    : ((lastHist && lastHist.stats1 && ((lastHist.stats1.ab || 0) >= 60 || (lastHist.stats1.ipOuts || 0) >= 45)) ? lastHist.stats1 : mlbPed.lastMlbStats1);
  const useMlbEval = Boolean(c1Mlb && (mlbPed.hasMlbPedigree || !((s3A.ab || 0) >= 60 || (s3A.ipOuts || 0) >= 45)));
  const evalStats = useMlbEval ? c1Mlb : s3A;
  const evalPrefix = useMlbEval ? "MLB" : "3A";

  let npbScore = 0;
  let kboScore = 0;
  let cpblScore = 0;
  let hasGood3A = false;
  let perfSummary = "";

  if (p.isPitcher) {
    const ipO = evalStats.ipOuts || 0;
    const era = parseFloat(calcPitcherRates(evalStats).era);
    const vel = s.velocity || 50;
    if (ipO >= 45 && !isNaN(era)) {
      perfSummary = `${evalPrefix} ${formatInnings(ipO)}回 防御率${era.toFixed(2)}`;
      if (era <= (useMlbEval ? 4.50 : 3.85) && (vel >= 57 || useMlbEval)) { npbScore += 2; hasGood3A = true; }
      else if (era <= (useMlbEval ? 4.85 : 4.10)) { kboScore += 1.5; hasGood3A = true; }
      if (era <= (useMlbEval ? 5.10 : 4.35)) { cpblScore += 1.5; if (era <= (useMlbEval ? 4.85 : 4.10)) hasGood3A = true; }
    }
    if (avgStat >= 58 && vel >= 58) npbScore += 1.5;
    if (avgStat >= 53 && vel >= 55) kboScore += 1.2;
    if (avgStat >= 48) cpblScore += 1.2;
  } else {
    const ab = evalStats.ab || 0;
    const r3 = calcRates(evalStats);
    const ops = parseFloat(r3.ops) || 0;
    if (ab >= 60) {
      perfSummary = `${evalPrefix} 打率${r3.avg} ${evalStats.hr || 0}本 OPS ${r3.ops}`;
      if (ops >= (useMlbEval ? 0.690 : 0.840)) { npbScore += 2; hasGood3A = true; }
      else if (ops >= (useMlbEval ? 0.650 : 0.805)) { kboScore += 1.5; hasGood3A = true; }
      if (ops >= (useMlbEval ? 0.620 : 0.770)) { cpblScore += 1.5; if (ops >= (useMlbEval ? 0.650 : 0.800)) hasGood3A = true; }
    }
    if (avgStat >= 58) npbScore += 1.5;
    if (avgStat >= 53) kboScore += 1.2;
    if (avgStat >= 48) cpblScore += 1.2;
  }
  const vetPedImp = getTopLeagueVeteranPedigree(p);
  const mlbLegImp = vetPedImp.mlbLegacy || getMlbVeteranLegacyTier(p);
  const isThinOldSlumpImp = mlbLegImp.isThin && age >= 35 && mlbLegImp.isRecentSlumpOrLowWar;
  if (mlbLegImp.isLegend || mlbLegImp.isProven) {
    npbScore += mlbLegImp.isLegend ? 2.8 : 1.7;
    kboScore += mlbLegImp.isLegend ? 2.4 : 1.5;
    cpblScore += mlbLegImp.isLegend ? 2.2 : 1.4;
    hasGood3A = true;
    if (!perfSummary) {
      perfSummary = `MLB通算 ${mlbLegImp.mlbCareerG}試合 / WAR ${mlbLegImp.mlbCareerWar.toFixed(1)}`;
    }
  } else if (mlbPed.hasMlbPedigree && !isThinOldSlumpImp) {
    npbScore += 1.2;
    kboScore += 1.0;
    cpblScore += 0.9;
    hasGood3A = true;
    if (!perfSummary) {
      perfSummary = `MLB通算 ${mlbPed.mlbCareerG}試合 / WAR ${mlbPed.mlbCareerWar.toFixed(1)}`;
    }
  }

  // 年齢適正（野手26〜31歳、投手26〜33歳が最適／LEGEND・PROVENは38歳まで年齢減点を大幅緩和、THIN高齢不振は厳格評価）
  const maxPrimeAge = p.isPitcher ? 33 : 31;
  const agePenaltyScaleImp = (mlbLegImp.isLegend && age <= 38) ? 0.10 : ((mlbLegImp.isProven && age <= 38) ? 0.40 : 1.0);
  if (age >= 25 && age <= maxPrimeAge) {
    npbScore += 0.8; kboScore += 0.8; cpblScore += 0.5;
  } else if (age > maxPrimeAge + 4) {
    npbScore -= 2.4 * agePenaltyScaleImp; kboScore -= 2.0 * agePenaltyScaleImp; cpblScore -= 1.2 * agePenaltyScaleImp;
  } else if (age > maxPrimeAge + 2) {
    npbScore -= 1.5 * agePenaltyScaleImp; kboScore -= 1.2 * agePenaltyScaleImp; cpblScore -= 0.4 * agePenaltyScaleImp;
  }
  if (!hasGood3A) {
    npbScore -= 0.9; kboScore -= 0.7; cpblScore -= 0.5;
  }
  if (isThinOldSlumpImp) {
    npbScore -= 1.4; kboScore -= 1.1; cpblScore -= 0.8;
  }
  if (opts.requireGood3APerf && !hasGood3A) {
    return { isAtLeast3A: true, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary };
  }

  const impCtx = {
    eventType: opts.eventType || (p.midSeasonDfaExited ? "MIDSEASON_DFA" : "MINOR_FA"),
    fromLeague: "MLB",
    month: typeof opts.month === "number" ? opts.month : (p.midSeasonDfaExited ? estimateCurrentMonth(p) : 11)
  };
  const npbChance = calculateCrossLeagueOfferChance(p, "NPB", impCtx);
  const kboChance = calculateCrossLeagueOfferChance(p, "KBO", impCtx);
  const cpblChance = calculateCrossLeagueOfferChance(p, "CPBL", impCtx);
  const mktJitter = opts.requireGood3APerf ? 0 : (Math.random() * 0.8 - 0.45);
  let npbCount = (npbChance > 0 && !blockDirectNpbForUnplayedJp && (npbScore + mktJitter) >= 2.2 && Math.random() < Math.max(0.45, npbChance))
    ? Math.min(4, Math.max(1, Math.round(npbScore + mktJitter - 0.5)))
    : 0;
  let kboCount = (kboChance > 0 && !blockDirectKboForUnplayedKr && (kboScore + mktJitter) >= 1.85 && Math.random() < Math.max(0.45, kboChance))
    ? ((kboScore + mktJitter) >= 2.8 ? 2 : 1)
    : 0;
  let cpblCount = (cpblChance > 0 && !blockDirectCpblForUnplayedTw && (cpblScore + mktJitter) >= 1.75 && Math.random() < Math.max(0.45, cpblChance))
    ? ((cpblScore + mktJitter) >= 2.6 ? 2 : 1)
    : 0;
  if (mlbLegImp.isLegend && age <= 38) {
    if (npbChance > 0 && !blockDirectNpbForUnplayedJp) npbCount = Math.max(2, Math.min(4, npbCount || 3));
    if (kboChance > 0 && !blockDirectKboForUnplayedKr) kboCount = Math.max(1, Math.min(2, kboCount || 1));
    if (cpblChance > 0 && !blockDirectCpblForUnplayedTw) cpblCount = Math.max(1, Math.min(2, cpblCount || 1));
  } else if (mlbLegImp.isProven && age <= 38) {
    const provMinNpb = mlbLegImp.isRecentSlumpOrLowWar ? 1 : 2;
    if (npbChance > 0 && !blockDirectNpbForUnplayedJp && (age <= 37 || !mlbLegImp.isRecentSlumpOrLowWar)) {
      npbCount = Math.max(provMinNpb, Math.min(3, npbCount || provMinNpb));
    }
    if (kboChance > 0 && !blockDirectKboForUnplayedKr && Math.random() < Math.max(0.65, kboChance)) kboCount = Math.max(1, kboCount);
    if (cpblChance > 0 && !blockDirectCpblForUnplayedTw && Math.random() < Math.max(0.65, cpblChance)) cpblCount = Math.max(1, cpblCount);
  } else if (isThinOldSlumpImp) {
    if (Math.random() >= npbChance) npbCount = 0;
    else npbCount = Math.min(1, npbCount);
    if (Math.random() >= kboChance) kboCount = 0;
    else kboCount = Math.min(1, kboCount);
    if (Math.random() >= cpblChance) cpblCount = 0;
    else cpblCount = Math.min(1, cpblCount);
  } else if (npbChance > 0 && !blockDirectNpbForUnplayedJp && mlbPed.forbidNpbIkusei && age <= 34) {
    npbCount = Math.max(2, Math.min(4, npbCount || 2));
  }

  const legacyImp = typeof evaluatePreTransferNpbLegacy === "function" ? evaluatePreTransferNpbLegacy(p) : { lastNpbTeamKey: null };
  const rawFormerKeyImp = (p.npbLastTeamKey && teamsData[p.npbLastTeamKey])
    ? p.npbLastTeamKey
    : (legacyImp.lastNpbTeamKey && teamsData[legacyImp.lastNpbTeamKey] ? legacyImp.lastNpbTeamKey : null);
  const formerKeyImp = (rawFormerKeyImp && !isReleasedByTeam(p, rawFormerKeyImp)) ? rawFormerKeyImp : null;
  const pickKeys = (obj, n, firstKey = null) => {
    const rest = Object.keys(obj)
      .filter(k => k !== firstKey && !(obj === teamsData && isReleasedByTeam(p, k)))
      .sort(() => Math.random() - 0.5);
    if (firstKey && obj[firstKey] && !(obj === teamsData && isReleasedByTeam(p, firstKey)) && n > 0) {
      return [firstKey, ...rest.slice(0, Math.max(0, n - 1))];
    }
    return rest.slice(0, n);
  };
  const srcLgImp = opts.sourceLeague || ((p.leagueMode === "KBO" || p.leagueMode === "CPBL") ? p.leagueMode : "MLB");
  const npbCalcImp = calculateNpbReturnContract(p, { sourceLeague: srcLgImp, isFromDFA: Boolean(opts.isFromDFA) });
  const refTitlesImp = (lastHist && Array.isArray(lastHist.titles)) ? lastHist.titles : [];
  const exceptionalKeyImp = (!npbCalcImp.requiresDraft && npbCount > 0)
    ? rollExceptionalReacquireTeam(p, evalStats, refTitlesImp, { perfGrade: npbCalcImp.perfGrade, excludeKey: formerKeyImp })
    : null;
  const pickedNpbKeysImp = npbCalcImp.requiresDraft ? [] : pickKeys(teamsData, npbCount, formerKeyImp);
  if (exceptionalKeyImp && !pickedNpbKeysImp.includes(exceptionalKeyImp)) {
    if (pickedNpbKeysImp.length < npbCount) pickedNpbKeysImp.push(exceptionalKeyImp);
    else if (pickedNpbKeysImp.length > 0) pickedNpbKeysImp[pickedNpbKeysImp.length - 1] = exceptionalKeyImp;
  }
  let npbOffers = pickedNpbKeysImp.map(k => {
    const isExceptionalImp = Boolean(exceptionalKeyImp && k === exceptionalKeyImp);
    const isFormerImp = !isExceptionalImp && Boolean(formerKeyImp && k === formerKeyImp);
    const teamCalc = calculateNpbReturnContract(p, {
      sourceLeague: srcLgImp,
      teamKey: k,
      isFormerTeam: isFormerImp,
      isExceptionalReacquire: isExceptionalImp,
      isFromDFA: Boolean(opts.isFromDFA),
      applyMarketVariance: !isFormerImp
    });
    return {
      league: "NPB",
      leagueMode: "NPB",
      teamKey: k,
      name: teamsData[k].name,
      salary: teamCalc.salary,
      years: teamCalc.years || 1,
      isFormerTeam: isFormerImp,
      isExceptionalReacquire: isExceptionalImp,
      isIkusei: false,
      isLegendImport: vetPedImp.isMlbLegendTier || teamCalc.legacy?.tier === "S",
      isStarImport: vetPedImp.hasStrongMlbPedigree || teamCalc.legacy?.tier === "A"
    };
  });
  if (!mlbPed.forbidNpbIkusei && !vetPedImp.hasStrongMlbPedigree && !blockDirectNpbForUnplayedJp && !opts.requireGood3APerf && !hasProTitlesMlb && npbOffers.length === 0 && isEligibleForMinorToNpbIkuseiOffer(p)) {
    const ikCount3A = age <= 25 && avgStat >= 48 ? 2 : 1;
    const ikBaseSal = npbCalcImp.ikuseiSalary > 0
      ? npbCalcImp.ikuseiSalary
      : (age <= 23 ? Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, avgStat - 42) * 80) / 100) * 100)) : Math.round((400 + Math.max(0, avgStat - 42) * 12 + Math.random() * 60) / 10) * 10);
    npbOffers = pickKeys(teamsData, ikCount3A).map(k => ({
      league: "NPB",
      leagueMode: "NPB",
      teamKey: k,
      name: teamsData[k].name,
      salary: ikBaseSal,
      years: 1,
      isIkusei: true
    }));
  }
  const kboCalcImp = calculateKboReturnOffer(p);
  const kboOffers = (kboCalcImp.requiresDraft ? [] : pickKeys(kboTeamsData, kboCount)).map(k => ({
    league: "KBO",
    leagueMode: "KBO",
    teamKey: k,
    name: kboTeamsData[k].name,
    salary: kboCalcImp.salary,
    years: kboCalcImp.years || 1,
    kboSlotType: kboCalcImp.slotType === "DOMESTIC" ? null : kboCalcImp.slotType,
    isLegendImport: vetPedImp.isMlbLegendTier,
    isStarImport: vetPedImp.hasStrongMlbPedigree
  }));
  const cpblCalcImp = calculateCpblReturnOffer(p);
  const cpblOffers = (cpblCalcImp.requiresDraft ? [] : pickKeys(cpblTeamsData, cpblCount)).map(k => ({
    league: "CPBL",
    leagueMode: "CPBL",
    teamKey: k,
    name: cpblTeamsData[k].name,
    salary: cpblCalcImp.salary,
    years: cpblCalcImp.years || 1,
    isLegendImport: vetPedImp.isMlbLegendTier,
    isStarImport: vetPedImp.hasStrongMlbPedigree
  }));
  return { isAtLeast3A: true, npbOffers, kboOffers, cpblOffers, hasGood3A, perfSummary };
}


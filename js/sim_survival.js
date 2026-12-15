function calcSurvivalPA(stat) {
  if (!stat) return 0;
  return (stat.ab || 0) + (stat.bb || 0) + (stat.hbp || 0) + (stat.sf || 0);
}

function getSurvivalEra(stat) {
  return parseFloat(calcPitcherRates(stat || {}).era);
}

function getSurvivalBatRates(stat) {
  const r = calcRates(stat || {});
  return {
    avg: parseFloat(r.avg) || 0,
    ops: parseFloat(r.ops) || 0
  };
}

function evalForeignTierCutProb(p, c1, era, pa, ops, foreignAgePenalty, foreignDeclineCutBonus, cfg) {
  let cutProb = 90;
  let perfTier = "POOR";
  const g = c1.g || 0;

  if (p.isPitcher) {
    const ipO = c1.ipOuts || 0;
    const isSp = (p.pitcherRole || "SP") === "SP" || (c1.gs || 0) >= g * 0.4;
    if (isSp) {
      if (!isNaN(era) && era <= 3.50 && ipO >= cfg.spMainIp) {
        perfTier = "MAIN";
        cutProb = era <= cfg.spMainEliteEra ? cfg.mainEliteProb : cfg.mainStdProb;
      } else if (!isNaN(era) && era <= 4.30 && ipO >= cfg.spBubbleIp) {
        perfTier = "BUBBLE";
        cutProb = (era <= cfg.spBubbleGoodEra && ipO >= cfg.spBubbleGoodIp) ? cfg.bubbleGoodProb : cfg.bubbleWeakProb;
      } else {
        perfTier = "POOR";
        cutProb = (ipO >= cfg.spPoorIp && !isNaN(era) && era <= cfg.poorMaxEra) ? 88 : 93;
      }
    } else {
      if (!isNaN(era) && era <= 2.90 && g >= 32) {
        perfTier = "MAIN";
        cutProb = era <= 2.20 ? cfg.mainEliteProb : cfg.mainStdProb;
      } else if (!isNaN(era) && era <= 4.30 && g >= cfg.rpBubbleG) {
        perfTier = "BUBBLE";
        cutProb = (era <= cfg.rpBubbleGoodEra && g >= cfg.rpBubbleGoodG) ? cfg.bubbleGoodProb : cfg.bubbleWeakProb;
      } else {
        perfTier = "POOR";
        cutProb = (g >= 12 && !isNaN(era) && era <= cfg.poorMaxEra) ? 88 : 93;
      }
    }
  } else {
    if (ops >= 0.780 && (pa >= cfg.batMainPa || g >= cfg.batMainG)) {
      perfTier = "MAIN";
      cutProb = ops >= cfg.batMainEliteOps ? cfg.mainEliteProb : cfg.mainStdProb;
    } else if (ops >= 0.680 && ops < 0.780 && (pa >= 140 || g >= 45)) {
      perfTier = "BUBBLE";
      cutProb = ops >= cfg.batBubbleGoodOps ? cfg.bubbleGoodProb : cfg.bubbleWeakProb;
    } else {
      perfTier = "POOR";
      cutProb = (pa >= 80 && ops >= 0.620) ? 88 : 93;
    }
  }

  const foreignW0 = typeof getSeasonTotalWAR === "function"
    ? getSeasonTotalWAR(p, p.calendarYear || null, cfg.league, c1)
    : null;
  if (foreignW0 !== null && perfTier !== "MAIN") {
    if (foreignW0 >= 2.2) { perfTier = "MAIN"; cutProb = cfg.warMainProb; }
    else if (foreignW0 >= 0.8 && perfTier === "BUBBLE") { cutProb = Math.min(cutProb, cfg.warBubbleCap); }
  }
  if (cfg.bubbleBonus && perfTier === "BUBBLE") {
    cutProb = Math.min(cfg.bubbleMax, cutProb + cfg.bubbleBonus);
  }
  if (perfTier === "MAIN") {
    const declineAdd = (cfg.mainDeclineAdd && foreignDeclineCutBonus > 0) ? cfg.mainDeclineAdd : 0;
    cutProb = Math.max(cfg.mainMin, Math.min(cfg.mainMax, cutProb + Math.round(foreignAgePenalty * cfg.mainAgeMult) + declineAdd));
  } else if (perfTier === "BUBBLE") {
    cutProb = Math.max(cfg.bubbleMin, Math.min(cfg.bubbleMax, cutProb + Math.round(foreignAgePenalty * cfg.bubbleAgeMult)));
  } else {
    const poorAgeAdd = (cfg.poorAgeAdd && foreignAgePenalty > 0) ? cfg.poorAgeAdd : 0;
    cutProb = Math.max(88, Math.min(cfg.poorMax, cutProb + poorAgeAdd));
  }
  return cutProb;
}

function buildSenryokugaiReasonText(p = player) {
  if (!p) return "チーム編成上の判断により、来季の構想から外れました。";
  const reasons = [];
  const age = p.age || 25;
  const sal = p.salary || 0;
  const c1 = p.current1 || {};
  const c2 = p.current2 || {};
  const curveInfo = curveData[p.growthCurve] || curveData.normal;
  const isDeclining = age >= (curveInfo.declineStart || 32);

  const isForeignCut = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, p.leagueMode);
  if (isForeignCut && (p.leagueMode === "NPB" || p.leagueMode === "KBO" || p.leagueMode === "CPBL")) {
    const slotTxt = p.leagueMode === "KBO"
      ? (p.kboSlotType === "ASIA_QUARTER" ? "KBOアジア枠" : "KBO外国人枠")
      : (p.leagueMode === "CPBL" ? "CPBL外国人枠" : "NPB外国人枠");
    if (age >= 35) {
      reasons.unshift("年齢による衰えと外国人枠の兼ね合いから、来季の契約見送りを決定");
    } else if (p.leagueMode === "NPB" && sal >= 20000) {
      reasons.unshift(`年俸${formatMoney(sal)}円に見合う成績を残せず、コスパ査定により自由契約（保留者名簿外）`);
    } else if (p.leagueMode === "KBO") {
      reasons.unshift(`${slotTxt}の単年結果基準に届かず、保留権放棄（自由契約）`);
    } else {
      reasons.unshift(`${slotTxt}の助っ人基準未達・コスパ査定により自由契約`);
    }
  }
  if (p.isIkusei) {
    reasons.push("育成契約期間内に支配下選手登録へ昇格する基準に届かなかったこと");
  }
  if ((age >= 32 && sal >= 6000) || (isDeclining && sal >= 4000)) {
    reasons.push(`高年俸ベテランのコストカットと世代交代（${age}歳・年俸${formatMoney(sal)}円）`);
  } else if (isDeclining) {
    reasons.push(`年齢に伴う衰えとチーム若返り・世代交代の方針（${age}歳）`);
  }
  if (p.leagueMode === "KBO" && p.kboSubForeignCheckedThisYear) {
    reasons.unshift("長期離脱中に獲得した代替外国人選手との枠争いに敗れ、保留権を放棄されたこと");
  }
  if ((p.seasonInjuryGames || 0) >= 35 || (p.injuryGamesLeft || 0) >= 20) {
    reasons.push("故障明けの回復遅れ・長期離脱による稼働率の低下");
  }
  if ((p.rivalRating || 54) >= 62 || (p.managerTrust || 50) < 38) {
    reasons.push("同ポジションでの若手台頭・定位置争いでの敗退");
  }
  if ((p.benchStreakYears || 0) >= 2 && !(p.leagueMode === "MLB" && p.mlbRosterStatus === "MINORS")) {
    const benchLabel = p.leagueMode === "MLB" ? "MLBベンチ枠" : "1軍ベンチ枠";
    reasons.push(`${benchLabel}・控え暮らしが${p.benchStreakYears}年連続で続き、若手へ枠を譲る構想外判断`);
  }

  let poorFarm = false;
  if (p.isPitcher) {
    const era2 = getSurvivalEra(c2);
    if ((c1.ipOuts || 0) < 45 && ((c2.ipOuts || 0) < 30 || (!isNaN(era2) && era2 >= 4.20))) poorFarm = true;
  } else {
    const avg2 = (c2.ab || 0) > 0 ? (c2.h || 0) / c2.ab : 0;
    if ((c1.g || 0) < 15 && ((c2.ab || 0) < 30 || avg2 < 0.230)) poorFarm = true;
  }
  if (poorFarm) {
    reasons.push(p.leagueMode === "MLB" ? "マイナーでの成績低迷とメジャー昇格へのアピール不足" : "2軍での成績低迷と1軍昇格へのアピール不足");
  } else if ((p.isPitcher ? (c1.ipOuts || 0) === 0 && (c1.g || 0) === 0 : (c1.g || 0) === 0)) {
    reasons.push(p.leagueMode === "MLB" ? "今季メジャー出場機会ゼロに終わり、戦力として計算できなかったこと" : "今季1軍出場機会ゼロに終わり、1軍戦力として計算できなかったこと");
  }

  if (reasons.length === 0) {
    reasons.push(p.leagueMode === "MLB" ? "メジャーでの出場機会減少と来季に向けた編成上の構想外判断" : "1軍での出場機会減少と来季に向けたチーム編成上の構想外判断");
  }
  return reasons.slice(0, 2).join("、および");
}

function checkSenryokugai() {
  if (player.contractYearsLeft > 0) return false;
  const proYr = player.proYear || 1;
  const curAgeCut = player.age || 25;
  const c1Cur = player.current1 || {};
  const c2Cur = player.current2 || {};
  const curEra1 = player.isPitcher ? getSurvivalEra(c1Cur) : NaN;
  const curBatRates1 = player.isPitcher ? { avg: 0, ops: 0 } : getSurvivalBatRates(c1Cur);
  const curPa1 = player.isPitcher ? 0 : calcSurvivalPA(c1Cur);
  const foreignAgePenalty = curAgeCut >= 35 ? Math.min(32, (curAgeCut - 34) * 8) : 0;
  let foreignDeclineCutBonus = 0;
  if (curAgeCut >= 35 && Array.isArray(player.history) && player.history.length > 0) {
    const prevH = player.history[player.history.length - 1];
    if (prevH && prevH.stats1) {
      const curOvrNow = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
      const ovrDropped = typeof prevH.ovr === "number" && curOvrNow < prevH.ovr;
      if (player.isPitcher) {
        const prevEraCut = getSurvivalEra(prevH.stats1);
        if ((!isNaN(curEra1) && !isNaN(prevEraCut) && (curEra1 - prevEraCut) >= 0.60) || ovrDropped) {
          foreignDeclineCutBonus = 25;
        }
      } else {
        const prevOpsCut = getSurvivalBatRates(prevH.stats1).ops;
        if (((prevOpsCut - curBatRates1.ops) >= 0.050 && prevOpsCut > 0) || ovrDropped) {
          foreignDeclineCutBonus = 25;
        }
      }
    }
  }

  if (player.leagueMode === "NPB" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB") && !player.isIkusei) {
    // 🇯🇵 NPB外国人枠（支配下）：単年結果主義（主力80〜92%残留 / 当落線上35〜50%残留 / 不振5〜12%残留）
    const salN = player.salary || 0;
    const npbForeignCutProb = evalForeignTierCutProb(player, c1Cur, curEra1, curPa1, curBatRates1.ops, foreignAgePenalty, foreignDeclineCutBonus, {
      league: "NPB",
      spMainIp: 210, spMainEliteEra: 2.80, spBubbleIp: 105, spBubbleGoodEra: 3.85, spBubbleGoodIp: 165, spPoorIp: 60,
      rpBubbleG: 18, rpBubbleGoodEra: 3.50, rpBubbleGoodG: 25, poorMaxEra: 4.60,
      batMainPa: 240, batMainG: 70, batMainEliteOps: 0.850, batBubbleGoodOps: 0.730,
      mainEliteProb: 10, mainStdProb: (salN >= 25000 && curAgeCut >= 34 ? 18 : 14),
      bubbleGoodProb: 52, bubbleWeakProb: 60,
      warMainProb: 12, warBubbleCap: 55,
      mainMin: 10, mainMax: 20, mainAgeMult: 0.25, mainDeclineAdd: 4,
      bubbleMin: 50, bubbleMax: 65, bubbleAgeMult: 0.2, bubbleBonus: 0,
      poorMax: 95, poorAgeAdd: 2
    });
    return Math.random() * 100 < npbForeignCutProb;
  }

  if (player.leagueMode === "KBO" && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO"))) {
    // 🇰🇷 KBO外国人・アジア枠：単年結果主義（主力80〜92%残留 / 当落線上35〜50%残留 / 不振5〜12%残留）
    const hasSubBattle = Boolean(player.kboSubForeignCheckedThisYear);
    const isAsiaSlot = player.kboSlotType === "ASIA_QUARTER";
    const kboCutProb = evalForeignTierCutProb(player, c1Cur, curEra1, curPa1, curBatRates1.ops, foreignAgePenalty, foreignDeclineCutBonus, {
      league: "KBO",
      spMainIp: isAsiaSlot ? 180 : 240, spMainEliteEra: 2.90, spBubbleIp: 120, spBubbleGoodEra: 3.90, spBubbleGoodIp: 180, spPoorIp: 75,
      rpBubbleG: 20, rpBubbleGoodEra: 3.60, rpBubbleGoodG: 28, poorMaxEra: 4.70,
      batMainPa: isAsiaSlot ? 220 : 280, batMainG: 75, batMainEliteOps: 0.860, batBubbleGoodOps: 0.735,
      mainEliteProb: 6, mainStdProb: 12,
      bubbleGoodProb: 45, bubbleWeakProb: 54,
      warMainProb: 10, warBubbleCap: 48,
      mainMin: 6, mainMax: 16, mainAgeMult: 0.2, mainDeclineAdd: 0,
      bubbleMin: 44, bubbleMax: 60, bubbleAgeMult: 0.15, bubbleBonus: hasSubBattle ? 6 : 0,
      poorMax: 94, poorAgeAdd: 0
    });
    return Math.random() * 100 < kboCutProb;
  }
  if (player.leagueMode === "CPBL" && !player.isIkusei && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "CPBL"))) {
    // 🇹🇼 CPBL外国人枠（支配下洋將）：831大限＋オフ査定（投高基準）
    let cpblCutProb = 0;
    if (player.isPitcher) {
      const ipOC = c1Cur.ipOuts || 0;
      const gC = c1Cur.g || 0;
      if (gC < 10 && ipOC < 60) cpblCutProb = 84;
      else if ((!isNaN(curEra1) && curEra1 > 3.60) || ipOC < 165) cpblCutProb = 68;
      if (!isNaN(curEra1) && curEra1 <= 3.30 && (ipOC >= 180 || gC >= 32)) cpblCutProb = 0;
    } else {
      if ((c1Cur.g || 0) < 40 && curPa1 < 120) cpblCutProb = 82;
      else if (curBatRates1.ops < 0.780) cpblCutProb = 68;
      if (curBatRates1.ops >= 0.780 && curPa1 >= 220) cpblCutProb = 0;
    }
    const foreignW0C = typeof getSeasonTotalWAR === "function"
      ? getSeasonTotalWAR(player, player.calendarYear || null, "CPBL", c1Cur)
      : null;
    if (foreignW0C !== null) {
      if (foreignW0C < 0.5 && cpblCutProb > 0) cpblCutProb = Math.max(cpblCutProb, 76);
      else if (foreignW0C >= 2.0) cpblCutProb = 0;
    }
    if (cpblCutProb > 0) cpblCutProb = Math.min(96, cpblCutProb + foreignAgePenalty + foreignDeclineCutBonus);
    else if (foreignDeclineCutBonus > 0 && Math.random() * 100 < foreignDeclineCutBonus) return true;
    return cpblCutProb > 0 && (Math.random() * 100 < cpblCutProb);
  }
  if (proYr <= 1) return false;

  const bgText = (amateur && amateur.backgroundHistory) || "高卒";
  const isHighSchool = bgText === "高卒" || (bgText.includes("高卒") && !bgText.includes("大卒") && !bgText.includes("社会人") && !bgText.includes("独立"));
  const isReadyMade = !isHighSchool && !bgText.includes("MLB直行");
  const dRank = Number(player.draftRank);
  const hasRank = !isNaN(dRank) && dRank >= 1 && dRank <= 8;

  // 高卒はプロ3年目まで、大卒・社会人もプロ2年目までは即戦力外を原則免除（高卒4年目・大社3年目から本格見極め）
  if (isHighSchool && proYr <= 3) return false;
  if (isReadyMade && proYr <= 2 && !player.isIkusei) return false;
  const isEarlyCutEligible = (isReadyMade && proYr >= 3) || (isHighSchool && proYr >= 4);
  if (player.age < 24 && !isEarlyCutEligible) return false;

  let hasFirstTeamWorkload = false;
  let maintainsFirstTeamPerf = false;
  let hasGoodFarmProspect = false;
  if (player.isPitcher) {
    const g1P = c1Cur.g || 0;
    const ipOuts1P = c1Cur.ipOuts || 0;
    hasFirstTeamWorkload = g1P >= 15 || ipOuts1P >= 75;
    maintainsFirstTeamPerf = !isNaN(curEra1) && curEra1 <= 4.30;
    const ipOuts2P = c2Cur.ipOuts || 0;
    const era2P = getSurvivalEra(c2Cur);
    hasGoodFarmProspect = ipOuts2P >= 30 && !isNaN(era2P) && era2P <= 3.80;
  } else {
    const g1B = c1Cur.g || 0;
    hasFirstTeamWorkload = g1B >= 30 || curPa1 >= 100;
    maintainsFirstTeamPerf = curBatRates1.ops >= 0.650 || curBatRates1.avg >= 0.240;
    const pa2B = calcSurvivalPA(c2Cur);
    const ops2B = getSurvivalBatRates(c2Cur).ops;
    hasGoodFarmProspect = pa2B >= 30 && ops2B >= 0.700;
  }
  const isNpbFirstTeamProtected = player.leagueMode === "NPB" && !player.isIkusei
    && hasFirstTeamWorkload && (curAgeCut <= 31 || maintainsFirstTeamPerf);
  const isNpbYoungFullProtected = player.leagueMode === "NPB" && !player.isIkusei
    && curAgeCut <= 23 && ((c1Cur.g || 0) >= 20);
  const isNpbYoungSuppressProtected = player.leagueMode === "NPB" && !player.isIkusei
    && curAgeCut <= 23 && ((c1Cur.g || 0) >= 10 || hasGoodFarmProspect);

  if (isNpbFirstTeamProtected || isNpbYoungFullProtected) {
    player.benchStreakYears = 0;
    return false;
  }

  const keys = getStatKeys(player.isPitcher);
  const avgStat = Math.floor(keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length);
  let fireProb = 0;

  const isCpblLocalCut = player.leagueMode === "CPBL";
  if (player.isPitcher) {
    if (player.pitcherRole === "SP") {
      const ipO = player.current1.ipOuts || 0;
      const t1 = isCpblLocalCut ? 36 : 45;
      const t2 = isCpblLocalCut ? 96 : 120;
      const t3 = isCpblLocalCut ? 156 : 195;
      if (ipO === 0) fireProb += 38;
      else if (ipO < t1) fireProb += 30;
      else if (ipO < t2) fireProb += 20;
      else if (ipO < t3) fireProb += 8;
    } else {
      // リリーフは先発より入れ替わりが激しいため、戦力外リスクをやや高めに設定
      const g1 = player.current1.g || 0;
      const gT1 = isCpblLocalCut ? 7 : 8;
      const gT2 = isCpblLocalCut ? 12 : 15;
      const gT3 = isCpblLocalCut ? 20 : 25;
      if (g1 === 0) fireProb += 43;
      else if (g1 < gT1) fireProb += 35;
      else if (g1 < gT2) fireProb += 25;
      else if (g1 < gT3) fireProb += 14;
    }
  } else {
    const g1 = player.current1.g || 0;
    const bT1 = isCpblLocalCut ? 8 : 10;
    const bT2 = isCpblLocalCut ? 20 : 25;
    const bT3 = isCpblLocalCut ? 32 : 40;
    if (g1 === 0) fireProb += 38;
    else if (g1 < bT1) fireProb += 30;
    else if (g1 <= bT2) fireProb += 20;
    else if (g1 < bT3) fireProb += 8;
    // ポジション別の戦力外になりやすさ補正（捕手は専門職のため残りやすく、一塁手・外野手は少し切られやすい）
    const subsForCut = getSubPositions(player);
    const hasInfieldOrCatcherSub = subsForCut.some(k => k === "C" || k === "2B" || k === "3B" || k === "SS");
    if (player.posKey === "C") {
      fireProb -= ((player.stats.defense || 0) >= 58 ? 20 : 14);
    } else if (player.posKey === "1B" || player.posKey === "DH") {
      fireProb += (hasInfieldOrCatcherSub ? 6 : 10);
    } else if (player.posKey === "OF") {
      fireProb += (hasInfieldOrCatcherSub ? 3 : 7);
    }
  }
  if (avgStat < 45) fireProb += 30;

  // ドラフト順位 × 出身経歴によるプロ1〜6年目のシビア度・猶予期間補正（NPB / CPBL / KBO共通）
  if ((player.leagueMode === "NPB" || player.leagueMode === "CPBL" || player.leagueMode === "KBO") && hasRank && proYr <= 6) {
    if (isReadyMade) {
      // 大卒・社会人：上位は数年の投資猶予あり、下位（4〜8位）は結果が出ないと早期戦力外リスクが高い
      if (dRank === 1) fireProb += (proYr <= 4 ? -25 : -10);
      else if (dRank === 2) fireProb += (proYr <= 3 ? -15 : -5);
      else if (dRank === 3 && proYr >= 3) fireProb += 6;
      else if (dRank === 4) fireProb += (proYr === 2 ? 10 : 18);
      else if (dRank >= 7) fireProb += (proYr === 2 ? 22 : 32);
      else if (dRank >= 5) fireProb += (proYr === 2 ? 18 : 28);
    } else if (isHighSchool) {
      // 高卒：上位は長期育成保護、下位もプロ3年目までは保護だが4〜6年目で伸び悩み（能力46未満）だと見切りが厳しくなる
      if (dRank <= 2) fireProb += (proYr <= 5 ? -22 : -8);
      else if (dRank === 3) fireProb += (proYr <= 4 ? -12 : 0);
      else if (dRank >= 7) fireProb += (proYr <= 3 ? -8 : (avgStat < 46 ? 24 : 14));
      else if (dRank >= 4) fireProb += (proYr <= 3 ? -10 : (avgStat < 46 ? 20 : 10));
    }
  }

  const curveInfo = curveData[player.growthCurve] || curveData.normal;
  if (player.age >= curveInfo.declineStart) {
    let progress = (player.age - curveInfo.declineStart + 1) / (curveInfo.targetRetire - curveInfo.declineStart + 1);
    if (progress < 0) progress = 0;
    fireProb += Math.pow(progress, 3) * 50;
    if (!player.isPitcher && player.age < curveInfo.declineStart + 2) {
      const subCnt = getSubPositions(player).length;
      if (subCnt > 0) fireProb -= Math.min(4, subCnt * 2);
    }
  } else if (!player.isPitcher) {
    // 若手〜中堅期（衰え期前）のみ、サブポジ所持による控えめな戦力外緩和（1枠-4%、最大-8%）
    const subCnt = getSubPositions(player).length;
    if (subCnt > 0) {
      fireProb -= Math.min(8, subCnt * 4);
    }
  }

  if (player.managerTrust < 30) fireProb += 25;

  // 2軍成績による評価（26歳以下の若手は好成績で将来性保護、29歳以上の中堅以降は「2軍の帝王」でも保護しない）
  const farmGoodProtect = player.age <= 26 ? 18 : (player.age <= 28 ? 6 : 0);
  if (player.isPitcher) {
    const ipO2 = c2Cur.ipOuts || 0;
    if (ipO2 >= 60) {
      const era2Cut = getSurvivalEra(c2Cur);
      if (!isNaN(era2Cut)) {
        if (era2Cut <= 2.60) fireProb -= farmGoodProtect;
        else if (era2Cut >= 4.80) fireProb += 16;
      }
    }
  } else {
    const ab2Cut = c2Cur.ab || 0;
    if (ab2Cut >= 60) {
      const { avg: avg2Cut, ops: ops2Cut } = getSurvivalBatRates(c2Cur);
      if (avg2Cut >= 0.290 || ops2Cut >= 0.800) fireProb -= farmGoodProtect;
      else if (avg2Cut < 0.220 && ops2Cut < 0.600) fireProb += 16;
    }
  }

  // NPB平均戦力外年齢（27歳前後）の見極め・世代交代圧（26〜29歳・1軍実績薄・OVR53以下は見切り強化、OVR54以上は現ドラ候補として猶予）
  if (player.age >= 26 && player.age <= 29) {
    const isLow1st = player.isPitcher
      ? ((player.pitcherRole === "SP" && (player.current1.ipOuts || 0) < 60) || (player.pitcherRole !== "SP" && (player.current1.g || 0) < 15))
      : ((player.current1.g || 0) < 25);
    if (isLow1st) {
      const hasActiveDraftAppeal = player.leagueMode === "NPB" && proYr >= 3 && (player.salary || 0) < 5000 && avgStat >= 54;
      if (hasActiveDraftAppeal) {
        fireProb -= 12;
      } else {
        fireProb += (player.age >= 27 ? 14 : 8);
      }
    }
    const ovrCutMid = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : avgStat;
    const isThinCareerAndSeasonMid = player.isPitcher
      ? ((player.career1?.ipOuts || 0) < 120 && (player.current1?.ipOuts || 0) < 45 && (player.current1?.g || 0) < 15)
      : ((player.career1?.g || 0) < 80 && (player.current1?.g || 0) < 25);
    const recentHistMid = Array.isArray(player.history) ? player.history.slice(-2) : [];
    const hasRecentStrong1stMid = recentHistMid.some(h => h && h.stats1 && (player.isPitcher
      ? ((h.stats1.ipOuts || 0) >= 120 || (h.stats1.g || 0) >= 25)
      : ((h.stats1.g || 0) >= 50)));
    const rankTierMid = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
    if (!player.isIkusei && ovrCutMid <= 53 && isThinCareerAndSeasonMid && !hasRecentStrong1stMid && (player.totalTitles || 0) === 0 && rankTierMid !== "SS" && rankTierMid !== "S") {
      fireProb += (player.age >= 28 ? 24 : 16);
    }
  }

  // チーム順位に応じた球団方針（Bクラス再建期は中堅・ベテラン控えに世代交代圧、Aクラス上位は経験値としてやや残留しやすい）
  const teamRankCut = player.lastTeamRank || 3;
  if (player.leagueMode === "NPB" && player.age >= 28) {
    if (teamRankCut >= 5) {
      fireProb += (teamRankCut === 6 ? 12 : 8);
    } else if (teamRankCut <= 2 && avgStat >= 48) {
      fireProb -= (teamRankCut === 1 ? 6 : 3);
    }
  }

  // 年俸コスパ判定（30歳以上・年俸5,000万円以上で1軍戦力外級の場合は世代交代対象になりやすい）
  const curSalCut = player.salary || 0;
  if (player.leagueMode === "NPB" && player.age >= 30 && curSalCut >= 5000) {
    let isOverpaidSlump = false;
    if (player.isPitcher) {
      if (player.pitcherRole === "SP") {
        isOverpaidSlump = (c1Cur.ipOuts || 0) < 120 || (!isNaN(curEra1) && curEra1 >= 4.50 && (c1Cur.ipOuts || 0) < 240);
      } else {
        isOverpaidSlump = (c1Cur.g || 0) < 20 || (!isNaN(curEra1) && curEra1 >= 4.50 && (c1Cur.g || 0) < 35);
      }
    } else {
      isOverpaidSlump = (c1Cur.g || 0) < 35 || (curPa1 >= 40 && curBatRates1.ops < 0.620 && (c1Cur.g || 0) < 85);
    }
    if (isOverpaidSlump) {
      fireProb += (curSalCut >= 15000 ? 16 : 10);
    }
  }

  // 助っ人外国人（支配下・ローカル枠未取得）のフォールバック査定（育成外国人は除外）
  const isForeignCutTarget = player.leagueMode !== "MLB" && !player.isIkusei && (typeof isForeignPlayerInLeague === "function"
    ? isForeignPlayerInLeague(player, player.leagueMode)
    : (player.nationality === "USA" && !player.hasNpbDomesticForeignExempt));
  if (isForeignCutTarget) {
    let importSlump = false;
    if (player.isPitcher) {
      importSlump = (c1Cur.ipOuts || 0) < 90 || (!isNaN(curEra1) && curEra1 >= 4.40);
    } else {
      importSlump = curPa1 < 160 || curBatRates1.ops < 0.700 || curBatRates1.avg < 0.225;
    }
    if (importSlump) fireProb += 42;
  }

  if ((player.injuryGamesLeft || 0) >= 40 && player.age <= 34 && avgStat >= 48) {
    // 年を跨ぐ長期離脱リハビリ中は、即解雇より球団残留・育成再契約を優先
    fireProb -= 25;
  }
  const isDirectMLB = Boolean(player.mlbUnder25Rule || player.mlbDraftRound != null) || Boolean(amateur && amateur.backgroundHistory && amateur.backgroundHistory.includes("MLB直行"));
  if (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") {
    const minorStreak = player.mlbConsecutiveMinorYears || 0;
    const mLvlCut = getMlbMinorLevel(player);
    const offAgeWall = mLvlCut === "R" ? 21 : (mLvlCut === "1A" ? 23 : (mLvlCut === "2A" ? 25 : 27));
    if (isDirectMLB && (player.age || 20) < offAgeWall && (player.proYear || 1) <= 4) {
      // 165人枠ルールでも各階級の適齢期未満の若手は育成継続
      return false;
    }
    if (!isDirectMLB) {
      fireProb += minorStreak >= 1 ? 40 : 20;
    } else if ((player.age || 20) >= offAgeWall) {
      fireProb += (mLvlCut === "R" || mLvlCut === "1A" ? 32 : 20) + ((player.age || 20) >= offAgeWall + 1 ? 16 : 0) + (minorStreak >= 2 ? 14 : 0);
    }
  }

  // 1軍ベンチ枠（控え・一芸貢献なし）連続年数の判定（高卒・大卒はプロ3年目まで保護）
  const isProtectedBenchYears = proYr <= 3 && (isHighSchool || bgText === "大卒");
  let isBenchRoleYear = false;
  let hasSpecialistValue = false;
  if (!player.isIkusei && !(player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") && (player.seasonInjuryGames || 0) < 40 && (player.injuryGamesLeft || 0) < 20) {
    if (player.isPitcher) {
      const g1B = c1Cur.g || 0;
      const ipOB = c1Cur.ipOuts || 0;
      const hasGoodRelief = !isNaN(curEra1) && curEra1 <= 3.40 && (((c1Cur.hld || 0) + (c1Cur.sv || 0)) >= 10 || ipOB >= 120);
      if (!hasGoodRelief && ((player.pitcherRole === "SP" ? ipOB < 180 : g1B < 25) || (!isNaN(curEra1) && curEra1 >= 4.50 && ipOB < 240 && g1B < 35))) {
        isBenchRoleYear = true;
      }
    } else {
      const g1B = c1Cur.g || 0;
      const isSpeedSpec = (player.stats.speed || 0) >= 74 && (c1Cur.sb || 0) >= 15;
      const isDefSpec = (player.stats.defense || 0) >= 74 || (getSubPositions(player).length >= 2 && (player.stats.defense || 0) >= 68);
      const isBackupC = player.posKey === "C" && g1B >= 30 && (player.stats.defense || 0) >= 62;
      const isSolidBenchBat = curPa1 >= 60 && curBatRates1.ops >= 0.720;
      hasSpecialistValue = isSpeedSpec || isDefSpec || isBackupC || isSolidBenchBat;
      if (curPa1 < 180 && !hasSpecialistValue) {
        isBenchRoleYear = true;
      }
    }
  }
  if (!isProtectedBenchYears) {
    player.benchStreakYears = isBenchRoleYear ? ((player.benchStreakYears || 0) + 1) : 0;
  } else {
    player.benchStreakYears = 0;
  }
  const bStreak = player.benchStreakYears || 0;
  if (bStreak === 2) {
    fireProb += 10;
  } else if (bStreak === 3) {
    fireProb += 22 + (player.age >= 28 ? 8 : 0);
  } else if (bStreak >= 4) {
    fireProb += 38 + (player.age >= 28 ? 8 : 0);
  }

  const rankTierCut = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
  const isLegendRankCut = rankTierCut === "SS" || rankTierCut === "S";
  if (isLegendRankCut) {
    fireProb -= 14;
  }

  let hasSevereVeteranSlump = false;
  if (player.isPitcher) {
    if (!isNaN(curEra1) && (c1Cur.ipOuts || 0) >= 24 && curEra1 >= 4.80 && c1Cur.ipOuts < 270 && c1Cur.g < 40) {
      fireProb += (curEra1 >= 5.50 ? 18 : 12);
    }
    if (player.age >= 32 && !isNaN(curEra1) && curEra1 >= 4.60 && (c1Cur.ipOuts || 0) >= 60) {
      hasSevereVeteranSlump = true;
      fireProb += (isLegendRankCut ? 6 : 14);
    }
    if (proYr >= 4 && (c1Cur.ipOuts || 0) < 150 && (c1Cur.g || 0) < 25) {
      fireProb += 6;
    }
    if (!hasSevereVeteranSlump && (c1Cur.ipOuts >= 270 || c1Cur.g >= 40)) {
      fireProb = 0;
    } else if ((c1Cur.ipOuts >= 150 || c1Cur.g >= 25) && !isNaN(curEra1) && curEra1 <= 3.60) {
      fireProb = 0;
    }
  } else {
    const ops1 = curBatRates1.ops;
    const avg1 = curBatRates1.avg;
    if (curPa1 >= 40 && ops1 < 0.610 && c1Cur.g < 80) {
      fireProb += (ops1 < 0.540 ? 18 : 12);
    }
    const isDefOrCatcherVet = player.posKey === "C" || (player.stats.defense || 0) >= 72;
    if (player.age >= 32 && curPa1 >= 120 && ops1 < 0.625 && !isDefOrCatcherVet) {
      hasSevereVeteranSlump = true;
      fireProb += (isLegendRankCut ? 6 : 14);
    }
    if (proYr >= 4 && curPa1 < 180 && !hasSpecialistValue) {
      fireProb += 6;
    }
    const allow80GamesProtect = !hasSevereVeteranSlump && (bStreak < 3 || curPa1 >= 220 || hasSpecialistValue);
    if ((c1Cur.g >= 80 && allow80GamesProtect) || (c1Cur.g >= 50 && (ops1 >= 0.700 || avg1 >= 0.260))) {
      fireProb = 0;
    } else if (player.posKey === "C" && (c1Cur.g >= 48 || (c1Cur.g >= 30 && (player.stats.defense || 0) >= 58))) {
      // 捕手は2番手捕手として一定数出場していれば戦力外になりにくい
      fireProb = 0;
    }
  }

  // 早熟等で衰え期に入っていても、能力が1軍戦力水準(avgStat >= 58)なら31歳前後での急な戦力外を防ぐ
  // ただし34歳以上で1軍成績が明確に低迷している場合は世代交代余地を残す
  if (!hasSevereVeteranSlump && (avgStat >= 64 || (avgStat >= 60 && player.age < curveInfo.declineStart))) {
    fireProb = 0;
  } else if (avgStat >= 58 && player.age <= 33 && !hasSevereVeteranSlump) {
    fireProb = Math.min(fireProb, 15);
  }

  if (isNpbYoungSuppressProtected) {
    const suppressedProb = Math.max(0, Math.min(12, Math.round((fireProb - 26) * 0.25)));
    return suppressedProb > 0 && (Math.random() * 100 < suppressedProb);
  }
  return (fireProb > 26 && Math.random() * 100 < fireProb);
}

function formatCompactScoutReason(rawReason) {
  const s = String(rawReason || "")
    .replace(/\r?\n+/g, " ")
    .replace(/タイトル獲得の実績と/, "タイトル実績と")
    .replace(/1軍での豊富な経験と/, "1軍経験と")
    .replace(/タフなスタミナとフル回転できる耐久力を評価/, "タフなスタミナと耐久力を評価")
    .replace(/キレ味鋭い変化球と奪三振力を評価/, "キレのある変化球と奪三振力を評価")
    .replace(/一発を秘めた長打力とパンチ力を評価/, "一発を秘めた長打力を評価")
    .replace(/し、戦力として獲得打診$/, "し獲得打診")
    .replace(/し、獲得打診$/, "し獲得打診")
    .trim();
  if (!s) return "実力と適性を評価し獲得打診";
  return s.length > 26 ? `${s.slice(0, 25)}…` : s;
}

/**
 * NPB戦力外時点の選手を5区分（A〜E）に分類するヘルパー。
 * @param {object} p
 */
function classifyNpbReleaseTier(p = player) {
  const isP = Boolean(p?.isPitcher);
  const keys = typeof getStatKeys === "function" ? getStatKeys(isP) : [];
  const avgStat = keys.length > 0
    ? keys.reduce((acc, k) => acc + (p?.stats?.[k] || 0), 0) / keys.length
    : 45;
  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : Math.round(avgStat);
  const age = p?.age || 25;

  // 直近2年以内の1軍成績を年度単位で集計（同年度スティント重複を避ける）
  const curYear = p?.calendarYear || 2026;
  const hist = Array.isArray(p?.history) ? p.history : [];
  const recentYearMap = new Map();
  hist.forEach(h => {
    if (!h || !h.stats1) return;
    const y = Number(h.year || 0);
    if (y !== curYear && y !== (curYear - 1)) return;
    if ((h.leagueMode || "NPB") !== "NPB") return;
    const cur = recentYearMap.get(y) || { g: 0, ipOuts: 0, er: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, tb: 0 };
    const s1 = h.stats1;
    cur.g += s1.g || 0;
    cur.ipOuts += s1.ipOuts || 0;
    cur.er += s1.er || 0;
    cur.ab += s1.ab || 0;
    cur.h += s1.h || 0;
    cur.bb += s1.bb || 0;
    cur.hbp += s1.hbp || 0;
    cur.sf += s1.sf || 0;
    cur.tb += s1.tb || 0;
    recentYearMap.set(y, cur);
  });
  if (!recentYearMap.has(curYear) && p?.current1 && (p.leagueMode || "NPB") === "NPB") {
    const s1 = p.current1;
    recentYearMap.set(curYear, {
      g: s1.g || 0,
      ipOuts: s1.ipOuts || 0,
      er: s1.er || 0,
      ab: s1.ab || 0,
      h: s1.h || 0,
      bb: s1.bb || 0,
      hbp: s1.hbp || 0,
      sf: s1.sf || 0,
      tb: s1.tb || 0
    });
  }

  let recentTotalG = 0;
  let recentTotalIpOuts = 0;
  let hasSingleRecent1stExp = false;
  let hasGoodRecent1st = false;
  recentYearMap.forEach(yrStat => {
    recentTotalG += yrStat.g;
    recentTotalIpOuts += yrStat.ipOuts;
    if (isP ? (yrStat.g >= 12 || yrStat.ipOuts >= 75) : (yrStat.g >= 25)) {
      hasSingleRecent1stExp = true;
    }
    if (isP) {
      const eraY = yrStat.ipOuts > 0 ? (yrStat.er * 27) / yrStat.ipOuts : 9.99;
      if (yrStat.ipOuts >= 45 && eraY <= 3.50) hasGoodRecent1st = true;
    } else {
      const paY = calcSurvivalPA(yrStat);
      const obpY = paY > 0 ? (yrStat.h + yrStat.bb + yrStat.hbp) / paY : 0;
      const slgY = yrStat.ab > 0 ? yrStat.tb / yrStat.ab : 0;
      if (paY >= 60 && (obpY + slgY) >= 0.730) hasGoodRecent1st = true;
    }
  });

  const c1 = p?.current1 || {};
  const car1 = p?.career1 || {};
  const c2 = p?.current2 || {};

  // hasRecent1stExp：直近2年以内または通算で明確な1軍実績あり
  // 野手：今季1軍25試合以上（または直近2年単年25試合以上）または通算1軍120試合以上
  // 投手：今季1軍12登板または25回(75アウト)以上（または直近2年同水準）または通算1軍50登板・120回(360アウト)以上
  const hasCurrent1stExp = isP
    ? ((c1.g || 0) >= 12 || (c1.ipOuts || 0) >= 75)
    : ((c1.g || 0) >= 25);
  const hasCareer1stExp = isP
    ? ((car1.g || 0) >= 50 || (car1.ipOuts || 0) >= 360)
    : ((car1.g || 0) >= 120);
  const hasRecent1stExp = hasCurrent1stExp || hasSingleRecent1stExp || hasCareer1stExp;

  // isEliteVeteran：hasRecent1stExp かつ タイトル獲得歴あり、または通算1軍500試合/1000安打/50勝/100ホールド・セーブ以上
  const hasTitleHistory = (p?.totalTitles || 0) > 0;
  const hasEliteMilestone = (car1.g || 0) >= 500
    || (car1.h || 0) >= 1000
    || (car1.w || 0) >= 50
    || (((car1.hld || 0) + (car1.sv || 0)) >= 100);
  const isEliteVeteran = hasRecent1stExp && (hasTitleHistory || hasEliteMilestone);

  // 2軍好成績・2軍無双判定
  let hasGoodFarm = false;
  let isMonsterFarm = false;
  if (isP) {
    const ipOuts2 = c2.ipOuts || 0;
    const era2 = ipOuts2 > 0 ? ((c2.er || 0) * 27) / ipOuts2 : 9.99;
    hasGoodFarm = ipOuts2 >= 45 && era2 <= 3.20;
    isMonsterFarm = ipOuts2 >= 75 && era2 <= 2.40;
  } else {
    const ab2 = c2.ab || 0;
    const pa2 = calcSurvivalPA(c2);
    const obp2 = pa2 > 0 ? ((c2.h || 0) + (c2.bb || 0) + (c2.hbp || 0)) / pa2 : 0;
    const slg2 = ab2 > 0 ? (c2.tb || 0) / ab2 : 0;
    const ops2 = obp2 + slg2;
    hasGoodFarm = pa2 >= 30 && ops2 >= 0.760;
    isMonsterFarm = pa2 >= 60 && ops2 >= 0.850;
  }

  let tier = "D";
  if (hasRecent1stExp && age <= 34 && ovr >= 50) {
    tier = "A";
  } else if (age <= 25 && (ovr >= 50 || hasGoodFarm)) {
    tier = "B";
  } else if (age <= 25) {
    // 25歳以下でもOVR50未満かつ2軍好成績なしの場合はC/D相当として過大オファーを抑止
    tier = ovr >= 45 ? "C" : "D";
  } else if (age <= 29) {
    tier = "C";
  } else if (age <= 34) {
    tier = "D";
  } else {
    tier = "E";
  }

  return {
    tier,
    isP,
    ovr,
    avgStat,
    age,
    hasRecent1stExp,
    isEliteVeteran,
    hasGoodFarm,
    isMonsterFarm,
    hasGoodRecent1st,
    recentTotalG,
    recentTotalIpOuts
  };
}

/**
 * NPB戦力外通告後の各ルートオファー確率を5区分（A〜E）に基づき現実分布準拠で算出する。
 * @param {object} p
 * @param {object} [opts]
 */
function computeNpbSenryokugaiOfferRates(p = player, opts = {}) {
  const tierInfo = classifyNpbReleaseTier(p);
  const { tier, isP, ovr, avgStat, age, hasRecent1stExp, isEliteVeteran, isMonsterFarm, hasGoodRecent1st, recentTotalG, recentTotalIpOuts } = tierInfo;
  const rankInfo = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(p) : { tier: "C" };
  const regularLv = typeof getEstablishedFirstTeamRegularLevel === "function" ? getEstablishedFirstTeamRegularLevel(p) : 0;
  const hasTitleOrMainstay = isEliteVeteran || (p?.totalTitles || 0) > 0 || regularLv >= 1 || ["SS", "S", "A"].includes(rankInfo.tier);
  const hasLongInj = (p?.injuryGamesLeft || 0) >= 35;
  const isCutByReductionLimit = Boolean(opts.isCutByReductionLimit || opts.reason === "FREE_AGENT_BY_CUT");

  // ① NPB他球団・支配下獲得オファー確率
  let regOfferProb = 0;
  if (tier === "A") {
    const regBase = Math.max(0.22, Math.min(0.35,
      0.22 + Math.max(0, Math.min(0.11, (ovr - 50) * 0.014)) + (age <= 29 ? 0.02 : 0) - (age >= 33 ? 0.02 : 0)
    ));
    if (ovr >= 58 || hasGoodRecent1st) {
      const extra = (ovr >= 58 ? Math.min(0.05, 0.02 + (ovr - 58) * 0.008) : 0) + (hasGoodRecent1st ? 0.03 : 0);
      regOfferProb = Math.min(0.42, regBase + extra);
    } else {
      regOfferProb = regBase;
    }
  } else if (tier === "B") {
    const regBase = Math.max(0.08, Math.min(0.15,
      0.08 + Math.max(0, Math.min(0.05, (ovr - 50) * 0.008)) + (age <= 23 ? 0.02 : 0)
    ));
    regOfferProb = isMonsterFarm ? Math.min(0.20, regBase + 0.05) : regBase;
  } else if (tier === "C") {
    regOfferProb = ovr < 54 ? 0.02 : Math.max(0.02, Math.min(0.05, 0.02 + (ovr - 54) * 0.006));
  } else if (tier === "D") {
    regOfferProb = Math.max(0.01, Math.min(0.03, 0.01 + Math.max(0, ovr - 48) * 0.003));
  } else {
    // E（35歳以上）
    regOfferProb = ovr < 50 ? 0 : ((isEliteVeteran && ovr >= 52) ? 0.08 : 0.01);
  }

  // ② NPB他球団・育成獲得オファー確率（MLB経歴による育成禁止時は0）
  let ikOfferProb = 0;
  const forbidIkusei = typeof isNpbIkuseiForbiddenByMlbPedigree === "function" && isNpbIkuseiForbiddenByMlbPedigree(p);
  const dRankIk = Number(p?.initialDraftRank ?? p?.draftRank);
  const isHighDraftPedigree = !isNaN(dRankIk) && dRankIk >= 1 && dRankIk <= 2;
  const hasPast1stTrackForIk = hasRecent1stExp || regularLv >= 1 || ((p?.career1?.g || 0) >= 120 || (p?.career1?.ipOuts || 0) >= 300);
  const hasClearSpecialist = Boolean(typeof checkSpecialistTrait === "function" && checkSpecialistTrait(p))
    || (!isP
      ? ((p?.stats?.power || 0) >= 68 || (p?.stats?.speed || 0) >= 72 || (p?.stats?.defense || 0) >= 72)
      : ((p?.stats?.velocity || 0) >= 68 || (p?.stats?.breaking || 0) >= 70));
  const hasIkuseiPickupHook = isHighDraftPedigree || hasPast1stTrackForIk || hasClearSpecialist;
  if (!forbidIkusei) {
    if (tier === "A") {
      ikOfferProb = age <= 31
        ? Math.max(0.14, Math.min(0.20, 0.14 + Math.max(0, ovr - 50) * 0.005 + (age <= 28 ? 0.02 : 0)))
        : 0.04;
    } else if (tier === "B") {
      ikOfferProb = Math.max(0.22, Math.min(0.32, 0.22 + Math.max(0, ovr - 48) * 0.009 + (age <= 23 ? 0.03 : 0)));
    } else if (tier === "C") {
      ikOfferProb = ovr >= 49
        ? Math.max(0.05, Math.min(0.10, 0.05 + (ovr - 49) * 0.008))
        : 0.02;
    } else if (tier === "D") {
      ikOfferProb = ovr >= 48
        ? Math.max(0.01, Math.min(0.03, 0.01 + (ovr - 48) * 0.004))
        : 0;
    } else {
      ikOfferProb = 0;
    }
    if (hasIkuseiPickupHook) {
      if (isHighDraftPedigree) ikOfferProb += 0.08;
      if (hasPast1stTrackForIk) ikOfferProb += 0.08;
      if (hasClearSpecialist) ikOfferProb += 0.10;
      if (ovr >= 43) ikOfferProb = Math.max(ikOfferProb, 0.16);
      ikOfferProb = Math.min(0.42, ikOfferProb);
    }
  }

  // 育成規約の自動自由契約（見送り／辞退）による市場入り時は現実寄りの再獲得確率を使用（年齢補正なし）
  const isIkuseiAutoFaMarket = Boolean(opts.fromIkuseiAutoFreeAgent || (p && p.isIkusei && opts.reason === "SENRYOKUGAI"));
  if (isIkuseiAutoFaMarket && !isCutByReductionLimit) {
    const c1IkM = p?.current1 || {};
    const car1IkM = p?.career1 || {};
    const c2IkM = p?.current2 || {};
    const has1stExpIkM = hasRecent1stExp
      || (isP
        ? ((car1IkM.g || 0) >= 15 || (car1IkM.ipOuts || 0) >= 45 || (c1IkM.ipOuts || 0) >= 30)
        : ((car1IkM.g || 0) >= 20 || (c1IkM.g || 0) >= 15));

    let hasAvgOrBetterFarm = false;
    let hasGoodFarmForIkM = false;
    if (isP) {
      const ipO2 = c2IkM.ipOuts || 0;
      const era2 = ipO2 > 0 ? ((c2IkM.er || 0) * 27) / ipO2 : 9.99;
      hasAvgOrBetterFarm = ipO2 >= 30 && era2 <= 4.30;
      hasGoodFarmForIkM = ipO2 >= 30 && era2 <= 3.30;
    } else {
      const ab2 = c2IkM.ab || 0;
      const avg2 = ab2 > 0 ? ((c2IkM.h || 0) / ab2) : 0;
      const pa2 = ab2 + (c2IkM.bb || 0) + (c2IkM.hbp || 0) + (c2IkM.sf || 0);
      const obp2 = pa2 > 0 ? ((c2IkM.h || 0) + (c2IkM.bb || 0) + (c2IkM.hbp || 0)) / pa2 : 0;
      const slg2 = ab2 > 0 ? ((c2IkM.tb || 0) / ab2) : 0;
      const ops2 = obp2 + slg2;
      hasAvgOrBetterFarm = ab2 >= 30 && (avg2 >= 0.225 || ops2 >= 0.650);
      hasGoodFarmForIkM = ab2 >= 30 && (avg2 >= 0.260 || ops2 >= 0.720);
    }

    // 支配下オファー：1軍実績組中心で 5〜12%、実績なし育成は 0〜2%
    if (has1stExpIkM) {
      let rProb = 0.06;
      if (hasGoodRecent1st || isEliteVeteran || regularLv >= 1) rProb += 0.03;
      if (hasGoodFarmForIkM) rProb += 0.02;
      if (ovr >= 52) rProb += 0.01;
      regOfferProb = Math.max(0.05, Math.min(0.12, rProb));
    } else {
      regOfferProb = (hasGoodFarmForIkM && (hasClearSpecialist || ovr >= 52))
        ? 0.02
        : ((hasGoodFarmForIkM || hasClearSpecialist) ? 0.015 : 0.005);
    }

    // 他球団育成オファー：2軍並以上 / ドラフト上位 / 一芸ありで 12〜20%、並以下は 0〜5%
    if (forbidIkusei) {
      ikOfferProb = 0;
    } else {
      const isUpperDraft = !isNaN(dRankIk) && dRankIk >= 1 && dRankIk <= 3;
      const meetsIkMarketPlus = hasAvgOrBetterFarm || isUpperDraft || hasClearSpecialist;
      if (meetsIkMarketPlus) {
        let iProb = 0.12;
        if (hasAvgOrBetterFarm) iProb += 0.025;
        if (hasGoodFarmForIkM) iProb += 0.02;
        if (isUpperDraft) iProb += 0.02;
        if (hasClearSpecialist) iProb += 0.02;
        ikOfferProb = Math.max(0.12, Math.min(0.20, iProb));
      } else {
        ikOfferProb = ovr >= 48 ? 0.04 : (ovr >= 44 ? 0.025 : 0.01);
      }
    }
  }

  // 減額制限超過による「自由契約（非戦力外）」ルートの場合は ×1.45 補正
  if (isCutByReductionLimit) {
    regOfferProb = Math.min(0.65, regOfferProb * 1.45);
    ikOfferProb = Math.min(0.45, ikOfferProb * 1.45);
  }

  // ③ 海外プロ（KBOアジア枠 / CPBL洋將枠 / LMB）オファー確率
  let overseasProProb = 0;
  if (tier === "A") {
    overseasProProb = Math.max(0.15, Math.min(0.22,
      0.15 + Math.max(0, ovr - 50) * 0.006 + (isP && ovr >= 55 && age <= 32 ? 0.04 : 0) + (hasGoodRecent1st ? 0.02 : 0)
    ));
  } else if (tier === "B") {
    overseasProProb = Math.max(0.03, Math.min(0.05,
      0.03 + Math.max(0, ovr - 48) * 0.003 + (isMonsterFarm ? 0.01 : 0)
    ));
  } else if (isEliteVeteran && age <= 36) {
    overseasProProb = 0.06;
  } else if (tier === "C" || tier === "D") {
    overseasProProb = ovr >= 48 ? 0.02 : (ovr >= 45 ? 0.015 : 0);
  } else {
    overseasProProb = (ovr >= 50 && age <= 37) ? 0.015 : 0;
  }

  // 1軍実績が薄くOVR 54未満の選手には、KBO・CPBLオファーを完全に0%にする
  const canAsianForeign = hasRecent1stExp || ovr >= 54;
  let kboOfferProb = 0;
  let cpblOfferProb = 0;
  let lmbOfferProb = 0;
  if (overseasProProb > 0) {
    if (!canAsianForeign) {
      lmbOfferProb = overseasProProb;
    } else if (tier === "A") {
      if (isP && ovr >= 55 && age <= 32) {
        // 投手・OVR 55+・32歳以下はKBOアジア枠/CPBL優先
        kboOfferProb = overseasProProb * 0.52;
        cpblOfferProb = overseasProProb * 0.36;
        lmbOfferProb = overseasProProb * 0.12;
      } else {
        kboOfferProb = overseasProProb * 0.36;
        cpblOfferProb = overseasProProb * 0.42;
        lmbOfferProb = overseasProProb * 0.22;
      }
    } else if (tier === "B") {
      // BはCPBL育成洋將・LMB中心
      kboOfferProb = 0;
      cpblOfferProb = overseasProProb * 0.55;
      lmbOfferProb = overseasProProb * 0.45;
    } else {
      kboOfferProb = (isEliteVeteran && age <= 36) ? overseasProProb * 0.40 : overseasProProb * 0.25;
      cpblOfferProb = overseasProProb * 0.45;
      lmbOfferProb = overseasProProb - kboOfferProb - cpblOfferProb;
    }
  }

  // ④ NPB2軍参加球団（NPB_FARM_EXP）オファー確率
  let farmExpOfferProb = 0;
  if (tier === "A") {
    farmExpOfferProb = Math.max(0.08, Math.min(0.12, 0.08 + Math.max(0, ovr - 50) * 0.004 + (age <= 29 ? 0.01 : 0)));
  } else if (tier === "B") {
    farmExpOfferProb = Math.max(0.12, Math.min(0.18, 0.12 + Math.max(0, ovr - 48) * 0.005 + (age <= 23 ? 0.02 : 0)));
  } else if (tier === "C") {
    farmExpOfferProb = Math.max(0.06, Math.min(0.10, 0.06 + Math.max(0, ovr - 46) * 0.004));
  } else if (tier === "D") {
    farmExpOfferProb = Math.max(0.03, Math.min(0.06, 0.03 + Math.max(0, ovr - 46) * 0.003));
  } else {
    farmExpOfferProb = ovr >= 48 ? Math.max(0.01, Math.min(0.02, 0.01 + (isEliteVeteran ? 0.01 : 0))) : 0;
  }

  // ⑤ 日本独立リーグ（JP_INDIE）オファー／受入提示確率（35歳以上は0、30歳以上の膨張を抑止）
  let jpIndieOfferProb = 0;
  if (tier === "A") {
    jpIndieOfferProb = Math.max(0.14, Math.min(0.20, 0.14 + Math.max(0, ovr - 50) * 0.005 + (age <= 29 ? 0.02 : 0)));
  } else if (tier === "B") {
    jpIndieOfferProb = Math.max(0.18, Math.min(0.26, 0.18 + Math.max(0, ovr - 48) * 0.006 + (age <= 23 ? 0.02 : 0)));
  } else if (tier === "C") {
    jpIndieOfferProb = Math.max(0.10, Math.min(0.16, 0.10 + Math.max(0, ovr - 46) * 0.005));
  } else if (tier === "D") {
    jpIndieOfferProb = age <= 33 ? Math.max(0.03, Math.min(0.06, 0.03 + Math.max(0, ovr - 46) * 0.003)) : 0;
  } else {
    jpIndieOfferProb = 0;
  }

  // 各フェーズへの確率配分（トライアウト前 → 秋季キャンプ個別テスト → 選手会主催 合同トライアウト／球団個別テスト）
  const preRegWeight = tier === "A" ? 0.60 : 0.45;
  const preRegProb = regOfferProb * preRegWeight;
  const preIkProb = ikOfferProb * (hasIkuseiPickupHook ? 0.45 : 0.35);

  const has1stExpCamp = hasRecent1stExp || ((p?.career1?.g || 0) >= 30 || (p?.career1?.ipOuts || 0) >= 90 || recentTotalG >= 15 || recentTotalIpOuts >= 45);
  const totalOfferSum = regOfferProb + ikOfferProb;
  const campEligible = totalOfferSum > 0.01 && (age <= 28 || has1stExpCamp) && !hasLongInj;
  let campTestProb = 0;
  let campPassProb = 0;
  if (campEligible) {
    campTestProb = totalOfferSum < 0.08
      ? totalOfferSum * 0.65
      : Math.max(0.06, Math.min(0.22, totalOfferSum * 0.48));
    campPassProb = Math.min(0.45, Math.max(0.05, totalOfferSum * 0.70));
  }
  const totalRateSum = Math.max(0.0001, totalOfferSum);
  const regShare = regOfferProb / totalRateSum;
  const ikShare = ikOfferProb / totalRateSum;
  const effPreReg = preRegProb;
  const effPreIk = (1 - preRegProb) * preIkProb;
  const pPassPre = (1 - preRegProb) * (1 - preIkProb);
  const campRegContrib = campEligible ? pPassPre * campTestProb * campPassProb * regShare : 0;
  const campIkContrib = campEligible ? pPassPre * campTestProb * campPassProb * ikShare : 0;
  const pReachTryout = pPassPre * (campEligible ? (1 - campTestProb * campPassProb) : 1);

  const neededReg = Math.max(0, regOfferProb - effPreReg - campRegContrib);
  const neededIk = Math.max(0, ikOfferProb - effPreIk - campIkContrib);
  const remRegProb = regOfferProb <= 0
    ? 0
    : Math.max(0, Math.min(0.55, neededReg / Math.max(0.15, pReachTryout)));
  const remIkProb = ikOfferProb <= 0
    ? 0
    : Math.max(0, Math.min(0.50, neededIk / Math.max(0.15, pReachTryout)));

  return {
    tier,
    tierInfo,
    ovr,
    avgStat,
    hasRecent1stExp,
    isEliteVeteran,
    hasTitleOrMainstay,
    has1stExpCamp,
    campEligible,
    campTestProb,
    campPassProb,
    regOfferProb,
    ikOfferProb,
    overseasProProb,
    kboOfferProb,
    cpblOfferProb,
    lmbOfferProb,
    farmExpOfferProb,
    jpIndieOfferProb,
    preRegProb,
    preIkProb,
    remRegProb,
    remIkProb
  };
}

function classifyNpbSenryokugaiPhase(p = player) {
  if (!p) {
    return {
      wave: 1,
      waveLabel: "第1次戦力外通告（10月上旬）",
      shortBadge: "第1次・10月上旬",
      leadText: "シーズン終了直後の第1次戦力外通告期間（10月上旬）において、球団から来季の契約を結ばない旨を伝えられました。",
      extraReason: ""
    };
  }
  const c1 = p.current1 || {};
  const car1 = p.career1 || {};
  const isP = Boolean(p.isPitcher);
  const seasonZero = isP ? ((c1.g || 0) === 0 && (c1.ipOuts || 0) === 0) : ((c1.g || 0) === 0);
  const seasonMinimal = isP ? ((c1.ipOuts || 0) < 30 && (c1.g || 0) < 8) : ((c1.g || 0) < 15);
  const hasCareerExp = isP
    ? ((car1.ipOuts || 0) >= 150 || (car1.g || 0) >= 35)
    : ((car1.g || 0) >= 80);
  const isLongSlump = (p.benchStreakYears || 0) >= 2 && seasonMinimal;

  const isFirstWave = Boolean(p.isIkusei) || (seasonZero && !hasCareerExp) || (seasonMinimal && !hasCareerExp) || isLongSlump;
  if (isFirstWave) {
    return {
      wave: 1,
      waveLabel: "第1次戦力外通告（10月上旬）",
      shortBadge: "第1次・10月上旬",
      leadText: Boolean(p.isIkusei)
        ? "シーズン終了直後の第1次戦力外通告期間（10月上旬）にあたり、育成契約期間内に支配下選手登録へ昇格できず、球団から来季の育成再契約を見送る（戦力外）旨を通告されました。"
        : "シーズン終了直後の第1次戦力外通告期間（10月上旬）にあたり、球団から来季の契約を結ばない旨を伝えられました。",
      extraReason: ""
    };
  }

  const age = p.age || 25;
  const posLabel = p.posName || (isP ? "投手" : "野手");
  const isDraftPush = age <= 32 && Math.random() < 0.55;
  const pushReason = isDraftPush
    ? `ドラフト会議での同ポジション（${posLabel}）即戦力選手の獲得に伴う枠の押し出し`
    : "CS・日本シリーズ終了後のチーム編成整理および支配下枠の入れ替え";
  return {
    wave: 2,
    waveLabel: "第2次戦力外通告（10月下旬〜11月上旬・日本シリーズ後）",
    shortBadge: "第2次・日本シリーズ後",
    leadText: `第1次通告は見送られたものの、${pushReason}により、ドラフト指名・ポストシーズン後の枠整理により第2次通告を受けました。`,
    extraReason: isDraftPush
      ? `ドラフトでの同ポジション（${posLabel}）即戦力獲得に伴う枠押し出し`
      : "CS・日本シリーズ後のチーム編成整理"
  };
}

async function startReleaseAndTryoutFlow(reason = "SENRYOKUGAI", oldTeamName = "", evaluation = 0, flowOpts = {}) {
  const fromIkuseiAutoFa = Boolean(flowOpts && flowOpts.fromIkuseiAutoFreeAgent);
  const declinedSameTeamIkuseiOffer = Boolean(flowOpts && flowOpts.declinedSameTeamOffer);
  if (reason === "SENRYOKUGAI" && (player.age || 0) >= 28 && (!player.senryokugaiAge || player.senryokugaiAge < 28)) {
    player.senryokugaiAge = player.age;
    player._titlesBeforeSenryokugai = player.totalTitles || 0;
  }
  const rankInfo = getPlayerRankInfo(player);
  const regularLv = getEstablishedFirstTeamRegularLevel(player);
  const teamDisp = oldTeamName || getTeamInfo(player.teamKey).name;
  const teamTenureYears = (player.history || []).filter(h => h && h.teamName === teamDisp).length;
  let preRolledFarmExpOffers = null;

  // NPB外国人選手（日本人枠未取得）が戦力外（契約非更新）になった場合は、
  // 功労者引退勧告・育成再契約・合同トライアウトではなく、毎年の自由契約（保留者名簿外）と同じ流れ（ただし現球団残留なし）へ進む
  const isForeignNpbRelease = player.leagueMode === "NPB"
    && !player.hasNpbDomesticForeignExempt
    && (typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "NPB") : player.nationality === "USA");
  if (isForeignNpbRelease && typeof runNpbForeignFreeAgentOffseason === "function") {
    if (reason === "SENRYOKUGAI" && typeof recordReleasedByTeam === "function") {
      recordReleasedByTeam(player, player.teamKey);
    }
    const fRes = await runNpbForeignFreeAgentOffseason({
      isReleased: true,
      lastSeasonStats: player.current1,
      lastTitles: []
    });
    return {
      retired: Boolean(fRes && (fRes.retired || fRes.action === "retired")),
      log: (fRes && fRes.log) || ""
    };
  }
  const isForeignAsianRelease = (player.leagueMode === "KBO" || player.leagueMode === "CPBL")
    && typeof isForeignPlayerInLeague === "function"
    && isForeignPlayerInLeague(player, player.leagueMode);
  if (isForeignAsianRelease) {
    if (typeof recordReleaseYear === "function") recordReleaseYear(player);
    const relCtxAsian = { eventType: "RELEASE", fromLeague: player.leagueMode, month: 11 };
    // 外国人選手は合同トライアウト対象外のため、①母国復帰 → ②元所属リーグ復帰 → ③他プロリーグ → ④再起(WL/LMB) → ⑤引退 を統合オファーボードで一括表示
    const asianBoardGroups = [];
    const asianBoardBottom = [];
    const hcFa = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const originLgFa = typeof getOriginLeagueMode === "function" ? getOriginLeagueMode(player) : player.leagueMode;
    const addedLeaguesFa = new Set([player.leagueMode]);

    const pushAsianBoardOption = (lgTarget, isHomeRole) => {
      if (lgTarget === "KBO" || lgTarget === "CPBL") {
        const prevA = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview(lgTarget) : null;
        if (prevA) {
          const roleTag = isHomeRole ? "母国復帰" : ((originLgFa === lgTarget) ? "元所属復帰" : "海外移籍");
          const prevADisp = prevA.displayTeamName || `${prevA.targetMode}・${prevA.teamName}`;
          asianBoardGroups.push({
            id: lgTarget,
            offers: [{
              label: `${prevA.flag} 【${roleTag}】 ${prevADisp}（${prevA.shortSlot} / 単年 年俸${formatMoney(prevA.salary)}円）\n${getCrossLeagueOfferReasonText(player, lgTarget, relCtxAsian)}`,
              value: { kind: "ASIAN", route: lgTarget, prebuiltOffer: prevA }
            }]
          });
        }
      }
    };

    // KBO外国人戦力外（保留権放棄）時のKBO他球団拾い上げ判定（当落線上15〜25%、不振0〜5%、主力60〜75%）
    if (player.leagueMode === "KBO") {
      const c1RelK = player.current1 || {};
      let kboRelTier = "POOR";
      if (player.isPitcher) {
        const eraRK = parseFloat(calcPitcherRates(c1RelK).era);
        const ipORK = c1RelK.ipOuts || 0;
        const gRK = c1RelK.g || 0;
        const isSpRK = (player.pitcherRole || "SP") === "SP" || (c1RelK.gs || 0) >= gRK * 0.4;
        if (!isNaN(eraRK) && (isSpRK ? (eraRK <= 3.50 && ipORK >= 180) : (eraRK <= 2.90 && gRK >= 30))) kboRelTier = "MAIN";
        else if (!isNaN(eraRK) && eraRK <= 4.30 && (isSpRK ? ipORK >= 105 : gRK >= 18)) kboRelTier = "BUBBLE";
      } else {
        const opsRK = parseFloat(calcRates(c1RelK).ops) || 0;
        const paRK = (c1RelK.ab || 0) + (c1RelK.bb || 0) + (c1RelK.hbp || 0) + (c1RelK.sf || 0);
        if (opsRK >= 0.780 && paRK >= 220) kboRelTier = "MAIN";
        else if (opsRK >= 0.680 && paRK >= 120) kboRelTier = "BUBBLE";
      }
      const kboOtherPickupProb = kboRelTier === "MAIN" ? 0.65 : (kboRelTier === "BUBBLE" ? 0.20 : 0.03);
      if (Math.random() < kboOtherPickupProb) {
        const kboOtherKeys = Object.keys(kboTeamsData).filter(k => String(k) !== String(player.teamKey));
        const pickOtherK = kboOtherKeys[Math.floor(Math.random() * kboOtherKeys.length)];
        if (pickOtherK) {
          const otherKName = kboTeamsData[pickOtherK].name;
          const slotK = player.kboSlotType || "FOREIGN";
          const kboCapRel = typeof getKboSalaryCap === "function" ? getKboSalaryCap(player) : 15000;
          const otherKSal = slotK === "ASIA_QUARTER"
            ? Math.max(2200, Math.min(3000, Math.round((player.salary || 2400) / 100) * 100))
            : Math.max(9000, Math.min(kboCapRel, Math.round((Math.max(9000, (player.salary || 10000) * 0.85)) / 100) * 100));
          const shortSlotK = slotK === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠";
          const dispOtherK = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickOtherK, "KBO", otherKName) : `KBO・${otherKName}`;
          asianBoardGroups.push({
            id: "KBO_SAME_LEAGUE",
            offers: [{
              label: `🇰🇷 【保留権放棄・KBO他球団】 ${dispOtherK}（${shortSlotK} / 単年 年俸${formatMoney(otherKSal)}円）\n💬「保留権放棄によりKBO他球団との自由交渉が可能となり獲得打診」`,
              value: {
                kind: "ASIAN",
                route: "KBO",
                prebuiltOffer: {
                  isKBO: true,
                  targetMode: "KBO",
                  pickedKey: pickOtherK,
                  teamKey: pickOtherK,
                  leagueMode: "KBO",
                  teamName: otherKName,
                  displayTeamName: dispOtherK,
                  kboSlotType: slotK,
                  isIkuseiContract: false,
                  salary: otherKSal,
                  years: 1,
                  flag: "🇰🇷",
                  leagueDesc: "KBO（韓国プロ野球・144試合制）",
                  shortSlot: shortSlotK,
                  slotDesc: slotK === "ASIA_QUARTER" ? "アジアクォーター枠" : "一般外国人選手枠"
                }
              }
            }]
          });
        }
      }
    }

    // ① 母国リーグ復帰 / ドラフト
    if (hcFa === "JP") {
      addedLeaguesFa.add("NPB");
      if (hasNpbDraftOrPlayHistory(player)) {
        const wNpbFa = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "NPB") : null;
        asianBoardGroups.push({
          id: "NPB",
          offers: [{ label: `${wNpbFa ? wNpbFa.searchBtnLabel : "🇯🇵 母国・日本球界（NPB）への復帰オファーを探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
        });
      } else {
        asianBoardBottom.push({ label: "🇯🇵 母国・NPBドラフト会議にエントリーする（日本人枠）", value: "NPB_DRAFT_ENTRY" });
      }
    } else if (hcFa === "KR" && player.leagueMode !== "KBO") {
      addedLeaguesFa.add("KBO");
      if (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "KBO")) {
        asianBoardBottom.push({ label: "🇰🇷 母国・KBO新人ドラフトを目指す（韓国ローカル枠）", value: "KBO_DRAFT_ENTRY" });
      } else {
        pushAsianBoardOption("KBO", true);
      }
    } else if (hcFa === "TW" && player.leagueMode !== "CPBL") {
      addedLeaguesFa.add("CPBL");
      if (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "CPBL")) {
        asianBoardBottom.push({ label: "🇹🇼 母国・CPBL季中選秀會（7月ドラフト）にエントリーする（台湾ローカル枠）", value: "CPBL_DRAFT_ENTRY" });
      } else {
        pushAsianBoardOption("CPBL", true);
      }
    } else if (hcFa === "US") {
      addedLeaguesFa.add("MLB");
      asianBoardBottom.push({ label: "🇺🇸 母国・アメリカ球界（MLBマイナー／独立リーグ）への復帰を探す", value: "MLB_INDIE" });
    }

    // ② 元所属リーグ（母国以外で所属歴がある場合）
    if (!addedLeaguesFa.has(originLgFa) && (originLgFa === "NPB" || originLgFa === "KBO" || originLgFa === "CPBL")) {
      const wOrigFa = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, originLgFa) : null;
      if (originLgFa === "NPB" && hasNpbDraftOrPlayHistory(player)) {
        addedLeaguesFa.add("NPB");
        asianBoardGroups.push({
          id: "NPB",
          offers: [{ label: `${wOrigFa ? wOrigFa.searchBtnLabel : "🇯🇵 元所属リーグ・NPBへの復帰オファーを探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
        });
      } else if ((originLgFa === "KBO" || originLgFa === "CPBL") && calculateCrossLeagueOfferChance(player, originLgFa, relCtxAsian) > 0) {
        addedLeaguesFa.add(originLgFa);
        pushAsianBoardOption(originLgFa, false);
      }
    }

    // ③ 他国のプロリーグ（NPB → KBO → CPBL の順）
    if (!addedLeaguesFa.has("NPB") && hasNpbDraftOrPlayHistory(player)) {
      addedLeaguesFa.add("NPB");
      const wNpbOther = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "NPB") : null;
      asianBoardGroups.push({
        id: "NPB",
        offers: [{ label: `${wNpbOther ? wNpbOther.searchBtnLabel : "🇯🇵 NPBへの移籍を探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
      });
    }
    if (!addedLeaguesFa.has("KBO") && calculateCrossLeagueOfferChance(player, "KBO", relCtxAsian) > 0) {
      addedLeaguesFa.add("KBO");
      pushAsianBoardOption("KBO", false);
    }
    if (!addedLeaguesFa.has("CPBL") && calculateCrossLeagueOfferChance(player, "CPBL", relCtxAsian) > 0) {
      addedLeaguesFa.add("CPBL");
      pushAsianBoardOption("CPBL", false);
    }

    // ④ 再起リーグ・⑤ 現役引退は未移籍で戻った際にも正しく再構成できるようループ内で構築
    for (let boardAttempt = 0; boardAttempt < 5; boardAttempt++) {
      const asianBoardBottomLoop = [...asianBoardBottom];
      if (!player.wlPlayedThisOffseason) {
        asianBoardBottomLoop.push({ label: "❄️ ウインターリーグ（ドミニカ／メキシコ冬季等）でアピールする", value: "WINTER_LEAGUE" });
      }
      if (!(hcFa === "KR" && player.militaryStatus === "PENDING")) {
        asianBoardBottomLoop.push({ label: "🇲🇽 メキシカンリーグ（LMB）へ移籍する", value: "MEXICO_LMB" });
      }
      asianBoardBottomLoop.push({ label: "⚾ このまま現役を引退する", value: "retire" });

      const pickedFa = await openUnifiedOfferBoard({
        title: `📋 【統合オファーボード】${player.leagueMode}外国人・自由契約後の進路`,
        text: `${teamDisp}を自由契約（退団）となりました。\n外国人枠選手は国内トライアウトの対象外となるため、届いているオファーや母国・再起ルートを一括比較して選択してください。`,
        groups: asianBoardGroups,
        directActionsBottom: asianBoardBottomLoop
      });
      if (pickedFa && typeof pickedFa === "object" && pickedFa.kind === "ASIAN") {
        const aResF = await enterAsianLeagueMode(pickedFa.route, pickedFa.prebuiltOffer || null);
        if (aResF && aResF.retired) {
          return { retired: true, log: aResF.log || "" };
        }
        if (aResF && !aResF.alreadyApplied) {
          applyCrossLeagueTransition(aResF.leagueMode, {
            teamKey: aResF.newTeam,
            salary: aResF.salary,
            years: 1,
            contractYearsLeft: 0,
            isIkusei: Boolean(aResF.isIkuseiContract),
            kboSlotType: aResF.kboSlotType,
            defaultKboForeignSlot: "FOREIGN",
            managerTrust: 55,
            resetRivalRating: false,
            resetTeamMoveCounts: false
          });
        }
        const finalTeamNameFa = getTeamInfo(player.teamKey).name;
        return { retired: false, log: aResF.log || `<span style="color:#0f766e; font-weight:bold;">🌏 ${player.leagueMode}（${finalTeamNameFa}）へ移籍しました。</span><br>` };
      }
      if (pickedFa === "NPB_RET") {
        const nLog = await returnToNPBFromMLB(true, {
          npbOnly: true,
          sourceLeague: (player.leagueMode === "KBO" || player.leagueMode === "CPBL") ? player.leagueMode : "MLB"
        });
        return { retired: Boolean(player.isRetired), log: nLog };
      }
      if (pickedFa === "NPB_DRAFT_ENTRY") {
        const revLogFa = await returnViaNPBDraftFromDirectMLB(true, player.leagueMode);
        return { retired: Boolean(player.isRetired), log: revLogFa };
      }
      if (pickedFa === "KBO_DRAFT_ENTRY" || pickedFa === "CPBL_DRAFT_ENTRY") {
        const homeDraftLog = await returnToHomeAsianLeagueFromMLB(true);
        return { retired: Boolean(player.isRetired), log: homeDraftLog };
      }
      if (pickedFa === "MLB_INDIE") {
        await simulateUsIndieLeague(player.age || 25, `${player.leagueMode}→米独立L`);
        return { retired: Boolean(player.isRetired), log: `<span style="color:#2b6cb0; font-weight:bold;">🇺🇸 米独立リーグへ挑戦しました。</span><br>` };
      }
      if (pickedFa === "WINTER_LEAGUE") {
        const wlRes = await simulateWinterLeagueAppeal(player);
        if (wlRes && (wlRes.retired || wlRes.transferred || wlRes.enteredJpIndie)) {
          if (wlRes.retired) player.isRetired = true;
          return { retired: Boolean(wlRes.retired || player.isRetired), log: wlRes.log || "" };
        }
        continue;
      }
      if (pickedFa === "MEXICO_LMB") {
        const lmbRes = await simulateMexicanLeague(player.age || 25);
        if (lmbRes && (lmbRes.retired || lmbRes.transferred || lmbRes.enteredJpIndie)) {
          if (lmbRes.retired) player.isRetired = true;
          return { retired: Boolean(lmbRes.retired || player.isRetired), log: lmbRes.log || "" };
        }
        continue;
      }
      player.isRetired = true;
      return { retired: true, log: `<span style="color:#744210; font-weight:bold;">🎤 ${player.leagueMode}自由契約を経て現役引退を決断しました。</span><br>` };
    }
    player.isRetired = true;
    return { retired: true, log: `<span style="color:#744210; font-weight:bold;">🎤 ${player.leagueMode}自由契約を経て移籍先が決まらず現役引退となりました。</span><br>` };
  }

  // 功労者・引退勧告は「球界格が Aランク以上（球界の功労者）」または「Aランク以下でも同一球団在籍15年以上（球団功労者）」が対象
  const isLeagueLegend = rankInfo.tier === "SS"
    || rankInfo.tier === "S"
    || (rankInfo.tier === "A" && (regularLv >= 1 || (player.proYear || 1) >= 6 || (player.totalTitles || 0) >= 1));
  const isFranchiseVeteran = teamTenureYears >= 15;
  const isLegendNoticeEligible = reason === "SENRYOKUGAI" && player.leagueMode === "NPB" && !player.isIkusei
    && (isLeagueLegend || isFranchiseVeteran);

  if (isLegendNoticeEligible) {
    const legendIntro = (isLeagueLegend && teamTenureYears >= 10)
      ? `長年にわたり${teamDisp}と球界を支え続けた球界の功労者（${teamDisp}在籍${teamTenureYears}年 / 球界格 ${rankInfo.tier}ランク）であるあなたに、球団首脳陣から正式に話がありました。`
      : (isLeagueLegend
        ? `球界を代表する功労者（球界格 ${rankInfo.tier}ランク）であるあなたに、${teamDisp}の球団首脳陣から正式に話がありました。`
        : `${teamDisp}在籍${teamTenureYears}年にわたりチームを支え続けた球団の功労者（球界格 ${rankInfo.tier}ランク）であるあなたに、球団首脳陣から正式に話がありました。`);
    const secLegend = getSecondCareerModalChoices(player);
    const retireRecommend = await triggerEvent({
      title: "🎖️ 球団からの功労者・引退勧告",
      text: `${legendIntro}\n\n「功労者である君に“戦力外”という言葉は使えない。球団として指導者・フロント等のポストを用意し、盛大な引退試合で花道を飾ってほしい。来季以降の構想からは外れることになるが、どう決断する？」`,
      choices: [
        ...secLegend.choices,
        { label: "🔥 「まだ現役でやれる！」と引退勧告を断り、自由契約で他球団を探す", value: "refuse_continue" }
      ]
    });
    if (typeof retireRecommend === "string" && retireRecommend.startsWith("SEC_CAREER:")) {
      const scLegend = applySecondCareerSelection(player, retireRecommend, `${teamDisp}功労者引退勧告`);
      recordCareerHighlight(`💐 ${teamDisp}から功労者として引退勧告を受け、引退セレモニーで花道を飾る（${scLegend}）。`);
      await showAlertModal(
        "💐 功労者の引退セレモニー",
        `${teamDisp}の功労者として盛大な引退試合が開かれ、スタンドのファンから万雷の拍手に見送られてユニフォームを脱ぎました。\n（進路決定：${scLegend}）`,
        "現役生活を終える",
        { policyKey: "release_and_survival", forceShow: true }
      );
      return {
        retired: true,
        secondCareerChosen: true,
        log: `<span style="color: #b7791f; font-weight: bold; font-size: 14px;">💐 【功労者・引退勧告受諾】 ${teamDisp}の引退勧告を受け入れ「${scLegend}」への転身を決断し、満員のファンに惜しまれながら現役を引退しました。</span><br>`
      };
    }
    recordCareerHighlight(`🔥 ${teamDisp}の引退勧告を固辞し、現役続行を懸けて自由契約を選択。`);
    await showAlertModal(
      "🔥 引退勧告を固辞・自由契約へ",
      `「まだグラウンドで勝負したい！」と${teamDisp}からの引退勧告・指導者ポストを断り、自ら自由契約となって他球団からのオファーを待つ道を選びました！`,
      "移籍先を探す！",
      { policyKey: "release_and_survival", forceShow: true }
    );
    return await startReleaseAndTryoutFlow("FREE_AGENT_BY_RECOMMEND", teamDisp, evaluation);
  }

  const isFreeAgentMarket = player.leagueMode === "NPB" && (reason === "FREE_AGENT_BY_CUT" || reason === "FREE_AGENT_BY_IKUSEI_REJECT" || reason === "FREE_AGENT_BY_RECOMMEND");
  const isIkuseiReject = reason === "FREE_AGENT_BY_IKUSEI_REJECT";
  if (isIkuseiReject && player.leagueMode === "NPB" && typeof recordReleasedByTeam === "function") {
    recordReleasedByTeam(player, player.teamKey);
  }
  const isRecommendReject = reason === "FREE_AGENT_BY_RECOMMEND";
  let declinedFaOfferToTryout = false;
  let hadNpbRegOfferInFlow = false;
  if (isFreeAgentMarket) {
    const faRates = computeNpbSenryokugaiOfferRates(player, {
      reason,
      isCutByReductionLimit: reason === "FREE_AGENT_BY_CUT"
    });
    const avgStat = faRates.avgStat;
    let regProbFa = faRates.regOfferProb;
    let ikProbFa = faRates.ikOfferProb;
    if (isRecommendReject) {
      if (rankInfo.tier === "SS") regProbFa = Math.min(0.60, regProbFa * 1.40);
      else if (rankInfo.tier === "S") regProbFa = Math.min(0.50, regProbFa * 1.20);
    }
    const isForeignFaCut = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");
    if (isForeignFaCut) {
      regProbFa *= 0.65;
      ikProbFa = 0;
    }

    const gotFaReg = Math.random() < regProbFa;
    const gotFaIk = !isNpbIkuseiForbiddenByMlbPedigree(player)
      && Math.random() < (gotFaReg ? ikProbFa * 0.40 : ikProbFa);
    if (gotFaReg) hadNpbRegOfferInFlow = true;

    const availAllFa = Object.keys(teamsData).filter(t => t !== player.teamKey);
    const availUnrelFa = availAllFa.filter(t => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, t));
    const availableTeams = (availUnrelFa.length > 0 ? availUnrelFa : availAllFa).slice();
    for (let i = availableTeams.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableTeams[i], availableTeams[j]] = [availableTeams[j], availableTeams[i]];
    }

    const offers = [];
    if ((gotFaReg || gotFaIk) && availableTeams.length > 0) {
      const baseEval = isIkuseiReject
        ? Math.max(500, Math.min(1800, Math.round((player.salary || 700) * 0.78 + Math.max(0, avgStat - 48) * 90)))
        : (isRecommendReject
          ? Math.max(1200, Math.min(6000, Math.round((player.salary || 3000) * 0.28 + Math.max(0, avgStat - 42) * 180)))
          : Math.max(1500, evaluation || (1500 + Math.max(0, avgStat - 45) * 450)));
      const minOfferSal = isIkuseiReject ? 500 : 1200;
      const scoutReasonTxt = formatCompactScoutReason(getPlayerScoutReason(player));
      let teamIdxFa = 0;

      if (gotFaReg && availableTeams[teamIdxFa]) {
        const pushRegFaOffer = (tk) => {
          const t = teamsData[tk];
          const unit = baseEval < 1000 ? 50 : 100;
          const offeredSal = Math.max(minOfferSal, Math.min(25000, Math.round((baseEval * (0.75 + Math.random() * 0.35)) / unit) * unit));
          offers.push({
            teamKey: tk,
            years: 1,
            salary: offeredSal,
            rivalRating: generateRivalRating(false),
            isIkuseiOffer: false,
            label: `${t.name}（支配下・単年 年俸${formatMoney(offeredSal)}円）\n💬「${scoutReasonTxt}」`
          });
        };
        pushRegFaOffer(availableTeams[teamIdxFa++]);
        if ((faRates.tier === "A" || isRecommendReject) && Math.random() < 0.28 && availableTeams[teamIdxFa]) {
          pushRegFaOffer(availableTeams[teamIdxFa++]);
        }
      }
      if (gotFaIk && availableTeams[teamIdxFa]) {
        const tkIk = availableTeams[teamIdxFa++];
        const tIk = teamsData[tkIk];
        const offeredSalIk = Math.max(320, Math.min(450, Math.round((330 + Math.max(0, avgStat - 42) * 8 + Math.random() * 60) / 10) * 10));
        offers.push({
          teamKey: tkIk,
          years: 1,
          salary: offeredSalIk,
          rivalRating: generateRivalRating(false),
          isIkuseiOffer: true,
          label: `${tIk.name}（育成・単年 年俸${formatMoney(offeredSalIk)}円）\n💬「${scoutReasonTxt}」`
        });
      }
    }

    if (offers.length > 0) {
      const choices = buildOffseasonTransferChoices(
        { isReleaseOrCut: true, maxOffers: 4 },
        offers,
        [
          { label: "🔥 オファーを辞退して選手会主催 合同トライアウト／球団個別テスト・海外・独立リーグを探す", value: "tryout" },
          ...getSecondCareerModalChoices(player).choices
        ]
      );

      const posTagFree = getOffseasonPositionTag(isIkuseiReject ? "育成降格拒否・自由契約" : (isRecommendReject ? "引退勧告辞退・自由契約" : "減額制限超え拒否・自由契約"));
      const chosen = await triggerEvent({
        title: `🚪 自由契約：他球団オファー＆引退後の進路（${offers.length}球団）`,
        text: `${posTagFree}\n` + (isIkuseiReject
          ? `育成落ちを拒否して自由契約となり、新天地として獲得を希望する他球団オファーとセカンドキャリアの提示が届いています！\n今後の進路を選択してください。`
          : (isRecommendReject
            ? `引退勧告を断って自由契約となり、あなたの経験と実績を評価する他球団オファーとセカンドキャリアの提示が届いています！\n今後の進路を選択してください。`
            : `減額制限超えの提示を拒否して自由契約となりました！\n他球団オファーとセカンドキャリアの提示を見比べて進路を選んでください。`)),
        choices
      });

      if (!chosen || (typeof chosen === "string" && chosen.startsWith("SEC_CAREER:"))) {
        const rejectReasonTxt = isIkuseiReject ? "育成降格" : (isRecommendReject ? "引退勧告" : "減額制限超えの提示");
        const scFree = typeof chosen === "string" ? applySecondCareerSelection(player, chosen, `${rejectReasonTxt}拒否・自由契約`) : "";
        return {
          retired: true,
          secondCareerChosen: Boolean(scFree),
          log: `<span style="color: #744210; font-weight: bold; font-size: 14px;">🚪 ${rejectReasonTxt}を断って自由契約となり、他球団オファーを見送って現役引退${scFree ? `（${scFree}）` : ""}を決断しました。</span><br>`
        };
      }

      if (chosen === "tryout") {
        declinedFaOfferToTryout = true;
      } else {
        player.teamKey = chosen.teamKey;
        recordPlayerTeamMove(false, true);
        player.salary = chosen.salary;
        player.rivalRating = chosen.rivalRating;
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        if (chosen.isIkuseiOffer) {
          ensureIkuseiState(player);
          const wasShihaikaBeforeTransfer = !player.isIkusei;
          player.isIkusei = true;
          player.ikuseiYears = 1;
          player.ikuseiType = "TRANSFER";
          player.previousUniformNumber = null;
          if (wasShihaikaBeforeTransfer) {
            player.wasShihaika = true;
            player.ikuseiDemotionCount = (player.ikuseiDemotionCount || 0) + 1;
          }
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: chosen.teamKey,
            leagueMode: player.leagueMode || "NPB",
            isIkusei: true
          });
          player.managerTrust = 40;
        } else {
          player.isIkusei = false;
          player.ikuseiType = "NONE";
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: chosen.teamKey,
            leagueMode: player.leagueMode || "NPB",
            isIkusei: false,
            isMajorMove: false
          });
          player.managerTrust = 55;
        }
        const newTeamName = teamsData[chosen.teamKey].name;
        const moveReasonTxt = isIkuseiReject ? "育成降格打診" : (isRecommendReject ? "引退勧告" : "大幅減俸提示");
        const contractKind = chosen.isIkuseiOffer ? "育成契約" : "支配下契約";
        recordCareerHighlight(`🔥 ${oldTeamName}の${moveReasonTxt}を辞退し自由契約→${newTeamName}へ${contractKind}で移籍（背番号#${player.uniformNumber}・年俸${formatMoney(chosen.salary)}円）。`);
        return {
          retired: false,
          log: `<span style="color: #dd6b20; font-weight: bold; font-size: 14px;">🚪 【自由契約移籍】 ${oldTeamName}の${moveReasonTxt}を断って自由契約 → ${newTeamName}と${contractKind}（年俸${formatMoney(chosen.salary)}円）を締結！</span><br>`
        };
      }
    }

    if (!declinedFaOfferToTryout) {
      await showAlertModal(
        "📭 自由契約：直接オファーなし",
        "自由契約となりましたが、他球団からの直接の獲得オファーは届きませんでした…。\n現役続行を懸けて選手会主催 合同トライアウト／球団個別テストおよび海外リーグの探索判断へ進みます。",
        "選手会主催 合同トライアウト／球団個別テストへ",
        { policyKey: "tryout_and_career_path", forceShow: true }
      );
    }
    npbReleaseRates = {
      ...faRates,
      remRegProb: offers.length > 0 ? 0.02 : Math.min(0.05, faRates.regOfferProb * 0.12),
      remIkProb: offers.length > 0 ? 0.03 : Math.min(0.24, Math.max(faRates.remIkProb || 0, faRates.ikOfferProb * 0.55))
    };
  }

  let skipTryoutConfirm = declinedFaOfferToTryout;
  const cutReasonText = reason === "SENRYOKUGAI" ? buildSenryokugaiReasonText(player) : "";
  const npbCutPhaseInfo = (reason === "SENRYOKUGAI" && player.leagueMode === "NPB")
    ? (fromIkuseiAutoFa
      ? {
          wave: 1,
          waveLabel: declinedSameTeamIkuseiOffer
            ? "育成規約による自由契約（打診辞退・市場入り）"
            : "育成規約による自由契約（再契約見送り）",
          shortBadge: declinedSameTeamIkuseiOffer ? "育成自由契約・辞退" : "育成自由契約・見送り",
          leadText: declinedSameTeamIkuseiOffer
            ? "育成規約による10月末の自動自由契約公示にあたり、現球団からの契約打診を辞退して自由契約市場へ出ました。"
            : "育成規約による10月末の自動自由契約公示にあたり、現球団から来季の再契約を見送る（実質戦力外）旨を通告されました。",
          extraReason: ""
        }
      : classifyNpbSenryokugaiPhase(player))
    : null;
  if (reason !== "FREE_AGENT_BY_CUT" && reason !== "FREE_AGENT_BY_IKUSEI_REJECT" && reason !== "FREE_AGENT_BY_RECOMMEND") {
    npbReleaseRates = null;
  }
  if (reason === "SENRYOKUGAI" && player.leagueMode === "NPB" && !player.isIkusei) {
    const ikuseiOffer = checkIkuseiResignOfferOnRelease(player);
    if (ikuseiOffer.offered) {
      const waveLeadIk = npbCutPhaseInfo
        ? `${npbCutPhaseInfo.leadText}\n同時に球団からは育成選手としての再契約も打診されました。`
        : "球団から来季の支配下契約を結ばない旨を伝えられましたが、同時に育成選手としての再契約も打診されました。";
      const extraReasonLineIk = npbCutPhaseInfo && npbCutPhaseInfo.extraReason ? `\n（編成背景：${npbCutPhaseInfo.extraReason}）` : "";
      const isRehabRel = ikuseiOffer.route === "REHAB_RESIGN";
      const proposedSalRel = typeof calcProposedIkuseiDemotionSalary === "function"
        ? calcProposedIkuseiDemotionSalary(player, ikuseiOffer.route)
        : 360;
      const curUniStrRel = (player.uniformNumber !== null && player.uniformNumber !== undefined && player.uniformNumber !== "")
        ? `#${player.uniformNumber}`
        : "---";
      const releaseChoice = await triggerEvent({
        title: npbCutPhaseInfo ? `🚨 ${npbCutPhaseInfo.waveLabel}（育成再契約の打診あり）` : "🚨 戦力外通告（育成再契約の打診あり）",
        phaseLabel: isRehabRel ? "リハビリ退避・育成打診" : "戦力外通告・育成再契約打診",
        phaseIcon: isRehabRel ? "🏥" : "🚨",
        tone: isRehabRel ? "teal" : "danger",
        summaryItems: isRehabRel
          ? [
              { label: "球団方針", value: "構想内（リハビリ退避枠）", tone: "positive" },
              { label: "元背番号", value: `${curUniStrRel}を保留（復帰時優先）`, tone: "special" },
              { label: "提示年俸", value: `${formatMoney(proposedSalRel)}円（高水準維持）`, tone: "positive" },
              { label: "復帰基準", value: "緩和（回復・実戦確認で即復帰候補）", tone: "positive" }
            ]
          : [
              { label: "契約形態", value: "自由契約 ➔ 育成再契約", tone: "warning" },
              { label: "提示年俸", value: `${formatMoney(proposedSalRel)}円（大幅ダウン）`, tone: "warning" },
              { label: "背番号", value: `3桁（現${curUniStrRel}剥奪）`, tone: "warning" },
              { label: "アピール条件", value: "来季7月末までの支配下復帰必須" }
            ],
        text: `${waveLeadIk}\n\n【戦力外の主な理由】\n${cutReasonText}${extraReasonLineIk}\n\n支配下から育成への移行には一度自由契約となるため、「同球団で育成再契約を受諾する」か「拒否して自由契約市場（他球団オファー・トライアウト）へ出る」かを選択してください。`,
        choices: [
          {
            label: ikuseiOffer.label,
            tone: isRehabRel ? "positive" : "warning",
            badges: isRehabRel
              ? [
                  { text: "構想内・リハビリ専念", cls: "badge-positive" },
                  { text: "元背番号保留", cls: "badge-special" },
                  { text: "復帰基準緩和", cls: "badge-positive" }
                ]
              : [
                  { text: "所属確保", cls: "badge-positive" },
                  { text: "大幅減俸・3桁", cls: "badge-warning" },
                  { text: "7月末まで勝負", cls: "badge-neutral" }
                ],
            value: "ikusei_resign"
          },
          {
            label: "🚪 育成再契約を拒否し、自由契約市場へ出る",
            tone: "special",
            badges: isRehabRel
              ? [
                  { text: "新天地でリセット", cls: "badge-special" },
                  { text: "無所属リスク", cls: "badge-danger" }
                ]
              : [
                  { text: "新天地でリセット", cls: "badge-positive" },
                  { text: "スランプ脱出チャンス", cls: "badge-special" },
                  { text: "無所属リスク", cls: "badge-danger" }
                ],
            note: "他球団の支配下・育成オファー／合同トライアウトへ進む",
            value: "tryout"
          },
          ...getSecondCareerModalChoices(player).choices
        ]
      });
      if (releaseChoice === "ikusei_resign") {
        if (typeof removeReleasedByTeam === "function") removeReleasedByTeam(player, player.teamKey);
        const resMsg = assignIkuseiContract(player, ikuseiOffer.route, false);
        const resTeamName = getTeamInfo(player.teamKey)?.name || oldTeamName || "現球団";
        const prevUniRes = (player.previousUniformNumber !== null && player.previousUniformNumber !== undefined && player.previousUniformNumber !== "") ? `（元#${player.previousUniformNumber}）` : "";
        const resLogTxt = ikuseiOffer.route === "REHAB_RESIGN"
          ? `🏥 自由契約を経て${resTeamName}とリハビリ育成契約を締結（背番号#${player.uniformNumber}${prevUniRes}）。`
          : `🌱 戦力外通告後の育成打診を受け入れ${resTeamName}と育成再契約（背番号#${player.uniformNumber}${prevUniRes}）。`;
        recordCareerHighlight(resLogTxt);
        await showAlertModal("🌱 育成再契約を締結", resMsg, "支配下復帰を目指す", { policyKey: "release_and_survival", forceShow: true });
        return {
          retired: false,
          log: `<span style="color: #047857; font-weight: bold; font-size: 14px;">🌱 【育成再契約】 ${resMsg}（理由: ${cutReasonText}）</span><br>`
        };
      } else if (releaseChoice === "retire" || isSecondCareerChoiceValue(releaseChoice)) {
        if (reason === "SENRYOKUGAI" && player.leagueMode === "NPB" && typeof recordReleasedByTeam === "function") {
          recordReleasedByTeam(player, player.teamKey);
        }
        const scCutIk = applySecondCareerSelection(player, releaseChoice, "戦力外通告");
        return {
          retired: true,
          secondCareerChosen: Boolean(scCutIk),
          log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${npbCutPhaseInfo ? `[${npbCutPhaseInfo.shortBadge}] ` : ""}戦力外通告を受け、${scCutIk ? `現役引退・${scCutIk}への転身を決断しました。` : "現役引退を決断しました。"}（理由: ${cutReasonText}）</span><br>`
        };
      }
      return await startReleaseAndTryoutFlow("FREE_AGENT_BY_IKUSEI_REJECT", oldTeamName);
    }
  }

  if (reason === "SENRYOKUGAI" && player.leagueMode === "NPB") {
    if (typeof recordReleasedByTeam === "function") recordReleasedByTeam(player, player.teamKey);
    if (typeof recordReleaseYear === "function") recordReleaseYear(player);
    npbReleaseRates = computeNpbSenryokugaiOfferRates(player, {
      reason,
      fromIkuseiAutoFreeAgent: fromIkuseiAutoFa,
      declinedSameTeamOffer: declinedSameTeamIkuseiOffer
    });
    const avgPre = npbReleaseRates.avgStat;
    const hasCareerPre = npbReleaseRates.hasRecent1stExp || npbReleaseRates.hasTitleOrMainstay;
    const gotPreReg = Math.random() < npbReleaseRates.preRegProb;
    // すでに支配下オファーが出た場合は育成確率を抑制し重複を整理
    const gotPreIk = !isNpbIkuseiForbiddenByMlbPedigree(player)
      && Math.random() < (gotPreReg ? npbReleaseRates.preIkProb * 0.35 : npbReleaseRates.preIkProb);
    if (gotPreReg) hadNpbRegOfferInFlow = true;
    // NPB支配下オファーが出た場合は NPB_FARM_EXP の重複オファーを抑止
    preRolledFarmExpOffers = (!gotPreReg && typeof rollNpbFarmExpOffers === "function")
      ? rollNpbFarmExpOffers(player, { route: "SENRYOKUGAI", releaseRates: npbReleaseRates, suppressByNpbRegOffer: gotPreReg })
      : [];

    if (gotPreReg || gotPreIk || preRolledFarmExpOffers.length > 0) {
      let preOffers = [];
      if (gotPreReg || gotPreIk) {
        const availAllPre = Object.keys(teamsData).filter(t => t !== player.teamKey);
        const availUnrelPre = availAllPre.filter(t => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, t));
        const availPre = (availUnrelPre.length > 0 ? availUnrelPre : availAllPre).slice();
        for (let i = availPre.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [availPre[i], availPre[j]] = [availPre[j], availPre[i]];
        }
        const buildPreOfferItem = (teamKey, forceIkusei) => {
          const t = teamsData[teamKey];
          const rivalRating = generateRivalRating(false);
          if (forceIkusei) {
            const offeredSal = Math.max(300, Math.min(450, Math.round((310 + Math.max(0, avgPre - 40) * 8 + Math.random() * 60) / 10) * 10));
            return {
              teamKey, years: 1, salary: offeredSal, rivalRating, isIkuseiOffer: true,
              label: `${t.name}（育成・単年 年俸${formatMoney(offeredSal)}円）`
            };
          }
          const rawSal = (500 + Math.min(1200, Math.round((player.salary || 800) * 0.25)) + Math.max(0, avgPre - 44) * 55 + (hasCareerPre ? 300 : 0)) * (0.85 + Math.random() * 0.30);
          const unit = rawSal < 1000 ? 50 : 100;
          const offeredSal = Math.max(500, Math.min(2800, Math.round(rawSal / unit) * unit));
          return {
            teamKey, years: 1, salary: offeredSal, rivalRating, isIkuseiOffer: false,
            label: `${t.name}（支配下・単年 年俸${formatMoney(offeredSal)}円）`
          };
        };
        let teamIdxPre = 0;
        if (gotPreReg && availPre[teamIdxPre]) {
          preOffers.push(buildPreOfferItem(availPre[teamIdxPre++], false));
          if (hasCareerPre && Math.random() < 0.24 && availPre[teamIdxPre]) {
            preOffers.push(buildPreOfferItem(availPre[teamIdxPre++], false));
          }
        }
        if (gotPreIk && availPre[teamIdxPre]) {
          preOffers.push(buildPreOfferItem(availPre[teamIdxPre++], true));
        }
      }

      const preChoices = preOffers.map(o => ({ label: o.label, value: o }));
      preRolledFarmExpOffers.forEach(fo => {
        preChoices.push(buildNpbFarmExpOfferChoice(fo, { isNpbFarmExpOffer: true, ...fo }, { isProOrigin: true }));
      });
      preChoices.push({ label: "🔥 オファーを辞退して選手会主催 合同トライアウト／球団個別テストを受験する", value: "tryout" });
      preChoices.push(...getSecondCareerModalChoices(player).choices);

      const totalPreOfferCnt = preOffers.length + preRolledFarmExpOffers.length;
      const preIntroTxt = (!skipTryoutConfirm && npbCutPhaseInfo)
        ? `【${npbCutPhaseInfo.waveLabel}】\n${npbCutPhaseInfo.leadText}\nそんな中、選手会主催 合同トライアウト／球団個別テストを待たずに${preOffers.length > 0 ? "他球団" : "NPB2軍参加球団"}から獲得の打診が届きました！`
        : `戦力外通告を受けましたが、選手会主催 合同トライアウト／球団個別テストを待たずに${preOffers.length > 0 ? "他球団" : "NPB2軍参加球団"}から獲得の打診が届きました！`;
      const isIkAutoNonRenewalPre = Boolean(fromIkuseiAutoFa && !declinedSameTeamIkuseiOffer);
      const chosenPre = await triggerEvent({
        title: `📩 【戦力外後】獲得オファー到着！（${totalPreOfferCnt}球団）`,
        ...(isIkAutoNonRenewalPre
          ? {
              phaseLabel: "育成契約満了・構想外",
              phaseIcon: "🚨",
              tone: "danger",
              summaryItems: [
                { label: "前所属球団", value: oldTeamName },
                { label: "契約状況", value: "保留者名簿外・再契約見送り（実質戦力外）", tone: "warning" },
                { label: "到着オファー", value: `${totalPreOfferCnt}球団から打診あり`, tone: "positive" }
              ]
            }
          : {}),
        text: `${preIntroTxt}\n${!skipTryoutConfirm && cutReasonText ? `\n【戦力外の主な理由】\n${cutReasonText}${npbCutPhaseInfo && npbCutPhaseInfo.extraReason ? `（${npbCutPhaseInfo.extraReason}）` : ""}\n` : ""}\n条件とセカンドキャリアの提示を比較して選択してください。`,
        choices: preChoices
      });

      if (chosenPre === "retire" || isSecondCareerChoiceValue(chosenPre)) {
        const scPre = applySecondCareerSelection(player, chosenPre, "戦力外通告");
        return {
          retired: true,
          secondCareerChosen: Boolean(scPre),
          log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${npbCutPhaseInfo ? `[${npbCutPhaseInfo.shortBadge}] ` : ""}戦力外通告を受け、他球団からのオファーを辞退して${scPre ? `現役引退・${scPre}への転身を決断しました。` : "現役引退を決断しました。"}</span><br>`
        };
      }
      if (chosenPre && chosenPre.isNpbFarmExpOffer && typeof enterNpbFarmExpansionLeague === "function") {
        return await enterNpbFarmExpansionLeague(player.age || 25, "NPB戦力外", true, {
          teamKey: chosenPre.teamKey,
          salary: chosenPre.salary,
          preserveCareer: true
        });
      }
      if (chosenPre && chosenPre !== "tryout") {
        applyNpbSigningState(player, {
          teamKey: chosenPre.teamKey,
          salary: chosenPre.salary,
          isIkusei: Boolean(chosenPre.isIkuseiOffer),
          ikuseiType: chosenPre.isIkuseiOffer ? "TRANSFER" : "NONE",
          isSameTeam: false,
          isPromotion: !chosenPre.isIkuseiOffer && Boolean(player.isIkusei),
          rivalRating: chosenPre.rivalRating,
          managerTrust: chosenPre.isIkuseiOffer ? 40 : 54,
          resetSeasonStats: !chosenPre.isIkuseiOffer
        });
        const newTeamName = teamsData[chosenPre.teamKey].name;
        const contractTag = chosenPre.isIkuseiOffer ? `育成契約・年俸${formatMoney(chosenPre.salary)}円` : `支配下契約・年俸${formatMoney(chosenPre.salary)}円`;
        const preHlText = fromIkuseiAutoFa
          ? `📩 育成規約による自由契約→${newTeamName}と契約（${chosenPre.isIkuseiOffer ? "育成移籍" : "支配下獲得"}・年俸${formatMoney(chosenPre.salary)}円）。`
          : `📩 ${oldTeamName}を戦力外後、選手会主催 合同トライアウト／球団個別テスト前に${newTeamName}からオファーを受け移籍（${contractTag}）。`;
        recordCareerHighlight(preHlText);
        return {
          retired: false,
          log: `<span style="color: #dd6b20; font-weight: bold; font-size: 14px;">📩 【${fromIkuseiAutoFa ? "育成規約による自由契約" : "戦力外・獲得オファー移籍"}】 ${oldTeamName}から自由契約後、他球団が迅速に獲得！（${newTeamName} / ${contractTag}）</span><br>`
        };
      }
      skipTryoutConfirm = true;
    }

    // 選手会主催 合同トライアウト／球団個別テスト前：秋季キャンプ個別入団テスト打診
    const campTestEligible = npbReleaseRates.campEligible;
    const campTestProb = npbReleaseRates.campTestProb;

    const availCampAll = Object.keys(teamsData).filter(t => t !== player.teamKey);
    const availCampUnrel = availCampAll.filter(t => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, t));
    const availCampTeams = availCampUnrel.length > 0 ? availCampUnrel : availCampAll;
    if (campTestEligible && availCampTeams.length > 0 && Math.random() < campTestProb) {
      const testTeamKey = availCampTeams[Math.floor(Math.random() * availCampTeams.length)];
      const testTeamName = teamsData[testTeamKey].name;
      const campIntroTxt = (!skipTryoutConfirm && npbCutPhaseInfo)
        ? `【${npbCutPhaseInfo.waveLabel}】\n${npbCutPhaseInfo.leadText}${cutReasonText ? `\n\n【戦力外の主な理由】\n${cutReasonText}${npbCutPhaseInfo.extraReason ? `（${npbCutPhaseInfo.extraReason}）` : ""}` : ""}\n\nそんな中、11月の選手会主催 合同トライアウト／球団個別テストを待たずに、`
        : "戦力外通告を受けて現役続行を模索する中、11月の選手会主催 合同トライアウト／球団個別テストを待たずに、";
      const campChoice = await triggerEvent({
        title: "🏕️ 他球団・秋季キャンプ個別入団テストの打診",
        text: `${campIntroTxt}【${testTeamName}】の秋季キャンプでの個別入団テスト（紅白戦・実戦形式）への参加打診が届きました！\n\nテストに合格すれば選手会主催 合同トライアウト／球団個別テストを待たずに入団が決まります（不合格の場合は選手会主催 合同トライアウト／球団個別テストへ進みます）。`,
        choices: [
          { label: `🏕️ ${testTeamName}の秋季キャンプ個別入団テストを受験する`, value: "take_test" },
          { label: "🔥 個別テストを辞退し、選手会主催 合同トライアウト／球団個別テストへ進む", value: "to_tryout" },
          ...getSecondCareerModalChoices(player).choices
        ]
      });

      if (campChoice === "retire" || isSecondCareerChoiceValue(campChoice)) {
        const scCampRet = applySecondCareerSelection(player, campChoice, "戦力外通告");
        return {
          retired: true,
          secondCareerChosen: Boolean(scCampRet),
          log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${npbCutPhaseInfo ? `[${npbCutPhaseInfo.shortBadge}] ` : ""}戦力外通告を受け、個別入団テストの打診を見送って${scCampRet ? `現役引退・${scCampRet}への転身を決断しました。` : "現役引退を決断しました。"}</span><br>`
        };
      }

      if (campChoice === "take_test") {
        const campPassProb = npbReleaseRates.campPassProb;
        if (Math.random() < campPassProb) {
          const wasIkCamp = Boolean(player.isIkusei);
          const avgCamp = npbReleaseRates.avgStat;
          const has1stExpCamp = npbReleaseRates.has1stExpCamp;
          const totalCProb = Math.max(0.001, npbReleaseRates.regOfferProb + npbReleaseRates.ikOfferProb);
          const regShareCamp = npbReleaseRates.regOfferProb / totalCProb;
          const isIkuseiCamp = !isNpbIkuseiForbiddenByMlbPedigree(player) && (Math.random() >= regShareCamp);
          let campOfferedSal = 500;
          if (isIkuseiCamp) {
            const rawIkC = 320 + Math.max(0, avgCamp - 40) * 8 + Math.floor(Math.random() * 60);
            campOfferedSal = Math.max(320, Math.min(450, Math.round(rawIkC / 50) * 50));
          } else if (wasIkCamp) {
            const rawPrC = 450 + Math.max(0, avgCamp - 50) * 25 + Math.floor(Math.random() * 80);
            campOfferedSal = Math.max(450, Math.min(700, Math.round(rawPrC / 50) * 50));
          } else {
            const rawRegC = (500 + Math.min(1200, Math.round((player.salary || 800) * 0.25)) + Math.max(0, avgCamp - 44) * 50 + (has1stExpCamp ? 200 : 0)) * (0.85 + Math.random() * 0.30);
            const unitC = rawRegC < 1000 ? 50 : 100;
            campOfferedSal = Math.max(500, Math.min(2400, Math.round(rawRegC / unitC) * unitC));
          }
          if (!isIkuseiCamp) hadNpbRegOfferInFlow = true;
          const campContractLabel = isIkuseiCamp ? "育成選手契約" : "支配下選手契約";
          const acceptCampContract = await showConfirmModal(
            "🎉 秋季キャンプ個別入団テスト合格！！",
            `${testTeamName}の秋季キャンプ（紅白戦・実戦テスト）で首脳陣の目に留まり、見事テスト合格を勝ち取りました！\n\n選手会主催 合同トライアウト／球団個別テストを待たずに獲得オファーが提示されています。\n・契約球団：${testTeamName}（${campContractLabel} / 単年 年俸${formatMoney(campOfferedSal)}円）`,
            `✍️ ${testTeamName}へ入団する！`,
            "🔥 辞退して選手会主催 合同トライアウト／球団個別テストへ進む"
          );
          if (acceptCampContract) {
            applyNpbSigningState(player, {
              teamKey: testTeamKey,
              salary: campOfferedSal,
              isIkusei: isIkuseiCamp,
              ikuseiType: isIkuseiCamp ? "TRANSFER" : "NONE",
              isSameTeam: false,
              isPromotion: !isIkuseiCamp && wasIkCamp,
              managerTrust: isIkuseiCamp ? 40 : 54,
              resetSeasonStats: !isIkuseiCamp
            });
            const campTag = `${campContractLabel}・年俸${formatMoney(campOfferedSal)}円`;
            const campHlText = fromIkuseiAutoFa
              ? `🏕️ 育成規約による自由契約→${testTeamName}と契約（秋季キャンプテスト合格・${campContractLabel}・年俸${formatMoney(campOfferedSal)}円）。`
              : `🏕️ ${oldTeamName}を戦力外後、${testTeamName}の秋季キャンプ個別入団テストに合格して移籍（${campTag}）。`;
            recordCareerHighlight(campHlText);
            return {
              retired: false,
              log: `<span style="color: #047857; font-weight: bold; font-size: 14px;">🏕️ 【秋季キャンプ個別入団テスト合格！】 ${fromIkuseiAutoFa ? "育成規約による自由契約" : `${oldTeamName}を戦力外（${npbCutPhaseInfo ? npbCutPhaseInfo.shortBadge : "NPB"}）`}後、選手会主催 合同トライアウト／球団個別テストを待たずに${testTeamName}の入団テストへ合格し契約締結！（${campTag}）</span><br>`
            };
          }
          if (npbCutPhaseInfo) npbCutPhaseInfo.declinedCampPass = true;
          skipTryoutConfirm = false;
        } else {
          await showAlertModal(
            "😢 秋季キャンプ個別入団テスト不合格",
            `${testTeamName}の秋季キャンプ個別入団テストに参加し実戦形式でアピールしましたが、今回の獲得は見送り（不合格）となりました…。\n\n気持ちを切り替えて、11月の選手会主催 合同トライアウト／球団個別テストでの再起を目指します。`,
            "選手会主催 合同トライアウト／球団個別テストへ"
          );
          if (npbCutPhaseInfo) npbCutPhaseInfo.testedAutumnCampFailed = true;
          skipTryoutConfirm = false;
        }
      } else {
        if (npbCutPhaseInfo) npbCutPhaseInfo.campOfferDeclined = true;
        skipTryoutConfirm = false;
      }
    }
  }

  // KBO・CPBLローカル選手の戦力外（保留者名簿外／自由契約）直後：トライアウト前（一次市場・直接オファー）拡充
  const isLocalAsianPreTryout = (player.leagueMode === "KBO" || player.leagueMode === "CPBL")
    && !isForeignAsianRelease
    && reason !== "CPBL_60_FREE";
  if (isLocalAsianPreTryout) {
    if (typeof recordReleaseYear === "function") recordReleaseYear(player);
    const isKboPre = player.leagueMode === "KBO";
    const lgPre = player.leagueMode;
    const flagPre = isKboPre ? "🇰🇷" : "🇹🇼";
    const poolPreObj = isKboPre ? kboTeamsData : cpblTeamsData;
    const keysPreA = getStatKeys(player.isPitcher);
    const avgPreA = keysPreA.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / Math.max(1, keysPreA.length);
    const agePreA = player.age || 25;
    const c1PreA = player.current1 || {};
    const car1PreA = player.career1 || {};
    const has1stCareerA = (car1PreA.g || 0) >= 80 || (car1PreA.ipOuts || 0) >= 180 || (player.totalTitles || 0) > 0;
    const hasRecent1stA = (c1PreA.g || 0) >= 20 || (c1PreA.ipOuts || 0) >= 60;
    const hadInjuryA = (player.injuryGamesLeft || 0) >= 30 || (player.seasonInjuryGames || 0) >= 40;
    const isYoungProspectA = agePreA <= 26 && avgPreA >= 44;
    const isVetContribA = agePreA >= 31 && (has1stCareerA || teamTenureYears >= 5 || ["SS", "S", "A", "B"].includes(rankInfo.tier));
    const hcPreA = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : (isKboPre ? "KR" : "TW");
    const isKrMilBlockedPre = hcPreA === "KR" && (player.militaryStatus || "PENDING") === "PENDING";

    const directOffersPre = [];
    const scoutTxtPreA = formatCompactScoutReason(getPlayerScoutReason(player));

    // ① 同リーグ他球団からの直接獲得オファー（補償なし・1〜2球団・厳密に teamKey !== player.teamKey）
    const canOtherSameOffer = !player.isIkusei
      ? (avgPreA >= 48 || isYoungProspectA || has1stCareerA || hasRecent1stA)
      : (avgPreA >= 50 && agePreA <= 26);
    if (canOtherSameOffer) {
      let sameDirectProb = 0.24 + Math.max(0, avgPreA - 48) * 0.030 + (isYoungProspectA ? 0.16 : 0) + (has1stCareerA ? 0.14 : 0) + (hasRecent1stA ? 0.08 : 0);
      if (agePreA >= 34) sameDirectProb -= (agePreA - 33) * 0.10;
      if ((player.injuryGamesLeft || 0) >= 45) sameDirectProb -= 0.25;
      sameDirectProb = Math.max(0.08, Math.min(0.76, sameDirectProb));
      if (Math.random() < sameDirectProb) {
        const otherKeysA = Object.keys(poolPreObj).filter(k => String(k) !== String(player.teamKey)).sort(() => Math.random() - 0.5);
        let otherCntA = 1;
        if ((avgPreA >= 55 || has1stCareerA) && agePreA <= 31 && Math.random() < 0.35) {
          otherCntA = 2;
        }
        otherKeysA.slice(0, Math.min(otherCntA, otherKeysA.length)).forEach(tk => {
          const tObj = poolPreObj[tk];
          const tDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(tk, lgPre, tObj.name) : tObj.name;
          const isIkPreA = avgPreA < 50 || (player.injuryGamesLeft || 0) >= 40;
          const minFloorA = isKboPre ? (isIkPreA ? 330 : 500) : (isIkPreA ? 280 : 360);
          const maxCeilA = isKboPre ? (isIkPreA ? 450 : 4500) : (isIkPreA ? 380 : 2200);
          const salPreA = isIkPreA
            ? Math.max(minFloorA, Math.min(maxCeilA, Math.round((minFloorA + Math.max(0, avgPreA - 40) * 12) / 50) * 50))
            : Math.max(minFloorA, Math.min(maxCeilA, Math.round((Math.min(player.salary || 1000, 5000) * (0.55 + Math.random() * 0.20) + Math.max(0, avgPreA - 48) * 110 + (has1stCareerA ? 250 : 0)) / 100) * 100));
          const slotLblPre = isIkPreA ? (isKboPre ? "育成・単年" : "自主培訓(2軍)・単年") : "1軍戦力・単年";
          directOffersPre.push({
            kind: "SAME_OTHER",
            teamKey: tk,
            teamName: tObj.name,
            leagueMode: lgPre,
            salary: salPreA,
            years: 1,
            isIkusei: isIkPreA,
            rivalRating: generateRivalRating(false),
            label: `${flagPre} 【${lgPre}他球団直接オファー】 ${tDisp}（${slotLblPre} 年俸${formatMoney(salPreA)}円）\n💬「${scoutTxtPreA}」`
          });
        });
      }
    }

    // ② 元球団からの減俸／育成（二軍枠）再契約オファー
    if (reason !== "ASIAN_RELEASE" && (isYoungProspectA || hadInjuryA || isVetContribA || (avgPreA >= 47 && agePreA <= 31))) {
      let resignProbA = 0.32 + (hadInjuryA ? 0.18 : 0) + (agePreA <= 25 ? 0.12 : 0) + (isVetContribA ? 0.12 : 0);
      if (agePreA >= 35) resignProbA -= (agePreA - 34) * 0.12;
      resignProbA = Math.max(0.12, Math.min(0.72, resignProbA));
      if (Math.random() < resignProbA) {
        const oldDispPreA = typeof formatOfferTeamName === "function" ? formatOfferTeamName(player.teamKey, lgPre, teamDisp) : teamDisp;
        const isIkResignA = !player.isIkusei && (hadInjuryA || avgPreA < 51 || agePreA <= 25);
        const reMinA = isKboPre ? 330 : 280;
        const reSalA = isIkResignA
          ? Math.max(reMinA, Math.min(480, Math.round((reMinA + Math.max(0, avgPreA - 40) * 10) / 50) * 50))
          : Math.max(reMinA + 70, Math.round(((player.salary || 800) * (0.45 + Math.random() * 0.20)) / 50) * 50);
        const reSlotLbl = isIkResignA ? (isKboPre ? "育成再契約(2軍枠)" : "自主培訓再契約(2軍枠)") : "減俸再契約";
        directOffersPre.push({
          kind: "OLD_RESIGN",
          teamKey: player.teamKey,
          teamName: teamDisp,
          leagueMode: lgPre,
          salary: reSalA,
          years: 1,
          isIkusei: isIkResignA,
          label: `🤝 【元球団・${reSlotLbl}】 ${oldDispPreA}（単年 年俸${formatMoney(reSalA)}円）\n💬「${hadInjuryA ? "故障完治を待ち二軍枠で再起支援" : (isVetContribA ? "功労者として条件を見直し再契約打診" : "将来性を買い条件見直しで残留打診")}」`
        });
      }
    }

    // ③ クロスリーグ直接打診（KBO⇔CPBL、またはNPB復帰・育成テスト）
    if (!isKrMilBlockedPre) {
      const otherAsianLgPre = isKboPre ? "CPBL" : "KBO";
      const crossAsianEligible = agePreA <= 36 && (isKboPre ? (avgPreA >= 48 || has1stCareerA) : (avgPreA >= 52 || has1stCareerA || (player.totalTitles || 0) > 0));
      const crossAsianProb = isKboPre
        ? (0.28 + (avgPreA >= 54 ? 0.18 : 0) + (has1stCareerA ? 0.14 : 0))
        : (0.18 + (avgPreA >= 55 ? 0.18 : 0) + (has1stCareerA ? 0.14 : 0));
      if (crossAsianEligible && Math.random() < crossAsianProb && typeof buildAsianLeagueOfferPreview === "function") {
        const crossPrev = buildAsianLeagueOfferPreview(otherAsianLgPre);
        if (crossPrev) {
          directOffersPre.push({
            kind: "CROSS_ASIAN",
            route: otherAsianLgPre,
            teamKey: crossPrev.teamKey,
            teamName: crossPrev.teamName,
            leagueMode: otherAsianLgPre,
            salary: crossPrev.salary,
            years: 1,
            isIkusei: Boolean(crossPrev.isIkuseiContract),
            prebuiltOffer: crossPrev,
            label: `${crossPrev.flag} 【クロスリーグ直接打診】 ${crossPrev.displayTeamName || `${otherAsianLgPre}・${crossPrev.teamName}`}（${crossPrev.shortSlot} / 単年 年俸${formatMoney(crossPrev.salary)}円）\n💬「${scoutTxtPreA}」`
          });
        }
      }

      const eligPreA = typeof getPlayerEligibility === "function" ? getPlayerEligibility(player) : null;
      const hasNpbHistPre = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player);
      const isJpStudyPre = player.studyAbroadLocalLeague === "NPB";
      const canDirectNpbPre = (hasNpbHistPre || isJpStudyPre || !(eligPreA && eligPreA.mustEnterHomeDraft))
        && agePreA <= 35
        && (hasNpbHistPre || avgPreA >= 52 || (avgPreA >= 48 && agePreA <= 28));
      const npbPreProb = hasNpbHistPre ? 0.42 : (avgPreA >= 55 ? 0.25 : 0.16);
      const npbPoolPre = Object.keys(teamsData).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k));
      if (canDirectNpbPre && npbPoolPre.length > 0 && Math.random() < npbPreProb) {
        const pickNpbPre = npbPoolPre[Math.floor(Math.random() * npbPoolPre.length)];
        const npbObjPre = teamsData[pickNpbPre];
        const npbDispPre = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickNpbPre, "NPB", npbObjPre.name) : npbObjPre.name;
        const isNpbIkPre = !isNpbIkuseiForbiddenByMlbPedigree(player) && (avgPreA < 54 || (!hasNpbHistPre && agePreA <= 28 && avgPreA < 56));
        const npbSalPre = isNpbIkPre
          ? Math.max(320, Math.min(440, Math.round((340 + Math.max(0, avgPreA - 44) * 10) / 20) * 20))
          : Math.max(800, Math.min(3500, Math.round((900 + Math.max(0, avgPreA - 50) * 180 + (hasNpbHistPre ? 400 : 0)) / 100) * 100));
        directOffersPre.push({
          kind: "CROSS_NPB",
          teamKey: pickNpbPre,
          teamName: npbObjPre.name,
          leagueMode: "NPB",
          salary: npbSalPre,
          years: 1,
          isIkusei: isNpbIkPre,
          asForeign: !hasNpbHistPre && !isJpStudyPre,
          label: `🇯🇵 【NPB${hasNpbHistPre ? "復帰" : "育成テスト"}打診】 ${npbDispPre}（${isNpbIkPre ? "育成・単年" : "支配下・単年"} 年俸${formatMoney(npbSalPre)}円）\n💬「${scoutTxtPreA}」`
        });
      }
    }

    if (directOffersPre.length > 0) {
      const preAsianChoices = directOffersPre.map(o => ({
        label: o.label,
        teamKey: o.teamKey,
        teamName: o.teamName,
        leagueMode: o.leagueMode,
        salary: o.salary,
        years: o.years,
        isIkusei: o.isIkusei,
        value: o
      }));
      preAsianChoices.push({ label: "🔥 直接オファーを辞退してトライアウト・他リーグ・引退へ進む", value: { kind: "TO_TRYOUT" } });
      preAsianChoices.push(...getSecondCareerModalChoices(player).choices);

      const pickedPreAsian = await triggerEvent({
        title: `📩 【${lgPre} 戦力外・保留名簿外】トライアウト前 直接オファー（${directOffersPre.length}件）`,
        text: `${teamDisp}から戦力外（保留者名簿外）となりましたが、トライアウトを待たずに他球団・元球団・海外から直接獲得打診が届いています！\n\n【通告理由】\n${cutReasonText || "来季編成に伴う構想外"}\n\n条件を比較して進路を選択してください。`,
        choices: preAsianChoices
      });

      if (typeof pickedPreAsian === "string" && (pickedPreAsian === "retire" || isSecondCareerChoiceValue(pickedPreAsian))) {
        const scPreA = applySecondCareerSelection(player, pickedPreAsian, `${lgPre}戦力外通告`);
        return {
          retired: true,
          secondCareerChosen: Boolean(scPreA),
          log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${lgPre}戦力外通告を受け、直接オファーを辞退して${scPreA ? `現役引退・${scPreA}への転身を決断しました。` : "現役引退を決断しました。"}</span><br>`
        };
      }
      if (pickedPreAsian && pickedPreAsian.kind === "SAME_OTHER") {
        player.teamKey = pickedPreAsian.teamKey;
        player.salary = pickedPreAsian.salary;
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.rivalRating = pickedPreAsian.rivalRating || generateRivalRating(false);
        player.isIkusei = Boolean(pickedPreAsian.isIkusei);
        player.ikuseiYears = player.isIkusei ? 1 : 0;
        player.ikuseiType = player.isIkusei ? "TRANSFER" : "NONE";
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: pickedPreAsian.teamKey,
          leagueMode: lgPre,
          isIkusei: player.isIkusei,
          isForeign: false
        });
        player.managerTrust = player.isIkusei ? 44 : 55;
        recordPlayerTeamMove(false, true);
        const cTag = player.isIkusei ? (isKboPre ? "育成契約" : "自主培訓契約") : "支配下契約";
        recordCareerHighlight(`📩 ${lgPre}（${teamDisp}）戦力外後、トライアウト前に${pickedPreAsian.teamName}へ直接移籍（${cTag}・年俸${formatMoney(pickedPreAsian.salary)}円）。`);
        return {
          retired: false,
          log: `<span style="color: #0f766e; font-weight: bold; font-size: 14px;">📩 【${lgPre} 戦力外→直接獲得移籍】 ${teamDisp}を戦力外後、トライアウトを待たずに${pickedPreAsian.teamName}と${cTag}！（年俸${formatMoney(pickedPreAsian.salary)}円）</span><br>`
        };
      }
      if (pickedPreAsian && pickedPreAsian.kind === "OLD_RESIGN") {
        player.salary = pickedPreAsian.salary;
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.isIkusei = Boolean(pickedPreAsian.isIkusei);
        player.ikuseiYears = player.isIkusei ? 1 : 0;
        player.ikuseiType = player.isIkusei ? "TRANSFER" : "NONE";
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: player.teamKey,
          leagueMode: lgPre,
          isIkusei: player.isIkusei,
          isForeign: false
        });
        player.managerTrust = 48;
        const reTag = player.isIkusei ? (isKboPre ? "育成枠再契約" : "自主培訓再契約") : "減俸再契約";
        recordCareerHighlight(`🤝 ${lgPre}（${teamDisp}）で戦力外後、条件見直しにより${reTag}（年俸${formatMoney(pickedPreAsian.salary)}円）。`);
        return {
          retired: false,
          log: `<span style="color: #b45309; font-weight: bold; font-size: 14px;">🤝 【${lgPre} ${reTag}】 ${teamDisp}と条件を見直して再契約を結びました！（年俸${formatMoney(pickedPreAsian.salary)}円）</span><br>`
        };
      }
      if (pickedPreAsian && pickedPreAsian.kind === "CROSS_ASIAN" && pickedPreAsian.prebuiltOffer) {
        const oCross = pickedPreAsian.prebuiltOffer;
        applyCrossLeagueTransition(pickedPreAsian.route, {
          teamKey: oCross.teamKey,
          salary: oCross.salary,
          years: 1,
          contractYearsLeft: 0,
          isIkusei: Boolean(oCross.isIkuseiContract),
          kboSlotType: oCross.kboSlotType,
          defaultKboForeignSlot: "ASIA_QUARTER",
          managerTrust: oCross.isIkuseiContract ? 42 : 55,
          resetRivalRating: true,
          resetTeamMoveCounts: true
        });
        recordCareerHighlight(`${oCross.flag} ${lgPre}戦力外後、クロスリーグ直接打診で${pickedPreAsian.route}・${oCross.teamName}へ移籍（年俸${formatMoney(oCross.salary)}円）。`);
        return {
          retired: false,
          log: `<span style="color: #0f766e; font-weight: bold; font-size: 14px;">${oCross.flag} 【${lgPre}→${pickedPreAsian.route} 直接移籍】 ${oCross.teamName}と契約しました！（年俸${formatMoney(oCross.salary)}円）</span><br>`
        };
      }
      if (pickedPreAsian && pickedPreAsian.kind === "CROSS_NPB") {
        applyCrossLeagueTransition("NPB", {
          teamKey: pickedPreAsian.teamKey,
          salary: pickedPreAsian.salary,
          years: 1,
          contractYearsLeft: 0,
          isIkusei: Boolean(pickedPreAsian.isIkusei),
          managerTrust: pickedPreAsian.isIkusei ? 42 : 55,
          resetRivalRating: true,
          resetTeamMoveCounts: true
        });
        if (pickedPreAsian.asForeign) player.npbJoinedAsForeign = true;
        const nTag = pickedPreAsian.isIkusei ? "育成契約" : "支配下契約";
        recordCareerHighlight(`🇯🇵 ${lgPre}戦力外後、NPB・${pickedPreAsian.teamName}へ${nTag}で移籍（年俸${formatMoney(pickedPreAsian.salary)}円）。`);
        return {
          retired: false,
          log: `<span style="color: #2f855a; font-weight: bold; font-size: 14px;">🇯🇵 【${lgPre}→NPB 直接移籍】 ${pickedPreAsian.teamName}と${nTag}を締結！（年俸${formatMoney(pickedPreAsian.salary)}円）</span><br>`
        };
      }
      skipTryoutConfirm = true;
    }
  }

  const tryoutResult = await handleTryout(
    reason,
    skipTryoutConfirm,
    cutReasonText,
    npbCutPhaseInfo,
    preRolledFarmExpOffers,
    npbReleaseRates,
    { hadNpbRegOffer: hadNpbRegOfferInFlow }
  );
  if (tryoutResult.retired) {
    if (tryoutResult.mlbReturned && tryoutResult.log) {
      return { retired: true, log: tryoutResult.log };
    }
    if (tryoutResult.mlbDfaRetire && tryoutResult.log) {
      return { retired: true, log: tryoutResult.log };
    }
    const scSuffixRet = tryoutResult.secondCareerLabel ? `（${tryoutResult.secondCareerLabel}）` : "";
    if (isFreeAgentMarket) {
      return {
        retired: true,
        secondCareerChosen: Boolean(tryoutResult.secondCareerChosen),
        log: tryoutResult.triedTryout
          ? `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 自由契約を選択し選手会主催 合同トライアウト／球団個別テストを受験しましたが、獲得球団は現れず現役引退${scSuffixRet}となりました。</span><br>`
          : `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 自由契約を選択した後、そのまま${player.isPitcher ? "グラブ" : "バット"}を置く決断をしました${scSuffixRet}。</span><br>`
      };
    }
    const wavePrefixRet = npbCutPhaseInfo ? `[${npbCutPhaseInfo.shortBadge}] ` : "";
    return {
      retired: true,
      secondCareerChosen: Boolean(tryoutResult.secondCareerChosen),
      log: tryoutResult.triedTryout
        ? `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${wavePrefixRet}戦力外通告を受け選手会主催 合同トライアウト／球団個別テストを受験しましたが、獲得球団は現れず現役引退${scSuffixRet}となりました。</span><br>`
        : `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 ${wavePrefixRet}戦力外通告を受け、そのまま${player.isPitcher ? "グラブ" : "バット"}を置く決断をしました${scSuffixRet}。</span><br>`
    };
  }
  if (tryoutResult.mlbReturned) {
    return { retired: false, log: tryoutResult.log };
  }
  if (tryoutResult.enteredJpIndie) {
    return { retired: false, log: tryoutResult.log };
  }

  if (tryoutResult.leagueMode === "KBO" || tryoutResult.leagueMode === "CPBL") {
    const asianFlag = tryoutResult.leagueMode === "KBO" ? "🇰🇷" : "🇹🇼";
    if (!tryoutResult.alreadyApplied) {
      applyCrossLeagueTransition(tryoutResult.leagueMode, {
        teamKey: tryoutResult.newTeam,
        salary: tryoutResult.salary,
        years: 1,
        contractYearsLeft: 0,
        isIkusei: Boolean(tryoutResult.isIkuseiContract),
        kboSlotType: tryoutResult.kboSlotType,
        defaultKboForeignSlot: "ASIA_QUARTER",
        managerTrust: tryoutResult.isIkuseiContract ? 38 : 54,
        resetRivalRating: true,
        resetTeamMoveCounts: true
      });
      const asianTeamNameInit = getTeamInfo(player.teamKey).name;
      recordCareerHighlight(`${asianFlag} ${player.leagueMode}（${asianTeamNameInit}）へ${player.isIkusei ? "育成" : "正式"}契約で入団（年俸${formatMoney(player.salary)}円）。`);
    }
    const asianTeamName = getTeamInfo(player.teamKey).name;
    return {
      retired: false,
      log: tryoutResult.log || `<span style="color: #0f766e; font-weight: bold; font-size: 14px;">${asianFlag} 【${player.leagueMode}${tryoutResult.isLocalAsianStay ? "トライアウト移籍" : "挑戦決定"}！】 ${asianTeamName}と契約し、来季から${player.leagueMode}の舞台で現役を続行します！（年俸${formatMoney(player.salary)}円）</span><br>`
    };
  }

  if (!tryoutResult || !tryoutResult.newTeam || !teamsData[tryoutResult.newTeam] || typeof tryoutResult.salary !== "number") {
    if (tryoutResult && tryoutResult.transferred === false && !tryoutResult.retired && !tryoutResult.enteredJpIndie) {
      player.isRetired = true;
      return {
        retired: true,
        log: (tryoutResult && tryoutResult.log) ? tryoutResult.log : `<span style="color:#744210; font-weight:bold;">🎤 移籍先が決まらず現役引退となりました。</span><br>`
      };
    }
    return {
      retired: Boolean(tryoutResult && tryoutResult.retired),
      log: (tryoutResult && tryoutResult.log) ? tryoutResult.log : ""
    };
  }

  const retYearsTry = (!tryoutResult.isIkuseiContract && (tryoutResult.years || 1) >= 2) ? tryoutResult.years : 1;
  applyNpbSigningState(player, {
    teamKey: tryoutResult.newTeam,
    salary: tryoutResult.salary,
    contractYears: retYearsTry,
    isIkusei: Boolean(tryoutResult.isIkuseiContract),
    ikuseiType: tryoutResult.isIkuseiContract ? "TRANSFER" : "NONE",
    isSameTeam: false,
    isPromotion: !tryoutResult.isIkuseiContract && Boolean(player.isIkusei),
    managerTrust: tryoutResult.isIkuseiContract ? 35 : 50,
    resetSeasonStats: !tryoutResult.isIkuseiContract
  });
  const newTeamName = getTeamInfo(player.teamKey).name;
  const yrTagTry = (!tryoutResult.isIkuseiContract && retYearsTry >= 2) ? `${retYearsTry}年・` : "";
  const contractTag = tryoutResult.isIkuseiContract ? `育成契約・年俸${formatMoney(tryoutResult.salary)}円` : `支配下契約・${yrTagTry}年俸${formatMoney(tryoutResult.salary)}円`;
  if (tryoutResult.fromIndieReturn) {
    const srcLabel = tryoutResult.returnSourceLabel || "独立リーグ";
    recordCareerHighlight(`🔥 ${srcLabel}（${tryoutResult.indieTeamName || srcLabel}）での活躍を経て${newTeamName}でNPB復帰（${contractTag}）。`);
    return {
      retired: false,
      log: `<span style="color: #dd6b20; font-weight: bold; font-size: 14px;">🔥 【${srcLabel}経由・NPB復帰！】 ${srcLabel}（${tryoutResult.indieTeamName || srcLabel}）での活躍が認められ、${newTeamName}と契約してNPBへ返り咲きました！（${contractTag}）</span><br>`
    };
  }
  const prefix = isFreeAgentMarket
    ? `${oldTeamName}を自由契約となりましたが`
    : (fromIkuseiAutoFa ? `${oldTeamName}から育成規約による自由契約となりましたが` : `${oldTeamName}を戦力外となりましたが`);
  const tryHlText = fromIkuseiAutoFa
    ? `🔥 育成規約による自由契約→${newTeamName}と契約（${tryoutResult.isIkuseiContract ? "育成移籍" : "支配下契約"}・年俸${formatMoney(tryoutResult.salary)}円）。`
    : `🔥 選手会主催 合同トライアウト／球団個別テスト合格で${newTeamName}へ入団（${contractTag}）。`;
  recordCareerHighlight(tryHlText);
  return {
    retired: false,
    log: `<span style="color: #dd6b20; font-weight: bold; font-size: 14px;">🔥 選手会主催 合同トライアウト／球団個別テスト合格！ ${prefix}、${newTeamName}に拾われ現役続行です！（${contractTag}）</span><br>`
  };
}

async function handleTryout(reason = "SENRYOKUGAI", skipConfirm = false, cutReasonText = "", cutPhaseInfo = null, preRolledFarmOffers = null, npbReleaseRates = null, flowFlags = {}) {
  let hadNpbRegOffer = Boolean(flowFlags && flowFlags.hadNpbRegOffer);
  const reasonLine = cutReasonText || buildSenryokugaiReasonText(player);
  if ((player.age || 0) >= 28 && (!player.senryokugaiAge || player.senryokugaiAge < 28)) {
    player.senryokugaiAge = player.age;
    player._titlesBeforeSenryokugai = player.totalTitles || 0;
  }
  if (player.leagueMode === "MLB") {
    const hcMlbCut = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const originLgMlbCut = typeof getOriginLeagueMode === "function" ? getOriginLeagueMode(player) : "NPB";
    const targetAsianLgCut = hcMlbCut === "KR" ? "KBO" : (hcMlbCut === "TW" ? "CPBL" : (hcMlbCut === "US" ? (originLgMlbCut !== "MLB" ? originLgMlbCut : "NPB") : "NPB"));
    const asianCtxCut = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, targetAsianLgCut) : null;
    const mlbCtxCut = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "MLB") : null;
    const homeRetActionLabel = hcMlbCut === "US" && originLgMlbCut === "MLB"
      ? "🌏 NPB・KBO・CPBL（アジア球界）への助っ人移籍を探す"
      : (asianCtxCut ? asianCtxCut.searchBtnLabel : "🇯🇵 日本球界（NPB）への復帰を探す");
    const homeRetPromptText = hcMlbCut === "KR"
      ? "母国・韓国球界（KBO）への復帰オファーを探しますか？"
      : (hcMlbCut === "TW"
        ? "母国・台湾球界（CPBL）への復帰オファーを探しますか？"
        : (hcMlbCut === "US"
          ? (originLgMlbCut !== "MLB" ? `元所属リーグ（${originLgMlbCut}）等への復帰オファーを探しますか？` : "アジア球界（NPB・KBO・CPBL）への助っ人移籍オファーを探しますか？")
          : (asianCtxCut && asianCtxCut.hasPlayedTarget ? "母国・日本球界（NPB）への復帰オファーを探しますか？" : "母国・日本球界（NPB）への入団ルートを探しますか？")));
    const mlbSearchBtnLabel = (mlbCtxCut && mlbCtxCut.isHomeTarget)
      ? "🗽 母国MLB他球団のマイナー契約オファーを探す"
      : "🗽 MLB他球団のマイナー契約オファーを探す";
    if (player.mlbRosterStatus === "MINORS") {
      const minorBoardGroups = [];
      const minorBoardBottom = [];

      const mlbMinorPrev = await startMLBChallenge("MLB マイナーFA", null, [], { previewOnly: true, allowStay: false, isReleased: true });
      if (mlbMinorPrev && mlbMinorPrev.offerCount > 0 && Array.isArray(mlbMinorPrev.offerChoices) && mlbMinorPrev.offerChoices.length > 0) {
        const topMinorSal = Math.max(...mlbMinorPrev.offers.map(o => o.annualSalary || 0));
        const mlbTagM = (mlbCtxCut && mlbCtxCut.isHomeTarget) ? "母国・MLB" : "MLB";
        minorBoardGroups.push({
          id: "MLB_MINOR_FA",
          summaryLabel: `🗽 【${mlbTagM}】他球団マイナー契約オファー（${mlbMinorPrev.offers.length}球団｜最高: 年俸${formatMoney(topMinorSal)}円）`,
          detailTitle: mlbMinorPrev.modalTitle || "🗽 MLB他球団マイナー契約オファー",
          detailText: `${mlbMinorPrev.offerIntro || "MLB他球団からマイナー契約オファーが届いています。"}\n条件を確認し、他リーグと比較したい場合は統合ボードへ戻れます。`,
          offers: mlbMinorPrev.offerChoices.map(c => ({
            label: c.label,
            value: { kind: "MLB_DIRECT", mlbOffer: c.value }
          }))
        });
      }

      if ((hcMlbCut === "US" || (typeof isLatamHomeCountry === "function" && isLatamHomeCountry(player))) && typeof evaluateAsianImportOffersForMlbPlayer === "function") {
        const asiaPrevUs = evaluateAsianImportOffersForMlbPlayer(player);
        const asiaByLg = { NPB: asiaPrevUs.npbOffers, KBO: asiaPrevUs.kboOffers, CPBL: asiaPrevUs.cpblOffers };
        const hasAsiaOriginM = originLgMlbCut === "NPB" || originLgMlbCut === "KBO" || originLgMlbCut === "CPBL";
        const lgOrderM = hasAsiaOriginM
          ? [originLgMlbCut, ...["NPB", "KBO", "CPBL"].filter(l => l !== originLgMlbCut)]
          : ["NPB", "KBO", "CPBL"];
        lgOrderM.forEach(lgCode => {
          const list = asiaByLg[lgCode] || [];
          if (list.length === 0) return;
          const fg = lgCode === "NPB" ? "🇯🇵" : (lgCode === "KBO" ? "🇰🇷" : "🇹🇼");
          const topSalA = Math.max(...list.map(o => o.salary || 0));
          const roleLblA = (hasAsiaOriginM && lgCode === originLgMlbCut) ? "元所属復帰" : "助っ人";
          minorBoardGroups.push({
            id: `ASIA_${lgCode}`,
            summaryLabel: `${fg} 【${roleLblA}】${lgCode}オファー（${list.length}球団｜最高: 年俸${formatMoney(topSalA)}円）`,
            detailTitle: `${fg} ${lgCode} 獲得オファー一覧（${list.length}球団）`,
            detailText: `${lgCode}球団から届いている獲得オファーです。`,
            offers: list.map(o => {
              const slotTxt = o.isIkusei ? "外国人枠・育成契約" : (o.league === "KBO" && o.kboSlotType === "ASIA_QUARTER" ? "アジアクォーター枠" : "外国人枠");
              const yrsTry = o.years || 1;
              const yrTxtTry = yrsTry === 1 ? "単年" : `${yrsTry}年`;
              const totTxtTry = yrsTry >= 2 ? `（総額${formatMoney(o.salary * yrsTry)}円）` : "";
              const formerTagTry = (o.league === "NPB" && o.isExceptionalReacquire)
                ? "【異例の再獲得打診】"
                : ((o.league === "NPB" && o.isFormerTeam) ? "【古巣】" : "");
              const valLblTry = typeof getOfferValuationLabel === "function"
                ? ` / ${getOfferValuationLabel(o.salary, player.salary || 0, o.league)}`
                : "";
              const tryDispA = typeof formatOfferTeamName === "function" ? formatOfferTeamName(o.teamKey, o.league, o.name) : `${o.league}・${o.name}`;
              return {
                label: `${fg} ${formerTagTry}${tryDispA}（${slotTxt} / ${yrTxtTry} 年俸${formatMoney(o.salary)}円${totTxtTry}${valLblTry}）`,
                value: { kind: "ASIA_IMPORT", offer: o }
              };
            })
          });
        });
      } else {
        minorBoardGroups.push({
          id: "HOME_ASIA_RET",
          offers: [{ label: homeRetActionLabel, value: "asia" }]
        });
      }

      if (hcMlbCut === "US") {
        minorBoardBottom.push({ label: "🇺🇸 米独立リーグ（アトランティックL等）で再起を図る", value: "us_indie" });
      }
      if (!player.wlPlayedThisOffseason) {
        minorBoardBottom.push({ label: "❄️ ウインターリーグ（ドミニカ／メキシコ冬季等）でアピールする", value: "wl" });
      }
      if (!(hcMlbCut === "KR" && player.militaryStatus === "PENDING")) {
        minorBoardBottom.push({ label: "🇲🇽 メキシカンリーグ（LMB）へ移籍する", value: "lmb" });
      }
      minorBoardBottom.push(...getSecondCareerModalChoices(player).choices);

      const noMlbNote = (mlbMinorPrev && mlbMinorPrev.offerCount === 0)
        ? "\n※MLB他球団からのマイナー契約オファーは届きませんでした。"
        : "";
      const minorCutChoice = await openUnifiedOfferBoard({
        title: "✂️ 【統合オファーボード】MLBマイナー契約解除（リリース）",
        text: `165人保有上限および来季編成に伴い、現球団傘下から自由契約（ノンテンダー・リリース）を通告されました。\n\n【通告理由】\n${reasonLine}${noMlbNote}\n\n届いているオファーや移籍・再起ルートを比較して選択してください。`,
        groups: minorBoardGroups,
        directActionsBottom: minorBoardBottom
      });
      if (minorCutChoice && typeof minorCutChoice === "object" && minorCutChoice.kind === "MLB_DIRECT") {
        const res = await startMLBChallenge("MLB マイナーFA", null, [], { prebuiltChosen: minorCutChoice.mlbOffer, allowStay: false, isReleased: true });
        if (res && res.moved) {
          return { retired: false, mlbReturned: true, log: res.log };
        }
      }
      if (minorCutChoice && typeof minorCutChoice === "object" && minorCutChoice.kind === "ASIA_IMPORT") {
        const impLog = applyAsianImportContract(minorCutChoice.offer);
        return { retired: false, mlbReturned: true, log: impLog };
      }
      if (minorCutChoice === "us_indie") {
        await simulateUsIndieLeague(player.age || 25, "MLBマイナー→米独立L");
        return { retired: Boolean(player.isRetired), mlbReturned: true, log: `<span style="color:#2b6cb0; font-weight:bold;">🇺🇸 米独立リーグへ挑戦しました。</span><br>` };
      }
      if (minorCutChoice === "wl") {
        return await simulateWinterLeagueAppeal(player);
      }
      if (minorCutChoice === "lmb") {
        return await simulateMexicanLeague(player.age || 25);
      }
      if (typeof minorCutChoice === "string" && minorCutChoice.startsWith("SEC_CAREER:")) {
        const scMinor = applySecondCareerSelection(player, minorCutChoice, "MLBマイナー戦力外");
        return {
          retired: true,
          mlbDfaRetire: true,
          secondCareerChosen: true,
          log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">✂️ MLBマイナーから契約解除（リリース）となり、現役引退・${scMinor}への転身を決断しました。</span><br>`
        };
      }
      if (minorCutChoice === "asia") {
        const npbLog = await returnToNPBFromMLB(true, {
          sourceLeague: (player.leagueMode === "KBO" || player.leagueMode === "CPBL") ? player.leagueMode : "MLB"
        });
        if (player.isRetired) {
          return { retired: true, mlbReturned: true, log: npbLog };
        }
        return { retired: false, mlbReturned: true, log: npbLog };
      }
      return {
        retired: true,
        mlbDfaRetire: true,
        log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">✂️ MLBマイナーから契約解除（リリース）となり、現役引退を決断しました。</span><br>`
      };
    }
    const goNpb = await showConfirmModal(
      "🚨 MLB 戦力外（DFA）",
      `MLB球団から来季の構想外（DFA・戦力外）を言い渡されました。\n\n【通告理由】\n${reasonLine}\n\n${homeRetPromptText}`,
      homeRetActionLabel,
      "⚾ その場で現役引退を決断する"
    );
    if (!goNpb) {
      return {
        retired: true,
        mlbDfaRetire: true,
        log: `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🚨 MLB球団から戦力外（DFA）通告を受け、そのまま現役引退を決断しました。</span><br>`
      };
    }
    const npbLog = await returnToNPBFromMLB(true, {
      sourceLeague: (player.leagueMode === "KBO" || player.leagueMode === "CPBL") ? player.leagueMode : "MLB"
    });
    if (player.isRetired) {
      return { retired: true, mlbReturned: true, log: npbLog };
    }
    return { retired: false, mlbReturned: true, log: npbLog };
  }

  const isAsianMode = player.leagueMode === "KBO" || player.leagueMode === "CPBL";
  const isFreeAgentCut = reason === "FREE_AGENT_BY_CUT" || reason === "FREE_AGENT_BY_IKUSEI_REJECT" || reason === "FREE_AGENT_BY_RECOMMEND" || reason === "ASIAN_RELEASE";
  const isIkuseiRelease = Boolean(player.isIkusei) && !isFreeAgentCut;
  let tryoutTitle = isAsianMode ? `🚨 【${player.leagueMode}】自由契約・移籍先テスト` : (isFreeAgentCut ? "🔥 選手会主催 合同トライアウト／球団個別テスト" : (isIkuseiRelease ? "🚨 育成契約満了・戦力外通告" : "🚨 戦力外通告"));
  let tryoutBody = isAsianMode
    ? `${player.leagueMode}球団との契約が終了（保留権放棄・自由契約）となりました。\n\n【通告理由】\n${reasonLine}\n\nNPB球団や海外他リーグへの移籍テスト・オファー探索を行いますか？`
    : (isFreeAgentCut
      ? "自由契約となった現在、獲得オファーは届いていません。\n\n選手会主催 合同トライアウト／球団個別テストを受験して他球団・海外のオファーを探しますか？"
      : (isIkuseiRelease
        ? `育成契約期間内に支配下選手登録へ昇格できず、球団から来季の育成再契約を見送る（戦力外）旨を通告されました。\n\n【戦力外の主な理由】\n${reasonLine}\n\n選手会主催 合同トライアウト／球団個別テストを受験して他球団を探しますか？`
        : `球団から来季の契約を結ばない旨を伝えられました。\n\n【戦力外の主な理由】\n${reasonLine}\n\n選手会主催 合同トライアウト／球団個別テストを受験して他球団を探しますか？`));
  if (!isAsianMode && !isFreeAgentCut && cutPhaseInfo) {
    if (cutPhaseInfo.testedAutumnCampFailed) {
      tryoutTitle = "🔥 選手会主催 合同トライアウト／球団個別テスト受験判断";
      tryoutBody = "秋季キャンプ個別入団テストは惜しくも不合格となりましたが、現役続行を懸けた11月の選手会主催 合同トライアウト／球団個別テストが控えています。\n\n選手会主催 合同トライアウト／球団個別テストを受験して他球団へアピールしますか？";
    } else if (cutPhaseInfo.declinedCampPass || cutPhaseInfo.campOfferDeclined) {
      tryoutTitle = "🔥 選手会主催 合同トライアウト／球団個別テスト受験判断";
      tryoutBody = "他球団の秋季キャンプ個別入団テストを見送り、11月の選手会主催 合同トライアウト／球団個別テストに臨みます。\n\n選手会主催 合同トライアウト／球団個別テストを受験して他球団を探しますか？";
    } else {
      tryoutTitle = `🚨 ${cutPhaseInfo.waveLabel}`;
      const extraNoteTry = cutPhaseInfo.extraReason ? `\n（編成背景：${cutPhaseInfo.extraReason}）` : "";
      tryoutBody = `${cutPhaseInfo.leadText}\n\n【戦力外の主な理由】\n${reasonLine}${extraNoteTry}\n\n11月の選手会主催 合同トライアウト／球団個別テストを受験して他球団を探しますか？`;
    }
  }
  const isIkAutoNonRenewalTry = Boolean(!isAsianMode && (isIkuseiRelease || (cutPhaseInfo && /再契約見送り/.test(cutPhaseInfo.waveLabel || ""))));
  const tryoutModalOpts = isIkAutoNonRenewalTry
    ? {
        phaseLabel: "育成契約満了・構想外",
        phaseIcon: "🚨",
        tone: "danger",
        summaryItems: [
          { label: "球団判定", value: "再契約見送り（実質戦力外）", tone: "warning" },
          { label: "契約区分", value: "育成自由契約（保留者名簿外）", tone: "warning" },
          { label: "現行年俸", value: `${formatMoney(player.salary || 0)}円` }
        ],
        okChoiceOpts: {
          tone: "special",
          badges: [
            { text: "現役続行挑戦", cls: "badge-special" },
            { text: "他球団テスト", cls: "badge-positive" }
          ]
        },
        cancelChoiceOpts: {
          tone: "exit",
          badges: [{ text: "現役引退", cls: "badge-danger" }]
        }
      }
    : null;
  const confirmTryout = skipConfirm ? true : await showConfirmModal(
    tryoutTitle,
    tryoutBody,
    isAsianMode ? "🔥 移籍先テスト・オファーを探す" : (isFreeAgentCut ? "🔥 選手会主催 合同トライアウト／球団個別テスト・海外オファーを探す" : "🔥 選手会主催 合同トライアウト／球団個別テストを受験する"),
    "現役引退を決断する",
    tryoutModalOpts
  );
  if (!confirmTryout) return { retired: true };

  const keys = getStatKeys(player.isPitcher);
  const avgStat = Math.floor(keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length);
  const maxStat = Math.max(...keys.map(k => player.stats[k] || 0));
  const hasCareer = ((player.career1?.g || 0) >= 150 || (player.career1?.ipOuts || 0) >= 300 || (player.totalTitles || 0) > 0);
  const eligTry = typeof getPlayerEligibility === "function" ? getPlayerEligibility(player) : null;
  const blockedDirectNpbByDraftRule = isAsianMode && eligTry && eligTry.homeLeague === "NPB" && eligTry.mustEnterHomeDraft;

  let tryoutPassed = false;
  let forceIkuseiByNpbRates = null;
  if (!isAsianMode && npbReleaseRates) {
    const pRegTry = npbReleaseRates.remRegProb || 0;
    const pIkTry = npbReleaseRates.remIkProb || 0;
    const combinedTryProb = Math.min(0.75, pRegTry + pIkTry);
    tryoutPassed = !blockedDirectNpbByDraftRule && Math.random() < combinedTryProb;
    if (tryoutPassed) {
      const regRatioTry = pRegTry / Math.max(0.0001, pRegTry + pIkTry);
      forceIkuseiByNpbRates = !isNpbIkuseiForbiddenByMlbPedigree(player) && (Math.random() >= regRatioTry);
    }
  } else {
    let passProb = 4 + (avgStat - 44) * 0.6 + (28 - player.age) * 0.4;
    if (maxStat >= 70) passProb += 3;
    if (hasCareer) passProb += 3;
    if (player.isPitcher) passProb += 2;
    if (player.age >= 34) passProb -= (player.age - 33) * 1.5;
    passProb = Math.max(2, Math.min(15, Math.round(passProb)));
    const hasThin1stTry = (player.career1?.g || 0) < 80 && (player.career1?.ipOuts || 0) < 120 && (player.totalTitles || 0) === 0;
    if ((player.age || 25) >= 26 && (player.age || 25) <= 29 && avgStat < 54 && hasThin1stTry) {
      passProb = Math.max(1, Math.round(passProb * 0.70));
    }
    tryoutPassed = !blockedDirectNpbByDraftRule && Math.random() * 100 < passProb;
  }
  let declinedTryoutPass = false;
  if (tryoutPassed) {
    const isLocalAsianTryout = isAsianMode && typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(player, player.leagueMode);
    const tryoutPoolObj = isLocalAsianTryout ? (player.leagueMode === "KBO" ? kboTeamsData : cpblTeamsData) : teamsData;
    const availAllTry = Object.keys(tryoutPoolObj).filter(t => String(t) !== String(player.teamKey));
    const availUnrelTry = !isLocalAsianTryout
      ? availAllTry.filter(t => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, t))
      : availAllTry;
    const availableTeams = availUnrelTry.length > 0 ? availUnrelTry : availAllTry;
    const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
    const newTeamName = tryoutPoolObj[newTeamKey].name;
    const newTeamDisp = typeof formatOfferTeamName === "function"
      ? formatOfferTeamName(newTeamKey, isLocalAsianTryout ? player.leagueMode : "NPB", newTeamName)
      : newTeamName;

    const wasIkusei = Boolean(player.isIkusei);
    // 育成出身や能力控えめの選手は「育成契約（300〜450万）」、実績組は「支配下契約（500〜2500万）」
    const isIkuseiContract = forceIkuseiByNpbRates !== null
      ? forceIkuseiByNpbRates
      : (!isNpbIkuseiForbiddenByMlbPedigree(player) && (wasIkusei ? (avgStat < 53) : (avgStat < 47 || (avgStat < 51 && Math.random() < 0.55))));
    if (!isLocalAsianTryout && !isIkuseiContract) {
      hadNpbRegOffer = true;
    }

    let offeredSalary = 500;
    if (isIkuseiContract) {
      const rawIk = 280 + Math.max(0, avgStat - 35) * 8 + Math.floor(Math.random() * 60);
      offeredSalary = Math.max(300, Math.min(450, Math.round(rawIk / 50) * 50));
    } else if (wasIkusei) {
      const rawPromo = 450 + Math.max(0, avgStat - 50) * 25 + Math.floor(Math.random() * 100);
      offeredSalary = Math.max(450, Math.min(700, Math.round(rawPromo / 50) * 50));
    } else {
      const prevSalFactor = Math.min(1400, Math.round((player.salary || 800) * 0.28));
      const abilityFactor = Math.max(0, avgStat - 40) * 45;
      const titleFactor = Math.min(400, (player.totalTitles || 0) * 100);
      const rawSal = (450 + prevSalFactor * 0.45 + abilityFactor + titleFactor) * (0.85 + Math.random() * 0.30);
      const unit = rawSal < 1000 ? 50 : 100;
      offeredSalary = Math.max(500, Math.min(2500, Math.round(rawSal / unit) * unit));
    }

    const contractKindLabel = isIkuseiContract ? "育成選手契約" : "支配下選手契約";
    const acceptTryoutOffer = await showConfirmModal(
      "🎉 選手会主催 合同トライアウト／球団個別テスト合格・獲得オファー！",
      `選手会主催 合同トライアウト／球団個別テストでのアピールが実り、【${newTeamDisp}】から獲得オファーが届きました！\n（${contractKindLabel} / 年俸 ${formatMoney(offeredSalary)}円）\n\nこのオファーを受諾して入団しますか？`,
      `✍️ ${newTeamDisp}へ入団する`,
      "🔥 辞退して海外・独立L・引退を検討する"
    );
    if (acceptTryoutOffer) {
      return {
        retired: false,
        salary: offeredSalary,
        newTeam: newTeamKey,
        isIkuseiContract,
        leagueMode: isLocalAsianTryout ? player.leagueMode : "NPB",
        isLocalAsianStay: isLocalAsianTryout
      };
    }
    declinedTryoutPass = true;
  }
  if (declinedTryoutPass || !tryoutPassed) {
    const curAgeT = player.age || 25;
    const releaseRatesT = (!isAsianMode && (npbReleaseRates || typeof computeNpbSenryokugaiOfferRates === "function"))
      ? (npbReleaseRates || computeNpbSenryokugaiOfferRates(player, { reason }))
      : null;
    const farmExpRouteTry = isAsianMode ? "INDIE_OR_OVERSEAS_RETURN" : "SENRYOKUGAI";
    // NPB支配下オファーが出た場合は NPB_FARM_EXP の重複オファーを抑止する
    const farmExpOffersTry = hadNpbRegOffer
      ? []
      : (Array.isArray(preRolledFarmOffers)
        ? preRolledFarmOffers
        : (typeof rollNpbFarmExpOffers === "function"
          ? rollNpbFarmExpOffers(player, { route: farmExpRouteTry, age: curAgeT, releaseRates: releaseRatesT, suppressByNpbRegOffer: hadNpbRegOffer })
          : []));
    const sT = player.stats || {};
    const keysT = getStatKeys(player.isPitcher);
    const avgStatT = keysT.reduce((acc, k) => acc + (sT[k] || 0), 0) / keysT.length;
    const hasCareerExpT = ((player.career1?.g || 0) >= 80 || (player.career1?.ipOuts || 0) >= 150);
    const maxStatT = Math.max(...keysT.map(k => sT[k] || 0));
    const hcTry = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const uEvalT = evaluateUnifiedMarketOffers(player, {});
    const scoutTxtT = formatCompactScoutReason(getPlayerScoutReason(player));
    const denyReasonLines = [];
    if (!isAsianMode) {
      denyReasonLines.push(`❌ NPB他球団からの獲得オファーなし（理由：${uEvalT.npbLocalReg.reason}）`);
    } else {
      denyReasonLines.push(`❌ ${player.leagueMode}・NPB球団からの獲得オファーなし`);
    }

    if (curAgeT <= 36 || (isFreeAgentCut && curAgeT <= 39)) {
      const nextChoices = [];
      const farmOfferChoices = [];
      const overseasOfferNames = [];
      let corpOfferName = "";
      let indieDeniedByTest = false;
      farmExpOffersTry.forEach(fo => {
        farmOfferChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "NPB_FARM_EXP_OFFER", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: true }));
      });
      if (curAgeT <= 34) {
        if (!isAsianMode && hcTry === "JP" && releaseRatesT) {
          const jpIndieProbT = releaseRatesT.jpIndieOfferProb || 0;
          if (jpIndieProbT > 0 && Math.random() < jpIndieProbT) {
            nextChoices.push({ label: "🔥 【オファー有】日本・独立リーグへ入団（国内スカウト注目・68試合制）", value: "indie" });
          } else {
            indieDeniedByTest = true;
          }
        } else if (hcTry === "JP" && curAgeT <= 33) {
          const asianToIndieProb = 0.18 + (avgStatT >= 52 ? 0.08 : 0);
          if (Math.random() < asianToIndieProb) {
            nextChoices.push({ label: "🔥 【オファー有】日本・独立リーグへ入団（国内スカウト注目・68試合制）", value: "indie" });
          } else {
            indieDeniedByTest = true;
          }
        } else if (curAgeT <= 33) {
          const jpIndieOfferProb = 0.14 + (avgStatT >= 52 ? 0.06 : 0);
          if (!(hcTry === "KR" && player.militaryStatus === "PENDING") && Math.random() < jpIndieOfferProb) {
            overseasOfferNames.push("日本・独立リーグ");
            nextChoices.push({ label: "🔥 【オファー有】日本・独立リーグへ入団（68試合制）", value: "indie" });
          } else {
            indieDeniedByTest = true;
          }
        }
      } else if (hcTry === "JP") {
        indieDeniedByTest = true;
      }

      if ((hcTry === "JP" || player.studyAbroadLocalLeague === "NPB") && curAgeT <= 28) {
        const bgHistT = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? amateur.backgroundHistory : "";
        const isColOrCorpOrigin = bgHistT.includes("大卒") || bgHistT.includes("社会人");
        // 現実の戦力外からの社会人野球現役復帰は限定的なため（多くはセカンドキャリア側へ）、現役オファー率を適正化
        let corpOfferProb = isColOrCorpOrigin ? 0.24 : 0.10;
        if (releaseRatesT && releaseRatesT.tier === "A") corpOfferProb *= 0.50;
        if (Math.random() < corpOfferProb) {
          const offeredCorpTier = isColOrCorpOrigin
            ? (avgStatT >= 50 || hasCareerExpT ? "MEIMON" : "CHUKEN")
            : (avgStatT >= 48 ? "CHUKEN" : "CLUB");
          const corpLabelDisp = offeredCorpTier === "MEIMON" ? "大手企業・名門" : (offeredCorpTier === "CHUKEN" ? "企業チーム" : "クラブチーム");
          corpOfferName = `社会人(${corpLabelDisp})`;
          nextChoices.push({ label: `🤝 【オファー有】日本・社会人野球（${corpLabelDisp}）へ復帰・転身（安定＋NPB再挑戦可）`, value: `CORP_${offeredCorpTier}` });
        }
      }
      if (hcTry === "KR" && curAgeT <= 32 && ((isAsianMode && player.leagueMode === "KBO") || Math.random() < 0.45)) {
        if (!(isAsianMode && player.leagueMode === "KBO")) overseasOfferNames.push("京畿道独立L");
        nextChoices.push({ label: "🔥 【進路】韓国・京畿道独立リーグへ進む（KBOドラフト再挑戦）", value: "KR_INDIE" });
      }
      if (hcTry === "TW" && curAgeT <= 32 && ((isAsianMode && player.leagueMode === "CPBL") || Math.random() < 0.45)) {
        if (!(isAsianMode && player.leagueMode === "CPBL")) overseasOfferNames.push("台湾社会人(城市隊)");
        nextChoices.push({ label: "🏙️ 【進路】台湾社会人（城市隊）へ進む（CPBL再挑戦）", value: "TW_CORP" });
      }

      const offerOnlyChoices = [];
      // 自由契約・アジア帰国ルート時のみ追加育成オファーを抽選（SENRYOKUGAIはすでにrates側で消化済み）
      const hasThin1stVet = (player.career1?.g || 0) < 80 && (player.career1?.ipOuts || 0) < 120 && (player.totalTitles || 0) === 0;
      const vetIkProb = curAgeT >= 30
        ? (avgStatT >= 54 && (hasCareerExpT || (player.totalTitles || 0) > 0) ? 0.04 : 0.01)
        : ((curAgeT <= 29 && avgStatT < 54 && hasThin1stVet) ? 0.08 : 0.12);
      if (isAsianMode && hcTry === "JP" && curAgeT >= 27 && uEvalT.npbIkusei.eligible && !isNpbIkuseiForbiddenByMlbPedigree(player) && Math.random() < vetIkProb) {
        const ikPool = Object.keys(teamsData).filter(t => t !== player.teamKey);
        const ikTeamKey = ikPool[Math.floor(Math.random() * ikPool.length)];
        const ikTeamName = teamsData[ikTeamKey]?.name || "他球団";
        offerOnlyChoices.push({
          label: `${ikTeamName}（育成・単年 年俸350万円）\n💬「${scoutTxtT}」`,
          value: `NPB_IKUSEI_VET:${ikTeamKey}`
        });
      }

      const prebuiltAsianOffersT = {};
      let lmbOfferedT = false;
      if (!isAsianMode && releaseRatesT) {
        // NPB戦力外・自由契約後：5区分に基づく厳密な海外プロ（KBOアジア枠 / CPBL洋將枠 / LMB）確率抽選
        // ※1軍実績が薄くOVR 54未満の選手には KBO・CPBL オファーは完全0%
        const allowAsianQuotaT = releaseRatesT.hasRecent1stExp || releaseRatesT.ovr >= 54;
        if (allowAsianQuotaT && curAgeT <= 36 && hcTry !== "KR" && !(hcTry === "KR" && player.militaryStatus === "PENDING")) {
          if (Math.random() < (releaseRatesT.kboOfferProb || 0)) {
            const kboPrevTry = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
            if (kboPrevTry) {
              prebuiltAsianOffersT.KBO_ASIA = kboPrevTry;
              overseasOfferNames.push(`KBO(${kboPrevTry.shortSlot})`);
              offerOnlyChoices.push({
                label: `🇰🇷 【オファー有】${kboPrevTry.displayTeamName || `KBO・${kboPrevTry.teamName}`}（${kboPrevTry.shortSlot} / 144試合 / 単年 年俸${formatMoney(kboPrevTry.salary)}円）\n💬「${scoutTxtT}」`,
                teamKey: kboPrevTry.teamKey,
                teamName: kboPrevTry.teamName,
                leagueMode: "KBO",
                value: "KBO_ASIA"
              });
            }
          }
        }
        if (allowAsianQuotaT && curAgeT <= 36 && hcTry !== "TW" && !(hcTry === "KR" && player.militaryStatus === "PENDING")) {
          if (Math.random() < (releaseRatesT.cpblOfferProb || 0)) {
            const cpblPrevTry = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("CPBL") : null;
            if (cpblPrevTry) {
              prebuiltAsianOffersT.CPBL = cpblPrevTry;
              overseasOfferNames.push(`CPBL(${cpblPrevTry.shortSlot})`);
              offerOnlyChoices.push({
                label: `🇹🇼 【オファー有】${cpblPrevTry.displayTeamName || `CPBL・${cpblPrevTry.teamName}`}（${cpblPrevTry.shortSlot} / 120試合 / 単年 年俸${formatMoney(cpblPrevTry.salary)}円）\n💬「${scoutTxtT}」`,
                teamKey: cpblPrevTry.teamKey,
                teamName: cpblPrevTry.teamName,
                leagueMode: "CPBL",
                value: "CPBL"
              });
            }
          }
        }
        if (!(hcTry === "KR" && player.militaryStatus === "PENDING") && curAgeT <= 37 && Math.random() < (releaseRatesT.lmbOfferProb || 0)) {
          lmbOfferedT = true;
          overseasOfferNames.push("メキシカンリーグ(LMB)");
          offerOnlyChoices.push({
            label: `🇲🇽 【オファー有】メキシカンリーグ（LMB）へ移籍する\n💬「実戦経験を評価し獲得オファー」`,
            value: "MEXICO_LMB"
          });
        }
      } else {
        // アジアリーグ等からの帰国・テストルート
        const hasClearNpb1stT = hasCareerExpT || (player.totalTitles || 0) > 0;
        const meetsAsianLineT = avgStatT >= 56 || hasClearNpb1stT;
        const unprovenAsianDecayT = (curAgeT >= 26 && curAgeT <= 29 && !hasClearNpb1stT) ? 0.35 : 1.0;
        const isVeteranAsianOk = curAgeT < 37 || (hasCareerExpT && avgStatT >= 58);
        const asianAgeDecayT = curAgeT >= 37 ? 0.25 : (curAgeT >= 34 ? Math.max(0.35, 1.0 - (curAgeT - 33) * 0.22) : 1.0);
        const kboProb = meetsAsianLineT
          ? (0.08 + (avgStatT >= 56 ? 0.05 : 0) + ((player.totalTitles || 0) > 0 ? 0.03 : 0)) * asianAgeDecayT * unprovenAsianDecayT
          : 0;
        if (hcTry !== "KR" && !(hcTry === "KR" && player.militaryStatus === "PENDING") && isVeteranAsianOk && uEvalT.kboAsiaQuota.eligible && Math.random() < kboProb) {
          const kboPrevTry = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
          if (kboPrevTry) {
            prebuiltAsianOffersT.KBO_ASIA = kboPrevTry;
            overseasOfferNames.push(`KBO(${kboPrevTry.shortSlot})`);
            offerOnlyChoices.push({
              label: `🇰🇷 【オファー有】${kboPrevTry.displayTeamName || `KBO・${kboPrevTry.teamName}`}（${kboPrevTry.shortSlot} / 144試合 / 単年 年俸${formatMoney(kboPrevTry.salary)}円）\n💬「${scoutTxtT}」`,
              teamKey: kboPrevTry.teamKey,
              teamName: kboPrevTry.teamName,
              leagueMode: "KBO",
              value: "KBO_ASIA"
            });
          }
        }
        const cpblProb = meetsAsianLineT
          ? (0.10 + (avgStatT >= 52 ? 0.05 : 0) + (hasCareerExpT ? 0.03 : 0)) * asianAgeDecayT * unprovenAsianDecayT
          : 0;
        if (hcTry !== "TW" && !(hcTry === "KR" && player.militaryStatus === "PENDING") && isVeteranAsianOk && uEvalT.cpblForeign.eligible && Math.random() < cpblProb) {
          const cpblPrevTry = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("CPBL") : null;
          if (cpblPrevTry) {
            prebuiltAsianOffersT.CPBL = cpblPrevTry;
            overseasOfferNames.push(`CPBL(${cpblPrevTry.shortSlot})`);
            offerOnlyChoices.push({
              label: `🇹🇼 【オファー有】${cpblPrevTry.displayTeamName || `CPBL・${cpblPrevTry.teamName}`}（${cpblPrevTry.shortSlot} / 120試合 / 単年 年俸${formatMoney(cpblPrevTry.salary)}円）\n💬「${scoutTxtT}」`,
              teamKey: cpblPrevTry.teamKey,
              teamName: cpblPrevTry.teamName,
              leagueMode: "CPBL",
              value: "CPBL"
            });
          }
        }
        if (!(hcTry === "KR" && player.militaryStatus === "PENDING") && ((player.proYear || 0) >= 1 || player.hasPlayedMLB || avgStatT >= 50)) {
          lmbOfferedT = true;
          offerOnlyChoices.push({ label: "🇲🇽 メキシカンリーグ（LMB）へ移籍する", value: "MEXICO_LMB" });
        }
      }

      if (hcTry === "JP" && (player.leagueMode === "KBO" || player.leagueMode === "CPBL") && eligTry && eligTry.mustEnterHomeDraft) {
        offerOnlyChoices.push({
          label: `🇯🇵 【NPB 逆輸入ドラフト】ドラフト会議を受験して母国復帰を目指す\n💬「NPB未経験のためドラフト経由必須（海外実績を評価）」`,
          value: "NPB_REVERSE_DRAFT"
        });
      }
      if (hcTry === "TW" && player.leagueMode === "NPB") {
        offerOnlyChoices.push({ label: "🇹🇼 【海歸（帰国組）】CPBL季中選秀（帰国ドラフト）を受験する", value: "TW_KAIGUI" });
      }
      if (hcTry === "KR" && player.leagueMode === "NPB") {
        offerOnlyChoices.push({ label: "🇰🇷 母国・KBO帰国ドラフトを受験する", value: "KR_RETURN" });
      }
      const isUsOrMlbExpTry = hcTry === "US" || Boolean(player.hasPlayedMLB || player.leagueMode === "MLB");
      const meetsUsIndieQualTry = !(hcTry === "KR" && player.militaryStatus === "PENDING")
        && (isUsOrMlbExpTry ? (avgStatT >= 40 || maxStatT >= 60) : (releaseRatesT ? (releaseRatesT.tier === "A" || (releaseRatesT.tier === "B" && maxStatT >= 68)) : (avgStatT >= 48 || maxStatT >= 65 || (player.totalTitles || 0) > 0)));
      const usIndieProb = !meetsUsIndieQualTry
        ? 0
        : (isUsOrMlbExpTry
          ? Math.min(0.85, 0.65 + (maxStatT >= 68 ? 0.12 : 0) + (avgStatT >= 55 ? 0.08 : 0))
          : (releaseRatesT ? Math.min(0.06, 0.03 + (maxStatT >= 72 ? 0.02 : 0)) : Math.min(0.15, 0.08 + (maxStatT >= 70 ? 0.04 : 0) + (avgStatT >= 56 ? 0.03 : 0))));
      if (usIndieProb > 0 && Math.random() < usIndieProb) {
        overseasOfferNames.push("米独立リーグ");
        offerOnlyChoices.push({ label: `🇺🇸 【オファー有】米独立リーグへ挑戦（126試合・NPB＆MLB傘下3A狙い）\n💬「${scoutTxtT}」`, value: "US_INDIE" });
      }
      const mlb1AProb = isAsianMode
        ? (0.05 + (maxStatT >= 72 ? 0.04 : 0) + (curAgeT <= 26 ? 0.03 : 0))
        : (releaseRatesT && (releaseRatesT.tier === "A" || releaseRatesT.tier === "B") ? 0.02 : 0);
      if (!(hcTry === "KR" && player.militaryStatus === "PENDING") && !player.hasPlayedMLB && curAgeT <= 29 && (avgStatT >= 48 || maxStatT >= 68) && Math.random() < mlb1AProb) {
        overseasOfferNames.push("MLB傘下(1A)");
        offerOnlyChoices.push({ label: `🇺🇸 【オファー有】MLB傘下マイナー(1A)へ挑戦（年俸420万・1Aからメジャー昇格を目指す）\n💬「${scoutTxtT}」`, value: "MLB_1A" });
      }

      // 戦力外・自由契約後は2軍参入球団オファー＋独立＋海外オファーを整理
      const trimmedOffers = offerOnlyChoices.slice(0, Math.max(2, 5 - nextChoices.length));
      nextChoices.unshift(...farmOfferChoices);
      nextChoices.push(...trimmedOffers);
      // 無条件の延命選択肢を廃止：ウインターリーグもNPB戦力外時は実績・若手の限定的招待枠のみ
      const allowWlInvite = !player.wlPlayedThisOffseason && (
        isAsianMode
          ? true
          : (releaseRatesT && (releaseRatesT.tier === "A" || (releaseRatesT.tier === "B" && releaseRatesT.ovr >= 52)) && Math.random() < 0.14)
      );
      if (allowWlInvite) {
        nextChoices.push({ label: "❄️ 【招待枠】ウインターリーグ（ドミニカ／メキシコ冬季等）でアピールする", value: "WINTER_LEAGUE" });
      }

      const hasAnyContinueOffer = nextChoices.length > 0;
      if (indieDeniedByTest) {
        denyReasonLines.push("❌ 独立リーグ入団テストも合格ならず／条件合わず（獲得見送り）");
      }
      if (overseasOfferNames.length === 0) {
        const osReasonTxt = (!isAsianMode && releaseRatesT && !releaseRatesT.hasRecent1stExp && releaseRatesT.ovr < 54)
          ? "1軍実績・OVR基準（54以上）未達のため獲得見送り"
          : (uEvalT.kboAsiaQuota.eligible ? uEvalT.cpblForeign.reason : uEvalT.kboAsiaQuota.reason);
        denyReasonLines.push(`📭 海外プロ（KBO/CPBL/LMB）オファーなし（理由：${osReasonTxt}）`);
      }
      if (!isAsianMode && farmExpOffersTry.length === 0 && !hadNpbRegOffer) {
        denyReasonLines.push("📭 NPB2軍参加球団（オイシックス・ハヤテ）からの獲得打診なし");
      }

      const secChoicesModal = typeof getSecondCareerModalChoices === "function"
        ? getSecondCareerModalChoices(player).choices
        : [{ label: "⚾ 現役引退を受け入れる", value: "retire" }];

      if (hasAnyContinueOffer) {
        nextChoices.push(...secChoicesModal);
        const corpSummary = corpOfferName ? `\n🤝 国内社会人野球からは【${corpOfferName}】のオファーが届いています！` : "";
        const overseasSummary = overseasOfferNames.length > 0
          ? `\n🌏 海外リーグからは【${overseasOfferNames.join("・")}】の獲得オファーが届いています！`
          : "";
        const postChoice = await triggerEvent({
          title: declinedTryoutPass
            ? "🔥 選手会主催 合同トライアウト／球団個別テスト合格辞退：今後の進路選択"
            : (isAsianMode ? "😢 移籍テスト不調：今後の進路選択" : "😢 選手会主催 合同トライアウト／球団個別テスト不合格：今後の進路選択"),
          text: `${declinedTryoutPass ? "選手会主催 合同トライアウト／球団個別テストでの獲得オファーを辞退し、別の再起ルートやセカンドキャリアを検討します。" : denyReasonLines.join("\n")}${corpSummary}${overseasSummary}\n\n現役続行を目指すか、セカンドキャリアへ進むか選択してください。`,
          choices: nextChoices
        });
        if (postChoice && typeof postChoice === "object" && postChoice.kind === "NPB_FARM_EXP_OFFER" && typeof enterNpbFarmExpansionLeague === "function") {
          return await enterNpbFarmExpansionLeague(
            player.age || 25,
            isAsianMode ? `${player.leagueMode}退団` : "戦力外・選手会主催 合同トライアウト／球団個別テスト",
            true,
            { teamKey: postChoice.teamKey, salary: postChoice.salary, preserveCareer: true }
          );
        }
        if (postChoice && typeof postChoice === "string" && postChoice.startsWith("NPB_IKUSEI_VET:")) {
          const ikVetKey = postChoice.replace("NPB_IKUSEI_VET:", "");
          return {
            retired: false,
            salary: 350,
            newTeam: ikVetKey,
            isIkuseiContract: true,
            leagueMode: "NPB",
            isLocalAsianStay: false
          };
        }
        if (postChoice === "indie") {
          const tryoutIndieEntryRoute = player.leagueMode === "MLB"
            ? "MLB自由契約"
            : (player.leagueMode === "KBO"
              ? "KBO自由契約"
              : (player.leagueMode === "CPBL"
                ? "CPBL自由契約"
                : (player.leagueMode === "NPB_FARM_EXP"
                  ? "NPB2軍参入球団"
                  : (reason === "SENRYOKUGAI" ? "NPB戦力外" : "NPB自由契約"))));
          return await simulateIndependentLeagueForNPBReturn({ indieCountry: "JP", entryRoute: tryoutIndieEntryRoute });
        }
        if (postChoice === "WINTER_LEAGUE") {
          return await simulateWinterLeagueAppeal(player);
        }
        if (postChoice === "MEXICO_LMB") {
          return await simulateMexicanLeague(player.age || 25);
        }
        if (postChoice && typeof postChoice === "string" && postChoice.startsWith("CORP_")) {
          const corpTierPicked = postChoice.replace("CORP_", "");
          const corpRes = await simulateCorporateReturnFromPro(corpTierPicked);
          if (corpRes && corpRes.retired) {
            player.isRetired = true;
          }
          return corpRes;
        }
        if (postChoice === "KR_INDIE") {
          return await simulateIndependentLeagueForNPBReturn({ indieCountry: "KR" });
        }
        if (postChoice === "TW_CORP") {
          return await simulateIndependentLeagueForNPBReturn({ indieCountry: "TW" });
        }
        if (postChoice === "NPB_REVERSE_DRAFT") {
          const revLog = await returnViaNPBDraftFromDirectMLB(true, player.leagueMode);
          if (player.isRetired) return { retired: true, mlbReturned: true, log: revLog };
          return { retired: false, mlbReturned: true, log: revLog };
        }
        if (postChoice === "TW_KAIGUI" || postChoice === "KR_RETURN") {
          const homeRetLog = await returnToHomeAsianLeagueFromMLB(false);
          if (player.isRetired) {
            return { retired: true, mlbReturned: true, log: homeRetLog };
          }
          return {
            retired: Boolean(player.isRetired),
            alreadyApplied: true,
            log: homeRetLog,
            leagueMode: player.leagueMode,
            kboSlotType: null,
            newTeam: player.teamKey,
            salary: player.salary,
            isIkuseiContract: false
          };
        }
        if (postChoice === "KBO_ASIA" || postChoice === "CPBL") {
          return await enterAsianLeagueMode(postChoice, prebuiltAsianOffersT[postChoice] || null);
        }
        if (postChoice === "MLB_1A") {
          const mlbKeys = Object.keys(mlbTeamsData || {});
          const pickMlbKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)] || "LAD";
          const mlbName = (mlbTeamsData[pickMlbKey] && mlbTeamsData[pickMlbKey].name) || "MLB球団";
          if (player.leagueMode === "NPB" && !player.npbLastTeamKey) {
            player.npbLastTeamKey = player.teamKey;
          }
          const prevLgTryMlb = player.leagueMode;
          clearForeignLeagueTransientState("MLB");
          player.leagueMode = "MLB";
          player.hasPlayedMLB = true;
          player.mlbRosterStatus = "MINORS";
          if (typeof player.mlbMajorSeasonsCount !== "number") {
            player.mlbMajorSeasonsCount = (player.mlbServiceDays || 0) > 0
              ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
              : 0;
          }
          player.mlbMinorLevel = "1A";
          player.mlbYearsAtCurrentLevel = 1;
          player.mlbContractType = "MINOR_INVITE";
          player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, { fromLeague: prevLgTryMlb || "TRYOUT_1A", contractType: "MINOR_INVITE" });
          player.mlbYearsCount = (player.mlbYearsCount || 0) + 1;
          player.mlbMinorSeasonHistory = ["1A"];
          player.teamKey = pickMlbKey;
          player.salary = 400;
          player.mlbMajorSalary = 12000;
          player.mlbMinorSalary = 400;
          player.contractYearsLeft = 0;
          player.contractAnnualSalary = 0;
          player.isMultiYearContract = false;
          player.isIkusei = false;
          player.ikuseiType = "NONE";
          if (player.draftRank === "IKUSEI") {
            if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = "IKUSEI";
            player.wasDraftedIkusei = true;
            player.draftRank = null;
          }
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: pickMlbKey,
            leagueMode: "MLB",
            isIkusei: false,
            mlbRosterStatus: "MINORS",
            mlbContractType: "MINOR_INVITE"
          });
          player.managerTrust = 46;
          player.rivalRating = generateRivalRating(true);
          initMLBAdaptationProfile();
          recordPlayerTeamMove(false, true);
          recordCareerHighlight(`🇺🇸 戦力外後のオファーを受け、MLB ${mlbName}とマイナー契約（1Aスタート）を締結！`);
          return {
            retired: false,
            mlbReturned: true,
            log: `<span style="color:#2b6cb0; font-weight:bold; font-size:14px;">🇺🇸 【戦力外→MLB傘下1A挑戦】 ${mlbName}とマイナー契約（1Aスタート）を結び、海を渡って再起を図ります！（年俸420万円）</span><br>`
          };
        }
        if (typeof postChoice === "string" && (postChoice === "retire" || isSecondCareerChoiceValue(postChoice))) {
          const scPost = applySecondCareerSelection(player, postChoice, "戦力外・引退");
          return {
            retired: true,
            triedTryout: true,
            secondCareerChosen: Boolean(scPost),
            secondCareerLabel: scPost
          };
        }
        if (postChoice && postChoice !== "retire") {
          return await simulateOverseasSurvivalForNPBReturn(postChoice);
        }
      } else {
        // 全オファーなし（現役引退確定）時の演出とセカンドキャリア選択提示
        const scNoOffer = await triggerEvent({
          title: declinedTryoutPass ? "🎤 全オファー見送り・現役引退確定" : "😢 オファーなし（現役引退確定）",
          text: `${declinedTryoutPass ? "選手会主催 合同トライアウト／球団個別テストの合格オファーを辞退し、ほかに進める海外・独立リーグ等の受け入れ先も見つかりませんでした。" : denyReasonLines.join("\n")}\n\n現役生活お疲れ様でした。これまでの経歴を踏まえ、届いているセカンドキャリアの進路から次の道を選択してください。`,
          choices: secChoicesModal
        });
        const scLabel = applySecondCareerSelection(player, scNoOffer, "戦力外・現役引退");
        return {
          retired: true,
          triedTryout: true,
          secondCareerChosen: Boolean(scLabel),
          secondCareerLabel: scLabel
        };
      }
    } else if (farmExpOffersTry.length > 0 && typeof enterNpbFarmExpansionLeague === "function") {
      const vetFarmChoices = farmExpOffersTry.map(fo =>
        buildNpbFarmExpOfferChoice(fo, { kind: "NPB_FARM_EXP_OFFER", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: true })
      );
      const secChoicesVet = typeof getSecondCareerModalChoices === "function"
        ? getSecondCareerModalChoices(player).choices
        : [{ label: "⚾ 現役引退を受け入れる", value: "retire" }];
      vetFarmChoices.push(...secChoicesVet);
      const vetChoice = await triggerEvent({
        title: declinedTryoutPass ? "🔥 選手会主催 合同トライアウト／球団個別テスト合格辞退：NPB2軍参加球団からの打診" : "📩 テスト後：NPB2軍参加球団から獲得打診",
        text: `NPB12球団からの獲得オファーには至りませんでしたが、ベテランの経験を買われてNPB2軍参加球団からオファーが届いています。\n現役続行かセカンドキャリアへの転身を選択してください。`,
        choices: vetFarmChoices
      });
      if (vetChoice && typeof vetChoice === "object" && vetChoice.kind === "NPB_FARM_EXP_OFFER") {
        return await enterNpbFarmExpansionLeague(player.age || 25, isAsianMode ? `${player.leagueMode}退団` : "戦力外・選手会主催 合同トライアウト／球団個別テスト", true, {
          teamKey: vetChoice.teamKey,
          salary: vetChoice.salary,
          preserveCareer: true
        });
      }
      if (typeof vetChoice === "string" && (vetChoice === "retire" || isSecondCareerChoiceValue(vetChoice))) {
        const scVet = applySecondCareerSelection(player, vetChoice, "戦力外・現役引退");
        return {
          retired: true,
          triedTryout: true,
          secondCareerChosen: Boolean(scVet),
          secondCareerLabel: scVet
        };
      }
    } else {
      const secChoicesAge = typeof getSecondCareerModalChoices === "function"
        ? getSecondCareerModalChoices(player).choices
        : [{ label: "⚾ 現役引退を受け入れる", value: "retire" }];
      const scAgeChoice = await triggerEvent({
        title: declinedTryoutPass ? "🎤 進路選択・現役引退確定" : "😢 オファーなし（現役引退確定）",
        text: declinedTryoutPass
          ? "選手会主催 合同トライアウト／球団個別テストの合格オファーを辞退し、年齢面の規定により他リーグ・独立リーグへの受け入れ先はなく現役引退となりました。\n\n次のセカンドキャリアを選択してください。"
          : "選手会主催 合同トライアウト／球団個別テストを受験しましたが、他球団・海外・独立リーグからの獲得オファーは届きませんでした。\n\n現役生活お疲れ様でした。次のセカンドキャリアを選択してください。",
        choices: secChoicesAge
      });
      const scAgeLabel = applySecondCareerSelection(player, scAgeChoice, "戦力外・現役引退");
      return {
        retired: true,
        triedTryout: true,
        secondCareerChosen: Boolean(scAgeLabel),
        secondCareerLabel: scAgeLabel
      };
    }
    return { retired: true, triedTryout: true };
  }
}

/**
 * LMB / WL の再起プロオファー年俸を「tier × 平均能力 × 年齢割引 × 1軍実績有無」で算出する共通ヘルパー。
 */
function calculateReboundOfferSalary(p, targetLg, tier, ovr) {
  const age = (p && p.age) || 25;
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const minorEval = typeof evaluateRecentMinorPerfAndPedigree === "function"
    ? evaluateRecentMinorPerfAndPedigree(p)
    : { isMinorJourneyWithoutTopTier: false };
  const hasTopTierExp = !minorEval.isMinorJourneyWithoutTopTier;
  const tierMult = tier === "DOMINANT" ? 1.15 : 0.90;
  const ageDisc = age >= 38 ? 0.62 : (age >= 36 ? 0.72 : (age >= 34 ? 0.84 : 1.00));
  const hasPlayedNpb = typeof hasNpbDraftOrPlayHistory === "function"
    ? hasNpbDraftOrPlayHistory(p)
    : Boolean(p && p.hasPlayedNPB);

  if (targetLg === "NPB") {
    if (hasPlayedNpb) {
      const raw = (650 + Math.max(0, ovr - 45) * 38 + (hasTopTierExp ? 250 : 0)) * tierMult * ageDisc;
      const capMax = (!hasTopTierExp && age >= 34) ? 1100 : 1800;
      return Math.max(600, Math.min(capMax, Math.round(raw / 50) * 50));
    }
    const rawF = (1800 + Math.max(0, ovr - 48) * 140 + (hasTopTierExp ? 600 : 0)) * tierMult * ageDisc;
    const capMaxF = (!hasTopTierExp && age >= 34) ? 2400 : 4000;
    return Math.max(1500, Math.min(capMaxF, Math.round(rawF / 100) * 100));
  }

  if (targetLg === "KBO") {
    if (hc === "JP" || hc === "TW") {
      const rawAq = (1350 + Math.max(0, ovr - 48) * 60 + (hasTopTierExp ? 300 : 0)) * tierMult * ageDisc;
      return Math.max(1200, Math.min(2500, Math.round(rawAq / 100) * 100));
    }
    if (hc === "KR") {
      const rawKr = (600 + Math.max(0, ovr - 46) * 55 + (hasTopTierExp ? 300 : 0)) * tierMult * ageDisc;
      const capKr = (!hasTopTierExp && age >= 34) ? 1000 : 1500;
      return Math.max(500, Math.min(capKr, Math.round(rawKr / 50) * 50));
    }
    const rawFk = (4200 + Math.max(0, ovr - 50) * 170 + (hasTopTierExp ? 1200 : 0)) * tierMult * ageDisc;
    const capFk = (!hasTopTierExp && age >= 34) ? 5500 : 7500;
    return Math.max(4000, Math.min(capFk, Math.round(rawFk / 100) * 100));
  }

  // CPBL
  if (hc === "TW") {
    const rawTw = (420 + Math.max(0, ovr - 46) * 35 + (hasTopTierExp ? 200 : 0)) * tierMult * ageDisc;
    const capTw = (!hasTopTierExp && age >= 34) ? 700 : 1000;
    return Math.max(350, Math.min(capTw, Math.round(rawTw / 50) * 50));
  }
  const rawCp = (1700 + Math.max(0, ovr - 48) * 95 + (hasTopTierExp ? 400 : 0)) * tierMult * ageDisc;
  return Math.max(1500, Math.min(3200, Math.round(rawCp / 100) * 100));
}

/**
 * ウインターリーグ（WL：ドミニカ／メキシコ冬季等）短期アピールルート（年齢加算なし）
 */
async function simulateWinterLeagueAppeal(p = player) {
  if (!p || p.wlPlayedThisOffseason) {
    return { retired: false, transferred: false, log: "" };
  }
  p.wlPlayedThisOffseason = true;
  p.wlFatigueNextSeason = true;

  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const age = p.age || 25;
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const gamesWl = 25 + Math.floor(Math.random() * 11);

  let tier = "NORMAL";
  let wlSummary = "";
  if (p.isPitcher) {
    const rawEra = Math.max(1.30, Math.min(6.20, 4.30 - (ovr - 48) * 0.10 + (Math.random() * 1.8 - 0.9)));
    const eraWl = parseFloat(rawEra.toFixed(2));
    const ipWl = Math.max(18, Math.round(gamesWl * (Math.random() < 0.4 ? 4.2 : 1.1)));
    wlSummary = `WL ${gamesWl}試合 ${ipWl}回 防御率${eraWl.toFixed(2)}`;
    if (eraWl <= 2.50) tier = "DOMINANT";
    else if (eraWl <= 3.30) tier = "GOOD";
  } else {
    const rawOps = Math.min(1.150, Math.max(0.560, 0.710 + (ovr - 48) * 0.013 + (Math.random() * 0.20 - 0.10)));
    const opsWl = parseFloat(rawOps.toFixed(3));
    const avgWl = Math.min(0.390, Math.max(0.180, 0.240 + (opsWl - 0.700) * 0.30)).toFixed(3).replace(/^0/, "");
    const hrWl = Math.max(0, Math.round((opsWl - 0.680) * 22 + Math.random() * 3));
    wlSummary = `WL ${gamesWl}試合 打率${avgWl} ${hrWl}本 OPS ${opsWl.toFixed(3)}`;
    if (opsWl >= 0.920) tier = "DOMINANT";
    else if (opsWl >= 0.820) tier = "GOOD";
  }

  const hasPlayedNpb = typeof hasNpbDraftOrPlayHistory === "function" ? hasNpbDraftOrPlayHistory(p) : Boolean(p.hasPlayedNPB);
  const wlCtx = { eventType: "MINOR_FA", fromLeague: p.leagueMode || "NPB", month: 1 };
  const curYr = p.calendarYear || 2026;
  const relCnt = Array.isArray(p.recentReleaseYears) ? p.recentReleaseYears.filter(y => y >= curYr - 3).length : 0;
  const releaseMult = relCnt === 0 ? 1.00 : (relCnt === 1 ? 0.65 : (relCnt === 2 ? 0.28 : 0.08));
  const ageDecay = age <= 31 ? 1.00 : (age <= 33 ? 0.82 : (age <= 35 ? 0.50 : (age <= 37 ? 0.20 : 0.05)));

  const rawRates = tier === "DOMINANT"
    ? { MLB: 0.28, NPB: 0.19 + (hasPlayedNpb ? 0.15 : 0), KBO: 0.25, CPBL: 0.34 }
    : (tier === "GOOD"
      ? { MLB: 0.13, NPB: 0.09 + (hasPlayedNpb ? 0.10 : 0), KBO: 0.13, CPBL: 0.18 }
      : { MLB: 0, NPB: 0, KBO: 0, CPBL: 0 });
  const mlbCareerGWl = typeof getMlbCareerGames === "function" ? getMlbCareerGames(p) : 0;

  const wlOffers = [];
  ["MLB", "NPB", "KBO", "CPBL"].forEach(lg => {
    if (lg !== "MLB" && calculateCrossLeagueOfferChance(p, lg, wlCtx) === 0) return;
    if (lg === "MLB" && hc === "KR" && p.militaryStatus === "PENDING") return;
    let mlbGateMult = 1.0;
    if (lg === "MLB") {
      if (age >= 35 && mlbCareerGWl === 0) return;
      if (age >= 33) mlbGateMult *= (age >= 35 ? 0.15 : 0.25);
      if (ovr < 50 && mlbCareerGWl === 0) mlbGateMult *= 0.35;
    }
    const pRate = Math.min(0.90, rawRates[lg] * ageDecay * releaseMult * mlbGateMult);
    if (pRate > 0 && Math.random() < pRate) {
      if (lg === "MLB") {
        const mKeys = Object.keys(mlbTeamsData);
        const mKey = mKeys[Math.floor(Math.random() * mKeys.length)];
        wlOffers.push({
          league: "MLB",
          teamKey: mKey,
          name: mlbTeamsData[mKey].name,
          salary: 1200,
          years: 1,
          label: `🇺🇸 MLB・${mlbTeamsData[mKey].name}（マイナー招待契約 / 年俸1,200万円・昇格時1.2億円）`
        });
      } else {
        const pool = lg === "NPB" ? teamsData : (lg === "KBO" ? kboTeamsData : cpblTeamsData);
        const tKeys = Object.keys(pool);
        const tKey = tKeys[Math.floor(Math.random() * tKeys.length)];
        const sal = calculateReboundOfferSalary(p, lg, tier, ovr);
        const fg = lg === "NPB" ? "🇯🇵" : (lg === "KBO" ? "🇰🇷" : "🇹🇼");
        wlOffers.push({
          league: lg,
          teamKey: tKey,
          name: pool[tKey].name,
          salary: sal,
          years: 1,
          kboSlotType: lg === "KBO" ? ((hc === "JP" || hc === "TW") ? "ASIA_QUARTER" : (hc === "KR" ? null : "FOREIGN")) : null,
          label: `${fg} ${lg}・${pool[tKey].name}（キャンプ直前オファー / 単年 年俸${formatMoney(sal)}円）`
        });
      }
    }
  });

  recordCareerHighlight(`❄️ ウインターリーグ（WL）参戦：${wlSummary}（オファー${wlOffers.length}件）。`);

  const choices = wlOffers.map(o => ({ label: o.label, value: o }));
  if (wlOffers.length === 0) {
    if (!(hc === "KR" && p.militaryStatus === "PENDING")) {
      choices.push({ label: "🇲🇽 メキシカンリーグ（LMB）へ移籍する", value: "MEXICO" });
    }
    const wlIndieLabel = hc === "US"
      ? "🇺🇸 米独立リーグへ進む"
      : (hc === "KR"
        ? "🇰🇷 韓国・京畿道独立リーグへ進む"
        : (hc === "TW" ? "🇹🇼 台湾社会人・城市隊へ進む" : "🔥 日本独立リーグへ進む"));
    choices.push({ label: wlIndieLabel, value: "INDIE" });
    choices.push({ label: "⚾ このまま現役を引退する", value: "RETIRE" });
  } else {
    if (!(hc === "KR" && p.militaryStatus === "PENDING")) {
      choices.push({ label: "🇲🇽 オファーを見送り、メキシカンリーグ（LMB）へ進む", value: "MEXICO" });
    }
    choices.push({ label: "⚾ オファーを辞退して現役を引退する", value: "RETIRE" });
  }

  const picked = await triggerEvent({
    title: "❄️ 【ウインターリーグ（WL）短期アピール結果】",
    text: `ドミニカ・メキシコ等の冬季ウインターリーグ（WL）に参戦しました（年齢・西暦経過なし / 翌季開幕疲労ペナルティあり）。\n\n【WL成績】 ${wlSummary}\n【評価】 ${tier === "DOMINANT" ? "無双級アピール！" : (tier === "GOOD" ? "好成績アピール" : "アピール不足")}\n【翌年1〜2月キャンプ直前オファー】 ${wlOffers.length}件`,
    choices
  });

  if (picked && typeof picked === "object" && picked.teamKey) {
    if (picked.league === "MLB") {
      clearForeignLeagueTransientState("MLB");
      p.leagueMode = "MLB";
      p.hasPlayedMLB = true;
      p.teamKey = picked.teamKey;
      p.mlbRosterStatus = "MINORS";
      if (typeof p.mlbMajorSeasonsCount !== "number") {
        p.mlbMajorSeasonsCount = (p.mlbServiceDays || 0) > 0
          ? Math.max(1, Math.ceil((p.mlbServiceDays || 0) / 172))
          : 0;
      }
      p.mlbMinorLevel = "3A";
      p.mlbYearsAtCurrentLevel = 1;
      p.mlbContractType = "MINOR_INVITE";
      p.mlbYearsCount = (p.mlbYearsCount || 0) + 1;
      const wlMinorSal = typeof getMlbMinorSalaryByLevel === "function" ? getMlbMinorSalaryByLevel("3A", "MINOR_INVITE", p) : 560;
      p.salary = wlMinorSal;
      p.mlbMinorSalary = wlMinorSal;
      p.mlbMajorSalary = 12000;
      p.isIkusei = false;
      p.contractYearsLeft = 0;
      p.uniformNumber = assignRealisticUniformNumber(p, {
        teamKey: picked.teamKey,
        leagueMode: "MLB",
        isIkusei: false,
        mlbRosterStatus: "MINORS",
        mlbContractType: "MINOR_INVITE"
      });
      p.mlbIsVeteranFA = resolveMlbVeteranFaStatus(p, { fromLeague: "WL", contractType: "MINOR_INVITE" });
      recordPlayerTeamMove(false, true);
      return { retired: false, transferred: true, log: `<span style="color:#2b6cb0; font-weight:bold;">❄️ 【WL→MLB契約】 ${picked.name}とマイナー契約を結びました！</span><br>` };
    }
    const logImp = applyAsianImportContract(picked);
    return { retired: false, transferred: true, log: `❄️ 【WL経由キャンプ直前契約】<br>${logImp}` };
  }
  if (picked === "MEXICO") {
    return await simulateMexicanLeague(p.age || 25);
  }
  if (picked === "INDIE") {
    if (hc === "US") {
      await simulateUsIndieLeague(p.age || 25, "WL→米独立L");
      return p.isRetired
        ? { retired: true, transferred: false, log: `<span style="color:#c53030; font-weight:bold;">🇺🇸 米独立リーグでの挑戦を終え、現役引退となりました。</span><br>` }
        : { retired: false, transferred: true, log: `<span style="color:#2b6cb0; font-weight:bold;">🇺🇸 米独立リーグを経てプロ球界へ復帰しました！</span><br>` };
    }
    return await simulateIndependentLeagueForNPBReturn({
      indieCountry: hc === "KR" ? "KR" : (hc === "TW" ? "TW" : "JP"),
      entryRoute: "WL（ウインターリーグ）"
    });
  }
  p.isRetired = true;
  return { retired: true, transferred: false, log: `<span style="color:#c53030; font-weight:bold;">❄️ ウインターリーグ参戦後、現役引退を決断しました。</span><br>` };
}

/**
 * メキシカンリーグ（LMB・夏のリーグ）参戦ルート
 */
async function simulateMexicanLeague(startAge = (player && player.age) || 25) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  if (hc === "KR" && player.militaryStatus === "PENDING") {
    await showAlertModal("🚫 海外渡航不可", "兵役未了（PENDING）のため、メキシカンリーグ（LMB）への海外移籍はできません。", "戻る");
    return { retired: false, transferred: false, log: "" };
  }

  const keys = getStatKeys(player.isPitcher);
  const s = player.stats;
  const lmbTeams = ["メキシコシティ・レッドデビルズ", "モンテレイ・サルタンズ", "ユカタン・ライオンズ", "ティフアナ・ブルズ", "プエブラ・パロッツ"];
  const teamName = lmbTeams[Math.floor(Math.random() * lmbTeams.length)];
  if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];
  if (typeof amateur === "object" && amateur) {
    amateur.stage = null;
  }
  const syncProScreenAndSave = (isMidSeasonJoin = false) => {
    const amatEl = document.getElementById("amateurScreen");
    const gameEl = document.getElementById("gameScreen");
    if (amatEl) amatEl.style.display = "none";
    if (gameEl) gameEl.style.display = "block";
    currentPhase = "pro";
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentMonthlyStats = [];
    if (!isMidSeasonJoin) {
      if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
      else player.seasonHighlights = [];
    }
    player._inOffseasonWrap = false;
    if (isMidSeasonJoin && player.current1) {
      const maxG = typeof getSeasonGames === "function" ? getSeasonGames() : 143;
      player.current1.teamG = Math.max(1, Math.min(maxG - 1, Math.round(maxG * 0.6)));
    }
    if (typeof updateUI === "function") updateUI();
    if (typeof saveGameState === "function") saveGameState("pro");
  };

  let age = startAge;
  for (let yr = 1; yr <= 4; yr++) {
    player.calendarYear = (player.calendarYear || 2027) + 1;
    age++;
    player.age = age;
    player.lmbYearsInRow = yr;

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const isProvenLmb = (player.career1?.g || 0) >= 150 || (player.career1?.ipOuts || 0) >= 300 || (player.totalTitles || 0) > 0 || (player.mlbTitlesCount || 0) > 0 || avgStat >= 60;
    const payMan = isProvenLmb
      ? Math.max(600, Math.min(1500, Math.round((600 + Math.max(0, avgStat - 50) * 55) / 50) * 50))
      : Math.max(200, Math.min(600, Math.round((220 + Math.max(0, avgStat - 44) * 28) / 20) * 20));
    player.salary = payMan;
    player.funds = getFunds() + payMan;
    player.totalSalary = (player.totalSalary || 0) + payMan;

    // 打高投低環境（野手OPS高め、投手防御率高め）
    let perfTxt = "";
    let tier = "NORMAL";
    if (player.isPitcher) {
      const era = parseFloat(Math.max(2.10, Math.min(6.80, 5.10 - (avgStat - 48) * 0.10 + (Math.random() * 1.6 - 0.8))).toFixed(2));
      perfTxt = `防御率 ${era.toFixed(2)}`;
      if (era <= 3.20) tier = "DOMINANT";
      else if (era <= 4.00) tier = "GOOD";
    } else {
      const ops = parseFloat(Math.min(1.220, Math.max(0.640, 0.790 + (avgStat - 48) * 0.013 + (Math.random() * 0.16 - 0.08))).toFixed(3));
      perfTxt = `OPS ${ops.toFixed(3)}`;
      if (ops >= 0.980) tier = "DOMINANT";
      else if (ops >= 0.880) tier = "GOOD";
    }

    const perfRollLmb = tier === "DOMINANT" ? 0.92 : (tier === "GOOD" ? 0.65 : 0.35);
    const lmbRec = generateAmateurOrIndieSeasonRecord({
      category: "メキシカンリーグ(LMB)",
      yearLabel: `${player.calendarYear}年`,
      age,
      teamLabel: teamName,
      perfRoll: perfRollLmb,
      gamesBase: 90,
      isIndie: true
    });
    player.amateurRecords.push(lmbRec.record);
    recordCareerHighlight(`🇲🇽 メキシカンリーグ（LMB・${teamName}）${yr}年目：${perfTxt}（年俸${formatMoney(payMan)}円）。`);

    const lmbStayMult = yr === 1 ? 1.00 : (yr === 2 ? 0.70 : (yr === 3 ? 0.35 : 0.12));
    const ageMult = age <= 31 ? 1.00 : (age <= 33 ? 0.82 : (age <= 35 ? 0.50 : (age <= 37 ? 0.20 : 0.05)));
    const hasPlayedNpb = typeof hasNpbDraftOrPlayHistory === "function" ? hasNpbDraftOrPlayHistory(player) : Boolean(player.hasPlayedNPB);

    const calcLmbOffers = (isMidSeason) => {
      const mult = lmbStayMult * ageMult * (isMidSeason ? 0.75 : 1.00);
      const mlbCareerGLmb = typeof getMlbCareerGames === "function" ? getMlbCareerGames(player) : 0;
      const baseMap = tier === "DOMINANT"
        ? { MLB: 0.34, NPB: hasPlayedNpb ? 0.31 : 0.17, KBO: 0.28, CPBL: 0.40 }
        : (tier === "GOOD"
          ? { MLB: 0.16, NPB: hasPlayedNpb ? 0.13 : 0.06, KBO: 0.13, CPBL: 0.20 }
          : { MLB: 0, NPB: 0, KBO: 0, CPBL: 0 });
      const res = [];
      ["MLB", "NPB", "KBO", "CPBL"].forEach(lg => {
        if (lg !== "MLB" && calculateCrossLeagueOfferChance(player, lg, { eventType: isMidSeason ? "BUYOUT" : "MINOR_FA", fromLeague: "US_INDIE", month: isMidSeason ? 7 : 11 }) === 0) return;
        let mlbGateMult = 1.0;
        if (lg === "MLB") {
          if (player && player.cuGovDispatch && !player.cuDefected) return;
          if (age >= 35 && mlbCareerGLmb === 0) return;
          if (age >= 33) mlbGateMult *= (age >= 35 ? 0.15 : 0.25);
          if (avgStat < 50 && mlbCareerGLmb === 0) mlbGateMult *= 0.35;
        }
        const pRate = Math.min(0.85, baseMap[lg] * mult * mlbGateMult);
        if (pRate > 0 && Math.random() < pRate) {
          if (lg === "MLB") {
            const mKeys = Object.keys(mlbTeamsData);
            const mKey = mKeys[Math.floor(Math.random() * mKeys.length)];
            const mLvlLmb = (!player.hasPlayedMLB && typeof isNpbUnprovenForMlb3A === "function" && isNpbUnprovenForMlb3A(player))
              ? (avgStat >= 55 ? "2A" : "1A")
              : "3A";
            const mSalLmb = mLvlLmb === "1A"
              ? 400
              : (mLvlLmb === "2A"
                ? 480
                : (typeof getMlbMinorSalaryByLevel === "function" ? getMlbMinorSalaryByLevel("3A", "MINOR_INVITE", player) : 560));
            res.push({ league: "MLB", teamKey: mKey, name: mlbTeamsData[mKey].name, salary: mSalLmb, minorLevel: mLvlLmb, label: `🇺🇸 MLB・${mlbTeamsData[mKey].name}（${mLvlLmb}マイナー契約 / 年俸${formatMoney(mSalLmb)}円）` });
          } else {
            const pool = lg === "NPB" ? teamsData : (lg === "KBO" ? kboTeamsData : cpblTeamsData);
            const tKey = Object.keys(pool)[Math.floor(Math.random() * Object.keys(pool).length)];
            const sal = calculateReboundOfferSalary(player, lg, tier, avgStat);
            const fg = lg === "NPB" ? "🇯🇵" : (lg === "KBO" ? "🇰🇷" : "🇹🇼");
            res.push({ league: lg, teamKey: tKey, name: pool[tKey].name, salary: sal, kboSlotType: lg === "KBO" ? ((hc === "JP" || hc === "TW") ? "ASIA_QUARTER" : (hc === "KR" ? null : "FOREIGN")) : null, label: `${fg} ${lg}・${pool[tKey].name}（年俸${formatMoney(sal)}円）` });
          }
        }
      });
      return res;
    };

    // 途中バイアウト（6〜7月、オフの0.75倍）
    const midOffers = calcLmbOffers(true);
    if (midOffers.length > 0) {
      const midChoices = midOffers.map(o => ({ label: `⚡ 【7月途中バイアウト】 ${o.label}`, value: o }));
      midChoices.push({ label: "🇲🇽 バイアウトを断り、LMBでシーズン完走を目指す", value: null });
      const pickedMid = await triggerEvent({
        title: `🇲🇽 【LMB ${yr}年目・7月途中バイアウト】プロ球団から獲得打診！`,
        text: `メキシカンリーグ（LMB・${teamName}）での活躍（${perfTxt}）に対し、7月末期限前にプロ球団からバイアウトオファーが届きました！`,
        summaryItems: [
          { label: "所属球団", value: `${teamName}（LMB）` },
          { label: "年俸", value: `${formatMoney(payMan)}円`, tone: "primary" },
          { label: "今季成績", value: perfTxt },
          { label: "獲得打診", value: `${midOffers.length}件`, tone: "good" }
        ],
        choices: midChoices
      });
      if (pickedMid) {
        player.lmbYearsInRow = 0;
        if (typeof amateur === "object" && amateur) amateur.stage = null;
        if (pickedMid.league === "MLB") {
          clearForeignLeagueTransientState("MLB");
          player.leagueMode = "MLB"; player.hasPlayedMLB = true; player.teamKey = pickedMid.teamKey;
          const lvlMidLmb = pickedMid.minorLevel || "3A";
          player.mlbRosterStatus = "MINORS"; player.mlbMinorLevel = lvlMidLmb; player.mlbYearsAtCurrentLevel = 1; player.mlbContractType = "MINOR_INVITE";
          if (typeof player.mlbMajorSeasonsCount !== "number") {
            player.mlbMajorSeasonsCount = (player.mlbServiceDays || 0) > 0
              ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
              : 0;
          }
          player.salary = pickedMid.salary || 1400; player.mlbMinorSalary = pickedMid.salary || 1400; player.mlbMajorSalary = 12000;
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: pickedMid.teamKey,
            leagueMode: "MLB",
            isIkusei: false,
            mlbRosterStatus: "MINORS",
            mlbContractType: "MINOR_INVITE"
          });
          player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, { fromLeague: "LMB", contractType: "MINOR_INVITE" });
          recordPlayerTeamMove(false, true);
          const wasInOffseasonWrapLmbMlb = Boolean(player._inOffseasonWrap);
          syncProScreenAndSave(true);
          if (wasInOffseasonWrapLmbMlb) {
            player._skipOffseasonYearIncrementOnce = true;
            player._preserveMidSeasonJoinTeamG = player.current1 ? (player.current1.teamG || 0) : 0;
          }
          return { retired: false, transferred: true, log: `<span style="color:#2b6cb0; font-weight:bold;">🇲🇽 【LMB途中バイアウト→MLB移籍】 ${pickedMid.name}と契約しました！</span><br>` };
        }
        const impLog = applyAsianImportContract(pickedMid);
        const wasInOffseasonWrapLmbImp = Boolean(player._inOffseasonWrap);
        syncProScreenAndSave(true);
        if (wasInOffseasonWrapLmbImp) {
          player._skipOffseasonYearIncrementOnce = true;
          player._preserveMidSeasonJoinTeamG = player.current1 ? (player.current1.teamG || 0) : 0;
        }
        return { retired: false, transferred: true, log: `🇲🇽 【LMB途中バイアウト移籍】<br>${impLog}` };
      }
    }

    // オフシーズン移籍オファー
    const offOffers = calcLmbOffers(false);
    const hasLmbNpbOffer = offOffers.some(o => o && o.league === "NPB");
    const lmbFarmExpOffers = (!hasLmbNpbOffer && typeof rollNpbFarmExpOffers === "function")
      ? rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age })
      : [];
    const offChoices = offOffers.map(o => ({ label: o.label, value: o }));
    lmbFarmExpOffers.forEach(fo => {
      offChoices.push(buildNpbFarmExpOfferChoice(fo, { isNpbFarmExpOffer: true, ...fo }, { isProOrigin: hasPlayedNpb }));
    });
    if (yr < 4 && age < 39) offChoices.push({ label: "🇲🇽 翌年もメキシカンリーグ（LMB）でプレーを続ける", value: "NEXT" });
    if (!player.wlPlayedThisOffseason) offChoices.push({ label: "❄️ ウインターリーグ（WL）で追加アピールする", value: "WL" });
    const lmbIndieLabel = hc === "US"
      ? "🇺🇸 米独立リーグへ移る"
      : (hc === "KR"
        ? "🇰🇷 韓国・京畿道独立リーグへ移る"
        : (hc === "TW" ? "🇹🇼 台湾社会人・城市隊へ移る" : "🔥 日本独立リーグへ移る"));
    offChoices.push({ label: lmbIndieLabel, value: "INDIE" });
    offChoices.push({ label: "⚾ 現役を引退する", value: "RETIRE" });

    const pickedOff = await triggerEvent({
      title: `🇲🇽 【LMB ${yr}年目シーズン終了】オフ進路選択`,
      text: `所属：${teamName}（LMB）\n年俸：${formatMoney(payMan)}円\n今季成績：${perfTxt}\n\nプロ球団オファー：${offOffers.length}件`,
      summaryItems: [
        { label: "所属球団", value: `${teamName}（LMB）` },
        { label: "年俸", value: `${formatMoney(payMan)}円`, tone: "primary" },
        { label: "今季成績", value: perfTxt },
        { label: "プロオファー", value: `${offOffers.length}件`, tone: offOffers.length > 0 ? "good" : "" }
      ],
      choices: offChoices
    });

    if (pickedOff && typeof pickedOff === "object" && pickedOff.isNpbFarmExpOffer && typeof enterNpbFarmExpansionLeague === "function") {
      player.lmbYearsInRow = 0;
      const wasInOffWrapLmbFarm = Boolean(player._inOffseasonWrap);
      const farmResLmb = await enterNpbFarmExpansionLeague(age, "メキシカンリーグ(LMB)", hasPlayedNpb, {
        teamKey: pickedOff.teamKey,
        salary: pickedOff.salary,
        preserveCareer: true,
        forceOriginType: hasPlayedNpb ? "PRO_RETURN" : "AMATEUR"
      });
      if (wasInOffWrapLmbFarm) player._skipOffseasonYearIncrementOnce = true;
      return farmResLmb;
    }
    if (pickedOff && typeof pickedOff === "object" && pickedOff.teamKey) {
      player.lmbYearsInRow = 0;
      if (typeof amateur === "object" && amateur) amateur.stage = null;
      if (pickedOff.league === "MLB") {
        clearForeignLeagueTransientState("MLB");
        player.leagueMode = "MLB"; player.hasPlayedMLB = true; player.teamKey = pickedOff.teamKey;
        const lvlOffLmb = pickedOff.minorLevel || "3A";
        player.mlbRosterStatus = "MINORS"; player.mlbMinorLevel = lvlOffLmb; player.mlbYearsAtCurrentLevel = 1; player.mlbContractType = "MINOR_INVITE";
        if (typeof player.mlbMajorSeasonsCount !== "number") {
          player.mlbMajorSeasonsCount = (player.mlbServiceDays || 0) > 0
            ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
            : 0;
        }
        player.salary = pickedOff.salary || 1400; player.mlbMinorSalary = pickedOff.salary || 1400; player.mlbMajorSalary = 12000;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: pickedOff.teamKey,
          leagueMode: "MLB",
          isIkusei: false,
          mlbRosterStatus: "MINORS",
          mlbContractType: "MINOR_INVITE"
        });
        player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, { fromLeague: "LMB", contractType: "MINOR_INVITE" });
        recordPlayerTeamMove(false, true);
        syncProScreenAndSave(false);
        return { retired: false, transferred: true, log: `<span style="color:#2b6cb0; font-weight:bold;">🇲🇽 【LMB→MLB移籍】 ${pickedOff.name}と契約しました！</span><br>` };
      }
      const impLog = applyAsianImportContract(pickedOff);
      syncProScreenAndSave(false);
      return { retired: false, transferred: true, log: `🇲🇽 【LMB経由移籍】<br>${impLog}` };
    }
    if (pickedOff === "WL") {
      if (typeof amateur === "object" && amateur) amateur.stage = null;
      return await simulateWinterLeagueAppeal(player);
    }
    if (pickedOff === "INDIE") {
      player.lmbYearsInRow = 0;
      if (typeof amateur === "object" && amateur) amateur.stage = null;
      if (hc === "US") {
        await simulateUsIndieLeague(age, "LMB→米独立L");
        return player.isRetired
          ? { retired: true, transferred: false, log: `<span style="color:#c53030; font-weight:bold;">🇺🇸 米独立リーグでの挑戦を終え、現役引退となりました。</span><br>` }
          : { retired: false, transferred: true, log: `<span style="color:#2b6cb0; font-weight:bold;">🇺🇸 米独立リーグを経てプロ球界へ復帰しました！</span><br>` };
      }
      return await simulateIndependentLeagueForNPBReturn({
        indieCountry: hc === "KR" ? "KR" : (hc === "TW" ? "TW" : "JP"),
        entryRoute: "LMB"
      });
    }
    if (pickedOff === "RETIRE") break;
  }

  player.lmbYearsInRow = 0;
  if (typeof amateur === "object" && amateur) amateur.stage = null;
  player.isRetired = true;
  return { retired: true, transferred: false, log: `<span style="color:#c53030; font-weight:bold;">🇲🇽 メキシカンリーグ（LMB）での挑戦を終え、現役引退となりました。</span><br>` };
}

function generateOverseasSurvivalSeasonRecord(cfg, avgStat, perfRoll) {
  const s = player.stats || {};
  const isP = Boolean(player.isPitcher);
  const titles = [];
  const isUsIndieSurvival = String(cfg.label || "").includes("米独立") || String(cfg.category || "").includes("米独立");

  if (isP) {
    const isReliever = (player.pitcherRole || "SP") !== "SP";
    const g = isReliever
      ? Math.max(25, Math.round(cfg.gamesBase * (0.34 + Math.random() * 0.10)))
      : Math.max(14, Math.round(cfg.gamesBase * (0.16 + Math.random() * 0.04)));
    const ip = isReliever
      ? Math.max(25, Math.round(g * (1.0 + Math.random() * 0.2)))
      : Math.max(70, Math.round(g * (5.2 + Math.max(0, (s.stamina || 50) - 45) * 0.04 + Math.random() * 0.8)));
    const rawEra = Math.max(1.20, Math.min(6.40, 3.30 + cfg.eraAdj - (avgStat - 48) * 0.068 - (perfRoll - 0.5) * 1.45 + (Math.random() * 0.4 - 0.2)));
    const rawWhip = Math.max(0.82, Math.min(1.72, 1.28 + cfg.eraAdj * 0.12 - (avgStat - 48) * 0.012 - (perfRoll - 0.5) * 0.22));
    const kPerIp = Math.max(0.55, Math.min(1.40, 0.82 + ((s.velocity || 45) + (s.breaking || 45) - 90) * 0.006 + (perfRoll - 0.5) * 0.18));
    const so = Math.max(10, Math.round(ip * kPerIp));
    let w = 0, l = 0, sv = 0;
    if (isReliever) {
      sv = Math.max(0, Math.round(g * Math.max(0.08, Math.min(0.62, 0.28 + (3.60 - rawEra) * 0.12))));
      w = 1 + Math.floor(Math.random() * 4);
      l = 1 + Math.floor(Math.random() * 4);
    } else {
      const dec = Math.max(6, Math.round(g * 0.68));
      const winRate = Math.max(0.22, Math.min(0.82, 0.52 + (3.50 - rawEra) * 0.13));
      w = Math.round(dec * winRate);
      l = Math.max(0, dec - w);
    }
    if (isUsIndieSurvival) {
      const qualUsIp = Math.max(120, Math.round(cfg.gamesBase * 1.0));
      const qualUsRelG = Math.round(cfg.gamesBase * 0.36);
      if (!isReliever && ip >= qualUsIp && rawEra <= 1.85 && avgStat >= 55) titles.push(`${cfg.label}最優秀防御率`);
      if (!isReliever && ip >= qualUsIp && w >= Math.round(cfg.gamesBase * 0.145) && rawEra <= 2.40 && avgStat >= 55) titles.push(`${cfg.label}最多勝`);
      if (isReliever && g >= qualUsRelG && sv >= Math.round(cfg.gamesBase * 0.29) && rawEra <= 1.90 && avgStat >= 55) titles.push(`${cfg.label}最多セーブ`);
    } else {
      if (rawEra <= 2.30 + cfg.eraAdj * 0.5 && ip >= 90) titles.push(`${cfg.label}最優秀防御率`);
      if (!isReliever && w >= Math.round(cfg.gamesBase * 0.11)) titles.push(`${cfg.label}最多勝`);
      if (isReliever && sv >= Math.round(cfg.gamesBase * 0.22)) titles.push(`${cfg.label}最多セーブ`);
    }
    const eraStr = rawEra.toFixed(2);
    const whipStr = rawWhip.toFixed(2);
    const summaryText = isReliever
      ? `${g}登板 ${w}勝${l}敗${sv}S / ${ip}.0回 ${so}奪三振 / 防御率${eraStr}`
      : `${g}登板 ${w}勝${l}敗 / ${ip}.0回 ${so}奪三振 / 防御率${eraStr}`;
    return {
      summaryText,
      titles,
      eraNum: rawEra,
      opsNum: 0,
      record: {
        category: cfg.category,
        yearLabel: `${player.calendarYear}年`,
        age: player.age,
        teamLabel: cfg.pickedTeam,
        g, w, l, sv,
        ipOuts: ip * 3,
        ipStr: `${ip}.0`,
        so,
        era: eraStr,
        whip: whipStr,
        titles,
        note: titles.length > 0 ? titles.join("・") : `${cfg.label}主力`
      }
    };
  } else {
    const g = Math.max(55, Math.round(cfg.gamesBase * (0.78 + Math.random() * 0.18)));
    const ab = Math.round(g * (3.65 + Math.random() * 0.25));
    const rawAvg = Math.max(0.195, Math.min(0.415, 0.265 + cfg.avgAdj + ((s.contact || 45) - 48) * 0.0026 + (perfRoll - 0.5) * 0.070 + (Math.random() * 0.024 - 0.012)));
    const h = Math.max(1, Math.min(ab, Math.round(ab * rawAvg)));
    const hrRate = Math.max(0.005, Math.min(0.120, 0.024 + cfg.hrAdj + Math.max(0, (s.power || 45) - 40) * 0.0017 + (perfRoll - 0.5) * 0.022));
    const hr = Math.min(h, Math.max(0, Math.round(ab * hrRate)));
    const rbi = Math.max(hr, Math.round(h * 0.44 + hr * 1.55 + Math.random() * 6));
    const sb = Math.max(0, Math.round(g * Math.max(0, ((s.speed || 45) - 44) * 0.012) * (0.8 + Math.random() * 0.4)));
    const obpVal = Math.min(0.510, (h / ab) + 0.052 + Math.max(0, (s.eye || 45) - 45) * 0.0015);
    const slgVal = Math.min(0.840, (h / ab) * 1.24 + (hr * 3) / Math.max(1, ab));
    const avgStr = (h / ab).toFixed(3).replace(/^0/, "");
    const opsVal = obpVal + slgVal;
    const opsStr = opsVal.toFixed(3).replace(/^0/, "");

    if (isUsIndieSurvival) {
      const hasUsIndieQualAb = ab >= Math.round(cfg.gamesBase * 3.1);
      if (hasUsIndieQualAb && (h / ab) >= 0.370 + cfg.avgAdj * 0.5 && avgStat >= 55 && (s.contact || 0) >= 60) titles.push(`${cfg.label}首位打者`);
      if (hasUsIndieQualAb && hr >= Math.round(cfg.gamesBase * 0.28) && avgStat >= 55 && (s.power || 0) >= 62) titles.push(`${cfg.label}本塁打王`);
      if (hasUsIndieQualAb && rbi >= Math.round(cfg.gamesBase * 0.85) && avgStat >= 55) titles.push(`${cfg.label}打点王`);
      if (ab >= Math.round(cfg.gamesBase * 2.5) && sb >= Math.round(cfg.gamesBase * 0.38) && avgStat >= 52 && (s.speed || 0) >= 68) titles.push(`${cfg.label}盗塁王`);
    } else {
      if ((h / ab) >= 0.335 + cfg.avgAdj * 0.5) titles.push(`${cfg.label}首位打者`);
      if (hr >= Math.round(cfg.gamesBase * 0.21)) titles.push(`${cfg.label}本塁打王`);
      if (rbi >= Math.round(cfg.gamesBase * 0.65)) titles.push(`${cfg.label}打点王`);
      if (sb >= Math.round(cfg.gamesBase * 0.25)) titles.push(`${cfg.label}盗塁王`);
    }

    const summaryText = `${g}試合 打率${avgStr} (${ab}-${h}) ${hr}本 ${rbi}打点 ${sb}盗塁 OPS ${opsStr}`;
    return {
      summaryText,
      titles,
      eraNum: 9.99,
      opsNum: opsVal,
      record: {
        category: cfg.category,
        yearLabel: `${player.calendarYear}年`,
        age: player.age,
        teamLabel: cfg.pickedTeam,
        g, ab, h, hr, rbi, sb,
        avg: avgStr,
        ops: opsStr,
        titles,
        note: titles.length > 0 ? titles.join("・") : `${cfg.label}主力`
      }
    };
  }
}

/**
 * 戦力外後の海外リーグ挑戦（KBOアジア枠 / CPBL / 米独立L / メキシコL）
 */
async function simulateOverseasSurvivalForNPBReturn(routeType) {
  if (routeType === "NPB_FARM_EXP" && typeof enterNpbFarmExpansionLeague === "function") {
    return await enterNpbFarmExpansionLeague(player.age || 25, "戦力外・トライアウト", true);
  }
  const baseCfg = OVERSEAS_SURVIVAL_CONFIGS[routeType];
  if (!baseCfg) {
    const fbRoute = player.leagueMode === "MLB" ? "MLB自由契約" : (player.leagueMode === "KBO" ? "KBO自由契約" : (player.leagueMode === "CPBL" ? "CPBL自由契約" : "NPB戦力外"));
    return await simulateIndependentLeagueForNPBReturn({ indieCountry: "JP", entryRoute: fbRoute });
  }
  const pickedTeam = baseCfg.teams[Math.floor(Math.random() * baseCfg.teams.length)];
  const cfg = { ...baseCfg, pickedTeam };
  if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];

  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const mainKeys = player.isPitcher ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];
  let yearsSpent = 0;

  while (true) {
    yearsSpent++;
    player.calendarYear = (player.calendarYear || 2027) + 1;
    player.age = (player.age || 24) + 1;

    // リーグごとの成長補正（米独立は球速・パワー等、他は実戦維持）
    keys.forEach(k => {
      if ((player.age || 25) <= 29) {
        const upProb = routeType === "US_INDIE" ? 0.65 : 0.45;
        if (mainKeys.includes(k) && Math.random() < upProb) {
          s[k] = Math.min(100, (s[k] || 0) + 1);
        }
      } else if ((player.age || 25) >= 34 && Math.random() < 0.45) {
        s[k] = Math.max(20, (s[k] || 0) - 1);
      }
    });

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const perfRoll = Math.random() + Math.max(-0.20, (avgStat - 48) * 0.015);
    const seasonRes = generateOverseasSurvivalSeasonRecord(cfg, avgStat, perfRoll);
    player.amateurRecords.push(seasonRes.record);

    const salMin = cfg.salaryRange[0];
    const salMax = cfg.salaryRange[1];
    const yearSalary = Math.round((salMin + (salMax - salMin) * Math.max(0, Math.min(1, perfRoll * 0.75))) / 100) * 100;
    player.totalSalary = (player.totalSalary || 0) + yearSalary;
    player.funds = getFunds() + yearSalary;

    const titleCount = seasonRes.titles.length;
    const titleStr = titleCount > 0 ? `\n【獲得タイトル】 🏆 ${seasonRes.titles.join(" / ")}` : "";
    recordCareerHighlight(`🌏 ${cfg.label}（${pickedTeam}）でプレー（${seasonRes.summaryText}${titleCount > 0 ? ` / ${seasonRes.titles.join("・")}` : ""}）。`);

    // 米独立LからのMLBマイナー(3A)逆転契約判定（高能力かつ圧倒的成績時のみ低確率）
    if (cfg.mlbMinorChance && (player.age || 25) <= 30 && avgStat >= 58 && perfRoll >= 0.95 && Math.random() < 0.20) {
      const mlbTeams = Object.keys(mlbTeamsData || {});
      const pickMlbKey = mlbTeams[Math.floor(Math.random() * mlbTeams.length)];
      const mlbName = mlbTeamsData[pickMlbKey]?.name || "MLB球団";
      const indMlbSal = typeof getMlbMinorSalaryByLevel === "function" ? getMlbMinorSalaryByLevel("3A", "MINOR_INVITE", player) : 560;
      const goMlb3A = await showConfirmModal(
        "🗽 【米独立Lからの逆転！】MLBマイナー(3A)契約オファー",
        `米独立リーグ【${pickedTeam}】での圧巻のプレーがメジャー球団のスカウトの目に留まり、【${mlbName}】からマイナー契約（3Aスタート・年俸${formatMoney(indMlbSal)}円）のオファーが届きました！\n\n【今季成績】 ${seasonRes.summaryText}${titleStr}`,
        `🗽 ${mlbName}（マイナー契約）へ挑戦する`,
        "🔥 まだ日本復帰を目指して待つ"
      );
      if (goMlb3A) {
        clearForeignLeagueTransientState("MLB");
        player.leagueMode = "MLB";
        player.hasPlayedMLB = true;
        player.mlbRosterStatus = "MINORS";
        if (typeof player.mlbMajorSeasonsCount !== "number") {
          player.mlbMajorSeasonsCount = (player.mlbServiceDays || 0) > 0
            ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
            : 0;
        }
        player.mlbMinorLevel = "3A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbContractType = "MINOR_INVITE";
        player.mlbYearsCount = (player.mlbYearsCount || 0) + 1;
        player.teamKey = pickMlbKey;
        player.salary = indMlbSal;
        player.mlbMajorSalary = 12000;
        player.mlbMinorSalary = indMlbSal;
        player.contractYearsLeft = 0;
        player.isIkusei = false;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: pickMlbKey,
          leagueMode: "MLB",
          isIkusei: false,
          mlbRosterStatus: "MINORS",
          mlbContractType: "MINOR_INVITE"
        });
        player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, { fromLeague: "US_INDIE", contractType: "MINOR_INVITE" });
        player.managerTrust = 50;
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`🗽 米独立L（${pickedTeam}）から${mlbName}とマイナー契約を結びMLB傘下入り！`);
        return {
          retired: false,
          mlbReturned: true,
          log: `<span style="color:#2b6cb0; font-weight:bold; font-size:14px;">🗽 【米独立L→MLB傘下入り！】 ${pickedTeam}での活躍が認められ、${mlbName}（3A）と契約しました！</span><br>`
        };
      }
    }

    // NPB復帰オファー判定（通常時はKBO・メキシコ10%前後／CPBL・米独立5%前後、圧倒的成績時に大きく上昇）
    const curAge = player.age || 25;
    const ageReturnAdj = curAge <= 27 ? 2 : (curAge <= 31 ? -((curAge - 27) * 2) : (-8 - (curAge - 31) * 3));
    const statAdj = Math.max(-5, Math.min(6, (avgStat - 48) * 0.6));
    const perfAdj = Math.max(-4, Math.min(5, (perfRoll - 0.50) * 10));
    const isOverwhelming = titleCount >= 1 || perfRoll >= 0.90;
    const overwhelmingBonus = (titleCount * 10) + (perfRoll >= 0.90 ? 8 : 0);
    let returnProb = cfg.npbReturnBase + statAdj + perfAdj + ageReturnAdj + overwhelmingBonus;
    const maxCap = isOverwhelming ? 40 : (routeType === "CPBL" || routeType === "US_INDIE" ? 8 : 15);
    returnProb = Math.max(2, Math.min(maxCap, returnProb));

    // NPB復帰オファー判定（通常時はKBO・メキシコ10%前後／CPBL・米独立5%前後、圧倒的成績時に大きく上昇）
    // ※NPBドラフト未経験者は直接のNPB復帰オファー対象外
    if (hasNpbDraftOrPlayHistory(player) && Math.random() * 100 < returnProb) {
      const availableTeams = Object.keys(teamsData).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k));
      const isAsianSurvRoute = (routeType === "KBO_ASIA" || routeType === "CPBL") && typeof calculateNpbReturnContract === "function";
      const exceptionalSurvKey = typeof rollExceptionalReacquireTeam === "function"
        ? rollExceptionalReacquireTeam(player, null, seasonRes.titles || [], { isOverwhelming })
        : null;
      if (availableTeams.length > 0 || exceptionalSurvKey) {
      let newTeamKey = availableTeams.length > 0
        ? availableTeams[Math.floor(Math.random() * availableTeams.length)]
        : exceptionalSurvKey;
      let isIkuseiContract = Math.random() < (cfg.ikuseiChanceMult * (avgStat < 52 ? 1.2 : 0.6));
      let offeredSalary = 1000;
      let offeredYears = 1;
      let isFormerSurv = false;
      let isExceptionalSurv = Boolean(exceptionalSurvKey && availableTeams.length === 0);

      if (isAsianSurvRoute) {
        const srcLgSurv = routeType === "KBO_ASIA" ? "KBO" : "CPBL";
        const legacySurv = typeof evaluatePreTransferNpbLegacy === "function"
          ? evaluatePreTransferNpbLegacy(player)
          : { tier: "C", lastNpbTeamKey: null };
        const rawFormerKeySurv = (player.npbLastTeamKey && teamsData[player.npbLastTeamKey])
          ? player.npbLastTeamKey
          : (legacySurv.lastNpbTeamKey && teamsData[legacySurv.lastNpbTeamKey] ? legacySurv.lastNpbTeamKey : null);
        const formerKeySurv = (rawFormerKeySurv && (typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, rawFormerKeySurv)))
          ? rawFormerKeySurv
          : null;
        if (exceptionalSurvKey) {
          newTeamKey = exceptionalSurvKey;
          isExceptionalSurv = true;
          isFormerSurv = false;
        } else {
          if (formerKeySurv && Math.random() < 0.45) {
            newTeamKey = formerKeySurv;
          }
          isFormerSurv = Boolean(formerKeySurv && newTeamKey === formerKeySurv);
        }

        const recSurv = seasonRes.record || {};
        let statsForCalc = null;
        if (player.isPitcher) {
          const ipRec = Math.max(1, (recSurv.ipOuts || 0) / 3);
          const eraRec = parseFloat(recSurv.era);
          const erApprox = !isNaN(eraRec) ? Math.round((eraRec * ipRec) / 9) : Math.round(ipRec * 3.5 / 9);
          statsForCalc = {
            g: recSurv.g || 0,
            w: recSurv.w || 0,
            l: recSurv.l || 0,
            sv: recSurv.sv || 0,
            ipOuts: recSurv.ipOuts || 0,
            er: erApprox,
            so: recSurv.so || 0
          };
        } else {
          const abR = Math.max(1, recSurv.ab || 1);
          const hR = recSurv.h || 0;
          const hrR = recSurv.hr || 0;
          const bbR = Math.max(0, Math.round(abR * 0.11));
          const obpApprox = (hR + bbR) / (abR + bbR);
          const targetSlg = Math.max(hR / abR, (seasonRes.opsNum || 0.720) - obpApprox);
          const doublesApprox = Math.max(0, Math.min(Math.max(0, hR - hrR), Math.round(targetSlg * abR - hR - 3 * hrR)));
          statsForCalc = {
            g: recSurv.g || 0,
            ab: abR,
            h: hR,
            hr: hrR,
            doubles: doublesApprox,
            triples: 0,
            bb: bbR,
            hbp: 0,
            sf: 0
          };
        }
        const calcSurv = calculateNpbReturnContract(player, {
          sourceLeague: srcLgSurv,
          teamKey: newTeamKey,
          isFormerTeam: isFormerSurv,
          isExceptionalReacquire: isExceptionalSurv,
          lastSeasonStats: statsForCalc,
          lastTitles: Array.isArray(seasonRes.titles) ? seasonRes.titles : [],
          applyMarketVariance: !isFormerSurv
        });
        if (legacySurv.tier === "S" || legacySurv.tier === "A") {
          isIkuseiContract = false;
        } else {
          isIkuseiContract = (calcSurv.ikuseiSalary > 0 || (avgStat < 50 && titleCount === 0)) && isIkuseiContract;
        }
        if (isIkuseiContract) {
          offeredSalary = calcSurv.ikuseiSalary > 0
            ? calcSurv.ikuseiSalary
            : Math.max(300, Math.min(450, Math.round((310 + Math.max(0, avgStat - 40) * 8 + titleCount * 30 + Math.random() * 50) / 50) * 50));
          offeredYears = 1;
        } else {
          offeredSalary = calcSurv.salary;
          offeredYears = Math.max(1, calcSurv.years || 1);
        }
      } else {
        if (exceptionalSurvKey) {
          newTeamKey = exceptionalSurvKey;
          isExceptionalSurv = true;
        }
        const hasActiveOrTitle = titleCount >= 1 || perfRoll >= 0.85;
        const regMaxSal = hasActiveOrTitle ? 2500 : 2200;
        offeredSalary = isIkuseiContract
          ? Math.max(300, Math.min(450, Math.round((310 + Math.max(0, avgStat - 40) * 8 + titleCount * 30 + Math.random() * 50) / 50) * 50))
          : Math.max(600, Math.min(regMaxSal, Math.round((650 + titleCount * 250 + Math.max(0, avgStat - 46) * 75 + (perfRoll >= 0.80 ? 200 : 0)) / 50) * 50));
        offeredYears = 1;
      }

      const newTeamName = teamsData[newTeamKey].name;
      const oldTagSurv = isExceptionalSurv ? "【異例の再獲得打診】" : (isFormerSurv ? "【古巣】" : "");
      const contractKindLabel = isIkuseiContract ? "育成選手契約" : "支配下選手契約";
      const yrSurvTxt = offeredYears === 1 ? "単年" : `${offeredYears}年`;
      const totSurvTxt = offeredYears >= 2 ? `・総額${formatMoney(offeredSalary * offeredYears)}円` : "";

      await showAlertModal(
        `🎉 ${cfg.label}からNPB復帰オファー！！`,
        `${cfg.label}【${pickedTeam}】での活躍がNPB球団の目に留まり、${oldTagSurv}【${newTeamName}】から獲得オファーが届きました！\n\n【今季成績（${player.age}歳）】 ${seasonRes.summaryText}${titleStr}\n【復帰先球団】 ${oldTagSurv}${newTeamName}（${contractKindLabel}・${yrSurvTxt} / 年俸${formatMoney(offeredSalary)}円${totSurvTxt}）`,
        "NPBの舞台へ返り咲く！",
        { policyKey: "tryout_and_career_path", forceShow: true }
      );
      return {
        retired: false,
        fromIndieReturn: true,
        returnSourceLabel: cfg.label,
        indieTeamName: pickedTeam,
        salary: offeredSalary,
        years: offeredYears,
        newTeam: newTeamKey,
        isIkuseiContract
      };
      }
    }

    const overFarmExpOffers = typeof rollNpbFarmExpOffers === "function"
      ? rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age: curAge })
      : [];
    if (player.age < cfg.maxAge && yearsSpent < 4 || overFarmExpOffers.length > 0) {
      const overChoices = [];
      overFarmExpOffers.forEach(fo => {
        overChoices.push(buildNpbFarmExpOfferChoice(fo, { isNpbFarmExpOffer: true, ...fo }, { isProOrigin: hasNpbDraftOrPlayHistory(player) }));
      });
      if (player.age < cfg.maxAge && yearsSpent < 4) {
        overChoices.push({ label: `🌏 もう1年【${pickedTeam}】でプレーを続ける`, value: "continue" });
      }
      overChoices.push({ label: "⚾ ユニフォームを脱ぎ、現役引退を受け入れる", value: "retire" });
      const stayOver = await triggerEvent({
        title: `🌏 ${cfg.label} ${yearsSpent}年目終了（${player.age}歳）`,
        text: `${cfg.label}【${pickedTeam}】で1シーズンを戦いました（年俸${formatMoney(yearSalary)}円）。\n今季オフのNPB12球団復帰オファーは届きませんでした。${overFarmExpOffers.length > 0 ? "\nNPB2軍参加球団から獲得オファーが届いています！" : ""}\n\n【今季成績】 ${seasonRes.summaryText}${titleStr}\n\n来季の進路を選択してください。`,
        choices: overChoices
      });
      if (stayOver && typeof stayOver === "object" && stayOver.isNpbFarmExpOffer && typeof enterNpbFarmExpansionLeague === "function") {
        const wasInOffWrapOvFarm = Boolean(player._inOffseasonWrap);
        const farmResOv = await enterNpbFarmExpansionLeague(curAge, cfg.label, hasNpbDraftOrPlayHistory(player), {
          teamKey: stayOver.teamKey,
          salary: stayOver.salary,
          preserveCareer: true,
          forceOriginType: hasNpbDraftOrPlayHistory(player) ? "PRO_RETURN" : "AMATEUR"
        });
        if (wasInOffWrapOvFarm) player._skipOffseasonYearIncrementOnce = true;
        return farmResOv;
      }
      if (stayOver === "continue") continue;
    } else {
      await showAlertModal(
        `🌏 ${cfg.label}・現役引退（${player.age}歳）`,
        `${cfg.label}【${pickedTeam}】で最後まで戦い抜き、現役引退を決断しました。\n\n【最終年成績（${player.age}歳）】 ${seasonRes.summaryText}${titleStr}`,
        "引退を受け入れる",
        { policyKey: "tryout_and_career_path", forceShow: true }
      );
    }

    return { retired: true, triedTryout: true };
  }
}

/**
 * NPB戦力外後の「社会人野球（企業・クラブチーム）への復帰・転身ルート」
 * 1年目は公式戦出場制限（調整期間）、2年目以降に都市対抗・日本選手権へ出場し、
 * 27歳以下でタイトル・全国ベスト8以上の大活躍ならNPB再復帰のチャンスあり。
 */
async function simulateCorporateReturnFromPro(corpTier = "CHUKEN") {
  if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];
  const tierMap = {
    MEIMON: { label: "大手企業・名門社会人", reqShift: 3, salRange: [500, 750], domeBase: 0.68, isCorpFirm: true },
    CHUKEN: { label: "企業チーム・中堅社会人", reqShift: 0, salRange: [400, 600], domeBase: 0.44, isCorpFirm: true },
    CLUB:   { label: "社会人クラブチーム", reqShift: -4, salRange: [200, 320], domeBase: 0.16, isCorpFirm: false }
  };
  const cfg = tierMap[corpTier] || tierMap.CHUKEN;
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const mainKeys = player.isPitcher ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];

  await showAlertModal(
    `🤝 社会人野球への復帰・転身（${cfg.label}）`,
    `【${cfg.label}】から獲得オファーを受け、社会人野球の舞台へ転身します。\n\n・1年目：元プロ選手の公式戦出場制限ルールにより、練習試合・調整中心のシーズンとなります。\n・2年目以降：都市対抗野球・日本選手権に出場可能！27歳以下でタイトルや全国ベスト8以上の大活躍を見せればNPB再復帰のチャンスも開けます。\n・引退後：社業専念（大手正社員キャリア）として安定したセカンドキャリアへ進めます。`,
    "社会人野球で再起する！"
  );

  let corpYears = 0;
  let totalBlackLion = 0;
  let corpAwards = 0;

  while (true) {
    corpYears++;
    player.calendarYear = (player.calendarYear || 2027) + 1;
    player.age = (player.age || 25) + 1;

    keys.forEach(k => {
      if ((player.age || 25) <= 29) {
        if (mainKeys.includes(k) && Math.random() < 0.55) {
          s[k] = Math.min(100, (s[k] || 0) + 1);
        }
      } else if ((player.age || 25) >= 33 && Math.random() < 0.35) {
        s[k] = Math.max(20, (s[k] || 0) - 1);
      }
    });

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const yearSalary = Math.round((cfg.salRange[0] + Math.random() * (cfg.salRange[1] - cfg.salRange[0])) / 50) * 50;
    player.totalSalary = (player.totalSalary || 0) + yearSalary;
    player.funds = getFunds() + yearSalary;

    if (corpYears === 1) {
      // 1年目：公式戦出場制限期間
      const rec1 = player.isPitcher
        ? { category: "社会人(元プロ復帰)", yearLabel: `${player.calendarYear}年(1年目)`, age: player.age, teamLabel: cfg.label, g: 0, w: 0, l: 0, sv: 0, ipOuts: 0, ipStr: "0.0", so: 0, era: "-.--", whip: "-.--", titles: [], note: "出場解禁待ち(調整・社業研修)" }
        : { category: "社会人(元プロ復帰)", yearLabel: `${player.calendarYear}年(1年目)`, age: player.age, teamLabel: cfg.label, g: 0, ab: 0, h: 0, hr: 0, rbi: 0, sb: 0, avg: ".---", ops: ".---", titles: [], note: "出場解禁待ち(調整・社業研修)" };
      player.amateurRecords.push(rec1);
      recordCareerHighlight(`🤝 ${cfg.label}へ加入（1年目は元プロ出場制限ルールにより調整・社業研修）。`);
      await showAlertModal(
        `🏢 社会人${corpYears}年目終了（${player.age}歳）`,
        `【所属】${cfg.label}（年俸/給与 ${formatMoney(yearSalary)}円）\n元プロ選手規定による1年目の公式戦出場制限期間を終え、社業への適応と調整を完了しました。\n\n来季（2年目）から都市対抗野球・日本選手権の公式戦に解禁されます！`,
        "公式戦解禁の2年目へ！"
      );
      continue;
    }

    // 2年目以降：公式戦＋都市対抗・日本選手権
    const perfRoll = Math.random() + Math.max(-0.15, (avgStat - 48) * 0.014);
    const seasonRes = generateAmateurOrIndieSeasonRecord({
      category: "社会人(元プロ復帰)",
      yearLabel: `${player.calendarYear}年(${corpYears}年目)`,
      age: player.age,
      teamLabel: cfg.label,
      perfRoll,
      gamesBase: 28,
      isIndie: false,
      reqShift: cfg.reqShift
    });

    const uRatio = seasonRes.usageRatio || 0;
    const tourLogs = [];
    let reachedDomeBest8 = false;
    let wonMajorTitle = seasonRes.titles.length > 0;

    if (Math.random() < cfg.domeBase + (uRatio >= 0.70 ? 0.14 : 0)) {
      const domeRoll = Math.random() + (corpTier === "MEIMON" ? 0.16 : 0.04) + (perfRoll - 0.5) * 0.30;
      let domeStage = "都市対抗・本戦出場";
      if (domeRoll >= 0.95) {
        domeStage = "都市対抗優勝（黒獅子旗）";
        totalBlackLion++;
        reachedDomeBest8 = true;
        seasonRes.record.titles.push("黒獅子旗優勝");
        if (uRatio >= 0.70 && perfRoll >= 0.78) {
          seasonRes.record.titles.push("都市対抗・橋戸賞");
          wonMajorTitle = true;
        }
      } else if (domeRoll >= 0.80) {
        domeStage = "都市対抗準優勝";
        reachedDomeBest8 = true;
        if (uRatio >= 0.70 && perfRoll >= 0.74) {
          seasonRes.record.titles.push("都市対抗・久慈賞");
          wonMajorTitle = true;
        }
      } else if (domeRoll >= 0.54) {
        domeStage = "都市対抗ベスト8";
        reachedDomeBest8 = true;
      }
      tourLogs.push(`🏟️ ${domeStage}`);
    }
    if (cfg.isCorpFirm && uRatio >= 0.70 && perfRoll >= 0.76) {
      seasonRes.record.titles.push("日本選手権活躍");
      tourLogs.push("🏆 社会人日本選手権出場活躍");
      wonMajorTitle = true;
    }

    if (seasonRes.record.titles.length > 0) {
      corpAwards += seasonRes.record.titles.length;
      seasonRes.record.note = `${seasonRes.record.note.split(" / ")[0]} / ${seasonRes.record.titles.join("・")}`;
    }
    player.amateurRecords.push(seasonRes.record);
    recordCareerHighlight(`🏢 ${cfg.label}でプレー（${seasonRes.summaryText}${tourLogs.length > 0 ? ` / ${tourLogs.join("・")}` : ""}）。`);

    // NPB再復帰判定（27歳以下 かつ タイトル獲得 または 都市対抗ベスト8以上の大活躍時）
    const curAge = player.age || 25;
    if (curAge <= 27 && uRatio >= 0.70 && (wonMajorTitle || reachedDomeBest8)) {
      let npbReturnProb = 22 + (wonMajorTitle ? 20 : 0) + (reachedDomeBest8 ? 14 : 0) + Math.max(0, (avgStat - 50) * 2.5);
      npbReturnProb = Math.min(72, npbReturnProb);
      if (Math.random() * 100 < npbReturnProb) {
        const availableTeams = Object.keys(teamsData);
        const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
        const newTeamName = teamsData[newTeamKey].name;
        const isIkuseiContract = avgStat < 51 && !wonMajorTitle;
        const offeredSalary = isIkuseiContract ? 400 : Math.max(800, Math.round((900 + Math.max(0, avgStat - 48) * 80) / 100) * 100);
        const contractKindLabel = isIkuseiContract ? "育成選手契約" : "支配下選手契約";
        const acceptNpb = await showConfirmModal(
          "🎉 社会人経由でNPB再復帰オファー！！",
          `社会人野球【${cfg.label}】での大活躍（${tourLogs.join("・") || "タイトル級成績"}）が評価され、【${newTeamName}】から獲得オファーが届きました！\n\n【今季成績（${curAge}歳）】 ${seasonRes.summaryText}\n【オファー内容】 ${newTeamName}（${contractKindLabel} / 年俸${formatMoney(offeredSalary)}円）`,
          `🔥 ${newTeamName}へ入団しNPB復帰する`,
          "🏢 社会人野球に残留して社業と両立する"
        );
        if (acceptNpb) {
          return {
            retired: false,
            fromIndieReturn: true,
            returnSourceLabel: "社会人野球",
            indieTeamName: cfg.label,
            salary: offeredSalary,
            newTeam: newTeamKey,
            isIkuseiContract
          };
        }
      }
    }

    const tourTxt = tourLogs.length > 0 ? `\n【大会実績】 ${tourLogs.join(" / ")}` : "";
    const titleTxt = seasonRes.record.titles.length > 0 ? `\n【獲得表彰】 🏆 ${seasonRes.record.titles.join(" / ")}` : "";

    if ((curAge >= 38 || corpYears >= 10) || (curAge >= 34 && uRatio < 0.45 && Math.random() < 0.45)) {
      player.proToCorpBonus = (cfg.isCorpFirm ? 5000 : 2500) + totalBlackLion * 1500 + corpAwards * 500;
      player.funds = getFunds() + (cfg.isCorpFirm ? 2000 : 800);
      if (typeof amateur !== "undefined" && amateur) amateur.dedicatedRoute = "PRO_TO_CORP";
      await showAlertModal(
        `💐 社会人野球・勇退＆社業専念（${curAge}歳）`,
        `【成績】${seasonRes.summaryText}${tourTxt}\n\nプロから社会人へ転身し、チームを支えた末に社業専念（大手正社員キャリア）として誇りある形でユニフォームを脱ぎました。`,
        "第二の人生へ"
      );
      return { retired: true, triedTryout: true, proToCorp: true };
    }

    const nextCorpChoice = await triggerEvent({
      title: `🏢 社会人${corpYears}年目終了（${curAge}歳）`,
      text: `【所属】${cfg.label}（年俸/給与 ${formatMoney(yearSalary)}円）\n【成績】${seasonRes.summaryText}${tourTxt}${titleTxt}\n\n来季も社会人野球で現役を続けますか？`,
      choices: [
        { label: `🔥 来季（${curAge + 1}歳）も社会人野球で現役を続ける`, value: "continue" },
        { label: "💼 現役を引退し、社業専念（正社員・指導者）へ進む", value: "retire" }
      ]
    });
    if (nextCorpChoice === "retire") {
      player.proToCorpBonus = (cfg.isCorpFirm ? 5000 : 2500) + totalBlackLion * 1500 + corpAwards * 500;
      player.funds = getFunds() + (cfg.isCorpFirm ? 2000 : 800);
      if (typeof amateur !== "undefined" && amateur) amateur.dedicatedRoute = "PRO_TO_CORP";
      return { retired: true, triedTryout: true, proToCorp: true };
    }
  }
}

/**
 * NPB戦力外・トライアウト不合格後に「独立リーグ」で1年プレーしてNPB復帰を目指すサバイバルフロー
 */
async function simulateIndependentLeagueForNPBReturn(opts = {}) {
  const indieCountry = opts.indieCountry || (player.leagueMode === "KBO" && typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR" ? "KR" : (player.leagueMode === "CPBL" && typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "TW" ? "TW" : "JP"));
  const krIndieTeams = ["京畿・坡州チャレンジャーズ", "漣川ミラクル", "高陽ワンダーズ", "城南マグパイズ", "水原ファインズ"];
  const twCorpTeams = ["新北禾聯（城市隊）", "臺北興富發（城市隊）", "台中台壽覇龍（城市隊）", "台南市（城市隊）"];
  let indieTeam = indieCountry === "KR"
    ? krIndieTeams[Math.floor(Math.random() * krIndieTeams.length)]
    : (indieCountry === "TW" ? twCorpTeams[Math.floor(Math.random() * twCorpTeams.length)] : pickIndieTeamName());
  let retIndieProf = (indieCountry === "JP" && typeof getIndieTeamProfile === "function") ? getIndieTeamProfile(indieTeam) : { reqShift: 0, scoutMult: 1.0, growthBonus: 1.0, league: "独立L", leagueLevelLabel: "中堅L" };
  const prevLeagueFallback = player.leagueMode === "MLB"
    ? "MLB自由契約"
    : (player.leagueMode === "KBO"
      ? "KBO自由契約"
      : (player.leagueMode === "CPBL"
        ? "CPBL自由契約"
        : (player.leagueMode === "NPB_FARM_EXP" ? "NPB2軍参入球団" : "NPB戦力外")));
  const entryRouteText = opts.entryRoute || prevLeagueFallback;
  if (indieCountry === "JP" && typeof indieTeamsData !== "undefined") {
    const all30R = Object.values(indieTeamsData);
    const pickByLvlR = (lvl, tierPref = null) => {
      const list = all30R.filter(x => (x.leagueLevel || "MID") === lvl && (!tierPref || x.tier === tierPref));
      if (list.length > 0) return list[Math.floor(Math.random() * list.length)];
      const fb = all30R.filter(x => (x.leagueLevel || "MID") === lvl);
      return fb[Math.floor(Math.random() * fb.length)] || all30R[0];
    };
    const rTop = pickByLvlR("HIGH", "TOP");
    const rMid = Math.random() < 0.5 ? pickByLvlR("HIGH", "MID") : pickByLvlR("MID");
    const rLow = pickByLvlR("LOW");
    const fmtLvlR = (x) => (x.leagueLevel === "HIGH" ? "上位L" : (x.leagueLevel === "LOW" ? "下位・育成L" : "中堅L"));
    const buildIndieRetChoice = (icon, tObj, extraTag = "") => ({
      label: `${icon} ${tObj.name}（${tObj.league}・${fmtLvlR(tObj)}｜復帰注目度${tObj.scoutMult.toFixed(2)}倍${extraTag ? ` / ${extraTag}` : ""}）`,
      leagueMode: "JP_INDIE",
      teamKey: tObj.key,
      teamName: tObj.name,
      salary: 150,
      years: 1,
      total: 150,
      role: "独立L選手契約",
      value: tObj
    });
    const pickedRetObj = await triggerEvent({
      title: "🔥 日本独立リーグ：再起球団の選択（全6リーグ）",
      text: `${entryRouteText}を経て日本独立リーグからNPB復帰を目指します。\n※上位L（四国IL・BC）はレベル・注目度が高く復帰率に有利、下位L（九州アジア・関西独立・北海道FL）は試合で成績を残しやすい環境です。`,
      choices: [
        buildIndieRetChoice("🏆", rTop),
        buildIndieRetChoice("⚾", rMid),
        buildIndieRetChoice("🌱", rLow, "成績◎")
      ]
    });
    if (pickedRetObj && pickedRetObj.name) {
      indieTeam = pickedRetObj.name;
      retIndieProf = getIndieTeamProfile(indieTeam);
    }
    const retIndKey = retIndieProf.key || (pickedRetObj && pickedRetObj.key) || "TOKUSHIMA";
    player.leagueMode = "JP_INDIE";
    player.teamKey = retIndKey;
    player.indieOriginType = opts.indieOriginType || "PRO_RETURN";
    player.isIndieTrainee = false;
    player.indieYearsInRow = 1;
    player._indieMidCheckedThisYear = false;
    player.isIkusei = false;
    player.ikuseiType = "NONE";
    player.salary = 150;
    player.contractYearsLeft = 0;
    player.contractAnnualSalary = 0;
    player.isMultiYearContract = false;
    player.managerTrust = 54;
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentMonthlyStats = [];
    if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
    else player.seasonHighlights = [];
    recordCareerHighlight(`⚾ ${entryRouteText}を経て日本独立L（${indieTeam}・${retIndieProf.leagueLevelLabel || "中堅L"}）へ入団し、再起を図る。`);
    return {
      retired: false,
      enteredJpIndie: true,
      log: `<span style="color:#c2410c; font-weight:bold; font-size:14px;">🔥 【日本独立リーグ挑戦】 ${indieTeam}（${retIndieProf.league}・${retIndieProf.leagueLevelLabel}）へ入団しました！来季は独立L（全68試合）で1ヶ月ずつ／一括でNPB復帰を目指します！</span><br>`
    };
  }
  const targetLeagueLabel = indieCountry === "KR" ? "KBO" : (indieCountry === "TW" ? "CPBL" : "NPB");
  const indieCatLabel = indieCountry === "KR" ? "京畿道独立L(KBO復帰挑戦)" : (indieCountry === "TW" ? "台湾社会人・城市隊(CPBL挑戦)" : `独立リーグ(${retIndieProf.league || "JP"}・NPB復帰挑戦)`);
  const indiePlaceLabel = indieCountry === "KR" ? "韓国・京畿道独立リーグ" : (indieCountry === "TW" ? "台湾社会人・城市隊" : `独立リーグ(${retIndieProf.league || "JP"}・${retIndieProf.leagueLevelLabel || "中堅L"})`);
  if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const mainKeys = player.isPitcher ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];

  let indieYearsSpent = 0;
  while (true) {
    indieYearsSpent++;
    player.indieYearsInRow = indieYearsSpent;
    player.calendarYear = (player.calendarYear || 2027) + 1;
    player.age = (player.age || 24) + 1;

    // 独立リーグでの1年間の調整（若手〜中堅は一芸が微増、ベテランは現状維持〜微減）
    keys.forEach(k => {
      if ((player.age || 25) <= 28) {
        const up = mainKeys.includes(k) ? (Math.floor(Math.random() * 3) + 1) : Math.floor(Math.random() * 2);
        s[k] = Math.min(100, (s[k] || 0) + up);
      } else if ((player.age || 25) >= 33 && Math.random() < 0.45) {
        s[k] = Math.max(20, (s[k] || 0) - 1);
      }
    });

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const perfRoll = Math.random() + Math.max(-0.20, (avgStat - 48) * 0.015);
    const seasonRes = generateAmateurOrIndieSeasonRecord({
      category: indieCatLabel,
      yearLabel: `${player.calendarYear}年`,
      age: player.age,
      teamLabel: indieTeam,
      perfRoll,
      gamesBase: indieCountry === "TW" ? 45 : 68,
      isIndie: true,
      reqShift: retIndieProf.reqShift || 0
    });
    player.amateurRecords.push(seasonRes.record);

    const titleCount = seasonRes.titles.length;
    const titleStr = titleCount > 0 ? `\n【獲得タイトル】 🏆 ${seasonRes.titles.join(" / ")}` : "";
    recordCareerHighlight(`⚾ ${indiePlaceLabel}（${indieTeam}）でプレー（${seasonRes.summaryText}${titleCount > 0 ? ` / ${seasonRes.titles.join("・")}` : ""}）。`);

    const recInd = seasonRes.record || {};
    const indOpsRet = !player.isPitcher ? parseFloat(recInd.ops) : null;
    const indEraRet = player.isPitcher ? parseFloat(recInd.era) : null;
    const fromIndLg = `${indieCountry}_INDIE`;

    // 元NPB戦力外組限定：6〜7月（支配下登録期限7/31前）での圧倒的前半戦成績によるシーズン途中・NPB電撃復帰
    if (indieCountry === "JP" && hasNpbDraftOrPlayHistory(player)) {
      const midProbRet = Math.min(0.18, calculateCrossLeagueOfferChance(player, "NPB", {
        eventType: "INDIE_MIDSEASON_BUYOUT",
        fromLeague: fromIndLg,
        month: 7,
        indieOps: isNaN(indOpsRet) ? null : indOpsRet,
        indieEra: isNaN(indEraRet) ? null : indEraRet,
        indieLeagueLevel: retIndieProf.leagueLevel || "MID",
        hasIndieTitle: titleCount > 0
      }) * Math.min(1.12, retIndieProf.scoutMult || 1.0));
      const npbKeysMid = Object.keys(teamsData).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k));
      if (npbKeysMid.length > 0 && midProbRet > 0 && Math.random() < midProbRet) {
        const midTeamKey = npbKeysMid[Math.floor(Math.random() * npbKeysMid.length)];
        const midTeamName = teamsData[midTeamKey].name;
        const midIsIkusei = (avgStat <= 57 || (player.age || 25) < 30) && Math.random() < 0.65;
        const midSalary = midIsIkusei
          ? (Math.round((300 + Math.random() * 300) / 50) * 50)
          : Math.max(600, Math.min(3000, Math.round((600 + Math.max(0, avgStat - 48) * 90) / 50) * 50));
        const midKindLabel = midIsIkusei ? "育成選手契約" : "支配下選手契約";
        const midScout = typeof getPlayerScoutReason === "function" ? getPlayerScoutReason(player) : "圧倒的な実戦成績を評価";
        const acceptMidReturn = await showConfirmModal(
          `⚡ 【6〜7月 電撃オファー】 ${midTeamName}が支配下期限前に獲得打診！`,
          `独立リーグ【${indieTeam}】の前半戦で圧倒的な無双成績（${seasonRes.summaryText}）を残したあなたに対し、7月31日の支配下登録期限を前にNPB【${midTeamName}】がシーズン途中での電撃獲得オファーを提示しました！\n\n・契約形態: ${midKindLabel}（年俸 ${formatMoney(midSalary)}円）\n💬「${midScout}」`,
          `🚀 ${midTeamName}へシーズン途中・電撃復帰する！`,
          `🔥 独立Lでシーズンを完走してオフのオファーを待つ`
        );
        if (acceptMidReturn) {
          player.indieYearsInRow = 0;
          recordCareerHighlight(`⚡ 独立L前半戦での無双（${seasonRes.summaryText}）を受け、7月期限前に${midTeamName}へシーズン途中NPB電撃復帰！`);
          return {
            retired: false,
            fromIndieReturn: true,
            returnSourceLabel: `${indiePlaceLabel}（7月期限前・電撃復帰）`,
            indieTeamName: indieTeam,
            salary: midSalary,
            newTeam: midTeamKey,
            leagueMode: "NPB",
            isLocalAsianStay: false,
            isIkuseiContract: midIsIkusei
          };
        }
      }
    }

    // 独立リーグでの成績と能力・年齢から復帰オファー確率を計算（統一関数使用）
    const curAge = player.age || 25;
    const offProbRet = Math.min(targetLeagueLabel === "NPB" ? 0.35 : 0.95, calculateCrossLeagueOfferChance(player, targetLeagueLabel, {
      eventType: "INDIE_OFFSEASON_OFFER",
      fromLeague: fromIndLg,
      month: 11,
      indieOps: isNaN(indOpsRet) ? null : indOpsRet,
      indieEra: isNaN(indEraRet) ? null : indEraRet,
      indieLeagueLevel: retIndieProf.leagueLevel || "MID",
      hasIndieTitle: titleCount > 0
    }) * Math.min(1.12, retIndieProf.scoutMult || 1.0));
    const targetPool = indieCountry === "KR" ? kboTeamsData : (indieCountry === "TW" ? cpblTeamsData : teamsData);
    const availableTeams = targetLeagueLabel === "NPB"
      ? Object.keys(targetPool).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k))
      : Object.keys(targetPool);
    if (availableTeams.length > 0 && offProbRet > 0 && Math.random() < offProbRet) {
      const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
      const newTeamName = targetPool[newTeamKey].name;
      const isRehabIkuseiBand = (indieCountry === "JP" && targetLeagueLabel === "NPB") || (indieCountry === "KR" && targetLeagueLabel === "KBO");
      const isIkuseiContract = isRehabIkuseiBand && (avgStat <= 57 || curAge < 30)
        ? (Math.random() < 0.68)
        : ((avgStat < 52 && titleCount < 2) || (curAge >= 30 && titleCount < 2));
      const hasMajorOrNpbMainRet = (player.career1?.g || 0) >= 50 || titleCount >= 1;
      const offeredSalary = isIkuseiContract
        ? (indieCountry === "KR" ? 330 : (Math.round((300 + Math.random() * 300) / 50) * 50))
        : (targetLeagueLabel === "NPB"
          ? Math.max(600, Math.min(hasMajorOrNpbMainRet ? 3000 : 2000, Math.round((600 + titleCount * 250 + Math.max(0, avgStat - 48) * 90) / 50) * 50))
          : Math.max(600, Math.min(2000, Math.round((600 + titleCount * 200 + Math.max(0, avgStat - 48) * 70) / 50) * 50)));
      const contractKindLabel = isIkuseiContract ? (indieCountry === "TW" ? "自主培訓契約" : "育成選手契約") : "支配下選手契約";

      await showAlertModal(
        `🎉 ${indiePlaceLabel}から${targetLeagueLabel}復帰オファー！！`,
        `${indiePlaceLabel}【${indieTeam}】での1年間の奮闘がスカウトの目に留まり、【${newTeamName}】から獲得オファーが届きました！\n\n【今季成績（${player.age}歳）】 ${seasonRes.summaryText}${titleStr}\n【復帰先球団】 ${newTeamName}（${contractKindLabel} / 年俸${formatMoney(offeredSalary)}円）`,
        `${targetLeagueLabel}の舞台へ返り咲く！`,
        { policyKey: "tryout_and_career_path", forceShow: true }
      );
      player.indieYearsInRow = 0;
      return {
        retired: false,
        fromIndieReturn: true,
        returnSourceLabel: indiePlaceLabel,
        indieTeamName: indieTeam,
        salary: offeredSalary,
        newTeam: newTeamKey,
        leagueMode: targetLeagueLabel,
        isLocalAsianStay: indieCountry !== "JP",
        isIkuseiContract
      };
    }

    // NPB復帰が見送られた場合、統一関数でKBOアジア枠・CPBL外国人枠ステップアップを判定
    if (indieCountry === "JP") {
      const scoutInd = getPlayerScoutReason(player);
      const asianStepOffers = [];
      const kboStepP = calculateCrossLeagueOfferChance(player, "KBO", {
        eventType: "INDIE_OFFSEASON_OFFER",
        fromLeague: "JP_INDIE",
        month: 11,
        indieOps: isNaN(indOpsRet) ? null : indOpsRet,
        indieEra: isNaN(indEraRet) ? null : indEraRet
      });
      const cpblStepP = calculateCrossLeagueOfferChance(player, "CPBL", {
        eventType: "INDIE_OFFSEASON_OFFER",
        fromLeague: "JP_INDIE",
        month: 11,
        indieOps: isNaN(indOpsRet) ? null : indOpsRet,
        indieEra: isNaN(indEraRet) ? null : indEraRet
      });
      if (kboStepP > 0 && Math.random() < kboStepP) {
        asianStepOffers.push({
          label: `🇰🇷 【KBOアジアクォーター枠】 年俸上限3,000万円・144試合\n💬「${scoutInd}」`,
          value: "KBO_ASIA"
        });
      }
      if (cpblStepP > 0 && Math.random() < cpblStepP) {
        asianStepOffers.push({
          label: `🇹🇼 【CPBL外国人枠（洋將）】 年俸2,800〜5,000万円・120試合\n💬「${scoutInd}」`,
          value: "CPBL"
        });
      }
      if (asianStepOffers.length > 0) {
        const stepChoice = await triggerEvent({
          title: `🌏 【独立L→海外プロ】ステップアップオファー到着！`,
          text: `${indiePlaceLabel}【${indieTeam}】での活躍（${seasonRes.summaryText}${titleStr ? " / " + seasonRes.titles.join("・") : ""}）が海外スカウトに評価されました！\n❌ NPB球団からの支配下復帰オファーなし（理由：${curAge >= 27 ? "27歳以上の復帰枠狭き門のため" : "独立Lタイトル級実績待ちのため"}）`,
          choices: [
            ...asianStepOffers,
            { label: `🔥 独立リーグ（${indieTeam}）に残留してNPB復帰を目指す`, value: "stay" }
          ]
        });
        if (stepChoice === "KBO_ASIA" || stepChoice === "CPBL") {
          player.indieYearsInRow = 0;
          const asianRes = await enterAsianLeagueMode(stepChoice);
          if (asianRes && !asianRes.retired) return asianRes;
        }
      }
    }

    const indRetFarmOffers = typeof rollNpbFarmExpOffers === "function"
      ? rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age: player.age || 25 })
      : [];
    if ((player.age < 34 && indieYearsSpent < 3) || indRetFarmOffers.length > 0) {
      const stayIndieChoices = [];
      indRetFarmOffers.forEach(fo => {
        stayIndieChoices.push(buildNpbFarmExpOfferChoice(fo, { isNpbFarmExpOffer: true, ...fo }, { isProOrigin: typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player) }));
      });
      if (player.age < 34 && indieYearsSpent < 3) {
        stayIndieChoices.push({ label: `🔥 もう1年【${indieTeam}】で現役を続け、${targetLeagueLabel}復帰を目指す`, value: "continue" });
      }
      stayIndieChoices.push({ label: "⚾ ユニフォームを脱ぎ、現役引退を受け入れる", value: "retire" });
      const stayIndie = await triggerEvent({
        title: `😢 ${targetLeagueLabel}復帰ならず（${indiePlaceLabel}${indieYearsSpent}年目・${player.age}歳）`,
        text: `${indiePlaceLabel}【${indieTeam}】で1シーズンを戦いましたが、今季オフの${targetLeagueLabel}球団からの獲得オファーは届きませんでした…。${indRetFarmOffers.length > 0 ? "\nNPB2軍参加球団から獲得オファーが届いています！" : ""}\n\n【今季成績】 ${seasonRes.summaryText}${titleStr}\n\n来季の進路を選択してください。`,
        choices: stayIndieChoices
      });
      if (stayIndie && typeof stayIndie === "object" && stayIndie.isNpbFarmExpOffer && typeof enterNpbFarmExpansionLeague === "function") {
        player.indieYearsInRow = 0;
        const wasInOffWrapIndFarm = Boolean(player._inOffseasonWrap);
        const farmResInd = await enterNpbFarmExpansionLeague(player.age || 25, indiePlaceLabel, typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player), {
          teamKey: stayIndie.teamKey,
          salary: stayIndie.salary,
          preserveCareer: true,
          forceOriginType: (typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player)) ? "PRO_RETURN" : "AMATEUR"
        });
        if (wasInOffWrapIndFarm) player._skipOffseasonYearIncrementOnce = true;
        return farmResInd;
      }
      if (stayIndie === "continue") {
        continue;
      }
    } else {
      await showAlertModal(
        `😢 ${indiePlaceLabel}・${targetLeagueLabel}復帰断念（現役引退）`,
        `独立リーグ【${indieTeam}】でNPB復帰を目指して最後まで戦い抜きましたが、NPB球団からのオファーは届かず、現役引退を決断しました。\n\n【今季独立L成績（${player.age}歳）】 ${seasonRes.summaryText}${titleStr}`,
        "引退を受け入れる",
        { policyKey: "tryout_and_career_path", forceShow: true }
      );
    }

    return { retired: true, triedTryout: true };
  }
}

/**
 * NPB2軍参加球団（オイシックス新潟・ハヤテベンチャーズ静岡）からのオファーを各球団独立で確率抽選する共通ヘルパー。
 * @param {object} [p]
 * @param {object} [opts]
 * @returns {Array<object>}
 */
function rollNpbFarmExpOffers(p = player, opts = {}) {
  if (!p || typeof NPB_FARM_EXP_TEAMS === "undefined") return [];
  if (opts.suppressByNpbRegOffer) return [];
  const route = opts.route || "SENRYOKUGAI";
  const age = typeof opts.age === "number" ? opts.age : (p.age || 25);
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  if (hc === "KR" && p.militaryStatus === "PENDING") return [];

  const hasNpbHist = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(p);
  const isNpbEligible = hc === "JP" || hasNpbHist || p.studyAbroadLocalLeague === "NPB";
  if (!isNpbEligible) return [];

  const keys = typeof getStatKeys === "function" ? getStatKeys(Boolean(p.isPitcher)) : [];
  const s = p.stats || {};
  const pots = p.potentials || {};
  const ovr = typeof getPlayerOvr === "function"
    ? getPlayerOvr(p)
    : (keys.length > 0 ? Math.round(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length) : 45);
  const maxStat = keys.length > 0 ? Math.max(...keys.map(k => s[k] || 0)) : ovr;
  const potAvg = keys.length > 0 ? Math.round(keys.reduce((acc, k) => acc + (pots[k] || s[k] || 50), 0) / keys.length) : ovr;
  const has1stExp = ((p.career1?.g || 0) >= 30 || (p.career1?.ipOuts || 0) >= 60 || (p.totalTitles || 0) > 0);

  const excluded = new Set(Array.isArray(p.releasedByTeams) ? p.releasedByTeams : []);
  if (Array.isArray(opts.excludeTeams)) {
    opts.excludeTeams.forEach(k => { if (k) excluded.add(k); });
  }
  if (p.leagueMode === "NPB_FARM_EXP" && p.teamKey) {
    excluded.add(p.teamKey);
  }
  const eligibleFarmKeys = ["OISIX", "HAYATE"].filter(k => !excluded.has(k) && NPB_FARM_EXP_TEAMS[k]);
  if (eligibleFarmKeys.length === 0) return [];

  let baseProb = 0;
  if (route === "SENRYOKUGAI") {
    const ratesObj = opts.releaseRates || computeNpbSenryokugaiOfferRates(p);
    const totalFarmProb = Math.max(0, Math.min(0.95, ratesObj.farmExpOfferProb || 0));
    baseProb = eligibleFarmKeys.length >= 2
      ? (1 - Math.sqrt(1 - totalFarmProb))
      : totalFarmProb;
  } else if (route === "AMATEUR") {
    const scoutPt = typeof opts.scoutPoint === "number"
      ? opts.scoutPoint
      : ((typeof amateur !== "undefined" && amateur && typeof amateur.scoutPoint === "number") ? amateur.scoutPoint : 25);
    const hasTalent = scoutPt >= 26 || ovr >= 38 || maxStat >= 54 || potAvg >= 60 || Boolean(p.isGenius);
    if (!hasTalent) return [];
    baseProb = 0.16 + Math.min(0.14, Math.max(0, scoutPt - 26) * 0.004 + Math.max(0, ovr - 38) * 0.006 + (p.isGenius ? 0.04 : 0));
    baseProb = Math.max(0.16, Math.min(0.32, baseProb));
  } else if (route === "INDIE_OR_OVERSEAS_RETURN") {
    if (age > 36 || ovr < 35) return [];
    baseProb = 0.14 + Math.min(0.14, Math.max(0, ovr - 40) * 0.007 + (age <= 28 ? 0.04 : (age <= 31 ? 0.02 : 0)) + (has1stExp ? 0.02 : 0) - Math.max(0, age - 32) * 0.03);
    baseProb = Math.max(0.12, Math.min(0.28, baseProb)) * 0.60;
  } else if (route === "FARM_EXP_RELEASE") {
    if ((p.farmExpYearsInRow || 1) >= 2 || age >= 28 || ovr < 36) return [];
    baseProb = 0.04 + Math.max(0, ovr - 42) * 0.005 + (age <= 25 ? 0.02 : 0) - Math.max(0, age - 27) * 0.015;
    baseProb = Math.max(0.04, Math.min(0.12, baseProb)) * 0.60;
  }

  if (route !== "AMATEUR" && route !== "SENRYOKUGAI" && age >= 27 && (ovr < 52 || !has1stExp)) {
    baseProb *= (ovr < 52 && !has1stExp ? 0.35 : 0.50);
  }

  const offers = [];
  eligibleFarmKeys.forEach(teamKey => {
    const info = NPB_FARM_EXP_TEAMS[teamKey];
    if (!info) return;
    if (Math.random() >= Math.max(0, Math.min(0.95, baseProb))) return;

    let sal = 240;
    if (has1stExp) {
      const raw = 340 + Math.max(0, ovr - 42) * 7 + ((p.totalTitles || 0) > 0 ? 30 : 0) + Math.floor(Math.random() * 50);
      sal = Math.max(320, Math.min(480, Math.round(raw / 10) * 10));
    } else if (route === "AMATEUR") {
      const raw = 200 + Math.max(0, ovr - 35) * 7 + Math.floor(Math.random() * 50);
      sal = Math.max(200, Math.min(360, Math.round(raw / 10) * 10));
    } else {
      const raw = 220 + Math.max(0, ovr - 36) * 7 + Math.floor(Math.random() * 60);
      sal = Math.max(220, Math.min(400, Math.round(raw / 10) * 10));
    }

    const fullName = info.fullName || info.name;
    const divLabel = info.league === "E" ? "イースタン" : "ウエスタン";
    const scoutComment = route === "AMATEUR"
      ? `${divLabel}公式戦での実戦経験と素質を評価し獲得オファー`
      : (has1stExp
        ? `1軍での経験と実績を評価しNPB復帰への再起の場を提示`
        : `${divLabel}130試合の公式戦で実力をアピールしてほしい`);

    offers.push({
      teamKey,
      teamName: fullName,
      shortName: info.name,
      league: divLabel,
      leagueMode: "NPB_FARM_EXP",
      salary: sal,
      years: 1,
      rivalRating: typeof generateRivalRating === "function" ? Math.max(40, Math.min(62, generateRivalRating(false) - 4)) : 48,
      scoutComment,
      isNpbFarmExpOffer: true
    });
  });

  return offers;
}

/**
 * NPB2軍参加球団のオファーを統一3段カード表示用選択肢オブジェクトへ整形する。
 */
function buildNpbFarmExpOfferChoice(offer, valueOverride = null, extraOpts = {}) {
  const icon = offer.teamKey === "OISIX" ? "🍊" : "🌊";
  const divLabel = offer.league || (offer.teamKey === "OISIX" ? "イースタン" : "ウエスタン");
  const isProOrigin = extraOpts.isProOrigin !== undefined
    ? Boolean(extraOpts.isProOrigin)
    : Boolean(typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player));
  const roleLabel = extraOpts.role || (isProOrigin ? "NPB復帰挑戦(130試合)" : "ドラフト挑戦(130試合)");
  const comment = extraOpts.comment || offer.scoutComment || `${divLabel}公式戦でアピールを期待`;
  return {
    label: `${icon} ${offer.teamName}（単年 年俸${formatMoney(offer.salary)}円）\n💬「${comment}」`,
    teamKey: offer.teamKey,
    teamName: offer.teamName,
    leagueMode: "NPB_FARM_EXP",
    salary: offer.salary,
    years: 1,
    role: roleLabel,
    rivalRating: offer.rivalRating,
    styleTag: extraOpts.styleTag || `${divLabel}・単年契約`,
    value: valueOverride !== null ? valueOverride : offer
  };
}

/**
 * NPB2軍参加球団在籍時の「契約更新（残留） vs 戦力外（退団・クビ）」判定。
 */
function evaluateNpbFarmExpRelease(p = player, c2 = {}, opts = {}) {
  const isP = Boolean(p.isPitcher);
  const agePlayed = typeof opts.agePlayed === "number" ? opts.agePlayed : (p.age || 25);
  const farmExpYearNo = typeof opts.farmExpYearNo === "number" ? opts.farmExpYearNo : (p.farmExpYearsInRow || 1);
  const ovr = typeof opts.ovr === "number"
    ? opts.ovr
    : (typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 45);
  const isProNpbExp = (p.farmExpOriginType === "PRO_RETURN") || (typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(p));

  let isRetentionLine = false;
  let isPoorPerf = false;
  let isSevereSlump = false;
  const reasons = [];

  if (isP) {
    const g2 = c2.g || 0;
    const ip2 = (c2.ipOuts || 0) / 3;
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if ((ip2 >= 20 && !isNaN(era2) && era2 <= 3.40) || (g2 >= 35 && !isNaN(era2) && era2 <= 3.80)) {
      isRetentionLine = true;
    }
    if (g2 < 12 || ip2 < 15 || (!isNaN(era2) && era2 > 5.30)) {
      isPoorPerf = true;
      reasons.push(!isNaN(era2) && era2 > 5.30 ? `2軍防御率${era2.toFixed(2)}と投球内容が振るわなかったこと` : "2軍公式戦での登板機会僅少・アピール不足");
      if (g2 < 6 || ip2 < 8 || (!isNaN(era2) && era2 >= 6.50)) isSevereSlump = true;
    }
  } else {
    const g2 = c2.g || 0;
    const ab2 = c2.ab || 0;
    const r2 = calcRates(c2);
    const avg2 = parseFloat(r2.avg) || 0;
    const ops2 = parseFloat(r2.ops) || 0;
    if (ab2 >= 80 && (avg2 >= 0.275 || ops2 >= 0.740)) {
      isRetentionLine = true;
    }
    if (ab2 < 40 || (avg2 < 0.215 && ops2 < 0.590)) {
      isPoorPerf = true;
      reasons.push(ab2 < 40 ? "2軍公式戦での出場・打席機会が乏しかったこと" : `打率${r2.avg}・OPS${r2.ops}と打撃成績が低迷したこと`);
      if (ab2 < 20 || g2 < 20 || ops2 < 0.500) isSevereSlump = true;
    }
  }

  if (farmExpYearNo >= 2 && agePlayed >= 25) {
    return {
      isReleased: true,
      isRetentionLine: false,
      cutProb: 1.0,
      reason: `${agePlayed}歳でNPB2軍参入球団での在籍${farmExpYearNo}年目を迎え、NPB12球団入り・復帰には至らず構想外判断`
    };
  }
  if (agePlayed >= 28 && farmExpYearNo >= 1) {
    return {
      isReleased: true,
      isRetentionLine: false,
      cutProb: 1.0,
      reason: `${agePlayed}歳で1年以内にNPB復帰に至らず、NPB2軍参入球団の契約満了・退団判断`
    };
  }
  if (agePlayed <= 22) {
    isRetentionLine = true;
  }
  if (isRetentionLine) {
    return { isReleased: false, isRetentionLine: true, cutProb: 0, reason: "" };
  }

  let cutProb = 0;
  if (isPoorPerf) {
    cutProb += isSevereSlump ? 0.68 : 0.44;
  } else if (farmExpYearNo >= 2) {
    cutProb += 0.08;
  }

  const ageWall = isProNpbExp ? 32 : 26;
  if (farmExpYearNo >= 2 && agePlayed >= ageWall) {
    cutProb += farmExpYearNo >= 3 ? 0.60 : 0.36;
    if (agePlayed >= ageWall + 2) cutProb += 0.16;
    reasons.push(`在籍${farmExpYearNo}年を経て${agePlayed}歳となり、NPB12球団入り・復帰の目処が立たず世代交代対象となったこと`);
  } else if (agePlayed >= ageWall + 3) {
    cutProb += 0.26;
    reasons.push(`年齢面（${agePlayed}歳）とチーム若返り方針`);
  }

  if (ovr < 36) {
    cutProb += 0.15;
  }

  cutProb = Math.max(0, Math.min(0.95, cutProb));
  const isReleased = cutProb > 0 && Math.random() < cutProb;
  return {
    isReleased,
    isRetentionLine: false,
    cutProb,
    reason: reasons.slice(0, 2).join("、および") || "来季に向けたチーム編成・若返り方針による構想外判断"
  };
}

/**
 * NPB2軍参加球団から戦力外（退団）となった後の進路選択フロー。
 */
async function handleNpbFarmExpReleaseFlow(opts = {}) {
  const agePlayed = typeof opts.agePlayed === "number" ? opts.agePlayed : (player.age || 25);
  const teamName = opts.teamName || getTeamInfo(player.teamKey).name;
  const summaryText = opts.summaryText || "";
  const cutReason = opts.cutReason || "契約満了に伴う戦力外通告";
  const ovr = typeof opts.ovr === "number" ? opts.ovr : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 45);
  const isAmateurOrigin = player.farmExpOriginType !== "PRO_RETURN";
  const has1stExp = ((player.career1?.g || 0) >= 30 || (player.career1?.ipOuts || 0) >= 60 || (player.totalTitles || 0) > 0);
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const isKrMilBlocked = hc === "KR" && player.militaryStatus === "PENDING";

  const choices = [];
  // ① もう一方の2軍参加球団からの拾い上げオファー（低確率・未解雇球団のみ）
  const pickupOffers = rollNpbFarmExpOffers(player, { route: "FARM_EXP_RELEASE", age: agePlayed });
  pickupOffers.forEach(fo => {
    choices.push(buildNpbFarmExpOfferChoice(fo, { kind: "FARM_PICKUP", offer: fo }, {
      isProOrigin: !isAmateurOrigin,
      role: "拾い上げ移籍(130試合)",
      comment: `${teamName}退団を受け、もう一方の2軍球団で再起のチャンスを提示`
    }));
  });

  // ② 日本独立リーグ（BC/四国/九州等）への移籍・入団テスト
  if (agePlayed <= 36) {
    choices.push({
      label: "🔥 日本独立リーグ（BC・四国・九州等）への移籍・入団テストを受ける",
      value: "JP_INDIE"
    });
  }

  // ③ 海外リーグ挑戦（CPBL/KBO/LMB・能力基準を満たす場合）
  const asianPreviews = {};
  if (!isKrMilBlocked && agePlayed <= 36) {
    const scoutTxt = typeof formatCompactScoutReason === "function" && typeof getPlayerScoutReason === "function"
      ? formatCompactScoutReason(getPlayerScoutReason(player))
      : "海外での再起を評価";
    const hasClear1stFarmRel = (player.career1?.g || 0) >= 80 || (player.career1?.ipOuts || 0) >= 150 || (player.totalTitles || 0) > 0;
    const unprovenFarmDecay = (agePlayed >= 26 && agePlayed <= 29 && !hasClear1stFarmRel) ? 0.35 : 1.0;
    const kboElig = ovr >= 56 || hasClear1stFarmRel;
    if (kboElig && Math.random() < (ovr >= 56 ? 0.30 : 0.16) * unprovenFarmDecay && typeof buildAsianLeagueOfferPreview === "function") {
      const kboPrev = buildAsianLeagueOfferPreview("KBO");
      if (kboPrev) {
        asianPreviews.KBO = kboPrev;
        choices.push({
          label: `🇰🇷 【オファー有】${kboPrev.displayTeamName || `KBO・${kboPrev.teamName}`}（${kboPrev.shortSlot} / 単年 年俸${formatMoney(kboPrev.salary)}円）\n💬「${scoutTxt}」`,
          teamKey: kboPrev.teamKey,
          teamName: kboPrev.teamName,
          leagueMode: "KBO",
          salary: kboPrev.salary,
          years: 1,
          value: { kind: "ASIAN", route: "KBO" }
        });
      }
    }
    const cpblElig = ovr >= 56 || hasClear1stFarmRel;
    if (cpblElig && Math.random() < (ovr >= 56 ? 0.36 : 0.20) * unprovenFarmDecay && typeof buildAsianLeagueOfferPreview === "function") {
      const cpblPrev = buildAsianLeagueOfferPreview("CPBL");
      if (cpblPrev) {
        asianPreviews.CPBL = cpblPrev;
        choices.push({
          label: `🇹🇼 【オファー有】${cpblPrev.displayTeamName || `CPBL・${cpblPrev.teamName}`}（${cpblPrev.shortSlot} / 単年 年俸${formatMoney(cpblPrev.salary)}円）\n💬「${scoutTxt}」`,
          teamKey: cpblPrev.teamKey,
          teamName: cpblPrev.teamName,
          leagueMode: "CPBL",
          salary: cpblPrev.salary,
          years: 1,
          value: { kind: "ASIAN", route: "CPBL" }
        });
      }
    }
    if (ovr >= 46 || has1stExp || opts.goodPerf) {
      choices.push({ label: "🇲🇽 メキシカンリーグ（LMB）へ海外挑戦する", value: "MEXICO_LMB" });
    }
  }

  // ④ 現役引退
  if ((player.proYear || 0) > 0 && typeof getSecondCareerModalChoices === "function") {
    choices.push(...getSecondCareerModalChoices(player).choices);
  } else {
    choices.push({ label: "💼 このまま現役を引退する", value: "retire" });
  }

  const picked = await triggerEvent({
    title: `🚪 ${teamName}退団後の進路選択（${agePlayed}歳）`,
    text: `【${teamName}】から戦力外・退団を通告されました（${cutReason}）。\n\n【今季2軍成績】${summaryText}\n${pickupOffers.length > 0 ? "✨ もう一方のNPB2軍参加球団から拾い上げオファーが届いています！\n" : ""}今後の進路を選択してください。`,
    choices
  });

  if (picked && typeof picked === "object" && picked.kind === "FARM_PICKUP" && picked.offer) {
    const o = picked.offer;
    player.teamKey = o.teamKey;
    player.salary = o.salary;
    player.farmExpYearsInRow = 1;
    player.managerTrust = 50;
    if (typeof recordPlayerTeamMove === "function") recordPlayerTeamMove(false, true);
    if (typeof recordCareerHighlight === "function") {
      recordCareerHighlight(`🤝 ${teamName}を戦力外後、${o.teamName}から拾い上げオファーを受け移籍（年俸${formatMoney(o.salary)}円）。`);
    }
    return {
      action: "SIGNED_FARM_EXP",
      teamKey: o.teamKey,
      salary: o.salary,
      log: `<span style="color:#ea580c; font-weight:bold;">🤝 【2軍参加球団・拾い上げ移籍】 ${teamName}を戦力外後、${o.teamName}と契約しました（年俸${formatMoney(o.salary)}円）！</span><br>`
    };
  }

  if (picked === "JP_INDIE") {
    if (isAmateurOrigin && typeof amateur === "object" && amateur) {
      if (typeof amateur.scoutPoint !== "number") {
        amateur.scoutPoint = Math.max(20, Math.min(48, ovr - 8));
      }
      if (!Array.isArray(amateur.indTitles)) amateur.indTitles = [];
      if (!amateur.backgroundHistory) amateur.backgroundHistory = "NPB2軍参入→日本独立L";
    }
    const indRes = await simulateIndependentLeagueForNPBReturn({
      indieCountry: "JP",
      entryRoute: `${teamName}退団`,
      indieOriginType: isAmateurOrigin ? "AMATEUR" : "PRO_RETURN"
    });
    if (indRes && indRes.enteredJpIndie) {
      return { action: "ENTERED_JP_INDIE", log: indRes.log || "" };
    }
    return { action: "RETIRED", log: (indRes && indRes.log) || "" };
  }

  if (picked && typeof picked === "object" && picked.kind === "ASIAN") {
    const aRes = await enterAsianLeagueMode(picked.route, asianPreviews[picked.route] || null);
    if (aRes && !aRes.retired) {
      if (!aRes.alreadyApplied && typeof applyCrossLeagueTransition === "function") {
        applyCrossLeagueTransition(aRes.leagueMode, {
          teamKey: aRes.newTeam,
          salary: aRes.salary,
          years: 1,
          contractYearsLeft: 0,
          isIkusei: Boolean(aRes.isIkuseiContract),
          kboSlotType: aRes.kboSlotType,
          defaultKboForeignSlot: "ASIA_QUARTER",
          managerTrust: 54,
          resetRivalRating: true,
          resetTeamMoveCounts: true
        });
      }
      const newAsianName = getTeamInfo(player.teamKey).name;
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🌏 ${teamName}を退団後、${aRes.leagueMode}（${newAsianName}）へ海外挑戦！`);
      }
      return { action: "MOVED_PRO", log: aRes.log || `🌏 ${aRes.leagueMode}（${newAsianName}）へ移籍しました！<br>` };
    }
    return { action: "RETIRED", log: "" };
  }

  if (picked === "MEXICO_LMB") {
    const lmbRes = await simulateMexicanLeague(agePlayed);
    if (lmbRes && lmbRes.transferred) {
      return { action: "ENTERED_LMB", transferred: true, log: lmbRes.log || "" };
    }
    return { action: "RETIRED", log: (lmbRes && lmbRes.log) || "" };
  }

  if (typeof picked === "string" && typeof isSecondCareerChoiceValue === "function" && isSecondCareerChoiceValue(picked)) {
    applySecondCareerSelection(player, picked, `${teamName}戦力外通告`);
  }
  return { action: "RETIRED", log: "" };
}

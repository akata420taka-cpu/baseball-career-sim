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
  const isTwoWayCut = typeof isTwoWayActive === "function" && isTwoWayActive(player);
  const twBat1Cut = isTwoWayCut && typeof getTwoWayBatSeasonMetrics === "function"
    ? getTwoWayBatSeasonMetrics(player, player.batCurrent1)
    : null;
  const twBat2Cut = isTwoWayCut && typeof getTwoWayBatSeasonMetrics === "function"
    ? getTwoWayBatSeasonMetrics(player, player.batCurrent2)
    : null;
  const isTwoWay1stBatProtected = Boolean(
    twBat1Cut && (
      (twBat1Cut.pa >= 80 && twBat1Cut.ops >= 0.680)
      || (twBat1Cut.pa >= 150 && twBat1Cut.ops >= 0.640)
    )
  );
  const isTwoWayYoungBatProspect = Boolean(
    twBat1Cut && curAgeCut <= 26 && (
      twBat1Cut.batOvr >= 58
      || (twBat2Cut && twBat2Cut.pa >= 150 && twBat2Cut.ops >= 0.760)
    )
  );
  const applyTwoWayForeignCutGuard = (prob) => {
    if (!isTwoWayCut || prob <= 0) return prob;
    let pOut = prob;
    if (isTwoWay1stBatProtected) {
      pOut = Math.round(pOut * 0.25);
      if (twBat1Cut.pa >= 200 && twBat1Cut.ops >= 0.780) pOut = Math.min(pOut, 10);
    } else if (isTwoWayYoungBatProspect) {
      pOut = Math.round(pOut * 0.25);
    }
    return pOut;
  };
  const foreignAgePenalty = curAgeCut >= 35 ? Math.min(32, (curAgeCut - 34) * 8) : 0;
  let foreignDeclineCutBonus = 0;
  if (curAgeCut >= 35 && Array.isArray(player.history) && player.history.length > 0) {
    const prevH = player.history[player.history.length - 1];
    if (prevH && prevH.stats1) {
      const curOvrNow = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50);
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
    const guardedNpbForeignProb = applyTwoWayForeignCutGuard(npbForeignCutProb);
    return Math.random() * 100 < guardedNpbForeignProb;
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
    const guardedKboCutProb = applyTwoWayForeignCutGuard(kboCutProb);
    return Math.random() * 100 < guardedKboCutProb;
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
    else if (foreignDeclineCutBonus > 0 && !isTwoWay1stBatProtected && Math.random() * 100 < applyTwoWayForeignCutGuard(foreignDeclineCutBonus)) return true;
    cpblCutProb = applyTwoWayForeignCutGuard(cpblCutProb);
    return cpblCutProb > 0 && (Math.random() * 100 < cpblCutProb);
  }
  if (isTwoWay1stBatProtected) {
    player.benchStreakYears = 0;
    return false;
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
  const clamp01Cut = (v) => Math.max(0, Math.min(1, v));
  const isLocalProtectedLeague = player.leagueMode === "NPB" || player.leagueMode === "KBO" || player.leagueMode === "CPBL";
  const isCoreRegularProtected = player.isPitcher
    ? (player.pitcherRole === "SP" ? (c1Cur.ipOuts || 0) >= 330 : (c1Cur.g || 0) >= 48)
    : ((c1Cur.g || 0) >= 100 || curPa1 >= 340);
  const isNpbFirstTeamProtected = isLocalProtectedLeague && !player.isIkusei
    && isCoreRegularProtected && (curAgeCut <= 33 || maintainsFirstTeamPerf);
  const isNpbYoungFullProtected = isLocalProtectedLeague && !player.isIkusei
    && curAgeCut <= 23 && ((c1Cur.g || 0) >= 20);
  const isNpbYoungSuppressProtected = isLocalProtectedLeague && !player.isIkusei
    && curAgeCut <= 23 && ((c1Cur.g || 0) >= 10 || hasGoodFarmProspect);

  if (isNpbFirstTeamProtected || isNpbYoungFullProtected) {
    player.benchStreakYears = 0;
    return false;
  }

  const keys = getStatKeys(player.isPitcher);
  const rawAvgStat = Math.floor(keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length);
  const avgStat = isTwoWayCut && typeof getEffectivePlayerOvr === "function"
    ? Math.max(rawAvgStat, getEffectivePlayerOvr(player))
    : rawAvgStat;
  let fireProb = 0;

  const isCpblLocalCut = player.leagueMode === "CPBL";
  // 1軍出場量・成績・年齢に応じた連続グラデーション（階段・崖の解消）
  let usageRatioCut = 0;
  if (player.isPitcher) {
    if (player.pitcherRole === "SP") {
      const ipO = player.current1.ipOuts || 0;
      const zeroPoint = isCpblLocalCut ? 168 : 210;
      const bonusSpan = isCpblLocalCut ? 120 : 150;
      usageRatioCut = clamp01Cut(ipO / zeroPoint);
      if (ipO < zeroPoint) {
        fireProb += 38 * (1 - ipO / zeroPoint);
      } else {
        fireProb -= 28 * clamp01Cut((ipO - zeroPoint) / bonusSpan);
      }
    } else {
      const g1 = player.current1.g || 0;
      const zeroPoint = isCpblLocalCut ? 22 : 28;
      const bonusSpan = isCpblLocalCut ? 18 : 24;
      usageRatioCut = clamp01Cut(g1 / zeroPoint);
      if (g1 < zeroPoint) {
        fireProb += 43 * (1 - g1 / zeroPoint);
      } else {
        fireProb -= 32 * clamp01Cut((g1 - zeroPoint) / bonusSpan);
      }
    }
    const sampleWeightP = clamp01Cut(((player.current1.ipOuts || 0) - 12) / 54);
    if (sampleWeightP > 0 && !isNaN(curEra1)) {
      const perfDelta = Math.max(-1, Math.min(1, (4.35 - curEra1) / 1.65));
      fireProb -= perfDelta * (perfDelta > 0 ? 34 : 18) * sampleWeightP;
    }
  } else {
    const g1 = player.current1.g || 0;
    const zeroPoint = isCpblLocalCut ? 36 : 45;
    const bonusSpan = isCpblLocalCut ? 44 : 55;
    usageRatioCut = clamp01Cut(Math.max(g1 / zeroPoint, curPa1 / (zeroPoint * 3.0)));
    if (g1 < zeroPoint) {
      fireProb += 38 * (1 - g1 / zeroPoint);
    } else {
      fireProb -= 32 * clamp01Cut((g1 - zeroPoint) / bonusSpan);
    }
    const sampleWeightB = clamp01Cut((curPa1 - 15) / 65);
    if (sampleWeightB > 0) {
      const perfDelta = Math.max(-1, Math.min(1, (curBatRates1.ops - 0.635) / 0.135));
      fireProb -= perfDelta * (perfDelta > 0 ? 36 : 16) * sampleWeightB;
    }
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
  // ローカル支配下の若手〜中堅（24〜29歳）への1軍出場に応じた連続的な育成保護
  if (isLocalProtectedLeague && !player.isIkusei && curAgeCut >= 24 && curAgeCut <= 29 && usageRatioCut > 0.08) {
    const youthFactor = clamp01Cut((30 - curAgeCut) / 6);
    fireProb -= 38 * youthFactor * Math.min(1, usageRatioCut * 1.15);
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

  // NPB中堅期（26〜32歳）の見極め・世代交代圧（年齢×出場不足×通算実績薄の連続グラデーション）
  if (player.age >= 26 && player.age <= 32) {
    const ovrCutMid = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStat));
    const ageRampMid = clamp01Cut((player.age - 25) / 6);
    const shortageMid = clamp01Cut(1 - usageRatioCut);
    if (shortageMid > 0.05) {
      const hasActiveDraftAppeal = player.leagueMode === "NPB" && player.age <= 28 && proYr >= 3 && (player.salary || 0) < 5000 && ovrCutMid >= 54;
      if (hasActiveDraftAppeal) {
        fireProb -= 12 * shortageMid;
      } else {
        fireProb += (8 + 14 * ageRampMid) * shortageMid;
      }
    }
    const careerThinRatio = player.isPitcher
      ? clamp01Cut(1 - (player.career1?.ipOuts || 0) / 240)
      : clamp01Cut(1 - (player.career1?.g || 0) / 180);
    const recentHistMid = Array.isArray(player.history) ? player.history.slice(-2) : [];
    const hasRecentStrong1stMid = recentHistMid.some(h => h && h.stats1 && (player.isPitcher
      ? ((h.stats1.ipOuts || 0) >= 120 || (h.stats1.g || 0) >= 25)
      : ((h.stats1.g || 0) >= 50)));
    const rankTierMid = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
    if (!player.isIkusei && ovrCutMid <= 54 && careerThinRatio > 0.15 && !hasRecentStrong1stMid && (player.totalTitles || 0) === 0 && rankTierMid !== "SS" && rankTierMid !== "S") {
      const slumpingMid = !maintainsFirstTeamPerf ? 1.0 : 0.35;
      fireProb += (12 + 16 * ageRampMid) * careerThinRatio * Math.max(0.30, shortageMid) * slumpingMid;
    }
    const isMidAgeSlumpLowImpact = player.isPitcher
      ? ((c1Cur.g || 0) < 20 && (c1Cur.ipOuts || 0) < 90 && (isNaN(curEra1) || curEra1 >= 4.50))
      : ((c1Cur.g || 0) < 45 && ((c1Cur.g || 0) < 25 || (curPa1 >= 40 && curBatRates1.ops < 0.620)));
    const isThinCareerMidVet = player.isPitcher
      ? ((player.career1?.ipOuts || 0) < 240)
      : ((player.career1?.g || 0) < 180);
    if (!player.isIkusei && player.age >= 28 && isMidAgeSlumpLowImpact && isThinCareerMidVet && !hasRecentStrong1stMid && (player.totalTitles || 0) === 0) {
      fireProb += (player.age >= 30 ? 24 : 14);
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
  const isInjuryBenchHoldYear = (player.seasonInjuryGames || 0) >= 40 || (player.injuryGamesLeft || 0) >= 20;
  let isBenchRoleYear = false;
  let hasSpecialistValue = false;
  if (!player.isIkusei && !(player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") && !isInjuryBenchHoldYear) {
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
    if (isInjuryBenchHoldYear) {
      player.benchStreakYears = player.benchStreakYears || 0;
    } else {
      player.benchStreakYears = isBenchRoleYear ? ((player.benchStreakYears || 0) + 1) : 0;
    }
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
  const isTopARankCut = isLegendRankCut || rankTierCut === "A";
  if (isLegendRankCut) {
    fireProb -= 14;
  }
  // 32歳以上・非SS/S/Aランク（Bランク以下）で1軍極低稼働かつ能力/成績低迷時は戦力外判定を現実水準へ引き締め
  if (!isTopARankCut && !player.isIkusei && player.age >= 32 && !isInjuryBenchHoldYear && !(player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS")) {
    const isExtremeLowUse = player.isPitcher
      ? (player.pitcherRole === "SP" ? ((c1Cur.ipOuts || 0) < 90) : ((c1Cur.g || 0) < 15))
      : (curPa1 < 80 && !hasSpecialistValue);
    const isDeclinedOrPoor = avgStat < 55 || (player.isPitcher ? (!isNaN(curEra1) && curEra1 >= 4.50) : (curPa1 >= 20 && curBatRates1.ops < 0.650));
    if (isExtremeLowUse && isDeclinedOrPoor) {
      fireProb += (player.age >= 33 ? 25 : 20);
    }
  }

  let hasSevereVeteranSlump = false;
  if (player.isPitcher) {
    if (player.age >= 32 && !isNaN(curEra1) && curEra1 >= 4.60 && (c1Cur.ipOuts || 0) >= 60) {
      hasSevereVeteranSlump = true;
      fireProb += (isLegendRankCut ? 6 : 14);
    }
    if (proYr >= 4 && (c1Cur.ipOuts || 0) < 150 && (c1Cur.g || 0) < 25) {
      fireProb += 6 * clamp01Cut((proYr - 3) / 2);
    }
    if (!hasSevereVeteranSlump && (c1Cur.ipOuts >= 270 || c1Cur.g >= 40)) {
      fireProb = 0;
    } else if ((c1Cur.ipOuts >= 150 || c1Cur.g >= 25) && !isNaN(curEra1) && curEra1 <= 3.60) {
      fireProb = 0;
    }
  } else {
    const ops1 = curBatRates1.ops;
    const avg1 = curBatRates1.avg;
    const isDefOrCatcherVet = player.posKey === "C" || (player.stats.defense || 0) >= 72;
    if (player.age >= 32 && curPa1 >= 120 && ops1 < 0.625 && !isDefOrCatcherVet) {
      hasSevereVeteranSlump = true;
      fireProb += (isLegendRankCut ? 6 : 14);
    }
    if (proYr >= 4 && curPa1 < 180 && !hasSpecialistValue) {
      fireProb += 6 * clamp01Cut((proYr - 3) / 2);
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

  // ポストシーズン（CS/日本シリーズ/MLB PS等）好投・活躍選手への戦力外プロテクト
  if (fireProb > 0 && Array.isArray(player.psHistory) && player.psHistory.length > 0) {
    const curYrPs = player.calendarYear || 0;
    const curPsEntry = player.psHistory.find(e => e && e.year === curYrPs && e.stats);
    const prevPsEntry = player.psHistory.find(e => e && e.year === (curYrPs - 1) && e.stats);
    const evalPsProtectLevel = (entry) => {
      if (!entry || !entry.stats) return 0;
      const ps = entry.stats;
      const hasMvp = Array.isArray(entry.titles) && entry.titles.some(t => /MVP/i.test(String(t)));
      if (player.isPitcher) {
        const ipO = ps.ipOuts || 0;
        const eraPs = ipO > 0 ? ((ps.er || 0) * 27 / ipO) : 99;
        if (hasMvp || (ipO >= 27 && eraPs <= 1.80)) return 2; // 絶対保護（当年）
        if ((ipO >= 27 && eraPs <= 2.60) || (ipO >= 15 && eraPs <= 2.00 && ((ps.w || 0) >= 1 || (ps.sv || 0) >= 1 || (ps.hld || 0) >= 2))) return 1;
      } else {
        const abPs = ps.ab || 0;
        const paPs = abPs + (ps.bb || 0) + (ps.hbp || 0) + (ps.sf || 0);
        const tbPs = (ps.h || 0) + (ps.doubles || 0) + (ps.triples || 0) * 2 + (ps.hr || 0) * 3;
        const obpPs = paPs > 0 ? ((ps.h || 0) + (ps.bb || 0) + (ps.hbp || 0)) / paPs : 0;
        const slgPs = abPs > 0 ? tbPs / abPs : 0;
        const opsPs = obpPs + slgPs;
        if (hasMvp || (paPs >= 20 && opsPs >= 0.950)) return 2;
        if ((paPs >= 16 && opsPs >= 0.820) || (ps.hr || 0) >= 2) return 1;
      }
      return 0;
    };
    const curPsLv = evalPsProtectLevel(curPsEntry);
    const prevPsLv = evalPsProtectLevel(prevPsEntry);
    if (curPsLv === 2) {
      fireProb = Math.max(0, Math.round(fireProb * 0.55) - 8);
    } else if (curPsLv === 1) {
      fireProb = Math.max(0, Math.round(fireProb * 0.72) - 4);
    } else if (prevPsLv >= 1) {
      fireProb = Math.max(0, fireProb - 6);
    }
  }

  // 育成から支配下昇格した直後のシーズン（1年目）で2軍好成績または1軍出場実績がある場合の戦力外軽減
  if (
    fireProb > 0
    && player.leagueMode === "NPB"
    && !player.isIkusei
    && player.lastPromotedProYear
    && (player.proYear || 1) <= player.lastPromotedProYear
    && (player.age || 25) <= 30
  ) {
    const c2Promo = player.current2 || {};
    let hasStrongFarmPromo = false;
    if (player.isPitcher) {
      const ipO2 = c2Promo.ipOuts || 0;
      const era2 = ipO2 > 0 ? ((c2Promo.er || 0) * 27 / ipO2) : 99;
      hasStrongFarmPromo = ipO2 >= 90 && era2 <= 3.10;
    } else {
      const ab2 = c2Promo.ab || 0;
      const r2Promo = ab2 >= 120 && typeof calcRates === "function" ? calcRates(c2Promo) : null;
      const ops2 = r2Promo ? (parseFloat(r2Promo.ops) || 0) : 0;
      const avg2 = r2Promo ? (parseFloat(r2Promo.avg) || 0) : 0;
      hasStrongFarmPromo = ab2 >= 120 && (ops2 >= 0.740 || avg2 >= 0.275 || (player.posKey === "C" && ops2 >= 0.700));
    }
    if (hasStrongFarmPromo) {
      fireProb = Math.max(0, Math.round(fireProb * 0.50) - 8);
    } else if ((c1Cur.g || 0) >= 15) {
      fireProb = Math.max(0, Math.round(fireProb * 0.72) - 5);
    }
  }

  let smoothFireProb = Math.max(0, Math.min(98, (fireProb - 18) * 1.15));
  if (isTwoWayYoungBatProspect) {
    smoothFireProb = Math.round(smoothFireProb * 0.25);
  }
  if (isNpbYoungSuppressProtected) {
    const suppressedProb = Math.max(0, Math.min(12, Math.round(smoothFireProb * 0.22)));
    return suppressedProb > 0 && (Math.random() * 100 < suppressedProb);
  }
  return (smoothFireProb > 0 && Math.random() * 100 < smoothFireProb);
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
 * 戦力外・自由契約後の獲得オファー時に、打撃/守備/代走特化や実績枠などの評価理由を返す（表示用）。
 * 既存の判定ロジックには影響しない。
 * @param {object} [p]
 * @returns {{ tag: string, text: string }}
 */
function getSenryokugaiPickupEvalReason(p = player) {
  if (!p || !p.stats) {
    return { tag: "適性評価", text: "戦力補強の適性を評価して獲得打診" };
  }
  const st = p.stats;
  const isP = Boolean(p.isPitcher);
  if (!isP) {
    const cVal = st.contact || 0;
    const pVal = st.power || 0;
    const eVal = st.eye || 0;
    const dVal = st.defense || 0;
    const aVal = st.arm || 0;
    const sVal = st.speed || 0;
    const bat3Avg = (cVal + pVal + eVal) / 3;
    const posStr = String(p.posName || p.position || "");
    const isCatcher = /捕|C/.test(posStr);
    const isPremiumDefPos = isCatcher || /遊|SS|二|2B|中|CF/.test(posStr);

    if (bat3Avg >= 58 || (pVal >= 66 && cVal >= 50) || pVal >= 76) {
      return { tag: "代打・DH評価", text: "代打・DHの切り札としての打撃力を評価" };
    }
    if ((isCatcher && dVal >= 64 && aVal >= 62) || (isPremiumDefPos && dVal >= 68)) {
      return {
        tag: "守備力評価",
        text: isCatcher ? "捕手としての守備力と送球面を買われて獲得" : "二遊間・センターラインの守備力を買われて獲得"
      };
    }
    if (dVal >= 70 && (sVal >= 62 || aVal >= 68)) {
      return { tag: "守備力評価", text: "堅実な守備力と守備範囲を買われて獲得" };
    }
    if (sVal >= 74) {
      return { tag: "代走特化評価", text: "代走・機動力のスペシャリストとして評価" };
    }
  } else {
    const vel = st.velocity || 0;
    const brk = st.breaking || 0;
    const ctl = st.control || 0;
    const stam = st.stamina || 0;
    if (vel >= 75) {
      return { tag: "球威評価", text: "球威あるストレートを救援要員として評価" };
    }
    if (brk >= 75) {
      return { tag: "変化球評価", text: "キレのある変化球を中継ぎ・ワンポイントとして評価" };
    }
    if (ctl >= 72 && stam >= 65) {
      return { tag: "投球術評価", text: "安定した制球力と試合を作る投球術を評価" };
    }
  }

  const tierInfo = classifyNpbReleaseTier(p);
  if (tierInfo.isEliteVeteran || (p.totalTitles || 0) > 0) {
    return { tag: "実績枠評価", text: "タイトル歴・豊富な1軍実績を買われて実績枠で評価" };
  }
  if (tierInfo.hasRecent1stExp || tierInfo.hasGoodRecent1st) {
    return { tag: "1軍経験評価", text: "直近の1軍実戦経験と即戦力性を評価" };
  }
  if (tierInfo.isMonsterFarm || tierInfo.hasGoodFarm) {
    return { tag: "ファーム好調", text: "2軍での好成績と復調気配を評価" };
  }
  if ((p.age || 25) <= 24) {
    return { tag: "将来性評価", text: "若さと伸びしろを買われて再生・育成枠で評価" };
  }
  const fallback = typeof getPlayerScoutReason === "function"
    ? formatCompactScoutReason(getPlayerScoutReason(p))
    : "実力とチーム適性を評価し獲得打診";
  return { tag: "適性評価", text: fallback };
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
  const rawOvr = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(p) : (typeof getPlayerOvr === "function" ? getPlayerOvr(p) : Math.round(avgStat));
  let ovr = rawOvr;
  if (!isP && p?.stats) {
    const st = p.stats;
    const cVal = st.contact || 0, pVal = st.power || 0, eVal = st.eye || 0;
    const dVal = st.defense || 0, aVal = st.arm || 0, sVal = st.speed || 0;
    const bat3Avg = (cVal + pVal + eVal) / 3;
    const posStr = String(p.posName || p.position || "");
    const isCatcher = /捕|C/.test(posStr);
    const isPremiumDefPos = isCatcher || /遊|SS|二|2B|中|CF/.test(posStr);
    let batSpecOvr = rawOvr;
    if (bat3Avg >= 58 || (pVal >= 66 && cVal >= 50)) {
      batSpecOvr = Math.round(bat3Avg * 0.88);
    }
    let defSpecOvr = rawOvr;
    if ((isCatcher && dVal >= 64 && aVal >= 62) || (isPremiumDefPos && dVal >= 68) || (dVal >= 70 && sVal >= 62) || (sVal >= 74 && dVal >= 56)) {
      const defBase = isCatcher
        ? (dVal * 0.60 + aVal * 0.40)
        : Math.max(dVal * 0.60 + aVal * 0.20 + sVal * 0.20, sVal * 0.65 + dVal * 0.35);
      defSpecOvr = Math.round(defBase * (isPremiumDefPos ? 0.84 : 0.78));
    }
    const maxSpecBoost = (p.age || 25) >= 37 ? 7 : 11;
    ovr = Math.min(rawOvr + maxSpecBoost, Math.max(rawOvr, batSpecOvr, defSpecOvr));
  }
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

  // 1. 直近2年以内の活躍実績（'S' / 'A' / 'none'）共通判定＆オファー率補正
  const recentPerf = typeof evaluateRecentTopLeaguePerformance === "function"
    ? evaluateRecentTopLeaguePerformance(p, { targetLeague: "NPB" })
    : { bestRawRank: "none", bestEffectiveRank: "none", hasRecentAOrS: false, offerRateBonus: 0, regPriorityBoost: 0 };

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

  if (recentPerf.offerRateBonus > 0) {
    const maxRegCap = age >= 35 ? (isEliteVeteran ? 0.36 : 0.24) : 0.82;
    regOfferProb = Math.min(maxRegCap, regOfferProb + recentPerf.offerRateBonus);
  }

  // ② NPB他球団・育成獲得オファー確率（MLB経歴による育成禁止時は0）
  let ikOfferProb = 0;
  const forbidIkusei = typeof isNpbIkuseiForbiddenByMlbPedigree === "function" && isNpbIkuseiForbiddenByMlbPedigree(p);
  const dRankIk = Number(p?.initialDraftRank ?? p?.draftRank);
  const isHighDraftPedigree = !isNaN(dRankIk) && dRankIk >= 1 && dRankIk <= 2;
  const hasPast1stTrackForIk = hasRecent1stExp || recentPerf.hasRecentAOrS || regularLv >= 1 || ((p?.career1?.g || 0) >= 120 || (p?.career1?.ipOuts || 0) >= 300);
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
    if (hasIkuseiPickupHook && tier !== "E" && age < 35) {
      const vetIkScale = age >= 32 ? 0.45 : (age >= 30 ? 0.70 : 1.0);
      if (isHighDraftPedigree) ikOfferProb += 0.08 * vetIkScale;
      if (hasPast1stTrackForIk) ikOfferProb += 0.08 * vetIkScale;
      if (hasClearSpecialist) ikOfferProb += 0.10 * vetIkScale;
      if (ovr >= 43 && age <= 31) ikOfferProb = Math.max(ikOfferProb, 0.16);
      ikOfferProb = Math.min(age >= 32 ? 0.14 : 0.42, ikOfferProb);
    }
    if (tier === "E" || age >= 35) {
      ikOfferProb = (hasLongInj && recentPerf.hasRecentAOrS && ovr >= 50) ? 0.12 : 0;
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

    // 支配下オファー：1軍実績組中心で 5〜12%（直近1〜2年活躍実績があれば上乗せ）、実績なし育成は 0〜2%
    if (has1stExpIkM || recentPerf.hasRecentAOrS) {
      let rProb = 0.06;
      if (hasGoodRecent1st || isEliteVeteran || regularLv >= 1) rProb += 0.03;
      if (hasGoodFarmForIkM) rProb += 0.02;
      if (ovr >= 52) rProb += 0.01;
      if (recentPerf.offerRateBonus > 0) rProb += recentPerf.offerRateBonus * 0.45;
      const maxIkMRegCap = age >= 35 ? 0.16 : 0.28;
      regOfferProb = Math.max(0.05, Math.min(maxIkMRegCap, rProb));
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

  // NPB外国人枠の戦力外選手は他球団でも外国人枠を消費するため、NPB国内の支配下・育成オファー率のみディスカウント（海外・マイナーオファーは下げない）
  const isForeignNpbCut = Boolean(
    p && p.leagueMode === "NPB" &&
    typeof isForeignPlayerInLeague === "function" &&
    isForeignPlayerInLeague(p, "NPB")
  );
  if (isForeignNpbCut) {
    if (recentPerf.hasRecentAOrS) {
      regOfferProb *= 0.72;
      ikOfferProb *= (age <= 26 ? 0.55 : 0.15);
    } else if (hasGoodRecent1st) {
      regOfferProb *= 0.52;
      ikOfferProb *= (age <= 26 ? 0.45 : 0.12);
    } else {
      regOfferProb *= 0.36;
      ikOfferProb *= (age <= 26 ? 0.35 : 0.08);
    }
  }

  // 複数回戦力外・育成落ち歴がある非主力選手はNPB他球団からの再獲得確率を減衰（30代での過度な延命を抑制）
  if (!isCutByReductionLimit && !recentPerf.hasRecentAOrS && !isEliteVeteran) {
    const releasedTeamCnt = Array.isArray(p?.releasedByTeams) ? p.releasedByTeams.length : 0;
    const recentRelCnt = Array.isArray(p?.recentReleaseYears)
      ? p.recentReleaseYears.filter(y => ((p.calendarYear || 0) - Number(y || 0)) <= 3).length
      : 0;
    const ikDemoteCnt = Number(p?.ikuseiDemotionCount) || 0;
    if (releasedTeamCnt >= 3 || recentRelCnt >= 2) {
      regOfferProb *= (age >= 32 ? 0.25 : 0.45);
      ikOfferProb *= (age >= 32 ? 0.20 : 0.50);
    } else if (releasedTeamCnt >= 2 || ikDemoteCnt >= 2) {
      regOfferProb *= (age >= 32 ? 0.50 : 0.72);
      ikOfferProb *= (age >= 32 ? 0.45 : 0.75);
    }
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
  const preRegWeight = recentPerf.bestEffectiveRank === "S"
    ? 0.72
    : (recentPerf.bestEffectiveRank === "A" ? 0.65 : (tier === "A" ? 0.60 : 0.45));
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
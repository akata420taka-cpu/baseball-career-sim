function evaluateOffseasonIkuseiStatus(p = player, farmStats = {}) {
  ensureIkuseiState(p);
  const isP = Boolean(p.isPitcher);
  const ovr = getPlayerOvr(p);
  const specialistReason = checkSpecialistTrait(p);
  const ikYears = p.ikuseiYears || 1;
  if (typeof p.totalIkuseiYears !== "number" || p.totalIkuseiYears < ikYears) {
    p.totalIkuseiYears = ikYears;
  }
  const totalIkYears = p.totalIkuseiYears;
  const isFormerShihaikaIkusei = Boolean(
    p.wasShihaika ||
    p.ikuseiType === "REHAB" ||
    p.ikuseiType === "DEMOTED_VETERAN" ||
    p.ikuseiType === "DEMOTED" ||
    p.ikuseiType === "LAST_CHANCE"
  );
  const isThreeYearRule = !isFormerShihaikaIkusei && ikYears >= 3;
  const isAutoFreeAgentOct31Target = p.leagueMode === "NPB" && (isFormerShihaikaIkusei ? ikYears >= 1 : ikYears >= 3);
  const bgText = (amateur && amateur.backgroundHistory) || "高卒";
  const isHighSchool = bgText === "高卒";

  let farmAvgVal = null;
  let farmOpsVal = null;
  let farmEraVal = null;
  let farmAb = 0;
  let farmIpOuts = 0;
  if (!isP) {
    farmAb = farmStats.ab || 0;
    if (farmAb >= 30) {
      const r2Auto = calcRates(farmStats);
      farmAvgVal = parseFloat(r2Auto.avg) || 0;
      farmOpsVal = parseFloat(r2Auto.ops) || 0;
    }
  } else {
    farmIpOuts = farmStats.ipOuts || 0;
    if (farmIpOuts >= 30) {
      const e2Auto = parseFloat(calcPitcherRates(farmStats).era);
      farmEraVal = isNaN(e2Auto) ? null : e2Auto;
    }
  }

  let baseFarmPerfBand = "POOR";
  if (!isP) {
    const hasGoodBatBase = (farmAb >= 30 && ((farmAvgVal !== null && farmAvgVal >= 0.260) || (farmOpsVal !== null && farmOpsVal >= 0.720))) || Boolean(specialistReason);
    const hasAvgBatBase = !hasGoodBatBase && farmAb >= 30 && farmAvgVal !== null && farmAvgVal >= 0.225;
    baseFarmPerfBand = hasGoodBatBase ? "GOOD" : (hasAvgBatBase ? "AVERAGE" : "POOR");
  } else {
    const hasGoodPitBase = (farmIpOuts >= 30 && farmEraVal !== null && farmEraVal <= 3.30) || Boolean(specialistReason);
    const hasAvgPitBase = !hasGoodPitBase && farmIpOuts >= 30 && farmEraVal !== null && farmEraVal <= 4.30;
    baseFarmPerfBand = hasGoodPitBase ? "GOOD" : (hasAvgPitBase ? "AVERAGE" : "POOR");
  }

  const calcNextIkuseiSalary = (targetP, perfBand = baseFarmPerfBand) => {
    if (targetP.ikuseiType === "REHAB") {
      return Math.max(450, Math.round(((targetP.salary || 450) * 0.8) / 50) * 50);
    }
    if (targetP.ikuseiType === "DEMOTED_VETERAN" || targetP.ikuseiType === "DEMOTED") {
      return Math.max(400, Math.round(((targetP.salary || 450) * 0.85) / 20) * 20);
    }
    const raise = perfBand === "GOOD" ? 20 : (perfBand === "AVERAGE" ? 10 : 0);
    if (targetP.ikuseiType === "TRANSFER") {
      return Math.min(450, (targetP.salary || 350) + raise);
    }
    return Math.min(400, (targetP.salary || 270) + raise);
  };

  // NPB「10月末 自動自由契約」対象（DRAFT/未支配下移籍は3年目〜、元支配下育成移行組は1年目〜）
  if (isAutoFreeAgentOct31Target) {
    const isRehab = p.ikuseiType === "REHAB";
    const isRecoveredRehab = (p.injuryGamesLeft || 0) === 0;
    let farmPerfBand = "POOR";
    if (!isP) {
      const hasGoodBat = (farmAb >= 30 && ((farmAvgVal !== null && farmAvgVal >= 0.260) || (farmOpsVal !== null && farmOpsVal >= 0.720))) || Boolean(specialistReason);
      const hasAvgBat = !hasGoodBat && farmAb >= 30 && farmAvgVal !== null && farmAvgVal >= 0.225;
      farmPerfBand = hasGoodBat ? "GOOD" : (hasAvgBat ? "AVERAGE" : "POOR");
    } else {
      const hasGoodPit = (farmIpOuts >= 30 && farmEraVal !== null && farmEraVal <= 3.30) || Boolean(specialistReason);
      const hasAvgPit = !hasGoodPit && farmIpOuts >= 30 && farmEraVal !== null && farmEraVal <= 4.30;
      farmPerfBand = hasGoodPit ? "GOOD" : (hasAvgPit ? "AVERAGE" : "POOR");
    }

    let promoProb = 0;
    let releaseProb = 0;
    let tierLabel = "";
    if (isRehab) {
      // REHAB：完治済み＋2軍好成績/高OVRはオフ支配下復帰率を現実水準(28〜38%)へ引き上げ、治療継続中は育成再契約中心(95%)
      if (isRecoveredRehab) {
        if (ovr >= 58 && farmPerfBand === "GOOD") promoProb = 0.38;
        else if (farmPerfBand === "GOOD" || ovr >= 54) promoProb = 0.28;
        else promoProb = 0.06;
      } else {
        promoProb = 0;
      }
      releaseProb = isRecoveredRehab ? 0.03 : 0.05;
      tierLabel = "REHAB";
    } else if (ikYears >= 4 && farmPerfBand !== "GOOD") {
      // 4年目以降の停滞：同球団育成再契約 20〜35%、見送り 65〜80%
      promoProb = 0;
      releaseProb = 0.72;
      tierLabel = "STAGNANT_4PLUS";
    } else if (farmPerfBand === "GOOD") {
      // 元支配下育成移行組の早期好成績はオフ支配下復帰率を引き上げ(22%)、育成3年目組は現実水準(8%)を維持
      if (isFormerShihaikaIkusei && ikYears <= 2 && ovr >= 52) {
        promoProb = 0.22;
        releaseProb = 0.03;
      } else {
        promoProb = ikYears >= 4 ? 0.05 : 0.08;
        releaseProb = ikYears >= 4 ? 0.35 : 0.04;
      }
      tierLabel = "GOOD";
    } else if (farmPerfBand === "AVERAGE") {
      // 3年目・2軍平凡：同球団育成再契約 60〜70%、見送り 30〜40%
      promoProb = 0;
      releaseProb = 0.35;
      tierLabel = "AVERAGE";
    } else {
      // 3年目・2軍低迷（強化練習期間のまま2軍未到達ならさらに厳格化）
      promoProb = 0;
      releaseProb = (p.farmStep === "SAN_GUN") ? 0.85 : 0.72;
      tierLabel = "POOR";
    }

    const roll = Math.random();
    if (roll < promoProb) {
      const promoSalary = isRehab ? (p.salary || 500) : Math.max(500, p.salary || 500);
      return {
        action: "OFFER_AUTO_FA_PROMOTE",
        teamDecision: "PROMOTE",
        tierLabel,
        farmPerfBand,
        isThreeYearRule,
        isAutoFreeAgentOct31: true,
        farmAvg: farmAvgVal,
        farmOps: farmOpsVal,
        farmEra: farmEraVal,
        farmAb,
        farmIpOuts,
        specialistReason,
        ovr,
        promoSalary,
        newSalary: promoSalary,
        newNumber: p.previousUniformNumber || null,
        message: `育成${ikYears}年目の10月末自動自由契約を経て、現球団から来季の支配下${isRehab ? "復帰" : "昇格"}契約（推定年俸${formatMoney(promoSalary)}円）が提示されました！`
      };
    }

    if (roll < promoProb + releaseProb) {
      const releaseMsg = isRehab
        ? `リハビリ育成契約${ikYears}年目の10月末自動自由契約を経て、球団から来季の再契約を見送る（実質戦力外）旨を通告されました。`
        : `育成${ikYears}年目の10月末自動自由契約公示にあたり、2軍成績・チーム構想から球団は来季の再契約を見送り（実質戦力外）としました。`;
      return {
        action: "RELEASE_IKUSEI",
        teamDecision: "NON_TENDER",
        tierLabel,
        farmPerfBand,
        isThreeYearRule,
        isAutoFreeAgentOct31: true,
        newSalary: 0,
        newNumber: p.uniformNumber,
        message: releaseMsg
      };
    }

    const nextSalaryAuto = calcNextIkuseiSalary(p, farmPerfBand);
    return {
      action: "RENEW_IKUSEI",
      teamDecision: "IKUSEI_RESIGN",
      tierLabel,
      farmPerfBand,
      isThreeYearRule,
      isAutoFreeAgentOct31: true,
      farmAvg: farmAvgVal,
      farmOps: farmOpsVal,
      farmEra: farmEraVal,
      farmAb,
      farmIpOuts,
      specialistReason,
      ovr,
      newSalary: nextSalaryAuto,
      newNumber: p.uniformNumber,
      message: (isRehab && !isRecoveredRehab)
        ? `リハビリ治療継続（完治まで残り${p.injuryGamesLeft}試合）のため、規約による10月末自由契約を経て同球団から育成再契約（背番号${p.uniformNumber}・年俸${formatMoney(nextSalaryAuto)}円）を打診されています。`
        : `規約による10月末の自動自由契約公示にあたり、同球団から育成再契約（背番号${p.uniformNumber}・年俸${formatMoney(nextSalaryAuto)}円）の打診を受けています。`
    };
  }

  let goodFarm = false;
  let poorFarm = false;
  if (!isP) {
    const ab = farmStats.ab || 0;
    const r2 = calcRates(farmStats);
    const avg = parseFloat(r2.avg) || 0;
    const ops = parseFloat(r2.ops) || 0;
    const sb = farmStats.sb || 0;
    const normPosIk = resolveEvalPosKey(p);
    const isUpMidIk = ["C", "SS", "2B", "CF"].includes(normPosIk);
    const uzr2Ik = farmStats.uzr || 0;
    const obp2Ik = parseFloat(r2.obp) || 0;
    const isDefGoodFarm = ab >= 60 && (ops >= 0.630 || avg >= 0.240)
      && ((p.stats.defense || 0) >= 70 || (isUpMidIk && (p.stats.defense || 0) >= 65) || uzr2Ik >= 4.5);
    const isSpdGoodFarm = ab >= 60 && (avg >= 0.245 || obp2Ik >= 0.315) && sb >= 16;
    goodFarm = (ab >= 85 && (ops >= 0.790 || avg >= 0.305)) || isSpdGoodFarm || isDefGoodFarm;
    poorFarm = ab < 40 || (ops < 0.650 && !isSpdGoodFarm && !isDefGoodFarm && !(avg >= 0.250 && sb >= 14) && !(uzr2Ik >= 3.5 && ops >= 0.590));
  } else {
    const ip = (farmStats.ipOuts || 0) / 3;
    const eraVal = parseFloat(calcPitcherRates(farmStats).era);
    const era = isNaN(eraVal) ? 9.99 : eraVal;
    goodFarm = ip >= 40 && era <= 2.95;
    poorFarm = ip < 15 || era >= 4.50;
  }

  const hasMajorInjuryNow = (p.injuryGamesLeft || 0) >= 15;
  const promoEval = typeof evaluateIkuseiPromotionRoutes === "function"
    ? evaluateIkuseiPromotionRoutes(p, farmStats, 7, { isOffseason: true })
    : null;
  let offseasonPromote = false;
  if (!hasMajorInjuryNow && promoEval) {
    const { routeA, routeB, routeC, teamNeed } = promoEval;
    if (routeA || routeB || routeC) {
      let offProb = 0;
      if (routeC) offProb = Math.max(offProb, p.ikuseiType === "REHAB" ? 0.95 : (p.ikuseiType === "DEMOTED_VETERAN" ? 0.90 : 0.88));
      if (routeA) offProb = Math.max(offProb, 0.82);
      if (routeB) offProb = Math.max(offProb, 0.72);
      if (teamNeed && teamNeed.hasNeed) offProb += teamNeed.probBonus;
      offseasonPromote = Math.random() < Math.min(0.96, offProb);
    } else if (!poorFarm && ovr >= 52 && Math.random() < (0.50 + (promoEval.teamNeed?.probBonus || 0))) {
      offseasonPromote = true;
    }
  } else if (!hasMajorInjuryNow) {
    const canPromoteByFarm = goodFarm && ovr >= 44 && Math.random() < 0.80;
    const specHasMinBat = !specialistReason || isP || !specialistReason.includes("鉄壁の守備力")
      || ((p.stats.contact || 0) >= 34 && ((farmStats.ab || 0) < 25 || (parseFloat(calcRates(farmStats).avg) || 0) >= 0.235));
    offseasonPromote = canPromoteByFarm || (Boolean(specialistReason) && specHasMinBat && ovr >= 42 && !poorFarm);
  }

  if (offseasonPromote) {
    const oldNumOff = p.uniformNumber;
    const prevUniOff = p.previousUniformNumber;
    const wasRehabOff = p.ikuseiType === "REHAB";
    const newSalary = p.ikuseiType === "REHAB" ? p.salary : Math.max(500, p.salary || 500);
    const wasDraftIkusei = p.ikuseiType === "DRAFT";
    applyNpbSigningState(p, {
      teamKey: p.teamKey,
      salary: newSalary,
      isIkusei: false,
      isSameTeam: true,
      isPromotion: true
    });
    const newNum = p.uniformNumber;
    const isRestoredOff = prevUniOff !== null && prevUniOff !== undefined && prevUniOff !== "" && Number(prevUniOff) === Number(newNum);
    const promoReasonTag = (wasRehabOff || isRestoredOff)
      ? `【支配下復帰・元背番号#${newNum}】`
      : ((promoEval && promoEval.routeB && !promoEval.routeA) ? "【一芸抜擢】" : "【2軍無双で実力昇格】");

    const timingLabel = totalIkYears > ikYears
      ? `育成通算${totalIkYears}年目（現球団${ikYears}年目）のオフに`
      : (wasDraftIkusei ? `育成${ikYears}年目のオフに` : `育成契約${ikYears}年目のオフに`);

    return {
      action: "PROMOTE_OFFSEASON",
      isThreeYearRule,
      isAutoFreeAgentOct31: false,
      newSalary,
      oldNumber: oldNumOff,
      newNumber: newNum,
      promoReasonTag,
      message: `${promoReasonTag}\n${timingLabel}支配下選手登録への昇格が決定！（新背番号: ${newNum} / 年俸: ${formatMoney(newSalary)}円）`
    };
  }

  let shouldRelease = false;
  let releaseReasonMsg = "";

  const reachedTotalLimit = p.leagueMode !== "NPB" && (isHighSchool
    ? (((p.age || 18) >= 23 && totalIkYears >= 4) || (p.age || 18) >= 24 || totalIkYears >= 5)
    : (totalIkYears >= 3));
  if (p.ikuseiType !== "REHAB" && reachedTotalLimit) {
    shouldRelease = true;
    releaseReasonMsg = `プロ通算で育成契約${totalIkYears}年目（${p.age || 24}歳）を迎えましたが支配下登録を掴めず、球団から戦力外通告を受けました。`;
  } else if (p.ikuseiType === "LAST_CHANCE") {
    shouldRelease = true;
    releaseReasonMsg = `育成再契約の1年間で支配下復帰を果たせず、再び戦力外通告を受けました。`;
  } else if (p.ikuseiType === "TRANSFER") {
    const remInj = p.injuryGamesLeft || 0;
    if (remInj > 0 && ikYears <= 2) {
      shouldRelease = false;
    } else if (ikYears >= 3) {
      shouldRelease = true;
      releaseReasonMsg = `新天地での育成契約${ikYears}年目を終えましたが支配下昇格には届かず、戦力外通告を受けました。`;
    } else if (ikYears === 2) {
      if (ovr < 53 || (poorFarm && Math.random() < 0.75) || Math.random() < 0.45) {
        shouldRelease = true;
        releaseReasonMsg = `移籍先での育成契約2年目を終えましたが支配下昇格には届かず、戦力外通告を受けました。`;
      }
    }
  } else if (p.ikuseiType === "REHAB") {
    const remInj = p.injuryGamesLeft || 0;
    if (remInj > 0 && ikYears <= 2) {
      shouldRelease = false;
    } else if (ikYears >= 3 || (remInj === 0 && ((ikYears === 2 && (poorFarm || ovr < 52 || Math.random() < 0.45)) || (poorFarm && ovr < 50 && Math.random() < 0.45)))) {
      shouldRelease = true;
      releaseReasonMsg = `リハビリ育成期間（${ikYears}年目）で本来の状態へ戻せず、球団から戦力外通告を受けました。`;
    }
  } else if (p.ikuseiType === "DEMOTED_VETERAN" || p.ikuseiType === "DEMOTED") {
    const ageDemIk = p.age || 25;
    if (ikYears >= 2 || (poorFarm && ovr < 53 && Math.random() < 0.78) || (ageDemIk >= 26 && ovr < 54 && Math.random() < (ageDemIk >= 28 ? 0.75 : 0.50))) {
      shouldRelease = true;
      releaseReasonMsg = `育成降格から${ikYears}年目のシーズンを終え、支配下へ返り咲くことができず戦力外通告を受けました。`;
    }
  } else if (p.ikuseiType === "INDEPENDENT") {
    const isYoungHsIndie = bgText.includes("高卒") && ((p.age || 22) - ikYears) <= 21;
    if (isYoungHsIndie) {
      if (ikYears >= 3 || (ikYears === 2 && poorFarm && ovr < 50 && Math.random() < 0.55)) {
        shouldRelease = true;
        releaseReasonMsg = `高卒・独立リーグから育成入団して${ikYears}年目のシーズンを終えましたが支配下昇格には届かず、戦力外通告を受けました。`;
      }
    } else if (ikYears >= 2) {
      shouldRelease = true;
      releaseReasonMsg = `独立リーグから育成入団して${ikYears}年目のオフを迎えましたが支配下昇格には届かず、短期決戦の期限により戦力外通告を受けました。`;
    }
  } else {
    // DRAFT 1〜2年目（NPB時は保留者名簿自動継続が原則、極度の不振や2年連続2軍未到達は戦力外リスクあり）
    if (ikYears === 2 && !isHighSchool && poorFarm && ovr < 50 && Math.random() < 0.55) {
      shouldRelease = true;
      releaseReasonMsg = `育成${ikYears}年目のシーズン終了後、2軍での成績低迷により球団から戦力外を通告されました。`;
    } else if (ikYears === 2 && isHighSchool && p.farmStep === "SAN_GUN" && ovr < 42 && Math.random() < 0.30) {
      shouldRelease = true;
      releaseReasonMsg = `育成${ikYears}年目を終えても2軍公式戦出場の目処が立たず、球団から戦力外を通告されました。`;
    }
  }

  if (shouldRelease) {
    return {
      action: "RELEASE_IKUSEI",
      isThreeYearRule,
      isAutoFreeAgentOct31: false,
      newSalary: 0,
      newNumber: p.uniformNumber,
      message: releaseReasonMsg
    };
  }

  p.ikuseiYears += 1;
  p.totalIkuseiYears += 1;
  const nextSalary = calcNextIkuseiSalary(p);
  p.salary = nextSalary;

  const isNpbForeignIkusei = p.leagueMode === "NPB"
    && typeof isForeignPlayerInLeague === "function"
    && isForeignPlayerInLeague(p, "NPB");
  const ruleText = (p.ikuseiType === "REHAB" && (p.injuryGamesLeft || 0) > 0)
    ? `リハビリ治療継続（完治まで残り${p.injuryGamesLeft}試合）のため、来季も育成選手として契約更新（背番号${p.uniformNumber}・年俸${formatMoney(nextSalary)}円）しました。`
    : (p.leagueMode === "CPBL"
      ? ((typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "CPBL"))
        ? `来季も育成洋將（育成外国人枠）として契約更新（背番号${p.uniformNumber}・年俸${formatMoney(nextSalary)}円）。来季8月31日（831大限）までの正式外国人登録を目指します。`
        : `来季も自主培訓（練習生）として契約更新（背番号${p.uniformNumber}・年俸${formatMoney(nextSalary)}円）。来季の正式登録（一軍昇格）を目指します。`)
      : (isNpbForeignIkusei
        ? `来季も育成選手（保留者名簿継続）として契約更新（背番号${p.uniformNumber}・年俸${formatMoney(nextSalary)}円）しました。`
        : `来季も育成選手（保留者名簿記載）として契約継続（背番号${p.uniformNumber}・年俸${formatMoney(nextSalary)}円）。来季7月末までの支配下昇格を目指します。`));

  return {
    action: "RENEW_IKUSEI",
    isThreeYearRule,
    isAutoFreeAgentOct31: false,
    farmAvg: farmAvgVal,
    farmOps: farmOpsVal,
    farmEra: farmEraVal,
    ovr,
    newSalary: nextSalary,
    newNumber: p.uniformNumber,
    message: ruleText
  };
}

/**
 * NPB育成「10月31日・規約に基づく自動自由契約」の元球団再契約・他球団支配下引き抜き・市場選択
 */
async function handleNpbIkuseiOct31AutoFreeAgent(ikRes, prevTeamName) {
  const ovr = ikRes.ovr || getPlayerOvr(player);
  const isSameTeamPromoteOffer = ikRes.teamDecision === "PROMOTE";
  const has1stExp = (player.career1?.g || 0) >= 10 || (player.career1?.ipOuts || 0) >= 30 || Boolean(player.wasShihaika);
  const dRankAuto = Number(player.initialDraftRank ?? player.draftRank);
  const isHighDraftAuto = !isNaN(dRankAuto) && dRankAuto >= 1 && dRankAuto <= 3;
  const hasClearTool = Boolean(ikRes.specialistReason || checkSpecialistTrait(player));
  const hasToolOrTrack = hasClearTool || has1stExp || isHighDraftAuto;

  let poachOffer = null;
  // 同球団から育成再契約打診が出ている「構想内」の選手に対してのみ、他球団支配下引き抜き（最大1球団・育成横取りなし）を抽選
  if (!isSameTeamPromoteOffer && ikRes.teamDecision === "IKUSEI_RESIGN" && (player.injuryGamesLeft || 0) === 0) {
    let exceedsPromoLevel = false;
    let meetsPromoLine = false;
    if (!player.isPitcher) {
      const ab = ikRes.farmAb || 0;
      const avg = ikRes.farmAvg;
      const ops = ikRes.farmOps;
      if (ab >= 30) {
        exceedsPromoLevel = (avg !== null && avg >= 0.280) || (ops !== null && ops >= 0.760);
        meetsPromoLine = !exceedsPromoLevel && ((avg !== null && avg >= 0.270) || (ops !== null && ops >= 0.740));
      }
    } else {
      const ipOuts = ikRes.farmIpOuts || 0;
      const era = ikRes.farmEra;
      if (ipOuts >= 30 && era !== null) {
        exceedsPromoLevel = era <= 2.70;
        meetsPromoLine = !exceedsPromoLevel && era <= 3.00;
      }
    }

    let shihaikaPoachProb = 0;
    if (exceedsPromoLevel && hasToolOrTrack) {
      shihaikaPoachProb = 0.125; // 10〜15%
    } else if (meetsPromoLine || hasClearTool) {
      shihaikaPoachProb = 0.045; // 3〜6%
    }

    const availTeams = Object.keys(teamsData)
      .filter(k => k !== player.teamKey && (typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k)))
      .sort(() => Math.random() - 0.5);

    if (shihaikaPoachProb > 0 && availTeams.length > 0 && Math.random() < shihaikaPoachProb) {
      const tKey = availTeams[0];
      const maxSal = has1stExp ? 1800 : 1200;
      const sal = Math.max(500, Math.min(maxSal, Math.round((500 + Math.max(0, ovr - 48) * 65 + (has1stExp ? 300 : 0)) / 50) * 50));
      poachOffer = {
        type: "POACH_SHIHAIKA",
        teamKey: tKey,
        teamName: (typeof getEraTeamName === "function" ? getEraTeamName(tKey) : null) || teamsData[tKey].name,
        salary: sal,
        label: `🔥 ${(typeof getEraTeamName === "function" ? getEraTeamName(tKey) : null) || teamsData[tKey].name}の支配下獲得オファーを受諾する（支配下・単年 年俸${formatMoney(sal)}円）`
      };
    }
  }

  const choices = [];
  if (poachOffer) {
    const poachEval = typeof getSenryokugaiPickupEvalReason === "function" ? getSenryokugaiPickupEvalReason(player) : null;
    const poachBadges = [
      { text: "即支配下昇格", cls: "badge-gold" },
      { text: "2桁背番号", cls: "badge-positive" }
    ];
    if (poachEval && poachEval.tag) poachBadges.push({ text: poachEval.tag, cls: "badge-positive" });
    else poachBadges.push({ text: "環境変化でスランプ解除率UP", cls: "badge-special" });
    const poachEvalSuffix = poachEval && poachEval.text ? `・${poachEval.text}` : "";
    choices.push({
      label: `🔥 ${poachOffer.teamName}の支配下獲得オファーを受諾する`,
      teamKey: poachOffer.teamKey,
      teamName: poachOffer.teamName,
      leagueMode: "NPB",
      salary: poachOffer.salary,
      years: 1,
      isIkusei: false,
      tone: "gold",
      badges: poachBadges,
      note: `${prevTeamName}から育成自由契約となり、即支配下枠で新天地へ移籍（年俸${formatMoney(poachOffer.salary)}円${poachEvalSuffix}）`,
      value: poachOffer
    });
  }
  if (isSameTeamPromoteOffer) {
    const isRehabRet = player.ikuseiType === "REHAB";
    choices.push({
      label: `🎉 ${prevTeamName}と支配下${isRehabRet ? "復帰" : "昇格"}契約を結ぶ`,
      tone: "positive",
      badges: [
        { text: isRehabRet ? "支配下復帰" : "支配下昇格", cls: "badge-positive" },
        { text: "年俸UP", cls: "badge-special" }
      ],
      note: `年俸${formatMoney(ikRes.promoSalary)}円・2桁背番号で来季へ`,
      value: { type: "STAY_SHIHAIKA" }
    });
  } else {
    choices.push({
      label: `🤝 ${prevTeamName}と育成再契約`,
      tone: "positive",
      badges: [
        { text: "所属確保", cls: "badge-positive" },
        { text: "継続育成", cls: "badge-special" }
      ],
      note: `背番号#${player.uniformNumber || "---"}・年俸${formatMoney(ikRes.newSalary)}円（来季7月末までの支配下昇格を目指す）`,
      value: { type: "STAY_IKUSEI" }
    });
  }
  choices.push({
    label: "🚪 辞退して12球団交渉・トライアウトへ",
    tone: "warning",
    badges: [
      { text: "支配下挑戦", cls: "badge-special" },
      { text: "無所属リスク大", cls: "badge-danger" }
    ],
    note: "保留者名簿外の自由契約として他球団の獲得オファー・トライアウトに懸ける",
    value: { type: "TO_MARKET" }
  });

  const modalTitle = poachOffer
    ? `【急転直下】${poachOffer.teamName}が支配下契約を提示！`
    : "📋 【NPB規約】10月末・育成選手の自動自由契約公示";
  const sameOfferText = isSameTeamPromoteOffer
    ? `支配下${player.ikuseiType === "REHAB" ? "復帰" : "昇格"}契約（年俸${formatMoney(ikRes.promoSalary)}円）`
    : `育成再契約（年俸${formatMoney(ikRes.newSalary)}円）`;
  const poachText = poachOffer
    ? `\n・他球団支配下オファー：${poachOffer.teamName}（支配下・年俸${formatMoney(poachOffer.salary)}円）`
    : "\n・他球団からの支配下引き抜きオファー：なし";
  const autoFaSummaryItems = poachOffer
    ? [
        { label: "新球団", value: poachOffer.teamName, tone: "special" },
        { label: "契約区分", value: "支配下選手登録", tone: "positive" },
        { label: "提示年俸", value: `${formatMoney(poachOffer.salary)}円`, tone: "positive" },
        { label: "背番号目安", value: "2桁背番号", tone: "special" },
        { label: "現球団打診", value: `${prevTeamName}（${sameOfferText}）` }
      ]
    : [
        { label: "現球団", value: prevTeamName },
        { label: "球団方針", value: isSameTeamPromoteOffer ? "構想内（支配下打診）" : "構想内（育成再契約のみ）", tone: isSameTeamPromoteOffer ? "positive" : "special" },
        { label: "提示年俸", value: `${formatMoney(isSameTeamPromoteOffer ? ikRes.promoSalary : ikRes.newSalary)}円` },
        { label: "背番号目安", value: isSameTeamPromoteOffer ? "2桁（昇格時）" : `#${player.uniformNumber || "---"}（育成継続）` }
      ];

  const picked = await triggerEvent({
    title: modalTitle,
    phaseLabel: poachOffer ? "⚡ 他球団から支配下オファー到来" : "規約手続き・育成自由契約",
    phaseIcon: poachOffer ? "⚡" : "📋",
    tone: poachOffer ? "gold" : "neutral",
    summaryItems: autoFaSummaryItems,
    text: `野球協約の育成期間規定に基づき、10月末をもって【自動自由契約】として公示されました。\n\n・現球団（${prevTeamName}）からの打診：${sameOfferText}${poachText}\n\n提示された契約を受諾するか、辞退して自由契約市場へ出るかを選択してください。`,
    choices
  });

  if (picked && picked.type === "POACH_SHIHAIKA") {
    applyNpbSigningState(player, {
      teamKey: picked.teamKey,
      salary: picked.salary,
      isIkusei: false,
      isSameTeam: false,
      isPromotion: true,
      managerTrust: 56,
      resetSeasonStats: true
    });
    recordCareerHighlight(`⚡ 【電撃移籍】育成規約による自動自由契約から${picked.teamName}と支配下契約（背番号#${player.uniformNumber}・年俸${formatMoney(picked.salary)}円）。`);
    return {
      handled: true,
      retired: false,
      log: `<span style="color:#2f855a; font-weight:bold;">🔥 【育成規約による自由契約→支配下引き抜き】 ${prevTeamName}から自動自由契約となり、${picked.teamName}と支配下契約を締結しました！（背番号${player.uniformNumber}・年俸${formatMoney(picked.salary)}円）</span><br>`
    };
  }

  if (picked && picked.type === "TO_MARKET") {
    if (typeof recordReleasedByTeam === "function") {
      recordReleasedByTeam(player, player.teamKey);
    }
    const trRes = await startReleaseAndTryoutFlow("SENRYOKUGAI", prevTeamName, 0, {
      fromIkuseiAutoFreeAgent: true,
      declinedSameTeamOffer: true
    });
    if (trRes && trRes.retired) player.isRetired = true;
    return { handled: true, retired: Boolean(trRes && trRes.retired), log: (trRes && trRes.log) || "" };
  }

  if ((picked && picked.type === "STAY_SHIHAIKA") || isSameTeamPromoteOffer) {
    const isRehabRet = player.ikuseiType === "REHAB";
    applyNpbSigningState(player, {
      teamKey: player.teamKey,
      salary: ikRes.promoSalary,
      isIkusei: false,
      isSameTeam: true,
      isPromotion: true,
      managerTrust: 50
    });
    recordCareerHighlight(`🎉 オフの契約更改で${prevTeamName}と支配下${isRehabRet ? "復帰" : "昇格"}契約（背番号#${player.uniformNumber}・年俸${formatMoney(player.salary)}円）。`);
    return {
      handled: true,
      retired: false,
      log: `<span style="color:#2f855a; font-weight:bold;">🎉 【育成規約による自由契約→支配下${isRehabRet ? "復帰" : "昇格"}】 ${prevTeamName}と支配下契約を結びました！（背番号${player.uniformNumber}・年俸${formatMoney(player.salary)}円）</span><br>`
    };
  }

  // 同球団育成再契約を受諾（STAY_IKUSEI）
  applyNpbSigningState(player, {
    teamKey: player.teamKey,
    salary: ikRes.newSalary,
    isIkusei: true,
    ikuseiType: player.ikuseiType,
    isSameTeam: true,
    incrementIkuseiYears: true
  });
  recordCareerHighlight(`🌱 育成規約による自動自由契約を経て${prevTeamName}と育成再契約（背番号#${player.uniformNumber}・来季年俸${formatMoney(player.salary)}円）。`);
  return {
    handled: true,
    retired: false,
    log: `<span style="color:#047857; font-weight:bold;">🌱 【育成規約による自由契約→育成再契約】 ${prevTeamName}と育成選手として再契約しました（背番号${player.uniformNumber}・年俸${formatMoney(player.salary)}円）。</span><br>`
  };
}

function checkIkuseiResignOfferOnRelease(p = player) {
  if (p.isIkusei || isNpbIkuseiForbiddenByMlbPedigree(p)) return { offered: false, route: null, label: "" };
  ensureIkuseiState(p);
  const ovr = getPlayerOvr(p);
  const demotionCount = p.ikuseiDemotionCount || 0;
  const regularLevel = typeof getEstablishedFirstTeamRegularLevel === "function" ? getEstablishedFirstTeamRegularLevel(p) : 0;
  const hadMajorInjury = (p.injuryGamesLeft || 0) >= 35;
  const minOvrRehab = (p.age || 25) <= 25 ? 43 : 50;
  if (hadMajorInjury && ovr >= minOvrRehab && ((p.age || 25) <= 34 || regularLevel >= 1)) {
    const rehabOnReleaseOk = demotionCount === 0 || Math.random() < 0.65;
    if (rehabOnReleaseOk) {
      const proposedSal = calcProposedIkuseiDemotionSalary(p, "REHAB_RESIGN");
      return {
        offered: true,
        route: "REHAB_RESIGN",
        label: `🏥 自由契約を経てリハビリ育成契約を受諾する（年俸${formatMoney(proposedSal)}円 / 背番号3桁で完治を待つ）`
      };
    }
  }
  const age = p.age || 25;
  const hadInjAftereffectEarly = (p.seasonInjuryGames || 0) >= 25 || (p.injuryGamesLeft || 0) >= 15;
  if (age >= 30 && !hadInjAftereffectEarly && !(age <= 32 && regularLevel >= 1 && ovr >= 50)) return { offered: false, route: null, label: "" };
  if (age >= 33 && regularLevel === 0) return { offered: false, route: null, label: "" };
  const bgText = (amateur && amateur.backgroundHistory) || "高卒";
  const isHighSchool = bgText === "高卒";
  const dRank = Number(p.draftRank);
  // 通常戦力外からの現球団育成再契約打診：既存の年齢ベースを維持しつつ実績・育成昇格組・育成落ち経験で分岐
  let offerProb = age <= 24 ? 0.55 : (age <= 26 ? 0.32 : (age <= 29 ? 0.14 : (age <= 32 ? 0.06 : 0.02)));
  if (isHighSchool && age <= 24) offerProb += 0.04;
  if (!isHighSchool && !isNaN(dRank) && dRank >= 4) offerProb -= 0.06;
  if (!isNaN(dRank) && dRank <= 2 && (p.proYear || 1) <= 6) {
    offerProb += (isHighSchool && age <= 24 && (p.proYear || 1) <= 5 && demotionCount === 0) ? 0.22 : 0.04;
  }

  const isP = Boolean(p.isPitcher);
  const c1 = p.current1 || {};
  const c2 = p.current2 || {};
  let inSlump = Boolean(p.seasonSlump) || (p.lowFirstTeamStreak || 0) >= 2;
  if (!isP) {
    const pa1 = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    const ops1 = parseFloat(calcRates(c1).ops) || 0;
    if (pa1 >= 20 && ops1 < 0.650) inSlump = true;
  } else {
    const ip1 = (c1.ipOuts || 0) / 3;
    const era1 = parseFloat(calcPitcherRates(c1).era);
    if (ip1 >= 10 && !isNaN(era1) && era1 >= 4.20) inSlump = true;
  }
  const hadInjAftereffect = (p.seasonInjuryGames || 0) >= 25 || (p.injuryGamesLeft || 0) >= 15;
  const hasPastFirstTeamTrack = regularLevel >= 1;
  if (hasPastFirstTeamTrack) {
    if (hadInjAftereffect) offerProb += 0.24;
    else if (age <= 27) offerProb += (inSlump ? 0.14 : 0.08);
    else offerProb += 0.04;
  }

  let notFarmCollapse = false;
  if (!isP) {
    const pa2 = (c2.ab || 0) + (c2.bb || 0) + (c2.hbp || 0) + (c2.sf || 0);
    const r2 = calcRates(c2);
    const avg2 = parseFloat(r2.avg) || 0;
    const ops2 = parseFloat(r2.ops) || 0;
    notFarmCollapse = pa2 >= 25 && (ops2 >= 0.610 || avg2 >= 0.220);
  } else {
    const ip2 = (c2.ipOuts || 0) / 3;
    const era2 = parseFloat(calcPitcherRates(c2).era);
    notFarmCollapse = ip2 >= 12 && !isNaN(era2) && era2 <= 4.30;
  }
  const yearsSincePromo = (p.lastPromotedProYear != null) ? ((p.proYear || 1) - p.lastPromotedProYear) : null;
  const isPromotedProspectKeep = regularLevel === 0
    && ((p.totalIkuseiYears || 0) > 0 || Boolean(p.wasDraftedIkusei) || Boolean(p.wasShihaika))
    && yearsSincePromo !== null && yearsSincePromo >= 0 && yearsSincePromo <= 2
    && notFarmCollapse;
  if (isPromotedProspectKeep) {
    offerProb += 0.28;
  }

  if (demotionCount >= 1) {
    offerProb *= 0.20;
  }
  const maxResignProb = (isHighSchool && !isNaN(dRank) && dRank <= 2 && age <= 24 && (p.proYear || 1) <= 5 && demotionCount === 0) ? 0.85 : 0.75;
  offerProb = Math.max(0.01, Math.min(maxResignProb, offerProb));
  const minOvrResign = age >= 27 ? 49 : 45;
  if (ovr >= minOvrResign && Math.random() < offerProb) {
    const useDemotedVet = hasPastFirstTeamTrack || isPromotedProspectKeep;
    const route = useDemotedVet ? "DEMOTED_VETERAN" : "RELEASE_RESIGN";
    const proposedSal = calcProposedIkuseiDemotionSalary(p, route);
    return {
      offered: true,
      route,
      label: useDemotedVet
        ? `🌱 自由契約を経て育成選手として再契約する（年俸${formatMoney(proposedSal)}円 / 背番号3桁で支配下復帰を目指す）`
        : `🔥 自由契約を経て育成選手として再契約する（年俸${formatMoney(proposedSal)}円 / 背番号3桁で1年勝負）`
    };
  }
  return { offered: false, route: null, label: "" };
}

/**
 * オフシーズンに支配下選手が「故障リハビリ育成落ち（パターンA）」または「2軍低迷・くすぶり育成落ち（パターンB）」を
 * 打診されるシビア判定と、プレイヤーの2択（育成受諾 or 拒否して自由契約）を処理する。
 */
async function checkOffseasonIkuseiDemotion(seasonSnapshot1, seasonSnapshot2, teamPlayedName) {
  ensureIkuseiState(player);
  if (player.leagueMode !== "NPB" || player.isIkusei || isNpbIkuseiForbiddenByMlbPedigree(player)) {
    return { triggered: false, demoted: false, choseFreeAgent: false, log: "" };
  }

  const c1 = seasonSnapshot1 || player.current1 || {};
  const c2 = seasonSnapshot2 || player.current2 || {};
  const isP = Boolean(player.isPitcher);
  const ovr = getPlayerOvr(player);

  // 1軍出場が極端に少ないシーズン連続年数をカウント
  const isVeryLowFirstTeam = isP
    ? ((c1.ipOuts || 0) < 45 && (c1.g || 0) <= 12)
    : ((c1.g || 0) <= 18 && ((c1.ab || 0) + (c1.bb || 0)) < 50);

  if (isVeryLowFirstTeam) {
    player.lowFirstTeamStreak = (player.lowFirstTeamStreak || 0) + 1;
  } else {
    player.lowFirstTeamStreak = 0;
  }

  // Multiple-year contract or FA rights holders cannot be unilaterally demoted to Ikusei unless their contract is expiring
  if (player.contractYearsLeft > 0) {
    return { triggered: false, demoted: false, choseFreeAgent: false, log: "" };
  }

  const regularLevel = getEstablishedFirstTeamRegularLevel(player);
  const bgText = (amateur && amateur.backgroundHistory) || "高卒";
  const isHighSchool = bgText === "高卒";
  const dRank = Number(player.draftRank);
  const hasRank = !isNaN(dRank) && dRank >= 1 && dRank <= 8;
  const ageDem = player.age || 22;
  const g1Dem = c1.g || 0;
  let isFirstTeamWorkloadDem = false;
  let maintainsFirstTeamPerfDem = false;
  let isNearlyZeroFirstTeam = false;
  let hasYoungGoodFarmDem = false;
  if (!isP) {
    const pa1Dem = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    const r1Dem = calcRates(c1);
    const avg1Dem = parseFloat(r1Dem.avg) || 0;
    const ops1Dem = parseFloat(r1Dem.ops) || 0;
    isFirstTeamWorkloadDem = g1Dem >= 30 || pa1Dem >= 100;
    maintainsFirstTeamPerfDem = ops1Dem >= 0.650 || avg1Dem >= 0.240;
    isNearlyZeroFirstTeam = g1Dem <= 5 && pa1Dem < 15;
    const pa2Dem = (c2.ab || 0) + (c2.bb || 0) + (c2.hbp || 0) + (c2.sf || 0);
    const ops2Dem = parseFloat(calcRates(c2).ops) || 0;
    hasYoungGoodFarmDem = pa2Dem >= 30 && ops2Dem >= 0.700;
  } else {
    const ipOuts1Dem = c1.ipOuts || 0;
    const era1Dem = parseFloat(calcPitcherRates(c1).era);
    isFirstTeamWorkloadDem = g1Dem >= 15 || ipOuts1Dem >= 75;
    maintainsFirstTeamPerfDem = !isNaN(era1Dem) && era1Dem <= 4.30;
    isNearlyZeroFirstTeam = g1Dem <= 3 && ipOuts1Dem < 15;
    const ipOuts2Dem = c2.ipOuts || 0;
    const era2Dem = parseFloat(calcPitcherRates(c2).era);
    hasYoungGoodFarmDem = ipOuts2Dem >= 30 && !isNaN(era2Dem) && era2Dem <= 3.80;
  }
  const isFirstTeamActiveProtected = isFirstTeamWorkloadDem && (ageDem <= 35 || maintainsFirstTeamPerfDem);
  const isYoungFullExemptDem = ageDem <= 23 && g1Dem >= 20;
  const isYoungProtectedDem = ageDem <= 23 && (g1Dem >= 10 || hasYoungGoodFarmDem);

  let route = null;
  let modalTitle = "";
  let modalText = "";

  // パターンA: 年を跨ぐ重傷・長期離脱によるリハビリ育成落ち（オフ時点で残り40試合以上の長期離脱を持ち越す場合のみ）
  // ※長年レギュラー・主力（regularLevel === 2）は原則支配下枠で待ち、来季ほぼ全休（残り95試合以上）の超大怪我時のみ対象
  const seasonInj = player.seasonInjuryGames || 0;
  const remInj = player.injuryGamesLeft || 0;
  const limitedFirstTeamByInjury = isP
    ? ((c1.ipOuts || 0) < 165 && (c1.g || 0) < 28)
    : ((c1.g || 0) < 65);

  if (remInj >= 40 && (remInj >= 90 || (remInj >= 50 && regularLevel >= 1 && !isYoungFullExemptDem) || (!isFirstTeamActiveProtected && !isYoungFullExemptDem && limitedFirstTeamByInjury))) {
    let rehabProb = remInj >= 80 ? 0.88 : 0.72;
    if (regularLevel === 2) {
      // 実績十分の主力・長年レギュラーでも、翌季開幕に間に合わない長期離脱（複数年契約残なし）時は一時的な育成退避候補
      rehabProb = remInj >= 90 ? 0.48 : (remInj >= 55 ? 0.25 : 0);
    } else if (regularLevel === 1) {
      // 準主力・元レギュラー経験者も、翌季開幕に間に合わない年跨ぎの大怪我時は育成退避候補
      rehabProb = remInj >= 80 ? 0.60 : 0.32;
    } else if (hasRank && (player.proYear || 1) <= 5) {
      if (dRank === 1) rehabProb -= 0.18;
      else if (dRank >= 4 && isHighSchool) rehabProb = Math.min(0.94, rehabProb + 0.10);
    }
    if (Math.random() < Math.max(0, rehabProb)) {
      route = "REHAB_RESIGN";
      const proposedSal = calcProposedIkuseiDemotionSalary(player, route);
      modalTitle = "🏥 球団からの育成再契約（リハビリ枠）打診";
      modalText = `年を跨ぐ長期故障離脱（今季離脱${seasonInj}試合・完治まで残り${remInj}試合）を受け、球団から「支配下70人枠の調整のため、一度自由契約とした上で育成選手（背番号3桁・年俸${formatMoney(proposedSal)}円）として再契約し、万全の状態で支配下復帰を目指してほしい」と打診されました。\n\nどう対応しますか？`;
    }
  }

  // パターンB: 若手〜中堅・2軍くすぶり組の育成落ち（1軍出場がほぼゼロかつ2軍でも結果が出ていないケースに限定）
  // ※1軍稼働プロテクト・若手プロテクト・主力選手（regularLevel === 2）・支配下昇格当年は対象外
  if (!route && !player.hasDomesticFA && regularLevel < 2 && !isFirstTeamActiveProtected && !isYoungFullExemptDem && !isYoungProtectedDem) {
    const isLowHighSchoolDraft = isHighSchool && hasRank && dRank >= 4;
    const minProYear = isHighSchool ? 3 : 2;
    const isJustPromotedSeason = Boolean(player.lastPromotedProYear && (player.proYear || 1) <= player.lastPromotedProYear);

    const isMidAgeStagnantCut = ageDem >= 26 && ageDem <= 29 && isVeryLowFirstTeam && ovr < 54;
    if (player.proYear >= minProYear && ageDem <= 30 && (isNearlyZeroFirstTeam || isMidAgeStagnantCut) && !isJustPromotedSeason) {
      let poorFarm = false;
      let goodFarm = false;
      let veryPoorFarm = false;
      let farmDesc = "";
      if (!isP) {
        const ops2 = parseFloat(calcRates(c2).ops) || 0;
        const avg2 = calcRates(c2).avg || ".000";
        const pa2 = (c2.ab || 0) + (c2.bb || 0) + (c2.hbp || 0) + (c2.sf || 0);
        goodFarm = pa2 >= 40 && ops2 >= 0.750;
        veryPoorFarm = pa2 < 25 || ops2 < 0.620;
        poorFarm = !goodFarm && (pa2 < 30 || ops2 < 0.680);
        farmDesc = `2軍打率${avg2} / OPS ${ops2.toFixed(3)}`;
      } else {
        const era2Val = parseFloat(calcPitcherRates(c2).era);
        const era2 = isNaN(era2Val) ? 5.50 : era2Val;
        const ipOuts2 = c2.ipOuts || 0;
        goodFarm = ipOuts2 >= 30 && era2 <= 3.30;
        veryPoorFarm = ipOuts2 < 24 || isNaN(era2Val) || era2 >= 4.40;
        poorFarm = !goodFarm && (ipOuts2 < 24 || isNaN(era2Val) || era2 >= 4.00);
        farmDesc = `2軍防御率 ${isNaN(era2Val) ? "---" : era2.toFixed(2)}`;
      }

      const streak = player.lowFirstTeamStreak || 1;
      const isTopDraftProtected = hasRank && dRank === 1 && (player.proYear || 1) <= 4;
      const canTriggerSlumpDemote = !goodFarm && poorFarm && (regularLevel === 1
        ? (streak >= 3 && ovr < 51)
        : (isTopDraftProtected
          ? (streak >= 3 && ovr < 51)
          : (ovr < 55 && (streak >= 2 || (veryPoorFarm && ovr < 53)))));

      if (canTriggerSlumpDemote) {
        let slumpProb = regularLevel === 1 ? 0.25 : (streak >= 2 ? 0.34 : 0.20);
        if (hasRank && (player.proYear || 1) <= 6 && regularLevel === 0) {
          if (dRank === 1) slumpProb -= 0.25;
          else if (dRank === 2) slumpProb -= 0.14;
          else if (dRank >= 4) {
            if (isHighSchool) slumpProb += (dRank >= 5 ? 0.08 : 0.06); // 高卒下位でも育成落ち確率を緩やかに加算
            else slumpProb += 0.04;
          }
        }
        // 2軍成績を育成落ち確率に加味（好成績なら大幅軽減、不振なら上昇）
        if (goodFarm) slumpProb -= 0.28;
        else if (veryPoorFarm) slumpProb += 0.15;

        if (ageDem >= 26 && ageDem <= 29) slumpProb += (ageDem >= 28 ? 0.10 : 0.06);
        slumpProb = Math.max(0.05, Math.min(0.55, slumpProb));
        if (Math.random() < slumpProb) {
          route = "SLUMP_DEMOTE";
          const proposedSal = calcProposedIkuseiDemotionSalary(player, route);
          const draftNote = isLowHighSchoolDraft ? "高卒下位指名からの成長待ち・" : "";
          modalTitle = "🌱 球団からの育成降格（育成再契約）通告";
          modalText = `今季は1軍出場が限られ（${draftNote}1軍${c1.g || 0}試合 / ${farmDesc}）、球団から「来季の支配下選手枠から外し、育成選手（背番号3桁・年俸${formatMoney(proposedSal)}円）として再契約を結ぶ方針」と通告されました。\n\n育成契約を受け入れて再起を図るか、拒否して自由契約（他球団移籍模索・選手会主催 合同トライアウト／球団個別テスト）を選ぶか決断してください。`;
        }
      }
    }
  }

  if (!route) {
    return { triggered: false, demoted: false, choseFreeAgent: false, log: "" };
  }

  const proposedSalary = calcProposedIkuseiDemotionSalary(player, route);
  const isRehabRouteDem = route === "REHAB_RESIGN";
  const curUniStrDem = (player.uniformNumber !== null && player.uniformNumber !== undefined && player.uniformNumber !== "") ? `#${player.uniformNumber}` : "---";
  const decision = await triggerEvent({
    title: modalTitle,
    phaseLabel: isRehabRouteDem ? "リハビリ退避・育成打診" : "戦力外通告・育成再契約打診",
    phaseIcon: isRehabRouteDem ? "🏥" : "🚨",
    tone: isRehabRouteDem ? "teal" : "danger",
    summaryItems: isRehabRouteDem
      ? [
          { label: "球団方針", value: "構想内（リハビリ退避枠）", tone: "positive" },
          { label: "元背番号", value: `${curUniStrDem}を保留（復帰時優先）`, tone: "special" },
          { label: "提示年俸", value: `${formatMoney(proposedSalary)}円（高水準維持）`, tone: "positive" },
          { label: "復帰基準", value: "緩和（回復・実戦確認で即復帰候補）", tone: "positive" }
        ]
      : [
          { label: "契約形態", value: "一度自由契約 ➔ 育成再契約", tone: "warning" },
          { label: "提示年俸", value: `${formatMoney(proposedSalary)}円（大幅ダウン）`, tone: "warning" },
          { label: "背番号", value: `3桁（現${curUniStrDem}剥奪）`, tone: "warning" },
          { label: "アピール条件", value: "来季7月末までの支配下昇格必須" }
        ],
    text: modalText,
    choices: isRehabRouteDem
      ? [
          {
            label: `🏥 現球団のリハビリ育成契約を受け入れる`,
            tone: "positive",
            badges: [
              { text: "構想内・リハビリ専念", cls: "badge-positive" },
              { text: "元背番号保留", cls: "badge-special" },
              { text: "復帰基準緩和", cls: "badge-positive" }
            ],
            note: `年俸${formatMoney(proposedSalary)}円・背番号3桁（完治後は元${curUniStrDem}で復帰最有力）`,
            value: "accept"
          },
          {
            label: "🚪 育成退避を断り、自由契約で他球団を探す",
            tone: "warning",
            badges: [
              { text: "新天地でリセット", cls: "badge-special" },
              { text: "無所属リスク", cls: "badge-danger" }
            ],
            note: "他球団オファー・トライアウトへ（長期離脱抱えのため移籍ハードル高）",
            value: "reject"
          }
        ]
      : [
          {
            label: `🌱 現球団の育成再契約を受け入れる`,
            tone: "warning",
            badges: [
              { text: "所属確保", cls: "badge-positive" },
              { text: "大幅減俸・3桁", cls: "badge-warning" },
              { text: "7月末まで勝負", cls: "badge-neutral" }
            ],
            note: `年俸${formatMoney(proposedSalary)}円・背番号3桁（来季7月末までの支配下復帰を目指す）`,
            value: "accept"
          },
          {
            label: "🔥 育成落ちを断り、自由契約で新天地を目指す",
            tone: "special",
            badges: [
              { text: "新天地でリセット", cls: "badge-positive" },
              { text: "スランプ脱出チャンス", cls: "badge-special" },
              { text: "無所属リスク", cls: "badge-danger" }
            ],
            note: "自由契約オファー・合同トライアウト／個別テストへ進む",
            value: "reject"
          }
        ]
  });

  if (decision === "accept") {
    if (typeof removeReleasedByTeam === "function") removeReleasedByTeam(player, player.teamKey);
    const resMsg = assignIkuseiContract(player, route, false);
    const demTeamName = getTeamInfo(player.teamKey)?.name || "現球団";
    const prevUniDem = (player.previousUniformNumber !== null && player.previousUniformNumber !== undefined && player.previousUniformNumber !== "") ? `（元#${player.previousUniformNumber}）` : "";
    const demKindLog = (route === "REHAB_RESIGN" || route === "REHAB")
      ? `🏥 故障リハビリのため${demTeamName}と育成契約を締結（背番号#${player.uniformNumber}${prevUniDem}）。`
      : `🌱 球団の枠整理・再調整打診を受け入れ${demTeamName}と育成契約を締結（背番号#${player.uniformNumber}${prevUniDem}）。`;
    recordCareerHighlight(demKindLog);
    await showAlertModal("🌱 育成選手として再契約", resMsg, "2桁背番号を取り戻す！", { policyKey: "release_and_survival", forceShow: true });
    return {
      triggered: true,
      demoted: true,
      choseFreeAgent: false,
      log: `<span style="color: #047857; font-weight: bold; font-size: 14px;">🌱 【育成降格・再契約】 ${resMsg}</span><br>`
    };
  }

  return {
    triggered: true,
    demoted: false,
    choseFreeAgent: true,
    log: `<span style="color: #c53030; font-weight: bold;">🚪 ${teamPlayedName}からの育成降格打診を拒否し、自由契約を選択しました。</span><br>`
  };
}

/**
 * 韓国出身KBOローカル選手の兵役システム（アジア競技大会・国際大会金メダル免除 / 尚武・国軍体育部隊入隊）を処理する。
 */
function syncKrMilitaryStatus(status, p = player) {
  if (!p) return;
  p.militaryStatus = status;
}

async function checkKboMilitaryServiceEvent(lastSeasonStats = null, lastTitles = []) {
  if (!player || player.leagueMode !== "KBO") return { log: "", skippedByMilitary: false };
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  if (hc !== "KR") return { log: "", skippedByMilitary: false };
  const curMil = player.militaryStatus || "PENDING";
  syncKrMilitaryStatus(curMil === "SERVED" ? "COMPLETED" : curMil);
  if (player.militaryStatus !== "PENDING") return { log: "", skippedByMilitary: false };

  let milLog = "";
  const age = player.age || 22;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const playerOvr = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStat);
  const titleCount = Array.isArray(lastTitles) ? lastTitles.length : 0;

  // ① アジア競技大会（金メダル）またはオリンピック（銅メダル以上）での兵役特例チャンス
  const isAsianGamesYear = (player.calendarYear % 4 === 2) || (age === 24 && !player.krAsianGamesChecked);
  const isOlympicYear = (player.calendarYear % 4 === 0);
  const canJoinIntlExempt = age >= 19 && age <= 27 && (playerOvr >= 54 || titleCount >= 1 || (lastSeasonStats && ((lastSeasonStats.g || 0) >= 65 || (lastSeasonStats.ipOuts || 0) >= 180)));
  if ((isAsianGamesYear || isOlympicYear) && canJoinIntlExempt && player.krAsianGamesLastYear !== player.calendarYear) {
    player.krAsianGamesLastYear = player.calendarYear;
    player.krAsianGamesChecked = true;
    const isOlympics = !isAsianGamesYear && isOlympicYear;
    const intlName = isOlympics ? "オリンピック" : "アジア競技大会";
    const exemptCondTxt = isOlympics ? "銅メダル以上（3位以内）" : "金メダル（優勝）";
    const agChoice = await triggerEvent({
      title: `🏅 【KBO・兵役特例】${intlName} 韓国代表招集！`,
      text: `${intlName}の韓国代表メンバーに選出されました！\n\n・${exemptCondTxt}を獲得すれば【兵役特例（EXEMPT：基礎軍事訓練のみでプロ継続可）】となり、尚武入隊なしでKBO残留・海外ポスティングへ進めます！\n（※WBC・プレミア12は兵役特例の対象外）`,
      choices: [
        { label: `🇰🇷 韓国代表として出場し、${exemptCondTxt}（兵役免除）を狙う！`, value: "join" },
        { label: "🛡️ チーム事情により招集を辞退する", value: "decline" }
      ]
    });
    if (agChoice === "join") {
      const medalProb = Math.min(0.82, (isOlympics ? 0.38 : 0.50) + Math.max(0, avgStat - 54) * 0.018 + titleCount * 0.08);
      if (Math.random() < medalProb) {
        syncKrMilitaryStatus("EXEMPT");
        player.fanSupport = Math.min(100, (player.fanSupport || 50) + 12);
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 8);
        await showAlertModal(
          `🏅 【${intlName} メダル獲得・兵役特例！】`,
          `韓国代表が見事${exemptCondTxt}を達成し、兵役特例（芸術・体育要員＝基礎軍事訓練のみでプロ継続可）が認められました！\nこれでキャリア中断なしで海外ポスティングも目指せます！`,
          "KBO・世界へ羽ばたく！",
          { policyKey: "kbo_military_service", forceShow: true }
        );
        recordCareerHighlight(`🥇 ${intlName}で${exemptCondTxt}を達成し、兵役特例（EXEMPT）を取得！`);
        milLog += `<span style="color:#b45309; font-weight:bold;">🏅 【${intlName}・兵役特例獲得】 韓国代表の活躍により兵役免除（EXEMPT）を取得しました！</span><br>`;
        return { log: milLog, skippedByMilitary: false };
      } else {
        await showAlertModal("😢 【メダル届かず…兵役免除ならず】", `${intlName}で${exemptCondTxt}に届かず、兵役特例は得られませんでした。27歳までに尚武または現役兵での兵役消化が必要となります。`, "KBOで鍛え直す", { policyKey: "kbo_military_service", forceShow: true });
        milLog += `<span style="color:#475569; font-weight:bold;">😢 【${intlName}・兵役特例ならず】 ${exemptCondTxt}に届かず、引き続き入隊義務があります。</span><br>`;
      }
    }
  }

  // ② 尚武フェニックス／現役兵 入隊の選択（19〜25歳任意、26〜27歳入隊リミット、28歳到達で強制入隊）
  if (age >= 19 && (player.proYear || 1) >= 2 && !player.isIkusei) {
    const isForcedAge28 = age >= 28;
    const isLimitWindow = age >= 26;
    const canApplySangmu = !isForcedAge28 && age <= 27 && (playerOvr >= 44 || titleCount >= 1 || (lastSeasonStats && ((lastSeasonStats.g || 0) >= 20 || (lastSeasonStats.ipOuts || 0) >= 60)));
    let enlistMode = "defer";

    if (isForcedAge28) {
      await showAlertModal(
        "🪖 【KBO兵役強制期限（28歳到達）】現役兵入隊",
        "28歳に到達したため兵役延期の期限を超過しました（28歳以降は尚武への新規入隊不可）。\n一般部隊の現役兵として2年間の兵役に就きます。",
        "現役兵として入隊する",
        { policyKey: "kbo_military_service", forceShow: true }
      );
      enlistMode = "active_duty";
    } else if (isLimitWindow) {
      const limitChoices = [];
      if (canApplySangmu) {
        limitChoices.push({ label: "🎖️ 尚武（サンム）フェニックスへ入隊志願する（18ヶ月・KBO2軍実戦継続）", value: "sangmu" });
      }
      limitChoices.push({ label: "🪖 現役兵（一般部隊）として入隊する（2年間・100%入隊）", value: "active_duty" });
      if (age === 26) {
        limitChoices.push({ label: "⏳ 27歳の最終期限まで1年だけ先送りする", value: "defer" });
      }
      enlistMode = await triggerEvent({
        title: `🪖 【KBO兵役タイムリミット（${age}歳）】入隊手続き`,
        text: `兵役未了のまま${age}歳のオフを迎えました（28歳到達時は尚武応募不可で強制入隊）。\n進路を選択してください：${canApplySangmu ? "\n・尚武フェニックス：合格すればKBOフューチャーズリーグ（2軍）で実戦＆成長を維持したまま18ヶ月（2シーズンまたぎ）で除隊します。" : "\n※実績不足のため尚武への応募条件を満たしていません。"}\n・現役兵（一般部隊）：2年間公式戦出場ゼロとなり、実戦ブランクで全能力が-2〜-4低下します。`,
        choices: limitChoices
      });
    } else {
      const youngChoices = [];
      if (canApplySangmu) {
        youngChoices.push({ label: "🎖️ 今オフ「尚武フェニックス」へ入隊志願する（18ヶ月・2軍実戦可）", value: "sangmu" });
      }
      youngChoices.push({ label: "🪖 今オフ「現役兵（一般部隊）」として入隊する（2年間ブランク）", value: "active_duty" });
      youngChoices.push({ label: `⏳ 先送りして来季もKBO 1軍で勝負する（27歳まであと${27 - age}年）`, value: "defer" });
      enlistMode = await triggerEvent({
        title: `🎖️ 【KBO兵役】入隊タイミングの判断（${age}歳）`,
        text: `現在、兵役未了のため27歳までに入隊する必要があります（未了の間は海外移籍が制限されます）。`,
        choices: youngChoices
      });
    }

    if (enlistMode === "sangmu" || enlistMode === "active_duty") {
      const sangmuPassProb = Math.min(0.92, Math.max(0.45, 0.55 + Math.max(0, avgStat - 46) * 0.025 + titleCount * 0.10));
      const passedSangmu = enlistMode === "sangmu" && (Math.random() < sangmuPassProb);
      const curTeamName = getTeamInfo(player.teamKey).name;
      const jpMap = getStatNamesJP(player.isPitcher);

      if (passedSangmu) {
        syncKrMilitaryStatus("SANGMU");
        player.wasKboSangmu = true;
        player.krMilitaryYearsLeft = 2;
        const upLogs = [];
        for (let milYr = 1; milYr <= 2; milYr++) {
          const upKeys = [...keys].sort(() => Math.random() - 0.5).slice(0, 2);
          upKeys.forEach(k => {
            const upAmt = Math.random() < 0.45 ? 2 : 1;
            player.stats[k] = Math.min(100, (player.stats[k] || 45) + upAmt);
            upLogs.push(`${jpMap[k]}+${upAmt}`);
          });
          const milStats2 = createStatObject(player.isPitcher);
          if (player.isPitcher) {
            milStats2.g = milYr === 1 ? 18 : 14; milStats2.w = milYr === 1 ? 7 : 5; milStats2.l = 3;
            milStats2.ipOuts = milYr === 1 ? 270 : 210; milStats2.er = 28; milStats2.so = 80; milStats2.h = 78; milStats2.bb = 24;
          } else {
            milStats2.g = milYr === 1 ? 82 : 55; milStats2.ab = milYr === 1 ? 290 : 195; milStats2.h = Math.round(milStats2.ab * 0.305);
            milStats2.hr = Math.max(3, Math.round((player.stats.power || 50) * (milYr === 1 ? 0.14 : 0.10)));
            milStats2.rbi = Math.round(milStats2.ab * 0.17); milStats2.bb = 30;
            milStats2.sb = Math.max(0, Math.round(Math.max(0, (player.stats.speed || 45) - 45) * 0.3));
          }
          player.calendarYear += 1;
          player.age += 1;
          player.totalSalary = (player.totalSalary || 0) + 330;
          player.funds = getFunds() + 330;
          player.history.push({
            year: player.calendarYear,
            age: player.age,
            leagueMode: "KBO",
            teamName: "尚武フェニックス(兵役)",
            teamRank: null,
            posName: player.posName,
            lineupLabel: "",
            minorLevelLabel: "兵役・尚武",
            stats2ByLevel: null,
            salary: 330,
            ovr: getPlayerOvr(player),
            statsSnapshot: { ...player.stats },
            stats1: createStatObject(player.isPitcher),
            stats2: milStats2,
            titles: milYr === 2 ? [{ name: "兵役完了(尚武)" }] : [],
            farmTitles: []
          });
          for (let k in milStats2) player.career2[k] = (player.career2[k] || 0) + milStats2[k];
          player.krMilitaryYearsLeft = Math.max(0, 2 - milYr);
        }

        syncKrMilitaryStatus("COMPLETED");
        player.krMilitaryYearsLeft = 0;
        player.managerTrust = Math.max(55, player.managerTrust || 55);
        await showAlertModal(
          "🎖️ 【尚武 除隊・球団復帰！】",
          `尚武フェニックスでの18ヶ月（2シーズンまたぎ）の兵役とフューチャーズリーグ実戦を終えて無事除隊・【${curTeamName}】へ復帰しました！\n（※期間中のKBO1軍FA年数は加算停止）\n\n・成長: ${upLogs.join(" / ")}\n・兵役満了（COMPLETED）となり、以降は海外ポスティング移籍も制限なく目指せます！`,
          `${curTeamName}へ復帰する！`,
          { policyKey: "kbo_military_service", forceShow: true }
        );
        recordCareerHighlight(`🎖️ 尚武フェニックスでの兵役（18ヶ月）を満了し、${curTeamName}へ復帰（${upLogs.join("・")}）。`);
        milLog += `<span style="color:#0f766e; font-weight:bold;">🎖️ 【兵役満了・尚武除隊】 尚武での2軍実戦（${upLogs.join(" / ")}）を終えて${curTeamName}へ復帰しました！</span><br>`;
        return { log: milLog, skippedByMilitary: true };
      } else {
        // 現役兵（一般部隊：2年間実戦ブランク・年俸なし・全能力 -2〜-4）
        syncKrMilitaryStatus("ACTIVE_DUTY");
        player.krMilitaryYearsLeft = 2;
        const dropLogs = [];
        keys.forEach(k => {
          const dAmt = 2 + Math.floor(Math.random() * 3); // -2〜-4
          player.stats[k] = Math.max(25, (player.stats[k] || 45) - dAmt);
          dropLogs.push(`${jpMap[k]}-${dAmt}`);
        });
        for (let milYr = 1; milYr <= 2; milYr++) {
          player.calendarYear += 1;
          player.age += 1;
          player.history.push({
            year: player.calendarYear,
            age: player.age,
            leagueMode: "KBO",
            teamName: "兵役服務（現役兵）",
            teamRank: null,
            posName: player.posName,
            lineupLabel: "",
            minorLevelLabel: "兵役・現役兵",
            stats2ByLevel: null,
            salary: 0,
            ovr: getPlayerOvr(player),
            statsSnapshot: { ...player.stats },
            stats1: createStatObject(player.isPitcher),
            stats2: createStatObject(player.isPitcher),
            titles: milYr === 2 ? [{ name: "兵役完了(現役兵)" }] : [],
            farmTitles: []
          });
          player.krMilitaryYearsLeft = Math.max(0, 2 - milYr);
        }

        syncKrMilitaryStatus("COMPLETED");
        player.krMilitaryYearsLeft = 0;
        player.managerTrust = Math.max(40, (player.managerTrust || 50) - 8);
        const rejectPrefix = enlistMode === "sangmu" ? "尚武の入隊審査で落選し、" : "";
        await showAlertModal(
          "🪖 【現役兵 2年間服務・除隊復帰】",
          `${rejectPrefix}一般部隊の現役兵として2年間の軍務に服しました（期間中は年俸なし・FA年数加算停止）。\n実戦から離れたブランクにより全能力が低下しましたが、無事兵役を完了して【${curTeamName}】へ復帰します！\n\n・能力変動: ${dropLogs.join(" / ")}`,
          `${curTeamName}で再起を期す！`,
          { policyKey: "kbo_military_service", forceShow: true }
        );
        recordCareerHighlight(`🪖 現役兵（一般部隊）として2年間の兵役を満了（ブランク低下）し、${curTeamName}へ復帰。`);
        milLog += `<span style="color:#b45309; font-weight:bold;">🪖 【現役兵除隊・復帰】 2年間の兵役を完了し${curTeamName}へ復帰しました（実戦ブランクにより全能力-2〜-4）。</span><br>`;
        return { log: milLog, skippedByMilitary: true };
      }
    }
  }
  return { log: milLog, skippedByMilitary: false };
}

function applyNpbSeasonEndMinRegDays(lastSeasonStats) {
  if (!player || player.leagueMode !== "NPB" || player.isIkusei || !lastSeasonStats) return;
  let minGuaranteedDays = 0;
  if (player.isPitcher) {
    const gs1 = lastSeasonStats.gs || 0;
    const g1 = lastSeasonStats.g || 0;
    const relG = Math.max(0, g1 - gs1);
    const nmCnt = Math.min(gs1, player.nageMasshoCountThisYear || 0);
    // 先発は1先発あたり中6日ローテ期間(約6.2日)、投げ抹消された先発は1.5日換算、リリーフは1登板あたりブルペン帯同(約3.2日)を換算
    minGuaranteedDays = Math.min(145, Math.round((gs1 - nmCnt) * 6.2 + nmCnt * 1.5 + relG * 3.2));
  } else {
    const g1 = lastSeasonStats.g || 0;
    minGuaranteedDays = Math.min(145, Math.round(g1 * 1.25));
  }
  const curReg = player.seasonRegDays || 0;
  if (minGuaranteedDays > curReg) {
    const diffDays = Math.min(145 - curReg, minGuaranteedDays - curReg);
    player.seasonRegDays = curReg + diffDays;
    player.faTotalDays = (player.faTotalDays || 0) + diffDays;
    player.overseasFaDays = getOverseasFaDays() + diffDays;
  }
}

function evaluateNpbOffseasonPostingState(lastSeasonStats, lastTitles = [], opts = {}) {
  const empty = {
    approved: false,
    approvedByPetition: false,
    approvedNaturally: false,
    isUnder25Or6Rule: false,
    canPetitionPosting: false,
    petitionRejectedThisYear: false
  };
  if (!player || player.leagueMode !== "NPB" || player.isIkusei || player.isRetired) return empty;
  if (typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(player).hasPosting) return empty;

  const isSummaryStage = Boolean(opts.isSummaryStage);
  const ovReqDays = player.faRequirementDays === 580 ? 580 : 1305;
  const hasOverseasRights = getOverseasFaDays() >= ovReqDays || Boolean(player.hasNpbDomesticForeignExempt);
  const isForeignForPosting = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "NPB") : false;
  if (isForeignForPosting || hasOverseasRights) return empty;

  const effectiveContractLeft = (isSummaryStage && player.contractYearsLeft === 1)
    ? 0
    : (player.contractYearsLeft || 0);
  const canForeignExemptPost = !player.npbJoinedAsForeign || Boolean(player.postingApproved) || Boolean(player.hasNpbDomesticForeignExempt);
  if (effectiveContractLeft !== 0 || !canForeignExemptPost) return empty;

  const rule25Off = typeof getMlb25RuleStatus === "function"
    ? getMlb25RuleStatus(player, { forNextSeason: true, includeCurrentSeason: isSummaryStage })
    : { isUnder25Rule: ((player.age || 25) + 1) < 25 || (player.proYear || 1) < 6 };
  const isUnder25Or6Rule = rule25Off.isUnder25Rule;

  const approvedByPetition = Boolean(player.postingApproved);
  const inPetitionRange = (player.proYear || 1) >= 4 && (!player.npbJoinedAsForeign || Boolean(player.hasNpbDomesticForeignExempt));
  const postAutoRes = (!approvedByPetition && typeof evaluatePostingPetitionApproval === "function")
    ? evaluatePostingPetitionApproval(player)
    : { approved: false, autoApproved: false };
  const canAutoApprovePosting = Boolean(postAutoRes && postAutoRes.autoApproved);
  if (isSummaryStage && canAutoApprovePosting) {
    player._naturalPostingApprovedYear = player.calendarYear;
  }
  const approvedNaturally = !approvedByPetition && (
    canAutoApprovePosting ||
    player._naturalPostingApprovedYear === player.calendarYear ||
    player._naturalPostingApprovedYear === (player.calendarYear - 1)
  );
  const approved = approvedByPetition || approvedNaturally || player._postingChoiceFromSummary === "go";

  return {
    approved,
    approvedByPetition,
    approvedNaturally,
    isUnder25Or6Rule,
    canPetitionPosting: !approved && inPetitionRange && !player.petitionUsedThisYear && Boolean(postAutoRes.approved),
    petitionRejectedThisYear: !approved && inPetitionRange && (player._postingPetitionRejectedYear === player.calendarYear)
  };
}

async function checkOffseasonTransferEvents(lastSeasonStats = null, lastTitles = []) {
  let eventLog = "";
  let transferred = false;
  let movedTeam = false;
  let mlbStayYears = 0;

  if (player.leagueMode === "MLB") {
    const srvYears = getMlbServiceYears(player);
    const curTeamName = getTeamInfo(player.teamKey).name;

    // ⓪ 11月ルール5ドラフト対策（40人枠整理）：低年俸の控え・オプション切れが有望株保護のために押し出される
    if (player.mlbRosterStatus === "MAJOR" && (player.contractYearsLeft || 0) <= 1 && (player.salary || 0) < 35000 && lastSeasonStats) {
      const optsLeftR5P = getMlbOptionsLeft(player);
      let isBubbleEnd = false;
      if (player.isPitcher) {
        const eraR5P = parseFloat(calcPitcherRates(lastSeasonStats).era);
        isBubbleEnd = (lastSeasonStats.ipOuts || 0) < 135 && (lastSeasonStats.g || 0) < 32 && (isNaN(eraR5P) || eraR5P >= 3.80);
      } else {
        const paR5P = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
        const opsR5P = parseFloat(calcRates(lastSeasonStats).ops) || 0;
        isBubbleEnd = paR5P < 220 && opsR5P < 0.720;
      }
      const r5ProtectDfaProb = isBubbleEnd ? (optsLeftR5P === 0 ? 0.32 : 0.16) : 0;
      if (r5ProtectDfaProb > 0 && Math.random() < r5ProtectDfaProb) {
        const dfaLog = await handleMlbMidSeasonDFA(srvYears, { reasonType: "RULE5_PROTECT" });
        eventLog += dfaLog;
        if (player.isRetired || player.leagueMode !== "MLB" || player.tradedMidSeasonThisYear) {
          return { log: eventLog, transferred: true, movedTeam: !player.isRetired && (player.leagueMode !== "MLB" || Boolean(player.tradedMidSeasonThisYear)), mlbStayYears };
        }
      }
    }

    // ⓪-a 10〜11月 アリゾナ・フォールリーグ（AFL：2A/3Aの若手有望株・リハビリ明け選手を派遣）
    if (player.mlbRosterStatus === "MINORS" && !player.mlbHasReached40Man && (player.age || 25) <= 26 && !player.mlbAflCheckedThisYear) {
      const curLvlAfl = getMlbMinorLevel(player);
      const aflKeys = getStatKeys(player.isPitcher);
      const avgAfl = aflKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / aflKeys.length;
      if ((curLvlAfl === "2A" || curLvlAfl === "3A") && (avgAfl >= 52 || (player.seasonInjuryGames || 0) >= 35)) {
        player.mlbAflCheckedThisYear = true;
        const aflProb = Math.min(0.70, 0.25 + Math.max(0, avgAfl - 50) * 0.03 + ((player.seasonInjuryGames || 0) >= 35 ? 0.18 : 0));
        if (Math.random() < aflProb) {
          const aflChoice = await triggerEvent({
            title: "🌵 【MLB秋季育成】アリゾナ・フォールリーグ（AFL）派遣選出！",
            text: `${curTeamName}の有望株として、各球団の精鋭が集う秋季エリート育成リーグ【アリゾナ・フォールリーグ（AFL）】への派遣メンバーに選ばれました！\n\n・参加すると実戦経験を積んで能力が成長し、好成績を残せば「翌春スプリングトレーニング招待（NRI）」および「40人枠プロテクト評価」が大きく上がります。`,
            choices: [
              { label: "🌵 AFLへ参加して全米スカウトにアピールする", value: "join" },
              { label: "🛌 休養・自主トレを優先して辞退する", value: "skip" }
            ]
          });
          if (aflChoice === "join") {
            const aflUpPool = [...aflKeys].sort(() => Math.random() - 0.5).slice(0, 2);
            aflUpPool.forEach(k => { player.stats[k] = Math.min(100, (player.stats[k] || 45) + 1); });
            let aflPerfTxt = "";
            let aflStar = false;
            if (player.isPitcher) {
              const eraAfl = Math.max(1.20, 4.20 - (avgAfl - 50) * 0.11 + (Math.random() * 1.4 - 0.7)).toFixed(2);
              aflStar = parseFloat(eraAfl) <= 2.90;
              aflPerfTxt = `18回 防御率${eraAfl}`;
            } else {
              const opsAfl = Math.min(1.150, Math.max(0.620, 0.720 + (avgAfl - 50) * 0.013 + (Math.random() * 0.16 - 0.08))).toFixed(3);
              aflStar = parseFloat(opsAfl) >= 0.840;
              aflPerfTxt = `22試合 OPS ${opsAfl}`;
            }
            if (aflStar) {
              player.mlbAflInvitedThisYear = true;
              player.managerTrust = Math.min(80, (player.managerTrust || 50) + 8);
              recordCareerHighlight(`🌵 アリゾナ・フォールリーグ（AFL）で好成績（${aflPerfTxt}）を残し、来春キャンプ招待を勝ち取る！`);
              eventLog += `<span style="color: #b45309; font-weight: bold;">🌵 【AFL大活躍】 アリゾナ・フォールリーグで躍動（${aflPerfTxt}）！能力成長＆来春スプリングトレーニング招待＆40人枠評価UPを獲得しました！</span><br>`;
              await showAlertModal(
                "🌵 【アリゾナ・フォールリーグ（AFL）結果レポート】",
                `全米の有望株が集うアリゾナ・フォールリーグ（AFL）全日程を終了しました！\n\n【AFL成績】 ${aflPerfTxt}\n【成果】 基礎能力UP / 翌春スプリングトレーニング招待（NRI）＆40人枠プロテクト評価大幅UP！`,
                "来春のキャンプへ！"
              );
            } else {
              player.managerTrust = Math.min(75, (player.managerTrust || 50) + 4);
              eventLog += `<span style="color: #0f766e; font-weight: bold;">🌵 【AFL参加】 アリゾナ・フォールリーグで実戦経験を積みました（${aflPerfTxt} / 能力UP）。</span><br>`;
              await showAlertModal(
                "🌵 【アリゾナ・フォールリーグ（AFL）結果レポート】",
                `アリゾナ・フォールリーグ（AFL）での秋季実戦を終えました！\n\n【AFL成績】 ${aflPerfTxt}\n【成果】 実戦経験による基礎能力UP・監督評価UP`,
                "オフの編成へ進む"
              );
            }
          }
        }
      }
    }

    // ⓪-b 4〜5年目オフの「ルール5対策・初の40人枠プロテクト登録」判定（マイナー在籍の有望株）
    const rule5ProtectNeedYears = typeof player.mlbRule5ProtectYears === "number"
      ? player.mlbRule5ProtectYears
      : (((player.mlbDraftRound != null && (player.age || 23) - (player.mlbYearsCount || 1) <= 18) || (!player.mlbDraftRound && (player.age || 23) - (player.mlbYearsCount || 1) <= 18)) ? 5 : 4);
    if (player.mlbRosterStatus === "MINORS" && !player.mlbHasReached40Man && (player.mlbYearsCount || 1) >= rule5ProtectNeedYears && !player.mlbRule5ProtectCheckedThisYear) {
      player.mlbRule5ProtectCheckedThisYear = true;
      const mKeysP40 = getStatKeys(player.isPitcher);
      const avgStatP40 = mKeysP40.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / mKeysP40.length;
      const curLvlP40 = getMlbMinorLevel(player);
      const c2P40 = (player.history && player.history.length > 0 && player.history[player.history.length - 1].stats2) || {};
      let goodMinorP40 = false;
      if (player.isPitcher) {
        const eraP40 = parseFloat(calcPitcherRates(c2P40).era);
        goodMinorP40 = (c2P40.ipOuts || 0) >= 60 && !isNaN(eraP40) && eraP40 <= 3.60;
      } else {
        const opsP40 = parseFloat(calcRates(c2P40).ops) || 0;
        goodMinorP40 = (c2P40.ab || 0) >= 80 && opsP40 >= 0.770;
      }
      const tmProfP40 = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED" };
      const phaseAdjP40 = tmProfP40.phase === "SELLER" ? 0.10 : (tmProfP40.phase === "BUYER" ? -0.10 : 0);
      const ageP40 = player.age || 24;
      const ageAdjP40 = ageP40 <= 22 ? 0.06 : (ageP40 >= 26 && avgStatP40 < 56 ? -0.18 : (ageP40 >= 26 ? -0.08 : 0));
      let protectProb = 0;
      const isEliteTopProspectP40 = avgStatP40 >= 60 || (player.mlbDraftRound != null && player.mlbDraftRound <= 1 && avgStatP40 >= 54);
      if (isEliteTopProspectP40 && (curLvlP40 === "2A" || curLvlP40 === "3A")) {
        protectProb = 0.82 + (goodMinorP40 ? 0.12 : 0) + phaseAdjP40 * 0.5;
      } else if (curLvlP40 === "2A" || curLvlP40 === "3A") {
        protectProb = 0.16 + Math.max(0, avgStatP40 - 50) * 0.032 + (goodMinorP40 ? 0.20 : 0) + (curLvlP40 === "3A" ? 0.08 : 0) + (player.mlbAflInvitedThisYear ? 0.12 : 0) + phaseAdjP40 + ageAdjP40;
      } else if ((avgStatP40 >= 56 && goodMinorP40) || (player.mlbDraftRound != null && player.mlbDraftRound <= 1 && avgStatP40 >= 55 && ageP40 <= 23)) {
        protectProb = 0.28 + (player.mlbDraftRound != null && player.mlbDraftRound <= 1 ? 0.08 : 0) + phaseAdjP40 * 0.6;
      }
      protectProb = Math.max(0.02, Math.min(0.95, protectProb));
      if (Math.random() < protectProb) {
        player.mlbHasReached40Man = true;
        player.mlb40ManYearsCount = 1;
        const initOptsP40 = typeof player.mlbOptionsRemaining === "number"
          ? player.mlbOptionsRemaining
          : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : 3);
        player.mlbOptionsRemaining = initOptsP40;
        player.mlbOptionsLeft = initOptsP40;
        if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
        const fallback40Sal = ((player.mlbServiceDays || 0) >= 1 || (player.career1?.g || 0) >= 1) ? 1900 : 950;
        const display40Sal = player.mlbMinorSalary || fallback40Sal;
        const msg40 = `ルール5ドラフトでの他球団からの引き抜きを防ぐため、${curTeamName}があなたを【初の40人枠（メジャー契約枠）へプロテクト登録】しました！\n\n・マイナー年俸が40人枠最低保証（${formatMoney(display40Sal)}円）へ上昇します。\n・来季から3A滞在時はマイナーオプション（残り3回）のカウントが開始されます。`;
        await showAlertModal("🛡️ 【MLB】ルール5対策・初の40人枠登録！", msg40, "40人枠入りで勝負！", { policyKey: "mlb_roster_rules", forceShow: true });
        recordCareerHighlight(`🛡️ ルール5ドラフト対策により${curTeamName}の40人枠（メジャー契約枠）へ初登録！`);
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🛡️ 【40人枠プロテクト】 ルール5対策により${curTeamName}の40人枠に初登録されました（マイナー年俸${formatMoney(display40Sal)}円）。</span><br>`;
      } else {
        eventLog += `<span style="color: #64748b;">ℹ️ 【40人枠見送り】 ${curTeamName}のルール5対策プロテクトから外れ、40人枠外のままルール5ドラフトの対象となりました。</span><br>`;
      }
    }

    // ⓪-c オフシーズン：3A好成績選手（DFA・リリース外）へのアジア球界助っ人オファー（MLB在籍2年目以降・マイナー契約・年俸1億円未満のみ）
    const vetPedOff3A = typeof getTopLeagueVeteranPedigree === "function" ? getTopLeagueVeteranPedigree(player) : { hasStrongMlbPedigree: false };
    const mlbLegOff3A = (vetPedOff3A && vetPedOff3A.mlbLegacy)
      || (typeof getMlbVeteranLegacyTier === "function" ? getMlbVeteranLegacyTier(player) : { isLegend: false, isProven: Boolean(vetPedOff3A.hasStrongMlbPedigree) });
    if (player.mlbRosterStatus === "MINORS" && player.mlbContractType !== "MAJOR_GUARANTEED" && player.mlbContractType !== "MAJOR" && (player.salary || 0) < 10000 && (player.mlbYearsCount || 1) >= 2 && getMlbMinorLevel(player) === "3A" && player.offseasonAsianImportCheckedYear !== player.calendarYear && (player.age || 25) >= 24 && (player.age || 25) <= ((mlbLegOff3A.isLegend || mlbLegOff3A.isProven) ? 38 : 34)) {
      player.offseasonAsianImportCheckedYear = player.calendarYear;
      const offImport = evaluateAsianImportOffersForMlbPlayer(player, { requireGood3APerf: true });
      const hcOffImp = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
      const allowNpbOffImp = hcOffImp !== "JP" || (typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player));
      const allowKboOffImp = hcOffImp !== "KR" || (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "KBO"));
      const allowCpblOffImp = hcOffImp !== "TW" || (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "CPBL"));
      const offPool = [...offImport.npbOffers, ...offImport.kboOffers, ...offImport.cpblOffers]
        .filter(o => (o.league !== "NPB" || allowNpbOffImp) && (o.league !== "KBO" || allowKboOffImp) && (o.league !== "CPBL" || allowCpblOffImp));
      if (offPool.length > 0) {
        const srvYearsOff = getMlbServiceYears(player);
        const optsLeftOff = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) : 3;
        const isMinorFaReady = ((player.mlbYearsCount || 1) >= 7 && srvYearsOff < 3 && !player.mlbHasReached40Man) || ((player.mlbOutrightedCount || 0) >= 2 && (player.mlbYearsCount || 1) >= 2);
        const isProtectedProspect = !isMinorFaReady && (player.mlbYearsCount || 1) <= 3 && (player.age || 25) <= 24 && optsLeftOff >= 2;
        if (isProtectedProspect) {
          eventLog += "🌏 3Aでの活躍にアジア球界が関心を示したが、球団が若手有望株として保有を主張しバイアウト交渉は成立せず。\n";
        } else {
          const allowProb = isMinorFaReady ? 0.85 : ((optsLeftOff === 0 || (player.mlbOutrightedCount || 0) >= 1 || (player.age || 25) >= 27) ? 0.72 : 0.42);
          if (Math.random() < allowProb) {
            const buyoutFee = isMinorFaReady ? 0 : Math.round((2000 + Math.random() * 5500) / 500) * 500;
            const importChoices = offPool.map(o => {
              const fg = o.league === "NPB" ? "🇯🇵" : (o.league === "KBO" ? "🇰🇷" : "🇹🇼");
              const formerImpTag = (o.league === "NPB" && o.isExceptionalReacquire)
                ? "【異例の再獲得打診】"
                : ((o.league === "NPB" && o.isFormerTeam) ? "【古巣】" : "");
              const isForeignImp = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, o.league);
              const slotTxtImp = !isForeignImp
                ? "ローカル枠"
                : (o.league === "KBO"
                  ? (o.kboSlotType === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠")
                  : (o.league === "CPBL" ? (o.isIkusei ? "育成洋將" : "洋將枠") : "外国人枠"));
              const yrTxtImp = (o.years || 1) === 1 ? "単年" : `${o.years}年`;
              const totTxtImp = (o.years || 1) >= 2 ? ` / 総額${formatMoney(o.salary * o.years)}円` : "";
              const valLblImp = getOfferValuationLabel(o.salary, player.salary || 0, o.league);
              return {
                label: `${fg} ${formerImpTag}${o.league}・${o.name}（${slotTxtImp} / ${yrTxtImp} 年俸${formatMoney(o.salary)}円${totTxtImp} / ${valLblImp}）`,
                value: {
                  ...o,
                  teamName: o.name,
                  leagueMode: o.league,
                  years: o.years || 1,
                  shortSlot: slotTxtImp,
                  rivalRating: typeof generateRivalRating === "function" ? generateRivalRating(false) : 55
                }
              };
            });
            importChoices.push({ label: `🇺🇸 断ってMLB昇格の夢を追い続ける（現マイナー年俸${formatMoney(player.salary || 600)}円 / 3A残留）`, value: null });
            const bestImpSal = Math.max(...offPool.map(o => o.salary || 0));
            const bestImpVal = getOfferValuationLabel(bestImpSal, player.salary || 0, offPool[0]?.league || "NPB");
            const modalTitle = isMinorFaReady
              ? "🌏 【11月マイナーFA・アジア助っ人オファー】譲渡金なしの直接交渉！"
              : "🌏 【ウィンターミーティング期・アジア助っ人オファー】球団間バイアウト合意！";
            const modalText = isMinorFaReady
              ? `ワールドシリーズ終了から約5日後の11月初旬、マイナーFA権を行使したあなたに対し、今季3Aでの活躍（${offImport.perfSummary}）を高く評価したアジア球界${offPool.length}球団から「主軸助っ人」としての正式オファーが届きました！\n\nマイナーFAによる直接交渉（譲渡金なし）で、提示評価は「${bestImpVal}」です（現年俸${formatMoney(player.salary || 0)}円）。海を渡ってアジアで勝負しますか？`
              : `11月〜12月のウィンターミーティング期、今季3Aでの活躍（${offImport.perfSummary}）を評価したアジア球界から照会があり、所属MLB球団との間で契約バイアウト合意（譲渡金${formatMoney(buyoutFee)}円）に達しました！\n\n${offPool.length}球団から「主軸助っ人」としての正式オファーが届いています（提示評価：${bestImpVal}）。海を渡ってアジアで勝負しますか？`;
            const pickedImp = await triggerEvent({
              title: modalTitle,
              text: modalText,
              choices: importChoices
            });
            if (pickedImp) {
              eventLog += isMinorFaReady
                ? "📝 契約形態：マイナーFAによる直接交渉（譲渡金なし）\n"
                : `📝 契約形態：MLB球団との契約バイアウト合意（譲渡金${formatMoney(buyoutFee)}円）\n`;
              eventLog += applyAsianImportContract(pickedImp);
              return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
            }
          }
        }
      }
    }

    // ① ルール5ドラフト（12月：40人枠外でマイナー滞在中の28歳以下の選手に他球団メジャー枠から指名チャンス）
    const isOff40Man = player.mlbRosterStatus === "MINORS"
      && player.mlbContractType !== "MAJOR_GUARANTEED"
      && player.mlbContractType !== "MAJOR"
      && !player.mlbHasReached40Man
      && (
        player.mlbContractType === "MINOR_INVITE"
        || (player.mlbOutrightedCount || 0) >= 1
        || (player.mlbYearsCount || 1) >= rule5ProtectNeedYears
      );
    const curLvlR5 = getMlbMinorLevel(player);
    const isLatamLockedR5 = Boolean(player.startAge16Latam) && (player.mlbYearsCount || 1) < (player.mlbRule5ProtectYears || 5);
    if (isOff40Man && !isLatamLockedR5 && curLvlR5 !== "DSL" && curLvlR5 !== "R" && getMlbMinorLevelRank(curLvlR5) >= 2 && (player.age || 25) <= 28 && (player.mlbYearsCount || 1) >= 2 && lastSeasonStats) {
      const mKeysR5 = getStatKeys(player.isPitcher);
      const avgStatR5 = mKeysR5.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / mKeysR5.length;
      const c2Last = player.history && player.history.length > 0 ? (player.history[player.history.length - 1].stats2 || {}) : {};
      let good3A = false;
      if (player.isPitcher) {
        const era3A = parseFloat(calcPitcherRates(c2Last).era);
        good3A = (c2Last.ipOuts || 0) >= 60 && !isNaN(era3A) && era3A <= 3.70;
      } else {
        const ops3A = parseFloat(calcRates(c2Last).ops) || 0;
        good3A = (c2Last.ab || 0) >= 80 && ops3A >= 0.760;
      }
      const isUpperR5 = curLvlR5 === "2A" || curLvlR5 === "3A";
      let r5Prob = (avgStatR5 >= 50 || good3A)
        ? Math.min(0.42, 0.05 + Math.max(0, avgStatR5 - 50) * 0.024 + (good3A ? 0.12 : 0) + (curLvlR5 === "3A" ? 0.06 : (curLvlR5 === "2A" ? 0.02 : -0.04)) + ((player.age || 25) <= 24 && isUpperR5 ? 0.05 : 0))
        : 0;
      if ((player.age || 25) >= 27) r5Prob *= 0.50;
      else if ((player.age || 25) === 26 && avgStatR5 < 55) r5Prob *= 0.70;
      r5Prob = Math.max(0, r5Prob);
      if (r5Prob > 0 && Math.random() < r5Prob) {
        const mlbKeys = Object.keys(mlbTeamsData).filter(k => k !== player.teamKey);
        const weightedR5Pool = [];
        mlbKeys.forEach(k => {
          const ph = typeof getMlbTeamProfile === "function" ? (getMlbTeamProfile(k, player)?.phase || "BALANCED") : "BALANCED";
          const w = ph === "SELLER" ? 3 : (ph === "BUYER" ? 1 : 2);
          for (let wi = 0; wi < w; wi++) weightedR5Pool.push(k);
        });
        const newTeamKey = weightedR5Pool.length > 0
          ? weightedR5Pool[Math.floor(Math.random() * weightedR5Pool.length)]
          : mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
        const newTeamName = mlbTeamsData[newTeamKey].name;
        const hcR5 = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
        const hasNpbHistR5 = hasNpbDraftOrPlayHistory(player);
        let declineR5Label = "🇯🇵 MLBでの再起を見限り、日本球界（NPB）復帰を探す";
        if (hcR5 === "JP") {
          declineR5Label = hasNpbHistR5
            ? "🇯🇵 MLBでの再起を見限り、日本球界（NPB）復帰を探す"
            : "🇯🇵 MLBでの再起を見限り、帰国してNPBドラフト会議にエントリーする";
        } else if (hcR5 === "KR") {
          declineR5Label = (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "KBO"))
            ? "🇰🇷 MLBでの再起を見限り、母国・韓国球界（KBO）復帰を探す"
            : "🇰🇷 MLBでの再起を見限り、母国・KBO新人ドラフトにエントリーする";
        } else if (hcR5 === "TW") {
          declineR5Label = (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "CPBL"))
            ? "🇹🇼 MLBでの再起を見限り、母国・台湾球界（CPBL）復帰を探す"
            : "🇹🇼 MLBでの再起を見限り、母国・CPBL選秀會（ドラフト）にエントリーする";
        } else if (hcR5 === "US") {
          declineR5Label = hasNpbHistR5
            ? "🇯🇵 MLBでの再起を見限り、元所属の日本球界（NPB）復帰を探す"
            : "🌏 MLBでの再起を見限り、他リーグ移籍・独立L・引退を探す";
        }
        const r5Choice = await triggerEvent({
          title: "🎯 【MLB】ルール5ドラフト指名！",
          text: `ウィンターミーティングの「ルール5ドラフト」にて、${curTeamName}傘下で40人枠外だったあなたを【${newTeamName}】がメジャー枠前提で指名しました！\n\n※受諾すると来季は${newTeamName}の開幕メジャー枠（最低保証年俸1.2億円）でスタートします。ただしシーズン中に結果を出せずDFAとなった場合、元球団（${curTeamName}）へ「ルール5返還」されます。`,
          choices: [
            { label: `🗽 指名を受け入れ、${newTeamName}でメジャー昇格を掴む！`, value: "accept_r5" },
            { label: declineR5Label, value: "leave" }
          ]
        });
        if (r5Choice === "accept_r5") {
          const keepOptsR5 = typeof player.mlbOptionsRemaining === "number"
            ? player.mlbOptionsRemaining
            : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : 3);
          player.rule5OriginalTeamKey = player.teamKey;
          player.rule5DraftedYear = player.calendarYear || 2026;
          player.isRule5Pick = true;
          player.isRule5PickThisYear = true;
          player.teamKey = newTeamKey;
          player.mlbSameTeamYears = 0;
          recordPlayerTeamMove(false, true);
          player.mlbRosterStatus = "MAJOR";
          if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
          player.mlbHasReached40Man = true;
          player.mlbOptionsRemaining = keepOptsR5;
          player.mlbOptionsLeft = keepOptsR5;
          player._mlbOptionDemotionsThisSeason = 0;
          player._mlbMinorMonthsThisSeason = 0;
          player.mlbMinorLevel = "3A";
          player.mlbYearsAtCurrentLevel = 1;
          player.mlbContractType = "MAJOR_GUARANTEED";
          player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: newTeamKey,
            leagueMode: "MLB",
            isIkusei: false,
            mlbRosterStatus: "MAJOR",
            mlbContractType: "MAJOR_GUARANTEED",
            isMajorMove: true
          });
          player.salary = player.mlbMajorSalary;
          player.contractYearsLeft = 1;
          player.isMultiYearContract = false;
          player.mlbContractElapsedYears = 0;
          player.rivalRating = generateRivalRating(true);
          player.managerTrust = 54;
          recordCareerHighlight(`🎯 ルール5ドラフトにより ${curTeamName}傘下からMLB ${newTeamName}へ移籍（メジャー枠復帰）。`);
          eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🎯 【ルール5ドラフト移籍】 ${newTeamName}から指名を受け、メジャー枠保証で移籍が決定しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
          return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
        } else {
          if (hcR5 === "KR") {
            if (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "KBO")) {
              const aResR5 = await enterAsianLeagueMode("KBO");
              if (aResR5 && aResR5.retired) {
                player.isRetired = true;
                eventLog += aResR5.log || "";
              } else {
                if (aResR5 && !aResR5.alreadyApplied) {
                  applyCrossLeagueTransition(aResR5.leagueMode, {
                    teamKey: aResR5.newTeam,
                    salary: aResR5.salary,
                    years: 1,
                    contractYearsLeft: 0,
                    isIkusei: Boolean(aResR5.isIkuseiContract),
                    kboSlotType: aResR5.kboSlotType,
                    defaultKboForeignSlot: null,
                    managerTrust: 55
                  });
                }
                const kNmR5 = getTeamInfo(player.teamKey).name;
                recordCareerHighlight(`🇰🇷 ルール5ドラフト指名を辞退し、KBO（${kNmR5}）へ復帰。`);
                eventLog += (aResR5 && aResR5.log) || `<span style="color:#0f766e; font-weight:bold;">🇰🇷 【KBO復帰】 ${kNmR5}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
              }
            } else {
              eventLog += await returnToHomeAsianLeagueFromMLB(false);
            }
            return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
          }
          if (hcR5 === "TW") {
            if (typeof hasPlayedHomeLeague === "function" && hasPlayedHomeLeague(player, "CPBL")) {
              const aResR5 = await enterAsianLeagueMode("CPBL");
              if (aResR5 && aResR5.retired) {
                player.isRetired = true;
                eventLog += aResR5.log || "";
              } else {
                if (aResR5 && !aResR5.alreadyApplied) {
                  applyCrossLeagueTransition(aResR5.leagueMode, {
                    teamKey: aResR5.newTeam,
                    salary: aResR5.salary,
                    years: 1,
                    contractYearsLeft: 0,
                    isIkusei: Boolean(aResR5.isIkuseiContract),
                    managerTrust: 55
                  });
                }
                const cNmR5 = getTeamInfo(player.teamKey).name;
                recordCareerHighlight(`🇹🇼 ルール5ドラフト指名を辞退し、CPBL（${cNmR5}）へ復帰。`);
                eventLog += (aResR5 && aResR5.log) || `<span style="color:#0f766e; font-weight:bold;">🇹🇼 【CPBL復帰】 ${cNmR5}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
              }
            } else {
              eventLog += await returnToHomeAsianLeagueFromMLB(false);
            }
            return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
          }
          if (hcR5 === "US" && !hasNpbHistR5) {
            const relUsR5 = await startReleaseAndTryoutFlow("SENRYOKUGAI", curTeamName);
            if (!relUsR5 || relUsR5.retired) player.isRetired = true;
            eventLog += (relUsR5 && relUsR5.log) || "";
            return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
          }
          const npbLog = await returnToNPBFromMLB(false);
          eventLog += npbLog;
          return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
        }
      }
    }

    if (typeof isMlbSuperTwoQualified === "function" && isMlbSuperTwoQualified(player) && !player.isMlbSuperTwo) {
      player.isMlbSuperTwo = true;
      recordCareerHighlight("🌟 サービスタイム上位22%境界（2.126〜2.138年）＆前年86日以上により「スーパー2（Super Two）」資格を取得（年俸調停が通常より1年早く計4回に）！");
      eventLog += `<span style="color: #7c3aed; font-weight: bold;">🌟 【スーパー2資格取得】 サービスタイム上位22%境界・前年86日以上の基準を満たし、通常より1年早く年俸調停権（計4回）を獲得しました！</span><br>`;
    }

    // サービスタイム6.000年（1,032日）到達時、自動的にMLB FA権を取得
    const srvDaysNowMlb = typeof player.mlbServiceDays === "number" ? player.mlbServiceDays : srvYears * 172;
    if (srvDaysNowMlb >= 1032 && !player.mlbIsVeteranFA) {
      player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, { fromLeague: "MLB" });
      recordCareerHighlight("🗽 MLBサービスタイム6.000年（1,032日）に到達し、MLB FA権を取得！");
      eventLog += `<span style="color:#2563eb; font-weight:bold;">🗽 【MLB FA資格取得】 サービスタイム6.000年（1,032日）に到達し、完全FA権を取得しました！</span><br>`;
    }

    // Pre-Arbボーナスプール（2022年CBA準拠：表彰枠[MVP/CYA 3.75億・ROY/主要タイトル 1.1億・非重複]＋WAR上位100人比例配分[WAR>=1.5で約3,500万/WAR]、上限6億）
    if (player.mlbRosterStatus === "MAJOR" && srvYears < 3 && !player.isMlbSuperTwo && !player.mlbIsVeteranFA) {
      const w0Pre = getSeasonTotalWAR(player, player.calendarYear, "MLB", lastSeasonStats);
      const hasMajorPreArb = Array.isArray(lastTitles) && lastTitles.some(t => isSeasonMajorAwardTitleName(t.name));
      const hasRoyOrTitlePre = Array.isArray(lastTitles) && lastTitles.length > 0;
      const awardPoolPart = hasMajorPreArb ? 37500 : (hasRoyOrTitlePre ? 11000 : 0);
      const warPoolPart = w0Pre >= 1.5 ? Math.round((w0Pre * (3100 + Math.random() * 800)) / 500) * 500 : 0;
      const preBonus = Math.min(60000, awardPoolPart + warPoolPart);
      if (preBonus > 0) {
        player.funds = getFunds() + preBonus;
        player.totalSalary = (player.totalSalary || 0) + preBonus;
        const poolDetail = awardPoolPart > 0 && warPoolPart > 0
          ? `表彰枠${formatMoney(awardPoolPart)}円＋WAR配分${formatMoney(warPoolPart)}円`
          : (awardPoolPart > 0 ? `表彰枠` : `WAR上位100人配分`);
        recordCareerHighlight(`💎 Pre-Arbボーナスプール制度（今季WAR ${w0Pre.toFixed(1)}・${poolDetail}）により臨時ボーナス ${formatMoney(preBonus)}円を獲得！`);
        eventLog += `<span style="color:#0f766e; font-weight:bold;">💎 【MLB Pre-Arbボーナスプール】 今季WAR ${w0Pre.toFixed(1)}（${poolDetail}）が評価され、年俸とは別に臨時ボーナス ${formatMoney(preBonus)}円が支給されました！</span><br>`;
      }
    }

    // ② ノンテンダーFA（11月下旬：主にサービスタイム3〜5年目・スーパー2の年俸調停期間、最大20%減額ルール下での費用対効果判定）
    const isArbPeriodPlayer = !player.mlbIsVeteranFA && (srvYears >= 3 || Boolean(player.isMlbSuperTwo)) && srvYears < 6;
    if ((isArbPeriodPlayer || (srvYears >= 3 && srvYears < 6 && (player.salary || 0) >= 35000)) && player.contractYearsLeft === 0 && lastSeasonStats) {
      const mKeysNT = getStatKeys(player.isPitcher);
      const avgStatNT = mKeysNT.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / mKeysNT.length;
      // 調停は前年から最大20%までしか減額できないため、予想調停最低額（前年80%、現実のArb1最低帯$1.2M=1.8億）と成績・故障が見合うかを厳しく見る
      const minExpectedArbSal = Math.max(18000, Math.round((player.salary || 12000) * 0.80));
      let poorCostPerf = false;
      if (player.isPitcher) {
        const eraNT = parseFloat(calcPitcherRates(lastSeasonStats).era);
        const isSpNT = (player.pitcherRole || "SP") === "SP";
        poorCostPerf = isSpNT
          ? ((lastSeasonStats.ipOuts || 0) < 270 || (!isNaN(eraNT) && eraNT >= 4.35))
          : ((lastSeasonStats.g || 0) < 32 || (!isNaN(eraNT) && eraNT >= 4.15));
      } else {
        const paNT = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
        const opsNT = parseFloat(calcRates(lastSeasonStats).ops) || 0;
        poorCostPerf = paNT < 280 || opsNT < 0.710;
      }
      const projWarNT = getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || []);
      const w0NT = getSeasonTotalWAR(player, player.calendarYear, "MLB", lastSeasonStats);
      const arbCheckNT = calculateMLBContractUpdate(player, lastSeasonStats);
      const projArbNT = arbCheckNT ? arbCheckNT.newSalary : minExpectedArbSal;
      const ntTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { marketTier: "MID", phase: "BALANCED" };
      const costRatioCapNT = ntTmProf.marketTier === "SMALL" ? 1.12 : (ntTmProf.marketTier === "BIG" ? 1.75 : 1.45);
      const isLongInjuryArbNT = (player.pendingRehabGames || 0) >= 80 && avgStatNT < 66 && projArbNT >= 20000;
      const isCostBrokenNT = projArbNT > Math.max(0, projWarNT * 125000) * costRatioCapNT && projArbNT >= (ntTmProf.marketTier === "SMALL" ? 24000 : 35000);
      const isSmallMarketHighArb = ntTmProf.marketTier === "SMALL" && projArbNT >= 55000 && w0NT < 2.2;
      const isNegativeWarNT = w0NT < 0.0 && (avgStatNT <= 60 || projArbNT >= 20000);
      const isCheapPositiveProtectedNT = projArbNT < 25000 && w0NT >= 0.5 && !isLongInjuryArbNT;
      if (!isCheapPositiveProtectedNT && (isLongInjuryArbNT || isCostBrokenNT || isSmallMarketHighArb || isNegativeWarNT || ((poorCostPerf || avgStatNT <= 57) && (minExpectedArbSal >= 35000 || avgStatNT <= 57)))) {
        let ntProb = 0.28 + (avgStatNT < 54 ? 0.16 : 0) + (minExpectedArbSal >= 80000 ? 0.18 : (minExpectedArbSal >= 35000 ? 0.08 : 0.02));
        if (isLongInjuryArbNT) ntProb += 0.25;
        if (ntTmProf.marketTier === "SMALL") ntProb += (projArbNT >= 45000 ? 0.24 : 0.14);
        else if (ntTmProf.marketTier === "BIG") ntProb -= 0.14;
        ntProb = Math.max(0.10, Math.min(0.88, ntProb));
        if (Math.random() < ntProb) {
          player.mlbUnder25Rule = false;
          player.contractYearsLeft = 0;
          player.contractAnnualSalary = 0;
          player.isMultiYearContract = false;
          const smallMarketNote = ntTmProf.marketTier === "SMALL"
            ? `\n（※予算規模の限られるスモールマーケット球団のため、高騰した調停年俸の支払いを回避する決断を下しました）`
            : "";
          await showAlertModal(
            "📄 【MLB】ノンテンダーFA通告（契約非提示）",
            `11月下旬の契約提示期限にあたり、${curTeamName}は年俸調停ルール（前年から最大20%減まで＝最低予想年俸${formatMoney(minExpectedArbSal)}円）と今季の成績・貢献度（費用対効果）を比較した結果、来季の契約を提示しない「ノンテンダー」を選択しました。${smallMarketNote}\n\nウェイバー期間なしで即座に自由契約（FA）となり、前契約の年俸水準をリセットして他球団と再契約できます。`,
            "FA市場で再起を図る",
            { policyKey: "mlb_roster_rules", forceShow: true }
          );
          recordCareerHighlight(`📄 ${curTeamName}からノンテンダーFA通告を受け、自由契約（FA市場）へ。`);
          const allowOriginResignNT = Boolean(isLongInjuryArbNT || (ntTmProf.marketTier === "SMALL" && Math.random() < 0.35) || Math.random() < 0.20);
          const ntRes = await startMLBChallenge("MLB ノンテンダーFA", lastSeasonStats, lastTitles, { allowStay: allowOriginResignNT, isReleased: true });
          if (ntRes.moved) {
            eventLog += `<span style="color: #c53030; font-weight: bold;">📄 【ノンテンダーFA】 ${curTeamName}から契約非提示となりFA市場へ。</span><br>` + ntRes.log;
            return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
          } else {
            const npbLog = await returnToNPBFromMLB(true);
            eventLog += `<span style="color: #c53030; font-weight: bold;">📄 【ノンテンダーFA】 ${curTeamName}から契約非提示。MLB他球団から契約オファーが届かず、次の道を模索しました。</span><br>` + npbLog;
            return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
          }
        }
      }
    }

    // ③ マイナーリーグFA（マイナー通算7年以上で調停未達、2回目以降のアウトライト後オフ、またはリリース後/マイナーFA再契約の単年満了オフに資格取得）
    const isMinorFaEligible = player.mlbRosterStatus === "MINORS"
      && player.contractYearsLeft === 0
      && player.mlbMinorFaCheckedYear !== player.calendarYear
      && (
        Boolean(player.mlbSignedAsMinorFAOrReleased)
        || ((player.mlbYearsCount || 1) >= 7 && srvYears < 3)
        || ((player.mlbOutrightedCount || 0) >= 2 && (player.mlbYearsCount || 1) >= 2)
      );
    if (isMinorFaEligible) {
      player.mlbMinorFaCheckedYear = player.calendarYear;
      const curMinLvlFa = getMlbMinorLevel(player);
      const minorFaReason = player.mlbSignedAsMinorFAOrReleased
        ? `単年マイナーFA／リリース後再契約の契約満了規定（所属階級 ${curMinLvlFa}）`
        : ((player.mlbOutrightedCount || 0) >= 2
          ? "複数回の40人枠外し（アウトライト）規定"
          : `マイナー通算${player.mlbYearsCount || 7}年経過規定（7年ルール／所属階級 ${curMinLvlFa}）`);
      const hasMlbStatsMfa = lastSeasonStats && ((lastSeasonStats.g || 0) >= 10);
      const mfaPrev = await startMLBChallenge("MLB マイナーFA", hasMlbStatsMfa ? lastSeasonStats : null, lastTitles, { previewOnly: true, allowStay: true });

      const mfaBoardTop = [
        { label: `🤝 ${curTeamName}傘下とマイナー再契約して昇格を目指す`, value: { type: "stay_minor" } }
      ];
      const mfaBoardGroups = [];
      if (mfaPrev && mfaPrev.offerCount > 0 && Array.isArray(mfaPrev.offerChoices) && mfaPrev.offerChoices.length > 0) {
        const topMfaSal = Math.max(...mfaPrev.offers.map(o => o.annualSalary || 0));
        mfaBoardGroups.push({
          id: "MLB_MINOR_FA",
          summaryLabel: `🗽 MLB他球団マイナーFAオファー（${mfaPrev.offers.length}球団｜最高: 年俸${formatMoney(topMfaSal)}円）`,
          detailTitle: mfaPrev.modalTitle || "🗽 MLB マイナーFAオファー一覧",
          detailText: `${mfaPrev.offerIntro || "MLB他球団からマイナー／スプリット契約オファーが届いています。"}\n他リーグ復帰や現球団残留と比較したい場合は統合ボードへ戻れます。`,
          offers: mfaPrev.offerChoices.map(c => ({
            label: c.label,
            value: { type: "minor_fa", mlbOffer: c.value }
          }))
        });
      }

      const hcMfa = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
      const isLatamMfa = typeof isLatamHomeCountry === "function" && isLatamHomeCountry(player);
      if ((hcMfa === "US" || isLatamMfa) && !hasNpbDraftOrPlayHistory(player) && typeof evaluateAsianImportOffersForMlbPlayer === "function") {
        const impMfa = evaluateAsianImportOffersForMlbPlayer(player);
        [
          { lgCode: "NPB", fg: "🇯🇵", list: impMfa.npbOffers || [] },
          { lgCode: "KBO", fg: "🇰🇷", list: impMfa.kboOffers || [] },
          { lgCode: "CPBL", fg: "🇹🇼", list: impMfa.cpblOffers || [] }
        ].forEach(({ lgCode, fg, list }) => {
          if (list.length === 0) return;
          const topSalM = Math.max(...list.map(o => o.salary || 0));
          mfaBoardGroups.push({
            id: lgCode,
            summaryLabel: `${fg} 【助っ人移籍】${lgCode}オファー（${list.length}球団｜最高: 年俸${formatMoney(topSalM)}円）`,
            detailTitle: `${fg} ${lgCode} 獲得オファー一覧（${list.length}球団）`,
            detailText: `${lgCode}球団から届いている助っ人オファーです。統合ボードへ戻って他リーグと比較できます。`,
            offers: list.map(o => {
              const isForeignMfa = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, o.league);
              const slotLblMfa = !isForeignMfa
                ? "ローカル枠"
                : (o.league === "KBO"
                  ? (o.kboSlotType === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠")
                  : (o.league === "CPBL"
                    ? (o.isIkusei ? "育成洋將" : "洋將枠")
                    : (o.isIkusei ? "育成枠" : "外国人枠")));
              const yrLblMfa = (o.years || 1) === 1 ? "単年" : `${o.years}年`;
              const totLblMfa = (o.years || 1) >= 2 ? ` / 総額${formatMoney(o.salary * o.years)}円` : "";
              const tierTagMfa = o.isLegendImport ? "レジェンド助っ人" : (o.isStarImport ? "主力助っ人" : "");
              const formerMfaTag = (o.league === "NPB" && o.isExceptionalReacquire)
                ? "【異例の再獲得打診】"
                : ((o.league === "NPB" && o.isFormerTeam) ? "【古巣】" : "");
              const valLblMfa = typeof getOfferValuationLabel === "function"
                ? ` / ${getOfferValuationLabel(o.salary, player.salary || 0, o.league)}`
                : "";
              return {
                label: `${fg} ${formerMfaTag}${o.league}・${o.name}（${slotLblMfa}${tierTagMfa ? ` / ${tierTagMfa}` : ""} / ${yrLblMfa} 年俸${formatMoney(o.salary)}円${totLblMfa}${valLblMfa}）`,
                value: {
                  type: "asian_import",
                  offer: {
                    ...o,
                    teamName: o.name,
                    leagueMode: o.league,
                    years: o.years || 1,
                    shortSlot: slotLblMfa,
                    rivalRating: typeof generateRivalRating === "function" ? generateRivalRating(false) : 55,
                    tag: tierTagMfa || undefined
                  }
                }
              };
            })
          });
        });
        mfaBoardGroups.push({
          id: "US_INDIE",
          offers: [{ label: "🇺🇸 米独立リーグ（アトランティックL等）へ挑戦する", value: { type: "us_indie" } }]
        });
      } else {
        const npbMfaLabel = hasNpbDraftOrPlayHistory(player)
          ? "🇯🇵 日本球界（NPB）への復帰を探す"
          : (hcMfa === "JP"
            ? "🇯🇵 帰国してNPBドラフト会議にエントリーする（日本人枠）"
            : (hcMfa === "KR"
              ? "🇰🇷 母国・韓国球界（KBO）／NPBへの移籍を探す"
              : (hcMfa === "TW"
                ? "🇹🇼 母国・台湾球界（CPBL）／NPBへの移籍を探す"
                : "🌏 アジア球界（NPB・KBO・CPBL）への移籍を探す")));
        mfaBoardGroups.push({
          id: "ASIA_HOME",
          offers: [{ label: npbMfaLabel, value: { type: "npb" } }]
        });
      }

      const mfaBoardBottom = [
        { label: "⚾ 現役を引退する", value: { type: "retire" } }
      ];

      const mfaNoOfferNote = !(mfaPrev && mfaPrev.offerCount > 0)
        ? "\n※MLB他球団からのマイナーFA獲得オファーは今回届きませんでした。"
        : "";
      const mfaPicked = await openUnifiedOfferBoard({
        title: "⚾ 【MLB】7年ルール・マイナーリーグFA（統合オファーボード）",
        text: `${minorFaReason}により、所属階級（R〜3A）に関わらず${curTeamName}傘下から「マイナーリーグFA」の資格を取得しました！${mfaNoOfferNote}\nMLB他球団オファー・現球団残留・母国／アジア球界移籍・引退を一括比較して選択してください。`,
        directActionsTop: mfaBoardTop,
        groups: mfaBoardGroups,
        directActionsBottom: mfaBoardBottom
      });

      if (mfaPicked && mfaPicked.type === "minor_fa" && mfaPicked.mlbOffer) {
        recordCareerHighlight(`⚾ ${curTeamName}傘下からマイナーリーグFA権を行使。`);
        const mfaRes = await startMLBChallenge("MLB マイナーFA", hasMlbStatsMfa ? lastSeasonStats : null, lastTitles, { prebuiltChosen: mfaPicked.mlbOffer });
        if (mfaRes.moved) {
          eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🗽 【マイナーFA移籍】 新天地で再びメジャー昇格を目指します。</span><br>` + mfaRes.log;
          return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
        }
        eventLog += `<span style="color: #475569; font-weight: bold;">🤝 【マイナー再契約】 他球団からのオファーを見送り、${curTeamName}傘下への残留を選択しました。</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears };
      } else if (mfaPicked && mfaPicked.type === "asian_import" && mfaPicked.offer) {
        recordCareerHighlight(`⚾ ${curTeamName}傘下からマイナーリーグFA権を行使しアジア球界へ。`);
        eventLog += applyAsianImportContract(mfaPicked.offer);
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
      } else if (mfaPicked && mfaPicked.type === "us_indie") {
        await simulateUsIndieLeague(player.age || 25, "MLBマイナーFA→米独立L");
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🇺🇸 【米独立リーグ挑戦】 米国独立リーグで再昇格を目指します。</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears };
      } else if (mfaPicked && mfaPicked.type === "npb") {
        const npbLog = await returnToNPBFromMLB(false);
        eventLog += npbLog;
        return { log: eventLog, transferred: true, movedTeam: !player.isRetired, mlbStayYears };
      } else if (mfaPicked && mfaPicked.type === "retire") {
        player.isRetired = true;
        eventLog += `<span style="color: #744210; font-weight: bold;">🎤 マイナーFAを機に現役引退を決断しました。</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears };
      } else {
        const mfaNextMinorSal = typeof calculateMlbMinorNextSalary === "function" ? calculateMlbMinorNextSalary(player) : (player.mlbMinorSalary || 560);
        player.mlbMinorSalary = mfaNextMinorSal;
        if (player.mlbContractType !== "MAJOR_GUARANTEED") {
          player.mlbSignedAsMinorFAOrReleased = true;
        }
        if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
        eventLog += `<span style="color: #475569; font-weight: bold;">🤝 【マイナー再契約】 マイナーFA権を行使せず、${curTeamName}傘下への残留を選択しました（マイナー年俸${formatMoney(player.salary)}円）。</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears };
      }
    }

    const isMlbClubControl = !player.mlbIsVeteranFA && srvDaysNowMlb < 1032;
    let didExerciseOptOutThisOffseason = false;
    if (isMlbClubControl) {
      // 年俸調停前（FA前）の若手有望株・主力に対する球団からの長期契約延長オファー
      const extKeys = getStatKeys(player.isPitcher);
      const extAvg = extKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / extKeys.length;
      const extAge = player.age || 23;
      const isMinorTopProspectExt = player.mlbRosterStatus === "MINORS"
        && (getMlbMinorLevel(player) === "2A" || getMlbMinorLevel(player) === "3A")
        && extAge <= 22 && srvYears <= 1
        && ((player.mlbDraftRound != null && player.mlbDraftRound <= 2) || extAvg >= 58);
      let isMajorYoungStarExt = false;
      if (player.mlbRosterStatus === "MAJOR" && lastSeasonStats) {
        if (player.isPitcher) {
          const eraExt = parseFloat(calcPitcherRates(lastSeasonStats).era);
          const ipOExt = lastSeasonStats.ipOuts || 0;
          isMajorYoungStarExt = !isNaN(eraExt) && ((ipOExt >= 270 && eraExt <= 3.70) || ((lastSeasonStats.g || 0) >= 42 && ((lastSeasonStats.sv || 0) + (lastSeasonStats.hld || 0)) >= 18 && eraExt <= 3.00));
        } else {
          const paExt = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
          const opsExt = parseFloat(calcRates(lastSeasonStats).ops) || 0;
          isMajorYoungStarExt = paExt >= 300 && opsExt >= 0.775;
        }
      }
      const extTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { marketTier: "MID" };
      const isEarlyStageExt = player.mlbRosterStatus === "MINORS" || srvYears < 3;
      const extMarketProbAdj = isEarlyStageExt
        ? (extTmProf.marketTier === "SMALL" ? 0.06 : (extTmProf.marketTier === "BIG" ? 0.04 : 0.02))
        : (extTmProf.marketTier === "BIG" ? 0.10 : (extTmProf.marketTier === "SMALL" ? -0.08 : 0));
      const extOfferProb = Math.max(0, (isMajorYoungStarExt
        ? (srvYears < 3 ? 0.42 : 0.28)
        : (isMinorTopProspectExt ? 0.22 : 0)) + extMarketProbAdj);
      const hasExtBreakoutWar = player.mlbRosterStatus === "MAJOR" && lastSeasonStats
        && typeof getSeasonTotalWAR === "function"
        && getSeasonTotalWAR(player, player.calendarYear, "MLB", lastSeasonStats) >= 3.2;
      const meetsMinorExtQual = isMinorTopProspectExt && srvYears <= 1 && extAge <= 22 && extAvg >= 58;
      const meetsMajorExtQual = isMajorYoungStarExt && srvYears >= 1 && srvYears <= 4 && extAge <= 28
        && (extAvg >= 64 || hasExtBreakoutWar || (Array.isArray(lastTitles) && lastTitles.length > 0));
      if (player.contractYearsLeft === 0
        && (meetsMinorExtQual || meetsMajorExtQual)
        && !player.hasSignedMlbPreFaExtension
        && player.mlbPreArbExtCheckedYear !== player.calendarYear
        && extOfferProb > 0
        && Math.random() < extOfferProb) {
        player.mlbPreArbExtCheckedYear = player.calendarYear;
        const hasExtTitle = Array.isArray(lastTitles) && lastTitles.length > 0;
        const isSuperYoungExt = player.mlbRosterStatus !== "MINORS" && extAvg >= 76 && (player.age || 25) <= 24 && hasExtTitle;
        const isArbSuperstarExt = player.mlbRosterStatus !== "MINORS" && srvYears >= 3 && extAvg >= 76 && extAge <= 26 && (hasExtTitle || hasExtBreakoutWar);
        const extYears = (isSuperYoungExt || isArbSuperstarExt)
          ? (8 + Math.floor(Math.random() * 4)) // 世代最強の超大物若手・調停期MVP級は8〜11年（Witt Jr./Guerrero Jr./Trout型）
          : (5 + Math.floor(Math.random() * 5)); // 通常は5〜9年
        const extMarketSalMult = extTmProf.marketTier === "BIG" ? 1.08 : (extTmProf.marketTier === "SMALL" ? 0.88 : 1.0);
        let rawExtAav;
        let extBonus;
        let extTotal;
        if (player.mlbRosterStatus === "MINORS") {
          rawExtAav = (65000 + Math.max(0, extAvg - 58) * 6500 + (hasExtTitle ? 10000 : 0)) * extMarketSalMult;
          rawExtAav = Math.max(60000, Math.min(165000, Math.round(rawExtAav / 5000) * 5000));
          extBonus = Math.round((rawExtAav * 0.20) / 1000) * 1000;
          extTotal = Math.min(1500000, rawExtAav * extYears + extBonus);
        } else {
          const isTwoWayExt = typeof isTwoWayActive === "function" && isTwoWayActive(player);
          const maxMajorExtAav = isArbSuperstarExt
            ? ((extTmProf.marketTier === "BIG" || isTwoWayExt || hasExtTitle) ? 600000 : 580000)
            : 420000;
          const maxMajorExtTotal = isArbSuperstarExt ? 6500000 : 4500000;
          rawExtAav = (200000 + Math.max(0, extAvg - 64) * 16000 + (hasExtTitle ? 30000 : 0) + (isArbSuperstarExt ? 85000 : 0)) * extMarketSalMult;
          rawExtAav = Math.max(160000, Math.min(maxMajorExtAav, Math.round(rawExtAav / 5000) * 5000));
          extBonus = Math.round((rawExtAav * 0.25) / 1000) * 1000;
          extTotal = Math.max(1200000, Math.min(maxMajorExtTotal, rawExtAav * extYears + extBonus));
        }
        const extStageLabel = srvYears < 3 ? "調停権取得前（Pre-Arb）" : "FA取得前（調停期間）";
        const extChoice = await triggerEvent({
          title: `📝 【MLB】${extStageLabel} 若手長期契約延長オファー！`,
          text: `${curTeamName}があなたの将来性を高く評価し、調停権・FA権の行使期間を買い取る【超大型・長期契約延長】を提示してきました！\n\n・契約内容：${extYears}年 年俸${formatMoney(rawExtAav)}円（メジャー完全保証）\n・契約金：${formatMoney(extBonus)}円（即時支給）\n・総額：${formatMoney(extTotal)}円\n\n早期に生涯安泰の保証を手にするか、拒否して調停・FA市場でのさらなる高騰を狙いますか？`,
          choices: [
            { label: `✍️ 契約延長にサインする（${extYears}年 総額${formatMoney(extTotal)}円）`, value: "sign" },
            { label: "🔥 断って単年契約（調停・FA）で勝負を続ける", value: "decline" }
          ]
        });
        if (extChoice === "sign") {
          player.mlbContractType = "MAJOR_GUARANTEED";
          player.mlbRosterStatus = "MAJOR";
          if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
          player.mlbHasReached40Man = true;
          player.mlbMajorSalary = rawExtAav;
          player.mlbMinorSalary = rawExtAav;
          player.salary = rawExtAav;
          player.contractYearsLeft = extYears;
          player.contractAnnualSalary = rawExtAav;
          player.isMultiYearContract = true;
          player.mlbContractElapsedYears = 0;
          player.hasSignedMlbPreFaExtension = true;
          player.hasMlbNoTradeClause = extYears >= 6 && rawExtAav >= 100000;
          player.funds = getFunds() + extBonus;
          player.totalSalary = (player.totalSalary || 0) + extBonus;
          player.managerTrust = Math.min(95, (player.managerTrust || 60) + 12);
          recordCareerHighlight(`📝 ${curTeamName}と${extStageLabel}の長期契約延長（${extYears}年 総額${formatMoney(extTotal)}円）を締結！`);
          eventLog += `<span style="color: #2b6cb0; font-size: 14px; font-weight: bold;">📝 【長期契約延長締結】 ${curTeamName}と${extYears}年 年俸${formatMoney(rawExtAav)}円（契約金${formatMoney(extBonus)}円 / 総額${formatMoney(extTotal)}円）の大型延長契約に合意しました！</span><br>`;
          return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears: 0 };
        }
        eventLog += `<span style="color: #64748b; font-size: 13px;">📝 【契約延長見送り】 ${curTeamName}からの${extYears}年・総額${formatMoney(extTotal)}円の延長オファーを断り、単年勝負を選択しました。</span><br>`;
      }
      // 球団保有期間（25歳未満ルールまたはMLBドラフト契約）かつサービスタイム6年未満のオフはFA不可
    }
    // ポスティング等の大型複数年契約に付帯するオプトアウト権は、サービスタイム6年未満（isMlbClubControl）でも必ず行使判断を提示する
    if (player.contractYearsLeft >= 2 && player.isMultiYearContract && (
      (player.mlbOptOutAfterYear1 && (player.mlbContractElapsedYears || 1) === 1) ||
      (player.hasMlbOptOut && (player.mlbContractElapsedYears || 1) >= Math.max(2, player.mlbOptOutYear || 2))
    )) {
      const remYearsAfterThis = Math.max(1, player.contractYearsLeft - 1);
      const optOutChoice = await triggerEvent({
        title: "🇺🇸 オプトアウト権の行使判断",
        policyKey: "mlb_roster_rules",
        forceShow: true,
        text: `現在の契約（残り${remYearsAfterThis}年 / 年俸${formatMoney(player.contractAnnualSalary || player.salary)}円）を破棄してFA市場に出ますか？`,
        choices: [
          { label: "🗽 オプトアウトを行使してFA市場へ出る", value: "optout" },
          { label: `🤝 行使せず契約継続（残り${remYearsAfterThis}年）`, value: "keep" }
        ]
      });
      player.hasMlbOptOut = false;
      player.mlbOptOutAfterYear1 = false;
      if (optOutChoice === "optout") {
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.hasMlbClubOption = false;
        player.mlbClubOptionSalary = 0;
        player.mlbClubOptionBuyout = 0;
        player.mlbDeferredAnnualAmount = 0;
        player.mlbDeferredRatio = 0;
        didExerciseOptOutThisOffseason = true;
        recordCareerHighlight(`🗽 ${curTeamName}との複数年契約をオプトアウト（破棄）し、FA市場へ宣言。`);
        eventLog += `<span style="color: #dd6b20; font-weight: bold;">🗽 【オプトアウト行使】 残余契約を破棄し、自由契約（FA）として移籍市場へ出ます！</span><br>`;
      }
    }
    if (player.contractYearsLeft === 0 && ((player.mlbDeferredAnnualAmount || 0) > 0 || (player.mlbDeferredRatio || 0) > 0)) {
      player.mlbDeferredAnnualAmount = 0;
      player.mlbDeferredRatio = 0;
    }
    if (!transferred && player.contractYearsLeft === 0 && player.hasMlbClubOption) {
      const optSal = Math.max(12000, Number(player.mlbClubOptionSalary) || Number(player.salary) || 12000);
      const optBuyout = Math.max(0, Number(player.mlbClubOptionBuyout) || 0);
      const mktValClubOpt = typeof calcMlbMarketAnnualSalary === "function"
        ? calcMlbMarketAnnualSalary(lastSeasonStats, lastTitles || [])
        : ((typeof getProjectedNextWAR === "function" ? Math.max(0, getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || [])) : 1.5) * 160000);
      const severeInjuryClubOpt = Boolean((player.injuryGamesLeft || 0) >= 60 || (player.rehabGamesLeft || 0) >= 40);
      const worthRatio = optSal > 0 ? (mktValClubOpt / optSal) : 0;
      const exerciseProb = severeInjuryClubOpt
        ? 0.08
        : (worthRatio >= 0.95 ? 0.92 : (worthRatio >= 0.78 ? 0.78 : (worthRatio >= 0.65 ? 0.25 : 0.05)));
      const exercisedClubOpt = !severeInjuryClubOpt && worthRatio >= 0.78
        ? (Math.random() < exerciseProb)
        : (Math.random() < exerciseProb);
      player.hasMlbClubOption = false;
      player.mlbClubOptionSalary = 0;
      player.mlbClubOptionBuyout = 0;
      if (exercisedClubOpt) {
        player.contractYearsLeft = 1;
        player.salary = optSal;
        player.contractAnnualSalary = optSal;
        player.mlbMajorSalary = optSal;
        player.isMultiYearContract = false;
        player.mlbContractElapsedYears = (player.mlbContractElapsedYears || 0) + 1;
        recordCareerHighlight(`📋 ${curTeamName}がクラブオプションを行使！年俸${formatMoney(optSal)}円で1年残留決定。`);
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">📋 【クラブオプション行使】 ${curTeamName}が球団選択権を行使！年俸${formatMoney(optSal)}円で1年残留が決定しました。</span><br>`;
        transferred = true;
        movedTeam = false;
      } else {
        if (optBuyout > 0) {
          player.funds = getFunds() + optBuyout;
          player.totalSalary = (player.totalSalary || 0) + optBuyout;
        }
        recordCareerHighlight(`💰 ${curTeamName}がクラブオプションを破棄（バイアウト金${formatMoney(optBuyout)}円を獲得しFA市場へ）。`);
        eventLog += `<span style="color: #b7791f; font-weight: bold;">💰 【クラブオプション破棄】 ${curTeamName}は球団選択権を行使せず（バイアウト金${formatMoney(optBuyout)}円を獲得）、FA市場へ出ます！</span><br>`;
      }
    }
    if (!transferred && player.contractYearsLeft === 0 && (!isMlbClubControl || didExerciseOptOutThisOffseason)) {
      // ③ クオリファイング・オファー（QO：2026年公式基準1年35億円 / $23.15M）の判定（2012〜2026実例準拠）
      let qoEligible = false;
      let qoOfferProb = 0;
      const alreadyGotQo = Boolean(player.hasReceivedMlbQO);
      const wasTradedMid = Boolean(player.tradedMidSeasonThisYear);
      const w0Qo = getSeasonTotalWAR(player, player.calendarYear, "MLB", lastSeasonStats);
      const w1Qo = getSeasonTotalWAR(player, (player.calendarYear || 2026) - 1, "MLB");
      const twoYrAvgQo = (w0Qo + w1Qo) / 2;
      const projWarQo = getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || []);
      const qoAge = player.age || 28;
      const qoGames = (lastSeasonStats && lastSeasonStats.g) ? lastSeasonStats.g : 0;
      const isMajorFullSeasonQo = player.mlbRosterStatus === "MAJOR" && (
        (player.isPitcher ? qoGames >= 8 : qoGames >= 25) || w1Qo >= 3.5
      );
      if (!alreadyGotQo && !wasTradedMid && lastSeasonStats && isMajorFullSeasonQo) {
        const isSpQo = Boolean(player.isPitcher) && (player.pitcherRole || "SP") === "SP";
        const isRpQo = Boolean(player.isPitcher) && (player.pitcherRole || "SP") !== "SP";
        const isLowDefCornerQo = !player.isPitcher && (player.posKey === "1B" || player.posKey === "DH");
        const qoTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { marketTier: "MID" };
        const isSmallMarketQo = qoTmProf.marketTier === "SMALL";
        const isBigMarketQo = qoTmProf.marketTier === "BIG";
        const qoMarketAdj = isBigMarketQo ? 0.12 : (isSmallMarketQo ? -0.24 : 0);

        // 年齢別のフロント慎重度（34歳〜は受諾時の急落・トレード不可リスクを強く織り込む）
        let qoAgeMult = 1.0;
        if (qoAge >= 37) qoAgeMult = isSmallMarketQo ? 0 : 0.22;
        else if (qoAge === 36) qoAgeMult = isSmallMarketQo ? 0.25 : 0.45;
        else if (qoAge >= 34) qoAgeMult = isSmallMarketQo ? 0.50 : 0.68;
        else if (qoAge >= 32) qoAgeMult = 0.88;

        // 36歳以上は「明確に市場価値がQOを上回る超主力」のみ対象
        const failsVeteranBar =
          (qoAge >= 37 && !(w0Qo >= 4.8 && projWarQo >= 3.5)) ||
          (qoAge === 36 && !(w0Qo >= 4.0 && projWarQo >= 3.0)) ||
          (qoAge >= 34 && projWarQo < 2.5 && !(isRpQo && w0Qo >= 2.5));

        if (!failsVeteranBar && qoAgeMult > 0) {
          if (isRpQo) {
            // リリーフ：35億円は守護神最高峰水準のため、エリート守護神（Díaz / Bednar / Morejon級）のみ対象
            if (w0Qo >= 2.4 || twoYrAvgQo >= 2.2) {
              qoEligible = true;
              const baseRp = 0.78 + Math.random() * 0.14 + (isSmallMarketQo ? -0.22 : (isBigMarketQo ? 0.08 : 0));
              qoOfferProb = Math.max(0.15, Math.min(0.95, baseRp * qoAgeMult));
            } else if ((w0Qo >= 1.8 || twoYrAvgQo >= 1.7) && qoAge <= 32 && !isSmallMarketQo) {
              qoEligible = true;
              const baseRpMid = 0.34 + Math.random() * 0.24 + qoMarketAdj;
              qoOfferProb = Math.max(0.10, Math.min(0.75, baseRpMid * qoAgeMult));
            }
          } else if (isSpQo) {
            // 先発投手：市場高騰のため2年実績があれば単年不振でも提示されやすい（Imanaga / Gallen / Woodruff / King実例）
            if (w0Qo >= 3.3 || (twoYrAvgQo >= 2.9 && projWarQo >= 2.4)) {
              qoEligible = true;
              const baseSp = (w0Qo >= 4.0 ? 0.94 : 0.86) + Math.random() * 0.06 + (projWarQo < 3.2 ? qoMarketAdj * 0.5 : 0);
              qoOfferProb = Math.max(0.15, Math.min(0.98, baseSp * qoAgeMult));
            } else if (qoAge <= 33 && (w0Qo >= 1.9 || (twoYrAvgQo >= 2.1 && w1Qo >= 2.8)) && projWarQo >= 1.8) {
              qoEligible = true;
              const baseSpMid = 0.42 + Math.random() * 0.26 + qoMarketAdj;
              qoOfferProb = Math.max(0.10, Math.min(0.84, baseSpMid * qoAgeMult));
            }
          } else {
            // 野手：1B/DHは守備価値が低いため要求WARを+0.5引き上げ（Schwarber級は確定、Arraez/O'Hearn級は見送り）
            const coreBarW0 = isLowDefCornerQo ? 4.0 : 3.5;
            const coreBar2Y = isLowDefCornerQo ? 3.5 : 3.1;
            const midBarW0 = isLowDefCornerQo ? 2.9 : 2.3;
            if (w0Qo >= coreBarW0 || (twoYrAvgQo >= coreBar2Y && projWarQo >= 2.5)) {
              qoEligible = true;
              const baseBat = (w0Qo >= coreBarW0 + 0.7 ? 0.94 : 0.86) + Math.random() * 0.06 + (projWarQo < 3.3 ? qoMarketAdj * 0.5 : 0);
              qoOfferProb = Math.max(0.15, Math.min(0.98, baseBat * qoAgeMult));
            } else if (qoAge <= 32 && w0Qo >= midBarW0 && projWarQo >= 2.1) {
              qoEligible = true;
              const baseBatMid = 0.38 + Math.random() * 0.26 + qoMarketAdj;
              qoOfferProb = Math.max(0.08, Math.min(0.82, baseBatMid * qoAgeMult));
            }
          }
        }
      }

      if (qoEligible && qoOfferProb > 0) {
        if (Math.random() < qoOfferProb) {
          player.hasReceivedMlbQO = true;
          const curTeamName = getTeamInfo(player.teamKey).name;
          const qoSalary = 350000; // 2026年公式基準額：単年35億円（$2,315万）
          const qoDecision = await triggerEvent({
            title: "💰 【MLB】クオリファイング・オファー（QO）",
            text: `📊 今季WAR ${w0Qo.toFixed(1)}（期待WAR ${projWarQo.toFixed(1)}）が評価され、${curTeamName}から2026年公式基準の単年 ${formatMoney(qoSalary)}円（35億円・完全保証）のQOが提示されました。\n※生涯1回限りの提示です。拒否してFA宣言すると、獲得球団にドラフト権喪失ペナルティが課されます。`,
            choices: [
              { label: `✍️ QOを受諾して単年${formatMoney(qoSalary)}円で残留`, value: "accept_qo" },
              { label: "🗽 QOを拒否してFA宣言する", value: "reject_qo" }
            ]
          });

          if (qoDecision === "accept_qo") {
            player.mlbContractType = "MAJOR_GUARANTEED";
            player.mlbRosterStatus = "MAJOR";
            if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
            player.mlbMajorSalary = qoSalary;
            player.mlbMinorSalary = qoSalary;
            player.salary = qoSalary;
            player.contractYearsLeft = 1;
            player.contractAnnualSalary = qoSalary;
            player.isMultiYearContract = false;
            player.mlbContractElapsedYears = 0;
            player.hasMlbOptOut = false;
            player.managerTrust = Math.min(100, (player.managerTrust || 60) + 8);
            recordCareerHighlight(`💰 ${curTeamName}からのクオリファイング・オファー（単年${formatMoney(qoSalary)}円）を受諾して残留。`);
            eventLog += `<span style="color: #2b6cb0; font-size: 14px; font-weight: bold;">💰 【クオリファイング・オファー受諾】 ${curTeamName}が提示した単年 ${formatMoney(qoSalary)}円（メジャー完全保証）のQOを受諾し、1年契約で残留が決定しました！</span><br>`;
            return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears: 0 };
          } else {
            player.declinedMlbQOThisOffseason = true;
            player._declinedQOThisOffseason = true;
            const qoWarnMsg = projWarQo < 3.0
              ? `⚠️ 期待WAR ${projWarQo.toFixed(1)}でのQO拒否のため、ドラフト指名権喪失を嫌った球団が獲得に慎重な姿勢を見せています。`
              : `獲得他球団にドラフト指名権喪失ペナルティが適用されます。`;
            eventLog += `<span style="color: #dd6b20; font-weight: bold;">🗽 【QO拒否・FA宣言】 ${curTeamName}のQO（単年${formatMoney(qoSalary)}円）を拒否してFA市場へ！（${qoWarnMsg}）</span><br>`;
          }
        } else {
          eventLog += `<span style="color: #64748b; font-size: 13px;">📋 【QO見送り】 好成績を残しましたが、年齢・年俸バランスを踏まえ球団は単年33〜35億円規模のQO提示を見送りました（補償なしの通常FAへ）。</span><br>`;
        }
      }

      const mKeys = getStatKeys(player.isPitcher);
      const mAvg = mKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / mKeys.length;
      const canStayInCurrentMLB = mAvg >= 47 && !(player.age >= 40 && mAvg < 53) && !(player.mlbRosterStatus === "MINORS" && player.age >= 37);

      const hcMlb = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
      const hasNpbHistMlb = hasNpbDraftOrPlayHistory(player);
      const mlbStayYears = 0; // spacer preserved below
      let isStaySlumpYear = false;
      if (lastSeasonStats) {
        if (player.isPitcher) {
          const stayEra = parseFloat(calcPitcherRates(lastSeasonStats).era);
          isStaySlumpYear = (!isNaN(stayEra) && stayEra >= 4.15) || ((lastSeasonStats.l || 0) >= (lastSeasonStats.w || 0) + 5 && (lastSeasonStats.ipOuts || 0) >= 240);
        } else {
          const stayOps = parseFloat(calcRates(lastSeasonStats).ops) || 0;
          isStaySlumpYear = stayOps < 0.700;
        }
      }
      const stayCustomMult = isStaySlumpYear ? (0.72 + Math.random() * 0.18) : (0.94 + Math.random() * 0.10);
      const stayTerms = canStayInCurrentMLB ? buildMlbOfferTerms(lastSeasonStats, lastTitles, stayCustomMult, "MLB残留") : null;

      const mlbFaPrev = await startMLBChallenge("MLB FA", lastSeasonStats, lastTitles, { previewOnly: true });
      const mlbBoardTop = [];
      const mlbBoardGroups = [];
      const mlbBoardBottom = [];

      if (canStayInCurrentMLB && stayTerms) {
        const stayOptHint = stayTerms.years >= 2 ? `${stayTerms.contractBadge}｜${stayTerms.salDisp} / 単年選択可` : `${stayTerms.contractBadge}｜${stayTerms.salDisp}`;
        const stayLblMlb = player.declinedMlbQOThisOffseason
          ? `🤝 QO拒否後に現球団（${curTeamName}）と改めて再契約する（${stayOptHint}）`
          : `🤝 FAを行使せず現球団（${curTeamName}）に残留（${stayOptHint}）`;
        mlbBoardTop.push({ label: stayLblMlb, value: { type: "mlb_stay" } });
      }

      if (mlbFaPrev && mlbFaPrev.offerCount > 0 && Array.isArray(mlbFaPrev.offerChoices) && mlbFaPrev.offerChoices.length > 0) {
        const topMlbFaSal = Math.max(...mlbFaPrev.offers.map(o => o.annualSalary || 0));
        mlbBoardGroups.push({
          id: "MLB_FA",
          summaryLabel: `🗽 MLB他球団FAオファー（${mlbFaPrev.offers.length}球団｜最高: 年俸${formatMoney(topMlbFaSal)}円）`,
          detailTitle: mlbFaPrev.modalTitle || "🗽 MLB FA球団オファー一覧",
          detailText: `${mlbFaPrev.offerIntro || "MLB他球団から獲得オファーが届いています。"}\n他リーグや現球団残留と比較したい場合は統合ボードへ戻れます。`,
          offers: mlbFaPrev.offerChoices.map(c => ({
            label: c.label,
            value: { type: "mlb_fa_pick", mlbOffer: c.value }
          }))
        });
      } else {
        mlbBoardGroups.push({
          id: "MLB_FA_CAMP",
          offers: [{
            label: "⛺ 初動オファー0件：2月キャンプ直前ディスカウント再起オファーを待つ",
            value: { type: "mlb_fa_camp_check" }
          }]
        });
      }

      if (hcMlb === "JP") {
        mlbBoardGroups.push({
          id: "NPB_RETURN",
          offers: [{ label: "🇯🇵 日本球界（NPB）に復帰する", value: { type: "npb_return" } }]
        });
      } else if (hcMlb === "KR") {
        mlbBoardGroups.push({
          id: "KBO_RETURN",
          offers: [{ label: "🇰🇷 母国・韓国球界（KBO）へ復帰する", value: { type: "kbo_home_return" } }]
        });
      } else if (hcMlb === "TW") {
        mlbBoardGroups.push({
          id: "CPBL_RETURN",
          offers: [{ label: "🇹🇼 母国・台湾球界（CPBL）へ復帰する", value: { type: "cpbl_home_return" } }]
        });
      }

      // 国籍と別リーグからの低確率オファー（NPB経歴がある留学出身者はNPB復帰も提示）
      const minorEvalCross = typeof evaluateRecentMinorPerfAndPedigree === "function"
        ? evaluateRecentMinorPerfAndPedigree(player)
        : { minorRank: "AVERAGE", mlbCareerG: 0, mlbCareerIP: 0 };
      const hasRecentMlbCross = Boolean(lastSeasonStats && (player.isPitcher
        ? ((lastSeasonStats.ipOuts || 0) >= 60)
        : (((lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0)) >= 120)));
      let crossPerfMult = 1.0;
      let cross3ATier = "AVERAGE";
      if (hasRecentMlbCross) {
        if (player.isPitcher) {
          const eraCr = parseFloat(calcPitcherRates(lastSeasonStats).era);
          crossPerfMult = (!isNaN(eraCr) && eraCr <= 3.80) ? 1.25 : ((!isNaN(eraCr) && eraCr >= 5.20) ? 0.35 : 0.85);
          cross3ATier = (!isNaN(eraCr) && eraCr <= 3.80) ? "GOOD" : ((!isNaN(eraCr) && eraCr >= 5.20) ? "POOR" : "AVERAGE");
        } else {
          const opsCr = parseFloat(calcRates(lastSeasonStats).ops) || 0;
          crossPerfMult = opsCr >= 0.780 ? 1.25 : (opsCr < 0.650 ? 0.35 : 0.85);
          cross3ATier = opsCr >= 0.780 ? "GOOD" : (opsCr < 0.650 ? "POOR" : "AVERAGE");
        }
      } else {
        cross3ATier = (minorEvalCross.minorRank === "GREAT" || minorEvalCross.minorRank === "GOOD")
          ? "GOOD"
          : (minorEvalCross.minorRank === "AVERAGE" ? "AVERAGE" : "POOR");
        crossPerfMult = cross3ATier === "GOOD" ? 1.00 : (cross3ATier === "AVERAGE" ? 1.00 : 0.25);
      }
      const ageCross = player.age || 25;
      const vetPedMlbFa = typeof getTopLeagueVeteranPedigree === "function"
        ? getTopLeagueVeteranPedigree(player)
        : { isMlbLegendTier: false, hasStrongMlbPedigree: false, hasEliteTopLeaguePedigree: false };
      const mlbLegFa = (vetPedMlbFa && vetPedMlbFa.mlbLegacy)
        || (typeof getMlbVeteranLegacyTier === "function" ? getMlbVeteranLegacyTier(player) : { isLegend: vetPedMlbFa.isMlbLegendTier, isProven: vetPedMlbFa.hasStrongMlbPedigree && !vetPedMlbFa.isMlbLegendTier, isThin: !vetPedMlbFa.hasStrongMlbPedigree, isRecentSlumpOrLowWar: false });
      let crossAgeMult = ageCross >= 38 ? 0.15 : (ageCross >= 35 ? 0.40 : (ageCross >= 33 ? 0.75 : 1.00));
      if (mlbLegFa.isLegend && ageCross <= 38) {
        crossPerfMult = Math.max(0.92, crossPerfMult);
        crossAgeMult = ageCross >= 38 ? 0.84 : (ageCross >= 35 ? 0.94 : 1.00);
      } else if (mlbLegFa.isProven && ageCross <= 38) {
        crossPerfMult = Math.max(0.78, crossPerfMult);
        crossAgeMult = ageCross >= 38 ? 0.62 : (ageCross >= 35 ? 0.80 : 0.94);
      }
      const hasNoMlb1stCross = minorEvalCross.mlbCareerG === 0 && (minorEvalCross.mlbCareerIP || 0) === 0;
      const isThinOldSlumpCross = mlbLegFa.isThin && !vetPedMlbFa.hasStrongNpbPedigree && ageCross >= 35 && mlbLegFa.isRecentSlumpOrLowWar;
      const isThinAvgMinorCross = mlbLegFa.isThin && !vetPedMlbFa.hasStrongNpbPedigree && !hasRecentMlbCross && cross3ATier === "AVERAGE";
      const isPoorNoMlbCross = !mlbLegFa.isLegend && !mlbLegFa.isProven && hasNoMlb1stCross && cross3ATier === "POOR";
      const blockOldPoorHelperCross = ageCross >= 35 && minorEvalCross.minorRank === "POOR" && hasNoMlb1stCross && !vetPedMlbFa.hasEliteTopLeaguePedigree;

      if (hcMlb !== "JP") {
        const npbBaseCross = mlbLegFa.isLegend
          ? 0.92
          : (mlbLegFa.isProven ? 0.72 : (isPoorNoMlbCross ? 0 : (cross3ATier === "GOOD" ? 0.25 : 0.06)));
        let npbCrossProb = hasNpbHistMlb
          ? (blockOldPoorHelperCross ? 0.30 : (mlbLegFa.isLegend ? 0.95 : (mlbLegFa.isProven ? 0.84 : 0.78 * Math.max(0.45, crossAgeMult))))
          : (blockOldPoorHelperCross ? 0 : Math.min(0.96, npbBaseCross * crossPerfMult * crossAgeMult));
        if (isThinOldSlumpCross && !hasNpbHistMlb) {
          npbCrossProb = Math.min(ageCross >= 36 ? 0.14 : 0.22, npbCrossProb);
        }
        if (Math.random() < npbCrossProb) {
          const npbTierPrefix = mlbLegFa.isLegend
            ? "🌟【大物助っ人／レジェンド枠】"
            : (mlbLegFa.isProven ? "🔥【実績評価・主力助っ人枠】" : "【オファー有】");
          mlbBoardGroups.push({
            id: "NPB_CROSS",
            offers: [{
              label: hasNpbHistMlb ? `🇯🇵 ${mlbLegFa.isLegend ? "🌟レジェンド復帰：" : ""}日本球界（NPB）へ復帰` : `🇯🇵 ${npbTierPrefix}日本球界（NPB）へ助っ人移籍する`,
              value: { type: "npb_return" }
            }]
          });
        }
      }
      if (hcMlb !== "KR") {
        const kboBaseCross = mlbLegFa.isLegend
          ? 0.88
          : (mlbLegFa.isProven ? 0.68 : (isPoorNoMlbCross ? 0.02 : (cross3ATier === "GOOD" ? 0.30 : 0.10)));
        let kboCrossProb = blockOldPoorHelperCross ? 0 : Math.min(0.94, kboBaseCross * crossPerfMult * crossAgeMult);
        if (isThinOldSlumpCross) kboCrossProb = Math.min(ageCross >= 36 ? 0.14 : 0.22, kboCrossProb);
        if (Math.random() < kboCrossProb) {
          const kboPrevCross = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
          const kboTierTag = mlbLegFa.isLegend ? "🌟レジェンド助っ人" : (mlbLegFa.isProven ? "🔥実績評価" : "助っ人オファー");
          if (kboPrevCross) kboPrevCross.tag = kboTierTag;
          mlbBoardGroups.push({
            id: "KBO_CROSS",
            offers: [{
              label: kboPrevCross
                ? `🇰🇷 【${kboTierTag}】 ${kboPrevCross.displayTeamName || `KBO・${kboPrevCross.teamName}`}（${kboPrevCross.shortSlot} / 単年 年俸${formatMoney(kboPrevCross.salary)}円）`
                : `🇰🇷 【${kboTierTag}】韓国球界（KBO）へ助っ人移籍する`,
              value: { type: "kbo_move", prebuiltOffer: kboPrevCross }
            }]
          });
        }
      }
      if (hcMlb !== "TW") {
        const cpblBaseCross = mlbLegFa.isLegend
          ? 0.85
          : (mlbLegFa.isProven ? 0.65 : (isPoorNoMlbCross ? 0.04 : (cross3ATier === "GOOD" ? 0.34 : 0.13)));
        let cpblCrossProb = blockOldPoorHelperCross ? 0 : Math.min(0.92, cpblBaseCross * crossPerfMult * crossAgeMult);
        if (isThinOldSlumpCross) cpblCrossProb = Math.min(ageCross >= 36 ? 0.16 : 0.24, cpblCrossProb);
        if (Math.random() < cpblCrossProb) {
          const cpblPrevCross = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("CPBL") : null;
          const cpblTierTag = mlbLegFa.isLegend ? "🌟レジェンド助っ人" : (mlbLegFa.isProven ? "🔥実績評価" : "助っ人オファー");
          if (cpblPrevCross) cpblPrevCross.tag = cpblTierTag;
          mlbBoardGroups.push({
            id: "CPBL_CROSS",
            offers: [{
              label: cpblPrevCross
                ? `🇹🇼 【${cpblTierTag}】 ${cpblPrevCross.displayTeamName || `CPBL・${cpblPrevCross.teamName}`}（${cpblPrevCross.shortSlot} / 単年 年俸${formatMoney(cpblPrevCross.salary)}円）`
                : `🇹🇼 【${cpblTierTag}】台湾球界（CPBL）へ助っ人移籍する`,
              value: { type: "cpbl_move", prebuiltOffer: cpblPrevCross }
            }]
          });
        }
      }
      mlbBoardBottom.push({ label: "⚾ 現役を引退する", value: { type: "retire" } });

      const mlbNoInitNote = !(mlbFaPrev && mlbFaPrev.offerCount > 0)
        ? "\n※初動のMLB他球団FAオファーは0球団でした（2月キャンプ直前オファー待ちも選択可能です）。"
        : "";
      const pickedMlbBoard = await openUnifiedOfferBoard({
        title: player.declinedMlbQOThisOffseason
          ? "🇺🇸 【統合オファーボード】QO拒否・FA宣言後の進路選択"
          : (didExerciseOptOutThisOffseason ? "🇺🇸 【統合オファーボード】オプトアウト行使・FA移籍比較" : "🇺🇸 【統合オファーボード】MLB 契約満了・来季の去就"),
        text: (player.declinedMlbQOThisOffseason
          ? "クオリファイング・オファーを拒否し、FA市場へ出ます。"
          : (didExerciseOptOutThisOffseason
            ? "オプトアウトを行使して既存契約を破棄し、FA市場へ出ます。"
            : (canStayInCurrentMLB
              ? "MLB球団との契約が満了しました。"
              : "MLB球団との契約が満了しました（現球団からは再契約を見送られ自由契約となりました）。")))
          + mlbNoInitNote
          + "\nMLB他球団オファー・現球団残留・母国／アジア球界移籍・引退を一括比較して選択してください。",
        directActionsTop: mlbBoardTop,
        groups: mlbBoardGroups,
        directActionsBottom: mlbBoardBottom
      });
      const mlbAction = pickedMlbBoard && pickedMlbBoard.type ? pickedMlbBoard.type : "retire";

      const chooseMlbStayTerms = async (terms) => {
        if (!terms || terms.years < 2) return terms;
        const singleRatio = terms.years >= 5 ? 0.72 : (terms.years >= 3 ? 0.76 : 0.80);
        const singleSal = Math.max(12000, Math.round((terms.annualSalary * singleRatio) / 100) * 100);
        const singleTerms = {
          ...terms,
          years: 1,
          annualSalary: singleSal,
          majorSalary: singleSal,
          hasOptOut: false,
          optOutYear: 0,
          hasNTC: false,
          contractBadge: "単年契約(1年)",
          salDisp: `年俸${formatMoney(singleSal)}円`
        };
        const chosen = await triggerEvent({
          title: "📝 MLB 現球団残留・契約形態の選択",
          text: "現球団から複数年契約と単年契約の両方が提示されています。\n来季の契約形態を選択してください。\n（※単年契約を選ぶと来季オフにも再びFA権を行使できます）",
          choices: [
            { label: `🛡️ 複数年契約で残留する（${terms.contractBadge}｜${terms.salDisp}）`, value: terms },
            { label: `✍️ 単年契約で残留する（1年｜年俸${formatMoney(singleSal)}円 / 来季再びFA可）`, value: singleTerms }
          ]
        });
        return chosen || singleTerms;
      };

      const applyMlbStayOffer = (terms) => {
        player.mlbRosterStatus = terms.startStatus || "MAJOR";
        player.mlbContractType = terms.contractType || "MAJOR_GUARANTEED";
        player.mlbHasReached40Man = (player.mlbRosterStatus === "MAJOR" || player.mlbContractType === "MAJOR_GUARANTEED");
        player.mlbMajorSalary = Math.max(12000, terms.majorSalary || terms.annualSalary || 12000);
        player.mlbMinorSalary = terms.minorSalary || terms.annualSalary;
        player.mlbMajorGamesThisYear = 0;
        player.hasMlbOptOut = Boolean(terms.hasOptOut);
        player.mlbOptOutYear = terms.optOutYear || 0;
        player.mlbOptOutAfterYear1 = Boolean(terms.mlbOptOutAfterYear1 || terms.optOutYear === 1);
        player.hasMlbNoTradeClause = Boolean(terms.hasNTC);
        player.hasMlbClubOption = Boolean(terms.hasClubOption);
        player.mlbClubOptionSalary = terms.hasClubOption ? (terms.clubOptionSalary || 0) : 0;
        player.mlbClubOptionBuyout = terms.hasClubOption ? (terms.clubOptionBuyout || 0) : 0;
        player.mlbDeferredAnnualAmount = terms.isDeferredContract ? (terms.deferredAnnualAmount || 0) : 0;
        player.mlbDeferredRatio = terms.isDeferredContract ? (terms.deferredRatio || 0) : 0;
        player.nriOptOutCheckedThisYear = false;
        player.salary = player.mlbRosterStatus === "MAJOR" ? Math.max(12000, terms.annualSalary || player.mlbMajorSalary) : terms.annualSalary;
        player.contractYearsLeft = terms.years;
        player.contractAnnualSalary = terms.majorSalary || terms.annualSalary;
        player.isMultiYearContract = terms.years >= 2;
        player.mlbContractElapsedYears = 0;
        player.declinedMlbQOThisOffseason = false;
        player._declinedQOThisOffseason = false;
        updateMLBSplitEffectiveSalary();
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🤝 【MLB残留契約】 ${getTeamInfo(player.teamKey).name}と再契約しました（${terms.contractBadge} / ${terms.salDisp}）。</span><br>`;
        transferred = true;
        movedTeam = false;
      };

      if (mlbAction === "mlb_fa_pick" && pickedMlbBoard.mlbOffer) {
        const res = await startMLBChallenge("MLB FA", lastSeasonStats, lastTitles, { prebuiltChosen: pickedMlbBoard.mlbOffer });
        if (res.moved) {
          if (player.leagueMode === "MLB" && player.mlbContractType === "MAJOR_GUARANTEED" && (player.salary || 0) >= 45000) {
            player._offseasonMajorFaMove = { year: (player.calendarYear || 2026) + 1, tier: "MAJOR", league: "MLB" };
          markFaJoinedCurrentTeam(player);
          }
          if (typeof queuePreseasonReportItem === "function") {
            queuePreseasonReportItem({
              section: "team",
              icon: "✈️",
              tone: "special",
              title: `MLB FA移籍：${getTeamInfo(player.teamKey)?.name || "新球団"}へ加入`,
              text: `FA移籍により新天地へ加入（年俸${formatMoney(player.salary)}円）。`
            });
          }
          eventLog += res.log;
          transferred = true;
          movedTeam = true;
        } else if (canStayInCurrentMLB && stayTerms) {
          applyMlbStayOffer(stayTerms);
        } else {
          player.isRetired = true;
          eventLog += `<span style="color: #744210; font-weight: bold;">🎤 MLBでの契約がまとまらず、現役引退を決断しました。</span><br>`;
          transferred = true;
          movedTeam = false;
        }
      } else if (mlbAction === "mlb_fa_camp_check") {
        const res = await startMLBChallenge("MLB FA", lastSeasonStats, lastTitles);
        const homeRetBtnLbl = hcMlb === "KR"
          ? "🇰🇷 韓国球界（KBO）復帰を探す"
          : (hcMlb === "TW"
            ? "🇹🇼 台湾球界（CPBL）復帰を探す"
            : (hcMlb === "US"
              ? "🌏 アジア球界・独立Lへの移籍を探す"
              : "🇯🇵 日本球界（NPB）復帰を探す"));
        const homeRetFn = async () => (hcMlb === "KR" || hcMlb === "TW")
          ? await returnToHomeAsianLeagueFromMLB(false)
          : await returnToNPBFromMLB(false);
        if (res.moved) {
          if (player.leagueMode === "MLB" && player.mlbContractType === "MAJOR_GUARANTEED" && (player.salary || 0) >= 45000) {
            player._offseasonMajorFaMove = { year: (player.calendarYear || 2026) + 1, tier: "MAJOR", league: "MLB" };
          markFaJoinedCurrentTeam(player);
          }
          if (typeof queuePreseasonReportItem === "function") {
            queuePreseasonReportItem({
              section: "team",
              icon: "✈️",
              tone: "special",
              title: `MLB FA移籍：${getTeamInfo(player.teamKey)?.name || "新球団"}へ加入`,
              text: `FA移籍により新天地へ加入（年俸${formatMoney(player.salary)}円）。`
            });
          }
          eventLog += res.log;
          transferred = true;
          movedTeam = true;
        } else if (res.noOffers) {
          if (canStayInCurrentMLB && stayTerms) {
            const stayConfirm = await showConfirmModal(
              "🤝 現球団への残留判断",
              `2月キャンプ直前オファーも届きませんでしたが、現球団から再契約が提示されています。\n${stayTerms.contractBadge}｜${stayTerms.salDisp}`,
              "🤝 現在の球団に残留する",
              homeRetBtnLbl
            );
            if (stayConfirm) {
              const chosenMlbStay = await chooseMlbStayTerms(stayTerms);
              applyMlbStayOffer(chosenMlbStay);
            } else {
              eventLog += await homeRetFn();
              transferred = true;
              movedTeam = !player.isRetired;
            }
          } else {
            const fallbackChoice = await triggerEvent({
              title: "📭 MLBオファーなし：進路選択",
              text: hcMlb === "US"
                ? "MLB球団からの契約オファーは届きませんでした。\n他リーグ・独立リーグへの移籍を目指すか、現役を引退するかを選択してください。"
                : "MLB球団からの契約オファーは届きませんでした。\n母国リーグへの復帰を目指すか、現役を引退するかを選択してください。",
              choices: [
                { label: homeRetBtnLbl, value: "home_ret" },
                { label: "⚾ このまま現役を引退する", value: "retire" }
              ]
            });
            if (fallbackChoice === "home_ret") {
              eventLog += await homeRetFn();
              transferred = true;
              movedTeam = !player.isRetired;
            } else {
              player.isRetired = true;
              eventLog += `<span style="color: #744210; font-weight: bold;">🎤 MLBでのオファーを得られず、現役引退を決断しました。</span><br>`;
              transferred = true;
              movedTeam = false;
            }
          }
        } else if (canStayInCurrentMLB && stayTerms) {
          applyMlbStayOffer(stayTerms);
        } else {
          eventLog += await homeRetFn();
          transferred = true;
          movedTeam = !player.isRetired;
        }
      } else if (mlbAction === "mlb_stay" && stayTerms) {
        const chosenMlbStay = await chooseMlbStayTerms(stayTerms);
        applyMlbStayOffer(chosenMlbStay);
      } else if (mlbAction === "kbo_home_return" || mlbAction === "cpbl_home_return") {
        eventLog += await returnToHomeAsianLeagueFromMLB(false);
        transferred = true;
        movedTeam = !player.isRetired;
      } else if (mlbAction === "npb_return") {
        eventLog += await returnToNPBFromMLB(false);
        transferred = true;
        movedTeam = !player.isRetired;
      } else if (mlbAction === "kbo_move" || mlbAction === "cpbl_move") {
        const asianRes = await enterAsianLeagueMode(mlbAction === "kbo_move" ? "KBO" : "CPBL", pickedMlbBoard.prebuiltOffer || null);
        if (asianRes && asianRes.retired) {
          player.isRetired = true;
          eventLog += asianRes.log || "";
          transferred = true;
          movedTeam = false;
        } else {
          if (asianRes && !asianRes.alreadyApplied) {
            applyCrossLeagueTransition(asianRes.leagueMode, {
              teamKey: asianRes.newTeam,
              salary: asianRes.salary,
              years: 1,
              contractYearsLeft: 0,
              isIkusei: Boolean(asianRes.isIkuseiContract),
              kboSlotType: asianRes.kboSlotType,
              defaultKboForeignSlot: "FOREIGN",
              managerTrust: 58,
              fanSupport: 58,
              resetRivalRating: false,
              resetTeamMoveCounts: false
            });
          }
          const aFlag = player.leagueMode === "KBO" ? "🇰🇷" : "🇹🇼";
          const aTeamNm = getTeamInfo(player.teamKey).name;
          recordCareerHighlight(`${aFlag} MLBから助っ人外国人として${player.leagueMode}・${aTeamNm}へ移籍（年俸${formatMoney(player.salary)}円）。`);
          eventLog += (asianRes && asianRes.log) || `<span style="color: #0f766e; font-weight: bold;">${aFlag} 【${player.leagueMode}助っ人移籍】 ${aTeamNm}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
          transferred = true;
          movedTeam = true;
        }
      } else if (mlbAction === "retire") {
        player.isRetired = true;
        eventLog += `<span style="color: #744210; font-weight: bold;">🎤 メジャーでの現役生活にピリオドを打ちました。</span><br>`;
        transferred = true;
        movedTeam = false;
      }
    }
    return { log: eventLog, transferred, movedTeam, mlbStayYears };
  }

  if (player.leagueMode === "KBO" || player.leagueMode === "CPBL") {
    const isKBO = player.leagueMode === "KBO";
    const leagueLabel = isKBO ? "KBO" : "CPBL";
    const curTeamName = getTeamInfo(player.teamKey).name;
    const isForeignCurAsian = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : true;
    const hcCurAsian = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";

    if (isKBO && !isForeignCurAsian && hcCurAsian === "KR") {
      const milRes = await checkKboMilitaryServiceEvent(lastSeasonStats, lastTitles);
      if (milRes.log) eventLog += milRes.log;
      if (milRes.skippedByMilitary) {
        return { log: eventLog, transferred: false, movedTeam: false, skippedByMilitary: true, mlbStayYears: 0 };
      }
    }
    if (isKBO && (player.contractYearsLeft || 0) > 1) {
      return { log: eventLog, transferred: false, movedTeam: false, mlbStayYears: 0 };
    }

    // 🇹🇼 台湾の兵役（12日間の補充役特例 vs 4ヶ月軍事訓練）
    if (!isKBO && !isForeignCurAsian && hcCurAsian === "TW" && !player.twMilitaryDone && (player.proYear || 1) >= 2 && (player.age || 20) <= 26) {
      player.twMilitaryDone = true;
      const allAmat = [...(amateur?.hsTitles || []), ...(amateur?.collegeTitles || [])];
      const hasRepExemption = allAmat.some(t => /代表|玉山盃/.test(t))
        || (Array.isArray(player.wbcHistory) && player.wbcHistory.length > 0)
        || (Array.isArray(lastTitles) && lastTitles.length > 0);
      if (hasRepExemption) {
        await showAlertModal(
          "🎖️ 【台湾兵役特例】12日間の補充役で完了！",
          `台湾代表歴・主要大会実績による兵役特例が適用され、わずか【12日間の補充役（短期軍事訓練）】で兵役義務を完了しました！\nシーズンへの影響はゼロで来季の開幕を迎えられます。`,
          "来季へ備える！",
          { policyKey: "kbo_military_service", forceShow: true }
        );
        recordCareerHighlight("🎖️ 台湾代表実績により「12日間の補充役」特例で兵役完了（実戦離脱なし）。");
        eventLog += `<span style="color:#0f766e; font-weight:bold;">🎖️ 【台湾兵役・12日補充役特例】 代表実績により12日間の短期訓練のみで兵役を完了しました！</span><br>`;
      } else {
        player.conditionIdx = Math.min(conditionData.length - 1, (player.conditionIdx || 2) + 1);
        await showAlertModal(
          "🪖 【台湾兵役】4ヶ月間の一般軍事訓練を消化",
          `オフ期間〜春先に4ヶ月間の一般軍事訓練（兵役）を消化しました。\n長期離脱は回避しましたが、春季キャンプ合流がわずかに遅れ、開幕時のコンディションが1段階下がります。`,
          "調整を取り戻す！",
          { policyKey: "kbo_military_service", forceShow: true }
        );
        recordCareerHighlight("🪖 オフ〜春先に台湾の4ヶ月軍事訓練（兵役）を完了。");
        eventLog += `<span style="color:#b45309; font-weight:bold;">🪖 【台湾兵役・4ヶ月軍事訓練】 オフの軍事訓練を完了しました（開幕調子-1）。</span><br>`;
      }
    }

    const keysA = getStatKeys(player.isPitcher);
    const avgStatA = keysA.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keysA.length;
    const titleCountA = Array.isArray(lastTitles) ? lastTitles.length : 0;
    const hasMvpA = Array.isArray(lastTitles) && lastTitles.some(t => t.name.startsWith("MVP"));

    let goodPerfA = false;
    let greatPerfA = false;
    if (lastSeasonStats) {
      if (player.isPitcher) {
        const eraA = parseFloat(calcPitcherRates(lastSeasonStats).era);
        const ipO = lastSeasonStats.ipOuts || 0;
        const gA = lastSeasonStats.g || 0;
        goodPerfA = !isNaN(eraA) && ((ipO >= 270 && eraA <= 3.60) || (gA >= 40 && eraA <= 3.00 && ((lastSeasonStats.sv || 0) >= 18 || (lastSeasonStats.hld || 0) >= 18)));
        greatPerfA = !isNaN(eraA) && ((ipO >= 360 && eraA <= 2.65) || (gA >= 45 && eraA <= 2.10 && (lastSeasonStats.sv || 0) >= 28));
      } else {
        const paA = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
        const opsA = parseFloat(calcRates(lastSeasonStats).ops) || 0;
        goodPerfA = paA >= 300 && (opsA >= 0.800 || (lastSeasonStats.hr || 0) >= 18);
        greatPerfA = paA >= 360 && (opsA >= 0.920 || (lastSeasonStats.hr || 0) >= 28);
        const normPosTA = resolveEvalPosKey(player);
        const isUpMidTA = ["C", "SS", "2B", "CF"].includes(normPosTA);
        const sbTA = lastSeasonStats.sb || 0;
        const uzrTA = lastSeasonStats.uzr || 0;
        if (paA >= 300) {
          if (sbTA >= 28 && opsA >= 0.730) goodPerfA = true;
          if (isUpMidTA && (uzrTA >= 6.0 || (player.stats.defense || 0) >= 74) && opsA >= 0.710) goodPerfA = true;
        }
        if (paA >= 360) {
          if (sbTA >= 40 && opsA >= 0.790) greatPerfA = true;
          if (uzrTA >= 10.0 && opsA >= 0.770) greatPerfA = true;
        }
        if (greatPerfA) goodPerfA = true;
      }
    }

    const offerChoices = [];
    const offerMap = {};

    const hasNpbExp = hasNpbDraftOrPlayHistory(player);
    const isKboMilitaryBlocked = isKBO && !isForeignCurAsian && hcCurAsian === "KR" && (player.militaryStatus || "PENDING") === "PENDING";
    const cpblEffYears = !isKBO && !isForeignCurAsian
      ? ((player.cpblServiceYears || 0) + (!player.isIkusei && lastSeasonStats && ((lastSeasonStats.g || 0) >= 20 || (lastSeasonStats.ipOuts || 0) >= 60) ? 1 : 0))
      : 0;
    const isCpblKaigaiReady = !isKBO && !isForeignCurAsian && (player.contractYearsLeft || 0) <= 1 && cpblEffYears >= 3 && (goodPerfA || greatPerfA || titleCountA >= 1) && (player.cpblPostingCooldownYear || 0) <= (player.calendarYear || 2026);
    let exercisedCpblPosting = false;
    let mlbPrevCpblPost = null;

    // 🇹🇼 CPBL「旅外球員資格（3年ポスティング）」行使確認（9年FAとは別枠）
    if (isCpblKaigaiReady && !player.isIkusei && (player.age || 25) <= 34) {
      if (cpblEffYears > (player.cpblServiceYears || 0)) {
        player.cpblServiceYears = cpblEffYears;
        player._cpblServiceCountedThisOffseason = true;
        if (typeof updateUI === "function") updateUI();
      }
      const kaigaiChoice = await triggerEvent({
        title: "✈️ 【CPBL 旅外球員資格（3年）】海外ポスティング権を取得！",
        text: `${getOffseasonPositionTag("旅外資格（3年）を満たしたため海外挑戦可能")}\nCPBL1軍満3シーズンの活躍により、球団同意のもと海外移籍が可能になる【旅外球員資格】の条件を満たしました！（※9年国内/海外FAとは別制度です）\n球団に申請してMLB・NPB・KBOからのオファーを探しますか？`,
        choices: [
          { label: "✈️ 旅外球員資格を行使してMLB・NPB・KBOオファーを探す！", value: "post" },
          { label: `🤝 今回は行使せず${curTeamName}に残留する`, value: "stay" }
        ]
      });
      if (kaigaiChoice === "post") {
        exercisedCpblPosting = true;
        player.cpblOriginTeam = player.teamKey;
        recordCareerHighlight(`✈️ CPBL「旅外球員資格（3年ポスティング）」を行使して海外移籍市場へ！`);
        eventLog += `<span style="color:#b45309; font-weight:bold;">✈️ 【CPBL 旅外球員資格行使】 球団の承認を得て海外ポスティング市場（MLB・NPB・KBO）へ挑戦します！</span><br>`;
        const mlbAttCpblPost = typeof getMlbAttentionProfile === "function" ? getMlbAttentionProfile(player) : { tier: "低" };
        const cpblPostMlbProb = mlbAttCpblPost.tier === "特" ? 0.55 : (mlbAttCpblPost.tier === "高" ? 0.25 : (mlbAttCpblPost.tier === "中" ? 0.08 : 0.0));
        if (Math.random() < cpblPostMlbProb) {
          mlbPrevCpblPost = await startMLBChallenge("CPBL 旅外ポスティング", lastSeasonStats, lastTitles || [], { previewOnly: true, allowStay: true });
        }
        if (!(mlbPrevCpblPost && mlbPrevCpblPost.offerCount > 0 && Array.isArray(mlbPrevCpblPost.offerChoices) && mlbPrevCpblPost.offerChoices.length > 0)) {
          eventLog += `<span style="color:#475569;">📋 MLB旅外オファーは0件でした。NPB・KBO移籍オファーの有無を確認し、不成立時は${curTeamName}へ残留します。</span><br>`;
        }
      }
    }

    // 🇰🇷 KBO 非FA複数年契約（FA取得まであと1〜2年の主力への青田買い大型契約）
    if (isKBO && !isForeignCurAsian && !player.isIkusei && !player.hasDomesticFA && typeof player.kboFaReacquireYears !== "number" && (player.contractYearsLeft || 0) <= 1 && (avgStatA >= 62 || goodPerfA)) {
      const kboYrsNow = player.kboYearsCount || 1;
      const is4YrColKboMulti = typeof isFourYearCollegeGradPlayer === "function"
        ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null)
        : Boolean(player.isFourYearCollegeGrad);
      const kboFaReqNow = is4YrColKboMulti ? 7 : 8;
      const remKboFa = kboFaReqNow - kboYrsNow;
      if (remKboFa >= 1 && remKboFa <= 2 && Math.random() < 0.45) {
        const multiYrs = Math.random() < 0.50 ? 5 : 4;
        const prevSalK = Math.max(1000, player.salary || 3000);
        const estRenewalK = (typeof calculateNPBContractRenewal === "function" && lastSeasonStats)
          ? calculateNPBContractRenewal(player, lastSeasonStats, lastTitles || [])
          : null;
        const estSalK = estRenewalK ? (estRenewalK.newSalary || prevSalK) : prevSalK;
        const isStarOrBreakoutK = greatPerfA || hasMvpA || titleCountA >= 1 || avgStatA >= 70;
        const isLowSalBreakoutK = prevSalK <= 8000 && isStarOrBreakoutK;
        const minMultK = 1.40;
        const maxMultK = isLowSalBreakoutK ? 4.50 : (isStarOrBreakoutK ? 3.20 : 2.80);
        const kboMarketCapK = isStarOrBreakoutK ? 30000 : 22000;
        const targetMultK = isStarOrBreakoutK ? (1.95 + Math.random() * 0.55) : (1.50 + Math.random() * 0.45);
        const rawByPrevK = prevSalK * targetMultK;
        const rawByEstK = Math.max(prevSalK, estSalK) * (isStarOrBreakoutK ? 1.28 : 1.18);
        const minSalFloorK = Math.round((prevSalK * minMultK) / 100) * 100;
        const maxSalCeilK = Math.min(kboMarketCapK, Math.round((prevSalK * maxMultK) / 100) * 100);
        const multiSal = Math.max(
          minSalFloorK,
          Math.min(maxSalCeilK, Math.round(Math.max(rawByPrevK, rawByEstK) / 500) * 500)
        );
        const accPreFa = await showConfirmModal(
          `💎 【KBO 非FA複数年契約提示】 ${curTeamName}が${multiYrs}年大型契約をオファー！`,
          `FA権取得まであと${remKboFa}年に迫ったあなたに対し、${curTeamName}が他球団への流出を防ぐため先手を打って「非FA大型複数年契約」を提示しました！\n\n・条件: ${multiYrs}年契約 / 年俸 ${formatMoney(multiSal)}円（総額 ${formatMoney(multiSal * multiYrs)}円）\n※契約期間中はFA行使不可となりますが、長期の大型保証が得られます。`,
          `✍️ ${multiYrs}年 総額${formatMoney(multiSal * multiYrs)}円でサインする！`,
          `🔥 断ってFA権取得を目指す`
        );
        if (accPreFa) {
          player.salary = multiSal;
          player.contractAnnualSalary = multiSal;
          player.contractYearsLeft = multiYrs;
          player.isMultiYearContract = true;
          player.hasDomesticFA = false;
          recordCareerHighlight(`💎 KBO FA取得直前に${curTeamName}と${multiYrs}年・総額${formatMoney(multiSal * multiYrs)}円の非FA大型複数年契約を締結。`);
          eventLog += `<span style="color:#7c3aed; font-weight:bold;">💎 【KBO 非FA複数年契約】 FA取得前に${curTeamName}と${multiYrs}年契約（年俸${formatMoney(multiSal)}円）を結びました！</span><br>`;
          return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears: 0 };
        }
      }
    }

    // 🇰🇷 KBO 隔年11月・2次ドラフト（奇数年・35人プロテクト外＋1軍登録義務・兵役服務中は対象外）
    const isKboMilServing2nd = hcCurAsian === "KR" && (player.militaryStatus === "SANGMU" || player.militaryStatus === "ACTIVE_DUTY");
    if (isKBO && !isForeignCurAsian && !isKboMilServing2nd && !player.hasDomesticFA && (player.calendarYear % 2 === 1) && (player.proYear || 1) >= 2 && (player.kboYearsCount || 1) < 7 && (player.salary || 0) <= 2000 && !goodPerfA && lastSeasonStats) {
      const lowUsageKbo = player.isPitcher ? ((lastSeasonStats.ipOuts || 0) < 60 && (lastSeasonStats.g || 0) < 15) : ((lastSeasonStats.g || 0) < 40);
      if (lowUsageKbo && avgStatA >= 44 && Math.random() < 0.30) {
        const kbo2Keys = Object.keys(kboTeamsData).filter(k => k !== player.teamKey);
        const pick2Key = kbo2Keys[Math.floor(Math.random() * kbo2Keys.length)];
        const pick2Name = kboTeamsData[pick2Key].name;
        const round2 = Math.random() < 0.60 ? 1 : 2;
        const reqDays2 = round2 === 1 ? 50 : 30;
        const acc2 = await showConfirmModal(
          `🎯 【KBO 隔年2次ドラフト】 ${pick2Name}から${round2}巡目指名！`,
          `35人保護リスト外となったあなたを、新天地【${pick2Name}】が2次ドラフト${round2}巡目で指名しました！\n\n・KBO規約により、1・2巡指名選手には移籍後2年間で【1軍登録${reqDays2}日以上】の出場義務が課されます（1軍抜擢チャンス大幅UP！）。`,
          `🔥 ${pick2Name}へ移籍して1軍チャンスを掴む！`,
          `🤝 現球団（${curTeamName}）へ残留を願う`
        );
        if (acc2) {
          player.teamKey = pick2Key;
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: pick2Key,
            leagueMode: "KBO",
            isIkusei: false,
            isMajorMove: false
          });
          player.managerTrust = 66;
          player.activeDraftBoost = true;
          player.activeDraftBoostYears = 1;
          player.joinedViaActiveDraftYear = player.calendarYear;
          player.rivalRating = generateRivalRating(false);
          recordPlayerTeamMove(true, true);
          recordCareerHighlight(`🎯 KBO隔年2次ドラフト${round2}巡目（1軍登録義務付き）により${curTeamName}から${pick2Name}へ移籍（翌季1軍起用優遇）。`);
          eventLog += `<span style="color:#0f766e; font-weight:bold;">🎯 【KBO 2次ドラフト移籍】 ${pick2Name}から${round2}巡目指名（1軍登録${reqDays2}日義務付き）を受け移籍しました！</span><br>`;
          return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
        }
      }
    }

    // 🇹🇼 CPBL 11月30日・60人保留名簿外は後方（L26207側）の完全版に一本化

    // ① NPB復帰／外国人枠移籍／ドラフト指名（KBO7年ポスティング・FA時は年俸3〜4.5億の主軸待遇も提示）
    const kboPostingReady = isKBO && !isForeignCurAsian && !isKboMilitaryBlocked
      && (player.contractYearsLeft || 0) <= 1
      && (player.kboYearsCount || 1) >= 7
      && (player.kboPostingCooldownYear || 0) <= (player.calendarYear || 2026);
    if (isKBO && !isForeignCurAsian && isKboMilitaryBlocked && (player.kboYearsCount || 1) >= 7) {
      eventLog += `<span style="color:#b45309; font-size:12.5px;">🔒 【KBO ポスティング・海外FAロック】 7シーズン満了済みですが、兵役未了（PENDING）のため満了／特例免除まで申請できません。</span><br>`;
    }

    const is4YrColAsianFa = typeof isFourYearCollegeGradPlayer === "function"
      ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null)
      : Boolean(player.isFourYearCollegeGrad);
    const kboFaReqYrs = is4YrColAsianFa ? 7 : 8;
    const cpblFaReqYrs = is4YrColAsianFa ? 8 : 9;
    const curYrAsianFa = player.calendarYear || 2026;
    const isKboQualThisYear = Boolean(
      isKBO && !isForeignCurAsian && !player.isIkusei && lastSeasonStats
      && (player.isPitcher ? ((lastSeasonStats.ipOuts || 0) >= 240 || (lastSeasonStats.g || 0) >= 40) : ((lastSeasonStats.g || 0) >= 85))
    );
    const isKboReacqMode = isKBO && !isForeignCurAsian && (typeof player.kboFaReacquireYears === "number" || (player.kboFaNextEligibleYear || 0) > 0);
    const kboReacqBase = typeof player.kboFaReacquireYears === "number"
      ? Math.max(0, player.kboFaReacquireYears)
      : Math.max(0, 4 - Math.max(0, (player.kboFaNextEligibleYear || 0) - curYrAsianFa));
    const kboReacqEff = isKboReacqMode ? (kboReacqBase + (isKboQualThisYear ? 1 : 0)) : 0;
    const isKboFaEligible = isKBO && !isForeignCurAsian && (player.contractYearsLeft || 0) <= 1 && (
      isKboReacqMode
        ? (Boolean(player.hasDomesticFA) || (kboReacqEff >= 4 && (player.kboFaNextEligibleYear || 0) <= curYrAsianFa))
        : ((Boolean(player.hasDomesticFA) || (player.kboYearsCount || 1) >= kboFaReqYrs) && (player.kboFaNextEligibleYear || 0) <= curYrAsianFa)
    );
    if (isKBO && !isForeignCurAsian && isKboReacqMode && kboReacqEff > (player.kboFaReacquireYears || 0)) {
      player.kboFaReacquireYears = Math.min(4, kboReacqEff);
      player._kboReacqCountedThisOffseason = true;
    }
    if (isKboFaEligible) {
      player.hasDomesticFA = true;
    }

    const isCpblQualThisYear = Boolean(
      !isKBO && !isForeignCurAsian && !player.isIkusei && lastSeasonStats
      && ((lastSeasonStats.g || 0) >= 20 || (lastSeasonStats.ipOuts || 0) >= 60)
    );
    const isCpblReacqMode = !isKBO && !isForeignCurAsian && (typeof player.cpblFaReacquireYears === "number" || (player.cpblFaNextEligibleYear || 0) > 0);
    const cpblReacqBase = typeof player.cpblFaReacquireYears === "number"
      ? Math.max(0, player.cpblFaReacquireYears)
      : Math.max(0, 4 - Math.max(0, (player.cpblFaNextEligibleYear || 0) - curYrAsianFa));
    const cpblReacqEff = isCpblReacqMode ? (cpblReacqBase + (isCpblQualThisYear ? 1 : 0)) : 0;
    const isCpblFaEligible = !isKBO && !isForeignCurAsian && (player.contractYearsLeft || 0) <= 1 && (
      isCpblReacqMode
        ? (Boolean(player.hasDomesticFA) || (cpblReacqEff >= 4 && (player.cpblFaNextEligibleYear || 0) <= curYrAsianFa))
        : ((Boolean(player.hasDomesticFA) || cpblEffYears >= cpblFaReqYrs) && (player.cpblFaNextEligibleYear || 0) <= curYrAsianFa)
    );
    if (!isKBO && !isForeignCurAsian && isCpblReacqMode && cpblReacqEff > (player.cpblFaReacquireYears || 0)) {
      player.cpblFaReacquireYears = Math.min(4, cpblReacqEff);
      player._cpblReacqCountedThisOffseason = true;
    }
    if (isCpblFaEligible && cpblEffYears > (player.cpblServiceYears || 0)) {
      player.cpblServiceYears = cpblEffYears;
      player._cpblServiceCountedThisOffseason = true;
    }
    if (isCpblFaEligible) {
      player.hasDomesticFA = true;
    }

    // 🇰🇷 KBOポスティング申請イベント（7年以上・兵役完了/免除・クールダウン外）
    let exercisedKboPosting = false;
    if (kboPostingReady && !player.isIkusei) {
      const kboPostChoice = await triggerEvent({
        title: "✈️ 【KBO ポスティング申請（7年）】海外挑戦（MLB・NPB）の確認",
        text: `${getOffseasonPositionTag("KBO在籍7年・ポスティング資格充足")}\nKBO在籍${player.kboYearsCount || 7}年・兵役条件を満たし、球団承認のもとMLB・NPBへ移籍できる【ポスティングシステム】の申請資格を取得しました！\n\n球団にポスティングを申請してMLB・NPBからのオファーを探しますか？\n（※申請後に不成立または辞退・見送りとなった場合、規約により翌年は再申請できません）`,
        choices: [
          { label: "✈️ KBOポスティング申請を行い、MLB・NPBオファーを並列取得する！", value: "post" },
          { label: isKboFaEligible ? `🤝 今回はポスティング申請せず、国内FA／${curTeamName}残留へ進む` : `🤝 今回はポスティング申請せず${curTeamName}に残留する`, value: "skip" }
        ]
      });
      if (kboPostChoice === "post") {
        exercisedKboPosting = true;
        recordCareerHighlight("✈️ KBOポスティング申請を行い、MLB・NPB移籍市場へ！");
        eventLog += `<span style="color:#b45309; font-weight:bold;">✈️ 【KBO ポスティング申請】 球団の承認を得てポスティング公示（MLB・NPB挑戦）へ進みます！</span><br>`;
      }
    }

    const stayEstAsianPre = (typeof calculateNPBContractRenewal === "function" && lastSeasonStats)
      ? calculateNPBContractRenewal(player, lastSeasonStats, lastTitles || [])
      : null;
    const staySalAsianPre = stayEstAsianPre ? (stayEstAsianPre.newSalary || player.salary || 2000) : (player.salary || 2000);

    // 同一リーグ（KBO/CPBL）残留・FA宣言オファー生成
    let declaredAsianFa = false;
    let kboFaGrade = null;
    let cpblFaGrade = null;
    if (isKBO && isForeignCurAsian) {
      // KBO外国人選手：保留権行使（5年ルール）により原則KBO他球団へ移籍不可。保留権放棄時のみ他球団オファー発生
      const isKboBubbleRet = !goodPerfA && !greatPerfA && lastSeasonStats && (player.isPitcher
        ? ((parseFloat(calcPitcherRates(lastSeasonStats).era) || 9.9) <= 4.30 && (lastSeasonStats.ipOuts || 0) >= 105)
        : ((parseFloat(calcRates(lastSeasonStats).ops) || 0) >= 0.680 && ((lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0)) >= 120));
      const kboRetentionProb = (goodPerfA || greatPerfA) ? 0.92 : (isKboBubbleRet ? 0.88 : 0.85);
      const kboRetentionExercised = !player.kboSubForeignCheckedThisYear && Math.random() < kboRetentionProb;
      if (kboRetentionExercised) {
        eventLog += `<span style="color:#475569; font-size:12.5px;">📋 【KBO 外国人保留権（5年ルール）】 ${curTeamName}が来季の再契約オファー（保留権行使）を提示したため、KBO規約により向こう5年間はKBO内他球団への移籍が制限されます。</span><br>`;
      } else if (Math.random() < (goodPerfA ? 0.65 : (isKboBubbleRet ? 0.20 : 0.03))) {
        const sameKeys = Object.keys(kboTeamsData).filter(k => String(k) !== String(player.teamKey));
        const pickSame = sameKeys[Math.floor(Math.random() * sameKeys.length)];
        const sameName = kboTeamsData[pickSame].name;
        const kboCapNow = typeof getKboSalaryCap === "function" ? getKboSalaryCap(player) : 15000;
        const kboOtherSlotType = player.kboSlotType || "FOREIGN";
        const baseKboOther = kboOtherSlotType === "ASIA_QUARTER"
          ? Math.max(2200, staySalAsianPre || player.salary || 2400)
          : Math.max(9000, staySalAsianPre || player.salary || 10000);
        const minKboOther = kboOtherSlotType === "ASIA_QUARTER" ? 2200 : 9000;
        const sameSal = Math.max(minKboOther, Math.min(kboCapNow, Math.round((baseKboOther * (0.94 + Math.random() * 0.14)) / 100) * 100));
        const kboOtherShortSlot = kboOtherSlotType === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠";
        offerMap.sameLeagueList = [{
          teamKey: pickSame,
          teamName: sameName,
          leagueMode: "KBO",
          salary: sameSal,
          years: 1,
          shortSlot: kboOtherShortSlot,
          kboSlotType: kboOtherSlotType,
          isIkusei: false,
          rivalRating: generateRivalRating(false),
          is100NT: false,
          tag: "保留権放棄・自由契約"
        }];
      }
    } else if (isKBO && isKboFaEligible && !exercisedKboPosting) {
      kboFaGrade = ((player.age || 25) >= 35 || player.hasUsedDomesticFA || (player.salary || 0) < 7000)
        ? "C"
        : ((player.salary || 0) >= 15000 ? "A" : "B");
      const kboCompNote = kboFaGrade === "A"
        ? "A等級：人的(20人外)＋年俸200% or 金銭300%"
        : (kboFaGrade === "B"
          ? "B等級：人的(25人外)＋年俸100% or 金銭200%"
          : "C等級：金銭150%のみ（人的補償なし・獲りやすい）");
      const kboFaTitle = isKboReacqMode
        ? `🇰🇷 【KBO FA権再取得】FA宣言の確認（${kboFaGrade}等級）`
        : `🇰🇷 【KBO FA権取得】FA宣言の確認（${kboFaGrade}等級）`;
      const kboFaPrompt = isKboReacqMode
        ? `FA行使後4シーズンの再取得条件を満たし、KBO国内FA権を再取得しました！\n【FA等級・補償】 ${kboCompNote}\nFA権を行使（宣言）してKBO他球団・海外リーグのオファーを並列比較しますか？`
        : `KBO規定年数（${kboFaReqYrs}年）を満たし、KBO国内FA権を取得しました！\n【FA等級・補償】 ${kboCompNote}\nFA権を行使（宣言）してKBO他球団・海外リーグのオファーを並列比較しますか？`;
      const kboFaDecChoice = await triggerEvent({
        title: kboFaTitle,
        text: kboFaPrompt,
        choices: [
          { label: "🔥 KBO FA権を行使（宣言）して市場オファーを一括比較する", value: "declare" },
          { label: `🤝 今回はFA権を行使せず${curTeamName}に残留する`, value: "stay" }
        ]
      });
      if (kboFaDecChoice === "declare") {
        declaredAsianFa = true;
        player.hasDomesticFA = false;
        player.hasUsedDomesticFA = true;
        player.kboFaReacquireYears = 0;
        player.kboFaNextEligibleYear = (player.calendarYear || 2026) + 4;
        player._kboFaExercisedThisOffseason = true;
        if (typeof updateUI === "function") updateUI();
        recordCareerHighlight(`🇰🇷 KBO FA権（${kboFaGrade}等級 / ${kboCompNote}）を行使・宣言してFA市場へ！（再取得まで4シーズン）`);
        const faStrandedRisk = kboFaGrade === "A" && (player.age || 25) >= 32 && !goodPerfA && !greatPerfA && Math.random() < 0.30;
        if (faStrandedRisk) {
          eventLog += `<span style="color:#b45309; font-size:12.5px;">📋 【KBO FA等級A・補償壁（FA迷子）】 ${kboCompNote}の重さからKBO他球団オファーが見送られました。</span><br>`;
        } else {
          const sameKeys = Object.keys(kboTeamsData)
            .filter(k => String(k) !== String(player.teamKey))
            .map(k => {
              const budK = (getTeamFinanceProfile(kboTeamsData[k].name)?.budgetFactor || 1.0);
              const budWeightK = kboFaGrade === "A" ? budK * 0.85 : budK * 0.40;
              return { k, score: budWeightK + Math.random() * 1.15 };
            })
            .sort((a, b) => b.score - a.score)
            .map(x => x.k);
          const cGradeBoost = kboFaGrade === "C" ? 1 : 0;
          const kboOfferCnt = (greatPerfA ? (Math.random() < 0.55 ? 3 : 2) : (goodPerfA ? (Math.random() < 0.60 ? 2 : 1) : (Math.random() < 0.70 ? 1 : 0))) + cGradeBoost;
          const faKeysK = getStatKeys(player.isPitcher);
          const faOvrK = faKeysK.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / faKeysK.length;
          const faAgeK = player.age || 28;
          offerMap.sameLeagueList = [];
          for (let ki = 0; ki < Math.min(kboOfferCnt, sameKeys.length); ki++) {
            const pickSame = sameKeys[ki];
            const sameName = kboTeamsData[pickSame].name;
            const capRoomMod = Math.max(0.88, Math.min(1.12, (getTeamFinanceProfile(sameName)?.budgetFactor || 1.0) * (0.95 + Math.random() * 0.12)));
            let sameSal = 8000;
            let faYearsK = 2;
            if (faOvrK >= 72) {
              sameSal = Math.max(20000, Math.min(30000, Math.round(((20000 + (faOvrK - 72) * 1250) * capRoomMod) / 500) * 500));
              faYearsK = (faOvrK >= 77 || greatPerfA) ? 6 : (faOvrK >= 74 ? 5 : 4);
            } else if (faOvrK >= 64) {
              sameSal = Math.max(11000, Math.min(19000, Math.round(((11000 + (faOvrK - 64) * 1000) * capRoomMod) / 500) * 500));
              faYearsK = (faOvrK >= 68 || goodPerfA) ? 4 : 3;
            } else {
              sameSal = Math.max(4500, Math.min(10000, Math.round(((4500 + Math.max(0, faOvrK - 52) * 480) * capRoomMod) / 100) * 100));
              faYearsK = (faOvrK >= 58 || goodPerfA) ? 3 : 2;
            }
            const isKboVetLegend = faOvrK >= 68 && (greatPerfA || goodPerfA);
            if (faAgeK >= 38) faYearsK = isKboVetLegend ? Math.min(2, faYearsK) : 1;
            else if (faAgeK >= 35) faYearsK = isKboVetLegend ? Math.min((faAgeK <= 36 || kboFaGrade === "C") ? 4 : 3, faYearsK) : Math.min(2, faYearsK);
            offerMap.sameLeagueList.push({
              teamKey: pickSame,
              teamName: sameName,
              leagueMode: "KBO",
              salary: sameSal,
              years: faYearsK,
              shortSlot: "ローカル枠",
              kboSlotType: null,
              isIkusei: false,
              rivalRating: generateRivalRating(false),
              is100NT: false,
              kboFaGrade,
              tag: `KBO FA(${kboFaGrade}等級)`
            });
          }
        }
      }
    } else if (!isKBO && !exercisedCpblPosting && isCpblFaEligible) {
      cpblFaGrade = ((player.salary || 0) >= 4500 || avgStatA >= 62) ? "A" : "B";
      const cpblCompNote = cpblFaGrade === "A"
        ? "A級（球団内上位12位）：金銭125% or 金銭75%＋人的(25人外)"
        : "B級（13位以下）：金銭75%のみ（人的補償なし）";
      const cpblFaTitle = isCpblReacqMode
        ? `🇹🇼 【CPBL 国内FA権再取得（${cpblFaGrade}級）】FA宣言の確認`
        : `🇹🇼 【CPBL 国内FA権取得（${cpblFaGrade}級）】FA宣言の確認`;
      const cpblFaPrompt = isCpblReacqMode
        ? `FA行使後4シーズンの再取得条件を満たし、CPBL自由球員（国内FA）資格を再取得しました！\n【FA等級・補償】 ${cpblCompNote}\n※海外移籍時は転隊費免除（2年以内帰国時は原球団に優先交渉権あり）\nFA権を行使（宣言）して台湾他球団・海外リーグのオファーを並列比較しますか？`
        : `CPBL規定年数（${cpblFaReqYrs}年）を満たし、CPBL自由球員（国内FA）資格を取得しました！\n【FA等級・補償】 ${cpblCompNote}\n※海外移籍時は転隊費免除（2年以内帰国時は原球団に優先交渉権あり）\nFA権を行使（宣言）して台湾他球団・海外リーグのオファーを並列比較しますか？`;
      const cpblFaDecChoice = await triggerEvent({
        title: cpblFaTitle,
        text: cpblFaPrompt,
        choices: [
          { label: "🔥 CPBL国内FA権を行使（宣言）して市場オファーを一括比較する", value: "declare" },
          { label: `🤝 今回は行使せず${curTeamName}に残留する`, value: "stay" }
        ]
      });
      if (cpblFaDecChoice === "declare") {
        declaredAsianFa = true;
        player.cpblOriginTeam = player.teamKey;
        player.hasDomesticFA = false;
        player.hasUsedDomesticFA = true;
        player.cpblFaReacquireYears = 0;
        player.cpblFaNextEligibleYear = (player.calendarYear || 2026) + 4;
        player._cpblFaExercisedThisOffseason = true;
        if (typeof updateUI === "function") updateUI();
        recordCareerHighlight(`🇹🇼 CPBL自由球員（${cpblFaGrade}級 / ${cpblCompNote}）を行使・宣言してFA市場へ！（再取得まで4シーズン）`);
        const sameCpblKeys = Object.keys(cpblTeamsData)
          .filter(k => String(k) !== String(player.teamKey))
          .map(k => {
            const budC = (getTeamFinanceProfile(cpblTeamsData[k].name)?.budgetFactor || 1.0);
            const budWeightC = cpblFaGrade === "A" ? budC * 0.80 : budC * 0.35;
            return { k, score: budWeightC + Math.random() * 1.15 };
          })
          .sort((a, b) => b.score - a.score)
          .map(x => x.k);
        const faAgeC = player.age || 28;
        const cpblAStrandedProb = (cpblFaGrade === "A" && !greatPerfA && !goodPerfA)
          ? (faAgeC >= 32 ? 0.55 : 0.35)
          : 0;
        let cpblOfferCnt = 0;
        if (Math.random() < cpblAStrandedProb) {
          cpblOfferCnt = 0;
          eventLog += `<span style="color:#b45309; font-size:12.5px;">📋 【CPBL FA A級補償の壁】 移籍金125%（または75%＋人的補償）の負担が重く、台湾他球団からのオファーは見送られました。</span><br>`;
        } else {
          const baseCpblOffers = greatPerfA
            ? (Math.random() < 0.55 ? 3 : 2)
            : (goodPerfA ? (cpblFaGrade === "B" ? (Math.random() < 0.45 ? 3 : 2) : (Math.random() < 0.65 ? 2 : 1)) : (cpblFaGrade === "B" ? (Math.random() < 0.75 ? 1 : 0) : 1));
          cpblOfferCnt = Math.min(3, baseCpblOffers);
        }
        const faKeysC = getStatKeys(player.isPitcher);
        const faOvrC = faKeysC.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / faKeysC.length;
        const wWarC = typeof getWeightedRecentWAR === "function"
          ? getWeightedRecentWAR(player, "CPBL", lastSeasonStats, lastTitles || [])
          : 0;
        offerMap.sameLeagueList = [];
        for (let ci = 0; ci < Math.min(cpblOfferCnt, sameCpblKeys.length); ci++) {
          const pickSameC = sameCpblKeys[ci];
          const sameNameC = cpblTeamsData[pickSameC].name;
          let sameSalC = 2800;
          let faYearsC = 2;
          if (faOvrC >= 68 || wWarC >= 4.5 || (greatPerfA && titleCountA >= 1)) {
            sameSalC = Math.max(6000, Math.min(7500, Math.round((6000 + Math.max(0, Math.max(faOvrC - 68, (wWarC - 4.5) * 3)) * 220 + Math.random() * 500) / 100) * 100));
            faYearsC = (faAgeC <= 30 && (faOvrC >= 74 || wWarC >= 6.0 || titleCountA >= 2))
              ? 10
              : ((faAgeC <= 31 && (faOvrC >= 71 || wWarC >= 5.2 || greatPerfA)) ? 8 : 6);
          } else if (faOvrC >= 60) {
            sameSalC = Math.max(4000, Math.min(5500, Math.round((4000 + Math.max(0, faOvrC - 60) * 180 + Math.random() * 400) / 100) * 100));
            faYearsC = (faOvrC >= 64 || goodPerfA) ? 5 : 4;
          } else {
            sameSalC = Math.max(2000, Math.min(3500, Math.round((2000 + Math.max(0, faOvrC - 50) * 140 + Math.random() * 300) / 100) * 100));
            faYearsC = (faOvrC >= 55 || goodPerfA) ? 3 : 2;
          }
          if (faAgeC >= 38) faYearsC = 1;
          else if (faAgeC >= 35) faYearsC = Math.min((faOvrC >= 66 && (greatPerfA || goodPerfA)) ? 3 : 2, faYearsC);
          else if (faAgeC >= 33) faYearsC = Math.min(4, faYearsC);
          else if (faAgeC >= 31) faYearsC = Math.min(6, faYearsC);
          const totalSalC = sameSalC * faYearsC;
          const is100NT = totalSalC >= 40000;
          offerMap.sameLeagueList.push({
            teamKey: pickSameC,
            teamName: sameNameC,
            leagueMode: "CPBL",
            salary: sameSalC,
            years: faYearsC,
            shortSlot: "ローカル枠",
            kboSlotType: null,
            isIkusei: false,
            rivalRating: generateRivalRating(false),
            is100NT,
            cpblFaGrade,
            tag: `CPBL FA(${cpblFaGrade}級)`
          });
        }
      }
    } else if (!isKBO && !exercisedCpblPosting && isForeignCurAsian) {
      // CPBL外国人：228条項廃止により1月15日議約期限後は自由契約として毎年他球団と交渉可能
      const cpblOfferProb = greatPerfA ? 0.78 : (goodPerfA ? 0.55 : 0.15);
      if (Math.random() < cpblOfferProb) {
        const sameCpblKeys = Object.keys(cpblTeamsData).filter(k => String(k) !== String(player.teamKey));
        const pickSameC = sameCpblKeys[Math.floor(Math.random() * sameCpblKeys.length)];
        const sameNameC = cpblTeamsData[pickSameC].name;
        const baseCpblOther = Math.max(staySalAsianPre, player.salary || 3000);
        const multCpblOther = greatPerfA ? (1.06 + Math.random() * 0.16) : (goodPerfA ? (1.00 + Math.random() * 0.15) : (0.94 + Math.random() * 0.14));
        const perfFloorCpbl = (hasMvpA || titleCountA >= 2 || (greatPerfA && titleCountA >= 1))
          ? 7500
          : ((greatPerfA || titleCountA >= 1) ? 5500 : (goodPerfA ? 5000 : 3000));
        const sameSalC = Math.max(2800, Math.min(9500, Math.max(perfFloorCpbl, Math.round((baseCpblOther * multCpblOther) / 100) * 100)));
        offerMap.sameLeagueList = [{
          teamKey: pickSameC,
          teamName: sameNameC,
          leagueMode: "CPBL",
          salary: sameSalC,
          years: 1,
          shortSlot: "洋將枠",
          kboSlotType: null,
          isIkusei: false,
          rivalRating: generateRivalRating(false),
          is100NT: false,
          tag: "CPBL自由契約(1/15後)"
        }];
      }
    }

    const legacyAsian = typeof evaluatePreTransferNpbLegacy === "function"
      ? evaluatePreTransferNpbLegacy(player)
      : { tier: "C", npbMajorTitles: 0, npbSeasons: 0, peakNpbSalary: 0, lastNpbTeamKey: null };
    const isStrongNpbLegacyA = legacyAsian.tier === "S" || legacyAsian.tier === "A";
    const vetPedAsian = typeof getTopLeagueVeteranPedigree === "function"
      ? getTopLeagueVeteranPedigree(player)
      : { isMlbLegendTier: false, hasStrongMlbPedigree: false, isTopLeagueLegendTier: false, hasEliteTopLeaguePedigree: false, hasStrongNpbPedigree: false, mlbLegacy: null };
    const mlbLegAsian = (vetPedAsian && vetPedAsian.mlbLegacy)
      || (typeof getMlbVeteranLegacyTier === "function"
        ? getMlbVeteranLegacyTier(player)
        : { tier: "THIN", isLegend: Boolean(vetPedAsian.isMlbLegendTier), isProven: Boolean(vetPedAsian.hasStrongMlbPedigree && !vetPedAsian.isMlbLegendTier), isThin: !vetPedAsian.hasStrongMlbPedigree, isRecentSlumpOrLowWar: false });
    const ageNpbA = player.age || 25;
    const seasonWarA = typeof getSeasonTotalWAR === "function"
      ? getSeasonTotalWAR(player, player.calendarYear, player.leagueMode || (isKBO ? "KBO" : "CPBL"), lastSeasonStats)
      : 0;
    const isSlumpOrLowWarA = (!goodPerfA && !greatPerfA && titleCountA === 0 && !hasMvpA)
      || seasonWarA <= 0.25
      || (Boolean(mlbLegAsian.isRecentSlumpOrLowWar) && !goodPerfA && !greatPerfA);
    const isEliteProtectedNpbA = Boolean(mlbLegAsian.isLegend || vetPedAsian.isTopLeagueLegendTier || vetPedAsian.hasEliteTopLeaguePedigree || legacyAsian.tier === "S") && ageNpbA >= 34 && ageNpbA <= 38;
    const isThinOldSlumpNpbA = mlbLegAsian.isThin && !vetPedAsian.hasEliteTopLeaguePedigree && !vetPedAsian.hasStrongNpbPedigree && !isStrongNpbLegacyA && ageNpbA >= 35 && isSlumpOrLowWarA;
    const isProvenOldSlumpNpbA = !mlbLegAsian.isLegend && !vetPedAsian.isTopLeagueLegendTier && !vetPedAsian.hasEliteTopLeaguePedigree && legacyAsian.tier !== "S" && (mlbLegAsian.isProven || legacyAsian.tier === "A") && ageNpbA >= 35 && isSlumpOrLowWarA;
    const isKboStarNpb = isKBO && !isForeignCurAsian && (greatPerfA || hasMvpA || (titleCountA >= 1 && goodPerfA));
    const intlShowcaseBonus = player.wbcProven ? 1.20 : 1.00;
    let npbProb = exercisedCpblPosting
      ? (isThinOldSlumpNpbA ? (ageNpbA >= 36 ? 0.16 : 0.28) : (isProvenOldSlumpNpbA ? 0.48 : (greatPerfA || hasMvpA || titleCountA >= 1 ? 0.88 : (goodPerfA ? 0.80 : 0.75))))
      : (exercisedKboPosting
        ? (isThinOldSlumpNpbA
          ? (ageNpbA >= 36 ? 0.15 : 0.26)
          : (isProvenOldSlumpNpbA
            ? 0.45
            : ((isKboStarNpb || isEliteProtectedNpbA) ? 0.48 : Math.max(0.10, Math.min(0.42, 0.16 + (goodPerfA ? 0.12 : 0) + titleCountA * 0.10 - Math.max(0, ageNpbA - 32) * 0.05)))))
        : (isForeignCurAsian
          ? (isStrongNpbLegacyA || vetPedAsian.isTopLeagueLegendTier || vetPedAsian.hasStrongNpbPedigree
            ? Math.min(0.78, Math.max(0.45, (legacyAsian.tier === "S" || vetPedAsian.isTopLeagueLegendTier ? 0.68 : 0.56) + (greatPerfA ? 0.10 : (goodPerfA ? 0.05 : 0)) - Math.max(0, ageNpbA - 35) * 0.06))
            : ((greatPerfA || hasMvpA || titleCountA >= 1)
              ? Math.min(0.48, (isKBO ? 0.34 : 0.30) + (greatPerfA ? 0.06 : 0) + Math.min(0.10, titleCountA * 0.05) + (vetPedAsian.hasStrongMlbPedigree ? 0.04 : 0) - Math.max(0, ageNpbA - 33) * 0.04)
              : Math.min(0.12, (goodPerfA ? 0.10 : 0.06) + (vetPedAsian.hasStrongMlbPedigree ? 0.02 : 0))))
          : Math.min(0.55, 0.12 + (goodPerfA ? 0.15 : 0) + (greatPerfA ? 0.18 : 0) + titleCountA * 0.08 - Math.max(0, ageNpbA - 32) * 0.05)));
    if (isThinOldSlumpNpbA) {
      npbProb = Math.min(npbProb, ageNpbA >= 36 ? 0.12 : 0.20);
    } else if (isProvenOldSlumpNpbA) {
      npbProb = Math.min(npbProb, 0.45);
    } else if (isEliteProtectedNpbA && !exercisedCpblPosting) {
      npbProb = Math.max(npbProb, (mlbLegAsian.isLegend || vetPedAsian.isTopLeagueLegendTier || legacyAsian.tier === "S") ? 0.76 : 0.65);
    }

    const canOfferNpb = !isKboMilitaryBlocked && (
      isForeignCurAsian
        ? (isStrongNpbLegacyA || (legacyAsian.tier === "B" && (goodPerfA || greatPerfA || titleCountA >= 1)) || vetPedAsian.hasStrongMlbPedigree || vetPedAsian.hasEliteTopLeaguePedigree || goodPerfA || greatPerfA || titleCountA >= 1 || avgStatA >= 52)
        : (exercisedCpblPosting || exercisedKboPosting || declaredAsianFa)
    );
    if (canOfferNpb && ageNpbA <= ((isStrongNpbLegacyA || vetPedAsian.hasStrongMlbPedigree || vetPedAsian.hasEliteTopLeaguePedigree) ? 38 : 37) && Math.random() < npbProb) {
      const isForeignInNpb = typeof isForeignPlayerInLeague === "function"
        ? isForeignPlayerInLeague({ ...player, leagueMode: "NPB" }, "NPB")
        : false;
      const isJpStudyWithoutNpb = player.studyAbroadLocalLeague === "NPB" && !hasNpbExp;
      if (hasNpbExp || isForeignInNpb || isJpStudyWithoutNpb) {
        const rawFormerNpbKeyA = (player.npbLastTeamKey && teamsData[player.npbLastTeamKey])
          ? player.npbLastTeamKey
          : (legacyAsian.lastNpbTeamKey && teamsData[legacyAsian.lastNpbTeamKey] ? legacyAsian.lastNpbTeamKey : null);
        const formerNpbKeyA = (rawFormerNpbKeyA && (typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, rawFormerNpbKeyA)))
          ? rawFormerNpbKeyA
          : null;
        const npbKeysA = Object.keys(teamsData)
          .filter(k => k !== formerNpbKeyA && (typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k)))
          .sort(() => Math.random() - 0.5);
        const orderedNpbKeysA = formerNpbKeyA ? [formerNpbKeyA, ...npbKeysA] : npbKeysA;
        const exceptionalKeyA = typeof rollExceptionalReacquireTeam === "function"
          ? rollExceptionalReacquireTeam(player, lastSeasonStats, lastTitles || [], {
            hasMvp: hasMvpA,
            isOverwhelming: greatPerfA || titleCountA >= 1,
            excludeKey: formerNpbKeyA
          })
          : null;
        let npbOfferCntA = 1;
        if (legacyAsian.tier === "S" && ageNpbA <= 37) npbOfferCntA = (greatPerfA || goodPerfA || titleCountA >= 1) ? 3 : 2;
        else if (legacyAsian.tier === "A" && ageNpbA <= 37 && (goodPerfA || greatPerfA || titleCountA >= 1)) npbOfferCntA = 2;
        else if (greatPerfA || hasMvpA || titleCountA >= 1 || vetPedAsian.isMlbLegendTier) npbOfferCntA = 2;
        const selectedNpbKeysA = orderedNpbKeysA.slice(0, Math.min(3, npbOfferCntA));
        if (exceptionalKeyA && !selectedNpbKeysA.includes(exceptionalKeyA)) {
          if (selectedNpbKeysA.length < Math.min(3, npbOfferCntA)) selectedNpbKeysA.push(exceptionalKeyA);
          else if (selectedNpbKeysA.length > 0) selectedNpbKeysA[selectedNpbKeysA.length - 1] = exceptionalKeyA;
          else selectedNpbKeysA.push(exceptionalKeyA);
        }
        const npbOffersBuiltA = selectedNpbKeysA.map((pickNpbKey) => {
          const npbTeamObj = teamsData[pickNpbKey];
          const npbTeamName = npbTeamObj.name;
          const isExceptionalTkA = Boolean(exceptionalKeyA && pickNpbKey === exceptionalKeyA) || (typeof isReleasedByTeam === "function" && isReleasedByTeam(player, pickNpbKey));
          const isFormerTkA = !isExceptionalTkA && Boolean(formerNpbKeyA && pickNpbKey === formerNpbKeyA);
          const retCalcA = typeof calculateNpbReturnContract === "function"
            ? calculateNpbReturnContract(player, {
              sourceLeague: leagueLabel,
              teamKey: pickNpbKey,
              isFormerTeam: isFormerTkA,
              isExceptionalReacquire: isExceptionalTkA,
              lastSeasonStats,
              lastTitles: lastTitles || [],
              allowStudyAbroadDirect: isJpStudyWithoutNpb,
              applyMarketVariance: !isFormerTkA
            })
            : {
              salary: Math.max(1500, Math.round((2500 * intlShowcaseBonus) / 100) * 100),
              years: (greatPerfA && ageNpbA <= 32) ? 2 : 1,
              tierLabel: "NPB移籍",
              isBiddingWar: false
            };
          const npbSal = retCalcA.salary;
          const npbYears = Math.max(1, retCalcA.years || 1);
          const rivalRatingA = generateRivalRating(false);
          const oldTagA = isExceptionalTkA ? "【異例の再獲得打診】" : (isFormerTkA ? "【古巣】" : "");
          const npbLabelTag = hasNpbExp ? "NPB復帰" : (isKboStarNpb || retCalcA.isBiddingWar ? "NPB主軸・外国人枠" : "NPB外国人枠");
          const yrDispA = npbYears === 1 ? "単年" : `${npbYears}年`;
          const totDispA = npbYears >= 2 ? `（総額${formatMoney(npbSal * npbYears)}円）` : "";
          const valLblA = typeof getOfferValuationLabel === "function"
            ? getOfferValuationLabel(npbSal, player.salary || 0, "NPB")
            : "";
          const npbDispA = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickNpbKey, "NPB", npbTeamName) : npbTeamName;
          return {
            teamKey: pickNpbKey,
            teamName: npbTeamName,
            leagueMode: "NPB",
            salary: npbSal,
            years: npbYears,
            rivalRating: rivalRatingA,
            isFormerTeam: isFormerTkA,
            isExceptionalReacquire: isExceptionalTkA,
            tierLabel: retCalcA.tierLabel,
            asForeign: !hasNpbExp && isForeignInNpb,
            label: `🇯🇵 ${oldTagA}【${npbLabelTag}】 ${npbDispA}（${npbTeamObj.league === "P" ? "パ" : "セ"} / ${getRivalLabel(rivalRatingA, false)}）｜ ${yrDispA} 年俸${formatMoney(npbSal)}円${totDispA}${valLblA ? `｜ ${valLblA}` : ""}`
          };
        });
        if (npbOffersBuiltA.length > 0) {
          offerMap.npbList = npbOffersBuiltA;
          offerMap.npb = npbOffersBuiltA[0];
        }
      }
      if (!hasNpbExp && !isForeignInNpb && !isJpStudyWithoutNpb && (player.age || 25) <= 35) {
        const npbKeys = Object.keys(teamsData);
        const draftedKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
        const draftedTeam = teamsData[draftedKey];
        const baseScore = (avgStatA - 48) * 1.1 + titleCountA * 9 + (greatPerfA ? 14 : (goodPerfA ? 7 : 0)) - Math.max(0, (player.age || 25) - 27) * 2.2 + (Math.random() * 8 - 4);
        let dRank = 6;
        let isIkuseiD = false;
        if (baseScore >= 66) dRank = 4;
        else if (baseScore >= 48) dRank = 5;
        else if (baseScore >= 34 || hasMvpA || titleCountA > 0 || greatPerfA || (player.totalTitles || 0) > 0) dRank = 6;
        else if ((player.age || 25) <= 32 && !isNpbIkuseiForbiddenByMlbPedigree(player)) isIkuseiD = true;
        const dSal = isIkuseiD ? 380 : (dRank === 4 ? 1100 : (dRank === 5 ? 850 : 700));
        const dBonus = isIkuseiD ? 300 : (dRank === 4 ? 4000 : (dRank === 5 ? 3000 : 2500));
        const dRankLabel = isIkuseiD ? "育成ドラフト指名" : `ドラフト${dRank}位指名`;
        offerMap.npbDraft = {
          teamKey: draftedKey,
          teamName: draftedTeam.name,
          rank: isIkuseiD ? "IKUSEI" : dRank,
          rankLabel: dRankLabel,
          isIkusei: isIkuseiD,
          salary: dSal,
          signingBonus: dBonus,
          label: `🎊 NPBドラフト指名：${draftedTeam.name} ${dRankLabel}（年俸${formatMoney(dSal)}・${isIkuseiD ? "支度金" : "契約金"}${formatMoney(dBonus)}）`
        };
      }
    }
    if (!offerMap.npb && (!offerMap.npbList || offerMap.npbList.length === 0) && !isStrongNpbLegacyA && canOfferNpb && !isKboMilitaryBlocked && !player.isIkusei && !isNpbIkuseiForbiddenByMlbPedigree(player) && !greatPerfA && !hasMvpA && titleCountA === 0 && (player.totalTitles || 0) === 0 && (player.age || 25) <= 25 && avgStatA >= 48) {
      const npbIkProb = goodPerfA ? 0.28 : 0.12;
      const npbKeysIk = Object.keys(teamsData).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k));
      if (npbKeysIk.length > 0 && Math.random() < npbIkProb) {
        const pickNpbIkKey = npbKeysIk[Math.floor(Math.random() * npbKeysIk.length)];
        const npbIkObj = teamsData[pickNpbIkKey];
        const npbIkName = npbIkObj.name;
        const npbIkSal = Math.round((380 + Math.max(0, avgStatA - 42) * 12 + Math.random() * 60) / 10) * 10;
        const npbIkRival = generateRivalRating(false);
        const npbIkValLbl = typeof getOfferValuationLabel === "function"
          ? getOfferValuationLabel(npbIkSal, player.salary || 0, "NPB")
          : "";
        const npbIkDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickNpbIkKey, "NPB", npbIkName) : npbIkName;
        offerMap.npb = {
          teamKey: pickNpbIkKey,
          teamName: npbIkName,
          leagueMode: "NPB",
          salary: npbIkSal,
          years: 1,
          rivalRating: npbIkRival,
          asForeign: !hasNpbExp,
          isIkusei: true,
          label: `🌱 【NPB外国人枠】 ${npbIkDisp}（${npbIkObj.league === "P" ? "パ" : "セ"} / ${getRivalLabel(npbIkRival, false)}）｜ 育成契約 年俸${formatMoney(npbIkSal)}円${npbIkValLbl ? `｜ ${npbIkValLbl}` : ""}`
        };
      }
    }

    // ② MLBポスティング／逆輸入オファー（KBOポスティング・KBO/CPBL FA宣言時は startMLBChallenge previewOnly で複数球団並列取得）
    const mlbAttAsian = typeof getMlbAttentionProfile === "function" ? getMlbAttentionProfile(player) : { tier: "低" };
    const isUsForeignAsian = isForeignCurAsian && hcCurAsian === "US";
    const mlbRevProb = exercisedCpblPosting
      ? (mlbAttAsian.tier === "特" ? 0.65 : (mlbAttAsian.tier === "高" ? 0.38 : 0.15))
      : (isUsForeignAsian
        ? (greatPerfA || hasMvpA || titleCountA >= 1 ? 0.88 : (goodPerfA ? 0.72 : 0.45))
        : (exercisedKboPosting
          ? Math.min(0.88, (greatPerfA || hasMvpA ? 0.72 : (goodPerfA ? 0.48 : 0.22)) + (player.wbcProven ? 0.12 : 0))
          : Math.min(0.85, (player.hasPlayedMLB ? 0.25 : 0) + (greatPerfA ? 0.45 : (goodPerfA ? 0.30 : 0.12)) + (hasMvpA ? 0.20 : 0) + (titleCountA >= 1 ? 0.12 : 0) - Math.max(0, (player.age || 25) - 32) * 0.06)));
    const canOfferMlbAsian = !exercisedCpblPosting && !isKboMilitaryBlocked && (
      isUsForeignAsian
        ? true
        : (exercisedKboPosting || (mlbAttAsian.tier !== "低" && (
          isForeignCurAsian
            ? (goodPerfA || greatPerfA || hasMvpA || titleCountA >= 1 || (player.hasPlayedMLB && avgStatA >= 54))
            : declaredAsianFa
        )))
    );
    const maxMlbReturnAgeAsian = isUsForeignAsian ? 38 : 35;
    let mlbPrevAsian = null;
    if (canOfferMlbAsian && (player.age || 25) <= maxMlbReturnAgeAsian && Math.random() < mlbRevProb) {
      if (exercisedKboPosting || declaredAsianFa) {
        const mlbRoutePrevTag = exercisedKboPosting ? "KBOポスティング" : `${leagueLabel} FA→MLB`;
        mlbPrevAsian = await startMLBChallenge(mlbRoutePrevTag, lastSeasonStats, lastTitles || [], { previewOnly: true, allowStay: true });
      } else {
        const mlbKeys = Object.keys(mlbTeamsData);
        const pickMlbKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
        const mlbTeamName = mlbTeamsData[pickMlbKey].name;
        const mlbRouteTag = isUsForeignAsian ? "米国帰国・MLB復帰" : "MLB逆輸入";
        let termsA = buildMlbOfferTerms(lastSeasonStats, lastTitles || [], null, mlbRouteTag);
        if (isUsForeignAsian) {
          const isDomUsAsian = Boolean(titleCountA >= 1 || hasMvpA || (lastSeasonStats && (player.isPitcher
            ? ((parseFloat(calcPitcherRates(lastSeasonStats).era) || 9.9) <= 2.50 && (lastSeasonStats.ipOuts || 0) >= 240)
            : ((parseFloat(calcRates(lastSeasonStats).ops) || 0) >= 0.950 && ((lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0)) >= 300))));
          const rollUs = Math.random();
          if (isDomUsAsian) {
            if (rollUs < 0.50) {
              const majUs = Math.max(20000, Math.min(100000, Math.round((25000 + Math.max(0, avgStatA - 56) * 3200 + titleCountA * 12000) / 1000) * 1000));
              const yrsUs = (avgStatA >= 64 || hasMvpA) && Math.random() < 0.55 ? 2 : 1;
              termsA = {
                ...termsA,
                contractType: "MAJOR_GUARANTEED",
                startStatus: "MAJOR",
                offeredMinorLevel: "3A",
                years: yrsUs,
                annualSalary: majUs,
                majorSalary: majUs,
                minorSalary: majUs,
                contractBadge: "👑 メジャー保証",
                salDisp: yrsUs >= 2 ? `${yrsUs}年 年俸${formatMoney(majUs)}円（総額${formatMoney(majUs * yrsUs)}円）` : `単年 年俸${formatMoney(majUs)}円`
              };
            } else if (rollUs < 0.75) {
              const majSp = Math.max(12000, Math.min(25000, Math.round((15000 + Math.max(0, avgStatA - 54) * 800) / 500) * 500));
              const minSp = Math.max(1500, Math.min(2500, Math.round((1600 + Math.max(0, avgStatA - 54) * 100) / 100) * 100));
              termsA = {
                ...termsA,
                contractType: "SPLIT_CONTRACT",
                startStatus: "MINORS",
                offeredMinorLevel: "3A",
                years: 1,
                annualSalary: minSp,
                majorSalary: majSp,
                minorSalary: minSp,
                contractBadge: "📝 スプリット（変動）",
                salDisp: `1年 メジャー時${formatMoney(majSp)}円 / マイナー時${formatMoney(minSp)}円`
              };
            } else {
              const majNri = Math.max(12000, Math.min(22000, Math.round((13000 + Math.max(0, avgStatA - 54) * 500) / 500) * 500));
              const minNri = Math.max(1500, Math.min(2500, Math.round((1600 + Math.max(0, avgStatA - 54) * 100) / 100) * 100));
              termsA = {
                ...termsA,
                contractType: "MINOR_INVITE",
                startStatus: "MINORS",
                offeredMinorLevel: "3A",
                years: 1,
                annualSalary: minNri,
                majorSalary: majNri,
                minorSalary: minNri,
                contractBadge: "🌱 マイナー契約（3A）",
                salDisp: `1年 メジャー時${formatMoney(majNri)}円 / 3A時${formatMoney(minNri)}円`
              };
            }
          } else if (goodPerfA) {
            if (rollUs < 0.15) {
              const majGd = Math.max(12000, Math.min(25000, Math.round((13000 + Math.max(0, avgStatA - 54) * 900) / 500) * 500));
              termsA = {
                ...termsA,
                contractType: "MAJOR_GUARANTEED",
                startStatus: "MAJOR",
                offeredMinorLevel: "3A",
                years: 1,
                annualSalary: majGd,
                majorSalary: majGd,
                minorSalary: majGd,
                contractBadge: "👑 メジャー保証",
                salDisp: `単年 年俸${formatMoney(majGd)}円`
              };
            } else {
              const majNriG = Math.max(12000, Math.min(20000, Math.round((12500 + Math.max(0, avgStatA - 52) * 450) / 500) * 500));
              const minNriG = Math.max(1500, Math.min(2500, Math.round((1500 + Math.max(0, avgStatA - 52) * 90) / 100) * 100));
              termsA = {
                ...termsA,
                contractType: "MINOR_INVITE",
                startStatus: "MINORS",
                offeredMinorLevel: "3A",
                years: 1,
                annualSalary: minNriG,
                majorSalary: majNriG,
                minorSalary: minNriG,
                contractBadge: "🌱 マイナー契約（3A）",
                salDisp: `1年 メジャー時${formatMoney(majNriG)}円 / 3A時${formatMoney(minNriG)}円`
              };
            }
          } else {
            const minLvlUs = avgStatA >= 55 ? "3A" : "2A";
            const minSalUs = minLvlUs === "3A" ? Math.max(1500, Math.min(2400, Math.round((1500 + Math.max(0, avgStatA - 52) * 100) / 100) * 100)) : 480;
            const majSalUs = 12000;
            termsA = {
              ...termsA,
              contractType: "MINOR_INVITE",
              startStatus: "MINORS",
              offeredMinorLevel: minLvlUs,
              years: 1,
              annualSalary: minSalUs,
              majorSalary: majSalUs,
              minorSalary: minSalUs,
              contractBadge: `🌱 マイナー契約（${minLvlUs}）`,
              salDisp: `1年 メジャー時${formatMoney(majSalUs)}円 / ${minLvlUs}時${formatMoney(minSalUs)}円`
            };
          }
        }
        const isMajorGuarantee = termsA.contractType === "MAJOR_GUARANTEED";
        const mlbSal = isMajorGuarantee ? termsA.majorSalary : termsA.minorSalary;
        const mlbTag = isUsForeignAsian ? "母国・MLBオファー" : "MLB逆輸入オファー";
        const mlbDispA = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickMlbKey, "MLB", mlbTeamName) : mlbTeamName;
        offerMap.mlb = {
          teamKey: pickMlbKey,
          teamName: mlbTeamName,
          leagueMode: "MLB",
          salary: mlbSal,
          isMajorGuarantee,
          terms: termsA,
          routeLabel: mlbRouteTag,
          label: `🗽 【${mlbTag}】 ${mlbDispA}（${termsA.contractBadge} ${termsA.salDisp}）`
        };
      }
    }

    // ③ CPBL → KBO ステップアップ
    const curAgeStep = player.age || 25;
    const stepKboEligible = curAgeStep >= 35
      ? (greatPerfA && avgStatA >= 60)
      : (greatPerfA || (goodPerfA && titleCountA > 0));
    const stepKboProb = curAgeStep >= 35
      ? 0.08
      : (curAgeStep >= 31 ? Math.max(0.08, 0.24 - (curAgeStep - 31) * 0.05) : 0.26);
    const blockStepKboForUnplayedKr = hcCurAsian === "KR" && (typeof hasPlayedHomeLeague === "function" ? !hasPlayedHomeLeague(player, "KBO") : !player.hasPlayedKBO);
    if (!isKBO && !blockStepKboForUnplayedKr && stepKboEligible && (exercisedCpblPosting || declaredAsianFa || (isForeignCurAsian && Math.random() < stepKboProb))) {
      const kboKeys = Object.keys(kboTeamsData).filter(k => player.leagueMode !== "KBO" || String(k) !== String(player.teamKey));
      const pickKboKey = kboKeys[Math.floor(Math.random() * kboKeys.length)];
      const kboName = kboTeamsData[pickKboKey].name;
      const kboDispStep = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickKboKey, "KBO", kboName) : kboName;
      const isForeignStepKboLbl = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO");
      const stepKboSlotType = !isForeignStepKboLbl
        ? null
        : ((hcCurAsian === "JP" || hcCurAsian === "TW") ? "ASIA_QUARTER" : "FOREIGN");
      let kboSal = 2500;
      if (!isForeignStepKboLbl) {
        kboSal = Math.max(3000, Math.round((3500 + titleCountA * 1200 + (greatPerfA ? 2500 : 800)) / 100) * 100);
      } else if (stepKboSlotType === "ASIA_QUARTER") {
        kboSal = Math.max(2200, Math.min(3000, Math.round((2200 + (goodPerfA ? 300 : 0) + (greatPerfA ? 300 : 0) + titleCountA * 200) / 100) * 100));
      } else {
        // KBO一般外国人枠ステップアップ：9,000万〜15,000万円（好成績で1.0〜1.2億、圧倒的無双・タイトルで1.3〜1.5億）
        const rawStepForeign = (greatPerfA && (hasMvpA || titleCountA >= 1))
          ? (13000 + Math.min(2000, Math.max(0, avgStatA - 58) * 200 + titleCountA * 500))
          : ((greatPerfA || titleCountA >= 1)
            ? (11000 + Math.min(2500, Math.max(0, avgStatA - 56) * 220))
            : (goodPerfA ? (10000 + Math.min(2000, Math.max(0, avgStatA - 54) * 200)) : 9500));
        kboSal = Math.max(9000, Math.min(15000, Math.round(rawStepForeign / 500) * 500));
      }
      const stepKboShortSlot = !isForeignStepKboLbl
        ? "ローカル枠"
        : (stepKboSlotType === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠");
      const stepKboTag = !isForeignStepKboLbl ? "KBO母国移籍" : "KBOステップアップ";
      offerMap.stepKbo = {
        teamKey: pickKboKey,
        teamName: kboName,
        leagueMode: "KBO",
        salary: kboSal,
        years: 1,
        shortSlot: stepKboShortSlot,
        kboSlotType: stepKboSlotType,
        isIkusei: false,
        rivalRating: generateRivalRating(false),
        tag: stepKboTag,
        label: `🇰🇷 【${stepKboTag}】 ${kboDispStep}（${stepKboShortSlot} / 単年 年俸${formatMoney(kboSal)}円）`
      };
    }

    if (isKboMilitaryBlocked && (greatPerfA || titleCountA >= 1)) {
      eventLog += `<span style="color:#64748b; font-size:12px;">ℹ️ 【兵役未了制限】 圧倒的な成績を残しましたが、兵役未了（PENDING）のため海外移籍（NPB/MLB）は解禁されません。</span><br>`;
    }

    // 統合オファーボード用グループ組み立て（国内FA他球団・NPB・MLB・KBOステップアップを1つの画面に並列表示）
    const asianBoardGroups = [];
    const filteredSameLeagueList = Array.isArray(offerMap.sameLeagueList)
      ? offerMap.sameLeagueList.filter(o => o && o.teamKey && String(o.teamKey) !== String(player.teamKey))
      : [];
    if (filteredSameLeagueList.length > 0) {
      offerMap.sameLeagueList = filteredSameLeagueList;
      const sameFlag = isKBO ? "🇰🇷" : "🇹🇼";
      const topSameSal = Math.max(...filteredSameLeagueList.map(o => o.salary || 0));
      asianBoardGroups.push({
        id: "SAME_LEAGUE",
        summaryLabel: `${sameFlag} ${leagueLabel}国内オファー（${filteredSameLeagueList.length}球団｜最高: 年俸${formatMoney(topSameSal)}円）`,
        detailTitle: `${sameFlag} ${leagueLabel}他球団オファー一覧（${filteredSameLeagueList.length}球団）`,
        detailText: "国内他球団のオファー条件を比較し、海外リーグ・現球団残留と迷う場合は統合ボードに戻れます。",
        offers: filteredSameLeagueList.map((o, idx) => {
          const offerYrs = o.years || 1;
          const yrLbl = offerYrs === 1 ? "単年" : `${offerYrs}年`;
          const totLbl = offerYrs >= 2 ? ` / 総額${formatMoney(o.salary * offerYrs)}円` : "";
          const megaBadge = o.is100NT ? " / 10年破億級" : "";
          const slotDisp = o.shortSlot ? `${o.shortSlot} / ` : "";
          const fallbackSlot = isForeignCurAsian ? (isKBO ? "一般外国人枠" : "洋將枠") : "ローカル枠";
          const sameDispName = typeof formatOfferTeamName === "function"
            ? formatOfferTeamName(o.teamKey, o.leagueMode || leagueLabel, o.teamName)
            : o.teamName;
          return {
            label: `${sameFlag} 【${o.tag || `${leagueLabel}移籍`}】 ${sameDispName}（${slotDisp}${yrLbl} 年俸${formatMoney(o.salary)}円${totLbl}${megaBadge}）`,
            value: {
              type: "same_league",
              index: idx,
              teamKey: o.teamKey,
              teamName: o.teamName,
              leagueMode: o.leagueMode || leagueLabel,
              salary: o.salary,
              years: offerYrs,
              shortSlot: o.shortSlot || fallbackSlot,
              kboSlotType: o.kboSlotType !== undefined ? o.kboSlotType : null,
              isIkusei: Boolean(o.isIkusei),
              rivalRating: typeof o.rivalRating === "number" ? o.rivalRating : generateRivalRating(false),
              tag: o.tag || `${leagueLabel}移籍`,
              is100NT: Boolean(o.is100NT),
              kboFaGrade: o.kboFaGrade || null,
              cpblFaGrade: o.cpblFaGrade || null
            }
          };
        })
      });
    }
    const npbGroupOffersA = [];
    if (Array.isArray(offerMap.npbList) && offerMap.npbList.length > 0) {
      offerMap.npbList.forEach(o => npbGroupOffersA.push({ label: o.label, value: { type: "npb_offer", offer: o } }));
    } else if (offerMap.npb) {
      npbGroupOffersA.push({ label: offerMap.npb.label, value: "npb" });
    }
    if (offerMap.npbDraft) npbGroupOffersA.push({ label: offerMap.npbDraft.label, value: "npb_draft" });
    if (npbGroupOffersA.length > 0) {
      const npbSalListA = Array.isArray(offerMap.npbList) && offerMap.npbList.length > 0
        ? offerMap.npbList.map(o => o.salary || 0)
        : (offerMap.npb ? [offerMap.npb.salary || 0] : (offerMap.npbDraft ? [offerMap.npbDraft.salary || 0] : []));
      const topNpbSalA = npbSalListA.length > 0 ? Math.max(...npbSalListA) : 0;
      const topNpbSalTxtA = topNpbSalA > 0 ? `｜最高: 年俸${formatMoney(topNpbSalA)}円` : "";
      asianBoardGroups.push({
        id: "NPB",
        summaryLabel: `🇯🇵 NPBオファー（${npbGroupOffersA.length}件${topNpbSalTxtA}）`,
        detailTitle: "🇯🇵 NPB 獲得オファー",
        detailText: "NPB球団からのオファーを確認できます。",
        offers: npbGroupOffersA
      });
    }
    const activeMlbPrev = (exercisedCpblPosting && mlbPrevCpblPost && mlbPrevCpblPost.offerCount > 0 && Array.isArray(mlbPrevCpblPost.offerChoices) && mlbPrevCpblPost.offerChoices.length > 0)
      ? mlbPrevCpblPost
      : mlbPrevAsian;
    if (activeMlbPrev && activeMlbPrev.offerCount > 0 && Array.isArray(activeMlbPrev.offerChoices) && activeMlbPrev.offerChoices.length > 0) {
      const mlbOffersListA = Array.isArray(activeMlbPrev.offers) ? activeMlbPrev.offers : [];
      const topMlbSalA = mlbOffersListA.length > 0 ? Math.max(...mlbOffersListA.map(o => o.annualSalary || 0)) : 0;
      const mlbOfferCntA = mlbOffersListA.length > 0 ? mlbOffersListA.length : activeMlbPrev.offerChoices.length;
      const topMlbSalTxtA = topMlbSalA > 0 ? `｜最高: 年俸${formatMoney(topMlbSalA)}円` : "";
      asianBoardGroups.push({
        id: "MLB",
        summaryLabel: `🗽 MLBオファー（${mlbOfferCntA}球団${topMlbSalTxtA}）`,
        detailTitle: activeMlbPrev.modalTitle || "🗽 MLB球団オファー一覧",
        detailText: `${activeMlbPrev.offerIntro || "MLB球団から獲得オファーが届いています。"}\n国内・NPB・残留と比較したい場合は統合ボードへ戻れます。`,
        offers: activeMlbPrev.offerChoices.map(c => ({
          label: c.label,
          value: { type: "mlb_preview_pick", mlbOffer: c.value }
        }))
      });
    } else if (offerMap.mlb) {
      asianBoardGroups.push({
        id: "MLB",
        offers: [{ label: offerMap.mlb.label, value: "mlb" }]
      });
    }
    if (offerMap.stepKbo) {
      asianBoardGroups.push({
        id: "STEP_KBO",
        offers: [{
          label: offerMap.stepKbo.label,
          value: { type: "stepKbo", ...offerMap.stepKbo }
        }]
      });
    }

    if (exercisedCpblPosting && asianBoardGroups.length === 0) {
      player.cpblPostingCooldownYear = (player.calendarYear || 2026) + 1;
      await showAlertModal(
        "📭 【CPBL 旅外ポスティング不成立】獲得オファーなし",
        `旅外球員資格を行使しましたが、MLB・NPB・KBO球団からの獲得オファーが届かず移籍は不成立となりました。\n${curTeamName}へ残留します（翌年は再申請不可）。`,
        `${curTeamName}へ残留する`,
        { policyKey: "fa_posting_offers", forceShow: true }
      );
      eventLog += `<span style="color:#b45309; font-weight:bold;">📭 【CPBL 旅外不成立】 海外球団からの獲得オファーはなく${curTeamName}へ残留します（翌年は旅外再申請不可）。</span><br>`;
    }

    if (exercisedKboPosting && asianBoardGroups.length === 0) {
      player.kboPostingCooldownYear = (player.calendarYear || 2026) + 1;
      await showAlertModal(
        "📭 【KBO ポスティング不成立】獲得オファーなし",
        `ポスティング公示を行いましたが、MLB・NPB球団からの獲得オファーが届かず移籍は不成立となりました。\n規約により${curTeamName}へ残留します（翌年はポスティング再申請不可）。`,
        `${curTeamName}へ残留する`,
        { policyKey: "fa_posting_offers", forceShow: true }
      );
      eventLog += `<span style="color:#b45309; font-size:12.5px;">📋 【KBO ポスティング不成立・残留】 MLB・NPBから獲得オファーが届かず${curTeamName}へ残留します（規約により翌年は再ポスティング不可）。</span><br>`;
      return { log: eventLog, transferred: false, movedTeam: false, mlbStayYears: 0 };
    }

    if (asianBoardGroups.length > 0 || declaredAsianFa) {
      const asianBoardTop = [];
      if (isKboMilitaryBlocked) {
        asianBoardTop.push({ label: "🔒 海外挑戦（兵役未了のため不可：アジア大会金メダル等で特例獲得、または兵役満了が必要）", value: "stay" });
      }
      const stayEstAsian = (typeof calculateNPBContractRenewal === "function" && lastSeasonStats)
        ? calculateNPBContractRenewal(player, lastSeasonStats, lastTitles || [])
        : null;
      if (declaredAsianFa && (player.age || 25) <= 38) {
        const baseStayA = stayEstAsian ? (stayEstAsian.newSalary || player.salary || 2000) : (player.salary || 2000);
        const sameListA = Array.isArray(offerMap.sameLeagueList) ? offerMap.sameLeagueList : [];
        const topMarketA = sameListA.length > 0 ? Math.max(...sameListA.map(o => o.salary || 0)) : 0;
        const topMarketYrsA = sameListA.length > 0 ? Math.max(...sameListA.map(o => o.years || 1)) : 2;
        let stayYrsA = isKBO
          ? (avgStatA >= 72 ? 5 : (avgStatA >= 64 ? 4 : (goodPerfA ? 3 : 2)))
          : (avgStatA >= 68 ? 6 : (avgStatA >= 60 ? 4 : (goodPerfA ? 3 : 2)));
        if ((player.age || 25) >= 38) stayYrsA = 1;
        else if ((player.age || 25) >= 35) stayYrsA = Math.min(2, stayYrsA);
        stayYrsA = Math.max(stayYrsA, stayEstAsian?.multiYearOffer?.years || 1, Math.min(topMarketYrsA, 6));
        const anchorStayA = Math.max(baseStayA * 1.12, topMarketA * 0.96, stayEstAsian?.multiYearOffer?.annualSalary || 0);
        const capStayA = isKBO ? 30000 : 7500;
        const staySalA = Math.max(2000, Math.min(capStayA, Math.round(anchorStayA / 100) * 100));
        if (stayYrsA >= 2) {
          const curDispStayA = typeof formatOfferTeamName === "function" ? formatOfferTeamName(player.teamKey, leagueLabel, curTeamName) : curTeamName;
          asianBoardTop.push({
            label: `🛡️ 【現球団 引き留め複数年】 ${curDispStayA}（${stayYrsA}年 年俸${formatMoney(staySalA)}円 / 総額${formatMoney(staySalA * stayYrsA)}円）`,
            value: { type: "asian_fa_stay", teamKey: player.teamKey, teamName: curTeamName, leagueMode: leagueLabel, salary: staySalA, years: stayYrsA }
          });
        }
      }
      const stayCondAsian = stayEstAsian
        ? `（見込: 年俸${formatMoney(stayEstAsian.newSalary)}円${stayEstAsian.multiYearOffer ? ` / ${stayEstAsian.multiYearOffer.years}年契約可` : "・単年"}）`
        : `（現年俸${formatMoney(player.salary || 1000)}円）`;
      asianBoardTop.push({ label: `🤝 ${curTeamName}に残留して契約更改に臨む${stayCondAsian}`, value: "stay" });

      const asianBoardTitle = exercisedCpblPosting
        ? "✈️ 【統合オファーボード】CPBL旅外ポスティング（MLB・NPB・KBO）"
        : (exercisedKboPosting
          ? "✈️ 【統合オファーボード】KBOポスティング（MLB・NPB）"
          : (declaredAsianFa
            ? `🔥 【統合オファーボード】${leagueLabel} FA宣言・国内外オファー比較`
            : `🌏 【統合オファーボード】${leagueLabel} オフ移籍市場`));
      const picked = await openUnifiedOfferBoard({
        title: asianBoardTitle,
        text: `${leagueLabel}【${curTeamName}】での活躍が国内外の球団から評価されました。\n国内オファー・海外オファー・現球団残留を並列比較して進路を選択してください。`,
        directActionsTop: asianBoardTop,
        groups: asianBoardGroups
      });

      if ((!picked || picked === "stay") && exercisedKboPosting) {
        player.kboPostingCooldownYear = (player.calendarYear || 2026) + 1;
        eventLog += `<span style="color:#b45309; font-size:12.5px;">📋 【KBO ポスティング見送り・残留】 ポスティングによる海外移籍を見送り${curTeamName}へ残留します（規約により翌年は再ポスティング不可）。</span><br>`;
      }
      if ((!picked || picked === "stay") && exercisedCpblPosting) {
        player.cpblPostingCooldownYear = (player.calendarYear || 2026) + 1;
        eventLog += `<span style="color:#b45309; font-size:12.5px;">📋 【CPBL 旅外見送り・残留】 旅外球員資格による海外移籍を見送り${curTeamName}へ残留します（翌年は再申請不可）。</span><br>`;
      }

      if (picked && typeof picked === "object" && picked.type === "asian_fa_stay") {
        player.salary = picked.salary;
        player.contractYearsLeft = picked.years > 1 ? picked.years : 0;
        player.contractAnnualSalary = picked.years > 1 ? picked.salary : 0;
        player.isMultiYearContract = picked.years >= 2;
        player.managerTrust = Math.min(100, (player.managerTrust || 55) + 5);
        recordCareerHighlight(`🛡️ ${leagueLabel} FA宣言の末、${curTeamName}の引き留め複数年オファー（${picked.years}年 年俸${formatMoney(picked.salary)}円 / 総額${formatMoney(picked.salary * picked.years)}円）で残留合意。`);
        eventLog += `<span style="color:#2b6cb0; font-weight:bold;">🛡️ 【${leagueLabel} FA残留】 ${curTeamName}の引き留め複数年オファー（${picked.years}年 年俸${formatMoney(picked.salary)}円 / 総額${formatMoney(picked.salary * picked.years)}円）を受け入れて残留しました！</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: false, mlbStayYears: 0 };
      } else if (picked && typeof picked === "object" && picked.type === "mlb_preview_pick" && picked.mlbOffer) {
        const mlbRouteForPrev = exercisedCpblPosting
          ? "CPBL 旅外ポスティング"
          : (exercisedKboPosting ? "KBOポスティング" : `${leagueLabel} FA→MLB`);
        const resMlbPrev = await startMLBChallenge(mlbRouteForPrev, lastSeasonStats, lastTitles || [], { prebuiltChosen: picked.mlbOffer });
        if (resMlbPrev && resMlbPrev.moved) {
          eventLog += resMlbPrev.log || "";
          return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
        }
      } else if (picked === "npb_draft" && offerMap.npbDraft) {
        const d = offerMap.npbDraft;
        clearForeignLeagueTransientState("NPB");
        player.leagueMode = "NPB";
        player.hasPlayedNPB = true;
        player.teamKey = d.teamKey;
        player.hasEnteredNPBDraft = true;
        player.draftRank = d.rank;
        if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = d.rank;
        if (d.isIkusei || d.rank === "IKUSEI") player.wasDraftedIkusei = true;
        player.isIkusei = d.isIkusei;
        player.ikuseiYears = d.isIkusei ? 1 : 0;
        player.ikuseiType = d.isIkusei ? "DRAFT" : "NONE";
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: d.teamKey,
          leagueMode: "NPB",
          isIkusei: Boolean(d.isIkusei),
          draftRank: d.isIkusei ? null : d.rank,
          isForeign: typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB")
        });
        player.previousUniformNumber = null;
        player.salary = d.salary;
        if ((d.signingBonus || 0) > 0) {
          player.funds = getFunds() + d.signingBonus;
          player.totalSalary = (player.totalSalary || 0) + d.signingBonus;
        }
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.hasDomesticFA = false;
        player.faTotalDays = 0;
        player.faRequirementDays = 1015;
        player.managerTrust = d.isIkusei ? 35 : (d.rank <= 3 ? 56 : 46);
        player.rivalRating = generateRivalRating(false);
        recordPlayerTeamMove(false, true);
        const bonusTxtNpbD = (d.signingBonus || 0) > 0 ? `・${d.isIkusei ? "支度金" : "契約金"}${formatMoney(d.signingBonus)}円` : "";
        recordCareerHighlight(`🎊 ${leagueLabel}での活躍が認められ、${d.teamName}からNPB${d.rankLabel}を受けて日本球界入り！（年俸${formatMoney(d.salary)}円${bonusTxtNpbD}）`);
        eventLog += `<span style="color: #2f855a; font-weight: bold;">🎊 【NPB逆輸入ドラフト入団】 ${d.teamName}からの${d.rankLabel}を受諾し、日本球界へ挑戦します！（年俸${formatMoney(d.salary)}円${bonusTxtNpbD}）</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
      } else if ((picked && typeof picked === "object" && picked.type === "npb_offer" && picked.offer) || (picked === "npb" && offerMap.npb)) {
        const o = (picked && typeof picked === "object" && picked.type === "npb_offer") ? picked.offer : offerMap.npb;
        clearForeignLeagueTransientState("NPB");
        player.leagueMode = "NPB";
        player.hasPlayedNPB = true;
        player.teamKey = o.teamKey;
        if (o.asForeign) player.npbJoinedAsForeign = true;
        if (o.isIkusei) {
          ensureIkuseiState(player);
          player.isIkusei = true;
          player.ikuseiYears = 1;
          player.ikuseiType = "TRANSFER";
          player.previousUniformNumber = null;
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: o.teamKey,
            leagueMode: "NPB",
            isIkusei: true,
            isForeign: Boolean(o.asForeign) || (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB"))
          });
          player.managerTrust = 42;
        } else {
          player.isIkusei = false;
          player.ikuseiType = "NONE";
          if (player.draftRank === "IKUSEI") {
            if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = "IKUSEI";
            player.wasDraftedIkusei = true;
            player.draftRank = null;
          }
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: o.teamKey,
            leagueMode: "NPB",
            isIkusei: false,
            isForeign: Boolean(o.asForeign) || (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB"))
          });
          player.managerTrust = 58;
        }
        player.salary = o.salary;
        player.contractYearsLeft = o.years > 1 ? o.years : 0;
        player.contractAnnualSalary = o.years > 1 ? o.salary : 0;
        player.isMultiYearContract = o.years > 1;
        player.rivalRating = o.rivalRating || generateRivalRating(false);
        recordPlayerTeamMove(false, true);
        const npbMoveLabel = o.isIkusei ? "育成契約" : "移籍";
        const yrsLogA = (o.years || 1) === 1 ? "単年" : `${o.years}年`;
        recordCareerHighlight(`🇯🇵 ${leagueLabel}（${curTeamName}）からNPB ${o.teamName}へ${npbMoveLabel}（${yrsLogA} 年俸${formatMoney(o.salary)}円）。`);
        eventLog += `<span style="color: #2f855a; font-weight: bold;">🇯🇵 【NPB${o.isIkusei ? "育成入団" : "移籍決定"}】 ${leagueLabel}から${o.teamName}への${npbMoveLabel}が決定しました！（${yrsLogA} 年俸${formatMoney(o.salary)}円）</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
      } else if (picked === "mlb" && offerMap.mlb) {
        const o = offerMap.mlb;
        const tm = o.terms || null;
        const mlbRouteForApply = o.routeLabel || ((!isForeignCurAsian && isKBO) ? "KBOポスティング" : "MLB逆輸入");
        const chosenMlbObj = {
          teamKey: o.teamKey,
          rivalRating: generateRivalRating(true),
          ...(tm || {
            years: 1,
            annualSalary: o.salary,
            majorSalary: o.salary,
            minorSalary: Math.max(1600, Math.round(o.salary * 0.25)),
            contractType: o.isMajorGuarantee ? "MAJOR_GUARANTEED" : "SPLIT_CONTRACT",
            startStatus: o.isMajorGuarantee ? "MAJOR" : "MINORS",
            offeredMinorLevel: "3A"
          })
        };
        const resMlbAsian = await startMLBChallenge(mlbRouteForApply, lastSeasonStats, lastTitles || [], { prebuiltChosen: chosenMlbObj });
        if (resMlbAsian && resMlbAsian.moved) {
          eventLog += resMlbAsian.log || "";
          return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
        }
      } else if ((picked === "stepKbo" || (picked && typeof picked === "object" && picked.type === "stepKbo")) && offerMap.stepKbo) {
        const o = (picked && typeof picked === "object" && picked.teamKey) ? picked : offerMap.stepKbo;
        clearForeignLeagueTransientState("KBO");
        player.leagueMode = "KBO";
        player.hasPlayedKBO = true;
        player.teamKey = o.teamKey;
        const isForeignStepKbo = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO");
        const resolvedStepKboSlot = o.kboSlotType !== undefined
          ? o.kboSlotType
          : (!isForeignStepKbo ? null : ((hcCurAsian === "JP" || hcCurAsian === "TW") ? "ASIA_QUARTER" : "FOREIGN"));
        player.kboSlotType = resolvedStepKboSlot;
        player.salary = !isForeignStepKbo
          ? o.salary
          : (resolvedStepKboSlot === "ASIA_QUARTER" ? Math.min(3000, o.salary) : Math.min(15000, o.salary));
        player.kboYearsCount = 1;
        player.hasDomesticFA = false;
        delete player.cpblFaReacquireYears;
        delete player.cpblFaNextEligibleYear;
        player.kboSubForeignCheckedThisYear = false;
        player.contractYearsLeft = 0;
        player.managerTrust = 55;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: o.teamKey,
          leagueMode: "KBO",
          isIkusei: false,
          isForeign: isForeignStepKbo
        });
        player.rivalRating = typeof o.rivalRating === "number" ? o.rivalRating : generateRivalRating(false);
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`🇰🇷 CPBL（${curTeamName}）での活躍により、KBO ${o.teamName}へステップアップ移籍！`);
        eventLog += `<span style="color: #0f766e; font-weight: bold;">🇰🇷 【KBOステップアップ移籍】 ${o.teamName}へ移籍が決定しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
      } else if (
        ((typeof picked === "string" && picked.startsWith("sameLeague_")) || (picked && typeof picked === "object" && picked.type === "same_league"))
        && Array.isArray(offerMap.sameLeagueList)
      ) {
        const idxS = (picked && typeof picked === "object")
          ? (typeof picked.index === "number" ? picked.index : 0)
          : (parseInt(picked.replace("sameLeague_", ""), 10) || 0);
        const o = (picked && typeof picked === "object" && picked.teamKey)
          ? picked
          : offerMap.sameLeagueList[idxS];
        if (!o) return { log: eventLog, transferred: false, movedTeam: false, mlbStayYears: 0 };
        const offerYrsS = o.years || 1;
        player.teamKey = o.teamKey;
        player.salary = o.salary;
        player.contractYearsLeft = offerYrsS > 1 ? offerYrsS : 0;
        player.contractAnnualSalary = offerYrsS > 1 ? o.salary : 0;
        player.isMultiYearContract = offerYrsS >= 2;
        player.managerTrust = 55;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: o.teamKey,
          leagueMode: player.leagueMode,
          isIkusei: Boolean(player.isIkusei)
        });
        player.rivalRating = typeof o.rivalRating === "number" ? o.rivalRating : generateRivalRating(false);
        recordPlayerTeamMove(false, true);
        if (declaredAsianFa || offerYrsS >= 3 || (o.salary || 0) >= 5000) {
          player._offseasonMajorFaMove = { year: (player.calendarYear || 2026) + 1, tier: "MAJOR", league: player.leagueMode };
          markFaJoinedCurrentTeam(player);
        }
        if (typeof queuePreseasonReportItem === "function") {
          queuePreseasonReportItem({
            section: "team",
            icon: "🔄",
            tone: "special",
            title: `${leagueLabel}移籍：${o.teamName}へ加入`,
            text: `${curTeamName}から${o.teamName}へ移籍（${offerYrsS === 1 ? "単年" : `${offerYrsS}年`} 年俸${formatMoney(o.salary)}円）。`
          });
        }
        const yrTxtS = offerYrsS === 1 ? "単年" : `${offerYrsS}年`;
        const totalTxtS = offerYrsS >= 2 ? `（総額${formatMoney(o.salary * offerYrsS)}円）` : "";
        const megaBadgeS = o.is100NT ? ` ✨【10年破億（1億台湾ドル超）クラス超大型契約！】` : "";
        recordCareerHighlight(`🔄 ${leagueLabel}オフ移籍で${curTeamName}から${o.teamName}へ移籍（${yrTxtS} 年俸${formatMoney(o.salary)}円${totalTxtS}）。${o.is100NT ? " 1億台湾ドル超の超大型契約を締結！" : ""}`);
        eventLog += `<span style="color: #0f766e; font-weight: bold;">🔄 【${leagueLabel}内移籍】 ${o.teamName}へ移籍が決定しました！（${yrTxtS} 年俸${formatMoney(o.salary)}円${totalTxtS}${megaBadgeS}）</span><br>`;
        return { log: eventLog, transferred: true, movedTeam: true, mlbStayYears: 0 };
      }
    }
    return { log: eventLog, transferred: false, movedTeam: false, mlbStayYears: 0 };
  }

  // NPB: シーズン終了時に1軍登板数・出場数に応じた最低一軍登録日数（移動日・ローテ待機日込み、上限145日）を補正
  applyNpbSeasonEndMinRegDays(lastSeasonStats);

  // NPB外国人選手（日本人枠未取得）の毎年自由契約（11月末・保留者名簿外／単年契約満了）ルール
  const isForeignInNpbNow = player.leagueMode === "NPB"
    && !player.isIkusei
    && !player.hasNpbDomesticForeignExempt
    && (typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "NPB") : player.nationality === "USA");
  let handledForeignFaStay = false;
  if (isForeignInNpbNow && player.contractYearsLeft === 0) {
    const fRes = await runNpbForeignFreeAgentOffseason({
      isReleased: false,
      lastSeasonStats,
      lastTitles
    });
    if (fRes.action === "retired" || fRes.action === "moved" || fRes.signed) {
      return { log: fRes.log, transferred: true, movedTeam: fRes.action === "moved", mlbStayYears: 0 };
    }
    handledForeignFaStay = true;
  }

  // NPB: FA権 / ポスティング判定（時代エンジンの制度解禁年を反映）
  const _eraInstOff = typeof getEraInstitutionalRules === "function" ? getEraInstitutionalRules(player) : null;
  const _eraHasFA = !_eraInstOff || _eraInstOff.hasFA;
  const _eraHasPosting = !_eraInstOff || _eraInstOff.hasPosting;
  if (_eraHasFA && player.faTotalDays >= player.faRequirementDays) {
    player.hasDomesticFA = true;
  } else if (!_eraHasFA) {
    player.hasDomesticFA = false;
  }
  const ovReqDays = player.faRequirementDays === 580 ? 580 : 1305;
  const hasOverseasRights = _eraHasFA && (getOverseasFaDays() >= ovReqDays || Boolean(player.hasNpbDomesticForeignExempt));

  // 国内FAと重複してもポスティング要望・容認を先に判定する（見送った場合はそのまま国内FA判定へ進む）
  const isForeignForPosting = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "NPB") : false;
  const forcedSummaryPostingGo = _eraHasPosting && player._postingChoiceFromSummary === "go" && player.leagueMode === "NPB" && !player.isRetired;
  const postEval = (_eraHasPosting && ((!handledForeignFaStay && !isForeignForPosting && !hasOverseasRights && player.contractYearsLeft === 0) || forcedSummaryPostingGo))
    ? evaluateNpbOffseasonPostingState(lastSeasonStats, lastTitles, { isSummaryStage: false })
    : { approved: false };
  if (forcedSummaryPostingGo && !postEval.approved) {
    postEval.approved = true;
  }
  if (postEval.approved) {
    const under25Notice = postEval.isUnder25Or6Rule
      ? "\n（※あなたは25歳未満またはプロ実働6年未満のため、MLBのインターナショナル・ボーナスプール規定によりマイナー契約からのスタートになります）"
      : "";
    let goPosting = false;
    if (player._postingChoiceFromSummary === "go") {
      goPosting = true;
    } else if (player._postingChoiceFromSummary === "skip") {
      goPosting = false;
    } else {
      const _eraPostMod = typeof getEraPostingRules === "function" ? getEraPostingRules(player) : null;
      const _eraPostModNote = (_eraPostMod && _eraPostMod.detail) ? `\n\n📜 ${_eraPostMod.label}\n${_eraPostMod.detail}` : "";
      goPosting = await showConfirmModal(
        "🗽 ポスティング挑戦の容認",
        (postEval.approvedByPetition
          ? "球団フロントが事前の約束通りポスティングによるMLB挑戦を正式に容認しました！\n海を渡り、メジャーリーグの球団からオファーを受けますか？"
          : "今季の活躍を受け、球団がポスティングシステムによるメジャー挑戦を容認しました！\n海を渡ってMLB球団のオファーを聞きますか？") + _eraPostModNote + under25Notice,
        "✈️ ポスティングでMLBオファーを聞く",
        "🇯🇵 まだ日本球界で記録を追い続ける"
      );
    }
    delete player._postingChoiceFromSummary;
    if (goPosting) {
      const postRenewalPreview = calculateNPBContractRenewal(player, lastSeasonStats, lastTitles || []);
      const postPreviewLabel = `単年 年俸${formatMoney(postRenewalPreview.newSalary)}円（通常契約更改見込み）`;
      const res = await startMLBChallenge("ポスティング", lastSeasonStats, lastTitles, { stayPreviewLabel: postPreviewLabel });
      if (res.moved) {
        eventLog += res.log;
        transferred = true;
        movedTeam = true;
        return { log: eventLog, transferred, movedTeam, mlbStayYears };
      }
      eventLog += `<span style="color:#475569; font-size:12.5px;">📋 【ポスティング不成立】 交渉不調・オファー見送りとなったため、元のNPB球団へ自動残留し通常の契約更改へ進みます。</span><br>`;
    }
  }
  delete player._postingChoiceFromSummary;

  const _eraFaOff = typeof getEraFaRules === "function" ? getEraFaRules(player) : null;
  if (_eraFaOff && _eraFaOff.hasFA && _eraFaOff.isUnifiedFaEra && player.leagueMode === "NPB") {
    const curFaDaysOff = player.faTotalDays || 0;
    player.hasDomesticFA = curFaDaysOff >= _eraFaOff.domesticReqDays;
  }
  if ((!_eraFaOff || _eraFaOff.hasFA) && !handledForeignFaStay && !isForeignForPosting && (player.hasDomesticFA || hasOverseasRights) && player.contractYearsLeft === 0) {
    const hasRecentTitles = Array.isArray(lastTitles) && lastTitles.length > 0;
    let hasMlbInterest = false;
    if (player.isPitcher) {
      const lastIpOuts = lastSeasonStats ? (lastSeasonStats.ipOuts || 0) : 0;
      const lastG = lastSeasonStats ? (lastSeasonStats.g || 0) : 0;
      const lastEra = lastSeasonStats ? parseFloat(calcPitcherRates(lastSeasonStats).era) : 99;
      hasMlbInterest = (lastIpOuts >= 240 && !isNaN(lastEra) && lastEra <= 2.90) ||
        (lastG >= 45 && !isNaN(lastEra) && lastEra <= 2.50) ||
        ((lastIpOuts >= 150 || lastG >= 35) && (hasRecentTitles || (player.career1.w || 0) >= 80 || (player.career1.sv || 0) >= 120));
    } else {
      const lastOps = lastSeasonStats ? (parseFloat(calcRates(lastSeasonStats).ops) || 0) : 0;
      const lastPa = lastSeasonStats
        ? ((lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0))
        : 0;
      const normPosMi = resolveEvalPosKey(player);
      const hasGgMi = hasRecentTitles && lastTitles.some(t => t && t.name && (t.name.startsWith("GG") || t.name.startsWith("金手套") || t.name.startsWith("盗塁王")));
      const isDefSpdMlbInt = lastPa >= 300 && lastOps >= 0.750
        && ((["C", "SS", "CF"].includes(normPosMi) && ((lastSeasonStats.uzr || 0) >= 8.0 || (player.stats.defense || 0) >= 76))
          || (lastSeasonStats.sb || 0) >= 30 || hasGgMi);
      hasMlbInterest = isDefSpdMlbInt || lastPa >= 300 && (
        lastOps >= 0.780 ||
        hasRecentTitles ||
        player.career1.h >= 1000 ||
        player.career1.hr >= 100
      );
    }
    const canOverseasFA = hasOverseasRights && hasMlbInterest;
    if (player.hasDomesticFA || hasOverseasRights) {
      const faRankInfo = getPlayerFARankInfo(player);
      const pRankInfo = getPlayerRankInfo(player);

      // 国内FAオファー球団数の予測・決定（年齢よりも直近シーズンの成績を強く反映）
      const s = player.stats;
      const keys = getStatKeys(player.isPitcher);
      const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;

      let faInterest = 1.0 + (avgStat - 56) / 12;
      let perfInterest = 0;
      if (lastSeasonStats) {
        if (player.isPitcher) {
          const lpr = calcPitcherRates(lastSeasonStats);
          const lEra = parseFloat(lpr.era);
          const lIpOuts = lastSeasonStats.ipOuts || 0;
          const lG = lastSeasonStats.g || 0;
          if (lIpOuts < 75 && lG < 20) {
            perfInterest -= 1.8;
          } else {
            if (lIpOuts >= 429 || lG >= 45) perfInterest += 0.6;
            else if (lIpOuts >= 270 || lG >= 32) perfInterest += 0.3;

            if (!isNaN(lEra)) {
              if (lEra <= 2.20) perfInterest += 1.2;
              else if (lEra <= 2.80) perfInterest += 0.8;
              else if (lEra <= 3.30) perfInterest += 0.4;
              else if (lEra <= 3.80) perfInterest += 0.1;
              else if (lEra > 4.50) perfInterest -= 1.2;
            }
            if ((lastSeasonStats.w || 0) >= 12 || (lastSeasonStats.sv || 0) >= 30 || (lastSeasonStats.hld || 0) >= 28) {
              perfInterest += 0.5;
            }
          }
        } else {
          const lOps = parseFloat(calcRates(lastSeasonStats).ops) || 0;
          const lPa = lastSeasonStats.pa || ((lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0));
          const lG = lastSeasonStats.g || 0;
          if (lPa < 180 && lG < 60) {
            perfInterest -= 1.8;
          } else {
            if (lPa >= 443) perfInterest += 0.6;
            else if (lPa >= 280 || lG >= 95) perfInterest += 0.3;

            if (lOps >= 0.900) perfInterest += 1.3;
            else if (lOps >= 0.820) perfInterest += 0.9;
            else if (lOps >= 0.750) perfInterest += 0.5;
            else if (lOps >= 0.700) perfInterest += 0.2;
            else if (lOps < 0.630) perfInterest -= 1.2;

            if ((lastSeasonStats.hr || 0) >= 25 || (lastSeasonStats.sb || 0) >= 28) {
              perfInterest += 0.4;
            }
            const normPosFa = resolveEvalPosKey(player);
            const uzrFa = lastSeasonStats.uzr || 0;
            if (uzrFa >= 10.0) perfInterest += 0.7;
            else if (uzrFa >= 6.0 || (["C", "SS", "CF"].includes(normPosFa) && uzrFa >= 4.0)) perfInterest += 0.4;
            if (typeof getSubPositions === "function" && getSubPositions(player).length >= 2) perfInterest += 0.25;
          }
        }
      }
      faInterest += perfInterest;
      if (hasRecentTitles) faInterest += 0.9;
      if (player.fanSupport >= 85) faInterest += 0.3;

      // 年齢によるマイナスは控えめにし、好成績を残していればさらに軽減
      const agePenaltyScale = perfInterest >= 1.2 ? 0.4 : 1.0;
      if (player.age >= 39) faInterest -= 0.9 * agePenaltyScale;
      else if (player.age >= 36) faInterest -= 0.45 * agePenaltyScale;

      // 現実のNPB国内FA競合数（通常1〜2球団、大物2〜3球団、超特例のみ4球団）へ調整
      const hasMajorInjuryRiskFa = Boolean(player.hadMajorInjuryForComeback || player._offseasonSurgeryApplied || player.hasSevereInjurySequela);
      if (hasMajorInjuryRiskFa) {
        faInterest -= (player.hasSevereInjurySequela ? 1.0 : 0.55);
      }
      const isSuperstarFA = !hasMajorInjuryRiskFa
        && (pRankInfo.tier === "SS" || (pRankInfo.tier === "S" && hasRecentTitles))
        && perfInterest >= 1.1 && avgStat >= 66 && (player.age || 28) <= 32;
      const isTopClassFA = isSuperstarFA || (!hasMajorInjuryRiskFa && (pRankInfo.tier === "S" || (hasRecentTitles && perfInterest >= 0.9 && avgStat >= 63)));
      let maxOffers = hasMajorInjuryRiskFa ? 2 : (isSuperstarFA ? 4 : (isTopClassFA ? 3 : 2));
      if (faRankInfo.faRank === "C") {
        // 補償不要のCランクは争奪戦になりやすい（山崎福也6球団・石川柊太5球団型）
        const isHotCRank = !hasMajorInjuryRiskFa && perfInterest >= 0.7 && (player.age || 28) <= 32;
        faInterest += isHotCRank ? 0.75 : 0.40;
        maxOffers = Math.max(maxOffers, isHotCRank ? 5 : 4);
      } else if (faRankInfo.faRank === "A") {
        // 35歳以上補償免除や2回目FA半額に該当しない場合はAランク回避ペナルティを強める
        const isCompExemptA = Boolean(faRankInfo.isAge35Exempt);
        if (!isCompExemptA) {
          const aPenBase = (player.calendarYear || 2026) >= 2027 ? 0.25 : 0.45;
          faInterest -= (player.hasUsedDomesticFA ? aPenBase * 0.55 : aPenBase);
        }
      }
      if (isSuperstarFA && faInterest < 2.6) {
        faInterest = Math.max(faInterest, 2.6);
      } else if (isTopClassFA && faInterest < 2.0) {
        faInterest = Math.max(faInterest, 2.0);
      }

      const minEstOffers = Math.max(0, Math.min(maxOffers, Math.floor(faInterest - 0.5)));
      const maxEstOffers = Math.max(minEstOffers, Math.min(maxOffers, Math.ceil(faInterest + 0.5)));
      const preRolledOfferCount = Math.max(
        minEstOffers,
        Math.min(maxEstOffers, Math.round(faInterest + (Math.random() * 1.0 - 0.5)))
      );
      const estOfferText = (maxEstOffers === 0)
        ? "0球団（オファーなしの警戒水域）"
        : (minEstOffers === maxEstOffers
          ? `${minEstOffers}球団前後`
          : `${minEstOffers}〜${maxEstOffers}球団`);

      const npbStayOffer = buildNpbStayOffer(lastSeasonStats, lastTitles);
      const curNpbTeamNameFa = getTeamInfo(player.teamKey).name;
      const faHist = Array.isArray(player.history) ? player.history : [];
      let sameTeamConsecYrs = 0;
      for (let hi = faHist.length - 1; hi >= 0; hi--) {
        const hItem = faHist[hi];
        if (!hItem) continue;
        const hLg = hItem.leagueMode || (hItem.isMLB ? "MLB" : "NPB");
        if (hLg !== "NPB") break;
        const matchTeam = (hItem.teamKey && hItem.teamKey === player.teamKey) || hItem.teamName === curNpbTeamNameFa;
        if (matchTeam) sameTeamConsecYrs++;
        else break;
      }
      const isFranchisePillarForPromise = (sameTeamConsecYrs >= 7 || ((player.proYear || 1) >= 8 && !player.hasPlayedMLB && sameTeamConsecYrs >= 6))
        && ["SS", "S", "A"].includes(pRankInfo.tier)
        && !player.hasFutureCoachPromise;
      if (isFranchisePillarForPromise) {
        npbStayOffer.hasCoachPromise = true;
        npbStayOffer.coachPromiseLabel = "📜 将来の指導者・フロントポスト確約（手形）";
      }
      const applyStayWithPromise = (chosenStayTerms, logPrefixStr) => {
        let stayResLog = applyNpbStayOffer(chosenStayTerms, logPrefixStr);
        if (npbStayOffer.hasCoachPromise && !player.hasFutureCoachPromise) {
          player.hasFutureCoachPromise = true;
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 6);
          player.fanSupport = Math.min(100, (player.fanSupport || 50) + 8);
          recordCareerHighlight(`📜 FA残留に際し、${curNpbTeamNameFa}から「将来の指導者・フロントポスト確約（手形）」を受け取った。`);
          stayResLog += `<span style="color: #b45309; font-weight: bold;">📜 【将来手形確約】 ${curNpbTeamNameFa}から「将来の指導者・フロントポスト」を確約され残留しました！（監督信頼+6・ファン支持+8）</span><br>`;
        }
        return stayResLog;
      };
      const buildDomesticFaOffers = () => {
        const offerCount = preRolledOfferCount;
        if (offerCount <= 0) return [];
        const candidates = Object.keys(teamsData).filter(t => {
          if (String(t) === String(player.teamKey)) return false;
          if (faRankInfo.faRank === "A" || faRankInfo.faRank === "B") {
            const profT = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(t) : { faAggression: 1.0 };
            if ((profT.faAggression ?? 1.0) <= 0.65 && Math.random() >= 0.08) return false;
          }
          return true;
        });
        // 球団ごとの参戦スコアを事前算出してソート（ランダム幅を広げて毎回同じ球団に偏らないように調整）
        const scoredCandidates = candidates.map((tk) => {
          const profT = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(tk) : { faAggression: 1.0, pitchWeight: 1.0, batWeight: 1.0 };
          const budT = getTeamFinanceProfile(teamsData[tk].name).budgetFactor;
          const needT = player.isPitcher ? (profT.pitchWeight <= 1.02 ? 0.36 : 0) : (profT.batWeight <= 1.02 ? 0.36 : 0);
          const rankBiasT = faRankInfo.faRank === "A" ? budT * 0.70 : budT * 0.35;
          const scoreT = rankBiasT + (profT.faAggression * 0.40) + needT + (Math.random() * 1.45);
          return { tk, score: scoreT };
        });
        scoredCandidates.sort((a, b) => b.score - a.score);
        candidates.splice(0, candidates.length, ...scoredCandidates.map((x) => x.tk));
        const faRenewalBase = calculateNPBContractRenewal(player, lastSeasonStats || player.current1, lastTitles || []);
        const built = candidates.slice(0, offerCount).map((teamKey, idx) => {
          const t = teamsData[teamKey];
          const finance = getTeamFinanceProfile(t.name);
          const tProf = typeof getTeamIdentityProfile === "function"
            ? getTeamIdentityProfile(teamKey)
            : { identity: "バランス型", teamStrength: 4, pitchWeight: 1.0, batWeight: 1.0, faAggression: 1.0 };
          const isNeedMatch = player.isPitcher ? (tProf.pitchWeight <= 1.02) : (tProf.batWeight <= 1.02);
          const isRelieverFa = Boolean(player.isPitcher && (player.pitcherRole || "SP") !== "SP");
          const perfLevel = hasRecentTitles ? 3 : (avgStat >= 62 ? 2 : 1);
          // Bランク主力は5年（西川龍馬・甲斐拓也型）、Cランク主力は4年（山崎福也・宗佑磨・石田健大・嶺井型）まで許容
          let rankMaxCap = faRankInfo.faRank === "A"
            ? 5
            : (faRankInfo.faRank === "B"
              ? ((player.age || 28) <= 31 && perfLevel >= 2 ? 5 : 4)
              : ((player.age || 28) <= 31 && perfLevel >= 2 ? 4 : 3));
          const isMegaUltraFa = !isRelieverFa && !hasMajorInjuryRiskFa
            && faRankInfo.faRank === "A" && isSuperstarFA
            && pRankInfo.tier === "SS"
            && (player.age || 28) >= 27 && (player.age || 28) <= 31
            && avgStat >= 70 && (player.totalTitles || 0) >= 3
            && (player.fanSupport || 50) >= 85
            && (finance.budgetFactor || 1.0) >= 1.15;
          if (isMegaUltraFa) {
            // 超目玉FA（SS格・通算3冠以上・OVR70以上・資金力上位球団）のみ6〜7年（近藤健介型）
            rankMaxCap = ((player.age || 28) <= 30 && (player.totalTitles || 0) >= 5) ? 7 : 6;
          }
          if (isRelieverFa) {
            const relMaxFaYrs = (hasRecentTitles && ["SS", "S"].includes(pRankInfo.tier) && (player.age || 28) <= 33) ? 4 : 3;
            rankMaxCap = Math.min(rankMaxCap, relMaxFaYrs);
          }
          if (hasMajorInjuryRiskFa) {
            // 大手術・長期離脱明けは最大2年の証明契約に制限
            rankMaxCap = Math.min(rankMaxCap, 2);
          }
          const styleRoll = Math.random();
          const offerStyle = hasMajorInjuryRiskFa
            ? "SHORT_HIGH"
            : ((idx === 0 && styleRoll < 0.40) || styleRoll < 0.28
              ? "SHORT_HIGH"
              : (styleRoll > 0.65 && player.age <= 34 ? "LONG_STABLE" : "BALANCED"));

          let years = 1;
          let styleSalMult = 1.0;
          let styleTag = "";
          if (offerStyle === "SHORT_HIGH") {
            years = calcOfferContractYears({ age: player.age, avgAbility: avgStat, perfLevel, minYears: 1, maxYears: Math.min(2, rankMaxCap) });
            styleSalMult = hasMajorInjuryRiskFa ? (0.95 + Math.random() * 0.12) : (1.18 + Math.random() * 0.20);
            styleTag = hasMajorInjuryRiskFa ? "🩺証明契約" : "🔥短期高額";
          } else if (offerStyle === "LONG_STABLE") {
            years = calcOfferContractYears({ age: player.age, avgAbility: avgStat, perfLevel, minYears: Math.min(3, rankMaxCap), maxYears: rankMaxCap });
            if (isMegaUltraFa && years < 6 && Math.random() < 0.45) {
              years = (rankMaxCap >= 7 && Math.random() < 0.45) ? 7 : 6;
            }
            styleSalMult = 0.98 + Math.random() * 0.14;
            styleTag = "🛡️長期保証";
          } else {
            years = calcOfferContractYears({ age: player.age, avgAbility: avgStat, perfLevel, minYears: 1, maxYears: Math.min(4, rankMaxCap) });
            styleSalMult = 0.96 + Math.random() * 0.24;
            styleTag = "⚖️標準提示";
          }
          const _eraFaCult = typeof getEraCultureAndContractRules === "function"
            ? getEraCultureAndContractRules(player)
            : null;
          const _eraFaMaxYrs = (_eraFaCult && typeof _eraFaCult.maxMultiYears === "number") ? _eraFaCult.maxMultiYears : 7;
          years = Math.max(1, Math.min(rankMaxCap, _eraFaMaxYrs, years));

          const _eraFaSalScale = typeof getHistoricalSalaryScale === "function"
            ? getHistoricalSalaryScale(player.calendarYear, player)
            : 1.0;
          const needSalMult = isNeedMatch ? 1.07 : 1.0;
          const mult = (0.98 + Math.random() * 0.30) * styleSalMult * needSalMult;
          const isRelieverOnly = player.isPitcher && (player.pitcherRole || "SP") !== "SP";
          const faAge = player.age || 28;
          const faWar = typeof getSeasonTotalWAR === "function"
            ? getSeasonTotalWAR(player, player.calendarYear || null, "NPB", lastSeasonStats || player.current1)
            : 1.5;
          const baseMarketRaw = evaluateSingleSeasonMarketValue(player, lastSeasonStats || player.current1, lastTitles) * finance.budgetFactor * _eraFaSalScale;
          const baseMarket = isRelieverOnly ? baseMarketRaw * 0.52 : baseMarketRaw;
          // 現実のNPB FAではCランク（人的・金銭補償不要）が争奪戦になりやすく高倍率（山崎福也6000万→2.5億、宗佑磨6200万→2億、石井一成4000万→1.33億）
          // 一方、すでに年俸2.2〜3.0億の30歳前後Aランク主力（大山4億+、山川3〜4.5億、甲斐3億+、西3億）は世代トップ級（29歳以下・WAR5+の近藤/浅村/丸/森下級）より抑えめ
          const isCRankFa = faRankInfo.faRank === "C";
          const isGenerationalFaStar = !isRelieverOnly && faAge <= 29 && (faWar >= 5.0 || (avgStat >= 74 && hasRecentTitles && faWar >= 4.2));
          const rankPremium = faRankInfo.faRank === "A" ? (isGenerationalFaStar ? 1.12 : 1.00) : (faRankInfo.faRank === "B" ? 1.00 : 1.08);
          const ageFaPrem = faAge <= 29 ? 1.48 : (faAge <= 31 ? 1.26 : (faAge <= 33 ? 1.18 : (faAge <= 35 ? 1.00 : (faAge === 36 ? 0.86 : (faAge === 37 ? 0.76 : 0.68)))));
          const faPremium = ageFaPrem * rankPremium;
          const cappedStyleMult = Math.min(1.20, styleSalMult);
          const marketJump = Math.round((baseMarket * faPremium * cappedStyleMult * needSalMult * (0.92 + Math.random() * 0.20)) / 100) * 100;
          const _faFloorScaled = Math.max(150, Math.round(1500 * _eraFaSalScale));
          const curSalFa = Math.max(Math.round(420 * _eraFaSalScale), player.salary || Math.round(1000 * _eraFaSalScale));
          const isDecliningVetFa = faAge >= 34 && faWar < 1.5 && !hasRecentTitles;
          const faBaseSal = isDecliningVetFa
            ? Math.max(_faFloorScaled, Math.min(curSalFa * 0.72, faRenewalBase?.newSalary || (curSalFa * 0.65)))
            : Math.max(curSalFa, faRenewalBase?.newSalary || curSalFa);
          const clubBidPower = Math.max(0.94, Math.min(1.24, (finance.budgetFactor || 1.0) * (0.95 + (tProf.faAggression || 1.0) * 0.08)));
          const _highSalAnchor = Math.round(22000 * _eraFaSalScale);
          const salBasedCap = isRelieverOnly
            ? 1.24
            : (isCRankFa ? 1.85 : (isGenerationalFaStar ? 1.62 : (curSalFa >= _highSalAnchor && faAge >= 30 ? 1.28 : 1.48)));
          const salBased = faBaseSal * Math.min(salBasedCap, mult * clubBidPower);
          const isRelStarFa = isRelieverOnly && (hasRecentTitles || ["SS", "S"].includes(pRankInfo.tier));
          const faCeilingRaw = isRelieverOnly ? (isRelStarFa ? 30000 : 25000) : (isGenerationalFaStar ? 60000 : 50000);
          const faCeiling = Math.max(_faFloorScaled, Math.round(faCeilingRaw * _eraFaSalScale));
          const marketWeight = (isCRankFa || isDecliningVetFa) ? 0.62 : 0.45;
          const _faStep = _eraFaSalScale < 0.30 ? 10 : (_eraFaSalScale < 0.65 ? 50 : 100);
          let rawFaSal = Math.max(_faFloorScaled, Math.round(((salBased * (1 - marketWeight) + marketJump * marketWeight)) / _faStep) * _faStep);
          let maxFaJumpMult = faAge >= 38
            ? 1.28
            : (faAge >= 35
              ? 1.50
              : (faAge >= 33
                ? (isCRankFa ? 2.10 : 1.65)
                : (isCRankFa
                  ? (curSalFa < 5000 ? 3.70 : 3.40)
                  : (isGenerationalFaStar
                    ? 2.45
                    : (curSalFa >= 22000 && faAge >= 30 ? 1.58 : (curSalFa < 5000 ? 2.75 : 2.25))))));
          if (faWar < 0.5 && !hasRecentTitles) maxFaJumpMult = Math.min(maxFaJumpMult, 1.18);
          else if (faWar < 1.0 && !hasRecentTitles && faAge >= 33) maxFaJumpMult = Math.min(maxFaJumpMult, 1.32);
          else if (faWar < 1.2 && faAge >= 33) maxFaJumpMult = Math.min(maxFaJumpMult, 1.45);
          else if (faWar < 3.0 && !hasRecentTitles && faAge >= 33) maxFaJumpMult = Math.min(maxFaJumpMult, 1.58);
          const jumpAnchorSal = (curSalFa >= 22000 && faAge >= 30 && !isGenerationalFaStar)
            ? curSalFa
            : ((faWar >= 1.2 || hasRecentTitles) ? faBaseSal : curSalFa);
          rawFaSal = Math.min(rawFaSal, Math.round((jumpAnchorSal * maxFaJumpMult) / 100) * 100);
          // 複数年FAオファー時は過膨張を防ぎつつ控えめな上乗せ（短期高額は単年AAVで上回るように調整）
          let effectiveFaCeiling = faCeiling;
          if (offerStyle === "SHORT_HIGH" && !hasMajorInjuryRiskFa) {
            effectiveFaCeiling = Math.round((faCeiling * 1.25) / 100) * 100;
            rawFaSal = Math.round((rawFaSal * (years === 1 ? 1.22 : 1.18)) / 100) * 100;
          } else if (years >= 2) {
            const faMultiRankBonus = faRankInfo.faRank === "A" ? (isGenerationalFaStar ? 0.08 : 0.02) : (faRankInfo.faRank === "B" ? 0.03 : 0.04);
            const faMultiMult = hasMajorInjuryRiskFa
              ? 1.04
              : ((years >= 5 ? 1.18 : (years === 4 ? 1.13 : (years === 3 ? 1.09 : 1.05))) + faMultiRankBonus);
            const faMultiCapRatio = years >= 4 ? 1.20 : (years === 3 ? 1.15 : 1.10);
            effectiveFaCeiling = Math.round((faCeiling * faMultiCapRatio) / 100) * 100;
            rawFaSal = Math.round((rawFaSal * faMultiMult) / 100) * 100;
          }
          // 複数年倍率適用後の30歳以上高年俸主力 & 33歳以上FAハードキャップ
          if (isDecliningVetFa && curSalFa >= 15000) {
            const lowWarVetDiscount = faWar < 0.8
              ? (faAge >= 37 ? 0.35 : (faAge >= 35 ? 0.42 : 0.52))
              : (faAge >= 37 ? 0.42 : (faAge >= 35 ? 0.50 : 0.62));
            rawFaSal = Math.min(rawFaSal, Math.round((curSalFa * lowWarVetDiscount) / 100) * 100);
          }
          if (faAge >= 35) {
            if (curSalFa >= 25000 && faWar < 4.5) {
              const vetSalDiscount = faAge >= 38 ? 0.58 : (faAge === 37 ? 0.65 : (faAge === 36 ? 0.75 : 0.88));
              rawFaSal = Math.min(rawFaSal, Math.round((curSalFa * vetSalDiscount) / 100) * 100);
            } else {
              const postMultiHardCap = Math.round((curSalFa * (faAge >= 37 ? 1.35 : 1.65)) / 100) * 100;
              rawFaSal = Math.min(rawFaSal, postMultiHardCap);
            }
            const vetSoftCap = faAge >= 38 ? 28000 : (faAge === 37 ? 32000 : (faAge === 36 ? 36000 : 40000));
            if (rawFaSal > vetSoftCap) {
              rawFaSal = Math.round((vetSoftCap + (rawFaSal - vetSoftCap) * 0.25) / 100) * 100;
            }
          } else if (faAge >= 33) {
            const postMultiCapMult = faWar >= 2.0 ? 2.25 : 2.00;
            const postMultiHardCap = Math.round((curSalFa * postMultiCapMult) / 100) * 100;
            rawFaSal = Math.min(rawFaSal, postMultiHardCap);
          } else if (curSalFa >= 22000 && faAge >= 30 && !isGenerationalFaStar) {
            // 30〜32歳・前年2.2億以上の通常Aランク主力（大山2.8億→4.0億+ / 山川2.7億→3〜4.5億）の暴騰を抑制
            const postMultiHardCap = Math.round((curSalFa * 1.72) / 100) * 100;
            rawFaSal = Math.min(rawFaSal, postMultiHardCap);
          }
          const faSoftCap = isRelieverOnly
            ? (isRelStarFa ? 25000 : 20000)
            : (isGenerationalFaStar
              ? (years >= 2 ? Math.round((58000 * (years >= 4 ? 1.22 : 1.12)) / 100) * 100 : 58000)
              : (years >= 2 ? Math.round((44000 * (years >= 4 ? 1.18 : 1.10)) / 100) * 100 : 44000));
          if (rawFaSal > faSoftCap) {
            rawFaSal = Math.round((faSoftCap + (rawFaSal - faSoftCap) * 0.45) / 100) * 100;
          }
          const annualSalary = Math.min(effectiveFaCeiling, rawFaSal);
          const leagueLabel = t.league === "P" ? "パ" : "セ";
          const hrLabel = t.pfHR >= 1.2 ? "本塁打○" : (t.pfHR <= 0.85 ? "本塁打△" : "標準");
          const baseRival = generateRivalRating(false);
          const rivalRating = isNeedMatch ? Math.max(42, baseRival - 4) : baseRival;

          let promisedRole = "⭐ 主戦力・起用確約";
          let initialTrust = 55;
          if (isNeedMatch && (avgStat >= 60 || hasRecentTitles)) {
            promisedRole = player.isPitcher ? "👑 エース・守護神格確約" : "👑 主軸・不動のレギュラー確約";
            initialTrust = 64;
          } else if (tProf.teamStrength >= 5 && !isNeedMatch) {
            promisedRole = "⚔️ レギュラー・一軍枠競争";
            initialTrust = 50;
          }
          const contenderLabel = tProf.teamStrength >= 4.8
            ? "★★★ 優勝候補"
            : (tProf.teamStrength >= 3.8 ? "★★☆ Aクラス圏" : "★☆☆ 再建・育成期");
          const lastRankText = tProf.lastRank ? `（前年${tProf.lastRank}位）` : "";

          const faTermLabel = years === 1
            ? `単年・年俸${formatMoney(annualSalary)}円`
            : `${years}年・年俸${formatMoney(annualSalary)}円 / 総額${formatMoney(annualSalary * years)}円`;

          const npbFaDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(teamKey, "NPB", t.name) : t.name;
          return {
            teamKey,
            teamName: t.name,
            leagueMode: "NPB",
            teamBg: t.bg || "#1e293b",
            identity: tProf.identity,
            lastRankText,
            isNeedMatch,
            styleTag,
            years,
            annualSalary,
            totalValue: annualSalary * years,
            rivalRating,
            promisedRole,
            initialTrust,
            contenderLabel,
            leagueLabel,
            hrLabel,
            label: `✈️ ${npbFaDisp}${lastRankText}（${faTermLabel}）`
          };
        });
        built.sort((a, b) => b.totalValue - a.totalValue);
        if (built.length >= 2) {
          const maxSalFa = Math.max(...built.map(x => x.annualSalary || 0));
          const maxTotFa = Math.max(...built.map(x => x.totalValue || 0));
          const maxYrsFa = Math.max(...built.map(x => x.years || 1));
          built.forEach(x => {
            x.isHighestSalary = (x.annualSalary || 0) === maxSalFa && maxSalFa > 0;
            x.isHighestTotal = (x.totalValue || 0) === maxTotFa && maxTotFa > 0;
            x.isLongestYears = (x.years || 1) === maxYrsFa && maxYrsFa >= 2 && built.some(y => (y.years || 1) < maxYrsFa);
          });
        } else if (built.length === 1) {
          built[0].isHighestSalary = true;
          built[0].isHighestTotal = true;
        }
        return built;
      };

      const consumeNpbFaRights = () => {
        player.hasUsedDomesticFA = true;
        player.hasDomesticFA = false;
        player.faTotalDays = 0;
        player.overseasFaDays = 0;
        player.faRequirementDays = 580;
        player.faDeclinedCooldown = 0;
      };

      const applyDomesticFaOffer = (chosenOffer, isOverseasFa = false) => {
        const _faMoveYr = (player.calendarYear || 2026) + 1;
        const oldTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(player.teamKey, player.calendarYear, player) : null)
          || (typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey)?.name : null)
          || teamsData[player.teamKey]?.name || "前所属球団";
        const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(chosenOffer.teamKey, _faMoveYr, player) : null)
          || (typeof getTeamInfo === "function" ? getTeamInfo(chosenOffer.teamKey)?.name : null)
          || teamsData[chosenOffer.teamKey]?.name || "移籍先球団";

        player.teamKey = chosenOffer.teamKey;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: chosenOffer.teamKey,
          leagueMode: "NPB",
          isIkusei: false,
          isMajorMove: true
        });
        recordPlayerTeamMove(false, true);
        player.rivalRating = chosenOffer.rivalRating || generateRivalRating(false);
        consumeNpbFaRights();
        markFaJoinedCurrentTeam(player);
        const faMoveTierNpb = (faRankInfo.faRank === "A" || (chosenOffer.annualSalary || 0) >= 10000)
          ? "MAJOR"
          : ((faRankInfo.faRank === "B" && (chosenOffer.annualSalary || 0) >= 6000) ? "MID" : "");
        if (faMoveTierNpb) {
          player._offseasonMajorFaMove = { year: (player.calendarYear || 2026) + 1, tier: faMoveTierNpb, league: "NPB" };
          markFaJoinedCurrentTeam(player);
        }
        if (typeof queuePreseasonReportItem === "function") {
          queuePreseasonReportItem({
            section: "team",
            icon: isOverseasFa ? "🌎" : "✈️",
            tone: "special",
            title: `${isOverseasFa ? "海外FA" : "国内FA"}移籍：${newTeamName}へ加入`,
            text: `${oldTeamName}から${newTeamName}へFA移籍（${chosenOffer.years}年 年俸${formatMoney(chosenOffer.annualSalary)}円）。`
          });
        }

        player.salary = chosenOffer.annualSalary;
        player.contractYearsLeft = chosenOffer.years;
        player.contractAnnualSalary = chosenOffer.annualSalary;
        player.isMultiYearContract = chosenOffer.years >= 2;
        player.managerTrust = chosenOffer.initialTrust || 54;
        if (player.hasFutureCoachPromise) {
          player.hasFutureCoachPromise = false;
          recordCareerHighlight(`📜 FA移籍に伴い、${oldTeamName}の「将来の指導者・フロントポスト確約（手形）」は白紙となった。`);
        }

        const moveTag = isOverseasFa ? "🌎 【海外FA宣言・国内移籍】" : "✈️ 【FA宣言】";
        const hlTag = isOverseasFa ? "🌎 海外FA宣言（国内移籍）" : "✈️ 国内FA宣言";
        eventLog += `<span style="color: #e53e3e; font-size: 15px; font-weight: bold;">${moveTag} ${oldTeamName}から${newTeamName}へ電撃移籍！ ${chosenOffer.years}年 総額${formatMoney(chosenOffer.annualSalary * chosenOffer.years)}円の超大型契約！</span><br>`;
        recordCareerHighlight(`${hlTag}で${oldTeamName}から${newTeamName}へ移籍（${chosenOffer.years}年 年俸${formatMoney(chosenOffer.annualSalary)}円）。`);
        transferred = true;
        movedTeam = true;
      };

      const applyAsianFaTransfer = async (targetAsianLg, prebuiltOffer) => {
        consumeNpbFaRights();
        const isForeignTargetFa = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, targetAsianLg);
        const hasPlayedHomeProFa = targetAsianLg === "KBO"
          ? ((player.kboYearsCount || 0) > 0)
          : ((player.cpblServiceYears || 0) > 0 || Boolean(amateur && amateur.backgroundHistory && amateur.backgroundHistory.includes("CPBL")));
        if (!isForeignTargetFa && !hasPlayedHomeProFa) {
          eventLog += await returnToHomeAsianLeagueFromMLB(false);
          transferred = true;
          movedTeam = !player.isRetired;
        } else {
          const asianRes = await enterAsianLeagueMode(targetAsianLg, prebuiltOffer || null);
          if (asianRes && asianRes.retired) {
            player.isRetired = true;
            eventLog += asianRes.log || "";
            transferred = true;
            movedTeam = false;
          } else {
            if (asianRes && !asianRes.alreadyApplied) {
              applyCrossLeagueTransition(asianRes.leagueMode, {
                teamKey: asianRes.newTeam,
                salary: asianRes.salary,
                years: 1,
                contractYearsLeft: 0,
                isIkusei: Boolean(asianRes.isIkuseiContract),
                kboSlotType: asianRes.kboSlotType,
                defaultKboForeignSlot: "ASIA_QUARTER",
                managerTrust: 54,
                resetRivalRating: true,
                resetTeamMoveCounts: true
              });
            }
            const aName = getTeamInfo(player.teamKey).name;
            const aFlag = player.leagueMode === "KBO" ? "🇰🇷" : "🇹🇼";
            recordCareerHighlight(`${aFlag} 海外FA宣言により${player.leagueMode}（${aName}）へ移籍。`);
            eventLog += (asianRes && asianRes.log) || `<span style="color: #0f766e; font-weight: bold;">${aFlag} 【海外FA移籍】 ${player.leagueMode}の${aName}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
            transferred = true;
            movedTeam = true;
          }
        }
      };

      const stayBtnDetail = (npbStayOffer.multiOffer
        ? `${npbStayOffer.multiOffer.label} / 単年選択可`
        : npbStayOffer.label)
        + (npbStayOffer.hasCoachPromise ? ` ＋ ${npbStayOffer.coachPromiseLabel}` : "");

      const faChoices = [];
      if (hasOverseasRights) {
        faChoices.push({
          label: `🌎 海外FA宣言する（MLB・海外＆NPB他球団オファーを一括比較｜国内予測: ${estOfferText} / ${faRankInfo.faRank}ランク）`,
          value: "overseas"
        });
      } else if (player.hasDomesticFA) {
        faChoices.push({
          label: `✈️ 国内FA宣言して他球団のオファーを聞く（予測: ${estOfferText} / ${faRankInfo.faRank}ランク）`,
          value: "domestic"
        });
      }
      faChoices.push({ label: `🤝 宣言せず現球団に残留する（${stayBtnDetail}）`, value: "stay" });

      const faRankNote = `\n【FAランク: ${faRankInfo.faRank}ランク（${faRankInfo.compText}） / 球界格: ${pRankInfo.tier}】`
        + `\n📡 【国内他球団の獲得調査予測】 ${estOfferText}が関心を示しています`
        + (npbStayOffer.hasCoachPromise ? `\n📜 【現球団の誠意】 長年の功績に対し、残留時に「将来の指導者・フロントポスト確約（手形）」が添えられています。` : "");
      const faPromptText = hasOverseasRights
        ? (canOverseasFA
          ? `海外FA権を取得しました！${faRankNote}\n海外FA宣言を行使すると、メジャー（MLB）・海外リーグとNPB国内他球団のオファーをすべて並べて比較・選択できます。来季の去就を選択してください。`
          : `海外FA権を取得しました！${faRankNote}\n海外FA宣言を行使すると、海外球団（アジア球界等）とNPB国内他球団のオファーをすべて比較・選択できます（※直近成績からMLB球団の関心は控えめです）。来季の去就を選択してください。`)
        : `国内FA権を取得しました！${faRankNote}\nFA宣言をして他球団からのオファーを聞きますか？`;

      const faAction = await triggerEvent({
        title: hasOverseasRights ? "🌎 海外FA権 取得！（海外＆NPB国内交渉可）" : "⭐ FA権 取得！",
        text: faPromptText,
        choices: faChoices
      });

      if (faAction === "overseas") {
        const faStayPreview = npbStayOffer.multiOffer
          ? `${npbStayOffer.multiOffer.label} / 単年選択可`
          : npbStayOffer.label;
        const domOffers = buildDomesticFaOffers();

        const hcNpbFa = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
        const isUsOrLatamHomeFa = hcNpbFa === "US" || (typeof isLatamHomeCountry === "function" && isLatamHomeCountry(player));
        const mlbFaPrev = (canOverseasFA || isUsOrLatamHomeFa)
          ? await startMLBChallenge("海外FA", lastSeasonStats, lastTitles, { previewOnly: true, stayPreviewLabel: faStayPreview })
          : null;

        const vetPedNpbFa = typeof getTopLeagueVeteranPedigree === "function"
          ? getTopLeagueVeteranPedigree(player)
          : { hasEliteTopLeaguePedigree: false, isTopLeagueLegendTier: false };
        const preAsianFaOffers = {};
        let kboHomeFallbackFa = false;
        let cpblHomeFallbackFa = false;
        if ((player.age || 25) <= (vetPedNpbFa.hasEliteTopLeaguePedigree ? 38 : 36) || player.hasNpbDomesticForeignExempt) {
          const curSalNpbFa = player.salary || 0;
          const pedFaBoost = vetPedNpbFa.hasEliteTopLeaguePedigree ? 0.25 : 0;
          const kboFaOfferProb = (hcNpbFa === "KR" ? 0.90 : 0.25) + (avgStat >= 55 ? 0.15 : 0) + (hasRecentTitles ? 0.10 : 0) + pedFaBoost;
          const cpblFaOfferProb = (hcNpbFa === "TW" ? 0.90 : 0.30) + (avgStat >= 50 ? 0.15 : 0) + (hasRecentTitles ? 0.10 : 0) + pedFaBoost;
          if (Math.random() < kboFaOfferProb) {
            const isHomeKboNpbFa = hcNpbFa === "KR";
            const kboPrevNpbFa = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
            if (kboPrevNpbFa) {
              if (isHomeKboNpbFa || curSalNpbFa < kboPrevNpbFa.salary * 2.5) {
                preAsianFaOffers.kbo = kboPrevNpbFa;
              }
            } else if (isHomeKboNpbFa) {
              kboHomeFallbackFa = true;
            }
          }
          if (Math.random() < cpblFaOfferProb) {
            const isHomeCpblNpbFa = hcNpbFa === "TW";
            const cpblPrevNpbFa = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("CPBL") : null;
            if (cpblPrevNpbFa) {
              if (isHomeCpblNpbFa || curSalNpbFa < cpblPrevNpbFa.salary * 2.5) {
                preAsianFaOffers.cpbl = cpblPrevNpbFa;
              }
            } else if (isHomeCpblNpbFa) {
              cpblHomeFallbackFa = true;
            }
          }
        }

        const overseasBoardGroups = [];
        const hasMlbFaOffers = Boolean(mlbFaPrev && mlbFaPrev.offerCount > 0 && Array.isArray(mlbFaPrev.offerChoices) && mlbFaPrev.offerChoices.length > 0);
        if (hasMlbFaOffers) {
          const topMlbSalFa = Math.max(...mlbFaPrev.offers.map(o => o.annualSalary || 0));
          overseasBoardGroups.push({
            id: "MLB_OVERSEAS_FA",
            summaryLabel: `🗽 MLB 海外FAオファー（${mlbFaPrev.offers.length}球団｜最高: 年俸${formatMoney(topMlbSalFa)}円）`,
            detailTitle: mlbFaPrev.modalTitle || `🗽 海外FA：MLB球団オファー（${mlbFaPrev.offers.length}球団）`,
            detailText: `${mlbFaPrev.offerIntro || "MLB球団から獲得オファーが届いています。"}\nNPB国内他球団・アジア球界・宣言残留と比較したい場合は統合ボードへ戻れます。`,
            offers: mlbFaPrev.offerChoices.map(c => ({
              label: c.label,
              value: { type: "mlb_fa_offer", mlbOffer: c.value }
            }))
          });
        }

        if (domOffers.length > 0) {
          const topDomSalFa = Math.max(...domOffers.map(o => o.annualSalary || 0));
          overseasBoardGroups.push({
            id: "NPB_DOMESTIC_FA",
            summaryLabel: `🇯🇵 NPB国内他球団オファー（${domOffers.length}球団｜最高: 年俸${formatMoney(topDomSalFa)}円）`,
            detailTitle: `🇯🇵 海外FA：NPB国内他球団オファー一覧（${faRankInfo.faRank}ランク / ${domOffers.length}球団）`,
            detailText: `海外FA権はNPB国内他球団との交渉にもそのまま使用できます。\n【FAランク・補償】${faRankInfo.faRank}ランク（${faRankInfo.compText}）\nMLB・海外オファーや宣言残留と比較したい場合は統合ボードへ戻れます。`,
            offers: domOffers.map(o => ({
              label: o.label,
              value: { type: "npb_domestic_offer", offer: o }
            }))
          });
        }

        if (preAsianFaOffers.kbo) {
          const kPrev = preAsianFaOffers.kbo;
          const isHomeK = hcNpbFa === "KR";
          overseasBoardGroups.push({
            id: "KBO_OVERSEAS_FA",
            offers: [{
              label: `${isHomeK ? "🇰🇷 母国：" : "🇰🇷 海外FA："}${kPrev.displayTeamName || `KBO・${kPrev.teamName}`}（${kPrev.shortSlot} / 単年 ${formatMoney(kPrev.salary)}）`,
              value: { type: "kbo_fa_offer", prebuiltOffer: kPrev }
            }]
          });
        } else if (kboHomeFallbackFa) {
          overseasBoardGroups.push({
            id: "KBO_OVERSEAS_FA",
            offers: [{ label: "🇰🇷 【母国オファー有】韓国球界（KBO）へ復帰する", value: { type: "kbo_fa_offer", prebuiltOffer: null } }]
          });
        }

        if (preAsianFaOffers.cpbl) {
          const cPrev = preAsianFaOffers.cpbl;
          const isHomeC = hcNpbFa === "TW";
          overseasBoardGroups.push({
            id: "CPBL_OVERSEAS_FA",
            offers: [{
              label: `${isHomeC ? "🇹🇼 母国：" : "🇹🇼 海外FA："}${cPrev.displayTeamName || `CPBL・${cPrev.teamName}`}（${cPrev.shortSlot} / 単年 ${formatMoney(cPrev.salary)}）`,
              value: { type: "cpbl_fa_offer", prebuiltOffer: cPrev }
            }]
          });
        } else if (cpblHomeFallbackFa) {
          overseasBoardGroups.push({
            id: "CPBL_OVERSEAS_FA",
            offers: [{ label: "🇹🇼 【母国オファー有】台湾球界（CPBL）へ復帰する", value: { type: "cpbl_fa_offer", prebuiltOffer: null } }]
          });
        }

        if (overseasBoardGroups.length === 0) {
          await showAlertModal(
            `📭 海外FA宣言（${faRankInfo.faRank}ランク）：獲得オファーなし`,
            `海外FA宣言（${faRankInfo.faRank}ランク / ${faRankInfo.compText}）を行いましたが、海外・NPB他球団ともに獲得オファーは届きませんでした…。\n現球団に宣言残留することになりました（FA権を行使したため、再取得まで4年かかります）。`,
            "宣言残留を受け入れる",
            { policyKey: "fa_posting_offers", forceShow: true }
          );
          consumeNpbFaRights();
          const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "海外FA宣言残留の契約選択");
          eventLog += applyStayWithPromise(chosenStay, `<span style="color: #c53030; font-weight: bold;">📭 【海外FA宣言残留】 国内外ともにオファーは0球団…。FA権を行使した上で現球団に宣言残留しました（再取得まで4年）。</span>`);
          transferred = true;
          movedTeam = false;
        } else {
          const mlbStatusLine = hasMlbFaOffers
            ? `MLB ${mlbFaPrev.offers.length}球団`
            : "MLB 0球団";
          const domStatusLine = domOffers.length > 0
            ? `NPB国内他球団 ${domOffers.length}球団`
            : "NPB国内他球団 0球団";
          const pickedOv = await openUnifiedOfferBoard({
            title: `🌎 【統合オファーボード】海外FA宣言・国内外オファー比較（${faRankInfo.faRank}ランク）`,
            text: `海外FA権を行使し、国内外の全球団からオファーを募りました（${mlbStatusLine} / ${domStatusLine}）。\n【FAランク・補償】${faRankInfo.faRank}ランク（${faRankInfo.compText}）\nMLB・海外オファー、NPB他球団オファー、現球団への宣言残留をすべて比較して選択してください。`,
            directActionsTop: [
              { label: `🤝 宣言残留する（${stayBtnDetail}）`, value: { type: "stay_declared" } }
            ],
            groups: overseasBoardGroups
          });

          if (pickedOv && pickedOv.type === "mlb_fa_offer" && pickedOv.mlbOffer) {
            const res = await startMLBChallenge("海外FA", lastSeasonStats, lastTitles, {
              prebuiltChosen: pickedOv.mlbOffer,
              stayPreviewLabel: faStayPreview
            });
            if (res.moved) {
              eventLog += res.log;
              transferred = true;
              movedTeam = true;
            } else {
              if (res && res.log) eventLog += res.log;
              consumeNpbFaRights();
              const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "現球団への残留契約選択");
              eventLog += applyStayWithPromise(chosenStay, `<span style="color: #2b6cb0; font-weight: bold;">🤝 【海外FA宣言残留】 メジャー挑戦を見送り、現球団に残留しました（FA権行使済み・再取得まで4年）。</span>`);
              transferred = true;
              movedTeam = false;
            }
          } else if (pickedOv && pickedOv.type === "npb_domestic_offer" && pickedOv.offer) {
            applyDomesticFaOffer(pickedOv.offer, true);
          } else if (pickedOv && (pickedOv.type === "kbo_fa_offer" || pickedOv.type === "cpbl_fa_offer")) {
            await applyAsianFaTransfer(pickedOv.type === "kbo_fa_offer" ? "KBO" : "CPBL", pickedOv.prebuiltOffer);
          } else {
            consumeNpbFaRights();
            const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "海外FA宣言残留の契約選択");
            eventLog += applyStayWithPromise(chosenStay, `<span style="color: #2b6cb0; font-weight: bold;">🤝 【海外FA宣言残留】 国内外の他球団オファーを見送り、FA権を行使した上で現球団に宣言残留しました（再取得まで4年）。</span>`);
            transferred = true;
            movedTeam = false;
          }
        }
      } else if (faAction === "domestic") {
        const offers = buildDomesticFaOffers();
        const noFaOffers = offers.length === 0;
        if (noFaOffers) {
          await showAlertModal(
            `📭 FA宣言（${faRankInfo.faRank}ランク）：獲得オファーなし`,
            `FA宣言（${faRankInfo.faRank}ランク / ${faRankInfo.compText}）をしましたが、他球団からの獲得オファーは1件も届きませんでした…。\n現球団に宣言残留することになりました（FA権を行使したため、再取得まで4年かかります）。`,
            "宣言残留を受け入れる",
            { policyKey: "fa_posting_offers", forceShow: true }
          );
        }

        const posTagNpbFa = getOffseasonPositionTag("FA権行使により全球団と交渉可能");
        const faCompareHtml = `
          <div style="font-size:12px; font-weight:700; color:#1e40af; background:#eff6ff; padding:5px 8px; border-radius:6px; margin-bottom:8px;">
            ${posTagNpbFa}
          </div>
          <div style="font-size:12.5px; line-height:1.65; color:#334155; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px;">
            <div><b>競合球団数：</b>${offers.length}球団（各球団の条件は下のカードで比較）</div>
            <div><b>FAランク・補償：</b>${faRankInfo.faRank}ランク（${faRankInfo.compText}）</div>
            <div><b>現球団残留条件：</b>${npbStayOffer.label}${npbStayOffer.hasCoachPromise ? ` <span style="color:#b45309; font-weight:bold;">＋ ${npbStayOffer.coachPromiseLabel}</span>` : ""}</div>
          </div>
        `;

        const choices = buildOffseasonTransferChoices(
          { isReleaseOrCut: false },
          offers,
          [{ label: `🤝 宣言残留（${npbStayOffer.label}${npbStayOffer.hasCoachPromise ? " ＋ 将来手形付" : ""}）`, value: null }]
        );

        let chosenOffer = null;
        if (!noFaOffers) {
          let handledByDomesticAuction = false;
          // Ver 4.28: 国内FAオークションもタイトルクリック解放（isDevPreviewUnlocked）時のみ発動
          if (typeof isDevPreviewUnlocked === "function" && isDevPreviewUnlocked() && typeof showGlobalAuctionModal === "function" && offers.length >= 1) {
            const topDomOffers = offers.slice(0, 3);
            const curTeamDisp = (typeof getTeamDisplayName === "function" ? getTeamDisplayName(player.teamKey) : player.teamKey) || "現球団";
            const stayBaseSal = Number(npbStayOffer.salary || npbStayOffer.annualSalary || player.salary || 5000);
            const stayBaseYrs = Number(npbStayOffer.years || 1);
            const domAuctionCands = topDomOffers.map((o, idx) => ({
              id: `dom_fa_${idx}`,
              league: "NPB",
              teamName: o.teamName || (typeof getTeamDisplayName === "function" ? getTeamDisplayName(o.teamKey) : o.teamKey) || "移籍先球団",
              salary: Number(o.salary || o.annualSalary || 5000),
              years: Number(o.years || 1),
              roleNote: o.promisedRole ? `主力確約（${o.promisedRole}）` : (o.styleTag || "FA獲得オファー"),
              extraPerk: o.hasCoachPromise ? (o.coachPromiseLabel || "将来幹部手形") : (o.isNeedMatch ? "🎯 補強最優先ポジション" : ""),
              tags: [
                Number(o.years || 1) >= 2 ? "📈複数年保証" : "🌶️単年勝負",
                o.isNeedMatch ? "🛡️スタメン確約" : "🏆戦力補強"
              ],
              rawOffer: o
            }));
            domAuctionCands.push({
              id: "dom_fa_stay",
              league: "NPB",
              teamName: `${curTeamDisp}（宣言残留）`,
              salary: stayBaseSal,
              years: stayBaseYrs,
              roleNote: "現球団からの誠意ある残留提示",
              extraPerk: npbStayOffer.hasCoachPromise ? (npbStayOffer.coachPromiseLabel || "将来幹部候補") : "🏠 慣れ親しんだ本拠地",
              tags: [stayBaseYrs >= 2 ? "📈複数年保証" : "🤝誠意提示", "🛡️現球団"],
              isStay: true,
              rawOffer: null
            });

            const domAucRes = await showGlobalAuctionModal({
              title: `🇯🇵 【国内FA大争奪戦オークション】${faRankInfo.faRank}ランク・${offers.length}球団競合！`,
              subtitle: `他球団と${curTeamDisp}が3秒間で年俸・複数年・主軸待遇を競り上げます（${faRankInfo.compText}）`,
              mode: "NPB_DOMESTIC",
              allowFallbackBoard: offers.length > 3,
              candidates: domAuctionCands
            });

            if (domAucRes && !domAucRes.fallbackBoard && domAucRes.chosen) {
              handledByDomesticAuction = true;
              if (domAucRes.chosen.isStay) {
                const finSal = Math.max(Number(npbStayOffer.annualSalary || npbStayOffer.salary || 0), domAucRes.finalSalary || 0);
                const finYrs = Math.max(Number(npbStayOffer.years || 1), domAucRes.finalYears || 1);
                npbStayOffer.annualSalary = finSal;
                npbStayOffer.salary = finSal;
                npbStayOffer.years = finYrs;
                npbStayOffer.label = finYrs >= 2
                  ? `${finYrs}年 年俸${formatMoney(finSal)}円（総額${formatMoney(finSal * finYrs)}円）`
                  : `単年 年俸${formatMoney(finSal)}円`;
                if (npbStayOffer.singleYearOption && typeof npbStayOffer.singleYearOption === "object") {
                  npbStayOffer.singleYearOption.annualSalary = finSal;
                  npbStayOffer.singleYearOption.salary = finSal;
                  npbStayOffer.singleYearOption.label = `単年 年俸${formatMoney(finSal)}円`;
                }
                if (npbStayOffer.multiYearOption && typeof npbStayOffer.multiYearOption === "object") {
                  npbStayOffer.multiYearOption.annualSalary = finSal;
                  npbStayOffer.multiYearOption.salary = finSal;
                  npbStayOffer.multiYearOption.years = finYrs;
                  npbStayOffer.multiYearOption.label = `${finYrs}年 年俸${formatMoney(finSal)}円（総額${formatMoney(finSal * finYrs)}円）`;
                }
                chosenOffer = null;
              } else if (domAucRes.chosen.raw) {
                const pickedDom = domAucRes.chosen.raw;
                const finSalD = Math.max(Number(pickedDom.annualSalary || pickedDom.salary || 0), domAucRes.finalSalary || 0);
                const finYrsD = Math.max(Number(pickedDom.years || 1), domAucRes.finalYears || 1);
                pickedDom.salary = finSalD;
                pickedDom.annualSalary = finSalD;
                pickedDom.years = finYrsD;
                chosenOffer = pickedDom;
              }
            }
          }

          if (!handledByDomesticAuction) {
            chosenOffer = await triggerEvent({
              title: `✈️ FA移籍先オファー比較（${faRankInfo.faRank}ランク / ${offers.length}球団競合）`,
              html: faCompareHtml,
              choices
            });
          }
        }

        if (noFaOffers) {
          consumeNpbFaRights();
          const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "FA宣言残留の契約選択");
          eventLog += applyStayWithPromise(chosenStay, `<span style="color: #c53030; font-weight: bold;">📭 【FA宣言残留】 他球団からのオファーは0球団…。FA権を行使した上で現球団に宣言残留しました（再取得まで4年）。</span>`);
          transferred = true;
          movedTeam = false;
        } else if (chosenOffer) {
          applyDomesticFaOffer(chosenOffer, false);
        } else {
          consumeNpbFaRights();
          const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "FA宣言残留の契約選択");
          eventLog += applyStayWithPromise(chosenStay, `<span style="color: #2b6cb0; font-weight: bold;">🤝 【FA宣言残留】 他球団オファーを見送り、FA権を行使した上で現球団に宣言残留しました（再取得まで4年）。</span>`);
          transferred = true;
          movedTeam = false;
        }
      } else {
        player.faDeclinedCooldown = 0;
        const chosenStay = await chooseNpbStayOfferTerms(npbStayOffer, "FA権保持・残留契約の選択");
        // FA権を行使しない「権利保持残留」では将来手形を付与しない（宣言残留時のみ付与）
        eventLog += applyNpbStayOffer(chosenStay, `<span style="color: #2b6cb0; font-weight: bold;">🤝 【FA権保持】 FA権を行使せず現在の球団に残留しました。（FA権は来季も保持されます）</span>`);
        transferred = true;
        movedTeam = false;
      }
    }
  }

  return { log: eventLog, transferred, movedTeam, mlbStayYears };
}

async function checkOffseasonMedicalExam(lastSeasonStats, timing = "POST_CONTRACT", probMult = 1.0) {
  let eventLog = "";
  if (!player || player.isRetired || player._offseasonMedicalCheckedThisYear) {
    return { triggered: false, log: "" };
  }
  const hadConservativeRisk = Boolean(player._conservativeTherapyRisk);
  if (timing === "POST_CONTRACT") {
    player._conservativeTherapyRisk = false;
  }
  if ((player.injuryGamesLeft || 0) !== 0 || (player.proYear || 1) < 2) {
    return { triggered: false, log: "" };
  }

  const resKey = player.injuryResilience || "C";
  const resMult = (typeof injuryResilienceData !== "undefined" && injuryResilienceData[resKey]) ? injuryResilienceData[resKey].mult : 1.0;
  const lastHist = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
  const s1 = lastSeasonStats || (lastHist ? lastHist.stats1 : null) || {};
  const s2 = (lastHist ? lastHist.stats2 : null) || {};

  const c1 = player.career1 || {};
  const c2 = player.career2 || {};
  let loadMult = 1.0;
  let careerLoadMult = 1.0;
  if (player.isPitcher) {
    if ((player.pitcherRole || "SP") === "SP") {
      const totalIp = ((s1.ipOuts || 0) + (s2.ipOuts || 0)) / 3;
      if (totalIp < 90) loadMult = 0.55;
      else if (totalIp < 140) loadMult = 1.00;
      else if (totalIp < 170) loadMult = 1.45;
      else loadMult = 2.00;

      const careerIp = ((c1.ipOuts || 0) + (c2.ipOuts || 0)) / 3;
      if (careerIp >= 1800) careerLoadMult = 1.75;
      else if (careerIp >= 1200) careerLoadMult = 1.45;
      else if (careerIp >= 600) careerLoadMult = 1.20;
    } else {
      const totalG = (s1.g || 0) + (s2.g || 0);
      if (totalG < 25) loadMult = 0.55;
      else if (totalG < 45) loadMult = 1.00;
      else if (totalG < 60) loadMult = 1.45;
      else loadMult = 2.00;

      const careerG = (c1.g || 0) + (c2.g || 0);
      if (careerG >= 550) careerLoadMult = 1.75;
      else if (careerG >= 350) careerLoadMult = 1.45;
      else if (careerG >= 180) careerLoadMult = 1.20;
    }
  } else {
    const totalG = (s1.g || 0) + (s2.g || 0);
    if (totalG < 60) loadMult = 0.55;
    else if (totalG < 115) loadMult = 1.00;
    else if (totalG < 135) loadMult = 1.35;
    else loadMult = 1.75;

    const careerG = (c1.g || 0) + (c2.g || 0);
    if (careerG >= 1500) careerLoadMult = 1.65;
    else if (careerG >= 1000) careerLoadMult = 1.40;
    else if (careerG >= 500) careerLoadMult = 1.20;
  }

  let surgProb = 0.006 * resMult * loadMult * careerLoadMult;
  if (hadConservativeRisk) surgProb *= 2.00;
  if (player.injuryHalvedNextSeason) surgProb *= 0.50;
  surgProb = Math.min(hadConservativeRisk ? 0.075 : 0.045, surgProb) * probMult;

  if (Math.random() < surgProb) {
    player._offseasonMedicalCheckedThisYear = true;
    const seasonG = typeof getSeasonGames === "function" ? getSeasonGames() : 143;
    const isJpIndie = player.leagueMode === "JP_INDIE";
    const indScale = isJpIndie ? (68 / 143) : 1.0;
    const isMandatory = Math.random() < 0.25;
    const pickedOff = typeof pickInjuryFromCatalog === "function"
      ? pickInjuryFromCatalog(player, "SEVERE", { isOffseason: true })
      : { entry: { id: "off_generic", name: player.isPitcher ? "トミー・ジョン手術（UCL再建術）" : "膝前十字靭帯（ACL）再建手術", isMajorSurgery: true, isTJ: Boolean(player.isPitcher), isShoulder: false, rehabBoostType: player.isPitcher ? "TJ" : "ACL_BATTER" }, days: Math.round(seasonG * 1.02) };
    const offEntry = pickedOff.entry;
    const isPitcherTJ = Boolean(player.isPitcher && offEntry.isTJ);
    const isPitcherShoulder = Boolean(player.isPitcher && offEntry.isShoulder);
    const isMajorSurgery = Boolean(offEntry.isMajorSurgery);
    const surgGames = pickedOff.days;
    const surgName = offEntry.name;
    const isFullSeasonOut = surgGames >= seasonG;
    const outDurationDesc = isFullSeasonOut
      ? "来季全休・再来年開幕を目指す長期リハビリ"
      : (isMajorSurgery ? "来季夏〜終盤復帰を目指す長期離脱" : "開幕欠場・交流戦前後の復帰見込み");

    const timingNote = timing === "PRE_CONTRACT" ? "（契約更改前）" : "";
    let doSurgery = true;
    if (isMandatory) {
      await showAlertModal(
        `🏥 【オフ精密検査${timingNote}】手術決定・${isFullSeasonOut ? "来季絶望" : "長期離脱"}`,
        `シーズン後の精密検査の結果、深刻な損傷が見つかり【${surgName}】が不可避と診断されました。\n\nオフ期間をリハビリに充てられるため、${outDurationDesc}（実戦離脱約${surgGames}試合）となる見込みです。`,
        "手術を受け入れる",
        { policyKey: "severe_injury", forceShow: true }
      );
    } else {
      doSurgery = await showConfirmModal(
        `🏥 【オフ精密検査${timingNote}】手術か保存療法かの決断`,
        `オフの精密検査で古傷の悪化が判明し、医師から【${surgName}】を勧められました。\n\n・手術を受ける：オフ期間をリハビリに充てられるため、シーズン中発症より離脱試合数を抑えられる（${outDurationDesc}・約${surgGames}試合）。完治後はカムバック賞や${player.isPitcher ? "球威復活" : "完全復活"}の道が開ける。\n・保存療法で粘る：来季開幕から出場できるが、来季のケガ発生リスクが大きく高まる。`,
        `🏥 手術を受ける（${isFullSeasonOut ? "来季全休" : "離脱短縮"}・約${surgGames}試合）`,
        "🛡️ 保存療法で来季に賭ける（来季ケガ率UP）"
      );
    }

    if (doSurgery) {
      if (isPitcherTJ) {
        player.tjSurgeryCount = (player.tjSurgeryCount || 0) + 1;
      }
      // 深刻な後遺症（選手生命の危機）抽選：肩関節唇・2回目以降のTJ・高齢でリスク上昇
      let severeSeqProb = 0;
      if (isMajorSurgery) {
        severeSeqProb = 0.035;
        if (isPitcherShoulder) severeSeqProb = 0.12;
        if (isPitcherTJ && (player.tjSurgeryCount || 0) >= 2) severeSeqProb = 0.18;
        if ((player.age || 25) >= 33) severeSeqProb += 0.03;
        if ((player.age || 25) >= 36) severeSeqProb += 0.05;
        severeSeqProb = Math.min(0.30, severeSeqProb);
      }
      const hitSevereSequela = isMajorSurgery && Math.random() < severeSeqProb;

      // 契約更改後のオフ精密検査で深刻な後遺症を引いた際、超低確率（または35歳以上）でドクターストップ引退勧告（選択式）
      if (hitSevereSequela && timing === "POST_CONTRACT" && ((player.age || 25) >= 35 || Math.random() < 0.25)) {
        const keepPlaying = await showConfirmModal(
          `🩺 【ドクターストップ勧告】深刻な損傷・現役続行困難の診断`,
          `【${surgName}】の術後経過・精密診断の結果、医師から「元のパフォーマンスを取り戻すのは極めて難しく、現役続行は厳しい」と告げられました。\n\n・現役続行に賭ける：大きな後遺症（主能力の大幅低下）を背負ったまま長期リハビリへ挑む。\n・現役引退を決断する：ここでユニフォームを脱ぎ、選手生活に区切りをつける。`,
          "🔥 大後遺症を背負って現役続行に賭ける",
          "🏁 無念の現役引退を決断する"
        );
        if (!keepPlaying) {
          player.isRetired = true;
          player.retireReason = "大怪我・ドクターストップ";
          player._offseasonSurgeryApplied = true;
          player._conservativeTherapyRisk = false;
          recordCareerHighlight(`🩺 ${surgName}に伴う深刻な損傷でドクターストップ。無念の現役引退を決断。`);
          eventLog += `<span style="color: #9b2c2c; font-weight: bold;">🩺 【ドクターストップ・引退】 ${surgName}の深刻な損傷により現役続行を断念し、引退を決断しました。</span><br>`;
          return { triggered: true, log: eventLog };
        }
      }

      player.injuryGamesLeft = surgGames;
      player.injurySeverity = "SEVERE";
      player.lastInjuryId = offEntry.id || "";
      player.lastInjuryName = surgName || "";
      player.postSevereProtectionUntilYear = (player.calendarYear || 2026) + 2;
      player.pendingRehabGames = typeof scaleInjuryGames === "function" ? scaleInjuryGames(isMajorSurgery ? 28 : 15, 5, player) : (isMajorSurgery ? 28 : 15);
      player.pendingRehabTier = isMajorSurgery ? "MAJOR" : "MODERATE";
      const offInjScale = typeof getInjuryDurationScale === "function" ? getInjuryDurationScale(player) : 1.0;
      const twoWayDhMinDaysOff = Math.max(20, Math.round(45 * offInjScale));
      if (
        typeof isTwoWayActive === "function"
        && isTwoWayActive(player)
        && typeof hasLeagueDhRule === "function"
        && hasLeagueDhRule(player)
        && typeof isTwoWayElbowShoulderInjury === "function"
        && isTwoWayElbowShoulderInjury(player)
        && surgGames >= twoWayDhMinDaysOff
      ) {
        // オフ手術は冬期リハビリを経過して開幕を迎えるため、TJ・大手術は開幕即DH復帰（2024年大谷型）〜開幕10〜25試合遅れの4月下旬〜5月DH復帰（2019年大谷・2023年ハーパー型）を再現
        const dhOffDelay = Math.random() < 0.50 ? 0 : Math.round((10 + Math.random() * 15) * offInjScale);
        player._twoWayDhOnlyTriggerAt = (isPitcherTJ || isMajorSurgery) ? Math.max(1, surgGames - dhOffDelay) : Math.max(1, Math.floor(surgGames * 0.75));
        player._twoWayDhOnlyNotified = false;
        player._twoWayDhOnlyDeclined = false;
        player._twoWayDhOnlyRehabCut = 0;
      } else {
        player._twoWayDhOnlyTriggerAt = 0;
        player._twoWayDhOnlyNotified = false;
        player._twoWayDhOnlyDeclined = false;
        player._twoWayDhOnlyRehabCut = 0;
      }
      assignMlbIlOnInjury(surgGames);
      player.hadMajorInjuryForComeback = true;
      player.majorInjuryProYear = player.proYear || 1;
      player._offseasonSurgeryApplied = true;
      player._conservativeTherapyRisk = false;
      let seqNote = typeof applyInjuryStatEffects === "function"
        ? applyInjuryStatEffects(player, offEntry, hitSevereSequela)
        : "";
      if (hitSevereSequela) {
        player.pendingRehabBoostType = "";
        player.pendingTJRehabBonus = false;
        recordCareerHighlight(`🚨 ${surgName}で深刻な後遺症が残り、選手生命の危機に直面。`);
      } else if (offEntry.rehabBoostType) {
        player.pendingRehabBoostType = offEntry.rehabBoostType;
        player.pendingTJRehabBonus = (offEntry.rehabBoostType === "TJ" || offEntry.rehabBoostType === "TJ_IB");
      } else {
        player.pendingRehabBoostType = "";
        player.pendingTJRehabBonus = false;
      }
      recordCareerHighlight(`🏥 オフに${surgName}を決断（${isFullSeasonOut ? "来季全休" : "早期復帰目標"}・リハビリへ）。`);
      eventLog += `<span style="color: #c53030; font-weight: bold;">🏥 【オフ手術決定${timingNote}】 ${surgName}を実施。${outDurationDesc}（復帰まで約${surgGames}試合）のリハビリに入ります。${seqNote}</span><br>`;
    } else {
      player._conservativeTherapyRisk = true;
      eventLog += `<span style="color: #b45309; font-weight: bold;">🛡️ 【保存療法選択${timingNote}】 手術を回避し、保存療法で来季開幕を目指します（来季は負傷リスク上昇）。</span><br>`;
    }
    return { triggered: true, log: eventLog };
  }
  return { triggered: false, log: "" };
}

async function checkOffseasonEvents(lastSeasonStats = null, lastTitles = [], skipTransfer = false, alreadyTransferred = false) {
  let eventLog = "";
  let transferred = alreadyTransferred;
  const isForeignCurAsian = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : true;

  if (!skipTransfer) {
    const tRes = await checkOffseasonTransferEvents(lastSeasonStats, lastTitles);
    eventLog += tRes.log;
    if (tRes.transferred) transferred = true;
    if (player.isRetired) return eventLog;
  }

  if (player.leagueMode === "MLB") {
    // MLB移籍1〜2年目のオフ：環境適応・肉体改造イベント（米国出身・マイナー在籍時は除外・1回限り）
    const adaptMajorYrChk = (typeof player.mlbMajorSeasonsCount === "number" && player.mlbMajorSeasonsCount > 0)
      ? player.mlbMajorSeasonsCount
      : ((player.mlbServiceDays || 0) > 0 ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172)) : (player.mlbYearsCount || 1));
    if (!player.isRetired && !player._mlbAdaptEventDone && player.leagueMode === "MLB" && player.nationality !== "USA" && player.mlbRosterStatus !== "MINORS" && adaptMajorYrChk <= 2 && Math.random() < 0.55) {
      player._mlbAdaptEventDone = true;
      const prof = initMLBAdaptationProfile();
      const evTitle = player.isPitcher
        ? "🇺🇸 MLB環境アジャスト：新球種・調整法への挑戦"
        : "🇺🇸 MLB環境アジャスト：打球角度・速球対応の改造";
      const evText = player.isPitcher
        ? "メジャーの滑るボールや中4〜5日ローテーションに完全順応するため、オフに特別トレーニングを行いますか？"
        : "メジャーの160km/h超の速球や動くボールに対応するため、オフに打撃フォーム・肉体改造を行いますか？";
      const choiceResult = await triggerEvent({
        title: evTitle,
        text: evText,
        choices: [
          {
            label: player.isPitcher ? "🔥 動く新球種と中4日リカバリーを徹底習得する（成功時：適応加速）" : "🔥 フライボール革命・速球対策フォームへ改造する（成功時：適応加速）",
            action: () => {
              if (Math.random() < 0.72) {
                prof.k = Math.min(1.30, prof.k + 0.30);
                prof.maxCap = Math.min(1.00, prof.maxCap + 0.05);
                player.mlbScoutingPenalty = 0;
                if (player.isPitcher) player.learnedMLBPitch = true;
                return "メジャー環境への手応えを完全に掴んだ！来季は本来の力をさらに発揮できそうだ！";
              }
              player.conditionIdx = Math.min(conditionData.length - 1, player.conditionIdx + 1);
              return "改造のバランスを掴みきれず、やや疲労が残った状態でキャンプを迎えることになった…。";
            }
          },
          {
            label: "🛡️ 無理な改造はせず、自然体でコンディションを整える",
            action: () => {
              prof.k = Math.min(1.30, prof.k + 0.10);
              return "無理をせず基礎を固め、徐々にメジャーのペースに身体が馴染んできた。";
            }
          }
        ]
      });
      await showEventResultModal(evTitle, choiceResult);
      eventLog += `<span style="color:#2b6cb0; font-weight:bold;">🇺🇸 【MLB適応】</span> ${choiceResult}<br>`;
    }

    // メジャーのオフシーズントレード（MLBではウィンターミーティング等で複数年契約中・主力を含め電撃トレードが発生＋10-5ルール/NTC拒否権）
    const offTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED", marketTier: "MID" };
    const isHighArbDumpCandidate = (offTmProf.marketTier === "SMALL" || offTmProf.phase === "SELLER") && (player.salary || 0) >= 65000 && (player.contractYearsLeft || 0) <= 1;
    const mlbOffTradeProb = ((player.contractYearsLeft <= 1 ? 0.08 : 0.045) + (offTmProf.phase === "SELLER" ? 0.06 : ((player.lastTeamRank || 4) >= 4 ? 0.03 : 0)) + (isHighArbDumpCandidate ? 0.18 : 0)) * getTradeOrActiveDraftRateMultiplier(false);
    if (!transferred && !player.isRetired && (player.mlbYearsCount || 1) >= 2 && Math.random() < mlbOffTradeProb) {
      const buyerTargets = isHighArbDumpCandidate
        ? Object.keys(mlbTeamsData).filter(t => t !== player.teamKey && (typeof getMlbTeamProfile === "function" ? (getMlbTeamProfile(t, player).marketTier === "BIG" || getMlbTeamProfile(t, player).phase === "BUYER") : (mlbTeamsData[t].teamStrength || 4) >= 4))
        : [];
      const availableMlbTeams = buyerTargets.length > 0 ? buyerTargets : Object.keys(mlbTeamsData).filter(t => t !== player.teamKey);
      const isHighSalOff = (player.mlbMajorSalary || player.salary || 0) >= 250000;
      const newTeamKey = typeof pickMlbTradeBuyerTeam === "function"
        ? pickMlbTradeBuyerTeam(player, availableMlbTeams, isHighSalOff)
        : availableMlbTeams[Math.floor(Math.random() * availableMlbTeams.length)];
      const oldTeamName = getTeamInfo(player.teamKey).name;
      const newTeamName = mlbTeamsData[newTeamKey].name;
      const tradeFin = typeof evaluateMlbTradeFinancials === "function"
        ? evaluateMlbTradeFinancials(player, player.teamKey, newTeamKey, false)
        : { isRental: false, retentionPct: 0, retainedTotal: 0, waiverBonus: 20000, waiverAcceptProb: 0.72 };
      const vetoInfo = hasMlbTradeVetoRight(player, newTeamKey);
      let vetoed = false;
      let receivedWaiverBonus = 0;
      const retentionLine = tradeFin.retentionPct > 0
        ? `\n\n💵 年俸負担：${oldTeamName}が残年俸の${tradeFin.retentionPct}%（計${formatMoney(tradeFin.retainedTotal)}円）を現金負担（※あなたの契約年俸は満額保証）`
        : "";

      if (vetoInfo.canVeto) {
        const vetoDecision = await triggerEvent({
          title: "🔄 【MLB ウィンターミーティング】オフシーズントレード打診と拒否権",
          text: `オフのウィンターミーティングにて、${oldTeamName}から【${newTeamName}】への電撃トレード移籍が合意に達したと通告されました！${retentionLine}\n\nしかし、あなたは【${vetoInfo.reason}】を保有しているため、このトレードを拒否、または移籍ボーナスを条件に破棄交渉する権利があります。`,
          choices: [
            { label: `✈️ トレードを受け入れ、【${newTeamName}】へ移籍する`, value: "accept" },
            { label: `💰 移籍ボーナス（${formatMoney(tradeFin.waiverBonus)}円）を条件に拒否権破棄を交渉する`, value: "negotiate" },
            { label: `🛡️ トレード拒否権（${vetoInfo.reason}）を行使して${oldTeamName}に残留する`, value: "veto" }
          ]
        });
        if (vetoDecision === "negotiate") {
          if (Math.random() < tradeFin.waiverAcceptProb) {
            receivedWaiverBonus = tradeFin.waiverBonus;
            player.totalMoney = (player.totalMoney || 0) + receivedWaiverBonus;
          } else {
            vetoed = true;
            player.managerTrust = Math.max(20, (player.managerTrust || 50) - 3);
            recordCareerHighlight(`💬 MLBオフの${newTeamName}トレード打診で拒否権破棄ボーナス（${formatMoney(tradeFin.waiverBonus)}円）を要求するも破談、${oldTeamName}残留。`);
            eventLog += `<span style="color: #2b6cb0; font-weight: bold;">💬 【NTC破棄交渉決裂】 ウィンターミーティングでの【${newTeamName}】移籍打診は条件が折り合わず破談となり、${oldTeamName}に残留しました。</span><br>`;
          }
        } else if (vetoDecision === "veto") {
          vetoed = true;
          player.fanSupport = Math.min(100, (player.fanSupport || 50) + 6);
          player.managerTrust = Math.max(20, (player.managerTrust || 50) - 5);
          recordCareerHighlight(`🛡️ MLBオフシーズンの${newTeamName}トレード打診に対し、${vetoInfo.reason}を行使して${oldTeamName}残留を選択。`);
          eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🛡️ 【MLB トレード拒否権行使】 ウィンターミーティングで【${newTeamName}】への移籍が打診されましたが、${vetoInfo.reason}を行使して${oldTeamName}への残留を貫きました！（ファン支持率UP / 球団関係やや緊張）</span><br>`;
        }
      }

      if (!vetoed) {
        player.teamKey = newTeamKey;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: newTeamKey,
          leagueMode: "MLB",
          isIkusei: false
        });
        recordPlayerTeamMove(false, true);
        player.rivalRating = generateRivalRating(true);
        player.managerTrust = Math.max(55, (player.managerTrust || 50) + (vetoInfo.canVeto && receivedWaiverBonus === 0 ? 3 : 0));
        const bonusNote = receivedWaiverBonus > 0 ? `\n💰 拒否権破棄の条件として、移籍ボーナス【${formatMoney(receivedWaiverBonus)}円】を獲得しました！` : "";
        const limitedBypassNote = (!vetoInfo.canVeto && vetoInfo.type === "LIMITED_NTC") ? `\n※限定NTCを保有していましたが、【${newTeamName}】は10球団拒否リスト外のため移籍が成立しました。` : "";
        const hlTags = [
          tradeFin.retentionPct > 0 ? `旧球団年俸${tradeFin.retentionPct}%負担` : "",
          receivedWaiverBonus > 0 ? `NTC破棄ボーナス${formatMoney(receivedWaiverBonus)}円` : ""
        ].filter(Boolean);
        const hlSuffix = hlTags.length > 0 ? `（${hlTags.join("／")}）` : "";
        await showAlertModal(
          "🔄 【MLB オフシーズントレード】電撃移籍！",
          `ウィンターミーティングにて、${oldTeamName}から【${newTeamName}】への大型トレード移籍が成立しました！${retentionLine}${bonusNote}${limitedBypassNote}\n新天地での来季の活躍を目指します。`,
          "新天地へ向かう！",
          { policyKey: "career_milestone_major", forceShow: true }
        );
        recordCareerHighlight(`🔄 MLBオフシーズントレードで${oldTeamName}から${newTeamName}へ電撃移籍${hlSuffix}。`);
        eventLog += `<span style="color: #dd6b20; font-weight: bold;">🔄 【MLB オフシーズントレード】 ${oldTeamName}から【${newTeamName}】へ電撃トレード移籍${hlSuffix}！</span><br>`;
      }
    }
  } else if (player.leagueMode === "NPB" && !transferred && !player.isIkusei) {
    // NPB 現役ドラフト（毎年12月・2026年最新規定）
    let didActiveDraft = false;
    let didNpbOffTrade = false;
    const isForeignNpbAd = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");
    const ovrValAd = getPlayerOvr(player);
    const g1Ad = lastSeasonStats ? (lastSeasonStats.g || 0) : 0;
    const salAd = player.salary || 0;
    const isSpAd = Boolean(player.isPitcher) && (player.pitcherRole || "SP") === "SP";
    const activeDraftGCap = isSpAd ? 14 : 60;
    const activeDraftLowG = isSpAd ? 8 : 30;
    // 2022〜2026年実例（最年少22〜23歳、中心24〜31歳）に合わせ、高卒2〜3年目の育成途上若手（21歳以下）は対象外
    const ageAd = player.age || 24;
    const dRankAd = Number(player.initialDraftRank || player.draftRank);
    const isHighDraftPickAd = !isNaN(dRankAd) && dRankAd >= 1 && dRankAd <= 3;
    const activeDraftEligible = !isForeignNpbAd
      && ageAd >= 22
      && (player.proYear || 1) >= 2
      && (player.contractYearsLeft || 0) <= 1
      && !player.hasDomesticFA && !player.hasUsedDomesticFA
      && player.joinedViaActiveDraftYear !== (player.calendarYear - 1)
      && salAd < 10000
      && g1Ad < activeDraftGCap
      && ovrValAd <= 64
      && lastSeasonStats;
    if (activeDraftEligible) {
      let goodFarmAd = false;
      if (!player.isPitcher) {
        const opsAd = parseFloat(calcRates(player.current2 || {}).ops) || 0;
        goodFarmAd = (player.current2?.ab || 0) >= 40 && opsAd >= 0.780;
      } else {
        const eraAd = parseFloat(calcPitcherRates(player.current2 || {}).era);
        goodFarmAd = (player.current2?.ipOuts || 0) >= 30 && !isNaN(eraAd) && eraAd <= 3.20;
      }
      const isPrimeStalledAd = ageAd >= 24 && ageAd <= 30 && g1Ad < activeDraftLowG && salAd < 5000;
      const isMidCareerSlumpAd = ageAd >= 27 && ageAd <= 32 && salAd >= 2000 && salAd < 5000 && g1Ad < (isSpAd ? 10 : 35);
      let activeDraftProb = 0;
      if (g1Ad < activeDraftLowG && goodFarmAd && ovrValAd >= 54 && salAd < 5000) {
        activeDraftProb = 0.08 + Math.random() * 0.06;
      } else if (isPrimeStalledAd && (isHighDraftPickAd || isMidCareerSlumpAd)) {
        activeDraftProb = 0.055 + Math.random() * 0.045;
      } else if (g1Ad < activeDraftLowG) {
        activeDraftProb = 0.02 + Math.random() * 0.03;
      } else {
        activeDraftProb = 0.01 + Math.random() * 0.015;
      }
      if (salAd >= 5000) activeDraftProb *= 0.18;
      activeDraftProb *= getTradeOrActiveDraftRateMultiplier(true);
      if (Math.random() < activeDraftProb) {
        const availableTeams = Object.keys(teamsData).filter(t => t !== player.teamKey);
        const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
        const oldTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(player.teamKey) : null) || (typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey)?.name : null) || teamsData[player.teamKey]?.name || "前所属球団";
        const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(newTeamKey) : null) || teamsData[newTeamKey]?.name || "移籍先球団";

        player.teamKey = newTeamKey;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: newTeamKey,
          leagueMode: "NPB",
          isIkusei: false,
          isMajorMove: false
        });
        recordPlayerTeamMove(true, true);
        player.rivalRating = Math.round(42 + Math.random() * 6);
        player.managerTrust = 70;
        player.activeDraftBoost = true;
        player.activeDraftBoostYears = 1;
        player.joinedViaActiveDraftYear = player.calendarYear;
        didActiveDraft = true;
        await showAlertModal(
          "📣 現役ドラフト指名！",
          `出場機会を求める【${newTeamName}】から現役ドラフトで指名されました！\n${oldTeamName}を離れ、新天地で1年目から積極起用のチャンスを掴みます！（1軍起用優遇ブースト付与）`,
          "新天地で勝負する！",
          { policyKey: "career_milestone_major", forceShow: true }
        );
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">📣 【現役ドラフト】 ${oldTeamName}から${newTeamName}へ現役ドラフトで移籍！新天地でチャンスを掴みます！</span><br>`;
        recordCareerHighlight(`📣 現役ドラフトで${oldTeamName}から${newTeamName}へ移籍。`);
      }
    }

    const isMainOffNpb = g1Ad >= 75 || ovrValAd >= 64;
    const offNpbRankTier = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "";
    const isNpbOffStarProtected = !player.tradeRequested && (offNpbRankTier === "SS" || offNpbRankTier === "S" || salAd >= 15000);

    // ベテラン・功労者の「無償トレード（親心・古巣復帰）」判定（NPB在籍・支配下・未移籍のオフ）
    const isLockedHighMultiYearFree = Boolean(player.isMultiYearContract) && (player.contractYearsLeft || 0) >= 2 && (player.salary || 0) >= 15000;
    if (!didActiveDraft && !isForeignNpbAd && !isLockedHighMultiYearFree && (player.age || 25) >= 33) {
      const s1Free = lastSeasonStats || player.current1 || {};
      const curNpbKeyFree = typeof resolveNpb12TeamKey === "function"
        ? (resolveNpb12TeamKey(player.teamKey, getTeamInfo(player.teamKey)?.name, "NPB") || player.teamKey)
        : player.teamKey;
      let sameTeamYearsNpb = 0;
      if (Array.isArray(player.history) && player.history.length > 0) {
        const seenYearsMap = new Map();
        for (let hi = 0; hi < player.history.length; hi++) {
          const h = player.history[hi];
          if (!h || !h.year) continue;
          if (!seenYearsMap.has(h.year)) seenYearsMap.set(h.year, []);
          seenYearsMap.get(h.year).push(h);
        }
        const sortedYears = Array.from(seenYearsMap.keys()).sort((a, b) => b - a);
        for (const yr of sortedYears) {
          const rows = seenYearsMap.get(yr);
          const lastRow = rows[rows.length - 1];
          if ((lastRow.leagueMode || "NPB") !== "NPB") break;
          const rowTk = typeof resolveNpb12TeamKey === "function"
            ? resolveNpb12TeamKey(lastRow.teamKey, lastRow.teamName, "NPB")
            : lastRow.teamKey;
          if (rowTk !== curNpbKeyFree) break;
          sameTeamYearsNpb++;
          if (rows.length > 1 && rows.some(r => r.isMidSeasonStint)) {
            const firstTk = typeof resolveNpb12TeamKey === "function"
              ? resolveNpb12TeamKey(rows[0].teamKey, rows[0].teamName, "NPB")
              : rows[0].teamKey;
            if (firstTk !== curNpbKeyFree) break;
          }
        }
      }
      const isVeteranContributor = sameTeamYearsNpb >= 5
        || (player.career1?.g || 0) >= 350
        || (player.career1?.ipOuts || 0) >= 900
        || ["SS", "S", "A"].includes(offNpbRankTier);
      const isLowUsageFree = player.isPitcher
        ? ((player.pitcherRole || "SP") === "SP" ? ((s1Free.ipOuts || 0) < 360) : ((s1Free.g || 0) < 28))
        : ((s1Free.g || 0) < 65);

      if (isVeteranContributor && isLowUsageFree) {
        const trMultFree = typeof getTradeOrActiveDraftRateMultiplier === "function" ? getTradeOrActiveDraftRateMultiplier(false) : 1.0;
        let freeTradeProb = (0.02 + Math.random() * 0.025) + (player.tradeRequested ? 0.06 : 0);
        freeTradeProb = Math.min(0.15, freeTradeProb * trMultFree);
        if (Math.random() < freeTradeProb) {
          const pastNpbTeamKeys = [];
          if (Array.isArray(player.history)) {
            for (let hi = player.history.length - 1; hi >= 0; hi--) {
              const h = player.history[hi];
              if (!h || (h.leagueMode && h.leagueMode !== "NPB")) continue;
              const tk = typeof resolveNpb12TeamKey === "function"
                ? resolveNpb12TeamKey(h.teamKey, h.teamName, "NPB")
                : h.teamKey;
              if (tk && tk !== curNpbKeyFree && teamsData[tk] && !pastNpbTeamKeys.includes(tk)) {
                pastNpbTeamKeys.push(tk);
              }
            }
          }
          const availableTeamsFree = Object.keys(teamsData).filter(t => t !== player.teamKey);
          const isOldTeamReturn = pastNpbTeamKeys.length > 0;
          const newTeamKey = isOldTeamReturn
            ? pastNpbTeamKeys[0]
            : availableTeamsFree[Math.floor(Math.random() * availableTeamsFree.length)];
          const oldTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(player.teamKey) : null) || teamsData[player.teamKey]?.name || "現球団";
          const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(newTeamKey) : null) || teamsData[newTeamKey]?.name || "新球団";

          player.teamKey = newTeamKey;
          player.tradeRequested = false;
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: newTeamKey,
            leagueMode: "NPB",
            isIkusei: false,
            isMajorMove: false
          });
          recordPlayerTeamMove(true, true);
          player.rivalRating = Math.round(46 + Math.random() * 8);
          player.managerTrust = 60;

          const freeTitle = isOldTeamReturn
            ? `🤝 【無償トレード】古巣・${newTeamName}へ復帰決定！`
            : `🤝 【無償トレード】${newTeamName}への移籍決定！`;
          const freeMsg = isOldTeamReturn
            ? `今季1軍出場が限られた状況を受け、${oldTeamName}フロントが「功労者であるあなたにまだ一軍で戦う場を与えたい」との配慮・親心から、古巣【${newTeamName}】との無償トレードを成立させました（※戦力外ではありません）。\n\n慣れ親しんだ古巣のユニフォームに再び袖を通し、新シーズンへ挑みます！`
            : `今季1軍出場が限られた状況を受け、${oldTeamName}フロントが「これまでの貢献に報い、新天地でまだ出場機会を与えてあげたい」との配慮・親心から、【${newTeamName}】との無償トレードを成立させました（※戦力外ではありません）。\n\n新天地で再び一軍の舞台を目指します！`;
          await showAlertModal(freeTitle, freeMsg, isOldTeamReturn ? "古巣で一花咲かせる！" : "新天地で再出発する！", { policyKey: "career_milestone_major", forceShow: true });
          recordCareerHighlight(`🤝 球団の配慮・親心による無償トレードで${oldTeamName}から${isOldTeamReturn ? `古巣・${newTeamName}` : newTeamName}へ${isOldTeamReturn ? "復帰" : "移籍"}。`);
          eventLog += `<span style="color: #0f766e; font-weight: bold;">🤝 【無償トレード（${isOldTeamReturn ? "古巣復帰" : "親心移籍"}）】 ${oldTeamName}の配慮により、${newTeamName}へ無償トレードで移籍しました！</span><br>`;
          didNpbOffTrade = true;
        }
      }
    }

    let offTradeProb = (isMainOffNpb ? (0.005 + Math.random() * 0.01) : (0.02 + Math.random() * 0.03)) * getTradeOrActiveDraftRateMultiplier(false);
    if (player.tradeRequested) {
      offTradeProb = Math.min(0.50, offTradeProb * 3.0);
    }
    const isNpbOffContractOk = (player.contractYearsLeft || 0) === 0 || (Boolean(player.tradeRequested) && (player.contractYearsLeft || 0) <= 1);
    if (!didActiveDraft && !didNpbOffTrade && !isNpbOffStarProtected && isNpbOffContractOk && player.proYear > 1 && Math.random() < offTradeProb) {
      const availableTeams = Object.keys(teamsData).filter(t => t !== player.teamKey);
      const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
      const oldTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(player.teamKey) : null) || (typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey)?.name : null) || teamsData[player.teamKey]?.name || "前所属球団";
      const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(newTeamKey) : null) || teamsData[newTeamKey]?.name || "移籍先球団";
      const isCashTradeOffNpb = ovrValAd < 62 && salAd < 8000 && Math.random() < 0.28;

      player.teamKey = newTeamKey;
      player.tradeRequested = false;
      player.uniformNumber = assignRealisticUniformNumber(player, {
        teamKey: newTeamKey,
        leagueMode: "NPB",
        isIkusei: Boolean(player.isIkusei),
        isMajorMove: false
      });
      recordPlayerTeamMove(true, true);
      player.rivalRating = generateRivalRating(false);
      player.managerTrust = 50;
      if (isCashTradeOffNpb) {
        await showAlertModal(
          "💵 金銭トレード通告",
          `交換要員なしの緊急補強枠として【金銭トレード】が成立し、${oldTeamName}から【${newTeamName}】への移籍が決まりました！\n新天地での活躍を目指します。`,
          "新天地へ向かう",
          { policyKey: "career_milestone_major", forceShow: true }
        );
        recordCareerHighlight(`💵 金銭トレードにより${oldTeamName}から${newTeamName}へ移籍。`);
        eventLog += `<span style="color: #b45309; font-weight: bold;">💵 【金銭トレード】 ${oldTeamName}から${newTeamName}へ金銭トレードで移籍しました！</span><br>`;
      } else {
        await showAlertModal(
          "🔄 トレード通告",
          `${oldTeamName}から【${newTeamName}】への電撃トレードが決まりました！\n新天地での活躍を目指します。`,
          "新天地へ向かう",
          { policyKey: "career_milestone_major", forceShow: true }
        );
        recordCareerHighlight(`🔄 トレードにより${oldTeamName}から${newTeamName}へ移籍。`);
        eventLog += `<span style="color: #dd6b20; font-weight: bold;">🔄 【トレード通告】 ${oldTeamName}から${newTeamName}へ突然のトレード移籍！</span><br>`;
      }
      didNpbOffTrade = true;
    }
    if (didActiveDraft || didNpbOffTrade) {
      transferred = true;
    }
  } else if (player.leagueMode === "KBO" && !transferred && !isForeignCurAsian) {
    // KBO 2次ドラフトは checkOffseasonTransferEvents 側に一本化（ここではKBOオフトレードのみ判定）
    const ovrK2 = getPlayerOvr(player);
    const kboYrs2 = player.kboYearsCount || player.proYear || 1;
    const isKboMilServing2 = typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR"
      && (player.militaryStatus === "SANGMU" || player.militaryStatus === "ACTIVE_DUTY");
    let offKboTrProb = (ovrK2 >= 62 ? (0.02 + Math.random() * 0.03) : (0.05 + Math.random() * 0.05)) * getTradeOrActiveDraftRateMultiplier(false);
    if (player.tradeRequested) {
      offKboTrProb = Math.min(0.65, offKboTrProb * 3.0);
    }
    const isKboOffContractOk = (player.contractYearsLeft || 0) === 0 || (Boolean(player.tradeRequested) && (player.contractYearsLeft || 0) <= 1);
    if (!isKboMilServing2 && isKboOffContractOk && kboYrs2 >= 2 && Math.random() < offKboTrProb) {
      const kboPoolTr = Object.keys(kboTeamsData).filter(k => k !== player.teamKey);
      const pickKTr = kboPoolTr[Math.floor(Math.random() * kboPoolTr.length)];
      const oldKTr = kboTeamsData[player.teamKey]?.name || "旧球団";
      const newKTr = kboTeamsData[pickKTr]?.name || "新球団";
      const isCashTradeOffKbo = ovrK2 < 62 && (player.salary || 0) < 8000 && Math.random() < 0.28;
      player.teamKey = pickKTr;
      player.tradeRequested = false;
      player.uniformNumber = assignRealisticUniformNumber(player, {
        teamKey: pickKTr,
        leagueMode: "KBO",
        isIkusei: false,
        isForeign: false,
        isMajorMove: false
      });
      recordPlayerTeamMove(true, true);
      if (isCashTradeOffKbo) {
        await showAlertModal("💵 【KBO 金銭トレード】", `交換要員なしの【金銭トレード】により、${oldKTr}から【${newKTr}】への移籍が成立しました！`, "新天地へ", { policyKey: "career_milestone_major", forceShow: true });
        recordCareerHighlight(`💵 KBO金銭トレードにより${oldKTr}から${newKTr}へ移籍。`);
        eventLog += `<span style="color:#b45309; font-weight:bold;">💵 【KBO 金銭トレード】 ${oldKTr}から${newKTr}へ金銭トレードで移籍しました。</span><br>`;
      } else {
        await showAlertModal("🔄 【KBO オフトレード】", `${oldKTr}から【${newKTr}】へのトレードが成立しました！`, "新天地へ", { policyKey: "career_milestone_major", forceShow: true });
        eventLog += `<span style="color:#dd6b20; font-weight:bold;">🔄 【KBO オフトレード】 ${oldKTr}から${newKTr}へトレード移籍しました。</span><br>`;
      }
      transferred = true;
    }
  } else if (player.leagueMode === "CPBL" && !transferred && !isForeignCurAsian) {
    // CPBL オフトレード（トレード志願中の選手向け）＆ 60人契約保留名簿外（毎年11月末）
    const ovrCp60 = getPlayerOvr(player);
    if (player.tradeRequested && (player.contractYearsLeft || 0) <= 1 && Math.random() < Math.min(0.65, 0.14 * getTradeOrActiveDraftRateMultiplier(false))) {
      const cpPoolTr = Object.keys(cpblTeamsData).filter(k => k !== player.teamKey);
      if (cpPoolTr.length > 0) {
        const pickCpTr = cpPoolTr[Math.floor(Math.random() * cpPoolTr.length)];
        const oldCpTr = cpblTeamsData[player.teamKey]?.name || "旧球団";
        const newCpTr = cpblTeamsData[pickCpTr]?.name || "新球団";
        const isCashTradeOffCp = ovrCp60 < 62 && (player.salary || 0) < 8000 && Math.random() < 0.28;
        player.teamKey = pickCpTr;
        player.tradeRequested = false;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: pickCpTr,
          leagueMode: "CPBL",
          isIkusei: false,
          isForeign: false,
          isMajorMove: false
        });
        recordPlayerTeamMove(true, true);
        if (isCashTradeOffCp) {
          await showAlertModal("💵 【CPBL 金銭トレード】", `交換要員なしの【金銭トレード】により、${oldCpTr}から【${newCpTr}】への移籍が成立しました！`, "新天地へ", { policyKey: "career_milestone_major", forceShow: true });
          recordCareerHighlight(`💵 CPBL金銭トレードにより${oldCpTr}から${newCpTr}へ移籍。`);
          eventLog += `<span style="color:#b45309; font-weight:bold;">💵 【CPBL 金銭トレード】 ${oldCpTr}から${newCpTr}へ金銭トレードで移籍しました。</span><br>`;
        } else {
          await showAlertModal("🔄 【CPBL オフトレード】", `${oldCpTr}から【${newCpTr}】へのトレードが成立しました！`, "新天地へ", { policyKey: "career_milestone_major", forceShow: true });
          eventLog += `<span style="color:#dd6b20; font-weight:bold;">🔄 【CPBL オフトレード】 ${oldCpTr}から${newCpTr}へトレード移籍しました。</span><br>`;
        }
        transferred = true;
      }
    }
    const g1Cp60 = lastSeasonStats ? (lastSeasonStats.g || 0) : 0;
    let cpbl60Prob = 0;
    if (!transferred) {
      if (ovrCp60 <= 54 && (g1Cp60 < 20 || (player.injuryGamesLeft || 0) >= 20)) {
        cpbl60Prob = 0.22 + Math.random() * 0.16;
      } else if ((player.age || 25) >= 33 && ovrCp60 <= 58 && g1Cp60 < 50) {
        cpbl60Prob = 0.12 + Math.random() * 0.13;
      }
    }
    if (!transferred && ovrCp60 <= 58 && Math.random() < cpbl60Prob) {
      const oldCpName = cpblTeamsData[player.teamKey]?.name || "旧球団";
      const oldCpDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(player.teamKey, "CPBL", oldCpName) : oldCpName;
      // 複数年契約残でも自動失効
      player.contractYearsLeft = 0;
      player.contractAnnualSalary = 0;
      player.isMultiYearContract = false;

      const cpChoices = [];
      const ageCp60 = player.age || 25;
      const hasInjuryCp60 = (player.injuryGamesLeft || 0) >= 30 || (player.seasonInjuryGames || 0) >= 40;
      const has1stCp60 = (player.career1?.g || 0) >= 60 || (player.career1?.ipOuts || 0) >= 150 || (player.totalTitles || 0) > 0;
      const resignProb60 = Math.min(0.68, 0.30 + (ageCp60 <= 25 ? 0.14 : (ageCp60 >= 28 ? -0.10 : 0)) + (hasInjuryCp60 ? 0.14 : 0) + (has1stCp60 ? 0.10 : 0));
      if (Math.random() < resignProb60) {
        const isIkuseiRe60 = !player.isIkusei && (hasInjuryCp60 || ovrCp60 < 50 || ageCp60 <= 25);
        const reSal60 = isIkuseiRe60
          ? Math.max(280, Math.min(420, Math.round((280 + Math.max(0, ovrCp60 - 40) * 10) / 20) * 20))
          : Math.max(300, Math.round(((player.salary || 800) * (0.50 + Math.random() * 0.20)) / 50) * 50);
        cpChoices.push({
          label: isIkuseiRe60
            ? `🌱 旧球団（${oldCpDisp}）と自主培訓（2軍育成枠）で再契約する（単年 年俸${formatMoney(reSal60)}円）`
            : `🤝 旧球団（${oldCpDisp}）の減俸再契約を受諾する（単年 年俸${formatMoney(reSal60)}円）`,
          teamKey: player.teamKey,
          teamName: oldCpName,
          leagueMode: "CPBL",
          isIkusei: isIkuseiRe60,
          salary: reSal60,
          years: 1,
          value: { type: "RESIGN", salary: reSal60, isIkusei: isIkuseiRe60 }
        });
      }
      const cpPool60 = Object.keys(cpblTeamsData).filter(k => String(k) !== String(player.teamKey)).sort(() => Math.random() - 0.5);
      const otherCpProb = Math.max(0.08, Math.min(0.62, 0.16 + Math.max(0, ovrCp60 - 48) * 0.032 + (ageCp60 <= 25 ? 0.14 : (ageCp60 >= 27 && !has1stCp60 ? -0.10 : 0)) + (has1stCp60 ? 0.12 : 0) - Math.max(0, ageCp60 - 31) * 0.08));
      if (cpPool60.length > 0 && Math.random() < otherCpProb) {
        const otherCnt60 = (ovrCp60 >= 53 || has1stCp60) && ageCp60 <= 32 ? (Math.random() < 0.45 ? 3 : 2) : (ovrCp60 >= 49 ? 2 : 1);
        cpPool60.slice(0, Math.min(otherCnt60, cpPool60.length)).forEach(pickCp60 => {
          const newCpName = cpblTeamsData[pickCp60]?.name || "他球団";
          const newCpDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickCp60, "CPBL", newCpName) : newCpName;
          const isOtherIk60 = ovrCp60 < 48;
          const newCpSal = isOtherIk60
            ? Math.max(280, Math.min(380, Math.round((280 + Math.max(0, ovrCp60 - 40) * 10) / 20) * 20))
            : Math.max(360, Math.round(((player.salary || 800) * (0.72 + Math.random() * 0.16)) / 50) * 50);
          cpChoices.push({
            label: `🇹🇼 他球団（${newCpDisp}）からの${isOtherIk60 ? "自主培訓（2軍育成）" : "直接獲得"}オファーを受諾する（単年 年俸${formatMoney(newCpSal)}円）`,
            teamKey: pickCp60,
            teamName: newCpName,
            leagueMode: "CPBL",
            isIkusei: isOtherIk60,
            salary: newCpSal,
            years: 1,
            value: { type: "OTHER", teamKey: pickCp60, teamName: newCpName, salary: newCpSal, isIkusei: isOtherIk60 }
          });
        });
      }
      // クロスリーグ直接打診（KBO / NPB）
      if (((ovrCp60 >= 53 && has1stCp60) || ovrCp60 >= 55) && ageCp60 <= 34 && Math.random() < 0.21) {
        const kboPrev60 = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
        if (kboPrev60) {
          cpChoices.push({
            label: `🇰🇷 【クロスリーグ直接打診】 ${kboPrev60.displayTeamName || kboPrev60.teamName}（${kboPrev60.shortSlot} / 単年 年俸${formatMoney(kboPrev60.salary)}円）`,
            teamKey: kboPrev60.teamKey,
            teamName: kboPrev60.teamName,
            leagueMode: "KBO",
            salary: kboPrev60.salary,
            years: 1,
            value: { type: "CROSS_ASIAN", route: "KBO", offer: kboPrev60 }
          });
        }
      }
      const hasNpbHist60 = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player);
      const isJpStudy60 = player.studyAbroadLocalLeague === "NPB";
      const elig60 = typeof getPlayerEligibility === "function" ? getPlayerEligibility(player) : null;
      const meetsNpbDirectQual60 = (ovrCp60 >= 52 && hasNpbHist60) || (ovrCp60 >= 53 && ageCp60 <= 26) || ovrCp60 >= 55;
      const canDirectNpb60 = (hasNpbHist60 || isJpStudy60 || !(elig60 && elig60.mustEnterHomeDraft)) && meetsNpbDirectQual60 && ageCp60 <= 34;
      if (canDirectNpb60 && Math.random() < (hasNpbHist60 ? 0.23 : 0.13)) {
        const npbKeys60 = Object.keys(teamsData);
        const pickNpb60 = npbKeys60[Math.floor(Math.random() * npbKeys60.length)];
        const npbName60 = (typeof getEraTeamName === "function" ? getEraTeamName(pickNpb60) : null) || teamsData[pickNpb60].name;
        const npbDisp60 = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickNpb60, "NPB", npbName60) : npbName60;
        const isNpbIk60 = ovrCp60 < 55 && ageCp60 <= 26 && !(typeof isNpbIkuseiForbiddenByMlbPedigree === "function" && isNpbIkuseiForbiddenByMlbPedigree(player));
        const npbSal60 = isNpbIk60 ? 380 : Math.max(800, Math.round((1000 + Math.max(0, ovrCp60 - 50) * 200) / 100) * 100);
        cpChoices.push({
          label: `🇯🇵 【NPB${hasNpbHist60 ? "復帰" : (isNpbIk60 ? "育成テスト" : "直接獲得")}打診】 ${npbDisp60}（${isNpbIk60 ? "育成" : "支配下"}・単年 年俸${formatMoney(npbSal60)}円）`,
          teamKey: pickNpb60,
          teamName: npbName60,
          leagueMode: "NPB",
          isIkusei: isNpbIk60,
          salary: npbSal60,
          years: 1,
          value: { type: "CROSS_NPB", teamKey: pickNpb60, teamName: npbName60, salary: npbSal60, isIkusei: isNpbIk60, asForeign: !hasNpbHist60 && !isJpStudy60 }
        });
      }
      cpChoices.push({ label: "🚪 トライアウト・他リーグ（独立L・LMB）・引退へ進む", value: { type: "FREE" } });

      const pickedCp60 = await triggerEvent({
        title: "📋 【CPBL 11月末・60人契約保留名簿外】",
        text: `${oldCpDisp}の60人契約保留名簿から外れました（残存複数年契約は自動失効）。\n保留権外のため減額制限の適用外となり、他球団・元球団から直接オファーが届いています。進路を選択してください。`,
        choices: cpChoices
      });
      if (pickedCp60 && pickedCp60.type === "RESIGN") {
        player.salary = pickedCp60.salary;
        player.managerTrust = 48;
        if (pickedCp60.isIkusei) {
          player.isIkusei = true;
          player.ikuseiYears = 1;
          player.ikuseiType = "TRANSFER";
        }
        recordCareerHighlight(`📋 CPBL 60人保留名簿外を経て、${oldCpName}と${pickedCp60.isIkusei ? "自主培訓（2軍育成枠）" : "減俸"}再契約（年俸${formatMoney(pickedCp60.salary)}円）。`);
        eventLog += `<span style="color:#b45309; font-weight:bold;">📋 【CPBL 60人名簿外→${pickedCp60.isIkusei ? "自主培訓再契約" : "減俸再契約"}】 ${oldCpName}と再契約（年俸${formatMoney(pickedCp60.salary)}円）。</span><br>`;
      } else if (pickedCp60 && pickedCp60.type === "OTHER") {
        player.teamKey = pickedCp60.teamKey;
        player.salary = pickedCp60.salary;
        player.isIkusei = Boolean(pickedCp60.isIkusei);
        if (player.isIkusei) {
          player.ikuseiYears = 1;
          player.ikuseiType = "TRANSFER";
        } else {
          player.ikuseiType = "NONE";
        }
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: pickedCp60.teamKey,
          leagueMode: "CPBL",
          isIkusei: player.isIkusei,
          isForeign: false,
          isMajorMove: false
        });
        player.managerTrust = 55;
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`🇹🇼 CPBL 60人保留名簿外から${pickedCp60.teamName}へ移籍（年俸${formatMoney(pickedCp60.salary)}円）。`);
        eventLog += `<span style="color:#0f766e; font-weight:bold;">🇹🇼 【CPBL 60人名簿外→他球団移籍】 ${pickedCp60.teamName}へ移籍しました！（年俸${formatMoney(pickedCp60.salary)}円）</span><br>`;
      } else if (pickedCp60 && pickedCp60.type === "CROSS_ASIAN" && pickedCp60.offer) {
        const oK60 = pickedCp60.offer;
        applyCrossLeagueTransition("KBO", {
          teamKey: oK60.teamKey,
          salary: oK60.salary,
          years: 1,
          contractYearsLeft: 0,
          isIkusei: Boolean(oK60.isIkuseiContract),
          kboSlotType: oK60.kboSlotType,
          defaultKboForeignSlot: "ASIA_QUARTER",
          managerTrust: 54,
          resetRivalRating: true,
          resetTeamMoveCounts: true
        });
        recordCareerHighlight(`🇰🇷 CPBL 60人名簿外からクロスリーグ打診でKBO・${oK60.teamName}へ移籍（年俸${formatMoney(oK60.salary)}円）。`);
        eventLog += `<span style="color:#0f766e; font-weight:bold;">🇰🇷 【CPBL→KBO直接移籍】 ${oK60.teamName}と契約しました！（年俸${formatMoney(oK60.salary)}円）</span><br>`;
      } else if (pickedCp60 && pickedCp60.type === "CROSS_NPB") {
        applyCrossLeagueTransition("NPB", {
          teamKey: pickedCp60.teamKey,
          salary: pickedCp60.salary,
          years: 1,
          contractYearsLeft: 0,
          isIkusei: Boolean(pickedCp60.isIkusei),
          managerTrust: pickedCp60.isIkusei ? 42 : 55,
          resetRivalRating: true,
          resetTeamMoveCounts: true
        });
        if (pickedCp60.asForeign) player.npbJoinedAsForeign = true;
        recordCareerHighlight(`🇯🇵 CPBL 60人名簿外からNPB・${pickedCp60.teamName}へ${pickedCp60.isIkusei ? "育成" : "支配下"}移籍（年俸${formatMoney(pickedCp60.salary)}円）。`);
        eventLog += `<span style="color:#2f855a; font-weight:bold;">🇯🇵 【CPBL→NPB直接移籍】 ${pickedCp60.teamName}と契約しました！（年俸${formatMoney(pickedCp60.salary)}円）</span><br>`;
      } else {
        const freeCpRes = await startReleaseAndTryoutFlow("CPBL_60_FREE", oldCpName);
        if (!freeCpRes || freeCpRes.retired || player.isRetired) player.isRetired = true;
        eventLog += (freeCpRes && freeCpRes.log) || "";
      }
      transferred = true;
    }
  }

  if (!transferred && player.isPitcher && player.proYear >= 2) {
    let roleChangeProb = 0;
    let targetRole = "";
    const role = player.pitcherRole || "SP";
    const lastG = lastSeasonStats ? (lastSeasonStats.g || 0) : 0;
    const lastHld = lastSeasonStats ? (lastSeasonStats.hld || 0) : 0;
    const lastEra = lastSeasonStats ? parseFloat(calcPitcherRates(lastSeasonStats).era) : 99;

    let roleOfferReason = "";
    const lastIpOuts = lastSeasonStats ? (lastSeasonStats.ipOuts || 0) : 0;
    const isPitcherSlumping = player.proYear >= 3 && (
      (role === "SP" && (lastIpOuts < 210 || (!isNaN(lastEra) && lastEra >= 4.30) || player.managerTrust < 48)) ||
      (role === "RP" && (lastG < 25 || (!isNaN(lastEra) && lastEra >= 4.20) || player.managerTrust < 48))
    );
    const ovrOffCl = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
    const velOffCl = player.stats?.velocity || 0;
    const brkOffCl = player.stats?.breaking || 0;
    const staOffCl = player.stats?.stamina || 50;
    const recOffCl = player.stats?.recovery ?? 50;
    const mlbCloserPedOff = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player) : null;
    const isProvenMlbCpOff = Boolean(mlbCloserPedOff && mlbCloserPedOff.isProvenMlbCloser);
    const hasCloserStuffOff = isProvenMlbCpOff || ovrOffCl >= 56 || (velOffCl >= 62 && brkOffCl >= 56) || brkOffCl >= 66;
    const closerCooldownActive = (player.closerOfferCooldownYears || 0) > 0;
    const roleCooldownActive = (player.roleOfferCooldownYears || 0) > 0;
    const meetsRpCloserStats = (lastG >= 40 && !isNaN(lastEra) && lastEra <= 2.80)
      || (lastHld >= 15 && lastG >= 30 && !isNaN(lastEra) && lastEra <= 3.30)
      || (isProvenMlbCpOff && lastG >= 20 && !isNaN(lastEra) && lastEra <= 3.60);

    const isPostMajorSurgerySp = Boolean(player._offseasonSurgeryApplied) || (player.seasonInjuryGames || 0) >= 55;
    const isFatiguedOrAgingSp = (player.age >= 34 && (staOffCl < 55 || recOffCl < 48)) || (player.spHighWorkloadStreak || 0) >= 2;
    const isLowStaminaOrPostInjurySp = staOffCl <= 46 || (player.seasonInjuryGames || 0) >= 35 || Boolean(player._offseasonSurgeryApplied);
    const hasEliteCloserStuffSp = velOffCl >= 64 || brkOffCl >= 64;
    const spToCpInjuryOrStamina = isLowStaminaOrPostInjurySp && hasEliteCloserStuffSp && (player.managerTrust || 50) >= 60;
    const spSlumpedForRelief = isPitcherSlumping || (lastIpOuts >= 90 && !isNaN(lastEra) && lastEra >= 4.20);
    const hasHighReliefFitSp = (velOffCl >= 62 && brkOffCl >= 58) || (ovrOffCl >= 54 && velOffCl >= 60 && staOffCl <= 55);
    const spToCpSlumpFit = spSlumpedForRelief && hasHighReliefFitSp && (player.managerTrust || 50) >= 52;
    const youngStrongRpForSp = role === "RP" && !player.isIkusei && player.age <= 28 && staOffCl >= 55 && lastG >= 25 && !isNaN(lastEra) && lastEra <= 3.00 && (ovrOffCl >= 56 || (player.managerTrust || 50) >= 65);

    const offCloserTrustReq = isProvenMlbCpOff ? 58 : 75;
    if (role === "RP" && !player.isIkusei && !closerCooldownActive && (player.managerTrust || 50) >= offCloserTrustReq && meetsRpCloserStats && hasCloserStuffOff) {
      // 1軍ブルペンで明確な実績＆上位リリーフ級の能力・信頼度を揃えた場合のみ低〜中確率で守護神抜擢打診（MLB実績クローザーは優遇）
      let cpProb = isProvenMlbCpOff ? 52 : 18;
      if ((!isNaN(lastEra) && lastEra <= 1.85) || lastHld >= 25) cpProb += 8;
      if (ovrOffCl >= 62 || velOffCl >= 68 || brkOffCl >= 68) cpProb += 6;
      if (lastG >= 55 && !isNaN(lastEra) && lastEra <= 2.00) cpProb += 5;
      roleChangeProb = Math.min(isProvenMlbCpOff ? 75 : 38, cpProb);
      targetRole = "CP";
      roleOfferReason = isProvenMlbCpOff
        ? "「メジャーで積み上げた守護神としての実績と存在感は別格だ。来季は9回を託す【抑え投手（守護神）】を任せたい！」"
        : "「セットアッパーとして抜群の実績と球威を見せてくれた。来季からは9回を託す【抑え投手（守護神）】を任せてみたい！」";
    } else if (role === "SP" && !player.isIkusei && !closerCooldownActive && (spToCpInjuryOrStamina || spToCpSlumpFit)) {
      // 先発からの抑え転向打診は「スタミナ低下・ケガ明け＋一級品の球威/奪三振能力」または「先発不振＋高リリーフ適性」に限定
      roleChangeProb = hasEliteCloserStuffSp ? 22 : 16;
      targetRole = "CP";
      roleOfferReason = spToCpInjuryOrStamina
        ? "「スタミナ・コンディション面の負担を抑えつつ、一級品の球威と奪三振力を9回で最大限に活かすため、来季から【抑え投手（守護神）】を任せてみたい！」"
        : "「先発では結果が出し切れなかったが、短いイニングならリリーフ適性が際立つ。来季から【抑え投手（守護神）】として再起を懸けてみないか？」";
    } else if (role === "SP" && !roleCooldownActive && (isPostMajorSurgerySp || (isFatiguedOrAgingSp && !((player.age || 25) < 35 && lastIpOuts >= 330 && !isNaN(lastEra) && lastEra <= 3.40)))) {
      // 大手術明け・蓄積疲労・晩年スタミナ/回復低下による中継ぎ延命ルート
      roleChangeProb = isPostMajorSurgerySp ? 28 : 22;
      targetRole = "RP";
      roleOfferReason = isPostMajorSurgerySp
        ? "「大きな故障・手術を経た今、長いイニングの負担を避け、1イニング全力で腕を振れる【中継ぎ投手】として再起を図ってみないか？」"
        : "「蓄積疲労やスタミナ面の負担を抑え、持ち味を短いイニングで凝縮させるため、来季から【中継ぎ投手】へ転向して息の長い活躍を目指してみないか？」";
    } else if (role === "SP" && !roleCooldownActive && player.proYear >= 3 && (player.stats.stamina < 40 || (player.age >= 33 && player.stats.stamina < 52))) {
      // 先発からリリーフへの転向はまず中継ぎ（RP）からスタート
      roleChangeProb = 16;
      targetRole = "RP";
    } else if (youngStrongRpForSp && !roleCooldownActive) {
      // 好成績の若手リリーフに対する先発ローテ挑戦（ステップアップ打診）
      roleChangeProb = (staOffCl >= 60 && lastEra <= 2.50) ? 20 : 14;
      targetRole = "SP";
      roleOfferReason = "「ブルペンで確かな結果と投球術を示してくれた。次のステップとして、来季から【先発投手】のローテーションに挑戦してみないか？」";
    } else if (role === "RP" && !roleCooldownActive && player.stats.stamina >= 62 && player.age <= 29 && lastHld < 15) {
      roleChangeProb = 14;
      targetRole = "SP";
    } else if (role === "CP" && (isProvenMlbCpOff
      ? ((!isNaN(lastEra) && lastEra >= 5.00) || player.managerTrust < 42 || (player.age >= 38 && player.stats.velocity < 45))
      : ((!isNaN(lastEra) && lastEra >= 4.20) || player.managerTrust < 55 || (player.age >= 34 && player.stats.velocity < 55)))) {
      roleChangeProb = isProvenMlbCpOff ? 30 : 45;
      targetRole = "RP";
    } else if (isPitcherSlumping && !roleCooldownActive && role === "SP") {
      roleChangeProb = 16;
      targetRole = "RP";
      roleOfferReason = "「先発として伸び悩んでいる今、短いイニングで全力投球できる【中継ぎ投手】へ転向して活路を開いてみないか？」";
    } else if (isPitcherSlumping && !roleCooldownActive && role === "RP" && player.stats.stamina >= 48) {
      roleChangeProb = 18;
      targetRole = "SP";
      roleOfferReason = "「中継ぎで壁にぶつかっている今、環境を変えて【先発投手】として再挑戦してみないか？」";
    }

    if (targetRole && Math.random() * 100 < roleChangeProb) {
      const newPosData = posData[targetRole];
      const promptText = roleOfferReason
        ? `${roleOfferReason}\n\n配置転換を受け入れますか？`
        : `「チーム事情と適性を考えて、来季から【${newPosData.name}】としてマウンドに上がってもらいたい！」\n\n配置転換を受け入れますか？`;
      const confirmRole = await showConfirmModal(
        "⚾ 監督からの起用役割変更打診",
        promptText,
        `🔁 ${newPosData.name}に転向する`,
        "💬 現在の役割を貫く"
      );
      if (confirmRole) {
        const oldRole = player.pitcherRole || "SP";
        const oldPosName = player.posName;
        player.pitcherRole = targetRole;
        player.posKey = targetRole;
        player.posName = newPosData.name;
        // 新たな役割で再スタートするため旧役割の蓄積疲労カウントをリセット
        if (oldRole === "SP" && targetRole !== "SP") {
          player.spHighWorkloadStreak = 0;
        } else if (oldRole !== "SP" && targetRole === "SP") {
          player.rpHighWorkloadStreak = 0;
        }
        const roleRes = applyPitcherRoleConversionEffect(oldRole, targetRole);
        const roleInfo = roleRes ? `（${roleRes.tierLabel} / ${roleRes.text}）` : "";
        eventLog += `<span style="color: #dd6b20; font-weight: bold;">🔁 【役割変更】 ${oldPosName}から${player.posName}へ転向しました。${roleInfo}</span><br>`;
        const tlTier = roleRes ? (roleRes.tier === "FAIL" ? "適応に苦戦" : roleRes.tierLabel) : "";
        recordCareerHighlight(`🔁 監督打診により${oldPosName}から${player.posName}へ役割転向${tlTier ? `（${tlTier}）` : ""}。`);
      } else {
        if (targetRole === "CP") {
          player.closerOfferCooldownYears = 2;
          player._skipCloserCooldownDecrementOnce = true;
        } else if (targetRole === "RP" || targetRole === "SP") {
          player.roleOfferCooldownYears = 2;
          player._skipRoleCooldownDecrementOnce = true;
        }
        const cdNote = targetRole === "CP" ? "（抑え打診は2年間見送り）" : ((targetRole === "RP" || targetRole === "SP") ? "（役割変更打診は2年間見送り）" : "");
        eventLog += `<span style="color: #718096; font-weight: bold;">💬 【転向辞退】 現在の役割（${player.posName}）へのこだわりを貫きました${cdNote}。</span><br>`;
      }
    }
  } else if (!transferred && !player.isPitcher && player.proYear >= 3) {
    let convertProb = 0;
    let targetPos = "";
    let isSlumpConv = false;
    const lastG1 = lastSeasonStats ? (lastSeasonStats.g || 0) : 0;
    const lastOps1 = lastSeasonStats ? (parseFloat(calcRates(lastSeasonStats).ops) || 0) : 0;
    const isBatterStagnant = (lastG1 < 70)
      || (lastG1 >= 30 && lastOps1 < 0.650)
      || (player.managerTrust < 45)
      || ((player.rivalRating || 54) >= 62 && lastG1 < 95);
    const hasDHLeague = isDhRuleActiveForPlayer(player);
    const isGoodFielder = (player.stats.defense || 0) >= 60;
    const isGoodCatcher = player.posKey === "C" && ((player.stats.defense || 0) >= 56 || ((player.stats.defense || 0) >= 52 && (player.stats.arm || 0) >= 60));
    
    const vetCatcherHeavy = player.posKey === "C" && player.age >= 34 && ((player.career1?.gC || 0) >= 900);
    const isYoungOffCatcherPoorDef = player.posKey === "C"
      && player.age >= 24 && player.age <= 31
      && !isGoodCatcher
      && (player.weaknessKey === "poorFielding" || (player.stats.defense || 0) < 46 || (player.stats.arm || 0) < 45)
      && ((lastOps1 >= 0.740 && lastG1 >= 50) || (player.stats.contact || 0) >= 62 || (player.stats.eye || 0) >= 65);
    if (player.posKey === "SS" && ((player.age >= 26 && (player.stats.speed < 50 || player.stats.defense < 50)) || (player.age >= 31 && (player.stats.speed < 62 || player.stats.defense < 62)))) {
      convertProb = player.age >= 31 ? 28 : 25; targetPos = Math.random() < 0.65 ? "3B" : "2B";
    } else if (player.posKey === "2B" && ((player.age >= 26 && player.stats.defense < 45) || (player.age >= 32 && (player.stats.defense < 58 || player.stats.speed < 55)))) {
      convertProb = 25; targetPos = isGoodFielder ? "OF" : (Math.random() < 0.5 ? "1B" : "3B");
    } else if (player.age >= 26 && player.posKey === "3B" && player.stats.defense < 40) {
      convertProb = 20; targetPos = "1B";
    } else if (isYoungOffCatcherPoorDef) {
      convertProb = 26; targetPos = (player.stats.speed || 0) >= 50 ? "OF" : "1B";
    } else if (player.posKey === "C" && ((player.age >= 32 && !isGoodCatcher) || vetCatcherHeavy)) {
      convertProb = vetCatcherHeavy ? 24 : 20; targetPos = (player.stats.speed || 0) >= 52 ? "OF" : "1B";
    } else if (player.age >= 26 && player.posKey === "OF" && player.stats.speed < 40 && !isGoodFielder) {
      convertProb = 20; targetPos = "1B";
    } else if (isBatterStagnant && !isGoodCatcher) {
      isSlumpConv = true;
      convertProb = 26;
      if (player.posKey === "C" || player.posKey === "SS" || player.posKey === "2B") {
        targetPos = Math.random() < 0.55 ? "OF" : "3B";
      } else if (player.posKey === "3B") {
        targetPos = isGoodFielder ? (Math.random() < 0.60 ? "OF" : "2B") : "1B";
      } else if (player.posKey === "OF") {
        targetPos = isGoodFielder ? "" : "1B";
      } else if (player.posKey === "1B") {
        targetPos = player.stats.speed >= 45 ? "OF" : "";
      } else if (!isGoodFielder) {
        targetPos = "1B";
      }
    }

    // 指名打者（DH）への固定コンバートは廃止。守備がいい捕手への提案（34歳以上・通算捕手900試合超の延命提案は除く）・守備力60以上への一塁コンバートも除外
    if (targetPos === "DH" || (isGoodCatcher && !vetCatcherHeavy) || (targetPos === "1B" && isGoodFielder)) {
      targetPos = "";
    }

    if (targetPos && Math.random() * 100 < convertProb) {
      const newPosData = posData[targetPos];
      const convPrompt = isSlumpConv
        ? (lastOps1 < 0.650 && isGoodFielder
          ? `「打撃面で苦しんでいる今、心機一転【${newPosData.name}】へコンバートして持ち味の守備力や起用の幅を活かしてみないか？」\n\n打診を受諾しますか？`
          : `「出場機会や成績が伸び悩んでいる今、心機一転【${newPosData.name}】へコンバートして持ち味を活かしてみないか？」\n\n打診を受諾しますか？`)
        : (isYoungOffCatcherPoorDef
          ? `「持ち味の打撃力を最大限に活かすため、守備負担の大きい捕手から【${newPosData.name}】へコンバートして打撃に専念してみないか？」\n\n打診を受諾しますか？`
          : `「守備の負担やチーム事情を考えて、来季から【${newPosData.name}】へ転向しないか？」\n\n打診を受諾しますか？`);
      const confirmConv = await showConfirmModal(
        "⚾ 監督からのコンバート打診",
        convPrompt,
        `🔁 ${newPosData.name}へ転向する`,
        "💬 現在のポジションを貫く"
      );
      if (confirmConv) {
        const oldPosKey = player.posKey;
        const oldPosName = player.posName;
        player.posKey = targetPos;
        player.posName = newPosData.name;
        player.posUzrAdj = newPosData.uzrAdj;
        player.rivalRating = generateRivalRating(player.leagueMode === "MLB");
        const convRes = applyPositionConversionEffect(oldPosKey, targetPos);
        const convInfo = convRes ? `（${convRes.tierLabel} / ${convRes.text}）` : "";
        eventLog += `<span style="color: #dd6b20; font-weight: bold;">🔁 【コンバート】 ${oldPosName}から${player.posName}へ守備位置を変更しました。${convInfo}</span><br>`;
        const tlConvTier = convRes ? (convRes.tier === "FAIL" ? "適応に苦戦" : convRes.tierLabel) : "";
        recordCareerHighlight(`🔁 ${oldPosName}から${player.posName}へコンバート${tlConvTier ? `（${tlConvTier}）` : ""}。`);
      } else {
        eventLog += `<span style="color: #718096; font-weight: bold;">💬 【コンバート拒否】 監督からの打診を断り、現在のポジションへのこだわりを見せました。</span><br>`;
      }
    } else if ((player.subPosOfferCooldownYears || 0) <= 0 && getSubPositions(player).length < (typeof getMaxSubPositionSlots === "function" ? getMaxSubPositionSlots(player) : 3) && Math.random() < (getSubPositions(player).length > 0 ? 0.04 : 0.08)) {
      // 首脳陣からのオフシーズン・サブポジション挑戦提案（2択）
      const curSubs = getSubPositions(player);
      const cands = getRelatedSubPositionCandidates(player.posKey).filter(k => k !== player.posKey && !curSubs.includes(k));
      if (cands.length > 0) {
        const candKey = cands[Math.floor(Math.random() * cands.length)];
        const candName = posData[candKey]?.name || candKey;
        const offerReason = isBatterStagnant
          ? `「来季の出場機会を広げるため、サブポジションとして【${candName}】にも挑戦してみないか？」`
          : `「起用の幅を広げるため、このオフにサブポジション【${candName}】にも挑戦してみないか？」`;
        const acceptOffSub = await showConfirmModal(
          "🛡️ サブポジション挑戦の提案",
          `${offerReason}\n※本職を維持したままサブポジ【${SUB_POS_SHORT_NAMES[candKey] || candName}】を追加（能力低下なし）`,
          `🛡️ 【${candName}】に挑戦する（信頼度+4）`,
          `💬 本職【${player.posName}】に専念する`
        );
        if (acceptOffSub) {
          if (!Array.isArray(player.subPositions)) player.subPositions = [];
          if (!player.subPositions.includes(candKey)) player.subPositions.push(candKey);
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
          eventLog += `<span style="color: #0d9488; font-weight: bold;">🛡️ 【サブポジ習得】 首脳陣の提案を受け入れ、サブポジション【${candName}】を習得しました！（${formatPlayerPosWithSub(player)}）</span><br>`;
          recordCareerHighlight(`🛡️ オフに首脳陣の提案でサブポジション【${candName}】を習得（${formatPlayerPosWithSub(player)}）。`);
        } else {
          player.subPosOfferCooldownYears = 2;
          eventLog += `<span style="color: #718096;">💬 【本職専念】 サブポジション挑戦の提案を断り、本職（${player.posName}）での勝負を選択しました（サブポジ打診は2年間見送り）。</span><br>`;
        }
      }
    }
  }

  if (!transferred && (!player.formChangedCareer || !player.formChangedVeteranCareer) && (player.formOfferCooldownYears || 0) <= 0 && player.age >= 21 && player.age <= 38 && player.proYear >= 3 && lastSeasonStats) {
    const fKeys = getStatKeys(player.isPitcher);
    const fAvgAbility = fKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / fKeys.length;
    const careerTotals = (player.history || []).reduce((acc, h) => {
      const s1 = h && h.stats1 ? h.stats1 : null;
      if (s1) {
        acc.g += (s1.g || 0);
        acc.ipOuts += (s1.ipOuts || 0);
        acc.pa += (s1.pa || s1.ab || 0);
      }
      return acc;
    }, { g: 0, ipOuts: 0, pa: 0 });

    let formScene = null; // "SURVIVAL" | "BREAKTHROUGH" | "VETERAN"
    if (player.isPitcher) {
      const fIpOuts = lastSeasonStats.ipOuts || 0;
      const fG = lastSeasonStats.g || 0;
      const fEra = parseFloat(calcPitcherRates(lastSeasonStats).era);
      const curVel = player.stats.velocity || 50;
      const curCtrl = player.stats.control || 50;
      const lowVel = curVel <= 56;
      const hasProTrackRecord = careerTotals.g >= 80 || careerTotals.ipOuts >= 600;
      const isDeepSlump = player.age >= 21 && player.age <= 34 && fAvgAbility < 62 && ((fIpOuts < 150 && fG < 20) || (!isNaN(fEra) && fEra >= 4.40) || player.managerTrust < 48 || lowVel);
      const isBreakthrough = player.age >= 23 && player.age <= 31 && fAvgAbility >= 62 && fAvgAbility <= 70 && (curCtrl < 52 || (!isNaN(fEra) && fEra >= 3.70 && fEra < 4.40) || (fG >= 10 && fG < 25 && fIpOuts < 270));
      const isVeteranExtend = player.age >= 34 && player.age <= 38 && hasProTrackRecord && (curVel <= 62 || (!isNaN(fEra) && fEra >= 3.80) || fAvgAbility < 64);

      if (!player.formChangedVeteranCareer && isVeteranExtend && Math.random() < 0.22) formScene = "VETERAN";
      else if (!player.formChangedCareer && isDeepSlump && Math.random() < 0.26) formScene = "SURVIVAL";
      else if (!player.formChangedCareer && isBreakthrough && Math.random() < 0.15) formScene = "BREAKTHROUGH";
    } else {
      const fG = lastSeasonStats.g || 0;
      const fOps = parseFloat(calcRates(lastSeasonStats).ops) || 0;
      const curPow = player.stats.power || 50;
      const hasProTrackRecord = careerTotals.g >= 400 || careerTotals.pa >= 1200;
      const isDeepSlump = player.age >= 21 && player.age <= 34 && fAvgAbility < 60 && (fG < 50 || (fG >= 20 && fOps < 0.650) || player.managerTrust < 48);
      const isBreakthrough = player.age >= 23 && player.age <= 31 && fAvgAbility >= 60 && fAvgAbility <= 70 && fG >= 50 && fOps >= 0.650 && fOps < 0.745;
      const isVeteranExtend = player.age >= 34 && player.age <= 38 && hasProTrackRecord && (curPow <= 58 || (fG >= 20 && fOps < 0.720) || fAvgAbility < 62);

      if (!player.formChangedVeteranCareer && isVeteranExtend && Math.random() < 0.22) formScene = "VETERAN";
      else if (!player.formChangedCareer && isDeepSlump && Math.random() < 0.26) formScene = "SURVIVAL";
      else if (!player.formChangedCareer && isBreakthrough && Math.random() < 0.15) formScene = "BREAKTHROUGH";
    }

    if (formScene && player.isPitcher) {
      const curForm = player.pitchForm || "THREE_QUARTER";
      const isHighSlot = (curForm === "OVER" || curForm === "THREE_QUARTER");
      const sceneTitle = formScene === "VETERAN"
        ? "🌀 ベテランの延命・技巧派フォーム改造"
        : (formScene === "BREAKTHROUGH" ? "🌀 殻を破る投球フォーム改造" : "🌀 生き残りを懸けた投球フォーム改造");
      const sceneIntro = formScene === "VETERAN"
        ? "キャリアを重ねて球威の変化を感じ始めた中、コーチから長く現役を続けるためのフォーム見直しを提案されました。"
        : (formScene === "BREAKTHROUGH"
          ? "1軍で一定の力を見せつつももう一段殻を破りきれない中、コーチから投球フォームのモデルチェンジを提案されました。"
          : "思うような結果が出ず伸び悩む中、コーチから投球フォームの大胆な改造を提案されました。");

      const appliedFormMods = Array.isArray(player._appliedFormMods) ? player._appliedFormMods : [];
      const pChoices = [];
      if (!appliedFormMods.includes("SHORT_ARM")) {
        pChoices.push({ label: "⚡ ショートアーム化する（フォーム維持：制球+4・回復+2 / 球速-1）", value: "SHORT_ARM" });
      }
      if (!appliedFormMods.includes("SET_POS")) {
        pChoices.push({ label: "⚖️ 常時セットポジション化する（フォーム維持：制球+3・スタミナ+3 / 球速-1）", value: "SET_POS" });
      }
      if (curForm === "OVER") {
        pChoices.push({ label: "🎯 スリークォーターへ少し下げる（変化球+3・制球+3 / 球速-2）", value: "TQ_DROP" });
        pChoices.push({ label: "🌀 サイドスローに転向する（変化球+5・制球+5・回復+2 / 球速-4）", value: "SIDE" });
        pChoices.push({ label: "🌊 アンダースローに転向する（変化球+7・制球+6 / 球速-7・初見殺し獲得）", value: "UNDER" });
      } else if (curForm === "THREE_QUARTER") {
        pChoices.push({ label: "🌀 サイドスローに転向する（変化球+5・制球+5・回復+2 / 球速-4）", value: "SIDE" });
        pChoices.push({ label: "🌊 アンダースローに転向する（変化球+7・制球+6 / 球速-7・初見殺し獲得）", value: "UNDER" });
      } else if (curForm === "SIDE") {
        pChoices.push({ label: "🌊 アンダースローへさらに下げる（変化球+6・制球+5 / 球速-5）", value: "UNDER" });
        if (formScene !== "VETERAN") {
          pChoices.push({ label: "🔥 スリークォーターへ腕を上げる（球速+3・スタミナ+2 / 制球-2・変化球-1）", value: "THREE_QUARTER" });
        }
      } else {
        // UNDER
        if (formScene !== "VETERAN") {
          pChoices.push({ label: "🔥 スリークォーターへ腕を上げる（球速+3・スタミナ+2 / 制球-2・変化球-1）", value: "THREE_QUARTER" });
        }
      }
      pChoices.push({ label: "🛡️ 従来のフォームを貫く（現状維持）", value: "keep" });

      const formChoice = await triggerEvent({
        title: sceneTitle,
        text: `${sceneIntro}
フォーム改造に踏み切りますか？
※フォーム転向（腕の角度変更）に成功した場合、初年度は適応期間として制球にわずかなブレが生じます。`,
        choices: pChoices
      });

      if (formChoice === "SHORT_ARM") {
        if (!Array.isArray(player._appliedFormMods)) player._appliedFormMods = [];
        if (!player._appliedFormMods.includes("SHORT_ARM")) player._appliedFormMods.push("SHORT_ARM");
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ control: 4, recovery: 2, velocity: -1 }, true, "FORM");
        const msg = res.tier === "GREAT"
          ? `ショートアーム化が完璧にハマった！リリースの再現性と腕のキレが劇的に向上し、連投にも耐えるフォームを確立した！（${res.text}）`
          : (res.tier === "FAIL"
            ? `ショートアーム化に挑んだがテイクバックのタイミングが合わず、バランスを崩してしまった…。（${res.text}）`
            : `無駄を省いたショートアーム投法へ改造し、制球力と負担軽減を手に入れた！（${res.text}）`);
        await showEventResultModal(`⚡ ショートアーム化【${res.tierLabel}】`, msg, res.tier);
        eventLog += `<span style="color: #805ad5; font-weight: bold;">⚡ 【フォーム改造：${res.tierLabel}】 ショートアーム投法へ改造！（${res.text}）</span><br>`;
        recordCareerHighlight(`⚡ オフにショートアーム投法へフォーム改造（${res.tierLabel}）。`);
      } else if (formChoice === "SET_POS") {
        if (!Array.isArray(player._appliedFormMods)) player._appliedFormMods = [];
        if (!player._appliedFormMods.includes("SET_POS")) player._appliedFormMods.push("SET_POS");
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ control: 3, stamina: 3, velocity: -1 }, true, "FORM");
        const msg = res.tier === "GREAT"
          ? `常時セットポジション化が完璧に噛み合った！無駄な力みが消え、抜群の制球力と長いイニングを投げ抜く省エネ投法を確立した！（${res.text}）`
          : (res.tier === "FAIL"
            ? `セットポジション固定に挑んだがリズムが合わず、球の勢いとバランスを崩してしまった…。（${res.text}）`
            : `ワインドアップを廃して常時セットポジションへ改造し、再現性とスタミナ温存力が向上した！（${res.text}）`);
        await showEventResultModal(`⚖️ 常時セットポジション化【${res.tierLabel}】`, msg, res.tier);
        eventLog += `<span style="color: #805ad5; font-weight: bold;">⚖️ 【フォーム改造：${res.tierLabel}】 常時セットポジションへ改造！（${res.text}）</span><br>`;
        recordCareerHighlight(`⚖️ オフに常時セットポジションへフォーム改造（${res.tierLabel}）。`);
      } else if (formChoice === "TQ_DROP") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ breaking: 3, control: 3, velocity: -2 }, true, "FORM");
        if (res.tier === "FAIL") {
          const msg = `スリークォーターへの腕の角度調整を試みたがしっくり来ず、元のオーバースローへ戻した…。（${res.text}）`;
          await showEventResultModal(`🎯 スリークォーター転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🎯 【フォーム転向：${res.tierLabel}】 スリークォーター調整は定着せず元のフォームへ戻した（${res.text}）</span><br>`;
        } else {
          player.pitchForm = "THREE_QUARTER";
          player.formSwitchAdaptYears = 1;
          const msg = res.tier === "GREAT"
            ? `スリークォーターへの微調整が完璧にハマり、キレ味鋭い横変化と抜群の制球力を手に入れた！（${res.text}）`
            : `オーバースローから少し腕を下げてスリークォーターへ転向し、変化球のキレと制球力が向上した！（${res.text}）`;
          await showEventResultModal(`🎯 スリークォーター転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🎯 【フォーム転向：${res.tierLabel}】 スリークォーターへ転向！（${res.text}／来季は適応期間）</span><br>`;
          recordCareerHighlight(`🎯 オーバースローからスリークォーターへフォーム転向（${res.tierLabel}）。`);
        }
      } else if (formChoice === "SIDE") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ breaking: 5, control: 5, recovery: 2, velocity: -4 }, true, "FORM");
        if (res.tier === "FAIL") {
          const msg = `サイドスロー転向に挑んだがフォームが馴染まず、やむなく元のフォームへ戻すことになった…。（${res.text}）`;
          await showEventResultModal(`🌀 サイドスロー転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🌀 【フォーム転向：${res.tierLabel}】 サイドスロー転向は定着せず元のフォームへ戻した（${res.text}）</span><br>`;
        } else {
          player.pitchForm = "SIDE";
          player.formSwitchAdaptYears = 1;
          const msg = res.tier === "GREAT"
            ? `サイドスロー転向が完璧にハマった！打者の手元で大きく曲がる魔球と抜群の制球力を手に入れた！（${res.text}）`
            : `腕を横に振るサイドスローへ転向し、変則の軌道と制球力を手に入れた！（${res.text}）`;
          await showEventResultModal(`🌀 サイドスロー転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🌀 【フォーム転向：${res.tierLabel}】 サイドスローへ転向！（${res.text}／来季は適応期間）</span><br>`;
          recordCareerHighlight(`🌀 サイドスローへフォーム転向（${res.tierLabel}）。`);
        }
      } else if (formChoice === "UNDER") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const deltas = curForm === "SIDE"
          ? { breaking: 6, control: 5, velocity: -5 }
          : { breaking: 7, control: 6, velocity: -7 };
        const res = rollOutcomeAndApplyDeltas(deltas, true, "FORM");
        if (res.tier === "FAIL") {
          const msg = `アンダースロー転向は下半身への負担が大きく馴染まなかったため、元のフォームへ戻した…。（${res.text}）`;
          await showEventResultModal(`🌊 アンダースロー転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🌊 【フォーム転向：${res.tierLabel}】 アンダースロー転向は定着せず元のフォームへ戻した（${res.text}）</span><br>`;
        } else {
          player.pitchForm = "UNDER";
          player.formSwitchAdaptYears = 1;
          const msg = res.tier === "GREAT"
            ? `アンダースロー転向が劇的に噛み合い、地面スレスレから浮き上がる魔球を習得した！（${res.text}）`
            : `希少なアンダースローへ転向し、緩急と変則軌道を武器にする投球スタイルへ生まれ変わった！（${res.text}）`;
          await showEventResultModal(`🌊 アンダースロー転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🌊 【フォーム転向：${res.tierLabel}】 アンダースローへ転向！（${res.text}／来季は適応期間）</span><br>`;
          recordCareerHighlight(`🌊 希少なアンダースローへフォーム転向（${res.tierLabel}）。`);
        }
      } else if (formChoice === "THREE_QUARTER") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ velocity: 3, stamina: 2, control: -2, breaking: -1 }, true, "FORM");
        if (res.tier === "FAIL") {
          const msg = `腕を上げるフォーム改造に挑んだがリリースポイントが定まらず、元のフォームへ戻した…。（${res.text}）`;
          await showEventResultModal(`🔥 スリークォーター転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🔥 【フォーム転向：${res.tierLabel}】 腕上げ転向は定着せず元のフォームへ戻した（${res.text}）</span><br>`;
        } else {
          player.pitchForm = "THREE_QUARTER";
          player.formSwitchAdaptYears = 1;
          const msg = res.tier === "GREAT"
            ? `スリークォーターへの腕上げが劇的に噛み合い、力強いストレートと球持ちを手に入れた！（${res.text}）`
            : `腕の位置を上げてスリークォーターへ転向し、ストレートの球威とスタミナが向上した！（${res.text}）`;
          await showEventResultModal(`🔥 スリークォーター転向【${res.tierLabel}】`, msg, res.tier);
          eventLog += `<span style="color: #805ad5; font-weight: bold;">🔥 【フォーム転向：${res.tierLabel}】 スリークォーターへ転向！（${res.text}／来季は適応期間）</span><br>`;
          recordCareerHighlight(`🔥 スリークォーターへ腕を上げるフォーム転向（${res.tierLabel}）。`);
        }
      } else {
        player.formOfferCooldownYears = 2;
        player.managerTrust = Math.min(100, player.managerTrust + 2);
        eventLog += `<span style="color: #718096;">🛡️ 【フォーム維持】 従来の投球フォームを貫く決断をしました（2年間は再打診なし）。</span><br>`;
      }
    } else if (formScene && !player.isPitcher) {
      const sceneTitle = formScene === "VETERAN"
        ? "🏏 ベテランの延命・打撃フォーム改造"
        : (formScene === "BREAKTHROUGH" ? "🏏 殻を破る打撃フォーム大改造" : "🏏 生き残りを懸けた打撃フォーム大改造");
      const sceneIntro = formScene === "VETERAN"
        ? "年齢とともにスイングの変化を感じ始めた中、打撃コーチから長く現役を続けるためのフォーム改造を提案されました。"
        : (formScene === "BREAKTHROUGH"
          ? "1軍で一定の出場機会を得つつももう一段殻を破りきれない中、打撃コーチから特徴を尖らせるフォーム改造を提案されました。"
          : "1軍の壁に跳ね返され伸び悩む中、打撃コーチから抜本的なフォーム改造を提案されました。");

      const curBatForm = player.currentBatterFormStyle || null;
      const batterFormChoices = [
        { label: "🎯 すり足・ノーステップ打法に改造する（ミート+5・選球眼+4 / パワー-4）", value: "contact_form" },
        { label: "👁️ オープンスタンス打法に改造する（選球眼+6・ミート+2 / パワー-3）", value: "open_stance_form" },
        { label: "💥 フライボール・フルスイング打法に改造する（パワー+6 / ミート-3・走力-1）", value: "power_form" }
      ].filter(c => c.value !== curBatForm);
      batterFormChoices.push({ label: "🛡️ 今のフォームのまま微調整に留める（現状維持）", value: "keep" });
      const formChoice = await triggerEvent({
        title: sceneTitle,
        text: `${sceneIntro}
特徴を尖らせて勝負を懸けますか？`,
        choices: batterFormChoices
      });
      if (formChoice === "contact_form") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ contact: 5, eye: 4, power: -4 }, false, "FORM");
        if (res.tier !== "FAIL") player.currentBatterFormStyle = "contact_form";
        const msg = res.tier === "GREAT"
          ? `ノーステップ打法が劇的にハマり、どんな球も芯で捉える安打製造機へ生まれ変わった！（${res.text}）`
          : (res.tier === "FAIL"
            ? `タイミングの取り方を崩してしまい、打撃の持ち味が消えてしまった…。（${res.text}）`
            : `無駄を省いたすり足・ノーステップ打法へ改造し、確実性と選球眼が大きく向上した！（${res.text}）`);
        await showEventResultModal(`🎯 ノーステップ打法改造【${res.tierLabel}】`, msg, res.tier);
        eventLog += `<span style="color: #805ad5; font-weight: bold;">🎯 【フォーム改造：${res.tierLabel}】 ノーステップ打法へ大改造！（${res.text}）</span><br>`;
        recordCareerHighlight(`🎯 オフにすり足・ノーステップ打法へフォーム改造（${res.tierLabel}）。`);
      } else if (formChoice === "open_stance_form") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ eye: 6, contact: 2, power: -3 }, false, "FORM");
        if (res.tier !== "FAIL") player.currentBatterFormStyle = "open_stance_form";
        const msg = res.tier === "GREAT"
          ? `オープンスタンス打法が劇的にハマった！両目でボールを長く見極め、驚異の出塁マシンへ進化した！（${res.text}）`
          : (res.tier === "FAIL"
            ? `スタンスを開きすぎて踏み込みが甘くなり、打撃のバランスを崩してしまった…。（${res.text}）`
            : `オープンスタンスへ改造して球の見やすさが格段に上がり、選球眼と粘り強さが向上した！（${res.text}）`);
        await showEventResultModal(`👁️ オープンスタンス打法改造【${res.tierLabel}】`, msg, res.tier);
        eventLog += `<span style="color: #805ad5; font-weight: bold;">👁️ 【フォーム改造：${res.tierLabel}】 オープンスタンス打法へ大改造！（${res.text}）</span><br>`;
        recordCareerHighlight(`👁️ オフにオープンスタンス打法へフォーム改造（${res.tierLabel}）。`);
      } else if (formChoice === "power_form") {
        if (formScene === "VETERAN") player.formChangedVeteranCareer = true; else player.formChangedCareer = true;
        player.formOfferCooldownYears = 3;
        const res = rollOutcomeAndApplyDeltas({ power: 6, contact: -3, speed: -1 }, false, "FORM");
        if (res.tier !== "FAIL") player.currentBatterFormStyle = "power_form";
        const msg = res.tier === "GREAT"
          ? `フライボール打法が完全に開花し、打球角度と飛距離が別次元へ到達した！（${res.text}）`
          : (res.tier === "FAIL"
            ? `大振りが目立ちすぎてしまい、確実性を大きく落としてしまった…。（${res.text}）`
            : `長打力に特化したフライボール打法へ改造し、一発の破壊力を手に入れた！（${res.text}）`);
        await showEventResultModal(`💥 フルスイング打法改造【${res.tierLabel}】`, msg, res.tier);
        eventLog += `<span style="color: #805ad5; font-weight: bold;">💥 【フォーム改造：${res.tierLabel}】 フルスイング打法へ大改造！（${res.text}）</span><br>`;
        recordCareerHighlight(`💥 オフにフライボール・フルスイング打法へフォーム改造（${res.tierLabel}）。`);
      } else {
        player.formOfferCooldownYears = 2;
        player.managerTrust = Math.min(100, player.managerTrust + 2);
        eventLog += `<span style="color: #718096;">🛡️ 【フォーム維持】 現在の打撃フォームを信じて貫く決断をしました（2年間は再打診なし）。</span><br>`;
      }
    }
  }

  // オフシーズンのチーム内ライバル圧力（ドラ1大物ルーキー / 年俸3億円クラス助っ人補強）
  if (!player.isRetired && !player.isIkusei && player.proYear >= 2) {
    const offRankTier = getPlayerRankInfo(player).tier;
    let rankRivalMult = (offRankTier === "SS" || offRankTier === "S")
      ? ((player.age < 32 && (player.managerTrust || 50) >= 70) ? 0.12 : 0.45)
      : (offRankTier === "A" ? 0.75 : 1.35);
    if (player.age >= 32) rankRivalMult = Math.max(0.85, rankRivalMult);
    let rivalPressureProb = 0.08;
    if ((player.lastTeamRank || 3) >= 4) rivalPressureProb += 0.10;
    if (player.age >= 30) rivalPressureProb += 0.08;
    rivalPressureProb *= rankRivalMult;
    if (Math.random() < rivalPressureProb) {
      const isMLB = player.leagueMode === "MLB";
      const beforeR = player.rivalRating || (isMLB ? 68 : 54);
      const isRookie = Math.random() < 0.5;
      const rawNewR = isRookie
        ? Math.min(isMLB ? 84 : 78, Math.max(beforeR + 4, (isMLB ? 69 : 63) + Math.floor(Math.random() * 7)))
        : Math.min(isMLB ? 86 : 80, Math.max(beforeR + 5, (isMLB ? 71 : 66) + Math.floor(Math.random() * 7)));
      const newR = Math.max(beforeR, rawNewR);
      player.rivalRating = newR;
      player.managerTrust = Math.max(22, (player.managerTrust || 50) - 6);
      const newsTitle = isRookie
        ? (isMLB ? "📰 球団ニュース：傘下No.1プロスペクト（同ポジション）昇格！" : "📰 球団ニュース：ドラフト1位の大物ルーキー（同ポジション）入団！")
        : (isMLB ? "📰 球団ニュース：FA市場から同ポジションの大型補強！" : "📰 球団ニュース：年俸3億円クラスの大物助っ人補強！");
      const newsBody = isRookie
        ? (isMLB
          ? `来季に向けて、球団が同ポジション（${player.posName}）のトッププロスペクトをメジャー昇格候補に抜擢しました！激しいポジション争いが予想されます（ライバル評価: ${beforeR} → ${newR} / 監督信頼 -6）。`
          : `来季に向けて、球団が同ポジション（${player.posName}）のドラフト1位・即戦力ルーキーを獲得しました！開幕スタメン・ローテ枠を巡る激しい競争が始まります（ライバル評価: ${beforeR} → ${newR} / 監督信頼 -6）。`)
        : `チーム強化のため、同ポジション（${player.posName}）に大型戦力が加入しました！出場機会や序列を巡る競争が激化します（ライバル評価: ${beforeR} → ${newR} / 監督信頼 -6）。`;
      if (typeof queuePreseasonReportItem === "function") {
        queuePreseasonReportItem({
          section: "team",
          icon: isRookie ? "🌟" : "💣",
          tone: "warn",
          title: newsTitle.replace(/^📰\s*/, ""),
          text: newsBody
        });
      }
      eventLog += `<span style="color: #c53030; font-weight: bold;">${newsTitle}（ライバル評価 ${beforeR} → ${newR}）</span><br>`;
    }
  }

  if (Math.random() * 100 < 1.5) {
    const curves = ["super_early", "early", "normal", "steady", "late", "super_late"];
    const idx = curves.indexOf(player.growthCurve);
    if (idx < curves.length - 1) { 
      player.growthCurve = curves[idx + 1];
      eventLog += `<span style="color: #d69e2e; font-weight: bold; font-size: 14px;">✨ 【覚醒】 プレイスタイルのモデルチェンジに成功し、選手寿命（全盛期）が延びたようです！</span><br>`;
      if (typeof queueNextSeasonHighlight === "function") {
        queueNextSeasonHighlight("プレイスタイル刷新により選手寿命が延長", { month: 3, priority: "S", type: "awakening" });
      }
      await handleSeasonNotificationByPolicy(
        "awakening_notice",
        {
          title: "✨ 【覚醒】選手寿命・全盛期延長！",
          text: "プレイスタイルのモデルチェンジに成功し、選手寿命（全盛期）が延びました！",
          btn: "やったぜ！"
        },
        false
      );
    }
  }

  // 秋季キャンプ・オフ基礎成長（隠れポテンシャル・訳あり急回復ブーストを反映）
  if (!player.isRetired && (player.proYear || 1) <= 6 && player.stats && player.potentials) {
    const campKeys = getStatKeys(player.isPitcher);
    const campJp = getStatNamesJP(player.isPitcher);
    const hiddenMultOff = typeof getProHiddenGrowthMultiplier === "function" ? getProHiddenGrowthMultiplier(player) : 1.0;
    const baseCampChance = Math.min(0.95, 0.36 * hiddenMultOff);
    const campUpLogs = [];
    if (Math.random() < baseCampChance) {
      const mainPoolOff = player.isPitcher ? ["velocity", "breaking", "control", "stamina"] : ["contact", "power", "eye", "speed"];
      const tryCount = hiddenMultOff >= 1.45 ? 2 : 1;
      for (let i = 0; i < tryCount; i++) {
        const pickArr = Math.random() < 0.72 ? mainPoolOff : campKeys;
        const kOff = pickArr[Math.floor(Math.random() * pickArr.length)];
        const curV = player.stats[kOff] || 0;
        const capV = player.potentials[kOff] || 60;
        if (curV < capV) {
          const rawDelta = Math.round(1 * hiddenMultOff);
          const deltaOff = Math.max(1, Math.min(capV - curV, rawDelta + (Math.random() < (hiddenMultOff - 1.0) * 0.5 ? 1 : 0)));
          player.stats[kOff] = Math.min(100, curV + deltaOff);
          campUpLogs.push(`${campJp[kOff] || kOff}+${deltaOff}`);
        }
      }
    }
    if (campUpLogs.length > 0) {
      eventLog += `<span style="color:#047857; font-weight:bold;">🏕️ 【秋季キャンプ・オフ強化】 課題克服に取り組み能力が向上しました！（${campUpLogs.join(" / ")}）</span><br>`;
    }
  }

  // 秋季キャンプ：下位・育成限定の覚醒ブレイクスルー判定（プロ2〜6年目・1キャリア1回）
  if (typeof maybeTriggerUnderdogAwakening === "function") {
    const autumnAwakeRes = await maybeTriggerUnderdogAwakening("AUTUMN_CAMP");
    if (autumnAwakeRes && autumnAwakeRes.triggered && autumnAwakeRes.logHtml) {
      eventLog += autumnAwakeRes.logHtml;
    }
  }

  const proYrOff = player.proYear || 1;
  if (!player._hiddenPotentialRevealed && proYrOff >= 1 && proYrOff <= 2 && (player.hiddenPotential === "PRO_WALL" || player.hiddenPotential === "EARLY_CEILING")) {
    player._hiddenPotentialRevealed = true;
    const wallHint = player.hiddenPotential === "PRO_WALL"
      ? "プロのレベルと期待の大きさに戸惑い、思うように手応えを掴みきれていない様子だ…"
      : "アマチュア時代からの完成度は高い一方、プロでのさらなる上積みにわずかな停滞感も漂う…";
    eventLog += `<span style="color: #718096; font-size: 12.5px;">💭 【プロの壁】 ${wallHint}</span><br>`;
  }
  if (player.hiddenPotential === "PRO_WALL" && proYrOff >= 3 && proYrOff <= 5) {
    const movedEnv = Boolean(player.tradedMidSeasonThisYear || player._tradedViaPetitionThisOffseason);
    const breakProb = movedEnv ? 0.55 : 0.25;
    if (Math.random() < breakProb) {
      player.hiddenPotential = "NONE";
      const breakReason = movedEnv ? "新天地での環境変化をきっかけに" : "試行錯誤の末に";
      eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🔥 【プロの壁を突破！】 ${breakReason}長年苦しんでいたプロの壁をついに突き破り、本来のポテンシャルを発揮できる手応えを掴んだ！</span><br>`;
      if (typeof queueNextSeasonHighlight === "function") {
        queueNextSeasonHighlight("プロの壁を突き破り、本格的な飛躍の兆しを見せる", { month: 3, priority: "A", type: "awakening" });
      }
    }
  }

  // 才能開花イベント（若手・育成・下位指名は起きやすい）
  const hpAwakenBonus = player.hiddenPotential === "SUPER_GEM" ? 3.5 : (player.hiddenPotential === "GEM" ? 1.5 : 0);
  const talentAwakenProb = (player.age <= 26 ? 5.5 : 3.0) + (player.draftRank >= 5 ? 1.5 : 0) + hpAwakenBonus;
  if (Math.random() * 100 < talentAwakenProb) {
    const statsKeys = getStatKeys(player.isPitcher);
    const jpNames = getStatNamesJP(player.isPitcher);
    const targetStat = statsKeys[Math.floor(Math.random() * statsKeys.length)];

    const oldPot = player.potentials[targetStat];
    const awakenCap = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, targetStat, { baseCap: 100, allowAwakening: true }) : 100;
    let newPot = oldPot + Math.floor(Math.random() * 16) + 12;
    if (newPot > awakenCap) newPot = awakenCap;

    if (newPot > oldPot) {
      player.potentials[targetStat] = newPot;
      player.growthRates[targetStat] += 2.0;
      eventLog += `<span style="color: #e53e3e; font-weight: bold; font-size: 14px;">🌟 【才能開花】 自主トレでコツを掴み、「${jpNames[targetStat]}」の隠された才能が目を覚ました！限界値と成長速度が劇的に上昇！</span><br>`;
      if (typeof queueNextSeasonHighlight === "function") {
        queueNextSeasonHighlight(`自主トレで「${jpNames[targetStat]}」の才能が開花`, { month: 3, priority: "S", type: "awakening" });
      }
      await handleSeasonNotificationByPolicy(
        "awakening_notice",
        {
          title: "🌟 【才能開花】限界値＆成長速度UP！",
          text: `自主トレでコツを掴み、「${jpNames[targetStat]}」の隠された才能が目を覚ましました！\n限界値: ${oldPot} ➔ ${newPot} / 成長速度が劇的に上昇！`,
          btn: "最高だ！"
        },
        false
      );
      if (typeof revealHiddenPotentialIfEligible === "function") {
        const revAw = revealHiddenPotentialIfEligible(player, "AWAKENING");
        if (revAw && revAw.logHtml) eventLog += revAw.logHtml;
      }
      if (player.hiddenPotential === "PRO_WALL") {
        player.hiddenPotential = "NONE";
        eventLog += `<span style="color: #2b6cb0; font-weight: bold;">🔥 【プロの壁を突破！】 才能の開花とともに、プロ入り以来の停滞感を完全に振り払った！</span><br>`;
      }
    }
  }

  // シーズン実績・怪我・停滞に応じたダイナミック成長限界の変動（ブレイク解放 / 伸び悩み低下）
  if (!player.isRetired && player.potentials && lastSeasonStats) {
    const dynKeys = getStatKeys(player.isPitcher);
    const dynJp = getStatNamesJP(player.isPitcher);
    const hasTitleDyn = Array.isArray(lastTitles) && lastTitles.length > 0;
    const seasonWarDyn = typeof getSeasonTotalWAR === "function" ? getSeasonTotalWAR(player, player.calendarYear, player.leagueMode, lastSeasonStats) : 0;
    const isBreakoutSeason = player.age <= 30 && (hasTitleDyn || seasonWarDyn >= 3.2 || player.selectedAllStarThisYear);
    const isHeavyInjuryOrSlump = (player.seasonInjuryGames || 0) >= 50 || ((lastSeasonStats.g || 0) < 20 && player.proYear >= 3 && seasonWarDyn < 0.2);

    if (isBreakoutSeason && Math.random() < 0.34) {
      const mainPool = player.isPitcher ? ["velocity", "breaking", "control", "stamina"] : ["contact", "power", "eye", "speed"];
      const pickCount = hasTitleDyn ? 2 : 1;
      const lifted = [];
      for (let i = 0; i < pickCount; i++) {
        const k = mainPool[Math.floor(Math.random() * mainPool.length)];
        const oldP = player.potentials[k] || 60;
        const upP = Math.floor(Math.random() * 5) + 4; // +4〜+8
        const dynCap = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 100 }) : 100;
        const nextP = Math.min(dynCap, oldP + upP);
        if (nextP > oldP) {
          player.potentials[k] = nextP;
          lifted.push(`${dynJp[k]}(${oldP}→${nextP})`);
        }
      }
      if (lifted.length > 0) {
        eventLog += `<span style="color:#0f766e; font-weight:bold;">🚀 【ブレイク・限界突破】 今季の飛躍により潜在上限が引き上がりました！（${lifted.join("・")}）</span><br>`;
        recordCareerHighlight(`🚀 シーズンの活躍により潜在能力の限界を突破（${lifted.join("・")}）。`);
      }
      if (typeof revealHiddenPotentialIfEligible === "function") {
        const revBrk = revealHiddenPotentialIfEligible(player, "PERFORMANCE");
        if (revBrk && revBrk.logHtml) eventLog += revBrk.logHtml;
      }
    } else if (isHeavyInjuryOrSlump && Math.random() < 0.28) {
      const physPool = player.isPitcher ? ["velocity", "stamina", "recovery"] : ["speed", "arm", "power"];
      const k = physPool[Math.floor(Math.random() * physPool.length)];
      const oldP = player.potentials[k] || 60;
      const curStatVal = player.stats[k] || 40;
      const downP = Math.floor(Math.random() * 4) + 3; // -3〜-6
      const nextP = Math.max(curStatVal, 26, oldP - downP);
      if (nextP < oldP) {
        player.potentials[k] = nextP;
        eventLog += `<span style="color:#b45309;">📉 【限界の陰り】 故障・停滞の影響で「${dynJp[k]}」の伸びしろがやや狭まったようです…（上限 ${oldP}→${nextP}）。</span><br>`;
      }
    }
  }

  // オフシーズンの精密検査・緊急手術（育成含む全選手対象・来季絶望の可能性）
  const postMedRes = await checkOffseasonMedicalExam(lastSeasonStats, "POST_CONTRACT", 1.0);
  if (postMedRes && postMedRes.log) {
    eventLog += postMedRes.log;
  }
  if (player.isRetired) return eventLog;

  // Ver 4.28: MLB所属選手（日本人メジャーリーガー含む）限定・オフ1タップ「短期海外武者修行（1ヶ月）」
  // 毎年出ないように発生条件を厳格化（マイナー所属 / 27歳以下の若手 / 直近シーズン不振・出場不足・故障明けのみ＆確率判定）
  const _canMlbShortWlBase = !player.isRetired
    && player.leagueMode === "MLB"
    && (player.injuryGamesLeft || 0) === 0
    && player._mlbShortWinterStintDoneYear !== player.calendarYear;
  let _qualifyMlbShortWl = false;
  if (_canMlbShortWlBase) {
    const _isMinorWl = player.mlbRosterStatus === "MINORS";
    const _isYoungWl = (player.age || 25) <= 27;
    const _lastHWl = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
    const _s1Wl = lastSeasonStats || (_lastHWl ? _lastHWl.stats1 : null) || {};
    const _isPWl = Boolean(player.isPitcher);
    const _hadInjWl = (player.seasonInjuryGames || 0) >= 25;
    let _isStruggleOrLowPlayWl = false;
    if (_isPWl) {
      const _ipWl = (_s1Wl.ipOuts || 0) / 3;
      const _gWl = _s1Wl.g || 0;
      const _eraWl = _ipWl > 0 ? ((_s1Wl.er || 0) * 9) / _ipWl : 99;
      _isStruggleOrLowPlayWl = (_gWl < 20 && _ipWl < 45) || (_ipWl >= 15 && _eraWl >= 4.35);
    } else {
      const _abWl = _s1Wl.ab || 0;
      const _hWl = _s1Wl.h || 0;
      const _bbWl = _s1Wl.bb || 0;
      const _tbWl = _hWl + (_s1Wl.b2 || 0) + (_s1Wl.b3 || 0) * 2 + (_s1Wl.hr || 0) * 3;
      const _opsWl = (_abWl + _bbWl > 0 ? (_hWl + _bbWl) / (_abWl + _bbWl) : 0) + (_abWl > 0 ? _tbWl / _abWl : 0);
      _isStruggleOrLowPlayWl = _abWl < 180 || (_abWl >= 60 && _opsWl < 0.690);
    }
    const _wlChance = _isMinorWl ? 0.45 : ((_isStruggleOrLowPlayWl || _hadInjWl) ? 0.40 : (_isYoungWl ? 0.28 : 0));
    if (_wlChance > 0 && Math.random() < _wlChance) {
      _qualifyMlbShortWl = true;
    }
  }
  if (_qualifyMlbShortWl) {
    player._mlbShortWinterStintDoneYear = player.calendarYear;
    const stintPick = await triggerEvent({
      title: "✈️ 【オフ1タップ武者修行】短期海外ウィンターリーグ参戦（1ヶ月）",
      text: "オフの1ヶ月間だけ海外リーグへ短期参戦できます（一瞬で結果が出て能力UP＆サプライズオファーの可能性あり）。",
      choices: [
        { label: "🇦🇺 豪州ABL（1ヶ月）｜守備・制球＆実戦勘UP / NPB・KBOスカウト注目", value: "ABL" },
        { label: "🇩🇴 ドミニカWL（1ヶ月）｜パワー・球速UP / MLB昇格＆逆転アピール（微疲労リスク）", value: "DWL" },
        { label: "🇪🇺 欧州短期リーグ（1ヶ月）｜ミート・変化球＆メンタル回復 / サプライズ移籍枠", value: "EUR" },
        { label: "⏭️ 今回は見送って自主トレに専念する", value: "SKIP" }
      ]
    });

    if (stintPick && stintPick !== "SKIP") {
      const isPSt = Boolean(player.isPitcher);
      const isMinorSt = player.mlbRosterStatus === "MINORS";
      const statUpLogs = [];
      const bumpStat = (key, amt) => {
        if (!player.stats || typeof player.stats[key] !== "number") return;
        const cap = (player.potentials && typeof player.potentials[key] === "number") ? Math.max(player.potentials[key], player.stats[key] + 1) : 99;
        const before = player.stats[key];
        const after = Math.min(99, cap, before + amt);
        if (after > before) {
          player.stats[key] = after;
          statUpLogs.push(`${key}:${before}→${after}`);
        }
      };

      let stintName = "";
      let extraMsg = "";
      if (stintPick === "ABL") {
        stintName = "🇦🇺 豪州ABL（オーストラリアン・ベースボールリーグ）";
        if (isPSt) { bumpStat("control", 2); bumpStat("breaking", 1); }
        else { bumpStat("defense", 2); bumpStat("contact", 1); }
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
        extraMsg = "豪州での実戦登板・出場がNPB/KBOスカウト陣からも高く評価されました！";
      } else if (stintPick === "DWL") {
        stintName = "🇩🇴 ドミニカ・ウィンターリーグ（LIDOM）";
        if (isPSt) { bumpStat("velocity", 2); bumpStat("stamina", 1); }
        else { bumpStat("power", 2); bumpStat("arm", 1); }
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 6);
        extraMsg = "中南米の猛者たちとの真剣勝負で圧倒的なパワー・球威を磨き上げました！";
      } else {
        stintName = "🇪🇺 欧州ウィンター・エキシビション";
        if (isPSt) { bumpStat("breaking", 2); bumpStat("recovery", 2); }
        else { bumpStat("eye", 2); bumpStat("contact", 1); }
        player.fanSupport = Math.min(100, (player.fanSupport || 50) + 5);
        extraMsg = "欧州の温かいファンと伸び伸びプレーし、技術とメンタルが研ぎ澄まされました！";
      }

      // マイナー所属時は低確率でサプライズ移籍オファー（NPB/KBO）
      let surpriseJoined = false;
      if (isMinorSt && Math.random() < (stintPick === "ABL" ? 0.30 : 0.18)) {
        const isJpSt = (player.nationality || "JP") === "JP";
        const targetLgSt = isJpSt ? "NPB" : (Math.random() < 0.60 ? "NPB" : "KBO");
        const poolKeys = targetLgSt === "NPB"
          ? Object.keys(typeof teamsData !== "undefined" ? teamsData : { giants: 1 })
          : Object.keys(typeof kboTeamsData !== "undefined" ? kboTeamsData : { kia: 1 });
        const pickKey = poolKeys[Math.floor(Math.random() * poolKeys.length)] || (targetLgSt === "NPB" ? "giants" : "kia");
        const pickName = targetLgSt === "NPB"
          ? (typeof getTeamDisplayName === "function" ? getTeamDisplayName(pickKey) : pickKey)
          : ((typeof kboTeamsData !== "undefined" && kboTeamsData[pickKey]) ? kboTeamsData[pickKey].name : "KBO球団");
        const offerSalSt = Math.max(3500, Math.round(((typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 55) * 140) / 100) * 100);
        const acceptSurprise = await triggerEvent({
          title: `⚡ 【武者修行サプライズオファー】${targetLgSt}・${pickName}が獲得打診！`,
          text: `${stintName}でのプレーを現地視察していた${targetLgSt}【${pickName}】から電撃オファーが届きました！

・成長成果：${statUpLogs.join(" / ") || "実戦勘UP"}
・提示条件：${targetLgSt} 1軍主力候補 / 単年 年俸${formatMoney(offerSalSt)}円`,
          choices: [
            { label: `✈️ ${pickName}（${targetLgSt}）へ電撃移籍する！（年俸${formatMoney(offerSalSt)}円）`, value: true },
            { label: "✋ オファーを断り、MLB傘下で勝負を続ける", value: false }
          ]
        });
        if (acceptSurprise) {
          player.leagueMode = targetLgSt;
          player.teamKey = pickKey;
          player.salary = offerSalSt;
          player.contractYearsLeft = 1;
          player.isIkusei = false;
          player.mlbRosterStatus = "NONE";
          surpriseJoined = true;
          recordCareerHighlight(`✈️ ${stintName}での活躍が認められ、${targetLgSt}・${pickName}へサプライズ移籍（年俸${formatMoney(offerSalSt)}円）。`);
          eventLog += `<span style="color:#7c3aed; font-weight:bold;">⚡ 【武者修行サプライズ移籍】 ${stintName}から${targetLgSt}・${pickName}へ電撃移籍しました！（${statUpLogs.join(" / ") || "実戦勘UP"}）</span><br>`;
        }
      }

      if (!surpriseJoined) {
        await showAlertModal(
          `✅ ${stintName} 修了！`,
          `1ヶ月間の短期武者修行を完走しました！

・能力アップ：${statUpLogs.join(" / ") || "実戦勘＆コンディションUP"}
・評価：${extraMsg}`,
          "新シーズンへ！"
        );
        eventLog += `<span style="color:#0369a1; font-weight:bold;">✈️ 【短期海外武者修行】 ${stintName}に1ヶ月参戦（${statUpLogs.join(" / ") || "実戦勘UP"}）。</span><br>`;
      }
    }
  }

  // ウインターリーグ派遣イベント（若手＋出場機会の少ない中堅対象 / MLB在籍時は1A・2Aのみ対象）
  const isMlbWlAllowed = player.leagueMode !== "MLB" || (player.mlbRosterStatus === "MINORS" && getMlbMinorLevel(player) !== "3A");
  if (!transferred && !player.isRetired && (player.injuryGamesLeft || 0) === 0 && (player.age || 18) <= 28 && isMlbWlAllowed) {
    const lastHistW = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
    const s1W = lastSeasonStats || (lastHistW ? lastHistW.stats1 : null) || {};
    const s2W = (lastHistW ? lastHistW.stats2 : null) || {};
    const ageW = player.age || 18;
    const proYrW = player.proYear || 1;
    const isP_W = Boolean(player.isPitcher);

    const pa1W = (s1W.ab || 0) + (s1W.bb || 0) + (s1W.hbp || 0) + (s1W.sf || 0);
    const ip1W = (s1W.ipOuts || 0) / 3;
    const g1W = s1W.g || 0;

    // 1軍成績による定着・苦戦判定
    const isAlreadyRegularW = isP_W ? (ip1W >= 100 || g1W >= 35) : (pa1W >= 380);
    let struggedIn1stW = false;
    if (isP_W && (ip1W >= 15 || g1W >= 8)) {
      const era1W = parseFloat(calcPitcherRates(s1W).era);
      if (!isNaN(era1W) && era1W >= 4.20) struggedIn1stW = true;
    } else if (!isP_W && pa1W >= 60) {
      const ops1W = parseFloat(calcRates(s1W).ops) || 0;
      if (ops1W < 0.680) struggedIn1stW = true;
    }

    // 2軍成績による抜擢・期待判定
    let goodFarmW = false;
    if (isP_W && (s2W.ipOuts || 0) >= 30) {
      const era2W = parseFloat(calcPitcherRates(s2W).era);
      if (!isNaN(era2W) && era2W <= 3.20) goodFarmW = true;
    } else if (!isP_W && (s2W.ab || 0) >= 40) {
      const ops2W = parseFloat(calcRates(s2W).ops) || 0;
      if (ops2W >= 0.760) goodFarmW = true;
    }

    // 若手枠（24歳以下・プロ4年目以内） vs 中堅再起枠（25〜28歳・1軍出場少なめ）
    const isYoungTargetW = ageW <= 24 && proYrW <= 4 && !isAlreadyRegularW;
    const isMidLowUsageW = ageW >= 25 && ageW <= 28 && (
      isP_W ? (ip1W < 45 && g1W < 25) : (g1W < 60 && pa1W < 200)
    );

    if (isYoungTargetW || isMidLowUsageW) {
      let wlProb = isYoungTargetW
        ? ((player.isIkusei || proYrW <= 2) ? 0.24 : 0.16)
        : 0.20;

      // ドラフト順位補正（上位期待株ほど球団が派遣枠を用意しやすい）
      const dRankW = Number(player.draftRank);
      const hasTopDraftW = (player.leagueMode === "NPB") && !isNaN(dRankW) && dRankW >= 1 && dRankW <= 2;
      if (player.leagueMode === "NPB" && !isNaN(dRankW) && dRankW >= 1) {
        if (dRankW === 1) wlProb += 0.14;
        else if (dRankW === 2) wlProb += 0.08;
        else if (dRankW === 3) wlProb += 0.03;
      }

      // 1軍・2軍成績補正
      if (goodFarmW) wlProb += 0.12;
      if (struggedIn1stW) wlProb += 0.08;
      wlProb = Math.min(0.55, wlProb);

      if (Math.random() < wlProb) {
        let wlDest;
        if (isMidLowUsageW) {
          // 出場機会が少なかった中堅用：プエルトリコWL
          wlDest = {
            name: "🇵🇷 プエルトリコ・ウインターリーグ（LBPRC）",
            short: "プエルトリコWL",
            games: 20,
            focusKeys: isP_W ? ["velocity", "breaking", "control"] : ["power", "contact", "eye"],
            bg: "#7c3aed",
            reasonTag: "出場機会不足の中堅再起・実戦アピール派遣"
          };
        } else if (Math.random() < 0.52) {
          const _wlYr = player.calendarYear || 2026;
          const _hasAwb = _wlYr >= 2012;
          wlDest = {
            name: _hasAwb ? "🇹🇼 台湾アジア・ウインター・リーグ（AWB）" : "🇺🇸 米国秋季教育リーグ（アリゾナ・フロリダ）",
            short: _hasAwb ? "台湾AWB" : "米国教育L",
            games: 18,
            focusKeys: isP_W ? ["control", "breaking", "recovery"] : ["contact", "eye", "defense"],
            bg: "#0f766e",
            reasonTag: hasTopDraftW ? `ドラフト${dRankW}位期待株の育成派遣` : "若手有望株・実戦強化派遣"
          };
        } else {
          const _wlYr = player.calendarYear || 2026;
          const _hasAbl = _wlYr >= 2010;
          wlDest = {
            name: _hasAbl ? "🇦🇺 オーストラリア・ベースボール・リーグ（ABL）" : "🇺🇸 ハワイ・ウインターベースボール（HWB）",
            short: _hasAbl ? "豪州ABL" : "ハワイWL",
            games: 20,
            focusKeys: isP_W ? ["velocity", "stamina", "breaking"] : ["power", "speed", "arm"],
            bg: "#1d4ed8",
            reasonTag: hasTopDraftW ? `ドラフト${dRankW}位期待株の武者修行` : "若手有望株・武者修行派遣"
          };
        }

        const stayLabelW = player.leagueMode === "NPB" ? "🏠 国内に残り基礎・肉体強化に専念する（主要能力+1）" : "🏠 所属球団に残り基礎・肉体強化に専念する（主要能力+1）";
        const wlChoice = await triggerEvent({
          title: `✈️ ウインターリーグ派遣の打診（${wlDest.short}）`,
          text: `首脳陣から「${wlDest.reasonTag}として【${wlDest.name}】へ派遣したい」と打診がありました。\n\n・参加する：約${wlDest.games}試合の実戦を経て、活躍次第で能力・潜在上限・監督信頼が大きくアップ！\n・残留専念：温暖な環境での実戦は見送り、チームで確実な基礎体力づくり（主要能力+1）を行う。`,
          choices: [
            { label: `✈️ ${wlDest.short}に参戦して武者修行する（${wlDest.games}試合）`, value: "JOIN" },
            { label: stayLabelW, value: "STAY" }
          ]
        });

      if (wlChoice === "JOIN") {
        const wlStats = createStatObject(player.isPitcher);
        const isP = Boolean(player.isPitcher);
        if (isP) {
          const role = player.pitcherRole || "SP";
          const appearances = role === "SP" ? 5 : 9;
          for (let g = 0; g < appearances; g++) {
            processPitcherGame(wlStats, role, true);
          }
        } else {
          for (let g = 0; g < wlDest.games; g++) {
            wlStats.g++;
            const abCnt = Math.random() < 0.35 ? 4 : 3;
            for (let b = 0; b < abCnt; b++) processAtBat(wlStats, true);
            if (player.posKey !== "DH") simulateDefense(0.9, wlStats);
          }
        }

        let wlTier = "NORMAL";
        if (isP) {
          const era = parseFloat(calcPitcherRates(wlStats).era);
          if (!isNaN(era) && era <= 2.40) wlTier = "GREAT";
          else if (!isNaN(era) && era > 4.20) wlTier = "TOUGH";
        } else {
          const br = calcRates(wlStats);
          const ops = parseFloat(br.ops) || 0;
          const avg = parseFloat(br.avg) || 0;
          if (ops >= 0.820 || avg >= 0.310 || ((wlStats.hr || 0) >= 3 && ops >= 0.720)) wlTier = "GREAT";
          else if (ops < 0.620 && avg < 0.220) wlTier = "TOUGH";
        }

        const jpNames = getStatNamesJP(isP);
        const upLogs = [];
        const fKeys = wlDest.focusKeys;
        if (wlTier === "GREAT") {
          const k1 = fKeys[0], k2 = fKeys[1], k3 = fKeys[2];
          addStat(k1, 2); addStat(k2, 2); addStat(k3, 1);
          addPot(k1, 2); addPot(k2, 1);
          upLogs.push(`${jpNames[k1]}+2(潜在+2)`, `${jpNames[k2]}+2(潜在+1)`, `${jpNames[k3]}+1`);
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 8);
          player.fanSupport = Math.min(100, (player.fanSupport || 50) + 4);
          recordCareerHighlight(`✈️ ${wlDest.short}で大活躍し、首脳陣へ強烈にアピール！`);
          if (typeof revealHiddenPotentialIfEligible === "function") {
            const revWl = revealHiddenPotentialIfEligible(player, "PERFORMANCE");
            if (revWl && revWl.logHtml) eventLog += revWl.logHtml;
          }
        } else if (wlTier === "NORMAL") {
          const k1 = fKeys[0], k2 = fKeys[1];
          addStat(k1, 2); addStat(k2, 1);
          addPot(k1, 1);
          upLogs.push(`${jpNames[k1]}+2(潜在+1)`, `${jpNames[k2]}+1`);
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
        } else {
          const k1 = fKeys[0];
          addStat(k1, 1);
          upLogs.push(`${jpNames[k1]}+1`);
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 2);
        }

        let fatigueNote = "";
        if (Math.random() < 0.25) {
          shiftCondition(-1);
          fatigueNote = `<div style="font-size:12px; color:#c53030; margin-top:6px;">⚠️ 冬の連戦による軽い疲労で調子が1段階低下しました。</div>`;
        }

        const evalTitle = wlTier === "GREAT" ? "🔥 ウインターリーグで大ブレイク！" : (wlTier === "NORMAL" ? "⚾ ウインターリーグ完走・手応えあり" : "💦 異国の壁を経験し課題を収穫");
        const wlHtml = `
          <div style="background:${wlDest.bg}; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:8px;">
            <div style="font-size:15px; font-weight:bold;">✈️ ${wlDest.name} 派遣レポート</div>
          </div>
          <div style="font-size:13.5px; font-weight:bold; color:#1e293b; margin-bottom:4px;">${evalTitle}</div>
          ${formatTournamentStatsSummaryHtml(wlStats, isP, `${wlDest.short} 個人成績`)}
          <div style="background:#f0fff4; border:1px solid #9ae6b4; color:#22543d; padding:8px 10px; border-radius:6px; font-size:13px;">
            <b>✨ 成長成果:</b> ${upLogs.join(" / ")}（監督信頼+${wlTier === "GREAT" ? 8 : (wlTier === "NORMAL" ? 4 : 2)}）
          </div>
          ${fatigueNote}
        `;
        await triggerEvent({
          title: `✈️ ${wlDest.short} 結果レポート`,
          html: wlHtml,
          wide: true,
          choices: [{ label: "来季の飛躍へ！", value: true }]
        });
        eventLog += `<span style="color:#0d9488; font-weight:bold;">✈️ 【ウインターリーグ派遣(${wlDest.short})】</span> ${evalTitle}（${upLogs.join("・")}）<br>`;
      } else {
        const jpNames = getStatNamesJP(Boolean(player.isPitcher));
        const baseKey = player.isPitcher ? "stamina" : "contact";
        addStat(baseKey, 1);
        eventLog += `<span style="color:#475569;">🏠 【国内強化専念】 ウインターリーグ派遣を見送り、基礎トレーニングを実施（${jpNames[baseKey]}+1）。</span><br>`;
      }
      }
    }
  }

  // 背番号の「出世変更」打診オフイベント（NPB在籍・支配下・非移籍・現役続行・背番号30以上・1軍主力級活躍時）
  if (!player.isRetired && player.leagueMode === "NPB" && !player.isIkusei && !transferred && !player.declinedUniformUpgrade && !hasUniformChangeEventOnCurrentTeam(player) && !isFaJoinedCurrentTeam(player)) {
    const oldNum = Number(player.uniformNumber || 0);
    const s1Uni = lastSeasonStats || player.current1 || {};
    const paUni = (s1Uni.ab || 0) + (s1Uni.bb || 0) + (s1Uni.hbp || 0) + (s1Uni.sf || 0);
    const ipOutsUni = s1Uni.ipOuts || 0;
    const hasSeasonTitleUni = Array.isArray(lastTitles) && lastTitles.some(t => t && (typeof isMonthlyMvpTitleName !== "function" || !isMonthlyMvpTitleName(t.name)));
    const rankTierUni = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
    const isMainstayActive = (!player.isPitcher && paUni >= 443)
      || (player.isPitcher && ipOutsUni >= 429)
      || hasSeasonTitleUni
      || ["SS", "S", "A"].includes(rankTierUni);
    const curUniYear = player.calendarYear || 2026;
    const lastUniOfferYear = typeof player.lastUniformUpgradeOfferYear === "number" ? player.lastUniformUpgradeOfferYear : null;
    const canOfferTiming = lastUniOfferYear === null || (curUniYear - lastUniOfferYear) >= 3;

    if (oldNum >= 30 && oldNum < 100 && isMainstayActive && canOfferTiming && Math.random() < 0.25) {
      const isLeftyUni = player.throws === "L";
      const rawPosUni = player.posKey || player.pos || "";
      const posKeyUni = player.posKey || (
        player.isPitcher
          ? ((["SP", "RP", "CP"].includes(rawPosUni) ? rawPosUni : null) || player.pitcherRole || "SP")
          : ((["C", "1B", "2B", "3B", "SS", "OF", "DH"].includes(rawPosUni) ? rawPosUni : null) || "OF")
      );
      const STAR_POOLS_UNI = {
        SP_R: [11, 14, 15, 16, 17, 18, 19, 20],
        SP_L: [13, 14, 16, 17, 18, 19, 21, 28, 29],
        RP:   isLeftyUni ? [12, 13, 14, 17, 19, 20, 21, 22, 26, 28, 47] : [12, 13, 14, 17, 19, 20, 22, 26],
        CP:   [11, 14, 19, 20, 22, 24, 30, 39],
        C:    [2, 10, 22, 27, 31, 32, 37],
        "1B": [3, 5, 10, 25, 33, 35, 44, 55],
        DH:   [3, 5, 10, 25, 33, 35, 44, 55],
        "2B": [1, 2, 4, 6, 7, 23, 32],
        "3B": [3, 5, 7, 8, 25, 31, 55],
        SS:   [0, 1, 2, 6, 7, 8, 23],
        OF:   [1, 7, 8, 9, 23, 24, 31, 51]
      };
      const retiredUniSet = new Set(
        typeof getRetiredUniformNumbers === "function" ? getRetiredUniformNumbers(player.teamKey, "NPB") : []
      );
      let poolKeyUni = posKeyUni;
      if (player.isPitcher) {
        poolKeyUni = (posKeyUni === "RP" || posKeyUni === "CP") ? posKeyUni : (isLeftyUni ? "SP_L" : "SP_R");
      }
      const rawStarPool = STAR_POOLS_UNI[poolKeyUni] || (player.isPitcher ? STAR_POOLS_UNI.SP_R : STAR_POOLS_UNI.OF);
      const lowerStarCands = rawStarPool.filter(n => n < 30 && n !== oldNum && !retiredUniSet.has(n));
      const allStarCands = rawStarPool.filter(n => n !== oldNum && !retiredUniSet.has(n));
      const candPoolUni = lowerStarCands.length > 0 ? lowerStarCands : allStarCands;

      if (candPoolUni.length > 0) {
        const newNum = candPoolUni[Math.floor(Math.random() * candPoolUni.length)];
        const uniTeamName = getTeamInfo(player.teamKey)?.name || "球団";
        player.lastUniformUpgradeOfferYear = curUniYear;
        player._uniformUpgradeOfferedYear = curUniYear;
        markUniformChangeEventOnCurrentTeam(player);
        const uniEvTitle = `👕 【背番号出世打診】 ${uniTeamName}から背番号「${newNum}」変更の打診！`;
        const uniDecision = await triggerEvent({
          title: uniEvTitle,
          text: `今季の1軍主力としての活躍が球団首脳陣から高く評価され、${uniTeamName}より${player.isPitcher ? "エース・主力格" : "球団の顔"}を象徴する背番号【${newNum}】への変更が打診されました。\n\n現在の背番号「${oldNum}」から栄光の番号を受け継ぎますか？`,
          choices: [
            { label: `✨ 背番号「${newNum}」を受け継ぐ`, value: "accept" },
            { label: `🛡️ 愛着のある背番号「${oldNum}」を貫く`, value: "decline" }
          ]
        });
        let uniResultText = "";
        if (uniDecision === "accept") {
          player.previousUniformNumber = oldNum;
          player.uniformNumber = newNum;
          player.fanSupport = Math.min(100, (player.fanSupport || 50) + 6);
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
          recordCareerHighlight(`👕 主力としての活躍が認められ、${uniTeamName}の背番号「${oldNum}」から「${newNum}」へ出世変更。`);
          if (typeof triggerCelebrationEffect === "function") {
            triggerCelebrationEffect(`👕 新背番号「${newNum}」襲名！`);
          }
          uniResultText = `${uniTeamName}からの打診を受け入れ、新たな背番号「${newNum}」を背負う決断をした！（ファン支持+6 / 監督信頼+4）`;
          eventLog += `<span style="color:#b45309; font-weight:bold;">👕 【背番号出世変更】</span> ${uniResultText}<br>`;
        } else {
          player.fanSupport = Math.min(100, (player.fanSupport || 50) + 4);
          player.declinedUniformUpgrade = true;
          recordCareerHighlight(`🛡️ 球団からの背番号「${newNum}」変更打診を辞退し、愛着ある背番号「${oldNum}」を貫く。`);
          uniResultText = `球団の厚意に感謝しつつも、これまでのプロ人生を共に歩んだ愛着ある背番号「${oldNum}」を貫くことを選んだ！（ファン支持+4）`;
          eventLog += `<span style="color:#475569; font-weight:bold;">🛡️ 【背番号据置】</span> ${uniResultText}<br>`;
        }
        await showEventResultModal(uniEvTitle, uniResultText);
      }
    }
  }

  if (Math.random() < 0.70) {
    const offPool = offseasonChoiceEvents.filter(e => typeof e.condition !== "function" || e.condition(player));
    const chosenEvPool = offPool.length > 0 ? offPool : offseasonChoiceEvents;
    const lastOffTitle = player && player._lastOffseasonEventTitle;
    const filteredOffPool = (chosenEvPool.length >= 2 && lastOffTitle)
      ? chosenEvPool.filter(e => e && e.title !== lastOffTitle && e.pTitle !== lastOffTitle)
      : chosenEvPool;
    const finalOffPool = filteredOffPool.length > 0 ? filteredOffPool : chosenEvPool;
    const pickedOffEv = finalOffPool[Math.floor(Math.random() * finalOffPool.length)];
    if (player && pickedOffEv && pickedOffEv.title) {
      player._lastOffseasonEventTitle = pickedOffEv.title;
    }
    const ev = formatEventForRole(pickedOffEv);
    const resultLog = await triggerEvent(ev);
    await showEventResultModal(ev.title, resultLog);
    eventLog += `<hr style="border:none; border-top:1px dashed #cbd5e0; margin:8px 0;">`;
    eventLog += `<span style="color:#805ad5; font-weight:bold;">🍂 【オフの決断】${ev.title}</span><br>➔ ${resultLog}<br>`;
  }

  return eventLog;
}

function canVoluntarilyRetireNow() {
  if (typeof player === "undefined" || !player || player.isRetired) return false;
  if (typeof currentPhase !== "undefined" && currentPhase === "amateur") {
    const st = typeof amateur !== "undefined" && amateur ? amateur.stage : "";
    return st === "HS_DECISION" || st === "COLLEGE_DECISION";
  }
  return typeof currentPhase === "undefined" || currentPhase === "pro";
}

async function retireVoluntarily() {
  if (isProcessing || player.isRetired) return;
  if (!canVoluntarilyRetireNow()) {
    const msg = "現在のタイミングでは引退手続きできません。";
    if (typeof pushGameToast === "function") {
      pushGameToast("⛔ 引退不可", msg);
    }
    if (typeof triggerEvent === "function") {
      await triggerEvent({
        title: "⛔ 引退手続き不可",
        text: msg,
        forceShow: true,
        choices: [{ label: "戻る", value: true }]
      });
    } else {
      alert(msg);
    }
    return;
  }
  const isAmateurPhase = typeof currentPhase !== "undefined" && currentPhase === "amateur";
  const maxG = typeof getSeasonGames === "function" ? getSeasonGames() : 143;
  const curG = (player.current1 && player.current1.teamG) || 0;
  const isImmediateRetire = isAmateurPhase || Boolean(player._inOffseasonWrap) || curG >= maxG;

  isProcessing = true;
  setActionButtonsDisabled(true);
  try {
    if (isImmediateRetire) {
      const ok = await showConfirmModal(
        "🎤 現役引退の確認",
        "本当に現役を引退しますか？\n（この決断は取り消せません）",
        "現役を引退する",
        "まだ現役を続ける"
      );
      if (ok) {
        player.retireAtSeasonEnd = false;
        player.isRetired = true;
        await wrapUpSeason(true);
      }
    } else if (player.retireAtSeasonEnd) {
      const cancelRetire = await showConfirmModal(
        "🎤 引退表明の撤回確認",
        "すでに「今季限りでの現役引退」を表明しています。\n引退表明を撤回して、来季も現役を続けますか？",
        "🔥 引退表明を撤回する",
        "💐 今季限りで引退する（維持）"
      );
      if (cancelRetire) {
        player.retireAtSeasonEnd = false;
        const logEl = document.getElementById("gameLog");
        if (logEl) {
          logEl.innerHTML = `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>🔥 【引退表明撤回】</b> 今季限りでの現役引退表明を撤回し、現役続行を決断しました！</div>` + logEl.innerHTML;
        }
        updateUI();
        if (typeof saveGameState === "function") saveGameState("pro");
      }
    } else {
      const ok = await showConfirmModal(
        "💐 今季限りでの現役引退を表明",
        "今季限りで現役を引退しますか？\n（残りシーズンを最後まで戦ったあと、シーズン終了時に引退となります。\n※シーズン終了前であれば再押下で撤回できます）",
        "💐 今季限りで引退する",
        "まだ現役を続ける"
      );
      if (ok) {
        player.retireAtSeasonEnd = true;
        const logEl = document.getElementById("gameLog");
        if (logEl) {
          logEl.innerHTML = `<div style="background:#fffaf0; color:#744210; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #d69e2e;"><b>💐 【引退表明】</b> 今季限りでの現役引退を表明しました。シーズン終了をもって現役引退となります。</div>` + logEl.innerHTML;
        }
        updateUI();
        if (typeof saveGameState === "function") saveGameState("pro");
      }
    }
  } finally {
    isProcessing = false;
    setActionButtonsDisabled(false);
  }
}

/**
 * オフシーズン時の長期スランプ／故障後遺症の解除・持ち越し判定を行う。
 */
function resolveOffseasonSeasonSlump(ctx = {}) {
  if (!player || !player.seasonSlump || player.isRetired) {
    if (player) delete player.slumpEnvBoostPending;
    return "";
  }
  const slump = player.seasonSlump;
  const curStreak = Math.max(1, Number(slump.streak) || 1);
  const baseStick = Math.max(0.05, Math.min(0.95, Number(slump.stickiness) || 0.45));
  const meta = typeof getSeasonSlumpMeta === "function" ? getSeasonSlumpMeta(slump.kind) : null;
  const label = meta ? meta.label : "長期不振";
  const movedYr = (ctx.yearPlayed || player.calendarYear || 2027) + 1;
  const hasEnvChange = Boolean(player.slumpEnvBoostPending)
    || Boolean(ctx.movedTeam)
    || Boolean(player.tradedMidSeasonThisYear)
    || player.lastTeamMovedYear === movedYr;

  const isMlbAdaptMild = slump.kind === "MLB_ADAPTATION_MILD";
  const isMlbAdaptSevere = slump.kind === "MLB_ADAPTATION_SEVERE";
  if (isMlbAdaptMild || isMlbAdaptSevere) {
    delete player.slumpEnvBoostPending;
    // MLBからNPB/KBO/CPBLへ帰国・移籍した場合：環境リセットで高確率解消（残りはフォーム崩れ持ち越し）
    if (player.leagueMode !== "MLB") {
      const instantRate = isMlbAdaptSevere ? 0.60 : 0.80;
      if (Math.random() < instantRate) {
        player.seasonSlump = null;
        player._slumpClearedYear = ctx.yearPlayed || player.calendarYear || 2027;
        const retTxt = `慣れ親しんだ環境へ戻ったことで、${label}の違和感から一気に解放されました！`;
        if (typeof recordCareerHighlight === "function") recordCareerHighlight(`✨ 環境リセットにより${label}から完全脱却。`);
        if (typeof queueNextSeasonHighlight === "function") queueNextSeasonHighlight(`${label}から完全脱却`, { month: 3, priority: "A", type: "promotion" });
        return `<span style="color: #0f766e; font-weight: bold;">✨ 【適応不振解消】 ${retTxt}</span><br>`;
      } else {
        const carryKind = player.isPitcher ? "PIT_COMMAND" : "BAT_CONTACT";
        player.seasonSlump = { kind: carryKind, streak: 1, stickiness: isMlbAdaptSevere ? 0.35 : 0.20 };
        const carryTxt = `MLBの環境自体は離れたものの、アメリカで崩したフォームの違和感が1年目の課題としてわずかに残っています…。`;
        if (typeof recordCareerHighlight === "function") recordCareerHighlight(`🌀 MLB適応不振は抜けたものの、フォーム崩れを帰国1年目へ持ち越し。`);
        return `<span style="color: #b45309; font-weight: bold;">🌀 【フォーム調整持ち越し】 ${carryTxt}</span><br>`;
      }
    }

    // MLB残留時：リーグ自体への不適応のためMLB内移籍ボーナスは極小（+4〜6%）・自動強制解除なし
    let mlbClearProb = isMlbAdaptSevere
      ? Math.max(0.05, (1.0 - baseStick * 0.92) + (curStreak - 1) * 0.04)
      : Math.max(0.10, (1.0 - baseStick * 0.84) + (curStreak - 1) * 0.07);
    if (hasEnvChange) mlbClearProb += isMlbAdaptSevere ? 0.04 : 0.06;
    mlbClearProb = Math.max(0.05, Math.min(isMlbAdaptSevere ? 0.45 : 0.68, mlbClearProb));

    if (Math.random() < mlbClearProb) {
      if (isMlbAdaptSevere && Math.random() < 0.35) {
        player.seasonSlump = { kind: "MLB_ADAPTATION_MILD", streak: 1, stickiness: 0.62 };
        const stepTxt = `深刻な${label}からは一歩抜け出し、光が見え始めましたが、まだ完全な適応途上です。`;
        if (typeof recordCareerHighlight === "function") recordCareerHighlight(`🌤️ ${label}から一歩前進し、適応苦戦（軽度）へ緩和。`);
        return `<span style="color: #1d4ed8; font-weight: bold;">🌤️ 【適応兆し】 ${stepTxt}</span><br>`;
      }
      player.seasonSlump = null;
      player._slumpClearedYear = ctx.yearPlayed || player.calendarYear || 2027;
      const clrTxt = `試行錯誤の末についにメジャーのボールと環境に順応し、${label}（${curStreak}年目）を克服しました！`;
      if (typeof recordCareerHighlight === "function") recordCareerHighlight(`✨ メジャー環境への順応を掴み、${label}（${curStreak}年目）を克服。`);
      if (typeof queueNextSeasonHighlight === "function") queueNextSeasonHighlight(`${label}を克服`, { month: 3, priority: "A", type: "promotion" });
      return `<span style="color: #0f766e; font-weight: bold;">✨ 【MLB適応克服】 ${clrTxt}</span><br>`;
    }

    const nextStreakMlb = curStreak + 1;
    player.seasonSlump = {
      kind: slump.kind,
      streak: nextStreakMlb,
      stickiness: +(Math.max(isMlbAdaptSevere ? 0.45 : 0.25, baseStick - (isMlbAdaptSevere ? 0.03 : 0.04))).toFixed(2)
    };
    if (typeof recordCareerHighlight === "function") {
      recordCareerHighlight(`🌎 ${label}の壁を突破できないままMLB${nextStreakMlb}年目の沼へ突入。`);
    }
    return `<span style="color: #b45309; font-weight: bold;">🌎 【適応不振継続】 オフの調整も噛み合わず、${label}を抱えたまま来季（${nextStreakMlb}年目）を迎えます…。</span><br>`;
  }

  let clearProb = slump.kind === "INJURY_AFTEREFFECT"
    ? (curStreak === 1 ? Math.max(0.18, 0.42 - baseStick * 0.35) : (0.78 + (curStreak - 2) * 0.14))
    : ((1.0 - baseStick * 0.72) + (curStreak - 1) * 0.16);

  if (hasEnvChange) clearProb += 0.38;
  if (curStreak >= 3) clearProb = Math.max(clearProb, 0.94);
  if (curStreak >= 4) clearProb = 1.0;
  clearProb = Math.max(0.08, Math.min(1.0, clearProb));

  delete player.slumpEnvBoostPending;

  if (Math.random() < clearProb) {
    player.seasonSlump = null;
    player._slumpClearedYear = ctx.yearPlayed || player.calendarYear || 2027;
    const reasonTxt = curStreak >= 3
      ? `長いトンネル（${curStreak}年目）を抜け出し、ついに本来の感覚を取り戻しました！`
      : (hasEnvChange
        ? `移籍や配置転換による環境の変化が奏功し、${label}の壁を突破しました！`
        : `オフのフォーム見直しと徹底した調整が噛み合い、${label}から脱出しました！`);
    if (typeof recordCareerHighlight === "function") {
      recordCareerHighlight(
        hasEnvChange
          ? `✨ 環境の変化を転機に${label}（${curStreak}年目）から脱却。`
          : `✨ オフの調整が噛み合い${label}（${curStreak}年目）を克服。`
      );
    }
    if (typeof queueNextSeasonHighlight === "function") {
      queueNextSeasonHighlight(`${label}から脱出`, { month: 3, priority: "A", type: "promotion" });
    }
    if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("slump_change") && typeof pushGameToast === "function") {
      pushGameToast("✨ スランプ脱却！", reasonTxt);
    }
    return `<span style="color: #0f766e; font-weight: bold;">✨ 【スランプ脱却】 ${reasonTxt}</span><br>`;
  }

  const nextStreak = curStreak + 1;
  player.seasonSlump = {
    kind: slump.kind,
    streak: nextStreak,
    stickiness: +(Math.max(0.10, baseStick - 0.08)).toFixed(2)
  };
  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`🌀 ${label}を抜け出せないまま来季（${nextStreak}年目）へ持ち越し。`);
  }
  if (typeof queueNextSeasonHighlight === "function") {
    queueNextSeasonHighlight(`${label}が継続（${nextStreak}年目）`, { month: 3, priority: "A", type: "slump" });
  }
  return `<span style="color: #b45309; font-weight: bold;">🌀 【不振長期化】 オフの試行錯誤も実らず、${label}の違和感を抱えたまま来季（${nextStreak}年目）を迎えます…。</span><br>`;
}

/**
 * シーズン開始前レポートに表示するオフシーズントピックを蓄積する。
 */
function queuePreseasonReportItem(item) {
  if (typeof player === "undefined" || !player || !item || !item.title) return;
  if (!Array.isArray(player._preseasonReportQueue)) player._preseasonReportQueue = [];
  const cleanTitle = String(item.title).trim();
  const cleanText = String(item.text || "").trim();
  const dup = player._preseasonReportQueue.some(x => x && x.title === cleanTitle && x.text === cleanText);
  if (!dup) {
    player._preseasonReportQueue.push({
      section: item.section || "team",
      icon: item.icon || "📰",
      tone: item.tone || "normal",
      title: cleanTitle,
      text: cleanText
    });
  }
}

/**
 * 今季の極端な年次揺らぎの匂わせ・翌季の対策マーク／リバウンド判定・翌季の年次揺らぎ抽選を行う。
 */
function resolveOffseasonSeasonVarianceAndScouting(ctx = {}) {
  if (!player || player.isRetired) return "";
  const yearPlayed = ctx.yearPlayed || player.calendarYear || 2026;
  const nextYear = player._skipOffseasonYearIncrementOnce ? yearPlayed : (yearPlayed + 1);
  const seasonSnap = ctx.seasonSnapshot || {};
  const titlesWon = Array.isArray(ctx.titlesWon) ? ctx.titlesWon : [];
  const playedInMLB = Boolean(ctx.playedInMLB);
  const hadMlbMajorInSeason = Boolean(ctx.hadMlbMajorInSeason);
  const mlbMajorYr = Number(ctx.curMlbMajorYr) || 0;
  let outLog = "";

  // 1. 今季の極端な年次揺らぎ（上下約10%）の匂わせ（終了レポートに表示済みなら重複させない）
  if (!ctx.skipVarianceHintLog && typeof getSeasonVarianceHintNote === "function") {
    const varHint = getSeasonVarianceHintNote(player, seasonSnap);
    if (varHint) {
      outLog += `<span style="color: #475569;">${varHint}</span><br>`;
    }
  }

  // 2. 翌年の対策マーク／リバウンド（1軍・1年限定）の判定
  const prevScouting = player.seasonScouting;
  const wasSlumpCleared = player._slumpClearedYear === yearPlayed;
  const hasActiveSlump = Boolean(player.seasonSlump);
  const faMoveInfo = player._offseasonMajorFaMove;
  delete player._offseasonMajorFaMove;

  const hist = Array.isArray(player.history) ? player.history : [];
  const prevHist = hist.length >= 2 ? hist[hist.length - 2] : null;
  const prevStats1 = (prevHist && prevHist.stats1) ? prevHist.stats1 : null;

  const regularLv = typeof getEstablishedFirstTeamRegularLevel === "function"
    ? getEstablishedFirstTeamRegularLevel(player)
    : 0;
  const isCooldownActive = (player._scoutingMarkCooldownUntilYear || 0) > yearPlayed
    || Boolean(prevScouting && prevScouting.year === yearPlayed && (prevScouting.kind === "MARK_FA" || prevScouting.kind === "MARK_BREAKOUT"));
  const isMlbYr1To2 = playedInMLB && hadMlbMajorInSeason && mlbMajorYr === 1;

  let nextKind = "";
  let hintLog = "";
  let nextHlText = "";

  // A. 大型FA移籍1年目マーク（同一リーグの大型FA移籍を優先）
  if (faMoveInfo && faMoveInfo.year === nextYear && faMoveInfo.league === player.leagueMode) {
    if (faMoveInfo.tier === "MAJOR") {
      nextKind = "MARK_FA";
      hintLog = "🎯 <b>【来季への警戒】</b> 大型FA移籍を受け、新天地では相手バッテリー・首脳陣から一段と厳しいマークを受けそうです。";
      nextHlText = "大型FA移籍1年目として他球団から厳しいマークを受ける";
    } else if (faMoveInfo.tier === "MID" && Math.random() < 0.45) {
      nextKind = "MARK_BREAKOUT";
      hintLog = "🎯 <b>【来季への警戒】</b> FA移籍で新天地に加わり、相手チームの警戒もやや強まっています。";
    }
  }

  // B. 若手〜中堅のブレイク翌年マーク
  if (!nextKind && !hasActiveSlump && !isMlbYr1To2 && !isCooldownActive && regularLv < 2) {
    let isBreakout = false;
    if (player.isPitcher) {
      const ipOuts = seasonSnap.ipOuts || 0;
      const g1 = seasonSnap.g || 0;
      const era = parseFloat(calcPitcherRates(seasonSnap).era);
      const prevIpOuts = prevStats1 ? (prevStats1.ipOuts || 0) : 0;
      const prevEra = prevStats1 ? parseFloat(calcPitcherRates(prevStats1).era) : NaN;
      const jumped = prevIpOuts < 120 || (!isNaN(prevEra) && !isNaN(era) && prevEra - era >= 0.65);
      const enoughUse = ipOuts >= 210 || g1 >= 35;
      isBreakout = enoughUse && !isNaN(era) && (era <= 2.85 || titlesWon.length > 0) && jumped;
    } else {
      const ab = seasonSnap.ab || 0;
      const ops = parseFloat(calcRates(seasonSnap).ops) || 0;
      const prevAb = prevStats1 ? (prevStats1.ab || 0) : 0;
      const prevOps = prevStats1 ? (parseFloat(calcRates(prevStats1).ops) || 0) : 0;
      const jumped = prevAb < 150 || (ops - prevOps >= 0.065);
      isBreakout = ab >= 240 && (ops >= 0.810 || titlesWon.length > 0) && jumped;
    }
    if (isBreakout) {
      nextKind = "MARK_BREAKOUT";
      player._scoutingMarkCooldownUntilYear = yearPlayed + 2;
      hintLog = "🎯 <b>【来季への警戒】</b> 今季の飛躍を受け、来季は相手チームの研究・マークが厳しくなりそうです。";
      nextHlText = "昨季の飛躍を受け相手チームの徹底マークと向き合う";
    }
  }

  // C. リバウンド（衰退期含む全年齢対象：低迷翌年またはスランプ脱出直後）
  if (!nextKind && !hasActiveSlump) {
    let isLowRebound = wasSlumpCleared;
    if (!isLowRebound) {
      if (player.isPitcher) {
        const ipOuts = seasonSnap.ipOuts || 0;
        const g1 = seasonSnap.g || 0;
        const era = parseFloat(calcPitcherRates(seasonSnap).era);
        const prevIpOuts = prevStats1 ? (prevStats1.ipOuts || 0) : 0;
        const prevEra = prevStats1 ? parseFloat(calcPitcherRates(prevStats1).era) : NaN;
        const sharpDrop = prevIpOuts >= 150 && !isNaN(prevEra) && !isNaN(era) && (era - prevEra >= 0.80);
        if ((ipOuts >= 150 || g1 >= 28) && !isNaN(era) && (era >= 4.15 || sharpDrop)) {
          isLowRebound = true;
        }
      } else {
        const ab = seasonSnap.ab || 0;
        const ops = parseFloat(calcRates(seasonSnap).ops) || 0;
        const prevAb = prevStats1 ? (prevStats1.ab || 0) : 0;
        const prevOps = prevStats1 ? (parseFloat(calcRates(prevStats1).ops) || 0) : 0;
        const sharpDrop = prevAb >= 180 && (ops - prevOps <= -0.075);
        if (ab >= 180 && (ops < 0.675 || sharpDrop)) {
          isLowRebound = true;
        }
      }
    }
    if (isLowRebound) {
      nextKind = "REBOUND";
      if (wasSlumpCleared || (prevStats1 && ((player.isPitcher && (prevStats1.ipOuts || 0) >= 150) || (!player.isPitcher && (prevStats1.ab || 0) >= 180)))) {
        hintLog = "🌱 <b>【来季への気配】</b> 今季の悔しさをバネに調整を見直し、来季は一転して伸び伸びと力を発揮できそうな気配です。";
      }
    }
  }

  player.seasonScouting = nextKind ? { year: nextYear, kind: nextKind } : null;
  if (hintLog) {
    outLog += `<span style="color: ${nextKind === "REBOUND" ? "#0f766e" : "#9a3412"};">${hintLog}</span><br>`;
  }
  if (nextHlText && typeof queueNextSeasonHighlight === "function") {
    queueNextSeasonHighlight(nextHlText, { month: 3, priority: "A", type: "normal" });
  }

  // 3. 来季の統計的年次ブレをロール
  if (typeof rollSeasonVariance === "function") {
    player.seasonVariance = rollSeasonVariance({ ...player, calendarYear: nextYear });
  }
  return outLog;
}

/**
 * 日本独立リーグ（JP_INDIE）1シーズン終了時の集計・タイトル・ドラフト/NPB復帰・翌年更新処理
 */
function resolveOffseasonInjuryRecovery(forceJpIndieScale = null) {
  if (!player) return "";
  let recLog = "";
  if (player._offseasonSurgeryApplied) {
    delete player._offseasonSurgeryApplied;
    return recLog;
  }
  if ((player.rehabGamesLeft || 0) > 0) {
    player.rehabGamesLeft = 0;
    recLog += `<span style="color: #0d9488; font-weight: bold;">🩹 【オフ調整完了】 2軍リハビリ期間はオフのキャンプを経て完了しました。</span><br>`;
    if (player._pendingAftereffectCheck) {
      const aeOffR = player._pendingAftereffectCheck;
      delete player._pendingAftereffectCheck;
      if (typeof tryTriggerInjuryAftereffectSlump === "function") {
        const aeOffMsgR = tryTriggerInjuryAftereffectSlump(aeOffR.sev, aeOffR.days);
        if (aeOffMsgR) recLog += `<span style="color: #b45309; font-weight: bold;">${aeOffMsgR}</span><br>`;
      }
    }
    return recLog;
  }
  if ((player.injuryGamesLeft || 0) > 0) {
    const beforeLeft = player.injuryGamesLeft;
    const prevOffSev = player.injurySeverity || "";
    const recScale = forceJpIndieScale !== null
      ? (forceJpIndieScale ? (68 / 143) : (typeof getInjuryDurationScale === "function" ? getInjuryDurationScale(player) : 1.0))
      : (typeof getInjuryDurationScale === "function" ? getInjuryDurationScale(player) : 1.0);
    const fullHealThreshold = Math.max(15, Math.round(50 * recScale));
    const healAmount = Math.max(18, Math.round(55 * recScale));
    if (beforeLeft < fullHealThreshold) {
      player.injuryGamesLeft = 0;
      player.injurySeverity = "";
      player.mlbIlStatus = null;
      player.pendingRehabGames = 0;
      player.pendingRehabTier = "";
      player.conditionIdx = 2;
      recLog += `<span style="color: #0d9488; font-weight: bold;">🏥 【オフ静養・完治】 残り${beforeLeft}試合の怪我（軽傷・中等症）はオフシーズンの治療・静養により完治しました！</span><br>`;
      const tjOffMsg = typeof applyTJRehabBonusIfReady === "function" ? applyTJRehabBonusIfReady() : "";
      if (tjOffMsg) recLog += `<span style="color: #dd6b20; font-weight: bold;">${tjOffMsg}</span><br>`;
      if (typeof tryTriggerInjuryAftereffectSlump === "function") {
        const aeOffLowMsg = tryTriggerInjuryAftereffectSlump(prevOffSev, beforeLeft);
        if (aeOffLowMsg) recLog += `<span style="color: #b45309; font-weight: bold;">${aeOffLowMsg}</span><br>`;
      }
    } else {
      // 重傷はオフ期間の自然回復分（NPB等: 55試合 / 日本独立L: 28試合）を差し引き、長期離脱分は翌年へ持ち越し
      player.injuryGamesLeft = Math.max(0, beforeLeft - healAmount);
      if (player.injuryGamesLeft === 0) {
        player.injurySeverity = "";
        player.mlbIlStatus = null;
        player.conditionIdx = 2;
        recLog += `<span style="color: #0d9488; font-weight: bold;">🏥 【オフ長期リハビリ・完治】 残り${beforeLeft}試合の重傷はオフシーズンの懸命なリハビリにより開幕までに完治しました！</span><br>`;
        const tjOffMsg = typeof applyTJRehabBonusIfReady === "function" ? applyTJRehabBonusIfReady() : "";
        if (tjOffMsg) recLog += `<span style="color: #dd6b20; font-weight: bold;">${tjOffMsg}</span><br>`;
        if ((player.pendingRehabGames || 0) > 0 && typeof startRehabAssignment === "function") {
          player._pendingAftereffectCheck = { sev: prevOffSev || "SEVERE", days: beforeLeft };
          const rMsg = startRehabAssignment("MAJOR");
          if (
            typeof isTwoWayActive === "function"
            && isTwoWayActive(player)
            && typeof hasLeagueDhRule === "function"
            && hasLeagueDhRule(player)
            && !player._twoWayDhOnlyDeclined
            && (player.rehabGamesLeft || 0) > 0
            && typeof isTwoWayElbowShoulderInjury === "function"
            && isTwoWayElbowShoulderInjury(player)
          ) {
            player.twoWayDhOnlyGamesLeft = Math.max(player.twoWayDhOnlyGamesLeft || 0, player.rehabGamesLeft);
          }
          if (rMsg) recLog += `<span style="color: #b45309; font-weight: bold;">${rMsg}</span><br>`;
        } else if (typeof tryTriggerInjuryAftereffectSlump === "function") {
          const aeOffSevMsg = tryTriggerInjuryAftereffectSlump(prevOffSev || "SEVERE", beforeLeft);
          if (aeOffSevMsg) recLog += `<span style="color: #b45309; font-weight: bold;">${aeOffSevMsg}</span><br>`;
        }
      } else {
        recLog += `<span style="color: #b45309; font-weight: bold;">🏥 【オフリハビリ経過】 重傷（残${beforeLeft}試合）はオフの療養で${healAmount}試合分回復し、来季開幕時点で残り${player.injuryGamesLeft}試合となりました。</span><br>`;
      }
    }
  }
  return recLog;
}

async function wrapUpJpIndieSeason(isVoluntaryRetire = false) {
  const isScheduledSeasonEndRetire = Boolean(player && player.retireAtSeasonEnd);
  if (isScheduledSeasonEndRetire) {
    isVoluntaryRetire = true;
    player.retireAtSeasonEnd = false;
  }
  const isP = Boolean(player.isPitcher);
  const c1 = player.current1 || createStatObject(isP);
  let teamInfo = getTeamInfo(player.teamKey);
  let indieProf = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(teamInfo.name) : { league: "独立L", leagueLevel: "MID", leagueLevelLabel: "中堅L", scoutMult: 1.0, overseasBonus: 1.0, champProb: 0.25, growthBonus: 1.0, reqShift: 0 };
  const yearPlayed = player.calendarYear || 2026;
  const agePlayed = player.age || 22;
  const indYearNo = (player.indieYearsInRow || 1);
  const keysAll = getStatKeys(isP);
  const avgStatSeason = keysAll.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / keysAll.length;
  const indieSalPlayed = Math.max(0, Number(player.salary) || 0);
  if (indieSalPlayed > 0) {
    player.totalSalary = (player.totalSalary || 0) + indieSalPlayed;
    player.funds = (typeof getFunds === "function" ? getFunds() : (player.funds || 0)) + indieSalPlayed;
    player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, indieSalPlayed);
  }

  if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];

  // 独立Lタイトル判定（実測成績ベース）
  const indTitles = [];
  let titleBonusPt = 0;
  let summaryText = "";
  let indRecordObj = null;
  let isGoodSeasonPerf = false;
  let isStrongPerf = false;
  let playerContribBoost = 0;

  if (isP) {
    const pr = calcPitcherRates(c1);
    const eraVal = parseFloat(pr.era);
    const ipNum = (c1.ipOuts || 0) / 3;
    const winPct = ((c1.w || 0) + (c1.l || 0)) > 0 ? ((c1.w || 0) / ((c1.w || 0) + (c1.l || 0))) : 0;
    if (ipNum >= 68 && !isNaN(eraVal) && eraVal <= 1.85) { indTitles.push("独立L最優秀防御率"); titleBonusPt += 6; }
    if ((c1.w || 0) >= 9 && winPct >= 0.680) { indTitles.push("独立L最多勝"); titleBonusPt += 6; }
    if ((c1.sv || 0) >= 18) { indTitles.push("独立L最多セーブ"); titleBonusPt += 5; }
    if ((c1.so || 0) >= 95) { indTitles.push("独立L最多奪三振"); titleBonusPt += 5; }
    if (indTitles.length >= 2 || (ipNum >= 75 && !isNaN(eraVal) && eraVal <= 1.50 && (c1.w || 0) >= 10)) {
      indTitles.push("独立LMVP");
      titleBonusPt += 5;
    }
    isGoodSeasonPerf = (c1.ipOuts || 0) >= 120 && !isNaN(eraVal) && eraVal <= 2.90;
    isStrongPerf = indTitles.length > 0 || ((c1.ipOuts || 0) >= 150 && !isNaN(eraVal) && eraVal <= 2.35);
    playerContribBoost = ((c1.ipOuts || 0) >= 60 && !isNaN(eraVal))
      ? Math.max(-6, Math.min(18, (3.40 - eraVal) * 6)) + indTitles.length * 3.5
      : 0;
    summaryText = `${c1.g || 0}登板 ${c1.w || 0}勝${c1.l || 0}敗 ${(c1.sv || 0) > 0 ? `${c1.sv}S ` : ""}${formatInnings(c1.ipOuts)}回 ${c1.so || 0}奪三振 防御率${pr.era}`;
    indRecordObj = {
      category: `日本独立L(${indieProf.league || "JP"})`,
      yearLabel: `${yearPlayed}年(独立${indYearNo}年)`,
      age: agePlayed,
      teamLabel: teamInfo.name,
      g: c1.g || 0, w: c1.w || 0, l: c1.l || 0, sv: c1.sv || 0,
      ipOuts: c1.ipOuts || 0, ipStr: formatInnings(c1.ipOuts),
      so: c1.so || 0, era: pr.era, whip: pr.whip,
      titles: [...indTitles],
      note: indTitles.length > 0 ? indTitles.join("・") : "公式戦完走"
    };
  } else {
    const br = calcRates(c1);
    const avgVal = parseFloat(br.avg) || 0;
    const opsVal = parseFloat(br.ops) || 0;
    const paNum = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    if (paNum >= 180 && avgVal >= 0.350) { indTitles.push("独立L首位打者"); titleBonusPt += 6; }
    if ((c1.hr || 0) >= 15) { indTitles.push("独立L本塁打王"); titleBonusPt += 6; }
    if ((c1.rbi || 0) >= 54) { indTitles.push("独立L打点王"); titleBonusPt += 5; }
    if ((c1.sb || 0) >= 26) { indTitles.push("独立L盗塁王"); titleBonusPt += 5; }
    if (indTitles.length >= 2 || (paNum >= 200 && opsVal >= 1.020)) {
      indTitles.push("独立LMVP");
      titleBonusPt += 5;
    }
    isGoodSeasonPerf = ((c1.ab || 0) >= 140 && opsVal >= 0.800)
      || ((c1.ab || 0) >= 120 && (((c1.sb || 0) >= 22 && avgVal >= 0.265) || ((player.stats.defense || 0) >= 68 && avgVal >= 0.260)));
    isStrongPerf = indTitles.length > 0 || ((c1.ab || 0) >= 160 && opsVal >= 0.900);
    playerContribBoost = (c1.ab || 0) >= 80
      ? Math.max(-6, Math.min(18, (opsVal - 0.720) * 32)) + indTitles.length * 3.5
      : 0;
    summaryText = `${c1.g || 0}試 打率${br.avg} ${c1.hr || 0}本 ${c1.rbi || 0}点 ${c1.sb || 0}盗 OPS${br.ops}`;
    indRecordObj = {
      category: `日本独立L(${indieProf.league || "JP"})`,
      yearLabel: `${yearPlayed}年(独立${indYearNo}年)`,
      age: agePlayed,
      teamLabel: teamInfo.name,
      g: c1.g || 0, ab: c1.ab || 0, h: c1.h || 0, hr: c1.hr || 0, rbi: c1.rbi || 0, sb: c1.sb || 0,
      avg: br.avg, ops: br.ops,
      titles: [...indTitles],
      note: indTitles.length > 0 ? indTitles.join("・") : "公式戦完走"
    };
  }

  // 所属リーグ順位判定（成績＋球団力 tier / reqShift ベース）
  const leagueTeamPool = (typeof indieTeamsData !== "undefined" ? Object.values(indieTeamsData) : [])
    .filter(t => t && t.league === indieProf.league);
  const effectiveLeagueTeams = leagueTeamPool.length >= 2
    ? leagueTeamPool
    : [
        { key: player.teamKey, name: teamInfo.name, tier: indieProf.tier || "MID", reqShift: indieProf.reqShift || 0 },
        { key: "RIVAL_A", name: "ライバル球団A", tier: "TOP", reqShift: 1.0 },
        { key: "RIVAL_B", name: "ライバル球団B", tier: "MID", reqShift: 0.0 },
        { key: "RIVAL_C", name: "ライバル球団C", tier: "DEV", reqShift: -2.0 }
      ];
  const tierBaseScore = { TOP: 62, MID: 52, DEV: 43 };
  const standingsList = effectiveLeagueTeams.map(t => {
    const isMyTeam = t.key === player.teamKey || t.name === teamInfo.name;
    const base = (tierBaseScore[t.tier || "MID"] || 52) + (t.reqShift || 0) * 2.4;
    const randVar = Math.random() * 14 - 7;
    const score = base + randVar + (isMyTeam ? playerContribBoost : 0);
    return { team: t, isMyTeam, score };
  }).sort((a, b) => b.score - a.score);
  const leagueRankIdx = standingsList.findIndex(x => x.isMyTeam);
  const leagueRank = leagueRankIdx >= 0 ? leagueRankIdx + 1 : Math.max(1, Math.min(effectiveLeagueTeams.length, 2));
  const leagueTeamCount = effectiveLeagueTeams.length;
  const isLeagueChampion = leagueRank === 1;
  if (isLeagueChampion) {
    const lgChampTitle = `${indieProf.league || "独立L"}優勝`;
    if (!indTitles.includes(lgChampTitle)) indTitles.push(lgChampTitle);
    if (!indRecordObj.titles.includes(lgChampTitle)) indRecordObj.titles.push(lgChampTitle);
    indRecordObj.note = indRecordObj.titles.join("・");
  }

  if (!isVoluntaryRetire || (c1.g || 0) > 0) {
    player.amateurRecords.push(indRecordObj);
    if (typeof amateur !== "undefined" && amateur) {
      if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
      amateur.seasonRecords.push(indRecordObj);
    }
    if (Array.isArray(player.history)) {
      const ovrIndHist = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStatSeason);
      player.history.push({
        year: yearPlayed,
        age: agePlayed,
        leagueMode: "JP_INDIE",
        teamKey: player.teamKey,
        teamName: `${teamInfo.name}(日本独立L)`,
        teamRank: leagueRank,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: player.isIndieTrainee ? "trainee" : "indie",
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: "",
        minorLevelLabel: indieProf.league || "日本独立L",
        salary: player.salary || 0,
        ovr: ovrIndHist,
        statsSnapshot: { ...player.stats },
        stats1: typeof createStatObject === "function" ? createStatObject(isP) : {},
        stats2: { ...c1 },
        titles: [],
        farmTitles: indTitles.map(n => ({ name: n }))
      });
    }
    recordCareerHighlight(`⚾ 日本独立L（${teamInfo.name}・${indieProf.leagueLevelLabel || "中堅L"}・${leagueRank}位）でプレー（${summaryText}${indTitles.length > 0 ? ` / ${indTitles.join("・")}` : ""}）。`);
  }

  if (isVoluntaryRetire) {
    if (isScheduledSeasonEndRetire) {
      const titleBadgeTxtRet = indTitles.length > 0 ? `\n【獲得タイトル】 🏆 ${indTitles.join("・")}` : "";
      await showAlertModal(
        `📊 日本独立L シーズン終了（${teamInfo.name}・${agePlayed}歳）`,
        `【所属】${teamInfo.name}（${indieProf.league || "独立L"}・${indieProf.leagueLevelLabel || "中堅L"} / ${leagueRank}位）\n【今季成績】${summaryText}${titleBadgeTxtRet}\n\n今季限りの引退表明に基づき、シーズン終了をもって現役引退となります。`,
        "🎤 現役引退へ進む"
      );
    }
    if (typeof updateReplayDexFromPlayer === "function") {
      updateReplayDexFromPlayer(player, {
        year: yearPlayed,
        leagueMode: "JP_INDIE",
        teamKey: player.teamKey,
        teamName: teamInfo.name,
        teamRank: leagueRank,
        officialPlayed: Boolean((c1.g || 0) > 0),
        wonChamp: Boolean(isLeagueChampion && (c1.g || 0) > 0),
        seasonTitles: indTitles.map(n => ({ name: n })),
        isRetired: true
      });
    }
    if (typeof recordCareerHighlight === "function") {
      recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）にて現役引退。`);
    }
    player.isRetired = true;
    updateUI();
    processRetirement();
    saveGameState("retired");
    return;
  }

  // シーズン成績サマリー表示
  const titleBadgeTxt = indTitles.length > 0 ? `\n【獲得タイトル】 🏆 ${indTitles.join("・")}` : "";
  await showAlertModal(
    `📊 日本独立L シーズン終了（${teamInfo.name}・${agePlayed}歳）`,
    `【所属】${teamInfo.name}（${indieProf.league || "独立L"}・${indieProf.leagueLevelLabel || "中堅L"}）\n【リーグ順位】 ${leagueRank}位（${leagueTeamCount}球団中）${isLeagueChampion ? " 🏆リーグ優勝！" : ""}\n【今季成績】${summaryText}${titleBadgeTxt}`,
    isLeagueChampion ? "🏆 独立L日本一決定戦(GCS)へ！" : (player.indieOriginType === "AMATEUR" ? "ドラフト会議へ進む" : "オフの進路判定へ")
  );

  let movedToPro = false;
  let acceptedStepUpTransfer = false;
  let seasonEndLog = `<div style="background:#f8fafc; border-left:4px solid #c2410c; padding:10px; border-radius:6px; margin:8px 0;"><b>📊 【日本独立L シーズン終了】 ${teamInfo.name}（${indieProf.league || "独立L"} ${leagueRank}位・${agePlayed}歳）</b><br>成績: ${summaryText}${indTitles.length > 0 ? ` / 🏆${indTitles.join("・")}` : ""}<br>`;
  const wasInjuredBeforeGcs = (player.injuryGamesLeft || 0) > 0;
  const canPlayGcs = !wasInjuredBeforeGcs && ((c1 && c1.g) || 0) > 0;
  const indOffInjuryLog = resolveOffseasonInjuryRecovery(true);
  if (indOffInjuryLog) seasonEndLog += indOffInjuryLog;

  // グランドチャンピオンシップ（GCS：独立リーグ日本一決定戦・3戦2勝先勝）
  let gcsChamp = false;
  let isGcsMvp = false;
  let gcsScoutBonus = 0;
  let proReturnGcsBonus = 0;
  if (isLeagueChampion) {
    const oppPoolGcs = (typeof indieTeamsData !== "undefined" ? Object.values(indieTeamsData) : [])
      .filter(t => t && t.league !== indieProf.league && (t.tier === "TOP" || t.tier === "MID"));
    const preferredOppGcs = oppPoolGcs.filter(t => t.leagueLevel === "HIGH" || t.leagueLevel === "MID");
    const finalOppPool = preferredOppGcs.length > 0 ? preferredOppGcs : oppPoolGcs;
    const gcsOpp = finalOppPool.length > 0
      ? finalOppPool[Math.floor(Math.random() * finalOppPool.length)]
      : { name: "信濃グランセローズ", league: "BCリーグ", tier: "TOP" };
    const tierWinShift = indieProf.tier === "TOP" ? 0.06 : (indieProf.tier === "DEV" ? -0.05 : 0);
    const oppWinShift = gcsOpp.tier === "TOP" ? 0.05 : 0;
    const gcsPlayerImpact = canPlayGcs ? ((avgStatSeason - 50) * 0.008 + (isStrongPerf ? 0.07 : 0)) : 0;
    const gcsWinProb = Math.max(0.36, Math.min(0.74, 0.50 + tierWinShift - oppWinShift + gcsPlayerImpact));

    let gcsW = 0;
    let gcsL = 0;
    let mvpScore = 0;
    const gcsGameLines = [];
    for (let gIdx = 1; gIdx <= 3 && gcsW < 2 && gcsL < 2; gIdx++) {
      const wonGame = Math.random() < gcsWinProb;
      if (wonGame) gcsW++; else gcsL++;
      const winScore = 3 + Math.floor(Math.random() * 5);
      const loseScore = Math.floor(Math.random() * Math.min(winScore, 4));
      const mySc = wonGame ? winScore : loseScore;
      const opSc = wonGame ? loseScore : winScore;
      if (!canPlayGcs) {
        gcsGameLines.push(`第${gIdx}戦：${wonGame ? "○" : "●"} ${mySc}-${opSc}（${wasInjuredBeforeGcs ? "負傷欠場" : "出場なし"}）`);
      } else if (isP) {
        const ipGame = wonGame ? (6 + Math.floor(Math.random() * 3)) : (4 + Math.floor(Math.random() * 3));
        const erGame = wonGame ? Math.floor(Math.random() * 2) : (2 + Math.floor(Math.random() * 3));
        const soGame = Math.max(2, Math.floor(ipGame * (0.7 + Math.random() * 0.6)));
        mvpScore += (wonGame && erGame <= 1 ? 2.2 : 0.8) + (soGame >= 7 ? 0.7 : 0);
        gcsGameLines.push(`第${gIdx}戦：${wonGame ? "○" : "●"} ${mySc}-${opSc}（${ipGame}回 自責${erGame} ${soGame}奪三振）`);
      } else {
        const abGame = 4;
        const hGame = Math.min(4, Math.floor(Math.random() * (wonGame ? 3 : 2)) + (isStrongPerf && Math.random() < 0.55 ? 1 : 0));
        const hrGame = hGame > 0 && Math.random() < (isStrongPerf ? 0.42 : 0.20) ? 1 : 0;
        const rbiGame = hrGame > 0 ? (1 + Math.floor(Math.random() * 2)) : (hGame >= 2 && Math.random() < 0.6 ? 1 : 0);
        mvpScore += hGame * 0.8 + hrGame * 1.6 + rbiGame * 0.5;
        gcsGameLines.push(`第${gIdx}戦：${wonGame ? "○" : "●"} ${mySc}-${opSc}（${abGame}打数${hGame}安打${hrGame > 0 ? ` ${hrGame}本` : ""}${rbiGame > 0 ? ` ${rbiGame}打点` : ""}）`);
      }
    }

    gcsChamp = gcsW === 2;
    isGcsMvp = gcsChamp && canPlayGcs && (mvpScore >= 4.2 || indTitles.includes("独立LMVP"));
    if (gcsChamp) {
      if (!indTitles.includes("独立L日本一(GCS制覇)")) indTitles.push("独立L日本一(GCS制覇)");
      if (!indRecordObj.titles.includes("独立L日本一(GCS制覇)")) indRecordObj.titles.push("独立L日本一(GCS制覇)");
      if (isGcsMvp) {
        if (!indTitles.includes("GCS MVP")) indTitles.push("GCS MVP");
        if (!indRecordObj.titles.includes("GCS MVP")) indRecordObj.titles.push("GCS MVP");
      }
      indRecordObj.note = indRecordObj.titles.join("・");
      player.managerTrust = Math.min(100, (player.managerTrust || 50) + (isGcsMvp ? 10 : 6));
      player.fanSupport = Math.min(100, (player.fanSupport || 50) + (isGcsMvp ? 10 : 6));
      if (player.indieOriginType === "AMATEUR" && typeof amateur !== "undefined" && amateur) {
        gcsScoutBonus = isGcsMvp ? 8 : 5;
        amateur.scoutPoint = (amateur.scoutPoint || 20) + gcsScoutBonus;
      } else {
        proReturnGcsBonus = isGcsMvp ? 0.18 : 0.10;
      }
      recordCareerHighlight(`🏆 ${yearPlayed}年 グランドチャンピオンシップ（GCS）で${gcsOpp.name}を${gcsW}勝${gcsL}敗で破り独立L日本一制覇！${isGcsMvp ? "（GCS MVP受賞）" : ""}`);
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect(isGcsMvp ? "👑 GCS日本一＆MVP獲得！" : "👑 独立L日本一（GCS制覇）！");
      }
      const bonusDetail = player.indieOriginType === "AMATEUR"
        ? `スカウト評価 +${gcsScoutBonus}pt${isGcsMvp ? "（GCS MVPボーナス込）" : ""}`
        : `NPB復帰アピール大幅UP（評価+${Math.round(proReturnGcsBonus * 100)}%）${isGcsMvp ? " / GCS MVPボーナス獲得" : ""}`;
      await showAlertModal(
        `🏆 グランドチャンピオンシップ（GCS）日本一制覇！`,
        `${indieProf.league}王者【${teamInfo.name}】が、他リーグ代表【${gcsOpp.name}（${gcsOpp.league}）】との3戦2勝先勝決戦を ${gcsW}勝${gcsL}敗 で制し、独立リーグ日本一に輝きました！\n\n${gcsGameLines.join("\n")}\n\n${isGcsMvp ? "👑 【GCS MVP 受賞！】 大舞台での圧巻の活躍でシリーズMVPを獲得！\n" : ""}🎁 ボーナス：${bonusDetail}`,
        "日本一の栄冠を胸に次へ進む！"
      );
      seasonEndLog += `<span style="color:#b45309; font-weight:bold;">👑 【GCS日本一制覇！】 ${gcsOpp.name}に${gcsW}勝${gcsL}敗で勝利！${isGcsMvp ? "（GCS MVP受賞）" : ""}</span><br>`;
    } else {
      if (player.indieOriginType === "AMATEUR" && typeof amateur !== "undefined" && amateur) {
        gcsScoutBonus = 1;
        amateur.scoutPoint = (amateur.scoutPoint || 20) + gcsScoutBonus;
      } else {
        proReturnGcsBonus = 0.04;
      }
      recordCareerHighlight(`🥈 ${yearPlayed}年 リーグ優勝を果たしGCS決勝進出（${gcsOpp.name}に${gcsW}勝${gcsL}敗で準優勝）。`);
      await showAlertModal(
        `🥈 グランドチャンピオンシップ（GCS）準優勝`,
        `${indieProf.league}王者として挑んだ独立L日本一決定戦（対 ${gcsOpp.name}）は、${gcsW}勝${gcsL}敗 で惜しくも敗退となりました。\n\n${gcsGameLines.join("\n")}\n\n大舞台での経験がスカウト・球界関係者の目に留まりました！`,
        "次へ進む"
      );
      seasonEndLog += `🥈 【GCS準優勝】 リーグ優勝を果たしGCS進出（${gcsW}勝${gcsL}敗）。<br>`;
    }
  }

  // 下位・中堅L → 上位L（四国IL / BCリーグ）ステップアップ移籍オファー判定用ヘルパー
  const tryOfferStepUpToHighLeague = async () => {
    if (movedToPro || isVoluntaryRetire || player.isRetired) return false;
    if ((indieProf.leagueLevel || "MID") === "HIGH") return false;
    if (!isGoodSeasonPerf && indTitles.length === 0 && !isLeagueChampion) return false;
    const highPool = (typeof indieTeamsData !== "undefined" ? Object.values(indieTeamsData) : [])
      .filter(t => t && t.leagueLevel === "HIGH" && (t.tier === "TOP" || t.tier === "MID"));
    if (highPool.length === 0) return false;
    const preferredPool = (indTitles.length > 0 || isStrongPerf)
      ? highPool.filter(t => t.tier === "TOP")
      : highPool;
    const finalHighPool = preferredPool.length > 0 ? preferredPool : highPool;
    const targetHigh = finalHighPool[Math.floor(Math.random() * finalHighPool.length)];
    const tierTxt = targetHigh.tier === "TOP" ? "強豪" : "中堅上位";
    const accStepUp = await showConfirmModal(
      `⬆️ 上位リーグ（${targetHigh.league}）からのステップアップオファー！`,
      `${indieProf.league}（${indieProf.leagueLevelLabel}）での活躍・実績が評価され、上位リーグ【${targetHigh.league}】の【${targetHigh.name}（${tierTxt}）】からステップアップ移籍オファーが届きました！\n\n・球団特徴：${targetHigh.identity}\n・スカウト注目度倍率：×${(targetHigh.scoutMult || 1.0).toFixed(2)}\n・効果：来季から上位Lでプレーし、NPBスカウト注目度・復帰評価が向上します！`,
      `⬆️ ${targetHigh.name}へステップアップ移籍する！`,
      `🔥 ${teamInfo.name}に残留・他ルートを検討する`
    );
    if (!accStepUp) return false;
    player.teamKey = targetHigh.key;
    player.indieStepUpBoostYears = 2;
    player.managerTrust = Math.min(100, (player.managerTrust || 50) + 8);
    if (!player.isIndieTrainee && (player.salary || 0) < 220) {
      player.salary = Math.min(300, Math.max(150, (player.salary || 140) + 40));
    }
    if (player.indieOriginType === "AMATEUR" && typeof amateur !== "undefined" && amateur) {
      amateur.scoutPoint = (amateur.scoutPoint || 20) + 3;
    }
    recordCareerHighlight(`⬆️ ${indieProf.league}（${teamInfo.name}）での活躍が認められ、上位L【${targetHigh.league}・${targetHigh.name}】へステップアップ移籍！`);
    seasonEndLog += `<span style="color:#0369a1; font-weight:bold;">⬆️ 【上位Lステップアップ移籍！】 ${targetHigh.name}（${targetHigh.league}）へ移籍決定！来季のスカウト注目度が上昇しました。</span><br>`;
    teamInfo = getTeamInfo(player.teamKey);
    indieProf = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(teamInfo.name) : indieProf;
    return true;
  };

  // overseasBonus / 好成績・タイトル連動の海外プロ挑戦選択肢ビルダー＆実行ヘルパー
  const buildIndieOverseasChoices = () => {
    const hcOv = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    if (hcOv === "KR" && player.militaryStatus === "PENDING") return [];
    const ovBonus = indieProf.overseasBonus || 1.0;
    const isLowLgOv = (indieProf.leagueLevel || "MID") === "LOW";
    const isProRetOv = player.indieOriginType === "PRO_RETURN" && ((player.career1?.g || 0) >= 20 || (player.career1?.ipOuts || 0) >= 45);
    const ipOv = (c1.ipOuts || 0) / 3;
    const eraOv = isP ? (parseFloat(calcPitcherRates(c1).era) || 9.99) : 9.99;
    const abOv = c1.ab || 0;
    const opsOv = !isP ? (parseFloat(calcRates(c1).ops) || 0) : 0;
    // 独立Lでの圧倒的成績ライン（KBO/CPBLスカウトが直接動くレベル）
    const isEliteKboPerf = isP
      ? (ipOv >= 55 && eraOv <= 1.95 && ((c1.so || 0) >= ipOv * 0.95 || indTitles.length > 0))
      : (abOv >= 150 && opsOv >= 0.960 && ((c1.hr || 0) >= 12 || indTitles.length > 0));
    const isEliteCpblPerf = isP
      ? (ipOv >= 55 && eraOv <= 2.20)
      : (abOv >= 150 && opsOv >= 0.920);
    const isLmbPerf = isP
      ? (ipOv >= 50 && eraOv <= 2.55)
      : (abOv >= 140 && opsOv >= 0.870);
    // 下位独立Lは元NPB1軍実績またはタイトル独占級の超無双以外は海外プロオファー対象外
    if (isLowLgOv && !isProRetOv && !(indTitles.length >= 2 && isEliteKboPerf)) return [];
    const res = [];
    // KBOアジアクォーター枠：元NPB1軍実績＋好成績、または独立L圧倒的成績＋タイトル/GCS制覇
    const kboEligible = (isProRetOv && isGoodSeasonPerf) || (isEliteKboPerf && (indTitles.length > 0 || gcsChamp));
    if (kboEligible) {
      let kboProb = (isProRetOv ? 0.14 : 0.06) + (isEliteKboPerf ? 0.06 : 0) + (indTitles.length > 0 ? 0.04 : 0) + (gcsChamp ? 0.04 : 0);
      kboProb = Math.min(0.26, kboProb * Math.min(1.15, ovBonus));
      if (Math.random() < kboProb) {
        res.push({ label: "🇰🇷 【海外挑戦】KBO・アジアクォーター枠へ挑戦する", value: "kbo" });
      }
    }
    // CPBL洋將枠：元NPB1軍実績＋好成績、または独立L圧倒的成績（タイトル/GCSで微増）
    const cpblEligible = (isProRetOv && isGoodSeasonPerf) || isEliteCpblPerf || (indTitles.length >= 2 && isStrongPerf);
    if (cpblEligible) {
      let cpblProb = (isProRetOv ? 0.15 : 0.07) + (isEliteCpblPerf ? 0.06 : 0) + (indTitles.length > 0 ? 0.04 : 0) + (gcsChamp ? 0.03 : 0);
      cpblProb = Math.min(0.28, cpblProb * Math.min(1.15, ovBonus));
      if (Math.random() < cpblProb) {
        res.push({ label: "🇹🇼 【海外挑戦】CPBL（台湾プロ野球）へ挑戦する", value: "cpbl" });
      }
    }
    // LMB（メキシカンリーグ）
    if (isLmbPerf || (isProRetOv && isGoodSeasonPerf)) {
      let lmbProb = (isProRetOv ? 0.16 : 0.09) + (isStrongPerf ? 0.06 : 0) + (gcsChamp ? 0.04 : 0);
      lmbProb = Math.min(0.28, lmbProb * Math.min(1.15, ovBonus));
      if (Math.random() < lmbProb) {
        res.push({ label: "🇲🇽 【海外挑戦】メキシカンリーグ（LMB）へ挑戦する", value: "lmb" });
      }
    }
    return res;
  };

  const handleIndieOverseasChoice = async (choiceVal) => {
    if (choiceVal === "kbo" || choiceVal === "cpbl") {
      const targetLg = choiceVal === "kbo" ? "KBO" : "CPBL";
      if (player.indieOriginType === "AMATEUR") {
        player.indieOriginType = null;
        player.isIndieTrainee = false;
        player.indieYearsInRow = 0;
        player.isIndieDedicated = false;
        if (typeof enterDirectAsianLeague === "function") {
          await enterDirectAsianLeague(targetLg, agePlayed + 1, "日本独立L");
          return "EXIT_HANDLED";
        }
      }
      if (typeof enterAsianLeagueMode === "function") {
        const aRes = await enterAsianLeagueMode(targetLg);
        if (aRes && !aRes.retired) {
          movedToPro = true;
          player.indieYearsInRow = 0;
          player.isIndieTrainee = false;
          player.indieOriginType = null;
          player.isIndieDedicated = false;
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
          recordCareerHighlight(`🌏 日本独立L（${teamInfo.name}）での実績を糧に${targetLg}へ海外移籍！`);
          seasonEndLog += `🌏 【海外プロ挑戦！】 ${targetLg}へ移籍しプロキャリアを歩み始めます！</div>`;
          return "MOVED";
        }
      }
    }
    if (choiceVal === "lmb" && typeof simulateMexicanLeague === "function") {
      const lmbRes = await simulateMexicanLeague(agePlayed);
      if (lmbRes && lmbRes.enteredJpIndie) {
        player.calendarYear = (player.calendarYear || yearPlayed) + 1;
        player.age = (player.age || agePlayed) + 1;
        const logElLmbInd = document.getElementById("gameLog");
        if (logElLmbInd) logElLmbInd.innerHTML = seasonEndLog + (lmbRes.log || "") + logElLmbInd.innerHTML;
        updateUI();
        saveGameState("pro");
        return "EXIT_HANDLED";
      }
      if (lmbRes && lmbRes.transferred) {
        player.indieYearsInRow = 0;
        player.isIndieTrainee = false;
        player.indieOriginType = null;
        player.isIndieDedicated = false;
        const logElLmb = document.getElementById("gameLog");
        if (logElLmb) logElLmb.innerHTML = seasonEndLog + (lmbRes.log || "") + logElLmb.innerHTML;
        updateUI();
        saveGameState("pro");
        return "EXIT_HANDLED";
      }
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）での挑戦を終え、現役引退。`);
      }
      player.isRetired = true;
      updateUI();
      processRetirement();
      saveGameState("retired");
      return "EXIT_HANDLED";
    }
    return "NONE";
  };

  if (typeof updateReplayDexFromPlayer === "function") {
    updateReplayDexFromPlayer(player, {
      year: yearPlayed,
      leagueMode: "JP_INDIE",
      teamKey: player.teamKey,
      teamName: teamInfo.name,
      teamRank: leagueRank,
      officialPlayed: Boolean((c1.g || 0) > 0),
      wonChamp: Boolean((isLeagueChampion || gcsChamp) && (c1.g || 0) > 0),
      seasonTitles: indTitles.map(n => ({ name: n }))
    });
  }

  if (player.indieOriginType === "AMATEUR" && player.isIndieDedicated) {
    // 独立リーグの星ルート：選手兼任コーチ就任＆独立L通算記録・レジェンド表彰
    if (!player.indiePlayerCoach && (agePlayed >= 29 || indYearNo >= 5)) {
      player.indiePlayerCoach = true;
      player.salary = Math.max(240, (player.salary || 180) + 60);
      player.managerTrust = Math.min(100, (player.managerTrust || 50) + 12);
      player.fanSupport = Math.min(100, (player.fanSupport || 50) + 8);
      if (!indTitles.includes("選手兼任コーチ")) indTitles.push("選手兼任コーチ");
      if (!indRecordObj.titles.includes("選手兼任コーチ")) indRecordObj.titles.push("選手兼任コーチ");
      indRecordObj.note = indRecordObj.titles.join("・");
      if (typeof amateur !== "undefined" && amateur && Array.isArray(amateur.indTitles) && !amateur.indTitles.includes("選手兼任コーチ")) {
        amateur.indTitles.push("選手兼任コーチ");
      }
      recordCareerHighlight(`📋 ${agePlayed}歳・独立L ${indYearNo}年目に【${teamInfo.name}】の選手兼任コーチに就任！`);
      await showAlertModal(
        `📋 【独立Lの星】選手兼任コーチ就任！`,
        `${teamInfo.name}での長年の功績とリーダーシップが認められ、来季より「選手兼任コーチ」に就任することが決定しました！\n（年俸アップ：${formatMoney(player.salary)}円 / 信頼度+12 / ファン支持+8）`,
        "後進の指導と現役を両立する！"
      );
      seasonEndLog += `<span style="color:#0f766e; font-weight:bold;">📋 【選手兼任コーチ就任！】 ${teamInfo.name}の柱としてコーチ兼任契約を締結！</span><br>`;
    }

    // 独立L通算記録・レジェンド表彰イベント
    const indieRecs = player.amateurRecords.filter(r => r && String(r.category || "").startsWith("日本独立L"));
    const totIndG = indieRecs.reduce((acc, r) => acc + (r.g || 0), 0);
    if (!Array.isArray(player.indieMilestonesDone)) player.indieMilestonesDone = [];
    const newIndieAwards = [];
    const addIndieMilestone = (id, label) => {
      if (!player.indieMilestonesDone.includes(id)) {
        player.indieMilestonesDone.push(id);
        newIndieAwards.push(label);
      }
    };
    if (totIndG >= 200) addIndieMilestone("INDIE_G200", "独立L通算200試合出場");
    if (totIndG >= 400) addIndieMilestone("INDIE_G400", "独立L通算400試合出場");
    if (isP) {
      const totIndW = indieRecs.reduce((acc, r) => acc + (r.w || 0), 0);
      const totIndSV = indieRecs.reduce((acc, r) => acc + (r.sv || 0), 0);
      const totIndSO = indieRecs.reduce((acc, r) => acc + (r.so || 0), 0);
      if (totIndW >= 30) addIndieMilestone("INDIE_W30", "独立L通算30勝");
      if (totIndW >= 50) addIndieMilestone("INDIE_W50", "独立L通算50勝");
      if (totIndSV >= 50) addIndieMilestone("INDIE_SV50", "独立L通算50セーブ");
      if (totIndSO >= 300) addIndieMilestone("INDIE_SO300", "独立L通算300奪三振");
    } else {
      const totIndH = indieRecs.reduce((acc, r) => acc + (r.h || 0), 0);
      const totIndHR = indieRecs.reduce((acc, r) => acc + (r.hr || 0), 0);
      const totIndSB = indieRecs.reduce((acc, r) => acc + (r.sb || 0), 0);
      if (totIndH >= 300) addIndieMilestone("INDIE_H300", "独立L通算300安打");
      if (totIndH >= 500) addIndieMilestone("INDIE_H500", "独立L通算500安打");
      if (totIndHR >= 50) addIndieMilestone("INDIE_HR50", "独立L通算50本塁打");
      if (totIndSB >= 100) addIndieMilestone("INDIE_SB100", "独立L通算100盗塁");
    }
    if (!player.indieLegendAwarded && (indYearNo >= 6 || agePlayed >= 32)) {
      player.indieLegendAwarded = true;
      newIndieAwards.push("独立リーグ・レジェンド特別表彰");
      player.fanSupport = Math.min(100, (player.fanSupport || 50) + 10);
      player.funds = getFunds() + 50;
    }
    if (newIndieAwards.length > 0) {
      newIndieAwards.forEach(lbl => {
        if (typeof amateur !== "undefined" && amateur && Array.isArray(amateur.indTitles) && !amateur.indTitles.includes(lbl)) {
          amateur.indTitles.push(lbl);
        }
        recordCareerHighlight(`🌟 独立L通算記録・レジェンド表彰：『${lbl}』を達成！`);
      });
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect(`🌟 独立L金字塔！（${newIndieAwards[0]}）`);
      }
      await showAlertModal(
        `🌟 独立L通算記録・レジェンド表彰！`,
        `独立リーグの顔として積み上げた実績が称えられ、以下の通算記録・特別表彰を受賞しました！\n\n🏆 ${newIndieAwards.join("\n🏆 ")}\n（通算${totIndG}試合出場 / 独立L ${indYearNo}年目）`,
        "レジェンドとして胸を張る！"
      );
      seasonEndLog += `<span style="color:#b45309; font-weight:bold;">🌟 【独立Lレジェンド表彰】 ${newIndieAwards.join("・")} を受賞！</span><br>`;
    }

    acceptedStepUpTransfer = await tryOfferStepUpToHighLeague();
    if (!acceptedStepUpTransfer) {
      const dedChoices = [
        { label: `🔥 来季（${agePlayed + 1}歳）も【${teamInfo.name}】の星として現役続行する`, value: "continue" }
      ];
      if (agePlayed <= 33) {
        buildIndieOverseasChoices().forEach(oc => dedChoices.push(oc));
      }
      const ovrDed = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStatSeason);
      const hardAgeLimitDed = player.indiePlayerCoach ? 46 : 43;
      const recAgeDed = player.indiePlayerCoach ? 38 : 35;
      const shouldRecommendIndieRetire = agePlayed >= hardAgeLimitDed
        || (agePlayed >= recAgeDed && (ovrDed <= 38 || (agePlayed >= recAgeDed + 3 && ovrDed <= 44)) && Math.random() < (agePlayed >= recAgeDed + 4 ? 0.80 : 0.48));
      if (shouldRecommendIndieRetire) {
        const isHardLimitDed = agePlayed >= hardAgeLimitDed || ovrDed <= 25;
        const retireMsgDed = player.indiePlayerCoach
          ? `【${teamInfo.name}】のレジェンド・選手兼任コーチとして長年チームを支え続けてきましたが、${agePlayed}歳（OVR:${ovrDed}）を迎え、球団から「来季は専任コーチとして後進を育ててほしい」と功労者としての引退勧告を受けました。`
          : `【${teamInfo.name}】の独立リーグの星として戦い抜いてきましたが、${agePlayed}歳（OVR:${ovrDed}）を迎え、球団から世代交代と功労を称える引退勧告（球団スタッフ・指導者ポスト打診）を受けました。`;
        let acceptIndieRec = true;
        if (!isHardLimitDed) {
          const recChoiceDed = await triggerEvent({
            title: `🎖️ 独立球団からの功労者・引退勧告（${agePlayed}歳）`,
            text: retireMsgDed,
            choices: [
              { label: "💐 引退勧告を受け入れ、独立リーグの星としてユニフォームを脱ぐ", value: "accept" },
              { label: `🔥 「まだグラウンドでやれる！」と引退勧告を固辞し、来季（${agePlayed + 1}歳）も現役続行する`, value: "refuse" }
            ]
          });
          acceptIndieRec = recChoiceDed !== "refuse";
        } else {
          await showAlertModal(`🎖️ 独立球団からの功労者・引退勧告（${agePlayed}歳）`, retireMsgDed, "ユニフォームを脱ぐ");
        }
        if (acceptIndieRec) {
          recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}から功労者として引退勧告を受け、独立リーグ現役生活に幕を下ろす。`);
          player.isRetired = true;
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
        recordCareerHighlight(`🔥 ${agePlayed}歳で${teamInfo.name}からの引退勧告を固辞し、独立リーグの星として現役続行を決断。`);
      }
      dedChoices.push({ label: "💐 独立リーグのレジェンドとして現役を引退する", value: "retire" });
      const dedRetChoice = await triggerEvent({
        title: `🌟 独立リーグの星・オフ進路選択（${agePlayed}歳）`,
        text: `【${teamInfo.name}】の顔・独立リーグのレジェンドとしてプレーを続けています。\n来季の進路を選択してください。`,
        choices: dedChoices
      });
      const ovStatusDed = await handleIndieOverseasChoice(dedRetChoice);
      if (ovStatusDed === "EXIT_HANDLED") return;
      if (ovStatusDed !== "MOVED") {
        if (dedRetChoice !== "continue") {
          if (typeof recordCareerHighlight === "function") {
            recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}の「独立リーグの星」として現役引退。`);
          }
          player.isRetired = true;
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
        seasonEndLog += `🌟 独立リーグの星として来季も${teamInfo.name}でプレーします。</div>`;
      }
    } else {
      seasonEndLog += `🌟 上位リーグの${teamInfo.name}で独立リーグの星として現役を続けます。</div>`;
    }
  } else if (player.indieOriginType === "AMATEUR" && typeof amateur !== "undefined" && amateur) {
    const isLowLg = (indieProf.leagueLevel || "MID") === "LOW";
    const paInd = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    const avgInd = !isP ? (parseFloat(calcRates(c1).avg) || 0) : 0;
    const opsInd = !isP ? (parseFloat(calcRates(c1).ops) || 0) : 0;
    const ipInd = (c1.ipOuts || 0) / 3;
    const eraInd = isP ? (parseFloat(calcPitcherRates(c1).era) || 9.99) : 9.99;
    const isLowLgSuperDom = isP
      ? (ipInd >= 75 && eraInd <= 1.15 && ((c1.so || 0) >= ipInd * 1.05 || (c1.w || 0) >= 9))
      : (paInd >= 140 && (avgInd >= 0.400 || opsInd >= 1.350));
    const basePtInd = isLowLg
      ? (isLowLgSuperDom ? 8 : (indTitles.length > 0 ? 1 : 0))
      : (indTitles.length > 0 ? 4 : (isGoodSeasonPerf ? 2 : 0));
    const stepUpDraftBonus = (player.indieStepUpBoostYears || 0) > 0 ? 3 : 0;
    let specPtInd = 0;
    if (!isP && paInd >= 100 && avgInd >= 0.230) {
      const normPosInd = resolveEvalPosKey(player);
      const isUpMidInd = ["C", "SS", "CF"].includes(normPosInd);
      if ((player.stats.speed || 0) >= 72) specPtInd += 2;
      if ((player.stats.defense || 0) >= 70) specPtInd += isUpMidInd ? 3 : 2;
      specPtInd = Math.min(3, specPtInd);
      if (isLowLg && !isLowLgSuperDom) specPtInd = Math.min(1, specPtInd);
    }
    const addPtInd = Math.round((basePtInd + Math.round(titleBonusPt * (isLowLg && !isLowLgSuperDom ? 0.15 : 0.5))) * (indieProf.scoutMult || 1.0)) + stepUpDraftBonus + specPtInd;
    amateur.scoutPoint = Math.max(12, (amateur.scoutPoint || 20) + addPtInd);
    if (agePlayed >= 24) amateur.scoutPoint = Math.max(12, amateur.scoutPoint - 4);
    indTitles.forEach(t => { if (Array.isArray(amateur.indTitles) && !amateur.indTitles.includes(t)) amateur.indTitles.push(t); });

    const proEntryAge = agePlayed + 1;
    const labelA = amateur.backgroundHistory && amateur.backgroundHistory.includes("社会人") ? "社会人独立L" : (amateur.backgroundHistory && amateur.backgroundHistory.includes("大卒") ? "大卒独立L" : "高卒独立L");
    const effPt = isLowLg
      ? (isLowLgSuperDom ? Math.min(80, amateur.scoutPoint + 6) : Math.max(10, Math.min(24, amateur.scoutPoint - 18)))
      : amateur.scoutPoint;
    let indSnub = getDraftSnubInfo(effPt, labelA, agePlayed);
    if (isLowLg && !isLowLgSuperDom && !indSnub.snubbed) {
      // 下位独立Lでは超絶無双（打率.390+/OPS1.35+、防御率1.15以下）なしでは原則ドラフト指名されない
      if (Math.random() < 0.94) indSnub = { ...indSnub, snubbed: true };
    }

    if (!indSnub.snubbed) {
      const draftEval = calculateDraftEvalPt(labelA, agePlayed);
      const isProven = Boolean(amateur.npbFarmProven || amateur.phoenixProven);
      let willBeIkusei = false;
      if (draftEval.evalPt < 39) willBeIkusei = true;
      else if (draftEval.evalPt <= 48) {
        if (isLowLg || !isProven) willBeIkusei = Math.random() < 0.90;
        else if (draftEval.evalPt < 43) willBeIkusei = Math.random() < 0.55;
      }
      const ovBonusDraft = Math.min(1.15, indieProf.overseasBonus || 1.0);
      const canGetDraftOverseasAlt = !isLowLg && isStrongPerf && (indTitles.length > 0 || gcsChamp);
      const extraDecline = [];
      if (canGetDraftOverseasAlt) {
        const kboDeclineProb = Math.min(0.10, 0.05 * ovBonusDraft + (gcsChamp ? 0.04 : 0));
        const cpblDeclineProb = Math.min(0.14, 0.07 * ovBonusDraft + (indTitles.length > 0 ? 0.05 : 0));
        if (Math.random() < kboDeclineProb) extraDecline.push({ label: "🇰🇷 【海外オファー】指名を辞退してKBOアジア枠へ挑戦する！", value: "kbo" });
        if (Math.random() < cpblDeclineProb) extraDecline.push({ label: "🇹🇼 【海外オファー】指名を辞退してCPBLへ挑戦する！", value: "cpbl" });
      }
      // enterProDraft内で startAge + 1 されるため、ドラフト受験時点の年齢 agePlayed を渡す
      const indDraftRes = await enterProDraft(labelA, agePlayed, willBeIkusei, {
        ikuseiDeclineChoices: (willBeIkusei && proEntryAge < 27)
          ? [{ label: `🔥 育成指名を辞退して【${teamInfo.name}】に残留し、来年の本指名を目指す`, value: "decline_ikusei" }]
          : [],
        extraDeclineChoices: extraDecline
      });
      if (indDraftRes && indDraftRes.drafted) {
        player.indieOriginType = null;
        player.isIndieTrainee = false;
        player.indieYearsInRow = 0;
        if (typeof saveGameState === "function") saveGameState("pro");
        return; // enterProDraft内でNPBセットアップ＆保存済み
      }
      if (indDraftRes && indDraftRes.choice === "kbo") {
        player.indieOriginType = null;
        await enterDirectAsianLeague("KBO", proEntryAge, "独立L→KBO");
        return;
      }
      if (indDraftRes && indDraftRes.choice === "cpbl") {
        player.indieOriginType = null;
        await enterDirectAsianLeague("CPBL", proEntryAge, "独立L→CPBL");
        return;
      }
    } else {
      if (typeof playNpbDraftSnubBroadcast === "function") {
        await playNpbDraftSnubBroadcast({
          stageLabel: indieProf.league || "日本独立L",
          scoutPt: amateur.scoutPoint,
          effPt,
          isLowIndie: isLowLg
        });
      }
      const lowLgSnubNote = (isLowLg && !isLowLgSuperDom)
        ? `\n（※${indieProf.league || "下位独立L"}などの育成・下位リーグからは、打率4割・OPS1.35以上／防御率1.15以下レベルの超絶無双を残さないとNPBスカウトの指名枠には届きにくくなります）`
        : "";
      await showAlertModal("😢 NPBドラフト指名漏れ", `スカウト評価 ${amateur.scoutPoint}pt（実効${effPt}pt）でしたが、今回のドラフト会議では指名がかかりませんでした…。${lowLgSnubNote}`, "今後を決める");
    }

    acceptedStepUpTransfer = await tryOfferStepUpToHighLeague();
    if (acceptedStepUpTransfer) {
      seasonEndLog += `上位リーグの${teamInfo.name}へ移籍し、来季のNPBドラフト指名を狙います。</div>`;
    } else if (agePlayed < 27) {
      const stayChoices = [
        { label: `🔥 来季も【${teamInfo.name}】でプレーし、NPBドラフトを目指す`, value: "continue" }
      ];
      if (typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
        const indScoutPtA = (typeof amateur !== "undefined" && amateur && typeof amateur.scoutPoint === "number") ? amateur.scoutPoint : undefined;
        rollNpbFarmExpOffers(player, { route: "AMATEUR", age: agePlayed, scoutPoint: indScoutPtA }).forEach(fo => {
          stayChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
        });
      }
      buildIndieOverseasChoices().forEach(oc => stayChoices.push(oc));
      stayChoices.push({ label: `🌟 【${teamInfo.name}】で独立リーグに専念し、「独立Lの星」を目指す`, value: "dedicate_indie" });
      stayChoices.push({ label: "⚾ 現役を引退する", value: "retire" });
      const stayChoiceA = await triggerEvent({
        title: `🔥 独立リーグ続行・海外挑戦・独立の星・引退（${agePlayed}歳）`,
        text: `【${teamInfo.name}】でもう1年プレーしてNPBドラフトを目指すか、届いているオファー・海外挑戦・独立Lの星・引退から進路を選択できます。`,
        choices: stayChoices
      });
      if (stayChoiceA && typeof stayChoiceA === "object" && stayChoiceA.kind === "npb_farm_exp" && typeof enterNpbFarmExpansionLeague === "function") {
        await enterNpbFarmExpansionLeague(agePlayed + 1, "日本独立L", false, {
          teamKey: stayChoiceA.teamKey,
          salary: stayChoiceA.salary,
          preserveCareer: true,
          nextAge: agePlayed + 1,
          nextYear: yearPlayed + 1,
          forceOriginType: "AMATEUR"
        });
        return;
      }
      if (stayChoiceA === "npb_farm_exp" && typeof enterNpbFarmExpansionLeague === "function") {
        await enterNpbFarmExpansionLeague(agePlayed + 1, "日本独立L", false, {
          preserveCareer: true,
          nextAge: agePlayed + 1,
          nextYear: yearPlayed + 1,
          forceOriginType: "AMATEUR"
        });
        return;
      }
      const ovStatusA = await handleIndieOverseasChoice(stayChoiceA);
      if (ovStatusA === "EXIT_HANDLED") return;
      if (ovStatusA !== "MOVED") {
        if (stayChoiceA === "dedicate_indie") {
          player.isIndieDedicated = true;
          recordCareerHighlight(`🌟 NPBドラフト挑戦に区切りをつけ、${teamInfo.name}の「独立リーグの星」として独立L専念を決意！`);
          await showAlertModal("🌟 独立リーグの星ルート突入！", `【${teamInfo.name}】の顔・独立リーグの星として現役を続けます！\n年齢制限なしで、リーグタイトル独占やグランドチャンピオンシップ制覇を目指しましょう。`, "独立Lのレジェンドへ！");
          seasonEndLog += `🌟 独立リーグの星として${teamInfo.name}での現役専念を決断しました。</div>`;
        } else if (stayChoiceA === "continue") {
          seasonEndLog += `来季も${teamInfo.name}でNPBドラフト指名を狙います。</div>`;
        } else {
          if (typeof recordCareerHighlight === "function") {
            recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）での挑戦に区切りをつけ、現役引退。`);
          }
          player.isRetired = true;
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
      }
    } else {
      const over27Choices = [
        { label: `🌟 【${teamInfo.name}】の「独立Lの星」として現役続行する`, value: "dedicate_indie" }
      ];
      buildIndieOverseasChoices().forEach(oc => over27Choices.push(oc));
      over27Choices.push({ label: "⚾ 現役を引退する", value: "retire" });
      const over27Choice = await triggerEvent({
        title: `🔥 独立L挑戦の区切り（${agePlayed}歳）`,
        text: `${agePlayed}歳を迎え、独立リーグからのNPBドラフト挑戦に一区切りがつきました。\n「独立リーグの星」として独立Lに専念するか、海外プロ挑戦・引退を選択できます。`,
        choices: over27Choices
      });
      const ovStatus27 = await handleIndieOverseasChoice(over27Choice);
      if (ovStatus27 === "EXIT_HANDLED") return;
      if (ovStatus27 !== "MOVED") {
        if (over27Choice === "dedicate_indie") {
          player.isIndieDedicated = true;
          recordCareerHighlight(`🌟 ${agePlayed}歳を機にNPB挑戦に区切りをつけ、${teamInfo.name}の「独立リーグの星」として現役続行を決意！`);
          seasonEndLog += `🌟 独立リーグの星として${teamInfo.name}での現役専念を決断しました。</div>`;
        } else {
          if (typeof recordCareerHighlight === "function") {
            recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）でのNPB挑戦に区切りをつけ、現役引退。`);
          }
          player.isRetired = true;
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
      }
    }
  } else {
    // 元NPB戦力外組：オフのNPB復帰・ステップアップ移籍・KBO/CPBL/LMB海外挑戦判定
    const indOpsR = !isP ? parseFloat(calcRates(c1).ops) : null;
    const indEraR = isP ? parseFloat(calcPitcherRates(c1).era) : null;
    const stepUpProbBoostR = (player.indieStepUpBoostYears || 0) > 0 ? 0.08 : 0;
    const baseOffR = calculateCrossLeagueOfferChance(player, "NPB", {
      eventType: "INDIE_OFFSEASON_OFFER",
      fromLeague: "JP_INDIE",
      month: 11,
      indieOps: (indOpsR !== null && !isNaN(indOpsR)) ? indOpsR : null,
      indieEra: (indEraR !== null && !isNaN(indEraR)) ? indEraR : null,
      indieLeagueLevel: indieProf.leagueLevel || "MID",
      hasIndieTitle: indTitles.length > 0
    }) * Math.min(1.12, indieProf.scoutMult || 1.0);
    const hasGcsOrStepBoostR = proReturnGcsBonus > 0 || stepUpProbBoostR > 0;
    const offProbR = Math.min(hasGcsOrStepBoostR ? 0.42 : 0.35, baseOffR + (proReturnGcsBonus * 0.5) + (stepUpProbBoostR * 0.5));

    if (offProbR > 0 && Math.random() < offProbR) {
      const npbKeysR = Object.keys(teamsData);
      const newKeyR = npbKeysR[Math.floor(Math.random() * npbKeysR.length)];
      const newNameR = (typeof getEraTeamName === "function" ? getEraTeamName(newKeyR) : null) || teamsData[newKeyR].name;
      const isIkuseiRet = (avgStatSeason <= 57 || agePlayed < 30) && Math.random() < 0.65;
      const retSalR = isIkuseiRet ? (Math.round((300 + Math.random() * 300) / 50) * 50) : Math.max(600, Math.min(2500, Math.round((600 + indTitles.length * 250 + Math.max(0, avgStatSeason - 48) * 90) / 50) * 50));
      const kindLblR = isIkuseiRet ? "育成選手契約" : "支配下選手契約";
      const accRet = await showConfirmModal(
        `🎉 日本独立LからNPB復帰オファー！！`,
        `${teamInfo.name}での活躍が認められ、【${newNameR}】から獲得オファーが届きました！\n\n【成績】 ${summaryText}\n【契約】 ${kindLblR} / 年俸${formatMoney(retSalR)}円`,
        `⚾ ${newNameR}に入団してNPB復帰！`,
        "辞退する"
      );
      if (accRet) {
        movedToPro = true;
        player.indieYearsInRow = 0;
        player.leagueMode = "NPB";
        player.teamKey = newKeyR;
        player.salary = retSalR;
        player.isIkusei = isIkuseiRet;
        player.ikuseiType = isIkuseiRet ? "TRANSFER" : "NONE";
        player.isIndieTrainee = false;
        player.indieOriginType = null;
        player.contractYearsLeft = 0;
        player.managerTrust = isIkuseiRet ? 40 : 54;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: newKeyR,
          leagueMode: "NPB",
          isIkusei: isIkuseiRet,
          isMajorMove: false
        });
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`🔥 日本独立L（${teamInfo.name}）での活躍を経て${newNameR}でNPB復帰（${kindLblR}）。`);
        seasonEndLog += `🚀 【NPB復帰決定！】 ${newNameR}と${kindLblR}（年俸${formatMoney(retSalR)}円）を結びました！</div>`;
      }
    }

    if (!movedToPro) {
      acceptedStepUpTransfer = await tryOfferStepUpToHighLeague();
      if (acceptedStepUpTransfer) {
        seasonEndLog += `上位リーグの${teamInfo.name}へ移籍し、来季のNPB復帰を目指します。</div>`;
      } else {
        const retOverseasChoices = buildIndieOverseasChoices();
        const retFarmExpOffers = typeof rollNpbFarmExpOffers === "function"
          ? rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age: agePlayed })
          : [];
        const maxJpIndieStayYrs = (agePlayed >= 30 ? 1 : 2) + (indTitles.length > 0 ? 1 : 0);
        const canContinueJpIndie = !player.isIndieDedicated && indYearNo < maxJpIndieStayYrs;
        if (canContinueJpIndie || retOverseasChoices.length > 0 || retFarmExpOffers.length > 0) {
          const stayRetChoices = [];
          retFarmExpOffers.forEach(fo => {
            stayRetChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: true }));
          });
          if (canContinueJpIndie) {
            stayRetChoices.push({ label: `🔥 もう1年【${teamInfo.name}】で現役を続ける`, value: "continue" });
          }
          retOverseasChoices.forEach(oc => stayRetChoices.push(oc));
          stayRetChoices.push({ label: "⚾ ユニフォームを脱ぎ、現役を引退する", value: "retire" });
          const stayLimitNote = !canContinueJpIndie
            ? `\n（※元NPB戦力外組の日本独立L在籍上限（${maxJpIndieStayYrs}年）に達したため、同一ルートでの現役続行はできません）`
            : "";
          const stayR = await triggerEvent({
            title: `😢 NPB復帰ならず（独立L ${indYearNo}年目・${agePlayed}歳）`,
            text: `今季オフのNPB12球団からの獲得オファーは届きませんでした…。${stayLimitNote}${retFarmExpOffers.length > 0 ? "\nNPB2軍参加球団から獲得オファーが届いています！" : ""}\n来季の進路を選択してください。`,
            choices: stayRetChoices
          });
          if (stayR && typeof stayR === "object" && stayR.kind === "npb_farm_exp" && typeof enterNpbFarmExpansionLeague === "function") {
            player.indieYearsInRow = 0;
            player.isIndieTrainee = false;
            player.indieOriginType = null;
            await enterNpbFarmExpansionLeague(agePlayed + 1, "日本独立L", true, {
              teamKey: stayR.teamKey,
              salary: stayR.salary,
              preserveCareer: true,
              nextAge: agePlayed + 1,
              nextYear: yearPlayed + 1,
              forceOriginType: "PRO_RETURN"
            });
            return;
          }
          const ovStatusR = await handleIndieOverseasChoice(stayR);
          if (ovStatusR === "EXIT_HANDLED") return;
          if (ovStatusR !== "MOVED") {
            if (stayR !== "continue") {
              if (typeof recordCareerHighlight === "function") {
                recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）での再起挑戦を終え、現役引退。`);
              }
              player.isRetired = true;
              updateUI();
              processRetirement();
              saveGameState("retired");
              return;
            }
            seasonEndLog += `来季も${teamInfo.name}でNPB復帰を目指します。</div>`;
          }
        } else {
          await showAlertModal("😢 NPB復帰断念（現役引退）", `独立リーグで最後まで戦い抜きましたが、NPBからのオファーは届かず現役引退を決断しました。`, "引退を受け入れる");
          if (typeof recordCareerHighlight === "function") {
            recordCareerHighlight(`💐 ${agePlayed}歳で${teamInfo.name}（独立リーグ）でのNPB復帰挑戦を終え、現役引退。`);
          }
          player.isRetired = true;
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
      }
    }
  }

  // オフシーズン時の長期スランプ／故障後遺症の解除・持ち越し判定（独立L）
  if (typeof resolveOffseasonSeasonSlump === "function") {
    const slumpLogInd = resolveOffseasonSeasonSlump({ yearPlayed, movedTeam: Boolean(movedToPro) });
    if (slumpLogInd) seasonEndLog += slumpLogInd;
  }

  // 翌シーズン準備（独立L続行またはNPB/海外復帰後）
  player.calendarYear = yearPlayed + 1;
  player.age = agePlayed + 1;
  if ((player.proYear || 0) > 0) player.proYear = (player.proYear || 0) + 1;
  player.formSwitchAdaptYears = Math.max(0, (player.formSwitchAdaptYears || 0) - 1);
  player.indieStepUpBoostYears = Math.max(0, (player.indieStepUpBoostYears || 0) - 1);
  player.leagueFirstYear = false;
  if (!movedToPro) player.indieYearsInRow = indYearNo + 1;
  player.current1 = createStatObject(isP);
  player.current2 = createStatObject(isP);
  if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.batCurrent1 || player.batCurrent2) {
    player.batCurrent1 = createStatObject(false);
    player.batCurrent2 = createStatObject(false);
  }
  player.batStintBase1 = null;
  player.batStintBase2 = null;
  player._lastSpStartGameIdx = -99;
  player.currentMonthlyStats = [];
  player.seasonInjuryGames = 0;
  player.seasonInjuryNames = [];
  if (typeof syncPotentialsFloor === "function") syncPotentialsFloor(player);
  if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(true);
  else player.seasonHighlights = [];
  // 独立Lでのオフ成長・加齢（潜在上限キャップ＆declineProfile.mods連動）
  if (!movedToPro) {
    const keysG = getStatKeys(isP);
    const mainG = isP ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];
    const jpIndDeclineMods = (player.declineProfile && player.declineProfile.mods) ? player.declineProfile.mods : null;
    keysG.forEach(k => {
      const potCapK = (player.potentials && typeof player.potentials[k] === "number") ? player.potentials[k] : 100;
      if (player.age <= 28) {
        const up = mainG.includes(k) ? (Math.floor(Math.random() * 2) + 1) : (Math.random() < 0.6 ? 1 : 0);
        if ((player.stats[k] || 0) < potCapK) {
          player.stats[k] = Math.min(potCapK, (player.stats[k] || 0) + up);
        }
      } else if (player.age >= 33) {
        const dMod = (jpIndDeclineMods && typeof jpIndDeclineMods[k] === "number") ? jpIndDeclineMods[k] : 1.0;
        const ageStep = Math.max(1, (player.age || 33) - 32);
        const dropProb = Math.min(0.88, (0.28 + ageStep * 0.08) * dMod);
        if (Math.random() < dropProb) {
          player.stats[k] = Math.max(20, (player.stats[k] || 0) - 1);
        }
      }
    });
    const twBatLogInd = applyTwoWayOffseasonBatGrowthAndDecline(player);
    if (twBatLogInd) seasonEndLog += twBatLogInd;
  }
  const logEl = document.getElementById("gameLog");
  if (logEl) logEl.innerHTML = seasonEndLog + logEl.innerHTML;
  if (typeof updateReplayDexFromPlayer === "function") {
    updateReplayDexFromPlayer(player, {
      year: player.calendarYear,
      leagueMode: player.leagueMode || "JP_INDIE",
      teamKey: player.teamKey
    });
  }
  updateUI();
  saveGameState("pro");
}

async function wrapUpNpbFarmExpSeason(isVoluntaryRetire = false) {
  const isScheduledSeasonEndRetire = Boolean(player && player.retireAtSeasonEnd);
  if (isScheduledSeasonEndRetire) {
    isVoluntaryRetire = true;
    player.retireAtSeasonEnd = false;
  }
  const yearPlayed = player.calendarYear;
  const agePlayed = player.age;
  const teamInfo = getTeamInfo(player.teamKey);
  const isP = Boolean(player.isPitcher);
  const c2 = { ...(player.current2 || createStatObject(isP)) };
  const s = player.stats || {};
  const keys = getStatKeys(isP);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / Math.max(1, keys.length);
  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStat);

  player.totalSalary = (player.totalSalary || 0) + (player.salary || 0);
  player.funds = (typeof getFunds === "function" ? getFunds() : (player.funds || 0)) + (player.salary || 0);
  player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, player.salary || 0);

  let summaryText = "";
  let goodPerf = false;
  let domPerf = false;
  let hasMinDraftPerf = false;
  if (isP) {
    const r = calcPitcherRates(c2);
    const eraNum = parseFloat(r.era);
    const ip = (c2.ipOuts || 0) / 3;
    goodPerf = ip >= 35 && !isNaN(eraNum) && eraNum <= 3.30;
    domPerf = ip >= 60 && !isNaN(eraNum) && eraNum <= 2.35;
    hasMinDraftPerf = ip >= 20 && !isNaN(eraNum) && eraNum <= 4.80;
    summaryText = `${c2.g || 0}登板 ${c2.w || 0}勝${c2.l || 0}敗 ${c2.sv || 0}S / ${formatInnings(c2.ipOuts || 0)}回 ${c2.so || 0}奪三振 / 防御率${r.era}`;
  } else {
    const r = calcRates(c2);
    const opsNum = parseFloat(r.ops) || 0;
    goodPerf = (c2.ab || 0) >= 120 && opsNum >= 0.770;
    domPerf = (c2.ab || 0) >= 200 && opsNum >= 0.870;
    hasMinDraftPerf = (c2.ab || 0) >= 60 && opsNum >= 0.620;
    summaryText = `${c2.g || 0}試合 打率${r.avg} ${c2.hr || 0}本 ${c2.rbi || 0}打点 ${c2.sb || 0}盗塁 OPS${r.ops}`;
  }

  const farmTitlesWon = [];
  if ((!isVoluntaryRetire || isScheduledSeasonEndRetire) && domPerf) {
    farmTitlesWon.push({ name: "2軍優秀選手" });
  }
  const farmExpYearNo = player.farmExpYearsInRow || 1;
  player.history.push({
    year: yearPlayed,
    age: agePlayed,
    leagueMode: "NPB_FARM_EXP",
    teamKey: player.teamKey,
    teamName: `${teamInfo.name}(NPB2軍)`,
    teamRank: null,
    uniformNumber: player.uniformNumber ?? null,
    contractStatus: "shihaika",
    posName: player.posName,
    posKey: player.posKey,
    lineupLabel: "",
    minorLevelLabel: "NPB2軍参入",
    salary: player.salary || 0,
    ovr,
    statsSnapshot: { ...player.stats },
    stats1: createStatObject(isP),
    stats2: c2,
    titles: [],
    farmTitles: farmTitlesWon
  });
  if (!player.career2 || typeof player.career2 !== "object") {
    player.career2 = createStatObject(isP);
  }
  for (const key in c2) {
    if (key === "teamG") continue;
    if (typeof c2[key] === "number" && Number.isFinite(c2[key])) {
      const curVal = (typeof player.career2[key] === "number" && Number.isFinite(player.career2[key])) ? player.career2[key] : 0;
      player.career2[key] = curVal + c2[key];
    }
  }
  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`⚾ ${teamInfo.name}（NPB2軍参入・${farmExpYearNo}年目）でプレー（${summaryText}）。`);
  }
  if (typeof updateReplayDexFromPlayer === "function") {
    updateReplayDexFromPlayer(player, {
      year: yearPlayed,
      leagueMode: "NPB_FARM_EXP",
      teamKey: player.teamKey,
      teamName: teamInfo.name,
      isRetired: Boolean(isVoluntaryRetire)
    });
  }

  if (isVoluntaryRetire) {
    if (isScheduledSeasonEndRetire) {
      await showAlertModal(
        `📊 NPB2軍参入球団 シーズン終了（${teamInfo.name}・${agePlayed}歳）`,
        `【所属】${teamInfo.name}（NPB2軍公式戦・130試合制）\n【今季2軍成績】${summaryText}\n\n今季限りの引退表明に基づき、シーズン終了をもって現役引退となります。`,
        "🎤 現役引退へ進む"
      );
    }
    player.isRetired = true;
    updateUI();
    processRetirement();
    saveGameState("retired");
    return;
  }

  await showAlertModal(
    `📊 NPB2軍参入球団 シーズン終了（${teamInfo.name}・${agePlayed}歳）`,
    `【所属】${teamInfo.name}（NPB2軍公式戦・130試合制）\n【今季2軍成績】${summaryText}`,
    "オフのドラフト・進路判定へ"
  );

  let movedToPro = false;
  let signedOtherFarmTeam = false;
  const teamDispFarm = teamInfo.fullName || teamInfo.name;
  let seasonEndLog = `<div style="background:#fff7ed; border-left:4px solid #ea580c; padding:10px; border-radius:6px; margin:8px 0;"><b>📊 【NPB2軍参入球団 シーズン終了】 ${teamDispFarm}（${agePlayed}歳）</b><br>2軍成績: ${summaryText}<br>`;

  const isAmateurOrigin = player.farmExpOriginType !== "PRO_RETURN";
  const passesFarmDraftFloor = hasMinDraftPerf || ovr >= 56 || Boolean(player.isGenius);
  if (isAmateurOrigin && agePlayed < 28 && passesFarmDraftFloor) {
    const baseDraftProb = domPerf ? 0.55 : (goodPerf ? 0.25 : (hasMinDraftPerf ? 0.05 : 0));
    const canDraftProb = baseDraftProb + Math.max(0, (ovr - 52) * 0.03) + (player.isGenius ? 0.25 : 0);
    if (canDraftProb > 0 && Math.random() < Math.min(0.92, canDraftProb)) {
      const npbKeys = Object.keys(teamsData);
      const draftedKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
      const draftedTeam = teamsData[draftedKey];
      const isIkuseiDraft = !domPerf && ovr < 57;
      const dRank = isIkuseiDraft ? "IKUSEI" : (domPerf && ovr >= 62 ? 2 : (goodPerf ? 4 : 6));
      const contractSal = isIkuseiDraft ? 380 : (dRank <= 2 ? 1200 : (dRank <= 4 ? 850 : 650));
      const contractBonus = isIkuseiDraft ? 300 : (dRank <= 2 ? 6500 : (dRank <= 4 ? 4200 : 2500));
      const accDraft = await showConfirmModal(
        `🎊 【NPBドラフト指名！！】 ${draftedTeam.name}から指名！`,
        `NPB2軍公式戦での活躍（${summaryText}）がスカウトの目に留まり、【${draftedTeam.name}】から${isIkuseiDraft ? "育成ドラフト" : `ドラフト${dRank}位`}指名を受けました！\n\n・契約金：${formatMoney(contractBonus)}円 / 年俸：${formatMoney(contractSal)}円`,
        `⚾ ${draftedTeam.name}へ入団する！`,
        `🔥 ${teamDispFarm}に残留して来年本指名を狙う`
      );
      if (accDraft) {
        movedToPro = true;
        player.leagueMode = "NPB";
        player.hasPlayedNPB = true;
        player.hasEnteredNPBDraft = true;
        player.wasDraftedViaFarmExp = true;
        if (isIkuseiDraft) player.wasDraftedIkusei = true;
        player.draftRank = dRank;
        if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = dRank;
        player.proYear = 1;
        player.teamKey = draftedKey;
        player.salary = contractSal;
        player.funds = getFunds() + contractBonus;
        player.totalSalary = (player.totalSalary || 0) + contractBonus;
        player.isIkusei = isIkuseiDraft;
        player.ikuseiType = isIkuseiDraft ? "DRAFTED" : "NONE";
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: draftedKey,
          leagueMode: "NPB",
          isIkusei: isIkuseiDraft,
          draftRank: isIkuseiDraft ? null : dRank
        });
        player.contractYearsLeft = 0;
        player.managerTrust = isIkuseiDraft ? 44 : 56;
        player.rivalRating = generateRivalRating(false);
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`🎊 NPB2軍参入球団（${teamDispFarm}）から${draftedTeam.name}へNPB${isIkuseiDraft ? "育成" : `${dRank}位`}ドラフト指名で入団！`);
        seasonEndLog += `🎊 【NPBドラフト指名入団】 ${draftedTeam.name}（${isIkuseiDraft ? "育成" : `${dRank}位`}・年俸${formatMoney(contractSal)}円）へ入団しました！</div>`;
      }
    } else {
      if (typeof playNpbDraftSnubBroadcast === "function") {
        await playNpbDraftSnubBroadcast({
          stageLabel: "NPB2軍参入",
          scoutPt: Math.round(ovr),
          summaryText
        });
      }
      await showAlertModal(
        `📭 NPBドラフト指名漏れ（${teamDispFarm}）`,
        `NPB2軍公式戦（${summaryText}）を経て秋のNPBドラフト会議での指名を待ちましたが、今オフはどの球団からも指名がかかりませんでした…。`,
        "オフの契約判定へ進む"
      );
    }
  } else if (!isAmateurOrigin) {
    // 元NPB戦力外組：まずシーズン中（7月末期限まで）の支配下/育成獲得オファー判定
    const midDeadlineProb = (domPerf ? 0.25 : (goodPerf ? 0.12 : 0)) + (ovr >= 56 ? 0.06 : 0) - Math.max(0, (agePlayed - 32) * 0.03);
    if ((goodPerf || domPerf) && midDeadlineProb > 0 && Math.random() < Math.min(0.40, midDeadlineProb)) {
      const npbKeysMid = Object.keys(teamsData);
      const midKey = npbKeysMid[Math.floor(Math.random() * npbKeysMid.length)];
      const midName = (typeof getEraTeamName === "function" ? getEraTeamName(midKey) : null) || teamsData[midKey].name;
      const midAsIkusei = !domPerf && agePlayed <= 29;
      const midSal = midAsIkusei ? 420 : Math.max(650, Math.min(2600, Math.round((680 + Math.max(0, ovr - 48) * 85) / 50) * 50));
      const accMid = await showConfirmModal(
        `⚡ 【7月末支配下期限】 NPB12球団から獲得オファー！`,
        `${teamDispFarm}での2軍公式戦の活躍が認められ、7月末の支配下登録期限を前に【${midName}】から獲得オファーが届きました！\n\n【成績】${summaryText}\n【契約】${midAsIkusei ? "育成選手契約" : "支配下選手契約"}（年俸${formatMoney(midSal)}円）`,
        `🚀 ${midName}へNPB復帰する！`,
        "辞退してシーズンを完走する"
      );
      if (accMid) {
        movedToPro = true;
        player.leagueMode = "NPB";
        player.teamKey = midKey;
        player.salary = midSal;
        player.isIkusei = midAsIkusei;
        player.ikuseiType = midAsIkusei ? "TRANSFER" : "NONE";
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: midKey,
          leagueMode: "NPB",
          isIkusei: midAsIkusei,
          isMajorMove: false
        });
        player.contractYearsLeft = 0;
        player.managerTrust = midAsIkusei ? 44 : 55;
        if ((player.senryokugaiAge || 0) >= 28) player._hasReturnedFromSenryokugai = true;
        recordPlayerTeamMove(false, true);
        recordCareerHighlight(`⚡ 7月末期限前に${teamDispFarm}から${midName}へNPB${midAsIkusei ? "育成" : "支配下"}獲得で復帰！`);
        seasonEndLog += `⚡ 【7月末期限前 NPB12球団復帰！】 ${midName}と契約しました！</div>`;
      }
    }

    // オフのNPB12球団復帰オファー判定（28歳以上は1年で結果が出なければNPB復帰なし）
    if (!movedToPro && !(agePlayed >= 28 && !goodPerf && !domPerf)) {
      const returnProb = (domPerf ? 0.52 : (goodPerf ? 0.24 : 0.06)) + Math.max(0, (ovr - 52) * 0.025) - Math.max(0, (agePlayed - 31) * 0.05);
      if (Math.random() < Math.max(0.03, Math.min(0.85, returnProb))) {
        const npbKeys = Object.keys(teamsData);
        const retKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
        const retName = (typeof getEraTeamName === "function" ? getEraTeamName(retKey) : null) || teamsData[retKey].name;
        const asIkusei = !domPerf && agePlayed <= 29;
        const retSal = asIkusei ? 400 : Math.max(700, Math.min(2800, Math.round((700 + Math.max(0, ovr - 48) * 90) / 50) * 50));
        const accRet = await showConfirmModal(
          `🎉 NPB12球団復帰オファー！`,
          `${teamDispFarm}での2軍公式戦の働きが認められ、【${retName}】から獲得オファーが届きました！\n\n【成績】${summaryText}\n【契約】${asIkusei ? "育成選手契約" : "支配下選手契約"}（年俸${formatMoney(retSal)}円）`,
          `⚾ ${retName}へ復帰する！`,
          "辞退する"
        );
        if (accRet) {
          movedToPro = true;
          player.leagueMode = "NPB";
          player.teamKey = retKey;
          player.salary = retSal;
          player.isIkusei = asIkusei;
          player.ikuseiType = asIkusei ? "TRANSFER" : "NONE";
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: retKey,
            leagueMode: "NPB",
            isIkusei: asIkusei,
            isMajorMove: false
          });
          player.contractYearsLeft = 0;
          player.managerTrust = asIkusei ? 42 : 55;
          if ((player.senryokugaiAge || 0) >= 28) player._hasReturnedFromSenryokugai = true;
          recordPlayerTeamMove(false, true);
          recordCareerHighlight(`🔥 NPB2軍参入球団（${teamDispFarm}）から${retName}へNPB復帰！`);
          seasonEndLog += `🚀 【NPB12球団復帰決定！】 ${retName}と契約しました！</div>`;
        }
      }
    }
  }

  if (!movedToPro) {
    // 2軍参加球団側での「契約更新（残留） vs 戦力外（退団・クビ）」判定
    const farmRelEval = typeof evaluateNpbFarmExpRelease === "function"
      ? evaluateNpbFarmExpRelease(player, c2, { farmExpYearNo, agePlayed, ovr })
      : { isReleased: false, reason: "" };

    if (farmRelEval.isReleased) {
      if (!Array.isArray(player.releasedByTeams)) player.releasedByTeams = [];
      if (player.teamKey && !player.releasedByTeams.includes(player.teamKey)) {
        player.releasedByTeams.push(player.teamKey);
      }
      if (typeof recordReleaseYear === "function") recordReleaseYear(player);
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🚨 ${teamDispFarm}（NPB2軍参入・${farmExpYearNo}年目）から来季の契約を結ばない旨（戦力外・退団）を通告された。`);
      }
      await showAlertModal(
        `🚨 【戦力外通告】 ${teamDispFarm}を退団`,
        `【${teamDispFarm}】から来季の契約を結ばない旨（戦力外・退団）を通告されました。\n\n【今季2軍成績（${agePlayed}歳・在籍${farmExpYearNo}年目）】\n${summaryText}\n【通告理由】\n${farmRelEval.reason}`,
        "退団後の進路を選択する"
      );
      seasonEndLog += `<span style="color:#c53030; font-weight:bold;">🚨 【戦力外通告】 ${teamDispFarm}から来季の契約を結ばない旨（退団）を通告されました（${farmRelEval.reason}）。</span><br>`;

      const postRel = typeof handleNpbFarmExpReleaseFlow === "function"
        ? await handleNpbFarmExpReleaseFlow({
            agePlayed,
            teamName: teamDispFarm,
            summaryText,
            cutReason: farmRelEval.reason,
            ovr,
            goodPerf
          })
        : { action: "RETIRED", log: "" };

      if (postRel.action === "SIGNED_FARM_EXP") {
        signedOtherFarmTeam = true;
        seasonEndLog += (postRel.log || "") + "</div>";
      } else if (postRel.action === "MOVED_PRO") {
        movedToPro = true;
        seasonEndLog += (postRel.log || "") + "</div>";
      } else if (postRel.action === "ENTERED_JP_INDIE") {
        player.calendarYear = postRel.fromLmb ? ((player.calendarYear || yearPlayed) + 1) : (yearPlayed + 1);
        player.age = postRel.fromLmb ? ((player.age || agePlayed) + 1) : (agePlayed + 1);
        player.farmExpYearsInRow = 0;
        player.current1 = createStatObject(isP);
        player.current2 = createStatObject(isP);
        player.currentMonthlyStats = [];
        if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(true);
        else player.seasonHighlights = [];
        const logElInd = document.getElementById("gameLog");
        if (logElInd) logElInd.innerHTML = seasonEndLog + (postRel.log || "") + "</div>" + logElInd.innerHTML;
        updateUI();
        saveGameState("pro");
        return;
      } else if (postRel.action === "ENTERED_LMB") {
        const logElLmb = document.getElementById("gameLog");
        if (logElLmb) logElLmb.innerHTML = seasonEndLog + (postRel.log || "") + "</div>" + logElLmb.innerHTML;
        updateUI();
        saveGameState("pro");
        return;
      } else {
        player.isRetired = true;
        const logElRet = document.getElementById("gameLog");
        if (logElRet) logElRet.innerHTML = seasonEndLog + "</div>" + logElRet.innerHTML;
        updateUI();
        processRetirement();
        saveGameState("retired");
        return;
      }
    } else {
      // 契約更新・残留確定
      if (domPerf) {
        player.salary = Math.min(480, (player.salary || 280) + 40);
      } else if (goodPerf) {
        player.salary = Math.min(440, (player.salary || 260) + 20);
      }
      player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, player.salary || 0);
      const offChoices = [
        { label: `🔥 ${teamDispFarm}と契約更新（年俸${formatMoney(player.salary)}）`, value: "continue" }
      ];
      if (goodPerf || domPerf || ovr >= 56) {
        if (typeof calculateCrossLeagueOfferChance === "function" && Math.random() < 0.15) {
          offChoices.push({ label: "🇰🇷 KBO・アジアクォーター枠への挑戦オファーを打診する", value: "kbo" });
        }
        if (Math.random() < 0.20) {
          offChoices.push({ label: "🇹🇼 CPBL・台湾プロ野球（外国人枠）へ挑戦する", value: "cpbl" });
        }
      }
      offChoices.push({ label: "💼 今季限りで現役を引退する", value: "retire" });
      const stayPick = await triggerEvent({
        title: `⚾ 【契約更新】${teamDispFarm}・オフ進路選択（${agePlayed}歳）`,
        text: `【所属】${teamDispFarm}（契約更新・来季年俸 ${formatMoney(player.salary)}円）\n【成績】${summaryText}\n\n来季の進路を選択してください。`,
        choices: offChoices
      });
      if (stayPick === "kbo" || stayPick === "cpbl") {
        if (typeof enterAsianLeagueMode === "function") {
          const aRes = await enterAsianLeagueMode(stayPick === "kbo" ? "KBO" : "CPBL");
          if (aRes && !aRes.retired) {
            movedToPro = true;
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
            seasonEndLog += `🌏 ${stayPick.toUpperCase()}へ移籍してプロ生活を続けます！</div>`;
          }
        }
      } else if (stayPick !== "continue") {
        player.isRetired = true;
        updateUI();
        processRetirement();
        saveGameState("retired");
        return;
      } else {
        seasonEndLog += `契約を更新し、来季も${teamDispFarm}でNPB 12球団入りを目指します（年俸${formatMoney(player.salary)}円）。</div>`;
      }
    }
  }

  // オフシーズン時の長期スランプ／故障後遺症の解除・持ち越し判定（NPB2軍参入球団）
  if (typeof resolveOffseasonSeasonSlump === "function") {
    const slumpLogFarm = resolveOffseasonSeasonSlump({ yearPlayed, movedTeam: Boolean(movedToPro || signedOtherFarmTeam) });
    if (slumpLogFarm) seasonEndLog += slumpLogFarm;
  }

  player.calendarYear = yearPlayed + 1;
  player.age = agePlayed + 1;
  player.formSwitchAdaptYears = Math.max(0, (player.formSwitchAdaptYears || 0) - 1);
  player.leagueFirstYear = false;
  if (!movedToPro && !signedOtherFarmTeam) {
    player.farmExpYearsInRow = farmExpYearNo + 1;
  }
  if (!movedToPro) {
    const keysG = getStatKeys(isP);
    const mainG = isP ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];
    keysG.forEach(k => {
      if (player.age <= 29) {
        const up = mainG.includes(k) ? (Math.floor(Math.random() * 2) + 1) : (Math.random() < 0.6 ? 1 : 0);
        player.stats[k] = Math.min(100, (player.stats[k] || 0) + up);
      } else if (player.age >= 34 && Math.random() < 0.35) {
        player.stats[k] = Math.max(20, (player.stats[k] || 0) - 1);
      }
    });
    const twBatLogFarm = applyTwoWayOffseasonBatGrowthAndDecline(player);
    if (twBatLogFarm) seasonEndLog += twBatLogFarm;
  }
  player.current1 = createStatObject(isP);
  player.current2 = createStatObject(isP);
  if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.batCurrent1 || player.batCurrent2) {
    player.batCurrent1 = createStatObject(false);
    player.batCurrent2 = createStatObject(false);
  }
  player.batStintBase1 = null;
  player.batStintBase2 = null;
  player._lastSpStartGameIdx = -99;
  player.currentMonthlyStats = [];
  if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(true);
  else player.seasonHighlights = [];
  const logEl = document.getElementById("gameLog");
  if (logEl) logEl.innerHTML = seasonEndLog + logEl.innerHTML;
  if (typeof checkAndNotifyChallenges === "function") await checkAndNotifyChallenges(false);
  if (typeof updateReplayDexFromPlayer === "function") {
    updateReplayDexFromPlayer(player, {
      year: player.calendarYear,
      leagueMode: player.leagueMode || "NPB_FARM_EXP",
      teamKey: player.teamKey
    });
  }
  updateUI();
  saveGameState("pro");
}

/**
 * 2軍（ファーム）個人タイトルを現実のNPB基準（規定打席＝チーム試合数×2.7 / 規定投球回＝チーム試合数×0.8）で判定する。
 * 1軍の totalTitles・1軍称号には絶対に加算しない。
 * @returns {Array<{name: string, class: string}>}
 */
function evaluateFarmTitles() {
  if (!player || player.leagueMode === "MLB" || player.leagueMode === "JP_INDIE") return [];
  const c2 = player.current2 || {};
  const titles = [];
  const farmTeamGames = player.leagueMode === "NPB"
    ? 125
    : (player.leagueMode === "NPB_FARM_EXP" ? 130 : (player.leagueMode === "KBO" ? 116 : 80));
  const regFarmPA = Math.round(farmTeamGames * 2.7);
  const regFarmIPOuts = Math.round(farmTeamGames * 0.8 * 3);

  if (player.isPitcher) {
    const pr2 = calcPitcherRates(c2);
    const era2 = parseFloat(pr2.era);
    const isRegFarmIP = (c2.ipOuts || 0) >= regFarmIPOuts;
    const w2 = c2.w || 0;
    const l2 = c2.l || 0;
    const winPct2 = (w2 + l2) > 0 ? (w2 / (w2 + l2)) : 0;

    if (isRegFarmIP && !isNaN(era2) && era2 <= (2.15 + Math.random() * 0.35)) {
      titles.push({ name: "2軍最優秀防御率", class: "t-bat" });
    }
    if (w2 >= Math.floor(8 + Math.random() * 3)) {
      titles.push({ name: "2軍最多勝", class: "t-bat" });
    }
    if ((c2.sv || 0) >= Math.floor(12 + Math.random() * 5)) {
      titles.push({ name: "2軍最多セーブ", class: "t-run" });
    }
    if (isRegFarmIP && w2 > 0 && winPct2 >= (0.680 + Math.random() * 0.070)) {
      titles.push({ name: "2軍最高勝率", class: "t-awd" });
    }
  } else {
    const ab2 = c2.ab || 0;
    const h2 = c2.h || 0;
    const bb2 = c2.bb || 0;
    const hbp2 = c2.hbp || 0;
    const sf2 = c2.sf || 0;
    const pa2 = ab2 + bb2 + hbp2 + sf2;
    const avg2 = ab2 > 0 ? (h2 / ab2) : 0;
    const obp2 = pa2 > 0 ? ((h2 + bb2 + hbp2) / pa2) : 0;

    if (pa2 >= regFarmPA && avg2 >= (0.310 + Math.random() * 0.025)) {
      titles.push({ name: "2軍首位打者", class: "t-bat" });
    }
    if ((c2.hr || 0) >= Math.floor(14 + Math.random() * 5)) {
      titles.push({ name: "2軍本塁打王", class: "t-bat" });
    }
    if ((c2.rbi || 0) >= Math.floor(55 + Math.random() * 14)) {
      titles.push({ name: "2軍打点王", class: "t-bat" });
    }
    if ((c2.sb || 0) >= Math.floor(20 + Math.random() * 8)) {
      titles.push({ name: "2軍盗塁王", class: "t-run" });
    }
    if (pa2 >= regFarmPA && obp2 >= (0.395 + Math.random() * 0.030)) {
      titles.push({ name: "2軍最高出塁率", class: "t-bat" });
    }
  }

  if (titles.length > 0) {
    player.managerTrust = Math.min(100, (player.managerTrust || 50) + 6);
    player._nextSpringCampBoost = true;
  }
  return titles;
}

function recordEndOfSeasonSummaryHighlights(yearPlayed, playedLeagueMode, seasonMajorTitles, isVComebackSeason) {
  if (typeof player === "undefined" || !player || typeof recordSeasonHighlight !== "function") return;
  const c1 = player.current1 || {};
  const isP = Boolean(player.isPitcher);

  if (Array.isArray(seasonMajorTitles) && seasonMajorTitles.length > 0) {
    const tLabel = seasonMajorTitles.map(t => t.name).slice(0, 2).join("・") + (seasonMajorTitles.length > 2 ? "ほか" : "");
    recordSeasonHighlight(`タイトル獲得（${tLabel}）`, {
      month: 10,
      priority: "S",
      type: "record",
      dedupeKey: "season_titles"
    });
  }

  const regPA = { NPB: 443, MLB: 502, KBO: 446, CPBL: 372 }[playedLeagueMode] || Math.round((typeof getSeasonGames === "function" ? getSeasonGames() : 143) * 3.1);
  const regIPOuts = ({ NPB: 143, MLB: 162, KBO: 144, CPBL: 120 }[playedLeagueMode] || (typeof getSeasonGames === "function" ? getSeasonGames() : 143)) * 3;
  const pa = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
  const ipOuts = c1.ipOuts || 0;
  const reachedReg = isP ? (ipOuts >= regIPOuts) : (pa >= regPA);
  if (reachedReg) {
    recordSeasonHighlight(
      isP ? `規定投球回（${formatInnings(ipOuts)}回）に到達` : `規定打席（${pa}打席）に到達`,
      { month: 10, priority: "A", type: "record", dedupeKey: "season_regulation" }
    );
  }

  // 自己キャリアハイ更新判定（過去の歴史シーズンとの比較）
  const prevHistList = (Array.isArray(player.history) ? player.history : [])
    .filter(h => h && Number(h.year) < Number(yearPlayed) && ["NPB", "MLB", "KBO", "CPBL"].includes(h.leagueMode || "NPB") && h.stats1);
  if (prevHistList.length >= 1) {
    const bestLabels = [];
    if (isP) {
      const prevMaxW = Math.max(0, ...prevHistList.map(h => h.stats1.w || 0));
      const prevMaxSv = Math.max(0, ...prevHistList.map(h => h.stats1.sv || 0));
      const prevMaxHld = Math.max(0, ...prevHistList.map(h => h.stats1.hld || 0));
      const prevMaxSo = Math.max(0, ...prevHistList.map(h => h.stats1.so || 0));
      if ((c1.w || 0) > prevMaxW && (c1.w || 0) >= 8) bestLabels.push(`${c1.w}勝`);
      if ((c1.sv || 0) > prevMaxSv && (c1.sv || 0) >= 12) bestLabels.push(`${c1.sv}セーブ`);
      if ((c1.hld || 0) > prevMaxHld && (c1.hld || 0) >= 15) bestLabels.push(`${c1.hld}ホールド`);
      if ((c1.so || 0) > prevMaxSo && (c1.so || 0) >= 90) bestLabels.push(`${c1.so}奪三振`);
      if (ipOuts >= regIPOuts) {
        const curEra = parseFloat(calcPitcherRates(c1).era);
        const prevRegEras = prevHistList
          .filter(h => (h.stats1.ipOuts || 0) >= ({ NPB: 143, MLB: 162, KBO: 144, CPBL: 120 }[h.leagueMode || "NPB"] || 143) * 3)
          .map(h => parseFloat(calcPitcherRates(h.stats1).era))
          .filter(v => !isNaN(v));
        if (!isNaN(curEra) && prevRegEras.length > 0 && curEra < Math.min(...prevRegEras)) {
          bestLabels.push(`防御率${curEra.toFixed(2)}`);
        }
      }
    } else {
      const prevMaxH = Math.max(0, ...prevHistList.map(h => h.stats1.h || 0));
      const prevMaxHr = Math.max(0, ...prevHistList.map(h => h.stats1.hr || 0));
      const prevMaxRbi = Math.max(0, ...prevHistList.map(h => h.stats1.rbi || 0));
      if ((c1.hr || 0) > prevMaxHr && (c1.hr || 0) >= 12) bestLabels.push(`${c1.hr}本塁打`);
      if ((c1.h || 0) > prevMaxH && (c1.h || 0) >= 90) bestLabels.push(`${c1.h}安打`);
      if ((c1.rbi || 0) > prevMaxRbi && (c1.rbi || 0) >= 40) bestLabels.push(`${c1.rbi}打点`);
      if (pa >= regPA) {
        const curAvg = (c1.ab || 0) > 0 ? (c1.h || 0) / c1.ab : 0;
        const prevRegAvgs = prevHistList
          .filter(h => ((h.stats1.ab || 0) + (h.stats1.bb || 0) + (h.stats1.hbp || 0) + (h.stats1.sf || 0)) >= ({ NPB: 443, MLB: 502, KBO: 446, CPBL: 372 }[h.leagueMode || "NPB"] || 443))
          .map(h => ((h.stats1.ab || 0) > 0 ? (h.stats1.h || 0) / h.stats1.ab : 0));
        if (prevRegAvgs.length > 0 && curAvg > Math.max(...prevRegAvgs)) {
          bestLabels.push(`打率${curAvg.toFixed(3).replace(/^0/, "")}`);
        }
      }
    }
    if (bestLabels.length > 0) {
      recordSeasonHighlight(`キャリアハイ更新（${bestLabels.slice(0, 2).join("・")}）`, {
        month: 10,
        priority: "A",
        type: "record",
        dedupeKey: "season_career_high"
      });
    }
  }

  if (isVComebackSeason) {
    recordSeasonHighlight("スランプ脱出からのV字復活を遂げる", {
      month: 10,
      priority: "A",
      type: "promotion",
      dedupeKey: "season_v_comeback"
    });
  }

  if (typeof checkMilestones === "function") {
    return checkMilestones({
      ...c1,
      _isSeasonSnapshot: true,
      _leagueMode: playedLeagueMode,
      _age: player.age,
      _year: yearPlayed
    }, seasonMajorTitles);
  }
  return null;
}

async function wrapUpSeason(isVoluntaryRetire = false) {
  if (player && player.leagueMode === "JP_INDIE") {
    return await wrapUpJpIndieSeason(isVoluntaryRetire);
  }
  if (player && player.leagueMode === "NPB_FARM_EXP") {
    return await wrapUpNpbFarmExpSeason(isVoluntaryRetire);
  }
  const isScheduledSeasonEndRetire = Boolean(player && player.retireAtSeasonEnd);
  if (isScheduledSeasonEndRetire) {
    isVoluntaryRetire = true;
    player.retireAtSeasonEnd = false;
  }
  const includeSeasonWrapSummary = !isVoluntaryRetire || isScheduledSeasonEndRetire;
  const playedInMLB = (player.leagueMode === "MLB");
  const hadMlbMajorInSeason = playedInMLB && (
    player.mlbRosterStatus === "MAJOR"
    || player.mlbRosterStatus === "MAJORS"
    || ((player.mlbMajorGamesThisYear || 0) > 0)
    || ((player.current1?.g || 0) > 0)
    || ((player.current1?.ipOuts || 0) > 0)
  );
  const playedLeagueMode = player.leagueMode || "NPB";
  const playedTeamKeyNpb12 = player.teamKey;
  const _npb12LcBefore = player.leagueChampions || 0;
  const _npb12JcBefore = player.japanChampions || 0;
  const _replayWcBefore = player.wsChampions || 0;
  const _replayKcBefore = player.kboChampions || 0;
  const _replayCcBefore = player.cpblChampions || 0;
  const yearPlayed = player.calendarYear;
  const agePlayed = player.age;
  const teamPlayedName = getTeamInfo(player.teamKey).name;
  const salaryPlayed = player.salary;
  const skipHistoryPushOnce = Boolean(player._skipHistoryPushOnWrapOnce);
  if (skipHistoryPushOnce) {
    delete player._skipHistoryPushOnWrapOnce;
  }

  let regRankRes = { rank: 3, playerContrib: 0 };
  let teamSeasonRank = player.lastTeamRank || 3;
  let titlesWon = [];
  let seasonMajorTitles = [];
  let farmTitlesWon = [];
  let isVComebackSeason = false;

  if (!skipHistoryPushOnce) {
    // 今季のチーム順位をタイトル／MVP選考前に確定する
    regRankRes = calcRegularSeasonTeamRank(player.current1);
    teamSeasonRank = regRankRes.rank;
    player.lastTeamRank = teamSeasonRank;

    titlesWon = evaluateTitles();
    farmTitlesWon = includeSeasonWrapSummary ? evaluateFarmTitles() : [];
    seasonMajorTitles = includeSeasonWrapSummary
      ? titlesWon.filter(t => typeof isOfficialSeasonTitleName === "function"
        ? isOfficialSeasonTitleName(t)
        : (t && !t.name.startsWith("月間MVP")))
      : [];
    if (includeSeasonWrapSummary) player.totalTitles += seasonMajorTitles.length;
    if (seasonMajorTitles.length > 0 && typeof triggerCelebrationEffect === "function") {
      triggerCelebrationEffect(`🏆 タイトル獲得！（${seasonMajorTitles.map(t => t.name).slice(0, 2).join("・")}）`);
    }

    if (player.leagueMode === "NPB" && typeof generateNpbSeasonStandings === "function") {
      generateNpbSeasonStandings(yearPlayed, player.teamKey, teamSeasonRank, player);
    } else if (player.leagueMode === "MLB" && typeof generateMlbSeasonStandings === "function") {
      generateMlbSeasonStandings(yearPlayed, player.teamKey, teamSeasonRank, player);
      if (typeof updateMlbTeamPhasesAfterSeason === "function") {
        updateMlbTeamPhasesAfterSeason(player.lastMlbStandings, player);
      }
    } else if ((player.leagueMode === "KBO" || player.leagueMode === "CPBL") && typeof generateForeignSeasonStandings === "function") {
      generateForeignSeasonStandings(player.leagueMode, yearPlayed, player.teamKey, teamSeasonRank, player);
    }

    const canCheckVComeback = player._slumpClearedYear != null && Number(player._slumpClearedYear) === Number(yearPlayed) - 1;
    if (canCheckVComeback) {
      const c1V = player.current1 || {};
      const warV = calculateHistoryRecordWAR({ leagueMode: player.leagueMode || "NPB", posName: player.posName, posKey: player.posKey, stats1: c1V }, player);
      const hasStrongBat = !player.isPitcher && (c1V.g || 0) >= 70 && ((parseFloat(calcRates(c1V).ops) || 0) >= 0.740 || (warV && warV.war >= 1.5));
      const hasStrongPit = player.isPitcher && ((c1V.ipOuts || 0) >= 240 || (c1V.g || 0) >= 35) && ((parseFloat(calcPitcherRates(c1V).era) || 9.99) <= 3.60 || (warV && warV.war >= 1.5));
      if (hasStrongBat || hasStrongPit || seasonMajorTitles.length > 0) {
        isVComebackSeason = true;
        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight("✨ 長期スランプからの脱出後、見事なV字復活のシーズンを飾る。");
        }
      }
      delete player._slumpClearedYear;
    } else if (player._slumpClearedYear != null && Number(yearPlayed) > Number(player._slumpClearedYear) + 1) {
      delete player._slumpClearedYear;
    }

    const seasonStints = Array.isArray(player.currentSeasonStints) ? player.currentSeasonStints : [];
    const alreadyRecordedThisYear = (player._hasRecordedStintThisYear === yearPlayed);
    const seasonContractStatus = (playedLeagueMode === "NPB" || playedLeagueMode === "CPBL")
      ? (player.isIkusei
        ? "ikusei"
        : (player._promotedFromIkuseiCalendarYear === yearPlayed ? "ikusei_promoted" : "shihaika"))
      : "shihaika";
    const isTwoWayNow = typeof isTwoWayActive === "function" && isTwoWayActive(player);
    const hasTwoWaySeasonData = Boolean(
      isTwoWayNow
      || (player.batCurrent1 && (player.batCurrent1.g || 0) > 0)
      || (player.batCurrent2 && (player.batCurrent2.g || 0) > 0)
    );
    const twoWayBatOvrSeason = hasTwoWaySeasonData && typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(player) : null;
    if (seasonStints.length > 0) {
      seasonStints.forEach((st, idx) => {
        const isCont = alreadyRecordedThisYear || idx > 0;
        const stWarCalc = typeof st.war === "number"
          ? { war: st.war, batWar: st.batWar ?? null, pitWar: st.pitWar ?? null }
          : calculateHistoryRecordWAR({
            leagueMode: st.leagueMode || player.leagueMode || "NPB",
            posName: st.posName || player.posName,
            posKey: st.posKey || player.posKey,
            stats1: st.stats1,
            batStats1: st.batStats1 || null,
            batPosKey: st.batPosKey || player.batPosKey || "DH",
            batStatsSnapshot: st.batStatsSnapshot || null
          }, player);
        const stintHistRec = {
          year: st.year || yearPlayed,
          age: st.age || agePlayed,
          leagueMode: st.leagueMode || player.leagueMode || "NPB",
          teamKey: st.teamKey || player.teamKey,
          teamName: st.teamName || teamPlayedName,
          teamRank: null,
          uniformNumber: st.uniformNumber ?? null,
          contractStatus: st.contractStatus || seasonContractStatus,
          posName: st.posName || player.posName,
          posKey: st.posKey || player.posKey,
          lineupLabel: st.lineupLabel || "",
          minorLevelLabel: st.minorLevelLabel || "",
          stats2ByLevel: st.stats2ByLevel ? JSON.parse(JSON.stringify(st.stats2ByLevel)) : null,
          salary: isCont ? 0 : (st.salary != null ? st.salary : salaryPlayed),
          isMultiYear: st.isMultiYear !== undefined ? Boolean(st.isMultiYear) : Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1),
          isContinuationStint: isCont,
          isMidSeasonStint: true,
          stintNote: st.stintNote || "途中移籍",
          ovr: st.ovr || getPlayerOvr(player),
          statsSnapshot: { ...player.stats },
          stats1: st.stats1 || createStatObject(player.isPitcher),
          stats2: st.stats2 || createStatObject(player.isPitcher),
          war: stWarCalc ? stWarCalc.war : null,
          batWar: stWarCalc ? stWarCalc.batWar : (st.batWar ?? null),
          pitWar: stWarCalc ? stWarCalc.pitWar : (st.pitWar ?? null),
          titles: [],
          farmTitles: [],
          vComeback: isVComebackSeason && idx === 0
        };
        if (st.isTwoWaySeason || st.batStats1 || st.batStats2) {
          stintHistRec.isTwoWaySeason = Boolean(st.isTwoWaySeason);
          stintHistRec.batStats1 = st.batStats1 ? { ...st.batStats1 } : null;
          stintHistRec.batStats2 = st.batStats2 ? { ...st.batStats2 } : null;
          stintHistRec.batOvr = st.batOvr ?? twoWayBatOvrSeason;
          stintHistRec.batPosKey = st.batPosKey || player.batPosKey || "DH";
          stintHistRec.batStatsSnapshot = st.batStatsSnapshot ? { ...st.batStatsSnapshot } : (player.batStats ? { ...player.batStats } : null);
        }
        player.history.push(stintHistRec);
      });
      const finalStint1 = diffStatObjects(player.current1, player.stintBase1);
      const finalStint2 = diffStatObjects(player.current2, player.stintBase2);
      const finalBatStint1 = hasTwoWaySeasonData && player.batCurrent1 ? diffStatObjects(player.batCurrent1, player.batStintBase1) : null;
      const finalBatStint2 = hasTwoWaySeasonData && player.batCurrent2 ? diffStatObjects(player.batCurrent2, player.batStintBase2) : null;
      const finalStint2ByLevel = playedInMLB
        ? diffMinorByLevelMap(ensureMlbMinorByLevelMap(player), player.stintBase2ByLevel, Boolean(player.isPitcher))
        : null;
      const finalMinorLevelLabel = playedInMLB
        ? (buildMinorLevelLabelFromMap(finalStint2ByLevel)
          || ((Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0)
            ? player.mlbMinorSeasonHistory.join("→")
            : ""))
        : "";
      const finalStintWarInput = { leagueMode: player.leagueMode || "NPB", posName: player.posName, posKey: player.posKey, stats1: finalStint1 };
      if (hasTwoWaySeasonData && finalBatStint1) {
        finalStintWarInput.batStats1 = finalBatStint1;
        finalStintWarInput.batPosKey = player.batPosKey || "DH";
        finalStintWarInput.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
      }
      const finalStintWar = calculateHistoryRecordWAR(finalStintWarInput, player);
      const finalStintRec = {
        year: yearPlayed,
        age: agePlayed,
        leagueMode: player.leagueMode || "NPB",
        teamKey: player.teamKey,
        teamName: teamPlayedName,
        teamRank: teamSeasonRank,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: seasonContractStatus,
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
        minorLevelLabel: finalMinorLevelLabel,
        stats2ByLevel: finalStint2ByLevel,
        salary: 0,
        isMultiYear: Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1),
        isContinuationStint: true,
        isMidSeasonStint: true,
        ovr: getPlayerOvr(player),
        statsSnapshot: { ...player.stats },
        stats1: finalStint1,
        stats2: finalStint2,
        war: finalStintWar ? finalStintWar.war : null,
        batWar: finalStintWar ? finalStintWar.batWar : null,
        pitWar: finalStintWar ? finalStintWar.pitWar : null,
        titles: titlesWon,
        farmTitles: farmTitlesWon
      };
      if (hasTwoWaySeasonData) {
        finalStintRec.isTwoWaySeason = Boolean(isTwoWayNow);
        finalStintRec.batStats1 = finalBatStint1;
        finalStintRec.batStats2 = finalBatStint2;
        finalStintRec.batOvr = twoWayBatOvrSeason;
        finalStintRec.batPosKey = player.batPosKey || "DH";
        finalStintRec.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
      }
      player.history.push(finalStintRec);
    } else {
      const seasonWarInput = { leagueMode: player.leagueMode || "NPB", posName: player.posName, posKey: player.posKey, stats1: player.current1 };
      if (hasTwoWaySeasonData && player.batCurrent1) {
        seasonWarInput.batStats1 = player.batCurrent1;
        seasonWarInput.batPosKey = player.batPosKey || "DH";
        seasonWarInput.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
      }
      const seasonWar = calculateHistoryRecordWAR(seasonWarInput, player);
      const seasonHistRec = {
        year: yearPlayed,
        age: agePlayed,
        leagueMode: player.leagueMode || "NPB",
        teamKey: player.teamKey,
        teamName: teamPlayedName,
        teamRank: teamSeasonRank,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: seasonContractStatus,
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
        minorLevelLabel: (playedInMLB && Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0)
          ? player.mlbMinorSeasonHistory.join("→")
          : "",
        stats2ByLevel: playedInMLB ? JSON.parse(JSON.stringify(ensureMlbMinorByLevelMap(player))) : null,
        salary: alreadyRecordedThisYear ? 0 : salaryPlayed,
        isMultiYear: Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1),
        isContinuationStint: alreadyRecordedThisYear,
        ovr: getPlayerOvr(player),
        statsSnapshot: { ...player.stats },
        stats1: { ...player.current1 },
        stats2: { ...player.current2 },
        war: seasonWar ? seasonWar.war : null,
        batWar: seasonWar ? seasonWar.batWar : null,
        pitWar: seasonWar ? seasonWar.pitWar : null,
        titles: titlesWon,
        farmTitles: farmTitlesWon,
        vComeback: isVComebackSeason
      };
      if (hasTwoWaySeasonData) {
        seasonHistRec.isTwoWaySeason = Boolean(isTwoWayNow);
        seasonHistRec.batStats1 = player.batCurrent1 ? { ...player.batCurrent1 } : null;
        seasonHistRec.batStats2 = player.batCurrent2 ? { ...player.batCurrent2 } : null;
        seasonHistRec.batOvr = twoWayBatOvrSeason;
        seasonHistRec.batPosKey = player.batPosKey || "DH";
        seasonHistRec.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
      }
      player.history.push(seasonHistRec);
    }
    player._hasRecordedStintThisYear = null;

    for (let key in player.current1) player.career1[key] = (player.career1[key] || 0) + player.current1[key];
    for (let key in player.current2) player.career2[key] = (player.career2[key] || 0) + player.current2[key];
    if (hasTwoWaySeasonData) {
      if (!player.batCareer1) player.batCareer1 = createStatObject(false);
      if (!player.batCareer2) player.batCareer2 = createStatObject(false);
      if (player.batCurrent1) {
        for (let key in player.batCurrent1) {
          if (typeof player.batCurrent1[key] === "number") {
            player.batCareer1[key] = (player.batCareer1[key] || 0) + player.batCurrent1[key];
          }
        }
      }
      if (player.batCurrent2) {
        for (let key in player.batCurrent2) {
          if (typeof player.batCurrent2[key] === "number") {
            player.batCareer2[key] = (player.batCareer2[key] || 0) + player.batCurrent2[key];
          }
        }
      }
      if (isTwoWayNow) {
        player.twoWayCareerYears = (player.twoWayCareerYears || 0) + 1;
      }
    }
  } else {
    player._hasRecordedStintThisYear = null;
  }

  // オフシーズン処理中は背後の成績テーブルで今年度が二重表示されないよう保護し、最新ランクをヘッダーへ即反映する
  player._inOffseasonWrap = true;
  updatePlayerRank(player, { isOffseason: true });
  updateUI();

  let seasonLog = `<div style="background: #2c5282; color: white; padding: 8px 15px; border-radius: 6px; margin: 10px 0;"><b style="font-size:16px;">■ ${yearPlayed}年 シーズン終了！</b></div>`;
  let teamLogHtml = "";
  if (includeSeasonWrapSummary && !skipHistoryPushOnce && !player.asianMidSeasonReleased) {
    const teamRes = await runPostseasonFlow(yearPlayed, teamPlayedName, teamSeasonRank, regRankRes.playerContrib);
    teamLogHtml = teamRes.log;
    seasonLog += teamRes.log;
    if (typeof checkAndRunAutumnSamuraiEvent === "function") {
      const autumnSamuraiLog = await checkAndRunAutumnSamuraiEvent(yearPlayed, player.current1);
      if (autumnSamuraiLog) {
        teamLogHtml += autumnSamuraiLog;
        seasonLog += autumnSamuraiLog;
      }
    }
  }
  let summaryVarianceHint = "";
  let summaryMlbBonusNote = "";
  if (titlesWon.length > 0 && includeSeasonWrapSummary) {
    const titleNames = titlesWon.map(t => t.name).join('、');
    seasonLog += `<span style="color: #d69e2e; font-weight: bold; font-size: 14px;">👑 ${titleNames} を獲得！</span><br>`;
    if (playedInMLB) {
      const hasMlbMvpOrCy = titlesWon.some(t => t && (t.name.includes("MVP") || t.name.includes("サイ・ヤング")) && !t.name.startsWith("月間MVP"));
      if (hasMlbMvpOrCy) {
        const awardBonus = 10000;
        player.funds = getFunds() + awardBonus;
        summaryMlbBonusNote = `MLB主要賞インセンティブ（+${formatMoney(awardBonus)}円）を獲得！`;
        seasonLog += `<span style="color: #b45309; font-weight: bold;">💎 【MLB主要賞インセンティブ】 MVP／サイ・ヤング賞受賞ボーナス +${formatMoney(awardBonus)}円 を獲得！</span><br>`;
      }
    }
  }
  if (player.lastSawamuraReport && !isVoluntaryRetire) {
    const sw = player.lastSawamuraReport;
    if (sw.noWinner && !sw.won) {
      seasonLog += `<span style="color: #4a5568; font-size: 12.5px;"><b>📋 【沢村賞】 該当者なし</b>（選考基準達成: ${sw.count}/7項目 / 先発陣全体が規定水準に届かず）</span><br>`;
    } else {
      const swColor = sw.won ? "#b7791f" : "#4a5568";
      const swHead = sw.won ? `🏆 【沢村賞受賞】 選考基準 ${sw.count}/7項目達成` : `📋 【沢村賞選考】 ${sw.count}/7項目達成（惜しくも選外）`;
      const missedTxt = sw.missedLabels.length > 0 ? ` / 未達: ${sw.missedLabels.join("・")}` : " / 満場一致7項目完全達成！";
      seasonLog += `<span style="color: ${swColor}; font-size: 12.5px;"><b>${swHead}</b>（達成: ${sw.metLabels.join("・")}${missedTxt}）</span><br>`;
    }
  }
  if (farmTitlesWon.length > 0 && includeSeasonWrapSummary) {
    const fTitleNames = farmTitlesWon.map(t => t.name).join('、');
    const campBoostNote = player.leagueMode === "NPB" ? "（監督信頼+6 / 来季春季キャンプA班抜擢ボーナス）" : "（監督信頼+6）";
    seasonLog += `<span style="color: #2f855a; font-weight: bold; font-size: 13px;">🏅 ファームタイトル獲得: ${fTitleNames}${campBoostNote}</span><br>`;
  }

  if (isScheduledSeasonEndRetire) {
    player.isRetired = true;
  }
  let shownVarianceInSummary = false;
  if (includeSeasonWrapSummary && !skipHistoryPushOnce) {
    const preMilestoneRes = recordEndOfSeasonSummaryHighlights(yearPlayed, playedLeagueMode, seasonMajorTitles, isVComebackSeason);
    const newlyRareForSummary = (preMilestoneRes && Array.isArray(preMilestoneRes.newlyUnlockedRare)) ? preMilestoneRes.newlyUnlockedRare : [];
    if (typeof getSeasonVarianceHintNote === "function") {
      summaryVarianceHint = getSeasonVarianceHintNote(player, player.current1);
      if (summaryVarianceHint) shownVarianceInSummary = true;
    }
    if (!isVoluntaryRetire) {
      applyNpbSeasonEndMinRegDays(player.current1);
    }
    const salaryPreview = isScheduledSeasonEndRetire ? null : previewNextSeasonSalary(titlesWon, teamSeasonRank);
    delete player._postingChoiceFromSummary;
    while (true) {
      const _ghostCmpThisYr = typeof evaluateGhostSeasonAndMilestones === "function"
        ? evaluateGhostSeasonAndMilestones(player, yearPlayed, player.current1, titlesWon)
        : null;
      const _scenarioProgThisYr = typeof evaluateScenarioSeasonProgress === "function"
        ? evaluateScenarioSeasonProgress(player, yearPlayed, player.current1, titlesWon)
        : null;
      if (_ghostCmpThisYr && Array.isArray(_ghostCmpThisYr.newlyUnlocked) && _ghostCmpThisYr.newlyUnlocked.length > 0 && typeof showAlertModal === "function") {
        const msLines = _ghostCmpThisYr.newlyUnlocked.map(m => `・${m.label}（+${(m.bonus || 30000).toLocaleString()}pt）`).join("\n");
        await showAlertModal(
          `🌟 【歴史塗り替え達成！】${_ghostCmpThisYr.modelLabel}`,
          `史実の偉大な壁を打ち破りました！\n\n${msLines}`,
          "歴史に名を刻む",
          { policyKey: "career_milestone_major", forceShow: true }
        );
      }
      if (_scenarioProgThisYr && _scenarioProgThisYr.newlyCleared && typeof showAlertModal === "function") {
        await showAlertModal(
          `🏆 【シナリオクリア！ランク${_scenarioProgThisYr.clearRank}】`,
          `${_scenarioProgThisYr.title} をクリアしました！\n\n・達成内容: ${_scenarioProgThisYr.detail}\n・クリアボーナスがキャリアスコアに加算されました！\n\nこのまま現役引退までキャリアを続けることもできます。`,
          "栄光を胸に次へ進む",
          { policyKey: "career_milestone_major", forceShow: true }
        );
      }
      const postingStatus = !isVoluntaryRetire
        ? evaluateNpbOffseasonPostingState(player.current1, titlesWon, { isSummaryStage: true })
        : null;
      const reviewRes = await showSeasonSummaryModal(
        yearPlayed,
        teamPlayedName,
        player.current1,
        player.current2,
        player.currentMonthlyStats || [],
        teamLogHtml,
        titlesWon,
        salaryPreview,
        {
          farmTitlesWon,
          sawamuraReport: !isVoluntaryRetire ? player.lastSawamuraReport : null,
          isVComebackSeason,
          newlyUnlockedRare: newlyRareForSummary,
          varianceHintHtml: summaryVarianceHint,
          mlbBonusNote: summaryMlbBonusNote,
          postingStatus
        }
      );
      if (reviewRes === "petition") {
        await openTeamPetitionModal(true);
        continue;
      }
      if ((reviewRes === "posting_go" || reviewRes === "posting_skip") && (typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting)) {
        player._postingChoiceFromSummary = reviewRes === "posting_go" ? "go" : "skip";
      }
      break;
    }
  }

  const offSeasonYear = yearPlayed;
  const seasonSnapshot = { ...player.current1 };
  const seasonSnapshot2 = { ...player.current2 };
  const batSeasonSnapshot1 = player.batCurrent1 ? { ...player.batCurrent1 } : null;
  const batSeasonSnapshot2 = player.batCurrent2 ? { ...player.batCurrent2 } : null;

  let offSeasonLog = `<div style="background: #edf2f7; color: #333; padding: 10px; border-radius: 6px; margin: 10px 0; border-left: 4px solid #4a5568;"><b>■ ${offSeasonYear}年 オフシーズン動向</b><br>`;

  const hasPlayedAnyGame = (player.current1.teamG || 0) > 0 || (player.current1.g || 0) > 0 || (player.current2.g || 0) > 0;
  const effectiveSalaryPlayed = (skipHistoryPushOnce || (isVoluntaryRetire && !hasPlayedAnyGame)) ? 0 : salaryPlayed;
  if (isVoluntaryRetire && !hasPlayedAnyGame && player.history.length > 0) {
    player.history[player.history.length - 1].salary = 0;
    player.history[player.history.length - 1].teamRank = null;
  }
  let buyoutOffsetTopUp = 0;
  if (!skipHistoryPushOnce && !(isVoluntaryRetire && !hasPlayedAnyGame)) {
    const gYears = Math.max(0, Math.floor(Number(player.mlbBuyoutGuaranteedYears) || 0));
    const gAnnual = Math.max(0, Number(player.mlbBuyoutGuaranteedAnnual) || 0);
    const gStartYear = Number(player._mlbBuyoutStartYear) || 0;
    if (gYears > 0 && gAnnual > 0 && offSeasonYear >= gStartYear) {
      buyoutOffsetTopUp = Math.max(0, gAnnual - effectiveSalaryPlayed);
      player.mlbBuyoutGuaranteedYears = gYears - 1;
      if (player.mlbBuyoutGuaranteedYears <= 0) {
        player.mlbBuyoutGuaranteedYears = 0;
        player.mlbBuyoutGuaranteedAnnual = 0;
        delete player._mlbBuyoutStartYear;
      }
    }
  }
  player.totalSalary += effectiveSalaryPlayed + buyoutOffsetTopUp;
  player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, effectiveSalaryPlayed || 0, player.salary || 0);
  const deferredAnnualNow = (player.leagueMode === "MLB" && effectiveSalaryPlayed > 0)
    ? Math.min(effectiveSalaryPlayed, Math.max(0, Number(player.mlbDeferredAnnualAmount) || 0))
    : 0;
  const cashSalaryPlayed = Math.max(0, effectiveSalaryPlayed - deferredAnnualNow);
  player.funds = getFunds() + cashSalaryPlayed + buyoutOffsetTopUp;
  if (deferredAnnualNow > 0) {
    player.mlbDeferredBalance = (Number(player.mlbDeferredBalance) || 0) + deferredAnnualNow;
  }
  if (buyoutOffsetTopUp > 0) {
    offSeasonLog += `<span style="color: #0f766e; font-weight: bold;">💼 【MLB解雇後・残余保証年俸補填（相殺適用）】旧球団より差額 ${formatMoney(buyoutOffsetTopUp)}円 を受領（残り保証${player.mlbBuyoutGuaranteedYears}年）</span><br>`;
  }

  let transferRes = { log: "", transferred: false, movedTeam: false, mlbStayYears: 0 };
  if (isVoluntaryRetire) {
    player.injuryHalvedNextSeason = false;
    player._conservativeTherapyRisk = false;
    offSeasonLog += `<span style="color: #744210; font-weight: bold; font-size: 15px;">🎤 今季限りでの現役引退を表明しました。</span><br>`;
  } else {
    delete player._rpFatigueInjuryMult;
    delete player._workloadFatigueInjuryMult;
    if (player.isPitcher) {
      const g1Rel = seasonSnapshot.g || 0;
      const isRelieverOff = (player.pitcherRole || "SP") !== "SP";
      const highWorkloadThreshold = playedInMLB ? 55 : 50;
      const singleOverworkThreshold = playedInMLB ? 68 : 62;
      const twoYearOverworkThreshold = playedInMLB ? 125 : 115;
      if (isRelieverOff) {
        const prevG1Rel = Number(player.rpPrevSeasonG) || 0;
        const twoYearTotalG = prevG1Rel + g1Rel;
        if (g1Rel >= highWorkloadThreshold) {
          player.rpHighWorkloadStreak = (player.rpHighWorkloadStreak || 0) + 1;
        } else {
          player.rpHighWorkloadStreak = 0;
        }
        player.rpPrevSeasonG = g1Rel;

        const hasStreakOverwork = (player.rpHighWorkloadStreak || 0) >= 3;
        const hasTwoYearOverwork = prevG1Rel > 0 && twoYearTotalG >= twoYearOverworkThreshold;
        const hasSingleOverwork = g1Rel >= singleOverworkThreshold;
        const isCloserRole = (player.pitcherRole || "RP") === "CP";
        let triggeredRpFatigue = false;
        if (hasStreakOverwork || hasTwoYearOverwork || hasSingleOverwork) {
          const recCurRel = player.stats?.recovery ?? 40;
          const multiTrigger = (hasSingleOverwork && (hasStreakOverwork || hasTwoYearOverwork));
          let fatigueProb = multiTrigger ? 0.72 : (hasSingleOverwork ? 0.60 : 0.52);
          if ((player.age || 25) >= 30) fatigueProb = Math.min(0.75, fatigueProb + 0.05);
          if (isCloserRole) fatigueProb *= 0.85; // 1イニング限定になりやすい抑えは中継ぎより負担軽減
          // 回復B(70)以上で段階的に勤続疲労を軽減
          if (recCurRel >= 90) fatigueProb *= 0.40;      // 回復S: 大幅軽減（鉄腕ルート）
          else if (recCurRel >= 80) fatigueProb *= 0.62; // 回復A: 中程度軽減
          else if (recCurRel >= 70) fatigueProb *= 0.80; // 回復B: 軽度軽減

          if (Math.random() < fatigueProb) {
            triggeredRpFatigue = true;
            const recLoss = recCurRel >= 90 ? 1
              : (recCurRel >= 80 ? (1 + (Math.random() < 0.40 ? 1 : 0))
              : (recCurRel >= 70 ? 2 : (2 + Math.floor(Math.random() * 3))));
            const velLoss = recCurRel >= 70 ? 1 : (1 + (Math.random() < 0.45 ? 1 : 0));
            player.stats.recovery = Math.max(20, (player.stats.recovery ?? 40) - recLoss);
            player.stats.velocity = Math.max(20, (player.stats.velocity || 50) - velLoss);
            player._rpFatigueInjuryMult = recCurRel >= 80 ? 1.22 : 1.35;
            if (!player._reliefFatigueLoss) player._reliefFatigueLoss = { velocity: 0, recovery: 0 };
            player._reliefFatigueLoss.velocity += velLoss;
            player._reliefFatigueLoss.recovery += recLoss;
            const fatigueReasonTxt = hasSingleOverwork
              ? `単年${g1Rel}登板`
              : (hasTwoYearOverwork
                ? `2年計${twoYearTotalG}登板`
                : `${player.rpHighWorkloadStreak}年連続${highWorkloadThreshold}登板以上`);
            offSeasonLog += `<span style="color:#b91c1c; font-weight:bold;">⚠️ 【リリーフ勤続疲労】連年のフル回転による金属疲労・勤続疲労が蓄積（回復・球威低下）（${fatigueReasonTxt} / 回復-${recLoss}・球威-${velLoss} / 翌季故障リスク上昇）</span><br>`;
            recordCareerHighlight("⚠️ 【リリーフ勤続疲労】連年のフル回転による金属疲労・勤続疲労が蓄積（回復・球威低下）。");
          }
        }
        if (!triggeredRpFatigue) {
          const lossObj = player._reliefFatigueLoss;
          if (lossObj && (lossObj.velocity > 0 || lossObj.recovery > 0) && g1Rel <= 50) {
            const curAgeRel = player.age || 25;
            const healProb = curAgeRel <= 31 ? 0.70 : (curAgeRel <= 34 ? 0.40 : 0.18);
            if (Math.random() < healProb) {
              const recVel = lossObj.velocity > 0 ? Math.min(lossObj.velocity, 1 + (curAgeRel <= 31 && lossObj.velocity >= 2 ? 1 : 0)) : 0;
              const recRec = lossObj.recovery > 0 ? Math.min(lossObj.recovery, 2) : 0;
              if (recVel > 0 || recRec > 0) {
                player.stats.velocity = Math.min(99, (player.stats.velocity || 50) + recVel);
                player.stats.recovery = Math.min(99, (player.stats.recovery || 50) + recRec);
                lossObj.velocity = Math.max(0, lossObj.velocity - recVel);
                lossObj.recovery = Math.max(0, lossObj.recovery - recRec);
                offSeasonLog += `<span style="color:#0f766e; font-weight:bold;">💚 【勤続疲労の回復】 登板負担が軽減されたことで疲労が抜け、球威と回復力が持ち直しました（球速+${recVel} / 回復+${recRec}）。</span><br>`;
              }
            }
          }
        }
      } else {
        player.rpHighWorkloadStreak = 0;
        player.rpPrevSeasonG = 0;
        // 先発（SP）の超酷使・勤続疲労（NPB180回 / MLB200回を3年連続、または単年NPB200回 / MLB220回超）
        const ipSp = (seasonSnapshot.ipOuts || 0) / 3;
        const spHighIpThreshold = playedInMLB ? 200 : 180;
        const spSingleOverworkIp = playedInMLB ? 220 : 200;
        if (ipSp >= spHighIpThreshold) {
          player.spHighWorkloadStreak = (player.spHighWorkloadStreak || 0) + 1;
        } else {
          player.spHighWorkloadStreak = 0;
        }
        const hasSpStreak = (player.spHighWorkloadStreak || 0) >= 3;
        const hasSpSingle = ipSp >= spSingleOverworkIp;
        if (hasSpStreak || hasSpSingle) {
          const recCurSp = player.stats?.recovery ?? 45;
          let spFatigueProb = hasSpSingle ? 0.38 : 0.28;
          if ((player.age || 25) >= 30) spFatigueProb += 0.05;
          if (player.growthCurve === "super_late") spFatigueProb *= 0.65;
          if (recCurSp >= 90) spFatigueProb *= 0.35;
          else if (recCurSp >= 80) spFatigueProb *= 0.58;
          else if (recCurSp >= 70) spFatigueProb *= 0.78;
          if (Math.random() < spFatigueProb) {
            player._workloadFatigueInjuryMult = recCurSp >= 80 ? 1.15 : 1.24;
            const dropStam = Math.random() < 0.55 ? 1 : 0;
            const dropVelSp = (!dropStam && Math.random() < 0.45) ? 1 : 0;
            if (dropStam > 0) player.stats.stamina = Math.max(20, (player.stats.stamina || 50) - dropStam);
            if (dropVelSp > 0) player.stats.velocity = Math.max(20, (player.stats.velocity || 50) - dropVelSp);
            const spReason = hasSpSingle ? `単年${ipSp.toFixed(1)}回` : `${player.spHighWorkloadStreak}年連続${spHighIpThreshold}回以上`;
            const spLossTxt = dropStam > 0 ? "スタミナ-1 / " : (dropVelSp > 0 ? "球速-1 / " : "");
            offSeasonLog += `<span style="color:#b45309; font-weight:bold;">⚠️ 【先発・投球過多疲労】長年のイニング負担が蓄積（${spReason} / ${spLossTxt}翌季故障リスクやや上昇）</span><br>`;
            recordCareerHighlight(`⚠️ 【先発・投球過多疲労】${spReason}の登板負担が蓄積。`);
          }
        }
      }
    } else {
      // 野手の勤続疲労：捕手（最重）と二遊間（ごく軽め）のみ対象（3B/1B/OF/DHは対象外）
      const g1Bat = seasonSnapshot.g || 0;
      const curPosKeyFat = player.posKey || "OF";
      if (curPosKeyFat === "C") {
        player.miHighWorkloadStreak = 0;
        const cHighG = playedInMLB ? 130 : 120;
        const cSingleG = playedInMLB ? 142 : 135;
        if (g1Bat >= cHighG) player.catcherHighWorkloadStreak = (player.catcherHighWorkloadStreak || 0) + 1;
        else player.catcherHighWorkloadStreak = 0;
        const hasCStreak = (player.catcherHighWorkloadStreak || 0) >= 3;
        const hasCSingle = g1Bat >= cSingleG;
        if (hasCStreak || hasCSingle) {
          let cProb = hasCSingle ? 0.45 : 0.36;
          if ((player.age || 25) >= 30) cProb += 0.08;
          if (player.growthCurve === "super_late") cProb *= 0.65;
          if (Math.random() < cProb) {
            const spdLossC = ((player.age || 25) >= 30 && Math.random() < 0.45) ? 2 : 1;
            player.stats.speed = Math.max(15, (player.stats.speed || 40) - spdLossC);
            player._workloadFatigueInjuryMult = player.growthCurve === "super_late" ? 1.14 : 1.22;
            const cReason = hasCSingle ? `単年${g1Bat}試合出場` : `${player.catcherHighWorkloadStreak}年連続${cHighG}試合以上`;
            offSeasonLog += `<span style="color:#b45309; font-weight:bold;">⚠️ 【捕手・膝腰の勤続疲労】正捕手としての反復負荷が蓄積（${cReason} / 走力-${spdLossC} / 翌季故障リスク上昇）</span><br>`;
            recordCareerHighlight(`⚠️ 【捕手・勤続疲労】${cReason}の負担から膝・腰に疲労が蓄積。`);
          }
        }
      } else if (curPosKeyFat === "SS" || curPosKeyFat === "2B") {
        player.catcherHighWorkloadStreak = 0;
        const miHighG = playedInMLB ? 150 : 135;
        if (g1Bat >= miHighG) player.miHighWorkloadStreak = (player.miHighWorkloadStreak || 0) + 1;
        else player.miHighWorkloadStreak = 0;
        if ((player.miHighWorkloadStreak || 0) >= 4) {
          let miProb = 0.22;
          if ((player.age || 25) >= 31) miProb += 0.08;
          if (player.growthCurve === "super_late") miProb *= 0.65;
          if (Math.random() < miProb) {
            player.stats.speed = Math.max(15, (player.stats.speed || 40) - 1);
            const defLossMi = ((player.age || 25) >= 30 && Math.random() < 0.50) ? 1 : 0;
            if (defLossMi > 0) player.stats.defense = Math.max(15, (player.stats.defense || 40) - defLossMi);
            player._workloadFatigueInjuryMult = 1.15;
            const defTxtMi = defLossMi > 0 ? "・守備-1" : "";
            offSeasonLog += `<span style="color:#b45309; font-weight:bold;">⚠️ 【二遊間・下半身の勤続疲労】${player.miHighWorkloadStreak}年連続のフル稼働で下半身に疲労が蓄積（走力-1${defTxtMi} / 翌季故障リスクやや上昇）</span><br>`;
            recordCareerHighlight(`⚠️ 【二遊間・勤続疲労】${player.miHighWorkloadStreak}年連続${miHighG}試合以上の負担が下半身に蓄積。`);
          }
        }
      } else {
        player.catcherHighWorkloadStreak = 0;
        player.miHighWorkloadStreak = 0;
      }
    }
    player._offseasonMedicalCheckedThisYear = false;
    player._offseasonSurgeryApplied = false;
    const preMedRes = await checkOffseasonMedicalExam(seasonSnapshot, "PRE_CONTRACT", 0.5);
    if (preMedRes && preMedRes.log) {
      offSeasonLog += preMedRes.log;
    }
    player.injuryHalvedNextSeason = false;
    const minSalBonus = calculateMinimumSalaryBonus(player, salaryPlayed, seasonSnapshot.g || 0);
    if (minSalBonus > 0) {
      player.totalSalary += minSalBonus;
      player.funds = getFunds() + minSalBonus;
      offSeasonLog += `<span style="color: #2f855a; font-weight: bold;">💵 【一軍最低年俸保証（参稼報酬）】 一軍出場により追加報酬 +${formatMoney(minSalBonus)}円 を獲得！</span><br>`;
    }
  }

  // 当年1軍公式戦（全スティント合算）による単年・通算マイレコード判定＆更新通知
  if (!skipHistoryPushOnce && ["NPB", "MLB", "KBO", "CPBL"].includes(playedLeagueMode) && (!isVoluntaryRetire || hasPlayedAnyGame)) {
    const allYearStints = (Array.isArray(player.history) ? player.history : []).filter(h =>
      h && h.year === yearPlayed && ["NPB", "MLB", "KBO", "CPBL"].includes(h.leagueMode || "NPB")
    );
    let fullYearStats1 = seasonSnapshot;
    if (allYearStints.length > 1 && typeof createStatObject === "function") {
      fullYearStats1 = createStatObject(Boolean(player.isPitcher));
      allYearStints.forEach(st => {
        const s1 = st.stats1 || {};
        Object.keys(fullYearStats1).forEach(k => {
          if (typeof s1[k] === "number") fullYearStats1[k] = (fullYearStats1[k] || 0) + s1[k];
        });
      });
    } else if (allYearStints.length === 1 && allYearStints[0].stats1) {
      fullYearStats1 = allYearStints[0].stats1;
    }
    const seasonWarForRec = typeof getSeasonTotalWAR === "function"
      ? getSeasonTotalWAR(player, yearPlayed, null, seasonSnapshot)
      : null;
    const allBroken = [];
    if (typeof updateSingleSeasonMyRecords === "function") {
      const regPAForRec = { NPB: 443, MLB: 502, KBO: 446, CPBL: 372 }[playedLeagueMode] || 443;
      const regIPOutsForRec = ({ NPB: 143, MLB: 162, KBO: 144, CPBL: 120 }[playedLeagueMode] || 143) * 3;
      const recPa = (fullYearStats1.ab || 0) + (fullYearStats1.bb || 0) + (fullYearStats1.hbp || 0) + (fullYearStats1.sf || 0);
      const recObp = (recPa >= regPAForRec && recPa > 0)
        ? ((fullYearStats1.h || 0) + (fullYearStats1.bb || 0) + (fullYearStats1.hbp || 0)) / recPa
        : null;
      const recIpOuts = fullYearStats1.ipOuts || 0;
      const recK9 = (recIpOuts >= regIPOutsForRec && recIpOuts > 0)
        ? ((fullYearStats1.so || 0) * 9) / (recIpOuts / 3)
        : null;
      const singleRes = updateSingleSeasonMyRecords(player, {
        year: yearPlayed,
        age: agePlayed,
        leagueMode: playedLeagueMode,
        teamName: teamPlayedName,
        stats1: fullYearStats1,
        h: fullYearStats1.h || 0,
        rbi: fullYearStats1.rbi || 0,
        sb: fullYearStats1.sb || 0,
        obp: recObp,
        hold: fullYearStats1.hld || 0,
        k9: recK9,
        g: fullYearStats1.g || 0,
        ip: recIpOuts / 3,
        titleCount: player.totalTitles || 0,
        seasonWar: seasonWarForRec,
        salary: effectiveSalaryPlayed
      });
      if (singleRes && Array.isArray(singleRes.brokenList)) {
        allBroken.push(...singleRes.brokenList.map(b => ({ ...b, scopeLabel: "単年" })));
      }
    }
    if (typeof updateCareerMyRecords === "function") {
      const careerRes = updateCareerMyRecords(player, { includeCurrent: false });
      if (careerRes && Array.isArray(careerRes.brokenList)) {
        allBroken.push(...careerRes.brokenList.map(b => ({ ...b, scopeLabel: "通算" })));
      }
    }
    if (allBroken.length > 0) {
      const toastMsg = allBroken
        .map(b => `[${b.scopeLabel}] ${b.label} ${b.current.display}（旧:${b.prev.display}）`)
        .join(" / ");
      if (typeof pushGameToast === "function") {
        pushGameToast("🏆 自己歴代レコード更新！", toastMsg);
      }
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect("🏆 自己歴代レコード更新！");
      }
      seasonLog += `<div style="background: #fffbeb; color: #78350f; padding: 10px; border-radius: 6px; margin: 8px 0; border: 1px solid #f59e0b; border-left: 4px solid #d97706;">` +
        allBroken.map(b => `<div><b>🏆【自己歴代レコード更新（${b.scopeLabel}）】${b.label}：${b.current.display}</b>（旧記録: ${b.prev.display} / ${b.prev.playerName}）</div>`).join("") +
        `</div>`;
    }
  }
  if (typeof updateReplayDexFromPlayer === "function") {
    const _seasonHistEntry = Array.isArray(player.history)
      ? [...player.history].reverse().find(h => h && !h.isMidSeasonStint && Number(h.year) === Number(yearPlayed) && h.teamName === teamPlayedName)
      : null;
    const _hasOfficialThisSeason = Boolean(
      (_seasonHistEntry && _seasonHistEntry.stats1 && (_seasonHistEntry.stats1.g || 0) > 0) ||
      (player.current1 && (player.current1.g || 0) > 0)
    );
    const _wonAnyReplayChamp = Boolean(
      _hasOfficialThisSeason && (
        (player.leagueChampions || 0) > _npb12LcBefore ||
        (player.japanChampions || 0) > _npb12JcBefore ||
        (player.wsChampions || 0) > _replayWcBefore ||
        (player.kboChampions || 0) > _replayKcBefore ||
        (player.cpblChampions || 0) > _replayCcBefore ||
        (_seasonHistEntry && _seasonHistEntry.wonChamp) ||
        (playedLeagueMode !== "MLB" && teamSeasonRank === 1 && !(playedLeagueMode === "NPB" && player.isIkusei))
      )
    );
    updateReplayDexFromPlayer(player, {
      year: yearPlayed,
      leagueMode: playedLeagueMode,
      teamKey: playedTeamKeyNpb12,
      teamName: teamPlayedName,
      teamRank: teamSeasonRank,
      officialPlayed: _hasOfficialThisSeason,
      wonChamp: _wonAnyReplayChamp,
      seasonTitles: seasonMajorTitles
    });
  }
  if (typeof updateNpb12MasteryFromPlayer === "function") {
    const wonLgNpb12 = (player.leagueChampions || 0) > _npb12LcBefore || (playedLeagueMode === "NPB" && teamSeasonRank === 1);
    const wonJpNpb12 = (player.japanChampions || 0) > _npb12JcBefore;
    updateNpb12MasteryFromPlayer(player, {
      year: yearPlayed,
      leagueMode: playedLeagueMode,
      teamKey: playedTeamKeyNpb12,
      teamName: teamPlayedName,
      teamRank: teamSeasonRank,
      wonLeagueChamp: wonLgNpb12,
      wonJapanChamp: wonJpNpb12,
      isSeasonWrap: true
    });
  }

  if (!isVoluntaryRetire) {
    if (player.asianMidSeasonReleased) {
      player.asianMidSeasonReleased = false;
      const releaseRes = await startReleaseAndTryoutFlow("ASIAN_RELEASE", teamPlayedName);
      if (releaseRes.retired) player.isRetired = true;
      offSeasonLog += releaseRes.log;
    } else if (player.pendingDirectMlbNpbDraft) {
      player.pendingDirectMlbNpbDraft = false;
      const draftRetLog = await returnViaNPBDraftFromDirectMLB(true);
      offSeasonLog += draftRetLog;
    } else if (player.pendingNpbReturnNextYear) {
      player.pendingNpbReturnNextYear = false;
      offSeasonLog += `<span style="color: #2b6cb0; font-weight: bold;">🇯🇵 【来季NPB復帰】 事前契約に基づき、来季開幕から${teamPlayedName}で日本球界復帰となります（年俸${formatMoney(player.salary)}円）。</span><br>`;
    } else if (player.leagueMode !== "MLB" && player.isIkusei) {
      const ikRes = evaluateOffseasonIkuseiStatus(player, seasonSnapshot2);
      if (ikRes.action === "PROMOTE_OFFSEASON") {
        recordCareerHighlight(`🎉 オフの契約更改で${teamPlayedName}の支配下登録へ昇格（背番号#${player.uniformNumber}）。`);
        await showAlertModal("🎉 支配下選手登録へ昇格！", ikRes.message, "1軍を目指す！", {
          policyKey: "career_milestone_major",
          forceShow: true,
          phaseLabel: ikRes.promoReasonTag || "【2軍無双で実力昇格】",
          phaseIcon: "🎉",
          tone: "positive",
          summaryItems: [
            { label: "昇格ルート", value: ikRes.promoReasonTag || "【2軍無双で実力昇格】", tone: "positive" },
            { label: "背番号変更", value: `#${ikRes.oldNumber || "---"} ➔ #${ikRes.newNumber || player.uniformNumber}`, tone: "special" },
            { label: "契約年俸", value: `${formatMoney(ikRes.newSalary)}円`, tone: "positive" }
          ]
        });
        offSeasonLog += `<span style="color: #2f855a; font-weight: bold;">🎉 【支配下昇格】 ${ikRes.message}</span><br>`;
      } else if (ikRes.action === "RELEASE_IKUSEI") {
        offSeasonLog += `<span style="color: #c53030; font-weight: bold;">🚨 ${ikRes.message}</span><br>`;
        let releaseRes = { retired: false, log: "" };
        try {
          releaseRes = await startReleaseAndTryoutFlow("SENRYOKUGAI", teamPlayedName, 0, {
            fromIkuseiAutoFreeAgent: Boolean(ikRes.isAutoFreeAgentOct31),
            declinedSameTeamOffer: false
          });
        } catch (ikRelErr) {
          console.error("育成戦力外フロー中にエラー:", ikRelErr);
          releaseRes = { retired: false, log: "" };
        }
        if (releaseRes.retired) {
          player.isRetired = true;
        } else if (!player.isIkusei) {
          // 他球団の支配下オファーを受諾した場合：育成フラグ・オフ処理フラグを確実に解除し、新シーズン初期化へ進める
          player.isIkusei = false;
          player.ikuseiType = "NONE";
          player.ikuseiYears = 0;
          if (player.draftRank === "IKUSEI") {
            if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = "IKUSEI";
            player.wasDraftedIkusei = true;
            player.draftRank = null;
          }
          player.isRetired = false;
          player.current1 = createStatObject(player.isPitcher);
          player.current2 = createStatObject(player.isPitcher);
          if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.batCurrent1 || player.batCurrent2) {
            player.batCurrent1 = createStatObject(false);
            player.batCurrent2 = createStatObject(false);
          }
          player.batStintBase1 = null;
          player.batStintBase2 = null;
          player._lastSpStartGameIdx = -99;
          player.currentMonthlyStats = [];
          if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(true);
          else player.seasonHighlights = [];
        }
        if (!releaseRes.retired && (player.senryokugaiAge || 0) >= 28) {
          player._hasReturnedFromSenryokugai = true;
        }
        offSeasonLog += releaseRes.log;
      } else {
        if (player.leagueMode === "NPB" && ikRes.isAutoFreeAgentOct31) {
          const autoFaRes = await handleNpbIkuseiOct31AutoFreeAgent(ikRes, teamPlayedName);
          if (autoFaRes.handled) {
            if (autoFaRes.retired) player.isRetired = true;
            offSeasonLog += autoFaRes.log;
          } else {
            offSeasonLog += `<span style="color: #047857; font-weight: bold;">🌱 【育成契約更改】 ${ikRes.message}</span><br>`;
          }
        } else {
          offSeasonLog += `<span style="color: #047857; font-weight: bold;">🌱 【育成契約更改】 ${ikRes.message}</span><br>`;
        }
      }
    } else {
      let expiredPrefixOverride = "";
      let justExpiredMultiYear = false;
      if (player.contractYearsLeft === 1) {
        justExpiredMultiYear = Boolean(player.isMultiYearContract);
        const expireLabel = player.isMultiYearContract ? "【複数年契約 満了】" : "【契約満了】";
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        expiredPrefixOverride = `<span style="color: #c53030; font-weight: bold;">${expireLabel}</span> `;
      }

      const isFired = player._tradedViaPetitionThisOffseason ? false : checkSenryokugai();
      if (isFired) {
        const releaseRes = await startReleaseAndTryoutFlow("SENRYOKUGAI", teamPlayedName);
        if (releaseRes.retired) {
          player.isRetired = true;
          offSeasonLog += (releaseRes.log || "") + "</div>";
          const gLogRet = document.getElementById("gameLog");
          if (gLogRet) gLogRet.innerHTML = seasonLog + offSeasonLog + gLogRet.innerHTML;
          delete player._inOffseasonWrap;
          player.current1 = createStatObject(player.isPitcher);
          player.current2 = createStatObject(player.isPitcher);
          if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.batCurrent1 || player.batCurrent2) {
            player.batCurrent1 = createStatObject(false);
            player.batCurrent2 = createStatObject(false);
          }
          const lastHistRet = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
          const milestoneSnapRet = seasonSnapshot ? {
            ...seasonSnapshot,
            _isSeasonSnapshot: true,
            _leagueMode: (lastHistRet && lastHistRet.leagueMode) || player.leagueMode,
            _age: (lastHistRet && lastHistRet.age) || player.age,
            _year: (lastHistRet && lastHistRet.year) || player.calendarYear
          } : null;
          checkMilestones(milestoneSnapRet, seasonMajorTitles);
          if (!player.secondCareer && !releaseRes.proToCorp) {
            await offerSecondCareerOnRetirement();
          }
          if (typeof updateReplayDexFromPlayer === "function") {
            updateReplayDexFromPlayer(player, { isRetired: true });
          }
          if (typeof updateNpb12MasteryFromPlayer === "function") {
            updateNpb12MasteryFromPlayer(player, { isRetired: true });
          }
          updateUI();
          processRetirement();
          saveGameState("retired");
          return;
        }
        if ((player.senryokugaiAge || 0) >= 28) {
          player._hasReturnedFromSenryokugai = true;
        }
        offSeasonLog += releaseRes.log;
      } else {

      // 契約更改前の精密検査で手術（来季開幕間に合わない長期離脱）が決まった場合、複数年契約残がなければ育成再契約打診の可能性
      let handledSurgeryIkusei = false;
      if (player._offseasonSurgeryApplied && player.leagueMode === "NPB" && !player.isIkusei && player.contractYearsLeft === 0 && !isNpbIkuseiForbiddenByMlbPedigree(player)) {
        const regLvSurg = typeof getEstablishedFirstTeamRegularLevel === "function" ? getEstablishedFirstTeamRegularLevel(player) : 0;
        const surgInjLeft = player.injuryGamesLeft || 0;
        const surgBaseProb = regLvSurg === 0 ? 0.72 : (regLvSurg === 1 ? 0.48 : (surgInjLeft >= 90 ? 0.42 : 0.28));
        const canOfferSurgIkusei = surgInjLeft >= 40 && Math.random() < surgBaseProb;
        if (canOfferSurgIkusei) {
          handledSurgeryIkusei = true;
          const proposedSalSurg = calcProposedIkuseiDemotionSalary(player, "REHAB_RESIGN");
          const curUniSurg = (player.uniformNumber !== null && player.uniformNumber !== undefined && player.uniformNumber !== "") ? `#${player.uniformNumber}` : "---";
          const surgIkChoice = await triggerEvent({
            title: "🏥 【手術に伴う契約見直し】育成再契約の打診",
            phaseLabel: "リハビリ退避・育成打診",
            phaseIcon: "🏥",
            tone: "teal",
            summaryItems: [
              { label: "球団方針", value: "構想内（リハビリ退避枠）", tone: "positive" },
              { label: "元背番号", value: `${curUniSurg}を保留（復帰時優先）`, tone: "special" },
              { label: "提示年俸", value: `${formatMoney(proposedSalSurg)}円（高水準維持）`, tone: "positive" },
              { label: "復帰基準", value: "緩和（完治・実戦確認で即復帰候補）", tone: "positive" }
            ],
            text: `契約更改前の精密検査で長期離脱（来季全休見込み）の手術が決まったため、${teamPlayedName}から一度支配下枠を外して【リハビリ育成契約】へ切り替える打診を受けました。\n\n来季の完治・支配下復帰を目指すか、断って自由契約で他球団を探すか選択してください。`,
            choices: [
              {
                label: "🏥 リハビリ育成契約を受け入れる",
                tone: "positive",
                badges: [
                  { text: "構想内・リハビリ専念", cls: "badge-positive" },
                  { text: "元背番号保留", cls: "badge-special" },
                  { text: "復帰基準緩和", cls: "badge-positive" }
                ],
                note: `年俸${formatMoney(proposedSalSurg)}円・背番号3桁（完治後は元${curUniSurg}で復帰最有力）`,
                value: "accept"
              },
              {
                label: "🚪 育成契約を断り、自由契約となって他球団を探す",
                tone: "warning",
                badges: [
                  { text: "新天地でリセット", cls: "badge-special" },
                  { text: "無所属リスク", cls: "badge-danger" }
                ],
                note: "自由契約で他球団を探す",
                value: "reject"
              }
            ]
          });
          if (surgIkChoice === "accept") {
            if (typeof removeReleasedByTeam === "function") removeReleasedByTeam(player, player.teamKey);
            const resMsg = assignIkuseiContract(player, "REHAB_RESIGN", false);
            recordCareerHighlight(`🏥 手術による長期離脱に伴い、${teamPlayedName}とリハビリ育成契約を締結（背番号#${player.uniformNumber}）。`);
            offSeasonLog += `<span style="color: #047857; font-weight: bold;">🌱 【手術に伴う育成契約】 ${resMsg}</span><br>`;
          } else {
            const releaseRes = await startReleaseAndTryoutFlow("FREE_AGENT_BY_IKUSEI_REJECT", teamPlayedName);
            if (releaseRes.retired) player.isRetired = true;
            offSeasonLog += releaseRes.log;
          }
          if (!player.isRetired) {
            const offSeasonEventLog = await checkOffseasonEvents(seasonSnapshot, titlesWon, true, surgIkChoice === "reject");
            if (offSeasonEventLog) offSeasonLog += offSeasonEventLog;
          }
        }
      }

      if (!handledSurgeryIkusei) {
      const demotionRes = await checkOffseasonIkuseiDemotion(seasonSnapshot, seasonSnapshot2, teamPlayedName);
      if (demotionRes.triggered) {
        offSeasonLog += demotionRes.log;
        if (demotionRes.choseFreeAgent) {
          const releaseRes = await startReleaseAndTryoutFlow("FREE_AGENT_BY_IKUSEI_REJECT", teamPlayedName);
          if (releaseRes.retired) player.isRetired = true;
          offSeasonLog += releaseRes.log;
        }
        if (!player.isRetired) {
          const offSeasonEventLog = await checkOffseasonEvents(seasonSnapshot, titlesWon, true, demotionRes.choseFreeAgent);
          if (offSeasonEventLog) offSeasonLog += offSeasonEventLog;
        }
      } else {
      const isKboPendingMil = player.leagueMode === "KBO"
        && !(typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "KBO") : true)
        && (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP") === "KR"
        && (player.militaryStatus || "PENDING") === "PENDING";
      if (player.leagueMode === "MLB") {
        player.mlbContractElapsedYears = (player.mlbContractElapsedYears || 0) + 1;
        if (player.mlbHasReached40Man) {
          const mlbYrCap = Math.max(1, player.mlbYearsCount || 1);
          player.mlb40ManYearsCount = Math.min(mlbYrCap, Math.max(0, player.mlb40ManYearsCount || 0) + 1);
        }
      }
      if (!player._tradedViaPetitionThisOffseason && (player.contractYearsLeft === 0 || player.leagueMode === "MLB" || isKboPendingMil)) {
        transferRes = await checkOffseasonTransferEvents(seasonSnapshot, titlesWon);
      }

      if (typeof checkAndNotifyChallenges === "function") {
    await checkAndNotifyChallenges(false);
  }
  if (player.isRetired) {
        if (transferRes.log) offSeasonLog += transferRes.log;
      } else if (transferRes.skippedByMilitary) {
        if (transferRes.log) offSeasonLog += transferRes.log;
        offSeasonLog += `【兵役復帰】 来季年俸は現状維持（<b>${formatMoney(player.salary)}円</b>）で再スタートします。<br>`;
      } else if (transferRes.transferred) {
        if (transferRes.log) offSeasonLog += transferRes.log;
        if (player.fanSupport >= 70) {
          let sponsorBonus = 0;
          if (player.fanSupport >= 95) sponsorBonus = 5000;
          else if (player.fanSupport >= 85) sponsorBonus = 2000 + Math.floor(Math.random() * 4) * 500;
          else sponsorBonus = 500 + Math.floor(Math.random() * 3) * 500;
          player.funds = getFunds() + sponsorBonus;
          offSeasonLog += `<span style="color: #b7791f; font-weight: bold;">📺 【スポンサー・グッズ収入】 高い人気により副収入 +${formatMoney(sponsorBonus)}円 を獲得！（所持金加算）</span><br>`;
        }
        const offSeasonEventLog = await checkOffseasonEvents(seasonSnapshot, titlesWon, true, Boolean(transferRes.movedTeam));
        if (offSeasonEventLog) offSeasonLog += offSeasonEventLog;
      } else {
        if (transferRes.log) offSeasonLog += transferRes.log;
        const salRes = await negotiateSalary(titlesWon, teamSeasonRank, {
          skipContractDecrement: player.contractYearsLeft === 0,
          expiredPrefixOverride,
          justExpiredMultiYear
        });
        if (salRes.choseFreeAgentByCut) {
          const releaseRes = await startReleaseAndTryoutFlow("FREE_AGENT_BY_CUT", teamPlayedName, salRes.evaluation);
          if (releaseRes.retired) player.isRetired = true;
          offSeasonLog += releaseRes.log;
          if (!player.isRetired) {
            const offSeasonEventLog = await checkOffseasonEvents(seasonSnapshot, titlesWon, true, true);
            if (offSeasonEventLog) offSeasonLog += offSeasonEventLog;
          }
        } else {
          player.salary = salRes.new;
          offSeasonLog += `【契約更改】 来季年俸: <b>${formatMoney(salRes.new)}円</b> (${salRes.logStr})<br>`;
          if (transferRes.mlbStayYears > 0) {
            player.contractYearsLeft = transferRes.mlbStayYears;
            player.contractAnnualSalary = player.salary;
            player.isMultiYearContract = transferRes.mlbStayYears >= 2;
            player.mlbContractElapsedYears = 0;
            offSeasonLog += `<span style="color: #2b6cb0; font-weight: bold;">🤝 【MLB残留】 現在の球団と ${transferRes.mlbStayYears}年 年俸${formatMoney(player.salary)}円（総額${formatMoney(player.salary * transferRes.mlbStayYears)}円）で再契約しました。</span><br>`;
          }

          if (player.fanSupport >= 70) {
            let sponsorBonus = 0;
            if (player.fanSupport >= 95) sponsorBonus = 5000;
            else if (player.fanSupport >= 85) sponsorBonus = 2000 + Math.floor(Math.random() * 4) * 500;
            else sponsorBonus = 500 + Math.floor(Math.random() * 3) * 500;
            player.funds = getFunds() + sponsorBonus;
            offSeasonLog += `<span style="color: #b7791f; font-weight: bold;">📺 【スポンサー・グッズ収入】 高い人気により副収入 +${formatMoney(sponsorBonus)}円 を獲得！（所持金加算）</span><br>`;
          }

          const offSeasonEventLog = await checkOffseasonEvents(seasonSnapshot, titlesWon, true, Boolean(player._tradedViaPetitionThisOffseason));
          if (offSeasonEventLog) offSeasonLog += offSeasonEventLog;

          // NPB FA「人的補償」による電撃移籍（2027年以降は人的補償完全撤廃のため発生させない）
          const isForeignCompExcl = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");
          const isFirstRoundCompExcl = Number(player.draftRank) === 1;
          if (!player._tradedViaPetitionThisOffseason && !player.isRetired && (player.calendarYear || 2026) < 2027 && player.leagueMode === "NPB" && !player.isIkusei && !isForeignCompExcl && !isFirstRoundCompExcl && !player.hasDomesticFA && (player.proYear || 1) >= 4 && (player.contractYearsLeft || 0) <= 1 && (player.salary || 0) < 10000) {
            const rankTierComp = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
            const compMult = typeof getTradeOrActiveDraftRateMultiplier === "function" ? getTradeOrActiveDraftRateMultiplier(false) : 1.0;
            if (["B", "C"].includes(rankTierComp) && Math.random() < 0.045 * compMult) {
              const compPool = Object.keys(teamsData).filter(t => t !== player.teamKey);
              const newCompTeamKey = compPool[Math.floor(Math.random() * compPool.length)];
              const oldCompName = getTeamInfo(player.teamKey)?.name || "現球団";
              const newCompName = getTeamInfo(newCompTeamKey)?.name || "新球団";
              await showAlertModal(
                `⚡ 【FA人的補償】 ${newCompName}への電撃移籍決定！`,
                `${oldCompName}が他球団の大物FA選手を獲得したことに伴うプロテクト名簿の調整により、あなたは【人的補償】として${newCompName}から指名され移籍することになりました！\n\n新天地では即戦力として大きな出場機会が期待されています。`,
                `🔥 ${newCompName}で再出発する！`,
                { policyKey: "career_milestone_major", forceShow: true }
              );
              player.teamKey = newCompTeamKey;
              player.uniformNumber = assignRealisticUniformNumber(player, {
                teamKey: newCompTeamKey,
                leagueMode: "NPB",
                isIkusei: Boolean(player.isIkusei),
                isMajorMove: false
              });
              player.managerTrust = 64;
              player.rivalRating = Math.round(46 + Math.random() * 8);
              recordPlayerTeamMove(true, true);
              recordCareerHighlight(`⚡ ${oldCompName}のFA補強に伴う人的補償で${newCompName}へ電撃移籍。`);
              queuePreseasonReportItem({
                section: "team",
                icon: "⚡",
                tone: "warn",
                title: `FA人的補償により${newCompName}へ電撃移籍`,
                text: `${oldCompName}から人的補償で${newCompName}へ移籍。新天地での即時戦力起用が期待されています。`
              });
              offSeasonLog += `<span style="color:#d97706; font-weight:bold;">⚡ 【FA人的補償】 ${oldCompName}から人的補償として${newCompName}へ電撃移籍しました！</span><br>`;
            }
          }
        }
      }
      }
      }
    }
    }
  }

  if (typeof evolveNpbTeamDynamics === "function") {
    evolveNpbTeamDynamics(
      player.leagueMode === "NPB" ? player.teamKey : null,
      player.leagueMode === "NPB" ? teamSeasonRank : null
    );
  }

  let didManagerChangeThisOffseason = false;
  if (!isVoluntaryRetire && !player.isRetired) {
    const movedThisOffseason = player.lastTeamMovedYear === (yearPlayed + 1);
    if (!movedThisOffseason) {
      player.managerTenure = (player.managerTenure || 1) + 1;
      const prevHist = player.history.length >= 2 ? player.history[player.history.length - 2] : null;
      const isBClass = (teamSeasonRank || 3) >= 4;
      const wasPrevBClass = Boolean(prevHist && prevHist.teamName === teamPlayedName && (prevHist.teamRank || 3) >= 4);
      const isConsecutiveBClass = isBClass && wasPrevBClass;

      if (player.managerTenure >= 3 || isConsecutiveBClass) {
        let changeProb = 0;
        if (player.managerTenure >= 5) changeProb = 0.75;
        else if (player.managerTenure === 4) changeProb = 0.45;
        else if (player.managerTenure === 3) changeProb = 0.25;
        else if (isConsecutiveBClass) changeProb = 0.15;
        if (isBClass) changeProb += 0.20;

        if (Math.random() < changeProb) {
          const oldStyleKey = player.managerStyle || "BALANCED";
          const newStyleKey = rollManagerStyle(oldStyleKey);
          const newStyleLabel = getManagerStyleLabel(newStyleKey);
          player.managerStyle = newStyleKey;
          player.managerTenure = 1;
          player.managerTrust = Math.round(((player.managerTrust || 50) + 50) / 2);
          didManagerChangeThisOffseason = true;
          const mgrMsg = `📢 【監督交代】来季より新監督が就任！チーム方針は【${newStyleLabel}】へ刷新されます（監督信頼度がリセットされました）`;
          offSeasonLog += `<span style="color: #0f766e; font-weight: bold;">${mgrMsg}</span><br>`;
          queuePreseasonReportItem({
            section: "team",
            icon: "📢",
            tone: "info",
            title: "監督交代・新体制発足",
            text: `来季より新監督が就任し、チーム方針は【${newStyleLabel}】へ刷新されます（監督信頼度が一部リセット）。`
          });
        }
      }
    }
  }

  if (!isVoluntaryRetire && !player.isRetired) {
    offSeasonLog += resolveOffseasonSeasonSlump({ yearPlayed, movedTeam: Boolean(transferRes && transferRes.movedTeam) });
    const curMlbYrForSco = player.mlbYearsCount || 1;
    const fallbackMajorYrSco = (player.mlbServiceDays || 0) > 0
      ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
      : curMlbYrForSco;
    const curMlbMajorYrSco = (typeof player.mlbMajorSeasonsCount === "number" && player.mlbMajorSeasonsCount > 0)
      ? player.mlbMajorSeasonsCount
      : (hadMlbMajorInSeason ? fallbackMajorYrSco : 0);
    offSeasonLog += resolveOffseasonSeasonVarianceAndScouting({
      yearPlayed,
      seasonSnapshot,
      titlesWon,
      playedInMLB,
      hadMlbMajorInSeason,
      curMlbMajorYr: curMlbMajorYrSco,
      skipVarianceHintLog: shownVarianceInSummary
    });
    offSeasonLog += resolveOffseasonInjuryRecovery();
    offSeasonLog += applyTwoWayOffseasonBatGrowthAndDecline(player);
  }

  offSeasonLog += `</div>`;

  document.getElementById("gameLog").innerHTML = seasonLog + offSeasonLog + document.getElementById("gameLog").innerHTML;

  player.current1 = createStatObject(player.isPitcher);
  if (player._cpblMidSeasonJoinTeamG && player.leagueMode === "CPBL") {
    player.current1.teamG = player._cpblMidSeasonJoinTeamG;
  }
  if (player._skipOffseasonYearIncrementOnce && typeof player._preserveMidSeasonJoinTeamG === "number") {
    player.current1.teamG = player._preserveMidSeasonJoinTeamG;
  }
  delete player._cpblMidSeasonJoinTeamG;
  if (player.leagueMode === "NPB" && player.current2) {
    if (player.isPitcher) {
      const ipOutsPrev = player.current2.ipOuts || 0;
      const eraPrev = parseFloat(calcPitcherRates(player.current2).era);
      player._prevSeasonFarmStruggle = ipOutsPrev >= 30 && !isNaN(eraPrev) && eraPrev > 6.80;
    } else {
      const abPrev = player.current2.ab || 0;
      const opsPrev = parseFloat(calcRates(player.current2).ops);
      player._prevSeasonFarmStruggle = abPrev >= 40 && !isNaN(opsPrev) && opsPrev < 0.520;
    }
  } else {
    player._prevSeasonFarmStruggle = false;
  }
  player.current2 = createStatObject(player.isPitcher);
  if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.batCurrent1 || player.batCurrent2) {
    player.batCurrent1 = createStatObject(false);
    player.batCurrent2 = createStatObject(false);
  }
  player.currentSeasonStints = [];
  player.stintBase1 = null;
  player.stintBase2 = null;
  player.stintBase2ByLevel = null;
  player.batStintBase1 = null;
  player.batStintBase2 = null;
  player._npbRosterLockGames = 0;
  player._npbIsFirstTeam = false;
  player.mlbLevelStartStats = null;
  player.current2ByLevel = null;
  ensureMlbMinorByLevelMap(player);
  if ((player.rehabGamesLeft || 0) > 0) {
    player.rehabStartStats = player.isPitcher
      ? { g: 0, ipOuts: 0, er: 0, so: 0 }
      : { g: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, tb: 0, hr: 0 };
  }
  player.currentMonthlyStats = [];
  if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(true);
  else player.seasonHighlights = [];
  player.asianForeignSlotCheckedThisYear = false;
  player.kboSubForeignCheckedThisYear = false;
  player.wlPlayedThisOffseason = false;
  if (player.wlFatigueNextSeason) {
    player.conditionIdx = Math.min(conditionData.length - 1, (player.conditionIdx || 2) + 1);
    player.wlFatigueNextSeason = false;
  }
  if (player.activeDraftBoost && player.joinedViaActiveDraftYear !== player.calendarYear) {
    player.activeDraftBoost = false;
    player.activeDraftBoostYears = 0;
  }
  if ((player.isRule5Pick || player.isRule5PickThisYear) && (player.mlbRosterStatus === "MAJOR" || player.mlbRosterStatus === "MAJORS") && player.rule5DraftedYear !== player.calendarYear) {
    player.isRule5Pick = false;
    player.isRule5PickThisYear = false;
    player.rule5OriginalTeamKey = null;
    player.rule5DraftedYear = null;
    recordCareerHighlight("🎉 ルール5ドラフト加入1年目を26人枠で完走し、完全移籍が確定！");
    document.getElementById("gameLog").innerHTML = `<div style="background:#f0fff4; color:#2f855a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🎉 【ルール5ドラフト完走】</b> 26人枠で1年間を完走し、完全移籍が確定しました！</div>` + document.getElementById("gameLog").innerHTML;
  }
  delete player._inOffseasonWrap;

  let milestoneResult = null;
  if (includeSeasonWrapSummary && !skipHistoryPushOnce) {
    const lastHistWrap = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
    const milestoneSnapWrap = seasonSnapshot ? {
      ...seasonSnapshot,
      _isSeasonSnapshot: true,
      _leagueMode: (lastHistWrap && lastHistWrap.leagueMode) || player.leagueMode,
      _age: (lastHistWrap && lastHistWrap.age) || player.age,
      _year: (lastHistWrap && lastHistWrap.year) || player.calendarYear
    } : null;
    milestoneResult = checkMilestones(milestoneSnapWrap, seasonMajorTitles);
  } else {
    milestoneResult = checkMilestones(null, []);
  }
  if (!player.isRetired && milestoneResult && Array.isArray(milestoneResult.newlyUnlockedRare) && milestoneResult.newlyUnlockedRare.length > 0) {
    const rareSummaryTxt = milestoneResult.newlyUnlockedRare
      .map(m => `${m.icon || "🌟"} ${m.name} [${m.tier === "mythic" ? "MYTHIC" : "RARE"}]`)
      .join("・");
    if (typeof pushGameToast === "function") {
      pushGameToast("🌟 レア称号獲得！", rareSummaryTxt);
    }
  }

  if (!player.isRetired) {
    if (!isVoluntaryRetire) {
      if (playedInMLB) {
        const curMlbYr = player.mlbYearsCount || 1;
        const fallbackMajorYr = (player.mlbServiceDays || 0) > 0
          ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
          : curMlbYr;
        const curMajorYr = (typeof player.mlbMajorSeasonsCount === "number" && player.mlbMajorSeasonsCount > 0)
          ? player.mlbMajorSeasonsCount
          : (hadMlbMajorInSeason ? fallbackMajorYr : 0);
        if (hadMlbMajorInSeason && curMajorYr === 1 && seasonSnapshot) {
          let goodFirstYear = false;
          if (player.isPitcher) {
            const pr1 = calcPitcherRates(seasonSnapshot);
            const era1 = parseFloat(pr1.era);
            goodFirstYear = !isNaN(era1) && era1 <= 3.10 && ((seasonSnapshot.ipOuts || 0) >= 270 || (seasonSnapshot.g || 0) >= 40);
          } else {
            const r1 = calcRates(seasonSnapshot);
            const ops1 = parseFloat(r1.ops) || 0;
            goodFirstYear = ops1 >= 0.780 && (seasonSnapshot.ab || 0) >= 300;
          }
          if (goodFirstYear) player.mlbScoutingPenalty = 0.04;
        } else if (curMajorYr >= 2) {
          player.mlbScoutingPenalty = 0;
        }
        if (player.leagueMode === "MLB") {
          let returnedFromSepCallup = false;
          const hasMlbOptForSepReturn = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) > 0 : (player.mlbOptionsRemaining || 0) > 0;
          if (player.mlbSeptemberCallupThisYear && player.mlbRosterStatus === "MAJOR" && player.mlbContractType !== "MAJOR_GUARANTEED" && hasMlbOptForSepReturn) {
            player.mlbRosterStatus = "MINORS";
            player.mlbMinorLevel = "3A";
            player.mlbYearsAtCurrentLevel = 1;
            returnedFromSepCallup = true;
            if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
            const gLogEl = document.getElementById("gameLog");
            if (gLogEl) {
              gLogEl.innerHTML = `<div style="background:#f8fafc; color:#475569; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #64748b;">ℹ️ <b>【9月拡大枠終了】</b>来季は26人枠に戻るため、オフに3A（40人枠）所属となり、春季キャンプで改めて開幕メジャー枠を争います。</div>` + gLogEl.innerHTML;
            }
          }
          player.mlbConsecutiveMinorYears = (player.mlbRosterStatus === "MINORS")
            ? ((player.mlbConsecutiveMinorYears || 0) + 1)
            : 0;
          if (player.mlbRosterStatus === "MINORS" && !returnedFromSepCallup) {
            player.mlbYearsAtCurrentLevel = (player.mlbYearsAtCurrentLevel || 1) + 1;
          }
          player.mlbYearsCount = curMlbYr + 1;
          if (hadMlbMajorInSeason) {
            player.mlbMajorSeasonsCount = (curMajorYr > 0 ? curMajorYr : 1) + 1;
          }
          if (getMlbServiceYears(player) >= 6) player.mlbUnder25Rule = false;
        } else {
          player.mlbConsecutiveMinorYears = 0;
        }
      } else if (player.leagueMode === "NPB") {
        // NPB復帰2年目以降は実戦ブランク補正を解除（MLB→NPB復帰直後のオフは解除しない）
        player.npbReturnRustMult = 1.0;
        player.justReturnedFromDirectMLB = false;
        if (typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "NPB") : player.nationality === "USA") {
          player.asiaYearsCount = (player.asiaYearsCount || 1) + 1;
          if (!player.isIkusei) {
            if ((player.seasonRegDays || 0) >= 145) {
              player.npbImportYears = (player.npbImportYears || 0) + 1;
            }
            if (((player.faTotalDays || 0) >= 1160 || (player.npbImportYears || 0) >= 8) && !player.hasNpbDomesticForeignExempt) {
              player.hasNpbDomesticForeignExempt = true;
              recordCareerHighlight("🇯🇵 NPB一軍在籍8年（国内FA資格条件）を達成し、日本人選手枠扱い（外国人枠除外）を取得！");
            }
          }
        }
      } else if (player.leagueMode === "KBO" || player.leagueMode === "CPBL") {
        const isForeignEndAsian = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : player.nationality === "USA";
        if (isForeignEndAsian) {
          player.asiaYearsCount = (player.asiaYearsCount || 1) + 1;
          const isLoreeQualifiedSeason = player.isPitcher
            ? ((seasonSnapshot?.ipOuts || 0) >= 240 || (seasonSnapshot?.g || 0) >= 40)
            : ((seasonSnapshot?.g || 0) >= 80);
          if (player.leagueMode === "CPBL" && !player.isIkusei && isLoreeQualifiedSeason) {
            player.cpblImportYears = (player.cpblImportYears || 0) + 1;
            if (player.cpblImportYears >= 9 && !player.hasCpblDomesticForeignExempt) {
              player.hasCpblDomesticForeignExempt = true;
              recordCareerHighlight("🇹🇼 【羅力條款（ロレス条項）達成！】CPBL一軍在籍9年を満たし、外国人登録枠が免除（本土洋將）されました！");
            }
          }
        }
        if (player.leagueMode === "KBO" && !isForeignEndAsian && !player.isIkusei) {
          const isKboMilServingEnd = typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR"
            && (player.militaryStatus === "SANGMU" || player.militaryStatus === "ACTIVE_DUTY");
          const isKbo1stSeason = player.isPitcher
            ? ((seasonSnapshot?.ipOuts || 0) >= 240 || (seasonSnapshot?.g || 0) >= 40)
            : ((seasonSnapshot?.g || 0) >= 85);
          if (!isKboMilServingEnd && isKbo1stSeason) {
            player.kboYearsCount = (player.kboYearsCount || 1) + 1;
            if (typeof player.kboFaReacquireYears === "number" && !player._kboFaExercisedThisOffseason && !player._kboReacqCountedThisOffseason && !player.hasDomesticFA) {
              player.kboFaReacquireYears = Math.min(4, (player.kboFaReacquireYears || 0) + 1);
            }
          }
        }
        const isCpbl1stSeason = player.isPitcher
          ? ((seasonSnapshot?.ipOuts || 0) >= 200 || (seasonSnapshot?.g || 0) >= 35)
          : ((seasonSnapshot?.g || 0) >= 65);
        if (player.leagueMode === "CPBL" && !isForeignEndAsian && !player.isIkusei && isCpbl1stSeason) {
          if (!player._cpblServiceCountedThisOffseason) {
            player.cpblServiceYears = (player.cpblServiceYears || 0) + 1;
          }
          if (typeof player.cpblFaReacquireYears === "number" && !player._cpblFaExercisedThisOffseason && !player._cpblReacqCountedThisOffseason && !player.hasDomesticFA) {
            player.cpblFaReacquireYears = Math.min(4, (player.cpblFaReacquireYears || 0) + 1);
          }
        }
        delete player._cpblServiceCountedThisOffseason;
        delete player._kboFaExercisedThisOffseason;
        delete player._kboReacqCountedThisOffseason;
        delete player._cpblFaExercisedThisOffseason;
        delete player._cpblReacqCountedThisOffseason;
      }
      if (!player.isRetired) {
        const uniLog = await checkUniformNumberPromotionOffseason();
        if (uniLog) {
          const glEl = document.getElementById("gameLog");
          if (glEl) {
            glEl.innerHTML = `<div style="background:#fffbeb; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #d97706;">${uniLog}</div>` + glEl.innerHTML;
          }
        }
      }
      if (!player.isRetired) {
        if (player._pendingConvertToBatter) {
          const pendingConvOpts = player._pendingConvertToBatter;
          delete player._pendingConvertToBatter;
          if (typeof convertPitcherToBatter === "function") {
            convertPitcherToBatter(player, pendingConvOpts);
          }
        } else if (typeof isTwoWayActive === "function" && isTwoWayActive(player) && typeof checkOffseasonTwoWaySpecializationOffer === "function") {
          const twoWaySpecLog = await checkOffseasonTwoWaySpecializationOffer(seasonSnapshot, seasonSnapshot2, batSeasonSnapshot1, batSeasonSnapshot2);
          if (twoWaySpecLog) {
            const glElTwSpec = document.getElementById("gameLog");
            if (glElTwSpec) {
              glElTwSpec.innerHTML = `<div style="background:#f0fdfa; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #0d9488;">${twoWaySpecLog}</div>` + glElTwSpec.innerHTML;
            }
          }
        } else if (typeof checkOffseasonPitcherToBatterOffer === "function") {
          const convOfferLog = await checkOffseasonPitcherToBatterOffer(seasonSnapshot, seasonSnapshot2);
          if (convOfferLog) {
            const glElConv = document.getElementById("gameLog");
            if (glElConv) {
              glElConv.innerHTML = `<div style="background:#f0fdfa; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #0d9488;">${convOfferLog}</div>` + glElConv.innerHTML;
            }
          }
        }
      }
      if (!player._skipOffseasonYearIncrementOnce) {
        player.calendarYear++;
        if (player.leagueMode !== "JP_INDIE" || (player.proYear || 0) > 0) {
          player.proYear++;
        }
        player.age++;
      }
      delete player._skipOffseasonYearIncrementOnce;
      delete player._preserveMidSeasonJoinTeamG;
      player.formSwitchAdaptYears = Math.max(0, (player.formSwitchAdaptYears || 0) - 1);
      player.leagueFirstYear = false;
      if ((player.activeDraftBoostYears || 0) > 0 && player.joinedViaActiveDraftYear !== yearPlayed) player.activeDraftBoostYears--;
      player.seasonMonthlyMvpCount = 0;
      player.farmStep = "NI_GUN";
      player._freshAsIkuseiBoostScore = 0;
      player._farmMonthlyMvpPromoBonus = 0;
      player.seasonRegDays = 0;
      player.nageMasshoCountThisYear = 0;
      player._nageMasshoLockGames = 0;
      player._nageMasshoLoggedThisYear = false;
      player._rpConsecutiveGames = 0;
      player._rpLastPitchTeamG = -10;
      player._lastSpStartGameIdx = -99;
      delete player._offseasonOverLimitCutCache;
      player._seasonFirstTeamGames = 0;
      player._seasonInjuryRehabRegDays = 0;
      player.seasonInjuryGames = 0;
      player.seasonInjuryNames = [];
      player.mlbMajorGamesThisYear = 0;
      player.lateSeasonTeamState = "";
      player._mlbOptionUsedThisSeason = false;
      player.mlbOptionUsedThisYear = false;
      player._mlbOptionDemotionsThisSeason = 0;
      player._mlbMinorMonthsThisSeason = 0;
      player.isRule5PickThisYear = false;
      player.mlbMinorSeasonHistory = (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") ? [getMlbMinorLevel(player)] : [];
      player.mlbLastSeasonServiceDays = player.mlbSeasonServiceDays || 0;
      player.mlbSeasonServiceDays = 0;
      player._mlbWaiverClaimsThisYear = 0;
      delete player._mlbWaiverClaimGraceTeamG;
      player._mlbStManipulationCallupG = 0;
      player.cpblFirstHalfWon = false;
      player.cpblSecondHalfWon = false;
      player.nriOptOutCheckedThisYear = false;
      player.septemberCallupCheckedThisYear = false;
      player.mlbRule5ProtectCheckedThisYear = false;
      player.mlbAflCheckedThisYear = false;
      player.mlbSeptemberCallupThisYear = false;
      player.mlbSeptemberFirst40ManThisYear = false;
      player._mlbPsExcludedThisYear = false;
      player.tradedMidSeasonThisYear = false;
      delete player._tradedViaPetitionThisOffseason;
      if (transferRes && transferRes.movedTeam) player.tradeRequested = false;
      player.declinedMlbQOThisOffseason = false;
      player._declinedQOThisOffseason = false;
      const isMlbCur = player.leagueMode === "MLB";
      if (isMlbCur) {
        const movedThisOffseasonMlb = player.lastTeamMovedYear === (yearPlayed + 1) || Boolean(transferRes && transferRes.movedTeam);
        if (movedThisOffseasonMlb) {
          player.mlbSameTeamYears = 0;
        } else {
          player.mlbSameTeamYears = (player.mlbSameTeamYears || 0) + 1;
        }
      }
      const minR = isMlbCur ? 60 : 44;
      const maxR = isMlbCur ? 78 : 74;
      player.rivalRating = Math.max(minR, Math.min(maxR, (player.rivalRating || (isMlbCur ? 68 : 54)) + Math.floor(Math.random() * 9) - 4));
    }
    if (!didManagerChangeThisOffseason) {
      player.managerTrust = Math.round(50 + (player.managerTrust - 50) * 0.5);
    }
    player.fanSupport = Math.round(50 + (player.fanSupport - 50) * 0.65);
    player.allStarCheckedThisYear = false;
    player.freshAllStarCheckedThisYear = false;
    player.interleagueCheckedThisYear = false;
    player.selectedAllStarThisYear = false;
    player._allStarSummaryThisYear = null;
    player._freshAllStarSummaryThisYear = null;
    player.closerOfferCheckedThisYear = false;
    if (player._skipCloserCooldownDecrementOnce) {
      delete player._skipCloserCooldownDecrementOnce;
    } else if ((player.closerOfferCooldownYears || 0) > 0) {
      player.closerOfferCooldownYears = Math.max(0, player.closerOfferCooldownYears - 1);
    }
    if (player._skipRoleCooldownDecrementOnce) {
      delete player._skipRoleCooldownDecrementOnce;
    } else if ((player.roleOfferCooldownYears || 0) > 0) {
      player.roleOfferCooldownYears = Math.max(0, player.roleOfferCooldownYears - 1);
    }
    delete player._promotedFromIkuseiCalendarYear;
    player.subPosOfferCheckedThisYear = false;
    if ((player.subPosOfferCooldownYears || 0) > 0) {
      player.subPosOfferCooldownYears = Math.max(0, player.subPosOfferCooldownYears - 1);
    }
    if ((player.formOfferCooldownYears || 0) > 0) {
      player.formOfferCooldownYears = Math.max(0, player.formOfferCooldownYears - 1);
    }
    player.midSeasonRivalCheckedThisYear = false;
    player.petitionUsedThisYear = false;
    player.postingApproved = false;
    delete player._postingPetitionRejectedYear;
    delete player._postingChoiceFromSummary;
    delete player._naturalPostingRollYear;
    delete player._naturalPostingApprovedYear;
    player._notifiedCareerRecordKeys = {};
    updatePlayerRank(player, { minScoreFloor: Math.max(5, (player.hiddenRankScore || 30) - 3) });
  }

  if (!player.isRetired && typeof checkAndShowEraMilestoneModal === "function") {
    await checkAndShowEraMilestoneModal(player);
  }
  if (typeof checkAndNotifyChallenges === "function") {
    await checkAndNotifyChallenges(false);
  }
  if (player.isRetired) {
    if ((player.proYear || 0) >= 1 && typeof evaluateRetirementLegacy === "function" && typeof showAlertModal === "function") {
      const preHofLeg = evaluateRetirementLegacy(player);
      const hofLines = [];
      if (preHofLeg?.npbHof?.inducted) hofLines.push("🏛️ NPB野球殿堂入り");
      if (preHofLeg?.npbHof?.meikyukai) hofLines.push("🌟 日本プロ野球名球会認定");
      if (preHofLeg?.mlbHof?.inducted) hofLines.push(preHofLeg.mlbHof.statusText);
      if (preHofLeg?.kboHof?.inducted) hofLines.push(preHofLeg.kboHof.statusText);
      if (preHofLeg?.cpblHof?.inducted) hofLines.push(preHofLeg.cpblHof.statusText);
      if (hofLines.length > 0) {
        await showAlertModal(
          "🏛️ 野球殿堂・レジェンド栄誉決定！",
          `現役引退にあたり、球界に残した偉大な功績が讃えられ、以下の栄誉が決定しました！\n\n${hofLines.join("\n")}`,
          "栄光を胸に引退する",
          { policyKey: "career_milestone_major", forceShow: true }
        );
      }
    }
    if (!player.secondCareer) {
      await offerSecondCareerOnRetirement();
    }
    if (typeof updateReplayDexFromPlayer === "function") {
      updateReplayDexFromPlayer(player, { isRetired: true });
    }
    if (typeof updateNpb12MasteryFromPlayer === "function") {
      updateNpb12MasteryFromPlayer(player, { isRetired: true });
    }
    updateUI();
    processRetirement();
    saveGameState("retired");
  } else {
    if (!player._celebrated100m && (player.salary || 0) >= 10000) {
      player._celebrated100m = true;
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect("💴 年俸1億円突破！");
      }
    }
    if (typeof updateReplayDexFromPlayer === "function") {
      updateReplayDexFromPlayer(player, {
        year: player.calendarYear,
        leagueMode: player.leagueMode || "NPB",
        teamKey: player.teamKey
      });
    }
    if (typeof updateNpb12MasteryFromPlayer === "function") {
      updateNpb12MasteryFromPlayer(player, {
        year: player.calendarYear,
        leagueMode: player.leagueMode || "NPB",
        teamKey: player.teamKey
      });
    }
    updateUI();
    saveGameState("pro");
  }
}

/**
 * 二刀流選手のオフシーズン打撃能力成長・加齢衰え処理。
 * 専業野手よりやや緩やかな成長速度（通常0.80倍、天才0.92倍）を適用し、
 * 衰え開始年齢以降は年齢・declineMult・項目別係数に応じて緩やかに低下させる。
 */
function applyTwoWayOffseasonBatGrowthAndDecline(p = player) {
  if (!p || typeof isTwoWayActive !== "function" || !isTwoWayActive(p)) return "";
  if (!p.batStats || !p.batPotentials) return "";

  const keys = ["contact", "power", "eye", "speed", "arm", "defense"];
  const jpNames = { contact: "ミート", power: "パワー", eye: "選球眼", speed: "走力", arm: "肩力", defense: "守備" };
  const curveInfo = (typeof curveData !== "undefined" && curveData[p.growthCurve])
    ? curveData[p.growthCurve]
    : { declineStart: 31, declineMult: 1.0 };
  const effDeclineStart = typeof getEffectiveDeclineStartAge === "function"
    ? getEffectiveDeclineStartAge(p, curveInfo)
    : (curveInfo.declineStart || 31);
  const phase = typeof getAgePhase === "function"
    ? getAgePhase(p.age, p.growthCurve)
    : { growthMulti: (p.age || 25) < effDeclineStart ? 0.5 : 0 };

  const twSpeedMult = p.isGenius ? 0.92 : 0.80;
  const speedMult = (p.growthSpeedMult || 1.0) * twSpeedMult;
  const hiddenMult = typeof getProHiddenGrowthMultiplier === "function" ? getProHiddenGrowthMultiplier(p) : 1.0;
  const declineMods = { speed: 1.45, arm: 1.25, defense: 1.15, power: 1.10, contact: 0.95, eye: 0.60 };
  const age = p.age || 25;

  const upParts = [];
  const downParts = [];

  keys.forEach(k => {
    const cur = Number(p.batStats[k]);
    const pot = Number(p.batPotentials[k]);
    if (!Number.isFinite(cur) || !Number.isFinite(pot)) return;

    if (age < effDeclineStart) {
      if (cur < pot) {
        const rateK = (p.batGrowthRates && Number.isFinite(Number(p.batGrowthRates[k]))) ? Number(p.batGrowthRates[k]) : 1.0;
        const gap = pot - cur;
        const gapFactor = Math.min(1.6, 0.55 + gap / 25);
        const phaseMult = Math.max(0.12, Number(phase.growthMulti) || 0.25);
        const physLatePen = (k === "speed" && age >= 30) ? 0.45 : 1.0;
        const expected = 2.1 * phaseMult * gapFactor * rateK * speedMult * Math.min(1.35, hiddenMult) * physLatePen;
        const baseGain = Math.floor(expected);
        const fracGain = Math.random() < (expected - baseGain) ? 1 : 0;
        const delta = Math.min(pot - cur, Math.min(4, baseGain + fracGain));
        if (delta > 0) {
          p.batStats[k] = Math.min(100, cur + delta);
          upParts.push(`${jpNames[k]}+${delta}`);
        }
      }
    } else if (cur > 15) {
      const declineYears = age - effDeclineStart;
      const ageCliff = age >= 40 ? (1.8 + (age - 40) * 0.65) : (age >= 36 ? (age - 35) * 0.42 : 0);
      const baseDecline = 0.85 + declineYears * 0.36 + Math.pow(Math.max(0, declineYears - 3), 1.3) * 0.16 + ageCliff;
      const lowStatTaper = cur <= 25 ? 0.30 : (cur <= 35 ? 0.65 : 1.0);
      const expectedDrop = baseDecline * (declineMods[k] || 1.0) * (curveInfo.declineMult ?? 1.0) * lowStatTaper;
      const maxAnnualLoss = age >= 39 ? 8 : (age >= 36 ? 6 : 5);
      const baseLoss = Math.floor(expectedDrop);
      const fracLoss = Math.random() < (expectedDrop - baseLoss) ? 1 : 0;
      const loss = Math.min(cur - 15, Math.min(maxAnnualLoss, baseLoss + fracLoss));
      if (loss > 0) {
        p.batStats[k] = Math.max(15, cur - loss);
        downParts.push(`${jpNames[k]}-${loss}`);
      }
    }
  });

  if (upParts.length === 0 && downParts.length === 0) return "";
  const segs = [];
  if (upParts.length > 0) segs.push(`成長: ${upParts.join("・")}`);
  if (downParts.length > 0) segs.push(`衰え: ${downParts.join("・")}`);
  return `<span style="color:#475569; font-size:12.5px;">⚔️ 【二刀流・打撃変化】 ${segs.join(" / ")}</span><br>`;
}

/**
 * オフシーズンの球団からの投手→野手完全転向打診イベント（Phase 3）
 */
async function checkOffseasonPitcherToBatterOffer(seasonSnapshot = null, seasonSnapshot2 = null) {
  if (!player || player.isPitcher !== true) return "";
  if ((typeof isTwoWayActive === "function" && isTwoWayActive(player)) || player.convertedFromPitcher || player.isRetired) return "";
  if (!["NPB", "MLB", "KBO", "CPBL"].includes(player.leagueMode)) return "";
  const age = player.age || 25;
  const proYr = player.proYear || 1;
  if (age < 21 || age > 26 || proYr < 2 || proYr > 7) return "";
  const curYear = player.calendarYear || 2026;
  if (curYear < (player.convertOfferCooldownUntilYear || 0)) return "";
  // 1軍実績投手除外ガード（エース・主力投手への不自然な球団転向打診を防止）
  if (
    (player.career1?.w || 0) >= 15
    || (player.career1?.gs || 0) >= 30
    || (player.career1?.g || 0) >= 60
    || (player.totalTitles || 0) >= 1
    || (player.salary || 0) >= 5000
  ) {
    return "";
  }

  if (!player.hiddenBatterProfile && typeof normalizeTwoWayAndConvertFields === "function") {
    normalizeTwoWayAndConvertFields(player);
  }
  const prof = player.hiddenBatterProfile;
  if (!prof || !["S", "A", "B", "C"].includes(prof.tier)) return "";

  const s1 = seasonSnapshot || player.current1 || {};
  const g1 = s1.g || 0;
  const ipOuts1 = s1.ipOuts || 0;
  const eraVal = (ipOuts1 > 0 && typeof calcPitcherRates === "function") ? parseFloat(calcPitcherRates(s1).era) : NaN;
  const hadShoulderElbowInjury = Boolean(
    (player.tjSurgeryCount || 0) > 0
    || player.hadMajorInjuryForComeback
    || player._offseasonSurgeryApplied
    || player.hasSevereInjurySequela
    || (Array.isArray(player.seasonInjuryNames) && player.seasonInjuryNames.some(n => /肩|肘|トミー|UCL|関節唇/.test(String(n || ""))))
  );
  const isNotEstablished = g1 < 15
    || (!isNaN(eraVal) && eraVal >= 4.50)
    || Boolean(player.isIkusei)
    || hadShoulderElbowInjury;
  if (!isNotEstablished) return "";

  const baseProbMap = { S: 0.45, A: 0.28, B: 0.14, C: 0.06 };
  let prob = baseProbMap[prof.tier] || 0;
  if (prob <= 0) return "";

  const histArr = Array.isArray(player.history) ? player.history : [];
  const prevHistEntry = histArr.length >= 2 ? histArr[histArr.length - 2] : null;
  const prevG1 = prevHistEntry && prevHistEntry.stats1 ? (prevHistEntry.stats1.g || 0) : null;
  const isFarmStalled2Years = g1 < 15 && prevG1 !== null && prevG1 < 15;
  if (hadShoulderElbowInjury || player.isIkusei || isFarmStalled2Years) {
    prob = Math.min(0.65, prob * 1.35);
  }

  if (Math.random() >= prob) return "";

  prof.revealed = true;
  const targetPosKey = prof.preferredPosKey || "OF";
  const targetPosName = (typeof posData !== "undefined" && posData[targetPosKey] && !posData[targetPosKey].isPitcher)
    ? posData[targetPosKey].name
    : "外野手";
  const teamName = typeof getTeamInfo === "function" ? (getTeamInfo(player.teamKey)?.name || "球団") : "球団";
  const isTopTier = prof.tier === "S" || prof.tier === "A";
  const scoutHint = isTopTier
    ? "「打撃練習での飛距離とセンスは1軍クラスだ。投手として伸び悩む今こそ、野手として才能を爆発させるべきだ」"
    : "「野手としての身体能力・強肩に大きな活路がある。打撃を磨き上げれば1軍で勝負できる素質がある」";
  const triggerBgNote = hadShoulderElbowInjury
    ? "肩・肘の故障歴も踏まえ、"
    : (player.isIkusei ? "育成枠からの支配下・1軍定着を見据え、" : "1軍定着に向けた新たな活路として、");

  const decision = await triggerEvent({
    title: `⚾ 【球団からの野手転向打診】${targetPosName}へのコンバート提案`,
    policyKey: "offseason_choice_event",
    phaseLabel: "首脳陣・スカウト打診",
    phaseIcon: "🔄",
    tone: isTopTier ? "gold" : "teal",
    summaryItems: [
      { label: "打診球団", value: teamName },
      { label: "転向先候補", value: `${targetPosName}（${targetPosKey}）`, tone: "special" },
      { label: "スカウト評価", value: isTopTier ? "打撃練習での飛距離とセンスは1軍クラス" : "野手としての身体能力・強肩に活路あり", tone: isTopTier ? "positive" : "special" }
    ],
    text: `オフの面談にて、${teamName}の首脳陣・スカウト陣から${triggerBgNote}【野手（${targetPosName}）への完全転向】を正式に打診されました。\n\n${scoutHint}\n\n投手としてのキャリアに区切りをつけ、野手として新境地を切り拓きますか？\n（※転向後は投手へ戻すことはできませんが、これまでの投手通算成績は記録に残ります）`,
    choices: [
      {
        label: `⚾ 野手転向を決断する（${targetPosName}へ転向）`,
        tone: "positive",
        badges: [
          { text: `${targetPosName}へ完全転向`, cls: "badge-positive" },
          { text: isTopTier ? "打撃センス1軍クラス" : "強肩・身体能力活用", cls: "badge-special" }
        ],
        note: `投手から${targetPosName}へ転向し、来季から野手として再出発する`,
        value: "accept"
      },
      {
        label: "🔥 投手として勝負を続ける",
        tone: "neutral",
        badges: [
          { text: "投手継続", cls: "badge-special" }
        ],
        note: "打診を断り、あくまでマウンドで1軍定着を目指す（2年間は再打診なし）",
        value: "decline"
      }
    ]
  });

  if (decision === "accept") {
    if (typeof convertPitcherToBatter === "function") {
      convertPitcherToBatter(player, { reason: "CLUB_OFFER", posKey: targetPosKey });
    }
    const finalPosName = player.posName || targetPosName;
    recordCareerHighlight(`🔄 ${teamName}首脳陣の打診を受け、投手から野手（${finalPosName}）へ完全転向！`);
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight(`球団打診により野手（${finalPosName}）へ転向`, { priority: "S", type: "promotion" });
    }
    return `<span style="color:#0f766e; font-weight:bold;">🔄 【野手転向決断】 ${teamName}からの打診を受け入れ、投手から【${finalPosName}】へ完全転向しました！</span><br>`;
  }

  player.convertOfferCooldownUntilYear = curYear + 2;
  return `<span style="color:#475569;">🔥 【転向打診辞退】 ${teamName}からの野手（${targetPosName}）転向打診を断り、投手として勝負を続ける決断を下しました。</span><br>`;
}

/**
 * オフシーズンの二刀流選手向け「片側専念（野手専念／投手専念）」球団打診イベント
 */
async function checkOffseasonTwoWaySpecializationOffer(seasonSnapshot = null, seasonSnapshot2 = null, batSnapshot1 = null, batSnapshot2 = null) {
  if (!player || player.isPitcher !== true) return "";
  if (typeof isTwoWayActive !== "function" || !isTwoWayActive(player) || player.isRetired || player.convertedFromPitcher) return "";
  if (!["NPB", "MLB", "KBO", "CPBL"].includes(player.leagueMode)) return "";
  const age = player.age || 25;
  const proYr = player.proYear || 1;
  const curYear = player.calendarYear || 2026;
  if (curYear < (player.convertOfferCooldownUntilYear || 0)) return "";

  const isYoungMidWindow = age >= 22 && age <= 27 && proYr >= 3 && proYr <= 7;
  const isPrimeWindow = age >= 28 && age <= 32;
  const isVeteranWindow = age >= 33;
  if (!isYoungMidWindow && !isPrimeWindow && !isVeteranWindow) return "";

  const batOvr = typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(player) : 0;
  const pitchOvr = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
  const teamName = typeof getTeamInfo === "function" ? (getTeamInfo(player.teamKey)?.name || "球団") : "球団";

  const s1 = seasonSnapshot || player.current1 || {};
  const g1 = s1.g || 0;
  const gs1 = s1.gs || 0;
  const ipOuts1 = s1.ipOuts || 0;
  const eraVal = (ipOuts1 > 0 && typeof calcPitcherRates === "function") ? parseFloat(calcPitcherRates(s1).era) : NaN;

  const fallbackBatMetrics = (bs) => {
    const b = bs || {};
    const ab = b.ab || 0;
    const pa = ab + (b.bb || 0) + (b.hbp || 0) + (b.sf || 0);
    const ops = (pa > 0 && typeof calcRates === "function") ? (parseFloat(calcRates(b).ops) || 0) : 0;
    return { g: b.g || 0, ab, pa, h: b.h || 0, hr: b.hr || 0, rbi: b.rbi || 0, sb: b.sb || 0, ops, batOvr };
  };
  const b1 = typeof getTwoWayBatSeasonMetrics === "function"
    ? getTwoWayBatSeasonMetrics(player, batSnapshot1 || player.batCurrent1 || {})
    : fallbackBatMetrics(batSnapshot1 || player.batCurrent1);
  const b2 = typeof getTwoWayBatSeasonMetrics === "function"
    ? getTwoWayBatSeasonMetrics(player, batSnapshot2 || player.batCurrent2 || {})
    : fallbackBatMetrics(batSnapshot2 || player.batCurrent2);

  const hadShoulderElbowInjury = Boolean(
    (player.tjSurgeryCount || 0) > 0
    || player.hadMajorInjuryForComeback
    || player._offseasonSurgeryApplied
    || player.hasSevereInjurySequela
    || (Array.isArray(player.seasonInjuryNames) && player.seasonInjuryNames.some(n => /肩|肘|トミー|UCL|関節唇/.test(String(n || ""))))
  );

  const runBatterSpecializationOffer = async ({ isVeteran = false } = {}) => {
    const defaultPosKey = isVeteran ? "DH" : "OF";
    const targetPosKey = player.batPosKey || (player.hiddenBatterProfile && player.hiddenBatterProfile.preferredPosKey) || defaultPosKey;
    const targetPosName = (typeof posData !== "undefined" && posData[targetPosKey] && !posData[targetPosKey].isPitcher)
      ? posData[targetPosKey].name
      : (targetPosKey === "DH" ? "DH" : "外野手");
    const bgNote = hadShoulderElbowInjury
      ? "肩・肘の負担や故障歴も踏まえ、"
      : (player.isIkusei ? "育成枠からの支配下定着を見据え、" : "二刀流の適性バランスを見極めた結果、");

    const decision = await triggerEvent({
      title: isVeteran
        ? `⚾ 【球団からの専念打診】来季から野手（${targetPosName}）専念提案`
        : `⚾ 【球団からの専念打診】来季から野手（${targetPosName}）へ専念提案`,
      policyKey: "offseason_choice_event",
      phaseLabel: "二刀流・起用方針面談",
      phaseIcon: "⚔️",
      tone: "teal",
      summaryItems: [
        { label: "打診球団", value: teamName },
        { label: "専念候補", value: `${targetPosName}（${targetPosKey}）`, tone: "special" },
        { label: "評価比較", value: `野手OVR ${batOvr} / 投手OVR ${pitchOvr}`, tone: "positive" }
      ],
      text: isVeteran
        ? `オフの面談にて、${teamName}の首脳陣からベテラン期を迎えた今後の起用方針について【来季からの野手専念】を打診されました。\n\n「投打両立の肉体的負担と球威の低下を踏まえ、来季からは野手（DH・打撃）に専念して現役を延ばさないか？」\n\n二刀流に区切りをつけ、野手（${targetPosName}）として一本化しますか？\n（※転向後は投手へ戻すことはできませんが、これまでの投手通算成績は記録に残ります）`
        : `オフの面談にて、${teamName}の首脳陣から${bgNote}【来季からの野手専念】を打診されました。\n\n「投手として伸び悩む一方、打撃の才能は1軍で十分に通用する。来季から野手に専念しないか？」\n\n二刀流に区切りをつけ、野手（${targetPosName}）として一本化しますか？\n（※転向後は投手へ戻すことはできませんが、これまでの投手通算成績は記録に残ります）`,
      choices: [
        {
          label: `⚾ 野手に専念する（${targetPosName}へ転向）`,
          tone: "positive",
          badges: [
            { text: `${targetPosName}へ専念`, cls: "badge-positive" },
            { text: `野手OVR ${batOvr}`, cls: "badge-special" }
          ],
          note: isVeteran
            ? `二刀流を終了し、来季から${targetPosName}専念で現役生活の延長を目指す`
            : `二刀流を終了し、来季から${targetPosName}専念で1軍主力定着を目指す`,
          value: "accept"
        },
        {
          label: "⚔️ 二刀流を継続する",
          tone: "neutral",
          badges: [
            { text: "二刀流継続", cls: "badge-special" }
          ],
          note: "打診を断り、来季も投打二刀流での勝負を続ける（2年間は再打診なし）",
          value: "decline"
        }
      ]
    });

    if (decision === "accept") {
      if (typeof convertPitcherToBatter === "function") {
        convertPitcherToBatter(player, {
          reason: isVeteran ? "TWO_WAY_VETERAN_CLUB_OFFER" : "TWO_WAY_CLUB_OFFER",
          posKey: targetPosKey
        });
      }
      const finalPosName = player.posName || targetPosName;
      recordCareerHighlight(
        isVeteran
          ? `🔄 ${teamName}首脳陣の打診を受け、ベテラン期に二刀流から野手（${finalPosName}）専念を決断！`
          : `🔄 ${teamName}首脳陣の打診を受け、二刀流から野手（${finalPosName}）専念を決断！`
      );
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`球団打診により野手（${finalPosName}）専念へ転向`, { priority: "S", type: "promotion" });
      }
      return `<span style="color:#0f766e; font-weight:bold;">🔄 【野手専念決断】 ${teamName}からの打診を受け入れ、二刀流から【${finalPosName}】専念へ転向しました！</span><br>`;
    }

    player.convertOfferCooldownUntilYear = curYear + 2;
    return `<span style="color:#475569;">⚔️ 【専念打診辞退】 ${teamName}からの野手専念打診を断り、来季も二刀流を継続する決断を下しました。</span><br>`;
  };

  const runPitcherSpecializationOffer = async ({ isVeteran = false } = {}) => {
    const decision = await triggerEvent({
      title: "🔥 【球団からの専念打診】来季から投手専念への一本化提案",
      policyKey: "offseason_choice_event",
      phaseLabel: "二刀流・起用方針面談",
      phaseIcon: "⚔️",
      tone: "gold",
      summaryItems: [
        { label: "打診球団", value: teamName },
        { label: "専念候補", value: "投手一本化", tone: "special" },
        { label: "評価比較", value: `投手OVR ${pitchOvr} / 野手OVR ${batOvr}`, tone: "positive" }
      ],
      text: isVeteran
        ? `オフの面談にて、${teamName}の首脳陣からベテラン期を迎えた今後の起用方針について【来季からの投手専念】を打診されました。\n\n「投打両立の肉体的負担を踏まえ、まだ十分に通用する投手一本に絞って現役を延ばさないか？」\n\n二刀流に区切りをつけ、マウンドへ専念しますか？`
        : `オフの面談にて、${teamName}の首脳陣から【来季からの投手専念】を打診されました。\n\n「投手として1軍で十分に勝負できる。負担を減らし、来季から投手に専念してさらなる飛躍を目指さないか？」\n\n二刀流に区切りをつけ、マウンドへ専念しますか？`,
      choices: [
        {
          label: "🔥 投手に専念する（二刀流終了）",
          tone: "positive",
          badges: [
            { text: "投手専念", cls: "badge-positive" },
            { text: `投手OVR ${pitchOvr}`, cls: "badge-special" }
          ],
          note: isVeteran
            ? "二刀流を終了し、来季から投手に専念して現役生活の延長を目指す"
            : "二刀流を終了し、来季から投手に専念してさらなる高みを目指す",
          value: "accept"
        },
        {
          label: "⚔️ 二刀流を継続する",
          tone: "neutral",
          badges: [
            { text: "二刀流継続", cls: "badge-special" }
          ],
          note: "打診を断り、来季も投打二刀流での勝負を続ける（2年間は再打診なし）",
          value: "decline"
        }
      ]
    });

    if (decision === "accept") {
      if (typeof disableTwoWay === "function") {
        disableTwoWay(player);
      } else {
        player.isTwoWay = false;
        player.twoWayStatus = "ENDED_PITCHER_ONLY";
        player.twoWayEndYear = curYear;
        if (typeof normalizeTwoWayAndConvertFields === "function") {
          normalizeTwoWayAndConvertFields(player);
        }
      }
      recordCareerHighlight(
        isVeteran
          ? `🔥 ${teamName}首脳陣の打診を受け、ベテラン期に二刀流を終了して投手専念を決断！`
          : `🔥 ${teamName}首脳陣の打診を受け、二刀流を終了して投手専念を決断！`
      );
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight("球団打診により投手専念へ一本化", { priority: "S", type: "promotion" });
      }
      return `<span style="color:#0f766e; font-weight:bold;">🔥 【投手専念決断】 ${teamName}からの打診を受け入れ、二刀流を終了して投手専念へ一本化しました！</span><br>`;
    }

    player.convertOfferCooldownUntilYear = curYear + 2;
    return `<span style="color:#475569;">⚔️ 【専念打診辞退】 ${teamName}からの投手専念打診を断り、来季も二刀流を継続する決断を下しました。</span><br>`;
  };

  // ベテラン期（33歳以上）：成績・故障歴連動の投打双方向専念打診
  if (isVeteranWindow) {
    const matchesVetBatterOffer = (pitchOvr <= 48 && (batOvr - pitchOvr) >= 8 && batOvr >= 48)
      || (pitchOvr <= 54 && batOvr >= 52 && (batOvr - pitchOvr) >= 4 && (g1 < 10 || (!isNaN(eraVal) && eraVal >= 4.50) || hadShoulderElbowInjury));
    if (matchesVetBatterOffer) {
      const probVetBat = (pitchOvr <= 42 || age >= 36 || hadShoulderElbowInjury) ? 0.75 : 0.55;
      if (Math.random() >= probVetBat) return "";
      return await runBatterSpecializationOffer({ isVeteran: true });
    }

    const matchesVetPitcherOffer = batOvr <= 54
      && (pitchOvr - batOvr) >= 6
      && pitchOvr >= 52
      && (g1 >= 15 || (!isNaN(eraVal) && eraVal <= 4.10));
    if (matchesVetPitcherOffer) {
      const probVetPitch = (batOvr <= 42 || age >= 36) ? 0.65 : 0.45;
      if (Math.random() >= probVetPitch) return "";
      return await runPitcherSpecializationOffer({ isVeteran: true });
    }

    return "";
  }

  // 全盛期（28〜32歳）：明確な成績差・故障歴がある場合の専念打診
  if (isPrimeWindow) {
    const matchesPrimeBatterOffer = (hadShoulderElbowInjury || g1 < 10 || (!isNaN(eraVal) && eraVal >= 4.60))
      && (batOvr >= 60 || (b1.pa >= 120 && b1.ops >= 0.780))
      && (batOvr - pitchOvr >= 4 || hadShoulderElbowInjury);
    if (matchesPrimeBatterOffer) {
      const probPrimeBat = hadShoulderElbowInjury ? 0.60 : 0.40;
      if (Math.random() >= probPrimeBat) return "";
      return await runBatterSpecializationOffer({ isVeteran: false });
    }

    const matchesPrimePitcherOffer = ((gs1 >= 12 && !isNaN(eraVal) && eraVal <= 3.80) || (g1 >= 30 && !isNaN(eraVal) && eraVal <= 3.50))
      && batOvr <= 58
      && (b1.pa < 50 || b1.ops < 0.660)
      && (b2.pa < 60 || b2.ops < 0.740)
      && (pitchOvr - batOvr >= 6);
    if (matchesPrimePitcherOffer) {
      const probPrimePitch = (pitchOvr - batOvr >= 10) ? 0.55 : 0.40;
      if (Math.random() >= probPrimePitch) return "";
      return await runPitcherSpecializationOffer({ isVeteran: false });
    }

    return "";
  }

  // パターンA：野手専念の打診（投手が伸び悩み、野手適性が高い）
  const isPitcherStruggling = g1 < 12
    || (!isNaN(eraVal) && eraVal >= 4.50)
    || Boolean(player.isIkusei)
    || hadShoulderElbowInjury;
  const isBatterPromising = (b1.pa >= 40 && b1.ops >= 0.680)
    || (b2.pa >= 120 && b2.ops >= 0.740)
    || batOvr >= 60;
  const matchesBatterOffer = (batOvr - pitchOvr >= 6 || batOvr >= 56) && isPitcherStruggling && isBatterPromising;

  if (matchesBatterOffer) {
    const probA = (batOvr - pitchOvr >= 10 || hadShoulderElbowInjury || player.isIkusei) ? 0.65 : 0.45;
    if (Math.random() >= probA) return "";
    return await runBatterSpecializationOffer({ isVeteran: false });
  }

  // パターンB：投手専念の打診（打撃が伸び悩み、投手適性が高い）
  const isPitcherEstablished = (gs1 >= 10 && !isNaN(eraVal) && eraVal <= 4.00)
    || (g1 >= 25 && !isNaN(eraVal) && eraVal <= 3.80);
  const isBatterStruggling = batOvr <= 56 && (b1.pa < 30 || b1.ops < 0.640) && (b2.pa < 60 || b2.ops < 0.720);
  const matchesPitcherOffer = (pitchOvr - batOvr >= 6 || pitchOvr >= 62) && isPitcherEstablished && isBatterStruggling;

  if (matchesPitcherOffer) {
    const probB = (pitchOvr - batOvr >= 10) ? 0.60 : 0.42;
    if (Math.random() >= probB) return "";
    return await runPitcherSpecializationOffer({ isVeteran: false });
  }

  return "";
}

function getUniformTeamScopeKey(p = player) {
  if (!p || !p.teamKey) return "";
  return `${p.leagueMode || "NPB"}:${p.teamKey}`;
}

function hasUniformChangeEventOnCurrentTeam(p = player) {
  const scopeKey = getUniformTeamScopeKey(p);
  if (!scopeKey) return false;
  return Array.isArray(p.uniformChangedTeams) && p.uniformChangedTeams.includes(scopeKey);
}

function markUniformChangeEventOnCurrentTeam(p = player) {
  const scopeKey = getUniformTeamScopeKey(p);
  if (!scopeKey) return;
  if (!Array.isArray(p.uniformChangedTeams)) p.uniformChangedTeams = [];
  if (!p.uniformChangedTeams.includes(scopeKey)) p.uniformChangedTeams.push(scopeKey);
}

function isFaJoinedCurrentTeam(p = player) {
  const scopeKey = getUniformTeamScopeKey(p);
  if (!scopeKey) return false;
  if (p._faJoinedCurrentTeamKey === scopeKey) return true;
  return Array.isArray(p.faJoinedTeams) && p.faJoinedTeams.includes(scopeKey);
}

function markFaJoinedCurrentTeam(p = player) {
  const scopeKey = getUniformTeamScopeKey(p);
  if (!scopeKey) return;
  p._faJoinedCurrentTeamKey = scopeKey;
  if (!Array.isArray(p.faJoinedTeams)) p.faJoinedTeams = [];
  if (!p.faJoinedTeams.includes(scopeKey)) p.faJoinedTeams.push(scopeKey);
}

async function checkUniformNumberPromotionOffseason() {
  if (!player || player.isRetired || player.isIkusei || player.leagueMode === "MLB") return "";
  if (player._promotedUniformOnce || player.declinedUniformUpgrade || player._uniformUpgradeOfferedYear === player.calendarYear || hasUniformChangeEventOnCurrentTeam(player) || isFaJoinedCurrentTeam(player)) return "";
  if ((player.proYear || 1) < 3) return "";
  const rTier = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "C";
  if (!["SS", "S", "A"].includes(rTier)) return "";
  if ((player.managerTrust || 50) < 65) return "";

  const curNum = Number(player.uniformNumber || 0);
  const retiredSet = new Set(
    typeof getRetiredUniformNumbers === "function" ? getRetiredUniformNumbers(player.teamKey, player.leagueMode || "NPB") : []
  );
  const aceNums = (player.isPitcher ? [18, 11, 14, 17, 19, 21] : [1, 3, 5, 7, 10, 6]).filter(n => !retiredSet.has(n));
  const needsPromo = player.isPitcher
    ? (curNum >= 20 && !aceNums.includes(curNum))
    : (curNum >= 10);
  if (!needsPromo || aceNums.length === 0 || Math.random() > 0.22) return "";

  const candidates = aceNums.filter(n => n !== curNum);
  if (candidates.length === 0) return "";
  const nextNum = candidates[Math.floor(Math.random() * candidates.length)];
  const tName = getTeamInfo(player.teamKey)?.name || "球団";
  player._promotedUniformOnce = true;
  markUniformChangeEventOnCurrentTeam(player);

  const accepted = await showConfirmModal(
    `👕 【背番号出世打診】 ${tName}から新背番号「${nextNum}」の打診！`,
    `球団の主力としての実績と信頼が評価され、${tName}フロントから${player.isPitcher ? "エース格" : "球団の顔"}の象徴である背番号【${nextNum}】への変更が打診されました。\n（現在の背番号: ${curNum} → 新背番号: ${nextNum}）`,
    `✨ 背番号「${nextNum}」を背負う！`,
    `🤝 愛着のある「${curNum}」を貫く`
  );
  if (accepted) {
    player.uniformNumber = nextNum;
    recordCareerHighlight(`👕 主力定着が認められ、${tName}の背番号「${curNum}」から「${nextNum}」へ出世変更。`);
    if (typeof triggerCelebrationEffect === "function") {
      triggerCelebrationEffect(`👕 新背番号「${nextNum}」襲名！`);
    }
    return `<span style="color:#b45309; font-weight:bold;">👕 【背番号変更】 ${tName}から打診を受け、栄光の背番号「${nextNum}」へ変更しました！</span><br>`;
  }
  return `<span style="color:#475569;">👕 【背番号据置】 球団からの背番号「${nextNum}」打診を辞退し、愛着ある「${curNum}」を貫きました。</span><br>`;
}

function getSecondCareerChoices(p) {
  if (!p) return { tier: "C", choices: [] };
  const rInfo = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(p) : { tier: "C" };
  const tier = rInfo.tier || "C";
  const curLg = p.leagueMode || "NPB";
  const curTeam = getTeamInfo(p.teamKey)?.name || "所属球団";
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const homeLg = hc === "US" ? "MLB" : (hc === "KR" ? "KBO" : (hc === "TW" ? "CPBL" : "NPB"));
  const proYears = p.proYear || 1;
  const g1 = (p.career1 && p.career1.g) || 0;
  const ipOuts1 = (p.career1 && p.career1.ipOuts) || 0;
  const age = p.age || 25;

  // 同一シーズン・同一所属での再呼び出し時に選択肢がブレないようキャッシュ
  const cacheKey = `${p.calendarYear || 0}_${age}_${curLg}_${p.teamKey || ""}_${tier}_${Boolean(p.hasFutureCoachPromise)}`;
  if (p._secondCareerCache && p._secondCareerCache.key === cacheKey && Array.isArray(p._secondCareerCache.choices) && p._secondCareerCache.choices.length > 0) {
    return { tier, choices: p._secondCareerCache.choices.map(c => ({ ...c })) };
  }

  const fixedChoices = [];
  const poolChoices = [];
  const fanSup = p.fanSupport || 50;
  const curFunds = typeof getFunds === "function" ? getFunds() : (p.funds || 0);
  const pickRandom = (arr, maxCount) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, maxCount);
  };

  if (p.hasFutureCoachPromise) {
    fixedChoices.push({
      label: `👑 ${curTeam} 1軍コーチ（約束の手形）`,
      value: `${curTeam} コーチ`
    });
  }
  if (tier === "SS" || tier === "S" || tier === "A") {
    const declinedCoachHere = Boolean(p._declinedCoachPromiseTeamKey && p._declinedCoachPromiseTeamKey === p.teamKey);
    const coachChance = (tier === "SS" ? 0.72 : (tier === "S" ? 0.56 : 0.38)) * (declinedCoachHere ? 0.75 : 1.0);
    if (!p.hasFutureCoachPromise && Math.random() < coachChance) {
      const coachOfferLabel = declinedCoachHere
        ? `⚾ ${curTeam} コーチ（再打診）`
        : `⚾ ${curTeam} 1・2軍コーチ`;
      poolChoices.push({ label: coachOfferLabel, value: `${curTeam} コーチ` });
    }
    const frontChance = tier === "SS" ? 0.55 : (tier === "S" ? 0.46 : 0.35);
    if (Math.random() < frontChance) {
      poolChoices.push({ label: `💼 ${curTeam} フロント・スカウト`, value: `${curTeam} フロント・スカウト` });
    }
    const mediaChance = tier === "SS" ? 0.65 : (tier === "S" ? 0.50 : 0.32);
    if (Math.random() < mediaChance) {
      if (homeLg !== curLg) {
        poolChoices.push({ label: `🌏 ${homeLg} 指導者・コーチ`, value: `${homeLg} コーチ` });
      } else {
        poolChoices.push({ label: `🎙️ 野球解説者・代表コーチ`, value: `${homeLg} 解説者・代表コーチ` });
      }
    }
    if ((p.hasPlayedMLB || p.hasPlayedKBO || p.hasPlayedCPBL) && Math.random() < 0.48) {
      poolChoices.push({ label: "🌍 国際スカウト・顧問", value: "国際スカウト・アドバイザー" });
    }
    if (fanSup >= 60 && Math.random() < 0.42) {
      poolChoices.push({ label: `🤝 ${curTeam} アンバサダー`, value: `${curTeam} 球団アンバサダー` });
    }
    if (Math.random() < 0.36) {
      poolChoices.push({ label: "🎓 学生野球指導者（大学・高校）", value: "学生野球指導者（大学・高校）" });
    }
    if (Math.random() < 0.32) {
      poolChoices.push({ label: "📺 野球YouTuber・動画配信", value: "野球YouTuber・メディア配信" });
    }
    if (Math.random() < (curFunds >= 30000 ? 0.45 : 0.25)) {
      poolChoices.push({ label: "🍽️ 飲食店・ジム経営", value: "飲食店オーナー・実業家" });
    }
    if (Math.random() < 0.35) {
      poolChoices.push({ label: "🔥 独立リーグ・野球塾指導者", value: "独立リーグ コーチ・解説" });
    }
    if (Math.random() < 0.14) {
      poolChoices.push({ label: `🏛️ ${curLg} 審判員・機構スタッフ`, value: `${curLg} 審判員・機構スタッフ` });
    }
    const maxPool = Math.max(0, 5 - fixedChoices.length);
    const secChoices = [...fixedChoices, ...pickRandom(poolChoices, maxPool)];
    secChoices.push({ label: "🏢 一般企業・起業", value: "一般社会人（企業就職・起業）" });
    p._secondCareerCache = { key: cacheKey, choices: secChoices.map(c => ({ ...c })) };
    return { tier, choices: secChoices };
  } else {
    // NPB公式調査実態を踏まえ、多様なルートからランダム選出（一般企業は常に選択可能）
    const hasStaffPath = tier === "B" || proYears >= 3 || g1 >= 5 || Boolean(p.isPitcher) || p.posKey === "C";
    const staffChance = tier === "B" ? 0.58 : 0.34;
    if (hasStaffPath && Math.random() < staffChance) {
      poolChoices.push({
        label: tier === "B"
          ? `⚾ ${curTeam} 2軍・チームスタッフ`
          : `⚾ ${curTeam} 球団職員・裏方`,
        value: tier === "B" ? `${curTeam} 2軍・チームスタッフ` : `${curTeam} 球団職員・チームスタッフ`
      });
    }
    if ((age <= 32 || proYears <= 6 || g1 >= 10) && Math.random() < 0.48) {
      const isYoungCorpPlayer = age <= 27 && g1 < 50;
      poolChoices.push({
        label: isYoungCorpPlayer
          ? "🏭 社会人野球（社員選手）"
          : "🏭 社会人野球（選手・コーチ）",
        value: isYoungCorpPlayer ? "社会人野球 社員選手" : "社会人野球 コーチ・スタッフ"
      });
    }
    if ((tier === "B" || (proYears >= 6 && (g1 >= 80 || ipOuts1 >= 150))) && Math.random() < 0.34) {
      poolChoices.push({ label: "🔥 独立リーグ・野球塾コーチ", value: "独立リーグ コーチ・解説" });
    }
    if (Math.random() < 0.36) {
      poolChoices.push({ label: "🎓 学生野球指導者・体育教員", value: "学生野球指導者（大学・高校）" });
    }
    if (Math.random() < 0.30) {
      poolChoices.push({ label: "📊 データアナリスト・スコアラー", value: "データアナリスト・スコアラー" });
    }
    if (Math.random() < 0.30) {
      poolChoices.push({ label: "📹 野球YouTuber・野球塾", value: "野球YouTuber・野球塾" });
    }
    if (Math.random() < 0.24) {
      poolChoices.push({ label: "⚖️ 審判員・公式記録員", value: "審判員・公式記録員" });
    }
    if (Math.random() < 0.28) {
      poolChoices.push({ label: "🚓 公務員・警察・消防", value: "公務員・警察・消防" });
    }
    if (Math.random() < 0.26) {
      poolChoices.push({ label: "🏥 トレーナー・医療系", value: "アスレチックトレーナー・医療" });
    }
    if (Math.random() < 0.24) {
      poolChoices.push({ label: "🍽️ 飲食店オーナー・独立起業", value: "飲食店オーナー・実業家" });
    }
    const maxPool = Math.max(0, 5 - fixedChoices.length);
    const secChoices = [...fixedChoices, ...pickRandom(poolChoices, maxPool)];
    secChoices.push({ label: "🏢 一般企業・起業", value: "一般社会人（企業就職・起業）" });
    p._secondCareerCache = { key: cacheKey, choices: secChoices.map(c => ({ ...c })) };
    return { tier, choices: secChoices };
  }
}

function getSecondCareerModalChoices(p) {
  const { tier, choices } = getSecondCareerChoices(p);
  return {
    tier,
    choices: choices.map(c => ({ label: `引退して進む → ${c.label}`, value: `SEC_CAREER:${c.value}` }))
  };
}

function isSecondCareerChoiceValue(val) {
  return typeof val === "string" && val.startsWith("SEC_CAREER:");
}

function applySecondCareerSelection(p, secValue, reasonNote = "現役引退") {
  if (!p || typeof secValue !== "string" || !secValue.startsWith("SEC_CAREER:")) return "";
  const chosenCareer = secValue.replace("SEC_CAREER:", "");
  p.secondCareer = chosenCareer;
  recordCareerHighlight(`🏁 ${reasonNote}に伴い、セカンドキャリアとして「${chosenCareer}」を選択。`);
  return chosenCareer;
}

async function offerSecondCareerOnRetirement() {
  if (!player) return;
  const { tier, choices: secChoices } = getSecondCareerChoices(player);

  const pickedCareer = await triggerEvent({
    title: "🏁 現役引退後・セカンドキャリアのオファー",
    text: `現役生活お疲れ様でした（最終球界格: ${tier}ランク）。\nこれまでの実績やキャリアを評価し、以下のセカンドキャリアのオファーが届いています。今後の道を選択してください。`,
    choices: secChoices
  });
  player.secondCareer = pickedCareer || secChoices[0].value;
  recordCareerHighlight(`🏁 引退後の進路として「${player.secondCareer}」を選択。`);
}
function calcSingleSeasonEvaluation(c, c2, titles, teamRank = 4, isMLB = false, batStats1Override = undefined) {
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
      (Array.isArray(titles) ? titles : []).forEach(t => {
        if (t.name.startsWith("MVP") || t.name.includes("沢村賞") || t.name.includes("サイ・ヤング賞")) titleBonus += 22000;
        else if (t.name.includes("最優秀防御率") || t.name.includes("最多勝利") || t.name.includes("最多セーブ")) titleBonus += 8000;
        else titleBonus += 4000;
      });
      evaluation += titleBonus;

      evaluation *= (0.88 + (player.fanSupport / 400));
      if (teamRank === 1) evaluation *= 1.10;
      if (isRegIP && evaluation < 4500) evaluation = 4500;
    }

    if (typeof isTwoWayActive === "function" && isTwoWayActive(player)) {
      const batC = batStats1Override !== undefined ? batStats1Override : (player.batCurrent1 || null);
      if (batC) {
        const twBat = typeof getTwoWayBatSeasonMetrics === "function"
          ? getTwoWayBatSeasonMetrics(player, batC)
          : {
              g: batC.g || 0,
              pa: (batC.ab || 0) + (batC.bb || 0) + (batC.hbp || 0) + (batC.sf || 0),
              h: batC.h || 0,
              hr: batC.hr || 0,
              rbi: batC.rbi || 0,
              sb: batC.sb || 0,
              ops: ((batC.ab || 0) > 0 && typeof calcRates === "function") ? (parseFloat(calcRates(batC).ops) || 0) : 0
            };
        if (twBat.pa >= 15 && twBat.g >= 5) {
          let batEval = (twBat.g * 28) + (twBat.pa * 10) + (twBat.h * 40) + (twBat.hr * 260) + (twBat.rbi * 85) + (twBat.sb * 75);
          if (twBat.pa >= 100) {
            const opsWeight = twBat.pa >= 200 ? 22000 : 12000;
            if (twBat.ops >= 0.700) {
              batEval += (twBat.ops - 0.700) * opsWeight;
            } else {
              batEval -= (0.700 - twBat.ops) * (opsWeight * 0.5);
            }
          }
          batEval = Math.max(0, batEval);
          if (twBat.pa >= (isMLB ? 400 : 350)) batEval += 2000;
          batEval *= (0.88 + (player.fanSupport / 400));
          if (teamRank === 1) batEval *= 1.10;
          evaluation += batEval;
        }
      }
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
      (Array.isArray(titles) ? titles : []).forEach(t => {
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
  let cap = perfLevel <= 0 ? Math.min(maxYears, 1) : maxYears;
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
  const histMlbWeight = (h) => {
    if (!h) return 0;
    if (h.leagueMode === "MLB") return 1.0;
    if (h.leagueMode === "NPB") return 0.45;
    return 0.30;
  };
  let evaluation = evalCur;
  if (prev1 && prev2) {
    evaluation = evalCur * 0.65
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true, prev1.batStats1 || null) * 0.22 * histMlbWeight(prev1)
      + calcSingleSeasonEvaluation(prev2.stats1, prev2.stats2, prev2.titles, 4, true, prev2.batStats1 || null) * 0.13 * histMlbWeight(prev2);
  } else if (prev1) {
    evaluation = evalCur * 0.72
      + calcSingleSeasonEvaluation(prev1.stats1, prev1.stats2, prev1.titles, 4, true, prev1.batStats1 || null) * 0.28 * histMlbWeight(prev1);
  }
  // 直近MLBシーズンで明確に不振／マイナー降格終了の場合は、高OVRによる過剰査定を抑えプルーブイット水準へ寄せる
  let isMlbRecentSlump = Boolean(player && player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS");
  if (player && seasonStats1) {
    if (player.isPitcher) {
      const ipO = seasonStats1.ipOuts || 0;
      const eraM = ipO > 0 ? ((seasonStats1.er || 0) * 27) / ipO : NaN;
      if ((ipO >= 60 && !isNaN(eraM) && eraM >= 5.00) || (ipO < 60 && evalCur < 1400)) isMlbRecentSlump = true;
    } else {
      const abM = seasonStats1.ab || 0;
      const opsM = abM > 0 && typeof calcRates === "function" ? (parseFloat(calcRates(seasonStats1).ops) || 0) : 0;
      if ((abM >= 80 && opsM < 0.650) || (abM < 120 && evalCur < 1400)) isMlbRecentSlump = true;
    }
  }
  const statKeys = getStatKeys(Boolean(player && player.isPitcher));
  const avgAbility = statKeys.reduce((acc, k) => acc + ((player && player.stats && player.stats[k]) || 0), 0) / statKeys.length;
  const abilityBonus = Math.max(0, avgAbility - 45) * (isMlbRecentSlump ? 65 : 180);
  const abilityMult = Math.max(0.88, Math.min(1.18, 0.94 + (avgAbility - 50) * 0.008));
  if (player && player.agentPolicy !== "MONEY") player.hadNonMoneyAgent = true;
  const slumpMktDisc = isMlbRecentSlump ? 0.58 : 1.0;
  evaluation = (evaluation + abilityBonus) * abilityMult * slumpMktDisc * getAgentSalaryMultiplier(player);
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

function scaleEraYen(amount, scale, minVal = 30) {
  if (!Number.isFinite(amount) || amount <= 0) return minVal;
  if (scale === 1.0) return amount;
  const raw = amount * scale;
  const unit = raw < 300 ? 5 : (raw < 2000 ? 10 : 50);
  return Math.max(minVal, Math.round(raw / unit) * unit);
}

function calculateDraftEntryContract(draftRank, background = "高卒", targetYear = null) {
  const isHighSchool = background === "高卒" || background === "HIGH_SCHOOL";
  let base;
  switch (Number(draftRank)) {
    case 1:
      base = { salary: isHighSchool ? 1300 : 1600, signingBonus: isHighSchool ? 8500 : 10000 };
      break;
    case 2:
      base = { salary: isHighSchool ? 750 : 1200, signingBonus: isHighSchool ? 6000 : 7500 };
      break;
    case 3:
    case 4:
      base = { salary: isHighSchool ? 600 : 900, signingBonus: isHighSchool ? 4000 : 5000 };
      break;
    case 5:
    case 6:
      base = { salary: isHighSchool ? 520 : 700, signingBonus: isHighSchool ? 2800 : 3500 };
      break;
    default:
      base = { salary: isHighSchool ? 480 : 600, signingBonus: isHighSchool ? 1800 : 2200 };
      break;
  }
  const eraScale = typeof getHistoricalSalaryScale === "function"
    ? getHistoricalSalaryScale(targetYear, typeof player !== "undefined" ? player : null)
    : 1.0;
  if (eraScale === 1.0) return base;
  return {
    salary: scaleEraYen(base.salary, eraScale, 30),
    signingBonus: scaleEraYen(base.signingBonus, eraScale, 50)
  };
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

function calcBatterSeasonMarketValue(playerObj, batStats, opts = {}) {
  const s = batStats || {};
  const isTwoWay = Boolean(opts && opts.isTwoWay);
  const g = s.g || 0;
  const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
  const ops = parseFloat(calcRates(s).ops) || 0.500;
  const hr = s.hr || 0;
  const rbi = s.rbi || 0;
  const sb = s.sb || 0;
  const defStat = isTwoWay
    ? ((playerObj.batStats && playerObj.batStats.defense) || 50)
    : ((playerObj.stats && playerObj.stats.defense) || 50);
  const defBonus = isTwoWay ? 0 : calcBatterDefenseMarketBonus(playerObj, s, 120);
  const effPosKey = isTwoWay ? (playerObj.batPosKey || "DH") : playerObj.posKey;
  let value = 600;

  if (pa < 50) {
    value = 480 + g * 5 + pa * 10 + sb * 45 + defBonus;
    if (g >= 55 && (sb >= 10 || (s.uzr || 0) >= 2.0 || defStat >= 75)) {
      value += (g - 50) * 10;
    }
    if (pa >= 20 && ops < 0.560 && sb < 12 && (s.uzr || 0) < 3.0 && defStat < 75) {
      value *= Math.max(0.62, 1.0 - (0.560 - ops) * 2.0);
    }
  } else {
    const _eraU = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraUsageProfile === "function")
      ? getEraUsageProfile(playerObj)
      : null;
    const _eraBand = _eraU ? _eraU.eraBand : "MODERN";
    const _eraGames = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraNpbSeasonGames === "function")
      ? getEraNpbSeasonGames(playerObj)
      : 143;
    const _qualPa = Math.round(_eraGames * 3.1);
    const _refG = Math.round(_eraGames * 0.84);
    const avgVal = parseFloat(calcRates(s).avg) || 0.220;
    const hits = s.h || 0;

    const paRatio = Math.min(1.35, pa / Math.max(300, _qualPa));
    const gRatio = Math.min(1.20, g / Math.max(90, _refG));
    let workloadMult = paRatio * 0.82 + gRatio * 0.18;
    if (pa < Math.round(_qualPa * 0.56) || g < Math.round(_eraGames * 0.52)) workloadMult *= 0.65;
    else if (pa < Math.round(_qualPa * 0.81) || g < Math.round(_eraGames * 0.66)) workloadMult *= 0.80;

    if (_eraBand === "SHOWA") {
      // 昭和査定：打率（.280〜.300の大台）・安打・打点・盗塁を重視、OPS/四球の比重は小さめ
      const avgScore = Math.max(0, (avgVal - 0.240) * 32000) + (avgVal >= 0.300 ? 1200 : 0);
      const opsScore = Math.max(0, (ops - 0.680) * 7500);
      const countingBonus = hits * 18 + hr * 135 + rbi * 52 + sb * 50 + g * 3.0 + pa * 1.8;
      value = (avgScore + opsScore + countingBonus) * workloadMult;
    } else if (_eraBand === "HEISEI_EARLY") {
      // 平成前期（1990〜2009）：打率＋本塁打＋打点の三冠指標を重視
      const avgScore = Math.max(0, (avgVal - 0.245) * 18000) + (avgVal >= 0.300 ? 800 : 0);
      const opsScore = Math.max(0, (ops - 0.660) * 12500);
      const countingBonus = hits * 10 + hr * 155 + rbi * 48 + sb * 38 + g * 2.5 + pa * 2.0;
      value = (avgScore + opsScore + countingBonus) * workloadMult;
    } else if (_eraBand === "FUTURE") {
      // 未来（2030+）：OPS・出塁・長打と守備指標を強く評価
      const opsScore = Math.max(0, (ops - 0.640) * 23000);
      const countingBonus = hr * 130 + rbi * 22 + sb * 28 + g * 2.2 + pa * 2.5;
      value = (opsScore + countingBonus) * workloadMult;
    } else {
      // 現代標準（MODERN_2026）：Ver 4.18 互換
      const opsScore = Math.max(0, (ops - 0.650) * 19000);
      const countingBonus = hr * 135 + rbi * 38 + sb * 34 + g * 2.5 + pa * 2.2;
      value = (opsScore + countingBonus) * workloadMult;
    }

    if (pa >= _qualPa) {
      value += Math.max(0, g - _refG) * 12 + (pa - _qualPa) * 6;
    }
    const lowPerfGate = _eraBand === "SHOWA"
      ? (avgVal < 0.235 && ops < 0.660 && sb < 15 && defStat < 75)
      : (ops < 0.640 && sb < 15 && (s.uzr || 0) < 3.5 && defStat < 75);
    if (lowPerfGate) {
      value *= Math.max(0.58, 1.0 - (0.640 - ops) * 1.8);
    }
    if (!isTwoWay && effPosKey === "DH" && ops < 0.720) {
      value *= 0.70;
    }

    if (effPosKey === "C" && pa >= Math.round(_qualPa * 0.56)) value *= 1.16;
    else if ((effPosKey === "SS" || effPosKey === "2B") && pa >= Math.round(_qualPa * 0.79)) value *= 1.06;

    const defWeight = _eraBand === "FUTURE" ? 0.80 : (_eraBand === "SHOWA" ? 0.72 : 0.62);
    value += defBonus * defWeight;
  }
  return value;
}

function evaluateSingleSeasonMarketValue(playerObj, stats1, titles = []) {
  const s = stats1 || {};
  const isP = Boolean(playerObj.isPitcher);
  const seasonTitles = Array.isArray(titles) ? titles.filter(t => t && !isMonthlyMvpTitleName(t.name)) : [];
  const titlesCount = seasonTitles.length;
  const monthlyMvpCount = getMonthlyMvpAwardsCount(titles);
  let value = 600;

  if (!isP) {
    value = calcBatterSeasonMarketValue(playerObj, s, { isTwoWay: false });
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

    const _eraUPM = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraUsageProfile === "function")
      ? getEraUsageProfile(playerObj)
      : null;
    const _eraBandP = _eraUPM ? _eraUPM.eraBand : "MODERN";
    const _eraGamesP = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraNpbSeasonGames === "function")
      ? getEraNpbSeasonGames(playerObj)
      : 143;
    const cg = s.cg || 0;

    if (isStarter) {
      if (ip < 15 && g < 5) {
        value = 550 + g * 45 + ip * 35;
      } else {
        const eraFactor = Math.max(0.30, (4.20 - era) / 1.80);
        const ipRatio = Math.min(1.40, ip / Math.max(115, _eraGamesP));
        const refGs = Math.round(_eraGamesP * 0.168);
        const gRatio = Math.min(1.20, g / Math.max(20, refGs));
        let workloadMult = ipRatio * 0.72 + gRatio * 0.28;
        if (ip < Math.round(_eraGamesP * 0.70) || g < Math.round(refGs * 0.67)) workloadMult *= 0.68;
        if (_eraBandP === "SHOWA") {
          // 昭和査定：勝利数（10勝・15勝・20勝）と完投数・投球回を強く評価
          const winMilestone = wins >= 20 ? 2200 : (wins >= 15 ? 1200 : (wins >= 10 ? 500 : 0));
          value = (2900 * eraFactor + wins * 430 + winMilestone + cg * 130 + so * 7 + g * 35 + ip * 22) * workloadMult;
        } else if (_eraBandP === "HEISEI_EARLY") {
          // 平成前期査定：勝利数＋防御率＋完投少し
          const winMilestone = wins >= 15 ? 900 : (wins >= 10 ? 400 : 0);
          value = (3300 * eraFactor + wins * 365 + winMilestone + cg * 65 + so * 9 + g * 38 + ip * 20) * workloadMult;
        } else if (_eraBandP === "FUTURE") {
          // 未来査定：勝利数（運要素）の比重を抑え、防御率と奪三振を強く評価
          value = (4400 * eraFactor + wins * 165 + so * 18 + g * 35 + ip * 18) * workloadMult;
        } else {
          // 現代標準（MODERN_2026）：Ver 4.18 互換
          value = (3600 * eraFactor + wins * 310 + so * 10 + g * 40 + ip * 18) * workloadMult;
        }
        if (ip >= _eraGamesP && g >= Math.max(20, refGs - 2)) {
          value += (ip - (_eraGamesP - 3)) * 24 + (g - (refGs - 4)) * 50;
          if (era < 2.00) {
            value += (2.00 - era) * 3500;
          }
        }
      }
    } else {
      const _instC = (playerObj.leagueMode === "NPB" && typeof getEraInstitutionalRules === "function")
        ? getEraInstitutionalRules(playerObj)
        : null;
      let eraReliefCredit = 0;
      if (_instC && _instC.useHistoricalRules) {
        if (!_instC.hasSave) {
          // 1973年以前（セーブ・ホールド未制定）：救援勝利とイニング跨ぎを主軸評価
          eraReliefCredit = wins * 2.4 + Math.max(0, ip - g) * 0.50;
        } else if (!_instC.hasHold) {
          // 1974〜2004年（ホールド未制定）：救援勝利と複数回登板を補完評価
          eraReliefCredit = wins * 1.5 + Math.max(0, ip - g) * 0.32;
        }
      }
      const leveragePoints = hld + sv * 1.25 + eraReliefCredit;
      if (g < 15 && ip < 15) {
        value = 550 + g * 45 + ip * 35;
      } else {
        const cpblGScale = playerObj.leagueMode === "CPBL" ? 36 : Math.max(42, Math.round(_eraGamesP * 0.336));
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

    if (typeof isTwoWayActive === "function" && isTwoWayActive(playerObj)) {
      const batS = playerObj.batCurrent1 || {};
      const batMetrics = typeof getTwoWayBatSeasonMetrics === "function"
        ? getTwoWayBatSeasonMetrics(playerObj, batS)
        : { g: batS.g || 0, pa: (batS.ab || 0) + (batS.bb || 0) + (batS.hbp || 0) + (batS.sf || 0) };
      if (batMetrics.pa >= 15 && batMetrics.g >= 5) {
        const pitchValue = value;
        const batValue = calcBatterSeasonMarketValue(playerObj, batS, { isTwoWay: true });
        const highVal = Math.max(pitchValue, batValue);
        const lowVal = Math.min(pitchValue, batValue);
        value = highVal + lowVal * 0.65;
        if (ip >= 100 && batMetrics.pa >= 300) {
          const twWarCalc = typeof calculateHistoryRecordWAR === "function"
            ? calculateHistoryRecordWAR({
                leagueMode: playerObj.leagueMode || "NPB",
                posName: playerObj.posName,
                posKey: playerObj.posKey,
                stats1: s,
                batStats1: batS,
                batPosKey: playerObj.batPosKey || "DH"
              }, playerObj)
            : null;
          const combinedWar = (twWarCalc && typeof twWarCalc.war === "number")
            ? twWarCalc.war
            : (typeof getSeasonTotalWAR === "function"
                ? getSeasonTotalWAR(playerObj, playerObj.calendarYear, playerObj.leagueMode, s)
                : 0);
          if (combinedWar >= 9.0) {
            value *= 1.35;
          } else if (combinedWar >= 7.0) {
            value *= 1.25;
          }
        }
      }
    }
  }

  const hasMvpOrSawamura = seasonTitles.some(t => isSeasonMajorAwardTitleName(t.name));
  value += titlesCount * 1600 + (hasMvpOrSawamura ? 4500 : 0) + Math.min(3, monthlyMvpCount) * 350;
  return Math.max(420, Math.round(value));
}

function getMaxRaiseMultiplier(prevSalary, titlesCount = 0, hasMajorAward = false) {
  if (prevSalary <= 1600) {
    if (hasMajorAward) return { maxMult: 8.5, hardCap: 9000 };
    return titlesCount > 0 ? { maxMult: 7.5, hardCap: 7500 } : { maxMult: 4.5, hardCap: 5500 };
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
    if (hasMajorAward) return { maxMult: 2.15, hardCap: 21000 };
    return titlesCount > 0 ? { maxMult: 1.95, hardCap: 18500 } : { maxMult: 1.75, hardCap: 16000 };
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
  const proYr = playerObj.proYear || 1;
  // プロ5年目以降でも低年俸帯（NPB基準4,000万未満）からの遅咲き定着・ブレイクはフロア対象
  if (proYr > 4 && prevSalary >= Math.round(4000 * scale)) return empty;

  const roundSal = (val) => {
    const v = Math.max(0, val);
    const u = v < 1000 ? 50 : 100;
    return Math.round(v / u) * u;
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * clamp01(t);

  let isSevereSlump = false;
  let volIdx = 0;
  let qualIdx = 0;
  let titleBoost = 0;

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
    const isCatcherPos = playerObj.posKey === "C";
    const regPA = isKBO ? 446 : (isCPBL ? 372 : 443);

    isSevereSlump = w0 <= -0.35
      || (pa >= 60 && ops < (isCatcherPos ? 0.520 : 0.555) && sb < 12 && uzr < 3.0)
      || (pa >= 150 && ops < (isCatcherPos ? 0.560 : 0.595) && w0 < 0.05 && uzr < 4.0)
      || (g >= 20 && pa >= 30 && ops < 0.530 && sb < 8 && uzr < 2.0);

    if (!isSevereSlump && (g >= 5 || pa >= 12 || w0 >= 0.15)) {
      const gFull = isCatcherPos ? 95 : 115;
      const paFull = isCatcherPos ? Math.round(regPA * 0.68) : regPA;
      const gVol = clamp01((g - 5) / (gFull - 5));
      const paVol = clamp01((pa - 12) / Math.max(100, paFull - 12));
      const warVol = clamp01((w0 - 0.05) / 1.95);
      volIdx = Math.max(gVol * 0.92 + paVol * 0.08, paVol, warVol);

      const opsBase = isCatcherPos ? 0.560 : 0.590;
      const opsSpan = isCatcherPos ? 0.240 : 0.270;
      const opsPart = Math.max(0, Math.min(1.30, (ops - opsBase) / opsSpan));
      const warPart = Math.max(0, Math.min(1.40, (w0 + 0.10) / 3.30));
      const countPart = Math.max(0, Math.min(1.10, (hr * 0.022) + (rbi * 0.0055) + (sb * 0.012) + Math.max(0, uzr) * 0.03));
      const catcherBonus = isCatcherPos ? (0.14 + clamp01((defStat - 55) / 25) * 0.08) : 0;
      const defBonus = !isCatcherPos && defStat >= 68 ? clamp01((defStat - 65) / 25) * 0.08 : 0;
      qualIdx = Math.max(0.18, warPart * 0.44 + opsPart * 0.34 + countPart * 0.22 + catcherBonus + defBonus);
      titleBoost = (hasMajorAward ? 0.42 : 0) + Math.min(0.42, titlesCount * 0.20);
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
      || (ip >= 20 && era >= 4.95 && hld < 10 && sv < 8)
      || (ip >= 45 && era >= 4.65 && w0 < 0.05 && hld < 12 && sv < 10)
      || (g >= 10 && ip >= 10 && era >= 5.25 && w0 < 0.0);

    if (!isSevereSlump && (g >= 4 || ip >= 6 || w0 >= 0.15)) {
      const ipVol = clamp01((ip - 6) / Math.max(60, regIP - 6));
      const gVol = isStarter
        ? clamp01((g - 3) / 21)
        : clamp01((g - 4) / 46);
      const warVol = clamp01((w0 - 0.05) / 1.95);
      volIdx = isStarter ? Math.max(ipVol, gVol * 0.78, warVol) : Math.max(gVol, ipVol * 0.85, warVol);

      const eraPart = Math.max(0, Math.min(1.30, (4.70 - era) / 2.50));
      const warPart = Math.max(0, Math.min(1.40, (w0 + 0.10) / 3.30));
      const impactPart = Math.max(0, Math.min(1.10, (w * 0.048) + (sv * 0.024) + (hld * 0.022) + (so * 0.0018)));
      qualIdx = Math.max(0.18, warPart * 0.42 + eraPart * 0.36 + impactPart * 0.22);
      titleBoost = (hasMajorAward ? 0.42 : 0) + Math.min(0.42, titlesCount * 0.20);
    }
  }

  // 出場量×質で連続スコアを算出（段階ジャンプなし）
  const evalScore = volIdx > 0
    ? (volIdx * (0.48 + 0.52 * Math.min(1.35, qualIdx)) + (volIdx >= 0.55 ? titleBoost : titleBoost * volIdx))
    : 0;

  if (isSevereSlump || evalScore < 0.05) {
    return { ...empty, isSevereSlump };
  }

  const tier = evalScore >= 0.65 ? "REGULAR" : (evalScore >= 0.30 ? "SEMI_REGULAR" : "BENCH");
  const t = clamp01((evalScore - 0.05) / 0.95);
  const tCurve = Math.pow(t, 1.18);

  let baseTarget = 500 + Math.round(tCurve * 4400);
  if (evalScore > 1.0) {
    baseTarget += Math.round((evalScore - 1.0) * 3800);
  }
  if (hasMajorAward || (titlesCount >= 2 && w0 >= 3.5)) {
    const majorFloor = prevSalary <= 1600
      ? 6800
      : Math.min(8500, Math.max(6800, Math.round((prevSalary * 3.4) / 100) * 100));
    baseTarget = Math.max(baseTarget, majorFloor);
  } else if (titlesCount >= 1 && w0 >= 2.8) {
    const titleFloor = prevSalary <= 1600
      ? 5500
      : Math.min(7200, Math.max(5800, Math.round((prevSalary * 3.0) / 100) * 100));
    baseTarget = Math.max(baseTarget, titleFloor);
  }

  // minRaiseは前年度年俸がbaseTargetに近いほど緩やかに減衰させ、微増帯の過剰跳ね上げを防ぐ
  const gapRatio = clamp01((baseTarget * scale - prevSalary) / Math.max(800 * scale, baseTarget * scale));
  const minRaise = 50 + Math.round(Math.pow(t, 1.15) * 1450 * (0.35 + 0.65 * gapRatio));
  let capCeiling = Math.max(Math.round(lerp(1500, 6200, t)), Math.round(baseTarget * 1.22));
  const firstBreakCapRef = hasMajorAward
    ? 8500
    : (titlesCount >= 1
      ? (w0 >= 4.5 ? 8000 : 7500)
      : (w0 >= 5.0 ? 7500 : (w0 >= 4.0 ? 6500 : 5500)));
  if (prevSalary <= 1600) {
    baseTarget = Math.min(baseTarget, firstBreakCapRef);
    capCeiling = Math.min(capCeiling, firstBreakCapRef);
  } else if (prevSalary < 3500) {
    const secondBreakRaw = hasMajorAward
      ? Math.min(12000, Math.round((prevSalary * 5.2) / 100) * 100)
      : (titlesCount >= 1
        ? Math.min(10500, Math.round((prevSalary * 4.3) / 100) * 100)
        : Math.min(8500, Math.round((prevSalary * 3.5) / 100) * 100));
    const secondBreakMax = Math.max(firstBreakCapRef, secondBreakRaw);
    baseTarget = Math.min(baseTarget, secondBreakMax);
    capCeiling = Math.min(capCeiling, secondBreakMax);
  }

  // プロ5年目以降は前年度年俸4,000万付近で滑らかにフェードアウト
  let vetFade = 1.0;
  if (proYr > 4) {
    vetFade = clamp01((4000 * scale - prevSalary) / (1200 * scale));
  }

  const scaledTarget = roundSal(baseTarget * scale * vetFade);
  const scaledMinRaise = roundSal(minRaise * scale * vetFade);
  const scaledCapCeil = roundSal(capCeiling * scale);
  const marketMult = lerp(1.0, 1.12, t);
  const minMarketFloor = roundSal(Math.max(scaledTarget, baseTarget * marketMult * scale * vetFade));
  const salaryFloor = (prevSalary < scaledCapCeil && vetFade > 0)
    ? Math.min(scaledCapCeil, Math.max(scaledTarget, prevSalary + scaledMinRaise))
    : 0;
  return {
    tier,
    isSevereSlump,
    score: evalScore,
    minMarketFloor,
    salaryFloor,
    salaryCapAllow: Math.max(salaryFloor, scaledCapCeil)
  };
}

function calculateNPBContractRenewal(playerObj, seasonStats1, titles = [], options = {}) {
  const _eraSalScale = (playerObj && playerObj.leagueMode === "NPB" && typeof getHistoricalSalaryScale === "function")
    ? getHistoricalSalaryScale(playerObj.calendarYear, playerObj)
    : 1.0;
  if (_eraSalScale !== 1.0 && !options._eraNormalized) {
    const _origPrev = playerObj.salary || 1000;
    const _origPeak = playerObj.careerPeakSalary || 0;
    const _normPrev = Math.max(420, Math.round(_origPrev / _eraSalScale));
    const _normPeak = _origPeak > 0 ? Math.round(_origPeak / _eraSalScale) : 0;
    const _proxyPlayer = { ...playerObj, salary: _normPrev, careerPeakSalary: _normPeak };
    const _res = calculateNPBContractRenewal(_proxyPlayer, seasonStats1, titles, { ...options, _eraNormalized: true });
    const _scaledNew = scaleEraYen(_res.newSalary, _eraSalScale, 30);
    const _scaledUncapped = scaleEraYen(_res.uncappedSalary, _eraSalScale, 30);
    const _scaledMarket = scaleEraYen(_res.marketValue, _eraSalScale, 30);
    const _scaledMulti = _res.multiYearOffer
      ? { ..._res.multiYearOffer, annualSalary: scaleEraYen(_res.multiYearOffer.annualSalary, _eraSalScale, 30) }
      : null;
    playerObj.careerPeakSalary = Math.max(playerObj.careerPeakSalary || 0, _origPrev, _scaledNew);
    return {
      ..._res,
      newSalary: _scaledNew,
      uncappedSalary: _scaledUncapped,
      diff: _scaledNew - _origPrev,
      multiYearOffer: _scaledMulti,
      marketValue: _scaledMarket
    };
  }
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
  const kboLocalScale = (titlesCount > 0 || hasMajorAward) ? 0.56 : 0.46;
  const cpblLocalScale = (titlesCount > 0 || hasMajorAward) ? 0.52 : 0.42;
  const leagueSalScale = isKboForeign ? 0.78 : (isKBO ? kboLocalScale : (isCpblForeign ? 0.50 : (isCPBL ? cpblLocalScale : 1.0)));
  const kboLocalCap = isOutstandingSeason ? 29000 : 25000;
  const cpblLocalCap = isOutstandingSeason ? 7500 : 6500;
  const npbLocalSoftCap = isOutstandingSeason ? 100000 : Math.min(finance.maxCap, 70000);
  const leagueMaxCap = isKboForeign ? kboCap : (isKBO ? kboLocalCap : (isCpblForeign ? 9500 : (isCPBL ? cpblLocalCap : (isNpbForeign ? 120000 : npbLocalSoftCap))));
  const leagueMinFloor = isNpbForeign ? 420 : (isKboForeign ? (playerObj.kboSlotType === "ASIA_QUARTER" ? 2200 : 9000) : (isCpblForeign ? 2800 : (isKBO ? 360 : (isCPBL ? 280 : 420))));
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
    // KBO外国人・アジア枠: 再契約2年目以降は一般外国人 1.2〜2.2億円（エース・タイトル級最大3.0億円）
    if (playerObj.kboSlotType === "ASIA_QUARTER") {
      const unitPerWar = 1200 + Math.min(600, Math.round(effWAR * 150));
      warMarketValue = Math.min(kboCap, Math.max(2200, effWAR * unitPerWar));
    } else {
      const unitPerWar = 5500 + Math.min(2500, Math.round(effWAR * 400));
      warMarketValue = Math.min(kboCap, Math.max(12000, effWAR * unitPerWar));
    }
  } else if (isCpblForeign) {
    // CPBL洋將枠: 1WARあたり 2,200〜3,500万円（上限9,500万円・最低保証2,800万円）
    const unitPerWar = 2200 + Math.min(1300, Math.round(effWAR * 300));
    warMarketValue = Math.min(9500, Math.max(2800, effWAR * unitPerWar));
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
  const _eraWarW = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraMedicalAndEnvRules === "function")
    ? (getEraMedicalAndEnvRules(playerObj).warEvalWeight ?? 0.62)
    : 0.62;
  let marketValue = Math.round(warMarketValue * _eraWarW + legacyMarketValue * (1 - _eraWarW));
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
      const regMinW = prevSalary <= 1600
        ? ((hasMajorAward || titlesCount >= 1 || w0 >= 3.5) ? 0.50 : 0.44)
        : ((hasMajorAward || titlesCount >= 1 || w0 >= 3.5) ? 0.68 : 0.56);
      marketWeight = Math.max(marketWeight, regMinW);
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
        : (gVetR >= 35 && (isNaN(eraVetR) || eraVetR <= 3.85) && (((c1VetR.hld || 0) + (c1VetR.sv || 0)) >= 12 || w0 >= 1.2));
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
  const isUltraHighVetR = !isKBO && !isCPBL && !isAnyForeignRenewal && prevSalary >= 50000 && curAgeR >= 35;
  const _uvOpsR = !playerObj.isPitcher ? (parseFloat(calcRates(c1VetR).ops) || 0) : 0;
  const _uvEraR = playerObj.isPitcher ? (parseFloat(calcPitcherRates(c1VetR).era) || 9.9) : 0;
  const isUltraVetLowPerfR = isUltraHighVetR && curAgeR >= 37 && (w0 < 0.8 || (!playerObj.isPitcher ? _uvOpsR < 0.740 : _uvEraR > 4.00));
  const vetHighHoldActiveR = isEstablishedVetR && isVetMainstayActiveR && !isUltraVetLowPerfR && !(justExpiredMultiYear && marketValue < prevSalary * 0.55);
  let isSevereSlumpOrLowAppNpb = false;
  if (!isKBO && !isCPBL && !isAnyForeignRenewal) {
    if (!playerObj.isPitcher) {
      const paChk = (c1VetR.ab || 0) + (c1VetR.bb || 0) + (c1VetR.hbp || 0) + (c1VetR.sf || 0);
      const gChk = c1VetR.g || 0;
      const opsChk = parseFloat(calcRates(c1VetR).ops) || 0;
      isSevereSlumpOrLowAppNpb = w0 <= -0.2
        || (gChk < 35 && paChk < 100)
        || (paChk >= 80 && opsChk < 0.600);
    } else {
      const ipChk = (c1VetR.ipOuts || 0) / 3;
      const gChk = c1VetR.g || 0;
      const eraChk = parseFloat(calcPitcherRates(c1VetR).era);
      isSevereSlumpOrLowAppNpb = w0 <= -0.2
        || (ipChk < 25 && gChk < 15)
        || (!isNaN(eraChk) && eraChk >= 5.00 && (ipChk >= 20 || gChk >= 15));
    }
  }
  const isVetMultiYearExpiredDrop = !isKBO && !isCPBL && !isAnyForeignRenewal
    && justExpiredMultiYear && curAgeR >= 34 && curAgeR <= 37 && marketValue < prevSalary * 0.75;
  const bypassVetCushionR = !isKBO && !isCPBL && !isAnyForeignRenewal
    && !isVetMainstayActiveR
    && (isVetMultiYearExpiredDrop || (isSevereSlumpOrLowAppNpb && marketValue < prevSalary * 0.75));

  // 球界格（SS/S/A）が高い選手、または1軍稼働中の実績ベテランは単年の成績低下で急落しにくい「高止まりクッション」を持たせる
  // ただし複数年契約満了時や極度の不振・出場激減時はクッションを外して現実の「崖」を発生させる
  if (marketValue < prevSalary && !bypassVetCushionR && (!(justExpiredMultiYear && !isVetMainstayActiveR && marketValue < prevSalary * 0.72) || (vetPedR.isTopLeagueLegendTier && curAgeR <= 38))) {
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

  // NPB/KBO/CPBLローカル：前年WAR貯金による単年大失速時の昇給をブロック
  if (!isAnyForeignRenewal && !hasMajorAward && titlesCount === 0 && prevSalary >= 3000 && rawProposed > prevSalary) {
    const prevYrWar = typeof getSeasonTotalWAR === "function"
      ? getSeasonTotalWAR(playerObj, (playerObj.calendarYear || 2026) - 1, targetLgR)
      : null;
    let isSingleSeasonSlumpBlock = false;
    let isSevereSingleSlump = false;
    if (playerObj.isPitcher) {
      const slumpEra = parseFloat(calcPitcherRates(c1VetR).era);
      const slumpW = c1VetR.w || 0;
      const slumpL = c1VetR.l || 0;
      const isSpSlump = (playerObj.pitcherRole || "SP") === "SP";
      const isStarterSlump = isSpSlump && w0 < 0.8 && ((!isNaN(slumpEra) && slumpEra >= 4.20) || (slumpL - slumpW >= 6));
      const isRelieverSlump = !isSpSlump && w0 < 0.3 && ((!isNaN(slumpEra) && slumpEra >= 4.20) || (c1VetR.g || 0) < 25);
      const isYoYDropP = typeof prevYrWar === "number" && (w0 - prevYrWar) <= -1.5 && w0 < 1.0;
      isSingleSeasonSlumpBlock = isStarterSlump || isRelieverSlump || isYoYDropP;
      isSevereSingleSlump = w0 <= 0.4 || (slumpL - slumpW >= 7) || (!isNaN(slumpEra) && slumpEra >= 4.50);
    } else {
      const slumpPa = (c1VetR.ab || 0) + (c1VetR.bb || 0) + (c1VetR.hbp || 0) + (c1VetR.sf || 0);
      const slumpOps = parseFloat(calcRates(c1VetR).ops) || 0;
      const isBatterSlump = w0 < 0.5 && slumpPa >= 150 && slumpOps < 0.670;
      const isYoYDropB = typeof prevYrWar === "number" && (w0 - prevYrWar) <= -1.8 && w0 < 1.0;
      isSingleSeasonSlumpBlock = isBatterSlump || isYoYDropB;
      isSevereSingleSlump = w0 <= 0.4 || slumpOps < 0.630;
    }
    if (isSingleSeasonSlumpBlock) {
      rawProposed = isSevereSingleSlump
        ? Math.round(prevSalary * (0.88 + Math.random() * 0.06))
        : Math.round(prevSalary * (0.94 + Math.random() * 0.06));
    }
  }

  if (rawProposed > prevSalary) {
    const { maxMult, hardCap } = getMaxRaiseMultiplier(prevSalary, titlesCount, hasMajorAward);
    let cappedByMult = Math.round(prevSalary * maxMult);
    let effectiveHardCap = hardCap;
    if (earlyPlan.salaryCapAllow > 0) {
      cappedByMult = Math.max(cappedByMult, earlyPlan.salaryCapAllow);
      effectiveHardCap = Math.max(effectiveHardCap, earlyPlan.salaryCapAllow);
    }

    // NPBローカル：3,000万未満ブレイク時 +150%〜+300% / 6,000万〜1億未満の高WAR突破 / 1億突破後単年 +15%〜+65%
    if (!isKBO && !isCPBL && !isNpbForeign) {
      if (prevSalary < 3000 && (w0 >= 2.5 || marketValue >= prevSalary * 2.5)) {
        const breakMult = w0 >= 4.0 ? 4.0 : (w0 >= 3.0 ? 3.3 : 2.5);
        cappedByMult = Math.max(cappedByMult, Math.round(prevSalary * breakMult));
        effectiveHardCap = Math.max(effectiveHardCap, Math.round(prevSalary * 4.0));
      } else if (prevSalary >= 6000 && prevSalary < 10000 && w0 >= 4.5) {
        cappedByMult = Math.max(cappedByMult, Math.round(prevSalary * 2.05));
        effectiveHardCap = Math.max(effectiveHardCap, 19500);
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
          ? 9500
          : (isCPBL ? cpblLocalCap : (isNpbForeign ? 120000 : (isOutstandingSeason ? 100000 : Math.min(finance.maxCap, 70000))))));
    rawProposed = Math.min(rawProposed, effectiveTeamCap);

    // NPBローカル 42歳以上のベテラン年俸インフレ抑制（単年タイトル時でも昇給率・年俸上限に年齢×OVRキャップ）
    if (!isKBO && !isCPBL && !isNpbForeign) {
      const vetAgeCap = playerObj.age || 25;
      if (vetAgeCap >= 42) {
        const vetStatKeys = typeof getStatKeys === "function"
          ? getStatKeys(Boolean(playerObj.isPitcher))
          : (playerObj.isPitcher ? ["velocity", "control", "stamina", "breaking", "recovery", "defense"] : ["contact", "power", "eye", "speed", "arm", "defense"]);
        const vetOvr = vetStatKeys.reduce((acc, k) => acc + (Number(playerObj.stats?.[k]) || 40), 0) / vetStatKeys.length;
        const isLowOvrVet = vetOvr < 48;
        const vetMaxRaiseMult = vetAgeCap >= 44
          ? (isLowOvrVet ? 1.00 : 1.10)
          : (isLowOvrVet ? 1.05 : 1.20);
        const vetAbsCap = vetAgeCap >= 45
          ? (isLowOvrVet ? 22000 : 35000)
          : (vetAgeCap === 44
            ? (isLowOvrVet ? 28000 : 45000)
            : (isLowOvrVet ? 35000 : 55000));
        const vetRaiseCap = Math.round(prevSalary * vetMaxRaiseMult);
        rawProposed = Math.min(rawProposed, vetRaiseCap, vetAbsCap);
      }
    }
  }
  if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
    const isKboStarRe = hasMajorAward || titlesCount >= 1 || w0 >= 3.8;
    const isKboSolidRe = w0 >= 1.5 || (!playerObj.isPitcher
      ? ((parseFloat(calcRates(seasonStats1 || {}).ops) || 0) >= 0.780 && (seasonStats1?.g || 0) >= 85)
      : ((parseFloat(calcPitcherRates(seasonStats1 || {}).era) || 9.9) <= 3.60 && (seasonStats1?.ipOuts || 0) >= 270));
    if (isKboStarRe) {
      rawProposed = Math.min(kboCap, Math.max(rawProposed, (hasMajorAward || titlesCount >= 2 || w0 >= 5.0) ? Math.min(kboCap, 22000) : 16000));
    } else if (isKboSolidRe) {
      rawProposed = Math.min(kboCap, Math.max(12000, Math.min(22000, rawProposed)));
    }
  }
  if (isCpblForeign) {
    const isCpblStar = hasMajorAward || titlesCount >= 2 || w0 >= 4.0;
    const isCpblMain = titlesCount >= 1 || (!playerObj.isPitcher
      ? ((parseFloat(calcRates(seasonStats1 || {}).ops) || 0) >= 0.800 && (seasonStats1?.g || 0) >= 75)
      : ((parseFloat(calcPitcherRates(seasonStats1 || {}).era) || 9.9) <= 3.30 && (seasonStats1?.ipOuts || 0) >= 270));
    if (isCpblStar) {
      rawProposed = Math.min(9500, Math.max(7500, rawProposed));
    } else if (isCpblMain) {
      rawProposed = Math.min(9500, Math.max(5000, rawProposed));
    } else {
      rawProposed = Math.min(9500, Math.max(2800, rawProposed));
    }
  }

  const isKboLeague = playerObj.leagueMode === "KBO";
  const isCpblLeague = playerObj.leagueMode === "CPBL";
  // 減額制限の3リーグ厳密分離：
  // - NPBローカル（協約第92条）：1億円超は最大40%減、1億円以下は最大25%減
  // - KBOローカル：法定40%/25%キャップなし、最大45%減（0.55）まで減額可能
  // - CPBLローカル（CPBL規約）：最大30%減（0.70）厳守
  // - 外国人枠（NPB/KBO/CPBL）：減額制限対象外
  const npbReductionFloor = prevSalary > 10000
    ? Math.max(7500, Math.ceil((prevSalary * 0.60) / 100) * 100)
    : Math.ceil((prevSalary * 0.75) / 100) * 100;
  const limitRate = isAnyForeignRenewal
    ? 0
    : (isKboLeague ? 0.55 : (isCpblLeague ? 0.70 : (prevSalary > 10000 ? 0.60 : 0.75)));
  const rawLegalFloor = isAnyForeignRenewal
    ? leagueMinFloor
    : ((isKboLeague || isCpblLeague)
      ? Math.round(prevSalary * limitRate)
      : npbReductionFloor);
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
  // ただし年俸5億円超・35歳以上の超高額ベテランはMVP級・WAR6.0未満では現状維持止まり
  if (isEstablishedVetR && (isSolidGoodSeason || isOutstandingSeason || (isVetMainstayActiveR && w0 >= 2.0))) {
    const capUltraVetHold = isUltraHighVetR && !isOutstandingSeason && w0 < 6.0;
    const vetRaiseRate = capUltraVetHold ? 1.00 : ((isOutstandingSeason || w0 >= 3.8) ? 1.12 : ((titlesCount >= 1 || w0 >= 2.5) ? 1.08 : 1.05));
    const vetRaisedTarget = capUltraVetHold
      ? prevSalary
      : Math.min(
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
      const capUltraWarHold = isUltraHighVetR && !isOutstandingSeason && w0 < 6.0;
      const warRaiseBump = capUltraWarHold ? 1.00 : (w0 >= 4.5 ? 1.12 : (w0 >= 3.0 ? 1.06 : 1.02));
      rawProposed = Math.max(prevSalary, Math.round((prevSalary * warRaiseBump) / 100) * 100);
    }
  } else if (!isKboLeague && !isCpblLeague && !isAnyForeignRenewal && !isOutstandingSeason && !isSolidGoodSeason && !vetHighHoldActiveR) {
    if (isVetMultiYearExpiredDrop || (isSevereSlumpOrLowAppNpb && marketValue < prevSalary * 0.75 && ((playerObj.proYear || 1) >= 3 || justExpiredMultiYear))) {
      rawProposed = Math.min(rawProposed, legalFloor);
    }
  }
  if (isUltraVetLowPerfR && !isOutstandingSeason && !isSolidGoodSeason && !isNpbWarSaved) {
    const ultraCutCeil = Math.round((prevSalary * (w0 < 0 ? 0.65 : 0.75)) / 100) * 100;
    rawProposed = Math.max(legalFloor, Math.min(rawProposed, ultraCutCeil));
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
    let overLimitCutRatio = 0.55;
    if (isKboLeague || isCpblLeague || isAnyForeignRenewal) {
      // KBO（最大45%減まで直接査定）・CPBL（同意なし30%超減俸禁止）・外国人枠はNPB減額制限超過拒否イベントを出さない
      canTriggerOverLimitCut = false;
    } else if (proYr <= 2 && !justExpiredMultiYear) {
      canTriggerOverLimitCut = false;
    } else if (vetHighHoldActiveR || (isEstablishedVetR && isVetPartialActiveR && !justExpiredMultiYear && prevSalary < 20000)) {
      // 1軍で稼働している実績ベテランには減額制限超えの大減俸を提示しない
      canTriggerOverLimitCut = false;
    } else if (isSolidGoodSeason || isOutstandingSeason || isNpbWarSaved) {
      canTriggerOverLimitCut = false;
    } else if (vetPedR.hasEliteTopLeaguePedigree && age <= 38 && !justExpiredMultiYear && !isSevereSlumpOrLowAppNpb && ((seasonStats1?.g || 0) >= 15 || (seasonStats1?.ipOuts || 0) >= 30 || vetPedR.ovr >= 50)) {
      canTriggerOverLimitCut = false;
    } else {
      const isLongInjuryClear = (playerObj.seasonInjuryGames || 0) >= 45 || Boolean(playerObj.hadMajorInjuryForComeback);
      const curCalYrChk = playerObj.calendarYear || 2026;
      const pastHistForCut = Array.isArray(playerObj.history)
        ? playerObj.history.filter(h => h && h.year !== curCalYrChk)
        : [];
      const prevYearRec = pastHistForCut.length > 0 ? pastHistForCut[pastHistForCut.length - 1] : null;
      const prevYearTitles = (prevYearRec && Array.isArray(prevYearRec.titles)) ? prevYearRec.titles : [];
      const prevYearHadMajorAward = prevYearTitles.some(t => isSeasonMajorAwardTitleName(t && t.name));
      const prevYearHadTitle = prevYearTitles.length > 0;
      const prevYearWarVal = (prevYearRec && typeof prevYearRec.war === "number") ? prevYearRec.war : 0;
      // 前年MVP/沢村賞など絶対的主力の「単年故障全休（複数年明け・33歳以上高齢枠を除く）」は協約40%減の範囲に留める
      const isSingleYearAceInjuryGuard = isLongInjuryClear && !justExpiredMultiYear && age <= 32 && prevYearHadMajorAward;
      const isSingleYearStarInjurySoften = isLongInjuryClear && !justExpiredMultiYear && age <= 32 && !prevYearHadMajorAward && (prevYearHadTitle || prevYearWarVal >= 3.5);
      const isVet150mSlump = prevSalary >= 15000 && age >= 32 && (isSevereSlumpOrLowAppNpb || marketValue < legalFloor * 0.85);
      // 現実のNPBでは減額制限超え提示は1億円超や複数年明け・大幅下落の高年俸層が中心（3000〜5000万台への頻発を抑制）
      const isBigEvalDrop = prevSalary >= 7000 && marketValue < legalFloor * (prevSalary > 10000 ? 0.82 : 0.72) && rawProposed <= legalFloor;
      const isEligibleOverLimit = !isSingleYearAceInjuryGuard && (isVet150mSlump || (isLongInjuryClear && prevSalary >= 6000 && marketValue < legalFloor * 0.88) || isBigEvalDrop) && prevSalary >= 6000;
      if (isEligibleOverLimit) {
        const curCalYr = curCalYrChk;
        const cache = playerObj._offseasonOverLimitCutCache;
        if (cache && cache.year === curCalYr && cache.prevSalary === prevSalary) {
          canTriggerOverLimitCut = Boolean(cache.triggered);
          overLimitCutRatio = cache.cutRatio || 0.55;
        } else {
          let overProb = prevSalary > 10000 ? 0.36 : 0.18;
          if (isVet150mSlump) overProb += 0.12;
          if (isLongInjuryClear) overProb += 0.05;
          if (justExpiredMultiYear) overProb += 0.06;
          if (marketValue < legalFloor * 0.55) overProb += 0.05;
          overProb = prevSalary > 10000
            ? Math.max(0.35, Math.min(0.55, overProb))
            : Math.max(0.12, Math.min(0.30, overProb));
          if (isSingleYearStarInjurySoften) overProb *= 0.45;
          const triggered = Math.random() < overProb;
          const severityRatio = Math.max(0, Math.min(1, 1 - (marketValue / Math.max(1, legalFloor))));
          const s1g = seasonStats1?.g || 0;
          const s1pa = (seasonStats1?.ab || 0) + (seasonStats1?.bb || 0) + (seasonStats1?.hbp || 0) + (seasonStats1?.sf || 0);
          const s1ipOuts = seasonStats1?.ipOuts || 0;
          const isNearZeroApp = playerObj.isPitcher
            ? (s1g <= 8 && s1ipOuts < 30)
            : (s1g <= 20 && s1pa < 55);
          const isExtremeCollapseCut = !isSingleYearStarInjurySoften && isNearZeroApp && (justExpiredMultiYear || (playerObj.seasonInjuryGames || 0) >= 60 || prevSalary >= 15000);
          let ratio;
          if (isExtremeCollapseCut) {
            // 1軍ほぼ全休＋高年俸/複数年明け（杉内-90%・小笠原-84%・岩瀬-83%・和田-75%・福山-81%型）
            ratio = prevSalary > 10000
              ? Math.max(0.62, Math.min(0.84, 0.62 + severityRatio * 0.16 + Math.random() * 0.06))
              : Math.max(0.48, Math.min(0.72, 0.48 + severityRatio * 0.16 + Math.random() * 0.08));
          } else {
            // 1軍稼働ありの不振（田中将大-47%・浅村栄斗・糸井嘉男-54%・鈴木大地型）
            ratio = prevSalary > 10000
              ? Math.max(0.43, Math.min(0.58, 0.43 + severityRatio * 0.10 + Math.random() * 0.05))
              : Math.max(0.30, Math.min(0.46, 0.30 + severityRatio * 0.10 + Math.random() * 0.06));
          }
          playerObj._offseasonOverLimitCutCache = {
            year: curCalYr,
            prevSalary,
            triggered,
            cutRatio: ratio
          };
          canTriggerOverLimitCut = triggered;
          overLimitCutRatio = ratio;
        }
      }
    }

    if (canTriggerOverLimitCut && (legalFloor - 100) >= leagueMinFloor) {
      exceedsReductionLimit = true;
      // 減額制限超え提示（50〜70%減）の場合は法定下限を下回る額を提示
      const overLimitTarget = Math.max(leagueMinFloor, Math.round((prevSalary * (1 - overLimitCutRatio)) / 100) * 100);
      rawProposed = Math.max(leagueMinFloor, Math.min(legalFloor - 100, overLimitTarget));
    } else {
      rawProposed = Math.max(legalFloor, rawProposed);
    }

    if (!exceedsReductionLimit && !isAnyForeignRenewal && !isKboLeague && !isCpblLeague && vetPedR.hasEliteTopLeaguePedigree && age <= 38 && vetPedR.ovr >= 50 && !(isVetMultiYearExpiredDrop || isSevereSlumpOrLowAppNpb)) {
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
        discountedProposed = Math.max(discountedProposed, Math.min(9500, Math.min(prevSalary, 6500)));
        if (age >= 34 && isSlumpDisc) discountedProposed = Math.min(8500, Math.max(4800, discountedProposed));
      }
    } else if (mlbLegDisc.isProven && age <= 38 && mlbLegDisc.ovr >= 50) {
      if (isNpbForeign) {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(13000, Math.max(Math.min(prevSalary, 6000), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(prevSalary, 8000));
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(14000, Math.max(Math.min(prevSalary, 9000), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(kboCap, Math.min(prevSalary, 12000)));
      } else if (isCpblForeign) {
        if (age >= 35 && isSlumpDisc) discountedProposed = Math.min(6500, Math.max(Math.min(prevSalary, 4500), discountedProposed));
        else discountedProposed = Math.max(discountedProposed, Math.min(9500, Math.min(prevSalary, 5500)));
      }
    } else if (mlbLegDisc.isThin && !vetPedR.hasStrongNpbPedigree && age >= 35 && isSlumpDisc) {
      if (isNpbForeign) {
        discountedProposed = Math.min(age >= 36 ? 6000 : 7000, discountedProposed);
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        discountedProposed = Math.max(9000, Math.min(11500, discountedProposed));
      } else if (isCpblForeign) {
        discountedProposed = Math.max(2800, Math.min(4800, discountedProposed));
      }
    } else if (vetPedR.hasStrongNpbPedigree && age <= 38 && vetPedR.ovr >= 50) {
      if (isNpbForeign) {
        discountedProposed = Math.max(discountedProposed, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 15000 : 10000));
      } else if (isKboForeign && playerObj.kboSlotType === "FOREIGN") {
        discountedProposed = Math.max(discountedProposed, Math.min(kboCap, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 14000 : 12000)));
      } else if (isCpblForeign) {
        discountedProposed = Math.max(discountedProposed, Math.min(9500, Math.min(prevSalary, vetPedR.isTopLeagueLegendTier ? 7500 : 5500)));
      }
    }
  }
  const finalSalary = Math.max(leagueMinFloor, Math.round(discountedProposed / unit) * unit);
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
  const isRelieverMulti = Boolean(playerObj.isPitcher && (playerObj.pitcherRole || "SP") !== "SP");
  const hasMajorInjuryRiskMulti = Boolean(playerObj.hadMajorInjuryForComeback || playerObj._offseasonSurgeryApplied || playerObj.hasSevereInjurySequela);
  const isVetMultiQualified = age < 35 || ((w0 >= 1.2 || isSolidGoodSeason || titlesCount >= 1 || hasMajorAward) && marketValue >= prevSalary * 0.65);
  const _eraContractCult = (playerObj && playerObj.leagueMode === "NPB" && typeof getEraCultureAndContractRules === "function")
    ? getEraCultureAndContractRules(playerObj)
    : null;
  const _eraAllowMulti = !_eraContractCult || (_eraContractCult.allowMultiYear && (_eraContractCult.multiYearProbMult >= 1.0 || Math.random() < _eraContractCult.multiYearProbMult));
  if (_eraAllowMulti && allowMultiYear && finalSalary >= prevSalary && isVetMultiQualified && (age <= 37 || isLegend38MultiOk) && !(isAnyForeignRenewal && age >= 35) && !playerObj.hasSevereInjurySequela) {
    let offerYears = age <= 30 ? 3 : 2;
    const isFranchiseFaceUltra = !isAnyForeignRenewal && !isRelieverMulti && !hasMajorInjuryRiskMulti
      && age >= 27 && age <= 31
      && vetRankTierR === "SS"
      && (playerObj.totalTitles || 0) >= 3
      && (titlesCount >= 1 || hasMajorAward || w0 >= 4.0)
      && finalSalary >= 35000
      && (playerObj.fanSupport || 50) >= 85;
    if (isFranchiseFaceUltra && Math.random() < 0.45) {
      // 球団の顔・超一流（SS格・通算3冠以上・年俸3.5億以上・支持85以上）限定の6〜7年超長期契約（柳田・山田・則本型）
      offerYears = (age <= 30 && finalSalary >= 40000 && (playerObj.totalTitles || 0) >= 5 && Math.random() < 0.45) ? 7 : 6;
    } else if (finalSalary >= 20000 && age <= 33 && (titlesCount >= 1 || hasMajorAward)) {
      offerYears = (age <= 30 && finalSalary >= 30000) ? 5 : 4;
    } else if (!isAnyForeignRenewal && age >= 31 && age <= 35 && finalSalary >= 15000
      && (isSolidGoodSeason || isOutstandingSeason || titlesCount >= 1 || ["SS", "S", "A"].includes(vetRankTierR))) {
      // 31〜35歳の主力ベテランは3年契約を提示（大島・秋山・丸・糸井型）
      offerYears = 3;
    } else if (!isAnyForeignRenewal && age >= 36 && age <= 38
      && (vetRankTierR === "SS" || vetRankTierR === "S")
      && (isOutstandingSeason || (isSolidGoodSeason && finalSalary >= 25000 && (age <= 36 || w0 >= 2.2)))) {
      // 36〜38歳の球団レジェンド主力は特例で3年契約（青木宣親型：37歳以上はWAR 2.2以上または主要タイトル要）
      offerYears = 3;
    }
    if (!isAnyForeignRenewal && age >= 36 && offerYears > 2) {
      const isLegend3YrOk = (vetRankTierR === "SS" || vetRankTierR === "S")
        && (isOutstandingSeason || (isSolidGoodSeason && finalSalary >= 25000 && (age <= 36 || w0 >= 2.2)));
      if (!isLegend3YrOk) offerYears = 2;
    }
    if (isRelieverMulti) {
      // NPBリリーフ複数年上限：通常最大3年、タイトル級・S/SS格の守護神のみ最大4年（又吉・増田・益田型）
      const relMaxMultiYrs = ((titlesCount >= 1 || hasMajorAward) && (vetRankTierR === "SS" || vetRankTierR === "S") && age <= 33) ? 4 : 3;
      offerYears = Math.min(offerYears, relMaxMultiYrs);
    }
    if (hasMajorInjuryRiskMulti) {
      // 大手術・長期離脱明けは最大2年の短期契約に制限
      offerYears = Math.min(offerYears, 2);
    }
    // 35歳以上のベテラン複数年はFA流出阻止プレミアムを抑え、年数保証と引き換えの現状維持〜微増（1.03〜1.10倍）に適正化
    const multiPremiumMult = hasMajorInjuryRiskMulti
      ? (age >= 35 ? 1.03 : 1.12)
      : (age >= 37
        ? (finalSalary >= 35000 ? 1.03 : (offerYears >= 3 ? 1.06 : 1.05))
        : (age >= 35
          ? (finalSalary >= 40000 ? 1.06 : (offerYears >= 3 ? 1.10 : 1.08))
          : (offerYears >= 5 ? 1.65 : (offerYears === 4 ? 1.45 : (offerYears === 3 ? 1.35 : 1.25)))));
    const marketBuyoutTarget = (age <= 34 && marketValue > finalSalary)
      ? Math.round((marketValue * (offerYears >= 5 ? 1.25 : (offerYears === 4 ? 1.18 : 1.10))) / 100) * 100
      : 0;
    const rawMultiSal = Math.max(
      Math.round((finalSalary * multiPremiumMult) / 100) * 100,
      marketBuyoutTarget
    );
    const multiFinanceCap = Math.round((finance.maxCap * (age >= 35 ? 1.20 : 1.45)) / 100) * 100;
    const multiLeagueCap = Math.round((leagueMaxCap * (age >= 35 ? 1.15 : 1.35)) / 100) * 100;
    const kboMultiPrevCap = (isKBO && !isKboForeign && prevSalary > 0)
      ? Math.round((prevSalary * 5.2) / 100) * 100
      : multiLeagueCap;
    const effectiveMultiCap = Math.min(multiFinanceCap, multiLeagueCap, kboMultiPrevCap);
    const cappedMultiSal = Math.min(effectiveMultiCap, rawMultiSal);
    const minMultiBump = age >= 37
      ? 0
      : (age >= 35
        ? Math.max(500, Math.round((finalSalary * 0.04) / 100) * 100)
        : Math.max(1500, Math.round((finalSalary * 0.20) / 100) * 100));
    const minMultiFloor = Math.min(effectiveMultiCap, finalSalary + minMultiBump);
    multiYearOffer = {
      years: offerYears,
      annualSalary: Math.max(finalSalary, minMultiFloor, cappedMultiSal),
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
  const hasMlbExp = Boolean((playerObj.career1?.g || 0) >= 1 || (playerObj.mlbServiceDays || 0) >= 1);
  if (playerObj.mlbHasReached40Man || ((cType === "MINOR_INVITE" || cType === "SPLIT_CONTRACT") && mLvl === "3A" && ((playerObj.age || 25) >= 26 || hasMlbExp || playerObj.npbLastTeamKey || playerObj.hasPlayedNPB || playerObj.hasPlayedKBO || playerObj.hasPlayedCPBL))) {
    return base;
  }
  const c2 = playerObj.current2 || {};
  const isP = Boolean(playerObj.isPitcher);
  let perfBonus = 0;
  if (isP) {
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if ((c2.ipOuts || 0) >= 60 && !isNaN(era2)) {
      if (era2 <= 2.90) perfBonus = mLvl === "3A" ? 120 : (mLvl === "2A" ? 80 : (mLvl === "DSL" ? 30 : 50));
      else if (era2 <= 3.60) perfBonus = mLvl === "3A" ? 60 : (mLvl === "DSL" ? 15 : 40);
    }
  } else {
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    if ((c2.ab || 0) >= 80) {
      if (ops2 >= 0.830) perfBonus = mLvl === "3A" ? 120 : (mLvl === "2A" ? 80 : (mLvl === "DSL" ? 30 : 50));
      else if (ops2 >= 0.750) perfBonus = mLvl === "3A" ? 60 : (mLvl === "DSL" ? 15 : 40);
    }
  }
  const cap = mLvl === "DSL" ? 150 : (mLvl === "R" ? 360 : (mLvl === "1A" ? 460 : (mLvl === "2A" ? 560 : 680)));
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
  // 年次変動する上位22%境界（2.126〜2.138年＝470〜482日）〜3.000年未満 かつ 前年86日以上
  const calYr = Number(p.calendarYear) || 2026;
  const cutoffDays = 470 + (((calYr * 7 + 3) % 13 + 13) % 13);
  return days >= cutoffDays && days < 516 && lastDays >= 86;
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
  if ((playerObj.contractYearsLeft || 0) > 0 && playerObj.isMultiYearContract) {
    const curAnn = playerObj.contractAnnualSalary || playerObj.salary || 12000;
    const defAnn = Math.max(0, Number(playerObj.mlbDeferredAnnualAmount) || 0);
    const defNote = defAnn > 0 ? ` / 🏦後払い年${formatMoney(defAnn)}円` : "";
    const coNote = playerObj.hasMlbClubOption ? ` / 📋球団OP付(${formatMoney(playerObj.mlbClubOptionSalary || 0)}円)` : "";
    return {
      newSalary: curAnn,
      isMinorSalary: false,
      statusLabel: `MLB複数年契約中（残${playerObj.contractYearsLeft}年${defNote}${coNote}）`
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
    const isRelieverArb = isP && (playerObj.pitcherRole || "SP") !== "SP";
    const arbWarUnit = isRelieverArb ? 95000 : 110000;
    const relieverCountBonus = isRelieverArb ? ((s1.sv || 0) * 3500 + (s1.hld || 0) * 1200) : 0;
    const hasRegArbWorkload = isP ? (!isRelieverArb && (s1.ipOuts || 0) >= 420) : ((s1.g || 0) >= 120);
    const regWorkloadBonus = hasRegArbWorkload ? 30000 : 0;
    const marketVal = Math.max(15000, Math.round(Math.max(0.2, wWAR) * arbWarUnit) + relieverCountBonus + regWorkloadBonus);
    const arbRatio = isSuper2
      ? (arbStep === 1 ? 0.15 : (arbStep === 2 ? 0.30 : (arbStep === 3 ? 0.50 : 0.72)))
      : (arbStep === 1 ? 0.22 : (arbStep === 2 ? 0.42 : 0.68));
    const arbStepCap = isSuper2
      ? (arbStep === 1 ? 130000 : (arbStep === 2 ? 220000 : (arbStep === 3 ? 350000 : 500000)))
      : (arbStep === 1 ? 180000 : (arbStep === 2 ? 310000 : 500000));
    const hasArbPlayingFloor = isP
      ? ((s1.g || 0) >= 20 || (s1.ipOuts || 0) >= 90)
      : ((s1.g || 0) >= 50);
    const arbStepFloor = hasArbPlayingFloor
      ? (isSuper2
        ? (arbStep === 1 ? 15000 : (arbStep === 2 ? 24000 : (arbStep === 3 ? 34000 : 42000)))
        : (arbStep === 1 ? 18000 : (arbStep === 2 ? 28000 : 40000)))
      : 12000;
    const cutFloor20 = Math.max(12000, Math.round(prevBase * 0.80));
    const curSeasonWarArb = getSeasonTotalWAR(playerObj, playerObj.calendarYear, "MLB", s1);
    const ratchetMult = curSeasonWarArb >= 3.5 ? 1.12 : (curSeasonWarArb >= 2.0 ? 1.08 : (curSeasonWarArb >= 1.5 ? 1.05 : 0));
    const ratchetFloor = (arbStep >= 2 && ratchetMult > 0)
      ? Math.round((prevBase * ratchetMult) / 500) * 500
      : 0;
    const rawTargetArb = Math.round((marketVal * arbRatio) / 500) * 500;
    const nextArbSal = Math.min(arbStepCap, Math.max(12000, arbStepFloor, cutFloor20, ratchetFloor, rawTargetArb));
    const arbNote = wWAR >= 4.5
      ? "主力・タイトル級大昇給"
      : (wWAR >= 2.5
        ? "主力定着・昇給"
        : (ratchetFloor > 0 && nextArbSal === Math.min(arbStepCap, ratchetFloor) && rawTargetArb < ratchetFloor
          ? "前年実績ラチェット昇給"
          : (nextArbSal <= cutFloor20 && rawTargetArb < prevBase ? "20%減額下限適用" : "堅実査定")));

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

function evaluatePendingIncentiveStatus(playerObj = player, stats1 = null, titles = []) {
  if (!playerObj || playerObj.leagueMode !== "NPB" || !playerObj.pendingIncentiveBonus) return null;
  const inc = playerObj.pendingIncentiveBonus;
  const c = stats1 || playerObj.current1 || {};
  const seasonTitles = Array.isArray(titles) ? titles : [];
  let achieved = seasonTitles.length > 0;
  if (!achieved) {
    if (playerObj.isPitcher) {
      achieved = (c.ipOuts || 0) >= 429 || (c.g || 0) >= 50;
    } else {
      const paInc = (c.ab || 0) + (c.bb || 0) + (c.hbp || 0) + (c.sf || 0);
      const opsInc = parseFloat(calcRates(c).ops) || 0;
      achieved = paInc >= 443 || (paInc >= 300 && opsInc >= 0.800);
    }
  }
  return {
    achieved,
    bonusAmount: inc.bonusAmount || 0,
    originalOfferSalary: inc.originalOfferSalary || playerObj.salary || 0,
    targetLabel: inc.targetLabel || ""
  };
}

function previewNextSeasonSalary(titles, teamRank = 4) {
  const curSal = player.salary || 0;
  const isMLB = player.leagueMode === "MLB";
  const incentivePreview = evaluatePendingIncentiveStatus(player, player.current1, titles);

  if (player.contractYearsLeft > 1) {
    const nextSal = player.contractAnnualSalary || curSal;
    const diff = nextSal - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    return { curSal, newSal: nextSal, diff, pct, note: `複数年契約中（残り${player.contractYearsLeft - 1}年）`, incentivePreview };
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
      return { curSal, newSal: null, diff: 0, pct: null, note: `契約見直し査定中（${isMinorFaDue ? "7年ルール・マイナーFA" : "リリース・昇格査定"}の可能性あり）`, incentivePreview: null };
    }
    const minSal = calculateMlbMinorNextSalary(player);
    const diff = minSal - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    return { curSal, newSal: minSal, diff, pct, note: `MLBマイナー(${mLvl})契約継続（昇格時 1億2,000万円〜）`, incentivePreview: null };
  }

  if (isMLB && (player.mlbUnder25Rule || player.mlbDraftRound != null || !player.mlbIsVeteranFA) && (player.mlbServiceDays || getMlbServiceYears(player) * 172) < 1032) {
    const arbRes = calculateMLBContractUpdate(player, player.current1);
    if (arbRes) {
      const diff = arbRes.newSalary - curSal;
      const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
      return { curSal, newSal: arbRes.newSalary, diff, pct, note: arbRes.statusLabel, incentivePreview: null };
    }
  }

  if (!isMLB && player.isIkusei) {
    return { curSal, newSal: null, diff: 0, pct: null, note: "育成選手契約更改（支配下昇格・再契約を査定中）", incentivePreview: null };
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
        return { curSal, newSal: null, diff: 0, pct: null, note: "契約見直し査定中（保留権放棄・自由契約の可能性あり）", incentivePreview };
      }
    }
    if ((player.proYear || 1) >= 2 && player.contractYearsLeft <= 1 && !player.hasDomesticFA && isLowUsageRisk && avgP < 54) {
      return { curSal, newSal: null, diff: 0, pct: null, note: "契約見直し査定中（育成降格・戦力外の可能性あり）", incentivePreview };
    }
    const isFinalMultiYearPreview = Boolean(player.isMultiYearContract && player.contractYearsLeft === 1);
    const renewal = calculateNPBContractRenewal(player, player.current1, titles, { justExpiredMultiYear: isFinalMultiYearPreview });
    const diff = renewal.newSalary - curSal;
    const pct = curSal > 0 ? ((diff / curSal) * 100).toFixed(1) : "0.0";
    const note = renewal.exceedsReductionLimit
      ? "減額制限超え提示（自由契約選択可）"
      : (renewal.multiYearOffer ? "単年査定（複数年オファーの可能性あり）" : "単年契約査定");
    return { curSal, newSal: renewal.newSalary, diff, pct, note, incentivePreview };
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
function buildSalaryEvalBreakdown(playerObj, stats1, titles, salaryDiff, options = {}) {
  const chips = [];
  const reasons = [];
  const s = stats1 || {};
  const isP = Boolean(playerObj.isPitcher);
  const isMLB = playerObj.leagueMode === "MLB";

  if (options && options.incentiveResult) {
    const incRes = options.incentiveResult;
    if (incRes.achieved && incRes.bonusAmount > 0) {
      chips.push({ label: `🎯 出来高達成 +${formatMoney(incRes.bonusAmount)}円`, tone: "special" });
    } else {
      chips.push({ label: "🎯 前年出来高未達", tone: "neutral" });
    }
  }

  if (Array.isArray(titles) && titles.length > 0) {
    const tLabel = `${titles[0].name}${titles.length > 1 ? `ほか${titles.length}冠` : ""}獲得`;
    reasons.push(tLabel);
    chips.push({ label: `👑 ${tLabel}`, tone: "special" });
  }

  if (isP) {
    const ip = (s.ipOuts || 0) / 3;
    const era = parseFloat(calcPitcherRates(s).era);
    const regIP = isMLB ? 162 : (playerObj.leagueMode === "KBO" ? 144 : (playerObj.leagueMode === "CPBL" ? 120 : 143));
    if (ip >= regIP) {
      reasons.push("規定投球回到達");
      chips.push({ label: "規定投球回到達", tone: "up" });
    }
    if (!isNaN(era) && era <= 2.50 && (ip >= 40 || (s.g || 0) >= 35)) {
      reasons.push(`抜群の安定感（防御率${era.toFixed(2)}）`);
      chips.push({ label: `防御率 ${era.toFixed(2)}`, tone: "up" });
    }
    if ((s.sv || 0) >= 20) {
      reasons.push(`守護神として${s.sv}セーブ`);
      chips.push({ label: `${s.sv}セーブ`, tone: "up" });
    } else if ((s.hld || 0) >= 20) {
      reasons.push(`勝利の方程式で${s.hld}ホールド`);
      chips.push({ label: `${s.hld}ホールド`, tone: "up" });
    }
    if ((s.w || 0) >= 12) {
      reasons.push(`${s.w}勝の白星貢献`);
      chips.push({ label: `${s.w}勝`, tone: "up" });
    }
    if (salaryDiff < 0 && ip < 60 && (s.g || 0) < 25) {
      const lowTxt = (s.g || 0) === 0 ? "1軍登板なし" : ((playerObj.proYear || 1) >= 2 ? "1軍登板数の減少" : "1軍登板機会の少なさ");
      reasons.push(lowTxt);
      chips.push({ label: lowTxt, tone: "down" });
    } else if (salaryDiff < 0 && !isNaN(era) && era >= 4.20 && (ip >= 25 || (s.g || 0) >= 20)) {
      chips.push({ label: `防御率悪化 (${era.toFixed(2)})`, tone: "down" });
    }
  } else {
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const ops = parseFloat(calcRates(s).ops) || 0;
    const regPA = isMLB ? 502 : (playerObj.leagueMode === "KBO" ? 446 : (playerObj.leagueMode === "CPBL" ? 372 : 443));
    if (pa >= regPA) {
      reasons.push("規定打席到達");
      chips.push({ label: "規定打席到達", tone: "up" });
    }
    if (pa >= 200 && ops >= 0.800) {
      reasons.push(`高い打撃生産性（OPS ${ops.toFixed(3)}）`);
      chips.push({ label: `OPS ${ops.toFixed(3)}`, tone: "up" });
    }
    if ((s.hr || 0) >= 20) {
      reasons.push(`${s.hr}本塁打の長打力`);
      chips.push({ label: `${s.hr}本塁打`, tone: "up" });
    }
    if ((s.uzr || 0) >= 5.0 || ((playerObj.stats?.defense || 0) >= 75 && (s.g || 0) >= 90)) {
      reasons.push("高い守備貢献");
      chips.push({ label: "高い守備貢献", tone: "up" });
    }
    if (salaryDiff < 0 && pa < 200) {
      const lowTxt = (s.g || 0) === 0 ? "1軍出場なし" : ((playerObj.proYear || 1) >= 2 ? "出場機会・打席数の減少" : "1軍出場機会の少なさ");
      reasons.push(lowTxt);
      chips.push({ label: lowTxt, tone: "down" });
    } else if (salaryDiff < 0 && ops < 0.620) {
      reasons.push("打撃成績の低迷");
      chips.push({ label: `打撃低迷 (OPS ${ops.toFixed(3)})`, tone: "down" });
    }
  }

  if (salaryDiff < 0 && (playerObj.seasonInjuryGames || 0) >= 25) {
    chips.push({ label: `負傷離脱 ${playerObj.seasonInjuryGames}試合`, tone: "down" });
  }

  if (salaryDiff < 0) {
    if (reasons.length === 0) {
      reasons.push("成績・年俸バランスの見直し");
    } else {
      reasons.unshift("年俸水準・球団財政とのバランス見直し");
    }
    chips.push({ label: "年俸・球団財政バランス見直し", tone: "down" });
  } else if (reasons.length === 0) {
    if (salaryDiff > 0) {
      reasons.push("1軍での着実な貢献と将来性");
      chips.push({ label: "1軍での着実な貢献・将来性", tone: "up" });
    } else {
      reasons.push("年俸に見合う安定した働き");
      chips.push({ label: "年俸に見合う安定した働き", tone: "neutral" });
    }
  }
  return {
    summaryText: reasons.slice(0, 3).join("・"),
    chips: chips.slice(0, 5)
  };
}

function buildSalaryEvalReason(playerObj, stats1, titles, salaryDiff) {
  return buildSalaryEvalBreakdown(playerObj, stats1, titles, salaryDiff).summaryText;
}

function buildRecentWarTrendItems(playerObj = player, currentStats1 = null, maxYears = 3) {
  if (!playerObj || typeof getSeasonTotalWAR !== "function") return [];
  const hist = Array.isArray(playerObj.history) ? playerObj.history : [];
  const curYr = playerObj.calendarYear || null;
  const yearSet = new Set();
  hist.forEach(h => {
    if (!h || !h.year) return;
    const tn = String(h.teamName || "");
    if (tn.includes("尚武") || tn.includes("兵役") || tn.includes("現役兵")) return;
    if (typeof WAR_LEAGUE_CONSTANTS !== "undefined" && h.leagueMode && !WAR_LEAGUE_CONSTANTS[h.leagueMode]) return;
    yearSet.add(h.year);
  });
  if (curYr && (!playerObj.leagueMode || typeof WAR_LEAGUE_CONSTANTS === "undefined" || WAR_LEAGUE_CONSTANTS[playerObj.leagueMode])) {
    yearSet.add(curYr);
  }
  const sortedDesc = Array.from(yearSet).sort((a, b) => b - a).slice(0, maxYears);
  return sortedDesc.reverse().map(yr => ({
    year: yr,
    isCurrent: yr === curYr,
    war: getSeasonTotalWAR(playerObj, yr, null, yr === curYr ? currentStats1 : null)
  }));
}

function buildContractNegotiationHtml({
  curSal,
  newSal,
  diffLabel,
  marketValue = null,
  weightedWar = null,
  warTrendItems = [],
  evalChips = [],
  extraNotes = []
}) {
  const diffColor = newSal > curSal ? "#15803d" : (newSal < curSal ? "#b91c1c" : "#475569");
  let html = `<div class="salary-modal-card">`;
  html += `<div style="font-size:13.5px; line-height:1.6;">現行：<b>${formatMoney(curSal)}円</b> ➔ 提示：<b style="color:#1e3a8a; font-size:15px;">${formatMoney(newSal)}円</b>（<span style="color:${diffColor}; font-weight:700;">${diffLabel}</span>）`;
  if (typeof curSal === "number" && curSal > 0 && typeof newSal === "number") {
    const pctRaw = ((newSal - curSal) / curSal) * 100;
    const pctRounded = pctRaw > 0 ? Math.max(1, Math.round(pctRaw)) : (pctRaw < 0 ? Math.min(-1, Math.round(pctRaw)) : 0);
    const pctLabel = pctRounded > 0
      ? `+${pctRounded}%アップ`
      : (pctRounded < 0 ? `${pctRounded}%ダウン` : "現状維持（±0%）");
    html += `<br><span style="font-size:12px; color:#64748b;">前年比：<b style="color:${diffColor};">${pctLabel}</b></span>`;
  }
  html += `</div>`;

  if (Array.isArray(warTrendItems) && warTrendItems.length > 0) {
    const wTag = typeof weightedWar === "number" ? ` <span style="color:#475569; font-weight:600;">（加重WAR ${weightedWar.toFixed(1)}）</span>` : "";
    const pills = warTrendItems.map(it => {
      const sign = it.war > 0 ? "+" : "";
      return `<span class="salary-war-pill${it.isCurrent ? " is-current" : ""}">${it.isCurrent ? `今季(${it.year})` : `${it.year}年`}: <b>${sign}${it.war.toFixed(1)}</b></span>`;
    }).join(`<span style="color:#94a3b8; font-size:11px;">→</span>`);
    html += `<div class="salary-war-trend-box"><div style="font-weight:700; color:#1e3a8a;">📊 直近WAR推移${wTag}</div><div class="salary-war-trend-list">${pills}</div></div>`;
  }

  if (Array.isArray(evalChips) && evalChips.length > 0) {
    const chipHtml = evalChips.map(ch => {
      const cls = ch.tone === "up" ? "is-up" : (ch.tone === "down" ? "is-down" : (ch.tone === "special" ? "is-special" : ""));
      return `<span class="salary-eval-chip ${cls}">${ch.label}</span>`;
    }).join("");
    html += `<div><div style="font-size:11.5px; font-weight:700; color:#475569; margin-bottom:4px;">📋 主な査定要因（貢献・減額要素）</div><div class="salary-eval-chips">${chipHtml}</div></div>`;
  }

  extraNotes.filter(Boolean).forEach(n => {
    html += `<div style="font-size:12px; color:#b45309; background:#fffbeb; border:1px solid #fde68a; border-radius:6px; padding:5px 8px; font-weight:700;">${n}</div>`;
  });

  html += `</div>`;
  return html;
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
        if (Math.random() < 0.18) {
          const clubOffer = Math.max(12000, Math.round((newSalary * 0.88) / 500) * 500);
          const playerAsk = Math.round((newSalary * 1.15) / 500) * 500;
          const midpointSal = Math.max(clubOffer, Math.round(((clubOffer + playerAsk) * 0.49) / 500) * 500);
          const arbTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { marketTier: "MID" };
          const isFileAndTrialClub = arbTmProf.marketTier === "SMALL" ? (Math.random() < 0.55) : (Math.random() < 0.25);
          if (playerAsk > clubOffer) {
            const w0H = getSeasonTotalWAR(player, player.calendarYear, "MLB", c);
            const w1H = getSeasonTotalWAR(player, (player.calendarYear || 2026) - 1, "MLB");
            const tBonusH = Array.isArray(titles) && titles.length > 0 ? 0.08 : 0;
            const injPenH = (player.seasonInjuryGames || 0) >= 30 ? 0.12 : 0;
            const winProbH = Math.max(0.15, Math.min(0.85, 0.50 + (w0H - w1H) * 0.05 + tBonusH - injPenH));
            const arbWarTrend = buildRecentWarTrendItems(player, c, 3);
            const arbModalHtml = buildContractNegotiationHtml({
              curSal,
              newSal: newSalary,
              diffLabel: `基準額（調停${arbRes.arbStep}回目）`,
              marketValue: arbRes.marketVal || null,
              weightedWar: arbRes.wWAR || 0,
              warTrendItems: arbWarTrend,
              evalChips: [
                { label: `市場価値の${Math.round((arbRes.arbRatio || 0.3) * 100)}%査定`, tone: "neutral" },
                ...(isFileAndTrialClub ? [{ label: "File-and-Trial球団（歩み寄り不可）", tone: "down" }] : [{ label: "中間値歩み寄り可", tone: "up" }]),
                ...(tBonusH > 0 ? [{ label: "タイトル獲得評価+", tone: "special" }] : []),
                ...(injPenH > 0 ? [{ label: `離脱${player.seasonInjuryGames}試合`, tone: "down" }] : [])
              ],
              extraNotes: [
                `球団提示額：${formatMoney(clubOffer)}円 ／ 選手希望額：${formatMoney(playerAsk)}円${!isFileAndTrialClub ? ` ／ 歩み寄り中間案：${formatMoney(midpointSal)}円` : ""}`,
                "※公聴会（完全二者択一）に持ち込むと第三者パネルが一方のみを裁定し、球団との関係悪化（監督信頼-3）が生じます。"
              ]
            });
            const arbChoices = [];
            if (!isFileAndTrialClub && midpointSal > clubOffer) {
              arbChoices.push({ label: `🤝 中間案（${formatMoney(midpointSal)}円）で歩み寄り合意し公聴会を回避する`, value: "midpoint" });
            } else {
              arbChoices.push({ label: `🤝 球団提示額（${formatMoney(clubOffer)}円）で公聴会を回避し合意する`, value: "settle" });
            }
            arbChoices.push({ label: `⚖️ 調停公聴会で勝負（勝: ${formatMoney(playerAsk)} / 負: ${formatMoney(clubOffer)}・信頼-3）`, value: "hearing" });
            const arbChoice = await triggerEvent({
              title: "⚖️ 【MLB】年俸調停公聴会（Arbitration Hearing）",
              policyKey: "contract_multi_year",
              forceShow: true,
              text: `📊 年俸調停（${arbRes.arbStep}回目・加重WAR ${(arbRes.wWAR || 0).toFixed(1)}）：市場価値換算${formatMoney(arbRes.marketVal || 0)}円 × ${Math.round((arbRes.arbRatio || 0.3) * 100)}% ➔ 基準額${formatMoney(newSalary)}円\n\n・球団提示額：${formatMoney(clubOffer)}円\n・選手希望額：${formatMoney(playerAsk)}円${!isFileAndTrialClub ? `\n・歩み寄り中間案：${formatMoney(midpointSal)}円` : "\n（※File-and-Trial方針の球団のため中間値交渉なし）"}\n\n※公聴会（完全二者択一）に持ち込むと第三者パネルが一方のみを裁定し、球団との関係悪化（信頼-3）が生じます。`,
              html: arbModalHtml,
              choices: arbChoices
            });
            if (arbChoice === "hearing") {
              const wonHearing = Math.random() < winProbH;
              newSalary = wonHearing ? playerAsk : clubOffer;
              player.managerTrust = Math.max(10, (player.managerTrust || 50) - 3);
              hearingNote = wonHearing
                ? ` ⚖️【調停公聴会 勝利！】希望額 ${formatMoney(playerAsk)}円が認められました！（球団関係やや悪化：信頼-3）`
                : ` ⚖️【調停公聴会 敗戦】球団提示額 ${formatMoney(clubOffer)}円で裁定されました。（球団関係やや悪化：信頼-3）`;
              await showAlertModal(
                "⚖️ 年俸調停（公聴会）結果",
                `${wonHearing ? "🎉 選手側の提示額が認められました！（勝訴）" : "📉 球団側の提示額で裁定されました。（敗訴）"}\n\n・選手側提示額：${formatMoney(playerAsk)}円\n・球団側提示額：${formatMoney(clubOffer)}円\n・勝敗：${wonHearing ? "勝利（選手主張採用）" : "敗戦（球団提示採用）"}\n・確定年俸：${formatMoney(newSalary)}円\n（※公聴会での査定応酬により球団・首脳陣との関係がわずかに悪化：信頼-3）`,
                "結果を確認して進む",
                { policyKey: "contract_multi_year", forceShow: true }
              );
            } else if (arbChoice === "midpoint") {
              newSalary = midpointSal;
              hearingNote = ` 🤝【調停回避・中間案合意】${formatMoney(midpointSal)}円で円満合意。`;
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
    let incentiveResult = null;
    if (player.leagueMode === "NPB" && player.pendingIncentiveBonus) {
      incentiveResult = evaluatePendingIncentiveStatus(player, c, titles);
      player.pendingIncentiveBonus = null;
      if (incentiveResult && incentiveResult.achieved && incentiveResult.bonusAmount > 0) {
        player.salary = Math.max(player.salary, incentiveResult.originalOfferSalary || player.salary);
        player.funds = getFunds() + incentiveResult.bonusAmount;
        player.totalSalary += incentiveResult.bonusAmount;
        expiredPrefix += `<span style="color: #b45309; font-weight: bold;">🎯【出来高達成 +${formatMoney(incentiveResult.bonusAmount)}円】</span> `;
        recordCareerHighlight(`🎯 出来高契約の目標を達成し、ボーナス ${formatMoney(incentiveResult.bonusAmount)}円 を獲得！`);
      } else {
        expiredPrefix += `<span style="color: #64748b;">（出来高未達）</span> `;
      }
    }

    const renewal = calculateNPBContractRenewal(player, c, titles, { justExpiredMultiYear });
    const warTrendItems = buildRecentWarTrendItems(player, c, 3);
    const warEvalLine = (typeof renewal.seasonWar === "number")
      ? `📊 査定評価：今季WAR ${renewal.seasonWar.toFixed(1)}（加重WAR ${(renewal.weightedWar ?? renewal.seasonWar).toFixed(1)}）`
      : "";
    const warEvalTag = warEvalLine ? ` <span style="color:#475569; font-size:12px;">${warEvalLine}</span>` : "";
    if (renewal.exceedsReductionLimit) {
      const limitPct = curSal > 10000 ? 40 : 25;
      const actualCutPct = curSal > 0 ? Math.round(((curSal - renewal.newSalary) / curSal) * 100) : limitPct;
      const cutBreakdown = buildSalaryEvalBreakdown(player, c, titles, renewal.newSalary - curSal, { incentiveResult });
      const cutModalHtml = buildContractNegotiationHtml({
        curSal,
        newSal: renewal.newSalary,
        diffLabel: `-${actualCutPct}%`,
        marketValue: renewal.marketValue,
        weightedWar: renewal.weightedWar ?? renewal.seasonWar,
        warTrendItems,
        evalChips: cutBreakdown.chips,
        extraNotes: [`⚠️ 野球協約の減額制限（1億円超40%／1億円以下25%）を超える提示のため、拒否して自由契約（保留者名簿外）を選択できます。`]
      });
      const cutDecision = await triggerEvent({
        title: `📉 減額制限（${limitPct}%）超えの大幅ダウン提示`,
        policyKey: "contract_holdout",
        forceShow: true,
        text: `【現行】${formatMoney(curSal)}円 ➔ 【提示】${formatMoney(renewal.newSalary)}円（-${actualCutPct}%）${warEvalLine ? `\n${warEvalLine}` : ""}\n\n⚠️ 野球協約の減額制限（1億円超40%／1億円以下25%）を超える提示のため、拒否して自由契約（保留者名簿外）を選択できます。`,
        html: cutModalHtml,
        choices: [
          { label: `🙇 減額提示を受け入れて現球団に残留する（年俸${formatMoney(renewal.newSalary)}円）`, value: "stay" },
          { label: "🚪 減額制限超過を理由に自由契約を選び、他球団・海外のオファーを探す", value: "free_agent" }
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
            `📌 アジア枠のまま契約する（${formatMoney(newSalary)}円）`,
            { policyKey: "contract_multi_year", forceShow: true }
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
        singleBtnLabel,
        { policyKey: "contract_multi_year", forceShow: true }
      );
      if (acceptMulti) {
        newSalary = mo.annualSalary;
        player.contractYearsLeft = mo.years;
        player.contractAnnualSalary = mo.annualSalary;
        player.isMultiYearContract = mo.years >= 2;
        if (isMLB) player.mlbContractElapsedYears = 0;
        logEventStr = `<span style="color: #805ad5; font-weight: bold;">🎉 【大型契約】 ${mo.years}年 総額${formatMoney(mo.annualSalary * mo.years)}円 の複数年契約を締結！</span>`;
      } else {
        const faBetTxt = isNearFA ? "来オフのFA市場を見据えて単年勝負を選択！" : `複数年オファーを固辞し、単年契約（年俸${formatMoney(newSalary)}円）を選択！`;
        logEventStr = `<span style="color: #2b6cb0; font-weight: bold;">🔥 【単年勝負】 ${faBetTxt}</span>`;
      }
    }

    let salaryDiff = newSalary - curSal;
    const evalBreakdown = buildSalaryEvalBreakdown(player, c, titles, salaryDiff, { incentiveResult });
    const evalReasonText = evalBreakdown.summaryText;
    const didSignMulti = player.isMultiYearContract && player.contractYearsLeft >= 2;
    const canOfferHoldout = !didSignMulti && (curSal >= 1000 || newSalary >= 1000);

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
      const _hasOfficialTitleBanner = titles.some(t => typeof isOfficialSeasonTitleName === "function"
        ? isOfficialSeasonTitleName(t)
        : (t && t.name && !String(t.name).startsWith("月間MVP")));
      const _titleBannerLabel = _hasOfficialTitleBanner ? "👑 【タイトル特別査定】" : "⭐ 【月間MVP査定】";
      const titleBonusBanner = titles.length > 0
        ? `\n${_titleBannerLabel} ${titles.map(t => t.name).join("・")} の実績が評価に反映！`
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

      const extraContractNotes = [];
      if (titles.length > 0) {
        extraContractNotes.push(`${_titleBannerLabel} ${titles.map(t => t.name).join("・")} の実績が評価に反映！`);
      }
      if (milestonePreview) {
        extraContractNotes.push(`🎉 【大台突破！】 初の年俸 ${milestonePreview.label} プレーヤー到達の提示です！`);
      }
      const contractModalHtml = buildContractNegotiationHtml({
        curSal,
        newSal: newSalary,
        diffLabel,
        marketValue: renewal.marketValue,
        weightedWar: renewal.weightedWar ?? renewal.seasonWar,
        warTrendItems,
        evalChips: evalBreakdown.chips,
        extraNotes: extraContractNotes
      });

      const holdoutChoice = await triggerEvent({
        title: milestonePreview ? `🎉 契約更改（${milestonePreview.label}突破提示）` : "💼 契約更改",
        policyKey: "contract_renewal",
        forceShow: true,
        text: `現行：${formatMoney(curSal)}円 ➔ 提示：${formatMoney(newSalary)}円（${diffLabel}）\n査定：${evalReasonText}${warEvalLine ? `\n${warEvalLine}` : ""}${titleBonusBanner}${milestoneBanner}`,
        html: contractModalHtml,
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
          targetLabel: player.isPitcher ? "規定投球回 / 50登板 / タイトル" : "規定打席(443) / 300打席以上＆OPS.800 / タイトル"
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
            "サインする",
            { policyKey: "contract_holdout", forceShow: true }
          );
          logEventStr = `<span style="color: #2f855a; font-weight: bold;">🔥 【保留交渉成功】 ${formatMoney(newSalary)}円（${salaryDiff >= 0 ? `▲ ${formatMoney(salaryDiff)}` : `▼ ${formatMoney(Math.abs(salaryDiff))}`} / 査定: ${evalReasonText}）</span>`;
        } else {
          const secondHoldChoice = await triggerEvent({
            title: "💬 1回目の保留交渉は平行線",
            policyKey: "contract_holdout",
            forceShow: true,
            text: `球団側の査定は固く、1回目の保留交渉では上乗せが認められませんでした。\n\n・提示年俸：${formatMoney(newSalary)}円（現行：${formatMoney(curSal)}円 / 前年比：${curSal > 0 ? (newSalary > curSal ? `+${Math.max(1, Math.round(((newSalary - curSal) / curSal) * 100))}%アップ` : (newSalary < curSal ? `${Math.min(-1, Math.round(((newSalary - curSal) / curSal) * 100))}%ダウン` : "現状維持（±0%）")) : "―"}）\n\n提示額で折れてサインするか、さらに納得せず再保留して年をまたぐ【越年交渉（自費キャンプ覚悟）】へ突入するかを選択してください。`,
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
                "サインしてキャンプへ",
                { policyKey: "contract_holdout", forceShow: true }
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
                "苦渋のサインをする",
                { policyKey: "contract_holdout", forceShow: true }
              );
              recordCareerHighlight(`⛺ 契約更改が越年決裂し1月末の自費キャンプ突入、${settledDescOY}で合意。`);
              logEventStr = `<span style="color: #c53030; font-weight: bold;">⛺ 【越年決裂・1月末自費キャンプ】 ${formatMoney(newSalary)}円（監督信頼-8・ファン支持-6 / 査定: ${evalReasonText}）</span>`;
            }
          } else {
            player.managerTrust = Math.max(15, (player.managerTrust || 50) - 3);
            await showAlertModal(
              "💬 提示額で折れてサイン",
              `再保留には踏み切らず、当初の提示額 ${formatMoney(newSalary)}円 で更改しました（監督信頼 -3）。`,
              "サインする",
              { policyKey: "contract_holdout", forceShow: true }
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
    player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, curSal, newSalary);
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
      
      const _eraCultNeg = (!isMLB && typeof getEraCultureAndContractRules === "function")
        ? getEraCultureAndContractRules(player)
        : null;
      const _eraMultiMult = _eraCultNeg ? _eraCultNeg.multiYearProbMult : 1.0;
      const multiYearProb = (player.fanSupport >= 75 ? 0.45 : 0.30) * _eraMultiMult;
      const multiYearThresh = isMLB ? 60000 : 25000;
      const hasMajorInjuryRiskNeg = Boolean(player.hadMajorInjuryForComeback || player._offseasonSurgeryApplied || player.hasSevereInjurySequela);
      if (evaluation >= multiYearThresh && player.age >= 25 && player.age <= 38 && !player.hasSevereInjurySequela && Math.random() < multiYearProb) {
        const perfLevel = titles.length > 0 ? 3 : (evaluation >= multiYearThresh * 1.5 ? 2 : 1);
        const maxOfferYears = isMLB
          ? (evaluation >= 450000 && player.age <= 28 ? 10 : (evaluation >= 300000 && player.age <= 30 ? 8 : 6))
          : 5;
        let years = calcOfferContractYears({
          age: player.age,
          avgAbility,
          perfLevel,
          minYears: 2,
          maxYears: maxOfferYears
        });
        if (hasMajorInjuryRiskNeg) years = Math.min(years, 2);
        const singleAnnual = Math.round(newSalary / 10) * 10;
        const totalCareerTitlesNeg = (player.totalTitles || 0) + (player.mlbTitlesCount || 0) + (player.mlbMvpCount || 0);
        const isDarvishVetLong = isMLB && !hasMajorInjuryRiskNeg
          && player.age >= 34 && player.age <= 36
          && avgAbility >= 66 && evaluation >= 120000
          && (vetPedNeg.isMlbLegendTier || totalCareerTitlesNeg >= 3)
          && Math.random() < 0.25;
        let multiBonusMult = 1.0;
        let mlbStyleNote = "";
        if (isDarvishVetLong) {
          // ダルビッシュ有型（34〜36歳レジェンド限定の長期・AAV平準化契約：贅沢税抑制の代わりに総額保証）
          years = player.age <= 35 ? 6 : 5;
          multiBonusMult = 0.68;
          mlbStyleNote = "\n（※ベテラン長期・AAV平準化型：年俸を抑える代わりに引退期までの総額を保証）";
        } else if (isMLB) {
          // MLB複数年延長は短期ほど高AAV・長期ほどAAV平準化（ブレグマン/タッカー/ビシェット型）
          multiBonusMult = years >= 6 ? 0.96 : (years >= 4 ? 1.02 : (years === 3 ? 1.08 : 1.12));
        } else {
          multiBonusMult = years >= 6 ? 1.65 : (years >= 4 ? 1.50 : (years >= 3 ? 1.35 : 1.25));
        }
        const offeredAnnual = Math.max(isMLB ? 12000 : 1000, Math.round((singleAnnual * multiBonusMult) / 100) * 100);
        const restrictNote = isMLB ? "FA移籍・NPB復帰" : "FA・ポスティング移籍";
        const faStatusText = formatFAStatusForMultiYearOffer();
        const acceptMulti = await showConfirmModal(
          "🎉 複数年契約オファー",
          `【${years}年・年俸${formatMoney(offeredAnnual)}円（総額${formatMoney(offeredAnnual * years)}円）】\n（単年契約の場合：年俸${formatMoney(singleAnnual)}円）${mlbStyleNote}\n\n${faStatusText}\n※契約期間中は${restrictNote}不可`,
          `📝 ${years}年契約を結ぶ`,
          "🔥 単年契約にする",
          { policyKey: "contract_multi_year", forceShow: true }
        );
        if (acceptMulti) {
          player.contractYearsLeft = years;
          player.contractAnnualSalary = offeredAnnual;
          player.isMultiYearContract = years >= 2;
          newSalary = offeredAnnual;
          if (isMLB) player.mlbContractElapsedYears = 0;
          logEventStr = `<span style="color: #805ad5; font-weight: bold;">🎉 【大型契約】 ${years}年 総額${formatMoney(player.contractAnnualSalary * years)}円 の複数年契約を締結！</span>`;
        } else {
          logEventStr = `<span style="color: #2b6cb0; font-weight: bold;">🔥 【単年契約】 複数年オファーを固辞し、単年契約（年俸${formatMoney(singleAnnual)}円）を選択！</span>`;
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
          policyKey: "contract_holdout",
          forceShow: true,
          text: `今季の成績を踏まえ、球団から野球協約の減額制限（${limitPct}%）を超える大幅減俸の査定が示されました。\n\n【現行年俸】 ${formatMoney(curSal)}円\n【減額制限いっぱいの提示】 ${formatMoney(limitSalary)}円（-${limitPct}%）\n【球団の制限超え査定目安】 ${formatMoney(uncappedSalary)}円\n\n減額制限いっぱいの提示で残留するか、提示を拒否して自由契約（他球団移籍・選手会主催 合同トライアウト／球団個別テスト）を選ぶことができます。`,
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

  player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, curSal, newSalary);
  return { old: curSal, new: newSalary, diff: salaryDiff, exceedsReductionLimit: false, choseFreeAgentByCut: false, evaluation, logStr: expiredPrefix + logEventStr };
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
  const rankStayMult = (faRankInfo.faRank === "A" ? 1.12 : (faRankInfo.faRank === "B" ? 1.08 : 1.05)) * stayAgeDecay;
  const _eraStayScale = (player.leagueMode === "NPB" && typeof getHistoricalSalaryScale === "function")
    ? getHistoricalSalaryScale(player.calendarYear, player)
    : 1.0;
  const isRelieverOnly = player.isPitcher && (player.pitcherRole || "SP") !== "SP";
  const stayWarCheck = typeof getSeasonTotalWAR === "function" ? getSeasonTotalWAR(player, player.calendarYear || null, player.leagueMode || "NPB", c) : 0;
  const isStayGenerational = !isRelieverOnly && stayAge <= 29 && (stayWarCheck >= 5.0 || (avgAbility >= 74 && hasRecentTitles && stayWarCheck >= 4.2));
  const faStayCapRaw = isRelieverOnly
    ? Math.min(finance.maxCap || 60000, hasRecentTitles ? 28000 : 23000)
    : Math.min(Math.max(finance.maxCap || 56000, 50000), isStayGenerational ? 62000 : 50000);
  const faStayCap = _eraStayScale !== 1.0 ? Math.max(300, Math.round(faStayCapRaw * _eraStayScale)) : faStayCapRaw;
  const curSalStay = Math.max(Math.round(420 * _eraStayScale), player.salary || Math.round(1000 * _eraStayScale));
  const stayMarketVal = renewal.marketValue || renewal.newSalary;
  const stayMarketBase = isRelieverOnly ? stayMarketVal * 0.85 : stayMarketVal;
  const marketStayTarget = Math.round((stayMarketBase * Math.max(1.00, rankStayMult + 0.04)) / 100) * 100;
  const baseStayTarget = Math.round((renewal.newSalary * Math.max(1.02, rankStayMult)) / 100) * 100;
  const stayJumpCapMult = stayAge >= 38 ? 1.20 : (stayAge >= 35 ? 1.35 : (stayAge >= 33 ? 1.55 : 1.85));
  const stayJumpCap = Math.round((curSalStay * stayJumpCapMult) / 100) * 100;
  const blendedStaySal = Math.round(((baseStayTarget * 0.65 + marketStayTarget * 0.35)) / 100) * 100;
  const isHighSalStay = curSalStay >= Math.round(30000 * _eraStayScale);
  const singleStayCeiling = (isHighSalStay && !isStayGenerational)
    ? renewal.newSalary
    : Math.round((renewal.newSalary * (isHighSalStay ? 1.03 : 1.12)) / 100) * 100;
  const rawSingleStay = Math.min(
    faStayCap,
    singleStayCeiling,
    Math.max(renewal.newSalary, Math.min(stayJumpCap, Math.round((blendedStaySal * 0.92) / 100) * 100))
  );
  const isStayVetDeclining = stayAge >= 35 && stayMarketVal < curSalStay * 0.65 && !hasRecentTitles;
  const singleSal = isStayVetDeclining ? renewal.newSalary : Math.max(renewal.newSalary, rawSingleStay);
  const singleOffer = {
    years: 1,
    annualSalary: singleSal,
    label: `単年 年俸${formatMoney(singleSal)}円`
  };

  let multiOffer = null;
  const age = player.age || 28;
  const pRankStay = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player) : { tier: "B" };
  const hasMajorInjuryRiskStay = Boolean(player.hadMajorInjuryForComeback || player._offseasonSurgeryApplied || player.hasSevereInjurySequela);
  const allowStayMultiAge = age <= 37 || (age === 38 && (hasRecentTitles || avgAbility >= 64) && singleSal >= 20000);
  const stayW0 = typeof getSeasonTotalWAR === "function" ? getSeasonTotalWAR(player, player.calendarYear || null, player.leagueMode || "NPB", c) : 0;
  const isStayVetMultiQualified = age < 35 || ((stayW0 >= 1.2 || hasRecentTitles) && stayMarketVal >= curSalStay * 0.65);
  const _eraStayCult = (player.leagueMode === "NPB" && typeof getEraCultureAndContractRules === "function")
    ? getEraCultureAndContractRules(player)
    : null;
  const _eraMaxStayYrs = (_eraStayCult && typeof _eraStayCult.maxMultiYears === "number") ? _eraStayCult.maxMultiYears : 7;
  if (_eraMaxStayYrs >= 2 && allowStayMultiAge && isStayVetMultiQualified && !player.hasSevereInjurySequela && (singleSal >= Math.round(5000 * _eraStayScale) || avgAbility >= 54 || hasRecentTitles)) {
    const perfLevel = hasRecentTitles ? 3 : (avgAbility >= 62 ? 2 : 1);
    let maxCapYrs = faRankInfo.faRank === "A"
      ? 5
      : (faRankInfo.faRank === "B" ? (age <= 31 && perfLevel >= 2 ? 5 : 4) : (age <= 31 && perfLevel >= 2 ? 4 : 3));
    maxCapYrs = Math.min(maxCapYrs, _eraMaxStayYrs);
    const isStayFranchiseUltra = !isRelieverOnly && !hasMajorInjuryRiskStay
      && age >= 27 && age <= 31
      && pRankStay.tier === "SS"
      && (player.totalTitles || 0) >= 3
      && hasRecentTitles
      && singleSal >= 35000
      && (player.fanSupport || 50) >= 85;
    if (isStayFranchiseUltra) {
      maxCapYrs = (age <= 30 && singleSal >= 40000 && (player.totalTitles || 0) >= 5) ? 7 : 6;
    }
    if (isRelieverOnly) {
      const relMaxStayYrs = (hasRecentTitles && ["SS", "S"].includes(pRankStay.tier) && age <= 33) ? 4 : 3;
      maxCapYrs = Math.min(maxCapYrs, relMaxStayYrs);
    }
    if (hasMajorInjuryRiskStay) {
      maxCapYrs = Math.min(maxCapYrs, 2);
    }
    let mYrs = renewal.multiYearOffer
      ? Math.max(renewal.multiYearOffer.years, Math.min(maxCapYrs, calcOfferContractYears({ age, avgAbility, perfLevel, minYears: 2, maxYears: maxCapYrs })))
      : calcOfferContractYears({ age, avgAbility, perfLevel, minYears: 2, maxYears: maxCapYrs });
    if (isStayFranchiseUltra && mYrs < 6 && Math.random() < 0.45) {
      mYrs = (maxCapYrs >= 7 && Math.random() < 0.45) ? 7 : 6;
    }
    mYrs = Math.min(maxCapYrs, mYrs);
    // 宣言残留の複数年オファーは他球団FAの約70〜90%に収まる現実水準（大山 阪神5年17億+ vs 巨人6年24億超、西・床田 4年12億、岩崎 4年8億）
    const rankBonus = faRankInfo.faRank === "A" ? 0.04 : (faRankInfo.faRank === "B" ? 0.03 : 0.03);
    const rawMultiMult = hasMajorInjuryRiskStay
      ? (age >= 35 ? 1.00 : (1.04 + rankBonus * 0.5))
      : (age >= 37
        ? (1.00 + rankBonus * 0.3)
        : (age >= 35
          ? (1.02 + rankBonus * 0.4)
          : ((mYrs >= 5 ? 1.20 : (mYrs === 4 ? 1.16 : (mYrs === 3 ? 1.12 : 1.08))) + rankBonus)));
    // 高年俸帯（3億以上）では複数年上乗せ倍率を抑制し、FA移籍オファーより高くならないように調整
    const isHighSalMultiStay = singleSal >= Math.round(30000 * _eraStayScale);
    const multiMult = (isHighSalMultiStay && !isStayGenerational)
      ? (age >= 35 ? 1.00 : (1.0 + (rawMultiMult - 1.0) * 0.35))
      : rawMultiMult;
    const faStayMultiCap = Math.max(
      Math.min(singleSal, Math.round((isStayGenerational ? 64000 : 54000) * _eraStayScale)),
      Math.min(Math.round((isStayGenerational ? 68000 : 58000) * _eraStayScale), Math.round((faStayCap * (age >= 35 ? 1.04 : 1.14)) / 100) * 100)
    );
    const stayMarketBuyout = (age <= 34 && !isHighSalMultiStay && (renewal.marketValue || 0) > singleSal)
      ? Math.round(((renewal.marketValue || 0) * (mYrs >= 5 ? 1.16 : 1.12)) / 100) * 100
      : 0;
    const stayMultiBump = (age >= 37 || (isHighSalMultiStay && age >= 33))
      ? 0
      : (isHighSalMultiStay
        ? Math.round((singleSal * 0.02) / 100) * 100
        : (age >= 35
          ? Math.max(500, Math.round((singleSal * 0.03) / 100) * 100)
          : Math.max(1000, Math.round((singleSal * 0.10) / 100) * 100)));
    const minStayMultiFloor = Math.min(faStayMultiCap, singleSal + stayMultiBump);
    const mSal = Math.min(
      faStayMultiCap,
      Math.max(minStayMultiFloor, stayMarketBuyout, Math.round((singleSal * multiMult) / 100) * 100)
    );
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
    policyKey: "contract_multi_year",
    forceShow: true,
    text: "現球団から単年契約・複数年契約の両方が提示されました。\n来季の契約形態を選択してください。\n（※複数年契約中は年俸が保証されますが、期間中のポスティング・FA移籍は不可になります）",
    choices: [
      { label: `🛡️ 複数年契約で残留する（${stayOffer.multiOffer.label}）`, value: stayOffer.multiOffer },
      { label: `✍️ 単年残留（${stayOffer.singleOffer.label}・来季もFA可）`, value: stayOffer.singleOffer }
    ]
  });
  return chosen || stayOffer.singleOffer;
}

function applyNpbStayOffer(stayOffer, logPrefix = "") {
  const curSal = player.salary || 0;
  player.salary = stayOffer.annualSalary;
  player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, curSal, stayOffer.annualSalary || 0);
  player.contractYearsLeft = stayOffer.years >= 2 ? stayOffer.years : 0;
  player.multiYearContractTotalYears = stayOffer.years >= 2 ? stayOffer.years : 0;
  player.contractAnnualSalary = stayOffer.years >= 2 ? stayOffer.annualSalary : 0;
  player.isMultiYearContract = stayOffer.years >= 2;
  if (stayOffer.years >= 2 && typeof recordCareerHighlight === "function") {
    const stayTeamName = typeof getTeamDisplayName === "function" ? getTeamDisplayName(player.teamKey) : (player.teamKey || "現球団");
    recordCareerHighlight(`📝 ${stayTeamName}と${stayOffer.years}年契約（年俸${formatMoney(stayOffer.annualSalary)}円／総額${formatMoney(stayOffer.annualSalary * stayOffer.years)}円）を締結。`);
  }
  const diff = stayOffer.annualSalary - curSal;
  const diffTxt = diff > 0 ? `（▲ ${formatMoney(diff)} アップ）` : (diff < 0 ? `（▼ ${formatMoney(Math.abs(diff))} ダウン）` : "（現状維持）");
  return `${logPrefix} 来季契約：<b>${stayOffer.label}</b> ${diffTxt}<br>`;
}
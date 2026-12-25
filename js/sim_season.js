// DSL階層定義補完およびオプション消費ラッパー
if (typeof LEAGUE_TIER_CONFIG !== "undefined" && !LEAGUE_TIER_CONFIG.DSL) {
  LEAGUE_TIER_CONFIG.DSL = { tier: 0, label: "MLBマイナー(DSL)", rankEvalMult: 0.25, batBabip: 1.22, batWalk: 1.38, batSo: 0.74, batHr: 0.70, pitLevelFactor: 0.66 };
}

function consumeMlbOptionOnce(p = player) {
  if (typeof consumeMlbOptionOncePerSeason === "function") {
    return consumeMlbOptionOncePerSeason(p);
  }
  return false;
}

function getAllProHistoryTeamsAndLeagues(p = player) {
  const proLeagues = ["NPB", "MLB", "KBO", "CPBL"];
  const teamsSet = new Set();
  const played1stLeagues = new Set();
  const champLeagues = new Set();

  const checkStatsPlayed = (st) => Boolean(st && ((st.g || 0) >= 1 || (st.ipOuts || 0) >= 1));
  const isMilName = (tn) => {
    const s = String(tn || "");
    return s.includes("尚武") || s.includes("兵役") || s.includes("一般現役兵");
  };
  const resolveProTeamId = (lg, tKey, tName) => {
    if (tKey) return `${lg}:${tKey}`;
    const baseName = String(tName || "").split("(")[0].trim();
    if (!baseName) return null;
    const pool = lg === "NPB"
      ? (typeof teamsData !== "undefined" ? teamsData : null)
      : (lg === "MLB"
        ? (typeof mlbTeamsData !== "undefined" ? mlbTeamsData : null)
        : (lg === "KBO"
          ? (typeof kboTeamsData !== "undefined" ? kboTeamsData : null)
          : (typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null)));
    if (pool && typeof pool === "object") {
      const hitKey = Object.keys(pool).find(k => pool[k] && (pool[k].name === baseName || pool[k].shortName === baseName));
      if (hitKey) return `${lg}:${hitKey}`;
    }
    return `${lg}:${baseName}`;
  };

  if (Array.isArray(p.history)) {
    p.history.forEach(h => {
      if (!h) return;
      const lg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
      if (!proLeagues.includes(lg)) return;
      if (isMilName(h.teamName)) return;
      const tid = resolveProTeamId(lg, h.teamKey, h.teamName);
      if (tid) teamsSet.add(tid);
      if (checkStatsPlayed(h.stats1)) played1stLeagues.add(lg);
      if (h.teamRank === 1 || h.isChampion || h.leagueChampion || h.wonChamp || h.wonLeagueChamp || h.wonJapanChamp || h.wonWsChamp || h.wonKboChamp || h.wonCpblChamp) {
        champLeagues.add(lg);
      }
    });
  }
  if (p && proLeagues.includes(p.leagueMode) && !isMilName(typeof getTeamInfo === "function" ? getTeamInfo(p.teamKey)?.name : "")) {
    if (p.teamKey) teamsSet.add(`${p.leagueMode}:${p.teamKey}`);
    if (!p._inOffseasonWrap) {
      if (checkStatsPlayed(p.current1)) played1stLeagues.add(p.leagueMode);
      if (p.lastTeamRank === 1) champLeagues.add(p.leagueMode);
    }
  }
  if ((p.japanChampions || 0) > 0) champLeagues.add("NPB");
  if ((p.kboChampions || 0) > 0) champLeagues.add("KBO");
  if ((p.cpblChampions || 0) > 0) champLeagues.add("CPBL");
  return { teamsSet, played1stLeagues, champLeagues };
}

function evaluateAndUnlockChallenges(p = player, ctx = {}) {
  if (!p || typeof CHALLENGES_CATALOG === "undefined") return [];
  if (!Array.isArray(p.challengesUnlocked)) p.challengesUnlocked = [];

  const info = getAllProHistoryTeamsAndLeagues(p);
  const c1 = p.career1 || {};
  const cur1 = p._inOffseasonWrap ? {} : (p.current1 || {});
  const totHits = (c1.h || 0) + (cur1.h || 0);
  const totWins = (c1.w || 0) + (cur1.w || 0);
  const totSaves = (c1.sv || 0) + (cur1.sv || 0);

  let mlbCareerWar = 0;
  let hasNpbMvpOrSawamura = false;
  let hasActiveStarNpbOrMlb = false;
  if (Array.isArray(p.history)) {
    p.history.forEach(h => {
      if (!h) return;
      const lg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
      const hWar = typeof h.war === "number"
        ? h.war
        : (typeof calculateHistoryRecordWAR === "function" ? (calculateHistoryRecordWAR(h, p)?.war ?? null) : null);
      if (lg === "MLB" && typeof hWar === "number") mlbCareerWar += hWar;
      const tNames = (Array.isArray(h.titles) ? h.titles : [])
        .map(t => typeof t === "string" ? t : (t?.name || ""))
        .filter(nm => typeof isOfficialSeasonTitleName === "function"
          ? isOfficialSeasonTitleName(nm)
          : (Boolean(nm) && !nm.includes("月間MVP") && !nm.startsWith("兵役完了") && !nm.startsWith("2軍")));
      if (lg === "NPB" && tNames.some(nm => nm.includes("MVP") || nm.includes("沢村賞"))) {
        hasNpbMvpOrSawamura = true;
      }
      if ((lg === "NPB" || lg === "MLB") && ((h.stats1?.g || 0) >= 80 || (h.stats1?.ipOuts || 0) >= 180 || (typeof hWar === "number" && hWar >= 2.5) || tNames.length > 0)) {
        hasActiveStarNpbOrMlb = true;
      }
    });
  }
  if (typeof getCareerWARSummary === "function") {
    const carWarSum = getCareerWARSummary(p);
    if (carWarSum && carWarSum.byLeague && typeof carWarSum.byLeague.MLB === "number") {
      mlbCareerWar = carWarSum.byLeague.MLB;
    }
  } else if (p.leagueMode === "MLB" && typeof getSeasonTotalWAR === "function" && cur1 && (cur1.g || 0) > 0) {
    mlbCareerWar += getSeasonTotalWAR(p, p.calendarYear, "MLB", cur1) || 0;
  }
  if ((p.npbMvpCount || 0) > 0 || (p.sawamuraCount || 0) > 0) hasNpbMvpOrSawamura = true;
  if ((p.leagueMode === "NPB" || p.leagueMode === "MLB") && ((cur1.g || 0) >= 80 || (cur1.ipOuts || 0) >= 180)) {
    hasActiveStarNpbOrMlb = true;
  }

  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const allStarOk = (p.allStarCount || 0) >= 1 || Boolean(p.selectedAllStarThisYear);
  const isLegacyHof = Boolean(p.mlbHofInducted || ctx.mlbHofInducted);
  const isRetNum = Boolean(p.isRetiredNumber || ctx.isRetiredNumber);
  const hasNpbForCh = info.played1stLeagues.has("NPB") || Boolean(p.hasPlayedNPB);
  const firstNpbYrCh = (Array.isArray(p.history) ? p.history : []).reduce((minY, h) => {
    if (h && (h.leagueMode || "NPB") === "NPB" && ((h.stats1?.g || 0) > 0 || (h.stats1?.ab || 0) > 0 || (h.stats1?.ipOuts || 0) > 0)) {
      const y = Number(h.year || h.calendarYear || 0);
      if (y > 0 && y < minY) return y;
    }
    return minY;
  }, p.leagueMode === "NPB" ? (p.calendarYear || Infinity) : Infinity);
  let mkH = 0, mkW = 0, mkSV = 0;
  if (hasNpbForCh) {
    (Array.isArray(p.history) ? p.history : []).forEach(h => {
      if (!h) return;
      const lgH = h.leagueMode || "NPB";
      const yrH = Number(h.year || h.calendarYear || 0);
      if (lgH === "NPB" || (lgH === "MLB" && Number.isFinite(firstNpbYrCh) && yrH >= firstNpbYrCh)) {
        mkH += h.stats1?.h || 0;
        mkW += h.stats1?.w || 0;
        mkSV += h.stats1?.sv || 0;
      }
    });
    if (p.leagueMode === "NPB" || (p.leagueMode === "MLB" && Number.isFinite(firstNpbYrCh) && (p.calendarYear || 0) >= firstNpbYrCh)) {
      mkH += cur1.h || 0;
      mkW += cur1.w || 0;
      mkSV += cur1.sv || 0;
    }
  }
  const isMeikyu = Boolean(p.isMeikyukai || ctx.isMeikyukai || (hasNpbForCh && (mkH >= 2000 || mkW >= 200 || mkSV >= 250)));

  const checks = {
    CH01_WORLD_TRAVELER: ["NPB", "MLB", "KBO", "CPBL"].every(lg => info.played1stLeagues.has(lg)),
    CH02_ASIA_TRIPLE_CROWN: ["NPB", "KBO", "CPBL"].every(lg => info.champLeagues.has(lg)),
    CH03_AGE28_COMEBACK: (p.senryokugaiAge || 0) >= 28
      && Boolean(p._hasReturnedFromSenryokugai)
      && ((p.totalTitles || 0) > (p._titlesBeforeSenryokugai || 0) || (p.salary || 0) >= 10000),
    CH04_IKUSEI_TO_HOF: Boolean(p.wasDraftedIkusei || p.draftRank === "IKUSEI") && isLegacyHof,
    CH05_JOURNEYMAN: info.teamsSet.size >= 6 && (totHits >= 1000 || totWins >= 100 || totSaves >= 100),
    CH06_DSL_DREAM: (typeof isLatamCareerRoutesEnabled === "function" && isLatamCareerRoutesEnabled()) && (hc === "DO" || hc === "VE") && Boolean(p.startAge16Latam) && (mlbCareerWar >= 50 || isLegacyHof),
    CH07_CUBAN_TREASURE: (typeof isLatamCareerRoutesEnabled === "function" && isLatamCareerRoutesEnabled()) && Boolean(p.cuOfficialIkuseiStart) && hasNpbMvpOrSawamura,
    CH08_FARM_EXP_STAR: Boolean(p.wasDraftedViaFarmExp) && allStarOk,
    CH09_KBO_SOLDIER: Boolean(p.wasKboSangmu) && Boolean(p.wasKboPostedToMlb) && info.played1stLeagues.has("MLB"),
    CH10_NAGATA_STAR: hc === "JP" && Boolean(p.hasNagataRuleOrigin || p.studyAbroadLocalLeague === "CPBL")
      && (Boolean(p.hasPlayedCPBL) || (Array.isArray(p.history) && p.history.some(h => h && h.leagueMode === "CPBL")))
      && hasActiveStarNpbOrMlb,
    CH11_MONEY_GAME: p.agentPolicy === "MONEY" && !p.hadNonMoneyAgent && (p.totalSalary || 0) >= 3000000,
    CH12_ONE_FRANCHISE: info.teamsSet.size === 1 && isRetNum && isMeikyu
  };

  const newlyUnlocked = [];
  CHALLENGES_CATALOG.forEach(ch => {
    if (checks[ch.id] && !p.challengesUnlocked.includes(ch.id)) {
      p.challengesUnlocked.push(ch.id);
      newlyUnlocked.push(ch);
    }
  });
  return newlyUnlocked;
}

async function checkAndNotifyChallenges(skipEvent = false, ctx = {}) {
  const unlockedNow = evaluateAndUnlockChallenges(player, ctx);
  if (!unlockedNow || unlockedNow.length === 0) return unlockedNow;
  for (const ch of unlockedNow) {
    if (typeof recordCareerHighlight === "function") {
      recordCareerHighlight(`${ch.badge} 【チャレンジ達成】「${ch.title}」を達成！（${ch.desc}）`);
    }
    if (typeof triggerCelebrationEffect === "function") {
      triggerCelebrationEffect(`${ch.badge} チャレンジ達成：${ch.title}`);
    }
    const msg = `条件を達成し、チャレンジ【${ch.title}】をクリアしました！\n\n達成条件：${ch.desc}`;
    if (skipEvent && typeof queuePlaySeasonAlert === "function") {
      queuePlaySeasonAlert(`🏆 チャレンジ達成：${ch.badge} ${ch.title}`, msg, "おめでとう！");
    } else if (typeof showAlertModal === "function") {
      await showAlertModal(`🏆 チャレンジ達成：${ch.badge} ${ch.title}`, msg, "おめでとう！");
    }
  }
  return unlockedNow;
}

function getIkuseiTeamNeedContext(p = player) {
  const rival = typeof p.rivalRating === "number" ? p.rivalRating : 54;
  const lastRank = typeof p.lastTeamRank === "number" ? p.lastTeamRank : 3;
  const prof = (typeof getTeamIdentityProfile === "function" && p.teamKey) ? getTeamIdentityProfile(p.teamKey) : null;
  const teamStrength = (prof && typeof prof.teamStrength === "number") ? prof.teamStrength : 4;
  const curYear = p.calendarYear || 2026;
  const hasOpenPosition = rival <= 52;
  const isStrugglingTeam = lastRank >= 5 || teamStrength <= 3;

  if (p._ikuseiNeedCheckYear !== curYear) {
    p._ikuseiNeedCheckYear = curYear;
    p._ikuseiOpenSlotFlag = Math.random() < (isStrugglingTeam ? 0.52 : 0.28);
    p._ikuseiFirstTeamHoleFlag = Math.random() < (hasOpenPosition ? 0.55 : 0.25);
  }

  const openSlot = Boolean(p._ikuseiOpenSlotFlag);
  const firstTeamHole = Boolean(p._ikuseiFirstTeamHoleFlag);
  const needCount = [hasOpenPosition, isStrugglingTeam, openSlot, firstTeamHole].filter(Boolean).length;
  return {
    hasNeed: needCount >= 1,
    strongNeed: needCount >= 2,
    probBonus: needCount >= 2 ? 0.28 : (needCount >= 1 ? 0.20 : 0),
    avgRelax: needCount >= 1 ? 0.015 : 0,
    opsRelax: needCount >= 1 ? 0.040 : 0,
    eraRelax: needCount >= 1 ? 0.40 : 0,
    whipRelax: needCount >= 1 ? 0.08 : 0
  };
}

function isFormerShihaikaOrRehabIkusei(p = player) {
  if (!p) return false;
  return p.ikuseiType === "REHAB"
    || p.ikuseiType === "DEMOTED_VETERAN"
    || p.ikuseiType === "DEMOTED"
    || p.ikuseiType === "LAST_CHANCE"
    || Boolean(p.wasShihaika)
    || p.previousUniformNumber != null;
}

function evaluateIkuseiSpecialistRoute(p = player, farmStats = {}, options = {}) {
  const isP = Boolean(p.isPitcher);
  const s = p.stats || {};
  const requireFarmMin = options.requireFarmMin !== false;
  const teamNeed = options.teamNeed || getIkuseiTeamNeedContext(p);

  if (isP) {
    const ip = (farmStats.ipOuts || 0) / 3;
    const g = farmStats.g || 0;
    const isStarter = (p.pitcherRole || "SP") === "SP";
    const pr = calcPitcherRates(farmStats);
    const eraVal = parseFloat(pr.era);
    const era = isNaN(eraVal) ? 9.99 : eraVal;
    const k9Val = parseFloat(pr.k9);
    const k9 = isNaN(k9Val) ? 0 : k9Val;
    const kmh = typeof calcPitchSpeedKmh === "function" ? calcPitchSpeedKmh(s.velocity || 0, p) : (125 + Math.round((s.velocity || 0) * 0.4));

    if (requireFarmMin) {
      const sampleOk = isStarter ? (ip >= 25) : (g >= 12);
      if (!sampleOk || era > 3.80 + teamNeed.eraRelax) return null;
    } else if ((s.control || 0) < 34) {
      return null;
    }

    if (kmh >= 150 || (s.velocity || 0) >= 64) return `最速${kmh}km/hの球威一芸`;
    if (ip >= 15 && k9 >= 9.5) return `奪三振率${k9.toFixed(2)}の奪三振力`;
    if ((s.breaking || 0) >= 68) return "切れ味鋭い変化球の一芸";
    return null;
  }

  const ab = farmStats.ab || 0;
  const pa = ab + (farmStats.bb || 0) + (farmStats.hbp || 0) + (farmStats.sf || 0);
  const g = farmStats.g || 0;
  const hr = farmStats.hr || 0;
  const sb = farmStats.sb || 0;
  const avg = parseFloat(calcRates(farmStats).avg) || 0;

  if (requireFarmMin) {
    if (pa < 70 || avg < 0.235 - teamNeed.avgRelax) return null;
  } else if ((s.contact || 0) < 34) {
    return null;
  }

  const hrPace60 = g > 0 ? (hr / g) * 60 : 0;
  if ((hr >= 3 && hrPace60 >= 6.0) || (s.power || 0) >= 68) {
    return "一発を秘めた長打力の一芸";
  }

  const mainPos = resolveEvalPosKey(p);
  const subPos = typeof getSubPositions === "function" ? getSubPositions(p) : [];
  const canScarcePos = ["C", "SS", "2B"].includes(mainPos) || subPos.some(k => k === "C" || k === "SS" || k === "2B");
  if (canScarcePos && ((s.defense || 0) >= 62 || (s.speed || 0) >= 65)) {
    return "希少ポジション適性と守備・走力";
  }
  if (mainPos !== "DH" && ((s.defense || 0) >= 70 || (farmStats.uzr || 0) >= 4.0)) {
    return "1軍控え級の堅実な守備力";
  }
  if ((s.speed || 0) >= 72 || sb >= 12) {
    return "代走・機動力の一芸";
  }
  return null;
}

function evaluateIkuseiPromotionRoutes(p = player, farmStats = {}, currentMonth = 4, options = {}) {
  const isP = Boolean(p.isPitcher);
  const ovr = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(p) : getPlayerOvr(p);
  const isSpring = Boolean(options.isSpring);
  const isOffseason = Boolean(options.isOffseason);
  const teamNeed = getIkuseiTeamNeedContext(p);
  const isFormer = isFormerShihaikaOrRehabIkusei(p);
  const minOvrNormal = isSpring ? 46 : 44;
  const minOvrSpec = isSpring ? 44 : 42;

  const specReason = evaluateIkuseiSpecialistRoute(p, farmStats, {
    requireFarmMin: !isSpring,
    teamNeed
  });
  const routeB = Boolean(specReason) && ovr >= minOvrSpec && (isSpring || isOffseason || currentMonth >= 7);

  let routeA = false;
  let routeC = false;
  if (isSpring) {
    routeC = isFormer && ovr >= minOvrNormal;
  } else {
    const isLateWindow = isOffseason || currentMonth >= 7;
    if (!isP) {
      const pa = (farmStats.ab || 0) + (farmStats.bb || 0) + (farmStats.hbp || 0) + (farmStats.sf || 0);
      const rt = calcRates(farmStats);
      const avg = parseFloat(rt.avg) || 0;
      const ops = parseFloat(rt.ops) || 0;
      const minPaA = isLateWindow ? 100 : (currentMonth <= 4 ? 50 : (currentMonth === 5 ? 60 : 75));
      if (pa >= minPaA) {
        routeA = isLateWindow
          ? (avg >= 0.270 - teamNeed.avgRelax || ops >= 0.740 - teamNeed.opsRelax)
          : (avg >= 0.310 - teamNeed.avgRelax || ops >= 0.850 - teamNeed.opsRelax);
      }
      const minPaC = isLateWindow ? 60 : 40;
      const minAvgC = isLateWindow ? 0.235 : 0.240;
      if (isFormer && pa >= minPaC && avg >= minAvgC) {
        routeC = true;
      }
    } else {
      const ipOuts = farmStats.ipOuts || 0;
      const ip = ipOuts / 3;
      const g = farmStats.g || 0;
      const isStarter = (p.pitcherRole || "SP") === "SP";
      const pr = calcPitcherRates(farmStats);
      const eraVal = parseFloat(pr.era);
      const whipVal = parseFloat(pr.whip);
      const k9Val = parseFloat(pr.k9);
      const era = isNaN(eraVal) ? 9.99 : eraVal;
      const whip = isNaN(whipVal) ? 9.99 : whipVal;
      const k9 = isNaN(k9Val) ? 0 : k9Val;
      const bb9 = ipOuts > 0 ? ((farmStats.bb || 0) * 27) / ipOuts : 9.99;

      if (isStarter) {
        if (isLateWindow) {
          routeA = ip >= 35 && ((era <= 3.00 + teamNeed.eraRelax && whip <= 1.25 + teamNeed.whipRelax) || (ip >= 45 && era <= 3.30 + teamNeed.eraRelax && bb9 <= 2.60));
        } else {
          routeA = ip >= 20 && era <= 2.30 + teamNeed.eraRelax && whip <= 1.15 + teamNeed.whipRelax;
        }
      } else {
        if (isLateWindow) {
          routeA = g >= 18 && ((era <= 2.80 + teamNeed.eraRelax && whip <= 1.20 + teamNeed.whipRelax) || (era <= 3.50 + teamNeed.eraRelax && k9 >= 9.0));
        } else {
          routeA = g >= 10 && era <= 1.80 + teamNeed.eraRelax && ((p.stats.control || 0) >= 58 || bb9 <= 2.80 || k9 >= 8.5);
        }
      }
      if (isFormer && (ip >= 12 || g >= 8) && era <= 3.80) {
        routeC = true;
      }
      if (typeof isTwoWayActive === "function" && isTwoWayActive(p) && typeof getTwoWayBatSeasonMetrics === "function") {
        const bat2 = getTwoWayBatSeasonMetrics(p, p.batCurrent2 || {});
        if ((bat2.pa >= 80 && bat2.ops >= 0.760) || (bat2.batOvr >= 56 && bat2.pa >= 60 && bat2.ops >= 0.720)) {
          routeA = true;
        }
      }
    }
    if (ovr < minOvrNormal) {
      routeA = false;
      routeC = false;
    }
  }

  return { ovr, routeA, routeB, routeC, teamNeed, specReason };
}

function checkSpringCampIkuseiPromotion(p = player) {
  ensureIkuseiState(p);
  if (p.leagueMode === "MLB" || !p.isIkusei) return null;
  if ((p.injuryGamesLeft || 0) > 0 || (p.rehabGamesLeft || 0) > 0) return null;

  const evalRes = evaluateIkuseiPromotionRoutes(p, {}, 3, { isSpring: true });
  const { ovr, routeB, routeC, teamNeed, specReason } = evalRes;
  const hasCampBoost = Boolean(p._nextSpringCampBoost);
  const isIndie1st = p.ikuseiType === "INDEPENDENT" && (p.ikuseiYears || 1) === 1;
  if (!routeB && !routeC && !(hasCampBoost && ovr >= 46) && !(isIndie1st && ovr >= 46)) {
    return null;
  }

  const isRehabSpring = p.ikuseiType === "REHAB";
  const isFreshNonRehabDemoted = !isRehabSpring && (p.ikuseiYears || 1) <= 1 && (p.ikuseiType === "DEMOTED" || p.ikuseiType === "DEMOTED_VETERAN" || (Array.isArray(p.recentReleaseYears) && p.recentReleaseYears.includes((p.calendarYear || 0) - 1)));
  let promoProb = 0;
  if (routeC) promoProb = Math.max(promoProb, isRehabSpring ? 0.42 : (p.ikuseiType === "DEMOTED_VETERAN" ? 0.14 : 0.10));
  if (routeB) promoProb = Math.max(promoProb, isRehabSpring ? 0.24 : 0.12);
  if (hasCampBoost && ovr >= 46) promoProb = Math.max(promoProb, 0.20) + 0.12;
  if (isIndie1st && ovr >= 46) promoProb = Math.max(promoProb, 0.20) + 0.14;
  if (routeB && routeC) promoProb += isRehabSpring ? 0.10 : 0.04;
  if (teamNeed.hasNeed) promoProb += isRehabSpring ? teamNeed.probBonus : (teamNeed.probBonus * 0.5);
  if (isFreshNonRehabDemoted) promoProb *= 0.5;
  promoProb = Math.min(isRehabSpring ? 0.78 : 0.45, promoProb);

  if (Math.random() < promoProb) {
    const oldNum = p.uniformNumber;
    const newNum = typeof assignRealisticUniformNumber === "function"
      ? assignRealisticUniformNumber(p, {
          teamKey: p.teamKey,
          leagueMode: p.leagueMode || "NPB",
          isPromotion: true,
          preferredNumber: p.previousUniformNumber
        })
      : (p.previousUniformNumber || (Math.floor(Math.random() * 55) + 40));
    const newSalary = Math.max(440, p.salary);

    const prevUniBefore = p.previousUniformNumber;
    const isRestoredNum = prevUniBefore !== null && prevUniBefore !== undefined && prevUniBefore !== "" && Number(prevUniBefore) === Number(newNum);
    p.isIkusei = false;
    p.ikuseiType = "NONE";
    p.previousUniformNumber = null;
    p.uniformNumber = newNum;
    p.salary = newSalary;
    p.managerTrust = Math.min(72, (p.managerTrust || 35) + 18);
    p.lowFirstTeamStreak = 0;
    p.lastPromotedProYear = p.proYear || 1;
    p._promotedFromIkuseiCalendarYear = p.calendarYear;

    const reasonText = routeC
      ? "支配下経験・リハビリ完治を踏まえた復帰評価と春の猛アピールが実り、"
      : (specReason
        ? `【${specReason}】としてのアピールが首脳陣の目に留まり、`
        : (teamNeed.hasNeed ? "1軍のチーム事情・枠の空きと春季キャンプでのアピールが噛み合い、" : "春季キャンプ・オープン戦でのアピールが実り、"));
    const promoReasonTag = isRestoredNum
      ? `【支配下復帰・元背番号#${newNum}】`
      : (specReason ? `【一芸抜擢】` : `【2軍無双で実力昇格】`);

    const isCpblIkuseiForeign = p.leagueMode === "CPBL" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "CPBL");
    return {
      type: "SPRING_IKUSEI_PROMOTED",
      oldNumber: oldNum,
      newNumber: newNum,
      newSalary,
      promoReasonTag,
      restoredPreviousNumber: isRestoredNum,
      title: isCpblIkuseiForeign ? "🌸 開幕直前！育成洋將 ➔ 正式外国人登録枠へ昇格！" : "🌸 開幕直前！電撃の支配下選手登録！",
      message: isCpblIkuseiForeign
        ? `${promoReasonTag}\n${reasonText}開幕を前に正式な外国人登録枠（4人枠内）へ昇格しました！\n背番号は「${oldNum}」から「${newNum}」へ変更され、1軍出場が可能になります！`
        : `${promoReasonTag}\n${reasonText}開幕を前に支配下登録を勝ち取りました！\n背番号は「${oldNum}」から2桁の「${newNum}」へ変更され、開幕1軍スタートも視界に入ります！`
    };
  }
  return null;
}

function checkMidSeasonIkuseiPromotion(p = player, farmStats = {}, currentMonth = 4) {
  ensureIkuseiState(p);
  if (p.leagueMode === "MLB" || !p.isIkusei) return null;
  const maxPromoMonth = (p.leagueMode === "CPBL" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "CPBL")) ? 8 : 7;
  if (currentMonth > maxPromoMonth) return null;
  if ((p.injuryGamesLeft || 0) > 0 || (p.rehabGamesLeft || 0) > 0) return null;

  const isDeadlineMonth = currentMonth >= 7;
  const evalRes = evaluateIkuseiPromotionRoutes(p, farmStats, currentMonth, { isSpring: false });
  const { ovr, routeA, routeB, routeC, teamNeed, specReason } = evalRes;
  if (!routeA && !routeB && !routeC) return null;

  let promoProb = 0;
  if (routeC) {
    promoProb = Math.max(promoProb, p.ikuseiType === "REHAB" ? (isDeadlineMonth ? 0.98 : 0.85) : (p.ikuseiType === "DEMOTED_VETERAN" ? (isDeadlineMonth ? 0.92 : 0.65) : (isDeadlineMonth ? 0.90 : 0.55)));
  }
  if (routeA) {
    promoProb = Math.max(promoProb, isDeadlineMonth ? 0.82 : (currentMonth <= 4 ? 0.48 : 0.60));
  }
  if (routeB) {
    promoProb = Math.max(promoProb, 0.70);
  }
  if ((routeA && routeB) || (routeA && routeC)) promoProb += 0.10;
  if (teamNeed.hasNeed) promoProb += teamNeed.probBonus;
  if (p.ikuseiType === "INDEPENDENT") {
    promoProb += (p.ikuseiYears || 1) === 1 ? 0.14 : 0.08;
  }
  if (isDeadlineMonth && (p._freshAsIkuseiBoostScore || 0) > 0) {
    promoProb += Math.min(0.20, p._freshAsIkuseiBoostScore * 0.01);
  }
  promoProb = Math.min(0.98, promoProb);

  if (Math.random() < promoProb) {
    p._freshAsIkuseiBoostScore = 0;
    const oldNum = p.uniformNumber;
    const newNum = typeof assignRealisticUniformNumber === "function"
      ? assignRealisticUniformNumber(p, {
          teamKey: p.teamKey,
          leagueMode: p.leagueMode || "NPB",
          isPromotion: true,
          preferredNumber: p.previousUniformNumber
        })
      : (p.previousUniformNumber || (Math.floor(Math.random() * 55) + 40));
    const newSalary = p.ikuseiType === "REHAB"
      ? p.salary
      : ((p.ikuseiType === "DEMOTED_VETERAN" || p.ikuseiType === "DEMOTED")
        ? Math.max(440, p.salary || 440)
        : Math.max(440, p.salary || 440, Math.min(550, Math.round((ovr * 8) / 10) * 10)));

    const wasRehab = p.ikuseiType === "REHAB";
    const prevUniMid = p.previousUniformNumber;
    const isRestoredMid = prevUniMid !== null && prevUniMid !== undefined && prevUniMid !== "" && Number(prevUniMid) === Number(newNum);
    p.isIkusei = false;
    p.ikuseiType = "NONE";
    p.previousUniformNumber = null;
    p.uniformNumber = newNum;
    p.salary = newSalary;
    p.managerTrust = Math.min(75, (p.managerTrust || 35) + 15);
    p.lowFirstTeamStreak = 0;
    p.lastPromotedProYear = p.proYear || 1;
    p._promotedFromIkuseiCalendarYear = p.calendarYear;

    const headline = wasRehab
      ? "🔥 リハビリ完了！支配下登録へ電撃復帰！"
      : (isDeadlineMonth ? "🎉 7月末リミット直前！支配下選手登録へ昇格！" : "🎉 支配下選手登録へ昇格！");
    const routeReasons = [];
    if (routeA) routeReasons.push("2軍での確かな実戦成績");
    if (routeB && specReason) routeReasons.push(specReason);
    if (routeC && !wasRehab) routeReasons.push("支配下復帰への高い実戦適性");
    if (teamNeed.hasNeed) routeReasons.push("1軍のチーム事情・枠の空き");
    const reasonPrefix = routeReasons.length > 0 ? `${routeReasons.join("・")}が評価され、` : "2軍でのアピールが認められ、";
    const promoReasonTag = (wasRehab || isRestoredMid)
      ? `【支配下復帰・元背番号#${newNum}】`
      : (isDeadlineMonth
        ? "【7月期限・駆け込み昇格】"
        : ((routeB && !routeA) ? "【一芸抜擢】" : "【2軍無双で実力昇格】"));
    const detail = wasRehab
      ? `${promoReasonTag}\n2軍での実戦テストをクリアし、慣れ親しんだ背番号「${newNum}」で支配下復帰を果たしました！`
      : `${promoReasonTag}\n${reasonPrefix}背番号「${oldNum}」から2桁の「${newNum}」（年俸${formatMoney(newSalary)}円）へ昇格しました！`;

    return {
      type: "IKUSEI_PROMOTED",
      oldNumber: oldNum,
      newNumber: newNum,
      newSalary,
      wasRehab,
      isDeadlineMonth,
      restoredPreviousNumber: isRestoredMid,
      promoReasonTag,
      title: headline,
      message: detail
    };
  }
  return null;
}

function getAgePhase(age, curveType) {
  const c = curveData[curveType] || curveData.normal;
  const pStart = c.peakStart || c.peak || 27;
  const pEnd = c.peakEnd || c.peak || 29;
  const effDeclineStart = typeof getEffectiveDeclineStartAge === "function"
    ? getEffectiveDeclineStartAge(typeof player !== "undefined" ? player : null, c)
    : c.declineStart;
  
  if (age <= pStart - 4) return { label: "若手 (体づくり)", growthMulti: c.earlyMult ?? 0.55 }; 
  if (age <= pStart - 1) return { label: "急成長期", growthMulti: c.burstMult ?? 1.3 };       
  if (age <= pEnd)       return { label: "★ 全盛期 ★", growthMulti: 0.55 };  
  if (age < effDeclineStart) return { label: age < 30 ? "中堅 (脂が乗る)" : "ベテラン (脂が乗る)", growthMulti: 0.2 };
  if (age <= effDeclineStart + 3) return { label: "ベテラン (陰り)", growthMulti: 0.05 }; 
  if (age <= effDeclineStart + 6) return { label: "大ベテラン (衰退期)", growthMulti: 0.0 };
  return { label: "引退間際 (限界)", growthMulti: 0.0 };
}

function updateCondition() {
  const slump = player && player.seasonSlump ? player.seasonSlump : null;
  if (player.conditionIdx === 0 || player.conditionIdx === 4) {
    const resetProb = slump ? (player.conditionIdx === 0 ? 0.55 : 0.14) : 0.28;
    if (Math.random() < resetProb) {
      player.conditionIdx = 2;
      return;
    }
  }
  const upThresh = slump ? (player.conditionIdx <= 1 ? 0.04 : 0.09) : 0.15;
  const downThresh = slump ? 0.76 : 0.85;
  const roll = Math.random();
  if (roll < upThresh && player.conditionIdx > 0) player.conditionIdx--; 
  else if (roll > downThresh && player.conditionIdx < conditionData.length - 1) player.conditionIdx++; 
}

function improveInjuryResilience() {
  const order = ["E", "D", "C", "B", "A"];
  const cur = player.injuryResilience || "C";
  const idx = order.indexOf(cur);
  if (idx >= 0 && idx < order.length - 1) {
    player.injuryResilience = order[idx + 1];
    return player.injuryResilience;
  }
  return null;
}

function isSandboxNoInjuryEnabled() {
  if (typeof player !== "undefined" && player && (player.noInjury || player.sandboxNoInjury || (player.sandbox && player.sandbox.noInjury))) {
    return true;
  }
  if (typeof sandboxOptions !== "undefined" && sandboxOptions && sandboxOptions.noInjury) {
    return true;
  }
  if (typeof noInjury !== "undefined" && Boolean(noInjury)) {
    return true;
  }
  return false;
}

function isTwoWayElbowShoulderInjury(p = player) {
  if (!p) return false;
  const txt = `${p.lastInjuryId || ""} ${p.lastInjuryName || ""}`;
  return /elbow|shoulder|ucl|tj|rotator|labrum|肘|肩|トミー|腱板|関節唇/i.test(txt);
}

function checkInjury(participationWeight = 1.0, options = {}) {
  const ageFactor = player.age > 30 ? 1 + (player.age - 30) * 0.1 : 1;
  let injuryRate = 0.32 * ageFactor * participationWeight;
  const resKey = player.injuryResilience || "C";
  const resInfo = (typeof injuryResilienceData !== "undefined" && injuryResilienceData[resKey]) ? injuryResilienceData[resKey] : { mult: 1.0, heavyMod: 1.0 };
  injuryRate *= resInfo.mult;

  if (player.isPitcher) {
    // 登板日数が少ない投手の年間ケガ確率を野手並みの現実水準に補正（登板日のみ適用）
    const pRoleInj = player.pitcherRole || "SP";
    const isSpRoleInj = (pRoleInj === "SP" || pRoleInj === "STARTER");
    if (isSpRoleInj && participationWeight >= 0.8) {
      injuryRate *= 6.8;
    } else if (!isSpRoleInj && participationWeight >= 0.55) {
      injuryRate *= 2.6;
    }
    const rec = player.stats.recovery ?? 40;
    injuryRate *= Math.max(0.45, 1.25 - rec * 0.006);
    if (options && options.overworkBoost && rec < 45 && !isSandboxNoInjuryEnabled()) {
      const overworkMult = Math.min(1.20, 1.10 + Math.max(0, 45 - rec) * 0.004);
      injuryRate *= overworkMult;
    }
    if (!isSpRoleInj && typeof player._rpFatigueInjuryMult === "number" && player._rpFatigueInjuryMult > 1 && !isSandboxNoInjuryEnabled()) {
      injuryRate *= player._rpFatigueInjuryMult;
    }
    const pfInj = player.pitchForm || "THREE_QUARTER";
    if (pfInj === "OVER") injuryRate *= 1.10;
    else if (pfInj === "SIDE") injuryRate *= 0.95;
    else if (pfInj === "UNDER") injuryRate *= 0.85;
  } else {
    const pDefLoad = (typeof posData !== "undefined" && posData[player.posKey]?.defLoad) ? posData[player.posKey].defLoad : 1.0;
    injuryRate *= Math.max(0.85, 0.92 + (pDefLoad - 1.0) * 0.25);
  }
  if (typeof player._workloadFatigueInjuryMult === "number" && player._workloadFatigueInjuryMult > 1 && !isSandboxNoInjuryEnabled()) {
    injuryRate *= player._workloadFatigueInjuryMult;
  }
  if (player.injuryHalvedNextSeason) {
    injuryRate *= 0.5;
  }
  if (player._npbSpringSCampInjuryGuard && player.leagueMode === "NPB") {
    injuryRate *= 0.80;
  }
  const isConsRisk = Boolean(player._conservativeTherapyRisk);
  if (isConsRisk) {
    injuryRate *= 1.85;
  }
  if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
    injuryRate *= 0.55;
  }
  if (player.leagueMode === "NPB" && typeof getEraMedicalAndEnvRules === "function" && !isSandboxNoInjuryEnabled()) {
    const _eraMedInj = getEraMedicalAndEnvRules(player);
    if (_eraMedInj && _eraMedInj.eraInjuryMult && _eraMedInj.eraInjuryMult !== 1.0) {
      injuryRate *= _eraMedInj.eraInjuryMult;
    }
  }
  
  if (Math.random() * 100 < injuryRate) {
    const roll = Math.random() * 100;
    // 保存療法で粘っている間は、故障発生時に軽傷で済まず中等症・重傷へ悪化しやすい
    const consMidShift = isConsRisk ? 14 : 0;
    const consHeavyShift = isConsRisk ? 14 : 0;
    const midCut = Math.max(34, Math.min(76, 65 - (resInfo.heavyMod - 1.0) * 14 - consMidShift));
    let heavyCut = Math.max(68, Math.min(97, 92 - (resInfo.heavyMod - 1.0) * 8 - consHeavyShift));
    // 重症復帰直後の連続重症抑制（安全弁：保存療法で無理をしている場合は適用外）
    if (!isConsRisk && (player.calendarYear || 2026) <= (player.postSevereProtectionUntilYear || 0)) {
      heavyCut = Math.min(99.2, heavyCut + 6);
    }
    const seasonG = typeof getEffectiveInjurySeasonGames === "function"
      ? getEffectiveInjurySeasonGames(player)
      : (typeof getSeasonGames === "function" ? getSeasonGames() : 143);
    const injScale = typeof getInjuryDurationScale === "function"
      ? getInjuryDurationScale(player)
      : (seasonG / 143);
    let days = 0, msg = "", severity = "LIGHT", severeEntry = null;
    if (roll < midCut) {
      severity = "LIGHT";
      const picked = typeof pickInjuryFromCatalog === "function"
        ? pickInjuryFromCatalog(player, "LIGHT", { isOffseason: false })
        : { entry: { id: "light_generic", name: "打撲・捻挫など" }, days: 5 };
      days = picked.days;
      player.lastInjuryId = picked.entry.id || "";
      player.lastInjuryName = picked.entry.name || "";
      if (!Array.isArray(player.seasonInjuryNames)) player.seasonInjuryNames = [];
      if (picked.entry.name) player.seasonInjuryNames.push(picked.entry.name);
      msg = `軽傷（${picked.entry.name}：全治${days}試合）`;
    } else if (roll < heavyCut) {
      severity = "MODERATE";
      const picked = typeof pickInjuryFromCatalog === "function"
        ? pickInjuryFromCatalog(player, "MODERATE", { isOffseason: false })
        : { entry: { id: "mod_generic", name: "肉離れ・骨折など" }, days: 25 };
      days = picked.days;
      player.lastInjuryId = picked.entry.id || "";
      player.lastInjuryName = picked.entry.name || "";
      if (!Array.isArray(player.seasonInjuryNames)) player.seasonInjuryNames = [];
      if (picked.entry.name) player.seasonInjuryNames.push(picked.entry.name);
      msg = `中等症（${picked.entry.name}：全治${days}試合）`;
      if (picked.entry.setsConservativeRisk) {
        player._conservativeTherapyRisk = true;
        msg += "（※無理をすると肘靭帯損傷のリスクあり）";
      }
    } else {
      severity = "SEVERE";
      const picked = typeof pickInjuryFromCatalog === "function"
        ? pickInjuryFromCatalog(player, "SEVERE", { isOffseason: false })
        : { entry: { id: "sev_generic", name: "靭帯損傷・手術", isMajorSurgery: true, isTJ: Boolean(player.isPitcher), isShoulder: false, rehabBoostType: "" }, days: Math.round(seasonG * 1.1) };
      const entry = picked.entry;
      severeEntry = entry;
      days = picked.days;
      player.lastInjuryId = entry.id || "";
      player.lastInjuryName = entry.name || "";
      if (!Array.isArray(player.seasonInjuryNames)) player.seasonInjuryNames = [];
      if (entry.name) player.seasonInjuryNames.push(entry.name);
      player.postSevereProtectionUntilYear = (player.calendarYear || 2026) + 2;
      const isMajorSurgery = Boolean(entry.isMajorSurgery);
      msg = `${isMajorSurgery ? "重傷・手術" : "重傷"}（${entry.name}：全治${days}試合）`;
      const comebackThreshold = Math.max(20, Math.round(70 * injScale));
      if (days >= comebackThreshold) {
        player.hadMajorInjuryForComeback = true;
        player.majorInjuryProYear = player.proYear || 1;
      }
      const _eraMedTj = typeof getEraMedicalAndEnvRules === "function" ? getEraMedicalAndEnvRules(player) : null;
      const _hasEraTJ = !_eraMedTj || _eraMedTj.hasTJ;
      if (player.isPitcher && entry.isTJ && _hasEraTJ) {
        player.tjSurgeryCount = (player.tjSurgeryCount || 0) + 1;
      }
      let hitSevereSequela = false;
      if (isMajorSurgery) {
        let severeSeqProb = 0.035;
        if (entry.isShoulder) severeSeqProb = 0.12;
        if (player.isPitcher && entry.isTJ) {
          if (_eraMedTj && _eraMedTj.tjSequelaAdd) severeSeqProb += _eraMedTj.tjSequelaAdd;
          if (_hasEraTJ && (player.tjSurgeryCount || 0) >= 2) severeSeqProb = Math.max(severeSeqProb, 0.18);
        }
        if ((player.age || 25) >= 33) severeSeqProb += 0.03;
        if ((player.age || 25) >= 36) severeSeqProb += 0.05;
        severeSeqProb = Math.max(0.015, Math.min(0.45, severeSeqProb));
        hitSevereSequela = Math.random() < severeSeqProb;
      }
      const effectStr = typeof applyInjuryStatEffects === "function"
        ? applyInjuryStatEffects(player, entry, hitSevereSequela)
        : "";
      if (effectStr) msg += effectStr;
      if (player.isPitcher && entry.isTJ && !_hasEraTJ) {
        msg += "（※トミー・ジョン手術確立前の時代のため保存療法・長期休養のみ）";
      }
      const _allowTjBoost = !_eraMedTj || _eraMedTj.allowTjRehabBoost;
      if (hitSevereSequela) {
        player.pendingRehabBoostType = "";
        player.pendingTJRehabBonus = false;
        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight(`🚨 ${entry.name}で深刻な後遺症が残り、選手生命の危機に直面。`);
        }
      } else if (entry.rehabBoostType && (!(entry.rehabBoostType === "TJ" || entry.rehabBoostType === "TJ_IB") || _allowTjBoost)) {
        player.pendingRehabBoostType = entry.rehabBoostType;
        player.pendingTJRehabBonus = (entry.rehabBoostType === "TJ" || entry.rehabBoostType === "TJ_IB");
      } else {
        player.pendingRehabBoostType = "";
        player.pendingTJRehabBonus = false;
      }
      if (Array.isArray(player._pendingPlaySeasonAlerts) && typeof queuePlaySeasonAlert === "function") {
        const alertTitle = hitSevereSequela ? "🚨 【選手生命の危機・深刻な後遺症】" : "🏥 【重傷離脱】";
        queuePlaySeasonAlert(alertTitle, `シーズン中に大きな故障が発生しました。\n${msg}`, "治療に専念する", { policyKey: "severe_injury", forceShow: true });
      }
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`${entry.name}で戦線離脱（全治${days}試合）`, { priority: "S", type: "injury" });
      }
    }
    player.injuryGamesLeft = days;
    player.injurySeverity = severity;
    const majorRehabThreshold = Math.max(18, Math.round(50 * injScale));
    const modRehabThreshold = Math.max(10, Math.round(25 * injScale));
    const majorRehabGames = Math.max(7, Math.round(28 * injScale));
    const modRehabGames = Math.max(5, Math.round(15 * injScale));
    const twoWayDhMinDays = Math.max(20, Math.round(45 * injScale));
    const isMajorRehabInj = Boolean(severeEntry && severeEntry.isMajorSurgery) || severity === "SEVERE" || days >= majorRehabThreshold;
    player.pendingRehabGames = isMajorRehabInj ? majorRehabGames : (days >= modRehabThreshold ? modRehabGames : 0);
    player.pendingRehabTier = isMajorRehabInj ? "MAJOR" : (days >= modRehabThreshold ? "MODERATE" : "");
    if (
      typeof isTwoWayActive === "function"
      && isTwoWayActive(player)
      && typeof hasLeagueDhRule === "function"
      && hasLeagueDhRule(player)
      && days >= twoWayDhMinDays
      && isTwoWayElbowShoulderInjury(player)
    ) {
      player._twoWayDhOnlyTriggerAt = Math.max(1, Math.floor(days / 2));
      player._twoWayDhOnlyNotified = false;
      player._twoWayDhOnlyDeclined = false;
      player._twoWayDhOnlyRehabCut = 0;
    } else {
      player._twoWayDhOnlyTriggerAt = 0;
      player._twoWayDhOnlyNotified = false;
      player._twoWayDhOnlyDeclined = false;
      player._twoWayDhOnlyRehabCut = 0;
    }
    const ilNotice = assignMlbIlOnInjury(days);
    if (ilNotice) msg += ilNotice;
    if (severity !== "SEVERE") {
      if (typeof recordSeasonHighlight === "function") {
        const injShort = severity === "MODERATE" ? `故障離脱（全治${days}試合）` : `軽傷で一時離脱（${days}試合）`;
        recordSeasonHighlight(injShort, { priority: "A", type: "injury" });
      }
      if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("light_moderate_injury") && typeof pushGameToast === "function") {
        pushGameToast("🩹 負傷離脱", msg);
      }
    } else if (typeof isFastForwardActive === "function" && isFastForwardActive() && !Array.isArray(player._pendingPlaySeasonAlerts) && typeof queuePlaySeasonAlert === "function") {
      // 1ヶ月進行時でも大ケガは月末に停止確認できるようキューへ積む
      player._pendingMonthStopAlerts = player._pendingMonthStopAlerts || [];
      player._pendingMonthStopAlerts.push({
        policyKey: "severe_injury",
        title: "🏥 【重傷離脱】",
        text: `シーズン中に大きな故障が発生しました。\n${msg}`,
        btn: "治療に専念する"
      });
    }
    return msg;
  }
  return null;
}

function assignMlbIlOnInjury(days) {
  if (!player || player.leagueMode !== "MLB") return "";
  if (player.mlbRosterStatus !== "MAJOR") {
    player.mlbIlStatus = null;
    return "";
  }
  if (days >= 50) {
    player.mlbIlStatus = "60_DAY";
    return " 🏥【60日IL移行：40人枠を一時離脱・サービスタイム加算継続】";
  }
  if (days >= 10) {
    player.mlbIlStatus = "15_DAY";
    return " 🏥【15日IL登録：40人枠内・サービスタイム加算継続】";
  }
  player.mlbIlStatus = null;
  return "";
}

async function checkMlbSpringTraining(skipEvent = false) {
  if (!player || player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MINORS") return "";
  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) return "";
  const curLevel = getMlbMinorLevel(player);
  const isAflInvited = Boolean(player.mlbAflInvitedThisYear);
  player.mlbAflInvitedThisYear = false;
  const isInvitedNri = player.mlbContractType === "MINOR_INVITE" || player.mlbContractType === "SPLIT_CONTRACT" || isAflInvited;
  if (!isInvitedNri && (curLevel === "R" || curLevel === "1A")) return "";

  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const condMod = conditionData[player.conditionIdx]?.mod || 1.0;
  const curTeamName = getTeamInfo(player.teamKey).name;

  let stSummary = "";
  let greatCamp = false;
  let stAvgVal = 0;
  if (player.isPitcher) {
    const g = 5 + Math.floor(Math.random() * 4);
    const ip = 10 + Math.floor(Math.random() * 8);
    const rawEra = Math.max(0.50, Math.min(6.50, 3.60 - (avgStat * condMod - 55) * 0.08 + (Math.random() * 2.4 - 1.2)));
    const eraStr = rawEra.toFixed(2);
    const so = Math.max(4, Math.round(ip * (0.75 + Math.max(0, avgStat - 50) * 0.015)));
    greatCamp = rawEra <= 2.25;
    stSummary = `${g}登板 ${ip}回 防御率${eraStr} ${so}奪三振`;
  } else {
    const ab = 28 + Math.floor(Math.random() * 15);
    const rawAvg = Math.max(0.140, Math.min(0.450, 0.255 + (avgStat * condMod - 55) * 0.004 + (Math.random() * 0.12 - 0.06)));
    const h = Math.round(ab * rawAvg);
    const hr = Math.max(0, Math.round(((player.stats.power || 45) - 40) * 0.08 + Math.random() * 2.5 - 0.5));
    const avgStr = (h / ab).toFixed(3).replace(/^0/, "");
    stAvgVal = h / ab;
    greatCamp = stAvgVal >= 0.305 || (hr >= 3 && stAvgVal >= 0.250);
    stSummary = `${ab}打数${h}安打 打率${avgStr} ${hr}本塁打`;
  }

  let makeRosterProb = curLevel === "3A" ? 0.14 : 0.04;
  if (isInvitedNri) makeRosterProb += 0.08;
  if (greatCamp) makeRosterProb += 0.16;
  if (!player.isPitcher && stAvgVal >= 0.235 && (
    (player.posKey !== "DH" && (player.stats?.defense || 0) >= 70) ||
    (player.stats?.speed || 0) >= 72 ||
    (typeof getSubPositions === "function" && getSubPositions(player).length >= 2)
  )) {
    makeRosterProb += 0.10;
  }
  if (avgStat >= 64) makeRosterProb += 0.08;
  if (player.mlbDraftRound && player.mlbDraftRound <= 2 && curLevel !== "R" && curLevel !== "1A") makeRosterProb += 0.06;
  if (curLevel === "2A" && avgStat < 64) makeRosterProb *= 0.25;
  if (typeof getMlbTeamProfile === "function") {
    const tmProfSt = getMlbTeamProfile(player.teamKey, player);
    if (tmProfSt.phase === "SELLER") makeRosterProb += 0.05;
    else if (tmProfSt.phase === "BUYER") makeRosterProb -= 0.10;
  }
  if (!player.mlbHasReached40Man) {
    makeRosterProb *= avgStat >= 68 ? 0.85 : 0.65;
    if (!greatCamp && avgStat < 62) makeRosterProb *= 0.50;
  }
  makeRosterProb = Math.max(0.02, Math.min(0.46, makeRosterProb));
  if (!player.mlbHasReached40Man && curLevel !== "3A") {
    makeRosterProb = 0;
  } else if (!player.mlbHasReached40Man && typeof isNpbUnprovenForMlb3A === "function" && isNpbUnprovenForMlb3A(player)) {
    makeRosterProb = 0;
  } else if (!player.mlbHasReached40Man && (player.age || 25) <= 19) {
    makeRosterProb = (avgStat >= 68 && greatCamp && curLevel === "3A")
      ? Math.min(0.15, makeRosterProb * 0.35)
      : 0;
  }

  if (Math.random() < makeRosterProb) {
    const isFirstMajorSt = !player._firstMlbHighlightRecorded;
    player.mlbRosterStatus = "MAJOR";
    if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
    player.mlbHasReached40Man = true;
    player._firstMlbHighlightRecorded = true;
    player.mlbMinorLevel = "3A";
    player.mlbYearsAtCurrentLevel = 1;
    if (player.mlbContractType === "MINOR_INVITE") {
      player.mlbContractType = "SPLIT_CONTRACT";
    }
    player.mlbHasMinorOptOut = false;
    player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
    updateMLBSplitEffectiveSalary();
    player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
    player.managerTrust = Math.min(75, (player.managerTrust || 48) + 12);
    const msg = `スプリングトレーニング（オープン戦）で【${stSummary}】の快進撃を見せ、${curTeamName}の開幕メジャー26人枠（40人枠入り）を勝ち取りました！！\nメジャー昇格に伴い契約条件がメジャー年俸（${formatMoney(player.salary)}円）へ切り替わりました。`;
    recordCareerHighlight(`🌴 スプリングトレーニングでの活躍（${stSummary}）により、開幕メジャー26人枠を掴み取る！`);
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight(
        isFirstMajorSt ? "念願の初MLB昇格・開幕メジャー入りを掴む" : "スプリングトレーニングを経て開幕メジャー枠を獲得",
        { month: 3, priority: isFirstMajorSt ? "S" : "A", type: "promotion" }
      );
    }
    player._openingCampSummary = {
      icon: "🌴",
      tone: "good",
      title: `スプリングトレーニング：開幕メジャー26人枠奪取！（${curTeamName}）`,
      text: `OP戦【${stSummary}】の活躍で開幕メジャー昇格（年俸${formatMoney(player.salary)}円）。`
    };
    return "";
  }

  // 招待選手が開幕枠漏れした場合、オプトアウト条項かつ実績・年齢があれば開幕直前オプトアウトの選択が可能
  const canPreSeasonOptOut = player.mlbContractType === "MINOR_INVITE" && player.mlbHasMinorOptOut !== false && ((player.age || 25) >= 27 || avgStat >= 60);
  if (canPreSeasonOptOut) {
    const campChoice = await triggerEvent({
      title: "🌴 スプリングトレーニング終了・開幕3A通告",
      policyKey: "mlb_roster_rules",
      forceShow: true,
      text: `オープン戦成績は【${stSummary}】でした。\n${curTeamName}の開幕26人枠には入れず、3A開幕を告げられました。\n\nこのまま${curTeamName}傘下3Aで昇格を待つか、開幕直前の契約解除（オプトアウト）を申し入れて他球団・NPBへ新天地を求めるかを選択できます。`,
      choices: [
        { label: `⚾ ${curTeamName}傘下3Aで開幕を迎え、昇格を目指す`, value: "stay" },
        { label: "🔥 開幕直前オプトアウトを行使して他球団・NPBを探す", value: "optout" }
      ]
    });
    if (campChoice === "optout") {
      const res = await startMLBChallenge("MLB マイナーFA", null, []);
      if (res.moved) {
        player._openingCampSummary = {
          icon: "🌴",
          tone: "special",
          title: `スプリングトレーニング後・オプトアウト移籍`,
          text: `OP戦【${stSummary}】を経て開幕直前オプトアウトを行使し、新天地へ移籍しました。`
        };
        return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>🌴 【開幕直前オプトアウト移籍】</b>（OP戦: ${stSummary}）<br>${res.log}</div>`;
      }
      const npbLog = await returnToNPBFromMLB(true);
      player._openingCampSummary = {
        icon: "🌴",
        tone: "info",
        title: `スプリングトレーニング後・オプトアウト`,
        text: `OP戦【${stSummary}】を経てオプトアウトを行使し、次の進路を選択しました。`
      };
      return `<div style="background:#fffaf0; color:#744210; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #dd6b20;"><b>🌴 【開幕直前オプトアウト】</b><br>他球団オファーはなく、次の進路を選択しました。</div>` + npbLog;
    }
  }
  // 開幕から2〜3週間だけ3A待機させる「サービスタイム操作」イベント（ST1年未満の超有望株）
  const srvYearsSt = typeof getMlbServiceYears === "function" ? getMlbServiceYears(player) : 0;
  if (curLevel === "3A" && srvYearsSt < 1 && avgStat >= 62 && player.mlbContractType !== "MINOR_INVITE" && Math.random() < 0.42) {
    player._mlbStManipulationCallupG = 14 + Math.floor(Math.random() * 7); // 4月中旬（14〜20試合目）昇格
    player._openingCampSummary = {
      icon: "⏳",
      tone: "warn",
      title: `スプリングトレーニング：サービスタイム操作（開幕3A待機）`,
      text: `OP戦【${stSummary}】。FA権引き延ばし策により開幕は3A待機（4月中旬にメジャー昇格予定）。`
    };
    return "";
  }
  player._openingCampSummary = {
    icon: "🌴",
    tone: "normal",
    title: `スプリングトレーニング終了（${curLevel}スタート）`,
    text: `OP戦【${stSummary}】を経て、傘下${curLevel}から開幕を迎えます。`
  };
  return "";
}

/**
 * NPB春季キャンプ「S班／1軍（A班）／2軍（B班）」振り分け＆オープン戦サバイバル判定。
 * @param {boolean} [skipEvent=false]
 * @returns {Promise<string>}
 */
async function checkNpbSpringCamp(skipEvent = false) {
  if (!player || player.leagueMode !== "NPB") return "";
  if (player.pendingNpbReturnNextYear || player.pendingDirectMlbNpbDraft) return "";

  const teamName = typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey).name : "所属球団";
  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) {
    player._npbIsFirstTeam = false;
    player._npbRosterLockGames = 7;
    player._openingCampSummary = {
      icon: "🩹",
      tone: "warn",
      title: "NPB春季キャンプ：リハビリ組（開幕2軍スタート）",
      text: `${teamName}のキャンプは故障・リハビリ調整組として別メニューで消化（オープン戦欠場）。`
    };
    return "";
  }

  const isP = Boolean(player.isPitcher);
  const ovr = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50);
  const rankInfo = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player) : { tier: "C" };
  const rankTier = rankInfo.tier || "C";
  const age = player.age || 25;
  const proYr = player.proYear || 1;
  const dRank = Number(player.draftRank);
  const hasDraftRank = !isNaN(dRank) && dRank >= 1 && dRank <= 8;
  const bgText = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? String(amateur.backgroundHistory) : "";
  const isHighSchool = bgText === "高卒" || (bgText.includes("高卒") && !bgText.includes("大卒") && !bgText.includes("社会人") && !bgText.includes("独立"));
  const isForeignNpb = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");

  const histList = Array.isArray(player.history) ? player.history : [];
  const prevHist = histList.length > 0 ? histList[histList.length - 1] : null;
  const prevS1 = prevHist && prevHist.stats1 ? prevHist.stats1 : null;
  const hadPrev1stTeam = Boolean(prevS1 && (isP ? ((prevS1.g || 0) >= 15 || (prevS1.ipOuts || 0) >= 90) : ((prevS1.g || 0) >= 35 || (prevS1.ab || 0) >= 80)));
  const prevRegular1st = Boolean(prevS1 && (isP ? ((prevS1.g || 0) >= 30 || (prevS1.ipOuts || 0) >= 240) : ((prevS1.g || 0) >= 85 || (prevS1.ab || 0) >= 260)));

  const c1 = player.career1 || {};
  const hasRichCareer = isP
    ? ((c1.w || 0) >= 80 || ((c1.sv || 0) + (c1.hld || 0)) >= 120 || (c1.ipOuts || 0) >= 3000 || (player.totalTitles || 0) >= 2)
    : ((c1.h || 0) >= 1000 || (c1.g || 0) >= 1000 || (player.totalTitles || 0) >= 2);

  let campGroup = "B";
  let groupLabel = "2軍キャンプ（B班）";
  let groupReason = "";

  if (player.isIkusei) {
    campGroup = "B";
    groupLabel = "2軍キャンプ（B班）";
    groupReason = "育成契約選手として2軍キャンプ（B班）で実戦力と基礎を磨きました。";
  } else if (age >= 33 && (rankTier === "SS" || rankTier === "S" || (rankTier === "A" && hasRichCareer))) {
    campGroup = "S";
    groupLabel = "S班（ベテラン一任調整）";
    groupReason = `球界格${rankTier}・${age}歳の主力として「S班」に振り分けられ、調整を一任されました。`;
  } else if (player._nextSpringCampBoost) {
    campGroup = "A";
    groupLabel = "1軍キャンプ（A班）";
    groupReason = "前年の2軍タイトル獲得の実績が評価され、春季キャンプ1軍（A班）に抜擢されました！";
  } else if (proYr === 1) {
    if (hasDraftRank && dRank <= 2) {
      campGroup = "A";
      groupLabel = "1軍キャンプ（A班）";
      groupReason = `ドラフト${dRank}位ルーキーとして1軍キャンプ（A班）へ抜擢されました！`;
    } else if (player.isGenius || ovr >= 54 || isForeignNpb) {
      campGroup = "A";
      groupLabel = "1軍キャンプ（A班）";
      groupReason = isForeignNpb
        ? "新助っ人戦力として1軍キャンプ（A班）スタートとなりました。"
        : "高い即戦力評価を受け、新人ながら1軍キャンプ（A班）に抜擢されました！";
    } else {
      campGroup = "B";
      groupLabel = "2軍キャンプ（B班）";
      groupReason = isHighSchool
        ? "高卒ルーキーとして2軍キャンプ（B班）でじっくり体づくりからスタートします。"
        : "2軍キャンプ（B班）スタートからオープン戦での1軍合流を狙います。";
    }
  } else if (isHighSchool && proYr <= 2 && !player.isGenius && ovr < 58 && !hadPrev1stTeam) {
    campGroup = "B";
    groupLabel = "2軍キャンプ（B班）";
    groupReason = `高卒${proYr}年目の育成方針により、2軍キャンプ（B班）で土台作りに励みました。`;
  } else if (
    ["SS", "S", "A"].includes(rankTier) ||
    ovr >= 56 ||
    hadPrev1stTeam ||
    isForeignNpb ||
    Boolean(player.activeDraftBoost) ||
    ((player.managerTrust || 50) >= 60 && ovr >= 50)
  ) {
    campGroup = "A";
    groupLabel = "1軍キャンプ（A班）";
    if (["SS", "S", "A"].includes(rankTier) || prevRegular1st) {
      groupReason = "1軍主力として堂々の1軍キャンプ（A班）スタート。";
    } else if (hadPrev1stTeam) {
      groupReason = "前年の1軍出場実績が評価され、1軍キャンプ（A班）に振り分けられました。";
    } else if (ovr >= 56) {
      groupReason = "高い総合能力が評価され、1軍キャンプ（A班）メンバー入りを果たしました。";
    } else {
      groupReason = "首脳陣の期待を受け、1軍キャンプ（A班）で開幕1軍枠を争います。";
    }
  } else if (
    !player.isIkusei && ((player.stats.speed || 0) >= 72 || (player.posKey !== "DH" && (player.stats.defense || 0) >= 72) || (typeof getSubPositions === "function" && getSubPositions(player).length >= 2 && ovr >= 48)) && Math.random() < 0.75
  ) {
    campGroup = "A";
    groupLabel = "1軍キャンプ（A班）";
    groupReason = "俊足・守備・複数ポジションという一芸が評価され、1軍キャンプ（A班）に抜擢されました。";
  } else {
    campGroup = "B";
    groupLabel = "2軍キャンプ（B班）";
    groupReason = "前年控え・低迷組として2軍キャンプ（B班）から這い上がりを期す春となりました。";
  }

  let sCampNote = "";
  if (campGroup === "S") {
    const beforeCondIdx = typeof player.conditionIdx === "number" ? player.conditionIdx : 2;
    player.conditionIdx = Math.max(0, beforeCondIdx - 1);
    player._npbSpringSCampInjuryGuard = true;
    const condNameNow = (typeof conditionData !== "undefined" && conditionData[player.conditionIdx]) ? conditionData[player.conditionIdx].name : "好調";
    sCampNote = `ベテラン一任調整によりコンディション上昇（${condNameNow}）＆今季ケガリスク軽減！`;
  }

  const keys = getStatKeys(isP);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / Math.max(1, keys.length);
  const condMod = (typeof conditionData !== "undefined" && conditionData[player.conditionIdx]) ? conditionData[player.conditionIdx].mod : 1.0;

  let opPerfLine = "";
  let isGreatOp = false;
  let isPoorOp = false;

  if (isP) {
    const g = campGroup === "S" ? (3 + Math.floor(Math.random() * 2)) : (4 + Math.floor(Math.random() * 4));
    const isStarter = (player.pitcherRole || "SP") === "SP";
    const ip = isStarter
      ? (campGroup === "S" ? (9 + Math.floor(Math.random() * 5)) : (11 + Math.floor(Math.random() * 8)))
      : (4 + Math.floor(Math.random() * 5));
    const rawEra = Math.max(0.00, Math.min(7.80, 3.45 - (avgStat - 50) * 0.095 - (condMod - 1.0) * 4.2 + (Math.random() * 2.8 - 1.4)));
    const eraStr = rawEra.toFixed(2);
    const kBase = ((player.stats.velocity || 50) + (player.stats.breaking || 50)) / 2;
    const so = Math.max(2, Math.round(ip * (0.78 + Math.max(0, kBase - 48) * 0.015 + (Math.random() * 0.25 - 0.10))));
    opPerfLine = `オープン戦 ${g}登板 ${ip}回 防御率${eraStr} ${so}奪三振`;
    isGreatOp = rawEra <= 1.80 || (rawEra <= 2.35 && so >= ip);
    isPoorOp = rawEra >= 4.90;
  } else {
    const ab = campGroup === "S" ? (22 + Math.floor(Math.random() * 12)) : (campGroup === "A" ? (30 + Math.floor(Math.random() * 15)) : (20 + Math.floor(Math.random() * 14)));
    const rawAvg = Math.max(0.110, Math.min(0.440, 0.245 + (avgStat - 50) * 0.0045 + (condMod - 1.0) * 0.35 + (Math.random() * 0.13 - 0.065)));
    const hits = Math.max(0, Math.min(ab, Math.round(ab * rawAvg)));
    const avgVal = ab > 0 ? hits / ab : 0;
    const avgStr = avgVal.toFixed(3).replace(/^0/, "");
    const hr = Math.max(0, Math.round(((player.stats.power || 45) - 42) * 0.075 + (condMod - 1.0) * 4.0 + Math.random() * 2.4 - 0.6));
    opPerfLine = `オープン戦 ${ab}打数${hits}安打 打率${avgStr} ${hr}本塁打`;
    isGreatOp = (avgVal >= 0.320 && hits >= 7) || (hr >= 3 && avgVal >= 0.250)
      || ((player.stats.speed || 0) >= 70 && avgVal >= 0.250)
      || (player.posKey !== "DH" && (player.stats.defense || 0) >= 70 && avgVal >= 0.235);
    isPoorOp = (avgVal <= 0.185 && hr === 0) || (avgVal < 0.205 && (player.stats.defense || 50) < 62 && hr === 0);
  }

  let outcomeLabel = "";
  let outcomeDetail = "";
  let cardBg = "#f8fafc";
  let cardColor = "#334155";
  let cardBorder = "#64748b";
  let alertData = null;

  if (campGroup === "S") {
    player._npbIsFirstTeam = true;
    player._npbRosterLockGames = 24;
    outcomeLabel = "開幕1軍確約";
    outcomeDetail = `${sCampNote} マイペース調整を経て開幕1軍へ合流します。`;
    cardBg = "#fffbeb";
    cardColor = "#92400e";
    cardBorder = "#d97706";
  } else if (campGroup === "A") {
    const isLockedMainstay = ["SS", "S"].includes(rankTier) || prevRegular1st || ovr >= 62 || (player.managerTrust || 50) >= 72;
    const isBubbleA = !isLockedMainstay;
    if (isBubbleA && isPoorOp && Math.random() < (ovr < 54 ? 0.68 : 0.48)) {
      player.managerTrust = Math.max(0, (player.managerTrust || 50) - 6);
      player._npbIsFirstTeam = false;
      player._npbRosterLockGames = 7;
      outcomeLabel = "開幕直前の2軍落ち通告";
      outcomeDetail = "A班当落線上でオープン戦の不振が響き、開幕直前に2軍降格を言い渡されました（監督信頼度-6）。";
      cardBg = "#fff5f5";
      cardColor = "#9b2c2c";
      cardBorder = "#e53e3e";
      alertData = {
        title: "📉 【NPBオープン戦】開幕直前の2軍落ち通告",
        text: `${teamName}の1軍キャンプ（A班）で勝負を懸けましたが、オープン戦での不振（${opPerfLine}）が響き、開幕直前に無念の2軍降格を通告されました…（監督信頼度-6）。\n\n2軍で結果を残し、最短での1軍昇格を目指します！`,
        btn: "2軍から這い上がる"
      };
    } else {
      player._npbIsFirstTeam = true;
      player._npbRosterLockGames = isLockedMainstay ? 20 : 12;
      outcomeLabel = "開幕1軍メンバー入り";
      outcomeDetail = proYr === 1
        ? "新人ながら1軍キャンプ（A班）完走＆オープン戦を乗り切り、堂々の開幕1軍切符を掴み取りました！"
        : "1軍キャンプ（A班）を完走し、開幕1軍メンバーとしてシーズン開幕を迎えます。";
      cardBg = "#eff6ff";
      cardColor = "#1e40af";
      cardBorder = "#2563eb";
      if (proYr === 1) {
        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight(`🌸 新人ながら春季キャンプA班抜擢＆オープン戦を経て開幕1軍入り！（${opPerfLine}）`);
        }
        alertData = {
          title: "🌸 【NPB春季キャンプ】新人A班抜擢 ➔ 開幕1軍！",
          text: `${groupReason}\n${opPerfLine}の結果を残し、ルーキーながら開幕1軍メンバー入りを勝ち取りました！`,
          btn: "プロ1年目の開幕へ！"
        };
      }
    }
  } else {
    if (!player.isIkusei && isGreatOp && Math.random() < (ovr >= 52 ? 0.72 : 0.45)) {
      player.managerTrust = Math.min(100, (player.managerTrust || 50) + 8);
      player._npbIsFirstTeam = true;
      player._npbRosterLockGames = 10;
      outcomeLabel = "途中1軍合流 ➔ 逆転開幕1軍！";
      outcomeDetail = "B班スタートからオープン戦での猛アピールで途中1軍合流を果たし、逆転で開幕1軍を勝ち取りました！（監督信頼度+8）";
      cardBg = "#f0fff4";
      cardColor = "#276749";
      cardBorder = "#38a169";
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🔥 春季キャンプB班から途中1軍合流を果たし、逆転で開幕1軍入り！（${opPerfLine}）`);
      }
      alertData = {
        title: "🔥 【NPBオープン戦】B班から逆転開幕1軍！！",
        text: `2軍キャンプ（B班）スタートながらオープン戦で圧巻のアピール（${opPerfLine}）を見せ、キャンプ終盤に途中1軍合流！\n見事、逆転で開幕1軍メンバー入りを勝ち取りました！（監督信頼度+8）`,
        btn: "開幕1軍で暴れる！"
      };
    } else {
      player._npbIsFirstTeam = false;
      player._npbRosterLockGames = 7;
      outcomeLabel = player.isIkusei ? "開幕2軍（育成）スタート" : "開幕2軍スタート";
      outcomeDetail = player.isIkusei
        ? "2軍での実戦を積み重ね、まずは支配下選手登録を目指します。"
        : "2軍で結果を残して早期の1軍昇格チャンスを待ちます。";
      cardBg = "#f8fafc";
      cardColor = "#475569";
      cardBorder = "#94a3b8";
    }
  }

  if (player._npbIsFirstTeam && !player.isIkusei && !player._first1stTeamHighlightRecorded) {
    player._first1stTeamHighlightRecorded = true;
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight("春季キャンプを経てプロ初の開幕1軍入りを掴む", { month: 3, priority: "S", type: "promotion" });
    }
  }
  const campTone = (campGroup === "A" && !player._npbIsFirstTeam)
    ? "warn"
    : ((campGroup === "B" && player._npbIsFirstTeam) || campGroup === "S" ? "good" : (player._npbIsFirstTeam ? "info" : "normal"));
  player._openingCampSummary = {
    icon: "🏕️",
    tone: campTone,
    title: `NPB春季キャンプ：${groupLabel}（${outcomeLabel}）`,
    text: `${groupReason} ${opPerfLine} ➔ ${outcomeDetail}`
  };

  player._nextSpringCampBoost = false;
  return "";
}

/**
 * 中等症以上の怪我が未完治かどうかを判定する。
 * @param {object} [p=player]
 * @returns {boolean}
 */
function hasUnhealedModerateOrWorseInjury(p = player) {
  if (!p || (p.injuryGamesLeft || 0) <= 0) return false;
  if (p.injurySeverity) return p.injurySeverity !== "LIGHT";
  return (p.injuryGamesLeft || 0) >= 15;
}

function applyTJRehabBonusIfReady() {
  if (!player) return "";
  const boostType = player.pendingRehabBoostType || (player.pendingTJRehabBonus ? "TJ" : "");
  player.pendingRehabBoostType = "";
  player.pendingTJRehabBonus = false;
  if (!boostType) return "";
  const s = player.stats || {};
  const age = player.age || 25;

  if (boostType === "TJ" && player.isPitcher) {
    if ((player.tjSurgeryCount || 1) >= 2 || age >= 31) return "";
    const prob = age <= 26 ? 0.40 : 0.18;
    if (Math.random() < prob) {
      const vUp = age <= 26 ? (2 + Math.floor(Math.random() * 3)) : (1 + Math.floor(Math.random() * 2));
      const bUp = age <= 26 ? (1 + Math.floor(Math.random() * 2)) : 0;
      s.velocity = Math.min(100, (s.velocity || 50) + vUp);
      if (bUp > 0) s.breaking = Math.min(100, (s.breaking || 50) + bUp);
      if (player.potentials) {
        player.potentials.velocity = Math.max(player.potentials.velocity || 60, s.velocity);
        if (bUp > 0) player.potentials.breaking = Math.max(player.potentials.breaking || 60, s.breaking);
      }
      const statStr = bUp > 0 ? `球速+${vUp}・変化球+${bUp}` : `球速+${vUp}`;
      recordCareerHighlight(`🔥 トミー・ジョン手術の長期リハビリで肉体改造に成功！（${statStr}）`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`TJ長期リハビリを経てパワーアップ復活（${statStr}）`, { priority: "S", type: "promotion" });
      }
      return `🔥 【TJリハビリ覚醒！】 長期リハビリ中の徹底した肉体強化とフォーム見直しが結実し、復活を果たしました！（${statStr}）`;
    }
    return "";
  }

  if (boostType === "TJ_IB" && player.isPitcher) {
    if ((player.tjSurgeryCount || 1) >= 2 || age > 26) return "";
    if (Math.random() < 0.25) {
      const vUp = 1 + Math.floor(Math.random() * 2);
      s.velocity = Math.min(100, (s.velocity || 50) + vUp);
      if (player.potentials) player.potentials.velocity = Math.max(player.potentials.velocity || 60, s.velocity);
      recordCareerHighlight(`🔥 肘靭帯補強リハビリを経て復活！（球速+${vUp}）`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`肘手術リハビリを経て復活（球速+${vUp}）`, { priority: "S", type: "promotion" });
      }
      return `🔥 【リハビリ成功！】 計画的な筋力強化とフォーム修正で出力が向上して復活しました！（球速+${vUp}）`;
    }
    return "";
  }

  if (boostType === "ELBOW_CLEAN" && player.isPitcher) {
    if (Math.random() < 0.30) {
      const pickVelo = Math.random() < 0.65;
      const vUp = pickVelo ? (1 + Math.floor(Math.random() * 2)) : 0;
      const bUp = pickVelo ? 0 : 1;
      if (vUp > 0) {
        s.velocity = Math.min(100, (s.velocity || 50) + vUp);
        if (player.potentials) player.potentials.velocity = Math.max(player.potentials.velocity || 60, s.velocity);
      }
      if (bUp > 0) {
        s.breaking = Math.min(100, (s.breaking || 50) + bUp);
        if (player.potentials) player.potentials.breaking = Math.max(player.potentials.breaking || 60, s.breaking);
      }
      const statStr = vUp > 0 ? `球速+${vUp}` : `変化球+${bUp}`;
      recordCareerHighlight(`✨ 肘クリーニング手術で痛みが消え、本来の出力を取り戻した！（${statStr}）`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`肘クリーニング明けで出力回復（${statStr}）`, { priority: "A", type: "promotion" });
      }
      return `✨ 【肘の痛み解消！】 遊離体・骨棘の除去により肘の可動域が改善し、本来のキレを取り戻しました！（${statStr}）`;
    }
    return "";
  }

  if (boostType === "ACL_BATTER" && !player.isPitcher) {
    if (age <= 28 && Math.random() < 0.20) {
      const pUp = 2 + Math.floor(Math.random() * 2);
      s.power = Math.min(100, (s.power || 50) + pUp);
      if (player.potentials) player.potentials.power = Math.max(player.potentials.power || 60, s.power);
      recordCareerHighlight(`🔥 膝ACL長期リハビリ中の徹底的な下半身強化で長打力が覚醒！（パワー+${pUp}）`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`ACL長期リハビリで下半身強化に成功（パワー+${pUp}）`, { priority: "S", type: "promotion" });
      }
      return `🔥 【リハビリ肉体改造！】 膝の長期リハビリ中に徹底したウエイト強化を行い、長打力がパワーアップして復活しました！（パワー+${pUp}）`;
    }
    return "";
  }

  return "";
}

function startRehabAssignment(tier = "MODERATE") {
  if (!player) return "";
  const isMajor = tier === "MAJOR";
  const isMlbMajor = player.leagueMode === "MLB" && player.mlbRosterStatus === "MAJOR";
  const rScale = typeof getInjuryDurationScale === "function" ? getInjuryDurationScale(player) : 1.0;
  // MLB CBA規定：ILマイナーリハビリ配属の上限は野手20日・投手30日（マイナー所属時は階層試合数比でスケーリング）
  const minG = isMlbMajor
    ? (player.isPitcher ? (isMajor ? 12 : 8) : (isMajor ? 8 : 6))
    : Math.max(4, Math.round((isMajor ? 15 : 10) * rScale));
  const maxG = isMlbMajor
    ? (player.isPitcher ? 30 : 20)
    : Math.max(minG + 2, Math.round((isMajor ? 45 : 24) * rScale));
  const baseG = isMlbMajor
    ? (player.isPitcher ? (isMajor ? 20 : 14) : (isMajor ? 14 : 10))
    : Math.max(minG, Math.round((isMajor ? 28 : 15) * rScale));
  player.rehabTier = isMajor ? "MAJOR" : "MODERATE";
  player.rehabMinGames = minG;
  player.rehabMaxGames = maxG;
  player.rehabBaseGames = baseG;
  player.rehabGamesElapsed = 0;
  player.rehabGamesLeft = baseG;
  player.pendingRehabGames = 0;
  player.pendingRehabTier = "";
  if (player.leagueMode === "MLB") {
    if (!Array.isArray(player.mlbMinorSeasonHistory)) player.mlbMinorSeasonHistory = [];
    if (!player.mlbMinorSeasonHistory.includes("3A")) player.mlbMinorSeasonHistory.push("3A");
  }
  const c2 = player.current2 || {};
  player.rehabStartStats = player.isPitcher
    ? { g: c2.g || 0, ipOuts: c2.ipOuts || 0, er: c2.er || 0, so: c2.so || 0 }
    : { g: c2.g || 0, ab: c2.ab || 0, h: c2.h || 0, bb: c2.bb || 0, hbp: c2.hbp || 0, sf: c2.sf || 0, tb: c2.tb || 0, hr: c2.hr || 0 };
  const isMlbILRehab = player.leagueMode === "MLB" && player.mlbRosterStatus === "MAJOR";
  const rehabZone = player.leagueMode === "MLB" ? "3A" : "2軍";
  const rangeTxt = `${minG}〜${maxG}試合`;
  if (isMlbILRehab) {
    return `🏥 【IL（故障者リスト）リハビリ開始】 マイナーオプション消費なしで3A実戦調整に入ります（成績に応じて${rangeTxt}）。`;
  }
  return `🩹 【${rehabZone}リハビリ開始】 実戦調整のため${rehabZone}出場に入ります（成績に応じて${rangeTxt}）。`;
}

function stepRehabAssignmentDay() {
  if (!player || (player.rehabGamesLeft || 0) <= 0) return "";
  player.rehabGamesElapsed = (player.rehabGamesElapsed || 0) + 1;
  const elapsed = player.rehabGamesElapsed;
  const isMlbRehab = player.leagueMode === "MLB";
  const isMajRehab = player.rehabTier === "MAJOR";
  const rScale = player.leagueMode === "JP_INDIE" ? (68 / 143) : 1.0;
  const minG = player.rehabMinGames || (isMlbRehab
    ? (player.isPitcher ? (isMajRehab ? 12 : 8) : (isMajRehab ? 8 : 6))
    : Math.max(4, Math.round((isMajRehab ? 15 : 10) * rScale)));
  const rawMaxG = player.rehabMaxGames || (isMlbRehab
    ? (player.isPitcher ? 30 : 20)
    : Math.max(minG + 2, Math.round((isMajRehab ? 45 : 24) * rScale)));
  // MLB CBA上限の厳格キャップ（投手最大30日・野手最大20日）
  const maxG = isMlbRehab ? Math.min(player.isPitcher ? 30 : 20, rawMaxG) : rawMaxG;
  const rawBaseG = player.rehabBaseGames || (isMlbRehab
    ? (player.isPitcher ? (isMajRehab ? 20 : 14) : (isMajRehab ? 14 : 10))
    : Math.max(minG, Math.round((isMajRehab ? 28 : 15) * rScale)));
  const baseG = Math.min(maxG, rawBaseG);

  let targetG = baseG;
  const c2 = player.current2 || {};
  const st = player.rehabStartStats || {};
  let perfNote = "";
  let reachedMlbPitchRehabCap = false;

  if (player.isPitcher) {
    const dIpOuts = Math.max(0, (c2.ipOuts || 0) - (st.ipOuts || 0));
    const dEr = Math.max(0, (c2.er || 0) - (st.er || 0));
    const dG = Math.max(0, (c2.g || 0) - (st.g || 0));
    if (isMlbRehab && (player.pitcherRole || "SP") === "SP" && dG >= 5) {
      reachedMlbPitchRehabCap = true;
    }
    if (dIpOuts >= 9 || dG >= 3) {
      const era = dIpOuts > 0 ? (dEr * 27) / dIpOuts : 3.50;
      if (era <= 2.00) {
        targetG = minG;
        perfNote = `防御率${era.toFixed(2)}の快投`;
      } else if (era <= 2.80) {
        targetG = Math.round((minG + baseG) / 2);
        perfNote = `防御率${era.toFixed(2)}の順調な仕上がり`;
      } else if (era >= 4.50) {
        targetG = maxG;
        perfNote = `防御率${era.toFixed(2)}と調整に苦戦`;
      } else if (era >= 3.60) {
        targetG = Math.round((baseG + maxG) / 2);
      }
    }
  } else {
    const dAb = Math.max(0, (c2.ab || 0) - (st.ab || 0));
    const dH = Math.max(0, (c2.h || 0) - (st.h || 0));
    const dBb = Math.max(0, (c2.bb || 0) - (st.bb || 0));
    const dHbp = Math.max(0, (c2.hbp || 0) - (st.hbp || 0));
    const dSf = Math.max(0, (c2.sf || 0) - (st.sf || 0));
    const dTb = Math.max(0, (c2.tb || 0) - (st.tb || 0));
    if (dAb >= 12) {
      const avg = dH / dAb;
      const denom = dAb + dBb + dHbp + dSf;
      const obp = denom > 0 ? (dH + dBb + dHbp) / denom : avg;
      const slg = dTb / dAb;
      const ops = obp + slg;
      if (ops >= 0.880 || avg >= 0.340) {
        targetG = minG;
        perfNote = `打率.${Math.round(avg * 1000).toString().padStart(3, "0")}・OPS ${ops.toFixed(3)}の絶好調`;
      } else if (ops >= 0.760 || avg >= 0.285) {
        targetG = Math.round((minG + baseG) / 2);
        perfNote = `打率.${Math.round(avg * 1000).toString().padStart(3, "0")}の好調`;
      } else if (ops < 0.580 && avg < 0.210) {
        targetG = maxG;
        perfNote = `打率.${Math.round(avg * 1000).toString().padStart(3, "0")}と復調途上`;
      } else if (ops < 0.660 && avg < 0.245) {
        targetG = Math.round((baseG + maxG) / 2);
      }
    }
  }

  targetG = Math.max(Math.min(minG, maxG), Math.min(maxG, targetG));
  if (elapsed >= targetG || elapsed >= maxG || reachedMlbPitchRehabCap) {
    player.rehabGamesLeft = 0;
    const rehabZone = player.leagueMode === "MLB" ? "3A" : "2軍";
    const noteSuffix = perfNote ? `（${perfNote}）` : "";
    const isMajorRehabDone = player.rehabTier === "MAJOR";
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight(
        isMajorRehabDone ? "大ケガからの長期リハビリを終え実戦復帰" : `${rehabZone}リハビリ調整を終え復帰`,
        { priority: isMajorRehabDone ? "S" : "A", type: "promotion" }
      );
    }
    if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("light_moderate_injury") && typeof pushGameToast === "function") {
      pushGameToast(`✨ ${rehabZone}リハビリ完了`, `${elapsed}試合の実戦調整を終え${noteSuffix}、1軍復帰が可能になりました！`);
    }
    return `✨ 【${rehabZone}リハビリ完了】 ${elapsed}試合の実戦調整を終え${noteSuffix}、1軍復帰が可能になりました！`;
  }
  player.rehabGamesLeft = Math.max(1, targetG - elapsed);
  return "";
}

function checkGrowth(isFarmDay = false, options = {}) {
  let results = { logs: [], upCount: 0, downCount: 0 };
  const declineOnly = Boolean(options && options.declineOnly);
  const seasonNorm = 143 / (typeof getSeasonGames === "function" ? getSeasonGames() : 143);
  const isP = Boolean(player.isPitcher);
  const statsKeys = getStatKeys(isP);
  const jpNames = isP
    ? { velocity: "速", control: "制", stamina: "ス", breaking: "変", recovery: "回", defense: "守" }
    : { contact: "ミ", power: "パ", eye: "眼", speed: "走", defense: "守", arm: "肩" };
  const phase = getAgePhase(player.age, player.growthCurve);
  
  const curveInfo = curveData[player.growthCurve] || curveData.normal;
  const effDeclineStart = typeof getEffectiveDeclineStartAge === "function"
    ? getEffectiveDeclineStartAge(player, curveInfo)
    : curveInfo.declineStart;
  let baseDeclineProb = 0;
  let declineYears = 0;

  if (player.age >= effDeclineStart) {
    declineYears = player.age - effDeclineStart;
    // 段階ジャンプを廃し、衰え年数に応じた滑らかな連続上昇曲線にする
    baseDeclineProb = 1.20 + declineYears * 0.58 + Math.pow(Math.max(0, declineYears - 4), 1.30) * 0.16;
  }

  const declineModifiers = isP
    ? { velocity: 1.45, stamina: 1.35, recovery: 1.15, breaking: 0.70, control: 0.45, defense: 0.85 }
    : { speed: 1.50, arm: 1.25, defense: 1.05, power: 1.00, contact: 0.85, eye: 0.50 };

  const techKeys = isP ? ["control", "breaking"] : ["eye", "contact", "defense"];
  const fastPhysKeys = isP ? ["velocity"] : ["speed"];
  const mildPhysKeys = isP ? ["stamina"] : ["defense", "arm"];

  // 金属疲労（通算のポジション負荷・投球回・登板数・連続高負荷年数）を 0.0〜1.0 で算出
  const c1Hist = player.career1 || {};
  const resGrade = player.injuryResilience || "B";
  const resFatigueScale = resGrade === "S" ? 0.72 : (resGrade === "A" ? 0.85 : (resGrade === "C" ? 1.15 : (resGrade === "D" ? 1.30 : 1.0)));
  let rawMetalFatigue = 0;
  if (isP) {
    const careerIp = (c1Hist.ipOuts || 0) / 3;
    const careerG = c1Hist.g || 0;
    const ipFatigue = Math.max(0, (careerIp - 1050) / 1250);
    const gFatigue = Math.max(0, (careerG - 320) / 330);
    const streakBonus = Math.min(0.30, ((player.spHighWorkloadStreak || 0) + (player.rpHighWorkloadStreak || 0)) * 0.10);
    rawMetalFatigue = Math.max(ipFatigue, gFatigue) + streakBonus;
  } else {
    const equivLoadG = (c1Hist.gC || 0) * 1.35
      + ((c1Hist.gSS || 0) + (c1Hist.g2B || 0)) * 1.05
      + (c1Hist.gOF || 0) * 0.65
      + (c1Hist.g3B || 0) * 0.60
      + (c1Hist.g1B || 0) * 0.35
      + (c1Hist.dhG || 0) * 0.15
      + ((c1Hist.sb || 0) + (c1Hist.batterCs || 0)) * 0.45;
    const gFatigue = Math.max(0, (equivLoadG - 850) / 1150);
    const streakBonus = Math.min(0.30, ((player.catcherHighWorkloadStreak || 0) + (player.miHighWorkloadStreak || 0)) * 0.10);
    rawMetalFatigue = gFatigue + streakBonus;
  }
  const convFatigueRelief = player._convertedToLowerLoad ? 0.85 : 1.0;
  const metalFatigue = Math.max(0, Math.min(1.0, rawMetalFatigue * resFatigueScale * convFatigueRelief));

  statsKeys.forEach(key => {
    const isPhysKey = fastPhysKeys.includes(key) || mildPhysKeys.includes(key);
    // 晩成・超晩成でも身体能力（走力・球速は最大3年、守備・肩・スタミナは最大2年前倒し）は技術より先に衰え始め、
    // さらに通算の金属疲労が大きい選手（捕手・二遊間の長期出場や大量投球）は追加で1〜2年前倒し（下限30歳）
    let statDeclineStart = effDeclineStart;
    if (isPhysKey) {
      if (effDeclineStart >= 34) {
        if (fastPhysKeys.includes(key)) {
          statDeclineStart = Math.max(33, effDeclineStart - 3);
        } else {
          statDeclineStart = Math.max(33, effDeclineStart - 2);
        }
      }
      if (metalFatigue >= 0.45) {
        const fatigueShift = metalFatigue >= 0.80 ? 2 : 1;
        statDeclineStart = Math.max(30, statDeclineStart - fatigueShift);
      }
    }
    const isPrePhysDecline = isPhysKey && player.age >= statDeclineStart && player.age < effDeclineStart;
    const preFatigueMult = isPhysKey ? (1.0 + metalFatigue * (isPrePhysDecline ? 0.70 : 0.28)) : 1.0;
    const statBaseDeclineProb = isPrePhysDecline
      ? ((fastPhysKeys.includes(key) && !isP ? 0.95 : 0.80) + (player.age - statDeclineStart) * 0.42) * preFatigueMult
      : baseDeclineProb * preFatigueMult;

    if (!declineOnly && player.stats[key] < player.potentials[key]) {
      let lowStatBonus = player.stats[key] < 50 ? (50 - player.stats[key]) * 0.1 : 0; 
      let talentBonus = (player.potentials[key] - 50) * 0.03; 
      const speedMult = player.growthSpeedMult || 1.0;
      let actualGrowthProb = (player.growthRates[key] + lowStatBonus + talentBonus) * phase.growthMulti * 0.68 * speedMult * seasonNorm;
      if (isPrePhysDecline) {
        actualGrowthProb *= 0.25; // 先行衰え期に入った身体能力の伸びを抑制
      }
      if (isP && key === "defense" && player.stats[key] >= 68) {
        actualGrowthProb *= 0.22;
      }
      if (isFarmDay && player.age <= 25) {
        actualGrowthProb *= 1.15;
      }
      const isInSanGun = isFarmDay && player.leagueMode === "NPB" && player.farmStep === "SAN_GUN";
      if (isInSanGun) {
        const sanGunCoreKeys = isP ? ["stamina", "velocity", "recovery"] : ["power", "arm", "speed"];
        const isMultiYearSanGun = (player.sanGunYears || 1) >= 2;
        const coreMult = isMultiYearSanGun ? 1.08 : 1.28;
        const otherMult = isMultiYearSanGun ? 1.02 : 1.15;
        actualGrowthProb *= sanGunCoreKeys.includes(key) ? coreMult : otherMult;
      } else if (!isP) {
        // 通常プロシーズン中は走力・肩力の自然成長を大幅抑制（先天性が高く強化練習期間外では伸びにくい）
        if (key === "speed") actualGrowthProb *= 0.30;
        else if (key === "arm") actualGrowthProb *= 0.42;
      }
      if (!isP && player.bats === "S" && (player.proYear || 1) <= 3 && ["contact", "power", "eye"].includes(key)) {
        actualGrowthProb *= 0.95; // 両打（スイッチ）プロ1〜3年目の習得負荷
      } else if (isP && (player.pitchForm || "THREE_QUARTER") === "THREE_QUARTER") {
        actualGrowthProb *= 1.01; // スリークォーターの成長バランス補正（微増）
      }
      if (typeof getProHiddenGrowthMultiplier === "function") {
        actualGrowthProb *= getProHiddenGrowthMultiplier(player);
      }
      if (Math.random() * 100 < actualGrowthProb) {
        player.stats[key] += 1;
        results.logs.push(`<span style="color: #2f855a;">↑${jpNames[key]}</span>`);
        results.upCount++;
      }
    }
    if (!declineOnly && phase.growthMulti <= 0 && player.age >= effDeclineStart && player.age <= effDeclineStart + 4) {
      // 衰退期前半（概ね30〜36歳）の技巧派シフト：身体能力は落ちても制球・変化球・選球眼・ミートは経験値で微増し得る
      const craftyKeys = isP ? ["control", "breaking"] : ["eye", "contact"];
      const curCraftyVal = player.stats[key] || 0;
      if (craftyKeys.includes(key) && curCraftyVal < 92) {
        const craftyRate = (0.35 + ((player.growthRates && player.growthRates[key]) || 1.0) * 0.08);
        const capScale = curCraftyVal >= 85 ? 0.35 : (curCraftyVal >= 78 ? 0.65 : 1.0);
        const craftyProb = craftyRate * capScale * seasonNorm;
        if (Math.random() * 100 < craftyProb) {
          player.stats[key] += 1;
          results.logs.push(`<span style="color: #0d9488;">↑${jpNames[key]}(巧)</span>`);
          results.upCount++;
        }
      }
    }
    
    if (statBaseDeclineProb > 0 && player.stats[key] > 15) {
      const pDefLoad = (!isP && posData[player.posKey]?.defLoad) ? posData[player.posKey].defLoad : 1.0;
      const loadDeclineMult = !isP ? (0.88 + (pDefLoad - 1.0) * 0.45) : 1.0;

      // 基礎の能力別衰え係数（走力・球速は早く、選球眼・制球は緩やか）と個人の衰えタイプ×成長型を乗算合成
      const baseStatMod = declineModifiers[key] || 1.0;
      const profileMod = player.declineProfile?.mods ? (player.declineProfile.mods[key] ?? 1.0) : 1.0;
      const curveDeclineMult = curveInfo.declineMult ?? 1.0;
      // 複合減衰倍率（declineMult × profileMod）に下限0.55を設け、超晩成×一発長打残存等の極端な残存暴走を防止
      const combinedProfileCurveMult = Math.max(0.55, profileMod * curveDeclineMult);
      let declineMod = Math.min(2.25, Math.max(0.12, baseStatMod * combinedProfileCurveMult));

      // 38歳以降の下限引き上げ（40歳以降のパワー・球速は残存型でも段階的に衰えを加速）
      const isPowerOrVelo = (!isP && key === "power") || (isP && key === "velocity");
      if (player.age >= 42) {
        declineMod = Math.max(isPowerOrVelo ? 0.88 : 0.65, declineMod);
      } else if (player.age >= 40) {
        declineMod = Math.max(isPowerOrVelo ? 0.68 : 0.45, declineMod);
      } else if (player.age >= 38) {
        declineMod = Math.max(0.30, declineMod);
      }

      const cliffMult = player.declineProfile?.type === "CLIFF_DROP"
        ? (declineYears <= 1 ? 0.50 : 1.55)
        : 1.0;

      const isIronCurve = player.growthCurve === "super_late";
      let ageAccelMult = player.age >= 36 ? 1.0 + (player.age - 35) * 0.10 : 1.0;
      if (isIronCurve && ageAccelMult > 1.0) {
        // 41歳までは超晩成の粘りを維持しつつ、42歳以降の超過分は通常以上の加齢加速を適用
        const cappedAge = Math.min(player.age, 41);
        const ironBaseAccel = 1.0 + Math.max(0, cappedAge - 35) * 0.10 * 0.72;
        const post41Extra = player.age > 41 ? (player.age - 41) * 0.14 : 0;
        ageAccelMult = ironBaseAccel + post41Extra;
      }

      const curStatVal = player.stats[key] || 0;
      // 能力が既に38以下・28以下まで低下している項目は衰え速度を漸近的に緩め、晩年の下限ベタ張りを防ぐ
      const lowStatTaper = curStatVal <= 28 ? 0.25 : (curStatVal <= 38 ? 0.55 : 1.0);
      let actualDeclineProb = statBaseDeclineProb * declineMod * (isPrePhysDecline ? 1.0 : cliffMult) * loadDeclineMult * ageAccelMult * seasonNorm * lowStatTaper;
      
      if (Math.random() * 100 < actualDeclineProb) {
        let dropVal = 1;
        if (curStatVal > 38) {
          if (declineYears >= 6) {
            dropVal = Math.random() < 0.25 ? 2 : 1;
          } else if (declineYears >= 4) {
            dropVal = Math.random() < 0.12 ? 2 : 1;
          }
        }
        const dropFloor = Math.min(20, curStatVal);
        player.stats[key] = Math.max(dropFloor, curStatVal - dropVal);
        results.logs.push(`<span style="color: #c53030;">↓${jpNames[key]}${dropVal > 1 ? dropVal : ''}</span>`);
        results.downCount++;
      }
    }
  });
  return results;
}

/**
 * 9月以降（残り約20%）のチーム状態（優勝/CS争い・当落線上・消化試合）を判定・取得する
 */
function ensureLateSeasonTeamState() {
  if (!player || !player.current1) return "";
  const seasonGames = getSeasonGames();
  const lateThreshold = Math.floor(seasonGames * 0.79);
  if ((player.current1.teamG || 0) < lateThreshold) return "";
  if (player.lateSeasonTeamState) return player.lateSeasonTeamState;

  const c1 = player.current1;
  let contrib = 0;
  if (player.isPitcher) {
    if ((c1.ipOuts || 0) >= 90) {
      const era = parseFloat(calcPitcherRates(c1).era);
      if (!isNaN(era)) contrib = (3.60 - era) * 4.5 + (c1.w || 0) * 0.35 + (c1.sv || 0) * 0.25;
    }
  } else {
    const pa = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    if (pa >= 160) {
      const ops = parseFloat(calcRates(c1).ops) || 0;
      contrib = (ops - 0.700) * 28;
    }
  }
  const prevRankBonus = player.lastTeamRank ? (3.5 - player.lastTeamRank) * 2.5 : 0;
  const score = 46 + Math.random() * 30 + prevRankBonus + Math.max(-6, Math.min(16, contrib));
  if (score >= 63) player.lateSeasonTeamState = "CONTENDING";
  else if (score >= 54) player.lateSeasonTeamState = "BUBBLE";
  else player.lateSeasonTeamState = "REBUILDING";
  return player.lateSeasonTeamState;
}

/**
 * 9月以降のチーム状況に応じた起用評価（evalScore）補正を返す
 */
function getLateSeasonEvalAdjustment(p, avgStat, isPitcher) {
  const state = ensureLateSeasonTeamState();
  if (!state || state === "BUBBLE") return 0;

  const proYr = p.proYear || 1;
  const age = p.age || 20;
  const c1 = p.current1 || {};
  const rankTier = getPlayerRankInfo(p).tier;

  if (state === "CPBL_FIRST_HALF_CLINCHED") {
    if (proYr <= 3 || age <= 24) return 8;
    if (age >= 29 || ["SS", "S", "A"].includes(rankTier)) return -6;
    return 0;
  }
  if (state === "REBUILDING") {
    if (proYr <= 3 || age <= 23) {
      return 10;
    }
    if (age >= 31 || ["SS", "S", "A"].includes(rankTier)) {
      let inTitleRace = false;
      if (isPitcher) {
        const era = parseFloat(calcPitcherRates(c1).era);
        inTitleRace = (c1.w || 0) >= 10 || (c1.sv || 0) >= 25 || (c1.hld || 0) >= 25 || (!isNaN(era) && era <= 2.70 && (c1.ipOuts || 0) >= 270);
      } else {
        const rates = calcRates(c1);
        const avg = parseFloat(rates.avg) || 0;
        inTitleRace = (avg >= 0.290 && (c1.ab || 0) >= 300) || (c1.hr || 0) >= 24 || (c1.rbi || 0) >= 75;
      }
      return inTitleRace ? -3 : -10;
    }
    return 0;
  }

  if (state === "CONTENDING") {
    const isExperienced = age >= 27 || ["SS", "S", "A"].includes(rankTier) || (p.managerTrust || 50) >= 70;
    if (isExperienced) return 5;
    if (proYr <= 2 && avgStat < 56) return -5;
  }
  return 0;
}

function determineAppearance() {
  if (player.leagueMode === "NPB_FARM_EXP") {
    return "DNP";
  }
  if (player.leagueMode === "JP_INDIE") {
    if ((player.rehabGamesLeft || 0) > 0) return "BENCH_1";
    if (player.isIndieTrainee) {
      return Math.random() < 0.42 ? "SUB" : "BENCH_1";
    }
    const sInd = player.stats || {};
    const avgInd = ((sInd.contact || 45) + (sInd.power || 45) + (sInd.eye || 45) + (sInd.speed || 45) + (sInd.defense || 45) + (sInd.arm || 45)) / 6;
    const indProfA = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(getTeamInfo(player.teamKey).name) : { reqShift: 0 };
    const adjInd = avgInd - (indProfA.reqShift || 0) + ((player.managerTrust || 50) - 50) * 0.15;
    if (adjInd >= 42) return Math.random() < 0.90 ? "START" : "BENCH_1";
    if (adjInd >= 36) return Math.random() < 0.68 ? "START" : "SUB";
    return Math.random() < 0.48 ? "SUB" : "BENCH_1";
  }
  if (player.leagueMode !== "MLB" && player.isIkusei) return "DNP";
  if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") return "DNP";
  if ((player.rehabGamesLeft || 0) > 0) return "DNP";
  const s = player.stats;
  const mStyle = player.managerStyle || "BALANCED";
  const batMult = mStyle === "OFFENSE" ? 1.10 : 1.0;
  const defSpdMult = mStyle === "DEFENSE" ? 1.12 : (mStyle === "OFFENSE" ? 0.92 : 1.0);
  const subPosMult = mStyle === "DEFENSE" ? 1.12 : 1.0;

  const battingScore = (s.contact * 1.2) + (s.power * 1.2) + (s.eye * 0.8);
  const avgStat = Math.floor((s.contact + s.power + s.eye + s.speed + s.defense + s.arm) / 6);
  const styledAvgStat = ((s.contact * batMult) + (s.power * batMult) + s.eye + (s.speed * defSpdMult) + (s.defense * defSpdMult) + s.arm) / 6;
  
  const eraU = typeof getEraUsageProfile === "function" ? getEraUsageProfile(player) : null;
  const normPosApp = resolveEvalPosKey(player);
  // 打力フロア：コンタクトが低い選手ほど守備・走塁の加点を逓減（昭和は守備専の下限が緩い）
  const specFloor = eraU ? eraU.batSpecFloor : 0.35;
  const specBatGate = Math.max(specFloor, Math.min(1, ((s.contact || 0) - 30) / 20));
  const isUpTheMiddle = ["C", "SS", "2B", "CF"].includes(normPosApp);
  const defEraMult = eraU ? (isUpTheMiddle ? eraU.batUpMidDefMult : eraU.batCornerDefMult) : 1.0;
  let evalScore = styledAvgStat
                  + (Math.max(0, s.contact - 60) * (eraU ? eraU.batContactW : 0.5) * batMult)
                  + (Math.max(0, s.power - 60) * (eraU ? eraU.batPowerW : 0.5) * batMult)
                  + ((eraU && eraU.batEyeW > 0) ? Math.max(0, (s.eye || 50) - (eraU.batEyeFloor || 62)) * eraU.batEyeW * batMult : 0)
                  + (normPosApp !== "DH" ? Math.max(0, s.defense - 62) * (isUpTheMiddle ? 0.50 : 0.35) * defSpdMult * defEraMult * specBatGate : 0)
                  + (Math.max(0, s.speed - 65) * 0.42 * defSpdMult * (eraU ? eraU.batSpeedMult : 1.0) * specBatGate)
                  + (normPosApp === "C" ? Math.max(0, (s.arm || 50) - 60) * 0.25 * defSpdMult * defEraMult * specBatGate : 0);
                  
  evalScore += (player.managerTrust - 50) * 0.25;
  evalScore += getManagerStyleAgeEvalBonus(player);
  const mlbBatPed = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player) : null;
  if (mlbBatPed && mlbBatPed.evalBonus > 0) evalScore += mlbBatPed.evalBonus;
  if ((player.leagueMode === "NPB" || player.leagueMode === "KBO") && (player.activeDraftBoost || (player.activeDraftBoostYears || 0) > 0)) {
    evalScore += 3.5; // 現役ドラフト・KBO2次ドラフト移籍初年度：出場機会優遇ブースト
  }
  const pRival = player.rivalRating || (player.leagueMode === "MLB" ? 68 : 54);
  const subList = getSubPositions(player);
  const subCount = subList.length;
  let rivalDiff = (56 - pRival) * 0.45;
  if (rivalDiff < 0 && subCount > 0) {
    rivalDiff *= (1 - Math.min(0.70, subCount * 0.35));
  }
  evalScore += Math.max(-10, Math.min(8, rivalDiff));
  if (subCount > 0) {
    evalScore += (subCount * 2.0 + (isSuperUtilityPlayer(player) ? 1.0 : 0)) * subPosMult * (eraU ? eraU.batSubPosMult : 1.0);
  }

  // 裏ランク（球界格）による「聖域・実績枠」vs「シビアな競争枠」補正（時代連動）
  const rankTier = getPlayerRankInfo(player).tier;
  const rankAppearBonus = { SS: 8, S: 6, A: 3, B: 0, C: -2, D: -5 };
  evalScore += (rankAppearBonus[rankTier] || 0) * (eraU ? eraU.rankAppearMult : 1.0);

  // プロ1〜5年目はドラフト順位による1軍起用（期待・育成枠）の差を反映（時代連動）
  if (player.leagueMode !== "MLB" && player.draftRank) {
    const draftBonusMap = { 1: 7, 2: 4, 3: 1, 4: -2, 5: -4, 6: -6, 7: -8, 8: -10 };
    const baseBonus = draftBonusMap[player.draftRank] || 0;
    const yearWeight = player.proYear <= 3 ? 1.0 : (player.proYear <= 5 ? 0.5 : 0);
    evalScore += baseBonus * yearWeight * (eraU ? eraU.draftBonusMult : 1.0);
  }
  if (player.leagueMode === "MLB" && typeof getMlbTeamProfile === "function") {
    const mlbTmProfA = getMlbTeamProfile(player.teamKey, player);
    const srvYA = typeof getMlbServiceYears === "function" ? getMlbServiceYears(player) : 0;
    if (mlbTmProfA.phase === "SELLER" && ((player.age || 25) <= 26 || srvYA <= 3)) {
      evalScore += 5.5; // 再建球団：若手に1軍（メジャー）出場機会を積極付与
    } else if (mlbTmProfA.phase === "BUYER" && avgStat < 66 && srvYA <= 1) {
      evalScore -= 2.5; // 優勝狙い球団：厚い選手層で若手の枠競争がシビア
    }
  }

  // 高卒1〜2年目は2軍での体づくりを優先（能力平均58以上の怪物を除く）
  if (player.leagueMode !== "MLB" && amateur && amateur.backgroundHistory === "高卒" && avgStat < 58) {
    if (player.proYear === 1) evalScore -= 12;
    else if (player.proYear === 2) evalScore -= 6;
  }

  // 26〜29歳で1軍実績が薄く能力が伸び悩んでいる中堅は若手枠から外れ起用競争が厳しくなる
  if (player.leagueMode !== "MLB" && (player.age || 20) >= 26 && (player.age || 20) <= 29 && avgStat < 55 && (player.career1?.g || 0) < 80) {
    evalScore -= (player.age >= 28 ? 5 : 3);
  }

  // 2軍成績による1軍昇格・降格評価（45打数以上・7段階）
  if (player.current2 && player.current2.ab >= 45) {
    const r2 = calcRates(player.current2);
    const avg2 = parseFloat(r2.avg) || 0;
    const ops2 = parseFloat(r2.ops) || 0;
    const isSpec2 = s.defense >= 70 || s.speed >= 72 || (isUpTheMiddle && s.defense >= 64);
    const penMul2 = (isSpec2 && ops2 >= 0.500) ? 0.5 : 1;
    if (avg2 >= 0.350 || ops2 >= 0.960) evalScore += 10;
    else if (avg2 >= 0.315 || ops2 >= 0.860) evalScore += 6;
    else if (avg2 >= 0.285 || ops2 >= 0.780) evalScore += 3;
    else if (avg2 >= 0.255 || ops2 >= 0.700) evalScore += 1;
    else if (avg2 < 0.200 && ops2 < 0.540) evalScore -= 10 * penMul2;
    else if (avg2 < 0.230 && ops2 < 0.620) evalScore -= 6 * penMul2;
    else if (avg2 < 0.250 && ops2 < 0.670) evalScore -= 2 * penMul2;
    const sb2A = player.current2.sb || 0;
    evalScore += (sb2A >= 18 ? 5 : (sb2A >= 10 ? 3 : 0)) * specBatGate;
    const uzr2A = player.current2.uzr || 0;
    if (normPosApp !== "DH" && (uzr2A >= 4.0 || (isUpTheMiddle && s.defense >= 68)) && ops2 >= 0.600) {
      evalScore += (uzr2A >= 7.0 ? 6 : 4) * specBatGate;
    }
  }
  evalScore += (player._farmMonthlyMvpPromoBonus || 0) + (player._farmKingPromoBonus || 0);

  // 1軍成績による残留・降格評価（40打数以上：サンプル数増加に伴い成績の比重を拡大＋低打率キャップ）
  let batterStartCap = null;
  let batterHrBenchKeepBoost = 0;
  let batterSevereSlumpUnlock = false;
  if (player.current1 && player.current1.ab >= 40) {
    const r1 = calcRates(player.current1);
    const avg1 = parseFloat(r1.avg) || 0;
    const ops1 = parseFloat(r1.ops) || 0;
    const ab1 = player.current1.ab || 0;
    const hr1 = player.current1.hr || 0;
    const teamG1 = Math.max(1, player.current1.teamG || 1);
    const isMLBApp = player.leagueMode === "MLB";
    const opsProtectLine = isMLBApp ? 0.760 : 0.720;
    const perfScale1 = ab1 >= 120 ? 1.45 : (ab1 >= 70 ? 1.25 : 1.00);
    const canOpsProtect = avg1 >= 0.210 || (ops1 >= 0.780 && avg1 >= 0.195);

    if (ops1 >= 0.900 || avg1 >= 0.320) evalScore += 11 * perfScale1;
    else if (ops1 >= 0.780 || avg1 >= 0.280) evalScore += 7 * perfScale1;
    else if (ops1 >= opsProtectLine && avg1 >= 0.200) evalScore += 4 * perfScale1;
    else if ((ops1 >= 0.700 && avg1 >= 0.200) || avg1 >= 0.255) evalScore += 2 * perfScale1;
    else if (ops1 < 0.560 && avg1 < 0.190) evalScore -= 14 * perfScale1;
    else if (ops1 < 0.630 && avg1 < 0.220) evalScore -= 9 * perfScale1;
    else if (ops1 < 0.680) evalScore -= 4 * perfScale1;

    if (ops1 >= opsProtectLine && canOpsProtect) {
      evalScore = Math.max(evalScore, 62);
    }
    // 低能力でも結果を出している主力・若手がレギュラーを奪える下支え
    if (ab1 >= 80 && (ops1 >= 0.840 || avg1 >= 0.305)) {
      evalScore = Math.max(evalScore, 67);
    }

    const protect1 = (isUpTheMiddle && s.defense >= 66) || s.defense >= 72 || s.speed >= 74;
    if (protect1 && ops1 >= 0.580 && ops1 < 0.680 && avg1 >= 0.190) {
      // 旧ペナルティ(.630-.679:-4 / .580-.629:-9)を軽減して打ち消す
      if (ops1 >= 0.630) evalScore += 4;
      else evalScore += 6;
    }

    // 60打数以降の低打率ペナルティ＆スタメン上限キャップ（NPB現場感覚寄りの起用抑制）
    if (ab1 >= 60) {
      const isLenientStyle = isMLBApp || mStyle === "OFFENSE";
      if (avg1 < 0.170) {
        if (ops1 < 0.750) {
          evalScore -= 16;
          batterStartCap = isLenientStyle ? 48 : 44;
        } else {
          evalScore -= 8;
          batterStartCap = isLenientStyle ? 56 : 52;
        }
      } else if (avg1 < 0.185) {
        if (ops1 < 0.730) {
          evalScore -= 12;
          batterStartCap = isLenientStyle ? 55 : 51;
        } else {
          evalScore -= 5;
          batterStartCap = isLenientStyle ? 61 : 57;
        }
      } else if (avg1 < 0.200) {
        if (ops1 < 0.750) {
          evalScore -= 7;
          batterStartCap = isLenientStyle ? 62 : 58;
        } else {
          evalScore -= 2;
          batterStartCap = isLenientStyle ? 66 : 62;
        }
      }
      if (batterStartCap !== null && protect1 && ops1 >= 0.600 && avg1 >= 0.175) {
        batterStartCap = Math.max(batterStartCap, 56);
      }
      // 一発のある大砲（極端な低打率・低OPSでなければ）は代打・一発枠として1軍ベンチに残りやすくする
      const hasHrThreat = hr1 >= Math.max(8, Math.round(teamG1 * 0.15)) && ops1 >= 0.650 && avg1 >= 0.170;
      if (hasHrThreat && avg1 < 0.200) {
        batterHrBenchKeepBoost = 0.16;
      }
      if ((avg1 < 0.180 && ops1 < 0.600) || (avg1 < 0.195 && ops1 < 0.560) || (avg1 < 0.170 && ops1 < 0.680)) {
        batterSevereSlumpUnlock = true;
      }
    }

    const uzr1 = player.current1.uzr || 0;
    if (normPosApp !== "DH") {
      if (uzr1 >= 5.0) evalScore += 5 * specBatGate;
      else if (uzr1 >= 2.5) evalScore += 3 * specBatGate;
    }
    const sb1 = player.current1.sb || 0;
    if (sb1 >= 15) evalScore += 5 * specBatGate;
    else if (sb1 >= 8) evalScore += 3 * specBatGate;
  }

  const teamInfo = getTeamInfo(player.teamKey);
  const isMLB = player.leagueMode === "MLB";
  if (isMLB && player.mlbRosterStatus === "MINORS") return "DNP";
  evalScore += getLateSeasonEvalAdjustment(player, avgStat, false);
  const isPacific = teamInfo.league === "P";
  const isInterleagueDH = (teamInfo.league === "C" && Math.random() < 0.15);
  const hasDH = (typeof isDhRuleActiveForPlayer === "function" ? isDhRuleActiveForPlayer(player) : (isMLB || isPacific)) || isInterleagueDH;

  let specialistSubBonus = 0;
  if (s.speed >= 70) {
    specialistSubBonus += Math.min(22, (s.speed - 68) * 0.90);
  }
  if (player.posKey !== "DH" && s.defense >= 68) {
    specialistSubBonus += Math.min(18, (s.defense - 66) * 0.75);
  }
  if (subCount > 0) {
    specialistSubBonus += Math.min(12, subCount * 5);
  }
  if (mStyle === "DEFENSE" && specialistSubBonus > 0) {
    specialistSubBonus = Math.min(28, specialistSubBonus * 1.10 + 2);
  }

  // NPB 1軍登録・抹消サイクル（昇格時は7〜24試合帯同、抹消後は7試合＝約10日間再登録不可）
  if (!isMLB) {
    if (batterSevereSlumpUnlock && (player._npbRosterLockGames || 0) > 2 && player._npbIsFirstTeam) {
      player._npbRosterLockGames = 2; // 深刻な不振時は24試合ロックを待たず早期再評価
    }
    if ((player._npbRosterLockGames || 0) > 0) {
      player._npbRosterLockGames--;
    } else {
      let regChance = 0;
      if (evalScore >= 66) regChance = 1.00;
      else if (evalScore >= 58) regChance = 0.88;
      else if (evalScore >= 50) regChance = 0.65;
      else if (evalScore >= 44) regChance = 0.28;
      else regChance = 0;
      if (batterHrBenchKeepBoost > 0 && regChance > 0) {
        regChance = Math.min(0.90, regChance + batterHrBenchKeepBoost);
      }
      if (specialistSubBonus >= 10 && evalScore >= 36) {
        const specRegBoost = specialistSubBonus >= 20 ? 0.55 : (specialistSubBonus >= 14 ? 0.42 : 0.28);
        regChance = Math.max(regChance, Math.min(0.82, specRegBoost + Math.max(0, evalScore - 40) * 0.02));
      }
      // KBO 9月拡大エントリ（28人→33人枠）による昇格チャンス拡大
      if (player.leagueMode === "KBO" && (player.current1?.teamG || 0) >= 115 && evalScore >= 42) {
        regChance = Math.min(1.0, regChance + 0.18);
      }
      // Ver 4.28: 複数年契約1年目（高年俸8000万以上・故障なし・OVR54以上）のフロント我慢起用補正
      const _ovrMy1B = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 55;
      const _isMultiYr1B = Boolean(player.isMultiYearContract)
        && (player.contractYearsLeft || 0) >= 2
        && ((player.multiYearContractTotalYears || 0) > 0
          ? (player.contractYearsLeft === player.multiYearContractTotalYears)
          : (player.contractYearsLeft >= 3))
        && (player.salary || 0) >= 8000
        && (player.injuryGamesLeft || 0) === 0
        && (player.rehabGamesLeft || 0) === 0
        && _ovrMy1B >= 54;
      if (_isMultiYr1B) {
        regChance = Math.max(regChance, 0.78);
      }
      const nextFirst = Math.random() < regChance;
      player._npbIsFirstTeam = nextFirst;
      if (nextFirst) {
        player._npbRosterLockGames = evalScore >= 66 ? 24 : (evalScore >= 54 ? (12 + Math.floor(Math.random() * 7)) : (7 + Math.floor(Math.random() * 6)));
      } else {
        player._npbRosterLockGames = 7; // 抹消後7試合（約10日間）は再登録不可
      }
    }
    if (!player._npbIsFirstTeam) {
      return "DNP";
    }
  }

  // スタメン用評価に低打率キャップを適用し、準レギュラー〜控え帯（42〜64）ではプラトーン起用を発動
  let gameEvalScore = batterStartCap !== null ? Math.min(evalScore, batterStartCap) : evalScore;
  if (!player.isPitcher && gameEvalScore >= 42 && gameEvalScore <= 64 && player.platoonProfile && player.platoonProfile.type && player.platoonProfile.type !== "BALANCED") {
    const oppStarterIsLeft = Math.random() < 0.30;
    const pType = player.platoonProfile.type;
    if (pType === "VS_L_GOOD") {
      gameEvalScore += oppStarterIsLeft ? 6 : -1.5;
    } else if (pType === "VS_L_WEAK") {
      gameEvalScore += oppStarterIsLeft ? -7 : 2.5;
    } else if (pType === "VS_R_GOOD") {
      gameEvalScore += oppStarterIsLeft ? -3.5 : 3.5;
    }
  }

  let start = 0, sub = 0;
  if (gameEvalScore >= 72)      { start = 92; sub = 6; }
  else if (gameEvalScore >= 60) {
    const t60 = (gameEvalScore - 60) / 12;
    start = Math.round(65 + t60 * 27);
    sub = Math.max(6, Math.round(25 - t60 * 19));
  } else if (gameEvalScore >= 50) {
    const t50 = (gameEvalScore - 50) / 10;
    start = Math.round(35 + t50 * 30);
    sub = Math.round(35 - t50 * 10);
  }
  else if (gameEvalScore >= 40) { start = 14; sub = 28; }
  else                          { start = 5;  sub = 20; }

  if (specialistSubBonus > 0) {
    if (player.leagueMode !== "MLB" && amateur && amateur.backgroundHistory === "高卒" && player.proYear === 1 && avgStat < 54) {
      specialistSubBonus *= 0.35;
    }
    if (player.managerTrust < 35) specialistSubBonus *= 0.7;
    const totalAppearCap = start >= 65 ? 88 : 82;
    sub = Math.min(Math.max(sub, totalAppearCap - start), sub + specialistSubBonus);
    if (specialistSubBonus >= 14 && !isMLB) sub = Math.max(sub, 32);
  }

  // 捕手（C）は体力負担が大きいため正捕手でも併用・休養日を設ける（年間スタメン100〜114試合・総出場112〜126試合目安）
  if (player.posKey === "C" && start > 35) {
    const catcherStartCap = gameEvalScore >= 76 ? 78 : (gameEvalScore >= 68 ? 74 : 68);
    const reducedStart = Math.min(catcherStartCap, Math.round(start * 0.84));
    const freedGames = Math.max(0, start - reducedStart);
    start = reducedStart;
    sub = Math.min(88 - start, sub + Math.round(freedGames * 0.35));
  } else if (player.posKey !== "C" && player.posKey !== "DH" && (player.age || 25) >= 34 && start > 45) {
    // ベテラン・高負荷ポジションの計画的休養日（代打・DH・ベンチ休養を増やす）
    const isHeavyDefPos = ["SS", "2B", "CF", "3B"].includes(normPosApp);
    let vetStartCap = 100;
    if ((player.age || 25) >= 38) vetStartCap = isHeavyDefPos ? 70 : 76;
    else if ((player.age || 25) >= 36) vetStartCap = isHeavyDefPos ? 77 : 83;
    else if (isHeavyDefPos) vetStartCap = 84;
    if (start > vetStartCap) {
      const freedVet = start - vetStartCap;
      start = vetStartCap;
      sub = Math.min(90 - start, sub + Math.round(freedVet * 0.45));
    }
  }

  const roll = Math.random() * 100;
  if (roll < start) {
    const isFirstBaseApp = normPosApp === "1B";
    const isCenterDefApp = ["2B", "SS", "CF", "C"].includes(normPosApp);
    const vetDhRestProb = isFirstBaseApp
      ? ((player.age || 25) >= 37 ? 0.18 : 0.10)
      : ((player.age || 25) >= 37 ? 0.35 : 0.20);
    const vetDhRest = (player.age || 25) >= 35 && battingScore >= 115 && Math.random() < vetDhRestProb;
    // 大ケガ・手術明けシーズンの強打野手はDH制リーグで保護起用（ヨルダン・アルバレス／近藤健介型）
    const isPostInjuryDhProtect = (Boolean(player.hadMajorInjuryForComeback) || Boolean(player._offseasonSurgeryApplied))
      && battingScore >= 115 && player.managerTrust >= 40;
    const injuryDhProtect = isPostInjuryDhProtect && Math.random() < 0.30;
    let lowDefDhProb = 0;
    if (battingScore >= 120 && player.managerTrust >= 40) {
      if (isFirstBaseApp) {
        if (s.defense < 35) lowDefDhProb = 0.65;
        else if (s.defense < 40) lowDefDhProb = 0.35;
      } else if (isCenterDefApp) {
        if (s.defense < 42) lowDefDhProb = 0.65;
        else if (s.defense < 46) lowDefDhProb = 0.38;
      } else {
        if (s.defense < 42) lowDefDhProb = 0.55;
        else if (s.defense < 48) lowDefDhProb = 0.28;
      }
    }
    if (hasDH && (player.posKey === "DH" || normPosApp === "DH" || vetDhRest || injuryDhProtect || (lowDefDhProb > 0 && Math.random() < lowDefDhProb))) {
      return "START_DH";
    }
    return "START";
  }
  if (roll < start + sub) {
    const prWeight = s.speed >= 68 ? (s.speed - 62) * 1.4 : 0;
    const defWeight = (player.posKey !== "DH" && (s.defense >= 66 || subCount > 0)) ? Math.max(8, (s.defense - 56) * 1.2 + subCount * 8) : 0;
    const phWeight = 18 + Math.max(0, (s.contact + s.power) / 2 - 48) * 0.9;
    const totalW = prWeight + defWeight + phWeight;
    const subRoll = Math.random() * totalW;
    if (subRoll < prWeight) return "PINCH_RUN";
    if (subRoll < prWeight + defWeight) return "DEFENSE_SUB";
    return "SUB";
  }
  // 1軍登録中のベンチ待機日（DNPで勝手に2軍へ落ちない）
  if (!isMLB && player._npbIsFirstTeam) {
    return "BENCH_1";
  }
  const baseBenchChance = evalScore >= 60 ? 85 : (evalScore >= 52 ? 55 : (specialistSubBonus >= 12 ? 45 : 0));
  const benchStayChance = Math.min(92, baseBenchChance + subCount * 15);
  if (benchStayChance > 0 && Math.random() * 100 < benchStayChance) {
    return "BENCH_1";
  }
  return "DNP"; 
}

/**
 * 2軍（ファーム）滞在日の野手出場判定（2軍スタメン・2軍途中出場・2軍ベンチ外/3軍練習）を返す。
 * 能力・年齢・そのシーズンの2軍成績（打率・OPS）に応じて2軍での出場機会が増減する。
 */
function getNpbSanGunLabel(p = player) {
  const yr = (p && typeof p.calendarYear === "number") ? p.calendarYear : 2026;
  if (yr < 2010) {
    return { short: "2軍練習組", full: "2軍練習組（体づくり専念）", badge: "2軍練習組" };
  }
  return { short: "3軍", full: "3軍・体づくり強化指定", badge: "3軍（体づくり）" };
}

function determineFarmBatterUsage() {
  const s = player.stats || {};
  if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
    return { type: "FARM_BENCH", atBats: 0 };
  }
  const avgStat = (s.contact + s.power + s.eye + s.speed + s.defense + s.arm) / 6;
  const c2 = player.current2 || {};
  const ab2 = c2.ab || 0;

  // 基礎スコア：能力と若さ（2軍は若手育成優先、ベテランや能力が低すぎる選手は出場枠が厳しくなる）
  let farmScore = avgStat + ((player.managerTrust || 40) - 40) * 0.20;
  if ((player.age || 20) <= 22) farmScore += 6;
  else if ((player.age || 20) >= 31) farmScore -= 8;
  else if ((player.age || 20) >= 27 && avgStat < 54) farmScore -= ((player.age || 20) >= 29 ? 6 : 4);
  if (player.isIkusei && player.ikuseiType !== "REHAB") farmScore -= 4;

  // 2軍での直近・今季成績による起用序列変動（20打数以上で判定開始）
  if (ab2 >= 20) {
    const r2 = calcRates(c2);
    const avg2 = parseFloat(r2.avg) || 0;
    const ops2 = parseFloat(r2.ops) || 0;
    const fastF = (s.speed || 0) >= 68 || (c2.sb || 0) >= 8;
    const goodDefF = (s.defense || 0) >= 66 || (c2.uzr || 0) >= 2.5;
    const penF = (fastF || goodDefF) ? 0.5 : 1;
    if (ops2 >= 0.850 || avg2 >= 0.320) farmScore += 16;
    else if (ops2 >= 0.740 || avg2 >= 0.275) farmScore += 8;
    else if (ops2 < 0.520 || avg2 < 0.185) farmScore -= 20 * penF;
    else if (ops2 < 0.610 || avg2 < 0.220) farmScore -= 11 * penF;
    else if (ops2 < 0.670) farmScore -= 4 * penF;
    if ((c2.sb || 0) >= 10 || (c2.uzr || 0) >= 3.5) farmScore += 6;
  }

  let startProb = 0;
  let subProb = 0;
  let atBats = 4;

  if (farmScore >= 58) {
    // 2軍の中軸・優先育成枠（ほぼ毎試合フル出場）
    startProb = 88;
    subProb = 8;
    atBats = Math.random() < 0.30 ? 5 : 4;
  } else if (farmScore >= 48) {
    // 2軍レギュラー格
    startProb = 68;
    subProb = 18;
    atBats = Math.random() < 0.75 ? 4 : 3;
  } else if (farmScore >= 38) {
    // 2軍控え・併用枠（成績不振や能力不足でスタメン機会が減少）
    startProb = 38;
    subProb = 27;
    atBats = 3;
  } else if (farmScore >= 28) {
    // 2軍ベンチ・3軍調整枠（代打中心・欠場多め）
    startProb = 16;
    subProb = 26;
    atBats = Math.random() < 0.5 ? 3 : 2;
  } else {
    // 2軍でも極度の不振（試合に出してもらえない状態）
    startProb = 6;
    subProb = 16;
    atBats = 2;
  }

  const roll = Math.random() * 100;
  if (roll < startProb) return { type: "FARM_START", atBats };
  if (roll < startProb + subProb) return { type: "FARM_SUB", atBats: Math.random() < 0.35 ? 2 : 1 };
  return { type: "FARM_BENCH", atBats: 0 };
}

/**
 * 投手の今季1軍成績（防御率・WHIP・サンプル数）と監督信頼度から、
 * 首脳陣の起用意欲ブースト（0.0〜1.0）を算出する。
 * @param {object} p
 * @returns {number}
 */
function getPitcherPerformanceUsageBoost(p = player) {
  if (!p || !p.isPitcher) return 0;
  const role = p.pitcherRole || "SP";
  const isSP = role === "SP";
  const c1 = p.current1 || {};
  const g1 = c1.g || 0;
  const ipOuts1 = c1.ipOuts || 0;
  const trust = typeof p.managerTrust === "number" ? p.managerTrust : 50;
  const ovr = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(p) : (typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 50);

  const evalPerfRates = (era, whip) => {
    if (isNaN(era)) return 0;
    const hasWhip = !isNaN(whip);
    if (isSP) {
      if (era <= 1.85 || (era <= 2.20 && hasWhip && whip <= 0.98)) return 1.0;
      if (era <= 2.20 || (hasWhip && whip <= 1.00 && era <= 3.20)) {
        return Math.min(1.0, Math.max(0.85, 0.85 + Math.max(0, 2.20 - era) * 0.25));
      }
      if (era <= 2.80) {
        return 0.55 + ((2.80 - era) / 0.60) * 0.25;
      }
      if (era <= 3.40) {
        return 0.25 + ((3.40 - era) / 0.60) * 0.20;
      }
      return 0;
    }
    if (era <= 1.45 || (era <= 1.80 && hasWhip && whip <= 0.90)) return 1.0;
    if (era <= 1.80 || (hasWhip && whip <= 0.95 && era <= 2.80)) {
      return Math.min(1.0, Math.max(0.85, 0.85 + Math.max(0, 1.80 - era) * 0.25));
    }
    if (era <= 2.50) {
      return 0.55 + ((2.50 - era) / 0.70) * 0.25;
    }
    if (era <= 3.20) {
      return 0.25 + ((3.20 - era) / 0.70) * 0.20;
    }
    return 0;
  };

  let seasonBoost = 0;
  if (ipOuts1 >= 3 && g1 >= 1 && typeof calcPitcherRates === "function") {
    const r1 = calcPitcherRates(c1);
    seasonBoost = evalPerfRates(parseFloat(r1.era), parseFloat(r1.whip));
  }

  const sampleWeight = (g1 === 0 || ipOuts1 < 3)
    ? 0
    : (isSP ? Math.min(1.0, Math.min(g1 / 3, ipOuts1 / 45)) : Math.min(1.0, Math.max(g1 / 6, ipOuts1 / 18)));

  // 十分なサンプル数で成績が平凡〜不振（SP防御率3.41以上 / RP防御率3.21以上）なら恩恵なし
  if (sampleWeight >= 0.7 && seasonBoost <= 0) {
    return 0;
  }

  let fallbackBoost = 0;
  if (sampleWeight < 1.0) {
    const hist = Array.isArray(p.history) ? p.history : [];
    let prevIpOuts = 0;
    let prevEr = 0;
    let prevH = 0;
    let prevBb = 0;
    let prevHbp = 0;
    let targetYear = null;
    for (let i = hist.length - 1; i >= 0; i--) {
      const h = hist[i];
      if (!h || !h.stats1 || (h.stats1.ipOuts || 0) <= 0) continue;
      if (targetYear === null) targetYear = h.year;
      if (h.year !== targetYear) break;
      prevIpOuts += h.stats1.ipOuts || 0;
      prevEr += h.stats1.er || 0;
      prevH += h.stats1.h || 0;
      prevBb += h.stats1.bb || 0;
      prevHbp += h.stats1.hbp || 0;
    }
    const minPrevOuts = isSP ? 45 : 30;
    if (prevIpOuts >= minPrevOuts && typeof calcPitcherRates === "function") {
      const pr = calcPitcherRates({ ipOuts: prevIpOuts, er: prevEr, h: prevH, bb: prevBb, hbp: prevHbp });
      const prevPerf = evalPerfRates(parseFloat(pr.era), parseFloat(pr.whip));
      fallbackBoost = prevPerf > 0 ? Math.min(0.75, prevPerf * 0.78) : 0;
    } else if (ovr >= 62 && trust >= 65) {
      fallbackBoost = 0.35;
    } else if (ovr >= 56 && trust >= 58) {
      fallbackBoost = 0.20;
    }
  }

  let combined = seasonBoost * sampleWeight + fallbackBoost * (1 - sampleWeight);
  if (combined <= 0) return 0;

  if (trust >= 65) {
    combined += Math.min(0.08, (trust - 65) * 0.0025);
  } else if (trust < 42 && seasonBoost < 0.55) {
    combined -= (42 - trust) * 0.006;
  }
  return Math.max(0, Math.min(1.0, combined));
}

/**
 * 投手の1試合単位での登板判定（1軍登板 / 2軍登板 / 休養・調整）を返す。
 * @returns {"PITCH_1" | "PITCH_2" | "REST_1" | "REST_2"}
 */
function determinePitcherAppearance() {
  if (player.leagueMode === "JP_INDIE") {
    if ((player.rehabGamesLeft || 0) > 0) return "REST_1";
    const roleInd = player.pitcherRole || "SP";
    if (player.isIndieTrainee) {
      return Math.random() < (roleInd === "SP" ? 0.10 : 0.25) ? "PITCH_1" : "REST_1";
    }
    const indProfP = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(getTeamInfo(player.teamKey).name) : { reqShift: 0 };
    const startRateBoost = (indProfP.reqShift || 0) <= -2 ? 0.03 : 0;
    if (roleInd === "SP") {
      return Math.random() < (0.19 + startRateBoost) ? "PITCH_1" : "REST_1";
    }
    return Math.random() < (0.42 + startRateBoost) ? "PITCH_1" : "REST_1";
  }
  const s = player.stats;
  const role = player.pitcherRole || "SP";
  const rec = s.recovery ?? 40;
  const def = s.defense ?? 40;
  const mStyle = player.managerStyle || "BALANCED";
  const stuffMult = mStyle === "OFFENSE" ? 1.08 : 1.0;
  const cmdDefMult = mStyle === "DEFENSE" ? 1.08 : 1.0;
  const avgStat = (s.velocity + s.control + s.stamina + s.breaking + rec + def) / 6;
  const styledAvgStat = ((s.velocity * stuffMult) + (s.control * cmdDefMult) + s.stamina + (s.breaking * stuffMult) + rec + (def * cmdDefMult)) / 6;
  const isTwoWayNow = typeof isTwoWayActive === "function" && isTwoWayActive(player);
  const pitchOvrForEval = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : Math.round(avgStat);
  const effOvrForEval = isTwoWayNow && typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : pitchOvrForEval;
  const isTwoWayVetSpDeclined = isTwoWayNow && role === "SP" && (player.age || 25) >= 35 && pitchOvrForEval < 42;
  const avgStatForGate = (isTwoWayNow && !isTwoWayVetSpDeclined) ? Math.max(avgStat, effOvrForEval) : avgStat;
  const twoWayBat1 = isTwoWayNow && typeof getTwoWayBatSeasonMetrics === "function" ? getTwoWayBatSeasonMetrics(player, player.batCurrent1) : null;
  const hasTwoWayFirstTeamBat = Boolean(
    twoWayBat1 && (
      (twoWayBat1.pa >= 30 && twoWayBat1.ops >= 0.700)
      || (twoWayBat1.batOvr >= 58 && twoWayBat1.pa >= 20 && twoWayBat1.ops >= 0.660)
    )
  );

  const eraUP = typeof getEraUsageProfile === "function" ? getEraUsageProfile(player) : null;
  let evalScore = styledAvgStat
    + Math.max(0, s.velocity - 60) * (eraUP ? eraUP.pitVelW : 0.45) * stuffMult
    + Math.max(0, s.control - 60) * (eraUP ? eraUP.pitCtlW : 0.45) * cmdDefMult
    + Math.max(0, s.breaking - 60) * (eraUP ? eraUP.pitBrkW : 0.40) * stuffMult;
  if (role === "SP") evalScore += Math.max(0, s.stamina - 60) * (eraUP ? eraUP.pitSpStaW : 0.35);
  const mlbPitPed = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player) : null;
  if (mlbPitPed && mlbPitPed.evalBonus > 0) evalScore += mlbPitPed.evalBonus;
  else {
    evalScore += Math.max(0, rec - 60) * (eraUP ? eraUP.pitRpRecW : 0.35);
    if (eraUP && eraUP.pitRpStaW > 0) evalScore += Math.max(0, s.stamina - 58) * eraUP.pitRpStaW;
    if (player.throws === "L") evalScore += (eraUP ? eraUP.leftyRelieverBonus : 2.5); // 左のリリーフ希少性ボーナス（時代連動）
  }
  if (isTwoWayNow && !isTwoWayVetSpDeclined && effOvrForEval > pitchOvrForEval) {
    evalScore += (effOvrForEval - pitchOvrForEval);
  }

  evalScore += (player.managerTrust - 50) * 0.25;
  evalScore += getManagerStyleAgeEvalBonus(player);
  if ((player.leagueMode === "NPB" || player.leagueMode === "KBO") && (player.activeDraftBoost || (player.activeDraftBoostYears || 0) > 0)) {
    evalScore += 3.5; // 現役ドラフト・KBO2次ドラフト移籍初年度：出場機会優遇ブースト
  }
  const pRival = player.rivalRating || (player.leagueMode === "MLB" ? 68 : 54);
  const subList = getSubPositions(player);
  const subCount = subList.length;
  let rivalDiff = (56 - pRival) * 0.45;
  if (rivalDiff < 0 && subCount > 0) {
    rivalDiff *= (1 - Math.min(0.70, subCount * 0.35));
  }
  evalScore += Math.max(-10, Math.min(8, rivalDiff));
  if (subCount > 0) {
    evalScore += subCount * 2.0 + (isSuperUtilityPlayer(player) ? 1.0 : 0);
  }

  // 裏ランク（球界格）による「聖域・実績枠」vs「シビアな競争枠」補正
  const rankTier = getPlayerRankInfo(player).tier;
  const rankAppearBonus = { SS: 8, S: 6, A: 3, B: 0, C: -2, D: -5 };
  evalScore += (rankAppearBonus[rankTier] || 0) * (eraUP ? eraUP.rankAppearMult : 1.0);

  if (player.leagueMode !== "MLB" && player.draftRank) {
    const draftBonusMap = { 1: 7, 2: 4, 3: 1, 4: -2, 5: -4, 6: -6, 7: -8, 8: -10 };
    const baseBonus = draftBonusMap[player.draftRank] || 0;
    const yearWeight = player.proYear <= 3 ? 1.0 : (player.proYear <= 5 ? 0.5 : 0);
    evalScore += baseBonus * yearWeight * (eraUP ? eraUP.draftBonusMult : 1.0);
  }

  if (player.leagueMode !== "MLB" && amateur && amateur.backgroundHistory === "高卒" && avgStatForGate < 58) {
    if (player.proYear === 1) evalScore -= 12;
    else if (player.proYear === 2) evalScore -= 6;
  }

  // 26〜29歳で1軍実績が薄く能力が伸び悩んでいる中堅投手は競争が厳しくなる
  if (player.leagueMode !== "MLB" && (player.age || 20) >= 26 && (player.age || 20) <= 29 && avgStatForGate < 55 && (player.career1?.ipOuts || 0) < 120 && (player.career1?.g || 0) < 35) {
    evalScore -= (player.age >= 28 ? 5 : 3);
  }
  if (player.leagueMode === "MLB" && typeof getMlbTeamProfile === "function") {
    const mlbTmProfP = getMlbTeamProfile(player.teamKey, player);
    const srvYP = typeof getMlbServiceYears === "function" ? getMlbServiceYears(player) : 0;
    if (mlbTmProfP.phase === "SELLER" && ((player.age || 25) <= 26 || srvYP <= 3)) {
      evalScore += 5.5; // 再建球団：若手投手に1軍（メジャー）登板機会を積極付与
    } else if (mlbTmProfP.phase === "BUYER" && avgStat < 66 && srvYP <= 1) {
      evalScore -= 2.5; // 優勝狙い球団：ブルペン・ローテ層が厚い
    }
  }

  // 2軍投球成績による1軍昇格・降格評価（15イニング＝45アウト以上・7段階）
  if (player.current2 && player.current2.ipOuts >= 45) {
    const r2 = calcPitcherRates(player.current2);
    const era2 = parseFloat(r2.era);
    const whip2 = parseFloat(r2.whip);
    if (!isNaN(era2)) {
      if (era2 <= 1.60 || (!isNaN(whip2) && whip2 <= 0.90)) evalScore += 10;
      else if (era2 <= 2.30 || (!isNaN(whip2) && whip2 <= 1.05)) evalScore += 6;
      else if (era2 <= 2.90) evalScore += 3;
      else if (era2 <= 3.50) evalScore += 1;
      else if (era2 >= 5.50) evalScore -= 10;
      else if (era2 >= 4.60) evalScore -= 6;
      else if (era2 >= 4.00) evalScore -= 2;
    }
  }
  evalScore += (player._farmMonthlyMvpPromoBonus || 0) + (player._farmKingPromoBonus || 0);

  // 1軍投球成績による残留・降格評価（先発15回以上 / リリーフ10回または10登板以上・イニング連動＆不振キャップ）
  const minIp1Outs = role === "SP" ? 45 : 30;
  let pitcherStartCap = null;
  let pitcherSevereSlumpUnlock = false;
  if (player.current1 && ((player.current1.ipOuts || 0) >= minIp1Outs || (role !== "SP" && (player.current1.g || 0) >= 10))) {
    const r1 = calcPitcherRates(player.current1);
    const era1 = parseFloat(r1.era);
    const ipOuts1 = player.current1.ipOuts || 0;
    const g1 = player.current1.g || 0;
    const fullSampleIp = role === "SP" ? 105 : 54;
    const pitchPerfScale = ipOuts1 >= fullSampleIp ? 1.35 : (ipOuts1 >= minIp1Outs * 1.4 ? 1.15 : 1.00);
    if (!isNaN(era1)) {
      if (era1 <= 2.20) evalScore += 11 * pitchPerfScale;
      else if (era1 <= 3.00) evalScore += 7 * pitchPerfScale;
      else if (era1 <= 3.60) evalScore += 2 * pitchPerfScale;
      else if (era1 >= 5.50) evalScore -= 14 * pitchPerfScale;
      else if (era1 >= 4.50) evalScore -= 9 * pitchPerfScale;
      else if (era1 >= 3.90) evalScore -= 4 * pitchPerfScale;

      const hasFullSampleP = role === "SP" ? ipOuts1 >= 105 : (ipOuts1 >= 54 || g1 >= 18);
      if (hasFullSampleP) {
        if (era1 >= 5.50) pitcherStartCap = 47;
        else if (era1 >= 4.80) pitcherStartCap = 56;
        if ((role === "SP" && era1 <= 2.75 && ipOuts1 >= 90) || (role !== "SP" && era1 <= 2.50 && (ipOuts1 >= 45 || g1 >= 16))) {
          evalScore = Math.max(evalScore, 67);
        }
      }
      if ((role === "SP" ? ipOuts1 >= 75 : (ipOuts1 >= 36 || g1 >= 12)) && era1 >= 5.50) {
        pitcherSevereSlumpUnlock = true;
      }
    }
  }
  if (hasTwoWayFirstTeamBat && !isTwoWayVetSpDeclined) {
    pitcherStartCap = null;
    pitcherSevereSlumpUnlock = false;
  }

  const perfUsageBoost = getPitcherPerformanceUsageBoost(player);
  if (perfUsageBoost > 0) {
    evalScore += perfUsageBoost * 8;
  }

  // 1軍帯同率（先発なら1軍ローテ入り確率、リリーフなら1軍ブルペン入り確率）
  evalScore += getLateSeasonEvalAdjustment(player, avgStat, true);
  if (pitcherStartCap !== null) {
    evalScore = Math.min(evalScore, pitcherStartCap);
  }
  player._lastPitcherEvalScore = evalScore;
  let firstTeamChance = 0;
  if (evalScore >= 68) firstTeamChance = 1.00;
  else if (evalScore >= 58) firstTeamChance = 0.82;
  else if (evalScore >= 48) firstTeamChance = 0.45;
  else if (evalScore >= 42) firstTeamChance = 0.14;
  else firstTeamChance = 0;
  // KBO 9月拡大エントリ（28人→33人枠）による昇格チャンス拡大
  if (player.leagueMode === "KBO" && (player.current1?.teamG || 0) >= 115 && evalScore >= 40) {
    firstTeamChance = Math.min(1.0, firstTeamChance + 0.18);
  }
  if (hasTwoWayFirstTeamBat && (player.leagueMode !== "NPB" || player._npbIsFirstTeam)) {
    firstTeamChance = Math.max(firstTeamChance, 0.92);
  }

  const isMlb5YrVetNow = player.leagueMode === "MLB"
    && ((player.mlbServiceDays || 0) >= 860 || (player.mlbMajorSeasonsCount || 0) >= 5);
  const isMlbVetProtectedMaj = isMlb5YrVetNow
    && player.mlbRosterStatus !== "MINORS"
    && player.mlbContractType !== "MINOR_INVITE"
    && player.mlbContractType !== "SPLIT_CONTRACT"
    && (Boolean(player.isMultiYearContract) || (player.contractYearsLeft || 0) >= 2 || (player.salary || 0) >= 100000);
  let isMlbVetMajLowEval = false;
  let isFirstTeam = false;
  if (((player.rehabGamesLeft || 0) > 0) || player.leagueMode === "NPB_FARM_EXP" || (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") || (player.leagueMode !== "MLB" && player.isIkusei) || (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN")) {
    isFirstTeam = false;
  } else if (player.leagueMode === "NPB") {
    if ((player._nageMasshoLockGames || 0) > 0 && (player.rehabGamesLeft || 0) === 0) {
      return "REST_1";
    }
    if (pitcherSevereSlumpUnlock && (player._npbRosterLockGames || 0) > 1 && player._npbIsFirstTeam) {
      player._npbRosterLockGames = 1;
    }
    if ((player._npbRosterLockGames || 0) > 0) {
      player._npbRosterLockGames--;
    } else {
      // Ver 4.28: 複数年契約1年目（高年俸8000万以上・故障なし・OVR54以上）のフロント我慢起用補正
      const _ovrMy1P = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 55;
      const _isMultiYr1P = Boolean(player.isMultiYearContract)
        && (player.contractYearsLeft || 0) >= 2
        && ((player.multiYearContractTotalYears || 0) > 0
          ? (player.contractYearsLeft === player.multiYearContractTotalYears)
          : (player.contractYearsLeft >= 3))
        && (player.salary || 0) >= 8000
        && (player.injuryGamesLeft || 0) === 0
        && (player.rehabGamesLeft || 0) === 0
        && _ovrMy1P >= 54;
      const _effFirstTeamChanceP = _isMultiYr1P ? Math.max(firstTeamChance, 0.78) : firstTeamChance;
      const nextFirstP = Math.random() < _effFirstTeamChanceP;
      player._npbIsFirstTeam = nextFirstP;
      if (nextFirstP) {
        player._npbRosterLockGames = evalScore >= 68 ? 24 : (evalScore >= 52 ? (12 + Math.floor(Math.random() * 7)) : (7 + Math.floor(Math.random() * 6)));
      } else {
        player._npbRosterLockGames = 7; // 抹消後7試合（約10日間）は再登録不可
      }
    }
    isFirstTeam = Boolean(player._npbIsFirstTeam);
  } else if (isMlbVetProtectedMaj) {
    // MLS 5年以上の複数年・大型メジャー契約ベテランは無断で3A登板させずメジャー枠に留める
    isFirstTeam = true;
    isMlbVetMajLowEval = evalScore < 48;
  } else {
    isFirstTeam = Math.random() < firstTeamChance;
  }
  const gameIdx = (player.current1.teamG || 1);

  if (isFirstTeam) {
    const effRecovery = Math.min(95, rec + Math.round(perfUsageBoost * 24));
    if (role === "SP") {
      // 有効回復値(effRecovery)と好成績ブーストにより登板間隔と追加先発を決定
      const isMLB = player.leagueMode === "MLB";
      const isKBO = player.leagueMode === "KBO";
      const isCPBL = player.leagueMode === "CPBL";
      const baseMaxStarts = isMLB ? 34 : (isCPBL ? 24 : (isKBO ? 28 : 28));
      const maxStarts = isTwoWayVetSpDeclined
        ? Math.min(baseMaxStarts, pitchOvrForEval < 36 ? 3 : 6)
        : baseMaxStarts;
      if ((player.current1.gs || 0) >= maxStarts) return "REST_1";
      // 連投防止：前回先発から最低5試合間隔（中4日相当）を空ける（衰えた35歳以上二刀流SPは大幅制限）
      const minSpGap = isTwoWayVetSpDeclined ? 18 : 5;
      const lastSpG = typeof player._lastSpStartGameIdx === "number" ? player._lastSpStartGameIdx : -10;
      if (lastSpG > 0 && lastSpG <= gameIdx && (gameIdx - lastSpG) < minSpGap) return "REST_1";
      const baseTiers = [
        { maxRec: 28, interval: 11, baseKeep: 0.85, keepSlope: 0.018, minRec: 20 },
        { maxRec: 35, interval: 10, baseKeep: 0.90, keepSlope: 0.014, minRec: 28 },
        { maxRec: 42, interval: 9,  baseKeep: 0.93, keepSlope: 0.010, minRec: 35 },
        { maxRec: 48, interval: 8,  baseKeep: 0.92, keepSlope: 0.013, minRec: 42 },
        { maxRec: 54, interval: 7,  baseKeep: 0.90, keepSlope: 0.016, minRec: 48 }
      ];
      const tiers = isMLB
        ? [
            ...baseTiers,
            { maxRec: 62, interval: 6, baseKeep: 0.91, keepSlope: 0.012, minRec: 54 },
            { maxRec: Infinity, interval: 5, baseKeep: 0.84, keepSlope: 0.014, minRec: 62 }
          ]
        : [
            ...baseTiers,
            { maxRec: Infinity, interval: 6, baseKeep: 0.92, keepSlope: 0.014, minRec: 54 }
          ];
      const tier = tiers.find(t => effRecovery < t.maxRec) || tiers[tiers.length - 1];
      let rotKeepProb = Math.min(1.0, tier.baseKeep + Math.max(0, effRecovery - tier.minRec) * tier.keepSlope);
      let rotInterval = tier.interval;
      let extraStartChance = isMLB
        ? Math.max(0, (effRecovery - 72) * 0.0008)
        : Math.max(0, (effRecovery - 75) * 0.0008);
      if (effRecovery >= 90) {
        rotKeepProb = Math.min(0.98, rotKeepProb);
        extraStartChance = Math.min(isMLB ? 0.015 : 0.012, extraStartChance);
      }
      if (perfUsageBoost >= 0.55) {
        const pillarInterval = isMLB ? (perfUsageBoost >= 0.85 ? 5 : 6) : 6;
        rotInterval = Math.min(rotInterval, pillarInterval);
        if (isMLB && rotInterval === 5 && tier.interval > 5) {
          rotKeepProb = Math.min(0.91, Math.max(0.85, 0.83 + perfUsageBoost * 0.06));
        } else {
          const pillarKeepFloor = isMLB ? 0.93 : 0.95;
          rotKeepProb = Math.min(isMLB ? 0.98 : 0.98, Math.max(rotKeepProb + 0.03, pillarKeepFloor));
          extraStartChance += isMLB ? 0.0015 : 0.001;
        }
      }
      if (isTwoWayNow && !isTwoWayVetSpDeclined && player.current1 && (player.current1.ipOuts || 0) >= 36) {
        const twEraSp = parseFloat(calcPitcherRates(player.current1).era);
        if (!isNaN(twEraSp)) {
          if (twEraSp >= 5.50) {
            rotInterval = Math.max(rotInterval, 11);
            rotKeepProb *= 0.40;
            extraStartChance = 0;
          } else if (twEraSp >= 4.50) {
            rotInterval = Math.max(rotInterval, 8);
            rotKeepProb *= 0.68;
            extraStartChance = 0;
          } else if (twEraSp <= 2.80 && (player.current1.ipOuts || 0) >= 90) {
            rotKeepProb = Math.min(0.98, rotKeepProb + 0.06);
          }
        }
      }
      if (isTwoWayVetSpDeclined) {
        rotInterval = Math.max(rotInterval, 18);
        rotKeepProb *= 0.22;
        extraStartChance = 0;
      } else if (isMlbVetMajLowEval) {
        rotInterval = Math.max(rotInterval, evalScore < 42 ? 12 : 9);
        rotKeepProb *= (evalScore < 42 ? 0.20 : 0.45);
        extraStartChance = 0;
      }
      const gapSinceLast = lastSpG > 0 ? (gameIdx - lastSpG) : 999;
      if (!isMLB && !isCPBL && !isTwoWayVetSpDeclined && !isMlbVetMajLowEval && rotInterval === 6 && (effRecovery >= 72 || perfUsageBoost >= 0.65)) {
        // NPB/KBOエース帯：前回先発からの実間隔基準で中6日＋時折の中5日を許容
        const isRegularDay = (lastSpG <= 0 ? (gameIdx % rotInterval === 1) : (gapSinceLast >= rotInterval)) && (Math.random() < rotKeepProb);
        const aceShortRestProb = gapSinceLast === 5
          ? Math.min(0.55, Math.max(0, (effRecovery - 68) * 0.018) + (perfUsageBoost >= 0.65 ? (perfUsageBoost - 0.55) * 0.22 : 0))
          : 0;
        return (isRegularDay || Math.random() < aceShortRestProb) ? "PITCH_1" : "REST_1";
      }
      const isRotDay = (gameIdx % rotInterval === 1) && (Math.random() < rotKeepProb);
      return (isRotDay || Math.random() < extraStartChance) ? "PITCH_1" : "REST_1";
    } else if (role === "RP" || role === "CP") {
      const isMLB = player.leagueMode === "MLB";
      const isKBO = player.leagueMode === "KBO";
      const isCPBL = player.leagueMode === "CPBL";
      const maxRelApps = isMLB ? 76 : (isCPBL ? 64 : (isKBO ? 72 : 70));
      if ((player.current1.g || 0) >= maxRelApps) return "REST_1";

      const consecRp = player._rpConsecutiveGames || 0;
      if (consecRp >= 3) return "REST_1"; // 4連投は完全禁止

      const bpTier = typeof getBullpenTier === "function" ? getBullpenTier(false) : "MIDDLE";
      const mlbScale = isMLB ? 0.92 : 1.0;
      const perfReliefBoost = perfUsageBoost >= 0.55 ? (0.025 + (perfUsageBoost - 0.55) * 0.06) : 0;

      let baseChance = role === "CP" ? 0.33 : 0.30;
      if (bpTier === "CLOSER") baseChance = 0.40;
      else if (bpTier === "SETUP") baseChance = 0.42;
      else if (bpTier === "MIDDLE") baseChance = 0.33;
      else if (bpTier === "MOPUP") baseChance = 0.24;

      let chance = Math.max(0.20, Math.min(0.49, baseChance + (effRecovery - 45) * 0.0015 + perfReliefBoost)) * mlbScale;
      if (isTwoWayNow && player.current1 && ((player.current1.ipOuts || 0) >= 24 || (player.current1.g || 0) >= 10)) {
        const twEraRp = parseFloat(calcPitcherRates(player.current1).era);
        if (!isNaN(twEraRp)) {
          if (twEraRp >= 5.50) chance *= 0.48;
          else if (twEraRp >= 4.50) chance *= 0.72;
          else if (twEraRp <= 2.60 && ((player.current1.ipOuts || 0) >= 36 || (player.current1.g || 0) >= 12)) {
            chance = Math.min(0.50, chance * 1.12);
          }
        }
      }
      if (isMlbVetMajLowEval) {
        chance *= (evalScore < 42 ? 0.50 : 0.72);
      }
      if (consecRp === 1) chance *= 0.76; // 連投時はやや控えめ
      if (consecRp === 2) {
        // 3連投は守護神・勝ちパターンのみ低確率で許容、それ以外は回避
        chance = (bpTier === "CLOSER" || bpTier === "SETUP") ? (chance * 0.18) : 0;
      }
      return Math.random() < chance ? "PITCH_1" : "REST_1";
    }
    return "REST_1";
  } else {
    // 2軍での登板機会も、2軍成績（防御率・WHIP）や能力・年齢によって増減する
    const c2 = player.current2 || {};
    let farmPitchScore = avgStat + ((player.managerTrust || 40) - 40) * 0.20;
    if ((player.age || 20) <= 22) farmPitchScore += 5;
    else if ((player.age || 20) >= 31) farmPitchScore -= 8;
    else if ((player.age || 20) >= 27 && avgStat < 54) farmPitchScore -= ((player.age || 20) >= 29 ? 6 : 4);
    if (player.isIkusei && player.ikuseiType !== "REHAB") farmPitchScore -= 4;

    if ((c2.ipOuts || 0) >= 18) {
      const r2 = calcPitcherRates(c2);
      const era2 = parseFloat(r2.era);
      if (!isNaN(era2)) {
        if (era2 <= 2.30) farmPitchScore += 14;
        else if (era2 <= 3.30) farmPitchScore += 6;
        else if (era2 >= 6.00) farmPitchScore -= 18;
        else if (era2 >= 4.70) farmPitchScore -= 10;
        else if (era2 >= 3.90) farmPitchScore -= 4;
      }
    }

    if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
      return "REST_2";
    }

    if (role === "SP") {
      // 2軍ローテ枠：好投・有望株は中5〜6日でしっかり先発、炎上中や評価低下時はローテ外（登板スキップ）が発生
      let rotKeepProb = 0.85;
      if (farmPitchScore >= 56) rotKeepProb = 1.00;
      else if (farmPitchScore >= 46) rotKeepProb = 0.85;
      else if (farmPitchScore >= 36) rotKeepProb = 0.58;
      else rotKeepProb = 0.32;
      return (gameIdx % 6 === 2 && Math.random() < rotKeepProb) ? "PITCH_2" : "REST_2";
    } else {
      // 2軍リリーフ枠：好投していれば優先登板（約42%）、炎上中は登板機会が激減（12〜22%）
      let farmRpProb = 0.32;
      if (farmPitchScore >= 56) farmRpProb = 0.44;
      else if (farmPitchScore >= 46) farmRpProb = 0.34;
      else if (farmPitchScore >= 36) farmRpProb = 0.22;
      else farmRpProb = 0.12;
      return Math.random() < farmRpProb ? "PITCH_2" : "REST_2";
    }
  }
}

const SEASON_SLUMP_META = {
  BAT_CONTACT: { label: "打撃不振", short: "タイミングの沼", detail: "打撃タイミング・ミートの沼", badgeBg: "#9f1239" },
  BAT_POWER: { label: "長打不振", short: "長打喪失", detail: "長打・打球威力の沼", badgeBg: "#b91c1c" },
  PIT_COMMAND: { label: "制球不振", short: "制球難", detail: "制球・四球や痛打増の沼", badgeBg: "#9f1239" },
  PIT_STUFF: { label: "球威不振", short: "球威低下", detail: "球威・押し込み不足の沼", badgeBg: "#b91c1c" },
  INJURY_AFTEREFFECT: { label: "故障後遺症", short: "故障後遺症", detail: "長期離脱明けの違和感・かばい癖", badgeBg: "#b45309" },
  MLB_ADAPTATION_MILD: { label: "MLB適応苦戦", short: "MLB適応途上", detail: "公式球・環境への軽度な違和感", badgeBg: "#1d4ed8" },
  MLB_ADAPTATION_SEVERE: { label: "MLB適応不振", short: "MLBの厚い壁", detail: "リーグ水準・公式球・速球への深刻な不適応", badgeBg: "#1e1b4b" }
};

function getSeasonSlumpMeta(kind) {
  return (kind && SEASON_SLUMP_META[kind]) ? SEASON_SLUMP_META[kind] : null;
}

/**
 * 選手のスランプ種別・経過年数に応じた実効能力倍率マップを返す（player.stats自体は削らない）。
 */
function getSeasonSlumpStatMultipliers(p = player) {
  const slump = p && p.seasonSlump ? p.seasonSlump : null;
  if (!slump || !SEASON_SLUMP_META[slump.kind]) return null;
  const streak = Math.max(1, Number(slump.streak) || 1);
  const decay = slump.kind === "INJURY_AFTEREFFECT"
    ? (streak === 1 ? 1.0 : (streak === 2 ? 0.65 : 0.45))
    : (streak === 1 ? 1.0 : (streak === 2 ? 0.90 : 0.78));
  const scalePen = (baseMult) => 1.0 - (1.0 - baseMult) * decay;
  if (slump.kind === "BAT_CONTACT") return { contact: scalePen(0.86), eye: scalePen(0.95) };
  if (slump.kind === "BAT_POWER") return { power: scalePen(0.84), contact: scalePen(0.96) };
  if (slump.kind === "PIT_COMMAND") return { control: scalePen(0.85), breaking: scalePen(0.95) };
  if (slump.kind === "PIT_STUFF") return { velocity: scalePen(0.90), breaking: scalePen(0.90) };
  if (slump.kind === "MLB_ADAPTATION_MILD") {
    const mlbMildDecay = streak === 1 ? 1.0 : (streak === 2 ? 0.90 : 0.80);
    const scaleM = (b) => 1.0 - (1.0 - b) * mlbMildDecay;
    return p.isPitcher
      ? { control: scaleM(0.91), breaking: scaleM(0.93) }
      : { contact: scaleM(0.92), power: scaleM(0.93), eye: scaleM(0.94) };
  }
  if (slump.kind === "MLB_ADAPTATION_SEVERE") {
    const mlbSevDecay = streak === 1 ? 1.0 : (streak === 2 ? 0.95 : 0.90);
    const scaleS = (b) => 1.0 - (1.0 - b) * mlbSevDecay;
    return p.isPitcher
      ? { control: scaleS(0.82), breaking: scaleS(0.87), velocity: scaleS(0.94) }
      : { contact: scaleS(0.85), power: scaleS(0.86), eye: scaleS(0.89) };
  }
  return p.isPitcher
    ? { velocity: scalePen(0.91), control: scalePen(0.91), breaking: scalePen(0.92), stamina: scalePen(0.93) }
    : { contact: scalePen(0.91), power: scalePen(0.90), speed: scalePen(0.92), defense: scalePen(0.93) };
}

/**
 * 育成枠・1軍実績の薄い超若手を除外し、スランプ抽選対象となり得る1軍経験者か判定する。
 */
function hasEnoughFirstTeamRecordForSlump(p = player) {
  if (!p || p.isRetired || p.isIkusei) return false;
  if (p.leagueMode === "NPB" && p.farmStep === "SAN_GUN") return false;
  const cur1 = p.current1 || {};
  const car1 = p.career1 || {};
  if (p.isPitcher) {
    const totalG = (car1.g || 0) + (cur1.g || 0);
    const totalIp = (car1.ipOuts || 0) + (cur1.ipOuts || 0);
    return totalG >= 18 || totalIp >= 90;
  }
  const totalG = (car1.g || 0) + (cur1.g || 0);
  const totalAb = (car1.ab || 0) + (cur1.ab || 0);
  return totalG >= 35 || totalAb >= 95;
}

function markSeasonSlumpEnvChange() {
  if (player && player.seasonSlump) {
    player.slumpEnvBoostPending = true;
  }
}

/**
 * 長期離脱・大ケガ明け復帰時の故障後遺型スランプ発生抽選。
 */
function tryTriggerInjuryAftereffectSlump(severityHint = "", daysHint = 0) {
  if (!player || player.isRetired || player.seasonSlump) return "";
  if (!hasEnoughFirstTeamRecordForSlump(player)) return "";
  const isSevereOrLong = severityHint === "SEVERE" || daysHint >= 45 || (player.seasonInjuryGames || 0) >= 50;
  if (!isSevereOrLong) return "";
  const prob = (severityHint === "SEVERE" || daysHint >= 70) ? 0.38 : 0.22;
  if (Math.random() >= prob) return "";
  const stickiness = +(0.50 + Math.random() * 0.22).toFixed(2);
  player.seasonSlump = { kind: "INJURY_AFTEREFFECT", streak: 1, stickiness };
  delete player.slumpEnvBoostPending;
  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight("🩹 長期離脱明けの故障後遺症が抜けず、実戦感覚の修正を強いられる。");
  }
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight("長期離脱明けの故障後遺症に苦しむ", { priority: "A", type: "slump" });
  }
  if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("slump_change") && typeof pushGameToast === "function") {
    pushGameToast("🩹 故障後遺症", "長期離脱明けの違和感が抜けずスランプに陥りました。");
  }
  return "🩹 【故障後遺症】 実戦復帰は果たしたものの、患部への意識やフォームの微妙なズレが抜けきらず、本来のパフォーマンスを取り戻せない状態に陥りました…。";
}

/**
 * 1軍で一定以上出場している選手に対するシーズン中のスランプ自然発生抽選。
 */
function tryTriggerNaturalSeasonSlump() {
  if (!player || player.isRetired || player.seasonSlump) return "";
  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) return "";
  if (!hasEnoughFirstTeamRecordForSlump(player)) return "";
  const cur1 = player.current1 || {};
  const hasCurFirstTeamUse = player.isPitcher
    ? ((cur1.g || 0) >= 8 || (cur1.ipOuts || 0) >= 36)
    : ((cur1.g || 0) >= 18 || (cur1.ab || 0) >= 45);
  if (!hasCurFirstTeamUse) return "";

  // MLB移籍1〜2年目の非米国出身選手：リーグ自体への適応不振（やんわり／はっきり）を年1回抽選
  const mlbAdaptYr = Math.max(1, player.mlbMajorSeasonsCount || player.mlbYearsCount || 1);
  if (
    player.leagueMode === "MLB" &&
    player.mlbRosterStatus === "MAJOR" &&
    player.nationality !== "USA" &&
    !player.mlbStudyAbroad &&
    mlbAdaptYr <= 2 &&
    player._mlbAdaptSlumpCheckedYear !== (player.calendarYear || 0)
  ) {
    player._mlbAdaptSlumpCheckedYear = player.calendarYear || 0;
    let mildProb = mlbAdaptYr === 1 ? 0.11 : 0.04;
    let severeProb = mlbAdaptYr === 1 ? 0.07 : 0.02;
    if (player.mlbAdaptationProfile && player.mlbAdaptationProfile.P0 >= 0.20) {
      mildProb *= 0.50;
      severeProb *= 0.45;
    }
    const rAdapt = Math.random();
    if (rAdapt < severeProb + mildProb) {
      const isSev = rAdapt < severeProb;
      const adaptKind = isSev ? "MLB_ADAPTATION_SEVERE" : "MLB_ADAPTATION_MILD";
      const adaptStick = isSev
        ? +(0.74 + Math.random() * 0.20).toFixed(2)
        : +(0.58 + Math.random() * 0.22).toFixed(2);
      player.seasonSlump = { kind: adaptKind, streak: 1, stickiness: adaptStick };
      delete player.slumpEnvBoostPending;
      const aMeta = getSeasonSlumpMeta(adaptKind);
      const aMsg = isSev
        ? "メジャーの速球・公式球・環境に適応できず深刻な不振の沼に陥る。"
        : "メジャー特有の公式球や環境に違和感を抱え、本来の力を出し切れず苦戦する。";
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🌎 ${aMeta ? aMeta.label : "MLB適応不振"}：${aMsg}`);
      }
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`${aMeta ? aMeta.label : "MLB適応不振"}に苦しむ`, { priority: "A", type: "slump" });
      }
      if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("slump_change") && typeof pushGameToast === "function") {
        pushGameToast(`🌎 ${aMeta ? aMeta.label : "MLB適応不振"}`, aMsg);
      }
      return `<span style="color: ${isSev ? "#1e1b4b" : "#1d4ed8"}; font-weight: bold;">🌎 【${aMeta ? aMeta.label : "MLB適応不振"}】 ${aMsg}</span><br>`;
    }
  }

  // 当季1軍で明確に好調な選手には突然の深刻な自然スランプを起こさない
  if (player.isPitcher) {
    const ipO = cur1.ipOuts || 0;
    const curEraS = ipO > 0 ? ((cur1.er || 0) * 27) / ipO : NaN;
    if (ipO >= 90 && !isNaN(curEraS) && curEraS <= 3.50) return "";
    if ((cur1.g || 0) >= 20 && !isNaN(curEraS) && curEraS <= 3.20) return "";
  } else {
    const abS = cur1.ab || 0;
    if (abS >= 100 && typeof calcRates === "function") {
      const opsS = parseFloat(calcRates(cur1).ops) || 0;
      if (opsS >= 0.800) return "";
    }
  }

  const baseProb = (player.age || 25) >= 31 ? 0.030 : 0.018;
  if (Math.random() >= baseProb) return "";
  const kind = player.isPitcher
    ? (Math.random() < 0.50 ? "PIT_COMMAND" : "PIT_STUFF")
    : (Math.random() < 0.50 ? "BAT_CONTACT" : "BAT_POWER");
  const stickiness = +(0.25 + Math.random() * 0.45).toFixed(2);
  player.seasonSlump = { kind, streak: 1, stickiness };
  delete player.slumpEnvBoostPending;
  const meta = getSeasonSlumpMeta(kind);
  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`🌀 シーズン中に深刻な${meta ? meta.label : "長期スランプ"}（${meta ? meta.short : "不振"}）へ陥り、フォーム修正を余儀なくされる。`);
  }
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`${meta ? meta.label : "長期スランプ"}に突入`, { priority: "A", type: "slump" });
  }
  if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("slump_change") && typeof pushGameToast === "function") {
    pushGameToast("🌀 スランプ突入", `${meta ? meta.label : "長期スランプ"}（${meta ? meta.short : "不振"}）に陥りました。`);
  }
  return `<span style="color: #9f1239; font-weight: bold;">🌀 【長期スランプ突入】 ${meta ? `${meta.label}（${meta.detail}）` : "不振の沼"}に陥り、本来の感覚を見失って模索が続いています…。</span><br>`;
}

function rollTriangularUnit() {
  return (Math.random() + Math.random()) - 1.0;
}

/**
 * 1シーズン限定の統計的年次ブレ（BABIP・HR率・残塁運など）を三角分布で生成する。
 * @param {object} [p]
 */
function rollSeasonVariance(p = player) {
  const yr = (p && typeof p.calendarYear === "number") ? p.calendarYear : 2026;
  const tBabip = rollTriangularUnit();
  const tHr = rollTriangularUnit();
  const tXbh = rollTriangularUnit();
  const tPitBip = rollTriangularUnit();
  const tPitHr = rollTriangularUnit();
  const tClutch = rollTriangularUnit();
  return {
    year: yr,
    babipDelta: +(tBabip * 0.024).toFixed(4),
    hrMult: +(1.0 + (tHr >= 0 ? tHr * 0.20 : tHr * 0.18)).toFixed(3),
    xbhMult: +(1.0 + (tXbh >= 0 ? tXbh * 0.16 : tXbh * 0.14)).toFixed(3),
    bipHitMult: +(1.0 + tPitBip * 0.08).toFixed(3),
    pitHrMult: +(1.0 + (tPitHr >= 0 ? tPitHr * 0.18 : tPitHr * 0.16)).toFixed(3),
    clutchMult: +(1.0 + tClutch * 0.11).toFixed(3)
  };
}

function ensureSeasonVariance(p = player) {
  if (!p) {
    return { year: 2026, babipDelta: 0, hrMult: 1, xbhMult: 1, bipHitMult: 1, pitHrMult: 1, clutchMult: 1 };
  }
  const curYear = typeof p.calendarYear === "number" ? p.calendarYear : 2026;
  if (!p.seasonVariance || typeof p.seasonVariance !== "object" || p.seasonVariance.year !== curYear) {
    p.seasonVariance = rollSeasonVariance(p);
  }
  return p.seasonVariance;
}

/**
 * 長期スランプ中は年次揺らぎの下振れ側のみ半減し、三重苦を防ぐ。
 */
function getEffectiveSeasonVariance(p = player) {
  const v = ensureSeasonVariance(p);
  if (!p || !p.seasonSlump) return v;
  const dampDown = (mult, isHigherBad = false) => {
    if (isHigherBad) return mult > 1.0 ? 1.0 + (mult - 1.0) * 0.5 : mult;
    return mult < 1.0 ? 1.0 - (1.0 - mult) * 0.5 : mult;
  };
  return {
    year: v.year,
    babipDelta: v.babipDelta < 0 ? v.babipDelta * 0.5 : v.babipDelta,
    hrMult: dampDown(v.hrMult, false),
    xbhMult: dampDown(v.xbhMult, false),
    bipHitMult: dampDown(v.bipHitMult, true),
    pitHrMult: dampDown(v.pitHrMult, true),
    clutchMult: dampDown(v.clutchMult, true)
  };
}

/**
 * 極端な当たり年・不運な年（上下約10%帯）のみ、シーズン総括で軽く匂わせる一文を返す。
 */
function getSeasonVarianceHintNote(p = player, seasonStats = null) {
  if (!p || !p.seasonVariance) return "";
  const st = seasonStats || p.current1 || {};
  const playedEnough = p.isPitcher
    ? ((st.ipOuts || 0) >= 90 || (st.g || 0) >= 20)
    : ((st.ab || 0) >= 120 || (st.g || 0) >= 35);
  if (!playedEnough) return "";

  const v = p.seasonVariance;
  if (p.isPitcher) {
    const pitBipScore = (1.0 - (v.bipHitMult || 1.0)) / 0.08;
    const pitHrRaw = 1.0 - (v.pitHrMult || 1.0);
    const pitHrScore = pitHrRaw >= 0 ? (pitHrRaw / 0.16) : (pitHrRaw / 0.18);
    const clutchScore = (1.0 - (v.clutchMult || 1.0)) / 0.11;
    const score = pitBipScore * 0.40 + pitHrScore * 0.25 + clutchScore * 0.35;
    if (score >= 0.34) {
      return "✨ <b>【今季の巡り合わせ】</b> 走者を背負う場面でも粘り強い投球と守備との噛み合いが光り、失点を最小限に抑え込んだ1年となりました。";
    }
    if (score <= -0.34) {
      return "🌧️ <b>【今季の巡り合わせ】</b> 要所での痛打や不運な当たりが重なる場面も多く、投球内容以上に失点がかさむ1年となりました。";
    }
    return "";
  }

  const babipScore = (v.babipDelta || 0) / 0.024;
  const hrRaw = (v.hrMult || 1.0) - 1.0;
  const hrScore = hrRaw >= 0 ? (hrRaw / 0.20) : (hrRaw / 0.18);
  const xbhRaw = (v.xbhMult || 1.0) - 1.0;
  const xbhScore = xbhRaw >= 0 ? (xbhRaw / 0.16) : (xbhRaw / 0.14);
  const score = babipScore * 0.50 + hrScore * 0.35 + xbhScore * 0.15;
  if (score >= 0.34) {
    return "✨ <b>【今季の巡り合わせ】</b> 痛烈な打球が野手の間をことごとく抜け、打球の伸びや相性にも恵まれた1年となりました。";
  }
  if (score <= -0.34) {
    return "🌧️ <b>【今季の巡り合わせ】</b> 内容は悪くなかったものの、鋭い打球が野手の正面を突く不運な場面も目立つ1年となりました。";
  }
  return "";
}

/**
 * 1軍限定の前年実績連動補正（大型FAマーク／ブレイク翌年マーク／リバウンド）を返す。
 */
function getSeasonScoutingMods(p = player, isFarm = false) {
  const neutral = { active: false, kind: "", bbMult: 1.0, kMult: 1.0, hrMult: 1.0, babipDelta: 0, bipHitMult: 1.0 };
  if (!p || isFarm || !p.seasonScouting || typeof p.seasonScouting !== "object") return neutral;
  if (p.seasonScouting.year !== p.calendarYear) return neutral;
  const knd = p.seasonScouting.kind;
  if (knd === "MARK_FA") {
    return p.isPitcher
      ? { active: true, kind: knd, kMult: 0.93, bbMult: 1.06, bipHitMult: 1.04, hrMult: 1.03, babipDelta: 0 }
      : { active: true, kind: knd, bbMult: 1.12, kMult: 1.06, hrMult: 0.90, babipDelta: -0.008, bipHitMult: 1.0 };
  }
  if (knd === "MARK_BREAKOUT") {
    return p.isPitcher
      ? { active: true, kind: knd, kMult: 0.95, bbMult: 1.05, bipHitMult: 1.03, hrMult: 1.01, babipDelta: 0 }
      : { active: true, kind: knd, bbMult: 1.09, kMult: 1.05, hrMult: 0.93, babipDelta: -0.006, bipHitMult: 1.0 };
  }
  if (knd === "REBOUND") {
    return p.isPitcher
      ? { active: true, kind: knd, kMult: 1.04, bbMult: 0.96, bipHitMult: 0.97, hrMult: 0.97, babipDelta: 0 }
      : { active: true, kind: knd, bbMult: 1.02, kMult: 0.96, hrMult: 1.05, babipDelta: 0.009, bipHitMult: 1.0 };
  }
  return neutral;
}

/**
 * 開幕直前（3月）に表示する「シーズン開幕前展望レポート」用の構造化データを組み立てる。
 * @param {object} [options]
 */
function buildPreseasonReportData(options = {}) {
  const p = player || {};
  const year = p.calendarYear || 2026;
  const age = p.age || 18;
  const proYear = p.proYear || 1;
  const leagueMode = p.leagueMode || "NPB";
  const isP = Boolean(p.isPitcher);
  const teamInfo = typeof getTeamInfo === "function" ? getTeamInfo(p.teamKey) : { name: "自球団", fullName: "自球団" };
  const teamName = teamInfo.fullName || teamInfo.name || "自球団";
  const tProf = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(p.teamKey) : null;
  const mgrLabel = typeof getManagerStyleLabel === "function"
    ? getManagerStyleLabel(p.managerStyle || "BALANCED")
    : "バランス型";
  const mgrTenure = Math.max(1, Number(p.managerTenure) || 1);

  let teamOutlookText = "";
  if (leagueMode === "MLB" && typeof getMlbTeamProfile === "function") {
    const mlbProf = getMlbTeamProfile(p.teamKey, p);
    const rankTxt = typeof p.lastTeamRank === "number" ? `前年${p.lastTeamRank}位・` : "";
    teamOutlookText = `${rankTxt}${mlbProf?.phaseMeta?.label || "PO争い"}`;
  } else if (leagueMode === "JP_INDIE") {
    const indProf = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(teamInfo.name) : null;
    teamOutlookText = indProf ? `${indProf.league || "独立L"}（${indProf.leagueLevelLabel || "独立L"}）` : "独立リーグ";
  } else if (leagueMode === "NPB_FARM_EXP") {
    teamOutlookText = "NPB2軍公式戦参入球団";
  } else {
    const str = tProf ? tProf.teamStrength : 4;
    const tierTxt = str >= 4.8 ? "優勝候補" : (str >= 3.8 ? "Aクラス圏" : "再建・育成期");
    const lastR = tProf && typeof tProf.lastRank === "number"
      ? `前年${tProf.lastRank}位・`
      : (typeof p.lastTeamRank === "number" && proYear >= 2 ? `前年${p.lastTeamRank}位・` : "");
    teamOutlookText = `${lastR}${tierTxt}`;
  }
  const teamSubText = tProf && !["JP_INDIE", "NPB_FARM_EXP"].includes(leagueMode)
    ? `${tProf.identity} / 監督: ${mgrLabel}（${mgrTenure}年目）`
    : `監督: ${mgrLabel}（${mgrTenure}年目）`;

  // 開幕所属・予想役割
  let rosterBadgeText = "開幕1軍";
  if (leagueMode === "MLB") {
    rosterBadgeText = p.mlbRosterStatus === "MAJOR"
      ? "MLB 26人枠"
      : `マイナー(${typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : "3A"})`;
  } else if (leagueMode === "JP_INDIE") {
    rosterBadgeText = p.isIndieTrainee ? "独立L・練習生" : "独立L・公式戦登録";
  } else if (leagueMode === "NPB_FARM_EXP") {
    rosterBadgeText = "NPB2軍公式戦";
  } else if (p.isIkusei) {
    const _sgLblB = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(p) : { short: "3軍", badge: "3軍（体づくり）" };
    rosterBadgeText = p.farmStep === "SAN_GUN" ? `${_sgLblB.short}（育成）` : "2軍（育成）";
  } else if (!p._npbIsFirstTeam) {
    const _sgLblB2 = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(p) : { short: "3軍", badge: "3軍（体づくり）" };
    rosterBadgeText = p.farmStep === "SAN_GUN" ? _sgLblB2.badge : "2軍スタート";
  }

  let roleText = "";
  if (isP) {
    const role = p.pitcherRole || "SP";
    if (role === "SP") {
      roleText = options.isOpeningStarter ? "先発ローテ（👑 開幕投手指名）" : "先発ローテーション";
    } else if (role === "CP") {
      roleText = "守護神（抑え）";
    } else {
      const bpTier = typeof getBullpenTier === "function" ? getBullpenTier(false) : "MIDDLE";
      roleText = bpTier === "CLOSER" ? "抑え候補" : (bpTier === "SETUP" ? "勝ちパターン（セットアッパー）" : (bpTier === "MOPUP" ? "ロング・敗戦処理" : "中継ぎ陣"));
    }
  } else {
    const lu = typeof getBatterLineupContext === "function" ? getBatterLineupContext() : { label: "レギュラー" };
    roleText = `${p.posName || "野手"} / 予想打順: ${lu.label || "レギュラー"}`;
  }

  const salStr = typeof formatMoney === "function" ? `${formatMoney(p.salary || 0)}円` : `${p.salary || 0}万円`;
  const contractNote = (p.contractYearsLeft || 0) >= 2
    ? `複数年（残${p.contractYearsLeft}年）`
    : ((p.isMultiYearContract && (p.contractYearsLeft || 0) === 1) ? "複数年契約・最終年" : "単年契約");
  const contractText = `年俸 ${salStr}（${contractNote} / 背番号#${p.uniformNumber ?? "-"}）`;

  // セクション0: 春季キャンプ・オープン戦結果
  const campItems = [];
  if (Array.isArray(options.extraCampItems)) {
    options.extraCampItems.forEach(it => {
      if (it && it.title) campItems.push(it);
    });
  }
  if (p._openingCampSummary && p._openingCampSummary.title) {
    campItems.push(p._openingCampSummary);
  } else if (leagueMode === "MLB" && p.mlbRosterStatus === "MAJOR") {
    campItems.push({
      icon: "🌴",
      tone: "info",
      title: "MLBスプリングトレーニング完了（開幕メジャー26人枠）",
      text: `${teamName}のメジャーキャンプを完走し、開幕26人枠メンバーとしてシーズンへ臨みます。`
    });
  } else if (leagueMode === "MLB" && p.mlbRosterStatus === "MINORS") {
    const mLvl = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(p) : "3A";
    campItems.push({
      icon: "🌴",
      tone: "normal",
      title: `マイナーキャンプ完了（${mLvl}スタート）`,
      text: `傘下${mLvl}で春季調整を終え、メジャー昇格を目指して開幕を迎えます。`
    });
  } else if (["KBO", "CPBL", "LMB", "JP_INDIE", "NPB_FARM_EXP"].includes(leagueMode)) {
    campItems.push({
      icon: "🏕️",
      tone: "normal",
      title: `春季キャンプ完了（${rosterBadgeText}）`,
      text: `${teamName}での春季調整を終え、開幕戦へ向かいます。`
    });
  }
  if (options.isOpeningStarter) {
    campItems.push({
      icon: "🌸",
      tone: "special",
      title: "開幕投手指名！",
      text: "首脳陣からの厚い信頼を受け、今季の開幕マウンドを託されました。"
    });
  }
  delete p._openingCampSummary;

  // セクション①: 球団・補強・首脳陣トピック
  const teamItems = [];
  const queue = Array.isArray(p._preseasonReportQueue) ? p._preseasonReportQueue : [];
  queue.forEach(item => {
    if (item && (item.section || "team") === "team") {
      teamItems.push({
        icon: item.icon || "📰",
        tone: item.tone || "normal",
        title: item.title || "球団動向",
        text: item.text || ""
      });
    }
  });
  if (p.lastTeamMovedYear === year && teamItems.every(x => !x.title.includes("移籍"))) {
    teamItems.unshift({
      icon: "🔄",
      tone: "special",
      title: `新天地・${teamName}での1年目`,
      text: `オフの移籍を経て${teamName}に合流。新環境での開幕を迎えます。`
    });
  }
  if (teamItems.length === 0) {
    teamItems.push({
      icon: "🏟️",
      tone: "normal",
      title: `${teamName}の今季体制`,
      text: `${teamOutlookText}。${tProf ? `チーム方針は「${tProf.needNote}」。` : ""}大きな体制変更はなく、キャンプから実戦へ入ります。`
    });
  }

  // セクション②: コンディション＆今季の焦点
  const conditionItems = [];
  if (p.seasonScouting && p.seasonScouting.year === year) {
    if (p.seasonScouting.kind === "MARK_FA") {
      conditionItems.push({
        icon: "🎯",
        tone: "warn",
        title: "相手球団からの徹底マーク（FA移籍1年目）",
        text: "大型FA移籍の注目株として他球団がデータを徹底分析。1軍では厳しい攻め・警戒が予想されます。"
      });
    } else if (p.seasonScouting.kind === "MARK_BREAKOUT") {
      conditionItems.push({
        icon: "🎯",
        tone: "warn",
        title: "飛躍翌年の徹底警戒",
        text: "昨季のブレイクを受け、1軍の相手バッテリー／打線から対策を講じられるシーズンになりそうです。"
      });
    } else if (p.seasonScouting.kind === "REBOUND") {
      conditionItems.push({
        icon: "🌱",
        tone: "good",
        title: "リバウンド・巻き返しの気配",
        text: "昨季の悔しさやスランプを糧にオフで調整を見直し、1軍の舞台で伸び伸びと力を発揮できそうな気配です。"
      });
    }
  }
  if (p._slumpClearedYear === year - 1 && !p.seasonSlump) {
    conditionItems.push({
      icon: "✨",
      tone: "good",
      title: "長期スランプから脱出",
      text: "昨季まで苦しんだ不振の壁をオフの調整で突破し、本来の感覚を取り戻して開幕を迎えます。"
    });
  } else if (p.seasonSlump && typeof getSeasonSlumpMeta === "function") {
    const sMeta = getSeasonSlumpMeta(p.seasonSlump.kind);
    if (sMeta) {
      const sYr = Math.max(1, Number(p.seasonSlump.streak) || 1);
      conditionItems.push({
        icon: p.seasonSlump.kind === "INJURY_AFTEREFFECT" ? "🩹" : "🌀",
        tone: "warn",
        title: `${sMeta.label}が継続中（${sYr}年目）`,
        text: `${sMeta.detail}の違和感を抱えたままの開幕。実戦の中できっかけを掴めるかが鍵になります。`
      });
    }
  }
  if ((p.injuryGamesLeft || 0) > 0) {
    conditionItems.push({
      icon: "🏥",
      tone: "warn",
      title: `負傷リハビリ中（残約${p.injuryGamesLeft}試合）`,
      text: "開幕時点ではまだ復帰途上。焦らず完治と実戦感覚の回復を優先します。"
    });
  } else if ((p.rehabGamesLeft || 0) > 0) {
    conditionItems.push({
      icon: "🩹",
      tone: "info",
      title: `実戦リハビリ登板・調整期間（残${p.rehabGamesLeft}試合）`,
      text: "怪我は癒えており、2軍での調整試合を経て1軍復帰を目指します。"
    });
  }
  if ((p.formSwitchAdaptYears || 0) > 0) {
    conditionItems.push({
      icon: "🔧",
      tone: "info",
      title: "投打フォーム転向・適応期間",
      text: `新しいフォームの定着途上（残${p.formSwitchAdaptYears}年）。序盤は制球・タイミングの微調整が続きます。`
    });
  }
  if (leagueMode === "MLB" && (p.mlbScoutingPenalty || 0) > 0 && (p.mlbMajorSeasonsCount || 0) === 2) {
    conditionItems.push({
      icon: "🗽",
      tone: "warn",
      title: "MLB 2年目のジンクス対策",
      text: "メジャー1年目の活躍を受け、相手チームのスカウティング網が本格化しています。"
    });
  }
  if (conditionItems.length === 0) {
    const condNow = (typeof conditionData !== "undefined" && conditionData[p.conditionIdx]) ? conditionData[p.conditionIdx].name : "普通";
    conditionItems.push({
      icon: "💪",
      tone: "good",
      title: `開幕コンディション：${condNow}`,
      text: "大きな故障や不安材料もなく、万全に近い状態で開幕戦へ向かいます。"
    });
  }

  // セクション③: 記録予告・球界トピック
  const recordItems = [];
  const c1 = p.career1 || {};
  if (!["JP_INDIE", "NPB_FARM_EXP"].includes(leagueMode)) {
    const defs = isP
      ? [
          { key: "w", label: "通算勝利", unit: "勝", maxRem: 18, marks: [50, 100, 150, 200, 250] },
          { key: "so", label: "通算奪三振", unit: "奪三振", maxRem: 190, marks: [500, 1000, 1500, 2000, 2500, 3000] },
          { key: "sv", label: "通算セーブ", unit: "セーブ", maxRem: 38, marks: [50, 100, 150, 200, 250, 300] },
          { key: "hld", label: "通算ホールド", unit: "H", maxRem: 38, marks: [100, 150, 200, 250, 300] },
          { key: "g", label: "通算登板", unit: "試合", maxRem: 60, marks: [300, 500, 700, 800, 1000] }
        ]
      : [
          { key: "h", label: "通算安打", unit: "安打", maxRem: 185, marks: [500, 1000, 1500, 2000, 2500, 3000] },
          { key: "hr", label: "通算本塁打", unit: "本塁打", maxRem: 42, marks: [100, 150, 200, 250, 300, 350, 400, 500] },
          { key: "rbi", label: "通算打点", unit: "打点", maxRem: 115, marks: [500, 1000, 1500, 2000] },
          { key: "sb", label: "通算盗塁", unit: "盗塁", maxRem: 45, marks: [100, 200, 300, 400] },
          { key: "g", label: "通算出場", unit: "試合", maxRem: 135, marks: [1000, 1500, 2000, 2500] }
        ];
    const nearMarks = [];
    defs.forEach(d => {
      const curVal = c1[d.key] || 0;
      const nextTarget = d.marks.find(m => m > curVal);
      if (nextTarget) {
        const rem = nextTarget - curVal;
        if (rem > 0 && rem <= d.maxRem) {
          nearMarks.push({ label: d.label, target: nextTarget, rem, unit: d.unit, ratio: rem / d.maxRem });
        }
      }
    });
    nearMarks.sort((a, b) => a.ratio - b.ratio);
    nearMarks.slice(0, 2).forEach(m => {
      recordItems.push({
        icon: "🔥",
        tone: "special",
        title: `記録目前：${m.label} ${m.target.toLocaleString()}${m.unit}`,
        text: `1軍通算${m.target.toLocaleString()}${m.unit}の大台まで、あと【${m.rem}${m.unit}】に迫っています。`
      });
    });

    const isForeignNpbPre = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "NPB");
    if (leagueMode === "NPB" && !p.isIkusei && !isForeignNpbPre) {
      const faReq = p.faRequirementDays || 1160;
      const faCur = p.faTotalDays || 0;
      if (!p.hasDomesticFA && faReq - faCur > 0 && faReq - faCur <= 145) {
        recordItems.push({
          icon: "⭐",
          tone: "info",
          title: faReq === 580 ? "今季中のFA再取得が視野" : "今季中の国内FA権取得が視野",
          text: `1軍登録日数の積み上げにより、今季1軍定着を果たせば国内FA権取得条件に到達見込みです。`
        });
      }
      const ovReq = faReq === 580 ? 580 : 1305;
      const ovCur = typeof p.overseasFaDays === "number" ? p.overseasFaDays : faCur;
      if (!p.hasOverseasFA && ovReq - ovCur > 0 && ovReq - ovCur <= 145) {
        recordItems.push({
          icon: "🌎",
          tone: "info",
          title: "今季中の海外FA権取得が視野",
          text: "今季1軍で稼働を続ければ、海外FA権取得の条件を満たす見込みです。"
        });
      }
    } else if (leagueMode === "MLB" && typeof getMlbServiceYears === "function") {
      const svcYrs = getMlbServiceYears(p);
      const svcDays = p.mlbServiceDays || 0;
      if (svcYrs === 5 && svcDays >= 860 && svcDays < 1032) {
        recordItems.push({
          icon: "🗽",
          tone: "info",
          title: "今季オフのMLB FA資格取得見込み",
          text: "メジャー在籍6年（FA権取得）まであと1シーズン。勝負の契約最終年となります。"
        });
      }
    }
  }

  const ballF = typeof getLeagueBallEnvironment === "function" ? getLeagueBallEnvironment() : 1.0;
  if (ballF >= 1.045) {
    recordItems.push({
      icon: "⚾",
      tone: "info",
      title: "リーグ傾向：打高投低（飛ぶボール）",
      text: "今季は長打・得点が出やすい打者有利の環境が予想されています。"
    });
  } else if (ballF <= 0.965) {
    recordItems.push({
      icon: "⚾",
      tone: "info",
      title: "リーグ傾向：投高打低（飛ばないボール）",
      text: "今季は投手陣が優勢になりやすい投高打低の環境が予想されています。"
    });
  }
  const _eraInstPrev = (leagueMode === "NPB" && typeof getEraInstitutionalRules === "function")
    ? getEraInstitutionalRules(player, year)
    : null;
  if (_eraInstPrev && _eraInstPrev.abnormalSeason) {
    recordItems.push({
      icon: "📅",
      tone: "special",
      title: _eraInstPrev.abnormalSeason.label,
      text: "特例スケジュールが適用される特別なシーズンとなります。"
    });
  }
  const _eraCultPrev = (leagueMode === "NPB" && typeof getEraCultureAndContractRules === "function")
    ? getEraCultureAndContractRules(player, year)
    : null;
  if (_eraCultPrev && _eraCultPrev.cultureTopic) {
    recordItems.push({
      icon: "🕰️",
      tone: "info",
      title: `時代トピック：${_eraCultPrev.cultureTopic.title}`,
      text: _eraCultPrev.cultureTopic.text
    });
  }
  if (options.hasWbcThisYear) {
    recordItems.push({
      icon: "🌐",
      tone: "special",
      title: `${year}年 国際大会（WBC）開催年`,
      text: "春の世界一決定戦を経て、各国の代表選手たちがペナントレースへ合流します。"
    });
  }

  return {
    year,
    age,
    proYear,
    leagueMode,
    teamName,
    teamOutlookText,
    teamSubText,
    rosterBadgeText,
    roleText,
    contractText,
    campItems,
    teamItems,
    conditionItems,
    recordItems
  };
}

function getEffectiveStats(isFarm = false) {
  if (!player) return player.stats;
  const slumpMults = getSeasonSlumpStatMultipliers(player);
  if (player.leagueMode !== "MLB") {
    let proAdapt = 1.0;
    const isForeignNonMlb = typeof isForeignPlayerInLeague === "function"
      ? isForeignPlayerInLeague(player, player.leagueMode)
      : (player.nationality === "USA" && !player.hasNpbDomesticForeignExempt);
    if (isForeignNonMlb) {
      if (!player.asiaAdaptationProfile) {
        const sA = player.stats || {};
        const plateOrCmd = player.isPitcher ? ((sA.control || 45) + (sA.breaking || 45)) : ((sA.contact || 45) + (sA.eye || 45));
        const p0 = plateOrCmd >= 125 ? 0.08 : 0.14;
        player.asiaAdaptationProfile = { P0: p0, k: 0.95 };
      }
      const tAsia = Math.max(1, player.asiaYearsCount || 1);
      proAdapt = Math.max(0.84, 1.0 - player.asiaAdaptationProfile.P0 * Math.exp(-player.asiaAdaptationProfile.k * (tAsia - 1)));
    } else if ((player.proYear || 1) <= 5 && !player.hasPlayedMLB) {
      const npbProf = player.npbAdaptationProfile || initNPBAdaptationProfile("高卒");
      const tPro = Math.max(1, player.proYear || 1);
      proAdapt = Math.max(0.80, 1.0 - npbProf.P0 * Math.exp(-npbProf.k * (tPro - 1)));
    }
    const hyst = player.npbReturnHysteresis;
    const rust = player.npbReturnRustMult ?? 1.0;
    if (!hyst && rust === 1.0 && proAdapt >= 0.995 && !slumpMults) return player.stats;
    const effNpb = {};
    Object.keys(player.stats).forEach(k => {
      const hMult = (hyst && hyst[k]) ? hyst[k] : 1.0;
      const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
      effNpb[k] = Math.max(15, (player.stats[k] || 0) * proAdapt * hMult * rust * sMult);
    });
    return effNpb;
  }
  const prof = initMLBAdaptationProfile();
  const fallbackMajorYrs = (player.mlbServiceDays || 0) > 0
    ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
    : Math.max(1, player.mlbYearsCount || 1);
  const t = isFarm
    ? Math.max(1, player.mlbYearsCount || 1)
    : Math.max(1, (typeof player.mlbMajorSeasonsCount === "number" && player.mlbMajorSeasonsCount > 0) ? player.mlbMajorSeasonsCount : fallbackMajorYrs);
  const rawAdapt = 1.0 - prof.P0 * Math.exp(-prof.k * (t - 1));
  const scoutPen = (!isFarm && t === 2) ? (player.mlbScoutingPenalty || 0) : 0;
  const adapt = Math.max(0.72, Math.min(prof.maxCap, rawAdapt) - scoutPen);

  if (isFarm) {
    const farmAdapt = 1.0 - (1.0 - adapt) * 0.45;
    const effFarm = {};
    Object.keys(player.stats).forEach(k => {
      const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
      effFarm[k] = Math.max(15, (player.stats[k] || 0) * farmAdapt * sMult);
    });
    return effFarm;
  }

  const L = player.isPitcher
    ? { velocity: 0.96, control: 0.91, stamina: 0.92, breaking: 0.96, recovery: 0.92, defense: 0.97 }
    : { contact: 0.94, power: 0.91, eye: 0.93, speed: 0.97, defense: 0.98, arm: 0.98 };

  const eff = {};
  Object.keys(player.stats).forEach(k => {
    const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
    const mult = (L[k] ?? 0.95) * adapt * sMult;
    eff[k] = Math.max(15, (player.stats[k] || 0) * mult);
  });
  return eff;
}

function getMatchParkFactors(isFarm = false) {
  const teamInfo = getTeamInfo(player.teamKey);
  if (isFarm || !teamInfo.parkId || typeof generateGameEnv !== "function") {
    return { hr: isFarm ? 1.0 : (teamInfo.pfHR || 1.0), xbh: 1.0, single: 1.0, bb: 1.0 };
  }
  let targetParkId = teamInfo.parkId;
  // 50%ホーム、50%ビジター（NPBは15%交流戦、MLBは30%インターリーグ、KBO/CPBLは1リーグ制）
  if (Math.random() < 0.50) {
    let pool = [];
    if (player.leagueMode === "MLB" && typeof mlbTeamsData !== "undefined") {
      const lgMap = typeof MLB_LEAGUE_MAP !== "undefined" ? MLB_LEAGUE_MAP : {};
      const myLg = lgMap[player.teamKey] || "NL";
      const isInterleague = Math.random() < 0.30;
      pool = Object.entries(mlbTeamsData)
        .filter(([k, t]) => t.parkId && (isInterleague ? (lgMap[k] || "NL") !== myLg : ((lgMap[k] || "NL") === myLg && t.parkId !== teamInfo.parkId)))
        .map(([, t]) => t);
    } else if (player.leagueMode === "KBO" && typeof kboTeamsData !== "undefined") {
      pool = Object.values(kboTeamsData).filter(t => t.parkId && t.parkId !== teamInfo.parkId);
    } else if (player.leagueMode === "CPBL" && typeof cpblTeamsData !== "undefined") {
      pool = Object.values(cpblTeamsData).filter(t => t.parkId && t.parkId !== teamInfo.parkId);
    } else {
      const _hasILPark = typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasInterleague;
      const isInterleague = _hasILPark && Math.random() < 0.15;
      pool = Object.entries(teamsData).filter(([k, t]) =>
        isInterleague ? (t.league !== teamInfo.league) : (t.league === teamInfo.league && t.parkId !== teamInfo.parkId)
      ).map(([k, t]) => ({ ...t, _tk: k }));
    }
    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      targetParkId = picked.parkId;
      var _pickedNpbKey = picked._tk || null;
    }
  }
  const monthIdx = Math.min(5, Math.floor((player.current1?.teamG || 0) / Math.max(20, Math.round(getSeasonGames() / 6))));
  const env = generateGameEnv(targetParkId, monthIdx);
  const rawBatHand = player.bats || player.batHand || "R";
  const resolvedBatHand = rawBatHand === "S" ? (Math.random() < 0.72 ? "L" : "R") : rawBatHand;
  const hand = player.isPitcher ? (Math.random() < 0.45 ? "L" : "R") : resolvedBatHand;
  const dynPf = getDynamicParkFactors(targetParkId, env, hand);
  if (player.leagueMode === "NPB" && typeof getEraBallparkInfo === "function") {
    const _parkTk = (typeof _pickedNpbKey === "string" && _pickedNpbKey) ? _pickedNpbKey : player.teamKey;
    const _baseT = (typeof teamsData !== "undefined" && teamsData[_parkTk]) ? teamsData[_parkTk] : null;
    const _eraP = getEraBallparkInfo(_parkTk, player.calendarYear, player);
    if (_baseT && _eraP && _eraP.pfHR && _baseT.pfHR && _eraP.pfHR !== _baseT.pfHR) {
      const hrRatio = _eraP.pfHR / _baseT.pfHR;
      return { ...dynPf, hr: Number((dynPf.hr * hrRatio).toFixed(3)) };
    }
  }
  return dynPf;
}

/**
 * リリーフ投手の現在の起用序列（ティア）を返す。
 * - "CLOSER": 守護神（セーブ機会中心）
 * - "SETUP":  勝ちパターン・セットアッパー（高確率でホールド機会）
 * - "MIDDLE": 接戦中継ぎ（中確率でホールド機会）
 * - "MOPUP":  敗戦処理・ビハインド要員（H/S機会なし）
 */
function getBullpenTier(isFarm = false) {
  const s = player.stats || {};
  // Ver 4.27: リリーフ評価からスタミナ・守備を除外し、実戦4項目（球速・制球・変化球・回復）で査定
  const rel4Stat = ((s.velocity || 40) + (s.control || 40) + (s.breaking || 40) + (s.recovery ?? 40)) / 4;
  const mainStat = ((s.velocity || 40) + (s.control || 40) + (s.breaking || 40)) / 3;
  const top2Stat = [s.velocity || 40, s.control || 40, s.breaking || 40].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) / 2;
  const reliefCore = Math.max(rel4Stat, mainStat * 0.70 + top2Stat * 0.30);
  const trust = player.managerTrust ?? 50;

  if (isFarm) {
    if (trust >= 62 && reliefCore >= 52) return "FARM_CLOSER";
    return "MOPUP";
  }

  const c1 = player.current1 || {};
  const totalG1 = (player.career1?.g || 0) + (c1.g || 0);
  const isMLB = player.leagueMode === "MLB";
  const rival = player.rivalRating ?? (isMLB ? 68 : 54);
  const rivalShift = Math.max(-3, Math.min(6, (rival - 54) * 0.25));

  const curG = c1.g || 0;
  const curOuts = c1.ipOuts || 0;
  let curEra = null;
  let curWhip = null;
  if ((curG >= 10 || curOuts >= 30) && typeof calcPitcherRates === "function") {
    const pr = calcPitcherRates(c1);
    const e = parseFloat(pr.era);
    const w = parseFloat(pr.whip);
    if (!isNaN(e)) curEra = e;
    if (!isNaN(w)) curWhip = w;
  }

  const isSolidPerf = curEra !== null && curG >= 15 && curEra <= 3.35 && (curWhip === null || curWhip <= 1.15);
  const isHotPerf = curEra !== null && curG >= 15 && curEra <= 2.25 && (curWhip === null || curWhip <= 1.05);
  const isGreatPerf = curEra !== null && curG >= 22 && curEra <= 1.75 && (curWhip === null || curWhip <= 0.95);
  const perfEase = isGreatPerf ? 3.5 : (isHotPerf ? 2.0 : (isSolidPerf ? 1.0 : 0));
  const isSlumpingBad = curEra !== null && curEra >= 4.50;
  const isSlumpingSetup = curEra !== null && ((curG >= 15 && curEra >= 3.60) || curEra >= 3.90);

  if (player.pitcherRole === "CP") {
    const cpMinG = trust >= 75 ? 18 : 15;
    const isCpSlumpingBad = curEra !== null && curG >= cpMinG && curEra >= 4.80;
    if (trust >= 60 && reliefCore >= 52 && !isCpSlumpingBad) return "CLOSER";
    if (trust >= 56 && reliefCore >= 50) return "SETUP";
    return "MIDDLE";
  }

  const setupTrustReq = Math.round(76 + rivalShift * 0.6 - perfEase);
  const setupStatReq = 56 + rivalShift * 0.45 - perfEase * 0.6;
  // Ver 4.27: 結果優先ルート（ベテラン技巧派でも防御率1点台で勝ちパターンへ昇格）
  if (!isSlumpingSetup && !isSlumpingBad && (
    (trust >= setupTrustReq && reliefCore >= setupStatReq && totalG1 >= 32)
    || (isGreatPerf && trust >= 55 && curG >= 22)
  )) {
    return "SETUP";
  }

  const midTrustReq = Math.round(64 + rivalShift * 0.5 - perfEase * 0.5);
  const midStatReq = 50 + rivalShift * 0.4 - perfEase * 0.4;
  if (!isSlumpingBad && (
    (trust >= midTrustReq && reliefCore >= midStatReq && totalG1 >= 16)
    || (isHotPerf && trust >= 45 && curG >= 15)
    || (isSolidPerf && reliefCore >= 50 && trust >= 36 && totalG1 >= 25)
  )) {
    return "MIDDLE";
  }

  return "MOPUP";
}

/**
 * 投手の1登板分の結果をシミュレートして成績に加算する。
 * @param {object} targetStats
 * @param {string} role - "SP" | "RP" | "CP"
 * @param {boolean} isFarm
 */
function processPitcherGame(targetStats, role, isFarm = false, options = {}) {
  const s = getEffectiveStats(isFarm);
  const condMod = conditionData[player.conditionIdx].mod + getSeasonTraitMod(player.current1?.teamG || 0);
  const effCondPit = 1.0 + (condMod - 1.0) * 0.40;
  const isMLB = player.leagueMode === "MLB";
  const pf = getMatchParkFactors(isFarm);
  const ballEnv = isFarm ? 1.0 : getLeagueBallEnvironment();

  // 投手総合力
  const vel = (s.velocity || 40) * effCondPit;
  const ctl = (s.control || 40) * effCondPit;
  const sta = (s.stamina || 40) * effCondPit;
  const brk = (s.breaking || 40) * effCondPit;
  const rec = (s.recovery ?? 40) * effCondPit;
  const def = (s.defense ?? 40) * effCondPit;
  const avgRaw = (s.velocity + s.control + s.stamina + s.breaking + (s.recovery ?? 40) + (s.defense ?? 40)) / 6;

  const mLvlPit = (isFarm && player.leagueMode === "MLB") ? getMlbMinorLevel(player) : "3A";
  const pitTierKey = isFarm ? (player.leagueMode === "MLB" ? mLvlPit : (player.leagueMode || "NPB")) : (player.leagueMode || "NPB");
  const pitTierProf = getLeagueTierProfile(pitTierKey);
  const nonMlbFarmPitMod = (isFarm && player.leagueMode !== "MLB") ? 0.88 : 1.0;
  const levelFactor = pitTierProf.pitLevelFactor * nonMlbFarmPitMod;
  const pitHrLevelMod = pitTierProf.batHr * nonMlbFarmPitMod;

  const _eraUsagePG = (!isFarm && player.leagueMode === "NPB" && typeof getEraUsageProfile === "function")
    ? getEraUsageProfile(player)
    : null;
  const _reliefEraMode = (_eraUsagePG && _eraUsagePG.reliefEraMode) ? _eraUsagePG.reliefEraMode : "MODERN";

  // 1軍で信頼度・能力がまだ低い先発は、一部ロングリリーフ（敗戦処理）としてテスト起用される
  let effectiveRole = role;
  if (!isFarm && role === "SP" && player.managerTrust < 48 && avgRaw < 48 && Math.random() < 0.35) {
    effectiveRole = "RP";
  } else if (!isFarm && role !== "SP" && _reliefEraMode === "PRE_SAVE" && Math.random() < 0.12) {
    // 1973年以前の未分業期：救援登録でも谷間・ダブルヘッダーでときどき先発（スイングマン）に回る
    effectiveRole = "SP";
  }

  const bullpenTier = effectiveRole !== "SP" ? getBullpenTier(isFarm) : null;
  // 勝ちパターン・抑え（1イニング全力投球＋打順1巡目効果）は分業制確立後にフル発揮（複数回跨ぎの時代は控えめ）
  const isHighLevRelief = effectiveRole !== "SP" && (bullpenTier === "CLOSER" || bullpenTier === "SETUP");
  let fullPowerReliefMult = isHighLevRelief ? 1.055 : (effectiveRole !== "SP" ? 1.020 : 1.0);
  let reliefBipMod = isHighLevRelief ? 0.90 : (effectiveRole !== "SP" ? 0.94 : 1.0);
  let reliefHrMod = isHighLevRelief ? 0.86 : (effectiveRole !== "SP" ? 0.93 : 1.0);
  if (effectiveRole !== "SP") {
    if (_reliefEraMode === "PRE_SAVE") {
      fullPowerReliefMult = isHighLevRelief ? 1.015 : 1.005;
      reliefBipMod = isHighLevRelief ? 0.96 : 0.98;
      reliefHrMod = isHighLevRelief ? 0.94 : 0.97;
    } else if (_reliefEraMode === "FIREMAN") {
      fullPowerReliefMult = isHighLevRelief ? 1.030 : 1.012;
      reliefBipMod = isHighLevRelief ? 0.93 : 0.96;
      reliefHrMod = isHighLevRelief ? 0.90 : 0.95;
    } else if (_reliefEraMode === "TRANSITION") {
      fullPowerReliefMult = isHighLevRelief ? 1.045 : 1.016;
      reliefBipMod = isHighLevRelief ? 0.915 : 0.95;
      reliefHrMod = isHighLevRelief ? 0.88 : 0.94;
    }
  }

  targetStats.g++;
  if (effectiveRole === "SP") {
    targetStats.gs++;
  } else if (typeof recordPitcherRoleGame === "function") {
    recordPitcherRoleGame(targetStats, bullpenTier);
  }

  // 目標投球回（アウト数）の決定
  let targetOuts = 3;
  if (effectiveRole === "SP") {
    const staDelta = sta - 50;
    const leagueBase = isFarm
      ? 5.5
      : (isMLB ? 5.35 : (player.leagueMode === "NPB" ? 5.65 : 5.45));
    // スタミナ差をイニング数へ反映（70超は緩やかに逓減し、鉄腕エースでも平均7回前後へ収める）
    const staOver70Slope = (!isMLB && !isFarm && player.leagueMode === "NPB") ? 0.032 : 0.025;
    const staInningBonus = sta <= 70
      ? staDelta * 0.048
      : (20 * 0.048 + (sta - 70) * staOver70Slope);
    const jitter = (Math.random() * 1.4 - 0.7) * Math.max(0.75, 1.05 - Math.max(0, staDelta) * 0.005);
    let baseInnings = leagueBase + staInningBonus + jitter;
    if (sta >= 70 && Math.random() < (0.04 + Math.max(0, sta - 70) * 0.004)) {
      baseInnings += 0.7 + Math.random() * 0.7;
    }
    const _eraSpRules = (!isFarm && player.leagueMode === "NPB" && typeof getEraEffectiveRules === "function")
      ? getEraEffectiveRules(player)
      : null;
    const _spWlMult = (_eraSpRules && _eraSpRules.spWorkloadMult) ? _eraSpRules.spWorkloadMult : 1.0;
    if (_spWlMult !== 1.0) {
      baseInnings *= (1 + (_spWlMult - 1) * 0.55);
    }
    targetOuts = Math.round(Math.max(3.0, Math.min(9.0, baseInnings)) * 3);
    // 完投判定：スタミナ85を現代NPBトップ層（年3完投前後）とし、時代別先発負荷倍率を連動
    const cgThresholdOuts = _spWlMult >= 1.20 ? 18 : 21;
    const staUpTo85 = Math.min(17, Math.max(0, sta - 68));
    const staOver85 = Math.max(0, sta - 85);
    const cgRawProb = sta >= 68
      ? (isMLB
        ? (0.010 + staUpTo85 * 0.0045 + staOver85 * 0.0020)
        : (0.035 + staUpTo85 * 0.0155 + staOver85 * 0.0035))
      : 0;
    let cgFinalProb = Math.min(isMLB ? 0.12 : 0.33, cgRawProb);
    if (_spWlMult !== 1.0) {
      cgFinalProb = Math.min(0.85, cgFinalProb * Math.pow(_spWlMult, 2.2));
    }
    if (targetOuts >= cgThresholdOuts && sta >= 68 && Math.random() < cgFinalProb) {
      targetOuts = 27;
    }
  } else if (_reliefEraMode === "PRE_SAVE") {
    // 1950〜1973年（未分業期）：救援でも平均2回前後（5〜8アウト）、ロングは3回超（宮田征典・当時50登板平均122回水準）
    if (bullpenTier === "MOPUP") {
      targetOuts = Math.random() < 0.45 ? (Math.random() < 0.5 ? 8 : 9) : 6;
    } else if (bullpenTier === "CLOSER" || bullpenTier === "SETUP") {
      const rRoll = Math.random();
      targetOuts = rRoll < 0.25 ? 8 : (rRoll < 0.65 ? 6 : 5);
    } else {
      const rRoll = Math.random();
      targetOuts = rRoll < 0.25 ? 7 : (rRoll < 0.68 ? 6 : 4);
    }
  } else if (_reliefEraMode === "FIREMAN") {
    // 1974〜1989年（ファイアマン期）：7〜8回途中から跨いで1.5〜2回（江夏・鹿取・斉藤明夫水準）
    if (bullpenTier === "MOPUP") {
      targetOuts = Math.random() < 0.45 ? 6 : 5;
    } else if (bullpenTier === "CLOSER" || bullpenTier === "SETUP") {
      const rRoll = Math.random();
      targetOuts = rRoll < 0.30 ? 6 : (rRoll < 0.72 ? 5 : 4);
    } else {
      const rRoll = Math.random();
      targetOuts = rRoll < 0.35 ? 6 : (rRoll < 0.75 ? 4 : 3);
    }
  } else if (_reliefEraMode === "TRANSITION") {
    // 1990〜2004年（過渡期）：抑えは1〜1.3回へ短縮、中継ぎは1.2〜1.5回の跨ぎが混在
    if (bullpenTier === "MOPUP") {
      targetOuts = Math.random() < 0.40 ? 6 : 4;
    } else if (bullpenTier === "CLOSER") {
      targetOuts = Math.random() < 0.22 ? 4 : 3;
    } else if (bullpenTier === "SETUP") {
      targetOuts = Math.random() < 0.30 ? 4 : 3;
    } else {
      targetOuts = Math.random() < 0.35 ? (Math.random() < 0.5 ? 5 : 4) : 3;
    }
  } else if (bullpenTier === "MOPUP") {
    targetOuts = Math.random() < 0.35 ? (Math.random() < 0.5 ? 5 : 6) : 3;
  } else if (bullpenTier === "CLOSER") {
    targetOuts = Math.random() < 0.03 ? 4 : 3;
  } else if (bullpenTier === "SETUP") {
    targetOuts = Math.random() < 0.03 ? 4 : (Math.random() < 0.06 ? 2 : 3);
  } else {
    targetOuts = Math.random() < 0.05 ? (Math.random() < 0.6 ? 4 : 5) : (Math.random() < 0.08 ? 2 : 3);
  }

  let gH = 0, gHR = 0, gBB = 0, gHBP = 0, gSO = 0, gR = 0, gER = 0;
  let actualOuts = 0;
  let outsRemaining = targetOuts;
  let totalBattersFaced = 0;

  // イニングごとの打者対戦（BF）シミュレーション
  while (outsRemaining > 0) {
    const innTargetOuts = Math.min(3, outsRemaining);
    outsRemaining -= innTargetOuts;

    // リリーフのスタミナ切れ判定（先発の終盤減衰は打者ループ内の lateFatigue に一本化）
    const fatigueDrop = (effectiveRole !== "SP" && totalBattersFaced > 14)
      ? Math.max(0.84, 1.0 - (totalBattersFaced - 14) * 0.018)
      : 1.0;

    const effVel = vel * fullPowerReliefMult * fatigueDrop;
    const effBrk = brk * fullPowerReliefMult * fatigueDrop;
    const effCtl = ctl * fatigueDrop;

    // 1打者あたりの結果確率（LEAGUE_TIER_CONFIG の pitLevelFactor ＆ batHr を全8リーグ・マイナー階級で統一適用）
    const isMajorLevel = isMLB && !isFarm;
    const isKbo1 = player.leagueMode === "KBO" && !isFarm;
    const isCpbl1 = player.leagueMode === "CPBL" && !isFarm;
    const mlbKMod = isMajorLevel ? 0.99 : (isKbo1 ? 0.92 : (isCpbl1 ? 0.94 : 1.0));
    const doctorKMult = player.type === "ドクターK型" ? 1.08 : 1.0;
    const pfType = player.pitchForm || "THREE_QUARTER";
    const isAdaptPit = !isFarm && (player.formSwitchAdaptYears || 0) > 0;
    const isUnderFirstSight = pfType === "UNDER" && !isFarm && (Boolean(player.leagueFirstYear) || Boolean(options && options.isInternational));
    const formKMod = pfType === "OVER" ? 1.06 : (pfType === "UNDER" ? 0.90 : 1.0);
    const formBbMod = (pfType === "SIDE" ? 0.92 : (pfType === "UNDER" ? 0.91 : 1.0)) * (isAdaptPit ? 1.12 : 1.0);
    const formHrMod = (pfType === "SIDE" ? 0.94 : (pfType === "UNDER" ? 0.90 : 1.0)) * (isUnderFirstSight ? 0.88 : 1.0);
    const formBipMod = (pfType === "SIDE" && effectiveRole !== "SP" ? 0.95 : (pfType === "UNDER" ? 1.08 : 1.0)) * (isUnderFirstSight ? 0.85 : 1.0) * (isAdaptPit ? 1.05 : 1.0);
    // 現代NPB水準（K% 約19〜21% / BB% 約7.5% / 被HR率 約1.8%）を基準に設定
    const isJpIndieP = player.leagueMode === "JP_INDIE";
    const indPitKBoost = isJpIndieP ? (pitTierProf.tier === 1 ? 1.24 : (pitTierProf.tier === 2 ? 1.16 : 1.10)) : 1.0;
    const baseK = effectiveRole === "SP" ? 0.192 : 0.218;
    const maxK = effectiveRole === "SP" ? (isJpIndieP ? 0.38 : 0.37) : (isJpIndieP ? 0.42 : 0.41);
    const slumpPitKind = player.seasonSlump ? player.seasonSlump.kind : "";
    const slumpKMod = slumpPitKind === "PIT_STUFF" ? 0.94 : (slumpPitKind === "INJURY_AFTEREFFECT" ? 0.97 : 1.0);
    const slumpBbMod = slumpPitKind === "PIT_COMMAND" ? 1.06 : 1.0;
    const slumpHrMod = slumpPitKind === "PIT_COMMAND" ? 1.07 : (slumpPitKind === "PIT_STUFF" ? 1.06 : (slumpPitKind === "INJURY_AFTEREFFECT" ? 1.03 : 1.0));
    const slumpBipMod = slumpPitKind === "PIT_COMMAND" ? 1.04 : 1.0;
    const sVarP = getEffectiveSeasonVariance(player);
    const sScoP = getSeasonScoutingMods(player, isFarm);
    const craftMitigation = Math.max(0, Math.min(0.55, (effBrk - 50) * 0.012 + (effCtl - 55) * 0.008));
    const rawLowVelKPen = effVel < 65 ? Math.min(0.068, (65 - effVel) * 0.0018) : 0;
    const lowVelKPen = rawLowVelKPen * (1 - craftMitigation);
    const minKFloor = (effBrk >= 55 || effCtl >= 65)
      ? Math.min(0.135, 0.098 + Math.max(0, effBrk - 50) * 0.00065 + Math.max(0, effCtl - 60) * 0.00055)
      : 0.095;
    const _eraPitSoMult = (!isFarm && player.leagueMode === "NPB" && typeof getEraEffectiveRules === "function")
      ? (getEraEffectiveRules(player).soMult || 1.0)
      : 1.0;
    const kProb = Math.max(minKFloor * Math.min(1.0, _eraPitSoMult), Math.min(maxK, (baseK + (effVel * 1.22 + effBrk * 0.78 - 100) * 0.00138 - lowVelKPen) * doctorKMult * mlbKMod * formKMod * indPitKBoost * slumpKMod * sScoP.kMult * _eraPitSoMult));
    const lowCtlPenalty = effCtl < 48 ? (48 - effCtl) * 0.00110 : 0;
    const mlbBbAdj = isMajorLevel ? 0.88 : 1.0;
    const bbProb = Math.max(isJpIndieP ? 0.025 : (isMajorLevel ? 0.042 : 0.048), Math.min(0.200, (0.094 - (effCtl - 50) * 0.00095 + lowCtlPenalty) * levelFactor * mlbBbAdj * pf.bb * formBbMod * slumpBbMod * sScoP.bbMult));
    const hbpProb = Math.max(0.003, 0.009 - effCtl * 0.0001);
    const leagueHrAdj = isMajorLevel ? 1.28 : (isKbo1 ? 1.20 : 1.0);
    const hrProb = Math.max(isJpIndieP ? 0.005 : 0.0075, Math.min(0.070, (0.0215 - (effVel * 0.45 + effCtl * 0.30 + effBrk * 0.25 - 50) * 0.00024) * levelFactor * leagueHrAdj * pf.hr * ballEnv * pitHrLevelMod * formHrMod * reliefHrMod * slumpHrMod * sVarP.pitHrMult * sScoP.hrMult));
    const bipHitProb = Math.max(isJpIndieP ? 0.105 : 0.122, Math.min(0.285, (0.202 - (effVel + effBrk - 100) * 0.00050 - (def - 50) * 0.00022) * levelFactor * pf.single * ballEnv * formBipMod * reliefBipMod * slumpBipMod * sVarP.bipHitMult * sScoP.bipHitMult));

    let innOuts = 0;
    let innH = 0, innHR = 0, innBB = 0, innHBP = 0, innSO = 0;
    let safetyBF = 0;

    while (innOuts < innTargetOuts && safetyBF < 15) {
      safetyBF++;
      totalBattersFaced++;

      // 先発の終盤スタミナ切れ（打者22〜24人超からスタミナに応じて球威・制球がわずかに減衰）
      let curKProb = kProb;
      let curBbProb = bbProb;
      let curBipHitProb = bipHitProb;
      if (effectiveRole === "SP") {
        const fatigueThreshold = 22 + Math.max(0, (sta - 50) * 0.12);
        if (totalBattersFaced > fatigueThreshold) {
          const perBfDecay = Math.max(0.012, 0.025 - Math.max(0, sta - 50) * 0.00025);
          const lateFatigue = Math.min(0.18, (totalBattersFaced - fatigueThreshold) * perBfDecay);
          curKProb *= (1 - lateFatigue * 0.6);
          curBbProb *= (1 + lateFatigue * 0.7);
          curBipHitProb *= (1 + lateFatigue * 0.8);
        }
      }

      const r = Math.random();

      if (r < curKProb) {
        innSO++;
        innOuts++;
      } else if (r < curKProb + curBbProb) {
        innBB++;
      } else if (r < curKProb + curBbProb + hbpProb) {
        innHBP++;
      } else if (r < curKProb + curBbProb + hbpProb + hrProb) {
        innH++;
        innHR++;
      } else if (r < curKProb + curBbProb + hbpProb + hrProb + curBipHitProb) {
        innH++;
      } else {
        // インプレーアウト（走者有かつ残アウト余裕時は併殺打あり）
        if (innOuts <= innTargetOuts - 2 && (innH - innHR + innBB + innHBP) >= 1 && Math.random() < 0.12) {
          innOuts += 2;
        } else {
          innOuts++;
        }
      }
    }

    actualOuts += innOuts;
    gH += innH;
    gHR += innHR;
    gBB += innBB;
    gHBP += innHBP;
    gSO += innSO;

    // このイニングの失点計算（走者数と長打・連打による生還から算出）
    const nonHrRunners = (innH - innHR) + innBB + innHBP;
    let innR = innHR;
    if (nonHrRunners >= 1) {
      const clutchResist = Math.max(0.88, Math.min(1.12, 1.00 - (effCtl + def - 100) * 0.0012)) * sVarP.clutchMult;
      for (let idx = 0; idx < nonHrRunners; idx++) {
        const scoreProb = idx === 0 ? 0.12 : (idx === 1 ? 0.44 : (idx === 2 ? 0.67 : 0.82));
        if (Math.random() < scoreProb * clutchResist) innR++;
      }
    }

    const unearnedProb = Math.max(0.03, 0.095 - (def - 40) * 0.0012);
    const innER = (innR > 0 && Math.random() < unearnedProb) ? Math.max(0, innR - 1) : innR;
    gR += innR;
    gER += innER;

    // 先発で序盤に大量失点したら早期KO降板
    if (effectiveRole === "SP" && gR >= 6 && actualOuts >= 6 && outsRemaining > 0) {
      break;
    }
    // リリーフで3失点以上したら降板
    if (effectiveRole !== "SP" && gR >= 3) {
      break;
    }
  }

  targetStats.ipOuts += actualOuts;
  targetStats.h += gH;
  targetStats.hr += gHR;
  targetStats.bb += gBB;
  targetStats.hbp += gHBP;
  targetStats.so += gSO;
  targetStats.r += gR;
  targetStats.er += gER;

  let gotWin = false, gotLoss = false, gotHold = false, gotSave = false;

  // 勝敗・セーブ・ホールド・完投・完封・QS・ノーヒットノーラン判定（起用序列に応じる）
  if (effectiveRole === "SP") {
    if (actualOuts >= 18 && gER <= 3) {
      targetStats.qs = (targetStats.qs || 0) + 1;
    }
    if (actualOuts >= 27) {
      targetStats.cg++;
      if (gR === 0) targetStats.sho++;
      if (!isFarm && gH === 0 && gR === 0) {
        if (!player.pendingPitcherHighlights) player.pendingPitcherHighlights = [];
        if (gBB === 0 && gHBP === 0) {
          targetStats.perfectGames = (targetStats.perfectGames || 0) + 1;
          targetStats.noHitters = (targetStats.noHitters || 0) + 1;
          player.fanSupport = Math.min(100, player.fanSupport + 12);
          player.managerTrust = Math.min(100, player.managerTrust + 6);
          player.pendingPitcherHighlights.push(`👑 <span style="color:#b7791f; font-weight:bold;">【球史に刻む伝説】9回${gSO}奪三振で「完全試合（パーフェクトゲーム）」達成！！</span>`);
        } else {
          targetStats.noHitters = (targetStats.noHitters || 0) + 1;
          player.fanSupport = Math.min(100, player.fanSupport + 8);
          player.managerTrust = Math.min(100, player.managerTrust + 4);
          player.pendingPitcherHighlights.push(`🔥 <span style="color:#c53030; font-weight:bold;">【歴史的快挙】9回${gSO}奪三振・無安打無得点「ノーヒットノーラン」達成！！</span>`);
        }
      }
    }
    const fullInn = Math.ceil(actualOuts / 3);
    const rankAdj = player.lastTeamRank ? (3.5 - player.lastTeamRank) * 0.015 : 0;
    const runProbPerInn = Math.max(0.22, Math.min(0.40, (0.305 + rankAdj) * ballEnv));
    let runSupport = 0;
    for (let i = 0; i < fullInn; i++) {
      if (Math.random() < runProbPerInn) runSupport += (Math.random() < 0.32 ? 2 : 1);
    }

    if (actualOuts >= 15) {
      if (runSupport > gR) {
        const holdLeadProb = actualOuts >= 27 ? 1.0 : (actualOuts >= 21 ? 0.85 : 0.80);
        if (Math.random() < holdLeadProb) { targetStats.w++; gotWin = true; }
      } else if (runSupport < gR) {
        if (Math.random() < 0.84) { targetStats.l++; gotLoss = true; }
      }
    } else if (runSupport < gR && Math.random() < 0.86) {
      targetStats.l++;
      gotLoss = true;
    }
  } else if (bullpenTier === "MOPUP") {
    // 敗戦処理・ビハインド登板：ホールド・セーブはつかない（稀に味方の逆転勝ちや追加失点負けのみ）
    if (gR === 0 && Math.random() < 0.04) {
      targetStats.w++; gotWin = true;
    } else if (gR >= 3 && Math.random() < 0.30) {
      targetStats.l++; gotLoss = true;
    }
  } else if (bullpenTier === "MIDDLE") {
    // 接戦中継ぎ：ホールド機会が少しずつ発生
    if (gR === 0 && Math.random() < 0.54) {
      targetStats.hld++; gotHold = true;
    } else if (gR === 0 && Math.random() < 0.09) {
      targetStats.w++; gotWin = true;
    } else if (gR >= 2 && Math.random() < 0.48) {
      targetStats.l++; gotLoss = true;
    } else if (gR === 1 && Math.random() < 0.22) {
      targetStats.hld++; gotHold = true;
    }
  } else if (bullpenTier === "SETUP") {
    // セットアッパー（勝ちパターン）：高確率でホールド機会＋守護神休養日の代役セーブ（年2〜3S）
    if (gR === 0 && Math.random() < 0.05) {
      targetStats.sv++; gotSave = true;
    } else if (gR === 0 && Math.random() < 0.70) {
      targetStats.hld++; gotHold = true;
    } else if (gR === 0 && Math.random() < 0.12) {
      targetStats.w++; gotWin = true;
    } else if (gR >= 2 && Math.random() < 0.50) {
      targetStats.l++; gotLoss = true;
    } else if (gR === 1 && Math.random() < 0.35) {
      targetStats.hld++; gotHold = true;
    }
  } else if (bullpenTier === "FARM_CLOSER") {
    // 2軍の抑え格
    if ((gR === 0 || (gR === 1 && Math.random() < 0.35)) && Math.random() < 0.40) {
      targetStats.sv++; gotSave = true;
    } else if (gR >= 2 && Math.random() < 0.45) {
      targetStats.l++; gotLoss = true;
    } else if (gR === 0 && Math.random() < 0.10) {
      targetStats.w++; gotWin = true;
    }
  } else {
    // CLOSER（現実的なセーブ機会率：チーム順位に応じて58〜74%、同点サヨナラ勝ち・救援失敗の勝敗比を適正化）
    const rankSvAdj = player.lastTeamRank ? (3.5 - player.lastTeamRank) * 0.025 : 0;
    const isSaveOpp = Math.random() < Math.max(0.58, Math.min(0.74, 0.66 + rankSvAdj));
    if (isSaveOpp) {
      if (gR === 0 || (gR === 1 && Math.random() < 0.40)) {
        targetStats.sv++; gotSave = true;
      } else {
        if (Math.random() < 0.42) { targetStats.l++; gotLoss = true; }
        else if (Math.random() < 0.18) { targetStats.w++; gotWin = true; }
      }
    } else {
      if (gR === 0 && Math.random() < 0.22) { targetStats.w++; gotWin = true; }
      else if (gR >= 2 && Math.random() < 0.38) { targetStats.l++; gotLoss = true; }
    }
  }

  // 時代別制度（セーブ1974年〜・ホールド2005年〜）および複数回跨ぎ時の救援勝利（W）補正
  if (!isFarm && effectiveRole !== "SP" && player.leagueMode === "NPB") {
    const _instPG = typeof getEraInstitutionalRules === "function" ? getEraInstitutionalRules(player) : null;
    if (_instPG && _instPG.useHistoricalRules) {
      if (!_instPG.hasSave && gotSave) {
        targetStats.sv = Math.max(0, (targetStats.sv || 0) - 1);
        gotSave = false;
        // セーブ制定前は複数回締めた際に救援勝利（W）がつきやすい（宮田征典ら）
        if (!gotWin && !gotLoss && gR <= 1 && Math.random() < 0.34) {
          targetStats.w++; gotWin = true;
        }
      }
      if (!_instPG.hasHold && gotHold) {
        targetStats.hld = Math.max(0, (targetStats.hld || 0) - 1);
        gotHold = false;
        if (!gotWin && !gotLoss && gR === 0 && actualOuts >= 5 && Math.random() < 0.20) {
          targetStats.w++; gotWin = true;
        }
      }
    }
    if (!gotWin && !gotLoss && !gotSave && gR === 0 && actualOuts >= 5) {
      const extraWinProb = _reliefEraMode === "PRE_SAVE" ? 0.18 : (_reliefEraMode === "FIREMAN" ? 0.12 : 0);
      if (extraWinProb > 0 && Math.random() < extraWinProb) {
        targetStats.w++; gotWin = true;
      }
    }
  }

  // 登板結果に応じて監督信頼度とファン支持率を増減（敗戦処理でも無失点なら信頼度を稼いで昇格できる）
  if (!isFarm) {
    player.fanSupport = Math.min(100, player.fanSupport + gSO * 0.05);
    if (effectiveRole === "SP") {
      if (actualOuts >= 18 && gER <= 3) {
        player.managerTrust = Math.min(100, player.managerTrust + 0.7);
        player.fanSupport = Math.min(100, player.fanSupport + 0.5);
      }
      if (gotWin) {
        player.managerTrust = Math.min(100, player.managerTrust + 0.7);
        player.fanSupport = Math.min(100, player.fanSupport + 0.7);
      }
      if (actualOuts >= 27 && gR === 0) {
        player.managerTrust = Math.min(100, player.managerTrust + 1.2);
        player.fanSupport = Math.min(100, player.fanSupport + 1.5);
      }
      if (gER >= 4 || gotLoss) {
        player.managerTrust = Math.max(0, player.managerTrust - (gER >= 5 ? 1.0 : 0.5));
      }
    } else {
      if (gR === 0) {
        // 敗戦処理で無失点を重ねると監督の目に留まり信頼度が上がる（昇格は段階的に）
        const trustGain = bullpenTier === "MOPUP" ? 0.40 : (bullpenTier === "MIDDLE" ? 0.32 : 0.28);
        player.managerTrust = Math.min(100, player.managerTrust + trustGain);
        player.fanSupport = Math.min(100, player.fanSupport + 0.2);
      }
      if (gotHold || gotSave || gotWin) {
        player.managerTrust = Math.min(100, player.managerTrust + 0.28);
        player.fanSupport = Math.min(100, player.fanSupport + 0.35);
      }
      if (gR >= 2 || gotLoss) {
        player.managerTrust = Math.max(0, player.managerTrust - 0.75);
      }
    }
  } else {
    // 2軍での好投も監督信頼度に少しずつ反映
    if (effectiveRole === "SP" && actualOuts >= 15 && gER <= 2) {
      player.managerTrust = Math.min(100, player.managerTrust + 0.35);
    } else if (effectiveRole !== "SP" && gR === 0) {
      player.managerTrust = Math.min(100, player.managerTrust + 0.25);
    }
  }
}

function getProspectRoleBadge(ageVal, ovrVal, isMLB = false) {
  if (!player || player.isIkusei) return null;
  const age = typeof ageVal === "number" ? ageVal : (player.age || 25);
  const ovr = typeof ovrVal === "number" ? ovrVal : getPlayerOvr(player);
  const maxProspectAge = isMLB ? 23 : 22;
  if (age > maxProspectAge) return null;

  const draftRank = player.draftRank || 99;
  const isHighExpectation = Boolean(player.isGenius) || draftRank <= 2 || ovr >= 54;
  if (!isHighExpectation) return null;

  if (player.isGenius || ovr >= 60 || (draftRank === 1 && age <= 21)) {
    return { name: isMLB ? "トッププロスペクト" : "トッププロスペクト", cls: "role-plat" };
  }
  return { name: "プロスペクト", cls: "role-plat" };
}

function getPitcherRoleInfo(s1, posName, isMLB = false, isCurrentSeason = false, opts = {}) {
  const prospectAge = opts.age ?? (player ? player.age : 25);
  const prospectOvr = opts.ovr ?? (player ? getPlayerOvr(player) : 50);

  if (!s1 || (s1.g || 0) === 0) {
    if (isCurrentSeason && player) {
      if (isMLB) {
        if (player.mlbRosterStatus === "MINORS") {
          return getProspectRoleBadge(prospectAge, prospectOvr, true) || { name: "マイナー", cls: "role-farm" };
        }
        return { name: "メジャー枠", cls: "role-reg" };
      }
      if (!player.isIkusei) {
        if (posName === "抑え投手") {
          const cpTierEarly = typeof getBullpenTier === "function" ? getBullpenTier(false) : "CLOSER";
          return cpTierEarly === "CLOSER" ? { name: "守護神", cls: "role-main" } : { name: "守護神候補", cls: "role-reg" };
        }
        if (posName === "中継ぎ投手") {
          const rpTierEarly = typeof getBullpenTier === "function" ? getBullpenTier(false) : "MOPUP";
          if (rpTierEarly === "SETUP") return { name: "勝ちパターン（7回）", cls: "role-main" };
          if (rpTierEarly === "MIDDLE") return { name: "接戦・中継ぎ", cls: "role-reg" };
          return { name: "敗戦処理", cls: "role-sub" };
        }
        return getProspectRoleBadge(prospectAge, prospectOvr, false) || { name: "先発ローテ", cls: "role-reg" };
      }
    }
    return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: isMLB ? "マイナー" : "2軍", cls: "role-farm" };
  }
  const regOuts = (isMLB ? 162 : 143) * 3;
  const isStarter = (s1.gs || 0) > (s1.g - (s1.gs || 0)) || (posName === "先発投手" && (s1.gs || 0) >= 1);
  const eraNum = (s1.ipOuts || 0) > 0 ? ((s1.er || 0) * 27) / s1.ipOuts : 99;

  if (isStarter) {
    const ipOuts = s1.ipOuts || 0;
    const gs = s1.gs || 0;
    const w = s1.w || 0;
    const cg = s1.cg || 0;
    const aceOutsThreshold = (isMLB ? 170 : 165) * 3;

    if (ipOuts >= aceOutsThreshold && (eraNum <= 1.95 || w >= 15)) {
      return { name: isMLB ? "MLB大エース" : "球界の大エース", cls: "role-ace" };
    }
    if (ipOuts >= regOuts && (eraNum <= 2.55 || w >= 13)) {
      return { name: isMLB ? "MLBエース" : "不動のエース", cls: "role-ace" };
    }
    if (ipOuts >= regOuts && (ipOuts >= 165 * 3 || cg >= 3)) {
      return { name: "イニングイーター", cls: "role-main" };
    }
    if (ipOuts >= regOuts && eraNum <= 3.30) {
      return { name: isMLB ? "MLB表ローテ" : "表ローテ・2番手", cls: "role-main" };
    }
    if (ipOuts >= regOuts || gs >= 22 || ipOuts >= 375) {
      return { name: "先発ローテ", cls: "role-reg" };
    }
    if (gs >= 12 || ipOuts >= 210) {
      return { name: "ローテ5・6番手", cls: "role-reg" };
    }
    if (gs >= 5 && (ipOuts / Math.max(1, gs)) < 12.0) {
      return { name: "ブルペンデー・第2先発", cls: "role-plat" };
    }
    if (gs >= 5) {
      return { name: "谷間先発", cls: "role-plat" };
    }
    return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: "スポット先発", cls: "role-sub" };
  }

  // リリーフ：今季進行中なら現在のティアも反映、過去履歴なら実績から判定
  const tier = isCurrentSeason ? getBullpenTier(false) : null;
  const sv = s1.sv || 0;
  const hld = s1.hld || 0;
  if (
    (isCurrentSeason && (tier === "CLOSER" || sv >= 10)) ||
    (!isCurrentSeason && (sv >= 10 || (posName === "抑え投手" && sv >= 3)))
  ) {
    if (sv >= 35 && eraNum <= 1.80) return { name: "難攻不落の守護神", cls: "role-ace" };
    if (sv >= 28 && eraNum <= 2.20) return { name: "絶対的守護神", cls: "role-ace" };
    if (sv >= 20 && eraNum >= 3.60) return { name: "劇場型守護神", cls: "role-main" };
    if (sv >= 10 && sv <= 17 && hld >= 10) return { name: "Wストッパー", cls: "role-main" };
    if (sv >= 15 || (isCurrentSeason && tier === "CLOSER")) return { name: "守護神", cls: "role-main" };
    return { name: "守護神候補", cls: "role-reg" };
  }

  const g = s1.g || 0;
  const outsPerG = g > 0 ? (s1.ipOuts || 0) / g : 0;

  if ((hld >= 30 || g >= 55) && eraNum <= 2.00) {
    return { name: "絶対的セットアッパー", cls: "role-ace" };
  }
  if (hld >= 25 || (hld >= 20 && eraNum <= 2.50)) {
    return { name: "中継ぎエース", cls: "role-ace" };
  }
  if (hld >= 18) {
    return { name: "セットアッパー（8回）", cls: "role-main" };
  }
  if ((isCurrentSeason && tier === "SETUP") || (hld >= 10 && (!isCurrentSeason || tier !== "MOPUP"))) {
    return { name: "勝ちパターン（7回）", cls: "role-reg" };
  }
  if (hld >= 8 && eraNum <= 3.30) {
    return { name: "接戦・同点リリーフ", cls: "role-plat" };
  }
  if (outsPerG < 2.7 && eraNum <= 3.30 && g >= 15) {
    return { name: "火消し・ピンチ要員", cls: "role-plat" };
  }
  if ((hld >= 3 && g >= 25) || (isCurrentSeason && tier === "MIDDLE" && hld >= 3)) {
    return { name: "リード時中継ぎ", cls: "role-plat" };
  }
  if (outsPerG >= 4.2 && g >= 10) {
    return { name: "ロングリリーフ", cls: "role-sub" };
  }
  if (isCurrentSeason && tier === "MIDDLE") {
    return { name: "接戦・中継ぎ", cls: "role-reg" };
  }
  if (!isCurrentSeason && (hld >= 1 || g >= 25)) {
    if (g >= 20 && eraNum < 4.20 && hld < 3) {
      return { name: "ビハインド要員", cls: "role-sub" };
    }
    return { name: "中継ぎ待機", cls: "role-plat" };
  }
  if (g >= 20 && eraNum < 4.20) {
    return { name: "ビハインド要員", cls: "role-sub" };
  }
  if (g >= 15) {
    return { name: "敗戦処理", cls: "role-sub" };
  }
  return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: "1軍ブルペン枠", cls: "role-sub" };
}

function getCurrentProjectedRole() {
  if (!player || !player.stats) return { name: "---", cls: "role-sub" };
  const isMLB = player.leagueMode === "MLB";
  if (player.isIkusei) return { name: "育成(2軍)", cls: "role-farm" };
  if (isMLB && (player.mlbRosterStatus === "MAJOR" || player.mlbIlStatus === "60_DAY" || player.mlbIlStatus === "15_DAY")) {
    if ((player.injuryGamesLeft || 0) > 0) {
      if (player.mlbIlStatus === "60_DAY") return { name: "60日IL(40人枠外)", cls: "role-farm" };
      if (player.mlbIlStatus === "15_DAY") return { name: "15日IL(40人枠内)", cls: "role-farm" };
      return { name: "IL(故障者リスト)", cls: "role-farm" };
    }
    if ((player.rehabGamesLeft || 0) > 0) return { name: "ILリハビリ(3A)", cls: "role-farm" };
  }
  if (isMLB && player.mlbRosterStatus === "MINORS") return { name: `${getMlbMinorLevel(player)}マイナー`, cls: "role-farm" };

  const c1 = player.current1 || {};
  const s = player.stats || {};
  const isP = Boolean(player.isPitcher);
  const trust = player.managerTrust || 50;
  const rival = player.rivalRating || (isMLB ? 68 : 54);
  const keys = getStatKeys(isP);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const activeDraftBonus = ((player.leagueMode === "NPB" || player.leagueMode === "KBO") && (player.activeDraftBoost || (player.activeDraftBoostYears || 0) > 0)) ? 3.5 : 0;
  const netScore = avgStat + (trust - 50) * 0.25 + getManagerStyleAgeEvalBonus(player) + activeDraftBonus + Math.max(-10, Math.min(8, (56 - rival) * 0.45));

  if (isP) {
    if ((c1.teamG || 0) >= 24 && (c1.ipOuts || 0) + (c1.g || 0) > 0) {
      return getPitcherRoleInfo(c1, player.posName, isMLB, true);
    }
    const role = player.pitcherRole || "SP";
    if (role === "CP") {
      const cpTierProj = typeof getBullpenTier === "function" ? getBullpenTier(false) : "CLOSER";
      return cpTierProj === "CLOSER" ? { name: "守護神", cls: "role-ace" } : { name: "守護神候補", cls: "role-main" };
    }
    if (role === "RP") {
      const rpTierProj = typeof getBullpenTier === "function" ? getBullpenTier(false) : "MOPUP";
      if (rpTierProj === "SETUP") return { name: "勝ちパターン（セットアッパー）", cls: "role-main" };
      if (rpTierProj === "MIDDLE") return { name: "接戦・中継ぎ", cls: "role-reg" };
      return { name: "敗戦処理・ビハインド", cls: "role-sub" };
    }
    if (netScore >= 68) return { name: "不動のエース", cls: "role-ace" };
    if (netScore >= 60) return { name: "ローテ2番手", cls: "role-main" };
    if (netScore >= 52) return { name: "ローテ5・6番手", cls: "role-reg" };
    return getProspectRoleBadge(player.age, getPlayerOvr(player), isMLB) || { name: "2軍調整", cls: "role-farm" };
  }

  const pa = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
  if ((c1.teamG || 0) >= 24 && (pa > 0 || (c1.g || 0) > 0)) {
    return getRoleInfo(c1.ab, c1.bb, c1.hbp, c1.sf, isMLB, c1, "", {
      posName: player.posName,
      age: player.age,
      ovr: getPlayerOvr(player),
      isCurrent: true
    });
  }

  if (player.posName === "捕手") {
    if (netScore >= 64) return { name: "扇の要", cls: "role-ace" };
    if (netScore >= 55) return { name: "正捕手", cls: "role-main" };
    if (netScore >= 46) return { name: "第2捕手", cls: "role-reg" };
    return getProspectRoleBadge(player.age, getPlayerOvr(player), isMLB) || { name: "第3捕手", cls: "role-sub" };
  }

  if (netScore >= 68) return { name: "大黒柱", cls: "role-ace" };
  if (netScore >= 58) return { name: "1軍主力", cls: "role-main" };
  if (netScore >= 49) return { name: "プラトーン(対左)", cls: "role-plat" };
  if (netScore >= 40 || (s.speed || 0) >= 74 || (player.posKey !== "DH" && (s.defense || 0) >= 72)) return { name: "代走・守備固め", cls: "role-sub" };
  return getProspectRoleBadge(player.age, getPlayerOvr(player), isMLB) || { name: "2軍調整", cls: "role-farm" };
}

function inferLineupSpotLabelFromStats(statsObj, pa) {
  if (!statsObj) {
    return (typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "6・7番";
  }
  const r = calcRates(statsObj);
  const ops = parseFloat(r.ops) || 0;
  const avg = parseFloat(r.avg) || 0;
  const ab = statsObj.ab || 0;
  const hr = statsObj.hr || 0;
  const rbi = statsObj.rbi || 0;
  const sb = statsObj.sb || 0;
  const g = Math.max(1, statsObj.g || 1);
  const paPerG = pa / g;

  if (ab >= 60) {
    if (avg < 0.190 && ops < 0.720) return "8・9番";
    if (avg < 0.210 && ops < 0.780) return "6・7番";
  }
  if ((sb >= 18 && hr < 20) || (paPerG >= 4.30 && hr < 18 && avg >= 0.265)) return "1・2番";
  if (ops >= 0.780 || hr >= 15 || rbi >= 65 || paPerG >= 4.08) return "3〜5番";
  if (ops >= 0.670 || paPerG >= 3.65) return "6・7番";
  return "8・9番";
}

function getRoleInfo(ab, bb, hbp, sf, isMLB = false, statsObj = null, lineupLabel = "", opts = {}) {
  const pa = ab + bb + (hbp || 0) + (sf || 0);
  const regPA = isMLB ? 502 : 443;
  const g = statsObj ? (statsObj.g || 0) : 0;
  const posName = opts.posName || (player ? player.posName : "");
  const isCatcher = posName === "捕手";
  const prospectAge = opts.age ?? (player ? player.age : 25);
  const prospectOvr = opts.ovr ?? (player ? getPlayerOvr(player) : 50);

  if (isCatcher) {
    if (pa >= 350 && g >= 105) return { name: "扇の要", cls: "role-ace" };
    if (pa >= 250 && g >= 80) return { name: "正捕手", cls: "role-main" };
    if (pa >= 130 && g >= 45) return { name: "第2捕手", cls: "role-reg" };
    if (g >= 30) return { name: "守備型控え捕手", cls: "role-plat" };
    if (g >= 1 || pa >= 1) {
      return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: "第3捕手", cls: "role-sub" };
    }
    if (statsObj && (statsObj.teamG || 0) === 0) {
      if (isMLB && player && player.mlbRosterStatus !== "MINORS") return { name: "MLB開幕前", cls: "role-sub" };
      if (!isMLB && player && !player.isIkusei) return { name: "開幕前", cls: "role-sub" };
    }
    return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: isMLB ? "マイナー" : "2軍", cls: "role-farm" };
  }

  const spotPrefix = (pa >= 320)
    ? `${lineupLabel || inferLineupSpotLabelFromStats(statsObj, pa)}/`
    : "";
  const r = statsObj ? calcRates(statsObj) : { ops: "0", avg: "0", obp: "0" };
  const ops = parseFloat(r.ops) || 0;
  const avg = parseFloat(r.avg) || 0;
  const obp = parseFloat(r.obp) || 0;
  const hr = statsObj ? (statsObj.hr || 0) : 0;
  const rbi = statsObj ? (statsObj.rbi || 0) : 0;
  const sb = statsObj ? (statsObj.sb || 0) : 0;
  const uzr = statsObj ? (statsObj.uzr || 0) : 0;

  if (pa >= regPA) {
    if (avg < 0.200) {
      if (ops < 0.740) {
        if (hr >= 15) return { name: `${spotPrefix}${isMLB ? "MLB一発屋" : "荒削りの大砲"}`, cls: "role-reg" };
        if (uzr >= 6.0) return { name: `${spotPrefix}${isMLB ? "MLB守備の名手" : "守備の名手"}`, cls: "role-main" };
        return { name: `${spotPrefix}${isMLB ? "MLB下位打者" : "下位レギュラー"}`, cls: "role-reg" };
      }
      if (hr >= 20) {
        return { name: `${spotPrefix}${isMLB ? "MLB TTO砲" : "ロマン大砲"}`, cls: "role-main" };
      }
    }
    if (ops >= 0.950 || hr >= 35 || rbi >= 110) {
      return { name: `${spotPrefix}${isMLB ? "MLB無双主砲" : "無双の主砲"}`, cls: "role-ace" };
    }
    if (ops >= 0.850 || hr >= 25 || rbi >= 95) {
      return { name: `${spotPrefix}${isMLB ? "MLB主砲" : "大黒柱"}`, cls: "role-ace" };
    }
    if (sb >= 25 && avg >= 0.285) {
      return { name: `${spotPrefix}${isMLB ? "MLBリードオフ" : "不動の核弾頭"}`, cls: "role-ace" };
    }
    if (avg >= 0.315 && hr < 25) {
      return { name: `${spotPrefix}${isMLB ? "MLB安打製造機" : "安打製造機"}`, cls: "role-ace" };
    }
    if (sb >= 20 || obp >= 0.370) {
      return { name: `${spotPrefix}${isMLB ? "MLB切り込み隊長" : "切り込み隊長"}`, cls: "role-main" };
    }
    if (ops >= 0.770 || hr >= 15 || rbi >= 70) {
      return { name: `${spotPrefix}${isMLB ? "MLB中軸" : "中軸打者"}`, cls: "role-main" };
    }
    if (uzr >= 6.0) {
      return { name: `${spotPrefix}${isMLB ? "MLB守備の名手" : "守備の名手"}`, cls: "role-main" };
    }
    return { name: `${spotPrefix}${isMLB ? "MLB主力" : "1軍主力"}`, cls: "role-main" };
  }
  if (pa >= 320) return { name: `${spotPrefix}${isMLB ? "MLB準レギュラー" : "準レギュラー"}`, cls: "role-reg" };
  const hasSubPos = opts.isCurrent && player && getSubPositions(player).length > 0;
  if (hasSubPos && pa >= 200 && g >= 70) return { name: isMLB ? "MLBスーパーサブ" : "スーパーサブ", cls: "role-plat" };
  if (pa >= 180) return { name: isMLB ? "MLBプラトーン" : "プラトーン(対左)", cls: "role-plat" };
  if (pa >= 70 && ops >= 0.760) return { name: isMLB ? "MLB代打の切り札" : "代打の切り札", cls: "role-sub" };
  if (g >= 45) {
    if (sb >= 15 && pa < 150) return { name: isMLB ? "MLB走塁要員" : "代走スペシャリスト", cls: "role-sub" };
    if (pa < 100 && sb < 15) return { name: isMLB ? "MLB守備固め" : "守備固め要員", cls: "role-sub" };
  }
  if (pa >= 70) return { name: isMLB ? "MLB控え" : "控え野手", cls: "role-sub" };
  if (pa >= 1 || g >= 1) {
    return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: isMLB ? "MLBベンチ枠" : "1軍ベンチ枠", cls: "role-sub" };
  }
  if (statsObj && (statsObj.teamG || 0) === 0) {
    if (isMLB && player && player.mlbRosterStatus !== "MINORS") return { name: "MLB開幕前", cls: "role-sub" };
    if (!isMLB && player && !player.isIkusei) return { name: "開幕前", cls: "role-sub" };
  }
  return getProspectRoleBadge(prospectAge, prospectOvr, isMLB) || { name: isMLB ? "マイナー" : "2軍", cls: "role-farm" };
}

function checkSteal(targetStats, baseEventStr, isFarm = false) {
  const effStats = getEffectiveStats(isFarm);
  const effSpeed = effStats.speed ?? player.stats.speed ?? 40;
  const effPower = effStats.power ?? player.stats.power ?? 40;
  const age = player.age || 25;
  let attemptProb = 0;
  if (effSpeed > 38) attemptProb = Math.pow(effSpeed - 38, 1.42) * 0.092;
  if (player.posKey === "C") attemptProb *= 0.35;
  if (player.leagueMode === "MLB") attemptProb *= 1.12;
  if (age >= 33) attemptProb *= Math.max(0.55, 1.0 - (age - 32) * 0.06);
  if (effPower >= 75) attemptProb *= (effSpeed >= 75 ? 1.0 : 0.78);
  const _eraSbMult = (player.leagueMode === "NPB" && typeof getEraEffectiveRules === "function")
    ? (getEraEffectiveRules(player).sbMult || 1.0)
    : 1.0;
  attemptProb *= _eraSbMult;
  const maxAttemptProb = (player.leagueMode === "MLB" ? 33.0 : 30.0) * Math.max(1.0, _eraSbMult);
  attemptProb = Math.min(maxAttemptProb, attemptProb);
  if (Math.random() * 100 < attemptProb) {
    const isMlbSbRules = player.leagueMode === "MLB";
    const sbBase = isMlbSbRules ? 64.5 : 58.0;
    const sbMax = isMlbSbRules ? 92 : 89;
    const successRate = Math.min(sbMax, Math.max(55, sbBase + (player.stats.speed - 40) * 0.55));
    if (Math.random() * 100 < successRate) {
      targetStats.sb++;
      player.managerTrust = Math.min(100, player.managerTrust + 0.2);
      player.fanSupport = Math.min(100, player.fanSupport + 0.2);
      return baseEventStr + "+盗塁";
    } else {
      targetStats.batterCs = (targetStats.batterCs || 0) + 1;
      player.managerTrust = Math.max(0, player.managerTrust - 0.12);
      return baseEventStr + "+盗塁死";
    }
  }
  return baseEventStr;
}

/**
 * シーズンごとのリーグ環境係数（反発係数：0.93=極端な投高打低 〜 1.07=打高投低）
 */
function rollSeasonTrait() {
  if (Math.random() >= 0.28) return null;
  const traits = ["SPRING", "SUMMER", "AUTUMN", "INTERLEAGUE"];
  return traits[Math.floor(Math.random() * traits.length)];
}

function getSeasonTraitMod(teamG = 0) {
  if (!player || !player.seasonTrait) return 0;
  const maxG = typeof getSeasonGames === "function" ? getSeasonGames(player.leagueMode || "NPB") : 143;
  const ratio = maxG > 0 ? teamG / maxG : 0;
  if (player.seasonTrait === "SPRING" && ratio <= 0.34) return 0.045;
  if (player.seasonTrait === "INTERLEAGUE" && ratio > 0.34 && ratio <= 0.52) {
    if (player.leagueMode === "NPB" && typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(player).hasInterleague) return 0;
    return 0.055;
  }
  if (player.seasonTrait === "SUMMER" && ratio > 0.50 && ratio <= 0.78) return 0.045;
  if (player.seasonTrait === "AUTUMN" && ratio > 0.78) return 0.05;
  return 0;
}

function getLeagueBallEnvironment() {
  if (!player) return 1.0;
  const yr = player.calendarYear || 2027;
  if (player._ballEnvYear !== yr || player._ballEnvMode !== player.leagueMode) {
    player._ballEnvYear = yr;
    player._ballEnvMode = player.leagueMode;
    const wave = Math.sin(yr * 0.7) * 0.025;
    const noise = (Math.random() - 0.5) * 0.04;
    if (player.leagueMode === "KBO") {
      // KBO（ABS導入後の2024打高〜2025中立の揺らぎを再現）
      player._ballEnvFactor = Math.max(1.01, Math.min(1.11, 1.055 + wave + noise));
    } else if (player.leagueMode === "CPBL") {
      // CPBL（反発係数引き下げ後の2024〜2025投高打低傾向を再現）
      player._ballEnvFactor = Math.max(0.95, Math.min(1.03, 0.99 + wave + noise));
    } else if (player.leagueMode === "JP_INDIE") {
      const indProfB = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(getTeamInfo(player.teamKey).name) : { reqShift: 0 };
      const lvlOffset = Math.max(-0.04, Math.min(0.06, -(indProfB.reqShift || 0) * 0.012));
      player._ballEnvFactor = Math.max(0.97, Math.min(1.10, 1.02 + lvlOffset + wave * 0.5));
    } else {
      const _eraRulesB = (player.leagueMode === "NPB" && typeof getEraEffectiveRules === "function")
        ? getEraEffectiveRules(player, yr)
        : null;
      const _eraBias = (_eraRulesB && _eraRulesB.ballEnvBias) ? _eraRulesB.ballEnvBias : 0;
      const _minEnv = _eraBias <= -0.08 ? 0.84 : (_eraBias !== 0 ? 0.87 : 0.94);
      const _maxEnv = _eraBias !== 0 ? 1.13 : 1.06;
      player._ballEnvFactor = Math.max(_minEnv, Math.min(_maxEnv, 1.0 + _eraBias + wave + noise));
    }
  }
  return player._ballEnvFactor;
}

/**
 * 能力・監督信頼度から仮想打順（1〜9番）を判定し、
 * NPB143試合基準の1試合打席分布と得点圏機会率を返す
 */
function getBatterLineupContext() {
  const s = player.stats || {};
  const trust = player.managerTrust || 50;
  const contact = s.contact || 50;
  const power = s.power || 50;
  const eye = s.eye || 50;
  const speed = s.speed || 50;

  const c1 = player.current1 || {};
  const ab1 = c1.ab || 0;
  const teamG1 = Math.max(1, c1.teamG || 1);
  const r1 = ab1 >= 1 ? calcRates(c1) : { avg: "0", obp: "0", ops: "0" };
  const avg1 = parseFloat(r1.avg) || 0;
  const obp1 = parseFloat(r1.obp) || 0;
  const ops1 = parseFloat(r1.ops) || 0;
  const isMLB = player.leagueMode === "MLB";

  // 60打数以降は今季1軍成績も打順へ反映（極端な低打率はクリーンナップから降格）
  if (ab1 >= 60 && avg1 < 0.190 && ops1 < (isMLB ? 0.750 : 0.720)) {
    return {
      spot: 8,
      label: "8・9番",
      fivePaProb: 0.04,
      threePaProb: 0.68,
      rispProb: 0.21
    };
  }
  const eraUL = (!isMLB && typeof getEraUsageProfile === "function") ? getEraUsageProfile(player) : null;
  const demoteMode = eraUL ? eraUL.cleanupDemoteMode : "STANDARD";
  const demoteFromCleanup = ab1 >= 60 && (
    demoteMode === "AVG_STRICT"
      ? (avg1 < 0.225 && ops1 < 0.810)
      : (demoteMode === "OPS_STRICT"
          ? (ops1 < 0.740)
          : (avg1 < 0.210 && ops1 < (isMLB ? 0.810 : 0.780)))
  );
  const blockLeadoff = ab1 >= 60 && avg1 < 0.220 && obp1 < 0.310;
  const breakoutLeadoff = ab1 >= 80 && !blockLeadoff && speed >= 62 && (avg1 >= 0.275 || obp1 >= 0.360) && (c1.hr || 0) < 18 && ops1 < 0.860;
  const breakoutCleanup = ab1 >= 80 && !demoteFromCleanup && (ops1 >= 0.840 || (avg1 >= 0.250 && (c1.hr || 0) >= Math.max(12, Math.round(teamG1 * 0.16))));

  // 打撃総合指標（NPBの打順編成基準）＋MLB実績に応じた中軸・主力優先補正
  const mlbLineupPed = (!isMLB && !demoteFromCleanup && typeof getMlbPedigreeBonus === "function") ? getMlbPedigreeBonus(player) : null;
  const batScore = contact * 0.45 + power * 0.35 + eye * 0.20 + (mlbLineupPed ? mlbLineupPed.batLineupBonus : 0);

  // 現代・未来（2015+）：2番最強打者論（高出塁・強打型でも1・2番に起用）
  const modernTwoHoleSlugger = Boolean(
    eraUL && eraUL.useModernTwoHole && !blockLeadoff && eye >= 64 && (contact >= 64 || power >= 68) && trust >= 52
  );

  // 1・2番（俊足・出塁型、または2015+の2番最強打者型） -> 実測4.57 PA/G（143試合約654打席 / 162試合約740打席）
  if (!blockLeadoff && ((speed >= 66 && (contact >= 56 || eye >= 60) && power < 70 && trust >= 52) || breakoutLeadoff || modernTwoHoleSlugger)) {
    return {
      spot: 1,
      label: "1・2番",
      sixPaProb: 0.06,
      fivePaProb: 0.48,
      threePaProb: 0.03,
      rispProb: 0.20
    };
  }

  // 3・4・5番（クリーンナップ中軸） -> 実測4.32 PA/G（143試合約618打席 / 162試合約700打席）
  if (!demoteFromCleanup && (((batScore >= 60 && trust >= 50) || (power >= 68 && trust >= 48)) || breakoutCleanup)) {
    return {
      spot: 4,
      label: "3〜5番",
      sixPaProb: 0.03,
      fivePaProb: 0.32,
      threePaProb: 0.06,
      rispProb: 0.28
    };
  }

  // 6・7番（中堅レギュラー） -> 実測4.05 PA/G（143試合約579打席 / 162試合約656打席）
  if ((batScore >= 50 && trust >= 42) || demoteFromCleanup) {
    return {
      spot: 6,
      label: "6・7番",
      sixPaProb: 0.01,
      fivePaProb: 0.16,
      threePaProb: 0.13,
      rispProb: 0.24
    };
  }

  // 8・9番（下位打線・守備型レギュラー） -> 実測3.81 PA/G（143試合約545打席 / 162試合約617打席）
  return {
    spot: 8,
    label: "8・9番",
    sixPaProb: 0.00,
    fivePaProb: 0.07,
    threePaProb: 0.26,
    rispProb: 0.21
  };
}

const BATTER_LEAGUE_ENV = {
  NPB: { bbBase: 0.082, hbpRate: 0.009, kBase: 0.210, hrScale: 1.00, babipBase: 0.296, doubleBase: 0.160 },
  MLB: { bbBase: 0.086, hbpRate: 0.011, kBase: 0.230, hrScale: 1.38, babipBase: 0.294, doubleBase: 0.184 }
};

function clampBatterRate(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function calcBatterRates(stats = {}, leagueEnv = BATTER_LEAGUE_ENV.NPB) {
  const env = leagueEnv || BATTER_LEAGUE_ENV.NPB;
  const contact = Number.isFinite(Number(stats.contact)) ? Number(stats.contact) : 50;
  const power = Number.isFinite(Number(stats.power)) ? Number(stats.power) : 50;
  const eye = Number.isFinite(Number(stats.eye)) ? Number(stats.eye) : 50;

  const powerGap = Math.max(0, power - contact) / 100;
  const freeSwinger = Math.max(0, 55 - eye) / 100;

  const disciplineFactor = clampBatterRate((eye - 30) / 50, 0, 1);
  const fearBonus = Math.max(0, power - 70) * 0.00075 * disciplineFactor;
  const bbRate = clampBatterRate(env.bbBase + (eye - 55) * 0.00115 + fearBonus, 0.030, 0.165);
  const hbpRate = env.hbpRate;

  const kRate = clampBatterRate(
    env.kBase - (contact - 60) * 0.0030 + (power - 60) * 0.0006 + powerGap * 0.060 + freeSwinger * 0.200,
    0.060,
    0.430
  );

  const pNorm = Math.max(0, power - 15) / 85;
  const baseHrPerBip = 0.002 + 0.112 * Math.pow(pNorm, 2.1);
  const hrPerBip = clampBatterRate(
    env.hrScale * baseHrPerBip * (1 + powerGap * 0.30) * (1 - freeSwinger * 0.80),
    0.001,
    0.220
  );

  const excessHr = Math.max(0, hrPerBip - 0.030);
  const flyoutDrag = excessHr * (0.15 + powerGap * 0.25);
  const babipNonHr = clampBatterRate(
    env.babipBase + (contact - 60) * 0.0014 - powerGap * 0.012 - freeSwinger * 0.025 - flyoutDrag,
    0.200,
    0.360
  );
  const doubleRatio = clampBatterRate(env.doubleBase + (power - 50) * 0.0018, 0.09, 0.30);

  return { bbRate, hbpRate, kRate, hrPerBip, babipNonHr, doubleRatio };
}

/**
 * 得点圏状況と打撃結果に応じた打点数を返す。
 * 非得点圏の本塁打は一塁走者の有無（打順連動）で1〜2打点とし、
 * 得点圏時は安打・長打の走者生還分布から打点を算出して得点圏打率と連動させる。
 */
function rollRispHitRbi(hitType, isRisp, onFirstProb = 0.14) {
  if (!isRisp) {
    if (hitType === "HR") return Math.random() < onFirstProb ? 2 : 1;
    if (hitType === "3B") return Math.random() < onFirstProb ? 1 : 0;
    if (hitType === "2B") return Math.random() < (onFirstProb * 0.42) ? 1 : 0;
    return 0;
  }
  const r = Math.random();
  if (hitType === "HR") return r < 0.08 ? 4 : (r < 0.38 ? 3 : 2);
  if (hitType === "3B") return r < 0.10 ? 3 : (r < 0.52 ? 2 : 1);
  if (hitType === "2B") return r < 0.06 ? 3 : (r < 0.44 ? 2 : 1);
  return r < 0.12 ? 2 : (r < 0.70 ? 1 : 0);
}

function processAtBat(targetStats, isFarm = false) {
  const s = getEffectiveStats(isFarm);
  const rawCondMod = conditionData[player.conditionIdx].mod + getSeasonTraitMod(player.current1?.teamG || 0);
  // 両打（S）はプラトーン不利がないため不調時のブレ幅を25%縮小
  const condMod = (player.bats === "S" && rawCondMod < 1.0)
    ? (1.0 - (1.0 - rawCondMod) * 0.75)
    : rawCondMod;
  const effCondBat = 1.0 + (condMod - 1.0) * 0.40;
  const batsHand = player.bats || player.batHand || "R";
  const batWalkHandMod = batsHand === "L" ? 1.02 : 1.0;
  const batHrHandMod = batsHand === "R" ? 1.02 : (batsHand === "L" ? 0.985 : 1.0);
  const batBabipHandBonus = batsHand === "L" ? 0.008 : 0;
  const batAdaptPenalty = (!isFarm && (player.formSwitchAdaptYears || 0) > 0) ? -0.018 : 0;
  // 対戦投手の左右ロール（右投手70% / 左投手30%）と打者の左右相性（platoonProfile）を打撃結果に反映
  const isOppLeftPitcher = Math.random() < 0.30;
  const platoonProf = (!player.isPitcher && batsHand !== "S" && player.platoonProfile) ? player.platoonProfile : null;
  const platoonMod = platoonProf ? (isOppLeftPitcher ? (Number(platoonProf.vsLMod) || 0) : (Number(platoonProf.vsRMod) || 0)) : 0;
  const platoonKMult = 1 - platoonMod * 1.4;
  const platoonHrMult = 1 + platoonMod * 1.5;
  const platoonBabipBonus = platoonMod * 0.45;
  const isMLB = player.leagueMode === "MLB";
  const lineup = (!isFarm)
    ? getBatterLineupContext()
    : { spot: 4, fivePaProb: 0.25, threePaProb: 0.10, rispProb: 0.30 };
  const isRisp = Math.random() < lineup.rispProb;
  const ballEnv = !isFarm ? getLeagueBallEnvironment() : 1.0;

  const mLvlBat = (isFarm && player.leagueMode === "MLB") ? getMlbMinorLevel(player) : "3A";
  const batTierKey = isFarm ? (player.leagueMode === "MLB" ? mLvlBat : (player.leagueMode || "NPB")) : (player.leagueMode || "NPB");
  const batTierProf = getLeagueTierProfile(batTierKey);
  const isNonMlbFarm = isFarm && player.leagueMode !== "MLB";
  const useDirectEnv = !isFarm && (player.leagueMode === "NPB" || player.leagueMode === "MLB");
  const tierWalkMod = useDirectEnv ? 1.0 : (batTierProf.batWalk * (isNonMlbFarm ? 1.08 : 1.0));
  const tierSoMod = useDirectEnv ? 1.0 : (batTierProf.batSo * (isNonMlbFarm ? 0.88 : 1.0));
  const tierBabipMod = useDirectEnv ? 1.0 : (batTierProf.batBabip * (isNonMlbFarm ? 1.06 : 1.0));
  const tierHrMod = useDirectEnv ? 1.0 : (batTierProf.batHr * (isNonMlbFarm ? 1.06 : 1.0));

  const pf = getMatchParkFactors(isFarm);
  const rawDefLoad = posData[player.posKey]?.defLoad ?? 1.0;
  const hasLightSubPos = rawDefLoad > 1.05 && getSubPositions(player).some(k => (posData[k]?.defLoad ?? 1.0) <= 1.05);
  const pDefLoad = hasLightSubPos ? Math.max(1.0, rawDefLoad - 0.06) : rawDefLoad;
  const fatigueMod = (!isFarm && player.age >= 30 && pDefLoad > 1.05)
    ? Math.max(0.95, 1.0 - (pDefLoad - 1.05) * 0.08)
    : 1.0;

  // クリーンナップ（3〜5番）の強打者マーク集中（四球増・勝負回避）
  const curOps = targetStats && targetStats.ab >= 60 ? (parseFloat(calcRates(targetStats).ops) || 0) : 0;
  const isCleanUpMarked = !isFarm && lineup.spot === 4 && (s.power >= 72 || curOps >= 0.850) && Math.random() < 0.28;
  const markBB = isCleanUpMarked ? 1.24 : 1.0;
  const markHR = isCleanUpMarked ? 0.90 : 1.0;

  const effContact = (s.contact || 50) * fatigueMod;
  const effPower = (s.power || 50) * fatigueMod;
  const effEye = Number.isFinite(Number(s.eye)) ? Number(s.eye) : 50;
  const effSpeed = s.speed || 50;

  const leagueEnv = (!isFarm && isMLB) ? BATTER_LEAGUE_ENV.MLB : BATTER_LEAGUE_ENV.NPB;
  const baseRates = calcBatterRates(
    { contact: effContact, power: effPower, eye: effEye },
    leagueEnv
  );

  const isJpIndieB = player.leagueMode === "JP_INDIE";
  const maxWalkCap = isJpIndieB ? 0.260 : 0.220;
  const maxBabipCap = isJpIndieB ? (batTierProf.tier === 1 ? 0.485 : 0.435) : Math.min(0.365, baseRates.babipNonHr + 0.030);

  const slumpBatKind = player.seasonSlump ? player.seasonSlump.kind : "";
  const slumpBatKMod = slumpBatKind === "BAT_CONTACT" ? 1.05 : 1.0;
  const slumpBatHrMod = slumpBatKind === "BAT_POWER" ? 0.88 : (slumpBatKind === "INJURY_AFTEREFFECT" ? 0.95 : 1.0);
  const slumpBatBabipBonus = slumpBatKind === "BAT_CONTACT" ? -0.012 : (slumpBatKind === "INJURY_AFTEREFFECT" ? -0.005 : 0);
  const sVarB = getEffectiveSeasonVariance(player);
  const sScoB = getSeasonScoutingMods(player, isFarm);
  const effMaxBabipCap = isJpIndieB ? maxBabipCap : Math.min(0.372, baseRates.babipNonHr + 0.036);

  // --- ① 四死球（対PA） ---
  const walkProb = clampBatterRate(
    baseRates.bbRate * effCondBat * tierWalkMod * pf.bb * markBB * batWalkHandMod * sScoB.bbMult,
    0.025,
    maxWalkCap
  );
  const hbpProb = baseRates.hbpRate;

  // --- ② 三振（対PA） ---
  const _eraBatSoMult = (!isFarm && player.leagueMode === "NPB" && typeof getEraEffectiveRules === "function")
    ? (getEraEffectiveRules(player).soMult || 1.0)
    : 1.0;
  const strikeoutProb = clampBatterRate(
    (baseRates.kRate / effCondBat) * tierSoMod * platoonKMult * slumpBatKMod * sScoB.kMult * _eraBatSoMult,
    0.045,
    0.450
  );

  // --- ③ インプレー本塁打（独立：BIP = AB - K に対する割合） ---
  const bipRate = Math.max(0.25, 1.0 - walkProb - hbpProb - strikeoutProb);
  const effHrPerBip = clampBatterRate(
    baseRates.hrPerBip * effCondBat * pf.hr * ballEnv * tierHrMod * markHR * batHrHandMod * platoonHrMult * slumpBatHrMod * sVarB.hrMult * sScoB.hrMult,
    0.001,
    isJpIndieB ? 0.280 : 0.240
  );
  const hrRate = Math.min(bipRate * 0.50, bipRate * effHrPerBip);

  // --- ④ 非HRインプレー安打（HR二重加算防止：必ず nonHrBip = bip - hr に babipNonHr を適用） ---
  const nonHrBipRate = Math.max(0, bipRate - hrRate);
  const effBabipNonHr = clampBatterRate(
    baseRates.babipNonHr * effCondBat * pf.single * ballEnv * tierBabipMod + batBabipHandBonus + batAdaptPenalty + platoonBabipBonus + slumpBatBabipBonus + sVarB.babipDelta + sScoB.babipDelta,
    0.165,
    effMaxBabipCap
  );
  const nonHrHitRate = nonHrBipRate * effBabipNonHr;

  const roll = Math.random();

  if (roll < walkProb) {
    targetStats.bb++;
    player.managerTrust = Math.min(100, player.managerTrust + 0.05);
    if (isRisp && Math.random() < 0.025) {
      targetStats.rbi += 1;
      return "押し出し四球(1打点)";
    }
    return checkSteal(targetStats, "四球", isFarm);
  }
  if (roll < walkProb + hbpProb) {
    targetStats.hbp++;
    if (isRisp && Math.random() < 0.025) {
      targetStats.rbi += 1;
      return "押し出し死球(1打点)";
    }
    return "死球";
  }
  if (roll < walkProb + hbpProb + strikeoutProb) {
    targetStats.ab++;
    if (isRisp) targetStats.rispAb++;
    targetStats.so++;
    player.managerTrust = Math.max(0, player.managerTrust - 0.1);
    return "三振";
  }
  if (roll < walkProb + hbpProb + strikeoutProb + hrRate) {
    targetStats.ab++;
    targetStats.h++;
    if (isRisp) { targetStats.rispAb++; targetStats.rispH++; }
    targetStats.hr++;
    targetStats.tb += 4;
    // 中軸（3〜5番）は一塁走者ありでの本塁打が出やすく、得点圏時は2〜4打点を反映
    const onFirstProb = lineup.spot === 4 ? 0.20 : 0.14;
    const rbi = rollRispHitRbi("HR", isRisp, onFirstProb);
    targetStats.rbi += rbi;
    player.managerTrust = Math.min(100, player.managerTrust + 0.25);
    player.fanSupport = Math.min(100, player.fanSupport + 0.28);
    return `本塁打(${rbi}打点)`;
  }
  if (roll < walkProb + hbpProb + strikeoutProb + hrRate + nonHrHitRate) {
    targetStats.ab++;
    targetStats.h++;
    if (isRisp) { targetStats.rispAb++; targetStats.rispH++; }

    player.managerTrust = Math.min(100, player.managerTrust + 0.08);
    player.fanSupport = Math.min(100, player.fanSupport + 0.06);

    const xbhRoll = Math.random() * 100;
    const tripleShare = Math.max(0.3, (effSpeed - 48) * 0.075 * pf.xbh * sVarB.xbhMult);
    const doubleShare = clampBatterRate(baseRates.doubleRatio * pf.xbh * sVarB.xbhMult, 0.08, 0.35) * 100;

    if (xbhRoll < tripleShare) {
      targetStats.triple++;
      targetStats.tb += 3;
      const onFirstProb = lineup.spot === 4 ? 0.20 : 0.14;
      const rbi = rollRispHitRbi("3B", isRisp, onFirstProb);
      targetStats.rbi += rbi;
      return "三塁打" + (rbi > 0 ? `(${rbi}打点)` : "");
    }
    if (xbhRoll < tripleShare + doubleShare) {
      targetStats.double++;
      targetStats.tb += 2;
      const onFirstProb = lineup.spot === 4 ? 0.20 : 0.14;
      const rbi = rollRispHitRbi("2B", isRisp, onFirstProb);
      targetStats.rbi += rbi;
      return "二塁打" + (rbi > 0 ? `(${rbi}打点)` : "");
    }
    targetStats.tb += 1;
    const rbi = rollRispHitRbi("1B", isRisp);
    targetStats.rbi += rbi;
    return checkSteal(targetStats, "安打" + (rbi > 0 ? `(${rbi}打点)` : ""), isFarm);
  }

  // アウト処理（犠飛・併殺打・凡打）
  const outRoll = Math.random() * 100;
  const sfProb = clampBatterRate(3.4 + (effPower - 55) * 0.03, 2.2, 5.0);
  if (isRisp && outRoll < sfProb) {
    targetStats.sf++;
    targetStats.rbi += 1;
    player.managerTrust = Math.min(100, player.managerTrust + 0.08);
    return "犠飛(1打点)";
  }
  targetStats.ab++;
  if (isRisp) targetStats.rispAb++;

  const flyBallModifier = Math.max(0.65, 1.12 - Math.max(0, effPower - 50) * 0.007);
  const gdpHandMod = batsHand === "L" ? 0.95 : 1.0;
  const gdpProb = Math.max(1.0, (6.5 - (effSpeed * 0.055)) * flyBallModifier * gdpHandMod);
  if (outRoll >= sfProb && outRoll < sfProb + gdpProb) {
    targetStats.gdp++;
    player.managerTrust = Math.max(0, player.managerTrust - 0.25);
    return "併殺打";
  }

  if (isRisp && outRoll >= 20 && outRoll < 22.8) {
    targetStats.rbi += 1;
    player.managerTrust = Math.min(100, player.managerTrust + 0.05);
    return "凡打(1打点)";
  }
  return "凡打";
}

const DEFENSE_BASE_GAMES_NPB = 143;
const DEFENSE_BASE_GAMES_MLB = 162;
const DEFENSE_BASE_GAMES_KBO = 144;
const DEFENSE_BASE_GAMES_CPBL = 120;
const DEFENSE_RUNS_PER_WIN = 10;

function getDefenseLeagueBaseGames(leagueMode = "NPB") {
  const lg = String(leagueMode || "NPB").toUpperCase();
  if (typeof WAR_LEAGUE_CONFIG !== "undefined" && WAR_LEAGUE_CONFIG[lg]) return WAR_LEAGUE_CONFIG[lg].baseGames;
  if (lg === "MLB") return DEFENSE_BASE_GAMES_MLB;
  if (lg === "KBO") return DEFENSE_BASE_GAMES_KBO;
  if (lg === "CPBL") return DEFENSE_BASE_GAMES_CPBL;
  return DEFENSE_BASE_GAMES_NPB;
}

function getDefenseLeagueRpw(leagueMode = "NPB") {
  const lg = String(leagueMode || "NPB").toUpperCase();
  if (typeof WAR_LEAGUE_CONFIG !== "undefined" && WAR_LEAGUE_CONFIG[lg]) return WAR_LEAGUE_CONFIG[lg].rpw;
  return DEFENSE_RUNS_PER_WIN;
}
const DEFENSE_RAW_ERROR_PENALTY = 0.38;

const DEFENSE_POSITION_CONFIG = {
  C:  { npbPosAdj: 10.5,  mlbPosAdj: 12.0,  uzrMult: 0.90, errScale: 0.15,  weights: { def: 0.78, speed: 0.05, arm: 0.17 } },
  SS: { npbPosAdj: 6.5,   mlbPosAdj: 7.5,   uzrMult: 1.10, errScale: 0.15,  weights: { def: 0.75, speed: 0.15, arm: 0.10 } },
  "2B": { npbPosAdj: 2.0, mlbPosAdj: 2.5,   uzrMult: 1.00, errScale: 0.15,  weights: { def: 0.75, speed: 0.15, arm: 0.10 } },
  "3B": { npbPosAdj: 2.0, mlbPosAdj: 2.5,   uzrMult: 1.00, errScale: 0.15,  weights: { def: 0.75, speed: 0.15, arm: 0.10 } },
  CF: { npbPosAdj: 2.0,   mlbPosAdj: 2.5,   uzrMult: 1.00, errScale: 0.15,  weights: { def: 0.52, speed: 0.36, arm: 0.12 } },
  LF: { npbPosAdj: -6.5,  mlbPosAdj: -7.5,  uzrMult: 0.85, errScale: 0.15,  weights: { def: 0.55, speed: 0.25, arm: 0.20 } },
  RF: { npbPosAdj: -6.5,  mlbPosAdj: -7.5,  uzrMult: 0.85, errScale: 0.15,  weights: { def: 0.55, speed: 0.25, arm: 0.20 } },
  OF: { npbPosAdj: -3.0,  mlbPosAdj: -3.5,  uzrMult: 0.90, errScale: 0.15,  weights: { def: 0.55, speed: 0.28, arm: 0.17 } },
  "1B": { npbPosAdj: -10.5, mlbPosAdj: -12.0, uzrMult: 0.60, errScale: 0.085, weights: { def: 0.75, speed: 0.15, arm: 0.10 } },
  DH: { npbPosAdj: -15.0, mlbPosAdj: -17.0, uzrMult: 0.00, errScale: 0.00,  weights: { def: 1.00, speed: 0.00, arm: 0.00 } },
  P:  { npbPosAdj: 0.0,   mlbPosAdj: 0.0,   uzrMult: 0.00, errScale: 0.00,  weights: { def: 1.00, speed: 0.00, arm: 0.00 } }
};

function clampDefenseStatValue(val, fallback = 50) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(1, Math.min(100, num)) : fallback;
}

function normalizeDefensePosKey(posKey, posName = "") {
  const key = String(posKey || "").trim().toUpperCase();
  const name = String(posName || "").trim();

  if (key === "DH" || name.includes("指名")) return "DH";
  if (key === "C" || name.includes("捕手")) return "C";
  if (key === "1B" || name.includes("一塁")) return "1B";
  if (key === "2B" || name.includes("二塁")) return "2B";
  if (key === "3B" || name.includes("三塁")) return "3B";
  if (key === "SS" || name.includes("遊撃")) return "SS";
  if (key === "CF" || name.includes("中堅") || name.includes("センター")) return "CF";
  if (key === "LF" || name.includes("左翼") || name.includes("レフト")) return "LF";
  if (key === "RF" || name.includes("右翼") || name.includes("ライト")) return "RF";
  if (key === "OF" || name.includes("外野")) return "OF";
  if (key === "SP" || key === "RP" || key === "CP" || key === "P" || name.includes("投手")) return "P";

  if (key === "一") return "1B";
  if (key === "二") return "2B";
  if (key === "三") return "3B";
  if (key === "遊") return "SS";
  if (key === "捕") return "C";
  if (key === "左") return "LF";
  if (key === "中") return "CF";
  if (key === "右") return "RF";
  if (key === "外") return "OF";
  if (key === "指") return "DH";

  return "OF";
}

function resolveEvalPosKey(p = (typeof player !== "undefined" ? player : null)) {
  const raw = normalizeDefensePosKey(p ? p.posKey : "", p ? p.posName : "");
  const s = (p && p.stats) || {};
  if (raw === "OF" && (s.speed || 0) >= 68 && (s.defense || 0) >= 64) return "CF";
  return raw;
}

function getEffectiveDefenseRating(statsObj, posKey, posName = "") {
  const normPos = normalizeDefensePosKey(posKey, posName);
  const cfg = DEFENSE_POSITION_CONFIG[normPos] || DEFENSE_POSITION_CONFIG.OF;
  const s = statsObj && typeof statsObj === "object" ? statsObj : {};

  const defStat = clampDefenseStatValue(s.defense, 50);
  const spdStat = clampDefenseStatValue(s.speed, 50);
  const armStat = clampDefenseStatValue(s.arm, 50);

  const isOutfield = normPos === "CF" || normPos === "LF" || normPos === "RF" || normPos === "OF";
  const suppressThreshold = isOutfield ? 45 : 50;
  const suppressFactor = isOutfield ? 0.65 : 0.45;
  const adjSpd = (defStat < suppressThreshold && spdStat > 50) ? (50 + (spdStat - 50) * suppressFactor) : spdStat;
  const adjArm = (defStat < suppressThreshold && armStat > 50) ? (50 + (armStat - 50) * suppressFactor) : armStat;

  const w = cfg.weights;
  return defStat * w.def + adjSpd * w.speed + adjArm * w.arm;
}

function getPositionAdjustmentRuns(posKey, leagueMode = "NPB", games = DEFENSE_BASE_GAMES_NPB, posName = "") {
  const normPos = normalizeDefensePosKey(posKey, posName);
  const cfg = DEFENSE_POSITION_CONFIG[normPos] || DEFENSE_POSITION_CONFIG.OF;
  const safeGames = Number.isFinite(Number(games)) ? Math.max(0, Number(games)) : 0;
  if (safeGames <= 0) return 0;

  const baseGames = getDefenseLeagueBaseGames(leagueMode);
  const isMlb = String(leagueMode || "").toUpperCase() === "MLB";
  const fullAdj = isMlb ? cfg.mlbPosAdj : cfg.npbPosAdj;
  return fullAdj * (safeGames / baseGames);
}

function calcDefenseSeasonPosAdjustment(statsObj, playerObj = (typeof player !== "undefined" ? player : null), leagueModeOverride = null) {
  if (!statsObj || typeof statsObj !== "object") return 0;
  const g = Number.isFinite(Number(statsObj.g)) ? Math.max(0, Number(statsObj.g)) : 0;
  if (g <= 0) return 0;

  const lg = leagueModeOverride || (playerObj && playerObj.leagueMode) || "NPB";
  const rawPosKey = (statsObj.posKey) || (playerObj && playerObj.posKey) || "OF";
  const rawPosName = (statsObj.posName) || (playerObj && playerObj.posName) || "";
  const normPosRaw = normalizeDefensePosKey(rawPosKey, rawPosName);
  const stForPos = (playerObj && (playerObj.statsSnapshot || playerObj.stats)) || {};
  // 俊足好守の外野手(OF)は中堅手(CF)扱いの位置補正
  const isCfGradeOf = (stForPos.speed || 0) >= 68 && (stForPos.defense || 0) >= 64;
  const normPos = (normPosRaw === "OF" && isCfGradeOf) ? "CF" : normPosRaw;
  if (normPos === "P") return 0;

  const fieldKeys = ["C", "1B", "2B", "3B", "SS", "OF"];
  const explicitFieldG = fieldKeys.reduce((sum, k) => sum + Math.max(0, Number(statsObj["g" + k]) || 0), 0);
  const rawDhG = Number.isFinite(Number(statsObj.dhG)) ? Math.max(0, Number(statsObj.dhG)) : 0;
  const paForPos = (Number(statsObj.ab) || 0) + (Number(statsObj.bb) || 0) + (Number(statsObj.hbp) || 0) + (Number(statsObj.sf) || 0);
  const effG = paForPos > 0 ? Math.min(g, Math.max(paForPos / 3.7, g * 0.5)) : g;

  if (explicitFieldG > 0) {
    const recordedTotal = explicitFieldG + rawDhG;
    const scale = recordedTotal > 0 ? Math.min(1, effG / recordedTotal) : 1;
    let totalAdj = getPositionAdjustmentRuns("DH", lg, rawDhG * scale, "指名打者");
    fieldKeys.forEach(k => {
      const cnt = Math.max(0, Number(statsObj["g" + k]) || 0);
      if (cnt <= 0) return;
      const evalKey = (k === "OF" && isCfGradeOf) ? "CF" : k;
      totalAdj += getPositionAdjustmentRuns(evalKey, lg, cnt * scale, "");
    });
    return totalAdj;
  }

  if (normPos === "DH") {
    return getPositionAdjustmentRuns("DH", lg, g, rawPosName);
  }

  // 守備固め・途中出場が多い選手は出場試合数ぶん満額の位置補正を受けないよう、打席数から実質出場試合数を推定
  const dhRatio = g > 0 ? Math.min(1, rawDhG / g) : 0;
  const dhG = effG * dhRatio;
  const fieldG = Math.max(0, effG - dhG);
  return getPositionAdjustmentRuns(normPos, lg, fieldG, rawPosName) + getPositionAdjustmentRuns("DH", lg, dhG, "指名打者");
}

function calcDefensiveWAR(statsObj, playerObj = (typeof player !== "undefined" ? player : null), leagueModeOverride = null, runsPerWin = null) {
  if (!statsObj || typeof statsObj !== "object") return 0;
  const g = Number.isFinite(Number(statsObj.g)) ? Math.max(0, Number(statsObj.g)) : 0;
  if (g <= 0) return 0;

  const rawPosKey = (statsObj.posKey) || (playerObj && playerObj.posKey) || "OF";
  const rawPosName = (statsObj.posName) || (playerObj && playerObj.posName) || "";
  const normPos = normalizeDefensePosKey(rawPosKey, rawPosName);
  if (normPos === "P") return 0;

  const rawUzr = Number.isFinite(Number(statsObj.uzr)) ? Number(statsObj.uzr) : 0;
  const pureUzr = normPos === "DH" ? 0 : (typeof getAdjustedUzrRuns === "function" ? getAdjustedUzrRuns(rawUzr) : rawUzr);
  const posAdj = calcDefenseSeasonPosAdjustment(statsObj, playerObj, leagueModeOverride);
  const lgForRpw = leagueModeOverride || (playerObj && playerObj.leagueMode) || "NPB";
  const safeRpw = (Number.isFinite(Number(runsPerWin)) && Number(runsPerWin) > 0) ? Number(runsPerWin) : getDefenseLeagueRpw(lgForRpw);
  const dWar = (pureUzr + posAdj) / safeRpw;
  return Number.isFinite(dWar) ? dWar : 0;
}

function pickBatterDefensePosForGame(p = (typeof player !== "undefined" ? player : null), mode = "START") {
  const mainNorm = normalizeDefensePosKey(p ? p.posKey : "", p ? p.posName : "");
  if (mainNorm === "P") return "P";
  const subs = (typeof getSubPositions === "function") ? getSubPositions(p) : [];
  if (mainNorm === "DH") {
    if (subs.length > 0 && mode !== "START_DH") {
      return subs[Math.floor(Math.random() * subs.length)];
    }
    return "DH";
  }
  if (subs.length === 0) return mainNorm;
  const rivalVal = Number(p && p.rivalRating) || 54;
  let subProb = 0.14;
  if (mode === "START") {
    subProb = mainNorm === "C" ? 0.07 : (rivalVal >= 60 ? 0.22 : 0.14);
  } else if (mode === "DEFENSE_SUB") {
    subProb = 0.35;
  } else {
    subProb = 0.30;
  }
  if (Math.random() < subProb) {
    return subs[Math.floor(Math.random() * subs.length)];
  }
  return mainNorm;
}

function simulateDefense(inningRatio, targetStats = (typeof player !== "undefined" && player ? player.current1 : null), posKeyOverride = null) {
  const safeInningRatio = (typeof inningRatio === "number" && Number.isFinite(inningRatio) && inningRatio > 0) ? inningRatio : 0;
  if (safeInningRatio <= 0 || !targetStats || typeof targetStats !== "object") {
    return { isError: false, matchCS: 0 };
  }

  const pRef = (typeof player !== "undefined" && player) ? player : null;
  const normPos = posKeyOverride
    ? normalizeDefensePosKey(posKeyOverride, "")
    : normalizeDefensePosKey(pRef ? pRef.posKey : "", pRef ? pRef.posName : "");
  if (normPos === "DH" || normPos === "P") {
    return { isError: false, matchCS: 0 };
  }

  if (!Number.isFinite(Number(targetStats.e))) targetStats.e = 0;
  if (!Number.isFinite(Number(targetStats.uzr))) targetStats.uzr = 0;
  if (!Number.isFinite(Number(targetStats.sba))) targetStats.sba = 0;
  if (!Number.isFinite(Number(targetStats.cs))) targetStats.cs = 0;

  const cfg = DEFENSE_POSITION_CONFIG[normPos] || DEFENSE_POSITION_CONFIG.OF;
  const s = (pRef && pRef.stats) ? pRef.stats : {};
  const defStat = clampDefenseStatValue(s.defense, 50);
  const armStat = clampDefenseStatValue(s.arm, 50);

  let isError = false;
  const errorProb = Math.max(0, (105 - defStat) * cfg.errScale * safeInningRatio);
  if (Math.random() * 100 < errorProb) {
    targetStats.e++;
    isError = true;
    if (pRef) {
      pRef.managerTrust = Math.max(0, (Number(pRef.managerTrust) || 0) - 0.6);
    }
  }

  const effDef = getEffectiveDefenseRating(s, normPos, pRef ? pRef.posName : "");
  let annualBaseUzr = 0;
  if (effDef >= 50) {
    annualBaseUzr = (effDef - 50) * 0.38;
  } else {
    const defGap = 50 - effDef;
    annualBaseUzr = -(defGap * 0.38 + Math.pow(defGap, 1.42) * 0.082);
  }

  const perGameBase = annualBaseUzr / DEFENSE_BASE_GAMES_NPB;
  const avgErrProbPerGame = ((105 - 50) * cfg.errScale) / 100;
  const errBaselineCredit = avgErrProbPerGame * DEFENSE_RAW_ERROR_PENALTY;
  const errActualPenalty = isError ? DEFENSE_RAW_ERROR_PENALTY : 0;
  const matchNoise = ((Math.random() * 0.1) - 0.05) * safeInningRatio;

  const rawMatchUzr = (perGameBase + errBaselineCredit) * safeInningRatio - errActualPenalty + matchNoise;
  const matchUzr = rawMatchUzr * cfg.uzrMult;
  if (Number.isFinite(matchUzr)) {
    targetStats.uzr += matchUzr;
  }

  let matchCS = 0;
  if (normPos === "C") {
    let sba = 0;
    const rand = Math.random();
    if (rand < 0.02 * safeInningRatio) sba = 3;
    else if (rand < 0.08 * safeInningRatio) sba = 2;
    else if (rand < 0.40 * safeInningRatio) sba = 1;

    if (sba > 0) {
      const csProb = 10 + Math.pow(Math.max(0, armStat - 30), 1.2) * 0.25 + (defStat * 0.1);
      for (let i = 0; i < sba; i++) {
        targetStats.sba++;
        if (Math.random() * 100 < csProb) {
          targetStats.cs++;
          matchCS++;
          // 盗塁阻止ラン価値（+0.42 / 許盗塁 -0.16：阻止率28%で概ね±0）
          targetStats.uzr += 0.42;
          if (pRef) {
            pRef.managerTrust = Math.min(100, (Number(pRef.managerTrust) || 0) + 0.2);
          }
        } else {
          targetStats.uzr -= 0.16;
        }
      }
    }
  }
  return { isError, matchCS };
}

// ============================================================================
// 二刀流：DH制判定（2027年セ・リーグDH制対応）＆ 独立打撃試合シミュレーション
// ============================================================================
const TWO_WAY_NPB_PACIFIC_KEYS = ["H", "F", "M", "E", "B", "L"];
const TWO_WAY_NPB_CENTRAL_KEYS = ["YG", "T", "D", "DB", "C", "S"];

function hasLeagueDhRule(p = player) {
  if (!p) return true;
  const lg = p.leagueMode || "NPB";
  if (["MLB", "KBO", "CPBL", "JP_INDIE", "NPB_FARM_EXP"].includes(lg)) return true;
  if (lg === "NPB") {
    if (TWO_WAY_NPB_PACIFIC_KEYS.includes(p.teamKey)) return true;
    if (TWO_WAY_NPB_CENTRAL_KEYS.includes(p.teamKey)) return (p.calendarYear || 2026) >= 2027;
    if (typeof teamsData !== "undefined" && teamsData[p.teamKey] && teamsData[p.teamKey].league === "セ") {
      return (p.calendarYear || 2026) >= 2027;
    }
    return true;
  }
  return true;
}

function getTwoWayEffectiveBatStats(isFarm = false) {
  const raw = (player && player.batStats) ? player.batStats : { contact: 45, power: 45, eye: 45, speed: 45, arm: 55, defense: 45 };
  const keys = ["contact", "power", "eye", "speed", "arm", "defense"];
  const slumpMults = typeof getSeasonSlumpStatMultipliers === "function" ? getSeasonSlumpStatMultipliers(player) : null;
  if (!player || player.leagueMode !== "MLB") {
    let proAdapt = 1.0;
    const isForeignNonMlb = typeof isForeignPlayerInLeague === "function"
      ? isForeignPlayerInLeague(player, player.leagueMode)
      : (player && player.nationality === "USA" && !player.hasNpbDomesticForeignExempt);
    if (isForeignNonMlb) {
      const p0 = ((raw.contact || 45) + (raw.eye || 45)) >= 125 ? 0.08 : 0.14;
      const tAsia = Math.max(1, (player && player.asiaYearsCount) || 1);
      proAdapt = Math.max(0.84, 1.0 - p0 * Math.exp(-0.95 * (tAsia - 1)));
    } else if (((player && player.proYear) || 1) <= 5 && !(player && player.hasPlayedMLB)) {
      const npbProf = (player && player.npbAdaptationProfile) || (typeof initNPBAdaptationProfile === "function" ? initNPBAdaptationProfile("高卒") : { P0: 0.12, k: 0.7 });
      const tPro = Math.max(1, (player && player.proYear) || 1);
      proAdapt = Math.max(0.80, 1.0 - npbProf.P0 * Math.exp(-npbProf.k * (tPro - 1)));
    }
    const rust = (player && player.npbReturnRustMult) ?? 1.0;
    const out = {};
    keys.forEach(k => {
      const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
      out[k] = Math.max(15, (Number(raw[k]) || 45) * proAdapt * rust * sMult);
    });
    return out;
  }

  const prof = typeof initMLBAdaptationProfile === "function"
    ? initMLBAdaptationProfile()
    : { P0: 0.16, k: 0.85, maxCap: 0.98 };
  const fallbackMajorYrs = (player.mlbServiceDays || 0) > 0
    ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
    : Math.max(1, player.mlbYearsCount || 1);
  const t = isFarm
    ? Math.max(1, player.mlbYearsCount || 1)
    : Math.max(1, (typeof player.mlbMajorSeasonsCount === "number" && player.mlbMajorSeasonsCount > 0) ? player.mlbMajorSeasonsCount : fallbackMajorYrs);
  const rawAdapt = 1.0 - prof.P0 * Math.exp(-prof.k * (t - 1));
  const scoutPen = (!isFarm && t === 2) ? (player.mlbScoutingPenalty || 0) : 0;
  const adapt = Math.max(0.72, Math.min(prof.maxCap, rawAdapt) - scoutPen);

  if (isFarm) {
    const farmAdapt = 1.0 - (1.0 - adapt) * 0.45;
    const outFarm = {};
    keys.forEach(k => {
      const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
      outFarm[k] = Math.max(15, (Number(raw[k]) || 45) * farmAdapt * sMult);
    });
    return outFarm;
  }

  const mlbBatL = { contact: 0.94, power: 0.91, eye: 0.93, speed: 0.97, defense: 0.98, arm: 0.98 };
  const outMlb = {};
  keys.forEach(k => {
    const sMult = (slumpMults && slumpMults[k]) ? slumpMults[k] : 1.0;
    outMlb[k] = Math.max(15, (Number(raw[k]) || 45) * (mlbBatL[k] ?? 0.95) * adapt * sMult);
  });
  return outMlb;
}

function getTwoWayBatterLineupContext(targetBatStats, isFarm = false) {
  if (isFarm) {
    return { spot: 4, fivePaProb: 0.25, threePaProb: 0.10, rispProb: 0.30 };
  }
  const s = (player && player.batStats) || {};
  const trust = (player && player.managerTrust) || 50;
  const contact = Number(s.contact) || 50;
  const power = Number(s.power) || 50;
  const eye = Number(s.eye) || 50;
  const speed = Number(s.speed) || 50;
  const c1 = targetBatStats || {};
  const ab1 = c1.ab || 0;
  const teamG1 = Math.max(1, (player && player.current1 && player.current1.teamG) || c1.teamG || 1);
  const r1 = ab1 >= 1 && typeof calcRates === "function" ? calcRates(c1) : { avg: "0", obp: "0", ops: "0" };
  const avg1 = parseFloat(r1.avg) || 0;
  const obp1 = parseFloat(r1.obp) || 0;
  const ops1 = parseFloat(r1.ops) || 0;
  const isMLB = player && player.leagueMode === "MLB";

  if (ab1 >= 60 && avg1 < 0.190 && ops1 < (isMLB ? 0.750 : 0.720)) {
    return { spot: 8, fivePaProb: 0.04, threePaProb: 0.68, rispProb: 0.21 };
  }
  const demoteFromCleanup = ab1 >= 60 && avg1 < 0.210 && ops1 < (isMLB ? 0.810 : 0.780);
  const blockLeadoff = ab1 >= 60 && avg1 < 0.220 && obp1 < 0.310;
  const breakoutLeadoff = ab1 >= 80 && !blockLeadoff && speed >= 62 && (avg1 >= 0.275 || obp1 >= 0.360) && (c1.hr || 0) < 18 && ops1 < 0.860;
  const breakoutCleanup = ab1 >= 80 && !demoteFromCleanup && (ops1 >= 0.840 || (avg1 >= 0.250 && (c1.hr || 0) >= Math.max(12, Math.round(teamG1 * 0.16))));
  const batScore = contact * 0.45 + power * 0.35 + eye * 0.20;

  if (!blockLeadoff && ((speed >= 66 && (contact >= 56 || eye >= 60) && power < 70 && trust >= 52) || breakoutLeadoff)) {
    return { spot: 1, fivePaProb: 0.46, threePaProb: 0.03, rispProb: 0.20 };
  }
  if (!demoteFromCleanup && (((batScore >= 60 && trust >= 50) || (power >= 68 && trust >= 48)) || breakoutCleanup)) {
    return { spot: 4, fivePaProb: 0.28, threePaProb: 0.08, rispProb: 0.28 };
  }
  if ((batScore >= 50 && trust >= 42) || demoteFromCleanup) {
    return { spot: 6, fivePaProb: 0.12, threePaProb: 0.28, rispProb: 0.24 };
  }
  return { spot: 8, fivePaProb: 0.04, threePaProb: 0.68, rispProb: 0.21 };
}

function processTwoWayBatterGame(targetBatStats, isFarm = false, options = {}) {
  if (!player || !player.batStats || !targetBatStats || typeof targetBatStats !== "object") return false;
  const useDh = Boolean(options && options.useDh);
  const isPitchDay = Boolean(options && options.isPitchDay);
  const resolvedMode = (options && typeof options.mode === "string")
    ? options.mode
    : (isFarm ? "FARM" : (isPitchDay ? "PITCH_1" : "REST_1"));

  targetBatStats.g = (Number(targetBatStats.g) || 0) + 1;
  const curTeamG = isFarm ? (player.current2?.teamG || 0) : (player.current1?.teamG || 0);
  targetBatStats.teamG = Math.max(Number(targetBatStats.teamG) || 0, curTeamG, targetBatStats.g);

  const s = getTwoWayEffectiveBatStats(isFarm);
  const lineup = getTwoWayBatterLineupContext(targetBatStats, isFarm);

  let atBatsToday = 4;
  const paRoll = Math.random();
  if (isPitchDay && !useDh) {
    // 非DHリーグの先発登板日：降板タイミングを考慮しつつ打者として3〜5打席
    if (paRoll < 0.07) atBatsToday = 5;
    else if (paRoll < 0.52) atBatsToday = 3;
    else atBatsToday = 4;
  } else {
    let fivePaProb = lineup.fivePaProb || 0;
    let threePaProb = lineup.threePaProb || 0;
    if (!isFarm && resolvedMode === "REST_1" && (((s.contact || 50) + (s.power || 50)) / 2) < 58) {
      fivePaProb = Math.min(fivePaProb, 0.05);
      threePaProb = Math.max(threePaProb, 0.45);
    }
    if (paRoll < fivePaProb) {
      atBatsToday = 5;
    } else if (paRoll < fivePaProb + threePaProb || ((player.managerTrust || 50) < 30 && Math.random() < 0.25)) {
      atBatsToday = 3;
    }
  }

  const rawCondMod = (conditionData[player.conditionIdx]?.mod ?? 1.0) + getSeasonTraitMod(player.current1?.teamG || 0);
  const batsHand = player.bats || player.batHand || "R";
  const condMod = (batsHand === "S" && rawCondMod < 1.0)
    ? (1.0 - (1.0 - rawCondMod) * 0.75)
    : rawCondMod;
  const effCondBat = 1.0 + (condMod - 1.0) * 0.40;
  const batWalkHandMod = batsHand === "L" ? 1.02 : 1.0;
  const batHrHandMod = batsHand === "R" ? 1.02 : (batsHand === "L" ? 0.985 : 1.0);
  const batBabipHandBonus = batsHand === "L" ? 0.008 : 0;

  const isMLB = player.leagueMode === "MLB";
  const ballEnv = !isFarm ? getLeagueBallEnvironment() : 1.0;
  const mLvlBat = (isFarm && isMLB) ? getMlbMinorLevel(player) : "3A";
  const batTierKey = isFarm ? (isMLB ? mLvlBat : (player.leagueMode || "NPB")) : (player.leagueMode || "NPB");
  const batTierProf = getLeagueTierProfile(batTierKey);
  const isNonMlbFarm = isFarm && !isMLB;
  const useDirectEnv = !isFarm && (player.leagueMode === "NPB" || isMLB);
  const tierWalkMod = useDirectEnv ? 1.0 : (batTierProf.batWalk * (isNonMlbFarm ? 1.08 : 1.0));
  const tierSoMod = useDirectEnv ? 1.0 : (batTierProf.batSo * (isNonMlbFarm ? 0.88 : 1.0));
  const tierBabipMod = useDirectEnv ? 1.0 : (batTierProf.batBabip * (isNonMlbFarm ? 1.06 : 1.0));
  const tierHrMod = useDirectEnv ? 1.0 : (batTierProf.batHr * (isNonMlbFarm ? 1.06 : 1.0));
  const pf = getMatchParkFactors(isFarm);

  let contactFatigueMod = 1.0;
  let twoWayKFatigueMod = 1.0;
  let twoWayBabipFatigueDelta = 0;
  if (!isFarm && resolvedMode !== "DH_ONLY") {
    if (resolvedMode === "PITCH_1") {
      contactFatigueMod = 0.94;
      twoWayKFatigueMod = 1.10;
      twoWayBabipFatigueDelta = -0.010;
    } else if (resolvedMode === "REST_1" && (player.current1?.g || 0) >= 1) {
      contactFatigueMod = 0.96;
      twoWayKFatigueMod = 1.05;
      twoWayBabipFatigueDelta = -0.006;
    }
  }
  const effContact = (s.contact || 50) * contactFatigueMod;
  const effPower = (s.power || 50);
  const effEye = Number.isFinite(Number(s.eye)) ? Number(s.eye) : 50;
  const effSpeed = s.speed || 50;

  const leagueEnv = (!isFarm && isMLB) ? BATTER_LEAGUE_ENV.MLB : BATTER_LEAGUE_ENV.NPB;
  const baseRates = calcBatterRates({ contact: effContact, power: effPower, eye: effEye }, leagueEnv);

  const isJpIndieB = player.leagueMode === "JP_INDIE";
  const maxWalkCap = isJpIndieB ? 0.260 : 0.220;
  const maxBabipCap = isJpIndieB ? (batTierProf.tier === 1 ? 0.485 : 0.435) : Math.min(0.365, baseRates.babipNonHr + 0.030);
  const effMaxBabipCap = isJpIndieB ? maxBabipCap : Math.min(0.372, baseRates.babipNonHr + 0.036);

  const slumpBatKind = player.seasonSlump ? player.seasonSlump.kind : "";
  const slumpBatKMod = slumpBatKind === "BAT_CONTACT" ? 1.05 : 1.0;
  const slumpBatHrMod = slumpBatKind === "BAT_POWER" ? 0.88 : (slumpBatKind === "INJURY_AFTEREFFECT" ? 0.95 : 1.0);
  const slumpBatBabipBonus = slumpBatKind === "BAT_CONTACT" ? -0.012 : (slumpBatKind === "INJURY_AFTEREFFECT" ? -0.005 : 0);
  const sVarB = getEffectiveSeasonVariance(player);
  const sScoB = getSeasonScoutingMods(player, isFarm);

  const tryTwoWaySteal = () => {
    const rawSpd = Number(player.batStats.speed) || 40;
    const age = player.age || 25;
    let attemptProb = 0;
    if (effSpeed > 38) attemptProb = Math.pow(effSpeed - 38, 1.42) * 0.092;
    if (isPitchDay) attemptProb *= 0.45;
    if (isMLB) attemptProb *= 1.12;
    if (age >= 33) attemptProb *= Math.max(0.55, 1.0 - (age - 32) * 0.06);
    if (effPower >= 75) attemptProb *= (effSpeed >= 75 ? 1.0 : 0.78);
    attemptProb = Math.min(isMLB ? 33.0 : 30.0, attemptProb);
    if (Math.random() * 100 < attemptProb) {
      const successRate = Math.min(86, Math.max(55, 55 + (rawSpd - 40) * 0.55));
      if (Math.random() * 100 < successRate) {
        targetBatStats.sb = (targetBatStats.sb || 0) + 1;
        player.fanSupport = Math.min(100, (player.fanSupport || 50) + 0.12);
      } else {
        targetBatStats.batterCs = (targetBatStats.batterCs || 0) + 1;
      }
    }
  };

  for (let i = 0; i < atBatsToday; i++) {
    const isRisp = Math.random() < (lineup.rispProb || 0.24);
    const curOps = targetBatStats.ab >= 60 && typeof calcRates === "function" ? (parseFloat(calcRates(targetBatStats).ops) || 0) : 0;
    const isCleanUpMarked = !isFarm && lineup.spot === 4 && (s.power >= 72 || curOps >= 0.850) && Math.random() < 0.28;
    const markBB = isCleanUpMarked ? 1.24 : 1.0;
    const markHR = isCleanUpMarked ? 0.90 : 1.0;

    const walkProb = clampBatterRate(
      baseRates.bbRate * effCondBat * tierWalkMod * pf.bb * markBB * batWalkHandMod * sScoB.bbMult,
      0.025,
      maxWalkCap
    );
    const hbpProb = baseRates.hbpRate;
    const strikeoutProb = clampBatterRate(
      (baseRates.kRate / effCondBat) * tierSoMod * slumpBatKMod * sScoB.kMult * twoWayKFatigueMod,
      0.055,
      0.450
    );
    const bipRate = Math.max(0.25, 1.0 - walkProb - hbpProb - strikeoutProb);
    const effHrPerBip = clampBatterRate(
      baseRates.hrPerBip * effCondBat * pf.hr * ballEnv * tierHrMod * markHR * batHrHandMod * slumpBatHrMod * sVarB.hrMult * sScoB.hrMult,
      0.001,
      isJpIndieB ? 0.280 : 0.240
    );
    const hrRate = Math.min(bipRate * 0.50, bipRate * effHrPerBip);
    const nonHrBipRate = Math.max(0, bipRate - hrRate);
    const effBabipNonHr = clampBatterRate(
      baseRates.babipNonHr * effCondBat * pf.single * ballEnv * tierBabipMod + batBabipHandBonus + slumpBatBabipBonus + sVarB.babipDelta + sScoB.babipDelta + twoWayBabipFatigueDelta,
      0.165,
      effMaxBabipCap
    );
    const nonHrHitRate = nonHrBipRate * effBabipNonHr;

    const roll = Math.random();
    if (roll < walkProb) {
      targetBatStats.bb = (targetBatStats.bb || 0) + 1;
      if (isRisp && Math.random() < 0.025) {
        targetBatStats.rbi = (targetBatStats.rbi || 0) + 1;
      } else {
        tryTwoWaySteal();
      }
      continue;
    }
    if (roll < walkProb + hbpProb) {
      targetBatStats.hbp = (targetBatStats.hbp || 0) + 1;
      if (isRisp && Math.random() < 0.025) {
        targetBatStats.rbi = (targetBatStats.rbi || 0) + 1;
      }
      continue;
    }
    if (roll < walkProb + hbpProb + strikeoutProb) {
      targetBatStats.ab = (targetBatStats.ab || 0) + 1;
      if (isRisp) targetBatStats.rispAb = (targetBatStats.rispAb || 0) + 1;
      targetBatStats.so = (targetBatStats.so || 0) + 1;
      continue;
    }
    if (roll < walkProb + hbpProb + strikeoutProb + hrRate) {
      targetBatStats.ab = (targetBatStats.ab || 0) + 1;
      targetBatStats.h = (targetBatStats.h || 0) + 1;
      if (isRisp) {
        targetBatStats.rispAb = (targetBatStats.rispAb || 0) + 1;
        targetBatStats.rispH = (targetBatStats.rispH || 0) + 1;
      }
      targetBatStats.hr = (targetBatStats.hr || 0) + 1;
      targetBatStats.tb = (targetBatStats.tb || 0) + 4;
      const onFirstProb = lineup.spot === 4 ? 0.20 : 0.14;
      targetBatStats.rbi = (targetBatStats.rbi || 0) + rollRispHitRbi("HR", isRisp, onFirstProb);
      if (!isFarm) {
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 0.12);
        player.fanSupport = Math.min(100, (player.fanSupport || 50) + 0.18);
      }
      continue;
    }
    if (roll < walkProb + hbpProb + strikeoutProb + hrRate + nonHrHitRate) {
      targetBatStats.ab = (targetBatStats.ab || 0) + 1;
      targetBatStats.h = (targetBatStats.h || 0) + 1;
      if (isRisp) {
        targetBatStats.rispAb = (targetBatStats.rispAb || 0) + 1;
        targetBatStats.rispH = (targetBatStats.rispH || 0) + 1;
      }
      if (!isFarm) {
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 0.04);
        player.fanSupport = Math.min(100, (player.fanSupport || 50) + 0.03);
      }
      const xbhRoll = Math.random() * 100;
      const tripleShare = Math.max(0.3, (effSpeed - 48) * 0.075 * pf.xbh * sVarB.xbhMult);
      const doubleShare = clampBatterRate(baseRates.doubleRatio * pf.xbh * sVarB.xbhMult, 0.08, 0.35) * 100;
      const onFirstProb = lineup.spot === 4 ? 0.20 : 0.14;
      if (xbhRoll < tripleShare) {
        targetBatStats.triple = (targetBatStats.triple || 0) + 1;
        targetBatStats.tb = (targetBatStats.tb || 0) + 3;
        targetBatStats.rbi = (targetBatStats.rbi || 0) + rollRispHitRbi("3B", isRisp, onFirstProb);
      } else if (xbhRoll < tripleShare + doubleShare) {
        targetBatStats.double = (targetBatStats.double || 0) + 1;
        targetBatStats.tb = (targetBatStats.tb || 0) + 2;
        targetBatStats.rbi = (targetBatStats.rbi || 0) + rollRispHitRbi("2B", isRisp, onFirstProb);
      } else {
        targetBatStats.tb = (targetBatStats.tb || 0) + 1;
        targetBatStats.rbi = (targetBatStats.rbi || 0) + rollRispHitRbi("1B", isRisp);
        tryTwoWaySteal();
      }
      continue;
    }

    const outRoll = Math.random() * 100;
    const sfProb = clampBatterRate(3.4 + (effPower - 55) * 0.03, 2.2, 5.0);
    if (isRisp && outRoll < sfProb) {
      targetBatStats.sf = (targetBatStats.sf || 0) + 1;
      targetBatStats.rbi = (targetBatStats.rbi || 0) + 1;
      continue;
    }
    targetBatStats.ab = (targetBatStats.ab || 0) + 1;
    if (isRisp) targetBatStats.rispAb = (targetBatStats.rispAb || 0) + 1;
    const flyBallModifier = Math.max(0.65, 1.12 - Math.max(0, effPower - 50) * 0.007);
    const gdpHandMod = batsHand === "L" ? 0.95 : 1.0;
    const gdpProb = Math.max(1.0, (6.5 - (effSpeed * 0.055)) * flyBallModifier * gdpHandMod);
    if (outRoll >= sfProb && outRoll < sfProb + gdpProb) {
      targetBatStats.gdp = (targetBatStats.gdp || 0) + 1;
    } else if (isRisp && outRoll >= 20 && outRoll < 22.8) {
      targetBatStats.rbi = (targetBatStats.rbi || 0) + 1;
    }
  }

  // ポジション出場数・守備処理（DH時は守備機会・UZR変動なし、非DH登板日はマウンド上のため野手守備なし）
  if (useDh) {
    targetBatStats.dhG = (Number.isFinite(Number(targetBatStats.dhG)) ? Number(targetBatStats.dhG) : 0) + 1;
  } else if (!isPitchDay) {
    const fieldPos = ["OF", "1B", "3B"].includes(player.batPosKey) ? player.batPosKey : "OF";
    if (typeof recordBatterPosGame === "function") {
      recordBatterPosGame(targetBatStats, fieldPos);
    }
    const cfg = DEFENSE_POSITION_CONFIG[fieldPos] || DEFENSE_POSITION_CONFIG.OF;
    if (!Number.isFinite(Number(targetBatStats.e))) targetBatStats.e = 0;
    if (!Number.isFinite(Number(targetBatStats.uzr))) targetBatStats.uzr = 0;
    const defStat = clampDefenseStatValue(player.batStats.defense, 50);
    let isError = false;
    const errorProb = Math.max(0, (105 - defStat) * cfg.errScale);
    if (Math.random() * 100 < errorProb) {
      targetBatStats.e++;
      isError = true;
    }
    const effDef = getEffectiveDefenseRating(player.batStats, fieldPos, "");
    let annualBaseUzr = 0;
    if (effDef >= 50) {
      annualBaseUzr = (effDef - 50) * 0.38;
    } else {
      const defGap = 50 - effDef;
      annualBaseUzr = -(defGap * 0.38 + Math.pow(defGap, 1.42) * 0.082);
    }
    const perGameBase = annualBaseUzr / DEFENSE_BASE_GAMES_NPB;
    const avgErrProbPerGame = ((105 - 50) * cfg.errScale) / 100;
    const errBaselineCredit = avgErrProbPerGame * DEFENSE_RAW_ERROR_PENALTY;
    const errActualPenalty = isError ? DEFENSE_RAW_ERROR_PENALTY : 0;
    const matchNoise = (Math.random() * 0.1) - 0.05;
    const matchUzr = (perGameBase + errBaselineCredit - errActualPenalty + matchNoise) * cfg.uzrMult;
    if (Number.isFinite(matchUzr)) {
      targetBatStats.uzr += matchUzr;
    }
  }
  return true;
}

/**
 * プレイヤーの現在の立場（投手/野手・1軍/2軍・シーズン中/終了時）に応じて発生可能なイベントプールを返す。
 */
function buildSeasonEventPool() {
  const isP = Boolean(player.isPitcher);
  const isMinorOrIkusei = player.isIkusei
    || (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS")
    || (player.current1.g || 0) === 0;

  let evPool = seasonEvents.slice();
  if (isP) {
    const batterOnlyTitles = [
      "⚡ 打撃フォームの重大な決断",
      "⚾ 相手エースの徹底した内角攻め",
      "🔄 チーム事情による打順変更打診",
      "🛡️ 守備の名手からの特別ノック指導",
      "🏃 俊足コーチからの盗塁・走塁講義",
      "🧤 職人への特注グラブ発注",
      "🎯 スローイング＆送球フォームの微調整",
      "📚 ビデオ室での徹底データ分析"
    ];
    evPool = evPool.filter(e => !batterOnlyTitles.includes(e.title)).concat(pitcherSeasonEvents);
  }
  if (isMinorOrIkusei) {
    const firstTeamOnlyTitles = [
      "🎤 ヒーローインタビューでのコメント",
      "🔄 チーム事情による打順変更打診",
      "⚾ 相手エースの徹底した内角攻め"
    ];
    const filtered = evPool.filter(e => !firstTeamOnlyTitles.includes(e.title));
    if (filtered.length > 0) evPool = filtered;
  }
  const condFiltered = evPool.filter(e => {
    if (typeof e.condition === "function" && !e.condition(player)) return false;
    if ((player.leagueMode === "KBO" || player.leagueMode === "CPBL") && typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(player, player.leagueMode)) {
      if (e.title && (e.title.includes("外国人枠") || e.title.includes("カルグンム") || e.title.includes("台湾式チア"))) return false;
    }
    return true;
  });
  if (condFiltered.length > 0) evPool = condFiltered;
  if (player.leagueMode === "KBO" && typeof kboSeasonEvents !== "undefined" && Math.random() < 0.22) {
    const kboFiltered = kboSeasonEvents.filter(e => typeof e.condition !== "function" || e.condition(player));
    if (kboFiltered.length > 0) return kboFiltered;
  }
  if (player.leagueMode === "CPBL" && typeof cpblSeasonEvents !== "undefined" && Math.random() < 0.22) {
    const cpblFiltered = cpblSeasonEvents.filter(e => typeof e.condition !== "function" || e.condition(player));
    if (cpblFiltered.length > 0) return cpblFiltered;
  }
  return evPool;
}

/**
 * イベントプールから直前発生イベントとの連続出現を避けて1件選出する。
 * @param {Array<object>} pool
 * @returns {object|null}
 */
function pickSeasonEventFromPool(pool) {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  const lastTitle = player && player._lastSeasonEventTitle;
  const candidates = (pool.length >= 2 && lastTitle)
    ? pool.filter(e => e && e.title !== lastTitle && e.pTitle !== lastTitle)
    : pool;
  const pickPool = candidates.length > 0 ? candidates : pool;
  const picked = pickPool[Math.floor(Math.random() * pickPool.length)];
  if (player && picked && picked.title) {
    player._lastSeasonEventTitle = picked.title;
  }
  return picked;
}

async function processMonthChunk(skipEvent = false) {
  const isFastForward = typeof isFastForwardMode !== "undefined" && Boolean(isFastForwardMode);
  const seasonGames = getSeasonGames();
  const remainingGames = seasonGames - player.current1.teamG;
  if (remainingGames <= 0) return;

  const isP = Boolean(player.isPitcher);
  const chunkMax = Math.ceil(seasonGames / 6);
  const gamesToPlay = Math.min(chunkMax, remainingGames);

  const before1 = { ...player.current1 };
  const before2 = { ...player.current2 };
  const prevTeamG = player.current1.teamG;
  const isOpeningMonth = prevTeamG === 0;
  if (isOpeningMonth) {
    player._lastSpStartGameIdx = -10;
    player._rpConsecutiveGames = 0;
    player._rpLastPitchTeamG = -10;
    player._npbSpringSCampInjuryGuard = false;
    player.nageMasshoCountThisYear = 0;
    player._nageMasshoLockGames = 0;
    player._nageMasshoLoggedThisYear = false;
    player._overworkFlavorLoggedThisYear = false;
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
    if (typeof player.mlbOptionsRemaining !== "number" && typeof player.mlbOptionsLeft === "number") {
      player.mlbOptionsRemaining = Math.max(0, Math.min(3, player.mlbOptionsLeft));
    }
    if (typeof player.mlbOptionsLeft !== "number" && typeof player.mlbOptionsRemaining === "number") {
      player.mlbOptionsLeft = Math.max(0, Math.min(3, player.mlbOptionsRemaining));
    }
  }
  let springIkuseiLog = "";
  const extraCampItems = [];
  if (isOpeningMonth) {
    delete player._openingCampSummary;
  }
  if (isOpeningMonth && player.leagueMode === "NPB" && player.isIkusei) {
    const springPromo = checkSpringCampIkuseiPromotion(player);
    if (springPromo) {
      const springUniTxt = springPromo.restoredPreviousNumber
        ? `元背番号#${springPromo.newNumber}へ復帰`
        : `#${springPromo.oldNumber}→#${springPromo.newNumber}`;
      recordCareerHighlight(`🌸 春季キャンプでのアピールが実り支配下登録を勝ち取る（${springPromo.promoReasonTag || "【実力昇格】"}／${springUniTxt}）。`);
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect("🎉 支配下登録昇格！");
      }
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`支配下選手登録を勝ち取る（#${springPromo.newNumber}）`, { month: 3, priority: "S", type: "promotion" });
      }
      extraCampItems.push({
        icon: "🌸",
        tone: "special",
        title: `${springPromo.title}（${springPromo.promoReasonTag || "支配下昇格"}）`,
        text: `背番号 #${springPromo.oldNumber} ➔ #${springPromo.newNumber}、年俸 ${formatMoney(springPromo.newSalary)}円へ昇格！`
      });
    }
  }
  if (isOpeningMonth && player.leagueMode === "NPB") {
    const npbSpringLog = await checkNpbSpringCamp(skipEvent);
    if (npbSpringLog) springIkuseiLog += npbSpringLog;
  }
  if (isOpeningMonth) {
    player.freshAllStarCheckedThisYear = false;
    player._freshAsIkuseiBoostScore = 0;
    player._farmMonthlyMvpPromoBonus = 0;
    if (player.leagueMode === "NPB") {
      const ovrOpen = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50);
      const bgOpen = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? String(amateur.backgroundHistory) : "";
      const isHsOpen = bgOpen === "高卒" || (bgOpen.includes("高卒") && !bgOpen.includes("大卒") && !bgOpen.includes("社会人") && !bgOpen.includes("独立"));
      const proYrOpen = player.proYear || 1;
      const ageOpen = player.age || 20;
      const isYr1SanGun = proYrOpen === 1 && (isHsOpen || player.isIkusei) && ovrOpen < 46 && !player.isGenius && !player._npbIsFirstTeam;
      const isYr23Eligible = proYrOpen >= 2 && proYrOpen <= 3
        && (ageOpen <= 22 || (player.isIkusei && ageOpen <= 24))
        && !player.isGenius && !player._npbIsFirstTeam;
      const isYr23SanGun = isYr23Eligible && (ovrOpen < 42 || (ovrOpen < 44 && Boolean(player._prevSeasonFarmStruggle)));
      if (isYr1SanGun || isYr23SanGun) {
        player.farmStep = "SAN_GUN";
        player.sanGunYears = (player.sanGunYears || 0) + 1;
        const sgLbl = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(player) : { short: "3軍", full: "3軍・体づくり強化指定" };
        const isFirstSanGunYr = (player.sanGunYears || 1) <= 1;
        extraCampItems.push({
          icon: "🌱",
          tone: "info",
          title: sgLbl.full,
          text: isFirstSanGunYr
            ? `2軍公式戦への出場を見送り、${sgLbl.short}でフィジカルと基礎能力の土台づくりに専念します（基礎成長効率UP・故障リスク軽減）。`
            : `2軍水準到達を目指すため、今季も${sgLbl.short}での体づくり専念スタートとなります（実戦実績は積まれないため、早期の2軍昇格が求められます）。`
        });
      } else {
        player.farmStep = "NI_GUN";
      }
    } else {
      player.farmStep = "NI_GUN";
    }
  }
  if (isOpeningMonth && player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS") {
    const mlbSpringLog = await checkMlbSpringTraining(skipEvent);
    if (mlbSpringLog) springIkuseiLog += mlbSpringLog;
  }
  if (isOpeningMonth && typeof maybeTriggerUnderdogAwakening === "function") {
    const springAwakeRes = await maybeTriggerUnderdogAwakening("SPRING_CAMP");
    if (springAwakeRes && springAwakeRes.triggered && springAwakeRes.logHtml) {
      springIkuseiLog += springAwakeRes.logHtml;
    }
  }
  let wbcSpringLog = "";
  if (isOpeningMonth && typeof checkAndRunWBCTournament === "function") {
    wbcSpringLog = await checkAndRunWBCTournament();
  }
  let openingPitcherLog = "";
  let isOpeningStarterNamed = false;
  if (isP && isOpeningMonth && !player.isIkusei && player.pitcherRole === "SP") {
    const s = player.stats;
    const avgStat = (s.velocity + s.control + s.stamina + s.breaking + (s.recovery ?? 40) + (s.defense ?? 40)) / 6;
    if (player.managerTrust >= 74 && avgStat >= 56 && (player.proYear >= 2 || player.isGenius)) {
      player.fanSupport = Math.min(100, player.fanSupport + 3);
      player.managerTrust = Math.min(100, player.managerTrust + 2);
      isOpeningStarterNamed = true;
    }
  }
  let preseasonReportLogHtml = "";
  if (isOpeningMonth && !player.pendingNpbReturnNextYear && !player.pendingDirectMlbNpbDraft) {
    const preseasonReport = buildPreseasonReportData({
      isOpeningStarter: isOpeningStarterNamed,
      hasWbcThisYear: Boolean(wbcSpringLog),
      extraCampItems
    });
    player._preseasonReportQueue = [];
    if (typeof renderPreseasonReportLogCard === "function") {
      preseasonReportLogHtml = renderPreseasonReportLogCard(preseasonReport);
    }
    if (typeof showPreseasonReportModal === "function") {
      await showPreseasonReportModal(preseasonReport);
    }
  }

  const hadLateSeasonState = Boolean(player.lateSeasonTeamState);
  let monthUp = 0; let monthDown = 0;
  let startCount = 0; let subCount = 0; let dnpCount = 0;
  let injuryLogArr = [];
  let nageMasshoNoticeThisMonth = false;
  let overworkBoostAppsThisMonth = 0;
  const isNpbFamilyForPromo = !player.isIkusei && !["MLB", "JP_INDIE", "NPB_FARM_EXP"].includes(player.leagueMode);
  const monthStart1stTeam = Boolean(player._npbIsFirstTeam);
  const monthStartFirst1stDone = Boolean(player._first1stTeamHighlightRecorded);
  let first1stTeamReachedInLoop = false;
  let firstMlbReachedInLoop = false;

  for (let m = 0; m < gamesToPlay; m++) {
    player.current1.teamG++;
    if (player.pendingNpbReturnNextYear || player.pendingDirectMlbNpbDraft) {
      if (isP) player._rpConsecutiveGames = 0;
      continue;
    }
    if (player.leagueMode === "MLB" && (player.mlbRosterStatus === "MAJOR" || player.mlbIlStatus === "15_DAY" || player.mlbIlStatus === "60_DAY")) {
      addMlbServiceDay();
    }
    if (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS" && player._mlbStManipulationCallupG && player.current1.teamG >= player._mlbStManipulationCallupG) {
      player._mlbStManipulationCallupG = 0;
      const isFirstMajManip = !player._firstMlbHighlightRecorded;
      player.mlbRosterStatus = "MAJOR";
      if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
      player.mlbHasReached40Man = true;
      player._firstMlbHighlightRecorded = true;
      player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
      updateMLBSplitEffectiveSalary();
      player.managerTrust = Math.min(78, (player.managerTrust || 52) + 8);
      recordCareerHighlight("⏳ 開幕時のサービスタイム操作を経て、4月中旬にメジャー26人枠へ昇格。");
      if (isFirstMajManip) {
        firstMlbReachedInLoop = true;
      } else if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight("4月中旬にメジャー26人枠へ昇格", { priority: "A", type: "promotion" });
      }
      injuryLogArr.push(`🚀 【サービスタイム操作解除→メジャー昇格】 4月中旬を迎え、ついにメジャー26人枠へ昇格しました！メジャー昇格に伴い契約条件がメジャー年俸（${formatMoney(player.salary)}円）へ切り替わりました。`);
    }
    if (player.injuryGamesLeft > 0) {
      if (isP) player._rpConsecutiveGames = 0;
      const isTwoWayDhEligibleNow = isP
        && typeof isTwoWayActive === "function"
        && isTwoWayActive(player)
        && typeof hasLeagueDhRule === "function"
        && hasLeagueDhRule(player);
      if (
        isTwoWayDhEligibleNow
        && (player.twoWayDhOnlyGamesLeft || 0) <= 0
        && (player._twoWayDhOnlyTriggerAt || 0) > 0
        && player.injuryGamesLeft <= player._twoWayDhOnlyTriggerAt
        && isTwoWayElbowShoulderInjury(player)
      ) {
        player._twoWayDhOnlyTriggerAt = 0;
        let dhChoice = "dh_only";
        if (!skipEvent && typeof triggerEvent === "function") {
          const curInjLeft = player.injuryGamesLeft;
          const shortInjLeft = Math.max(1, Math.floor(curInjLeft * 0.85));
          dhChoice = await triggerEvent({
            title: "🩹 【二刀流リハビリ方針】打者（DH）限定で1軍先行復帰しますか？",
            phaseLabel: "二刀流リハビリ方針",
            phaseIcon: "🩹",
            tone: "teal",
            summaryItems: [
              { label: "残り治療期間", value: `約${curInjLeft}試合` },
              { label: "完治専念時", value: `約${shortInjLeft}試合（短縮）`, tone: "positive" }
            ],
            text: "肘・肩のリハビリが折り返し地点を迎え、打撃（DH）であれば1軍での実戦出場が可能な段階まで回復しました。\n\n投手としてのリハビリを続けながらDH限定で先行復帰しますか？それとも、完治まで完全休養して投手リハビリに専念しますか？",
            choices: [
              {
                label: "⚾ DH限定で1軍先行復帰する",
                tone: "positive",
                badges: [
                  { text: "DH専任出場", cls: "badge-positive" },
                  { text: "打撃疲労補正なし", cls: "badge-special" }
                ],
                note: "投手リハビリを続けながら、DH専任（疲労補正なし）で打席に立つ",
                value: "dh_only"
              },
              {
                label: "🏥 完治まで完全休養・リハビリに専念する",
                tone: "neutral",
                badges: [
                  { text: "残り離脱約15%短縮", cls: "badge-positive" },
                  { text: "リハビリ日数短縮", cls: "badge-special" }
                ],
                note: "DH出場を見送る代わりに投手リハビリへ集中し、完治・復帰時期を早める",
                value: "full_rest"
              }
            ]
          });
        }
        if (dhChoice === "full_rest") {
          player.twoWayDhOnlyGamesLeft = 0;
          player._twoWayDhOnlyDeclined = true;
          player.injuryGamesLeft = Math.max(1, Math.floor(player.injuryGamesLeft * 0.85));
          if ((player.pendingRehabGames || 0) > 0) {
            const rehabCut = Math.min(3, Math.max(2, Math.round(player.pendingRehabGames * 0.15)));
            player.pendingRehabGames = Math.max(1, player.pendingRehabGames - rehabCut);
            player._twoWayDhOnlyRehabCut = rehabCut;
          }
          injuryLogArr.push("🏥 完治優先を選択し、完全休養で投手リハビリに専念（復帰時期が短縮）。");
        } else {
          player.twoWayDhOnlyGamesLeft = player.injuryGamesLeft;
          player._twoWayDhOnlyDeclined = false;
          if (!player._twoWayDhOnlyNotified) {
            player._twoWayDhOnlyNotified = true;
            injuryLogArr.push("🩹 投手リハビリ中だが、打者（DH）限定で1軍先行復帰！");
            if (typeof recordSeasonHighlight === "function") {
              recordSeasonHighlight("🩹 投手リハビリ中だが、打者（DH）限定で1軍先行復帰！", { priority: "S", type: "promotion" });
            }
          }
        }
      }
      const isDhOnlyRecoveryToday = isTwoWayDhEligibleNow && (player.twoWayDhOnlyGamesLeft || 0) > 0;
      const isMlbMinorInjDay = player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS";
      const injTickOk = !isMlbMinorInjDay
        || (typeof getMlbMinorScheduleRate !== "function")
        || (Math.random() < getMlbMinorScheduleRate(typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : (player.mlbMinorLevel || "3A")));
      if (injTickOk) {
        player.injuryGamesLeft--;
        player.seasonInjuryGames = (player.seasonInjuryGames || 0) + 1;
      }
      if (isDhOnlyRecoveryToday) {
        addFirstTeamRegDay(1);
        if (!player.batCurrent1) player.batCurrent1 = createStatObject(false);
        updateCondition();
        processTwoWayBatterGame(player.batCurrent1, false, { useDh: true, isPitchDay: false, mode: "DH_ONLY" });
        player.twoWayDhOnlyGamesLeft = Math.max(0, (player.twoWayDhOnlyGamesLeft || 0) - 1);
        const prevInjLeft = player.injuryGamesLeft;
        const prevInjSev = player.injurySeverity;
        const prevPendRehab = player.pendingRehabGames;
        const prevPendTier = player.pendingRehabTier;
        const prevLastId = player.lastInjuryId;
        const prevLastName = player.lastInjuryName;
        const dhInjMsg = checkInjury(0.25, { overworkBoost: false });
        if (dhInjMsg) {
          injuryLogArr.push(dhInjMsg);
          if ((player.injuryGamesLeft || 0) < prevInjLeft) {
            player.injuryGamesLeft = prevInjLeft;
            player.injurySeverity = prevInjSev;
            player.pendingRehabGames = prevPendRehab;
            player.pendingRehabTier = prevPendTier;
            player.lastInjuryId = prevLastId;
            player.lastInjuryName = prevLastName;
          }
        }
      } else if (player.leagueMode === "NPB" && !player.isIkusei && player._npbIsFirstTeam && !(player._nageMasshoLockGames > 0) && (player._seasonInjuryRehabRegDays || 0) < 60) {
        // NPB 故障者特例措置（負傷発生時点で1軍登録中だった場合は最大60日・シーズン上限145日以内でFA日数を救済加算）
        player._seasonInjuryRehabRegDays = (player._seasonInjuryRehabRegDays || 0) + 1;
        addFirstTeamRegDay(1);
      }
      if ((player._nageMasshoLockGames || 0) > 0) {
        player._nageMasshoLockGames--;
      }
      if (player.injuryGamesLeft === 0) {
        const prevInjSev = player.injurySeverity || "";
        const prevInjDays = player.seasonInjuryGames || 0;
        player.injurySeverity = "";
        player.mlbIlStatus = null;
        player.conditionIdx = 4;
        const tjMsg = applyTJRehabBonusIfReady();
        if (tjMsg) injuryLogArr.push(tjMsg);
        if ((player.pendingRehabGames || 0) > 0) {
          player._pendingAftereffectCheck = { sev: prevInjSev, days: prevInjDays };
          const rStartMsg = startRehabAssignment(player.pendingRehabTier || (player.pendingRehabGames >= 20 ? "MAJOR" : "MODERATE"));
          if ((player._twoWayDhOnlyRehabCut || 0) > 0 && (player.rehabGamesLeft || 0) > 1) {
            player.rehabGamesLeft = Math.max(1, player.rehabGamesLeft - player._twoWayDhOnlyRehabCut);
            player._twoWayDhOnlyRehabCut = 0;
          }
          if (rStartMsg) injuryLogArr.push(rStartMsg);
          if (isTwoWayDhEligibleNow && !player._twoWayDhOnlyDeclined && (player.rehabGamesLeft || 0) > 0 && isTwoWayElbowShoulderInjury(player)) {
            player.twoWayDhOnlyGamesLeft = Math.max(player.twoWayDhOnlyGamesLeft || 0, player.rehabGamesLeft);
            if (!player._twoWayDhOnlyNotified) {
              player._twoWayDhOnlyNotified = true;
              injuryLogArr.push("🩹 投手リハビリ中だが、打者（DH）限定で1軍先行復帰！");
              if (typeof recordSeasonHighlight === "function") {
                recordSeasonHighlight("🩹 投手リハビリ中だが、打者（DH）限定で1軍先行復帰！", { priority: "S", type: "promotion" });
              }
            }
          }
        } else {
          player.twoWayDhOnlyGamesLeft = 0;
          player._twoWayDhOnlyTriggerAt = 0;
          player._twoWayDhOnlyNotified = false;
          player._twoWayDhOnlyDeclined = false;
          player._twoWayDhOnlyRehabCut = 0;
          if (typeof recordSeasonHighlight === "function" && !tjMsg) {
            recordSeasonHighlight(
              prevInjSev === "SEVERE" ? "大ケガからの治療を終え実戦復帰" : "ケガが癒え実戦復帰",
              { priority: prevInjSev === "SEVERE" ? "S" : "A", type: "promotion" }
            );
          }
          if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("light_moderate_injury") && typeof pushGameToast === "function") {
            pushGameToast("💚 故障から復帰", prevInjSev === "SEVERE" ? "長期離脱から実戦復帰しました！" : "ケガが回復し実戦復帰しました。");
          }
          const aeMsg = tryTriggerInjuryAftereffectSlump(prevInjSev, prevInjDays);
          if (aeMsg) injuryLogArr.push(aeMsg);
        }
      }
      const injDeclineRes = checkGrowth(false, { declineOnly: true });
      monthDown += injDeclineRes.downCount;
      continue;
    }
    const isRehabDay = (player.rehabGamesLeft || 0) > 0;
    updateCondition();

    let isFarmDay = false;
    let injParticipationWeight = 1.0;
    let pitchedWithOverworkBoost = false;
    if (isP) {
      const isTwoWayDhOnlyMode = typeof isTwoWayActive === "function"
        && isTwoWayActive(player)
        && typeof hasLeagueDhRule === "function"
        && hasLeagueDhRule(player)
        && (player.twoWayDhOnlyGamesLeft || 0) > 0;
      if (isTwoWayDhOnlyMode) {
        player._rpConsecutiveGames = 0;
        addFirstTeamRegDay();
        if (!player.batCurrent1) player.batCurrent1 = createStatObject(false);
        processTwoWayBatterGame(player.batCurrent1, false, { useDh: true, isPitchDay: false, mode: "DH_ONLY" });
        player.twoWayDhOnlyGamesLeft = Math.max(0, (player.twoWayDhOnlyGamesLeft || 0) - 1);
        injParticipationWeight = 0.35;
      } else {
      const pApp = determinePitcherAppearance();
      const twoWayCanBatToday = typeof isTwoWayActive === "function"
        && isTwoWayActive(player)
        && (player.injuryGamesLeft || 0) <= 0
        && (player.rehabGamesLeft || 0) <= 0;
      if (twoWayCanBatToday) {
        if (!player.batCurrent1) player.batCurrent1 = createStatObject(false);
        if (!player.batCurrent2) player.batCurrent2 = createStatObject(false);
      }
      if (pApp === "PITCH_1") {
        player._rpConsecutiveGames = (player._rpLastPitchTeamG === (player.current1.teamG - 1))
          ? ((player._rpConsecutiveGames || 0) + 1)
          : 1;
        player._rpLastPitchTeamG = player.current1.teamG;
        addFirstTeamRegDay();
        startCount++;
        const gsBeforePitch = player.current1.gs || 0;
        const ipOutsBeforePitch = player.current1.ipOuts || 0;
        const erBeforePitch = player.current1.er || 0;
        const recStatToday = player.stats?.recovery ?? 40;
        const perfBoostToday = typeof getPitcherPerformanceUsageBoost === "function" ? getPitcherPerformanceUsageBoost(player) : 0;
        if (recStatToday < 45 && perfBoostToday >= 0.55) {
          pitchedWithOverworkBoost = true;
          overworkBoostAppsThisMonth++;
        }
        processPitcherGame(player.current1, player.pitcherRole || "SP", false);
        const didStartGame = (player.current1.gs || 0) > gsBeforePitch;
        const spIpOutsToday = (player.current1.ipOuts || 0) - ipOutsBeforePitch;
        const spErToday = (player.current1.er || 0) - erBeforePitch;
        if (didStartGame) {
          player._lastSpStartGameIdx = player.current1.teamG || 1;
        }
        if (didStartGame && player.leagueMode === "NPB" && (player.pitcherRole || "SP") === "SP" && !player.isIkusei && !(player._nageMasshoLockGames > 0)) {
          const pEvalScore = typeof player._lastPitcherEvalScore === "number" ? player._lastPitcherEvalScore : 60;
          const recStat = player.stats?.recovery ?? 40;
          const effRecNm = Math.min(95, recStat + Math.round(perfBoostToday * 24));
          const isUnderAce = pEvalScore < 66 || effRecNm < 52 || ((player.proYear || 1) <= 3 && (player.managerTrust || 50) < 72);
          if (isUnderAce) {
            let nmProb = effRecNm < 46 ? 0.52 : ((player.proYear || 1) <= 3 ? 0.45 : 0.38);
            if (perfBoostToday >= 0.85) nmProb *= 0.12;
            else if (perfBoostToday >= 0.55) nmProb *= 0.28;
            else if (perfBoostToday > 0) nmProb *= (1 - perfBoostToday * 0.50);
            // 好投直後（6回自責1以下／5回以上無失点）および同一年の連続抹消時は投げ抹消を抑制
            if ((spIpOutsToday >= 18 && spErToday <= 1) || (spIpOutsToday >= 15 && spErToday === 0)) {
              nmProb *= 0.35;
            }
            if ((player.nageMasshoCountThisYear || 0) >= 2) {
              nmProb *= 0.72;
            }
            if (Math.random() < nmProb) {
              player._nageMasshoLockGames = 7;
              player.nageMasshoCountThisYear = (player.nageMasshoCountThisYear || 0) + 1;
              if (!player._nageMasshoLoggedThisYear) {
                player._nageMasshoLoggedThisYear = true;
                nageMasshoNoticeThisMonth = true;
              }
            }
          }
        }
        injParticipationWeight = 1.0;
        if (twoWayCanBatToday && didStartGame) {
          const dhRuleToday = hasLeagueDhRule(player);
          if (dhRuleToday) {
            const recTw = player.stats?.recovery ?? 50;
            const condPenTw = (player.conditionIdx || 2) >= 4 ? 0.14 : ((player.conditionIdx || 2) === 3 ? 0.05 : 0);
            const recAdjTw = Math.max(-0.15, Math.min(0.08, (recTw - 55) * 0.004));
            const mBatP1 = typeof getTwoWayBatSeasonMetrics === "function"
              ? getTwoWayBatSeasonMetrics(player, player.batCurrent1)
              : { pa: 0, ops: 0, batOvr: 50 };
            const lgOpsP1 = (typeof WAR_LEAGUE_CONFIG !== "undefined" && WAR_LEAGUE_CONFIG[player.leagueMode]?.lgOps) || 0.700;
            let batPerfAdjP1 = 0;
            if (mBatP1.pa >= 40) {
              const diffP1 = mBatP1.ops - lgOpsP1;
              if (diffP1 >= 0.080) batPerfAdjP1 = 0.10;
              else if (diffP1 <= -0.160) batPerfAdjP1 = -0.38;
              else if (diffP1 <= -0.080) batPerfAdjP1 = -0.18;
            }
            const pitchDayDhProb = Math.max(0.25, Math.min(0.94, 0.80 + recAdjTw - condPenTw + batPerfAdjP1));
            if (Math.random() < pitchDayDhProb) {
              processTwoWayBatterGame(player.batCurrent1, false, { useDh: true, isPitchDay: true, mode: "PITCH_1" });
            }
          } else {
            processTwoWayBatterGame(player.batCurrent1, false, { useDh: false, isPitchDay: true, mode: "PITCH_1" });
          }
        }
      } else if (pApp === "PITCH_2") {
        player._rpConsecutiveGames = 0;
        dnpCount++;
        isFarmDay = true;
        const mSchedOkP = player.leagueMode !== "MLB" || Math.random() < getMlbMinorScheduleRate(getMlbMinorLevel(player));
        if (mSchedOkP) {
          const snap2P = player.leagueMode === "MLB" ? { ...player.current2 } : null;
          processPitcherGame(player.current2, player.pitcherRole || "SP", true);
          if (snap2P) addMinorLevelStatDelta(snap2P, player.current2);
        }
        if (!(player.leagueMode === "NPB" && player.farmStep === "SAN_GUN")) {
          player.managerTrust = Math.max(10, player.managerTrust - 0.05);
        }
        injParticipationWeight = mSchedOkP ? 1.0 : 0.1;
      } else if (pApp === "REST_1") {
        player._rpConsecutiveGames = 0;
        const isNageMasshoLockedToday = (player._nageMasshoLockGames || 0) > 0;
        if (isNageMasshoLockedToday) {
          player._nageMasshoLockGames--;
        } else {
          addFirstTeamRegDay();
        }
        injParticipationWeight = 0.1;
        if (twoWayCanBatToday && !isNageMasshoLockedToday) {
          const useDhToday = hasLeagueDhRule(player);
          const daysSinceSpStart = (player.current1.teamG || 0) - (player._lastSpStartGameIdx ?? -99);
          const isDayAfterSpStart = daysSinceSpStart === 1;
          const recTw = player.stats?.recovery ?? 50;
          const condPenTw = (player.conditionIdx || 2) >= 4 ? 0.08 : 0;
          const mBat = typeof getTwoWayBatSeasonMetrics === "function"
            ? getTwoWayBatSeasonMetrics(player, player.batCurrent1)
            : { pa: 0, ops: 0, batOvr: typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(player) : 50 };
          let rest1BatPlayProb;
          if (mBat.batOvr >= 74) rest1BatPlayProb = 0.88;
          else if (mBat.batOvr >= 64) rest1BatPlayProb = 0.74;
          else if (mBat.batOvr >= 54) rest1BatPlayProb = 0.52;
          else rest1BatPlayProb = 0.30;

          if (mBat.pa >= 40) {
            const lgOpsR1 = (typeof WAR_LEAGUE_CONFIG !== "undefined" && WAR_LEAGUE_CONFIG[player.leagueMode]?.lgOps) || 0.700;
            const opsDiffR1 = mBat.ops - lgOpsR1;
            const sampleW = mBat.pa >= 80 ? 1.0 : 0.65;
            if (opsDiffR1 >= 0.130) {
              rest1BatPlayProb = Math.max(rest1BatPlayProb + 0.16 * sampleW, 0.90);
            } else if (opsDiffR1 >= 0.050) {
              rest1BatPlayProb = Math.max(rest1BatPlayProb + 0.08 * sampleW, 0.80);
            } else if (opsDiffR1 <= -0.200) {
              rest1BatPlayProb = Math.min(rest1BatPlayProb * (1 - 0.72 * sampleW), 0.22);
            } else if (opsDiffR1 <= -0.140) {
              rest1BatPlayProb *= (1 - 0.55 * sampleW);
            } else if (opsDiffR1 <= -0.070) {
              rest1BatPlayProb *= (1 - 0.28 * sampleW);
            }
          }
          if (!useDhToday) {
            rest1BatPlayProb *= 0.84;
          }
          const recDelta = Math.max(-0.04, Math.min(0.04, (recTw - 55) * 0.002));
          let batAppearProb = isDayAfterSpStart
            ? (rest1BatPlayProb * 0.62 + recDelta - condPenTw)
            : (rest1BatPlayProb + recDelta - condPenTw);
          batAppearProb = Math.max(0.10, Math.min(0.95, batAppearProb));
          if (Math.random() < batAppearProb) {
            processTwoWayBatterGame(player.batCurrent1, false, { useDh: useDhToday, isPitchDay: false, mode: "REST_1" });
            injParticipationWeight = useDhToday ? 0.55 : 0.85;
          }
        }
      } else {
        player._rpConsecutiveGames = 0;
        isFarmDay = true;
        if (!(player.leagueMode === "NPB" && player.farmStep === "SAN_GUN")) {
          player.managerTrust = Math.max(10, player.managerTrust - 0.03);
        }
        injParticipationWeight = 0.1;
        if (twoWayCanBatToday && Math.random() < 0.70) {
          processTwoWayBatterGame(player.batCurrent2, true, { useDh: hasLeagueDhRule(player), isPitchDay: false, mode: "FARM" });
        }
      }
      }
    } else {
      const app = determineAppearance();
      if (app === "START" || app === "START_DH") {
        addFirstTeamRegDay();
        startCount++; player.current1.g++;
        injParticipationWeight = 1.0;

        // 仮想打順に応じた1試合の打席数決定（1・2番は年間620〜640打席、下位打線は460〜490打席）
        const lineup = typeof getBatterLineupContext === "function"
          ? getBatterLineupContext()
          : { spot: 4, fivePaProb: 0.28, threePaProb: 0.08, rispProb: 0.28 };

        const paRoll = Math.random();
        const sixP = lineup.sixPaProb || 0;
        const fiveP = lineup.fivePaProb || 0;
        const threeP = lineup.threePaProb || 0;
        let atBatsToday = 4;
        if (paRoll < sixP) {
          atBatsToday = 6;
        } else if (paRoll < sixP + fiveP) {
          atBatsToday = 5;
        } else if (paRoll < sixP + fiveP + threeP || (player.managerTrust < 30 && Math.random() < 0.25)) {
          atBatsToday = 3;
        }

        for (let i = 0; i < atBatsToday; i++) processAtBat(player.current1);
        if (app === "START_DH") {
          player.current1.dhG = (Number.isFinite(Number(player.current1.dhG)) ? Number(player.current1.dhG) : 0) + 1;
        } else {
          const defPos = pickBatterDefensePosForGame(player, "START");
          if (typeof recordBatterPosGame === "function") recordBatterPosGame(player.current1, defPos);
          if (defPos !== "DH") simulateDefense(1.0, player.current1, defPos);
        }
      } else if (app === "PINCH_RUN") {
        injParticipationWeight = 0.5;
        addFirstTeamRegDay();
        subCount++; player.current1.g++;
        // 代走出場：出塁状態から盗塁チャレンジ（打席なしでも走力で盗塁を稼げる）
        const spd = player.stats.speed || 50;
        let attemptProb = Math.min(0.35, Math.max(0.12, 0.11 + Math.max(0, spd - 60) * 0.006));
        if (player.posKey === "C") attemptProb *= 0.4;
        if (Math.random() < attemptProb) {
          const successRate = Math.min(0.88, Math.max(0.55, 0.58 + (spd - 60) * 0.008));
          if (Math.random() < successRate) {
            player.current1.sb++;
            player.managerTrust = Math.min(100, player.managerTrust + 0.25);
            player.fanSupport = Math.min(100, player.fanSupport + 0.25);
          } else {
            player.current1.batterCs = (player.current1.batterCs || 0) + 1;
            player.managerTrust = Math.max(0, player.managerTrust - 0.10);
          }
        }
        // 約30%で打順が回り1打席立つ、約55%でそのまま終盤守備に就く（それ以外は代走のみ）
        if (Math.random() < 0.30) processAtBat(player.current1);
        const canEnterDefPr = normalizeDefensePosKey(player.posKey, player.posName) !== "DH" || (typeof getSubPositions === "function" && getSubPositions(player).length > 0);
        if (canEnterDefPr && Math.random() < 0.55) {
          const defPosPr = pickBatterDefensePosForGame(player, "PINCH_RUN");
          if (defPosPr !== "DH") {
            if (typeof recordBatterPosGame === "function") recordBatterPosGame(player.current1, defPosPr);
            simulateDefense(0.50, player.current1, defPosPr);
          } else if (typeof recordBatterPosGame === "function") {
            recordBatterPosGame(player.current1, "PH");
          }
        } else if (typeof recordBatterPosGame === "function") {
          recordBatterPosGame(player.current1, "PH");
        }
      } else if (app === "DEFENSE_SUB") {
        injParticipationWeight = 0.5;
        addFirstTeamRegDay();
        subCount++; player.current1.g++;
        // 守備固め出場：打席は22%程度、終盤守備イニング（40%相当）を担当
        if (Math.random() < 0.22) processAtBat(player.current1);
        const defPosSub = pickBatterDefensePosForGame(player, "DEFENSE_SUB");
        if (defPosSub !== "DH") {
          if (typeof recordBatterPosGame === "function") recordBatterPosGame(player.current1, defPosSub);
          const defRes = simulateDefense(0.40, player.current1, defPosSub);
          if (defRes && !defRes.isError) {
            player.managerTrust = Math.min(100, player.managerTrust + 0.04);
          }
        } else if (typeof recordBatterPosGame === "function") {
          recordBatterPosGame(player.current1, "PH");
        }
      } else if (app === "SUB") {
        injParticipationWeight = 0.5;
        addFirstTeamRegDay();
        subCount++; player.current1.g++; 
        processAtBat(player.current1); 
        const canEnterDefSub = normalizeDefensePosKey(player.posKey, player.posName) !== "DH" || (typeof getSubPositions === "function" && getSubPositions(player).length > 0);
        if (canEnterDefSub && Math.random() < 0.35) {
          const defPosPh = pickBatterDefensePosForGame(player, "SUB");
          if (defPosPh !== "DH") {
            if (typeof recordBatterPosGame === "function") recordBatterPosGame(player.current1, defPosPh);
            simulateDefense(0.70, player.current1, defPosPh);
          } else if (typeof recordBatterPosGame === "function") {
            recordBatterPosGame(player.current1, "PH");
          }
        } else if (typeof recordBatterPosGame === "function") {
          recordBatterPosGame(player.current1, "PH");
        }
      } else if (app === "BENCH_1") {
        injParticipationWeight = 0.1;
        // 1軍ベンチ待機（出場なしだが1軍登録日数は加算）
        addFirstTeamRegDay();
      } else {
        dnpCount++;
        isFarmDay = true;
        const mSchedOkB = player.leagueMode !== "MLB" || Math.random() < getMlbMinorScheduleRate(getMlbMinorLevel(player));
        const farmApp = mSchedOkB ? determineFarmBatterUsage() : { type: "FARM_OFF", atBats: 0 };
        if (farmApp.atBats > 0) {
          injParticipationWeight = farmApp.type === "FARM_START" ? 1.0 : 0.5;
          const snap2B = player.leagueMode === "MLB" ? { ...player.current2 } : null;
          player.current2.g++;
          for (let i = 0; i < farmApp.atBats; i++) processAtBat(player.current2, true);
          if (normalizeDefensePosKey(player.posKey, player.posName) !== "DH") {
            const farmDefRatio = farmApp.type === "FARM_START" ? 1.0 : 0.35;
            const farmDefPos = pickBatterDefensePosForGame(player, "FARM");
            if (typeof recordBatterPosGame === "function") recordBatterPosGame(player.current2, farmDefPos);
            simulateDefense(farmDefRatio, player.current2, farmDefPos);
          } else if (typeof recordBatterPosGame === "function") {
            recordBatterPosGame(player.current2, farmApp.type === "FARM_START" ? "DH" : "PH");
          }
          if (snap2B) addMinorLevelStatDelta(snap2B, player.current2);
        } else {
          injParticipationWeight = 0.1;
        }
        if (!(player.leagueMode === "NPB" && player.farmStep === "SAN_GUN")) {
          player.managerTrust = Math.max(10, player.managerTrust - 0.05);
        }
      }
    }
    const injMsg = checkInjury(isRehabDay ? injParticipationWeight * 0.4 : injParticipationWeight, { overworkBoost: pitchedWithOverworkBoost });
    if (injMsg) injuryLogArr.push(injMsg);
    if (isRehabDay && player.injuryGamesLeft === 0) {
      const rehabDoneMsg = stepRehabAssignmentDay();
      if (rehabDoneMsg) injuryLogArr.push(rehabDoneMsg);
      if ((player.rehabGamesLeft || 0) === 0) {
        if ((player.twoWayDhOnlyGamesLeft || 0) > 0) {
          player.twoWayDhOnlyGamesLeft = 0;
          player._twoWayDhOnlyNotified = false;
        }
        player._twoWayDhOnlyDeclined = false;
        player._twoWayDhOnlyRehabCut = 0;
        if (player._pendingAftereffectCheck) {
          const aeInfo = player._pendingAftereffectCheck;
          delete player._pendingAftereffectCheck;
          const aeRehabMsg = tryTriggerInjuryAftereffectSlump(aeInfo.sev, aeInfo.days);
          if (aeRehabMsg) injuryLogArr.push(aeRehabMsg);
        }
      }
    }
    const res = checkGrowth(isFarmDay);
    monthUp += res.upCount; monthDown += res.downCount;
    if (isNpbFamilyForPromo && !player._first1stTeamHighlightRecorded && (player._npbIsFirstTeam || (player.current1.g || 0) > (before1.g || 0))) {
      player._first1stTeamHighlightRecorded = true;
      first1stTeamReachedInLoop = true;
    }
  }

  const currentMonth = 4 + Math.min(5, Math.floor((player.current1.teamG - 1) / Math.max(1, chunkMax)));
  if (first1stTeamReachedInLoop) {
    await handleSeasonNotificationByPolicy(
      "career_milestone_major",
      { title: "🌟 【念願の初1軍昇格！】", text: "ファームでのアピールが実を結び、ついに念願の初1軍昇格を果たしました！", btn: "1軍の舞台で輝く！" },
      skipEvent,
      { month: currentMonth, text: "念願のプロ初1軍昇格を果たす", priority: "S", type: "promotion" }
    );
  } else if (isNpbFamilyForPromo && monthStartFirst1stDone && !isOpeningMonth && monthStart1stTeam !== Boolean(player._npbIsFirstTeam)) {
    const promotedNow = Boolean(player._npbIsFirstTeam);
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight(
        promotedNow ? "1軍昇格を果たす" : "2軍へ登録抹消・再調整",
        { month: currentMonth, priority: "A", type: promotedNow ? "promotion" : "negative" }
      );
    }
    if ((player.injuryGamesLeft || 0) < 30 && typeof shouldToastInFastForward === "function" && shouldToastInFastForward("routine_roster_move") && typeof pushGameToast === "function") {
      pushGameToast(
        promotedNow ? "⬆️ 1軍昇格" : "⬇️ 2軍降格",
        promotedNow ? "1軍へ昇格し出場機会を掴みました。" : "2軍へ登録抹消・再調整となりました。"
      );
    }
  }
  if (firstMlbReachedInLoop) {
    await handleSeasonNotificationByPolicy(
      "career_milestone_major",
      { title: "🗽 【念願の初MLB昇格！】", text: "サービスタイム操作期間を終え、ついに初のメジャー26人枠へ昇格しました！", btn: "メジャーの舞台へ！" },
      skipEvent,
      { month: currentMonth, text: "念願の初MLB昇格を果たす", priority: "S", type: "promotion" }
    );
  }
  let won1stMonthlyMvpThisMonth = false;
  let monthLog = `<div style="background: #edf2f7; color: #333; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #dd6b20;">`;
  monthLog += `<b style="color: #dd6b20;">■ 1ヶ月経過 (${gamesToPlay}試合消化 / チーム ${player.current1.teamG}試合目)</b><br>`;
  if (springIkuseiLog) monthLog = springIkuseiLog + monthLog;
  if (preseasonReportLogHtml) monthLog = preseasonReportLogHtml + monthLog;
  if (wbcSpringLog) monthLog = wbcSpringLog + monthLog;
  if (openingPitcherLog) monthLog += openingPitcherLog;
  if (isP && Array.isArray(player.pendingPitcherHighlights) && player.pendingPitcherHighlights.length > 0) {
    const highlightsCopy = [...player.pendingPitcherHighlights];
    highlightsCopy.forEach(msg => { monthLog += `${msg}<br>`; });
    player.pendingPitcherHighlights = [];
    for (const msg of highlightsCopy) {
      const plainMsg = msg.replace(/<[^>]*>/g, "");
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(plainMsg.includes("完全試合") ? "完全試合（パーフェクトゲーム）達成！" : "ノーヒットノーラン達成！", { month: currentMonth, priority: "S", type: "record" });
      }
      await handleSeasonNotificationByPolicy(
        "career_milestone_major",
        { title: "🏆 歴史的快挙達成！", text: plainMsg, btn: "最高だ！" },
        skipEvent
      );
    }
  }

  if (!player.currentMonthlyStats) player.currentMonthlyStats = [];
  const prevMonthEntry = player.currentMonthlyStats.length > 0
    ? player.currentMonthlyStats[player.currentMonthlyStats.length - 1]
    : null;
  const nextMonthNo = prevMonthEntry
    ? ((typeof prevMonthEntry.monthNo === "number" ? prevMonthEntry.monthNo : player.currentMonthlyStats.length) + 1)
    : 1;
  const monthlyLeagueMode = player.leagueMode || "NPB";
  const monthlyTeamName = typeof getTeamInfo === "function" ? (getTeamInfo(player.teamKey)?.name || "") : "";

  if (isP) {
    const mG = player.current1.g - before1.g;
    const mW = player.current1.w - before1.w;
    const mL = player.current1.l - before1.l;
    const mHLD = player.current1.hld - before1.hld;
    const mSV = player.current1.sv - before1.sv;
    const mIP = player.current1.ipOuts - before1.ipOuts;
    const mSO = player.current1.so - before1.so;
    const mER = player.current1.er - before1.er;
    const mERA = mIP > 0 ? ((mER * 27) / mIP).toFixed(2) : "-.--";

    const mG2 = (player.current2.g || 0) - (before2.g || 0);
    const mW2 = (player.current2.w || 0) - (before2.w || 0);
    const mL2 = (player.current2.l || 0) - (before2.l || 0);
    const mHLD2 = (player.current2.hld || 0) - (before2.hld || 0);
    const mSV2 = (player.current2.sv || 0) - (before2.sv || 0);
    const mIP2 = (player.current2.ipOuts || 0) - (before2.ipOuts || 0);
    const mER2 = (player.current2.er || 0) - (before2.er || 0);
    const mSO2 = (player.current2.so || 0) - (before2.so || 0);
    const mERA2 = mIP2 > 0 ? ((mER2 * 27) / mIP2).toFixed(2) : "-.--";

    player.currentMonthlyStats.push({
      monthNo: nextMonthNo,
      leagueMode: monthlyLeagueMode,
      teamName: monthlyTeamName,
      g: mG, w: mW, l: mL, hld: mHLD, sv: mSV, ipOuts: mIP, so: mSO, er: mER, era: mERA,
      farm: { g: mG2, w: mW2, l: mL2, hld: mHLD2, sv: mSV2, ipOuts: mIP2, so: mSO2, er: mER2, era: mERA2 }
    });

    if (mG > 0) {
      monthLog += `【月間成績】 ${mG}登板 ${mW}勝${mL}敗 ${mHLD}H ${mSV}S / ${formatInnings(mIP)}回 ${mSO}奪三振 (月間防御率 ${mERA})<br>`;
      if (nageMasshoNoticeThisMonth) {
        monthLog += `<span style="color: #475569; font-size: 12.5px;">📋 【投げ抹消運用】先発翌日に一時登録抹消→10日後再登録のローテ運用（FA登録日数の進行がやや鈍化）</span><br>`;
      }
      const overworkThreshold = (player.pitcherRole || "SP") === "SP" ? 3 : 6;
      if (overworkBoostAppsThisMonth >= overworkThreshold) {
        if (typeof conditionData !== "undefined" && player.conditionIdx < conditionData.length - 1 && Math.random() < 0.15) {
          player.conditionIdx++;
        }
        if (!player._overworkFlavorLoggedThisYear && Math.random() < 0.35) {
          player._overworkFlavorLoggedThisYear = true;
          monthLog += `<span style="color: #475569; font-size: 12.5px;">🔥 回復面に不安を抱えながらも圧巻の投球で首脳陣の信頼を掴み、マウンドに上がり続けている。</span><br>`;
        }
      }
      const eraNum = mIP > 0 ? (mER * 27) / mIP : 9.99;
      const isRelieverMonth = (player.pitcherRole || "SP") !== "SP";
      const isPitcherMonthGreat = isRelieverMonth
        ? (mIP >= 24 && eraNum <= 1.50 && (mSV >= 7 || mHLD >= 7))
        : (mIP >= 54 && eraNum <= 2.10 && (eraNum <= 1.50 || mW >= 3));
      if (isPitcherMonthGreat) {
        const isOutstandingMonth = (eraNum <= 1.20 && mW >= 4) || (eraNum <= 1.00 && (mSV >= 9 || mHLD >= 9));
        const winMonthlyMvp = player.leagueMode === "NPB" && Math.random() < (isOutstandingMonth ? 0.42 : 0.22);
        if (winMonthlyMvp) {
          won1stMonthlyMvpThisMonth = true;
          player.seasonMonthlyMvpCount = (player.seasonMonthlyMvpCount || 0) + 1;
          player.monthlyMvpCareerCount = (player.monthlyMvpCareerCount || 0) + 1;
          monthLog += `<span style="color: #b45309; font-weight: bold;">🏆【月間MVP受賞】圧巻の投球が評価され「月間MVP」に選出されました！（通算${player.monthlyMvpCareerCount}度目）</span><br>`;
          player.fanSupport = Math.min(100, player.fanSupport + 18);
          player.managerTrust = Math.min(100, player.managerTrust + 16);
          if (typeof recordSeasonHighlight === "function") {
            recordSeasonHighlight(`${currentMonth}月度 月間MVPを受賞`, { month: currentMonth, priority: "A", type: "record" });
          }
          if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("monthly_mvp") && typeof pushGameToast === "function") {
            pushGameToast(`🏆 ${currentMonth}月度 月間MVP受賞！`, `${mG}登板 ${mW}勝${mL}敗 防御率${mERA}の快投で選出！`);
          }
        } else {
          monthLog += `<span style="color: #d69e2e; font-weight: bold;">🏆【大活躍】圧巻の投球で「月間MVP」級の快投！ファン支持率と監督信頼度が急上昇！</span><br>`;
          player.fanSupport = Math.min(100, player.fanSupport + 15);
          player.managerTrust = Math.min(100, player.managerTrust + 15);
        }
        if (Math.random() < 0.50) player.conditionIdx = Math.max(0, player.conditionIdx - 1);
      } else if (mIP >= 15 && eraNum >= 5.50) {
        const importDrop = (player.leagueMode !== "MLB" && (typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : (player.nationality === "USA" && !player.hasNpbDomesticForeignExempt))) ? 8 : 0;
        monthLog += `<span style="color: #3182ce; font-weight: bold;">🌧️【不調】痛打を浴びる登板が続き、首脳陣・ファンの信頼が揺らいでいます…。</span><br>`;
        player.managerTrust = Math.max(0, player.managerTrust - (10 + importDrop));
        player.fanSupport = Math.max(0, player.fanSupport - 5);
        player.conditionIdx = Math.min(conditionData.length - 1, player.conditionIdx + 1);
        if (player._npbIsFirstTeam && (player._npbRosterLockGames || 0) > 1) {
          player._npbRosterLockGames = 1;
        }
      }
    } else {
      const era2Num = mIP2 > 0 ? (mER2 * 27) / mIP2 : 9.99;
      const farmTag = player.leagueMode === "MLB" ? `マイナー(${getMlbMinorLevel(player)})` : "2軍";
      if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
        const sgLblP = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(player) : { full: "3軍・体づくり強化指定" };
        monthLog += `<span style="color: #15803d; font-weight: bold;">🌱 【${sgLblP.full}】2軍公式戦出場なし（基礎トレーニングと体づくりに専念しました）。</span><br>`;
      } else {
        monthLog += `【${farmTag}月間成績】 ${mG2}登板 ${mW2}勝${mL2}敗 ${mHLD2}H ${mSV2}S / ${formatInnings(mIP2)}回 ${mSO2}奪三振 (月間防御率 ${mERA2})<br>`;
      }
      if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
      } else if (mIP2 >= 21 && era2Num <= 2.20) {
        monthLog += `<span style="color: #2f855a; font-weight: bold;">🔥 ファームで快投！1軍昇格が目前です！</span><br>`;
        player.managerTrust = Math.min(100, player.managerTrust + 3);
      } else {
        player.managerTrust = Math.max(0, player.managerTrust - 3);
        player.fanSupport = Math.max(0, player.fanSupport - 2);
      }
    }
  } else {
    const mG = player.current1.g - before1.g;
    const mAB = player.current1.ab - before1.ab;
    const mH = player.current1.h - before1.h;
    const mHR = player.current1.hr - before1.hr;
    const mRBI = player.current1.rbi - before1.rbi;
    const mSB = player.current1.sb - before1.sb;
    const mBB = (player.current1.bb || 0) - (before1.bb || 0);
    const mHBP = (player.current1.hbp || 0) - (before1.hbp || 0);
    const mSF = (player.current1.sf || 0) - (before1.sf || 0);
    const mTB = (player.current1.tb || 0) - (before1.tb || 0);
    const mAVG = mAB > 0 ? (mH / mAB).toFixed(3).replace(/^0/, '') : ".000";
    const mDenom = mAB + mBB + mHBP + mSF;
    const mOPS = (mDenom > 0 ? (mH + mBB + mHBP) / mDenom : 0) + (mAB > 0 ? (mTB / mAB) : 0);
    const monthOpsProtect = player.leagueMode === "MLB" ? 0.760 : 0.720;

    const mG2 = (player.current2.g || 0) - (before2.g || 0);
    const mAB2 = (player.current2.ab || 0) - (before2.ab || 0);
    const mH2 = (player.current2.h || 0) - (before2.h || 0);
    const mHR2 = (player.current2.hr || 0) - (before2.hr || 0);
    const mRBI2 = (player.current2.rbi || 0) - (before2.rbi || 0);
    const mSB2 = (player.current2.sb || 0) - (before2.sb || 0);
    const mAVG2 = mAB2 > 0 ? (mH2 / mAB2) : 0;
    const mAVG2Str = mAB2 > 0 ? mAVG2.toFixed(3).replace(/^0/, '') : ".000";

    player.currentMonthlyStats.push({
      monthNo: nextMonthNo,
      leagueMode: monthlyLeagueMode,
      teamName: monthlyTeamName,
      g: mG, ab: mAB, h: mH, hr: mHR, rbi: mRBI, sb: mSB, avg: mAVG,
      farm: { g: mG2, ab: mAB2, h: mH2, hr: mHR2, rbi: mRBI2, sb: mSB2, avg: mAVG2Str }
    });

    if (startCount + subCount > 0) {
      monthLog += `【月間成績】 ${mG}試合 ${mAB}打数 ${mH}安打 ${mHR}本塁打 ${mRBI}打点 ${mSB}盗塁 (月間打率 ${mAVG})<br>`;
      if (mAB >= 30) {
        const mAvgNum = mH / mAB;
        const isGreatBatMonth = mAvgNum >= 0.350 || ((mHR >= 6 || mRBI >= 18) && (mAvgNum >= 0.215 || mOPS >= 0.740));
        if (isGreatBatMonth) {
          const isOutstandingBatMonth = mAvgNum >= 0.400 || ((mHR >= 9 || mRBI >= 24) && (mAvgNum >= 0.225 || mOPS >= 0.780));
          const winMonthlyMvp = player.leagueMode === "NPB" && mAB >= 45 && Math.random() < (isOutstandingBatMonth ? 0.42 : 0.20);
          if (winMonthlyMvp) {
            won1stMonthlyMvpThisMonth = true;
            player.seasonMonthlyMvpCount = (player.seasonMonthlyMvpCount || 0) + 1;
            player.monthlyMvpCareerCount = (player.monthlyMvpCareerCount || 0) + 1;
            monthLog += `<span style="color: #b45309; font-weight: bold;">🏆【月間MVP受賞】リーグを席巻する猛打で「月間MVP」に選出されました！（通算${player.monthlyMvpCareerCount}度目）</span><br>`;
            player.fanSupport = Math.min(100, player.fanSupport + 18);
            player.managerTrust = Math.min(100, player.managerTrust + 16);
            if (typeof recordSeasonHighlight === "function") {
              recordSeasonHighlight(`${currentMonth}月度 月間MVPを受賞`, { month: currentMonth, priority: "A", type: "record" });
            }
            if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("monthly_mvp") && typeof pushGameToast === "function") {
              pushGameToast(`🏆 ${currentMonth}月度 月間MVP受賞！`, `打率${mAVG} ${mHR}本塁打 ${mRBI}打点の猛打で選出！`);
            }
          } else {
            monthLog += `<span style="color: #d69e2e; font-weight: bold;">🏆【大活躍】「月間MVP」級の猛打を爆発！ファン支持率と監督信頼度が急上昇！</span><br>`;
            player.fanSupport = Math.min(100, player.fanSupport + 15);
            player.managerTrust = Math.min(100, player.managerTrust + 15);
          }
          if (Math.random() < 0.50) player.conditionIdx = Math.max(0, player.conditionIdx - 1); 
        } else if (mAvgNum < 0.200 && mOPS >= monthOpsProtect) {
          const lowAvgOpsMsg = mHR >= 3
            ? "⚡【荒削りな一発】本塁打でOPSは保つも打率が低迷…首脳陣は起用法を慎重に見極めています。"
            : "⚖️【出塁は確保】選球眼でOPSは保つも打率が低迷…首脳陣は起用法を慎重に見極めています。";
          monthLog += `<span style="color: #475569; font-weight: bold;">${lowAvgOpsMsg}</span><br>`;
          player.managerTrust = Math.max(0, player.managerTrust - 1.5);
        } else if (mAvgNum < 0.200 && mOPS < monthOpsProtect) {
          const importDropB = (player.leagueMode !== "MLB" && (typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : (player.nationality === "USA" && !player.hasNpbDomesticForeignExempt))) ? 8 : 0;
          const hrMitigationB = mHR >= 5 ? 2 : 0;
          monthLog += `<span style="color: #3182ce; font-weight: bold;">🌧️【スランプ】極度の打撃不振…。首脳陣やファンからの評価が下がり始めています。</span><br>`;
          player.managerTrust = Math.max(0, player.managerTrust - Math.max(4, 10 + importDropB - hrMitigationB));
          player.fanSupport = Math.max(0, player.fanSupport - 5);
          player.conditionIdx = Math.min(conditionData.length - 1, player.conditionIdx + 1); 
          if (player._npbIsFirstTeam && (player._npbRosterLockGames || 0) > 1) {
            player._npbRosterLockGames = 1;
          }
        }
      } else if (subCount >= 7 && (mSB >= 3 || (player.stats.defense || 0) >= 72)) {
        monthLog += `<span style="color: #0d9488; font-weight: bold;">🏃【名脇役】代走・守備固めで${subCount}試合に途中出場（${mSB}盗塁）！終盤の切り札として存在感を発揮！</span><br>`;
        player.fanSupport = Math.min(100, player.fanSupport + 2);
        player.managerTrust = Math.min(100, player.managerTrust + 2);
      }
    } else {
      const farmTag = player.leagueMode === "MLB" ? `マイナー(${getMlbMinorLevel(player)})` : "2軍";

      if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
        const sgLblB = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(player) : { full: "3軍・体づくり強化指定" };
        monthLog += `<span style="color: #15803d; font-weight: bold;">🌱 【${sgLblB.full}】2軍公式戦出場なし（基礎トレーニングと体づくりに専念しました）。</span><br>`;
      } else {
        monthLog += `【${farmTag}月間成績】 ${mG2}試合 ${mAB2}打数 ${mH2}安打 ${mHR2}本塁打 ${mRBI2}打点 ${mSB2}盗塁 (月間打率 ${mAVG2Str})<br>`;
      }
      if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
      } else if (mAB2 >= 30 && (mAVG2 >= 0.330 || mHR2 >= 4)) {
        monthLog += `<span style="color: #2f855a; font-weight: bold;">🔥 ファームで猛アピール！1軍昇格に近づいています！</span><br>`;
        player.managerTrust = Math.min(100, player.managerTrust + 3);
      } else {
        player.managerTrust = Math.max(0, player.managerTrust - 3);
        player.fanSupport = Math.max(0, player.fanSupport - 2);
      }
    }
  }

  // スカパー！ファーム月間MVP（4〜9月・1軍公式タイトル数や月間MVP通算には混ぜない）
  if ((player.leagueMode === "NPB" || player.leagueMode === "NPB_FARM_EXP") && currentMonth >= 4 && currentMonth <= 9 && !won1stMonthlyMvpThisMonth && !(player.leagueMode === "NPB" && player.farmStep === "SAN_GUN")) {
    let farmMvpChance = 0;
    let farmMvpStatNote = "";
    if (isP) {
      const fmG2 = (player.current2.g || 0) - (before2.g || 0);
      const fmIP2 = (player.current2.ipOuts || 0) - (before2.ipOuts || 0);
      const fmER2 = (player.current2.er || 0) - (before2.er || 0);
      const fmW2 = (player.current2.w || 0) - (before2.w || 0);
      const fmSV2 = (player.current2.sv || 0) - (before2.sv || 0);
      const fmERA2 = fmIP2 > 0 ? (fmER2 * 27) / fmIP2 : 9.99;
      const isStarterFarmMvp = fmIP2 >= 54 && fmG2 >= 3 && fmERA2 <= 1.20;
      const isRelieverFarmMvp = fmG2 >= 8 && fmIP2 >= 24 && fmERA2 <= 1.20;
      if (isStarterFarmMvp || isRelieverFarmMvp) {
        farmMvpChance = (fmERA2 <= 0.75 || fmIP2 >= 66) ? 0.85 : 0.65;
        farmMvpStatNote = `${fmG2}登板 ${formatInnings(fmIP2)}回 防御率${fmERA2.toFixed(2)}${fmW2 > 0 ? ` ${fmW2}勝` : ""}${fmSV2 > 0 ? ` ${fmSV2}S` : ""}`;
      }
    } else {
      const fmAB2 = (player.current2.ab || 0) - (before2.ab || 0);
      const fmH2 = (player.current2.h || 0) - (before2.h || 0);
      const fmHR2 = (player.current2.hr || 0) - (before2.hr || 0);
      const fmBB2 = (player.current2.bb || 0) - (before2.bb || 0);
      const fmHBP2 = (player.current2.hbp || 0) - (before2.hbp || 0);
      const fmSF2 = (player.current2.sf || 0) - (before2.sf || 0);
      const fmPA2 = fmAB2 + fmBB2 + fmHBP2 + fmSF2;
      const fmAVG2 = fmAB2 > 0 ? (fmH2 / fmAB2) : 0;
      if (fmPA2 >= 38 && ((fmAB2 >= 30 && fmAVG2 >= 0.360) || fmHR2 >= 5)) {
        farmMvpChance = ((fmAB2 >= 30 && fmAVG2 >= 0.410) || fmHR2 >= 7) ? 0.90 : 0.68;
        farmMvpStatNote = `${fmPA2}打席 打率${fmAVG2.toFixed(3).replace(/^0/, "")} ${fmHR2}本塁打`;
      }
    }
    if (farmMvpChance > 0 && Math.random() < farmMvpChance) {
      player.managerTrust = Math.min(100, (player.managerTrust || 0) + 5);
      player.fanSupport = Math.min(100, (player.fanSupport || 0) + 2);
      player._farmMonthlyMvpPromoBonus = Math.min(10, (player._farmMonthlyMvpPromoBonus || 0) + 4);
      const fmTitle = `🏅 【スカパー！ファーム月間MVP受賞】`;
      const fmDesc = `${currentMonth}月度の2軍公式戦で圧巻の活躍（${farmMvpStatNote}）を見せ「スカパー！ファーム月間MVP」に選出されました！（監督信頼+5 / ファン支持+2 / 1軍昇格評価UP）`;
      monthLog += `<span style="color: #047857; font-weight: bold;">${fmTitle}${fmDesc}</span><br>`;
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`${currentMonth}月度 ファーム月間MVPを受賞`, { month: currentMonth, priority: "A", type: "record" });
      }
      if (typeof shouldToastInFastForward === "function" && shouldToastInFastForward("monthly_mvp") && typeof pushGameToast === "function") {
        pushGameToast("🏅 スカパー！ファーム月間MVP受賞！", fmDesc);
      }
    }
  }

  // 強化練習期間（3軍／2軍練習組）卒業判定（実力ライン到達または後半戦テスト合流）
  if (player.leagueMode === "NPB" && player.farmStep === "SAN_GUN") {
    const ovrSan = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 45);
    const sSan = player.stats || {};
    const toolVals = isP
      ? [sSan.velocity || 0, sSan.control || 0, sSan.stamina || 0, sSan.breaking || 0]
      : [sSan.contact || 0, sSan.power || 0, sSan.eye || 0, sSan.speed || 0, sSan.defense || 0, sSan.arm || 0];
    const maxToolSan = Math.max(...toolVals);
    const isSkillGrad = ovrSan >= 45 || (ovrSan >= 42 && maxToolSan >= 55);
    const isTestGrad = !isSkillGrad && currentMonth >= 7 && ovrSan >= 40 && Math.random() < 0.40;
    if (isSkillGrad || isTestGrad) {
      player.farmStep = "NI_GUN";
      const trustGain = isSkillGrad ? 3 : 2;
      player.managerTrust = Math.min(100, (player.managerTrust || 40) + trustGain);
      const sgLblG = typeof getNpbSanGunLabel === "function" ? getNpbSanGunLabel(player) : { short: "3軍" };
      const gradTitle = isSkillGrad ? `${sgLblG.short}卒業・2軍公式戦デビュー！` : `後半戦・2軍テスト合流！`;
      const gradMsg = isSkillGrad
        ? `体づくり期間で基礎水準に到達し、ついに2軍公式戦へ本格合流しました！（監督信頼+${trustGain}）`
        : `実戦経験を積ませる球団方針により、後半戦から2軍公式戦のテスト出場へ合流しました！（監督信頼+${trustGain}）`;
      monthLog += `<span style="color: #0d9488; font-weight: bold;">📢 【${gradTitle}】${gradMsg}</span><br>`;
      if (typeof isFastForwardMode !== "undefined" && isFastForwardMode && typeof pushGameToast === "function") {
        pushGameToast(`📢 ${gradTitle}`, gradMsg);
      }
    }
  }

  if (player.leagueMode === "JP_INDIE") {
    const c1IndM = player.current1 || {};
    const indTeamInfoM = getTeamInfo(player.teamKey);
    const indProfM = typeof getIndieTeamProfile === "function" ? getIndieTeamProfile(indTeamInfoM.name) : { leagueLevel: "MID", scoutMult: 1.0, league: "独立L" };
    const indKeysM = getStatKeys(isP);
    const indAvgM = indKeysM.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / indKeysM.length;
    const indMaxM = Math.max(...indKeysM.map(k => player.stats?.[k] || 0));

    // 練習生 → 選手契約へのシーズン中昇格
    if (player.isIndieTrainee && (c1IndM.teamG || 0) >= 24) {
      const perfOkTrainee = isP
        ? ((c1IndM.ipOuts || 0) >= 12 && (parseFloat(calcPitcherRates(c1IndM).era) || 9.9) <= 3.80)
        : ((c1IndM.ab || 0) >= 18 && (parseFloat(calcRates(c1IndM).ops) || 0) >= 0.720);
      if (indAvgM >= 42 || perfOkTrainee || Math.random() < 0.35) {
        player.isIndieTrainee = false;
        player.salary = 120 + Math.floor(Math.random() * 12) * 10;
        const promoMsgInd = `📣 【練習生→選手契約昇格！】 実戦アピールが認められ、${indTeamInfoM.name}の正式選手契約を勝ち取りました！`;
        monthLog += `<span style="color:#047857; font-weight:bold;">${promoMsgInd}</span><br>`;
        recordCareerHighlight(`📣 独立リーグ（${indTeamInfoM.name}）で練習生から選手契約へ昇格。`);
        await handleSeasonNotificationByPolicy(
          "career_milestone_major",
          { title: "📣 独立L：選手契約へ昇格！", text: promoMsgInd, btn: "公式戦で暴れる！" },
          skipEvent,
          { month: currentMonth, text: "独立Lで練習生から選手契約へ昇格", priority: "S", type: "promotion" }
        );
      }
    }

    // 7月折り返しイベント（teamG >= 36）
    if (!player._indieMidCheckedThisYear && (c1IndM.teamG || 0) >= 36) {
      player._indieMidCheckedThisYear = true;
      if (player.indieOriginType === "PRO_RETURN" && typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player)) {
        const indEraMid = isP ? parseFloat(calcPitcherRates(c1IndM).era) : null;
        const indOpsMid = !isP ? parseFloat(calcRates(c1IndM).ops) : null;
        const midProbRetM = Math.min(0.18, calculateCrossLeagueOfferChance(player, "NPB", {
          eventType: "INDIE_MIDSEASON_BUYOUT",
          fromLeague: "JP_INDIE",
          month: 7,
          indieOps: (indOpsMid !== null && !isNaN(indOpsMid)) ? indOpsMid : null,
          indieEra: (indEraMid !== null && !isNaN(indEraMid)) ? indEraMid : null,
          indieLeagueLevel: indProfM.leagueLevel || "MID"
        }) * Math.min(1.12, indProfM.scoutMult || 1.0));
        if (midProbRetM > 0 && Math.random() < midProbRetM) {
          const allNpbKeysMidM = Object.keys(teamsData);
          const releasedMidSet = new Set(Array.isArray(player.releasedByTeams) ? player.releasedByTeams : []);
          const filteredNpbKeysMidM = allNpbKeysMidM.filter(k => !releasedMidSet.has(k));
          const npbKeysMidM = filteredNpbKeysMidM.length > 0 ? filteredNpbKeysMidM : allNpbKeysMidM;
          const midTeamKeyM = npbKeysMidM[Math.floor(Math.random() * npbKeysMidM.length)];
          const midTeamNameM = (typeof getEraTeamName === "function" ? getEraTeamName(midTeamKeyM) : null) || teamsData[midTeamKeyM].name;
          const midIsIkuseiM = (indAvgM <= 57 || (player.age || 25) < 30) && Math.random() < 0.65;
          const midSalaryM = midIsIkuseiM
            ? (Math.round((240 + Math.random() * 180) / 20) * 20)
            : Math.max(600, Math.min(3000, Math.round((600 + Math.max(0, indAvgM - 48) * 90) / 50) * 50));
          const midKindM = midIsIkuseiM ? "育成選手契約" : "支配下選手契約";
          const acceptMidM = await showConfirmModal(
            `⚡ 【6〜7月 電撃オファー】 ${midTeamNameM}が支配下期限前に獲得打診！`,
            `独立リーグ【${indTeamInfoM.name}】での前半戦の活躍が認められ、7月31日の支配下登録期限を前にNPB【${midTeamNameM}】から電撃獲得オファーが届きました！\n\n・契約形態: ${midKindM}（年俸 ${formatMoney(midSalaryM)}円）`,
            `🚀 ${midTeamNameM}へシーズン途中復帰する！`,
            "🔥 独立Lでシーズンを完走する"
          );
          if (acceptMidM) {
            if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];
            const indYearNoMid = player.indieYearsInRow || 1;
            const indYearLabelMid = `${player.calendarYear || 2026}年(独立${indYearNoMid}年・途中移籍)`;
            let indMidSummaryTxt = "";
            if (isP) {
              const prMid = calcPitcherRates(c1IndM);
              indMidSummaryTxt = `${c1IndM.g || 0}登板 ${c1IndM.w || 0}勝${c1IndM.l || 0}敗 ${(c1IndM.sv || 0) > 0 ? `${c1IndM.sv}S ` : ""}${formatInnings(c1IndM.ipOuts)}回 防御率${prMid.era}`;
              player.amateurRecords.push({
                category: `日本独立L(${indProfM.league || "JP"})`,
                yearLabel: indYearLabelMid,
                age: player.age,
                teamLabel: indTeamInfoM.name,
                g: c1IndM.g || 0, w: c1IndM.w || 0, l: c1IndM.l || 0, sv: c1IndM.sv || 0,
                ipOuts: c1IndM.ipOuts || 0, ipStr: formatInnings(c1IndM.ipOuts),
                so: c1IndM.so || 0, era: prMid.era, whip: prMid.whip,
                titles: [],
                note: `7月期限前 ${midTeamNameM}へNPB電撃復帰`
              });
            } else {
              const brMid = calcRates(c1IndM);
              indMidSummaryTxt = `${c1IndM.g || 0}試 打率${brMid.avg} ${c1IndM.hr || 0}本 ${c1IndM.rbi || 0}点 OPS${brMid.ops}`;
              player.amateurRecords.push({
                category: `日本独立L(${indProfM.league || "JP"})`,
                yearLabel: indYearLabelMid,
                age: player.age,
                teamLabel: indTeamInfoM.name,
                g: c1IndM.g || 0, ab: c1IndM.ab || 0, h: c1IndM.h || 0, hr: c1IndM.hr || 0, rbi: c1IndM.rbi || 0, sb: c1IndM.sb || 0,
                avg: brMid.avg, ops: brMid.ops,
                titles: [],
                note: `7月期限前 ${midTeamNameM}へNPB電撃復帰`
              });
            }
            player.indieYearsInRow = 0;
            player.leagueMode = "NPB";
            player.teamKey = midTeamKeyM;
            player.salary = midSalaryM;
            player.isIkusei = midIsIkuseiM;
            player.ikuseiType = midIsIkuseiM ? "TRANSFER" : "NONE";
            player.isIndieTrainee = false;
            player.indieOriginType = null;
            player.contractYearsLeft = 0;
            player.managerTrust = midIsIkuseiM ? 42 : 55;
            if (midIsIkuseiM && (!player.uniformNumber || player.uniformNumber < 100)) {
              player.uniformNumber = Math.floor(Math.random() * 45) + 105;
            } else if (!midIsIkuseiM && (!player.uniformNumber || player.uniformNumber >= 100)) {
              player.uniformNumber = Math.floor(Math.random() * 65) + 1;
            }
            recordPlayerTeamMove(false, true);
            const prevIndG = player.current1 ? (player.current1.teamG || 0) : 36;
            const completedIndMonthNo = typeof resolveCompletedSeasonMonthNo === "function"
              ? resolveCompletedSeasonMonthNo(player, "JP_INDIE", prevIndG)
              : 3;
            player.current1 = createStatObject(isP);
            player.current1.teamG = typeof getLeagueMonthEndTeamG === "function"
              ? getLeagueMonthEndTeamG("NPB", completedIndMonthNo)
              : 72;
            player.current2 = createStatObject(isP);
            if (Array.isArray(player.currentMonthlyStats) && player.currentMonthlyStats.length > 0) {
              const lastIndMon = player.currentMonthlyStats[player.currentMonthlyStats.length - 1];
              if (lastIndMon && typeof lastIndMon === "object") {
                lastIndMon.movedAfterMonth = true;
                lastIndMon.moveTargetLeague = "NPB";
                lastIndMon.moveNote = "7月電撃NPB復帰";
              }
            }
            recordCareerHighlight(`⚡ 独立L（${indTeamInfoM.name}：${indMidSummaryTxt}）から7月期限前に${midTeamNameM}へNPB電撃復帰（${midKindM}・年俸${formatMoney(midSalaryM)}円）。`);
            if (typeof recordSeasonHighlight === "function") {
              recordSeasonHighlight(`独立Lから${midTeamNameM}へシーズン途中復帰`, { month: currentMonth, priority: "S", type: "promotion" });
            }
            monthLog += `<span style="color:#dd6b20; font-weight:bold;">⚡ 【7月電撃NPB復帰！】 ${midTeamNameM}と${midKindM}を結び、今月で独立L出場を打ち切り・移籍準備期間を経て翌月からNPB出場となります！</span><br>`;
          }
        }
      } else if (player.indieOriginType === "AMATEUR" && typeof amateur !== "undefined" && amateur && !amateur.npbFarmProven) {
        const lgLvlM = indProfM.leagueLevel || "MID";
        const farmPerfOk = isP
          ? ((c1IndM.ipOuts || 0) >= 60 && (parseFloat(calcPitcherRates(c1IndM).era) || 9.9) <= (lgLvlM === "HIGH" ? 2.80 : (lgLvlM === "LOW" ? 2.10 : 2.50)))
          : ((c1IndM.ab || 0) >= 60 && (parseFloat(calcRates(c1IndM).ops) || 0) >= (lgLvlM === "HIGH" ? 0.840 : (lgLvlM === "LOW" ? 0.920 : 0.880)));
        const statLabelMapM = getStatNamesJP(isP);
        const mainPoolM = isP ? ["velocity", "breaking", "control"] : ["contact", "power", "speed"];
        const midSummaryM = isP
          ? `${formatInnings(c1IndM.ipOuts)}回 ${c1IndM.w || 0}勝${c1IndM.l || 0}敗 防御率${calcPitcherRates(c1IndM).era}`
          : `${c1IndM.ab || 0}打数 打率${calcRates(c1IndM).avg} ${c1IndM.hr || 0}本 OPS${calcRates(c1IndM).ops}`;
        if (farmPerfOk || indMaxM >= 75) {
          amateur.npbFarmProven = true;
          amateur.scoutPoint = (amateur.scoutPoint || 20) + 5;
          const upPoolM = mainPoolM.filter(k => (player.stats?.[k] || 0) < 100);
          const upKeyM = (upPoolM.length > 0 ? upPoolM : mainPoolM)[Math.floor(Math.random() * (upPoolM.length > 0 ? upPoolM.length : mainPoolM.length))];
          if (player.stats) {
            player.stats[upKeyM] = Math.min(100, (player.stats[upKeyM] || 40) + 1);
            if (player.potentials) {
              player.potentials[upKeyM] = Math.max(player.potentials[upKeyM] || 60, player.stats[upKeyM]);
            }
          }
          const upNameM = statLabelMapM[upKeyM] || upKeyM;
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 5);
          if (Array.isArray(amateur.indTitles) && !amateur.indTitles.includes("NPB2軍交流戦活躍")) {
            amateur.indTitles.push("NPB2軍交流戦活躍");
          }
          recordCareerHighlight(`🔥 7月・NPB2軍交流戦（対ファーム戦）で活躍し実力を証明（スカウト評価+5pt / ${upNameM}+1）。`);
          const farmReportWin = `NPB球団のファーム（2軍）との交流戦に出場し、独立L折り返し時点の好調（${midSummaryM}）をそのままプロの舞台でぶつけました！\n\nネット裏のNPBスカウト陣が高く評価し、秋のドラフト本指名枠ロックが解除されました！\n\n【報酬】\n・スカウト評価 +5pt（現在 ${amateur.scoutPoint}pt）\n・能力成長：${upNameM} +1 / 監督信頼度 +5\n・実績「NPB2軍交流戦活躍」獲得`;
          if (!skipEvent) await showAlertModal("🔥 7月・NPB2軍交流戦 レポート", farmReportWin, "後半戦へ勢いをつける！");
          else if (typeof queuePlaySeasonAlert === "function") queuePlaySeasonAlert("🔥 7月・NPB2軍交流戦 レポート", farmReportWin, "後半戦へ勢いをつける！");
          monthLog += `<span style="color:#b45309; font-weight:bold;">🔥 【7月・NPB2軍交流戦で大活躍】 NPBファーム相手に実力を証明！（スカウト評価+5pt / ${upNameM}+1 / 本指名枠ロック解除！）</span><br>`;
        } else {
          amateur.scoutPoint = (amateur.scoutPoint || 20) + 1;
          const farmReportNorm = `NPB球団のファーム（2軍）との交流戦に出場し、プロ投手・野手のレベルを肌で体感しました（前半戦成績：${midSummaryM}）。\n\n圧巻の結果とまではいきませんでしたが、果敢な姿勢と実戦経験をスカウトが評価しました。\n\n【報酬】\n・スカウト評価 +1pt（現在 ${amateur.scoutPoint}pt）`;
          if (!skipEvent) await showAlertModal("⚾ 7月・NPB2軍交流戦 レポート", farmReportNorm, "後半戦へ切り替える");
          else if (typeof queuePlaySeasonAlert === "function") queuePlaySeasonAlert("⚾ 7月・NPB2軍交流戦 レポート", farmReportNorm, "後半戦へ切り替える");
          monthLog += `<span style="color:#475569;">⚾ 【7月・NPB2軍交流戦】 プロの壁を経験し後半戦の糧にした（スカウト評価+1pt）。</span><br>`;
        }
      }
    }

    // 10月秋選抜：みやざきフェニックス・リーグ選抜イベント（teamG >= 56）
    if (
      !player._indiePhoenixCheckedThisYear &&
      (c1IndM.teamG || 0) >= 56 &&
      player.indieOriginType === "AMATEUR" &&
      typeof amateur !== "undefined" &&
      amateur &&
      !amateur.phoenixProven
    ) {
      player._indiePhoenixCheckedThisYear = true;
      const lgLvlPh = indProfM.leagueLevel || "MID";
      const phoenixPerfOk = isP
        ? ((c1IndM.ipOuts || 0) >= 90 && (parseFloat(calcPitcherRates(c1IndM).era) || 9.9) <= (lgLvlPh === "HIGH" ? 3.10 : (lgLvlPh === "LOW" ? 2.40 : 2.80)))
        : ((c1IndM.ab || 0) >= 90 && (parseFloat(calcRates(c1IndM).ops) || 0) >= (lgLvlPh === "HIGH" ? 0.800 : (lgLvlPh === "LOW" ? 0.880 : 0.840)));
      if (phoenixPerfOk || amateur.npbFarmProven) {
        amateur.phoenixProven = true;
        amateur.scoutPoint = (amateur.scoutPoint || 20) + 4;
        const statLabelMapPh = getStatNamesJP(isP);
        const mainPoolPh = isP ? ["velocity", "breaking", "control"] : ["contact", "power", "speed"];
        const upPoolPh = mainPoolPh.filter(k => (player.stats?.[k] || 0) < 100);
        const upKeyPh = (upPoolPh.length > 0 ? upPoolPh : mainPoolPh)[Math.floor(Math.random() * (upPoolPh.length > 0 ? upPoolPh.length : mainPoolPh.length))];
        if (player.stats) {
          player.stats[upKeyPh] = Math.min(100, (player.stats[upKeyPh] || 40) + 1);
          if (player.potentials) {
            player.potentials[upKeyPh] = Math.max(player.potentials[upKeyPh] || 60, player.stats[upKeyPh]);
          }
        }
        const upNamePh = statLabelMapPh[upKeyPh] || upKeyPh;
        if (Array.isArray(amateur.indTitles) && !amateur.indTitles.includes("フェニックスL選抜出場")) {
          amateur.indTitles.push("フェニックスL選抜出場");
        }
        const phSummary = isP
          ? `${formatInnings(c1IndM.ipOuts)}回 防御率${calcPitcherRates(c1IndM).era} ${c1IndM.so || 0}奪三振`
          : `打率${calcRates(c1IndM).avg} ${c1IndM.hr || 0}本 OPS${calcRates(c1IndM).ops}`;
        recordCareerHighlight(`🍂 10月・みやざきフェニックス・リーグ独立選抜に選出され存在感を発揮（スカウト評価+4pt / ${upNamePh}+1）。`);
        const phoenixMsg = `秋のみやざきフェニックス・リーグに参戦する「独立リーグ選抜」メンバーに選出されました！\nNPB各球団やKBOの若手有望株との真剣勝負でも堂々たるアピールを見せ（今季成績：${phSummary}）、ドラフト会議直前に最終評価を押し上げました！\n\n【報酬】\n・スカウト評価 +4pt（現在 ${amateur.scoutPoint}pt）\n・能力成長：${upNamePh} +1\n・実績「フェニックスL選抜出場」獲得`;
        if (!skipEvent) await showAlertModal("🍂 10月・フェニックスL選抜 選出！", phoenixMsg, "秋のドラフト会議へ！");
        else if (typeof queuePlaySeasonAlert === "function") queuePlaySeasonAlert("🍂 10月・フェニックスL選抜 選出！", phoenixMsg, "秋のドラフト会議へ！");
        monthLog += `<span style="color:#c2410c; font-weight:bold;">🍂 【10月・フェニックスL選抜】 独立選抜としてNPB・海外勢と対戦し存在感を発揮！（スカウト評価+4pt / ${upNamePh}+1）</span><br>`;
      }
    }
  }

  const _hasIlEvent = typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasInterleague;
  if (_hasIlEvent && player.leagueMode === "NPB" && !player.interleagueCheckedThisYear && player.current1.teamG >= 54) {
    player.interleagueCheckedThisYear = true;
    const c1Il = player.current1 || {};
    const tProfIl = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(player.teamKey) : { teamStrength: 4 };
    const playedIn1st = isP ? ((c1Il.ipOuts || 0) >= 15 || (c1Il.g || 0) >= 4) : ((c1Il.ab || 0) >= 25 || (c1Il.g || 0) >= 10);
    if (playedIn1st) {
      let ilPerfScore = 0;
      if (isP) {
        const eraIl = parseFloat(calcPitcherRates(c1Il).era);
        if (!isNaN(eraIl)) {
          if (eraIl <= 1.80) ilPerfScore += 3;
          else if (eraIl <= 2.60) ilPerfScore += 2;
          else if (eraIl <= 3.30) ilPerfScore += 1;
        }
        if ((c1Il.w || 0) >= 4 || (c1Il.sv || 0) >= 8 || (c1Il.hld || 0) >= 8) ilPerfScore += 1;
      } else {
        const opsIl = parseFloat(calcRates(c1Il).ops) || 0;
        const avgIl = c1Il.ab > 0 ? c1Il.h / c1Il.ab : 0;
        if (opsIl >= 0.900 || avgIl >= 0.330 || (c1Il.hr || 0) >= 8) ilPerfScore += 3;
        else if (opsIl >= 0.800 || avgIl >= 0.295) ilPerfScore += 2;
        else if (opsIl >= 0.720) ilPerfScore += 1;
      }
      const teamIlScore = (tProfIl.teamStrength || 4) + ilPerfScore * 0.45 + (Math.random() * 2.4 - 1.2);
      const ilWins = Math.max(4, Math.min(14, Math.round(7.5 + (teamIlScore - 4.2) * 1.1)));
      const ilLosses = Math.max(4, 18 - ilWins);
      const isIlChamp = ilWins >= 12 && Math.random() < 0.45;
      if (isIlChamp) {
        player.funds = getFunds() + 300;
        player.fanSupport = Math.min(100, player.fanSupport + 4);
        monthLog += `<span style="color: #0369a1; font-weight: bold;">🔥【セ・パ交流戦 優勝！】${getTeamInfo(player.teamKey).name}が交流戦${ilWins}勝${ilLosses}敗で交流戦制覇！（優勝ボーナス +300万円）</span><br>`;
      }
      const eraIlChk = isP ? parseFloat(calcPitcherRates(c1Il).era) : NaN;
      const isSpIl = isP && (player.pitcherRole || "SP") === "SP";
      const isCpIl = isP && player.pitcherRole === "CP";
      const isRpIl = isP && !isSpIl && !isCpIl;
      const isAwardEligibleIl = isP
        ? (isSpIl
          ? (c1Il.ipOuts || 0) >= 90
          : (isCpIl
            ? ((c1Il.g || 0) >= 18 && (c1Il.sv || 0) >= 10 && !isNaN(eraIlChk) && eraIlChk <= 1.20)
            : ((c1Il.g || 0) >= 22 && (c1Il.ipOuts || 0) >= 60 && (c1Il.hld || 0) >= 14 && !isNaN(eraIlChk) && eraIlChk <= 1.00)))
        : ((c1Il.ab || 0) >= 110 && (c1Il.g || 0) >= 35);
      const ilAwardProb = isRpIl
        ? (isIlChamp ? 0.22 : 0.08)
        : (isCpIl ? (isIlChamp ? 0.40 : 0.16) : (isIlChamp ? 0.55 : 0.28));
      if (isAwardEligibleIl && ilPerfScore >= 3 && Math.random() < ilAwardProb) {
        const ilAwardName = isIlChamp ? "交流戦MVP" : "日本生命賞（交流戦優秀選手）";
        player.funds = getFunds() + (isIlChamp ? 200 : 100);
        player.fanSupport = Math.min(100, player.fanSupport + 6);
        player.managerTrust = Math.min(100, player.managerTrust + 4);
        monthLog += `<span style="color: #b45309; font-weight: bold;">🏆【${ilAwardName} 受賞！】交流戦期間中の活躍が光り「${ilAwardName}」を受賞！（賞金 +${isIlChamp ? 200 : 100}万円）</span><br>`;
        recordCareerHighlight(`🏆 セ・パ交流戦で「${ilAwardName}」を受賞！`);
      } else if (!isIlChamp && ilWins >= 10) {
        monthLog += `<span style="color: #0f766e;">⚾【セ・パ交流戦】チームは${ilWins}勝${ilLosses}敗と勝ち越し、上位戦線に食らいつきました。</span><br>`;
      }
    }
  }

  const halfSeasonGames = Math.floor(seasonGames / 2);
  if (!player.allStarCheckedThisYear && player.current1.teamG >= halfSeasonGames && player.leagueMode !== "JP_INDIE" && player.leagueMode !== "NPB_FARM_EXP") {
    player.allStarCheckedThisYear = true;
    const c1 = player.current1;
    let byPerformance = false;
    let isFanVote = false;
    let isPlayersVote = false;
    let byTrustPick = false;
    const fanSup = player.fanSupport || 0;
    const mgrTrust = player.managerTrust || 0;
    if (isP) {
      const pr = calcPitcherRates(c1);
      const eraNum = parseFloat(pr.era);
      const isStarterAs = (player.pitcherRole || "SP") === "SP";
      const hsTotal = (c1.sv || 0) + (c1.hld || 0);
      byPerformance = (!isNaN(eraNum) && ((c1.ipOuts >= 150 && (eraNum <= 2.85 || c1.w >= 7)) || (c1.g >= 22 && (c1.sv >= 14 || c1.hld >= 14 || eraNum <= 2.20))));
      const fanVoteQualP = (isStarterAs ? (c1.ipOuts >= 120 && eraNum <= 3.30) : (c1.g >= 20 && eraNum <= 2.80)) && !isNaN(eraNum) && fanSup >= 82;
      isFanVote = fanVoteQualP && (byPerformance || Math.random() < (fanSup >= 92 ? 0.65 : 0.35));
      isPlayersVote = !isNaN(eraNum) && (
        isStarterAs
          ? (c1.ipOuts >= 150 && eraNum <= 2.50)
          : (c1.g >= 22 && eraNum <= 1.90 && hsTotal >= 15)
      );
      const trustQualP = mgrTrust >= 75 && !isNaN(eraNum) && (
        isStarterAs
          ? (c1.ipOuts >= 150 && eraNum <= 3.15)
          : (c1.g >= 22 && eraNum <= 2.60)
      );
      byTrustPick = trustQualP && Math.random() < 0.40;
    } else {
      const pa1 = c1.ab + c1.bb + c1.hbp + c1.sf;
      const avg1 = c1.ab > 0 ? c1.h / c1.ab : 0;
      const denom1 = c1.ab + c1.bb + c1.hbp + c1.sf;
      const obp1 = denom1 > 0 ? (c1.h + c1.bb + c1.hbp) / denom1 : 0;
      const slg1 = c1.ab > 0 ? c1.tb / c1.ab : 0;
      const ops1 = obp1 + slg1;
      const sb1 = c1.sb || 0;
      const uzr1 = c1.uzr || 0;
      // Ver 4.28: 走攻守アスリート型（本塁打＋盗塁、鉄壁守備＋OPS、韋駄天）の球宴選出ルートを追加
      const isAthleticStarAS = pa1 >= 180 && (
        (sb1 >= 16 && (c1.hr >= 8 || ops1 >= 0.720))
        || (uzr1 >= 5.5 && ops1 >= 0.720)
        || (sb1 >= 22 && avg1 >= 0.230)
      );
      byPerformance = pa1 >= 180 && (avg1 >= 0.285 || c1.hr >= 14 || ops1 >= 0.820 || isAthleticStarAS);
      const fanVoteQualB = pa1 >= 165 && (avg1 >= 0.268 || c1.hr >= 11 || ops1 >= 0.750 || isAthleticStarAS) && fanSup >= 82;
      isFanVote = fanVoteQualB && (byPerformance || Math.random() < (fanSup >= 92 ? 0.65 : 0.35));
      isPlayersVote = pa1 >= 180 && (ops1 >= 0.860 || avg1 >= 0.305 || c1.hr >= 16 || (isAthleticStarAS && ops1 >= 0.760));
      const trustQualB = mgrTrust >= 75 && pa1 >= 165 && (avg1 >= 0.275 || ops1 >= 0.770 || c1.hr >= 12);
      byTrustPick = trustQualB && Math.random() < 0.40;
    }
    const isManagerPick = !isFanVote && !isPlayersVote && (byPerformance || byTrustPick);
    if (isFanVote || isPlayersVote || isManagerPick) {
      player.selectedAllStarThisYear = true;
      player.allStarCount = (player.allStarCount || 0) + 1;
      const baseAsBonus = player.leagueMode === "MLB" ? 2500 : (player.leagueMode === "KBO" ? 400 : (player.leagueMode === "CPBL" ? 250 : 500));
      let bonusMult = 1.0;
      let fanGain = 3;
      let trustGain = 6;
      let routeLabel = "監督推薦選出";
      let routeDesc = "前半戦の堅実な働きと信頼が評価され監督推薦で選出され、";
      let routeNote = "堅実な信頼・ファン支持+3 / 監督信頼+6";

      if (isFanVote && isPlayersVote) {
        bonusMult = 1.5;
        fanGain = 8;
        trustGain = 5;
        routeLabel = "ファン＆選手間ダブル選出";
        routeDesc = "ファン投票1位＆選手間投票のダブル選出という最高の栄誉を掴み、";
        routeNote = "賞金1.5倍・ファン支持+8 / 監督信頼+5";
      } else if (isFanVote) {
        bonusMult = 1.3;
        fanGain = 8;
        trustGain = 2;
        routeLabel = "ファン投票選出";
        routeDesc = "絶大な人気でファン投票1位選出を飾り（人気爆発！）、";
        routeNote = "賞金1.3倍・ファン支持+8 / 監督信頼+2";
      } else if (isPlayersVote) {
        bonusMult = 1.1;
        fanGain = 4;
        trustGain = 6;
        routeLabel = "選手間投票選出";
        routeDesc = "プロ選手たちから現場の最高評価を得て選手間投票で選出され、";
        routeNote = "賞金1.1倍・ファン支持+4 / 監督信頼+6";
      }

      const asBonus = Math.round(baseAsBonus * bonusMult);
      player.funds = getFunds() + asBonus;
      player.fanSupport = Math.min(100, (player.fanSupport || 0) + fanGain);
      player.managerTrust = Math.min(100, (player.managerTrust || 0) + trustGain);
      const asTitleTag = player.leagueMode === "MLB"
        ? "MLB オールスター"
        : (player.leagueMode === "KBO"
          ? "KBO オールスター（ドリーム vs ナノム）"
          : (player.leagueMode === "CPBL" ? "CPBL 台湾明星賽（台北ドーム）" : "オールスター"));
      player._allStarSummaryThisYear = {
        titleTag: asTitleTag,
        routeLabel: routeLabel,
        count: player.allStarCount,
        bonus: asBonus,
        routeNote: routeNote
      };
      if (isFanVote && isPlayersVote && typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`✨ ${asTitleTag}で【ファン投票＆選手間投票ダブル選出】（通算${player.allStarCount}回目）の栄誉に輝く！`);
      }
      monthLog += `<span style="color: #d69e2e; font-weight: bold;">✨【${asTitleTag} ${routeLabel}（通算${player.allStarCount}回目）】${routeDesc}${asTitleTag}に出場！賞金${formatMoney(asBonus)}円（${routeNote}）</span><br>`;
      if (typeof pushGameToast === "function") {
        pushGameToast(`✨ ${asTitleTag} ${routeLabel}`, `通算${player.allStarCount}回目の選出！（賞金 ${formatMoney(asBonus)}円 / ${routeNote}）`);
      }
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`${asTitleTag} ${routeLabel}（通算${player.allStarCount}回目）`, { month: currentMonth, priority: "A", type: "record" });
      }
    }
  }

  // Ver 4.26: シーズン途中の「緊急クロスリーグ補強オファー（6〜7月）」（MLBマイナー所属選手限定・日本人含む）
  if (
    player.leagueMode === "MLB"
    && player.mlbRosterStatus === "MINORS"
    && (currentMonth === 6 || currentMonth === 7)
    && player._midSeasonCrossLeagueOfferYear !== player.calendarYear
    && (player.injuryGamesLeft || 0) === 0
  ) {
    const mlbLvlMid = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "3A";
    if (mlbLvlMid === "3A" || mlbLvlMid === "2A") {
      const c2Mid = player.current2 || {};
      let isHotMinor = false;
      let midPerfStr = "";
      if (isP) {
        const ipMid = (c2Mid.ipOuts || 0) / 3;
        const eraMid = ipMid > 0 ? ((c2Mid.er || 0) * 9) / ipMid : 99;
        isHotMinor = (ipMid >= 25 || (c2Mid.g || 0) >= 16) && eraMid <= 3.35;
        midPerfStr = `${c2Mid.g || 0}登板 防御率${eraMid.toFixed(2)}`;
      } else {
        const abMid = c2Mid.ab || 0;
        const hMid = c2Mid.h || 0;
        const bbMid = c2Mid.bb || 0;
        const hrMid = c2Mid.hr || 0;
        const tbMid = hMid + (c2Mid.b2 || 0) + (c2Mid.b3 || 0) * 2 + hrMid * 3;
        const opsMid = (abMid + bbMid > 0 ? (hMid + bbMid) / (abMid + bbMid) : 0) + (abMid > 0 ? tbMid / abMid : 0);
        isHotMinor = abMid >= 100 && (opsMid >= 0.800 || hrMid >= 9);
        midPerfStr = `打率.${Math.round((abMid > 0 ? hMid / abMid : 0) * 1000).toString().padStart(3, "0")} ${hrMid}本 OPS${opsMid.toFixed(3)}`;
      }
      if (isHotMinor && Math.random() < (currentMonth === 7 ? 0.36 : 0.22)) {
        player._midSeasonCrossLeagueOfferYear = player.calendarYear;
        const isJpMid = (player.nationality || "JP") === "JP";
        const targetLgMid = isJpMid ? "NPB" : (Math.random() < 0.55 ? "NPB" : (Math.random() < 0.72 ? "KBO" : "CPBL"));
        const poolMid = targetLgMid === "NPB"
          ? Object.keys(typeof teamsData !== "undefined" ? teamsData : { softbank: 1 })
          : (targetLgMid === "KBO"
            ? Object.keys(typeof kboTeamsData !== "undefined" ? kboTeamsData : { kia: 1 })
            : Object.keys(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : { brothers: 1 }));
        const tKeyMid = poolMid[Math.floor(Math.random() * poolMid.length)];
        const tNameMid = targetLgMid === "NPB"
          ? (typeof getTeamDisplayName === "function" ? getTeamDisplayName(tKeyMid) : tKeyMid)
          : (targetLgMid === "KBO"
            ? ((typeof kboTeamsData !== "undefined" && kboTeamsData[tKeyMid]) ? kboTeamsData[tKeyMid].name : "KBO首位争い球団")
            : ((typeof cpblTeamsData !== "undefined" && cpblTeamsData[tKeyMid]) ? cpblTeamsData[tKeyMid].name : "CPBL首位争い球団"));
        const ovrMid = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 56;
        const midSal = Math.max(4000, Math.round((ovrMid * (targetLgMid === "NPB" ? 150 : 95)) / 100) * 100);
        const takeMid = await triggerEvent({
          title: `🚨 【${currentMonth}月・緊急クロスリーグ補強オファー】${targetLgMid}優勝争い・${tNameMid}が緊急オファー！`,
          text: `${mlbLvlMid}での無双（${midPerfStr}）を受け、優勝争い中の${targetLgMid}【${tNameMid}】から「主力離脱のため今すぐ合流して優勝の使者になってくれ！」と緊急移籍オファーが届きました！

・タグ：🏆優勝争い ／ 🛡️即1軍スタメン確約
・条件：残シーズン契約（年俸換算 ${formatMoney(midSal)}円）`,
          choices: [
            { label: `✈️ 今すぐ${tNameMid}（${targetLgMid}）へ緊急合流し、後半戦の優勝争いに参戦する！`, value: true },
            { label: `✋ 断って${mlbLvlMid}からMLB昇格を狙い続ける`, value: false }
          ]
        });
        if (takeMid) {
          player.leagueMode = targetLgMid;
          player.teamKey = tKeyMid;
          player.salary = midSal;
          player.contractYearsLeft = 1;
          player.isIkusei = false;
          player.mlbRosterStatus = "NONE";
          player.managerTrust = Math.max(player.managerTrust || 55, 68);
          recordCareerHighlight(`🚨 ${currentMonth}月に${mlbLvlMid}（${midPerfStr}）から${targetLgMid}・${tNameMid}へ緊急補強移籍し、優勝争いへ合流！`);
          if (typeof recordCareerTimeline === "function") {
            recordCareerTimeline({
              year: player.calendarYear,
              age: player.age,
              type: "TRANSFER",
              title: `🚨 緊急補強移籍：${targetLgMid}・${tNameMid}`,
              detail: `${currentMonth}月に${mlbLvlMid}から優勝争い中の${tNameMid}へ緊急合流（年俸換算${formatMoney(midSal)}円）`
            });
          }
          monthLog += `<span style="color:#dc2626; font-weight:bold;">🚨 【${currentMonth}月・緊急クロスリーグ補強移籍！】 ${mlbLvlMid}から${targetLgMid}・${tNameMid}へ電撃合流！後半戦の優勝争いに即1軍で参戦します！</span><br>`;
        }
      }
    }
  }

  // 🌟 フレッシュオールスター（7月・NPB支配下＋育成通算5年目以内・1軍AS未選出・出場2回未満限定）
  if (player.leagueMode === "NPB" && !player.freshAllStarCheckedThisYear && currentMonth === 7) {
    player.freshAllStarCheckedThisYear = true;
    const c1Fr = player.career1 || {};
    const isEstablished1stTeamFr = (player.proYear || 1) >= 2 && (
      (player.allStarCount || 0) >= 1
      || (player.salary || 0) >= 4000
      || (isP
        ? ((c1Fr.g || 0) >= 60 || (c1Fr.ipOuts || 0) >= 450)
        : ((c1Fr.g || 0) >= 150 || (c1Fr.ab || 0) >= 400))
    );
    const isFreshEligibleAgeYear = (player.proYear || 1) <= 5
      && !player.selectedAllStarThisYear
      && !isEstablished1stTeamFr
      && (player.freshAllStarCount || 0) < 2
      && (player.injuryGamesLeft || 0) === 0;
    if (isFreshEligibleAgeYear) {
      const c2Fr = player.current2 || {};
      const ovrFr = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
      const isRookieFr = (player.proYear || 1) === 1;
      const dRankFr = Number(player.draftRank);
      const isTopShihaikaRookieFr = isRookieFr && !player.isIkusei && ((!isNaN(dRankFr) && dRankFr >= 1 && dRankFr <= 2) || player.isGenius);
      let freshSelectProb = 0;
      if (isP) {
        const eraFr = parseFloat(calcPitcherRates(c2Fr).era);
        const ipFr = (c2Fr.ipOuts || 0) / 3;
        const goodPitchFr = (c2Fr.g || 0) >= 6 && ((!isNaN(eraFr) && eraFr <= 3.10) || (c2Fr.so || 0) >= Math.max(18, ipFr * 0.9) || ovrFr >= 54 || (player.managerTrust || 50) >= 62);
        if (isTopShihaikaRookieFr) {
          freshSelectProb = goodPitchFr ? 0.78 : (ovrFr >= 50 || (!isNaN(dRankFr) && dRankFr <= 2) ? 0.65 : 0.42);
        } else if (isRookieFr && !player.isIkusei && (goodPitchFr || ((c2Fr.g || 0) >= 8 && ovrFr >= 48))) {
          freshSelectProb = goodPitchFr ? 0.62 : 0.30;
        } else if (((c2Fr.g || 0) >= 8 || (c2Fr.ipOuts || 0) >= 30) && goodPitchFr) {
          freshSelectProb = (!isNaN(eraFr) && eraFr <= 2.30) ? 0.80 : 0.56;
        }
      } else {
        const r2Fr = calcRates(c2Fr);
        const avgFr = parseFloat(r2Fr.avg) || 0;
        const opsFr = parseFloat(r2Fr.ops) || 0;
        const goodBatFr = (c2Fr.ab || 0) >= 25 && (avgFr >= 0.275 || opsFr >= 0.760 || (c2Fr.hr || 0) >= 4 || (c2Fr.sb || 0) >= 10 || ovrFr >= 54 || (player.managerTrust || 50) >= 62);
        if (isTopShihaikaRookieFr) {
          freshSelectProb = goodBatFr ? 0.78 : (ovrFr >= 50 || (!isNaN(dRankFr) && dRankFr <= 2) ? 0.65 : 0.42);
        } else if (isRookieFr && !player.isIkusei && (goodBatFr || ((c2Fr.g || 0) >= 8 && ovrFr >= 48))) {
          freshSelectProb = goodBatFr ? 0.62 : 0.30;
        } else if (((c2Fr.g || 0) >= 8 || (c2Fr.ab || 0) >= 30) && goodBatFr) {
          freshSelectProb = (opsFr >= 0.830 || avgFr >= 0.310) ? 0.80 : 0.56;
        }
      }

      if (freshSelectProb > 0 && Math.random() < freshSelectProb) {
        player.freshAllStarCount = (player.freshAllStarCount || 0) + 1;
        const perfBonusFr = Math.max(0, (ovrFr - 50) * 0.008);
        const rollFr = Math.random();
        const mvpCut = 0.14 + perfBonusFr;
        const outCut = mvpCut + 0.26 + perfBonusFr;
        let freshAwardTag = "";
        let freshMoney = 0;
        let freshFan = 1;
        let freshTrust = 2;
        let ikuseiBoost = 6;

        if (rollFr < mvpCut) {
          freshAwardTag = "MVP";
          freshMoney = 100;
          freshFan = 7;
          freshTrust = 8;
          ikuseiBoost = 22;
        } else if (rollFr < outCut) {
          freshAwardTag = "優秀選手賞";
          freshMoney = 50;
          freshFan = 4;
          freshTrust = 5;
          ikuseiBoost = 14;
        }

        if (freshMoney > 0) {
          player.funds = getFunds() + freshMoney;
        }
        player.fanSupport = Math.min(100, (player.fanSupport || 0) + freshFan);
        player.managerTrust = Math.min(100, (player.managerTrust || 0) + freshTrust);
        if (player.isIkusei) {
          player._freshAsIkuseiBoostScore = Math.max(player._freshAsIkuseiBoostScore || 0, ikuseiBoost);
        }

        const ikuseiNote = player.isIkusei ? "（※育成選手アピールとして7月末支配下昇格評価が大幅UP！）" : "";
        const freshTitle = freshAwardTag
          ? `🌟 フレッシュオールスター【${freshAwardTag}】受賞！`
          : "🌟 フレッシュオールスター出場！";
        const freshMsg = freshAwardTag
          ? `プロ5年目以内の若手の祭典「フレッシュオールスターゲーム」に選出（通算${player.freshAllStarCount}回目）され、見事【${freshAwardTag}】に輝きました！\n（賞金 ${freshMoney}万円 / ファン支持+${freshFan} / 監督信頼+${freshTrust}）${ikuseiNote ? "\n" + ikuseiNote : ""}`
          : `「フレッシュオールスターゲーム」に選出され（通算${player.freshAllStarCount}回目）、若手の祭典で堂々とプレーしました！（ファン支持+${freshFan} / 監督信頼+${freshTrust}）${ikuseiNote ? "\n" + ikuseiNote : ""}`;

        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight(freshAwardTag
            ? `🌟 フレッシュオールスターに出場し【${freshAwardTag}】を受賞！（通算${player.freshAllStarCount}回目）`
            : `🌟 フレッシュオールスターに出場（通算${player.freshAllStarCount}回目）。`);
        }
        monthLog += `<span style="color: #0284c7; font-weight: bold;">${freshTitle} 通算${player.freshAllStarCount}回目の選出${freshAwardTag ? `＆${freshAwardTag}（賞金${freshMoney}万円・ファン+${freshFan}・信頼+${freshTrust}）` : `（ファン+${freshFan}・信頼+${freshTrust}）`}${ikuseiNote}</span><br>`;

        player._freshAllStarSummaryThisYear = {
          awardTag: freshAwardTag,
          count: player.freshAllStarCount,
          money: freshMoney,
          fan: freshFan,
          trust: freshTrust,
          isIkusei: Boolean(player.isIkusei)
        };
        if (typeof pushGameToast === "function") {
          pushGameToast(freshTitle, freshMsg);
        }
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(freshAwardTag ? `フレッシュオールスターで${freshAwardTag}` : "フレッシュオールスターに出場", { month: currentMonth, priority: "A", type: "record" });
        }
      }
    }
  }
  if (isP) {
    const c1 = player.current1;
    const pr = calcPitcherRates(c1);
    const eraNum = parseFloat(pr.era);
    const mlbCloserPedMid = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player) : null;
    const isProvenMlbCpMid = Boolean(mlbCloserPedMid && mlbCloserPedMid.isProvenMlbCloser);
    const cpDemoteMinG = isProvenMlbCpMid ? 20 : 12;
    const cpDemoteEra = isProvenMlbCpMid ? 5.50 : 4.50;
    const cpDemoteTrust = isProvenMlbCpMid ? 40 : 52;
    // 抑え（CP）が不振・信頼低下した場合は中継ぎへ配置転換（守護神剥奪）
    if (player.pitcherRole === "CP" && c1.g >= cpDemoteMinG && ((!isNaN(eraNum) && eraNum >= cpDemoteEra) || player.managerTrust < cpDemoteTrust)) {
      const oldRole = player.pitcherRole;
      player.pitcherRole = "RP";
      player.posKey = "RP";
      player.posName = posData.RP.name;
      const roleRes = applyPitcherRoleConversionEffect(oldRole, "RP");
      const roleInfo = roleRes ? `（${roleRes.tierLabel} / ${roleRes.text}）` : "";
      monthLog += `<span style="color: #c53030; font-weight: bold;">⚠️【配置転換】救援失敗が続き、抑えから中継ぎ（セットアッパー・再調整）へ配置転換となりました。${roleInfo}</span><br>`;
      if (skipEvent && typeof queuePlaySeasonAlert === "function") {
        queuePlaySeasonAlert("⚠️ 【配置転換】抑えから中継ぎへ", `救援失敗が続き、抑え（守護神）から中継ぎへ配置転換となりました。${roleInfo}`, "立て直す");
      }
    }
    // 1ヶ月進行時、セットアッパーとして明確な実績＆能力＆高信頼度なら低確率で守護神抜擢打診（2年クールダウンあり）
    const ovrClMid = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
    const velClMid = player.stats?.velocity || 0;
    const brkClMid = player.stats?.breaking || 0;
    const hasCloserStuffMid = isProvenMlbCpMid || ovrClMid >= 56 || (velClMid >= 62 && brkClMid >= 56) || brkClMid >= 66;
    const meetsMidCloserPerf = isProvenMlbCpMid
      ? (c1.g >= 18 && !isNaN(eraNum) && eraNum <= 3.30)
      : (c1.g >= 28 && !isNaN(eraNum) && ((c1.hld >= 12 && eraNum <= 2.20) || (c1.g >= 32 && eraNum <= 1.90)));
    const midCloserTrustReq = isProvenMlbCpMid ? 60 : 80;
    if (!skipEvent && !player.isIkusei && player.pitcherRole === "RP" && !player.closerOfferCheckedThisYear && (player.closerOfferCooldownYears || 0) <= 0 && meetsMidCloserPerf && (player.managerTrust || 50) >= midCloserTrustReq && hasCloserStuffMid) {
      player.closerOfferCheckedThisYear = true;
      let midCloserProb = isProvenMlbCpMid ? 0.45 : 0.16;
      if (eraNum <= 1.60 && c1.hld >= 16) midCloserProb += 0.08;
      if (ovrClMid >= 62 || velClMid >= 68 || brkClMid >= 68) midCloserProb += 0.06;
      midCloserProb = Math.min(isProvenMlbCpMid ? 0.65 : 0.32, midCloserProb);
      if (Math.random() < midCloserProb) {
        const acceptCloser = await showConfirmModal(
          "🔥 監督からの守護神（抑え）抜擢打診",
          `「セットアッパーとして抜群の安定感と球威を見せてくれている！\nこれからの後半戦、9回を締める【抑え投手（守護神）】を任せたい！」\n\n守護神の大役を引き受けますか？`,
          "🔥 守護神（抑え）を引き受ける",
          "💬 8回のセットアッパーにこだわる"
        );
        if (acceptCloser) {
          const oldRole = player.pitcherRole;
          player.pitcherRole = "CP";
          player.posKey = "CP";
          player.posName = posData.CP.name;
          const roleRes = applyPitcherRoleConversionEffect(oldRole, "CP");
          const roleInfo = roleRes ? `（${roleRes.tierLabel} / ${roleRes.text}）` : "";
          monthLog += `<span style="color: #d69e2e; font-weight: bold;">🔥【守護神抜擢】監督から抑え投手に指名され、9回のマウンドを託されました！${roleInfo}</span><br>`;
        } else {
          player.closerOfferCooldownYears = 2;
          monthLog += `<span style="color: #2b6cb0; font-weight: bold;">💬【セットアッパー継続】8回の勝ちパターンとしての役割を貫く決断をしました（守護神打診は2年間見送り）。</span><br>`;
        }
      }
    }
  } else if (!skipEvent && !player.subPosOfferCheckedThisYear && (player.subPosOfferCooldownYears || 0) <= 0 && player.current1.teamG >= 45 && getSubPositions(player).length < (typeof getMaxSubPositionSlots === "function" ? getMaxSubPositionSlots(player) : 3)) {
    player.subPosOfferCheckedThisYear = true;
    const curSubs = getSubPositions(player);
    const s = player.stats;
    const cands = getRelatedSubPositionCandidates(player.posKey).filter(k => k !== player.posKey && !curSubs.includes(k));
    const isCompetingOrVersatile = (player.rivalRating || 54) >= 58 || player.current1.g < Math.floor(player.current1.teamG * 0.75) || s.defense >= 58 || (s.contact + s.power) >= 115;
    const subOfferProb = curSubs.length > 0 ? 0.035 : 0.06;
    if (cands.length > 0 && isCompetingOrVersatile && Math.random() < subOfferProb) {
      const candKey = cands[Math.floor(Math.random() * cands.length)];
      const candName = posData[candKey]?.name || candKey;
      const reasonTxt = (player.rivalRating || 54) >= 60
        ? `「${player.posName}の定位置争いが激しいため、出場機会を広げるようサブポジションとして【${candName}】にも挑戦してみないか？」`
        : `「起用の幅を広げるため、サブポジションとして【${candName}】にも挑戦してみないか？」`;
      const acceptSub = await showConfirmModal(
        "🛡️ サブポジション挑戦の提案",
        `${reasonTxt}\n※本職を維持したままサブポジ【${SUB_POS_SHORT_NAMES[candKey] || candName}】を追加（能力低下なし）`,
        `🛡️ 【${candName}】に挑戦する（信頼度+4）`,
        `💬 本職【${player.posName}】に専念する`
      );
      if (acceptSub) {
        if (!Array.isArray(player.subPositions)) player.subPositions = [];
        if (!player.subPositions.includes(candKey)) player.subPositions.push(candKey);
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
        recordCareerHighlight(`🛡️ 首脳陣の提案を受け入れサブポジション【${candName}】を習得（${formatPlayerPosWithSub(player)}）。`);
        monthLog += `<span style="color: #0d9488; font-weight: bold;">🛡️【サブポジ習得】首脳陣の提案で【${candName}】のサブポジションを習得しました！（${formatPlayerPosWithSub(player)} / 信頼度+4）</span><br>`;
      } else {
        player.subPosOfferCooldownYears = 2;
        monthLog += `<span style="color: #64748b;">💬【本職専念】サブポジション打診を丁重に断り、本職（${player.posName}）での勝負にこだわりました（サブポジ打診は2年間見送り）。</span><br>`;
      }
    }
  }

  if (injuryLogArr.length > 0) monthLog += `<span style="color: #e53e3e; font-weight: bold;">【アクシデント】 ${injuryLogArr.join(" / ")}</span><br>`;
  if (monthUp > 0 || monthDown > 0) {
    monthLog += `【能力変化】 <span style="color: #2f855a;">上昇: ${monthUp}回</span>`;
    if (monthDown > 0) monthLog += ` / <span style="color: #c53030;">衰え: ${monthDown}回</span>`;
    monthLog += `<br>`;
  }

  if (!skipEvent && player.leagueMode === "NPB" && !player.isIkusei && !player._farmKingWallDone && (player.proYear || 1) >= 4 && (player.proYear || 1) <= 7 && currentMonth >= 7 && currentMonth <= 9 && (player.injuryGamesLeft || 0) === 0 && (player.rehabGamesLeft || 0) === 0) {
    const c1Wall = player.current1 || {};
    const c2Wall = player.current2 || {};
    let isFarmKingStats = false;
    let notEstablished1st = false;
    let farmKingSummary = "";
    if (isP) {
      const era2W = parseFloat(calcPitcherRates(c2Wall).era);
      isFarmKingStats = (c2Wall.ipOuts || 0) >= 60 && !isNaN(era2W) && era2W <= 2.10;
      notEstablished1st = (c1Wall.ipOuts || 0) < 75 && (c1Wall.g || 0) < 18 && ((player.career1?.ipOuts || 0) < 450 || (c1Wall.g || 0) < 12);
      farmKingSummary = `2軍 ${formatInnings(c2Wall.ipOuts || 0)}回 防御率${isNaN(era2W) ? "-.--" : era2W.toFixed(2)}`;
    } else {
      const r2W = calcRates(c2Wall);
      const avg2W = parseFloat(r2W.avg) || 0;
      const ops2W = parseFloat(r2W.ops) || 0;
      isFarmKingStats = (c2Wall.ab || 0) >= 80 && avg2W >= 0.320 && ops2W >= 0.850;
      notEstablished1st = (c1Wall.ab || 0) < 100 && (c1Wall.g || 0) < 40 && ((player.career1?.ab || 0) < 600 || (c1Wall.g || 0) < 25);
      farmKingSummary = `2軍 打率${r2W.avg} ${c2Wall.hr || 0}本 OPS ${r2W.ops}`;
    }

    if (isFarmKingStats && notEstablished1st) {
      player._farmKingWallDone = true;
      const wallChoice = await triggerEvent({
        title: "👑 【2軍の帝王（4A選手）の壁】",
        text: `プロ${player.proYear}年目・中堅の域に入り、今季のファームでは無双級の成績（${farmKingSummary}）を残しています。\nしかし、1軍の壁を破りきれないまま「2軍の帝王」と呼ばれ始めています。\n\nこの停滞を打ち破るため、どのようなアプローチを選びますか？`,
        choices: [
          { label: "🔥 1軍の球威・配球に合わせるためフォームを大改造する", value: "reform" },
          { label: "🧤 1軍ベンチ枠を狙ってユーティリティ／リリーフ適性を磨く", value: "utility" },
          { label: "🛡️ 今のスタイルを貫き、1軍のチャンスを待つ", value: "stay" }
        ]
      });

      const sW = player.stats || {};
      const applyStatDeltaW = (key, delta) => {
        if (typeof sW[key] !== "number") return 0;
        const before = sW[key];
        const after = Math.max(Math.min(15, before), Math.min(100, before + delta));
        sW[key] = after;
        if (player.potentials && typeof player.potentials[key] === "number" && after > player.potentials[key]) {
          player.potentials[key] = Math.min(100, after);
        }
        return after - before;
      };

      let wallResultText = "";
      let wallOutcome = "SUCCESS";
      if (wallChoice === "reform") {
        if (Math.random() < 0.62) {
          if (isP) {
            applyStatDeltaW("velocity", 5);
            applyStatDeltaW("breaking", 4);
            applyStatDeltaW("control", 2);
            wallResultText = "【大成功】1軍の打者を押し込む新フォームが噛み合い、球威と変化球が劇的に進化！（球速+5 / 変化+4 / 制球+2 / 監督信頼+6）";
          } else {
            applyStatDeltaW("contact", 5);
            applyStatDeltaW("power", 5);
            applyStatDeltaW("eye", 3);
            wallResultText = "【大成功】1軍投手の直球と配球に振り負けないスイングを習得！（ミート+5 / パワー+5 / 選球眼+3 / 監督信頼+6）";
          }
          player.managerTrust = Math.min(100, (player.managerTrust || 50) + 6);
          player.conditionIdx = Math.max(0, (player.conditionIdx ?? 2) - 1);
          if (typeof recordCareerHighlight === "function") {
            recordCareerHighlight("👑 「2軍の帝王」の壁を破るためフォーム大改造を敢行し、1軍仕様へ覚醒！");
          }
          if (typeof recordSeasonHighlight === "function") {
            recordSeasonHighlight("「2軍の帝王」の壁を破りフォーム大改造で覚醒", { month: currentMonth, priority: "S", type: "awakening" });
          }
        } else {
          wallOutcome = "FAIL";
          if (isP) {
            applyStatDeltaW("control", -2);
            wallResultText = "【失敗】フォーム改造がしっくり来ず、一時的な不振に陥った…（制球-2 / 調子低下 / 監督信頼-2）";
          } else {
            applyStatDeltaW("contact", -2);
            wallResultText = "【失敗】フォームを崩してしまい、一時的な打撃不振に陥った…（ミート-2 / 調子低下 / 監督信頼-2）";
          }
          player.managerTrust = Math.max(0, (player.managerTrust || 50) - 2);
          const maxCond = typeof conditionData !== "undefined" ? conditionData.length - 1 : 4;
          player.conditionIdx = Math.min(maxCond, (player.conditionIdx ?? 2) + 2);
        }
      } else if (wallChoice === "utility") {
        player._farmKingPromoBonus = 5;
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 4);
        if (isP) {
          applyStatDeltaW("recovery", 5);
          applyStatDeltaW("breaking", 2);
          applyStatDeltaW("control", 2);
          let roleTxt = "";
          if ((player.pitcherRole || "SP") === "SP") {
            player.pitcherRole = "RP";
            player.posKey = "RP";
            if (typeof posData !== "undefined" && posData.RP) player.posName = posData.RP.name;
            roleTxt = "・リリーフ（中継ぎ）適性強化";
          }
          wallResultText = `【成功】ブルペンでの連投・緊急登板に耐える調整法を確立${roleTxt}！（回復+5 / 変化+2 / 制球+2 / 監督信頼+4 / 1軍昇格判定ボーナス）`;
        } else {
          applyStatDeltaW("defense", 4);
          applyStatDeltaW("speed", 2);
          let subAddedTxt = "";
          if (typeof getSubPositions === "function" && typeof getRelatedSubPositionCandidates === "function" && getSubPositions(player).length < (typeof getMaxSubPositionSlots === "function" ? getMaxSubPositionSlots(player) : 3)) {
            const curSubsW = getSubPositions(player);
            const candsW = getRelatedSubPositionCandidates(player.posKey).filter(k => k !== player.posKey && !curSubsW.includes(k));
            if (candsW.length > 0) {
              const pickedSub = candsW[Math.floor(Math.random() * candsW.length)];
              if (!Array.isArray(player.subPositions)) player.subPositions = [];
              if (!player.subPositions.includes(pickedSub)) player.subPositions.push(pickedSub);
              const pickedSubName = (typeof posData !== "undefined" && posData[pickedSub]?.name) ? posData[pickedSub].name : pickedSub;
              subAddedTxt = `＋サブポジ【${pickedSubName}】習得`;
            }
          }
          wallResultText = `【成功】1軍ベンチ枠を勝ち取るため守備力とユーティリティ性を強化${subAddedTxt}！（守備+4 / 走力+2 / 監督信頼+4 / 1軍昇格判定ボーナス）`;
        }
        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight("🧤 「2軍の帝王」から脱却すべく、ユーティリティ／リリーフ適性を磨き1軍ベンチ枠を狙う。");
        }
      } else {
        if (isP) {
          applyStatDeltaW("control", 2);
          applyStatDeltaW("stamina", 2);
          applyStatDeltaW("breaking", 1);
          wallResultText = "【堅実成長】自分の投球スタイルを信じ、精度と安定感を地道に底上げした。（制球+2 / スタミナ+2 / 変化+1 / 監督信頼+2）";
        } else {
          applyStatDeltaW("contact", 2);
          applyStatDeltaW("eye", 2);
          applyStatDeltaW("power", 1);
          wallResultText = "【堅実成長】自分の打撃スタイルを貫き、1軍のチャンスに備えて精度を高めた。（ミート+2 / 選球眼+2 / パワー+1 / 監督信頼+2）";
        }
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 2);
        player.conditionIdx = Math.min(player.conditionIdx ?? 2, 2);
      }

      if (typeof isFastForwardMode !== "undefined" && isFastForwardMode && typeof pushGameToast === "function") {
        pushGameToast("👑 2軍の帝王の壁", wallResultText);
      } else {
        await showEventResultModal("👑 【2軍の帝王の壁】", wallResultText, wallOutcome);
      }
      monthLog = `<div style="background:#fefce8; color:#854d0e; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #ca8a04;"><b>👑 【2軍の帝王の壁】</b><br>${wallResultText}</div>` + monthLog;
    }
  }

  if (currentMonth >= 5 && currentMonth <= 8 && typeof maybeTriggerUnderdogAwakening === "function") {
    const midAwakeRes = await maybeTriggerUnderdogAwakening("MID_SEASON");
    if (midAwakeRes && midAwakeRes.triggered && midAwakeRes.logHtml) {
      monthLog = midAwakeRes.logHtml + monthLog;
    }
  }

  if (!player._hiddenPotentialRevealed && (player.hiddenPotential === "GEM" || player.hiddenPotential === "SUPER_GEM") && typeof revealHiddenPotentialIfEligible === "function") {
    const c1Rev = player.current1 || {};
    let isStarBreakoutRev = Boolean(player.selectedAllStarThisYear);
    if (!isStarBreakoutRev) {
      if (isP) {
        const eraRev = parseFloat(calcPitcherRates(c1Rev).era);
        isStarBreakoutRev = !isNaN(eraRev) && (((c1Rev.ipOuts || 0) >= 120 && eraRev <= 2.95) || ((c1Rev.g || 0) >= 24 && eraRev <= 2.40));
      } else {
        const rRev = calcRates(c1Rev);
        const avgRev = parseFloat(rRev.avg) || 0;
        const opsRev = parseFloat(rRev.ops) || 0;
        isStarBreakoutRev = (c1Rev.ab || 0) >= 120 && (avgRev >= 0.285 || opsRev >= 0.800 || (c1Rev.hr || 0) >= 12);
      }
    }
    if (isStarBreakoutRev) {
      const revInfo = revealHiddenPotentialIfEligible(player, "PERFORMANCE");
      if (revInfo && revInfo.logHtml) {
        monthLog = revInfo.logHtml + monthLog;
      }
    }
  }

  if (!skipEvent && !(typeof shouldSkipInFastForward === "function" && shouldSkipInFastForward("routine_month_popup")) && (player.injuryGamesLeft || 0) < 20 && (player.rehabGamesLeft || 0) === 0 && Math.random() < 0.3) {
    const evPool = buildSeasonEventPool();
    const pickedEv = pickSeasonEventFromPool(evPool);
    if (pickedEv) {
      const ev = formatEventForRole(pickedEv);
      const resultLog = await triggerEvent(ev);
      await showEventResultModal(ev.title, resultLog);
      monthLog += `<hr style="border:none; border-top:1px dashed #cbd5e0; margin:10px 0;">`;
      monthLog += `<span style="color:#805ad5; font-weight:bold;">🔔 【決断】${ev.title}</span><br>➔ ${resultLog}<br>`;
    }
  }

  const naturalSlumpLog = tryTriggerNaturalSeasonSlump();
  if (naturalSlumpLog) monthLog += naturalSlumpLog;

  monthLog += `</div>`;

  if (prevTeamG < 60 && player.current1.teamG >= 60 && player.leagueMode === "CPBL") {
    const curCpblTeamName = getTeamInfo(player.teamKey)?.name || "現球団";
    const firstHalfWinProb = Math.max(0.14, Math.min(0.45, 0.20 + (player.managerTrust - 50) * 0.002 + ((player.current1.g || 0) >= 35 ? 0.08 : 0)));
    if (Math.random() < firstHalfWinProb) {
      player.cpblFirstHalfWon = true;
      player.lateSeasonTeamState = "CPBL_FIRST_HALF_CLINCHED";
      monthLog = `<div style="background:#fffbeb; color:#92400e; padding:10px; border-radius:6px; margin:8px 0; border-left:4px solid #f59e0b;"><b>🏆【CPBL 前期優勝決定（60試合）】</b> ${curCpblTeamName}が前期優勝を飾りプレーオフ進出が確定！後期シーズンはプレーオフへ向けた主力温存と若手起用が増加します。</div>` + monthLog;
    } else {
      player.cpblFirstHalfWon = false;
      monthLog = `<div style="background:#f8fafc; color:#334155; padding:8px 10px; border-radius:6px; margin:8px 0; border-left:4px solid #64748b;"><b>📊【CPBL 前期終了（60試合）】</b> ${curCpblTeamName}は前期優勝を逃しましたが、後期60試合で半期優勝を掴めば台湾シリーズ進出の道が開けます！</div>` + monthLog;
    }
  }

  // 7月末・シーズン途中トレード期限（NPB・KBO・CPBL / 育成・韓国兵役服務中は除外）
  const isHealthyForTrade = (player.injuryGamesLeft || 0) < 15 && (player.rehabGamesLeft || 0) === 0;
  const isKboMilServingTrade = typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR"
    && (player.militaryStatus === "SANGMU" || player.militaryStatus === "ACTIVE_DUTY");
  const isContractTradeOk = player.contractYearsLeft === 0 || (Boolean(player.tradeRequested) && (player.contractYearsLeft || 0) <= 1);
  if (isHealthyForTrade && !isKboMilServingTrade && !player.isIkusei && isContractTradeOk && (player.proYear || 1) >= 2 && !player.hasDomesticFA) {
    const npbTrRankTier = player.leagueMode === "NPB" && typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(player).tier : "";
    const isNpbMainstayProtected = !player.tradeRequested && player.leagueMode === "NPB" && (npbTrRankTier === "SS" || npbTrRankTier === "S" || (player.salary || 0) >= 15000);
    const isNpbMidWindow = !isNpbMainstayProtected && player.leagueMode === "NPB" && prevTeamG < 96 && player.current1.teamG >= 96;
    const isKboMidWindow = player.leagueMode === "KBO" && prevTeamG < 96 && player.current1.teamG >= 96;
    const isCpblMidWindow = player.leagueMode === "CPBL" && prevTeamG < 86 && player.current1.teamG >= 86;
    if (isNpbMidWindow || isKboMidWindow || isCpblMidWindow) {
      const ovrTr = getPlayerOvr(player);
      const isSpMidTr = Boolean(player.isPitcher) && (player.pitcherRole || "SP") === "SP";
      const mainTrG = isSpMidTr ? 11 : 45;
      const lowUseTrG = isSpMidTr ? 6 : 30;
      const isMainTr = ovrTr >= 60 || (player.current1?.g || 0) >= mainTrG;
      let midTrProb = 0;
      if (isNpbMidWindow) {
        const lowUseGoodFarm = (player.current1?.g || 0) < lowUseTrG && (player.salary || 0) <= 5000;
        midTrProb = isMainTr ? (0.004 + Math.random() * 0.008) : (lowUseGoodFarm ? (0.02 + Math.random() * 0.035) : 0.018);
      } else if (isKboMidWindow) {
        midTrProb = isMainTr ? (0.02 + Math.random() * 0.03) : (0.06 + Math.random() * 0.06);
      } else {
        midTrProb = isMainTr ? (0.005 + Math.random() * 0.005) : (0.01 + Math.random() * 0.02);
      }
      if (player.tradeRequested) {
        midTrProb *= 3.0;
      }
      midTrProb *= getTradeOrActiveDraftRateMultiplier(false);
      if (player.tradeRequested) {
        midTrProb = Math.min(0.50, midTrProb);
      }
      if (Math.random() < midTrProb) {
        const poolTr = player.leagueMode === "NPB" ? teamsData : (player.leagueMode === "KBO" ? kboTeamsData : cpblTeamsData);
        const availableTeams = Object.keys(poolTr).filter(t => t !== player.teamKey);
        const newTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
        const oldTeamName = poolTr[player.teamKey]?.name || "現球団";
        const newTeamName = poolTr[newTeamKey]?.name || "新球団";
        const isContenderNeed = ovrTr >= 58;
        const isCashTradeMid = ovrTr < 62 && (player.salary || 0) < 8000 && Math.random() < 0.28;

        recordMidSeasonTransferStint(player.teamKey, player.leagueMode, isCashTradeMid ? "金銭トレード" : "トレード");
        player.teamKey = newTeamKey;
        player.tradeRequested = false;
        if (player.leagueMode === "NPB") player.tradedToNpbBeforeJulyThisYear = true;
        recordPlayerTeamMove(true, false);
        player.rivalRating = isContenderNeed ? Math.round(46 + Math.random() * 10) : generateRivalRating(false);
        player.managerTrust = isContenderNeed ? 66 : 56;
        if (typeof updateUI === "function") updateUI();

        const tradeTitle = isCashTradeMid
          ? `💵 【${player.leagueMode} トレード期限】金銭トレード成立！`
          : `🔄 【${player.leagueMode} トレード期限】緊急トレード！`;
        const tradeMsg = isCashTradeMid
          ? `交換要員なしの緊急補強枠として【金銭トレード】が成立し、${oldTeamName}から【${newTeamName}】へシーズン途中移籍することになりました！\n新天地での1軍定着・活躍を目指します。`
          : (isContenderNeed
            ? `優勝争いに向けた緊急補強として、${oldTeamName}から【${newTeamName}】へのシーズン途中トレードが電撃成立しました！`
            : `出場機会と新天地での活躍を求め、${oldTeamName}から【${newTeamName}】への期限前トレードが決定しました！`);
        if (typeof recordCareerHighlight === "function") {
          recordCareerHighlight(
            isCashTradeMid
              ? `💵 金銭トレードにより${oldTeamName}から${newTeamName}へシーズン途中移籍。`
              : `🔄 トレードにより${oldTeamName}から${newTeamName}へシーズン途中移籍。`
          );
        }
        await handleSeasonNotificationByPolicy(
          "career_milestone_major",
          { title: tradeTitle, text: tradeMsg, btn: "新天地へ合流する！" },
          skipEvent,
          { month: currentMonth, text: `${isCashTradeMid ? "金銭トレード" : "トレード"}で${newTeamName}へ途中移籍`, priority: "S", type: "promotion" }
        );
        monthLog = isCashTradeMid
          ? `<div style="background: #fffbeb; color: #92400e; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #d97706;"><b>💵 【金銭トレード（シーズン途中）】</b> ${tradeMsg}</div>` + monthLog
          : `<div style="background: #fffaf0; color: #744210; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #dd6b20;"><b>🔄 【シーズン途中トレード】</b> ${tradeMsg}</div>` + monthLog;
      }
    }
  }

  // 7月末・MLBトレード・デッドライン（買い手⇔売り手構造：売り手主力→優勝争い球団 / 買い手マイナー有望株→再建球団）
  if (isHealthyForTrade && prevTeamG < 108 && player.current1.teamG >= 108 && player.leagueMode === "MLB") {
    const myTmMeta = mlbTeamsData[player.teamKey] || {};
    const myStr = myTmMeta.teamStrength || 4;
    const myTmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: myStr <= 3 ? "SELLER" : "BUYER", marketTier: "MID" };
    if (player.mlbRosterStatus === "MAJOR") {
      const isSellerTeam = myTmProf.phase === "SELLER" || (myTmProf.phase === "BALANCED" && (player.lastTeamRank || 4) >= 4);
      const isGoodForRental = (function () {
        if (player.isPitcher) {
          const e = parseFloat(calcPitcherRates(player.current1 || {}).era);
          return !isNaN(e) && e <= 3.60 && ((player.current1?.ipOuts || 0) >= 120 || (player.current1?.g || 0) >= 25);
        }
        const o = parseFloat(calcRates(player.current1 || {}).ops) || 0;
        return o >= 0.760 && (player.current1?.ab || 0) >= 150;
      })();
      let mlbDeadlineProb = myTmProf.phase === "SELLER" ? 0.24 : (isSellerTeam ? 0.14 : 0.03);
      if (player.contractYearsLeft <= 1) mlbDeadlineProb += (isSellerTeam && isGoodForRental) ? 0.42 : 0.08;
      if (myTmProf.marketTier === "SMALL" && (player.salary || 0) >= 55000 && (player.contractYearsLeft || 1) <= 2) {
        mlbDeadlineProb += 0.14; // スモールマーケット球団は年俸高騰中の主力をデッドラインで現金化・放出
      }
      // 超大型FA移籍1年目や長期契約中（残3年以上）の現役MVP級看板選手は、トレード志願がない限り7月即放出を強く抑制
      const mlbCurSal = player.mlbMajorSalary || player.salary || 0;
      const isLongMultiMlb = Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 3);
      const isMegaFaFirstYearMlb = isLongMultiMlb && mlbCurSal >= 150000 && (
        (player.mlbContractElapsedYears || 0) <= 1 ||
        player._faJoinedCurrentTeamKey === ("MLB:" + player.teamKey) && (player.teamTenure || 0) <= 1
      );
      const isMvpCaliberSeasonMlb = (function () {
        if (player.isPitcher) {
          const e = parseFloat(calcPitcherRates(player.current1 || {}).era);
          return !isNaN(e) && e <= 2.35 && ((player.current1?.ipOuts || 0) >= 150 || (player.current1?.sv || 0) >= 22);
        }
        const o = parseFloat(calcRates(player.current1 || {}).ops) || 0;
        return o >= 0.960 && (player.current1?.ab || 0) >= 150;
      })();
      if (!player.tradeRequested) {
        if (isMegaFaFirstYearMlb) {
          mlbDeadlineProb = 0;
        } else if (isLongMultiMlb && (isMvpCaliberSeasonMlb || (mlbCurSal >= 300000 && isGoodForRental))) {
          mlbDeadlineProb *= 0.12;
        }
      }
      if (isSellerTeam && Math.random() < mlbDeadlineProb) {
        const phaseBuyers = Object.keys(mlbTeamsData).filter(t => t !== player.teamKey && (typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(t, player).phase === "BUYER" : (mlbTeamsData[t].teamStrength || 4) >= 4));
        const contenders = phaseBuyers.length > 0 ? phaseBuyers : Object.keys(mlbTeamsData).filter(t => t !== player.teamKey && (mlbTeamsData[t].teamStrength || 4) >= 4);
        const availableMlbTeams = contenders.length > 0 ? contenders : Object.keys(mlbTeamsData).filter(t => t !== player.teamKey);
        const isHighSalTrade = (player.mlbMajorSalary || player.salary || 0) >= 250000;
        const newTeamKey = typeof pickMlbTradeBuyerTeam === "function"
          ? pickMlbTradeBuyerTeam(player, availableMlbTeams, isHighSalTrade)
          : availableMlbTeams[Math.floor(Math.random() * availableMlbTeams.length)];
        const oldTeamName = getTeamInfo(player.teamKey).name;
        const newTeamName = mlbTeamsData[newTeamKey].name;
        const tradeFin = typeof evaluateMlbTradeFinancials === "function"
          ? evaluateMlbTradeFinancials(player, player.teamKey, newTeamKey, true)
          : { isRental: (player.contractYearsLeft || 0) <= 1, retentionPct: 0, retainedTotal: 0, waiverBonus: 20000, waiverAcceptProb: 0.72 };
        const vetoInfo = hasMlbTradeVetoRight(player, newTeamKey);
        let vetoed = false;
        let receivedWaiverBonus = 0;

        const dealDetailLines = [];
        if (tradeFin.isRental) {
          dealDetailLines.push("⏳ 形態：純レンタル移籍（今季終了後に完全FA／途中移籍のためQO対象外）");
        }
        if (tradeFin.retentionPct > 0) {
          dealDetailLines.push(`💵 年俸負担：${oldTeamName}が残年俸の${tradeFin.retentionPct}%（計${formatMoney(tradeFin.retainedTotal)}円）を現金負担（※あなたの契約年俸は満額保証）`);
        }
        const dealDetailBlock = dealDetailLines.length > 0 ? `\n\n${dealDetailLines.join("\n")}` : "";

        if (vetoInfo.canVeto) {
          const vetoDecision = await triggerEvent({
            title: "🚨 【MLB 7月末トレード・デッドライン】電撃トレード打診と拒否権",
            policyKey: "career_milestone_major",
            forceShow: true,
            text: `売り手に回った${oldTeamName}フロントが再建へ舵を切り、プレーオフ優勝争いを繰り広げる買い手球団【${newTeamName}】への電撃トレードを通告してきました！${dealDetailBlock}\n\nしかし、あなたは【${vetoInfo.reason}】を保有しているため、このトレードを拒否、または移籍ボーナスを条件に破棄交渉する権利があります。`,
            choices: [
              { label: `✈️ トレードを受け入れ、優勝を狙う【${newTeamName}】へ移籍する`, value: "accept" },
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
              recordCareerHighlight(`💬 MLBトレード期限の${newTeamName}移籍打診で拒否権破棄ボーナス（${formatMoney(tradeFin.waiverBonus)}円）を要求するも条件合意に至らず破談、${oldTeamName}残留。`);
              await showAlertModal(
                "💬 【NTC破棄交渉決裂】トレード破談・残留",
                `【${newTeamName}】および${oldTeamName}フロントとの間で、移籍ボーナス（${formatMoney(tradeFin.waiverBonus)}円）の条件が折り合わず、トレードは破談となりました。\nこのまま${oldTeamName}に残留して後半戦を戦います。`,
                "了解",
                { policyKey: "career_milestone_major", forceShow: true }
              );
              monthLog = `<div style="background: #ebf8ff; color: #2b6cb0; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #3182ce;"><b>💬 【NTC破棄交渉決裂・残留】</b> 【${newTeamName}】とのトレード打診で移籍ボーナスを要求しましたが合意に至らず破談、${oldTeamName}に残留しました。</div>` + monthLog;
            }
          } else if (vetoDecision === "veto") {
            vetoed = true;
            player.fanSupport = Math.min(100, (player.fanSupport || 50) + 6);
            player.managerTrust = Math.max(20, (player.managerTrust || 50) - 5);
            recordCareerHighlight(`🛡️ MLBトレード・デッドラインでの${newTeamName}移籍打診に対し、${vetoInfo.reason}を行使して${oldTeamName}残留を貫く。`);
            monthLog = `<div style="background: #ebf8ff; color: #2b6cb0; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #3182ce;"><b>🛡️ 【MLB トレード拒否権行使】</b> 7月末のトレード期限で【${newTeamName}】への移籍が打診されましたが、<b>${vetoInfo.reason}</b>を行使して${oldTeamName}への残留を貫きました！（ファン支持率UP / 球団関係やや緊張）</div>` + monthLog;
          }
        }

        if (!vetoed) {
          recordMidSeasonTransferStint(player.teamKey, player.leagueMode, tradeFin.isRental ? "トレード期限レンタル移籍" : "トレード期限移籍");
          player.teamKey = newTeamKey;
          player.tradedMidSeasonThisYear = true;
          player.mlbSameTeamYears = 0;
          recordPlayerTeamMove(false, false);
          player.rivalRating = generateRivalRating(true);
          player.managerTrust = Math.max(58, (player.managerTrust || 55) + (vetoInfo.canVeto && receivedWaiverBonus === 0 ? 3 : 0));
          if (typeof updateUI === "function") updateUI();
          const bonusNote = receivedWaiverBonus > 0 ? `\n💰 拒否権破棄の条件として、移籍ボーナス【${formatMoney(receivedWaiverBonus)}円】を獲得しました！` : "";
          const limitedBypassNote = (!vetoInfo.canVeto && vetoInfo.type === "LIMITED_NTC") ? `\n※限定NTCを保有していましたが、【${newTeamName}】は10球団拒否リスト外のため移籍が成立しました。` : "";
          const deadlineMsg = `7月末のトレード・デッドライン直前、売り手に回った${oldTeamName}から、ワールドシリーズ制覇を狙う買い手球団【${newTeamName}】へ電撃${tradeFin.isRental ? "レンタル" : ""}トレード移籍が決まりました！${dealDetailBlock}${bonusNote}${limitedBypassNote}`;
          const hlTags = [
            tradeFin.isRental ? "純レンタル" : "",
            tradeFin.retentionPct > 0 ? `旧球団年俸${tradeFin.retentionPct}%負担` : "",
            receivedWaiverBonus > 0 ? `NTC破棄ボーナス${formatMoney(receivedWaiverBonus)}円` : ""
          ].filter(Boolean);
          const hlSuffix = hlTags.length > 0 ? `（${hlTags.join("／")}）` : "";
          recordCareerHighlight(`✈️ MLB 7月末トレード・デッドラインで${oldTeamName}から${newTeamName}へ電撃移籍${hlSuffix}。`);
          await handleSeasonNotificationByPolicy(
            "career_milestone_major",
            { title: tradeFin.isRental ? "✈️ 【MLB 7月末トレード期限】純レンタルで優勝争いへ！" : "✈️ 【MLB 7月末トレード・デッドライン】電撃移籍！", text: deadlineMsg, btn: "優勝争いへ加わる！" },
            skipEvent,
            { month: currentMonth, text: `7月末トレードで${newTeamName}へ電撃移籍${hlSuffix}`, priority: "S", type: "promotion" }
          );
          monthLog = `<div style="background: #fffaf0; color: #744210; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #dd6b20;"><b>✈️ 【MLB トレード・デッドライン】</b> ${deadlineMsg.replace(/\n/g, "<br>")}</div>` + monthLog;
        }
      }
    } else if (player.mlbRosterStatus === "MINORS") {
      const mLvlTr = getMlbMinorLevel(player);
      const isBuyerTeam = myTmProf.phase === "BUYER" || (myTmProf.phase === "BALANCED" && (player.lastTeamRank || 4) <= 2);
      const trKeys = getStatKeys(player.isPitcher);
      const avgTr = trKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / trKeys.length;
      const minorDeadlineProb = myTmProf.phase === "BUYER" ? 0.30 : 0.20;
      if (isBuyerTeam && (mLvlTr === "2A" || mLvlTr === "3A") && (player.age || 25) <= 25 && avgTr >= 52 && Math.random() < minorDeadlineProb) {
        const phaseSellers = Object.keys(mlbTeamsData).filter(t => t !== player.teamKey && (typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(t, player).phase === "SELLER" : (mlbTeamsData[t].teamStrength || 4) <= 3));
        const sellers = phaseSellers.length > 0 ? phaseSellers : Object.keys(mlbTeamsData).filter(t => t !== player.teamKey && (mlbTeamsData[t].teamStrength || 4) <= 3);
        const sellerPool = sellers.length > 0 ? sellers : Object.keys(mlbTeamsData).filter(t => t !== player.teamKey);
        const newTeamKey = sellerPool[Math.floor(Math.random() * sellerPool.length)];
        const oldTeamName = getTeamInfo(player.teamKey).name;
        const newTeamName = mlbTeamsData[newTeamKey].name;
        recordMidSeasonTransferStint(player.teamKey, player.leagueMode, "トレード期限移籍");
        player.teamKey = newTeamKey;
        player.tradedMidSeasonThisYear = true;
        player.mlbSameTeamYears = 0;
        recordPlayerTeamMove(false, false);
        player.rivalRating = Math.round(54 + Math.random() * 10); // 再建球団では層が薄く昇格チャンス拡大
        player.managerTrust = Math.max(64, (player.managerTrust || 50) + 8);
        if (typeof updateUI === "function") updateUI();
        const prospMsg = `優勝争い中の${oldTeamName}が他球団のエース級戦力を獲得するための【交換要員（プロスペクト）】として、再建中の【${newTeamName}】へトレード移籍が決まりました！\n※再建球団ではライバルが少なく、メジャー昇格のチャンスが大きく広がります！`;
        recordCareerHighlight(`🔄 7月末トレード・デッドラインにて、優勝争いの${oldTeamName}から交換要員として${newTeamName}傘下へ移籍。`);
        await handleSeasonNotificationByPolicy(
          "career_milestone_major",
          { title: "🔄 【7月末トレード】プロスペクト交換要員として移籍！", text: prospMsg, btn: "新天地で昇格を掴む！" },
          skipEvent,
          { month: currentMonth, text: `トレード期限で${newTeamName}傘下へ移籍`, priority: "S", type: "promotion" }
        );
        monthLog = `<div style="background: #ebf8ff; color: #1e40af; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #2563eb;"><b>🔄 【7月末トレード（有望株移籍）】</b> ${prospMsg}</div>` + monthLog;
      }
    }
  }

  // シーズン途中のライバル圧力（新外国人緊急補強・有望株台頭）
  if (!skipEvent && player.proYear >= 2 && !player.isIkusei && !player.midSeasonRivalCheckedThisYear && player.current1.teamG >= 45 && player.current1.teamG <= 115) {
    const curRankTier = getPlayerRankInfo(player).tier;
    let rankRivalMult = (curRankTier === "SS" || curRankTier === "S")
      ? ((player.age < 32 && (player.managerTrust || 50) >= 70) ? 0.12 : 0.45)
      : (curRankTier === "A" ? 0.75 : 1.35);
    if (player.age >= 32) rankRivalMult = Math.max(0.85, rankRivalMult);
    const midRivalChance = (((player.lastTeamRank || 3) >= 4 || player.age >= 30) ? 0.05 : 0.025) * rankRivalMult;
    if (Math.random() < midRivalChance) {
      player.midSeasonRivalCheckedThisYear = true;
      const isMLB = player.leagueMode === "MLB";
      const maxCap = isMLB ? 84 : 78;
      const beforeR = player.rivalRating || (isMLB ? 68 : 54);
      const isForeign = !isMLB && Math.random() < 0.65;
      const jump = isForeign ? (7 + Math.floor(Math.random() * 5)) : (5 + Math.floor(Math.random() * 5));
      player.rivalRating = Math.min(maxCap, Math.max(beforeR + 4, (isForeign ? 65 : 61) + Math.floor(Math.random() * 6), beforeR + jump));
      player.managerTrust = Math.max(20, (player.managerTrust || 50) - 5);
      const rTitle = isForeign ? "🚨 球団ニュース：大型助っ人外国人緊急補強！" : "⚡ チーム内競争激化：若手有望株が1軍昇格！";
      const rMsg = isForeign
        ? `打線／投手陣のテコ入れとして、同ポジション（${player.posName}）の年俸3億円クラスの新外国人選手を緊急補強しました！\n定位置争いが一気に厳しくなります（ライバル評価 ${beforeR} → ${player.rivalRating}）。`
        : `2軍で無双していた同ポジション（${player.posName}）の若手有望株が1軍に抜擢され、スタメン・ローテ枠を奪う勢いでアピールを続けています（ライバル評価 ${beforeR} → ${player.rivalRating}）。`;
      await showAlertModal(rTitle, rMsg, "競争に負けない！");
      monthLog = `<div style="background:#fff5f5; color:#9b2c2c; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #e53e3e;"><b>${rTitle}</b><br>${rMsg}</div>` + monthLog;
    }
  }
  
  if (!hadLateSeasonState) {
    const newLateState = ensureLateSeasonTeamState();
    if (newLateState === "CONTENDING") {
      monthLog += `<div style="background:#fffaf0; color:#9c4221; padding:6px 10px; border-radius:6px; margin:4px 0; border-left:4px solid #dd6b20;">🔥 <b>【終盤戦：優勝・ポストシーズン争い】</b>チームは上位争いの佳境へ突入！経験豊富な中堅・ベテラン重視の布陣で勝ちにいきます。</div>`;
    } else if (newLateState === "REBUILDING") {
      const rebuildMsg = player.leagueMode === "MLB"
        ? "ポストシーズン進出が厳しくなり、来季に向けて若手のメジャーテスト起用を積極化する方針に切り替わりました。"
        : "Bクラスが濃厚となり、来季に向けて若手の1軍テスト起用を積極化する方針に切り替わりました。";
      monthLog += `<div style="background:#f0fff4; color:#276749; padding:6px 10px; border-radius:6px; margin:4px 0; border-left:4px solid #38a169;">🌱 <b>【終盤戦：消化試合・若手見極めモード】</b>${rebuildMsg}</div>`;
    }
  }
  document.getElementById("gameLog").innerHTML = monthLog + document.getElementById("gameLog").innerHTML;
  if (player.leagueMode === "NPB" && player.isIkusei) {
    const midPromo = checkMidSeasonIkuseiPromotion(player, player.current2, currentMonth);
    if (midPromo) {
      const midUniTxt = midPromo.restoredPreviousNumber
        ? `元背番号#${midPromo.newNumber}へ復帰`
        : `#${midPromo.oldNumber}→#${midPromo.newNumber}`;
      recordCareerHighlight(`🎉 ${currentMonth}月に支配下登録へ昇格（${midPromo.promoReasonTag || "【実力昇格】"}／${midUniTxt}）。`);
      if (typeof triggerCelebrationEffect === "function") {
        triggerCelebrationEffect("🎉 支配下登録昇格！");
      }
      const midPromoOpts = {
        phaseLabel: midPromo.promoReasonTag || "【2軍無双で実力昇格】",
        phaseIcon: "🎉",
        tone: "positive",
        summaryItems: [
          { label: "昇格ルート", value: midPromo.promoReasonTag || "【2軍無双で実力昇格】", tone: "positive" },
          { label: "背番号変更", value: `#${midPromo.oldNumber} ➔ #${midPromo.newNumber}`, tone: "special" },
          { label: "契約年俸", value: `${formatMoney(midPromo.newSalary)}円`, tone: "positive" }
        ]
      };
      await handleSeasonNotificationByPolicy(
        "career_milestone_major",
        { title: midPromo.title, text: midPromo.message, btn: "2桁背番号で躍動する！", extraOpts: midPromoOpts },
        skipEvent,
        { month: currentMonth, text: `支配下選手登録へ昇格（#${midPromo.newNumber}）`, priority: "S", type: "promotion" }
      );
      const promoHtml = `<div style="background:#f0fff4; color:#276749; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>${midPromo.title}</b><br>${midPromo.message}</div>`;
      document.getElementById("gameLog").innerHTML = promoHtml + document.getElementById("gameLog").innerHTML;
    }
  }
  const mlbRosterLog = await checkMLBRosterMovementMonthly(skipEvent);
  if (mlbRosterLog) {
    document.getElementById("gameLog").innerHTML = mlbRosterLog + document.getElementById("gameLog").innerHTML;
  }
  const buyout4ALog = await checkAsianBuyoutOfferFor4A(prevTeamG, skipEvent);
  if (buyout4ALog) document.getElementById("gameLog").innerHTML = buyout4ALog + document.getElementById("gameLog").innerHTML;
  const sepCallupLog = await checkMlbSeptemberCallup(prevTeamG, skipEvent);
  if (sepCallupLog) {
    document.getElementById("gameLog").innerHTML = sepCallupLog + document.getElementById("gameLog").innerHTML;
  }
  if (player.leagueMode === "MLB") {
    updateMLBSplitEffectiveSalary();
    if (player.current1.teamG >= 75 && player.current1.teamG < 162 && !player.nriOptOutCheckedThisYear) {
      await checkJuneMinorOptOut();
    }
  }
  const asianSlotLog = await checkAsianLeagueForeignSlotMidSeason(prevTeamG, skipEvent);
  if (asianSlotLog) {
    document.getElementById("gameLog").innerHTML = asianSlotLog + document.getElementById("gameLog").innerHTML;
  }
  const kboSubLog = await checkKboSubstituteForeigner(skipEvent);
  if (kboSubLog) {
    document.getElementById("gameLog").innerHTML = kboSubLog + document.getElementById("gameLog").innerHTML;
  }
  const curRankFloor = typeof player.hiddenRankScore === "number" ? Math.max(5, player.hiddenRankScore - 2) : null;
  updatePlayerRank(player, { latestStats1: player.current1, minScoreFloor: curRankFloor });
  checkMilestones(null, []);
  await checkAndNotifyChallenges(skipEvent);
  if (Array.isArray(player._pendingMonthStopAlerts) && player._pendingMonthStopAlerts.length > 0 && !skipEvent) {
    const mAlerts = [...player._pendingMonthStopAlerts];
    player._pendingMonthStopAlerts = [];
    for (const ma of mAlerts) {
      await showAlertModal(ma.title, ma.text, ma.btn || "確認する", { policyKey: ma.policyKey || "severe_injury", forceShow: true });
    }
  }
}

/**
 * KBO 代替外国人選手制度（全治6週間＝約35試合以上の離脱時に代替選手を獲得するリアル仕様）。
 */
async function checkKboSubstituteForeigner(skipEvent = false) {
  if (!player || player.leagueMode !== "KBO") return "";
  if (typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(player, "KBO")) return "";
  if (player.kboSubForeignCheckedThisYear) return "";
  if ((player.injuryGamesLeft || 0) < 35) return "";
  player.kboSubForeignCheckedThisYear = true;

  const teamName = getTeamInfo(player.teamKey).name;
  const beforeR = player.rivalRating || 54;
  player.rivalRating = Math.min(80, Math.max(beforeR + 5, 62 + Math.floor(Math.random() * 6)));
  player.managerTrust = Math.max(20, (player.managerTrust || 50) - 6);

  const isAsiaQuotaSub = player.kboSlotType === "ASIA_QUARTER";
  const subRuleLabel = isAsiaQuotaSub
    ? "代替アジアクォーター選手制度（月給上限2万ドル相当）"
    : "代替外国人選手制度（月給上限10万ドル）";
  const msg = `全治6週間以上の長期離脱に伴い、${teamName}はKBO規定の【${subRuleLabel}】を行使して新助っ人を緊急獲得しました！\n復帰後の枠争いが一気に厳しくなります（ライバル評価 ${beforeR} → ${player.rivalRating}）。`;
  if (!skipEvent) {
    await showAlertModal("🚨 【KBO】代替外国人選手の緊急獲得", msg, "回復して枠を奪い返す！");
  } else if (typeof queuePlaySeasonAlert === "function") {
    queuePlaySeasonAlert("🚨 【KBO】代替外国人選手の緊急獲得", msg, "回復して枠を奪い返す！");
  }
  recordCareerHighlight(`🏥 KBO長期離脱中に球団が代替外国人選手を獲得（枠争い激化）。`);
  return `<div style="background:#fff5f5; color:#9b2c2c; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #e53e3e;"><b>🚨 【KBO代替外国人選手制度】</b> ${msg}</div>`;
}

/**
 * KBO（7月頃）・CPBL（8/31登録期限）の外国人枠・ウェイバー見極めチェック。
 */
async function checkAsianLeagueForeignSlotMidSeason(prevTeamG, skipEvent = false) {
  if (!player || (player.leagueMode !== "KBO" && player.leagueMode !== "CPBL")) return "";
  if (typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(player, player.leagueMode)) return "";
  if (player.asianForeignSlotCheckedThisYear) return "";
  const isKBO = player.leagueMode === "KBO";
  const checkGame = isKBO ? 88 : 90;
  if (prevTeamG >= checkGame || (player.current1?.teamG || 0) < checkGame) return "";
  player.asianForeignSlotCheckedThisYear = true;

  if (!isKBO && player.isIkusei) {
    // CPBL育成洋將の831大限（8月31日最終登録期限）判定
    const curTeamNameIk = getTeamInfo(player.teamKey).name;
    const c2Ik = player.current2 || {};
    const ovrIk = typeof getEffectivePlayerOvr === "function" ? getEffectivePlayerOvr(player) : getPlayerOvr(player);
    let canPromoAt831 = ovrIk >= 55;
    if (!canPromoAt831) {
      if (player.isPitcher) {
        const era2 = parseFloat(calcPitcherRates(c2Ik).era);
        canPromoAt831 = (c2Ik.ipOuts || 0) >= 60 && !isNaN(era2) && era2 <= 3.10;
        if (!canPromoAt831 && typeof isTwoWayActive === "function" && isTwoWayActive(player) && typeof getTwoWayBatSeasonMetrics === "function") {
          const bat2Ik = getTwoWayBatSeasonMetrics(player, player.batCurrent2 || {});
          canPromoAt831 = bat2Ik.ab >= 60 && bat2Ik.ops >= 0.780;
        }
      } else {
        const ops2 = parseFloat(calcRates(c2Ik).ops) || 0;
        canPromoAt831 = (c2Ik.ab || 0) >= 60 && ops2 >= 0.780;
      }
    }
    if (canPromoAt831 && (player.injuryGamesLeft || 0) === 0) {
      const oldNum = player.uniformNumber;
      const newNum = Math.floor(Math.random() * 55) + 40;
      player.isIkusei = false;
      player.ikuseiType = "NONE";
      player.uniformNumber = newNum;
      player.salary = Math.max(850, player.salary || 850);
      player.managerTrust = Math.min(72, (player.managerTrust || 45) + 15);
      await handleSeasonNotificationByPolicy(
        "career_milestone_major",
        {
          title: "🎉 【831洋將大限】育成洋將 ➔ 正式外国人枠へ緊急昇格！",
          text: `8月31日のCPBL外国人最終登録期限直前、2軍での活躍が認められ【${curTeamNameIk}】の正式な外国人登録枠へ昇格しました！\n（背番号 ${oldNum} ➔ ${newNum} / 1軍出場解禁！）`,
          btn: "1軍のマウンド・打席へ！"
        },
        skipEvent,
        { month: 8, text: `CPBL正式外国人枠へ昇格（#${newNum}）`, priority: "S", type: "promotion" }
      );
      recordCareerHighlight(`🎉 CPBL 831期限直前に育成洋將から正式外国人枠へ昇格（${curTeamNameIk}・背番号${newNum}）。`);
      return `<span style="color:#0f766e; font-weight:bold;">🎉 【831洋將大限】 育成洋將から正式外国人登録枠へ昇格し、1軍出場が解禁されました！</span><br>`;
    } else {
      await handleSeasonNotificationByPolicy(
        "routine_roster_move",
        {
          title: "📋 【831洋將大限】育成洋將の正式登録見送り",
          text: `8月31日のCPBL外国人最終登録期限を迎えましたが、今回は正式登録枠への昇格が見送られました。\n規定により今季残り試合での1軍昇格・出場は不可となります（来季の昇格を目指し2軍で調整を続けます）。`,
          btn: "2軍で来季へ備える"
        },
        skipEvent,
        { month: 8, text: "CPBL 831期限での正式登録見送り", priority: "A", type: "negative" }
      );
      return `<span style="color:#b45309; font-weight:bold;">📋 【831洋將大限】 育成洋將の正式登録は見送られました（今季1軍出場不可）。</span><br>`;
    }
  }

  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) return "";

  const curTeamName = getTeamInfo(player.teamKey).name;
  const c1 = player.current1 || {};
  const isP = Boolean(player.isPitcher);
  const labelMode = isKBO ? "KBO" : "CPBL";
  const deadlineLabel = isKBO ? "7月外国人枠見極め" : "831外国人登録最終期限";

  let isSlumping = false;
  let isShining = false;
  let perfStr = "";

  const hasKboSubRisk = isKBO && Boolean(player.kboSubForeignCheckedThisYear);
  if (isP) {
    const era = parseFloat(calcPitcherRates(c1).era);
    const ipOuts = c1.ipOuts || 0;
    const g = c1.g || 0;
    perfStr = `${g}登板 ${formatInnings(ipOuts)}回 防御率${isNaN(era) ? "-.--" : era.toFixed(2)}`;
    const eraCutLine = isKBO ? (hasKboSubRisk ? 4.80 : 5.55) : 4.65;
    const trustCutP = isKBO ? (hasKboSubRisk ? 55 : 46) : 56;
    const cpblMeltdownP = !isKBO && !isNaN(era) && era >= 6.50 && ipOuts >= 27 && (player.managerTrust || 50) < 72;
    if ((g === 0 && (player.current2?.g || 0) >= 5) || (hasKboSubRisk && g <= 8 && (player.current2?.g || 0) >= 2) || cpblMeltdownP || (!isNaN(era) && era >= eraCutLine && ipOuts >= 45 && (player.managerTrust || 50) < trustCutP)) {
      isSlumping = true;
    } else if (!isNaN(era) && era <= 3.60 && (ipOuts >= 150 || (g >= 25 && (c1.sv + c1.hld) >= 12))) {
      isShining = true;
    }
  } else {
    const pa = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
    const br = calcRates(c1);
    const ops = parseFloat(br.ops) || 0;
    perfStr = `${c1.g || 0}試合 打率${br.avg} ${c1.hr || 0}本 OPS${br.ops}`;
    const opsCutLine = isKBO ? (hasKboSubRisk ? 0.690 : 0.635) : 0.720;
    const trustCutB = isKBO ? (hasKboSubRisk ? 55 : 46) : 60;
    const paCutB = isKBO ? 120 : 100;
    if (((c1.g || 0) < 22 && (player.current2?.g || 0) >= 15) || (hasKboSubRisk && (c1.g || 0) < 25) || (pa >= paCutB && ops < opsCutLine && (player.managerTrust || 50) < trustCutB)) {
      isSlumping = true;
    } else if (pa >= 180 && (ops >= 0.800 || (c1.hr || 0) >= 14)) {
      isShining = true;
    }
  }

  if (isShining) {
    player.managerTrust = Math.min(100, (player.managerTrust || 50) + 5);
    player.fanSupport = Math.min(100, (player.fanSupport || 50) + 5);
    return `<div style="background:#f0fff4; color:#276749; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🌟 【${labelMode} ${deadlineLabel}】</b> 助っ人枠の柱として抜群の存在感を発揮（${perfStr}）！球団首脳陣と現地ファンの信頼を完全に掴み取りました！</div>`;
  }

  if (!isSlumping) return "";

  // 複数年契約中は即クビにならず厳重警告のみ
  if ((player.contractYearsLeft || 0) >= 1) {
    player.managerTrust = Math.max(15, (player.managerTrust || 50) - 8);
    return `<div style="background:#fffaf0; color:#9c4221; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #dd6b20;"><b>⚠️ 【${labelMode} ${deadlineLabel}】</b> 外国人枠としては物足りない成績（${perfStr}）が続き、複数年契約中ながら首脳陣から巻き返しを厳命されました。</div>`;
  }

  // 単年契約：ウェイバー公示 / 登録抹消リスク（CPBLで1軍0試合・2軍暮らしの助っ人は98%、KBO代替外国人獲得時は90%、通常78%）
  const isCpblZeroFirstTeamForeign = !isKBO && (c1.g || 0) === 0 && (player.current2?.g || 0) >= 10;
  const waiveTriggerProb = isCpblZeroFirstTeamForeign ? 0.98 : (hasKboSubRisk ? 0.90 : 0.78);
  if (Math.random() >= waiveTriggerProb) return "";

  const poolObj = isKBO ? kboTeamsData : cpblTeamsData;
  const otherKeys = Object.keys(poolObj).filter(k => k !== player.teamKey);
  const kboClaimRate = (player.age || 25) >= 29 ? 0.12 : 0.20;
  const claimOffered = isKBO && otherKeys.length > 0 && Math.random() < kboClaimRate;
  const claimKey = claimOffered ? otherKeys[Math.floor(Math.random() * otherKeys.length)] : null;
  const claimTeamName = claimKey ? poolObj[claimKey].name : "";

  await handleSeasonNotificationByPolicy(
    "release_and_survival",
    {
      title: isKBO ? `✂️ 【KBO】ウェイバー公示（外国人枠交代）` : `✂️ 【CPBL】831外国人登録期限・枠外通告`,
      text: isKBO
        ? `${curTeamName}は後半戦に向けた戦力テコ入れとして新外国人選手の獲得を決め、あなたはウェイバー公示（退団）を通告されました……。\n\n【今季成績】 ${perfStr}`
        : `8月31日のCPBL外国人最終登録期限にて、${curTeamName}は最終登録4枠（1軍枠3・同時出場2）からあなたを外す決断を下しました（831デッドライン退団）……。\n\n【今季成績】 ${perfStr}`,
      btn: claimOffered ? "ウェイバー結果を確認する" : "現実を受け入れる"
    },
    skipEvent
  );

  if (claimOffered && claimKey) {
    let acceptClaim = true;
    if (!skipEvent || (typeof shouldStopInFastForward === "function" && shouldStopInFastForward("release_and_survival"))) {
      acceptClaim = await showConfirmModal(
        `🔥 【${labelMode}他球団から獲得オファー！】`,
        `退団通告を受けましたが、同じく外国人枠を探していた【${claimTeamName}】から獲得オファーが届きました！\n\n${claimTeamName}へ移籍してシーズン残りを戦いますか？`,
        `✈️ ${claimTeamName}へ移籍して現役続行！`,
        "🏠 退団してシーズンを終える（オフ・帰国へ）",
        { policyKey: "release_and_survival", forceShow: true }
      );
    }
    if (acceptClaim) {
      recordMidSeasonTransferStint(player.teamKey, player.leagueMode, "途中移籍");
      player.teamKey = claimKey;
      player.managerTrust = 52;
      player.rivalRating = generateRivalRating(false);
      recordPlayerTeamMove(false, false);
      if (typeof updateUI === "function") updateUI();
      recordCareerHighlight(`🔄 ${labelMode}の${deadlineLabel}で${curTeamName}を退団するも、${claimTeamName}に拾われ移籍。`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`${labelMode}枠外通告後に${claimTeamName}へ途中移籍`, { month: isKBO ? 7 : 8, priority: "S", type: "promotion" });
      }
      return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>🔄 【${labelMode}移籍】</b> ${curTeamName}を枠外退団となりましたが、直後に<b>${claimTeamName}</b>が獲得！新天地でシーズン後半戦に挑みます。</div>`;
    }
  }

  recordCareerHighlight(`✂️ ${labelMode}の${deadlineLabel}により${curTeamName}を途中退団。`);
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`${labelMode}の${deadlineLabel}により途中退団`, { month: isKBO ? 7 : 8, priority: "S", type: "injury" });
  }
  player.asianMidSeasonReleased = true;
  player.isRetired = true;
  return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #e53e3e;"><b>✂️ 【${labelMode}途中退団】</b> ${deadlineLabel}により${curTeamName}を退団することとなりました（${perfStr}）。</div>`;
}

async function checkJuneMinorOptOut() {
  if (!player || player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MINORS") return;
  if (getMlbMinorLevel(player) !== "3A" || player.mlbIsLowStudyRoute) return;
  const cType = player.mlbContractType || "";
  if (cType !== "MINOR_INVITE" && cType !== "SPLIT_CONTRACT") return;
  if (cType === "MINOR_INVITE" && player.mlbHasMinorOptOut === false) return;
  // 3Aで好成績（野手 OPS .820+ / 投手 防御率 3.20以下）にもかかわらず未昇格の場合のみ提示
  const c2Opt = player.current2 || {};
  let hasGood3AForOptOut = false;
  if (player.isPitcher) {
    const eraOpt = parseFloat(calcPitcherRates(c2Opt).era);
    hasGood3AForOptOut = (c2Opt.ipOuts || 0) >= 45 && !isNaN(eraOpt) && eraOpt <= 3.20;
  } else {
    const opsOpt = parseFloat(calcRates(c2Opt).ops) || 0;
    hasGood3AForOptOut = (c2Opt.ab || 0) >= 60 && opsOpt >= 0.820;
  }
  if (!hasGood3AForOptOut) return;
  player.nriOptOutCheckedThisYear = true;

  const curTeamName = getTeamInfo(player.teamKey).name;
  const optDecision = await triggerEvent({
    title: "🗽 6月・オプトアウト権の行使",
    policyKey: "mlb_roster_rules",
    forceShow: true,
    text: `${player.current1.teamG}試合消化時点で3A在籍が続いています。\nオプトアウトを行使して他球団での昇格チャンスを探しますか？（オファーがない場合は現球団と再契約）`,
    choices: [
      { label: "🔥 オプトアウトを行使して他球団を探す", value: "optout" },
      { label: `🛡️ ${curTeamName}の3Aに残留する`, value: "stay" }
    ]
  });

  if (optDecision !== "optout") {
    document.getElementById("gameLog").innerHTML = `<span style="color: #475569; font-weight: bold;">🛡️ 【オプトアウト見送り】 ${curTeamName}の3Aに残留し、後半戦でのメジャー昇格を目指します。</span><br>` + document.getElementById("gameLog").innerHTML;
    return;
  }

  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const c2 = player.current2 || {};
  let perfScore = (avgStat - 56) * 0.03;
  if (player.isPitcher) {
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if (!isNaN(era2)) perfScore += (era2 <= 2.60 ? 0.25 : (era2 <= 3.50 ? 0.12 : -0.10));
  } else {
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    if ((c2.ab || 0) >= 30) perfScore += (ops2 >= 0.850 ? 0.25 : (ops2 >= 0.740 ? 0.12 : -0.10));
  }
  const isUsOpt = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) === "US" : player.nationality === "USA";
  const successProb = isUsOpt
    ? Math.max(0.55, Math.min(0.82, 0.64 + perfScore))
    : Math.max(0.35, Math.min(0.68, 0.48 + perfScore));
  if (Math.random() > successProb) {
    await showAlertModal(
      "📭 オプトアウト行使：他球団オファーなし",
      `契約を破棄して他球団へ売り込みましたが、獲得に名乗りを上げるMLB球団はありませんでした…。\n${curTeamName}とマイナー再契約を結び、引き続き3Aでアピールを続けます。`,
      "3Aでアピールを続ける"
    );
    return;
  }

  const mlbKeys = Object.keys(mlbTeamsData).filter(k => k !== player.teamKey);
  const newTeamKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
  const newTeam = mlbTeamsData[newTeamKey];
  const immediateMajor = Math.random() < (avgStat >= 64 && perfScore >= 0.18 ? 0.28 : (perfScore >= 0.12 ? 0.16 : 0.08));
  const newMajSal = Math.max(12000, Math.round(((player.mlbMajorSalary || 14000) * (0.95 + Math.random() * 0.25)) / 100) * 100);
  const newMinSal = player.mlbMinorSalary || 1800;

  recordMidSeasonTransferStint(player.teamKey, player.leagueMode, "オプトアウト移籍");
  player.teamKey = newTeamKey;
  player.tradedMidSeasonThisYear = true;
  player.mlbSameTeamYears = 0;
  recordPlayerTeamMove(false, false);
  player.rivalRating = generateRivalRating(true);
  player.managerTrust = 55;
  player.mlbMajorSalary = Math.max(12000, newMajSal);
  player.mlbMinorSalary = newMinSal;
  player.mlbRosterStatus = immediateMajor ? "MAJOR" : "MINORS";
  player.mlbMinorLevel = "3A";
  player.mlbYearsAtCurrentLevel = 1;
  player.mlbHasReached40Man = Boolean(immediateMajor);
  player.mlbContractType = immediateMajor ? "SPLIT_CONTRACT" : "MINOR_INVITE";
  if (immediateMajor) {
    player.mlbSignedAsMinorFAOrReleased = false;
  }
  player.mlbContractElapsedYears = 0;
  updateMLBSplitEffectiveSalary();
  if (immediateMajor) {
    player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
  }
  if (typeof updateUI === "function") updateUI();

  const statusMsg = immediateMajor
    ? "即時メジャー40人枠登録！"
    : "新天地3Aスタート（監督信頼リセット・昇格チャンス大）";
  recordCareerHighlight(`🔥 6月オプトアウトを行使し、${curTeamName}からMLB ${newTeam.name}へ移籍（${statusMsg}）。`);
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`6月オプトアウトで${newTeam.name}へ移籍`, { month: 6, priority: "S", type: "promotion" });
  }
  await showAlertModal(
    `🎉 オプトアウト移籍決定：${newTeam.name}`,
    `オプトアウト行使が実り、【${newTeam.name}】との契約が決定しました！\n\n【起用条件】 ${statusMsg}\n【メジャー年俸】 ${formatMoney(newMajSal)}円 / 3A年俸 ${formatMoney(newMinSal)}円`,
    "新天地で勝負する！",
    { policyKey: "mlb_roster_rules", forceShow: true }
  );
  document.getElementById("gameLog").innerHTML = `<span style="color: #2b6cb0; font-weight: bold;">🔥 【6月オプトアウト移籍】 ${curTeamName}からMLB ${newTeam.name}へ移籍！（${statusMsg}）</span><br>` + document.getElementById("gameLog").innerHTML;
}

async function playMonth() {
  if (isProcessing || player.isRetired) return;
  if ((player.current1.teamG || 0) >= getSeasonGames()) return;

  isProcessing = true;
  setActionButtonsDisabled(true);
  try {
    await processMonthChunk(false);

    if (player.asianMidSeasonReleased && !player.retireAtSeasonEnd) {
      player.isRetired = false;
      await wrapUpSeason(false);
    } else if (player.asianMidSeasonReleased && player.retireAtSeasonEnd) {
      player.asianMidSeasonReleased = false;
      player.isRetired = true;
      await wrapUpSeason(true);
    } else if (player.isRetired) {
      await wrapUpSeason(true);
    } else if (player.current1.teamG >= getSeasonGames()) {
      await wrapUpSeason(Boolean(player.retireAtSeasonEnd));
    } else {
      updateUI();
      saveGameState("pro");
    }
  } finally {
    isProcessing = false;
    setActionButtonsDisabled(false);
  }
}

async function checkMLBRosterMovementMonthly(skipEvent = false) {
  if (!player || player.leagueMode !== "MLB") return "";
  const isFastForward = typeof isFastForwardMode !== "undefined" && Boolean(isFastForwardMode);
  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) return "";
  if (!player.mlbRosterStatus) player.mlbRosterStatus = "MAJOR";
  if (player.mlbRosterStatus === "MAJORS") player.mlbRosterStatus = "MAJOR";
  if (typeof player.mlbHasReached40Man !== "boolean") {
    player.mlbHasReached40Man = (player.mlbRosterStatus === "MAJOR" || player.mlbContractType === "MAJOR_GUARANTEED");
  }
  const syncOptsTop = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) : 3;
  player.mlbOptionsRemaining = syncOptsTop;
  player.mlbOptionsLeft = syncOptsTop;
  if (typeof player._mlbOptionDemotionsThisSeason !== "number") player._mlbOptionDemotionsThisSeason = 0;
  if (typeof player._mlbMinorMonthsThisSeason !== "number") player._mlbMinorMonthsThisSeason = 0;
  const c1 = player.current1 || {};
  const c2 = player.current2 || {};

  if (player.mlbRosterStatus === "MAJOR") {
    const isGuaranteedMlb = player.mlbContractType === "MAJOR_GUARANTEED";
    const curSalMlb = player.salary || 0;
    const remYearsMlb = player.contractYearsLeft || 0;
    const curTeamG = c1.teamG || 0;
    const keysMlb = getStatKeys(player.isPitcher);
    const avgStatMlb = keysMlb.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keysMlb.length;

    // 過去実績・期待値（ドラフト上位・直近WAR・通算実績）とオプション有無による猶予評価
    const mlbLegacy = player.careerLegacy && player.careerLegacy.byLeague ? player.careerLegacy.byLeague.MLB : null;
    const mlbCareerWar = Number(mlbLegacy && mlbLegacy.careerWAR || 0);
    const mlbYearlyWars = Array.isArray(mlbLegacy && mlbLegacy.yearlyWARs) ? mlbLegacy.yearlyWARs : [];
    const lastMlbWar = mlbYearlyWars.length >= 1 ? Number(mlbYearlyWars[mlbYearlyWars.length - 1] || 0) : 0;
    const prev2MlbWar = mlbYearlyWars.length >= 2 ? Number(mlbYearlyWars[mlbYearlyWars.length - 2] || 0) : 0;
    const recentBestMlbWar = Math.max(lastMlbWar, prev2MlbWar);
    const consecutiveMlbSlump = mlbYearlyWars.length >= 2 && lastMlbWar <= 0.3 && prev2MlbWar <= 0.5;
    const isTopProspectPedigree = (player.mlbYearsCount || 1) <= 3
      && ((player.mlbDraftOverall && player.mlbDraftOverall <= 30) || Boolean(player.isGenius) || avgStatMlb >= 68);
    const isEstablishedStar = mlbCareerWar >= 12
      || (player.allStarCount || 0) >= 3
      || recentBestMlbWar >= 3.0
      || ((player.mlbSameTeamYears || 0) >= 5 && mlbCareerWar >= 8);
    const isProvenRegular = !isEstablishedStar && (
      mlbCareerWar >= 5
      || (player.allStarCount || 0) >= 1
      || recentBestMlbWar >= 1.8
      || ((player.managerTrust || 50) >= 72 && (player.fanSupport || 50) >= 65)
    );
    const isMlb5YrVet = (player.mlbServiceDays || 0) >= 860 || (player.mlbMajorSeasonsCount || 0) >= 5;
    const isMlbMajorContract = player.mlbContractType !== "MINOR_INVITE" && player.mlbContractType !== "SPLIT_CONTRACT";
    const isMlb5YrVetProtected = isMlb5YrVet && isMlbMajorContract
      && (Boolean(player.isMultiYearContract) || remYearsMlb >= 2 || curSalMlb >= 100000);
    const canOptionNow = !isMlb5YrVet && typeof canOptionMlbPlayerToMinors === "function" && canOptionMlbPlayerToMinors(player);
    const wouldTriggerDfa = !canOptionNow || isMlb5YrVetProtected || (isGuaranteedMlb && (player.mlbIsVeteranFA || curSalMlb >= 60000));

    // 巨額の残債を捨ててでも枠を空ける複数年契約バイアウト判定（単年契約・MLB挑戦1年目・直近好成績の単年不振は対象外）
    let isVeteranBuyoutDfa = false;
    if (isGuaranteedMlb && player.isMultiYearContract && (player.mlbYearsCount || 1) >= 2 && remYearsMlb <= 1 && curTeamG >= 70 && (consecutiveMlbSlump || recentBestMlbWar < 2.0)) {
      if (player.isPitcher) {
        const eraVet = parseFloat(calcPitcherRates(c1).era);
        const severePitchSlump = (c1.ipOuts || 0) >= 105 && !isNaN(eraVet) && eraVet >= (consecutiveMlbSlump ? 5.60 : 6.40);
        const vetSlump = (player.age || 25) >= 34 && consecutiveMlbSlump && (c1.ipOuts || 0) >= 90 && !isNaN(eraVet) && eraVet >= 5.40;
        if (severePitchSlump || vetSlump) isVeteranBuyoutDfa = true;
      } else {
        const paVet = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
        const opsVet = parseFloat(calcRates(c1).ops) || 0;
        const severeBatSlump = paVet >= 130 && opsVet < (consecutiveMlbSlump ? 0.580 : 0.540);
        const vetSlump = (player.age || 25) >= 34 && consecutiveMlbSlump && paVet >= 120 && opsVet < 0.600;
        if (severeBatSlump || vetSlump) isVeteranBuyoutDfa = true;
      }
    }
    if (isVeteranBuyoutDfa) {
      const buyoutProb = consecutiveMlbSlump ? (remYearsMlb <= 1 ? 0.50 : 0.30) : (remYearsMlb <= 1 ? 0.28 : 0.16);
      if (Math.random() < buyoutProb) {
        const srvYVet = getMlbServiceYears(player);
        return await handleMlbMidSeasonDFA(srvYVet, { reasonType: remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL" });
      }
    }

    // ウェーバー獲得直後の新天地では前球団の不振成績だけで翌月即再DFAせず、約28試合の評価期間を与える
    if (player._mlbWaiverClaimGraceTeamG && curTeamG < player._mlbWaiverClaimGraceTeamG) {
      return "";
    }
    // 超大型契約の初年度（年俸8億円以上・残2年以上）は通常不振DFAから保護
    if (isGuaranteedMlb && curSalMlb >= 80000 && remYearsMlb >= 2 && (player.mlbYearsCount || 1) <= 1) {
      return "";
    }
    // 単年でも年俸8億円以上のメジャー完全保証契約は前半戦（90試合未満）は押し出し・軽微不振DFAを猶予
    const isHighSalSingleGuaranteed = isGuaranteedMlb && curSalMlb >= 80000;
    if (isHighSalSingleGuaranteed && curTeamG < 90) {
      return "";
    }

    let minSampleIp = isGuaranteedMlb ? 105 : 42;
    let minSamplePa = isGuaranteedMlb ? 115 : 42;
    if (isTopProspectPedigree) {
      minSampleIp = Math.max(minSampleIp, wouldTriggerDfa ? 180 : 90);
      minSamplePa = Math.max(minSamplePa, wouldTriggerDfa ? 220 : 110);
    }
    if (isProvenRegular) {
      minSampleIp = Math.max(minSampleIp, wouldTriggerDfa ? 165 : 105);
      minSamplePa = Math.max(minSamplePa, wouldTriggerDfa ? 190 : 120);
    }
    if (isEstablishedStar) {
      minSampleIp = Math.max(minSampleIp, consecutiveMlbSlump ? 135 : (wouldTriggerDfa ? 210 : 135));
      minSamplePa = Math.max(minSamplePa, consecutiveMlbSlump ? 150 : (wouldTriggerDfa ? 240 : 150));
    }

    const isLowSalaryBubble = curSalMlb < 35000;
    const isMidOrLowerGuaranteed = !isGuaranteedMlb || (curSalMlb < 80000 && (remYearsMlb <= 2 || curSalMlb < 60000));
    const optsLeftNow = getMlbOptionsLeft(player);
    const isContenderPush = (player.lastTeamRank || 4) <= 2;
    const exemptFromBubblePush = isEstablishedStar || isTopProspectPedigree || (isProvenRegular && recentBestMlbWar >= 2.0);

    let isSlumping = false;
    let isSevereSlumpHighSal = false;
    let isBubblePush = false;
    let pushReasonType = "ROSTER_ADD";
    let isBenchRosterCrunch = false;
    let isSolidRegular = false;

    if (player.isPitcher) {
      const era = parseFloat(calcPitcherRates(c1).era);
      const ipFull = (c1.ipOuts || 0) / 3;
      const k9Cur = ipFull > 0 ? ((c1.so || 0) * 9) / ipFull : 0;
      if (!isNaN(era) && era <= 3.85 && ((c1.ipOuts || 0) >= 84 || (c1.g || 0) >= 20)) {
        isSolidRegular = true;
      }
      if ((c1.ipOuts || 0) >= minSampleIp && !isNaN(era)) {
        const isRelieverP = player.pitcherRole !== "SP";
        if (isEstablishedStar && wouldTriggerDfa) {
          // 実績スターのオプションなし即DFAは、複数年不振または後半戦の完全崩壊のみ
          const starCollapse = consecutiveMlbSlump
            ? (era >= (isRelieverP ? 5.80 : 6.20))
            : (curTeamG >= 95 && (era >= 7.20 || (era >= 6.50 && k9Cur < 7.5)));
          if (starCollapse) {
            isSlumping = true;
            isSevereSlumpHighSal = true;
          }
        } else if (isTopProspectPedigree) {
          // トッププロスペクトはオプションありなら再調整降格あり、即DFAは極端な崩壊のみ
          const prospThresh = wouldTriggerDfa ? 6.60 : (isRelieverP ? 5.30 : 5.60);
          if (era >= prospThresh) {
            isSlumping = true;
            if (era >= 6.40) isSevereSlumpHighSal = true;
          }
        } else if (isProvenRegular && wouldTriggerDfa && !consecutiveMlbSlump) {
          if (curTeamG >= 80 && era >= (isRelieverP ? 5.50 : 5.90)) {
            isSlumping = true;
            if (era >= 6.40) isSevereSlumpHighSal = true;
          }
        } else if (era > 4.90 || (isRelieverP && (c1.g || 0) >= 14 && era > 4.55)) {
          isSlumping = true;
          if (era >= 5.60 || (isRelieverP && era >= 5.20)) isSevereSlumpHighSal = true;
        } else if (!exemptFromBubblePush && isMidOrLowerGuaranteed && curTeamG >= 55 && (era > 4.80 || (optsLeftNow === 0 && isContenderPush && era > 4.65 && curTeamG >= 65))) {
          const pushRate = (optsLeftNow === 0 || isLowSalaryBubble) ? 0.16 : 0.12;
          if (Math.random() < pushRate) {
            isBubblePush = true;
            pushReasonType = Math.random() < 0.45 ? "IL_RETURN" : "ROSTER_ADD";
          }
        }
      }
      const hasZeroOrMinimalUse = curTeamG >= 65 && (player.injuryGamesLeft || 0) < 20 && ((c1.g || 0) === 0 || (c1.ipOuts || 0) < 15);
      if ((hasZeroOrMinimalUse || (!exemptFromBubblePush && (!isGuaranteedMlb || (remYearsMlb <= 2 && curSalMlb < 50000)))) && !isSolidRegular && curTeamG >= 42 && !isSlumping && !isBubblePush) {
        const isSpLowUsage = player.pitcherRole === "SP" && (c1.ipOuts || 0) < Math.max(45, Math.round(curTeamG * 0.78));
        const hasGoodMlbRelief = player.pitcherRole !== "SP" && (c1.g || 0) >= 12 && !isNaN(era) && era <= 3.30;
        const isRpLowUsage = player.pitcherRole !== "SP" && !hasGoodMlbRelief && (c1.g || 0) < Math.max(12, Math.round(curTeamG * 0.16));
        if (isSpLowUsage || isRpLowUsage) {
          const crunchProb = hasZeroOrMinimalUse ? (curTeamG >= 100 ? 0.78 : 0.58) : (curTeamG >= 90 ? 0.28 : 0.18);
          if (Math.random() < crunchProb) {
            isBenchRosterCrunch = true;
            pushReasonType = hasZeroOrMinimalUse && isGuaranteedMlb ? (remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL") : (Math.random() < 0.40 ? "IL_RETURN" : "ROSTER_ADD");
          }
        }
      }
    } else {
      const pa = (c1.ab || 0) + (c1.bb || 0) + (c1.hbp || 0) + (c1.sf || 0);
      const ops = parseFloat(calcRates(c1).ops) || 0;
      const avgMlb = (c1.ab || 0) > 0 ? ((c1.h || 0) / c1.ab) : 0;
      if (pa >= 75 && ops >= 0.735 && (avgMlb >= 0.195 || ops >= 0.785)) {
        isSolidRegular = true;
      }
      if (pa >= minSamplePa) {
        if (isEstablishedStar && wouldTriggerDfa) {
          // 実績スターのオプションなし即DFAは、複数年不振または後半戦の完全崩壊のみ
          const starBatCollapse = consecutiveMlbSlump
            ? (ops < 0.560)
            : (curTeamG >= 95 && ops < 0.530);
          if (starBatCollapse) {
            isSlumping = true;
            isSevereSlumpHighSal = true;
          }
        } else if (isTopProspectPedigree) {
          const prospOpsThresh = wouldTriggerDfa ? 0.520 : 0.580;
          if (ops < prospOpsThresh) {
            isSlumping = true;
            if (ops < 0.540) isSevereSlumpHighSal = true;
          }
        } else if (isProvenRegular && wouldTriggerDfa && !consecutiveMlbSlump) {
          if (curTeamG >= 80 && ops < 0.585) {
            isSlumping = true;
            if (ops < 0.550) isSevereSlumpHighSal = true;
          }
        } else if (ops < 0.645 || (pa >= 90 && avgMlb < 0.185 && ops < 0.700)) {
          isSlumping = true;
          if (ops < 0.600) isSevereSlumpHighSal = true;
        } else if (!exemptFromBubblePush && isMidOrLowerGuaranteed && curTeamG >= 55 && (ops < 0.650 || (avgMlb < 0.190 && ops < 0.680) || (optsLeftNow === 0 && isContenderPush && ops < 0.665 && curTeamG >= 65))) {
          const pushRate = (optsLeftNow === 0 || isLowSalaryBubble) ? 0.16 : 0.12;
          if (Math.random() < pushRate) {
            isBubblePush = true;
            pushReasonType = Math.random() < 0.45 ? "IL_RETURN" : "ROSTER_ADD";
          }
        }
      }
      const hasZeroOrMinimalBatUse = curTeamG >= 65 && (player.injuryGamesLeft || 0) < 20 && ((c1.g || 0) === 0 || pa < 20);
      if ((hasZeroOrMinimalBatUse || (!exemptFromBubblePush && (!isGuaranteedMlb || (remYearsMlb <= 2 && curSalMlb < 50000)))) && !isSolidRegular && curTeamG >= 42 && !isSlumping && !isBubblePush) {
        const hasPinchValue = pa >= 30 && ops >= 0.760;
        const hasDefRunValue = (player.stats?.speed || 0) >= 74 && (c1.sb || 0) >= 12
          || (player.posKey !== "DH" && (player.stats?.defense || 0) >= 74);
        if (hasZeroOrMinimalBatUse || (!hasPinchValue && !hasDefRunValue && pa < Math.max(45, Math.round(curTeamG * 1.15)))) {
          const crunchProb = hasZeroOrMinimalBatUse ? (curTeamG >= 100 ? 0.78 : 0.58) : (curTeamG >= 90 ? 0.28 : 0.18);
          if (Math.random() < crunchProb) {
            isBenchRosterCrunch = true;
            pushReasonType = hasZeroOrMinimalBatUse && isGuaranteedMlb ? (remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL") : (Math.random() < 0.40 ? "IL_RETURN" : "ROSTER_ADD");
          }
        }
      }
    }

    let slumpTriggerProb = isHighSalSingleGuaranteed
      ? (isSevereSlumpHighSal ? (remYearsMlb <= 1 ? 0.72 : 0.48) : 0.42)
      : (isGuaranteedMlb ? (remYearsMlb <= 1 ? 0.72 : 0.48) : 0.84);
    if (isEstablishedStar && wouldTriggerDfa) {
      slumpTriggerProb = Math.min(slumpTriggerProb, consecutiveMlbSlump ? 0.35 : 0.18);
    } else if (isTopProspectPedigree) {
      slumpTriggerProb = Math.min(slumpTriggerProb, wouldTriggerDfa ? 0.15 : 0.42);
    } else if (isProvenRegular && wouldTriggerDfa) {
      slumpTriggerProb = Math.min(slumpTriggerProb, consecutiveMlbSlump ? 0.45 : 0.28);
    }
    const triggerSlump = isSlumping && Math.random() < slumpTriggerProb;
    if (triggerSlump || isBubblePush || isBenchRosterCrunch) {
      const srvYears = getMlbServiceYears(player);

      // ① ルール5選手：オプション降格不可 → ウェーバー経由で元球団へ返還
      if (player.isRule5Pick || player.isRule5PickThisYear) {
        const origKey = player.rule5OriginalTeamKey || player.teamKey;
        const origName = (mlbTeamsData[origKey] && mlbTeamsData[origKey].name) || "旧球団";
        const curRule5Name = (mlbTeamsData[player.teamKey] && mlbTeamsData[player.teamKey].name) || "現球団";
        const otherR5Keys = Object.keys(mlbTeamsData).filter(k => k !== player.teamKey && k !== origKey);
        const r5ClaimProb = Math.min(0.40, Math.max(0.25, 0.30 + (avgStatMlb - 52) * 0.01));
        if (otherR5Keys.length > 0 && Math.random() < r5ClaimProb) {
          const claimR5Key = otherR5Keys[Math.floor(Math.random() * otherR5Keys.length)];
          const claimR5Name = mlbTeamsData[claimR5Key].name;
          const r5ClaimMsg = `ルール5ドラフトで加入し26人枠維持義務がありましたが、${curRule5Name}の枠から外れてウェーバー公示にかけられた結果、他球団【${claimR5Name}】がウェーバー・クレームで獲得しました！\nルール5条件（26人枠維持義務）を引き継いだまま新天地へ移籍します（${curRule5Name} ➔ ${claimR5Name} メジャー26人枠）。`;
          await handleSeasonNotificationByPolicy(
            "mlb_roster_rules",
            { title: "📡 【MLB ルール5】ウェーバー・クレーム移籍！", text: r5ClaimMsg, btn: `${claimR5Name}の26人枠へ合流` },
            skipEvent,
            { text: `ルール5・ウェーバーで${claimR5Name}へ移籍`, priority: "S", type: "promotion" }
          );
          recordMidSeasonTransferStint(player.teamKey, "MLB", "ルール5・ウェーバー移籍");
          player.teamKey = claimR5Key;
          player.tradedMidSeasonThisYear = true;
          player.mlbSameTeamYears = 0;
          recordPlayerTeamMove(false, false);
          player.mlbRosterStatus = "MAJOR";
          if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
          player.mlbHasReached40Man = true;
          player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
          if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
          player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
          player.rivalRating = generateRivalRating(true);
          player.managerTrust = 54;
          if (typeof updateUI === "function") updateUI();
          recordCareerHighlight(`📡 ルール5加入中に${curRule5Name}からウェーバー公示され、${claimR5Name}がクレーム獲得（ルール5条件継続）。`);
          return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>📡 【ルール5・ウェーバー移籍】</b><br>${curRule5Name}の26人枠から外れてウェーバー公示されましたが、${claimR5Name}がクレーム獲得！ルール5条件を引き継ぎメジャー26人枠へ移籍しました。</div>`;
        }
        const r5Msg = `ルール5ドラフトで加入し26人枠維持義務がありましたが、不振により枠から外れて他球団ウェーバーを通過したため、規定に基づき旧球団【${origName}】へ返還されます！\n（${curRule5Name} ➔ ${origName} 傘下3Aマイナー）`;
        await handleSeasonNotificationByPolicy(
          "mlb_roster_rules",
          { title: "🔙 【MLB ルール5返還（Rule 5 Return）】", text: r5Msg, btn: `${origName}傘下3Aへ戻る` },
          skipEvent,
          { text: `ルール5返還規定により${origName}傘下3Aへ返還`, priority: "S", type: "negative" }
        );
        recordMidSeasonTransferStint(player.teamKey, "MLB", "ルール5返還");
        player.teamKey = origKey;
        player.mlbSameTeamYears = 0;
        recordPlayerTeamMove(false, false);
        player.mlbRosterStatus = "MINORS";
        player.mlbMinorLevel = "3A";
        player.mlbYearsAtCurrentLevel = 1;
        player.isRule5Pick = false;
        player.isRule5PickThisYear = false;
        player.rule5OriginalTeamKey = null;
        player.mlbContractType = "MINOR_INVITE";
        player.mlbHasReached40Man = false;
        player.mlbMinorSalary = typeof getMlbMinorSalaryByLevel === "function" ? getMlbMinorSalaryByLevel("3A", "MINOR_INVITE", player) : 560;
        player.salary = player.mlbMinorSalary;
        player.managerTrust = 46;
        if (typeof updateUI === "function") updateUI();
        recordCareerHighlight(`🔙 ルール5返還規定により、${curRule5Name}から旧球団${origName}傘下3Aへ返還。`);
        return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>🔙 【ルール5返還】</b><br>${curRule5Name}の26人枠から外れ、規定により旧球団${origName}傘下3Aへ返還されました。</div>`;
      }

      // ②-a サービスタイム5年以上（またはメジャー5季以上）の複数年／年俸10億円以上メジャー契約ベテラン：
      // 通常の不振による自動オプション降格を行わず、極度の不振・長期低迷時のみ既存DFAルートへ流す（それ以外はメジャー枠に留める）
      if (isMlb5YrVetProtected) {
        const isExtremeVetSlump = isSevereSlumpHighSal
          || (consecutiveMlbSlump && triggerSlump)
          || (isBenchRosterCrunch && (pushReasonType === "MULTIYEAR_SLUMP_BUYOUT" || pushReasonType === "VETERAN_SLUMP_FINAL"));
        if (isExtremeVetSlump) {
          const multiYearGate = remYearsMlb >= 2 ? 0.22 : 0.72;
          if (Math.random() < multiYearGate) {
            const vetDfaReason = remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL";
            return await handleMlbMidSeasonDFA(srvYears, { reasonType: vetDfaReason });
          }
        }
        return "";
      }

      // ② サービスタイム5年以上＋オプション残あり：本人のマイナー降格同意が必要（オプション切れは直接降格不可→④の即DFAへ）
      if (((typeof hasMlbMinorDemotionConsentRight === "function" && hasMlbMinorDemotionConsentRight(player)) || isMlb5YrVet)
        && typeof canOptionMlbPlayerToMinors === "function" && canOptionMlbPlayerToMinors(player)) {
        const consentDemote = await showConfirmModal(
          "🛡️ 【MLB】マイナー降格拒否権の行使判断（サービスタイム5年以上）",
          `サービスタイム5年以上（${srvYears}年）のマイナー降格拒否権を保有していますが、球団からオプションによるマイナー（3A）降格を打診されました。\n\nマイナー降格に同意して40人枠維持のまま3Aで再調整するか、降格を拒否してFA/DFA手続きへ進むかを選択してください。`,
          "⬇️ マイナー降格に同意する（3A残留）",
          "🚪 降格を拒否してFA/DFA手続きへ",
          { policyKey: "mlb_roster_rules", forceShow: true }
        );
        if (consentDemote) {
          player._mlbOptionDemotionsThisSeason = (player._mlbOptionDemotionsThisSeason || 0) + 1;
          consumeMlbOptionOncePerSeason(player);
          player.mlbRosterStatus = "MINORS";
          player.mlbMinorLevel = "3A";
          player.mlbYearsAtCurrentLevel = 1;
          player.mlbHasReached40Man = true;
          if (!Array.isArray(player.mlbMinorSeasonHistory)) player.mlbMinorSeasonHistory = [];
          if (!player.mlbMinorSeasonHistory.includes("3A")) player.mlbMinorSeasonHistory.push("3A");
          if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
          player.managerTrust = Math.max(20, (player.managerTrust || 50) - 14);
          const consentMsg = `サービスタイム5年以上の降格拒否権を行使せずオプション降格に同意し、40人枠維持のまま傘下3Aへ合流しました。`;
          return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>⬇️ 【MLB】同意による3Aオプション降格</b><br>${consentMsg}</div>`;
        }
        const refusalReason = isGuaranteedMlb ? (remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL") : "REFUSAL";
        return await handleMlbMidSeasonDFA(srvYears, { reasonType: refusalReason });
      }

      // ③-a 大型・ベテランメジャー保証契約は通常オプション降格対象外 → DFA判定へ
      if (isGuaranteedMlb && (player.mlbIsVeteranFA || (player.salary || 0) >= 60000)) {
        const gReason = (isBubblePush || isBenchRosterCrunch)
          ? pushReasonType
          : (remYearsMlb >= 2 ? "MULTIYEAR_SLUMP_BUYOUT" : "VETERAN_SLUMP_FINAL");
        return await handleMlbMidSeasonDFA(srvYears, { reasonType: gReason });
      }

      // ③-b 通常マイナーオプションによる3A降格（年5回上限・1シーズン最大1回消費・40人枠維持）
      if (!isMlb5YrVet && typeof canOptionMlbPlayerToMinors === "function" && canOptionMlbPlayerToMinors(player)) {
        player._mlbOptionDemotionsThisSeason = (player._mlbOptionDemotionsThisSeason || 0) + 1;
        consumeMlbOptionOncePerSeason(player);
        player.mlbRosterStatus = "MINORS";
        player.mlbMinorLevel = "3A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbHasReached40Man = true;
        if (!Array.isArray(player.mlbMinorSeasonHistory)) player.mlbMinorSeasonHistory = [];
        if (!player.mlbMinorSeasonHistory.includes("3A")) player.mlbMinorSeasonHistory.push("3A");
        if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.max(20, (player.managerTrust || 50) - 18);
        const msg = `メジャーでの調整・枠繰りにより、球団から傘下マイナー（3A）へのオプション降格を通告されました…。（残りオプション: ${player.mlbOptionsRemaining}回 / 今季降格 ${player._mlbOptionDemotionsThisSeason}/5回）`;
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬇️ 【MLB】マイナー（3A）オプション降格通告", text: msg, btn: "3Aから這い上がる" },
          skipEvent,
          { text: "MLBから3Aへオプション降格", priority: "A", type: "negative" }
        );
        return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>⬇️ 【MLB】3Aオプション降格</b><br>${msg}</div>`;
      }

      // ④ オプション切れまたは今季6回目以上の降格 → 即DFA（押し出し枠の場合は元の理由を保持）
      const dfaReasonOut = (player._mlbOptionDemotionsThisSeason || 0) >= 5
        ? "OPTION_LIMIT_5"
        : ((!triggerSlump && (isBubblePush || isBenchRosterCrunch)) ? pushReasonType : "OUT_OF_OPTIONS");
      return await handleMlbMidSeasonDFA(srvYears, { reasonType: dfaReasonOut });
    }
  } else if (player.mlbRosterStatus === "MINORS") {
    const curLevel = getMlbMinorLevel(player);
    if (!Array.isArray(player.mlbMinorSeasonHistory)) player.mlbMinorSeasonHistory = [curLevel];
    if (!player.mlbMinorSeasonHistory.includes(curLevel)) player.mlbMinorSeasonHistory.push(curLevel);

    // 40人枠入りのままマイナー滞在：月次で滞在月数を記録し、20日相当以上（1ヶ月以上）なら1シーズン最大1回だけオプション消費
    if (player.mlbHasReached40Man) {
      player._mlbMinorMonthsThisSeason = (player._mlbMinorMonthsThisSeason || 0) + 1;
      if (player._mlbMinorMonthsThisSeason >= 1 && !player._mlbOptionUsedThisSeason) {
        consumeMlbOptionOncePerSeason(player);
      }
    }

    // ルーキー(R)・1A・2A滞在中の若手実戦成長ボーナス（環境適応を考慮し控えめに設定）
    const keysM = getStatKeys(player.isPitcher);
    if ((curLevel === "R" || curLevel === "1A" || curLevel === "2A") && (player.age || 20) <= 24) {
      const hiddenMultM = typeof getProHiddenGrowthMultiplier === "function" ? getProHiddenGrowthMultiplier(player) : 1.0;
      const growChance = (curLevel === "R" ? 0.24 : (curLevel === "1A" ? 0.20 : 0.14)) * hiddenMultM;
      if (Math.random() < growChance) {
        const mainKeysM = player.isPitcher ? ["velocity", "breaking", "control"] : ["contact", "power", "eye", "speed"];
        const pickPool = Math.random() < 0.70 ? mainKeysM : keysM;
        const targetK = pickPool[Math.floor(Math.random() * pickPool.length)];
        const potCap = (player.potentials && player.potentials[targetK]) ? Math.max(70, player.potentials[targetK]) : 85;
        if ((player.stats[targetK] || 0) < potCap) {
          player.stats[targetK] = Math.min(100, (player.stats[targetK] || 0) + 1);
        }
      }
    }
    const avgAbilityM = keysM.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keysM.length;
    const isTopProspect = (player.mlbDraftRound && player.mlbDraftRound <= 2);
    const snapBase = player.mlbLevelStartStats || {};
    const lvlStats = {
      g: Math.max(0, (c2.g || 0) - (snapBase.g || 0)),
      ipOuts: Math.max(0, (c2.ipOuts || 0) - (snapBase.ipOuts || 0)),
      er: Math.max(0, (c2.er || 0) - (snapBase.er || 0)),
      ab: Math.max(0, (c2.ab || 0) - (snapBase.ab || 0)),
      h: Math.max(0, (c2.h || 0) - (snapBase.h || 0)),
      bb: Math.max(0, (c2.bb || 0) - (snapBase.bb || 0)),
      hbp: Math.max(0, (c2.hbp || 0) - (snapBase.hbp || 0)),
      sf: Math.max(0, (c2.sf || 0) - (snapBase.sf || 0)),
      tb: Math.max(0, (c2.tb || 0) - (snapBase.tb || 0))
    };
    const lvlEra = lvlStats.ipOuts > 0 ? (lvlStats.er * 27) / lvlStats.ipOuts : 99;
    const lvlDenom = lvlStats.ab + lvlStats.bb + lvlStats.hbp + lvlStats.sf;
    const lvlObp = lvlDenom > 0 ? (lvlStats.h + lvlStats.bb + lvlStats.hbp) / lvlDenom : 0;
    const lvlSlg = lvlStats.ab > 0 ? lvlStats.tb / lvlStats.ab : 0;
    const lvlOps = lvlObp + lvlSlg;
    const isRelieverM = (player.pitcherRole || "SP") !== "SP";
    const normPosM = resolveEvalPosKey(player);
    const isUpMidM = ["C", "SS", "2B", "CF"].includes(normPosM);
    const isDefOrSpeedSpec = !player.isPitcher && ((player.stats?.defense || 0) >= 70 || (player.stats?.speed || 0) >= 72 || (isUpMidM && (player.stats?.defense || 0) >= 65));
    const hasGoodDefEval = !player.isPitcher && ((player.stats?.defense || 0) >= 64 || (c2.uzr || 0) >= 3.0 || (c2.sb || 0) >= 18);
    const hasStrongDefSpd = !player.isPitcher && ((c2.sb || 0) >= 20 || (c2.uzr || 0) >= 4.5);
    const hasGoodPitchDef = player.isPitcher && ((player.stats?.defense || 0) >= 65 || (player.stats?.control || 0) >= 65);
    const saveLevelSnap = () => ({
      g: c2.g || 0, ipOuts: c2.ipOuts || 0, er: c2.er || 0, ab: c2.ab || 0,
      h: c2.h || 0, bb: c2.bb || 0, hbp: c2.hbp || 0, sf: c2.sf || 0, tb: c2.tb || 0
    });

    if (curLevel === "DSL") {
      let promoteToR = false;
      if (player.isPitcher) {
        promoteToR = (lvlStats.ipOuts >= 24 && (lvlEra <= 3.80 || avgAbilityM >= 45)) || (avgAbilityM >= 47 && (player.age || 16) >= 18);
      } else {
        promoteToR = (lvlStats.ab >= 35 && (lvlOps >= 0.720 || avgAbilityM >= 45)) || (avgAbilityM >= 47 && (player.age || 16) >= 18);
      }
      if (promoteToR) {
        player.mlbMinorLevel = "R";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("R")) player.mlbMinorSeasonHistory.push("R");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.min(70, (player.managerTrust || 45) + 5);
        const msg = "ドミニカ・サマーリーグ（DSL）での成長が認められ、米国本土の【ルーキーリーグ（R）】へ昇格しました！";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬆️ 【MLBマイナー】本土ルーキー（R）昇格！", text: msg, btn: "米国本土で勝負する" },
          skipEvent,
          { text: "DSLから米国本土ルーキー（R）へ昇格", priority: "A", type: "promotion" }
        );
        return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>⬆️ 【MLB】DSL→本土R昇格！</b><br>${msg}</div>`;
      }
      const dslAge = player.age || 16;
      const dslLvlYrs = (typeof player.mlbYearsAtCurrentLevel === "number" && player.mlbYearsAtCurrentLevel >= 1)
        ? player.mlbYearsAtCurrentLevel
        : Math.max(1, Math.min(player.mlbYearsCount || 1, 2));
      if (!(dslAge >= 16 && dslAge <= 18 && dslLvlYrs <= 2)) {
        const minorCutDsl = await handleMlbMinorReleaseCheck("DSL", lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent);
        if (minorCutDsl) return minorCutDsl;
      }
      return "";
    }

    if (curLevel === "R") {
      let promoteTo1A = false;
      if (player.isPitcher) {
        promoteTo1A = isRelieverM
          ? (lvlStats.g >= 11 && lvlStats.ipOuts >= 33 && (lvlEra <= 3.90 || (hasGoodPitchDef && lvlEra <= 4.30) || avgAbilityM >= 52))
          : (lvlStats.ipOuts >= 54 && (lvlEra <= 4.10 || (hasGoodPitchDef && lvlEra <= 4.50) || avgAbilityM >= 52));
      } else {
        promoteTo1A = lvlStats.ab >= 75 && (lvlOps >= 0.735 || (isDefOrSpeedSpec && lvlOps >= 0.680) || (hasGoodDefEval && lvlOps >= 0.650) || (avgAbilityM >= 52 && lvlOps >= 0.690));
      }
      if (promoteTo1A) {
        player.mlbMinorLevel = "1A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("1A")) player.mlbMinorSeasonHistory.push("1A");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.min(70, (player.managerTrust || 45) + 6);
        const msg = "ルーキーリーグでの活躍と順応が認められ、【1A（シングルA）】への昇格が決まりました！";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬆️ 【MLBマイナー】1A（シングルA）昇格！", text: msg, btn: "1Aで実力を示す" },
          skipEvent,
          { text: "マイナー1A（シングルA）へ昇格", priority: "A", type: "promotion" }
        );
        return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>⬆️ 【MLB】1A昇格！</b><br>${msg}</div>`;
      }
      const minorCutR = await handleMlbMinorReleaseCheck("R", lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent);
      if (minorCutR) return minorCutR;
      return "";
    }

    if (curLevel === "1A") {
      let promoteTo2A = false;
      let demoteToR = false;
      if (player.isPitcher) {
        promoteTo2A = isRelieverM
          ? (lvlStats.g >= 16 && lvlStats.ipOuts >= 48 && (lvlEra <= 3.55 || (hasGoodPitchDef && lvlEra <= 3.95) || (isTopProspect && lvlEra <= 4.00)))
          : (lvlStats.ipOuts >= 90 && (lvlEra <= 3.75 || (hasGoodPitchDef && lvlEra <= 4.15) || (isTopProspect && lvlEra <= 4.15)));
        demoteToR = !player.mlbHasReached40Man && (player.mlbYearsCount || 1) <= 3 && (isRelieverM
          ? (lvlStats.g >= 16 && lvlStats.ipOuts >= 48 && lvlEra >= 6.10)
          : (lvlStats.ipOuts >= 90 && lvlEra >= 6.20));
      } else {
        promoteTo2A = lvlStats.ab >= 190 && (lvlOps >= 0.765 || (isDefOrSpeedSpec && lvlOps >= 0.710) || (hasGoodDefEval && lvlOps >= 0.680) || (isTopProspect && lvlOps >= 0.730));
        demoteToR = !player.mlbHasReached40Man && (player.mlbYearsCount || 1) <= 3 && lvlStats.ab >= 120 && lvlOps < 0.540;
      }
      if (promoteTo2A) {
        player.mlbMinorLevel = "2A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("2A")) player.mlbMinorSeasonHistory.push("2A");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.min(75, (player.managerTrust || 45) + 8);
        const msg = "1Aでの好成績と総合力が認められ、プロスペクトが集う【2A（ダブルA）】への昇格が決まりました！";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬆️ 【MLBマイナー】2A（ダブルA）昇格！", text: msg, btn: "2Aでさらにアピールする" },
          skipEvent,
          { text: "マイナー2A（ダブルA）へ昇格", priority: "A", type: "promotion" }
        );
        return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>⬆️ 【MLB】2A昇格！</b><br>${msg}</div>`;
      }
      if (demoteToR && Math.random() < 0.55) {
        player.mlbMinorLevel = "R";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("R")) player.mlbMinorSeasonHistory.push("R");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.max(15, (player.managerTrust || 45) - 6);
        const msg = "1Aでの不振が続き、【ルーキーリーグ（R）】へ再調整のため降格となりました…。";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬇️ 【MLBマイナー】ルーキーリーグ降格通告", text: msg, btn: "基礎からやり直す" },
          skipEvent,
          { text: "1Aからルーキーリーグ（R）へ降格", priority: "A", type: "negative" }
        );
        return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>⬇️ 【MLB】ルーキーリーグ降格</b><br>${msg}</div>`;
      }
      const minorCut1A = await handleMlbMinorReleaseCheck("1A", lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent);
      if (minorCut1A) return minorCut1A;
      return "";
    }

    if (curLevel === "2A") {
      let jumpToMajor = false;
      let promoteTo3A = false;
      let demoteTo1A = false;
      if (player.isPitcher) {
        jumpToMajor = avgAbilityM >= 65 && lvlStats.ipOuts >= 135 && lvlEra <= 2.15;
        promoteTo3A = avgAbilityM >= 55 && lvlEra < 4.20 && (isRelieverM
          ? (lvlStats.g >= 20 && lvlStats.ipOuts >= 63 && (lvlEra <= 3.00 || (hasGoodPitchDef && lvlEra <= 3.35)))
          : (lvlStats.ipOuts >= 135 && (lvlEra <= 3.25 || (hasGoodPitchDef && lvlEra <= 3.60))));
        demoteTo1A = isRelieverM
          ? (lvlStats.g >= 14 && lvlStats.ipOuts >= 42 && lvlEra >= 5.20)
          : (lvlStats.ipOuts >= 75 && lvlEra >= 5.30);
      } else {
        jumpToMajor = avgAbilityM >= 65 && lvlStats.ab >= 210 && lvlOps >= 0.980;
        promoteTo3A = avgAbilityM >= 55 && lvlStats.ab >= 220 && lvlOps >= 0.700 && (lvlOps >= 0.815 || ((isDefOrSpeedSpec || hasStrongDefSpd) && lvlOps >= 0.755));
        demoteTo1A = lvlStats.ab >= 100 && lvlOps < 0.610;
      }
      if (!player.mlbHasReached40Man) {
        // 40人枠外マイナー契約選手は2Aからの飛び級メジャー昇格不可（必ず3A到達が条件）
        jumpToMajor = false;
      }
      if (jumpToMajor && Math.random() < 0.18) {
        const isFirstMaj2A = !player._firstMlbHighlightRecorded;
        player.mlbRosterStatus = "MAJOR";
        if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
        player.mlbMinorLevel = "3A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        player.mlbHasReached40Man = true;
        player._firstMlbHighlightRecorded = true;
        if (player.mlbContractType === "MINOR_INVITE") player.mlbContractType = "SPLIT_CONTRACT";
        player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
        updateMLBSplitEffectiveSalary();
        player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
        player.managerTrust = Math.min(78, (player.managerTrust || 50) + 18);
        const msg = `2Aでの圧巻の活躍により、3Aを経由せず【メジャー（40人枠）へ飛び級昇格】が決まりました！！\nメジャー昇格に伴い契約条件がメジャー年俸（${formatMoney(player.salary)}円）へ切り替わりました。`;
        recordCareerHighlight("🚀 MLB 2Aから3Aを経ずに飛び級でメジャー昇格（コールアップ）を達成！");
        await handleSeasonNotificationByPolicy(
          "career_milestone_major",
          { title: "🚀 【MLB】2Aからメジャー飛び級昇格！！", text: msg, btn: "いざメジャーの舞台へ！" },
          skipEvent,
          { text: isFirstMaj2A ? "2Aから飛び級で初MLB昇格を果たす" : "2Aからメジャーへ飛び級昇格", priority: "S", type: "promotion" }
        );
        return `<div style="background:#f0fff4; color:#2f855a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🚀 【MLB】2A→メジャー飛び級昇格！</b><br>${msg}</div>`;
      }
      if (promoteTo3A) {
        player.mlbMinorLevel = "3A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("3A")) player.mlbMinorSeasonHistory.push("3A");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.min(75, (player.managerTrust || 45) + 10);
        const msg = "2Aでの好成績と実力が評価され、メジャー直前の【3A（トリプルA）】昇格が決まりました！";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬆️ 【MLBマイナー】3A（トリプルA）昇格！", text: msg, btn: "メジャーまであと一歩！" },
          skipEvent,
          { text: "マイナー3A（トリプルA）へ昇格", priority: "A", type: "promotion" }
        );
        return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>⬆️ 【MLB】3A昇格！</b><br>${msg}</div>`;
      }
      if (demoteTo1A && Math.random() < 0.72) {
        player.mlbMinorLevel = "1A";
        player.mlbYearsAtCurrentLevel = 1;
        player.mlbLevelStartStats = saveLevelSnap();
        if (!player.mlbMinorSeasonHistory.includes("1A")) player.mlbMinorSeasonHistory.push("1A");
        updateMLBSplitEffectiveSalary();
        player.managerTrust = Math.max(15, (player.managerTrust || 45) - 8);
        const msg = "2Aでの深刻な成績不振が続き、【1A（シングルA）】へ再調整のため降格となりました…。";
        await handleSeasonNotificationByPolicy(
          "routine_roster_move",
          { title: "⬇️ 【MLBマイナー】1A降格通告", text: msg, btn: "1Aから出直す" },
          skipEvent,
          { text: "2Aから1Aへ降格", priority: "A", type: "negative" }
        );
        return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>⬇️ 【MLB】1A降格</b><br>${msg}</div>`;
      }
      const minorCut2A = await handleMlbMinorReleaseCheck("2A", lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent);
      if (minorCut2A) return minorCut2A;
      return "";
    }

    let isDominating3A = false;
    let isEmergencyCallup3A = false;
    let demoteTo2A = false;
    if (player.isPitcher) {
      const elite3APitch = lvlStats.ipOuts >= 90 && lvlEra <= 2.40 && avgAbilityM >= 54;
      const normalDom = isRelieverM
        ? (lvlStats.g >= 20 && lvlStats.ipOuts >= 63 && (lvlEra <= 2.90 || (hasGoodPitchDef && lvlEra <= 3.15)))
        : (lvlStats.ipOuts >= 110 && (lvlEra <= 3.15 || (hasGoodPitchDef && lvlEra <= 3.40)));
      const vetDom = avgAbilityM >= 66 && lvlStats.ipOuts >= 90 && lvlEra <= 3.15;
      isDominating3A = normalDom || vetDom || elite3APitch;
      const canFill = (player.mlbHasReached40Man || avgAbilityM >= 56) && (isRelieverM ? (lvlStats.g >= 12 && lvlStats.ipOuts >= 36 && lvlEra <= 3.55) : (lvlStats.ipOuts >= 66 && lvlEra <= 3.80));
      if (!isDominating3A && canFill) {
        const tmProf3AP = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED" };
        const phaseFillAdjP = (tmProf3AP.phase === "SELLER" && (player.age || 25) <= 26) ? 0.14 : (tmProf3AP.phase === "BUYER" ? -0.06 : 0);
        const fillProb = Math.max(0.05, (player.mlbHasReached40Man ? 0.28 : 0.12) + phaseFillAdjP);
        if (Math.random() < fillProb) isEmergencyCallup3A = true;
      }
      demoteTo2A = !player.mlbHasReached40Man && (isRelieverM
        ? (lvlStats.g >= 14 && lvlStats.ipOuts >= 42 && lvlEra >= 5.20)
        : (lvlStats.ipOuts >= 75 && lvlEra >= 5.30));
    } else {
      const elite3ABat = lvlStats.ab >= 110 && lvlOps >= 0.900 && avgAbilityM >= 54;
      const hasDefSpd3A = isDefOrSpeedSpec || hasStrongDefSpd || ((c2.uzr || 0) >= 3.0 && (player.stats?.defense || 0) >= 64) || ((c2.sb || 0) >= 18 && (player.stats?.speed || 0) >= 65);
      const normalDom = lvlStats.ab >= 130 && (lvlOps >= 0.835 || (hasDefSpd3A && lvlOps >= 0.745));
      const vetDom = avgAbilityM >= 66 && lvlStats.ab >= 110 && lvlOps >= 0.835;
      isDominating3A = normalDom || vetDom || elite3ABat;
      const canFill = (player.mlbHasReached40Man || avgAbilityM >= 56) && lvlStats.ab >= 80 && (lvlOps >= 0.790 || (isDefOrSpeedSpec && lvlOps >= 0.735));
      if (!isDominating3A && canFill) {
        const tmProf3AP = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED" };
        const phaseFillAdjP = (tmProf3AP.phase === "SELLER" && (player.age || 25) <= 26) ? 0.14 : (tmProf3AP.phase === "BUYER" ? -0.06 : 0);
        const fillProb = Math.max(0.05, (player.mlbHasReached40Man ? 0.28 : 0.12) + phaseFillAdjP);
        if (Math.random() < fillProb) isEmergencyCallup3A = true;
      }
      demoteTo2A = !player.mlbHasReached40Man && lvlStats.ab >= 100 && lvlOps < 0.610;
    }
    if ((player.mlbMinorSeasonHistory?.length || 1) >= 3 && avgAbilityM < 68) {
      // 同一シーズンで既に2階級昇格（例: 1A→2A→3A）済みの場合は、OVR68以上の超怪物以外は3段跳びメジャー昇格を抑制
      isDominating3A = false;
      isEmergencyCallup3A = false;
    }
    if (!player.mlbHasReached40Man) {
      // 非40人枠マイナー契約からのシーズン中メジャー昇格：3A到達＋圧倒的成績＋40人枠空き判定
      const canJumpNon40 = (player.mlbMinorSeasonHistory?.length || 1) < 3 || avgAbilityM >= 68;
      if (!canJumpNon40) {
        isDominating3A = false;
      } else if (player.isPitcher) {
        isDominating3A = (lvlStats.ipOuts >= 135 && lvlEra <= 2.40 && avgAbilityM >= 58)
          || (lvlStats.ipOuts >= 90 && lvlEra <= 2.30 && avgAbilityM >= 62)
          || (lvlStats.ipOuts >= 90 && lvlEra <= 3.30 && avgAbilityM >= 68);
      } else {
        isDominating3A = (lvlStats.ab >= 200 && lvlOps >= 0.900 && avgAbilityM >= 58)
          || (lvlStats.ab >= 150 && ((lvlOps >= 0.900 && avgAbilityM >= 62) || (lvlOps >= 0.840 && avgAbilityM >= 68) || (lvlOps >= 0.800 && avgAbilityM >= 58 && ((c2.uzr || 0) >= 4.0 || (c2.sb || 0) >= 20 || isDefOrSpeedSpec))));
      }
      if ((player.age || 25) <= 19) {
        isDominating3A = avgAbilityM >= 68 && (player.isPitcher
          ? (lvlStats.ipOuts >= 105 && lvlEra <= 2.10)
          : (lvlStats.ab >= 160 && lvlOps >= 0.940));
      }
      isEmergencyCallup3A = false;
      if (!isDominating3A && !player.isPitcher && lvlStats.ab >= 220 && lvlOps >= 0.820 && avgAbilityM >= 55) {
        const tmProfVet3A = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED" };
        const vetCallProb = tmProfVet3A.phase === "SELLER" ? 0.22 : 0.10;
        if (Math.random() < vetCallProb) isEmergencyCallup3A = true;
      }
      if (isDominating3A) {
        const tmProfNon40 = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(player.teamKey, player) : { phase: "BALANCED" };
        const isSuperStats3A = player.isPitcher
          ? ((lvlStats.ipOuts >= 120 && lvlEra <= 2.40) || (lvlStats.ipOuts >= 75 && lvlEra <= 2.00))
          : ((lvlStats.ab >= 150 && lvlOps >= 0.880) || ((c2.hr || 0) >= 22 && lvlOps >= 0.850));
        const highOvrSlotBonus = avgAbilityM >= 68 ? 0.24 : (avgAbilityM >= 64 ? 0.12 : 0);
        const openSlotProb = Math.min(0.88, (isSuperStats3A
          ? (tmProfNon40.phase === "SELLER" ? 0.62 : (tmProfNon40.phase === "BUYER" ? 0.24 : 0.48))
          : (tmProfNon40.phase === "SELLER" ? 0.45 : (tmProfNon40.phase === "BUYER" ? 0.10 : 0.30))) + highOvrSlotBonus);
        if (Math.random() >= openSlotProb) {
          isDominating3A = false;
        }
      }
    }
    if (isDominating3A || isEmergencyCallup3A) {
      const isFirstMaj3A = !player._firstMlbHighlightRecorded && (player.career1?.g || 0) === 0;
      player.mlbRosterStatus = "MAJOR";
      if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
      player.mlbLevelStartStats = saveLevelSnap();
      player.mlbHasReached40Man = true;
      player._firstMlbHighlightRecorded = true;
      if (player.mlbContractType === "MINOR_INVITE") {
        player.mlbContractType = "SPLIT_CONTRACT";
      }
      player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
      updateMLBSplitEffectiveSalary();
      player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
      player.managerTrust = Math.min(75, (player.managerTrust || 40) + (isEmergencyCallup3A ? 10 : 15));
      const baseCallupMsg = isEmergencyCallup3A
        ? "メジャー陣の故障者発生・枠空けに伴い、3Aでの堅実な働きが評価されて【メジャー補充昇格（コールアップ）】が決まりました！"
        : (player.isPitcher
          ? "3Aでの好投と総合力が認められ、メジャー（40人枠）昇格が決まりました！"
          : "3Aでの好成績と攻守の貢献が認められ、メジャー（40人枠）昇格が決まりました！");
      const msg = `${baseCallupMsg}\nメジャー昇格に伴い契約条件がメジャー年俸（${formatMoney(player.salary)}円）へ切り替わりました。`;
      if (isFirstMaj3A) {
        recordCareerHighlight("🗽 3Aでの活躍が認められ、念願のメジャー（40人枠）初昇格を果たす！");
      }
      await handleSeasonNotificationByPolicy(
        isFirstMaj3A ? "career_milestone_major" : "routine_roster_move",
        {
          title: isFirstMaj3A
            ? "🗽 【MLB】念願のメジャー初昇格（コールアップ）！"
            : (isEmergencyCallup3A ? "🚑⬆️ 【MLB】緊急補充コールアップ！" : "⬆️ 【MLB】メジャー昇格（コールアップ）！"),
          text: msg,
          btn: "メジャーの舞台へ！"
        },
        skipEvent,
        {
          text: isFirstMaj3A ? "念願の初MLB昇格を果たす" : "3Aからメジャー昇格（コールアップ）",
          priority: isFirstMaj3A ? "S" : "A",
          type: "promotion"
        }
      );
      return `<div style="background:#f0fff4; color:#2f855a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>${isEmergencyCallup3A ? "🚑⬆️ 【MLB】緊急コールアップ！" : "⬆️ 【MLB】メジャー昇格！"}</b><br>${msg}</div>`;
    }
    if (demoteTo2A && Math.random() < 0.72) {
      player.mlbMinorLevel = "2A";
      player.mlbYearsAtCurrentLevel = 1;
      player.mlbLevelStartStats = saveLevelSnap();
      if (!player.mlbMinorSeasonHistory.includes("2A")) player.mlbMinorSeasonHistory.push("2A");
      updateMLBSplitEffectiveSalary();
      player.managerTrust = Math.max(18, (player.managerTrust || 45) - 8);
      const msg = "3Aでの打撃・投球不振が続き、【2A（ダブルA）】へ降格となりました…。";
      await handleSeasonNotificationByPolicy(
        "routine_roster_move",
        { title: "⬇️ 【MLBマイナー】2A降格通告", text: msg, btn: "2Aで立て直す" },
        skipEvent,
        { text: "3Aから2Aへ降格", priority: "A", type: "negative" }
      );
      return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>⬇️ 【MLB】2A降格</b><br>${msg}</div>`;
    }
    // 40人枠入りのまま3Aにいる当落線上の選手（35〜40番目）は新戦力補強・60日IL復帰による押し出しDFA対象
    const curTeamG3A = c1.teamG || 0;
    if (player.mlbHasReached40Man && player.mlbContractType !== "MAJOR_GUARANTEED" && curTeamG3A >= 45 && !isDominating3A) {
      const optsLeft3A = getMlbOptionsLeft(player);
      const isProtectedYoung40 = (player.age || 25) <= 24 && optsLeft3A >= 1 && avgAbilityM >= 58;
      if (!isProtectedYoung40) {
        const isBubble3A = optsLeft3A === 0 || avgAbilityM < 55 || (player.age || 25) >= 26;
        const push3AProb = isBubble3A ? (optsLeft3A === 0 ? 0.14 : 0.06) : 0.015;
        if (Math.random() < push3AProb) {
          const pushReason3A = Math.random() < 0.45 ? "IL_RETURN" : "ROSTER_ADD";
          return await handleMlbMidSeasonDFA(getMlbServiceYears(player), { reasonType: pushReason3A });
        }
      }
    }
    const minorCut3A = await handleMlbMinorReleaseCheck("3A", lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent);
    if (minorCut3A) return minorCut3A;
  }
  return "";
}

/**
 * マイナー契約（40人枠外）のシーズン中戦力外（リリース）判定。
 * 春季キャンプ終盤・7月MLBドラフト直後・8月トレード期限直後の3大整理期に発動。
 */
async function handleMlbMinorReleaseCheck(curLevel, lvlStats, lvlOps, lvlEra, avgAbilityM, skipEvent = false) {
  if (!player || player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MINORS") return "";
  if (player.mlbHasReached40Man || player.mlbContractType === "MAJOR_GUARANTEED") return "";
  if (player.mlbDraftJulyEntryYear === player.calendarYear) return "";
  const curTeamG = player.current1?.teamG || 0;

  // 3つのシーズン中ピーク時期＋月次常時枠整理判定（全階級R/1A/2A/3Aで年間いつでもリリースあり）
  let phaseKey = "";
  let phaseLabel = "";
  let isOffPeakCheck = false;
  if (curTeamG <= 18 && (player.proYear || 1) >= 2) {
    phaseKey = "SPRING_CUT";
    phaseLabel = "春季キャンプ終盤の開幕ロースター確定";
  } else if (curTeamG >= 90 && curTeamG < 108) {
    phaseKey = "JULY_DRAFT_CUT";
    phaseLabel = "7月MLBドラフト・国際アマチュア契約の新人大量加入に伴う枠整理";
  } else if (curTeamG >= 110 && curTeamG < 128) {
    phaseKey = "AUG_TRADE_CUT";
    phaseLabel = "8月トレード期限後・有望株昇格に伴うロースター整理";
  } else if (curTeamG > 18 && curTeamG < 145) {
    phaseKey = `MID_${Math.floor(curTeamG / 20)}`;
    phaseLabel = "シーズン中のドメスティック・リザーブリスト（165人上限）枠整理";
    isOffPeakCheck = true;
  }
  if (!phaseKey) return "";

  const doneKey = `${player.calendarYear}_${phaseKey}`;
  if (player.mlbMinorCutPhaseDone === doneKey) return "";
  player.mlbMinorCutPhaseDone = doneKey;

  const age = player.age || 25;
  const mlbYrs = player.mlbYearsCount || 1;
  const lvlYrs = (typeof player.mlbYearsAtCurrentLevel === "number" && player.mlbYearsAtCurrentLevel >= 1)
    ? player.mlbYearsAtCurrentLevel
    : Math.max(1, Math.min(mlbYrs, 2));
  if (curLevel === "DSL" && age <= 17 && lvlYrs <= 2) return "";
  const bgCutTxt = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? amateur.backgroundHistory : "";
  const isCollegeDraft = bgCutTxt.includes("大卒") || bgCutTxt.includes("D1");
  const isHsOrLatam = Boolean(player.startAge16Latam)
    || (!isCollegeDraft && (bgCutTxt.includes("高卒") || bgCutTxt.includes("16歳") || bgCutTxt.includes("国際FA") || (age - mlbYrs) <= 19));
  const isLowerMinor = curLevel === "DSL" || curLevel === "R" || curLevel === "1A";
  const isUpperMinor = curLevel === "2A" || curLevel === "3A";

  // DSL・R・1Aは年齢縛りを廃止し「年数ベース（現階級滞在年数・組織在籍年数）」で停滞判定
  let isStagnant = false;
  let isSeverelyStagnant = false;
  if (curLevel === "DSL") {
    isStagnant = lvlYrs >= 3 || mlbYrs >= 3;
    isSeverelyStagnant = lvlYrs >= 4 || mlbYrs >= 4;
  } else if (curLevel === "R") {
    isStagnant = lvlYrs >= (isHsOrLatam ? 3 : 2) || mlbYrs >= (isHsOrLatam ? 4 : 3);
    isSeverelyStagnant = lvlYrs >= (isHsOrLatam ? 4 : 3) || mlbYrs >= (isHsOrLatam ? 5 : 4);
  } else if (curLevel === "1A") {
    isStagnant = lvlYrs >= (isCollegeDraft ? 2 : 3) || mlbYrs >= (isCollegeDraft ? 3 : 5);
    isSeverelyStagnant = lvlYrs >= (isCollegeDraft ? 3 : 4) || mlbYrs >= (isCollegeDraft ? 4 : 6);
  }

  // 2A・3Aは年数上限を設けず直近成績を最重視。好成績（投手 ipOuts>=36 & ERA<=3.55 / 野手 ab>=60 & OPS>=.765）なら年齢・滞在年数を問わず原則リリースしない
  const c2Rel = player.current2 || {};
  const normPosRel = resolveEvalPosKey(player);
  const isUpMidRel = ["C", "SS", "2B", "CF"].includes(normPosRel);
  const isDefOrSpeedSpecRel = !player.isPitcher && ((player.stats?.defense || 0) >= 70 || (player.stats?.speed || 0) >= 72 || (isUpMidRel && (player.stats?.defense || 0) >= 65));
  const hasGoodLvlPerf = player.isPitcher
    ? (lvlStats.ipOuts >= 36 && !isNaN(lvlEra) && lvlEra <= (isUpperMinor ? 3.55 : 3.70))
    : ((lvlStats.ab >= 60 && lvlOps >= (isUpperMinor ? 0.765 : 0.740)) || ((isDefOrSpeedSpecRel || (c2Rel.uzr || 0) >= 4.0 || (c2Rel.sb || 0) >= 18) && lvlStats.ab >= 50 && lvlOps >= 0.660));
  if (hasGoodLvlPerf && (isUpperMinor || !isSeverelyStagnant)) return "";

  let cutProb = 0;
  const isPoorLvl = player.isPitcher
    ? (isUpperMinor ? (lvlStats.ipOuts >= 75 && !isNaN(lvlEra) && lvlEra >= 4.90) : (lvlStats.ipOuts >= 45 && !isNaN(lvlEra) && lvlEra >= 5.10))
    : (isUpperMinor ? (lvlStats.ab >= 120 && lvlOps < 0.650) : (lvlStats.ab >= 75 && lvlOps < 0.630));
  const isSeverePoorLvl = isUpperMinor && (player.isPitcher
    ? (lvlStats.ipOuts >= 75 && !isNaN(lvlEra) && lvlEra >= 5.80)
    : (lvlStats.ab >= 120 && lvlOps < 0.580));

  if (isLowerMinor) {
    if (isStagnant) cutProb += 0.24;
    if (isSeverelyStagnant) cutProb += 0.22;
    if (isCollegeDraft && curLevel === "1A" && lvlYrs >= 2 && isStagnant) cutProb += 0.10;
  }
  if (isPoorLvl) cutProb += isUpperMinor ? 0.34 : 0.22;
  if (isSeverePoorLvl) cutProb += 0.18;
  if (avgAbilityM < 50) cutProb += isUpperMinor ? 0.08 : 0.12;
  if (phaseKey === "SPRING_CUT" && (player.mlbConsecutiveMinorYears || 0) >= 2 && !isUpperMinor) cutProb += 0.10;
  // 7月ドラフト後はR/1Aで新人の枠空け押し出しが激化
  if (phaseKey === "JULY_DRAFT_CUT" && (curLevel === "R" || curLevel === "1A")) cutProb += 0.14;
  // 契約金・ドラフト順位（下位・UDFA・低評価留学は見切りが早く、上位1〜2巡目および高額国際FA若手は一定保護）
  const isBonusIntlProspect = player.mlbDraftRound == null && !player.mlbIsLowStudyRoute
    && (Boolean(player.startAge16Latam) || isHsOrLatam || (player.nationality && player.nationality !== "USA"));
  const isProtectedTopOrIntl = (player.mlbDraftRound != null && player.mlbDraftRound <= 2 && mlbYrs <= (isCollegeDraft ? 3 : 4))
    || (isBonusIntlProspect && mlbYrs <= 4);
  if (isProtectedTopOrIntl) {
    cutProb -= 0.14;
  } else if (player.mlbDraftRound == null || player.mlbDraftRound >= 5) {
    cutProb += 0.10;
  }
  // 致命的な弱点・守備位置限定・故障稼働率低下
  if (player.isPitcher && (player.stats?.control || 50) < 42) cutProb += 0.10;
  if (!player.isPitcher && ((player.stats?.eye || 50) < 40 || ((player.posKey === "1B" || player.posKey === "DH") && (player.stats?.power || 50) < 58))) cutProb += 0.10;
  if ((player.seasonInjuryGames || 0) >= 45 || (player.injuryGamesLeft || 0) >= 25) cutProb += 0.12;
  // 2A・3Aは並成績以下(!hasGoodLvlPerf)かつ能力不足(avgAbilityM<54)で「2Aに3年以上停滞」または「3Aで30歳以上のデプス押し出し」時のみ控えめに加算
  if (isUpperMinor && !hasGoodLvlPerf && avgAbilityM < 54) {
    if (curLevel === "2A" && lvlYrs >= 3) {
      cutProb += lvlYrs >= 4 ? 0.14 : 0.10;
    } else if (curLevel === "3A" && age >= 30) {
      cutProb += age >= 32 ? 0.14 : 0.10;
    }
  }

  // ルーキー〜1A（およびDSL）の若手（停滞ライン未満）は通常育成保護
  if (isLowerMinor && !isStagnant && !isPoorLvl && mlbYrs <= (isCollegeDraft ? 2 : 3)) cutProb *= 0.25;
  // 2A・3Aの若手有望株および上位ドラフト・国際FA初期育成期間は降格・再調整を優先し即リリースを抑止
  if (isUpperMinor && age <= 22 && mlbYrs <= (isCollegeDraft ? 3 : 4) && avgAbilityM >= 52) cutProb *= 0.20;
  if (isProtectedTopOrIntl && mlbYrs <= (isCollegeDraft ? 2 : 3) && avgAbilityM >= 48 && !isSeverelyStagnant) cutProb *= 0.25;
  if (isOffPeakCheck) cutProb *= 0.35;

  if (cutProb <= 0.08 || Math.random() >= Math.min(0.78, cutProb)) return "";

  const curTeamName = getTeamInfo(player.teamKey).name;
  await showAlertModal(
    `✂️ 【MLBマイナー】契約解除（リリース）通告`,
    `${phaseLabel}に伴い、${curTeamName}傘下（${curLevel}）から自由契約（リリース）を通告されました。\n\nマイナー契約にはDFAのような猶予期間やウェイバー公示がなく、即座に自由契約となります。次の進路を選択してください。`,
    "次の進路を選ぶ",
    { policyKey: "mlb_roster_rules", forceShow: true }
  );
  recordCareerHighlight(`✂️ ${phaseLabel}により${curTeamName}傘下(${curLevel})を自由契約（リリース）。`);
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`${curTeamName}傘下(${curLevel})をリリース`, { priority: "S", type: "injury" });
  }

  const nextChoice = await triggerEvent({
    title: "🧭 マイナー自由契約（リリース）後の進路選択",
    policyKey: "mlb_roster_rules",
    forceShow: true,
    text: `${curTeamName}傘下をリリースされました。他球団探索とセカンドキャリアを比較して次の進路を選択してください。`,
    choices: [
      { label: `🗽 他球団のマイナー契約（${curLevel}・招待選手）オファーを探す`, value: "minor_offer" },
      { label: "🇯🇵 日本・アジア球界（NPB/KBO/CPBL）や独立リーグへ進む", value: "asia_or_indie" },
      ...getSecondCareerModalChoices(player).choices
    ]
  });

  if (typeof nextChoice === "string" && nextChoice.startsWith("SEC_CAREER:")) {
    const scMin = applySecondCareerSelection(player, nextChoice, `${phaseLabel}・マイナーリリース`);
    player.isRetired = true;
    return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>🏁 【マイナー自由契約→現役引退】</b><br>${scMin}へのセカンドキャリアを選択しました。</div>`;
  }

  if (nextChoice === "minor_offer") {
    const mRes = await startMLBChallenge("MLB マイナーFA", null, []);
    if (mRes.moved) {
      return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>🗽 【マイナーリリース→再契約】</b><br>${mRes.log}</div>`;
    }
    await showAlertModal(
      "📭 MLB他球団マイナーオファーなし",
      `MLB他球団のマイナー契約（${curLevel}・招待選手）への獲得調査を行いましたが、条件面で折り合わずオファーは1件も届きませんでした…。\n続いて日本・アジア球界や独立リーグなど次の移籍先を探します。`,
      "次へ"
    );
    const npbLog = await returnToNPBFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 });
    return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>✂️ 【マイナー自由契約】</b><br>他球団マイナーからの獲得オファーはなく、次の道を模索しました。</div>` + npbLog;
  } else if (nextChoice === "asia_or_indie") {
    const npbLog = await returnToNPBFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 });
    return `<div style="background:#fffaf0; color:#744210; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #dd6b20;"><b>🌏 【マイナー自由契約→転身】</b></div>` + npbLog;
  }

  player.isRetired = true;
  return `<div style="background:#edf2f7; color:#2d3748; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #4a5568;"><b>🎤 【現役引退】</b><br>マイナー戦力外を機に現役引退を決断しました。</div>`;
}

/**
 * 9月ロースター拡大（セプテンバー・コールアップ）：2A/3Aで好成績の若手を9月（135試合〜）にメジャー昇格させる。
 */
async function checkMlbSeptemberCallup(prevTeamG, skipEvent = false) {
  if (!player || player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MINORS") return "";
  if (prevTeamG >= 135 || (player.current1?.teamG || 0) < 135) return "";
  if (player.septemberCallupCheckedThisYear) return "";
  if ((player.injuryGamesLeft || 0) > 0 || (player.rehabGamesLeft || 0) > 0) return "";

  player.septemberCallupCheckedThisYear = true;
  const curLevel = getMlbMinorLevel(player);
  if (curLevel !== "2A" && curLevel !== "3A") return "";
  if (!player.mlbHasReached40Man && curLevel !== "3A") return "";

  const isYoungProspect = (player.age || 25) <= 25 || ((player.age || 25) <= 26 && (player.proYear || 1) <= 4);

  const c2 = player.current2 || {};
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const isTopProspect = Boolean(player.mlbDraftRound && player.mlbDraftRound <= 2);
  if ((player.mlbMinorSeasonHistory?.length || 1) >= 3 && avgStat < 66) return "";

  let qualified = false;
  let hasHigh3APerf = false;
  let isMediocrePerf = false;
  let perfSummary = "";
  if (player.isPitcher) {
    const isReliever = (player.pitcherRole || "SP") !== "SP";
    const era = parseFloat(calcPitcherRates(c2).era);
    const ipOuts = c2.ipOuts || 0;
    const g = c2.g || 0;
    if (!isNaN(era)) {
      hasHigh3APerf = curLevel === "3A" && ((ipOuts >= 75 && era <= 2.70) || (isReliever && ipOuts >= 54 && era <= 2.40));
      if (!player.mlbHasReached40Man) {
        qualified = avgStat >= 58 && ((ipOuts >= 75 && era <= 2.70) || (isReliever && ipOuts >= 54 && era <= 2.40));
      } else if (isReliever) {
        qualified = g >= 20 && ipOuts >= 60 && (era <= 3.10 || (avgStat >= 62 && era <= 3.35));
      } else {
        qualified = ipOuts >= 105 && (era <= 3.30 || (avgStat >= 62 && era <= 3.55));
      }
      isMediocrePerf = era > 3.15;
      perfSummary = `${curLevel}: ${g}登板 ${formatInnings(ipOuts)}回 防御率${era.toFixed(2)}`;
    }
  } else {
    const ab = c2.ab || 0;
    const r2 = calcRates(c2);
    const ops = parseFloat(r2.ops) || 0;
    const normPosSep = resolveEvalPosKey(player);
    const isUpMidSep = ["C", "SS", "2B", "CF"].includes(normPosSep);
    const isDefOrSpeed = (player.stats?.defense || 0) >= 70 || (player.stats?.speed || 0) >= 72 || (isUpMidSep && (player.stats?.defense || 0) >= 65);
    hasHigh3APerf = curLevel === "3A" && ab >= 110 && ops >= 0.860;
    qualified = !player.mlbHasReached40Man
      ? (avgStat >= 58 && ab >= 110 && (ops >= 0.860 || (ops >= 0.790 && ((c2.uzr || 0) >= 4.0 || (c2.sb || 0) >= 20 || isDefOrSpeed))))
      : (ab >= 140 && (ops >= 0.790 || (isDefOrSpeed && ops >= 0.720) || ((c2.sb || 0) >= 18 && ops >= 0.720) || ((c2.uzr || 0) >= 3.5 && ops >= 0.720) || (avgStat >= 62 && ops >= 0.750)));
    isMediocrePerf = ops < 0.785;
    perfSummary = `${curLevel}: ${c2.g || 0}試合 打率${r2.avg} ${c2.hr || 0}本 OPS ${r2.ops}`;
  }

  if (!isYoungProspect && !(hasHigh3APerf && (player.age || 25) <= 28)) return "";
  if (!player.mlbHasReached40Man && (player.age || 25) <= 19 && !(hasHigh3APerf && avgStat >= 68)) return "";
  if (!qualified) return "";

  let callupProb = curLevel === "3A" ? (!player.mlbHasReached40Man ? 0.12 : 0.30) : 0.10;
  if (isTopProspect) callupProb += 0.08;
  if (avgStat >= 62) callupProb += 0.06;
  if (hasHigh3APerf && avgStat >= 64) callupProb += (avgStat >= 68 ? 0.36 : 0.24);
  if (isMediocrePerf && !hasHigh3APerf) callupProb *= 0.65;
  if (typeof getMlbTeamProfile === "function") {
    const tmProfSep = getMlbTeamProfile(player.teamKey, player);
    if (tmProfSep.phase === "SELLER") callupProb += 0.08;
    else if (tmProfSep.phase === "BUYER") callupProb -= 0.08;
  }
  const maxSepCallupCap = (hasHigh3APerf && avgStat >= 64) ? 0.78 : 0.45;
  callupProb = Math.min(maxSepCallupCap, Math.max(0.05, callupProb));

  if (Math.random() >= callupProb) return "";

  const isFirstMajor = (!player._firstMlbHighlightRecorded) && !player.mlbHasReached40Man && (player.career1?.g || 0) === 0;
  const wasOn40Man = Boolean(player.mlbHasReached40Man);
  player.mlbRosterStatus = "MAJOR";
  if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
  player.mlbMinorLevel = "3A";
  player.mlbYearsAtCurrentLevel = 1;
  player.mlbHasReached40Man = true;
  player._firstMlbHighlightRecorded = true;
  player.mlbSeptemberCallupThisYear = true;
  player.mlbSeptemberFirst40ManThisYear = !wasOn40Man;
  if (player.mlbContractType === "MINOR_INVITE") {
    player.mlbContractType = "SPLIT_CONTRACT";
  }
  player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || 12000);
  updateMLBSplitEffectiveSalary();
  player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
  player.managerTrust = Math.min(76, (player.managerTrust || 45) + 12);
  player.fanSupport = Math.min(100, (player.fanSupport || 50) + 5);

  const callupTitle = isFirstMajor
    ? "🌟 【9月ロースター拡大】念願のメジャー初昇格！"
    : "⬆️ 【9月ロースター拡大】セプテンバー・コールアップ！";
  const callupMsg = `9月のロースター拡大枠（セプテンバー・コールアップ）に伴い、${curLevel}での活躍（${perfSummary}）が認められてメジャー昇格が決まりました！\nシーズン終盤のメジャーの舞台で爪痕を残しましょう！`;
  recordCareerHighlight(`🌟 9月ロースター拡大（セプテンバー・コールアップ）で${curLevel}から${isFirstMajor ? "メジャー初昇格" : "メジャー昇格"}！`);

  await handleSeasonNotificationByPolicy(
    isFirstMajor ? "career_milestone_major" : "routine_roster_move",
    { title: callupTitle, text: callupMsg, btn: "メジャーの舞台へ！" },
    skipEvent,
    {
      month: 9,
      text: isFirstMajor ? "9月拡大枠で念願の初MLB昇格を果たす" : "9月拡大枠でメジャー昇格",
      priority: isFirstMajor ? "S" : "A",
      type: "promotion"
    }
  );

  return `<div style="background:#f0fff4; color:#2f855a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>${callupTitle}</b><br>${callupMsg}</div>`;
}

/**
 * 3A/2Aで活躍中の「4A選手」に対する、NPB/KBO/CPBLからのシーズン中バイアウト（譲渡金移籍）オファー判定
 */
async function checkAsianBuyoutOfferFor4A(prevTeamG, skipEvent = false) {
  if (!player || player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MINORS") return "";
  // MLBメジャー契約（40人枠内）または高年俸（1億円以上）の選手にはバイアウト引き抜きを発生させない
  if (player.mlbContractType === "MAJOR_GUARANTEED" || player.mlbContractType === "MAJOR" || player.mlbRosterStatus === "40MAN" || (player.salary || 0) >= 10000) return "";
  // NPB等からMLBへ移籍した初年度（MLB在籍1年目）は昇格争いに専念し、バイアウト引き抜きを発生させない
  if ((player.mlbYearsCount || 1) <= 1) return "";
  const curTeamG = player.current1?.teamG || 0;
  if (curTeamG < 75 || curTeamG > 108 || prevTeamG >= 108) return "";
  if (player.asianBuyoutCheckedYear === player.calendarYear) return "";

  const curLevel = getMlbMinorLevel(player);
  const optsLeftCheck4A = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) : 3;
  if (curLevel !== "3A") return "";
  if (player.mlbHasReached40Man && optsLeftCheck4A > 0) return "";
  const age = player.age || 25;
  if (age < 24 || age > 34) return "";

  const c2 = player.current2 || {};
  let is4AStar = false;
  let perfTxt = "";
  if (player.isPitcher) {
    const era = parseFloat(calcPitcherRates(c2).era);
    is4AStar = (c2.ipOuts || 0) >= 60 && !isNaN(era) && era <= 3.40;
    perfTxt = `${curLevel} 防御率${era.toFixed(2)}`;
  } else {
    const r2 = calcRates(c2);
    const ops = parseFloat(r2.ops) || 0;
    is4AStar = (c2.ab || 0) >= 90 && ops >= 0.830;
    perfTxt = `${curLevel} 打率${r2.avg} ${c2.hr || 0}本 OPS ${r2.ops}`;
  }
  if (!is4AStar) return "";

  player.asianBuyoutCheckedYear = player.calendarYear;
  const buyoutMonth = estimateCurrentMonth(player);
  const buyoutCtx = { eventType: "BUYOUT", fromLeague: "MLB", month: buyoutMonth };
  const buyoutCandidates = ["NPB", "KBO", "CPBL"].map(lg => ({
    lg,
    prob: calculateCrossLeagueOfferChance(player, lg, buyoutCtx)
  })).filter(x => x.prob > 0);
  if (buyoutCandidates.length === 0) return "";
  const chosenCand = buyoutCandidates[Math.floor(Math.random() * buyoutCandidates.length)];
  const targetLg = chosenCand.lg;
  const buyoutProb4A = Math.max(0.10, Math.min(0.20, chosenCand.prob));
  if (Math.random() >= buyoutProb4A) return "";
  const isForeignInTarget4A = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, targetLg);
  const returnCalc4A = targetLg === "NPB"
    ? calculateNpbReturnOffer(player)
    : (targetLg === "KBO" ? calculateKboReturnOffer(player) : calculateCpblReturnOffer(player));
  if (!returnCalc4A || returnCalc4A.requiresDraft || !(returnCalc4A.salary > 0)) return "";
  const slotLabel4A = isForeignInTarget4A
    ? (targetLg === "NPB"
      ? "1軍助っ人外国人枠"
      : (targetLg === "KBO" && returnCalc4A.slotType === "ASIA_QUARTER" ? "アジアクォーター枠" : "外国人選手枠"))
    : "国内ローカル枠";
  const poolObj = targetLg === "NPB" ? teamsData : (targetLg === "KBO" ? kboTeamsData : cpblTeamsData);
  const tKeys = Object.keys(poolObj);
  const pickKey = tKeys[Math.floor(Math.random() * tKeys.length)];
  const tm = poolObj[pickKey];
  const offerSal = returnCalc4A.salary;
  const buyoutFee = Math.round((offerSal * 0.45) / 100) * 100;

  const buyoutValuation = getOfferValuationLabel(offerSal, player.salary || 560, targetLg);
  const buyoutReasonLine = getCrossLeagueOfferReasonText(player, targetLg, buyoutCtx);

  const choice = await triggerEvent({
    title: `🌏 【4A選手引き抜き】${targetLg}球団からバイアウト移籍オファー！`,
    policyKey: "mlb_roster_rules",
    forceShow: true,
    text: `${buyoutReasonLine}\n\n${curLevel}での活躍（${perfTxt}）に注目した${targetLg}の【${tm.name}】が、現MLB球団へ譲渡金（バイアウト ${formatMoney(buyoutFee)}円）を支払ってでも「主軸助っ人」として獲得したいと打診してきました！\n\n`
      + `【提示条件】 単年 年俸 ${formatMoney(offerSal)}円（${slotLabel4A} / ${buyoutValuation}）\n`
      + `※現在の年俸（${formatMoney(player.salary || 560)}円）との比較を踏まえ、海を渡りアジアで勝負するか、MLB昇格の夢を追い続けるかを選択できます。`,
    choices: [
      { label: `✈️ オファーを受諾し、${tm.name}（${targetLg}）へ即移籍する！`, value: "accept" },
      { label: `🇺🇸 断ってMLB昇格の夢を追い続ける（現マイナー年俸${formatMoney(player.salary || 560)}円 / ${curLevel}残留）`, value: "decline" }
    ]
  });

  if (choice !== "accept") {
    return `<div style="background:#f8fafc; color:#475569; padding:6px 10px; border-radius:6px; margin:4px 0; border-left:3px solid #94a3b8;">ℹ️ <b>【${targetLg}オファー辞退】</b> ${tm.name}からの助っ人オファー（年俸${formatMoney(offerSal)}円）を断り、MLB挑戦を継続します。</div>`;
  }

  applyCrossLeagueTransition(targetLg, {
    teamKey: pickKey,
    salary: offerSal,
    years: 1,
    contractYearsLeft: 0,
    isIkusei: false,
    kboSlotType: (returnCalc4A.slotType && returnCalc4A.slotType !== "DOMESTIC") ? returnCalc4A.slotType : null,
    defaultKboForeignSlot: "FOREIGN",
    managerTrust: 62,
    fanSupport: 60,
    resetRivalRating: false,
    resetTeamMoveCounts: false,
    midSeasonReason: "バイアウト途中移籍"
  });
  if (typeof updateUI === "function") updateUI();
  recordCareerHighlight(`🌏 ${curLevel}（4A）からバイアウト移籍で${targetLg}・${tm.name}へ助っ人入団（年俸${formatMoney(offerSal)}円）。`);
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`4Aバイアウトで${targetLg}・${tm.name}へ移籍`, { month: buyoutMonth, priority: "S", type: "promotion" });
  }
  return `<div style="background:#eff6ff; color:#1e40af; padding:10px 14px; border-radius:6px; margin:8px 0; border-left:5px solid #2563eb;"><b>✈️ 【${targetLg}助っ人移籍成立！】</b> ${tm.name}がバイアウトを支払い獲得決定！（年俸 ${formatMoney(offerSal)}円／今月でMLB出場を打ち切り、移籍準備・契約交渉期間を経て翌月から合流）</div>`;
}

async function handleMlbMidSeasonDFA(srvYears, opts = {}) {
  const curTeamName = getTeamInfo(player.teamKey).name;
  const srvDaysMod = (player.mlbServiceDays || 0) % 172;
  const reasonType = opts.reasonType || "REFUSAL";
  let refusalBasis = "";
  let dfaLead = `成績不振により${curTeamName}からDFA（40人枠外し）を通告されました。`;
  if (reasonType === "OUT_OF_OPTIONS") {
    refusalBasis = `マイナーオプション切れ（残0回のため降格には40人枠外しが必須）`;
    dfaLead = `成績不振・枠調整に伴い${curTeamName}はマイナー降格を希望していますが、マイナーオプションが切れているためDFA（事実上の戦力外）となりました。`;
  } else if (reasonType === "OPTION_LIMIT_5") {
    refusalBasis = `1シーズンオプション降格上限（年5回）到達のため通常降格不可`;
    dfaLead = `今季すでに上限の5回オプション降格が行われており、規定により6回目以降のマイナー降格にはDFA（40人枠外し）が必須となりました。`;
  } else if (reasonType === "ROSTER_ADD" || reasonType === "ROSTER_CRUNCH") {
    refusalBasis = `新戦力補強（トレード・FA）に伴う40人枠の押し出し`;
    dfaLead = `${curTeamName}が新戦力を40人枠に登録する空き枠を作るため、当落線上にいたあなたが押し出しでDFAを通告されました。`;
  } else if (reasonType === "IL_RETURN") {
    refusalBasis = `60日間の故障者リスト（IL）からの選手復帰に伴う枠空け`;
    dfaLead = `長期離脱（60日IL）していた主力選手の復帰に伴い40人枠を空ける必要が生じ、${curTeamName}からDFAを通告されました。`;
  } else if (reasonType === "RULE5_PROTECT") {
    refusalBasis = `11月のルール5ドラフト対策（若手有望株の40人枠保護）`;
    dfaLead = `ルール5ドラフトでの引き抜きを防ぐためマイナーの若手有望株を40人枠へ登録することになり、押し出しでDFAを通告されました。`;
  } else if (reasonType === "VETERAN_SLUMP_FINAL") {
    refusalBasis = `大型契約最終年での成績低迷による枠整理`;
    dfaLead = `残りの年俸を球団が負担してでも40人枠を空けたいとの判断から、${curTeamName}よりDFAを通告されました。`;
  } else if (reasonType === "MULTIYEAR_SLUMP_BUYOUT") {
    refusalBasis = `複数年契約中の極度な成績低迷によるバイアウト枠整理`;
    dfaLead = `複数年契約の途中ではあるものの、残りの年俸を球団が負担してでも戦力枠を空ける判断が下され、${curTeamName}よりDFAを通告されました。`;
  } else if (reasonType === "RULE5_RETURN") {
    refusalBasis = `ルール5ドラフト加入選手（メジャー26人枠維持義務あり）`;
    dfaLead = `ルール5ドラフトで加入したものの結果を残せず、${curTeamName}の26人枠から外れてDFAとなりました。`;
  } else {
    refusalBasis = srvYears >= 5
      ? `MLBサービスタイム ${srvYears}年${srvDaysMod}日（5年以上のためマイナー降格拒否権保有）`
      : `メジャー完全保証契約（マイナー降格拒否条項付）`;
  }

  const isOffseasonDfa = reasonType === "RULE5_PROTECT" || Boolean(player._inOffseasonWrap);
  const curTeamGDfa = player.current1?.teamG || 0;
  // シーズン補強期間（7月末・108試合目）終了後はトレード不可だが、ウェーバー・クレームによる他球団移籍は可能
  const isAfterTradeDeadline = !isOffseasonDfa && curTeamGDfa > 108;
  const isAfterPsDeadline = !isOffseasonDfa && curTeamGDfa >= 135;

  const deadlineNoteDfa = isAfterTradeDeadline
    ? (isAfterPsDeadline
      ? "\n※トレードデッドライン終了後かつ8月31日以降のため、他球団移籍は「ウェーバー・クレーム」のみ可能で、移籍先の今季ポストシーズン出場資格は対象外となります。"
      : "\n※トレードデッドライン（7月末）終了後のためトレード移籍はできませんが、ウェーバー・クレームによる他球団移籍は可能です。")
    : "";
  if (typeof updateUI === "function") updateUI();

  // MLB規約通り、DFA通告後は7日間のウェーバー公示／トレード交渉期間を内部で自動判定し、結果を1モーダルで提示する
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const trackBonus = Math.min(0.18, ((player.mlbTitlesCount || 0) * 0.07) + ((player.totalTitles || 0) * 0.025));
  const agePenalty = Math.max(0, (player.age || 25) - 31) * 0.055;
  const curSalDfa = player.salary || 0;
  const salaryMarketAdj = curSalDfa <= 25000
    ? 0.10
    : (curSalDfa >= 150000 ? -0.45 : (curSalDfa >= 80000 ? -0.30 : (curSalDfa >= 50000 ? -0.15 : 0)));
  const isUntradeableBadContract = curSalDfa >= 150000 && (player.contractYearsLeft || 0) >= 2;
  const isWashedVet = (player.age || 25) >= 34 && avgStat <= 50;
  let claimProb = isUntradeableBadContract
    ? 0
    : Math.max(0.05, Math.min(0.75, 0.28 + (avgStat - 55) * 0.022 + trackBonus + salaryMarketAdj - agePenalty));
  if (isWashedVet) {
    claimProb = Math.min(claimProb, 0.12);
  }

  // Case 1: 7日間のウェーバー期間中に他球団がクレーム／トレード獲得
  if (Math.random() < claimProb) {
    const mlbKeys = Object.keys(mlbTeamsData).filter(k => k !== player.teamKey);
    const curLgWaiver = (mlbTeamsData[player.teamKey] && mlbTeamsData[player.teamKey].league) || null;
    const isCheapYoungClaim = curSalDfa <= 35000 && (player.age || 25) <= 29;
    const isExpensiveVetClaim = curSalDfa >= 50000 || (player.age || 25) >= 30;
    const weightedTeams = mlbKeys.map(k => {
      const prof = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(k, player) : null;
      const ph = (prof && prof.phase) || "BALANCED";
      let w = 1.0;
      if (isCheapYoungClaim) {
        w = ph === "SELLER" ? 5.0 : (ph === "BALANCED" ? 2.2 : 0.8);
      } else if (isExpensiveVetClaim) {
        w = ph === "BUYER" ? 3.5 : (ph === "BALANCED" ? 2.0 : 0.6);
      } else {
        w = ph === "SELLER" ? 3.0 : (ph === "BALANCED" ? 2.2 : 1.2);
      }
      if (!isOffseasonDfa && curLgWaiver && mlbTeamsData[k] && mlbTeamsData[k].league === curLgWaiver) {
        w *= 1.4;
      }
      return { key: k, weight: w };
    });
    const totalW = weightedTeams.reduce((s, t) => s + t.weight, 0);
    let rW = Math.random() * totalW;
    let newTeamKey = weightedTeams[0].key;
    for (const wt of weightedTeams) {
      rW -= wt.weight;
      if (rW <= 0) { newTeamKey = wt.key; break; }
    }
    const newTeamName = mlbTeamsData[newTeamKey].name;
    const waiverMoveLabel = isAfterTradeDeadline ? "ウェーバー・クレーム" : "ウェーバー移籍";

    recordMidSeasonTransferStint(player.teamKey, player.leagueMode, waiverMoveLabel);
    player.teamKey = newTeamKey;
    player.tradedMidSeasonThisYear = true;
    player.mlbSameTeamYears = 0;
    if (isAfterPsDeadline) {
      player._mlbPsExcludedThisYear = true;
    }
    player._mlbWaiverClaimsThisYear = (player._mlbWaiverClaimsThisYear || 0) + 1;
    player._mlbWaiverClaimGraceTeamG = (player.current1?.teamG || 0) + 28;
    recordPlayerTeamMove(false, false);
    player.mlbRosterStatus = "MAJOR";
    if ((player.mlbMajorSeasonsCount || 0) === 0) player.mlbMajorSeasonsCount = 1;
    player.mlbHasReached40Man = true;
    player.isRule5PickThisYear = false;
    player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || player.salary || 12000);
    if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
    player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
    player.rivalRating = generateRivalRating(true);
    player.managerTrust = 54;
    if (typeof updateUI === "function") updateUI();

    const isJourneyman = player._mlbWaiverClaimsThisYear >= 2;
    const psNoteClaim = isAfterPsDeadline ? "\n※8月31日以降の移籍のため、今季のポストシーズン出場資格はありません。" : "";
    const claimDetail = isJourneyman
      ? `7日間のウェーバー公示中、再び【${newTeamName}】が${isAfterTradeDeadline ? "ウェーバー・クレームで" : "クレーム"}獲得！1シーズンで複数球団を渡り歩くジャーニーマンとして新天地へ合流します。${psNoteClaim}`
      : (isAfterTradeDeadline
        ? `7日間のウェーバー公示中、戦力補強を急ぐ【${newTeamName}】がウェーバー・クレームで獲得しました！\nメジャー40人枠を維持したまま新天地へ移籍します！${psNoteClaim}`
        : `7日間のウェーバー公示中、戦力補強を急ぐ【${newTeamName}】から獲得オファー（クレーム／トレード）が届きました！\nメジャー40人枠を維持したまま新天地へ移籍します！`);
    recordCareerHighlight(isJourneyman
      ? `🧳 1季で複数球団を渡り歩く${waiverMoveLabel}（今季${player._mlbWaiverClaimsThisYear}球団目・${newTeamName}）。`
      : `📡 ${curTeamName}からDFA通告後、${waiverMoveLabel}経由でMLB ${newTeamName}へ電撃移籍。`);
    if (typeof recordSeasonHighlight === "function") {
      recordSeasonHighlight(`DFA・${waiverMoveLabel}で${newTeamName}へ移籍`, { priority: "S", type: "promotion" });
    }
    await showAlertModal(
      isJourneyman
        ? `🧳 【DFA→ジャーニーマン移籍】${newTeamName}（今季${player._mlbWaiverClaimsThisYear}球団目）`
        : `🎉 【DFA→${isAfterTradeDeadline ? "ウェーバー・クレーム獲得" : "ウェイバー移籍成立"}】${newTeamName}`,
      `${dfaLead}\n【状況】${refusalBasis}${deadlineNoteDfa}\n\n${claimDetail}`,
      "新天地で再起する！",
      { policyKey: "mlb_roster_rules", forceShow: true }
    );
    return `<div style="background:#ebf8ff; color:#2b6cb0; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #3182ce;"><b>${isJourneyman ? `🧳 【DFA→${waiverMoveLabel}たらい回し移籍】` : `📡 【DFA→${waiverMoveLabel}】`}</b><br>${curTeamName}でのDFA公示を経て、MLB【${newTeamName}】が獲得しました！${isAfterPsDeadline ? "（8月31日以降移籍のためPS出場資格外）" : ""}</div>`;
  }

  // 自由契約時の移籍先ボタン文言を事前生成
  const homeLgDfa = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(player) : "NPB";
  const originLgDfa = typeof getOriginLeagueMode === "function" ? getOriginLeagueMode(player) : homeLgDfa;
  const hasNpbDfa = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player);
  const targetForWordingDfa = homeLgDfa === "MLB" ? (originLgDfa !== "MLB" ? originLgDfa : "NPB") : homeLgDfa;
  const dfaCtxW = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, targetForWordingDfa) : null;
  const dfaReturnBtnLabel = homeLgDfa === "CPBL"
    ? (hasNpbDfa ? "🇹🇼 母国(CPBL) / 🇯🇵 NPBへの復帰オファーを探す" : (dfaCtxW ? dfaCtxW.searchBtnLabel : "🇹🇼 母国・台湾球界（CPBL）等への復帰オファーを探す"))
    : (homeLgDfa === "KBO"
      ? (hasNpbDfa ? "🇰🇷 母国(KBO) / 🇯🇵 NPBへの復帰オファーを探す" : (dfaCtxW ? dfaCtxW.searchBtnLabel : "🇰🇷 母国・韓国球界（KBO）等への復帰オファーを探す"))
      : (homeLgDfa === "MLB"
        ? (originLgDfa !== "MLB" && dfaCtxW
          ? `${dfaCtxW.searchBtnLabel}（＋アジア球界・米独立L）`
          : "🌏 アジア球界（NPB・KBO・CPBL）への助っ人移籍・米独立Lを探す")
        : (dfaCtxW ? dfaCtxW.searchBtnLabel : "🇯🇵 日本球界（NPB）への復帰オファーを探す")));
  const dfaDescTarget = homeLgDfa === "CPBL"
    ? "母国・台湾球界（CPBL）等への復帰オファー"
    : (homeLgDfa === "KBO"
      ? "母国・韓国球界（KBO）等への復帰オファー"
      : (homeLgDfa === "MLB"
        ? (originLgDfa !== "MLB" ? `元所属リーグ（${originLgDfa}）復帰やアジア球界・米独立Lでの再起` : "アジア球界への助っ人移籍・米独立Lでの再起")
        : (hasNpbDfa ? "母国・日本球界（NPB）への復帰オファー" : "母国・日本球界（NPB）への入団ルート")));

  // 残余保証年俸（相殺方式）の計算ヘルパー
  const remBuyoutYears = isOffseasonDfa
    ? Math.max(0, Math.floor(Number(player.contractYearsLeft) || 0))
    : Math.max(0, Math.floor(Number(player.contractYearsLeft) || 0) - 1);
  const baseBuyoutAnnual = Math.max(0, Number(player.contractAnnualSalary) || Number(player.mlbMajorSalary) || Number(player.salary) || 0);
  const hasGuaranteedMultiYearBuyout = player.mlbContractType === "MAJOR_GUARANTEED" && remBuyoutYears >= 1 && baseBuyoutAnnual > 0;
  const applyMlbGuaranteedBuyoutOffset = () => {
    if (!hasGuaranteedMultiYearBuyout) return false;
    player.mlbBuyoutGuaranteedYears = Math.max(Number(player.mlbBuyoutGuaranteedYears) || 0, remBuyoutYears);
    player.mlbBuyoutGuaranteedAnnual = Math.max(Number(player.mlbBuyoutGuaranteedAnnual) || 0, baseBuyoutAnnual);
    player._mlbBuyoutStartYear = (player.calendarYear || 2025) + 1;
    player.contractYearsLeft = 0;
    player.contractAnnualSalary = 0;
    player.isMultiYearContract = false;
    player.hasMlbClubOption = false;
    player.mlbClubOptionSalary = 0;
    player.mlbClubOptionBuyout = 0;
    return true;
  };
  const clearReleasedContractTerms = () => {
    player.contractYearsLeft = 0;
    player.contractAnnualSalary = 0;
    player.isMultiYearContract = false;
    player.hasMlbClubOption = false;
    player.mlbClubOptionSalary = 0;
    player.mlbClubOptionBuyout = 0;
  };

  // Case 2: ウェーバー不成立 → 年俸・年齢・能力により球団が直接リリース（自由契約）
  const shouldDirectRelease = (curSalDfa >= 50000 && (player.age || 25) >= 30) || ((player.age || 25) >= 34 && avgStat < 50);
  if (shouldDirectRelease) {
    const buyoutApplied = applyMlbGuaranteedBuyoutOffset();
    if (!buyoutApplied) clearReleasedContractTerms();
    const buyoutNote = buyoutApplied
      ? `\n💼 残余保証契約（残り${remBuyoutYears}年・年${formatMoney(baseBuyoutAnnual)}円）はMLB相殺規定により保証されます（新球団年俸との差額を旧球団が補填、引退時は残額精算）。`
      : "";
    const releaseAction = await triggerEvent({
      title: "🚨 【MLB】DFA → 自由契約（リリース）",
      policyKey: "mlb_roster_rules",
      forceShow: true,
      text: `${dfaLead}\n【状況】${refusalBasis}${deadlineNoteDfa}\n\n7日間のウェーバー公示期間中に他球団からの獲得はなく、年俸や年齢・チーム編成面の兼ね合いから${curTeamName}も3Aへ残さず自由契約（リリース）とする決断を下しました。${buyoutNote}\n\n${dfaDescTarget}を探すか、このまま現役を引退するかを選択してください。`,
      choices: [
        { label: dfaReturnBtnLabel, value: "npb" },
        { label: "⚾ ユニフォームを脱ぎ、現役を引退する", value: "retire" }
      ]
    });

    if (releaseAction === "npb") {
      const useAsianDirectDfa = (homeLgDfa === "KBO" || homeLgDfa === "CPBL") && !hasNpbDfa;
      const retLogDfa = useAsianDirectDfa
        ? await returnToHomeAsianLeagueFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 })
        : await returnToNPBFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 });
      return `<div style="background:#f0fff4; color:#276749; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🚨 【DFA→自由契約・移籍/復帰】</b><br>${retLogDfa}</div>`;
    }

    player.isRetired = true;
    return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>🎤 【DFA→現役引退】</b><br>${curTeamName}からのDFA通告および自由契約を経て、現役引退を決断しました。</div>`;
  }

  // Case 3: ウェーバー不成立（クリア・ウェイバー）→ CBA規約に基づくアウトライト／拒否権分岐（1モーダル）
  const outrightCountBefore = player.mlbOutrightedCount || 0;
  const canRefuseOutright = (srvYears >= 3) || (outrightCountBefore >= 1);
  const keepsSalaryOnRefusal = srvYears >= 5;
  let outrightRuleNote = "";
  if (!canRefuseOutright) {
    outrightRuleNote = "\n※MLBサービスタイム3年未満かつ初回アウトライトのため、MLB規約（CBA）上アウトライト拒否によるFA選択はできません。";
  } else if (keepsSalaryOnRefusal) {
    outrightRuleNote = hasGuaranteedMultiYearBuyout
      ? `\n※MLBサービスタイム5年以上のため、アウトライトを拒否して自由契約を選んでも残余保証契約（残り${remBuyoutYears}年・年${formatMoney(baseBuyoutAnnual)}円）は相殺規定のもと保証されます。`
      : "\n※MLBサービスタイム5年以上のため、アウトライトを拒否して自由契約（FA）を選択できます。";
  } else if (srvYears >= 3) {
    outrightRuleNote = hasGuaranteedMultiYearBuyout
      ? "\n※MLBサービスタイム3年以上5年未満のためアウトライトを拒否して自由契約を選択できますが、規約上、残余保証年俸の権利は放棄となります。"
      : "\n※MLBサービスタイム3年以上のため、アウトライトを拒否して自由契約（FA）を選択できます。";
  } else {
    outrightRuleNote = "\n※キャリア2回目以降のアウトライトのため、MLB規約により拒否して自由契約（FA）を選択できます。";
  }

  const clearChoices = [
    { label: `⬇️ アウトライト（40人枠外・3Aマイナー契約）を受け入れて${curTeamName}傘下3Aに残留する`, value: "accept_3a" }
  ];
  if (canRefuseOutright) {
    clearChoices.push({ label: `🚪 アウトライトを拒否して自由契約を選び、${dfaReturnBtnLabel}`, value: "npb" });
  }
  clearChoices.push({ label: "⚾ ユニフォームを脱ぎ、現役を引退する", value: "retire" });

  const postWaiverChoice = await triggerEvent({
    title: "📭 【MLB】DFA → クリア・ウェイバー（他球団獲得なし）",
    policyKey: "mlb_roster_rules",
    forceShow: true,
    text: `${dfaLead}\n【状況】${refusalBasis}${deadlineNoteDfa}\n\n7日間のウェーバー公示期間中に他球団からの獲得オファーはありませんでした（クリア・ウェイバー）。${outrightRuleNote}\n今後の去就を選択してください。`,
    choices: clearChoices
  });

  if (postWaiverChoice === "accept_3a") {
    player.mlbRosterStatus = "MINORS";
    player.mlbHasReached40Man = false;
    player.mlbMinorLevel = "3A";
    player.mlbYearsAtCurrentLevel = 1;
    player.isRule5PickThisYear = false;
    player.mlbOutrightedCount = outrightCountBefore + 1;
    if (player.mlbContractType !== "MAJOR_GUARANTEED") {
      player.mlbContractType = "MINOR_INVITE";
    }
    if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
    player.managerTrust = Math.max(20, (player.managerTrust || 50) - 18);
    const msg = `7日間のウェーバーを通過（アウトライト）し、40人枠を外れて${curTeamName}傘下3Aマイナーで再起を図ることになりました。`;
    return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>🚨 【DFA→アウトライト・3A残留】</b><br>${msg}</div>`;
  }

  if (postWaiverChoice === "npb") {
    if (keepsSalaryOnRefusal) {
      const buyoutApplied = applyMlbGuaranteedBuyoutOffset();
      if (!buyoutApplied) clearReleasedContractTerms();
    } else {
      clearReleasedContractTerms();
    }
    const useAsianDirectDfa = (homeLgDfa === "KBO" || homeLgDfa === "CPBL") && !hasNpbDfa;
    const retLogDfa = useAsianDirectDfa
      ? await returnToHomeAsianLeagueFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 })
      : await returnToNPBFromMLB(true, { midSeasonTeamG: player.current1?.teamG || 0 });
    return `<div style="background:#f0fff4; color:#276749; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🚨 【DFA→アウトライト拒否・移籍/復帰】</b><br>${retLogDfa}</div>`;
  }

  player.isRetired = true;
  return `<div style="background:#fff5f5; color:#c53030; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #c53030;"><b>🎤 【DFA→ウェイバー不成立・現役引退】</b><br>${curTeamName}からのDFAおよびウェイバー不成立を経て、現役引退を決断しました。</div>`;
}

function rollOutcomeAndApplyDeltas(baseDeltas, isPitcher, mode = "CONVERT") {
  const s = player.stats;
  const jp = getStatNamesJP(Boolean(isPitcher));
  const r = Math.random();
  let tier = "SUCCESS";
  let tierLabel = "✨ 成功";
  if (r < 0.10) {
    tier = "GREAT";
    tierLabel = "🌟 大成功";
  } else if (r >= 0.80) {
    tier = "FAIL";
    tierLabel = "💦 失敗";
  }

  const parts = [];
  let posIdx = 0;
  let negIdx = 0;
  Object.keys(baseDeltas).forEach(k => {
    const baseD = baseDeltas[k];
    if (!baseD || typeof s[k] !== "number") return;
    let d = baseD;
    if (tier === "GREAT") {
      d = baseD > 0 ? (baseD + 5) : Math.ceil(baseD * 0.5);
    } else if (tier === "FAIL") {
      if (mode === "FORM") {
        if (baseD > 0) {
          // 狙った主力能力のみ軽く落とし（他のプラス候補は据え置き）、反動と合わせて全体-5〜-6に収める
          d = posIdx === 0 ? (Object.values(baseDeltas).some(v => v < 0) ? -2 : -3) : 0;
          if (posIdx === 0 && baseDeltas[k] === 4 && baseDeltas.control === -2) d = -3;
        } else {
          d = baseD;
        }
      } else {
        // コンバート・役割転向の失敗：プラス恩恵が得られず、慣れない守備/スタミナの負担だけ重く残る
        d = baseD > 0 ? 0 : (negIdx === 0 ? Math.max(-6, baseD - 2) : baseD);
      }
    }
    if (baseD > 0) posIdx++;
    if (baseD < 0) negIdx++;
    if (d === 0) return;
    const before = s[k];
    const statFloor = Math.min(15, before);
    const after = Math.max(statFloor, Math.min(100, before + d));
    const actual = after - before;
    if (actual !== 0) {
      s[k] = after;
      if (player.potentials && typeof player.potentials[k] === "number" && after > player.potentials[k]) {
        player.potentials[k] = Math.min(100, after);
      }
      parts.push(`${jp[k] || k}${actual > 0 ? "+" + actual : actual}`);
    }
  });

  return {
    tier,
    tierLabel,
    text: parts.length > 0 ? `能力変化: ${parts.join(" / ")}` : "能力変化なし"
  };
}

function applyPositionConversionEffect(oldPosKey, newPosKey) {
  if (!player || player.isPitcher || !player.stats || oldPosKey === newPosKey) return null;
  markSeasonSlumpEnvChange();
  const alreadySub = getSubPositions(player).includes(newPosKey);
  swapMainAndSubPositionOnConvert(oldPosKey, newPosKey, player);

  const deltas = {};
  const isHeavyDefOrigin = (oldPosKey === "C" || oldPosKey === "SS" || oldPosKey === "2B");

  if (newPosKey === "SS") {
    deltas.defense = alreadySub ? 1 : -4;
    deltas.speed = 2;
    deltas.arm = 1;
  } else if (newPosKey === "2B") {
    deltas.defense = alreadySub ? 1 : -3;
    deltas.speed = 1;
    deltas.contact = 1;
  } else if (newPosKey === "3B") {
    deltas.defense = alreadySub ? 0 : -3;
    deltas.arm = 1;
    deltas.power = 3;
    deltas.contact = isHeavyDefOrigin ? 2 : 1;
  } else if (newPosKey === "OF") {
    deltas.defense = alreadySub ? 0 : -3;
    deltas.speed = 2;
    deltas.arm = 1;
    if (isHeavyDefOrigin) {
      deltas.contact = 2;
      deltas.power = 3;
    }
  } else if (newPosKey === "1B") {
    deltas.contact = 2;
    deltas.power = 3;
    deltas.defense = alreadySub ? 0 : -4;
    deltas.speed = alreadySub ? 0 : -1;
  } else if (newPosKey === "DH") {
    deltas.contact = 3;
    deltas.power = 4;
    deltas.eye = 2;
    deltas.defense = -6;
    deltas.speed = -2;
  }

  const posLoadRank = { C: 3.0, SS: 2.5, "2B": 2.0, OF: 1.4, "3B": 1.3, "1B": 0.8, DH: 0.3 };
  const oldLoadRank = posLoadRank[oldPosKey] ?? 1.5;
  const newLoadRank = posLoadRank[newPosKey] ?? 1.5;
  let longevNote = "";
  if (oldLoadRank - newLoadRank >= 0.7 && !player._convertedToLowerLoad) {
    player.longevityShiftYears = Math.min(2, (player.longevityShiftYears || 0) + 1);
    player._convertedToLowerLoad = true;
    longevNote = " / 延命クッション(+1年・疲労軽減)";
  } else if (oldLoadRank - newLoadRank >= 0.7 && (player.longevityShiftYears || 0) < 2) {
    player.longevityShiftYears = Math.min(2, (player.longevityShiftYears || 0) + 1);
    longevNote = " / 延命クッション(+1年)";
  }

  if (alreadySub) {
    // すでにサブポジとして習得済みのポジションへの本職転向は失敗リスクなし
    const s = player.stats;
    const jp = getStatNamesJP(false);
    const isGreat = Math.random() < 0.25;
    const parts = [];
    Object.keys(deltas).forEach(k => {
      const baseD = deltas[k];
      if (!baseD || baseD <= 0 || typeof s[k] !== "number") return;
      const d = isGreat ? baseD + 2 : baseD;
      const before = s[k];
      const after = Math.min(100, before + d);
      const actual = after - before;
      if (actual > 0) {
        s[k] = after;
        if (player.potentials && typeof player.potentials[k] === "number" && after > player.potentials[k]) {
          player.potentials[k] = Math.min(100, after);
        }
        parts.push(`${jp[k] || k}+${actual}`);
      }
    });
    return {
      tier: isGreat ? "GREAT" : "SUCCESS",
      tierLabel: isGreat ? "🌟 サブポジ本職化・大成功" : "✨ サブポジ本職化・成功",
      text: (parts.length > 0 ? `能力変化: ${parts.join(" / ")}（旧本職もサブポジとして維持）` : "スムーズに本職移行（能力低下なし）") + longevNote
    };
  }

  const convOut = rollOutcomeAndApplyDeltas(deltas, false, "CONVERT");
  if (convOut && longevNote) {
    convOut.text = (convOut.text || "") + longevNote;
  }
  return convOut;
}

function applyPitcherRoleConversionEffect(oldRole, newRole) {
  if (!player || !player.isPitcher || !player.stats || oldRole === newRole) return null;
  markSeasonSlumpEnvChange();
  const deltas = {};

  if (newRole === "SP") {
    deltas.stamina = 4;
    deltas.control = 2;
    deltas.velocity = -2;
  } else if (newRole === "RP") {
    if (oldRole === "SP") {
      deltas.velocity = 3;
      deltas.recovery = 2;
      deltas.stamina = -4;
    } else {
      deltas.recovery = 1;
      deltas.control = 1;
      deltas.breaking = -1;
    }
  } else if (newRole === "CP") {
    deltas.velocity = 3;
    deltas.breaking = 2;
    if (oldRole === "SP") {
      deltas.recovery = 2;
      deltas.stamina = -4;
    } else {
      deltas.stamina = -2;
    }
  }

  const roleNotes = [];
  if (oldRole === "SP" && (newRole === "RP" || newRole === "CP")) {
    const isAgingOrFatigued = (player.age || 25) >= 28 || (player.spHighWorkloadStreak || 0) >= 1 || ((player.career1?.ipOuts || 0) / 3 >= 450);
    if (isAgingOrFatigued && !(player._rpReboundBonus > 0)) {
      const rebRaw = 2 + Math.floor(Math.random() * 3); // +2〜+4
      const vBefore = player.stats.velocity || 0;
      const vAfter = Math.min(100, vBefore + rebRaw);
      const actualReb = vAfter - vBefore;
      if (actualReb > 0) {
        player.stats.velocity = vAfter;
        player._rpReboundBonus = actualReb;
        deltas.velocity = 0; // リバウンド補正で球速上昇を一本化（再転向時に解除可能）
        roleNotes.push(`全力投球リバウンド: 球速+${actualReb}`);
      }
    }
    if ((player.longevityShiftYears || 0) < 2) {
      player.longevityShiftYears = Math.min(2, (player.longevityShiftYears || 0) + 1);
      roleNotes.push("延命クッション(+1年・疲労軽減)");
    }
    player._convertedToLowerLoad = true;
  } else if ((oldRole === "RP" || oldRole === "CP") && newRole === "SP") {
    if ((player._rpReboundBonus || 0) > 0) {
      const peel = player._rpReboundBonus;
      player.stats.velocity = Math.max(15, (player.stats.velocity || 15) - peel);
      player._rpReboundBonus = 0;
      roleNotes.push(`リリーフ球速補正解除: 球速-${peel}`);
    }
  }

  const roleOut = rollOutcomeAndApplyDeltas(deltas, true, "CONVERT");
  if (roleOut && roleNotes.length > 0) {
    roleOut.text = (roleOut.text || "") + " / " + roleNotes.join(" / ");
  }
  return roleOut;
}

function queuePlaySeasonAlert(title, text, btn = "確認する", extraOpts = null) {
  if (!player) return;
  if (!Array.isArray(player._pendingPlaySeasonAlerts)) player._pendingPlaySeasonAlerts = [];
  player._pendingPlaySeasonAlerts.push({ title, text, btn, extraOpts });
}

async function playSeason() {
  if (isProcessing || player.isRetired) return;
  if ((player.current1.teamG || 0) >= getSeasonGames()) return;

  isProcessing = true;
  setActionButtonsDisabled(true);
  player._pendingPlaySeasonAlerts = [];
  try {
    let safetyIter = 0;
    while ((player.current1.teamG || 0) < getSeasonGames() && !player.isRetired && safetyIter < 12) {
      safetyIter++;
      const prevG = player.current1.teamG || 0;
      const prevLeague = player.leagueMode;
      await processMonthChunk(true);
      try {
        updateUI();
      } catch (uiErr) {
        console.warn("playSeason中のUI更新エラーを回避して継続します:", uiErr);
      }
      if (prevLeague === player.leagueMode && (player.current1.teamG || 0) <= prevG) break;
    }

    if (Array.isArray(player._pendingPlaySeasonAlerts) && player._pendingPlaySeasonAlerts.length > 0 && !player.isRetired) {
      const queuedAlerts = [...player._pendingPlaySeasonAlerts];
      player._pendingPlaySeasonAlerts = [];
      for (const a of queuedAlerts) {
        await showAlertModal(a.title, a.text, a.btn, a.extraOpts || null);
      }
    } else {
      delete player._pendingPlaySeasonAlerts;
    }

    if (player.asianMidSeasonReleased && !player.retireAtSeasonEnd) {
      player.isRetired = false;
      await wrapUpSeason();
    } else if (player.asianMidSeasonReleased && player.retireAtSeasonEnd) {
      player.asianMidSeasonReleased = false;
      player.isRetired = true;
      await wrapUpSeason(true);
    } else if (player.isRetired) {
      await wrapUpSeason(true);
    }
    if (!player.isRetired && (player.current1.teamG || 0) >= getSeasonGames()) {
      if (!player.retireAtSeasonEnd && !(typeof shouldSkipInFastForward === "function" && shouldSkipInFastForward("routine_month_popup"))) {
        const evPool = buildSeasonEventPool();
        const pickedEv = pickSeasonEventFromPool(evPool);
        if (pickedEv) {
          const ev = formatEventForRole(pickedEv);
          const resultLog = await triggerEvent(ev);
          await showEventResultModal(ev.title, resultLog);
          updateUI();
          
          let eventLogStr = `<div style="background: #edf2f7; color: #333; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #805ad5;">`;
          eventLogStr += `<span style="color:#805ad5; font-weight:bold;">🔔 【シーズン終盤の決断】${ev.title}</span><br>➔ ${resultLog}<br>`;
          eventLogStr += `</div>`;
          
          document.getElementById("gameLog").innerHTML = eventLogStr + document.getElementById("gameLog").innerHTML;
        }
      }

      await wrapUpSeason(Boolean(player.retireAtSeasonEnd));
    }
  } catch (err) {
    console.error("playSeason中にエラーが発生しました:", err);
  } finally {
    delete player._pendingPlaySeasonAlerts;
    delete player._pendingMonthStopAlerts;
    isProcessing = false;
    setActionButtonsDisabled(false);
  }
}
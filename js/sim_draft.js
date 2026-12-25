/**
 * 台湾の高卒・大卒から直接 NPB（支配下または育成・外国人枠）へ「旅外」挑戦する。
 */
async function enterDirectNpbFromTaiwan(bgLabel, startAge) {
  const pt = amateur.scoutPoint || 52;
  const s = player.stats || {};
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const isDominant = pt >= 70 || avgStat >= 55;
  const isIkuseiEntry = !isDominant;
  const npbKeys = Object.keys(teamsData);
  const pickedKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
  const _rawTeamInfoTw = teamsData[pickedKey] || { name: "不明" };
  const teamInfo = { ..._rawTeamInfoTw, name: (typeof getEraTeamName === "function" ? getEraTeamName(pickedKey) : null) || _rawTeamInfoTw.name };
  const initSal = isIkuseiEntry ? 450 : Math.max(1200, Math.round((1200 + Math.max(0, pt - 65) * 80) / 100) * 100);
  const signBonus = isIkuseiEntry ? 500 : Math.max(2000, Math.round((2000 + Math.max(0, pt - 65) * 150) / 100) * 100);
  const uniformNum = assignRealisticUniformNumber(player, {
    teamKey: pickedKey,
    leagueMode: "NPB",
    isIkusei: isIkuseiEntry,
    isForeign: true
  });

  const accept = await showConfirmModal(
    `🇯🇵 【台湾から旅外挑戦】NPB ${teamInfo.name}から獲得オファー！`,
    `台湾アマチュア界での評価を受け、日本のNPB球団【${teamInfo.name}】からオファーが届きました！\n\n・契約形態: ${isIkuseiEntry ? "育成選手契約（外国人枠・背番号" + uniformNum + "）" : "支配下選手契約（外国人枠・背番号" + uniformNum + "）"}\n・契約金/支度金: ${formatMoney(signBonus)}円 / 初年度年俸: ${formatMoney(initSal)}円\n※CPBLを経ずに海外挑戦するため、将来台湾へ帰国する際は「海歸（帰国組）」としてCPBL季中選秀を受け直すルールとなります。`,
    `🇯🇵 ${teamInfo.name}へ旅外入団する！`,
    "🇹🇼 辞退して台湾国内の進路へ戻る"
  );
  if (!accept) return;

  amateur.backgroundHistory = `${bgLabel}(台湾旅外NPB)`;
  setupProScreenAndBaseState({
    startAge,
    teamKey: pickedKey,
    salary: initSal,
    signBonus,
    trust: isIkuseiEntry ? 36 : 52,
    fanSupport: 48,
    leagueMode: "NPB",
    contractYears: 0,
    draftRank: isIkuseiEntry ? "IKUSEI" : null
  });
  player.taiwanDirectNpbOrigin = true;
  player.npbJoinedAsForeign = true;
  player.isIkusei = isIkuseiEntry;
  player.ikuseiYears = isIkuseiEntry ? 1 : 0;
  player.ikuseiType = isIkuseiEntry ? "DRAFT" : "NONE";
  player.uniformNumber = uniformNum;
  initNPBAdaptationProfile(bgLabel);
  if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
  updatePlayerRank(player);

  recordCareerHighlight(`🇹🇼→🇯🇵 台湾${bgLabel}から直接NPB ${teamInfo.name}へ旅外挑戦（${isIkuseiEntry ? "育成" : "支配下"}・年俸${formatMoney(initSal)}円）。`);
  document.getElementById("gameLog").innerHTML = `<div style="background:#0f172a; color:#fff; padding:12px; border-radius:6px; border-left:4px solid #f59e0b;"><b>🇯🇵 【台湾からNPB旅外入団！】</b> ${teamInfo.name}と${isIkuseiEntry ? "育成" : "支配下"}契約を結びました！（外国人枠 / 背番号${uniformNum} / 年俸${formatMoney(initSal)}円）</div>`;
  updateUI();
  saveGameState("pro");
}

function setupProScreenAndBaseState({ startAge, teamKey, salary, signBonus, trust, fanSupport, leagueMode = "NPB", contractYears = 0, draftRank = null }) {
  player.teamKey = teamKey;
  player.draftRank = draftRank;
  if (player.initialDraftRank === undefined || player.initialDraftRank === null) {
    player.initialDraftRank = draftRank;
  }
  if (draftRank === "IKUSEI") player.wasDraftedIkusei = true;
  if (!Array.isArray(player.subPositions)) player.subPositions = [];
  const initSub = rollInitialSubPositionForRookie(player);
  player.rivalRating = generateRivalRating(leagueMode === "MLB");
  player.age = startAge;
  player.proYear = 1;
  const _eraPresetStart = typeof getActiveEraPreset === "function" ? getActiveEraPreset(player) : null;
  const _baseStartYr = (_eraPresetStart && _eraPresetStart.startYear) ? _eraPresetStart.startYear : 2027;
  player.calendarYear = _baseStartYr + (startAge - 18);
  if (player.convertedFromPitcher && typeof player.convertAge === "number" && player.convertAge > 0) {
    player.convertYear = Math.max(1950, player.calendarYear - Math.max(0, startAge - player.convertAge));
  }
  if (player.twoWayOrigin === "CREATION" || (player.isTwoWay && (!player.twoWayStartYear || player.twoWayStartYear < player.calendarYear))) {
    player.twoWayStartYear = player.calendarYear;
  }
  player.salary = salary;
  player.totalSalary = signBonus;
  player.funds = signBonus;
  player.contractYearsLeft = contractYears;
  player.contractAnnualSalary = contractYears > 0 ? salary : 0;
  player.isMultiYearContract = contractYears >= 2;

  player.faTotalDays = 0;
  player.overseasFaDays = 0;
  player.seasonRegDays = 0;
  const bgHist = (amateur && amateur.backgroundHistory) || "高卒";
  const isCollegeOrCorp = bgHist.includes("大卒") || bgHist.includes("社会人") || bgHist.includes("独立");
  player.isFourYearCollegeGrad = typeof isFourYearCollegeGradPlayer === "function"
    ? isFourYearCollegeGradPlayer(null, amateur)
    : Boolean(amateur && amateur.isFourYearCollegeGrad);
  player.faRequirementDays = isCollegeOrCorp ? 1015 : 1160;
  player.hasDomesticFA = false;
  player.hasWonRookie = false;

  if (typeof ensureNpbTeamDynamics === "function") {
    ensureNpbTeamDynamics(player);
  }
  player.managerTrust = trust;
  player.managerStyle = rollManagerStyle(null, teamKey);
  player.managerTenure = 1;
  player.fanSupport = fanSupport;

  player.conditionIdx = 2;
  player.injuryGamesLeft = 0;
  player.injurySeverity = "";
  player.rehabGamesLeft = 0;
  player.pendingRehabGames = 0;
  player.benchStreakYears = 0;
  player.injuryHalvedNextSeason = false;
  player.allStarCheckedThisYear = false;
  player.selectedAllStarThisYear = false;
  player.isRetired = false;

  player.current1 = createStatObject(player.isPitcher);
  if (player._cpblMidSeasonJoinTeamG && player.leagueMode === "CPBL") {
    player.current1.teamG = player._cpblMidSeasonJoinTeamG;
  }
  delete player._cpblMidSeasonJoinTeamG;
  player.current2 = createStatObject(player.isPitcher);
  player.currentSeasonStints = [];
  player.stintBase1 = null;
  player.stintBase2 = null;
  player.stintBase2ByLevel = null;
  player._npbRosterLockGames = 0;
  player._npbIsFirstTeam = false;
  player.mlbLevelStartStats = null;
  player.current2ByLevel = null;
  ensureMlbMinorByLevelMap(player);
  player.mlbHasReached40Man = false;
  player.mlbOptionsRemaining = 3;
  player.mlbOptionsLeft = 3;
  player._mlbOptionUsedThisSeason = false;
  player.mlbOptionUsedThisYear = false;
  player._mlbOptionDemotionsThisSeason = 0;
  player._mlbMinorMonthsThisSeason = 0;
  player.mlbSameTeamYears = 0;
  player.mlbMajorSeasonsCount = 0;
  if ((player.rehabGamesLeft || 0) > 0) {
    player.rehabStartStats = player.isPitcher
      ? { g: 0, ipOuts: 0, er: 0, so: 0 }
      : { g: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, tb: 0, hr: 0 };
  }
  player.currentMonthlyStats = [];
  if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
  else player.seasonHighlights = [];
  player._first1stTeamHighlightRecorded = false;
  player._firstMlbHighlightRecorded = false;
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
  if ((player.isRule5Pick || player.isRule5PickThisYear) && player.mlbRosterStatus === "MAJOR" && player.rule5DraftedYear !== player.calendarYear) {
    player.isRule5Pick = false;
    player.isRule5PickThisYear = false;
    player.rule5DraftedYear = null;
    player.rule5OriginalTeamKey = null;
    recordCareerHighlight("🎉 ルール5ドラフト加入1年目を26人枠で完走し、完全移籍が確定！");
    document.getElementById("gameLog").innerHTML = `<div style="background:#f0fff4; color:#2f855a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #38a169;"><b>🎉 【ルール5ドラフト完走】</b> 26人枠で1年間を完走し、完全移籍が確定しました！</div>` + document.getElementById("gameLog").innerHTML;
  }
  delete player._inOffseasonWrap;
  player.career1 = createStatObject(player.isPitcher);
  player.career2 = createStatObject(player.isPitcher);
  player.history = [];
  const prevPlayerAmatRecs = Array.isArray(player.amateurRecords) ? player.amateurRecords : [];
  const amatSeasonRecs = (typeof amateur !== "undefined" && amateur && Array.isArray(amateur.seasonRecords)) ? amateur.seasonRecords : [];
  const mergedAmatRecs = [...amatSeasonRecs];
  prevPlayerAmatRecs.forEach(r => {
    if (r && !mergedAmatRecs.some(m => m && m.yearLabel === r.yearLabel && m.category === r.category && m.teamLabel === r.teamLabel)) {
      mergedAmatRecs.push(r);
    }
  });
  player.amateurRecords = mergedAmatRecs;
  if (!Array.isArray(player.careerTimeline)) player.careerTimeline = [];
  player.totalTitles = 0;
  player.milestones = [];
  player.leagueChampions = 0;
  player.japanChampions = 0;
  player.kboChampions = 0;
  player.cpblChampions = 0;
  player.wsChampions = 0;
  player.mlbTitlesCount = 0;
  player.mlbMvpCount = 0;
  player.careerPS = createStatObject(player.isPitcher);
  player.psHistory = [];
  player.careerWBC = createStatObject(player.isPitcher);
  player.wbcHistory = [];
  player.wbcProven = false;
  player.wbcCheckedYear = 0;
  player.seriesMvpCount = 0;
  player.csMvpCount = 0;
  player.wbcChampions = 0;
  player.wbcMvpCount = 0;
  player.samuraiRegularBonus = false;
  player.premier12Champions = 0;
  player.premier12MvpCount = 0;
  player.leagueMode = leagueMode;
  player.hasPlayedNPB = leagueMode === "NPB";
  player.hasPlayedKBO = leagueMode === "KBO";
  player.hasPlayedCPBL = leagueMode === "CPBL";
  player.hasPlayedMLB = leagueMode === "MLB";
  if (typeof clearForeignLeagueTransientState === "function") {
    clearForeignLeagueTransientState(leagueMode);
  }
  const isForeignInKbo = leagueMode === "KBO" && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO"));
  player.kboSlotType = isForeignInKbo ? "ASIA_QUARTER" : null;
  player.kboYearsCount = leagueMode === "KBO" ? 1 : 0;
  player.kboSubForeignCheckedThisYear = false;
  const hcInit = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  if (hcInit === "KR" && !player.militaryStatus) {
    player.militaryStatus = "PENDING";
  }
  if (typeof player.cpblServiceYears !== "number") {
    player.cpblServiceYears = 0;
  }
  player.archived = false;
  player.hiddenRankScore = null;
  player.hiddenRankTier = null;
  player.lowFirstTeamStreak = 0;
  player.tradeOrActiveDraftCount = 0;
  player.lastTeamMovedYear = null;
  player.careerPeakSalary = salary || 0;
  player._ballEnvYear = null;
  player._ballEnvFactor = 1.0;
  player.seasonVariance = (typeof rollSeasonVariance === "function") ? rollSeasonVariance(player) : null;
  player.seasonScouting = null;
  player._scoutingMarkCooldownUntilYear = 0;
  player._preseasonReportQueue = [];
  player.seasonTrait = (typeof rollSeasonTrait === "function") ? rollSeasonTrait() : null;
  player.subPosOfferCheckedThisYear = false;
  if (initSub) {
    recordCareerHighlight(`🛡️ 入団時より複数ポジション適性（${formatPlayerPosWithSub(player)}）を評価される。`);
  }
  updatePlayerRank(player);

  document.getElementById("amateurScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "block";
  document.getElementById("proHeaderArea").style.display = "";
  document.getElementById("proStatsGrid").style.display = "";
  document.getElementById("milestoneBar").style.display = "";
  document.getElementById("proLogCard").style.display = "";
  document.getElementById("proStatsCard").style.display = "";
  document.getElementById("actionButtons").style.display = "block";
  document.getElementById("retirementScreen").style.display = "none";
  const t1 = document.getElementById("tab1軍");
  const t2 = document.getElementById("tab2軍");
  if (t1) t1.style.display = "";
  if (t2) t2.style.display = "";
  if (typeof switchMobileProTab === "function") switchMobileProTab("home");
  if (typeof switchTab === "function") switchTab("1軍");
}

/**
 * アマチュア各進路（高卒・大卒・社会人・独立L）から直接 KBO / CPBL へ挑戦する。
 */
async function enterDirectAsianLeague(targetMode = "KBO", startAge = 22, bgLabel = "") {
  const isKBO = targetMode === "KBO";
  if (bgLabel) amateur.backgroundHistory = bgLabel;
  const poolObj = isKBO ? kboTeamsData : cpblTeamsData;
  const poolKeys = Object.keys(poolObj);
  const pickedKey = poolKeys[Math.floor(Math.random() * poolKeys.length)];
  const teamName = poolObj[pickedKey].name;
  const initSal = isKBO ? 2200 : 700;
  const signBonus = isKBO ? 800 : 400;

  document.getElementById("amateurScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "block";

  setupProScreenAndBaseState({
    startAge,
    teamKey: pickedKey,
    salary: initSal,
    signBonus,
    trust: 52,
    fanSupport: 42,
    leagueMode: targetMode,
    contractYears: 0,
    draftRank: null
  });
  const isForeignInDirectAsian = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, targetMode);
  player.uniformNumber = assignRealisticUniformNumber(player, {
    teamKey: pickedKey,
    leagueMode: targetMode,
    isIkusei: false,
    isForeign: isForeignInDirectAsian
  });
  player.kboSlotType = (isKBO && isForeignInDirectAsian) ? "ASIA_QUARTER" : null;
  player.kboYearsCount = isKBO ? 1 : 0;
  const directKeys = getStatKeys(player.isPitcher);
  const directAvg = directKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / directKeys.length;
  if (!isKBO && isForeignInDirectAsian && directAvg < 52) {
    player.isIkusei = true;
    player.ikuseiYears = 1;
    player.ikuseiType = "TRANSFER";
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: pickedKey,
      leagueMode: targetMode,
      isIkusei: true,
      isForeign: isForeignInDirectAsian
    });
    player.salary = Math.max(500, Math.min(800, Math.round((550 + Math.max(0, directAvg - 40) * 20) / 50) * 50));
  }

  const flag = isKBO ? "🇰🇷" : "🇹🇼";
  const signedSal = player.salary || initSal;
  recordCareerHighlight(`${flag} ${amateur.backgroundHistory || "アマチュア"}を経て${targetMode}（${teamName}）へ入団（年俸${formatMoney(signedSal)}円）。`);
  document.getElementById("gameLog").innerHTML = `<div style="background:#f0fdfa; color:#0f766e; padding:10px; border-radius:6px; border-left:4px solid #0f766e;"><b>${flag} 【${targetMode}入団決定】</b> ${teamName}でプロ野球人生をスタートしました！（年俸${formatMoney(signedSal)}円）</div>`;
  updateUI();
  saveGameState("pro");

  await showAlertModal(
    `${flag} ${targetMode}プロ野球入団決定！`,
    `${player.name}選手（${player.posName}・${startAge}歳）は【${teamName}】と契約し、${targetMode}でプロキャリアをスタートします！\n（${isKBO ? "144試合制" : "120試合制"} / 年俸 ${formatMoney(signedSal)}円）`,
    `${targetMode}開幕へ進む！`
  );
}

async function enterUsProMlb({ bgLabel, startAge, teamKey, signBonus, round, overallPick, startMinorLevel, minorSal, isUdfa = false }) {
  const t = mlbTeamsData[teamKey];
  amateur.backgroundHistory = round ? `${bgLabel} (D${round}巡)` : bgLabel;
  setupProScreenAndBaseState({
    startAge,
    teamKey,
    salary: minorSal,
    signBonus,
    trust: round === 1 ? 70 : (round === 2 ? 62 : (isUdfa ? 42 : 52)),
    fanSupport: Math.min(100, Math.floor((amateur.scoutPoint || 40) * 0.8)),
    leagueMode: "MLB",
    contractYears: 0,
    draftRank: null
  });
  player.nationality = "USA";
  player.mlbDraftRound = round;
  player.mlbDraftOverall = overallPick;
  player.mlbUnder25Rule = true;
  player.mlbIsVeteranFA = false;
  player.mlbIsLowStudyRoute = Boolean(isUdfa);
  player.mlbStudyAbroad = false;
  player.mlbDraftJulyEntryYear = player.calendarYear;
  player.mlbYearsCount = 1;
  if (player.current1) player.current1.teamG = 102;
  player.mlbRosterStatus = "MINORS";
  player.mlbMajorSeasonsCount = 0;
  player.mlbMinorLevel = startMinorLevel;
  player.mlbYearsAtCurrentLevel = 1;
  player.mlbMinorSeasonHistory = [startMinorLevel];
  player.mlbContractType = "UNDER_25_RULE";
  player.mlbMajorSalary = 12000;
  player.mlbMinorSalary = minorSal;
  player.mlbMajorGamesThisYear = 0;
  player.mlbServiceDays = 0;
  player.mlbSeasonServiceDays = 0;
  player.mlbHasReached40Man = false;
  player.mlbOptionsRemaining = 3;
  player.mlbOptionsLeft = 3;
  player._mlbOptionUsedThisSeason = false;
  player.mlbOptionUsedThisYear = false;
  player._mlbOptionDemotionsThisSeason = 0;
  player._mlbMinorMonthsThisSeason = 0;
  player.mlbSameTeamYears = 0;
  player.mlbOutrightedCount = 0;
  player.isRule5PickThisYear = false;
  player.hasMlbOptOut = false;
  player.mlbOptOutYear = 0;
  player.mlbContractElapsedYears = 0;
  player.hasMlbNoTradeClause = false;
  player.hasReceivedMlbQO = false;
  player.hasWonMlbRookie = false;
  player.nriOptOutCheckedThisYear = false;
  player.uniformNumber = assignRealisticUniformNumber(player, {
    teamKey: player.teamKey,
    leagueMode: "MLB",
    isMajorMove: false,
    mlbRosterStatus: "MINORS"
  });
  if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
  initMLBAdaptationProfile();
  player.hiddenRankScore = null;
  updatePlayerRank(player);

  const hlTxt = round
    ? `🇺🇸 7月MLBドラフト${round}巡目（全体${overallPick}位）で${t.name}と契約（契約金${formatMoney(signBonus)}円）。`
    : `🇺🇸 ${bgLabel}から${t.name}傘下（${startMinorLevel}）へ入団。`;
  recordCareerHighlight(hlTxt);
  let logHtml = `<div style="background: #1a365d; color: white; padding: 15px; border-radius: 6px; margin-bottom: 10px; border-left: 5px solid #d69e2e;">`;
  logHtml += `<b style="font-size:16px;">🇺🇸【MLB入団】${t.name} 傘下${startMinorLevel}へ合流！！</b><br>`;
  logHtml += `（出身: ${amateur.backgroundHistory} / 7月夏合流・残り約60試合 / 契約金: ${formatMoney(signBonus)}円 / 年俸: ${formatMoney(minorSal)}円）</div>`;
  document.getElementById("gameLog").innerHTML = logHtml;
  checkMilestones(null, []);
  updateUI();
  saveGameState("pro");
}

async function enterDirectMLB(bgLabel, startAge, options = {}) {
  const hcDirect = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const homeCountryNameDirect = hcDirect === "KR" ? "韓国" : (hcDirect === "TW" ? "台湾" : (hcDirect === "US" ? "アメリカ" : "日本"));
  const declineHomeChoiceLabel = hcDirect === "KR"
    ? "🇰🇷 全オファーを辞退し、母国・KBOドラフト会議へ進む"
    : (hcDirect === "TW"
      ? "🇹🇼 全オファーを辞退し、母国・CPBL選秀會（ドラフト）へ進む"
      : (hcDirect === "US"
        ? (bgLabel === "高卒" ? "🇺🇸 全オファーを辞退し、米国大学へ進学する" : "🇺🇸 全オファーを辞退し、米独立リーグへ進む")
        : "🇯🇵 全オファーを辞退し、日本のNPBドラフト会議へ進む"));
  const runDeclineHomeRoute = async (draftBgLabel, targetAge, prefixMsg) => {
    logAmateur(prefixMsg);
    if (hcDirect === "US") {
      if (draftBgLabel === "高卒") {
        amateur.hsCountry = "US";
        await simulateUsCollegeD1(1);
      } else {
        await simulateUsIndieLeague(targetAge, `${bgLabel}→米独立L`);
      }
      return;
    }
    if (hcDirect === "KR" || hcDirect === "TW") {
      const homeDraftRes = await enterProDraft(draftBgLabel, targetAge, false, { forceHomeAsianDraft: true });
      if (homeDraftRes && !homeDraftRes.drafted) {
        if (hcDirect === "KR") {
          amateur.hsCountry = "KR";
          await simulateIndependentLeagueFromAmateur(targetAge, draftBgLabel === "高卒" ? "高卒独立L" : "大卒独立L");
        } else {
          amateur.hsCountry = "TW";
          await simulateCorporate(1, targetAge + 1, draftBgLabel === "高卒" ? "高卒社会人" : "大卒社会人");
        }
      }
      return;
    }
    await enterProDraft(draftBgLabel, targetAge, false, { forceNpbDraft: true });
  };
  const mlbKeys = Object.keys(mlbTeamsData);
  for (let i = mlbKeys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mlbKeys[i], mlbKeys[j]] = [mlbKeys[j], mlbKeys[i]];
  }

  const isLowEvalStudy = Boolean(options && options.lowEvalStudy);
  const pt = amateur.scoutPoint || (isLowEvalStudy ? 45 : 88);
  const statKeys = getStatKeys(player.isPitcher);
  const calcAvgStat = () => {
    const vals = statKeys.map(k => player.stats[k] || 0);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };
  let avgStat = calcAvgStat();

  if (options && (options.intlFA || isLowEvalStudy)) {
    // アマチュア・独立からのMLB直行は海外プロ実働6年未満のため、年齢に関わらず国際ボーナスプール（25歳ルール）対象
    const isUnder25Rule = true;
    let offerCount;
    if (isLowEvalStudy) {
      offerCount = (avgStat >= 58 || pt >= 70) ? 3 : ((avgStat >= 50 || pt >= 55) ? 2 : 1);
    } else {
      offerCount = (pt >= 95 || avgStat >= 68) ? 5 : ((pt >= 90 || avgStat >= 62) ? 4 : 3);
    }
    const intlStartLevel = isLowEvalStudy
      ? ((startAge >= 20 && avgStat >= 58 && pt >= 68) ? "2A" : ((avgStat >= 55 || pt >= 65) ? "1A" : "R"))
      : (startAge <= 19
        ? (((pt < 90 && avgStat < 58) || (startAge <= 18 && avgStat < 62)) ? "R" : "1A")
        : ((pt >= 93 && avgStat >= 64) ? "3A" : "2A"));
    const minorSal = intlStartLevel === "R" ? 300 : (intlStartLevel === "1A" ? 400 : (intlStartLevel === "2A" ? 480 : 560));
    const majorSal = 12000;
    const poolBase = isLowEvalStudy
      ? Math.max(180, Math.min(2200, 180 + Math.max(0, avgStat - 40) * 65 + Math.max(0, pt - 35) * 20))
      : Math.max(6000, Math.min(58000, (pt - 82) * 3200 + Math.max(0, avgStat - 55) * 1400));

    const offers = mlbKeys.slice(0, offerCount).map(tKey => {
      const tm = mlbTeamsData[tKey];
      const rawBonus = poolBase * (0.76 + Math.random() * 0.48);
      const poolBonus = isLowEvalStudy
        ? Math.min(2500, Math.max(150, Math.round(rawBonus / 10) * 10))
        : Math.min(70000, Math.max(5000, Math.round(rawBonus / 100) * 100));
      const hrLabel = tm.pfHR >= 1.2 ? "本塁打○" : (tm.pfHR <= 0.85 ? "本塁打△" : "標準");
      return { teamKey: tKey, team: tm, poolBonus, hrLabel };
    }).sort((a, b) => b.poolBonus - a.poolBonus);

    const choices = offers.map((o, idx) => ({
      label: `🌎 ${o.team.name}（${o.team.league} / ${o.hrLabel}）｜契約金 ${formatMoney(o.poolBonus)}円（${intlStartLevel}スタート）`,
      value: `sign_${idx}`
    }));
    choices.push({ label: declineHomeChoiceLabel, value: "decline_home" });

    const intlChoice = await triggerEvent({
      title: isLowEvalStudy
        ? `🌎 【国際FAの誘い】${offerCount}球団からマイナー契約オファー！`
        : `🌎 【MLB 国際FA】${offerCount}球団から契約オファー！`,
      text: (isLowEvalStudy
        ? `スカウト網を通じて国際FA（育成・マイナー契約枠）のオファーが${offerCount}球団から届きました！\n\n`
        : `${homeCountryNameDirect}から直接MLBを目指す「国際FA（25歳未満ルール：国際ボーナスプール枠）」にて、${offerCount}球団が獲得オファーを提示しています！\n\n`)
        + `【海外留学ドラフトとの違い】\n`
        + `・能力や評価に応じて提示された${offerCount}球団から移籍先を選べます\n`
        + `・海外留学を経由しないため、1年目からアメリカ野球への適応が求められます\n`
        + `・初期配属：${intlStartLevel}（マイナー年俸 ${formatMoney(minorSal)}円 / 昇格時 1億2,000万円〜）`,
      choices
    });

    if (intlChoice === "decline_home") {
      await runDeclineHomeRoute(
        bgLabel,
        startAge,
        `🌍 【国際FA辞退】MLB${offerCount}球団の国際FAオファーを辞退し、${homeCountryNameDirect}の進路へ進みました。`
      );
      return;
    }

    const pickedIdx = Math.max(0, Math.min(offers.length - 1, parseInt(String(intlChoice).replace("sign_", ""), 10) || 0));
    const chosen = offers[pickedIdx];
    amateur.backgroundHistory = isLowEvalStudy ? `${bgLabel} (MLB直行・国際FA育成)` : `${bgLabel} (MLB直行・国際FA)`;
    setupProScreenAndBaseState({
      startAge,
      teamKey: chosen.teamKey,
      salary: minorSal,
      signBonus: chosen.poolBonus,
      trust: isLowEvalStudy ? 46 : (chosen.poolBonus >= 25000 ? 60 : 54),
      fanSupport: Math.min(100, Math.floor(pt * (isLowEvalStudy ? 0.72 : 0.82))),
      leagueMode: "MLB",
      contractYears: 0,
      draftRank: null
    });
    player.mlbDraftRound = null;
    player.mlbDraftOverall = null;
    player.mlbUnder25Rule = isUnder25Rule;
    player.mlbIsVeteranFA = false;
    player.mlbIsLowStudyRoute = isLowEvalStudy;
    player.mlbStudyAbroad = false;
    player.mlbRosterStatus = "MINORS";
    player.mlbMajorSeasonsCount = 0;
    player.mlbMinorLevel = intlStartLevel;
    player.mlbYearsAtCurrentLevel = 1;
    player.mlbMinorSeasonHistory = [intlStartLevel];
    player.mlbContractType = isUnder25Rule ? "UNDER_25_RULE" : "SPLIT_CONTRACT";
    player.mlbMajorSalary = majorSal;
    player.mlbMinorSalary = minorSal;
    player.mlbMajorGamesThisYear = 0;
    player.mlbServiceDays = 0;
    player.mlbSeasonServiceDays = 0;
    player.mlbHasReached40Man = false;
    player.mlbOptionsRemaining = 3;
    player.mlbOptionsLeft = 3;
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
    player.mlbSameTeamYears = 0;
    player.mlbOutrightedCount = 0;
    player.isRule5PickThisYear = false;
    player.hasMlbOptOut = false;
    player.mlbOptOutYear = 0;
    player.mlbContractElapsedYears = 0;
    player.hasMlbNoTradeClause = false;
    player.hasReceivedMlbQO = false;
    player.hasWonMlbRookie = false;
    player.nriOptOutCheckedThisYear = false;
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: player.teamKey,
      leagueMode: "MLB",
      isMajorMove: false,
      mlbRosterStatus: "MINORS"
    });
    if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
    initMLBAdaptationProfile();
    player.hiddenRankScore = null;
    updatePlayerRank(player);

    recordCareerHighlight(`🌎 ${homeCountryNameDirect}から国際FAでMLB ${chosen.team.name}と契約（${intlStartLevel}スタート / 契約金${formatMoney(chosen.poolBonus)}円）。`);
    let intlLog = `<div style="background: #1a365d; color: white; padding: 15px; border-radius: 6px; margin-bottom: 10px; border-left: 5px solid #38b2ac;">`;
    intlLog += `<b style="font-size:16px;">🌎【MLB国際FA契約！】${chosen.team.name}と契約合意！！</b><br>`;
    intlLog += `（出身: ${amateur.backgroundHistory} / ${intlStartLevel}スタート / 契約金: ${formatMoney(chosen.poolBonus)}円 / マイナー年俸: ${formatMoney(minorSal)}円）<br></div>`;
    document.getElementById("gameLog").innerHTML = intlLog;
    checkMilestones(null, []);
    updateUI();
    saveGameState("pro");
    return;
  }

  // 海外留学ルート：高卒は米国大学3年（Junior/21歳でMLBドラフト資格）、大卒・社会人は米国大学/サマーリーグ1年を経て7月ドラフトへ
  const studyYears = bgLabel === "高卒" ? 3 : 1;
  let effAge = startAge + studyYears;
  const boostRandomStats = (count) => {
    const shuffled = [...statKeys].sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(count, shuffled.length); i++) {
      const k = shuffled[i];
      player.stats[k] = Math.min(99, (player.stats[k] || 40) + 1);
    }
  };
  boostRandomStats(bgLabel === "高卒" ? 5 : 3);
  avgStat = calcAvgStat();
  let studyLabel = bgLabel === "高卒" ? "米大学3年留学" : "米大学1年留学";
  let seniorRetried = false;

  logAmateur(
    bgLabel === "高卒"
      ? `🇺🇸 【米国大学留学】アメリカのNCAA大学へ進学し、3年間（21歳・大学3年終了時）のプレーを経て7月MLBドラフトの指名資格を取得しました！`
      : `🇺🇸 【米国大学留学】アメリカの大学・サマーリーグへ1年間留学し、現地の野球・文化に適応して7月MLBドラフトにエントリーしました！`
  );

  const isUsCollegeJunior = studyYears === 3 && studyLabel === "米大学3年留学" && effAge >= 21;
  const declineDraftStudyLabel = hcDirect === "KR"
    ? "🇰🇷 指名を拒否し、母国・KBOドラフト会議へ進む"
    : (hcDirect === "TW"
      ? "🇹🇼 指名を拒否し、母国・CPBL選秀會（ドラフト）へ進む"
      : (hcDirect === "US"
        ? "🇺🇸 指名を拒否し、米独立リーグへ進む"
        : "🇯🇵 指名を拒否し、日本のプロ野球（NPB）ドラフト会議へ進む"));
  let round, overallPick, teamKey, t, signBonus, slotTag, isUnder25Rule, startMinorLevel, minorSal, majorSal;
  while (true) {
    const draftScore = pt + Math.max(-5, Math.min(8, (avgStat - 55) * 0.5)) + (effAge <= 21 ? 2 : 0) + (seniorRetried ? 3 : 0) + (Math.random() * 6 - 3);

    overallPick = 1;
    if (draftScore >= 96) {
      overallPick = 1 + Math.floor(Math.random() * 10);
    } else if (draftScore >= 91) {
      overallPick = 11 + Math.floor(Math.random() * 20);
    } else if (draftScore >= 86) {
      overallPick = 31 + Math.floor(Math.random() * 30);
    } else if (draftScore >= 80) {
      overallPick = 61 + Math.floor(Math.random() * 60);
    } else {
      overallPick = 121 + Math.floor(Math.random() * 120);
    }
    round = Math.ceil(overallPick / 30);
    teamKey = mlbKeys[(overallPick - 1) % mlbKeys.length];
    t = mlbTeamsData[teamKey];

    let slotBase = 4000;
    if (overallPick <= 5) {
      slotBase = 130000 - (overallPick - 1) * 8500;
    } else if (overallPick <= 15) {
      slotBase = 88000 - (overallPick - 6) * 3200;
    } else if (overallPick <= 30) {
      slotBase = 55000 - (overallPick - 16) * 1500;
    } else if (overallPick <= 60) {
      slotBase = 29000 - (overallPick - 31) * 430;
    } else if (overallPick <= 120) {
      slotBase = 14500 - (overallPick - 61) * 125;
    } else {
      slotBase = Math.max(2000, 6000 - (overallPick - 121) * 30);
    }
    const slotMult = 0.92 + Math.random() * 0.20;
    signBonus = Math.max(1500, Math.round((slotBase * slotMult) / 100) * 100);
    slotTag = slotMult >= 1.03 ? "オーバースロット上乗せ" : (slotMult <= 0.96 ? "アンダースロット" : "スロット満額水準");

    isUnder25Rule = true; // MLBドラフト指名選手は年齢に関わらずサービスタイム6年まで球団保有権（ルーキー契約）対象
    startMinorLevel = (effAge >= 20 && round === 1 && avgStat >= 64) ? "2A" : ((round >= 5 && avgStat < 55) ? "R" : "1A");
    minorSal = startMinorLevel === "R" ? 300 : (startMinorLevel === "1A" ? 400 : (startMinorLevel === "2A" ? 480 : 560));
    majorSal = 12000;

    const choices = [
      { label: `✍️ 契約金 ${formatMoney(signBonus)}円でサインし、${t.name}傘下（${startMinorLevel}）へ夏合流する`, value: "sign" }
    ];
    if (isUsCollegeJunior && !seniorRetried) {
      choices.push({ label: "🎓 指名を拒否し、大学4年（シニア）に残留して翌年7月ドラフトへ再挑戦する", value: "decline_senior" });
    }
    choices.push({ label: declineDraftStudyLabel, value: "decline_home" });

    const draftAction = await triggerEvent({
      title: `🇺🇸 【7月 MLBドラフト】${round}巡目・全体${overallPick}位指名！`,
      text: `${studyLabel}（${effAge}歳）を経て7月開催のMLBドラフトにエントリーし、【${t.name}（${t.league}）】から ${round}巡目（全体${overallPick}位）で指名されました！\n\n`
        + `【提示契約金】 ${formatMoney(signBonus)}円（${slotTag}）\n`
        + `【7月契約後の扱い】 8月契約後、マイナー（${startMinorLevel} / 40人枠外）へ合流し、初年度は残り約60試合を実戦慣らしとしてプレーします（年俸 ${formatMoney(minorSal)}円）。\n`
        + `【留学適応ボーナス】 米国での大学生活・実戦経験により、MLB環境へスムーズに適応できます。\n`
        + `※メジャー昇格後は最低保証年俸 ${formatMoney(majorSal)}円〜（4年目以降に年俸調停、6年満了でFA）となります。`,
      choices
    });

    if (draftAction === "decline_senior") {
      logAmateur(`🎓 【MLBドラフト指名拒否】${t.name}の${round}巡目（全体${overallPick}位）指名を拒否し、大学4年（シニア）に残留しました。`);
      effAge += 1;
      amateur.year += 1;
      boostRandomStats(2);
      avgStat = calcAvgStat();
      seniorRetried = true;
      studyLabel = "米大学4年留学(シニア)";
      continue;
    }
    if (draftAction === "decline_home") {
      const declineDraftBg = studyYears >= 3 ? "大卒" : bgLabel;
      await runDeclineHomeRoute(
        declineDraftBg,
        effAge,
        `🌍 【MLBドラフト指名拒否】${t.name}の${round}巡目（全体${overallPick}位）指名を拒否し、${homeCountryNameDirect}の進路へ進みました。`
      );
      return;
    }
    break;
  }

  amateur.backgroundHistory = `${bgLabel} (${studyLabel}・D${round}巡)`;
  setupProScreenAndBaseState({
    startAge: effAge,
    teamKey,
    salary: minorSal,
    signBonus,
    trust: (round === 1 ? 65 : (round === 2 ? 58 : 50)) + 5,
    fanSupport: Math.min(100, Math.floor(pt * 0.85)),
    leagueMode: "MLB",
    contractYears: 0,
    draftRank: null
  });
  player.mlbDraftRound = round;
  player.mlbDraftOverall = overallPick;
  player.mlbUnder25Rule = isUnder25Rule;
  player.mlbIsVeteranFA = false;
  player.mlbIsLowStudyRoute = false;
  player.mlbStudyAbroad = true;
  player.mlbDraftJulyEntryYear = player.calendarYear;
  player.mlbYearsCount = 1;
  if (player.current1) player.current1.teamG = 102;
  player.mlbRosterStatus = "MINORS";
  player.mlbMajorSeasonsCount = 0;
  player.mlbMinorLevel = startMinorLevel;
  player.mlbYearsAtCurrentLevel = 1;
  player.mlbMinorSeasonHistory = [startMinorLevel];
  player.mlbContractType = isUnder25Rule ? "UNDER_25_RULE" : "SPLIT_CONTRACT";
  player.mlbMajorSalary = majorSal;
  player.mlbMinorSalary = minorSal;
  player.mlbMajorGamesThisYear = 0;
  player.mlbServiceDays = 0;
  player.mlbSeasonServiceDays = 0;
  player.mlbHasReached40Man = false;
  player.mlbOptionsRemaining = 3;
  player.mlbOptionsLeft = 3;
  player._mlbOptionUsedThisSeason = false;
  player.mlbOptionUsedThisYear = false;
  player._mlbOptionDemotionsThisSeason = 0;
  player._mlbMinorMonthsThisSeason = 0;
  player.mlbSameTeamYears = 0;
  player.mlbOutrightedCount = 0;
  player.isRule5PickThisYear = false;
  player.hasMlbOptOut = false;
  player.mlbOptOutYear = 0;
  player.mlbContractElapsedYears = 0;
  player.hasMlbNoTradeClause = false;
  player.hasReceivedMlbQO = false;
  player.hasWonMlbRookie = false;
  player.nriOptOutCheckedThisYear = false;
  player.uniformNumber = assignRealisticUniformNumber(player, {
    teamKey: player.teamKey,
    leagueMode: "MLB",
    isMajorMove: false,
    mlbRosterStatus: "MINORS"
  });
  if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
  initMLBAdaptationProfile();
  player.hiddenRankScore = null;
  updatePlayerRank(player);

  const teamName = t.name;
  recordCareerHighlight(`🇺🇸 ${studyLabel}を経て7月MLBドラフト${round}巡目（全体${overallPick}位）で${teamName}と契約（契約金${formatMoney(signBonus)}円）。`);
  let mlbLog = `<div style="background: #1a365d; color: white; padding: 15px; border-radius: 6px; margin-bottom: 10px; border-left: 5px solid #d69e2e;">`;
  mlbLog += `<b style="font-size:16px;">🇺🇸【7月MLBドラフト指名！】${teamName} ${round}巡目（全体${overallPick}位）契約！！</b><br>`;
  mlbLog += `（出身: ${amateur.backgroundHistory} / ${startMinorLevel}マイナー夏合流・初年度残り約60試合 / 契約金: ${formatMoney(signBonus)}円 / マイナー年俸: ${formatMoney(minorSal)}円）<br>`;
  let allAmatTitles = [...amateur.hsTitles, ...amateur.collegeTitles, ...amateur.corpTitles, ...(amateur.indTitles || [])];
  if (allAmatTitles.length > 0) mlbLog += `[アマ実績: ${allAmatTitles.join("、")}] `;
  mlbLog += `</div>`;

  document.getElementById("gameLog").innerHTML = mlbLog;
  checkMilestones(null, []);
  updateUI();
  saveGameState("pro");
}

function calculateDraftEvalPt(bgLabel, startAge) {
  const pt = amateur.scoutPoint || 0;
  const s = player.stats;
  const statVals = getStatKeys(player.isPitcher).map(k => s[k] || 0);
  const sortedVals = [...statVals].sort((a, b) => b - a);
  const avgStat = statVals.reduce((a, b) => a + b, 0) / statVals.length;
  const maxStat = sortedVals[0] || 0;
  const top2Avg = sortedVals.length >= 2 ? (sortedVals[0] + sortedVals[1]) / 2 : maxStat;

  const isCorpDraft = bgLabel.includes("社会人") && !bgLabel.includes("独立");
  const isYoungHsCorp = isCorpDraft && (startAge || 21) <= 22;
  const baseAvg = bgLabel === "高卒" ? 42 : (bgLabel === "大卒" ? 53 : (bgLabel.includes("独立") ? 52 : (isYoungHsCorp ? 55 : 57)));
  const peakCoeff = bgLabel.includes("独立") ? 0.18 : (isCorpDraft ? (isYoungHsCorp ? 0.26 : 0.22) : 0.32);
  const hsAvgFloor = player.isPitcher ? 35.8 : 35.0;
  const hsToolBonus = (bgLabel === "高卒" && pt >= 38 && (avgStat >= hsAvgFloor || top2Avg >= 52))
    ? Math.min(14, Math.round(Math.max(0, avgStat - hsAvgFloor) * 1.45 + Math.max(0, top2Avg - 52) * 0.20))
    : 0;
  const rawAbilityAdj = Math.round((avgStat - baseAvg) * 0.65 + Math.max(0, maxStat - 65) * peakCoeff) + hsToolBonus;
  const catcherDefBonus = (!player.isPitcher && player.posKey === "C" && (s.defense || 0) >= 60 && (s.arm || 0) >= 58) ? 3 : 0;
  const abilityAdj = Math.max(-8, Math.min(isCorpDraft ? 12 : 16, rawAbilityAdj + catcherDefBonus));
  const amatPerf = evaluateAmateurDraftPerformance(bgLabel);

  const extraCorpAgePenalty = isCorpDraft
    ? ((startAge || 21) >= 25 ? (3 + ((startAge || 25) - 24) * 5) : Math.max(0, (startAge || 21) - 24) * 3)
    : 0;
  const hasMajorCorpTitle = Array.isArray(amateur && amateur.corpTitles)
    && amateur.corpTitles.some(t => /都市対抗|橋戸賞|久慈賞|若獅子賞|小野賞|日本選手権|社会人/.test(t));
  const corpOver25NoTitlePenalty = (isCorpDraft && (startAge || 21) >= 25 && !hasMajorCorpTitle) ? 6 : 0;
  const extraIndieAgePenalty = bgLabel.includes("独立") ? Math.max(0, (startAge || 19) - 21) * 2 : 0;
  const corpBasePenalty = isYoungHsCorp ? 1 : (hasMajorCorpTitle ? 4 : 6);
  const agePenalty = (bgLabel === "高卒" ? 0 : (bgLabel === "大卒" ? 0 : corpBasePenalty)) + extraCorpAgePenalty + corpOver25NoTitlePenalty + extraIndieAgePenalty;
  const leftyPitcherBonus = (player.isPitcher && player.throws === "L") ? 2 : 0;
  let twoWayDraftBonus = 0;
  if (typeof isTwoWayActive === "function" && isTwoWayActive(player) && player.batStats) {
    const bKeys = ["contact", "power", "eye", "speed", "arm", "defense"];
    const batAvg = bKeys.reduce((acc, k) => acc + (Number(player.batStats[k]) || 40), 0) / bKeys.length;
    if (batAvg >= 68) twoWayDraftBonus += 4;
    else if (batAvg >= 62) twoWayDraftBonus += 3;
    else if (batAvg >= 56) twoWayDraftBonus += 2;
    else if (batAvg >= 50) twoWayDraftBonus += 1;
    const twTitles = [
      ...(Array.isArray(amateur && amateur.collegeTitles) ? amateur.collegeTitles : []),
      ...(Array.isArray(amateur && amateur.corpTitles) ? amateur.corpTitles : []),
      ...(Array.isArray(amateur && amateur.indieTitles) ? amateur.indieTitles : [])
    ].filter(t => /二刀流|ベストナイン\(打\)/.test(String(t)));
    if (twTitles.length >= 2) twoWayDraftBonus += 2;
    else if (twTitles.length === 1) twoWayDraftBonus += 1;
    twoWayDraftBonus = Math.min(6, twoWayDraftBonus);
  }
  let evalPt = pt - agePenalty + abilityAdj + amatPerf.perfAdj + leftyPitcherBonus + twoWayDraftBonus;
  if (player && player.stealReason) {
    // 訳あり大物（評価落ち）：ドラフト評価に一時的なマイナス補正を掛けて5位〜育成の下位指名圏へ落とす
    evalPt = Math.min(39, evalPt - 16);
  }
  const maxDraftRankFloor = amatPerf.maxDraftRankFloor || 1;
  return { pt, avgStat, maxStat, evalPt, maxDraftRankFloor };
}

function getDraftStealFlavorComment(stealReason) {
  if (stealReason === "INJURY_DROP") {
    return "「最終学年の故障で順位を落としたが素材はドラ1級。完治後の大化けに懸けて下位で確保した」（担当スカウト評）";
  }
  if (stealReason === "HIDDEN_SCHOOL") {
    return "「地方・無名環境ゆえ全国実績は乏しいが、現場スカウトが密かに推していた“地方の隠し玉”」（担当スカウト評）";
  }
  if (stealReason === "LATE_BLOOM") {
    return "「控え期間が長く評価を落としたが、最終盤の急成長ぶりから伸びしろは上位級と踏んだ未完の大器」（担当スカウト評）";
  }
  return "";
}

/**
 * 韓国(KBO)・台湾(CPBL)出身選手の母国リーグ新人ドラフト（育成選手／自主培訓選手含む）を実行する。
 */
async function enterAsianHomeDraft(targetMode, bgLabel, startAge, forceIkusei = false, draftOptions = null) {
  const isKBO = targetMode === "KBO";
  const flag = isKBO ? "🇰🇷" : "🇹🇼";
  const { pt, maxStat, evalPt: baseEvalPt, maxDraftRankFloor } = calculateDraftEvalPt(bgLabel, startAge);
  const rankCap = draftOptions && draftOptions.rankCap ? draftOptions.rankCap : null;
  const promisedCorpTier = draftOptions && draftOptions.promisedCorpTier ? draftOptions.promisedCorpTier : null;
  const liveJitter = (bgLabel === "大卒" && draftOptions) ? Math.round((Math.random() - 0.45) * 6) : 0;
  const evalPt = baseEvalPt + liveJitter;
  const isGeniusDraft = (!player.stealReason && (evalPt >= 78 || player.isGenius) && (maxDraftRankFloor || 1) === 1);

  let draftRank = 6;
  if (isKBO) {
    if (isGeniusDraft || evalPt >= 75) draftRank = 1;
    else if (evalPt >= 65) draftRank = Math.random() < 0.55 ? 1 : 2;
    else if (evalPt >= 56) draftRank = Math.random() < 0.45 ? 2 : 3;
    else if (evalPt >= 48) draftRank = Math.random() < 0.45 ? 3 : 4;
    else if (evalPt >= 41) draftRank = Math.random() < 0.45 ? 4 : 5;
    else if (evalPt >= 35) draftRank = 5 + Math.floor(Math.random() * 3); // 5〜7巡
    else if (evalPt >= 29) draftRank = 7 + Math.floor(Math.random() * 3); // 7〜9巡
    else draftRank = 9 + Math.floor(Math.random() * 3); // 9〜11巡
  } else {
    if (isGeniusDraft || evalPt >= 72) draftRank = 1;
    else if (evalPt >= 60) draftRank = 2;
    else if (evalPt >= 50) draftRank = 3;
    else if (evalPt >= 42) draftRank = Math.random() < 0.5 ? 4 : 5;
    else if (evalPt >= 35) draftRank = Math.random() < 0.5 ? 5 : 6;
    else draftRank = Math.random() < 0.5 ? 7 : 8;
  }

  if ((maxDraftRankFloor || 1) > 1 && draftRank < maxDraftRankFloor) {
    draftRank = maxDraftRankFloor;
  }
  if (player && player.stealReason && draftRank < 5) {
    draftRank = 5 + Math.floor(Math.random() * 3);
  }

  const isCorporateBg = bgLabel.includes("社会人") && !bgLabel.includes("独立");
  const isIndieBg = bgLabel.includes("独立");
  let isIkuseiDraft = false;
  if (!isGeniusDraft) {
    if (forceIkusei || evalPt < (isKBO ? 33 : 34)) {
      isIkuseiDraft = true;
    } else if (!isCorporateBg && evalPt < 38) {
      isIkuseiDraft = Math.random() < 0.35;
    }
  }

  if (rankCap && promisedCorpTier) {
    const failedRankCap = isIkuseiDraft || draftRank > rankCap;
    if (failedRankCap) {
      const corpLabel = promisedCorpTier === "MEIMON" ? "超名門社会人" : "中堅社会人";
      const ikName = isKBO ? "育成契約" : "自主培訓契約";
      const actualReason = isIkuseiDraft
        ? `正規指名枠から外れ${ikName}圏となったため、`
        : `他球団の指名状況により${rankCap}位以内での指名が回らず（${draftRank}巡目見込み）、`;
      await showAlertModal(
        `🔄 【順位縛り発動】指名見送り ➔ ${corpLabel}へ確定入社！`,
        `ドラフト会議の結果、${actualReason}「${rankCap === 3 ? "ドラフト3位以内縛り" : "正規指名のみ縛り"}」が発動しました！\n\n事前の約束通り、プロ入りを見送って内定していた【${corpLabel}】へそのまま入社します。`,
        `${corpLabel}へ入社する`
      );
      logAmateur(`🔄 【ドラフト順位縛り発動】条件未達のため、約束通り【${corpLabel}】へ入社。`);
      await simulateCorporate(2, 24, "大卒社会人", promisedCorpTier, true);
      return { drafted: false, choice: "corp_promised" };
    }
  }

  const poolObj = isKBO ? kboTeamsData : cpblTeamsData;
  const availableTeams = Object.keys(poolObj);
  const draftedTeamKey = availableTeams[Math.floor(Math.random() * availableTeams.length)];
  const draftedTeamInfo = poolObj[draftedTeamKey] || { name: "不明", bg: "#0f766e" };
  const draftedTeamName = draftedTeamInfo.name;

  let initSal = 330;
  let signBonus = 0;
  if (isKBO) {
    if (isIkuseiDraft) {
      initSal = 330;
      signBonus = 0;
    } else if (draftRank === 1) {
      initSal = isGeniusDraft ? 1000 : 850;
      signBonus = isGeniusDraft ? 4800 : (2800 + Math.floor(Math.random() * 12) * 100);
    } else if (draftRank <= 3) {
      initSal = draftRank === 2 ? 700 : 600;
      signBonus = draftRank === 2 ? 2200 : 1500;
    } else if (draftRank <= 6) {
      initSal = 550 - (draftRank - 4) * 50;
      signBonus = 1200 - (draftRank - 4) * 200;
    } else {
      initSal = Math.max(350, 420 - (draftRank - 7) * 20);
      signBonus = Math.max(300, 650 - (draftRank - 7) * 80);
    }
  } else {
    if (isIkuseiDraft) {
      initSal = 280;
      signBonus = 0;
    } else if (draftRank <= 2) {
      initSal = draftRank === 1 ? (isGeniusDraft ? 850 : 720) : 600;
      signBonus = draftRank === 1 ? (isGeniusDraft ? 2800 : 2300) : 1800;
    } else if (draftRank <= 4) {
      initSal = draftRank === 3 ? 520 : 450;
      signBonus = draftRank === 3 ? 1400 : 1000;
    } else {
      initSal = Math.max(340, 420 - (draftRank - 5) * 25);
      signBonus = Math.max(400, 850 - (draftRank - 5) * 120);
    }
  }

  const trustMap = { 1: 64, 2: 59, 3: 54, 4: 50, 5: 46, 6: 43, 7: 40, 8: 38, 9: 36, 10: 35, 11: 34 };
  const initTrust = isIkuseiDraft ? 32 : (trustMap[draftRank] || 40);
  const assignedUniform = assignRealisticUniformNumber(player, {
    teamKey: draftedTeamKey,
    leagueMode: targetMode,
    isIkusei: isIkuseiDraft,
    draftRank: isIkuseiDraft ? null : draftRank,
    isForeign: false,
    isHighSchool: bgLabel === "高卒"
  });
  const allAmatTitles = [...amateur.hsTitles, ...amateur.collegeTitles, ...amateur.corpTitles, ...(amateur.indTitles || [])];

  const ikuseiRoleLabel = isKBO ? "育成選手（旧・申告選手）" : "自主培訓選手（練習生）";
  const draftEventName = isKBO ? "KBO新人ドラフト会議" : "CPBL季中選秀會（夏ドラフト）";
  const popupTitle = isIkuseiDraft
    ? `🌱 ${flag} ${targetMode} ${ikuseiRoleLabel}契約オファー`
    : `🎊 ${flag} ${draftEventName}：${draftRank}巡目指名！`;
  const kickerTxt = isIkuseiDraft
    ? `🌱 ${targetMode} ${ikuseiRoleLabel}契約`
    : `${flag} ${draftEventName} 第${draftRank}巡 選択希望選手`;
  const draftBannerBg = isIkuseiDraft
    ? `linear-gradient(135deg, #065f46 0%, ${draftedTeamInfo.bg || "#047857"} 100%)`
    : `linear-gradient(135deg, #0f2537 0%, ${draftedTeamInfo.bg || "#0f766e"} 100%)`;
  const draftDescLine = isIkuseiDraft
    ? `ドラフト本指名は見送られましたが、<b>${draftedTeamName}</b>から<b>${ikuseiRoleLabel}</b>としての契約オファーが届きました！2軍でアピールして正式登録（支配下昇格）を目指します。`
    : `<b>${draftedTeamName}</b>から <b>${draftRank}巡目</b> で指名されました！（母国リーグのためローカル選手枠として契約）`;
  const titleBadgeLine = allAmatTitles.length > 0 ? `<div><b>🏅 アマチュア実績:</b> ${allAmatTitles.join("・")}</div>` : "";
  const asianStealComment = getDraftStealFlavorComment(player.stealReason);
  const asianStealLine = asianStealComment
    ? `<div style="margin-top:6px; padding:6px 8px; background:#fffbeb; border-radius:6px; color:#92400e; font-size:12px;">💬 <b>指名コメント:</b> ${asianStealComment}</div>`
    : "";

  const draftHtml = `
    <div class="draft-stage-banner" style="background:${draftBannerBg};">
      <div class="draft-round-kicker">${kickerTxt}</div>
      <div class="draft-team-call">${draftedTeamName}</div>
      <div class="draft-player-call">${player.name}（${player.posName}・${bgLabel}）</div>
    </div>
    <div class="draft-contract-grid">
      <div class="draft-contract-cell">
        <span class="dc-lbl">👕 背番号</span>
        <span class="dc-val">${assignedUniform}${isIkuseiDraft ? (isKBO ? " (育成)" : " (自培)") : ""}</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">💴 契約金</span>
        <span class="dc-val" style="color:#b45309;">${signBonus > 0 ? formatMoney(signBonus) + "円" : "なし"}</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">📄 初年度年俸</span>
        <span class="dc-val" style="color:#15803d;">${formatMoney(initSal)}円</span>
      </div>
    </div>
    <div class="draft-meta-note">
      <div>${draftDescLine}</div>
      ${titleBadgeLine}
      ${asianStealLine}
    </div>
  `;

  const declineList = (isIkuseiDraft && draftOptions && Array.isArray(draftOptions.ikuseiDeclineChoices))
    ? draftOptions.ikuseiDeclineChoices
    : [];
  const extraDeclineList = (draftOptions && Array.isArray(draftOptions.extraDeclineChoices))
    ? draftOptions.extraDeclineChoices
    : [];
  const draftChoices = [
    { label: isIkuseiDraft ? `🌱 ${draftedTeamName}に${isKBO ? "育成選手" : "自主培訓選手"}として入団する（背番号${assignedUniform}）` : `${flag} ${draftedTeamName}に入団し、${targetMode}でプロ生活を始める！`, value: "join" },
    ...declineList,
    ...extraDeclineList
  ];
  const draftDecision = await triggerEvent({
    title: popupTitle,
    html: draftHtml,
    wide: true,
    forceShow: true,
    choices: draftChoices
  });
  if (draftDecision !== "join") {
    return { drafted: false, choice: draftDecision };
  }

  setupProScreenAndBaseState({
    startAge,
    teamKey: draftedTeamKey,
    salary: initSal,
    signBonus,
    trust: initTrust,
    fanSupport: Math.min(100, Math.floor(pt * 0.8)),
    leagueMode: targetMode,
    contractYears: 0,
    draftRank: isIkuseiDraft ? "IKUSEI" : draftRank
  });
  player.kboSlotType = null;
  player.kboYearsCount = isKBO ? 1 : 0;
  if (!isKBO && player.current1) {
    // CPBL季中選秀（夏ドラフト）はシーズン中開催のため、1年目は後半戦（残り約48試合）から合流
    player.current1.teamG = 72;
  }
  player.isIkusei = isIkuseiDraft;
  player.ikuseiYears = isIkuseiDraft ? 1 : 0;
  player.ikuseiType = isIkuseiDraft ? (isIndieBg ? "INDEPENDENT" : "DRAFT") : "NONE";
  if (typeof rollHiddenPotentialOnDraft === "function") {
    rollHiddenPotentialOnDraft(player, {
      isLowOrIkusei: isIkuseiDraft || Number(draftRank) >= 5,
      isTopDraft: !isIkuseiDraft && Number(draftRank) >= 1 && Number(draftRank) <= 3,
      isGeniusDraft
    });
  }
  if (!isIkuseiDraft && draftRank <= 3 && player.potentials && player.hiddenPotential !== "EARLY_CEILING") {
    const isProWall = player.hiddenPotential === "PRO_WALL";
    const rankBoost = isProWall
      ? (draftRank === 1 ? 2 : (draftRank === 2 ? 1 : 0))
      : (draftRank === 1 ? 4 : (draftRank === 2 ? 2 : 1));
    const mainKeys = player.isPitcher ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
    Object.keys(player.potentials).forEach(k => {
      const mainBonus = (mainKeys.includes(k) && draftRank === 1) ? (isProWall ? 1 : 2) : 0;
      const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 98 }) : 98;
      player.potentials[k] = Math.min(capK, (player.potentials[k] || 55) + rankBoost + mainBonus);
    });
  }
  if (typeof applyHiddenPotentialCapRelief === "function") {
    applyHiddenPotentialCapRelief(player);
  }
  player.uniformNumber = assignedUniform;
  player.previousUniformNumber = null;
  initNPBAdaptationProfile(bgLabel);
  player.hiddenRankScore = null;
  updatePlayerRank(player);

  let draftLog = `<div style="background: ${isIkuseiDraft ? "#065f46" : "#0f766e"}; color: white; padding: 15px; border-radius: 6px; margin-bottom: 10px;">`;
  if (isIkuseiDraft) {
    draftLog += `<b style="font-size:16px;">🌱 ${player.calendarYear}年 ${flag} ${targetMode} ${ikuseiRoleLabel}契約</b><br>`;
    draftLog += `${draftedTeamName}と契約しました！（背番号${player.uniformNumber} / 年俸${formatMoney(initSal)}円）<br>`;
  } else {
    draftLog += `<b style="font-size:16px;">🎊 ${player.calendarYear}年 ${flag} ${draftEventName}</b><br>`;
    draftLog += `${draftedTeamName}から 【${draftRank}巡目】 指名を受けました！（ローカル枠 / 契約金${formatMoney(signBonus)}円 / 年俸${formatMoney(initSal)}円）<br>`;
  }
  if (allAmatTitles.length > 0) draftLog += `[アマ実績: ${allAmatTitles.join("、")}] `;
  if (asianStealComment) draftLog += `<br>💬 ${asianStealComment}`;
  draftLog += `</div>`;

  document.getElementById("gameLog").innerHTML = draftLog;
  updateUI();
  saveGameState("pro");

  recordCareerHighlight(
    isIkuseiDraft
      ? `🌱 ${bgLabel}から${targetMode}${ikuseiRoleLabel}として${draftedTeamName}に入団（背番号${player.uniformNumber}）。`
      : `${flag} ${bgLabel}から${targetMode}ドラフト${draftRank}巡目で${draftedTeamName}に入団（背番号${player.uniformNumber}）。`
  );
  return { drafted: true, choice: "join" };
}

async function enterProDraft(bgLabel, startAge, forceIkusei = false, draftOptions = null) {
  const proStartAge = startAge + 1;
  const homeLg = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(player) : "NPB";
  const isJpStudyAbroad = player && player.studyAbroadLocalLeague === "NPB";
  // 台湾留学（永田ルール）でCPBLローカル枠を得た選手が台湾側ルートでCPBL選秀會を選んだ場合は、出身国が日本でも確実にCPBL選秀會を実行する
  const isTwStudyLocal = player && player.studyAbroadLocalLeague === "CPBL";
  const inTwDraftCtx = Boolean(amateur && (amateur.collegeCountry === "TW" || amateur.hsCountry === "TW" || (amateur.backgroundHistory || "").includes("台湾")))
    || Boolean(bgLabel && bgLabel.includes("台湾"))
    || Boolean(draftOptions && (draftOptions.forceHomeAsianDraft || draftOptions.forceCpblDraft));
  if (isTwStudyLocal && inTwDraftCtx && !(draftOptions && draftOptions.forceNpbDraft)) {
    // CPBL季中選秀會は7月開催で当年後半戦から合流するため startAge をそのまま渡す（+1しない）
    return await enterAsianHomeDraft("CPBL", bgLabel, startAge, forceIkusei, draftOptions);
  }
  if ((homeLg === "KBO" || homeLg === "CPBL") && (!isJpStudyAbroad || (draftOptions && draftOptions.forceHomeAsianDraft))) {
    const asianStartAge = homeLg === "CPBL" ? startAge : proStartAge;
    return await enterAsianHomeDraft(homeLg, bgLabel, asianStartAge, forceIkusei, draftOptions);
  }
  const { pt, maxStat, evalPt: baseEvalPt, maxDraftRankFloor } = calculateDraftEvalPt(bgLabel, startAge);
  const rankCap = draftOptions && draftOptions.rankCap ? draftOptions.rankCap : null;
  const promisedCorpTier = draftOptions && draftOptions.promisedCorpTier ? draftOptions.promisedCorpTier : null;
  // 大卒ドラフト当日の他球団指名・抽選揺らぎ（±3ptのライブ感）
  const liveJitter = (bgLabel === "大卒" && draftOptions) ? Math.round((Math.random() - 0.45) * 6) : 0;
  const evalPt = baseEvalPt + liveJitter;

  let draftRank = 6;
  let isGeniusDraft = (!player.stealReason && (evalPt >= 78 || player.isGenius) && (maxDraftRankFloor || 1) === 1);

  const isCorporateBg = bgLabel.includes("社会人") && !bgLabel.includes("独立");
  const isIndieBg = bgLabel.includes("独立");
  const isProvenAgainstNpb = Boolean(amateur && (amateur.npbFarmProven || amateur.phoenixProven));

  const rankEvalPt = isCorporateBg ? (evalPt - ((startAge || 22) >= 23 ? 11 : 6)) : evalPt;
  // 統一ドラフト評価基準（指名基準は従来通り維持し、支配下順位を1位〜8位に細分化）
  if ((isGeniusDraft && (!isCorporateBg || rankEvalPt >= 76)) || rankEvalPt >= 78) {
    draftRank = 1;
  } else if (rankEvalPt >= 66) {
    draftRank = Math.random() < (isCorporateBg ? 0.42 : 0.55) ? 1 : 2;
  } else if (rankEvalPt >= 56) {
    draftRank = Math.random() < 0.45 ? 2 : 3;
  } else if (rankEvalPt >= 48) {
    draftRank = Math.random() < 0.35 ? 3 : 4;
  } else if (evalPt >= 41) {
    draftRank = Math.random() < 0.40 ? 4 : 5;
  } else if (evalPt >= 35) {
    draftRank = Math.random() < 0.35 ? 5 : 6;
  } else if (evalPt >= 29) {
    draftRank = Math.random() < 0.35 ? 6 : 7;
  } else {
    draftRank = Math.random() < 0.45 ? 7 : 8;
  }

  const availableTeams = Object.keys(teamsData);
  const qData = (typeof amateur !== "undefined" && amateur && amateur.draftQuestionnaires && Array.isArray(amateur.draftQuestionnaires.teams))
    ? amateur.draftQuestionnaires
    : null;
  const qStageMatches = Boolean(
    qData && (
      (bgLabel === "高卒" && qData.stage === "HS_DECISION") ||
      (bgLabel === "大卒" && qData.stage === "COLLEGE_DECISION") ||
      !qData.stage
    )
  );
  const qTeams = (qStageMatches && qData.teams.length > 0)
    ? qData.teams.filter(qt => qt && qt.teamKey && teamsData[qt.teamKey])
    : null;
  const publicizedFirstKeys = qTeams
    ? [...new Set(qTeams.filter(qt => qt.isPublicizedFirst === true).map(qt => qt.teamKey))]
    : [];

  // 大学・社会人で控えや準レギュラー止まりだった選手は上位指名（1〜3位）されないよう上限を適用
  if ((maxDraftRankFloor || 1) > 1 && draftRank < maxDraftRankFloor) {
    draftRank = maxDraftRankFloor;
  } else if (!player.stealReason && !forceIkusei && (maxDraftRankFloor || 1) === 1 && publicizedFirstKeys.length > 0) {
    // 1位公言球団が存在する場合は確実にドラフト1位指名へ
    draftRank = 1;
  }
  if (player && player.stealReason && draftRank < 5) {
    draftRank = 5 + Math.floor(Math.random() * 3);
  }

  const trustMap = { 1: 65, 2: 60, 3: 55, 4: 50, 5: 46, 6: 42, 7: 39, 8: 36 };
  const hasIndieTitle = isIndieBg && Array.isArray(amateur && amateur.indTitles) && amateur.indTitles.length > 0;
  let isIkuseiDraft = false;
  if (isIndieBg) {
    if (forceIkusei || evalPt < 35) {
      isIkuseiDraft = true;
    } else if (evalPt <= 42 && !isProvenAgainstNpb) {
      // 35〜42pt帯は通常約65%で育成ドラフト回り（7月NPB2軍交流戦または10月フェニックスL選抜活躍時は解除され支配下4〜6位）
      isIkuseiDraft = false; // simulateIndependentLeagueFromAmateur側で判定済み（forceIkusei=falseで渡ってきた場合は支配下通過）
    }
  } else if (!isCorporateBg && !isGeniusDraft) {
    if (forceIkusei || evalPt < 35) {
      isIkuseiDraft = true;
    } else if (evalPt < 40) {
      // Cランク下位帯（35〜39pt：ドラフト5〜6位〜育成ボーダー）
      isIkuseiDraft = Math.random() < 0.40;
    }
  }

  const _draftInstYr = (typeof getActiveEraPreset === "function" ? getActiveEraPreset(player).startYear : 2027) + ((startAge || 18) - 18);
  const _draftInstRules = typeof getEraInstitutionalRules === "function" ? getEraInstitutionalRules(player, _draftInstYr) : null;
  if (_draftInstRules && !_draftInstRules.hasIkusei && isIkuseiDraft) {
    isIkuseiDraft = false;
    draftRank = Math.max(5, Math.min(8, draftRank || 6));
  }

  // 育成ドラフト指名時は全ルート共通で育成1〜5位（中心は1〜3位）へ再設定
  if (isIkuseiDraft) {
    if (evalPt >= 37 || (isIndieBg && evalPt >= 35)) {
      draftRank = 1;
    } else if (evalPt >= 32 || ((maxStat >= 75 || hasIndieTitle) && evalPt >= 28)) {
      draftRank = Math.random() < 0.45 ? 1 : 2;
    } else if (evalPt >= 27 || ((maxStat >= 75 || hasIndieTitle) && evalPt >= 24)) {
      draftRank = Math.random() < 0.50 ? 2 : 3;
    } else if (evalPt >= 22) {
      draftRank = Math.random() < 0.55 ? 3 : 4;
    } else {
      draftRank = Math.random() < 0.65 ? 4 : 5;
    }
  }

  // 大学4年秋「順位縛り」発動判定（当日の揺らぎ・指名順で縛りを満たせなかった場合は内定先の社会人へ確定入社）
  if (rankCap && promisedCorpTier) {
    const failedRankCap = isIkuseiDraft || draftRank > rankCap;
    if (failedRankCap) {
      const corpLabel = promisedCorpTier === "MEIMON" ? "超名門社会人" : "中堅社会人";
      const actualReason = isIkuseiDraft
        ? "支配下枠での指名が回らず育成指名圏となったため"
        : `他球団の指名状況により${rankCap}位以内での指名が回らず（${draftRank}位見込み）、`;
      await showAlertModal(
        `🔄 【順位縛り発動】指名見送り ➔ ${corpLabel}へ確定入社！`,
        `ドラフト会議本番の結果、${actualReason}「${rankCap === 3 ? "ドラフト3位以内縛り" : "支配下のみ縛り"}」が発動しました！\n\n事前の約束通り、プロ入りを見送って内定していた【${corpLabel}】へそのまま入社します（1年目から出場優遇）。`,
        `${corpLabel}へ入社する`
      );
      logAmateur(`🔄 【ドラフト順位縛り発動】当日指名で条件（${rankCap === 3 ? "3位以内" : "支配下のみ"}）に届かず、約束通り【${corpLabel}】へ入社。`);
      await simulateCorporate(2, 24, "大卒社会人", promisedCorpTier, true);
      return;
    }
    if (rankCap === 3 && baseEvalPt < 51) {
      logAmateur(`🔥 【ドラフト当日・滑り込み成功！】ボーダーライン上の評価から他球団の指名状況が噛み合い、見事ドラフト${draftRank}位に滑り込みました！`);
    }
  }
  const _draftStartYr = (typeof getActiveEraPreset === "function" ? getActiveEraPreset(player).startYear : 2027) + ((startAge || 18) - 18);
  const _ikuseiEraScale = typeof getHistoricalSalaryScale === "function" ? getHistoricalSalaryScale(_draftStartYr, player) : 1.0;
  const _rawIkuseiSal = bgLabel === "高卒" ? 270 : 300;
  const _ikuseiSal = _ikuseiEraScale === 1.0 ? _rawIkuseiSal : Math.max(20, Math.round((_rawIkuseiSal * _ikuseiEraScale) / 5) * 5);
  const _ikuseiBonus = _ikuseiEraScale === 1.0 ? 300 : Math.max(20, Math.round((300 * _ikuseiEraScale) / 5) * 5);
  const entryContract = isIkuseiDraft
    ? { salary: _ikuseiSal, signingBonus: _ikuseiBonus }
    : calculateDraftEntryContract(draftRank, bgLabel, _draftStartYr);
  const initSal = entryContract.salary;
  const signBonus = entryContract.signingBonus;
  const initTrust = isIkuseiDraft ? 30 : (trustMap[draftRank] || 40);

  // 球団カラーやニーズを少し加味しつつ指名球団を選出（調査書がある場合は原則その中から選出）
  const weightedPool = [];
  if (qTeams && qTeams.length > 0) {
    const isTopRounds = !isIkuseiDraft && draftRank <= 2;
    const isUpperRounds = !isIkuseiDraft && draftRank <= 3;
    qTeams.forEach(qt => {
      const tk = qt.teamKey;
      const prof = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(tk) : null;
      let w = 2;
      if (isTopRounds) {
        w = qt.isPublicizedFirst ? 14 : (qt.interest === "TOP" ? 8 : (qt.interest === "NORMAL" ? 4 : 1));
      } else if (isUpperRounds) {
        w = qt.interest === "TOP" ? 6 : (qt.interest === "NORMAL" ? 5 : 2);
      } else {
        w = qt.interest === "LOW" ? 4 : (qt.interest === "NORMAL" ? 4 : 2);
      }
      if (prof && prof.stylePool && prof.stylePool.includes("YOUTH") && (bgLabel === "高卒" || draftRank <= 2)) w += 1;
      if (prof && player.isPitcher && prof.pitchWeight >= 1.10) w += 1;
      if (prof && !player.isPitcher && prof.batWeight >= 1.10) w += 1;
      for (let i = 0; i < w; i++) weightedPool.push(tk);
    });
  } else {
    availableTeams.forEach(tk => {
      const prof = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(tk) : null;
      let w = 2;
      if (prof && prof.stylePool && prof.stylePool.includes("YOUTH") && (bgLabel === "高卒" || draftRank <= 2)) w += 1;
      if (prof && player.isPitcher && prof.pitchWeight >= 1.10) w += 1;
      if (prof && !player.isPitcher && prof.batWeight >= 1.10) w += 1;
      for (let i = 0; i < w; i++) weightedPool.push(tk);
    });
  }

  // 時代別ドラフト制度ルール（1958-64自由獲得 / 1965-77ウェーバー / 1978-92抽選 / 1993-2006逆指名・自由枠 / 2007+現行）
  const _eraDraftRules = typeof getEraDraftRules === "function"
    ? getEraDraftRules(player, _draftStartYr)
    : { mode: "MODERN", hasDraft: true, hasLottery: true, hasReverseDraft: false, reverseDraftLabel: "", hasIkusei: true };
  const _resolveDraftTeamName = (tk) => {
    if (typeof getEraTeamName === "function") {
      const en = getEraTeamName(tk, _draftStartYr, player);
      if (en) return en;
    }
    return (teamsData[tk] && teamsData[tk].name) || "不明";
  };

  let draft1stType = "SINGLE"; // SINGLE | COMPETE | HAZURE | FREE_SIGNING | REVERSE_DRAFT
  let competeTeamNames = [];
  let draftedTeamKey = null;

  // ① 1958〜1964年：ドラフト制度導入前（自由獲得・入団交渉で球団を直接選択）
  if (!_eraDraftRules.hasDraft) {
    const uniqueCandidates = Array.from(new Set([
      ...((qTeams || []).map(qt => qt.teamKey)),
      ...availableTeams.slice().sort(() => Math.random() - 0.5)
    ])).filter(k => teamsData[k]).slice(0, 4);
    const chosenFreeTk = await triggerEvent({
      title: `✍️ ${_draftStartYr}年 プロ野球 自由獲得・入団交渉（ドラフト制度導入前）`,
      text: `${_draftStartYr}年はドラフト会議導入前の自由競争時代です！
以下の球団から熱烈な入団オファーが届いています。入団先球団を自由に選んでください。`,
      choices: uniqueCandidates.map(tk => ({
        label: `⚾ ${_resolveDraftTeamName(tk)} と入団契約を結ぶ`,
        value: tk
      }))
    });
    draftedTeamKey = (chosenFreeTk && teamsData[chosenFreeTk]) ? chosenFreeTk : (uniqueCandidates[0] || availableTeams[0]);
    draft1stType = "FREE_SIGNING";
  } else if (_eraDraftRules.hasReverseDraft && !isIkuseiDraft && draftRank === 1 && (bgLabel.includes("大卒") || bgLabel.includes("社会人")) && evalPt >= 65) {
    // ② 1993〜2006年：大学・社会人トップ候補の逆指名／自由獲得枠／希望入団枠
    const revLabel = _eraDraftRules.reverseDraftLabel || "逆指名";
    const uniqueCandidates = Array.from(new Set([
      ...((qTeams || []).map(qt => qt.teamKey)),
      ...availableTeams.slice().sort(() => Math.random() - 0.5)
    ])).filter(k => teamsData[k]).slice(0, 4);
    const revChoice = await triggerEvent({
      title: `🎯 ${_draftStartYr}年 ドラフト【${revLabel}】行使の確認`,
      text: `大学・社会人トップクラスの評価を受け、${revLabel}による事前入団決定の権利を得ました！
希望球団を指名して1位入団を決めますか？（通常ドラフトへ進むことも可能です）`,
      choices: [
        ...uniqueCandidates.map(tk => ({
          label: `🎯 ${_resolveDraftTeamName(tk)} を${revLabel}する`,
          value: tk
        })),
        { label: "🎲 通常のドラフト会議で指名を待つ", value: "__NORMAL_DRAFT__" }
      ]
    });
    if (revChoice && revChoice !== "__NORMAL_DRAFT__" && teamsData[revChoice]) {
      draftedTeamKey = revChoice;
      draft1stType = "REVERSE_DRAFT";
    }
  }

  // ③ 通常ドラフトの1位指名・抽選・ウェーバー選出
  if (!draftedTeamKey) {
    if (!isIkuseiDraft && draftRank === 1 && publicizedFirstKeys.length > 0 && _eraDraftRules.hasLottery) {
      const lotteryTeamKeys = [...publicizedFirstKeys];
      const shouldAddSurpriseRivals = publicizedFirstKeys.length === 1
        ? ((isGeniusDraft && Math.random() < 0.72) || (evalPt >= 75 && Math.random() < 0.42))
        : (isGeniusDraft && publicizedFirstKeys.length < 4 && Math.random() < 0.45);
      if (shouldAddSurpriseRivals && qTeams && qTeams.length > 0) {
        const interestPriority = { TOP: 0, NORMAL: 1, LOW: 2 };
        const extraCount = publicizedFirstKeys.length === 1
          ? (isGeniusDraft ? (1 + Math.floor(Math.random() * 2)) : 1)
          : 1;
        const extraPool = qTeams
          .filter(qt => !lotteryTeamKeys.includes(qt.teamKey))
          .sort((a, b) => {
            const diff = (interestPriority[a.interest] ?? 1) - (interestPriority[b.interest] ?? 1);
            return diff !== 0 ? diff : (Math.random() - 0.5);
          });
        extraPool.slice(0, extraCount).forEach(qt => lotteryTeamKeys.push(qt.teamKey));
      }
      draftedTeamKey = lotteryTeamKeys[Math.floor(Math.random() * lotteryTeamKeys.length)] || availableTeams[0];
      if (lotteryTeamKeys.length >= 2) {
        draft1stType = "COMPETE";
        competeTeamNames = lotteryTeamKeys.map(k => _resolveDraftTeamName(k));
        for (let i = competeTeamNames.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [competeTeamNames[i], competeTeamNames[j]] = [competeTeamNames[j], competeTeamNames[i]];
        }
      }
    } else {
      draftedTeamKey = weightedPool[Math.floor(Math.random() * weightedPool.length)] || availableTeams[0];
    }
  }

  const draftedTeamInfo = teamsData[draftedTeamKey] || { name: "不明", bg: "#1d4ed8", identity: "バランス型" };
  const draftedTeamName = _resolveDraftTeamName(draftedTeamKey);
  const assignedUniform = assignRealisticUniformNumber(player, {
    teamKey: draftedTeamKey,
    leagueMode: "NPB",
    isIkusei: isIkuseiDraft,
    draftRank: isIkuseiDraft ? null : draftRank,
    isForeign: false,
    isHighSchool: bgLabel === "高卒"
  });
  const allAmatTitles = [...amateur.hsTitles, ...amateur.collegeTitles, ...amateur.corpTitles, ...(amateur.indTitles || [])];

  // 1位指名の競合抽選・外れ1位演出（抽選制導入済かつ公言球団なしの従来フロー）
  if (_eraDraftRules.hasLottery && draft1stType === "SINGLE" && !isIkuseiDraft && draftRank === 1 && publicizedFirstKeys.length === 0) {
    const corpCompProb = isCorporateBg
      ? ((player.isGenius || rankEvalPt >= 84) ? 0.62 : (rankEvalPt >= 74 ? 0.34 : 0.16))
      : null;
    const shouldCompeteR1 = isCorporateBg
      ? (Math.random() < corpCompProb)
      : (isGeniusDraft || (evalPt >= 68 && Math.random() < 0.48));
    if (shouldCompeteR1) {
      const rivalCount = isCorporateBg
        ? ((player.isGenius || rankEvalPt >= 84) ? (1 + Math.floor(Math.random() * 2)) : 1)
        : (isGeniusDraft ? (2 + Math.floor(Math.random() * 3)) : (1 + Math.floor(Math.random() * 2)));
      let others = [];
      if (qTeams && qTeams.length > 0) {
        const interestPriority = { TOP: 0, NORMAL: 1, LOW: 2 };
        const qOtherPool = qTeams
          .filter(qt => qt.teamKey !== draftedTeamKey)
          .sort((a, b) => {
            const diff = (interestPriority[a.interest] ?? 1) - (interestPriority[b.interest] ?? 1);
            return diff !== 0 ? diff : (Math.random() - 0.5);
          });
        others = qOtherPool.slice(0, rivalCount).map(qt => qt.teamKey);
      } else {
        others = availableTeams.filter(k => k !== draftedTeamKey).sort(() => Math.random() - 0.5).slice(0, rivalCount);
      }
      if (others.length > 0) {
        draft1stType = "COMPETE";
        competeTeamNames = [draftedTeamName, ...others.map(k => _resolveDraftTeamName(k))];
        // 表示順をシャッフル
        for (let i = competeTeamNames.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [competeTeamNames[i], competeTeamNames[j]] = [competeTeamNames[j], competeTeamNames[i]];
        }
      }
    } else if ((!isGeniusDraft || isCorporateBg) && Math.random() < (isCorporateBg ? 0.40 : 0.35)) {
      draft1stType = "HAZURE";
    }
  }

  // テレビ中継風ライブ速報ステップの組み立て
  const broadcastSteps = [
    draft1stType === "FREE_SIGNING"
      ? `✍️ ${_draftStartYr}年（ドラフト制度導入前）自由獲得・入団交渉が開幕！`
      : `🎙️ ${_draftStartYr}年 運命のドラフト会議が開幕しました。`
  ];
  const qTeamNames = (qTeams && qTeams.length > 0)
    ? [...new Set(qTeams.map(qt => _resolveDraftTeamName(qt.teamKey)).filter(Boolean))]
    : [];
  if (qTeamNames.length > 0 && draft1stType !== "FREE_SIGNING") {
    const qLabel = qTeamNames.length <= 4
      ? qTeamNames.join("・")
      : `${qTeamNames.slice(0, 3).join("・")}など${qTeamNames.length}球団`;
    broadcastSteps.push(`📩 調査書が届いている${qLabel}の動向に注目が集まります。`);
  }
  const otherQTeamName = qTeamNames.find(name => name !== draftedTeamName) || qTeamNames[0] || "";
  const draftPosLabel = player.posName || (player.isPitcher ? "投手" : "野手");

  if (draft1stType === "FREE_SIGNING") {
    broadcastSteps.push(`💼 各球団スカウトとの激しい獲得合戦の末……`);
    broadcastSteps.push(`🎊 【自由獲得契約】${draftedTeamName}への入団が正式決定しました！！`);
  } else if (draft1stType === "REVERSE_DRAFT") {
    broadcastSteps.push(`🎯 【${_eraDraftRules.reverseDraftLabel}】事前合意の通り、${draftedTeamName}が1位指名を確定！！`);
  } else if (!isIkuseiDraft && draftRank === 1) {
    if (draft1stType === "COMPETE") {
      broadcastSteps.push(`📢 【1巡目入札】${competeTeamNames.join("・")}の${competeTeamNames.length}球団が重複指名！`);
      broadcastSteps.push("✉️ 運命の抽選へ……");
      broadcastSteps.push(`🎊 【交渉権獲得】${draftedTeamName}が当たりくじを引き当てました！！`);
    } else if (draft1stType === "HAZURE") {
      broadcastSteps.push("📋 【1巡目入札】最初の入札では名前が呼ばれず……");
      broadcastSteps.push(`🔥 【外れ1位】抽選を外した${draftedTeamName}が1位指名！！`);
    } else if (!_eraDraftRules.hasLottery) {
      broadcastSteps.push(`🎊 【ウェーバー順1巡目】${draftedTeamName}が単独1位指名！！（抽選制導入前）`);
    } else {
      broadcastSteps.push(`🎊 【1巡目入札】${draftedTeamName}が単独1位指名！！`);
    }
  } else {
    broadcastSteps.push("📋 【1巡目】12球団の1位指名が確定。名前は呼ばれず2巡目（ウェーバー順）へ……");
    if (isIkuseiDraft) {
      broadcastSteps.push(
        otherQTeamName
          ? `⏳ 【中盤（2〜4巡目）】各球団が即戦力・上位候補を次々指名。調査書のあった${otherQTeamName}も別選手を選択……`
          : "⏳ 【中盤（2〜4巡目）】各球団が即戦力・上位候補を次々指名……まだ名前は呼ばれない。"
      );
      broadcastSteps.push("🔕 【終盤】選択終了の球団が相次ぎ、ついに全12球団が支配下「選択終了」……");
      broadcastSteps.push("🌱 支配下での指名はなし……舞台は「育成ドラフト」へ。");
      if (draftRank >= 2) {
        const ikRange = draftRank === 2 ? "1巡目" : `1〜${draftRank - 1}巡目`;
        broadcastSteps.push(`⏳ 【育成${ikRange}】育成指名が進行し、いよいよ${draftRank}巡目の順番が回る……`);
      }
      broadcastSteps.push(`🌱 【育成ドラフト${draftRank}位】${draftedTeamName}が「${player.name}」を指名！！`);
    } else {
      for (let r = 2; r < draftRank; r++) {
        if (r === 2) {
          broadcastSteps.push("📋 【2巡目】各球団が即戦力・上位候補を次々指名……まだ名前は呼ばれない。");
        } else if (r === 3) {
          broadcastSteps.push(
            otherQTeamName
              ? `⏳ 【3巡目】折り返しに差し掛かり、${otherQTeamName}など上位候補の指名が次々確定していく……`
              : "⏳ 【3巡目】各球団が補強ポイントを埋め始め、上位指名枠が狭まっていく……"
          );
        } else if (r === 4) {
          broadcastSteps.push(
            otherQTeamName
              ? `😰 【4巡目】調査書のあった${otherQTeamName}が同ポジション（${draftPosLabel}）を指名……`
              : `😰 【4巡目】同ポジション（${draftPosLabel}）の指名が相次ぎ、焦燥感が募る……`
          );
        } else if (r === 5) {
          broadcastSteps.push("💦 【5巡目】各球団の支配下枠が埋まり始め、選択終了の球団が出始める……");
        } else if (r === 6) {
          broadcastSteps.push("🚨 【6巡目】残り枠はわずか。「選択終了」の球団が増え、会場に緊張感が漂う……");
        } else if (r === 7) {
          broadcastSteps.push("🔥 【7巡目】支配下指名も大詰め！多くの球団が選択を終える中、運命の最終盤へ……");
        } else {
          broadcastSteps.push(`⚡ 【${r}巡目】支配下ギリギリの攻防……残るわずかな枠を巡り最後の指名が続く……`);
        }
      }
      broadcastSteps.push(`🎊 【ドラフト${draftRank}位】${draftedTeamName}が「${player.name}」を指名！！`);
    }
  }

  if (typeof showDraftBroadcastModal === "function") {
    await showDraftBroadcastModal(broadcastSteps, "📺 プロ野球ドラフト会議 中継");
  }

  const popupTitle = draft1stType === "COMPETE"
    ? `🎉 運命のドラフト会議：${competeTeamNames.length}球団競合 ドラフト1位！`
    : (draft1stType === "HAZURE"
      ? "🔥 プロ野球ドラフト会議：外れ1位指名！"
      : (isIkuseiDraft ? "🌱 プロ野球 育成ドラフト会議" : `🎊 プロ野球ドラフト会議：${draftRank}位指名！`));
  const kickerTxt = draft1stType === "COMPETE"
    ? `🏆 第1巡 選択希望選手（${competeTeamNames.length}球団競合 ➔ 抽選で交渉権獲得！）`
    : (draft1stType === "HAZURE"
      ? "🔥 第1巡 選択希望選手（外れ1位・単独指名！）"
      : (isIkuseiDraft
        ? `🌱 育成ドラフト${draftRank}位 選択希望選手`
        : `⚾ 第${draftRank}巡 選択希望選手`));
  const draftBannerBg = isIkuseiDraft
    ? `linear-gradient(135deg, #065f46 0%, ${draftedTeamInfo.bg || "#047857"} 100%)`
    : `linear-gradient(135deg, #0f2537 0%, ${draftedTeamInfo.bg || "#1d4ed8"} 100%)`;
  const titleBadgeLine = allAmatTitles.length > 0
    ? `<div><b>🏅 アマチュア実績:</b> ${allAmatTitles.join("・")}</div>`
    : "";
  const competeLine = draft1stType === "COMPETE"
    ? `<div style="margin-bottom:6px; padding:6px 8px; background:#fef3c7; border-radius:6px; color:#92400e; font-size:12px;">🎯 <b>競合球団:</b> ${competeTeamNames.join(" / ")}<br>✉️ 抽選の結果、<b>${draftedTeamName}</b> が当たりくじを引き当て交渉権を獲得！</div>`
    : (draft1stType === "HAZURE"
      ? `<div style="margin-bottom:6px; padding:6px 8px; background:#eff6ff; border-radius:6px; color:#1e40af; font-size:12px;">🔄 他選手の1位抽選を外した <b>${draftedTeamName}</b> が、次の1位候補として真っ先に指名に踏み切りました！</div>`
      : "");
  const teamIdentityLine = draftedTeamInfo.identity
    ? `<div><b>🏟️ 球団カラー:</b> ${draftedTeamInfo.identity}（${draftedTeamInfo.needNote || "戦力バランス重視"}）</div>`
    : "";
  const npbStealComment = getDraftStealFlavorComment(player.stealReason);
  const npbStealLine = npbStealComment
    ? `<div style="margin-top:6px; padding:6px 8px; background:#fffbeb; border-radius:6px; color:#92400e; font-size:12px;">💬 <b>指名コメント:</b> ${npbStealComment}</div>`
    : "";
  if (draft1stType === "COMPETE" && typeof triggerCelebrationEffect === "function") {
    triggerCelebrationEffect(`🏆 ${competeTeamNames.length}球団競合 ドラフト1位指名！`);
  }
  const draftDescLine = draft1stType === "COMPETE"
    ? `${competeTeamNames.length}球団による1位指名の末、抽選の結果 <b>${draftedTeamName}</b> が交渉権を獲得しました！`
    : (draft1stType === "HAZURE"
      ? `<b>${draftedTeamName}</b> から <b>外れ1位</b> として熱い評価を受け指名されました！`
      : (isIkuseiDraft
        ? `<b>${draftedTeamName}</b> から育成ドラフトで指名！3桁の背番号から支配下登録（2桁背番号）を掴み取るか、辞退して他進路へ進むか選択できます。`
        : `<b>${draftedTeamName}</b> から <b>ドラフト${draftRank}位</b> で指名されました！`));
  const draftHtml = `
    <div class="draft-stage-banner" style="background:${draftBannerBg};">
      <div class="draft-round-kicker">${kickerTxt}</div>
      <div class="draft-team-call">${draftedTeamName}</div>
      <div class="draft-player-call">${player.name}（${player.posName}・${bgLabel}）</div>
    </div>
    <div class="draft-contract-grid">
      <div class="draft-contract-cell">
        <span class="dc-lbl">👕 背番号</span>
        <span class="dc-val">${assignedUniform}${isIkuseiDraft ? " (育成)" : ""}</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">💴 ${isIkuseiDraft ? "支度金" : "契約金"}</span>
        <span class="dc-val" style="color:#b45309;">${formatMoney(signBonus)}円</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">📄 初年度年俸</span>
        <span class="dc-val" style="color:#15803d;">${formatMoney(initSal)}円</span>
      </div>
    </div>
    <div class="draft-meta-note">
      ${competeLine}
      <div>${draftDescLine}</div>
      ${teamIdentityLine}
      ${titleBadgeLine}
      ${npbStealLine}
    </div>
  `;

  const declineList = (isIkuseiDraft && draftOptions && Array.isArray(draftOptions.ikuseiDeclineChoices))
    ? draftOptions.ikuseiDeclineChoices
    : [];
  const extraDeclineList = (draftOptions && Array.isArray(draftOptions.extraDeclineChoices))
    ? draftOptions.extraDeclineChoices
    : [];
  const draftChoices = [
    { label: isIkuseiDraft ? `🌱 ${draftedTeamName}に育成選手として入団する（背番号${assignedUniform}）` : `⚾ ${draftedTeamName}に入団し、プロの世界へ踏み出す！`, value: "join" },
    ...declineList,
    ...extraDeclineList
  ];
  const draftDecision = await triggerEvent({
    title: popupTitle,
    html: draftHtml,
    wide: true,
    forceShow: true,
    choices: draftChoices
  });
  if (draftDecision !== "join") {
    return { drafted: false, choice: draftDecision };
  }

  setupProScreenAndBaseState({
    startAge: proStartAge,
    teamKey: draftedTeamKey,
    salary: initSal,
    signBonus,
    trust: initTrust,
    fanSupport: Math.min(100, Math.floor(pt * 0.8)),
    leagueMode: "NPB",
    contractYears: 0,
    draftRank: isIkuseiDraft ? "IKUSEI" : draftRank
  });
  player.hasEnteredNPBDraft = true;
  player.isIkusei = isIkuseiDraft;
  if (isIkuseiDraft) player.wasDraftedIkusei = true;
  player.ikuseiYears = isIkuseiDraft ? 1 : 0;
  player.ikuseiType = isIkuseiDraft ? (isIndieBg ? "INDEPENDENT" : "DRAFT") : "NONE";
  // ドラフト上位指名はスカウトが見込んだ素質を潜在能力へ反映（1位〜3位）
  if (typeof rollHiddenPotentialOnDraft === "function") {
    rollHiddenPotentialOnDraft(player, {
      isLowOrIkusei: isIkuseiDraft || Number(draftRank) >= 5,
      isTopDraft: !isIkuseiDraft && Number(draftRank) >= 1 && Number(draftRank) <= 3,
      isGeniusDraft
    });
  }
  if (!isIkuseiDraft && draftRank <= 3 && player.potentials && player.hiddenPotential !== "EARLY_CEILING") {
    const isProWall = player.hiddenPotential === "PRO_WALL";
    const rankBoost = isProWall
      ? (draftRank === 1 ? 2 : (draftRank === 2 ? 1 : 0))
      : (draftRank === 1 ? 4 : (draftRank === 2 ? 2 : 1));
    const mainKeys = player.isPitcher ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
    const mainFloor = isProWall
      ? (draftRank === 1 ? 62 : (draftRank === 2 ? 58 : 0))
      : (draftRank === 1 ? 66 : (draftRank === 2 ? 62 : 0));
    Object.keys(player.potentials).forEach(k => {
      let nextPot = (player.potentials[k] || 55) + rankBoost;
      if (mainFloor > 0 && mainKeys.includes(k)) nextPot = Math.max(nextPot, mainFloor);
      const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 98 }) : 98;
      player.potentials[k] = Math.min(capK, nextPot);
    });
  }
  if (typeof applyHiddenPotentialCapRelief === "function") {
    applyHiddenPotentialCapRelief(player);
  }
  player.uniformNumber = assignedUniform;
  player.previousUniformNumber = null;
  initNPBAdaptationProfile(bgLabel);
  player.hiddenRankScore = null;
  updatePlayerRank(player);

  let twoWayEntryNote = "";
  if (typeof isTwoWayActive === "function" && isTwoWayActive(player) && typeof triggerEvent === "function") {
    const pitKeys = ["velocity", "control", "stamina", "breaking", "recovery", "defense"];
    const batKeys = ["contact", "power", "eye", "speed", "arm", "defense"];
    const pitAvg = Math.round(pitKeys.reduce((acc, k) => acc + (Number(player.stats?.[k]) || 40), 0) / pitKeys.length);
    const batAvg = Math.round(batKeys.reduce((acc, k) => acc + (Number(player.batStats?.[k]) || 40), 0) / batKeys.length);
    const batPosKey = player.batPosKey || (player.hiddenBatterProfile && player.hiddenBatterProfile.preferredPosKey) || "OF";
    const batPosName = (typeof posData !== "undefined" && posData[batPosKey]) ? posData[batPosKey].name : "外野手";
    const entryChoice = await triggerEvent({
      title: `⚡ 【入団交渉・育成方針】${draftedTeamName}との起用法確認`,
      text: `${draftedTeamName}の編成担当から、プロ入り後の育成方針について確認がありました。
「アマチュア時代は投打二刀流で活躍してきましたが、プロの世界ではどう挑戦しますか？ 球団としてもあなたの意思を尊重します。」
（現在 投手平均:${pitAvg} / 打撃平均:${batAvg}）`,
      choices: [
        { label: "⚡ 二刀流でプロに挑戦する（投打両面で育成・出場を目指す）", value: "keep" },
        { label: "⚾ 投手専念で入団する（球速・制球・変化球+2／二刀流を封印）", value: "pitcher" },
        { label: `🏏 ${batPosName}（野手）専念で入団する（ミート・パワー・選球眼+2／野手転向）`, value: "batter" }
      ]
    });
    if (entryChoice === "pitcher") {
      player.isTwoWay = false;
      player.twoWayStatus = "SPECIALIZED_PITCHER";
      ["velocity", "control", "breaking"].forEach(k => {
        if (player.stats) player.stats[k] = Math.min(100, (player.stats[k] || 45) + 2);
      });
      player.hiddenRankScore = null;
      updatePlayerRank(player);
      twoWayEntryNote = "⚾ 入団交渉で【投手専念】を決断（球速・制球・変化球+2）";
    } else if (entryChoice === "batter" && typeof convertPitcherToBatter === "function") {
      convertPitcherToBatter(player, { targetPosKey: batPosKey, reason: "DRAFT_ENTRY_SPECIALIZE" });
      ["contact", "power", "eye"].forEach(k => {
        if (player.stats) player.stats[k] = Math.min(100, (player.stats[k] || 45) + 2);
      });
      player.hiddenRankScore = null;
      updatePlayerRank(player);
      twoWayEntryNote = `🏏 入団交渉で【${batPosName}（野手）専念】へ転向（ミート・パワー・選球眼+2）`;
    } else {
      twoWayEntryNote = "⚡ 入団交渉で【投打二刀流】でのプロ挑戦を宣言！";
    }
  }

  let draftLog = `<div style="background: ${isIkuseiDraft ? "#065f46" : "#2b6cb0"}; color: white; padding: 15px; border-radius: 6px; margin-bottom: 10px;">`;
  if (isGeniusDraft) {
    draftLog += `<b style="font-size:16px;">🎉【運命のドラフト会議】超目玉選手として複数球団からドラフト1位競合！！</b><br>`;
    draftLog += `抽選の結果、${draftedTeamName}が交渉権を獲得しました！<br>`;
  } else if (isIkuseiDraft) {
    draftLog += `<b style="font-size:16px;">🌱 ${player.calendarYear}年 プロ野球 育成ドラフト会議</b><br>`;
    draftLog += `${draftedTeamName}から 【育成ドラフト】 指名を受けました！（背番号${player.uniformNumber}）<br>`;
  } else {
    draftLog += `<b style="font-size:16px;">🎊 ${player.calendarYear}年 プロ野球ドラフト会議</b><br>`;
    draftLog += `${draftedTeamName}から 【ドラフト${draftRank}位】 指名を受けました！<br>`;
  }
  draftLog += `（出身: ${bgLabel} / ${isIkuseiDraft ? "支度金" : "契約金"}: ${formatMoney(signBonus)}円 / 初年度年俸: ${formatMoney(initSal)}円）<br>`;
  if (allAmatTitles.length > 0) draftLog += `[アマ実績: ${allAmatTitles.join("、")}] `;
  if (npbStealComment) draftLog += `<br>💬 ${npbStealComment}`;
  if (twoWayEntryNote) draftLog += `<br>${twoWayEntryNote}`;
  draftLog += `</div>`;

  document.getElementById("gameLog").innerHTML = draftLog;
  updateUI();
  saveGameState("pro");

  recordCareerHighlight(
    isIkuseiDraft
      ? `🌱 ${bgLabel}から育成ドラフトで${draftedTeamName}に入団（背番号${player.uniformNumber}）。`
      : `🎊 ${bgLabel}からドラフト${draftRank}位${isGeniusDraft ? "（競合）" : ""}で${draftedTeamName}に入団（背番号${player.uniformNumber}）。`
  );
  return { drafted: true, choice: "join" };
}

function initNPBAdaptationProfile(bgLabel = "高卒") {
  if (player.npbAdaptationProfile) return player.npbAdaptationProfile;
  let profile;
  if (player.isGenius) {
    profile = { P0: 0.05, k: 1.15 }; // 超逸材は1年目から即適応
  } else if (bgLabel === "大卒" || bgLabel === "高卒社会人" || bgLabel === "大卒社会人" || (player.age || 18) >= 21) {
    profile = { P0: 0.07, k: 1.05 }; // 即戦力組は1年目0.93→2年目0.98→3年目0.99
  } else if (typeof amateur !== "undefined" && amateur && amateur.hsRules && amateur.hsRules.woodBat) {
    // 韓国（全校全面木製）は適応ペナルティ実質ゼロ、台湾木棒組も適応が早い
    profile = amateur.hsCountry === "KR" ? { P0: 0.02, k: 1.50 } : { P0: 0.08, k: 0.95 };
  } else {
    // 高卒：木製バット・プロ球・1軍レベルへの適応（1年目0.84〜0.87→2年目0.92〜0.94→3年目0.97）
    const r = Math.random();
    if (r < 0.35) profile = { P0: 0.12, k: 0.90 };
    else if (r < 0.80) profile = { P0: 0.15, k: 0.72 };
    else profile = { P0: 0.18, k: 0.55 };
  }
  player.npbAdaptationProfile = profile;
  return profile;
}

function initMLBAdaptationProfile() {
  if (!player.mlbYearsCount) player.mlbYearsCount = 1;
  if (player.mlbAdaptationProfile) return player.mlbAdaptationProfile;

  if (player.nationality === "USA") {
    player.mlbAdaptationProfile = { P0: 0.00, k: 1.50, maxCap: 1.00 };
    return player.mlbAdaptationProfile;
  }

  if (player.mlbStudyAbroad) {
    player.mlbAdaptationProfile = { P0: 0.02, k: 1.40, maxCap: 1.00 };
    return player.mlbAdaptationProfile;
  }

  const s = player.stats;
  const r = Math.random();
  let profile;
  if (player.isPitcher) {
    const cmdScore = (s.control || 40) + (s.defense ?? 40);
    const stuffScore = (s.velocity || 40) + (s.breaking || 40);
    if (cmdScore >= 132 && r < 0.55) {
      profile = { P0: 0.06, k: 1.10, maxCap: 1.00 }; // 即時適応
    } else if (stuffScore >= 125 || r < 0.72) {
      profile = { P0: 0.14, k: 0.90, maxCap: 0.98 }; // 2年目飛躍
    } else if (r < 0.90) {
      profile = { P0: 0.22, k: 0.45, maxCap: 0.95 }; // 遅咲き型
    } else {
      profile = { P0: 0.20, k: 0.20, maxCap: 0.88 }; // 適応苦戦型
    }
  } else {
    const plateScore = (s.contact || 40) + (s.eye || 40);
    if (plateScore >= 132 && r < 0.55) {
      profile = { P0: 0.06, k: 1.10, maxCap: 1.00 }; // 即時適応
    } else if ((s.power || 40) >= 62 || r < 0.72) {
      profile = { P0: 0.14, k: 0.90, maxCap: 0.98 }; // 2年目飛躍
    } else if (r < 0.90) {
      profile = { P0: 0.22, k: 0.45, maxCap: 0.95 }; // 遅咲き型
    } else {
      profile = { P0: 0.20, k: 0.20, maxCap: 0.88 }; // 適応苦戦型
    }
  }
  player.mlbAdaptationProfile = profile;
  return profile;
}
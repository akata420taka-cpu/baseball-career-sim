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
  const hasKboForeignPedigreeWL = (player.career1?.g || 0) >= 1 || (player.career1?.ipOuts || 0) >= 3
    || (typeof getMlbMinorLevel === "function" && getMlbMinorLevel(player) === "3A")
    || Boolean(player.hasPlayedNPB || player.hasPlayedKBO || player.hasPlayedCPBL)
    || ovr >= 60;
  ["MLB", "NPB", "KBO", "CPBL"].forEach(lg => {
    if (lg === "KBO" && hc !== "KR" && hc !== "JP" && hc !== "TW" && !hasKboForeignPedigreeWL) return;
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
    if ((player.proYear || 0) > 0) player.proYear = (player.proYear || 0) + 1;
    player.lmbYearsInRow = yr;
    if (age >= 33) {
      const decModsLmb = (player.declineProfile && player.declineProfile.mods) || {};
      keys.forEach(k => {
        const mod = typeof decModsLmb[k] === "number" ? decModsLmb[k] : 1.0;
        const dropProb = Math.min(0.92, (age >= 37 ? 0.65 : 0.45) * mod);
        if (Math.random() < dropProb) {
          const dropAmt = (age >= 37 && Math.random() < 0.35 * mod) ? 2 : 1;
          s[k] = Math.max(20, (s[k] || 20) - dropAmt);
        }
      });
    }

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
      const hasKboForeignPedigreeLmb = (player.career1?.g || 0) >= 1 || (player.career1?.ipOuts || 0) >= 3
        || (typeof getMlbMinorLevel === "function" && getMlbMinorLevel(player) === "3A")
        || Boolean(player.hasPlayedNPB || player.hasPlayedKBO || player.hasPlayedCPBL)
        || avgStat >= 60;
      ["MLB", "NPB", "KBO", "CPBL"].forEach(lg => {
        if (lg === "KBO" && hc !== "KR" && hc !== "JP" && hc !== "TW" && !hasKboForeignPedigreeLmb) return;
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
            const isUnpLmb = !player.hasPlayedMLB && typeof isNpbUnprovenForMlb3A === "function" && isNpbUnprovenForMlb3A(player);
            const isMin2ALmb = !player.hasPlayedMLB && typeof isNpbMinimalOnlyForMlb2A === "function" && isNpbMinimalOnlyForMlb2A(player);
            const hasMinExpLmb = typeof hasMinimalNpbFirstTeamExperience === "function" && hasMinimalNpbFirstTeamExperience(player);
            const mLvlLmb = (isUnpLmb || isMin2ALmb)
              ? ((isMin2ALmb || avgStat >= 55 || hasMinExpLmb) ? "2A" : "1A")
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
      // LMB1シーズン消化後のオフにNPB2軍参入球団へ入団するため、wrapUpSeason外ならここで翌年へ進める（wrapUpSeason内なら通常の+1に任せる）
      if (!wasInOffWrapLmbFarm && farmResLmb && !farmResLmb.retired) {
        player.calendarYear = (player.calendarYear || 2026) + 1;
        player.age = (player.age || age) + 1;
      }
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

    // リーグごとの成長・衰え補正（潜在上限キャップ＆declineProfile.mods連動）
    const ovDeclineMods = (player.declineProfile && player.declineProfile.mods) ? player.declineProfile.mods : null;
    keys.forEach(k => {
      const potCapK = (player.potentials && typeof player.potentials[k] === "number") ? player.potentials[k] : 100;
      if ((player.age || 25) <= 29) {
        const upProb = routeType === "US_INDIE" ? 0.65 : 0.45;
        if (mainKeys.includes(k) && (s[k] || 0) < potCapK && Math.random() < upProb) {
          s[k] = Math.min(potCapK, (s[k] || 0) + 1);
        }
      } else if ((player.age || 25) >= 33) {
        const dMod = (ovDeclineMods && typeof ovDeclineMods[k] === "number") ? ovDeclineMods[k] : 1.0;
        const ageStep = Math.max(1, (player.age || 33) - 32);
        const dropProb = Math.min(0.88, (0.28 + ageStep * 0.08) * dMod);
        if (Math.random() < dropProb) {
          s[k] = Math.max(20, (s[k] || 0) - 1);
        }
      }
    });

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const perfRoll = Math.random() + Math.max(-0.20, (avgStat - 48) * 0.015);
    const seasonRes = generateOverseasSurvivalSeasonRecord(cfg, avgStat, perfRoll);
    player.amateurRecords.push(seasonRes.record);
    if (routeType === "US_INDIE" && Array.isArray(player.history)) {
      const isPOv = Boolean(player.isPitcher);
      const rOv = seasonRes.record || {};
      const c2Ov = typeof createStatObject === "function" ? createStatObject(isPOv) : {};
      if (isPOv) {
        c2Ov.g = rOv.g || 0;
        c2Ov.w = rOv.w || 0;
        c2Ov.l = rOv.l || 0;
        c2Ov.sv = rOv.sv || 0;
        c2Ov.ipOuts = rOv.ipOuts || 0;
        c2Ov.so = rOv.so || 0;
        const ipOv = (rOv.ipOuts || 0) / 3;
        const eraOv = parseFloat(rOv.era);
        c2Ov.er = (!isNaN(eraOv) && ipOv > 0) ? Math.round((eraOv * ipOv) / 9) : 0;
        c2Ov.r = c2Ov.er;
      } else {
        c2Ov.g = rOv.g || 0;
        c2Ov.ab = rOv.ab || 0;
        c2Ov.h = rOv.h || 0;
        c2Ov.hr = rOv.hr || 0;
        c2Ov.rbi = rOv.rbi || 0;
        c2Ov.sb = rOv.sb || 0;
        c2Ov.bb = Math.max(0, Math.round((rOv.ab || 0) * 0.10));
        c2Ov.tb = Math.max(rOv.h || 0, Math.round((rOv.h || 0) * 1.25 + (rOv.hr || 0) * 3));
      }
      player.history.push({
        year: player.calendarYear || 2027,
        age: player.age || 25,
        leagueMode: "US_INDIE",
        teamKey: "US_INDIE",
        teamName: `${pickedTeam}(米独立L)`,
        teamRank: null,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: "indie",
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: "",
        minorLevelLabel: "米独立L",
        salary: Math.round(((cfg.salaryRange[0] + cfg.salaryRange[1]) * 0.5) / 100) * 100,
        ovr: Math.round(avgStat),
        statsSnapshot: { ...s },
        stats1: typeof createStatObject === "function" ? createStatObject(isPOv) : {},
        stats2: c2Ov,
        titles: [],
        farmTitles: Array.isArray(seasonRes.titles) ? seasonRes.titles.map(t => ({ name: t })) : []
      });
    }

    const salMin = cfg.salaryRange[0];
    const salMax = cfg.salaryRange[1];
    const yearSalary = Math.round((salMin + (salMax - salMin) * Math.max(0, Math.min(1, perfRoll * 0.75))) / 100) * 100;
    player.salary = yearSalary;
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

      const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(newTeamKey) : null) || teamsData[newTeamKey].name;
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
 * 現行JABA規定に準拠し1年目から公式戦・都市対抗・日本選手権に出場可能（社員選手契約・1チーム3名枠想定）。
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
    `【${cfg.label}】から獲得オファーを受け、社会人野球の舞台へ転身します。\n\n・1年目から出場可能：現行JABA規定（社員選手契約・元プロ登録枠）に準拠し、初年度から公式戦・都市対抗野球・日本選手権に出場できます。\n・NPB再復帰：27歳以下でタイトルや全国ベスト8以上の大活躍を見せればNPB再復帰のチャンスも開けます。\n・引退後：社業専念（大手正社員キャリア）として安定したセカンドキャリアへ進めます。`,
    "社会人野球で再起する！"
  );

  let corpYears = 0;
  let totalBlackLion = 0;
  let corpAwards = 0;

  while (true) {
    corpYears++;
    player.calendarYear = (player.calendarYear || 2027) + 1;
    player.age = (player.age || 25) + 1;

    // 潜在上限キャップ＆growthCurve・declineProfile.mods連動の成長・衰え処理
    const corpCurve = (typeof curveData !== "undefined" && player.growthCurve && curveData[player.growthCurve]) ? curveData[player.growthCurve] : null;
    const corpDeclineStart = (corpCurve && typeof corpCurve.declineStart === "number") ? corpCurve.declineStart : 31;
    const corpDeclineMult = (corpCurve && typeof corpCurve.declineMult === "number") ? corpCurve.declineMult : 1.0;
    const corpDeclineMods = (player.declineProfile && player.declineProfile.mods) || {};
    const curAgeLoop = player.age || 25;
    keys.forEach(k => {
      const potCapK = (player.potentials && typeof player.potentials[k] === "number") ? player.potentials[k] : 100;
      if (curAgeLoop <= Math.min(29, corpDeclineStart - 1)) {
        if (mainKeys.includes(k) && (s[k] || 0) < potCapK && Math.random() < 0.50) {
          s[k] = Math.min(potCapK, (s[k] || 0) + 1);
        }
      } else if (curAgeLoop >= corpDeclineStart) {
        const dMod = typeof corpDeclineMods[k] === "number" ? corpDeclineMods[k] : 1.0;
        const ageStep = curAgeLoop - corpDeclineStart + 1;
        const dropProb = Math.min(0.92, (0.28 + ageStep * 0.09) * corpDeclineMult * dMod);
        if (Math.random() < dropProb) {
          const dropAmt = (ageStep >= 4 && Math.random() < 0.30 * corpDeclineMult * dMod) ? 2 : 1;
          s[k] = Math.max(20, (s[k] || 20) - dropAmt);
        }
      }
    });

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const yearSalary = Math.round((cfg.salRange[0] + Math.random() * (cfg.salRange[1] - cfg.salRange[0])) / 50) * 50;
    player.totalSalary = (player.totalSalary || 0) + yearSalary;
    player.funds = getFunds() + yearSalary;

    if (corpYears === 1) {
      recordCareerHighlight(`🤝 ${cfg.label}へ加入（社員選手契約・1年目から公式戦出場可能）。`);
    }

    // 1年目以降：公式戦＋都市対抗・日本選手権（現行JABA規定準拠）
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
        const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(newTeamKey) : null) || teamsData[newTeamKey].name;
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

    const isHardCorpLimit = curAge >= 39 || corpYears >= 10;
    const shouldRecommendCorpRetire = isHardCorpLimit || (curAge >= 33 && (uRatio < 0.52 || avgStat <= 38) && Math.random() < (curAge >= 36 ? 0.72 : 0.45));
    if (shouldRecommendCorpRetire) {
      let acceptCorpRec = true;
      const corpRecMsg = `【成績】${seasonRes.summaryText}${tourTxt}\n\nプロから転身して長年【${cfg.label}】を支えてきましたが、${curAge}歳を迎え、会社・野球部首脳陣から世代交代と功労を称える引退勧告（社業専念・指導者ポスト打診）を受けました。`;
      if (!isHardCorpLimit) {
        const cRecChoice = await triggerEvent({
          title: `🎖️ 社会人チームからの功労者・引退勧告（${curAge}歳）`,
          text: corpRecMsg,
          choices: [
            { label: "💐 引退勧告を受け入れ、社業専念・指導者へ転身する", value: "accept" },
            { label: `🔥 「まだ都市対抗を目指したい！」と固辞し、来季（${curAge + 1}歳）も現役続行する`, value: "refuse" }
          ]
        });
        acceptCorpRec = cRecChoice !== "refuse";
      } else {
        await showAlertModal(`🎖️ 社会人チームからの功労者・引退勧告（${curAge}歳）`, corpRecMsg, "第二の人生へ");
      }
      if (acceptCorpRec) {
        player.proToCorpBonus = (cfg.isCorpFirm ? 5000 : 2500) + totalBlackLion * 1500 + corpAwards * 500;
        player.funds = getFunds() + (cfg.isCorpFirm ? 2000 : 800);
        if (typeof amateur !== "undefined" && amateur) amateur.dedicatedRoute = "PRO_TO_CORP";
        recordCareerHighlight(`💐 ${curAge}歳で${cfg.label}から功労者として引退勧告を受け、現役引退を決断。`);
        return { retired: true, triedTryout: true, proToCorp: true };
      }
      recordCareerHighlight(`🔥 ${curAge}歳で${cfg.label}からの引退勧告を固辞し、社会人野球での現役続行を決断。`);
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
    if ((player.proYear || 0) > 0) player.proYear = (player.proYear || 0) + 1;

    // 独立リーグでの1年間の調整（若手は潜在上限内で微増、33歳以降は衰えプロファイルに沿って減少）
    const decModsInd = (player.declineProfile && player.declineProfile.mods) || {};
    keys.forEach(k => {
      const potCap = (player.potentials && typeof player.potentials[k] === "number") ? player.potentials[k] : 100;
      if ((player.age || 25) <= 28) {
        const up = mainKeys.includes(k) ? (Math.floor(Math.random() * 3) + 1) : Math.floor(Math.random() * 2);
        s[k] = Math.min(potCap, Math.min(100, (s[k] || 0) + up));
      } else if ((player.age || 25) >= 33) {
        const mod = typeof decModsInd[k] === "number" ? decModsInd[k] : 1.0;
        const dropProb = Math.min(0.92, ((player.age || 33) >= 37 ? 0.65 : 0.45) * mod);
        if (Math.random() < dropProb) {
          s[k] = Math.max(20, (s[k] || 20) - (((player.age || 33) >= 37 && Math.random() < 0.35 * mod) ? 2 : 1));
        }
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
    if (Array.isArray(player.history)) {
      const isPReb = Boolean(player.isPitcher);
      const rReb = seasonRes.record || {};
      const c2Reb = typeof createStatObject === "function" ? createStatObject(isPReb) : {};
      if (isPReb) {
        c2Reb.g = rReb.g || 0;
        c2Reb.gs = (player.pitcherRole || "SP") === "SP" ? (rReb.g || 0) : 0;
        c2Reb.w = rReb.w || 0;
        c2Reb.l = rReb.l || 0;
        c2Reb.sv = rReb.sv || 0;
        c2Reb.ipOuts = rReb.ipOuts || 0;
        c2Reb.so = rReb.so || 0;
        const ipR = (rReb.ipOuts || 0) / 3;
        const eraR = parseFloat(rReb.era);
        c2Reb.er = (!isNaN(eraR) && ipR > 0) ? Math.round((eraR * ipR) / 9) : 0;
        c2Reb.r = c2Reb.er;
      } else {
        c2Reb.g = rReb.g || 0;
        c2Reb.ab = rReb.ab || 0;
        c2Reb.h = rReb.h || 0;
        c2Reb.hr = rReb.hr || 0;
        c2Reb.rbi = rReb.rbi || 0;
        c2Reb.sb = rReb.sb || 0;
        c2Reb.bb = Math.max(0, Math.round((rReb.ab || 0) * 0.10));
        c2Reb.tb = Math.max(rReb.h || 0, Math.round((rReb.h || 0) * 1.25 + (rReb.hr || 0) * 3));
      }
      player.history.push({
        year: player.calendarYear || 2027,
        age: player.age || 25,
        leagueMode: indieCountry === "JP" ? "JP_INDIE" : `${indieCountry}_INDIE`,
        teamKey: `${indieCountry}_INDIE`,
        teamName: `${indieTeam}(${indieCountry === "JP" ? "日本独立L" : indiePlaceLabel})`,
        teamRank: null,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: "indie",
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: "",
        minorLevelLabel: indieCountry === "JP" ? (retIndieProf.league || "日本独立L") : indiePlaceLabel,
        salary: player.salary || 0,
        ovr: Math.round(avgStat),
        statsSnapshot: { ...s },
        stats1: typeof createStatObject === "function" ? createStatObject(isPReb) : {},
        stats2: c2Reb,
        titles: [],
        farmTitles: Array.isArray(seasonRes.titles) ? seasonRes.titles.map(t => ({ name: t })) : []
      });
    }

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
        const midTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(midTeamKey) : null) || teamsData[midTeamKey].name;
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
    if (ab2 >= 80 && (avg2 >= 0.275 || ops2 >= 0.740 || (c2.hr || 0) >= 8 || (c2.sb || 0) >= 20 || (g2 >= 65 && avg2 >= 0.265 && ops2 >= 0.720))) {
      isRetentionLine = true;
    }
    if (ab2 < 40 || (avg2 < 0.215 && ops2 < 0.590)) {
      isPoorPerf = true;
      reasons.push(ab2 < 40 ? "2軍公式戦での出場・打席機会が乏しかったこと" : `打率${r2.avg}・OPS${r2.ops}と打撃成績が低迷したこと`);
      if (ab2 < 20 || g2 < 20 || ops2 < 0.500) isSevereSlump = true;
    }
  }

  if (isProNpbExp) {
    // 元NPB実績組：2軍主力級（isRetentionLine）の成績を残していれば、35歳以下・在籍2年目までは確実残留。
    // 36〜38歳や在籍3年目でも好成績なら即強制クビにせず下の年齢・在籍年数判定へ流す（高山俊・陽岱鋼型）。
    if (isRetentionLine) {
      if (agePlayed <= 35 && farmExpYearNo <= 2) {
        return { isReleased: false, isRetentionLine: true, cutProb: 0, reason: "" };
      }
      if (agePlayed >= 39 || farmExpYearNo >= 4) {
        return {
          isReleased: true,
          isRetentionLine: false,
          cutProb: 1.0,
          reason: `${agePlayed}歳・在籍${farmExpYearNo}年目を迎え、NPB2軍参入球団の世代交代・契約満了による退団判断`
        };
      }
    } else if ((agePlayed >= 32 && (isPoorPerf || farmExpYearNo >= 2)) || (agePlayed >= 35 && farmExpYearNo >= 1)) {
      return {
        isReleased: true,
        isRetentionLine: false,
        cutProb: 1.0,
        reason: `${agePlayed}歳でNPB復帰へのアピール・主力水準に届かず、NPB2軍参入球団の契約満了・退団判断`
      };
    }
  } else {
    if (farmExpYearNo >= 2 && agePlayed >= 25) {
      return {
        isReleased: true,
        isRetentionLine: false,
        cutProb: 1.0,
        reason: `${agePlayed}歳でNPB2軍参入球団での在籍${farmExpYearNo}年目を迎え、NPB12球団入りには至らず構想外判断`
      };
    }
    if (agePlayed >= 28 && farmExpYearNo >= 1) {
      // 非NPB出身でも28〜31歳の1年目で2軍主力級（isRetentionLine）なら残留を認める
      if (!(farmExpYearNo === 1 && agePlayed <= 31 && isRetentionLine)) {
        return {
          isReleased: true,
          isRetentionLine: false,
          cutProb: 1.0,
          reason: `${agePlayed}歳で1年以内にNPB入りに至らず、NPB2軍参入球団の契約満了・退団判断`
        };
      }
    }
    if (agePlayed <= 22) {
      isRetentionLine = true;
    }
    if (isRetentionLine) {
      return { isReleased: false, isRetentionLine: true, cutProb: 0, reason: "" };
    }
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
    if (lmbRes && lmbRes.enteredJpIndie) {
      return { action: "ENTERED_JP_INDIE", fromLmb: true, log: lmbRes.log || "" };
    }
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
async function startReleaseAndTryoutFlow(reason = "SENRYOKUGAI", oldTeamName = "", evaluation = 0, flowOpts = {}) {
  const fromIkuseiAutoFa = Boolean(flowOpts && flowOpts.fromIkuseiAutoFreeAgent);
  const declinedSameTeamIkuseiOffer = Boolean(flowOpts && flowOpts.declinedSameTeamOffer);
  if (reason === "SENRYOKUGAI" && player.leagueMode !== "MLB" && (player.age || 0) >= 28 && (!player.senryokugaiAge || player.senryokugaiAge < 28)) {
    player.senryokugaiAge = player.age;
    player._titlesBeforeSenryokugai = player.totalTitles || 0;
  }
  const rankInfo = getPlayerRankInfo(player);
  const regularLv = getEstablishedFirstTeamRegularLevel(player);
  const teamDisp = oldTeamName || getTeamInfo(player.teamKey).name;
  const teamTenureYears = (player.history || []).filter(h => h && h.teamName === teamDisp).length;
  let preRolledFarmExpOffers = null;
  let npbReleaseRates = null;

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
    const npbRelEvalAsian = typeof evaluateLowerLeagueReleaseNpbOffer === "function"
      ? evaluateLowerLeagueReleaseNpbOffer(player, player.leagueMode, { isSlotOrAgeCut: true })
      : null;
    const canOfferNpbFromAsian = !npbRelEvalAsian || npbRelEvalAsian.eligible;
    if (hcFa === "JP") {
      addedLeaguesFa.add("NPB");
      if (hasNpbDraftOrPlayHistory(player)) {
        if (canOfferNpbFromAsian) {
          const wNpbFa = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "NPB") : null;
          asianBoardGroups.push({
            id: "NPB",
            offers: [{ label: `${wNpbFa ? wNpbFa.searchBtnLabel : "🇯🇵 母国・日本球界（NPB）への復帰オファーを探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
          });
        }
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
        if (canOfferNpbFromAsian) {
          asianBoardGroups.push({
            id: "NPB",
            offers: [{ label: `${wOrigFa ? wOrigFa.searchBtnLabel : "🇯🇵 元所属リーグ・NPBへの復帰オファーを探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
          });
        }
      } else if ((originLgFa === "KBO" || originLgFa === "CPBL") && calculateCrossLeagueOfferChance(player, originLgFa, relCtxAsian) > 0) {
        addedLeaguesFa.add(originLgFa);
        pushAsianBoardOption(originLgFa, false);
      }
    }

    // ③ 他国のプロリーグ（NPB → KBO → CPBL の順）
    if (!addedLeaguesFa.has("NPB") && hasNpbDraftOrPlayHistory(player)) {
      addedLeaguesFa.add("NPB");
      if (canOfferNpbFromAsian) {
        const wNpbOther = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "NPB") : null;
        asianBoardGroups.push({
          id: "NPB",
          offers: [{ label: `${wNpbOther ? wNpbOther.searchBtnLabel : "🇯🇵 NPBへの移籍を探す"}\n${getCrossLeagueOfferReasonText(player, "NPB", relCtxAsian)}`, value: "NPB_RET" }]
        });
      }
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

      const npbDeniedNote = (!canOfferNpbFromAsian && npbRelEvalAsian && npbRelEvalAsian.reason)
        ? `\n（※NPB査定：${npbRelEvalAsian.reason}）`
        : "";
      const pickedFa = await openUnifiedOfferBoard({
        title: `📋 【統合オファーボード】${player.leagueMode}外国人・自由契約後の進路`,
        text: `${teamDisp}を自由契約（退団）となりました。\n外国人枠選手は国内トライアウトの対象外となるため、届いているオファーや母国・再起ルートを一括比較して選択してください。${npbDeniedNote}`,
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

  // 功労者・引退勧告は「球界格SS/S（球界の顔・絶対的主力）」、または「Aランク＋現球団への明確な長期/主力貢献（6年以上在籍、または4年以上かつ現球団通算WAR 5.0以上）」、または「同一球団在籍12年以上の生え抜き功労者」に限定
  const curTeamWarSum = (player.history || [])
    .filter(h => h && h.teamName === teamDisp && (h.leagueMode || "NPB") === "NPB")
    .reduce((acc, h) => acc + (typeof h.war === "number" && !isNaN(h.war) ? h.war : 0), 0);
  const isLeagueLegend = rankInfo.tier === "SS" || rankInfo.tier === "S";
  const isTeamTierALegend = rankInfo.tier === "A"
    && (teamTenureYears >= 6 || (teamTenureYears >= 4 && curTeamWarSum >= 5.0));
  const isFranchiseVeteran = teamTenureYears >= 12;
  const isLegendNoticeEligible = reason === "SENRYOKUGAI" && player.leagueMode === "NPB" && !player.isIkusei
    && (isLeagueLegend || isTeamTierALegend || isFranchiseVeteran);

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
    if (player.hasFutureCoachPromise) {
      player.hasFutureCoachPromise = false;
      player._declinedCoachPromiseTeamKey = player.teamKey;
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
      const prevSalFa = Number(player.salary || 0);
      const cutPrevAnchor = prevSalFa >= 30000
        ? Math.round(prevSalFa * 0.35)
        : (prevSalFa >= 10000 ? Math.round(prevSalFa * 0.44) : Math.round(prevSalFa * 0.48));
      const cutEvalRaw = evaluation || (1500 + Math.max(0, avgStat - 45) * 450);
      const baseEval = isIkuseiReject
        ? Math.max(500, Math.min(1800, Math.round((player.salary || 700) * 0.78 + Math.max(0, avgStat - 48) * 90)))
        : (isRecommendReject
          ? Math.max(1200, Math.min(6000, Math.round((player.salary || 3000) * 0.28 + Math.max(0, avgStat - 42) * 180)))
          : Math.max(1800, Math.round(Math.max(cutEvalRaw, cutPrevAnchor * 0.85, cutEvalRaw * 0.50 + cutPrevAnchor * 0.50))));
      const minOfferSal = isIkuseiReject ? 500 : (isRecommendReject ? 1200 : Math.max(1500, Math.round((prevSalFa * 0.30) / 100) * 100));
      const pickupEvalFa = typeof getSenryokugaiPickupEvalReason === "function" ? getSenryokugaiPickupEvalReason(player) : null;
      const scoutReasonTxt = (pickupEvalFa && pickupEvalFa.text) || formatCompactScoutReason(getPlayerScoutReason(player));
      const pickupBadgesFa = (pickupEvalFa && pickupEvalFa.tag) ? [{ text: pickupEvalFa.tag, cls: "badge-positive" }] : undefined;
      let teamIdxFa = 0;

      if (gotFaReg && availableTeams[teamIdxFa]) {
        const pushRegFaOffer = (tk) => {
          const t = teamsData[tk];
          const unit = baseEval < 1000 ? 50 : 100;
          const faMult = (!isIkuseiReject && !isRecommendReject) ? (0.85 + Math.random() * 0.30) : (0.75 + Math.random() * 0.35);
          const offeredSal = Math.max(minOfferSal, Math.min(25000, Math.round((baseEval * faMult) / unit) * unit));
          offers.push({
            teamKey: tk,
            years: 1,
            salary: offeredSal,
            rivalRating: generateRivalRating(false),
            isIkuseiOffer: false,
            badges: pickupBadgesFa,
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
          badges: pickupBadgesFa,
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
        const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(chosen.teamKey) : null) || teamsData[chosen.teamKey].name;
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
        const pickupEvalPre = typeof getSenryokugaiPickupEvalReason === "function" ? getSenryokugaiPickupEvalReason(player) : null;
        const buildPreOfferItem = (teamKey, forceIkusei) => {
          const t = teamsData[teamKey];
          const rivalRating = generateRivalRating(false);
          if (forceIkusei) {
            const offeredSal = Math.max(300, Math.min(450, Math.round((310 + Math.max(0, avgPre - 40) * 8 + Math.random() * 60) / 10) * 10));
            return {
              teamKey, years: 1, salary: offeredSal, rivalRating, isIkuseiOffer: true,
              evalTag: pickupEvalPre ? pickupEvalPre.tag : "",
              evalText: pickupEvalPre ? pickupEvalPre.text : "",
              label: `${t.name}（育成・単年 年俸${formatMoney(offeredSal)}円）`
            };
          }
          const rawSal = (500 + Math.min(1200, Math.round((player.salary || 800) * 0.25)) + Math.max(0, avgPre - 44) * 55 + (hasCareerPre ? 300 : 0)) * (0.85 + Math.random() * 0.30);
          const unit = rawSal < 1000 ? 50 : 100;
          const prevSalCapPre = (!player.isIkusei && (player.salary || 0) > 0)
            ? Math.max(500, Math.round(((player.salary || 500) * 0.85) / unit) * unit)
            : 2800;
          const offeredSal = Math.max(500, Math.min(2800, prevSalCapPre, Math.round(rawSal / unit) * unit));
          return {
            teamKey, years: 1, salary: offeredSal, rivalRating, isIkuseiOffer: false,
            evalTag: pickupEvalPre ? pickupEvalPre.tag : "",
            evalText: pickupEvalPre ? pickupEvalPre.text : "",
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

      const preChoices = preOffers.map(o => ({
        label: o.label,
        ...(o.evalText ? { note: o.evalText } : {}),
        ...(o.evalTag ? { badges: [{ text: o.evalTag, cls: "badge-positive" }] } : {}),
        value: o
      }));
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
        const newTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(chosenPre.teamKey) : null) || teamsData[chosenPre.teamKey].name;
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
      const testTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(testTeamKey) : null) || teamsData[testTeamKey].name;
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
          const campEvalReason = typeof getSenryokugaiPickupEvalReason === "function" ? getSenryokugaiPickupEvalReason(player) : null;
          const campEvalLine = campEvalReason && campEvalReason.text ? `\n・評価理由：${campEvalReason.text}` : "";
          const acceptCampContract = await showConfirmModal(
            "🎉 秋季キャンプ個別入団テスト合格",
            `${testTeamName}の秋季キャンプ（紅白戦・実戦テスト）で首脳陣の目に留まり、テスト合格となりました。\n\n選手会主催 合同トライアウト／球団個別テストを待たずに獲得オファーが提示されています。\n・契約球団：${testTeamName}（${campContractLabel} / 単年 年俸${formatMoney(campOfferedSal)}円）${campEvalLine}`,
            `✍️ ${testTeamName}へ入団する`,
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

      const hasNpbHistPre = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player);
      const isJpStudyPre = player.studyAbroadLocalLeague === "NPB";
      const lowerNpbPreEval = typeof evaluateLowerLeagueReleaseNpbOffer === "function"
        ? evaluateLowerLeagueReleaseNpbOffer(player, lgPre, { isSlotOrAgeCut: agePreA >= 28 })
        : null;
      const npbPoolPre = Object.keys(teamsData).filter(k => typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, k));
      if (lowerNpbPreEval && lowerNpbPreEval.eligible && npbPoolPre.length > 0) {
        const hitRegPre = Math.random() < lowerNpbPreEval.regOfferProb;
        const hitIkPre = !hitRegPre && Math.random() < lowerNpbPreEval.ikOfferProb;
        if (hitRegPre || hitIkPre) {
          const pickNpbPre = npbPoolPre[Math.floor(Math.random() * npbPoolPre.length)];
          const npbObjPre = teamsData[pickNpbPre];
          const npbDispPre = typeof formatOfferTeamName === "function" ? formatOfferTeamName(pickNpbPre, "NPB", npbObjPre.name) : npbObjPre.name;
          const isNpbIkPre = hitIkPre && !isNpbIkuseiForbiddenByMlbPedigree(player);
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
            label: `🇯🇵 【NPB${hasNpbHistPre ? "復帰" : (isNpbIkPre ? "育成テスト" : "助っ人")}打診】 ${npbDispPre}（${isNpbIkPre ? "育成・単年" : "支配下・単年"} 年俸${formatMoney(npbSalPre)}円）\n💬「${scoutTxtPreA}」`
          });
        }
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
  if (reason === "SENRYOKUGAI" && player.leagueMode !== "MLB" && (player.age || 0) >= 28 && (!player.senryokugaiAge || player.senryokugaiAge < 28)) {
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
  } else if (isAsianMode && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, player.leagueMode)) {
    // 外国人選手として下位リーグ戦力外の場合は NPBトライアウト合格枠を使わず、厳格査定に委ねる
    tryoutPassed = false;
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
      const prevSalCapTry = (player.salary || 0) > 0
        ? Math.max(500, Math.round(((player.salary || 500) * 0.75) / unit) * unit)
        : 2500;
      offeredSalary = Math.max(500, Math.min(2500, prevSalCapTry, Math.round(rawSal / unit) * unit));
    }

    const contractKindLabel = isIkuseiContract ? "育成選手契約" : "支配下選手契約";
    const tryEvalReason = typeof getSenryokugaiPickupEvalReason === "function" ? getSenryokugaiPickupEvalReason(player) : null;
    const tryEvalLine = tryEvalReason && tryEvalReason.text ? `\n（評価理由：${tryEvalReason.text}）` : "";
    const acceptTryoutOffer = await showConfirmModal(
      "🎉 選手会主催 合同トライアウト／球団個別テスト合格・獲得オファー",
      `選手会主催 合同トライアウト／球団個別テストでのアピールが実り、【${newTeamDisp}】から獲得オファーが届きました。\n（${contractKindLabel} / 年俸 ${formatMoney(offeredSalary)}円）${tryEvalLine}\n\nこのオファーを受諾して入団しますか？`,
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
      // 自由契約・アジア帰国ルート時のみ追加育成オファーを抽選（KBO/CPBL戦力外時は厳格判定を使用）
      const lowerNpbTryIkEval = (isAsianMode && typeof evaluateLowerLeagueReleaseNpbOffer === "function")
        ? evaluateLowerLeagueReleaseNpbOffer(player, player.leagueMode, { isSlotOrAgeCut: curAgeT >= 28 })
        : null;
      const vetIkProb = lowerNpbTryIkEval ? lowerNpbTryIkEval.ikOfferProb : 0;
      if (isAsianMode && hcTry === "JP" && vetIkProb > 0 && !isNpbIkuseiForbiddenByMlbPedigree(player) && Math.random() < vetIkProb) {
        const ikPool = Object.keys(teamsData).filter(t => t !== player.teamKey && (typeof isReleasedByTeam !== "function" || !isReleasedByTeam(player, t)));
        const ikTeamKey = ikPool[Math.floor(Math.random() * ikPool.length)];
        if (ikTeamKey) {
          const ikTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(ikTeamKey) : null) || teamsData[ikTeamKey]?.name || "他球団";
          offerOnlyChoices.push({
            label: `${ikTeamName}（育成・単年 年俸350万円）\n💬「${scoutTxtT}」`,
            value: `NPB_IKUSEI_VET:${ikTeamKey}`
          });
        }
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
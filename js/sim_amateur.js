async function startHighSchool(options = {}) {
  if (isProcessing) return;
  const wantDailyGenius = Boolean(options && options.forceGenius);
  if (wantDailyGenius && typeof isDailyGeniusAvailable === "function" && !isDailyGeniusAvailable()) {
    if (typeof renderDailyGeniusButton === "function") renderDailyGeniusButton();
    return;
  }
  isProcessing = true;
  try {
    const existingSave = loadGameState();
    if (existingSave) {
      const ok = await showConfirmModal(
        "⚠️ セーブデータの確認",
        `前回のプレイデータ（${existingSave.player.name || "不明"}）が保存されています。\n新しく始めると前回のデータは上書きされます。よろしいですか？`,
        "新しく始める",
        "キャンセル"
      );
      if (!ok) return;
    }

    if (typeof saveCurrentStartSettings === "function") {
      saveCurrentStartSettings();
    }

    const rawNat = document.getElementById("inputNationality")?.value || "JPN";
    const allowLatamStart = typeof isLatamCareerRoutesEnabled === "function" && isLatamCareerRoutesEnabled();
    const allowedNats = allowLatamStart
      ? ["JPN", "USA", "KOR", "TWN", "DOM", "DO", "VEN", "VE", "CUB", "CU"]
      : ["JPN", "USA", "KOR", "TWN"];
    const nationality = allowedNats.includes(rawNat) ? rawNat : "JPN";
    const rawNameInput = document.getElementById("inputName").value.trim();
    const nameInput = rawNameInput || generateRandomPlayerName(nationality);
    const posKey = document.getElementById("inputPosition").value;
    const pData = posData[posKey];
    const isPitcher = Boolean(pData && pData.isPitcher);
    const typeKey = document.getElementById("inputType").value;
    const tData = isPitcher ? (pitcherTypeData[typeKey] || pitcherTypeData.powerPitcher) : (typeData[typeKey] || typeData.contact);
    const weaknessKey = document.getElementById("inputWeakness")?.value || "none";
    const wData = (typeof weaknessData !== "undefined" && weaknessData[weaknessKey] && (weaknessData[weaknessKey].isPitcher === null || weaknessData[weaknessKey].isPitcher === isPitcher))
      ? weaknessData[weaknessKey]
      : null;
    const wInitMod = wData ? (wData.initMod || {}) : {};
    const wGrowthMult = wData ? (wData.growthMult || {}) : {};

    const potentials = {};
    const initStats = {};
    const statsKeys = getStatKeys(isPitcher);

    let isGenius = Math.random() < 0.04;
    if (typeof window !== "undefined" && window._secretForceGeniusStart) {
      isGenius = true;
      window._secretForceGeniusStart = false;
    } else if (wantDailyGenius && (typeof isDailyGeniusAvailable !== "function" || isDailyGeniusAvailable())) {
      isGenius = true;
      if (typeof markDailyGeniusUsed === "function") markDailyGeniusUsed();
    }
    // 選手ごとの素質バイアス（上下に広く分布させ、伸び悩む控え級〜球界を代表する怪物級まで幅を出す）
    const playerTalentShift = Math.round(((Math.random() + Math.random()) / 2 - 0.5) * 40);

    // 入学時の初期能力ティア（S:2% / A:8% / B:25% / C:38% / D:27%｜プロ志望・強豪層準拠）
    const initTierRoll = Math.random() * 100;
    const initTierObj = initTierRoll < 2
      ? { tier: "S", delta: 8, potBonus: 6, scoutBonus: 8, label: "全国区のスーパー1年生", jhBg: "硬式全国4強・U-15代表級", comment: "1年生離れした別格の完成度。入学初日から上級生を脅かす逸材と早くも話題だ。" }
      : (initTierRoll < 10
        ? { tier: "A", delta: 4, potBonus: 3, scoutBonus: 4, label: "即戦力1年生", jhBg: "硬式全国出場・県選抜", comment: "中学時代から名が知られた実力者。1年春からベンチ入り争いに加わる水準だ。" }
        : (initTierRoll < 35
          ? { tier: "B", delta: 0, potBonus: 0, scoutBonus: 0, label: "標準スタート", jhBg: "硬式主力・軟式県上位", comment: "高校野球の標準的なスタートライン。日々の練習次第でどこまででも伸ばせる。" }
          : (initTierRoll < 73
            ? { tier: "C", delta: -4, potBonus: 0, scoutBonus: -4, label: "叩き上げスタート", jhBg: "地元軟式・地区上位", comment: "中学軟式からの挑戦で今はまだ粗削りだが、体づくりと基礎練習から伸びる余地は大きい。" }
            : { tier: "D", delta: -8, potBonus: 0, scoutBonus: -8, label: "地元軟式・未完スタート", jhBg: "地元軟式・地区出場", comment: "全国的には無名で硬式への適応もこれからだが、高校3年間で大きく化ける可能性を秘めている。" })));

    const baseInitMap = (typeof getPosAdjustedInitStats === "function")
      ? getPosAdjustedInitStats(posKey, typeKey, weaknessKey)
      : tData.init;

    const physicalWeakKeys = new Set(["speed", "power", "velocity", "stamina", "recovery", "defense"]);
    statsKeys.forEach(key => {
      const wModVal = wInitMod[key] || 0;
      const wJitter = wModVal !== 0 ? (Math.floor(Math.random() * 5) - 2) : 0;
      let base = (baseInitMap[key] ?? tData.init[key]) + initTierObj.delta + wJitter + Math.floor(Math.random() * 9) - 4;
      if (isGenius) {
        base += wModVal <= -8 ? 3 : (wModVal < 0 ? 5 : 10);
      }
      initStats[key] = Math.max(1, Math.min(82, base));

      // 基本潜在は25〜90の山型＋素質補正（15%で一芸・大器跳ね / 10%で伸び悩み天井）
      const bell = Math.floor(((Math.random() + Math.random()) / 2) * 66) + 25;
      let pot = bell + playerTalentShift + (initTierObj.potBonus || 0);
      const spikeRoll = Math.random();
      if (spikeRoll < 0.15) pot += Math.floor(Math.random() * 14) + 7;
      else if (spikeRoll > 0.90) pot -= Math.floor(Math.random() * 8) + 5;
      // 得意分野（guarantee指定項目）のタイプ別最低潜在保証（初期値+6または52を保証しつつ下限も許容）
      if (tData.guarantee && tData.guarantee.includes(key)) {
        const dynGuaranteeMin = Math.max(50, Math.min(tData.guaranteeMin || 62, initStats[key] + 10));
        pot = Math.max(dynGuaranteeMin, pot);
      }
      const isPhysWeak = physicalWeakKeys.has(key);
      if (isGenius) {
        if (wModVal <= -8) pot += isPhysWeak ? 2 : 11;
        else if (wModVal < 0) pot += isPhysWeak ? 5 : 12;
        else pot = Math.max(pot + 16, 82);
      }
      if (wModVal < 0) {
        const negScale = isPhysWeak
          ? (wModVal <= -8 ? 1.5 : 1.2)
          : (wModVal <= -8 ? 1.1 : 1.0);
        pot += Math.round(wModVal * negScale);
      } else if (wModVal > 0) {
        pot += Math.round(wModVal * 0.8);
      }
      pot = Math.max(pot, initStats[key] + 8);
      const minPotFloor = wModVal < 0
        ? (isPhysWeak ? 20 : (isGenius ? 35 : 26))
        : 25;
      let maxPotCap = 100;
      if (wModVal <= -8) {
        maxPotCap = isPhysWeak ? (isGenius ? 56 : 48) : (isGenius ? 72 : 62);
      } else if (wModVal < 0) {
        maxPotCap = isPhysWeak ? (isGenius ? 62 : 54) : (isGenius ? 76 : 66);
      }
      potentials[key] = Math.min(100, Math.max(initStats[key], minPotFloor, Math.min(maxPotCap, pot)));
      // 野手の走力・肩力は先天性が高く、アピールポイント・弱点に応じて初期到達率を振り分ける
      if (!isPitcher && (key === "speed" || key === "arm")) {
        if (wModVal < 0) {
          // 弱点（鈍足・守備難の肩など）は引き上げない
        } else {
          const isAppealTool = Boolean((tData.guarantee && tData.guarantee.includes(key)) || wModVal >= 5);
          const toolRatio = isAppealTool
            ? (key === "speed" ? (0.70 + Math.random() * 0.08) : (0.64 + Math.random() * 0.08))
            : (key === "speed" ? (0.56 + Math.random() * 0.08) : (0.52 + Math.random() * 0.08));
          const toolInitTarget = Math.min(82, Math.max(1, Math.min(potentials[key] - 6, Math.round(potentials[key] * toolRatio))));
          if (toolInitTarget > initStats[key]) {
            initStats[key] = toolInitTarget;
          }
        }
      }
    });

    const curveShift = (initTierObj.tier === "S" || initTierObj.tier === "A")
      ? -6
      : ((initTierObj.tier === "C" || initTierObj.tier === "D") ? 6 : 0);
    const rndCurve = Math.max(0, Math.min(99.9, Math.random() * 100 + curveShift));
    let gCurve = "normal";
    if (rndCurve < 10) gCurve = "super_early";       // 10%
    else if (rndCurve < 32) gCurve = "early";        // 22%
    else if (rndCurve < 68) gCurve = "normal";       // 36%
    else if (rndCurve < 82) gCurve = "steady";       // 14%
    else if (rndCurve < 94) gCurve = "late";         // 12%
    else gCurve = "super_late";                      //  6%（一握りの鉄人枠）

    const rndRes = Math.random() * 100;
    let resRank = "C";
    if (rndRes < 12) resRank = "A";
    else if (rndRes < 35) resRank = "B";
    else if (rndRes < 73) resRank = "C";
    else if (rndRes < 91) resRank = "D";
    else resRank = "E";

    const speedRoll = Math.random();
    const growthSpeedMult = speedRoll < 0.15
      ? Number((1.18 + Math.random() * 0.10).toFixed(2))
      : (speedRoll < 0.45
        ? Number((1.05 + Math.random() * 0.09).toFixed(2))
        : (speedRoll < 0.80
          ? Number((0.95 + Math.random() * 0.09).toFixed(2))
          : Number((0.84 + Math.random() * 0.09).toFixed(2))));

    const randomizedGrowthRates = {};
    let bestGrowthKey = null;
    let bestGrowthScore = -1;
    Object.keys(tData.growth).forEach(k => {
      const itemMult = 0.80 + Math.random() * 0.48;
      const wG = wGrowthMult[k] || 1.0;
      const weightedRate = Number((tData.growth[k] * itemMult * wG).toFixed(2));
      randomizedGrowthRates[k] = weightedRate;
      if (weightedRate > bestGrowthScore) {
        bestGrowthScore = weightedRate;
        bestGrowthKey = k;
      }
    });

    const rawThrows = document.getElementById("inputThrows")?.value || "R";
    const throwsHand = rawThrows === "L" ? "L" : "R";
    const rawBats = document.getElementById("inputBats")?.value || "R";
    const batsHand = (rawBats === "L" || rawBats === "S") ? rawBats : "R";
    const rawPitchForm = document.getElementById("inputPitchForm")?.value || "THREE_QUARTER";
    const pitchFormVal = ["OVER", "THREE_QUARTER", "SIDE", "UNDER"].includes(rawPitchForm) ? rawPitchForm : "THREE_QUARTER";

    // 左投で内野/捕手になっていた場合は1BまたはOFに安全補正
    let safePosKey = posKey;
    if (throwsHand === "L" && ["C", "2B", "3B", "SS"].includes(safePosKey)) {
      safePosKey = "1B";
    }
    const safePData = posData[safePosKey] || pData;

    if (isPitcher && typeof potentials.velocity === "number") {
      const formVelCap = pitchFormVal === "OVER" ? 100 : (pitchFormVal === "SIDE" ? 93 : (pitchFormVal === "UNDER" ? 85 : 98));
      potentials.velocity = Math.min(formVelCap, potentials.velocity);
      if (pitchFormVal === "UNDER") initStats.velocity = Math.min(72, Math.max(1, initStats.velocity - 4));
      else if (pitchFormVal === "SIDE") initStats.velocity = Math.min(80, Math.max(1, initStats.velocity - 2));
    }

    const isJapanStart = nationality === "JPN";
    const rawEraId = isJapanStart ? (document.getElementById("inputEraId")?.value || "MODERN_2026") : "MODERN_2026";
    const eraId = (isJapanStart && typeof ERA_PRESETS !== "undefined" && ERA_PRESETS[rawEraId]) ? rawEraId : "MODERN_2026";
    player = {
      eraId: eraId,
      name: nameInput,
      nationality: nationality,
      homeCountry: normalizeHomeCountry({ nationality }),
      isPitcher: isPitcher,
      pitcherRole: isPitcher ? (safePData.role || "SP") : null,
      posKey: safePosKey,
      posName: safePData.name,
      posUzrAdj: safePData.uzrAdj,
      typeKey: typeKey,
      type: tData.name,
      weaknessKey: weaknessKey,
      weaknessName: wData ? wData.name : "標準（弱点なし）",
      subPositions: [],
      growthRates: randomizedGrowthRates,
      growthSpeedMult: growthSpeedMult,
      potentials: potentials,
      growthCurve: gCurve,
      stats: initStats,
      initAbilityTier: initTierObj.tier,
      initAbilityTierLabel: initTierObj.label,
      jhBackground: initTierObj.jhBg,
      isGenius: isGenius,
      throws: throwsHand,
      bats: batsHand,
      batHand: batsHand,
      platoonProfile: !isPitcher
        ? (typeof generateBatterPlatoonProfile === "function"
          ? generateBatterPlatoonProfile(batsHand)
          : { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 })
        : null,
      pitchForm: pitchFormVal,
      formSwitchAdaptYears: 0,
      injuryResilience: resRank,
      signaturePitch: null,
      challengeMode: Boolean(document.getElementById("inputChallengeMode")?.checked),
      challengeTargetId: document.getElementById("inputChallengeTarget")?.value || null,
      challengesUnlocked: [],
      agentPolicy: document.getElementById("inputAgentPolicy")?.value || "BALANCED",
      hadNonMoneyAgent: (document.getElementById("inputAgentPolicy")?.value || "BALANCED") !== "MONEY",
      cuGovDispatch: false,
      cuDefected: false,
      hasNagataRuleOrigin: false,
      hiddenPotential: "NONE",
      stealReason: "",
      _underdogAwakeningDone: false,
      _hiddenPotentialRevealed: false,
      seasonHighlights: [],
      createdVersion: typeof APP_VERSION !== "undefined" ? APP_VERSION : null,
      ...(typeof createEmptyTwoWayState === "function" ? createEmptyTwoWayState() : {})
    };
    if (isPitcher) player.signaturePitch = getSignaturePitch(player);
    if (!player.declineProfile && typeof generateDeclineProfile === "function") {
      player.declineProfile = generateDeclineProfile(Boolean(player.isPitcher));
    }
    if (typeof normalizeTwoWayAndConvertFields === "function") {
      normalizeTwoWayAndConvertFields(player);
    }

    const wantTwoWayStart = isPitcher && Boolean(document.getElementById("inputTwoWay")?.checked);
    if (wantTwoWayStart) {
      player.pitcherRole = "SP";
      if ((player.posKey === "RP" || player.posKey === "CP") && typeof posData !== "undefined" && posData.SP) {
        player.posKey = "SP";
        player.posName = posData.SP.name;
        player.posUzrAdj = posData.SP.uzrAdj;
      }
      const clampTw = (v, min, max) => Math.max(min, Math.min(max, v));
      const randTwInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
      const twTier = isGenius ? "S" : (Math.random() < 0.35 ? "S" : "A");
      const twCfg = twTier === "S"
        ? { baseMin: 46, baseMax: 62, potMin: 72, potMax: 90 }
        : { baseMin: 38, baseMax: 54, potMin: 62, potMax: 78 };
      const twTypes = ["slugger", "average", "speedster", "balanced"];
      const twSeed = twTypes[randTwInt(0, twTypes.length - 1)];
      const twBias = {
        slugger:   { contact: -2, power: 5,  eye: 1,  speed: -3 },
        average:   { contact: 5,  power: -2, eye: 4,  speed: 1  },
        speedster: { contact: 2,  power: -4, eye: 1,  speed: 6  },
        balanced:  { contact: 1,  power: 1,  eye: 1,  speed: 1  }
      }[twSeed];
      const twBase = {};
      const twPot = {};
      ["contact", "power", "eye", "speed"].forEach(k => {
        const bBias = twBias[k] || 0;
        const bv = clampTw(randTwInt(twCfg.baseMin, twCfg.baseMax) + Math.round(bBias * 0.6), twCfg.baseMin, twCfg.baseMax);
        const pv = clampTw(randTwInt(twCfg.potMin, twCfg.potMax) + bBias, twCfg.potMin, twCfg.potMax);
        twBase[k] = bv;
        twPot[k] = Math.max(bv + 4, pv);
      });
      const pitVelTw = (player.stats && typeof player.stats.velocity === "number") ? player.stats.velocity : 45;
      const pitPotVelTw = (player.potentials && typeof player.potentials.velocity === "number") ? Math.max(pitVelTw, player.potentials.velocity) : Math.max(pitVelTw, 60);
      twBase.arm = clampTw(Math.round(pitVelTw * 0.92 + 8), 45, 92);
      twPot.arm = Math.max(twBase.arm, clampTw(Math.max(twBase.arm + randTwInt(2, 8), Math.round(pitPotVelTw * 0.92 + 10)), 50, 98));
      const pitDefTw = (player.stats && typeof player.stats.defense === "number") ? player.stats.defense : 40;
      const pitPotDefTw = (player.potentials && typeof player.potentials.defense === "number") ? Math.max(pitDefTw, player.potentials.defense) : Math.max(pitDefTw, 52);
      twBase.defense = clampTw(Math.round(pitDefTw * 0.55 + randTwInt(twCfg.baseMin, twCfg.baseMax) * 0.45), 18, 78);
      twPot.defense = Math.max(twBase.defense, clampTw(Math.max(twBase.defense + randTwInt(6, 14), Math.round(pitPotDefTw * 0.55 + randTwInt(twCfg.potMin, twCfg.potMax) * 0.45)), 30, 92));
      let twBatTypeKey = "balanced";
      if (twPot.power >= twPot.contact + 3 && twPot.power >= twPot.speed + 2) twBatTypeKey = "slugger";
      else if (twPot.speed >= twPot.power + 4 && twPot.speed >= twPot.contact) twBatTypeKey = "speedster";
      else if ((twPot.contact + twPot.eye) / 2 >= twPot.power + 2) twBatTypeKey = "average";
      let twPrefPos = "OF";
      if (twPot.speed >= 62 || twPot.speed >= twPot.power + 4) twPrefPos = "OF";
      else if (throwsHand !== "L" && twPot.arm >= 72 && twPot.defense >= 48 && Math.random() < 0.55) twPrefPos = "3B";
      else if (twPot.power >= twPot.speed + 5 && twPot.speed < 56) twPrefPos = Math.random() < 0.65 ? "1B" : "OF";
      else if (throwsHand !== "L" && twPot.arm >= 68 && Math.random() < 0.35) twPrefPos = "3B";
      player.hiddenBatterProfile = {
        tier: twTier,
        revealed: true,
        preferredPosKey: twPrefPos,
        batTypeKey: twBatTypeKey,
        baseStats: twBase,
        potentials: twPot
      };
      if (typeof activateMidCareerTwoWay === "function") {
        activateMidCareerTwoWay(player, { origin: "CREATION" });
      }
      if (typeof player.calendarYear === "number" && Number.isFinite(player.calendarYear)) {
        player.twoWayStartYear = player.calendarYear;
      }
    }

    const hcStartInit = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    if (allowLatamStart && (hcStartInit === "DO" || hcStartInit === "VE")) {
      await startLatamDoVeCareer(hcStartInit);
      return;
    }
    if (allowLatamStart && hcStartInit === "CU") {
      await startCubaCareer();
      return;
    }

    if (nationality === "USA") {
      const usHsTier = await triggerEvent({
        title: "🇺🇸 米国高校（High School）の選択（3年間）",
        text: "アメリカの高校野球からMLBドラフトを目指す舞台を選択してください。",
        choices: [
          { label: "🏆 名門プリップ校（注目1.15倍・最新設備で成長+1 / 競争激）", value: "MEIMON" },
          { label: "⚾ 州立強豪校（注目1.00倍・安定した勝ち上がり＆評価推移）", value: "CHUKEN" },
          { label: "🌱 地方公立校（即主力・高3ショーケース★4以上で特大逆転）", value: "MUMEI" }
        ]
      });
      const usProfile = usHsTier === "MEIMON"
        ? { tier: "MEIMON", label: "名門プリップ校", mult: 1.15, powerAdj: 6 }
        : (usHsTier === "MUMEI"
          ? { tier: "MUMEI", label: "地方公立校", mult: 1.00, powerAdj: -16 }
          : { tier: "CHUKEN", label: "州立強豪校", mult: 1.00, powerAdj: 0 });
      const initScoutBase = isGenius ? 18 + Math.floor(Math.random() * 14) : 4 + Math.floor(Math.random() * 12);
      const initScoutPoint = Math.max(2, Math.round((initScoutBase + (initTierObj.scoutBonus || 0)) * usProfile.mult));
      amateur = {
        stage: "US_HS",
        year: 1,
        seasonStep: "SPRING_PRACTICE",
        scoutPoint: initScoutPoint,
        hsTier: usProfile.tier,
        hsTeamLabel: usProfile.label,
        hsMult: usProfile.mult,
        hsPowerAdj: usProfile.powerAdj,
        trainingPolicy: "BASE",
        usShowcaseStars: isGenius ? 4 : 2,
        usWoodBatBonus: 0,
        usCommitTier: null,
        hsHits: 0,
        hsHR: 0,
        hsKoshienAppearances: 0,
        hsTitles: [],
        collegeTitles: [],
        corpTitles: [],
        indTitles: [],
        seasonRecords: [],
        backgroundHistory: "米国高卒"
      };
      document.getElementById("createScreen").style.display = "none";
      document.getElementById("gameScreen").style.display = "none";
      document.getElementById("amateurScreen").style.display = "block";
      document.getElementById("resetBtn").style.display = "block";
      document.getElementById("amatLogBox").innerHTML = "";
      const jpMapInitUs = getStatNamesJP(isPitcher);
      const weaknessTagUs = (wData && weaknessKey !== "none") ? ` / 弱点・クセ: ${wData.name}` : "";
      const bestStatHintUs = (bestGrowthKey && jpMapInitUs[bestGrowthKey]) ? `・特に「${jpMapInitUs[bestGrowthKey]}」の素質に注目` : "";
      logAmateur(`🇺🇸 【${usProfile.label}】に入学！アメリカ高校野球の舞台が幕を開けました。（素質: ${player.type}${weaknessTagUs} / 中学実績: ${initTierObj.jhBg} / 初期評価: ${initScoutPoint}pt）<br><span style="color:#475569; font-size:12px;">📝 スカウト評：「${initTierObj.comment}${bestStatHintUs}」</span>`);
      renderAmateurUI();
      saveGameState("amateur");
      if (typeof showAlertModal === "function") {
        await showAlertModal(
          `🇺🇸 【米国高校入学・スカウト初見レポート】`,
          `${usProfile.label} への入学が決まりました！

` +
          `・タイプ：${player.type}${weaknessTagUs}
` +
          `・中学時代の実績：${initTierObj.jhBg}\n` +
          `・初期スカウト評価：${initScoutPoint}pt

` +
          `📝 スカウト評：
「${initTierObj.comment}${bestStatHintUs}」`,
          "高校野球をスタート！"
        );
      }
      return;
    }

    let hsCountry = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const hsConfigByCountry = {
      KR: {
        title: "🇰🇷 進学高校の選択（韓国・3年間）",
        text: "韓国の高校野球は全校1年生から木製バット＆105球制限・週末リーグ制です。進学先（または日本への野球留学）を選択してください。",
        choices: [
          { label: "🏆 ソウル・全国超名門校（注目度 1.20倍 / 激しいレギュラー争い）", value: "MEIMON" },
          { label: "⚾ 地方伝統強豪校（注目度 1.00倍 / バランス型）", value: "CHUKEN" },
          { label: "🌱 新興・クラブ型高校（即スタメン / 全国8強で注目度1.20倍）", value: "MUMEI" },
          ...(Math.random() < 0.15 ? [{ label: "✈️ 【低確率オファー】日本の高校へ野球留学する（甲子園＆NPBドラフト特例ローカル枠）", value: "STUDY_JP" }] : [])
        ],
        profiles: {
          MEIMON: { tier: "MEIMON", label: "ソウル・全国超名門校", mult: 1.20, powerAdj: 7 },
          CHUKEN: { tier: "CHUKEN", label: "地方伝統強豪校", mult: 1.00, powerAdj: 0 },
          MUMEI:  { tier: "MUMEI",  label: "新興・クラブ型高校", mult: 0.85, powerAdj: -16 }
        },
        rules: { woodBat: true, pitchLimit105: true, aluminumDiv: false }
      },
      TW: {
        title: "🇹🇼 進学高校の選択（台湾青棒・3年間）",
        text: "台湾の高校野球は実力別の木棒組（木製）・鋁棒組（金属）に分かれます。進学先（または日本への野球留学）を選択してください。",
        choices: [
          { label: "🏆 木棒組・超名門二大巨頭（注目度 1.25倍 / 木製バット・MLB視察）", value: "MEIMON" },
          { label: "⚾ 木棒組・中堅伝統校（注目度 1.00倍 / 木製バット）", value: "CHUKEN" },
          { label: "⚙️ 鋁棒組・一般校（金属バット / 注目度0.65倍・黒豹旗下剋上で1.15倍）", value: "MUMEI" },
          { label: "✈️ 日本の高校へ野球留学する（甲子園＆NPBドラフト特例ローカル枠）", value: "STUDY_JP" }
        ],
        profiles: {
          MEIMON: { tier: "MEIMON", label: "木棒組・超名門", mult: 1.25, powerAdj: 8 },
          CHUKEN: { tier: "CHUKEN", label: "木棒組・中堅校", mult: 1.00, powerAdj: 0 },
          MUMEI:  { tier: "MUMEI",  label: "鋁棒組・一般校", mult: 0.65, powerAdj: -20 }
        },
        rulesByTier: (t) => ({ woodBat: t !== "MUMEI", pitchLimit105: false, aluminumDiv: t === "MUMEI" })
      },
      JP: {
        title: "🏫 進学高校の選択（3年間）",
        text: "進学する高校のレベルを選択してください。",
        choices: [
          { label: "🏆 超名門私学（注目度 1.15倍）", value: "MEIMON" },
          { label: "⚾ 県内強豪・中堅校（注目度 1.00倍）", value: "CHUKEN" },
          { label: "🌱 公立進学校・無名校（通常 1.00倍 / 甲子園で1.25倍）", value: "MUMEI" },
          ...(Math.random() < 0.15 ? [{ label: "✈️ 【低確率オファー】台湾の高校（木棒組）へ野球留学する（永田ルール狙い）", value: "STUDY_TW" }] : [])
        ],
        profiles: {
          MEIMON: { tier: "MEIMON", label: "超名門私学", mult: 1.15, powerAdj: 6 },
          CHUKEN: { tier: "CHUKEN", label: "県内強豪・中堅校", mult: 1.00, powerAdj: 0 },
          MUMEI:  { tier: "MUMEI",  label: "公立進学校・無名校", mult: 1.00, powerAdj: -20 }
        },
        rules: { woodBat: false, pitchLimit105: false, aluminumDiv: false }
      }
    };
    let hsCfg = hsConfigByCountry[hsCountry] || hsConfigByCountry.JP;
    let hsTier = await triggerEvent({
      title: hsCfg.title,
      text: hsCfg.text,
      choices: hsCfg.choices
    });
    let isHsStudyAbroad = false;
    if (hsTier === "STUDY_JP") {
      isHsStudyAbroad = true;
      hsCountry = "JP";
      player.studyAbroadLocalLeague = "NPB";
      hsCfg = hsConfigByCountry.JP;
      hsTier = await triggerEvent({
        title: "✈️ 日本高校留学：進学先の選択（3年間）",
        text: "特待留学生として日本の高校に入学します。高校3年間在学することでNPBドラフト特例（日本人選手枠扱い）が適用されます！",
        choices: hsCfg.choices.slice(0, 3)
      });
    } else if (hsTier === "STUDY_TW") {
      isHsStudyAbroad = true;
      hsCountry = "TW";
      hsCfg = hsConfigByCountry.TW;
      hsTier = await triggerEvent({
        title: "✈️ 台湾高校留学：進学先の選択（3年間）",
        text: "台湾の高校野球（青棒）に留学します。「台湾高校3年」または「台湾大学4年」または「台湾社会人3年」の在籍で『永田條款（永田ルール）』が適用され、CPBLローカル枠が得られます！",
        choices: hsCfg.choices.slice(0, 3)
      });
    }
    const hsProfile = hsCfg.profiles[hsTier] || hsCfg.profiles.CHUKEN;
    const hsRules = typeof hsCfg.rulesByTier === "function" ? hsCfg.rulesByTier(hsTier) : hsCfg.rules;

    const initScoutBase = isGenius
      ? 18 + Math.floor(Math.random() * 14)
      : 4 + Math.floor(Math.random() * 12);
    const initScoutPoint = Math.max(2, Math.round((initScoutBase + (initTierObj.scoutBonus || 0)) * hsProfile.mult));

    amateur = {
      stage: "HS", 
      hsCountry: hsCountry,
      hsRules: hsRules,
      year: 1,
      seasonStep: "SPRING_PRACTICE", 
      scoutPoint: initScoutPoint,
      hsTier: hsProfile.tier,
      hsTeamLabel: hsProfile.label,
      hsMult: hsProfile.mult,
      hsPowerAdj: hsProfile.powerAdj,
      trainingPolicy: "BASE",
      npbFarmProven: false,
      phoenixProven: false,
      declinedIkuseiPenalty: 0,
      hsHits: 0,
      hsHR: 0,
      hsKoshienAppearances: 0,
      hsTitles: [],
      collegeTitles: [],
      corpTitles: [],
      indTitles: [],
      seasonRecords: [],
      backgroundHistory: "高卒"
    };

    document.getElementById("createScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "none";
    document.getElementById("amateurScreen").style.display = "block";
    document.getElementById("resetBtn").style.display = "block";

    document.getElementById("amatLogBox").innerHTML = "";

    const jpMapInit = getStatNamesJP(isPitcher);
    const speedHint = growthSpeedMult >= 1.17
      ? "指導への吸収が非常に早く、一気に化ける気配がある"
      : (growthSpeedMult >= 1.05
        ? "練習の飲み込みが良く、順調な伸びが期待できる"
        : (growthSpeedMult <= 0.92
          ? "今は粗削りだが、じっくり時間をかけて育つタイプ"
          : "堅実な成長が見込めるバランス型"));
    const bestStatHint = (bestGrowthKey && jpMapInit[bestGrowthKey])
      ? `・特に「${jpMapInit[bestGrowthKey]}」の伸びしろに注目`
      : "";

    const weaknessTag = (wData && weaknessKey !== "none") ? ` / 弱点・クセ: ${wData.name}` : "";
    const hsRuleNote = hsCountry === "KR"
      ? "（全学年木製バット / 105球制限・週末リーグ制）"
      : (hsCountry === "TW" ? (hsRules.woodBat ? "（木棒組：木製バット制）" : "（鋁棒組：金属バット制）") : "");
    const hsEnterFlag = hsCountry === "KR" ? "🇰🇷" : (hsCountry === "TW" ? "🇹🇼" : "🌸");
    logAmateur(`${hsEnterFlag} 【${hsProfile.label}】に入学！高校野球の舞台に足を踏み入れました。${hsRuleNote}（素質: ${player.type}${weaknessTag} / 中学実績: ${initTierObj.jhBg} / 入学時スカウト評価: ${initScoutPoint}pt）<br><span style="color:#475569; font-size:12px;">📝 スカウト評：「${initTierObj.comment} ${speedHint}${bestStatHint}」</span>`);
    renderAmateurUI();
    saveGameState("amateur");
    if (typeof showAlertModal === "function") {
      await showAlertModal(
        `${hsEnterFlag} 【高校入学・スカウト初見レポート】`,
        `${hsProfile.label} への入学が決まりました！${hsRuleNote ? "\n" + hsRuleNote : ""}

` +
        `・タイプ：${player.type}${weaknessTag}
` +
        `・中学時代の実績：${initTierObj.jhBg}\n` +
        `・入学時スカウト評価：${initScoutPoint}pt

` +
        `📝 スカウト評：
「${initTierObj.comment} ${speedHint}${bestStatHint}」`,
        "高校野球をスタート！"
      );
    }
  } finally {
    isProcessing = false;
  }
}

async function maybeOfferAmateurTwoWaySpecialization(stageLabel, currentAge = null) {
  if (!player || typeof isTwoWayActive !== "function" || !isTwoWayActive(player)) return;
  if (!amateur || amateur._twoWayAmatSpecOffered) return;
  if (typeof triggerEvent !== "function") return;
  const pitKeys = ["velocity", "control", "stamina", "breaking", "recovery", "defense"];
  const batKeys = ["contact", "power", "eye", "speed", "arm", "defense"];
  const pitAvg = pitKeys.reduce((a, k) => a + (Number(player.stats?.[k]) || 40), 0) / pitKeys.length;
  const batAvg = batKeys.reduce((a, k) => a + (Number(player.batStats?.[k]) || 40), 0) / batKeys.length;
  const diff = pitAvg - batAvg;
  if (Math.abs(diff) < 4 && Math.random() >= 0.35) return;
  amateur._twoWayAmatSpecOffered = true;
  const batPosKey = player.batPosKey || (player.hiddenBatterProfile && player.hiddenBatterProfile.preferredPosKey) || "OF";
  const batPosName = (typeof posData !== "undefined" && posData[batPosKey]) ? posData[batPosKey].name : "外野手";
  const recSide = diff >= 2 ? "投手への一本化" : (diff <= -2 ? `${batPosName}（野手）への一本化` : "どちらかに一本化");
  const choice = await triggerEvent({
    title: `⚡ 【${stageLabel}・二刀流進路相談】監督からの一本化打診`,
    text: `${stageLabel}の監督から「プロを目指すなら、ここで${recSide}した方がドラフト評価が伸びるかもしれない。二刀流を続けるか、一本化するか考えてみないか？」と打診されました。\n（現在 投手平均:${Math.round(pitAvg)} / 打撃平均:${Math.round(batAvg)}）`,
    choices: [
      { label: "⚡ 二刀流を貫く（投打両面でプロを目指す）", value: "keep" },
      { label: "⚾ 投手に一本化する（投手能力+2・打撃練習から完全移行）", value: "pitcher" },
      { label: `🏏 ${batPosName}（野手）に一本化する（野手能力+2・野手登録へ転向）`, value: "batter" }
    ]
  });
  if (choice === "pitcher") {
    player.isTwoWay = false;
    player.twoWayStatus = "SPECIALIZED_PITCHER";
    ["velocity", "control", "breaking"].forEach(k => {
      if (player.stats) player.stats[k] = Math.min(100, (player.stats[k] || 45) + 2);
    });
    logAmateur(`⚾ 【${stageLabel}・投手一本化】 監督の助言を受け入れ、二刀流から投手専念へ舵を切った！（球速・制球・変化球+2）`);
    if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
  } else if (choice === "batter" && typeof convertPitcherToBatter === "function") {
    convertPitcherToBatter(player, { posKey: batPosKey, targetPosKey: batPosKey, convertAge: currentAge || player.age || 20, reason: "AMATEUR_SPECIALIZE" });
    ["contact", "power", "eye"].forEach(k => {
      if (player.stats) player.stats[k] = Math.min(100, (player.stats[k] || 45) + 2);
    });
    logAmateur(`🏏 【${stageLabel}・野手一本化】 監督の助言を受け入れ、二刀流から【${batPosName}】専念へ転向した！（ミート・パワー・選球眼+2）`);
    if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
  } else {
    logAmateur(`⚡ 【${stageLabel}・二刀流継続】 一本化の打診を断り、投打二刀流のままプロを目指す決断を下した！`);
  }
}

function growTwoWayBatStatsInAmateur(p = player, opts = {}) {
  if (!p || typeof isTwoWayActive !== "function" || !isTwoWayActive(p)) return [];
  if (!p.batStats || typeof p.batStats !== "object") return [];
  const batJp = { contact: "ミート", power: "パワー", eye: "選球眼", speed: "走力", arm: "肩力", defense: "守備" };
  const allKeys = ["contact", "power", "eye", "speed", "arm", "defense"];
  const targetKeys = Array.isArray(opts.keys) && opts.keys.length > 0 ? opts.keys : allKeys;
  const minUp = typeof opts.minUp === "number" ? opts.minUp : 1;
  const maxUp = typeof opts.maxUp === "number" ? opts.maxUp : 2;
  const potBoostChance = typeof opts.potBoostChance === "number" ? opts.potBoostChance : 0;
  const batUps = [];
  targetKeys.forEach(k => {
    const cur = Number(p.batStats[k]) || 40;
    const potCap = (p.batPotentials && typeof p.batPotentials[k] === "number") ? Math.min(100, p.batPotentials[k]) : 95;
    const gain = minUp + Math.floor(Math.random() * Math.max(1, maxUp - minUp + 1));
    const next = Math.min(potCap, Math.min(100, cur + gain));
    if (next > cur) {
      p.batStats[k] = next;
      batUps.push(`${batJp[k] || k}+${next - cur}`);
    }
  });
  if (potBoostChance > 0 && p.batPotentials && typeof p.batPotentials === "object") {
    let potUp = false;
    allKeys.forEach(k => {
      if (Math.random() < potBoostChance) {
        p.batPotentials[k] = Math.min(96, (Number(p.batPotentials[k]) || 65) + 1);
        potUp = true;
      }
    });
    if (potUp) batUps.push("打撃潜在上限UP");
  }
  return batUps;
}

function getAmateurGrowthCurveMult(p = player, stage = "HS") {
  const curve = (p && p.growthCurve) || "normal";
  const stageMap = {
    HS:        { super_early: 1.22, early: 1.12, normal: 1.00, steady: 0.98, late: 0.86, super_late: 0.78 },
    COLLEGE:   { super_early: 0.88, early: 0.96, normal: 1.00, steady: 1.04, late: 1.14, super_late: 1.22 },
    CORPORATE: { super_early: 0.82, early: 0.90, normal: 1.00, steady: 1.05, late: 1.16, super_late: 1.25 }
  };
  const table = stageMap[stage] || stageMap.HS;
  const curveMult = table[curve] ?? 1.0;
  const spd = (p && typeof p.growthSpeedMult === "number" && Number.isFinite(p.growthSpeedMult)) ? p.growthSpeedMult : 1.0;
  const blended = curveMult * (0.55 + 0.45 * spd);
  return Math.max(0.75, Math.min(1.32, blended));
}

function doAmateurPractice(type) {
  let upLogs = [];
  const s = player.stats;
  const _beforePracticeStats = { ...s };
  if (player.isPitcher) {
    if (type === 'pitching') {
      const vUp = Math.floor(Math.random() * 3) + 3;
      const cUp = Math.floor(Math.random() * 3) + 2;
      s.velocity = Math.min(100, s.velocity + vUp);
      s.control = Math.min(100, s.control + cUp);
      amateur.scoutPoint += 4;
      upLogs.push(`球速+${vUp}`, `制球+${cUp}`, `スカウト評価+4`);
    } else if (type === 'stamina') {
      const stUp = Math.floor(Math.random() * 3) + 3;
      const vUp = Math.floor(Math.random() * 2) + 1;
      s.stamina = Math.min(100, s.stamina + stUp);
      s.velocity = Math.min(100, s.velocity + vUp);
      for (let k in player.potentials) {
        const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 96 }) : 96;
        if (Math.random() < 0.45) player.potentials[k] = Math.min(capK, player.potentials[k] + 1);
      }
      amateur.scoutPoint += 3;
      upLogs.push(`スタミナ+${stUp}`, `球速+${vUp}`, `全潜在能力上限UP`, `スカウト評価+3`);
    } else if (type === 'breaking') {
      const bUp = Math.floor(Math.random() * 3) + 3;
      const cUp = Math.floor(Math.random() * 2) + 2;
      s.breaking = Math.min(100, s.breaking + bUp);
      s.control = Math.min(100, s.control + cUp);
      amateur.scoutPoint += 4;
      upLogs.push(`変化球+${bUp}`, `制球+${cUp}`, `スカウト評価+4`);
    } else if (type === 'fielding') {
      const dUp = Math.floor(Math.random() * 3) + 3;
      const rUp = Math.floor(Math.random() * 2) + 2;
      s.defense = Math.min(100, s.defense + dUp);
      s.recovery = Math.min(100, s.recovery + rUp);
      amateur.scoutPoint += 5;
      upLogs.push(`守備+${dUp}`, `回復+${rUp}`, `スカウト評価+5`);
    } else if (type === 'tw_hybrid') {
      const vUp = Math.floor(Math.random() * 2) + 2;
      const bUp = Math.floor(Math.random() * 2) + 1;
      s.velocity = Math.min(100, s.velocity + vUp);
      s.breaking = Math.min(100, s.breaking + bUp);
      amateur.scoutPoint += 5;
      upLogs.push(`球速+${vUp}`, `変化球+${bUp}`, `スカウト評価+5`);
    } else if (type === 'tw_batting') {
      const vUp = Math.random() < 0.6 ? 1 : 0;
      const cUp = Math.random() < 0.6 ? 1 : 0;
      if (vUp > 0) s.velocity = Math.min(100, s.velocity + vUp);
      if (cUp > 0) s.control = Math.min(100, s.control + cUp);
      amateur.scoutPoint += 5;
      if (vUp > 0) upLogs.push(`球速+${vUp}`);
      if (cUp > 0) upLogs.push(`制球+${cUp}`);
      upLogs.push(`スカウト評価+5`);
    }
    const twPracticeMap = {
      pitching: { keys: ["contact", "eye"], minUp: 1, maxUp: 2, potBoostChance: 0 },
      stamina: { keys: ["power", "arm"], minUp: 1, maxUp: 2, potBoostChance: 0.35 },
      breaking: { keys: ["contact", "power"], minUp: 1, maxUp: 2, potBoostChance: 0 },
      fielding: { keys: ["defense", "speed"], minUp: 1, maxUp: 2, potBoostChance: 0 },
      tw_hybrid: { keys: ["contact", "power", "eye"], minUp: 2, maxUp: 3, potBoostChance: 0.25 },
      tw_batting: { keys: ["contact", "power", "eye", "speed"], minUp: 2, maxUp: 4, potBoostChance: 0.40 }
    };
    const twBatUps = growTwoWayBatStatsInAmateur(player, twPracticeMap[type] || { keys: ["contact", "power"], minUp: 1, maxUp: 2 });
    if (twBatUps.length > 0) upLogs.push(`⚡二刀流打撃(${twBatUps.join("・")})`);
  } else {
    if (type === 'batting') {
      const cUp = Math.floor(Math.random() * 3) + 3;
      const pUp = Math.floor(Math.random() * 3) + 2;
      s.contact = Math.min(100, s.contact + cUp);
      s.power = Math.min(100, s.power + pUp);
      amateur.scoutPoint += 4;
      upLogs.push(`ミート+${cUp}`, `パワー+${pUp}`, `スカウト評価+4`);
    } else if (type === 'defense') {
      const dUp = Math.floor(Math.random() * 3) + 3;
      const spUp = Math.floor(Math.random() * 2) + 2;
      const armUp = Math.floor(Math.random() * 2) + 1;
      s.defense = Math.min(100, s.defense + dUp);
      s.speed = Math.min(100, s.speed + spUp);
      s.arm = Math.min(100, s.arm + armUp);
      amateur.scoutPoint += 4;
      upLogs.push(`守備+${dUp}`, `走力+${spUp}`, `肩力+${armUp}`, `スカウト評価+4`);
    } else if (type === 'physical') {
      const pUp = Math.floor(Math.random() * 2) + 2;
      const armUp = Math.floor(Math.random() * 2) + 2;
      s.power = Math.min(100, s.power + pUp);
      s.arm = Math.min(100, s.arm + armUp);
      for (let k in player.potentials) {
        const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 96 }) : 96;
        if (Math.random() < 0.45) player.potentials[k] = Math.min(capK, player.potentials[k] + 1);
      }
      amateur.scoutPoint += 3;
      upLogs.push(`パワー+${pUp}`, `肩力+${armUp}`, `全潜在能力上限UP`, `スカウト評価+3`);
    } else if (type === 'tactics') {
      const eUp = Math.floor(Math.random() * 3) + 3;
      const cUp = Math.floor(Math.random() * 2) + 2;
      s.eye = Math.min(100, s.eye + eUp);
      s.contact = Math.min(100, s.contact + cUp);
      amateur.scoutPoint += 5;
      upLogs.push(`選球眼+${eUp}`, `ミート+${cUp}`, `スカウト評価+5`);
    }
  }

  const _hsCurveMult = getAmateurGrowthCurveMult(player, "HS");
  if (Math.abs(_hsCurveMult - 1.0) >= 0.02) {
    let _netDelta = 0;
    Object.keys(_beforePracticeStats).forEach(k => {
      const rawG = (s[k] || 0) - (_beforePracticeStats[k] || 0);
      if (rawG > 0) {
        const exact = rawG * _hsCurveMult;
        const adjG = Math.max(1, Math.floor(exact) + (Math.random() < (exact - Math.floor(exact)) ? 1 : 0));
        s[k] = Math.min(100, (_beforePracticeStats[k] || 0) + adjG);
        _netDelta += (adjG - rawG);
      }
    });
    if (_netDelta > 0) upLogs.push(`成長型ボーナス(+${_netDelta})`);
    if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
    else if (_netDelta < 0) upLogs.push(`晩成ペース(${_netDelta})`);
  }
  logAmateur(`💪 【高校${amateur.year}年・練習成果】 ${upLogs.join(" / ")}`);
  amateur.seasonStep = amateur.stage === "US_HS" ? "US_SPRING_STATE" : "SUMMER_TOURNAMENT";
  renderAmateurUI();
  saveGameState("amateur");
}

/**
 * 高校・大学・社会人編の最終学年ドラフト前に低確率（約4%）で「訳あり大物（評価落ち）」イベントを発生させる。
 * 経歴・スカウト評価・実績と矛盾しないパターンのみを候補にする。
 * @param {"HS"|"COLLEGE"|"CORPORATE"} stageType
 * @param {object} [opts]
 */
async function maybeTriggerAmateurStealEvent(stageType, opts = {}) {
  if (!player || !amateur || player.stealReason) return false;
  if (!amateur._stealCheckedStages || typeof amateur._stealCheckedStages !== "object") {
    amateur._stealCheckedStages = {};
  }
  if (amateur._stealCheckedStages[stageType]) return false;
  amateur._stealCheckedStages[stageType] = true;

  const beforePt = amateur.scoutPoint || 40;
  const tier = opts.tier || (stageType === "HS" ? (amateur.hsTier || "MEIMON") : (stageType === "COLLEGE" ? (amateur.collegeTier || "CHUKEN") : (amateur.corpTier || "CHUKEN")));
  const isHiddenEnv = tier === "MUMEI" || tier === "SHINKO" || tier === "CLUB";

  const stageCat = stageType === "HS" ? "高校野球" : (stageType === "COLLEGE" ? "大学野球" : "社会人野球");
  const stageRecs = Array.isArray(amateur.seasonRecords)
    ? amateur.seasonRecords.filter(r => r && r.category === stageCat)
    : [];
  const stageTitles = stageType === "HS"
    ? (Array.isArray(amateur.hsTitles) ? amateur.hsTitles : [])
    : (stageType === "COLLEGE"
      ? (Array.isArray(amateur.collegeTitles) ? amateur.collegeTitles : [])
      : (Array.isArray(amateur.corpTitles) ? amateur.corpTitles : []));

  const majorExposureRegex = /甲子園|センバツ|U-18|全国|代表|都市対抗|日本選手権|ベストナイン|聯賽|大統領杯|鳳凰大旗|黒豹旗|玉山盃|爆米花/;
  const hasMajorExposure = stageTitles.some(t => majorExposureRegex.test(t || ""))
    || (stageType === "HS" && (amateur.hsKoshienAppearances || 0) > 0);

  const benchCount = stageRecs.filter(r => /ベンチ外|控え/.test((r && r.note) || "")).length;
  const nonRegCount = stageRecs.filter(r => /ベンチ外|控え|準レギュラー/.test((r && r.note) || "")).length;
  const regCount = Math.max(0, stageRecs.length - nonRegCount);

  // 各パターンの発動条件：
  // ・INJURY_DROP: 一定以上（48pt〜）の有望株が最終学年の故障で急落
  // ・HIDDEN_SCHOOL: 地方/無名/新興/クラブ環境で、評価A未満（<60pt）かつ全国・代表実績なし
  // ・LATE_BLOOM: 評価A未満（<55pt）で全国・代表実績がなく、控え/ベンチ外経験あり＆非レギュラー期間が通算の半分以上
  const canInjuryDrop = beforePt >= 48;
  const canHiddenSchool = isHiddenEnv && beforePt >= 25 && beforePt < 60 && !hasMajorExposure;
  const canLateBloom = beforePt >= 25 && beforePt < 55 && !hasMajorExposure && benchCount >= 1 && nonRegCount >= regCount;

  const candidates = [];
  if (canHiddenSchool) candidates.push({ reason: "HIDDEN_SCHOOL", weight: 0.58 });
  if (canInjuryDrop) candidates.push({ reason: "INJURY_DROP", weight: isHiddenEnv ? 0.27 : 0.50 });
  if (canLateBloom) candidates.push({ reason: "LATE_BLOOM", weight: isHiddenEnv ? 0.15 : 0.50 });
  if (candidates.length === 0) return false;

  // 発生確率: 約4%（3〜5%帯）
  if (Math.random() >= 0.04) return false;

  const totalWeight = candidates.reduce((acc, c) => acc + c.weight, 0);
  let roll = Math.random() * totalWeight;
  let reason = candidates[candidates.length - 1].reason;
  for (const cand of candidates) {
    roll -= cand.weight;
    if (roll <= 0) {
      reason = cand.reason;
      break;
    }
  }

  player.stealReason = reason;
  // 現実的なハイリスク・ハイリターン配分（SUPER_GEM 35% / GEM 40% / NONE(伸び悩み) 25%）
  const hpRoll = Math.random();
  player.hiddenPotential = hpRoll < 0.35 ? "SUPER_GEM" : (hpRoll < 0.75 ? "GEM" : "NONE");
  player._stealPotentialRolled = true;

  // 当たり（SUPER_GEM / GEM）の場合のみ素材（能力潜在）を上位級以上に保証
  const isP = Boolean(player.isPitcher);
  const mainKeys = isP ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
  const jpNames = typeof getStatNamesJP === "function" ? getStatNamesJP(isP) : {};
  const potFloor = player.hiddenPotential === "SUPER_GEM" ? 78 : (player.hiddenPotential === "GEM" ? 70 : 0);
  if (player.potentials && potFloor > 0) {
    mainKeys.forEach(k => {
      const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 100 }) : 100;
      player.potentials[k] = Math.min(capK, Math.max(player.potentials[k] || 60, potFloor));
    });
  }

  // 高卒・大卒・社卒でドラフト前の即時能力上昇幅を差別化（高卒は素材・潜在重視で即時上昇を抑える）
  let statNote = "";
  if (reason === "LATE_BLOOM" && player.stats) {
    const upParts = [];
    mainKeys.forEach(k => {
      const add = stageType === "HS"
        ? (1 + (Math.random() < 0.45 ? 1 : 0))
        : (stageType === "COLLEGE"
          ? (2 + Math.floor(Math.random() * 2))
          : (2 + Math.floor(Math.random() * 3)));
      const before = player.stats[k] || 40;
      const after = Math.min(95, before + add);
      player.stats[k] = after;
      if (after > before) upParts.push(`${jpNames[k] || k}+${after - before}`);
    });
    if (upParts.length > 0) statNote = `\n（最終盤の急成長: ${upParts.join(" / ")}）`;
  } else if (player.stats) {
    // 故障落ち・隠し玉の即時底上げ：高卒は0（潜在上限保証のみ）、大卒は主要1項目+1、社卒は主要2項目+1
    const bumpCount = stageType === "HS" ? 0 : (stageType === "COLLEGE" ? 1 : 2);
    mainKeys.slice(0, bumpCount).forEach(k => {
      player.stats[k] = Math.min(92, (player.stats[k] || 40) + 1);
    });
  }

  // 一時的なスカウト評価の低下（ただしドラフト指名圏からは極端に落ちすぎないように下限を確保）
  const rawDrop = reason === "INJURY_DROP"
    ? (12 + Math.floor(Math.random() * 5))
    : (beforePt >= 45 ? (8 + Math.floor(Math.random() * 5)) : (2 + Math.floor(Math.random() * 4)));
  const droppedPt = Math.max(30, Math.min(39, beforePt - rawDrop));
  amateur.scoutPoint = droppedPt;

  const stageLabel = stageType === "HS" ? "高校最終学年" : (stageType === "COLLEGE" ? "大学最終学年" : "社会人ドラフト直前");
  let title = "";
  let body = "";
  let logMsg = "";

  if (reason === "INJURY_DROP") {
    title = "🩹 【訳あり評価落ち】最終学年の故障で評価急落…";
    body = `${stageLabel}の重要なアピール期間に故障に見舞われ、実戦登板・出場機会を大きく減らしてしまった…。\nスカウト評価は一時的に急落した（${beforePt}pt ➔ ${droppedPt}pt）が、素材そのものは紛れもなくドラフト上位級！プロ入り後の完治による大逆転に懸ける。${statNote}`;
    logMsg = `🩹 【訳あり大物：故障による評価落ち】 最終学年の故障でアピール不足となり評価が急落（${beforePt}→${droppedPt}pt）。ただし完治すれば上位級の素材！`;
  } else if (reason === "HIDDEN_SCHOOL") {
    title = "🌾 【訳あり大物】地方・無名環境の“隠し玉”";
    body = `全国大会での露出や大舞台の実績に乏しい環境ゆえ、多くのプロ球団のスカウト網から漏れ、評価は控えめなまま（${beforePt}pt ➔ ${droppedPt}pt）ドラフトを迎えることに…。\nしかしその実力とポテンシャルは全国区スターに一切引けを取らない「球界の隠し玉」だ！${statNote}`;
    logMsg = `🌾 【訳あり大物：スカウト網から漏れた隠し玉】 全国実績の乏しさから評価は低迷（${beforePt}→${droppedPt}pt）も、秘めた素材は球界屈指の原石！`;
  } else {
    title = "🌱 【訳あり大物】最終盤に急成長した未完の大器";
    body = `強豪の厚い選手層の中で長く控えに甘んじていたが、${stageLabel}の最終盤に入って身体と技術が突如噛み合い始め急成長！${statNote}\n通算実績の乏しさからドラフト評価は抑えめ（${beforePt}pt ➔ ${droppedPt}pt）だが、一部スカウトは「未完の大器」として熱視線を送っている。`;
    logMsg = `🌱 【訳あり大物：最終盤急成長の未完の大器】 控え期間の長さから評価は低め（${beforePt}→${droppedPt}pt）に留まるも、終盤に急成長を遂げた！`;
  }

  logAmateur(`<span style="color:#b45309; font-weight:bold;">${logMsg}</span>`);
  if (typeof showAlertModal === "function") {
    await showAlertModal(title, body, "ドラフトの舞台へ進む");
  }
  return true;
}

async function playHSTournament(season) {
  const s = player.stats;
  const jpNames = getStatNamesJP(player.isPitcher);
  const statsKeys = Object.keys(jpNames);
  const totalAbility = statsKeys.reduce((acc, k) => acc + (s[k] || 0), 0) / statsKeys.length;
  const maxStatBefore = Math.max(...statsKeys.map(k => s[k] || 0));

  const hsTier = amateur.hsTier || "MEIMON";
  const hsLabel = amateur.hsTeamLabel || "名門高校";
  const hsPowerAdj = typeof amateur.hsPowerAdj === "number" ? amateur.hsPowerAdj : 0;

  // 出場判定スコア = (平均能力 * 0.7) + (最大能力 * 0.3) + 学年補正
  const gradeBonus = (amateur.year - 1) * 4 + (season === "fall" ? 3 : 0);
  const entryScore = totalAbility * 0.7 + maxStatBefore * 0.3 + gradeBonus;

  let roleStatus = "スタメン";
  let usageMult = 1.0;
  let numUp = 2;

  if (hsTier === "MEIMON") {
    if (entryScore >= 50) {
      roleStatus = "スタメン";
      usageMult = 1.0;
      numUp = Math.random() < 0.50 ? 5 : 4;
    } else if (entryScore >= 43) {
      roleStatus = "控え";
      usageMult = 0.45;
      numUp = 2;
    } else {
      roleStatus = "ベンチ外";
      usageMult = 0.12;
      numUp = Math.random() < 0.40 ? 1 : 0;
    }
  } else if (hsTier === "CHUKEN") {
    if (entryScore >= 38) {
      roleStatus = "スタメン";
      usageMult = 1.0;
      numUp = 3;
    } else if (entryScore >= 32) {
      roleStatus = "控え";
      usageMult = 0.48;
      numUp = 2;
    } else {
      roleStatus = "ベンチ外";
      usageMult = 0.15;
      numUp = 1;
    }
  } else {
    // 公立進学校・無名校：即スタメンだが通常成長は控えめ（大活躍・勝ち上がり時に大きく跳ねる）
    roleStatus = "スタメン";
    usageMult = 1.0;
    numUp = Math.random() < 0.35 ? 1 : 0;
  }

  let teamPower = 0;
  let is21stCenturyFrame = false;
  if (season === 'summer') {
    teamPower = totalAbility * 0.7 + (amateur.year * 8) + hsPowerAdj + (Math.random() * 30);
    if (hsTier === "MUMEI" && (teamPower >= 70 || Math.random() < 0.08)) {
      numUp = 9 + Math.floor(Math.random() * 3); // 9〜11回成長（大化け）
      if (teamPower >= 75) numUp += 4; // 夏甲子園出場時はさらに+4回（13〜15回）
    }
  } else {
    teamPower = totalAbility * 0.7 + (amateur.year * 7) + hsPowerAdj + (Math.random() * 30);
    is21stCenturyFrame = (hsTier === "MUMEI" && teamPower >= 52 && teamPower < 65 && Math.random() < 0.35);
    if (hsTier === "MUMEI" && (teamPower >= 65 || is21stCenturyFrame || Math.random() < 0.08)) {
      numUp = 9 + Math.floor(Math.random() * 3); // 9〜11回成長（大化け）
      if (teamPower >= 65 || is21stCenturyFrame) numUp += 4; // センバツ出場時はさらに+4回（13〜15回）
    }
  }

  const upStatsMap = {};
  const isMumeiBreakout = (hsTier === "MUMEI" && numUp >= 9);
  if (isMumeiBreakout && player.potentials) {
    const potBoostCount = numUp >= 13 ? 3 : 2;
    for (let pi = 0; pi < potBoostCount; pi++) {
      const pk = statsKeys[Math.floor(Math.random() * statsKeys.length)];
      if (player.potentials[pk] !== undefined) {
        const capPk = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, pk, { baseCap: 100 }) : 100;
        player.potentials[pk] = Math.min(capPk, (player.potentials[pk] || 60) + 2);
      }
    }
  }
  for (let i = 0; i < numUp; i++) {
    let key = statsKeys[Math.floor(Math.random() * statsKeys.length)];
    let upVal = isMumeiBreakout
      ? (Math.random() < 0.30 ? 3 : (Math.floor(Math.random() * 2) + 1))
      : (Math.floor(Math.random() * 2) + 1);
    if (s[key] < 100) {
      const before = s[key];
      s[key] = Math.min(100, s[key] + upVal);
      const gained = s[key] - before;
      if (gained > 0) upStatsMap[jpNames[key]] = (upStatsMap[jpNames[key]] || 0) + gained;
    }
  }
  const upStatsLog = Object.entries(upStatsMap).map(([name, val]) => `${name}+${val}`);
  const mumeiBreakTag = (hsTier === "MUMEI" && numUp >= 4) ? "🔥無名校覚醒 / " : "";
  let growthStr = upStatsLog.length > 0 ? ` <span style="color:#2f855a; font-size:11px;">[${roleStatus}・${mumeiBreakTag}成長: ${upStatsLog.join(" / ")}]</span>` : "";

  const hsCountry = amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
  const hsRules = amateur.hsRules || {};
  const isWoodBatHS = Boolean(hsRules.woodBat || hsCountry === "KR" || (hsCountry === "TW" && hsTier !== "MUMEI"));
  const isPitchLimit105 = Boolean(hsRules.pitchLimit105 || hsCountry === "KR");

  if (season === 'summer') {
    let resultMsg = "";
    let hrCount = 0;
    let baseScoutAdd = 0;
    let koshienBonusPt = 0;

    if (teamPower >= 75) {
      amateur.hsKoshienAppearances++;
      const miracleTargetMult = hsCountry === "KR" ? 1.20 : (hsCountry === "TW" ? 1.15 : 1.25);
      if (amateur.hsTier === "MUMEI" && (amateur.hsMult || 1.00) < miracleTargetMult) {
        amateur.hsMult = miracleTargetMult;
        const miracleHeadline = hsCountry === "KR"
          ? `🔥 【クラブ・無名校の躍進！】${hsLabel}が全国大会ベスト8入りを果たし、注目度倍率が ${miracleTargetMult.toFixed(2)}倍 へ急上昇しました！`
          : (hsCountry === "TW"
            ? `🔥 【鋁棒組からの下剋上！】${hsLabel}が全国舞台で躍動し、注目度倍率が ${miracleTargetMult.toFixed(2)}倍 へ急上昇しました！`
            : `🔥 【公立・無名校の奇跡！】${hsLabel}が甲子園出場を果たし、全国スカウトの注目度倍率が 1.00倍 → 1.25倍 へ急上昇しました！`);
        logAmateur(miracleHeadline);
      }
      if (teamPower >= 90) {
        const rawKoshienPt = 5 + Math.floor(Math.random() * 4);
        koshienBonusPt = roleStatus === "スタメン" ? rawKoshienPt : (roleStatus === "控え" ? Math.max(1, Math.round(rawKoshienPt * 0.40)) : 0);
        const kPtNote = koshienBonusPt > 0 ? `（全国本戦評価+${koshienBonusPt}pt）` : `（ベンチ外のため本戦評価なし）`;
        if (hsCountry === "KR") {
          resultMsg = `🏆【黄金獅子旗／青龍旗・全国制覇】前期週末リーグを勝ち抜き、韓国高校野球の頂点に立った！！${kPtNote}`;
          amateur.hsTitles.push("韓国全国大会優勝");
        } else if (hsCountry === "TW") {
          const divTxt = hsTier === "MUMEI" ? "高中棒球聯賽(鋁棒組)" : "高中棒球聯賽(木棒組)";
          resultMsg = `🏆【${divTxt}・全国制覇】激戦を制し、台湾高校野球の頂点に立った！！${kPtNote}`;
          amateur.hsTitles.push(`${divTxt}優勝`);
        } else {
          resultMsg = `🏆【夏の甲子園・全国制覇】全国の頂点に立ち、深紅の大優勝旗を掴み取った！！${kPtNote}`;
          amateur.hsTitles.push("甲子園優勝");
        }
        hrCount = Math.round((Math.floor(Math.random() * 3) + 3) * usageMult);
        baseScoutAdd = 7;
      } else {
        const rawKoshienPt = 3 + Math.floor(Math.random() * 3);
        koshienBonusPt = roleStatus === "スタメン" ? rawKoshienPt : (roleStatus === "控え" ? Math.max(1, Math.round(rawKoshienPt * 0.40)) : 0);
        const kPtNote = koshienBonusPt > 0 ? `（全国本戦評価+${koshienBonusPt}pt）` : `（ベンチ外のため本戦評価なし）`;
        if (hsCountry === "KR") {
          resultMsg = `✨【全国大会ベスト8】週末リーグを突破し、黄金獅子旗／青龍旗で全国ベスト8進出！${kPtNote}`;
          amateur.hsTitles.push("韓国全国大会8強");
        } else if (hsCountry === "TW") {
          resultMsg = `✨【高中棒球聯賽ベスト8】強豪ひしめく高中棒球聯賽で全国ベスト8進出！${kPtNote}`;
          amateur.hsTitles.push("高中棒球聯賽8強");
        } else {
          resultMsg = `✨【夏の甲子園出場】地方予選を制覇し、阪神甲子園球場へ出場！聖地で躍動し全国ベスト8進出！${kPtNote}`;
          amateur.hsTitles.push("甲子園出場");
        }
        hrCount = Math.round((Math.floor(Math.random() * 3) + 1) * usageMult);
        baseScoutAdd = 5;
      }
    } else if (teamPower >= 55) {
      resultMsg = hsCountry === "KR"
        ? `🥈【前期週末リーグ上位・全国大会出場】全国の舞台へ駒を進めるも惜しくも敗退。`
        : (hsCountry === "TW"
          ? `🥈【高中棒球聯賽・16強】予選リーグを突破するも、強豪校の前に16強で敗退。`
          : `🥈【地方大会・決勝進出】あと一歩で甲子園に届かず準優勝。惜敗の涙を流した。`);
      hrCount = Math.round((Math.floor(Math.random() * 2)) * usageMult);
      baseScoutAdd = 4;
    } else if (teamPower >= 40) {
      resultMsg = hsCountry === "KR"
        ? `🥉【前期週末リーグ中位】粘りを見せるも全国大会出場圏には届かず敗退。`
        : (hsCountry === "TW"
          ? `🥉【高中棒球聯賽・地区予選突破】粘り強い戦いで初戦を突破するも上位進出ならず。`
          : `🥉【地方大会・ベスト8】激戦区の予選で意地を見せるも、準々決勝で敗退。`);
      hrCount = usageMult >= 0.4 && Math.random() < 0.3 ? 1 : 0;
      baseScoutAdd = 2;
    } else {
      resultMsg = hsCountry === "KR"
        ? `前期週末リーグ敗退。強豪校の壁に跳ね返された。`
        : (hsCountry === "TW"
          ? `高中棒球聯賽・地区予選敗退。強豪校の壁に跳ね返された。`
          : `地方大会2回戦敗退。強豪校の壁に跳ね返された。`);
      hrCount = 0;
      baseScoutAdd = 1;
    }

    if (isWoodBatHS && hrCount > 0) {
      hrCount = Math.max(0, Math.round(hrCount * 0.72));
    }

    const mult = amateur.hsMult || 1.00;
    const roleScoutScale = roleStatus === "スタメン" ? 1.0 : (roleStatus === "控え" ? 0.45 : 0.15);
    const scaledBaseAdd = roleStatus === "ベンチ外"
      ? (baseScoutAdd >= 4 ? 1 : 0)
      : Math.max(1, Math.round(baseScoutAdd * mult * roleScoutScale));
    const scoutAdd = scaledBaseAdd + koshienBonusPt;
    amateur.hsHR += hrCount;
    amateur.scoutPoint += scoutAdd;

    // 木製バット高校の野手適応ボーナス（毎年夏にミート/選球眼向上）
    if (isWoodBatHS && !player.isPitcher && roleStatus !== "ベンチ外") {
      const woodKey = Math.random() < 0.55 ? "contact" : "eye";
      if ((s[woodKey] || 0) < 100) {
        s[woodKey] = Math.min(100, (s[woodKey] || 0) + 1);
        growthStr += ` <span style="color:#0f766e; font-size:11px;">[木製適応: ${jpNames[woodKey]}+1]</span>`;
      }
    }

    const hsAge = 15 + amateur.year;
    const hsStageNote = hsCountry === "KR"
      ? (teamPower >= 90 ? "全国大会優勝" : (teamPower >= 75 ? "全国ベスト8" : (teamPower >= 55 ? "全国大会出場" : (teamPower >= 40 ? "週末リーグ中位" : "週末リーグ敗退"))))
      : (hsCountry === "TW"
        ? (teamPower >= 90 ? "聯賽全国優勝" : (teamPower >= 75 ? "聯賽ベスト8" : (teamPower >= 55 ? "聯賽16強" : (teamPower >= 40 ? "地区予選突破" : "地区予選敗退"))))
        : (teamPower >= 90 ? "甲子園優勝" : (teamPower >= 75 ? "甲子園ベスト8" : (teamPower >= 55 ? "県準優勝" : (teamPower >= 40 ? "県ベスト8" : "県2回戦")))));
    const sumLogTag = hsCountry === "KR"
      ? `高校${amateur.year}年 前期週末リーグ・全国大会`
      : (hsCountry === "TW" ? `高校${amateur.year}年 高中棒球聯賽` : `高校${amateur.year}年 夏の大会`);

    if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
    if (player.isPitcher) {
      const kCount = Math.max(0, Math.floor((hrCount * 6 + Math.random() * 8 + (s.breaking || 30) * 0.15) * usageMult));
      const hsG = Math.max(1, Math.round((8 + (teamPower / 12) + Math.random() * 4) * usageMult));
      const isHsStarter = (player.pitcherRole || "SP") === "SP";
      let ipPerG = roleStatus === "ベンチ外"
        ? 1.0
        : (isHsStarter ? (4.8 + (s.stamina || 40) * 0.03) : (1.5 + (s.stamina || 40) * 0.012));
      if (isPitchLimit105 && isHsStarter) {
        ipPerG = Math.min(5.5, ipPerG);
      }
      const hsIP = Math.max(1, Math.round(hsG * ipPerG));
      const hsW = roleStatus === "ベンチ外" ? 0 : Math.max(0, Math.min(hsG, Math.round(hsG * Math.min(0.85, 0.35 + teamPower / 180))));
      const hsL = roleStatus === "ベンチ外" ? 0 : Math.max(0, Math.min(hsG - hsW, Math.round((hsG - hsW) * 0.45)));
      const hsSO = Math.max(kCount, Math.round(hsIP * (0.75 + (s.velocity + s.breaking - 70) * 0.008)));
      const rawEra = Math.max(0.45, Math.min(4.80, 3.60 - (totalAbility - 35) * 0.065 + (Math.random() * 0.7 - 0.35)));
      const rawWhip = Math.max(0.68, Math.min(1.55, 1.32 - (totalAbility - 35) * 0.012 + (Math.random() * 0.14 - 0.07)));
      let twHsBatNote = "";
      let twHsBatObj = null;
      if (typeof isTwoWayActive === "function" && isTwoWayActive(player) && player.batStats) {
        const bs = player.batStats;
        const twG = Math.max(2, Math.round((13 + (teamPower / 9) + Math.random() * 4) * usageMult));
        const twAB = Math.max(2, twG * (roleStatus === "ベンチ外" ? 1 : (roleStatus === "控え" ? 2 : 4)));
        const twRawAvg = Math.max(0.210, Math.min(0.510, 0.270 + ((bs.contact || 40) - 35) * 0.0045 + (Math.random() * 0.06 - 0.03)));
        const twH = Math.max(0, Math.round(twAB * twRawAvg));
        const twRawHR = Math.max(0, Math.round((Math.floor(Math.max(0, (bs.power || 40) - 32) * 0.14 + Math.random() * 3)) * usageMult));
        const twHR = isWoodBatHS ? Math.round(twRawHR * 0.72) : twRawHR;
        amateur.hsHR = (amateur.hsHR || 0) + twHR;
        const twRBI = Math.max(twHR, Math.round(twH * 0.55 + twHR * 1.4));
        const twSB = Math.max(0, Math.round((Math.max(0, (bs.speed || 40) - 38) * 0.30 + Math.random() * 3) * usageMult));
        const twAvgStr = (twH / twAB).toFixed(3).replace(/^0/, "");
        const twOpsStr = Math.min(1.500, (twH / twAB) * 2.15 + (twHR / twAB) * 2.8 + 0.08).toFixed(3).replace(/^0/, "");
        twHsBatObj = { g: twG, ab: twAB, h: twH, hr: twHR, rbi: twRBI, sb: twSB, avg: twAvgStr, ops: twOpsStr };
        twHsBatNote = ` / ⚡打撃: ${twG}試 ${twAvgStr} ${twHR}本 ${twRBI}点 OPS${twOpsStr}`;
        if ((twH / twAB) >= 0.380 || twHR >= 5) amateur.scoutPoint += 2;
      }
      amateur.seasonRecords.push({
        category: "高校野球",
        yearLabel: `高校${amateur.year}年`,
        age: hsAge,
        teamLabel: hsLabel,
        g: hsG,
        w: hsW,
        l: hsL,
        sv: 0,
        ipOuts: hsIP * 3,
        ipStr: `${hsIP}.0`,
        so: hsSO,
        era: rawEra.toFixed(2),
        whip: rawWhip.toFixed(2),
        batStatsRec: twHsBatObj,
        titles: teamPower >= 75 ? [hsStageNote] : [],
        note: `${roleStatus} / ${hsStageNote}（${kCount}奪三振${isPitchLimit105 ? " / 105球制限" : ""}）${twHsBatNote}`
      });
      logAmateur(`☀️ 【${sumLogTag}（${roleStatus}）】 ${resultMsg} (今大会 ${kCount}奪三振 / 年間${hsG}登板 ${hsW}勝${hsL}敗 防御率${rawEra.toFixed(2)}${twHsBatNote} / スカウト評価+${scoutAdd})${growthStr}`);
    } else {
      const hsG = Math.max(2, Math.round((14 + (teamPower / 8) + Math.random() * 5) * usageMult));
      const hsAB = Math.max(2, hsG * (roleStatus === "ベンチ外" ? 1 : (roleStatus === "控え" ? 2 : 4)));
      const rawAvg = Math.max(0.220, Math.min(0.520, 0.275 + ((s.contact || 40) - 35) * 0.0045 + (Math.random() * 0.06 - 0.03)));
      const hsH = Math.max(hrCount, Math.round(hsAB * rawAvg));
      const rawYearlyHR = Math.max(hrCount, Math.round((hrCount + Math.floor(Math.max(0, (s.power || 40) - 32) * 0.14 + Math.random() * 3)) * usageMult));
      const hsYearlyHR = isWoodBatHS ? Math.max(hrCount, Math.round(rawYearlyHR * 0.72)) : rawYearlyHR;
      if (hsYearlyHR > hrCount) amateur.hsHR += (hsYearlyHR - hrCount);
      const hsRBI = Math.max(hsYearlyHR, Math.round(hsH * 0.55 + hsYearlyHR * 1.4));
      const hsSB = Math.max(0, Math.round((Math.max(0, (s.speed || 40) - 38) * 0.35 + Math.random() * 4) * usageMult));
      const actualAvg = (hsH / hsAB).toFixed(3).replace(/^0/, "");
      const rawOps = Math.min(1.550, (hsH / hsAB) * 2.15 + (hsYearlyHR / hsAB) * 2.8 + 0.08).toFixed(3).replace(/^0/, "");
      amateur.seasonRecords.push({
        category: "高校野球",
        yearLabel: `高校${amateur.year}年`,
        age: hsAge,
        teamLabel: hsLabel,
        g: hsG,
        ab: hsAB,
        h: hsH,
        hr: hsYearlyHR,
        rbi: hsRBI,
        sb: hsSB,
        avg: actualAvg,
        ops: rawOps,
        titles: teamPower >= 75 ? [hsStageNote] : [],
        note: `${roleStatus} / ${hsStageNote}（${hrCount}本塁打${isWoodBatHS ? " / 木製" : ""}）`
      });
      logAmateur(`☀️ 【${sumLogTag}（${roleStatus}）】 ${resultMsg} (今大会 ${hrCount}本塁打 / 年間打率${actualAvg} ${hsYearlyHR}本 ${hsRBI}打点 / スカウト評価+${scoutAdd})${growthStr}`);
    }

    if (amateur.year < 3) {
      amateur.seasonStep = "FALL_TOURNAMENT";
    } else {
      const maxStatNow = Math.max(...getStatKeys(player.isPitcher).map(k => s[k] || 0));
      if (isPitchLimit105 && player.isPitcher) {
        s.recovery = Math.min(100, (s.recovery || 40) + 2);
        const resUp = Math.random() < 0.35 && typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
        logAmateur(`🛡️ 【105球制限＆義務休養日の恩恵】高校時代の徹底した球数管理で肩肘を温存！（回復+2${resUp ? ` / ケガ耐性ランクが「${resUp}」に上昇` : ""}）`);
      }

      if (amateur.hsTier !== "MEIMON" && maxStatNow >= 76) {
        const monsterBonus = (amateur.hsTier === "MUMEI" ? 5 : 4) + Math.floor(Math.random() * 2);
        amateur.scoutPoint += monsterBonus;
        if (!amateur.hsTitles.includes("一芸怪物評価")) amateur.hsTitles.push("一芸怪物評価");
        logAmateur(`💎 【一芸特大ボーナス】${hsLabel}から飛び出した超高校級の武器（最大能力${maxStatNow}）にスカウトが殺到！（スカウト評価+${monsterBonus}pt）`);
      }

      // 台湾：3年夏「玉山盃（県市オールスター）」招集イベント
      if (hsCountry === "TW" && roleStatus === "スタメン" && (totalAbility >= 45 || maxStatNow >= 68 || amateur.scoutPoint >= 48)) {
        const yushanPt = 4 + Math.floor(Math.random() * 3);
        amateur.scoutPoint += yushanPt;
        if (!amateur.hsTitles.includes("玉山盃県市選抜")) amateur.hsTitles.push("玉山盃県市選抜");
        const lastRecTw = amateur.seasonRecords[amateur.seasonRecords.length - 1];
        if (lastRecTw && Array.isArray(lastRecTw.titles) && !lastRecTw.titles.includes("玉山盃県市選抜")) {
          lastRecTw.titles.push("玉山盃県市選抜");
          lastRecTw.note += " / 玉山盃県市選抜";
        }
        logAmateur(`🇹🇼 【玉山盃 県市選抜オールスター選出】高校の枠を超えた県市代表メンバーに招集され、U-18選考の舞台でアピール！（スカウト評価+${yushanPt}pt）`);
      }

      if (roleStatus === "スタメン" && (teamPower >= 82 || amateur.scoutPoint >= 60 || maxStatNow >= 76)) {
        const u18Bonus = 4 + Math.floor(Math.random() * 3);
        amateur.scoutPoint += u18Bonus;
        const hcU18 = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : hsCountry;
        const u18Title = hcU18 === "KR"
          ? "U-18韓国代表"
          : (hcU18 === "TW" ? "U-18台湾代表" : "U-18日本代表");
        const u18LogMsg = hcU18 === "KR"
          ? `🇰🇷 【U-18韓国代表選出】活躍が認められU-18韓国代表に選出！国際舞台で躍動！（スカウト評価+${u18Bonus}pt）`
          : (hcU18 === "TW"
            ? `🇹🇼 【U-18チャイニーズ・タイペイ代表選出】活躍が認められU-18台湾代表に選出！世界舞台で躍動！（スカウト評価+${u18Bonus}pt）`
            : `🇯🇵 【U-18高校日本代表選出】3年夏の活躍が認められ侍ジャパンU-18代表に選出！国際大会でも木製バット／世界基準の舞台で躍動！（スカウト評価+${u18Bonus}pt）`);
        if (!amateur.hsTitles.includes(u18Title)) amateur.hsTitles.push(u18Title);
        const lastRec = amateur.seasonRecords[amateur.seasonRecords.length - 1];
        if (lastRec && Array.isArray(lastRec.titles) && !lastRec.titles.includes(u18Title)) {
          lastRec.titles.push(u18Title);
          lastRec.note += ` / ${u18Title}`;
        }
        logAmateur(u18LogMsg);
      }
      if (hsCountry === "TW" && (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP") === "JP" && !player.studyAbroadLocalLeague) {
        player.studyAbroadLocalLeague = "CPBL";
        logAmateur(`✈️ 【永田條款達成！】台湾の高校に3年間在学・卒業したことで、CPBL「台湾ローカル枠」資格を取得しました！`);
      }
      await maybeTriggerAmateurStealEvent("HS");
      amateur.stage = "HS_DECISION";
    }
  } else if (season === 'fall') {
    let resultMsg = "";
    let baseScoutAdd = 0;
    let senbatsuBonusPt = 0;

    if (teamPower >= 65 || is21stCenturyFrame) {
      const fallTargetMult = hsCountry === "KR" ? 1.20 : (hsCountry === "TW" ? 1.15 : 1.25);
      if (amateur.hsTier === "MUMEI" && (amateur.hsMult || 0.85) < fallTargetMult) {
        amateur.hsMult = fallTargetMult;
        const fallMiracleMsg = hsCountry === "TW"
          ? `🔥 【黒豹旗ジャイアントキリング！】鋁棒組の${hsLabel}が木棒組強豪を撃破し、注目度倍率が ${fallTargetMult.toFixed(2)}倍 へ急上昇しました！`
          : (hsCountry === "KR"
            ? `🔥 【全国大会躍進！】${hsLabel}が後期全国大会で躍進し、注目度倍率が ${fallTargetMult.toFixed(2)}倍 へ急上昇しました！`
            : `🔥 【センバツ甲子園決定！】${hsLabel}の甲子園出場により、スカウト注目度倍率が 0.85倍 → 1.25倍 へ急上昇しました！`);
        logAmateur(fallMiracleMsg);
      }
      const rawSenbatsuPt = 2 + Math.floor(Math.random() * 3);
      senbatsuBonusPt = roleStatus === "スタメン" ? rawSenbatsuPt : (roleStatus === "控え" ? Math.max(1, Math.round(rawSenbatsuPt * 0.40)) : 0);
      const sPtNote = senbatsuBonusPt > 0 ? `（全国本戦評価+${senbatsuBonusPt}pt）` : `（ベンチ外のため本戦評価なし）`;
      let fallAwardTitle = "";
      if (hsCountry === "KR") {
        resultMsg = `🌸【後期週末リーグ優勝＆大統領杯／鳳凰大旗ベスト4】新チームで全国強豪を撃破し存在感を発揮！${sPtNote}`;
        fallAwardTitle = "大統領杯/鳳凰大旗4強";
      } else if (hsCountry === "TW") {
        resultMsg = is21stCenturyFrame
          ? `🔥【黒豹旗・鋁棒組の下剋上ベスト8】木棒組の強豪を連破し、黒土のグラウンドで歴史的快挙！${sPtNote}`
          : `🌸【中信盃・黒豹旗ベスト8】全島トーナメント「黒豹旗」を勝ち抜き上位進出！${sPtNote}`;
        fallAwardTitle = "黒豹旗ベスト8";
      } else {
        resultMsg = is21stCenturyFrame
          ? `🌸【センバツ21世紀枠選出＆甲子園躍動】秋季大会ベスト4の健闘が評価され21世紀枠で春の甲子園出場！${sPtNote}`
          : `🌸【秋季地区大会優勝＆春のセンバツ出場】春のセンバツ甲子園に出場し全国の舞台で躍動！${sPtNote}`;
        fallAwardTitle = is21stCenturyFrame ? "センバツ出場(21世紀枠)" : "センバツ出場";
      }
      if (fallAwardTitle) {
        if (!amateur.hsTitles.includes(fallAwardTitle)) amateur.hsTitles.push(fallAwardTitle);
        const lastHsRecFall = Array.isArray(amateur.seasonRecords) && amateur.seasonRecords.length > 0
          ? amateur.seasonRecords[amateur.seasonRecords.length - 1]
          : null;
        if (lastHsRecFall) {
          if (!Array.isArray(lastHsRecFall.titles)) lastHsRecFall.titles = [];
          if (!lastHsRecFall.titles.includes(fallAwardTitle)) lastHsRecFall.titles.push(fallAwardTitle);
          lastHsRecFall.note = lastHsRecFall.note ? `${lastHsRecFall.note} / ${fallAwardTitle}` : fallAwardTitle;
        }
      }
      baseScoutAdd = 3;
      amateur.hsKoshienAppearances++;
    } else if (teamPower >= 50) {
      resultMsg = hsCountry === "KR"
        ? `後期週末リーグ上位。全国大会では惜しくも上位進出を逃す。`
        : (hsCountry === "TW"
          ? `黒豹旗32強進出。木棒組強豪の前に惜敗。`
          : `秋季県大会ベスト4。センバツ出場は惜しくも逃す。`);
      baseScoutAdd = 4;
    } else {
      resultMsg = hsCountry === "KR"
        ? `後期週末リーグ敗退。冬の厳しい練習で出直しを図る。`
        : (hsCountry === "TW"
          ? `黒豹旗序盤敗退。木製バット対応とフィジカル強化に励む。`
          : `秋季大会初戦敗退。冬の厳しい練習で出直しを図る。`);
      baseScoutAdd = 1;
    }

    const mult = amateur.hsMult || 1.00;
    const roleScoutScale = roleStatus === "スタメン" ? 1.0 : (roleStatus === "控え" ? 0.45 : 0.15);
    const scaledBaseAdd = roleStatus === "ベンチ外"
      ? (baseScoutAdd >= 3 ? 1 : 0)
      : Math.max(1, Math.round(baseScoutAdd * mult * roleScoutScale));
    const scoutAdd = scaledBaseAdd + senbatsuBonusPt;
    amateur.scoutPoint += scoutAdd;
    const fallLogTag = hsCountry === "KR"
      ? `高校${amateur.year}年 後期週末リーグ・全国大会`
      : (hsCountry === "TW" ? `高校${amateur.year}年 中信盃・黒豹旗` : `高校${amateur.year}年 秋季大会`);
    logAmateur(`🍁 【${fallLogTag}（${roleStatus}）】 ${resultMsg} (スカウト評価+${scoutAdd})${growthStr}`);

    amateur.year++;
    amateur.seasonStep = "SPRING_PRACTICE";
  }

  renderAmateurUI();
  saveGameState("amateur");
}

/**
 * 大学・社会人の年度別成績（木製バット・投高打低・リーグレベル差）をドラフト評価へ変換する
 */
function evaluateAmateurDraftPerformance(bgLabel = "高卒") {
  const recs = (typeof amateur !== "undefined" && amateur && Array.isArray(amateur.seasonRecords))
    ? amateur.seasonRecords
    : [];
  const s = player.stats || {};
  const isP = Boolean(player.isPitcher);
  const isSpecialist = isP
    ? ((s.velocity || 0) >= 62 || (s.breaking || 0) >= 62)
    : (((player.posKey === "C" || player.posKey === "SS" || player.posKey === "2B") && (s.defense || 0) >= 58) || (s.speed || 0) >= 68);

  if (bgLabel.includes("大卒")) {
    const colRecs = recs.filter(r => r && r.category === "大学野球");
    if (colRecs.length === 0) return { perfAdj: 0, forceSnubBoost: 0, isSpecialist, summary: "" };
    const teamLbl = colRecs[colRecs.length - 1].teamLabel || "";
    const isNationalLeague = teamLbl.includes("名門");
    const isDiv2League = (teamLbl.includes("2部") || teamLbl.includes("二級") || teamLbl.includes("新興")) && !teamLbl.includes("1部") && !teamLbl.includes("一級");
    // 地方1部は打率+.022/防御率-0.25、地方2部は打率+.060/防御率-0.65のハードルを要求
    const avgOffset = isNationalLeague ? 0 : (isDiv2League ? 0.060 : 0.022);
    const eraOffset = isNationalLeague ? 0 : (isDiv2League ? -0.65 : -0.25);
    const recentRecs = colRecs.length >= 2 ? colRecs.slice(-2) : colRecs;

    const evalCollegeSlice = (sliceRecs) => {
      if (isP) {
        let totIp = 0, totW = 0, totSO = 0, weightedEra = 0;
        sliceRecs.forEach(r => {
          const ip = (r.ipOuts || 0) / 3;
          totIp += ip;
          totW += (r.w || 0);
          totSO += (r.so || 0);
          const er = parseFloat(r.era);
          if (!isNaN(er) && ip > 0) weightedEra += er * ip;
        });
        const careerEra = totIp > 0 ? (weightedEra / totIp) : 4.50;
        const effEra = careerEra - eraOffset;
        const k9 = totIp > 0 ? (totSO * 9) / totIp : 6.0;
        const scale = sliceRecs.length <= 2 ? 0.55 : 1.0;
        let perfAdj = 0;
        if (totIp >= 120 * scale && effEra <= 2.00 && totW >= Math.round(15 * scale) && k9 >= 9.0) perfAdj += 11;
        else if (totIp >= 85 * scale && effEra <= 2.60 && totW >= Math.round(8 * scale) && k9 >= 7.8) perfAdj += 6;
        else if (totIp >= 50 * scale && effEra <= 3.20 && totW >= Math.round(3 * scale)) perfAdj += 2;
        else if (effEra >= 3.85 && !isSpecialist) perfAdj -= 5;
        return { perfAdj, summary: `${Math.round(totIp)}回 ${totW}勝 防御率${careerEra.toFixed(2)} K/9 ${k9.toFixed(1)}` };
      } else {
        const batSliceRecs = sliceRecs.filter(r => r && typeof r.ab === "number");
        const activeBatRecs = batSliceRecs.length > 0 ? batSliceRecs : sliceRecs;
        let totAB = 0, totH = 0, totHR = 0, weightedOps = 0;
        activeBatRecs.forEach(r => {
          const ab = r.ab || 0;
          totAB += ab;
          totH += (r.h || 0);
          totHR += (r.hr || 0);
          const op = parseFloat(r.ops);
          if (!isNaN(op) && ab > 0) weightedOps += op * ab;
        });
        const careerAvg = totAB > 0 ? (totH / totAB) : 0.220;
        const careerOps = totAB > 0 ? (weightedOps / totAB) : 0.620;
        const effAvg = careerAvg - avgOffset;
        const scale = activeBatRecs.length <= 2 ? 0.55 : (activeBatRecs.length === 3 ? 0.78 : 1.0);
        let perfAdj = 0;
        if (totAB >= Math.round(220 * scale) && effAvg >= 0.320 && careerOps >= 0.930 && totHR >= Math.round(10 * scale)) perfAdj += 11;
        else if (totAB >= Math.round(170 * scale) && effAvg >= 0.290 && careerOps >= 0.810) perfAdj += 6;
        else if (totAB >= Math.round(110 * scale) && effAvg >= 0.265 && careerOps >= 0.720) perfAdj += 2;
        else if (effAvg < 0.240 && !isSpecialist) perfAdj -= 5;
        return { perfAdj, summary: `打率.${Math.round(careerAvg * 1000).toString().padStart(3, "0")} ${totHR}本 OPS.${Math.round(careerOps * 1000).toString().padStart(3, "0")}` };
      }
    };

    const fullEval = evalCollegeSlice(colRecs);
    const recentEval = evalCollegeSlice(recentRecs);
    // 大器晩成救済：4年間通算と3・4年次（直近2年）のどちらか高い方を採用
    const useRecent = recentEval.perfAdj > fullEval.perfAdj;
    let bestPerfAdj = useRecent ? recentEval.perfAdj : fullEval.perfAdj;
    const bestSummary = useRecent ? `直近2年 ${recentEval.summary}` : `大学通算 ${fullEval.summary}`;

    const isRegRole = (r) => {
      const n = (r && r.note) ? r.note : "";
      return n.includes("主力レギュラー") || n.includes("主戦エース") || n.includes("守護神") || n.includes("先発ローテ") || n.includes("主力リリーフ") || n.includes("先発・主軸") || (n.includes("レギュラー") && !n.includes("準レギュラー"));
    };
    const lastColNote = colRecs[colRecs.length - 1].note || "";
    const hadRegularInUpperYears = recentRecs.some(r => isRegRole(r));
    let forceSnubBoost = 0;
    let snubProbCap = 0.78;
    let maxDraftRankFloor = 1; // 1 = 上位指名可, 4 = 最高4位まで, 5 = 最高5位まで

    if (lastColNote.includes("ベンチ外")) {
      bestPerfAdj -= 18;
      forceSnubBoost = isSpecialist ? 0.65 : 0.85;
      snubProbCap = 0.96;
      maxDraftRankFloor = 6;
    } else if (lastColNote.includes("控え")) {
      bestPerfAdj -= 14;
      forceSnubBoost = isSpecialist ? 0.50 : 0.72;
      snubProbCap = 0.90;
      maxDraftRankFloor = 6;
    } else if (!hadRegularInUpperYears) {
      // 3・4年次ともに準レギュラー以下（一度もレギュラーを掴めなかった）
      bestPerfAdj -= 4;
      forceSnubBoost = isSpecialist ? 0.18 : 0.30;
      snubProbCap = 0.75;
      maxDraftRankFloor = 4;
    } else if (lastColNote.includes("準レギュラー")) {
      // 3年次はレギュラーだったが4年次に準レギュラーへ後退
      bestPerfAdj -= 2;
      forceSnubBoost = 0.12;
      snubProbCap = 0.72;
      maxDraftRankFloor = 4;
    }
    // 大学タイトル・代表・全国大会実績ボーナス（主力レギュラー以上・最大+8pt）
    if (maxDraftRankFloor === 1 && Array.isArray(amateur && amateur.collegeTitles) && amateur.collegeTitles.length > 0) {
      let colTitleBonus = 0;
      const cTitles = amateur.collegeTitles;
      if (cTitles.some(t => /大学日本代表|韓国大学代表|台湾大学代表/.test(t))) colTitleBonus += 4;
      if (cTitles.some(t => /大学全国大会ベスト4/.test(t))) colTitleBonus += 3;
      else if (cTitles.some(t => /大学全国大会出場/.test(t))) colTitleBonus += 2;
      const leaguePersonalTitles = cTitles.filter(t => !/大学日本代表|韓国大学代表|台湾大学代表|大学全国大会|入替戦勝利/.test(t));
      colTitleBonus += Math.min(4, leaguePersonalTitles.length * 2);
      bestPerfAdj += Math.min(8, colTitleBonus);
    }
    return { perfAdj: bestPerfAdj, forceSnubBoost, snubProbCap, maxDraftRankFloor, isSpecialist, summary: bestSummary };
  }

  if (bgLabel.includes("社会人") && !bgLabel.includes("独立")) {
    const corpRecs = recs.filter(r => r && r.category === "社会人野球");
    if (corpRecs.length === 0) return { perfAdj: 0, forceSnubBoost: 0, snubProbCap: 0.78, maxDraftRankFloor: 1, isSpecialist, summary: "" };
    const latest = corpRecs[corpRecs.length - 1];
    const teamLbl = latest.teamLabel || "";
    const isTopCorp = teamLbl.includes("超名門");
    const avgOffset = isTopCorp ? 0 : 0.030;
    const eraOffset = isTopCorp ? 0 : -0.35;

    const isCorpRegRole = (r) => {
      const n = (r && r.note) ? r.note : "";
      return n.includes("主力レギュラー") || n.includes("主戦エース") || n.includes("守護神") || n.includes("先発ローテ") || n.includes("主力リリーフ") || n.includes("先発・主軸") || (n.includes("レギュラー") && !n.includes("準レギュラー"));
    };
    const hadAnyRegularInCorp = corpRecs.some(r => isCorpRegRole(r));
    const corpNote = latest.note || "";
    let maxDraftRankFloor = 1;
    let snubProbCap = 0.80;

    if (isP) {
      const ip = (latest.ipOuts || 0) / 3;
      const era = parseFloat(latest.era) || 4.00;
      const effEra = era - eraOffset;
      const k9 = ip > 0 ? ((latest.so || 0) * 9) / ip : 6.0;
      let perfAdj = 0;
      let forceSnubBoost = 0;
      if (ip >= 30 && effEra <= 2.10 && k9 >= 8.3) perfAdj += 5;
      else if (ip >= 22 && effEra <= 2.75 && k9 >= 7.3) perfAdj += 2;
      else if (ip >= 15 && effEra <= 3.20) perfAdj += 0;
      else if (effEra >= 3.40 && k9 < 6.5 && !isSpecialist) {
        perfAdj -= 9;
        forceSnubBoost = 0.22;
      } else if (ip < 12) {
        perfAdj -= 7;
        forceSnubBoost = 0.22;
      }
      if (corpNote.includes("ベンチ外")) {
        perfAdj -= 18;
        forceSnubBoost = Math.max(forceSnubBoost, isSpecialist ? 0.78 : 0.90);
        snubProbCap = 0.97;
        maxDraftRankFloor = 6;
      } else if (corpNote.includes("控え")) {
        perfAdj -= 14;
        forceSnubBoost = Math.max(forceSnubBoost, isSpecialist ? 0.68 : 0.82);
        snubProbCap = 0.93;
        maxDraftRankFloor = 5;
      } else if (corpNote.includes("準レギュラー") || !hadAnyRegularInCorp) {
        perfAdj -= (hadAnyRegularInCorp ? 3 : 6);
        forceSnubBoost = Math.max(forceSnubBoost, hadAnyRegularInCorp ? 0.20 : 0.36);
        snubProbCap = 0.78;
        maxDraftRankFloor = 4;
      }
      return { perfAdj, forceSnubBoost, snubProbCap, maxDraftRankFloor, isSpecialist, summary: `社会人直近 ${Math.round(ip)}回 防御率${era.toFixed(2)} K/9 ${k9.toFixed(1)}` };
    } else {
      const ab = latest.ab || 0;
      const avg = parseFloat(latest.avg) || 0.220;
      const ops = parseFloat(latest.ops) || 0.620;
      const hr = latest.hr || 0;
      const effAvg = avg - avgOffset;
      let perfAdj = 0;
      let forceSnubBoost = 0;
      if (ab >= 65 && effAvg >= 0.315 && ops >= 0.870) perfAdj += 5;
      else if (ab >= 50 && effAvg >= 0.280 && ops >= 0.765) perfAdj += 2;
      else if (ab >= 35 && effAvg >= 0.260 && ops >= 0.695) perfAdj += 0;
      else if ((effAvg < 0.255 && ops < 0.680 && !isSpecialist) || ab < 20) {
        perfAdj -= 9;
        forceSnubBoost = 0.22;
      }
      if (corpNote.includes("ベンチ外")) {
        perfAdj -= 18;
        forceSnubBoost = Math.max(forceSnubBoost, isSpecialist ? 0.78 : 0.90);
        snubProbCap = 0.97;
        maxDraftRankFloor = 6;
      } else if (corpNote.includes("控え")) {
        perfAdj -= 14;
        forceSnubBoost = Math.max(forceSnubBoost, isSpecialist ? 0.68 : 0.82);
        snubProbCap = 0.93;
        maxDraftRankFloor = 5;
      } else if (corpNote.includes("準レギュラー") || !hadAnyRegularInCorp) {
        perfAdj -= (hadAnyRegularInCorp ? 3 : 6);
        forceSnubBoost = Math.max(forceSnubBoost, hadAnyRegularInCorp ? 0.20 : 0.36);
        snubProbCap = 0.78;
        maxDraftRankFloor = 4;
      }
      return { perfAdj, forceSnubBoost, snubProbCap, maxDraftRankFloor, isSpecialist, summary: `社会人直近 打率.${Math.round(avg * 1000).toString().padStart(3, "0")} ${hr}本 OPS.${Math.round(ops * 1000).toString().padStart(3, "0")}` };
    }
  }

  return { perfAdj: 0, forceSnubBoost: 0, isSpecialist, summary: "" };
}

function getDraftSnubInfo(scoutPt, bgLabel = "高卒", candidateAge = null, options = null) {
  const pt = scoutPt || 0;
  let rankLabel = "E";
  let prob = 1.0;
  if (pt >= 80) {
    rankLabel = "S";
    prob = 0.008;
  } else if (pt >= 65) {
    rankLabel = "A";
    prob = 0.02;
  } else if (pt >= 50) {
    rankLabel = "B";
    prob = 0.04;
  } else if (pt >= 35) {
    rankLabel = "C";
    prob = 0.16;
  } else if (pt >= 20) {
    rankLabel = "D";
    prob = 0.48;
  } else if (pt >= 12) {
    rankLabel = "E";
    prob = bgLabel.includes("社会人") ? 0.82 : 0.78;
  }

  if (bgLabel.includes("独立")) {
    const s = player.stats || {};
    const maxStat = Math.max(...getStatKeys(player.isPitcher).map(k => s[k] || 0));
    const hasIndieTitle = Array.isArray(amateur && amateur.indTitles) && amateur.indTitles.length > 0;
    const isCatcherDef = !player.isPitcher && player.posKey === "C" && (s.defense || 0) >= 60 && (s.arm || 0) >= 58;
    const age = candidateAge || 20;
    // 独立リーグは素の指名率を抑え、年齢が上がるほど指名可能性がどんどん下がる（上書きしない）
    let indBaseDraft = 0.14;
    if (pt >= 65) indBaseDraft = 0.72;
    else if (pt >= 50) indBaseDraft = 0.56;
    else if (pt >= 38) indBaseDraft = 0.44;
    else if ((maxStat >= 78 || hasIndieTitle || isCatcherDef) && pt >= 32) indBaseDraft = 0.38;
    else if (pt >= 33) indBaseDraft = 0.32;
    else if (pt >= 28) indBaseDraft = 0.24;

    if (hasIndieTitle) indBaseDraft = Math.min(0.85, indBaseDraft + 0.10);
    if (maxStat >= 78) indBaseDraft = Math.min(0.85, indBaseDraft + 0.05);
    if (isCatcherDef) indBaseDraft = Math.min(0.85, indBaseDraft + 0.08);

    const indAgeDecay = Math.pow(19 / Math.max(19, age), 1.90)
      * (age >= 25 ? Math.max(0.28, 1.0 - (age - 24) * 0.14) : 1.0);
    // 26歳を超えると事実上ドラフト指名不可
    const indDraftProb = age > 26
      ? 0.01
      : Math.max(0.03, Math.min(0.88, indBaseDraft * indAgeDecay));
    prob = 1.0 - indDraftProb;
  } else if (bgLabel.includes("社会人") && pt >= 12) {
    // 社会人は指名確率が年齢と反比例して下がり、25歳以降は年齢減点がさらに重く二大大会のタイトル・賞が必須級になる
    const age = candidateAge || (bgLabel === "大卒社会人" ? 24 : 21);
    const baseDraftProb = Math.max(0.05, 1.0 - prob);
    const hasMajorCorpTitle = Array.isArray(amateur && amateur.corpTitles)
      && amateur.corpTitles.some(t => /都市対抗|橋戸賞|久慈賞|若獅子賞|小野賞|日本選手権|社会人/.test(t));
    const over25Penalty = age >= 25 ? Math.max(0.18, 1.0 - (age - 24) * 0.25) : 1.0;
    const titleGateMult = (age >= 25 && !hasMajorCorpTitle) ? 0.35 : 1.0;
    const ageInverseDecay = Math.pow(21 / Math.max(21, age), 2.1) * over25Penalty * titleGateMult;
    const draftProb = Math.max(0.03, Math.min(0.99, baseDraftProb * ageInverseDecay));
    prob = 1.0 - draftProb;
  }
  const amatPerf = evaluateAmateurDraftPerformance(bgLabel);
  if (amatPerf.forceSnubBoost > 0) {
    const cap = typeof amatPerf.snubProbCap === "number" ? amatPerf.snubProbCap : 0.78;
    prob = Math.min(cap, prob + amatPerf.forceSnubBoost);
  } else if (amatPerf.perfAdj >= 6) {
    prob = Math.max(0.005, prob * 0.55);
  }
  if (bgLabel.includes("社会人") && !bgLabel.includes("独立") && amateur && amateur.corpTeamLabel && amateur.corpTeamLabel.includes("クラブ")) {
    // クラブ・新興社会人はスカウトの視察機会が少なく、企業名門より指名漏れリスクが高い
    prob = Math.min(0.85, prob + (pt >= 60 ? 0.08 : 0.18));
  }
  const ignoreQ = Boolean(options && options.ignoreDraftQuestionnaires);
  if (!ignoreQ && typeof amateur !== "undefined" && amateur && amateur.draftQuestionnaires && Array.isArray(amateur.draftQuestionnaires.teams)) {
    const qStage = amateur.draftQuestionnaires.stage;
    const isMatchedQ = (bgLabel === "高卒" && qStage === "HS_DECISION") || (bgLabel === "大卒" && qStage === "COLLEGE_DECISION");
    if (isMatchedQ && amateur.draftQuestionnaires.teams.length === 0) {
      // 調査書0球団時は極めて低い確率（サプライズ指名約6%）を除き指名漏れ
      prob = Math.max(prob, 0.94);
    }
  }
  if (typeof player !== "undefined" && player && player.stealReason) {
    // 訳あり大物は評価は低くても下位・育成で拾われやすい
    prob = Math.min(prob, 0.04);
  }
  return { snubbed: Math.random() < prob, rankLabel, prob, draftProb: Math.round((1.0 - prob) * 100), pt };
}

/**
 * 大学・社会人・独立リーグの1シーズン成績レコードとタイトル・1行サマリーを生成する
 */
function generateAmateurOrIndieSeasonRecord({ category, yearLabel, age, teamLabel, perfRoll = 0.5, gamesBase = 28, isIndie = false, reqShift = 0, titles: extraTitles = [] }) {
  const s = player.stats || {};
  const isP = Boolean(player.isPitcher);
  const keys = getStatKeys(isP);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const mainKeys = isP ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
  const mainAvg = mainKeys.reduce((acc, k) => acc + (s[k] || 0), 0) / mainKeys.length;
  let effectiveMainAvg = mainAvg;
  let specialistSeasonBonus = 0;
  if (!isP) {
    const spd = s.speed || 0;
    const def = s.defense || 0;
    const arm = s.arm || 0;
    const toolMainAvg = (
      Math.max(s.contact || 0, spd * 0.92, def * 0.92)
      + Math.max(s.power || 0, spd * 0.85, def * 0.85)
      + Math.max(s.eye || 0, (spd + def) * 0.45)
    ) / 3;
    effectiveMainAvg = Math.max(mainAvg, toolMainAvg);
    const isCenterLine = player.posKey === "C" || player.posKey === "SS" || player.posKey === "2B";
    if (spd >= 58) specialistSeasonBonus += Math.min(5.0, (spd - 55) * 0.28);
    if (def >= 58 && player.posKey !== "DH") {
      specialistSeasonBonus += Math.min(5.5, (def - 55) * 0.28 + (isCenterLine ? 1.5 : 0) + (arm >= 64 ? 0.8 : 0));
    }
    specialistSeasonBonus = Math.min(7.5, specialistSeasonBonus);
  }
  const evalAbility = avgStat * 0.55 + effectiveMainAvg * 0.45;
  const adjAbility = evalAbility - reqShift;
  const titles = [];
  if (Array.isArray(extraTitles)) {
    extraTitles.forEach(t => { if (t && !titles.includes(t)) titles.push(t); });
  }

  // 大学・社会人・独立リーグの能力＋当年パフォーマンス(perfRoll)＋所属レベル(reqShift)＋走守一芸評価を統合して立場・出場数・成績を決定
  const isReliever = isP && (player.pitcherRole || "SP") !== "SP";
  const seasonScore = adjAbility + specialistSeasonBonus + (perfRoll - 0.5) * 8.5;
  let roleTier = "REGULAR";
  let usageRatio = 1.0;
  let roleNote = "";

  if (isIndie) {
    if (seasonScore >= 48.0) {
      roleTier = "ACE_MAIN";
      usageRatio = 0.92 + Math.random() * 0.08;
      roleNote = isP ? (isReliever ? "守護神・主戦救援" : "主戦エース") : "不動のレギュラー";
    } else if (seasonScore >= 42.0) {
      roleTier = "REGULAR";
      usageRatio = 0.74 + Math.random() * 0.14;
      roleNote = isP ? (isReliever ? "主力リリーフ" : "先発ローテ") : "レギュラー";
    } else {
      roleTier = "SEMI";
      usageRatio = 0.48 + Math.random() * 0.18;
      roleNote = isP ? (isReliever ? "中継ぎ(準レギュラー)" : "谷間先発(準レギュラー)") : "準レギュラー";
    }
  } else {
    const tAce = category === "社会人野球" ? 47.0 : 45.0;
    const tReg = category === "社会人野球" ? 42.8 : 40.8;
    const tSemi = category === "社会人野球" ? 38.6 : 36.6;
    const tBench = category === "社会人野球" ? 34.6 : 32.6;
    if (seasonScore >= tAce) {
      roleTier = "ACE_MAIN";
      usageRatio = 0.92 + Math.random() * 0.08;
      roleNote = isP ? (isReliever ? "守護神・主戦救援" : "主戦エース") : "主力レギュラー";
    } else if (seasonScore >= tReg) {
      roleTier = "REGULAR";
      usageRatio = 0.74 + Math.random() * 0.14;
      roleNote = isP ? (isReliever ? "主力リリーフ" : "先発ローテ") : "レギュラー";
    } else if (seasonScore >= tSemi) {
      roleTier = "SEMI";
      usageRatio = 0.48 + Math.random() * 0.18;
      roleNote = isP ? (isReliever ? "中継ぎ(準レギュラー)" : "谷間先発(準レギュラー)") : "準レギュラー";
    } else if (seasonScore >= tBench) {
      roleTier = "BENCH";
      usageRatio = 0.20 + Math.random() * 0.16;
      roleNote = isP ? "控え登板" : "控え・途中出場";
    } else {
      roleTier = "OUT";
      usageRatio = 0.04 + Math.random() * 0.08;
      roleNote = isP ? "ベンチ外・登板僅少" : "ベンチ外・出場僅少";
    }
  }

  if (isP) {
    let g = 0;
    let ip = 0;
    let rawEra = 3.20;
    let rawWhip = 1.25;

    if (isIndie) {
      const fullG = isReliever ? 40 : 21;
      g = Math.max(1, Math.round(fullG * usageRatio));
      const ipPerG = isReliever
        ? (1.0 + Math.min(0.5, usageRatio * 0.4) + Math.random() * 0.25)
        : ((3.4 + usageRatio * 3.0) + Math.max(0, (s.stamina || 50) - 45) * 0.035 + Math.random() * 0.5);
      ip = Math.max(1, Math.round(g * ipPerG));
      rawEra = Math.max(0.85, Math.min(5.20, 3.15 - (evalAbility - 48) * 0.065 - (perfRoll - 0.5) * 1.30 + (Math.random() * 0.4 - 0.2)));
      rawWhip = Math.max(0.75, Math.min(1.62, 1.24 - (evalAbility - 48) * 0.012 - (perfRoll - 0.5) * 0.20 + (Math.random() * 0.10 - 0.05)));
    } else if (roleTier === "ACE_MAIN") {
      g = isReliever ? (14 + Math.floor(Math.random() * 5)) : (10 + Math.floor(Math.random() * 4));
      ip = isReliever
        ? Math.min(26, Math.max(18, Math.round(g * (1.25 + Math.random() * 0.25))))
        : Math.min(85, Math.max(65, Math.round(g * (6.2 + Math.random() * 0.7))));
      rawEra = Math.max(1.05, Math.min(2.20, 1.85 - Math.max(0, (evalAbility - 46) * 0.032) - Math.max(0, (perfRoll - 0.5) * 0.55) + (Math.random() * 0.28 - 0.14)));
      rawWhip = Math.max(0.76, Math.min(1.12, 0.98 - Math.max(0, (evalAbility - 46) * 0.008) + (Math.random() * 0.08 - 0.04)));
    } else if (roleTier === "REGULAR") {
      g = isReliever ? (11 + Math.floor(Math.random() * 5)) : (7 + Math.floor(Math.random() * 4));
      ip = isReliever
        ? Math.min(20, Math.max(13, Math.round(g * (1.15 + Math.random() * 0.20))))
        : Math.min(62, Math.max(42, Math.round(g * (5.4 + Math.random() * 0.7))));
      rawEra = Math.max(2.00, Math.min(2.90, 2.52 - ((evalAbility - 44) * 0.025) - (perfRoll - 0.5) * 0.42 + (Math.random() * 0.26 - 0.13)));
      rawWhip = Math.max(0.96, Math.min(1.26, 1.12 - ((evalAbility - 44) * 0.006) + (Math.random() * 0.08 - 0.04)));
    } else if (roleTier === "SEMI") {
      g = isReliever ? (7 + Math.floor(Math.random() * 4)) : (5 + Math.floor(Math.random() * 3));
      ip = isReliever
        ? Math.min(14, Math.max(8, Math.round(g * (1.05 + Math.random() * 0.20))))
        : Math.min(38, Math.max(22, Math.round(g * (4.3 + Math.random() * 0.6))));
      rawEra = Math.max(2.60, Math.min(3.60, 3.12 - ((evalAbility - 41) * 0.020) - (perfRoll - 0.5) * 0.35 + (Math.random() * 0.28 - 0.14)));
      rawWhip = Math.max(1.12, Math.min(1.42, 1.26 + (Math.random() * 0.10 - 0.05)));
    } else if (roleTier === "BENCH") {
      g = 2 + Math.floor(Math.random() * 4);
      ip = isReliever
        ? Math.min(7, Math.max(3, Math.round(g * (1.0 + Math.random() * 0.3))))
        : Math.min(12, Math.max(4, Math.round(g * (1.8 + Math.random() * 0.6))));
      rawEra = Math.max(3.30, Math.min(4.80, 4.00 - (perfRoll - 0.5) * 0.45 + (Math.random() * 0.36 - 0.18)));
      rawWhip = Math.max(1.28, Math.min(1.62, 1.44 + (Math.random() * 0.12 - 0.06)));
    } else {
      g = Math.random() < 0.55 ? 0 : 1;
      ip = g === 0 ? 0 : (1 + Math.floor(Math.random() * 2));
      rawEra = g === 0 ? 0 : (4.50 + Math.random() * 1.80);
      rawWhip = g === 0 ? 0 : (1.50 + Math.random() * 0.30);
    }

    const kPerIp = Math.max(0.55, Math.min(1.42, 0.82 + ((s.velocity || 45) + (s.breaking || 45) - 90) * 0.0062 + (perfRoll - 0.5) * 0.18));
    const so = ip > 0 ? Math.max(0, Math.round(ip * kPerIp)) : 0;

    let w = 0, l = 0, sv = 0;
    if (g > 0 && ip > 0) {
      if (isReliever) {
        if (roleTier === "ACE_MAIN") {
          sv = isIndie ? Math.round(g * 0.52) : (6 + Math.floor(Math.random() * 6));
          w = 1 + Math.floor(Math.random() * 3);
          l = Math.random() < 0.45 ? 1 : 0;
        } else if (roleTier === "REGULAR") {
          sv = isIndie ? Math.round(g * 0.25) : (2 + Math.floor(Math.random() * 4));
          w = 1 + Math.floor(Math.random() * 2);
          l = 1 + Math.floor(Math.random() * 2);
        } else if (roleTier === "SEMI") {
          sv = Math.random() < 0.35 ? 1 : 0;
          w = Math.random() < 0.55 ? 1 : 0;
          l = 1 + Math.floor(Math.random() * 2);
        } else {
          sv = 0;
          w = 0;
          l = Math.random() < 0.50 ? 1 : 0;
        }
      } else {
        const decisions = Math.max(0, Math.round(g * Math.min(0.82, 0.42 + usageRatio * 0.36)));
        const winShare = roleTier === "ACE_MAIN"
          ? Math.max(0.65, Math.min(0.88, 0.72 + (2.00 - rawEra) * 0.12))
          : (roleTier === "REGULAR"
            ? Math.max(0.50, Math.min(0.75, 0.60 + (2.60 - rawEra) * 0.10))
            : (roleTier === "SEMI" ? 0.42 : 0.20));
        w = Math.max(0, Math.round(decisions * winShare));
        l = Math.max(0, decisions - w);
      }
    }

    let indieTitleBonusPt = 0;
    if (isIndie) {
      const qualIp = Math.max(68, Math.round((gamesBase || 68) * 1.0));
      const qualRelG = Math.max(32, Math.round((gamesBase || 68) * 0.46));
      const hasHighPitchAbil = avgStat >= 55 && evalAbility >= 57;
      if (!isReliever && ip >= qualIp && rawEra <= 1.45 && hasHighPitchAbil) { titles.push("独立L最優秀防御率"); indieTitleBonusPt += 6; }
      const winPctNum = (w + l) > 0 ? (w / (w + l)) : 0;
      if (!isReliever && ip >= qualIp && w >= Math.max(12, Math.round((gamesBase || 68) * 0.18)) && winPctNum >= 0.750 && rawEra <= 2.30 && hasHighPitchAbil) { titles.push("独立L最多勝"); indieTitleBonusPt += 6; }
      if (isReliever && g >= qualRelG && sv >= Math.max(24, Math.round((gamesBase || 68) * 0.34)) && rawEra <= 1.85 && hasHighPitchAbil && (s.breaking || 0) >= 56) { titles.push("独立L最多セーブ"); indieTitleBonusPt += 5; }
      if (!isReliever && ip >= qualIp && so >= Math.max(125, Math.round(qualIp * 1.30)) && avgStat >= 54 && ((s.velocity || 0) >= 62 || (s.breaking || 0) >= 62)) { titles.push("独立L最多奪三振"); indieTitleBonusPt += 5; }
      const isTeamChamp = Math.random() < (reqShift >= 0 ? 0.55 : 0.30);
      if ((titles.length >= 2 && isTeamChamp && avgStat >= 58) || (!isReliever && ip >= qualIp && rawEra <= 1.20 && w >= Math.max(13, Math.round((gamesBase || 68) * 0.20)) && avgStat >= 58)) {
        titles.push("独立LMVP");
        indieTitleBonusPt += 10;
      }
      indieTitleBonusPt = Math.min(14, indieTitleBonusPt);
    } else if (category === "大学野球" && roleTier === "ACE_MAIN") {
      if (rawEra <= 1.55 && (w >= 6 || sv >= 7) && (ip >= 60 || (isReliever && ip >= 20))) titles.push("リーグ最優秀投手");
    } else if (category === "社会人野球" && roleTier === "ACE_MAIN") {
      if (rawEra <= 1.65 && (w >= 5 || sv >= 7) && (ip >= 60 || (isReliever && ip >= 20))) titles.push("社会人年間ベストナイン");
    }

    const eraStr = g > 0 ? rawEra.toFixed(2) : "-.--";
    const whipStr = g > 0 ? rawWhip.toFixed(2) : "-.--";
    let twBatSummaryText = "";
    let twBatRecObj = null;
    if (typeof isTwoWayActive === "function" && isTwoWayActive(player) && player.batStats) {
      const bs = player.batStats;
      const bG = Math.max(0, Math.round((gamesBase || 28) * Math.min(0.95, Math.max(0.25, usageRatio * 0.92))));
      if (bG > 0) {
        const bAB = Math.max(bG, Math.round(bG * (roleTier === "ACE_MAIN" || roleTier === "REGULAR" ? 3.5 : 2.3)));
        const bRawAvg = Math.max(0.185, Math.min(0.415, 0.255 + ((bs.contact || 45) - 46) * 0.0028 + (perfRoll - 0.5) * 0.06));
        const bH = Math.max(0, Math.round(bAB * bRawAvg));
        const bHR = Math.max(0, Math.round((bAB / 42) * Math.max(0.2, ((bs.power || 45) - 36) / 14) * (0.85 + Math.random() * 0.35)));
        const bRBI = Math.max(bHR, Math.round(bH * 0.45 + bHR * 1.5));
        const bSB = Math.max(0, Math.round(bG * Math.max(0, (bs.speed || 45) - 46) * 0.006));
        const bAvgVal = bH / bAB;
        const bAvgStr = bAvgVal.toFixed(3).replace(/^0/, "");
        const bOpsVal = Math.min(1.300, bAvgVal * 2.15 + (bHR / bAB) * 2.9 + ((bs.eye || 45) - 45) * 0.002 + 0.07);
        const bOpsStr = bOpsVal.toFixed(3).replace(/^0/, "");
        twBatRecObj = { g: bG, ab: bAB, h: bH, hr: bHR, rbi: bRBI, sb: bSB, avg: bAvgStr, ops: bOpsStr };
        twBatSummaryText = ` ／ ⚡打撃: ${bG}試 ${bAvgStr} ${bHR}本 ${bRBI}点 OPS${bOpsStr}`;
        if (category === "大学野球" && bAB >= 65 && bAvgVal >= 0.365) {
          titles.push("リーグ首位打者(二刀流)");
        } else if (category === "大学野球" && bAB >= 65 && bHR >= 6) {
          titles.push("大学リーグ本塁打王(二刀流)");
        } else if (category === "社会人野球" && bAB >= 65 && (bAvgVal >= 0.355 || bOpsVal >= 0.960)) {
          titles.push("社会人ベストナイン(打)");
        } else if (isIndie && bAB >= 140 && bAvgVal >= 0.365) {
          titles.push("独立L打撃タイトル(二刀流)");
          indieTitleBonusPt = Math.min(16, indieTitleBonusPt + 4);
        }
      }
    }
    const summaryText = (g === 0
      ? `0登板(${roleNote}) 公式戦登板なし`
      : (isReliever
        ? `${g}登板(${roleNote}) ${w}勝${l}敗${sv}S / ${ip}.0回 ${so}奪三振 / 防御率${eraStr}`
        : `${g}登板(${roleNote}) ${w}勝${l}敗 / ${ip}.0回 ${so}奪三振 / 防御率${eraStr}`)) + twBatSummaryText;

    return {
      summaryText,
      batStatsRec: twBatRecObj,
      titles,
      indieTitleBonusPt,
      usageRatio,
      roleNote,
      record: {
        category,
        yearLabel,
        age,
        teamLabel,
        g,
        w,
        l,
        sv,
        ipOuts: ip * 3,
        ipStr: `${ip}.0`,
        so,
        era: eraStr,
        whip: whipStr,
        titles,
        note: titles.length > 0 ? `${roleNote} / ${titles.join("・")}` : roleNote
      }
    };
  } else {
    let g = 0;
    let ab = 0;
    let rawAvg = 0.250;

    if (isIndie) {
      const fullG = gamesBase || 68;
      g = Math.max(1, Math.min(fullG + 2, Math.round(fullG * usageRatio)));
      const abPerG = usageRatio >= 0.70 ? 3.85 : 2.80;
      ab = Math.max(1, Math.round(g * abPerG));
      // 独立リーグはNPB2軍よりやや打高・四球多めの環境（OVR50以上で高打率を残しやすい）
      rawAvg = Math.max(0.205, Math.min(0.420, 0.286 + ((s.contact || 45) - 48) * 0.0026 + (perfRoll - 0.5) * 0.072 + (Math.random() * 0.026 - 0.013)));
    } else if (roleTier === "ACE_MAIN") {
      g = Math.min(gamesBase + 2, Math.max(24, Math.round(gamesBase * (0.93 + Math.random() * 0.09))));
      ab = Math.min(110, Math.max(90, Math.round(g * (3.75 + Math.random() * 0.25))));
      rawAvg = Math.max(0.290, Math.min(0.385, 0.305 + Math.max(0, (s.contact || 45) - 47) * 0.0020 + Math.max(0, (perfRoll - 0.5) * 0.065) + (Math.random() * 0.024 - 0.012)));
    } else if (roleTier === "REGULAR") {
      g = Math.min(25, Math.max(20, Math.round(gamesBase * (0.77 + Math.random() * 0.12))));
      ab = Math.min(90, Math.max(70, Math.round(g * (3.50 + Math.random() * 0.20))));
      rawAvg = Math.max(0.260, Math.min(0.325, 0.276 + ((s.contact || 45) - 46) * 0.0016 + (perfRoll - 0.5) * 0.042 + (Math.random() * 0.022 - 0.011)));
    } else if (roleTier === "SEMI") {
      g = Math.min(19, Math.max(13, Math.round(gamesBase * (0.50 + Math.random() * 0.18))));
      ab = Math.min(60, Math.max(35, Math.round(g * (2.65 + Math.random() * 0.35))));
      rawAvg = Math.max(0.235, Math.min(0.285, 0.252 + ((s.contact || 45) - 44) * 0.0013 + (perfRoll - 0.5) * 0.032 + (Math.random() * 0.020 - 0.010)));
    } else if (roleTier === "BENCH") {
      g = 5 + Math.floor(Math.random() * 8); // 5〜12試合
      ab = Math.min(25, Math.max(8, Math.round(g * (1.60 + Math.random() * 0.40))));
      rawAvg = Math.max(0.190, Math.min(0.255, 0.218 + ((s.contact || 45) - 42) * 0.0012 + (perfRoll - 0.5) * 0.028 + (Math.random() * 0.018 - 0.009)));
    } else {
      g = Math.random() < 0.45 ? 0 : (1 + Math.floor(Math.random() * 3)); // 0〜3試合
      ab = g === 0 ? 0 : Math.min(5, g + Math.floor(Math.random() * 2));
      rawAvg = ab >= 4 ? (Math.random() < 0.45 ? (1 / ab) : 0) : 0;
    }

    let h = 0, hr = 0, rbi = 0, sb = 0;
    let avgStr = ".---", opsStr = ".---", opsVal = 0;

    if (ab > 0) {
      h = Math.max(0, Math.min(ab, Math.round(ab * rawAvg)));
      if (!isIndie && roleTier === "OUT") {
        h = Math.min(h, ab >= 5 ? 1 : 0);
      }
      const actAvg = h / ab;
      const baseHrRate = category === "社会人野球" ? 0.022 : 0.020;
      const roleHrScale = roleTier === "ACE_MAIN" ? 1.15 : (roleTier === "REGULAR" ? 0.95 : (roleTier === "SEMI" ? 0.65 : (roleTier === "BENCH" ? 0.30 : 0)));
      const hrRate = Math.max(0, Math.min(0.110, (baseHrRate + Math.max(0, (s.power || 45) - 38) * 0.0017 + (perfRoll - 0.5) * 0.022) * roleHrScale));
      hr = roleTier === "OUT" ? 0 : Math.min(h, Math.max(0, Math.round(ab * hrRate)));
      rbi = Math.max(hr, Math.round(h * 0.42 + hr * 1.55 + (ab >= 40 ? Math.random() * 4 : 0)));
      const sbRate = Math.max(0, ((s.speed || 45) - 44) * 0.012);
      sb = roleTier === "OUT" ? 0 : Math.max(0, Math.round(g * (Math.min(4.0, ab / Math.max(1, g)) / 3.8) * sbRate * (0.75 + Math.random() * 0.5)));
      const obpBonus = (roleTier === "ACE_MAIN" ? 0.055 : (roleTier === "REGULAR" ? 0.045 : (roleTier === "SEMI" ? 0.036 : 0.028))) + (isIndie ? 0.014 : 0);
      const obpVal = Math.min(0.520, actAvg + obpBonus + Math.max(0, (s.eye || 45) - 45) * 0.0015);
      const slgMult = roleTier === "ACE_MAIN" ? 1.26 : (roleTier === "REGULAR" ? 1.20 : (roleTier === "SEMI" ? 1.14 : 1.08));
      const slgVal = Math.min(0.820, actAvg * slgMult + (hr * 3) / Math.max(1, ab));
      avgStr = actAvg.toFixed(3).replace(/^0/, "");
      opsVal = obpVal + slgVal;
      opsStr = opsVal.toFixed(3).replace(/^0/, "");
    }

    let indieTitleBonusPt = 0;
    if (isIndie) {
      const qualAb = Math.max(210, Math.round((gamesBase || 68) * 3.1));
      const actAvgInd = h / Math.max(1, ab);
      const hasHighBatAbil = avgStat >= 55 && evalAbility >= 57;
      if (ab >= qualAb && actAvgInd >= 0.375 && hasHighBatAbil && (s.contact || 0) >= 60) { titles.push("独立L首位打者"); indieTitleBonusPt += 6; }
      if (ab >= qualAb && hr >= Math.max(20, Math.round((gamesBase || 68) * 0.28)) && hasHighBatAbil && (s.power || 0) >= 62) { titles.push("独立L本塁打王"); indieTitleBonusPt += 6; }
      if (ab >= qualAb && rbi >= Math.max(68, Math.round((gamesBase || 68) * 0.96)) && hasHighBatAbil && ((s.power || 0) >= 58 || (s.contact || 0) >= 58)) { titles.push("独立L打点王"); indieTitleBonusPt += 5; }
      if (ab >= Math.round(qualAb * 0.85) && sb >= Math.max(34, Math.round((gamesBase || 68) * 0.48)) && avgStat >= 52 && (s.speed || 0) >= 68) { titles.push("独立L盗塁王"); indieTitleBonusPt += 5; }
      const isTeamChamp = Math.random() < (reqShift >= 0 ? 0.55 : 0.30);
      if ((titles.length >= 2 && isTeamChamp && avgStat >= 58) || (ab >= qualAb && actAvgInd >= 0.390 && hr >= Math.max(22, Math.round((gamesBase || 68) * 0.32)) && avgStat >= 58)) {
        titles.push("独立LMVP");
        indieTitleBonusPt += 10;
      }
      indieTitleBonusPt = Math.min(14, indieTitleBonusPt);
    } else if (category === "大学野球" && roleTier === "ACE_MAIN") {
      if (ab >= 85 && ((h / Math.max(1, ab)) >= 0.355 || opsVal >= 0.980)) titles.push("リーグ首位打者・B9");
    } else if (category === "社会人野球" && roleTier === "ACE_MAIN") {
      if (ab >= 90 && ((h / Math.max(1, ab)) >= 0.340 || opsVal >= 0.950)) titles.push("社会人ベストナイン");
    }

    const summaryText = ab === 0
      ? `0試合(${roleNote}) 公式戦出場なし`
      : `${g}試合(${roleNote}) 打率${avgStr} (${ab}-${h}) ${hr}本 ${rbi}打点 ${sb}盗塁 OPS ${opsStr}`;
    return {
      summaryText,
      titles,
      indieTitleBonusPt,
      usageRatio,
      roleNote,
      record: {
        category,
        yearLabel,
        age,
        teamLabel,
        g,
        ab,
        h,
        hr,
        rbi,
        sb,
        avg: avgStr,
        ops: opsStr,
        titles,
        note: titles.length > 0 ? `${roleNote} / ${titles.join("・")}` : roleNote
      }
    };
  }
}

function buildDraftSnubMessage(snub, stageLabel) {
  if (snub.pt >= 50) {
    return `【まさかの大波乱】事前評価ではスカウトランク${snub.rankLabel}（${snub.pt}pt）と高く評価されていましたが、各球団の補強ポイント・指名重複や編成事情により、今${stageLabel}ドラフトでの指名は見送られました……。\n`;
  }
  if (snub.pt >= 20) {
    return `事前評価（ランク${snub.rankLabel} / ${snub.pt}pt）で指名候補に挙げられていましたが、ドラフト下位枠での競合・他選手優先の結果、名前が呼ばれることはありませんでした……。\n`;
  }
  return "ドラフト会議で名前が呼ばれることはありませんでした……。\n";
}

/**
 * NPBドラフト対象ルート（日本ルート・日本留学ルート）の調査書を生成・キャッシュする。
 * @param {string} bgLabel - "高卒" | "大卒"
 * @param {object} [p]
 * @param {object} [a]
 * @param {string|null} [stageOverride]
 * @returns {object|null}
 */
function generateDraftQuestionnaires(bgLabel, p = player, a = amateur, stageOverride = null) {
  const safeP = p || (typeof player !== "undefined" ? player : null);
  const safeA = a || (typeof amateur !== "undefined" ? amateur : null);
  if (!safeP || !safeA || typeof teamsData === "undefined") return null;

  const elig = typeof getPlayerEligibility === "function"
    ? getPlayerEligibility(safeP, safeA)
    : { homeCountry: "JP", homeLeague: "NPB", studyCountry: "JP" };
  const homeC = elig.homeCountry;
  const studyC = safeA.collegeCountry || safeA.hsCountry || homeC;
  const isNpbEligible = (homeC === "JP" || studyC === "JP" || safeP.studyAbroadLocalLeague === "NPB")
    && homeC !== "US" && studyC !== "US";
  if (!isNpbEligible) return null;

  const resolvedStage = stageOverride || safeA.stage || (String(bgLabel || "").includes("大") ? "COLLEGE_DECISION" : "HS_DECISION");
  if (
    safeA.draftQuestionnaires &&
    safeA.draftQuestionnaires.stage === resolvedStage &&
    Array.isArray(safeA.draftQuestionnaires.teams)
  ) {
    return safeA.draftQuestionnaires;
  }

  const startAge = String(bgLabel || "").includes("大") ? (safeA.collegeGradAge || 22) : 18;
  const evalInfo = typeof calculateDraftEvalPt === "function" ? calculateDraftEvalPt(bgLabel, startAge) : null;
  const evalPt = (evalInfo && typeof evalInfo.evalPt === "number") ? evalInfo.evalPt : (safeA.scoutPoint || 0);
  const scoutPt = safeA.scoutPoint || 0;

  let totalCount = 0;
  let topCount = 0;
  let normalCount = 0;
  let lowCount = 0;

  if (evalPt >= 75) {
    const hiRatio = Math.max(0, Math.min(1, ((evalPt - 75) * 0.7 + (scoutPt - 75) * 0.3) / 22));
    totalCount = Math.min(12, Math.max(9, Math.round(9 + hiRatio * 2.2 + Math.random() * 1.4)));
    topCount = (evalPt >= 84 || safeP.isGenius)
      ? Math.min(totalCount, 4 + Math.floor(Math.random() * 3))
      : Math.min(totalCount, 2 + Math.floor(Math.random() * 3));
    normalCount = Math.max(0, totalCount - topCount);
  } else if (evalPt >= 60) {
    const midHiRatio = Math.max(0, Math.min(1, ((evalPt - 60) * 0.75 + (scoutPt - 60) * 0.25) / 15));
    totalCount = Math.min(10, Math.max(6, Math.round(6 + midHiRatio * 2.8 + Math.random() * 1.4)));
    topCount = (evalPt >= 68 || scoutPt >= 70)
      ? (2 + Math.floor(Math.random() * 2))
      : (1 + Math.floor(Math.random() * 2));
    topCount = Math.min(totalCount, topCount);
    lowCount = (totalCount - topCount >= 2 && Math.random() < 0.30) ? 1 : 0;
    normalCount = Math.max(0, totalCount - topCount - lowCount);
  } else if (evalPt >= 45) {
    const midRatio = Math.max(0, Math.min(1, ((evalPt - 45) * 0.75 + (scoutPt - 45) * 0.25) / 15));
    totalCount = Math.min(7, Math.max(3, Math.round(3 + midRatio * 2.8 + Math.random() * 1.4)));
    const topProb = (evalPt >= 53 || scoutPt >= 58) ? 0.45 : 0.15;
    topCount = Math.random() < topProb ? 1 : 0;
    const maxLow = Math.max(0, totalCount - topCount);
    lowCount = Math.min(maxLow, 1 + (totalCount >= 5 && Math.random() < 0.55 ? 1 : 0));
    normalCount = Math.max(0, totalCount - topCount - lowCount);
  } else if (evalPt >= 30) {
    const lowRatio = Math.max(0, Math.min(1, ((evalPt - 30) * 0.75 + (scoutPt - 30) * 0.25) / 15));
    totalCount = Math.min(4, Math.max(1, Math.round(1 + lowRatio * 2.0 + Math.random() * 1.2)));
    const normalProb = (evalPt >= 38 || scoutPt >= 40) ? 0.55 : 0.20;
    normalCount = (totalCount >= 2 && Math.random() < normalProb) ? 1 : 0;
    lowCount = Math.max(0, totalCount - normalCount);
  } else {
    const r = Math.random();
    if (evalPt < 20) {
      const zeroCut = scoutPt >= 24 ? 0.70 : 0.82;
      const oneCut = scoutPt >= 24 ? 0.92 : 0.96;
      totalCount = r < zeroCut ? 0 : (r < oneCut ? 1 : 2);
    } else {
      const zeroCut = scoutPt >= 32 ? 0.25 : 0.40;
      const oneCut = scoutPt >= 32 ? 0.75 : 0.85;
      totalCount = r < zeroCut ? 0 : (r < oneCut ? 1 : 2);
    }
    lowCount = totalCount;
  }

  const allKeys = Object.keys(teamsData);
  const pool = allKeys.map(tk => {
    const base = teamsData[tk];
    const prof = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(tk) : base;
    let weight = 1.0;
    if (prof) {
      if (safeP.isPitcher) {
        if ((prof.pitchWeight || 1.0) >= 1.10) weight += 0.45;
        else if ((prof.pitchWeight || 1.0) <= 0.94) weight += 0.15;
      } else {
        if ((prof.batWeight || 1.0) >= 1.10) weight += 0.45;
        else if ((prof.batWeight || 1.0) <= 0.92) weight += 0.15;
      }
      const stPool = Array.isArray(prof.stylePool) ? prof.stylePool : [];
      if (stPool.includes("YOUTH") && String(bgLabel || "").includes("高")) weight += 0.35;
      if (stPool.includes("VETERAN") && String(bgLabel || "").includes("大")) weight += 0.20;
      if (stPool.includes("OFFENSE") && !safeP.isPitcher) weight += 0.20;
      if (stPool.includes("DEFENSE") && (safeP.isPitcher || ["C", "SS", "2B"].includes(safeP.posKey))) weight += 0.20;
    }
    return { teamKey: tk, base, weight };
  });

  const interestSlots = [];
  for (let i = 0; i < topCount; i++) interestSlots.push({ interest: "TOP", label: "上位候補・面談済" });
  for (let i = 0; i < normalCount; i++) interestSlots.push({ interest: "NORMAL", label: "本指名圏" });
  for (let i = 0; i < lowCount; i++) interestSlots.push({ interest: "LOW", label: "下位・育成含み" });

  const pickedTeams = [];
  for (let i = 0; i < interestSlots.length && pool.length > 0; i++) {
    const totalW = pool.reduce((acc, item) => acc + item.weight, 0);
    let roll = Math.random() * totalW;
    let pickIdx = pool.length - 1;
    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].weight;
      if (roll <= 0) {
        pickIdx = j;
        break;
      }
    }
    const chosen = pool.splice(pickIdx, 1)[0];
    const slot = interestSlots[i];
    const eraQName = (typeof getEraTeamName === "function"
      ? getEraTeamName(chosen.teamKey, (safeP && safeP.calendarYear) || null, safeP)
      : null) || chosen.base.name;
    pickedTeams.push({
      teamKey: chosen.teamKey,
      name: eraQName,
      bg: chosen.base.bg || "#334155",
      interest: slot.interest,
      label: slot.label,
      isPublicizedFirst: false
    });
  }

  // ドラフト1位「事前公表（公言）」：評価上位（evalPt >= 75、または天才型かつ evalPt >= 68）ならTOP候補から1〜2球団が公言
  if (evalPt >= 75 || (safeP.isGenius && evalPt >= 68)) {
    const topCandidates = pickedTeams.filter(t => t && t.interest === "TOP");
    if (topCandidates.length > 0) {
      const pubCount = (topCandidates.length >= 2 && Math.random() < 0.48) ? 2 : 1;
      const shuffledTop = [...topCandidates].sort(() => Math.random() - 0.5);
      for (let i = 0; i < pubCount; i++) {
        shuffledTop[i].isPublicizedFirst = true;
      }
    }
  }

  const savedObj = {
    stage: resolvedStage,
    bgLabel: bgLabel || (resolvedStage === "COLLEGE_DECISION" ? "大卒" : "高卒"),
    teams: pickedTeams
  };
  safeA.draftQuestionnaires = savedObj;
  return savedObj;
}

/**
 * アマチュア進路選択（高卒・大卒）の全ルート選択肢データを一元生成するビルダー。
 * @param {string} stage - "HS_DECISION" | "COLLEGE_DECISION"
 * @param {object} [p]
 * @param {object} [a]
 * @returns {{ headerTitle: string, headerDesc: string, borderColor: string, titleColor: string, choices: Array }}
 */
function buildAmateurDecisionChoices(stage, p = player, a = amateur) {
  const safeP = p || {};
  const safeA = a || {};
  const elig = typeof getPlayerEligibility === "function"
    ? getPlayerEligibility(safeP, safeA)
    : { homeCountry: "JP", homeLeague: "NPB", studyCountry: "JP" };
  const homeC = elig.homeCountry;
  const homeLg = elig.homeLeague;
  const studyC = safeA.collegeCountry || safeA.hsCountry || homeC;
  const scoutPt = safeA.scoutPoint || 0;
  const choices = [];

  if (stage === "HS_DECISION") {
    if (typeof generateDraftQuestionnaires === "function") {
      generateDraftQuestionnaires("高卒", safeP, safeA, "HS_DECISION");
    }
    const canDirectMLB = scoutPt >= 88;
    if (!canDirectMLB && !safeA.lowEvalOverseasCheckedHs) {
      safeA.lowEvalOverseasCheckedHs = true;
      const sHs = safeP.stats || {};
      const hasRawTool = safeP.isPitcher
        ? ((sHs.velocity || 0) >= 58 || (sHs.breaking || 0) >= 58)
        : ((sHs.power || 0) >= 58 || (sHs.speed || 0) >= 62);
      safeA.lowEvalOverseasInvitedHs = Math.random() < (hasRawTool ? 0.12 : 0.07);
    }

    const isJpHsStudy = studyC === "JP" && homeC !== "JP";
    const isJpInTwHs = studyC === "TW" && homeC === "JP";
    if (isJpInTwHs) {
      choices.push({
        action: "pro_hs_tw_cpbl",
        title: "🇹🇼 CPBL 高卒選秀會へ（永田ルール・台湾ローカル枠）",
        subtitle: "台湾高校3年在学で永田條款を達成！ローカル枠でCPBLドラフトに挑戦",
        color: "#0f766e"
      });
      choices.push({
        action: "pro_hs_tw_npb",
        title: "🇯🇵 日本へ帰国してNPB高卒ドラフトへ（日本人枠）",
        subtitle: "プロ志望届を提出し、秋のNPBドラフト指名を待つ",
        color: "#e53e3e"
      });
    } else {
      const draftTitle = isJpHsStudy
        ? "🇯🇵 NPB 高卒ドラフトへ（日本人枠）"
        : (homeLg === "KBO"
          ? "🇰🇷 KBO 高卒ドラフトへ（ローカル枠）"
          : (homeLg === "CPBL" ? "🇹🇼 CPBL 高卒選秀會へ（ローカル枠）" : "🇯🇵 NPB 高卒ドラフトへ（日本人枠）"));
      const draftSub = isJpHsStudy
        ? "高校留学特例によりローカル枠で指名対象・プロ志望届を提出"
        : "プロ志望届を提出し、秋のドラフト指名を待つ";
      choices.push({ action: "pro_hs", title: draftTitle, subtitle: draftSub, color: "#e53e3e" });
    }

    if (studyC === "KR") {
      choices.push({ action: "college", title: "🏫 韓国大学野球へ進学（ローカル枠）", subtitle: "2年制／4年制・アーリードラフト可", color: "#2b6cb0" });
      choices.push({ action: "indie_from_hs", title: "🔥 京畿道独立リーグへ進む（独立L）", subtitle: "1年後から毎年KBOドラフト受験可", color: "#c2410c" });
    } else if (studyC === "TW") {
      choices.push({
        action: "college",
        title: isJpInTwHs ? "🏫 台湾大学野球（UBL）へ進学（永田ルール取得済・ローカル枠）" : "🏫 台湾大学野球（UBL）へ進学（ローカル枠）",
        subtitle: isJpInTwHs ? "高校留学でCPBLローカル枠取得済・在学中も毎年選秀會へ参加可" : "在学中毎年CPBL選秀會へ参加可",
        color: "#2b6cb0"
      });
      choices.push({
        action: "corporate_from_hs",
        title: isJpInTwHs ? "🏙️ 台湾社会人野球（城市隊・永田ルール取得済）へ" : "🏙️ 台湾社会人野球（城市隊・公営名門）へ",
        subtitle: isJpInTwHs ? "高校留学でCPBLローカル枠取得済・毎年CPBL/NPBへ挑戦可" : "安定待遇＋毎年CPBLドラフト可",
        color: "#319795"
      });
    } else if (isJpHsStudy) {
      choices.push({
        action: "pro_hs_home_asian",
        title: homeC === "KR" ? "🇰🇷 母国・KBO高卒ドラフトへ（ローカル枠）" : "🇹🇼 母国・CPBL高卒選秀會へ（ローカル枠）",
        subtitle: "帰国して母国プロ野球のドラフトに挑戦",
        color: "#0f766e"
      });
      choices.push({ action: "college", title: "🏫 日本の大学へ進学（野球留学特例）", subtitle: "4年間腕を磨きNPB日本人枠ドラフトへ", color: "#2b6cb0" });
      if (homeC === "KR") {
        choices.push({ action: "indie_kr_from_hs", title: "🔥 母国・京畿道独立リーグへ進む", subtitle: "帰国して1年後から毎年KBOドラフト受験可", color: "#c2410c" });
      } else if (homeC === "TW") {
        choices.push({ action: "corp_tw_from_hs", title: "🏙️ 母国・台湾社会人（城市隊）へ進む", subtitle: "帰国して実戦を積み毎年CPBL選秀會へ", color: "#319795" });
      }
      if (typeof safeA._jpIndieHsStudyOffer !== "boolean") {
        safeA._jpIndieHsStudyOffer = (scoutPt >= 25 && Math.random() < 0.22);
      }
      if (safeA._jpIndieHsStudyOffer) {
        choices.push({ action: "indie_from_hs", title: "🔥 日本・独立リーグへ進む（オファー有）", subtitle: "1年後から毎年NPBドラフト挑戦可", color: "#c2410c" });
      }
    } else {
      choices.push({ action: "college", title: "🏫 大学進学（4年間腕を磨く）", subtitle: "4年後のドラフト上位指名・社会人内定を狙う", color: "#2b6cb0" });
      choices.push({ action: "corporate_from_hs", title: "🏭 社会人野球へ進む（企業チーム）", subtitle: "3年後にドラフト解禁・都市対抗出場可", color: "#319795" });
      choices.push({ action: "indie_from_hs", title: "🔥 日本・独立リーグへ進む（全6リーグ）", subtitle: "1年後から毎年ドラフト可・実戦成長◎", color: "#c2410c" });
    }

    if (homeC === "JP" && studyC === "JP") {
      if (typeof safeA._twCollegeStudyInvited !== "boolean") {
        safeA._twCollegeStudyInvited = Math.random() < 0.15;
      }
      if (safeA._twCollegeStudyInvited) {
        choices.push({ action: "college_study_tw", title: "✈️ 台湾の大学（UBL）へ野球留学（低確率オファー）", subtitle: "4年卒業で永田ルール適用（CPBLローカル枠）", color: "#0d9488" });
      }
    } else if ((homeC === "KR" || homeC === "TW") && studyC !== "JP") {
      choices.push({ action: "college_study_jp", title: "✈️ 日本の大学へ野球留学（ローカル枠特例）", subtitle: "4年卒業でNPBドラフト日本人枠で指名対象", color: "#1d4ed8" });
    }

    if (homeC === "TW" && (scoutPt >= 52 || safeA.lowEvalOverseasInvitedHs)) {
      choices.push({ action: "npb_tw_hs", title: "🇯🇵 NPB球団へ直接旅外挑戦（外国人枠）", subtitle: "育成／支配下契約で日本球界に挑戦", color: "#0f172a", borderColor: "#f59e0b" });
    }

    if (canDirectMLB) {
      choices.push({ action: "intl_fa_hs", title: "🌎 国際FAでMLB複数球団と直接交渉（マイナー/契約金）", subtitle: "球団選択可・ボーナスプール枠で契約", color: "#0f766e", borderColor: "#5eead4" });
      choices.push({ action: "mlb_hs", title: "🇺🇸 海外留学し、MLBドラフトに挑戦（ドラフト指名）", subtitle: "1球団指名・高額契約金スロット狙い", color: "#1a365d", borderColor: "#d69e2e" });
    } else if (safeA.lowEvalOverseasInvitedHs) {
      choices.push({ action: "mlb_hs_low", title: "🌎 MLB海外挑戦オファー（国際FAの誘い）", subtitle: "マイナー契約からメジャー昇格を目指す", color: "#0f766e", borderColor: "#5eead4" });
    }

    const hasU18Tw = Array.isArray(safeA.hsTitles) && safeA.hsTitles.includes("U-18台湾代表");
    const headerDesc = `高校野球を終え、次の進路を決断する時が来ました。あなたの選択は？`
      + (canDirectMLB ? "<br><b style='color:#1a365d;'>✨ 超特大の評価を受け、海を渡る直接契約オファーが届いています！</b>" : "")
      + (hasU18Tw ? "<br><b style='color:#0f766e;'>🌟 U-18代表の活躍に MLB・NPB・CPBL 3カ国のスカウトが集結しています！</b>" : "");

    return { headerTitle: "🎓 運命の進路選択", headerDesc, borderColor: "#d69e2e", titleColor: "#744210", choices };
  }

  // COLLEGE_DECISION
  if (typeof generateDraftQuestionnaires === "function") {
    generateDraftQuestionnaires("大卒", safeP, safeA, "COLLEGE_DECISION");
  }
  const canDirectMLB = scoutPt >= 88;
  if (!canDirectMLB && !safeA.lowEvalOverseasCheckedCol) {
    safeA.lowEvalOverseasCheckedCol = true;
    const sCol = safeP.stats || {};
    const hasRawTool = safeP.isPitcher
      ? ((sCol.velocity || 0) >= 60 || (sCol.breaking || 0) >= 60)
      : ((sCol.power || 0) >= 60 || (sCol.speed || 0) >= 64);
    safeA.lowEvalOverseasInvitedCol = Math.random() < (hasRawTool ? 0.12 : 0.07);
  }
  const colEval = typeof calculateDraftEvalPt === "function" ? calculateDraftEvalPt("大卒", safeA.collegeGradAge || 22).evalPt : scoutPt;
  const colDraftLabel = homeLg === "KBO" ? "🇰🇷 KBO ドラフトへ" : (homeLg === "CPBL" ? "🇹🇼 CPBL 選秀會へ" : "🇯🇵 NPB ドラフトへ");

  let headerTitle = "🎓 大学卒業後の進路";
  let headerDesc = "";

  if (studyC === "KR") {
    headerTitle = "🎓 韓国大学卒業後の進路（KBO / 京畿道独立L）";
    headerDesc = "韓国には企業社会人（実業野球）が存在しないため、KBOドラフトに挑むか、京畿道独立リーグで再起を図ります。";
    choices.push({ action: "pro_college_all_in", title: `${colDraftLabel}（プロ志望届）`, subtitle: "ローカル枠でKBOドラフト指名を目指す", color: "#e53e3e" });
    choices.push({ action: "indie_from_college", title: "🔥 京畿道独立リーグへ進む（独立L）", subtitle: "1年後から毎年KBOドラフト再挑戦可", color: "#c2410c" });
  } else if (studyC === "TW") {
    headerTitle = "🎓 台湾大学（UBL）卒業後の進路";
    const hasPublicOffer = colEval >= 50;
    const isNagataEligible = safeP.studyAbroadLocalLeague === "CPBL" || homeC === "JP";
    headerDesc = isNagataEligible
      ? "✨ 台湾大学4年間を卒業し<b>永田ルール（CPBLローカル枠）</b>を達成！CPBL選秀會とNPBドラフトの双方から進路を選べます。"
      : (hasPublicOffer
        ? "🏦 <b>公営名門（合作金庫・台湾電力）</b>から正社員採用の誘いが届いています！"
        : "台湾社会人（城市隊など）やCPBL選秀會から次のステージを選択してください。");
    if (isNagataEligible) {
      choices.push({ action: "pro_college_cpbl_study", title: "🇹🇼 CPBL選秀會（ドラフト）へエントリー（台湾ローカル枠）", subtitle: "永田ルール達成により台湾ローカル枠で指名対象", color: "#e53e3e" });
      choices.push({ action: "pro_college_npb_study", title: "🇯🇵 NPBプロ志望届を提出（日本人枠）", subtitle: "日本球界へ帰国しNPBドラフト指名を待つ", color: "#1d4ed8" });
    } else {
      choices.push({ action: "pro_college_all_in", title: "🇹🇼 CPBL選秀會（ドラフト）へエントリー", subtitle: "ローカル枠で台湾プロ野球入りを目指す", color: "#e53e3e" });
    }
    if (hasPublicOffer) {
      choices.push({ action: "corp_offer_meimon", title: "🏦 公営2大名門（合作金庫・台電）へ入社", subtitle: "終身雇用正社員枠・毎年ドラフト受験も可", color: "#2b6cb0" });
    } else {
      choices.push({ action: "corporate_from_college", title: "🏙️ 台湾社会人・城市隊へ進む", subtitle: "毎年CPBLドラフト挑戦可", color: "#319795" });
    }
  } else if (studyC === "JP" && homeC !== "JP") {
    if (typeof safeA._jpIndieStudyOffer !== "boolean") {
      safeA._jpIndieStudyOffer = (colEval >= 30 && Math.random() < 0.22);
    }
    headerTitle = "🎓 日本大学卒業後の進路（野球留学特例）";
    headerDesc = "日本の大学で4年間プレーした特例により、<b>NPBドラフトへ日本人枠として参加</b>できます。（※日本の社会人野球への就職ルートはありません）";
    choices.push({ action: "pro_college_all_in", title: "🇯🇵 NPBプロ志望届を提出（日本人枠）", subtitle: "大学野球留学特例により日本人枠で指名対象", color: "#e53e3e" });
    choices.push({
      action: homeC === "KR" ? "direct_kbo" : "direct_cpbl",
      title: homeC === "KR" ? "🇰🇷 母国・KBOドラフトへ挑戦（ローカル枠）" : "🇹🇼 母国・CPBL選秀會へ挑戦（ローカル枠）",
      subtitle: "母国プロリーグのドラフトへエントリー",
      color: "#0f766e"
    });
    if (safeA._jpIndieStudyOffer) {
      choices.push({ action: "indie_from_college", title: "🔥 日本・独立リーグへ進む（オファー有）", subtitle: "実戦を積みNPBドラフト再挑戦可", color: "#c2410c" });
    }
  } else if (colEval >= 65) {
    headerDesc = "大学での実績が高く評価され、プロ一本でも十分に勝負できる評価を得ています。";
    choices.push({ action: "pro_college_all_in", title: `${colDraftLabel}（プロ一本・日本人枠）`, subtitle: "全順位・育成OKでNPBドラフトへ挑戦", color: "#e53e3e" });
    choices.push({ action: "corporate_from_college", title: "🏭 社会人野球へ進む（企業チーム）", subtitle: "2年後にドラフト解禁・都市対抗出場可", color: "#319795" });
    choices.push({ action: "indie_from_college", title: "🔥 日本・独立リーグへ進む（全6リーグ）", subtitle: "1年後から毎年ドラフト可", color: "#c2410c" });
  } else if (colEval >= 50) {
    headerDesc = "🏢 <b>超名門社会人</b>から内定オファーが届いています。";
    choices.push({ action: "pro_college_cap3", title: "📄 3位以内縛りでプロ志望届（日本人枠）", subtitle: "4位以下・指名漏れ時は超名門社会人へ入社", color: "#e53e3e" });
    choices.push({ action: "pro_college_declined_corp", title: "🔥 内定辞退・プロ一本（全順位・育成OK）", subtitle: "退路を断ちプロ入りに懸ける", color: "#dd6b20" });
    choices.push({ action: "corp_offer_meimon", title: "🏢 超名門社会人へそのまま就職", subtitle: "安定待遇＋2年後に再度ドラフト挑戦可", color: "#2b6cb0" });
  } else if (colEval >= 25) {
    headerDesc = "🏭 <b>中堅社会人</b>から内定オファーが届いています。";
    choices.push({ action: "pro_college_cap6", title: "📄 支配下縛りでプロ志望届（日本人枠）", subtitle: "育成指名・漏れ時は中堅社会人へ入社", color: "#e53e3e" });
    choices.push({ action: "pro_college_declined_corp", title: "🔥 内定辞退・プロ一本（育成OK）", subtitle: "育成枠も含めてプロ入りを目指す", color: "#dd6b20" });
    choices.push({ action: "corp_offer_chuken", title: "🏭 中堅社会人へそのまま就職", subtitle: "2年後に再度ドラフト挑戦可", color: "#2b6cb0" });
  } else {
    headerDesc = "社会人強豪からの内定はありません。進路を選択してください。";
    choices.push({ action: "pro_college_e", title: `${colDraftLabel}（プロ志望届）`, subtitle: "育成枠も含めてプロ指名を狙う", color: "#e53e3e" });
    choices.push({ action: "corp_offer_club", title: "⚒️ クラブ・新興社会人へ進む", subtitle: "2年後にドラフト解禁", color: "#319795" });
    choices.push({ action: "indie_from_college", title: "🔥 日本・独立リーグへ進む", subtitle: "1年後から毎年ドラフト挑戦可", color: "#c2410c" });
  }

  if (homeC === "TW" && (scoutPt >= 52 || safeA.lowEvalOverseasInvitedCol)) {
    choices.push({ action: "npb_tw_college", title: "🇯🇵 NPB球団へ直接旅外挑戦（外国人枠）", subtitle: "育成／支配下契約で日本球界へ挑戦", color: "#0f172a", borderColor: "#f59e0b" });
  }
  if (canDirectMLB) {
    choices.push({ action: "intl_fa_college", title: "🌎 国際FAでMLB複数球団と直接交渉", subtitle: "球団選択可・ボーナスプール枠で契約", color: "#0f766e", borderColor: "#5eead4" });
    choices.push({ action: "mlb_college", title: "🇺🇸 海外留学し、MLBドラフトに挑戦", subtitle: "1球団指名・高額スロット狙い", color: "#1a365d", borderColor: "#d69e2e" });
  } else if (safeA.lowEvalOverseasInvitedCol) {
    choices.push({ action: "mlb_college_low", title: "🌎 MLB海外挑戦オファー（国際FAの誘い）", subtitle: "マイナー契約からメジャー昇格を目指す", color: "#0f766e", borderColor: "#5eead4" });
  }

  if (canDirectMLB) {
    headerDesc += "<br><b style='color:#1a365d;'>✨ 圧巻の評価を受け、メジャー球団から直接契約オファーが届いています！</b>";
  }

  return { headerTitle, headerDesc, borderColor: "#2b6cb0", titleColor: "#2b6cb0", choices };
}

async function chooseCareer(choice) {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const curHsCountry = amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
    const curColCountry = amateur.collegeCountry || curHsCountry;
    if (choice === 'pro_hs') {
      if (curHsCountry === "JP") await maybeRunPreDraftProEntryTest("高卒", 18, amateur.scoutPoint, "HS", true);
      const snub = getDraftSnubInfo(amateur.scoutPoint, "高卒");
      const hcHsFallback = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
      const isJpHsStudyFallback = curHsCountry === "JP" && hcHsFallback !== "JP";
      const hsFallbackChoices = [{ label: "🏫 大学進学へ進む（腕を磨く）", value: "college" }];
      if (curHsCountry !== "KR" && !isJpHsStudyFallback) {
        hsFallbackChoices.push({
          label: curHsCountry === "TW" ? "🏙️ 台湾社会人（城市隊・公営名門）へ進む" : "🏭 社会人野球へ進む（3年後にドラフト解禁）",
          value: "corporate"
        });
      }
      if (curHsCountry !== "TW") {
        hsFallbackChoices.push({
          label: curHsCountry === "KR" ? "🔥 京畿道独立リーグへ進む（毎年KBOドラフト挑戦）" : "🔥 独立リーグへ進む（最短1年・毎年ドラフト挑戦可）",
          value: "indie"
        });
      }
      if (curHsCountry === "JP" && hcHsFallback === "JP" && typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
        rollNpbFarmExpOffers(player, { route: "AMATEUR", age: 18, scoutPoint: amateur.scoutPoint }).forEach(fo => {
          hsFallbackChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
        });
      }
      if (curHsCountry === "JP" && hcHsFallback === "KR") {
        hsFallbackChoices.push({ label: "🇰🇷 母国・KBO高卒ドラフトに挑戦する", value: "kr_draft" });
        hsFallbackChoices.push({ label: "🔥 韓国・京畿道独立リーグへ進む（毎年KBOドラフト挑戦）", value: "kr_indie" });
      } else if (curHsCountry === "JP" && hcHsFallback === "TW") {
        hsFallbackChoices.push({ label: "🇹🇼 母国・CPBL選秀會に挑戦する", value: "tw_draft" });
        hsFallbackChoices.push({ label: "🏙️ 台湾社会人（城市隊・公営名門）へ進む", value: "tw_corp" });
      }
      if (snub.snubbed) {
        if ((curHsCountry === "JP" || player.studyAbroadLocalLeague === "NPB") && typeof playNpbDraftSnubBroadcast === "function") {
          await playNpbDraftSnubBroadcast({ stageLabel: "高卒", scoutPt: snub.pt });
        }
        const nextChoice = await triggerEvent({
          title: snub.pt >= 50 ? "😱 ドラフト会議・まさかの指名漏れ" : "🚨 プロ志望届・指名漏れ",
          text: `${buildDraftSnubMessage(snub, "高卒")}次の進路を選択してください。`,
          choices: hsFallbackChoices
        });
        if (nextChoice === "college") await simulateCollege({ studyCountry: curHsCountry });
        else if (nextChoice === "indie") await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
        else if (nextChoice && typeof nextChoice === "object" && nextChoice.kind === "npb_farm_exp") await enterNpbFarmExpansionLeague(19, "高卒", false, { teamKey: nextChoice.teamKey, salary: nextChoice.salary });
        else if (nextChoice === "npb_farm_exp") await enterNpbFarmExpansionLeague(19, "高卒", false);
        else if (nextChoice === "kr_draft") {
          const krRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, { forceHomeAsianDraft: true });
          if (krRes && !krRes.drafted) {
            amateur.hsCountry = "KR";
            await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
          }
        }
        else if (nextChoice === "tw_draft") {
          const twRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, { forceHomeAsianDraft: true });
          if (twRes && !twRes.drafted) {
            amateur.hsCountry = "TW";
            await simulateCorporate(1, 19, "高卒社会人");
          }
        }
        else if (nextChoice === "kr_indie") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(18, "高卒独立L"); }
        else if (nextChoice === "tw_corp") { amateur.hsCountry = "TW"; amateur.corpCountry = "TW"; await simulateCorporate(1, 19, "高卒社会人"); }
        else await simulateCorporate(curHsCountry === "TW" ? 1 : 3, curHsCountry === "TW" ? 19 : 21, "高卒社会人");
        return;
      }
      const ikuseiDecline = hsFallbackChoices.map(c => (
        c && c.leagueMode === "NPB_FARM_EXP"
          ? { ...c, styleTag: "育成指名を辞退して入団" }
          : { ...c, label: `辞退して${c.label}` }
      ));
      const hsDraftRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, {
        ikuseiDeclineChoices: ikuseiDecline
      });
      if (hsDraftRes && !hsDraftRes.drafted) {
        if (hsDraftRes.choice === "college") { await simulateCollege({ studyCountry: curHsCountry }); return; }
        if (hsDraftRes.choice === "corporate") { await simulateCorporate(curHsCountry === "TW" ? 1 : 3, curHsCountry === "TW" ? 19 : 21, "高卒社会人"); return; }
        if (hsDraftRes.choice === "indie") { await simulateIndependentLeagueFromAmateur(18, "高卒独立L"); return; }
        if (hsDraftRes.choice && typeof hsDraftRes.choice === "object" && hsDraftRes.choice.kind === "npb_farm_exp") { await enterNpbFarmExpansionLeague(19, "高卒", false, { teamKey: hsDraftRes.choice.teamKey, salary: hsDraftRes.choice.salary }); return; }
        if (hsDraftRes.choice === "npb_farm_exp") { await enterNpbFarmExpansionLeague(19, "高卒", false); return; }
        if (hsDraftRes.choice === "kr_draft" || hsDraftRes.choice === "tw_draft") {
          const asianRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, { forceHomeAsianDraft: true });
          if (asianRes && !asianRes.drafted) {
            if (hsDraftRes.choice === "kr_draft") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(18, "高卒独立L"); }
            else { amateur.hsCountry = "TW"; await simulateCorporate(1, 19, "高卒社会人"); }
          }
          return;
        }
        if (hsDraftRes.choice === "kr_indie") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(18, "高卒独立L"); return; }
        if (hsDraftRes.choice === "tw_corp") { amateur.hsCountry = "TW"; amateur.corpCountry = "TW"; await simulateCorporate(1, 19, "高卒社会人"); return; }
      }
      return;
    } else if (choice === 'pro_hs_tw_cpbl' || choice === 'pro_hs_tw_npb') {
      const isTwCpblChoice = choice === 'pro_hs_tw_cpbl';
      if (isTwCpblChoice && !player.studyAbroadLocalLeague) {
        player.studyAbroadLocalLeague = "CPBL";
      }
      const twStudyFallbackChoices = [
        { label: "🎓 台湾大学（UBL）へ進学する（4年後にCPBL・NPB選択可）", value: "college_tw" },
        { label: "🇯🇵 日本の大学へ進学・帰国する", value: "college_jp" },
        { label: "🏙️ 台湾社会人（城市隊）へ進む（1年後にCPBL挑戦可）", value: "corp_tw" },
        { label: "🏭 日本社会人野球へ進む（3年後にNPBドラフト解禁）", value: "corp_jp" },
        { label: "🔥 日本独立リーグへ進む（最短1年・毎年NPB挑戦可）", value: "indie_jp" }
      ];
      const runTwStudyFallback = async (fbChoice) => {
        if (fbChoice === "college_tw") {
          amateur.hsCountry = "TW";
          await simulateCollege({ studyCountry: "TW" });
        } else if (fbChoice === "college_jp") {
          amateur.hsCountry = "JP";
          await simulateCollege({ studyCountry: "JP" });
        } else if (fbChoice === "corp_jp") {
          amateur.hsCountry = "JP";
          await simulateCorporate(3, 21, "高卒社会人");
        } else if (fbChoice === "indie_jp") {
          amateur.hsCountry = "JP";
          await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
        } else {
          amateur.hsCountry = "TW";
          await simulateCorporate(1, 19, "高卒社会人");
        }
      };
      const snubTwHs = getDraftSnubInfo(amateur.scoutPoint, "高卒", null, isTwCpblChoice ? { ignoreDraftQuestionnaires: true } : null);
      if (snubTwHs.snubbed) {
        if (!isTwCpblChoice && typeof playNpbDraftSnubBroadcast === "function") {
          await playNpbDraftSnubBroadcast({ stageLabel: "高卒（台湾留学→NPB）", scoutPt: snubTwHs.pt });
        }
        const nextTwChoice = await triggerEvent({
          title: snubTwHs.pt >= 50 ? "😱 ドラフト会議・まさかの指名漏れ" : "🚨 プロ志望届・指名漏れ",
          text: `${buildDraftSnubMessage(snubTwHs, "高卒")}次の進路を選択してください。`,
          choices: twStudyFallbackChoices
        });
        await runTwStudyFallback(nextTwChoice);
        return;
      }
      const twHsRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, {
        forceCpblDraft: isTwCpblChoice,
        forceNpbDraft: !isTwCpblChoice,
        ikuseiDeclineChoices: twStudyFallbackChoices.map(c => ({ ...c, label: `辞退して${c.label}` }))
      });
      if (twHsRes && !twHsRes.drafted) {
        if (twHsRes.choice) {
          await runTwStudyFallback(twHsRes.choice);
        } else {
          const fallbackTwChoice = await triggerEvent({
            title: "🚨 高卒ドラフト・未入団",
            text: "ドラフトでの入団に至りませんでした。次の進路を選択してください。",
            choices: twStudyFallbackChoices
          });
          await runTwStudyFallback(fallbackTwChoice);
        }
      }
      return;
    } else if (choice === 'pro_hs_home_asian') {
      const homeHsRes = await enterProDraft("高卒", 18, amateur.scoutPoint < 35, { forceHomeAsianDraft: true });
      if (homeHsRes && !homeHsRes.drafted) {
        const hcNow = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
        if (hcNow === "KR") {
          amateur.hsCountry = "KR";
          await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
        } else if (hcNow === "TW") {
          amateur.hsCountry = "TW";
          await simulateCorporate(1, 19, "高卒社会人");
        }
      }
      return;
    } else if (choice === 'indie_kr_from_hs') {
      amateur.hsCountry = "KR";
      await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
    } else if (choice === 'corp_tw_from_hs') {
      amateur.hsCountry = "TW";
      amateur.corpCountry = "TW";
      await simulateCorporate(1, 19, "高卒社会人");
    } else if (choice === 'college') {
      await simulateCollege({ studyCountry: curHsCountry });
    } else if (choice === 'college_study_tw') {
      await simulateCollege({ studyCountry: "TW" });
    } else if (choice === 'college_study_jp') {
      await simulateCollege({ studyCountry: "JP" });
    } else if (choice === 'corporate_from_hs') {
      await simulateCorporate(curHsCountry === "TW" ? 1 : 3, curHsCountry === "TW" ? 19 : 21, "高卒社会人");
    } else if (choice === 'indie_from_hs') {
      await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
    } else if (
      choice === 'pro_college' ||
      choice === 'pro_college_all_in' ||
      choice === 'pro_college_cpbl_study' ||
      choice === 'pro_college_npb_study' ||
      choice === 'pro_college_cap3' ||
      choice === 'pro_college_cap6' ||
      choice === 'pro_college_declined_corp' ||
      choice === 'pro_college_e'
    ) {
      const gradAge = amateur.collegeGradAge || 22;
      const rankCap = choice === 'pro_college_cap3' ? 3 : (choice === 'pro_college_cap6' ? 6 : null);
      const promisedCorpTier = choice === 'pro_college_cap3' ? "MEIMON" : (choice === 'pro_college_cap6' ? "CHUKEN" : null);
      const declinedCorpOffer = choice === 'pro_college_declined_corp';
      const colEvalSnapshot = calculateDraftEvalPt("大卒", gradAge).evalPt;
      if (curColCountry === "JP" && choice !== "pro_college_cpbl_study") await maybeRunPreDraftProEntryTest("大卒", gradAge, amateur.scoutPoint, "COLLEGE", true);
      const snub = getDraftSnubInfo(amateur.scoutPoint, "大卒", null, choice === 'pro_college_cpbl_study' ? { ignoreDraftQuestionnaires: true } : null);

      if (snub.snubbed) {
        if (curColCountry !== "KR" && !(curColCountry === "TW" && choice !== "pro_college_npb_study") && typeof playNpbDraftSnubBroadcast === "function") {
          await playNpbDraftSnubBroadcast({ stageLabel: "大卒", scoutPt: snub.pt });
        }
        if (promisedCorpTier) {
          const promisedLabel = promisedCorpTier === "MEIMON" ? "超名門社会人" : "中堅社会人";
          await showAlertModal(
            `🏢 指名見送り ➔ ${promisedLabel}へ確定入社！`,
            `${buildDraftSnubMessage(snub, "大卒")}ドラフト会議での指名はありませんでしたが、事前の約束通り内定していた【${promisedLabel}】へそのまま入社します（1年目から出場優遇）。`,
            `${promisedLabel}へ入社する`
          );
          await simulateCorporate(2, gradAge + 2, "大卒社会人", promisedCorpTier, true);
          return;
        }
        if (curColCountry === "KR") {
          await showAlertModal(
            "🚨 KBO大卒ドラフト・指名漏れ",
            `${buildDraftSnubMessage(snub, "大卒")}韓国には企業社会人（実業野球）が存在しないため、KBO再挑戦の受け皿である【京畿道独立リーグ】へ進みます。`,
            "京畿道独立リーグへ進む"
          );
          await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L");
          return;
        }
        if (curColCountry === "TW" && choice !== "pro_college_npb_study") {
          await showAlertModal(
            "🚨 CPBL大卒選秀會・指名漏れ",
            `${buildDraftSnubMessage(snub, "大卒")}台湾社会人チーム（城市隊など）へ進み、爆米花連盟で実績を積んで来年のCPBL選秀會／自主培訓契約を目指します。`,
            "台湾社会人（城市隊）へ進む"
          );
          await simulateCorporate(1, gradAge + 1, "大卒社会人", "CHUKEN", false);
          return;
        }
        if (declinedCorpOffer) {
          const hasEmergencySpecial = colEvalSnapshot >= 48 && Math.random() < 0.25;
          const snubChoices = [
            { label: "🔥 独立リーグへ進む（最短1年・来年のドラフトを目指す）", value: "indie" },
            { label: "⚒️ クラブ・新興社会人へ進む（2年後のドラフトを目指す）", value: "club" }
          ];
          if (typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
            rollNpbFarmExpOffers(player, { route: "AMATEUR", age: gradAge, scoutPoint: amateur.scoutPoint }).forEach(fo => {
              snubChoices.splice(1, 0, buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
            });
          }
          if (hasEmergencySpecial) {
            snubChoices.unshift({ label: "✨ 【緊急特別枠】強豪社会人チームから追加オファー！（2年後にドラフト）", value: "special_corp" });
          }
          const colSnubChoice = await triggerEvent({
            title: snub.pt >= 50 ? "😱 大卒ドラフト・まさかの指名漏れ（内定辞退済）" : "🚨 大卒ドラフト・指名漏れ（内定辞退済）",
            text: `${buildDraftSnubMessage(snub, "大卒")}社会人内定を辞退してプロ一本で臨んだため、強豪社会人の正規採用枠はすでに埋まっています。今後の進路を選択してください。`,
            choices: snubChoices
          });
          if (colSnubChoice === "indie") await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L");
          else if (colSnubChoice && typeof colSnubChoice === "object" && colSnubChoice.kind === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false, { teamKey: colSnubChoice.teamKey, salary: colSnubChoice.salary });
          else if (colSnubChoice === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false);
          else if (colSnubChoice === "special_corp") await simulateCorporate(2, gradAge + 2, "大卒社会人", "CHUKEN", false);
          else await simulateCorporate(2, gradAge + 2, "大卒社会人", "CLUB", false);
          return;
        }

        const hcColFallback = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
        const isJpColStudyFallback = curColCountry === "JP" && hcColFallback !== "JP";
        const colSnubChoicesList = isJpColStudyFallback
          ? [{ label: "🔥 独立リーグへ進む（最短1年・来年のドラフトを目指す）", value: "indie" }]
          : [
              { label: choice === 'pro_college_e' ? "⚒️ クラブ・新興社会人へ進む（2年後のドラフトを目指す）" : "🏭 社会人チームへ進む（2年後のドラフトを目指す）", value: "corporate" },
              { label: "🔥 独立リーグへ進む（最短1年・来年のドラフトを目指す）", value: "indie" }
            ];
        if (!isJpColStudyFallback && typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
          rollNpbFarmExpOffers(player, { route: "AMATEUR", age: gradAge, scoutPoint: amateur.scoutPoint }).forEach(fo => {
            colSnubChoicesList.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
          });
        }
        if (curColCountry === "JP" && hcColFallback === "KR") {
          colSnubChoicesList.push({ label: "🇰🇷 母国・KBOドラフトに挑戦する", value: "kr_draft" });
          colSnubChoicesList.push({ label: "🔥 韓国・京畿道独立リーグへ進む（毎年KBOドラフト挑戦）", value: "kr_indie" });
        } else if (curColCountry === "JP" && hcColFallback === "TW") {
          colSnubChoicesList.push({ label: "🇹🇼 母国・CPBL選秀會に挑戦する", value: "tw_draft" });
          colSnubChoicesList.push({ label: "🏙️ 台湾社会人（城市隊）へ進む（毎年CPBL挑戦）", value: "tw_corp" });
        }
        const colSnubChoice = await triggerEvent({
          title: snub.pt >= 50 ? "😱 大卒ドラフト・まさかの指名漏れ" : "🚨 大卒ドラフト・指名漏れ",
          text: `${buildDraftSnubMessage(snub, "大卒")}次の進路を選択してください。`,
          choices: colSnubChoicesList
        });
        if (colSnubChoice === "indie") await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L");
        else if (colSnubChoice && typeof colSnubChoice === "object" && colSnubChoice.kind === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false, { teamKey: colSnubChoice.teamKey, salary: colSnubChoice.salary });
        else if (colSnubChoice === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false);
        else if (colSnubChoice === "kr_draft" || colSnubChoice === "tw_draft") {
          const colAsianSnubRes = await enterProDraft("大卒", gradAge, false, { forceHomeAsianDraft: true });
          if (colAsianSnubRes && !colAsianSnubRes.drafted) {
            if (colSnubChoice === "kr_draft") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L"); }
            else { amateur.hsCountry = "TW"; await simulateCorporate(1, gradAge + 1, "大卒社会人", "CHUKEN", false); }
          }
        }
        else if (colSnubChoice === "kr_indie") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L"); }
        else if (colSnubChoice === "tw_corp") { amateur.hsCountry = "TW"; amateur.corpCountry = "TW"; await simulateCorporate(1, gradAge + 1, "大卒社会人", "CHUKEN", false); }
        else await simulateCorporate(2, gradAge + 2, "大卒社会人", choice === 'pro_college_e' ? "CLUB" : null, false);
        return;
      }

      const hcColDecline = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
      const colIkuseiDeclines = curColCountry === "KR"
        ? [{ label: "🔥 育成指名を辞退して京畿道独立リーグへ進む（1年後〜本指名を目指す）", value: "indie" }]
        : (curColCountry === "TW" && choice !== "pro_college_npb_study"
          ? [{ label: "🏙️ 自培契約を辞退して台湾社会人・城市隊へ進む（来年選秀會へ）", value: "corporate" }]
          : [
              { label: "🔥 育成指名を辞退して独立リーグへ進む（1年後〜本指名を目指す）", value: "indie" },
              ...(hcColDecline === "JP" ? [
                ...((typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function")
                  ? rollNpbFarmExpOffers(player, { route: "AMATEUR", age: gradAge, scoutPoint: amateur.scoutPoint }).map(fo =>
                      buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false, styleTag: "育成指名を辞退して入団" })
                    )
                  : []),
                { label: "⚒️ 育成指名を辞退して社会人野球へ進む（2年後のドラフトを目指す）", value: "corporate" }
              ] : []),
              ...(hcColDecline === "KR" ? [
                { label: "🇰🇷 育成指名を辞退して母国・KBOドラフトに挑戦する", value: "kr_draft" },
                { label: "🔥 育成指名を辞退して韓国・京畿道独立リーグへ進む", value: "kr_indie" }
              ] : []),
              ...(hcColDecline === "TW" ? [
                { label: "🇹🇼 育成指名を辞退して母国・CPBL選秀會に挑戦する", value: "tw_draft" },
                { label: "🏙️ 育成指名を辞退して台湾社会人・城市隊へ進む", value: "tw_corp" }
              ] : [])
            ]);
      const colDraftRes = await enterProDraft("大卒", gradAge, false, {
        rankCap,
        promisedCorpTier,
        declinedCorpOffer,
        forceCpblDraft: choice === 'pro_college_cpbl_study',
        forceNpbDraft: choice === 'pro_college_npb_study' || (curColCountry === "JP" && hcColDecline !== "JP"),
        ikuseiDeclineChoices: colIkuseiDeclines
      });
      if (colDraftRes && !colDraftRes.drafted) {
        if (colDraftRes.choice === "indie") await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L");
        else if (colDraftRes.choice && typeof colDraftRes.choice === "object" && colDraftRes.choice.kind === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false, { teamKey: colDraftRes.choice.teamKey, salary: colDraftRes.choice.salary });
        else if (colDraftRes.choice === "npb_farm_exp") await enterNpbFarmExpansionLeague(gradAge + 1, "大卒", false);
        else if (colDraftRes.choice === "kr_draft" || colDraftRes.choice === "tw_draft") {
          const colAsianRes = await enterProDraft("大卒", gradAge, false, { forceHomeAsianDraft: true });
          if (colAsianRes && !colAsianRes.drafted) {
            if (colDraftRes.choice === "kr_draft") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L"); }
            else { amateur.hsCountry = "TW"; await simulateCorporate(1, gradAge + 1, "大卒社会人", "CHUKEN", false); }
          }
        }
        else if (colDraftRes.choice === "kr_indie") { amateur.hsCountry = "KR"; await simulateIndependentLeagueFromAmateur(gradAge, "大卒独立L"); }
        else if (colDraftRes.choice === "tw_corp") { amateur.hsCountry = "TW"; amateur.corpCountry = "TW"; await simulateCorporate(1, gradAge + 1, "大卒社会人", "CHUKEN", false); }
        else await simulateCorporate(curColCountry === "TW" ? 1 : 2, curColCountry === "TW" ? gradAge + 1 : gradAge + 2, "大卒社会人", curColCountry === "TW" ? "CHUKEN" : ((declinedCorpOffer || choice === 'pro_college_e') ? "CLUB" : null), false);
        return;
      }
    } else if (choice === 'corp_offer_meimon') {
      await simulateCorporate(curColCountry === "TW" ? 1 : 2, curColCountry === "TW" ? (amateur.collegeGradAge || 22) + 1 : 24, "大卒社会人", "MEIMON", true);
    } else if (choice === 'corp_offer_chuken') {
      await simulateCorporate(curColCountry === "TW" ? 1 : 2, curColCountry === "TW" ? (amateur.collegeGradAge || 22) + 1 : 24, "大卒社会人", "CHUKEN", true);
    } else if (choice === 'corp_offer_club') {
      await simulateCorporate(curColCountry === "TW" ? 1 : 2, curColCountry === "TW" ? (amateur.collegeGradAge || 22) + 1 : 24, "大卒社会人", "CLUB", false);
    } else if (choice === 'corporate_from_college') {
      await simulateCorporate(curColCountry === "TW" ? 1 : 2, curColCountry === "TW" ? (amateur.collegeGradAge || 22) + 1 : 24, "大卒社会人");
    } else if (choice === 'indie_from_college') {
      await simulateIndependentLeagueFromAmateur(amateur.collegeGradAge || 22, "大卒独立L");
    } else if (choice === 'mlb_hs') {
      await enterDirectMLB("高卒", 18);
    } else if (choice === 'mlb_college') {
      await enterDirectMLB("大卒", amateur.collegeGradAge || 22);
    } else if (choice === 'intl_fa_hs') {
      await enterDirectMLB("高卒", 18, { intlFA: true });
    } else if (choice === 'intl_fa_college') {
      await enterDirectMLB("大卒", amateur.collegeGradAge || 22, { intlFA: true });
    } else if (choice === 'mlb_hs_low') {
      await enterDirectMLB("高卒", 18, { lowEvalStudy: true });
    } else if (choice === 'mlb_college_low') {
      await enterDirectMLB("大卒", amateur.collegeGradAge || 22, { lowEvalStudy: true });
    } else if (choice === 'npb_tw_hs') {
      await enterDirectNpbFromTaiwan("高卒", 18);
    } else if (choice === 'npb_tw_college') {
      await enterDirectNpbFromTaiwan("大卒", amateur.collegeGradAge || 22);
    } else if (choice === 'direct_kbo' || choice === 'direct_cpbl') {
      const gradAgeDirect = amateur.collegeGradAge || 22;
      const homeDraftRes = await enterProDraft("大卒", gradAgeDirect, false, { forceHomeAsianDraft: true });
      if (homeDraftRes && !homeDraftRes.drafted) {
        if (choice === 'direct_kbo') {
          amateur.hsCountry = "KR";
          await simulateIndependentLeagueFromAmateur(gradAgeDirect, "大卒独立L");
        } else {
          amateur.hsCountry = "TW";
          await simulateCorporate(1, gradAgeDirect + 1, "大卒社会人", "CHUKEN", false);
        }
      }
    }
  } finally {
    isProcessing = false;
    if (currentPhase === "amateur") {
      const actEl = document.getElementById("amatActionArea");
      if (actEl && actEl.innerHTML.trim() === "" && typeof renderAmateurUI === "function") {
        renderAmateurUI();
      }
    }
  }
}

async function resumeAmateurFromSavedStage() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const st = amateur && amateur.stage;
    const recs = Array.isArray(amateur && amateur.seasonRecords) ? amateur.seasonRecords : [];
    const lastRec = recs.length > 0 ? recs[recs.length - 1] : null;
    const lastAge = (lastRec && typeof lastRec.age === "number") ? lastRec.age : 18;
    const studyC = (amateur && (amateur.collegeCountry || amateur.hsCountry)) || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");

    if (st === "COLLEGE") {
      const colRecsCount = recs.filter(r => r && r.category === "大学野球").length;
      const savedYr = (typeof amateur.currentYearInStage === "number" && amateur.currentYearInStage > 0)
        ? amateur.currentYearInStage
        : colRecsCount;
      await simulateCollege({ studyCountry: amateur.collegeCountry || studyC }, savedYr + 1);
      return;
    }
    if (st === "CORPORATE") {
      const corpRecsCount = recs.filter(r => r && r.category === "社会人野球").length;
      const savedCorpYr = (typeof amateur.currentYearInStage === "number" && amateur.currentYearInStage > 0)
        ? amateur.currentYearInStage
        : corpRecsCount;
      const isColCorp = recs.some(r => r && r.category === "大学野球");
      const label = amateur.corpLabel || (isColCorp ? "大卒社会人" : "高卒社会人");
      const corpYears = amateur.corpYears || (studyC === "TW" ? 1 : (isColCorp ? 2 : 3));
      const baseStartAge = isColCorp ? (amateur.collegeGradAge || 22) + 1 : 19;
      const draftAge = amateur.corpDraftAge || (baseStartAge + corpYears - 1);
      await simulateCorporate(
        corpYears,
        draftAge,
        label,
        amateur.corpTier || null,
        Boolean(amateur.corpFirstYearPriority),
        savedCorpYr + 1
      );
      return;
    }
    if (st === "INDIE") {
      const indRecsCount = recs.filter(r => r && r.category === "独立リーグ").length;
      const savedIndYr = (typeof amateur.currentYearInStage === "number" && amateur.currentYearInStage > 0)
        ? amateur.currentYearInStage
        : indRecsCount;
      const isCorpInd = recs.some(r => r && r.category === "社会人野球");
      const isColInd = recs.some(r => r && r.category === "大学野球");
      const indLabel = amateur.indieLabel || (isCorpInd ? "社会人独立L" : (isColInd ? "大卒独立L" : "高卒独立L"));
      const baseStartAge = (typeof amateur.indieStartAge === "number")
        ? amateur.indieStartAge
        : Math.max(18, lastAge - savedIndYr);
      await simulateIndependentLeagueFromAmateur(baseStartAge, indLabel, savedIndYr + 1);
      return;
    }
    if (st === "US_INDIE") {
      const usIndCount = recs.filter(r => r && String(r.category || "").startsWith("米独立(")).length;
      const savedUsIndYr = (typeof amateur.currentYearInStage === "number" && amateur.currentYearInStage > 0)
        ? amateur.currentYearInStage
        : usIndCount;
      const baseStartAge = (typeof amateur.usIndieStartAge === "number")
        ? amateur.usIndieStartAge
        : Math.max(18, lastAge - savedUsIndYr);
      const baseLabel = amateur.usIndieBaseLabel || amateur.backgroundHistory || "米国独立L";
      await simulateUsIndieLeague(baseStartAge, baseLabel, savedUsIndYr + 1);
      return;
    }
    if (st === "US_COLLEGE_D1") {
      if (amateur.pendingUsDraft) {
        const pd = amateur.pendingUsDraft;
        const pYr = pd.year || 3;
        const pAge = pd.age || (18 + pYr);
        if (pYr === 4) amateur.isFourYearCollegeGrad = true;
        const dRes = await enterUsMlbDraftOrPath(pYr === 3 ? "米国大3年(Junior)" : "米国大4年(Senior)", pAge, {
          isCollege: true,
          isSenior: Boolean(pd.isSenior || pYr === 4),
          canSeniorRemain: pYr === 3
        });
        delete amateur.pendingUsDraft;
        if (dRes === "signed") return;
        if (dRes === "senior") {
          logAmateur(`🎓 【D1 3年ドラフト拒否】 大学4年（Senior）に残留して翌年再挑戦します。`);
          await simulateUsCollegeD1(4);
          return;
        }
        if (dRes === "udfa") {
          await enterUsUdfa("米国大卒(UDFA)", pAge);
          return;
        }
        if (dRes === "indie") {
          await simulateUsIndieLeague(pAge, "米国大卒");
          return;
        }
        await enterUsUdfa("米国大卒(UDFA)", 22);
        return;
      }
      const d1Count = recs.filter(r => r && String(r.category || "").startsWith("米国D1")).length;
      await simulateUsCollegeD1(Math.min(4, d1Count + 1));
      return;
    }
    if (st === "US_JUCO") {
      if (amateur.pendingUsDraft) {
        const pd = amateur.pendingUsDraft;
        const pYr = pd.year || 1;
        const pAge = pd.age || (18 + pYr);
        const canTransferD1 = pYr === 2;
        const dRes = await enterUsMlbDraftOrPath(`米国JUCO(${pYr}年)`, pAge, {
          isCollege: true,
          canD1: canTransferD1,
          d1TransferLabel: "🏫 NCAA D1（3年次）へ編入する（即戦力・3年次から主力扱い）",
          canJuco: pYr === 1,
          jucoContinueLabel: "⚾ JUCO 2年目に進級する（来年のドラフトへ）"
        });
        delete amateur.pendingUsDraft;
        if (dRes === "signed") return;
        if (dRes === "juco" && pYr === 1) {
          await simulateUsJuco(2);
          return;
        }
        if (dRes === "d1" && canTransferD1) {
          logAmateur(`🏫 【NCAA D1 編入】 JUCOから4年制NCAA D1（3年次）へトランスファー編入しました！`);
          await simulateUsCollegeD1(3);
          return;
        }
        if (dRes === "udfa") {
          await enterUsUdfa("米国JUCO(UDFA)", pAge);
          return;
        }
        if (dRes === "indie") {
          await simulateUsIndieLeague(pAge, "米国JUCO");
          return;
        }
        await enterUsUdfa("米国JUCO(UDFA)", 20);
        return;
      }
      const jucoCount = recs.filter(r => r && String(r.category || "").startsWith("米国JUCO")).length;
      await simulateUsJuco(Math.min(2, jucoCount + 1));
      return;
    }
    if (st === "LMB") {
      await simulateMexicanLeague(player.age || Math.max(20, lastAge));
      return;
    }
  } finally {
    isProcessing = false;
    if (currentPhase === "amateur") {
      const actEl = document.getElementById("amatActionArea");
      if (actEl && actEl.innerHTML.trim() === "" && typeof renderAmateurUI === "function") {
        renderAmateurUI();
      }
    }
  }
}

async function simulateCollege(collegeOpts = {}, startYear = 1) {
  const resolvedStartYear = Math.max(1, Number((collegeOpts && collegeOpts.startYear) || startYear) || 1);
  if (resolvedStartYear === 1 && typeof amateur === "object" && amateur && amateur.draftQuestionnaires) {
    delete amateur.draftQuestionnaires;
  }
  if (resolvedStartYear === 1 && typeof player === "object" && player) {
    player.stealReason = "";
  }
  const homeC = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const collegeCountry = (collegeOpts && collegeOpts.studyCountry) || amateur.collegeCountry || amateur.hsCountry || homeC;
  amateur.collegeCountry = collegeCountry;
  const isStudyAbroadCol = collegeCountry !== homeC;
  amateur.backgroundHistory = isStudyAbroadCol
    ? (collegeCountry === "TW" ? "大卒(台湾留学)" : "大卒(日本留学)")
    : "大卒";
  const hsScoutPt = amateur.scoutPoint || 0;
  let s = player.stats;
  let keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const maxStat = Math.max(...keys.map(k => s[k] || 0));

  const recMeimon = hsScoutPt >= 50; // スカウトBランク以上
  const recChuken = hsScoutPt >= 35; // スカウトCランク以上
  const recShinko = hsScoutPt >= 20; // スカウトDランク以上

  const checkCollegeTokutai = (tier) => {
    if (tier === "MEIMON") return recMeimon;
    if (tier === "CHUKEN") return recChuken;
    return recShinko;
  };

  let collegeTier = amateur.collegeTier || "CHUKEN";
  let isTokutai = Boolean(amateur.collegeIsTokutai);

  if (resolvedStartYear === 1) {
    const colTitle = collegeCountry === "KR"
      ? "🇰🇷 進学先大学の選択（韓国Uリーグ）"
      : (collegeCountry === "TW"
        ? `🇹🇼 進学先大学の選択（台湾UBL${isStudyAbroadCol ? "・野球留学" : ""}）`
        : `🏫 進学先大学の選択（4年間${isStudyAbroadCol ? "・日本留学" : ""}）`);
    const colChoices = collegeCountry === "KR"
      ? [
          { label: `🏆 ソウル名門4年制大学（倍率1.25倍・${recMeimon ? "特待枠" : "セレクション"}）`, value: "MEIMON" },
          { label: `⚾ 地方4年制大学（倍率1.00倍・${recChuken ? "推薦枠" : "一般/セレクション"}）`, value: "CHUKEN" },
          { label: `⚡ 2年制専門・サイバー大学（2年で即KBOドラフト可・倍率0.85倍）`, value: "SHINKO_2YR" }
        ]
      : (collegeCountry === "TW"
        ? [
            { label: `🏆 UBL公開一級・体育名門大（倍率1.25倍・${recMeimon ? "推薦枠" : "セレクション"}）`, value: "MEIMON" },
            { label: `⚾ UBL公開一級・中堅私大（倍率1.00倍・${recChuken ? "推薦枠" : "セレクション"}）`, value: "CHUKEN" },
            { label: `🔥 UBL公開二級・一般大（倍率0.75倍・1部昇格戦あり）`, value: "SHINKO" }
          ]
        : [
            { label: `🏆 名門大学・東都1部級（注目1.25倍・競争激・${recMeimon ? "推薦枠" : "一般/セレクション"}）`, value: "MEIMON" },
            { label: `⚾ 中堅大学・地方1部（実戦成長＆安定支配下・${recChuken ? "推薦枠" : "一般/セレクション"}）`, value: "CHUKEN" },
            { label: `🔥 新興大学・地方2部（4年フル出場・大無双＆1部昇格ロマン・${recShinko ? "推薦枠" : "一般入部"}）`, value: "SHINKO" }
          ]);

    collegeTier = await triggerEvent({
      title: colTitle,
      text: `高校評価: ${hsScoutPt}pt（高卒評価78%引き継ぎ）\n${isStudyAbroadCol && collegeCountry === "TW" ? "※台湾の大学を4年卒業すると「永田ルール」によりCPBLローカル枠が得られます。\n" : ""}${isStudyAbroadCol && collegeCountry === "JP" ? "※日本の大学を4年卒業するとNPBドラフト特例（日本人枠）が適用されます。\n" : ""}推薦枠に届かない場合は一般・セレクション受験となります。`,
      choices: colChoices
    });

    isTokutai = checkCollegeTokutai(collegeTier);
    // 推薦枠に届かない場合は一般・セレクション合否判定（基準は少し緩め）
    while (!isTokutai && collegeTier !== "SHINKO" && collegeTier !== "SHINKO_2YR") {
      let passProb = 0.95;
      if (collegeTier === "MEIMON") {
        passProb = Math.max(0.12, Math.min(0.85, 0.24 + (avgStat - 40) * 0.028 + Math.max(0, maxStat - 52) * 0.014 + (hsScoutPt - 35) * 0.010));
      } else if (collegeTier === "CHUKEN") {
        passProb = Math.max(0.35, Math.min(0.92, 0.52 + (avgStat - 38) * 0.028 + Math.max(0, maxStat - 48) * 0.012 + (hsScoutPt - 25) * 0.008));
      }
      if (Math.random() < passProb) {
        await showAlertModal(
          `🎉 【${collegeTier === "MEIMON" ? "名門大学" : "中堅大学"}】一般・セレクション合格！`,
          `能力と将来性が認められ、一般・セレクション試験（合格見込み ${Math.round(passProb * 100)}%）に見事合格しました！\n下積みからのスタートになりますが、活躍時の評価伸び率（1.12倍）を武器に這い上がりましょう！`,
          "入部する！"
        );
        break;
      }

      const failedLabel = collegeTier === "MEIMON" ? "名門大学" : "中堅大学";
      const fallbackChoices = [];
      if (collegeTier === "MEIMON") {
        fallbackChoices.push({ label: `⚾ 中堅大学を受験する（${recChuken ? "✨推薦枠確定" : "📝一般/セレクション"}）`, value: "CHUKEN" });
      }
      if (collegeCountry === "KR") {
        fallbackChoices.push({ label: "⚡ 2年制専門・サイバー大学へ入学する（2年後にKBOドラフト）", value: "SHINKO_2YR" });
        fallbackChoices.push({ label: "🔥 京畿道独立リーグへ進む（1年後から毎年KBOドラフト）", value: "INDIE" });
      } else if (collegeCountry === "TW") {
        fallbackChoices.push({ label: "🔥 UBL公開二級・一般大へ入部する（1年春から出場可能）", value: "SHINKO" });
        fallbackChoices.push({ label: "🏙️ 台湾社会人（城市隊）へ進む（毎年ドラフト可）", value: "CORP" });
      } else {
        fallbackChoices.push({ label: "🔥 新興・無名大学へ入部する（1年春からレギュラー可能）", value: "SHINKO" });
        fallbackChoices.push({ label: "🏭 社会人野球へ進む（3年後にドラフト）", value: "CORP" });
        fallbackChoices.push({ label: "🔥 独立リーグへ進む（1年後から毎年ドラフト）", value: "INDIE" });
      }

      const nextStep = await triggerEvent({
        title: `😢 【${failedLabel}】一般・セレクション不合格…`,
        text: `${failedLabel}の一般・セレクション試験を受験しましたが、残念ながら不合格となりました（当時の合格見込み: ${Math.round(passProb * 100)}%）。\n\n次の進路を選択してください。`,
        choices: fallbackChoices
      });
      if (nextStep === "CORP") {
        await simulateCorporate(collegeCountry === "TW" ? 1 : 3, collegeCountry === "TW" ? 19 : 21, "高卒社会人");
        return;
      }
      if (nextStep === "INDIE") {
        await simulateIndependentLeagueFromAmateur(18, "高卒独立L");
        return;
      }
      collegeTier = nextStep;
      isTokutai = checkCollegeTokutai(collegeTier);
    }
  }

  const maxCollegeYears = (resolvedStartYear > 1 && amateur.collegeMaxYears)
    ? amateur.collegeMaxYears
    : ((collegeCountry === "KR" && collegeTier === "SHINKO_2YR") ? 2 : 4);
  amateur.collegeTier = collegeTier;
  amateur.collegeIsTokutai = isTokutai;
  amateur.collegeMaxYears = maxCollegeYears;
  amateur.collegeGradAge = 18 + maxCollegeYears;
  amateur.isFourYearCollegeGrad = false;
  amateur.stage = "COLLEGE";
  if (resolvedStartYear === 1) {
    amateur.currentYearInStage = 0;
    amateur.collegePromotedTo1stDiv = false;
    amateur.collegeRelegatedTo2ndDiv = false;
    amateur.collegeUpperYearsRegularCount = 0;
  }
  const entryFrameLabel = isStudyAbroadCol
    ? "特待野球留学枠"
    : (isTokutai ? "スポーツ推薦・特待生枠" : "一般・セレクション枠");
  const generalGrowthMult = isTokutai ? 1.00 : 1.12;

  const collegeProfile = collegeCountry === "KR"
    ? (collegeTier === "MEIMON"
      ? { teamLabel: "ソウル名門大学(Uリーグ)", reqShift: 3, scoutMult: 1.05 * generalGrowthMult, growthBonus: 1, titleNeedBonus: 0 }
      : (collegeTier === "SHINKO_2YR"
        ? { teamLabel: "2年制専門・サイバー大", reqShift: -3, scoutMult: 0.85 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 4 }
        : { teamLabel: "地方4年制大学(Uリーグ)", reqShift: 0, scoutMult: 1.00 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 0 }))
    : (collegeCountry === "TW"
      ? (collegeTier === "MEIMON"
        ? { teamLabel: "UBL公開一級・体育名門", reqShift: 3, scoutMult: 1.05 * generalGrowthMult, growthBonus: 1, titleNeedBonus: 0 }
        : (collegeTier === "SHINKO"
          ? { teamLabel: "UBL公開二級・一般大", reqShift: -4, scoutMult: 0.88 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 5 }
          : { teamLabel: "UBL公開一級・中堅大", reqShift: 0, scoutMult: 1.00 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 0 }))
      : (collegeTier === "MEIMON"
        ? { teamLabel: "名門大学(東都1部級)", reqShift: 5, scoutMult: 1.05 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 0 }
        : (collegeTier === "SHINKO"
          ? { teamLabel: "新興大学(地方2部)", reqShift: -4, scoutMult: 0.88 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 4 }
          : { teamLabel: "中堅大学(地方1部)", reqShift: 0, scoutMult: 1.00 * generalGrowthMult, growthBonus: 0, titleNeedBonus: 0 })));
  amateur.collegeTeamLabel = collegeProfile.teamLabel;

  // 高校時代のスカウト評価と基礎能力が高いほど、大学野球でも上位の活躍をしやすい
  const scoutBonus = Math.max(-0.12, Math.min(0.25, (hsScoutPt - 40) * 0.006));
  const statBonus = Math.max(-0.10, Math.min(0.15, (avgStat - 45) * 0.008));
  let perfRoll = Math.random() + scoutBonus + statBonus;

  const carryPt = resolvedStartYear > 1 ? (amateur.scoutPoint || 20) : Math.floor(hsScoutPt * 0.72);
  const colActionEl = document.getElementById("amatActionArea");
  if (colActionEl) colActionEl.innerHTML = "";
  const colPhaseEl = document.getElementById("amatPhaseTitle");
  if (colPhaseEl) colPhaseEl.innerText = `${collegeProfile.teamLabel} 進学`;
  let mainKeys = player.isPitcher ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];

  let mainMin = 2, mainSpan = 4, subMin = 2, subSpan = 3;
  let potBonusProb = 0;
  let addPt = 0;
  let collegeMsg = "";

  if (resolvedStartYear === 1) {
    amateur.collegeEntryAvg = avgStat;
  }
  let entryAvg = (typeof amateur.collegeEntryAvg === "number") ? amateur.collegeEntryAvg : avgStat;
  const gCurve = player.growthCurve || "normal";
  const baseBreakoutProb = gCurve === "super_late" ? 0.14
    : (gCurve === "late" ? 0.10
      : (gCurve === "normal" ? 0.07
        : (gCurve === "steady" ? 0.06 : 0.02)));
  const shinkoBreakoutBonus = collegeTier === "SHINKO" ? 0.02 : 0;
  const colBreakoutProb = Math.min(0.16, baseBreakoutProb + shinkoBreakoutBonus);
  const isMiracleBreakout = perfRoll < 0.90 && Math.random() < colBreakoutProb;
  if (perfRoll >= 0.90 || isMiracleBreakout) {
    mainMin = 7 + collegeProfile.growthBonus; mainSpan = 5; subMin = 4; subSpan = 4; potBonusProb = 0.50;
    addPt = Math.round((22 + Math.floor(Math.random() * 9)) * collegeProfile.scoutMult);
  } else if (perfRoll >= 0.40) {
    mainMin = 5 + collegeProfile.growthBonus; mainSpan = 4; subMin = 3; subSpan = 3; potBonusProb = 0.15;
    addPt = Math.round((15 + Math.floor(Math.random() * 7)) * collegeProfile.scoutMult);
  } else {
    mainMin = 1 + collegeProfile.growthBonus; mainSpan = 4; subMin = 1; subSpan = 3; potBonusProb = 0;
    addPt = Math.round((5 + Math.floor(Math.random() * 6)) * collegeProfile.scoutMult);
  }

  // 4年間の成長総量を決定し、1年次〜4年次にかけて毎年段階的に成長させる
  const rawColCurveMult = getAmateurGrowthCurveMult(player, "COLLEGE");
  const colCurveMult = isMiracleBreakout ? Math.min(1.10, rawColCurveMult) : rawColCurveMult;
  const totalGains = {};
  keys.forEach(k => {
    const isMain = mainKeys.includes(k);
    const rawColGain = isMain
      ? (Math.floor(Math.random() * mainSpan) + mainMin)
      : (Math.floor(Math.random() * subSpan) + subMin);
    totalGains[k] = Math.max(1, Math.round(rawColGain * colCurveMult));
    if (resolvedStartYear === 1 && potBonusProb > 0 && Math.random() < potBonusProb) {
      const capK = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, k, { baseCap: 100 }) : 100;
      player.potentials[k] = Math.min(capK, (player.potentials[k] || 60) + 2);
    }
  });

  if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
  let totalUsageBonusPt = 0;
  let accumulatedRolePt = 0;
  let upperYearsRegularCount = resolvedStartYear > 1 ? (amateur.collegeUpperYearsRegularCount || 0) : 0;
  let promotedTo1stDiv = resolvedStartYear > 1 ? Boolean(amateur.collegePromotedTo1stDiv) : false;
  let relegatedTo2ndDiv = resolvedStartYear > 1 ? Boolean(amateur.collegeRelegatedTo2ndDiv) : false;
  for (let cy = resolvedStartYear; cy <= maxCollegeYears; cy++) {
    const curColAge = 18 + cy;
    if (cy === 2) {
      const prevColIsP = player.isPitcher;
      const prevColTw = Boolean(player.isTwoWay);
      await maybeOfferAmateurTwoWaySpecialization("大学野球", curColAge);
      if (player.isPitcher !== prevColIsP || (prevColTw && !player.isTwoWay)) {
        s = player.stats;
        keys = getStatKeys(player.isPitcher);
        mainKeys = player.isPitcher ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
        const specNewAvg = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
        entryAvg = specNewAvg;
        amateur.collegeEntryAvg = specNewAvg;
        // 専念後の実能力ベースで perfRoll と addPt を再評価（投手時代の低ロール引きずりによる評価停滞を解消）
        const specStatBonus = Math.max(-0.08, Math.min(0.24, (specNewAvg - 44) * 0.014));
        perfRoll = Math.max(0.38, Math.min(1.15, Math.random() * 0.72 + 0.24 + scoutBonus * 0.65 + specStatBonus));
        if (perfRoll >= 0.88) {
          mainMin = 7 + collegeProfile.growthBonus; mainSpan = 5; subMin = 4; subSpan = 4;
          addPt = Math.max(addPt, Math.round((22 + Math.floor(Math.random() * 9)) * collegeProfile.scoutMult));
        } else if (perfRoll >= 0.45) {
          mainMin = 5 + collegeProfile.growthBonus; mainSpan = 4; subMin = 3; subSpan = 3;
          addPt = Math.max(addPt, Math.round((15 + Math.floor(Math.random() * 7)) * collegeProfile.scoutMult));
        }
        keys.forEach(k => {
          const isMainNew = mainKeys.includes(k);
          const rawNew = isMainNew
            ? (Math.floor(Math.random() * mainSpan) + mainMin)
            : (Math.floor(Math.random() * subSpan) + subMin);
          totalGains[k] = Math.max(1, Math.round(rawNew * colCurveMult));
        });
      }
    }
    const jpNames = getStatNamesJP(player.isPitcher);
    const upLogs = [];
    keys.forEach(k => {
      const stepGain = Math.floor((totalGains[k] * cy) / maxCollegeYears) - Math.floor((totalGains[k] * (cy - 1)) / maxCollegeYears);
      if (stepGain > 0) {
        s[k] = Math.min(100, (s[k] || 0) + stepGain);
        upLogs.push(`${jpNames[k] || k}+${stepGain}`);
      }
    });
    const twColUps = growTwoWayBatStatsInAmateur(player, { minUp: 1, maxUp: 3, potBoostChance: 0.20 });
    if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
    if (twColUps.length > 0) upLogs.push(`⚡打撃(${twColUps.slice(0, 3).join("・")})`);

    // 下級生の壁と保護：名門大(1年+5 / 2年+2)、中堅大(1年+2 / 2年0)、特待生は1〜2年次-2緩和
    let gradeWall = 0;
    if (collegeTier === "MEIMON") {
      gradeWall = cy === 1 ? 5 : (cy === 2 ? 2 : (cy === 3 ? 1 : 0));
    } else if (collegeTier === "CHUKEN") {
      gradeWall = cy === 1 ? 2 : 0;
    }
    const tokutaiRelief = (isTokutai && cy <= 2) ? -2 : 0;
    const divShift = relegatedTo2ndDiv ? -2 : 0;
    const yearReqShift = collegeProfile.reqShift + gradeWall + tokutaiRelief + divShift;

    const curColAvg = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const colGrownDelta = Math.max(0, curColAvg - entryAvg);
    const growthPerfBoost = Math.min(0.18, Math.max(0, (colGrownDelta - 5) * 0.014));
    const abilityPerfBoost = Math.min(0.18, Math.max(0, (curColAvg - (46 + collegeProfile.reqShift)) * 0.016));
    const yearPerf = Math.max(0.15, Math.min(1.15, perfRoll * (0.68 + cy * 0.09) + growthPerfBoost + abilityPerfBoost + (Math.random() * 0.16 - 0.08)));
    const activeTeamLabel = relegatedTo2ndDiv
      ? collegeProfile.teamLabel.replace("1部", "2部")
      : (collegeTier === "SHINKO" && promotedTo1stDiv
        ? (collegeCountry === "TW" ? "UBL公開一級・昇格大" : "新興大学(地方1部昇格)")
        : collegeProfile.teamLabel);
    amateur.collegeTeamLabel = activeTeamLabel;
    const recRes = generateAmateurOrIndieSeasonRecord({
      category: "大学野球",
      yearLabel: `大学${cy}年`,
      age: curColAge,
      teamLabel: activeTeamLabel,
      perfRoll: yearPerf,
      gamesBase: 26,
      isIndie: false,
      reqShift: yearReqShift
    });

    const uRatio = recRes.usageRatio || 0;
    // 実戦出場ベースの成長連動（レギュラーは実戦で伸び、名門ベンチ外は停滞）
    if (uRatio >= 0.70) {
      let repBonusCount = 0;
      const isSuperYear = collegeTier === "SHINKO"
        ? (uRatio >= 0.82 && yearPerf >= 0.74)
        : (uRatio >= 0.88 && yearPerf >= 0.80);
      if (collegeTier === "MEIMON") repBonusCount = 2;
      else if (collegeTier === "CHUKEN") repBonusCount = 1;
      else if (collegeTier === "SHINKO") repBonusCount = (isSuperYear || promotedTo1stDiv) ? 2 : 1;
      for (let ri = 0; ri < repBonusCount; ri++) {
        const rk = keys[Math.floor(Math.random() * keys.length)];
        if ((s[rk] || 0) < 100) {
          s[rk] = Math.min(100, (s[rk] || 0) + 1);
          upLogs.push(`${jpNames[rk]}+1(実戦)`);
        }
      }
      if (collegeTier === "SHINKO" && isSuperYear && player.potentials) {
        const pk = mainKeys[Math.floor(Math.random() * mainKeys.length)];
        const capPk = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, pk, { baseCap: 100 }) : 100;
        player.potentials[pk] = Math.min(capPk, (player.potentials[pk] || 60) + 1);
      }
    } else if (uRatio < 0.20 && collegeTier === "MEIMON") {
      const rk = keys[Math.floor(Math.random() * keys.length)];
      s[rk] = Math.max(25, (s[rk] || 0) - 1);
      upLogs.push(`${jpNames[rk]}-1(実戦不足)`);
    }
    const regStartYear = maxCollegeYears === 2 ? 1 : 3;
    if (cy >= regStartYear && uRatio >= 0.70) {
      upperYearsRegularCount++;
    }

    // 学年ごとのスカウト評価上昇を実際の出場立場（usageRatio）に応じてスケーリング（控え・準レギュラーが続くと上がらない）
    const baseYearStepPt = Math.floor((addPt * cy) / maxCollegeYears) - Math.floor((addPt * (cy - 1)) / maxCollegeYears);
    const isUpperYear = maxCollegeYears === 2 ? (cy >= 2) : (cy >= 3);
    let roleStepScale = 1.0;
    if (uRatio >= 0.88) {
      roleStepScale = 1.05; // 主力レギュラー / 主戦エース
    } else if (uRatio >= 0.70) {
      roleStepScale = 0.85; // レギュラー / 先発・主軸
    } else if (uRatio >= 0.45) {
      roleStepScale = isUpperYear ? 0.50 : 0.58; // 準レギュラーは評価の伸びが控えめ
    } else if (uRatio >= 0.20) {
      roleStepScale = isUpperYear ? -0.25 : 0.08; // 上級生でも控え止まりは評価ダウン
    } else {
      roleStepScale = cy >= 2 ? -0.45 : 0.0; // ベンチ外・僅少
    }
    const promoStepMult = (collegeTier === "SHINKO" && promotedTo1stDiv) ? 1.35 : 1.0;
    accumulatedRolePt += Math.round(baseYearStepPt * roleStepScale * promoStepMult);

    let yearEventNote = "";
    // 中堅大（CHUKEN）および台湾UBL公開二級（SHINKO）限定：2・3年秋の1部・2部入替戦（昇格勝利／2部降格）
    if ((collegeTier === "CHUKEN" || collegeTier === "SHINKO") && (cy === 2 || cy === 3)) {
      const promoPerfBar = collegeTier === "SHINKO" ? 0.70 : 0.70;
      const promoUsageBar = collegeTier === "SHINKO" ? 0.65 : 0.60;
      if (collegeTier === "CHUKEN" && !relegatedTo2ndDiv && yearPerf < 0.36 && Math.random() < 0.45) {
        relegatedTo2ndDiv = true;
        const relDrop = 3 + Math.floor(Math.random() * 2); // -3〜-4pt
        totalUsageBonusPt -= relDrop;
        recRes.record.note = `${recRes.record.note} / 秋季入替戦敗退(2部降格)`;
        yearEventNote += `\n🌧️【入替戦敗退・2部降格】秋季入替戦で力尽き2部リーグへ降格…。スカウト評価-${relDrop}pt。`;
      } else if ((relegatedTo2ndDiv || !promotedTo1stDiv) && yearPerf >= promoPerfBar && uRatio >= promoUsageBar) {
        const wasRelegated = relegatedTo2ndDiv;
        relegatedTo2ndDiv = false;
        promotedTo1stDiv = true;
        const irekaeBonus = 4 + Math.floor(Math.random() * 3); // +4〜+6pt
        totalUsageBonusPt += irekaeBonus;
        const winLabel = wasRelegated ? "1部復帰入替戦勝利" : "1部昇格入替戦勝利";
        recRes.record.titles.push(winLabel);
        if (!amateur.collegeTitles.includes(winLabel)) amateur.collegeTitles.push(winLabel);
        yearEventNote += `\n🔥【${winLabel}】秋の入替戦で大車輪の活躍！チームを1部へ導きスカウト評価+${irekaeBonus}pt！`;
      }
    }

    // 全国大会の試合数補填（3・4年次で主力出場率72%以上かつ好成績）＆全国大会ボーナス（+5〜+12pt）
    if (cy >= 3 && uRatio >= 0.72 && yearPerf >= 0.78 && (collegeTier === "MEIMON" || promotedTo1stDiv || recRes.record.titles.length > 0)) {
      const addNatGames = 4 + Math.floor(Math.random() * 2); // +4〜5試合
      if (player.isPitcher) {
        const addG = Math.max(2, Math.round(addNatGames * 0.6));
        const addIP = Math.round(addG * 5.0);
        recRes.record.g = (recRes.record.g || 0) + addG;
        recRes.record.ipOuts = (recRes.record.ipOuts || 0) + addIP * 3;
        recRes.record.ipStr = `${Math.floor(recRes.record.ipOuts / 3)}.0`;
        recRes.record.so = (recRes.record.so || 0) + Math.round(addIP * 0.95);
        recRes.record.w = (recRes.record.w || 0) + Math.max(1, Math.floor(addG * 0.65));
        recRes.summaryText = `${recRes.record.g}登板(${recRes.roleNote}) ${recRes.record.w}勝${recRes.record.l}敗 / ${recRes.record.ipStr}回 ${recRes.record.so}奪三振 / 防御率${recRes.record.era}`;
      } else {
        const addAB = addNatGames * 4;
        const addH = Math.round(addAB * (parseFloat(recRes.record.avg) || 0.300));
        const addHR = Math.random() < 0.65 ? 1 : 0;
        recRes.record.g = (recRes.record.g || 0) + addNatGames;
        recRes.record.ab = (recRes.record.ab || 0) + addAB;
        recRes.record.h = (recRes.record.h || 0) + addH;
        recRes.record.hr = (recRes.record.hr || 0) + addHR;
        recRes.record.rbi = (recRes.record.rbi || 0) + Math.max(addHR, Math.round(addH * 0.6));
        recRes.record.avg = (recRes.record.h / Math.max(1, recRes.record.ab)).toFixed(3).replace(/^0/, "");
        recRes.summaryText = `${recRes.record.g}試合(${recRes.roleNote}) 打率${recRes.record.avg} (${recRes.record.ab}-${recRes.record.h}) ${recRes.record.hr}本 ${recRes.record.rbi}打点 ${recRes.record.sb}盗塁 OPS ${recRes.record.ops}`;
      }
      const alreadyPlayedNat = amateur.collegeTitles.includes("大学全国大会出場") || amateur.collegeTitles.includes("大学全国大会ベスト4");
      const natBonus = alreadyPlayedNat ? (3 + Math.floor(Math.random() * 4)) : (5 + Math.floor(Math.random() * 8));
      totalUsageBonusPt += natBonus;
      const natTitle = natBonus >= 10 ? "大学全国大会ベスト4" : "大学全国大会出場";
      if (!recRes.record.titles.includes(natTitle)) recRes.record.titles.push(natTitle);
      if (!amateur.collegeTitles.includes(natTitle)) amateur.collegeTitles.push(natTitle);
      const colNatTourLabel = collegeCountry === "TW" ? "UBL公開組決勝トーナメント" : (collegeCountry === "KR" ? "KUSF・Uリーグ王座決定戦" : "大学選手権／明治神宮大会");
      yearEventNote += `\n🏟️【全国大会出場・試合数+${addNatGames}補填】${colNatTourLabel}で躍動しスカウト評価+${natBonus}pt！`;
    }

    // 4年次に実際に主力レギュラー／主戦エースとして高パフォーマンスを発揮した場合のみ大学代表選出
    const colRepTitle = collegeCountry === "TW" ? "台湾大学代表" : (collegeCountry === "KR" ? "韓国大学代表" : "大学日本代表");
    const hasNatStage = amateur.collegeTitles.some(t => t.includes("全国大会"));
    const canRepByLeague = collegeTier !== "SHINKO" || promotedTo1stDiv || hasNatStage;
    if (cy === 4 && canRepByLeague && uRatio >= 0.85 && (perfRoll >= 0.88 || isMiracleBreakout || yearPerf >= 0.92)) {
      const isNewRep = !amateur.collegeTitles.includes(colRepTitle);
      if (isNewRep) amateur.collegeTitles.push(colRepTitle);
      if (!recRes.record.titles.includes(colRepTitle)) recRes.record.titles.push(colRepTitle);
      if (isNewRep) {
        totalUsageBonusPt += 5;
        yearEventNote += `\n🇯🇵【${colRepTitle}選出】大学球界トップクラスの実績が評価されスカウト評価+5pt！`;
      }
    }
    if (recRes.record.titles.length > 0) {
      recRes.record.note = `${recRes.record.note.split(" / ")[0]} / ${recRes.record.titles.join("・")}`;
    }
    amateur.seasonRecords.push(recRes.record);

    // 所属大学ごとの注目度×出場実績ボーナス（控え・ベンチ外が続くと減点）
    if (collegeTier === "MEIMON") {
      if (cy >= 3 && uRatio < 0.40) totalUsageBonusPt -= 4;
      else if (cy === 2 && uRatio < 0.25) totalUsageBonusPt -= 2;
    } else if (collegeTier === "CHUKEN") {
      if (cy >= 3 && uRatio < 0.40) totalUsageBonusPt -= 3;
    } else if (collegeTier === "SHINKO") {
      const leagueOnlyTitles = recRes.record.titles.filter(t => !t.includes("入替戦") && !t.includes("全国大会") && !t.includes("代表"));
      if (leagueOnlyTitles.length > 0) totalUsageBonusPt += Math.min(2, collegeProfile.titleNeedBonus);
      if (!promotedTo1stDiv && uRatio >= 0.75 && yearPerf >= 0.72) {
        const shinkoDomPt = 3 + Math.floor(Math.random() * 2); // +3〜+4pt
        totalUsageBonusPt += shinkoDomPt;
        const domLabel = collegeCountry === "TW" ? "公開二級の隠し玉として注目" : "地方2部の隠し玉として注目";
        yearEventNote += `\n✨【${domLabel}】圧倒的な活躍がスカウトの目に留まり評価+${shinkoDomPt}pt！`;
      }
      if (cy >= 3 && !promotedTo1stDiv && (uRatio < 0.70 || yearPerf < 0.55)) {
        totalUsageBonusPt -= 1;
      } else if (promotedTo1stDiv && uRatio < 0.70) {
        totalUsageBonusPt -= 1;
      }
    }
    amateur.scoutPoint = Math.max(10, carryPt + accumulatedRolePt + totalUsageBonusPt);

    const growthNote = upLogs.length > 0 ? ` <span style="color:#2f855a; font-size:11px;">[成長: ${upLogs.join(" / ")}]</span>` : "";
    const titleNote = recRes.record.titles.length > 0 ? ` 🏆[${recRes.record.titles.join("・")}]` : "";
    logAmateur(`🎓 【${activeTeamLabel}(${entryFrameLabel}) / 大学${cy}年（${curColAge}歳）】 ${recRes.summaryText}${titleNote}（スカウト評価: ${amateur.scoutPoint}pt）${growthNote}`);

    const phaseTitleEl = document.getElementById("amatPhaseTitle");
    if (phaseTitleEl) phaseTitleEl.innerText = `${activeTeamLabel} 大学${cy}年（${curColAge}歳）シーズン終了`;
    amateur.currentYearInStage = cy;
    amateur.collegePromotedTo1stDiv = promotedTo1stDiv;
    amateur.collegeRelegatedTo2ndDiv = relegatedTo2ndDiv;
    amateur.collegeUpperYearsRegularCount = upperYearsRegularCount;
    updateAmateurStatsDisplay();
    saveGameState("amateur");

    await showAlertModal(
      `🎓 大学${cy}年（${curColAge}歳）成績`,
      `【所属】${activeTeamLabel}（${entryFrameLabel}）\n【成績】${recRes.summaryText}${recRes.record.titles.length > 0 ? `\n【実績】🏆 ${recRes.record.titles.join(" / ")}` : ""}${yearEventNote}${upLogs.length > 0 ? `\n【成長】${upLogs.join(" / ")}` : ""}\n【スカウト評価】${amateur.scoutPoint}pt`,
      cy < maxCollegeYears ? `大学${cy + 1}年生へ` : "進路選択へ"
    );

    // 韓国4年制大学：2年次終了時アーリードラフト申請
    if (collegeCountry === "KR" && maxCollegeYears === 4 && cy === 2 && !isStudyAbroadCol) {
      const earlyChoice = await triggerEvent({
        title: "⚡ 【韓国Uリーグ】2年次 アーリードラフト申請",
        text: `韓国の大学2年目を終えました（現在評価: ${amateur.scoutPoint}pt）。\n卒業を待たずに今年「アーリードラフト」へ参加申請しますか？\n（※指名漏れの場合も大学3・4年へ継続できますが、直後の育成契約はできません）`,
        choices: [
          { label: "⚡ アーリードラフトに申請してKBOに挑戦する！", value: "early_draft" },
          { label: "🏫 申請を見送り、大学3・4年でさらに実力を磨く", value: "stay" }
        ]
      });
      if (earlyChoice === "early_draft") {
        const earlySnub = getDraftSnubInfo(amateur.scoutPoint, "大卒", curColAge);
        const earlyEval = calculateDraftEvalPt("大卒", curColAge).evalPt;
        if (!earlySnub.snubbed && earlyEval >= 34) {
          const earlyRes = await enterProDraft("大卒(アーリー)", curColAge, false);
          if (earlyRes && earlyRes.drafted) return;
        } else {
          await showAlertModal("😢 アーリードラフト指名見送り", "アーリードラフトでの本指名は見送られました（規定により育成契約不可）。大学3年生へ進級し、卒業年次でのリベンジを期します！", "大学3年生へ");
          logAmateur(`⚡ 【KBOアーリードラフト見送り】2年次で申請するも本指名ならず。大学残留で再起を期す。`);
        }
      }
    }

    // 台湾大学（UBL）：在学中（1〜3年次）毎年CPBL選秀會エントリー可能（※永田ルール未達の日本人留学生は4年卒業必須）
    if (collegeCountry === "TW" && cy < maxCollegeYears && !(homeC === "JP" && isStudyAbroadCol && player.studyAbroadLocalLeague !== "CPBL")) {
      const twEarlyChoice = await triggerEvent({
        title: `🇹🇼 【台湾UBL】大学${cy}年終了・CPBL選秀會エントリー`,
        text: `台湾の大学野球では在学中でも毎年夏のCPBL選秀會（ドラフト）に挑戦できます（現在評価: ${amateur.scoutPoint}pt）。`,
        choices: [
          { label: `📄 今年のCPBL選秀會（ドラフト）にエントリーする！`, value: "enter_cpbl" },
          { label: `🏫 大学${cy + 1}年へ進級してさらに評価を高める`, value: "stay" }
        ]
      });
      if (twEarlyChoice === "enter_cpbl") {
        const twSnub = getDraftSnubInfo(amateur.scoutPoint, "大卒", curColAge);
        if (!twSnub.snubbed) {
          const twRes = await enterProDraft(`大卒(${cy}年次中退)`, curColAge, amateur.scoutPoint < 34);
          if (twRes && twRes.drafted) return;
        } else {
          await showAlertModal("😢 CPBL選秀會・指名見送り", `大学${cy}年次でのCPBL選秀會は指名見送りとなりました。大学に残留して実力を磨きます！`, `大学${cy + 1}年生へ`);
          logAmateur(`🇹🇼 【UBL ${cy}年次選秀會見送り】大学残留を選択し、次年度での指名を目指します。`);
        }
      }
    }
  }

  // 野球留学4年卒業時のローカル枠特例付与
  if (isStudyAbroadCol && maxCollegeYears === 4) {
    if (homeC === "JP" && collegeCountry === "TW") {
      player.studyAbroadLocalLeague = "CPBL";
      player.hasNagataRuleOrigin = true;
      logAmateur(`✈️ 【永田ルール達成！】台湾の大学に4年間在学・卒業したことで、CPBLドラフトに「台湾ローカル枠」としてエントリー可能になりました！`);
    } else if ((homeC === "KR" || homeC === "TW") && collegeCountry === "JP") {
      player.studyAbroadLocalLeague = "NPB";
      logAmateur(`✈️ 【NPBドラフト特例達成！】日本の大学を卒業したことで、NPBドラフトに「日本人選手枠」としてエントリー可能になりました！`);
    }
  }

  const finalCollegeTeamLabel = amateur.collegeTeamLabel || collegeProfile.teamLabel;
  const colRepCheckTitle = collegeCountry === "TW" ? "台湾大学代表" : (collegeCountry === "KR" ? "韓国大学代表" : "大学日本代表");
  if (amateur.collegeTitles.includes(colRepCheckTitle)) {
    collegeMsg = `🎓 【${finalCollegeTeamLabel}（${entryFrameLabel}）】で大きく飛躍し、「${colRepCheckTitle}」として全国に名を轟かせました！`;
  } else if (upperYearsRegularCount >= 1) {
    collegeMsg = `🎓 【${finalCollegeTeamLabel}（${entryFrameLabel}）】でレギュラーとして堅実な活躍を見せました。`;
  } else {
    collegeMsg = `🎓 【${finalCollegeTeamLabel}（${entryFrameLabel}）】の選手層の前にレギュラー定着ならず、苦しい${maxCollegeYears}年間となりました…。`;
  }

  if (upperYearsRegularCount >= 1) {
    const endColAvg = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const finalGrownDelta = Math.max(0, endColAvg - entryAvg);
    const maxColStat = keys.reduce((mx, k) => Math.max(mx, s[k] || 0), 0);
    const growthEvalBonus = finalGrownDelta >= 18 ? 6 : (finalGrownDelta >= 13 ? 4 : (finalGrownDelta >= 9 ? 2 : 0));
    const toolEvalBonus = maxColStat >= 74 ? 4 : (maxColStat >= 66 ? 2 : 0);
    const gradBonusCap = (perfRoll >= 0.90 || isMiracleBreakout) ? 4 : 6;
    const gradCombinedBonus = Math.min(gradBonusCap, growthEvalBonus + toolEvalBonus);
    if (gradCombinedBonus > 0) {
      totalUsageBonusPt += gradCombinedBonus;
      const bonusReasons = [];
      if (growthEvalBonus > 0) bonusReasons.push(`大学での急成長(+${Math.round(finalGrownDelta)})`);
      if (toolEvalBonus > 0) bonusReasons.push(`際立つ一芸ツール(最大${Math.round(maxColStat)})`);
      logAmateur(`🌟 【大学成長・素質評価ボーナス】レギュラー定着に加え${bonusReasons.join("・")}がスカウト陣に高く評価され、ドラフト評価+${gradCombinedBonus}pt！`);
    }
  }
  amateur.isFourYearCollegeGrad = (maxCollegeYears === 4);
  amateur.scoutPoint = Math.max(10, carryPt + accumulatedRolePt + totalUsageBonusPt);
  await maybeTriggerAmateurStealEvent("COLLEGE", { tier: collegeTier });
  amateur.stage = "COLLEGE_DECISION";
  amateur.currentYearInStage = 0;

  logAmateur(`${collegeMsg}（大学${maxCollegeYears}年間完了 / 最終査定: ${amateur.scoutPoint}pt）`);
  renderAmateurUI();
  saveGameState("amateur");
}

async function simulateCorporate(years, draftAge, label, forcedTier = null, firstYearPriority = false, startYear = 1) {
  const resolvedStartYear = Math.max(1, Number(startYear) || 1);
  if (resolvedStartYear === 1 && typeof amateur === "object" && amateur && amateur.draftQuestionnaires) {
    delete amateur.draftQuestionnaires;
  }
  if (resolvedStartYear === 1 && typeof player === "object" && player) {
    player.stealReason = "";
  }
  amateur.backgroundHistory = label;
  const corpCountry = amateur.corpCountry || amateur.collegeCountry || amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
  const isTwCorp = corpCountry === "TW";
  const isHsDirect = label.includes("高卒") && !forcedTier;
  const curPt = amateur.scoutPoint || 0;
  let corpTier = forcedTier || (resolvedStartYear > 1 ? (amateur.corpTier || "CHUKEN") : null);
  if (!corpTier && resolvedStartYear === 1) {
    const corpChoices = [];
    if (isTwCorp) {
      if (curPt >= 45 || !isHsDirect) {
        corpChoices.push({ label: "🏦 公営2大名門（合作金庫・台湾電力モデル｜倍率1.25倍・終身雇用枠）", value: "MEIMON" });
      }
      corpChoices.push({ label: "🏙️ 城市隊（台北・新北・台中モデル｜倍率1.00倍・毎年CPBL挑戦）", value: "CHUKEN" });
      corpChoices.push({ label: "⚒️ 民間成棒・クラブチーム（倍率0.75倍・出場し易い）", value: "CLUB" });
    } else {
      if (!isHsDirect || curPt >= 48) {
        corpChoices.push({ label: "🏢 超名門社会人（倍率1.25倍 / 競争激）", value: "MEIMON" });
      }
      if (!isHsDirect || curPt >= 35) {
        corpChoices.push({ label: "🏭 中堅社会人（倍率1.00倍 / バランス型）", value: "CHUKEN" });
      }
      corpChoices.push({ label: "⚒️ クラブ・新興（倍率0.72倍 / 出場し易い）", value: "CLUB" });
    }

    const limitNote = isTwCorp
      ? "\n（※台湾の社会人は1年目から毎年CPBL選秀會・自主培訓へ挑戦できます）"
      : (isHsDirect ? `\n（※高卒直接：超名門48pt+ / 中堅35pt+ が必要｜現在 ${curPt}pt）` : "");
    corpTier = await triggerEvent({
      title: isTwCorp ? `🇹🇼 台湾社会人チームの選択` : `🏭 社会人チームの選択（${years}年間）`,
      text: `所属する社会人チームを選択してください。${limitNote}`,
      choices: corpChoices
    });
  }
  if (!corpTier) corpTier = "CHUKEN";

  const corpProfile = isTwCorp
    ? (corpTier === "MEIMON"
      ? { teamLabel: "合作金庫・台湾電力(公営名門)", reqShift: 3, scoutMult: 1.12, growthMinAdj: 1, growthSpan: 5, titleNeedBonus: 0 }
      : (corpTier === "CLUB"
        ? { teamLabel: "民間成棒・クラブ", reqShift: -4, scoutMult: 0.79, growthMinAdj: 0, growthSpan: 3, titleNeedBonus: 3 }
        : { teamLabel: "城市隊(自治体成棒)", reqShift: 0, scoutMult: 1.00, growthMinAdj: 0, growthSpan: 4, titleNeedBonus: 0 }))
    : (corpTier === "MEIMON"
      ? { teamLabel: "超名門社会人", reqShift: 4, scoutMult: 1.12, growthMinAdj: 1, growthSpan: 5, titleNeedBonus: 0 }
      : (corpTier === "CLUB"
        ? { teamLabel: "クラブ・新興社会人", reqShift: -4, scoutMult: 0.78, growthMinAdj: 0, growthSpan: 3, titleNeedBonus: 3 }
        : { teamLabel: "中堅社会人", reqShift: 1, scoutMult: 1.00, growthMinAdj: 0, growthSpan: 4, titleNeedBonus: 0 }));
  amateur.corpTier = corpTier;
  amateur.corpYears = years;
  amateur.corpDraftAge = draftAge;
  amateur.corpLabel = label;
  amateur.corpFirstYearPriority = Boolean(firstYearPriority);
  amateur.corpTeamLabel = corpProfile.teamLabel;
  amateur.stage = "CORPORATE";
  if (resolvedStartYear === 1) {
    amateur.currentYearInStage = 0;
  }
  const corpActionEl = document.getElementById("amatActionArea");
  if (corpActionEl) corpActionEl.innerHTML = "";
  const corpPhaseEl = document.getElementById("amatPhaseTitle");
  if (corpPhaseEl) corpPhaseEl.innerText = `${corpProfile.teamLabel} 入社`;

  if (forcedTier && resolvedStartYear === 1) {
    logAmateur(`🏢 【${corpProfile.teamLabel}へ入社】${firstYearPriority ? "事前の内定・約束通り入社し、1年目から出場機会が優遇（ハードル-2緩和）されます。" : ""}`);
  }

  let s = player.stats;
  let keys = getStatKeys(player.isPitcher);
  const growthTier = Math.random();
  const minUp = Math.max(1, (growthTier < 0.25 ? 2 : 3) + corpProfile.growthMinAdj);
  const spanUp = corpProfile.growthSpan;
  const corpCurveMult = getAmateurGrowthCurveMult(player, "CORPORATE");
  const corpGains = {};
  keys.forEach(k => {
    const rawCorpGain = Math.floor(Math.random() * spanUp) + minUp;
    corpGains[k] = Math.max(1, Math.round(rawCorpGain * corpCurveMult));
  });

  if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
  const startCorpAge = draftAge - years + 1;
  const carryRate = label.includes("高卒") ? 0.68 : 0.78;
  const carryPt = resolvedStartYear > 1 ? (amateur.scoutPoint || 20) : Math.floor((amateur.scoutPoint || 0) * carryRate);
  const endAvgEst = keys.reduce((acc, k) => acc + Math.min(100, (s[k] || 0) + corpGains[k]), 0) / keys.length;
  let perfRoll = Math.random() + Math.max(-0.15, (endAvgEst - 55) * 0.01);

  let baseAddPt = 0;
  let corpMsg = "";
  if (perfRoll >= 0.75) {
    baseAddPt = Math.round((12 + Math.floor(Math.random() * 5)) * corpProfile.scoutMult);
    corpMsg = `🏢 【${corpProfile.teamLabel}】で即戦力級の存在感を発揮し、NPBスカウト陣の熱い視線を集めました！`;
  } else if (perfRoll >= 0.35) {
    baseAddPt = Math.round((8 + Math.floor(Math.random() * 5)) * corpProfile.scoutMult);
    corpMsg = `🏢 【${corpProfile.teamLabel}】で${years}年間揉まれ、大人の野球を体得しました。`;
  } else {
    baseAddPt = Math.round((2 + Math.floor(Math.random() * 4)) * corpProfile.scoutMult);
    corpMsg = `🏢 【${corpProfile.teamLabel}】の激しい競争の中で思うような成績を残せませんでした…。`;
  }

  let totalCorpTournamentBonus = 0;
  let accumulatedCorpRolePt = 0;
  let corpRegularYearsCount = 0;
  const isHsEntry = label.includes("高卒");

  for (let y = resolvedStartYear; y <= years; y++) {
    if (y === 1) {
      const prevCorpIsP = player.isPitcher;
      const prevCorpTw = Boolean(player.isTwoWay);
      await maybeOfferAmateurTwoWaySpecialization("社会人野球", startCorpAge + y - 1);
      if (player.isPitcher !== prevCorpIsP || (prevCorpTw && !player.isTwoWay)) {
        s = player.stats;
        keys = getStatKeys(player.isPitcher);
        const specCorpAvg = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
        const specCorpStatBonus = Math.max(-0.08, Math.min(0.22, (specCorpAvg - 48) * 0.014));
        perfRoll = Math.max(0.38, Math.min(1.15, Math.random() * 0.72 + 0.24 + specCorpStatBonus));
        if (perfRoll >= 0.85) {
          baseAddPt = Math.max(baseAddPt, Math.round((14 + Math.floor(Math.random() * 6)) * corpProfile.scoutMult));
        } else if (perfRoll >= 0.45) {
          baseAddPt = Math.max(baseAddPt, Math.round((8 + Math.floor(Math.random() * 5)) * corpProfile.scoutMult));
        }
        keys.forEach(k => {
          const rawCorpNew = Math.floor(Math.random() * spanUp) + minUp;
          corpGains[k] = Math.max(1, Math.round(rawCorpNew * corpCurveMult));
        });
      }
    }
    const jpNames = getStatNamesJP(player.isPitcher);
    const upLogs = [];
    keys.forEach(k => {
      const stepGain = Math.floor((corpGains[k] * y) / years) - Math.floor((corpGains[k] * (y - 1)) / years);
      if (stepGain > 0) {
        s[k] = Math.min(100, (s[k] || 0) + stepGain);
        upLogs.push(`${jpNames[k] || k}+${stepGain}`);
      }
    });
    const twCorpUps = growTwoWayBatStatsInAmateur(player, { minUp: 1, maxUp: 2, potBoostChance: 0.15 });
    if (typeof syncPotentialsFloorToStats === "function") syncPotentialsFloorToStats(player);
    if (twCorpUps.length > 0) upLogs.push(`⚡打撃(${twCorpUps.slice(0, 3).join("・")})`);

    const yrAge = startCorpAge + y - 1;
    const yrPerf = Math.max(0.15, Math.min(1.15, perfRoll * (0.80 + y * 0.09) + (Math.random() * 0.14 - 0.07)));
    // 経歴による出場補正：大卒内定組は1年目-2緩和、高卒直接入社組は1年目+3 / 2年目+1
    const expWall = isHsEntry ? (y === 1 ? 3 : (y === 2 ? 1 : 0)) : ((y === 1 && firstYearPriority) ? -2 : 0);
    const yrReqShift = corpProfile.reqShift + expWall;

    const recRes = generateAmateurOrIndieSeasonRecord({
      category: "社会人野球",
      yearLabel: `社会人${y}年目`,
      age: yrAge,
      teamLabel: corpProfile.teamLabel,
      perfRoll: yrPerf,
      gamesBase: 28,
      isIndie: false,
      reqShift: yrReqShift
    });

    const uRatio = recRes.usageRatio || 0;
    if (uRatio >= 0.70) corpRegularYearsCount++;
    const baseCorpStepPt = Math.floor((baseAddPt * y) / years) - Math.floor((baseAddPt * (y - 1)) / years);
    let corpRoleScale = 1.0;
    if (uRatio >= 0.88) corpRoleScale = 1.05;
    else if (uRatio >= 0.70) corpRoleScale = 0.85;
    else if (uRatio >= 0.45) corpRoleScale = (y === years ? 0.35 : 0.45); // 準レギュラーは評価伸び悩み
    else if (uRatio >= 0.20) corpRoleScale = -0.35; // 社会人で控え止まりは評価ダウン
    else corpRoleScale = -0.60; // ベンチ外
    accumulatedCorpRolePt += Math.round(baseCorpStepPt * corpRoleScale);

    let yearTournamentNote = "";
    if (isTwCorp) {
      // 🇹🇼 台湾社会人：全国成棒甲組春季聯賽 ＆ 爆米花棒球聯盟（ポップコーンリーグ）
      const springRoll = Math.random() + (corpTier === "MEIMON" ? 0.16 : 0.02) + (yrPerf - 0.5) * 0.35;
      if (springRoll >= 0.85 && uRatio >= 0.60) {
        const spPt = 4 + Math.floor(Math.random() * 4);
        totalCorpTournamentBonus += spPt;
        const spTitle = springRoll >= 0.96 ? "春季聯賽優勝" : "春季聯賽ベスト4";
        if (!recRes.record.titles.includes(spTitle)) recRes.record.titles.push(spTitle);
        if (!amateur.corpTitles.includes(spTitle)) amateur.corpTitles.push(spTitle);
        yearTournamentNote += `\n🌸【全国成棒甲組春季聯賽】${spTitle}に貢献（評価+${spPt}pt）！`;
      }
      const popcornRoll = Math.random() + (corpTier === "MEIMON" ? 0.18 : 0.04) + (yrPerf - 0.5) * 0.35;
      if (popcornRoll >= 0.78 && uRatio >= 0.65) {
        const popPt = 5 + Math.floor(Math.random() * 5);
        totalCorpTournamentBonus += popPt;
        const popTitle = popcornRoll >= 0.94 ? "爆米花聯盟優勝" : "爆米花聯盟優秀選手";
        if (!recRes.record.titles.includes(popTitle)) recRes.record.titles.push(popTitle);
        if (!amateur.corpTitles.includes(popTitle)) amateur.corpTitles.push(popTitle);
        yearTournamentNote += `\n🍿【爆米花棒球聯盟（ポップコーンリーグ）】社会人トップリーグで躍動し${popTitle}（評価+${popPt}pt）！`;
      }
    } else {
    // ① 都市対抗野球（東京ドーム）予選〜補強選手〜本戦勝ち上がり＆個人賞
    let passed1stQual = corpTier !== "CLUB";
    let qualifiedDome = false;
    let isReinforcement = false;
    let qualNote = "";

    if (corpTier === "CLUB") {
      if (yrPerf >= 0.56 && uRatio >= 0.45 && Math.random() < 0.65) {
        passed1stQual = true;
        const qPt = uRatio >= 0.70 ? 3 : 1;
        totalCorpTournamentBonus += qPt;
        qualNote = `一次予選突破(+${qPt}pt) → `;
      } else {
        qualNote = "都市対抗・一次予選敗退（補強選手対象外）";
      }
    }

    if (passed1stQual) {
      const qualProb = corpTier === "MEIMON" ? 0.72 : (corpTier === "CHUKEN" ? 0.45 : 0.18);
      if (Math.random() < qualProb + (yrPerf - 0.5) * 0.25) {
        qualifiedDome = true;
        const repNo = Math.random() < 0.5 ? "第1代表" : (Math.random() < 0.6 ? "第2代表" : "第3代表(敗者復活)");
        qualNote += `二次予選・${repNo}決定戦突破！東京ドーム本戦出場`;
      } else {
        // 二次予選敗退時の補強選手制度（レギュラー格で打率.320以上 / 防御率2.20以下 目安）
        const isExcellentQual = player.isPitcher
          ? (parseFloat(recRes.record.era) <= 2.20 && uRatio >= 0.70)
          : (parseFloat(recRes.record.avg) >= 0.320 && uRatio >= 0.70);
        if (isExcellentQual && Math.random() < 0.75) {
          qualifiedDome = true;
          isReinforcement = true;
          qualNote += "二次予選敗退も【補強選手】に選出され東京ドーム本戦出場！";
        } else {
          qualNote += "二次予選敗退（補強選出なし）";
        }
      }
    }

    if (qualifiedDome) {
      const domeTeamMod = isReinforcement ? 0.08 : (corpTier === "MEIMON" ? 0.18 : (corpTier === "CHUKEN" ? 0.05 : -0.10));
      const domeRoll = Math.random() + domeTeamMod + (yrPerf - 0.5) * 0.35;
      let domeStage = "初戦敗退";
      let rawDomePt = 2;
      if (domeRoll >= 0.98) { domeStage = "優勝（黒獅子旗）"; rawDomePt = 5; }
      else if (domeRoll >= 0.85) { domeStage = "準優勝"; rawDomePt = 4; }
      else if (domeRoll >= 0.58) { domeStage = "ベスト8"; rawDomePt = 3; }

      // 控え・ベンチ外の場合はチームが都市対抗に出てもスカウト評価の加算を抑える
      const domeStagePt = uRatio >= 0.70 ? rawDomePt : (uRatio >= 0.45 ? Math.max(1, Math.round(rawDomePt * 0.45)) : (uRatio >= 0.20 ? 1 : 0));
      totalCorpTournamentBonus += domeStagePt;
      const reinfTag = isReinforcement ? "（補強選手）" : "";
      yearTournamentNote += `\n🏟️【都市対抗野球】${qualNote} ➔ 本戦${reinfTag}【${domeStage}】（評価+${domeStagePt}pt）！`;

      // 本戦個人賞（レギュラー以上かつ高成績時のみ）
      const isActiveInDome = uRatio >= 0.70 && yrPerf >= 0.65;
      let awardWon = "";
      let awardPt = 0;
      if (domeStage === "優勝（黒獅子旗）" && yrPerf >= 0.82 && isActiveInDome) {
        awardWon = "都市対抗・橋戸賞(MVP)"; awardPt = 15;
      } else if (domeStage === "準優勝" && yrPerf >= 0.76 && isActiveInDome) {
        awardWon = "都市対抗・久慈賞(敢闘賞)"; awardPt = 12;
      } else if ((domeStage === "ベスト8" || domeStage === "準優勝" || domeStage === "優勝（黒獅子旗）") && y <= years && yrPerf >= 0.72 && isActiveInDome) {
        awardWon = "都市対抗・若獅子賞"; awardPt = 10;
      } else if (yrPerf >= 0.68 && isActiveInDome && Math.random() < 0.55) {
        awardWon = "都市対抗・小野賞/大会優秀選手"; awardPt = 6;
      }

      if (awardWon) {
        totalCorpTournamentBonus += awardPt;
        if (!recRes.record.titles.includes(awardWon)) recRes.record.titles.push(awardWon);
        if (!amateur.corpTitles.includes(awardWon)) amateur.corpTitles.push(awardWon);
        yearTournamentNote += `\n🏆【個人賞受賞】「${awardWon}」を獲得（+${awardPt}pt）！`;
      }
    } else if (qualNote) {
      yearTournamentNote += `\n⚾【都市対抗予選】${qualNote}`;
    }

    // ② 秋の社会人野球日本選手権大会（企業チーム MEIMON / CHUKEN 限定・レギュラー格のみ評価）
    if ((corpTier === "MEIMON" || corpTier === "CHUKEN") && yrPerf >= 0.74 && uRatio >= 0.70) {
      const alreadyChamp = amateur.corpTitles.includes("日本選手権優秀選手") || amateur.corpTitles.includes("日本選手権出場活躍");
      const champBonus = alreadyChamp ? (2 + Math.floor(Math.random() * 3)) : (4 + Math.floor(Math.random() * 5)); // 初回+4〜+8pt、2回目以降+2〜+4pt
      totalCorpTournamentBonus += champBonus;
      const champTitle = champBonus >= 7 ? "日本選手権優秀選手" : "日本選手権出場活躍";
      if (!recRes.record.titles.includes(champTitle)) recRes.record.titles.push(champTitle);
      if (!amateur.corpTitles.includes(champTitle)) amateur.corpTitles.push(champTitle);
      yearTournamentNote += `\n🏟️【社会人日本選手権（京セラD）】単独チーム決戦で即戦力を証明（+${champBonus}pt）！`;
    }
    }

    if (recRes.record.titles.length > 0) {
      recRes.record.note = `${recRes.record.note.split(" / ")[0]} / ${recRes.record.titles.join("・")}`;
    }
    amateur.seasonRecords.push(recRes.record);

    if (corpTier === "MEIMON") {
      if (y >= 2 && uRatio >= 0.70) totalCorpTournamentBonus += 1;
      else if (uRatio < 0.40) totalCorpTournamentBonus -= 5;
      else if (y === years && uRatio < 0.70) totalCorpTournamentBonus -= 4; // 解禁年までにレギュラー定着できず伸び悩み
    } else if (corpTier === "CHUKEN") {
      if (uRatio < 0.40) totalCorpTournamentBonus -= 4;
      else if (y === years && uRatio < 0.70) totalCorpTournamentBonus -= 3;
    } else if (corpTier === "CLUB") {
      if (recRes.record.titles.length > 0) totalCorpTournamentBonus += corpProfile.titleNeedBonus;
      else if (uRatio < 0.70) totalCorpTournamentBonus -= 2;
    }
    if (y === years && corpRegularYearsCount === 0) {
      totalCorpTournamentBonus -= (isHsEntry ? 6 : 4);
    }
    amateur.scoutPoint = Math.max(10, carryPt + accumulatedCorpRolePt + totalCorpTournamentBonus);

    const growthNote = upLogs.length > 0 ? ` <span style="color:#2f855a; font-size:11px;">[成長: ${upLogs.join(" / ")}]</span>` : "";
    const titleNote = recRes.record.titles.length > 0 ? ` 🏆[${recRes.record.titles.join("・")}]` : "";
    logAmateur(`🏢 【${corpProfile.teamLabel} / 社会人${y}年目（${yrAge}歳）】 ${recRes.summaryText}${titleNote}（スカウト評価: ${amateur.scoutPoint}pt）${growthNote}`);

    const phaseTitleEl = document.getElementById("amatPhaseTitle");
    if (phaseTitleEl) phaseTitleEl.innerText = `${corpProfile.teamLabel} 社会人${y}年目（${yrAge}歳）シーズン終了`;
    amateur.currentYearInStage = y;
    updateAmateurStatsDisplay();
    saveGameState("amateur");

    if (isTwCorp && typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "JP" && y >= 3 && !player.studyAbroadLocalLeague) {
      player.studyAbroadLocalLeague = "CPBL";
      player.hasNagataRuleOrigin = true;
      logAmateur(`✈️ 【永田条項達成！】台湾社会人野球で通算3年以上の実績を積み、CPBL「台湾ローカル枠」資格を取得しました！`);
    }

    await showAlertModal(
      `🏢 社会人${y}年目（${yrAge}歳）成績`,
      `【所属】${corpProfile.teamLabel}\n【成績】${recRes.summaryText}${recRes.record.titles.length > 0 ? `\n【表彰】🏆 ${recRes.record.titles.join(" / ")}` : ""}${yearTournamentNote}${upLogs.length > 0 ? `\n【成長】${upLogs.join(" / ")}` : ""}\n【スカウト評価】${amateur.scoutPoint}pt`,
      y < years ? `社会人${y + 1}年目へ` : "ドラフト会議へ"
    );
  }

  amateur.scoutPoint = Math.max(10, carryPt + accumulatedCorpRolePt + totalCorpTournamentBonus);
  await maybeTriggerAmateurStealEvent("CORPORATE", { tier: corpTier });

  if (resolvedStartYear <= years + 1 && amateur.scoutPoint >= 88) {
    const mlbChoicesCorp = [
      { label: "🌎 国際FAでMLB複数球団と直接交渉する（球団選択可）", value: "intl_fa" }
    ];
    if (isTwCorp) {
      mlbChoicesCorp.push({ label: "🇺🇸 海外留学してMLBドラフトへ挑む（上位は超大型契約金）", value: "draft" });
    }
    mlbChoicesCorp.push({ label: isTwCorp ? "📄 CPBL選秀會へ進む" : "📄 日本のドラフト会議へ進む", value: "npb" });
    const mlbRouteChoice = await triggerEvent({
      title: "🇺🇸 海外挑戦：MLB挑戦オファー",
      text: isTwCorp
        ? `圧巻の評価（${amateur.scoutPoint}pt）を受け、アメリカのスカウトからも熱視線が注がれています！\n「国際FA」と「海外留学（MLBドラフト）」または国内ドラフトから進路を選択してください。`
        : `圧巻の評価（${amateur.scoutPoint}pt）を受け、MLB球団から国際FAでの獲得オファーが届いています！\n国際FAでMLB複数球団と交渉するか、日本のドラフト会議へ進むか選択してください。`,
      choices: mlbChoicesCorp
    });
    if (mlbRouteChoice === "intl_fa") {
      await enterDirectMLB(label, draftAge, { intlFA: true });
      return;
    } else if (mlbRouteChoice === "draft") {
      await enterDirectMLB(label, draftAge);
      return;
    }
  }

  let curAge = resolvedStartYear > years ? (draftAge + (resolvedStartYear - 1 - years)) : draftAge;
  let corpYearNum = Math.max(years, resolvedStartYear - 1);
  const isJpInTwCorp = isTwCorp && typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "JP";
  while (true) {
    if (isJpInTwCorp && corpYearNum >= 3 && !player.studyAbroadLocalLeague) {
      player.studyAbroadLocalLeague = "CPBL";
      logAmateur(`✈️ 【永田条項達成！】台湾社会人野球で通算3年以上の実績を積み、CPBL「台湾ローカル枠」資格を取得しました！`);
    }
    const isJpPreNagata = isJpInTwCorp && player.studyAbroadLocalLeague !== "CPBL";
    if (!isTwCorp) await maybeRunPreDraftProEntryTest("社会人", curAge, amateur.scoutPoint, `CORP_${curAge}`, true);
    const corpSnub = getDraftSnubInfo(amateur.scoutPoint, label, curAge);
    if (!corpSnub.snubbed) {
      const corpDraftOpts = (isTwCorp && corpTier === "MEIMON")
        ? {
            extraDeclineChoices: [
              { label: "🛡️ 指名を拒否して【公営2大名門の終身雇用正社員（台湾社会人専念）】を選ぶ！", value: "decline_pro_forever" }
            ]
          }
        : null;
      const corpDraftRes = await enterProDraft(label, curAge, false, corpDraftOpts);
      if (corpDraftRes && corpDraftRes.drafted) {
        return;
      }
      if (corpDraftRes && !corpDraftRes.drafted && corpDraftRes.choice === "decline_pro_forever") {
        logAmateur(`🛡️ 【プロ入り拒否・終身雇用選択】${corpProfile.teamLabel}の正社員として台湾社会人野球に骨を埋める決断を下しました！`);
        curAge = await simulateCorporateDedicatedCareer(curAge, corpYearNum, corpProfile, corpTier);
        break;
      }
      if (typeof renderAmateurUI === "function" && (!corpDraftRes || !corpDraftRes.drafted)) {
        renderAmateurUI();
      }
    } else if ((!isTwCorp || isJpPreNagata) && typeof playNpbDraftSnubBroadcast === "function") {
      await playNpbDraftSnubBroadcast({ stageLabel: "社会人", scoutPt: corpSnub.pt });
    }

    if (curAge < 27) {
      const nextAge = curAge + 1;
      const nextSnubPreview = getDraftSnubInfo(amateur.scoutPoint, label, nextAge);
      const retryTwLabel = isJpPreNagata
        ? `🏙️ ${corpProfile.teamLabel}に残留し、来年（${nextAge}歳）のNPBドラフトへ挑戦する（永田ルールまであと${Math.max(1, 3 - corpYearNum)}年）`
        : `🏙️ ${corpProfile.teamLabel}に残留し、来年（${nextAge}歳）のCPBL選秀會に再挑戦する`;
      const corpChoices = [
        { label: isTwCorp ? retryTwLabel : `🏢 社会人チームに残留し、来年（${nextAge}歳）のドラフトに再挑戦する（残り${27 - curAge}回）`, value: "retry" }
      ];
      if (isTwCorp && !isJpPreNagata && (amateur.scoutPoint || 0) >= 30 && Math.random() < 0.45) {
        corpChoices.unshift({ label: "🌱 【自主培訓オファー】CPBL球団から練習生契約（2軍スタート）で入団する！", value: "tw_zipei" });
      }
      if (!isTwCorp) {
        corpChoices.push({ label: `🔥 退社して独立リーグへ移り、実戦漬けで来年（${nextAge}歳）のドラフトに挑む`, value: "indie" });
        if (typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
          rollNpbFarmExpOffers(player, { route: "AMATEUR", age: curAge, scoutPoint: amateur.scoutPoint }).forEach(fo => {
            corpChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
          });
        }
      }
      if (curAge >= 24 || (isTwCorp && corpTier === "MEIMON")) {
        corpChoices.push({ label: isTwCorp ? "🏦 終身雇用正社員として台湾社会人（爆米花連盟）に専念する" : "🏆 ドラフト挑戦に区切りをつけ、社会人野球に専念する（ミスター社会人ルート）", value: "dedicate_corp" });
      }
      if (corpYearNum >= 2 && (amateur.scoutPoint || 0) >= 35) {
        if (!isTwCorp && Math.random() < 0.08) corpChoices.push({ label: "🇰🇷 【低確率オファー】KBO（韓国プロ野球）へ挑戦する！", value: "kbo" });
        if (!isTwCorp && Math.random() < 0.12) corpChoices.push({ label: "🇹🇼 【低確率オファー】CPBL（台湾プロ野球）へ挑戦する！", value: "cpbl" });
      }
      corpChoices.push({ label: "💼 野球に区切りをつけ、社業に専念する（現役引退）", value: "retire" });
      const retryChoice = await triggerEvent({
        title: corpSnub.pt >= 50 ? `😱 社会人ドラフト・まさかの指名漏れ（${curAge}歳）` : `🚨 社会人ドラフト・指名漏れ（${curAge}歳）`,
        text: `${buildDraftSnubMessage(corpSnub, "社会人")}プロからの指名は見送られました（当時の推定指名率: 約${corpSnub.draftProb}%）。\n\n今後の進路を選択してください。`,
        choices: corpChoices
      });

      if (retryChoice === "tw_zipei") {
        const zipeiRes = await enterProDraft(label, curAge, true);
        if (zipeiRes && zipeiRes.drafted) return;
      }

      if (retryChoice === "kbo") {
        await enterDirectAsianLeague("KBO", curAge + 1, "社会人→KBO");
        return;
      }
      if (retryChoice === "cpbl") {
        await enterDirectAsianLeague("CPBL", curAge + 1, "社会人→CPBL");
        return;
      }

      if (retryChoice === "dedicate_corp") {
        curAge = await simulateCorporateDedicatedCareer(curAge, corpYearNum, corpProfile, corpTier);
      }

      if (retryChoice === "indie") {
        await simulateIndependentLeagueFromAmateur(curAge, "社会人独立L");
        return;
      }
      if (retryChoice && typeof retryChoice === "object" && retryChoice.kind === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, label, false, { teamKey: retryChoice.teamKey, salary: retryChoice.salary });
        return;
      }
      if (retryChoice === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, label, false);
        return;
      }

      if (retryChoice === "retry") {
        curAge = nextAge;
        corpYearNum++;
        // 社会人残留1年間の成長＋長期育成方針ボーナスと再アピール
        keys.forEach(k => {
          const up = Math.floor(Math.random() * 3) + 1;
          s[k] = Math.min(100, (s[k] || 0) + up);
        });
        growTwoWayBatStatsInAmateur(player, { minUp: 1, maxUp: 2, potBoostChance: 0.15 });
        const newAvg = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
        const extraRoll = Math.random() + Math.max(-0.10, (newAvg - 56) * 0.01);
        const recRes = generateAmateurOrIndieSeasonRecord({
          category: "社会人野球",
          yearLabel: `社会人${corpYearNum}年目`,
          age: curAge,
          teamLabel: corpProfile.teamLabel,
          perfRoll: extraRoll,
          gamesBase: 28,
          isIndie: false,
          reqShift: corpProfile.reqShift
        });
        const exURatio = recRes.usageRatio || 0;
        let extraPt = 0;
        let extraLog = "";
        if (exURatio >= 0.70 && extraRoll >= 0.78) {
          extraPt = 6 + Math.floor(Math.random() * 6);
          extraLog = `🏢 【社会人残留（${curAge}歳）】 都市対抗・日本選手権で主軸として躍動！スカウトの評価が再上昇！`;
          if (!amateur.corpTitles.includes("社会人ベストナイン")) amateur.corpTitles.push("社会人ベストナイン");
        } else if (exURatio >= 0.70 && extraRoll >= 0.35) {
          extraPt = 2 + Math.floor(Math.random() * 4);
          extraLog = `🏢 【社会人残留（${curAge}歳）】 1年間レギュラーとして着実に実戦を積み、再度ドラフト会議を迎えます。`;
        } else if (exURatio >= 0.45) {
          extraPt = -1 + Math.floor(Math.random() * 2);
          extraLog = `🏢 【社会人残留（${curAge}歳）】 準レギュラー止まりとなり、アピールは限定的に留まりました。`;
        } else {
          extraPt = -4;
          extraLog = `🏢 【社会人残留（${curAge}歳）】 若手の台頭もあり控えに回り、スカウト評価を落とす結果となりました…。`;
        }
        amateur.seasonRecords.push(recRes.record);
        amateur.scoutPoint = Math.max(12, amateur.scoutPoint + extraPt);
        logAmateur(`${extraLog}（シーズン成績: ${recRes.summaryText} / 再査定: ${amateur.scoutPoint}pt）`);
        if (isJpInTwCorp && corpYearNum >= 3 && !player.studyAbroadLocalLeague) {
          player.studyAbroadLocalLeague = "CPBL";
          player.hasNagataRuleOrigin = true;
          logAmateur(`✈️ 【永田条項達成！】台湾社会人野球で通算3年以上の実績を積み、CPBL「台湾ローカル枠」資格を取得しました！`);
        }
        const phaseTitleEl = document.getElementById("amatPhaseTitle");
        if (phaseTitleEl) phaseTitleEl.innerText = `社会人${corpYearNum}年目（${curAge}歳）シーズン終了`;
        amateur.currentYearInStage = corpYearNum;
        amateur.corpDraftAge = draftAge;
        renderAmateurUI();
        saveGameState("amateur");
        await showAlertModal(
          `🏢 社会人${corpYearNum}年目（${curAge}歳）シーズン成績`,
          `${extraLog}\n\n【年次】 社会人${corpYearNum}年目（${curAge}歳）\n【シーズン成績】 ${recRes.summaryText}${recRes.record.titles.length > 0 ? `\n【獲得タイトル】 🏆 ${recRes.record.titles.join(" / ")}` : ""}\n【スカウト評価】 ${amateur.scoutPoint}pt`,
          "運命のドラフト会議へ進む"
        );
        continue;
      }
    } else {
      const finalCorpChoice = await triggerEvent({
        title: `🚨 社会人ドラフト・指名漏れ（27歳・最終挑戦）`,
        text: `${buildDraftSnubMessage(corpSnub, "社会人")}27歳のラストチャンスとなった今年のドラフトでもプロからの指名はありませんでした。\n\nこのまま社業へ専念（引退）するか、プロへの夢に区切りをつけて「社会人野球専念ルート（ミスター社会人を目指す）」へ進むか選択してください。`,
        choices: [
          { label: "🏆 社会人野球に専念し、都市対抗制覇・ミスター社会人を目指す", value: "dedicate_corp" },
          { label: "💼 野球に区切りをつけ、社業に専念する（現役引退）", value: "retire" }
        ]
      });
      if (finalCorpChoice === "dedicate_corp") {
        curAge = await simulateCorporateDedicatedCareer(curAge, corpYearNum, corpProfile, corpTier);
      }
    }

    player.isRetired = true;
    player.age = curAge;
    if ((player.proYear || 0) === 0) {
      player.proYear = 0;
      player.totalSalary = 0;
      player.funds = 0;
      player.totalTitles = 0;
      player.career1 = createStatObject(player.isPitcher);
      player.career2 = createStatObject(player.isPitcher);
      player.history = [];
    }
    player.amateurRecords = [...(amateur.seasonRecords || [])];
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    processRetirement();
    saveGameState("retired");
    return;
  }
}

/**
 * 社会人専念ルート（プロ入りを諦め、ミスター社会人・都市対抗優勝を目指して現役を続ける）
 */
async function simulateCorporateDedicatedCareer(startAge, startCorpYear, corpProfile, corpTier) {
  const isTwCorpDed = (amateur.corpCountry || amateur.collegeCountry || amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP")) === "TW";
  amateur.dedicatedRoute = "CORPORATE";
  amateur.backgroundHistory = isTwCorpDed ? "台湾社会人(終身雇用)" : "社会人専念";
  if (!Array.isArray(amateur.corpTitles)) amateur.corpTitles = [];
  if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];

  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const jpNames = getStatNamesJP(player.isPitcher);
  let curAge = startAge;
  let corpYearNum = startCorpYear;
  let totalBlackLion = 0;

  await showAlertModal(
    isTwCorpDed ? "🏦 台湾社会人（終身雇用）専念ルートへ" : "🏆 社会人野球専念ルートへ",
    isTwCorpDed
      ? `プロ入りのリスクを回避し、【${corpProfile.teamLabel}】の終身雇用正社員（鉄の飯碗）として台湾社会人野球に専念します！\n爆米花連盟制覇とアジア競技大会アマチュア台湾代表を目指しましょう。`
      : `プロ入りの夢には区切りをつけ、【${corpProfile.teamLabel}】の主力・象徴として社会人野球に専念します！\n都市対抗野球（黒獅子旗）・日本選手権の頂点、そして「ミスター社会人」を目指しましょう。`,
    isTwCorpDed ? "終身雇用キャリアを歩む！" : "社会人野球に骨を埋める！"
  );

  while (true) {
    curAge++;
    corpYearNum++;

    // 年齢に応じた成長・維持・衰え
    const perfRoll = applyDedicatedAmateurAgingAndPerf(s, keys, curAge, false);
    const recRes = generateAmateurOrIndieSeasonRecord({
      category: "社会人野球",
      yearLabel: `社会人${corpYearNum}年目(専念)`,
      age: curAge,
      teamLabel: corpProfile.teamLabel,
      perfRoll,
      gamesBase: 28,
      isIndie: false,
      reqShift: corpProfile.reqShift
    });

    const uRatio = recRes.usageRatio || 0;
    const extraEvents = [];

    if (isTwCorpDed) {
      const popRoll = Math.random() + (corpTier === "MEIMON" ? 0.18 : 0.04) + (perfRoll - 0.5) * 0.35;
      if (popRoll >= 0.85) {
        totalBlackLion++;
        if (!recRes.record.titles.includes("爆米花聯盟優勝")) recRes.record.titles.push("爆米花聯盟優勝");
        if (!amateur.corpTitles.includes("爆米花聯盟優勝")) amateur.corpTitles.push("爆米花聯盟優勝");
        extraEvents.push("🍿 爆米花棒球聯盟 制覇！");
      } else if (popRoll >= 0.65) {
        extraEvents.push("🌸 春季聯賽ベスト4");
      }
      if (curAge % 4 === 2 && perfRoll >= 0.72 && uRatio >= 0.70) {
        recRes.record.titles.push("アジア競技大会台湾代表");
        if (!amateur.corpTitles.includes("アジア競技大会台湾代表")) amateur.corpTitles.push("アジア競技大会台湾代表");
        extraEvents.push("🇹🇼 アジア競技大会アマチュア台湾代表に選出！");
      }
    } else {
    // 都市対抗・日本選手権の結果
    const domeChance = corpTier === "MEIMON" ? 0.72 : (corpTier === "CHUKEN" ? 0.45 : 0.20);
    if (Math.random() < domeChance + (uRatio >= 0.70 ? 0.12 : 0)) {
      const domeRoll = Math.random() + (corpTier === "MEIMON" ? 0.18 : 0.04) + (perfRoll - 0.5) * 0.35;
      let domeStage = "東京ドーム本戦出場";
      if (domeRoll >= 0.96) {
        domeStage = "都市対抗優勝（黒獅子旗）";
        totalBlackLion++;
        if (!recRes.record.titles.includes("黒獅子旗優勝")) recRes.record.titles.push("黒獅子旗優勝");
        if (!amateur.corpTitles.includes("都市対抗優勝")) amateur.corpTitles.push("都市対抗優勝");
        if (uRatio >= 0.70 && perfRoll >= 0.78) {
          recRes.record.titles.push("都市対抗・橋戸賞(MVP)");
          if (!amateur.corpTitles.includes("都市対抗・橋戸賞(MVP)")) amateur.corpTitles.push("都市対抗・橋戸賞(MVP)");
        }
      } else if (domeRoll >= 0.82) {
        domeStage = "都市対抗準優勝";
      } else if (domeRoll >= 0.55) {
        domeStage = "都市対抗ベスト8";
      }
      extraEvents.push(`🏟️ ${domeStage}`);
    }

    if (corpYearNum === 10) {
      recRes.record.titles.push("都市対抗10年連続出場表彰");
      if (!amateur.corpTitles.includes("都市対抗10年表彰")) amateur.corpTitles.push("都市対抗10年表彰");
      extraEvents.push("🎖️ 都市対抗10年連続出場表彰を受章！");
    }
    if ((corpTier === "MEIMON" || corpTier === "CHUKEN") && perfRoll >= 0.80 && uRatio >= 0.70) {
      recRes.record.titles.push("日本選手権優勝");
      if (!amateur.corpTitles.includes("日本選手権優勝")) amateur.corpTitles.push("日本選手権優勝");
      extraEvents.push("🏆 社会人日本選手権 制覇！");
    }
    }

    if (recRes.record.titles.length > 0) {
      recRes.record.note = `${recRes.record.note.split(" / ")[0]} / ${recRes.record.titles.join("・")}`;
    }
    amateur.seasonRecords.push(recRes.record);

    const evText = extraEvents.length > 0 ? `\n【大会実績】 ${extraEvents.join(" / ")}` : "";
    const titleText = recRes.record.titles.length > 0 ? `\n【獲得表彰】 🏆 ${recRes.record.titles.join(" / ")}` : "";
    logAmateur(`🏆 【社会人専念 / ${corpProfile.teamLabel} ${corpYearNum}年目（${curAge}歳）】 ${recRes.summaryText}${extraEvents.length > 0 ? " [" + extraEvents.join("・") + "]" : ""}`);

    const phaseTitleEl = document.getElementById("amatPhaseTitle");
    if (phaseTitleEl) phaseTitleEl.innerText = `社会人専念 ${corpYearNum}年目（${curAge}歳）終了`;
    renderAmateurUI();
    saveGameState("amateur");

    // 33歳以降で衰え・控え落ち時、または37歳以降は企業チームから功労者・引退勧告
    const corpAvgDed = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const isHardCorpDedLimit = curAge >= 40;
    const shouldRecCorpDed = isHardCorpDedLimit
      || (curAge >= 33 && (uRatio < 0.55 || corpAvgDed <= 38) && Math.random() < (curAge >= 36 ? 0.72 : 0.45))
      || (curAge >= 37 && Math.random() < 0.55);
    if (shouldRecCorpDed) {
      const corpRecBody = `【成績】${recRes.summaryText}${evText}\n\n長年にわたり【${corpProfile.teamLabel}】の顔としてチームを支えてきましたが、${curAge}歳を迎え、会社・野球部首脳陣から世代交代と功労を称える引退勧告（社業専念・コーチ/監督ポスト打診）を受けました。`;
      if (isHardCorpDedLimit) {
        await showAlertModal(`🎖️ 社会人チームからの功労者・引退勧告（${curAge}歳）`, corpRecBody, "引退セレモニーへ");
        logAmateur(`💐 【功労者・引退勧告受諾（${curAge}歳）】 ${corpProfile.teamLabel}から引退勧告を受け、社業・指導者への転身を決断。`);
        break;
      }
      const corpRecChoice = await triggerEvent({
        title: `🎖️ 社会人チームからの功労者・引退勧告（${curAge}歳）`,
        text: corpRecBody,
        choices: [
          { label: "💐 引退勧告を受け入れ、ミスター社会人としてユニフォームを脱ぐ", value: "accept" },
          { label: `🔥 「まだ現役で戦える！」と引退勧告を固辞し、来季（${curAge + 1}歳）も現役続行する`, value: "refuse" }
        ]
      });
      if (corpRecChoice !== "refuse") {
        logAmateur(`💐 【功労者・引退勧告受諾（${curAge}歳）】 ${corpProfile.teamLabel}からの引退勧告を受け入れ、社業・指導者へ転身。`);
        break;
      }
      logAmateur(`🔥 【引退勧告を固辞（${curAge}歳）】 ${corpProfile.teamLabel}からの引退勧告を断り、現役続行を選択！`);
    }

    const nextChoice = await triggerEvent({
      title: `🏢 社会人専念 ${corpYearNum}年目（${curAge}歳）終了`,
      text: `【所属】${corpProfile.teamLabel}（通算黒獅子旗: ${totalBlackLion}回）\n【成績】${recRes.summaryText}${evText}${titleText}\n\n来季も現役を続けますか？`,
      choices: [
        { label: `🔥 来季（${curAge + 1}歳）も社会人野球で現役を続ける`, value: "continue" },
        { label: "💐 今季限りでユニフォームを脱ぎ、社業・指導者へ転身する（引退）", value: "retire" }
      ]
    });
    if (nextChoice === "retire") break;
  }

  return curAge;
}

/**
 * 社会人専念・独立リーグ専念ルート用の年齢に応じた成長・衰えと成績補正（perfRoll）を算出する
 */
function applyDedicatedAmateurAgingAndPerf(s, keys, curAge, isIndie = false) {
  keys.forEach(k => {
    if (curAge <= 28) {
      const upProb = isIndie ? 0.40 : 0.44;
      if (Math.random() < upProb) s[k] = Math.min(76, (s[k] || 0) + 1);
    } else if (curAge >= 31) {
      let dropProb = 0.45;
      let dropAmt = 1;
      if (curAge >= 37) {
        dropProb = 0.90;
        dropAmt = Math.random() < 0.55 ? 3 : 2;
      } else if (curAge >= 34) {
        dropProb = 0.75;
        dropAmt = Math.random() < 0.45 ? 2 : 1;
      } else if (curAge >= 32) {
        dropProb = 0.58;
      }
      if (Math.random() < dropProb) s[k] = Math.max(20, (s[k] || 0) - dropAmt);
    }
  });
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const baseThreshold = isIndie ? 50 : 54;
  const ageDeclineAdj = curAge >= 31 ? -((curAge - 30) * 0.032) : 0;
  return Math.max(0.05, Math.random() + Math.max(-0.20, Math.min(0.18, (avgStat - baseThreshold) * 0.011)) + ageDeclineAdj);
}

/**
 * アマチュア指名漏れ時の駆け込み寺「独立リーグ」進行（1年単位・年間約68試合制・最大27歳まで毎年ドラフト挑戦可）
 */
async function simulateIndependentLeagueFromAmateur(startAge, label = "独立リーグ", startYear = 1) {
  const resolvedStartYear = Math.max(1, Number(startYear) || 1);
  if (resolvedStartYear === 1 && typeof amateur === "object" && amateur && amateur.draftQuestionnaires) {
    delete amateur.draftQuestionnaires;
  }
  amateur.backgroundHistory = label;
  amateur.stage = "INDIE";
  const indieCountry = amateur.collegeCountry || amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
  const isKrIndie = indieCountry === "KR";
  const indieLeagueLabel = isKrIndie ? "京畿道独立リーグ" : "独立リーグ";
  let indieTeam = (resolvedStartYear > 1 && amateur.indieTeamName)
    ? amateur.indieTeamName
    : pickIndieTeamName(isKrIndie ? "KR" : "JP");
  let indieProf = isKrIndie
    ? { name: indieTeam, league: "京畿道独立L", tier: "MID", style: "DEVELOP", label: "独立リーグ育成型", scoutMult: 1.0, growthBonus: 1.0, overseasBonus: 1.0, champProb: 0.25, desc: "KBO再起を目指す独立球団" }
    : getIndieTeamProfile(indieTeam);
  if (!Array.isArray(amateur.indTitles)) amateur.indTitles = [];
  if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];

  const isFromHs = startAge <= 18 || label.includes("高卒");
  const carryRate = isFromHs ? 0.80 : 0.70;
  if (resolvedStartYear === 1) {
    const beforeCarryPt = amateur.scoutPoint || 20;
    amateur.scoutPoint = Math.max(12, Math.floor(beforeCarryPt * carryRate));
    amateur.declinedIkuseiPenalty = 0;
  }

  const startOvrInd = getPlayerOvr(player);
  let isIndieTrainee = !isKrIndie && startOvrInd < 42 && Math.random() < 0.38;
  let indieMonthlyPayMan = isIndieTrainee ? 0 : (10 + Math.floor(Math.random() * 11)); // 月給10〜20万円相当

  let indieEnvTier = (resolvedStartYear > 1 && amateur.indieTier) ? amateur.indieTier : "DEVELOP";
  let indieReqShift = indieEnvTier === "CONTENDER" ? 1 : -3;
  let indieEnvLabel = indieProf.league || "独立L";

  if (resolvedStartYear === 1) {
    if (!isKrIndie && typeof indieTeamsData !== "undefined") {
      const all30 = Object.values(indieTeamsData);
      const pickByLeagueLevel = (lvl, tierPref = null) => {
        const list = all30.filter(x => (x.leagueLevel || "MID") === lvl && (!tierPref || x.tier === tierPref));
        if (list.length > 0) return list[Math.floor(Math.random() * list.length)];
        const fallback = all30.filter(x => (x.leagueLevel || "MID") === lvl);
        return fallback[Math.floor(Math.random() * fallback.length)] || all30[0];
      };
      const candTop = pickByLeagueLevel("HIGH", "TOP");
      const candMid = Math.random() < 0.5 ? pickByLeagueLevel("HIGH", "MID") : pickByLeagueLevel("MID");
      const candDev = pickByLeagueLevel("LOW");
      const fmtLvl = (x) => (x.leagueLevel === "HIGH" ? "上位L" : (x.leagueLevel === "LOW" ? "下位・育成L" : "中堅L"));
      const pickedTeamObj = await triggerEvent({
        title: "🔥 日本独立リーグ：入団球団の選択（全6リーグ・30球団）",
        text: `【契約形態】 ${isIndieTrainee ? "⚠️ 練習生契約（無給・公式戦出場制限あり ➔ 昇格を目指す）" : `✅ 選手契約（月給${indieMonthlyPayMan}万円相当）`}\n引継評価: ${amateur.scoutPoint}pt（${Math.round(carryRate * 100)}%）\n※四国IL・BC（上位L）は競争が激しい分スカウト注目度が極めて高く、九州アジア・関西独立・北海道FL（下位・育成L）は出場機会が多く成績を出しやすい環境です。\n\nオファーの届いた3球団から入団先を選択してください。`,
        choices: [
          { label: `🏆 ${candTop.name}（${candTop.league}・${fmtLvl(candTop)}｜注目度${candTop.scoutMult.toFixed(2)}倍 / 競争激）`, value: candTop },
          { label: `⚾ ${candMid.name}（${candMid.league}・${fmtLvl(candMid)}｜注目度${candMid.scoutMult.toFixed(2)}倍）`, value: candMid },
          { label: `🌱 ${candDev.name}（${candDev.league}・${fmtLvl(candDev)}｜注目度${candDev.scoutMult.toFixed(2)}倍 / 出場・成績◎）`, value: candDev }
        ]
      });
      if (pickedTeamObj && pickedTeamObj.name) {
        indieTeam = pickedTeamObj.name;
        indieProf = getIndieTeamProfile(indieTeam);
        indieEnvTier = indieProf.tier === "TOP" ? "CONTENDER" : "DEVELOP";
        indieReqShift = typeof indieProf.reqShift === "number" ? indieProf.reqShift : (indieProf.tier === "TOP" ? 1 : (indieProf.tier === "MID" ? -1 : -3));
        indieEnvLabel = `${indieProf.league || "独立L"}・${indieProf.leagueLevelLabel || "中堅L"}`;
      }
    } else {
      indieEnvTier = await triggerEvent({
        title: `🔥 独立リーグ入団（${indieTeam}）`,
        text: `【球団特色】 ${indieProf.label}（${indieProf.desc}）\n引継評価: ${amateur.scoutPoint}pt（${Math.round(carryRate * 100)}%）\n\n入団する球団の方針を選択してください。`,
        choices: [
          { label: "🏆 優勝争い主力路線（評価倍率 1.10倍）", value: "CONTENDER" },
          { label: "🌱 育成・出場重視路線（評価倍率 0.90倍・出場多）", value: "DEVELOP" }
        ]
      });
      indieReqShift = indieEnvTier === "CONTENDER" ? 1 : -3;
    }
    amateur.indieTeamName = indieTeam;
    amateur.indieTier = indieEnvTier;
    amateur.indieLabel = label;
    amateur.indieStartAge = startAge;
    amateur.currentYearInStage = 0;
  } else if (!isKrIndie && typeof getIndieTeamProfile === "function") {
    indieProf = getIndieTeamProfile(indieTeam);
    indieReqShift = typeof indieProf.reqShift === "number" ? indieProf.reqShift : (indieEnvTier === "CONTENDER" ? 1 : -3);
    indieEnvLabel = `${indieProf.league || "独立L"}・${indieProf.leagueLevelLabel || "中堅L"}`;
  }
  const indieMult = indieProf.scoutMult || (indieEnvTier === "CONTENDER" ? 1.10 : 0.90);
  amateur.indieTier = indieEnvTier;

  // 日本独立リーグ（JP_INDIE）はプロ画面上で1ヶ月ずつ／シーズン終了まで一括進行可能にする
  if (!isKrIndie) {
    const pickedKeyInd = indieProf.key || (typeof findIndieTeamProfile === "function" ? findIndieTeamProfile(indieTeam)?.key : null) || "TOKUSHIMA";
    const annualIndSal = isIndieTrainee ? 0 : indieMonthlyPayMan * 12;
    if (typeof amateurScreen !== "undefined") {}
    const amScr = document.getElementById("amateurScreen");
    if (amScr) amScr.style.display = "none";
    const proScr = document.getElementById("gameScreen");
    if (proScr) proScr.style.display = "block";
    currentPhase = "pro";
    setupProScreenAndBaseState({
      startAge: startAge + 1,
      teamKey: pickedKeyInd,
      salary: annualIndSal,
      signBonus: 0,
      trust: 52,
      fanSupport: 40,
      leagueMode: "JP_INDIE",
      contractYears: 0,
      draftRank: null
    });
    player.leagueMode = "JP_INDIE";
    player.proYear = 0;
    player.indieOriginType = "AMATEUR";
    player.isIndieTrainee = Boolean(isIndieTrainee);
    player.indieYearsInRow = 1;
    player._indieMidCheckedThisYear = false;
    const initGameLog = document.getElementById("gameLog");
    if (initGameLog) {
      initGameLog.innerHTML = `<div style="background:#fff7ed; border-left:4px solid #c2410c; padding:10px; border-radius:6px; margin:6px 0;"><b>🔥 【日本独立リーグ入団】 ${indieTeam}（${indieEnvLabel}）</b><br>契約形態: ${isIndieTrainee ? "練習生契約（無給・昇格を目指す）" : `選手契約（月給${indieMonthlyPayMan}万円相当）`}<br>「1ヶ月進める」または「シーズン残り全試合を一括進行」で独立Lシーズンを進め、秋のNPBドラフト指名を目指しましょう！</div>`;
    }
    updateUI();
    saveGameState("pro");
    return;
  }

  const phaseTitleInitEl = document.getElementById("amatPhaseTitle");
  if (phaseTitleInitEl) phaseTitleInitEl.innerText = `独立リーグ（${indieTeam}）挑戦`;
  const amatActionsEl = document.getElementById("amatActionArea");
  if (amatActionsEl) amatActionsEl.innerHTML = "";
  renderAmateurUI();

  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const mainKeys = player.isPitcher ? ["velocity", "breaking", "control"] : ["power", "contact", "speed"];
  const jpNames = getStatNamesJP(player.isPitcher);
  let curAge = startAge + (resolvedStartYear - 1);
  let indYear = resolvedStartYear - 1;
  let specialistBonusGranted = false;

  while (true) {
    indYear++;
    curAge++;
    const phaseTitleEl = document.getElementById("amatPhaseTitle");
    if (phaseTitleEl) phaseTitleEl.innerText = `独立リーグ ${indYear}年目（${curAge}歳）`;

    // 2年目以降：評価引き継ぎ100%（前年育成辞退時は-3pt、24歳以上は毎年-6pt/年の累積減点）
    let ageOrDeclineNote = "";
    if (indYear >= 2) {
      let penaltyPt = 0;
      const penParts = [];
      if ((amateur.declinedIkuseiPenalty || 0) > 0) {
        penaltyPt += amateur.declinedIkuseiPenalty;
        penParts.push(`前年育成辞退-${amateur.declinedIkuseiPenalty}pt`);
        amateur.declinedIkuseiPenalty = 0;
      }
      if (curAge >= 24) {
        penaltyPt += 6;
        penParts.push(`年齢減点(${curAge}歳)-6pt`);
      }
      if (penaltyPt > 0) {
        amateur.scoutPoint = Math.max(10, amateur.scoutPoint - penaltyPt);
        ageOrDeclineNote = `（2年目以降100%引継 / ${penParts.join("・")}）`;
      }
    }

    // 独立リーグは実戦数が多く成長＋球団特色（growthBonus）連動
    const upLogs = [];
    const gBonusProb = Math.max(0, ((indieProf.growthBonus || 1.0) - 1.0) * 3.2);
    keys.forEach(k => {
      const isMain = mainKeys.includes(k);
      const bonusG = (isMain && Math.random() < gBonusProb) ? 1 : 0;
      const up = (isMain ? (Math.floor(Math.random() * 3) + 1) : (Math.floor(Math.random() * 2) + 1)) + bonusG;
      s[k] = Math.min(100, (s[k] || 0) + up);
      upLogs.push(`${jpNames[k]}+${up}`);
    });
    const twIndieUps = growTwoWayBatStatsInAmateur(player, { minUp: 1, maxUp: 3, potBoostChance: 0.15 });
    if (twIndieUps.length > 0) upLogs.push(`⚡打撃(${twIndieUps.slice(0, 3).join("・")})`);

    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const maxStat = Math.max(...keys.map(k => s[k] || 0));
    const perfRoll = Math.random() + Math.max(-0.15, (avgStat - 50) * 0.012);
    let traineePromoNote = "";
    if (isIndieTrainee) {
      if (avgStat >= 42 || perfRoll >= 0.58) {
        isIndieTrainee = false;
        indieMonthlyPayMan = 10 + Math.floor(Math.random() * 11);
        traineePromoNote = `📣 【練習生→選手契約昇格！】 シーズン中の猛アピールが認められ、無給の練習生から正式な選手契約（月給${indieMonthlyPayMan}万円）を勝ち取りました！`;
        await showAlertModal("📣 独立L：練習生から選手契約へ昇格！", traineePromoNote, "公式戦で暴れる！");
      } else {
        traineePromoNote = "⏳ 【練習生契約継続】 今季は出場制限のある練習生として鍛錬を積みました。";
      }
    }
    const seasonRes = generateAmateurOrIndieSeasonRecord({
      category: "独立リーグ",
      yearLabel: `独立L ${indYear}年目`,
      age: curAge,
      teamLabel: indieTeam,
      perfRoll,
      gamesBase: isIndieTrainee ? 36 : 68,
      isIndie: true,
      reqShift: indieReqShift
    });

    // シーズン基本評価＋独立Lタイトル獲得ボーナス
    let baseSeasonPt = 0;
    if (perfRoll >= 0.80) baseSeasonPt = 3 + Math.floor(Math.random() * 3);
    else if (perfRoll >= 0.42) baseSeasonPt = 1 + Math.floor(Math.random() * 3);
    else baseSeasonPt = -1 + Math.floor(Math.random() * 2);

    const titleBonusPt = Math.round((seasonRes.indieTitleBonusPt || 0) * 0.5);
    let specialEventsPt = 0;
    const specialEventNotes = [];
    if (traineePromoNote) specialEventNotes.push(traineePromoNote);

    // 7月プロ2軍交流戦活躍（+5pt ＆ npbFarmProven = true で35〜42pt帯の育成回り補正解除）
    const farmMatchName = isKrIndie ? "KBOフューチャーズ(2軍)交流戦" : "NPB2軍交流戦";
    const farmMatchOrg = isKrIndie ? "KBO" : "NPB";
    const indieLgLvl = indieProf.leagueLevel || "MID";
    const farmMatchThresh = indieLgLvl === "HIGH" ? 0.68 : (indieLgLvl === "LOW" ? 0.78 : 0.73);
    if (!amateur.npbFarmProven) {
      if (perfRoll >= farmMatchThresh || maxStat >= 75) {
        amateur.npbFarmProven = true;
        specialEventsPt += 5;
        if (!seasonRes.record.titles.includes(`${farmMatchName}活躍`)) seasonRes.record.titles.push(`${farmMatchName}活躍`);
        if (!amateur.indTitles.includes(`${farmMatchName}活躍`)) amateur.indTitles.push(`${farmMatchName}活躍`);
        specialEventNotes.push(`🔥【7月・${farmMatchName}で大活躍】${farmMatchOrg}ファーム相手に実力を証明！（評価+5pt ／ 本指名枠ロック解除！）`);
      } else {
        specialEventsPt += 1;
        const kPick = mainKeys[Math.floor(Math.random() * mainKeys.length)];
        s[kPick] = Math.min(100, (s[kPick] || 0) + 1);
        upLogs.push(`[交流戦経験]${jpNames[kPick]}+1`);
        specialEventNotes.push(`⚾【7月・${farmMatchName}】プロの壁を経験し後半戦の成長に繋げた（評価+1pt / ${jpNames[kPick]}+1）`);
      }
    }
    // 10月選抜・日韓交流戦
    const autumnShowcaseName = isKrIndie ? "日韓独立リーグ交流戦" : "フェニックスL選抜";
    const estPtBeforePhoenix = amateur.scoutPoint + Math.round((baseSeasonPt + titleBonusPt) * indieMult) + specialEventsPt;
    const canJoinPhoenix = seasonRes.titles.length >= 1 || Boolean(amateur.npbFarmProven) || estPtBeforePhoenix >= 36;
    if (!amateur.phoenixProven && canJoinPhoenix && (perfRoll >= 0.65 || seasonRes.titles.length >= 1)) {
      amateur.phoenixProven = true;
      specialEventsPt += 4;
      if (!seasonRes.record.titles.includes(`${autumnShowcaseName}活躍`)) seasonRes.record.titles.push(`${autumnShowcaseName}活躍`);
      if (!amateur.indTitles.includes(`${autumnShowcaseName}活躍`)) amateur.indTitles.push(`${autumnShowcaseName}活躍`);
      specialEventNotes.push(`🌴【10月・${autumnShowcaseName}で活躍】ドラフト直前に強烈な印象を残した！（評価+4pt）`);
    }
    // 一芸S到達（maxStat >= 78 で +3〜+4pt）
    if (!specialistBonusGranted && maxStat >= 78) {
      specialistBonusGranted = true;
      const specPt = 3 + Math.floor(Math.random() * 2);
      specialEventsPt += specPt;
      if (!amateur.indTitles.includes("独立L一芸S評価")) amateur.indTitles.push("独立L一芸S評価");
      specialEventNotes.push(`💎【一芸Sランク到達（最大能力${maxStat}）】${isKrIndie ? "KBO" : "NPB"}スカウトの目に留まる突出した武器が評価された！（評価+${specPt}pt）`);
    }
    // 所属球団リーグ優勝時のグランドチャンピオンシップ（GCS：独立リーグ日本一決定戦）
    if (!isKrIndie && !isIndieTrainee) {
      const leagueChampProb = Math.min(0.75, (indieProf.champProb || 0.25) + (perfRoll >= 0.70 ? 0.14 : 0) + (indieEnvTier === "CONTENDER" ? 0.08 : 0));
      if (Math.random() < leagueChampProb) {
        const wonGcs = Math.random() < (0.40 + (perfRoll >= 0.78 ? 0.15 : 0));
        if (wonGcs) {
          specialEventsPt += 3;
          if (!seasonRes.record.titles.includes("独立L日本一(GCS制覇)")) seasonRes.record.titles.push("独立L日本一(GCS制覇)");
          if (!amateur.indTitles.includes("独立L日本一(GCS制覇)")) amateur.indTitles.push("独立L日本一(GCS制覇)");
          specialEventNotes.push(`🏆【GCS優勝（独立リーグ日本一）】 ${indieTeam}のリーグ優勝からGCS制覇に貢献！（評価+3pt）`);
        } else {
          if (!seasonRes.record.titles.includes("GCS出場")) seasonRes.record.titles.push("GCS出場");
          specialEventNotes.push(`🥈【GCS出場】 ${indieTeam}のリーグ優勝に貢献し、グランドチャンピオンシップの舞台を踏んだ。`);
        }
      }
    }

    if (seasonRes.record.titles.length > 0) {
      seasonRes.record.note = `${seasonRes.record.note.split(" / ")[0]} / ${seasonRes.record.titles.join("・")}`;
    }
    amateur.seasonRecords.push(seasonRes.record);
    seasonRes.titles.forEach(t => {
      if (!amateur.indTitles.includes(t)) amateur.indTitles.push(t);
    });

    const totalAddPt = Math.round((baseSeasonPt + titleBonusPt) * indieMult) + specialEventsPt;
    let seasonComment = "";
    if (seasonRes.titles.length >= 2 || perfRoll >= 0.85) {
      const scoutOrgLbl = indieEnvLabel && indieEnvLabel.includes("韓国") ? "KBO" : (indieEnvLabel && indieEnvLabel.includes("米") ? "MLB" : "NPB");
      seasonComment = `🔥 【${indieTeam}(${indieEnvLabel})・${indYear}年目（${curAge}歳）】 独立リーグで大爆発！${seasonRes.titles.length > 0 ? `（${seasonRes.titles.join("・")}）` : ""}${scoutOrgLbl}スカウトが連日視察に訪れました！${ageOrDeclineNote}`;
    } else if (seasonRes.titles.length === 1 || perfRoll >= 0.42) {
      seasonComment = `⚾ 【${indieTeam}(${indieEnvLabel})・${indYear}年目（${curAge}歳）】 主力として68試合シーズンを完走し、確かな実戦力をアピール！${ageOrDeclineNote}`;
    } else {
      seasonComment = `💦 【${indieTeam}(${indieEnvLabel})・${indYear}年目（${curAge}歳）】 ハードな連戦とバス移動に苦しみ、もう一歩のアピールに…。${ageOrDeclineNote}`;
    }

    amateur.scoutPoint = Math.max(12, amateur.scoutPoint + totalAddPt);
    const titleStr = seasonRes.record.titles.length > 0 ? `\n【獲得タイトル・実績】 🏆 ${seasonRes.record.titles.join(" / ")}${titleBonusPt > 0 ? `（タイトル評価+${titleBonusPt}pt）` : ""}` : "";
    const specialStr = specialEventNotes.length > 0 ? `\n${specialEventNotes.join("\n")}` : "";
    const growthStr = upLogs.length > 0 ? `\n【能力成長】 ${upLogs.join(" / ")}` : "";
    logAmateur(`${seasonComment}（成績: ${seasonRes.summaryText} / 評価変動: ${totalAddPt >= 0 ? "+" + totalAddPt : totalAddPt}pt ➔ スカウト評価: ${amateur.scoutPoint}pt）`);
    amateur.currentYearInStage = indYear;
    renderAmateurUI();
    saveGameState("amateur");

    await showAlertModal(
      `📊 独立L ${indYear}年目（${curAge}歳）終了`,
      `【所属】${indieTeam}（${indieEnvLabel}）\n【成績】${seasonRes.summaryText}${titleStr}${specialStr}${growthStr}\n【スカウト評価】${amateur.scoutPoint}pt`,
      "ドラフト会議へ"
    );

    const proEntryAge = curAge + 1;
    const isLowIndieLg = (indieProf.leagueLevel || "MID") === "LOW";
    const effIndieScoutPt = isLowIndieLg ? Math.max(12, amateur.scoutPoint - 3) : amateur.scoutPoint;
    const _preTestIndBonus = (!isKrIndie) ? await maybeRunPreDraftProEntryTest(indieLeagueLabel, curAge, effIndieScoutPt, `INDIE_${indYear}`, true) : 0;
    const indSnub = getDraftSnubInfo(effIndieScoutPt + _preTestIndBonus, label, curAge);
    if (!indSnub.snubbed) {
      // 現実の独立Lドラフト比率に合わせ、大半は育成指名・支配下本指名は上位L＋2軍交流戦証明組などの一握りに限定
      const draftEval = calculateDraftEvalPt(label, curAge);
      const isProvenAgainstNpb = Boolean(amateur.npbFarmProven || amateur.phoenixProven);
      let willBeIkusei = false;
      if (draftEval.evalPt < 39) {
        willBeIkusei = true;
      } else if (draftEval.evalPt <= 48) {
        if (isLowIndieLg || !isProvenAgainstNpb) {
          willBeIkusei = Math.random() < 0.90;
        } else if (draftEval.evalPt < 43) {
          willBeIkusei = Math.random() < 0.55;
        }
      }

      const asianIndieDecline = [];
      const canOfferIndieOverseasDecline = !isLowIndieLg && (seasonRes.titles.length > 0 || perfRoll >= 0.78);
      if (canOfferIndieOverseasDecline) {
        if (!isKrIndie && Math.random() < 0.08) {
          asianIndieDecline.push({ label: "🇰🇷 【海外オファー】指名を辞退してKBO（韓国プロ野球）へ挑戦する！", value: "kbo" });
        }
        if (Math.random() < 0.12) {
          asianIndieDecline.push({ label: "🇹🇼 【海外オファー】指名を辞退してCPBL（台湾プロ野球）へ挑戦する！", value: "cpbl" });
        }
      }
      const indDraftOpts = {
        ikuseiDeclineChoices: (willBeIkusei && proEntryAge < 27)
          ? [{ label: `🔥 育成指名を辞退し、${indieTeam}で来年（${proEntryAge + 1}歳）の本指名を目指す（評価-3pt）`, value: "decline_ikusei" }]
          : [],
        extraDeclineChoices: asianIndieDecline
      };
      // enterProDraft内で startAge + 1 されるため、ドラフト受験時点の年齢 curAge を渡す
      const indDraftRes = await enterProDraft(label, curAge, willBeIkusei, indDraftOpts);
      if (indDraftRes && !indDraftRes.drafted) {
        if (indDraftRes.choice === "kbo") {
          await enterDirectAsianLeague("KBO", proEntryAge, "独立L→KBO");
          return;
        }
        if (indDraftRes.choice === "cpbl") {
          await enterDirectAsianLeague("CPBL", proEntryAge, "独立L→CPBL");
          return;
        }
        if (indDraftRes.choice === "decline_ikusei") {
          amateur.declinedIkuseiPenalty = 3;
          logAmateur(`🔥 【育成ドラフト指名を辞退】育成指名を固辞し、来季の本指名を目指して${indieLeagueLabel}残留を決断しました（次年度評価-3pt）。`);
          continue;
        }
      }
      return;
    } else if (!isKrIndie && typeof playNpbDraftSnubBroadcast === "function") {
      await playNpbDraftSnubBroadcast({
        stageLabel: indieLeagueLabel || "独立リーグ",
        scoutPt: effIndieScoutPt,
        isLowIndie: isLowIndieLg
      });
    }

    const indTargetDraftName = isKrIndie ? "KBOドラフト" : "NPBドラフト";
    if (curAge < 26) {
      const nextAge = curAge + 1;
      const nextPtEst = Math.max(10, amateur.scoutPoint - (nextAge >= 24 ? 6 : 0));
      const nextPreview = getDraftSnubInfo(nextPtEst, label, nextAge);
      const retryChoices = [
        { label: `🔥 ${indieTeam}に残留し、来年（${nextAge}歳）の${indTargetDraftName}に再挑戦する`, value: "retry" }
      ];
      if (!isKrIndie && curAge <= 23) {
        retryChoices.push({ label: "⚒️ クラブ・新興社会人へ移籍する（2年後に解禁）", value: "club" });
      }
      if (!isKrIndie && typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
        rollNpbFarmExpOffers(player, { route: "AMATEUR", age: curAge, scoutPoint: amateur.scoutPoint }).forEach(fo => {
          retryChoices.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
        });
      }
      if (curAge >= 23) {
        retryChoices.push({ label: `🌟 プロ入りに区切りをつけ、${indieLeagueLabel}専念ルートへ進む`, value: "dedicate_indie" });
      }
      const hasIndTitleOrHighPerf = seasonRes.titles.length >= 1 || perfRoll >= 0.72;
      if (hasIndTitleOrHighPerf || (amateur.scoutPoint || 0) >= 30 || curAge >= 25) {
        const ovMultInd = indieProf.overseasBonus || 1.0;
        const kboDirectProb = (hasIndTitleOrHighPerf ? 0.35 : 0.10) * ovMultInd;
        const cpblDirectProb = (hasIndTitleOrHighPerf ? 0.42 : 0.16) * ovMultInd;
        const indReasonNote = seasonRes.titles.length >= 1 ? "独立Lでのタイトル実績を評価" : "独立Lでの好成績と潜在能力を評価";
        if (!isKrIndie && avgStat >= 50 && Math.random() < kboDirectProb) {
          retryChoices.push({ label: `🇰🇷 【オファー有】KBO・アジアクォーター枠へ挑戦！\n💬「${indReasonNote}」`, value: "kbo" });
        }
        if (avgStat >= 48 && Math.random() < cpblDirectProb) {
          retryChoices.push({ label: `🇹🇼 【オファー有】CPBL・台湾プロ野球（外国人枠）へ挑戦！\n💬「${indReasonNote}」`, value: "cpbl" });
        }
      }
      retryChoices.push({ label: `💼 現役引退（${indieLeagueLabel}退団エンド）`, value: "retire" });

      const retryChoice = await triggerEvent({
        title: `🚨 ${indTargetDraftName}指名漏れ（${indieLeagueLabel}${indYear}年目・${curAge}歳）`,
        text: `${buildDraftSnubMessage(indSnub, indieLeagueLabel)}今年のドラフト会議でも指名は見送られました（当時の推定指名率: 約${indSnub.draftProb}%）。\n\n${curAge <= 23 ? "23歳までは年齢減点が軽微で再挑戦も選べます" : "24歳以降は毎年-6ptずつ累積し、26歳を超えると事実上ドラフト指名不可となります"}（来季${nextAge}歳時点の推定指名率: 約${nextPreview.draftProb}%）。\n\n今後の進路を選択してください。`,
        choices: retryChoices
      });
      if (retryChoice === "kbo") {
        await enterDirectAsianLeague("KBO", curAge + 1, "独立L→KBO");
        return;
      }
      if (retryChoice === "cpbl") {
        await enterDirectAsianLeague("CPBL", curAge + 1, "独立L→CPBL");
        return;
      }
      if (retryChoice === "retry") {
        continue;
      }
      if (retryChoice === "club") {
        await simulateCorporate(2, curAge + 2, "独立社会人", "CLUB", false);
        return;
      }
      if (retryChoice && typeof retryChoice === "object" && retryChoice.kind === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, indieLeagueLabel, false, { teamKey: retryChoice.teamKey, salary: retryChoice.salary });
        return;
      }
      if (retryChoice === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, indieLeagueLabel, false);
        return;
      }
      if (retryChoice === "dedicate_indie") {
        curAge = await simulateIndieDedicatedCareer(curAge, indYear, indieTeam, indieEnvLabel, indieReqShift);
      }
    } else {
      const finalChoicesInd = [
        { label: `🌟 ${indieTeam}で独立リーグに専念し、独立Lの星を目指す`, value: "dedicate_indie" }
      ];
      if (!isKrIndie && typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
        rollNpbFarmExpOffers(player, { route: "AMATEUR", age: curAge, scoutPoint: amateur.scoutPoint }).forEach(fo => {
          finalChoicesInd.push(buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
        });
      }
      if (!isKrIndie && (seasonRes.titles.length >= 1 || perfRoll >= 0.70 || avgStat >= 52)) {
        const indReason26 = seasonRes.titles.length >= 1 ? "独立Lでのタイトル実績を評価" : "独立Lでの好成績を評価";
        if (avgStat >= 50 && Math.random() < 0.38) {
          finalChoicesInd.push({ label: `🇰🇷 【オファー有】KBO・アジアクォーター枠へ挑戦！\n💬「${indReason26}」`, value: "kbo" });
        }
        if (avgStat >= 48 && Math.random() < 0.45) {
          finalChoicesInd.push({ label: `🇹🇼 【オファー有】CPBL・台湾プロ野球（外国人枠）へ挑戦！\n💬「${indReason26}」`, value: "cpbl" });
        }
      }
      finalChoicesInd.push({ label: "💼 現役引退（独立リーグ退団エンド）", value: "retire" });

      const finalIndieChoice = await triggerEvent({
        title: `🚨 ${isKrIndie ? "KBO" : "NPB"}ドラフト指名漏れ（独立リーグ・${curAge}歳最終挑戦）`,
        text: `${buildDraftSnubMessage(indSnub, "独立リーグ")}26歳を超えると事実上ドラフト指名の道は閉ざされます。\n\n独立リーグ専念・海外プロ挑戦・現役引退から進路を選択してください。`,
        choices: finalChoicesInd
      });
      if (finalIndieChoice && typeof finalIndieChoice === "object" && finalIndieChoice.kind === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, indieLeagueLabel, false, { teamKey: finalIndieChoice.teamKey, salary: finalIndieChoice.salary });
        return;
      }
      if (finalIndieChoice === "npb_farm_exp") {
        await enterNpbFarmExpansionLeague(curAge + 1, indieLeagueLabel, false);
        return;
      }
      if (finalIndieChoice === "kbo") {
        await enterDirectAsianLeague("KBO", curAge + 1, "独立L→KBO");
        return;
      }
      if (finalIndieChoice === "cpbl") {
        await enterDirectAsianLeague("CPBL", curAge + 1, "独立L→CPBL");
        return;
      }
      if (finalIndieChoice === "dedicate_indie") {
        curAge = await simulateIndieDedicatedCareer(curAge, indYear, indieTeam, indieEnvLabel, indieReqShift);
      }
    }

    player.isRetired = true;
    player.age = curAge;
    if ((player.proYear || 0) === 0) {
      player.proYear = 0;
      player.totalSalary = 0;
      player.funds = 0;
      player.totalTitles = 0;
      player.career1 = createStatObject(player.isPitcher);
      player.career2 = createStatObject(player.isPitcher);
      player.history = [];
    }
    player.amateurRecords = [...(amateur.seasonRecords || [])];
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    processRetirement();
    saveGameState("retired");
    return;
  }
}

/**
 * 独立リーグ専念ルート（NPB入りを諦め、独立リーグのレジェンド・選手兼任コーチとして現役を続ける）
 */
async function simulateIndieDedicatedCareer(startAge, startIndYear, indieTeam, indieEnvLabel, indieReqShift) {
  amateur.dedicatedRoute = "INDIE";
  amateur.backgroundHistory = "独立L専念";
  if (!Array.isArray(amateur.indTitles)) amateur.indTitles = [];
  if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];

  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  let curAge = startAge;
  let indYear = startIndYear;
  let isPlayerCoach = false;

  const isKrIndieDed = (amateur && (amateur.hsCountry || amateur.collegeCountry)) === "KR";
  await showAlertModal(
    "🌟 独立リーグ専念ルートへ",
    `${isKrIndieDed ? "KBO" : "NPB"}入りの夢には区切りをつけ、【${indieTeam}】の顔・独立リーグの星として現役を続けます！\n${isKrIndieDed ? "独立リーグタイトル独占や韓国独立球界のレジェンドを目指しましょう。" : "リーグタイトル独占やグランドチャンピオンシップ制覇を目指しましょう。"}`,
    "独立リーグで輝き続ける！"
  );

  while (true) {
    curAge++;
    indYear++;

    const perfRoll = applyDedicatedAmateurAgingAndPerf(s, keys, curAge, true);
    const seasonRes = generateAmateurOrIndieSeasonRecord({
      category: "独立リーグ",
      yearLabel: `独立L ${indYear}年目(専念)`,
      age: curAge,
      teamLabel: `${indieTeam}(${indieEnvLabel})`,
      perfRoll,
      gamesBase: 68,
      isIndie: true,
      reqShift: indieReqShift
    });

    const extraNotes = [];
    if (!isPlayerCoach && curAge >= 29) {
      isPlayerCoach = true;
      extraNotes.push("📋 選手兼任コーチに就任！");
      if (!amateur.indTitles.includes("選手兼任コーチ")) amateur.indTitles.push("選手兼任コーチ");
    }
    if (perfRoll >= 0.78 && Math.random() < 0.45) {
      seasonRes.record.titles.push("独立L日本一(GCS制覇)");
      if (!amateur.indTitles.includes("独立L日本一")) amateur.indTitles.push("独立L日本一");
      extraNotes.push("🏆 独立リーグ・グランドチャンピオンシップ制覇！");
    }

    if (seasonRes.record.titles.length > 0) {
      seasonRes.record.note = `${seasonRes.record.note.split(" / ")[0]} / ${seasonRes.record.titles.join("・")}`;
    }
    amateur.seasonRecords.push(seasonRes.record);
    seasonRes.titles.forEach(t => {
      if (!amateur.indTitles.includes(t)) amateur.indTitles.push(t);
    });

    const roleTag = isPlayerCoach ? "兼任コーチ" : "主力";
    logAmateur(`🌟 【独立L専念 / ${indieTeam}(${roleTag}) ${indYear}年目（${curAge}歳）】 ${seasonRes.summaryText}${seasonRes.record.titles.length > 0 ? " 🏆[" + seasonRes.record.titles.join("・") + "]" : ""}`);

    const phaseTitleEl = document.getElementById("amatPhaseTitle");
    if (phaseTitleEl) phaseTitleEl.innerText = `独立L専念 ${indYear}年目（${curAge}歳）終了`;
    renderAmateurUI();
    saveGameState("amateur");

    const indAvgDed = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const isHardIndDedLimit = curAge >= (isPlayerCoach ? 44 : 41);
    const shouldRecIndDed = isHardIndDedLimit
      || (curAge >= 34 && ((seasonRes.usageRatio || 0) < 0.55 || indAvgDed <= 36) && Math.random() < (curAge >= 37 ? 0.72 : 0.48))
      || (curAge >= 38 && Math.random() < 0.55);
    if (shouldRecIndDed) {
      const indRecBody = `【成績】${seasonRes.summaryText}\n\n独立リーグの星として長年にわたり【${indieTeam}】のファンと若手選手を牽引してきましたが、${curAge}歳を迎え、球団から世代交代と功労を称える引退勧告（専任コーチ・球団スタッフ打診）を受けました。`;
      if (isHardIndDedLimit) {
        await showAlertModal(`🎖️ 独立球団からの功労者・引退勧告（${curAge}歳）`, indRecBody, "引退セレモニーへ");
        logAmateur(`💐 【功労者・引退勧告受諾（${curAge}歳）】 ${indieTeam}から引退勧告を受け、現役生活に幕を下ろす。`);
        break;
      }
      const indRecChoice = await triggerEvent({
        title: `🎖️ 独立球団からの功労者・引退勧告（${curAge}歳）`,
        text: indRecBody,
        choices: [
          { label: "💐 引退勧告を受け入れ、独立リーグの星としてユニフォームを脱ぐ", value: "accept" },
          { label: `🔥 「まだファンにプレーを見せたい！」と引退勧告を固辞し、来季（${curAge + 1}歳）も現役続行する`, value: "refuse" }
        ]
      });
      if (indRecChoice !== "refuse") {
        logAmateur(`💐 【功労者・引退勧告受諾（${curAge}歳）】 ${indieTeam}からの引退勧告を受け入れ、現役引退を決断。`);
        break;
      }
      logAmateur(`🔥 【引退勧告を固辞（${curAge}歳）】 ${indieTeam}からの引退勧告を断り、現役続行を選択！`);
    }

    const titleText = seasonRes.record.titles.length > 0 ? `\n【獲得タイトル】 🏆 ${seasonRes.record.titles.join(" / ")}` : "";
    const extraText = extraNotes.length > 0 ? `\n${extraNotes.join("\n")}` : "";
    const nextChoice = await triggerEvent({
      title: `🌟 独立L専念 ${indYear}年目（${curAge}歳）終了`,
      text: `【所属】${indieTeam}${isPlayerCoach ? "（選手兼任コーチ）" : ""}\n【成績】${seasonRes.summaryText}${titleText}${extraText}\n\n来季も独立リーグで現役を続けますか？`,
      choices: [
        { label: `🔥 来季（${curAge + 1}歳）も独立リーグでプレーを続ける`, value: "continue" },
        { label: "💐 今季限りで現役を引退する", value: "retire" }
      ]
    });
    if (nextChoice === "retire") break;
  }

  return curAge;
}

// ============================================================================
// 米国アマチュア野球ルート（高校ショーケース・NCAA D1/CWS・JUCO・UDFA・米独立L）
// ============================================================================
async function playUsHsSpringState() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const s = player.stats;
    const keys = getStatKeys(player.isPitcher);
    const avgAbility = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const hsTier = amateur.hsTier || "CHUKEN";
    const hsPowerAdj = typeof amateur.hsPowerAdj === "number" ? amateur.hsPowerAdj : 0;
    const mumeiLeadBonus = hsTier === "MUMEI" ? 3 : 0;
    const teamRoll = avgAbility + hsPowerAdj * 0.25 + (amateur.year - 1) * 4 + mumeiLeadBonus + (Math.random() * 24 - 10);

    let stateRes = "州大会地区敗退";
    let ptGain = hsTier === "CHUKEN" ? 4 : 3;
    if (teamRoll >= 68) {
      stateRes = "🏆 州大会優勝（State Champion）";
      ptGain = 9;
      amateur.hsTitles.push(`高${amateur.year}州王者`);
    } else if (teamRoll >= 58) {
      stateRes = "🥈 州大会準優勝 / 4強";
      ptGain = 6;
    } else if (teamRoll >= 48) {
      stateRes = "⚾ 州大会ベスト16";
      ptGain = 4;
    }

    const boostCount = hsTier === "MEIMON" ? 3 : (hsTier === "MUMEI" && Math.random() < 0.80 ? 3 : 2);
    const boostKeys = [...keys].sort(() => Math.random() - 0.5).slice(0, boostCount);
    boostKeys.forEach(k => {
      s[k] = Math.min(100, (s[k] || 40) + 1);
    });
    const tierGrowNote = hsTier === "MEIMON" ? " [名門施設成長+1]" : (hsTier === "MUMEI" && boostCount >= 3 ? " [即主力・基礎成長+1]" : "");
    amateur.scoutPoint = Math.round((amateur.scoutPoint || 0) + ptGain * (amateur.hsMult || 1.0));
    logAmateur(`⚾ 【高${amateur.year}春・州大会】 ${stateRes}！（スカウト評価 +${ptGain} / 累計 ${amateur.scoutPoint}pt${tierGrowNote}）`);
    amateur.seasonStep = "US_SUMMER_SHOWCASE";
    renderAmateurUI();
    saveGameState("amateur");
  } finally {
    isProcessing = false;
  }
}

async function playUsHsSummerShowcase() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const s = player.stats;
    const keys = getStatKeys(player.isPitcher);
    const avgAbility = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const showcaseScore = avgAbility + (Math.random() * 16 - 6);

    let measureText = "";
    let ptGain = 4;
    if (player.isPitcher) {
      const veloKmh = Math.round(132 + (s.velocity || 45) * 0.36);
      const spinLabel = (s.breaking || 45) >= 62 ? "スピン量・変化球◎" : "平均以上";
      measureText = `球速 ${veloKmh}km/h / ${spinLabel}`;
    } else {
      const sixtyYd = Math.max(6.25, (7.45 - (s.speed || 45) * 0.015)).toFixed(2);
      const exitVelo = Math.round(134 + (s.power || 45) * 0.42);
      measureText = `60yd走 ${sixtyYd}秒 / 打球速度 ${exitVelo}km/h`;
    }

    let starGain = 2;
    if (showcaseScore >= 64) { starGain = 5; ptGain = 11; }
    else if (showcaseScore >= 56) { starGain = 4; ptGain = 8; }
    else if (showcaseScore >= 48) { starGain = 3; ptGain = 6; }
    amateur.usShowcaseStars = Math.max(amateur.usShowcaseStars || 1, starGain);

    const hsTierSum = amateur.hsTier || "CHUKEN";
    const mainPool = player.isPitcher ? ["velocity", "breaking", "control"] : ["contact", "power", "eye", "speed"];
    const pickK = mainPool[Math.floor(Math.random() * mainPool.length)];
    s[pickK] = Math.min(100, (s[pickK] || 40) + 1);
    if (hsTierSum === "MEIMON") {
      const extraK = keys[Math.floor(Math.random() * keys.length)];
      s[extraK] = Math.min(100, (s[extraK] || 40) + 1);
    }
    amateur.scoutPoint = Math.round((amateur.scoutPoint || 0) + ptGain * (amateur.hsMult || 1.0));

    let mumeiReversalText = "";
    if (hsTierSum === "MUMEI" && amateur.year === 3 && starGain >= 4) {
      amateur.scoutPoint += 10;
      if (player.potentials) {
        const potKeys = [...keys].sort(() => Math.random() - 0.5).slice(0, 2);
        potKeys.forEach(pk => {
          const capPk = typeof getWeaknessPotentialCap === "function" ? getWeaknessPotentialCap(player, pk, { baseCap: 100 }) : 100;
          player.potentials[pk] = Math.min(capPk, (player.potentials[pk] || 75) + 2);
        });
      }
      amateur.hsTitles.push("全米無名校の原石");
      mumeiReversalText = " 🔥 【地方公立校・特大逆転】地方公立校から飛び出した原石として全米スカウトが衝撃！（評価+10pt ＆ ランダム2能力の潜在上限+2）";
    }

    let u18Text = "";
    if (amateur.year === 3 && (amateur.scoutPoint >= 70 || starGain >= 4) && Math.random() < 0.65) {
      amateur.scoutPoint += 6;
      amateur.hsTitles.push("U-18米国代表");
      u18Text = " 🇺🇸 さらに **U-18米国代表（Team USA）** に選出！（評価+6pt）";
    }

    const starsStr = "★".repeat(amateur.usShowcaseStars) + "☆".repeat(5 - amateur.usShowcaseStars);
    if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
    const usHsRecRes = generateAmateurOrIndieSeasonRecord({
      category: `米国高校${amateur.year}年`,
      yearLabel: `高${amateur.year}`,
      age: 15 + amateur.year,
      teamLabel: amateur.hsTeamLabel || "米国高校",
      perfRoll: (showcaseScore - 40) / 25,
      gamesBase: 32,
      titles: u18Text ? ["U-18米国代表"] : []
    });
    amateur.seasonRecords.push(usHsRecRes.record);
    logAmateur(`🌟 【高${amateur.year}夏・Perfect Game ショーケース】 ${measureText} ➔ 全米評価 ${starsStr}（評価+${ptGain}pt）${mumeiReversalText}${u18Text}`);

    if (amateur.year < 3) {
      amateur.year++;
      amateur.seasonStep = "SPRING_PRACTICE";
      renderAmateurUI();
      saveGameState("amateur");
      return;
    }

    renderAmateurUI();
    await showAlertModal(
      "🌟 【高3夏・Perfect Game ショーケース結果】",
      `高校3年夏の全米ショーケース計測結果が出ました！\n\n【計測】 ${measureText}\n【全米評価】 ${starsStr}（評価 +${ptGain}pt ➔ 累計 ${amateur.scoutPoint}pt）${mumeiReversalText ? `\n${mumeiReversalText}` : ""}${u18Text ? `\n${u18Text}` : ""}\n\nこの評価をもって7月MLBドラフト・大学進学の進路判定へ進みます！`,
      "ドラフト・進路選択へ進む"
    );
    await enterUsHighSchoolPostDraft();
  } finally {
    isProcessing = false;
  }
}

async function enterUsHighSchoolPostDraft() {
  const pt = amateur.scoutPoint || 30;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const canD1 = pt >= 38 || avgStat >= 44 || (amateur.usShowcaseStars || 1) >= 3;
  amateur.usCommitTier = pt >= 68 ? "POWER_D1" : (canD1 ? "D1" : "JUCO");

  const draftRes = await enterUsMlbDraftOrPath("米国高卒", 18, {
    canD1,
    canJuco: true,
    allowHighSchoolSkip: true
  });
  if (draftRes === "signed") return;
  if (draftRes === "d1") {
    await simulateUsCollegeD1(1);
    return;
  }
  if (draftRes === "juco") {
    await simulateUsJuco();
    return;
  }
  if (draftRes === "udfa") {
    await enterUsUdfa("米国高卒(UDFA)", 18);
    return;
  }
  await simulateUsIndieLeague(18, "米国高卒");
}

async function enterUsMlbDraftOrPath(bgLabel, effAge, opts = {}) {
  const pt = amateur.scoutPoint || 35;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;
  const woodBonus = (amateur.usWoodBatBonus || 0) * 2;
  const draftScore = pt + Math.max(-5, Math.min(10, (avgStat - 50) * 0.55)) + woodBonus + (Math.random() * 8 - 4);
  const minDraftCut = opts.isCollege ? 55 : 60;
  const isDrafted = draftScore >= minDraftCut;

  if (isDrafted) {
    let overallPick = 150;
    if (draftScore >= 96) overallPick = 1 + Math.floor(Math.random() * 10);
    else if (draftScore >= 90) overallPick = 11 + Math.floor(Math.random() * 20);
    else if (draftScore >= 83) overallPick = 31 + Math.floor(Math.random() * 30);
    else if (draftScore >= 75) overallPick = 61 + Math.floor(Math.random() * 60);
    else if (draftScore >= 66) overallPick = 121 + Math.floor(Math.random() * 90);
    else overallPick = 211 + Math.floor(Math.random() * 150);

    const round = Math.ceil(overallPick / 30);
    const mlbKeys = Object.keys(mlbTeamsData);
    const teamKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
    const t = mlbTeamsData[teamKey];

    let slotBase = 3000;
    if (overallPick <= 5) slotBase = 130000 - (overallPick - 1) * 8500;
    else if (overallPick <= 15) slotBase = 88000 - (overallPick - 6) * 3200;
    else if (overallPick <= 30) slotBase = 55000 - (overallPick - 16) * 1500;
    else if (overallPick <= 60) slotBase = 29000 - (overallPick - 31) * 430;
    else if (overallPick <= 120) slotBase = 14500 - (overallPick - 61) * 125;
    else if (overallPick <= 210) slotBase = 6500 - (overallPick - 121) * 35;
    else slotBase = 2500;

    // 4年生（シニア）は大学残留の交渉カードがないためシニア・ディスカウントが発生
    const seniorMult = opts.isSenior ? (0.40 + Math.random() * 0.25) : (0.92 + Math.random() * 0.22);
    const signBonus = Math.max(800, Math.round((slotBase * seniorMult) / 100) * 100);
    const startMinorLevel = (round === 1 && avgStat >= 64) ? "2A" : ((round >= 5 && avgStat < 55) ? "R" : "1A");
    const minorSal = startMinorLevel === "R" ? 300 : (startMinorLevel === "1A" ? 400 : 480);

    const choices = [
      { label: `✍️ 契約金 ${formatMoney(signBonus)}円でサインし、${t.name}傘下（${startMinorLevel}）へ夏合流する`, value: "sign" }
    ];
    if (opts.canSeniorRemain) {
      choices.push({ label: "🎓 サインを拒否し、大学4年（Senior）に残留する（※来年は交渉力低下リスクあり）", value: "senior" });
    }
    if (opts.canD1) {
      choices.push({ label: opts.d1TransferLabel || "🏫 サインを拒否し、NCAA D1 大学へ進学する（3年ルール）", value: "d1" });
    }
    if (opts.canJuco) {
      choices.push({ label: opts.jucoContinueLabel || "⚾ サインを拒否し、JUCO 2年制短大へ進む（毎年ドラフト可・実戦成長◎・2年後D1編入可）", value: "juco" });
    }

    const leverageNote = opts.isSenior
      ? "\n⚠️ 【シニア・ディスカウント】大学最終年（4年生）のため進学の交渉カードがなく、契約金はスロット満額より抑えられています。"
      : (opts.canD1 ? "\n💡 強豪NCAA D1大学の進学内定を持っているため、契約金が不満なら大学進学へ進めます。" : "");

    const picked = await triggerEvent({
      title: `🇺🇸 【7月 MLBドラフト】${round}巡目・全体${overallPick}位指名！`,
      text: `【${t.name}】から ${round}巡目（全体${overallPick}位）で指名されました！\n【提示契約金】 ${formatMoney(signBonus)}円\n【配属】 マイナー（${startMinorLevel}）へ7月下旬に合流（今季残り約60試合）${leverageNote}`,
      choices
    });

    if (picked === "sign") {
      await enterUsProMlb({ bgLabel, startAge: effAge, teamKey, signBonus, round, overallPick, startMinorLevel, minorSal });
      return "signed";
    }
    return picked;
  }

  const missChoices = [];
  if (opts.canD1) missChoices.push({ label: opts.d1TransferLabel || "🏫 NCAA D1 大学へ進学する（4年制 / 3年ルール）", value: "d1" });
  if (opts.canJuco) missChoices.push({ label: opts.jucoContinueLabel || "⚾ JUCO 2年制短大へ進学する（毎年ドラフト可・実戦成長◎・2年後D1編入可）", value: "juco" });
  missChoices.push({ label: "🌱 UDFA（ドラフト外FA：契約金300万円）でルーキーリーグ入りする", value: "udfa" });
  missChoices.push({ label: "🔥 米独立リーグ（アトランティック・リーグ等）でMLBスカウトを狙う", value: "indie" });

  const missPicked = await triggerEvent({
    title: "📭 【7月 MLBドラフト】指名漏れ",
    text: `今年の7月MLBドラフトでは指名がかかりませんでした（評価: ${pt}pt）。次の進路を選択してください。`,
    choices: missChoices
  });
  return missPicked;
}

async function simulateUsCollegeD1(startYear = 1) {
  amateur.stage = "US_COLLEGE_D1";
  amateur.backgroundHistory = "米国大卒(NCAA D1)";
  amateur.isFourYearCollegeGrad = false;
  const ptInit = amateur.scoutPoint || 40;
  let confChoice = "ACC";
  if (startYear === 1) {
    const confOpts = [];
    if (ptInit >= 60) confOpts.push({ label: "🏆 SEC / ACC 超名門校（注目1.25倍・CWS常連 / 1年目は競争激）", value: "POWER" });
    confOpts.push({ label: "⚾ Big 12 / Big Ten 強豪校（注目1.05倍・ケープコッド派遣優遇）", value: "MID" });
    confOpts.push({ label: "🌱 ミッドメジャー校（即レギュラー・毎年成長+1の育成特化 / 注目0.90倍）", value: "SMALL" });
    confChoice = await triggerEvent({
      title: "🏫 【米国大学】NCAA Division 1 進学先の決定",
      text: `4年制大学（NCAA D1）へ進学します！\n※3年ルールにより、原則として大学3年生（Junior）終了時までMLBドラフトの指名対象になりません。`,
      choices: confOpts
    });
  } else {
    confChoice = ptInit >= 64 ? "POWER" : "MID";
  }

  const confMult = confChoice === "POWER" ? 1.25 : (confChoice === "MID" ? 1.05 : 0.90);
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const isJucoTransfer = startYear >= 3;

  for (let yr = startYear; yr <= 4; yr++) {
    const effAge = 18 + yr;
    // 春：NCAAカンファレンス ＋ 64校トーナメント ＋ オマハ CWS
    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const boostCountD1 = confChoice === "SMALL" ? 4 : 3; // ミッドメジャー校は毎年追加成長+1
    const boostPool = [...keys].sort(() => Math.random() - 0.5).slice(0, boostCountD1);
    boostPool.forEach(k => { s[k] = Math.min(100, (s[k] || 40) + 1); });

    const isPowerLowYear1 = confChoice === "POWER" && yr === 1 && avgStat < 52;
    const jucoTransferBonus = (isJucoTransfer && yr === 3) ? 4 : 0;
    const smallRegBonus = confChoice === "SMALL" ? 3 : 0;
    const cwsScore = avgStat * confMult + yr * 4 + jucoTransferBonus + smallRegBonus + (Math.random() * 18 - 6) - (isPowerLowYear1 ? 6 : 0);
    let cwsResult = "地区予選（Regionals）敗退";
    let ptGain = 5;
    if (cwsScore >= 82) {
      cwsResult = "🏆 全米制覇（CWS Champion at Omaha）！！";
      ptGain = 14;
      amateur.collegeTitles.push(`D1(${yr}年)CWS全米王者`);
    } else if (cwsScore >= 72) {
      cwsResult = "🔥 聖地オマハ・カレッジワールドシリーズ（CWS）出場！";
      ptGain = 10;
      amateur.collegeTitles.push(`D1(${yr}年)CWS出場`);
    } else if (cwsScore >= 62) {
      cwsResult = "⚾ スーパーリージョナル（全米ベスト16）進出";
      ptGain = 7;
    }
    if (isPowerLowYear1) {
      ptGain = Math.max(2, Math.round(ptGain * 0.65));
      cwsResult += "（名門層の厚さに押され1年目は控え中心）";
    }
    let smallMvpNote = "";
    if (confChoice === "SMALL" && yr >= 3 && (avgStat >= 55 || cwsScore >= 58) && Math.random() < 0.65) {
      ptGain += 8;
      amateur.collegeTitles.push(`D1(${yr}年)カンファレンスMVP`);
      smallMvpNote = "\n🏅 【カンファレンスMVP受賞！】 ミッドメジャー校の絶対的エース／主砲としてリーグMVPを獲得！（評価+8pt）";
    }
    amateur.scoutPoint = Math.round((amateur.scoutPoint || 35) + ptGain);
    if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
    const d1Rec = generateAmateurOrIndieSeasonRecord({
      category: `米国D1(${yr}年)`,
      yearLabel: `大${yr}`,
      age: effAge,
      teamLabel: confChoice === "POWER" ? "NCAA D1(名門)" : (confChoice === "MID" ? "NCAA D1(強豪)" : "NCAA D1(育成)"),
      perfRoll: (cwsScore - 45) / 30,
      gamesBase: isPowerLowYear1 ? 26 : 54,
      reqShift: (confChoice === "SMALL" || (isJucoTransfer && yr === 3)) ? -2 : 0,
      titles: [
        ...(cwsScore >= 72 ? [cwsScore >= 82 ? "CWS全米王者" : "CWS出場"] : []),
        ...(smallMvpNote ? ["カンファレンスMVP"] : [])
      ]
    });
    amateur.seasonRecords.push(d1Rec.record);

    await showAlertModal(
      `🏫 【NCAA D1 ${yr}年・春】カレッジ・シーズン`,
      `春季リーグ＆NCAAトーナメント結果：\n${cwsResult}${smallMvpNote}\n\n【今季成績】\n${d1Rec.summaryText}\n（ドラフト評価 +${ptGain}pt ➔ 累計 ${amateur.scoutPoint}pt）`,
      yr <= 2 ? "夏季サマーリーグへ" : "7月MLBドラフトへ"
    );
    logAmateur(`🏫 【NCAA D1 ${yr}年春】 ${cwsResult}${smallMvpNote ? " / 🏅カンファレンスMVP" : ""}（評価 +${ptGain}pt）`);
    amateur.currentYearInStage = yr;
    if (typeof updateAmateurStatsDisplay === "function") updateAmateurStatsDisplay();
    if (typeof saveGameState === "function") saveGameState("amateur");

    // 1・2年生の夏：ケープコッド・リーグ（木製バット）※Big12/BigTen強豪(MID)は選抜確率優遇
    if (yr <= 2) {
      const capScore = avgStat + (Math.random() * 16 - 6) + (confChoice === "MID" ? 8 : 0);
      const isCape = confChoice === "MID"
        ? (amateur.scoutPoint >= 42 || capScore >= 48)
        : (amateur.scoutPoint >= 52 || capScore >= 54);
      const summerName = isCape ? "ケープコッド・リーグ（Cape Cod）" : "各地サマーリーグ";
      const summerPt = isCape ? (capScore >= 62 ? 9 : 6) : 4;
      amateur.usWoodBatBonus = (amateur.usWoodBatBonus || 0) + (isCape ? 2 : 1);
      amateur.scoutPoint += summerPt;
      const sumKey = keys[Math.floor(Math.random() * keys.length)];
      s[sumKey] = Math.min(100, (s[sumKey] || 40) + 1);
      const sumJpNames = typeof getStatNamesJP === "function" ? getStatNamesJP(player.isPitcher) : {};
      logAmateur(`🪵 【D1 ${yr}年夏・${summerName}】 木製バットで実戦経験を積みアピール！（評価+${summerPt}pt / 木製適応UP / ${sumJpNames[sumKey] || sumKey}+1）`);
      if (typeof updateAmateurStatsDisplay === "function") updateAmateurStatsDisplay();
      if (typeof saveGameState === "function") saveGameState("amateur");
      await showAlertModal(
        `🪵 【NCAA D1 ${yr}年・夏】${summerName} 終了`,
        `${summerName}で木製バットによる実戦経験を積み、MLBスカウトへアピールしました！\n\n・成長：${sumJpNames[sumKey] || sumKey}+1 / 木製バット適応UP\n・ドラフト評価：+${summerPt}pt（累計 ${amateur.scoutPoint}pt）`,
        `大学${yr + 1}年シーズンへ`
      );
      continue;
    }

    // 3年（Junior）・4年（Senior）：7月MLBドラフト
    if (yr === 4) {
      amateur.isFourYearCollegeGrad = true;
    }
    amateur.pendingUsDraft = { stage: amateur.stage, year: yr, age: effAge, isSenior: (amateur.stage === "US_COLLEGE_D1" && yr === 4) };
    if (typeof saveGameState === "function") saveGameState("amateur");
    const dRes = await enterUsMlbDraftOrPath(yr === 3 ? "米国大3年(Junior)" : "米国大4年(Senior)", effAge, {
      isCollege: true,
      isSenior: yr === 4,
      canSeniorRemain: yr === 3
    });
    delete amateur.pendingUsDraft;
    if (dRes === "signed") return;
    if (dRes === "senior") {
      logAmateur(`🎓 【D1 3年ドラフト拒否】 大学4年（Senior）に残留して翌年再挑戦します。`);
      continue;
    }
    if (dRes === "udfa") {
      await enterUsUdfa("米国大卒(UDFA)", effAge);
      return;
    }
    if (dRes === "indie") {
      await simulateUsIndieLeague(effAge, "米国大卒");
      return;
    }
  }
  await enterUsUdfa("米国大卒(UDFA)", 22);
}

async function simulateUsJuco(startYear = 1) {
  amateur.stage = "US_JUCO";
  amateur.backgroundHistory = "米国短大(JUCO)";
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);

  for (let yr = Math.max(1, Math.min(2, startYear || 1)); yr <= 2; yr++) {
    const effAge = 18 + yr;
    // JUCOは実戦数の多さから毎年の能力成長枠を+1増加（計4能力UP）
    const boostPool = [...keys].sort(() => Math.random() - 0.5).slice(0, 4);
    boostPool.forEach(k => { s[k] = Math.min(100, (s[k] || 40) + 1); });
    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const jucoGain = avgStat >= 55 ? 9 : 6;
    amateur.scoutPoint = (amateur.scoutPoint || 25) + jucoGain;
    if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
    const jucoRec = generateAmateurOrIndieSeasonRecord({
      category: `米国JUCO(${yr}年)`,
      yearLabel: `短大${yr}`,
      age: effAge,
      teamLabel: "NJCAA JUCO",
      perfRoll: (avgStat - 45) / 20,
      gamesBase: 48
    });
    amateur.seasonRecords.push(jucoRec.record);

    await showAlertModal(
      `⚾ 【JUCO（2年制短大）${yr}年目】春シーズン終了`,
      `NJCAA短大リーグで実戦経験を積み、評価が上昇しました（+${jucoGain}pt ➔ 累計 ${amateur.scoutPoint}pt）。\n\n【今季成績】\n${jucoRec.summaryText}\n\nJUCO選手は1年目から毎年7月MLBドラフトの指名資格があります！`,
      "7月MLBドラフトへ"
    );
    logAmateur(`⚾ 【JUCO ${yr}年目】 実戦経験を積み評価 +${jucoGain}pt。`);
    amateur.currentYearInStage = yr;
    if (typeof updateAmateurStatsDisplay === "function") updateAmateurStatsDisplay();
    if (typeof saveGameState === "function") saveGameState("amateur");

    const canTransferD1 = yr === 2;
    amateur.pendingUsDraft = { stage: amateur.stage, year: yr, age: effAge, isSenior: (amateur.stage === "US_COLLEGE_D1" && yr === 4) };
    if (typeof saveGameState === "function") saveGameState("amateur");
    const dRes = await enterUsMlbDraftOrPath(`米国JUCO(${yr}年)`, effAge, {
      isCollege: true,
      canD1: canTransferD1,
      d1TransferLabel: "🏫 NCAA D1（3年次）へ編入する（即戦力・3年次から主力扱い）",
      canJuco: yr === 1,
      jucoContinueLabel: "⚾ JUCO 2年目に進級する（来年のドラフトへ）"
    });
    delete amateur.pendingUsDraft;
    if (dRes === "signed") return;
    if (dRes === "d1" && canTransferD1) {
      logAmateur(`🏫 【NCAA D1 編入】 JUCOから4年制NCAA D1（3年次）へトランスファー編入しました！`);
      await simulateUsCollegeD1(3);
      return;
    }
    if (dRes === "udfa") {
      await enterUsUdfa("米国JUCO(UDFA)", effAge);
      return;
    }
    if (dRes === "indie") {
      await simulateUsIndieLeague(effAge, "米国JUCO");
      return;
    }
  }
  await enterUsUdfa("米国JUCO(UDFA)", 20);
}

async function enterUsUdfa(bgLabel, startAge) {
  const mlbKeys = Object.keys(mlbTeamsData);
  const teamKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
  const t = mlbTeamsData[teamKey];
  await showAlertModal(
    "🌱 【UDFA（ドラフト外FA）】契約成立",
    `ドラフト外FAとして【${t.name}】から連絡が届き、契約金300万円（約2万ドル）・ルーキーリーグ（R）契約で入団が決まりました！`,
    "ルーキーリーグから這い上がる！"
  );
  await enterUsProMlb({
    bgLabel,
    startAge,
    teamKey,
    signBonus: 300,
    round: null,
    overallPick: null,
    startMinorLevel: "R",
    minorSal: 300,
    isUdfa: true
  });
}

async function simulateUsIndieLeague(startAge, baseBgLabel = "米国独立L", startYear = 1) {
  const resolvedStartYear = Math.max(1, Number(startYear) || 1);
  if (resolvedStartYear === 1 && player) player.usIndieMaxYears3 = false;
  let age = startAge + (resolvedStartYear - 1);
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const isFromPro = Boolean(player.hasPlayedMLB || (player.proYear || 0) > 0);
  if (!isFromPro && typeof amateur === "object" && amateur) {
    amateur.stage = "US_INDIE";
    amateur.usIndieBaseLabel = baseBgLabel;
    amateur.usIndieStartAge = startAge;
    if (resolvedStartYear === 1) amateur.currentYearInStage = 0;
  }
  const finalizeAmateurUsIndieRetirement = () => {
    if (typeof amateur === "object" && amateur) {
      amateur.stage = null;
      amateur.currentYearInStage = 0;
    }
    player.isRetired = true;
    player.age = age;
    if ((player.proYear || 0) === 0) {
      player.proYear = 0;
      player.totalSalary = 0;
      player.funds = 0;
      player.totalTitles = 0;
      player.career1 = createStatObject(player.isPitcher);
      player.career2 = createStatObject(player.isPitcher);
      player.history = [];
    }
    player.amateurRecords = [...((typeof amateur === "object" && amateur && Array.isArray(amateur.seasonRecords)) ? amateur.seasonRecords : [])];
    const amatScr = document.getElementById("amateurScreen");
    const gameScr = document.getElementById("gameScreen");
    if (amatScr) amatScr.style.display = "none";
    if (gameScr) gameScr.style.display = "block";
    processRetirement();
    saveGameState("retired");
  };
  const avgInit = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const hasUpperExp = isFromPro && ((player.career1?.g || 0) >= 1 || getMlbMinorLevel(player) === "3A" || getMlbMinorLevel(player) === "2A");

  // 2層構造：MLBパートナーリーグ（上位4） vs 下位・地域密着リーグ
  const pickUsIndieLeague = (avgVal, yrIdx) => {
    if (hasUpperExp || avgVal >= 58) {
      return Math.random() < 0.60
        ? { name: "アトランティックリーグ", tier: "MLBパートナー上位 (2A〜3A相当)", minMonthlyUsd: 3000, maxMonthlyUsd: 5000, months: 4.5, buyoutBonus: 0.14, targetLvl: "3A", npbChance: true, livingNote: "球団宿舎・食事補助 / ABS＆トラックマン完備" }
        : { name: "アメリカン・アソシエーション", tier: "MLBパートナー (2A相当)", minMonthlyUsd: 2000, maxMonthlyUsd: 3500, months: 4.0, buyoutBonus: 0.08, targetLvl: "2A", npbChance: true, livingNote: "中堅〜若手中心の遠征生活・スカウト常駐" };
    }
    if (isFromPro || avgVal >= 47 || yrIdx >= 2) {
      if ((player.proYear || 1) <= 3 && age <= 23 && Math.random() < 0.45) {
        return { name: "パイオニアリーグ", tier: "MLBパートナー (R〜1A若手限定)", minMonthlyUsd: 1000, maxMonthlyUsd: 1800, months: 4.0, buyoutBonus: 0.0, targetLvl: "1A", npbChance: false, livingNote: "プロ3年以下限定・ホストファミリー生活" };
      }
      return { name: "NAPB（旧フロンティアリーグ）", tier: "MLBパートナー (1A〜2A相当)", minMonthlyUsd: 1500, maxMonthlyUsd: 2500, months: 4.0, buyoutBonus: 0.04, targetLvl: "2A", npbChance: false, livingNote: "若手・中堅の登竜門・スカウト注目" };
    }
    return Math.random() < 0.55
      ? { name: "ペコスリーグ（Pecos League）", tier: "下位・過酷サバイバル (約70試合)", minMonthlyUsd: 200, maxMonthlyUsd: 500, months: 2.5, buyoutBonus: -0.06, targetLvl: "1A", npbChance: false, livingNote: "2ヶ月半の過酷な長距離バン移動・ホストファミリー生活" }
      : { name: "エンパイアリーグ / USPBL", tier: "下位・パートナーL登竜門", minMonthlyUsd: 350, maxMonthlyUsd: 700, months: 3.0, buyoutBonus: -0.03, targetLvl: "1A", npbChance: false, livingNote: "トライアウト組の登竜門・ホストファミリー生活" };
  };

  let maxUsIndieYears = (resolvedStartYear >= 3 || player.usIndieMaxYears3) ? 3 : 2;
  for (let yr = resolvedStartYear; yr <= 3; yr++) {
    if (isFromPro) {
      player.calendarYear = (player.calendarYear || 2027) + 1;
      if ((player.proYear || 0) > 0) player.proYear = (player.proYear || 0) + 1;
    }
    age++; // プロ・アマ問わずループ冒頭で年齢を加算（1年目バイアウト復帰時の年齢加算漏れ防止）
    if (isFromPro) {
      player.age = age;
    }
    player.indieYearsInRow = yr;
    if (age <= 29) {
      const boostPool = [...keys].sort(() => Math.random() - 0.5).slice(0, 2);
      boostPool.forEach(k => {
        const potCap = (player.potentials && typeof player.potentials[k] === "number") ? player.potentials[k] : 100;
        s[k] = Math.min(potCap, Math.min(100, (s[k] || 40) + 1));
      });
    } else if (age >= 33) {
      const decModsUsInd = (player.declineProfile && player.declineProfile.mods) || {};
      keys.forEach(k => {
        const mod = typeof decModsUsInd[k] === "number" ? decModsUsInd[k] : 1.0;
        const dropProb = Math.min(0.92, (age >= 37 ? 0.65 : 0.45) * mod);
        if (Math.random() < dropProb) {
          s[k] = Math.max(20, (s[k] || 20) - ((age >= 37 && Math.random() < 0.35 * mod) ? 2 : 1));
        }
      });
    }
    const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
    const lgInfo = pickUsIndieLeague(avgStat, yr);
    const monthlyUsd = Math.round((lgInfo.minMonthlyUsd + Math.random() * (lgInfo.maxMonthlyUsd - lgInfo.minMonthlyUsd)) / 50) * 50;
    const seasonPayMan = Math.max(10, Math.round((monthlyUsd * lgInfo.months * 150) / 10000));
    if (isFromPro) {
      player.funds = getFunds() + seasonPayMan;
      player.totalSalary = (player.totalSalary || 0) + seasonPayMan;
    }

    const isTopUsIndLg = lgInfo.targetLvl === "3A" || (lgInfo.targetLvl === "2A" && Boolean(lgInfo.npbChance));
    const isLowUsIndLg = lgInfo.targetLvl === "1A";
    const usIndReqShift = lgInfo.targetLvl === "3A" ? 3 : (isTopUsIndLg ? 2 : (isLowUsIndLg ? (lgInfo.buyoutBonus <= -0.05 ? -4 : -3) : 0));
    const lgPerfBias = isTopUsIndLg ? (hasUpperExp ? 0.04 : -0.08) : (isLowUsIndLg ? 0.08 : 0.0);
    const expPerfBias = hasUpperExp ? 0.06 : (isFromPro ? 0.02 : -0.03);
    const usIndPerfRoll = Math.max(0.05, Math.min(1.15,
      Math.random() + Math.max(-0.22, (avgStat - 48) * 0.015) + lgPerfBias + expPerfBias
    ));
    const usIndRec = generateAmateurOrIndieSeasonRecord({
      category: `米独立(${lgInfo.name})`,
      yearLabel: `${player.calendarYear || (2026 + yr)}年`,
      age,
      teamLabel: lgInfo.name,
      perfRoll: usIndPerfRoll,
      gamesBase: isLowUsIndLg ? 72 : 100,
      isIndie: true,
      reqShift: usIndReqShift
    });
    const indEraNum = player.isPitcher ? parseFloat(usIndRec.record.era) : null;
    const indOpsNum = !player.isPitcher ? parseFloat(usIndRec.record.ops) : null;
    const isGoodUsIndieThisYr = player.isPitcher
      ? (indEraNum !== null && !isNaN(indEraNum) && indEraNum <= 3.30)
      : (indOpsNum !== null && !isNaN(indOpsNum) && indOpsNum >= 0.810);
    if (isGoodUsIndieThisYr) {
      maxUsIndieYears = 3;
      player.usIndieMaxYears3 = true;
    }
    const perfTxt = player.isPitcher
      ? `防御率 ${usIndRec.record.era}`
      : `OPS ${usIndRec.record.ops}`;
    if (isFromPro) {
      if (!Array.isArray(player.amateurRecords)) player.amateurRecords = [];
      player.amateurRecords.push(usIndRec.record);
      if (Array.isArray(player.history)) {
        const isPInd = Boolean(player.isPitcher);
        const rInd = usIndRec.record || {};
        const c2Ind = typeof createStatObject === "function" ? createStatObject(isPInd) : {};
        if (isPInd) {
          c2Ind.g = rInd.g || 0;
          c2Ind.gs = (player.pitcherRole || "SP") === "SP" ? (rInd.g || 0) : 0;
          c2Ind.w = rInd.w || 0;
          c2Ind.l = rInd.l || 0;
          c2Ind.sv = rInd.sv || 0;
          c2Ind.ipOuts = rInd.ipOuts || 0;
          c2Ind.so = rInd.so || 0;
          const ipNum = (rInd.ipOuts || 0) / 3;
          const eraNum = parseFloat(rInd.era);
          const whipNum = parseFloat(rInd.whip);
          c2Ind.er = (!isNaN(eraNum) && ipNum > 0) ? Math.round((eraNum * ipNum) / 9) : 0;
          c2Ind.r = c2Ind.er;
          const brTot = (!isNaN(whipNum) && ipNum > 0) ? Math.round(whipNum * ipNum) : 0;
          c2Ind.bb = Math.round(brTot * 0.30);
          c2Ind.h = Math.max(0, brTot - c2Ind.bb);
        } else {
          c2Ind.g = rInd.g || 0;
          c2Ind.ab = rInd.ab || 0;
          c2Ind.h = rInd.h || 0;
          c2Ind.hr = rInd.hr || 0;
          c2Ind.rbi = rInd.rbi || 0;
          c2Ind.sb = rInd.sb || 0;
          c2Ind.bb = Math.max(0, Math.round((rInd.ab || 0) * 0.10));
          const opsNum = parseFloat(rInd.ops);
          const avgNum = (rInd.ab || 0) > 0 ? ((rInd.h || 0) / rInd.ab) : 0;
          const estObp = avgNum + 0.065;
          const estSlg = (!isNaN(opsNum) && opsNum > estObp) ? Math.max(avgNum, opsNum - estObp) : (avgNum * 1.25);
          c2Ind.tb = Math.max(rInd.h || 0, Math.round(estSlg * (rInd.ab || 0)));
        }
        player.history.push({
          year: player.calendarYear || (2026 + yr),
          age,
          leagueMode: "US_INDIE",
          teamKey: "US_INDIE",
          teamName: `${lgInfo.name}(米独立L)`,
          teamRank: null,
          uniformNumber: player.uniformNumber ?? null,
          contractStatus: "indie",
          posName: player.posName,
          posKey: player.posKey,
          lineupLabel: "",
          minorLevelLabel: "米独立L",
          salary: seasonPayMan,
          ovr: Math.round(avgStat),
          statsSnapshot: { ...s },
          stats1: typeof createStatObject === "function" ? createStatObject(isPInd) : {},
          stats2: c2Ind,
          titles: [],
          farmTitles: Array.isArray(usIndRec.titles) ? usIndRec.titles.map(t => ({ name: t })) : []
        });
      }
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🇺🇸 米独立リーグ（${lgInfo.name}）でプレー（${usIndRec.summaryText}）。`);
      }
    } else {
      if (!Array.isArray(amateur.seasonRecords)) amateur.seasonRecords = [];
      amateur.seasonRecords.push(usIndRec.record);
      amateur.currentYearInStage = yr;
      if (typeof updateAmateurStatsDisplay === "function") updateAmateurStatsDisplay();
      if (typeof saveGameState === "function") saveGameState("amateur");
    }

    const usIndMlbProb = (age <= 36)
      ? (typeof calculateCrossLeagueOfferChance === "function"
        ? calculateCrossLeagueOfferChance(player, "MLB", {
            eventType: "INDIE_MIDSEASON_BUYOUT",
            fromLeague: "US_INDIE",
            month: 7,
            indieOps: (indOpsNum !== null && !isNaN(indOpsNum)) ? indOpsNum : null,
            indieEra: (indEraNum !== null && !isNaN(indEraNum)) ? indEraNum : null,
            indieLeagueTier: lgInfo.targetLvl
          })
        : 0)
      : 0;
    const canBuyoutFromIndie = usIndMlbProb > 0 && (!isFromPro || (player.usIndieMlbReturnCount || 0) < 1) && Math.random() < usIndMlbProb;
    if (canBuyoutFromIndie) {
      const mlbKeys = Object.keys(mlbTeamsData);
      const teamKey = mlbKeys[Math.floor(Math.random() * mlbKeys.length)];
      const t = mlbTeamsData[teamKey];
      const indEra = indEraNum !== null && !isNaN(indEraNum) ? indEraNum : 99;
      const indOps = indOpsNum !== null && !isNaN(indOpsNum) ? indOpsNum : 0;
      const isTopIndiePerf = player.isPitcher ? (indEra <= 2.60) : (indOps >= 0.890);
      const isSolidIndiePerf = player.isPitcher ? (indEra <= 3.30) : (indOps >= 0.810);
      const startMinorLevel = (isFromPro || isSolidIndiePerf || lgInfo.targetLvl === "2A" || lgInfo.targetLvl === "3A" || avgStat >= 52)
        ? (Math.random() < 0.40 ? "3A" : "2A")
        : (isTopIndiePerf && (lgInfo.targetLvl === "3A" || avgStat >= 58) ? "3A" : "1A");
      const minorSal = startMinorLevel === "3A" ? 560 : (startMinorLevel === "2A" ? 480 : 400);
      const signBonusUs = 200;
      const buyoutUsd = 2500 + Math.floor(Math.random() * 6) * 500;
      const buyChoice = await triggerEvent({
        title: `🇺🇸 【${lgInfo.name}】シーズン中にMLB球団が契約買い取り！`,
        text: `${lgInfo.name}（${lgInfo.tier} / 月給$${monthlyUsd.toLocaleString()}・${lgInfo.livingNote}）での活躍（${perfTxt}）がスカウト網に留まり、【${t.name}】が移籍金$${buyoutUsd.toLocaleString()}を支払って契約買い取り（${startMinorLevel}配属）を提示しました！`,
        choices: [
          { label: `✍️ 契約を受け入れ、${t.name}傘下（${startMinorLevel}）へ移籍する！`, value: "accept" },
          { label: "🔥 もう1年独立リーグで鍛えてさらに上を狙う", value: "stay" }
        ]
      });
      if (buyChoice === "accept") {
        if (isFromPro) {
          player.indieYearsInRow = 0;
          player.usIndieMlbReturnCount = (player.usIndieMlbReturnCount || 0) + 1;
          player.leagueMode = "MLB";
          player.hasPlayedMLB = true;
          player.teamKey = teamKey;
          player.mlbRosterStatus = "MINORS";
          if (typeof player.mlbMajorSeasonsCount !== "number") {
            player.mlbMajorSeasonsCount = (player.mlbServiceDays || 0) > 0
              ? Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172))
              : 0;
          }
          player.mlbMinorLevel = startMinorLevel;
          player.mlbYearsAtCurrentLevel = 1;
          player.mlbContractType = "MINOR_INVITE";
          player.mlbHasReached40Man = false;
          const keepOptsUsInd = typeof player.mlbOptionsRemaining === "number"
            ? player.mlbOptionsRemaining
            : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : 3);
          player.mlbOptionsRemaining = keepOptsUsInd;
          player.mlbOptionsLeft = keepOptsUsInd;
          player.mlbYearsCount = (player.mlbYearsCount || 0) + 1;
          player.mlbMinorSeasonHistory = [startMinorLevel];
          player.salary = minorSal;
          player.mlbMinorSalary = minorSal;
          player.mlbMajorSalary = 12000;
          player.contractYearsLeft = 0;
          player.contractAnnualSalary = 0;
          player.isMultiYearContract = false;
          player.injuryGamesLeft = 0;
          player.rehabGamesLeft = 0;
          player.isRetired = false;
          player.age = age;
          player.funds = getFunds() + signBonusUs;
          player.totalSalary = (player.totalSalary || 0) + signBonusUs;
          player.managerTrust = 48;
          player.rivalRating = generateRivalRating(true);
          recordPlayerTeamMove(false, true);
          recordCareerHighlight(`🇺🇸 ${lgInfo.name}での活躍（${perfTxt}）を経て、${t.name}傘下（${startMinorLevel}）へバイアウト移籍でMLB復帰！`);
          const amatElUs = document.getElementById("amateurScreen");
          const gameElUs = document.getElementById("gameScreen");
          if (amatElUs) amatElUs.style.display = "none";
          if (gameElUs) gameElUs.style.display = "block";
          currentPhase = "pro";
          player.current1 = createStatObject(player.isPitcher);
          player.current2 = createStatObject(player.isPitcher);
          player.currentMonthlyStats = [];
          const wasInOffseasonWrapUs = Boolean(player._inOffseasonWrap);
          player._inOffseasonWrap = false;
          if (wasInOffseasonWrapUs) {
            player._skipOffseasonYearIncrementOnce = true;
            player._preserveMidSeasonJoinTeamG = Math.round(162 * 0.55);
          } else {
            if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
            else player.seasonHighlights = [];
            if (player.current1) {
              player.current1.teamG = Math.round(162 * 0.55);
            }
          }
          if (typeof updateUI === "function") updateUI();
          if (typeof saveGameState === "function") saveGameState("pro");
          return;
        }
        if (typeof amateur === "object" && amateur) {
          amateur.stage = null;
          amateur.currentYearInStage = 0;
        }
        await enterUsProMlb({
          bgLabel: `${baseBgLabel}・${lgInfo.name}`,
          startAge: age,
          teamKey,
          signBonus: signBonusUs,
          round: null,
          overallPick: null,
          startMinorLevel,
          minorSal
        });
        return;
      }
    } else if (isFromPro) {
      const usOffCtx = {
        eventType: "INDIE_OFFSEASON_OFFER",
        fromLeague: "US_INDIE",
        month: 11,
        indieOps: indOpsNum,
        indieEra: indEraNum,
        indieLeagueTier: lgInfo.targetLvl
      };
      const usOffCands = ["NPB", "KBO", "CPBL"].map(lg => ({
        lg,
        prob: calculateCrossLeagueOfferChance(player, lg, usOffCtx)
      })).filter(x => x.prob > 0 && Math.random() < x.prob);
      if (usOffCands.length > 0) {
        const tierUs = player.isPitcher
          ? ((indEraNum !== null && !isNaN(indEraNum) && indEraNum <= 2.85) ? "DOMINANT" : "GOOD")
          : ((indOpsNum !== null && !isNaN(indOpsNum) && indOpsNum >= 0.860) ? "DOMINANT" : "GOOD");
        const hcUs = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
        const usOffers = usOffCands.map(cand => {
          const targetUsLg = cand.lg;
          const poolUsObj = targetUsLg === "NPB" ? teamsData : (targetUsLg === "KBO" ? kboTeamsData : cpblTeamsData);
          const poolUsKeys = Object.keys(poolUsObj);
          const pickUsKey = poolUsKeys[Math.floor(Math.random() * poolUsKeys.length)];
          const pickUsName = poolUsObj[pickUsKey].name;
          const isKboAsiaUs = targetUsLg === "KBO" && (hcUs === "JP" || hcUs === "TW");
          const isForeignUs = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, targetUsLg);
          const offSalUs = typeof calculateReboundOfferSalary === "function"
            ? calculateReboundOfferSalary(player, targetUsLg, tierUs, avgStat)
            : (targetUsLg === "NPB" ? 1200 : (targetUsLg === "KBO" ? 2000 : 1800));
          const lgFlagUs = targetUsLg === "NPB" ? "🇯🇵" : (targetUsLg === "KBO" ? "🇰🇷" : "🇹🇼");
          const slotTxtUs = isKboAsiaUs ? "アジアクォーター枠" : (isForeignUs ? "外国人枠" : "ローカル枠");
          return {
            league: targetUsLg,
            teamKey: pickUsKey,
            name: pickUsName,
            salary: offSalUs,
            years: 1,
            isIkusei: false,
            kboSlotType: targetUsLg === "KBO" ? (isKboAsiaUs ? "ASIA_QUARTER" : (isForeignUs ? "FOREIGN" : null)) : null,
            label: `${lgFlagUs} ${targetUsLg}・${pickUsName}（${slotTxtUs} / 単年 年俸${formatMoney(offSalUs)}円）`
          };
        });
        const usOffChoices = usOffers.map(o => ({ label: o.label, value: o }));
        usOffChoices.push({ label: "🇺🇸 米独立リーグに残ってMLB復帰を目指す", value: "stay" });
        const pickNpbChoice = await triggerEvent({
          title: `🌏 【${lgInfo.name}】オフ移籍・プロ球団オファー（${usOffers.length}件）`,
          text: `MLBパートナーリーグ【${lgInfo.name}】での好成績（${perfTxt}）が評価され、以下のプロ球団から獲得オファーが届きました！\n条件を比較して進路を選択してください。`,
          choices: usOffChoices
        });
        if (pickNpbChoice && typeof pickNpbChoice === "object" && pickNpbChoice.teamKey) {
          player.indieYearsInRow = 0;
          applyAsianImportContract(pickNpbChoice);
          const amatElUs2 = document.getElementById("amateurScreen");
          const gameElUs2 = document.getElementById("gameScreen");
          if (amatElUs2) amatElUs2.style.display = "none";
          if (gameElUs2) gameElUs2.style.display = "block";
          currentPhase = "pro";
          player.current1 = createStatObject(player.isPitcher);
          player.current2 = createStatObject(player.isPitcher);
          player.currentMonthlyStats = [];
          if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
          else player.seasonHighlights = [];
          player._inOffseasonWrap = false;
          if (typeof updateUI === "function") updateUI();
          if (typeof saveGameState === "function") saveGameState("pro");
          return;
        }
      }
    }
    // Ver 4.26: プロ後米国独立リーグで好成績時、シーズン途中（6〜7月相当）の緊急クロスリーグ補強オファー（NPB/KBO/CPBL）
    if (isFromPro && !signedMlb && perfRoll >= 0.58 && Math.random() < 0.34) {
      const isJpInd = (player.nationality || "JP") === "JP";
      const targetLgInd = isJpInd ? "NPB" : (Math.random() < 0.55 ? "NPB" : (Math.random() < 0.72 ? "KBO" : "CPBL"));
      const poolInd = targetLgInd === "NPB"
        ? Object.keys(typeof teamsData !== "undefined" ? teamsData : { softbank: 1 })
        : (targetLgInd === "KBO"
          ? Object.keys(typeof kboTeamsData !== "undefined" ? kboTeamsData : { kia: 1 })
          : Object.keys(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : { brothers: 1 }));
      const tKeyInd = poolInd[Math.floor(Math.random() * poolInd.length)];
      const tNameInd = targetLgInd === "NPB"
        ? (typeof getTeamDisplayName === "function" ? getTeamDisplayName(tKeyInd) : tKeyInd)
        : (targetLgInd === "KBO"
          ? ((typeof kboTeamsData !== "undefined" && kboTeamsData[tKeyInd]) ? kboTeamsData[tKeyInd].name : "KBO首位争い球団")
          : ((typeof cpblTeamsData !== "undefined" && cpblTeamsData[tKeyInd]) ? cpblTeamsData[tKeyInd].name : "CPBL首位争い球団"));
      const indEmSal = Math.max(3500, Math.round(((typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 54) * (targetLgInd === "NPB" ? 130 : 85)) / 100) * 100);
      const acceptIndEm = await triggerEvent({
        title: `🚨 【緊急クロスリーグ補強オファー】${targetLgInd}優勝争い・${tNameInd}が獲得打診！`,
        text: `${lgInfo.name}での無双（${usIndRec.summaryText || perfTxt}）が現地スカウトの目に留まり、${targetLgInd}【${tNameInd}】から「優勝争いの切り札として今すぐ来てくれ！」と緊急オファーが届きました！

・タグ：🏆優勝争い ／ 🛡️1軍即戦力
・提示条件：${targetLgInd} 支配下1軍契約（年俸 ${formatMoney(indEmSal)}円）`,
        choices: [
          { label: `✈️ ${tNameInd}（${targetLgInd}）へ電撃移籍する！（年俸${formatMoney(indEmSal)}円）`, value: true },
          { label: "✋ 断って米独立リーグでMLB復帰を目指し続ける", value: false }
        ]
      });
      if (acceptIndEm) {
        player.leagueMode = targetLgInd;
        player.teamKey = tKeyInd;
        player.salary = indEmSal;
        player.contractYearsLeft = 1;
        player.isIkusei = false;
        player.mlbRosterStatus = "NONE";
        recordCareerHighlight(`🚨 米独立L（${lgInfo.name}）での無双から${targetLgInd}・${tNameInd}へ緊急補強移籍（年俸${formatMoney(indEmSal)}円）。`);
        if (typeof recordCareerTimeline === "function") {
          recordCareerTimeline({
            year: player.calendarYear,
            age: player.age,
            type: "TRANSFER",
            title: `🚨 緊急補強移籍：${targetLgInd}・${tNameInd}`,
            detail: `${lgInfo.name}から${targetLgInd}優勝争い中の${tNameInd}へ緊急移籍（年俸${formatMoney(indEmSal)}円）`
          });
        }
        return { signed: true, joinedCrossLeague: true, leagueMode: targetLgInd, teamKey: tKeyInd, salary: indEmSal };
      }
    }

    if (yr >= maxUsIndieYears) {
      await showAlertModal(
        `🔥 【${lgInfo.name} ${yr}年目（最終年）】シーズン終了`,
        `所属：${lgInfo.name}（${lgInfo.tier}）\n待遇：月給$${monthlyUsd.toLocaleString()}（約${formatMoney(seasonPayMan)}円/季）・${lgInfo.livingNote}\n今季成績：${usIndRec.summaryText || perfTxt}\n\n米独立リーグでの${maxUsIndieYears}年目のシーズンを終えましたが、MLB球団からの契約買い取りには届きませんでした。`,
        "結果を見る"
      );
      break;
    }
    {
      const retryChoice = await triggerEvent({
        title: `🔥 【${lgInfo.name} ${yr}年目】シーズン終了`,
        text: `所属：${lgInfo.name}（${lgInfo.tier}）\n待遇：月給$${monthlyUsd.toLocaleString()}（約${formatMoney(seasonPayMan)}円/季）・${lgInfo.livingNote}\n今季成績：${usIndRec.summaryText || perfTxt}\n\n残念ながらMLB球団からの契約買い取りには届きませんでした。`,
        choices: [
          { label: "🔥 翌年も米独立リーグで契約買い取りを狙う", value: "next" },
          { label: "🎤 現役を引退する", value: "retire" }
        ]
      });
      if (retryChoice === "retire") {
        player.isRetired = true;
        player.age = age;
        if (isFromPro) return;
        await showAlertModal("🎤 引退", "米独立リーグでの挑戦を終え、現役を引退しました。", "引退結果を見る");
        finalizeAmateurUsIndieRetirement();
        return;
      }
    }
  }
  if (isFromPro) {
    player.isRetired = true;
    player.age = age;
    await showAlertModal("🎤 現役引退", `米独立リーグでの再挑戦（${maxUsIndieYears}年上限）をやり切りましたが、MLB球団からの契約買い取りには至らず現役引退となりました。`, "引退結果を見る");
    return;
  }
  if ((amateur.scoutPoint || 0) >= 45 && Math.random() < 0.15) {
    if (typeof amateur === "object" && amateur) {
      amateur.stage = null;
      amateur.currentYearInStage = 0;
    }
    await enterUsUdfa(`${baseBgLabel}・米独立L`, age);
    return;
  }
  await showAlertModal("🎤 現役引退", `米独立リーグでの${maxUsIndieYears}年間の挑戦を終えましたが、MLB球団からの契約買い取りには至らず現役引退となりました。`, "引退結果を見る");
  finalizeAmateurUsIndieRetirement();
}

// ============================================================================
// NPB2軍参入球団（オイシックス新潟・ハヤテベンチャーズ静岡）共通入団ルート
// ============================================================================
async function enterNpbFarmExpansionLeague(startAge, originLabel = "アマチュア", isFromSenryokugai = false, opts = {}) {
  let pickedFarmKey = (opts && (opts.teamKey === "OISIX" || opts.teamKey === "HAYATE")) ? opts.teamKey : null;
  if (!pickedFarmKey) {
    pickedFarmKey = await triggerEvent({
      title: "⚾ NPB2軍参入球団：入団先選択",
      text: `イースタン・ウエスタン各リーグに参入しているNPB2軍球団から入団先を選択します。\n130試合制の2軍公式戦で実績を積み、秋のNPBドラフト指名（または戦力外組はNPB支配下/他リーグ復帰）を目指しましょう！\n\n（※プレー中も毎オフの進路選択や「現役引退」ボタンが利用できます）`,
      choices: [
        { label: "🍊 オイシックス新潟アルビレックスBC（イースタン・リーグ参入）", value: "OISIX" },
        { label: "🌊 ハヤテベンチャーズ静岡（ウエスタン・リーグ参入）", value: "HAYATE" }
      ]
    });
  }
  const farmKey = pickedFarmKey === "HAYATE" ? "HAYATE" : "OISIX";
  const farmTeamInfo = typeof getTeamInfo === "function" ? getTeamInfo(farmKey) : null;
  const farmTeamName = (farmTeamInfo && farmTeamInfo.fullName)
    || (farmTeamInfo && farmTeamInfo.name)
    || (farmKey === "HAYATE" ? "ハヤテベンチャーズ静岡" : "オイシックス新潟アルビレックスBC");
  const preserveCareer = Boolean(isFromSenryokugai || (opts && opts.preserveCareer));
  const offerSal = (opts && typeof opts.salary === "number" && opts.salary > 0)
    ? opts.salary
    : (isFromSenryokugai ? 380 : 280);
  const keepChallenge = {
    challengeMode: Boolean(player.challengeMode),
    challengeTargetId: player.challengeTargetId || null,
    challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
    agentPolicy: player.agentPolicy || "BALANCED",
    hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent),
    senryokugaiAge: player.senryokugaiAge || null,
    _titlesBeforeSenryokugai: player._titlesBeforeSenryokugai || 0,
    _hasReturnedFromSenryokugai: Boolean(isFromSenryokugai && (player.senryokugaiAge || 0) >= 28),
    hasNagataRuleOrigin: Boolean(player.hasNagataRuleOrigin),
    wasKboSangmu: Boolean(player.wasKboSangmu),
    wasDraftedIkusei: Boolean(player.wasDraftedIkusei),
    releasedByTeams: Array.isArray(player.releasedByTeams) ? [...player.releasedByTeams] : []
  };
  const resolvedOriginType = (opts && opts.forceOriginType) || (isFromSenryokugai ? "PRO_RETURN" : "AMATEUR");
  const preserveProYear = resolvedOriginType === "PRO_RETURN" ? (player.proYear || 1) : 0;

  if (!preserveCareer && typeof amateur === "object" && amateur) {
    amateur.stage = null;
    amateur.backgroundHistory = `${originLabel}→${farmTeamName}`;
  }
  const amScr = document.getElementById("amateurScreen");
  if (amScr) amScr.style.display = "none";
  const proScr = document.getElementById("gameScreen");
  if (proScr) proScr.style.display = "block";
  currentPhase = "pro";

  if (!preserveCareer) {
    setupProScreenAndBaseState({
      startAge: startAge,
      teamKey: farmKey,
      salary: offerSal,
      signBonus: 0,
      trust: 54,
      fanSupport: 44,
      leagueMode: "NPB_FARM_EXP",
      contractYears: 0,
      draftRank: null
    });
  } else {
    if (typeof cleanupMlbStatusOnLeave === "function" && player.leagueMode === "MLB") {
      cleanupMlbStatusOnLeave("NPB_FARM_EXP");
    }
    if (typeof clearForeignLeagueTransientState === "function") {
      clearForeignLeagueTransientState("NPB_FARM_EXP");
    }
    player.teamKey = farmKey;
    player.salary = offerSal;
    player.contractYearsLeft = 0;
    player.contractAnnualSalary = 0;
    player.isMultiYearContract = false;
    player.managerTrust = 54;
    if (opts && typeof opts.nextAge === "number") player.age = opts.nextAge;
    if (opts && typeof opts.nextYear === "number") player.calendarYear = opts.nextYear;
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentMonthlyStats = [];
    if (typeof resetSeasonHighlights === "function") resetSeasonHighlights(false);
    else player.seasonHighlights = [];
    player.isRetired = false;
    if (typeof recordPlayerTeamMove === "function") {
      recordPlayerTeamMove(false, true);
    }
  }

  Object.assign(player, keepChallenge);
  player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, player.salary || 0, offerSal || 0);
  player.leagueMode = "NPB_FARM_EXP";
  player.proYear = preserveProYear;
  player.hasPlayedNpbFarmExp = true;
  player.farmExpOriginType = resolvedOriginType;
  player.farmExpOriginLabel = originLabel;
  player.farmExpYearsInRow = 1;
  player.isIkusei = false;
  player.ikuseiType = "NONE";
  player._inOffseasonWrap = false;

  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`⚾ ${originLabel}からNPB2軍参入球団【${farmTeamName}】へ入団（2軍130試合制）。`);
  }
  const glEl = document.getElementById("gameLog");
  if (glEl) {
    glEl.innerHTML = `<div style="background:#fff7ed; border-left:4px solid #ea580c; padding:10px; border-radius:6px; margin:6px 0;"><b>⚾ 【NPB2軍参入球団入団】 ${farmTeamName}</b><br>${originLabel}を経てイースタン／ウエスタン公式戦（130試合）に参戦します！好成績を残し、NPB12球団入りを目指しましょう！</div>` + (isFromSenryokugai ? glEl.innerHTML : "");
  }
  if (typeof updateUI === "function") updateUI();
  if (typeof saveGameState === "function") saveGameState("pro");
  return {
    retired: false,
    transferred: true,
    log: `<span style="color:#ea580c; font-weight:bold;">⚾ 【NPB2軍参入球団へ加入】 ${farmTeamName}（年俸${formatMoney(player.salary)}円）でNPB復帰を目指します！</span><br>`
  };
}

// ============================================================================
// 中南米（ドミニカ共和国 DO / ベネズエラ VE）16歳スタートルート
// ============================================================================
async function startLatamDoVeCareer(hc) {
  const isDo = hc === "DO";
  const countryLabel = isDo ? "🇩🇴 ドミニカ共和国" : "🇻🇪 ベネズエラ";
  const keys = getStatKeys(player.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / Math.max(1, keys.length);

  player.age = 16;
  player.startAge16Latam = true;
  player.mlbRule5ProtectYears = 5;
  amateur = {
    stage: "LATAM_INTL",
    year: 1,
    hsCountry: hc,
    scoutPoint: Math.round(ovr),
    hsTitles: [],
    collegeTitles: [],
    corpTitles: [],
    indTitles: [],
    seasonRecords: [],
    backgroundHistory: `${isDo ? "ドミニカ" : "ベネズエラ"}16歳(国際FA)`
  };

  document.getElementById("createScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "none";
  document.getElementById("amateurScreen").style.display = "block";
  const resetBtnEl = document.getElementById("resetBtn");
  if (resetBtnEl) resetBtnEl.style.display = "block";
  const amatLogEl = document.getElementById("amatLogBox");
  if (amatLogEl) amatLogEl.innerHTML = "";
  const phaseEl = document.getElementById("amatPhaseTitle");
  if (phaseEl) phaseEl.innerText = `${countryLabel}・16歳 国際FA市場`;

  const enterMlbDsl = async (signAge, chosenTeamKey, bonusMan, bgTxt) => {
    amateur.stage = null;
    amateur.backgroundHistory = bgTxt;
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    currentPhase = "pro";
    const startLvl = bonusMan >= 22000 && ovr >= 52 ? "R" : "DSL";
    const minSalDsl = startLvl === "DSL" ? 120 : 300;
    const savedStart16 = {
      startAge16Latam: true,
      mlbRule5ProtectYears: 5,
      challengeMode: Boolean(player.challengeMode),
      challengeTargetId: player.challengeTargetId || null,
      challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
      agentPolicy: player.agentPolicy || "BALANCED",
      hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent)
    };
    setupProScreenAndBaseState({
      startAge: signAge,
      teamKey: chosenTeamKey,
      salary: minSalDsl,
      signBonus: bonusMan,
      trust: 48,
      fanSupport: 40,
      leagueMode: "MLB",
      contractYears: 0,
      draftRank: null
    });
    Object.assign(player, savedStart16);
    player.mlbUnder25Rule = true;
    player.mlbIsVeteranFA = false;
    player.mlbRosterStatus = "MINORS";
    player.mlbMajorSeasonsCount = 0;
    player.mlbMinorLevel = startLvl;
    player.mlbYearsAtCurrentLevel = 1;
    player.mlbMinorSeasonHistory = [startLvl];
    player.mlbContractType = "UNDER_25_RULE";
    player.mlbMajorSalary = 12000;
    player.mlbMinorSalary = minSalDsl;
    player.mlbHasReached40Man = false;
    player.mlbOptionsRemaining = 3;
    player.mlbOptionsLeft = 3;
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
    player.mlbSameTeamYears = 0;
    player.mlbContractElapsedYears = 0;
    if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
    if (typeof initMLBAdaptationProfile === "function") initMLBAdaptationProfile();
    const tmName = getTeamInfo(chosenTeamKey).name;
    recordCareerHighlight(`🌎 ${countryLabel}（${signAge}歳）からMLB ${tmName}と国際FA契約（${startLvl}スタート / 契約金${formatMoney(bonusMan)}円・ルール5保護5年枠）。`);
    const glEl = document.getElementById("gameLog");
    if (glEl) {
      glEl.innerHTML = `<div style="background:#1a365d; color:#fff; padding:12px; border-radius:6px; border-left:5px solid #38b2ac;"><b>🌎 【${countryLabel}→MLB国際FA契約】 ${tmName}</b><br>契約金：${formatMoney(bonusMan)}円 / 配属：${startLvl}（DSL➔R➔1A➔2A➔3A➔MLB｜16歳契約のためルール5保護期限は5年後）</div>`;
    }
    if (typeof updateUI === "function") updateUI();
    if (typeof saveGameState === "function") saveGameState("pro");
  };

  const enterNpbAcademyIkusei = async (joinAge) => {
    amateur.stage = null;
    amateur.backgroundHistory = `${isDo ? "ドミニカ" : "ベネズエラ"}現地アカデミー`;
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    currentPhase = "pro";
    const npbKeys = Object.keys(teamsData);
    const pickNpbKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
    const keepC = {
      startAge16Latam: true,
      challengeMode: Boolean(player.challengeMode),
      challengeTargetId: player.challengeTargetId || null,
      challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
      agentPolicy: player.agentPolicy || "BALANCED",
      hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent)
    };
    setupProScreenAndBaseState({
      startAge: joinAge,
      teamKey: pickNpbKey,
      salary: 380,
      signBonus: 500,
      trust: 44,
      fanSupport: 36,
      leagueMode: "NPB",
      contractYears: 0,
      draftRank: null
    });
    Object.assign(player, keepC);
    player.isIkusei = true;
    player.ikuseiType = "DRAFTED";
    player.npbJoinedAsForeign = true;
    player.uniformNumber = 105 + Math.floor(Math.random() * 45);
    const tName = getTeamInfo(pickNpbKey).name;
    recordCareerHighlight(`🇯🇵 ${countryLabel}現地アカデミーを経て${tName}へNPB育成契約で入団（${joinAge}歳）。`);
    const glEl = document.getElementById("gameLog");
    if (glEl) {
      glEl.innerHTML = `<div style="background:#f0fff4; border-left:4px solid #38a169; padding:10px; border-radius:6px;"><b>🇯🇵 【NPB現地アカデミー→育成入団】 ${tName}（背番号${player.uniformNumber}）</b><br>まずは2軍で日本の野球に適応し、支配下登録を勝ち取りましょう！</div>`;
    }
    if (typeof updateUI === "function") updateUI();
    if (typeof saveGameState === "function") saveGameState("pro");
  };

  // 16歳契約ウィンドウ判定（能力十分または天才なら確定オファー、そうでなければ確率判定）
  const signProb16 = player.isGenius ? 0.98 : Math.max(0.28, Math.min(0.95, 0.35 + (ovr - 42) * 0.04));
  const gotOfferAt16 = Math.random() < signProb16;
  const mlbKeysShuffled = Object.keys(mlbTeamsData).sort(() => Math.random() - 0.5).slice(0, 3);
  const bonusCenter16 = Math.max(1500, Math.min(48000, Math.round((2000 + Math.max(0, ovr - 40) * 1800 + (player.isGenius ? 12000 : 0)) / 100) * 100));

  if (gotOfferAt16) {
    const signChoices16 = mlbKeysShuffled.map(tk => {
      const b = Math.max(1200, Math.round((bonusCenter16 * (0.82 + Math.random() * 0.36)) / 100) * 100);
      return {
        label: `🌎 ${mlbTeamsData[tk].name}（国際FAボーナスプール｜契約金 ${formatMoney(b)}円 / DSL〜Rスタート）`,
        value: { teamKey: tk, bonus: b }
      };
    });
    signChoices16.push({ label: "🔄 今季の契約を見送り、17〜18歳での上積み・別ルートを探す", value: "skip" });
    const pick16 = await triggerEvent({
      title: `${countryLabel}（16歳）：MLB国際FA 解禁日！`,
      text: `1月15日・MLB国際FA解禁日を迎えました！あなたの素質に注目したMLB球団から国際ボーナスプール枠での契約オファーが届いています。\n（※16歳契約はルール5ドラフト保護期限が5年後となります）`,
      choices: signChoices16
    });
    if (pick16 && typeof pick16 === "object" && pick16.teamKey) {
      await enterMlbDsl(16, pick16.teamKey, pick16.bonus, `${isDo ? "ドミニカ" : "ベネズエラ"}16歳(国際FA)`);
      return;
    }
  } else {
    await showAlertModal(
      `${countryLabel}（16歳）：契約解禁日・見送り`,
      "16歳の国際FA解禁日での即契約は見送られました…。\n17〜18歳での再挑戦やNPB現地アカデミー、メキシカンリーグ（LMB）経由でのプロ入りを目指します！",
      "今後の進路を選ぶ"
    );
  }

  // 16歳契約漏れ・見送り時のルート選択
  const altLatamChoice = await triggerEvent({
    title: `${countryLabel}（16〜18歳）：再挑戦・進路選択`,
    text: "次のステップを選択してください。",
    choices: [
      { label: "🌎 17〜18歳ショーケースで鍛え直し、MLB国際FAに再挑戦する", value: "retry_17_18" },
      { label: "🇯🇵 NPB球団の現地アカデミー経由でNPB育成選手として入団する", value: "npb_academy" },
      { label: "🇲🇽 メキシカンリーグ（LMB）／ウインターリーグ経由でアピールする", value: "lmb_wl" }
    ]
  });

  if (altLatamChoice === "npb_academy") {
    await enterNpbAcademyIkusei(17);
    return;
  }
  if (altLatamChoice === "lmb_wl") {
    amateur.stage = null;
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    currentPhase = "pro";
    setupProScreenAndBaseState({
      startAge: 17,
      teamKey: "YG",
      salary: 600,
      signBonus: 0,
      trust: 50,
      fanSupport: 40,
      leagueMode: "LMB",
      contractYears: 0,
      draftRank: null
    });
    player.age = 17;
    player.proYear = 0;
    player.startAge16Latam = true;
    if (typeof simulateMexicanLeague === "function") {
      const lmbRes = await simulateMexicanLeague(16);
      if (lmbRes && lmbRes.retired) {
        if (typeof processRetirement === "function") processRetirement();
        if (typeof saveGameState === "function") saveGameState("retired");
        return;
      }
      if (typeof updateUI === "function") updateUI();
      if (typeof saveGameState === "function") saveGameState("pro");
    }
    return;
  }

  // 17〜18歳 MLB国際FA再挑戦
  keys.forEach(k => {
    player.stats[k] = Math.min(100, (player.stats[k] || 40) + (Math.random() < 0.7 ? 3 : 2));
  });
  const ovr18 = keys.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  const signProb18 = Math.max(0.55, Math.min(0.95, 0.50 + (ovr18 - 44) * 0.04));
  if (Math.random() < signProb18) {
    const tk18 = mlbKeysShuffled[0];
    const b18 = Math.max(1000, Math.round((bonusCenter16 * 0.85) / 100) * 100);
    await showAlertModal(
      "🎉 18歳・MLB国際FA契約獲得！",
      `現地ショーケースでの急成長が認められ、${mlbTeamsData[tk18].name}と国際FA契約（契約金${formatMoney(b18)}円）を勝ち取りました！`,
      "DSL／ルーキーリーグへ！"
    );
    await enterMlbDsl(18, tk18, b18, `${isDo ? "ドミニカ" : "ベネズエラ"}18歳(国際FA再挑戦)`);
    return;
  }

  const fallback18 = await triggerEvent({
    title: `${countryLabel}（18歳）：MLB再挑戦も見送り`,
    text: "18歳時点のMLB国際FA契約には至りませんでした。NPB現地アカデミー（育成）または引退を選択してください。",
    choices: [
      { label: "🇯🇵 NPB現地アカデミー経由で育成入団する", value: "npb_academy" },
      { label: "💼 プロ入りを断念し引退する", value: "retire" }
    ]
  });
  if (fallback18 === "npb_academy") {
    await enterNpbAcademyIkusei(18);
    return;
  }
  player.isRetired = true;
  player.age = 18;
  document.getElementById("amateurScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "block";
  processRetirement();
  saveGameState("retired");
}

// ============================================================================
// キューバ（CU）18歳スタート 3分岐ルート
// ============================================================================
async function startCubaCareer() {
  const keys = getStatKeys(player.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  player.age = 18;

  amateur = {
    stage: "CUBA_ORIGIN",
    year: 1,
    hsCountry: "CU",
    scoutPoint: Math.round(ovr),
    hsTitles: [],
    collegeTitles: [],
    corpTitles: [],
    indTitles: [],
    seasonRecords: [],
    backgroundHistory: "キューバ・18歳"
  };

  document.getElementById("createScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "none";
  document.getElementById("amateurScreen").style.display = "block";
  const resetBtnEl = document.getElementById("resetBtn");
  if (resetBtnEl) resetBtnEl.style.display = "block";

  const branchChoice = await triggerEvent({
    title: "🇨🇺 キューバ球界（18歳）：進路の決断",
    text: `キューバの有望株として18歳を迎えました（初期OVR: ${Math.round(ovr)}）。\nキューバならではの3つのキャリアパスから進路を選択してください。`,
    choices: [
      { label: "🤝 ① キューバ野球連盟（INDER）公式派遣：NPBへ入団（派遣中はMLB移籍ロック）", value: "official_dispatch" },
      { label: "🗽 ② 亡命・MLB国際FA挑戦（25歳/プロ6年基準でボーナスプール制限 or 大型メジャーFA分岐）", value: "defection" },
      { label: "🇲🇽 ③ キューバ国内リーグ ➔ メキシカンリーグ（LMB）経由で世界へ挑戦", value: "domestic_lmb" }
    ]
  });

  if (branchChoice === "official_dispatch") {
    const npbKeys = Object.keys(teamsData).sort(() => Math.random() - 0.5);
    const pickKey = npbKeys[0];
    const teamName = (typeof getEraTeamName === "function" ? getEraTeamName(pickKey) : null) || teamsData[pickKey].name;
    const isShihaika = ovr >= 58;
    const initSal = isShihaika ? Math.round((1000 + Math.max(0, ovr - 58) * 180) / 50) * 50 : 380;
    const subPick = isShihaika
      ? await triggerEvent({
        title: "🇨🇺 公式派遣：NPB契約形態",
        text: `キューバ連盟の公式派遣選手として【${teamName}】からオファーが届きました！`,
        choices: [
          { label: `🔥 支配下選手枠で即勝負する（外国人枠 / 年俸${formatMoney(initSal)}円）`, value: "shihaika" },
          { label: "🌱 若手育成枠から日本野球を学ぶ（育成契約 / 年俸380万円）", value: "ikusei" }
        ]
      })
      : "ikusei";
    const asIkusei = subPick !== "shihaika";
    amateur.stage = null;
    amateur.backgroundHistory = `キューバ公式派遣(${asIkusei ? "NPB育成" : "NPB支配下"})`;
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    currentPhase = "pro";

    const keepCu = {
      cuGovDispatch: true,
      cuDefected: false,
      cuOfficialIkuseiStart: asIkusei,
      npbJoinedAsForeign: true,
      challengeMode: Boolean(player.challengeMode),
      challengeTargetId: player.challengeTargetId || null,
      challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
      agentPolicy: player.agentPolicy || "BALANCED",
      hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent)
    };
    setupProScreenAndBaseState({
      startAge: 18,
      teamKey: pickKey,
      salary: asIkusei ? 380 : initSal,
      signBonus: 0,
      trust: asIkusei ? 44 : 56,
      fanSupport: 46,
      leagueMode: "NPB",
      contractYears: 0,
      draftRank: null
    });
    Object.assign(player, keepCu);
    player.isIkusei = asIkusei;
    player.ikuseiType = asIkusei ? "DRAFTED" : "NONE";
    if (asIkusei) player.uniformNumber = 105 + Math.floor(Math.random() * 45);
    recordCareerHighlight(`🇨🇺 キューバ野球連盟公式派遣により${teamName}へ${asIkusei ? "育成" : "支配下"}契約で入団（公式派遣中はMLB移籍不可）。`);
    const glEl = document.getElementById("gameLog");
    if (glEl) {
      glEl.innerHTML = `<div style="background:#f0fff4; border-left:4px solid #38a169; padding:10px; border-radius:6px;"><b>🇨🇺 【キューバ連盟公式派遣→NPB】 ${teamName}</b><br>${asIkusei ? "育成選手としてスタート（公式派遣契約によりNPB在籍中のMLB移籍はロックされます）。MVP／沢村賞獲得で「キューバの至宝」達成！" : "支配下選手として入団（公式派遣契約によりNPB在籍中のMLB移籍はロックされます）。"}</div>`;
    }
    if (typeof updateUI === "function") updateUI();
    if (typeof saveGameState === "function") saveGameState("pro");
    return;
  }

  if (branchChoice === "defection") {
    const defAgeChoice = await triggerEvent({
      title: "🗽 亡命・MLB国際FA：時期の選択",
      text: "亡命してMLB挑戦へ踏み切るタイミングを選択してください。\n\n・18歳即亡命：25歳未満・プロ6年未満のため国際ボーナスプール上限（マイナー契約〜R/1A）の対象となります。\n・25歳・プロ6年経過後亡命：キューバ国内リーグで6年以上プレーし満25歳で亡命すると、国際ボーナス制限対象外となり大型メジャーFA契約が可能です！",
      choices: [
        { label: "⚡ 18歳で即亡命・MLB国際FAへ挑戦する（ボーナスプール制限枠）", value: "early" },
        { label: "🏟️ セリエ・ナシオナルで6年以上プレーし、25歳で亡命して大型メジャーFAを狙う！", value: "mature_25" }
      ]
    });

    const isMature = defAgeChoice === "mature_25";
    let signAge = 18;
    let cubaProYrs = 0;
    if (isMature) {
      signAge = 25;
      cubaProYrs = 7;
      keys.forEach(k => {
        const up = 5 + Math.floor(Math.random() * 6);
        player.stats[k] = Math.min(96, (player.stats[k] || 45) + up);
      });
    }
    const postOvr = keys.reduce((acc, k) => acc + (player.stats?.[k] || 0), 0) / Math.max(1, keys.length);
    const mlbKeys = Object.keys(mlbTeamsData).sort(() => Math.random() - 0.5);
    const tkCu = mlbKeys[0];
    const tmNameCu = mlbTeamsData[tkCu].name;

    amateur.stage = null;
    amateur.backgroundHistory = isMature ? "キューバ亡命(25歳以上大型FA)" : "キューバ亡命(18歳国際FA)";
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    currentPhase = "pro";

    const isRestrictedPool = !isMature; // < 25歳 or < 6年
    const isMajorReady = !isRestrictedPool && postOvr >= 58;
    const bonusCu = isRestrictedPool
      ? Math.max(1800, Math.min(28000, Math.round((2500 + Math.max(0, postOvr - 44) * 1400) / 100) * 100))
      : 0;
    const majSalCu = isMajorReady
      ? Math.max(45000, Math.min(220000, Math.round((45000 + Math.max(0, postOvr - 58) * 12000) / 1000) * 1000))
      : 12000;
    const yrsCu = isMajorReady ? (postOvr >= 66 ? 4 : 2) : 0;

    const keepDef = {
      cuGovDispatch: false,
      cuDefected: true,
      cubaDomesticYears: cubaProYrs,
      challengeMode: Boolean(player.challengeMode),
      challengeTargetId: player.challengeTargetId || null,
      challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
      agentPolicy: player.agentPolicy || "BALANCED",
      hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent)
    };
    setupProScreenAndBaseState({
      startAge: signAge,
      teamKey: tkCu,
      salary: isMajorReady ? majSalCu : (postOvr >= 52 ? 400 : 300),
      signBonus: bonusCu,
      trust: isMajorReady ? 62 : 48,
      fanSupport: isMajorReady ? 58 : 42,
      leagueMode: "MLB",
      contractYears: yrsCu,
      draftRank: null
    });
    Object.assign(player, keepDef);
    player.mlbUnder25Rule = isRestrictedPool;
    player.mlbIsVeteranFA = isMajorReady;
    player.mlbRosterStatus = isMajorReady ? "MAJOR" : "MINORS";
    player.mlbMajorSeasonsCount = isMajorReady ? 1 : 0;
    player.mlbMinorLevel = isMajorReady ? "3A" : (postOvr >= 52 ? "1A" : "R");
    player.mlbYearsAtCurrentLevel = 1;
    player.mlbContractType = isMajorReady ? "MAJOR_GUARANTEED" : (isRestrictedPool ? "UNDER_25_RULE" : "SPLIT_CONTRACT");
    player.mlbMajorSalary = majSalCu;
    player.mlbMinorSalary = isMajorReady ? majSalCu : (postOvr >= 52 ? 400 : 300);
    player.mlbHasReached40Man = isMajorReady;
    player.mlbOptionsRemaining = 3;
    player.mlbOptionsLeft = 3;
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
    player.mlbSameTeamYears = 0;
    player.mlbContractElapsedYears = 0;
    if (typeof updateMLBSplitEffectiveSalary === "function") updateMLBSplitEffectiveSalary();
    if (typeof initMLBAdaptationProfile === "function") initMLBAdaptationProfile();
    recordCareerHighlight(`🗽 キューバから亡命（${signAge}歳）し、MLB ${tmNameCu}と契約（${isMajorReady ? `${yrsCu}年 大型メジャーFA 年俸${formatMoney(majSalCu)}円` : `ボーナスプール枠 ${player.mlbMinorLevel}スタート 契約金${formatMoney(bonusCu)}円`}）。`);
    const glEl = document.getElementById("gameLog");
    if (glEl) {
      glEl.innerHTML = `<div style="background:#1a365d; color:#fff; padding:12px; border-radius:6px; border-left:5px solid #38b2ac;"><b>🗽 【キューバ亡命→MLB】 ${tmNameCu}</b><br>${isMajorReady ? `25歳・国内7年実績クリアにより大型メジャーFA契約（${yrsCu}年・年俸${formatMoney(majSalCu)}円）！` : `25歳未満・プロ6年未満ルール（ボーナスプール枠・契約金${formatMoney(bonusCu)}円）で${player.mlbMinorLevel}スタート！`}</div>`;
    }
    if (typeof updateUI === "function") updateUI();
    if (typeof saveGameState === "function") saveGameState("pro");
    return;
  }

  // ③ 国内・LMB経由ルート
  keys.forEach(k => {
    player.stats[k] = Math.min(95, (player.stats[k] || 42) + 2);
  });
  amateur.stage = null;
  amateur.backgroundHistory = "キューバ国内→LMB";
  document.getElementById("amateurScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "block";
  currentPhase = "pro";
  const keepLmb = {
    cuGovDispatch: false,
    cuDefected: false,
    cubaDomesticYears: 2,
    challengeMode: Boolean(player.challengeMode),
    challengeTargetId: player.challengeTargetId || null,
    challengesUnlocked: Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [],
    agentPolicy: player.agentPolicy || "BALANCED",
    hadNonMoneyAgent: Boolean(player.hadNonMoneyAgent)
  };
  setupProScreenAndBaseState({
    startAge: 20,
    teamKey: "YG",
    salary: 700,
    signBonus: 0,
    trust: 50,
    fanSupport: 40,
    leagueMode: "LMB",
    contractYears: 0,
    draftRank: null
  });
  Object.assign(player, keepLmb);
  player.proYear = 0;
  if (typeof simulateMexicanLeague === "function") {
    const lmbRes = await simulateMexicanLeague(19);
    if (lmbRes && lmbRes.retired) {
      if (typeof processRetirement === "function") processRetirement();
      if (typeof saveGameState === "function") saveGameState("retired");
      return;
    }
  }
  if (typeof updateUI === "function") updateUI();
  if (typeof saveGameState === "function") saveGameState("pro");
}

// ============================================================================
// Ver 4.30: ドラフト前（8〜9月）NPB球団・入団テスト（1次体力→2次実技→指名リスト入り）
// ※1965年以降のNPBルールどおり、合格しても即入団ではなくドラフト指名が必要
// ============================================================================
async function maybeRunPreDraftProEntryTest(originLabel, curAge, scoutPt, stageKey, isEligibleNpb = true) {
  if (!player || !amateur || !isEligibleNpb) return 0;
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  if (hc !== "JP") return 0;
  const pt = Number(scoutPt ?? amateur.scoutPoint ?? 0);
  // スカウト評価C前半以下（42pt以下）かつ27歳以下で出現（C=35〜49pt, D=20〜34pt, E=~19pt）
  if (pt > 42 || curAge > 27) return 0;
  if (!amateur._entryTestTriedStages) amateur._entryTestTriedStages = {};
  if (amateur._entryTestTriedStages[stageKey]) return 0;

  // 調査書が2球団以上届いている場合はテスト案内を出さない（0〜1球団のみ対象）
  const curQ = amateur.draftQuestionnaires;
  if (curQ && Array.isArray(curQ.teams)) {
    const stageStr = String(stageKey || "");
    const isMatchingStage = (stageStr === "HS" && String(curQ.stage || "").startsWith("HS"))
      || (stageStr === "COLLEGE" && String(curQ.stage || "").startsWith("COLLEGE"))
      || (curQ.stage === stageStr);
    if (isMatchingStage && curQ.teams.length > 1) {
      amateur._entryTestTriedStages[stageKey] = true;
      return 0;
    }
  }

  // 出現確率制：独立40% / 大学・社会人22% / 高校12%（毎回確定で出ないように調整）
  const stageStrP = String(stageKey || "");
  const entryTestProb = stageStrP.startsWith("INDIE_") ? 0.40 : (stageStrP === "HS" ? 0.12 : 0.22);
  if (Math.random() >= entryTestProb) {
    amateur._entryTestTriedStages[stageKey] = true;
    return 0;
  }

  const npbKeys = (typeof teamsData !== "undefined" && teamsData) ? Object.keys(teamsData) : ["G"];
  const pickedKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
  const teamObj = (typeof teamsData !== "undefined" && teamsData[pickedKey]) ? teamsData[pickedKey] : { name: "NPB球団" };
  const teamName = (typeof getEraTeamName === "function" ? getEraTeamName(pickedKey) : null) || teamObj.name;

  const applyChoice = await triggerEvent({
    title: `📝 【ドラフト前・8〜9月】${teamName} 入団テストの案内`,
    text: `秋のドラフト会議を前に、${teamName}が実施する入団テスト（1次：基礎体力測定 → 2次：実技テスト）を受験できます。\n\n※実際のNPB規定により、テストに合格しても即入団とはならず「ドラフト指名候補（育成含む）リスト入り」となります（他球団の横取り指名や、結局指名漏れとなる可能性もあります）。`,
    choices: [
      { label: `🔥 ${teamName}の入団テストを受験する（評価UPのチャンス）`, value: "take" },
      { label: "⏭️ 受験せず、そのままドラフト会議へ進む", value: "skip" }
    ]
  });
  amateur._entryTestTriedStages[stageKey] = true;
  if (applyChoice !== "take") return 0;

  const st = player.stats || {};
  const isP = Boolean(player.isPitcher);
  let pass1 = false;
  let stage1Detail = "";
  let pass2 = false;
  let stage2Detail = "";

  if (isP) {
    const vel = Number(st.velocity || 45);
    const ctl = Number(st.control || 40);
    const brk = Number(st.breaking || 40);
    const kmh = Math.round(132 + (vel - 30) * 0.42 + (Math.random() * 4 - 2));
    const longThrow = Math.round(88 + (vel - 30) * 0.55 + (Math.random() * 8 - 4));
    const p1Prob = Math.min(0.88, Math.max(0.18, (kmh >= 145 ? 0.58 : (kmh >= 141 ? 0.36 : 0.18)) + (longThrow >= 100 ? 0.18 : 0) + (player.isGenius ? 0.2 : 0)));
    pass1 = Math.random() < p1Prob;
    stage1Detail = `【1次・基礎体力測定】\n・球速測定：${kmh} km/h\n・遠投：${longThrow} m\n→ ${pass1 ? "✅ 1次テスト通過！（2次・ブルペン実技へ）" : "❌ 1次テスト不合格"}`;

    if (pass1) {
      const p2Prob = Math.min(0.75, Math.max(0.10, ((ctl + brk) / 2 - 30) * 0.012 + (pt >= 35 ? 0.14 : 0.04) + (player.isGenius ? 0.15 : 0)));
      pass2 = Math.random() < p2Prob;
      stage2Detail = `【2次・ブルペン実技テスト】\n・制球力／変化球のキレを首脳陣が視察\n→ ${pass2 ? "🎉 2次テスト合格！ドラフト指名候補リスト入り！" : "❌ 2次テスト落選（評価はわずかに記録）"}`;
    }
  } else {
    const spd = Number(st.speed || 42);
    const arm = Number(st.arm || 42);
    const con = Number(st.contact || 42);
    const pow = Number(st.power || 40);
    const def = Number(st.defense || 40);
    const dash50 = Math.max(5.5, Math.min(7.2, 6.75 - (spd - 30) * 0.022 + (Math.random() * 0.18 - 0.09))).toFixed(2);
    const longThrow = Math.round(85 + (arm - 30) * 0.62 + (Math.random() * 8 - 4));
    const dashOk = parseFloat(dash50) <= 6.20;
    const armOk = longThrow >= 100;
    const p1Prob = Math.min(0.88, Math.max(0.18, 0.20 + (dashOk ? 0.30 : 0) + (armOk ? 0.26 : 0) + (pow >= 52 ? 0.14 : 0) + (player.isGenius ? 0.18 : 0)));
    pass1 = Math.random() < p1Prob;
    stage1Detail = `【1次・基礎体力測定】\n・50m走：${dash50}秒（目安6.20秒以下）\n・遠投：${longThrow} m（目安100m以上）\n→ ${pass1 ? "✅ 1次テスト通過！（2次・実技テストへ）" : "❌ 1次テスト不合格"}`;

    if (pass1) {
      const skillAvg = (con + pow + def) / 3;
      const p2Prob = Math.min(0.75, Math.max(0.10, (skillAvg - 32) * 0.014 + (pt >= 35 ? 0.14 : 0.04) + (player.isGenius ? 0.15 : 0)));
      pass2 = Math.random() < p2Prob;
      stage2Detail = `【2次・実技（フリー打撃＆シートノック）】\n・打球速度・スイング・守備の身のこなしを視察\n→ ${pass2 ? "🎉 2次テスト合格！ドラフト指名候補リスト入り！" : "❌ 2次テスト落選（評価はわずかに記録）"}`;
    }
  }

  let scoutBonus = 0;
  if (pass2) {
    scoutBonus = 8 + Math.floor(Math.random() * 5); // +8〜12pt
    amateur.scoutPoint = (amateur.scoutPoint || 0) + scoutBonus;
    amateur._passedEntryTestTeamKey = pickedKey;
    if (typeof logAmateur === "function") {
      logAmateur(`🎉 【入団テスト合格（${curAge}歳）】 ${teamName}の1・2次テストを突破しドラフト指名候補リスト入り！（評価+${scoutBonus}pt）`);
    }
  } else if (pass1) {
    scoutBonus = 1;
    amateur.scoutPoint = (amateur.scoutPoint || 0) + scoutBonus;
    if (typeof logAmateur === "function") {
      logAmateur(`📝 【入団テスト2次落選（${curAge}歳）】 ${teamName}の1次テストは突破するも2次で落選（評価+1pt）。`);
    }
  } else if (typeof logAmateur === "function") {
    logAmateur(`📝 【入団テスト1次落選（${curAge}歳）】 ${teamName}の1次基礎体力測定で落選。`);
  }

  const resultNote = pass2
    ? `\n\nスカウト評価が +${scoutBonus}pt 上昇しました！\nこれから運命のドラフト会議へ向かいます（${teamName}の指名候補リスト入り。他球団が指名する場合や、指名見送りとなる場合もあります）。`
    : (pass1
      ? "\n\n惜しくも合格には届きませんでしたが、光る素質は記録されました（評価+1pt）。ドラフト会議へ向かいます。"
      : "\n\n今回は不合格となりました。そのままドラフト会議の結果を待ちます。");

  await showAlertModal(
    pass2 ? `🎉 【入団テスト合格】${teamName} 指名候補入り！` : `📝 【入団テスト結果】${teamName}`,
    `${stage1Detail}${stage2Detail ? "\n\n" + stage2Detail : ""}${resultNote}`,
    "📺 本番のドラフト会議へ！"
  );
  return scoutBonus;
}

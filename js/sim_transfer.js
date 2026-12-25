function evaluatePostingPetitionApproval(p = player) {
  const emptyRes = (reason = "") => ({
    approved: false,
    autoApproved: false,
    isEarlyYears: true,
    isUnder25Rule: false,
    tol: 1.0,
    postScore: 0,
    reqThreshold: 78,
    perfLackReason: reason,
    hasCareerTrack: false,
    hasGoodRecentPerf: false,
    canApproveEarly: false,
    canApproveNormal: false
  });
  if (!p) return emptyRes("");
  if (typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(p).hasPosting) {
    return emptyRes("");
  }

  // 1. 制度上のポスティング対象外チェック（海外FA権保有者・外国人選手）
  const ovReqDays = p.faRequirementDays === 580 ? 580 : 1305;
  const ovDays = typeof p.overseasFaDays === "number" ? p.overseasFaDays : (p.faTotalDays || 0);
  if (p.hasOverseasFA || ovDays >= ovReqDays || Boolean(p.hasNpbDomesticForeignExempt)) {
    return emptyRes("すでに海外FA権を保有しているため、ポスティングではなく海外FA権を行使できます");
  }
  if (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "NPB")) {
    return emptyRes("外国人選手はポスティング制度の対象外です");
  }

  const keys = getStatKeys(p.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + ((p.stats && p.stats[k]) || 0), 0) / Math.max(1, keys.length);
  const ovrVal = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : Math.round(avgStat);
  const tProfPost = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(p.teamKey) : { postingTolerance: 1.0 };
  const tol = tProfPost.postingTolerance || 1.0;
  const age = p.age || 25;
  const rule25Post = typeof getMlb25RuleStatus === "function"
    ? getMlb25RuleStatus(p, { forNextSeason: true, includeCurrentSeason: !p._inOffseasonWrap })
    : { isUnder25Rule: (age + 1) < 25 || (p.proYear || 1) < 6, effectiveAge: age + 1, overseasProYears: p.proYear || 1 };
  const proYear = rule25Post.overseasProYears;
  const isEarlyYears = proYear < 6;
  const isUnder25Rule = rule25Post.isUnder25Rule; // MLB 25歳ルール（譲渡金激減）

  // 成績参照（今季一軍成績が一定以上あれば今季、シーズン終了後・リセット後なら直近履歴を使用）
  const c1Now = p.current1 || {};
  const hasCurSample = p.isPitcher
    ? ((c1Now.ipOuts || 0) >= 45 || (c1Now.g || 0) >= 10)
    : (((c1Now.ab || 0) + (c1Now.bb || 0)) >= 60 || (c1Now.g || 0) >= 20);
  const lastHistStats = (Array.isArray(p.history) && p.history.length > 0)
    ? p.history[p.history.length - 1]?.stats1
    : null;
  const evalStats = hasCurSample ? c1Now : (lastHistStats || c1Now);

  const careerBase = p.career1 || {};
  // オフシーズンまとめ(_inOffseasonWrap)中は既にcareer1へ今季分が合算済みのため二重加算しない
  const addCurForCareer = hasCurSample && !p._inOffseasonWrap;
  const totalIpOuts = (careerBase.ipOuts || 0) + (addCurForCareer ? (c1Now.ipOuts || 0) : 0);
  const totalPitchG = (careerBase.g || 0) + (addCurForCareer ? (c1Now.g || 0) : 0);
  const totalHits = (careerBase.h || 0) + (addCurForCareer ? (c1Now.h || 0) : 0);
  const totalBatG = (careerBase.g || 0) + (addCurForCareer ? (c1Now.g || 0) : 0);

  let perfScore = 0;
  let hasCareerTrack = false;
  let hasGoodRecentPerf = false;
  let hasElitePerf = false;
  let perfLackReason = "";

  if (p.isPitcher) {
    const ip = (evalStats.ipOuts || 0) / 3;
    const g = evalStats.g || 0;
    const eraVal = parseFloat(calcPitcherRates(evalStats).era);
    const isReliever = (p.pitcherRole || "SP") !== "SP";
    hasCareerTrack = isUnder25Rule
      ? (totalIpOuts >= 750 || totalPitchG >= 120)
      : (totalIpOuts >= 1500 || totalPitchG >= 220);

    if (!isNaN(eraVal) && (ip >= 30 || g >= 20)) {
      if (eraVal <= 2.00) perfScore += 15;
      else if (eraVal <= 2.50) perfScore += 10;
      else if (eraVal <= 3.00) perfScore += 5;
      else if (eraVal <= 3.50 && ip >= 120) perfScore += 3;
      else if (eraVal >= 3.80) perfScore -= 10;
      if ((evalStats.w || 0) >= 13 || (evalStats.sv || 0) >= 30 || (evalStats.hld || 0) >= 30) perfScore += 4;

      hasGoodRecentPerf = isReliever
        ? (g >= 35 && eraVal <= 2.80)
        : (ip >= 100 && eraVal <= 3.10);
      hasElitePerf = isReliever
        ? (g >= 45 && eraVal <= 1.90)
        : ((ip >= 130 && eraVal <= 2.25) || (isUnder25Rule && ovrVal >= 76 && ip >= 100 && eraVal <= 2.50));
    } else {
      perfScore -= 12;
    }
    if (!hasCareerTrack) perfLackReason = "一軍での通算登板・投球回実績がまだ不足している";
    else if (!hasGoodRecentPerf) perfLackReason = "直近の一軍成績が球団の納得する水準に達していない";
  } else {
    const pa = (evalStats.ab || 0) + (evalStats.bb || 0) + (evalStats.hbp || 0) + (evalStats.sf || 0);
    const rates = calcRates(evalStats);
    const opsVal = parseFloat(rates.ops) || 0;
    const avgVal = parseFloat(rates.avg) || 0;
    hasCareerTrack = isUnder25Rule
      ? (totalHits >= 280 && totalBatG >= 260)
      : (totalHits >= 500 && totalBatG >= 480);

    if (pa >= 120) {
      if (opsVal >= 0.920) perfScore += 15;
      else if (opsVal >= 0.850) perfScore += 10;
      else if (opsVal >= 0.790) perfScore += 5;
      else if (opsVal < 0.700) perfScore -= 10;
      if ((evalStats.hr || 0) >= 28 || avgVal >= 0.315) perfScore += 4;

      hasGoodRecentPerf = pa >= 300 && (opsVal >= 0.800 || avgVal >= 0.290 || (evalStats.hr || 0) >= 22);
      hasElitePerf = pa >= 400 && (opsVal >= 0.900 || (evalStats.hr || 0) >= 32);
    } else {
      perfScore -= 12;
    }
    if (!hasCareerTrack) perfLackReason = "一軍での通算安打・試合数実績がまだ不足している";
    else if (!hasGoodRecentPerf) perfLackReason = "直近の一軍成績が球団の納得する水準に達していない";
  }

  // 2. 球団方針（SB原則不許可 / 巨人・阪神は25歳ルール不可＋長期功労重視）
  const isStrictNoPostingClub = tol <= 0.72; // ソフトバンク等
  const isConservativeClub = tol <= 0.85;    // 巨人・阪神等

  if (isUnder25Rule && tol < 1.15) {
    perfLackReason = "25歳ルール適用下での移籍は譲渡金が極端に少なくなるため、球団方針として容認できません";
  }
  if (isConservativeClub && proYear < 7) {
    perfLackReason = "球団方針としてポスティング容認はプロ7年目以降の主力功労者が目安となっています";
  }
  if (isStrictNoPostingClub && (proYear < 8 || (p.totalTitles || 0) < 2 || (p.japanChampions || 0) < 1)) {
    perfLackReason = "球団方針としてポスティング移籍は原則容認していません（海外FA権取得後の挑戦となります）";
  }

  // 3. 在籍年数・海外FA目前ボーナス＆25歳ルール減点
  const tenureBonus = proYear >= 9 ? 18 : (proYear === 8 ? 11 : (proYear === 7 ? 5 : 0));
  const hasEarlyQual = (Boolean(p.wbcProven) || (p.totalTitles || 0) >= 2) && hasElitePerf;
  const isGenerationalEarlyAce = isUnder25Rule && hasEarlyQual && ovrVal >= 76 && tol >= 1.15;
  const under25Penalty = isUnder25Rule ? (isGenerationalEarlyAce ? -8 : -22) : 0;
  const generationalEarlyBonus = isGenerationalEarlyAce ? 8 : 0;

  const postScore = (p.managerTrust || 50) * 0.30
    + avgStat * 0.42
    + perfScore
    + tenureBonus
    + under25Penalty
    + generationalEarlyBonus
    + (hasCareerTrack ? 6 : -10)
    + Math.min(20, (p.totalTitles || 0) * 5)
    + (p.wbcProven ? 8 : 0)
    + Math.min(12, (p.japanChampions || 0) * 4)
    + (tol - 1.0) * 42;

  // 海外FA目前（プロ8年目以降・原則不許可球団以外）は譲渡金回収インセンティブにより直近成績ラインを緩和
  const isNearFaRecentOk = proYear >= 8 && !isStrictNoPostingClub && hasCareerTrack && (
    p.isPitcher
      ? (((evalStats.ipOuts || 0) / 3) >= 100 && parseFloat(calcPitcherRates(evalStats).era) <= 3.60)
      : ((((evalStats.ab || 0) + (evalStats.bb || 0) + (evalStats.hbp || 0) + (evalStats.sf || 0)) >= 300) && (parseFloat(calcRates(evalStats).ops) || 0) >= 0.740)
  );

  const reqThreshold = isUnder25Rule
    ? 82
    : ((proYear >= 9 && !isStrictNoPostingClub && hasCareerTrack) ? 74 : 78);
  const clubPolicyOk = (!isUnder25Rule || tol >= 1.15)
    && (!isStrictNoPostingClub || (proYear >= 9 && (p.totalTitles || 0) >= 3 && (p.japanChampions || 0) >= 2 && postScore >= 108))
    && (!isConservativeClub || proYear >= 7);

  // 過去タイトル2個以上であっても直近が大きく低迷・低水準の場合は容認を見送る（例：OPS .714・守備難での無条件容認を防止）
  const hasBaselineRecentPerf = p.isPitcher
    ? (((evalStats.ipOuts || 0) / 3) >= 80 && parseFloat(calcPitcherRates(evalStats).era) <= 3.70)
    : ((((evalStats.ab || 0) + (evalStats.bb || 0) + (evalStats.hbp || 0) + (evalStats.sf || 0)) >= 280) && (parseFloat(calcRates(evalStats).ops) || 0) >= 0.740);
  const canApproveEarly = !isUnder25Rule || (hasCareerTrack && hasEarlyQual && hasGoodRecentPerf && ovrVal >= 74);
  const canApproveNormal = isUnder25Rule || (hasCareerTrack && (hasGoodRecentPerf || isNearFaRecentOk || ((p.totalTitles || 0) >= 2 && hasBaselineRecentPerf)));

  const approved = clubPolicyOk && canApproveEarly && canApproveNormal && postScore >= reqThreshold;
  // 自動容認は「33歳未満・MLB未経験・25歳ルール対象外・直近好成績・OVR56以上・スコアに十分な余裕(+8)」の主力のみ
  const autoApproved = approved && !isUnder25Rule && !p.hasPlayedMLB && age < 33 && ovrVal >= 56 && hasGoodRecentPerf && postScore >= (reqThreshold + 8);

  return {
    approved,
    autoApproved,
    isEarlyYears,
    isUnder25Rule,
    tol,
    ovrVal,
    age,
    proYear,
    effectiveAge: rule25Post.effectiveAge,
    overseasProYears: rule25Post.overseasProYears,
    totalIpOuts,
    totalPitchG,
    totalHits,
    totalBatG,
    hasEarlyQual,
    clubPolicyOk,
    isStrictNoPostingClub,
    isConservativeClub,
    postScore,
    reqThreshold,
    perfLackReason,
    hasCareerTrack,
    hasGoodRecentPerf,
    canApproveEarly,
    canApproveNormal
  };
}

function getPostingClubPolicyMeta(tol = 1.0) {
  if (tol <= 0.72) {
    return { label: "厳格（原則不許可）", shortLabel: "厳格", color: "#b91c1c", bg: "#fef2f2", border: "#fca5a5" };
  }
  if (tol <= 0.85) {
    return { label: "保守的（長期功労重視）", shortLabel: "保守的", color: "#b45309", bg: "#fffbeb", border: "#fcd34d" };
  }
  if (tol >= 1.15) {
    return { label: "容認的（挑戦支援）", shortLabel: "容認的", color: "#15803d", bg: "#f0fdf4", border: "#86efac" };
  }
  return { label: "標準", shortLabel: "標準", color: "#1d4ed8", bg: "#eff6ff", border: "#93c5fd" };
}

function buildPostingChecklistData(p = player) {
  if (!p) return null;
  const tProfPost = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(p.teamKey) : { postingTolerance: 1.0 };
  const tol = tProfPost.postingTolerance || 1.0;
  const policyMeta = getPostingClubPolicyMeta(tol);
  const teamName = typeof getTeamInfo === "function" ? (getTeamInfo(p.teamKey).name || "現球団") : "現球団";

  const ovReqDays = p.faRequirementDays === 580 ? 580 : 1305;
  const ovDays = typeof getOverseasFaDays === "function"
    ? getOverseasFaDays()
    : (typeof p.overseasFaDays === "number" ? p.overseasFaDays : (p.faTotalDays || 0));
  const hasOverseasFA = Boolean(p.hasOverseasFA) || ovDays >= ovReqDays || Boolean(p.hasNpbDomesticForeignExempt);
  const isForeignNpb = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "NPB");

  if (p.leagueMode !== "NPB") {
    return null;
  }
  if (typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(p).hasPosting) {
    return null;
  }
  if (p.isIkusei) {
    return {
      applicable: false,
      teamName,
      policyMeta,
      disabledReason: "育成選手は対象外です。支配下登録後にポスティング資格・年数が進行します。",
      items: []
    };
  }
  if (isForeignNpb) {
    return {
      applicable: false,
      teamName,
      policyMeta,
      disabledReason: "外国人枠の選手はポスティング制度の対象外です（契約満了後に海外移籍可）。",
      items: []
    };
  }
  if (hasOverseasFA) {
    return {
      applicable: false,
      teamName,
      policyMeta,
      disabledReason: "すでに海外FA権（または海外FA同等資格）を保有しているため、ポスティング申請は不要です。",
      items: []
    };
  }

  const res = evaluatePostingPetitionApproval(p);
  const age = res.age || p.age || 25;
  const proYear = res.proYear || p.proYear || 1;
  const isOver25RuleOk = !res.isUnder25Rule;
  const effAgeDisp = res.effectiveAge || (age + 1);
  const proYrsDisp = res.overseasProYears != null ? res.overseasProYears : proYear;
  const isPitcher = Boolean(p.isPitcher);
  const careerDetail = isPitcher
    ? `現在 ${(res.totalIpOuts / 3).toFixed(1)}回・${res.totalPitchG}登板（目安: ${res.isUnder25Rule ? "250回または120登板" : "500回または220登板"}）`
    : `現在 ${res.totalHits}安打・${res.totalBatG}試合（目安: ${res.isUnder25Rule ? "280安打＆260試合" : "500安打＆480試合"}）`;
  const recentMet = Boolean(res.hasGoodRecentPerf || (!res.isUnder25Rule && (p.totalTitles || 0) >= 2));
  const recentDetail = res.isUnder25Rule
    ? `直近の主力成績 ＋ 早期特例（WBC実績またはタイトル2回＋OVR74以上: 現在OVR ${res.ovrVal}）`
    : `直近1軍で規定水準の好成績（または通算タイトル2回以上: 現在${p.totalTitles || 0}回）`;

  let clubPolicyDetail = "";
  if (res.isStrictNoPostingClub) {
    clubPolicyDetail = `プロ8年以上(${proYear}/8)・タイトル2回(${p.totalTitles || 0}/2)・日本一1回(${p.japanChampions || 0}/1)・総合評価(${Math.round(res.postScore)}/96)`;
  } else if (res.isConservativeClub) {
    clubPolicyDetail = `プロ7年以上(${proYear}/7)・25歳ルール対象外・総合評価(${Math.round(res.postScore)}/${res.reqThreshold})`;
  } else if (res.isUnder25Rule && tol < 1.15) {
    clubPolicyDetail = `標準方針のため25歳未満・プロ6年未満での容認は原則不可（総合評価 ${Math.round(res.postScore)}/${res.reqThreshold}）`;
  } else {
    clubPolicyDetail = `総合評価 ${Math.round(res.postScore)} / 基準 ${res.reqThreshold}（監督信頼 ${p.managerTrust || 50}・OVR ${res.ovrVal}・タイトル/日本一加点）`;
  }

  const items = [
    {
      label: "25歳以上 ＆ プロ6年以上（25歳ルール回避）",
      met: isOver25RuleOk,
      detail: `翌季 ${effAgeDisp}歳・海外プロ実働${proYrsDisp}年${isOver25RuleOk ? "（大型契約対象）" : (tol >= 1.15 ? "（容認的球団のみ早期特例余地あり）" : "（25歳ルール適用下）")}`
    },
    {
      label: "通算1軍実績",
      met: Boolean(res.hasCareerTrack),
      detail: careerDetail
    },
    {
      label: "直近1軍成績・タイトル実績",
      met: res.isUnder25Rule ? Boolean(res.hasGoodRecentPerf && res.hasEarlyQual && res.ovrVal >= 74) : recentMet,
      detail: recentDetail
    },
    {
      label: "球団方針・総合査定基準",
      met: Boolean(res.clubPolicyOk && res.postScore >= res.reqThreshold),
      detail: clubPolicyDetail
    }
  ];

  return {
    applicable: true,
    teamName,
    policyMeta,
    approved: Boolean(res.approved || p.postingApproved),
    autoApproved: Boolean(res.autoApproved),
    alreadyApprovedFlag: Boolean(p.postingApproved),
    items
  };
}

function renderPostingChecklistHtml(p = player) {
  const data = buildPostingChecklistData(p);
  if (!data) return "";
  const pm = data.policyMeta;
  const badgeHtml = `<span class="posting-policy-badge" style="color:${pm.color}; background:${pm.bg}; border:1px solid ${pm.border};">方針: ${pm.label}</span>`;
  if (!data.applicable) {
    return `<div class="posting-checklist-card">
      <div class="posting-checklist-head"><span>🗽 ${data.teamName} ポスティング容認基準</span>${badgeHtml}</div>
      <div style="font-size:12px; color:#475569; line-height:1.5;">${data.disabledReason}</div>
    </div>`;
  }
  const statusTag = data.alreadyApprovedFlag
    ? `<span style="color:#15803d; font-size:11.5px; font-weight:800;">✅ 球団容認済</span>`
    : (data.approved
      ? `<span style="color:#1d4ed8; font-size:11.5px; font-weight:800;">✨ 容認見込み</span>`
      : `<span style="color:#64748b; font-size:11.5px; font-weight:700;">⏳ 条件確認中</span>`);
  const rowsHtml = data.items.map(it => {
    const icon = it.met ? "✅" : "⬜";
    return `<div class="posting-check-row${it.met ? " is-met" : ""}">
      <span class="posting-check-icon">${icon}</span>
      <div>
        <div style="font-weight:700; color:#0f172a;">${it.label}</div>
        <div style="font-size:11px; color:#475569;">${it.detail}</div>
      </div>
    </div>`;
  }).join("");
  return `<div class="posting-checklist-card">
    <div class="posting-checklist-head">
      <span>🗽 ${data.teamName} ポスティング容認チェックリスト</span>
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">${statusTag}${badgeHtml}</div>
    </div>
    <div class="posting-checklist-rows">${rowsHtml}</div>
  </div>`;
}

async function openTeamPetitionModal(fromReview = false) {
  if ((!fromReview && isProcessing) || player.isRetired) return false;
  if (player.petitionUsedThisYear) {
    await showAlertModal("🗣️ 球団への要望", "今季はすでに球団へ要望（直訴）を行っています。\n次の要望は来季以降に行えます。", "閉じる");
    return false;
  }

  if (!fromReview) isProcessing = true;
  try {
    const choices = [];
    const keys = getStatKeys(player.isPitcher);
    const avgStat = keys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / keys.length;

    if (player.isPitcher && !player.convertedFromPitcher && !player.hiddenBatterProfile && typeof normalizeTwoWayAndConvertFields === "function") {
      normalizeTwoWayAndConvertFields(player);
    }

    if (player.isPitcher) {
      const role = player.pitcherRole || "SP";
      if (role !== "SP") choices.push({ label: "⚾ 先発ローテーションへの転向を直訴する（目安: スタミナ52・信頼度55以上）", value: "role_SP" });
      if (role !== "RP") choices.push({ label: "🛡️ 中継ぎ（セットアッパー）への転向を直訴する（目安: 信頼度48以上）", value: "role_RP" });
      if (role !== "CP") choices.push({ label: "🔥 抑え（守護神）への抜擢・転向を直訴する（目安: 信頼度68・平均能力55以上）", value: "role_CP" });

      const twoWayActivePet = typeof isTwoWayActive === "function" && isTwoWayActive(player);
      const curAgePet = player.age || 25;
      const curCalYearPet = player.calendarYear || 2026;
      const hbpPet = player.hiddenBatterProfile;
      if (!twoWayActivePet
        && !player.convertedFromPitcher
        && player.twoWayStatus !== "PAUSED_PITCH_ONLY"
        && curAgePet <= 27
        && curCalYearPet >= (player.twoWayPetitionCooldownUntilYear || 0)
        && hbpPet
        && (hbpPet.tier === "S" || hbpPet.tier === "A")) {
        choices.push({ label: "⚡ 二刀流への挑戦を直訴する", value: "req_two_way" });
      }
      if (!twoWayActivePet
        && !player.convertedFromPitcher
        && curAgePet >= 20
        && curAgePet <= 28
        && curCalYearPet >= (player.convertOfferCooldownUntilYear || 0)) {
        choices.push({ label: "⚾ 野手への完全転向を直訴する", value: "req_convert_batter" });
      }
      if (twoWayActivePet) {
        choices.push({ label: "🔄 二刀流の終了（投手専念／野手専念）を申し出る", value: "req_end_two_way" });
      }
    } else {
      const curSubs = getSubPositions(player);
      const maxSubSlots = typeof getMaxSubPositionSlots === "function" ? getMaxSubPositionSlots(player) : 3;
      if (curSubs.length < maxSubSlots) {
        choices.push({ label: `🛡️ サブポジション練習の許可を申し出る（現在: ${curSubs.length}/${maxSubSlots}枠・能力低下なし）`, value: "req_subpos" });
      }
      const curBatLabel = player.bats === "L" ? "左打ち" : (player.bats === "S" ? "両打ち" : "右打ち");
      choices.push({ label: `🏏 立つ打席の変更（右打ち／左打ち／両打ち）を直訴する（現在: ${curBatLabel}）`, value: "req_bat_hand" });
      const subTag = (pk) => curSubs.includes(pk) ? " 【サブポジ習得済・承認確実】" : "";
      if (player.throws !== "L" && player.posKey !== "SS") choices.push({ label: `🌟 内野の要・遊撃手（SS）へのコンバートを志願する${subTag("SS")}`, value: "conv_SS" });
      if (player.throws !== "L" && player.posKey !== "2B") choices.push({ label: `⚡ 二遊間・二塁手（2B）へのコンバートを志願する${subTag("2B")}`, value: "conv_2B" });
      if (player.throws !== "L" && player.posKey !== "3B") choices.push({ label: `🔥 ホットコーナー・三塁手（3B）へのコンバートを志願する${subTag("3B")}`, value: "conv_3B" });
      if (player.posKey !== "OF") choices.push({ label: `🏃 出場機会・負担調整のため外野手（OF）へのコンバートを志願する${subTag("OF")}`, value: "conv_OF" });
      if (player.posKey !== "1B") choices.push({ label: `🛡️ 負担軽減のため一塁手（1B）へのコンバートを志願する${subTag("1B")}`, value: "conv_1B" });
      // 指名打者（DH）への固定コンバート要望は廃止
    }

    const ovReqDaysPost = player.faRequirementDays === 580 ? 580 : 1305;
    const ovDaysPost = typeof getOverseasFaDays === "function"
      ? getOverseasFaDays()
      : (typeof player.overseasFaDays === "number" ? player.overseasFaDays : (player.faTotalDays || 0));
    const hasOverseasFaPost = Boolean(player.hasOverseasFA) || ovDaysPost >= ovReqDaysPost || Boolean(player.hasNpbDomesticForeignExempt);
    const isForeignNpbPost = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");
    const _eraAllowsPostingPet = typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting;
    const canRequestPosting = _eraAllowsPostingPet
      && player.leagueMode === "NPB"
      && player.proYear >= 4
      && !hasOverseasFaPost
      && !isForeignNpbPost
      && (fromReview ? player.contractYearsLeft <= 1 : player.contractYearsLeft === 0)
      && !player.postingApproved;
    if (canRequestPosting) {
      choices.push({ label: "🗽 今オフのポスティングによるMLB挑戦容認を直訴する", value: "req_posting" });
    }

    const curLgPet = player.leagueMode;
    const isKboMilServingPet = typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR"
      && (player.militaryStatus === "SANGMU" || player.militaryStatus === "ACTIVE_DUTY");
    const c1Pet = player.current1 || {};
    const lastHistPet = (Array.isArray(player.history) && player.history.length > 0)
      ? player.history[player.history.length - 1]?.stats1
      : null;
    const evalPetStats = (!fromReview && (c1Pet.teamG || 0) === 0 && lastHistPet) ? lastHistPet : c1Pet;
    let limitedFirstTeamPet = false;
    if (player.isPitcher) {
      const isStarterPet = (player.pitcherRole || "SP") === "SP";
      limitedFirstTeamPet = isStarterPet
        ? ((evalPetStats.ipOuts || 0) < 390)
        : ((evalPetStats.g || 0) < 42);
    } else {
      const paPet = (evalPetStats.ab || 0) + (evalPetStats.bb || 0) + (evalPetStats.hbp || 0) + (evalPetStats.sf || 0);
      limitedFirstTeamPet = (evalPetStats.g || 0) < 110 || paPet < 380;
    }
    const hasHeavyPositionBlockPet = (player.rivalRating || 54) >= 64;
    const canRequestTrade = ["NPB", "KBO", "CPBL"].includes(curLgPet)
      && !player.isIkusei
      && !isKboMilServingPet
      && (fromReview || (player.contractYearsLeft || 0) <= 1)
      && (player.proYear || 1) >= 2
      && limitedFirstTeamPet
      && ((player.managerTrust ?? 50) < 75 || hasHeavyPositionBlockPet)
      && !player.tradeRequested;
    if (canRequestTrade) {
      choices.push({ label: "🔄 出場機会を求めてトレードを直訴する", value: "req_trade" });
    }

    choices.push({ label: "💬 今回は要望を見送る（消費しない）", value: null });

    const basePetText = "監督や球団フロントに対し、来季のポジション・起用法や進路について直訴します。\n※希望ポジションの守備適性や監督信頼度によって、監督が許可するか判断します。";
    const checklistHtmlPet = canRequestPosting && typeof renderPostingChecklistHtml === "function"
      ? renderPostingChecklistHtml(player)
      : "";
    const action = await triggerEvent({
      title: "🗣️ 球団・監督への直訴（年1回）",
      text: basePetText,
      html: checklistHtmlPet
        ? `<div style="font-size:13px; line-height:1.55; color:#1e293b;">監督や球団フロントに対し、来季のポジション・起用法や進路について直訴します。<br><span style="font-size:12px; color:#64748b;">※希望ポジションの守備適性や監督信頼度によって、監督が許可するか判断します。</span></div>${checklistHtmlPet}`
        : null,
      choices
    });

    if (!action) return false;
    let resTitle = "🗣️ 球団への要望結果";
    let resMsg = "";

    if (action === "req_subpos") {
      const curSubs = getSubPositions(player);
      const s = player.stats;
      const leftThrowBlocked = player.throws === "L" ? ["C", "2B", "3B", "SS"] : [];
      const subOrder = ["2B", "3B", "SS", "OF", "1B", "C"].filter(k => k !== player.posKey && !curSubs.includes(k) && !leftThrowBlocked.includes(k));
      const subPosRules = {
        SS: {
          desc: "遊撃手（SS）｜目安: 守備56・走力48・肩力48以上",
          check: (b) => s.defense + b >= 56 && s.speed + b >= 48 && s.arm + b >= 48,
          rejectTxt: "「ショートはサブポジであっても高い守備範囲・走力・肩力が必要だ（目安：守備56・走力48・肩力48以上）。まずは基礎守備を磨いてくれ」と却下されました。"
        },
        "2B": {
          desc: "二塁手（2B）｜目安: 守備50・走力45以上",
          check: (b) => s.defense + b >= 50 && s.speed + b >= 45,
          rejectTxt: "「セカンドのサブポジを任せるには、もう少し守備とフットワークが必要だ（目安：守備50・走力45以上）」と却下されました。"
        },
        "3B": {
          desc: "三塁手（3B）｜目安: 肩力48・守備42以上",
          check: (b) => s.arm + b >= 48 && s.defense + b >= 42,
          rejectTxt: "「サードを兼任するには強い肩と打球反応が求められる（目安：肩力48・守備42以上）」と却下されました。"
        },
        OF: {
          desc: "外野手（OF）｜目安: 走力44・守備38以上",
          check: (b) => s.speed + b >= 44 && s.defense + b >= 38,
          rejectTxt: "「外野を兼任するには最低限の走力と守備力が必要だ（目安：走力44・守備38以上）」と却下されました。"
        },
        "1B": {
          desc: "一塁手（1B）｜目安: 守備34以上",
          check: (b) => s.defense + b >= 34,
          rejectTxt: "「まずは現在のポジションの練習に集中してほしい」と却下されました。"
        },
        C: {
          desc: "捕手（C）｜目安: 肩力58・守備56以上",
          check: (b) => s.arm + b >= 58 && s.defense + b >= 56,
          rejectTxt: "「捕手のサブポジは強肩と高い守備力（目安：肩力58・守備56以上）がないと危険だ」と却下されました。"
        }
      };
      const subChoices = subOrder.map(k => ({
        label: `🛡️ 【サブポジ追加】${subPosRules[k]?.desc || posData[k].name}`,
        value: k
      }));
      subChoices.push({ label: "💬 やっぱり見送る（直訴権を消費しない）", value: null });

      const subTarget = await triggerEvent({
        title: "🛡️ サブポジション練習の許可申請",
        text: `本職の【${player.posName}】を維持したまま、出場機会の拡大や緊急時のバックアップに備えてサブポジションを習得します（能力低下なし・守備35+:1枠 / 50+:2枠 / 65+:3枠）。\nどのポジションのサブポジ練習を申し出ますか？\n（現在の守備:${s.defense} / 走力:${s.speed} / 肩力:${s.arm}）`,
        choices: subChoices
      });
      if (!subTarget) return false;

      player.petitionUsedThisYear = true;
      const trust = player.managerTrust || 50;
      const trustBonus = trust >= 70 ? 4 : (trust >= 55 ? 2 : 0);
      const subRule = subPosRules[subTarget];
      const subOk = subRule ? subRule.check(trustBonus) : false;
      const rejectTxt = subRule ? subRule.rejectTxt : "";

      if (subOk) {
        if (!Array.isArray(player.subPositions)) player.subPositions = [];
        if (!player.subPositions.includes(subTarget)) player.subPositions.push(subTarget);
        const subName = posData[subTarget]?.name || subTarget;
        player.managerTrust = Math.min(100, (player.managerTrust || 50) + 3);
        recordCareerHighlight(`🛡️ 直訴によりサブポジション【${subName}】を習得（${formatPlayerPosWithSub(player)}）。`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`直訴によりサブポジ【${subName}】を習得`, { priority: "A", type: "promotion" });
        }
        resTitle = "✨ サブポジション練習が許可されました！";
        resMsg = `監督があなたの意欲と守備適性を認め、サブポジションとして【${subName}】の兼任起用を許可しました！\n（現在: ${formatPlayerPosWithSub(player)} / 能力低下なし・1軍起用幅＆ベンチ定着率UP！）`;
      } else {
        resTitle = "❌ サブポジション申請は却下されました";
        resMsg = rejectTxt;
      }
    } else if (action === "req_bat_hand") {
      const curBat = player.bats || "R";
      const batLabelMap = { R: "右打ち", L: "左打ち", S: "両打ち（スイッチヒッター）" };
      const batIconMap = { R: "➡️", L: "⬅️", S: "🔄" };
      const batChoices = [];
      if (curBat !== "R") batChoices.push({ label: "➡️ 右打ちへ変更する（対左投手への対応力UP / 1年目適応期間あり）", value: "R" });
      if (curBat !== "L") batChoices.push({ label: "⬅️ 左打ちへ変更する（安打率・出塁率UP＆併殺減 / 1年目適応期間あり）", value: "L" });
      if (curBat !== "S") batChoices.push({ label: "🔄 両打ち（スイッチヒッター）へ変更する（成績ブレ幅縮小 / 1年目適応期間あり）", value: "S" });
      batChoices.push({ label: "💬 やっぱり見送る（直訴権を消費しない）", value: null });

      const targetBat = await triggerEvent({
        title: "🏏 立つ打席の変更を直訴",
        text: `現在の打席は【${batLabelMap[curBat] || "右打ち"}】です。\n変更したい打席を選択してください。\n（※変更1年目は適応期間として打撃成績がやや伸び悩むことがあります）`,
        choices: batChoices
      });
      if (!targetBat) return false;

      player.petitionUsedThisYear = true;
      player.bats = targetBat;
      player.batHand = targetBat;
      player.batsChangedCareer = true;
      player.formSwitchAdaptYears = 1;
      const fromLbl = batLabelMap[curBat] || "右打ち";
      const toLbl = batLabelMap[targetBat] || targetBat;
      const toIcon = batIconMap[targetBat] || "🏏";
      recordCareerHighlight(`${toIcon} 直訴により${fromLbl}から${toLbl}へ打席変更。`);
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`直訴により${toLbl}へ打席変更`, { priority: "A", type: "promotion" });
      }
      resTitle = `${toIcon} 打席変更が承認されました！`;
      resMsg = `監督・打撃コーチの了承を得て、${fromLbl}から【${toLbl}】への転向が決定しました！\n（※来季1年間は適応期間となります）`;
    } else if (action === "req_end_two_way") {
      const targetPosKeyEnd = (player.batPosKey && player.batPosKey !== "DH")
        ? player.batPosKey
        : ((player.hiddenBatterProfile && player.hiddenBatterProfile.preferredPosKey) || "OF");
      const targetPosNameEnd = (typeof posData !== "undefined" && posData[targetPosKeyEnd] && !posData[targetPosKeyEnd].isPitcher)
        ? posData[targetPosKeyEnd].name
        : "外野手";
      const endMode = await triggerEvent({
        title: "🔄 二刀流の終了（専念切替）の申し出",
        text: `現在の二刀流登録を終了し、投手専念または野手（${targetPosNameEnd}）専念へ切り替えることを球団・監督へ申し出ます。\nどちらの道へ専念しますか？\n（※野手専念への完全転向は元に戻せません）`,
        choices: [
          { label: "⚾ 投手専念へ切り替える", value: "pitch_only" },
          { label: `🏏 野手専念へ完全転向する（${targetPosNameEnd}）`, value: "batter_only" },
          { label: "💬 やっぱり見送る（直訴権を消費しない）", value: null }
        ]
      });
      if (!endMode) return false;

      player.petitionUsedThisYear = true;
      if (endMode === "pitch_only") {
        player.isTwoWay = false;
        player.twoWayStatus = "PAUSED_PITCH_ONLY";
        recordCareerHighlight("⚾ 二刀流を終了し、投手専念への切り替えを決断。");
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight("二刀流を終了し投手専念へ切替", { priority: "S", type: "normal" });
        }
        resTitle = "⚾ 投手専念への切り替えが決定";
        resMsg = "球団・監督との話し合いの末、二刀流登録を終了し【投手専念】としてマウンドに集中することが決定しました。";
      } else {
        if (fromReview) {
          player._pendingConvertToBatter = { reason: "TWO_WAY_TO_BATTER", posKey: targetPosKeyEnd };
        } else if (typeof convertPitcherToBatter === "function") {
          convertPitcherToBatter(player, { reason: "TWO_WAY_TO_BATTER", posKey: targetPosKeyEnd });
        }
        const finalPosNameEnd = (!fromReview && player.posName) ? player.posName : targetPosNameEnd;
        recordCareerHighlight(`🔄 二刀流を終了し、野手（${finalPosNameEnd}）専念へ完全転向！`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`二刀流を終了し野手（${finalPosNameEnd}）へ完全転向`, { priority: "S", type: "promotion" });
        }
        resTitle = `🏏 野手（${finalPosNameEnd}）専念への完全転向が決定！`;
        resMsg = fromReview
          ? `球団・監督の了承を得て、二刀流を終了し来季から【${finalPosNameEnd}】専念へ完全転向することが決定しました！（今季オフの契約処理完了後に野手登録へ切り替わります）`
          : `球団・監督の了承を得て、二刀流を終了し【${finalPosNameEnd}】専念への完全転向が決定しました！これまで培ってきた打撃力を武器に新たな戦いが始まります。`;
      }
    } else {
      player.petitionUsedThisYear = true;
    }

    if (action.startsWith("conv_")) {
      const targetPos = action.replace("conv_", "");
      const newPosData = posData[targetPos];
      const s = player.stats;
      const trust = player.managerTrust || 50;
      const alreadyHasSubPos = getSubPositions(player).includes(targetPos);
      let ok = false;
      let approveReason = "";
      let rejectReason = "";

      if (targetPos === "SS") {
        // 遊撃手は最難関：高い守備力・走力・肩力＋信頼度が必要（ベテラン期は厳しい）
        let prob = 0.08;
        if (s.defense >= 65 && s.speed >= 55 && s.arm >= 55) prob += 0.42;
        else if (s.defense >= 58 && s.speed >= 50 && s.arm >= 50) prob += 0.20;
        if (s.defense >= 75) prob += 0.25;
        if (trust >= 65) prob += 0.18;
        else if (trust < 45) prob -= 0.15;
        if (player.age >= 33) prob -= 0.30;
        if (s.defense < 52 || s.speed < 45) prob = 0.03;
        ok = Math.random() < Math.max(0.03, Math.min(0.95, prob));
        approveReason = `「お前の守備範囲と肩ならショートを任せられる！来季は内野の要としてチームを引っ張ってくれ」と監督が快諾しました！`;
        rejectReason = s.defense < 62 || s.speed < 52 || s.arm < 52
          ? `「遊撃手はチームで最も高度な守備範囲と強肩が求められる。今の守備力・走力では厳しいな」と監督から却下されました。`
          : (player.age >= 33
            ? `「年齢的な負担を考えると、今からショートへの転向はリスクが大きすぎる」と監督に諭され見送りとなりました。`
            : `「現在の内野陣の編成を考えると、今はまだ${player.posName}で力を発揮してほしい」と監督から却下されました。`);
      } else if (targetPos === "2B") {
        // 二塁手：高い守備力・走力＋信頼度
        let prob = 0.12;
        if (s.defense >= 58 && s.speed >= 50) prob += 0.45;
        else if (s.defense >= 50 && s.speed >= 45) prob += 0.22;
        if (s.defense >= 70) prob += 0.20;
        if (trust >= 60) prob += 0.18;
        if (player.age >= 35) prob -= 0.25;
        if (s.defense < 46) prob = 0.05;
        ok = Math.random() < Math.max(0.05, Math.min(0.95, prob));
        approveReason = `「軽快なフットワークとグラブ捌きを買った！来季はセカンドとして二遊間を固めてくれ！」と監督の許可が下りました！`;
        rejectReason = s.defense < 55 || s.speed < 48
          ? `「二塁手は併殺処理や広い守備範囲が必要だ。もう少し守備とフットワークを磨いてからだ」と監督に却下されました。`
          : `「チーム編成の都合上、今は${player.posName}を守ってほしい」と監督に諭され見送りとなりました。`;
      } else if (targetPos === "3B") {
        // 三塁手：強肩・一定の守備力＋打力
        let prob = 0.18;
        if (s.arm >= 55 && s.defense >= 48) prob += 0.42;
        else if (s.arm >= 48 && s.defense >= 42) prob += 0.22;
        if (s.power >= 65 || s.contact >= 65) prob += 0.18;
        if (trust >= 58) prob += 0.18;
        if (s.arm < 42 || s.defense < 38) prob = 0.08;
        ok = Math.random() < Math.max(0.08, Math.min(0.95, prob));
        approveReason = `「ホットコーナーを任せよう！その肩と打力でサードの定位置を掴み取ってくれ！」と監督が承認しました！`;
        rejectReason = s.arm < 52 || s.defense < 45
          ? `「サードは強烈な打球への反応と一塁への強肩が不可欠だ。今の守備・肩ではまだ任せられない」と監督から却下されました。`
          : `「今のチームバランスを考えると、まだ${player.posName}として出場してほしい」と監督に却下されました。`;
      } else if (targetPos === "OF") {
        let prob = 0.30;
        if (s.speed >= 48) prob += 0.25;
        if (trust >= 52 || player.age >= 28) prob += 0.28;
        ok = Math.random() < Math.max(0.15, Math.min(0.95, prob));
        approveReason = `「出場機会と負担のバランスを考え、外野へのコンバートを認めよう！」と監督が承認しました！`;
        rejectReason = `「外野の層や現在の起用方針を考えると、今はまだ${player.posName}としてチームを支えてほしい」と監督に諭されました。`;
      } else if (targetPos === "1B") {
        let prob = 0.38;
        if (trust >= 48 || player.age >= 28 || s.power >= 58) prob += 0.40;
        ok = Math.random() < Math.max(0.20, Math.min(0.95, prob));
        approveReason = `「守備負担を減らして打撃に集中してくれ！一塁へのコンバートを許可する」と監督が承認しました！`;
        rejectReason = `「今はまだ${player.posName}の守備力をチームが必要としている」と監督に諭され見送りとなりました。`;
      }

      if (alreadyHasSubPos) {
        ok = true;
        approveReason = `「すでにサブポジションとして【${newPosData.name}】の動きは完璧に掴んでいるな！来季からは本職として定位置を任せるぞ！」と監督が即座に快諾しました！`;
      }

      if (ok) {
        const oldPosKey = player.posKey;
        const oldName = player.posName;
        player.posKey = targetPos;
        player.posName = newPosData.name;
        player.posUzrAdj = newPosData.uzrAdj;
        player.rivalRating = generateRivalRating(player.leagueMode === "MLB");
        const convRes = applyPositionConversionEffect(oldPosKey, targetPos);
        const tlConvTierTr = convRes ? (convRes.tier === "FAIL" ? "適応に苦戦" : convRes.tierLabel) : "";
        recordCareerHighlight(`🔁 直訴により${oldName}から${player.posName}へコンバート${tlConvTierTr ? `（${tlConvTierTr}）` : ""}。`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`直訴により${player.posName}へコンバート`, { priority: "A", type: "promotion" });
        }
        const convNote = convRes ? `\n【適応結果：${convRes.tierLabel}】 ${convRes.text}` : "";
        resTitle = convRes && convRes.tier === "GREAT"
          ? "🌟 コンバート大成功！"
          : (convRes && convRes.tier === "FAIL" ? "💦 コンバートは許可されたが適応に苦戦…" : "✨ 監督がコンバートを許可しました！");
        resMsg = `【${oldName}】→【${player.posName}】への転向が決定！\n${approveReason}${convNote}`;
      } else {
        resTitle = "❌ 監督に却下されました";
        resMsg = rejectReason;
      }
    } else if (action.startsWith("role_")) {
      const targetRole = action.replace("role_", "");
      const newPosData = posData[targetRole];
      let ok = false;
      const roundedAvgStat = Math.round(avgStat);
      if (targetRole === "SP") ok = (player.stats.stamina >= 52 && player.managerTrust >= 55) || Math.random() < 0.30;
      else if (targetRole === "CP") {
        const mlbCpPet = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player) : null;
        ok = (mlbCpPet && mlbCpPet.isProvenMlbCloser)
          ? ((player.managerTrust >= 52 && roundedAvgStat >= 45) || Math.random() < 0.70)
          : ((player.managerTrust >= 68 && roundedAvgStat >= 55) || Math.random() < 0.25);
      }
      else ok = player.managerTrust >= 48 || Math.random() < 0.65;

      if (ok) {
        const oldRole = player.pitcherRole || "SP";
        const oldName = player.posName;
        player.pitcherRole = targetRole;
        player.posKey = targetRole;
        player.posName = newPosData.name;
        player.rivalRating = generateRivalRating(player.leagueMode === "MLB");
        const roleRes = applyPitcherRoleConversionEffect(oldRole, targetRole);
        const tlRoleTierTr = roleRes ? (roleRes.tier === "FAIL" ? "適応に苦戦" : roleRes.tierLabel) : "";
        recordCareerHighlight(`⚾ 直訴により${oldName}から${player.posName}へ役割転向${tlRoleTierTr ? `（${tlRoleTierTr}）` : ""}。`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`直訴により${player.posName}へ役割転向`, { priority: "A", type: "promotion" });
        }
        const roleNote = roleRes ? `\n【転向結果：${roleRes.tierLabel}】 ${roleRes.text}` : "";
        resTitle = roleRes && roleRes.tier === "GREAT"
          ? "🌟 役割転向 大成功！"
          : (roleRes && roleRes.tier === "FAIL" ? "💦 役割転向は実現したが適応に苦戦…" : "✨ 起用要望が通りました！");
        resMsg = `首脳陣が意向を汲み取り、【${oldName}】から【${player.posName}】としての起用が決定しました！${roleNote}`;
      } else {
        resTitle = "❌ 要望は認められませんでした";
        const roleHint = targetRole === "SP"
          ? `\n（目安: スタミナ52・監督信頼度55以上 / 現在: スタミナ${Math.round(player.stats.stamina || 0)}・信頼度${Math.round(player.managerTrust || 0)}）`
          : (targetRole === "CP"
            ? `\n（目安: 監督信頼度68・平均能力55以上 / 現在: 信頼度${Math.round(player.managerTrust || 0)}・平均能力${Math.round(avgStat)}）`
            : `\n（目安: 監督信頼度48以上 / 現在: 信頼度${Math.round(player.managerTrust || 0)}）`);
        resMsg = `「現在のチーム編成と適性を考えると、もう少し今の役割で結果を出してほしい」と却下されました。${roleHint}`;
      }
    } else if (action === "req_two_way") {
      if (!player.hiddenBatterProfile && typeof generateHiddenBatterProfile === "function") {
        player.hiddenBatterProfile = generateHiddenBatterProfile(player);
      }
      const twProf = player.hiddenBatterProfile;
      const twTier = twProf ? twProf.tier : "D";
      const twAge = player.age || 25;
      const twTrust = player.managerTrust ?? 50;
      let twProb = 0;
      if (twTier === "S" && twAge <= 25) {
        twProb = twTrust >= 70 ? 0.90 : 0.75;
      } else if (twTier === "S" && twAge >= 26 && twAge <= 27) {
        twProb = twTrust >= 75 ? 0.65 : 0.45;
      } else if (twTier === "A" && twAge <= 25 && twTrust >= 68) {
        twProb = twTrust >= 80 ? 0.60 : 0.40;
      }
      const twApproved = twProb > 0 && Math.random() < twProb;
      if (twProf) twProf.revealed = true;

      if (twApproved) {
        if (typeof activateMidCareerTwoWay === "function") {
          activateMidCareerTwoWay(player, { origin: "MID_CAREER_PETITION" });
        }
        const batPosNameTw = (typeof posData !== "undefined" && posData[player.batPosKey]) ? posData[player.batPosKey].name : "外野手";
        recordCareerHighlight(`⚡ 球団フロントへの直訴が認められ、途中からの二刀流（投手＆${batPosNameTw}）に挑戦決定！`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight("直訴により途中からの二刀流挑戦が決定", { priority: "S", type: "promotion" });
        }
        resTitle = "⚡ 二刀流への挑戦が正式承認されました！";
        resMsg = `球団フロントと監督があなたの非凡な打撃センスを認め、異例の【途中からの二刀流挑戦】（野手起用目安：${batPosNameTw}）を正式に承認しました！\nマウンドと打席の双方で新たな伝説を切り拓きます。`;
      } else {
        player.twoWayPetitionCooldownUntilYear = (player.calendarYear || 2026) + 2;
        resTitle = "❌ 二刀流挑戦の直訴は却下されました";
        const twRejectDetail = (twTier === "A" && twAge <= 25 && twTrust < 68)
          ? "「打撃センス自体は評価されたが、まずは投手として監督・首脳陣の信頼を勝ち取ることに専念せよ」"
          : (twTier === "A" && twAge > 25)
            ? "「打撃センス自体は評価されたが、この年齢から二刀流を両立させるリスクは大きすぎる。まずは投手に専念せよ」"
            : "「打撃センス自体は評価されたが、投手としての負担とチーム編成を考えると今は認められない。まずは投手に専念せよ」";
        resMsg = `${twRejectDetail}と球団フロント・監督から諭され、見送りとなりました。\n（※再直訴は2年後から可能になります）`;
      }
    } else if (action === "req_convert_batter") {
      if (!player.hiddenBatterProfile && typeof generateHiddenBatterProfile === "function") {
        player.hiddenBatterProfile = generateHiddenBatterProfile(player);
      }
      const convProf = player.hiddenBatterProfile;
      const convTier = convProf ? convProf.tier : "D";
      const tierProbMap = { S: 0.92, A: 0.78, B: 0.55, C: 0.30, D: 0.08 };
      let convProb = tierProbMap[convTier] ?? 0.08;

      const isFarmStalledPet = (player.proYear || 1) >= 2
        && (evalPetStats.g || 0) < 10
        && ((player.current2?.g || 0) >= 5 || (player.career1?.g || 0) < 15);
      const hasArmInjuryHistPet = Boolean(
        (player.tjSurgeryCount || 0) > 0
        || player.hadMajorInjuryForComeback
        || player._offseasonSurgeryApplied
        || player.hasSevereInjurySequela
        || (Array.isArray(player.seasonInjuryNames) && player.seasonInjuryNames.some(n => /肩|肘|トミー|UCL|関節唇/.test(String(n || ""))))
      );
      if (isFarmStalledPet || player.isIkusei || hasArmInjuryHistPet) {
        convProb = Math.min(0.98, convProb + 0.18);
      }
      if (convProf) convProf.revealed = true;

      const convApproved = Math.random() < convProb;
      if (convApproved) {
        const targetPosKeyConv = (convProf && convProf.preferredPosKey) || "OF";
        const targetPosNameConv = (typeof posData !== "undefined" && posData[targetPosKeyConv] && !posData[targetPosKeyConv].isPitcher)
          ? posData[targetPosKeyConv].name
          : "外野手";
        if (fromReview) {
          player._pendingConvertToBatter = { reason: "PETITION", posKey: targetPosKeyConv };
        } else if (typeof convertPitcherToBatter === "function") {
          convertPitcherToBatter(player, { reason: "PETITION", posKey: targetPosKeyConv });
        }
        const finalPosNameConv = (!fromReview && player.posName) ? player.posName : targetPosNameConv;
        recordCareerHighlight(`🔄 投手から野手（${finalPosNameConv}）へ完全転向！`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`投手から野手（${finalPosNameConv}）へ完全転向`, { priority: "S", type: "promotion" });
        }
        resTitle = `⚾ 野手（${finalPosNameConv}）への完全転向が承認されました！`;
        resMsg = fromReview
          ? `球団・首脳陣があなたの野手としての可能性と覚悟を認め、来季から【${finalPosNameConv}】へ完全転向することが決定しました！（今季オフの契約処理完了後に野手登録へ切り替わります）`
          : `球団・首脳陣があなたの野手としての可能性と覚悟を認め、投手から【${finalPosNameConv}】への完全転向が決定しました！過去の投手実績を胸に、野手として新たなキャリアを切り拓きます。`;
      } else {
        player.convertOfferCooldownUntilYear = (player.calendarYear || 2026) + 2;
        resTitle = "❌ 野手転向の直訴は却下されました";
        resMsg = "「投手としての可能性をまだ諦める段階ではない。今はマウンドで結果を残すことに集中してほしい」と球団・監督から引き留められ、転向は見送りとなりました。\n（※再直訴は2年後から可能になります）";
      }
    } else if (action === "req_posting" && (typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting)) {
      const postRes = evaluatePostingPetitionApproval(player);
      const tol = postRes.tol;
      const isEarlyYears = postRes.isEarlyYears;
      const perfLackReason = postRes.perfLackReason;

      if (postRes.approved) {
        player.postingApproved = true;
        delete player._postingPetitionRejectedYear;
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight("直訴によりポスティング移籍容認の確約を獲得", { priority: "A", type: "promotion" });
        }
        resTitle = "✨ ポスティング挑戦の確約を獲得！";
        const rule25Warn = typeof getMlb25RuleStatus === "function"
          ? getMlb25RuleStatus(player, { forNextSeason: true, includeCurrentSeason: true })
          : { isUnder25Rule: ((player.age || 25) + 1) < 25 || (player.proYear || 1) < 6 };
        const under25Warn = rule25Warn.isUnder25Rule
          ? "\n\n※なお、あなたは移籍翌季時点で25歳未満または海外プロ実働6年未満のためMLBの「25歳ルール（国際ボーナスプール制限）」が適用され、初年度はマイナー契約からのスタートになります。"
          : "";
        resMsg = `球団フロント（ポスティング姿勢: ${tol >= 1.15 ? "寛容" : (tol <= 0.85 ? "慎重" : "標準")}）がこれまでの成績と貢献を評価し、「今季終了後のポスティングによるMLB挑戦を容認する」と約束してくれました！${under25Warn}`;
      } else {
        player._postingPetitionRejectedYear = player.calendarYear;
        resTitle = "❌ ポスティング容認は保留・却下";
        const reasonDetail = perfLackReason ? `（${perfLackReason}）` : "";
        resMsg = isEarlyYears
          ? `「まだプロ${player.proYear}年目。まずは日本で圧倒的な一軍成績やタイトル・WBC実績を残してから話し合おう」と諭され、早期容認は得られませんでした${reasonDetail}。`
          : `「${tol <= 0.85 ? "球団として簡単には認められない。" : ""}まだ一軍での十分な実績・結果やチームへの貢献が足りない」と引き留めに遭い、容認は得られませんでした${reasonDetail}。`;
      }
    } else if (action === "req_trade") {
      const trPool = player.leagueMode === "NPB"
        ? teamsData
        : (player.leagueMode === "KBO" ? kboTeamsData : cpblTeamsData);
      const availTrKeys = Object.keys(trPool || {}).filter(k => k !== player.teamKey);
      const trRoll = Math.random();
      if (availTrKeys.length > 0 && trRoll < 0.15) {
        const newTrKey = availTrKeys[Math.floor(Math.random() * availTrKeys.length)];
        const oldTrName = trPool[player.teamKey]?.name || getTeamInfo(player.teamKey).name || "現球団";
        const newTrName = trPool[newTrKey]?.name || "新球団";
        const isMidSeasonPet = !fromReview && (player.current1?.teamG || 0) > 0;
        if (isMidSeasonPet && typeof recordMidSeasonTransferStint === "function") {
          recordMidSeasonTransferStint(player.teamKey, player.leagueMode, "トレード");
        }
        player.teamKey = newTrKey;
        player.tradeRequested = false;
        if (player.leagueMode === "NPB" && isMidSeasonPet) {
          player.tradedToNpbBeforeJulyThisYear = true;
        }
        if (fromReview) {
          player._tradedViaPetitionThisOffseason = true;
        }
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: newTrKey,
          leagueMode: player.leagueMode,
          isIkusei: Boolean(player.isIkusei),
          isForeign: typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player.leagueMode) : false,
          isMajorMove: false
        });
        recordPlayerTeamMove(true, Boolean(fromReview));
        player.rivalRating = generateRivalRating(false);
        player.managerTrust = 58;
        recordCareerHighlight(`🔄 出場機会を求めてトレードを直訴し、${oldTrName}から${newTrName}へ即トレード移籍。`);
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight(`直訴により${newTrName}へ即トレード移籍`, { priority: "S", type: "promotion" });
        }
        resTitle = "🔄 即トレード成立！新天地へ移籍決定";
        resMsg = `球団があなたの移籍志願を受け入れて他球団との交渉をまとめ、${oldTrName}から【${newTrName}】への電撃トレードが成立しました！\n（背番号: ${player.uniformNumber} / 新天地で出場機会を掴み取ります）`;
      } else if (trRoll < 0.70) {
        player.tradeRequested = true;
        recordCareerHighlight("🗣️ 出場機会を求めて球団へトレードを直訴。球団がトレード放出を検討する方針となった。");
        if (typeof recordSeasonHighlight === "function") {
          recordSeasonHighlight("直訴により球団がトレード放出を検討", { priority: "A", type: "normal" });
        }
        resTitle = "📋 球団がトレード放出を検討へ";
        resMsg = "球団フロントがあなたの「出場機会を求めて移籍したい」という意向を受け止め、今後の編成（7月末トレード期限・オフシーズン）でトレード放出を検討する方針となりました。\n（今後のトレード成立確率が大幅に上昇します）";
      } else {
        player.managerTrust = Math.max(10, (player.managerTrust || 50) - 4);
        resTitle = "💬 球団・監督からの説得により残留";
        resMsg = "球団フロント・監督から「今はチーム事情で出せないが、ここで腐らず力をつけてほしい」と熱心に説得され、チームに残ることになりました。\n（監督信頼度 -4）";
      }
    }

    await showAlertModal(resTitle, resMsg, "確認する", { policyKey: "offseason_choice_event", forceShow: true });
    const logHtml = `<div style="background:#f3e8ff; color:#553c9a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #7c3aed;"><b>${resTitle}</b><br>${resMsg}</div>`;
    document.getElementById("gameLog").innerHTML = logHtml + document.getElementById("gameLog").innerHTML;
    updateUI();
    saveGameState("pro");
    return true;
  } finally {
    if (!fromReview) isProcessing = false;
  }
}

async function runNpbForeignFreeAgentOffseason({ isReleased = false, lastSeasonStats = null, lastTitles = [] } = {}) {
  const curNpbTeamName = getTeamInfo(player.teamKey).name;
  const fKeys = getStatKeys(player.isPitcher);
  const fAvg = fKeys.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / fKeys.length;
  const titleCntF = Array.isArray(lastTitles) ? lastTitles.length : 0;
  let goodF = false;
  let greatF = false;
  let bubbleF = false;
  if (lastSeasonStats) {
    if (player.isPitcher) {
      const eraF = parseFloat(calcPitcherRates(lastSeasonStats).era);
      const ipF = (lastSeasonStats.ipOuts || 0) / 3;
      const gF = lastSeasonStats.g || 0;
      const isSpF = (player.pitcherRole || "SP") === "SP" || (lastSeasonStats.gs || 0) >= gF * 0.4;
      goodF = !isNaN(eraF) && (isSpF ? (ipF >= 70 && eraF <= 3.50) : (gF >= 32 && eraF <= 2.90));
      greatF = !isNaN(eraF) && (isSpF ? (ipF >= 120 && eraF <= 2.95) : (gF >= 45 && eraF <= 2.40));
      bubbleF = !goodF && !isNaN(eraF) && eraF >= 3.51 && eraF <= 4.30 && (isSpF ? ipF >= 35 : gF >= 18);
    } else {
      const paF = (lastSeasonStats.ab || 0) + (lastSeasonStats.bb || 0) + (lastSeasonStats.hbp || 0) + (lastSeasonStats.sf || 0);
      const gF = lastSeasonStats.g || 0;
      const opsF = parseFloat(calcRates(lastSeasonStats).ops) || 0;
      goodF = (paF >= 240 || gF >= 70) && opsF >= 0.780;
      greatF = paF >= 380 && (opsF >= 0.840 || (lastSeasonStats.hr || 0) >= 24);
      bubbleF = !goodF && (paF >= 140 || gF >= 45) && opsF >= 0.680 && opsF < 0.780;
    }
  }

  const mlbPedF = getMlbPedigreeForNpb(player);
  const vetPedF = typeof getTopLeagueVeteranPedigree === "function"
    ? getTopLeagueVeteranPedigree(player)
    : { isMlbLegendTier: false, hasStrongMlbPedigree: false, hasStrongNpbPedigree: false, isTopLeagueLegendTier: false, hasEliteTopLeaguePedigree: false, mlbCareerWar: 0 };
  const mlbLegF = (vetPedF && vetPedF.mlbLegacy)
    || (typeof getMlbVeteranLegacyTier === "function" ? getMlbVeteranLegacyTier(player) : { isLegend: vetPedF.isMlbLegendTier, isProven: vetPedF.hasStrongMlbPedigree && !vetPedF.isMlbLegendTier, isThin: !vetPedF.hasStrongMlbPedigree, isRecentSlumpOrLowWar: false, mlbCareerWar: vetPedF.mlbCareerWar || 0 });
  const ageF = player.age || 26;
  const isSlumpF = (!goodF && !greatF) || mlbLegF.isRecentSlumpOrLowWar;
  const isEliteVetF = (mlbLegF.isLegend || mlbLegF.isProven || vetPedF.hasStrongNpbPedigree) && ageF <= 38;
  const ageProbMultF = (mlbLegF.isLegend && ageF <= 38)
    ? Math.max(0.86, getForeignAgeOfferProbMult(ageF))
    : ((mlbLegF.isProven && ageF <= 38)
      ? Math.max(0.70, getForeignAgeOfferProbMult(ageF))
      : (isEliteVetF ? Math.max(0.65, getForeignAgeOfferProbMult(ageF)) : getForeignAgeOfferProbMult(ageF)));
  const rawAgeSalDiscF = getForeignAgeDiscount(ageF, greatF || titleCntF >= 1 || mlbLegF.isLegend || vetPedF.isTopLeagueLegendTier);
  const ageSalDiscF = (mlbLegF.isLegend && ageF <= 38)
    ? Math.max(ageF <= 35 ? 0.92 : (ageF <= 37 ? 0.86 : 0.80), rawAgeSalDiscF)
    : (isEliteVetF ? Math.max(0.76, rawAgeSalDiscF) : rawAgeSalDiscF);
  const maxForeignNpbOffers = isReleased
    ? (((mlbLegF.isLegend && ageF <= 38) ? 3 : (((mlbPedF.hasMlbPedigree && ageF <= 34) || isEliteVetF) ? 2 : 1)))
    : ((greatF && titleCntF >= 1) || titleCntF >= 2 || (mlbLegF.isLegend && ageF <= 38) ? 3 : (goodF || greatF || mlbPedF.hasMlbPedigree || isEliteVetF ? 2 : 1));
  let otherNpbCount = 0;
  if (isReleased) {
    // 退団時の同リーグ他球団拾い上げ：主力 60〜80% / 当落線上 15〜25% / 不振・2軍漬け 0〜5%
    let pickupProbF = 0.03;
    if (mlbLegF.isLegend && ageF <= 38) {
      otherNpbCount = 2;
      pickupProbF = 1.0;
    } else if (greatF || titleCntF >= 1) {
      pickupProbF = 0.78;
    } else if (goodF) {
      pickupProbF = 0.65;
    } else if (bubbleF) {
      pickupProbF = ageF >= 35 ? 0.15 : 0.22;
    } else {
      pickupProbF = ageF >= 35 ? 0 : 0.03;
    }
    if (otherNpbCount === 0 && Math.random() < pickupProbF * Math.max(0.75, ageProbMultF)) {
      otherNpbCount = (greatF || (mlbLegF.isProven && ageF <= 36)) ? Math.min(maxForeignNpbOffers, 2) : 1;
    }
  } else {
    const npbInterestScore = -0.15 + (fAvg - 50) * 0.08 + (greatF ? 1.25 : (goodF ? 0.75 : -0.55)) + titleCntF * 0.5 + (mlbPedF.hasMlbPedigree ? 0.8 : 0) + (mlbLegF.isLegend ? 1.2 : (isEliteVetF ? 0.5 : 0)) + (Math.random() - 0.5) * 0.8;
    otherNpbCount = Math.max(0, Math.min(maxForeignNpbOffers, Math.round(npbInterestScore * ageProbMultF)));
    if (mlbLegF.isLegend && ageF <= 38 && otherNpbCount < 3) {
      otherNpbCount = 3;
    } else if (((mlbLegF.isProven && ageF <= 38) || (mlbPedF.hasMlbPedigree && ageF <= 34)) && !(mlbLegF.isThin && ageF >= 35 && isSlumpF) && otherNpbCount < 2) {
      otherNpbCount = 2;
    }
    if (mlbLegF.isThin && !vetPedF.hasStrongNpbPedigree && ageF >= 35 && isSlumpF) {
      if (ageF >= 37 || (!goodF && !greatF && fAvg < 60)) {
        otherNpbCount = Math.random() < (ageF >= 36 ? 0.25 : 0.45) ? Math.min(1, otherNpbCount) : 0;
      } else {
        otherNpbCount = Math.min(1, otherNpbCount);
      }
    } else if (ageF >= 37 && !goodF && !greatF && fAvg < 62 && !isEliteVetF) {
      otherNpbCount = 0;
    }
  }

  const otherNpbKeys = Object.keys(teamsData).filter(k => String(k) !== String(player.teamKey) && !isReleasedByTeam(player, k));
  for (let i = otherNpbKeys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [otherNpbKeys[i], otherNpbKeys[j]] = [otherNpbKeys[j], otherNpbKeys[i]];
  }
  const round500Clamp = (val, min, max = Infinity) => {
    const rounded = Math.round(val / 500) * 500;
    return Math.max(min, Math.min(max, rounded));
  };
  let mlbPedMinBaseF = 0;
  if (mlbLegF.isLegend && ageF <= 38) {
    mlbPedMinBaseF = isSlumpF
      ? round500Clamp(15000 + Math.max(0, mlbLegF.mlbCareerWar) * 450 + Math.max(0, fAvg - 50) * 500, 12000, 26000)
      : round500Clamp(22000 + Math.max(0, mlbLegF.mlbCareerWar) * 650 + Math.max(0, fAvg - 52) * 550, 20000, 38000);
  } else if (mlbLegF.isProven && ageF <= 38) {
    mlbPedMinBaseF = (ageF >= 35 && isSlumpF)
      ? round500Clamp(7000 + Math.max(0, mlbLegF.mlbCareerWar) * 350 + Math.max(0, fAvg - 50) * 320, 6000, 12000)
      : round500Clamp(11500 + Math.max(0, mlbLegF.mlbCareerWar) * 650 + Math.max(0, fAvg - 52) * 420, 10000, 22000);
  } else if (vetPedF.hasStrongNpbPedigree && ageF <= 38) {
    mlbPedMinBaseF = round500Clamp(10000 + Math.max(0, fAvg - 52) * 450, isReleased ? 8500 : 12000, 24000);
  } else if (mlbPedF.hasMlbPedigree && ageF <= 34) {
    mlbPedMinBaseF = round500Clamp(8000 + Math.max(0, mlbPedF.mlbCareerWar) * 2800 + Math.max(0, fAvg - 54) * 500, 8000, 20000);
  }
  const fBaseEval = isReleased
    ? Math.max(mlbPedMinBaseF, round500Clamp(1200 + Math.max(0, fAvg - 48) * 400, 1000, 7000))
    : Math.max(mlbPedMinBaseF, round500Clamp(2500 + Math.max(0, fAvg - 48) * 750 + titleCntF * 2500 + (greatF ? 4500 : (goodF ? 1800 : 0)), 2200));

  const boardTopActions = [];
  const boardGroups = [];
  const boardBottomActions = [];

  const stayEstNpb = (!isReleased && typeof calculateNPBContractRenewal === "function" && lastSeasonStats)
    ? calculateNPBContractRenewal(player, lastSeasonStats, lastTitles || [])
    : null;
  const staySalNpb = stayEstNpb ? (stayEstNpb.newSalary || player.salary || 2500) : (player.salary || 2500);

  let step1Status = isReleased ? "RELEASED" : "MARKET_TEST";
  if (!isReleased) {
    const applySingleYearNpbStay = (sal) => {
      player.salary = sal;
      player.contractYearsLeft = 0;
      player.contractAnnualSalary = 0;
      player.isMultiYearContract = false;
      player.isIkusei = false;
      player.ikuseiType = "NONE";
    };
    const stayStep1Choice = await triggerEvent({
      title: `🤝 【11月・保留者名簿締切前】${curNpbTeamName}との残留交渉`,
      text: `${curNpbTeamName}から来季の残留契約条件（単年 年俸${formatMoney(staySalNpb)}円）が提示されました。\n※外国人選手契約（11月末・保留者名簿締切前）の交渉です。合意すればそのまま残留確定となりますが、交渉決裂または自由契約申し入れの場合は12月の自由契約市場へ進みます。`,
      choices: [
        { label: `✍️ 提示条件（年俸${formatMoney(staySalNpb)}円）でサインして残留する（保留者名簿掲載）`, value: "sign_stay" },
        { label: "🔥 強気に年俸上乗せ（+10〜20%）を要求する（成功で残留確定／決裂時は保留者名簿外へ）", value: "push_raise" },
        { label: "🚪 保留者名簿から外して自由契約公示を申し入れる（退団・市場テスト）", value: "request_release" }
      ]
    });
    if (stayStep1Choice === "sign_stay") {
      applySingleYearNpbStay(staySalNpb);
      recordCareerHighlight(`🤝 保留者名簿締切前に${curNpbTeamName}の提示条件（年俸${formatMoney(staySalNpb)}円）でサインして残留決定。`);
      return {
        action: "stay_signed",
        signed: true,
        log: `<span style="color: #2b6cb0; font-weight: bold;">🤝 【11月残留交渉妥結】 ${curNpbTeamName}の提示条件（年俸${formatMoney(staySalNpb)}円）でサインし、保留者名簿掲載・残留が確定しました！</span><br>`
      };
    }
    if (stayStep1Choice === "push_raise") {
      const raiseSuccessProb = (greatF || titleCntF >= 1) ? 0.72 : (goodF ? 0.55 : (fAvg >= 55 ? 0.35 : 0.18));
      if (Math.random() < raiseSuccessProb) {
        const raiseMult = 1.10 + Math.random() * 0.10;
        const raisedSalNpb = Math.max(staySalNpb + 100, Math.round((staySalNpb * raiseMult) / 100) * 100);
        applySingleYearNpbStay(raisedSalNpb);
        await showAlertModal(
          "🤝 【残留交渉妥結】年俸上乗せで合意！",
          `${curNpbTeamName}があなたの強気な要求を受け入れ、上乗せ条件の【年俸${formatMoney(raisedSalNpb)}円】での残留・保留者名簿掲載が確定しました！`,
          "来季もよろしくお願いします"
        );
        recordCareerHighlight(`🤝 ${curNpbTeamName}との残留交渉で年俸上乗せを勝ち取り残留（年俸${formatMoney(raisedSalNpb)}円）。`);
        return {
          action: "stay_signed",
          signed: true,
          log: `<span style="color: #2b6cb0; font-weight: bold;">🤝 【強気交渉妥結・残留確定】 ${curNpbTeamName}から年俸上乗せ（年俸${formatMoney(raisedSalNpb)}円）を勝ち取り、残留が決定しました！</span><br>`
        };
      }
      await showAlertModal(
        "💥 【残留交渉決裂】保留者名簿外・自由契約公示へ",
        `${curNpbTeamName}との年俸上乗せ交渉は合意に至らず決裂しました。\n契約保留者名簿から外れ、12月の自由契約選手として市場へ公示されます。`,
        "12月の自由契約市場へ"
      );
      step1Status = "NEGOTIATION_FAILED";
    } else {
      step1Status = "OPTED_OUT";
    }
  }

  const npbGroupOffers = otherNpbKeys.slice(0, otherNpbCount).map(tk => {
    const t = teamsData[tk];
    const yrs = (!isReleased && (greatF || staySalNpb >= 15000) && ageF <= 33 && Math.random() < 0.6) ? 2 : 1;
    let minSalF = isReleased ? (mlbPedMinBaseF > 0 ? Math.max(1200, Math.round((mlbPedMinBaseF * 0.75) / 500) * 500) : 1200) : Math.max(2200, Math.round((staySalNpb * 0.90) / 500) * 500);
    let maxSalF = isReleased
      ? Math.max(8000, mlbPedMinBaseF > 0 ? Math.round((mlbPedMinBaseF * 1.25) / 500) * 500 : 0, Math.round(((player.salary || 4000) * 0.85) / 500) * 500)
      : Math.min(60000, Math.max(28000, Math.round((staySalNpb * 1.30) / 500) * 500));
    if (mlbLegF.isLegend && ageF <= 38) {
      minSalF = Math.max(minSalF, 12000);
      if (ageF >= 34 && isSlumpF) maxSalF = Math.min(maxSalF, 30000);
    } else if (mlbLegF.isProven && ageF >= 35 && ageF <= 38 && isSlumpF) {
      minSalF = Math.min(6000, minSalF);
      maxSalF = Math.min(maxSalF, 13000);
    } else if (mlbLegF.isThin && !vetPedF.hasStrongNpbPedigree && ageF >= 35 && isSlumpF) {
      const thinMaxF = ageF >= 36 ? 6000 : 7000;
      const thinMinF = ageF >= 36 ? 3000 : 2500;
      minSalF = Math.min(thinMinF, minSalF);
      maxSalF = Math.min(thinMaxF, maxSalF);
    }
    // 非戦力外時は現球団の残留見込額を基準に同等〜上乗せ競争（0.95〜1.22倍）で提示し、残留との極端な乖離を防ぐ
    const rawAnchorF = isReleased
      ? Math.max(fBaseEval, Math.round((player.salary || 2000) * 0.55))
      : Math.max(fBaseEval, staySalNpb);
    const bidMultF = isReleased
      ? (0.85 + Math.random() * 0.25)
      : (greatF || titleCntF >= 1 ? (1.02 + Math.random() * 0.20) : (goodF ? (0.96 + Math.random() * 0.18) : (0.92 + Math.random() * 0.14)));
    const discAppliedF = isReleased ? ageSalDiscF : Math.max(0.88, ageSalDiscF);
    const sal = Math.max(minSalF, Math.min(maxSalF, Math.round((rawAnchorF * bidMultF * discAppliedF) / 500) * 500));
    const rr = generateRivalRating(false);
    const ageRiskNote = ((mlbLegF.isLegend || vetPedF.isTopLeagueLegendTier) && ageF <= 38)
      ? `\n💬「レジェンド枠・主力評価」`
      : (ageF >= 35 ? `\n💬「年齢考慮・単年査定」` : "");
    const termTxtF = yrs === 1 ? "単年" : `${yrs}年`;
    const npbDispF = typeof formatOfferTeamName === "function" ? formatOfferTeamName(tk, "NPB", t.name) : t.name;
    return {
      salary: sal,
      label: `🇯🇵 ${npbDispF}（${termTxtF}・年俸${formatMoney(sal)}円）${ageRiskNote}`,
      value: { type: "npb_move", teamKey: tk, teamName: t.name, leagueMode: "NPB", years: yrs, salary: sal, rivalRating: rr }
    };
  });
  if (npbGroupOffers.length > 0) {
    const topNpbSal = Math.max(...npbGroupOffers.map(o => o.salary || 0));
    boardGroups.push({
      id: "NPB_OTHER",
      summaryLabel: `🇯🇵 NPB他球団オファー（${npbGroupOffers.length}球団｜最高: 年俸${formatMoney(topNpbSal)}円）`,
      detailTitle: `🇯🇵 NPB他球団オファー一覧（${npbGroupOffers.length}球団）`,
      detailText: "NPB他球団から届いている獲得オファーを比較できます。",
      offers: npbGroupOffers
    });
  }

  const hcF = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const isKrMilPendingF = hcF === "KR" && player.militaryStatus === "PENDING";
  const mlbReturnProb = hcF === "US"
    ? (greatF || titleCntF >= 1 ? 0.88 : (goodF ? 0.72 : 0.45))
    : (isReleased ? (fAvg >= 54 ? 0.35 : 0.15) : (greatF ? 0.60 : 0.30));
  const hasMlbOptF = !isKrMilPendingF && (hcF === "US" || (isReleased ? fAvg >= 50 : (greatF || fAvg >= 58))) && Math.random() < mlbReturnProb;
  const baseAsianProb = (hcF === "KR" || hcF === "TW") ? 0.92 : (isReleased ? 0.65 : (goodF ? 0.55 : 0.35));
  let asianOfferProb = (hcF === "KR" || hcF === "TW") ? baseAsianProb : (baseAsianProb * ageProbMultF);
  if (mlbLegF.isLegend && ageF <= 38) asianOfferProb = Math.max(0.85, asianOfferProb);
  else if (mlbLegF.isProven && ageF <= 38) asianOfferProb = Math.max(0.65, asianOfferProb);
  else if (mlbLegF.isThin && !vetPedF.hasStrongNpbPedigree && ageF >= 35 && isSlumpF && hcF !== "KR" && hcF !== "TW") asianOfferProb = Math.min(0.25, asianOfferProb);
  const hasAsianOptF = Math.random() < asianOfferProb;

  let mlbGroupObj = null;
  if (hasMlbOptF) {
    const mlbPrev = await startMLBChallenge(
      "NPB自由契約→MLB",
      lastSeasonStats,
      lastTitles,
      { previewOnly: true, allowStay: false, isReleased: true }
    );
    if (mlbPrev && mlbPrev.offerCount > 0 && Array.isArray(mlbPrev.offerChoices) && mlbPrev.offerChoices.length > 0) {
      const topMlbSal = Math.max(...mlbPrev.offers.map(o => o.annualSalary || 0));
      const mlbTagF = hcF === "US" ? "母国・MLB復帰" : "MLB挑戦";
      mlbGroupObj = {
        id: "MLB",
        summaryLabel: `🗽 【${mlbTagF}】MLBオファー（${mlbPrev.offers.length}球団｜最高: 年俸${formatMoney(topMlbSal)}円）`,
        detailTitle: mlbPrev.modalTitle || "🗽 MLB球団オファー一覧",
        detailText: `${mlbPrev.offerIntro || "MLB球団から獲得オファーが届いています。"}\n条件を確認し、他リーグと比較したい場合は統合ボードへ戻れます。`,
        offers: mlbPrev.offerChoices.map(c => ({
          label: c.label,
          value: { type: "mlb_direct", mlbOffer: c.value }
        }))
      };
    }
  }

  const needKrHomeDraft = hcF === "KR" && (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "KBO"));
  const needTwHomeDraft = hcF === "TW" && (typeof hasPlayedHomeLeague !== "function" || !hasPlayedHomeLeague(player, "CPBL"));

  const kboPrevOffer = (!needKrHomeDraft && hasAsianOptF && typeof buildAsianLeagueOfferPreview === "function")
    ? buildAsianLeagueOfferPreview("KBO")
    : null;
  const cpblPrevOffer = (!isKrMilPendingF && !needTwHomeDraft && hasAsianOptF && typeof buildAsianLeagueOfferPreview === "function")
    ? buildAsianLeagueOfferPreview("CPBL")
    : null;

  const makeAsianDirectGroup = (prev, isHome) => {
    const normalizedSlot = prev.targetMode === "KBO"
      ? (prev.shortSlot === "アジアクォーター枠" ? "アジア枠" : (prev.shortSlot || "一般外国人枠"))
      : (prev.targetMode === "CPBL"
        ? (prev.isIkuseiContract ? "育成洋將" : (prev.shortSlot === "外国人枠" ? "洋將枠" : (prev.shortSlot || "洋將枠")))
        : (prev.shortSlot || "登録枠"));
    const structuredPrev = {
      ...prev,
      teamKey: prev.teamKey || prev.pickedKey,
      leagueMode: prev.leagueMode || prev.targetMode,
      years: prev.years || 1,
      shortSlot: normalizedSlot,
      rivalRating: typeof prev.rivalRating === "number" ? prev.rivalRating : generateRivalRating(false)
    };
    const yrsD = structuredPrev.years || 1;
    const yrTxtD = yrsD === 1 ? "単年" : `${yrsD}年`;
    const totTxtD = yrsD >= 2 ? ` / 総額${formatMoney(structuredPrev.salary * yrsD)}円` : "";
    const tagD = isHome ? "母国復帰" : "海外移籍";
    const asianDispD = typeof formatOfferTeamName === "function"
      ? formatOfferTeamName(structuredPrev.teamKey, structuredPrev.leagueMode, structuredPrev.teamName)
      : `${structuredPrev.targetMode}・${structuredPrev.teamName}`;
    return {
      id: structuredPrev.targetMode,
      offers: [{
        label: `${structuredPrev.flag} 【${tagD}】 ${asianDispD}（${structuredPrev.shortSlot} / ${yrTxtD} 年俸${formatMoney(structuredPrev.salary)}円${totTxtD}）`,
        value: {
          type: structuredPrev.targetMode,
          teamKey: structuredPrev.teamKey,
          teamName: structuredPrev.teamName,
          leagueMode: structuredPrev.leagueMode,
          salary: structuredPrev.salary,
          years: structuredPrev.years,
          shortSlot: structuredPrev.shortSlot,
          kboSlotType: structuredPrev.kboSlotType,
          isIkusei: Boolean(structuredPrev.isIkuseiContract),
          rivalRating: structuredPrev.rivalRating,
          tag: tagD,
          prebuiltOffer: structuredPrev
        }
      }]
    };
  };

  // ② 母国復帰を先に配置し、③ 他プロリーグ（MLB → KBO → CPBL）の順に並べる
  if (hcF === "US" && mlbGroupObj) boardGroups.push(mlbGroupObj);
  else if (hcF === "KR") {
    if (needKrHomeDraft) {
      boardGroups.push({
        id: "KBO_HOME_DRAFT",
        offers: [{
          label: "🇰🇷 【母国復帰】 KBO新人ドラフトにエントリーする（韓国ローカル枠）",
          value: { type: "home_asian_draft" }
        }]
      });
    } else if (kboPrevOffer) {
      boardGroups.push(makeAsianDirectGroup(kboPrevOffer, true));
    }
  } else if (hcF === "TW") {
    if (needTwHomeDraft) {
      boardGroups.push({
        id: "CPBL_HOME_DRAFT",
        offers: [{
          label: "🇹🇼 【母国復帰】 CPBL季中選秀會（7月ドラフト）にエントリーする（台湾ローカル枠）",
          value: { type: "home_asian_draft" }
        }]
      });
    } else if (cpblPrevOffer) {
      boardGroups.push(makeAsianDirectGroup(cpblPrevOffer, true));
    }
  }

  if (hcF !== "US" && mlbGroupObj) boardGroups.push(mlbGroupObj);
  if (hcF !== "KR" && kboPrevOffer) boardGroups.push(makeAsianDirectGroup(kboPrevOffer, false));
  if (hcF !== "TW" && cpblPrevOffer) boardGroups.push(makeAsianDirectGroup(cpblPrevOffer, false));

  if (isReleased) {
    boardBottomActions.push(...getSecondCareerModalChoices(player).choices);
  } else {
    boardBottomActions.push({ label: "⚾ このまま現役を引退する", value: { type: "retire" } });
  }

  const modalTitle = isReleased
    ? "📋 【統合オファーボード】NPB外国人・戦力外／自由契約"
    : "📋 【12月・自由契約公示】保留者名簿外・統合オファーボード";
  const modalText = isReleased
    ? `${curNpbTeamName}から来季の契約を結ばない旨（戦力外通告・自由契約公示）が伝えられました。\n\n届いている国内外のオファーを一括比較し、進路を選択してください（複数球団あるリーグは詳細確認後にボードへ戻れます）。`
    : (step1Status === "NEGOTIATION_FAILED"
      ? `${curNpbTeamName}との残留交渉が決裂して契約保留者名簿から外れ、12月の自由契約選手として公示されました。\n\nNPB他球団・MLB・KBO・CPBLから届いているオファーを一括比較し、新天地または引退を選択してください。`
      : `${curNpbTeamName}の契約保留者名簿から外れ、12月の自由契約選手として市場テストを行います。\n\nNPB他球団・MLB・KBO・CPBLから届いているオファーを一括比較し、新天地または引退を選択してください。`);

  const pickedForeignFa = await openUnifiedOfferBoard({
    title: modalTitle,
    text: modalText,
    directActionsTop: boardTopActions,
    groups: boardGroups,
    directActionsBottom: boardBottomActions
  });

  if (typeof pickedForeignFa === "string" && pickedForeignFa.startsWith("SEC_CAREER:")) {
    const scFor = applySecondCareerSelection(player, pickedForeignFa, "NPB外国人戦力外");
    player.isRetired = true;
    return { action: "retired", retired: true, secondCareerChosen: true, log: `<span style="color:#c53030; font-weight:bold;">🚪 ${curNpbTeamName}から戦力外通告を受け、現役引退・${scFor}への転身を決断しました。</span><br>` };
  }

  if (pickedForeignFa && pickedForeignFa.type === "mlb_direct" && pickedForeignFa.mlbOffer) {
    const resM = await startMLBChallenge(
      "NPB自由契約→MLB",
      lastSeasonStats,
      lastTitles,
      { prebuiltChosen: pickedForeignFa.mlbOffer, allowStay: false, isReleased: true }
    );
    if (resM && resM.moved) {
      return { action: "moved", log: resM.log };
    }
    player.isRetired = true;
    return { action: "retired", log: `<span style="color: #744210; font-weight: bold;">🎤 自由契約公示後、MLB契約不成立により現役引退となりました。</span><br>` };
  }

  if (!pickedForeignFa || pickedForeignFa.type === "retire") {
    player.isRetired = true;
    const retireMsg = isReleased
      ? "🎤 戦力外通告（自由契約公示）を受け、現役引退を決断しました。"
      : "🎤 NPB契約満了（自由契約）を機に現役引退を決断しました。";
    return { action: "retired", log: `<span style="color: #744210; font-weight: bold;">${retireMsg}</span><br>` };
  }
  if (pickedForeignFa.type === "stay") {
    return { action: "stay", log: "" };
  }
  if (pickedForeignFa.type === "npb_move") {
    player.teamKey = pickedForeignFa.teamKey;
    player.salary = pickedForeignFa.salary;
    player.contractYearsLeft = pickedForeignFa.years > 1 ? pickedForeignFa.years : 0;
    player.contractAnnualSalary = pickedForeignFa.years > 1 ? pickedForeignFa.salary : 0;
    player.isMultiYearContract = pickedForeignFa.years >= 2;
    player.isIkusei = false;
    player.ikuseiType = "NONE";
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: pickedForeignFa.teamKey,
      leagueMode: "NPB",
      isIkusei: false,
      isForeign: true
    });
    player.rivalRating = pickedForeignFa.rivalRating;
    player.managerTrust = 54;
    recordPlayerTeamMove(false, true);
    const reasonTag = isReleased ? "戦力外・自由契約" : "保留者名簿外（自由契約）";
    recordCareerHighlight(`🇯🇵 ${reasonTag}を経て${curNpbTeamName}から${pickedForeignFa.teamName}へ移籍（${pickedForeignFa.years}年 年俸${formatMoney(pickedForeignFa.salary)}円）。`);
    return {
      action: "moved",
      log: `<span style="color: #2b6cb0; font-weight: bold;">🇯🇵 【外国人自由契約移籍】 ${reasonTag}を経て${curNpbTeamName}から${pickedForeignFa.teamName}へ移籍決定！（${pickedForeignFa.years}年 年俸${formatMoney(pickedForeignFa.salary)}円）</span><br>`
    };
  }
  if (pickedForeignFa && pickedForeignFa.type === "home_asian_draft") {
    const homeDraftLog = await returnToHomeAsianLeagueFromMLB(Boolean(isReleased));
    return { action: player.isRetired ? "retired" : "moved", retired: Boolean(player.isRetired), log: homeDraftLog };
  }
  if (pickedForeignFa.type === "KBO" || pickedForeignFa.type === "CPBL") {
    const aRes = await enterAsianLeagueMode(pickedForeignFa.type, pickedForeignFa.prebuiltOffer || null);
    if (aRes && aRes.retired) {
      return { action: "retired", retired: true, log: aRes.log || "" };
    }
    if (aRes && !aRes.alreadyApplied) {
      applyCrossLeagueTransition(aRes.leagueMode, {
        teamKey: aRes.newTeam,
        salary: aRes.salary,
        years: 1,
        contractYearsLeft: 0,
        isIkusei: Boolean(aRes.isIkuseiContract),
        kboSlotType: aRes.kboSlotType,
        defaultKboForeignSlot: "FOREIGN",
        managerTrust: 55,
        resetRivalRating: true,
        resetTeamMoveCounts: true
      });
    }
    const aNm = getTeamInfo(player.teamKey).name;
    const aFg = player.leagueMode === "KBO" ? "🇰🇷" : "🇹🇼";
    recordCareerHighlight(`${aFg} NPB自由契約を経て${player.leagueMode}（${aNm}）へ移籍。`);
    return {
      action: "moved",
      log: aRes.log || `<span style="color: #0f766e; font-weight: bold;">${aFg} 【${player.leagueMode}移籍】 ${aNm}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`
    };
  }
  if (isReleased) {
    player.isRetired = true;
    return { action: "retired", log: `<span style="color: #744210; font-weight: bold;">🎤 戦力外通告を受け、現役引退となりました。</span><br>` };
  }
  return { action: "stay", log: "" };
}

/**
 * KBO / CPBL の本格リーグモードへの入団・移籍データを作成する。
 */
async function enterAsianLeagueMode(routeType, prebuiltOffer = null) {
  const offer = prebuiltOffer || buildAsianLeagueOfferPreview(routeType);
  if (!offer) {
    const fallbackLog = await returnToHomeAsianLeagueFromMLB(false);
    return {
      retired: Boolean(player && player.isRetired),
      alreadyApplied: true,
      leagueMode: player ? player.leagueMode : routeType,
      kboSlotType: player ? player.kboSlotType : null,
      newTeam: player ? player.teamKey : null,
      salary: player ? player.salary : 0,
      isIkuseiContract: Boolean(player && player.isIkusei),
      log: fallbackLog
    };
  }
  const { targetMode, pickedKey, teamName, kboSlotType, isIkuseiContract, salary: offeredSal, flag, leagueDesc, slotDesc } = offer;

  await showAlertModal(
    `${flag} 【${targetMode}入団決定！】 ${teamName}`,
    `${leagueDesc}の【${teamName}】との契約が成立しました！\n\n【契約条件】 ${slotDesc}\n【年俸】 ${formatMoney(offeredSal)}円（単年契約）\n来季からは${targetMode}のレギュラーシーズンを1試合ずつ戦い、タイトル獲得やステップアップを目指します！`,
    `${targetMode}の舞台へ挑む！`
  );
  return {
    retired: false,
    leagueMode: targetMode,
    kboSlotType,
    newTeam: pickedKey,
    salary: offeredSal,
    isIkuseiContract
  };
}

(function patchClearForeignStatePreserveMlbOptions() {
  if (typeof clearForeignLeagueTransientState === "function" && !clearForeignLeagueTransientState._optsPatched) {
    const _origClear = clearForeignLeagueTransientState;
    clearForeignLeagueTransientState = function(targetMode) {
      if (player && player.leagueMode === "MLB") {
        const curOpts = typeof player.mlbOptionsRemaining === "number"
          ? player.mlbOptionsRemaining
          : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : null);
        if (typeof curOpts === "number") {
          player._savedMlbOptionsRemaining = curOpts;
        }
      }
      _origClear(targetMode);
      if (player && targetMode === "MLB" && typeof player._savedMlbOptionsRemaining === "number") {
        player.mlbOptionsRemaining = player._savedMlbOptionsRemaining;
        player.mlbOptionsLeft = player._savedMlbOptionsRemaining;
      }
    };
    clearForeignLeagueTransientState._optsPatched = true;
  }
})();

function applyAsianImportContract(offer, opts = {}) {
  applyCrossLeagueTransition(offer.league, {
    teamKey: offer.teamKey,
    salary: offer.salary,
    years: offer.years || 1,
    contractYearsLeft: (offer.years || 1) > 1 ? (offer.years || 1) : 0,
    isIkusei: Boolean(offer.isIkusei),
    kboSlotType: offer.kboSlotType,
    defaultKboForeignSlot: "FOREIGN",
    managerTrust: offer.isIkusei ? 42 : 62,
    fanSupport: 58,
    resetRivalRating: false,
    resetTeamMoveCounts: offer.league === "NPB",
    midSeasonReason: opts.midSeasonReason
  });
  const flag = offer.league === "NPB" ? "🇯🇵" : (offer.league === "KBO" ? "🇰🇷" : "🇹🇼");
  const contractTag = offer.isIkusei ? "育成契約" : "助っ人外国人";
  recordCareerHighlight(`${flag} ${contractTag}として${offer.league}・${offer.name}へ入団（年俸${formatMoney(offer.salary)}円）。`);
  return `<span style="color: #2f855a; font-size: 14px; font-weight: bold;">${flag} 【${offer.league}${offer.isIkusei ? "育成" : "助っ人"}入団】 ${offer.name}と契約合意！（${offer.years || 1}年 年俸${formatMoney(offer.salary)}円）</span><br>`;
}

async function startMLBChallenge(routeLabel, lastSeasonStats = null, lastTitles = [], options = {}) {
  if (player && player.cuGovDispatch && !player.cuDefected) {
    if (options.previewOnly) {
      return { previewOnly: true, offerCount: 0, offers: [], choices: [], offerChoices: [] };
    }
    await showAlertModal(
      "🇨🇺 キューバ野球連盟・公式派遣中の移籍制限",
      "現在キューバ野球連盟の公式派遣契約でプレー中のため、オフのMLB移籍（ポスティング・FA移籍）はロックされています。\n（※亡命ルートでの再スタート時のみMLB移籍が可能になります）",
      "確認"
    );
    return { moved: false, noOffers: true, log: "" };
  }
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const hasRecentTitles = Array.isArray(lastTitles) && lastTitles.length > 0;
  let chosen = options.prebuiltChosen || null;
  const hasQoPenalty = Boolean(player.declinedMlbQOThisOffseason || player._declinedQOThisOffseason);

  if (!chosen) {
  let offerCount = avgAbility >= 70 ? 5 : (avgAbility >= 64 ? 3 : (player.fanSupport >= 75 ? 3 : 2));
  let perfBonus = 0;

  if (lastSeasonStats) {
    if (player.isPitcher) {
      const pr = calcPitcherRates(lastSeasonStats);
      const eraNum = parseFloat(pr.era);
      if (!isNaN(eraNum)) {
        if (eraNum <= 2.20 || (eraNum <= 2.75 && hasRecentTitles)) offerCount = Math.min(5, offerCount + 1);
        else if (eraNum > 3.60 && !hasRecentTitles && avgAbility < 68) offerCount = Math.max(1, offerCount - 1);
        perfBonus = Math.max(-5000, Math.round((3.20 - eraNum) * 7000));
      }
    } else {
      const lastOps = parseFloat(calcRates(lastSeasonStats).ops) || 0;
      if (lastOps >= 0.900 || (lastOps >= 0.820 && hasRecentTitles)) offerCount = Math.min(5, offerCount + 1);
      else if (lastOps < 0.780 && !hasRecentTitles && avgAbility < 68) offerCount = Math.max(1, offerCount - 1);
      perfBonus = Math.max(-5000, Math.round((lastOps - 0.780) * 80000));
    }
  }

  if (player.wbcProven && routeLabel !== "MLB FA") {
    offerCount = Math.min(5, offerCount + 1);
  }

  // 海外からのMLB挑戦（ポスティング・海外FA・旅外）はMLB注目（低/中/高/特）でオファー有無・数を厳密制御
  // ※米国出身外国人選手は母国復帰ルートとして注目「低」でもマイナー招待（3A/2A）オファーを提示する
  const isOverseasChallengeRoute = player.leagueMode !== "MLB" && routeLabel !== "MLB マイナーFA" && routeLabel !== "MLB FA";
  const isUsHomeChallenge = typeof normalizeHomeCountry === "function" &&
    (normalizeHomeCountry(player) === "US" || (typeof isLatamHomeCountry === "function" && isLatamHomeCountry(player)));
  let rolledNpbContractTier = null;
  if (isOverseasChallengeRoute) {
    const isPreRolledAsianPost = routeLabel === "CPBL 旅外ポスティング" || routeLabel === "KBOポスティング";
    const mlbAtt = getMlbAttentionProfile(player);
    if (player.leagueMode === "NPB" && !isUsHomeChallenge && typeof classifyNpbToMlbTier === "function") {
      const npbTierChal = classifyNpbToMlbTier(player, lastSeasonStats, lastTitles, routeLabel);
      if (Math.random() < npbTierChal.failProb) {
        if (options.previewOnly) {
          return { previewOnly: true, offerCount: 0, offers: [], choices: [], offerChoices: [] };
        }
        await showAlertModal(
          "📭 MLB移籍市場：獲得オファーなし",
          `MLB各球団の獲得調査を見極めましたが、今回は条件面で折り合わずメジャー／マイナーオファーは1件も届きませんでした…。`,
          "次へ"
        );
        return { moved: false, noOffers: true, log: "" };
      }
      const rTierNpb = Math.random();
      if (rTierNpb < npbTierChal.majorProbGivenOffer) rolledNpbContractTier = "MAJOR";
      else if (rTierNpb < npbTierChal.majorProbGivenOffer + npbTierChal.splitProbGivenOffer) rolledNpbContractTier = "SPLIT";
      else rolledNpbContractTier = "MINOR_NRI";
      offerCount = Math.max(1, offerCount);
      if (!npbTierChal.hasSustained2Years) {
        offerCount = Math.min(3, offerCount);
      } else if (!npbTierChal.hasSustained3Years) {
        offerCount = Math.min(4, offerCount);
      }
    } else if (mlbAtt.tier === "低") {
      if (isUsHomeChallenge || isPreRolledAsianPost) {
        offerCount = Math.max(1, Math.min(2, offerCount || 1));
      } else {
        if (options.previewOnly) {
          return { previewOnly: true, offerCount: 0, offers: [], choices: [], offerChoices: [] };
        }
        await showAlertModal(
          "📭 MLB移籍市場：獲得オファーなし",
          `MLBスカウトの評価（MLB注目：低）が十分ではなく、メジャー球団からの獲得オファーは1件も届きませんでした…。`,
          "次へ"
        );
        return { moved: false, noOffers: true, log: "" };
      }
    } else if (mlbAtt.tier === "中") {
      offerCount = Math.min(3, Math.max((isUsHomeChallenge || isPreRolledAsianPost) ? 1 : 1, offerCount - (isUsHomeChallenge ? 0 : 1)));
    } else if (mlbAtt.tier === "高") {
      offerCount = Math.min(4, Math.max(2, offerCount));
    } else {
      offerCount = Math.max(3, offerCount);
    }
  }

  // MLB FA時は年齢・能力衰え・3A停滞によってオファー0球団になるパターンを導入
  if (routeLabel === "MLB FA" || routeLabel === "MLB マイナーFA") {
    const vetPedChal = typeof getTopLeagueVeteranPedigree === "function"
      ? getTopLeagueVeteranPedigree(player)
      : { isMlbLegendTier: false, hasStrongMlbPedigree: false };
    let mlbMarket = (avgAbility - 46) / 6;
    if (player.age >= 40) mlbMarket -= 2.2;
    else if (player.age >= 37) mlbMarket -= (vetPedChal.isMlbLegendTier && player.age <= 38 ? 0.4 : 1.2);
    if (player.mlbRosterStatus === "MINORS") mlbMarket -= 1.0;
    if (hasRecentTitles) mlbMarket += 1.2;
    if (vetPedChal.isMlbLegendTier && player.age <= 38) mlbMarket += 1.0;
    else if (vetPedChal.hasStrongMlbPedigree && player.age <= 37) mlbMarket += 0.5;
    if (perfBonus >= 6000) mlbMarket += 0.8;
    else if (perfBonus <= -3000) mlbMarket -= 0.8;
    mlbMarket += (Math.random() * 2 - 1) * 0.9;
    offerCount = Math.max(0, Math.min(offerCount, Math.round(mlbMarket)));
    if (avgAbility < 45 || (player.age >= 41 && avgAbility < 54)) {
      offerCount = Math.random() < 0.80 ? 0 : Math.min(1, offerCount);
    }
    if (routeLabel === "MLB FA" && vetPedChal.isMlbLegendTier && (player.age || 25) <= 38 && avgAbility >= 51 && offerCount < 1) {
      offerCount = 1;
    }
    if (routeLabel === "MLB マイナーFA") {
      const usMinorProf = typeof evaluateUsMinorMarketOfferProfile === "function"
        ? evaluateUsMinorMarketOfferProfile(player)
        : { isUsHome: false, hasReached2Aor3A: false, offerProb: 0, minTeams: 0, maxTeams: 0 };
      if (usMinorProf.hasReached2Aor3A) {
        if (Math.random() < usMinorProf.offerProb) {
          const span = Math.max(0, usMinorProf.maxTeams - usMinorProf.minTeams);
          offerCount = usMinorProf.minTeams + (span > 0 ? Math.floor(Math.random() * (span + 1)) : 0);
        } else {
          offerCount = 0;
        }
      } else if (player.mlbRosterStatus === "MINORS") {
        const mLvlNow = getMlbMinorLevel(player);
        const minorEvalMfa = typeof evaluateRecentMinorPerfAndPedigree === "function"
          ? evaluateRecentMinorPerfAndPedigree(player)
          : { minorRank: "AVERAGE" };
        const minorPerfMult = minorEvalMfa.minorRank === "POOR"
          ? 0.20
          : (minorEvalMfa.minorRank === "AVERAGE" ? 0.60 : (minorEvalMfa.minorRank === "GOOD" ? 1.00 : 1.15));
        const curAgeMfa = player.age || 25;
        const minorAgeMult = curAgeMfa >= 35 ? 0.25 : (curAgeMfa >= 32 ? 0.65 : 1.00);
        const nonUsMult = usMinorProf.isUsHome ? 1.00 : 0.65;
        const minorCombinedMult = minorPerfMult * minorAgeMult * nonUsMult;

        if (offerCount > 0 && (minorEvalMfa.minorRank === "POOR" || curAgeMfa >= 35)) {
          if (Math.random() >= minorCombinedMult) {
            offerCount = 0;
          } else if (minorEvalMfa.minorRank === "POOR") {
            offerCount = Math.min(offerCount, 1);
          }
        }

        let levelBaseProb = 0;
        if (mLvlNow === "3A") {
          levelBaseProb = curAgeMfa <= 34 ? 0.72 : 0.30;
        } else if (mLvlNow === "2A") {
          levelBaseProb = curAgeMfa <= 32 ? 0.58 : 0.20;
        } else if ((curAgeMfa <= 26 && avgAbility >= 35) || (curAgeMfa <= 29 && avgAbility >= 42)) {
          levelBaseProb = 0.45;
        }
        if (levelBaseProb > 0 && Math.random() < levelBaseProb * minorCombinedMult) {
          offerCount = Math.max(offerCount, Math.random() < 0.40 ? 2 : 1);
        }
      }
    }
    if (hasQoPenalty && offerCount > 0) {
      const projWarQoP = getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || []);
      const qoOfferMult = projWarQoP >= 4.5 ? 1.00 : (projWarQoP >= 3.0 ? 0.85 : 0.65);
      offerCount = Math.max(0, Math.round(offerCount * qoOfferMult));
    }
  }

  if (offerCount === 0) {
    if (options.previewOnly) {
      return { previewOnly: true, offerCount: 0, offers: [], choices: [], offerChoices: [] };
    }
    if (routeLabel === "MLB FA") {
      const mlbSampleCamp = getMlbSampleAndPriorWar(player, lastSeasonStats);
      const curAgeCamp = player.age || 25;
      const canGetCampOffer = (curAgeCamp <= 35 && avgAbility >= 48)
        || (Boolean(mlbSampleCamp.isFormerMlbMainstay) && curAgeCamp <= 38);
      const campOfferProb = mlbSampleCamp.isFormerMlbMainstay
        ? (curAgeCamp <= 34 ? 0.75 : 0.55)
        : Math.max(0.35, Math.min(0.70, 0.35 + Math.max(0, avgAbility - 48) * 0.025));
      if (canGetCampOffer && Math.random() < campOfferProb) {
        const isMinimalNoPedigree = mlbSampleCamp.isZeroOrMinimalCurMlb && !mlbSampleCamp.isFormerMlbMainstay;
        const projWarLeft = getProjectedNextWAR(player, "MLB", lastSeasonStats, lastTitles || []);
        const isSplitCamp = isMinimalNoPedigree || projWarLeft < 1.0;
        const discAav = isMinimalNoPedigree
          ? Math.max(13000, Math.min(24000, Math.round((14000 + Math.max(0, avgAbility - 54) * 900) / 500) * 500))
          : Math.max(12000, Math.round((Math.max(1.0, projWarLeft) * 125000 * (0.55 + Math.random() * 0.15)) / 1000) * 1000);
        const campMinorSal = isMinimalNoPedigree ? 2400 : (isSplitCamp ? 2400 : discAav);
        const campKeys = Object.keys(mlbTeamsData).filter(k => player.leagueMode !== "MLB" || String(k) !== String(player.teamKey));
        const campTeamKey = campKeys[Math.floor(Math.random() * campKeys.length)] || Object.keys(mlbTeamsData)[0];
        const campTeamName = mlbTeamsData[campTeamKey].name;
        const campDispName = typeof formatOfferTeamName === "function" ? formatOfferTeamName(campTeamKey, "MLB", campTeamName) : campTeamName;
        const campPick = await triggerEvent({
          title: "⛺ 【越年FA膠着・2月キャンプ直前】ピロー／スプリット再起オファー",
          text: `12月のウィンターミーティング・年明けを越えても契約が決まらず、越年FAとして2月のスプリングトレーニング直前を迎えました。\n市場が膠着した末、${campDispName}から${isSplitCamp ? "開幕ロースター枠を争う【スプリット単年契約】" : "1年勝負で再評価を狙う【ピロー契約（1年＋オプトアウト付）】"}のディスカウント再起オファーが届いています。`,
          choices: [
            { label: `✍️ ${campDispName}と契約（${isSplitCamp ? `スプリット単年：昇格時${formatMoney(discAav)}円 / マイナー${formatMoney(campMinorSal)}円` : `ピロー契約（1年＋オプトアウト付）年俸${formatMoney(discAav)}円`}）`, teamKey: campTeamKey, teamName: campTeamName, leagueMode: "MLB", value: "sign" },
            { label: "🌏 アジア復帰・独立リーグ・引退を検討する", value: "leave" }
          ]
        });
        if (campPick === "sign") {
          player.declinedMlbQOThisOffseason = false;
          player._declinedQOThisOffseason = false;
          player.teamKey = campTeamKey;
          player.mlbContractType = isSplitCamp ? "SPLIT_CONTRACT" : "MAJOR_GUARANTEED";
          player.mlbRosterStatus = isSplitCamp ? "MINORS" : "MAJOR";
          player.mlbHasReached40Man = !isSplitCamp;
          player.mlbMinorLevel = "3A";
          player.mlbYearsAtCurrentLevel = 1;
          player.mlbMajorSalary = discAav;
          player.mlbMinorSalary = campMinorSal;
          player.hasMlbOptOut = !isSplitCamp;
          player.mlbOptOutYear = !isSplitCamp ? 1 : 0;
          player.mlbOptOutAfterYear1 = !isSplitCamp;
          player.hasMlbNoTradeClause = false;
          player.hasMlbClubOption = false;
          player.mlbClubOptionSalary = 0;
          player.mlbClubOptionBuyout = 0;
          player.mlbDeferredAnnualAmount = 0;
          player.mlbDeferredRatio = 0;
          player.hasNoTradeClause = false;
          player.salary = campMinorSal;
          player.contractYearsLeft = 1;
          player.contractAnnualSalary = discAav;
          player.isMultiYearContract = false;
          player.mlbContractElapsedYears = 0;
          updateMLBSplitEffectiveSalary();
          player.uniformNumber = assignRealisticUniformNumber(player, {
            teamKey: campTeamKey,
            leagueMode: "MLB",
            isIkusei: false,
            mlbRosterStatus: player.mlbRosterStatus,
            mlbContractType: player.mlbContractType,
            isMajorMove: !isSplitCamp
          });
          recordPlayerTeamMove(false, true);
          const campContractLabel = isSplitCamp ? "スプリット単年契約" : "ピロー契約（1年＋オプトアウト付）";
          recordCareerHighlight(`⛺ 越年FA膠着の末、2月キャンプ直前に${campTeamName}と${campContractLabel}（${formatMoney(player.salary)}円）で契約。`);
          return { moved: true, log: `<span style="color:#2b6cb0; font-weight:bold;">⛺ 【越年FA・2月キャンプ直前契約】 ${campTeamName}と${campContractLabel}（${formatMoney(player.salary)}円）を結び、再起を図ります！</span><br>` };
        }
      } else {
        await showAlertModal(
          "📭 越年FA膠着・獲得オファーなし",
          "12月のウィンターミーティング・年明けを越えて2月のスプリングトレーニング直前まで粘りましたが、メジャー他球団およびキャンプ招待枠からの獲得オファーは1件も届きませんでした…。",
          "次へ"
        );
      }
    } else {
      await showAlertModal(
        "📭 MLB FA：獲得オファーなし",
        "メジャー他球団のFA市場に打診しましたが、獲得オファーは1件も届きませんでした…。",
        "次へ"
      );
    }
    player.declinedMlbQOThisOffseason = false;
    player._declinedQOThisOffseason = false;
    return { moved: false, noOffers: true, log: "" };
  }

  const candidates = Object.keys(mlbTeamsData).filter(k => player.leagueMode !== "MLB" || String(k) !== String(player.teamKey));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const offers = candidates.slice(0, offerCount).map(teamKey => {
    const t = mlbTeamsData[teamKey];
    const tmProfOff = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(teamKey, player) : { phase: "BALANCED", marketTier: "MID", phaseShort: "PO争い", marketLabel: "中堅" };
    const marketOfferMult = tmProfOff.marketTier === "BIG" ? 1.08 : (tmProfOff.marketTier === "SMALL" ? 0.88 : 1.00);
    const hrLabel = t.pfHR >= 1.2 ? "本塁打○" : (t.pfHR <= 0.85 ? "本塁打△" : "標準");
    const phaseShort = tmProfOff.phaseShort || "PO争い";
    const marketLabel = tmProfOff.marketLabel || "中堅";
    const rivalRating = generateRivalRating(true);
    const terms = buildMlbOfferTerms(lastSeasonStats, lastTitles, marketOfferMult, routeLabel, rolledNpbContractTier);
    const offLvl = terms.offeredMinorLevel || "3A";
    const startLabelShort = terms.startStatus === "MAJOR" ? "開幕メジャー" : `${offLvl}スタート`;
    let promoHint = "";
    if (terms.startStatus === "MINORS") {
      const nextStep = offLvl === "R" ? "1A" : (offLvl === "1A" ? "2A" : (offLvl === "2A" ? "3A" : "メジャー"));
      const gapScore = (offLvl === "3A" ? 60 : (offLvl === "2A" ? 55 : (offLvl === "1A" ? 50 : 45))) - avgAbility + Math.max(0, (rivalRating - 66) * 0.4);
      const distLbl = gapScore <= 0 ? "近い" : (gapScore <= 6 ? "標準" : "遠い");
      promoHint = `${nextStep}昇格:${distLbl}`;
    }

    const clauseParts = [];
    if (terms.hasOptOut) clauseParts.push(terms.optOutYear ? `${terms.optOutYear}年目オプトアウト` : "オプトアウト付");
    if (terms.hasNTC) clauseParts.push("NTC");
    if (terms.isUnder25Posting) clauseParts.push("25歳未満ルール");
    const clauseTxt = clauseParts.length > 0 ? `｜${clauseParts.join("・")}` : "";

    const mlbDispName = typeof formatOfferTeamName === "function" ? formatOfferTeamName(teamKey, "MLB", t.name) : t.name;
    return {
      teamKey,
      teamName: t.name,
      leagueMode: "MLB",
      years: terms.years,
      annualSalary: terms.annualSalary,
      majorSalary: terms.majorSalary,
      minorSalary: terms.minorSalary,
      hasOptOut: terms.hasOptOut,
      optOutYear: terms.optOutYear,
      hasNTC: terms.hasNTC,
      signingBonus: terms.signingBonus || 0,
      isUnder25Posting: Boolean(terms.isUnder25Posting),
      rivalRating,
      contractType: terms.contractType,
      startStatus: terms.startStatus,
      offeredMinorLevel: offLvl,
      phaseShort,
      marketLabel,
      hrLabel,
      promoHint,
      label: `🇺🇸 ${mlbDispName}｜${terms.salDisp}${clauseTxt}`
    };
  });

  // 時代別ポスティング形式（1998-2012: 最高額単独入札1球団独占 / 2013-2017: 上限2000万ドル複数球団 / 2018+: 現行全球団自由交渉）
  const _eraPostRuleTr = (routeLabel && /ポスティング/.test(routeLabel) && typeof getEraPostingRules === "function")
    ? getEraPostingRules(player)
    : null;
  let effectiveOffers = offers;
  if (_eraPostRuleTr && _eraPostRuleTr.systemType === "BID_EXCLUSIVE" && offers.length > 0) {
    const topBid = offers[0];
    effectiveOffers = [{ ...topBid, label: `🔒【最高額入札・独占交渉権】${topBid.label}` }];
  } else if (_eraPostRuleTr && _eraPostRuleTr.systemType === "CAP_20M" && _eraPostRuleTr.maxOfferClubs) {
    effectiveOffers = offers.slice(0, _eraPostRuleTr.maxOfferClubs).map(o => ({ ...o, label: `${o.label}（上限$20M制）` }));
  }
  // FA・ポスティング時は獲得オファー全球団（上限なし）、放出・戦力外時は最大4件に整理
  const isFaOrPostingNoCap = options.allowStay !== false && !options.isReleased && !(routeLabel && /ノンテンダー|リリース|DFA|戦力外|自由契約/.test(routeLabel));
  const choices = buildOffseasonTransferChoices(
    { isReleaseOrCut: !isFaOrPostingNoCap, maxOffers: 4 },
    effectiveOffers
  );
  // 超大型FA契約時の「後払い契約（Deferred Money）」オプション（強豪球団向け）
  const megaOffer = offers.find(o => o.contractType === "MAJOR_GUARANTEED" && (o.years || 1) >= 4 && (o.annualSalary || 0) >= 120000 && ((mlbTeamsData[o.teamKey]?.teamStrength || 4) >= 4));
  if (megaOffer) {
    const megaTeamName = mlbTeamsData[megaOffer.teamKey].name;
    const defRate = 0.30;
    const immSal = Math.round((megaOffer.annualSalary * (1 - defRate)) / 100) * 100;
    const defPerYr = megaOffer.annualSalary - immSal;
    const bonusYears = Math.min(13, megaOffer.years + 1);
    const defOffer = {
      ...megaOffer,
      years: bonusYears,
      annualSalary: immSal,
      majorSalary: immSal,
      isDeferredContract: true,
      deferredAnnual: defPerYr,
      deferredTotal: defPerYr * bonusYears
    };
    const megaDispName = typeof formatOfferTeamName === "function" ? formatOfferTeamName(megaOffer.teamKey, "MLB", megaTeamName) : megaTeamName;
    choices.push({
      label: `💎 【後払い契約】 ${megaDispName}｜${bonusYears}年 即時年俸${formatMoney(immSal)}円（後払い総額${formatMoney(defOffer.deferredTotal)}円）`,
      value: defOffer
    });
  }
  const allowStay = options.allowStay !== false
    && !options.isReleased
    && !(routeLabel && /ノンテンダー|リリース|DFA|戦力外|自由契約/.test(routeLabel));
  if (!allowStay) {
    choices.push({ label: "📭 オファーを見送る（自由契約のまま他リーグ・引退へ進む）", value: null });
  } else if (routeLabel && routeLabel.includes("マイナーFA")) {
    choices.push({ label: `🤝 オファーを見送り、現球団傘下（${getMlbMinorLevel(player)}）との再契約交渉へ戻る`, value: null });
  } else {
    const stayPreviewText = options.stayPreviewLabel
      ? options.stayPreviewLabel
      : (player.leagueMode === "MLB"
        ? buildMlbOfferTerms(lastSeasonStats, lastTitles, 1.0, "MLB残留").salDisp
        : buildNpbStayOffer(lastSeasonStats, lastTitles).label);
    choices.push({ label: `🤝 オファーを見送り現在の球団に残る（${stayPreviewText}）`, value: null });
  }

  const hasGuaranteed = offers.some(o => o.contractType === "MAJOR_GUARANTEED");
  const qoNote = hasQoPenalty ? "\n（※QO拒否に伴うドラフト指名権喪失ペナルティにより、中堅・資金難球団が手を引いてオファー数が絞られています）" : "";
  const mlbCtxOffer = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "MLB") : null;
  const evalLgMlb = player.leagueMode === "MLB"
    ? "MLB"
    : (mlbCtxOffer ? mlbCtxOffer.originLg : "NPB");
  const originDescMlb = mlbCtxOffer
    ? (mlbCtxOffer.isHomeTarget
      ? "母国アメリカでのキャリアが評価され、"
      : `${evalLgMlb}での実績が評価され、`)
    : "";
  const offerIntro = (hasGuaranteed
    ? `${originDescMlb}メジャー球団から大型オファーが届きました！`
    : (mlbCtxOffer ? mlbCtxOffer.offerArriveText : "MLB球団から獲得オファーが届きました！")) + qoNote;

  const posTagMlb = getOffseasonPositionTag(`${routeLabel || "海外挑戦"}により移籍交渉可能`);
  if (options.previewOnly) {
    const previewOfferChoices = choices.filter(c => c && c.value);
    return {
      previewOnly: true,
      offerCount: offers.length,
      offers,
      choices: previewOfferChoices,
      offerChoices: previewOfferChoices,
      hasQoPenalty,
      offerIntro,
      modalTitle: `🗽 ${routeLabel}：${mlbCtxOffer && mlbCtxOffer.isHomeTarget ? "MLB FA・移籍オファー" : "MLB球団オファー"}（${offers.length}球団）`
    };
  }
  // Ver 4.28: ポスティング・MLB挑戦時オークションもタイトルクリック解放（isDevPreviewUnlocked）時のみ発動
  let handledByPostingAuction = false;
  if (typeof isDevPreviewUnlocked === "function" && isDevPreviewUnlocked() && typeof showGlobalAuctionModal === "function" && offers.length >= 2) {
    const postCands = offers.slice(0, 6).map((o, idx) => {
      const tName = (typeof mlbTeamsData !== "undefined" && mlbTeamsData[o.teamKey]) ? mlbTeamsData[o.teamKey].name : (o.teamKey || "MLB球団");
      const salVal = Number(o.annualSalary || o.majorSalary || o.minorSalary || 12000);
      const yrsVal = Number(o.years || 1);
      return {
        id: `post_mlb_${idx}`,
        league: "MLB",
        teamName: tName,
        salary: salVal,
        years: yrsVal,
        roleNote: o.contractBadge || o.salDisp || "MLB獲得オファー",
        extraPerk: o.hasOptOut ? "🚀 オプトアウト条項付き" : (o.hasNTC ? "🛡️ トレード拒否権(NTC)" : ""),
        tags: [
          yrsVal >= 2 ? "📈複数年保証" : "🌶️超シビア単年",
          o.startStatus === "MAJOR" ? "🛡️開幕メジャー" : "🔥3Aスタート"
        ],
        rawOffer: o
      };
    });
    const stayChoicePost = choices.find(c => c && !c.value);
    if (stayChoicePost) {
      const curLgP = (player && player.leagueMode) || "NPB";
      const curTeamP = (typeof getTeamDisplayName === "function" && player && player.teamKey) ? getTeamDisplayName(player.teamKey) : "現球団";
      postCands.unshift({
        id: "post_stay",
        league: curLgP,
        teamName: `${curTeamP}（見送り・残留）`,
        salary: Math.max(1000, Number(player && player.salary) || 5000),
        years: 1,
        roleNote: String(stayChoicePost.label || "ポスティングを見送り現球団残留").slice(0, 46),
        extraPerk: "🏠 現球団に残留して再挑戦",
        isStay: true,
        rawOffer: null
      });
    }

    const postAucRes = await showGlobalAuctionModal({
      title: `🗽 【${routeLabel || "ポスティング"} 一斉入札オークション】MLB ${offers.length}球団が激突！`,
      subtitle: "各球団が3秒間で契約総額・年俸・条項を競り上げます（見送り・残留も選択可）",
      mode: "GLOBAL",
      allowFallbackBoard: true,
      candidates: postCands
    });
    if (postAucRes && !postAucRes.fallbackBoard && postAucRes.chosen) {
      handledByPostingAuction = true;
      if (postAucRes.chosen.isStay) {
        chosen = null;
      } else if (postAucRes.chosen.raw) {
        const pickedPost = postAucRes.chosen.raw;
        if (typeof pickedPost.annualSalary === "number" && postAucRes.finalSalary > pickedPost.annualSalary) {
          pickedPost.annualSalary = postAucRes.finalSalary;
        }
        if (typeof pickedPost.majorSalary === "number" && postAucRes.finalSalary > pickedPost.majorSalary) {
          pickedPost.majorSalary = postAucRes.finalSalary;
        }
        if (typeof pickedPost.years === "number" && postAucRes.finalYears > pickedPost.years) {
          pickedPost.years = postAucRes.finalYears;
        }
        chosen = pickedPost;
      }
    }
  }
  if (!handledByPostingAuction) {
    chosen = await triggerEvent({
      title: `🗽 ${routeLabel}：${mlbCtxOffer && mlbCtxOffer.isHomeTarget ? "MLB FA・移籍オファー" : "MLB球団オファー"}（${offers.length}球団）`,
      text: `${posTagMlb}\n${offerIntro}\n来季からプレーする球団を選択してください（MLBは162試合制です）。`,
      choices
    });
  }
  } // end if (!chosen)

  if (!chosen) {
    return { moved: false, log: "" };
  }

  let physicalCheckNote = "";
  const physAge = player.age || 25;
  const hasInjuryHistoryPhys = Boolean(player.hadMajorInjuryForComeback)
    || (player.seasonInjuryGames || 0) >= 45
    || (player.injuryGamesLeft || 0) >= 25;
  if (
    !options._skipPhysicalCheck
    && chosen.contractType === "MAJOR_GUARANTEED"
    && (chosen.years || 1) >= 2
    && (hasInjuryHistoryPhys || physAge >= 33)
  ) {
    const physProb = Math.max(
      0.12,
      Math.min(0.22, 0.12 + (hasInjuryHistoryPhys ? 0.06 : 0) + (physAge >= 35 ? 0.04 : 0))
    );
    if (Math.random() < physProb) {
      const physTeamName = (mlbTeamsData[chosen.teamKey] && mlbTeamsData[chosen.teamKey].name) || "移籍先球団";
      const origYrsPhys = chosen.years;
      const origSalPhys = chosen.annualSalary;
      const useShortYearsRev = origYrsPhys >= 3 && Math.random() < 0.50;
      const revYearsPhys = useShortYearsRev ? Math.max(1, origYrsPhys - (origYrsPhys >= 5 ? 2 : 1)) : origYrsPhys;
      const revSalPhys = useShortYearsRev
        ? origSalPhys
        : Math.max(12000, Math.round((origSalPhys * 0.85) / 500) * 500);
      const revDescPhys = useShortYearsRev
        ? `契約年数を短縮（${origYrsPhys}年 ➔ ${revYearsPhys}年 / 年俸${formatMoney(revSalPhys)}円）`
        : `年俸15%減＋出来高型へ修正（${revYearsPhys}年 / 基本年俸${formatMoney(revSalPhys)}円＋出場出来高枠）`;
      const physReasonTxt = hasInjuryHistoryPhys
        ? "過去の故障歴に絡む古傷の懸念"
        : `${physAge}歳という年齢に伴うメディカル面のリスク`;

      const physPick = await triggerEvent({
        title: "🏥 フィジカルチェック（身体検査）で懸念発覚！",
        policyKey: "physical_renegotiation",
        forceShow: true,
        text: `${physTeamName}との複数年契約（${origYrsPhys}年 年俸${formatMoney(origSalPhys)}円）の基本合意後に行われた【フィジカルチェック（身体検査）】で、${physReasonTxt}が発覚しました！\n\n球団側は当初条件の撤回を通知し、リスクを織り込んだ修正契約を提示しています：\n・修正条件：${revDescPhys}`,
        choices: [
          { label: `✍️ 修正契約を受諾してサインする（${revYearsPhys}年 年俸${formatMoney(revSalPhys)}円）`, value: "accept_revised" },
          { label: "🚪 契約を白紙に戻してFA市場へ戻る（単年再起オファー等へ）", value: "void_return" }
        ]
      });

      if (physPick === "accept_revised") {
        const revOptOutYrs = chosen.hasOptOut && revYearsPhys >= 2
          ? Math.min(chosen.optOutYear || 1, Math.max(1, revYearsPhys - 1))
          : 0;
        chosen = {
          ...chosen,
          years: revYearsPhys,
          annualSalary: revSalPhys,
          majorSalary: revSalPhys,
          minorSalary: chosen.startStatus === "MAJOR" ? revSalPhys : chosen.minorSalary,
          hasOptOut: revYearsPhys >= 2 && Boolean(chosen.hasOptOut),
          optOutYear: revOptOutYrs,
          mlbOptOutAfterYear1: revYearsPhys >= 2 && revOptOutYrs === 1,
          hasNTC: revYearsPhys >= 3 && Boolean(chosen.hasNTC)
        };
        recordCareerHighlight(`🏥 ${physTeamName}とのフィジカルチェックで懸念が発覚するも、修正契約（${revDescPhys}）を受諾し入団合意。`);
        physicalCheckNote = `<br><span style="color:#b45309; font-size:12.5px;">🏥 【身体検査再交渉】 フィジカルチェックでの懸念を受け、${revDescPhys}の修正契約で合意しました。</span>`;
      } else {
        recordCareerHighlight(`🏥 ${physTeamName}との複数年契約がフィジカルチェックの懸念で白紙となり、FA市場へ戻る。`);
        const rebCandidates = Object.keys(mlbTeamsData).filter(k => (player.leagueMode !== "MLB" || String(k) !== String(player.teamKey)) && String(k) !== String(chosen.teamKey));
        for (let i = rebCandidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [rebCandidates[i], rebCandidates[j]] = [rebCandidates[j], rebCandidates[i]];
        }
        const rebKey1 = rebCandidates[0] || chosen.teamKey;
        const rebKey2 = rebCandidates[1] || rebKey1;
        const rebTeam1 = mlbTeamsData[rebKey1].name;
        const rebTeam2 = mlbTeamsData[rebKey2].name;
        const rebDisp1 = typeof formatOfferTeamName === "function" ? formatOfferTeamName(rebKey1, "MLB", rebTeam1) : rebTeam1;
        const rebDisp2 = typeof formatOfferTeamName === "function" ? formatOfferTeamName(rebKey2, "MLB", rebTeam2) : rebTeam2;
        const pillowSal = Math.max(15000, Math.round((origSalPhys * (0.62 + Math.random() * 0.14)) / 500) * 500);
        const splitMajSal = Math.max(13000, Math.round((pillowSal * 0.70) / 500) * 500);
        const splitMinSal = Math.round((1600 + Math.random() * 400) / 100) * 100;

        const rebOffer1 = {
          teamKey: rebKey1,
          years: 1,
          annualSalary: pillowSal,
          majorSalary: pillowSal,
          minorSalary: pillowSal,
          signingBonus: 0,
          hasOptOut: true,
          optOutYear: 1,
          mlbOptOutAfterYear1: true,
          hasNTC: false,
          contractType: "MAJOR_GUARANTEED",
          startStatus: "MAJOR",
          offeredMinorLevel: "3A",
          contractBadge: "🔥 ピロー再起契約",
          salDisp: `1年＋オプトアウト付 年俸${formatMoney(pillowSal)}円`,
          rivalRating: generateRivalRating(true)
        };
        const rebOffer2 = {
          teamKey: rebKey2,
          years: 1,
          annualSalary: splitMinSal,
          majorSalary: splitMajSal,
          minorSalary: splitMinSal,
          signingBonus: 0,
          hasOptOut: false,
          optOutYear: 0,
          mlbOptOutAfterYear1: false,
          hasNTC: false,
          contractType: "SPLIT_CONTRACT",
          startStatus: "MINORS",
          offeredMinorLevel: "3A",
          contractBadge: "📝 スプリット単年",
          salDisp: `1年 メジャー時${formatMoney(splitMajSal)}円 / マイナー時${formatMoney(splitMinSal)}円`,
          rivalRating: generateRivalRating(true)
        };

        const rebChoice = await triggerEvent({
          title: "📭 契約白紙・FA市場での単年再起オファー",
          text: `${physTeamName}との複数年契約を白紙に戻し、FA市場へ戻りました。\nメディカルリスクを抱える状況ながらも、他球団からリスクを抑えた単年再起オファーが届いています。`,
          choices: [
            { label: `🔥 ${rebDisp1}｜ピロー契約（1年＋オプトアウト付 / 年俸${formatMoney(pillowSal)}円）`, value: rebOffer1 },
            { label: `📝 ${rebDisp2}｜スプリット単年契約（昇格時${formatMoney(splitMajSal)}円 / マイナー${formatMoney(splitMinSal)}円）`, value: rebOffer2 },
            { label: "🚪 どのオファーも見送る（現球団残留・他リーグ検討へ）", value: null }
          ]
        });

        if (!rebChoice) {
          return {
            moved: false,
            voidedByPhysical: true,
            log: `<span style="color:#b45309; font-weight:bold;">🏥 【身体検査破談】 ${physTeamName}との契約を白紙に戻し、単年再起オファーも見送りました。</span><br>`
          };
        }
        chosen = rebChoice;
        physicalCheckNote = `<br><span style="color:#b45309; font-size:12.5px;">🏥 【契約白紙→単年再起】 ${physTeamName}との身体検査破談を経て、FA市場から単年再起契約を勝ち取りました！</span>`;
      }
    }
  }

  const prevLeagueBeforeMlb = player.leagueMode;
  if (prevLeagueBeforeMlb !== "MLB") {
    if (prevLeagueBeforeMlb === "NPB") {
      player.npbLastTeamKey = player.teamKey;
      player.savedNpbFaState = (routeLabel && routeLabel.includes("ポスティング"))
        ? {
          faTotalDays: player.faTotalDays || 0,
          overseasFaDays: player.overseasFaDays || 0,
          faRequirementDays: player.faRequirementDays || 1015
        }
        : null;
    }
    if (prevLeagueBeforeMlb === "KBO" && ((routeLabel && routeLabel.includes("ポスティング")) || (typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(player, "KBO")))) {
      player.kboPostedFromTeamKey = player.teamKey;
      player.wasKboPostedToMlb = true;
    }
    if (prevLeagueBeforeMlb === "CPBL") {
      player.cpblOriginTeam = player.teamKey;
      player.cpblLeftYear = player.calendarYear;
    }
    if (typeof player.mlbServiceDays !== "number") player.mlbServiceDays = 0;
    player.mlbSeasonServiceDays = 0;
  }
  const oldTeamName = getTeamInfo(player.teamKey).name;
  const newTeamName = mlbTeamsData[chosen.teamKey].name;

  const prevCareerMlbOpts = (prevLeagueBeforeMlb === "MLB" || player.hasPlayedMLB)
    ? (typeof player.mlbOptionsRemaining === "number"
      ? player.mlbOptionsRemaining
      : (typeof player.mlbOptionsLeft === "number"
        ? player.mlbOptionsLeft
        : (typeof player._savedMlbOptionsRemaining === "number" ? player._savedMlbOptionsRemaining : null)))
    : (typeof player._savedMlbOptionsRemaining === "number" ? player._savedMlbOptionsRemaining : null);
  clearForeignLeagueTransientState("MLB");
  player.leagueMode = "MLB";
  player.hasPlayedMLB = true;
  player.mlbRosterStatus = chosen.startStatus || "MAJOR";
  if (player.mlbRosterStatus === "MINORS") {
    player.mlbMinorLevel = chosen.offeredMinorLevel || "3A";
  }
  player.mlbYearsAtCurrentLevel = 1;
  player.isIkusei = false;
  player.ikuseiType = "NONE";
  if (player.draftRank === "IKUSEI") {
    if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = "IKUSEI";
    player.wasDraftedIkusei = true;
    player.draftRank = null;
  }
  player.mlbContractType = chosen.contractType || "MAJOR_GUARANTEED";
  const isMinorFaOrReleaseEntry = Boolean((routeLabel && /マイナーFA|リリース|自由契約|ノンテンダー/.test(routeLabel)) || options.isReleased);
  const isSingleYearMinorContract = player.mlbRosterStatus === "MINORS" && player.mlbContractType !== "MAJOR_GUARANTEED" && (chosen.years || 1) <= 1;
  player.mlbSignedAsMinorFAOrReleased = isMinorFaOrReleaseEntry && isSingleYearMinorContract;
  if (!player.mlbYearsCount || player.mlbYearsCount < 1) player.mlbYearsCount = 1;
  if (typeof player.mlbMajorSeasonsCount !== "number") {
    if (prevLeagueBeforeMlb === "MLB" && (player.mlbServiceDays || 0) > 0) {
      player.mlbMajorSeasonsCount = Math.max(1, Math.ceil((player.mlbServiceDays || 0) / 172));
    } else {
      player.mlbMajorSeasonsCount = (player.mlbRosterStatus === "MAJOR" ? 1 : 0);
    }
  } else if (player.mlbMajorSeasonsCount === 0 && player.mlbRosterStatus === "MAJOR") {
    player.mlbMajorSeasonsCount = 1;
  }
  player.mlbIsVeteranFA = resolveMlbVeteranFaStatus(player, {
    fromLeague: prevLeagueBeforeMlb,
    isUnder25Posting: Boolean(chosen.isUnder25Posting),
    contractType: player.mlbContractType
  });
  player.mlbOptOutAfterYear1 = Boolean(chosen.hasOptOut && (chosen.optOutYear || 2) <= 1);
  player.mlbHasMinorOptOut = player.mlbContractType === "MINOR_INVITE" && !player.mlbIsLowStudyRoute;
  player.mlbMajorSalary = chosen.majorSalary || chosen.annualSalary;
  player.mlbMinorSalary = chosen.minorSalary || chosen.annualSalary;
  if (chosen.isDeferredContract && (chosen.deferredTotal || 0) > 0) {
    player.deferredMoneyTotal = (player.deferredMoneyTotal || 0) + chosen.deferredTotal;
    player.funds = getFunds() + Math.round(chosen.deferredTotal * 0.15); // 契約時前渡＆将来受取枠
    recordCareerHighlight(`💎 ${newTeamName}と後払い契約（Deferred Money：後払い総額${formatMoney(chosen.deferredTotal)}円）を締結し、豪華補強に貢献。`);
  }
  player.mlbMajorGamesThisYear = 0;
  player.mlbHasReached40Man = (player.mlbRosterStatus === "MAJOR" || player.mlbContractType === "MAJOR_GUARANTEED");
  const resolvedMlbOpts = prevCareerMlbOpts !== null ? prevCareerMlbOpts : 3;
  player.mlbOptionsRemaining = resolvedMlbOpts;
  player.mlbOptionsLeft = resolvedMlbOpts;
  player._savedMlbOptionsRemaining = resolvedMlbOpts;
  player._mlbOptionDemotionsThisSeason = 0;
  player._mlbMinorMonthsThisSeason = 0;
  if (prevLeagueBeforeMlb !== "MLB") {
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
  }
  player.mlbOutrightedCount = 0;
  player.isRule5PickThisYear = false;
  player.hasMlbOptOut = Boolean(chosen.hasOptOut);
  player.mlbOptOutYear = chosen.optOutYear || 0;
  player.mlbOptOutAfterYear1 = Boolean(chosen.mlbOptOutAfterYear1 || chosen.optOutYear === 1);
  player.hasMlbNoTradeClause = Boolean(chosen.hasNTC);
  player.hasNoTradeClause = Boolean(chosen.hasNTC);
  player.hasMlbClubOption = Boolean(chosen.hasClubOption);
  player.mlbClubOptionSalary = chosen.hasClubOption ? (chosen.clubOptionSalary || 0) : 0;
  player.mlbClubOptionBuyout = chosen.hasClubOption ? (chosen.clubOptionBuyout || 0) : 0;
  player.mlbDeferredAnnualAmount = chosen.isDeferredContract ? (chosen.deferredAnnualAmount || 0) : 0;
  player.mlbDeferredRatio = chosen.isDeferredContract ? (chosen.deferredRatio || 0) : 0;
  player.nriOptOutCheckedThisYear = false;
  initMLBAdaptationProfile();
  player.teamKey = chosen.teamKey;
  player.uniformNumber = assignRealisticUniformNumber(player, {
    teamKey: chosen.teamKey,
    leagueMode: "MLB",
    isIkusei: false,
    mlbRosterStatus: player.mlbRosterStatus,
    mlbContractType: player.mlbContractType,
    isMajorMove: player.mlbRosterStatus !== "MINORS" && player.mlbContractType !== "MINOR_INVITE"
  });
  recordPlayerTeamMove(false, true);
  player.mlbSameTeamYears = 0;
  player.rivalRating = chosen.rivalRating || generateRivalRating(true);
  player.salary = player.mlbRosterStatus === "MAJOR" ? Math.max(12000, chosen.annualSalary || player.mlbMajorSalary || 12000) : chosen.annualSalary;
  player.contractYearsLeft = chosen.years;
  player.contractAnnualSalary = chosen.majorSalary || chosen.annualSalary;
  player.isMultiYearContract = chosen.years >= 2;
  player.mlbContractElapsedYears = 0;
  updateMLBSplitEffectiveSalary();
  player.hasDomesticFA = false;
  player.faTotalDays = 0;
  if ((chosen.signingBonus || 0) > 0) {
    player.funds = getFunds() + chosen.signingBonus;
    player.totalSalary += chosen.signingBonus;
  }
  if (chosen.isUnder25Posting) {
    player.mlbUnder25Rule = true;
    player.managerTrust = 62;
  } else {
    player.managerTrust = 55;
  }
  player.fanSupport = Math.min(100, player.fanSupport + 10);

  const startLabel = player.mlbRosterStatus === "MINORS" ? `${player.mlbMinorLevel || "3A"}スタート` : "メジャー枠";
  let postingFeeNote = "";
  if (routeLabel && (routeLabel.includes("ポスティング") || routeLabel.includes("旅外"))) {
    let feeMan = 0;
    if (chosen.isUnder25Posting || (chosen.signingBonus || 0) > 0) {
      feeMan = Math.round((chosen.signingBonus || 0) * 0.25);
    } else {
      const totMan = (chosen.majorSalary || chosen.annualSalary) * (chosen.years || 1);
      if (totMan <= 375000) feeMan = Math.round(totMan * 0.20);
      else if (totMan <= 750000) feeMan = Math.round(375000 * 0.20 + (totMan - 375000) * 0.175);
      else feeMan = Math.round(375000 * 0.20 + 375000 * 0.175 + (totMan - 750000) * 0.15);
    }
    if (feeMan > 0) {
      postingFeeNote = `<br><span style="color:#475569; font-size:12.5px;">💰 【ポスティング譲渡金】 旧球団（${oldTeamName}）へ譲渡金 約${formatMoney(feeMan)}円が発生しました。</span>`;
    }
  }
  const mlbContractTermDisp = chosen.years >= 2
    ? `${chosen.years}年 総額${formatMoney(chosen.annualSalary * chosen.years)}円`
    : `単年 年俸${formatMoney(chosen.annualSalary)}円`;
  recordCareerHighlight(`🗽 ${routeLabel}で${oldTeamName}からMLB ${newTeamName}へ移籍（${chosen.years}年 年俸${formatMoney(chosen.annualSalary)}円）。`);
  return {
    moved: true,
    log: `<span style="color: #2b6cb0; font-size: 14px; font-weight: bold;">🗽 【${routeLabel}】 ${oldTeamName}からMLB ${newTeamName}（${startLabel}）へ移籍決定！ ${mlbContractTermDisp}の契約！</span>${postingFeeNote}${physicalCheckNote}<br>`
  };
}

/**
 * 日本のドラフトを経ずに海外（MLB直行・KBO・CPBL）でプレーした選手が初めて日本球界（NPB）へ来る際の「逆輸入ドラフト会議」処理。
 * 実績・能力・年齢から指名順位（1位競合〜6位・育成・指名漏れ）を決定する。
 */
async function returnViaNPBDraftFromDirectMLB(isFromDFA = false, sourceLeagueLabel = null) {
  const isAsianSource = sourceLeagueLabel === "KBO" || sourceLeagueLabel === "CPBL";
  const srcTag = isAsianSource ? sourceLeagueLabel : "MLB";
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const car1 = player.career1 || {};
  const mlbTitles = (player.mlbTitlesCount || 0) + (player.mlbMvpCount || 0);
  const mlbPedDraft = !isAsianSource ? getMlbPedigreeForNpb(player) : null;

  let mlbPerfPts = 0;
  let mlbSummaryText = "";
  if (player.isPitcher) {
    const carG = Math.max(car1.g || 0, mlbPedDraft ? mlbPedDraft.mlbCareerG : 0);
    const carGS = car1.gs || 0;
    const carIpOuts = Math.max(car1.ipOuts || 0, mlbPedDraft ? mlbPedDraft.mlbCareerIpOuts : 0);
    const carIP = carIpOuts / 3;
    const carW = car1.w || 0;
    const carL = car1.l || 0;
    const carSV = car1.sv || 0;
    const carHLD = car1.hld || 0;
    const carSO = car1.so || 0;
    const pr = calcPitcherRates({ ...car1, g: carG, ipOuts: carIpOuts });
    const carEra = parseFloat(pr.era);

    mlbPerfPts += Math.min(26, carIP * 0.065 + carG * 0.14);
    mlbPerfPts += Math.min(24, carW * 0.85 + carSV * 0.55 + carHLD * 0.35);
    if (mlbPedDraft && mlbPedDraft.mlbCareerG > 0) {
      mlbPerfPts += Math.min(22, Math.max(0, mlbPedDraft.mlbCareerWar) * 7.5);
      mlbPerfPts += Math.min(12, carIP * 0.06 + carG * 0.12);
    }
    if (carIP >= 30 && !isNaN(carEra)) {
      if (carEra <= 2.80) mlbPerfPts += 16;
      else if (carEra <= 3.50) mlbPerfPts += 11;
      else if (carEra <= 4.20) mlbPerfPts += 5;
      else if (carEra >= 5.20) mlbPerfPts -= 4;
    } else if (carG === 0) {
      mlbPerfPts -= 6;
    }
    mlbSummaryText = carG > 0
      ? `${srcTag}通算 ${carG}登板(${carGS}先発) ${carW}勝${carL}敗 ${carSV}S ${carHLD}H / ${formatInnings(carIpOuts)}回 ${carSO}奪三振 / 防御率${pr.era}${mlbPedDraft ? ` / WAR ${mlbPedDraft.mlbCareerWar.toFixed(1)}` : ""}`
      : `${srcTag}1軍登板なし（ファーム中心）`;
  } else {
    const carG = Math.max(car1.g || 0, mlbPedDraft ? mlbPedDraft.mlbCareerG : 0);
    const carAB = car1.ab || 0;
    const carPA = Math.max((car1.ab || 0) + (car1.bb || 0) + (car1.hbp || 0) + (car1.sf || 0), mlbPedDraft ? mlbPedDraft.mlbCareerPA : 0);
    const carH = car1.h || 0;
    const carHR = car1.hr || 0;
    const carRBI = car1.rbi || 0;
    const carSB = car1.sb || 0;
    const r = calcRates(car1);
    const carOps = parseFloat(r.ops) || 0;

    mlbPerfPts += Math.min(25, carG * 0.045 + carH * 0.038 + carPA * 0.018);
    mlbPerfPts += Math.min(24, carHR * 0.50 + carRBI * 0.08 + carSB * 0.25);
    if (mlbPedDraft && mlbPedDraft.mlbCareerG > 0) {
      mlbPerfPts += Math.min(22, Math.max(0, mlbPedDraft.mlbCareerWar) * 7.5);
      mlbPerfPts += Math.min(12, carPA * 0.02 + carG * 0.05);
    }
    if (carAB >= 100) {
      if (carOps >= 0.840) mlbPerfPts += 16;
      else if (carOps >= 0.750) mlbPerfPts += 11;
      else if (carOps >= 0.680) mlbPerfPts += 5;
      else if (carOps < 0.600) mlbPerfPts -= 4;
    } else if (carG === 0) {
      mlbPerfPts -= 6;
    }
    mlbSummaryText = carG > 0
      ? `${srcTag}通算 ${carG}試合 / 打率${r.avg} ${carH}安打 ${carHR}本塁打 ${carRBI}打点 ${carSB}盗塁 / OPS ${r.ops}${mlbPedDraft ? ` / WAR ${mlbPedDraft.mlbCareerWar.toFixed(1)}` : ""}`
      : `${srcTag}1軍出場なし（ファーム中心）`;
  }

  const titlePts = (player.mlbTitlesCount || 0) * 12 + (player.mlbMvpCount || 0) * 15;
  const abilityPts = 22 + (avgAbility - 48) * 1.15;
  const agePenalty = player.age >= 33 ? (player.age - 32) * 3.5 : (player.age >= 29 ? (player.age - 28) * 1.2 : 0);
  const dfaPenalty = isFromDFA ? 5 : 0;
  const asianLeagueAdj = isAsianSource ? -12 : 0;
  const mlbResumeScore = Math.round(mlbPerfPts + titlePts + abilityPts + asianLeagueAdj - agePenalty - dfaPenalty + (Math.random() * 6 - 3));
  const forbidIkuseiDraft = (mlbPedDraft ? mlbPedDraft.forbidNpbIkusei : isNpbIkuseiForbiddenByMlbPedigree(player))
    || (typeof getTopLeagueVeteranPedigree === "function" && getTopLeagueVeteranPedigree(player).hasStrongMlbPedigree);
  const vetPedDraft = typeof getTopLeagueVeteranPedigree === "function"
    ? getTopLeagueVeteranPedigree(player)
    : { isMlbLegendTier: false, hasStrongMlbPedigree: false };

  // 指名漏れ判定（高齢・実績不足・能力低下時。ただしMLB 1軍実績保持者は指名漏れにしない）
  if (!forbidIkuseiDraft && !(vetPedDraft.hasStrongMlbPedigree && (player.age || 25) <= 38) && (mlbResumeScore < 14 || (player.age >= 36 && mlbResumeScore < 26) || avgAbility < 42)) {
    if (typeof playNpbDraftSnubBroadcast === "function") {
      await playNpbDraftSnubBroadcast({
        stageLabel: `${srcTag || "海外"}逆輸入`,
        scoutPt: Math.max(15, Math.min(75, mlbResumeScore + 18)),
        summaryText: mlbSummaryText
      });
    }
    if (isAsianSource && !isFromDFA) {
      await showAlertModal(
        "📭 NPBドラフト会議（逆輸入）：指名漏れ",
        `日本のドラフト会議を経ずに${srcTag}でプレーしていたためNPBドラフト会議にエントリーしましたが、どの球団からも指名はありませんでした…。\n\n【${srcTag}実績】 ${mlbSummaryText}\n（このまま${srcTag}の現球団に残留してプレーを続けます）`,
        `${srcTag}に残留する`
      );
      return `<span style="color: #744210; font-weight: bold;">📭 【NPBドラフト指名漏れ】 日本球界入りを目指しドラフト会議に臨みましたが指名はなく、${srcTag}に残留しました。</span><br>`;
    }
    const revFarmChoices = [
      { label: "🔥 日本の独立リーグへ進む（来年のNPBドラフトを目指す）", value: "indie" },
      { label: "🏭 日本の社会人野球へ進む（都市対抗・再ドラフトを目指す）", value: "corp" }
    ];
    if (typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
      rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age: player.age || 25 }).forEach(fo => {
        revFarmChoices.splice(1, 0, buildNpbFarmExpOfferChoice(fo, { kind: "npb_farm_exp", teamKey: fo.teamKey, salary: fo.salary }, { isProOrigin: false }));
      });
    }
    revFarmChoices.push({ label: "🎤 このまま現役を引退する", value: "retire" });
    const snubRevChoice = await triggerEvent({
      title: "📭 NPBドラフト会議（逆輸入）：指名漏れ",
      text: `日本のドラフト会議を経ずに海外へ挑戦していたため、NPB入りのためドラフト会議での指名を待ちましたが、どの球団からも指名はありませんでした…。\n\n【海外実績】 ${mlbSummaryText}\n今後の進路を選択してください。`,
      choices: revFarmChoices
    });
    if (snubRevChoice && typeof snubRevChoice === "object" && snubRevChoice.kind === "npb_farm_exp" && typeof enterNpbFarmExpansionLeague === "function") {
      const farmRevRes = await enterNpbFarmExpansionLeague(player.age || 25, `${srcTag || player.leagueMode || "MLB"}・NPB逆輸入ドラフト指名漏れ`, false, {
        teamKey: snubRevChoice.teamKey,
        salary: snubRevChoice.salary,
        preserveCareer: true,
        forceOriginType: "AMATEUR"
      });
      return (farmRevRes && farmRevRes.log) || "";
    }
    if (snubRevChoice === "indie" && typeof simulateIndependentLeagueForNPBReturn === "function") {
      const indRevRes = await simulateIndependentLeagueForNPBReturn({
        indieCountry: "JP",
        entryRoute: `${srcTag || player.leagueMode || "MLB"}・NPB逆輸入ドラフト指名漏れ`
      });
      if (indRevRes && indRevRes.enteredJpIndie) {
        cleanupMlbStatusOnLeave("JP_INDIE");
        player.indieYearsInRow = Math.max(1, player.indieYearsInRow || 1);
        player.isRetired = false;
        return indRevRes.log || "";
      }
      if (indRevRes && !indRevRes.retired && indRevRes.newTeam) {
        clearForeignLeagueTransientState("NPB");
        player.leagueMode = "NPB";
        player.hasPlayedNPB = true;
        player.teamKey = indRevRes.newTeam;
        player.salary = indRevRes.salary || 450;
        player.isIkusei = Boolean(indRevRes.isIkuseiContract);
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: indRevRes.newTeam,
          leagueMode: "NPB",
          isIkusei: player.isIkusei,
          isMajorMove: false
        });
        recordPlayerTeamMove(false, true);
        return `<span style="color:#2f855a; font-weight:bold;">🔥 【独立リーグ経由でNPB入り】 ${(typeof getEraTeamName === "function" ? getEraTeamName(indRevRes.newTeam) : null) || teamsData[indRevRes.newTeam].name}に入団しました！</span><br>`;
      }
      player.isRetired = true;
      return `<span style="color:#c53030; font-weight:bold;">📭 独立リーグ挑戦を経て現役引退となりました。</span><br>`;
    }
    if (snubRevChoice === "corp" && typeof simulateCorporateReturnFromPro === "function") {
      const corpRevRes = await simulateCorporateReturnFromPro("CHUKEN");
      if (corpRevRes && corpRevRes.retired) player.isRetired = true;
      return (corpRevRes && corpRevRes.log) || "";
    }
    player.isRetired = true;
    return `<span style="color: #c53030; font-weight: bold;">📭 【NPB逆輸入ドラフト指名漏れ】 日本球界入りを目指しドラフト指名を待ちましたが指名はなく、現役引退となりました。</span><br>`;
  }

  let draftRank = 6;
  let isKyogo = false;
  let isIkuseiDraft = false;
  let kyogoCount = 1;
  if (isAsianSource) {
    if (mlbResumeScore >= 66) draftRank = 4;
    else if (mlbResumeScore >= 48) draftRank = 5;
    else if (mlbResumeScore >= 34) draftRank = 6;
    else if (player.age <= 32) isIkuseiDraft = true;
    else draftRank = 6;
  } else {
    if (mlbResumeScore >= 76) {
      draftRank = 1;
      isKyogo = true;
      kyogoCount = Math.min(6, 2 + Math.floor((mlbResumeScore - 72) / 6));
    } else if (mlbResumeScore >= 62) {
      draftRank = 1;
    } else if (mlbResumeScore >= 50) {
      draftRank = 2;
    } else if (mlbResumeScore >= 39) {
      draftRank = 3;
    } else if (mlbResumeScore >= 29) {
      draftRank = 4;
    } else if (mlbResumeScore >= 21) {
      draftRank = Math.random() < 0.55 ? 5 : 6;
    } else if (player.age <= 29 && !forbidIkuseiDraft) {
      isIkuseiDraft = true;
    } else {
      draftRank = 6;
    }
    if (forbidIkuseiDraft) {
      isIkuseiDraft = false;
      if (vetPedDraft.isMlbLegendTier && (player.age || 25) <= 38) {
        draftRank = Math.min(draftRank, 2);
      } else if ((player.age || 25) <= 31 && mlbPedDraft && (mlbPedDraft.mlbCareerWar >= 1.0 || mlbPedDraft.mlbRecent2G >= 60 || mlbPedDraft.mlbCareerG >= 120)) {
        draftRank = Math.min(draftRank, 3);
      } else if (vetPedDraft.hasStrongMlbPedigree && (player.age || 25) <= 38) {
        draftRank = Math.min(draftRank, 3);
      }
    }
  }
  if (forbidIkuseiDraft) {
    isIkuseiDraft = false;
  }

  const npbKeys = Object.keys(teamsData);
  const draftedTeamKey = npbKeys[Math.floor(Math.random() * npbKeys.length)];
  const draftedTeam = teamsData[draftedTeamKey];

  // 逆輸入ドラフト順位に応じた初年度年俸（NPB新人選手契約規定：支配下上限1,600万円）・契約金
  let initSalary = 700;
  let draftSigningBonus = 0;
  if (isIkuseiDraft) {
    initSalary = 500;
    draftSigningBonus = 300;
  } else if (draftRank === 1) {
    initSalary = 1600;
    draftSigningBonus = 10000;
  } else if (draftRank === 2) {
    initSalary = 1200;
    draftSigningBonus = 7000;
  } else if (draftRank === 3) {
    initSalary = 900;
    draftSigningBonus = 4500;
  } else if (draftRank === 4) {
    initSalary = 800;
    draftSigningBonus = 3000;
  } else {
    initSalary = 700;
    draftSigningBonus = 2000;
  }

  const rankDisplay = isIkuseiDraft
    ? "育成ドラフト指名"
    : (isKyogo ? `ドラフト1位（${kyogoCount}球団競合）` : `ドラフト${draftRank}位`);

  const draftChoices = [
    { label: `🇯🇵 ${draftedTeam.name}（${rankDisplay} / 初年度年俸${formatMoney(initSalary)}円${draftSigningBonus > 0 ? `・${isIkuseiDraft ? "支度金" : "契約金"}${formatMoney(draftSigningBonus)}円` : ""}）に入団する`, value: "join" }
  ];
  if (isAsianSource) {
    draftChoices.push({ label: `🌏 指名を辞退し、${srcTag}の現球団に残留する`, value: "stay_overseas" });
  } else if (isFromDFA || player.age >= 30) {
    draftChoices.push({ label: "⚾ 指名を辞退し、このまま現役を引退する", value: "retire" });
  }

  const draftHtml = `
    <div class="draft-stage-banner" style="background:linear-gradient(135deg, #0f2537 0%, ${draftedTeam.bg || "#1d4ed8"} 100%);">
      <div class="draft-round-kicker">🎊 NPB逆輸入ドラフト｜${rankDisplay}</div>
      <div class="draft-team-call">${draftedTeam.name}</div>
      <div class="draft-player-call">${player.name}（${player.posName}・${srcTag}逆輸入）</div>
    </div>
    <div class="draft-contract-grid">
      <div class="draft-contract-cell">
        <span class="dc-lbl">🎯 指名順位</span>
        <span class="dc-val">${rankDisplay}</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">💴 ${isIkuseiDraft ? "支度金" : "契約金"}</span>
        <span class="dc-val" style="color:#b45309;">${formatMoney(draftSigningBonus)}円</span>
      </div>
      <div class="draft-contract-cell">
        <span class="dc-lbl">📄 初年度年俸</span>
        <span class="dc-val" style="color:#15803d;">${formatMoney(initSalary)}円</span>
      </div>
    </div>
    <div class="draft-meta-note">
      日本のドラフトを経ずに${srcTag}でプレーしていたためドラフト会議にかけられ、<b>${draftedTeam.name}</b> が交渉権を獲得しました！<br>
      <b>【${srcTag}実績】</b> ${mlbSummaryText}${!isAsianSource ? `（タイトル・表彰 ${mlbTitles}回）` : ""}
    </div>
  `;

  const decision = await triggerEvent({
    title: `🎊 NPBドラフト会議（${srcTag}逆輸入指名）：${rankDisplay}`,
    html: draftHtml,
    wide: true,
    forceShow: true,
    choices: draftChoices
  });

  if (decision === "stay_overseas") {
    return `<span style="color: #744210; font-weight: bold;">🌏 NPBドラフト指名を辞退し、${srcTag}でのプレー続行を選択しました。</span><br>`;
  }
  if (decision === "retire") {
    player.isRetired = true;
    return `<span style="color: #744210; font-weight: bold;">🎤 NPBドラフト指名を辞退し、現役引退を決断しました。</span><br>`;
  }

  clearForeignLeagueTransientState("NPB");
  player.leagueMode = "NPB";
  player.hasPlayedNPB = true;
  player.teamKey = draftedTeamKey;
  player.hasEnteredNPBDraft = true;
  player.draftRank = isIkuseiDraft ? "IKUSEI" : draftRank;
  if (player.initialDraftRank === undefined || player.initialDraftRank === null) player.initialDraftRank = player.draftRank;
  if (isIkuseiDraft) player.wasDraftedIkusei = true;
  player.isIkusei = isIkuseiDraft;
  player.ikuseiYears = isIkuseiDraft ? 1 : 0;
  player.ikuseiType = isIkuseiDraft ? "DRAFT" : "NONE";
  player.uniformNumber = assignRealisticUniformNumber(player, {
    teamKey: draftedTeamKey,
    leagueMode: "NPB",
    isIkusei: isIkuseiDraft,
    draftRank: isIkuseiDraft ? null : draftRank,
    isForeign: false
  });
  player.previousUniformNumber = null;
  recordPlayerTeamMove(false, true);
  player.rivalRating = generateRivalRating(false);
  player.salary = initSalary;
  if (draftSigningBonus > 0) {
    player.funds = getFunds() + draftSigningBonus;
    player.totalSalary = (player.totalSalary || 0) + draftSigningBonus;
  }
  player.contractYearsLeft = 0;
  player.contractAnnualSalary = 0;
  player.isMultiYearContract = false;
  player.hasDomesticFA = false;
  player.faTotalDays = 0;
  player.faRequirementDays = 1015;
  player.managerTrust = isIkuseiDraft ? 35 : (draftRank === 1 ? 68 : (draftRank <= 3 ? 58 : 48));
  player.npbReturnHysteresis = null;
  player.npbReturnRustMult = 0.99;
  player.hadMajorInjuryForComeback = false;
  player.justReturnedFromDirectMLB = true;

  const bonusTxtDraft = draftSigningBonus > 0 ? `・${isIkuseiDraft ? "支度金" : "契約金"}${formatMoney(draftSigningBonus)}円` : "";
  recordCareerHighlight(`🎊 ${srcTag}から逆輸入ドラフト（${rankDisplay}）で${draftedTeam.name}に入団（年俸${formatMoney(initSalary)}円${bonusTxtDraft}）。`);
  return `<span style="color: #2f855a; font-size: 14px; font-weight: bold;">🎊 【${srcTag}逆輸入ドラフト】 実績（${mlbSummaryText}）を引っ提げ、${draftedTeam.name}から【${rankDisplay}】指名を受けて日本球界入り！（年俸${formatMoney(initSalary)}円${bonusTxtDraft}）</span><br>`;
}

/**
 * MLBから母国リーグ（KBO・CPBL）へ復帰する際の球団オファー／ドラフト誘導
 * @param {boolean} [isFromDFA=false] MLB戦力外（DFA）からの復帰かどうか
 * @returns {Promise<string>}
 */
async function returnToHomeAsianLeagueFromMLB(isFromDFA = false, opts = {}) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const isKBO = hc === "KR";
  const flag = isKBO ? "🇰🇷" : "🇹🇼";
  const lgName = isKBO ? "KBO" : "CPBL";
  const poolObj = isKBO ? kboTeamsData : cpblTeamsData;
  const s = player.stats || {};
  const keys = getStatKeys(player.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const midSeasonReasonHome = (opts.midSeasonTeamG || 0) > 0 && player.leagueMode === "MLB" ? "DFA→母国復帰" : null;

  // 🇰🇷 KBOポスティング古巣拘束ルール
  if (isKBO && player.kboPostedFromTeamKey && poolObj[player.kboPostedFromTeamKey]) {
    const oldKey = player.kboPostedFromTeamKey;
    const oldName = poolObj[oldKey].name;
    const kboOfferPost = calculateKboReturnOffer(player);
    const retSal = kboOfferPost.salary;
    const retYrs = kboOfferPost.years || 1;
    const valLblPost = typeof getOfferValuationLabel === "function"
      ? getOfferValuationLabel(retSal, player.salary || 0, "KBO")
      : "";
    await showAlertModal(
      `🇰🇷 【KBO 古巣拘束ルール適用】 ${oldName}へ復帰`,
      `ポスティングシステムで海外移籍した選手がKBOへ戻る際は、規約により必ず元の所属球団へ復帰しなければなりません。\n\n古巣【${oldName}】と契約し、KBOへ復帰します（${kboOfferPost.yearsLabel} 年俸 ${formatMoney(retSal)}円 / ${kboOfferPost.tierLabel}${valLblPost ? ` / ${valLblPost}` : ""}）。`,
      `${oldName}へ復帰する`
    );
    applyCrossLeagueTransition("KBO", {
      teamKey: oldKey,
      salary: retSal,
      years: retYrs,
      contractYearsLeft: retYrs > 1 ? retYrs : 0,
      isIkusei: false,
      kboSlotType: null,
      managerTrust: 62,
      resetRivalRating: false,
      midSeasonReason: midSeasonReasonHome
    });
    recordCareerHighlight(`🇰🇷 ポスティング古巣拘束ルールによりMLBから古巣・${oldName}へKBO復帰（${kboOfferPost.yearsLabel} 年俸${formatMoney(retSal)}円）。`);
    return `<span style="color:#0f766e; font-weight:bold;">🇰🇷 【KBO古巣復帰（ポスティング規定）】 ${oldName}と契約し母国復帰しました！（${kboOfferPost.yearsLabel} 年俸${formatMoney(retSal)}円）</span><br>`;
  }

  // 🇰🇷 高卒直MLB / 🇹🇼 海歸（帰国組）ドラフトやり直し判定
  const hasPlayedHomePro = typeof hasPlayedHomeLeague === "function"
    ? hasPlayedHomeLeague(player, lgName)
    : (isKBO ? Boolean(player.hasPlayedKBO || (player.kboYearsCount || 0) > 0) : Boolean(player.hasPlayedCPBL || (player.cpblServiceYears || 0) > 0));
  const poolKeys = Object.keys(poolObj);
  const pickedKey = poolKeys[Math.floor(Math.random() * poolKeys.length)];
  const pickedName = poolObj[pickedKey].name;
  const minorEvalHome = typeof evaluateRecentMinorPerfAndPedigree === "function"
    ? evaluateRecentMinorPerfAndPedigree(player)
    : { minorRank: "AVERAGE", mlbCareerG: 0 };
  const mlbGHome = typeof getMlbCareerGames === "function" ? getMlbCareerGames(player) : 0;

  const runAsianHomeFallback = async (isDraftMiss) => {
    const indieBtn = isKBO
      ? "🇰🇷 韓国・京畿道独立リーグへ進み、再起を図る"
      : "🇹🇼 台湾社会人（城市隊）へ進み、再起を図る";
    const fbTitle = isDraftMiss
      ? `${flag} 【${lgName} 帰国ドラフト】指名漏れ`
      : `📭 ${lgName}：獲得オファーなし`;
    const fbText = isDraftMiss
      ? `${lgName}帰国ドラフトにエントリーしましたが、年齢・直近成績面の評価が厳しく、今回はどの球団からも指名されませんでした…。\n次の進路を選択してください。`
      : `母国${lgName}の各球団へ復帰を打診しましたが、今回は獲得オファーが届きませんでした…。\n次の進路を選択してください。`;
    const fbChoice = await triggerEvent({
      title: fbTitle,
      text: fbText,
      choices: [
        { label: indieBtn, value: "indie" },
        { label: "⚾ ユニフォームを脱ぎ、現役を引退する", value: "retire" }
      ]
    });
    if (fbChoice === "indie" && typeof simulateIndependentLeagueForNPBReturn === "function") {
      const indRes = await simulateIndependentLeagueForNPBReturn({ indieCountry: isKBO ? "KR" : "TW" });
      if (indRes && !indRes.retired && indRes.newTeam) {
        clearForeignLeagueTransientState(lgName);
        player.leagueMode = lgName;
        if (isKBO) player.hasPlayedKBO = true;
        else player.hasPlayedCPBL = true;
        player.teamKey = indRes.newTeam;
        player.kboSlotType = null;
        player.isIkusei = Boolean(indRes.isIkuseiContract);
        player.salary = indRes.salary || 400;
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.managerTrust = 54;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: indRes.newTeam,
          leagueMode: lgName,
          isIkusei: player.isIkusei,
          isForeign: false,
          isMajorMove: false
        });
        if (isKBO && !player.kboYearsCount) player.kboYearsCount = 1;
        recordPlayerTeamMove(false, true);
        const joinedNm = poolObj[indRes.newTeam]?.name || "母国球団";
        recordCareerHighlight(`${flag} MLB退団後、${isKBO ? "独立リーグ" : "社会人"}を経て${lgName}・${joinedNm}へ入団（年俸${formatMoney(player.salary)}円）。`);
        return `<span style="color:#0f766e; font-weight:bold;">${flag} 【${lgName}復帰】 ${isKBO ? "韓国独立リーグ" : "台湾社会人"}を経て${joinedNm}と契約しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
      }
    }
    player.isRetired = true;
    return `<span style="color:#c53030; font-weight:bold;">📭 【現役引退】 ${lgName}球団からの${isDraftMiss ? "指名" : "獲得オファー"}を得られず、現役引退となりました。</span><br>`;
  };

  if (!hasPlayedHomePro) {
    const isDraftMissEligible = (player.age || 25) >= 35 && mlbGHome === 0 && (minorEvalHome.minorRank === "POOR" || avgStat < 44);
    const missProb = (minorEvalHome.minorRank === "POOR" && avgStat < 44) ? 1.0 : 0.85;
    if (isDraftMissEligible && Math.random() < missProb) {
      return await runAsianHomeFallback(true);
    }
    // 韓国国内高校・大学から直接海外プロ契約していた場合は2年間の猶予期間（+2歳）、海外高校・大学留学組は待機なし
    const isStudyAbroadOrigin = Boolean(amateur && (
      amateur.hsCountry === "JP" || amateur.hsCountry === "US" ||
      amateur.collegeCountry === "JP" || amateur.collegeCountry === "US"
    ));
    const applyKr2YrWait = isKBO && !isStudyAbroadOrigin;
    const dRank = isKBO
      ? (avgStat >= 62 ? 1 : (avgStat >= 54 ? 2 : (avgStat >= 48 ? 3 : 5)))
      : (avgStat >= 54 ? 1 : 2);
    const kboDraftCalc = isKBO ? calculateKboReturnOffer(player) : null;
    const cpblDraftCalc = !isKBO ? calculateCpblReturnOffer(player, { isMidSeasonDraft: true }) : null;
    const retSal = isKBO ? kboDraftCalc.draftSalary : cpblDraftCalc.salary;
    const retYrs = isKBO ? 1 : cpblDraftCalc.years;
    const retYrsLabel = isKBO ? "単年" : cpblDraftCalc.yearsLabel;
    const valLblDraft = !isKBO && typeof getOfferValuationLabel === "function"
      ? getOfferValuationLabel(retSal, player.salary || 0, "CPBL")
      : "";
    const monthlyDispTw = Math.round(retSal / 12);
    const titleStr = isKBO
      ? (applyKr2YrWait
        ? `🇰🇷 【KBO帰国ドラフト（2年間契約禁止適用後）】 ${pickedName} ドラフト${dRank}巡目指名`
        : `🇰🇷 【KBO新人ドラフト（海外留学組）】 ${pickedName} ドラフト${dRank}巡目指名`)
      : `🇹🇼 【CPBL 海歸（帰国組）季中選秀】 ${pickedName} ドラフト${dRank}位指名`;
    const bodyStr = isKBO
      ? (applyKr2YrWait
        ? `KBOドラフトを経ずに国内から直接海外挑戦したため、規約により【2年間のKBO契約禁止ブランク（+2歳）】を経てKBO新人ドラフトを受験し、【${pickedName}】から${dRank}巡目で指名されました（契約金あり・初年度最低年俸 ${formatMoney(retSal)}円）。`
        : `海外高校・大学留学を経てプロ入りしていたため、2年待機ペナルティなしでKBO新人ドラフトを受験し、【${pickedName}】から${dRank}巡目で指名されました（初年度年俸 ${formatMoney(retSal)}円）。`)
      : `海外（MLB/NPB）経験を持つ「海歸（帰国組）」としてCPBL季中選秀（7月ドラフト）を受験し、【${pickedName}】からドラフト${dRank}位で指名されました！\n契約区分: ${cpblDraftCalc.tierLabel}（${retYrsLabel} / 年俸換算 ${formatMoney(retSal)}円 / 月給約 ${formatMoney(monthlyDispTw)}円）${valLblDraft ? `\n評価: ${valLblDraft}` : ""}`;
    await showAlertModal(titleStr, bodyStr, `${pickedName}へ入団する`);

    applyCrossLeagueTransition(lgName, {
      teamKey: pickedKey,
      salary: retSal,
      years: retYrs,
      contractYearsLeft: retYrs > 1 ? retYrs : 0,
      isIkusei: false,
      kboSlotType: null,
      managerTrust: dRank === 1 ? 58 : 48,
      resetRivalRating: false,
      midSeasonReason: midSeasonReasonHome
    });
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: pickedKey,
      leagueMode: lgName,
      isIkusei: false,
      draftRank: dRank,
      isForeign: false
    });
    if (applyKr2YrWait) {
      player.calendarYear += 2;
      player.age += 2;
    }
    if (isKBO) player.kboYearsCount = 1;
    else if (!midSeasonReasonHome) {
      if (player.current1) player.current1.teamG = 72;
      player._cpblMidSeasonJoinTeamG = 72;
    }
    recordCareerHighlight(`${flag} 海外挑戦からの帰国ドラフト（${isKBO ? "高卒直海外組" : "海歸"}）で${pickedName}から${dRank}巡目指名を受け入団（${retYrsLabel} 年俸${formatMoney(retSal)}円）。`);
    return `<span style="color:#0f766e; font-weight:bold;">${flag} 【${isKBO ? "KBO帰国ドラフト" : "CPBL海歸季中選秀"}】 ${pickedName}に${dRank}巡目指名され、母国復帰しました！（${retYrsLabel} 年俸${formatMoney(retSal)}円）</span><br>`;
  }

  // 通常母国FA復帰（元KBO／元CPBL経験者）
  const isNoHomeOfferEligible = (player.age || 25) >= 36 && mlbGHome === 0 && minorEvalHome.minorRank === "POOR";
  if (isNoHomeOfferEligible && Math.random() < (avgStat < 50 ? 1.0 : 0.85)) {
    return await runAsianHomeFallback(false);
  }
  const isCpblOriginPriority = !isKBO
    && Boolean(player.cpblOriginTeam && poolObj[player.cpblOriginTeam])
    && (typeof player.cpblLeftYear === "number")
    && ((player.calendarYear - player.cpblLeftYear) <= 2);
  const targetHomeKey = isCpblOriginPriority ? player.cpblOriginTeam : pickedKey;
  const targetHomeName = poolObj[targetHomeKey].name;
  const homeCalc = isKBO ? calculateKboReturnOffer(player) : calculateCpblReturnOffer(player);
  const retSal = homeCalc.salary;
  const retYrs = homeCalc.years || 1;
  const valLblHome = typeof getOfferValuationLabel === "function"
    ? getOfferValuationLabel(retSal, player.salary || 0, lgName)
    : "";
  const homeCtxW = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, lgName) : null;
  const cpblPriorityNote = isCpblOriginPriority
    ? "\n\n※CPBL規約（海外移籍から2年以内の帰国は原球団が優先交渉権を保持）に基づき、古巣球団が復帰先となります。"
    : "";
  const homeModalTitle = isCpblOriginPriority
    ? `🇹🇼 【CPBL 原球団優先交渉権】 ${targetHomeName}へ復帰`
    : (homeCtxW ? `${homeCtxW.offerTitle} ${targetHomeName}` : `${flag} 【${lgName} 帰国オファー】 ${targetHomeName}`);
  const homeModalBody = homeCtxW
    ? `${lgName}の【${targetHomeName}】からオファーが届きました（${homeCtxW.offerArriveText}）\n\n契約区分: ${homeCalc.tierLabel}\n契約条件: ${homeCalc.yearsLabel} 年俸 ${formatMoney(retSal)}円${valLblHome ? `\n評価: ${valLblHome}` : ""}${cpblPriorityNote}`
    : `${lgName}の【${targetHomeName}】から帰国契約オファーが届きました！\n\n契約区分: ${homeCalc.tierLabel}\n契約条件: ${homeCalc.yearsLabel} 年俸 ${formatMoney(retSal)}円${valLblHome ? `\n評価: ${valLblHome}` : ""}${cpblPriorityNote}`;
  await showAlertModal(
    homeModalTitle,
    homeModalBody,
    `${targetHomeName}へ移籍する`
  );
  applyCrossLeagueTransition(lgName, {
    teamKey: targetHomeKey,
    salary: retSal,
    years: retYrs,
    contractYearsLeft: retYrs > 1 ? retYrs : 0,
    isIkusei: false,
    kboSlotType: null,
    managerTrust: isCpblOriginPriority ? 60 : 56,
    resetRivalRating: false,
    midSeasonReason: midSeasonReasonHome
  });
  if (!isKBO) delete player.cpblLeftYear;
  recordCareerHighlight(`${flag} MLBから${lgName}・${targetHomeName}へ母国復帰${isCpblOriginPriority ? "（2年以内・原球団優先交渉権）" : ""}（${homeCalc.yearsLabel} 年俸${formatMoney(retSal)}円）。`);
  return `<span style="color:#0f766e; font-weight:bold;">${flag} 【${lgName}母国復帰${isCpblOriginPriority ? "（原球団優先交渉権）" : ""}】 ${targetHomeName}と契約しました！（${homeCalc.yearsLabel} 年俸${formatMoney(retSal)}円）</span><br>`;
}

async function returnToNPBFromMLB(isFromDFA = false, opts = {}) {
  const srcLgRet = opts.sourceLeague || ((player.leagueMode === "KBO" || player.leagueMode === "CPBL") ? player.leagueMode : "MLB");
  const hcRet = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const midSeasonTeamG = opts.midSeasonTeamG || 0;
  const isMidSeasonDfaReturn = isFromDFA && midSeasonTeamG > 0;
  const isAfterJulyDeadline = isMidSeasonDfaReturn && midSeasonTeamG > 108;
  const hasNpbLocalHistory = hasNpbDraftOrPlayHistory(player) && (
    Boolean(player.hasNpbDomesticForeignExempt) ||
    (!player.npbJoinedAsForeign && !player.taiwanDirectNpbOrigin)
  );
  const isLowerLeagueReleaseReturn = isFromDFA && (srcLgRet === "KBO" || srcLgRet === "CPBL");
  const lowerNpbEvalRet = (isLowerLeagueReleaseReturn && typeof evaluateLowerLeagueReleaseNpbOffer === "function")
    ? evaluateLowerLeagueReleaseNpbOffer(player, srcLgRet, { isSlotOrAgeCut: true })
    : null;

  if ((hcRet === "KR" || hcRet === "TW") && !hasNpbLocalHistory) {
    const isYoungOrLowMlb = (player.age || 25) <= 29 || player.mlbRosterStatus === "MINORS";
    if (opts.preferNpbForeign || player.studyAbroadLocalLeague === "NPB" || isYoungOrLowMlb) {
      let npbForeignOffers = [];
      let perfSummaryF = "";
      if (lowerNpbEvalRet) {
        if (lowerNpbEvalRet.eligible) {
          const hitRegF = Math.random() < lowerNpbEvalRet.regOfferProb;
          const hitIkF = !hitRegF && Math.random() < lowerNpbEvalRet.ikOfferProb;
          if (hitRegF || hitIkF) {
            const impNpb = evaluateAsianImportOffersForMlbPlayer(player, { sourceLeague: srcLgRet, isFromDFA });
            perfSummaryF = impNpb?.perfSummary || "";
            const candList = impNpb && Array.isArray(impNpb.npbOffers) ? impNpb.npbOffers : [];
            if (candList.length > 0) {
              npbForeignOffers = hitIkF ? candList.slice(0, 1).map(o => ({ ...o, isIkusei: true, years: 1, salary: 380 })) : candList.slice(0, 1);
            }
          }
        }
      } else {
        const impNpb = evaluateAsianImportOffersForMlbPlayer(player, { sourceLeague: srcLgRet, isFromDFA });
        perfSummaryF = impNpb?.perfSummary || "";
        npbForeignOffers = impNpb && Array.isArray(impNpb.npbOffers) ? impNpb.npbOffers : [];
      }
      if (npbForeignOffers.length > 0) {
        const fChoices = npbForeignOffers.map(o => {
          const yrsF = o.years || 1;
          const yrTxtF = yrsF === 1 ? "単年" : `${yrsF}年`;
          const totTxtF = yrsF >= 2 ? `（総額${formatMoney(o.salary * yrsF)}円）` : "";
          const valLblF = typeof getOfferValuationLabel === "function"
            ? getOfferValuationLabel(o.salary, player.salary || 0, "NPB")
            : "";
          const formerTagF = o.isExceptionalReacquire
            ? "【異例の再獲得打診】"
            : (o.isFormerTeam ? "【古巣】" : "");
          return {
            label: `🇯🇵 ${formerTagF}NPB・${o.name}（${o.isIkusei ? "外国人枠・育成契約" : "外国人枠"}）｜ ${yrTxtF} 年俸${formatMoney(o.salary)}円${totTxtF}${valLblF ? `｜ ${valLblF}` : ""}`,
            value: o
          };
        });
        if (player.studyAbroadLocalLeague === "NPB") {
          fChoices.push({ label: "🎊 外国人枠ではなく、NPB逆輸入ドラフト（日本人枠）を受験する", value: "DRAFT" });
        } else {
          const homeLgBtn = hcRet === "KR" ? "KBO" : (hcRet === "TW" ? "CPBL" : "NPB");
          const homeCtxForBtn = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, homeLgBtn) : null;
          fChoices.push({ label: homeCtxForBtn ? homeCtxForBtn.searchBtnLabel : "🌏 母国リーグへの復帰を探す", value: "HOME" });
        }
        const npbImpCtx = typeof getOfferWordingContext === "function" ? getOfferWordingContext(player, "NPB") : null;
        const pickedF = await triggerEvent({
          title: npbImpCtx ? npbImpCtx.offerTitle : "🇯🇵 【NPB 外国人枠オファー】",
          text: `${npbImpCtx ? npbImpCtx.offerArriveText : "MLBでの実績・能力が評価され、NPB球団から外国人枠（助っ人）としての獲得オファーが届きました！"}${perfSummaryF ? `\n（評価対象: ${perfSummaryF}）` : ""}`,
          choices: fChoices
        });
        if (pickedF && typeof pickedF === "object" && pickedF.teamKey) {
          player.npbJoinedAsForeign = true;
          return applyAsianImportContract(pickedF, isMidSeasonDfaReturn ? { midSeasonReason: "DFA→途中移籍" } : {});
        }
        if (pickedF === "DRAFT") {
          return await returnViaNPBDraftFromDirectMLB(isFromDFA);
        }
      }
    }
    return await returnToHomeAsianLeagueFromMLB(isFromDFA, opts);
  }

  const isDirectMLBNeverDrafted = !hasNpbDraftOrPlayHistory(player);
  const isLatamForeign = typeof isLatamHomeCountry === "function" && isLatamHomeCountry(player);
  const isUsForeignWithoutExempt = (player.nationality === "USA" || isLatamForeign) && !player.hasNpbDomesticForeignExempt;
  if (isDirectMLBNeverDrafted || isUsForeignWithoutExempt) {
    if (player.nationality === "USA" || isLatamForeign) {
      const offerRes = evaluateAsianImportOffersForMlbPlayer(player, { sourceLeague: srcLgRet, isFromDFA });
      if (lowerNpbEvalRet) {
        if (!lowerNpbEvalRet.eligible) {
          offerRes.npbOffers = [];
        } else {
          const hitRegUs = Math.random() < lowerNpbEvalRet.regOfferProb;
          const hitIkUs = !hitRegUs && Math.random() < lowerNpbEvalRet.ikOfferProb;
          if (!hitRegUs && !hitIkUs) {
            offerRes.npbOffers = [];
          } else if (hitIkUs) {
            const availIkK = Object.keys(teamsData).filter(k => !isReleasedByTeam(player, k)).sort(() => Math.random() - 0.5)[0];
            offerRes.npbOffers = (offerRes.npbOffers || []).length > 0
              ? offerRes.npbOffers.slice(0, 1).map(o => ({ ...o, isIkusei: true, years: 1, salary: 380 }))
              : (availIkK ? [{ league: "NPB", leagueMode: "NPB", teamKey: availIkK, name: (typeof getEraTeamName === "function" ? getEraTeamName(availIkK) : null) || teamsData[availIkK].name, salary: 380, years: 1, isIkusei: true }] : []);
          } else if (offerRes.npbOffers.length === 0) {
            const availRegK = Object.keys(teamsData).filter(k => !isReleasedByTeam(player, k)).sort(() => Math.random() - 0.5)[0];
            if (availRegK) {
              const tc = calculateNpbReturnContract(player, { sourceLeague: srcLgRet, teamKey: availRegK, isFromDFA: true });
              offerRes.npbOffers = [{ league: "NPB", leagueMode: "NPB", teamKey: availRegK, name: (typeof getEraTeamName === "function" ? getEraTeamName(availRegK) : null) || teamsData[availRegK].name, salary: tc.salary, years: tc.years || 1, isIkusei: false }];
            }
          }
        }
      }
      const originLgUs = typeof getOriginLeagueMode === "function" ? getOriginLeagueMode(player) : "MLB";
      const hasAsianOriginUs = originLgUs === "NPB" || originLgUs === "KBO" || originLgUs === "CPBL";
      const leagueOrderUs = opts.npbOnly
        ? ["NPB"]
        : (hasAsianOriginUs
          ? [originLgUs, ...["NPB", "KBO", "CPBL"].filter(l => l !== originLgUs)]
          : ["NPB", "KBO", "CPBL"]);
      const offersByLgUs = { NPB: offerRes.npbOffers, KBO: offerRes.kboOffers, CPBL: offerRes.cpblOffers };
      const allAsianOffers = leagueOrderUs.flatMap(l => offersByLgUs[l] || []);
      const usBoardGroups = [];
      leagueOrderUs.forEach(lgCode => {
        const list = offersByLgUs[lgCode] || [];
        if (list.length === 0) return;
        const fg = lgCode === "NPB" ? "🇯🇵" : (lgCode === "KBO" ? "🇰🇷" : "🇹🇼");
        const topSalUs = Math.max(...list.map(o => o.salary || 0));
        const roleTagUs = (hasAsianOriginUs && lgCode === originLgUs) ? "元所属復帰" : "助っ人";
        usBoardGroups.push({
          id: lgCode,
          summaryLabel: `${fg} 【${roleTagUs}】${lgCode}オファー（${list.length}球団｜最高: 年俸${formatMoney(topSalUs)}円）`,
          detailTitle: `${fg} ${lgCode} 獲得オファー一覧（${list.length}球団）`,
          detailText: `${lgCode}球団から届いているオファーです。他リーグと比較したい場合は統合ボードに戻れます。`,
          offers: list.map(o => {
            const isForeignUs = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, o.league);
            const slotTxt = !isForeignUs
              ? "ローカル枠"
              : (o.league === "KBO"
                ? (o.kboSlotType === "ASIA_QUARTER" ? "アジア枠" : "一般外国人枠")
                : (o.league === "CPBL"
                  ? (o.isIkusei ? "育成洋將" : "洋將枠")
                  : (o.isIkusei ? "育成枠" : "外国人枠")));
            const tierTagUs = o.isLegendImport ? "レジェンド助っ人" : (o.isStarImport ? "主力助っ人" : "");
            const yrsUs = o.years || 1;
            const yrTxtUs = yrsUs === 1 ? "単年" : `${yrsUs}年`;
            const totTxtUs = yrsUs >= 2 ? ` / 総額${formatMoney(o.salary * yrsUs)}円` : "";
            const origTag = o.isExceptionalReacquire
              ? "【異例の再獲得打診】"
              : (o.isFormerTeam
                ? "【古巣】"
                : ((hasAsianOriginUs && o.league === originLgUs) ? "【元所属】" : ""));
            const valLblUs = typeof getOfferValuationLabel === "function"
              ? ` / ${getOfferValuationLabel(o.salary, player.salary || 0, o.league)}`
              : "";
            const usTeamDisp = typeof formatOfferTeamName === "function"
              ? formatOfferTeamName(o.teamKey, o.league, o.name)
              : `${o.league}・${o.name}`;
            return {
              label: `${fg} ${origTag}${usTeamDisp}（${slotTxt}${tierTagUs ? ` / ${tierTagUs}` : ""} / ${yrTxtUs} 年俸${formatMoney(o.salary)}円${totTxtUs}${valLblUs}）`,
              value: {
                ...o,
                teamKey: o.teamKey,
                teamName: o.name,
                leagueMode: o.league,
                salary: o.salary,
                years: yrsUs,
                shortSlot: slotTxt,
                isIkusei: Boolean(o.isIkusei),
                rivalRating: typeof o.rivalRating === "number" ? o.rivalRating : generateRivalRating(false),
                tag: tierTagUs || (origTag ? "元所属" : undefined)
              }
            };
          })
        });
      });
      const usBoardBottom = [
        { label: "🇺🇸 米独立リーグ（アトランティックL等）へ挑戦し、再起を図る", value: "US_INDIE" },
        { label: "⚾ このまま現役を引退する", value: "RETIRE" }
      ];

      const modalDesc = !offerRes.isAtLeast3A
        ? (allAsianOffers.length > 0
          ? `現在の階級（${getMlbMinorLevel(player)}）では支配下助っ人としての実績は不足していますが、若さやポテンシャルを評価したNPB球団から【外国人枠・育成契約】のオファーが届きました！`
          : `現在の階級（${getMlbMinorLevel(player)}）では3A以上の実績が不足しているため、NPB・KBO・CPBLからの獲得オファーは届きませんでした。\n米独立リーグから再起を図るか、引退を選択してください。`)
        : (allAsianOffers.length > 0
          ? (hasAsianOriginUs
            ? `かつて所属した${originLgUs}をはじめ、アジア球界から外国人枠での獲得・復帰オファーが届きました！${offerRes.perfSummary ? `\n（評価対象: ${offerRes.perfSummary}）` : ""}`
            : `アメリカ球界での実績・能力が評価され、アジア球界から助っ人外国人としての獲得オファーが届きました！${offerRes.perfSummary ? `\n（評価対象: ${offerRes.perfSummary}）` : ""}`)
          : "アジア球界（NPB・KBO・CPBL）へ打診しましたが、今回は獲得オファーが届きませんでした。\n米独立リーグで再起を図るか、引退を選択してください。");

      const chosenUs = await openUnifiedOfferBoard({
        title: allAsianOffers.length > 0
          ? (hasAsianOriginUs ? `🌏 【統合オファーボード】${originLgUs}古巣復帰・アジア球界` : "🌏 【統合オファーボード】アジア球界・助っ人オファー")
          : "📭 【アジア球界】助っ人オファーなし",
        text: modalDesc,
        groups: usBoardGroups,
        directActionsBottom: usBoardBottom
      });

      if (chosenUs && typeof chosenUs === "object" && chosenUs.teamKey) {
        return applyAsianImportContract(chosenUs, isMidSeasonDfaReturn ? { midSeasonReason: "DFA→途中移籍" } : {});
      }
      if (chosenUs === "US_INDIE") {
        await simulateUsIndieLeague(player.age || 25, "MLB→米独立L");
        return `<span style="color: #2b6cb0; font-weight: bold;">🇺🇸 【米独立リーグ挑戦】 米国独立リーグでMLB・アジア球界への再昇格を目指します。</span><br>`;
      }
      player.isRetired = true;
      return `<span style="color: #c53030; font-weight: bold;">⚾ 獲得オファーを見送り、現役引退を決断しました。</span><br>`;
    }
    if (isMidSeasonDfaReturn) {
      player.pendingDirectMlbNpbDraft = true;
      player.mlbRosterStatus = "RELEASED";
      player.mlbIlStatus = null;
      player.rehabGamesLeft = 0;
      player.injuryGamesLeft = 0;
      player.midSeasonDfaExited = true;
      if (player.current1) player.current1.teamG = 162; // DFA後のMLB出場を即座に終了し秋のドラフトへ
      await showAlertModal(
        "🇯🇵 シーズン終了後のNPB逆輸入ドラフトへ",
        "日本のドラフト会議未経験のため、NPB球団との契約はシーズン終了後のドラフト会議にて行われます。\nDFAされた球団のロスターを外れ、帰国してトレーニングに専念しながら秋のドラフト会議に備えます！",
        "オフのドラフトへ備える"
      );
      return `<span style="color: #2b6cb0; font-weight: bold;">🇯🇵 【NPB復帰準備】 逆輸入ドラフト受験のためMLBロスターから離脱し、帰国調整に入りました（オフのドラフト会議にて入団先決定）。</span><br>`;
    }
    return await returnViaNPBDraftFromDirectMLB(isFromDFA);
  }
  const legacyRet = typeof evaluatePreTransferNpbLegacy === "function"
    ? evaluatePreTransferNpbLegacy(player)
    : { tier: "C", npbMajorTitles: 0, npbSeasons: 0, lastNpbTeamKey: null };
  const rawFormerNpbTeamKey = (player.npbLastTeamKey && teamsData[player.npbLastTeamKey])
    ? player.npbLastTeamKey
    : (legacyRet.lastNpbTeamKey && teamsData[legacyRet.lastNpbTeamKey] ? legacyRet.lastNpbTeamKey : null);
  const formerNpbTeamKey = (rawFormerNpbTeamKey && !isReleasedByTeam(player, rawFormerNpbTeamKey))
    ? rawFormerNpbTeamKey
    : null;
  const npbKeys = Object.keys(teamsData).filter(k => !isReleasedByTeam(player, k));
  const picked = [];
  if (formerNpbTeamKey) {
    picked.push(formerNpbTeamKey);
  }
  const others = npbKeys.filter(k => !picked.includes(k));
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  while (picked.length < 6 && others.length > 0) {
    picked.push(others.shift());
  }

  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgAbility = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;

  // 直近のMLB成績とマイナー成績・能力・実績に応じてオファー球団数（0〜6球団）を変動させる
  const lastHistR = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
  const s1Mlb = (lastHistR && lastHistR.stats1) || player.current1 || {};
  const minorEvalRet = typeof evaluateRecentMinorPerfAndPedigree === "function"
    ? evaluateRecentMinorPerfAndPedigree(player)
    : { minorRank: "AVERAGE", isMinorJourneyWithoutTopTier: false };
  const recentMlbG = s1Mlb.g || 0;
  let perfScore = 0;
  if (recentMlbG >= 10) {
    if (player.isPitcher) {
      const ipM = (s1Mlb.ipOuts || 0) / 3;
      const eraM = parseFloat(calcPitcherRates(s1Mlb).era);
      if (ipM >= 120 && !isNaN(eraM) && eraM <= 3.50) perfScore += 1.6;
      else if (ipM >= 50 && !isNaN(eraM) && eraM <= 4.10) perfScore += 0.9;
      else if (!isNaN(eraM) && eraM > 5.20) perfScore -= 0.7;
    } else {
      const paM = (s1Mlb.ab || 0) + (s1Mlb.bb || 0) + (s1Mlb.hbp || 0) + (s1Mlb.sf || 0);
      const opsM = parseFloat(calcRates(s1Mlb).ops) || 0;
      if (paM >= 400 && opsM >= 0.800) perfScore += 1.6;
      else if (paM >= 200 && opsM >= 0.720) perfScore += 0.9;
      else if (paM < 50 || opsM < 0.620) perfScore -= 0.7;
    }
  }

  let npbInterest = 1.6 + (avgAbility - 46) * 0.14 + perfScore;
  if (recentMlbG < 10) {
    if (minorEvalRet.minorRank === "POOR") npbInterest -= 2.2;
    else if (minorEvalRet.minorRank === "AVERAGE") npbInterest -= 0.6;
    else if (minorEvalRet.minorRank === "GOOD") npbInterest += 0.5;
    else if (minorEvalRet.minorRank === "GREAT") npbInterest += 1.2;
  }
  const isMlb3AMinorsJp = player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS" && getMlbMinorLevel(player) === "3A";
  if (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS" && getMlbMinorLevel(player) !== "3A" && (player.career1?.g || 0) === 0) {
    npbInterest -= 2.5;
  }
  if (isMlb3AMinorsJp && avgAbility >= 50 && (minorEvalRet.minorRank === "GOOD" || minorEvalRet.minorRank === "GREAT")) {
    npbInterest += 0.8;
  }
  if (player.totalTitles > 0 || legacyRet.npbMajorTitles > 0) npbInterest += 0.6;
  if (legacyRet.tier === "S") npbInterest += 1.0;
  else if (legacyRet.tier === "A") npbInterest += 0.5;
  if ((player.mlbMvpCount || 0) > 0) npbInterest += 0.7;
  if (player.fanSupport >= 75) npbInterest += 0.5;
  const curAgeNpbRet = player.age || 25;
  if (curAgeNpbRet >= 41) npbInterest -= 2.8;
  else if (curAgeNpbRet >= 38) npbInterest -= 2.0;
  else if (curAgeNpbRet >= 35) npbInterest -= 1.3;
  else if (curAgeNpbRet >= 33) npbInterest -= 0.6;
  if (minorEvalRet.isMinorJourneyWithoutTopTier && curAgeNpbRet >= 34 && (minorEvalRet.minorRank === "POOR" || minorEvalRet.minorRank === "AVERAGE")) {
    npbInterest -= 2.5;
  }
  if (isFromDFA) npbInterest -= 0.7;
  npbInterest += (Math.random() - 0.5) * 1.2;
  let npbOfferCount = Math.max(0, Math.min(6, Math.round(npbInterest)));
  let lowerNpbIkuseiOnly = false;
  const mlbPedRet = getMlbPedigreeForNpb(player);
  const vetPedRet = typeof getTopLeagueVeteranPedigree === "function"
    ? getTopLeagueVeteranPedigree(player)
    : { isMlbLegendTier: false, hasStrongMlbPedigree: false, hasEliteTopLeaguePedigree: false };
  const mlbLegRet = (vetPedRet && vetPedRet.mlbLegacy)
    || (typeof getMlbVeteranLegacyTier === "function" ? getMlbVeteranLegacyTier(player) : { isLegend: vetPedRet.isMlbLegendTier, isProven: vetPedRet.hasStrongMlbPedigree && !vetPedRet.isMlbLegendTier, isThin: !vetPedRet.hasStrongMlbPedigree, isRecentSlumpOrLowWar: false });
  const hasNpbMainstayRet = legacyRet.tier === "S" || legacyRet.tier === "A" || legacyRet.tier === "B" || (player.career1?.g || 0) >= 200 || (player.career1?.ipOuts || 0) >= 300 || (player.totalTitles || 0) > 0;
  if (lowerNpbEvalRet) {
    if (!lowerNpbEvalRet.eligible) {
      npbOfferCount = 0;
    } else {
      const hitRegJp = Math.random() < lowerNpbEvalRet.regOfferProb;
      const hitIkJp = !hitRegJp && Math.random() < lowerNpbEvalRet.ikOfferProb;
      if (hitRegJp) {
        npbOfferCount = (lowerNpbEvalRet.perf.bestEffectiveRank === "S" && Math.random() < 0.35) ? 2 : 1;
      } else if (hitIkJp) {
        npbOfferCount = 1;
        lowerNpbIkuseiOnly = true;
      } else {
        npbOfferCount = 0;
      }
    }
  } else {
    // 最低2〜3球団保証は LEGEND・PROVEN・NPB実績S/A または NPB元主力実績、あるいは34歳以下のMLB 1軍実績保持者のみ（THIN・35歳超・不振時は保証なし）
    if ((mlbLegRet.isLegend || legacyRet.tier === "S") && curAgeNpbRet <= 38 && npbOfferCount < 3) {
      npbOfferCount = 3;
    } else if ((mlbLegRet.isProven && curAgeNpbRet <= 38 && (curAgeNpbRet <= 37 || !mlbLegRet.isRecentSlumpOrLowWar) && npbOfferCount < 2)
      || ((legacyRet.tier === "A" && curAgeNpbRet <= 38) || hasNpbMainstayRet || vetPedRet.hasStrongNpbPedigree || (mlbPedRet.hasMlbPedigree && curAgeNpbRet <= 34)) && npbOfferCount < 2) {
      npbOfferCount = 2;
    } else if (mlbLegRet.isThin && !hasNpbMainstayRet && curAgeNpbRet >= 35 && mlbLegRet.isRecentSlumpOrLowWar) {
      npbOfferCount = Math.min(1, npbOfferCount);
    }
  }

  if (picked.length === 0) {
    const fallbackExceptional = (!lowerNpbEvalRet && typeof rollExceptionalReacquireTeam === "function")
      ? rollExceptionalReacquireTeam(player, s1Mlb, (lastHistR && Array.isArray(lastHistR.titles)) ? lastHistR.titles : [], { isOverwhelming: perfScore >= 1.5 })
      : null;
    if (fallbackExceptional) {
      picked.push(fallbackExceptional);
    } else {
      npbOfferCount = 0;
    }
  }

  if (npbOfferCount === 0) {
    const noNpbChoices = [
      { label: "🔥 日本の独立リーグでプレーを続け、NPB復帰を目指す", value: "indie" }
    ];
    if (typeof rollNpbFarmExpOffers === "function" && typeof buildNpbFarmExpOfferChoice === "function") {
      rollNpbFarmExpOffers(player, { route: "INDIE_OR_OVERSEAS_RETURN", age: curAgeNpbRet }).forEach(fo => {
        noNpbChoices.unshift(buildNpbFarmExpOfferChoice(fo, {
          type: "NPB_FARM_EXP",
          teamKey: fo.teamKey,
          salary: fo.salary
        }, { isProOrigin: typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player) }));
      });
    }
    if ((player.age || 25) <= (mlbLegRet.isLegend ? 39 : (vetPedRet.hasEliteTopLeaguePedigree ? 38 : 36))) {
      const noNpbCtx = { eventType: isMidSeasonDfaReturn ? "MIDSEASON_DFA" : "MINOR_FA", fromLeague: srcLgRet, month: isMidSeasonDfaReturn ? estimateCurrentMonth(player) : 11 };
      const kboNoNpbP = calculateCrossLeagueOfferChance(player, "KBO", noNpbCtx);
      const cpblNoNpbP = calculateCrossLeagueOfferChance(player, "CPBL", noNpbCtx);
      if (kboNoNpbP > 0 && Math.random() < kboNoNpbP) {
        const kboNoNpbPrev = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("KBO") : null;
        const kboReason = getCrossLeagueOfferReasonText(player, "KBO", noNpbCtx);
        if (kboNoNpbPrev) {
          noNpbChoices.push({
            label: `🇰🇷 【オファー有】 KBO・${kboNoNpbPrev.teamName}（${kboNoNpbPrev.shortSlot} / 単年 年俸${formatMoney(kboNoNpbPrev.salary)}円）\n${kboReason}`,
            value: {
              type: "KBO",
              teamKey: kboNoNpbPrev.teamKey || kboNoNpbPrev.pickedKey,
              teamName: kboNoNpbPrev.teamName,
              leagueMode: "KBO",
              salary: kboNoNpbPrev.salary,
              years: kboNoNpbPrev.years || 1,
              shortSlot: kboNoNpbPrev.shortSlot,
              kboSlotType: kboNoNpbPrev.kboSlotType,
              isIkusei: Boolean(kboNoNpbPrev.isIkuseiContract),
              rivalRating: kboNoNpbPrev.rivalRating,
              prebuiltOffer: kboNoNpbPrev
            }
          });
        } else {
          noNpbChoices.push({ label: `🇰🇷 【オファー有】KBO（韓国プロ野球）へ挑戦する\n${kboReason}`, value: "KBO" });
        }
      }
      if (cpblNoNpbP > 0 && Math.random() < cpblNoNpbP) {
        const cpblNoNpbPrev = typeof buildAsianLeagueOfferPreview === "function" ? buildAsianLeagueOfferPreview("CPBL") : null;
        const cpblReason = getCrossLeagueOfferReasonText(player, "CPBL", noNpbCtx);
        if (cpblNoNpbPrev) {
          noNpbChoices.push({
            label: `🇹🇼 【オファー有】 CPBL・${cpblNoNpbPrev.teamName}（${cpblNoNpbPrev.shortSlot} / 単年 年俸${formatMoney(cpblNoNpbPrev.salary)}円）\n${cpblReason}`,
            value: {
              type: "CPBL",
              teamKey: cpblNoNpbPrev.teamKey || cpblNoNpbPrev.pickedKey,
              teamName: cpblNoNpbPrev.teamName,
              leagueMode: "CPBL",
              salary: cpblNoNpbPrev.salary,
              years: cpblNoNpbPrev.years || 1,
              shortSlot: cpblNoNpbPrev.shortSlot,
              kboSlotType: cpblNoNpbPrev.kboSlotType,
              isIkusei: Boolean(cpblNoNpbPrev.isIkuseiContract),
              rivalRating: cpblNoNpbPrev.rivalRating,
              prebuiltOffer: cpblNoNpbPrev
            }
          });
        } else {
          noNpbChoices.push({ label: `🇹🇼 【オファー有】CPBL（台湾プロ野球）へ挑戦する\n${cpblReason}`, value: "CPBL" });
        }
      }
    }
    noNpbChoices.push({ label: "⚾ ユニフォームを脱ぎ、現役を引退する", value: "retire" });

    const noNpbChoice = await triggerEvent({
      title: "📭 日本球界（NPB）：獲得オファーなし",
      text: "日本球界の各球団へ復帰を打診しましたが、NPBからの獲得オファーは届きませんでした…。\n次の進路を選択してください。",
      choices: noNpbChoices
    });
    const noNpbChoiceType = (noNpbChoice && typeof noNpbChoice === "object") ? noNpbChoice.type : noNpbChoice;
    if (noNpbChoiceType === "NPB_FARM_EXP" && typeof enterNpbFarmExpansionLeague === "function") {
      const hasNpbOrgNo = typeof hasNpbDraftOrPlayHistory === "function" && hasNpbDraftOrPlayHistory(player);
      const farmRetRes = await enterNpbFarmExpansionLeague(
        player.age || 25,
        isMidSeasonDfaReturn ? `${srcLgRet}・DFA/自由契約` : `${srcLgRet}帰国`,
        hasNpbOrgNo,
        {
          teamKey: noNpbChoice.teamKey,
          salary: noNpbChoice.salary,
          preserveCareer: true,
          forceOriginType: hasNpbOrgNo ? "PRO_RETURN" : "AMATEUR"
        }
      );
      return (farmRetRes && farmRetRes.log) || "";
    }
    if (noNpbChoiceType === "KBO" || noNpbChoiceType === "CPBL") {
      const asianRes = await enterAsianLeagueMode(noNpbChoiceType, (noNpbChoice && noNpbChoice.prebuiltOffer) || null);
      if (asianRes && asianRes.retired) {
        player.isRetired = true;
        return asianRes.log || "";
      }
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
      recordCareerHighlight(`${aFlag} MLB退団後、${player.leagueMode}（${aName}）へ移籍。`);
      return asianRes.log || `<span style="color: #0f766e; font-weight: bold;">${aFlag} 【${player.leagueMode}移籍】 ${aName}と契約し、${player.leagueMode}で現役続行します！（年俸${formatMoney(player.salary)}円）</span><br>`;
    }
    if (noNpbChoice === "indie" && typeof simulateIndependentLeagueForNPBReturn === "function") {
      const prevMlbTeamNameInd = isMidSeasonDfaReturn ? getTeamInfo(player.teamKey).name : "";
      const prevMlbSalaryInd = isMidSeasonDfaReturn ? (player.salary || 0) : 0;
      const prevMlbStintsInd = isMidSeasonDfaReturn && Array.isArray(player.currentSeasonStints) ? [...player.currentSeasonStints] : [];
      const prevMlbStint1Ind = isMidSeasonDfaReturn ? diffStatObjects(player.current1, player.stintBase1) : null;
      const prevMlbStint2Ind = isMidSeasonDfaReturn ? diffStatObjects(player.current2, player.stintBase2) : null;
      const prevMlbSnap1Ind = isMidSeasonDfaReturn && player.current1 ? { ...player.current1 } : null;
      const prevMlbSnap2Ind = isMidSeasonDfaReturn && player.current2 ? { ...player.current2 } : null;
      const prevLineupLabelInd = (isMidSeasonDfaReturn && !player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "";

      const indieRes = await simulateIndependentLeagueForNPBReturn({
        indieCountry: "JP",
        entryRoute: isMidSeasonDfaReturn ? `${srcLgRet}・DFA/自由契約` : `${srcLgRet}自由契約`
      });
      if (indieRes && indieRes.enteredJpIndie) {
        if (isMidSeasonDfaReturn) {
          let pushedAnyMlbRowInd = false;
          prevMlbStintsInd.forEach((st, idx) => {
            const isCont = idx > 0;
            player.history.push({
              year: st.year || player.calendarYear,
              age: st.age || player.age,
              leagueMode: st.leagueMode || "MLB",
              teamName: st.teamName || prevMlbTeamNameInd,
              teamRank: null,
              posName: st.posName || player.posName,
              lineupLabel: st.lineupLabel || "",
              salary: isCont ? 0 : (st.salary || prevMlbSalaryInd),
              isContinuationStint: isCont,
              isMidSeasonStint: true,
              stintNote: st.stintNote || "途中移籍",
              ovr: st.ovr || (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null),
              stats1: st.stats1 || createStatObject(player.isPitcher),
              stats2: st.stats2 || createStatObject(player.isPitcher),
              titles: [],
              farmTitles: []
            });
            pushedAnyMlbRowInd = true;
          });
          if (hasStintActivity(prevMlbStint1Ind, prevMlbStint2Ind)) {
            player.history.push({
              year: player.calendarYear,
              age: player.age,
              leagueMode: "MLB",
              teamName: prevMlbTeamNameInd,
              teamRank: null,
              posName: player.posName,
              lineupLabel: prevLineupLabelInd,
              salary: pushedAnyMlbRowInd ? 0 : prevMlbSalaryInd,
              isContinuationStint: pushedAnyMlbRowInd,
              isMidSeasonStint: true,
              stintNote: "DFA→日本独立L",
              ovr: typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null,
              stats1: prevMlbStint1Ind,
              stats2: prevMlbStint2Ind,
              titles: [],
              farmTitles: []
            });
            pushedAnyMlbRowInd = true;
          }
          if (pushedAnyMlbRowInd) {
            player._hasRecordedStintThisYear = player.calendarYear;
          }
          if (prevMlbSnap1Ind) {
            for (let k in prevMlbSnap1Ind) {
              if (k !== "teamG") player.career1[k] = (player.career1[k] || 0) + (prevMlbSnap1Ind[k] || 0);
            }
          }
          if (prevMlbSnap2Ind) {
            for (let k in prevMlbSnap2Ind) {
              if (k !== "teamG") player.career2[k] = (player.career2[k] || 0) + (prevMlbSnap2Ind[k] || 0);
            }
          }
          player.currentSeasonStints = [];
          player.stintBase1 = null;
          player.stintBase2 = null;
  player.stintBase2ByLevel = null;
          player.pendingNpbReturnNextYear = false;
        }
        cleanupMlbStatusOnLeave("JP_INDIE");
        player.indieYearsInRow = Math.max(1, player.indieYearsInRow || 1);
        player.isRetired = false;
        return indieRes.log || "";
      }
      if (indieRes && !indieRes.retired && indieRes.newTeam) {
        clearForeignLeagueTransientState("NPB");
        player.leagueMode = "NPB";
        player.hasPlayedNPB = true;
        player.teamKey = indieRes.newTeam;
        recordPlayerTeamMove(false, true);
        player.rivalRating = generateRivalRating(false);
        player.salary = indieRes.salary || 420;
        player.contractYearsLeft = 0;
        player.contractAnnualSalary = 0;
        player.isMultiYearContract = false;
        player.isIkusei = Boolean(indieRes.isIkuseiContract);
        player.hasDomesticFA = false;
        player.faTotalDays = 0;
        player.faRequirementDays = 580;
        player.managerTrust = 55;
        player.uniformNumber = assignRealisticUniformNumber(player, {
          teamKey: indieRes.newTeam,
          leagueMode: "NPB",
          isIkusei: player.isIkusei,
          isMajorMove: false
        });
        const _indRetName = (typeof getEraTeamName === "function" ? getEraTeamName(indieRes.newTeam) : null) || teamsData[indieRes.newTeam].name;
        recordCareerHighlight(`🔥 MLBからオファーなしの末、独立リーグ（${indieRes.indieTeamName || "独立L"}）を経て${_indRetName}へNPB復帰。`);
        return `<span style="color: #2f855a; font-weight: bold;">🔥 【独立リーグ経由でNPB復帰】 独立リーグ（${indieRes.indieTeamName || "独立L"}）での奮闘が認められ、${_indRetName}へ復帰しました！（年俸${formatMoney(player.salary)}円）</span><br>`;
      }
    }
    player.isRetired = true;
    return `<span style="color: #c53030; font-weight: bold;">📭 【現役引退】 日米球界からの獲得オファーはなく、現役引退となりました。</span><br>`;
  }

  const lastTitlesRet = (lastHistR && Array.isArray(lastHistR.titles)) ? lastHistR.titles : [];
  const npbCalcRet = calculateNpbReturnContract(player, {
    sourceLeague: srcLgRet,
    isFromDFA,
    lastSeasonStats: s1Mlb,
    lastTitles: lastTitlesRet
  });
  const exceptionalMlbKey = typeof rollExceptionalReacquireTeam === "function"
    ? rollExceptionalReacquireTeam(player, s1Mlb, lastTitlesRet, {
      perfGrade: npbCalcRet.perfGrade,
      isOverwhelming: lastTitlesRet.length >= 1 || perfScore >= 1.5,
      excludeKey: formerNpbTeamKey
    })
    : null;
  if (exceptionalMlbKey && !picked.includes(exceptionalMlbKey)) {
    picked.splice(Math.min(1, picked.length), 0, exceptionalMlbKey);
  }
  const targetOfferLen = Math.min(picked.length, (!lowerNpbEvalRet && npbCalcRet.isBiddingWar) ? Math.max(2, Math.min(4, picked.length)) : npbOfferCount);
  const pickedOffers = picked.slice(0, targetOfferLen);

  const choices = pickedOffers.map((teamKey) => {
    const t = teamsData[teamKey];
    const isExceptionalMlbOffer = Boolean(exceptionalMlbKey && teamKey === exceptionalMlbKey) || isReleasedByTeam(player, teamKey);
    const isOldTeam = !isExceptionalMlbOffer && Boolean(formerNpbTeamKey && teamKey === formerNpbTeamKey);
    const teamCalcRet = calculateNpbReturnContract(player, {
      sourceLeague: srcLgRet,
      teamKey,
      isFormerTeam: isOldTeam,
      isExceptionalReacquire: isExceptionalMlbOffer,
      isFromDFA,
      lastSeasonStats: s1Mlb,
      lastTitles: lastTitlesRet,
      applyMarketVariance: !isOldTeam
    });
    const ikuseiProbRet = teamCalcRet.ikuseiSalary > 0
      ? (minorEvalRet.minorRank === "POOR" ? 0.65 : 0.45)
      : 0;
    const isIkuseiOffer = lowerNpbIkuseiOnly || (ikuseiProbRet > 0 && Math.random() < ikuseiProbRet);
    const years = isIkuseiOffer
      ? 1
      : Math.max(teamCalcRet.minYears || 1, Math.min(teamCalcRet.maxYears || 1, teamCalcRet.years || 1));
    const annualSalary = isIkuseiOffer
      ? (teamCalcRet.ikuseiSalary > 0 ? teamCalcRet.ikuseiSalary : 380)
      : teamCalcRet.salary;
    const oldTag = isExceptionalMlbOffer ? "【異例の再獲得打診】" : (isOldTeam ? "【古巣】" : "");
    const rivalRating = generateRivalRating(false);
    const valLbl = getOfferValuationLabel(annualSalary, player.salary || 0, "NPB");
    const yrDisp = years === 1 ? "単年" : `${years}年`;
    const totalDisp = years >= 2 ? `（総額${formatMoney(annualSalary * years)}円）` : "";
    const npbRetDisp = typeof formatOfferTeamName === "function" ? formatOfferTeamName(teamKey, "NPB", t.name) : t.name;
    if (isIkuseiOffer) {
      return {
        label: `🌱 ${oldTag}${npbRetDisp}（${t.league === "P" ? "パ" : "セ"} / ${getRivalLabel(rivalRating, false)}）｜ 育成契約 年俸${formatMoney(annualSalary)}円｜ ${valLbl}`,
        value: { teamKey, teamName: t.name, leagueMode: "NPB", years: 1, annualSalary, rivalRating, isIkuseiOffer: true }
      };
    }
    return {
      label: `🇯🇵 ${oldTag}${npbRetDisp}（${t.league === "P" ? "パ" : "セ"} / ${getRivalLabel(rivalRating, false)}）｜ ${yrDisp} 年俸${formatMoney(annualSalary)}円${totalDisp}｜ ${valLbl}`,
      value: { teamKey, teamName: t.name, leagueMode: "NPB", years, annualSalary, rivalRating, isIkuseiOffer: false }
    };
  });

  if (isFromDFA) {
    choices.push({ label: "⚾ オファーを受けず、このまま現役を引退する", value: null });
  }

  const deadlineNote = isMidSeasonDfaReturn
    ? (isAfterJulyDeadline
      ? "\n※7月31日の支配下登録期限を過ぎているため、来季からの日本球界復帰となります。"
      : "\n※7月以前の帰国となるため、今季の残り試合から日本球界で出場します。")
    : "";
  const bidWarNote = npbCalcRet.isBiddingWar && pickedOffers.length >= 2
    ? `\n🌟 【大物助っ人／レジェンド争奪戦】 ${npbCalcRet.tierLabel}として${pickedOffers.length}球団が大型条件を提示し競合しています！`
    : `\n【査定区分】 ${npbCalcRet.tierLabel}`;

  const retReasonLine = getCrossLeagueOfferReasonText(player, "NPB", {
    eventType: isMidSeasonDfaReturn ? "MIDSEASON_DFA" : "MINOR_FA",
    fromLeague: srcLgRet,
    month: isMidSeasonDfaReturn ? estimateCurrentMonth(player) : 11
  });

  const chosen = await triggerEvent({
    title: npbCalcRet.isBiddingWar && pickedOffers.length >= 2
      ? "🇯🇵 🔥 日本球界（NPB）復帰オファー【複数球団争奪戦】"
      : "🇯🇵 日本球界（NPB）復帰オファー",
    text: `${retReasonLine}\n\n日本球界復帰に向けて${pickedOffers.length}球団からオファーが届きました！${bidWarNote}\n復帰先の球団を選択してください（NPBは143試合制です）。${deadlineNote}`,
    choices
  });

  if (!chosen) {
    player.isRetired = true;
    return `<span style="color: #744210; font-weight: bold;">🎤 日本球界からのオファーを辞退し、現役引退を決断しました。</span><br>`;
  }

  const prevMlbTeamName = getTeamInfo(player.teamKey).name;
  if (isMidSeasonDfaReturn && !isAfterJulyDeadline) {
    // 7月以前：今季ここまでのMLB成績を打ち切り確定し、移籍準備・交渉期間を経て翌月からNPB出場
    const stintsPrev = Array.isArray(player.currentSeasonStints) ? player.currentSeasonStints : [];
    const mlbCurStint1 = diffStatObjects(player.current1, player.stintBase1);
    const mlbCurStint2 = diffStatObjects(player.current2, player.stintBase2);
    const mlbSnap = { ...player.current1 };
    const mlbSnap2 = { ...player.current2 };
    const completedMonthNoRet = typeof resolveCompletedSeasonMonthNo === "function"
      ? resolveCompletedSeasonMonthNo(player, "MLB", midSeasonTeamG)
      : Math.max(1, Math.min(6, Math.ceil((midSeasonTeamG || 1) / 27)));
    const npbStartTeamG = typeof getLeagueMonthEndTeamG === "function"
      ? getLeagueMonthEndTeamG("NPB", completedMonthNoRet)
      : Math.min(143, 24 * completedMonthNoRet);
    let pushedAnyMlbRow = false;
    stintsPrev.forEach((st, idx) => {
      const isCont = idx > 0;
      player.history.push({
        year: st.year || player.calendarYear,
        age: st.age || player.age,
        leagueMode: st.leagueMode || "MLB",
        teamName: st.teamName || prevMlbTeamName,
        teamRank: null,
        posName: st.posName || player.posName,
        lineupLabel: st.lineupLabel || "",
        salary: isCont ? 0 : (st.salary || player.salary),
        isContinuationStint: isCont,
        isMidSeasonStint: true,
        stintNote: st.stintNote || "途中移籍",
        ovr: st.ovr || (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null),
        stats1: st.stats1 || createStatObject(player.isPitcher),
        stats2: st.stats2 || createStatObject(player.isPitcher),
        titles: [],
        farmTitles: []
      });
      pushedAnyMlbRow = true;
    });
    if (hasStintActivity(mlbCurStint1, mlbCurStint2)) {
      player.history.push({
        year: player.calendarYear,
        age: player.age,
        leagueMode: "MLB",
        teamName: prevMlbTeamName,
        teamRank: null,
        posName: player.posName,
        lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
        salary: pushedAnyMlbRow ? 0 : player.salary,
        isContinuationStint: pushedAnyMlbRow,
        isMidSeasonStint: true,
        stintNote: "DFA→途中帰国",
        ovr: typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null,
        stats1: mlbCurStint1,
        stats2: mlbCurStint2,
        titles: [],
        farmTitles: []
      });
      pushedAnyMlbRow = true;
    }
    if (pushedAnyMlbRow) {
      player._hasRecordedStintThisYear = player.calendarYear;
    }
    for (let k in mlbSnap) {
      if (k !== "teamG") player.career1[k] = (player.career1[k] || 0) + (mlbSnap[k] || 0);
    }
    for (let k in mlbSnap2) {
      if (k !== "teamG") player.career2[k] = (player.career2[k] || 0) + (mlbSnap2[k] || 0);
    }
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentSeasonStints = [];
    player.stintBase1 = null;
    player.stintBase2 = null;
    player.stintBase2ByLevel = null;
    player.current1.teamG = npbStartTeamG;
    if (Array.isArray(player.currentMonthlyStats) && player.currentMonthlyStats.length > 0) {
      const lastMonRet = player.currentMonthlyStats[player.currentMonthlyStats.length - 1];
      if (lastMonRet && typeof lastMonRet === "object") {
        lastMonRet.movedAfterMonth = true;
        lastMonRet.moveTargetLeague = "NPB";
        lastMonRet.moveNote = "DFA→途中帰国";
      }
    }
    player.pendingNpbReturnNextYear = false;
  } else if (isAfterJulyDeadline) {
    // 8月以降：今季MLB成績を確定・リセットしたうえで来季からの日本球界復帰（今季残りは調整）
    const stintsPrevAfter = Array.isArray(player.currentSeasonStints) ? player.currentSeasonStints : [];
    const mlbCurStint1After = diffStatObjects(player.current1, player.stintBase1);
    const mlbCurStint2After = diffStatObjects(player.current2, player.stintBase2);
    const mlbSnapAfter = { ...player.current1 };
    const mlbSnap2After = { ...player.current2 };
    let pushedAnyMlbRowAfter = false;
    if (!Array.isArray(player.history)) player.history = [];
    stintsPrevAfter.forEach((st, idx) => {
      const isCont = idx > 0;
      player.history.push({
        year: st.year || player.calendarYear,
        age: st.age || player.age,
        leagueMode: st.leagueMode || "MLB",
        teamName: st.teamName || prevMlbTeamName,
        teamRank: null,
        posName: st.posName || player.posName,
        lineupLabel: st.lineupLabel || "",
        salary: isCont ? 0 : (st.salary || player.salary),
        isContinuationStint: isCont,
        isMidSeasonStint: true,
        stintNote: st.stintNote || "途中移籍",
        ovr: st.ovr || (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null),
        stats1: st.stats1 || createStatObject(player.isPitcher),
        stats2: st.stats2 || createStatObject(player.isPitcher),
        titles: [],
        farmTitles: []
      });
      pushedAnyMlbRowAfter = true;
    });
    if (hasStintActivity(mlbCurStint1After, mlbCurStint2After)) {
      player.history.push({
        year: player.calendarYear,
        age: player.age,
        leagueMode: "MLB",
        teamName: prevMlbTeamName,
        teamRank: null,
        posName: player.posName,
        lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
        salary: pushedAnyMlbRowAfter ? 0 : player.salary,
        isContinuationStint: pushedAnyMlbRowAfter,
        isMidSeasonStint: true,
        stintNote: "DFA→来季NPB復帰",
        ovr: typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null,
        stats1: mlbCurStint1After,
        stats2: mlbCurStint2After,
        titles: [],
        farmTitles: []
      });
      pushedAnyMlbRowAfter = true;
    }
    if (pushedAnyMlbRowAfter) {
      player._hasRecordedStintThisYear = player.calendarYear;
    }
    for (let k in mlbSnapAfter) {
      if (k !== "teamG") player.career1[k] = (player.career1[k] || 0) + (mlbSnapAfter[k] || 0);
    }
    for (let k in mlbSnap2After) {
      if (k !== "teamG") player.career2[k] = (player.career2[k] || 0) + (mlbSnap2After[k] || 0);
    }
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentSeasonStints = [];
    player.stintBase1 = null;
    player.stintBase2 = null;
    player.stintBase2ByLevel = null;
    player.current2ByLevel = null;
    player.current1.teamG = 143;
    player.pendingNpbReturnNextYear = true;
    player._skipHistoryPushOnWrapOnce = true;
  }

  cleanupMlbStatusOnLeave("NPB");
  player.leagueMode = "NPB";
  player.teamKey = chosen.teamKey;
  recordPlayerTeamMove(false, true);
  player.rivalRating = chosen.rivalRating || generateRivalRating(false);
  player.salary = chosen.annualSalary;
  player.contractYearsLeft = chosen.years > 1 ? chosen.years : 0;
  player.contractAnnualSalary = chosen.annualSalary;
  player.isMultiYearContract = chosen.years >= 2;
  if (player.savedNpbFaState && typeof player.savedNpbFaState === "object") {
    player.faTotalDays = player.savedNpbFaState.faTotalDays || 0;
    player.overseasFaDays = player.savedNpbFaState.overseasFaDays || 0;
    player.faRequirementDays = player.savedNpbFaState.faRequirementDays || 1015;
    player.hasDomesticFA = (player.faTotalDays || 0) >= (player.faRequirementDays || 1015);
    delete player.savedNpbFaState;
  } else {
    player.hasDomesticFA = false;
    player.faTotalDays = 0;
    player.overseasFaDays = 0;
    player.faRequirementDays = 580;
  }
  player.postingApproved = false;
  if (chosen.isIkuseiOffer) {
    ensureIkuseiState(player);
    player.isIkusei = true;
    player.ikuseiYears = 1;
    player.ikuseiType = "TRANSFER";
    player.previousUniformNumber = null;
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: chosen.teamKey,
      leagueMode: "NPB",
      isIkusei: true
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
      teamKey: chosen.teamKey,
      leagueMode: "NPB",
      isIkusei: false
    });
    player.managerTrust = 65;
  }

  // NPB復帰時再補正（ヒステリシスH ＋ 実戦ブランクB(1)）
  const lastHist = Array.isArray(player.history) && player.history.length > 0 ? player.history[player.history.length - 1] : null;
  const lastS1 = lastHist ? lastHist.stats1 : null;
  const hyst = {};
  let rustMult = 0.99;
  if (lastS1) {
    if (player.isPitcher) {
      const ipOuts = lastS1.ipOuts || 0;
      const g = lastS1.g || 0;
      if (ipOuts >= 60 && ((lastS1.bb || 0) * 27) / ipOuts > 4.20) {
        hyst.control = 0.95;
      }
      if (player.learnedMLBPitch) {
        hyst.breaking = 1.03;
        hyst.velocity = 1.02;
      }
      if (ipOuts < 150 && g < 28) rustMult = 0.93;
    } else {
      const ab = lastS1.ab || 0;
      const pa = ab + (lastS1.bb || 0) + (lastS1.hbp || 0) + (lastS1.sf || 0);
      const ops = parseFloat(calcRates(lastS1).ops) || 0;
      if (ab >= 100 && ops < 0.650) {
        hyst.power = 0.94;
        hyst.contact = 0.96;
      }
      if (pa < 220) rustMult = 0.93;
    }
  }
  player.npbReturnHysteresis = Object.keys(hyst).length > 0 ? hyst : null;
  player.npbReturnRustMult = rustMult;
  const _retTeamName = (typeof getEraTeamName === "function" ? getEraTeamName(chosen.teamKey) : null) || teamsData[chosen.teamKey].name;
  const timingTag = isAfterJulyDeadline
    ? `来季からの${_retTeamName}復帰決定（7月31日期限経過のため今季残りは調整）`
    : (isMidSeasonDfaReturn
      ? `${_retTeamName}へ復帰決定（今月でMLB出場を打ち切り、移籍準備・交渉期間を経て翌月からNPB出場）`
      : `${_retTeamName}へ復帰決定`);
  recordCareerHighlight(`🇯🇵 ${srcLgRet}から${_retTeamName}へ日本球界復帰（年俸${formatMoney(chosen.annualSalary)}円）。`);

  return `<span style="color: #2f855a; font-size: 14px; font-weight: bold;">🇯🇵 【日本球界復帰】 ${timingTag}！（${chosen.years === 1 ? "単年" : `${chosen.years}年`} 年俸${formatMoney(chosen.annualSalary)}円）</span><br>`;
}
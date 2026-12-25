function getPlayerOvr(p = player) {
  if (!p || !p.stats) return 50;
  const keys = getStatKeys(Boolean(p.isPitcher));
  return Math.round(keys.reduce((acc, k) => acc + (p.stats[k] || 0), 0) / keys.length);
}

// ============================================================================
// リーグ階級別ランク・成績難易度・評価段階（R < 1A < 2A < 3A < CPBL < KBO < NPB < MLB）
// ============================================================================
const LEAGUE_TIER_CONFIG = {
  R:    { tier: 1, label: "MLBマイナー(R)",   rankEvalMult: 0.35, batBabip: 1.18, batWalk: 1.26, batSo: 0.78, batHr: 1.00, pitLevelFactor: 0.80 },
  "1A": { tier: 2, label: "MLBマイナー(1A)",  rankEvalMult: 0.48, batBabip: 1.14, batWalk: 1.18, batSo: 0.84, batHr: 1.06, pitLevelFactor: 0.86 },
  "2A": { tier: 3, label: "MLBマイナー(2A)",  rankEvalMult: 0.65, batBabip: 1.08, batWalk: 1.10, batSo: 0.90, batHr: 1.05, pitLevelFactor: 0.92 },
  "3A": { tier: 4, label: "MLBマイナー(3A)",  rankEvalMult: 0.78, batBabip: 1.04, batWalk: 1.06, batSo: 0.94, batHr: 1.08, pitLevelFactor: 0.97 },
  CPBL: { tier: 5, label: "CPBL（台湾）",     rankEvalMult: 0.82, batBabip: 1.13, batWalk: 1.06, batSo: 0.83, batHr: 1.12, pitLevelFactor: 0.87 },
  KBO:  { tier: 6, label: "KBO（韓国）",      rankEvalMult: 0.92, batBabip: 1.08, batWalk: 1.08, batSo: 0.90, batHr: 1.10, pitLevelFactor: 0.96 },
  NPB:           { tier: 7, label: "NPB（日本）",          rankEvalMult: 1.00, batBabip: 1.00, batWalk: 1.00, batSo: 1.00, batHr: 1.00, pitLevelFactor: 1.00 },
  MLB:           { tier: 8, label: "MLB（メジャー）",      rankEvalMult: 1.18, batBabip: 0.95, batWalk: 0.95, batSo: 1.15, batHr: 1.04, pitLevelFactor: 1.07 },
  JP_INDIE_HIGH: { tier: 3, label: "日本独立L(上位)",      rankEvalMult: 0.55, batBabip: 1.15, batWalk: 1.25, batSo: 0.80, batHr: 1.14, pitLevelFactor: 0.78 },
  JP_INDIE_MID:  { tier: 2, label: "日本独立L(中堅)",      rankEvalMult: 0.45, batBabip: 1.24, batWalk: 1.32, batSo: 0.75, batHr: 1.32, pitLevelFactor: 0.70 },
  JP_INDIE_LOW:  { tier: 1, label: "日本独立L(下位・育成)", rankEvalMult: 0.32, batBabip: 1.36, batWalk: 1.44, batSo: 0.65, batHr: 1.75, pitLevelFactor: 0.56 }
};

function getLeagueTierProfile(leagueOrMinor = "NPB") {
  if (leagueOrMinor === "JP_INDIE") {
    const indProfT = (typeof getIndieTeamProfile === "function" && typeof player !== "undefined" && player)
      ? getIndieTeamProfile(getTeamInfo(player.teamKey).name)
      : { leagueLevel: "MID" };
    const lvl = indProfT.leagueLevel || "MID";
    return LEAGUE_TIER_CONFIG[`JP_INDIE_${lvl}`] || LEAGUE_TIER_CONFIG.JP_INDIE_MID;
  }
  return LEAGUE_TIER_CONFIG[leagueOrMinor] || LEAGUE_TIER_CONFIG.NPB;
}

// ============================================================================
// 球界内選手ランク（SS / S / A / B / C / D）・FAランクモジュール
// ============================================================================
const PLAYER_RANK_META = {
  SS: { tier: "SS", title: "球界の顔",   bg: "linear-gradient(135deg, #b7791f, #d69e2e)", solidBg: "#b7791f" },
  S:  { tier: "S",  title: "絶対的主力", bg: "#7c3aed", solidBg: "#7c3aed" },
  A:  { tier: "A",  title: "1軍主力",    bg: "#2563eb", solidBg: "#2563eb" },
  B:  { tier: "B",  title: "レギュラー", bg: "#0d9488", solidBg: "#0d9488" },
  C:  { tier: "C",  title: "控え・有望", bg: "#475569", solidBg: "#475569" },
  D:  { tier: "D",  title: "2軍・育成",  bg: "#64748b", solidBg: "#64748b" }
};

function getRankTierFromScore(score) {
  if (score >= 88) return "SS";
  if (score >= 74) return "S";
  if (score >= 58) return "A";
  if (score >= 42) return "B";
  if (score >= 25) return "C";
  return "D";
}

function scoreSingleSeasonForRank(p, s1, titles = [], isMLBSeason = false, leagueTierKey = null) {
  if (!p || !s1) return 0;
  const isP = Boolean(p.isPitcher);
  const titlesCount = Array.isArray(titles) ? titles.length : 0;
  let pts = 0;

  if (!isP) {
    const g = s1.g || 0;
    const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    const ops = parseFloat(calcRates(s1).ops) || 0;
    const hr = s1.hr || 0;
    const sb = s1.sb || 0;
    if (pa >= 40) {
      const regPA = isMLBSeason ? 502 : 443;
      const playRatio = Math.min(1.15, pa / regPA);
      const opsScore = Math.max(0, (ops - 0.560) * 65); // .750->12.3, .850->18.8, .950->25.3
      pts = (8 * Math.min(1.0, g / 110)) + opsScore * Math.min(1.1, 0.35 + playRatio * 0.65);
      if (hr >= 20) pts += Math.min(6, (hr - 15) * 0.25);
      if (sb >= 20) pts += Math.min(3, (sb - 15) * 0.15);
    } else if (g > 0) {
      pts = g >= 35 ? Math.min(10, g * 0.08 + sb * 0.16) : Math.min(4, g * 0.15);
    }
  } else {
    const ip = (s1.ipOuts || 0) / 3;
    const g = s1.g || 0;
    const pr = calcPitcherRates(s1);
    const eraVal = parseFloat(pr.era);
    const era = isNaN(eraVal) ? 5.50 : eraVal;
    const isStarter = (s1.gs || 0) >= (g * 0.4) || (p.pitcherRole || "SP") === "SP";
    if (isStarter && ip >= 15) {
      const regIP = isMLBSeason ? 162 : 143;
      const ipRatio = Math.min(1.15, ip / regIP);
      const eraScore = Math.max(0, (4.60 - era) * 7.2); // 3.00->11.5, 2.20->17.3, 1.70->20.9
      pts = (9 * Math.min(1.0, ipRatio)) + eraScore * Math.min(1.1, 0.35 + ipRatio * 0.65);
      pts += Math.min(6, (s1.w || 0) * 0.35);
    } else if (!isStarter && g >= 10) {
      const lev = (s1.hld || 0) + (s1.sv || 0) * 1.15;
      const gRatio = Math.min(1.1, g / 55);
      const eraScore = Math.max(0, (4.30 - era) * 6.5);
      pts = (8 * Math.min(1.0, gRatio)) + eraScore * Math.min(1.05, 0.35 + gRatio * 0.65);
      pts += Math.min(7, lev * 0.22);
    } else if (ip >= 3 || g >= 3) {
      pts = Math.min(4, ip * 0.25 + g * 0.2);
    }
  }

  pts += Math.min(10, titlesCount * 4.5);
  const effTierKey = leagueTierKey || (isMLBSeason ? "MLB" : ((p && p.leagueMode) || "NPB"));
  const tierEvalMult = getLeagueTierProfile(effTierKey).rankEvalMult;
  return Math.max(0, Math.min(44, pts * tierEvalMult));
}

function computeRawPlayerRankScore(p = player, latestStats1 = null, latestTitles = null) {
  if (!p || !p.stats) return 30;
  const ovr = getPlayerOvr(p);
  const isP = Boolean(p.isPitcher);
  const hist = Array.isArray(p.history) ? p.history : [];

  // 1. 直近1〜3年の1軍実績（最大40点）
  let s0Pts = 0;
  let s1Pts = 0;
  let s2Pts = 0;
  const hasCurSample = latestStats1
    ? (isP ? ((latestStats1.ipOuts || 0) >= 30 || (latestStats1.g || 0) >= 10) : ((latestStats1.ab || 0) >= 40 || (latestStats1.g || 0) >= 20))
    : false;

  const scoreHistSeason = (entry, checkTeamName) => {
    if (!entry) return 0;
    const isMlbEntry = entry.leagueMode === "MLB"
      || (checkTeamName && (entry.teamName || "").includes("MLB"))
      || (entry.stats1?.teamG || 143) >= 155;
    return scoreSingleSeasonForRank(p, entry.stats1, entry.titles, isMlbEntry, entry.leagueMode || null);
  };
  const prev1 = hist.length >= 1 ? hist[hist.length - 1] : null;
  const prev2 = hist.length >= 2 ? hist[hist.length - 2] : null;
  const prev3 = hist.length >= 3 ? hist[hist.length - 3] : null;

  if (hasCurSample) {
    s0Pts = scoreSingleSeasonForRank(p, latestStats1, latestTitles || [], p.leagueMode === "MLB", p.leagueMode || "NPB");
    s1Pts = scoreHistSeason(prev1, true);
    s2Pts = scoreHistSeason(prev2, true);
  } else {
    s0Pts = scoreHistSeason(prev1, false);
    s1Pts = scoreHistSeason(prev2, false);
    s2Pts = scoreHistSeason(prev3, false);
  }

  let recentPerfPts = s0Pts;
  if (s1Pts > 0 && s2Pts > 0) recentPerfPts = s0Pts * 0.58 + s1Pts * 0.27 + s2Pts * 0.15;
  else if (s1Pts > 0) recentPerfPts = s0Pts * 0.68 + s1Pts * 0.32;

  // 2. 現在の能力 OVR（最大25点）
  const abilityPts = Math.max(0, Math.min(25, ((ovr - 32) / 50) * 25));

  // 3. 通算キャリア実績＆ドラフト格（最大36点：通算実績が晩年の格をしっかり支える）
  const car1 = p.career1 || {};
  let careerRawPts = 0;
  if (!isP) {
    careerRawPts += Math.min(14, ((car1.h || 0) / 1700) * 14);
    careerRawPts += Math.min(9, ((car1.hr || 0) / 280) * 9);
    careerRawPts += Math.min(5, ((car1.g || 0) / 1200) * 5);
  } else {
    const carIp = (car1.ipOuts || 0) / 3;
    careerRawPts += Math.min(14, (carIp / 1500) * 14);
    careerRawPts += Math.min(9, ((car1.w || 0) / 110 + ((car1.sv || 0) + (car1.hld || 0)) / 190) * 9);
    careerRawPts += Math.min(5, ((car1.g || 0) / 420) * 5);
  }
  careerRawPts += Math.min(10, (p.totalTitles || 0) * 2.2 + (p.mlbTitlesCount || 0) * 2.6 + (p.japanChampions || 0) * 0.6 + (p.wsChampions || 0) * 0.8);
  careerRawPts = Math.min(36, careerRawPts);

  // 若手期（プロ1〜3年目）のドラフト順位別期待格（年数が進むにつれプロ実績勝負へ移行）
  const proYr = p.proYear || 1;
  const yearDecay = proYr <= 3 ? ((4 - proYr) / 3) : 0;
  let draftExpectBonus = 0;
  if (yearDecay > 0) {
    if (p.isIkusei || p.draftRank === "IKUSEI") {
      draftExpectBonus = -6;
    } else if (p.leagueMode === "MLB" && !p.draftRank) {
      draftExpectBonus = p.mlbContractType === "MAJOR_GUARANTEED" ? 18 : 12;
    } else {
      const rankNum = Number(p.draftRank) || 4;
      const rankBonusTable = { 1: 16, 2: 11, 3: 6, 4: 2, 5: -2, 6: -5, 7: -8, 8: -10 };
      draftExpectBonus = rankBonusTable[rankNum] ?? 0;
    }
  }
  const careerPts = Math.max(0, Math.min(36, careerRawPts + draftExpectBonus * yearDecay));

  // 4. 年俸・契約規模・スター人気（最大15点）
  const salMan = p.salary || 400;
  const salRatio = p.leagueMode === "MLB"
    ? Math.min(1.0, Math.log10(Math.max(1000, salMan) / 1000) / Math.log10(300))
    : Math.min(1.0, Math.log10(Math.max(400, salMan) / 400) / Math.log10(150));
  const contractBonus = p.isMultiYearContract ? 2.0 : 0;
  const fanPts = ((p.fanSupport || 50) / 100) * 5;
  const statusPts = Math.min(15, salRatio * 8.5 + fanPts + contractBonus);

  let total = Math.round(recentPerfPts + abilityPts + careerPts + statusPts);

  // 5. 生涯功労フロア（通算実績を積んだ選手は晩年に衰えても一定の球界格を維持する）
  if (!p.isIkusei) {
    let careerFloor = 0;
    const totalTitles = p.totalTitles || 0;
    if (!isP) {
      const h = car1.h || 0;
      const hr = car1.hr || 0;
      const g = car1.g || 0;
      if (h >= 2500 || hr >= 450 || totalTitles >= 10) careerFloor = 88; // SSランク永久保証
      else if (h >= 1800 || hr >= 320 || totalTitles >= 5) careerFloor = 74; // Sランク永久保証
      else if (h >= 1100 || hr >= 160 || g >= 1300 || totalTitles >= 2) careerFloor = 60; // Aランク保証
      else if (h >= 650 || hr >= 70 || g >= 800 || totalTitles >= 1) careerFloor = 46; // Bランク保証
      else if (h >= 300 || hr >= 30 || g >= 400) careerFloor = 30; // Cランク保証
    } else {
      const ip = (car1.ipOuts || 0) / 3;
      const w = car1.w || 0;
      const svh = (car1.sv || 0) + (car1.hld || 0);
      const g = car1.g || 0;
      if (w >= 200 || svh >= 350 || ip >= 2700 || totalTitles >= 10) careerFloor = 88; // SSランク永久保証
      else if (w >= 140 || svh >= 230 || ip >= 1900 || totalTitles >= 5) careerFloor = 74; // Sランク永久保証
      else if (w >= 75 || svh >= 120 || ip >= 1050 || totalTitles >= 2) careerFloor = 60; // Aランク保証
      else if (w >= 40 || svh >= 65 || ip >= 600 || g >= 240 || totalTitles >= 1) careerFloor = 46; // Bランク保証
      else if (w >= 18 || svh >= 30 || ip >= 300 || g >= 110) careerFloor = 30; // Cランク保証
    }
    if (careerFloor > 0) {
      total = Math.max(total, careerFloor);
    }
  }
  // プロ1年目（入団初期値）のドラフト順位に応じた格の初期レンジ補正
  if (proYr === 1 && hist.length === 0 && !hasCurSample) {
    const rookieRangeTable = {
      IKUSEI: { min: 10, max: 23, delta: -4 },
      1: { min: 46, max: 68, delta: 10 },
      2: { min: 38, max: 56, delta: 6 },
      3: { min: 30, max: 48, delta: 2 },
      4: { min: 24, max: 41, delta: -2 },
      5: { min: 14, max: 34, delta: -5 },
      6: { min: 14, max: 34, delta: -7 },
      7: { min: 14, max: 34, delta: -9 },
      8: { min: 14, max: 34, delta: -11 }
    };
    const rangeKey = (p.isIkusei || p.draftRank === "IKUSEI")
      ? "IKUSEI"
      : (typeof p.draftRank === "number" && p.draftRank >= 1 && p.draftRank <= 8 ? p.draftRank : null);
    const cfg = rangeKey !== null ? rookieRangeTable[rangeKey] : null;
    if (cfg) {
      total = Math.max(cfg.min, Math.min(cfg.max, total + cfg.delta));
    }
  }
  if (p.isIkusei) {
    total = Math.min(34, total);
  }
  return Math.max(5, Math.min(100, total));
}

function updatePlayerRank(p = player, options = {}) {
  if (!p) return { score: 30, tier: "C", meta: PLAYER_RANK_META.C };
  const rawScore = computeRawPlayerRankScore(p, options.latestStats1 || null, options.latestTitles || null);
  const prevScore = typeof p.hiddenRankScore === "number" ? p.hiddenRankScore : null;

  let nextScore = rawScore;
  if (options.isOffseason && prevScore !== null && !p.isIkusei) {
    // 格の慣性：オフ1回で最大12点までしか急落しない（実力以上の過去の栄光＝名選手の重み）
    nextScore = Math.max(rawScore, prevScore - 12);
  } else if (typeof options.minScoreFloor === "number" && !p.isIkusei) {
    nextScore = Math.max(rawScore, options.minScoreFloor);
  }
  if (p.isIkusei) {
    nextScore = Math.min(34, nextScore);
  }
  nextScore = Math.max(5, Math.min(100, Math.round(nextScore)));
  const nextTier = getRankTierFromScore(nextScore);
  p.hiddenRankScore = nextScore;
  p.hiddenRankTier = nextTier;
  return { score: nextScore, tier: nextTier, meta: PLAYER_RANK_META[nextTier] };
}

function getPlayerRankInfo(p = player) {
  if (!p) return { score: 30, tier: "C", meta: PLAYER_RANK_META.C };
  if (typeof p.hiddenRankScore !== "number" || !p.hiddenRankTier || !PLAYER_RANK_META[p.hiddenRankTier]) {
    return updatePlayerRank(p);
  }
  return {
    score: p.hiddenRankScore,
    tier: p.hiddenRankTier,
    meta: PLAYER_RANK_META[p.hiddenRankTier]
  };
}

function getPlayerFARankInfo(p = player) {
  const rankInfo = getPlayerRankInfo(p);
  const sal = p ? (p.salary || 0) : 0;
  const curCalYear = (p && p.calendarYear) ? p.calendarYear : 2026;
  const nextAprilAge = (p ? (p.age || 25) : 25) + 1;
  const isReFa = Boolean(p && p.hasUsedDomesticFA);

  // 2026年10月30日発表改正：翌年4月1日時点で35歳以上はランク不問で補償なし
  if (nextAprilAge >= 35) {
    return {
      faRank: "C",
      hasCompensation: false,
      compText: curCalYear >= 2027
        ? "2027年新規定・35歳以上特例：補償なし（獲りやすい）"
        : "2026年特例：35歳以上につき補償なし（獲りやすい）"
    };
  }

  const isRankA = rankInfo.tier === "SS" || (rankInfo.score >= 82 && sal >= 18000) || sal >= 25000;
  const isRankB = rankInfo.tier === "S" || (rankInfo.tier === "A" && sal >= 9500) || sal >= 11000;

  // 2027年オフ以降：人的補償を完全撤廃し、ドラフト指名権または金銭補償のみへ移行
  if (curCalYear >= 2027) {
    if (isRankA) {
      return { faRank: "A", hasCompensation: true, compText: "2027年新規定：Aランク・人的補償なし（ドラフト2巡目指名権/金銭80〜130%）" };
    }
    if (isRankB) {
      return { faRank: "B", hasCompensation: true, compText: "2027年新規定：Bランク・人的補償なし（ドラフト3巡目指名権/金銭60〜100%）" };
    }
    if (rankInfo.tier === "A" || sal >= 8000) {
      return { faRank: "B", hasCompensation: true, compText: "2027年新規定：8位帯・人的補償なし（金銭60%のみ）" };
    }
    return { faRank: "C", hasCompensation: false, compText: "2027年新規定：Cランク・補償なし（獲りやすい）" };
  }

  // 2026年オフ：A(1〜3位) / B(4〜10位) / C(11位以下)、再FA時は金銭割合半減
  if (isRankA) {
    return {
      faRank: "A",
      hasCompensation: true,
      compText: isReFa ? "2026年規定：Aランク（人的28人外＋金銭半減）" : "2026年規定：Aランク（人的28人外＋50% or 金銭80%）"
    };
  }
  if (isRankB) {
    return {
      faRank: "B",
      hasCompensation: true,
      compText: isReFa ? "2026年規定：Bランク（人的28人外＋金銭半減）" : "2026年規定：Bランク（人的28人外＋40% or 金銭60%）"
    };
  }
  return { faRank: "C", hasCompensation: false, compText: "2026年規定：Cランク・補償なし（獲りやすい）" };
}

function recordCareerHighlight(text, yearOverride = null, ageOverride = null) {
  if (!player || !text) return;
  if (!Array.isArray(player.careerTimeline)) player.careerTimeline = [];
  const year = yearOverride ?? player.calendarYear ?? 2027;
  const age = ageOverride ?? player.age ?? 18;
  player.careerTimeline.push({ year, age, text });
}

// ============================================================================
// 今季ハイライト記録・取得 & サクサク進行ポリシー一元管理モジュール
// ============================================================================

/**
 * サクサク進行時のイベント種別ごとの方針（stop / toast / skip）一元テーブル。
 * - stop:  必ず進行を停止し、ユーザーに選択・確認を求める
 * - toast: モーダルで止めずに右上のトースト通知＋今季ハイライト自動記録で流す
 * - skip:  サクサク進行時はポップアップや待機演出を省略・短縮する
 */
const FAST_FORWARD_EVENT_POLICIES = {
  // === stop（選択・確認必須） ===
  contract_renewal:       { action: "stop",  category: "契約更改",     label: "契約更改（サイン／保留して再交渉／出来高）" },
  contract_holdout:       { action: "stop",  category: "契約更改",     label: "保留交渉・越年交渉・減額制限超過" },
  contract_multi_year:    { action: "stop",  category: "契約更改",     label: "複数年契約・年俸調停・KBO外国人枠昇格" },
  fa_posting_offers:      { action: "stop",  category: "FA・移籍",     label: "FA宣言・ポスティング・オファー選択" },
  physical_renegotiation: { action: "stop",  category: "FA・移籍",     label: "身体検査（フィジカルチェック）再交渉" },
  release_and_survival:   { action: "stop",  category: "戦力外・進路", label: "戦力外通告・育成降格打診・10月末自動自由契約" },
  tryout_and_career_path: { action: "stop",  category: "戦力外・進路", label: "トライアウト・個別テスト・海外サバイバル・独立L・社会人・引退選択" },
  offseason_choice_event: { action: "stop",  category: "オフ選択",     label: "コンバート打診・フォーム改造・起用法変更・直訴など選択肢付きイベント" },
  kbo_military_service:   { action: "stop",  category: "海外規定",     label: "KBO兵役（代表免除・尚武・現役兵・除隊）" },
  mlb_roster_rules:       { action: "stop",  category: "MLB規定",      label: "MLBルール5・ノンテンダー・QO・DFA・リリース・4Aバイアウト・オプトアウト" },
  career_milestone_major: { action: "stop",  category: "キャリア節目", label: "ドラフト指名・支配下登録・初1軍／初MLB昇格・トレード／現役ドラフト・シーズン総括・超大記録・殿堂入り" },
  severe_injury:          { action: "stop",  category: "大ケガ",       label: "シーズン絶望級の大ケガ・手術離脱" },

  // === toast（止めずに流す：トースト通知＋今季ハイライト自動記録） ===
  routine_roster_move:    { action: "toast", category: "昇降格",       label: "通常の1軍⇔2軍昇降格・MLBマイナー内昇降格" },
  light_moderate_injury:  { action: "toast", category: "ケガ・復帰",   label: "軽傷〜中程度のケガと復帰" },
  slump_change:           { action: "toast", category: "スランプ",     label: "スランプ突入・脱出" },
  awakening_notice:       { action: "toast", category: "覚醒",         label: "覚醒通知（確認のみ）・才能開花・選手寿命延長" },
  monthly_mvp:            { action: "toast", category: "月間表彰",     label: "月間MVP・ファーム月間MVP" },
  medium_milestone:       { action: "toast", category: "中規模記録",   label: "中規模マイルストーン・自己歴代レコード更新" },

  // === skip（サクサク進行時は省略・短縮） ===
  routine_month_popup:    { action: "skip",  category: "月次経過",     label: "特記事項のない月次経過ポップアップ・日常育成イベント" },
  spring_camp_routine:    { action: "skip",  category: "春季キャンプ", label: "通常の春季キャンプ／スプリングトレーニング経過" },
  animation_wait:         { action: "skip",  category: "演出待機",     label: "ドラフト中継・祝賀エフェクト・モーダル遷移待機" }
};

function isFastForwardActive() {
  return typeof isFastForwardMode !== "undefined" && Boolean(isFastForwardMode);
}

function getFastForwardPolicy(policyKey) {
  const entry = policyKey && FAST_FORWARD_EVENT_POLICIES[policyKey];
  return entry ? entry.action : "stop";
}

function shouldStopInFastForward(policyKey) {
  if (!isFastForwardActive()) return true;
  return getFastForwardPolicy(policyKey) === "stop";
}

function shouldToastInFastForward(policyKey) {
  return isFastForwardActive() && getFastForwardPolicy(policyKey) === "toast";
}

function shouldSkipInFastForward(policyKey) {
  return isFastForwardActive() && getFastForwardPolicy(policyKey) === "skip";
}

/**
 * triggerEvent 呼び出し時のサクサク進行判定を一元解決する。
 * @param {object} evData
 * @returns {{ mode: "show"|"toast"|"skip", policyKey: string }}
 */
function resolveFastForwardEventDecision(evData) {
  const ev = evData && typeof evData === "object" ? evData : {};
  const choices = Array.isArray(ev.choices) ? ev.choices : [];
  if (!isFastForwardActive()) {
    return { mode: "show", policyKey: ev.policyKey || "" };
  }
  if (ev.forceShow) {
    return { mode: "show", policyKey: ev.policyKey || "explicit_force" };
  }

  // 明示的なポリシー指定がある場合
  if (ev.policyKey && FAST_FORWARD_EVENT_POLICIES[ev.policyKey]) {
    const act = getFastForwardPolicy(ev.policyKey);
    if (act === "stop") return { mode: "show", policyKey: ev.policyKey };
    if (choices.length <= 1) {
      return { mode: act === "skip" ? "skip" : "toast", policyKey: ev.policyKey };
    }
    return { mode: "show", policyKey: ev.policyKey };
  }

  // 複数選択肢があるイベントは原則必ず停止する
  if (choices.length !== 1) {
    return { mode: "show", policyKey: "multi_choice" };
  }

  // 単発確認モーダルのタイトルベース保護判定（未指定時のフォールバック）
  const titleStr = String(ev.title || "");
  const isProtectedStopTitle = /ドラフト会議.*指名|競合ドラフト1位|支配下.*昇格|支配下選手登録|契約更改|保留|越年|減額制限|年俸調停|スプリングトレーニング.*開幕|開幕メジャー|初1軍|初昇格|トレード|現役ドラフト|人的補償|シーズン成績レポート|年間成績|戦力外|自由契約|リリース|DFA|ノンテンダー|QO|クオリファイング|オプトアウト|ルール5|40人枠|指名漏れ|指名見送り|入団決定|国際FA契約|現役引退|引退|勇退|獲得オファーなし|マイナーオファーなし|テスト不合格|残留交渉妥結|古巣拘束|逆輸入ドラフト|代替外国人|練習生から選手契約|グランドチャンピオンシップ|選手兼任コーチ|レジェンド表彰|独立リーグの星|兵役|身体検査|フィジカルチェック|ポスティング|殿堂|名球会|完全試合|ノーヒットノーラン|歴史的大記録|レア称号|順位縛り発動|大学\d+年.*成績|社会人\d+年目.*成績|独立L.*\d+年目|独立リーグ.*\d+年目|チャレンジ達成|キューバ|NPB2軍参入/.test(titleStr);
  if (isProtectedStopTitle) {
    return { mode: "show", policyKey: "career_milestone_major" };
  }
  if (/結果（成功）|結果（失敗）|結果：/.test(titleStr)) {
    return { mode: "toast", policyKey: "routine_month_popup" };
  }
  return { mode: "toast", policyKey: "default_single_choice" };
}

/**
 * ポリシーに応じて「モーダル停止 / トースト流す / 省略」＋「今季ハイライト自動記録」を一元処理する。
 */
async function handleSeasonNotificationByPolicy(policyKey, modalOpts = {}, skipEvent = false, highlightOpts = null) {
  const opts = modalOpts && typeof modalOpts === "object" ? modalOpts : {};
  const title = opts.title || "📋 お知らせ";
  const text = opts.text || "";
  const btn = opts.btn || "確認する";
  const extraOpts = (opts.extraOpts && typeof opts.extraOpts === "object") ? { ...opts.extraOpts } : {};

  if (highlightOpts && highlightOpts.text && typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(highlightOpts.text, highlightOpts);
  }

  const ffActive = isFastForwardActive();
  const action = getFastForwardPolicy(policyKey);

  if (ffActive) {
    if (action === "skip") {
      return;
    }
    if (action === "toast") {
      if (typeof pushGameToast === "function") {
        pushGameToast(title, text);
      }
      return;
    }
    // action === "stop"
    const stopOpts = { ...extraOpts, policyKey, forceShow: true };
    if (skipEvent && typeof queuePlaySeasonAlert === "function") {
      queuePlaySeasonAlert(title, text, btn, stopOpts);
      return;
    }
    if (typeof showAlertModal === "function") {
      await showAlertModal(title, text, btn, stopOpts);
    }
    return;
  }

  // 通常進行時
  const normOpts = { ...extraOpts, policyKey };
  if (skipEvent && typeof queuePlaySeasonAlert === "function") {
    queuePlaySeasonAlert(title, text, btn, normOpts);
    return;
  }
  if (typeof showAlertModal === "function") {
    await showAlertModal(title, text, btn, normOpts);
  }
}

function normalizeSeasonHighlightType(rawType = "normal") {
  const t = String(rawType || "normal").toLowerCase();
  if (["promotion", "record", "positive", "award", "awakening", "good"].includes(t)) return t;
  if (["injury", "slump", "negative", "demotion", "bad"].includes(t)) return t;
  return "normal";
}

function getSeasonHighlightColorGroup(rawType = "normal") {
  const t = String(rawType || "normal").toLowerCase();
  if (["promotion", "record", "positive", "award", "awakening", "good"].includes(t)) return "good";
  if (["injury", "slump", "negative", "demotion", "bad"].includes(t)) return "bad";
  return "normal";
}

function resolveHighlightMonthNumber(monthOverride = null, p = player) {
  if (typeof monthOverride === "number" && Number.isFinite(monthOverride)) {
    return Math.max(1, Math.min(12, Math.round(monthOverride)));
  }
  if (!p) return 4;
  if (p._inOffseasonWrap) return 10;
  const maxG = typeof getSeasonGames === "function" ? getSeasonGames() : 143;
  const curG = p.current1?.teamG || 0;
  if (curG <= 0) return 3;
  if (curG >= maxG) return 10;
  const chunkMax = Math.max(1, Math.ceil(maxG / 6));
  return Math.max(4, Math.min(10, 4 + Math.min(5, Math.floor(Math.max(0, curG - 1) / chunkMax))));
}

function recordSeasonHighlight(text, opts = {}) {
  if (typeof player === "undefined" || !player || !text) return;
  if (!Array.isArray(player.seasonHighlights)) player.seasonHighlights = [];
  const month = resolveHighlightMonthNumber(opts.month, player);
  const priority = opts.priority === "S" ? "S" : "A";
  const type = normalizeSeasonHighlightType(opts.type || "normal");
  const cleanText = String(text).replace(/\s+/g, " ").trim();
  if (!cleanText) return;
  const dedupeKey = opts.dedupeKey ? String(opts.dedupeKey) : "";

  if (dedupeKey) {
    const existingIdx = player.seasonHighlights.findIndex(item => item && item.dedupeKey === dedupeKey);
    if (existingIdx >= 0) {
      player.seasonHighlights[existingIdx] = {
        month,
        text: cleanText,
        priority,
        type,
        dedupeKey
      };
      return;
    }
  } else {
    const dup = player.seasonHighlights.some(item => item && item.month === month && item.text === cleanText);
    if (dup) return;
  }

  player.seasonHighlights.push({
    month,
    text: cleanText,
    priority,
    type,
    ...(dedupeKey ? { dedupeKey } : {})
  });
}

function queueNextSeasonHighlight(text, opts = {}) {
  if (typeof player === "undefined" || !player || !text) return;
  if (!Array.isArray(player._pendingNextSeasonHighlights)) player._pendingNextSeasonHighlights = [];
  player._pendingNextSeasonHighlights.push({
    month: typeof opts.month === "number" ? opts.month : 3,
    text: String(text).replace(/\s+/g, " ").trim(),
    priority: opts.priority === "S" ? "S" : "A",
    type: normalizeSeasonHighlightType(opts.type || "normal"),
    ...(opts.dedupeKey ? { dedupeKey: String(opts.dedupeKey) } : {})
  });
}

function resetSeasonHighlights(consumePending = true) {
  if (typeof player === "undefined" || !player) return;
  player.seasonHighlights = [];
  if (consumePending && Array.isArray(player._pendingNextSeasonHighlights) && player._pendingNextSeasonHighlights.length > 0) {
    player._pendingNextSeasonHighlights.forEach(item => {
      if (item && item.text) {
        recordSeasonHighlight(item.text, item);
      }
    });
  }
  delete player._pendingNextSeasonHighlights;
}

function getDisplaySeasonHighlights(p = player, maxCount = 6) {
  const raw = (p && Array.isArray(p.seasonHighlights)) ? p.seasonHighlights.filter(it => it && it.text) : [];
  if (raw.length === 0) {
    const injG = (p && p.seasonInjuryGames) || 0;
    const fallbackText = injG >= 45
      ? "故障と向き合いながらシーズンを戦い抜く"
      : "大きな離脱なくシーズンを完走";
    return [{
      month: 10,
      text: fallbackText,
      priority: "A",
      type: injG >= 45 ? "injury" : "normal",
      isFallback: true
    }];
  }
  const indexed = raw.map((it, idx) => ({
    month: typeof it.month === "number" && Number.isFinite(it.month) ? it.month : 4,
    text: String(it.text),
    priority: it.priority === "S" ? "S" : "A",
    type: normalizeSeasonHighlightType(it.type || "normal"),
    _idx: idx
  }));
  const sList = indexed.filter(it => it.priority === "S");
  const aList = indexed.filter(it => it.priority !== "S");
  const picked = [...sList, ...aList].slice(0, Math.max(1, maxCount));
  picked.sort((a, b) => (a.month - b.month) || (a._idx - b._idx));
  return picked.map(({ _idx, ...rest }) => rest);
}

// ============================================================================
// 背番号割り当て共通関数 & 育成選手制度 アップデート版モジュール
// ============================================================================
function assignRealisticUniformNumber(p = player, options = {}) {
  const opts = options || {};
  const teamKey = opts.teamKey !== undefined ? opts.teamKey : (p && p.teamKey);
  const leagueMode = opts.leagueMode !== undefined ? opts.leagueMode : ((p && p.leagueMode) || "NPB");
  const isPromotion = Boolean(opts.isPromotion);
  const isIkusei = isPromotion ? false : (opts.isIkusei !== undefined ? Boolean(opts.isIkusei) : Boolean(p && p.isIkusei));
  const isPitcher = Boolean(p && p.isPitcher);
  const rawPos = (p && (p.posKey || p.pos)) || "";
  const posKey = (p && p.posKey) || (
    isPitcher
      ? ((["SP", "RP", "CP"].includes(rawPos) ? rawPos : null) || (p && p.pitcherRole) || "SP")
      : ((["C", "1B", "2B", "3B", "SS", "OF", "DH"].includes(rawPos) ? rawPos : null) || "OF")
  );
  const isLefty = Boolean(p && p.throws === "L");
  const retiredSet = new Set(
    typeof getRetiredUniformNumbers === "function" ? getRetiredUniformNumbers(teamKey, leagueMode) : []
  );

  const makeRange = (start, end) => {
    const arr = [];
    for (let i = start; i <= end; i++) arr.push(i);
    return arr;
  };
  const validMin = isIkusei ? 101 : 0;
  const validMax = isIkusei ? 149 : 99;
  const fallbackMin = isIkusei ? 101 : 1;
  const fallbackMax = isIkusei ? 149 : 99;
  const isValidNum = (n) => Number.isInteger(n) && n >= validMin && n <= validMax && !retiredSet.has(n);

  const pickFromPools = (pools) => {
    for (const pool of pools) {
      const candidates = pool.filter(isValidNum);
      if (candidates.length > 0) {
        return candidates[Math.floor(Math.random() * candidates.length)];
      }
    }
    // フォールバック: [1..99]（育成は [101..149]）から永久欠番を除いた空き番号へ安全にフォールバック
    const allValid = makeRange(fallbackMin, fallbackMax).filter(n => !retiredSet.has(n));
    if (allValid.length === 0) return fallbackMin;
    const primaryPool = (pools[0] && pools[0].length > 0) ? pools[0] : [Math.floor((fallbackMin + fallbackMax) / 2)];
    let bestDist = Infinity;
    let nearest = [];
    for (const n of allValid) {
      let minDist = Infinity;
      for (const target of primaryPool) {
        const d = Math.abs(n - target);
        if (d < minDist) minDist = d;
      }
      if (minDist < bestDist) {
        bestDist = minDist;
        nearest = [n];
      } else if (minDist === bestDist) {
        nearest.push(n);
      }
    }
    return nearest[Math.floor(Math.random() * nearest.length)];
  };

  // ポジション×立場別の現実的背番号テーブル
  const STAR_POOLS = {
    SP_R: [11, 14, 15, 16, 17, 18, 19, 20],
    SP_L: [13, 14, 16, 17, 18, 19, 21, 28, 29],
    RP:   isLefty ? [12, 13, 14, 17, 19, 20, 21, 22, 26, 28, 47] : [12, 13, 14, 17, 19, 20, 22, 26],
    CP:   [11, 14, 19, 20, 22, 24, 30, 39],
    C:    [2, 10, 22, 27, 31, 32, 37],
    "1B": [3, 5, 10, 25, 33, 35, 44, 55],
    DH:   [3, 5, 10, 25, 33, 35, 44, 55],
    "2B": [1, 2, 4, 6, 7, 23, 32],
    "3B": [3, 5, 7, 8, 25, 31, 55],
    SS:   [0, 1, 2, 6, 7, 8, 23],
    OF:   [1, 7, 8, 9, 23, 24, 31, 51]
  };
  const MID_POOLS = {
    SP_R: [12, 13, 15, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 34],
    SP_L: [13, 21, 28, 29, 34, 41, 47],
    RP:   isLefty ? [47, 47, ...makeRange(20, 39), ...makeRange(41, 49)] : [...makeRange(20, 39), ...makeRange(41, 49)],
    CP:   [22, 24, ...makeRange(30, 39), ...makeRange(43, 49)],
    C:    [22, 27, ...makeRange(31, 39), ...makeRange(40, 45)],
    "1B": [25, ...makeRange(33, 39), 44, ...makeRange(52, 55)],
    DH:   [25, ...makeRange(33, 39), 44, ...makeRange(52, 55)],
    "2B": [0, 2, 4, 6, 23, ...makeRange(32, 38), ...makeRange(40, 48)],
    SS:   [0, 2, 4, 6, 23, ...makeRange(32, 38), ...makeRange(40, 48)],
    "3B": [5, 24, 25, ...makeRange(31, 36), ...makeRange(44, 55)],
    OF:   [8, 9, 23, 24, ...makeRange(31, 38), ...makeRange(44, 51)]
  };
  const GENERAL_MOVE_POOLS = {
    SP_R: [...makeRange(25, 34), ...makeRange(40, 64)],
    SP_L: [28, 29, 34, 41, 47, 47, 57, ...makeRange(40, 64)],
    RP:   isLefty ? [47, 57, ...makeRange(25, 39), ...makeRange(41, 64)] : [...makeRange(25, 39), ...makeRange(41, 64)],
    CP:   [...makeRange(30, 39), ...makeRange(43, 64)],
    C:    [27, ...makeRange(31, 64)],
    "1B": [25, ...makeRange(33, 39), 44, ...makeRange(45, 64)],
    DH:   [25, ...makeRange(33, 39), 44, ...makeRange(45, 64)],
    "2B": [...makeRange(32, 38), ...makeRange(40, 64)],
    SS:   [...makeRange(32, 38), ...makeRange(40, 64)],
    "3B": [25, ...makeRange(31, 36), ...makeRange(44, 64)],
    OF:   [...makeRange(31, 38), ...makeRange(44, 65)]
  };
  const resolvePosPool = (table) => {
    if (isPitcher) {
      if (posKey === "RP") return table.RP;
      if (posKey === "CP") return table.CP;
      return isLefty ? table.SP_L : table.SP_R;
    }
    return table[posKey] || table.OF;
  };

  // 1. 育成契約（101〜149）
  if (isIkusei) {
    return pickFromPools([makeRange(101, 149)]);
  }

  // 2. 育成→支配下昇格
  if (isPromotion) {
    const rawPref = opts.preferredNumber !== undefined ? opts.preferredNumber : (p && p.previousUniformNumber);
    if (rawPref !== null && rawPref !== undefined && rawPref !== "") {
      const pref = Number(rawPref);
      if (isValidNum(pref)) {
        return pref;
      }
    }
    return pickFromPools([[...makeRange(40, 69), ...makeRange(90, 99)]]);
  }

  // 3. MLB
  if (leagueMode === "MLB") {
    const rosterStatus = opts.mlbRosterStatus || (p && p.mlbRosterStatus);
    const contractType = opts.mlbContractType || (p && p.mlbContractType);
    const isMinorOrInvite =
      opts.isMinor === true ||
      opts.isMajorMove === false ||
      rosterStatus === "MINORS" ||
      contractType === "MINOR_INVITE" ||
      contractType === "MINOR_CONTRACT";
    if (isMinorOrInvite) {
      return pickFromPools([makeRange(55, 99)]);
    }
    if (isPitcher) {
      return pickFromPools([makeRange(11, 55)]);
    }
    return pickFromPools([[...makeRange(1, 35), ...makeRange(44, 55)]]);
  }

  // 4. NPB / KBO / CPBL 外国人選手（支配下）
  const isForeign = opts.isForeign !== undefined
    ? Boolean(opts.isForeign)
    : Boolean(
        p &&
        (leagueMode === "NPB" || leagueMode === "KBO" || leagueMode === "CPBL") &&
        typeof isForeignPlayerInLeague === "function" &&
        isForeignPlayerInLeague(p, leagueMode)
      );
  if (isForeign && (leagueMode === "NPB" || leagueMode === "KBO" || leagueMode === "CPBL")) {
    const foreignPool = isPitcher
      ? [...makeRange(40, 59), ...makeRange(90, 99)]
      : [42, 44, 49, ...makeRange(50, 59), ...makeRange(90, 99)];
    return pickFromPools([foreignPool]);
  }

  // 5. ドラフト指名
  const draftRankNum = Number(opts.draftRank);
  if (Number.isFinite(draftRankNum) && draftRankNum >= 1) {
    if (draftRankNum === 1) {
      return pickFromPools([resolvePosPool(STAR_POOLS)]);
    }
    if (draftRankNum === 2 || draftRankNum === 3) {
      return pickFromPools([resolvePosPool(MID_POOLS)]);
    }
    if (draftRankNum >= 6) {
      return pickFromPools([makeRange(50, 69)]);
    }
    // ドラフト4〜5位
    if (isPitcher) {
      const p45 = isLefty ? [47, 57, ...makeRange(40, 64)] : makeRange(40, 64);
      return pickFromPools([p45]);
    }
    if (posKey === "OF") {
      return pickFromPools([makeRange(48, 65)]);
    }
    return pickFromPools([makeRange(45, 64)]);
  }

  // 6. FA移籍・実績ある主力（SS/S/A級・大物復帰）
  const rankTier = (p && typeof getPlayerRankInfo === "function") ? getPlayerRankInfo(p).tier : "C";
  const isStarTier = rankTier === "SS" || rankTier === "S" || rankTier === "A";
  const isMajorMove = opts.isMajorMove === true || (opts.isMajorMove !== false && isStarTier);
  if (isMajorMove) {
    return pickFromPools([resolvePosPool(STAR_POOLS), resolvePosPool(MID_POOLS)]);
  }

  // 7. 一般移籍・戦力外拾い上げ（25..68 のうちポジション傾向に近い番号帯）
  return pickFromPools([resolvePosPool(GENERAL_MOVE_POOLS), makeRange(25, 68)]);
}

function isDemotedVeteranIkuseiType(type) {
  return type === "DEMOTED_VETERAN" || type === "DEMOTED";
}

function ensureIkuseiState(p = player) {
  if (!p) return p;
  if (typeof p.isIkusei !== "boolean") p.isIkusei = false;
  if (typeof p.ikuseiYears !== "number") p.ikuseiYears = 0;
  if (!p.ikuseiType || (p.isIkusei && p.ikuseiType === "NONE")) {
    p.ikuseiType = p.isIkusei ? "DRAFT" : "NONE";
  }
  if (p.uniformNumber === undefined || p.uniformNumber === null || p.uniformNumber === "") {
    p.uniformNumber = assignRealisticUniformNumber(p, {
      teamKey: p.teamKey,
      leagueMode: p.leagueMode || "NPB",
      isIkusei: p.isIkusei
    });
  }
  if (typeof p.previousUniformNumber !== "number" || !Number.isFinite(p.previousUniformNumber) || p.previousUniformNumber < 0 || p.previousUniformNumber >= 100) {
    const parsedPrev = (p.previousUniformNumber !== null && p.previousUniformNumber !== undefined && p.previousUniformNumber !== "")
      ? Number(p.previousUniformNumber)
      : NaN;
    p.previousUniformNumber = (Number.isFinite(parsedPrev) && parsedPrev >= 0 && parsedPrev < 100)
      ? parsedPrev
      : null;
  }
  if (p.ikuseiType === "TRANSFER") {
    p.previousUniformNumber = null;
  }
  if (typeof p.ikuseiDemotionCount !== "number" || !Number.isFinite(p.ikuseiDemotionCount) || p.ikuseiDemotionCount < 0) {
    p.ikuseiDemotionCount = (p.isIkusei && ["REHAB", "DEMOTED", "DEMOTED_VETERAN", "LAST_CHANCE"].includes(p.ikuseiType)) ? 1 : 0;
  }
  if (typeof p.wasShihaika !== "boolean") {
    p.wasShihaika = Boolean(p.isIkusei && ["REHAB", "DEMOTED", "DEMOTED_VETERAN", "LAST_CHANCE"].includes(p.ikuseiType));
  }
  if (typeof p.totalIkuseiYears !== "number" || !Number.isFinite(p.totalIkuseiYears) || p.totalIkuseiYears < 0) {
    p.totalIkuseiYears = p.ikuseiYears || 0;
  }
  if (typeof p.lowFirstTeamStreak !== "number") {
    p.lowFirstTeamStreak = 0;
  }
  return p;
}

function calcProposedIkuseiDemotionSalary(p = player, route = "SLUMP_DEMOTE") {
  const curSal = p.salary || 800;
  if (route === "REHAB_RESIGN" || route === "REHAB") {
    // 自由契約経由だが戦力構想内のリハビリ育成（曽谷龍平・才木浩人・西口直人型）：主力実績組・若手は85〜95%（ほぼ現状維持〜微減）
    const regLv = typeof getEstablishedFirstTeamRegularLevel === "function" ? getEstablishedFirstTeamRegularLevel(p) : 0;
    let keepRate;
    if (curSal >= 10000) keepRate = regLv >= 1 ? 0.78 : 0.72;
    else if (curSal >= 3000) keepRate = regLv >= 1 ? 0.88 : 0.80;
    else keepRate = regLv >= 1 ? 0.95 : 0.90;
    const raw = Math.round((curSal * keepRate) / 50) * 50;
    return Math.max(450, raw);
  }
  if (route === "DEMOTED_VETERAN" || route === "SLUMP_DEMOTE") {
    // 不振・枠整理は前年比45〜65%程度の大幅ダウン（下限は育成相場の400〜600万円帯）
    const keepRate = curSal >= 3000 ? 0.45 : (curSal >= 1200 ? 0.55 : 0.65);
    const raw = Math.round((curSal * keepRate) / 50) * 50;
    return Math.max(400, raw);
  }
  if (route === "RELEASE_RESIGN") {
    const raw = Math.round((curSal * 0.45) / 50) * 50;
    return Math.max(400, Math.min(600, raw));
  }
  return 400;
}

function assignIkuseiContract(p = player, route = "DRAFT", grantBonus = true) {
  ensureIkuseiState(p);
  const wasShihaikaBefore = !p.isIkusei;
  if (wasShihaikaBefore && typeof p.uniformNumber === "number" && p.uniformNumber >= 0 && p.uniformNumber < 100) {
    p.previousUniformNumber = p.uniformNumber;
  }
  if (wasShihaikaBefore && route !== "DRAFT" && route !== "TRANSFER") {
    p.wasShihaika = true;
    p.ikuseiDemotionCount = (p.ikuseiDemotionCount || 0) + 1;
  }
  p.isIkusei = true;
  p.ikuseiYears = 1;
  p.totalIkuseiYears = (p.totalIkuseiYears || 0) + 1;
  p.uniformNumber = assignRealisticUniformNumber(p, {
    teamKey: p.teamKey,
    leagueMode: p.leagueMode || "NPB",
    isIkusei: true
  });
  p.contractYearsLeft = 0;
  p.contractAnnualSalary = 0;
  p.isMultiYearContract = false;

  const teamName = getTeamInfo(p.teamKey).name;
  const bgText = (amateur && amateur.backgroundHistory) || "高卒";
  const isCollegeOrInd = bgText !== "高卒" && !bgText.startsWith("高卒");

  if (route === "DRAFT") {
    const entrySalary = isCollegeOrInd ? 300 : 270;
    p.ikuseiType = "DRAFT";
    p.salary = entrySalary;
    if (grantBonus) {
      p.funds = getFunds() + 300;
      p.totalSalary = (p.totalSalary || 0) + 300;
    }
    p.managerTrust = 30;
    return `育成ドラフトで${teamName}に入団（背番号${p.uniformNumber}・年俸${formatMoney(entrySalary)}円・支度金300万円）。まずは支配下登録（2桁背番号）を目指します！`;
  } else if (route === "REHAB_RESIGN" || route === "REHAB") {
    p.ikuseiType = "REHAB";
    const rehabSalary = calcProposedIkuseiDemotionSalary(p, "REHAB_RESIGN");
    p.salary = rehabSalary;
    p.managerTrust = Math.max(45, (p.managerTrust || 50) - 5);
    return `長期離脱に伴う支配下枠調整のため一度自由契約となり、${teamName}と育成再契約（背番号${p.uniformNumber}・年俸${formatMoney(rehabSalary)}円）。完治後の支配下復帰を目指します。`;
  } else if (route === "DEMOTED_VETERAN") {
    p.ikuseiType = "DEMOTED_VETERAN";
    const demoteSalary = calcProposedIkuseiDemotionSalary(p, "DEMOTED_VETERAN");
    p.salary = demoteSalary;
    p.managerTrust = Math.max(30, (p.managerTrust || 45) - 10);
    return `実績や再起への期待を踏まえ、一度自由契約を経て${teamName}と育成再契約（背番号${p.uniformNumber}・年俸${formatMoney(demoteSalary)}円）。元の背番号と支配下復帰を目指します！`;
  } else if (route === "SLUMP_DEMOTE") {
    p.ikuseiType = "DEMOTED";
    const demoteSalary = calcProposedIkuseiDemotionSalary(p, "SLUMP_DEMOTE");
    p.salary = demoteSalary;
    p.managerTrust = Math.max(30, (p.managerTrust || 45) - 10);
    return `一軍出場機会の減少と編成上の枠調整により、${teamName}と育成選手として再契約（背番号${p.uniformNumber}・年俸${formatMoney(demoteSalary)}円）。2軍での結果次第でいつでも2桁背番号への返り咲きを狙えます！`;
  } else if (route === "TRANSFER") {
    p.ikuseiType = "TRANSFER";
    p.previousUniformNumber = null;
    const transferSalary = calcProposedIkuseiDemotionSalary(p, "RELEASE_RESIGN");
    p.salary = transferSalary;
    p.managerTrust = 35;
    return `新天地となる${teamName}と育成選手契約を締結（背番号${p.uniformNumber}・年俸${formatMoney(transferSalary)}円）。支配下枠を勝ち取る再挑戦が始まります！`;
  } else if (route === "RELEASE_RESIGN") {
    p.ikuseiType = "LAST_CHANCE";
    const lastChanceSalary = calcProposedIkuseiDemotionSalary(p, "RELEASE_RESIGN");
    p.salary = lastChanceSalary;
    p.managerTrust = 30;
    return `${teamName}と育成選手として再契約（背番号${p.uniformNumber}・年俸${formatMoney(lastChanceSalary)}円）。来季7月31日の期限までに支配下復帰できなければ再び戦力外となる背水の陣です。`;
  } else {
    p.ikuseiType = "LAST_CHANCE";
    p.salary = 400;
    p.managerTrust = 35;
    return `${teamName}と育成選手契約を締結（背番号${p.uniformNumber}・年俸400万円）。春のキャンプ・オープン戦から支配下昇格を狙います！`;
  }
}

/**
 * NPB入団・移籍・育成再契約・支配下昇格時の選手状態を共通更新する。
 * @param {object} p
 * @param {object} opts
 */
function applyNpbSigningState(p = player, opts = {}) {
  if (!p) return p;
  ensureIkuseiState(p);
  const {
    teamKey = p.teamKey,
    salary = p.salary,
    isIkusei = false,
    ikuseiType = null,
    isSameTeam = false,
    isPromotion = false,
    incrementIkuseiYears = false,
    managerTrust = null,
    rivalRating = null,
    resetSeasonStats = false,
    contractYears = 1
  } = opts;

  const wasIkusei = Boolean(p.isIkusei);
  const prevUniform = p.uniformNumber;

  const targetLeagueMode = opts.leagueMode || ((isSameTeam && (p.leagueMode === "CPBL" || p.leagueMode === "KBO")) ? p.leagueMode : "NPB");
  p.leagueMode = targetLeagueMode;
  if (teamKey) p.teamKey = teamKey;
  if (!isSameTeam) {
    recordPlayerTeamMove(false, true);
    p.rivalRating = rivalRating !== null ? rivalRating : generateRivalRating(false);
  }
  if (typeof salary === "number" && Number.isFinite(salary)) {
    p.salary = salary;
  }
  p.contractYearsLeft = contractYears > 1 ? contractYears : 0;
  p.contractAnnualSalary = contractYears > 1 ? (p.salary || 0) : 0;
  p.isMultiYearContract = contractYears >= 2;

  if (isIkusei) {
    if (!wasIkusei && typeof prevUniform === "number" && prevUniform >= 0 && prevUniform < 100) {
      p.previousUniformNumber = prevUniform;
    }
    if (!wasIkusei && ikuseiType !== "DRAFT" && ikuseiType !== "TRANSFER") {
      p.wasShihaika = true;
      p.ikuseiDemotionCount = (p.ikuseiDemotionCount || 0) + 1;
    }
    p.isIkusei = true;
    p.ikuseiType = ikuseiType || (isSameTeam ? (p.ikuseiType || "DRAFT") : "TRANSFER");
    if (!isSameTeam) {
      p.ikuseiYears = 1;
      p.totalIkuseiYears = (p.totalIkuseiYears || 0) + 1;
      p.previousUniformNumber = null;
      p.uniformNumber = assignRealisticUniformNumber(p, {
        teamKey: p.teamKey,
        leagueMode: targetLeagueMode,
        isIkusei: true
      });
    } else if (incrementIkuseiYears) {
      p.ikuseiYears = (p.ikuseiYears || 1) + 1;
      p.totalIkuseiYears = Math.max(p.ikuseiYears, (p.totalIkuseiYears || 0) + 1);
    }
    if (p.ikuseiType === "TRANSFER") p.previousUniformNumber = null;
    if (typeof managerTrust === "number") {
      p.managerTrust = managerTrust;
    } else if (!isSameTeam) {
      p.managerTrust = 44;
    }
  } else {
    const preferredNum = (isSameTeam || isPromotion || wasIkusei) ? p.previousUniformNumber : undefined;
    p.isIkusei = false;
    p.wasShihaika = true;
    p.ikuseiYears = 0;
    p.ikuseiType = "NONE";
    if (p.draftRank === "IKUSEI") {
      if (p.initialDraftRank === undefined || p.initialDraftRank === null) p.initialDraftRank = "IKUSEI";
      p.wasDraftedIkusei = true;
      p.draftRank = null;
    }
    p.uniformNumber = assignRealisticUniformNumber(p, {
      teamKey: p.teamKey,
      leagueMode: targetLeagueMode,
      isIkusei: false,
      isPromotion: Boolean(isPromotion || wasIkusei),
      preferredNumber: preferredNum,
      isMajorMove: false
    });
    p.previousUniformNumber = null;
    p.lowFirstTeamStreak = 0;
    if (wasIkusei) {
      p.lastPromotedProYear = (p.proYear || 1) + 1;
    }
    p.managerTrust = typeof managerTrust === "number" ? managerTrust : (isSameTeam ? 50 : 56);
  }

  if (resetSeasonStats) {
    p.current1 = createStatObject(p.isPitcher);
    p.current2 = createStatObject(p.isPitcher);
    p.currentMonthlyStats = [];
  }
  return p;
}

function checkSpecialistTrait(p = player) {
  const s = p.stats || {};
  if (!p.isPitcher) {
    if ((s.speed || 0) >= 80) return "球界屈指の俊足（代走・守備スペシャリスト枠）";
    if ((s.power || 0) >= 82) return "規格外の長打力（代打の切り札枠）";
    if ((s.defense || 0) >= 82 && (s.arm || 0) >= 78) return "鉄壁の守備力（守備固め要員）";
  } else {
    const stuff = s.velocity || 0;
    const breaking = s.breaking || 0;
    if (stuff >= 80) return "155km/h超の剛速球（リリーフ一芸枠）";
    if (breaking >= 82) return "一級品の決め球（ワンポイント・中継ぎ枠）";
  }
  return null;
}

/**
 * 過去に1軍レギュラー・主力として活躍した実績（キャリア通算または直近2年の主力実績）があるかを判定する。
 * 実績のある選手は単年の故障や一時的な不振で安易に育成落ちさせないための保護判定。
 */
function getEstablishedFirstTeamRegularLevel(p = player) {
  if (!p) return 0; // 0: 実績なし, 1: 準主力・元レギュラー経験あり, 2: 長年の主力・不動のレギュラー
  const rankInfo = typeof getPlayerRankInfo === "function" ? getPlayerRankInfo(p) : null;
  if (rankInfo && (rankInfo.tier === "SS" || rankInfo.tier === "S")) {
    return 2;
  }
  const isP = Boolean(p.isPitcher);
  const car1 = p.career1 || {};
  const hist = Array.isArray(p.history) ? p.history : [];
  // wrapUpSeason内では末尾(hist.length - 1)が今季分のため、直近2年（1年前・2年前）を参照
  const prevSeasons = hist.length >= 2 ? hist.slice(Math.max(0, hist.length - 3), hist.length - 1) : [];

  let fullRegularSeasons = 0;
  let semiRegularSeasons = 0;
  prevSeasons.forEach(h => {
    const s1 = h && h.stats1 ? h.stats1 : {};
    if (isP) {
      const ipOuts = s1.ipOuts || 0;
      const g = s1.g || 0;
      if (ipOuts >= 300 || g >= 42) fullRegularSeasons++;
      else if (ipOuts >= 180 || g >= 28) semiRegularSeasons++;
    } else {
      const g = s1.g || 0;
      const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
      if (g >= 100 || pa >= 360) fullRegularSeasons++;
      else if (g >= 70 || pa >= 220) semiRegularSeasons++;
    }
  });

  if (isP) {
    const totalIpOuts = car1.ipOuts || 0;
    const totalG = car1.g || 0;
    const totalW = car1.w || 0;
    const totalSvHld = (car1.sv || 0) + (car1.hld || 0);
    if (totalIpOuts >= 1200 || totalG >= 180 || totalW >= 35 || totalSvHld >= 60 || (p.totalTitles || 0) >= 1 || fullRegularSeasons >= 2) {
      return 2;
    }
    if (totalIpOuts >= 600 || totalG >= 90 || totalW >= 15 || totalSvHld >= 25 || fullRegularSeasons >= 1 || semiRegularSeasons >= 2 || (p.salary || 0) >= 4500 || (rankInfo && rankInfo.tier === "A")) {
      return 1;
    }
  } else {
    const totalG = car1.g || 0;
    const totalH = car1.h || 0;
    const totalHR = car1.hr || 0;
    if (totalG >= 450 || totalH >= 400 || totalHR >= 50 || (p.totalTitles || 0) >= 1 || fullRegularSeasons >= 2) {
      return 2;
    }
    if (totalG >= 240 || totalH >= 200 || fullRegularSeasons >= 1 || semiRegularSeasons >= 2 || (p.salary || 0) >= 4500 || (rankInfo && rankInfo.tier === "A")) {
      return 1;
    }
  }
  return 0;
}

function getOverseasFaDays() {
  if (!player) return 0;
  return typeof player.overseasFaDays === "number" ? player.overseasFaDays : (player.faTotalDays || 0);
}

function addFirstTeamRegDay(daysToAdd = 1) {
  if (!player) return;
  if (player.leagueMode !== "NPB") return;
  player._seasonFirstTeamGames = (player._seasonFirstTeamGames || 0) + 1;
  // NPB公式戦143試合＋移動日・休養日（4試合帯同につき移動日1日分を加算 → 116試合帯同で上限145日到達）
  const bonusRestDay = (player._seasonFirstTeamGames % 4 === 0) ? 1 : 0;
  const totalAdd = daysToAdd + bonusRestDay;
  for (let i = 0; i < totalAdd; i++) {
    if (player.seasonRegDays < 145) {
      player.seasonRegDays++;
      player.faTotalDays++;
      player.overseasFaDays = getOverseasFaDays() + 1;
    }
  }
}

/**
 * トレード・現役ドラフト・移籍の直後や再度のトレード・現ドラ発生確率を大きく抑えるための倍率を返す。
 */
function getTradeOrActiveDraftRateMultiplier(isActiveDraft = false) {
  if (!player) return 1.0;
  const currentSeasonYear = player.calendarYear || 2027;
  const lastMovedYear = typeof player.lastTeamMovedYear === "number" ? player.lastTeamMovedYear : -9999;
  const yearsSinceMove = currentSeasonYear - lastMovedYear;
  // 移籍したシーズン・その翌シーズン（新天地1〜2年目）はトレード・現役ドラフトに出さない
  if (yearsSinceMove <= 1) return 0;

  let mult = 1.0;
  const proYr = player.proYear || 1;
  if (!isActiveDraft) {
    // プロ3年目までの若手期はトレード発生を大幅に抑える
    if (proYr <= 2) mult *= 0.12;
    else if (proYr === 3) mult *= 0.25;
  } else if (proYr <= 3) {
    // 現役ドラフトもプロ3年目終了時点では控えめにする
    mult *= 0.40;
  }
  if (yearsSinceMove === 2) mult *= 0.30;
  else if (yearsSinceMove === 3) mult *= 0.60;

  const count = player.tradeOrActiveDraftCount || 0;
  if (count >= 2) {
    mult *= isActiveDraft ? 0.04 : 0.08;
  } else if (count === 1) {
    mult *= isActiveDraft ? 0.18 : 0.30;
  }
  return mult;
}

const MANAGER_STYLE_KEYS = ["BALANCED", "OFFENSE", "DEFENSE", "YOUTH", "VETERAN"];

function rollManagerStyle(excludeStyle = null, teamKey = null) {
  const effectiveKey = teamKey || (typeof player !== "undefined" && player ? player.teamKey : null);
  const profile = (typeof getTeamIdentityProfile === "function" && effectiveKey && typeof teamsData !== "undefined" && teamsData[effectiveKey])
    ? getTeamIdentityProfile(effectiveKey)
    : null;
  if (profile && Array.isArray(profile.stylePool) && profile.stylePool.length > 0 && Math.random() < 0.75) {
    const preferred = excludeStyle ? profile.stylePool.filter(k => k !== excludeStyle) : profile.stylePool;
    if (preferred.length > 0) {
      return preferred[Math.floor(Math.random() * preferred.length)];
    }
  }
  const pool = excludeStyle
    ? MANAGER_STYLE_KEYS.filter(k => k !== excludeStyle)
    : MANAGER_STYLE_KEYS;
  return pool[Math.floor(Math.random() * pool.length)] || "BALANCED";
}

function getManagerStyleLabel(styleKey) {
  const key = styleKey || (player && player.managerStyle) || "BALANCED";
  if (typeof managerStyleData !== "undefined" && managerStyleData[key]) {
    return managerStyleData[key].label;
  }
  const fallback = {
    BALANCED: "⚖️ バランス型",
    OFFENSE: "🔥 攻撃重視型",
    DEFENSE: "🛡️ 守備機動型",
    YOUTH: "🌱 若手育成型",
    VETERAN: "👑 実績重視型"
  };
  return fallback[key] || "⚖️ バランス型";
}

function getManagerStyleAgeEvalBonus(p = player) {
  if (!p) return 0;
  const style = p.managerStyle || "BALANCED";
  const age = p.age || 22;
  if (style === "YOUTH") {
    if (age <= 25) return 2.5;
    if (age >= 32) return -2.0;
  } else if (style === "VETERAN") {
    const hasProvenTrack = (p.totalTitles || 0) > 0
      || (p.mlbTitlesCount || 0) > 0
      || (typeof getEstablishedFirstTeamRegularLevel === "function" && getEstablishedFirstTeamRegularLevel(p) >= 1);
    if (age >= 28 && hasProvenTrack) return 2.5;
    if (age <= 23) return -1.5;
  }
  return 0;
}

function recordPlayerTeamMove(isTradeOrActiveDraft = false, isOffseason = false) {
  if (!player) return;
  const seasonYear = (player.calendarYear || 2027) + (isOffseason ? 1 : 0);
  player.lastTeamMovedYear = seasonYear;
  player.mlbSameTeamYears = 0;
  if (!player.isIkusei) {
    player.previousUniformNumber = null;
  }
  if (player.lastRecordedLeagueMode && player.lastRecordedLeagueMode !== player.leagueMode) {
    player.leagueFirstYear = true;
  }
  player.lastRecordedLeagueMode = player.leagueMode;
  player.managerStyle = rollManagerStyle(null, player.teamKey);
  player.managerTenure = 1;
  if (isTradeOrActiveDraft) {
    player.tradeOrActiveDraftCount = (player.tradeOrActiveDraftCount || 0) + 1;
  }
  if (player.seasonSlump) {
    player.slumpEnvBoostPending = true;
  }
}

/**
 * MLB各球団の「球団フェーズ（買い手／中立／売り手）」と「資金力（金満／中堅／スモール）」を返す。
 */
function getMlbTeamProfile(teamKey, p = player) {
  const tm = (typeof mlbTeamsData !== "undefined" && mlbTeamsData[teamKey]) ? mlbTeamsData[teamKey] : {};
  const marketTier = tm.marketTier || ((tm.teamStrength || 4) >= 5 ? "BIG" : ((tm.teamStrength || 4) <= 3 ? "SMALL" : "MID"));
  let phase = (p && p.mlbTeamPhases && p.mlbTeamPhases[teamKey]) ? p.mlbTeamPhases[teamKey] : (tm.basePhase || ((tm.teamStrength || 4) >= 5 ? "BUYER" : ((tm.teamStrength || 4) <= 3 ? "SELLER" : "BALANCED")));
  if (p && p.leagueMode === "MLB" && p.teamKey === teamKey && typeof p.lastTeamRank === "number" && !(p.mlbTeamPhases && p.mlbTeamPhases[teamKey])) {
    if (p.lastTeamRank <= 2) phase = "BUYER";
    else if (p.lastTeamRank >= 5 || (p.lastTeamRank >= 4 && marketTier === "SMALL")) phase = "SELLER";
  }
  const phaseMeta = {
    BUYER:    { label: "買い手(優勝狙い)", short: "買い手", icon: "🔥", color: "#dc2626", bg: "#fef2f2" },
    BALANCED: { label: "中立(PO争い)",   short: "PO争い", icon: "⚖️", color: "#2563eb", bg: "#eff6ff" },
    SELLER:   { label: "売り手(再建期)",   short: "再建期", icon: "🛠️", color: "#0d9488", bg: "#f0fdfa" }
  }[phase] || { label: "中立(PO争い)", short: "PO争い", icon: "⚖️", color: "#2563eb", bg: "#eff6ff" };
  const marketMeta = {
    BIG:   { label: "金満",     icon: "💰", color: "#b45309", bg: "#fffbeb" },
    MID:   { label: "中堅",     icon: "🏢", color: "#475569", bg: "#f1f5f9" },
    SMALL: { label: "スモール", icon: "📉", color: "#4f46e5", bg: "#eef2ff" }
  }[marketTier] || { label: "中堅", icon: "🏢", color: "#475569", bg: "#f1f5f9" };
  return {
    teamKey,
    phase,
    marketTier,
    phaseLabel: phaseMeta.label,
    phaseShort: phaseMeta.short,
    phaseIcon: phaseMeta.icon,
    phaseColor: phaseMeta.color,
    phaseBg: phaseMeta.bg,
    marketLabel: marketMeta.label,
    marketIcon: marketMeta.icon,
    marketColor: marketMeta.color,
    marketBg: marketMeta.bg
  };
}

/**
 * MLBシーズン順位結果をもとに翌年の各球団フェーズ（買い手/中立/売り手）を動的に更新する。
 */
function updateMlbTeamPhasesAfterSeason(standingsObj, p = player) {
  if (!p || typeof mlbTeamsData === "undefined") return;
  if (!p.mlbTeamPhases || typeof p.mlbTeamPhases !== "object") p.mlbTeamPhases = {};
  const divRows = [];
  if (standingsObj && standingsObj.divisions) {
    if (Array.isArray(standingsObj.divisions)) {
      standingsObj.divisions.forEach(d => {
        if (Array.isArray(d && d.rows)) divRows.push(...d.rows);
        else if (Array.isArray(d)) divRows.push(...d);
      });
    } else if (typeof standingsObj.divisions === "object") {
      Object.values(standingsObj.divisions).forEach(arr => {
        if (Array.isArray(arr)) divRows.push(...arr);
      });
    }
  }
  const rankMap = {};
  divRows.forEach(r => {
    if (r && r.teamKey) rankMap[r.teamKey] = { rank: r.rank || 3, pct: parseFloat(r.pct) || 0.500 };
  });
  Object.keys(mlbTeamsData).forEach(k => {
    const tm = mlbTeamsData[k];
    const mTier = tm.marketTier || "MID";
    const curPhase = p.mlbTeamPhases[k] || tm.basePhase || "BALANCED";
    const st = rankMap[k];
    if (st) {
      if (st.rank <= 2 || st.pct >= 0.545) {
        p.mlbTeamPhases[k] = (mTier === "SMALL" && st.rank === 2 && Math.random() < 0.25) ? "BALANCED" : "BUYER";
      } else if (st.rank >= 5 || st.pct < 0.440) {
        p.mlbTeamPhases[k] = (mTier === "BIG" && Math.random() < 0.40) ? "BALANCED" : "SELLER";
      } else if (st.rank === 4 && mTier === "SMALL" && Math.random() < 0.55) {
        p.mlbTeamPhases[k] = "SELLER";
      } else {
        p.mlbTeamPhases[k] = (mTier === "BIG" && Math.random() < 0.35) ? "BUYER" : "BALANCED";
      }
    } else {
      if (curPhase === "SELLER" && Math.random() < (mTier === "BIG" ? 0.45 : 0.22)) {
        p.mlbTeamPhases[k] = "BALANCED";
      } else if (curPhase === "BUYER" && Math.random() < (mTier === "SMALL" ? 0.28 : 0.12)) {
        p.mlbTeamPhases[k] = "BALANCED";
      }
    }
  });
}

function diffStatObjects(curStats, baseStats) {
  const out = {};
  const src = curStats || {};
  const base = baseStats || {};
  for (const k in src) {
    if (typeof src[k] !== "number") continue;
    const diff = src[k] - (typeof base[k] === "number" ? base[k] : 0);
    if (k === "uzr") {
      out[k] = Number(diff.toFixed(1));
    } else {
      out[k] = Math.max(0, diff);
    }
  }
  return out;
}

function diffMinorByLevelMap(curMap, baseMap, isP = false) {
  const levels = ["DSL", "R", "1A", "2A", "3A"];
  const out = {};
  levels.forEach(lvl => {
    const curL = (curMap && curMap[lvl]) ? curMap[lvl] : createStatObject(isP);
    const baseL = (baseMap && baseMap[lvl]) ? baseMap[lvl] : null;
    out[lvl] = diffStatObjects(curL, baseL);
  });
  return out;
}

function buildMinorLevelLabelFromMap(levelMap) {
  if (!levelMap || typeof levelMap !== "object") return "";
  const levels = ["DSL", "R", "1A", "2A", "3A"];
  const active = levels.filter(lvl => {
    const st = levelMap[lvl];
    return st && ((st.g || 0) > 0 || (st.ab || 0) > 0 || (st.ipOuts || 0) > 0);
  });
  return active.join("→");
}

function hasStintActivity(stint1, stint2) {
  const s1 = stint1 || {};
  const s2 = stint2 || {};
  return (s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0 || (s1.teamG || 0) > 0
    || (s2.g || 0) > 0 || (s2.ab || 0) > 0 || (s2.ipOuts || 0) > 0 || (s2.teamG || 0) > 0;
}

// リーグ別WAR基準（NPB DELTA / MLB fWAR・bWAR 分布に整合）
const WAR_LEAGUE_CONFIG = {
  NPB:  { baseGames: 143, rpw: 9.0,  lgOps: 0.675, lgWoba: 0.302, wobaScale: 1.22, hrWeight: 1.98, lgEra: 3.10, repBatRunsPer600PA: 17.5, repSpEra: 4.22, repRpEra: 3.90 },
  MLB:  { baseGames: 162, rpw: 9.8,  lgOps: 0.720, lgWoba: 0.315, wobaScale: 1.20, hrWeight: 2.02, lgEra: 4.05, repBatRunsPer600PA: 20.0, repSpEra: 5.15, repRpEra: 4.75 },
  KBO:  { baseGames: 144, rpw: 10.6, lgOps: 0.765, lgWoba: 0.335, wobaScale: 1.18, hrWeight: 2.05, lgEra: 4.55, repBatRunsPer600PA: 19.5, repSpEra: 5.60, repRpEra: 5.15 },
  CPBL: { baseGames: 120, rpw: 9.4,  lgOps: 0.705, lgWoba: 0.310, wobaScale: 1.20, hrWeight: 2.00, lgEra: 3.65, repBatRunsPer600PA: 16.5, repSpEra: 4.70, repRpEra: 4.30 }
};

// 既存参照（sim_awards / ui 等）互換用：WAR_LEAGUE_CONFIG から導出
const WAR_FORMULA_VERSION = 3;
const WAR_LEAGUE_CONSTANTS = {
  NPB:  { lgG: WAR_LEAGUE_CONFIG.NPB.baseGames,  lgOPS: WAR_LEAGUE_CONFIG.NPB.lgOps,  lgERA: WAR_LEAGUE_CONFIG.NPB.lgEra,  fipC: 2.85, rpw: WAR_LEAGUE_CONFIG.NPB.rpw },
  MLB:  { lgG: WAR_LEAGUE_CONFIG.MLB.baseGames,  lgOPS: WAR_LEAGUE_CONFIG.MLB.lgOps,  lgERA: WAR_LEAGUE_CONFIG.MLB.lgEra,  fipC: 3.15, rpw: WAR_LEAGUE_CONFIG.MLB.rpw },
  KBO:  { lgG: WAR_LEAGUE_CONFIG.KBO.baseGames,  lgOPS: WAR_LEAGUE_CONFIG.KBO.lgOps,  lgERA: WAR_LEAGUE_CONFIG.KBO.lgEra,  fipC: 3.45, rpw: WAR_LEAGUE_CONFIG.KBO.rpw },
  CPBL: { lgG: WAR_LEAGUE_CONFIG.CPBL.baseGames, lgOPS: WAR_LEAGUE_CONFIG.CPBL.lgOps, lgERA: WAR_LEAGUE_CONFIG.CPBL.lgEra, fipC: 3.25, rpw: WAR_LEAGUE_CONFIG.CPBL.rpw }
};

/** 当季のボール反発係数（_ballEnvFactor）を基準OPS/ERAへ緩やかに連動させる（当季スタッツのみ） */
function getWarEnvScale(stats, p) {
  if (!p || !stats || (stats !== p.current1 && !(p.batCurrent1 && stats === p.batCurrent1))) return 1.0;
  const f = Number(p._ballEnvFactor);
  if (!Number.isFinite(f) || f <= 0) return 1.0;
  return 1 + (f - 1) * 0.4;
}

const WAR_POS_ADJ = {
  "捕手": 8.5, "C": 8.5,
  "遊撃手": 4.5, "SS": 4.5,
  "二塁手": 1.5, "2B": 1.5, "三塁手": 1.5, "3B": 1.5, "中堅手": 1.5, "CF": 1.5,
  "外野手": -2.5,
  "左翼手": -5.0, "LF": -5.0, "右翼手": -5.0, "RF": -5.0,
  "一塁手": -8.5, "1B": -8.5,
  "指名打者": -12.5, "DH": -12.5
};

/** UZR得点価値をソフトキャップ付きでスケーリングする */
function getAdjustedUzrRuns(rawUzr) {
  const num = Number(rawUzr);
  if (!Number.isFinite(num)) return 0;
  const scaled = num * 0.52;
  if (scaled > 9) return 9 + (scaled - 9) * 0.35;
  if (scaled < -9) return -9 + (scaled + 9) * 0.35;
  return scaled;
}

function calculateBatterWARBreakdown(stats, p = player, leagueMode = "NPB") {
  const cfg = WAR_LEAGUE_CONFIG[leagueMode];
  if (!stats || !cfg) return null;
  const posKeyUpper = String((p && p.posKey) || "").toUpperCase();
  const posNameStr = String((p && p.posName) || "");
  const isPitcherStat = (stats.ab === undefined && stats.ipOuts !== undefined)
    || ((stats.ab || 0) <= 0 && (
      (stats.ipOuts || 0) > 0
      || (p && p.isPitcher && stats.ab === undefined)
      || ["P", "SP", "RP", "CP"].includes(posKeyUpper)
      || posNameStr.includes("投手")
    ));
  if (isPitcherStat) return null;
  const pa = (stats.ab || 0) + (stats.bb || 0) + (stats.hbp || 0) + (stats.sf || 0);
  const g = stats.g || 0;
  if (pa <= 0 && g <= 0) return null;
  if (pa <= 0) {
    // 打席なし（守備固め・代走のみ）は守備・走塁のみ評価
  }

  const baseGames = cfg.baseGames;
  const envScale = getWarEnvScale(stats, p);
  const lgOps = cfg.lgOps * envScale;
  const r = calcRates(stats);
  const obp = parseFloat(r.obp) || 0;
  const slg = parseFloat(r.slg) || 0;
  const s = (p && (p.statsSnapshot || p.stats)) || {};
  const rawPosKey = stats.posKey || (p && p.posKey) || "";
  const rawPosName = stats.posName || (p && (p.posName || p.pos)) || "";
  const normPos = typeof normalizeDefensePosKey === "function"
    ? normalizeDefensePosKey(rawPosKey, rawPosName)
    : (String(rawPosKey).toUpperCase() === "DH" || String(rawPosName).includes("指名")
      ? "DH"
      : (String(rawPosKey).toUpperCase() === "C" || String(rawPosName).includes("捕手") ? "C" : "OF"));
  const pos = rawPosName || rawPosKey || "左翼手";
  const isCatcherPos = normPos === "C";
  const isDH = normPos === "DH";

  // 1) 打撃得点価値（wOBA / wRAA ベース、内訳不足時は 1.8*OBP+SLG フォールバック）
  let battingRuns = 0;
  if (pa > 0) {
    const bb = stats.bb || 0;
    const hbp = stats.hbp || 0;
    const h = stats.h || 0;
    const d2 = stats.double || 0;
    const d3 = stats.triple || 0;
    const hr = stats.hr || 0;
    const singles = Math.max(0, h - d2 - d3 - hr);
    const hasHitSplits = h === 0 || stats.double !== undefined || stats.hr !== undefined;
    if (hasHitSplits) {
      const playerWoba = (0.69 * bb + 0.72 * hbp + 0.88 * singles + 1.24 * d2 + 1.56 * d3 + (cfg.hrWeight || 1.98) * hr) / pa;
      const lgWoba = (cfg.lgWoba || 0.302) * envScale;
      battingRuns = ((playerWoba - lgWoba) / (cfg.wobaScale || 1.22)) * pa;
    } else {
      const lgBatIndex = (lgOps * 0.455 * 1.8) + (lgOps * 0.545);
      const playerBatIndex = (obp * 1.8) + slg;
      battingRuns = (playerBatIndex - lgBatIndex) * (pa / 4.2);
    }
    const tInfo = p && p.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(p.teamKey) : null;
    if (tInfo && typeof tInfo.pfHR === "number" && tInfo.pfHR > 0) {
      // 打者有利球場は微減点、投手有利球場は微加点（最大±4点）
      const parkAdj = Math.max(-4, Math.min(4, -(tInfo.pfHR - 1) * 10 * (pa / 600)));
      battingRuns += parkAdj;
    }
  }

  // 2) 走塁得点価値
  const sb = stats.sb || 0;
  const cs = typeof stats.batterCs === "number" ? stats.batterCs : (isCatcherPos ? 0 : (stats.cs || 0));
  const sbRuns = (sb * 0.20) - (cs * 0.40);
  let gdpRuns = 0;
  if (pa >= 100) {
    gdpRuns = Math.max(-2.0, Math.min(2.0, ((pa / 600) * 8.5 - (stats.gdp || 0)) * 0.25));
  }
  const ubrRuns = Math.max(-5.0, Math.min(5.0, (((s.speed || 50) - 55) * 0.11) * (g / baseGames)));
  const baseRunningRuns = sbRuns + gdpRuns + ubrRuns;

  // 3) 守備＋位置補正（DHはuzr=0＋DH位置補正）
  const fielding = s.defense || s.fielding || 50;
  const arm = s.arm || fielding;
  let fieldingAndPosRuns;
  if (typeof calcDefensiveWAR === "function" && (isDH || typeof stats.uzr === "number")) {
    fieldingAndPosRuns = calcDefensiveWAR(stats, p, leagueMode, cfg.rpw) * cfg.rpw;
  } else {
    const statFld = (((fielding + arm) / 2) - 50) * 0.18 * (g / baseGames);
    const uzrRuns = typeof stats.uzr === "number" ? getAdjustedUzrRuns(stats.uzr) : statFld;
    const posRuns = typeof calcDefenseSeasonPosAdjustment === "function"
      ? calcDefenseSeasonPosAdjustment(stats, p, leagueMode)
      : (WAR_POS_ADJ[normPos] ?? WAR_POS_ADJ[pos] ?? 0) * (g / baseGames);
    fieldingAndPosRuns = (isDH ? 0 : uzrRuns) + posRuns;
  }

  // 4) 代替水準（代走・守備固めの最低保証つき）
  const replacementRuns = cfg.repBatRunsPer600PA * Math.max(pa / 600, (g / baseGames) * 0.15);

  const clampWar = (v) => Math.max(-4.0, Math.min(14.0, v));
  const round1 = (v) => (Math.round(clampWar(v) * 10) / 10) || 0;
  const total = (battingRuns + baseRunningRuns + fieldingAndPosRuns + replacementRuns) / cfg.rpw;
  return {
    total: round1(total),
    bat: round1(battingRuns / cfg.rpw),
    bsr: round1(baseRunningRuns / cfg.rpw),
    fld: round1(fieldingAndPosRuns / cfg.rpw)
  };
}

function calculateBatterWAR(stats, p = player, leagueMode = "NPB") {
  const bd = calculateBatterWARBreakdown(stats, p, leagueMode);
  return bd ? bd.total : null;
}

function calculatePitcherWAR(stats, p = player, leagueMode = "NPB") {
  const cfg = WAR_LEAGUE_CONFIG[leagueMode];
  if (!stats || !cfg) return null;
  const ip = (stats.ipOuts || 0) / 3;
  if (ip <= 0) return null;

  const envScale = getWarEnvScale(stats, p);
  const lgEra = cfg.lgEra * envScale;
  const er = stats.er || 0;
  const era = (er * 9) / ip;
  const hr = stats.hr || 0;
  const bbHbp = (stats.bb || 0) + (stats.hbp || 0);
  const so = stats.so || 0;
  const hasFipInputs = stats.hr !== undefined && stats.bb !== undefined && stats.so !== undefined;
  const rawFip = hasFipInputs
    ? Math.max(0.5, Math.min(9.0, ((13 * hr + 3 * bbHbp - 2 * so) / ip) + (lgEra - 0.15)))
    : era;
  let effRunsPer9 = era * 0.65 + rawFip * 0.35;

  // 球場補正（打者有利球場は軽く良化・投手有利球場は軽く悪化）
  const tInfo = p && p.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(p.teamKey) : null;
  if (tInfo && typeof tInfo.pfHR === "number" && tInfo.pfHR > 0) {
    effRunsPer9 *= 1 - Math.max(-0.04, Math.min(0.04, (tInfo.pfHR - 1) * 0.10));
  }

  const g = stats.g || 0;
  const gs = stats.gs || 0;
  const isStarter = g > 0 && gs >= g * 0.5;
  const round1 = (v) => (Math.round(Math.max(-4.0, Math.min(14.0, v)) * 10) / 10) || 0;

  if (isStarter) {
    const runsAboveRep = (cfg.repSpEra - effRunsPer9) * 1.08 * (ip / 9);
    return round1(runsAboveRep / cfg.rpw);
  }

  const sv = stats.sv || 0;
  const hld = stats.hld || 0;
  const isCloser = sv >= 20 || ((p && p.pitcherRole === "CP") && sv >= 10);
  let levMult;
  if (isCloser) levMult = sv >= 35 ? 1.35 : 1.28;
  else if (hld >= 20 || (hld + sv) >= 22) levMult = 1.20;
  else if (hld >= 8) levMult = 1.08;
  else levMult = 0.90;

  const runsAboveRep = (cfg.repRpEra - effRunsPer9) * 1.08 * (ip / 9);
  let appliedLev = levMult;
  if (runsAboveRep < 0) {
    appliedLev = levMult >= 1.20 ? Math.min(levMult, 1.15) : (levMult <= 0.90 ? 0.85 : levMult);
  }
  return round1((runsAboveRep * appliedLev) / cfg.rpw);
}

function calculateHistoryRecordWAR(h, p = player) {
  if (!h) return null;
  const lg = h.leagueMode || "NPB";
  if (!WAR_LEAGUE_CONSTANTS[lg]) return null;
  const s1 = h.stats1 || {};
  const ctxP = {
    ...(p || {}),
    posKey: h.posKey || "",
    posName: h.posName || (p && p.posName),
    stats: h.statsSnapshot || (p && p.stats),
    teamKey: h.teamKey || (p && p.teamKey)
  };
  const batS1 = h.batStats1;
  const hasTwoWayBat = Boolean(batS1 && ((batS1.g || 0) > 0 || (batS1.ab || 0) > 0));
  if (hasTwoWayBat) {
    const fieldG = (batS1.gC || 0) + (batS1.g1B || 0) + (batS1.g2B || 0) + (batS1.g3B || 0) + (batS1.gSS || 0) + (batS1.gOF || 0);
    const rawBatPos = h.batPosKey || (p && p.batPosKey) || "DH";
    const resolvedBatPosKey = fieldG > 0
      ? (["C", "1B", "2B", "3B", "SS", "OF"].includes(rawBatPos) ? rawBatPos : "OF")
      : ((batS1.dhG || 0) > 0 ? "DH" : (["C", "1B", "2B", "3B", "SS", "OF", "DH"].includes(rawBatPos) ? rawBatPos : "DH"));
    const resolvedBatPosName = resolvedBatPosKey === "DH" ? "指名打者" : "";
    const batStatsObj = h.batStatsSnapshot || (p && p.batStats) || {};
    const batCtxP = {
      ...(p || {}),
      isPitcher: false,
      posKey: resolvedBatPosKey,
      posName: resolvedBatPosName,
      stats: batStatsObj,
      statsSnapshot: batStatsObj,
      teamKey: h.teamKey || (p && p.teamKey)
    };
    const pitWar = calculatePitcherWAR(s1, ctxP, lg);
    const batWar = calculateBatterWAR(batS1, batCtxP, lg);
    if (batWar === null && pitWar === null) return null;
    const total = Math.round(((batWar || 0) + (pitWar || 0)) * 10) / 10;
    return { war: total, batWar, pitWar };
  }
  const isPitcherRec = (s1.ab === undefined && (s1.ipOuts !== undefined || Boolean(p && p.isPitcher)))
    || ((["P", "SP", "RP", "CP"].includes(String(ctxP.posKey || "").toUpperCase()) || String(ctxP.posName || "").includes("投手")) && (s1.ab || 0) <= 0);
  const batWar = isPitcherRec ? null : calculateBatterWAR(s1, ctxP, lg);
  const pitWar = calculatePitcherWAR(s1, ctxP, lg);
  if (batWar === null && pitWar === null) return null;
  const total = Math.round(((batWar || 0) + (pitWar || 0)) * 10) / 10;
  return { war: total, batWar, pitWar };
}

function getCareerWARSummary(p = player) {
  const byLeague = { NPB: 0, MLB: 0, KBO: 0, CPBL: 0 };
  const playedLeagues = new Set();
  if (!p) return { total: 0, byLeague, activeLeagues: [] };

  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(h => {
    if (!h) return;
    const rawTeamName = String(h.teamName || "");
    if (
      rawTeamName === "尚武フェニックス(兵役)" ||
      rawTeamName === "尚武(KBO兵役)" ||
      rawTeamName === "兵役服務（現役兵）" ||
      rawTeamName === "一般現役兵(実戦離脱)" ||
      rawTeamName.includes("兵役") ||
      rawTeamName.includes("尚武")
    ) return;
    const lg = h.leagueMode || "NPB";
    if (!WAR_LEAGUE_CONSTANTS[lg]) return;
    let w = typeof h.war === "number" && !isNaN(h.war) ? h.war : null;
    if (w === null && ((typeof h.batWar === "number" && !isNaN(h.batWar)) || (typeof h.pitWar === "number" && !isNaN(h.pitWar)))) {
      w = Math.round(((typeof h.batWar === "number" && !isNaN(h.batWar) ? h.batWar : 0) + (typeof h.pitWar === "number" && !isNaN(h.pitWar) ? h.pitWar : 0)) * 10) / 10;
      h.war = w;
    }
    if (w === null) {
      const calc = calculateHistoryRecordWAR(h, p);
      if (calc && typeof calc.war === "number") {
        w = calc.war;
        h.war = calc.war;
        if (calc.batWar !== null) h.batWar = calc.batWar;
        if (calc.pitWar !== null) h.pitWar = calc.pitWar;
      }
    }
    if (w !== null) {
      byLeague[lg] = Math.round((byLeague[lg] + w) * 10) / 10;
      playedLeagues.add(lg);
    }
  });

  const hasCurBatSum = Boolean(p.batCurrent1 && ((p.batCurrent1.g || 0) > 0 || (p.batCurrent1.ab || 0) > 0));
  if (!p._inOffseasonWrap && !p.isRetired && (p.current1 || hasCurBatSum) && WAR_LEAGUE_CONSTANTS[p.leagueMode || "NPB"]) {
    const curLg = p.leagueMode || "NPB";
    const curRec = { leagueMode: curLg, stats1: p.current1, posName: p.posName, posKey: p.posKey };
    if (hasCurBatSum) {
      curRec.batStats1 = p.batCurrent1;
      curRec.batPosKey = p.batPosKey || "DH";
    }
    const curCalc = calculateHistoryRecordWAR(curRec, p);
    if (curCalc && typeof curCalc.war === "number") {
      byLeague[curLg] = Math.round((byLeague[curLg] + curCalc.war) * 10) / 10;
      playedLeagues.add(curLg);
    }
  }

  const total = Math.round((byLeague.NPB + byLeague.MLB + byLeague.KBO + byLeague.CPBL) * 10) / 10;
  const activeLeagues = ["NPB", "MLB", "KBO", "CPBL"].filter(lg => playedLeagues.has(lg));
  return { total, byLeague, activeLeagues };
}

function formatCareerWARText(summary) {
  if (!summary) return "通算WAR: 0.0";
  const totStr = summary.total.toFixed(1);
  if (summary.activeLeagues.length >= 2) {
    const parts = summary.activeLeagues.map(lg => `${lg} ${summary.byLeague[lg].toFixed(1)}`);
    return `通算WAR: ${totStr}（${parts.join(" / ")}）`;
  }
  return `通算WAR: ${totStr}`;
}

/**
 * 指定年（および対象リーグ）の全1軍スティントWARを合算して返す
 */
function getSeasonTotalWAR(p = player, calendarYear = null, targetLeague = null, currentStats1 = null) {
  if (!p) return 0;
  const yr = calendarYear ?? p.calendarYear ?? 2026;
  const hist = Array.isArray(p.history) ? p.history : [];
  let sum = 0;
  let foundHist = false;

  hist.forEach(h => {
    if (!h || h.year !== yr) return;
    if (targetLeague && (h.leagueMode || "NPB") !== targetLeague) return;
    let w = typeof h.war === "number" && !isNaN(h.war) ? h.war : null;
    if (w === null && ((typeof h.batWar === "number" && !isNaN(h.batWar)) || (typeof h.pitWar === "number" && !isNaN(h.pitWar)))) {
      w = Math.round(((typeof h.batWar === "number" && !isNaN(h.batWar) ? h.batWar : 0) + (typeof h.pitWar === "number" && !isNaN(h.pitWar) ? h.pitWar : 0)) * 10) / 10;
      h.war = w;
    }
    if (w === null) {
      const calc = calculateHistoryRecordWAR(h, p);
      if (calc && typeof calc.war === "number") {
        w = calc.war;
        h.war = calc.war;
        if (calc.batWar !== null) h.batWar = calc.batWar;
        if (calc.pitWar !== null) h.pitWar = calc.pitWar;
      }
    }
    if (w !== null) {
      sum += w;
      foundHist = true;
    }
  });

  const hasCurBat = Boolean(p.batCurrent1 && ((p.batCurrent1.g || 0) > 0 || (p.batCurrent1.ab || 0) > 0));
  if (!foundHist && (currentStats1 || p.current1 || hasCurBat) && yr === p.calendarYear) {
    const curLg = targetLeague || p.leagueMode || "NPB";
    if (!targetLeague || curLg === (p.leagueMode || "NPB")) {
      const curRec = { leagueMode: curLg, posName: p.posName, posKey: p.posKey, stats1: currentStats1 || p.current1 };
      if (hasCurBat) {
        curRec.batStats1 = p.batCurrent1;
        curRec.batPosKey = p.batPosKey || "DH";
      }
      const curCalc = calculateHistoryRecordWAR(curRec, p);
      if (curCalc && typeof curCalc.war === "number") {
        sum += curCalc.war;
      }
    }
  }
  return Math.round(sum * 10) / 10;
}

/**
 * 直近3年加重WAR（調停・契約更改用）
 */
function getWeightedRecentWAR(p = player, leagueMode = null, currentStats1 = null, currentTitles = []) {
  if (!p) return 0;
  const lg = leagueMode || p.leagueMode || "NPB";
  const curYr = p.calendarYear || 2026;
  const hist = Array.isArray(p.history) ? p.history : [];

  const seasonWars = [];
  const w0 = getSeasonTotalWAR(p, curYr, lg, currentStats1);
  const hasCurStats = Boolean((currentStats1 || p.current1) && (((currentStats1 || p.current1).g || 0) > 0 || ((currentStats1 || p.current1).ipOuts || 0) > 0));
  const hasCurHist = hist.some(h => h && h.year === curYr && (h.leagueMode || "NPB") === lg);
  if (hasCurStats || hasCurHist) {
    seasonWars.push({ war: w0, titles: Array.isArray(currentTitles) ? currentTitles : [] });
  }

  const pastYears = [...new Set(hist.filter(h => h && h.year < curYr && (h.leagueMode || "NPB") === lg).map(h => h.year))].sort((a, b) => b - a);
  pastYears.slice(0, 2).forEach(y => {
    const wY = getSeasonTotalWAR(p, y, lg);
    const tY = hist.filter(h => h && h.year === y && (h.leagueMode || "NPB") === lg).flatMap(h => Array.isArray(h.titles) ? h.titles : []);
    seasonWars.push({ war: wY, titles: tY });
  });

  if (seasonWars.length === 0) return 0;

  const bonusWars = seasonWars.map(item => {
    const realTitles = item.titles.filter(t => t && !isMonthlyMvpTitleName(t.name));
    const hasMajor = realTitles.some(t => isSeasonMajorAwardTitleName(t.name));
    const tBonus = hasMajor ? 0.8 : (realTitles.length > 0 ? 0.4 : 0);
    return item.war + tBonus;
  });

  let weighted = bonusWars[0];
  if (bonusWars.length >= 3) {
    weighted = bonusWars[0] * 0.60 + bonusWars[1] * 0.30 + bonusWars[2] * 0.10;
  } else if (bonusWars.length === 2) {
    weighted = bonusWars[0] * 0.68 + bonusWars[1] * 0.32;
  }
  return Math.round(weighted * 10) / 10;
}

const TOP_PRO_LEAGUES = ["NPB", "MLB", "KBO", "CPBL"];

function evaluateSingleSeasonTopLeagueRank(p, s1, titles = [], leagueMode = "NPB", warOverride = null) {
  if (!s1 || !TOP_PRO_LEAGUES.includes(leagueMode)) return "none";
  const isP = Boolean(p && p.isPitcher);
  const titleArr = Array.isArray(titles) ? titles : [];
  const hasMajorTitle = titleArr.some(t => (
    typeof isOfficialSeasonTitleName === "function"
      ? isOfficialSeasonTitleName(t)
      : Boolean(t && (t.name || t) && !String(t.name || t).includes("月間MVP") && !String(t.name || t).startsWith("兵役完了") && !String(t.name || t).startsWith("2軍"))
  ));
  const warVal = (typeof warOverride === "number" && Number.isFinite(warOverride))
    ? warOverride
    : (calculateHistoryRecordWAR({ leagueMode, posName: p?.posName, posKey: p?.posKey, stats1: s1 }, p)?.war ?? 0);

  if (!isP) {
    const g = s1.g || 0;
    const ab = s1.ab || 0;
    const pa = ab + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    const hr = s1.hr || 0;
    const sb = s1.sb || 0;
    const avg = ab > 0 ? (s1.h || 0) / ab : 0;
    const ops = typeof calcRates === "function" ? (parseFloat(calcRates(s1).ops) || 0) : 0;
    const regPA = { NPB: 443, MLB: 502, KBO: 446, CPBL: 372 }[leagueMode] || 443;

    if (
      ((g >= 100 || pa >= 350) && (ops >= 0.760 || warVal >= 2.0))
      || (pa >= regPA && avg >= 0.290)
      || hr >= 15
      || sb >= 20
      || hasMajorTitle
    ) {
      return "S";
    }
    if (
      ((g >= 60 || pa >= 180) && (ops >= 0.690 || warVal >= 0.8))
      || (g >= 75 && warVal >= 0.6)
    ) {
      return "A";
    }
    return "none";
  }

  const g = s1.g || 0;
  const gs = s1.gs || 0;
  const ipOuts = s1.ipOuts || 0;
  const ip = ipOuts / 3;
  const w = s1.w || 0;
  const hld = s1.hld || 0;
  const sv = s1.sv || 0;
  const era = ipOuts > 0 ? ((s1.er || 0) * 27) / ipOuts : 9.99;
  const isStarterPrimary = gs >= g * 0.4 || (g === 0 && (p?.pitcherRole || p?.posKey || "SP") === "SP");

  let bestRank = "none";
  if (isStarterPrimary || gs >= 12) {
    if ((ip >= 115 || gs >= 20) && (era <= 3.20 || w >= 8 || warVal >= 2.0 || hasMajorTitle)) {
      bestRank = "S";
    } else if ((gs >= 12 || ip >= 70) && (era <= 3.90 || warVal >= 0.8 || w >= 5)) {
      bestRank = "A";
    }
  }
  if (bestRank !== "S" && (!isStarterPrimary || (g - gs) >= 35)) {
    const relG = isStarterPrimary ? Math.max(0, g - gs) : g;
    if (relG >= 50 && (era <= 2.50 || hld >= 25 || sv >= 20 || hasMajorTitle)) {
      bestRank = "S";
    } else if (bestRank === "none" && relG >= 35 && (era <= 3.20 || hld >= 15 || sv >= 10)) {
      bestRank = "A";
    }
  }
  return bestRank;
}

/**
 * 過去1〜2シーズン分の1軍／トップリーグ成績を参照し、活躍ランク（'S' / 'A' / 'none'）と
 * 鮮度・年齢・リーグ格差を反映したオファー率補正を算出する共通ヘルパー。
 */
function evaluateRecentTopLeaguePerformance(p = player, opts = {}) {
  const emptyRes = {
    bestRawRank: "none",
    bestEffectiveRank: "none",
    bestSourceLeague: null,
    bestFreshnessWeight: 0,
    bestYearOffset: null,
    hasRecentAOrS: false,
    hasNpbOrMlbAOrS: false,
    hasLowerLeagueAOrS: false,
    hasNpb1stWithin3Y: false,
    offerRateBonus: 0,
    regPriorityBoost: 0,
    ageDecay: 1.0,
    seasons: []
  };
  if (!p) return emptyRes;

  const targetLeague = opts.targetLeague || "NPB";
  const curYr = p.calendarYear || 2026;
  const hist = Array.isArray(p.history) ? p.history : [];
  const isP = Boolean(p.isPitcher);
  const age = p.age || 25;
  const ageDecay = age >= 35 ? 0.50 : 1.00;

  const grouped = new Map();
  const addStintToGroup = (yr, lg, s1, titles, warVal) => {
    if (!yr || !TOP_PRO_LEAGUES.includes(lg) || !s1) return;
    const key = `${yr}_${lg}`;
    let grp = grouped.get(key);
    if (!grp) {
      grp = {
        year: yr,
        leagueMode: lg,
        stats1: createStatObject(isP),
        titles: [],
        warSum: 0,
        hasWar: false
      };
      grouped.set(key, grp);
    }
    for (const k in grp.stats1) {
      if (k !== "teamG" && typeof s1[k] === "number" && Number.isFinite(s1[k])) {
        grp.stats1[k] += s1[k];
      }
    }
    if (Array.isArray(titles) && titles.length > 0) {
      grp.titles.push(...titles);
    }
    if (typeof warVal === "number" && Number.isFinite(warVal)) {
      grp.warSum += warVal;
      grp.hasWar = true;
    }
  };

  let hasCurYearInHist = false;
  hist.forEach(h => {
    if (!h || !h.stats1) return;
    const tmName = String(h.teamName || "");
    if (tmName.includes("兵役") || tmName.includes("尚武")) return;
    const yr = Number(h.year || 0);
    if (yr === curYr) hasCurYearInHist = true;
    const lg = h.leagueMode || "NPB";
    addStintToGroup(yr, lg, h.stats1, h.titles, h.war);
  });

  const curPlayerLg = p.leagueMode || "NPB";
  if (!grouped.has(`${curYr}_${curPlayerLg}`) && p.current1 && TOP_PRO_LEAGUES.includes(curPlayerLg)) {
    const c1 = (p.stintBase1 && typeof diffStatObjects === "function")
      ? diffStatObjects(p.current1, p.stintBase1)
      : p.current1;
    if ((c1.g || 0) > 0 || (c1.ipOuts || 0) > 0) {
      addStintToGroup(curYr, curPlayerLg, c1, [], null);
    }
  }

  const curActiveOrWrapped = hasCurYearInHist
    || Boolean(p.current1 && ((p.current1.g || 0) > 0 || (p.current1.ipOuts || 0) > 0))
    || Boolean(p.current2 && ((p.current2.g || 0) > 0 || (p.current2.ipOuts || 0) > 0));
  const latestSeasonYear = typeof opts.referenceYear === "number"
    ? opts.referenceYear
    : (curActiveOrWrapped ? curYr : (hist.length > 0 ? curYr - 1 : curYr));

  let hasNpb1stWithin3Y = false;
  grouped.forEach(grp => {
    if (grp.leagueMode === "NPB" && grp.year >= latestSeasonYear - 2 && grp.year <= latestSeasonYear) {
      if ((grp.stats1.g || 0) >= 15 || (grp.stats1.ipOuts || 0) >= 30) {
        hasNpb1stWithin3Y = true;
      }
    }
  });

  const rankOrder = { none: 0, A: 1, S: 2 };
  const downgradeRank = (rk) => (rk === "S" ? "A" : "none");

  let bestRawRank = "none";
  let bestEffectiveRank = "none";
  let bestSourceLeague = null;
  let bestFreshnessWeight = 0;
  let bestYearOffset = null;
  let hasNpbOrMlbAOrS = false;
  let hasLowerLeagueAOrS = false;
  let maxOfferBonus = 0;
  const seasons = [];

  grouped.forEach(grp => {
    const offset = latestSeasonYear - grp.year;
    if (offset < 0 || offset > 1) return;
    const freshnessWeight = offset === 0 ? 1.00 : 0.65;
    const warArg = grp.hasWar ? grp.warSum : null;
    const rawRank = evaluateSingleSeasonTopLeagueRank(p, grp.stats1, grp.titles, grp.leagueMode, warArg);

    let effectiveRank = rawRank;
    let leagueMult = 1.00;
    if (targetLeague === "NPB") {
      if (grp.leagueMode === "MLB") {
        leagueMult = 1.40;
      } else if (grp.leagueMode === "KBO" || grp.leagueMode === "CPBL") {
        effectiveRank = downgradeRank(rawRank);
        leagueMult = grp.leagueMode === "KBO" ? 1.00 : 0.90;
      }
    }

    if (rawRank !== "none") {
      if (grp.leagueMode === "NPB" || grp.leagueMode === "MLB") hasNpbOrMlbAOrS = true;
      if (grp.leagueMode === "KBO" || grp.leagueMode === "CPBL") hasLowerLeagueAOrS = true;
    }

    const baseBonus = effectiveRank === "S" ? 0.34 : (effectiveRank === "A" ? 0.17 : 0);
    const seasonBonus = baseBonus * leagueMult * freshnessWeight * ageDecay;

    seasons.push({
      year: grp.year,
      yearOffset: offset,
      leagueMode: grp.leagueMode,
      rawRank,
      effectiveRank,
      freshnessWeight,
      seasonBonus
    });

    if (rankOrder[rawRank] > rankOrder[bestRawRank]) {
      bestRawRank = rawRank;
    }
    if (seasonBonus > maxOfferBonus || (seasonBonus === maxOfferBonus && rankOrder[effectiveRank] > rankOrder[bestEffectiveRank])) {
      maxOfferBonus = seasonBonus;
      bestEffectiveRank = effectiveRank;
      bestSourceLeague = grp.leagueMode;
      bestFreshnessWeight = freshnessWeight;
      bestYearOffset = offset;
    } else if (bestSourceLeague === null && rawRank !== "none") {
      bestSourceLeague = grp.leagueMode;
      bestFreshnessWeight = freshnessWeight;
      bestYearOffset = offset;
    }
  });

  const hasRecentAOrS = bestEffectiveRank === "S" || bestEffectiveRank === "A";
  const regPriorityBoost = bestEffectiveRank === "S"
    ? (0.20 * bestFreshnessWeight * ageDecay)
    : (bestEffectiveRank === "A" ? (0.10 * bestFreshnessWeight * ageDecay) : 0);

  return {
    bestRawRank,
    bestEffectiveRank,
    bestSourceLeague,
    bestFreshnessWeight,
    bestYearOffset,
    hasRecentAOrS,
    hasNpbOrMlbAOrS,
    hasLowerLeagueAOrS,
    hasNpb1stWithin3Y,
    offerRateBonus: Math.round(maxOfferBonus * 1000) / 1000,
    regPriorityBoost: Math.round(regPriorityBoost * 1000) / 1000,
    ageDecay,
    seasons
  };
}

/**
 * KBO / CPBL など下位ティアリーグ戦力外時の NPB オファー確率（支配下・育成）を厳格判定する。
 */
function evaluateLowerLeagueReleaseNpbOffer(p = player, sourceLeague = null, opts = {}) {
  const srcLg = sourceLeague || (p && p.leagueMode) || "KBO";
  if (!p) {
    return { eligible: false, regOfferProb: 0, ikOfferProb: 0, totalProb: 0, reason: "選手情報なし" };
  }
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  if (hc === "KR" && p.militaryStatus === "PENDING") {
    return { eligible: false, regOfferProb: 0, ikOfferProb: 0, totalProb: 0, reason: "韓国兵役未了のためNPB移籍不可" };
  }
  const hasNpbHistory = typeof hasNpbDraftOrPlayHistory === "function" ? hasNpbDraftOrPlayHistory(p) : Boolean(p.hasPlayedNPB);
  const isJpStudy = p.studyAbroadLocalLeague === "NPB";
  if (hc === "JP" && !hasNpbHistory && !isJpStudy) {
    return { eligible: false, regOfferProb: 0, ikOfferProb: 0, totalProb: 0, reason: "NPB未経験のため逆輸入ドラフト必須" };
  }

  const ovr = getPlayerOvr(p);
  const age = p.age || 25;
  const isP = Boolean(p.isPitcher);
  const isForeignForNpb = typeof isForeignPlayerInLeague === "function"
    ? isForeignPlayerInLeague({ ...p, leagueMode: "NPB" }, "NPB")
    : (hc !== "JP" && !isJpStudy);
  const isForeignInSource = typeof isForeignPlayerInLeague === "function"
    ? isForeignPlayerInLeague(p, srcLg)
    : false;

  // 現行NPBスケール：国内1軍戦力水準 OVR 56+、外国人枠水準 OVR 60+、2軍水準 OVR 46+
  const regOvrThreshold = isForeignForNpb ? 60 : 56;
  const perf = evaluateRecentTopLeaguePerformance(p, { targetLeague: "NPB" });
  const hasLowerSlotOrAgeExcuse = perf.hasLowerLeagueAOrS
    && (isForeignInSource || age >= 28 || Boolean(p.kboSubForeignCheckedThisYear) || Boolean(opts.isSlotOrAgeCut));

  let regOfferProb = 0;
  if (ovr >= regOvrThreshold && (perf.hasNpbOrMlbAOrS || hasLowerSlotOrAgeExcuse)) {
    if (perf.hasNpbOrMlbAOrS) {
      const base = perf.bestEffectiveRank === "S" ? 0.28 : 0.17;
      const ovrBonus = Math.min(0.10, Math.max(0, ovr - regOvrThreshold) * 0.012);
      let prob = (base + ovrBonus) * (perf.bestSourceLeague === "MLB" ? 1.25 : 1.0) * (perf.bestFreshnessWeight || 1.0);
      if (age >= 35) prob *= 0.50;
      if (isForeignForNpb) prob *= 0.72;
      regOfferProb = Math.max(0.06, Math.min(age >= 35 ? 0.22 : 0.40, prob));
    } else {
      const base = perf.bestRawRank === "S" ? 0.16 : 0.08;
      const lgMult = srcLg === "KBO" ? 1.00 : 0.80;
      const ovrBonus = Math.min(0.06, Math.max(0, ovr - regOvrThreshold) * 0.010);
      const lowerAgeMult = age <= 28 ? 1.22 : (age <= 30 ? 1.05 : (age <= 32 ? 0.90 : (age <= 34 ? 0.68 : 0.45)));
      let prob = (base + ovrBonus) * lgMult * (perf.bestFreshnessWeight || 1.0) * lowerAgeMult;
      if (isForeignForNpb) prob *= 0.65;
      const maxCap = age >= 35 ? 0.14 : (age <= 28 ? 0.30 : (age >= 33 ? 0.18 : 0.26));
      regOfferProb = Math.max(0.04, Math.min(maxCap, prob));
    }
  }

  let ikOfferProb = 0;
  const forbidIkusei = typeof isNpbIkuseiForbiddenByMlbPedigree === "function" && isNpbIkuseiForbiddenByMlbPedigree(p);
  const hasClearSpec = Boolean(typeof checkSpecialistTrait === "function" && checkSpecialistTrait(p))
    || (!isP
      ? ((p.stats?.power || 0) >= 68 || (p.stats?.speed || 0) >= 72 || (p.stats?.defense || 0) >= 72)
      : ((p.stats?.velocity || 0) >= 68 || (p.stats?.breaking || 0) >= 70));
  const meetsYoungIk = age <= 26 && (ovr >= 46 || (ovr >= 44 && hasClearSpec));
  const meetsNpbAlumniIk = (hasNpbHistory || isJpStudy) && !isForeignForNpb && (perf.hasNpb1stWithin3Y || perf.hasNpbOrMlbAOrS) && ovr >= 46;

  if (!forbidIkusei && (meetsYoungIk || meetsNpbAlumniIk)) {
    let youngProb = 0;
    if (meetsYoungIk) {
      youngProb = 0.12 + Math.min(0.10, Math.max(0, ovr - 46) * 0.012);
      if (isForeignForNpb) youngProb *= 0.45;
      if (!perf.hasLowerLeagueAOrS && !perf.hasNpbOrMlbAOrS) youngProb *= 0.75;
      youngProb = Math.min(0.24, youngProb);
    }
    let alumniProb = 0;
    if (meetsNpbAlumniIk) {
      alumniProb = 0.14 + (perf.hasNpbOrMlbAOrS ? 0.08 : 0);
      if (age >= 35) alumniProb *= 0.25;
      else if (age >= 32) alumniProb *= 0.60;
      alumniProb = Math.min(0.22, alumniProb);
    }
    ikOfferProb = Math.max(youngProb, alumniProb);
  }

  if (ovr < regOvrThreshold && !perf.hasNpbOrMlbAOrS && !perf.hasLowerLeagueAOrS && !meetsYoungIk && !meetsNpbAlumniIk) {
    regOfferProb = 0;
    ikOfferProb = 0;
  }

  const totalProb = Math.min(0.95, regOfferProb + ikOfferProb);
  let reason = "";
  if (totalProb <= 0) {
    if (ovr < regOvrThreshold && !perf.hasNpbOrMlbAOrS && !perf.hasLowerLeagueAOrS) {
      reason = `${srcLg}での実績不振および能力（OVR ${ovr}）がNPB水準未達のため見送り`;
    } else if (!perf.hasNpbOrMlbAOrS && !hasLowerSlotOrAgeExcuse) {
      reason = `直近2年のNPB/MLB実績および${srcLg}での基準A以上実績が不足しているため見送り`;
    } else {
      reason = "NPB各球団の編成方針により獲得見送り";
    }
  }

  return {
    eligible: totalProb > 0,
    ovr,
    age,
    regOvrThreshold,
    isForeignForNpb,
    perf,
    regOfferProb: Math.round(regOfferProb * 1000) / 1000,
    ikOfferProb: Math.round(ikOfferProb * 1000) / 1000,
    totalProb: Math.round(totalProb * 1000) / 1000,
    reason
  };
}

/**
 * MLB直近サンプル数（打席・投球回）と前年までの通算WARを取得する（昇格ゼロ・極少ガード用）
 */
function getMlbSampleAndPriorWar(p = player, currentStats1 = null) {
  if (!p) {
    return {
      curG: 0, curPA: 0, curIpOuts: 0, curIP: 0,
      hasZeroCurMlb: true, isZeroOrMinimalCurMlb: true,
      hasPrevMlbGames: false, priorCareerMlbWar: 0, isFormerMlbMainstay: false
    };
  }
  const curYr = p.calendarYear || 2026;
  const hist = Array.isArray(p.history) ? p.history : [];

  let curG = 0, curPA = 0, curIpOuts = 0;
  let foundCurHist = false;
  hist.forEach(h => {
    if (!h || h.year !== curYr || (h.leagueMode || "NPB") !== "MLB") return;
    const s1 = h.stats1 || {};
    curG += s1.g || 0;
    curPA += (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    curIpOuts += s1.ipOuts || 0;
    foundCurHist = true;
  });
  if (!foundCurHist && (currentStats1 || (p.leagueMode === "MLB" && p.current1))) {
    const s1 = currentStats1 || p.current1 || {};
    curG += s1.g || 0;
    curPA += (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    curIpOuts += s1.ipOuts || 0;
  }

  const pastMlbYears = [...new Set(
    hist.filter(h => h && h.year < curYr && (h.leagueMode || "NPB") === "MLB").map(h => h.year)
  )];
  let hasPrevMlbGames = false;
  let priorCareerMlbWar = 0;
  pastMlbYears.forEach(yr => {
    const recs = hist.filter(h => h && h.year === yr && (h.leagueMode || "NPB") === "MLB");
    if (recs.some(h => (h.stats1?.g || 0) >= 1)) hasPrevMlbGames = true;
    priorCareerMlbWar += getSeasonTotalWAR(p, yr, "MLB");
  });
  priorCareerMlbWar = Math.round(priorCareerMlbWar * 10) / 10;

  const curIP = curIpOuts / 3;
  const hasZeroCurMlb = curG === 0 && curPA === 0 && curIpOuts === 0;
  const isZeroOrMinimalCurMlb = p.isPitcher ? (curIpOuts < 30) : (curPA < 30);
  const isFormerMlbMainstay = hasPrevMlbGames && priorCareerMlbWar >= 2.5;

  return {
    curG, curPA, curIpOuts, curIP,
    hasZeroCurMlb, isZeroOrMinimalCurMlb,
    hasPrevMlbGames, priorCareerMlbWar, isFormerMlbMainstay
  };
}

/**
 * 3Aでの無双成績（野手OPS .900以上 / 投手ERA 2.50以下）＋高OVR判定
 */
function getMlb3ADominationInfo(p = player) {
  if (!p) return { is3ADominatingHighOvr: false, ops3A: 0, era3A: 9.99 };
  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 50;
  const hist = Array.isArray(p.history) ? p.history : [];
  const lastHist = hist.length > 0 ? hist[hist.length - 1] : null;
  const s3Cur = p.current2ByLevel && p.current2ByLevel["3A"];
  const s3Hist = lastHist && lastHist.stats2ByLevel && lastHist.stats2ByLevel["3A"];
  const s3 = (s3Cur && ((s3Cur.ab || 0) >= 60 || (s3Cur.ipOuts || 0) >= 45))
    ? s3Cur
    : ((s3Hist && ((s3Hist.ab || 0) >= 60 || (s3Hist.ipOuts || 0) >= 45))
      ? s3Hist
      : ((p.current2 && ((p.current2.ab || 0) >= 60 || (p.current2.ipOuts || 0) >= 45))
        ? p.current2
        : (lastHist && lastHist.stats2 ? lastHist.stats2 : {})));

  if (p.isPitcher) {
    const ipOuts = s3.ipOuts || 0;
    const eraVal = typeof calcPitcherRates === "function" ? parseFloat(calcPitcherRates(s3).era) : 9.99;
    const dom = ipOuts >= 90 && !isNaN(eraVal) && eraVal <= 2.50;
    return { is3ADominatingHighOvr: dom && ovr >= 63, ops3A: 0, era3A: isNaN(eraVal) ? 9.99 : eraVal };
  }
  const pa = (s3.ab || 0) + (s3.bb || 0) + (s3.hbp || 0) + (s3.sf || 0);
  const opsVal = typeof calcRates === "function" ? (parseFloat(calcRates(s3).ops) || 0) : 0;
  const dom = pa >= 100 && opsVal >= 0.900;
  return { is3ADominatingHighOvr: dom && ovr >= 63, ops3A: opsVal, era3A: 9.99 };
}

/**
 * MLB 1軍実績（通算／直近2年出場・WAR）集計およびNPB育成禁止ガード判定
 */
function getMlbPedigreeForNpb(p = player) {
  if (!p) {
    return {
      mlbCareerG: 0, mlbCareerPA: 0, mlbCareerIpOuts: 0, mlbCareerIP: 0, mlbCareerWar: 0,
      mlbRecent2G: 0, mlbRecent2PA: 0, mlbRecent2IpOuts: 0, mlbRecent2IP: 0, mlbRecent2War: 0,
      hasMlbPedigree: false, isVeteranInjuryException: false, forbidNpbIkusei: false,
      lastMlbStats1: null
    };
  }
  const curYr = p.calendarYear || 2026;
  const hist = Array.isArray(p.history) ? p.history : [];
  const mlbYearMap = {};

  hist.forEach(h => {
    if (!h || (h.leagueMode || "NPB") !== "MLB") return;
    const yr = h.year || 0;
    const s1 = h.stats1 || {};
    if (!mlbYearMap[yr]) mlbYearMap[yr] = { g: 0, pa: 0, ipOuts: 0, war: 0, lastStats1: null };
    mlbYearMap[yr].g += s1.g || 0;
    mlbYearMap[yr].pa += (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    mlbYearMap[yr].ipOuts += s1.ipOuts || 0;
    let w = typeof h.war === "number" && !isNaN(h.war) ? h.war : null;
    if (w === null && typeof calculateHistoryRecordWAR === "function") {
      const calc = calculateHistoryRecordWAR(h, p);
      w = calc && typeof calc.war === "number" ? calc.war : 0;
    }
    mlbYearMap[yr].war += w || 0;
    if ((s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0) {
      mlbYearMap[yr].lastStats1 = s1;
    }
  });

  if (!p._inOffseasonWrap && !p.isRetired && p.leagueMode === "MLB" && p.current1) {
    const s1 = p.current1;
    if (!mlbYearMap[curYr]) mlbYearMap[curYr] = { g: 0, pa: 0, ipOuts: 0, war: 0, lastStats1: null };
    mlbYearMap[curYr].g += s1.g || 0;
    mlbYearMap[curYr].pa += (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    mlbYearMap[curYr].ipOuts += s1.ipOuts || 0;
    if (typeof calculateHistoryRecordWAR === "function") {
      const curCalc = calculateHistoryRecordWAR({ leagueMode: "MLB", posName: p.posName, posKey: p.posKey, stats1: s1 }, p);
      if (curCalc && typeof curCalc.war === "number") mlbYearMap[curYr].war += curCalc.war;
    }
    if ((s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0) {
      mlbYearMap[curYr].lastStats1 = s1;
    }
  }

  let mlbCareerG = 0, mlbCareerPA = 0, mlbCareerIpOuts = 0, mlbCareerWar = 0;
  const sortedYears = Object.keys(mlbYearMap).map(Number).sort((a, b) => b - a);
  let lastMlbStats1 = null;
  sortedYears.forEach(yr => {
    const row = mlbYearMap[yr];
    mlbCareerG += row.g;
    mlbCareerPA += row.pa;
    mlbCareerIpOuts += row.ipOuts;
    mlbCareerWar += row.war;
    if (!lastMlbStats1 && row.lastStats1) lastMlbStats1 = row.lastStats1;
  });

  const recentYears = sortedYears.filter(yr => yr >= curYr - 2).slice(0, 2);
  let mlbRecent2G = 0, mlbRecent2PA = 0, mlbRecent2IpOuts = 0, mlbRecent2War = 0;
  recentYears.forEach(yr => {
    const row = mlbYearMap[yr];
    mlbRecent2G += row.g;
    mlbRecent2PA += row.pa;
    mlbRecent2IpOuts += row.ipOuts;
    mlbRecent2War += row.war;
  });

  mlbCareerWar = Math.round(mlbCareerWar * 10) / 10;
  mlbRecent2War = Math.round(mlbRecent2War * 10) / 10;
  const mlbCareerIP = mlbCareerIpOuts / 3;
  const mlbRecent2IP = mlbRecent2IpOuts / 3;

  const hasMlbPedigree = mlbCareerWar >= 0.5 || (p.isPitcher
    ? (mlbCareerG >= 25 || mlbCareerIP >= 40 || mlbRecent2G >= 25 || mlbRecent2IP >= 40)
    : (mlbCareerG >= 60 || mlbCareerPA >= 180 || mlbRecent2G >= 60 || mlbRecent2PA >= 180));

  const isVeteranInjuryException = (p.age || 25) > 35
    && ((p.injuryGamesLeft || 0) >= 40 || (p.seasonInjuryGames || 0) >= 60 || Boolean(p.hadMajorInjuryForComeback));

  return {
    mlbCareerG, mlbCareerPA, mlbCareerIpOuts, mlbCareerIP, mlbCareerWar,
    mlbRecent2G, mlbRecent2PA, mlbRecent2IpOuts, mlbRecent2IP, mlbRecent2War,
    hasMlbPedigree,
    isVeteranInjuryException,
    forbidNpbIkusei: hasMlbPedigree && !isVeteranInjuryException,
    lastMlbStats1
  };
}

function isNpbIkuseiForbiddenByMlbPedigree(p = player) {
  return getMlbPedigreeForNpb(p).forbidNpbIkusei;
}

/**
 * 翌年期待WAR（MLB FA・QO・ノンテンダー用）
 */
function getProjectedNextWAR(p = player, leagueMode = null, currentStats1 = null, currentTitles = []) {
  if (!p) return 0;
  const lg = leagueMode || p.leagueMode || "NPB";
  const curYr = p.calendarYear || 2026;
  const hist = Array.isArray(p.history) ? p.history : [];

  const w0 = getSeasonTotalWAR(p, curYr, lg, currentStats1);
  const pastYears = [...new Set(hist.filter(h => h && h.year < curYr && (h.leagueMode || "NPB") === lg).map(h => h.year))].sort((a, b) => b - a);
  const hasPrev1 = pastYears.length >= 1;
  const w1 = hasPrev1 ? getSeasonTotalWAR(p, pastYears[0], lg) : w0;
  const recent2 = hasPrev1 ? (w0 * 0.65 + w1 * 0.35) : w0;

  const age = p.age || 27;
  let ageCurve = 1.00;
  if (age <= 29) ageCurve = 1.05;
  else if (age <= 31) ageCurve = 1.00;
  else if (age <= 33) ageCurve = 0.90;
  else if (age <= 35) ageCurve = 0.78;
  else ageCurve = 0.65;

  const ovr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 55;
  const ovrBaseWar = Math.max(-0.5, (ovr - 48) * 0.22);
  if (lg === "MLB") {
    const mlbSample = getMlbSampleAndPriorWar(p, currentStats1);
    if ((mlbSample.hasZeroCurMlb && !mlbSample.hasPrevMlbGames)
      || (mlbSample.isZeroOrMinimalCurMlb && !mlbSample.isFormerMlbMainstay && !mlbSample.hasPrevMlbGames)) {
      const compressedOvrWar = Math.max(-0.2, Math.min(0.3, (ovr - 52) * 0.025));
      const capped = Math.min(0.3, (recent2 * ageCurve) * 0.70 + compressedOvrWar);
      return Math.round(capped * 10) / 10;
    }
  }
  const projected = (recent2 * ageCurve) * 0.70 + ovrBaseWar * 0.30;
  return Math.round(projected * 10) / 10;
}

/**
 * リリーフ専任判定（通算登板150試合以上 かつ 先発率 GS/G < 0.25）
 */
function isPrimaryReliever(p = player) {
  if (!p || !p.isPitcher) return false;
  const c1 = p.career1 || {};
  let totalG = c1.g || 0;
  let totalGS = c1.gs || 0;
  if (totalG === 0 && Array.isArray(p.history)) {
    p.history.forEach(h => {
      if (!h || !WAR_LEAGUE_CONSTANTS[h.leagueMode || "NPB"]) return;
      const s1 = h.stats1 || {};
      totalG += s1.g || 0;
      totalGS += s1.gs || 0;
    });
  }
  if (totalG < 150) return false;
  return (totalGS / totalG) < 0.25;
}

/**
 * 1軍公式戦（NPB/MLB/KBO/CPBL）履歴から JAWS・Peak7・通算WAR・球団別WARを集計
 */
function calculateCareerJAWS(p = player, targetLeague = null) {
  const emptyRes = { careerWAR: 0, peak7WAR: 0, jaws: 0, seasons: 0, yearlyWARs: [], byTeamWAR: {} };
  if (!p) return emptyRes;
  const hist = Array.isArray(p.history) ? p.history : [];
  const yearMap = {};
  const byTeamWAR = {};

  hist.forEach(h => {
    if (!h) return;
    const rawTeamName = String(h.teamName || "");
    if (
      rawTeamName === "尚武フェニックス(兵役)" ||
      rawTeamName === "尚武(KBO兵役)" ||
      rawTeamName === "兵役服務（現役兵）" ||
      rawTeamName === "一般現役兵(実戦離脱)" ||
      rawTeamName.includes("兵役") ||
      rawTeamName.includes("尚武")
    ) return;
    const lg = h.leagueMode || "NPB";
    if (!WAR_LEAGUE_CONSTANTS[lg]) return;
    if (targetLeague && lg !== targetLeague) return;

    let recWar = typeof h.war === "number" && !isNaN(h.war) ? h.war : null;
    if (recWar === null && typeof calculateHistoryRecordWAR === "function") {
      const wInfo = calculateHistoryRecordWAR(h, p);
      recWar = wInfo && typeof wInfo.war === "number" ? wInfo.war : 0;
    }
    if (recWar === null || isNaN(recWar)) recWar = 0;

    const yr = h.year || 0;
    if (yr > 0) {
      yearMap[yr] = (yearMap[yr] || 0) + recWar;
    }

    const infoFromKey = (h.teamKey && typeof getTeamInfo === "function") ? getTeamInfo(h.teamKey) : null;
    const resolvedKeyName = (infoFromKey && infoFromKey.name && infoFromKey.name !== "不明") ? infoFromKey.name : "";
    const tName = resolvedKeyName || h.teamName || h.teamKey || "UNKNOWN";
    const groupKey = `${lg}:${tName}`;
    if (!byTeamWAR[groupKey]) {
      byTeamWAR[groupKey] = { teamKey: h.teamKey || tName, teamName: tName, leagueMode: lg, yearsSet: new Set(), years: 0, war: 0, saves: 0 };
    } else if (h.teamKey && (!byTeamWAR[groupKey].teamKey || byTeamWAR[groupKey].teamKey === tName)) {
      byTeamWAR[groupKey].teamKey = h.teamKey;
    }
    if (yr > 0) byTeamWAR[groupKey].yearsSet.add(yr);
    byTeamWAR[groupKey].war += recWar;
    byTeamWAR[groupKey].saves += (h.stats1 && h.stats1.sv) || 0;
  });

  Object.values(byTeamWAR).forEach(entry => {
    entry.years = entry.yearsSet.size;
    entry.war = Math.round(entry.war * 10) / 10;
    delete entry.yearsSet;
  });

  const yearlyWARs = Object.values(yearMap).map(v => Math.round(v * 10) / 10);
  const careerWAR = Math.round(yearlyWARs.reduce((acc, v) => acc + v, 0) * 10) / 10;
  const peak7WAR = Math.round(
    yearlyWARs.slice().sort((a, b) => b - a).slice(0, 7).reduce((acc, v) => acc + v, 0) * 10
  ) / 10;
  const jaws = Math.round(((careerWAR + peak7WAR) / 2) * 10) / 10;

  return {
    careerWAR,
    peak7WAR,
    jaws,
    seasons: yearlyWARs.length,
    yearlyWARs,
    byTeamWAR
  };
}

/**
 * 引退時の殿堂入り・名球会・永久欠番・総合評価ランクを判定する
 */
function evaluateRetirementLegacy(p = player) {
  const total = calculateCareerJAWS(p, null);
  const byLeague = {
    NPB: calculateCareerJAWS(p, "NPB"),
    MLB: calculateCareerJAWS(p, "MLB"),
    KBO: calculateCareerJAWS(p, "KBO"),
    CPBL: calculateCareerJAWS(p, "CPBL")
  };
  const reliever = isPrimaryReliever(p);
  const hist = Array.isArray(p?.history) ? p.history : [];

  // リーグ別の通算カウント（安打・本塁打・勝・奪三振・S・H・主要賞）を集計
  const lgStats = {
    NPB: { h: 0, hr: 0, w: 0, so: 0, sv: 0, hld: 0, mvpCy: 0, titles: 0 },
    MLB: { h: 0, hr: 0, w: 0, so: 0, sv: 0, hld: 0, mvpCy: 0, titles: 0 },
    KBO: { h: 0, hr: 0, w: 0, so: 0, sv: 0, hld: 0, mvpCy: 0, titles: 0 },
    CPBL: { h: 0, hr: 0, w: 0, so: 0, sv: 0, hld: 0, mvpCy: 0, titles: 0 }
  };
  let npbMlbBatStatsH = 0;
  let firstNpbYear = Infinity;
  hist.forEach(h => {
    if (!h) return;
    const lgTmp = h.leagueMode || "NPB";
    if (lgTmp !== "NPB") return;
    const s1Tmp = h.stats1 || {};
    if ((s1Tmp.g || 0) > 0 || (s1Tmp.ab || 0) > 0 || (s1Tmp.ipOuts || 0) > 0) {
      const yTmp = Number(h.year || h.calendarYear || 0);
      if (yTmp > 0 && yTmp < firstNpbYear) firstNpbYear = yTmp;
    }
  });
  const meikyuStats = { h: 0, hr: 0, w: 0, sv: 0, hld: 0, batStatsH: 0, titles: 0 };
  hist.forEach(h => {
    if (!h) return;
    const rawTeamName = String(h.teamName || "");
    if (
      rawTeamName === "尚武フェニックス(兵役)" ||
      rawTeamName === "尚武(KBO兵役)" ||
      rawTeamName === "兵役服務（現役兵）" ||
      rawTeamName === "一般現役兵(実戦離脱)" ||
      rawTeamName.includes("兵役") ||
      rawTeamName.includes("尚武")
    ) return;
    const lg = h.leagueMode || "NPB";
    if (!lgStats[lg]) return;
    const s1 = h.stats1 || {};
    lgStats[lg].h += s1.h || 0;
    lgStats[lg].hr += s1.hr || 0;
    lgStats[lg].w += s1.w || 0;
    lgStats[lg].so += s1.so || 0;
    lgStats[lg].sv += s1.sv || 0;
    lgStats[lg].hld += s1.hld || 0;
    const hYear = Number(h.year || h.calendarYear || 0);
    const countsForMeikyu = lg === "NPB" || (lg === "MLB" && Number.isFinite(firstNpbYear) && hYear >= firstNpbYear);
    if (countsForMeikyu) {
      meikyuStats.h += s1.h || 0;
      meikyuStats.hr += s1.hr || 0;
      meikyuStats.w += s1.w || 0;
      meikyuStats.sv += s1.sv || 0;
      meikyuStats.hld += s1.hld || 0;
      if (h.batStats1 && (h.batStats1.h || 0) > 0) {
        meikyuStats.batStatsH += h.batStats1.h || 0;
      }
    }
    if ((lg === "NPB" || lg === "MLB") && h.batStats1 && (h.batStats1.h || 0) > 0) {
      npbMlbBatStatsH += h.batStats1.h || 0;
    }
    const tList = Array.isArray(h.titles) ? h.titles : [];
    tList.forEach(t => {
      const tName = typeof t === "string" ? t : (t && t.name) || "";
      if (!tName || tName.startsWith("月間MVP")) return;
      lgStats[lg].titles += 1;
      if (countsForMeikyu) meikyuStats.titles += 1;
      if (/^(MVP|サイ・ヤング賞|沢村賞)/.test(tName)) lgStats[lg].mvpCy += 1;
    });
  });

  const c1 = (p && p.career1) || {};
  const totalH = Math.max(c1.h || 0, lgStats.NPB.h + lgStats.MLB.h + lgStats.KBO.h + lgStats.CPBL.h);
  const totalW = Math.max(c1.w || 0, lgStats.NPB.w + lgStats.MLB.w + lgStats.KBO.w + lgStats.CPBL.w);
  const totalSV = Math.max(c1.sv || 0, lgStats.NPB.sv + lgStats.MLB.sv + lgStats.KBO.sv + lgStats.CPBL.sv);
  const totalHLD = Math.max(c1.hld || 0, lgStats.NPB.hld + lgStats.MLB.hld + lgStats.KBO.hld + lgStats.CPBL.hld);

  // ① MLB米国野球殿堂（BBWAA投票シミュレーション・ポジション補正＆リリーフ現実基準）
  const mlbSeasons = byLeague.MLB.seasons;
  const mlbJaws = byLeague.MLB.jaws;
  const mlbWar = byLeague.MLB.careerWAR;
  const mlbS = lgStats.MLB;
  const mlbPosKey = (!p?.isPitcher) ? (p?.posKey || "") : "";
  const mlbPosJawsAdj = mlbPosKey === "C" ? -5.0 : ((mlbPosKey === "1B" || mlbPosKey === "DH") ? 4.0 : 0);
  let mlbHof = { eligible: mlbSeasons >= 10, inducted: false, firstBallot: false, votePct: 0, ballotYear: null, statusText: "資格対象外（MLB実働10年未満）", note: "" };

  if (mlbSeasons >= 10) {
    let milestoneBonus = 0;
    if (mlbS.h >= 3000) milestoneBonus += 8.0;
    if (mlbS.hr >= 500) milestoneBonus += 7.0;
    if (mlbS.w >= 250) milestoneBonus += 7.0;
    if (mlbS.so >= 3000) milestoneBonus += 6.0;
    if (mlbS.mvpCy >= 2) milestoneBonus += 6.0;
    if (reliever && mlbS.sv >= 550) milestoneBonus += 16.0;
    else if (reliever && mlbS.sv >= 400) milestoneBonus += 8.0;

    const effMlbJaws = mlbJaws + milestoneBonus * 0.85;
    const hasAutoMilestone = mlbS.h >= 3000 || mlbS.hr >= 500 || mlbS.w >= 300 || mlbS.so >= 3000;
    const firstBallotJawsReq = 62.0 + mlbPosJawsAdj;
    const laterBallotJawsReq = 52.0 + mlbPosJawsAdj;
    const laterBallotWarReq = 62.0 + mlbPosJawsAdj;
    // リリーフ：1年目当選はリベラ級（550S+ or JAWS 38+）、複数年当選はワグナー級（400S+&WAR24+ or JAWS 28+）
    const isFirstBallot = reliever
      ? (mlbJaws >= 38.0 || mlbS.sv >= 550)
      : (effMlbJaws >= firstBallotJawsReq || mlbWar >= (72.0 + mlbPosJawsAdj) || (hasAutoMilestone && mlbWar >= (60.0 + mlbPosJawsAdj)));
    const isLaterBallot = !isFirstBallot && (reliever
      ? (mlbJaws >= 28.0 || (mlbS.sv >= 400 && mlbWar >= 24.0))
      : (effMlbJaws >= laterBallotJawsReq || mlbWar >= laterBallotWarReq || (hasAutoMilestone && mlbWar >= 48.0)));

    if (isFirstBallot) {
      let pct = 85.0;
      if (reliever) {
        if ((mlbJaws >= 50.0 || mlbS.sv >= 600) && Math.random() < 0.25) {
          pct = 100.0;
        } else {
          pct = Math.min(99.7, 85.0 + Math.max(0, mlbJaws - 38.0) * 0.9 + (mlbS.sv >= 550 ? 5.0 : 0) + milestoneBonus * 0.2);
        }
      } else if ((mlbJaws >= 80.0 || mlbWar >= 95.0) && Math.random() < 0.25) {
        // 満票100.0%は史上リベラ1人のみの超レア演出（通常上限はイチロー・ジーター級の99.7%）
        pct = 100.0;
      } else {
        pct = Math.min(99.7, 85.0 + Math.max(0, mlbJaws - firstBallotJawsReq) * 0.75 + milestoneBonus * 0.25);
      }
      pct = Math.round(pct * 10) / 10;
      mlbHof = {
        eligible: true,
        inducted: true,
        firstBallot: true,
        votePct: pct,
        ballotYear: 1,
        statusText: pct >= 100 ? "🏛️ 米国野球殿堂入り（1年目・満票100.0%！）" : `🏛️ 米国野球殿堂入り（1年目・得票率${pct.toFixed(1)}%）`,
        note: pct >= 100 ? "史上屈指の偉業により満票でのクーパーズタウン入りを果たしました。" : "資格1年目（First-Ballot）での堂々たる殿堂入りです。"
      };
    } else if (isLaterBallot) {
      const normScore = reliever
        ? Math.min(1, Math.max(0, (mlbJaws - 28.0) / 10.0 + (mlbS.sv >= 420 ? 0.20 : 0)))
        : Math.min(1, Math.max(0, (mlbJaws - laterBallotJawsReq) / 10.0 + milestoneBonus * 0.02));
      const pct = Math.round((75.0 + normScore * 9.9) * 10) / 10;
      const ballotYear = Math.max(2, Math.min(10, Math.round(10 - normScore * 8)));
      mlbHof = {
        eligible: true,
        inducted: true,
        firstBallot: false,
        votePct: pct,
        ballotYear,
        statusText: `🏛️ 米国野球殿堂入り（資格${ballotYear}年目・得票率${pct.toFixed(1)}%）`,
        note: `BBWAA投票${ballotYear}年目で75%の壁を突破し、殿堂入りが決定しました。`
      };
    } else if (reliever ? (mlbJaws >= 18.0 || mlbS.sv >= 300) : (mlbJaws >= (35.0 + mlbPosJawsAdj * 0.5))) {
      const baseCand = reliever ? 18.0 : (35.0 + mlbPosJawsAdj * 0.5);
      const spanCand = reliever ? 10.0 : 17.0;
      const ratio = Math.min(1, Math.max(0, (mlbJaws - baseCand) / spanCand + (reliever && mlbS.sv >= 350 ? 0.20 : 0)));
      const pct = Math.round((10.0 + Math.min(0.98, ratio) * 64.0) * 10) / 10;
      mlbHof = {
        eligible: true,
        inducted: false,
        firstBallot: false,
        votePct: pct,
        ballotYear: null,
        statusText: `📋 BBWAA候補入り（最高得票率${pct.toFixed(1)}%・選外）`,
        note: "BBWAA投票では75%に届きませんでしたが、将来のベテランズ委員会での選出が期待されます。"
      };
    } else {
      mlbHof = {
        eligible: true,
        inducted: false,
        firstBallot: false,
        votePct: 2.5,
        ballotYear: null,
        statusText: "📋 BBWAA投票対象（得票率5%未満で資格喪失）",
        note: "MLB実働10年以上の資格を満たしましたが、殿堂入りには届きませんでした。"
      };
    }
  }

  // ② NPB野球殿堂＆名球会（名球会は「NPB入り以降」の日米通算［NPB＋NPB入り後MLB］のみ集計・特例枠あり）
  const npbSeasons = byLeague.NPB.seasons;
  const hasNpbHistory = npbSeasons > 0 || Boolean(p && p.hasPlayedNPB);
  const npbMlbH = meikyuStats.h;
  const npbMlbW = meikyuStats.w;
  const npbMlbSV = meikyuStats.sv;
  const npbMlbHLD = meikyuStats.hld;
  const npbWar = byLeague.NPB.careerWAR;
  const npbJaws = byLeague.NPB.jaws;
  const isNpbOriginForUsJp = Number.isFinite(firstNpbYear) && !hist.some(h => h && (h.leagueMode === "MLB" || h.isMLB) && Number(h.year || h.calendarYear || 0) < firstNpbYear && ((h.stats1?.g || 0) > 0 || (h.stats1?.ab || 0) > 0 || (h.stats1?.ipOuts || 0) > 0));
  const totalUsJpWar = isNpbOriginForUsJp ? Math.round((npbWar + mlbWar) * 10) / 10 : npbWar;
  const batCareerH = (p && p.batCareer1 && Number.isFinite(p.batCareer1.h)) ? p.batCareer1.h : 0;
  const npbMlbTwoWayH = meikyuStats.batStatsH > 0
    ? (npbMlbH + meikyuStats.batStatsH)
    : ((isNpbOriginForUsJp && batCareerH > 0)
      ? ((npbMlbH > 0 && !(p && p.convertedFromPitcher)) ? Math.max(npbMlbH, batCareerH) : (npbMlbH + batCareerH))
      : npbMlbH);
  const hasTwoWayHistory = Boolean((p && (p.twoWayCareerYears || 0) >= 3) || (p && p.isTwoWay) || (p && p.batCareer1 && (p.batCareer1.h || 0) >= 100));
  const meikyukaiStd = hasNpbHistory && (npbMlbH >= 2000 || npbMlbW >= 200 || npbMlbSV >= 250);
  // 名球会特例枠（2019年新設：上原浩治100勝100S100H型、藤川球児200S+150H型、通算350H超＋タイトル型、二刀流特例枠）
  const meikyukaiSpecial = hasNpbHistory && !meikyukaiStd && (
    (npbMlbW >= 100 && npbMlbSV >= 100 && npbMlbHLD >= 100) ||
    (npbMlbSV >= 200 && npbMlbHLD >= 150) ||
    (npbMlbHLD >= 350 && meikyuStats.titles >= 2) ||
    (hasTwoWayHistory && ((npbMlbW >= 100 && npbMlbTwoWayH >= 1000) || totalUsJpWar >= 75))
  );
  const meikyukai = meikyukaiStd || meikyukaiSpecial;
  let npbInducted = false;
  let npbVotePct = 0;
  let npbNote = "";
  if (npbSeasons >= 5) {
    if (reliever) {
      // リリーフのNPB殿堂入りは史上4人（津田・佐々木・高津・岩瀬）の超狭き門
      const relAuto = npbMlbSV >= 350 || (npbMlbSV >= 250 && npbWar >= 25.0 && (lgStats.NPB.mvpCy >= 1 || lgStats.NPB.titles >= 3));
      if (relAuto) {
        npbInducted = true;
        npbVotePct = Math.round(Math.min(93.5, 78.0 + Math.max(0, npbMlbSV - 300) * 0.12 + lgStats.NPB.mvpCy * 3.5) * 10) / 10;
      } else if (npbMlbSV >= 250 || (npbMlbHLD >= 400 && lgStats.NPB.titles >= 2) || npbWar >= 22.0) {
        const relVoteRaw = 48.0
          + Math.max(0, npbMlbSV - 200) * 0.14
          + Math.max(0, npbMlbHLD - 250) * 0.08
          + Math.max(0, npbWar - 18.0) * 1.4
          + lgStats.NPB.mvpCy * 8.0
          + lgStats.NPB.titles * 2.2
          + (Math.random() * 10.0 - 5.0);
        npbVotePct = Math.round(Math.max(15.0, Math.min(84.5, relVoteRaw)) * 10) / 10;
        npbInducted = npbVotePct >= 75.0;
      }
    } else {
      const npbMlbHR = meikyuStats.hr;
      const definiteNpb = npbWar >= 58.0 || npbJaws >= 48.0 || totalUsJpWar >= 68.0 || npbMlbW >= 200;
      if (definiteNpb) {
        npbInducted = true;
        npbVotePct = Math.round(Math.min(96.5, 78.0 + Math.max(0, npbWar - 58.0) * 0.55 + Math.max(0, totalUsJpWar - 68.0) * 0.35 + lgStats.NPB.mvpCy * 3.0) * 10) / 10;
      } else if (npbWar >= 36.0 || npbMlbH >= 2000 || npbMlbHR >= 300 || totalUsJpWar >= 48.0) {
        // 2000安打・300本塁打帯でも落選が続出する現実のプレーヤー表彰（75%ライン）を再現
        const voteRaw = 32.0
          + Math.max(0, npbWar - 32.0) * 1.35
          + Math.max(0, npbJaws - 30.0) * 0.65
          + (npbMlbH >= 2000 ? 8.5 : 0)
          + (npbMlbHR >= 300 ? 6.5 : 0)
          + lgStats.NPB.mvpCy * 6.5
          + Math.min(12.0, lgStats.NPB.titles * 1.8)
          + (Math.random() * 10.0 - 5.0);
        npbVotePct = Math.round(Math.max(12.0, Math.min(86.0, voteRaw)) * 10) / 10;
        npbInducted = npbVotePct >= 75.0;
      }
    }
    if (npbInducted) {
      npbNote = `🏛️ NPB野球殿堂入り（得票率${npbVotePct.toFixed(1)}%）`;
    } else if (npbVotePct >= 40.0 || npbWar >= 34.0) {
      npbNote = npbVotePct > 0 ? `📋 NPB殿堂有力候補（最高得票率${npbVotePct.toFixed(1)}%・選外）` : "NPB殿堂有力候補";
    }
  }
  const npbHofEligible = npbInducted || (npbSeasons >= 5 && (npbWar >= 5.0 || npbVotePct > 0 || (lgStats.NPB && ((lgStats.NPB.sv || 0) >= 50 || (lgStats.NPB.h || 0) >= 300 || (lgStats.NPB.w || 0) >= 20))));
  const npbHof = { eligible: npbHofEligible, inducted: npbInducted, meikyukai, meikyukaiSpecial, votePct: npbVotePct, statusText: npbNote };

  // ③ KBO / CPBL レジェンド・殿堂認定
  const kboInducted = byLeague.KBO.seasons >= 8 && (reliever
    ? (byLeague.KBO.careerWAR >= 20.0 || lgStats.KBO.sv >= 280)
    : (byLeague.KBO.careerWAR >= 45.0 || byLeague.KBO.jaws >= 38.0));
  const cpblInducted = byLeague.CPBL.seasons >= 8 && (reliever
    ? (byLeague.CPBL.careerWAR >= 18.0 || lgStats.CPBL.sv >= 180)
    : (byLeague.CPBL.careerWAR >= 42.0 || byLeague.CPBL.jaws >= 36.0));

  const kboHof = { eligible: byLeague.KBO.seasons >= 8, inducted: kboInducted, statusText: kboInducted ? "🇰🇷 KBOレジェンド殿堂認定" : "" };
  const cpblHof = { eligible: byLeague.CPBL.seasons >= 8, inducted: cpblInducted, statusText: cpblInducted ? "🇹🇼 CPBLレジェンド殿堂認定" : "" };

  // ④ 球団別・永久欠番判定（NPBは球団史に残る超象徴のみ、MLBも殿堂・長期在籍級へ厳格化）
  const anyHallOfFame = mlbHof.inducted || npbHof.inducted || kboHof.inducted || cpblHof.inducted;
  const retiredNumbers = [];
  const fallbackUniformNum = (p && p.uniformNumber > 0 && p.uniformNumber < 100) ? p.uniformNumber : null;
  const resolveTeamUniformNumber = (targetTeam) => {
    const counts = new Map();
    let latestNum = null;
    hist.forEach(h => {
      if (!h) return;
      const hLg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
      if (hLg !== targetTeam.leagueMode) return;
      const sameKey = targetTeam.teamKey && h.teamKey && h.teamKey === targetTeam.teamKey;
      const sameName = targetTeam.teamName && h.teamName && h.teamName === targetTeam.teamName;
      if (!sameKey && !sameName) return;
      const u = Number(h.uniformNumber);
      if (Number.isFinite(u) && u > 0 && u < 100) {
        counts.set(u, (counts.get(u) || 0) + 1);
        latestNum = u;
      }
    });
    if (counts.size > 0) {
      let bestNum = latestNum;
      let bestCnt = -1;
      counts.forEach((cnt, num) => {
        if (cnt > bestCnt || (cnt === bestCnt && num === latestNum)) {
          bestCnt = cnt;
          bestNum = num;
        }
      });
      return bestNum;
    }
    const isCurrentTeam = p && (p.leagueMode === targetTeam.leagueMode) && (p.teamKey === targetTeam.teamKey);
    return isCurrentTeam ? fallbackUniformNum : null;
  };
  Object.values(total.byTeamWAR).forEach(t => {
    const isNpbTeam = t.leagueMode === "NPB";
    const cond1 = isNpbTeam
      ? (t.years >= 15 && (reliever ? (t.war >= 28.0 && t.saves >= 350) : (t.war >= 72.0)))
      : (t.years >= 10 && (reliever ? (t.war >= 20.0 && t.saves >= 250) : (t.war >= 50.0)));
    const cond2 = isNpbTeam
      ? (anyHallOfFame && t.years >= 12 && (reliever ? (t.war >= 24.0 && t.saves >= 300) : (t.war >= 60.0)))
      : (anyHallOfFame && t.years >= 8 && (reliever ? (t.war >= 18.0) : (t.war >= 38.0)));
    if (cond1 || cond2) {
      retiredNumbers.push({
        teamKey: t.teamKey,
        teamName: t.teamName,
        leagueMode: t.leagueMode,
        years: t.years,
        war: t.war,
        saves: t.saves,
        uniformNumber: resolveTeamUniformNumber(t)
      });
    }
  });
  retiredNumbers.sort((a, b) => b.war - a.war);

  // ⑤ キャリア総合評価ランク（SSS〜D）
  const scale = reliever ? 0.45 : 1.0;
  let grade = "D";
  let gradeLabel = "2軍・マイナー中心";
  if (total.careerWAR >= 80.0 * scale || total.jaws >= 68.0 * scale) {
    grade = "SSS"; gradeLabel = "球史の伝説";
  } else if (total.careerWAR >= 60.0 * scale || total.jaws >= 52.0 * scale) {
    grade = "SS"; gradeLabel = "野球殿堂級";
  } else if (total.careerWAR >= 40.0 * scale || total.jaws >= 36.0 * scale) {
    grade = "S"; gradeLabel = "球界の顔・名球会級";
  } else if (total.careerWAR >= 20.0 * scale) {
    grade = "A"; gradeLabel = "球団を支えた主力";
  } else if (total.careerWAR >= 5.0 * scale) {
    grade = "B"; gradeLabel = "1軍定着・バイプレーヤー";
  } else if (total.careerWAR >= 0.0 && Boolean(p && p.career1 && ((p.career1.g || 0) > 0 || (p.career1.ipOuts || 0) > 0))) {
    grade = "C"; gradeLabel = "1軍出場・プロ経験者";
  }

  return {
    total,
    byLeague,
    isPrimaryReliever: reliever,
    mlbHof,
    npbHof,
    kboHof,
    cpblHof,
    retiredNumbers,
    grade,
    gradeLabel
  };
}

function getWeaknessPotentialCap(p, statKey, options = {}) {
  const baseCap = typeof options.baseCap === "number" ? options.baseCap : 100;
  const allowAwakening = Boolean(options.allowAwakening);
  if (!p || !statKey) return baseCap;
  const wKey = p.weaknessKey || "none";
  if (!wKey || wKey === "none" || typeof weaknessData === "undefined") return baseCap;
  const isP = Boolean(p.isPitcher);
  const wData = weaknessData[wKey];
  if (!wData || (wData.isPitcher !== null && wData.isPitcher !== isP)) return baseCap;
  const wModVal = (wData.initMod && typeof wData.initMod[statKey] === "number") ? wData.initMod[statKey] : 0;
  if (wModVal >= 0) return baseCap;
  const physicalWeakKeys = new Set(["speed", "power", "velocity", "stamina", "recovery", "defense"]);
  const isPhysWeak = physicalWeakKeys.has(statKey);
  const isGenius = Boolean(p.isGenius);
  let weakCap = 100;
  if (wModVal <= -8) {
    weakCap = isPhysWeak ? (isGenius ? 56 : 48) : (isGenius ? 72 : 62);
  } else {
    weakCap = isPhysWeak ? (isGenius ? 62 : 54) : (isGenius ? 76 : 66);
  }
  if (allowAwakening) {
    weakCap += isPhysWeak ? 4 : 8;
  }
  const curPot = (p.potentials && typeof p.potentials[statKey] === "number") ? p.potentials[statKey] : 0;
  return Math.min(baseCap, Math.max(weakCap, curPot));
}

function recordMidSeasonTransferStint(oldTeamKey, oldLeagueMode, reasonLabel = "途中移籍") {
  if (!player) return;
  if (!Array.isArray(player.currentSeasonStints)) player.currentSeasonStints = [];
  const stint1 = diffStatObjects(player.current1, player.stintBase1);
  const stint2 = diffStatObjects(player.current2, player.stintBase2);
  const hasTwoWayStint = Boolean(
    isTwoWayActive(player)
    || (player.batCurrent1 && (player.batCurrent1.g || 0) > 0)
    || (player.batCurrent2 && (player.batCurrent2.g || 0) > 0)
  );
  const batStint1 = hasTwoWayStint && player.batCurrent1 ? diffStatObjects(player.batCurrent1, player.batStintBase1) : null;
  const batStint2 = hasTwoWayStint && player.batCurrent2 ? diffStatObjects(player.batCurrent2, player.batStintBase2) : null;
  if (hasStintActivity(stint1, stint2) || (hasTwoWayStint && hasStintActivity(batStint1, batStint2))) {
    const resolvedLeague = oldLeagueMode || player.leagueMode || "NPB";
    const resolvedTeamKey = oldTeamKey || player.teamKey;
    const warInput = { leagueMode: resolvedLeague, teamKey: resolvedTeamKey, posName: player.posName, posKey: player.posKey, stats1: stint1 };
    if (hasTwoWayStint && batStint1) {
      warInput.batStats1 = batStint1;
      warInput.batPosKey = player.batPosKey || "DH";
      warInput.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
    }
    const stintWarInfo = calculateHistoryRecordWAR(warInput, player);
    const stint2ByLevel = resolvedLeague === "MLB"
      ? diffMinorByLevelMap(ensureMlbMinorByLevelMap(player), player.stintBase2ByLevel, Boolean(player.isPitcher))
      : null;
    const stintMinorLabel = stint2ByLevel ? buildMinorLevelLabelFromMap(stint2ByLevel) : "";
    const stintContractStatus = (resolvedLeague === "NPB" || resolvedLeague === "CPBL")
      ? (player.isIkusei
        ? "ikusei"
        : (player._promotedFromIkuseiCalendarYear === player.calendarYear ? "ikusei_promoted" : "shihaika"))
      : "shihaika";
    const stintEntry = {
      year: player.calendarYear,
      age: player.age,
      teamKey: resolvedTeamKey,
      teamName: getTeamInfo(resolvedTeamKey).name,
      leagueMode: resolvedLeague,
      uniformNumber: player.uniformNumber ?? null,
      contractStatus: stintContractStatus,
      posName: player.posName,
      posKey: player.posKey,
      lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
      minorLevelLabel: stintMinorLabel,
      stats2ByLevel: stint2ByLevel,
      salary: player.salary,
      ovr: typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null,
      stats1: stint1,
      stats2: stint2,
      war: stintWarInfo ? stintWarInfo.war : null,
      batWar: stintWarInfo ? stintWarInfo.batWar : null,
      pitWar: stintWarInfo ? stintWarInfo.pitWar : null,
      isMidSeasonStint: true,
      stintNote: reasonLabel
    };
    if (hasTwoWayStint) {
      stintEntry.isTwoWaySeason = Boolean(isTwoWayActive(player));
      stintEntry.batStats1 = batStint1;
      stintEntry.batStats2 = batStint2;
      stintEntry.batOvr = typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(player) : 0;
      stintEntry.batPosKey = player.batPosKey || "DH";
      stintEntry.batStatsSnapshot = player.batStats ? { ...player.batStats } : null;
    }
    player.currentSeasonStints.push(stintEntry);
  }
  player.stintBase1 = player.current1 ? JSON.parse(JSON.stringify(player.current1)) : null;
  player.stintBase2 = player.current2 ? JSON.parse(JSON.stringify(player.current2)) : null;
  player.stintBase2ByLevel = player.current2ByLevel ? JSON.parse(JSON.stringify(player.current2ByLevel)) : null;
  if (hasTwoWayStint) {
    player.batStintBase1 = player.batCurrent1 ? JSON.parse(JSON.stringify(player.batCurrent1)) : null;
    player.batStintBase2 = player.batCurrent2 ? JSON.parse(JSON.stringify(player.batCurrent2)) : null;
  }
}

function createStatObject(isPitcher = false) {
  if (isPitcher) {
    return {
      teamG: 0, g: 0, gs: 0, cg: 0, sho: 0, qs: 0, noHitters: 0, perfectGames: 0,
      gCloser: 0, gSetup: 0, gMiddle: 0, gMopup: 0,
      w: 0, l: 0, hld: 0, sv: 0,
      ipOuts: 0, h: 0, hr: 0, bb: 0, hbp: 0, so: 0, r: 0, er: 0
    };
  }
  return {
    teamG: 0, g: 0, ab: 0, h: 0, double: 0, triple: 0, hr: 0, rbi: 0,
    bb: 0, hbp: 0, so: 0, gdp: 0, sf: 0, tb: 0, sb: 0, batterCs: 0,
    rispAb: 0, rispH: 0, e: 0, uzr: 0, sba: 0, cs: 0,
    dhG: 0,
    gC: 0, g1B: 0, g2B: 0, g3B: 0, gSS: 0, gOF: 0, gPH: 0
  };
}

// ============================================================================
// 二刀流・投手→野手転向 データ基盤・正規化・裏打撃素質生成ヘルパー（Phase 1）
// ============================================================================
const TWO_WAY_STATUS_VALUES = [
  "NONE",
  "ACTIVE",
  "PAUSED_PITCH_ONLY",
  "PAUSED_BAT_ONLY",
  "CONVERTED_BATTER",
  "CONVERTED_PITCHER",
  "ENDED_PITCHER_ONLY"
];

const TWO_WAY_ORIGIN_VALUES = [
  "NONE",
  "CREATION",
  "MID_CAREER_PETITION"
];

const TWO_WAY_BAT_STAT_KEYS = ["contact", "power", "eye", "speed", "arm", "defense"];

function isTwoWayActive(p = player) {
  return Boolean(p && p.isTwoWay && p.twoWayStatus === "ACTIVE");
}

function createEmptyTwoWayState() {
  return {
    isTwoWay: false,
    twoWayStatus: "NONE",
    twoWayOrigin: "NONE",
    twoWayStartYear: null,
    twoWayCareerYears: 0,
    twoWayDhOnlyGamesLeft: 0,
    batStats: null,
    batPotentials: null,
    batGrowthRates: null,
    batTypeKey: null,
    batPosKey: "DH",
    batCurrent1: null,
    batCurrent2: null,
    batCareer1: null,
    batCareer2: null,
    batCareerPS: null,
    batCareerWBC: null,
    convertedFromPitcher: false,
    convertYear: null,
    convertAge: null,
    convertOriginPitcherRole: null,
    pitcherCareerPSBeforeConvert: null,
    pitcherCareerWBCBeforeConvert: null,
    twoWayPetitionCooldownUntilYear: 0,
    convertOfferCooldownUntilYear: 0,
    hiddenBatterProfile: null
  };
}

function _isValidHiddenBatterProfile(prof) {
  if (!prof || typeof prof !== "object" || Array.isArray(prof)) return false;
  if (!["S", "A", "B", "C", "D"].includes(prof.tier)) return false;
  if (!prof.baseStats || typeof prof.baseStats !== "object" || Array.isArray(prof.baseStats)) return false;
  if (!prof.potentials || typeof prof.potentials !== "object" || Array.isArray(prof.potentials)) return false;
  for (let i = 0; i < TWO_WAY_BAT_STAT_KEYS.length; i++) {
    const k = TWO_WAY_BAT_STAT_KEYS[i];
    if (typeof prof.baseStats[k] !== "number" || !Number.isFinite(prof.baseStats[k])) return false;
    if (typeof prof.potentials[k] !== "number" || !Number.isFinite(prof.potentials[k])) return false;
  }
  return true;
}

function generateHiddenBatterProfile(p) {
  if (!p || !p.isPitcher) return null;
  if (_isValidHiddenBatterProfile(p.hiddenBatterProfile)) {
    return p.hiddenBatterProfile;
  }

  const clampNum = (v, min, max) => Math.max(min, Math.min(max, v));
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const isGenius = Boolean(p.isGenius);
  const rankTier = p.hiddenRankTier || "";
  let sProb = isGenius ? 4.5 : 1.5;
  if (rankTier === "S" || rankTier === "SS") sProb += 1.0;
  const aProb = isGenius ? 12.0 : 6.5;
  const bProb = 17.0;
  const cProb = 30.0;

  const roll = Math.random() * 100;
  let tier = "D";
  if (roll < sProb) tier = "S";
  else if (roll < sProb + aProb) tier = "A";
  else if (roll < sProb + aProb + bProb) tier = "B";
  else if (roll < sProb + aProb + bProb + cProb) tier = "C";

  const tierRanges = {
    S: { baseMin: 46, baseMax: 62, potMin: 72, potMax: 90 },
    A: { baseMin: 38, baseMax: 54, potMin: 62, potMax: 78 },
    B: { baseMin: 32, baseMax: 46, potMin: 52, potMax: 66 },
    C: { baseMin: 26, baseMax: 38, potMin: 42, potMax: 56 },
    D: { baseMin: 18, baseMax: 30, potMin: 30, potMax: 44 }
  };
  const cfg = tierRanges[tier];

  const typeCandidates = ["slugger", "average", "speedster", "balanced"];
  const seedType = typeCandidates[randInt(0, typeCandidates.length - 1)];
  const typeBias = {
    slugger:   { contact: -2, power: 5,  eye: 1,  speed: -3 },
    average:   { contact: 5,  power: -2, eye: 4,  speed: 1  },
    speedster: { contact: 2,  power: -4, eye: 1,  speed: 6  },
    balanced:  { contact: 1,  power: 1,  eye: 1,  speed: 1  }
  }[seedType];

  const baseStats = {};
  const potentials = {};
  ["contact", "power", "eye", "speed"].forEach(k => {
    const bBias = typeBias[k] || 0;
    const baseVal = clampNum(randInt(cfg.baseMin, cfg.baseMax) + Math.round(bBias * 0.6), cfg.baseMin, cfg.baseMax);
    const rawPot = clampNum(randInt(cfg.potMin, cfg.potMax) + bBias, cfg.potMin, cfg.potMax);
    baseStats[k] = baseVal;
    potentials[k] = Math.max(baseVal + 4, rawPot);
  });

  const pitVel = (p.stats && typeof p.stats.velocity === "number" && Number.isFinite(p.stats.velocity))
    ? p.stats.velocity
    : 45;
  const pitPotVel = (p.potentials && typeof p.potentials.velocity === "number" && Number.isFinite(p.potentials.velocity))
    ? Math.max(pitVel, p.potentials.velocity)
    : Math.max(pitVel, 60);
  const armBase = clampNum(Math.round(pitVel * 0.92 + 8), 45, 92);
  const armPot = clampNum(Math.max(armBase + randInt(2, 8), Math.round(pitPotVel * 0.92 + 10)), 50, 98);
  baseStats.arm = armBase;
  potentials.arm = Math.max(armBase, armPot);

  const pitDef = (p.stats && typeof p.stats.defense === "number" && Number.isFinite(p.stats.defense))
    ? p.stats.defense
    : 40;
  const pitPotDef = (p.potentials && typeof p.potentials.defense === "number" && Number.isFinite(p.potentials.defense))
    ? Math.max(pitDef, p.potentials.defense)
    : Math.max(pitDef, 52);
  const defBase = clampNum(Math.round(pitDef * 0.55 + randInt(cfg.baseMin, cfg.baseMax) * 0.45), 18, 78);
  const defPot = clampNum(Math.max(defBase + randInt(6, 14), Math.round(pitPotDef * 0.55 + randInt(cfg.potMin, cfg.potMax) * 0.45)), 30, 92);
  baseStats.defense = defBase;
  potentials.defense = Math.max(defBase, defPot);

  let batTypeKey = "balanced";
  if (potentials.power >= potentials.contact + 3 && potentials.power >= potentials.speed + 2) {
    batTypeKey = "slugger";
  } else if (potentials.speed >= potentials.power + 4 && potentials.speed >= potentials.contact) {
    batTypeKey = "speedster";
  } else if ((potentials.contact + potentials.eye) / 2 >= potentials.power + 2) {
    batTypeKey = "average";
  }

  let preferredPosKey = "OF";
  const isLeftThrow = p.throws === "L";
  if (potentials.speed >= 62 || potentials.speed >= potentials.power + 4) {
    preferredPosKey = "OF";
  } else if (!isLeftThrow && potentials.arm >= 72 && potentials.defense >= 48 && Math.random() < 0.55) {
    preferredPosKey = "3B";
  } else if (potentials.power >= potentials.speed + 5 && potentials.speed < 56) {
    preferredPosKey = Math.random() < 0.65 ? "1B" : "OF";
  } else if (!isLeftThrow && potentials.arm >= 68 && Math.random() < 0.35) {
    preferredPosKey = "3B";
  } else {
    preferredPosKey = "OF";
  }

  return {
    tier,
    revealed: false,
    preferredPosKey,
    batTypeKey,
    baseStats,
    potentials
  };
}

function normalizeTwoWayAndConvertFields(p) {
  if (!p || typeof p !== "object") return p;
  const defaults = createEmptyTwoWayState();

  if (typeof p.isTwoWay !== "boolean") p.isTwoWay = defaults.isTwoWay;
  if (typeof p.twoWayStatus !== "string" || !TWO_WAY_STATUS_VALUES.includes(p.twoWayStatus)) {
    p.twoWayStatus = defaults.twoWayStatus;
  }
  if (typeof p.twoWayOrigin !== "string" || !TWO_WAY_ORIGIN_VALUES.includes(p.twoWayOrigin)) {
    p.twoWayOrigin = defaults.twoWayOrigin;
  }
  if (typeof p.twoWayStartYear !== "number" || !Number.isFinite(p.twoWayStartYear)) {
    p.twoWayStartYear = defaults.twoWayStartYear;
  }
  if (typeof p.twoWayCareerYears !== "number" || !Number.isFinite(p.twoWayCareerYears) || p.twoWayCareerYears < 0) {
    p.twoWayCareerYears = defaults.twoWayCareerYears;
  } else {
    p.twoWayCareerYears = Math.floor(p.twoWayCareerYears);
  }
  if (typeof p.twoWayDhOnlyGamesLeft !== "number" || !Number.isFinite(p.twoWayDhOnlyGamesLeft) || p.twoWayDhOnlyGamesLeft < 0) {
    p.twoWayDhOnlyGamesLeft = defaults.twoWayDhOnlyGamesLeft;
  } else {
    p.twoWayDhOnlyGamesLeft = Math.floor(p.twoWayDhOnlyGamesLeft);
  }

  if (!p.batStats || typeof p.batStats !== "object" || Array.isArray(p.batStats)) p.batStats = null;
  if (!p.batPotentials || typeof p.batPotentials !== "object" || Array.isArray(p.batPotentials)) p.batPotentials = null;
  if (!p.batGrowthRates || typeof p.batGrowthRates !== "object" || Array.isArray(p.batGrowthRates)) p.batGrowthRates = null;
  if (typeof p.batTypeKey !== "string" || !p.batTypeKey) p.batTypeKey = defaults.batTypeKey;
  if (typeof p.batPosKey !== "string" || !p.batPosKey) p.batPosKey = defaults.batPosKey;

  if (!p.batCurrent1 || typeof p.batCurrent1 !== "object" || Array.isArray(p.batCurrent1)) p.batCurrent1 = null;
  if (!p.batCurrent2 || typeof p.batCurrent2 !== "object" || Array.isArray(p.batCurrent2)) p.batCurrent2 = null;
  if (!p.batCareer1 || typeof p.batCareer1 !== "object" || Array.isArray(p.batCareer1)) p.batCareer1 = null;
  if (!p.batCareer2 || typeof p.batCareer2 !== "object" || Array.isArray(p.batCareer2)) p.batCareer2 = null;
  if (!p.batCareerPS || typeof p.batCareerPS !== "object" || Array.isArray(p.batCareerPS)) p.batCareerPS = null;
  if (!p.batCareerWBC || typeof p.batCareerWBC !== "object" || Array.isArray(p.batCareerWBC)) p.batCareerWBC = null;

  if (typeof p.convertedFromPitcher !== "boolean") p.convertedFromPitcher = defaults.convertedFromPitcher;
  if (typeof p.convertYear !== "number" || !Number.isFinite(p.convertYear)) p.convertYear = defaults.convertYear;
  if (typeof p.convertAge !== "number" || !Number.isFinite(p.convertAge)) p.convertAge = defaults.convertAge;
  if (typeof p.convertOriginPitcherRole !== "string" || !p.convertOriginPitcherRole) {
    p.convertOriginPitcherRole = defaults.convertOriginPitcherRole;
  }
  if (!p.pitcherCareerPSBeforeConvert || typeof p.pitcherCareerPSBeforeConvert !== "object" || Array.isArray(p.pitcherCareerPSBeforeConvert)) {
    p.pitcherCareerPSBeforeConvert = null;
  }
  if (!p.pitcherCareerWBCBeforeConvert || typeof p.pitcherCareerWBCBeforeConvert !== "object" || Array.isArray(p.pitcherCareerWBCBeforeConvert)) {
    p.pitcherCareerWBCBeforeConvert = null;
  }

  if (typeof p.twoWayPetitionCooldownUntilYear !== "number" || !Number.isFinite(p.twoWayPetitionCooldownUntilYear) || p.twoWayPetitionCooldownUntilYear < 0) {
    p.twoWayPetitionCooldownUntilYear = defaults.twoWayPetitionCooldownUntilYear;
  }
  if (typeof p.convertOfferCooldownUntilYear !== "number" || !Number.isFinite(p.convertOfferCooldownUntilYear) || p.convertOfferCooldownUntilYear < 0) {
    p.convertOfferCooldownUntilYear = defaults.convertOfferCooldownUntilYear;
  }

  if (p.hiddenBatterProfile !== null && !_isValidHiddenBatterProfile(p.hiddenBatterProfile)) {
    p.hiddenBatterProfile = null;
  } else if (p.hiddenBatterProfile) {
    if (typeof p.hiddenBatterProfile.revealed !== "boolean") {
      p.hiddenBatterProfile.revealed = false;
    }
    if (!["OF", "1B", "3B"].includes(p.hiddenBatterProfile.preferredPosKey)) {
      p.hiddenBatterProfile.preferredPosKey = "OF";
    }
    if (!["slugger", "average", "speedster", "balanced"].includes(p.hiddenBatterProfile.batTypeKey)) {
      p.hiddenBatterProfile.batTypeKey = "balanced";
    }
  }

  if (p.isPitcher && !p.convertedFromPitcher && !p.hiddenBatterProfile) {
    p.hiddenBatterProfile = generateHiddenBatterProfile(p);
  }

  if (p.isTwoWay) {
    const fallbackBase = (p.hiddenBatterProfile && p.hiddenBatterProfile.baseStats)
      ? p.hiddenBatterProfile.baseStats
      : { contact: 40, power: 40, eye: 40, speed: 40, arm: 55, defense: 40 };
    const fallbackPot = (p.hiddenBatterProfile && p.hiddenBatterProfile.potentials)
      ? p.hiddenBatterProfile.potentials
      : { contact: 60, power: 60, eye: 60, speed: 60, arm: 70, defense: 60 };

    if (!p.batStats) {
      p.batStats = { ...fallbackBase };
    } else {
      TWO_WAY_BAT_STAT_KEYS.forEach(k => {
        if (typeof p.batStats[k] !== "number" || !Number.isFinite(p.batStats[k])) {
          p.batStats[k] = fallbackBase[k];
        }
      });
    }
    if (!p.batPotentials) {
      p.batPotentials = { ...fallbackPot };
    } else {
      TWO_WAY_BAT_STAT_KEYS.forEach(k => {
        if (typeof p.batPotentials[k] !== "number" || !Number.isFinite(p.batPotentials[k])) {
          p.batPotentials[k] = fallbackPot[k];
        }
      });
    }
    if (!p.batGrowthRates) {
      p.batGrowthRates = { contact: 1.0, power: 1.0, eye: 1.0, speed: 1.0, arm: 1.0, defense: 1.0 };
    }
    if (!p.batCurrent1) p.batCurrent1 = createStatObject(false);
    if (!p.batCurrent2) p.batCurrent2 = createStatObject(false);
    if (!p.batCareer1) p.batCareer1 = createStatObject(false);
    if (!p.batCareer2) p.batCareer2 = createStatObject(false);
    if (!p.batCareerPS) p.batCareerPS = createStatObject(false);
    if (!p.batCareerWBC) p.batCareerWBC = createStatObject(false);
  }

  return p;
}

function getTwoWayBatOvr(p = player) {
  if (!p || !p.batStats || typeof p.batStats !== "object") return 0;
  const keys = typeof getStatKeys === "function"
    ? getStatKeys(false)
    : TWO_WAY_BAT_STAT_KEYS;
  if (!Array.isArray(keys) || keys.length === 0) return 0;
  return Math.round(keys.reduce((acc, k) => acc + (Number(p.batStats[k]) || 0), 0) / keys.length);
}

function getEffectivePlayerOvr(p = player) {
  const baseOvr = typeof getPlayerOvr === "function" ? getPlayerOvr(p) : 0;
  if (typeof isTwoWayActive === "function" && isTwoWayActive(p)) {
    return Math.max(baseOvr, getTwoWayBatOvr(p));
  }
  return baseOvr;
}

function getTwoWayBatSeasonMetrics(p = player, batStats = null) {
  const s = batStats || (p && p.batCurrent1) || {};
  const g = s.g || 0;
  const ab = s.ab || 0;
  const pa = ab + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
  const h = s.h || 0;
  const hr = s.hr || 0;
  const rbi = s.rbi || 0;
  const sb = s.sb || 0;
  const ops = (pa > 0 && typeof calcRates === "function") ? (parseFloat(calcRates(s).ops) || 0) : 0;
  const batOvr = getTwoWayBatOvr(p);
  return { g, ab, pa, h, hr, rbi, sb, ops, batOvr };
}

function activateMidCareerTwoWay(p = player, opts = {}) {
  if (!p || typeof p !== "object") return false;
  if (!p.hiddenBatterProfile && typeof generateHiddenBatterProfile === "function") {
    p.hiddenBatterProfile = generateHiddenBatterProfile(p);
  }
  const prof = p.hiddenBatterProfile || {
    tier: "B",
    revealed: true,
    preferredPosKey: "OF",
    batTypeKey: "balanced",
    baseStats: { contact: 42, power: 42, eye: 40, speed: 44, arm: 60, defense: 42 },
    potentials: { contact: 62, power: 62, eye: 60, speed: 62, arm: 72, defense: 62 }
  };
  p.hiddenBatterProfile = prof;

  p.isTwoWay = true;
  p.twoWayStatus = "ACTIVE";
  p.twoWayOrigin = (opts && opts.origin) || "MID_CAREER_PETITION";
  p.twoWayStartYear = p.calendarYear || 2026;
  p.batStats = { ...prof.baseStats };
  p.batPotentials = { ...prof.potentials };
  p.batTypeKey = prof.batTypeKey || "balanced";
  p.batPosKey = prof.preferredPosKey || "OF";
  p.hiddenBatterProfile.revealed = true;

  if (!p.batCurrent1) p.batCurrent1 = createStatObject(false);
  if (!p.batCurrent2) p.batCurrent2 = createStatObject(false);
  if (!p.batCareer1) p.batCareer1 = createStatObject(false);
  if (!p.batCareer2) p.batCareer2 = createStatObject(false);
  if (!p.batCareerPS) p.batCareerPS = createStatObject(false);
  if (!p.batCareerWBC) p.batCareerWBC = createStatObject(false);

  normalizeTwoWayAndConvertFields(p);
  return true;
}

function convertPitcherToBatter(p = player, opts = {}) {
  if (!p || typeof p !== "object") return false;

  const prevRole = p.pitcherRole || p.posKey || "SP";
  const wasTwoWay = Boolean(p.isTwoWay);

  // 転向前の投手通算成績をディープコピーで退避（シーズン中転向時は未加算分も合算）
  const savedPitCar1 = p.career1 ? JSON.parse(JSON.stringify(p.career1)) : createStatObject(true);
  const savedPitCar2 = p.career2 ? JSON.parse(JSON.stringify(p.career2)) : createStatObject(true);
  if (p.isPitcher && !p._inOffseasonWrap) {
    if (p.current1 && ((p.current1.g || 0) > 0 || (p.current1.ipOuts || 0) > 0)) {
      Object.keys(p.current1).forEach(k => {
        if (typeof p.current1[k] === "number") {
          savedPitCar1[k] = (savedPitCar1[k] || 0) + p.current1[k];
        }
      });
    }
    if (p.current2 && ((p.current2.g || 0) > 0 || (p.current2.ipOuts || 0) > 0)) {
      Object.keys(p.current2).forEach(k => {
        if (typeof p.current2[k] === "number") {
          savedPitCar2[k] = (savedPitCar2[k] || 0) + p.current2[k];
        }
      });
    }
  }
  p.pitcherCareer1BeforeConvert = savedPitCar1;
  p.pitcherCareer2BeforeConvert = savedPitCar2;
  p.pitcherCareerPSBeforeConvert = p.careerPS ? { ...p.careerPS } : createStatObject(true);
  p.pitcherCareerWBCBeforeConvert = p.careerWBC ? { ...p.careerWBC } : createStatObject(true);

  // 打撃能力の引き継ぎ（二刀流経由なら batStats/batPotentials、純投手なら hiddenBatterProfile）
  if (p.batStats && p.batPotentials) {
    p.stats = { ...p.batStats };
    p.potentials = { ...p.batPotentials };
    if (p.hiddenBatterProfile) {
      p.hiddenBatterProfile.revealed = true;
    }
  } else {
    if (!p.hiddenBatterProfile && typeof generateHiddenBatterProfile === "function") {
      p.hiddenBatterProfile = generateHiddenBatterProfile(p);
    }
    const prof = p.hiddenBatterProfile;
    if (prof && prof.baseStats && prof.potentials) {
      prof.revealed = true;
      p.stats = { ...prof.baseStats };
      p.potentials = { ...prof.potentials };
    } else {
      p.stats = { contact: 36, power: 36, eye: 36, speed: 40, arm: 58, defense: 38 };
      p.potentials = { contact: 54, power: 54, eye: 54, speed: 56, arm: 68, defense: 54 };
    }
  }

  // 守備位置の決定
  const rawTargetPosKey = (opts && (opts.posKey || opts.targetPosKey))
    || (wasTwoWay && p.batPosKey && p.batPosKey !== "DH" ? p.batPosKey : null)
    || (p.hiddenBatterProfile && p.hiddenBatterProfile.preferredPosKey)
    || "OF";
  const resolvedPosData = (typeof posData !== "undefined" && posData[rawTargetPosKey] && !posData[rawTargetPosKey].isPitcher)
    ? posData[rawTargetPosKey]
    : null;
  if (resolvedPosData) {
    p.posKey = rawTargetPosKey;
    p.posName = resolvedPosData.name;
    p.posUzrAdj = resolvedPosData.uzrAdj;
  } else {
    p.posKey = "OF";
    p.posName = (typeof posData !== "undefined" && posData.OF) ? posData.OF.name : "外野手";
    p.posUzrAdj = (typeof posData !== "undefined" && posData.OF) ? posData.OF.uzrAdj : -5.0;
  }

  // 状態フラグの更新
  p.isPitcher = false;
  p.pitcherRole = null;
  p.isTwoWay = false;
  p.twoWayStatus = "CONVERTED_BATTER";
  p.convertedFromPitcher = true;
  p.convertAge = (opts && typeof opts.convertAge === "number" && opts.convertAge > 0) ? opts.convertAge : (p.age || 23);
  p.convertYear = (opts && typeof opts.convertYear === "number" && opts.convertYear > 0) ? opts.convertYear : (p.calendarYear || 2026);
  p.convertOriginPitcherRole = prevRole;

  p.current1 = createStatObject(false);
  p.current2 = createStatObject(false);
  p.career1 = p.batCareer1 ? { ...p.batCareer1 } : createStatObject(false);
  p.career2 = p.batCareer2 ? { ...p.batCareer2 } : createStatObject(false);
  p.careerPS = p.batCareerPS ? { ...p.batCareerPS } : createStatObject(false);
  p.careerWBC = p.batCareerWBC ? { ...p.batCareerWBC } : createStatObject(false);
  p.subPositions = [];

  // 野手タイプ（typeData 実キーへ安全マッピング）
  const rawBatType = p.batTypeKey || (p.hiddenBatterProfile && p.hiddenBatterProfile.batTypeKey) || "balanced";
  const batTypeMap = {
    slugger: "slugger",
    average: "contact",
    speedster: "speedstar",
    balanced: "allRounder"
  };
  let resolvedTypeKey = "allRounder";
  if (typeof typeData !== "undefined" && typeData[rawBatType]) {
    resolvedTypeKey = rawBatType;
  } else if (batTypeMap[rawBatType] && (typeof typeData === "undefined" || typeData[batTypeMap[rawBatType]])) {
    resolvedTypeKey = batTypeMap[rawBatType];
  }
  p.typeKey = resolvedTypeKey;
  p.type = (typeof typeData !== "undefined" && typeData[resolvedTypeKey])
    ? typeData[resolvedTypeKey].name
    : "バランス型";

  if (typeof typeData !== "undefined" && typeData[resolvedTypeKey] && typeData[resolvedTypeKey].growth) {
    p.growthRates = { ...typeData[resolvedTypeKey].growth };
  } else {
    p.growthRates = { contact: 2.4, power: 2.4, eye: 2.4, speed: 1.2, defense: 2.4, arm: 1.2 };
  }

  if (typeof generateDeclineProfile === "function") {
    p.declineProfile = generateDeclineProfile(false);
  }

  // 投手専用弱点のクリア
  if (p.weaknessKey && typeof weaknessData !== "undefined" && weaknessData[p.weaknessKey] && weaknessData[p.weaknessKey].isPitcher === true) {
    p.weaknessKey = null;
    p.weaknessName = null;
  }

  if (p.current2ByLevel && typeof ensureMlbMinorByLevelMap === "function") {
    p.current2ByLevel = null;
    ensureMlbMinorByLevelMap(p);
  }
  if ((p.rehabGamesLeft || 0) > 0) {
    p.rehabStartStats = { g: 0, ab: 0, h: 0, bb: 0, hbp: 0, sf: 0, tb: 0, hr: 0 };
  }

  normalizeTwoWayAndConvertFields(p);
  return true;
}

function calcPitchSpeedKmh(velocityVal, p = (typeof player !== "undefined" ? player : null)) {
  let kmh = 125 + Math.round((velocityVal || 0) * 0.4);
  if (p && p.isPitcher) {
    if (p.throws === "L") kmh -= 1;
    const pf = p.pitchForm || "THREE_QUARTER";
    if (pf === "OVER") kmh += 2;
    else if (pf === "SIDE") kmh -= 3;
    else if (pf === "UNDER") kmh -= 8;
  }
  if (typeof getEraEffectiveRules === "function") {
    const eraRules = getEraEffectiveRules(p);
    if (eraRules && eraRules.velDisplayOffset) {
      kmh += eraRules.velDisplayOffset;
    }
  }
  return Math.max(110, kmh);
}
// ============================================================================
// Ver 5.00 時代エンジン コアヘルパー
// ============================================================================
function _lerpEraTable(year, table) {
  const yr = Number(year) || 2026;
  if (yr <= table[0][0]) return table[0][1];
  const last = table[table.length - 1];
  if (yr >= last[0]) return last[1];
  for (let i = 0; i < table.length - 1; i++) {
    const [y0, v0] = table[i];
    const [y1, v1] = table[i + 1];
    if (yr >= y0 && yr <= y1) {
      const t = (yr - y0) / (y1 - y0);
      return v0 + (v1 - v0) * t;
    }
  }
  return last[1];
}

function getActiveEraPreset(p = (typeof player !== "undefined" ? player : null)) {
  const presets = (typeof ERA_PRESETS !== "undefined" && ERA_PRESETS) ? ERA_PRESETS : null;
  if (!presets) {
    return {
      id: "MODERN_2026", startYear: 2027, label: "現代NPB（2026年〜・標準）", shortLabel: "2026現代",
      dynamicHistory: false, useHistoricalSalary: false, useHistoricalGames: false,
      ballEnvBias: 0, soMult: 1.0, sbMult: 1.0, velDisplayOffset: 0, spWorkloadMult: 1.0
    };
  }
  const id = (p && p.eraId && presets[p.eraId]) ? p.eraId : "MODERN_2026";
  return presets[id];
}

function getHistoricalSalaryScale(year = null, p = (typeof player !== "undefined" ? player : null)) {
  const preset = getActiveEraPreset(p);
  if (!preset.useHistoricalSalary) return 1.0;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const scaleTable = [
    [1958, 0.04],
    [1965, 0.06],
    [1975, 0.10],
    [1985, 0.16],
    [1990, 0.28],
    [1994, 0.42],
    [2000, 0.72],
    [2011, 0.78],
    [2020, 0.86],
    [2026, 1.00],
    [2040, 1.50],
    [2060, 1.85]
  ];
  return Number(_lerpEraTable(yr, scaleTable).toFixed(4));
}

function getHistoricalMlbSalaryScale(year = null, p = (typeof player !== "undefined" ? player : null)) {
  const preset = getActiveEraPreset(p);
  if (!preset || !preset.useHistoricalSalary) return 1.0;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const mlbScaleTable = [
    [1958, 0.03],
    [1975, 0.06],
    [1985, 0.12],
    [1990, 0.18],
    [1995, 0.24],
    [2001, 0.38],
    [2005, 0.48],
    [2010, 0.60],
    [2015, 0.74],
    [2020, 0.85],
    [2026, 1.00],
    [2040, 1.45],
    [2060, 1.75]
  ];
  return Number(_lerpEraTable(yr, mlbScaleTable).toFixed(4));
}


function getEraDynastyShift(teamKey, year = null, p = (typeof player !== "undefined" ? player : null)) {
  const preset = getActiveEraPreset(p);
  if (!preset || !preset.useHistoricalRules) return 0;
  if (typeof ERA_TEAM_DYNASTY_WINDOWS === "undefined") return 0;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  let shift = 0;
  for (let i = 0; i < ERA_TEAM_DYNASTY_WINDOWS.length; i++) {
    const w = ERA_TEAM_DYNASTY_WINDOWS[i];
    if (w.teamKey === teamKey && yr >= w.minYear && yr <= w.maxYear) {
      shift = Math.max(shift, w.shift);
    }
  }
  return shift;
}

function getActiveDynastyRivalLabel(leagueCode, excludeTeamKey, year = null, p = (typeof player !== "undefined" ? player : null)) {
  const preset = getActiveEraPreset(p);
  if (!preset || !preset.useHistoricalRules) return "";
  if (typeof ERA_TEAM_DYNASTY_WINDOWS === "undefined" || typeof teamsData === "undefined") return "";
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  for (let i = 0; i < ERA_TEAM_DYNASTY_WINDOWS.length; i++) {
    const w = ERA_TEAM_DYNASTY_WINDOWS[i];
    if (w.teamKey !== excludeTeamKey && yr >= w.minYear && yr <= w.maxYear && w.shift >= 1.5) {
      const tInfo = teamsData[w.teamKey];
      if (tInfo && tInfo.league === leagueCode) return w.label;
    }
  }
  return "";
}

function getEraCultureAndContractRules(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  if (preset && preset.id === "FUTURE_2040") {
    return {
      year: yr,
      allowMultiYear: true,
      multiYearProbMult: 1.20,
      hasAgentCulture: true,
      popularCeStrongPa: false,
      paJsEdge: 0,
      cultureTopic: {
        title: "近未来ベースボール（ABS＆超分析時代）",
        text: "ストライクゾーンの自動判定と高度なバイオメカニクス解析が定着し、球速と三振率が極致に達した新時代です。"
      }
    };
  }
  if (!preset || !preset.useHistoricalRules) {
    return {
      year: yr,
      allowMultiYear: true,
      multiYearProbMult: 1.00,
      hasAgentCulture: true,
      popularCeStrongPa: false,
      paJsEdge: 0,
      cultureTopic: null
    };
  }
  const allowMultiYear = yr >= 1993;
  const multiYearProbMult = yr < 1993 ? 0 : (yr <= 2000 ? 0.55 : 1.00);
  const hasAgentCulture = yr >= 2001;
  const popularCeStrongPa = yr <= 1995;
  const paJsEdge = (yr >= 1970 && yr <= 1995) ? 0.02 : 0;

  let cultureTopic = null;
  if (yr <= 1964) {
    cultureTopic = {
      title: "昭和黎明期・テレビ中継とスター誕生",
      text: "プロ野球が国民的娯楽へと急成長する黎明期。単年契約と鉄腕投手の連投が当たり前の熱い時代です。"
    };
  } else if (yr <= 1973) {
    cultureTopic = {
      title: "「人気のセ・実力のパ」＆V9巨人の時代",
      text: "セ・リーグの圧倒的なテレビ人気と、パ・リーグの豪腕・強打者がしのぎを削る昭和プロ野球の黄金期です。"
    };
  } else if (yr <= 1988) {
    cultureTopic = {
      title: "昭和後期・金属バット世代と「人気のセ・実力のパ」",
      text: "ドラフト世代のスターが躍動し、初代人工芝の球場で激しい本塁打競争が繰り広げられる時代です。"
    };
  } else if (yr <= 1999) {
    cultureTopic = {
      title: "平成プロ野球・FA開幕＆カタカナ登録名ブーム",
      text: "FA制度・複数年契約の幕開けとともに、イチローやサブローなど個性的な登録名やスピード野球が脚光を浴びています。"
    };
  } else if (yr <= 2004) {
    cultureTopic = {
      title: "ラビットボールとメジャー挑戦・球界再編期",
      text: "空前の打高投低と日本人選手のMLB挑戦が加速し、球界全体が大きく揺れ動く激動の時代です。"
    };
  } else if (yr <= 2012) {
    cultureTopic = {
      title: "交流戦・WBC・地域密着＆統一球の時代",
      text: "パ・リーグの地域密着ブームと国際大会WBCの熱狂を経て、統一球による極限の投手戦時代へと突入しています。"
    };
  } else if (yr <= 2025) {
    cultureTopic = {
      title: "二刀流＆セイバーメトリクス浸透期",
      text: "データ分析と球速革命が進行し、投手の分業制と多角的な選手評価が当たり前になった現代への過渡期です。"
    };
  }

  return {
    year: yr,
    allowMultiYear,
    multiYearProbMult,
    hasAgentCulture,
    popularCeStrongPa,
    paJsEdge,
    cultureTopic
  };
}

function getEraBallparkInfo(teamKey, year = null, p = (typeof player !== "undefined" ? player : null)) {
  const baseTeam = (typeof teamsData !== "undefined" && teamsData[teamKey]) ? teamsData[teamKey] : null;
  const fallback = { name: "", pfHR: baseTeam ? (baseTeam.pfHR || 1.0) : 1.0 };
  const preset = getActiveEraPreset(p);
  if (!preset || !preset.useHistoricalRules) return fallback;
  if (typeof ERA_BALLPARK_HISTORY === "undefined" || !ERA_BALLPARK_HISTORY[teamKey]) return fallback;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const hist = ERA_BALLPARK_HISTORY[teamKey];
  for (let i = 0; i < hist.length; i++) {
    if (yr <= hist[i].maxYear) return { name: hist[i].name, pfHR: hist[i].pfHR };
  }
  return fallback;
}

function getEraMedicalAndEnvRules(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  if (preset && preset.id === "FUTURE_2040") {
    return {
      year: yr,
      hasTJ: true,
      allowTjRehabBoost: true,
      tjSequelaAdd: -0.015,
      eraInjuryMult: 0.90,
      declineAgeShift: 1,
      warEvalWeight: 0.82
    };
  }
  if (!preset || !preset.useHistoricalRules) {
    return {
      year: yr,
      hasTJ: true,
      allowTjRehabBoost: true,
      tjSequelaAdd: 0,
      eraInjuryMult: 1.00,
      declineAgeShift: 0,
      warEvalWeight: 0.62
    };
  }
  const hasTJ = yr >= 1974;
  const allowTjRehabBoost = yr >= 1996;
  let tjSequelaAdd = 0;
  if (yr < 1974) tjSequelaAdd = 0.22;
  else if (yr <= 1995) tjSequelaAdd = 0.08;
  else if (yr <= 2014) tjSequelaAdd = 0.02;
  else if (yr >= 2035) tjSequelaAdd = -0.015;

  let eraInjuryMult = 1.00;
  if (yr <= 1975) eraInjuryMult = 1.08;
  else if (yr <= 1999) eraInjuryMult = 1.12;
  else if (yr <= 2015) eraInjuryMult = 1.03;
  else if (yr >= 2035) eraInjuryMult = 0.92;

  let declineAgeShift = 0;
  if (yr <= 1975) declineAgeShift = -2;
  else if (yr <= 1994) declineAgeShift = -1;
  else if (yr >= 2035) declineAgeShift = 1;

  let warEvalWeight = 0.62;
  if (yr <= 1989) warEvalWeight = 0.25;
  else if (yr <= 2009) warEvalWeight = 0.40;
  else if (yr <= 2019) warEvalWeight = 0.52;
  else if (yr >= 2035) warEvalWeight = 0.78;

  return {
    year: yr,
    hasTJ,
    allowTjRehabBoost,
    tjSequelaAdd,
    eraInjuryMult,
    declineAgeShift,
    warEvalWeight
  };
}


async function checkAndShowEraMilestoneModal(p = player) {
  if (!p || p.isRetired) return;
  const preset = typeof getActiveEraPreset === "function" ? getActiveEraPreset(p) : null;
  if (!preset || !preset.useHistoricalRules) return;
  if (typeof ERA_LEAGUE_MILESTONE_EVENTS === "undefined") return;
  const yr = Number(p.calendarYear) || 0;
  const ev = ERA_LEAGUE_MILESTONE_EVENTS[yr];
  if (!ev) return;
  if (!Array.isArray(p._shownEraMilestoneYears)) p._shownEraMilestoneYears = [];
  if (p._shownEraMilestoneYears.includes(yr)) return;
  p._shownEraMilestoneYears.push(yr);

  const logEl = typeof document !== "undefined" ? document.getElementById("gameLog") : null;
  if (logEl) {
    const firstLine = (ev.body || "").split("\n")[0];
    logEl.innerHTML = `<div style="background:#eff6ff; color:#1e3a8a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #2563eb;"><b>${ev.title}</b><br><span style="font-size:12px;">${firstLine}</span></div>` + logEl.innerHTML;
  }
  const isFast = typeof isFastForwardActive === "function" && isFastForwardActive();
  if (isFast) {
    if (typeof pushGameToast === "function") {
      const firstLine = (ev.body || "").split("\n")[0];
      pushGameToast(ev.title, firstLine);
    }
  } else if (typeof showAlertModal === "function") {
    await showAlertModal(
      ev.title,
      ev.body,
      ev.button || "歴史の転換点を見届ける",
      { policyKey: "career_milestone_major", forceShow: true }
    );
  }
}

function getEraFaRules(p = (typeof player !== "undefined" ? player : null)) {
  const preset = typeof getActiveEraPreset === "function" ? getActiveEraPreset(p) : null;
  const yr = (p && Number(p.calendarYear)) || (preset && preset.startYear) || 2026;
  const isReacq = Boolean(p && p.faRequirementDays === 580);
  if (!preset || !preset.useHistoricalRules || yr >= 2008) {
    const isCollegeOrCorp = Boolean(p && (p.isFourYearCollegeGrad || (typeof amateur !== "undefined" && amateur && /大卒|社会人|独立/.test(amateur.backgroundHistory || ""))));
    const domReq = isReacq ? 580 : (isCollegeOrCorp ? 1015 : 1160);
    const ovReq = isReacq ? 580 : 1305;
    return {
      hasFA: true,
      isUnifiedFaEra: false,
      domesticReqDays: domReq,
      overseasReqDays: ovReq,
      label: "国内FA（8年/7年）・海外FA（9年）2段階制"
    };
  }
  if (yr < 1993) {
    return {
      hasFA: false,
      isUnifiedFaEra: false,
      domesticReqDays: 99999,
      overseasReqDays: 99999,
      label: "FA制度導入前（〜1992年）"
    };
  }
  if (yr <= 1996) {
    const req = isReacq ? 580 : 1450; // 1993-1996: 10年統一制
    return {
      hasFA: true,
      isUnifiedFaEra: true,
      domesticReqDays: req,
      overseasReqDays: req,
      label: "旧FA制度（10年統一制・国内外共通）"
    };
  }
  // 1997-2007: 9年統一制（国内外区別なし）
  const req9 = isReacq ? 580 : 1305;
  return {
    hasFA: true,
    isUnifiedFaEra: true,
    domesticReqDays: req9,
    overseasReqDays: req9,
    label: "旧FA制度（9年統一制・国内外共通）"
  };
}

function getEraPostingRules(p = (typeof player !== "undefined" ? player : null)) {
  const preset = typeof getActiveEraPreset === "function" ? getActiveEraPreset(p) : null;
  const yr = (p && Number(p.calendarYear)) || (preset && preset.startYear) || 2026;
  if (!preset || !preset.useHistoricalRules || yr >= 2018) {
    return {
      hasPosting: true,
      systemType: "PCT_OPEN",
      maxOfferClubs: null,
      label: "現行ポスティング（契約額連動譲渡金・全球団自由交渉制）",
      detail: "全MLB球団と自由交渉でき、契約総額に応じた割合が譲渡金として元球団へ支払われます（2018年〜現行ルール）。"
    };
  }
  if (yr < 1998) {
    return {
      hasPosting: false,
      systemType: "NONE",
      maxOfferClubs: 0,
      label: "ポスティング導入前（〜1997年）",
      detail: ""
    };
  }
  if (yr <= 2012) {
    return {
      hasPosting: true,
      systemType: "BID_EXCLUSIVE",
      maxOfferClubs: 1,
      label: "旧ポスティング（最高額単独入札・1球団独占交渉制）",
      detail: "MLB球団が非公開入札し、最高額を提示した1球団のみと30日間独占交渉を行います（1998〜2012年ルール）。"
    };
  }
  return {
    hasPosting: true,
    systemType: "CAP_20M",
    maxOfferClubs: 4,
    label: "改定ポスティング（譲渡金上限2,000万ドル・複数球団交渉制）",
    detail: "譲渡金上限2,000万ドルで、上限額を提示した複数のMLB球団と自由交渉できます（2013〜2017年ルール）。"
  };
}


function getEraTeamName(teamKey, year = null, p = (typeof player !== "undefined" ? player : null)) {
  const baseName = (typeof teamsData !== "undefined" && teamsData[teamKey]) ? teamsData[teamKey].name : "";
  const preset = getActiveEraPreset(p);
  if (!preset || !preset.useHistoricalRules) return baseName;
  if (typeof ERA_TEAM_NAME_HISTORY === "undefined" || !ERA_TEAM_NAME_HISTORY[teamKey]) return baseName;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const hist = ERA_TEAM_NAME_HISTORY[teamKey];
  for (let i = 0; i < hist.length; i++) {
    if (yr <= hist[i].maxYear) return hist[i].name;
  }
  return baseName;
}


function getEraDraftRules(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  if (!preset || !preset.useHistoricalRules) {
    return {
      year: yr,
      mode: "MODERN",
      hasDraft: true,
      hasLottery: true,
      hasReverseDraft: false,
      reverseDraftLabel: "",
      hasIkusei: true
    };
  }
  if (yr < 1965) {
    return {
      year: yr,
      mode: "PRE_DRAFT_FREE",
      hasDraft: false,
      hasLottery: false,
      hasReverseDraft: false,
      reverseDraftLabel: "",
      hasIkusei: false
    };
  }
  if (yr <= 1977) {
    return {
      year: yr,
      mode: "WAIVER_ONLY",
      hasDraft: true,
      hasLottery: false,
      hasReverseDraft: false,
      reverseDraftLabel: "",
      hasIkusei: false
    };
  }
  if (yr <= 1992) {
    return {
      year: yr,
      mode: "LOTTERY",
      hasDraft: true,
      hasLottery: true,
      hasReverseDraft: false,
      reverseDraftLabel: "",
      hasIkusei: false
    };
  }
  if (yr <= 2006) {
    const revLabel = yr <= 2000 ? "逆指名" : (yr <= 2004 ? "自由獲得枠" : "希望入団枠");
    return {
      year: yr,
      mode: "REVERSE_DRAFT",
      hasDraft: true,
      hasLottery: true,
      hasReverseDraft: true,
      reverseDraftLabel: revLabel,
      hasIkusei: yr >= 2005
    };
  }
  return {
    year: yr,
    mode: "MODERN",
    hasDraft: true,
    hasLottery: true,
    hasReverseDraft: false,
    reverseDraftLabel: "",
    hasIkusei: true
  };
}

function getEraInstitutionalRules(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  if (!preset || !preset.useHistoricalRules) {
    return {
      year: yr,
      useHistoricalRules: false,
      hasDraft: true,
      hasIkusei: true,
      hasFA: true,
      hasPosting: true,
      hasSave: true,
      hasHold: true,
      hasPaDH: true,
      hasInterleague: true,
      hasCS: true,
      hasKBO: true,
      hasCPBL: true,
      hasJpIndie: true,
      hasNpbFarmExp: true,
      hasWBC: true,
      hasPremier12: true,
      abnormalSeason: null
    };
  }
  let abnormalSeason = null;
  if (yr === 2004) {
    abnormalSeason = {
      code: "STRIKE_2004",
      games: 138,
      label: "2004年 球界再編・選手会ストライキ（2試合削減・138試合制）",
      noInterleague: true
    };
  } else if (yr === 2020) {
    abnormalSeason = {
      code: "COVID_2020",
      games: 120,
      label: "2020年 特別短縮シーズン（120試合制・交流戦中止）",
      noInterleague: true
    };
  }
  return {
    year: yr,
    useHistoricalRules: true,
    hasDraft: yr >= 1965,
    hasIkusei: yr >= 2005,
    hasFA: yr >= 1993,
    hasPosting: yr >= 1998,
    hasSave: yr >= 1974,
    hasHold: yr >= 2005,
    hasPaDH: yr >= 1975,
    hasInterleague: yr >= 2005 && !(abnormalSeason && abnormalSeason.noInterleague),
    hasCS: yr >= 2007,
    hasKBO: yr >= 1982,
    hasCPBL: yr >= 1990,
    hasJpIndie: yr >= 2005,
    hasNpbFarmExp: yr >= 2024,
    hasWBC: yr >= 2006,
    hasPremier12: yr >= 2015,
    abnormalSeason
  };
}

function isLeagueAvailableInEra(leagueCode, p = (typeof player !== "undefined" ? player : null), year = null) {
  const rules = getEraInstitutionalRules(p, year);
  if (!rules.useHistoricalRules) return true;
  if (leagueCode === "KBO") return rules.hasKBO;
  if (leagueCode === "CPBL") return rules.hasCPBL;
  if (leagueCode === "JP_INDIE") return rules.hasJpIndie;
  if (leagueCode === "NPB_FARM_EXP") return rules.hasNpbFarmExp;
  return true;
}

function isEraWbcYear(year, p = (typeof player !== "undefined" ? player : null)) {
  const rules = getEraInstitutionalRules(p, year);
  const yr = Number(year || rules.year);
  if (!rules.useHistoricalRules) {
    return (yr - 2026) % 4 === 0;
  }
  if (!rules.hasWBC) return false;
  if (yr < 2026) return [2006, 2009, 2013, 2017, 2023].includes(yr);
  return (yr - 2026) % 4 === 0;
}

function isEraPremier12Year(year, p = (typeof player !== "undefined" ? player : null)) {
  const rules = getEraInstitutionalRules(p, year);
  const yr = Number(year || rules.year);
  if (!rules.useHistoricalRules) {
    return yr % 4 === 3;
  }
  if (!rules.hasPremier12) return false;
  if (yr < 2027) return [2015, 2019, 2024].includes(yr);
  return yr % 4 === 3;
}

function getEraNpbSeasonGames(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  if (!preset.useHistoricalGames) return 143;
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const inst = getEraInstitutionalRules(p, yr);
  if (inst && inst.abnormalSeason && inst.abnormalSeason.games) {
    return inst.abnormalSeason.games;
  }
  if (yr <= 1996) return 130;
  if (yr <= 2000) return 135;
  if (yr <= 2006) return 140;
  if (yr <= 2014) return 144;
  return 143;
}


/**
 * 時代別の能力起用基準・打順基準・分業制前リリーフ運用プロファイルを返す（Ver 5.00）
 * MODERN_2026（useHistoricalRules=false）は Ver 4.18 互換の基準値を返す。
 */
function getEraUsageProfile(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || (preset && preset.startYear) || 2026);
  const isNpb = !p || (p.leagueMode || "NPB") === "NPB";
  // 現代デフォルト（MODERN_2026）またはNPB以外：Ver 4.18 基準値を維持
  if (!isNpb || !preset || (!preset.useHistoricalRules && preset.id !== "FUTURE_2040")) {
    return {
      year: yr,
      eraBand: "MODERN",
      batContactW: 0.50,
      batPowerW: 0.50,
      batEyeW: 0.00,
      batEyeFloor: 64,
      batUpMidDefMult: 1.00,
      batCornerDefMult: 1.00,
      batSpeedMult: 1.00,
      batSpecFloor: 0.35,
      batSubPosMult: 1.00,
      rankAppearMult: 1.00,
      draftBonusMult: 1.00,
      useModernTwoHole: false,
      cleanupDemoteMode: "STANDARD",
      pitVelW: 0.45,
      pitCtlW: 0.45,
      pitBrkW: 0.40,
      pitSpStaW: 0.35,
      pitRpStaW: 0.00,
      pitRpRecW: 0.35,
      leftyRelieverBonus: 2.5,
      reliefEraMode: "MODERN"
    };
  }
  if (preset.id === "FUTURE_2040" || yr >= 2030) {
    return {
      year: yr,
      eraBand: "FUTURE",
      batContactW: 0.45,
      batPowerW: 0.60,
      batEyeW: 0.35,
      batEyeFloor: 60,
      batUpMidDefMult: 1.15,
      batCornerDefMult: 1.12,
      batSpeedMult: 0.95,
      batSpecFloor: 0.30,
      batSubPosMult: 1.30,
      rankAppearMult: 0.65,
      draftBonusMult: 0.70,
      useModernTwoHole: true,
      cleanupDemoteMode: "OPS_STRICT",
      pitVelW: 0.62,
      pitCtlW: 0.40,
      pitBrkW: 0.55,
      pitSpStaW: 0.18,
      pitRpStaW: 0.00,
      pitRpRecW: 0.38,
      leftyRelieverBonus: 1.0,
      reliefEraMode: "MODERN"
    };
  }
  if (yr <= 1989) {
    return {
      year: yr,
      eraBand: "SHOWA",
      batContactW: 0.62,
      batPowerW: 0.42,
      batEyeW: 0.00,
      batEyeFloor: 65,
      batUpMidDefMult: 1.18,
      batCornerDefMult: 1.05,
      batSpeedMult: 1.18,
      batSpecFloor: 0.52,
      batSubPosMult: 0.90,
      rankAppearMult: 1.30,
      draftBonusMult: 1.25,
      useModernTwoHole: false,
      cleanupDemoteMode: "AVG_STRICT",
      pitVelW: 0.30,
      pitCtlW: 0.55,
      pitBrkW: 0.40,
      pitSpStaW: 0.60,
      pitRpStaW: 0.25,
      pitRpRecW: 0.30,
      leftyRelieverBonus: 0.8,
      reliefEraMode: yr <= 1973 ? "PRE_SAVE" : "FIREMAN"
    };
  }
  if (yr <= 2009) {
    return {
      year: yr,
      eraBand: "HEISEI_EARLY",
      batContactW: 0.50,
      batPowerW: 0.65,
      batEyeW: 0.12,
      batEyeFloor: 62,
      batUpMidDefMult: 0.96,
      batCornerDefMult: 0.80,
      batSpeedMult: 0.98,
      batSpecFloor: 0.35,
      batSubPosMult: 0.95,
      rankAppearMult: 1.05,
      draftBonusMult: 1.05,
      useModernTwoHole: false,
      cleanupDemoteMode: "AVG_STRICT",
      pitVelW: 0.42,
      pitCtlW: 0.45,
      pitBrkW: 0.40,
      pitSpStaW: 0.42,
      pitRpStaW: 0.08,
      pitRpRecW: 0.48,
      leftyRelieverBonus: 3.5,
      reliefEraMode: yr <= 2004 ? "TRANSITION" : "MODERN"
    };
  }
  // 2010〜2029（歴史モードで現代帯に到達した場合）
  return {
    year: yr,
    eraBand: "MODERN_HIST",
    batContactW: 0.50,
    batPowerW: 0.50,
    batEyeW: 0.18,
    batEyeFloor: 64,
    batUpMidDefMult: 1.00,
    batCornerDefMult: 1.00,
    batSpeedMult: 1.00,
    batSpecFloor: 0.35,
    batSubPosMult: 1.00,
    rankAppearMult: 1.00,
    draftBonusMult: 1.00,
    useModernTwoHole: yr >= 2015,
    cleanupDemoteMode: "STANDARD",
    pitVelW: 0.45,
    pitCtlW: 0.45,
    pitBrkW: 0.40,
    pitSpStaW: 0.35,
    pitRpStaW: 0.00,
    pitRpRecW: 0.35,
    leftyRelieverBonus: 2.5,
    reliefEraMode: "MODERN"
  };
}

function getEraEffectiveRules(p = (typeof player !== "undefined" ? player : null), year = null) {
  const preset = getActiveEraPreset(p);
  const yr = Number(year || (p && p.calendarYear) || preset.startYear || 2026);
  const salaryScale = getHistoricalSalaryScale(yr, p);
  const npbSeasonGames = getEraNpbSeasonGames(p, yr);
  if (!preset.dynamicHistory) {
    return {
      eraId: preset.id,
      year: yr,
      label: preset.label,
      shortLabel: preset.shortLabel,
      ballEnvBias: preset.ballEnvBias,
      soMult: preset.soMult,
      sbMult: preset.sbMult,
      velDisplayOffset: preset.velDisplayOffset,
      spWorkloadMult: preset.spWorkloadMult,
      salaryScale,
      npbSeasonGames
    };
  }
  let ballEnvBias = 0.00;
  if (yr <= 1968) ballEnvBias = -0.09;
  else if (yr <= 1976) ballEnvBias = -0.01;
  else if (yr <= 1989) ballEnvBias = 0.03;
  else if (yr <= 1999) ballEnvBias = 0.01;
  else if (yr <= 2005) ballEnvBias = 0.06;
  else if (yr <= 2010) ballEnvBias = 0.01;
  else if (yr <= 2012) ballEnvBias = -0.07;
  else if (yr <= 2019) ballEnvBias = 0.00;
  else if (yr <= 2025) ballEnvBias = -0.02;
  else ballEnvBias = 0.00;

  const soMult = Number(_lerpEraTable(yr, [
    [1958, 0.72], [1975, 0.77], [1985, 0.82], [2000, 0.92], [2011, 0.96], [2026, 1.00], [2040, 1.12]
  ]).toFixed(3));
  const sbMult = Number(_lerpEraTable(yr, [
    [1958, 1.35], [1975, 1.28], [1985, 1.20], [2000, 0.95], [2011, 1.05], [2026, 1.00], [2040, 1.10]
  ]).toFixed(3));
  const velDisplayOffset = Math.round(_lerpEraTable(yr, [
    [1958, -6], [1975, -5], [1985, -4], [2000, -2], [2011, -1], [2026, 0], [2040, 2]
  ]));
  const spWorkloadMult = Number(_lerpEraTable(yr, [
    [1958, 1.45], [1975, 1.32], [1985, 1.22], [2000, 1.08], [2011, 1.02], [2026, 1.00], [2040, 0.86]
  ]).toFixed(3));

  return {
    eraId: preset.id,
    year: yr,
    label: preset.label,
    shortLabel: preset.shortLabel,
    ballEnvBias,
    soMult,
    sbMult,
    velDisplayOffset,
    spWorkloadMult,
    salaryScale,
    npbSeasonGames
  };
}


function formatInnings(ipOuts) {
  const outs = Math.max(0, Math.floor(ipOuts || 0));
  const full = Math.floor(outs / 3);
  const rem = outs % 3;
  return rem > 0 ? `${full}.${rem}` : `${full}`;
}

function calcPitcherRates(s) {
  const outs = s && s.ipOuts ? s.ipOuts : 0;
  const dec = (s.w || 0) + (s.l || 0);
  const era = outs > 0 ? ((s.er * 27) / outs).toFixed(2) : "-.--";
  const whip = outs > 0 ? (((s.h + s.bb + (s.hbp || 0)) * 3) / outs).toFixed(2) : "-.--";
  const k9 = outs > 0 ? ((s.so * 27) / outs).toFixed(2) : "-.--";
  const winPct = dec > 0 ? (s.w / dec).toFixed(3).replace(/^0/, '') : ".000";
  return { era, whip, k9, winPct };
}

function generateRandomPlayerName(nat) {
  const pools = {
    JPN: {
      surnames: [
        "佐藤", "鈴木", "高橋", "田中", "伊藤", "渡辺", "山本", "中村", "小林", "加藤",
        "吉田", "山田", "佐々木", "山口", "松本", "井上", "木村", "林", "斎藤", "清水",
        "山崎", "森", "池田", "橋本", "阿部", "石川", "山下", "中島", "石井", "小川",
        "前田", "岡田", "長谷川", "藤田", "後藤", "近藤", "村上", "遠藤", "青木", "坂本"
      ],
      givenNames: [
        "翔太", "蓮", "大輝", "陽翔", "悠真", "颯太", "健太", "拓海", "陸", "大和",
        "蒼", "悠人", "航平", "涼太", "誠", "翔", "翼", "匠", "亮", "直樹",
        "和也", "達也", "哲也", "祐介", "優斗", "大輔", "隆", "雄大", "海斗", "奏",
        "朝陽", "樹", "颯真", "琉生", "昴", "仁", "瞬", "隼人", "晃", "慶太"
      ],
      sep: " "
    },
    USA: {
      surnames: [
        "Miller", "Carter", "Brooks", "Hayes", "Walker", "Bennett", "Parker", "Reed", "Morgan", "Foster",
        "Collins", "Bailey", "Cooper", "Howard", "Ward", "Turner", "Phillips", "Campbell", "Evans", "Edwards",
        "Stewart", "Morris", "Rogers", "Cook", "Bell", "Murphy", "Rivera", "Richardson", "Cox", "Gray",
        "James", "Watson", "Sanders", "Price", "Ross", "Henderson", "Coleman", "Jenkins", "Perry", "Powell"
      ],
      givenNames: [
        "Alex", "Jake", "Ryan", "Tyler", "Lucas", "Mason", "Ethan", "Logan", "Noah", "Dylan",
        "Caleb", "Hunter", "Cole", "Austin", "Liam", "Jackson", "Aiden", "Carter", "Owen", "Wyatt",
        "Jack", "Luke", "Nathan", "Connor", "Isaac", "Evan", "Chase", "Blake", "Jordan", "Cameron",
        "Trevor", "Garrett", "Grant", "Bryce", "Tanner", "Nolan", "Brandon", "Justin", "Kyle", "Zach"
      ],
      sep: " "
    },
    KOR: {
      surnames: [
        "キム", "パク", "イ", "チェ", "チョン", "カン", "チョ", "ユン", "チャン", "イム",
        "ハン", "オ", "ソ", "シン", "クォン", "ファン", "アン", "ソン", "リュ", "ホン",
        "コ", "ムン", "ヤン", "ペ", "ペク", "ホ", "ナム", "シム", "ノ", "ハ",
        "クァク", "チャ", "チュ", "ウ", "ク", "ナ", "ミン", "ユ", "チ", "チン"
      ],
      givenNames: [
        "ミンス", "ジュンホ", "ジフン", "ヒョヌ", "ソンミン", "ドヒョン", "ウジン", "テヒョン", "ミンジェ", "ユンソ",
        "ジウォン", "ソジュン", "ハジュン", "シウ", "ジョンウ", "スンヒョン", "サンヒョク", "キョンミン", "テヤン", "ドンヒョン",
        "ジェヒョン", "ビョンホン", "チャンミン", "ヒョンビン", "ヨンジュン", "ギョンホ", "ジュンヨン", "ソクジン", "ホソク", "ユンギ",
        "ジミン", "テフン", "スンウ", "インソン", "ウォンビン", "ヒョク", "ジュファン", "ジェウォン", "ソンホ", "ドユン"
      ],
      sep: "・"
    },
    TWN: {
      surnames: [
        "チェン", "リン", "ワン", "チャン", "リー", "ホアン", "ウー", "リウ", "ツァイ", "ヤン",
        "シュー", "シエ", "クオ", "ホン", "チウ", "ツォン", "リャオ", "ライ", "チョウ", "イェ",
        "スー", "チュアン", "ルー", "チアン", "ホー", "ガオ", "ロー", "マー", "タン", "パン",
        "ドゥ", "ソン", "ウェン", "シュエ", "ファン", "イェン", "ウェイ", "チャオ", "シェン", "ユエ"
      ],
      givenNames: [
        "ウェイ", "ズーハオ", "ボーロン", "ジアハオ", "ユーチェン", "カイウェイ", "ミンジェ", "ハオラン", "ユートン", "ジエ",
        "ティンユー", "ウェンハオ", "チーウェイ", "シンユー", "ヤン", "グアンユー", "リーウェイ", "ジャンロン", "イージェ", "チェンユー",
        "ホンウェイ", "ジージャン", "ユンハン", "チンイェン", "ボーハン", "シュンジェ", "ミンハオ", "カイシャン", "ユーハン", "ズーシェン",
        "ウェンチェン", "ティエンユー", "チアホン", "イートン", "ユージェ", "シンハン", "ハオチェン", "ズーヤン", "ボージェ", "ミンユー"
      ],
      sep: "・"
    },
    DOM: {
      surnames: [
        "マルティネス", "ゲレーロ", "ラミレス", "タティス", "ソト", "ロドリゲス", "ペレス", "クルーズ", "オルティス", "サンタナ",
        "デラクルス", "カスティーヨ", "アルカンタラ", "バエス", "ペーニャ", "フランコ", "ヘルナンデス", "グスマン", "テハダ", "ポランコ",
        "ロサリオ", "アダメス", "マルテ", "ベリオス", "ディアス", "カノ", "プホルス", "ベルトレ", "ペラルタ", "バルブエナ"
      ],
      givenNames: [
        "フアン", "ブラディミール", "フェルナンド", "ホセ", "マニー", "フリオ", "ラファエル", "エリー", "ルイス", "サンディ",
        "ペドロ", "ダビド", "スターリング", "オニール", "ジェレミー", "カルロス", "フランバー", "ミゲル", "クリスチャン", "ロビンソン",
        "アルベルト", "エイドリアン", "ウィリー", "ケテル", "エドウィン", "テオスカー", "エロイ", "ハンセル", "エミリオ", "ヘクター"
      ],
      sep: "・"
    },
    VEN: {
      surnames: [
        "カブレラ", "アクーニャ", "アルトゥーベ", "ペレス", "アラエス", "コントレラス", "トーレス", "スアレス", "サンタンデール", "チョウリオ",
        "ロペス", "ヘルナンデス", "メンドーサ", "ベタンコート", "ビスケル", "サンタナ", "アルバラード", "ゴンザレス", "モラレス", "カラスコ",
        "ヒメネス", "サルディナス", "ペラルタ", "ガリンド", "バルガス", "マルケス", "ロハス", "エスコバー", "サンドバル", "カスティーヨ"
      ],
      givenNames: [
        "ミゲル", "ロナルド", "ホセ", "サルバドール", "ルイス", "ウィルソン", "グレイバー", "エウヘニオ", "アンソニー", "ジャクソン",
        "パブロ", "フェリックス", "アンドレス", "オズワルド", "エドゥアルド", "ヘルマン", "レオナルド", "ヨハン", "カルロス", "オマル",
        "フランシスコ", "ウィリアム", "マウリシオ", "ガブリエル", "アリエル", "ダニエル", "エンジェル", "アントニオ", "ディエゴ", "ラファエル"
      ],
      sep: "・"
    },
    CUB: {
      surnames: [
        "アルバレス", "アロサレーナ", "アブレイユ", "グリエル", "セペダ", "デスパイネ", "モイネロ", "マルティネス", "チャップマン", "イグレシアス",
        "ガルシア", "ロベルト", "モンカダ", "ソレール", "バレラ", "グラシアル", "ディアス", "プイグ", "セスペデス", "エルナンデス",
        "コルテス", "ゴンサレス", "ペレス", "ロドリゲス", "メサ", "カサノバ", "バレステロス", "キンタナ", "カルデナス", "ラサロ"
      ],
      givenNames: [
        "ヨルダン", "ランディ", "ホセ", "ユリ", "フレデリク", "アルフレド", "リバン", "ライデル", "アロルディス", "アドリス",
        "ルイス", "ヨアン", "ホルヘ", "ヤシエル", "ジュリスベル", "ヤンディ", "ヨエニス", "オーランド", "ネストル", "レオニス",
        "ダヤン", "アリエル", "オスカル", "ラサロ", "ギジェルモ", "ビクトル", "フランク", "ヘクター", "エリスベル", "ミゲル"
      ],
      sep: "・"
    }
  };
  pools.DO = pools.DOM;
  pools.VE = pools.VEN;
  pools.CU = pools.CUB;
  const pool = pools[nat] || pools.JPN;
  const s = pool.surnames[Math.floor(Math.random() * pool.surnames.length)];
  const g = pool.givenNames[Math.floor(Math.random() * pool.givenNames.length)];
  return ["USA", "DOM", "DO", "VEN", "VE", "CUB", "CU"].includes(nat) ? `${g}${pool.sep}${s}` : `${s}${pool.sep}${g}`;
}

const INDIE_LEAGUE_TEAMS = typeof indieTeamsData !== "undefined"
  ? Object.values(indieTeamsData).map(t => t.name)
  : [
      "徳島インディゴソックス",
      "愛媛マンダリンパイレーツ",
      "香川オリーブガイナーズ",
      "高知ファイティングドッグス",
      "信濃グランセローズ",
      "群馬ダイヤモンドペガサス",
      "栃木ゴールデンブレーブス",
      "火の国サラマンダーズ"
    ];

function getIndieTeamProfile(teamName) {
  const found = typeof findIndieTeamProfile === "function" ? findIndieTeamProfile(teamName) : null;
  if (found) {
    const tier = found.tier || "MID";
    const leagueLevel = found.leagueLevel || "MID";
    const style = tier === "TOP" ? "CONTENDER" : (tier === "MID" ? "SCOUT" : "DEVELOP");
    const label = tier === "TOP" ? "強豪・名門型" : (tier === "MID" ? "中堅・育成バランス型" : "新興・出場機会重視型");
    const leagueLevelLabel = leagueLevel === "HIGH" ? "上位L" : (leagueLevel === "LOW" ? "下位・育成L" : "中堅L");
    const champProb = tier === "TOP" ? 0.42 : (tier === "MID" ? 0.28 : 0.16);
    const reqShift = typeof found.reqShift === "number" ? found.reqShift : (tier === "TOP" ? 1 : (tier === "MID" ? -1 : -3));
    return {
      ...found,
      leagueLevel,
      leagueLevelLabel,
      reqShift,
      style,
      label,
      champProb,
      desc: found.identity || ""
    };
  }
  return {
    name: teamName || "独立リーグ球団",
    shortName: teamName || "独立L",
    league: "独立リーグ",
    leagueLevel: "MID",
    leagueLevelLabel: "中堅L",
    reqShift: 0,
    bg: "#c2410c",
    tier: "MID",
    style: "DEVELOP",
    label: "地域密着育成型",
    scoutMult: 1.0,
    growthBonus: 1.0,
    overseasBonus: 1.0,
    champProb: 0.25,
    desc: "ハングリー精神でNPB入りを目指す"
  };
}

const INDIE_KR_TEAMS = [
  "京畿・漣川ミラクル",
  "京畿・坡州チャレンジャーズ",
  "京畿・城南マグパイズ",
  "京畿・加平ホエールズ",
  "京畿・水原パインイグス"
];

function pickIndieTeamName(country = "JP") {
  if (country === "KR") {
    return INDIE_KR_TEAMS[Math.floor(Math.random() * INDIE_KR_TEAMS.length)];
  }
  return INDIE_LEAGUE_TEAMS[Math.floor(Math.random() * INDIE_LEAGUE_TEAMS.length)];
}

function generateRivalRating(isMLB = false) {
  if (isMLB) return Math.round(62 + Math.random() * 15); // 62〜77
  return Math.round(46 + Math.random() * 20 + (Math.random() < 0.14 ? 6 : 0)); // 46〜72
}

function getRivalLabel(rating, isMLB = false) {
  const high = isMLB ? 72 : 64;
  const low = isMLB ? 66 : 51;
  if (rating >= high) return `定位置: 激戦(${rating})`;
  if (rating <= low)  return `定位置: 穴場(${rating})`;
  return `定位置: 標準(${rating})`;
}

const SUB_POS_SHORT_NAMES = {
  C: "捕",
  "1B": "一",
  "2B": "二",
  "3B": "三",
  SS: "遊",
  OF: "外"
};

function getMaxSubPositionSlots(p = player) {
  if (!p || p.isPitcher) return 0;
  const def = Number((p.stats && p.stats.defense) ?? 0);
  if (def >= 65) return 3;
  if (def >= 50) return 2;
  if (def >= 35) return 1;
  return 0;
}

function getSubPositions(p = player) {
  if (!p || p.isPitcher || !Array.isArray(p.subPositions)) return [];
  return p.subPositions.filter(k => k && k !== p.posKey && k !== "DH" && SUB_POS_SHORT_NAMES[k]);
}

function isSuperUtilityPlayer(p = player) {
  const subs = getSubPositions(p);
  if (subs.length < 2) return false;
  const allPos = [p.posKey, ...subs];
  const hasInfield = allPos.some(k => k === "1B" || k === "2B" || k === "3B" || k === "SS");
  const hasOutfieldOrCatcher = allPos.some(k => k === "OF" || k === "C");
  return (hasInfield && hasOutfieldOrCatcher) || subs.length >= 3;
}

function formatPlayerPosWithSub(p = player) {
  if (!p) return "";
  const baseName = p.posName || "";
  if (p.isPitcher) return baseName;
  const subs = getSubPositions(p);
  if (subs.length === 0) return baseName;
  const shorts = subs.map(k => SUB_POS_SHORT_NAMES[k] || k).join("・");
  const utilTag = isSuperUtilityPlayer(p) ? " / 超ユーティリティ" : "";
  return `${baseName} (サブ: ${shorts}${utilTag})`;
}


function syncPotentialsFloorToStats(p = player) {
  if (!p || !p.stats || !p.potentials) return;
  const keys = typeof getStatKeys === "function" ? getStatKeys(p.isPitcher) : Object.keys(p.stats);
  keys.forEach(k => {
    const cur = Number(p.stats[k]);
    const pot = Number(p.potentials[k] || 0);
    if (Number.isFinite(cur) && cur > pot) {
      p.potentials[k] = Math.min(100, cur);
    }
  });
  if (p.batStats && p.batPotentials) {
    ["contact", "power", "eye", "speed", "arm", "defense"].forEach(k => {
      const cur = Number(p.batStats[k]);
      const pot = Number(p.batPotentials[k] || 0);
      if (Number.isFinite(cur) && cur > pot) {
        p.batPotentials[k] = Math.min(100, cur);
      }
    });
  }
}

function getRelatedSubPositionCandidates(mainPosKey, p = player) {
  const map = {
    SS: ["2B", "3B", "OF"],
    "2B": ["SS", "3B", "OF"],
    "3B": ["2B", "1B", "SS", "OF"],
    "1B": ["3B", "OF"],
    OF: ["2B", "1B", "3B"],
    C: ["1B", "3B", "OF"],
    DH: ["1B", "OF", "3B"]
  };
  let cands = [...(map[mainPosKey] || ["OF", "1B", "3B"])];
  if (p && p.throws === "L") {
    const blocked = ["C", "2B", "3B", "SS"];
    const filtered = cands.filter(k => !blocked.includes(k));
    cands = filtered.length > 0 ? filtered : ["OF", "1B"].filter(k => k !== mainPosKey);
  }
  if (p) {
    const isMiddleInfRestricted = p.weaknessKey === "slowFoot"
      || (p.stats && typeof p.stats.speed === "number" && p.stats.speed < 55)
      || (p.age || 25) >= 31
      || Boolean(p._convertedToLowerLoad);
    if (isMiddleInfRestricted) {
      cands = cands.filter(k => {
        if (k === "SS") return false;
        if (k === "2B" && mainPosKey !== "SS") return false;
        return true;
      });
    }
  }
  return cands;
}

function rollInitialSubPositionForRookie(p = player) {
  if (!p || p.isPitcher) return null;
  if (!Array.isArray(p.subPositions)) p.subPositions = [];
  if (p.subPositions.length > 0) return p.subPositions[0];
  const isEligibleType = p.typeKey === "speedstar" || p.typeKey === "defender"
    || p.type === "スピードスター" || p.type === "守備職人";
  if (!isEligibleType) return null;
  if (Math.random() < 0.45) {
    const cands = getRelatedSubPositionCandidates(p.posKey).filter(k => k !== p.posKey);
    if (cands.length > 0) {
      const chosen = cands[Math.floor(Math.random() * cands.length)];
      p.subPositions = [chosen];
      return chosen;
    }
  }
  return null;
}

function swapMainAndSubPositionOnConvert(oldPosKey, newPosKey, p = player) {
  if (!p || p.isPitcher) return;
  if (!Array.isArray(p.subPositions)) p.subPositions = [];
  const hadNewInSub = p.subPositions.includes(newPosKey);
  p.subPositions = p.subPositions.filter(k => k && k !== newPosKey && k !== "DH");
  if (hadNewInSub && oldPosKey && oldPosKey !== "DH" && oldPosKey !== newPosKey && !p.subPositions.includes(oldPosKey)) {
    const maxSlots = Math.max(1, getMaxSubPositionSlots(p));
    if (p.subPositions.length < maxSlots) {
      p.subPositions.unshift(oldPosKey);
    } else {
      p.subPositions[0] = oldPosKey;
    }
  }
}

const BATTER_POS_GAME_META = [
  { key: "C",  field: "gC",  short: "捕", label: "捕手" },
  { key: "1B", field: "g1B", short: "一", label: "一塁" },
  { key: "2B", field: "g2B", short: "二", label: "二塁" },
  { key: "3B", field: "g3B", short: "三", label: "三塁" },
  { key: "SS", field: "gSS", short: "遊", label: "遊撃" },
  { key: "OF", field: "gOF", short: "外", label: "外野" },
  { key: "DH", field: "dhG", short: "DH", label: "DH" },
  { key: "PH", field: "gPH", short: "打/走", label: "代打・代走" }
];

function normalizeBatterPosGameKey(posKey, posName = "") {
  const key = String(posKey || "").trim().toUpperCase();
  const name = String(posName || "").trim();
  if (key === "PH" || name.includes("代打") || name.includes("代走")) return "PH";
  if (key === "DH" || key === "指" || name.includes("指名")) return "DH";
  if (key === "C" || key === "捕" || name.includes("捕手")) return "C";
  if (key === "1B" || key === "一" || name.includes("一塁")) return "1B";
  if (key === "2B" || key === "二" || name.includes("二塁")) return "2B";
  if (key === "3B" || key === "三" || name.includes("三塁")) return "3B";
  if (key === "SS" || key === "遊" || name.includes("遊撃")) return "SS";
  if (["OF", "LF", "CF", "RF", "外", "左", "中", "右"].includes(key) || name.includes("外野") || name.includes("左翼") || name.includes("中堅") || name.includes("右翼")) return "OF";
  return "OF";
}

function recordBatterPosGame(targetStats, posKey, posName = "") {
  if (!targetStats || typeof targetStats !== "object") return;
  const norm = normalizeBatterPosGameKey(posKey, posName);
  const meta = BATTER_POS_GAME_META.find(m => m.key === norm);
  if (!meta) return;
  targetStats[meta.field] = (Number(targetStats[meta.field]) || 0) + 1;
}

function getBatterPosGamesMap(statsObj, fallbackPosKey = "", fallbackPosName = "") {
  const out = { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 };
  if (!statsObj || typeof statsObj !== "object") return out;
  let explicitFieldSum = 0;
  BATTER_POS_GAME_META.forEach(m => {
    const val = Math.max(0, Math.round(Number(statsObj[m.field]) || 0));
    out[m.key] = val;
    if (m.key !== "DH") explicitFieldSum += val;
  });
  const totalG = Math.max(0, Math.round(Number(statsObj.g) || 0));
  if (totalG > 0 && explicitFieldSum === 0) {
    const fb = normalizeBatterPosGameKey(fallbackPosKey || statsObj.posKey, fallbackPosName || statsObj.posName);
    const dh = Math.min(totalG, out.DH);
    if (fb === "DH") {
      out.DH = totalG;
    } else {
      out.DH = dh;
      out[fb] = Math.max(0, totalG - dh);
    }
  }
  return out;
}

function mergeBatterPosGamesMaps(dst, src) {
  const target = dst || { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 };
  if (!src) return target;
  BATTER_POS_GAME_META.forEach(m => {
    target[m.key] = (target[m.key] || 0) + (src[m.key] || 0);
  });
  return target;
}

function getBatterPosGamesEntries(posMap) {
  if (!posMap || typeof posMap !== "object") return [];
  return BATTER_POS_GAME_META
    .map((m, idx) => ({ ...m, count: Math.max(0, Math.round(Number(posMap[m.key]) || 0)), order: idx }))
    .filter(item => item.count > 0)
    .sort((a, b) => (b.count - a.count) || (a.order - b.order));
}

function formatBatterPosGamesText(posMapOrStats, fallbackPosKey = "", fallbackPosName = "", options = {}) {
  const isAlreadyMap = posMapOrStats && typeof posMapOrStats === "object"
    && posMapOrStats.g === undefined && posMapOrStats.ab === undefined
    && (posMapOrStats["2B"] !== undefined || posMapOrStats.SS !== undefined || posMapOrStats.DH !== undefined);
  const map = isAlreadyMap
    ? posMapOrStats
    : getBatterPosGamesMap(posMapOrStats, fallbackPosKey, fallbackPosName);
  const entries = getBatterPosGamesEntries(map);
  if (entries.length === 0) return "";
  const compact = Boolean(options.compact);
  const sep = options.sep || " / ";
  if (compact) {
    return entries.map(e => `${e.short}${e.count}`).join(sep);
  }
  const unit = options.unit !== undefined ? options.unit : "試合";
  return entries.map(e => `${e.label} ${e.count}${unit}`).join(sep);
}

function getCareerBatterPosGamesMap(p = (typeof player !== "undefined" ? player : null), options = {}) {
  const acc = { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 };
  if (!p || p.isPitcher) return acc;
  const leagueFilter = options.leagueFilter || null;
  const includeCurrent = options.includeCurrent !== false;
  const resolveLg = (row) => {
    const tn = String((row && row.teamName) || "");
    if (typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === tn) || tn === "MLB") return "MLB";
    if (typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(m => m.name === tn)) return "KBO";
    if (typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(m => m.name === tn)) return "CPBL";
    return (row && row.leagueMode) || "NPB";
  };

  (Array.isArray(p.history) ? p.history : []).forEach(h => {
    if (!h || h.isSeasonTotalRow || h.isSeasonTotal) return;
    const tn = String(h.teamName || "");
    if (tn.includes("兵役") || tn.includes("尚武")) return;
    if (leagueFilter && resolveLg(h) !== leagueFilter) return;
    const s1 = h.stats1 || h.s1 || {};
    if ((s1.g || 0) <= 0) return;
    mergeBatterPosGamesMaps(acc, getBatterPosGamesMap(s1, h.posKey || "", h.posName || h.pos || ""));
  });

  if (includeCurrent && !p.isRetired && !p._inOffseasonWrap) {
    const curLg = p.leagueMode || "NPB";
    if (!leagueFilter || curLg === leagueFilter) {
      const stints = Array.isArray(p.currentSeasonStints) ? p.currentSeasonStints : [];
      if (stints.length > 0 && typeof diffStatObjects === "function") {
        stints.forEach(st => {
          if (!st || !st.stats1 || (st.stats1.g || 0) <= 0) return;
          if (leagueFilter && (st.leagueMode || curLg) !== leagueFilter) return;
          mergeBatterPosGamesMaps(acc, getBatterPosGamesMap(st.stats1, st.posKey || p.posKey, st.posName || p.posName));
        });
        const curStint1 = diffStatObjects(p.current1, p.stintBase1);
        if ((curStint1.g || 0) > 0) {
          mergeBatterPosGamesMaps(acc, getBatterPosGamesMap(curStint1, p.posKey, p.posName));
        }
      } else if (p.current1 && (p.current1.g || 0) > 0) {
        mergeBatterPosGamesMaps(acc, getBatterPosGamesMap(p.current1, p.posKey, p.posName));
      }
    }
  }
  return acc;
}

const PITCHER_ROLE_GAME_META = [
  { key: "SP",     field: "gs",      short: "先",   label: "先発",       pillCls: "" },
  { key: "CLOSER", field: "gCloser", short: "抑",   label: "抑え",       pillCls: "is-closer" },
  { key: "SETUP",  field: "gSetup",  short: "勝パ", label: "勝ちパターン", pillCls: "is-setup" },
  { key: "MIDDLE", field: "gMiddle", short: "中継", label: "接戦・中継ぎ", pillCls: "is-relief" },
  { key: "MOPUP",  field: "gMopup",  short: "敗処", label: "敗戦処理",   pillCls: "is-mopup" },
  { key: "RELIEF", field: null,      short: "救",   label: "救援",       pillCls: "is-relief" }
];

function normalizePitcherRoleGameKey(roleOrTier) {
  const raw = String(roleOrTier || "").trim().toUpperCase();
  if (raw === "SP" || raw === "先発" || raw === "先発投手") return "SP";
  if (raw === "CLOSER" || raw === "FARM_CLOSER" || raw === "CP" || raw.includes("抑え") || raw.includes("守護神")) return "CLOSER";
  if (raw === "SETUP" || raw.includes("セットアッパー") || raw.includes("勝ちパターン")) return "SETUP";
  if (raw === "MOPUP" || raw.includes("敗戦処理") || raw.includes("ビハインド") || raw.includes("ロング")) return "MOPUP";
  if (raw === "MIDDLE" || raw === "RP" || raw.includes("中継ぎ")) return "MIDDLE";
  return "MIDDLE";
}

function recordPitcherRoleGame(targetStats, roleOrTier) {
  if (!targetStats || typeof targetStats !== "object") return;
  const norm = normalizePitcherRoleGameKey(roleOrTier);
  const meta = PITCHER_ROLE_GAME_META.find(m => m.key === norm);
  if (!meta || !meta.field || meta.key === "SP") return;
  targetStats[meta.field] = (Number(targetStats[meta.field]) || 0) + 1;
}

function getPitcherRoleGamesMap(statsObj, fallbackPosName = "") {
  const out = { SP: 0, CLOSER: 0, SETUP: 0, MIDDLE: 0, MOPUP: 0, RELIEF: 0 };
  if (!statsObj || typeof statsObj !== "object") return out;
  const totalG = Math.max(0, Math.round(Number(statsObj.g) || 0));
  const spCount = Math.min(totalG, Math.max(0, Math.round(Number(statsObj.gs) || 0)));
  out.SP = spCount;
  out.CLOSER = Math.max(0, Math.round(Number(statsObj.gCloser) || 0));
  out.SETUP = Math.max(0, Math.round(Number(statsObj.gSetup) || 0));
  out.MIDDLE = Math.max(0, Math.round(Number(statsObj.gMiddle) || 0));
  out.MOPUP = Math.max(0, Math.round(Number(statsObj.gMopup) || 0));

  const relTotal = Math.max(0, totalG - spCount);
  const explicitRelSum = out.CLOSER + out.SETUP + out.MIDDLE + out.MOPUP;
  if (relTotal > explicitRelSum) {
    const unrecorded = relTotal - explicitRelSum;
    if (explicitRelSum === 0) {
      const sv = Number(statsObj.sv) || 0;
      const hld = Number(statsObj.hld) || 0;
      const pos = String(fallbackPosName || "");
      if (pos.includes("抑え") || (sv >= 10 && hld < 5)) {
        out.CLOSER = unrecorded;
      } else if (hld >= 15) {
        out.SETUP = unrecorded;
      } else {
        out.RELIEF = unrecorded;
      }
    } else {
      out.RELIEF = unrecorded;
    }
  }
  return out;
}

function mergePitcherRoleGamesMaps(dst, src) {
  const target = dst || { SP: 0, CLOSER: 0, SETUP: 0, MIDDLE: 0, MOPUP: 0, RELIEF: 0 };
  if (!src) return target;
  PITCHER_ROLE_GAME_META.forEach(m => {
    target[m.key] = (target[m.key] || 0) + (src[m.key] || 0);
  });
  return target;
}

function getPitcherRoleGamesEntries(roleMap) {
  if (!roleMap || typeof roleMap !== "object") return [];
  return PITCHER_ROLE_GAME_META
    .map((m, idx) => ({ ...m, count: Math.max(0, Math.round(Number(roleMap[m.key]) || 0)), order: idx }))
    .filter(item => item.count > 0)
    .sort((a, b) => (b.count - a.count) || (a.order - b.order));
}

function formatPitcherRoleGamesText(roleMapOrStats, fallbackPosName = "", options = {}) {
  const isAlreadyMap = roleMapOrStats && typeof roleMapOrStats === "object"
    && roleMapOrStats.g === undefined && roleMapOrStats.ipOuts === undefined
    && (roleMapOrStats.SP !== undefined || roleMapOrStats.CLOSER !== undefined || roleMapOrStats.SETUP !== undefined || roleMapOrStats.MOPUP !== undefined);
  const map = isAlreadyMap
    ? roleMapOrStats
    : getPitcherRoleGamesMap(roleMapOrStats, fallbackPosName);
  const entries = getPitcherRoleGamesEntries(map);
  if (entries.length === 0) return "";
  const compact = Boolean(options.compact);
  const sep = options.sep || " / ";
  if (compact) {
    return entries.map(e => `${e.short}${e.count}`).join(sep);
  }
  const unit = options.unit !== undefined ? options.unit : "試合";
  return entries.map(e => `${e.label} ${e.count}${unit}`).join(sep);
}

function getCareerPitcherRoleGamesMap(p = (typeof player !== "undefined" ? player : null), options = {}) {
  const acc = { SP: 0, CLOSER: 0, SETUP: 0, MIDDLE: 0, MOPUP: 0, RELIEF: 0 };
  if (!p || !p.isPitcher) return acc;
  const leagueFilter = options.leagueFilter || null;
  const includeCurrent = options.includeCurrent !== false;
  const resolveLg = (row) => {
    const tn = String((row && row.teamName) || "");
    if (typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === tn) || tn === "MLB") return "MLB";
    if (typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(k => k.name === tn)) return "KBO";
    if (typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(c => c.name === tn)) return "CPBL";
    return (row && row.leagueMode) || "NPB";
  };

  (Array.isArray(p.history) ? p.history : []).forEach(h => {
    if (!h || h.isSeasonTotalRow || h.isSeasonTotal) return;
    const tn = String(h.teamName || "");
    if (tn.includes("兵役") || tn.includes("尚武")) return;
    if (leagueFilter && resolveLg(h) !== leagueFilter) return;
    const s1 = h.stats1 || h.s1 || {};
    if ((s1.g || 0) <= 0) return;
    mergePitcherRoleGamesMaps(acc, getPitcherRoleGamesMap(s1, h.posName || h.pos || ""));
  });

  if (includeCurrent && !p.isRetired && !p._inOffseasonWrap) {
    const curLg = p.leagueMode || "NPB";
    if (!leagueFilter || curLg === leagueFilter) {
      const stints = Array.isArray(p.currentSeasonStints) ? p.currentSeasonStints : [];
      if (stints.length > 0 && typeof diffStatObjects === "function") {
        stints.forEach(st => {
          if (!st || !st.stats1 || (st.stats1.g || 0) <= 0) return;
          if (leagueFilter && (st.leagueMode || curLg) !== leagueFilter) return;
          mergePitcherRoleGamesMaps(acc, getPitcherRoleGamesMap(st.stats1, st.posName || p.posName));
        });
        const curStint1 = diffStatObjects(p.current1, p.stintBase1);
        if ((curStint1.g || 0) > 0) {
          mergePitcherRoleGamesMaps(acc, getPitcherRoleGamesMap(curStint1, p.posName));
        }
      } else if (p.current1 && (p.current1.g || 0) > 0) {
        mergePitcherRoleGamesMaps(acc, getPitcherRoleGamesMap(p.current1, p.posName));
      }
    }
  }
  return acc;
}

/**
 * KBO外国人・アジアクオーター枠の規定年俸上限（万円）を返す。
 * - アジア枠: 初年度20万ドル(約3,000万円)、再契約ごとに+10万ドル(約1,500万円)
 * - 通常外国人枠: 初年度100万ドル(1.5億円)、2年目以降1.2〜2.2億円（エース・タイトル級で最大3.0億円＝200万ドル）
 */
function getKboSalaryCap(p = player) {
  if (!p || p.leagueMode !== "KBO") return 100000;
  if (typeof isForeignPlayerInLeague === "function" && !isForeignPlayerInLeague(p, "KBO")) {
    return 100000; // 韓国出身ローカル選手は外国人枠上限の対象外
  }
  const years = Math.max(1, p.kboYearsCount || 1);
  if (p.kboSlotType === "FOREIGN") {
    return years === 1 ? 15000 : Math.min(30000, 20000 + (years - 2) * 5000);
  }
  return 3000 + (years - 1) * 1500;
}

/**
 * 外国人枠（NPB・KBO・CPBL）専用の年齢衰えディスカウント倍率。
 * タイトル獲得・MVP級の活躍時は減衰を +0.08 緩和する（上限 1.00）。
 */
function getForeignAgeDiscount(age, isOutstanding = false) {
  const a = age || 25;
  let base = 1.00;
  if (a <= 32) base = 1.00;
  else if (a === 33) base = 0.93;
  else if (a === 34) base = 0.88;
  else if (a === 35) base = 0.80;
  else if (a === 36) base = 0.72;
  else if (a === 37) base = 0.62;
  else if (a === 38) base = 0.54;
  else base = 0.42;
  return isOutstanding ? Math.min(1.00, Number((base + 0.08).toFixed(2))) : base;
}

/**
 * 35歳以上の外国人選手に対する他球団オファー確率の減衰倍率。
 */
function getForeignAgeOfferProbMult(age) {
  const a = age || 25;
  if (a >= 39) return 0.15;
  if (a >= 37) return 0.40;
  if (a >= 35) return 0.70;
  return 1.00;
}

function getMlbServiceYears(p = player) {
  if (!p) return 0;
  if (typeof p.mlbServiceDays === "number") {
    return Math.floor(p.mlbServiceDays / 172);
  }
  return Math.max(0, (p.mlbYearsCount || 1) - 1);
}

function addMlbServiceDay() {
  const isMlbActiveOrIL = player && player.leagueMode === "MLB"
    && (player.mlbRosterStatus === "MAJOR" || player.mlbIlStatus === "15_DAY" || player.mlbIlStatus === "60_DAY");
  if (!isMlbActiveOrIL) return;
  player.mlbMajorGamesThisYear = (player.mlbMajorGamesThisYear || 0) + 1;
  if (typeof player.mlbServiceDays !== "number") {
    player.mlbServiceDays = Math.max(0, ((player.mlbYearsCount || 1) - 1) * 172);
  }
  const curSeasonDays = player.mlbSeasonServiceDays || 0;
  if (curSeasonDays >= 172) return;
  // メジャー登録172日＝1.000年（26人枠＆IL在籍日のみ加算、年間上限172日）
  let add = 1;
  if (player.mlbMajorGamesThisYear % 7 === 0) add += 1;
  const actualAdd = Math.min(172 - curSeasonDays, add);
  player.mlbSeasonServiceDays = curSeasonDays + actualAdd;
  player.mlbServiceDays += actualAdd;
}

function getCurrentTeamConsecutiveYears(p = player) {
  if (!p) return 0;
  const curTeamName = getTeamInfo(p.teamKey)?.name || "";
  if (!curTeamName) return 1;
  const years = new Set();
  if (p.current1 && p.current1.teamG > 0) {
    years.add(p.calendarYear != null ? p.calendarYear : "__CURRENT__");
  }
  const hist = Array.isArray(p.history) ? p.history : [];
  for (let i = hist.length - 1; i >= 0; i--) {
    const h = hist[i];
    if (h && h.teamName === curTeamName) {
      years.add(h.year != null ? h.year : `idx_${i}`);
    } else {
      break;
    }
  }
  return Math.max(1, years.size);
}

function hasMlbTradeVetoRight(p = player, targetTeamKey = null) {
  if (!p || p.leagueMode !== "MLB") return { canVeto: false, type: "NONE", isLimited: false, reason: "" };
  const srvYears = getMlbServiceYears(p);
  const histYears = getCurrentTeamConsecutiveYears(p);
  const trackedYears = typeof p.mlbSameTeamYears === "number" ? Math.max(0, p.mlbSameTeamYears) : histYears;
  const teamConsYears = p.tradedMidSeasonThisYear ? 0 : trackedYears;
  const is10and5 = srvYears >= 10 && teamConsYears >= 5;
  const sal = p.mlbMajorSalary || p.salary || 0;
  const yrsLeft = p.contractYearsLeft || 0;
  const hasExplicitNTC = Boolean(p.hasNoTradeClause || p.hasMlbNoTradeClause);
  const isQualifyingMulti = p.mlbContractType === "MAJOR_GUARANTEED" && (p.isMultiYearContract || yrsLeft >= 2);

  if (is10and5) {
    return {
      canVeto: true,
      type: "10_AND_5",
      isLimited: false,
      reason: `10-5ルール（MLB在籍${srvYears}年＆現球団連続${teamConsYears}年）`
    };
  }

  // フルNTC（超大型契約：年俸35億円以上または残5年以上のNTC付き契約）
  const isFullNTC = (hasExplicitNTC && (sal >= 350000 || yrsLeft >= 5)) ||
    (isQualifyingMulti && sal >= 350000);
  if (isFullNTC) {
    return {
      canVeto: true,
      type: "FULL_NTC",
      isLimited: false,
      reason: "大型契約の完全ノートレード条項（フルNTC）"
    };
  }

  // 限定NTC（10球団拒否リスト：中堅大型契約 20〜35億円帯または3〜4年NTC）
  const isLimitedNTC = hasExplicitNTC || (isQualifyingMulti && sal >= 200000);
  if (isLimitedNTC) {
    if (!targetTeamKey) {
      return {
        canVeto: true,
        type: "LIMITED_NTC",
        isLimited: true,
        onBlockedList: true,
        reason: "限定ノートレード条項（10球団拒否リスト）"
      };
    }
    const tProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(targetTeamKey, p) : { phase: "BALANCED", marketTier: "MID" };
    // 現実の10球団拒否リスト傾向：再建・小市場球団はリスト入りしやすく、優勝候補ビッグマーケットはリスト外になりやすい
    let blockProb = 0.35;
    if (tProf.phase === "SELLER" || tProf.marketTier === "SMALL") blockProb = 0.55;
    else if (tProf.phase === "BUYER" && tProf.marketTier === "BIG") blockProb = 0.20;
    const onList = Math.random() < blockProb;
    if (onList) {
      return {
        canVeto: true,
        type: "LIMITED_NTC",
        isLimited: true,
        onBlockedList: true,
        reason: "限定ノートレード条項（10球団拒否リスト該当）"
      };
    }
    return {
      canVeto: false,
      type: "LIMITED_NTC",
      isLimited: true,
      onBlockedList: false,
      reason: "限定NTC（移籍先は10球団拒否リスト外）"
    };
  }
  return { canVeto: false, type: "NONE", isLimited: false, reason: "" };
}

function pickMlbTradeBuyerTeam(p, candidateKeys, isHighSalary = false) {
  if (!candidateKeys || candidateKeys.length === 0) return null;
  const weights = candidateKeys.map(t => {
    const prof = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(t, p) : { phase: "BALANCED", marketTier: "MID" };
    let w = 1.0;
    if (isHighSalary) {
      if (prof.marketTier === "BIG") w = 4.5;
      else if (prof.marketTier === "MID") w = 2.2;
      else w = 0.6;
    } else {
      if (prof.marketTier === "BIG") w = 2.5;
      else if (prof.marketTier === "MID") w = 2.0;
      else w = 1.4;
    }
    if (prof.phase === "BUYER") w *= 1.5;
    return w;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * totalW;
  for (let i = 0; i < candidateKeys.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidateKeys[i];
  }
  return candidateKeys[candidateKeys.length - 1];
}

function evaluateMlbTradeFinancials(p, fromTeamKey, toTeamKey, isDeadline = true) {
  const sal = p.mlbMajorSalary || p.salary || 0;
  const yrsLeft = Math.max(1, p.contractYearsLeft || 1);
  const isRental = Boolean(isDeadline && (p.contractYearsLeft || 0) <= 1);
  const toProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(toTeamKey, p) : { marketTier: "MID", phase: "BUYER" };

  // 売り手球団による年俸負担（Salary Retention / Cash Considerations）
  // 2023年メッツのシャーザー・バーランダー放出等をモデルに、高額契約・複数年契約で発生
  let retentionPct = 0;
  let retainedTotal = 0;
  const remainingScale = isDeadline ? (0.35 + Math.max(0, yrsLeft - 1)) : yrsLeft;
  const remainingMoney = Math.round(sal * remainingScale);
  const needsRetention = (sal >= 250000) || (yrsLeft >= 2 && sal >= 180000);
  if (needsRetention) {
    if (toProf.marketTier === "SMALL") {
      retentionPct = Math.round((50 + Math.random() * 20) / 5) * 5; // 50〜70%
    } else if (toProf.marketTier === "MID") {
      retentionPct = Math.round((30 + Math.random() * 25) / 5) * 5; // 30〜55%
    } else if (!isRental && sal >= 320000) {
      retentionPct = Math.round((20 + Math.random() * 25) / 5) * 5; // BIG球団でも超高額複数年は20〜45%負担あり
    }
    if (retentionPct > 0) {
      retainedTotal = Math.max(10000, Math.round((remainingMoney * (retentionPct / 100)) / 1000) * 1000);
    }
  }

  // NTC/10-5破棄交渉の移籍ボーナス（Assignment Bonus：1.5億〜4.5億円規模）
  const baseBonus = sal >= 350000 ? 35000 : (sal >= 250000 ? 25000 : 15000);
  const waiverBonus = Math.round((baseBonus + Math.random() * 10000) / 5000) * 5000;
  const waiverAcceptProb = toProf.marketTier === "BIG" ? 0.82 : (toProf.marketTier === "MID" ? 0.72 : 0.58);

  return {
    isRental,
    retentionPct,
    retainedTotal,
    waiverBonus,
    waiverAcceptProb,
    buyerMarketTier: toProf.marketTier
  };
}

function getMlbMinorLevel(p = player) {
  if (!p) return "3A";
  if (p.mlbMinorLevel === "DSL" || p.mlbMinorLevel === "R" || p.mlbMinorLevel === "1A" || p.mlbMinorLevel === "2A" || p.mlbMinorLevel === "3A") {
    return p.mlbMinorLevel;
  }
  return "3A";
}

function getMlbMinorScheduleRate(level) {
  if (level === "DSL") return 0.48; // 約72〜78試合
  if (level === "R") return 0.37;   // 約60試合
  if (level === "1A") return 0.815; // 132試合
  if (level === "2A") return 0.852; // 138試合
  return 0.926;                     // 3A: 150試合
}

function getMlbMinorLevelRank(level) {
  if (level === "DSL") return 0;
  if (level === "R") return 1;
  if (level === "1A") return 2;
  if (level === "2A") return 3;
  return 4;
}

function getMlbMinorSalaryByLevel(level, cType, p = player) {
  // 2026年CBA水準準拠：
  // 1. ベテラン招待選手(NRI: MINOR_INVITE / SPLIT_CONTRACT の3A招待組):
  //    標準デプス 1,500〜2,500万 / 元MLB実績者・元NPB主力 2,500〜5,000万
  // 2. 40人枠マイナー: 初年度かつMLB出場歴なし 950万($63,600) / MLB出場歴ありまたは2年目以降 1,900万($127,100)
  // 3. 非40人枠マイナー: DSL 120 / R 300 / 1A 400 / 2A 480 / 3A 560万円
  const has40Man = Boolean(p && p.mlbHasReached40Man);
  const hasMlbExp = Boolean(p && ((p.career1?.g || 0) >= 1 || (p.mlbServiceDays || 0) >= 1));
  const yearsOn40 = (p && typeof p.mlb40ManYearsCount === "number") ? p.mlb40ManYearsCount : 1;
  const cba40Sal = (hasMlbExp || yearsOn40 >= 2) ? 1900 : 950;

  const isVeteranNriType = (cType === "MINOR_INVITE" || cType === "SPLIT_CONTRACT")
    && level === "3A"
    && p
    && ((p.age || 25) >= 26 || hasMlbExp || Boolean(p.npbLastTeamKey || p.kboPostedFromTeamKey || p.cpblOriginTeam || p.hasPlayedNPB || p.hasPlayedKBO || p.hasPlayedCPBL));
  if (isVeteranNriType) {
    const vetPed = typeof getTopLeagueVeteranPedigree === "function" ? getTopLeagueVeteranPedigree(p) : null;
    const isStrongVetNri = Boolean(
      (vetPed && (vetPed.hasStrongMlbPedigree || vetPed.hasStrongNpbPedigree || vetPed.isMlbLegendTier || vetPed.hasEliteTopLeaguePedigree))
      || (p.career1?.g || 0) >= 60
      || (p.mlbServiceDays || 0) >= 172
    );
    const nriBase = isStrongVetNri
      ? Math.max(2500, Math.min(5000, p.mlbMinorSalary || 3000))
      : Math.max(1500, Math.min(2500, p.mlbMinorSalary || 1800));
    return has40Man ? Math.max(cba40Sal, nriBase) : nriBase;
  }
  if (has40Man) {
    return cba40Sal;
  }
  if (level === "DSL") return 120;
  if (level === "R") return 300;
  if (level === "1A") return 400;
  if (level === "2A") return 480;
  return 560;
}

function ensureMlbMinorByLevelMap(p = player) {
  if (!p) return null;
  const isP = Boolean(p.isPitcher);
  if (!p.current2ByLevel || typeof p.current2ByLevel !== "object") {
    p.current2ByLevel = {
      "DSL": createStatObject(isP),
      "R": createStatObject(isP),
      "1A": createStatObject(isP),
      "2A": createStatObject(isP),
      "3A": createStatObject(isP)
    };
  } else {
    ["DSL", "R", "1A", "2A", "3A"].forEach(lvl => {
      if (!p.current2ByLevel[lvl]) p.current2ByLevel[lvl] = createStatObject(isP);
    });
  }
  return p.current2ByLevel;
}

function ensureMlbContractOptionAndDeferredFields(p = player) {
  if (!p) return p;
  if (typeof p.hasMlbClubOption !== "boolean") p.hasMlbClubOption = false;
  if (typeof p.mlbClubOptionSalary !== "number" || !Number.isFinite(p.mlbClubOptionSalary)) p.mlbClubOptionSalary = 0;
  if (typeof p.mlbClubOptionBuyout !== "number" || !Number.isFinite(p.mlbClubOptionBuyout)) p.mlbClubOptionBuyout = 0;
  if (typeof p.mlbDeferredBalance !== "number" || !Number.isFinite(p.mlbDeferredBalance)) p.mlbDeferredBalance = 0;
  if (typeof p.mlbDeferredAnnualAmount !== "number" || !Number.isFinite(p.mlbDeferredAnnualAmount)) p.mlbDeferredAnnualAmount = 0;
  if (typeof p.mlbDeferredRatio !== "number" || !Number.isFinite(p.mlbDeferredRatio)) p.mlbDeferredRatio = 0;
  if (typeof p.mlbBuyoutGuaranteedYears !== "number" || !Number.isFinite(p.mlbBuyoutGuaranteedYears)) p.mlbBuyoutGuaranteedYears = 0;
  if (typeof p.mlbBuyoutGuaranteedAnnual !== "number" || !Number.isFinite(p.mlbBuyoutGuaranteedAnnual)) p.mlbBuyoutGuaranteedAnnual = 0;
  if (typeof p.mlbBuyoutRetiredSettlement !== "number" || !Number.isFinite(p.mlbBuyoutRetiredSettlement)) p.mlbBuyoutRetiredSettlement = 0;
  return p;
}

function addMinorLevelStatDelta(beforeSnap, afterObj) {
  if (!player || player.leagueMode !== "MLB") return;
  const map = ensureMlbMinorByLevelMap(player);
  const lvl = getMlbMinorLevel(player);
  const target = map[lvl];
  if (!target || !beforeSnap || !afterObj) return;
  for (const k in afterObj) {
    if (typeof afterObj[k] === "number") {
      const d = afterObj[k] - (beforeSnap[k] || 0);
      if (d !== 0) target[k] = (target[k] || 0) + d;
    }
  }
}

function updateMLBSplitEffectiveSalary() {
  if (!player || player.leagueMode !== "MLB") return;
  if (player.mlbHasReached40Man) {
    if (typeof player.mlb40ManYearsCount !== "number" || player.mlb40ManYearsCount < 1) {
      player.mlb40ManYearsCount = 1;
    }
  } else {
    player.mlb40ManYearsCount = 0;
  }
  const cType = player.mlbContractType || "MAJOR_GUARANTEED";
  const isVariable = cType === "SPLIT_CONTRACT" || cType === "MINOR_INVITE" || (cType === "UNDER_25_RULE" && getMlbServiceYears(player) < 3) || (player.mlbRosterStatus === "MINORS" && cType !== "MAJOR_GUARANTEED");
  if (!isVariable) {
    if (player.mlbRosterStatus === "MAJOR") {
      player.mlbMajorSalary = Math.max(12000, player.mlbMajorSalary || player.contractAnnualSalary || player.salary || 12000);
      player.salary = Math.max(12000, player.salary || player.mlbMajorSalary);
    }
    return;
  }

  const majSal = Math.max(12000, player.mlbMajorSalary || player.contractAnnualSalary || player.salary || 12000);
  const mLvl = getMlbMinorLevel(player);
  const levelSal = getMlbMinorSalaryByLevel(mLvl, cType, player);
  const minSal = player.mlbMinorSalary ? Math.max(levelSal, player.mlbMinorSalary) : levelSal;
  player.mlbMinorSalary = minSal;
  if (player.mlbRosterStatus === "MAJOR") {
    player.mlbMajorSalary = majSal;
    player.salary = Math.max(12000, majSal);
    return;
  }
  const teamG = Math.min(162, player.current1?.teamG || 0);
  const majG = Math.min(teamG, player.mlbMajorGamesThisYear || 0);
  const remG = Math.max(0, 162 - teamG);
  const projMajG = majG + (player.mlbRosterStatus === "MAJOR" ? remG : 0);
  const ratio = Math.max(0, Math.min(1, projMajG / 162));
  const effSal = Math.round((minSal + (majSal - minSal) * ratio) / 50) * 50;
  player.salary = Math.max(minSal, effSal);
}

function setActionButtonsDisabled(disabled) {
  const mBtn = document.getElementById("playMonthBtn");
  const sBtn = document.getElementById("playSeasonBtn");
  const mmBtn = document.getElementById("mobilePlayMonthBtn");
  const msBtn = document.getElementById("mobilePlaySeasonBtn");
  if (mBtn) mBtn.disabled = disabled;
  if (sBtn) sBtn.disabled = disabled;
  if (mmBtn) mmBtn.disabled = disabled;
  if (msBtn) msBtn.disabled = disabled;
}

function getMlbOptionsLeft(p = player) {
  if (!p) return 0;
  if (typeof p.mlbOptionsRemaining === "number") return Math.max(0, Math.min(3, p.mlbOptionsRemaining));
  if (typeof p.mlbOptionsLeft === "number") return Math.max(0, Math.min(3, p.mlbOptionsLeft));
  return 3;
}

/**
 * 40人枠選手が通常オプションでマイナー降格可能か判定する。
 * 非40人枠・ルール5選手・今季5回以上降格済み・オプション残0かつ今季未使用は不可。
 */
function canOptionMlbPlayerToMinors(p = player) {
  if (!p || p.leagueMode !== "MLB") return false;
  if (!p.mlbHasReached40Man) return false;
  if (p.isRule5Pick || p.isRule5PickThisYear) return false;
  if ((p._mlbOptionDemotionsThisSeason || 0) >= 5) return false;
  const rem = getMlbOptionsLeft(p);
  return rem > 0 || Boolean(p._mlbOptionUsedThisSeason || p.mlbOptionUsedThisYear);
}

/**
 * 1シーズン最大1回だけマイナーオプションを消費する。
 * 40人枠入り済・今季未使用・残数ありのときのみ消費して true を返す。
 */
function consumeMlbOptionOncePerSeason(p = player) {
  if (!p || p.leagueMode !== "MLB") return false;
  const synced = getMlbOptionsLeft(p);
  p.mlbOptionsRemaining = synced;
  p.mlbOptionsLeft = synced;
  if (!p.mlbHasReached40Man) return false;
  if (p._mlbOptionUsedThisSeason || p.mlbOptionUsedThisYear) {
    p._mlbOptionUsedThisSeason = true;
    p.mlbOptionUsedThisYear = true;
    return false;
  }
  if (synced <= 0) return false;
  p.mlbOptionsRemaining = Math.max(0, synced - 1);
  p.mlbOptionsLeft = p.mlbOptionsRemaining;
  p._mlbOptionUsedThisSeason = true;
  p.mlbOptionUsedThisYear = true;
  return true;
}

/**
 * MLBサービスタイム5年以上（860日以上）によるマイナー降格拒否権を保有しているか。
 */
function hasMlbMinorDemotionConsentRight(p = player) {
  if (!p) return false;
  return (p.mlbServiceDays || 0) >= 860;
}

function consumeMlbMinorOption(p = player) {
  return consumeMlbOptionOncePerSeason(p);
}

function isDhRuleActiveForPlayer(p = player) {
  if (!p) return false;
  if (p.leagueMode === "MLB" || p.leagueMode === "KBO" || p.leagueMode === "CPBL") return true;
  if (getTeamInfo(p.teamKey).league === "P") {
    if (typeof getEraInstitutionalRules === "function") {
      return getEraInstitutionalRules(p).hasPaDH;
    }
    return true;
  }
  // セ・リーグは2027年シーズンからDH制導入
  return (p.calendarYear || 2027) >= 2027;
}

/**
 * 他プロ1軍リーグ（NPB/MLB/KBO/CPBL）での主力実績有無を判定（新人王資格チェック用）
 */
function hasOtherProLeagueMainExperience(p, currentLeague) {
  if (!p) return false;
  const hist = Array.isArray(p.history) ? p.history : [];
  let otherAb = 0;
  let otherIpOuts = 0;
  const otherYears = new Set();
  hist.forEach(h => {
    if (!h) return;
    const rawTeamName = String(h.teamName || "");
    if (
      rawTeamName === "尚武フェニックス(兵役)" ||
      rawTeamName === "尚武(KBO兵役)" ||
      rawTeamName === "兵役服務（現役兵）" ||
      rawTeamName === "一般現役兵(実戦離脱)" ||
      rawTeamName.includes("兵役") ||
      rawTeamName.includes("尚武")
    ) return;
    const lg = h.leagueMode || "NPB";
    if (!WAR_LEAGUE_CONSTANTS[lg] || lg === currentLeague) return;
    const s1 = h.stats1 || {};
    otherAb += s1.ab || 0;
    otherIpOuts += s1.ipOuts || 0;
    if ((s1.g || 0) >= 20 && h.year) otherYears.add(h.year);
  });
  if (otherAb >= 130 || otherIpOuts >= 150 || otherYears.size >= 2) return true;
  if (currentLeague !== "NPB" && p.hasPlayedNPB && otherYears.size >= 1) return true;
  if (currentLeague !== "MLB" && p.hasPlayedMLB && otherYears.size >= 1) return true;
  return false;
}

function getPriorMlbVolume(p = player) {
  let mlbAb = 0;
  let mlbIpOuts = 0;
  const mlbNames = new Set(Object.values(mlbTeamsData || {}).map(t => t.name));
  const hist = Array.isArray(p?.history) ? p.history : [];
  hist.forEach(h => {
    const isMlbEntry = h.leagueMode === "MLB" || mlbNames.has(h.teamName);
    if (isMlbEntry && h.stats1) {
      mlbAb += h.stats1.ab || 0;
      mlbIpOuts += h.stats1.ipOuts || 0;
    }
  });
  const prevServiceDays = Math.max(0, (p?.mlbServiceDays || 0) - (p?.mlbSeasonServiceDays || 0));
  return { ab: mlbAb, ipOuts: mlbIpOuts, prevServiceDays };
}

const OVERSEAS_SURVIVAL_CONFIGS = {
  KBO_ASIA: {
    label: "KBO(アジア枠)",
    category: "KBO(アジア枠)",
    teams: ["LGツインズ", "斗山ベアーズ", "KTウィズ", "SSGランダーズ", "サムスン・ライオンズ", "起亜タイガース", "ロッテ・ジャイアンツ", "ハンファ・イーグルス", "NCダイノス", "キウム・ヒーローズ"],
    gamesBase: 144,
    avgAdj: 0.014,
    hrAdj: 0.005,
    eraAdj: 0.35,
    salaryRange: [2000, 4500],
    maxAge: 36,
    npbReturnBase: 8,
    ikuseiChanceMult: 0.25, // KBOからNPB復帰は支配下中心
    desc: "144試合制・高年俸（2,000〜4,500万）。KBO1軍で活躍すれば支配下契約でのNPB復帰が濃厚。"
  },
  CPBL: {
    label: "CPBL(台湾)",
    category: "CPBL(台湾プロ)",
    teams: ["中信兄弟", "統一ライオンズ", "楽天モンキーズ", "味全ドラゴンズ", "富邦ガーディアンズ", "台鋼ホークス"],
    gamesBase: 120,
    avgAdj: 0.024,
    hrAdj: 0.006,
    eraAdj: 0.45,
    salaryRange: [1200, 2800],
    maxAge: 36,
    npbReturnBase: 3,
    ikuseiChanceMult: 0.45,
    desc: "120試合制・打高投低環境（1,200〜2,800万）。野手は好成績を残しやすく、投手はタフな環境で評価される。"
  },
  US_INDIE: {
    label: "米独立リーグ",
    category: "米独立L(Atlantic等)",
    teams: ["ロングアイランド・ダックス", "ランカスター・ストーマーズ", "ヨーク・レボリューション", "ハイポイント・ロッカーズ", "ガストニア・ベースボール"],
    gamesBase: 126,
    avgAdj: -0.005,
    hrAdj: 0.008,
    eraAdj: 0.20,
    salaryRange: [200, 400],
    maxAge: 99,
    npbReturnBase: 3,
    ikuseiChanceMult: 0.65,
    mlbMinorChance: true, // 好成績でMLB傘下3A契約の可能性
    desc: "126試合制・ハングリー環境（200〜400万）。一芸・球威が伸びやすく、NPB復帰に加えMLBマイナー契約の可能性あり。"
  },
  MEXICO: {
    label: "メキシコL(LMB)",
    category: "メキシコL(LMB)",
    teams: ["ディアブロス・ロホス", "スルタネス・デ・モンテレイ", "レオーネス・デ・ユカタン", "ペリコス・デ・プエブラ", "ティフアナ・ブルズ"],
    gamesBase: 90,
    avgAdj: 0.036,
    hrAdj: 0.016,
    eraAdj: 0.85,
    salaryRange: [800, 2000],
    maxAge: 36,
    npbReturnBase: 7,
    ikuseiChanceMult: 0.45,
    desc: "90試合制・高地の超打高環境（800〜2,000万）。長打力と打率が跳ねやすく、ベテランの復活劇に向く。"
  },
  NPB_FARM_EXP: {
    label: "NPB二軍参入球団",
    category: "NPB二軍(1リーグ3地区)",
    teams: ["オイシックス新潟", "くふうハヤテ静岡"],
    gamesBase: 130,
    avgAdj: 0.002,
    hrAdj: 0.000,
    eraAdj: 0.00,
    salaryRange: [300, 600],
    maxAge: 34,
    npbReturnBase: 16,
    ikuseiChanceMult: 0.30,
    desc: "2026年〜のNPB二軍再編（1リーグ3地区制）に参加する球団。NPB1軍首脳陣・スカウトの前で直接アピールでき、支配下復帰率が高い。"
  }
};

// ============================================================================
// NPB・MLB リアル契約更改・年俸査定モジュール
// ============================================================================

const NPB_TEAM_FINANCE = [
  { key: "ソフトバンク", budgetFactor: 1.25, maxCap: 100000 },
  { key: "巨人",         budgetFactor: 1.22, maxCap: 95000 },
  { key: "阪神",         budgetFactor: 1.15, maxCap: 75000 },
  { key: "DeNA",         budgetFactor: 1.10, maxCap: 68000 },
  { key: "オリックス",   budgetFactor: 1.08, maxCap: 68000 },
  { key: "日本ハム",     budgetFactor: 1.05, maxCap: 62000 },
  { key: "楽天",         budgetFactor: 1.04, maxCap: 62000 },
  { key: "ヤクルト",     budgetFactor: 1.02, maxCap: 62000 },
  { key: "ロッテ",       budgetFactor: 0.96, maxCap: 55000 },
  { key: "西武",         budgetFactor: 0.95, maxCap: 55000 },
  { key: "広島",         budgetFactor: 0.93, maxCap: 55000 },
  { key: "中日",         budgetFactor: 0.91, maxCap: 50000 }
];

function getTeamFinanceProfile(teamName) {
  if (!teamName) return { budgetFactor: 1.0, maxCap: 55000 };
  let resolvedName = teamName;
  if (typeof ERA_TEAM_NAME_HISTORY !== "undefined" && typeof teamsData !== "undefined") {
    const histTk = Object.keys(ERA_TEAM_NAME_HISTORY).find(k =>
      ERA_TEAM_NAME_HISTORY[k].some(entry => entry.name === teamName || teamName.includes(entry.name))
    );
    if (histTk && teamsData[histTk]) {
      resolvedName = teamsData[histTk].name;
    }
  }
  const found = NPB_TEAM_FINANCE.find(t => resolvedName.includes(t.key));
  const base = found || { budgetFactor: 1.0, maxCap: 55000 };
  if (typeof teamsData !== "undefined" && typeof getTeamIdentityProfile === "function") {
    const tk = Object.keys(teamsData).find(k => teamsData[k].name === resolvedName || resolvedName.includes(teamsData[k].name));
    if (tk) {
      const prof = getTeamIdentityProfile(tk);
      const dynShift = ((prof.teamStrength || 4) - 4.0) * 0.03;
      return {
        budgetFactor: Math.max(0.85, Math.min(1.32, Math.round((base.budgetFactor + dynShift) * 100) / 100)),
        maxCap: base.maxCap
      };
    }
  }
  return base;
}

function isMonthlyMvpTitleName(name) {
  return typeof name === "string" && name.startsWith("月間MVP");
}

function getMonthlyMvpAwardsCount(titles = []) {
  if (!Array.isArray(titles)) return 0;
  return titles.reduce((sum, t) => {
    if (!t || !isMonthlyMvpTitleName(t.name)) return sum;
    const m = t.name.match(/×(\d+)/);
    return sum + (m ? Number(m[1]) : 1);
  }, 0);
}

function isSeasonMajorAwardTitleName(name) {
  return typeof name === "string" && !isMonthlyMvpTitleName(name) && (/^MVP|沢村賞|サイ・ヤング/.test(name));
}

function hasNpbDraftOrPlayHistory(p = player) {
  if (!p) return false;
  if (p.hasPlayedNPB === true) return true;
  if (typeof hasPlayedHomeLeague === "function") {
    return hasPlayedHomeLeague(p, "NPB");
  }
  if (p.hasEnteredNPBDraft || p.npbLastTeamKey) return true;
  if (Array.isArray(p.history) && typeof teamsData !== "undefined") {
    const npbTeamNames = new Set(Object.values(teamsData).map(t => t.name));
    if (p.history.some(h => h && (h.leagueMode === "NPB" || npbTeamNames.has(h.teamName)))) {
      return true;
    }
  }
  return false;
}

function getMlbCareerGames(p = player) {
  if (!p) return 0;
  let total = 0;
  if (Array.isArray(p.history)) {
    p.history.forEach(h => {
      if (h && h.leagueMode === "MLB" && h.stats1) {
        total += Number(h.stats1.g || 0);
      }
    });
  }
  if (p.leagueMode === "MLB" && p.current1) {
    total += Number(p.current1.g || 0);
  }
  return total;
}

function getMlbYearsWithGames(p = player) {
  if (!p) return 0;
  let yrs = 0;
  if (Array.isArray(p.history)) {
    p.history.forEach(h => {
      if (h && h.leagueMode === "MLB" && h.stats1 && (h.stats1.g || 0) >= 1) {
        yrs += 1;
      }
    });
  }
  if (p.leagueMode === "MLB" && p.current1 && (p.current1.g || 0) >= 1) {
    yrs += 1;
  }
  return yrs;
}

function recordReleaseYear(p = player) {
  if (!p) return;
  const yr = p.calendarYear || 2026;
  if (!Array.isArray(p.recentReleaseYears)) p.recentReleaseYears = [];
  if (!p.recentReleaseYears.includes(yr)) {
    p.recentReleaseYears.push(yr);
  }
  p.recentReleaseYears = p.recentReleaseYears.filter(y => y >= yr - 5);
}

function estimateCurrentMonth(p = player) {
  if (!p) return 11;
  const maxG = p.leagueMode === "MLB" ? 162 : (p.leagueMode === "KBO" ? 144 : (p.leagueMode === "CPBL" ? 120 : 143));
  const curG = p.current1?.teamG || 0;
  if (curG <= 0) return 3;
  if (curG >= maxG) return 11;
  return Math.max(4, Math.min(10, Math.round(4 + (curG / maxG) * 6)));
}

/**
 * プレイヤーがプロとして元々所属していたリーグ（原点リーグ）を返す
 */
function getOriginLeagueMode(p = player) {
  if (!p) return "NPB";
  const hist = Array.isArray(p.history) ? p.history : [];
  const firstPro = hist.find(h => h && (h.leagueMode === "NPB" || h.leagueMode === "MLB" || h.leagueMode === "KBO" || h.leagueMode === "CPBL"));
  if (firstPro) return firstPro.leagueMode;
  if (p.hasPlayedNPB) return "NPB";
  if (p.hasPlayedKBO) return "KBO";
  if (p.hasPlayedCPBL) return "CPBL";
  if (p.hasPlayedMLB) return "MLB";
  return typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(p) : (p.leagueMode || "NPB");
}

function getLeagueTotalGamesForMode(leagueMode) {
  if (leagueMode === "MLB") return 162;
  if (leagueMode === "KBO") return 144;
  if (leagueMode === "CPBL") return 120;
  if (leagueMode === "JP_INDIE") return 68;
  if (leagueMode === "NPB_FARM_EXP") return 130;
  return 143;
}

function getLeagueMonthEndTeamG(leagueMode, monthNo) {
  const maxG = getLeagueTotalGamesForMode(leagueMode);
  const m = Math.max(0, Math.min(6, Math.round(monthNo || 0)));
  if (m === 0) return 0;
  if (m >= 6) return maxG;
  const chunkMax = Math.max(1, Math.ceil(maxG / 6));
  return Math.min(maxG, chunkMax * m);
}

function resolveCompletedSeasonMonthNo(p = player, leagueModeOverride = null, teamGOverride = null) {
  if (!p) return 0;
  const recordedCount = Array.isArray(p.currentMonthlyStats) ? p.currentMonthlyStats.length : 0;
  if (recordedCount > 0) {
    const lastEntry = p.currentMonthlyStats[recordedCount - 1];
    const lastNo = (lastEntry && typeof lastEntry.monthNo === "number") ? lastEntry.monthNo : recordedCount;
    return Math.max(1, Math.min(6, lastNo));
  }
  const lg = leagueModeOverride || p.leagueMode || "NPB";
  const curG = typeof teamGOverride === "number" ? teamGOverride : (p.current1?.teamG || 0);
  if (curG <= 0) return 0;
  const maxG = getLeagueTotalGamesForMode(lg);
  const chunkMax = Math.max(1, Math.ceil(maxG / 6));
  return Math.max(1, Math.min(6, Math.ceil(curG / chunkMax)));
}

function clearForeignLeagueTransientState(targetLeague = "NPB") {
  if (!player) return;
  if (targetLeague !== "JP_INDIE") {
    player.indieYearsInRow = 0;
  }
  if (targetLeague !== "MLB") {
    const carryOpts = typeof player.mlbOptionsRemaining === "number"
      ? player.mlbOptionsRemaining
      : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : null);
    if (carryOpts !== null) {
      player._savedMlbOptionsRemaining = Math.max(0, Math.min(3, carryOpts));
    }
    player.mlbRosterStatus = null;
    player.mlbIlStatus = null;
    player.mlbMinorLevel = null;
    player.mlbYearsAtCurrentLevel = 0;
    player.mlbContractType = null;
    player.mlbSignedAsMinorFAOrReleased = false;
    player.isRule5PickThisYear = false;
    player._mlbOptionUsedThisSeason = false;
    player.mlbOptionUsedThisYear = false;
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
    player.rehabGamesLeft = 0;
    player.injuryGamesLeft = 0;
    player.midSeasonDfaExited = false;
  } else {
    player._mlbOptionDemotionsThisSeason = 0;
    player._mlbMinorMonthsThisSeason = 0;
  }
  if (targetLeague !== "KBO") {
    player.kboSlotType = null;
    player.kboSubForeignCheckedThisYear = false;
  }
  if (targetLeague === "MLB" || targetLeague === "KBO") {
    player.isIkusei = false;
    player.ikuseiYears = 0;
    player.ikuseiType = "NONE";
  }
}

function cleanupMlbStatusOnLeave(targetLeague = "NPB") {
  clearForeignLeagueTransientState(targetLeague);
}

/**
 * 国・リーグを跨ぐ移籍時の状態遷移・枠判定・途中移籍時の前半成績確定＆リセットを共通化する。
 * @param {string} targetLg
 * @param {object} [opts]
 */
function applyCrossLeagueTransition(targetLg, opts = {}) {
  if (!player || !targetLg) return;
  const prevLeague = player.leagueMode;
  let scaledStartTeamG = null;

  if (opts.midSeasonReason && prevLeague && prevLeague !== targetLg) {
    const prevTeamName = getTeamInfo(player.teamKey).name;
    const prevTeamG = player.current1 ? (player.current1.teamG || 0) : 0;
    const completedMonthNo = resolveCompletedSeasonMonthNo(player, prevLeague, prevTeamG);
    if (completedMonthNo > 0) {
      scaledStartTeamG = getLeagueMonthEndTeamG(targetLg, completedMonthNo);
    }
    const stintsPrev = Array.isArray(player.currentSeasonStints) ? player.currentSeasonStints : [];
    const curStint1 = diffStatObjects(player.current1, player.stintBase1);
    const curStint2 = diffStatObjects(player.current2, player.stintBase2);
    const snap1 = player.current1 ? { ...player.current1 } : {};
    const snap2 = player.current2 ? { ...player.current2 } : {};
    let pushedAnyStint = false;
    if (!Array.isArray(player.history)) player.history = [];
    stintsPrev.forEach((st, idx) => {
      const isCont = idx > 0;
      const stLeague = st.leagueMode || prevLeague;
      const stTeamName = st.teamName || prevTeamName;
      const stWar = (typeof st.war === "number")
        ? { war: st.war, batWar: st.batWar ?? null, pitWar: st.pitWar ?? null }
        : calculateHistoryRecordWAR({ leagueMode: stLeague, teamName: stTeamName, posName: st.posName || player.posName, posKey: st.posKey || player.posKey, stats1: st.stats1 || {} }, player);
      player.history.push({
        year: st.year || player.calendarYear,
        age: st.age || player.age,
        leagueMode: stLeague,
        teamName: stTeamName,
        teamRank: null,
        uniformNumber: st.uniformNumber ?? null,
        contractStatus: st.contractStatus || ((stLeague === "NPB" || stLeague === "CPBL") ? (player.isIkusei ? "ikusei" : "shihaika") : "shihaika"),
        posName: st.posName || player.posName,
        posKey: st.posKey || player.posKey,
        lineupLabel: st.lineupLabel || "",
        salary: isCont ? 0 : (st.salary || player.salary),
        isMultiYear: st.isMultiYear !== undefined ? Boolean(st.isMultiYear) : Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1),
        isContinuationStint: isCont,
        isMidSeasonStint: true,
        stintNote: st.stintNote || "途中移籍",
        ovr: st.ovr || (typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null),
        war: stWar ? stWar.war : null,
        batWar: stWar ? stWar.batWar : null,
        pitWar: stWar ? stWar.pitWar : null,
        stats1: st.stats1 || createStatObject(player.isPitcher),
        stats2: st.stats2 || createStatObject(player.isPitcher),
        titles: [],
        farmTitles: []
      });
      pushedAnyStint = true;
    });
    if (hasStintActivity(curStint1, curStint2)) {
      const curWar = calculateHistoryRecordWAR({ leagueMode: prevLeague, teamKey: player.teamKey, posName: player.posName, posKey: player.posKey, stats1: curStint1 }, player);
      player.history.push({
        year: player.calendarYear,
        age: player.age,
        leagueMode: prevLeague,
        teamName: prevTeamName,
        teamRank: null,
        uniformNumber: player.uniformNumber ?? null,
        contractStatus: (prevLeague === "NPB" || prevLeague === "CPBL")
          ? (player.isIkusei ? "ikusei" : (player._promotedFromIkuseiCalendarYear === player.calendarYear ? "ikusei_promoted" : "shihaika"))
          : "shihaika",
        posName: player.posName,
        posKey: player.posKey,
        lineupLabel: (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "",
        salary: pushedAnyStint ? 0 : player.salary,
        isMultiYear: Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1),
        isContinuationStint: pushedAnyStint,
        isMidSeasonStint: true,
        stintNote: opts.midSeasonReason,
        ovr: typeof getPlayerOvr === "function" ? getPlayerOvr(player) : null,
        war: curWar ? curWar.war : null,
        batWar: curWar ? curWar.batWar : null,
        pitWar: curWar ? curWar.pitWar : null,
        stats1: curStint1,
        stats2: curStint2,
        titles: [],
        farmTitles: []
      });
      pushedAnyStint = true;
    }
    if (pushedAnyStint) {
      player._hasRecordedStintThisYear = player.calendarYear;
    }
    for (const k in snap1) {
      if (k !== "teamG") player.career1[k] = (player.career1[k] || 0) + (snap1[k] || 0);
    }
    for (const k in snap2) {
      if (k !== "teamG") player.career2[k] = (player.career2[k] || 0) + (snap2[k] || 0);
    }
    player.current1 = createStatObject(player.isPitcher);
    player.current2 = createStatObject(player.isPitcher);
    player.currentSeasonStints = [];
    player.stintBase1 = null;
    player.stintBase2 = null;
    player.stintBase2ByLevel = null;
    player.current2ByLevel = null;
    if (Array.isArray(player.currentMonthlyStats) && player.currentMonthlyStats.length > 0) {
      const lastMon = player.currentMonthlyStats[player.currentMonthlyStats.length - 1];
      if (lastMon && typeof lastMon === "object") {
        lastMon.movedAfterMonth = true;
        lastMon.moveTargetLeague = targetLg;
        lastMon.moveNote = opts.midSeasonReason;
      }
    }
  }

  clearForeignLeagueTransientState(targetLg);
  if (targetLg === "NPB" && !hasNpbDraftOrPlayHistory(player)) {
    player.npbJoinedAsForeign = true;
  }
  if (targetLg === "CPBL" && (typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "CPBL"))) {
    player.cpblJoinedAsForeign = true;
  }
  player.leagueMode = targetLg;
  if (targetLg === "NPB") player.hasPlayedNPB = true;
  else if (targetLg === "KBO") player.hasPlayedKBO = true;
  else if (targetLg === "CPBL") player.hasPlayedCPBL = true;
  else if (targetLg === "MLB") player.hasPlayedMLB = true;

  if (scaledStartTeamG !== null && player.current1) {
    player.current1.teamG = scaledStartTeamG;
  }

  if (targetLg === "KBO") {
    const isForeignKbo = typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(player, "KBO");
    if (!isForeignKbo) {
      player.kboSlotType = null;
      player.kboYearsCount = Math.max(1, player.kboYearsCount || 1);
    } else {
      player.kboSlotType = opts.kboSlotType || opts.defaultKboForeignSlot || "FOREIGN";
      player.kboYearsCount = 1;
    }
    player.kboSubForeignCheckedThisYear = false;
  } else {
    player.kboSlotType = null;
  }

  if (opts.teamKey) player.teamKey = opts.teamKey;
  if (typeof opts.salary === "number") player.salary = opts.salary;
  const years = opts.years || 1;
  player.contractYearsLeft = opts.contractYearsLeft !== undefined ? opts.contractYearsLeft : (years >= 2 ? years : 0);
  player.contractAnnualSalary = player.contractYearsLeft > 0 ? player.salary : 0;
  player.isMultiYearContract = years >= 2;
  if (targetLg === "MLB") player.mlbContractElapsedYears = 0;

  if (opts.isIkusei && (targetLg === "NPB" || targetLg === "CPBL")) {
    if (typeof ensureIkuseiState === "function") ensureIkuseiState(player);
    player.isIkusei = true;
    player.ikuseiYears = 1;
    player.ikuseiType = "TRANSFER";
    player.previousUniformNumber = null;
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: player.teamKey,
      leagueMode: targetLg,
      isIkusei: true
    });
    player.managerTrust = typeof opts.managerTrust === "number" ? opts.managerTrust : 42;
  } else {
    player.isIkusei = false;
    player.ikuseiYears = 0;
    player.ikuseiType = "NONE";
    if (player.draftRank === "IKUSEI") player.draftRank = null;
    const isForeignTarget = opts.isForeign !== undefined
      ? Boolean(opts.isForeign)
      : (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, targetLg));
    player.uniformNumber = assignRealisticUniformNumber(player, {
      teamKey: player.teamKey,
      leagueMode: targetLg,
      isIkusei: false,
      isForeign: isForeignTarget,
      isMajorMove: opts.isMajorMove,
      mlbRosterStatus: opts.mlbRosterStatus,
      mlbContractType: opts.mlbContractType
    });
    player.managerTrust = typeof opts.managerTrust === "number" ? opts.managerTrust : 55;
    if (targetLg === "NPB" || targetLg === "KBO" || targetLg === "CPBL") {
      const mlbPed = typeof getMlbPedigreeBonus === "function" ? getMlbPedigreeBonus(player, targetLg) : null;
      if (mlbPed && mlbPed.tier >= 1) {
        player.managerTrust = Math.max(player.managerTrust, mlbPed.initialTrustFloor);
        if (player.isPitcher && mlbPed.isProvenMlbCloser && (player.pitcherRole === "RP" || player.pitcherRole === "CP") && mlbPed.mlbSV >= 50) {
          player.pitcherRole = "CP";
          player.posKey = "CP";
          if (typeof posData !== "undefined" && posData.CP) player.posName = posData.CP.name;
        }
      }
    }
  }

  player.asiaYearsCount = 1;
  player.asiaAdaptationProfile = null;
  if (typeof opts.fanSupport === "number") player.fanSupport = opts.fanSupport;
  if (opts.rivalRating !== undefined) {
    player.rivalRating = opts.rivalRating;
  } else if (opts.resetRivalRating !== false) {
    player.rivalRating = generateRivalRating(targetLg === "MLB");
  }
  recordPlayerTeamMove(false, opts.resetTeamMoveCounts !== false);
}

/**
 * MLB1軍での通算実績に応じたNPB/KBO/CPBLでの起用優先・抑え優先・初期信頼度補正を返す。
 * MLB在籍中やMLB実績のない選手には常に0補正を返す。
 */
function getMlbPedigreeBonus(p, targetLeagueOverride = null) {
  const zero = {
    tier: 0, mlbSeasons: 0, mlbSV: 0, mlbW: 0, mlbH: 0, mlbHR: 0, mlbTitles: 0,
    isProvenMlbCloser: false, evalBonus: 0, batLineupBonus: 0, initialTrustFloor: 55
  };
  if (!p) return zero;
  const lg = String(targetLeagueOverride || p.leagueMode || "NPB").toUpperCase();
  if (lg !== "NPB" && lg !== "KBO" && lg !== "CPBL") return zero;
  const hist = Array.isArray(p.history) ? p.history : [];
  let mlbSeasons = 0, mlbSV = 0, mlbW = 0, mlbH = 0, mlbHR = 0, mlbTitles = 0;
  const seenMlbYears = new Set();
  hist.forEach(h => {
    if (!h) return;
    const hLg = String(h.leagueMode || (h.isMLB ? "MLB" : "NPB")).toUpperCase();
    if (hLg !== "MLB" || h.isMinor) return;
    const s1 = h.stats1 || {};
    const played = (s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0;
    if (!played) return;
    const yrKey = h.year || h.calendarYear || `idx_${seenMlbYears.size}`;
    seenMlbYears.add(yrKey);
    mlbSV += s1.sv || 0;
    mlbW += s1.w || 0;
    mlbH += s1.h || 0;
    mlbHR += s1.hr || 0;
    const tList = Array.isArray(h.titles) ? h.titles : [];
    tList.forEach(t => {
      const tName = typeof t === "string" ? t : (t && t.name) || "";
      if (tName && !tName.startsWith("月間MVP")) mlbTitles += 1;
    });
  });
  mlbSeasons = seenMlbYears.size;
  if (mlbSeasons <= 0) return zero;

  let tier = 0;
  if (mlbSV >= 150 || mlbW >= 80 || mlbH >= 1000 || mlbHR >= 150 || mlbTitles >= 2) {
    tier = 3;
  } else if (mlbSV >= 50 || mlbW >= 30 || mlbH >= 400 || mlbHR >= 50 || mlbSeasons >= 5 || mlbTitles >= 1) {
    tier = 2;
  } else if (mlbSV >= 15 || mlbW >= 10 || mlbH >= 150 || mlbHR >= 15 || mlbSeasons >= 3) {
    tier = 1;
  }
  if (tier === 0) return zero;

  const isAsianMinor = lg === "KBO" || lg === "CPBL";
  const ageDecay = (p.age || 30) >= 40 ? 0.5 : 1.0;
  const baseEval = tier === 3 ? (isAsianMinor ? 12 : 10) : (tier === 2 ? (isAsianMinor ? 8 : 6) : (isAsianMinor ? 4 : 3));
  const evalBonus = Math.round(baseEval * ageDecay * 10) / 10;
  const batLineupBonus = Math.round((tier === 3 ? 6.0 : (tier === 2 ? 3.5 : 1.5)) * ageDecay * 10) / 10;
  const initialTrustFloor = tier === 3 ? 76 : (tier === 2 ? 68 : 62);
  const isProvenMlbCloser = Boolean(p.isPitcher && (mlbSV >= 50 || (mlbSV >= 20 && mlbTitles >= 1)));

  return {
    tier, mlbSeasons, mlbSV, mlbW, mlbH, mlbHR, mlbTitles,
    isProvenMlbCloser, evalBonus, batLineupBonus, initialTrustFloor
  };
}

function calcCareerSalaryScore(totalSalaryMan) {
  const s = Math.max(0, Number(totalSalaryMan) || 0);
  let pt = 0;
  pt += Math.min(s, 100000) * 0.35;
  if (s > 100000) pt += Math.min(s - 100000, 400000) * 0.14;
  if (s > 500000) pt += Math.min(s - 500000, 1500000) * 0.04;
  if (s > 2000000) pt += (s - 2000000) * 0.012;
  return Math.min(230000, pt);
}

function getCareerScoreLeagueMultiplier(leagueMode, isPitcher = false) {
  const lg = String(leagueMode || "NPB").toUpperCase();
  if (lg === "MLB") return isPitcher ? 1.65 : 1.45;
  if (lg === "NPB") return 1.00;
  if (lg === "KBO") return 0.78;
  if (lg === "CPBL") return 0.65;
  if (lg === "JP_INDIE" || lg === "NPB_FARM_EXP") return 0.20;
  return 1.00;
}

function calculateCareerScore() {
  if (!player) return 0;

  const hist = Array.isArray(player.history)
    ? player.history.filter(h => h && !h.isSeasonTotalRow && !h.isSeasonTotal && !String(h.teamName || "").includes("兵役"))
    : [];

  // 時代別年俸スケール（昭和1/20〜未来1.5倍）の物価差によるスコア不公平を解消するため、
  // NPB歴史/未来モードのみ各年年俸を現代NPB価値へ実質換算して年俸スコアを算出（MODERN_2026はscale=1.0で完全互換）
  const _presetCS = typeof getActiveEraPreset === "function" ? getActiveEraPreset(player) : null;
  let effectiveTotalSalary = player.totalSalary || 0;
  if (_presetCS && _presetCS.useHistoricalSalary && hist.length > 0 && typeof getHistoricalSalaryScale === "function") {
    let realSalSum = 0;
    let rawHistSalSum = 0;
    hist.forEach(h => {
      const hSal = Math.max(0, Number(h.salary) || 0);
      rawHistSalSum += hSal;
      const hLg = String(h.leagueMode || "NPB").toUpperCase();
      if (hLg === "NPB" && hSal > 0) {
        const sc = Math.max(0.035, getHistoricalSalaryScale(h.year || player.calendarYear, player) || 1.0);
        realSalSum += hSal / sc;
      } else {
        realSalSum += hSal;
      }
    });
    // 進行中シーズンや契約金等の差分（raw）は現在年のスケールで補完
    const remRaw = Math.max(0, (player.totalSalary || 0) - rawHistSalSum);
    if (remRaw > 0) {
      const curSc = (player.leagueMode === "NPB")
        ? Math.max(0.035, getHistoricalSalaryScale(player.calendarYear, player) || 1.0)
        : 1.0;
      realSalSum += remRaw / curSc;
    }
    effectiveTotalSalary = realSalSum;
  } else if (_presetCS && _presetCS.useHistoricalSalary && player.leagueMode === "NPB" && typeof getHistoricalSalaryScale === "function") {
    const curSc = Math.max(0.035, getHistoricalSalaryScale(player.calendarYear, player) || 1.0);
    effectiveTotalSalary = (player.totalSalary || 0) / curSc;
  }

  let score = calcCareerSalaryScore(effectiveTotalSalary);

  let weightedTitlesCount = 0;
  let rawTitlesInHist = 0;

  if (hist.length > 0) {
    hist.forEach(h => {
      const mult = getCareerScoreLeagueMultiplier(h.leagueMode || "NPB", Boolean(player.isPitcher));
      const s1 = h.stats1 || {};
      let rawStat = 0;
      if (player.isPitcher) {
        rawStat += (s1.w || 0) * 1140;
        rawStat += (s1.sv || 0) * 1740;
        rawStat += (s1.hld || 0) * 1440;
        rawStat += (s1.so || 0) * 77;
        rawStat += Math.floor((s1.ipOuts || 0) / 3) * 63;
        rawStat += (s1.g || 0) * 114;
        rawStat += (s1.noHitters || 0) * 35000;
        rawStat += (s1.perfectGames || 0) * 70000;
      } else {
        rawStat += (s1.h || 0) * 92;
        rawStat += (s1.hr || 0) * 360;
        rawStat += (s1.rbi || 0) * 77;
        rawStat += (s1.sb || 0) * 92;
        rawStat += (s1.g || 0) * 28;
      }
      score += rawStat * mult;

      let w = (typeof h.war === "number" && Number.isFinite(h.war)) ? h.war : null;
      if (w === null && typeof calculateHistoryRecordWAR === "function") {
        const calc = calculateHistoryRecordWAR(h, player);
        w = (calc && typeof calc.war === "number" && Number.isFinite(calc.war)) ? calc.war : 0;
      }
      if (w > 0) {
        score += w * 6500 * mult;
      }

      if (Array.isArray(h.titles)) {
        h.titles.forEach(t => {
          const tn = typeof t === "string" ? t : (t && (t.name || t.n) ? (t.name || t.n) : "");
          if (!tn || tn.startsWith("兵役完了")) return;
          rawTitlesInHist++;
          weightedTitlesCount += mult;
        });
      }
    });
    const extraTitles = Math.max(0, (player.totalTitles || 0) - rawTitlesInHist);
    score += (weightedTitlesCount + extraTitles) * 3500;
  } else {
    const mult = getCareerScoreLeagueMultiplier(player.leagueMode || "NPB", Boolean(player.isPitcher));
    const c1 = player.career1 || {};
    let rawStat = 0;
    if (player.isPitcher) {
      rawStat += (c1.w || 0) * 1140;
      rawStat += (c1.sv || 0) * 1740;
      rawStat += (c1.hld || 0) * 1440;
      rawStat += (c1.so || 0) * 77;
      rawStat += Math.floor((c1.ipOuts || 0) / 3) * 63;
      rawStat += (c1.g || 0) * 114;
      rawStat += (c1.noHitters || 0) * 35000;
      rawStat += (c1.perfectGames || 0) * 70000;
    } else {
      rawStat += (c1.h || 0) * 92;
      rawStat += (c1.hr || 0) * 360;
      rawStat += (c1.rbi || 0) * 77;
      rawStat += (c1.sb || 0) * 92;
      rawStat += (c1.g || 0) * 28;
    }
    score += rawStat * mult;
    score += (player.totalTitles || 0) * 3500 * mult;
  }

  score += (player.milestones ? player.milestones.length * 3500 : 0);
  score += (player.japanChampions || 0) * 3500;
  score += (player.wbcChampions || 0) * 3500;
  score += (player.proToCorpBonus || 0);
  score += (player.ghostModeState && player.ghostModeState.bonusScore ? player.ghostModeState.bonusScore : 0);
  score += (player.scenarioState && player.scenarioState.bonusScore ? player.scenarioState.bonusScore : 0);
  return Math.floor(score);
}

function calcRates(s) {
  const ab = s.ab || 0;
  const h = s.h || 0;
  const bb = s.bb || 0;
  const hbp = s.hbp || 0;
  const sf = s.sf || 0;
  const tb = s.tb ?? (h + (s.double || 0) + (s.triple || 0) * 2 + (s.hr || 0) * 3);
  const avgNum = ab > 0 ? (h / ab) : 0;
  const rispAvgNum = (s.rispAb || 0) > 0 ? ((s.rispH || 0) / s.rispAb) : 0;
  const denomOBP = ab + bb + hbp + sf;
  const obpNum = denomOBP > 0 ? ((h + bb + hbp) / denomOBP) : 0;
  const slgNum = ab > 0 ? (tb / ab) : 0;
  const formatRate = (num) => num.toFixed(3).replace(/^0/, '');
  const sbAtt = (s.sb || 0) + (s.batterCs || 0);

  return { 
    avg: ab > 0 ? formatRate(avgNum) : ".000", 
    risp: (s.rispAb || 0) > 0 ? formatRate(rispAvgNum) : ".000",
    obp: denomOBP > 0 ? formatRate(obpNum) : ".000",
    slg: ab > 0 ? formatRate(slgNum) : ".000",
    ops: denomOBP > 0 ? (obpNum + slgNum).toFixed(3).replace(/^0/, '') : ".000",
    csPct: (s.sba || 0) > 0 ? formatRate((s.cs || 0) / s.sba) : ".000",
    sbPct: sbAtt > 0 ? `${Math.round(((s.sb || 0) / sbAtt) * 100)}%` : "-"
  };
}

function generateDeclineProfile(isPitcher, targetPlayer = null) {
  const isP = Boolean(isPitcher);
  const pRef = targetPlayer || (typeof player !== "undefined" ? player : null);
  const keys = isP
    ? ["velocity", "control", "stamina", "breaking", "recovery", "defense"]
    : ["contact", "power", "eye", "speed", "defense", "arm"];
  const specs = [
    { type: "BALANCED", label: "標準型", pitLabel: "標準型", fixed: true },
    { type: "TECH_KEEP", label: "職人・技術残存型", pitLabel: "技巧派・制球変化維持型", bat: { contact: 0.55, eye: 0.55, defense: 0.55 }, pit: { control: 0.55, breaking: 0.55, defense: 0.55 } },
    { type: "SPEED_DROP", label: "機動力先行低下型", pitLabel: "スタミナ先行低下型", bat: { speed: 1.35, defense: 1.35, contact: 0.75, eye: 0.75 }, pit: { stamina: 1.35, recovery: 1.35, control: 0.75, breaking: 0.75 } },
    { type: "POWER_STAY", label: "一発長打残存型", pitLabel: "球威・キレ残存型", bat: { power: 0.45, speed: 1.25 }, pit: { velocity: 0.55, breaking: 0.55, stamina: 1.25 } },
    { type: "EYE_VETERAN", label: "選球眼・代打の神様型", pitLabel: "老獪コマンド維持型", bat: { eye: 0.25, contact: 0.55, speed: 1.25, defense: 1.25 }, pit: { control: 0.30, breaking: 0.55, velocity: 1.25 } },
    { type: "GLOVE_MASTER", label: "守備職人型", pitLabel: "フィールディング職人型", bat: { defense: 0.25, arm: 0.65 }, pit: { defense: 0.25, control: 0.65 } },
    { type: "IRON_BODY", label: "身体能力維持型", pitLabel: "剛腕・身体能力維持型", bat: { speed: 0.55, arm: 0.55, defense: 0.55 }, pit: { velocity: 0.55, stamina: 0.55, recovery: 0.55 } },
    { type: "SPEED_KEEP", label: "韋駄天・代走特化型", pitLabel: "鉄腕・タフネス維持型", bat: { speed: 0.30 }, pit: { recovery: 0.30 } }
  ];
  const cliffProb = isP ? 0.11 : 0.07;
  const filteredSpecs = (!isP && pRef)
    ? specs.filter(sp => {
        if (sp.type !== "SPEED_KEEP") return true;
        const posK = String(pRef.posKey || "");
        const totalSb = ((pRef.career1 && pRef.career1.sb) || 0) + ((pRef.career2 && pRef.career2.sb) || 0);
        const curSpd = Number(pRef.stats && pRef.stats.speed) || 50;
        if (posK === "C") return false;
        if (pRef.typeKey === "slugger" && totalSb < 15 && curSpd < 65) return false;
        return true;
      })
    : specs;
  const specPool = filteredSpecs.length > 0 ? filteredSpecs : specs;
  const chosen = Math.random() < cliffProb
    ? { type: "CLIFF_DROP", label: "崖落ち・燃え尽き型", fixed: true }
    : specPool[Math.floor(Math.random() * specPool.length)];
  const mods = {};
  const baseMap = isP ? chosen.pit : chosen.bat;
  keys.forEach(k => {
    if (chosen.fixed) {
      mods[k] = 1.0;
    } else {
      const base = (baseMap && baseMap[k]) || 1.0;
      mods[k] = Number((base * (0.85 + Math.random() * 0.30)).toFixed(2));
    }
  });
  const resolvedLabel = isP ? (chosen.pitLabel || chosen.label) : chosen.label;
  return { type: chosen.type, label: resolvedLabel, mods };
}

function getRankInfo(val) {
  if (val >= 90) return { rank: "S", color: "#ff2a85", textColor: "#ffffff" };
  if (val >= 80) return { rank: "A", color: "#ff7597", textColor: "#ffffff" };
  if (val >= 70) return { rank: "B", color: "#e60012", textColor: "#ffffff" };
  if (val >= 60) return { rank: "C", color: "#f39800", textColor: "#ffffff" };
  if (val >= 50) return { rank: "D", color: "#facc15", textColor: "#000000" };
  if (val >= 40) return { rank: "E", color: "#22c55e", textColor: "#ffffff" };
  if (val >= 20) return { rank: "F", color: "#00a0e9", textColor: "#ffffff" };
  return { rank: "G", color: "#888888", textColor: "#ffffff" };
}

/**
 * 初期出自がドラフト下位（5位以下）または育成ドラフト出身かを判定する。
 */
function isUnderdogDraftOrigin(p = player) {
  if (!p) return false;
  if (p.wasDraftedIkusei === true || p.initialDraftRank === "IKUSEI") return true;
  const initRank = Number(p.initialDraftRank);
  if (Number.isFinite(initRank) && initRank >= 5) return true;
  return false;
}

/**
 * ドラフト指名確定時に隠れポテンシャル（スカウトの目こぼし）を裏抽選する。
 */
function rollHiddenPotentialOnDraft(p = player, opts = {}) {
  if (!p) return "NONE";
  const isLowOrIkusei = Boolean(opts && opts.isLowOrIkusei);
  const isGeniusDraft = Boolean(opts && opts.isGeniusDraft);
  const isTopDraft = Boolean(opts && opts.isTopDraft);
  const hasStealReason = ["INJURY_DROP", "HIDDEN_SCHOOL", "LATE_BLOOM"].includes(p.stealReason);

  if (hasStealReason) {
    // アマ編で既に抽選済み（ハズレNONE含む）ならその結果を維持し、未抽選時のみ35%/40%/25%で抽選
    if (p._stealPotentialRolled) {
      return p.hiddenPotential || "NONE";
    }
    const rSteal = Math.random();
    const tier = (p.hiddenPotential === "SUPER_GEM" || rSteal < 0.35)
      ? "SUPER_GEM"
      : (p.hiddenPotential === "GEM" || rSteal < 0.75 ? "GEM" : "NONE");
    p.hiddenPotential = tier;
    p._stealPotentialRolled = true;
    return tier;
  }

  if (p.hiddenPotential === "GEM" || p.hiddenPotential === "SUPER_GEM") {
    return p.hiddenPotential;
  }

  if (isLowOrIkusei && !p.isGenius && !isGeniusDraft) {
    const r = Math.random();
    if (r < 0.04) {
      p.hiddenPotential = "SUPER_GEM";
    } else if (r < 0.16) {
      p.hiddenPotential = "GEM";
    } else {
      p.hiddenPotential = "NONE";
    }
  } else if (isTopDraft) {
    const r = Math.random();
    if (p.isGenius || isGeniusDraft) {
      // 超目玉はプロの壁型のみ3%（アマ完成型はなし）
      p.hiddenPotential = r < 0.03 ? "PRO_WALL" : "NONE";
    } else {
      // 通常の上位指名（1〜3位）は合計9%（プロの壁6% / アマ完成・早熟型3%）
      if (r < 0.06) {
        p.hiddenPotential = "PRO_WALL";
      } else if (r < 0.09) {
        p.hiddenPotential = "EARLY_CEILING";
      } else {
        p.hiddenPotential = "NONE";
      }
    }
  } else {
    p.hiddenPotential = "NONE";
  }
  return p.hiddenPotential;
}

/**
 * 選手の出身経歴から「高卒(HS) / 大卒(COLLEGE) / 社卒・独立等(CORPORATE)」の成長区分を判定する。
 */
function getUnderdogBackgroundTier(p = player) {
  const bg = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory)
    ? String(amateur.backgroundHistory)
    : String((p && p.backgroundHistory) || "高卒");
  if (/社会人|社卒|企業|クラブ|独立|ファーム|25歳以上|成棒|城市/.test(bg)) {
    return "CORPORATE";
  }
  if (/大卒|大学|短大|JUCO|NCAA|サイバー大|Uリーグ|UBL/.test(bg)) {
    return "COLLEGE";
  }
  return "HS";
}

/**
 * 隠れポテンシャルに応じてプロ入り時の能力ソフトキャップ（potentials）を緩和する。
 * 高卒は潜在上限のみしっかり広げつつ成長速度補正は抑え、大卒・社卒ほど即効性を高める。
 */
function applyHiddenPotentialCapRelief(p = player) {
  if (!p || !p.potentials) return;
  const hp = p.hiddenPotential || "NONE";
  if (hp === "NONE") return;

  const bgTier = getUnderdogBackgroundTier(p);
  const isP = Boolean(p.isPitcher);
  const mainKeys = isP ? ["velocity", "control", "breaking"] : ["contact", "power", "eye"];
  const allKeys = typeof getStatKeys === "function" ? getStatKeys(isP) : Object.keys(p.potentials);

  const superRateAdd = bgTier === "HS" ? 0.18 : (bgTier === "COLLEGE" ? 0.28 : 0.36);
  const superSpeedFloor = bgTier === "HS" ? 1.05 : (bgTier === "COLLEGE" ? 1.10 : 1.15);

  if (hp === "SUPER_GEM") {
    allKeys.forEach(k => {
      const isMain = mainKeys.includes(k);
      const curPot = p.potentials[k] || 55;
      const boost = isMain ? 9 : 5;
      const floor = isMain ? 76 : 62;
      p.potentials[k] = Math.min(100, Math.max(curPot + boost, floor));
      if (p.growthRates && typeof p.growthRates[k] === "number" && isMain) {
        p.growthRates[k] = Number((p.growthRates[k] + superRateAdd).toFixed(2));
      }
    });
    if (typeof p.growthSpeedMult === "number") {
      p.growthSpeedMult = Math.max(p.growthSpeedMult, superSpeedFloor);
    }
  } else if (hp === "GEM") {
    allKeys.forEach(k => {
      const isMain = mainKeys.includes(k);
      const curPot = p.potentials[k] || 55;
      const boost = isMain ? 5 : 3;
      const floor = isMain ? 66 : 56;
      p.potentials[k] = Math.min(98, Math.max(curPot + boost, floor));
    });
  } else if (hp === "EARLY_CEILING") {
    allKeys.forEach(k => {
      const isMain = mainKeys.includes(k);
      const curPot = p.potentials[k] || 55;
      const curStat = (p.stats && typeof p.stats[k] === "number") ? p.stats[k] : 30;
      const penalty = isMain ? 3 : 2;
      const minSafe = Math.max(54, curStat + 2);
      p.potentials[k] = Math.max(minSafe, curPot - penalty);
    });
  }
  syncPotentialsFloor(p);
}

/**
 * プロ入り後の正の成長量に掛ける裏補正倍率（隠れポテンシャル＋訳あり急回復ブースト）を返す。
 * 高卒は1年目を抑制して2〜6年目にじっくり大化け、大卒・社卒は育成猶予が短い分1年目から強く効かせる。
 */
function syncPotentialsFloor(p = (typeof player !== "undefined" ? player : null)) {
  if (!p || !p.stats || !p.potentials) return;
  for (const k of Object.keys(p.stats)) {
    if (typeof p.stats[k] === "number" && typeof p.potentials[k] === "number" && p.potentials[k] < p.stats[k]) {
      p.potentials[k] = Math.min(100, p.stats[k]);
    }
  }
}

function getProHiddenGrowthMultiplier(p = player) {
  if (!p || (p.proYear || 0) < 1) return 1.0;
  const proYr = p.proYear || 1;
  const bgTier = getUnderdogBackgroundTier(p);
  const hasActiveSteal = ["INJURY_DROP", "HIDDEN_SCHOOL", "LATE_BLOOM"].includes(p.stealReason)
    && (p.hiddenPotential === "SUPER_GEM" || p.hiddenPotential === "GEM");
  let mult = 1.0;

  if (p.hiddenPotential === "PRO_WALL") {
    mult *= proYr <= 3 ? 0.72 : (proYr <= 5 ? 0.88 : 1.00);
    return mult;
  }
  if (p.hiddenPotential === "EARLY_CEILING") {
    mult *= proYr <= 3 ? 0.82 : 0.88;
    return mult;
  }

  if (bgTier === "HS") {
    if (p.hiddenPotential === "SUPER_GEM") {
      mult *= proYr === 1 ? 1.10 : (proYr <= 6 ? 1.24 : 1.12);
    } else if (p.hiddenPotential === "GEM") {
      mult *= proYr === 1 ? 1.05 : (proYr <= 6 ? 1.14 : 1.06);
    }
    if (hasActiveSteal) {
      if (proYr === 1) {
        mult *= (p.stealReason === "INJURY_DROP") ? 1.04 : 1.03;
      } else if (proYr <= 4) {
        mult *= (p.stealReason === "INJURY_DROP") ? 1.12 : 1.09;
      }
    }
  } else if (bgTier === "COLLEGE") {
    if (p.hiddenPotential === "SUPER_GEM") {
      mult *= proYr <= 5 ? 1.38 : 1.16;
    } else if (p.hiddenPotential === "GEM") {
      mult *= proYr <= 5 ? 1.20 : 1.08;
    }
    if (proYr <= 3 && hasActiveSteal) {
      mult *= (p.stealReason === "INJURY_DROP") ? 1.18 : 1.14;
    }
  } else {
    // CORPORATE（社卒・独立等）：即戦力帯のため1〜4年目の這い上がりブーストを最重視
    if (p.hiddenPotential === "SUPER_GEM") {
      mult *= proYr <= 4 ? 1.48 : 1.18;
    } else if (p.hiddenPotential === "GEM") {
      mult *= proYr <= 4 ? 1.26 : 1.10;
    }
    if (proYr <= 3 && hasActiveSteal) {
      mult *= (p.stealReason === "INJURY_DROP") ? 1.24 : 1.18;
    }
  }
  return mult;
}

/**
 * MLB「25歳ルール」判定の共通関数。
 * 移籍翌季時点の年齢が25歳未満、または NPB/KBO/CPBL（＋亡命前キューバ国内）の実働年数が6年未満なら対象。
 */
function getMlb25RuleStatus(p = player, opts = {}) {
  if (!p) {
    return { isIntlAmateurSubject: false, isUnder25Rule: false, effectiveAge: 25, overseasProYears: 0 };
  }
  const homeCountry = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const isIntlAmateurSubject = homeCountry !== "US" && !p.hasPlayedMLB && p.mlbDraftRound == null;
  const isMilTeamName = (tn) => {
    const s = String(tn || "");
    return s.includes("尚武") || s.includes("兵役") || s.includes("一般現役兵");
  };
  const proHistYearsSet = new Set();
  let hasCurrentYearInHist = false;
  if (Array.isArray(p.history)) {
    p.history.forEach((h, idx) => {
      if (!h || isMilTeamName(h.teamName)) return;
      const lg = h.leagueMode || (h.isMLB ? "MLB" : "NPB");
      if (lg === "NPB" || lg === "KBO" || lg === "CPBL") {
        const yKey = h.year != null ? h.year : `idx_${idx}`;
        proHistYearsSet.add(yKey);
        if (p.calendarYear != null && h.year === p.calendarYear) {
          hasCurrentYearInHist = true;
        }
      }
    });
  }
  const includeCurrentSeason = Boolean(opts && opts.includeCurrentSeason);
  const isCurrentValidProLeague = (p.leagueMode === "NPB" || p.leagueMode === "KBO" || p.leagueMode === "CPBL")
    && !isMilTeamName(p.teamName);
  let baseProYears = 0;
  if (proHistYearsSet.size > 0) {
    baseProYears = proHistYearsSet.size + (includeCurrentSeason && isCurrentValidProLeague && !hasCurrentYearInHist ? 1 : 0);
  } else if (p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP") {
    baseProYears = 0;
  } else {
    baseProYears = p.proYears ?? p.proYear ?? p.kboYearsCount ?? p.cpblServiceYears ?? 0;
  }
  const cubaDomesticProYrs = (homeCountry === "CU" && p.cuDefected) ? (p.cubaDomesticYears || 0) : 0;
  const overseasProYears = baseProYears + cubaDomesticProYrs;
  const forNextSeason = opts && typeof opts.forNextSeason === "boolean" ? opts.forNextSeason : true;
  const effectiveAge = (p.age || 25) + (forNextSeason ? 1 : 0);
  const isUnder25Rule = isIntlAmateurSubject && (effectiveAge < 25 || overseasProYears < 6);
  return {
    isIntlAmateurSubject,
    isUnder25Rule,
    effectiveAge,
    overseasProYears
  };
}

/**
 * SUPER_GEM の衰え開始遅延（+2年）を加味した衰え開始年齢を返す。
 */
function getEffectiveDeclineStartAge(p = player, curveInfo = null) {
  const c = curveInfo || (typeof curveData !== "undefined" ? (curveData[p?.growthCurve] || curveData.normal) : { declineStart: 31 });
  const baseDecline = typeof c.declineStart === "number" ? c.declineStart : 31;
  const delay = (p && p.hiddenPotential === "SUPER_GEM")
    ? 2
    : ((p && p.hiddenPotential === "EARLY_CEILING") ? -1 : 0);
  const longevDelay = Math.max(0, Math.min(2, (p && p.longevityShiftYears) || 0));
  const eraShift = typeof getEraMedicalAndEnvRules === "function" ? (getEraMedicalAndEnvRules(p).declineAgeShift || 0) : 0;
  return baseDecline + delay + longevDelay + eraShift;
}

/**
 * スカウトの目こぼしだった逸材であることが球界に判明する演出を1回だけ生成する。
 */
function revealHiddenPotentialIfEligible(p = player, context = "PERFORMANCE") {
  if (!p || p._hiddenPotentialRevealed) return null;
  if (p.hiddenPotential !== "GEM" && p.hiddenPotential !== "SUPER_GEM") return null;
  if (!isUnderdogDraftOrigin(p)) return null;
  const topModes = ["NPB", "MLB", "KBO", "CPBL"];
  if (!topModes.includes(p.leagueMode)) return null;
  const ageNow = Number(p.age) || 25;
  const hasTopLeagueRecord = ((p.career1 && p.career1.g) || 0) >= 20 || ((p.current1 && p.current1.g) || 0) >= 15;
  if (ageNow >= 32 && !hasTopLeagueRecord) return null;

  p._hiddenPotentialRevealed = true;
  const isSuper = p.hiddenPotential === "SUPER_GEM";
  const originTxt = p.wasDraftedIkusei ? "育成指名" : `ドラフト${p.initialDraftRank}位`;
  const stealSuffix = p.stealReason === "INJURY_DROP"
    ? "（故障による評価落ちからの大逆転）"
    : (p.stealReason === "HIDDEN_SCHOOL"
      ? "（無名校・地方の隠し玉がついに全国区へ）"
      : (p.stealReason === "LATE_BLOOM" ? "（最終盤急成長の未完の大器が開花）" : ""));

  const badgeTitle = isSuper
    ? "💎 【スカウト陣の目こぼしだった逸材！】"
    : "✨ 【下位指名の掘り出し物！】";
  const bodyMsg = isSuper
    ? `${originTxt}から駆け上がったその才能は、まさにスカウト陣の目こぼしだったドラ1級の逸材！${stealSuffix}他球団の編成担当も「なぜ下位まで残っていたのか」と脱帽する衝撃の飛躍を遂げています！`
    : `${originTxt}での入団評価を完全に覆す急成長！${stealSuffix}「スカウトの目こぼしだった下位指名の掘り出し物」として球界・メディアから熱い視線が注がれています！`;
  const hlMsg = isSuper
    ? `💎 ${originTxt}から球界を驚かせ、スカウト陣の目こぼしだったドラ1級の逸材と評される！`
    : `✨ ${originTxt}の掘り出し物として、スカウトの目こぼしだった原石が開花する！`;

  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(hlMsg);
  }
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(
      isSuper ? "隠れたドラ1級の才能が開花し球界の話題に" : "下位指名の掘り出し物としてブレイク",
      { priority: "S", type: "awakening" }
    );
  }
  return {
    title: badgeTitle,
    message: bodyMsg,
    logHtml: `<div style="background:${isSuper ? "#fdf2f8" : "#eff6ff"}; color:${isSuper ? "#9d174d" : "#1e40af"}; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid ${isSuper ? "#db2777" : "#2563eb"}; font-size:12.5px;"><b>${badgeTitle}</b><br>${bodyMsg}</div>`
  };
}

/**
 * 下位・育成限定の「覚醒ブレイクスルー」イベント（プロ2〜6年目・1キャリア1回限り）を判定・実行する。
 */
async function maybeTriggerUnderdogAwakening(phaseType = "MID_SEASON", options = {}) {
  const p = typeof player !== "undefined" ? player : null;
  if (!p || p.isRetired || p._underdogAwakeningDone) return { triggered: false, logHtml: "" };
  const proYr = p.proYear || 1;
  const bgTier = getUnderdogBackgroundTier(p);
  const minAwakeYr = bgTier === "CORPORATE" ? 1 : 2;
  const maxAwakeYr = bgTier === "HS" ? 6 : (bgTier === "COLLEGE" ? 5 : 4);
  if (proYr < minAwakeYr || proYr > maxAwakeYr) return { triggered: false, logHtml: "" };
  if (!isUnderdogDraftOrigin(p)) return { triggered: false, logHtml: "" };
  if ((p.injuryGamesLeft || 0) >= 20) return { triggered: false, logHtml: "" };

  const hp = p.hiddenPotential || "NONE";
  let prob = 0;
  const isIkuseiOrigin = Boolean(p.wasDraftedIkusei);
  if (phaseType === "SPRING_CAMP" || phaseType === "AUTUMN_CAMP") {
    if (isIkuseiOrigin) {
      prob = hp === "SUPER_GEM" ? 0.0225 : (hp === "GEM" ? 0.009 : 0.0005);
    } else {
      prob = hp === "SUPER_GEM" ? 0.045 : (hp === "GEM" ? 0.018 : 0.005);
    }
  } else {
    // MID_SEASON (5〜8月の月次判定)
    if (isIkuseiOrigin) {
      prob = hp === "SUPER_GEM" ? 0.009 : (hp === "GEM" ? 0.0035 : 0.0002);
    } else {
      prob = hp === "SUPER_GEM" ? 0.018 : (hp === "GEM" ? 0.007 : 0.002);
    }
  }
  if (Math.random() >= prob) return { triggered: false, logHtml: "" };

  const isP = Boolean(p.isPitcher);
  const jpNames = typeof getStatNamesJP === "function" ? getStatNamesJP(isP) : {};
  const originLabel = p.wasDraftedIkusei ? "育成ドラフト" : `ドラフト${p.initialDraftRank}位`;
  const phaseLabel = phaseType === "SPRING_CAMP"
    ? "春季キャンプ"
    : (phaseType === "AUTUMN_CAMP" ? "秋季キャンプ" : "シーズン中");
  const isSuper = hp === "SUPER_GEM";

  let leadFlavor = `${originLabel}という低い前評判を跳ね返し、プロ${proYr}年目の${phaseLabel}で何かが劇的に噛み合おうとしています！\n`;
  if (p.stealReason === "INJURY_DROP") {
    leadFlavor += "最終学年の故障も完全に癒え、本来秘めていたドラフト上位級のポテンシャルが一気に解き放たれる時が来ました！\n";
  } else if (p.stealReason === "HIDDEN_SCHOOL") {
    leadFlavor += "無名校出身の雑草魂と地道な努力がプロの舞台で結実し、誰もが驚くブレイクスルーの瞬間を迎えます！\n";
  } else if (p.stealReason === "LATE_BLOOM") {
    leadFlavor += "アマ最終盤から始まった急成長曲線はプロでも止まらず、いま完全開花の時を迎えようとしています！\n";
  }
  if (hp === "SUPER_GEM") {
    leadFlavor += "\n💎 首脳陣や担当スカウトの間で「なぜこの逸材が下位（育成）まで残っていたのか…」と囁かれ始めた才能を、どの方向へ爆発させますか？";
  } else if (hp === "GEM") {
    leadFlavor += "\n✨ コーチ陣も「下位指名の掘り出し物になるぞ」と目を細める成長株です。どの長所を一気に引き上げますか？";
  } else {
    leadFlavor += "\n🔥 下剋上のチャンスは一度きりです！掴みかけた開眼の方向性を選択してください！";
  }

  const choices = isP
    ? [
        { label: "🔥 お化け変化球・決め球の習得（変化球/球威大幅UP）", value: "PITCH_BREAK" },
        { label: "⚡ フォーム開眼で球速激増（球速+4〜6km/球威UP）", value: "PITCH_VELO" },
        { label: "🎯 制球・投球術の開眼（制球/スタミナ/回復UP）", value: "PITCH_CTRL" }
      ]
    : [
        { label: "🔥 名コーチと掴んだ打撃開眼（ミート/パワー大幅UP）", value: "BAT_HIT_PWR" },
        { label: "⚡ 肉体改造が大ハマり（パワー/走力大幅UP）", value: "BAT_BODY" },
        { label: "🎯 選球眼・対応力の覚醒（ミート/選球眼/守備UP）", value: "BAT_TECH" }
      ];

  const picked = typeof triggerEvent === "function"
    ? await triggerEvent({
        title: "⚡ 下位・育成からの覚醒ブレイクスルー！",
        text: leadFlavor,
        forceShow: true,
        choices
      })
    : choices[0].value;

  const bonusExtra = isSuper ? 3 : (hp === "GEM" ? 1 : 0);
  const deltaMap = {};
  let pickedSummary = "";

  if (picked === "PITCH_BREAK") {
    deltaMap.breaking = 9 + Math.floor(Math.random() * 4) + bonusExtra;
    deltaMap.velocity = 4 + (isSuper ? 2 : 0);
    deltaMap.control = 4 + (isSuper ? 2 : 0);
    pickedSummary = "お化け変化球・決め球の習得";
  } else if (picked === "PITCH_VELO") {
    deltaMap.velocity = 10 + Math.floor(Math.random() * 3) + bonusExtra; // 約+4〜6km/h相当
    deltaMap.stamina = 5 + (isSuper ? 2 : 0);
    deltaMap.breaking = 4 + (isSuper ? 1 : 0);
    pickedSummary = "フォーム開眼による球速激増";
  } else if (picked === "PITCH_CTRL") {
    deltaMap.control = 8 + Math.floor(Math.random() * 4) + bonusExtra;
    deltaMap.stamina = 7 + Math.floor(Math.random() * 3) + (isSuper ? 2 : 0);
    deltaMap.recovery = 6 + (isSuper ? 2 : 0);
    pickedSummary = "制球・投球術の開眼";
  } else if (picked === "BAT_HIT_PWR") {
    deltaMap.contact = 8 + Math.floor(Math.random() * 4) + bonusExtra;
    deltaMap.power = 8 + Math.floor(Math.random() * 4) + bonusExtra;
    pickedSummary = "名コーチと掴んだ打撃開眼";
  } else if (picked === "BAT_BODY") {
    deltaMap.power = 9 + Math.floor(Math.random() * 4) + bonusExtra;
    deltaMap.speed = 7 + Math.floor(Math.random() * 4) + bonusExtra;
    pickedSummary = "肉体改造によるパワー・走力覚醒";
  } else {
    deltaMap.contact = 7 + Math.floor(Math.random() * 3) + bonusExtra;
    deltaMap.eye = 7 + Math.floor(Math.random() * 4) + bonusExtra;
    deltaMap.defense = 6 + (isSuper ? 2 : 0);
    pickedSummary = "選球眼・対応力の覚醒";
  }

  const bgAwakeScale = bgTier === "HS" ? 0.75 : (bgTier === "COLLEGE" ? 0.92 : 1.05);
  const statLogs = [];
  Object.keys(deltaMap).forEach(k => {
    if (!p.stats || typeof p.stats[k] !== "number") return;
    const before = p.stats[k];
    const addVal = Math.max(2, Math.round(deltaMap[k] * bgAwakeScale));
    const after = Math.min(100, before + addVal);
    p.stats[k] = after;
    if (p.potentials && typeof p.potentials[k] === "number") {
      p.potentials[k] = Math.min(100, Math.max(p.potentials[k], after + 4));
    }
    const diff = after - before;
    if (diff > 0) {
      if (isP && k === "velocity" && typeof calcPitchSpeedKmh === "function") {
        const beforeKmh = calcPitchSpeedKmh(before, p);
        const afterKmh = calcPitchSpeedKmh(after, p);
        statLogs.push(`${jpNames[k] || k}+${diff}(${beforeKmh}→${afterKmh}km/h)`);
      } else {
        statLogs.push(`${jpNames[k] || k}+${diff}`);
      }
    }
  });

  p.managerTrust = Math.min(100, (p.managerTrust || 50) + 10);
  p._underdogAwakeningDone = true;

  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`⚡ 【覚醒ブレイクスルー】${originLabel}からプロ${proYr}年目${phaseLabel}に「${pickedSummary}」で急成長！`);
  }
  if (typeof recordSeasonHighlight === "function") {
    recordSeasonHighlight(`${phaseLabel}で覚醒ブレイクスルー（${pickedSummary}）`, {
      month: phaseType === "SPRING_CAMP" ? 3 : (phaseType === "AUTUMN_CAMP" ? 10 : undefined),
      priority: "S",
      type: "awakening"
    });
  }
  const revealInfo = revealHiddenPotentialIfEligible(p, "AWAKENING");
  if (typeof triggerCelebrationEffect === "function") {
    triggerCelebrationEffect("⚡ 覚醒ブレイクスルー！");
  }

  const resultMsg = `${phaseLabel}での【${pickedSummary}】が劇的にハマり、能力が大きく跳ね上がった！\n\n・成長: ${statLogs.join(" / ")}\n・監督信頼度 +10${revealInfo ? `\n\n${revealInfo.title}\n${revealInfo.message}` : ""}`;
  if (typeof showEventResultModal === "function" && !options.suppressResultModal) {
    await showEventResultModal("⚡ 下位・育成からの覚醒ブレイクスルー！", resultMsg, "GREAT");
  }

  const logHtml = `<div style="background:linear-gradient(135deg,#fffbeb,#fef3c7); color:#78350f; padding:10px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #d97706;"><b>⚡ 【覚醒ブレイクスルー（${phaseLabel}）】</b> ${pickedSummary}（${statLogs.join(" / ")} / 監督信頼+10）</div>${revealInfo ? revealInfo.logHtml : ""}`;
  return { triggered: true, logHtml };
}

// data.js で定義された addStat をプロ入り後の隠れポテンシャル倍率でラップ（正の成長のみ補正）
if (typeof addStat === "function" && !addStat._hiddenWrapped) {
  const _origAddStat = addStat;
  addStat = function (key, delta) {
    let effDelta = delta;
    if (delta > 0 && typeof player !== "undefined" && player && (player.proYear || 0) >= 1 && !player._suppressHiddenStatMult) {
      const mult = getProHiddenGrowthMultiplier(player);
      if (mult > 1.0) {
        const scaled = delta * mult;
        const baseInt = Math.floor(scaled);
        const frac = scaled - baseInt;
        effDelta = baseInt + (Math.random() < frac ? 1 : 0);
      }
    }
    return _origAddStat(key, effDelta);
  };
  addStat._hiddenWrapped = true;
}
// ============================================================================
// Ver 5.10: 実在モデル「なりきりIF」＆「分岐点ショートシナリオ」エンジン
// ============================================================================
const GBC_SPECIAL_RECORDS_KEY = "gbc_v510_special_records";

function getSpecialModeRecords() {
  try {
    if (typeof localStorage === "undefined") return { models: {}, scenarios: {} };
    const raw = localStorage.getItem(GBC_SPECIAL_RECORDS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      models: (parsed && parsed.models && typeof parsed.models === "object") ? parsed.models : {},
      scenarios: (parsed && parsed.scenarios && typeof parsed.scenarios === "object") ? parsed.scenarios : {}
    };
  } catch (e) {
    return { models: {}, scenarios: {} };
  }
}

function saveSpecialModeRecord(kind, id, entry) {
  if (!id) return;
  try {
    if (typeof localStorage === "undefined") return;
    const rec = getSpecialModeRecords();
    const bucket = kind === "scenario" ? rec.scenarios : rec.models;
    bucket[id] = { ...(bucket[id] || {}), ...(entry || {}), updatedAt: Date.now() };
    localStorage.setItem(GBC_SPECIAL_RECORDS_KEY, JSON.stringify(rec));
  } catch (e) {}
}

function getRealPlayerModelById(modelId) {
  if (typeof REAL_PLAYER_MODELS === "undefined" || !Array.isArray(REAL_PLAYER_MODELS)) return null;
  return REAL_PLAYER_MODELS.find(m => m && m.id === modelId) || null;
}

function getCareerScenarioById(scenarioId) {
  if (typeof CAREER_SCENARIOS === "undefined" || !Array.isArray(CAREER_SCENARIOS)) return null;
  return CAREER_SCENARIOS.find(s => s && s.id === scenarioId) || null;
}

function evaluateGhostSeasonAndMilestones(p = player, yearPlayed = null, stats1 = null, titlesWon = []) {
  if (!p || !p.ghostModeState || !p.ghostModeState.modelId) return null;
  const model = getRealPlayerModelById(p.ghostModeState.modelId);
  if (!model) return null;
  const st = p.ghostModeState;
  const yr = yearPlayed || p.calendarYear;
  if (st.lastEvaluatedYear === yr) return st.lastComparison || null;
  st.lastEvaluatedYear = yr;

  const s1 = stats1 || p.current1 || {};
  const age = p.age || model.startAge;
  const ghostAge = (model.ghostByAge && model.ghostByAge[age]) ? model.ghostByAge[age] : null;
  let seasonResult = "none";
  let seasonSummaryText = "";
  let seasonBonus = 0;

  if (ghostAge) {
    st.seasonsTotal = (st.seasonsTotal || 0) + 1;
    if (model.isPitcher) {
      const myW = s1.w || 0;
      const mySO = s1.so || 0;
      const myEra = (s1.ipOuts || 0) > 0 ? ((s1.er || 0) * 27 / s1.ipOuts) : 9.99;
      const gW = ghostAge.w || 0;
      const gEra = ghostAge.era || 0;
      const gSO = ghostAge.so || 0;
      const winScore = (myW - gW) * 2 + (mySO - gSO) * 0.05 + (gEra > 0 ? (gEra - myEra) * 3 : 0);
      if (winScore >= 1.5) {
        seasonResult = "win";
        st.seasonsWon = (st.seasonsWon || 0) + 1;
        seasonBonus = 5000;
        st.bonusScore = (st.bonusScore || 0) + seasonBonus;
      } else if (winScore >= -2.5) {
        seasonResult = "close";
      } else {
        seasonResult = "behind";
      }
      seasonSummaryText = `あなた: ${myW}勝 防御率${myEra < 9.9 ? myEra.toFixed(2) : "-"} ${mySO}奪三振 ／ 史実(${age}歳): ${gW}勝 防御率${gEra > 0 ? gEra.toFixed(2) : "-"} ${gSO}奪三振`;
    } else {
      const myH = s1.h || 0;
      const myHR = s1.hr || 0;
      const mySB = s1.sb || 0;
      const myAvg = (s1.ab || 0) > 0 ? (myH / s1.ab) : 0;
      const gH = ghostAge.h || 0;
      const gHR = ghostAge.hr || 0;
      const gAvg = ghostAge.avg || 0;
      const winScore = (myH - gH) * 0.12 + (myHR - gHR) * 0.8 + (myAvg - gAvg) * 60;
      if (winScore >= 1.5) {
        seasonResult = "win";
        st.seasonsWon = (st.seasonsWon || 0) + 1;
        seasonBonus = 5000;
        st.bonusScore = (st.bonusScore || 0) + seasonBonus;
      } else if (winScore >= -2.5) {
        seasonResult = "close";
      } else {
        seasonResult = "behind";
      }
      seasonSummaryText = `あなた: ${myH}安打 ${myHR}本 打率${myAvg.toFixed(3).replace(/^0/, "")} ／ 史実(${age}歳): ${gH}安打 ${gHR}本 打率${gAvg.toFixed(3).replace(/^0/, "")}`;
    }
  }

  // Cumulative pace comparison up to current age
  let ghostCumMain = 0;
  let myCumMain = 0;
  let mainLabel = model.isPitcher ? "勝" : "安打";
  let maxGhostAge = 0;
  if (model.ghostByAge) {
    Object.keys(model.ghostByAge).forEach(ak => {
      const aNum = Number(ak);
      if (aNum > maxGhostAge) maxGhostAge = aNum;
      if (aNum <= age) {
        ghostCumMain += model.isPitcher ? (model.ghostByAge[ak].w || 0) : (model.ghostByAge[ak].h || 0);
      }
    });
  }
  if (age >= maxGhostAge && model.ghostCareer) {
    const careerTarget = model.isPitcher ? (model.ghostCareer.w || 0) : (model.ghostCareer.h || 0);
    if (careerTarget > ghostCumMain) ghostCumMain = careerTarget;
  }
  // career1 にはすでに今季分が含まれているため二重加算しない
  myCumMain = model.isPitcher
    ? ((p.career1 && p.career1.w) || 0)
    : ((p.career1 && p.career1.h) || 0);
  const cumDiff = myCumMain - ghostCumMain;
  const cumPaceText = `${age}歳時点の通算ペース: ${myCumMain}${mainLabel}（史実 ${ghostCumMain}${mainLabel} 比 ${cumDiff >= 0 ? "+" : ""}${cumDiff}${mainLabel}）`;

  // Check signature historical milestones
  if (!Array.isArray(st.unlockedMilestones)) st.unlockedMilestones = [];
  const newlyUnlocked = [];
  if (Array.isArray(model.milestones)) {
    const tempP = {
      ...p,
      career1: model.isPitcher
        ? { ...(p.career1 || {}), w: ((p.career1 && p.career1.w) || 0) + (s1.w || 0), so: ((p.career1 && p.career1.so) || 0) + (s1.so || 0) }
        : { ...(p.career1 || {}), h: ((p.career1 && p.career1.h) || 0) + (s1.h || 0), hr: ((p.career1 && p.career1.hr) || 0) + (s1.hr || 0) }
    };
    model.milestones.forEach(ms => {
      if (!ms || st.unlockedMilestones.includes(ms.id)) return;
      try {
        if (typeof ms.check === "function" && ms.check(tempP, s1, titlesWon)) {
          st.unlockedMilestones.push(ms.id);
          st.bonusScore = (st.bonusScore || 0) + (ms.bonus || 30000);
          newlyUnlocked.push(ms);
        }
      } catch (e) {}
    });
  }

  if (newlyUnlocked.length > 0 || (st.seasonsWon || 0) >= 3) {
    saveSpecialModeRecord("model", model.id, {
      beaten: (st.seasonsWon || 0) >= 3 || st.unlockedMilestones.length >= 2,
      bestSeasonsWon: Math.max((getSpecialModeRecords().models[model.id]?.bestSeasonsWon || 0), st.seasonsWon || 0),
      milestonesUnlocked: st.unlockedMilestones.length
    });
  }

  st.lastComparison = {
    year: yr,
    age,
    modelLabel: model.modelLabel,
    icon: model.icon,
    seasonResult,
    seasonSummaryText,
    seasonBonus,
    cumPaceText,
    cumDiff,
    newlyUnlocked
  };
  return st.lastComparison;
}

function evaluateScenarioSeasonProgress(p = player, yearPlayed = null, stats1 = null, titlesWon = []) {
  if (!p || !p.scenarioState || !p.scenarioState.scenarioId) return null;
  const sc = getCareerScenarioById(p.scenarioState.scenarioId);
  if (!sc) return null;
  const st = p.scenarioState;
  const yr = yearPlayed || p.calendarYear;
  const s1 = stats1 || p.current1 || {};
  const seasonsElapsed = Math.max(1, (yr - (st.startYear || yr)) + 1);
  const yearsLeft = Math.max(0, (sc.maxYears || 5) - seasonsElapsed);

  // Include current season stats in a lightweight view for career totals
  const tempP = {
    ...p,
    career1: p.isPitcher
      ? { ...(p.career1 || {}), w: ((p.career1 && p.career1.w) || 0) + (s1.w || 0), sv: ((p.career1 && p.career1.sv) || 0) + (s1.sv || 0) }
      : { ...(p.career1 || {}), h: ((p.career1 && p.career1.h) || 0) + (s1.h || 0), hr: ((p.career1 && p.career1.hr) || 0) + (s1.hr || 0) }
  };

  let res = { cleared: false, rank: null, pct: 0, detail: "" };
  try {
    res = sc.evaluate(tempP, s1, titlesWon) || res;
  } catch (e) {}

  let newlyCleared = false;
  if (res.cleared && !st.cleared) {
    st.cleared = true;
    st.clearRank = res.rank || "A";
    st.clearYear = yr;
    const bonusMap = { S: 80000, A: 50000, B: 30000 };
    st.bonusScore = (st.bonusScore || 0) + (bonusMap[st.clearRank] || 50000);
    newlyCleared = true;
    saveSpecialModeRecord("scenario", sc.id, {
      cleared: true,
      bestRank: st.clearRank
    });
  } else if (!st.cleared && yearsLeft <= 0 && st.lastEvaluatedYear !== yr) {
    st.failed = true;
  }
  st.lastEvaluatedYear = yr;
  st.lastProgress = {
    title: sc.title,
    icon: sc.icon,
    goalText: sc.goalText,
    pct: st.cleared ? 100 : (res.pct || 0),
    detail: res.detail || "",
    yearsLeft,
    cleared: Boolean(st.cleared),
    clearRank: st.clearRank || null,
    failed: Boolean(st.failed),
    newlyCleared
  };
  return st.lastProgress;
}

async function startRealModelCareer(modelId, opts = {}) {
  const model = getRealPlayerModelById(modelId);
  if (!model) return;
  const customName = (opts.customName || "").trim() || model.aliasName;
  const useRandomTeam = Boolean(opts.randomTeam);
  const allTeamKeys = typeof teamsData !== "undefined" ? Object.keys(teamsData) : [model.teamKey];
  const chosenTeamKey = useRandomTeam
    ? allTeamKeys[Math.floor(Math.random() * allTeamKeys.length)]
    : model.teamKey;

  if (typeof amateur !== "undefined" && amateur) {
    amateur.backgroundHistory = model.backgroundHistory || "高卒";
    amateur.seasonRecords = [];
  }

  const posInfo = (typeof posData !== "undefined" && posData[model.posKey])
    ? posData[model.posKey]
    : ((typeof positionData !== "undefined" && positionData[model.posKey])
      ? positionData[model.posKey]
      : { name: model.isPitcher ? "先発投手" : "野手", uzrAdj: 0 });

  const baseStats = { ...model.stats };
  const basePotentials = { ...model.potentials };
  if (model.isPitcher) {
    if (typeof baseStats.recovery !== "number") baseStats.recovery = 60;
    if (typeof baseStats.defense !== "number") baseStats.defense = 55;
    if (typeof basePotentials.recovery !== "number") basePotentials.recovery = 88;
    if (typeof basePotentials.defense !== "number") basePotentials.defense = 78;
  }
  const growthRates = {};
  Object.keys(baseStats).forEach(k => { growthRates[k] = 1.05; });

  player = {
    name: customName,
    nationality: "JPN",
    homeCountry: "JP",
    eraId: model.eraId || "HISTORIC_1985",
    isPitcher: Boolean(model.isPitcher),
    posKey: model.posKey,
    posName: posInfo.name || model.posKey,
    posUzrAdj: typeof posInfo.uzrAdj === "number" ? posInfo.uzrAdj : 0,
    throws: model.throws || "R",
    bats: model.bats || "R",
    batHand: model.bats || "R",
    pitcherRole: model.isPitcher ? "SP" : null,
    pitchForm: "THREE_QUARTER",
    formSwitchAdaptYears: 0,
    typeKey: model.isPitcher ? "ace" : "balanced",
    type: model.typeLabel || "レジェンドモデル",
    weaknessKey: "none",
    weaknessName: "標準（弱点なし）",
    subPositions: [],
    isGenius: true,
    growthRates,
    growthSpeedMult: 1.08,
    injuryResilience: model.injuryResilience || "A",
    stats: baseStats,
    potentials: basePotentials,
    isIkusei: Boolean(model.isIkusei),
    uniformNumber: model.uniformNumber,
    agentPolicy: "BALANCED",
    hadNonMoneyAgent: true,
    growthCurve: (typeof curveData !== "undefined" && model.growthCurve && curveData[model.growthCurve]) ? model.growthCurve : "normal",
    platoonProfile: !model.isPitcher
      ? (typeof generateBatterPlatoonProfile === "function"
        ? generateBatterPlatoonProfile(model.bats || "R")
        : { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 })
      : null,
    signaturePitch: null,
    hiddenPotential: "NONE",
    seasonHighlights: [],
    createdVersion: typeof APP_VERSION !== "undefined" ? APP_VERSION : null,
    ...(typeof createEmptyTwoWayState === "function" ? createEmptyTwoWayState() : {}),
    ghostModeState: {
      modelId: model.id,
      modelLabel: model.modelLabel,
      icon: model.icon,
      seasonsWon: 0,
      seasonsTotal: 0,
      unlockedMilestones: [],
      bonusScore: 0,
      lastComparison: null
    }
  };
  if (player.isPitcher && typeof getSignaturePitch === "function") {
    player.signaturePitch = getSignaturePitch(player);
  }
  if (typeof generateDeclineProfile === "function") {
    player.declineProfile = generateDeclineProfile(Boolean(player.isPitcher));
  }
  if (typeof normalizeTwoWayAndConvertFields === "function") {
    normalizeTwoWayAndConvertFields(player);
  }

  if (typeof setupProScreenAndBaseState === "function") {
    setupProScreenAndBaseState({
      startAge: model.startAge,
      teamKey: chosenTeamKey,
      salary: model.initSalary,
      signBonus: model.signBonus,
      trust: 62,
      fanSupport: 58,
      leagueMode: "NPB",
      contractYears: 0,
      draftRank: model.draftRank
    });
  }
  player.calendarYear = model.startCalendarYear;
  player.uniformNumber = model.uniformNumber;
  player.isIkusei = Boolean(model.isIkusei);
  if (model.isTwoWay) {
    const bStats = model.batStats ? { ...model.batStats } : { contact: 50, power: 62, eye: 48, speed: 60, arm: 68, defense: 48 };
    const bPots = model.batPotentials ? { ...model.batPotentials } : { contact: 92, power: 99, eye: 94, speed: 94, arm: 96, defense: 78 };
    player.hiddenBatterProfile = {
      tier: "S",
      revealed: true,
      preferredPosKey: "OF",
      batTypeKey: "slugger",
      baseStats: bStats,
      potentials: bPots
    };
    if (typeof activateMidCareerTwoWay === "function") {
      activateMidCareerTwoWay(player, { origin: "CREATION" });
    }
    player.twoWayStartYear = player.calendarYear;
    if (!player.twoWayBatCurrent1 && typeof createStatObject === "function") player.twoWayBatCurrent1 = createStatObject(false);
    if (!player.twoWayBatCareer1 && typeof createStatObject === "function") player.twoWayBatCareer1 = createStatObject(false);
  }

  ["createScreen", "startScreen", "amateurScreen", "retirementScreen"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  const gameEl = document.getElementById("gameScreen");
  if (gameEl) gameEl.style.display = "block";

  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`${model.icon} 【なりきりIF開始】${model.modelLabel}（${model.startCalendarYear}年・${getEraTeamName(chosenTeamKey, model.startCalendarYear)}）`);
  }
  if (typeof saveGameState === "function") saveGameState("pro");
  if (typeof updateUI === "function") updateUI();

  if (typeof showAlertModal === "function") {
    await showAlertModal(
      `${model.icon} なりきりIF：${model.modelLabel} スタート！`,
      `<div style="line-height:1.65;">
        <p style="margin:0 0 8px;"><b>${customName}</b>（${model.startCalendarYear}年 / ${getEraTeamName(chosenTeamKey, model.startCalendarYear)} / 背番号#${model.uniformNumber}）として伝説のキャリアを歩み始めます。</p>
        <p style="margin:0 0 8px; font-size:13px; color:#334155;">${model.tagline}</p>
        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:8px 10px; font-size:12.5px;">
          <b>👻 史実ゴースト目標：</b>${model.ghostCareer.label}<br>
          毎オフ、同年齢の史実成績との比較と限定マイルストーン達成でボーナススコアを獲得できます！
        </div>
      </div>`
    );
  }
}

async function startCareerScenario(scenarioId, opts = {}) {
  const sc = getCareerScenarioById(scenarioId);
  if (!sc) return;
  const customName = (opts.customName || "").trim() || sc.aliasName;
  const posInfo = (typeof posData !== "undefined" && posData[sc.posKey])
    ? posData[sc.posKey]
    : ((typeof positionData !== "undefined" && positionData[sc.posKey])
      ? positionData[sc.posKey]
      : { name: sc.isPitcher ? "先発投手" : "野手", uzrAdj: 0 });

  if (typeof amateur !== "undefined" && amateur) {
    amateur.backgroundHistory = "高卒";
    amateur.seasonRecords = [];
  }

  const baseStats = { ...sc.stats };
  const basePotentials = { ...sc.potentials };
  if (sc.isPitcher) {
    if (typeof baseStats.recovery !== "number") baseStats.recovery = 62;
    if (typeof baseStats.defense !== "number") baseStats.defense = 56;
    if (typeof basePotentials.recovery !== "number") basePotentials.recovery = 84;
    if (typeof basePotentials.defense !== "number") basePotentials.defense = 76;
  }
  const growthRates = {};
  Object.keys(baseStats).forEach(k => { growthRates[k] = 1.0; });

  player = {
    name: customName,
    nationality: "JPN",
    homeCountry: "JP",
    eraId: "MODERN_2026",
    isPitcher: Boolean(sc.isPitcher),
    posKey: sc.posKey,
    posName: posInfo.name || sc.posKey,
    posUzrAdj: typeof posInfo.uzrAdj === "number" ? posInfo.uzrAdj : 0,
    throws: sc.throws || "R",
    bats: sc.bats || "R",
    batHand: sc.bats || "R",
    pitcherRole: sc.isPitcher ? "SP" : null,
    pitchForm: "THREE_QUARTER",
    formSwitchAdaptYears: 0,
    typeKey: sc.isPitcher ? "ace" : "balanced",
    type: "分岐点シナリオ",
    weaknessKey: "none",
    weaknessName: "標準（弱点なし）",
    subPositions: [],
    isGenius: false,
    growthRates,
    growthSpeedMult: 1.0,
    injuryResilience: "B",
    stats: baseStats,
    potentials: basePotentials,
    isIkusei: Boolean(sc.isIkusei),
    uniformNumber: sc.uniformNumber,
    agentPolicy: "BALANCED",
    hadNonMoneyAgent: true,
    growthCurve: "normal",
    platoonProfile: !sc.isPitcher
      ? (typeof generateBatterPlatoonProfile === "function"
        ? generateBatterPlatoonProfile(sc.bats || "R")
        : { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 })
      : null,
    signaturePitch: null,
    hiddenPotential: "NONE",
    seasonHighlights: [],
    createdVersion: typeof APP_VERSION !== "undefined" ? APP_VERSION : null,
    ...(typeof createEmptyTwoWayState === "function" ? createEmptyTwoWayState() : {}),
    scenarioState: {
      scenarioId: sc.id,
      title: sc.title,
      icon: sc.icon,
      startYear: 2026,
      maxYears: sc.maxYears || 5,
      cleared: false,
      clearRank: null,
      failed: false,
      bonusScore: 0,
      lastProgress: null
    }
  };
  if (player.isPitcher && typeof getSignaturePitch === "function") {
    player.signaturePitch = getSignaturePitch(player);
  }
  if (typeof generateDeclineProfile === "function") {
    player.declineProfile = generateDeclineProfile(Boolean(player.isPitcher));
  }
  if (typeof normalizeTwoWayAndConvertFields === "function") {
    normalizeTwoWayAndConvertFields(player);
  }

  if (typeof setupProScreenAndBaseState === "function") {
    setupProScreenAndBaseState({
      startAge: sc.age,
      teamKey: sc.teamKey,
      salary: sc.salary,
      signBonus: 0,
      trust: sc.id === "farm_king_awakening" ? 38 : 65,
      fanSupport: 65,
      leagueMode: "NPB",
      contractYears: 0,
      draftRank: sc.isIkusei ? "IKUSEI" : 1
    });
  }
  player.calendarYear = 2026;
  player.age = sc.age;
  player.proYear = sc.proYear;
  player.salary = sc.salary;
  player.totalSalary = Math.round(sc.salary * Math.max(2, sc.proYear * 0.5));
  player.uniformNumber = sc.uniformNumber;
  player.isIkusei = Boolean(sc.isIkusei);
  player.faTotalDays = sc.faTotalDays || 0;
  player.overseasFaDays = sc.overseasFaDays || 0;
  player.hasDomesticFA = Boolean(sc.hasDomesticFA);
  player.hasOverseasFA = Boolean(sc.hasOverseasFA);
  player.career1 = { ...createStatObject(sc.isPitcher), ...(sc.seedCareer1 || {}) };
  player._scenarioStartHistLen = 0;

  ["createScreen", "startScreen", "amateurScreen", "retirementScreen"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  const gameEl = document.getElementById("gameScreen");
  if (gameEl) gameEl.style.display = "block";

  if (typeof recordCareerHighlight === "function") {
    recordCareerHighlight(`${sc.icon} 【分岐点シナリオ開始】${sc.title}（${sc.age}歳・プロ${sc.proYear}年目）`);
  }
  if (typeof saveGameState === "function") saveGameState("pro");
  if (typeof updateUI === "function") updateUI();

  if (typeof showAlertModal === "function") {
    await showAlertModal(
      `${sc.icon} 分岐点シナリオ：${sc.title}`,
      `<div style="line-height:1.65;">
        <p style="margin:0 0 8px;"><b>${customName}</b>（${sc.age}歳・プロ${sc.proYear}年目 / ${getEraTeamName(sc.teamKey, 2026)} / 年俸${sc.salary}万）のキャリア途中から乗っ取ります！</p>
        <p style="margin:0 0 8px; font-size:13px; color:#334155;">${sc.premise}</p>
        <div style="background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; padding:8px 10px; font-size:12.5px;">
          <b>🎯 クリア条件（${sc.maxYears}年以内）：</b>${sc.clearLabel}<br>
          <b>⭐ Sランク条件：</b>${sc.sRankLabel}
        </div>
      </div>`
    );
  }
}


// ============================================================================
// Ver 4.26: 逆輸入・世界ブランド（ワープ戦略可視化）＆ 1秒比較タグ共通ヘルパー
// ============================================================================
function getWorldBrandInfo(p = player) {
  if (!p || typeof p !== "object") {
    return { tier: 0, code: "NONE", label: "", badgeText: "", salaryMult: 1.0, starterGuarantee: false, sourceLeague: null, tooltip: "" };
  }
  const nat = String(p.nationality || p.homeCountry || "JPN").toUpperCase();
  const home = String(p.homeCountry || "").toUpperCase();
  const isJpPlayer = nat === "JP" || nat === "JPN" || home === "JP" || home === "JPN";
  const homeLeague = isJpPlayer
    ? "NPB"
    : ((nat === "KR" || nat === "KOR" || home === "KR" || home === "KOR")
      ? "KBO"
      : ((nat === "TW" || nat === "TWN" || home === "TW" || home === "TWN")
        ? "CPBL"
        : ((nat === "US" || nat === "USA" || home === "US" || home === "USA") ? "MLB" : null)));
  const hist = Array.isArray(p.history) ? p.history : [];
  const isP = Boolean(p.isPitcher);
  const curLeague = p.leagueMode || "NPB";

  const eliteLeagues = new Set();
  let recentForeignDominantLeague = null;
  let recentForeignGoodLeague = null;
  const recentSlice = hist.slice(-3);

  const calcOpsFromStat = (s) => {
    const ab = s.ab || 0;
    const hCnt = s.h || 0;
    const bb = s.bb || 0;
    const hbp = s.hbp || 0;
    const sf = s.sf || 0;
    const hr = s.hr || 0;
    const d2 = (typeof s.double === "number" ? s.double : (s.b2 || 0));
    const d3 = (typeof s.triple === "number" ? s.triple : (s.b3 || 0));
    const tb = (typeof s.tb === "number" && s.tb > 0) ? s.tb : (hCnt + d2 + d3 * 2 + hr * 3);
    const obpDen = ab + bb + hbp + sf;
    const obp = obpDen > 0 ? (hCnt + bb + hbp) / obpDen : 0;
    const slg = ab > 0 ? tb / ab : 0;
    return obp + slg;
  };

  const hasOfficialTitle = (h) => {
    if (!h || !Array.isArray(h.titles) || h.titles.length === 0) return false;
    return h.titles.some(t => {
      if (typeof isOfficialSeasonTitleName === "function") return isOfficialSeasonTitleName(t);
      const tName = typeof t === "string" ? t : (t && t.name ? String(t.name) : "");
      return tName.length > 0 && !tName.startsWith("月間MVP");
    });
  };

  const isDominantRow = (h) => {
    const s1 = h && h.stats1 ? h.stats1 : null;
    const s2 = h && h.stats2 ? h.stats2 : null;
    const lg = h && h.leagueMode ? h.leagueMode : "NPB";
    const s = (lg === "US_INDIE" || lg === "JP_INDIE") ? (s2 || s1) : s1;
    if (!s) return false;
    const hasTitle = hasOfficialTitle(h);
    const war = typeof h.war === "number" ? h.war : 0;
    if (isP) {
      const ip = (s.ipOuts || 0) / 3;
      const g = s.g || 0;
      const era = ip > 0 ? ((s.er || 0) * 9) / ip : 99;
      if ((ip >= 80 || g >= 38) && era <= 2.65) return true;
      if (hasTitle || war >= 3.5) return true;
      return false;
    } else {
      const ab = s.ab || 0;
      const hr = s.hr || 0;
      const ops = calcOpsFromStat(s);
      if (ab >= 220 && (ops >= 0.880 || hr >= 25)) return true;
      if (hasTitle || war >= 3.5) return true;
      return false;
    }
  };

  const isGoodRow = (h) => {
    const s1 = h && h.stats1 ? h.stats1 : null;
    const s2 = h && h.stats2 ? h.stats2 : null;
    const lg = h && h.leagueMode ? h.leagueMode : "NPB";
    const s = (lg === "US_INDIE" || lg === "JP_INDIE") ? (s2 || s1) : s1;
    if (!s) return false;
    const war = typeof h.war === "number" ? h.war : 0;
    if (isP) {
      const ip = (s.ipOuts || 0) / 3;
      const g = s.g || 0;
      const era = ip > 0 ? ((s.er || 0) * 9) / ip : 99;
      return ((ip >= 45 || g >= 25) && era <= 3.45) || war >= 1.8;
    } else {
      const ab = s.ab || 0;
      const hr = s.hr || 0;
      const ops = calcOpsFromStat(s);
      return (ab >= 160 && (ops >= 0.780 || hr >= 14)) || war >= 1.8;
    }
  };

  hist.forEach((h) => {
    const lg = h && h.leagueMode ? h.leagueMode : "NPB";
    if (["NPB", "MLB", "KBO", "CPBL"].includes(lg) && (isDominantRow(h) || isGoodRow(h))) {
      eliteLeagues.add(lg);
    }
  });

  // 非日本選手向けの「逆輸入ワープ」実績判定（母国リーグ以外の海外リーグでの直近活躍のみ）
  if (!isJpPlayer) {
    for (let i = recentSlice.length - 1; i >= 0; i--) {
      const h = recentSlice[i];
      const lg = h && h.leagueMode ? h.leagueMode : "NPB";
      if (["NPB", "KBO", "CPBL", "US_INDIE"].includes(lg) && lg !== homeLeague) {
        if (!recentForeignDominantLeague && isDominantRow(h)) {
          recentForeignDominantLeague = lg;
        } else if (!recentForeignGoodLeague && isGoodRow(h)) {
          recentForeignGoodLeague = lg;
        }
      }
    }
  }

  // Tier 3: 全国籍共通・2リーグ以上で主力実績を持つ「ワールドスター」
  if (eliteLeagues.size >= 2) {
    const lgList = Array.from(eliteLeagues).join("・");
    return {
      tier: 3,
      code: "WORLD_STAR",
      label: "ワールドスター",
      badgeText: "👑ワールドスター",
      salaryMult: 1.20,
      starterGuarantee: true,
      sourceLeague: recentForeignDominantLeague || curLeague,
      bg: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
      color: "#92400e",
      border: "#f59e0b",
      tooltip: `${lgList}の複数リーグで主力実績を証明済み（他リーグ移籍・オークション時に年俸+20%＆主力確約補正）`
    };
  }

  // 非日本選手限定：逆輸入ブレイク（メリル・ケリー／テームズ／ポンセ型）
  if (!isJpPlayer && recentForeignDominantLeague) {
    return {
      tier: 2,
      code: "REVERSE_BREAKOUT",
      label: "逆輸入ブレイク",
      badgeText: "🚀逆輸入ブレイク",
      salaryMult: 1.35,
      starterGuarantee: true,
      sourceLeague: recentForeignDominantLeague,
      bg: "linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)",
      color: "#6b21a8",
      border: "#a855f7",
      tooltip: `${recentForeignDominantLeague}での圧倒的実績により世界評価が急騰中！MLB／他リーグ復帰時に年俸+35%＆スタメン保証の逆輸入補正が発動します`
    };
  }

  // 非日本選手限定：逆輸入候補
  if (!isJpPlayer && recentForeignGoodLeague) {
    return {
      tier: 1,
      code: "REVERSE_CANDIDATE",
      label: "逆輸入候補",
      badgeText: "🌍逆輸入候補",
      salaryMult: 1.15,
      starterGuarantee: false,
      sourceLeague: recentForeignGoodLeague,
      bg: "#e0f2fe",
      color: "#075985",
      border: "#38bdf8",
      tooltip: `${recentForeignGoodLeague}での好成績をスカウトが注視中！もう一段無双すれば「🚀逆輸入ブレイク(+35%＆スタメン保証)」へ昇格します（現在：他リーグ移籍時+15%）`
    };
  }

  return { tier: 0, code: "NONE", label: "", badgeText: "", salaryMult: 1.0, starterGuarantee: false, sourceLeague: null, tooltip: "" };
}

function getReverseImportWarpBonus(p = player, targetLeague = "MLB") {
  const wb = getWorldBrandInfo(p);
  if (!wb || wb.tier <= 0) {
    return { applied: false, salaryMult: 1.0, starterGuarantee: false, badgeText: "", note: "" };
  }
  const curLg = (p && p.leagueMode) || "NPB";
  // 同リーグ残留には逆輸入ブーストをかけない（ワールドスターの複数リーグ実績は他リーグ移籍時に発動）
  if (targetLeague === curLg && wb.tier < 3) {
    return { applied: false, salaryMult: 1.0, starterGuarantee: false, badgeText: "", note: "" };
  }
  if (targetLeague === curLg && wb.tier === 3) {
    return { applied: true, salaryMult: 1.08, starterGuarantee: true, badgeText: wb.badgeText, note: "世界ブランド評価(+8%)" };
  }
  const pct = Math.round((wb.salaryMult - 1) * 100);
  return {
    applied: true,
    salaryMult: wb.salaryMult,
    starterGuarantee: wb.starterGuarantee,
    badgeText: wb.badgeText,
    note: `${wb.badgeText}補正（年俸+${pct}%${wb.starterGuarantee ? "・スタメン保証" : ""}）`
  };
}


function getTeamDisplayName(teamKey, leagueHint = null) {
  if (!teamKey) return "球団";
  const k = String(teamKey);
  const lg = leagueHint || (typeof player !== "undefined" && player && player.leagueMode) || "NPB";
  if (lg === "MLB" && typeof mlbTeamsData !== "undefined" && mlbTeamsData[k]) return mlbTeamsData[k].name || k;
  if (lg === "KBO" && typeof kboTeamsData !== "undefined" && kboTeamsData[k]) return kboTeamsData[k].name || k;
  if (lg === "CPBL" && typeof cpblTeamsData !== "undefined" && cpblTeamsData[k]) return cpblTeamsData[k].name || k;
  if (typeof getEraTeamName === "function") {
    const eraName = getEraTeamName(k, (typeof player !== "undefined" && player) ? player.calendarYear : null);
    if (eraName && eraName !== k) return eraName;
  }
  if (typeof teamsData !== "undefined" && teamsData[k]) return teamsData[k].name || k;
  if (typeof mlbTeamsData !== "undefined" && mlbTeamsData[k]) return mlbTeamsData[k].name || k;
  if (typeof kboTeamsData !== "undefined" && kboTeamsData[k]) return kboTeamsData[k].name || k;
  if (typeof cpblTeamsData !== "undefined" && cpblTeamsData[k]) return cpblTeamsData[k].name || k;
  return k;
}

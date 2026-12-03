const SAVE_STORAGE_KEY = "baseball_career_sim_save_v1";
const ARCHIVE_STORAGE_KEY = "baseball_career_sim_archive_v1";

let player = {};
let amateur = {};
let currentPhase = "create";
let isProcessing = false;

const NPB_FARM_EXP_TEAMS = {
  OISIX: { name: "オイシックス新潟", short: "オイシックス", bg: "#ea580c", pfHR: 1.0, league: "E" },
  HAYATE: { name: "くふうハヤテ静岡", short: "ハヤテ", bg: "#0284c7", pfHR: 1.0, league: "W" }
};

// 中南米ルート（ドミニカ・ベネズエラ・キューバからのプロ入り）有効化フラグ
// 再公開時は true に変更すると出身国選択肢・チャレンジ・開始ルートが復元されます
const ENABLE_LATAM_CAREER_ROUTES = false;

function isLatamCareerRoutesEnabled() {
  return typeof ENABLE_LATAM_CAREER_ROUTES !== "undefined" && Boolean(ENABLE_LATAM_CAREER_ROUTES);
}

const CHALLENGES_CATALOG = [
  { id: "CH01_WORLD_TRAVELER", title: "ワールドトラベラー", desc: "NPB・MLB・KBO・CPBLの4大リーグすべてで1軍（メジャー）出場を果たす", badge: "🌍" },
  { id: "CH02_ASIA_TRIPLE_CROWN", title: "アジア三冠王者", desc: "NPB・KBO・CPBLのすべてでリーグ優勝（チーム1位）を経験する", badge: "👑" },
  { id: "CH03_AGE28_COMEBACK", title: "28歳・戦力外からの下剋上", desc: "28歳以上で戦力外通告を受けた後、1軍タイトル獲得または年俸1億円到達", badge: "🔥" },
  { id: "CH04_IKUSEI_TO_HOF", title: "育成ドラフトからMLB殿堂入り", desc: "NPB育成ドラフト指名から這い上がり、MLB殿堂入りを果たす", badge: "🏛️" },
  { id: "CH05_JOURNEYMAN", title: "究極のジャーニーマン", desc: "プロ通算6球団以上に所属し、1000安打または100勝または100セーブ達成", badge: "🧳" },
  { id: "CH06_DSL_DREAM", title: "16歳・DSLからのアメリカンドリーム", desc: "ドミニカ/ベネズエラ16歳スタートからMLB通算WAR50以上またはMLB殿堂入り", badge: "⭐", latamOnly: true },
  { id: "CH07_CUBAN_TREASURE", title: "キューバの至宝", desc: "キューバ野球連盟公式派遣のNPB育成からMVPまたは沢村賞を獲得する", badge: "🇨🇺", latamOnly: true },
  { id: "CH08_FARM_EXP_STAR", title: "2軍参入球団の星", desc: "オイシックス/くふうハヤテ経由でNPBドラフト指名され、1軍オールスター出場", badge: "🌟" },
  { id: "CH09_KBO_SOLDIER", title: "兵役を乗り越えて", desc: "韓国・尚武（国軍体育部隊）を経てKBOポスティングでMLBメジャー昇格", badge: "🫡" },
  { id: "CH10_NAGATA_STAR", title: "永田條款・逆輸入の星", desc: "日本出身→台湾留学で永田ルール/CPBL実績を積み、NPBまたはMLBの1軍で活躍", badge: "✈️" },
  { id: "CH11_MONEY_GAME", title: "マネーゲームの覇者", desc: "MONEY型代理人のみを貫き、生涯獲得年俸300億円以上に到達する", badge: "💰" },
  { id: "CH12_ONE_FRANCHISE", title: "一生フランチャイズ", desc: "プロ生涯を単一球団のみで貫き、永久欠番＆名球会入りを達成する", badge: "🏟️" }
];

function getActiveChallengesCatalog(unlockedIds = []) {
  if (isLatamCareerRoutesEnabled()) return CHALLENGES_CATALOG;
  const unlockedSet = new Set(Array.isArray(unlockedIds) ? unlockedIds : []);
  return CHALLENGES_CATALOG.filter(c => !c.latamOnly || unlockedSet.has(c.id));
}

/**
 * 球団キーから球団情報（NPB / MLB / KBO / CPBL / 独立 / NPB2軍参入 全対応）を取得する。
 * @param {string} teamKey
 * @returns {object}
 */
function getTeamInfo(teamKey) {
  return teamsData[teamKey]
    || mlbTeamsData[teamKey]
    || (typeof kboTeamsData !== "undefined" && kboTeamsData[teamKey])
    || (typeof cpblTeamsData !== "undefined" && cpblTeamsData[teamKey])
    || (typeof indieTeamsData !== "undefined" && indieTeamsData[teamKey])
    || NPB_FARM_EXP_TEAMS[teamKey]
    || { name: "不明", bg: "#4a5568", pfHR: 1.0, league: "C" };
}

/**
 * 現在の所属リーグがKBOまたはCPBLか判定する。
 * @param {string} [mode]
 * @returns {boolean}
 */
function isAsianOverseasLeague(mode = player?.leagueMode) {
  return mode === "KBO" || mode === "CPBL";
}

/**
 * リーグ識別子に応じた表示ラベルを返す。
 * @param {string} [mode]
 * @returns {string}
 */
function getLeagueDisplayName(mode = player?.leagueMode) {
  if (mode === "MLB") return "MLB";
  if (mode === "KBO") return "KBO";
  if (mode === "CPBL") return "CPBL";
  if (mode === "JP_INDIE") return "日本独立L";
  if (mode === "NPB_FARM_EXP") return "NPB2軍";
  return "NPB";
}

/**
 * 選手の出身国コード（"JP" | "KR" | "TW" | "US" | "DO" | "VE" | "CU"）を正規化して返す。
 * @param {object} [p]
 * @returns {string}
 */
function normalizeHomeCountry(p = player) {
  const hc = p && p.homeCountry;
  if (hc === "JP" || hc === "KR" || hc === "TW" || hc === "US" || hc === "DO" || hc === "VE" || hc === "CU") return hc;
  if (hc === "DOM") return "DO";
  if (hc === "VEN") return "VE";
  if (hc === "CUB") return "CU";
  const nat = p && p.nationality;
  if (nat === "KOR" || nat === "KR") return "KR";
  if (nat === "TWN" || nat === "TW") return "TW";
  if (nat === "USA" || nat === "US") return "US";
  if (nat === "DOM" || nat === "DO") return "DO";
  if (nat === "VEN" || nat === "VE") return "VE";
  if (nat === "CUB" || nat === "CU") return "CU";
  return "JP";
}

function isLatamHomeCountry(p = player) {
  const hc = normalizeHomeCountry(p);
  return hc === "DO" || hc === "VE" || hc === "CU";
}

/**
 * 出身国に対応した母国プロリーグ（"NPB" | "KBO" | "CPBL" | "MLB" | "LATAM"）を返す。
 * @param {object} [p]
 * @returns {string}
 */
function getHomeLeagueMode(p = player) {
  const hc = normalizeHomeCountry(p);
  if (hc === "KR") return "KBO";
  if (hc === "TW") return "CPBL";
  if (hc === "US") return "MLB";
  if (hc === "DO" || hc === "VE" || hc === "CU") return "LATAM";
  return "NPB";
}

/**
 * 指定リーグにおいて対象選手が「外国人枠」として扱われるか判定する。
 * 母国リーグおよび野球留学で現地枠を得たリーグではローカル枠（false）、他国リーグでは外国人枠（true）となる。
 * @param {object} [p]
 * @param {string} [leagueMode]
 * @returns {boolean}
 */
function isForeignPlayerInLeague(p = player, leagueMode = p?.leagueMode) {
  if (!p) return false;
  const lg = leagueMode || p.leagueMode || "NPB";
  if (lg === "JP_INDIE" || lg === "NPB_FARM_EXP") {
    return !(normalizeHomeCountry(p) === "JP" || p.studyAbroadLocalLeague === "NPB" || p.hasNpbDomesticForeignExempt);
  }
  if (lg === "NPB" && (p.npbJoinedAsForeign || p.taiwanDirectNpbOrigin) && !p.hasNpbDomesticForeignExempt) return true;
  if (lg === "CPBL" && p.cpblJoinedAsForeign && !p.hasCpblDomesticForeignExempt) return true;
  if (lg === getHomeLeagueMode(p)) return false;
  if (lg === "NPB" && p.studyAbroadLocalLeague === "NPB" && !p.hasNpbDomesticForeignExempt) {
    const isNpbLocalAllowed = Boolean(p.hasEnteredNPBDraft) || !(p.hasPlayedKBO || p.hasPlayedCPBL || p.hasPlayedMLB);
    if (!isNpbLocalAllowed) return true;
  }
  if (lg === "CPBL" && p.studyAbroadLocalLeague === "CPBL" && !p.hasCpblDomesticForeignExempt) {
    const isCpblLocalAllowed = (Boolean(p.hasPlayedCPBL) && !p.cpblJoinedAsForeign) || !(p.hasPlayedNPB || p.hasPlayedKBO || p.hasPlayedMLB);
    if (!isCpblLocalAllowed) return true;
  }
  if (p.studyAbroadLocalLeague && lg === p.studyAbroadLocalLeague) return false;
  if (lg === "NPB" && p.hasNpbDomesticForeignExempt) return false;
  if (lg === "CPBL" && p.hasCpblDomesticForeignExempt) return false;
  return true;
}

/**
 * 対象選手が母国プロリーグ（NPB / KBO / CPBL / MLB）にドラフト等を経て在籍した経験があるか判定する。
 * @param {object} [p]
 * @param {string|null} [targetLeague]
 * @returns {boolean}
 */
function hasPlayedHomeLeague(p = player, targetLeague = null) {
  if (!p) return false;
  const lg = targetLeague || getHomeLeagueMode(p);
  if (lg === "NPB") {
    if (p.hasPlayedNPB === true) return true;
    if (p.hasPlayedHomeLeague && getHomeLeagueMode(p) === "NPB") return true;
    if (p.hasEnteredNPBDraft || p.npbLastTeamKey) return true;
    if (p.leagueMode === "NPB" && !p.npbJoinedAsForeign) return true;
    if (Array.isArray(p.history) && typeof teamsData !== "undefined") {
      const npbNames = new Set(Object.values(teamsData).map(t => t.name));
      if (p.history.some(h => h && (h.leagueMode === "NPB" || npbNames.has(h.teamName)) && !p.npbJoinedAsForeign)) {
        return true;
      }
    }
    return false;
  }
  if (lg === "KBO") {
    if (p.hasPlayedKBO === true) return true;
    if (p.hasPlayedHomeLeague && getHomeLeagueMode(p) === "KBO") return true;
    if (p.leagueMode === "KBO" && !isForeignPlayerInLeague(p, "KBO")) return true;
    if ((p.kboYearsCount || 0) > 0 && !isForeignPlayerInLeague(p, "KBO")) return true;
    if (Array.isArray(p.history) && typeof kboTeamsData !== "undefined") {
      const kboNames = new Set(Object.values(kboTeamsData).map(t => t.name));
      if (p.history.some(h => h && (h.leagueMode === "KBO" || kboNames.has(h.teamName)) && !isForeignPlayerInLeague(p, "KBO"))) {
        return true;
      }
    }
    return false;
  }
  if (lg === "CPBL") {
    if (p.hasPlayedCPBL === true) return true;
    if (p.hasPlayedHomeLeague && getHomeLeagueMode(p) === "CPBL") return true;
    if (p.leagueMode === "CPBL" && !isForeignPlayerInLeague(p, "CPBL")) return true;
    if ((p.cpblServiceYears || 0) > 0 && !isForeignPlayerInLeague(p, "CPBL")) return true;
    if (Array.isArray(p.history) && typeof cpblTeamsData !== "undefined") {
      const cpblNames = new Set(Object.values(cpblTeamsData).map(t => t.name));
      if (p.history.some(h => h && (h.leagueMode === "CPBL" || cpblNames.has(h.teamName)) && !isForeignPlayerInLeague(p, "CPBL"))) {
        return true;
      }
    }
    return false;
  }
  return Boolean(p.hasPlayedMLB || p.leagueMode === "MLB");
}

/**
 * MLB挑戦資格判定用に、NPB/KBO/CPBLでの通算プロ年数を算出する。
 * @param {object} [p]
 * @returns {number}
 */
function getOverseasProYearsForMlb(p = player) {
  if (!p) return 0;
  const isMilTeamName = (tn) => {
    const s = String(tn || "");
    return s.includes("尚武") || s.includes("兵役") || s.includes("一般現役兵");
  };
  const histYears = Array.isArray(p.history)
    ? new Set(
      p.history
        .filter(h => h && !isMilTeamName(h.teamName) && (!h.leagueMode || ["NPB", "KBO", "CPBL"].includes(h.leagueMode)) && h.year != null)
        .map(h => h.year)
    ).size
    : 0;
  const kboYrs = p.kboYearsCount || 0;
  const cpblYrs = p.cpblServiceYears || 0;
  const rawPro = p.proYears ?? p.proYear ?? 0;
  const nonMlbPro = !p.hasPlayedMLB ? rawPro : Math.max(0, rawPro - (p.mlbYearsCount || 0));
  return Math.max(histYears, kboYrs, cpblYrs, nonMlbPro);
}

/**
 * MLBベテランFA資格（mlbIsVeteranFA）の判定を一本化する。
 * ① MLBサービスタイム1,032日（6年）到達時、または
 * ② 海外プロ（NPB/KBO/CPBL）で25歳以上かつプロ6年以上を満たしてMLB契約した時のみ true。
 * @param {object} [p]
 * @param {object} [opts]
 * @returns {boolean}
 */
function resolveMlbVeteranFaStatus(p = player, opts = {}) {
  if (!p) return false;
  const srvDays = typeof p.mlbServiceDays === "number" ? p.mlbServiceDays : 0;
  if (srvDays >= 1032) return true;
  if (p.mlbIsVeteranFA === true && opts.forceRecompute !== true) return true;

  const isUnder25 = Boolean(
    opts.isUnder25Posting
    || p.mlbUnder25Rule
    || (opts.contractType || p.mlbContractType) === "UNDER_25_RULE"
  );
  if (isUnder25 || p.mlbDraftRound != null) return false;

  const fromLeague = opts.fromLeague !== undefined ? opts.fromLeague : null;
  const isOverseasProOrigin = fromLeague === "NPB" || fromLeague === "KBO" || fromLeague === "CPBL"
    || (fromLeague === null && Boolean(
      p.hasPlayedNPB || p.hasPlayedKBO || p.hasPlayedCPBL
      || p.npbLastTeamKey || p.kboPostedFromTeamKey || p.cpblOriginTeam
    ));
  if (!isOverseasProOrigin) return false;
  return (p.age || 0) >= 25 && getOverseasProYearsForMlb(p) >= 6;
}

/**
 * KBO（7年）・CPBL（8年）の大卒FA短縮対象となる「4年制大学卒業」かどうかを判定する。
 * 2年制短大・韓国2年制大・アーリードラフト・大学1〜3年中退・JUCO等は対象外。
 * @param {object} [p]
 * @param {object} [a]
 * @returns {boolean}
 */
function isFourYearCollegeGradPlayer(p = null, a = null) {
  if (p && typeof p.isFourYearCollegeGrad === "boolean") return p.isFourYearCollegeGrad;
  if (a && typeof a.isFourYearCollegeGrad === "boolean") return a.isFourYearCollegeGrad;
  // 旧セーブ互換フォールバック
  const bg = String((a && a.backgroundHistory) || "");
  if (!bg.includes("大卒")) return false;
  if (a && a.collegeMaxYears === 2) return false;
  if (/アーリー|中退|2年|短大|JUCO|3年|Junior/i.test(bg)) return false;
  return true;
}

/**
 * 選手の出身国・在学国・現在リーグ・契約枠・移籍資格を一括判定する単一モジュール。
 * @param {object} [p]
 * @param {object} [a]
 * @returns {object}
 */
function getPlayerEligibility(p = player, a = amateur) {
  const safeP = p || {};
  const safeA = a || {};
  const homeCountry = normalizeHomeCountry(safeP);
  const homeLeague = getHomeLeagueMode(safeP);
  const studyCountry = safeA.collegeCountry || safeA.hsCountry || homeCountry;
  const currentLeague = safeP.leagueMode || homeLeague;
  const isForeign = isForeignPlayerInLeague(safeP, currentLeague);

  let slotLabel = "ローカル枠";
  if (currentLeague === "MLB") {
    slotLabel = safeP.mlbRosterStatus === "MINORS" ? "マイナー" : "40人枠内";
  } else if (currentLeague === "JP_INDIE") {
    slotLabel = safeP.isIndieTrainee ? "独立L練習生" : "独立L選手契約";
  } else if (currentLeague === "NPB_FARM_EXP") {
    slotLabel = "NPB2軍参入球団";
  } else if (safeP.isIkusei) {
    slotLabel = isForeign ? "育成外国人枠" : "育成枠";
  } else if (isForeign) {
    slotLabel = (currentLeague === "KBO" && safeP.kboSlotType === "ASIA_QUARTER") ? "アジア枠" : "外国人枠";
  }

  const localEligibleLeagues = [homeLeague];
  if (safeP.studyAbroadLocalLeague && !localEligibleLeagues.includes(safeP.studyAbroadLocalLeague)) {
    localEligibleLeagues.push(safeP.studyAbroadLocalLeague);
  }
  if (safeP.hasNpbDomesticForeignExempt && !localEligibleLeagues.includes("NPB")) {
    localEligibleLeagues.push("NPB");
  }
  if (safeP.hasCpblDomesticForeignExempt && !localEligibleLeagues.includes("CPBL")) {
    localEligibleLeagues.push("CPBL");
  }

  const playedHome = hasPlayedHomeLeague(safeP, homeLeague);
  const mustEnterHomeDraft = !playedHome && homeLeague !== "MLB" && homeLeague !== "LATAM";

  const availableTransfers = [];
  if (currentLeague === "NPB") {
    const isCuLocked = Boolean(safeP.cuGovDispatch && !safeP.cuDefected);
    if (isForeign) {
      if (!isCuLocked) availableTransfers.push("FREE_AGENT_IMPORT");
    } else if (!safeP.isIkusei) {
      if (safeP.hasDomesticFA || (safeP.faTotalDays || 0) >= (safeP.faRequirementDays || 1160)) {
        availableTransfers.push("DOMESTIC_FA");
      }
      const ovDays = typeof safeP.overseasFaDays === "number" ? safeP.overseasFaDays : (safeP.faTotalDays || 0);
      const ovReq = safeP.faRequirementDays === 580 ? 580 : 1305;
      if (ovDays >= ovReq) availableTransfers.push("OVERSEAS_FA");
      availableTransfers.push("POSTING");
    }
  } else if (currentLeague === "KBO") {
    if (isForeign) {
      availableTransfers.push("FREE_AGENT_IMPORT");
    } else {
      const isCollegeGradKbo = isFourYearCollegeGradPlayer(safeP, safeA);
      const kboFaReqYrs = isCollegeGradKbo ? 7 : 8;
      const isKboMilPending = safeP.militaryStatus === "PENDING";
      const kboYrs = safeP.kboYearsCount || 1;
      if (kboYrs >= 7 && !isKboMilPending) availableTransfers.push("POSTING");
      if (kboYrs >= kboFaReqYrs) availableTransfers.push("DOMESTIC_FA");
    }
  } else if (currentLeague === "CPBL") {
    if (isForeign) {
      availableTransfers.push("FREE_AGENT_IMPORT");
    } else {
      const isCollegeGradCpbl = isFourYearCollegeGradPlayer(safeP, safeA);
      const cpblFaReqYrs = isCollegeGradCpbl ? 8 : 9;
      const cpblYrs = safeP.cpblServiceYears || 0;
      if (cpblYrs >= 3) availableTransfers.push("CPBL_OVERSEAS");
      if (cpblYrs >= cpblFaReqYrs) availableTransfers.push("DOMESTIC_FA");
    }
  } else if (currentLeague === "MLB") {
    if (safeP.mlbRosterStatus === "MINORS") {
      availableTransfers.push("MINOR_FA");
    } else {
      availableTransfers.push("MLB_FA");
    }
  } else if (currentLeague === "JP_INDIE" || currentLeague === "NPB_FARM_EXP") {
    availableTransfers.push("NPB_DRAFT", "OVERSEAS_PRO");
  }

  return {
    homeCountry,
    homeLeague,
    studyCountry,
    currentLeague,
    isForeign,
    slotLabel,
    localEligibleLeagues,
    hasPlayedHomeLeague: playedHome,
    mustEnterHomeDraft,
    availableTransfers
  };
}

/**
 * 現在の所属リーグの1シーズン試合数を返す（NPB: 143 / MLB: 162 / KBO: 144 / CPBL: 120）。
 * @returns {number}
 */
function getSeasonGames() {
  if (player.leagueMode === "MLB") return 162;
  if (player.leagueMode === "KBO") return 144;
  if (player.leagueMode === "CPBL") return 120;
  if (player.leagueMode === "JP_INDIE") return 68;
  if (player.leagueMode === "NPB_FARM_EXP") return 130;
  return 143;
}

/**
 * 現在の所持金（万円）を取得する（旧セーブデータ互換あり）。
 * @returns {number}
 */
function getFunds() {
  return typeof player.funds === "number" ? player.funds : (player.totalSalary || 0);
}

/**
 * 所持金（funds）から指定額を消費する。生涯獲得年俸（totalSalary）は減らさない。
 * @param {number} cost 消費額（万円）
 * @returns {boolean} 支払い成功時は true
 */
function spendFunds(cost) {
  const current = getFunds();
  if (current >= cost) {
    player.funds = current - cost;
    return true;
  }
  return false;
}

/**
 * 万円単位の金額を「〇億〇万」表記に整形する。
 * @param {number} manYen
 * @returns {string}
 */
function formatMoney(manYen) {
  if (manYen >= 10000) {
    const oku = Math.floor(manYen / 10000);
    const man = manYen % 10000;
    if (man === 0) return `${oku}億`;
    return `${oku}億${man}万`;
  }
  return `${manYen}万`;
}

/**
 * 現在のゲーム状態を localStorage に自動保存する。
 * @param {string} [phaseOverride] 保存フェーズ（"amateur" | "pro" | "retired"）
 */
function saveGameState(phaseOverride) {
  if (phaseOverride) {
    currentPhase = phaseOverride;
  }
  if (currentPhase === "create") return;

  const amatLogEl = document.getElementById("amatLogBox");
  const gameLogEl = document.getElementById("gameLog");

  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    phase: currentPhase,
    player,
    amateur,
    amatLogHtml: amatLogEl ? amatLogEl.innerHTML : "",
    gameLogHtml: gameLogEl ? gameLogEl.innerHTML : ""
  };

  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    if (typeof updateSaveIndicator === "function") {
      updateSaveIndicator(payload.savedAt);
    }
  } catch (err) {
    console.warn("オートセーブに失敗しました:", err);
  }
}

/**
 * localStorage からセーブデータを読み込む。
 * @returns {object|null}
 */
function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !data.player || !data.amateur || !data.phase) {
      return null;
    }
    const p = data.player;
    if (!p.homeCountry) {
      p.homeCountry = normalizeHomeCountry(p);
    }
    if (data.amateur) {
      const a = data.amateur;
      if (typeof a.trainingPolicy !== "string") a.trainingPolicy = "BASE";
      if (typeof a.npbFarmProven !== "boolean") a.npbFarmProven = false;
      if (typeof a.phoenixProven !== "boolean") a.phoenixProven = false;
      if (typeof a.hsTier !== "string") a.hsTier = "MEIMON";
      if (typeof a.hsTeamLabel !== "string") a.hsTeamLabel = "超名門私学";
      if (typeof a.hsMult !== "number") a.hsMult = 1.15;
      if (typeof a.declinedIkuseiPenalty !== "number") a.declinedIkuseiPenalty = 0;
      if (typeof a.isFourYearCollegeGrad !== "boolean") {
        a.isFourYearCollegeGrad = isFourYearCollegeGradPlayer(p, a);
      }
    }
    if (p) {
      if (typeof p.isFourYearCollegeGrad !== "boolean") {
        p.isFourYearCollegeGrad = isFourYearCollegeGradPlayer(p, data.amateur);
      }
      if (!p.careerPS) p.careerPS = typeof createStatObject === "function" ? createStatObject(Boolean(p.isPitcher)) : {};
      if (!Array.isArray(p.psHistory)) p.psHistory = [];
      if (!p.careerWBC) p.careerWBC = typeof createStatObject === "function" ? createStatObject(Boolean(p.isPitcher)) : {};
      if (!Array.isArray(p.wbcHistory)) p.wbcHistory = [];
      if (typeof p.wbcProven !== "boolean") p.wbcProven = false;
      if (typeof p.wbcCheckedYear !== "number") p.wbcCheckedYear = 0;
      if (typeof p.seriesMvpCount !== "number") p.seriesMvpCount = 0;
      if (typeof p.csMvpCount !== "number") p.csMvpCount = 0;
      if (typeof p.wbcChampions !== "number") p.wbcChampions = 0;
      if (typeof p.wbcMvpCount !== "number") p.wbcMvpCount = 0;
      if (typeof p.samuraiRegularBonus !== "boolean") p.samuraiRegularBonus = false;
      if (typeof p.premier12Champions !== "number") p.premier12Champions = 0;
      if (typeof p.premier12MvpCount !== "number") p.premier12MvpCount = 0;
      if (!Array.isArray(p.subPositions)) p.subPositions = [];
      if (typeof p.managerStyle !== "string" || !["BALANCED", "OFFENSE", "DEFENSE", "YOUTH", "VETERAN"].includes(p.managerStyle)) {
        p.managerStyle = "BALANCED";
      }
      if (typeof p.managerTenure !== "number" || p.managerTenure < 1) {
        p.managerTenure = 1;
      }
      if (typeof p.hadMajorInjuryForComeback !== "boolean") p.hadMajorInjuryForComeback = false;
      if (typeof p.pendingTJRehabBonus !== "boolean") p.pendingTJRehabBonus = false;
      if (typeof p.rehabGamesLeft !== "number") p.rehabGamesLeft = 0;
      if (typeof p.pendingRehabGames !== "number") p.pendingRehabGames = 0;
      if (typeof p.benchStreakYears !== "number") p.benchStreakYears = 0;
      if (!Array.isArray(p.currentSeasonStints)) p.currentSeasonStints = [];
      if (typeof p.stintBase1 === "undefined") p.stintBase1 = null;
      if (typeof p.stintBase2 === "undefined") p.stintBase2 = null;
      if (typeof p.stintBase2ByLevel === "undefined") p.stintBase2ByLevel = null;
      if (typeof p.hasPlayedNPB !== "boolean") p.hasPlayedNPB = hasPlayedHomeLeague(p, "NPB");
      if (typeof p.hasPlayedKBO !== "boolean") p.hasPlayedKBO = hasPlayedHomeLeague(p, "KBO");
      if (typeof p.hasPlayedCPBL !== "boolean") p.hasPlayedCPBL = hasPlayedHomeLeague(p, "CPBL");
      if (!Array.isArray(p.recentReleaseYears)) p.recentReleaseYears = [];
      if (typeof p.indieYearsInRow !== "number") p.indieYearsInRow = 0;
      if (typeof p.lmbYearsInRow !== "number") p.lmbYearsInRow = 0;
      if (typeof p.wlFatigueNextSeason !== "boolean") p.wlFatigueNextSeason = false;
      if (typeof p.activeDraftBoost !== "boolean") p.activeDraftBoost = Boolean((p.activeDraftBoostYears || 0) > 0);
      if (typeof p.joinedViaActiveDraftYear !== "number") p.joinedViaActiveDraftYear = 0;
      if (typeof p.isRule5Pick !== "boolean") p.isRule5Pick = Boolean(p.isRule5PickThisYear);
      if (!p.rule5OriginalTeamKey) p.rule5OriginalTeamKey = null;
      if (typeof p.hasNoTradeClause !== "boolean") p.hasNoTradeClause = Boolean(p.hasMlbNoTradeClause);
      if (typeof p.kboPostingCooldownYear !== "number") p.kboPostingCooldownYear = 0;
      if (!p.kboPostedFromTeamKey) p.kboPostedFromTeamKey = p.kboPostingOriginTeam || null;
      delete p.kboPostingOriginTeam;
      if (!p.cpblOriginTeam) p.cpblOriginTeam = null;
      if (typeof p.hasWonKboRookie !== "boolean") p.hasWonKboRookie = false;
      if (typeof p.hasWonCpblRookie !== "boolean") p.hasWonCpblRookie = false;
      if (!p.careerLegacy || typeof p.careerLegacy !== "object") p.careerLegacy = null;
      if (!p.indieOriginType) p.indieOriginType = null;
      if (typeof p.isIndieTrainee !== "boolean") p.isIndieTrainee = false;
      if (p.throws !== "R" && p.throws !== "L") p.throws = "R";
      if (p.bats !== "R" && p.bats !== "L" && p.bats !== "S") p.bats = "R";
      if (!["OVER", "THREE_QUARTER", "SIDE", "UNDER"].includes(p.pitchForm)) p.pitchForm = "THREE_QUARTER";
      if (typeof p.formSwitchAdaptYears !== "number") p.formSwitchAdaptYears = 0;
      if (Array.isArray(p.history) && typeof calculateHistoryRecordWAR === "function") {
        p.history.forEach(h => {
          if (h && typeof h.war !== "number") {
            const wInfo = calculateHistoryRecordWAR(h, p);
            if (wInfo && typeof wInfo.war === "number") {
              h.war = wInfo.war;
              if (wInfo.batWar !== null) h.batWar = wInfo.batWar;
              if (wInfo.pitWar !== null) h.pitWar = wInfo.pitWar;
            }
          }
        });
      }
      if (p.krMilitaryStatus && !p.militaryStatus) p.militaryStatus = p.krMilitaryStatus;
      if (p.militaryStatus === "SERVED") p.militaryStatus = "COMPLETED";
      if (normalizeHomeCountry(p) === "KR" && !p.militaryStatus) p.militaryStatus = "PENDING";
      delete p.krMilitaryStatus;
      if (typeof p.tradedMidSeasonThisYear !== "boolean") {
        p.tradedMidSeasonThisYear = Boolean(p.mlbTradedMidSeasonThisYear);
      } else if (p.mlbTradedMidSeasonThisYear === true) {
        p.tradedMidSeasonThisYear = true;
      }
      delete p.mlbTradedMidSeasonThisYear;
      if (typeof p.hasReceivedMlbQO !== "boolean") {
        p.hasReceivedMlbQO = Boolean(p.mlbReceivedQO);
      } else if (p.mlbReceivedQO === true) {
        p.hasReceivedMlbQO = true;
      }
      delete p.mlbReceivedQO;
      if (typeof p.isMlbSuperTwo !== "boolean") {
        p.isMlbSuperTwo = Boolean(p.mlbIsSuper2);
      } else if (p.mlbIsSuper2 === true) {
        p.isMlbSuperTwo = true;
      }
      delete p.mlbIsSuper2;
      if (typeof p.mlbYearsCount !== "number") {
        p.mlbYearsCount = typeof p.mlbYearCount === "number" ? p.mlbYearCount : (p.leagueMode === "MLB" ? 1 : 0);
      } else if (typeof p.mlbYearCount === "number" && p.mlbYearCount > p.mlbYearsCount) {
        p.mlbYearsCount = p.mlbYearCount;
      }
      delete p.mlbYearCount;
    }
    if (p && p.leagueMode === "MLB") {
      if (p.mlbRosterStatus === "MAJORS") p.mlbRosterStatus = "MAJOR";
      if (typeof p.mlbMajorSalary !== "number") p.mlbMajorSalary = p.contractAnnualSalary || p.salary || 12000;
      if (typeof p.mlbMinorSalary !== "number") p.mlbMinorSalary = p.mlbContractType === "MAJOR_GUARANTEED" ? p.mlbMajorSalary : 3500;
      if (typeof p.mlbMajorGamesThisYear !== "number") p.mlbMajorGamesThisYear = 0;
      if (typeof p.mlbServiceDays !== "number") p.mlbServiceDays = Math.max(0, ((p.mlbYearsCount || 1) - 1) * 172);
      if (typeof p.mlbSeasonServiceDays !== "number") p.mlbSeasonServiceDays = 0;
      if (typeof p.hasMlbOptOut !== "boolean") p.hasMlbOptOut = false;
      if (typeof p.mlbOptOutYear !== "number") p.mlbOptOutYear = 0;
      if (typeof p.hasMlbNoTradeClause !== "boolean") p.hasMlbNoTradeClause = false;
      if (typeof p.hasWonMlbRookie !== "boolean") p.hasWonMlbRookie = false;
      if (typeof p.nriOptOutCheckedThisYear !== "boolean") p.nriOptOutCheckedThisYear = false;
      if (typeof p.mlbIsVeteranFA !== "boolean") {
        p.mlbIsVeteranFA = resolveMlbVeteranFaStatus(p, { fromLeague: null });
      }
      if (typeof p.mlbOptOutAfterYear1 !== "boolean") p.mlbOptOutAfterYear1 = false;
      if (typeof p.mlbHasMinorOptOut !== "boolean") p.mlbHasMinorOptOut = (p.mlbContractType === "MINOR_INVITE");
      if (typeof p.mlbLastSeasonServiceDays !== "number") p.mlbLastSeasonServiceDays = 0;
      if (typeof p.mlbArbCount !== "number") p.mlbArbCount = 0;
      if (typeof p.mlbSameTeamYears !== "number") p.mlbSameTeamYears = 0;
      if (typeof p.mlbHasReached40Man !== "boolean") {
        p.mlbHasReached40Man = (p.mlbRosterStatus === "MAJOR" || p.mlbContractType === "MAJOR_GUARANTEED");
      }
    }
    if (p) {
      if (typeof p.mlbHasReached40Man !== "boolean") {
        p.mlbHasReached40Man = (p.leagueMode === "MLB" && (p.mlbRosterStatus === "MAJOR" || p.mlbContractType === "MAJOR_GUARANTEED"));
      }
      let normOpts = 3;
      if (typeof p.mlbOptionsRemaining === "number") {
        normOpts = Math.max(0, Math.min(3, Math.floor(p.mlbOptionsRemaining)));
      } else if (typeof p.mlbOptionsLeft === "number") {
        normOpts = Math.max(0, Math.min(3, Math.floor(p.mlbOptionsLeft)));
      } else if (typeof p._savedMlbOptionsRemaining === "number") {
        normOpts = Math.max(0, Math.min(3, Math.floor(p._savedMlbOptionsRemaining)));
      }
      p.mlbOptionsRemaining = normOpts;
      p.mlbOptionsLeft = normOpts;
      const optUsed = Boolean(p._mlbOptionUsedThisSeason || p.mlbOptionUsedThisYear);
      p._mlbOptionUsedThisSeason = optUsed;
      p.mlbOptionUsedThisYear = optUsed;
      p._mlbOptionDemotionsThisSeason = typeof p._mlbOptionDemotionsThisSeason === "number"
        ? Math.max(0, Math.floor(p._mlbOptionDemotionsThisSeason))
        : 0;
      p._mlbMinorMonthsThisSeason = typeof p._mlbMinorMonthsThisSeason === "number"
        ? Math.max(0, Math.floor(p._mlbMinorMonthsThisSeason))
        : 0;
      if (typeof p.challengeMode !== "boolean") p.challengeMode = false;
      if (!p.challengeTargetId) p.challengeTargetId = null;
      if (!Array.isArray(p.challengesUnlocked)) p.challengesUnlocked = [];
      if (typeof p.agentPolicy !== "string") p.agentPolicy = "BALANCED";
      if (typeof p.hadNonMoneyAgent !== "boolean") p.hadNonMoneyAgent = false;
      if (typeof p.cuGovDispatch !== "boolean") p.cuGovDispatch = false;
      if (typeof p.cuDefected !== "boolean") p.cuDefected = false;
      if (typeof p.hasPlayedNpbFarmExp !== "boolean") p.hasPlayedNpbFarmExp = (p.leagueMode === "NPB_FARM_EXP");
      if (typeof p.wasDraftedViaFarmExp !== "boolean") p.wasDraftedViaFarmExp = false;
      if (typeof p.senryokugaiAge !== "number") p.senryokugaiAge = null;
      if (typeof p.startAge16Latam !== "boolean") p.startAge16Latam = false;
      if (typeof p.mlbRule5ProtectYears !== "number") p.mlbRule5ProtectYears = null;
      if (typeof p.cuOfficialIkuseiStart !== "boolean") p.cuOfficialIkuseiStart = false;
      if (typeof p.wasKboSangmu !== "boolean") p.wasKboSangmu = false;
      if (typeof p.wasKboPostedToMlb !== "boolean") p.wasKboPostedToMlb = false;
      if (typeof p.hasNagataRuleOrigin !== "boolean") p.hasNagataRuleOrigin = false;
      if (!p.declineProfile && typeof generateDeclineProfile === "function") {
        p.declineProfile = generateDeclineProfile(Boolean(p.isPitcher));
      }
    }
    if (data.phase === "pro" && p) {
      delete p._inOffseasonWrap;
    }
    return data;
  } catch (err) {
    console.warn("セーブデータの読み込みに失敗しました:", err);
    return null;
  }
}

/**
 * localStorage のセーブデータを削除する。
 */
function clearSaveData() {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    if (typeof updateSaveIndicator === "function") {
      updateSaveIndicator(null);
    }
  } catch (err) {
    console.warn("セーブデータの削除に失敗しました:", err);
  }
}

/**
 * 歴代選手アーカイブを読み込む（スコア降順）。
 * @returns {Array<object>}
 */
function loadArchive() {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn("アーカイブ読み込みに失敗しました:", err);
    return [];
  }
}

/**
 * 引退した選手を歴代アーカイブへ保存する（重複保存防止あり）。
 * @param {object} entry
 * @returns {number} ランクイン順位（1始まり、保存失敗時は0）
 */
function savePlayerToArchive(entry) {
  try {
    const list = loadArchive();
    list.push(entry);
    list.sort((a, b) => (b.careerScore || 0) - (a.careerScore || 0));
    const trimmed = list.slice(0, 20);
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(trimmed));
    const idx = trimmed.findIndex(item => item.id === entry.id);
    return idx >= 0 ? idx + 1 : 0;
  } catch (err) {
    console.warn("アーカイブ保存に失敗しました:", err);
    return 0;
  }
}

/**
 * 歴代選手アーカイブを全削除する。
 */
function clearArchive() {
  try {
    localStorage.removeItem(ARCHIVE_STORAGE_KEY);
  } catch (err) {
    console.warn("アーカイブ削除に失敗しました:", err);
  }
}

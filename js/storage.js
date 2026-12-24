const SAVE_STORAGE_KEY = "baseball_career_sim_save_v1";
const ARCHIVE_STORAGE_KEY = "baseball_career_sim_archive_v1";

let player = {};
let amateur = {};
let currentPhase = "create";
let isProcessing = false;

const NPB_FARM_EXP_TEAMS = {
  OISIX: { name: "オイシックス新潟", fullName: "オイシックス新潟アルビレックスBC", short: "オイシックス", bg: "#ea580c", pfHR: 1.0, league: "E" },
  HAYATE: { name: "ハヤテベンチャーズ静岡", fullName: "ハヤテベンチャーズ静岡", short: "ハヤテ", legacyNames: ["くふうハヤテ静岡"], bg: "#0284c7", pfHR: 1.0, league: "W" }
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
  { id: "CH08_FARM_EXP_STAR", title: "2軍参入球団の星", desc: "オイシックス/ハヤテベンチャーズ静岡経由でNPBドラフト指名され、1軍オールスター出場", badge: "🌟" },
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
  if (teamsData[teamKey]) {
    const baseT = teamsData[teamKey];
    const eraName = typeof getEraTeamName === "function" ? getEraTeamName(teamKey) : baseT.name;
    const eraPark = typeof getEraBallparkInfo === "function" ? getEraBallparkInfo(teamKey) : null;
    const nameChanged = Boolean(eraName && eraName !== baseT.name);
    const parkChanged = Boolean(eraPark && eraPark.name && eraPark.pfHR !== baseT.pfHR);
    if (nameChanged || parkChanged) {
      return {
        ...baseT,
        name: eraName || baseT.name,
        pfHR: (eraPark && eraPark.pfHR) ? eraPark.pfHR : baseT.pfHR,
        eraParkName: (eraPark && eraPark.name) ? eraPark.name : ""
      };
    }
    return baseT;
  }
  return mlbTeamsData[teamKey]
    || (typeof kboTeamsData !== "undefined" && kboTeamsData[teamKey])
    || (typeof cpblTeamsData !== "undefined" && cpblTeamsData[teamKey])
    || (typeof indieTeamsData !== "undefined" && indieTeamsData[teamKey])
    || NPB_FARM_EXP_TEAMS[teamKey]
    || { name: "不明", bg: "#4a5568", pfHR: 1.0, league: "C" };
}

const DISTINGUISHED_TEAM_DISPLAY_MAP = {
  "NPB:YG": "【NPB】巨人",
  "NPB:T": "【NPB】阪神",
  "NPB:M": "【NPB】ロッテ",
  "NPB:H": "【NPB】ソフトバンク",
  "NPB:E": "【NPB】楽天",
  "NPB:L": "【NPB】西武",
  "MLB:SF": "【MLB】SFジャイアンツ",
  "MLB:ATL": "【MLB】ATLブレーブス",
  "MLB:DET": "【MLB】DETタイガース",
  "MLB:CLE": "【MLB】CLEガーディアンズ",
  "KBO:LT": "【KBO】ロッテ・ジャイアンツ",
  "KBO:KIA": "【KBO】起亜タイガース",
  "KBO:HH": "【KBO】ハンファ・イーグルス",
  "KBO:SS": "【KBO】サムスン・ライオンズ",
  "CPBL:RM": "【CPBL】楽天モンキーズ",
  "CPBL:UL": "【CPBL】統一ライオンズ",
  "CPBL:FG": "【CPBL】富邦ガーディアンズ",
  "CPBL:TSG": "【CPBL】台鋼ホークス",
  "独立L:TOCHIGI": "【独立L】栃木GB"
};

function normalizeStrictLeagueCode(rawLeague) {
  const s = String(rawLeague || "").trim();
  if (!s) return "";
  if (s === "NPB" || s === "C" || s === "P" || s === "セ" || s === "パ" || /NPB|セ・リーグ|パ・リーグ/i.test(s)) {
    if (/2軍|NPB_FARM_EXP|オイシックス|ハヤテ/i.test(s)) return "NPB2軍";
    return "NPB";
  }
  if (s === "MLB" || s === "AL" || s === "NL" || /MLB|メジャー|マイナー|3A|2A|1A/i.test(s)) return "MLB";
  if (s === "KBO" || /KBO/i.test(s)) return "KBO";
  if (s === "CPBL" || /CPBL/i.test(s)) return "CPBL";
  if (s === "JP_INDIE" || s === "独立L" || /独立|BCリーグ|四国IL|日本海L|九州アジアL|関西独立L|北海道FL/i.test(s)) return "独立L";
  if (s === "NPB_FARM_EXP" || s === "NPB2軍") return "NPB2軍";
  return "";
}

/**
 * オファー・移籍選択肢表示向けに、他リーグと同名衝突しうる球団名を明確な識別名へ整形する。
 * @param {string} teamKey
 * @param {string} [leagueMode]
 * @param {string} [fallbackName]
 * @returns {string}
 */
function formatOfferTeamName(teamKey, leagueMode = "", fallbackName = "") {
  const normLg = normalizeStrictLeagueCode(leagueMode);
  if (normLg && teamKey) {
    const key = `${normLg}:${teamKey}`;
    if (DISTINGUISHED_TEAM_DISPLAY_MAP[key]) return DISTINGUISHED_TEAM_DISPLAY_MAP[key];
  }
  if (fallbackName) return fallbackName;
  if (teamKey) {
    const info = getTeamInfo(teamKey);
    if (info && info.name && info.name !== "不明") return info.name;
  }
  return "";
}

/**
 * リーグ識別子 + 球団キーを最優先とし、名前フォールバック時も最長一致で同名球団の混同を防ぐ。
 * @param {string} [teamKey]
 * @param {string} [teamName]
 * @param {string} [leagueHint]
 * @param {string} [rawLabel]
 * @returns {{teamKey: string, name: string, bg: string, league: string}|null}
 */
function resolveTeamMetaStrict(teamKey = "", teamName = "", leagueHint = "", rawLabel = "") {
  const dicts = [
    { league: "NPB", map: typeof teamsData !== "undefined" ? teamsData : null },
    { league: "MLB", map: typeof mlbTeamsData !== "undefined" ? mlbTeamsData : null },
    { league: "KBO", map: typeof kboTeamsData !== "undefined" ? kboTeamsData : null },
    { league: "CPBL", map: typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null },
    { league: "独立L", map: typeof indieTeamsData !== "undefined" ? indieTeamsData : null },
    { league: "NPB2軍", map: typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : null }
  ];
  const normHint = normalizeStrictLeagueCode(leagueHint);
  const orderedDicts = normHint
    ? [...dicts.filter(d => d.league === normHint), ...dicts.filter(d => d.league !== normHint)]
    : dicts;

  // 1. leagueHint + teamKey 最優先一致
  if (teamKey) {
    if (normHint) {
      const hinted = dicts.find(d => d.league === normHint);
      if (hinted && hinted.map && hinted.map[teamKey]) {
        const info = hinted.map[teamKey];
        return { teamKey, name: info.name, bg: info.bg || "", league: hinted.league };
      }
    }
    for (let i = 0; i < orderedDicts.length; i++) {
      const d = orderedDicts[i];
      if (d.map && d.map[teamKey]) {
        const info = d.map[teamKey];
        return { teamKey, name: info.name, bg: info.bg || "", league: d.league };
      }
    }
  }

  // 2. 名称マッチング（完全一致 → 識別名一致 → 長い名称優先の部分一致）
  const cleanTargetName = String(teamName || "").replace(/^【[^】]+】/, "").split("(")[0].trim();
  const cleanLabel = String(rawLabel || "");
  const searchPool = normHint ? dicts.filter(d => d.league === normHint) : dicts;
  const searchList = searchPool.length > 0 ? searchPool : dicts;

  const candidates = [];
  searchList.forEach(d => {
    if (!d.map) return;
    Object.entries(d.map).forEach(([k, info]) => {
      if (!info || !info.name) return;
      const distName = DISTINGUISHED_TEAM_DISPLAY_MAP[`${d.league}:${k}`] || "";
      const distCore = distName.replace(/^【[^】]+】/, "").trim();
      const legacyList = Array.isArray(info.legacyNames) ? info.legacyNames : [];
      const tokens = [info.name, info.shortName, info.short, info.fullName, ...legacyList, distName, distCore].filter(Boolean);
      candidates.push({ league: d.league, teamKey: k, info, tokens });
    });
  });

  if (cleanTargetName) {
    for (const c of candidates) {
      if (c.tokens.some(tk => tk === cleanTargetName || tk === teamName)) {
        return { teamKey: c.teamKey, name: c.info.name, bg: c.info.bg || "", league: c.league };
      }
    }
  }

  // 識別名（【MLB】SFジャイアンツ 等）や長い名前を先に当てるためトークン長降順
  const tokenMatches = [];
  candidates.forEach(c => {
    c.tokens.forEach(tk => {
      if (!tk || tk.length < 2) return;
      if ((cleanTargetName && cleanTargetName.includes(tk)) || (cleanLabel && cleanLabel.includes(tk))) {
        tokenMatches.push({ c, len: tk.length });
      }
    });
  });
  if (tokenMatches.length > 0) {
    tokenMatches.sort((a, b) => b.len - a.len);
    const best = tokenMatches[0].c;
    return { teamKey: best.teamKey, name: best.info.name, bg: best.info.bg || "", league: best.league };
  }

  // normHint を外した全リーグフォールバック（同じく長い名前優先）
  if (normHint) {
    return resolveTeamMetaStrict("", teamName, "", rawLabel);
  }
  return null;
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
      if (p.history.some(h => h && (!h.leagueMode || h.leagueMode === "NPB") && (h.leagueMode === "NPB" || npbNames.has(h.teamName)) && !p.npbJoinedAsForeign)) {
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
      if (p.history.some(h => h && (!h.leagueMode || h.leagueMode === "KBO") && (h.leagueMode === "KBO" || kboNames.has(h.teamName)) && !isForeignPlayerInLeague(p, "KBO"))) {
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
      if (p.history.some(h => h && (!h.leagueMode || h.leagueMode === "CPBL") && (h.leagueMode === "CPBL" || cpblNames.has(h.teamName)) && !isForeignPlayerInLeague(p, "CPBL"))) {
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
 * KBO / CPBL ローカル選手の国内FA取得・行使後4年再取得ステータスを一元算出する。
 * @param {object} [p]
 * @param {object} [a]
 * @param {string} [leagueOverride]
 * @returns {{isReacquireMode: boolean, curYears: number, reqYears: number, remainYears: number, isEligible: boolean, pct: number}}
 */
function getAsianFaStatus(p = player, a = (typeof amateur !== "undefined" ? amateur : null), leagueOverride = null) {
  const safeP = p || {};
  const lg = leagueOverride || safeP.leagueMode;
  const is4YrCol = isFourYearCollegeGradPlayer(safeP, a);
  const curYr = safeP.calendarYear || 2026;

  if (lg === "KBO") {
    const hasCounter = typeof safeP.kboFaReacquireYears === "number";
    const hasNextYear = (safeP.kboFaNextEligibleYear || 0) > 0;
    const isReacquireMode = hasCounter || hasNextYear;
    if (isReacquireMode) {
      let curYears = hasCounter
        ? Math.max(0, safeP.kboFaReacquireYears)
        : Math.max(0, 4 - Math.max(0, safeP.kboFaNextEligibleYear - curYr));
      const isEligible = Boolean(safeP.hasDomesticFA) || (curYears >= 4 && (!hasNextYear || safeP.kboFaNextEligibleYear <= curYr));
      if (isEligible) curYears = Math.max(4, curYears);
      const remainYears = isEligible ? 0 : Math.max(1, 4 - curYears);
      return {
        isReacquireMode: true,
        curYears: Math.min(4, curYears),
        reqYears: 4,
        remainYears,
        isEligible,
        pct: Math.min(100, Math.round((Math.min(4, curYears) / 4) * 100))
      };
    }
    const reqYears = is4YrCol ? 7 : 8;
    const curYears = safeP.kboYearsCount || 1;
    const isEligible = Boolean(safeP.hasDomesticFA) || curYears >= reqYears;
    const remainYears = isEligible ? 0 : Math.max(1, reqYears - curYears);
    return {
      isReacquireMode: false,
      curYears,
      reqYears,
      remainYears,
      isEligible,
      pct: Math.min(100, Math.round((curYears / reqYears) * 100))
    };
  }

  const hasCounterC = typeof safeP.cpblFaReacquireYears === "number";
  const hasNextYearC = (safeP.cpblFaNextEligibleYear || 0) > 0;
  const isReacquireModeC = hasCounterC || hasNextYearC;
  if (isReacquireModeC) {
    let curYears = hasCounterC
      ? Math.max(0, safeP.cpblFaReacquireYears)
      : Math.max(0, 4 - Math.max(0, safeP.cpblFaNextEligibleYear - curYr));
    const isEligible = Boolean(safeP.hasDomesticFA) || (curYears >= 4 && (!hasNextYearC || safeP.cpblFaNextEligibleYear <= curYr));
    if (isEligible) curYears = Math.max(4, curYears);
    const remainYears = isEligible ? 0 : Math.max(1, 4 - curYears);
    return {
      isReacquireMode: true,
      curYears: Math.min(4, curYears),
      reqYears: 4,
      remainYears,
      isEligible,
      pct: Math.min(100, Math.round((Math.min(4, curYears) / 4) * 100))
    };
  }
  const reqYearsC = is4YrCol ? 8 : 9;
  const curYearsC = safeP.cpblServiceYears || 0;
  const isEligibleC = Boolean(safeP.hasDomesticFA) || curYearsC >= reqYearsC;
  const remainYearsC = isEligibleC ? 0 : Math.max(1, reqYearsC - curYearsC);
  return {
    isReacquireMode: false,
    curYears: curYearsC,
    reqYears: reqYearsC,
    remainYears: remainYearsC,
    isEligible: isEligibleC,
    pct: Math.min(100, Math.round((curYearsC / reqYearsC) * 100))
  };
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
      const isKboMilPending = safeP.militaryStatus === "PENDING";
      const kboYrs = safeP.kboYearsCount || 1;
      const kboFaSt = getAsianFaStatus(safeP, safeA, "KBO");
      if (kboYrs >= 7 && !isKboMilPending) availableTransfers.push("POSTING");
      if (kboFaSt.isEligible) availableTransfers.push("DOMESTIC_FA");
    }
  } else if (currentLeague === "CPBL") {
    if (isForeign) {
      availableTransfers.push("FREE_AGENT_IMPORT");
    } else {
      const cpblYrs = safeP.cpblServiceYears || 0;
      const cpblFaSt = getAsianFaStatus(safeP, safeA, "CPBL");
      if (cpblYrs >= 3) availableTransfers.push("CPBL_OVERSEAS");
      if (cpblFaSt.isEligible) availableTransfers.push("DOMESTIC_FA");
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
  return typeof getEraNpbSeasonGames === "function" ? getEraNpbSeasonGames(player) : 143;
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
 * 野手の左右相性（プラトーン適性）プロフィールを生成する。
 * @param {string} batsHand
 * @returns {{type: string, label: string, vsLMod: number, vsRMod: number}}
 */
function generateBatterPlatoonProfile(batsHand = "R") {
  if (batsHand === "S") {
    return { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 };
  }
  const r = Math.random();
  if (r < 0.18) {
    return { type: "VS_L_GOOD", label: "対左◎", vsLMod: 0.045, vsRMod: -0.010 };
  }
  if (r < 0.36) {
    return { type: "VS_L_WEAK", label: "対左△", vsLMod: -0.050, vsRMod: 0.015 };
  }
  if (r < 0.50) {
    return { type: "VS_R_GOOD", label: "対右◎", vsLMod: -0.025, vsRMod: 0.025 };
  }
  return { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 };
}

/**
 * 既存セーブデータ含む野手の platoonProfile を安全に補完する。
 * @param {object} p
 */
function ensureBatterPlatoonProfile(p) {
  if (!p) return null;
  if (p.isPitcher) {
    if (p.platoonProfile !== null && p.platoonProfile !== undefined) p.platoonProfile = null;
    return null;
  }
  const batsHand = p.bats || p.batHand || "R";
  if (batsHand === "S") {
    p.platoonProfile = { type: "BALANCED", label: "標準", vsLMod: 0, vsRMod: 0 };
    return p.platoonProfile;
  }
  const validTypes = ["VS_L_GOOD", "VS_L_WEAK", "VS_R_GOOD", "BALANCED"];
  if (!p.platoonProfile || typeof p.platoonProfile !== "object" || !validTypes.includes(p.platoonProfile.type)) {
    p.platoonProfile = generateBatterPlatoonProfile(batsHand);
  }
  return p.platoonProfile;
}

const SEASON_SLUMP_KINDS = ["BAT_CONTACT", "BAT_POWER", "PIT_COMMAND", "PIT_STUFF", "INJURY_AFTEREFFECT", "MLB_ADAPTATION_MILD", "MLB_ADAPTATION_SEVERE"];

/**
 * player.seasonSlump の互換補完・正規化を行う。
 * @param {*} raw
 * @returns {{ kind: string, streak: number, stickiness: number }|null}
 */
function normalizeSeasonSlump(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (!SEASON_SLUMP_KINDS.includes(raw.kind)) return null;
  const streak = Math.max(1, Math.round(Number(raw.streak) || 1));
  const rawStick = Number(raw.stickiness);
  const stickiness = Number.isFinite(rawStick) ? Math.max(0.05, Math.min(0.95, rawStick)) : 0.45;
  return { kind: raw.kind, streak, stickiness };
}

const SEASON_SCOUTING_KINDS = ["MARK_FA", "MARK_BREAKOUT", "REBOUND"];

function normalizeSeasonVariance(raw, fallbackYear = 2026) {
  if (!raw || typeof raw !== "object") return null;
  const clamp = (v, min, max, def) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
  };
  return {
    year: Number.isFinite(Number(raw.year)) ? Math.round(Number(raw.year)) : fallbackYear,
    babipDelta: clamp(raw.babipDelta, -0.04, 0.04, 0),
    hrMult: clamp(raw.hrMult, 0.70, 1.35, 1),
    xbhMult: clamp(raw.xbhMult, 0.70, 1.35, 1),
    bipHitMult: clamp(raw.bipHitMult, 0.80, 1.20, 1),
    pitHrMult: clamp(raw.pitHrMult, 0.70, 1.35, 1),
    clutchMult: clamp(raw.clutchMult, 0.75, 1.25, 1)
  };
}

function normalizeSeasonScouting(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (!SEASON_SCOUTING_KINDS.includes(raw.kind)) return null;
  const yr = Number(raw.year);
  if (!Number.isFinite(yr)) return null;
  return { year: Math.round(yr), kind: raw.kind };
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
    if (!p.eraId || (typeof ERA_PRESETS !== "undefined" && !ERA_PRESETS[p.eraId])) {
      p.eraId = "MODERN_2026";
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
      if (typeof p.rpHighWorkloadStreak !== "number") {
        p.rpHighWorkloadStreak = typeof p.reliefOveruseStreak === "number" ? p.reliefOveruseStreak : 0;
      }
      if (typeof p._rpConsecutiveGames !== "number") p._rpConsecutiveGames = 0;
      if (typeof p._rpLastPitchTeamG !== "number") p._rpLastPitchTeamG = -10;
      if (typeof p.pendingTJRehabBonus !== "boolean") p.pendingTJRehabBonus = false;
      if (typeof p.pendingRehabBoostType !== "string") p.pendingRehabBoostType = p.pendingTJRehabBonus ? "TJ" : "";
      if (typeof p.lastInjuryId !== "string") p.lastInjuryId = "";
      if (typeof p.lastInjuryName !== "string") p.lastInjuryName = "";
      if (!Array.isArray(p.seasonInjuryNames)) p.seasonInjuryNames = [];
      if (typeof p.postSevereProtectionUntilYear !== "number") p.postSevereProtectionUntilYear = 0;
      if (typeof normalizeTwoWayAndConvertFields === "function") {
        normalizeTwoWayAndConvertFields(p);
      }
      if (typeof p.rehabGamesLeft !== "number") p.rehabGamesLeft = 0;
      if (typeof p.pendingRehabGames !== "number") p.pendingRehabGames = 0;
      if (typeof p.benchStreakYears !== "number") p.benchStreakYears = 0;
      if (!Array.isArray(p.currentSeasonStints)) p.currentSeasonStints = [];
      if (!Array.isArray(p.seasonHighlights)) p.seasonHighlights = [];
      if (typeof p._first1stTeamHighlightRecorded !== "boolean") {
        p._first1stTeamHighlightRecorded = Boolean((p.career1?.g || 0) > 0 || (p.current1?.g || 0) > 0);
      }
      if (typeof p._firstMlbHighlightRecorded !== "boolean") {
        p._firstMlbHighlightRecorded = Boolean(p.leagueMode === "MLB" && (p.mlbRosterStatus === "MAJOR" || (p.career1?.g || 0) > 0));
      }
      if (typeof p.stintBase1 === "undefined") p.stintBase1 = null;
      if (typeof p.stintBase2 === "undefined") p.stintBase2 = null;
      if (typeof p.stintBase2ByLevel === "undefined") p.stintBase2ByLevel = null;
      if (typeof p.hasPlayedNPB !== "boolean") p.hasPlayedNPB = hasPlayedHomeLeague(p, "NPB");
      if (typeof p.hasPlayedKBO !== "boolean") p.hasPlayedKBO = hasPlayedHomeLeague(p, "KBO");
      if (typeof p.hasPlayedCPBL !== "boolean") p.hasPlayedCPBL = hasPlayedHomeLeague(p, "CPBL");
      if (!Array.isArray(p.recentReleaseYears)) p.recentReleaseYears = [];
      if (!Array.isArray(p.releasedByTeams)) {
        p.releasedByTeams = [];
      } else {
        p.releasedByTeams = Array.from(new Set(p.releasedByTeams.filter(Boolean)));
      }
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
      if (typeof p.kboPostseasonPlayed !== "boolean") p.kboPostseasonPlayed = false;
      if (typeof p.cpblPostseasonPlayed !== "boolean") p.cpblPostseasonPlayed = false;
      if (typeof p.kboSeriesPlayed !== "boolean") p.kboSeriesPlayed = false;
      if (typeof p.cpblSeriesPlayed !== "boolean") p.cpblSeriesPlayed = false;
      if (!p.careerLegacy || typeof p.careerLegacy !== "object") p.careerLegacy = null;
      if (!p.indieOriginType) p.indieOriginType = null;
      if (typeof p.isIndieTrainee !== "boolean") p.isIndieTrainee = false;
      if (p.throws !== "R" && p.throws !== "L") p.throws = "R";
      if (p.bats !== "R" && p.bats !== "L" && p.bats !== "S") p.bats = "R";
      ensureBatterPlatoonProfile(p);
      if (!["OVER", "THREE_QUARTER", "SIDE", "UNDER"].includes(p.pitchForm)) p.pitchForm = "THREE_QUARTER";
      if (typeof p.formSwitchAdaptYears !== "number") p.formSwitchAdaptYears = 0;
      p.seasonSlump = normalizeSeasonSlump(p.seasonSlump);
      p.seasonVariance = normalizeSeasonVariance(p.seasonVariance, typeof p.calendarYear === "number" ? p.calendarYear : 2026);
      p.seasonScouting = normalizeSeasonScouting(p.seasonScouting);
      if (typeof p._scoutingMarkCooldownUntilYear !== "number") p._scoutingMarkCooldownUntilYear = 0;
      if (!Array.isArray(p._preseasonReportQueue)) p._preseasonReportQueue = [];
      const targetWarVer = typeof WAR_FORMULA_VERSION === "number" ? WAR_FORMULA_VERSION : 2;
      if (Array.isArray(p.history) && typeof calculateHistoryRecordWAR === "function") {
        const needsWarRecalc = p.warFormulaVersion !== targetWarVer;
        p.history.forEach(h => {
          if (h && (needsWarRecalc || typeof h.war !== "number")) {
            const wInfo = calculateHistoryRecordWAR(h, p);
            if (wInfo && typeof wInfo.war === "number") {
              h.war = wInfo.war;
              if (wInfo.batWar !== null) h.batWar = wInfo.batWar;
              if (wInfo.pitWar !== null) h.pitWar = wInfo.pitWar;
            }
          }
        });
        p.warFormulaVersion = targetWarVer;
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
      if (typeof p.tradeRequested !== "boolean") p.tradeRequested = false;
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
      if (typeof p.hasDomesticFA !== "boolean") p.hasDomesticFA = false;
      if (typeof p.kboFaNextEligibleYear !== "number") p.kboFaNextEligibleYear = 0;
      if (typeof p.cpblFaNextEligibleYear !== "number") p.cpblFaNextEligibleYear = 0;
      const curLoadYr = p.calendarYear || 2026;
      if (p.kboFaNextEligibleYear > 0 && typeof p.kboFaReacquireYears !== "number") {
        p.kboFaReacquireYears = Math.max(0, Math.min(4, 4 - Math.max(0, p.kboFaNextEligibleYear - curLoadYr)));
      }
      if (p.cpblFaNextEligibleYear > 0 && typeof p.cpblFaReacquireYears !== "number") {
        p.cpblFaReacquireYears = Math.max(0, Math.min(4, 4 - Math.max(0, p.cpblFaNextEligibleYear - curLoadYr)));
      }
      if (p.leagueMode === "KBO" && typeof p.kboFaReacquireYears === "number" && p.kboFaReacquireYears < 4) {
        p.hasDomesticFA = false;
      }
      if (p.leagueMode === "CPBL" && typeof p.cpblFaReacquireYears === "number" && p.cpblFaReacquireYears < 4) {
        p.hasDomesticFA = false;
      }
    }
    if (p && p.leagueMode === "MLB") {
      if (p.mlbRosterStatus === "MAJORS") p.mlbRosterStatus = "MAJOR";
      if (typeof p.mlbMajorSalary !== "number") p.mlbMajorSalary = p.contractAnnualSalary || p.salary || 12000;
      if (typeof p.mlbMinorSalary !== "number") {
        if (p.mlbContractType === "MAJOR_GUARANTEED") {
          p.mlbMinorSalary = p.mlbMajorSalary;
        } else if (typeof getMlbMinorSalaryByLevel === "function" && typeof getMlbMinorLevel === "function") {
          p.mlbMinorSalary = getMlbMinorSalaryByLevel(getMlbMinorLevel(p), p.mlbContractType, p);
        } else {
          p.mlbMinorSalary = p.mlbMinorLevel === "DSL" ? 120 : (p.mlbMinorLevel === "R" ? 300 : (p.mlbMinorLevel === "1A" ? 400 : (p.mlbMinorLevel === "2A" ? 480 : 560)));
        }
      }
      if (typeof p.mlbMajorGamesThisYear !== "number") p.mlbMajorGamesThisYear = 0;
      if (typeof p.mlbServiceDays !== "number") p.mlbServiceDays = Math.max(0, ((p.mlbYearsCount || 1) - 1) * 172);
      if (typeof p.mlbSeasonServiceDays !== "number") p.mlbSeasonServiceDays = 0;
      if (typeof p.hasMlbOptOut !== "boolean") p.hasMlbOptOut = false;
      if (typeof p.mlbOptOutYear !== "number") p.mlbOptOutYear = 0;
      if (typeof p.hasMlbNoTradeClause !== "boolean") p.hasMlbNoTradeClause = false;
      if (typeof ensureMlbContractOptionAndDeferredFields === "function") {
        ensureMlbContractOptionAndDeferredFields(p);
      } else {
        if (typeof p.hasMlbClubOption !== "boolean") p.hasMlbClubOption = false;
        if (typeof p.mlbClubOptionSalary !== "number") p.mlbClubOptionSalary = 0;
        if (typeof p.mlbClubOptionBuyout !== "number") p.mlbClubOptionBuyout = 0;
        if (typeof p.mlbDeferredBalance !== "number") p.mlbDeferredBalance = 0;
        if (typeof p.mlbDeferredAnnualAmount !== "number") p.mlbDeferredAnnualAmount = 0;
        if (typeof p.mlbDeferredRatio !== "number") p.mlbDeferredRatio = 0;
        if (typeof p.mlbBuyoutGuaranteedYears !== "number") p.mlbBuyoutGuaranteedYears = 0;
        if (typeof p.mlbBuyoutGuaranteedAnnual !== "number") p.mlbBuyoutGuaranteedAnnual = 0;
        if (typeof p.mlbBuyoutRetiredSettlement !== "number") p.mlbBuyoutRetiredSettlement = 0;
      }
      if (typeof p.hasWonMlbRookie !== "boolean") p.hasWonMlbRookie = false;
      if (typeof p.nriOptOutCheckedThisYear !== "boolean") p.nriOptOutCheckedThisYear = false;
      if (typeof p.mlbIsVeteranFA !== "boolean") {
        p.mlbIsVeteranFA = resolveMlbVeteranFaStatus(p, { fromLeague: null });
      }
      if (typeof p.mlbOptOutAfterYear1 !== "boolean") p.mlbOptOutAfterYear1 = false;
      if (typeof p.mlbHasMinorOptOut !== "boolean") p.mlbHasMinorOptOut = (p.mlbContractType === "MINOR_INVITE");
      if (typeof p.mlbLastSeasonServiceDays !== "number") p.mlbLastSeasonServiceDays = 0;
      if (typeof p.mlbArbCount !== "number") p.mlbArbCount = 0;
      if (typeof p.mlbYearsAtCurrentLevel !== "number" || p.mlbYearsAtCurrentLevel < 1) {
        p.mlbYearsAtCurrentLevel = Math.max(1, Math.min(p.mlbYearsCount || 1, 2));
      }
      if (typeof p.mlbSignedAsMinorFAOrReleased !== "boolean") p.mlbSignedAsMinorFAOrReleased = false;
      if (typeof p.mlbSameTeamYears !== "number") p.mlbSameTeamYears = 0;
      if (typeof p.mlbHasReached40Man !== "boolean") {
        p.mlbHasReached40Man = (p.mlbRosterStatus === "MAJOR" || p.mlbContractType === "MAJOR_GUARANTEED");
      }
      if (typeof p.mlb40ManYearsCount !== "number") {
        p.mlb40ManYearsCount = p.mlbHasReached40Man
          ? (((p.mlbLastSeasonServiceDays || 0) > 0 || (p.career1?.g || 0) >= 1 || (p.mlbServiceDays || 0) >= 1 || (p.mlbConsecutiveMinorYears || 0) >= 2) ? 2 : 1)
          : 0;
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
      if (typeof p.freshAllStarCount !== "number" || !Number.isFinite(p.freshAllStarCount)) p.freshAllStarCount = 0;
      if (typeof p.farmStep !== "string" || !["SAN_GUN", "NI_GUN"].includes(p.farmStep)) p.farmStep = "NI_GUN";
      if (typeof p.sanGunYears !== "number" || !Number.isFinite(p.sanGunYears)) p.sanGunYears = 0;
      if (typeof p._prevSeasonFarmStruggle !== "boolean") p._prevSeasonFarmStruggle = false;
      if (typeof p._farmKingWallDone !== "boolean") p._farmKingWallDone = false;
      if (typeof p._nextSpringCampBoost !== "boolean") p._nextSpringCampBoost = false;
      if (p.initialDraftRank === undefined) {
        p.initialDraftRank = (p.draftRank !== undefined && p.draftRank !== null)
          ? p.draftRank
          : (p.wasDraftedIkusei ? "IKUSEI" : null);
      }
      if (!["NONE", "GEM", "SUPER_GEM", "PRO_WALL", "EARLY_CEILING"].includes(p.hiddenPotential)) {
        p.hiddenPotential = "NONE";
      }
      if (!["", "INJURY_DROP", "HIDDEN_SCHOOL", "LATE_BLOOM"].includes(p.stealReason)) {
        p.stealReason = "";
      }
      if (typeof p._underdogAwakeningDone !== "boolean") {
        p._underdogAwakeningDone = false;
      }
      if (typeof p._hiddenPotentialRevealed !== "boolean") {
        p._hiddenPotentialRevealed = false;
      }
      if (!p.declineProfile && typeof generateDeclineProfile === "function") {
        p.declineProfile = generateDeclineProfile(Boolean(p.isPitcher));
      }
      if (typeof ensureIkuseiState === "function") {
        ensureIkuseiState(p);
      } else {
        if (typeof p.isIkusei !== "boolean") p.isIkusei = false;
        if (typeof p.ikuseiYears !== "number") p.ikuseiYears = 0;
        if (!p.ikuseiType || (p.isIkusei && p.ikuseiType === "NONE")) {
          p.ikuseiType = p.isIkusei ? "DRAFT" : "NONE";
        }
        if (typeof p.ikuseiDemotionCount !== "number" || !Number.isFinite(p.ikuseiDemotionCount) || p.ikuseiDemotionCount < 0) {
          p.ikuseiDemotionCount = (p.isIkusei && ["REHAB", "DEMOTED", "DEMOTED_VETERAN", "LAST_CHANCE"].includes(p.ikuseiType)) ? 1 : 0;
        }
        if (typeof p.previousUniformNumber !== "number" || !Number.isFinite(p.previousUniformNumber) || p.previousUniformNumber < 0 || p.previousUniformNumber >= 100) {
          p.previousUniformNumber = null;
        }
        if (p.ikuseiType === "TRANSFER") p.previousUniformNumber = null;
      }
      if (typeof p.closerOfferCooldownYears !== "number" || !Number.isFinite(p.closerOfferCooldownYears) || p.closerOfferCooldownYears < 0) {
        p.closerOfferCooldownYears = 0;
      }
      if (Array.isArray(p.history)) {
        p.history.forEach(h => {
          if (h && typeof h === "object" && !h.contractStatus) {
            h.contractStatus = resolveHistoryContractStatus(h, p);
          }
        });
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

const LAST_START_SETTINGS_STORAGE_KEY = "baseballSim_lastStartSettings";

const DEFAULT_START_RANDOM_TARGETS = {
  nationality: true,
  name: true,
  throws: true,
  bats: true,
  position: true,
  pitchForm: true,
  type: true,
  weakness: true,
  agentPolicy: false,
  challenge: false
};

function getDefaultStartSettings() {
  return {
    version: 1,
    nationality: "JPN",
    name: "",
    throws: "R",
    bats: "R",
    position: "SS",
    pitchForm: "THREE_QUARTER",
    type: "slugger",
    weakness: "none",
    eraId: "MODERN_2026",
    agentPolicy: "BALANCED",
    challengeMode: false,
    challengeTargetId: "CH01_WORLD_TRAVELER",
    randomTargets: { ...DEFAULT_START_RANDOM_TARGETS },
    randomTargetsOpen: false
  };
}

function sanitizeStartSettings(raw) {
  const def = getDefaultStartSettings();
  if (!raw || typeof raw !== "object") return def;

  const allowLatam = typeof isLatamCareerRoutesEnabled === "function" && isLatamCareerRoutesEnabled();
  const natNormMap = { DO: "DOM", VE: "VEN", CU: "CUB" };
  const rawNat = natNormMap[raw.nationality] || raw.nationality;
  const allowedNats = allowLatam
    ? ["JPN", "KOR", "TWN", "USA", "DOM", "VEN", "CUB"]
    : ["JPN", "KOR", "TWN", "USA"];
  const nationality = allowedNats.includes(rawNat) ? rawNat : def.nationality;

  const name = typeof raw.name === "string" ? raw.name.slice(0, 40) : def.name;
  const throws = raw.throws === "L" ? "L" : "R";
  const bats = (raw.bats === "L" || raw.bats === "S" || raw.bats === "R") ? raw.bats : def.bats;

  const validPositions = (typeof posData !== "undefined" && posData && typeof posData === "object")
    ? Object.keys(posData)
    : ["C", "1B", "2B", "3B", "SS", "OF", "SP", "RP"];
  let position = validPositions.includes(raw.position) ? raw.position : def.position;
  if (throws === "L" && ["C", "2B", "3B", "SS"].includes(position)) {
    position = "1B";
  }

  const isPitcher = (typeof posData !== "undefined" && posData && posData[position])
    ? Boolean(posData[position].isPitcher)
    : (position === "SP" || position === "RP");

  const pitchForm = ["OVER", "THREE_QUARTER", "SIDE", "UNDER"].includes(raw.pitchForm)
    ? raw.pitchForm
    : def.pitchForm;

  const fallbackPitcherTypes = ["powerPitcher", "controlPitcher", "sinkerAce", "ironman", "doctorK", "allRoundPitcher", "groundballer", "trickster"];
  const fallbackBatterTypes = ["slugger", "contact", "speedstar", "defender", "athlete", "allRounder", "obpMaster", "powerSpeed"];
  const validTypes = isPitcher
    ? (typeof pitcherTypeData !== "undefined" && pitcherTypeData ? Object.keys(pitcherTypeData) : fallbackPitcherTypes)
    : (typeof typeData !== "undefined" && typeData ? Object.keys(typeData) : fallbackBatterTypes);
  const type = validTypes.includes(raw.type) ? raw.type : (validTypes[0] || (isPitcher ? "powerPitcher" : "slugger"));

  let weakness = def.weakness;
  if (typeof raw.weakness === "string") {
    if (typeof weaknessData !== "undefined" && weaknessData) {
      const wEntry = weaknessData[raw.weakness];
      if (wEntry && (wEntry.isPitcher === null || wEntry.isPitcher === isPitcher)) {
        weakness = raw.weakness;
      }
    } else if (raw.weakness === "none") {
      weakness = "none";
    }
  }

  const validEraIds = (typeof ERA_PRESETS !== "undefined" && ERA_PRESETS) ? Object.keys(ERA_PRESETS) : ["MODERN_2026"];
  const eraId = validEraIds.includes(raw.eraId) ? raw.eraId : def.eraId;
  const agentPolicy = ["BALANCED", "MONEY", "LOYAL"].includes(raw.agentPolicy) ? raw.agentPolicy : def.agentPolicy;
  const challengeMode = Boolean(raw.challengeMode);

  const challengeCatalog = typeof getActiveChallengesCatalog === "function"
    ? getActiveChallengesCatalog()
    : (typeof CHALLENGES_CATALOG !== "undefined" && Array.isArray(CHALLENGES_CATALOG) ? CHALLENGES_CATALOG : []);
  const validChallengeIds = challengeCatalog.map(c => c && c.id).filter(Boolean);
  const challengeTargetId = (typeof raw.challengeTargetId === "string" && (validChallengeIds.length === 0 || validChallengeIds.includes(raw.challengeTargetId)))
    ? raw.challengeTargetId
    : (validChallengeIds[0] || def.challengeTargetId);

  const randomTargets = { ...DEFAULT_START_RANDOM_TARGETS };
  if (raw.randomTargets && typeof raw.randomTargets === "object") {
    Object.keys(DEFAULT_START_RANDOM_TARGETS).forEach(k => {
      if (typeof raw.randomTargets[k] === "boolean") {
        randomTargets[k] = raw.randomTargets[k];
      }
    });
  }

  return {
    version: 1,
    nationality,
    name,
    throws,
    bats,
    position,
    pitchForm,
    type,
    weakness,
    eraId,
    agentPolicy,
    challengeMode,
    challengeTargetId,
    randomTargets,
    randomTargetsOpen: Boolean(raw.randomTargetsOpen)
  };
}

function loadLastStartSettings() {
  try {
    const raw = localStorage.getItem(LAST_START_SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return sanitizeStartSettings(parsed);
  } catch (err) {
    console.warn("前回スタート設定の読み込みに失敗しました:", err);
    return null;
  }
}

function saveLastStartSettings(settings) {
  try {
    const clean = sanitizeStartSettings(settings);
    clean.updatedAt = new Date().toISOString();
    localStorage.setItem(LAST_START_SETTINGS_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch (err) {
    console.warn("前回スタート設定の保存に失敗しました:", err);
    return false;
  }
}

function clearLastStartSettings() {
  try {
    localStorage.removeItem(LAST_START_SETTINGS_STORAGE_KEY);
    return true;
  } catch (err) {
    console.warn("前回スタート設定の削除に失敗しました:", err);
    return false;
  }
}

const MAX_ARCHIVE_ENTRIES = 200;

const ARCHIVE_HEAVY_OMIT_KEYS = new Set([
  "history",
  "psHistory",
  "wbcHistory",
  "amateurRecords",
  "careerTimeline",
  "statsSnapshot",
  "careerLegacy",
  "stats",
  "current1",
  "current2",
  "career1",
  "career2",
  "careerPS",
  "careerWBC",
  "currentSeasonStints",
  "lastNpbStandings",
  "lastMlbStandings",
  "lastKboStandings",
  "lastCpblStandings",
  "npbTeamDynamics",
  "milestones",
  "rareMilestones",
  "_lastStatSnapshot",
  "_lastStatDelta",
  "_notifiedCareerRecordKeys"
]);

const ARCHIVE_KEEP_ZERO_OR_FALSE_KEYS = new Set([
  "isPitcher",
  "careerScore",
  "scoreFormulaVersion",
  "totalSalary",
  "proYear",
  "age",
  "games",
  "hits",
  "hr",
  "rbi",
  "sb",
  "wins",
  "losses",
  "holds",
  "saves",
  "so"
]);

const ARCHIVE_BATTER_STAT_KEYS = [
  "g", "ab", "h", "double", "triple", "hr", "rbi", "bb", "hbp", "sf", "sb", "cs", "so", "gdp", "tb", "e", "rispAb", "rispH",
  "dhG", "gC", "g1B", "g2B", "g3B", "gSS", "gOF", "gPH"
];

const ARCHIVE_PITCHER_STAT_KEYS = [
  "g", "gs", "gCloser", "gSetup", "gMiddle", "gMopup",
  "w", "l", "hld", "sv", "cg", "sho", "ipOuts", "h", "hr", "so", "bb", "hbp", "r", "er", "noHitters", "perfectGames"
];

const ARCHIVE_FARM_STAT_KEYS = [
  "g", "ab", "h", "hr", "rbi", "sb", "w", "l", "sv", "hld", "ipOuts", "so", "er"
];

function isThreeDigitUniformNumber(uni) {
  if (uni === null || uni === undefined || uni === "") return false;
  if (typeof uni === "string") {
    const trimmed = uni.trim().replace(/^#/, "");
    return /^\d{3,}$/.test(trimmed);
  }
  if (typeof uni === "number" && Number.isFinite(uni)) {
    return uni >= 100;
  }
  return false;
}

function resolveHistoryContractStatus(rec, fallbackPlayer = null) {
  if (!rec || typeof rec !== "object") return "shihaika";
  const rawCs = rec.cs || rec.contractStatus;
  if (rawCs === "ikusei" || rawCs === "ikusei_promoted" || rawCs === "shihaika") {
    return rawCs;
  }
  const lg = rec.lg || rec.leagueMode || (fallbackPlayer && fallbackPlayer.leagueMode) || "NPB";
  const tmName = String(rec.tm || rec.teamName || "");
  const isNpb = lg === "NPB" || (!rec.lg && !rec.leagueMode && typeof teamsData !== "undefined" && Object.values(teamsData).some(t => t && t.name === tmName));
  if (rec.isIkusei === true) return "ikusei";
  const uni = rec.uniformNumber !== undefined ? rec.uniformNumber : rec.uni;
  if (isNpb && isThreeDigitUniformNumber(uni)) {
    return "ikusei";
  }
  return "shihaika";
}

function compactArchiveStatMap(src, keys) {
  if (!src || typeof src !== "object") return null;
  const out = {};
  let hasAny = false;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = src[k];
    if (typeof v === "number" && Number.isFinite(v) && v !== 0) {
      out[k] = v;
      hasAny = true;
    }
  }
  return hasAny ? out : null;
}

/**
 * アーカイブ保存用にシーズン別成績配列を軽量・安全に正規化する。
 * @param {Array<object>} list
 * @param {boolean} [isPitcherHint]
 * @returns {Array<object>}
 */
function sanitizeArchiveSeasonHistory(list, isPitcherHint) {
  if (!Array.isArray(list) || list.length === 0) return [];
  const allStatKeys = isPitcherHint === true
    ? ARCHIVE_PITCHER_STAT_KEYS
    : (isPitcherHint === false ? ARCHIVE_BATTER_STAT_KEYS : Array.from(new Set([...ARCHIVE_BATTER_STAT_KEYS, ...ARCHIVE_PITCHER_STAT_KEYS])));
  const capped = list.slice(0, 60);
  const out = [];
  for (let i = 0; i < capped.length; i++) {
    const row = capped[i];
    if (!row || typeof row !== "object") continue;
    const item = {};
    const yr = row.y !== undefined ? row.y : row.year;
    if (typeof yr === "number" && Number.isFinite(yr) && yr > 0) item.y = yr;
    const age = row.a !== undefined ? row.a : row.age;
    if (typeof age === "number" && Number.isFinite(age) && age > 0) item.a = age;
    const lg = row.lg || row.leagueMode;
    if (typeof lg === "string" && lg.trim()) item.lg = lg.trim();
    const tm = row.tm || row.teamName;
    if (typeof tm === "string" && tm.trim()) item.tm = tm.trim();
    const tk = row.tk || row.teamKey;
    if (typeof tk === "string" && tk.trim()) item.tk = tk.trim();
    const pos = row.pos || row.posName;
    if (typeof pos === "string" && pos.trim()) item.pos = pos.trim();
    const sal = row.sal !== undefined ? row.sal : row.salary;
    if (typeof sal === "number" && Number.isFinite(sal) && sal > 0) item.sal = Math.round(sal);
    const rk = row.rk !== undefined ? row.rk : row.teamRank;
    if (typeof rk === "number" && Number.isFinite(rk) && rk > 0) item.rk = rk;
    if (row.wc || row.wonChamp) item.wc = true;
    const ps = row.ps || row.psStageLabel;
    if (typeof ps === "string" && ps.trim()) item.ps = ps.trim().slice(0, 64);
    const st = row.st || row.stintNote;
    if (typeof st === "string" && st.trim()) item.st = st.trim().slice(0, 32);
    if (row.mc || row.isContinuationStint) item.mc = true;
    if (row.tot || row.isSeasonTotal) item.tot = true;
    const war = row.war;
    if (typeof war === "number" && Number.isFinite(war)) item.war = Math.round(war * 10) / 10;
    const rawUni = row.uni !== undefined ? row.uni : row.uniformNumber;
    if (rawUni !== undefined && rawUni !== null && rawUni !== "") {
      item.uni = rawUni;
    }
    const resolvedCs = resolveHistoryContractStatus(row);
    if (resolvedCs === "ikusei" || resolvedCs === "ikusei_promoted") {
      item.cs = resolvedCs;
    }

    const rawS1 = row.s1 || row.stats1;
    const s1 = compactArchiveStatMap(rawS1, allStatKeys);
    if (s1) item.s1 = s1;

    const rawS2 = row.s2 || row.stats2;
    const s2 = compactArchiveStatMap(rawS2, ARCHIVE_FARM_STAT_KEYS);
    if (s2 && (s2.g || s2.ab || s2.ipOuts)) item.s2 = s2;

    const rawTitles = Array.isArray(row.t) ? row.t : (Array.isArray(row.titles) ? row.titles : []);
    if (rawTitles.length > 0) {
      const titles = [];
      for (let j = 0; j < rawTitles.length; j++) {
        const t = rawTitles[j];
        if (!t) continue;
        if (typeof t === "string" && t.trim()) {
          titles.push({ n: t.trim() });
        } else if (typeof t === "object") {
          const tn = String(t.n || t.name || "").trim();
          if (!tn) continue;
          const tObj = { n: tn };
          const tc = String(t.c || t.class || "").trim();
          if (tc) tObj.c = tc;
          titles.push(tObj);
        }
      }
      if (titles.length > 0) item.t = titles;
    }

    if (item.y || item.tm || item.s1 || item.s2 || item.t) {
      out.push(item);
    }
  }
  return out;
}

/**
 * プレイヤーのシーズン履歴・ポストシーズン履歴からアーカイブ保存用の年度別配列を生成する。
 * @param {Array<object>} history
 * @param {Array<object>} psHistory
 * @param {boolean} isPitcher
 * @returns {Array<object>}
 */
function buildCompactSeasonHistoryForArchive(history, psHistory, isPitcher) {
  if (!Array.isArray(history) || history.length === 0) return [];
  const psByYear = {};
  if (Array.isArray(psHistory)) {
    psHistory.forEach(ps => {
      if (!ps || !ps.year) return;
      if (!psByYear[ps.year]) psByYear[ps.year] = [];
      psByYear[ps.year].push(ps);
    });
  }
  const enriched = history.map(h => {
    if (!h || typeof h !== "object") return null;
    const yr = h.year;
    const isMidDeparted = Boolean(h.isMidSeasonStint);
    const psList = (!isMidDeparted && yr && psByYear[yr]) ? psByYear[yr] : [];
    let matchedPs = null;
    if (psList.length > 0) {
      const baseTm = String(h.teamName || "").split("(")[0].trim();
      matchedPs = psList.find(p => p && ((h.teamKey && p.teamKey && p.teamKey === h.teamKey) || String(p.teamName || "").split("(")[0].trim() === baseTm)) || null;
      if (!matchedPs && psList.length === 1 && !h.isSeasonTotal) {
        matchedPs = psList[0];
      }
    }
    const stageLabel = matchedPs && matchedPs.stageLabel ? String(matchedPs.stageLabel) : "";
    const psWonChamp = !isMidDeparted && (Boolean(h.wonChamp) || /日本一|WS制覇|韓国S制覇|台湾S制覇/.test(stageLabel));
    return {
      y: yr,
      a: h.age,
      lg: h.leagueMode || "NPB",
      tm: h.teamName || "",
      tk: h.teamKey || "",
      pos: h.posName || "",
      sal: h.salary || 0,
      rk: h.teamRank || null,
      wc: psWonChamp,
      ps: (!isMidDeparted && !h.isSeasonTotal && stageLabel) ? stageLabel : "",
      st: h.stintNote || "",
      mc: Boolean(h.isContinuationStint),
      tot: Boolean(h.isSeasonTotal),
      war: typeof h.war === "number" ? h.war : null,
      uni: h.uniformNumber !== undefined && h.uniformNumber !== null && h.uniformNumber !== "" ? h.uniformNumber : undefined,
      cs: resolveHistoryContractStatus(h),
      s1: h.stats1 || null,
      s2: h.stats2 || null,
      t: Array.isArray(h.titles) ? h.titles : []
    };
  }).filter(Boolean);
  return sanitizeArchiveSeasonHistory(enriched, Boolean(isPitcher));
}

/**
 * 歴代アーカイブの保存上限件数を返す。
 * @returns {number}
 */
function getArchiveMaxLimit() {
  return MAX_ARCHIVE_ENTRIES;
}

/**
 * アーカイブ1件分のオブジェクトから肥大化データや冗長な空値を除き、既存互換形式へ軽量化する。
 * @param {object} entry
 * @returns {object|null}
 */
function sanitizeArchiveEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;

  const cleanStrList = (arr) => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const s = typeof arr[i] === "string" ? arr[i].trim() : "";
      if (s && !seen.has(s)) {
        seen.add(s);
        out.push(s);
      }
    }
    return out;
  };

  const out = {};
  Object.keys(entry).forEach(key => {
    if (ARCHIVE_HEAVY_OMIT_KEYS.has(key)) return;
    const val = entry[key];
    if (val === undefined || typeof val === "function") return;

    if (
      key === "normalMilestoneNames" ||
      key === "rareMilestoneNames" ||
      key === "milestoneIds" ||
      key === "rareMilestoneIds" ||
      key === "challengesUnlocked" ||
      key === "teamNames" ||
      key === "highlightLines"
    ) {
      const listVal = cleanStrList(val);
      if (listVal.length > 0) {
        out[key] = key === "highlightLines" ? listVal.slice(0, 18) : listVal;
      }
      return;
    }

    if (key === "challengeTitles") {
      if (Array.isArray(val) && val.length > 0) {
        const mapped = val
          .filter(c => c && typeof c === "object" && (c.title || c.id))
          .map(c => {
            const item = { id: String(c.id || c.title), title: String(c.title || c.id) };
            if (c.badge) item.badge = String(c.badge);
            if (c.desc) item.desc = String(c.desc).slice(0, 120);
            return item;
          });
        if (mapped.length > 0) out[key] = mapped;
      }
      return;
    }

    if (key === "seasonHistory") {
      const cleanedHist = sanitizeArchiveSeasonHistory(val, entry.isPitcher);
      if (cleanedHist.length > 0) out.seasonHistory = cleanedHist;
      return;
    }

    if (key === "retiredNumbers") {
      if (Array.isArray(val) && val.length > 0) {
        const mapped = val
          .map(r => {
            if (typeof r === "string" && r.trim()) return { teamName: r.trim() };
            if (!r || typeof r !== "object") return null;
            const tn = String(r.teamName || r.team || "").trim();
            if (!tn) return null;
            const obj = { teamName: tn };
            if (r.uniformNumber !== undefined && r.uniformNumber !== null && r.uniformNumber !== "") {
              obj.uniformNumber = r.uniformNumber;
            }
            if (r.leagueMode) obj.leagueMode = String(r.leagueMode);
            return obj;
          })
          .filter(Boolean);
        if (mapped.length > 0) out.retiredNumbers = mapped;
      }
      return;
    }

    if (key === "titleSummary") {
      if (Array.isArray(val) && val.length > 0) {
        const mapped = val
          .filter(t => t && typeof t === "object" && t.name)
          .slice(0, 24)
          .map(t => {
            const obj = { name: String(t.name).trim(), count: Number(t.count) || 1 };
            if (t.class) obj.class = String(t.class);
            return obj;
          });
        if (mapped.length > 0) out.titleSummary = mapped;
      }
      return;
    }

    if (key === "careerWarByLeague") {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        const mapOut = {};
        ["NPB", "MLB", "KBO", "CPBL"].forEach(lg => {
          if (typeof val[lg] === "number" && Number.isFinite(val[lg]) && val[lg] !== 0) {
            mapOut[lg] = Math.round(val[lg] * 10) / 10;
          }
        });
        if (Object.keys(mapOut).length > 0) out.careerWarByLeague = mapOut;
      }
      return;
    }

    if (key === "appVersion" || key === "createdVersion") {
      if (typeof val === "string") {
        const cleanVer = val.trim().slice(0, 32);
        if (cleanVer) out[key] = cleanVer;
      }
      return;
    }

    if (val === null) return;
    if (typeof val === "string") {
      if (val !== "" || key === "name" || key === "id") {
        out[key] = val;
      }
      return;
    }
    if (typeof val === "number") {
      if (!Number.isFinite(val)) return;
      if (val !== 0 || ARCHIVE_KEEP_ZERO_OR_FALSE_KEYS.has(key)) {
        out[key] = val;
      }
      return;
    }
    if (typeof val === "boolean") {
      if (val || ARCHIVE_KEEP_ZERO_OR_FALSE_KEYS.has(key)) {
        out[key] = val;
      }
      return;
    }
    if (Array.isArray(val)) {
      if (val.length > 0 && val.every(v => v === null || typeof v !== "object")) {
        out[key] = val.slice();
      }
      return;
    }
  });

  if (!out.id) {
    out.id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }
  if (typeof out.careerScore !== "number") out.careerScore = 0;
  return out;
}

/**
 * アーカイブ詳細表示向けに既存・新規エントリを安全に補完・整形して返す。
 * 過去データで一部フィールドが欠落していても定義カタログやサマリー項目から補完する。
 * @param {object} entry
 * @returns {object}
 */
function resolveArchiveEntryDetails(entry) {
  const item = entry && typeof entry === "object" ? entry : {};
  const isP = Boolean(item.isPitcher);
  const nDefs = typeof milestoneDefs !== "undefined" && Array.isArray(milestoneDefs) ? milestoneDefs : [];
  const rDefs = typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS) ? RARE_MILESTONE_DEFS : [];
  const cDefs = typeof CHALLENGES_CATALOG !== "undefined" && Array.isArray(CHALLENGES_CATALOG) ? CHALLENGES_CATALOG : [];

  // 1. レア称号（MYTHIC / RARE）の解決（ID優先→名称フォールバック）
  const rareMilestones = [];
  const seenRare = new Set();
  const pushRare = (defObj, fallbackName) => {
    const key = defObj ? (defObj.id || defObj.name) : fallbackName;
    if (!key || seenRare.has(key)) return;
    seenRare.add(key);
    if (defObj) {
      rareMilestones.push({
        id: defObj.id || fallbackName,
        icon: defObj.icon || "🌟",
        name: defObj.name || fallbackName,
        desc: defObj.desc || "特定条件で解放されるレア称号",
        tier: defObj.tier || "rare",
        category: defObj.category || "rare"
      });
    } else if (fallbackName) {
      rareMilestones.push({
        id: fallbackName,
        icon: "🌟",
        name: fallbackName,
        desc: "特別な大記録・希少達成で獲得したレア称号",
        tier: "rare",
        category: "rare"
      });
    }
  };
  if (Array.isArray(item.rareMilestoneIds)) {
    item.rareMilestoneIds.forEach(rid => {
      const found = rDefs.find(d => d.id === rid || d.name === rid);
      pushRare(found, found ? found.name : rid);
    });
  }
  if (Array.isArray(item.rareMilestoneNames)) {
    item.rareMilestoneNames.forEach(rname => {
      const found = rDefs.find(d => d.name === rname || d.id === rname);
      if (found && seenRare.has(found.id)) return;
      pushRare(found, rname);
    });
  }

  // 2. 縛り称号の解決（challengeTitles優先→challengesUnlocked補完）
  const challengeTitles = [];
  const seenCh = new Set();
  const pushChallenge = (rawCh) => {
    if (!rawCh) return;
    const rawId = typeof rawCh === "string" ? rawCh : (rawCh.id || rawCh.title);
    const rawTitle = typeof rawCh === "string" ? "" : (rawCh.title || "");
    const found = cDefs.find(c => c.id === rawId || (rawTitle && c.title === rawTitle));
    const key = (found && found.id) || rawId || rawTitle;
    if (!key || seenCh.has(key)) return;
    seenCh.add(key);
    challengeTitles.push({
      id: key,
      title: (found && found.title) || rawTitle || rawId,
      badge: (rawCh && rawCh.badge) || (found && found.badge) || "🔒 縛り達成",
      desc: (rawCh && rawCh.desc) || (found && found.desc) || "特別チャレンジ条件を達成"
    });
  };
  if (Array.isArray(item.challengeTitles)) {
    item.challengeTitles.forEach(pushChallenge);
  }
  if (Array.isArray(item.challengesUnlocked)) {
    item.challengesUnlocked.forEach(pushChallenge);
  }

  // 3. 通常称号の解決（ID優先→名称フォールバック）
  const normalMilestones = [];
  const seenNormal = new Set();
  const pushNormal = (defObj, fallbackName) => {
    const key = defObj ? (defObj.id || defObj.name) : fallbackName;
    if (!key || seenNormal.has(key)) return;
    seenNormal.add(key);
    if (defObj) {
      normalMilestones.push({
        id: defObj.id || fallbackName,
        icon: defObj.icon || "🎖️",
        name: defObj.name || fallbackName,
        desc: defObj.desc || "通算・シーズン記録の節目達成",
        role: defObj.role || ""
      });
    } else if (fallbackName) {
      normalMilestones.push({
        id: fallbackName,
        icon: "🎖️",
        name: fallbackName,
        desc: "プロ通算・シーズン記録の節目を達成",
        role: ""
      });
    }
  };
  if (Array.isArray(item.milestoneIds)) {
    item.milestoneIds.forEach(mid => {
      const found = nDefs.find(d => d.id === mid || d.name === mid);
      pushNormal(found, found ? found.name : mid);
    });
  }
  if (Array.isArray(item.normalMilestoneNames)) {
    item.normalMilestoneNames.forEach(mname => {
      const found = nDefs.find(d => d.name === mname || d.id === mname);
      if (found && seenNormal.has(found.id)) return;
      pushNormal(found, mname);
    });
  }

  // 4. 年度別成績履歴の正規化（既存データでは空配列となるため安全にフォールバック）
  const seasonHistory = sanitizeArchiveSeasonHistory(item.seasonHistory, isP);
  const hasYearlyStats = seasonHistory.length > 0;

  // 5. タイトル集計（保存済みtitleSummary→seasonHistoryから集計、年間公式タイトルのみ）
  const isOfficialTitleFn = typeof isOfficialSeasonTitleName === "function"
    ? isOfficialSeasonTitleName
    : (nm) => Boolean(nm) && !nm.includes("月間MVP") && !nm.startsWith("兵役完了") && !nm.startsWith("2軍");

  let titleSummary = Array.isArray(item.titleSummary) ? item.titleSummary.map(t => ({
    name: String(t.name || ""),
    class: String(t.class || "t-awd"),
    count: Number(t.count) || 1
  })).filter(t => isOfficialTitleFn(t.name)) : [];

  if (titleSummary.length === 0 && hasYearlyStats) {
    const tMap = {};
    seasonHistory.forEach(row => {
      const ts = Array.isArray(row.t) ? row.t : [];
      ts.forEach(t => {
        const tn = typeof t === "string" ? t : (t.n || t.name || "");
        if (!isOfficialTitleFn(tn)) return;
        const tc = (typeof t === "object" && (t.c || t.class)) ? (t.c || t.class) : "t-awd";
        if (!tMap[tn]) tMap[tn] = { name: tn, class: tc, count: 0 };
        tMap[tn].count += 1;
      });
    });
    titleSummary = Object.values(tMap).sort((a, b) => b.count - a.count);
  }

  // 6. 在籍球団推移
  let teamTrail = Array.isArray(item.teamNames) ? item.teamNames.filter(Boolean) : [];
  if (teamTrail.length === 0 && hasYearlyStats) {
    const seenT = new Set();
    seasonHistory.forEach(row => {
      const base = String(row.tm || "").split("(")[0].trim();
      if (!base || base === "不明" || base.includes("兵役") || base.includes("尚武")) return;
      if (!seenT.has(base)) {
        seenT.add(base);
        teamTrail.push(base);
      }
    });
  }

  // 7. スタート経路ラベルの補完
  let startPathLabel = item.startPathLabel ? String(item.startPathLabel) : "";
  if (!startPathLabel) {
    const parts = [];
    if (item.backgroundHistory) parts.push(item.backgroundHistory);
    if (item.wasDraftedIkusei) {
      parts.push("育成ドラフト入団");
    } else if (item.draftRank) {
      parts.push(item.draftRank === "IKUSEI" ? "育成ドラフト入団" : `ドラフト${item.draftRank}位`);
    }
    if (item.hadIndieExperience && !parts.some(p => p.includes("独立"))) {
      parts.push("独立リーグ経由");
    }
    if (parts.length > 0) {
      startPathLabel = parts.join(" / ");
    } else if (item.hasPlayedMLB && teamTrail.length === 0) {
      startPathLabel = "プロ野球入団（詳細記録なし）";
    } else {
      startPathLabel = "詳細経歴なし（過去アーカイブデータ）";
    }
  }

  // 8. 永久欠番の正規化
  const retiredNumbers = Array.isArray(item.retiredNumbers)
    ? item.retiredNumbers.map(r => (typeof r === "string" ? { teamName: r } : r)).filter(r => r && r.teamName)
    : [];

  // 9. ハイライト行・一言ハイライトの補完
  let highlightLines = Array.isArray(item.highlightLines) ? item.highlightLines.filter(Boolean) : [];
  if (highlightLines.length === 0) {
    const fallback = [];
    if (teamTrail.length > 0) {
      fallback.push(`⚾ ${teamTrail[0]}でプロ入りし、通算${item.proYear || 0}年（${item.age || "-"}歳まで）現役を全う。`);
    } else if (item.proYear) {
      fallback.push(`⚾ プロ通算${item.proYear}年（引退年齢: ${item.age || "-"}歳）のキャリアを刻んだ。`);
    }
    if (item.statsSummaryText) {
      fallback.push(`📊 通算主要成績: ${item.statsSummaryText}`);
    }
    if (item.champSummaryText) {
      fallback.push(`🏆 チーム栄冠: ${item.champSummaryText}`);
    } else if ((item.championshipsCount || 0) > 0) {
      fallback.push(`🏆 チーム優勝経験 ${item.championshipsCount}回`);
    }
    if ((item.titlesCount || 0) > 0) {
      fallback.push(`👑 個人タイトル・表彰 通算${item.titlesCount}回受賞`);
    }
    if (item.hasHof) {
      fallback.push(`🏛️ 球界のレジェンドとして殿堂入り・名球会級の評価を獲得`);
    }
    if (rareMilestones.length > 0) {
      fallback.push(`🌟 レア称号: ${rareMilestones.slice(0, 3).map(m => m.name).join("・")}`);
    }
    if (challengeTitles.length > 0) {
      fallback.push(`🔒 縛り称号: ${challengeTitles.map(c => c.title).join("・")}`);
    }
    if ((item.totalSalary || 0) > 0) {
      const salTxt = typeof formatMoney === "function" ? `${formatMoney(item.totalSalary)}円` : `${item.totalSalary}万円`;
      fallback.push(`💴 生涯獲得年俸: ${salTxt}`);
    }
    highlightLines = fallback;
  }

  let careerOneLiner = item.careerOneLiner ? String(item.careerOneLiner) : "";
  if (!careerOneLiner) {
    const oneParts = [];
    if (item.legacyGrade) oneParts.push(`総合${item.legacyGrade}評価`);
    if (item.rankTitle) oneParts.push(item.rankTitle);
    if (rareMilestones.length > 0) oneParts.push(`🌟${rareMilestones[0].name}`);
    else if (item.champSummaryText) oneParts.push(`🏆${item.champSummaryText.split("・")[0]}`);
    else if ((item.titlesCount || 0) > 0) oneParts.push(`👑タイトル${item.titlesCount}回`);
    if (item.statsSummaryText) oneParts.push(item.statsSummaryText);
    careerOneLiner = oneParts.join(" ／ ") || "プロ野球の歴史に名を刻んだキャリア";
  }

  return {
    isPitcher: isP,
    hasYearlyStats,
    seasonHistory,
    normalMilestones,
    rareMilestones,
    challengeTitles,
    titleSummary,
    teamTrail,
    startPathLabel,
    retiredNumbers,
    highlightLines,
    careerOneLiner
  };
}

/**
 * 歴代選手アーカイブを読み込む（スコア降順・上限超過データも安全に保持）。
 * @returns {Array<object>}
 */
const CAREER_SCORE_FORMULA_VERSION = 5;

function calcArchiveSalaryScoreV2(totalSalaryMan) {
  if (typeof calcCareerSalaryScore === "function") {
    return calcCareerSalaryScore(totalSalaryMan);
  }
  const s = Math.max(0, Number(totalSalaryMan) || 0);
  let pt = 0;
  pt += Math.min(s, 100000) * 0.35;
  if (s > 100000) pt += Math.min(s - 100000, 400000) * 0.14;
  if (s > 500000) pt += Math.min(s - 500000, 1500000) * 0.04;
  if (s > 2000000) pt += (s - 2000000) * 0.012;
  return Math.min(230000, pt);
}

function getArchiveLeagueMultV2(leagueMode, isPitcher = false) {
  if (typeof getCareerScoreLeagueMultiplier === "function") {
    return getCareerScoreLeagueMultiplier(leagueMode, isPitcher);
  }
  const lg = String(leagueMode || "NPB").toUpperCase();
  if (lg === "MLB") return isPitcher ? 1.65 : 1.45;
  if (lg === "NPB") return 1.00;
  if (lg === "KBO") return 0.78;
  if (lg === "CPBL") return 0.65;
  if (lg === "JP_INDIE" || lg === "NPB_FARM_EXP") return 0.20;
  return 1.00;
}

function recalculateArchiveEntryScoreV2(item) {
  if (!item || typeof item !== "object") return 0;
  if (item.isAmateurRetire || (Number(item.proYear || 0) <= 0 && String(item.teamName || "").includes("アマ"))) {
    return Number.isFinite(Number(item.careerScore)) ? Math.max(0, Math.floor(Number(item.careerScore))) : 0;
  }
  const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const sumStr = String(item.statsSummaryText || "");
  const isP = typeof item.isPitcher === "boolean"
    ? item.isPitcher
    : (/勝.*敗|奪三振|振/.test(sumStr) || ["投手", "先発", "中継ぎ", "抑え", "SP", "RP", "CP"].some(k => String(item.posName || "").includes(k)));

  let score = calcArchiveSalaryScoreV2(safeNum(item.totalSalary));
  const hist = Array.isArray(item.seasonHistory) ? item.seasonHistory : [];

  if (hist.length > 0) {
    const yearsWithNonTot = new Set(hist.filter(r => r && !r.tot && r.y).map(r => r.y));
    let weightedTitles = 0;
    let rawTitlesInHist = 0;
    let leagueChampsFromHist = 0;
    let champBonusFromHist = 0;
    const seenLeagueChampYear = new Set();
    const seenChampYear = new Set();

    hist.forEach(row => {
      if (!row || typeof row !== "object") return;
      if (row.tot && yearsWithNonTot.has(row.y)) return;
      const tm = String(row.tm || "");
      if (tm.includes("兵役") || tm.includes("尚武")) return;

      const lg = String(row.lg || "NPB").toUpperCase();
      const mult = getArchiveLeagueMultV2(lg, isP);
      const s1 = row.s1 || {};
      let rawStat = 0;
      if (isP) {
        rawStat += safeNum(s1.w) * 1140;
        rawStat += safeNum(s1.sv) * 1740;
        rawStat += safeNum(s1.hld) * 1440;
        rawStat += safeNum(s1.so) * 77;
        rawStat += Math.floor(safeNum(s1.ipOuts) / 3) * 63;
        rawStat += safeNum(s1.g) * 114;
        rawStat += safeNum(s1.noHitters) * 35000;
        rawStat += safeNum(s1.perfectGames) * 70000;
      } else {
        rawStat += safeNum(s1.h) * 92;
        rawStat += safeNum(s1.hr) * 360;
        rawStat += safeNum(s1.rbi) * 77;
        rawStat += safeNum(s1.sb) * 92;
        rawStat += safeNum(s1.g) * 28;
      }
      score += rawStat * mult;

      const w = Number(row.war);
      if (Number.isFinite(w) && w > 0) {
        score += w * 6500 * mult;
      }

      if (Array.isArray(row.t)) {
        row.t.forEach(t => {
          const tn = typeof t === "string" ? t : (t && (t.n || t.name) ? (t.n || t.name) : "");
          if (!tn || tn.startsWith("兵役完了")) return;
          rawTitlesInHist++;
          weightedTitles += mult;
        });
      }

      const yKey = `${row.y || ""}:${lg}`;
      if (row.rk === 1 && !seenLeagueChampYear.has(yKey)) {
        seenLeagueChampYear.add(yKey);
        leagueChampsFromHist++;
      }
      if (row.wc && !seenChampYear.has(yKey)) {
        seenChampYear.add(yKey);
        if (lg === "MLB") champBonusFromHist += 22000;
        else if (lg === "KBO") champBonusFromHist += 10500;
        else if (lg === "CPBL") champBonusFromHist += 8500;
        else champBonusFromHist += 13000;
      }
    });

    const extraTitles = Math.max(0, safeNum(item.titlesCount ?? item.totalTitles) - rawTitlesInHist);
    score += (weightedTitles + extraTitles) * 3500;
    // 優勝実績ボーナスなし（v4）
  } else {
    const c1 = item.career1 && typeof item.career1 === "object" ? item.career1 : null;
    if (isP) {
      const w = safeNum(item.wins ?? (c1 ? c1.w : (sumStr.match(/(\d+)勝/) || [])[1]));
      const sv = safeNum(item.saves ?? (c1 ? c1.sv : (sumStr.match(/(\d+)S/) || [])[1]));
      const hld = safeNum(item.holds ?? (c1 ? c1.hld : (sumStr.match(/(\d+)H/) || [])[1]));
      const so = safeNum(item.so ?? (c1 ? c1.so : (sumStr.match(/(\d+)振/) || [])[1]));
      const g = safeNum(item.games ?? (c1 ? c1.g : 0));
      const ip = c1 && safeNum(c1.ipOuts) > 0 ? Math.floor(safeNum(c1.ipOuts) / 3) : 0;
      score += w * 1000 + sv * 1520 + hld * 1250 + so * 68 + ip * 52 + g * 90;
    } else {
      const h = safeNum(item.hits ?? (c1 ? c1.h : (sumStr.match(/(\d+)安/) || [])[1]));
      const hr = safeNum(item.hr ?? (c1 ? c1.hr : (sumStr.match(/(\d+)本/) || [])[1]));
      const rbi = safeNum(item.rbi ?? (c1 ? c1.rbi : (sumStr.match(/(\d+)点/) || [])[1]));
      const sb = safeNum(item.sb ?? (c1 ? c1.sb : 0));
      const g = safeNum(item.games ?? (c1 ? c1.g : 0));
      score += h * 110 + hr * 420 + rbi * 90 + sb * 105 + g * 32;
    }
    score += safeNum(item.titlesCount ?? item.totalTitles) * 3500;
    score += safeNum(item.championshipsCount) * 10000;
  }

  const milestones = safeNum(item.milestonesCount) + safeNum(item.rareMilestonesCount);
  score += milestones * 3500;
  return Math.max(0, Math.floor(score));
}

function loadArchive() {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    let migrated = false;
    const validList = list
      .filter(item => item && typeof item === "object" && !Array.isArray(item))
      .map(item => {
        if (item.scoreFormulaVersion !== CAREER_SCORE_FORMULA_VERSION) {
          migrated = true;
          return {
            ...item,
            careerScore: recalculateArchiveEntryScoreV2(item),
            scoreFormulaVersion: CAREER_SCORE_FORMULA_VERSION
          };
        }
        return item;
      })
      .sort((a, b) => (b.careerScore || 0) - (a.careerScore || 0));
    if (migrated) {
      try {
        localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(validList));
      } catch (saveErr) {
        console.warn("アーカイブ新スコア自動移行の保存に失敗しました:", saveErr);
      }
    }
    return validList;
  } catch (err) {
    console.warn("アーカイブ読み込みに失敗しました:", err);
    return [];
  }
}

/**
 * 引退した選手を歴代アーカイブへ保存する（重複保存防止・軽量化・容量フォールバックあり）。
 * @param {object} entry
 * @returns {number} ランクイン順位（1始まり、保存失敗時は0）
 */
function savePlayerToArchive(entry) {
  try {
    const normalizedEntry = sanitizeArchiveEntry(entry);
    if (normalizedEntry && normalizedEntry.scoreFormulaVersion !== CAREER_SCORE_FORMULA_VERSION) normalizedEntry.scoreFormulaVersion = CAREER_SCORE_FORMULA_VERSION;
    if (!normalizedEntry) return 0;

    const existing = loadArchive();
    const list = existing
      .filter(item => item && item.id !== normalizedEntry.id)
      .map(item => sanitizeArchiveEntry(item))
      .filter(Boolean);

    list.push(normalizedEntry);
    list.sort((a, b) => (b.careerScore || 0) - (a.careerScore || 0));
    const trimmed = list.slice(0, MAX_ARCHIVE_ENTRIES);

    const retryCaps = Array.from(new Set(
      [trimmed.length, 150, 100, 50, 20].filter(n => n > 0 && n <= trimmed.length)
    ));
    if (retryCaps.length === 0) retryCaps.push(trimmed.length);

    let savedSlice = trimmed;
    let savedOk = false;
    for (let i = 0; i < retryCaps.length; i++) {
      const candidate = trimmed.slice(0, retryCaps[i]);
      try {
        localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(candidate));
        savedSlice = candidate;
        savedOk = true;
        break;
      } catch (storageErr) {
        if (i === retryCaps.length - 1) {
          throw storageErr;
        }
      }
    }

    if (!savedOk) return 0;
    const idx = savedSlice.findIndex(item => item.id === normalizedEntry.id);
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

const MY_RECORDS_STORAGE_KEY = "baseball_career_sim_records_v1";
const MILESTONE_DEX_STORAGE_KEY = "baseball_career_sim_milestone_dex_v1";

/**
 * 部門別「歴代マイレコード」を localStorage から読み込む。
 * @returns {{ version: number, singleSeason: object, career: object }}
 */
function loadMyRecords() {
  try {
    const raw = localStorage.getItem(MY_RECORDS_STORAGE_KEY);
    if (!raw) return { version: 1, singleSeason: {}, career: {} };
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") {
      return { version: 1, singleSeason: {}, career: {} };
    }
    return {
      version: 1,
      singleSeason: (data.singleSeason && typeof data.singleSeason === "object") ? data.singleSeason : {},
      career: (data.career && typeof data.career === "object") ? data.career : {}
    };
  } catch (err) {
    console.warn("マイレコード読み込みに失敗しました:", err);
    return { version: 1, singleSeason: {}, career: {} };
  }
}

/**
 * 部門別「歴代マイレコード」を localStorage へ保存する。
 * @param {object} data
 */
function saveMyRecords(data) {
  try {
    const payload = {
      version: 1,
      singleSeason: (data && data.singleSeason && typeof data.singleSeason === "object") ? data.singleSeason : {},
      career: (data && data.career && typeof data.career === "object") ? data.career : {}
    };
    localStorage.setItem(MY_RECORDS_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn("マイレコード保存に失敗しました:", err);
  }
}

/**
 * 部門別「歴代マイレコード」をすべてリセットする。
 */
function clearMyRecords() {
  try {
    localStorage.removeItem(MY_RECORDS_STORAGE_KEY);
  } catch (err) {
    console.warn("マイレコード削除に失敗しました:", err);
  }
}

/**
 * 永続称号図鑑を localStorage から読み込む。
 * @returns {{ version: number, unlocked: object }}
 */
function loadMilestoneDex() {
  try {
    const raw = localStorage.getItem(MILESTONE_DEX_STORAGE_KEY);
    if (!raw) return { version: 1, unlocked: {} };
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") {
      return { version: 1, unlocked: {} };
    }
    return {
      version: 1,
      unlocked: (data.unlocked && typeof data.unlocked === "object") ? data.unlocked : {}
    };
  } catch (err) {
    console.warn("称号図鑑読み込みに失敗しました:", err);
    return { version: 1, unlocked: {} };
  }
}

/**
 * 称号ID配列を永続称号図鑑へ登録する（初回獲得選手名・年等を保持）。
 * @param {string[]} ids
 * @param {object} [playerObj]
 * @returns {string[]} 今回図鑑へ新規登録された称号ID一覧
 */
function unlockMilestonesInDex(ids, playerObj = (typeof player !== "undefined" ? player : null)) {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const dex = loadMilestoneDex();
  const newlyRegistered = [];
  const p = playerObj || {};
  const tName = (typeof getTeamInfo === "function" && p.teamKey) ? getTeamInfo(p.teamKey).name : "-";
  const nowIso = new Date().toISOString();

  const rareMap = new Map();
  if (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS)) {
    RARE_MILESTONE_DEFS.forEach(r => rareMap.set(r.id, r));
  }

  ids.forEach(id => {
    if (!id || typeof id !== "string") return;
    const rareDef = rareMap.get(id) || null;
    if (!dex.unlocked[id]) {
      dex.unlocked[id] = {
        firstPlayerName: p.name || "不明",
        firstPosName: p.posName || "-",
        firstTeamName: tName,
        firstLeagueMode: p.leagueMode || "NPB",
        firstYear: p.calendarYear || null,
        firstAge: p.age || null,
        isRare: Boolean(rareDef),
        tier: rareDef ? rareDef.tier : "normal",
        unlockedAt: nowIso
      };
      newlyRegistered.push(id);
    }
  });

  if (newlyRegistered.length > 0) {
    try {
      localStorage.setItem(MILESTONE_DEX_STORAGE_KEY, JSON.stringify(dex));
    } catch (err) {
      console.warn("称号図鑑保存に失敗しました:", err);
    }
  }
  return newlyRegistered;
}

/**
 * プレイヤーが獲得済みの全称号IDセットを取得する（通常称号・レア称号統合）。
 * @param {object} [p]
 * @returns {Set<string>}
 */
function getPlayerUnlockedMilestoneIdSet(p = (typeof player !== "undefined" ? player : null)) {
  const set = new Set();
  if (!p) return set;
  if (Array.isArray(p.milestones)) {
    p.milestones.forEach(id => { if (typeof id === "string" && id) set.add(id); });
  }
  if (Array.isArray(p.rareMilestones)) {
    p.rareMilestones.forEach(id => { if (typeof id === "string" && id) set.add(id); });
  }
  return set;
}

/**
 * プレイヤーが獲得済みの通常称号定義一覧を返す。
 * @param {object} [p]
 * @returns {Array<object>}
 */
function getUnlockedNormalMilestoneObjects(p = (typeof player !== "undefined" ? player : null)) {
  if (typeof milestoneDefs === "undefined" || !Array.isArray(milestoneDefs)) return [];
  const rareIdSet = new Set(
    (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS))
      ? RARE_MILESTONE_DEFS.map(def => def.id)
      : []
  );
  const idSet = getPlayerUnlockedMilestoneIdSet(p);
  return milestoneDefs.filter(def => !rareIdSet.has(def.id) && idSet.has(def.id));
}

/**
 * プレイヤーが獲得済みのレア称号定義一覧を返す。
 * @param {object} [p]
 * @returns {Array<object>}
 */
function getUnlockedRareMilestoneObjects(p = (typeof player !== "undefined" ? player : null)) {
  if (typeof RARE_MILESTONE_DEFS === "undefined" || !Array.isArray(RARE_MILESTONE_DEFS)) return [];
  const idSet = getPlayerUnlockedMilestoneIdSet(p);
  return RARE_MILESTONE_DEFS.filter(def => idSet.has(def.id));
}

/**
 * 永続称号図鑑を全削除する。
 */
function clearMilestoneDex() {
  try {
    localStorage.removeItem(MILESTONE_DEX_STORAGE_KEY);
  } catch (err) {
    console.warn("称号図鑑削除に失敗しました:", err);
  }
}

/**
 * 単年15部門の自己歴代レコードを判定・更新する（対象は1軍公式戦 NPB/MLB/KBO/CPBL のみ）。
 * 既存レコードが存在する部門を上回った場合のみ brokenList に追加して返す。
 * @param {object} playerObj
 * @param {object} seasonCtx
 * @returns {{ brokenList: Array<object>, records: object }}
 */
function updateSingleSeasonMyRecords(playerObj, seasonCtx = {}) {
  const records = loadMyRecords();
  if (!playerObj || !seasonCtx || !seasonCtx.stats1) {
    return { brokenList: [], records };
  }
  const leagueMode = seasonCtx.leagueMode || playerObj.leagueMode;
  if (!["NPB", "MLB", "KBO", "CPBL"].includes(leagueMode)) {
    return { brokenList: [], records };
  }

  const s1 = seasonCtx.stats1;
  const isP = Boolean(playerObj.isPitcher);
  const year = seasonCtx.year ?? playerObj.calendarYear ?? 2026;
  const age = seasonCtx.age ?? playerObj.age ?? 18;
  const teamName = seasonCtx.teamName || ((typeof getTeamInfo === "function" && playerObj.teamKey) ? getTeamInfo(playerObj.teamKey).name : "-");
  const playerName = playerObj.name || "不明";
  const posName = playerObj.posName || "-";

  const regPA = { NPB: 443, MLB: 502, KBO: 446, CPBL: 372 }[leagueMode] || 443;
  const regIP = { NPB: 143, MLB: 162, KBO: 144, CPBL: 120 }[leagueMode] || 143;
  const regIPOuts = regIP * 3;

  const candidates = [];
  if (!isP) {
    const ab = s1.ab || 0;
    const h = (typeof seasonCtx.h === "number" ? seasonCtx.h : s1.h) || 0;
    const hr = s1.hr || 0;
    const rbi = (typeof seasonCtx.rbi === "number" ? seasonCtx.rbi : s1.rbi) || 0;
    const sb = (typeof seasonCtx.sb === "number" ? seasonCtx.sb : s1.sb) || 0;
    const bb = s1.bb || 0;
    const hbp = s1.hbp || 0;
    const sf = s1.sf || 0;
    const tb = s1.tb || 0;
    const pa = ab + bb + hbp + sf;
    if (h > 0) {
      candidates.push({ key: "h", label: "最多安打", value: h, display: `${h}安打` });
    }
    if (hr > 0) {
      candidates.push({ key: "hr", label: "最多本塁打", value: hr, display: `${hr}本` });
    }
    if (rbi > 0) {
      candidates.push({ key: "rbi", label: "最多打点", value: rbi, display: `${rbi}打点` });
    }
    if (sb > 0) {
      candidates.push({ key: "sb", label: "最多盗塁", value: sb, display: `${sb}盗塁` });
    }
    const denomOBP = ab + bb + hbp + sf;
    const obpVal = (typeof seasonCtx.obp === "number" && Number.isFinite(seasonCtx.obp))
      ? seasonCtx.obp
      : (denomOBP > 0 ? ((h + bb + hbp) / denomOBP) : null);
    if (pa >= regPA && typeof obpVal === "number" && Number.isFinite(obpVal)) {
      const obpDisp = obpVal.toFixed(3).replace(/^0/, "");
      candidates.push({ key: "obp", label: "最高出塁率", value: obpVal, display: obpDisp });
    }
    if (pa >= regPA && ab > 0) {
      const avgVal = h / ab;
      const avgDisp = avgVal.toFixed(3).replace(/^0/, "");
      candidates.push({ key: "avg", label: "最高打率", value: avgVal, display: avgDisp });
      if (denomOBP > 0 && typeof obpVal === "number" && Number.isFinite(obpVal)) {
        const slg = tb / ab;
        const opsVal = obpVal + slg;
        const opsDisp = opsVal.toFixed(3).replace(/^0/, "");
        candidates.push({ key: "ops", label: "最高OPS", value: opsVal, display: opsDisp });
      }
    }
  } else {
    const w = s1.w || 0;
    const so = s1.so || 0;
    const sv = s1.sv || 0;
    const hold = (typeof seasonCtx.hold === "number" ? seasonCtx.hold : s1.hld) || 0;
    const ipOuts = s1.ipOuts || 0;
    const er = s1.er || 0;
    if (w > 0) {
      candidates.push({ key: "w", label: "最多勝", value: w, display: `${w}勝` });
    }
    if (ipOuts >= regIPOuts) {
      const eraVal = (er * 27) / ipOuts;
      candidates.push({ key: "era", label: "最優秀防御率", value: eraVal, display: eraVal.toFixed(2), isLowerBetter: true });
      const ip = ipOuts / 3;
      const k9Val = (typeof seasonCtx.k9 === "number" && Number.isFinite(seasonCtx.k9))
        ? seasonCtx.k9
        : ((so * 9) / ip);
      if (Number.isFinite(k9Val)) {
        candidates.push({ key: "k9", label: "最高奪三振率", value: k9Val, display: k9Val.toFixed(2) });
      }
    }
    if (so > 0) {
      candidates.push({ key: "so", label: "最多奪三振", value: so, display: `${so}奪三振` });
    }
    if (sv > 0) {
      candidates.push({ key: "sv", label: "最多セーブ", value: sv, display: `${sv}セーブ` });
    }
    if (hold > 0) {
      candidates.push({ key: "hold", label: "最多ホールド", value: hold, display: `${hold}ホールド` });
    }
  }

  const seasonWar = seasonCtx.seasonWar;
  const hasPlayed1st = (s1.g || 0) > 0 || (s1.ipOuts || 0) > 0;
  if (typeof seasonWar === "number" && Number.isFinite(seasonWar) && hasPlayed1st && seasonWar > 0) {
    candidates.push({ key: "war", label: "最高単年WAR", value: seasonWar, display: seasonWar.toFixed(1) });
  }

  const sal = seasonCtx.salary;
  if (typeof sal === "number" && Number.isFinite(sal) && sal > 0 && (hasPlayed1st || (s1.teamG || 0) > 0)) {
    const salDisp = `${typeof formatMoney === "function" ? formatMoney(sal) : `${sal}万`}円`;
    candidates.push({ key: "salary", label: "最高年俸", value: sal, display: salDisp });
  }

  const brokenList = [];
  let changed = false;

  candidates.forEach(c => {
    const prev = records.singleSeason[c.key] || null;
    const entry = {
      value: c.value,
      display: c.display,
      playerName,
      posName,
      teamName,
      leagueMode,
      year,
      age
    };
    if (!prev || typeof prev.value !== "number") {
      records.singleSeason[c.key] = entry;
      changed = true;
    } else {
      const isBetter = c.isLowerBetter
        ? (c.value < prev.value - 1e-9)
        : (c.value > prev.value + 1e-9);
      if (isBetter) {
        records.singleSeason[c.key] = entry;
        changed = true;
        brokenList.push({
          scope: "singleSeason",
          key: c.key,
          label: c.label,
          prev,
          current: entry
        });
      }
    }
  });

  if (changed) {
    saveMyRecords(records);
  }
  return { brokenList, records };
}

/**
 * 通算13部門の自己歴代レコードを判定・更新する。
 * 既存レコードが存在し、かつ今回上回った部門を brokenList で返却する（シーズン内の重複通知は抑止）。
 * @param {object} playerObj
 * @param {{ includeCurrent?: boolean }} [opts]
 * @returns {{ brokenList: Array<object>, records: object }}
 */
function updateCareerMyRecords(playerObj, { includeCurrent = true } = {}) {
  const records = loadMyRecords();
  if (!playerObj || !playerObj.name) {
    return { brokenList: [], records };
  }
  if (!playerObj._notifiedCareerRecordKeys || typeof playerObj._notifiedCareerRecordKeys !== "object") {
    playerObj._notifiedCareerRecordKeys = {};
  }

  const isP = Boolean(playerObj.isPitcher);
  const c1 = playerObj.career1 || {};
  const addCur = Boolean(
    includeCurrent &&
    !playerObj._inOffseasonWrap &&
    !playerObj.isRetired &&
    ["NPB", "MLB", "KBO", "CPBL"].includes(playerObj.leagueMode)
  );
  const cur1 = addCur ? (playerObj.current1 || {}) : {};

  let warVal = 0;
  if (typeof getCareerWARSummary === "function") {
    const warArg = (!includeCurrent && !playerObj._inOffseasonWrap && !playerObj.isRetired)
      ? { ...playerObj, _inOffseasonWrap: true }
      : playerObj;
    const sumObj = getCareerWARSummary(warArg);
    warVal = sumObj && typeof sumObj.total === "number" ? sumObj.total : 0;
  }

  const totalSalary = playerObj.totalSalary || 0;
  const teamName = (typeof getTeamInfo === "function" && playerObj.teamKey) ? getTeamInfo(playerObj.teamKey).name : "-";
  const leagueMode = playerObj.leagueMode || "NPB";
  const year = playerObj.calendarYear || 2026;
  const age = playerObj.age || 18;
  const playerName = playerObj.name || "不明";
  const posName = playerObj.posName || "-";

  const candidates = [];
  if (!isP) {
    const h = (c1.h || 0) + (cur1.h || 0);
    const hr = (c1.hr || 0) + (cur1.hr || 0);
    const rbi = (c1.rbi || 0) + (cur1.rbi || 0);
    const sb = (c1.sb || 0) + (cur1.sb || 0);
    if (h > 0) candidates.push({ key: "h", label: "通算安打", value: h, display: `${h.toLocaleString()}安打` });
    if (hr > 0) candidates.push({ key: "hr", label: "通算本塁打", value: hr, display: `${hr.toLocaleString()}本` });
    if (rbi > 0) candidates.push({ key: "rbi", label: "通算打点", value: rbi, display: `${rbi.toLocaleString()}打点` });
    if (sb > 0) candidates.push({ key: "sb", label: "通算盗塁", value: sb, display: `${sb.toLocaleString()}盗塁` });
  } else {
    const w = (c1.w || 0) + (cur1.w || 0);
    const sv = (c1.sv || 0) + (cur1.sv || 0);
    const hold = (c1.hld || 0) + (cur1.hld || 0);
    const so = (c1.so || 0) + (cur1.so || 0);
    const ipOuts = (c1.ipOuts || 0) + (cur1.ipOuts || 0);
    if (w > 0) candidates.push({ key: "w", label: "通算勝利", value: w, display: `${w.toLocaleString()}勝` });
    if (sv > 0) candidates.push({ key: "sv", label: "通算セーブ", value: sv, display: `${sv.toLocaleString()}セーブ` });
    if (hold > 0) candidates.push({ key: "hold", label: "通算ホールド", value: hold, display: `${hold.toLocaleString()}ホールド` });
    if (so > 0) candidates.push({ key: "so", label: "通算奪三振", value: so, display: `${so.toLocaleString()}奪三振` });
    if (ipOuts > 0) {
      const ipVal = ipOuts / 3;
      const ipDisp = typeof formatInnings === "function"
        ? `${formatInnings(ipOuts)}回`
        : `${Math.floor(ipOuts / 3)}.${ipOuts % 3}回`;
      candidates.push({ key: "ip", label: "通算投球回", value: ipVal, display: ipDisp });
    }
  }

  const g = (c1.g || 0) + (cur1.g || 0);
  if (g > 0) {
    candidates.push({ key: "g", label: "通算試合出場", value: g, display: `${g.toLocaleString()}試合` });
  }
  const titleCount = playerObj.totalTitles || 0;
  if (titleCount > 0) {
    candidates.push({ key: "titleCount", label: "通算個人タイトル獲得数", value: titleCount, display: `${titleCount.toLocaleString()}個` });
  }

  if (typeof warVal === "number" && Number.isFinite(warVal) && warVal > 0) {
    candidates.push({ key: "war", label: "通算WAR", value: warVal, display: warVal.toFixed(1) });
  }
  if (typeof totalSalary === "number" && Number.isFinite(totalSalary) && totalSalary > 0 && (playerObj.proYear || 0) > 0) {
    const salDisp = `${typeof formatMoney === "function" ? formatMoney(totalSalary) : `${totalSalary}万`}円`;
    candidates.push({ key: "totalSalary", label: "生涯獲得年俸", value: totalSalary, display: salDisp });
  }

  const brokenList = [];
  let changed = false;

  candidates.forEach(c => {
    const prev = records.career[c.key] || null;
    const entry = {
      value: c.value,
      display: c.display,
      playerName,
      posName,
      teamName,
      leagueMode,
      year,
      age
    };
    if (!prev || typeof prev.value !== "number") {
      records.career[c.key] = entry;
      changed = true;
    } else if (c.value > prev.value + 1e-9) {
      records.career[c.key] = entry;
      changed = true;
      if (!playerObj._notifiedCareerRecordKeys[c.key]) {
        playerObj._notifiedCareerRecordKeys[c.key] = true;
        brokenList.push({
          scope: "career",
          key: c.key,
          label: c.label,
          prev,
          current: entry
        });
      }
    }
  });

  if (changed) {
    saveMyRecords(records);
  }
  return { brokenList, records };
}

/**
 * NPB通算・MLB通算成績を実在レジェンド記録目安（LEGEND_RECORD_BENCHMARKS）と照合し、
 * 到達済みステージおよび次の目標までの残り数を返す配列を生成する。
 * @param {object} playerObj
 * @param {{ includeUnplayed?: boolean }} [opts]
 * @returns {Array<object>}
 */
function evaluateLegendRecordProgress(playerObj, { includeUnplayed = false } = {}) {
  if (typeof LEGEND_RECORD_BENCHMARKS === "undefined") return [];
  const p = playerObj || {};
  const isP = Boolean(p.isPitcher);
  const statKeys = isP ? ["w", "sv", "so"] : ["h", "hr", "rbi", "sb"];

  const totals = {
    NPB: { h: 0, hr: 0, rbi: 0, sb: 0, w: 0, sv: 0, so: 0 },
    MLB: { h: 0, hr: 0, rbi: 0, sb: 0, w: 0, sv: 0, so: 0 }
  };
  const hasLeague = {
    NPB: p.leagueMode === "NPB",
    MLB: p.leagueMode === "MLB"
  };

  const isMlbName = (nm) => Boolean(typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m && m.name === nm)) || nm === "MLB";
  const isKboName = (nm) => Boolean(typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(k => k && k.name === nm));
  const isCpblName = (nm) => Boolean(typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(c => c && c.name === nm));

  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(h => {
    if (!h || !h.stats1) return;
    const tn = String(h.teamName || "");
    if (tn.includes("尚武") || tn.includes("兵役") || tn.includes("一般現役兵")) return;
    let lg = h.leagueMode;
    if (!lg) {
      if (isMlbName(tn)) lg = "MLB";
      else if (isKboName(tn)) lg = "KBO";
      else if (isCpblName(tn)) lg = "CPBL";
      else lg = "NPB";
    }
    if (lg !== "NPB" && lg !== "MLB") return;
    hasLeague[lg] = true;
    const s1 = h.stats1;
    statKeys.forEach(k => {
      totals[lg][k] += (s1[k] || 0);
    });
  });

  if (!p._inOffseasonWrap && !p.isRetired && (p.leagueMode === "NPB" || p.leagueMode === "MLB") && p.current1) {
    const lg = p.leagueMode;
    hasLeague[lg] = true;
    statKeys.forEach(k => {
      totals[lg][k] += (p.current1[k] || 0);
    });
  }

  const results = [];
  ["NPB", "MLB"].forEach(lg => {
    if (!includeUnplayed && !hasLeague[lg]) return;
    const bmGroup = LEGEND_RECORD_BENCHMARKS[lg];
    if (!bmGroup) return;

    statKeys.forEach(k => {
      const bm = bmGroup[k];
      if (!bm) return;
      const cur = totals[lg][k] || 0;
      const unit = bm.unit || "";
      let stageLevel = 0;
      let stageText = null;
      let nextTargetType = null;
      let nextTargetValue = null;
      let nextTargetLabel = null;
      let remaining = null;
      let nextGoalText = null;

      if (cur >= bm.first) {
        stageLevel = 3;
        stageText = cur > bm.first
          ? `${lg}歴代1位超え（${bm.firstHolder} ${bm.first}${unit}突破！）`
          : `${lg}歴代1位タイ（${bm.firstHolder} ${bm.first}${unit}に並ぶ！）`;
      } else if (cur >= bm.top5) {
        stageLevel = 2;
        stageText = lg === "MLB" ? `MLB歴代TOP10圏内` : `NPB歴代TOP5圏内`;
        nextTargetType = "first";
        nextTargetValue = bm.first;
        nextTargetLabel = `${lg}歴代1位・${bm.firstHolder}`;
        remaining = bm.first - cur;
        nextGoalText = `歴代1位・${bm.firstHolder}（${bm.first}${unit}）まであと${remaining}`;
      } else if (cur >= bm.top10) {
        stageLevel = 1;
        if (lg === "MLB") {
          stageText = `${bm.top10Label || `MLB ${bm.top10}${unit}クラブ`}到達`;
          nextTargetType = "top5";
          nextTargetValue = bm.top5;
          nextTargetLabel = `MLB歴代TOP10`;
          remaining = bm.top5 - cur;
          nextGoalText = `MLB歴代TOP10（${bm.top5}${unit}）まであと${remaining}`;
        } else {
          stageText = `NPB歴代TOP10圏内`;
          nextTargetType = "top5";
          nextTargetValue = bm.top5;
          nextTargetLabel = `NPB歴代TOP5`;
          remaining = bm.top5 - cur;
          nextGoalText = `NPB歴代TOP5（${bm.top5}${unit}）まであと${remaining}`;
        }
      } else {
        stageLevel = 0;
        nextTargetType = "top10";
        nextTargetValue = bm.top10;
        nextTargetLabel = lg === "MLB" ? (bm.top10Label || `MLB ${bm.top10}${unit}`) : `NPB歴代TOP10`;
        remaining = bm.top10 - cur;
        nextGoalText = `${nextTargetLabel}（${bm.top10}${unit}）まであと${remaining}`;
      }

      results.push({
        league: lg,
        hasPlayed: hasLeague[lg],
        key: k,
        label: bm.label,
        unit,
        current: cur,
        benchmark: bm,
        stageLevel,
        stageText,
        nextTargetType,
        nextTargetValue,
        nextTargetLabel,
        remaining,
        nextGoalText
      });
    });
  });

  return results;
}

/* ============================================================================
 * 周回やりこみコレクション（球団制覇・スタート経路・ポジション別踏破）
 * ============================================================================ */
const REPLAY_DEX_STORAGE_KEY = "baseball_career_sim_replay_dex_v1";

function createEmptyReplayDex() {
  return {
    version: 1,
    teams: {},
    paths: {},
    positions: {},
    updatedAt: null
  };
}

function loadReplayDex() {
  try {
    const raw = localStorage.getItem(REPLAY_DEX_STORAGE_KEY);
    if (!raw) return createEmptyReplayDex();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createEmptyReplayDex();
    const rawTeams = parsed.teams && typeof parsed.teams === "object" ? parsed.teams : {};
    const normalizedTeams = {};
    Object.entries(rawTeams).forEach(([k, prev]) => {
      if (!prev || typeof prev !== "object") return;
      const isChamp = Boolean(prev.champ || prev.wonTitleOrChamp);
      const yrs = Number(prev.yearsCount != null ? prev.yearsCount : (prev.years || 0));
      const bPlayer = prev.bestPlayer || prev.bestPlayerName || prev.lastPlayerName || "";
      const bYear = prev.bestYear != null ? Number(prev.bestYear) : (prev.lastYear != null ? Number(prev.lastYear) : null);
      normalizedTeams[k] = {
        ...prev,
        teamKey: prev.teamKey || k,
        played: Boolean(prev.played),
        champ: isChamp,
        wonTitleOrChamp: isChamp,
        yearsCount: yrs,
        years: yrs,
        bestPlayer: bPlayer,
        bestPlayerName: prev.bestPlayerName || bPlayer,
        bestYear: bYear,
        lastYear: prev.lastYear != null ? Number(prev.lastYear) : bYear
      };
    });
    return {
      version: 1,
      teams: normalizedTeams,
      paths: parsed.paths && typeof parsed.paths === "object" ? parsed.paths : {},
      positions: parsed.positions && typeof parsed.positions === "object" ? parsed.positions : {},
      updatedAt: parsed.updatedAt || null
    };
  } catch (err) {
    console.warn("やりこみコレクション読み込みに失敗しました:", err);
    return createEmptyReplayDex();
  }
}

function saveReplayDex(dex) {
  try {
    const next = dex && typeof dex === "object" ? dex : createEmptyReplayDex();
    next.version = 1;
    next.updatedAt = new Date().toISOString();
    localStorage.setItem(REPLAY_DEX_STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch (err) {
    console.warn("やりこみコレクション保存に失敗しました:", err);
    return false;
  }
}

function clearReplayDex() {
  try {
    localStorage.removeItem(REPLAY_DEX_STORAGE_KEY);
  } catch (err) {
    console.warn("やりこみコレクション削除に失敗しました:", err);
  }
}

function resolveTeamKeyForReplayDex(teamKey, teamName, leagueMode) {
  const rawName = String(teamName || "").trim();
  if (rawName.includes("兵役") || rawName.includes("尚武")) return null;

  const findInMap = (mapObj, mode) => {
    if (!mapObj || typeof mapObj !== "object") return null;
    if (teamKey && mapObj[teamKey]) {
      const t = mapObj[teamKey];
      return { teamKey, teamName: (t && (t.name || t.shortName)) || rawName || teamKey, leagueMode: mode };
    }
    if (rawName) {
      const baseName = rawName.replace(/^【[^】]+】/, "").split("(")[0].trim();
      for (const [k, t] of Object.entries(mapObj)) {
        if (!t) continue;
        if (t.name === rawName || t.name === baseName || t.shortName === baseName) {
          return { teamKey: k, teamName: t.name || t.shortName || k, leagueMode: mode };
        }
      }
      const entriesSorted = Object.entries(mapObj)
        .filter(([, t]) => t && t.name)
        .sort((a, b) => (b[1].name.length || 0) - (a[1].name.length || 0));
      for (const [k, t] of entriesSorted) {
        const legacyHit = Array.isArray(t.legacyNames) && t.legacyNames.some(ln => rawName.includes(ln));
        if (rawName.includes(t.name) || (t.shortName && rawName.includes(t.shortName)) || legacyHit) {
          return { teamKey: k, teamName: t.name || t.shortName || k, leagueMode: mode };
        }
      }
    }
    return null;
  };

  if (leagueMode === "MLB") {
    const res = findInMap(typeof mlbTeamsData !== "undefined" ? mlbTeamsData : null, "MLB");
    if (res) return res;
  } else if (leagueMode === "KBO") {
    const res = findInMap(typeof kboTeamsData !== "undefined" ? kboTeamsData : null, "KBO");
    if (res) return res;
  } else if (leagueMode === "CPBL") {
    const res = findInMap(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null, "CPBL");
    if (res) return res;
  } else if (leagueMode === "NPB_FARM_EXP") {
    const res = findInMap(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : null, "NPB_FARM_EXP");
    if (res) return res;
  } else if (leagueMode === "JP_INDIE") {
    const res = findInMap(typeof indieTeamsData !== "undefined" ? indieTeamsData : null, "JP_INDIE");
    if (res) return res;
  }

  // leagueMode 未指定時は最長一致で他リーグの長い球団名を優先解決
  const fallbackStrict = resolveTeamMetaStrict(teamKey, rawName, leagueMode, rawName);
  if (fallbackStrict) {
    return {
      teamKey: fallbackStrict.teamKey,
      teamName: fallbackStrict.name,
      leagueMode: fallbackStrict.league === "独立L" ? "JP_INDIE" : (fallbackStrict.league === "NPB2軍" ? "NPB_FARM_EXP" : fallbackStrict.league)
    };
  }
  return null;
}

function detectPlayerReplayPathIds(playerObj, amatObj) {
  if (!playerObj) return [];
  const ids = new Set();
  const amat = amatObj || playerObj.amateur || {};
  const bg = String(amat.backgroundHistory || playerObj.backgroundHistory || "");
  const rank = Number(playerObj.draftRank || 0);
  const isIkusei = Boolean(playerObj.wasDraftedIkusei);

  if (isIkusei) {
    ids.add("IKUSEI_START");
  } else if (rank >= 1 && rank <= 3) {
    ids.add("DRAFT_TOP");
  } else if (rank >= 4) {
    ids.add("DRAFT_MID_LOW");
  }

  if (bg.includes("高卒") && !bg.includes("米国高卒")) ids.add("HS_GRAD");
  if (bg.includes("大卒") || bg.includes("米国大学")) ids.add("COLLEGE_GRAD");
  if (bg.includes("社会人")) ids.add("CORPORATE_GRAD");

  if (
    playerObj.hadIndieExperience ||
    playerObj.indieOriginType ||
    bg.includes("独立") ||
    (Array.isArray(playerObj.history) && playerObj.history.some(h => h && h.leagueMode === "JP_INDIE"))
  ) {
    ids.add("JP_INDIE_START");
  }

  if (
    playerObj.wasDraftedViaFarmExp ||
    playerObj.startedInNpbFarmExp ||
    playerObj.leagueMode === "NPB_FARM_EXP" ||
    (Array.isArray(playerObj.history) && playerObj.history.some(h => h && (h.leagueMode === "NPB_FARM_EXP" || h.teamKey === "OISIX" || h.teamKey === "HAYATE")))
  ) {
    ids.add("NPB_FARM_EXP_START");
  }

  if (bg.includes("米国高卒") || bg.includes("MLB直行") || (playerObj.mlbDraftRound || 0) > 0) {
    ids.add("MLB_DIRECT_OR_STUDY");
  }

  if (
    playerObj.taiwanDirectNpbOrigin ||
    playerObj.kboDraftOrigin ||
    bg.includes("KBO") ||
    bg.includes("CPBL") ||
    bg.includes("台湾") ||
    bg.includes("韓国") ||
    ["KBO", "CPBL"].includes(playerObj.originLeagueMode) ||
    ["KBO", "CPBL"].includes(playerObj.leagueMode)
  ) {
    ids.add("ASIAN_ROUTE");
  }

  return Array.from(ids);
}

function detectPlayerReplayPositionIds(playerObj) {
  if (!playerObj) return [];
  const ids = new Set();
  const isP = Boolean(playerObj.isPitcher || ["SP", "RP", "CP"].includes(playerObj.posKey));

  if (isP) {
    const mainRole = ["SP", "RP", "CP"].includes(playerObj.pitcherRole)
      ? playerObj.pitcherRole
      : (["SP", "RP", "CP"].includes(playerObj.posKey) ? playerObj.posKey : "SP");
    ids.add(mainRole);
    if (Array.isArray(playerObj.history)) {
      playerObj.history.forEach(h => {
        if (!h) return;
        const r = h.pitcherRole || h.posKey;
        if (["SP", "RP", "CP"].includes(r)) ids.add(r);
      });
    }
    const c1 = playerObj.career1 || playerObj.careerStats1 || {};
    if ((c1.sv || 0) >= 10) ids.add("CP");
    if ((c1.hld || 0) >= 10) ids.add("RP");
    if ((c1.gs || 0) >= 5) ids.add("SP");
  } else {
    const validBatPos = ["C", "1B", "2B", "3B", "SS", "OF", "DH"];
    if (validBatPos.includes(playerObj.posKey)) ids.add(playerObj.posKey);
    if (Array.isArray(playerObj.subPositions)) {
      playerObj.subPositions.forEach(p => { if (validBatPos.includes(p)) ids.add(p); });
    } else if (playerObj.subPositions && typeof playerObj.subPositions === "object") {
      Object.keys(playerObj.subPositions).forEach(p => {
        if (validBatPos.includes(p) && playerObj.subPositions[p]) ids.add(p);
      });
    }
    if (Array.isArray(playerObj.history)) {
      playerObj.history.forEach(h => {
        if (h && validBatPos.includes(h.posKey)) ids.add(h.posKey);
      });
    }
  }

  return Array.from(ids);
}

function formatReplayTeamSeasonSummary(statsObj, isPitcher) {
  if (!statsObj || typeof statsObj !== "object") return { text: "", score: 0 };
  const g = Number(statsObj.g || 0);
  if (g <= 0) return { text: "", score: 0 };
  if (isPitcher) {
    const w = Number(statsObj.w || 0);
    const l = Number(statsObj.l || 0);
    const sv = Number(statsObj.sv || 0);
    const hld = Number(statsObj.hld || 0);
    const ip = statsObj.ipOuts != null ? Number(statsObj.ipOuts) / 3 : Number(statsObj.ip || 0);
    const er = Number(statsObj.er || 0);
    const era = ip > 0 ? ((er * 9) / ip).toFixed(2) : "-";
    const parts = [`${w}勝${l}敗`];
    if (hld > 0) parts.push(`${hld}H`);
    if (sv > 0) parts.push(`${sv}S`);
    if (ip > 0) parts.push(`防${era}`);
    const score = w * 12 + sv * 7 + hld * 4 + ip * 0.5 + g;
    return { text: parts.join(" "), score };
  }
  const ab = Number(statsObj.ab || 0);
  const h = Number(statsObj.h || 0);
  const hr = Number(statsObj.hr || 0);
  const rbi = Number(statsObj.rbi || 0);
  const avg = ab > 0 ? (h / ab).toFixed(3).replace(/^0/, "") : ".---";
  const text = `${avg} ${hr}本 ${rbi}点`;
  const score = h + hr * 16 + rbi * 2 + g * 0.5;
  return { text, score };
}

function isReplayOfficialSeasonPlayed(statsObj, leagueMode) {
  if (!statsObj || typeof statsObj !== "object") return false;
  return Number(statsObj.g || 0) > 0;
}

function isReplayPsChampByLeague(stageLabel, teamRank, leagueMode) {
  const lbl = String(stageLabel || "");
  if (leagueMode === "MLB") {
    return /WS制覇|WS準優勝|AL優勝|NL優勝|LCS制覇/.test(lbl);
  }
  if (leagueMode === "KBO") {
    return /韓国S制覇|KBO優勝|リーグ優勝/.test(lbl) || teamRank === 1;
  }
  if (leagueMode === "CPBL") {
    return /台湾S制覇|CPBL優勝|リーグ優勝|半期優勝/.test(lbl) || teamRank === 1;
  }
  if (leagueMode === "JP_INDIE") {
    return (/優勝|GCS制覇|独立L日本一/.test(lbl) && !/敗退/.test(lbl)) || teamRank === 1;
  }
  return (/日本一|日本S制覇|セ優勝|パ優勝|リーグ優勝/.test(lbl) && !/敗退/.test(lbl)) || teamRank === 1;
}

function updateReplayDexFromPlayer(playerObj, ctx = {}) {
  if (!playerObj || !playerObj.name) return null;
  const dex = loadReplayDex();

  if (!playerObj._replayRunId) {
    playerObj._replayRunId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  const runId = String(playerObj._replayRunId);
  const isP = Boolean(playerObj.isPitcher || ["SP", "RP", "CP"].includes(playerObj.posKey));
  const c1 = playerObj.career1 || playerObj.careerStats1 || {};
  const cur1 = playerObj.current1 || {};
  const curModeCheck = ctx.leagueMode || playerObj.leagueMode || "";
  const isRealProMode = !["JP_INDIE", "NPB_FARM_EXP"].includes(curModeCheck);
  const totalChamps =
    (playerObj.leagueChampions || 0) +
    (playerObj.japanChampions || 0) +
    (playerObj.wsChampions || 0) +
    (playerObj.kboChampions || 0) +
    (playerObj.cpblChampions || 0) +
    (playerObj.indieChampions || 0);
  const isOfficialTitleEntry = (t) => typeof isOfficialSeasonTitleName === "function"
    ? isOfficialSeasonTitleName(t)
    : (() => {
        const nm = typeof t === "string" ? t : (t && typeof t.name === "string" ? t.name : "");
        return Boolean(nm) && !nm.includes("月間MVP") && !nm.startsWith("兵役完了") && !nm.startsWith("2軍");
      })();
  const officialCtxSeasonTitles = Array.isArray(ctx.seasonTitles) ? ctx.seasonTitles.filter(isOfficialTitleEntry) : [];
  const hasAnyFirstTeam = (c1.g || 0) > 0 || (isRealProMode && (cur1.g || 0) > 0) || Boolean(ctx.firstTeamPlayed);
  const hasAnyTitle = (playerObj.totalTitles || 0) > 0 || officialCtxSeasonTitles.length > 0;
  const hasAnyChamp = totalChamps > 0 || Boolean(ctx.wonChamp);

  // 1) 球団×年度ごとの制覇・出場マップを構築（途中移籍の前球団へ誤ってchamp付与しない）
  const champTeamYearKeys = new Set();
  const psPlayedTeamYearKeys = new Set();
  const psSummaryByTeamYear = {};
  const titleYears = new Set();

  if (Array.isArray(playerObj.psHistory)) {
    playerObj.psHistory.forEach(ps => {
      if (!ps) return;
      const y = Number(ps.year || 0);
      const psMode = ps.leagueMode || "NPB";
      const psResolved = resolveTeamKeyForReplayDex(ps.teamKey, ps.teamName, psMode);
      if (!y || !psResolved) return;
      const tyKey = `${y}:${psResolved.teamKey}`;
      const psPlayed = Boolean(ps.stats && (ps.stats.g || 0) > 0);
      if (psPlayed) {
        psPlayedTeamYearKeys.add(tyKey);
        psSummaryByTeamYear[tyKey] = ps.stats;
      }
      if (psPlayed && isReplayPsChampByLeague(ps.stageLabel, ps.teamRank, psResolved.leagueMode)) {
        champTeamYearKeys.add(tyKey);
      }
    });
  }
  if (Array.isArray(playerObj.history)) {
    playerObj.history.forEach(h => {
      if (!h) return;
      const y = Number(h.year || h.calendarYear || h.proYear || 0);
      const officialHistTitles = Array.isArray(h.titles) ? h.titles.filter(isOfficialTitleEntry) : [];
      if (officialHistTitles.length > 0 && y) {
        titleYears.add(y);
      }
      if (h.isMidSeasonStint) return;
      const resolved = resolveTeamKeyForReplayDex(h.teamKey, h.teamName, h.leagueMode);
      if (!resolved || !y) return;
      const tyKey = `${y}:${resolved.teamKey}`;
      const playedOfficial = resolved.leagueMode === "NPB_FARM_EXP"
        ? Number((h.stats2 && h.stats2.g) || (h.statsFarm && h.statsFarm.g) || 0) > 0
        : Number((h.stats1 && h.stats1.g) || 0) > 0;
      if (!playedOfficial) return;
      const isLgRankChamp = h.teamRank === 1 && resolved.leagueMode !== "MLB";
      if (isLgRankChamp || h.wonChamp || h.wonLeagueChamp || h.wonJapanChamp || h.wonWsChamp || h.wonMlbPennant || h.wonKboChamp || h.wonCpblChamp) {
        champTeamYearKeys.add(tyKey);
      }
    });
  }
  if (ctx.wonChamp && ctx.year) {
    const ctxResolved = resolveTeamKeyForReplayDex(
      ctx.teamKey || playerObj.teamKey || playerObj.indieTeamKey,
      ctx.teamName || playerObj.teamName || playerObj.indieTeamName,
      ctx.leagueMode || playerObj.leagueMode
    );
    if (ctxResolved) {
      champTeamYearKeys.add(`${Number(ctx.year)}:${ctxResolved.teamKey}`);
    }
  }
  if (officialCtxSeasonTitles.length > 0 && ctx.year) {
    titleYears.add(Number(ctx.year));
  }

  // helper: 球団レコード更新（公式戦出場実績がある場合にplayed=true、既存獲得状態は常に保持）
  const recordTeamStint = (resolved, yearNum, statsObj, isChampThisStint, isPersonalTitleThisStint, hasOfficialPlayed) => {
    if (!resolved || !resolved.teamKey) return;
    if (!hasOfficialPlayed) return;

    const existing = dex.teams[resolved.teamKey];
    const prev = existing ? { ...existing } : {
      teamKey: resolved.teamKey,
      teamName: resolved.teamName,
      leagueMode: resolved.leagueMode,
      played: false,
      champ: false,
      wonTitleOrChamp: false,
      wonPersonalTitle: false,
      yearsCount: 0,
      years: 0,
      championshipsCount: 0,
      bestSummary: "",
      bestScore: -1,
      bestPlayer: playerObj.name,
      bestPlayerName: playerObj.name,
      bestYear: yearNum || null,
      lastPlayerName: playerObj.name,
      lastYear: yearNum || null,
      _seenSeasons: {},
      _champSeasons: {}
    };
    prev.teamName = resolved.teamName || prev.teamName;
    prev.leagueMode = resolved.leagueMode || prev.leagueMode;
    prev.played = Boolean(prev.played || hasOfficialPlayed);
    prev.lastPlayerName = playerObj.name;
    if (yearNum) prev.lastYear = Math.max(Number(prev.lastYear || 0), yearNum);

    if (!prev._seenSeasons || typeof prev._seenSeasons !== "object") prev._seenSeasons = {};
    if (!prev._champSeasons || typeof prev._champSeasons !== "object") prev._champSeasons = {};

    const token = yearNum ? `${runId}:${yearNum}` : `${runId}:cur_${playerObj.proYear || 1}`;
    prev._seenSeasons[token] = true;
    const totalYrs = Object.keys(prev._seenSeasons).length;
    prev.yearsCount = Math.max(Number(prev.yearsCount || 0), totalYrs);
    prev.years = prev.yearsCount;

    if (isChampThisStint) {
      prev.champ = true;
      prev.wonTitleOrChamp = true;
      prev._champSeasons[token] = true;
      prev.championshipsCount = Math.max(Number(prev.championshipsCount || 0), Object.keys(prev._champSeasons).length);
    } else {
      const keepChamp = Boolean(prev.champ || prev.wonTitleOrChamp);
      prev.champ = keepChamp;
      prev.wonTitleOrChamp = keepChamp;
    }
    if (isPersonalTitleThisStint) {
      prev.wonPersonalTitle = true;
    }

    const sum = formatReplayTeamSeasonSummary(statsObj, isP);
    const weightedScore = (sum.score || 0) + (isChampThisStint ? 350 : 0);
    if ((sum.text || isChampThisStint) && weightedScore >= (prev.bestScore || -1)) {
      prev.bestScore = weightedScore;
      if (sum.text) prev.bestSummary = sum.text;
      prev.bestPlayer = playerObj.name;
      prev.bestPlayerName = playerObj.name;
      if (yearNum) prev.bestYear = yearNum;
    } else if (!prev.bestPlayer && !prev.bestPlayerName) {
      prev.bestPlayer = playerObj.name;
      prev.bestPlayerName = playerObj.name;
      if (yearNum) prev.bestYear = yearNum;
    }
    dex.teams[resolved.teamKey] = prev;
  };

  // historyから過去シーズンを反映
  if (Array.isArray(playerObj.history)) {
    playerObj.history.forEach(h => {
      if (!h) return;
      const resolved = resolveTeamKeyForReplayDex(h.teamKey, h.teamName, h.leagueMode);
      if (!resolved) return;
      const y = Number(h.year || h.calendarYear || h.proYear || 0);
      const tyKey = y ? `${y}:${resolved.teamKey}` : "";
      const officialSt = resolved.leagueMode === "NPB_FARM_EXP"
        ? ((h.stats2 && (h.stats2.g || 0) > 0) ? h.stats2 : (h.statsFarm || null))
        : (h.stats1 || h.statsIndie || null);
      const hasPsPlayed = Boolean(tyKey && psPlayedTeamYearKeys.has(tyKey));
      const hasOfficialPlayed = isReplayOfficialSeasonPlayed(officialSt, resolved.leagueMode);
      const stForSummary = hasOfficialPlayed
        ? officialSt
        : (tyKey && psSummaryByTeamYear[tyKey] ? psSummaryByTeamYear[tyKey] : officialSt);
      const isChamp = Boolean(
        hasOfficialPlayed &&
        !h.isMidSeasonStint &&
        ((tyKey && champTeamYearKeys.has(tyKey)) || (h.teamRank === 1 && resolved.leagueMode !== "MLB") || h.wonChamp || h.wonLeagueChamp || h.wonJapanChamp || h.wonWsChamp || h.wonMlbPennant || h.wonKboChamp || h.wonCpblChamp)
      );
      const officialHistTitlesForStint = Array.isArray(h.titles) ? h.titles.filter(isOfficialTitleEntry) : [];
      const isTitle = Boolean(hasOfficialPlayed && ((y && titleYears.has(y)) || officialHistTitlesForStint.length > 0));
      recordTeamStint(resolved, y, stForSummary, isChamp, isTitle, hasOfficialPlayed);
    });
  }

  // amateurRecordsから日本独立リーグの出場・制覇履歴を反映
  if (Array.isArray(playerObj.amateurRecords)) {
    playerObj.amateurRecords.forEach(rec => {
      if (!rec || !String(rec.category || "").startsWith("日本独立L")) return;
      const resolvedInd = resolveTeamKeyForReplayDex(null, rec.teamLabel, "JP_INDIE");
      if (!resolvedInd) return;
      const yrMatch = String(rec.yearLabel || "").match(/(\d{4})年/);
      const yInd = yrMatch ? Number(yrMatch[1]) : 0;
      const gInd = Number(rec.g || 0);
      if (gInd <= 0) return;
      const titlesArr = Array.isArray(rec.titles) ? rec.titles : [];
      const officialIndTitles = titlesArr.filter(isOfficialTitleEntry);
      const isIndChamp = titlesArr.some(t => /優勝|GCS制覇|独立L日本一/.test(String(t || ""))) ||
        Boolean(yInd && champTeamYearKeys.has(`${yInd}:${resolvedInd.teamKey}`));
      const isIndTitle = officialIndTitles.length > 0;
      const indSummaryObj = isP
        ? { g: gInd, w: rec.w || 0, l: rec.l || 0, sv: rec.sv || 0, hld: rec.hld || 0, ipOuts: rec.ipOuts || 0, er: Math.round(((parseFloat(rec.era) || 0) * ((rec.ipOuts || 0) / 3)) / 9) }
        : { g: gInd, ab: rec.ab || gInd, h: rec.h || 0, hr: rec.hr || 0, rbi: rec.rbi || 0 };
      recordTeamStint(resolvedInd, yInd, indSummaryObj, isIndChamp, isIndTitle, true);
    });
  }

  // 現在在籍球団を反映（公式戦出場実績があるときのみplayed=true）
  const curTeamKey = ctx.teamKey || playerObj.teamKey || playerObj.indieTeamKey || null;
  const curTeamName = ctx.teamName || playerObj.teamName || playerObj.indieTeamName || "";
  const curMode = ctx.leagueMode || playerObj.leagueMode || "";
  const curResolved = resolveTeamKeyForReplayDex(curTeamKey, curTeamName, curMode);
  if (curResolved) {
    const curYear = Number(ctx.year || playerObj.calendarYear || playerObj.proYear || 0);
    const tyKey = curYear ? `${curYear}:${curResolved.teamKey}` : "";
    let curOfficialStats = null;
    if (curResolved.leagueMode === "NPB_FARM_EXP") {
      curOfficialStats = (playerObj.current2 && (playerObj.current2.g || 0) > 0) ? playerObj.current2 : (playerObj.statsFarm || null);
    } else if (curResolved.leagueMode === "JP_INDIE") {
      curOfficialStats = (playerObj.current1 && (playerObj.current1.g || 0) > 0) ? playerObj.current1 : (playerObj.statsIndie || null);
    } else {
      curOfficialStats = (playerObj.current1 && (playerObj.current1.g || 0) > 0) ? playerObj.current1 : null;
    }
    const curOfficialPlayed = Boolean(
      ctx.officialPlayed ||
      ctx.firstTeamPlayed ||
      isReplayOfficialSeasonPlayed(curOfficialStats, curResolved.leagueMode)
    );
    const curChamp = Boolean(
      curOfficialPlayed && (
        ctx.wonChamp ||
        (tyKey && champTeamYearKeys.has(tyKey)) ||
        (ctx.teamRank === 1 && curResolved.leagueMode !== "MLB")
      )
    );
    const curTitle = Boolean(curOfficialPlayed && (officialCtxSeasonTitles.length > 0 || (curYear && titleYears.has(curYear))));
    recordTeamStint(curResolved, curYear, curOfficialStats, curChamp, curTitle, curOfficialPlayed);
  }

  // 2) スタート経路踏破を更新
  const pathIds = detectPlayerReplayPathIds(playerObj, ctx.amateur || (typeof amateur !== "undefined" ? amateur : null));
  const pathDefsMap = {};
  if (typeof REPLAY_PATH_DEFS !== "undefined") {
    REPLAY_PATH_DEFS.forEach(d => { pathDefsMap[d.id] = d; });
  }
  const careerSummary = formatReplayTeamSeasonSummary((c1.g || 0) > 0 ? c1 : cur1, isP);
  pathIds.forEach(pid => {
    const def = pathDefsMap[pid] || { id: pid, label: pid };
    const prev = dex.paths[pid] || {
      pathId: pid,
      label: def.label,
      cleared: true,
      firstTeamPlayed: false,
      wonTitle: false,
      wonChamp: false,
      runsCount: 0,
      bestPlayerName: playerObj.name,
      bestScore: -1,
      _runIds: {}
    };
    prev.label = def.label || prev.label;
    prev.cleared = true;
    if (hasAnyFirstTeam) prev.firstTeamPlayed = true;
    if (hasAnyTitle) prev.wonTitle = true;
    if (hasAnyChamp) prev.wonChamp = true;
    if (!prev._runIds || typeof prev._runIds !== "object") prev._runIds = {};
    prev._runIds[runId] = true;
    prev.runsCount = Object.keys(prev._runIds).length;
    if (careerSummary.score >= (prev.bestScore || -1)) {
      prev.bestScore = careerSummary.score;
      prev.bestPlayerName = playerObj.name;
    }
    dex.paths[pid] = prev;
  });

  // 3) ポジション・投手役割踏破を更新
  const posIds = detectPlayerReplayPositionIds(playerObj);
  const posDefsMap = {};
  if (typeof REPLAY_POSITION_DEFS !== "undefined") {
    REPLAY_POSITION_DEFS.forEach(d => { posDefsMap[d.id] = d; });
  }
  const primaryPosId = isP
    ? (["SP", "RP", "CP"].includes(playerObj.pitcherRole) ? playerObj.pitcherRole : (["SP", "RP", "CP"].includes(playerObj.posKey) ? playerObj.posKey : "SP"))
    : playerObj.posKey;

  posIds.forEach(posId => {
    const def = posDefsMap[posId];
    if (!def) return;
    const prev = dex.positions[posId] || {
      posId,
      label: def.label,
      roleType: def.roleType,
      firstTeamPlayed: false,
      wonTitle: false,
      wonChamp: false,
      runsCount: 0,
      bestPlayerName: playerObj.name,
      bestScore: -1,
      _runIds: {}
    };
    prev.label = def.label;
    prev.roleType = def.roleType;
    if (hasAnyFirstTeam) prev.firstTeamPlayed = true;
    if (posId === primaryPosId && hasAnyTitle) prev.wonTitle = true;
    if (posId === primaryPosId && hasAnyChamp) prev.wonChamp = true;
    if (!prev._runIds || typeof prev._runIds !== "object") prev._runIds = {};
    prev._runIds[runId] = true;
    prev.runsCount = Object.keys(prev._runIds).length;
    if (posId === primaryPosId && careerSummary.score >= (prev.bestScore || -1)) {
      prev.bestScore = careerSummary.score;
      prev.bestPlayerName = playerObj.name;
    }
    dex.positions[posId] = prev;
  });

  saveReplayDex(dex);
  return dex;
}

function getReplayDexSummaryStats(dexInput) {
  const dex = dexInput || loadReplayDex();
  const groups = typeof getReplayTeamGroups === "function" ? getReplayTeamGroups() : [];
  const byLeague = {};
  let totalTeams = 0;
  let playedTeamsCount = 0;
  let champTeamsCount = 0;

  groups.forEach(g => {
    let gPlayed = 0;
    let gChamp = 0;
    const gTotal = g.teams.length;
    g.teams.forEach(t => {
      const rec = dex.teams && dex.teams[t.teamKey];
      if (rec && rec.played) {
        gPlayed++;
        if (rec.champ || rec.wonTitleOrChamp) gChamp++;
      }
    });
    byLeague[g.id] = { id: g.id, label: g.label, total: gTotal, played: gPlayed, champ: gChamp };
    totalTeams += gTotal;
    playedTeamsCount += gPlayed;
    champTeamsCount += gChamp;
  });

  const pathDefs = typeof REPLAY_PATH_DEFS !== "undefined" ? REPLAY_PATH_DEFS : [];
  let clearedPathsCount = 0;
  let champPathsCount = 0;
  pathDefs.forEach(d => {
    const rec = dex.paths && dex.paths[d.id];
    if (rec && rec.cleared) {
      clearedPathsCount++;
      if (rec.wonChamp) champPathsCount++;
    }
  });

  const posDefs = typeof REPLAY_POSITION_DEFS !== "undefined" ? REPLAY_POSITION_DEFS : [];
  let playedPositionsCount = 0;
  let titlePositionsCount = 0;
  let champPositionsCount = 0;
  posDefs.forEach(d => {
    const rec = dex.positions && dex.positions[d.id];
    if (rec && rec.firstTeamPlayed) playedPositionsCount++;
    if (rec && rec.wonTitle) titlePositionsCount++;
    if (rec && rec.wonChamp) champPositionsCount++;
  });

  return {
    totalTeams,
    playedTeamsCount,
    champTeamsCount,
    byLeague,
    totalPaths: pathDefs.length,
    clearedPathsCount,
    champPathsCount,
    totalPositions: posDefs.length,
    playedPositionsCount,
    titlePositionsCount,
    champPositionsCount
  };
}

/* ============================================================================
 * NPB12球団 制覇コレクション（周回引き継ぎ永続管理）
 * ============================================================================ */
const NPB12_MASTERY_STORAGE_KEY = "baseball_career_sim_npb12_mastery_v1";

function createEmptyNpb12TeamRecord(teamKey) {
  return {
    teamKey,
    played: false,
    champ: false,
    leagueChampCount: 0,
    japanSeriesChampCount: 0,
    years: 0,
    bestPlayer: "",
    bestYear: null,
    bestNote: "",
    _seenSeasons: {},
    _leagueChampSeasons: {},
    _japanChampSeasons: {},
    _bestScore: -1
  };
}

function createEmptyNpb12Mastery() {
  const masterList = typeof NPB12_TEAMS_MASTER !== "undefined" ? NPB12_TEAMS_MASTER : [];
  const teams = {};
  masterList.forEach(item => {
    teams[item.teamKey] = createEmptyNpb12TeamRecord(item.teamKey);
  });
  return {
    version: 1,
    teams,
    updatedAt: null
  };
}

function loadNpb12Mastery() {
  const base = createEmptyNpb12Mastery();
  try {
    const raw = localStorage.getItem(NPB12_MASTERY_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return base;
    const srcTeams = parsed.teams && typeof parsed.teams === "object" ? parsed.teams : {};
    Object.keys(base.teams).forEach(k => {
      if (srcTeams[k] && typeof srcTeams[k] === "object") {
        const prev = srcTeams[k];
        base.teams[k] = {
          ...createEmptyNpb12TeamRecord(k),
          ...prev,
          teamKey: k,
          played: Boolean(prev.played),
          champ: Boolean(prev.champ),
          leagueChampCount: Number(prev.leagueChampCount || 0),
          japanSeriesChampCount: Number(prev.japanSeriesChampCount || 0),
          years: Number(prev.years || 0),
          bestPlayer: String(prev.bestPlayer || ""),
          bestYear: prev.bestYear != null ? Number(prev.bestYear) : null,
          bestNote: String(prev.bestNote || ""),
          _seenSeasons: prev._seenSeasons && typeof prev._seenSeasons === "object" ? prev._seenSeasons : {},
          _leagueChampSeasons: prev._leagueChampSeasons && typeof prev._leagueChampSeasons === "object" ? prev._leagueChampSeasons : {},
          _japanChampSeasons: prev._japanChampSeasons && typeof prev._japanChampSeasons === "object" ? prev._japanChampSeasons : {},
          _bestScore: typeof prev._bestScore === "number" ? prev._bestScore : -1
        };
      }
    });
    base.updatedAt = parsed.updatedAt || null;
    return base;
  } catch (err) {
    console.warn("NPB12球団制覇データの読み込みに失敗しました:", err);
    return base;
  }
}

function saveNpb12Mastery(data) {
  try {
    const next = data && typeof data === "object" ? data : createEmptyNpb12Mastery();
    next.version = 1;
    next.updatedAt = new Date().toISOString();
    localStorage.setItem(NPB12_MASTERY_STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch (err) {
    console.warn("NPB12球団制覇データの保存に失敗しました:", err);
    return false;
  }
}

function clearNpb12Mastery() {
  try {
    localStorage.removeItem(NPB12_MASTERY_STORAGE_KEY);
  } catch (err) {
    console.warn("NPB12球団制覇データの削除に失敗しました:", err);
  }
}

function resolveNpb12TeamKey(teamKey, teamName, leagueMode) {
  if (leagueMode && leagueMode !== "NPB") return null;
  const rawName = String(teamName || "").trim();
  if (
    rawName.includes("兵役") ||
    rawName.includes("尚武") ||
    rawName.includes("NPB2軍") ||
    rawName.includes("オイシックス") ||
    rawName.includes("ハヤテ") ||
    rawName.includes("独立")
  ) {
    return null;
  }
  const masterList = typeof NPB12_TEAMS_MASTER !== "undefined" ? NPB12_TEAMS_MASTER : [];
  if (teamKey && masterList.some(t => t.teamKey === teamKey)) {
    return teamKey;
  }
  if (rawName) {
    const baseName = rawName.replace(/^【[^】]+】/, "").split("(")[0].trim();
    const matchedExact = masterList.find(t =>
      t.name === rawName ||
      t.name === baseName ||
      t.shortName === rawName ||
      t.shortName === baseName
    );
    if (matchedExact) return matchedExact.teamKey;
    if (!/モンキーズ|ジャイアンツ|イーグルス|タイガース|ライオンズ|ガーディアンズ|ホークス|ブレーブス/.test(rawName)) {
      const matchedSub = masterList.find(t => rawName.includes(t.shortName) || rawName.includes(t.name));
      if (matchedSub) return matchedSub.teamKey;
    }
  }
  return null;
}

function updateNpb12MasteryFromPlayer(playerObj, ctx = {}) {
  if (!playerObj || !playerObj.name) return null;
  const data = loadNpb12Mastery();

  if (!playerObj._replayRunId) {
    playerObj._replayRunId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  const runId = String(playerObj._replayRunId);
  const isP = Boolean(playerObj.isPitcher || ["SP", "RP", "CP"].includes(playerObj.posKey));

  // NPBポストシーズン履歴から日本一／リーグ優勝の「年度:球団」を特定（途中移籍の旧球団へ波及させない）
  const japanChampTeamYears = new Set();
  const leagueChampTeamYears = new Set();
  if (Array.isArray(playerObj.psHistory)) {
    playerObj.psHistory.forEach(ps => {
      if (!ps || (ps.leagueMode && ps.leagueMode !== "NPB")) return;
      const y = Number(ps.year || 0);
      const tKey = resolveNpb12TeamKey(ps.teamKey, ps.teamName, "NPB");
      if (!y || !tKey) return;
      const tyKey = `${y}:${tKey}`;
      const lbl = String(ps.stageLabel || "");
      if ((lbl.includes("日本一") || lbl.includes("日本S制覇")) && !lbl.includes("敗退")) {
        japanChampTeamYears.add(tyKey);
      }
      if (ps.teamRank === 1 || /リーグ優勝|セ優勝|パ優勝/.test(lbl)) {
        leagueChampTeamYears.add(tyKey);
      }
    });
  }
  if (Array.isArray(playerObj.history)) {
    playerObj.history.forEach(h => {
      if (!h || (h.leagueMode && h.leagueMode !== "NPB")) return;
      const y = Number(h.year || h.calendarYear || h.proYear || 0);
      const tKey = resolveNpb12TeamKey(h.teamKey, h.teamName, "NPB");
      if (!y || !tKey) return;
      const tyKey = `${y}:${tKey}`;
      if (h.teamRank === 1 || h.wonLeagueChamp) leagueChampTeamYears.add(tyKey);
      if (h.wonJapanChamp) {
        japanChampTeamYears.add(tyKey);
      }
    });
  }
  if (ctx.year && (!ctx.leagueMode || ctx.leagueMode === "NPB")) {
    const cy = Number(ctx.year);
    const ctxKey = resolveNpb12TeamKey(ctx.teamKey || playerObj.teamKey, ctx.teamName || playerObj.teamName, "NPB");
    if (cy && ctxKey) {
      const tyKey = `${cy}:${ctxKey}`;
      if (ctx.teamRank === 1 || ctx.wonLeagueChamp) leagueChampTeamYears.add(tyKey);
      if (ctx.wonJapanChamp) {
        japanChampTeamYears.add(tyKey);
      }
    }
  }

  let updated = false;
  const applyTeamSeason = (tKey, yearNum, stats1Obj, isLeagueChamp, isJapanChamp, hasPlayedGameOrActive) => {
    if (!tKey || !data.teams[tKey]) return;
    if (!hasPlayedGameOrActive) return;

    const rec = data.teams[tKey];
    rec.played = true;
    updated = true;

    const token = yearNum ? `${runId}:${yearNum}` : `${runId}:y_${playerObj.proYear || 1}`;
    if (!rec._seenSeasons || typeof rec._seenSeasons !== "object") rec._seenSeasons = {};
    rec._seenSeasons[token] = true;
    rec.years = Object.keys(rec._seenSeasons).length;

    if (isLeagueChamp || isJapanChamp) {
      rec.champ = true;
    }
    if (isLeagueChamp) {
      if (!rec._leagueChampSeasons || typeof rec._leagueChampSeasons !== "object") rec._leagueChampSeasons = {};
      rec._leagueChampSeasons[token] = true;
      rec.leagueChampCount = Object.keys(rec._leagueChampSeasons).length;
    }
    if (isJapanChamp) {
      if (!rec._japanChampSeasons || typeof rec._japanChampSeasons !== "object") rec._japanChampSeasons = {};
      rec._japanChampSeasons[token] = true;
      rec.japanSeriesChampCount = Object.keys(rec._japanChampSeasons).length;
    }

    const g1 = stats1Obj ? Number(stats1Obj.g || 0) : 0;
    const sum = formatReplayTeamSeasonSummary(stats1Obj, isP);
    const rankWeight = sum.score + (isJapanChamp ? 400 : 0) + (isLeagueChamp ? 180 : 0) + (g1 > 0 ? 25 : 0);

    if (rankWeight > (rec._bestScore || -1) || !rec.bestPlayer) {
      rec._bestScore = rankWeight;
      rec.bestPlayer = String(playerObj.name);
      if (yearNum) rec.bestYear = Number(yearNum);
      const badgeParts = [];
      if (isJapanChamp) badgeParts.push("日本一");
      else if (isLeagueChamp) badgeParts.push("リーグ優勝");
      if (sum.text) badgeParts.push(sum.text);
      else if (g1 > 0) badgeParts.push(`1軍${g1}試合`);
      else badgeParts.push("在籍");
      rec.bestNote = badgeParts.join("・");
    }
  };

  // 1) 過去履歴 (player.history) から NPB12球団を反映（1軍公式戦出場 stats1.g > 0 基準）
  if (Array.isArray(playerObj.history)) {
    playerObj.history.forEach(h => {
      if (!h) return;
      const mode = h.leagueMode || "NPB";
      const tKey = resolveNpb12TeamKey(h.teamKey, h.teamName, mode);
      if (!tKey) return;
      const y = Number(h.year || h.calendarYear || h.proYear || 0);
      const tyKey = y ? `${y}:${tKey}` : "";
      const st1 = h.stats1 || null;
      const hasFirstTeamPlayed = Boolean(st1 && Number(st1.g || 0) > 0);
      const isLgC = Boolean((tyKey && leagueChampTeamYears.has(tyKey)) || h.teamRank === 1 || h.wonLeagueChamp);
      const isJpC = Boolean((tyKey && japanChampTeamYears.has(tyKey)) || h.wonJapanChamp);
      applyTeamSeason(tKey, y, st1, isLgC, isJpC, hasFirstTeamPlayed);
    });
  }

  // 2) 現在在籍・コンテキストから NPB12球団を反映（1軍公式戦出場 stats1.g > 0 基準）
  const curMode = ctx.leagueMode || playerObj.leagueMode || "";
  if (curMode === "NPB") {
    const curKey = resolveNpb12TeamKey(ctx.teamKey || playerObj.teamKey, ctx.teamName || playerObj.teamName, "NPB");
    if (curKey) {
      const cy = Number(ctx.year || playerObj.calendarYear || 0);
      const tyKey = cy ? `${cy}:${curKey}` : "";
      const curSt1 = (!playerObj._inOffseasonWrap && playerObj.current1 && Number(playerObj.current1.g || 0) > 0) ? playerObj.current1 : null;
      const isCurLg = Boolean(ctx.wonLeagueChamp || ctx.teamRank === 1 || (tyKey && leagueChampTeamYears.has(tyKey)));
      const isCurJp = Boolean(ctx.wonJapanChamp || (tyKey && japanChampTeamYears.has(tyKey)));
      const hasCurFirstTeamPlayed = Boolean(curSt1 || ctx.officialPlayed || ctx.firstTeamPlayed);
      applyTeamSeason(curKey, cy, curSt1, isCurLg, isCurJp, hasCurFirstTeamPlayed);
    }
  }

  if (updated) {
    saveNpb12Mastery(data);
  }
  return data;
}

function getNpb12MasterySummary(dataInput) {
  const data = dataInput || loadNpb12Mastery();
  const masterList = typeof NPB12_TEAMS_MASTER !== "undefined" ? NPB12_TEAMS_MASTER : [];
  let playedCount = 0;
  let champCount = 0;
  let centralPlayed = 0;
  let centralChamp = 0;
  let pacificPlayed = 0;
  let pacificChamp = 0;

  const items = masterList.map(meta => {
    const rec = (data.teams && data.teams[meta.teamKey]) || createEmptyNpb12TeamRecord(meta.teamKey);
    if (rec.played) {
      playedCount++;
      if (meta.league === "C") centralPlayed++;
      else pacificPlayed++;
    }
    if (rec.champ) {
      champCount++;
      if (meta.league === "C") centralChamp++;
      else pacificChamp++;
    }
    return { ...meta, ...rec };
  });

  return {
    total: masterList.length || 12,
    playedCount,
    champCount,
    centralPlayed,
    centralChamp,
    pacificPlayed,
    pacificChamp,
    items,
    updatedAt: data.updatedAt || null
  };
}
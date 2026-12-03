const NPB_PARKS_DYNAMIC = {
  JINGU:     { name: "明治神宮野球場", roof: "OUTDOOR",     hr: 1.38, xbh: 1.05, single: 1.03, windProfile: "NORMAL" },
  YOKOHAMA:  { name: "横浜スタジアム", roof: "OUTDOOR",     hr: 1.28, xbh: 1.02, single: 1.02, windProfile: "SEASIDE" },
  TOKYODOME: { name: "東京ドーム",     roof: "DOME",        hr: 1.20, xbh: 1.03, single: 1.01, windProfile: "NONE" },
  ESCON:     { name: "エスコンF",      roof: "RETRACTABLE", hr: 1.15, xbh: 1.04, single: 1.01, windProfile: "LIGHT" },
  PAYPAY:    { name: "みずほPayPay",   roof: "RETRACTABLE", hr: 1.06, xbh: 1.00, single: 1.00, windProfile: "LIGHT" },
  BELLUNA:   { name: "ベルーナドーム", roof: "SEMI_DOME",   hr: 1.00, xbh: 1.02, single: 1.00, windProfile: "NONE" },
  RAKUTEN:   { name: "楽天モバイル",   roof: "OUTDOOR",     hr: 0.95, xbh: 1.03, single: 1.01, windProfile: "NORMAL" },
  MAZDA:     { name: "マツダSt",       roof: "OUTDOOR",     hr: 0.90, xbh: 1.10, single: 1.02, windProfile: "NORMAL" },
  ZOZO:      { name: "ZOZOマリン",     roof: "OUTDOOR",     hr: 0.90, xbh: 0.96, single: 0.98, windProfile: "MARINE_GALE" },
  KYOCERA:   { name: "京セラドーム",   roof: "DOME",        hr: 0.88, xbh: 0.98, single: 0.99, windProfile: "NONE" },
  KOSHIEN:   { name: "阪神甲子園球場", roof: "OUTDOOR",     hr: 0.75, xbh: 0.96, single: 0.98, windProfile: "HAMAKAZE" },
  VANTELIN:  { name: "バンテリンD",    roof: "DOME",        hr: 0.70, xbh: 0.95, single: 0.97, windProfile: "NONE" }
};

const KBO_PARKS_DYNAMIC = {
  JAMSIL:   { name: "蚕室野球場",           roof: "OUTDOOR", hr: 0.78, xbh: 1.02, single: 1.00, windProfile: "NORMAL" },
  SUWON:    { name: "水原KTウィズパーク",    roof: "OUTDOOR", hr: 1.12, xbh: 1.01, single: 1.01, windProfile: "NORMAL" },
  INCHEON:  { name: "仁川SSGランダースF",   roof: "OUTDOOR", hr: 1.32, xbh: 1.02, single: 1.01, windProfile: "SEASIDE" },
  DAEGU:    { name: "大邱サムスンライオンズP", roof: "OUTDOOR", hr: 1.42, xbh: 1.04, single: 1.02, windProfile: "NORMAL" },
  GWANGJU:  { name: "光州起亜チャンピオンズF", roof: "OUTDOOR", hr: 1.06, xbh: 1.01, single: 1.00, windProfile: "NORMAL" },
  SAJIK:    { name: "社稷野球場",           roof: "OUTDOOR", hr: 1.04, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  DAEJEON:  { name: "大田ハンファ生命BP",    roof: "OUTDOOR", hr: 1.10, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  CHANGWON: { name: "昌原NCパーク",         roof: "OUTDOOR", hr: 1.16, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  GOCHEOK:  { name: "高尺スカイドーム",      roof: "DOME",    hr: 0.96, xbh: 1.01, single: 1.00, windProfile: "NONE" }
};

const CPBL_PARKS_DYNAMIC = {
  TAICHUNG:    { name: "台中インターコンチネンタル", roof: "OUTDOOR", hr: 1.12, xbh: 1.03, single: 1.03, windProfile: "NORMAL" },
  TAINAN:      { name: "台南市立野球場",             roof: "OUTDOOR", hr: 1.06, xbh: 1.02, single: 1.03, windProfile: "SEASIDE" },
  TAOYUAN:     { name: "楽天桃園野球場",             roof: "OUTDOOR", hr: 1.18, xbh: 1.03, single: 1.03, windProfile: "SEASIDE" },
  TAIPEI_DOME: { name: "台北ドーム",                 roof: "DOME",    hr: 1.04, xbh: 1.02, single: 1.02, windProfile: "NONE" },
  XINZHUANG:   { name: "新荘体育場野球場",           roof: "OUTDOOR", hr: 1.10, xbh: 1.02, single: 1.03, windProfile: "NORMAL" },
  CHENGQING:   { name: "澄清湖野球場",               roof: "OUTDOOR", hr: 1.02, xbh: 1.02, single: 1.02, windProfile: "NORMAL" }
};

const MLB_PARKS_DYNAMIC = {
  YANKEE:      { name: "ヤンキー・スタジアム",       roof: "OUTDOOR",     hr: 1.26, xbh: 0.98, single: 1.00, windProfile: "NORMAL" },
  FENWAY:      { name: "フェンウェイ・パーク",       roof: "OUTDOOR",     hr: 1.08, xbh: 1.20, single: 1.05, windProfile: "NORMAL" },
  ROGERS:      { name: "ロジャーズ・センター",       roof: "RETRACTABLE", hr: 1.10, xbh: 1.01, single: 1.00, windProfile: "LIGHT" },
  CAMDEN:      { name: "カムデン・ヤーズ",           roof: "OUTDOOR",     hr: 0.96, xbh: 1.03, single: 1.01, windProfile: "NORMAL" },
  TROPICANA:   { name: "トロピカーナ・フィールド",   roof: "DOME",        hr: 0.95, xbh: 0.98, single: 0.99, windProfile: "NONE" },
  PROGRESSIVE: { name: "プログレッシブ・フィールド", roof: "OUTDOOR",     hr: 0.96, xbh: 1.02, single: 1.00, windProfile: "NORMAL" },
  TARGET:      { name: "ターゲット・フィールド",     roof: "OUTDOOR",     hr: 1.05, xbh: 1.03, single: 1.00, windProfile: "NORMAL" },
  KAUFFMAN:    { name: "カウフマン・スタジアム",     roof: "OUTDOOR",     hr: 0.88, xbh: 1.10, single: 1.03, windProfile: "NORMAL" },
  COMERICA:    { name: "コメリカ・パーク",           roof: "OUTDOOR",     hr: 0.88, xbh: 1.08, single: 1.01, windProfile: "NORMAL" },
  RATE:        { name: "レート・フィールド",         roof: "OUTDOOR",     hr: 1.10, xbh: 1.00, single: 1.00, windProfile: "NORMAL" },
  DAIKIN:      { name: "ダイキン・パーク",           roof: "RETRACTABLE", hr: 1.10, xbh: 1.01, single: 1.00, windProfile: "LIGHT" },
  TMOBILE:     { name: "T-モバイル・パーク",         roof: "RETRACTABLE", hr: 0.84, xbh: 0.96, single: 0.98, windProfile: "LIGHT" },
  GLOBELIFE:   { name: "グローブライフ・フィールド", roof: "RETRACTABLE", hr: 1.16, xbh: 1.02, single: 1.01, windProfile: "LIGHT" },
  ANGEL:       { name: "エンゼル・スタジアム",       roof: "OUTDOOR",     hr: 1.10, xbh: 1.01, single: 1.00, windProfile: "NORMAL" },
  SUTTER:      { name: "サター・ヘルス・パーク",     roof: "OUTDOOR",     hr: 1.04, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  CITIZENS:    { name: "シチズンズ・バンク・パーク", roof: "OUTDOOR",     hr: 1.18, xbh: 1.03, single: 1.01, windProfile: "NORMAL" },
  TRUIST:      { name: "トゥルーイスト・パーク",     roof: "OUTDOOR",     hr: 1.10, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  CITIFIELD:   { name: "シティ・フィールド",         roof: "OUTDOOR",     hr: 0.98, xbh: 0.99, single: 0.99, windProfile: "SEASIDE" },
  LOANDEPOT:   { name: "ローンデポ・パーク",         roof: "RETRACTABLE", hr: 0.85, xbh: 0.99, single: 1.00, windProfile: "LIGHT" },
  NATIONALS:   { name: "ナショナルズ・パーク",       roof: "OUTDOOR",     hr: 1.00, xbh: 1.01, single: 1.00, windProfile: "NORMAL" },
  AMERICANFAM: { name: "アメリカンファミリー・F",    roof: "RETRACTABLE", hr: 1.08, xbh: 1.00, single: 1.00, windProfile: "LIGHT" },
  WRIGLEY:     { name: "リグレー・フィールド",       roof: "OUTDOOR",     hr: 1.02, xbh: 1.02, single: 1.01, windProfile: "SEASIDE" },
  BUSCH:       { name: "ブッシュ・スタジアム",       roof: "OUTDOOR",     hr: 0.94, xbh: 1.00, single: 1.00, windProfile: "NORMAL" },
  GREATAMER:   { name: "グレートアメリカン・BP",     roof: "OUTDOOR",     hr: 1.26, xbh: 1.02, single: 1.01, windProfile: "NORMAL" },
  PNCPARK:     { name: "PNCパーク",                  roof: "OUTDOOR",     hr: 0.88, xbh: 1.05, single: 1.01, windProfile: "NORMAL" },
  DODGER:      { name: "ドジャー・スタジアム",       roof: "OUTDOOR",     hr: 1.08, xbh: 1.00, single: 1.00, windProfile: "NORMAL" },
  PETCO:       { name: "ペトコ・パーク",             roof: "OUTDOOR",     hr: 0.90, xbh: 0.98, single: 0.99, windProfile: "SEASIDE" },
  CHASE:       { name: "チェイス・フィールド",       roof: "RETRACTABLE", hr: 1.06, xbh: 1.08, single: 1.03, windProfile: "LIGHT" },
  ORACLE:      { name: "オラクル・パーク",           roof: "OUTDOOR",     hr: 0.78, xbh: 1.04, single: 1.00, windProfile: "SEASIDE" },
  COORS:       { name: "クアーズ・フィールド",       roof: "OUTDOOR",     hr: 1.38, xbh: 1.24, single: 1.12, windProfile: "NORMAL" }
};

function findParkDynamicConfig(parkId) {
  return NPB_PARKS_DYNAMIC[parkId] || KBO_PARKS_DYNAMIC[parkId] || CPBL_PARKS_DYNAMIC[parkId] || MLB_PARKS_DYNAMIC[parkId] || null;
}

function generateGameEnv(parkId, monthIdx = 2) {
  const park = findParkDynamicConfig(parkId);
  const baseTemps = [16.0, 21.0, 24.5, 29.0, 32.0, 25.0]; // 4月〜9月
  const baseT = baseTemps[Math.max(0, Math.min(5, monthIdx))] ?? 22.0;
  const temp = baseT + (Math.random() * 6 - 3);
  const rainProb = monthIdx === 2 ? 0.16 : 0.08;
  const weather = Math.random() < rainProb ? "RAIN" : "CLEAR";
  const isRoofOpen = park && park.roof === "RETRACTABLE" && weather === "CLEAR" && temp >= 16 && temp <= 29;

  let windSpeed = 0;
  let windDir = "OUT";
  if (park) {
    const wp = park.windProfile;
    if (wp === "MARINE_GALE") {
      windSpeed = 4.5 + Math.random() * 7.5;
      windDir = ["OUT", "IN", "R_TO_L", "L_TO_R"][Math.floor(Math.random() * 4)];
    } else if (wp === "HAMAKAZE") {
      windSpeed = 3.5 + Math.random() * 5.5;
      windDir = Math.random() < 0.65 ? "R_TO_L" : (Math.random() < 0.5 ? "IN" : "OUT");
    } else if (wp === "SEASIDE") {
      windSpeed = 2.5 + Math.random() * 5.5;
      windDir = ["OUT", "IN", "R_TO_L", "L_TO_R"][Math.floor(Math.random() * 4)];
    } else if (wp === "NORMAL" || wp === "LIGHT") {
      windSpeed = 1.0 + Math.random() * 4.0;
      windDir = ["OUT", "IN", "R_TO_L", "L_TO_R"][Math.floor(Math.random() * 4)];
    }
  }
  return { temp, weather, windDir, windSpeed, isRoofOpen };
}

function getDynamicParkFactors(parkId, gameEnv, batterHand = "R") {
  const park = findParkDynamicConfig(parkId);
  if (!park) return { hr: 1.0, xbh: 1.0, single: 1.0, bb: 1.0, k: 1.0 };

  let tempHR = 1.0, tempXBH = 1.0;
  let windHR = 1.0, windBB = 1.0, windSingle = 1.0;
  let rainHR = 1.0, rainBB = 1.0, rainSingle = 1.0;

  const isTempAffected = park.roof === "OUTDOOR" || park.roof === "SEMI_DOME" || (park.roof === "RETRACTABLE" && gameEnv.isRoofOpen);
  if (isTempAffected) {
    const tempDiff = gameEnv.temp - 22.0;
    tempHR  = 1.0 + 0.008 * tempDiff;
    tempXBH = 1.0 + 0.003 * tempDiff;
  }

  const isWindAffected = park.roof === "OUTDOOR" || (park.roof === "RETRACTABLE" && gameEnv.isRoofOpen);
  if (isWindAffected && gameEnv.windSpeed > 0) {
    const w = gameEnv.windSpeed;
    switch (gameEnv.windDir) {
      case "OUT":    windHR = 1.0 + 0.035 * w; break;
      case "IN":     windHR = 1.0 - 0.040 * w; break;
      case "R_TO_L": windHR = batterHand === "L" ? (1.0 - 0.035 * w) : (1.0 + 0.015 * w); break;
      case "L_TO_R": windHR = batterHand === "R" ? (1.0 - 0.035 * w) : (1.0 + 0.015 * w); break;
    }
    if (w >= 8.0) {
      windBB     = 1.0 + 0.015 * (w - 7.0);
      windSingle = 1.0 + 0.008 * (w - 7.0);
    }
  }

  if (park.roof === "OUTDOOR" && gameEnv.weather === "RAIN") {
    rainHR     = 0.90;
    rainBB     = 1.12;
    rainSingle = 1.06;
  }

  return {
    hr:     Math.max(0.35, park.hr * tempHR * windHR * rainHR),
    xbh:    Math.max(0.70, park.xbh * tempXBH),
    single: park.single * windSingle * rainSingle,
    bb:     windBB * rainBB,
    k:      1.0
  };
}

const teamsData = {
  "YG": { name: "巨人",         bg: "#f68b1e", pfHR: 1.20, league: "C", parkId: "TOKYODOME", identity: "FA積極・堅守投手型",     stylePool: ["VETERAN", "DEFENSE"],   teamStrength: 5, pitchWeight: 1.14, batWeight: 0.96, faAggression: 1.30, postingTolerance: 0.80, needNote: "強力投手陣・打線の主軸補強意欲" },
  "T":  { name: "阪神",         bg: "#ecc94b", pfHR: 0.75, league: "C", parkId: "KOSHIEN",   identity: "投手王国・投打充実型",   stylePool: ["DEFENSE", "BALANCED"],  teamStrength: 6, pitchWeight: 1.18, batWeight: 1.06, faAggression: 1.00, postingTolerance: 0.80, needNote: "圧倒的投手力・連覇へ戦力充実" },
  "DB": { name: "DeNA",         bg: "#2b6cb0", pfHR: 1.28, league: "C", parkId: "YOKOHAMA",  identity: "強力打線・Aクラス常連型", stylePool: ["OFFENSE", "BALANCED"],  teamStrength: 4, pitchWeight: 0.98, batWeight: 1.14, faAggression: 1.10, postingTolerance: 1.15, needNote: "リーグ屈指の打線・先発ローテ補強意欲" },
  "C":  { name: "広島",         bg: "#c53030", pfHR: 0.90, league: "C", parkId: "MAZDA",     identity: "生え抜き育成・貧打再建型", stylePool: ["YOUTH", "DEFENSE"],   teamStrength: 3, pitchWeight: 1.00, batWeight: 0.88, faAggression: 0.50, postingTolerance: 1.05, needNote: "生え抜き育成重視・得点力と主軸が急務" },
  "S":  { name: "ヤクルト",     bg: "#38a169", pfHR: 1.38, league: "C", parkId: "JINGU",     identity: "攻撃野球・投手再建型",   stylePool: ["OFFENSE", "YOUTH"],     teamStrength: 3, pitchWeight: 0.88, batWeight: 1.04, faAggression: 0.85, postingTolerance: 1.20, needNote: "打線重視・先発と救援の投手補強が急務" },
  "D":  { name: "中日",         bg: "#2c5282", pfHR: 0.70, league: "C", parkId: "VANTELIN",  identity: "投手守備重視・打線課題型", stylePool: ["DEFENSE", "YOUTH"],   teamStrength: 3, pitchWeight: 1.06, batWeight: 0.86, faAggression: 0.75, postingTolerance: 0.95, needNote: "投手力維持・長打と得点力の野手熱望" },
  "B":  { name: "オリックス",   bg: "#2a4365", pfHR: 0.88, league: "P", parkId: "KYOCERA",   identity: "戦力再編・巻き返し型",   stylePool: ["BALANCED", "YOUTH"],    teamStrength: 4, pitchWeight: 0.94, batWeight: 1.00, faAggression: 1.05, postingTolerance: 1.20, needNote: "投手陣の再建と捕手・中堅の厚み確保" },
  "M":  { name: "ロッテ",       bg: "#1a202c", pfHR: 0.90, league: "P", parkId: "ZOZO",      identity: "再建・機動力重視型",     stylePool: ["YOUTH", "DEFENSE"],     teamStrength: 3, pitchWeight: 0.94, batWeight: 0.92, faAggression: 0.85, postingTolerance: 1.15, needNote: "投打の底上げ・中軸打者と先発補強" },
  "H":  { name: "ソフトバンク", bg: "#d69e2e", pfHR: 1.06, league: "P", parkId: "PAYPAY",    identity: "常勝・投打圧倒＆FA積極型", stylePool: ["VETERAN", "OFFENSE"], teamStrength: 6, pitchWeight: 1.14, batWeight: 1.18, faAggression: 1.35, postingTolerance: 0.70, needNote: "圧倒的資金力と層・投打ともに国内最強" },
  "E":  { name: "楽天",         bg: "#9b2c2c", pfHR: 0.95, league: "P", parkId: "RAKUTEN",   identity: "再建・積極補強型",       stylePool: ["VETERAN", "BALANCED"],  teamStrength: 3, pitchWeight: 0.96, batWeight: 0.95, faAggression: 1.10, postingTolerance: 1.00, needNote: "実績ある戦力補強・打線と先発のテコ入れ" },
  "L":  { name: "西武",         bg: "#234e52", pfHR: 1.00, league: "P", parkId: "BELLUNA",   identity: "投手王国復活・生え抜き育成型", stylePool: ["YOUTH", "DEFENSE"], teamStrength: 5, pitchWeight: 1.18, batWeight: 0.98, faAggression: 0.60, postingTolerance: 1.25, needNote: "リーグ屈指の投手陣・若手野手の底上げ" },
  "F":  { name: "日本ハム",     bg: "#4299e1", pfHR: 1.15, league: "P", parkId: "ESCON",     identity: "若手躍動・攻撃的育成型", stylePool: ["YOUTH", "OFFENSE"],     teamStrength: 5, pitchWeight: 1.02, batWeight: 1.10, faAggression: 0.80, postingTolerance: 1.35, needNote: "若手積極起用と長打力・優勝争い定着" }
};

function ensureNpbTeamDynamics(targetPlayer = (typeof player !== "undefined" ? player : null)) {
  if (!targetPlayer || typeof teamsData === "undefined") return null;
  if (!targetPlayer.npbTeamDynamics || typeof targetPlayer.npbTeamDynamics !== "object") {
    targetPlayer.npbTeamDynamics = {};
  }
  Object.keys(teamsData).forEach(k => {
    if (!targetPlayer.npbTeamDynamics[k]) {
      const base = teamsData[k];
      targetPlayer.npbTeamDynamics[k] = {
        identity: base.identity || "バランス型",
        stylePool: Array.isArray(base.stylePool) ? [...base.stylePool] : ["BALANCED"],
        teamStrength: typeof base.teamStrength === "number" ? base.teamStrength : 4,
        pitchWeight: typeof base.pitchWeight === "number" ? base.pitchWeight : 1.0,
        batWeight: typeof base.batWeight === "number" ? base.batWeight : 1.0,
        faAggression: typeof base.faAggression === "number" ? base.faAggression : 1.0,
        postingTolerance: typeof base.postingTolerance === "number" ? base.postingTolerance : 1.0,
        needNote: base.needNote || "戦力バランス重視",
        lastRank: null,
        streakTop: 0,
        streakBottom: 0
      };
    }
  });
  return targetPlayer.npbTeamDynamics;
}

function getTeamIdentityProfile(teamKey) {
  const dynMap = (typeof player !== "undefined" && player && player.npbTeamDynamics) ? player.npbTeamDynamics : null;
  const dyn = dynMap && dynMap[teamKey] ? dynMap[teamKey] : null;
  const t = dyn
    || (typeof teamsData !== "undefined" && teamsData[teamKey])
    || (typeof mlbTeamsData !== "undefined" && mlbTeamsData[teamKey])
    || (typeof kboTeamsData !== "undefined" && kboTeamsData[teamKey])
    || (typeof cpblTeamsData !== "undefined" && cpblTeamsData[teamKey]);
  if (!t) {
    return {
      identity: "バランス型",
      stylePool: ["BALANCED"],
      teamStrength: 4,
      pitchWeight: 1.0,
      batWeight: 1.0,
      faAggression: 1.0,
      needNote: "戦力バランス重視",
      lastRank: null
    };
  }
  return {
    identity: t.identity || "バランス型",
    stylePool: Array.isArray(t.stylePool) ? t.stylePool : ["BALANCED"],
    teamStrength: typeof t.teamStrength === "number" ? t.teamStrength : 4,
    pitchWeight: typeof t.pitchWeight === "number" ? t.pitchWeight : 1.0,
    batWeight: typeof t.batWeight === "number" ? t.batWeight : 1.0,
    faAggression: typeof t.faAggression === "number" ? t.faAggression : 1.0,
    postingTolerance: typeof t.postingTolerance === "number" ? t.postingTolerance : (teamsData[teamKey]?.postingTolerance || 1.0),
    needNote: t.needNote || "戦力バランス重視",
    lastRank: typeof t.lastRank === "number" ? t.lastRank : null
  };
}

function generateNpbSeasonStandings(year, playerTeamKey = null, playerActualRank = null, targetPlayer = (typeof player !== "undefined" ? player : null)) {
  const dynMap = ensureNpbTeamDynamics(targetPlayer);
  if (!dynMap) return null;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const result = { year, C: [], P: [] };

  ["C", "P"].forEach(leagueCode => {
    const keys = Object.keys(teamsData).filter(k => teamsData[k].league === leagueCode);
    const hasPlayerInLeague = playerTeamKey && keys.includes(playerTeamKey) && Number.isFinite(Number(playerActualRank));
    const fixedRank = hasPlayerInLeague ? clamp(Math.round(Number(playerActualRank)), 1, 6) : null;

    const others = keys
      .filter(k => !(hasPlayerInLeague && k === playerTeamKey))
      .map(k => ({
        key: k,
        score: (dynMap[k].teamStrength || 4) + (Math.random() * 2.4 - 1.2)
      }))
      .sort((a, b) => b.score - a.score);

    const rankSlots = [1, 2, 3, 4, 5, 6].filter(r => r !== fixedRank);
    const ordered = new Array(6);
    if (hasPlayerInLeague) {
      ordered[fixedRank - 1] = { key: playerTeamKey, rank: fixedRank };
    }
    others.forEach((item, idx) => {
      const r = rankSlots[idx] || (idx + 1);
      ordered[r - 1] = { key: item.key, rank: r };
    });

    // 143試合制での勝敗・引分・勝率・ゲーム差を生成（順位順に必ず勝率とゲーム差が並ぶように調整）
    const baseWinsByRank = [83, 77, 72, 67, 62, 56];
    let prevPct = 0.999;
    let firstWins = 95;
    let firstLosses = 45;
    let prevRowWins = 95;
    let prevGbNum = 0;
    const rows = ordered.map((entry, idx) => {
      const k = entry.key;
      const baseTeam = teamsData[k];
      const prof = dynMap[k] || baseTeam;
      const draws = 2 + Math.floor(Math.random() * 5); // 2〜6分
      const decided = 143 - draws;
      const strShift = Math.round(((prof.teamStrength || 4) - 4) * 1.4);
      const jitter = Math.floor(Math.random() * 7) - 3; // -3〜+3
      let wins = clamp(baseWinsByRank[idx] + strShift + jitter, 46, 94);
      let losses = decided - wins;
      let pctNum = wins / Math.max(1, wins + losses);

      // 上位チームより勝率が上回らないように調整
      if (idx > 0 && pctNum >= prevPct) {
        const targetWins = Math.floor(prevPct * decided - 0.001);
        wins = clamp(Math.min(prevRowWins, targetWins), 40, decided - 40);
        losses = decided - wins;
        pctNum = wins / Math.max(1, wins + losses);
      }
      if (idx === 0) {
        firstWins = wins;
        firstLosses = losses;
      } else {
        let gbCheck = ((firstWins - wins) + (losses - firstLosses)) / 2;
        while (gbCheck < prevGbNum && wins > 35) {
          wins--;
          losses = decided - wins;
          pctNum = wins / Math.max(1, wins + losses);
          gbCheck = ((firstWins - wins) + (losses - firstLosses)) / 2;
        }
      }
      const gbNum = idx === 0 ? 0 : Math.max(prevGbNum, ((firstWins - wins) + (losses - firstLosses)) / 2);
      prevPct = pctNum;
      prevRowWins = wins;
      prevGbNum = gbNum;

      return {
        teamKey: k,
        name: baseTeam.name,
        bg: baseTeam.bg,
        rank: idx + 1,
        wins,
        losses,
        draws,
        pct: pctNum.toFixed(3).replace(/^0/, ""),
        gb: idx === 0 ? "-" : (gbNum <= 0 ? "0.0" : gbNum.toFixed(1)),
        identity: prof.identity || baseTeam.identity || "バランス型",
        needNote: prof.needNote || baseTeam.needNote || "",
        teamStrength: prof.teamStrength || 4,
        isPlayerTeam: Boolean(playerTeamKey && k === playerTeamKey)
      };
    });

    result[leagueCode] = rows;
  });

  if (targetPlayer) {
    targetPlayer.lastNpbStandings = result;
  }
  return result;
}

const MLB_LEAGUE_MAP = {
  NYY: "AL", BOS: "AL", TOR: "AL", BAL: "AL", TB: "AL",
  CLE: "AL", MIN: "AL", KC: "AL", DET: "AL", CWS: "AL",
  HOU: "AL", SEA: "AL", TEX: "AL", LAA: "AL", ATH: "AL",
  PHI: "NL", ATL: "NL", NYM: "NL", MIA: "NL", WSH: "NL",
  MIL: "NL", CHC: "NL", STL: "NL", CIN: "NL", PIT: "NL",
  LAD: "NL", SD: "NL", ARI: "NL", SF: "NL", COL: "NL"
};

const MLB_DIVISION_MAP = {
  NYY: "AL_E", BOS: "AL_E", TOR: "AL_E", BAL: "AL_E", TB: "AL_E",
  CLE: "AL_C", MIN: "AL_C", KC: "AL_C", DET: "AL_C", CWS: "AL_C",
  HOU: "AL_W", SEA: "AL_W", TEX: "AL_W", LAA: "AL_W", ATH: "AL_W",
  PHI: "NL_E", ATL: "NL_E", NYM: "NL_E", MIA: "NL_E", WSH: "NL_E",
  MIL: "NL_C", CHC: "NL_C", STL: "NL_C", CIN: "NL_C", PIT: "NL_C",
  LAD: "NL_W", SD: "NL_W", ARI: "NL_W", SF: "NL_W", COL: "NL_W"
};

const MLB_DIVISIONS_META = [
  { code: "AL_E", league: "AL", title: "AL 東地区", bg: "#1e3a8a" },
  { code: "AL_C", league: "AL", title: "AL 中地区", bg: "#1e40af" },
  { code: "AL_W", league: "AL", title: "AL 西地区", bg: "#1d4ed8" },
  { code: "NL_E", league: "NL", title: "NL 東地区", bg: "#7f1d1d" },
  { code: "NL_C", league: "NL", title: "NL 中地区", bg: "#991b1b" },
  { code: "NL_W", league: "NL", title: "NL 西地区", bg: "#b91c1c" }
];

function generateMlbSeasonStandings(year, playerTeamKey = null, playerActualRank = null, targetPlayer = (typeof player !== "undefined" ? player : null)) {
  if (typeof mlbTeamsData === "undefined") return null;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const result = { year, divisions: {}, AL: [], NL: [] };

  MLB_DIVISIONS_META.forEach(div => {
    const keys = Object.keys(mlbTeamsData).filter(k => (MLB_DIVISION_MAP[k] || "NL_W") === div.code);
    const hasPlayerInDiv = playerTeamKey && keys.includes(playerTeamKey) && Number.isFinite(Number(playerActualRank));
    const fixedRank = hasPlayerInDiv ? clamp(Math.round(Number(playerActualRank)), 1, keys.length) : null;

    const others = keys
      .filter(k => !(hasPlayerInDiv && k === playerTeamKey))
      .map(k => ({ key: k, score: (mlbTeamsData[k].teamStrength || 4) + (Math.random() * 2.6 - 1.3) }))
      .sort((a, b) => b.score - a.score);

    const rankSlots = keys.map((_, i) => i + 1).filter(r => r !== fixedRank);
    const ordered = new Array(keys.length);
    if (hasPlayerInDiv) ordered[fixedRank - 1] = { key: playerTeamKey, rank: fixedRank };
    others.forEach((item, idx) => {
      const r = rankSlots[idx] || (idx + 1);
      ordered[r - 1] = { key: item.key, rank: r };
    });

    const baseWinsByRank = [95, 88, 81, 74, 65];
    let prevPct = 0.999;
    let firstWins = 110;
    let firstLosses = 52;
    let prevRowWins = 110;
    const rows = ordered.map((entry, idx) => {
      const k = entry.key;
      const baseTeam = mlbTeamsData[k];
      const jitter = Math.floor(Math.random() * 9) - 4;
      let wins = clamp((baseWinsByRank[idx] || 75) + jitter, 50, 108);
      let losses = 162 - wins;
      let pctNum = wins / 162;

      if (idx > 0 && pctNum >= prevPct) {
        wins = clamp(prevRowWins - 1 - Math.floor(Math.random() * 2), 46, 107);
        losses = 162 - wins;
        pctNum = wins / 162;
      }
      if (idx === 0) {
        firstWins = wins;
        firstLosses = losses;
      }
      prevRowWins = wins;
      prevPct = pctNum;

      const gbNum = idx === 0 ? 0 : (((firstWins - wins) + (losses - firstLosses)) / 2);
      return {
        teamKey: k,
        name: baseTeam.name,
        bg: baseTeam.bg,
        pfHR: baseTeam.pfHR,
        rank: idx + 1,
        wins,
        losses,
        pct: pctNum.toFixed(3).replace(/^0/, ""),
        gb: idx === 0 ? "-" : (gbNum <= 0 ? "0.0" : gbNum.toFixed(1)),
        isPlayerTeam: Boolean(playerTeamKey && k === playerTeamKey)
      };
    });

    result.divisions[div.code] = rows;
    result[div.league].push(...rows);
  });

  if (targetPlayer) targetPlayer.lastMlbStandings = result;
  return result;
}

function generateForeignSeasonStandings(leagueMode, year, playerTeamKey = null, playerActualRank = null, targetPlayer = (typeof player !== "undefined" ? player : null)) {
  const src = leagueMode === "KBO" ? (typeof kboTeamsData !== "undefined" ? kboTeamsData : null) : (typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null);
  if (!src) return null;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const keys = Object.keys(src);
  const totalGames = leagueMode === "KBO" ? 144 : 120;
  const hasPlayer = playerTeamKey && keys.includes(playerTeamKey) && Number.isFinite(Number(playerActualRank));
  const fixedRank = hasPlayer ? clamp(Math.round(Number(playerActualRank)), 1, keys.length) : null;

  const others = keys
    .filter(k => !(hasPlayer && k === playerTeamKey))
    .map(k => ({ key: k, score: (src[k].teamStrength || 4) + (Math.random() * 2.4 - 1.2) }))
    .sort((a, b) => b.score - a.score);

  const rankSlots = keys.map((_, i) => i + 1).filter(r => r !== fixedRank);
  const ordered = new Array(keys.length);
  if (hasPlayer) ordered[fixedRank - 1] = { key: playerTeamKey, rank: fixedRank };
  others.forEach((item, idx) => {
    const r = rankSlots[idx] || (idx + 1);
    ordered[r - 1] = { key: item.key, rank: r };
  });

  const baseWinsArr = leagueMode === "KBO"
    ? [86, 81, 77, 74, 71, 68, 64, 60, 56, 51]
    : [70, 65, 61, 57, 53, 48];
  let prevPct = 0.999;
  let firstWins = 95;
  let firstLosses = 40;
  let prevRowWins = 95;
  const rows = ordered.map((entry, idx) => {
    const k = entry.key;
    const baseTeam = src[k];
    const draws = 1 + Math.floor(Math.random() * 5);
    const decided = totalGames - draws;
    const jitter = Math.floor(Math.random() * 7) - 3;
    let wins = clamp((baseWinsArr[idx] || 60) + jitter, 38, decided - 35);
    let losses = decided - wins;
    let pctNum = wins / Math.max(1, decided);
    if (idx > 0 && pctNum >= prevPct) {
      wins = clamp(Math.floor(prevPct * decided - 0.001), 35, prevRowWins - 1);
      losses = decided - wins;
      pctNum = wins / Math.max(1, decided);
    }
    if (idx === 0) {
      firstWins = wins;
      firstLosses = losses;
    }
    prevRowWins = wins;
    prevPct = pctNum;
    const gbNum = idx === 0 ? 0 : (((firstWins - wins) + (losses - firstLosses)) / 2);
    return {
      teamKey: k,
      name: baseTeam.name,
      bg: baseTeam.bg,
      pfHR: baseTeam.pfHR,
      rank: idx + 1,
      wins,
      losses,
      draws,
      pct: pctNum.toFixed(3).replace(/^0/, ""),
      gb: idx === 0 ? "-" : (gbNum <= 0 ? "0.0" : gbNum.toFixed(1)),
      isPlayerTeam: Boolean(playerTeamKey && k === playerTeamKey)
    };
  });

  const result = { year, leagueMode, rows };
  if (targetPlayer) {
    if (leagueMode === "KBO") targetPlayer.lastKboStandings = result;
    else targetPlayer.lastCpblStandings = result;
  }
  return result;
}

/**
 * オフシーズンにNPB12球団の仮想順位（自球団は実際の順位）を確定し、
 * 順位とランダム揺らぎに応じて翌季の戦力・投打バランス・球団カラーを変動させる。
 */
function evolveNpbTeamDynamics(playerTeamKey = null, playerActualRank = null, targetPlayer = (typeof player !== "undefined" ? player : null)) {
  const dynMap = ensureNpbTeamDynamics(targetPlayer);
  if (!dynMap) return;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const round2 = (v) => Math.round(v * 100) / 100;

  const curYear = targetPlayer && targetPlayer.calendarYear ? targetPlayer.calendarYear : null;
  const existingStandings = (targetPlayer && targetPlayer.lastNpbStandings && (!curYear || targetPlayer.lastNpbStandings.year === curYear))
    ? targetPlayer.lastNpbStandings
    : generateNpbSeasonStandings(curYear, playerTeamKey, playerActualRank, targetPlayer);

  ["C", "P"].forEach(leagueCode => {
    const keys = Object.keys(teamsData).filter(k => teamsData[k].league === leagueCode);
    const rankResult = {};
    if (existingStandings && Array.isArray(existingStandings[leagueCode])) {
      existingStandings[leagueCode].forEach(row => {
        rankResult[row.teamKey] = row.rank;
      });
    }

    keys.forEach(k => {
      const d = dynMap[k];
      const base = teamsData[k];
      const rank = rankResult[k];
      d.lastRank = rank;

      if (rank <= 3) {
        d.streakTop = (d.streakTop || 0) + 1;
        d.streakBottom = 0;
      } else {
        d.streakBottom = (d.streakBottom || 0) + 1;
        d.streakTop = 0;
      }

      // 順位に応じた戦力（teamStrength）の年次変動
      let strDelta = (Math.random() * 0.64) - 0.32;
      if (rank === 1) {
        strDelta += (d.streakTop >= 3 ? -0.35 : 0.08);
      } else if (rank === 2) {
        strDelta += (d.streakTop >= 4 ? -0.25 : 0.04);
      } else if (rank === 4) {
        strDelta -= 0.06;
      } else if (rank === 5) {
        strDelta += (d.streakBottom >= 2 ? 0.14 : -0.08);
      } else if (rank === 6) {
        strDelta += (d.streakBottom >= 2 ? 0.22 : -0.14);
      }
      // まれに大型補強や若手大ブレイク／主力流出で大きく動く
      const shockRoll = Math.random();
      if (shockRoll < 0.08) strDelta += 0.50;
      else if (shockRoll > 0.92) strDelta -= 0.50;

      // 球団の基礎ポテンシャル（初期値）への回帰
      const baseStr = typeof base.teamStrength === "number" ? base.teamStrength : 4;
      strDelta += (baseStr - d.teamStrength) * 0.14;
      d.teamStrength = round2(clamp(d.teamStrength + strDelta, 2.0, 6.0));

      // 投打バランス（pitchWeight / batWeight）の年次変動（インフレ防止のため平均回帰＋Bクラスは弱点補強と引き換えに強み微減）
      let pDelta = (Math.random() * 0.08) - 0.04;
      let bDelta = (Math.random() * 0.08) - 0.04;
      if (rank >= 4) {
        if (d.pitchWeight < d.batWeight) { pDelta += 0.020; bDelta -= 0.015; }
        else { bDelta += 0.020; pDelta -= 0.015; }
      }
      if (rank >= 5) {
        pDelta -= 0.012;
        bDelta -= 0.012;
      }
      const basePw = typeof base.pitchWeight === "number" ? base.pitchWeight : 1.0;
      const baseBw = typeof base.batWeight === "number" ? base.batWeight : 1.0;
      pDelta += (basePw - d.pitchWeight) * 0.14 + (1.0 - d.pitchWeight) * 0.08;
      bDelta += (baseBw - d.batWeight) * 0.14 + (1.0 - d.batWeight) * 0.08;
      d.pitchWeight = round2(clamp(d.pitchWeight + pDelta, 0.84, 1.20));
      d.batWeight = round2(clamp(d.batWeight + bDelta, 0.84, 1.20));

      // FA積極度の変動（上位争い時はやや積極的、再建期はやや控えめ）
      let faDelta = (Math.random() * 0.10) - 0.05;
      if (rank <= 2 && d.teamStrength >= 4.5) faDelta += 0.04;
      else if (d.streakBottom >= 3) faDelta -= 0.05;
      const baseFa = typeof base.faAggression === "number" ? base.faAggression : 1.0;
      faDelta += (baseFa - d.faAggression) * 0.12;
      d.faAggression = round2(clamp(d.faAggression + faDelta, 0.45, 1.45));

      // 現在の状態に合わせて球団カラー（identity / stylePool / needNote）を動的に更新
      const strongPitch = d.pitchWeight >= 1.10;
      const strongBat = d.batWeight >= 1.10;
      const weakPitch = d.pitchWeight <= 0.94;
      const weakBat = d.batWeight <= 0.94;

      if (d.teamStrength >= 5.2) {
        if (strongPitch && strongBat) {
          d.identity = d.faAggression >= 1.15 ? "常勝・投打圧倒＆FA積極型" : "投打充実・黄金期型";
          d.stylePool = d.faAggression >= 1.15 ? ["VETERAN", "OFFENSE"] : ["BALANCED", "DEFENSE"];
        } else if (strongPitch) {
          d.identity = "投手王国・優勝候補型";
          d.stylePool = ["DEFENSE", "BALANCED"];
        } else if (strongBat) {
          d.identity = "強力打線・優勝候補型";
          d.stylePool = ["OFFENSE", "VETERAN"];
        } else {
          d.identity = "常勝・Aクラス常連型";
          d.stylePool = ["BALANCED", "VETERAN"];
        }
      } else if (d.teamStrength <= 3.3 && rank >= 5) {
        d.identity = strongPitch ? "投手中心・打線再建型" : (strongBat ? "打線中心・投手再建型" : "再建・若手育成型");
        d.stylePool = ["YOUTH", strongPitch ? "DEFENSE" : "OFFENSE"];
      } else if (strongPitch && !strongBat) {
        d.identity = "投手王国・堅守型";
        d.stylePool = ["DEFENSE", "BALANCED"];
      } else if (strongBat && !strongPitch) {
        d.identity = "強力打線・攻撃型";
        d.stylePool = ["OFFENSE", "YOUTH"];
      } else {
        d.identity = d.faAggression >= 1.15 ? "FA積極・勝負重視型" : "若手育成・バランス型";
        d.stylePool = d.faAggression >= 1.15 ? ["VETERAN", "BALANCED"] : ["YOUTH", "BALANCED"];
      }

      if (weakPitch && !weakBat) {
        d.needNote = "投手陣の立て直しが最優先課題";
      } else if (weakBat && !weakPitch) {
        d.needNote = "得点力・中軸打者の補強が急務";
      } else if (d.teamStrength >= 5.2) {
        d.needNote = "リーグ制覇・日本一へ盤石の戦力";
      } else if (rank >= 5) {
        d.needNote = "若手抜擢と戦力の底上げ期";
      } else {
        d.needNote = "Aクラス定着へ攻守のバランス重視";
      }
    });

    // リーグ全体の戦力・投打評価が年数経過でインフレしないよう平均値を緩やかに正規化
    if (keys.length > 0) {
      const baseAvgStr = keys.reduce((acc, k) => acc + (typeof teamsData[k].teamStrength === "number" ? teamsData[k].teamStrength : 4), 0) / keys.length;
      const curAvgStr = keys.reduce((acc, k) => acc + (dynMap[k].teamStrength || 4), 0) / keys.length;
      const curAvgPw = keys.reduce((acc, k) => acc + (dynMap[k].pitchWeight || 1.0), 0) / keys.length;
      const curAvgBw = keys.reduce((acc, k) => acc + (dynMap[k].batWeight || 1.0), 0) / keys.length;
      const strShift = (curAvgStr - baseAvgStr) * 0.65;
      const pwShift = Math.max(0, curAvgPw - 1.02) * 0.70;
      const bwShift = Math.max(0, curAvgBw - 1.02) * 0.70;
      if (Math.abs(strShift) > 0.02 || pwShift > 0.005 || bwShift > 0.005) {
        keys.forEach(k => {
          dynMap[k].teamStrength = round2(clamp((dynMap[k].teamStrength || 4) - strShift, 2.0, 6.0));
          dynMap[k].pitchWeight = round2(clamp((dynMap[k].pitchWeight || 1.0) - pwShift, 0.84, 1.20));
          dynMap[k].batWeight = round2(clamp((dynMap[k].batWeight || 1.0) - bwShift, 0.84, 1.20));
        });
      }
    }
  });
}

const mlbTeamsData = {
  // AL 東地区
  "NYY": { name: "ヤンキース",         bg: "#0c2340", pfHR: 1.26, league: "MLB", parkId: "YANKEE",      parkNote: "右翼が極端に狭く左打者の本塁打量産",   identity: "名門・資金力＆長打型",       stylePool: ["VETERAN", "OFFENSE"],  teamStrength: 6, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.06, batWeight: 1.16, needNote: "名門の優勝至上主義・主軸と先発補強" },
  "BOS": { name: "レッドソックス",     bg: "#bd3039", pfHR: 1.08, league: "MLB", parkId: "FENWAY",      parkNote: "左翼グリーンモンスターで二塁打多発",   identity: "伝統・強打＆育成融合型",     stylePool: ["OFFENSE", "YOUTH"],    teamStrength: 4, marketTier: "BIG",   basePhase: "BALANCED", pitchWeight: 0.96, batWeight: 1.10, needNote: "左翼壁を活かした強打と先発ローテ再建" },
  "TOR": { name: "ブルージェイズ",     bg: "#134a8e", pfHR: 1.10, league: "MLB", parkId: "ROGERS",      parkNote: "開閉式ドーム・やや打者有利の人工芝",   identity: "攻守バランス・捲土重来型",   stylePool: ["BALANCED", "DEFENSE"], teamStrength: 4, marketTier: "BIG",   basePhase: "BALANCED", pitchWeight: 1.02, batWeight: 1.02, needNote: "ブルペン整備と中軸の得点力強化" },
  "BAL": { name: "オリオールズ",       bg: "#df4601", pfHR: 0.96, league: "MLB", parkId: "CAMDEN",      parkNote: "左翼拡張で右打者の本塁打が減少",     identity: "ドラフト育成・若手爆発型",   stylePool: ["YOUTH", "OFFENSE"],    teamStrength: 5, marketTier: "MID",   basePhase: "BUYER",    pitchWeight: 1.02, batWeight: 1.12, needNote: "有望株が次々台頭・先発エース補強" },
  "TB":  { name: "レイズ",             bg: "#092c5c", pfHR: 0.95, league: "MLB", parkId: "TROPICANA",   parkNote: "ドーム球場・投手やや有利で守備重視",   identity: "データ戦略・ブルペン＆機動力型", stylePool: ["DEFENSE", "YOUTH"], teamStrength: 4, marketTier: "SMALL", basePhase: "BALANCED", pitchWeight: 1.10, batWeight: 0.94, needNote: "低予算でも勝つ投手育成と機動力野球" },
  // AL 中地区
  "CLE": { name: "ガーディアンズ",     bg: "#e31937", pfHR: 0.96, league: "MLB", parkId: "PROGRESSIVE", parkNote: "外野やや広め・投打に標準的な球場",   identity: "投手育成＆粘り強いコンタクト型", stylePool: ["DEFENSE", "YOUTH"], teamStrength: 5, marketTier: "SMALL", basePhase: "BUYER",    pitchWeight: 1.14, batWeight: 0.96, needNote: "鉄壁ブルペンとコンタクト重視の打線" },
  "MIN": { name: "ツインズ",           bg: "#002b5c", pfHR: 1.05, league: "MLB", parkId: "TARGET",      parkNote: "屋外寒冷地・夏場は打球が伸びる",     identity: "先発整備・長打＆分析型",     stylePool: ["BALANCED", "OFFENSE"], teamStrength: 4, marketTier: "MID",   basePhase: "BALANCED", pitchWeight: 1.04, batWeight: 1.02, needNote: "強力先発陣と中軸の健康維持が鍵" },
  "KC":  { name: "ロイヤルズ",         bg: "#004687", pfHR: 0.88, league: "MLB", parkId: "KAUFFMAN",    parkNote: "広大な外野でHR出にくく二塁打多発",   identity: "機動力・投手再建＆躍進型",   stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 4, marketTier: "SMALL", basePhase: "BALANCED", pitchWeight: 1.04, batWeight: 0.96, needNote: "広い外野を守る守備力と機動力野球" },
  "DET": { name: "タイガース",         bg: "#0c2340", pfHR: 0.88, league: "MLB", parkId: "COMERICA",    parkNote: "中堅が深く本塁打が出にくい投手寄り", identity: "投手主体・若手台頭型",       stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 4, marketTier: "MID",   basePhase: "BALANCED", pitchWeight: 1.12, batWeight: 0.94, needNote: "投手中心の堅実野球と若手野手育成" },
  "CWS": { name: "ホワイトソックス",   bg: "#27251f", pfHR: 1.10, league: "MLB", parkId: "RATE",        parkNote: "本塁打が出やすい打者寄りの球場",     identity: "全面再建・若手発掘型",       stylePool: ["YOUTH", "BALANCED"],   teamStrength: 2, marketTier: "MID",   basePhase: "SELLER",   pitchWeight: 0.86, batWeight: 0.88, needNote: "ドラフト中心の再建期・即戦力飢渇" },
  // AL 西地区
  "HOU": { name: "アストロズ",         bg: "#eb6e1f", pfHR: 1.10, league: "MLB", parkId: "DAIKIN",      parkNote: "左翼クロフォードボックスが狙い目",   identity: "常勝軍団・選球眼＆投手力型", stylePool: ["VETERAN", "BALANCED"], teamStrength: 5, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.10, batWeight: 1.08, needNote: "PS常連の勝者のメンタリティと投手陣" },
  "SEA": { name: "マリナーズ",         bg: "#005c5c", pfHR: 0.84, league: "MLB", parkId: "TMOBILE",     parkNote: "海風と湿気でMLB屈指の投手有利球場", identity: "最強先発ローテ・打線課題型", stylePool: ["DEFENSE", "BALANCED"], teamStrength: 4, marketTier: "MID",   basePhase: "BALANCED", pitchWeight: 1.18, batWeight: 0.90, needNote: "先発投手王国・打線の得点力向上が急務" },
  "TEX": { name: "レンジャーズ",       bg: "#003278", pfHR: 1.16, league: "MLB", parkId: "GLOBELIFE",   parkNote: "開閉式ドーム・長打が出やすい環境",   identity: "大型補強・攻撃＆先発勝負型", stylePool: ["VETERAN", "OFFENSE"],  teamStrength: 4, marketTier: "BIG",   basePhase: "BALANCED", pitchWeight: 1.00, batWeight: 1.08, needNote: "積極的なFA補強と強力打線の爆発力" },
  "LAA": { name: "エンゼルス",         bg: "#ba0021", pfHR: 1.10, league: "MLB", parkId: "ANGEL",       parkNote: "右翼壁低く本塁打が出やすい球場",     identity: "再建途上・若手抜擢型",       stylePool: ["YOUTH", "OFFENSE"],    teamStrength: 2, marketTier: "MID",   basePhase: "SELLER",   pitchWeight: 0.88, batWeight: 0.94, needNote: "先発・救援の投手陣再建と若手育成" },
  "ATH": { name: "アスレチックス",     bg: "#003831", pfHR: 1.04, league: "MLB", parkId: "SUTTER",      parkNote: "仮本拠地サクラメント・打球飛びやすい", identity: "マネーボール・若手超育成型", stylePool: ["YOUTH", "BALANCED"],  teamStrength: 3, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 0.90, batWeight: 0.96, needNote: "低予算・若手中心の機動的な編成" },
  // NL 東地区
  "PHI": { name: "フィリーズ",         bg: "#e81828", pfHR: 1.18, league: "MLB", parkId: "CITIZENS",    parkNote: "外野が狭く本塁打が量産される球場",   identity: "スター軍団・強打＆先発充実型", stylePool: ["VETERAN", "OFFENSE"], teamStrength: 6, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.10, batWeight: 1.14, needNote: "熱狂的本拠地・スター揃いでWS制覇狙う" },
  "ATL": { name: "ブレーブス",         bg: "#ce1141", pfHR: 1.10, league: "MLB", parkId: "TRUIST",      parkNote: "温暖で長打が出やすいバランス球場",   identity: "長期囲い込み・投打エリート型", stylePool: ["BALANCED", "OFFENSE"], teamStrength: 5, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.10, batWeight: 1.12, needNote: "生え抜き長期契約と圧倒的な選手層" },
  "NYM": { name: "メッツ",             bg: "#002d72", pfHR: 0.98, league: "MLB", parkId: "CITIFIELD",   parkNote: "海風あり・標準〜やや投手寄りの球場", identity: "超大型資金・積極補強＆勝負型", stylePool: ["VETERAN", "OFFENSE"], teamStrength: 5, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.04, batWeight: 1.08, needNote: "球界屈指の資金力で大物FAを積極獲得" },
  "MIA": { name: "マーリンズ",         bg: "#00a3e0", pfHR: 0.85, league: "MLB", parkId: "LOANDEPOT",   parkNote: "広いドーム・本塁打が出にくい投手寄り", identity: "若手投手育成・再建型",     stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 2, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 0.94, batWeight: 0.84, needNote: "投手有望株の育成と打線の底上げ" },
  "WSH": { name: "ナショナルズ",       bg: "#ab0003", pfHR: 1.00, league: "MLB", parkId: "NATIONALS",   parkNote: "標準的な気候・投打バランス型球場",   identity: "若手再建・機動力重視型",     stylePool: ["YOUTH", "BALANCED"],   teamStrength: 3, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 0.92, batWeight: 0.94, needNote: "若手コアの成長を待つ再建フェーズ" },
  // NL 中地区
  "MIL": { name: "ブルワーズ",         bg: "#12284b", pfHR: 1.08, league: "MLB", parkId: "AMERICANFAM", parkNote: "屋根付・やや本塁打が出やすい球場",   identity: "堅守＆救援王国・育成巧者型", stylePool: ["DEFENSE", "YOUTH"],    teamStrength: 5, marketTier: "SMALL", basePhase: "BUYER",    pitchWeight: 1.12, batWeight: 1.00, needNote: "鉄壁の守備・走塁とリリーフ養成力" },
  "CHC": { name: "カブス",             bg: "#0e3386", pfHR: 1.02, league: "MLB", parkId: "WRIGLEY",     parkNote: "ミシガン湖の風で打高/投低が日替わり", identity: "伝統球団・堅守＆バランス型", stylePool: ["BALANCED", "DEFENSE"], teamStrength: 4, marketTier: "BIG",   basePhase: "BALANCED", pitchWeight: 1.04, batWeight: 1.02, needNote: "歴史ある本拠地・投打バランス重視" },
  "STL": { name: "カージナルス",       bg: "#c41e3a", pfHR: 0.94, league: "MLB", parkId: "BUSCH",       parkNote: "やや投手寄り・堅実な展開になりやすい", identity: "伝統の育成・堅実再編型",   stylePool: ["DEFENSE", "BALANCED"], teamStrength: 3, marketTier: "MID",   basePhase: "SELLER",   pitchWeight: 0.98, batWeight: 0.96, needNote: "堅実な守備と中堅・若手の世代交代" },
  "CIN": { name: "レッズ",             bg: "#c6011f", pfHR: 1.26, league: "MLB", parkId: "GREATAMER",   parkNote: "狭く打球が飛ぶMLB屈指の打者天国",   identity: "若手スピード＆長打爆発型",   stylePool: ["YOUTH", "OFFENSE"],    teamStrength: 3, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 0.92, batWeight: 1.04, needNote: "機動力と長打力を活かし投手補強急務" },
  "PIT": { name: "パイレーツ",         bg: "#27251f", pfHR: 0.88, league: "MLB", parkId: "PNCPARK",     parkNote: "左中間が深く本塁打が出にくい美球場", identity: "剛腕若手育成・貧打再建型", stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 3, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 1.06, batWeight: 0.86, needNote: "若手先発陣は強力・野手の長打力不足" },
  // NL 西地区
  "LAD": { name: "ドジャース",         bg: "#005a9c", pfHR: 1.08, league: "MLB", parkId: "DODGER",      parkNote: "投打にバランスの良い名門スタジアム", identity: "銀河系軍団・資金＆育成最強型", stylePool: ["VETERAN", "OFFENSE"], teamStrength: 6, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.16, batWeight: 1.20, needNote: "圧倒的資金力と育成力で連覇を狙う" },
  "SD":  { name: "パドレス",           bg: "#2f241d", pfHR: 0.90, league: "MLB", parkId: "PETCO",       parkNote: "海風で打球が伸びにくい投手寄り球場", identity: "積極トレード・スター集結型", stylePool: ["VETERAN", "DEFENSE"],  teamStrength: 5, marketTier: "BIG",   basePhase: "BUYER",    pitchWeight: 1.10, batWeight: 1.06, needNote: "勝利への執念と強力ブルペン＆スター" },
  "ARI": { name: "ダイヤモンドバックス", bg: "#a71930", pfHR: 1.06, league: "MLB", parkId: "CHASE",     parkNote: "砂漠気候・外野広く長打が出やすい",   identity: "機動破壊・若手躍動型",       stylePool: ["OFFENSE", "YOUTH"],    teamStrength: 4, marketTier: "MID",   basePhase: "BALANCED", pitchWeight: 0.98, batWeight: 1.08, needNote: "スピード＆積極走塁と先発陣の補強" },
  "SF":  { name: "ジャイアンツ",       bg: "#fd5a1e", pfHR: 0.78, league: "MLB", parkId: "ORACLE",      parkNote: "湾岸の強風と広い右中間で超投手有利", identity: "投手力＆守備重視・堅実型",   stylePool: ["DEFENSE", "BALANCED"], teamStrength: 4, marketTier: "BIG",   basePhase: "BALANCED", pitchWeight: 1.08, batWeight: 0.92, needNote: "投手有利の球場を活かした守備野球" },
  "COL": { name: "ロッキーズ",         bg: "#33006f", pfHR: 1.38, league: "MLB", parkId: "COORS",       parkNote: "標高1600mの空気の薄さで超打者天国", identity: "打者天国・投手受難の再建型", stylePool: ["OFFENSE", "YOUTH"],    teamStrength: 2, marketTier: "SMALL", basePhase: "SELLER",   pitchWeight: 0.78, batWeight: 1.06, needNote: "高地の打撃天国・投手陣の整備が永遠の課題" }
};

const kboTeamsData = {
  "LG":  { name: "LGツインズ",         bg: "#c30452", pfHR: 0.78, league: "KBO", parkId: "JAMSIL",   parkNote: "韓国最大の広さを誇る超投手有利球場",   identity: "蚕室の堅守・機動力＆投手型", stylePool: ["DEFENSE", "BALANCED"], teamStrength: 6, pitchWeight: 1.14, batWeight: 1.06, needNote: "広い蚕室を制する機動力と盤石ブルペン" },
  "OB":  { name: "斗山ベアーズ",       bg: "#131230", pfHR: 0.78, league: "KBO", parkId: "JAMSIL",   parkNote: "LGと共用する広大な超投手有利球場",     identity: "名門育成・守備＆底力型",     stylePool: ["DEFENSE", "YOUTH"],    teamStrength: 4, pitchWeight: 1.04, batWeight: 0.98, needNote: "堅実なセンターラインと生え抜き育成" },
  "KT":  { name: "KTウィズ",           bg: "#1a1a1a", pfHR: 1.12, league: "KBO", parkId: "SUWON",    parkNote: "やや打者有利の屋外スタジアム",         identity: "先発王国・勝負強いベテラン型", stylePool: ["VETERAN", "BALANCED"], teamStrength: 4, pitchWeight: 1.08, batWeight: 1.00, needNote: "先発ローテの安定感と終盤の勝負強さ" },
  "SSG": { name: "SSGランダーズ",      bg: "#ce0e2d", pfHR: 1.32, league: "KBO", parkId: "INCHEON",  parkNote: "海風と狭い外野で本塁打量産球場",     identity: "一発長打・ベテラン積極型",   stylePool: ["OFFENSE", "VETERAN"],  teamStrength: 4, pitchWeight: 0.94, batWeight: 1.12, needNote: "本塁打攻勢の打線・先発陣の若返り課題" },
  "SS":  { name: "サムスン・ライオンズ", bg: "#074ca1", pfHR: 1.42, league: "KBO", parkId: "DAEGU",  parkNote: "KBO屈指の狭さと気候で超打者天国",     identity: "大砲打線・打撃爆発＆再興型", stylePool: ["OFFENSE", "YOUTH"],    teamStrength: 5, pitchWeight: 0.96, batWeight: 1.16, needNote: "ライオンズパークの長打力とリリーフ強化" },
  "KIA": { name: "起亜タイガース",     bg: "#ea0029", pfHR: 1.06, league: "KBO", parkId: "GWANGJU",  parkNote: "標準〜やや打者有利の天然芝球場",       identity: "人気No.1・投打充実＆常勝型", stylePool: ["OFFENSE", "BALANCED"], teamStrength: 6, pitchWeight: 1.10, batWeight: 1.16, needNote: "最強クラスの打線と厚い選手層" },
  "LT":  { name: "ロッテ・ジャイアンツ", bg: "#041e42", pfHR: 1.04, league: "KBO", parkId: "SAJIK",  parkNote: "熱狂的釜山の本拠地・標準的な球場",   identity: "情熱打線・再建＆攻撃型",     stylePool: ["OFFENSE", "YOUTH"],    teamStrength: 3, pitchWeight: 0.90, batWeight: 1.02, needNote: "熱い応援を背に投手陣の安定が急務" },
  "HH":  { name: "ハンファ・イーグルス", bg: "#f37321", pfHR: 1.10, league: "KBO", parkId: "DAEJEON",parkNote: "新球場へ移行・やや打者寄りの環境",     identity: "剛腕育成・積極投資再建型",   stylePool: ["YOUTH", "VETERAN"],    teamStrength: 4, pitchWeight: 1.04, batWeight: 0.94, needNote: "強力若手投手陣と打線の主軸補強" },
  "NC":  { name: "NCダイノス",         bg: "#315288", pfHR: 1.16, league: "KBO", parkId: "CHANGWON", parkNote: "最新鋭球場・本塁打が出やすい環境",     identity: "データ＆長打・中堅実力型",   stylePool: ["OFFENSE", "BALANCED"], teamStrength: 3, pitchWeight: 0.94, batWeight: 1.04, needNote: "長打力ある打線と先発ローテの厚み確保" },
  "WO":  { name: "キウム・ヒーローズ",   bg: "#820024", pfHR: 0.96, league: "KBO", parkId: "GOCHEOK",  parkNote: "韓国唯一のドーム球場・気候影響なし",   identity: "超育成＆MLB輩出・再建型",    stylePool: ["YOUTH", "BALANCED"],   teamStrength: 2, pitchWeight: 0.88, batWeight: 0.90, needNote: "若手への積極的な出場機会と育成重視" }
};

const cpblTeamsData = {
  "CTBC": { name: "中信兄弟",         bg: "#b7791f", pfHR: 1.12, league: "CPBL", parkId: "TAICHUNG",    parkNote: "風の影響を受けやすく打球伸びる球場", identity: "常勝人気・投打完璧＆堅守型", stylePool: ["DEFENSE", "VETERAN"],  teamStrength: 6, pitchWeight: 1.14, batWeight: 1.12, needNote: "黄金時代の戦力・守備力と投手陣の厚み" },
  "UL":   { name: "統一ライオンズ",   bg: "#ea580c", pfHR: 1.06, league: "CPBL", parkId: "TAINAN",      parkNote: "歴史ある屋外球場・海風あり",         identity: "老舗名門・攻撃＆先発安定型", stylePool: ["BALANCED", "OFFENSE"], teamStrength: 5, pitchWeight: 1.06, batWeight: 1.10, needNote: "伝統の育成力と強力な外野・先発陣" },
  "RM":   { name: "楽天モンキーズ",   bg: "#9e1b32", pfHR: 1.18, league: "CPBL", parkId: "TAOYUAN",     parkNote: "強風と湿気・CPBL屈指の打者有利",     identity: "猛打爆発・攻撃全振り型",     stylePool: ["OFFENSE", "BALANCED"], teamStrength: 4, pitchWeight: 0.94, batWeight: 1.14, needNote: "強力打線の破壊力・救援陣の再整備" },
  "WC":   { name: "味全ドラゴンズ",   bg: "#c8102e", pfHR: 1.04, league: "CPBL", parkId: "TAIPEI_DOME", parkNote: "台北ドーム主戦・快適で標準的な環境", identity: "新鋭王者・投手＆機動力型",   stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 5, pitchWeight: 1.12, batWeight: 0.98, needNote: "若きエース陣と機動力を武器に連覇狙う" },
  "FG":   { name: "富邦ガーディアンズ", bg: "#004b9b", pfHR: 1.10, league: "CPBL", parkId: "XINZHUANG", parkNote: "熱狂的ファン・標準〜やや打者寄り",   identity: "大型補強・再建挑戦型",       stylePool: ["VETERAN", "YOUTH"],    teamStrength: 3, pitchWeight: 0.96, batWeight: 0.90, needNote: "ブルペンは堅実・得点力と若手の開花が急務" },
  "TSG":  { name: "台鋼ホークス",     bg: "#006a4e", pfHR: 1.02, league: "CPBL", parkId: "CHENGQING",   parkNote: "南部の広大な球場・比較的標準的",     identity: "新規参入・超若手育成型",     stylePool: ["YOUTH", "DEFENSE"],    teamStrength: 2, pitchWeight: 0.88, batWeight: 0.90, needNote: "一軍経験値を積む発展途上の若手中心" }
};

const typeData = {
  slugger:    { name: "スラッガー",         init: { contact: 26, power: 50, eye: 28, speed: 30, defense: 24, arm: 48 }, growth: { contact: 1.5, power: 4.5, eye: 1.5, speed: 0.5, defense: 1.0, arm: 0.5 }, guarantee: ["power"], guaranteeMin: 62 },
  contact:    { name: "アベレージヒッター", init: { contact: 45, power: 20, eye: 35, speed: 43, defense: 25, arm: 38 }, growth: { contact: 4.5, power: 1.0, eye: 3.5, speed: 1.0, defense: 1.5, arm: 0.5 }, guarantee: ["contact", "eye"], guaranteeMin: 62 },
  speedstar:  { name: "スピードスター",     init: { contact: 34, power: 12, eye: 24, speed: 62, defense: 36, arm: 38 }, growth: { contact: 2.8, power: 0.5, eye: 2.2, speed: 4.2, defense: 2.8, arm: 0.5 }, guarantee: ["speed"], guaranteeMin: 62 },
  defender:   { name: "守備職人",           init: { contact: 20, power: 15, eye: 24, speed: 48, defense: 48, arm: 51 }, growth: { contact: 1.5, power: 0.5, eye: 1.5, speed: 1.0, defense: 5.0, arm: 1.0 }, guarantee: ["defense", "arm"], guaranteeMin: 62 },
  athlete:    { name: "アスリート",         init: { contact: 22, power: 33, eye: 19, speed: 54, defense: 28, arm: 50 }, growth: { contact: 2.5, power: 2.5, eye: 1.5, speed: 0.8, defense: 2.5, arm: 0.8 }, guarantee: ["speed", "arm", "power"], guaranteeMin: 62 },
  allRounder: { name: "バランス型",         init: { contact: 34, power: 33, eye: 34, speed: 36, defense: 33, arm: 36 }, growth: { contact: 2.5, power: 2.5, eye: 2.5, speed: 1.0, defense: 2.5, arm: 1.0 }, guarantee: ["contact", "power", "eye", "defense"], guaranteeMin: 62 }
};
Object.defineProperty(typeData, "leadoff", { value: typeData.contact, enumerable: false });

const pitcherTypeData = {
  powerPitcher:    { name: "速球派",     init: { velocity: 48, control: 26, stamina: 38, breaking: 34, recovery: 34, defense: 30 }, growth: { velocity: 4.2, control: 1.2, stamina: 2.2, breaking: 2.2, recovery: 1.2, defense: 0.8 }, guarantee: ["velocity"], guaranteeMin: 62 },
  controlPitcher:  { name: "技巧派",     init: { velocity: 28, control: 48, stamina: 36, breaking: 34, recovery: 30, defense: 34 }, growth: { velocity: 1.2, control: 4.5, stamina: 2.0, breaking: 2.0, recovery: 1.0, defense: 1.5 }, guarantee: ["control"], guaranteeMin: 62 },
  sinkerAce:       { name: "軟投派",     init: { velocity: 26, control: 38, stamina: 32, breaking: 48, recovery: 32, defense: 34 }, growth: { velocity: 1.2, control: 2.8, stamina: 1.5, breaking: 4.5, recovery: 1.0, defense: 1.2 }, guarantee: ["breaking"], guaranteeMin: 62 },
  ironman:         { name: "本格派",     init: { velocity: 35, control: 28, stamina: 50, breaking: 25, recovery: 44, defense: 28 }, growth: { velocity: 2.0, control: 1.5, stamina: 4.2, breaking: 1.2, recovery: 2.5, defense: 0.8 }, guarantee: ["stamina", "recovery"], guaranteeMin: 62 },
  doctorK:         { name: "ドクターK型", init: { velocity: 46, control: 24, stamina: 30, breaking: 48, recovery: 34, defense: 28 }, growth: { velocity: 3.5, control: 1.0, stamina: 1.5, breaking: 3.8, recovery: 1.4, defense: 0.8 }, guarantee: ["velocity", "breaking"], guaranteeMin: 62 },
  allRoundPitcher: { name: "バランス型", init: { velocity: 35, control: 35, stamina: 35, breaking: 35, recovery: 35, defense: 35 }, growth: { velocity: 2.2, control: 2.2, stamina: 2.2, breaking: 2.2, recovery: 1.6, defense: 1.6 }, guarantee: ["velocity", "control", "stamina", "breaking"], guaranteeMin: 62 }
};

const posInitModData = {
  C:  { power: -4, eye: 3, speed: -9, defense: 4, arm: 8 },
  "1B": { contact: 3, power: 7, eye: 2, speed: -5, defense: -5, arm: -2 },
  "2B": { contact: 3, power: -6, speed: 4, defense: 5, arm: -4 },
  "3B": { power: 5, speed: -5, defense: -4, arm: 6 },
  SS: { contact: -2, power: -8, speed: 4, defense: 6, arm: 2 },
  OF: { power: 3, speed: 3, defense: -5, arm: 1 },
  SP: { velocity: -2, control: -2, stamina: 10, breaking: -2, recovery: -2 },
  RP: { velocity: 6, stamina: -12, breaking: 4, recovery: 4 },
  CP: { velocity: 8, control: 2, stamina: -14, breaking: 4, recovery: 2 }
};

/**
 * 選手作成時の弱点・クセ定義（初期OVRを保ったまま長所とトレードオフで個性を出す）。
 */
const weaknessData = {
  none:         { name: "標準",           isPitcher: null,  icon: "⚖️", desc: "クセのない標準型",           initMod: {},                                          growthMult: {} },
  // 野手用（5種）
  lowContact:   { name: "粗削り",         isPitcher: false, icon: "💥", desc: "確実性△・一発と強肩○",     initMod: { contact: -10, power: 7, arm: 3 },            growthMult: { contact: 0.85, power: 1.12, arm: 1.06 } },
  slowFoot:     { name: "鈍足",           isPitcher: false, icon: "🐢", desc: "足△・巧打と選球眼○",       initMod: { speed: -10, contact: 5, eye: 5 },            growthMult: { speed: 0.80, contact: 1.10, eye: 1.10 } },
  poorFielding: { name: "守備難",         isPitcher: false, icon: "🩹", desc: "守備△・打撃センス○",       initMod: { defense: -7, arm: -3, contact: 6, eye: 4 },  growthMult: { defense: 0.82, contact: 1.10, eye: 1.08 } },
  armSpeedType: { name: "身体能力特化",   isPitcher: false, icon: "⚡", desc: "ミート△・脚と肩○",         initMod: { contact: -10, speed: 5, arm: 5 },          growthMult: { contact: 0.82, speed: 1.10, arm: 1.10 } },
  slapHitter:   { name: "非力・短打型",   isPitcher: false, icon: "🧱", desc: "長打△・巧打と俊足○",       initMod: { power: -10, contact: 6, speed: 4 },          growthMult: { power: 0.80, contact: 1.12, speed: 1.08 } },
  // 投手用（5種）
  wildPitch:    { name: "ノーコン",       isPitcher: true,  icon: "🔥", desc: "制球△・剛速球と変化○",     initMod: { control: -10, velocity: 6, breaking: 4 },    growthMult: { control: 0.82, velocity: 1.12, breaking: 1.08 } },
  slowBall:     { name: "軟投・遅球",     isPitcher: true,  icon: "🌀", desc: "球速△・変化球と制球○",     initMod: { velocity: -10, breaking: 6, control: 4 },    growthMult: { velocity: 0.80, breaking: 1.12, control: 1.10 } },
  lowStamina:   { name: "スタミナ不足",   isPitcher: true,  icon: "💨", desc: "スタミナ△・球速と変化○",   initMod: { stamina: -10, velocity: 6, breaking: 4 },    growthMult: { stamina: 0.82, velocity: 1.10, breaking: 1.08 } },
  fragileBody:  { name: "虚弱",           isPitcher: true,  icon: "🧊", desc: "回復△・制球と変化球○",     initMod: { recovery: -10, control: 5, breaking: 5 },    growthMult: { recovery: 0.82, control: 1.10, breaking: 1.10 } },
  straightOnly: { name: "直球ゴリ押し",   isPitcher: true,  icon: "🎈", desc: "変化球△・剛球とスタミナ○", initMod: { breaking: -10, velocity: 6, stamina: 4 },    growthMult: { breaking: 0.80, velocity: 1.12, stamina: 1.08 } }
};

/**
 * ポジション×アピールポイント×弱点に応じた初期基準能力マップを返す（下限8〜上限80）。
 * @param {string} posKey
 * @param {string} typeKey
 * @param {string} [weaknessKey]
 * @returns {Record<string, number>}
 */
function getPosAdjustedInitStats(posKey, typeKey, weaknessKey = "none") {
  const isP = posKey === "SP" || posKey === "RP" || posKey === "CP";
  const tMap = isP ? pitcherTypeData : typeData;
  const fallback = isP ? pitcherTypeData.powerPitcher : typeData.contact;
  const tData = tMap[typeKey] || fallback;
  const mod = posInitModData[posKey] || {};
  const wData = (typeof weaknessData !== "undefined" && weaknessData[weaknessKey]) ? weaknessData[weaknessKey] : null;
  const wMod = (wData && (wData.isPitcher === null || wData.isPitcher === isP)) ? (wData.initMod || {}) : {};
  const result = {};
  Object.keys(tData.init).forEach(k => {
    const raw = (tData.init[k] || 25) + (mod[k] || 0) + (wMod[k] || 0);
    result[k] = Math.max(8, Math.min(80, raw));
  });
  return result;
}

const signaturePitchPools = {
  "速球派":         ["伸びるストレート", "縦スライダー", "スプリット", "フォーク"],
  "技巧派":         ["チェンジアップ", "カットボール", "ツーシーム", "カーブ"],
  "軟投派":         ["スライダー", "パーム", "ナックルカーブ", "シンカー"],
  "本格派":         ["シンカー", "シュート", "ドロップカーブ", "ツーシーム"],
  "ドクターK型":    ["フォーク", "縦スライダー", "スプリット", "高速スライダー"],
  "バランス型":     ["スライダー", "フォーク", "チェンジアップ", "カットボール", "カーブ"],
  // 旧セーブ互換キー
  "ブルペン速球派": ["スプリット", "高速スライダー", "カットボール", "剛速球"],
  "剛腕本格派":     ["伸びるストレート", "縦スライダー", "スプリット", "フォーク"],
  "精密機械":       ["チェンジアップ", "カットボール", "ツーシーム", "カーブ"],
  "技巧派変化球":   ["スライダー", "パーム", "ナックルカーブ", "シンカー"],
  "鉄腕タフネス":   ["シンカー", "シュート", "ドロップカーブ", "ツーシーム"],
  "剛球リリーフ":   ["スプリット", "高速スライダー", "カットボール", "剛速球"],
  "万能エース":     ["スライダー", "フォーク", "チェンジアップ", "カットボール", "カーブ"]
};

function getSignaturePitch(p) {
  if (!p || !p.isPitcher) return "";
  if (p.signaturePitch) return p.signaturePitch;
  const pool = signaturePitchPools[p.type] || signaturePitchPools["バランス型"];
  p.signaturePitch = pool[Math.floor(Math.random() * pool.length)];
  return p.signaturePitch;
}

const posData = {
  "C":  { name: "捕手",     uzrAdj: 12.5,  defLoad: 1.35, isPitcher: false },
  "1B": { name: "一塁手",   uzrAdj: -12.5, defLoad: 0.85, isPitcher: false },
  "2B": { name: "二塁手",   uzrAdj: 2.5,   defLoad: 1.05, isPitcher: false },
  "3B": { name: "三塁手",   uzrAdj: 2.5,   defLoad: 1.05, isPitcher: false },
  "SS": { name: "遊撃手",   uzrAdj: 7.5,   defLoad: 1.15, isPitcher: false },
  "OF": { name: "外野手",   uzrAdj: -5.0,  defLoad: 1.00, isPitcher: false },
  "DH": { name: "指名打者", uzrAdj: 0,     defLoad: 0.70, isPitcher: false },
  "SP": { name: "先発投手", uzrAdj: 0,     defLoad: 1.00, isPitcher: true, role: "SP" },
  "RP": { name: "中継ぎ投手", uzrAdj: 0,   defLoad: 1.00, isPitcher: true, role: "RP" },
  "CP": { name: "抑え投手", uzrAdj: 0,     defLoad: 1.00, isPitcher: true, role: "CP" }
};

const conditionData = [
  { name: "絶好調", mod: 1.15, bg: "#c53030", color: "white" },
  { name: "好調",   mod: 1.07, bg: "#dd6b20", color: "white" },
  { name: "普通",   mod: 1.00, bg: "#38a169", color: "white" },
  { name: "不調",   mod: 0.93, bg: "#3182ce", color: "white" },
  { name: "絶不調", mod: 0.85, bg: "#718096", color: "white" }
];

const injuryResilienceData = {
  A: { rank: "A", label: "鉄人(超頑丈)", mult: 0.45, heavyMod: 0.6, bg: "#0d9488", color: "white" },
  B: { rank: "B", label: "丈夫",         mult: 0.75, heavyMod: 0.85, bg: "#2563eb", color: "white" },
  C: { rank: "C", label: "普通",         mult: 1.00, heavyMod: 1.0, bg: "#64748b", color: "white" },
  D: { rank: "D", label: "やや脆い",     mult: 1.45, heavyMod: 1.2, bg: "#d97706", color: "white" },
  E: { rank: "E", label: "ガラス体質",   mult: 2.00, heavyMod: 1.45, bg: "#dc2626", color: "white" }
};

const curveData = {
  super_early: { name: "早熟・閃光型",   peakStart: 23, peakEnd: 25, declineStart: 27, targetRetire: 33, earlyMult: 1.45, burstMult: 1.65, declineMult: 1.35 },
  early:       { name: "早熟・持続型",   peakStart: 24, peakEnd: 28, declineStart: 30, targetRetire: 36, earlyMult: 1.10, burstMult: 1.35, declineMult: 1.00 },
  normal:      { name: "普通・王道型",   peakStart: 26, peakEnd: 29, declineStart: 31, targetRetire: 37, earlyMult: 0.70, burstMult: 1.25, declineMult: 1.00 },
  steady:      { name: "安定・長期型",   peakStart: 25, peakEnd: 31, declineStart: 33, targetRetire: 40, earlyMult: 0.85, burstMult: 1.05, declineMult: 0.70 },
  late:        { name: "大器晩成型",     peakStart: 30, peakEnd: 33, declineStart: 35, targetRetire: 40, earlyMult: 0.55, burstMult: 1.55, declineMult: 1.05 },
  super_late:  { name: "超晩成・鉄人型", peakStart: 32, peakEnd: 35, declineStart: 37, targetRetire: 42, earlyMult: 0.65, burstMult: 1.25, declineMult: 0.72 }
};

const managerStyleData = {
  BALANCED: { key: "BALANCED", label: "⚖️ バランス型", shortLabel: "⚖️バランス", color: "#334155", borderColor: "#cbd5e1", desc: "能力と実績をバランスよく評価する標準的な起用方針" },
  OFFENSE:  { key: "OFFENSE",  label: "🔥 攻撃重視型", shortLabel: "🔥攻撃重視", color: "#c2410c", borderColor: "#fdba74", desc: "野手は打力（ミート・パワー）、投手は球威・変化球を重視" },
  DEFENSE:  { key: "DEFENSE",  label: "🛡️ 守備機動型", shortLabel: "🛡️守備機動", color: "#0f766e", borderColor: "#99f6e4", desc: "野手は守備・走力・サブポジ、投手は制球・守備を重視" },
  YOUTH:    { key: "YOUTH",    label: "🌱 若手育成型", shortLabel: "🌱若手育成", color: "#15803d", borderColor: "#86efac", desc: "25歳以下の若手を積極起用し、32歳以上にはややシビア" },
  VETERAN:  { key: "VETERAN",  label: "👑 実績重視型", shortLabel: "👑実績重視", color: "#b45309", borderColor: "#fcd34d", desc: "28歳以上の実績組を厚遇し、23歳以下の若手起用は慎重" }
};

const statNamesJP = {
  contact: "ミート",
  power: "パワー",
  eye: "選球眼",
  speed: "走力",
  arm: "肩力",
  defense: "守備力"
};

const pitcherStatNamesJP = {
  velocity: "球速",
  control: "制球",
  stamina: "スタミナ",
  breaking: "変化球",
  recovery: "回復",
  defense: "守備"
};

function getStatNamesJP(isPitcherOverride = null) {
  const isP = isPitcherOverride !== null ? isPitcherOverride : Boolean(typeof player !== "undefined" && player && player.isPitcher);
  return isP ? pitcherStatNamesJP : statNamesJP;
}

function getStatKeys(isPitcherOverride = null) {
  return Object.keys(getStatNamesJP(isPitcherOverride));
}

const batterToPitcherKeyMap = {
  contact: "control",
  power: "velocity",
  eye: "breaking",
  speed: "stamina",
  defense: "defense",
  arm: "recovery"
};

function resolveStatKey(key) {
  if (typeof player !== "undefined" && player && player.isPitcher && !(key in pitcherStatNamesJP)) {
    return batterToPitcherKeyMap[key] || "velocity";
  }
  return key;
}

function addStat(key, delta) {
  const k = resolveStatKey(key);
  const validKeys = getStatNamesJP();
  if (typeof player === "undefined" || !player || !player.stats || !(k in validKeys)) {
    return;
  }
  const cur = player.stats[k] || 0;
  if (delta > 0) {
    const nextVal = Math.max(1, Math.min(100, cur + delta));
    player.stats[k] = nextVal;
    if (player.potentials && typeof player.potentials[k] === 'number' && nextVal > player.potentials[k]) {
      player.potentials[k] = nextVal;
    }
  } else {
    player.stats[k] = Math.max(1, Math.min(100, cur + delta));
  }
}

function addPot(key, delta) {
  const k = resolveStatKey(key);
  player.potentials[k] = Math.max(1, Math.min(100, (player.potentials[k] || 0) + delta));
}

function addTrust(delta) {
  player.managerTrust = Math.max(0, Math.min(100, player.managerTrust + delta));
}

function addFan(delta) {
  player.fanSupport = Math.max(0, Math.min(100, player.fanSupport + delta));
}

/**
 * 調子を段階的に変化させる（正で好調方向、負で不調方向）。
 * @param {number} steps
 */
function shiftCondition(steps) {
  player.conditionIdx = Math.max(0, Math.min(conditionData.length - 1, player.conditionIdx - steps));
}

function pickRandomStats(count) {
  const keys = [...getStatKeys()];
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys.slice(0, count);
}

function isPitcherNow() {
  return Boolean(typeof player !== "undefined" && player && player.isPitcher);
}

function formatEventForRole(ev) {
  const isP = isPitcherNow();
  if (!isP) return ev;
  return {
    ...ev,
    title: ev.pTitle || ev.title,
    text: ev.pText || ev.text,
    choices: (ev.choices || []).map(c => ({
      ...c,
      label: c.pLabel || c.label
    }))
  };
}

function withPaidCost(cost, handler) {
  return () => {
    if (!spendFunds(cost)) {
      return `資金が不足しているため見送りました（必要: ${formatMoney(cost)}円 / 所持金: ${formatMoney(getFunds())}円）。`;
    }
    return handler();
  };
}

/** シーズン中イベント（全11種） */
const seasonEvents = [
  {
    title: "📺 テレビ局からの密着オファー",
    text: "地元テレビ局から、休日の密着バラエティ番組への出演オファーが来ました。どうしますか？",
    choices: [
      {
        label: "オファーを受ける（70%: 支持率+15・調子↓ / 30%: 支持率-10・調子↓）",
        action: () => {
          shiftCondition(-1);
          if (Math.random() < 0.70) {
            addFan(15);
            return "番組での飾らない姿が好印象を与え、人気が急上昇！ただし休養が取れず少し疲れが溜まったようだ。";
          }
          addFan(-10);
          return "不用意な一言がSNSで切り取られてプチ炎上…。休養も取れず疲労だけが残った。";
        }
      },
      {
        label: "野球に集中して断る（監督信頼+8）",
        action: () => {
          addTrust(8);
          return "野球への真摯な姿勢が評価され、首脳陣からの信頼が上がった！";
        }
      }
    ]
  },
  {
    title: "🤕 身体の軽い違和感",
    text: "太ももに軽い張りを感じます。しかし、チームは現在重要な連戦の真っ最中です。",
    choices: [
      {
        label: "痛みを隠して強行出場（75%: 監督信頼+15 / 25%: ケガ離脱20〜45試合）",
        action: () => {
          if (Math.random() < 0.75) {
            addTrust(15);
            return "痛みに耐えてグラウンドに立ち続け、鉄人ぶりが首脳陣から高く評価された！";
          }
          player.injuryGamesLeft = 20 + Math.floor(Math.random() * 26);
          return `<span style="color:#c53030; font-weight:bold;">無理がたたり、故障を悪化させてしまった…！（全治${player.injuryGamesLeft}試合）</span>`;
        }
      },
      {
        label: "トレーナーに報告して休む（調子「普通」にリセット / 監督信頼-8）",
        action: () => {
          player.conditionIdx = 2;
          addTrust(-8);
          return "大事をとって休養しコンディションを整えたが、首脳陣からは少し物足りなく思われたようだ。";
        }
      }
    ]
  },
  {
    title: "🎁 球界大先輩からの急な食事の誘い",
    text: "夜、球界のレジェンドOBから「今から食事に行こう」と急な誘いの連絡が来ました。次の試合や練習に向けてコンディションも気になるところです。",
    choices: [
      {
        label: "参加して配球論を聞く（70%: 選球眼+2・支持率+5・調子↓ / 30%: 支持率+5・調子↓↓）",
        pLabel: "参加して配球論を聞く（70%: 変化球+2・支持率+5・調子↓ / 30%: 支持率+5・調子↓↓）",
        action: () => {
          addFan(5);
          if (Math.random() < 0.70) {
            addStat("eye", 2);
            shiftCondition(-1);
            return isPitcherNow()
              ? "レジェンドから緩急と変化球の極意を教わったが、夜遅くまで付き合わされ寝不足気味になった。"
              : "レジェンドから配球の極意を教わったが、夜遅くまで付き合わされ寝不足気味になった。";
          }
          shiftCondition(-2);
          return "親交は深まったものの深酒してしまい、翌日はひどい二日酔いでプレーに集中できなかった…。";
        }
      },
      {
        label: "丁重に断って宿舎で睡眠をとる（監督信頼+5 / 調子↑）",
        action: () => {
          addTrust(5);
          shiftCondition(1);
          return "プロとしての節制を評価され、万全のコンディションを整えることができた！";
        }
      }
    ]
  },
  {
    title: "⚡ 打撃フォームの重大な決断",
    condition: (p) => !p.isPitcher,
    text: "打撃コーチから「今のままだと壁にぶつかる。思い切って新しいフォームに改造してみないか？」と提案されました。",
    choices: [
      {
        label: "コーチの助言を受け入れて改造する（20%: 開眼 / 45%: 手応え / 35%: 迷走）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat("contact", 3);
            addStat("power", 3);
            return "フォーム改造で打撃開眼！ミート・パワーともに飛躍的に向上した！";
          }
          if (r < 0.65) {
            addStat("contact", 2);
            addStat("power", 1);
            return "新しいフォームに確かな手応えを掴み、打撃の精度と力強さが増した！";
          }
          addStat("contact", -2);
          addStat("eye", -1);
          return "フォームをいじりすぎて感覚が迷走…。ミートと選球眼を落としてしまった。";
        }
      },
      {
        label: "自分のスタイルを貫く（支持率+5 / 監督信頼-5）",
        action: () => {
          addFan(5);
          addTrust(-5);
          return "コーチとは意見が分かれたが自分の打撃を貫いた。ファンからは「ブレない姿勢」と支持された。";
        }
      }
    ]
  },
  {
    title: "🎤 ヒーローインタビューでのコメント",
    text: "劇的なサヨナラ打を放ち、お立ち台に上がりました。スタンドのファンに向けてどうコメントしますか？",
    pText: "圧巻の快投でチームの勝利に貢献し、お立ち台に上がりました。スタンドのファンに向けてどうコメントしますか？",
    choices: [
      {
        label: "ビッグマウスで観客を煽る（65%: 支持率+25・監督信頼-5 / 35%: 支持率-10・監督信頼-12）",
        action: () => {
          if (Math.random() < 0.65) {
            addFan(25);
            addTrust(-5);
            return "スター性全開のビッグマウスが炸裂！監督は苦笑いだったが、熱狂的なファンが一気に増えた！";
          }
          addFan(-10);
          addTrust(-12);
          return "発言が空回りして観客や首脳陣の反感を買ってしまった…。";
        }
      },
      {
        label: "謙虚にチームメイトとファンを称える（支持率+8 / 監督信頼+5）",
        action: () => {
          addFan(8);
          addTrust(5);
          return "模範的な優等生コメントで、ファンからも首脳陣からも好感度を獲得した！";
        }
      }
    ]
  },
  {
    title: "🍺 週刊誌の突撃取材",
    text: "オフの日に繁華街を歩いていると、週刊誌の記者が声をかけてきました。少しきわどい質問を投げかけられています。",
    choices: [
      {
        label: "笑顔で神対応して煙に巻く（75%: 支持率+12・調子↓ / 25%: 支持率-8・調子↓）",
        action: () => {
          shiftCondition(-1);
          if (Math.random() < 0.75) {
            addFan(12);
            return "見事な切り返しで記者を感心させ神対応と絶賛されたが、気疲れで少し調子を落とした。";
          }
          addFan(-8);
          return "記事で悪意ある切り抜き方をされてしまい、ファンからの誤解を受けて疲弊した…。";
        }
      },
      {
        label: "ノーコメントを貫き練習へ向かう（監督信頼+6 / 支持率-5）",
        action: () => {
          addTrust(6);
          addFan(-5);
          return "余計な波風を立てず黙々と練習へ向かい、首脳陣からの評価が上がった。";
        }
      }
    ]
  },
  {
    title: "🌙 夜間の居残り特訓の誘い",
    text: "打撃コーチから「今から室内練習場で納得いくまで付き合うぞ」と夜間練習に誘われました。",
    pText: "投手コーチから「今からブルペンで納得いくまで付き合うぞ」と夜間投球練習に誘われました。",
    choices: [
      {
        label: "深夜まで室内練習場で打ち込む（75%: ミート+2・監督信頼+10・調子↓ / 25%: 監督信頼+8・調子↓↓）",
        pLabel: "深夜までブルペンで投げ込む（75%: 制球+2・監督信頼+10・調子↓ / 25%: 監督信頼+8・調子↓↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addStat("contact", 2);
            addTrust(10);
            shiftCondition(-1);
            return isPitcherNow()
              ? "深夜までブルペンで投げ込み、確かなリリースと制球の感覚を掴んだ！ただし少し疲労が残った。"
              : "深夜まで室内練習場で打ち込み、確かな打撃の感覚を掴んだ！ただし少し疲労が残った。";
          }
          addTrust(8);
          shiftCondition(-2);
          return "熱心さは評価されたものの、オーバーワークでコンディションを大きく落としてしまった。";
        }
      },
      {
        label: "「明日に備えて休みます」と断る（調子↑ / 監督信頼-3）",
        action: () => {
          shiftCondition(1);
          addTrust(-3);
          return "しっかりと睡眠を取り、疲労をリフレッシュして翌日の試合へ備えた。";
        }
      }
    ]
  },
  {
    title: "⚾ 相手エースの徹底した内角攻め",
    condition: (p) => !p.isPitcher,
    text: "相手エースがこちらの弱点であるインコースへ厳しいボールを執拗に投げ込んできます。",
    choices: [
      {
        label: "強気で踏み込んで打ち返す（85%: パワー+2・支持率+5 / 15%: 死球でケガ10〜20試合）",
        action: () => {
          if (Math.random() < 0.85) {
            addStat("power", 2);
            addFan(5);
            return "度胸満点のフルスイングで相手エースを粉砕！球場が大歓声に包まれた！";
          }
          player.injuryGamesLeft = 10 + Math.floor(Math.random() * 11);
          return `<span style="color:#c53030; font-weight:bold;">内角球を避けきれず死球を受け、負傷離脱してしまった…！（全治${player.injuryGamesLeft}試合）</span>`;
        }
      },
      {
        label: "冷静に見極めて四球を狙う（選球眼+2）",
        action: () => {
          addStat("eye", 2);
          return "厳しいコースを冷静に見送り続け、選球眼がさらに研ぎ澄まされた！";
        }
      }
    ]
  },
  {
    title: "🔄 チーム事情による打順変更打診",
    condition: (p) => !p.isPitcher,
    text: "チームの得点力不足を受け、監督から「次の試合から打順を大きく変更したい」と打診されました。",
    choices: [
      {
        label: "「今の打順にこだわりたい」と直訴する（50%: ミート+2・パワー+1・監督信頼-5 / 50%: 監督信頼-15）",
        action: () => {
          if (Math.random() < 0.50) {
            addStat("contact", 2);
            addStat("power", 1);
            addTrust(-5);
            return "打順への強い覚悟が伝わり打撃意識が高まったが、首脳陣には少し煙たがられた。";
          }
          addTrust(-15);
          return "チーム方針に従わないワガママと受け取られ、監督からの信頼が大きく下がった…。";
        }
      },
      {
        label: "「どこでも打ちます」と快諾する（監督信頼+12 / 選球眼+1）",
        action: () => {
          addTrust(12);
          addStat("eye", 1);
          return "献身的な姿勢で監督の信頼が急上昇！状況に応じた打撃で選球眼も磨かれた。";
        }
      }
    ]
  },
  {
    title: "🛡️ 守備の名手からの特別ノック指導",
    condition: (p) => !p.isPitcher,
    text: "球界屈指の名手として知られる守備コーチが、居残りの特別ノックを申し出てくれました。",
    choices: [
      {
        label: "限界まで泥まみれになって食らいつく（75%: 守備力+2・調子↓ / 25%: 調子↓↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addStat("defense", 2);
            shiftCondition(-1);
            return "厳しいノックに食らいつき守備範囲が拡大！体には心地よい疲労が残った。";
          }
          shiftCondition(-2);
          return "張り切りすぎて腰を軽く痛めてしまい、コンディションを大きく崩した…。";
        }
      },
      {
        label: "送球フォームの基礎だけ教わる（肩力+1 / 守備力+1）",
        action: () => {
          addStat("arm", 1);
          addStat("defense", 1);
          return "無理のないメニューで正確なスローイングと基本捕球を身につけた！";
        }
      }
    ]
  },
  {
    title: "🏃 俊足コーチからの盗塁・走塁講義",
    condition: (p) => !p.isPitcher,
    text: "かつての盗塁王である走塁コーチが「相手バッテリーの隙を突く極意を教えてやる」と声をかけてくれました。",
    choices: [
      {
        label: "スタートの切り方を徹底的に盗む（80%: 走力+2・監督信頼+3 / 20%: 監督信頼-5）",
        action: () => {
          if (Math.random() < 0.80) {
            addStat("speed", 2);
            addTrust(3);
            return "一歩目の加速が劇的に向上！首脳陣からも機動力への意識が評価された。";
          }
          addTrust(-5);
          return "スタートを意識しすぎて牽制死が増えてしまい、監督の評価を落としてしまった。";
        }
      },
      {
        label: "相手投手のクセの分析法を学ぶ（選球眼+1 / 走力+1）",
        action: () => {
          addStat("eye", 1);
          addStat("speed", 1);
          return "投手のモーションや配球の癖を見抜く目が養われ、走塁と打席の双方に活きた！";
        }
      }
    ]
  },
  {
    title: "👀 1軍首脳陣の2軍視察",
    condition: (p) => p.leagueMode === "NPB" && (p.isIkusei || (p.current1.g || 0) === 0),
    text: "2軍の試合に1軍監督と首脳陣が視察に訪れました。昇格へのアピールチャンスです！",
    choices: [
      {
        label: "全力プレーで強烈にアピールする（70%: 監督信頼+10・支持率+5 / 30%: 空回り・調子↓）",
        action: () => {
          if (Math.random() < 0.70) {
            addTrust(10);
            addFan(5);
            return "1軍首脳陣の目の前で躍動！「そろそろ上で見たい」と高く評価された！";
          }
          addTrust(-3);
          shiftCondition(-1);
          return "気負いすぎて空回り…。本来の動きを見せられず疲れだけが残った。";
        }
      },
      {
        label: "堅実に役割をこなし安定感を見せる（監督信頼+4 / 守備+1）",
        pLabel: "堅実に役割をこなし安定感を見せる（監督信頼+4 / 制球+1）",
        action: () => {
          addTrust(4);
          addStat(isPitcherNow() ? "control" : "defense", 1);
          return "派手さはないもののミスのない堅実なプレーで、首脳陣に安心感を与えた。";
        }
      }
    ]
  },
  {
    title: "🚌 マイナー過酷遠征と異文化適応",
    condition: (p) => p.leagueMode === "MLB" && p.mlbRosterStatus === "MINORS" && p.nationality !== "USA",
    text: "広大なアメリカをバスで移動するマイナーの連戦が続いています。異国の環境でどう過ごしますか？",
    choices: [
      {
        label: "自費で通訳・専用サポートを手配（100万円消費: 走力+2・信頼+5 / 資金不足時は自主英語学習で守備+1）",
        pLabel: "自費で通訳・専用サポートを手配（100万円消費: 回復+2・信頼+5 / 資金不足時は自主英語学習で回復+1）",
        action: () => {
          if (getFunds() >= 100) {
            player.funds = getFunds() - 100;
            addStat(isPitcherNow() ? "recovery" : "speed", 2);
            addTrust(5);
            return "サポート体制を整えたことで移動疲れが激減し、コーチとの連携もスムーズになった！";
          }
          addStat(isPitcherNow() ? "recovery" : "defense", 1);
          return "資金が足りなかったため独学で英語メモを作り、コンディション管理を工夫した。";
        }
      },
      {
        label: "チームメイトの輪に飛び込み交流する（75%: 支持率+6・選球眼+1 / 25%: 疲労で調子↓）",
        pLabel: "チームメイトの輪に飛び込み交流する（75%: 支持率+6・制球+1 / 25%: 疲労で調子↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addFan(6);
            addStat(isPitcherNow() ? "control" : "eye", 1);
            return "拙い英語でも積極的に話しかけ、チームメイトからアメリカ野球のコツを教わった！";
          }
          shiftCondition(-1);
          return "文化の違いや長距離移動の疲労が重なり、少しコンディションを崩してしまった。";
        }
      }
    ]
  },
  {
    title: "🎙️ 大型CM・スポンサー契約のオファー",
    condition: (p) => (p.current1.g || 0) > 0 && p.fanSupport >= 60,
    text: "活躍が注目され、大手企業から高額ギャラのCM出演オファーが届きました。",
    choices: [
      {
        label: "出演を引き受ける（所持金+1,500万円 / 支持率+8 / 調子-1段階）",
        action: () => {
          player.funds = getFunds() + 1500;
          addFan(8);
          shiftCondition(-1);
          return "CMが話題になり知名度と収入が大幅アップ！ただ撮影スケジュールで少し疲労が残った。";
        }
      },
      {
        label: "野球に集中するため丁重に辞退する（監督信頼+8 / ミートor球速+1）",
        action: () => {
          addTrust(8);
          addStat(isPitcherNow() ? "velocity" : "contact", 1);
          return "「今は野球一本で勝負したい」というストイックな姿勢が首脳陣から絶賛された！";
        }
      }
    ]
  },
  {
    title: "🧑‍🏫 若手選手からの弟子入り・技術継承",
    condition: (p) => p.proYear >= 5 && (p.current1.g || 0) > 0,
    text: "期待の若手選手から「ぜひ一緒に練習して技術を教えてください！」と弟子入りを志願されました。",
    choices: [
      {
        label: "合同トレと食事会で面倒を見る（300万円消費: 信頼+10・支持率+5・能力+1 / 資金不足時は練習のみ信頼+6）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          if (getFunds() >= 300) {
            player.funds = getFunds() - 300;
            addTrust(10);
            addFan(5);
            return "後輩への指導を通じて自身の技術も言語化でき、チームの兄貴分として信頼が急上昇！";
          }
          addTrust(6);
          return "練習場で熱心にアドバイスを送り、首脳陣からも手本となる姿勢を評価された。";
        }
      },
      {
        label: "自分のシーズン調整を最優先する（パワー+2 / 監督信頼-3）",
        pLabel: "自分のシーズン調整を最優先する（変化球+2 / 監督信頼-3）",
        action: () => {
          addStat(isPitcherNow() ? "breaking" : "power", 2);
          addTrust(-3);
          return "今は自分の成績が最優先と割り切り、個人メニューを徹底して仕上げた。";
        }
      }
    ]
  },
  {
    title: "🍽️ チーム決起集会の主催",
    condition: (p) => (p.current1.g || 0) >= 20 && p.proYear >= 3,
    text: "長いシーズンの山場を迎え、チームの士気をさらに高めるため選手間で決起集会の話が出ています。",
    choices: [
      {
        label: "自腹でチーム全員の食事会を開く（300万円消費: 監督信頼+8・支持率+6 / 資金不足時は少人数で+3）",
        action: () => {
          if (getFunds() >= 300) {
            player.funds = getFunds() - 300;
            addTrust(8);
            addFan(6);
            return "豪華な決起集会でチームが一丸に！首脳陣からもリーダーシップを高く評価された。";
          }
          addTrust(3);
          return "できる範囲で食事の場を設け、仲間たちと勝利への意識を共有した。";
        }
      },
      {
        label: "グラウンド上のプレーで引っ張る（調子+1段階 / 監督信頼+2）",
        action: () => {
          shiftCondition(1);
          addTrust(2);
          return "余計な気疲れを避けてコンディションを整え、プレーでチームを鼓舞する道を選んだ。";
        }
      }
    ]
  },
  {
    title: "🧤 職人への特注グラブ発注",
    condition: (p) => !p.isPitcher && p.posKey !== "DH",
    text: "名匠と呼ばれるグラブ職人から「あなたのプレースタイルに合わせた究極のグラブを作ってみませんか」と提案されました。",
    choices: [
      {
        label: "高額な特注グラブをオーダー（200万円消費: 守備力+2 / 資金不足時は調整のみ守備+1）",
        action: () => {
          if (getFunds() >= 200) {
            player.funds = getFunds() - 200;
            addStat("defense", 2);
            return "手に吸い付くような特注グラブが完成！捕球と持ち替えのスピードが格段に上がった！";
          }
          addStat("defense", 1);
          return "予算が合わず見送ったが、職人の助言でグラブの型を直し守備感覚が向上した。";
        }
      },
      {
        label: "使い慣れた相棒を徹底メンテナンス（守備力+1 / 調子+1段階）",
        action: () => {
          addStat("defense", 1);
          shiftCondition(1);
          return "馴染んだグラブの紐と革を丁寧に手入れし、万全の感覚で守備に臨めた！";
        }
      }
    ]
  },
  {
    title: "🎯 スローイング＆送球フォームの微調整",
    condition: (p) => !p.isPitcher && p.posKey !== "DH",
    text: "守備走塁コーチから「送球の軌道とステップを微調整すれば、さらにアウトを取れる」と助言を受けました。",
    choices: [
      {
        label: "強肩を活かしたレーザービーム特訓（80%: 肩力+2・守備+1 / 20%: 肩の張りで調子↓）",
        action: () => {
          if (Math.random() < 0.80) {
            addStat("arm", 2);
            addStat("defense", 1);
            return "低い弾道の矢のような送球が連発！ランナーを釘付けにする抑止力を手に入れた！";
          }
          shiftCondition(-1);
          return "力を入れすぎて肩に軽い張りが出てしまい、少しペースを落とすことになった。";
        }
      },
      {
        label: "正確さと安定感を重視したステップ習得（守備力+1 / 肩力+1）",
        action: () => {
          addStat("defense", 1);
          addStat("arm", 1);
          return "無理のないフォームから正確な送球ができるようになり、悪送球の不安が減った！";
        }
      }
    ]
  },
  {
    title: "✈️ 大陸横断の過密遠征リカバリー",
    condition: (p) => p.leagueMode === "MLB" && p.mlbRosterStatus !== "MINORS",
    text: "時差を伴う大陸横断の遠征スケジュールが続き、肉体的な疲労が蓄積しつつあります。",
    choices: [
      {
        label: "自費で最新リカバリー機器・特別手配（500万円消費: 走力+2・調子+1 / 資金不足時は睡眠管理で調子+1）",
        pLabel: "自費で最新リカバリー機器・特別手配（500万円消費: 回復+2・調子+1 / 資金不足時は睡眠管理で回復+1）",
        action: () => {
          if (getFunds() >= 500) {
            player.funds = getFunds() - 500;
            addStat(isPitcherNow() ? "recovery" : "speed", 2);
            shiftCondition(1);
            return "最新の疲労回復メソッドを導入し、タフなメジャー日程でもベストコンディションを維持！";
          }
          if (isPitcherNow()) addStat("recovery", 1);
          else shiftCondition(1);
          return "資金は温存しつつ睡眠と栄養管理を徹底し、遠征疲れを最小限に抑えた。";
        }
      },
      {
        label: "チーム帯同のまま気合いで乗り切る（支持率+3 / 50%: 疲労で調子↓）",
        action: () => {
          addFan(3);
          if (Math.random() < 0.50) {
            shiftCondition(-1);
            return "タフさをアピールしたが、時差ボケと移動疲れが抜けず少し調子を落とした。";
          }
          return "チームメイトと移動時間を共に過ごし、タフな精神力で遠征を乗り切った！";
        }
      }
    ]
  },
  {
    title: "⚾ ピッチクロック・MLB環境への適応",
    condition: (p) => p.leagueMode === "MLB" && p.mlbRosterStatus !== "MINORS" && (p.mlbYearsCount || 1) <= 2,
    text: "メジャー特有のピッチクロックやストライクゾーン、速いテンポへの適応が求められています。",
    choices: [
      {
        label: "MLBのテンポとゾーンに積極適応する（75%: 選球眼or制球+2・監督信頼+4 / 25%: 調子↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addStat(isPitcherNow() ? "control" : "eye", 2);
            addTrust(4);
            return "テンポよくゾーンを攻める・見極める感覚を掴み、メジャーへの順応が一気に進んだ！";
          }
          shiftCondition(-1);
          return "テンポの速さにまだ戸惑いがあり、リズムを掴みきれなかった…。";
        }
      },
      {
        label: "自分の間合いを大切にマイペースを貫く（パワー+1 / 監督信頼-2）",
        pLabel: "自分の間合いを大切にマイペースを貫く（球速+1 / 監督信頼-2）",
        action: () => {
          addStat(isPitcherNow() ? "velocity" : "power", 1);
          addTrust(-2);
          return "自分のリズムを崩さないことを優先し、持ち味の力強さを維持した。";
        }
      }
    ]
  },
  {
    title: "🔥 地元ファンからの熱い差し入れ＆応援",
    condition: (p) => (p.current1.g || 0) > 0,
    text: "熱心なファンから心のこもった応援レターと差し入れが球団に届きました。どう応えますか？",
    choices: [
      {
        label: "サイン色紙とファンサービスで応える（支持率+10 / 調子↓微リスク）",
        action: () => {
          addFan(10);
          if (Math.random() < 0.25) shiftCondition(-1);
          return "丁寧なファン対応がSNSでも話題になり、応援してくれるファンが一気に増えた！";
        }
      },
      {
        label: "勝利という結果で応えるため練習に集中（監督信頼+4 / 調子+1段階）",
        action: () => {
          addTrust(4);
          shiftCondition(1);
          return "感謝の気持ちをエネルギーに変えて、試合へ向けた最高の準備を整えた！";
        }
      }
    ]
  },
  {
    title: "📱 SNSでのプレー動画バズり",
    condition: (p) => p.age <= 27,
    text: "試合で見せた華麗なプレー（または珍プレー）の動画がSNSで大きく拡散され、話題になっています。",
    choices: [
      {
        label: "ファン向けに裏話を投稿して盛り上げる（支持率+12 / 監督信頼-4）",
        action: () => {
          addFan(12);
          addTrust(-4);
          return "ユーモアのある投稿が大ウケ！知名度とファン支持率が急上昇した。";
        }
      },
      {
        label: "コメントは控えめにして練習に打ち込む（監督信頼+4 / 主要能力+1）",
        action: () => {
          addTrust(4);
          addStat(isPitcherNow() ? "control" : "contact", 1);
          return "浮かれることなくグラウンドに集中する姿勢を首脳陣が高く評価した。";
        }
      }
    ]
  },
  {
    title: "🤝 他球団の同世代スターとの食事会",
    condition: (p) => p.proYear >= 2 && (p.current1.g || 0) >= 15,
    text: "他球団で活躍する同世代のライバルから「今度メシでも食いながら野球談義しないか？」と連絡が来ました。",
    choices: [
      {
        label: "刺激を求めて技術論を語り合う（ミート+2 / 調子-1段階）",
        pLabel: "刺激を求めて技術論を語り合う（変化球+2 / 調子-1段階）",
        action: () => {
          addStat(isPitcherNow() ? "breaking" : "contact", 2);
          shiftCondition(-1);
          return "他球団のトップ選手ならではの視点から多くのヒントを得た！（少し夜更かししてしまった）";
        }
      },
      {
        label: "シーズン中は敵同士と割り切って断る（監督信頼+5 / 調子+1段階）",
        action: () => {
          addTrust(5);
          shiftCondition(1);
          return "勝負へのストイックな姿勢を保ち、万全の体調で試合に臨んだ。";
        }
      }
    ]
  },
  {
    title: "🩺 チーム栄養士からの体質改善メニュー",
    text: "球団専属の管理栄養士から「今のプレースタイルに合わせて食事メニューを見直しませんか？」と提案されました。",
    choices: [
      {
        label: "増量・パワーアップ食に挑戦（パワー+2 / 70%: 変化なし・30%: 走力-1）",
        pLabel: "増量・パワーアップ食に挑戦（球速+2 / 70%: 変化なし・30%: 守備-1）",
        action: () => {
          addStat(isPitcherNow() ? "velocity" : "power", 2);
          if (Math.random() < 0.30) {
            addStat(isPitcherNow() ? "defense" : "speed", -1);
            return "身体が大きくなり力強さが増した一方、少し動きのキレが落ちた気がする…。";
          }
          return "理想的な筋力アップに成功！打球の伸び・ボールの威力が一段階上がった！";
        }
      },
      {
        label: "キレ・疲労回復重視のバランス食（走力+2）",
        pLabel: "キレ・疲労回復重視のバランス食（回復+2）",
        action: () => {
          addStat(isPitcherNow() ? "recovery" : "speed", 2);
          return "内側からコンディションが整い、シーズンを通じた動きの軽さが際立ってきた！";
        }
      }
    ]
  },
  {
    title: "📚 ビデオ室での徹底データ分析",
    condition: (p) => !p.isPitcher,
    text: "チームのデータ班から「相手投手の最新配球傾向と癖をまとめた映像がある」と声がかかりました。",
    choices: [
      {
        label: "ビデオ室に籠もって徹底分析する（選球眼+2 / ミート+1 / 調子-1段階）",
        action: () => {
          addStat("eye", 2);
          addStat("contact", 1);
          shiftCondition(-1);
          return "相手バッテリーの思考が手に取るように見えるようになった！（少し目が疲れた）";
        }
      },
      {
        label: "映像は要点だけ見て打撃練習に充てる（パワー+1 / 調子+1段階）",
        action: () => {
          addStat("power", 1);
          shiftCondition(1);
          return "自分のスイングを信じて快音を連発し、好調な感覚をキープした！";
        }
      }
    ]
  },
  {
    title: "🔥 ベテランの意地・若手台頭への危機感",
    condition: (p) => p.age >= 31,
    text: "チーム内で勢いのある若手選手が台頭し、首脳陣も起用を試し始めています。どう向き合いますか？",
    choices: [
      {
        label: "経験と技術でポジションを死守する（守備or制球+2・監督信頼+5 / 調子-1段階）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "defense", 2);
          addTrust(5);
          shiftCondition(-1);
          return "「まだまだ譲らん」と鬼気迫るプレーを披露！首脳陣もベテランの底力を再認識した。";
        }
      },
      {
        label: "若手の良き壁・相談役としてチームを支える（監督信頼+8 / 支持率+6）",
        action: () => {
          addTrust(8);
          addFan(6);
          return "チーム全体の底上げに貢献する大人の振る舞いが、監督・ファン双方から称賛された！";
        }
      }
    ]
  },
  {
    title: "🌧️ スランプ脱出への気分転換",
    condition: (p) => (p.conditionIdx ?? 2) >= 3,
    text: "思うような感覚が掴めない日々が続いています。オフの日にどう過ごしてリフレッシュしますか？",
    choices: [
      {
        label: "趣味や小旅行で頭を空っぽにする（調子+2段階 / 監督信頼-2）",
        action: () => {
          shiftCondition(2);
          addTrust(-2);
          return "野球から一度離れたことで迷いが消え、晴れやかな気持ちでグラウンドに戻れた！";
        }
      },
      {
        label: "練習量を倍増して壁を力ずくで破る（70%: 主要能力+2 / 30%: 疲労で調子↓）",
        action: () => {
          if (Math.random() < 0.70) {
            addStat(isPitcherNow() ? "breaking" : "contact", 2);
            return "泥臭い反復練習の末、ついにスランプ脱出の感覚を掴み取った！";
          }
          shiftCondition(-1);
          return "考えすぎてフォームが硬くなり、疲労だけが溜まってしまった…。";
        }
      }
    ]
  }
];

/** オフシーズン限定イベント（全10種） */
const offseasonChoiceEvents = [
  {
    title: "🏋️ 主砲からの合同自主トレの誘い",
    pTitle: "🏋️ エースからの合同自主トレの誘い",
    text: "チームの主砲から「沖縄・離島で高級ホテル＆専用施設を借り切って合同自主トレをしよう」と誘われました。",
    pText: "チームのエースから「沖縄・離島で高級ホテル＆専用施設を借り切って合同自主トレをしよう」と誘われました。",
    choices: [
      {
        cost: 1500,
        label: "自費 1,500万円で沖縄・離島合宿に参加（15%: パワー+3・ミート+1 / 60%: パワー+3・走力-1 / 25%: パワー+1・走力-2・守備-1）",
        pLabel: "自費 1,500万円で沖縄・離島合宿に参加（15%: 球速+3・制球+1 / 60%: 球速+3・スタミナ-1 / 25%: 球速+1・スタミナ-2・守備-1）",
        action: withPaidCost(1500, () => {
          const r = Math.random();
          if (r < 0.15) {
            addStat("power", 3);
            addStat("contact", 1);
            return isPitcherNow()
              ? "最高の環境で完璧に体を仕上げ、キレを失わず球速と制球が飛躍的に伸びた！"
              : "最高の環境で完璧に体を仕上げ、キレを失わずパワーとミートが飛躍的に伸びた！";
          }
          if (r < 0.75) {
            addStat("power", 3);
            addStat("speed", -1);
            return isPitcherNow()
              ? "ハードなウエイトで球速が大きく上昇したが、増量で少しスタミナが落ちた。"
              : "ハードなウエイトでパワーが大きく上昇したが、増量で少しスピードが落ちた。";
          }
          addStat("power", 1);
          addStat("speed", -2);
          addStat("defense", -1);
          return isPitcherNow()
            ? "オーバーウェイトになってしまい、球速の伸び以上にスタミナと守備の俊敏性を失ってしまった…。"
            : "オーバーウェイトになってしまい、パワーの伸び以上に俊敏性を失ってしまった…。";
        })
      },
      {
        cost: 0,
        label: "球団施設で自分の課題に沿った単独調整（費用0円 / ミート+1・選球眼+1）",
        pLabel: "球団施設で自分の課題に沿った単独調整（費用0円 / 制球+1・変化球+1）",
        action: () => {
          addStat("contact", 1);
          addStat("eye", 1);
          return "無駄な出費を抑え、自分の課題と向き合って技術を着実に底上げした！";
        }
      }
    ]
  },
  {
    title: "🎭 球団ファン感謝デーの出し物",
    text: "ファン感謝デーで、若手選手がやる余興のステージイベントに出てほしいと実行委員から頼まれました。",
    choices: [
      {
        cost: 0,
        label: "全力で余興をやりきって爆笑をさらう（75%: 支持率+20・監督信頼-5 / 25%: 支持率-5・監督信頼-8）",
        action: () => {
          if (Math.random() < 0.75) {
            addFan(20);
            addTrust(-5);
            return "SNSで動画が大バズり！ファンの心は完全に掴んだが、監督は「野球も頼むぞ」と苦笑い。";
          }
          addFan(-5);
          addTrust(-8);
          return "会場が静まり返るほど盛大にスベってしまい、全方位から微妙な空気になった…。";
        }
      },
      {
        cost: 0,
        label: "ファンとの野球教室・交流に徹する（費用0円 / 支持率+8・監督信頼+5）",
        action: () => {
          addFan(8);
          addTrust(5);
          return "子どもたちとのキャッチボールや丁寧なファンサービスで、好感度が着実に上がった！";
        }
      }
    ]
  },
  {
    title: "🤝 球団の若手有望株からの弟子入り志願",
    text: "有望な後輩選手から「オフの自主トレに弟子入りさせてください！」と懇願されました。滞在費や食事代・スタッフ人件費は先輩持ちです。",
    choices: [
      {
        cost: 1000,
        label: "自費 1,000万円で自主トレに帯同させ教え込む（80%: 選球眼+2・監督信頼+8・支持率+5 / 20%: ミート-1・監督信頼+8）",
        pLabel: "自費 1,000万円で自主トレに帯同させ教え込む（80%: 変化球+2・監督信頼+8・支持率+5 / 20%: 制球-1・監督信頼+8）",
        action: withPaidCost(1000, () => {
          addTrust(8);
          if (Math.random() < 0.80) {
            addStat("eye", 2);
            addFan(5);
            return isPitcherNow()
              ? "後輩に言語化して教えることで自分の投球理論も整理され、「良き兄貴分」として人気も上昇！"
              : "後輩に言語化して教えることで自分の打撃理論も整理され、「良き兄貴分」として人気も上昇！";
          }
          addStat("contact", -1);
          return isPitcherNow()
            ? "後輩の面倒を見すぎて自分の調整が疎かになり投球感覚が少し狂ったが、首脳陣の信頼は厚くなった。"
            : "後輩の面倒を見すぎて自分の調整が疎かになり打撃感覚が少し狂ったが、首脳陣の信頼は厚くなった。";
        })
      },
      {
        cost: 0,
        label: "「プロは背中で覚えろ」と突き放す（費用0円 / 監督信頼+5・肩力+1）",
        pLabel: "「プロは背中で覚えろ」と突き放す（費用0円 / 監督信頼+5・回復+1）",
        action: () => {
          addTrust(5);
          addStat("arm", 1);
          return isPitcherNow()
            ? "厳しいプロの世界を示しつつ、自身の基礎トレーニングに集中して回復力を鍛え上げた。"
            : "厳しいプロの世界を示しつつ、自身の基礎トレーニングに集中して肩力を鍛え上げた。";
        }
      }
    ]
  },
  {
    title: "🌴 アメリカ最先端ラボへの長期留学",
    condition: () => getFunds() >= 4000,
    text: "最新のバイオメカニクス解析を備えたアメリカの打撃・動作解析ラボへの長期留学の案内が届きました。",
    pText: "最新のバイオメカニクス解析を備えたアメリカの投球・動作解析ラボへの長期留学の案内が届きました。",
    choices: [
      {
        cost: 8000,
        label: "自費 8,000万円で特別ラボへ参加する（10%: ランダム2能力 上限+6＆現在+3 / 70%: 現在+2 / 20%: 現在-1）",
        action: withPaidCost(8000, () => {
          const picked = pickRandomStats(2);
          const namesMap = getStatNamesJP();
          const names = picked.map(k => namesMap[k]).join("・");
          const r = Math.random();
          if (r < 0.10) {
            picked.forEach(k => { addPot(k, 6); addStat(k, 3); });
            return `メジャー流の最先端メソッドが完璧にハマった！【${names}】の限界値+6＆現在値+3！`;
          }
          if (r < 0.80) {
            picked.forEach(k => addStat(k, 2));
            return `充実した留学期間を過ごし、【${names}】の現在値がそれぞれ+2上昇した！`;
          }
          picked.forEach(k => addStat(k, -1));
          return `環境や指導法が体に合わず不完全燃焼…。【${names}】の感覚が少し落ちてしまった。`;
        })
      },
      {
        cost: 0,
        label: "所属球団の施設でじっくり体を癒やす（費用0円 / 調子「絶好調」＆監督信頼+5）",
        action: () => {
          player.conditionIdx = 0;
          addTrust(5);
          return "無理な渡米を見送り国内でしっかり疲労を抜いたことで、万全の絶好調状態で春を迎えられる！";
        }
      }
    ]
  },
  {
    title: "🏥 専属トレーナー＆最新医療チーム契約",
    condition: () => getFunds() >= 10000,
    text: "シーズンを通したケガ予防とパフォーマンス維持のため、専属トレーナーと医療チームを個人で雇う提案が来ました。",
    choices: [
      {
        cost: 20000,
        label: "自費 2億円で専属契約を結ぶ（10%: 走肩上限+5＆現在+2＆来季ケガ率半減 / 70%: 現在+2＆ケガ率半減 / 20%: 走肩-1）",
        pLabel: "自費 2億円で専属契約を結ぶ（10%: スタミナ・回復上限+5＆現在+2＆来季ケガ率半減 / 70%: 現在+2＆ケガ率半減 / 20%: スタミナ・回復-1）",
        action: withPaidCost(20000, () => {
          const r = Math.random();
          if (r < 0.10) {
            addPot("speed", 5); addStat("speed", 2);
            addPot("arm", 5);   addStat("arm", 2);
            player.injuryHalvedNextSeason = true;
            return isPitcherNow()
              ? "最高峰のケア体制を構築！スタミナ・回復の限界値+5＆現在値+2に加え、来季ケガ率が半減する！"
              : "最高峰のケア体制を構築！走力・肩力の限界値+5＆現在値+2に加え、来季ケガ率が半減する！";
          }
          if (r < 0.80) {
            addStat("speed", 2);
            addStat("arm", 2);
            player.injuryHalvedNextSeason = true;
            return isPitcherNow()
              ? "入念なコンディショニングでスタミナ・回復+2！さらに来季のケガ発生率が半減する！"
              : "入念なコンディショニングで走力・肩力+2！さらに来季のケガ発生率が半減する！";
          }
          addStat("speed", -1);
          addStat("arm", -1);
          return isPitcherNow()
            ? "トレーナーとの調整方針が噛み合わず、逆にコンディション（スタミナ・回復）を落としてしまった…。"
            : "トレーナーとの調整方針が噛み合わず、逆に体のキレ（走力・肩力）を落としてしまった…。";
        })
      },
      {
        cost: 0,
        label: "球団のトレーナー陣に任せる（費用0円 / 守備力+1・監督信頼+5）",
        pLabel: "球団のトレーナー陣に任せる（費用0円 / 守備+1・監督信頼+5）",
        action: () => {
          addStat("defense", 1);
          addTrust(5);
          return "球団トレーナーと二人三脚で基礎を固め、守備の安定感と首脳陣からの信頼を得た。";
        }
      }
    ]
  },
  {
    title: "💎 児童福祉施設への大型寄付・基金設立",
    condition: () => getFunds() >= 5000,
    text: "社会貢献活動の一環として、児童福祉施設への大型寄付と冠基金の設立を提案されました。",
    choices: [
      {
        cost: 10000,
        label: "自費 1億円を寄付して基金を設立（15%: 支持率+35・監督信頼+10 / 65%: 支持率+20 / 20%: 支持率-10）",
        action: withPaidCost(10000, () => {
          const r = Math.random();
          if (r < 0.15) {
            addFan(35);
            addTrust(10);
            return "誠実な支援活動が全国ニュースで大きく報じられ、球界を代表する人格者として絶大な支持を獲得！";
          }
          if (r < 0.80) {
            addFan(20);
            return "多くの子どもたちから感謝の手紙が届き、ファンからの支持率が大きく上昇した！";
          }
          addFan(-10);
          return "一部の心ない週刊誌に「売名行為では」と歪曲報道され、思わぬ反発を招いてしまった…。";
        })
      },
      {
        cost: 0,
        label: "オフの野球教室にボランティア参加（費用0円 / 支持率+10・監督信頼+5）",
        action: () => {
          addFan(10);
          addTrust(5);
          return "グラウンドで直接子どもたちと触れ合い、爽やかな笑顔でファンと首脳陣の好感を得た！";
        }
      }
    ]
  },
  {
    title: "📊 専属データアナリストの個人雇用",
    condition: () => getFunds() >= 5000,
    text: "投手の配球傾向や自身のスイング軌道を徹底分析してくれる専属データアナリストから契約のオファーが届きました。",
    pText: "相手打者の弱点や自身のリリース・回転数を徹底分析してくれる専属データアナリストから契約のオファーが届きました。",
    choices: [
      {
        cost: 10000,
        label: "自費 1億円でアナリストと契約（10%: 選球眼上限+6・現在+3・ミート+1 / 70%: 選球眼+2・ミート+1 / 20%: 選球眼-1・ミート-2）",
        pLabel: "自費 1億円でアナリストと契約（10%: 変化球上限+6・現在+3・制球+1 / 70%: 変化球+2・制球+1 / 20%: 変化球-1・制球-2）",
        action: withPaidCost(10000, () => {
          const r = Math.random();
          if (r < 0.10) {
            addPot("eye", 6); addStat("eye", 3);
            addStat("contact", 1);
            return isPitcherNow()
              ? "極限のデータ配球術を手に入れた！変化球の限界値+6＆現在値+3、さらに制球+1！"
              : "極限の配球眼を手に入れた！選球眼の限界値+6＆現在値+3、さらにミート+1！";
          }
          if (r < 0.80) {
            addStat("eye", 2);
            addStat("contact", 1);
            return isPitcherNow()
              ? "データ分析で球質と配球を改善し、変化球+2・制球+1と投球の完成度が高まった！"
              : "データ分析で弱点を克服し、選球眼+2・ミート+1と打撃の確実性が高まった！";
          }
          addStat("eye", -1);
          addStat("contact", -2);
          return isPitcherNow()
            ? "情報過多でマウンド上で考えすぎてしまい、変化球と制球のキレを落としてしまった…。"
            : "情報過多で打席中に考えすぎてしまい、選球眼とミートのキレを落としてしまった…。";
        })
      },
      {
        cost: 0,
        label: "球団支給のタブレットで自己分析する（費用0円 / 選球眼+1・監督信頼+4）",
        pLabel: "球団支給のタブレットで自己分析する（費用0円 / 変化球+1・監督信頼+4）",
        action: () => {
          addStat("eye", 1);
          addTrust(4);
          return isPitcherNow()
            ? "球団のトラックマン映像をコツコツ見返し、着実に変化球の精度と首脳陣からの評価を上げた。"
            : "球団のデータ映像をコツコツ見返し、着実に選球眼と首脳陣からの評価を上げた。";
        }
      }
    ]
  },
  {
    title: "🏟️ 地元への私設室内練習場の建設",
    condition: () => getFunds() >= 25000,
    text: "オフでも時間を気にせず打ち込める、自分専用の最新私設室内練習場を地元に建設する計画が持ち上がりました。",
    pText: "オフでも時間を気にせず投げ込める、最新ブルペンを備えた自分専用の私設室内練習場を地元に建設する計画が持ち上がりました。",
    choices: [
      {
        cost: 50000,
        label: "自費 5億円で私設練習場を建てる（10%: ミート・パワー上限+6＆現在+3・支持率+10 / 70%: 現在+2・支持率+10 / 20%: ミート・パワー-1）",
        pLabel: "自費 5億円で私設練習場を建てる（10%: 制球・球速上限+6＆現在+3・支持率+10 / 70%: 現在+2・支持率+10 / 20%: 制球・球速-1）",
        action: withPaidCost(50000, () => {
          const r = Math.random();
          if (r < 0.10) {
            addPot("contact", 6); addStat("contact", 3);
            addPot("power", 6);   addStat("power", 3);
            addFan(10);
            return isPitcherNow()
              ? "夢の専用城が完成！制球・球速ともに限界値+6＆現在値+3の超覚醒を果たし、地元ファンも歓喜！"
              : "夢の専用城が完成！ミート・パワーともに限界値+6＆現在値+3の超覚醒を果たし、地元ファンも歓喜！";
          }
          if (r < 0.80) {
            addStat("contact", 2);
            addStat("power", 2);
            addFan(10);
            return isPitcherNow()
              ? "充実した設備で連日投げ込み、制球+2・球速+2＆地元人気も上昇した！"
              : "充実した設備で連日打ち込み、ミート+2・パワー+2＆地元人気も上昇した！";
          }
          addStat("contact", -1);
          addStat("power", -1);
          return isPitcherNow()
            ? "施設建設の段取りや雑務に気を取られ、肝心の投球練習がおろそかになってしまった…。"
            : "施設建設の段取りや雑務に気を取られ、肝心の打撃練習がおろそかになってしまった…。";
        })
      },
      {
        cost: 0,
        label: "球団の屋内練習場を地道に使い込む（費用0円 / ミート+1・守備力+1）",
        pLabel: "球団の屋内練習場を地道に使い込む（費用0円 / 制球+1・守備+1）",
        action: () => {
          addStat("contact", 1);
          addStat("defense", 1);
          return isPitcherNow()
            ? "馴染みの球団施設で基本に立ち返り、制球とフィールディングの基礎を丁寧に鍛え直した。"
            : "馴染みの球団施設で基本に立ち返り、ミートと守備の基礎を丁寧に鍛え直した。";
        }
      }
    ]
  },
  {
    title: "👑 球界レジェンドOBの特別個人コーチ招聘",
    condition: () => getFunds() >= 10000,
    text: "かつて三冠王に輝いた伝説の大打者を、オフ期間の特別個人コーチとして招聘できるツテが見つかりました。",
    pText: "かつて球界を一世風靡した伝説の大投手を、オフ期間の特別個人コーチとして招聘できるツテが見つかりました。",
    choices: [
      {
        cost: 20000,
        label: "自費 2億円でレジェンドOBを招く（10%: パワー上限+8＆現在+3・ミート+1 / 70%: パワー+2・ミート+1 / 20%: パワー-2・ミート-1）",
        pLabel: "自費 2億円でレジェンドOBを招く（10%: 球速上限+8＆現在+3・制球+1 / 70%: 球速+2・制球+1 / 20%: 球速-2・制球-1）",
        action: withPaidCost(20000, () => {
          const r = Math.random();
          if (r < 0.10) {
            addPot("power", 8); addStat("power", 3);
            addStat("contact", 1);
            return isPitcherNow()
              ? "レジェンドの極意を完全吸収！球速の限界値+8＆現在値+3、さらに制球+1の特大ブレイク！"
              : "レジェンドの極意を完全吸収！パワーの限界値+8＆現在値+3、さらにミート+1の特大ブレイク！";
          }
          if (r < 0.80) {
            addStat("power", 2);
            addStat("contact", 1);
            return isPitcherNow()
              ? "マンツーマン指導で球威と体重移動の秘密を掴み、球速+2・制球+1の成長を遂げた！"
              : "マンツーマン指導で飛距離の秘密を掴み、パワー+2・ミート+1の成長を遂げた！";
          }
          addStat("power", -2);
          addStat("contact", -1);
          return isPitcherNow()
            ? "レジェンド特有の感覚論が合わず、フォームを崩して球速と制球を落としてしまった…。"
            : "レジェンド特有の感覚論が合わず、フォームを崩して長打力と確実性を落としてしまった…。";
        })
      },
      {
        cost: 0,
        label: "現役の打撃コーチとフォームを確認する（費用0円 / ミート+1・監督信頼+6）",
        pLabel: "現役の投手コーチとフォームを確認する（費用0円 / 制球+1・監督信頼+6）",
        action: () => {
          addStat("contact", 1);
          addTrust(6);
          return isPitcherNow()
            ? "チームの投手コーチとじっくり課題をすり合わせ、制球と首脳陣の信頼を勝ち取った。"
            : "チームの打撃コーチとじっくり課題をすり合わせ、ミートと首脳陣の信頼を勝ち取った。";
        }
      }
    ]
  },
  {
    title: "🎬 個人ドキュメンタリー映画・SNS制作",
    condition: () => getFunds() >= 2500,
    text: "プロ野球選手としての素顔や挑戦を追う、個人ドキュメンタリー映像の制作プロジェクトを提案されました。",
    choices: [
      {
        cost: 5000,
        label: "自費 5,000万円で制作チームと契約（15%: 支持率+40・監督信頼+5 / 65%: 支持率+20 / 20%: 支持率-15・調子↓）",
        action: withPaidCost(5000, () => {
          const r = Math.random();
          if (r < 0.15) {
            addFan(40);
            addTrust(5);
            return "ストイックな裏側を描いた作品が大ヒット！社会現象レベルでファン支持率が爆発した！";
          }
          if (r < 0.80) {
            addFan(20);
            return "ファンの心を打つ良作が公開され、応援の声がこれまで以上に大きく広がった！";
          }
          addFan(-15);
          shiftCondition(-1);
          return "「野球より目立ちたいのか」と賛否両論を呼び炎上…。撮影疲れで調子も落ちてしまった。";
        })
      },
      {
        cost: 0,
        label: "球団公式SNSの企画に協力する（費用0円 / 支持率+8・監督信頼+5）",
        action: () => {
          addFan(8);
          addTrust(5);
          return "球団広報と協力した手軽な企画が好評を呼び、バランスよく好感度をアップさせた！";
        }
      }
    ]
  },
  {
    title: "🏫 地元・母校での野球教室開催",
    text: "オフの地域貢献として、地元の少年野球チームや母校の後輩たちに向けた野球教室の依頼が届きました。",
    choices: [
      {
        cost: 50,
        label: "用具をプレゼントして熱血指導する（費用50万円 / 支持率+12・監督信頼+6）",
        action: withPaidCost(50, () => {
          addFan(12);
          addTrust(6);
          return "子どもたちと笑顔で触れ合い、地元メディアでも大きく取り上げられた！";
        })
      },
      {
        cost: 0,
        label: "技術指導に専念して原点を見つめ直す（費用0円 / 守備or制球+1・支持率+5）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "defense", 1);
          addFan(5);
          return "基本を言葉にして教えることで、自分自身のフォームの原点も再確認できた！";
        }
      }
    ]
  },
  {
    title: "🏋️ 肉体改造・オフのフィジカル強化合宿",
    text: "来季の飛躍に向けて、オフのトレーニング方針を固める時期が来ました。どのメニューに重点を置きますか？",
    choices: [
      {
        cost: 300,
        label: "専門トレーナーとパワー強化合宿（費用300万円 / パワー+3・走力+1）",
        pLabel: "専門トレーナーと球速強化合宿（費用300万円 / 球速+3・回復+1）",
        action: withPaidCost(300, () => {
          addStat(isPitcherNow() ? "velocity" : "power", 3);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "最新の負荷トレーニングで一回り大きい体を作り上げ、来季の爆発に備えた！";
        })
      },
      {
        cost: 0,
        label: "自重トレと走り込みでキレを磨く（費用0円 / 走力+2・守備+1）",
        pLabel: "自重トレと走り込みでキレを磨く（費用0円 / スタミナ+2・守備+1）",
        action: () => {
          addStat(isPitcherNow() ? "stamina" : "speed", 2);
          addStat("defense", 1);
          return "地道な走り込みで基礎体力と身のこなしが向上し、シーズンを戦い抜く土台ができた！";
        }
      }
    ]
  }
];

/** 投手専用シーズン中イベント */
const pitcherSeasonEvents = [
  {
    title: "⚡ 投球フォームの改造・新球種習得",
    text: "投手コーチから「さらなるレベルアップのために、腕の振りや新球種の習得に挑戦してみないか？」と提案されました。",
    choices: [
      {
        label: "球速アップを目指して出力重視フォームへ（45%: 球速+3 / 55%: 制球-2）",
        action: () => {
          if (Math.random() < 0.45) {
            addStat("velocity", 3);
            return "フォーム改造がハマり、ストレートの球威と球速が一気に伸びた！（球速+3）";
          }
          addStat("control", -2);
          return "力みが抜けないまま投げてしまい、制球を乱してしまった…（制球-2）";
        }
      },
      {
        label: "決め球の精度を高めるため変化球を磨く（変化球+2 / 制球+1）",
        action: () => {
          addStat("breaking", 2);
          addStat("control", 1);
          return "新たな握りとリリースポイントが身につき、決め球のキレが増した！";
        }
      },
      {
        label: "今のフォームを崩さず体幹・スタミナを強化（スタミナ+2）",
        action: () => {
          addStat("stamina", 2);
          return "無理な改造は避け、長いシーズンを投げ抜く体力を着実に積み上げた。";
        }
      }
    ]
  },
  {
    title: "🛡️ フィールディング＆牽制の特別指導",
    text: "守備走塁コーチから、バント処理・牽制・ベースカバーの徹底指導を受けないかと誘われました。",
    choices: [
      {
        label: "ゴロ処理と牽制を徹底的に反復する（守備+2 / 回復+1）",
        action: () => {
          addStat("defense", 2);
          addStat("recovery", 1);
          return "軽快なフィールディングと鋭い牽制が身につき、ピンチを未然に防げるようになった！";
        }
      },
      {
        label: "低めを丁寧に突く配球・制球を意識する（制球+2 / 監督信頼+3）",
        action: () => {
          addStat("control", 2);
          addTrust(3);
          return "丁寧な低めへの制球が首脳陣から高く評価された。";
        }
      }
    ]
  },
  {
    title: "🏃 徹底した走り込み＆投げ込みキャンプ",
    text: "シーズン中の休養日を利用し、下半身強化の特別メニューを勧められました。",
    choices: [
      {
        label: "ハードな走り込みと投げ込みを敢行（スタミナ+3 / 球速+1 / 調子-1段階）",
        action: () => {
          addStat("stamina", 3);
          addStat("velocity", 1);
          shiftCondition(-1);
          return "下半身がパンパンになるまで走り込み、スタミナと球速が向上した！";
        }
      },
      {
        label: "最新リカバリーとコンディショニングを優先（回復+2 / 調子+1段階）",
        action: () => {
          shiftCondition(1);
          addStat("recovery", 2);
          return "疲労回復メソッドが定着し、万全のコンディションで次の登板に備えた！";
        }
      }
    ]
  },
  {
    title: "🧊 連投続きのブルペン調整",
    condition: (p) => p.pitcherRole === "RP" || p.pitcherRole === "CP",
    text: "接戦が続きブルペンの登板過多が懸念されています。今日の状態について監督・投手コーチから確認されました。",
    choices: [
      {
        label: "志願して連投・スクランブル登板をこなす（監督信頼+10 / 支持率+4 / 調子-1段階）",
        action: () => {
          addTrust(10);
          addFan(4);
          shiftCondition(-1);
          return "「行けます！」と志願してマウンドへ。鉄腕ぶりへの信頼が厚くなったが疲労は残った。";
        }
      },
      {
        label: "正直に疲労を伝え計画休養をもらう（回復+2 / 調子+1段階 / 監督信頼-3）",
        action: () => {
          addStat("recovery", 2);
          shiftCondition(1);
          addTrust(-3);
          return "コンディションを正直に申告して休養を確保。シーズンを通じたパフォーマンス維持に繋げた。";
        }
      }
    ]
  },
  {
    title: "🔥 9回のマウンド・守護神のメンタル勝負",
    condition: (p) => p.pitcherRole === "CP",
    text: "守護神として9回を締める中、相手打線のマークが厳しくなっています。抑えとしての投球スタイルを見直しますか？",
    choices: [
      {
        label: "強気のストレート勝負を徹底的に磨く（75%: 球速+2 / 25%: 支持率-4・調子↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addStat("velocity", 2);
            return "打者を押し込む剛速球にさらに磨きがかかり、9回のマウンドでの威圧感が増した！";
          }
          addFan(-4);
          shiftCondition(-1);
          return "真っ向勝負を狙い打たれ、守護神としての重圧を感じる登板が続いた…。";
        }
      },
      {
        label: "変化球とコーナーワークの精度を高める（制球+1 / 変化球+1）",
        action: () => {
          addStat("control", 1);
          addStat("breaking", 1);
          return "勝負球のキレとコースを突く精密な投球を身につけ、ピンチを冷静に切り抜けられるようになった！";
        }
      }
    ]
  },
  {
    title: "⏱️ クイックモーション＆牽制の徹底練習",
    condition: (p) => p.pitcherRole === "SP" || p.pitcherRole === "RP",
    text: "相手チームの機動力対策として、コーチからクイックと牽制の特別メニューを提案されました。",
    choices: [
      {
        label: "クイックと牽制を重点強化する（守備+2 / 制球+1）",
        action: () => {
          addStat("defense", 2);
          addStat("control", 1);
          return "素早いクイックと鋭い牽制を習得し、ランナーを背負った場面でも動じなくなった！";
        }
      },
      {
        label: "投球リズムとスタミナ配分を見直す（スタミナ+1 / 回復+1）",
        action: () => {
          addStat("stamina", 1);
          addStat("recovery", 1);
          return "無理のないフォームバランスが定着し、長いシーズンを投げ抜く土台が強化された！";
        }
      }
    ]
  },
  {
    title: "⚾ 先発完投・エースの矜持",
    condition: (p) => p.pitcherRole === "SP",
    text: "先発ローテーションの柱としてイニングを消化する中、ベンチへ完投を志願するかどうか迷っています。",
    choices: [
      {
        label: "エースの矜持として完投を志願する（75%: スタミナ+2・監督信頼+6 / 25%: 調子↓）",
        action: () => {
          if (Math.random() < 0.75) {
            addStat("stamina", 2);
            addTrust(6);
            return "終盤まで球威が落ちない粘り強い投球を見せ、首脳陣から絶対の信頼を得た！";
          }
          shiftCondition(-1);
          return "球数がかさみ、翌週に向けて疲労が抜けきらない登板となってしまった。";
        }
      },
      {
        label: "リリーフ陣を信頼して短いイニングを全力で抑える（球速+1 / 変化球+1）",
        action: () => {
          addStat("velocity", 1);
          addStat("breaking", 1);
          return "序盤からギアを上げて三振を狙う投球スタイルに磨きがかかった！";
        }
      }
    ]
  },
  {
    title: "🧪 新しい握り・変化球の微調整",
    text: "ブルペンでの投球練習中、いつもより少し指のかかりを変えた新しい握りに手応えを感じました。",
    choices: [
      {
        label: "実戦投入を目指して新軌道を磨く（70%: 変化球+2 / 30%: 制球-1・調子↓）",
        action: () => {
          if (Math.random() < 0.70) {
            addStat("breaking", 2);
            return "鋭く曲がり落ちる新たな変化の軌道を習得し、打者のバットが空を切るようになった！";
          }
          addStat("control", -1);
          shiftCondition(-1);
          return "新しい握りにこだわりすぎてリリースの感覚が少し狂ってしまった…。";
        }
      },
      {
        label: "既存の勝負球の精度を極める（変化球+1 / 制球+1）",
        action: () => {
          addStat("breaking", 1);
          addStat("control", 1);
          return "持ち球の精度とコントロールが安定し、カウントを優位に作れるようになった！";
        }
      }
    ]
  }
];

/**
 * 日本プロ野球名球会（NPB在籍歴あり＋日米通算［NPB＋MLB］のみ対象）の通算成績を集計する。
 * @param {object} p
 * @returns {{ hasNpb: boolean, h: number, w: number, sv: number }}
 */
function getMeikyukaiNpbMlbStats(p) {
  if (!p) return { hasNpb: false, h: 0, w: 0, sv: 0 };
  let hasNpb = Boolean(p.hasPlayedNPB) || p.leagueMode === "NPB";
  let h = 0, w = 0, sv = 0;
  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(rec => {
    if (!rec) return;
    const lg = rec.leagueMode || (rec.isMLB ? "MLB" : "NPB");
    if (lg === "NPB") hasNpb = true;
    if (lg === "NPB" || lg === "MLB") {
      const s1 = rec.stats1 || {};
      h += s1.h || 0;
      w += s1.w || 0;
      sv += s1.sv || 0;
    }
  });
  if (!p._inOffseasonWrap && !p.isRetired && (p.leagueMode === "NPB" || p.leagueMode === "MLB") && p.current1) {
    h += p.current1.h || 0;
    w += p.current1.w || 0;
    sv += p.current1.sv || 0;
  }
  return { hasNpb, h, w, sv };
}

/** 称号・マイルストーン定義 */
const milestoneDefs = [
  { id: "hit_1",        role: "batter",  icon: "🌱", name: "プロ初安打",       desc: "1軍通算1安打達成",              check: (c) => c.h >= 1 },
  { id: "hit_500",      role: "batter",  icon: "🥉", name: "500安打",         desc: "1軍通算500安打達成",            check: (c) => c.h >= 500 },
  { id: "hit_1000",     role: "batter",  icon: "🥈", name: "1000安打",        desc: "1軍通算1000安打達成",           check: (c) => c.h >= 1000 },
  { id: "hit_1500",     role: "batter",  icon: "🥇", name: "1500安打",        desc: "1軍通算1500安打達成",           check: (c) => c.h >= 1500 },
  { id: "hit_2000",     role: "batter",  icon: "👑", name: "名球会(2000安打)", desc: "NPB在籍歴＋日米通算2000安打達成", check: (c, p) => { const m = getMeikyukaiNpbMlbStats(p); return m.hasNpb && m.h >= 2000; } },
  { id: "hit_2500",     role: "batter",  icon: "🌟", name: "2500安打",        desc: "1軍通算2500安打達成",           check: (c) => c.h >= 2500 },
  { id: "hit_3000",     role: "batter",  icon: "🐐", name: "3000安打の伝説",  desc: "1軍通算3000安打達成",           check: (c) => c.h >= 3000 },
  { id: "double_300",   role: "batter",  icon: "🏏", name: "300二塁打",       desc: "1軍通算300二塁打達成",          check: (c) => c.double >= 300 },
  { id: "hr_1",         role: "batter",  icon: "🎉", name: "プロ初本塁打",     desc: "1軍通算1本塁打達成",            check: (c) => c.hr >= 1 },
  { id: "hr_100",       role: "batter",  icon: "💥", name: "100本塁打",       desc: "1軍通算100本塁打達成",          check: (c) => c.hr >= 100 },
  { id: "hr_200",       role: "batter",  icon: "🔥", name: "200本塁打",       desc: "1軍通算200本塁打達成",          check: (c) => c.hr >= 200 },
  { id: "hr_300",       role: "batter",  icon: "⚡", name: "300本塁打",       desc: "1軍通算300本塁打達成",          check: (c) => c.hr >= 300 },
  { id: "hr_400",       role: "batter",  icon: "🏛️", name: "400本塁打",       desc: "1軍通算400本塁打達成",          check: (c) => c.hr >= 400 },
  { id: "hr_500",       role: "batter",  icon: "🌋", name: "500本塁打",       desc: "1軍通算500本塁打達成",          check: (c) => c.hr >= 500 },
  { id: "hr_600",       role: "batter",  icon: "👑", name: "600本塁打の神話", desc: "1軍通算600本塁打達成",          check: (c) => c.hr >= 600 },
  { id: "rbi_500",      role: "batter",  icon: "🎯", name: "500打点",         desc: "1軍通算500打点達成",            check: (c) => c.rbi >= 500 },
  { id: "rbi_1000",     role: "batter",  icon: "💎", name: "1000打点",        desc: "1軍通算1000打点達成",           check: (c) => c.rbi >= 1000 },
  { id: "rbi_1500",     role: "batter",  icon: "☄️", name: "1500打点",        desc: "1軍通算1500打点達成",           check: (c) => c.rbi >= 1500 },
  { id: "rbi_2000",     role: "batter",  icon: "👑", name: "2000打点",        desc: "1軍通算2000打点達成",           check: (c) => c.rbi >= 2000 },
  { id: "bb_1000",      role: "batter",  icon: "👁️", name: "1000四球",        desc: "1軍通算1000四球達成",           check: (c) => c.bb >= 1000 },
  { id: "sb_100",       role: "batter",  icon: "💨", name: "韋駄天(100盗塁)", desc: "1軍通算100盗塁達成",            check: (c) => c.sb >= 100 },
  { id: "sb_200",       role: "batter",  icon: "🌪️", name: "電光石火(200盗塁)",desc: "1軍通算200盗塁達成",            check: (c) => c.sb >= 200 },
  { id: "sb_300",       role: "batter",  icon: "⚡", name: "300盗塁の怪盗",   desc: "1軍通算300盗塁達成",            check: (c) => c.sb >= 300 },
  { id: "sb_500",       role: "batter",  icon: "👑", name: "500盗塁の伝説",   desc: "1軍通算500盗塁達成",            check: (c) => c.sb >= 500 },
  { id: "g_1000",       role: "batter",  icon: "🛡️", name: "1000試合出場",    desc: "1軍通算1000試合出場達成",       check: (c) => c.g >= 1000 },
  { id: "g_1500",       role: "batter",  icon: "🦾", name: "球界の鉄人(1500)", desc: "1軍通算1500試合出場達成",       check: (c) => c.g >= 1500 },
  { id: "g_2000",       role: "batter",  icon: "🏆", name: "不滅の鉄人(2000)", desc: "1軍通算2000試合出場達成",       check: (c) => c.g >= 2000 },
  { id: "g_2500",       role: "batter",  icon: "🗿", name: "2500試合出場",    desc: "1軍通算2500試合出場達成",       check: (c) => c.g >= 2500 },
  { id: "season_hit_200",role:"batter",  icon: "💥", name: "シーズン200安打", desc: "単年200安打達成",               check: (c, p, s1) => Boolean(s1 && s1.h >= 200) },
  { id: "season_hr_50", role: "batter",  icon: "💣", name: "シーズン50本塁打",desc: "単年50本塁打達成",              check: (c, p, s1) => Boolean(s1 && s1.hr >= 50) },

  // 投手専用マイルストーン
  { id: "p_win_1",      role: "pitcher", icon: "🌟", name: "プロ初勝利",      desc: "1軍通算1勝達成",                check: (c) => c.w >= 1 },
  { id: "p_win_50",     role: "pitcher", icon: "🥉", name: "50勝",            desc: "1軍通算50勝達成",               check: (c) => c.w >= 50 },
  { id: "p_win_100",    role: "pitcher", icon: "🥈", name: "100勝",           desc: "1軍通算100勝達成",              check: (c) => c.w >= 100 },
  { id: "p_win_150",    role: "pitcher", icon: "🥇", name: "150勝",           desc: "1軍通算150勝達成",              check: (c) => c.w >= 150 },
  { id: "p_win_200",    role: "pitcher", icon: "👑", name: "名球会(200勝)",   desc: "NPB在籍歴＋日米通算200勝達成",    check: (c, p) => { const m = getMeikyukaiNpbMlbStats(p); return m.hasNpb && m.w >= 200; } },
  { id: "p_win_250",    role: "pitcher", icon: "🏅", name: "250勝の大投手",   desc: "1軍通算250勝達成",              check: (c) => c.w >= 250 },
  { id: "p_win_300",    role: "pitcher", icon: "🐐", name: "300勝の神域",     desc: "1軍通算300勝達成",              check: (c) => c.w >= 300 },
  { id: "p_sv_50",      role: "pitcher", icon: "🔒", name: "50セーブ",        desc: "1軍通算50セーブ達成",           check: (c) => c.sv >= 50 },
  { id: "p_sv_150",     role: "pitcher", icon: "🛡️", name: "150セーブ",       desc: "1軍通算150セーブ達成",          check: (c) => c.sv >= 150 },
  { id: "p_sv_250",     role: "pitcher", icon: "👑", name: "名球会(250S)",    desc: "NPB在籍歴＋日米通算250セーブ達成", check: (c, p) => { const m = getMeikyukaiNpbMlbStats(p); return m.hasNpb && m.sv >= 250; } },
  { id: "p_sv_300",     role: "pitcher", icon: "🔐", name: "300セーブ",       desc: "1軍通算300セーブ達成",          check: (c) => c.sv >= 300 },
  { id: "p_sv_400",     role: "pitcher", icon: "👑", name: "400セーブの守護神",desc: "1軍通算400セーブ達成",         check: (c) => c.sv >= 400 },
  { id: "p_hld_100",    role: "pitcher", icon: "🧱", name: "100ホールド",     desc: "1軍通算100ホールド達成",        check: (c) => c.hld >= 100 },
  { id: "p_hld_200",    role: "pitcher", icon: "🏰", name: "200ホールド",     desc: "1軍通算200ホールド達成",        check: (c) => c.hld >= 200 },
  { id: "p_hld_300",    role: "pitcher", icon: "👑", name: "名球会級(300H)",  desc: "1軍通算300ホールド達成",        check: (c) => c.hld >= 300 },
  { id: "p_so_500",     role: "pitcher", icon: "⚡", name: "500奪三振",       desc: "1軍通算500奪三振達成",          check: (c) => c.so >= 500 },
  { id: "p_so_1000",    role: "pitcher", icon: "🔥", name: "1000奪三振",      desc: "1軍通算1000奪三振達成",         check: (c) => c.so >= 1000 },
  { id: "p_so_2000",    role: "pitcher", icon: "💥", name: "2000奪三振",      desc: "1軍通算2000奪三振達成",         check: (c) => c.so >= 2000 },
  { id: "p_so_3000",    role: "pitcher", icon: "⚡", name: "3000奪三振",      desc: "1軍通算3000奪三振達成",         check: (c) => c.so >= 3000 },
  { id: "p_so_4000",    role: "pitcher", icon: "👑", name: "4000奪三振の伝説",desc: "1軍通算4000奪三振達成",         check: (c) => c.so >= 4000 },
  { id: "p_ip_2000",    role: "pitcher", icon: "⛰️", name: "2000投球回",      desc: "1軍通算2000イニング達成",       check: (c) => c.ipOuts >= 6000 },
  { id: "p_ip_3000",    role: "pitcher", icon: "🏛️", name: "3000投球回",      desc: "1軍通算3000イニング達成",       check: (c) => c.ipOuts >= 9000 },
  { id: "p_sho_20",     role: "pitcher", icon: "🧊", name: "20完封",          desc: "1軍通算20完封達成",             check: (c) => c.sho >= 20 },
  { id: "p_g_500",      role: "pitcher", icon: "🦾", name: "500試合登板",     desc: "1軍通算500登板達成",            check: (c) => c.g >= 500 },
  { id: "p_g_800",      role: "pitcher", icon: "💎", name: "800試合登板",     desc: "1軍通算800登板達成",            check: (c) => c.g >= 800 },
  { id: "p_g_1000",     role: "pitcher", icon: "🐉", name: "1000試合登板",    desc: "1軍通算1000登板達成",           check: (c) => c.g >= 1000 },
  { id: "p_hybrid_50",  role: "pitcher", icon: "⚖️", name: "先発抑え両立",    desc: "1軍通算50勝＆50セーブ達成",     check: (c) => c.w >= 50 && c.sv >= 50 },
  { id: "p_hybrid_100h",role: "pitcher", icon: "🌪️", name: "全天候型鉄腕",    desc: "1軍通算50勝＆100ホールド達成",  check: (c) => c.w >= 50 && c.hld >= 100 },
  { id: "p_no_hitter",  role: "pitcher", icon: "🚫", name: "ノーヒットノーラン", desc: "1軍でノーヒットノーランを達成", check: (c) => (c.noHitters || 0) >= 1 },
  { id: "p_perfect_game",role:"pitcher", icon: "🌟", name: "完全試合",        desc: "1軍で完全試合を達成",           check: (c) => (c.perfectGames || 0) >= 1 },
  { id: "p_best_relief",role: "pitcher", icon: "🛡️", name: "ブルペンの支配者", desc: "最優秀中継ぎまたは最多セーブを受賞", check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => t.name.includes("最優秀中継ぎ") || t.name.includes("最多セーブ") || t.name.includes("最優秀救援")) },
  {
    id: "p_triple_crown",
    role: "pitcher",
    icon: "👑",
    name: "投手三冠王",
    desc: "同一シーズンに最優秀防御率・最多勝利・最多奪三振を独占",
    check: (c, p, s1, titles) => {
      if (!titles || titles.length === 0) return false;
      const names = titles.map(t => t.name);
      return names.some(n => n.startsWith("最優秀防御率")) &&
             names.some(n => n.startsWith("最多勝利")) &&
             names.some(n => n.startsWith("最多奪三振"));
    }
  },
  { id: "p_sawamura",   role: "pitcher", icon: "🏆", name: "沢村賞",          desc: "シーズン沢村賞を受賞",          check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => t.name.includes("沢村賞")) },
  { id: "p_cy_young",   role: "pitcher", icon: "🇺🇸", name: "サイ・ヤング賞", desc: "MLBサイ・ヤング賞を受賞",       check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => t.name.includes("サイ・ヤング賞")) },

  // 共通マイルストーン
  { id: "oku_player",   icon: "💰", name: "1億円プレーヤー", desc: "年俸1億円以上に到達",           check: (c, p) => p.salary >= 10000 },
  { id: "salary_5oku",  icon: "🏦", name: "球界の顔(5億円)", desc: "年俸5億円以上に到達",           check: (c, p) => p.salary >= 50000 },
  { id: "salary_10oku", icon: "💎", name: "10億円プレーヤー", desc: "年俸10億円以上に到達",          check: (c, p) => p.salary >= 100000 },
  { id: "popular_star", icon: "⭐", name: "国民的スター",    desc: "ファン支持率95以上に到達",      check: (c, p) => p.fanSupport >= 95 },
  { id: "iron_trust",   icon: "🤝", name: "絶対的信頼",      desc: "監督信頼度95以上に到達",        check: (c, p) => p.managerTrust >= 95 },
  { id: "all_star",     icon: "✨", name: "球宴のスター",    desc: "オールスターゲームに選出",      check: (c, p) => Boolean(p.selectedAllStarThisYear) },
  { id: "league_champ", icon: "🏆", name: "優勝請負人",      desc: "所属球団でリーグ優勝を達成",    check: (c, p) => (p.leagueChampions || 0) >= 1 },
  { id: "japan_champ",  icon: "🇯🇵", name: "日本一メンバー",  desc: "日本シリーズ制覇を達成",        check: (c, p) => (p.japanChampions || 0) >= 1 },
  { id: "series_mvp",   icon: "🔥", name: "シリーズ男(MVP)", desc: "日本シリーズMVPまたはWS MVPを獲得", check: (c, p) => (p.seriesMvpCount || 0) >= 1 },
  { id: "wbc_champ",    icon: "🌍", name: "世界一メンバー",  desc: "国際大会(WBC)で世界一を達成",   check: (c, p) => (p.wbcChampions || 0) >= 1 },
  { id: "wbc_mvp",      icon: "👑", name: "世界のMVP",       desc: "国際大会(WBC)で大会MVPを獲得",  check: (c, p) => (p.wbcMvpCount || 0) >= 1 },
  { id: "mlb_direct",   icon: "🌊", name: "パイオニア",      desc: "日本球界を経由せず直接MLBに挑戦", check: () => Boolean(typeof amateur !== "undefined" && amateur && String(amateur.backgroundHistory || "").includes("MLB直行")) },
  { id: "mlb_player",   icon: "🗽", name: "メジャーリーガー", desc: "MLB（メジャーリーグ）の舞台に到達", check: (c, p) => Boolean(p.hasPlayedMLB) && (p.mlbRosterStatus !== "MINORS" || (p.career1 && (p.career1.g || 0) > 0)) },
  { id: "ws_champ",     icon: "💍", name: "WSチャンピオン",  desc: "MLBワールドシリーズを制覇",     check: (c, p) => (p.wsChampions || 0) >= 1 },
  { id: "kbo_champ",    icon: "🇰🇷", name: "韓国シリーズ制覇", desc: "KBO韓国シリーズを制覇",        check: (c, p) => (p.kboChampions || 0) >= 1 },
  { id: "cpbl_champ",   icon: "🇹🇼", name: "台湾シリーズ制覇", desc: "CPBL台湾シリーズを制覇",       check: (c, p) => (p.cpblChampions || 0) >= 1 },
  { id: "mlb_title",    icon: "🇺🇸", name: "MLBタイトル",    desc: "MLBでタイトルを獲得",           check: (c, p) => (p.mlbTitlesCount || 0) >= 1 },
  { id: "mlb_mvp",      icon: "🏅", name: "MLB MVP",        desc: "MLBでシーズンMVPを獲得",        check: (c, p) => (p.mlbMvpCount || 0) >= 1 },
  {
    id: "triple_three",
    role: "batter",
    icon: "🌟",
    name: "トリプルスリー",
    desc: "規定打席以上で打率.300・30本塁打・30盗塁を同時達成",
    check: (c, p, s1) => {
      if (!s1) return false;
      const pa = s1.ab + s1.bb + s1.hbp + s1.sf;
      const avg = s1.ab > 0 ? s1.h / s1.ab : 0;
      return pa >= 443 && avg >= 0.300 && s1.hr >= 30 && s1.sb >= 30;
    }
  },
  {
    id: "triple_crown",
    role: "batter",
    icon: "👑",
    name: "三冠王",
    desc: "同一シーズンに首位打者・本塁打王・打点王を独占",
    check: (c, p, s1, titles) => {
      if (!titles || titles.length === 0) return false;
      const names = titles.map(t => t.name);
      return names.some(n => n.startsWith("首位打者")) &&
             names.some(n => n.startsWith("本塁打王")) &&
             names.some(n => n.startsWith("打点王"));
    }
  }
];

const kboSeasonEvents = [
  {
    title: "🤖 【KBO】ABS（自動投球判定システム）との駆け引き",
    text: "KBO特有のABS（ロボット審判）によるシビアな高低・左右のゾーン判定に直面しています。\nどのアプローチで攻略しますか？",
    choices: [
      {
        label: "📊 ABSのストライクゾーン傾向を徹底データ分析する（選球眼+2）",
        pLabel: "📊 ABSのストライクゾーン傾向を徹底データ分析する（制球+2）",
        action: () => {
          const k = isPitcherNow() ? "control" : "eye";
          addStat(k, 2);
          addTrust(2);
          return "ABSゾーンの境界を完全に把握し、安定した判定を引き出せるようになった！";
        }
      },
      {
        label: "🔥 ゾーンに頼らず圧倒的なパワーで押し切る（パワー+2）",
        pLabel: "🔥 ゾーンに頼らず圧倒的な球威で押し切る（球速+2）",
        action: () => {
          const k = isPitcherNow() ? "velocity" : "power";
          addStat(k, 2);
          addFan(3);
          return "力勝負のスタイルを貫き、スタンドの韓国ファンを沸かせた！";
        }
      }
    ]
  },
  {
    title: "📣 【KBO】熱狂的応援歌＆カルグンム文化",
    text: "韓国プロ野球名物の大音量応援と専用応援歌がスタンドに鳴り響いています！スタンドのファンから熱烈な声援を受けています。",
    choices: [
      {
        label: "🤝 試合後にファンサービス＆笑顔の挨拶で応える（支持率+8・調子UP）",
        action: () => {
          addFan(8);
          shiftCondition(1);
          return "試合後の丁寧なファン対応がSNSでバズり、スタンドからの人気が急上昇した！";
        }
      },
      {
        label: "🎧 集中を切らさず自分のルーティンに徹する（主要能力+1・信頼+3）",
        action: () => {
          const k = isPitcherNow() ? "breaking" : "contact";
          addStat(k, 1);
          addTrust(3);
          return "どんな歓声の中でも平常心を保ち、首脳陣の信頼を勝ち取った！";
        }
      }
    ]
  },
  {
    title: "☀️ 【KBO】真夏の酷暑＆ダブルヘッダー連戦",
    text: "梅雨明けの韓国の猛暑と雨天順延による過密日程が襲いかかります。主力として休めない中、どう乗り切りますか？",
    choices: [
      {
        label: "🥩 サムゲタンや栄養管理でスタミナを徹底補給する（回復/体力+2）",
        action: () => {
          const k = isPitcherNow() ? "stamina" : "speed";
          addStat(k, 2);
          return "滋養食で夏バテを跳ね返し、連戦をタフに戦い抜いた！";
        }
      },
      {
        label: "🧊 試合間のリカバリーケアを最優先する（調子UP・ケガ予防）",
        action: () => {
          shiftCondition(1);
          if (isPitcherNow()) addStat("recovery", 1);
          return "徹底したアイシングと睡眠管理で、後半戦へのコンディションを整えた！";
        }
      }
    ]
  }
];

const cpblSeasonEvents = [
  {
    title: "🏟️ 【CPBL】台北ドーム（臺北大巨蛋）4万人満員の大舞台",
    text: "台湾野球の聖地・台北ドームでの注目カード！満員の4万人の大観衆と台湾メディアのカメラがあなたに注目しています。",
    choices: [
      {
        label: "🔥 大舞台でフルスロットルのパフォーマンスを見せる（支持率+7・主要能力+1）",
        action: () => {
          const k = isPitcherNow() ? "velocity" : "power";
          addStat(k, 1);
          addFan(7);
          addTrust(3);
          return "台北ドームの熱狂を味方につけ、鮮烈な活躍で台湾のファンを魅了した！";
        }
      },
      {
        label: "🧠 冷静なゲームメイク・基本プレーに徹する（選球眼+2・信頼+4）",
        pLabel: "🧠 冷静なゲームメイク・基本プレーに徹する（制球+2・信頼+4）",
        action: () => {
          const k = isPitcherNow() ? "control" : "eye";
          addStat(k, 2);
          addTrust(4);
          return "大観衆の前でも冷静に役割を全うし、監督から絶大な信頼を得た！";
        }
      }
    ]
  },
  {
    title: "🌀 【CPBL】台風・スコール順延からの過密日程",
    text: "台湾特有の午後スコールと台風により試合順延が相次ぎ、シーズン終盤に向けた変則連戦が始まりました。",
    choices: [
      {
        label: "💧 湿気と打席への適応練習を重ねる（ミート+2）",
        pLabel: "💧 湿気とマウンドへの適応練習を重ねる（変化球+2）",
        action: () => {
          const k = isPitcherNow() ? "breaking" : "contact";
          addStat(k, 2);
          return "高温多湿な台湾の環境にも完全に適応し、安定した数字を残した！";
        }
      },
      {
        label: "🌙 台湾の夜市でリフレッシュして気分転換する（調子UP・支持率+4）",
        action: () => {
          shiftCondition(1);
          addFan(4);
          return "小籠包やタピオカを楽しみつつリフレッシュし、表情も明るくなった！";
        }
      }
    ]
  },
  {
    title: "📣 【CPBL】台湾式チア応援＆外国人枠サバイバル",
    condition: (p) => typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(p, "CPBL"),
    text: "各球団の華やかなチアリーダーと応援団が球場を盛り上げる一方、球団内では831最終登録枠を巡る外国人同士の競争が激化しています。",
    choices: [
      {
        label: "💪 練習から全力疾走・ハッスルプレーで首脳陣にアピール（守備+2・信頼+4）",
        pLabel: "💪 練習から全力疾走・ハッスルプレーで首脳陣にアピール（回復+2・信頼+4）",
        action: () => {
          const k = isPitcherNow() ? "recovery" : "defense";
          addStat(k, 2);
          addTrust(4);
          return "献身的な姿勢が首脳陣に高く評価され、登録枠争いで一歩リードした！";
        }
      },
      {
        label: "🕺 勝利のお立ち台パフォーマンスでファンの心を掴む（支持率+8）",
        action: () => {
          addFan(8);
          return "応援団と一緒に踊る姿が話題となり、台湾のファンから愛される助っ人になった！";
        }
      }
    ]
  }
];


// ============================================================================
// 日本独立リーグ 6リーグ・全30球団マスターデータ（2026年最新）
// ============================================================================
const indieTeamsData = {
  // 四国アイランドリーグplus（上位リーグ / 4球団）
  TOKUSHIMA:  { key: "TOKUSHIMA",  name: "徳島インディゴソックス",       shortName: "徳島",       league: "四国IL",         leagueLevel: "HIGH", bg: "#1e3a8a", tier: "TOP", scoutMult: 1.28, growthBonus: 1.18, overseasBonus: 1.15, reqShift: 2.0,  identity: "国内最強のNPB輩出マシン・最先端データ育成" },
  EHIME:      { key: "EHIME",      name: "愛媛マンダリンパイレーツ",     shortName: "愛媛",       league: "四国IL",         leagueLevel: "HIGH", bg: "#ea580c", tier: "MID", scoutMult: 1.08, growthBonus: 1.05, overseasBonus: 1.00, reqShift: 0.5,  identity: "堅実な育成と優勝争いの常連" },
  KAGAWA:     { key: "KAGAWA",     name: "香川オリーブガイナーズ",       shortName: "香川",       league: "四国IL",         leagueLevel: "HIGH", bg: "#15803d", tier: "MID", scoutMult: 1.05, growthBonus: 1.03, overseasBonus: 1.05, reqShift: 0.5,  identity: "四国ILの伝統名門・即戦力輩出" },
  KOCHI:      { key: "KOCHI",      name: "高知ファイティングドッグス",   shortName: "高知",       league: "四国IL",         leagueLevel: "HIGH", bg: "#b91c1c", tier: "DEV", scoutMult: 1.02, growthBonus: 1.02, overseasBonus: 1.20, reqShift: -0.5, identity: "個性派＆海外ルート豊富な情熱球団" },

  // ルートインBCリーグ（上位リーグ / 9球団）
  TOCHIGI:    { key: "TOCHIGI",    name: "栃木ゴールデンブレーブス",     shortName: "栃木",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#b45309", tier: "TOP", scoutMult: 1.18, growthBonus: 1.06, overseasBonus: 1.05, reqShift: 1.5,  identity: "元NPB大物も集う関東屈指の人気強豪" },
  SHINANO:    { key: "SHINANO",    name: "信濃グランセローズ",           shortName: "信濃",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#dc2626", tier: "TOP", scoutMult: 1.15, growthBonus: 1.05, overseasBonus: 1.00, reqShift: 1.5,  identity: "GCS常連の堅実強豪・観客動員トップ級" },
  GUNMA:      { key: "GUNMA",      name: "群馬ダイヤモンドペガサス",     shortName: "群馬",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#1d4ed8", tier: "TOP", scoutMult: 1.12, growthBonus: 1.05, overseasBonus: 1.00, reqShift: 1.0,  identity: "伝統の攻撃野球・リーグ優勝常連" },
  SAITAMA:    { key: "SAITAMA",    name: "埼玉武蔵ヒートベアーズ",       shortName: "埼玉武蔵",   league: "BCリーグ",       leagueLevel: "HIGH", bg: "#991b1b", tier: "MID", scoutMult: 1.12, growthBonus: 1.07, overseasBonus: 1.05, reqShift: 0.5,  identity: "首都圏でスカウト視察が多い育成巧者" },
  KANAGAWA:   { key: "KANAGAWA",   name: "神奈川フューチャードリームス", shortName: "神奈川",     league: "BCリーグ",       leagueLevel: "HIGH", bg: "#7c3aed", tier: "MID", scoutMult: 1.10, growthBonus: 1.05, overseasBonus: 1.00, reqShift: 0.5,  identity: "関東注目度◎・NPBとの交流戦豊富" },
  IBARAKI:    { key: "IBARAKI",    name: "茨城アストロプラネッツ",       shortName: "茨城",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#4338ca", tier: "MID", scoutMult: 1.08, growthBonus: 1.08, overseasBonus: 1.18, reqShift: 0.0,  identity: "データ分析＆NPB・海外輩出に積極的" },
  FUKUSHIMA:  { key: "FUKUSHIMA",  name: "福島レッドホープス",           shortName: "福島",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#be123c", tier: "MID", scoutMult: 1.00, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -0.5, identity: "東北の砦・実戦重視のハングリー球団" },
  CHIBA:      { key: "CHIBA",      name: "千葉スカイセイラーズ",         shortName: "千葉",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#0284c7", tier: "DEV", scoutMult: 0.98, growthBonus: 1.04, overseasBonus: 1.00, reqShift: -1.5, identity: "2026年BC参入の新鋭・若手出場機会◎" },
  YAMANASHI:  { key: "YAMANASHI",  name: "山梨ファイアーウィンズ",       shortName: "山梨",       league: "BCリーグ",       leagueLevel: "HIGH", bg: "#c2410c", tier: "DEV", scoutMult: 0.94, growthBonus: 1.03, overseasBonus: 1.00, reqShift: -2.0, identity: "新興球団・1年目から主力で暴れやすい" },

  // 日本海リーグ（中堅リーグ / 3球団）
  TOYAMA:     { key: "TOYAMA",     name: "富山GRNサンダーバーズ",        shortName: "富山",       league: "日本海L",        leagueLevel: "MID",  bg: "#047857", tier: "TOP", scoutMult: 1.04, growthBonus: 1.04, overseasBonus: 1.00, reqShift: 0.0,  identity: "北陸の名門・NPB輩出の安定株" },
  ISHIKAWA:   { key: "ISHIKAWA",   name: "石川ミリオンスターズ",         shortName: "石川",       league: "日本海L",        leagueLevel: "MID",  bg: "#0369a1", tier: "MID", scoutMult: 1.00, growthBonus: 1.04, overseasBonus: 1.00, reqShift: -0.5, identity: "伝統の北陸強豪・投手育成に定評" },
  SHIGA:      { key: "SHIGA",      name: "SHIGA HIJUMPS",                shortName: "滋賀",       league: "日本海L",        leagueLevel: "MID",  bg: "#0891b2", tier: "DEV", scoutMult: 0.88, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -2.5, identity: "2026年参入の新鋭・即戦力出場チャンス大" },

  // 九州アジアリーグ（下位・育成リーグ / 5球団）
  HINOKUNI:   { key: "HINOKUNI",   name: "火の国サラマンダーズ",         shortName: "火の国",     league: "九州アジアL",    leagueLevel: "LOW",  bg: "#b91c1c", tier: "TOP", scoutMult: 0.94, growthBonus: 1.04, overseasBonus: 1.05, reqShift: -2.0, identity: "九州アジアの盟主・リーグ内強豪" },
  KITAKYUSHU: { key: "KITAKYUSHU", name: "北九州下関フェニックス",       shortName: "北九州下関", league: "九州アジアL",    leagueLevel: "LOW",  bg: "#9333ea", tier: "MID", scoutMult: 0.86, growthBonus: 1.01, overseasBonus: 1.05, reqShift: -3.0, identity: "積極補強＆発信力の高い中堅球団" },
  OITA:       { key: "OITA",       name: "大分B-リングス",               shortName: "大分",       league: "九州アジアL",    leagueLevel: "LOW",  bg: "#166534", tier: "MID", scoutMult: 0.84, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -3.0, identity: "地元密着・粘り強い投手育成型" },
  MIYAZAKI:   { key: "MIYAZAKI",   name: "宮崎サンシャインズ",           shortName: "宮崎",       league: "九州アジアL",    leagueLevel: "LOW",  bg: "#d97706", tier: "DEV", scoutMult: 0.78, growthBonus: 1.01, overseasBonus: 1.00, reqShift: -4.2, identity: "若手抜擢・出場機会最優先の挑戦球団" },
  SAGA:       { key: "SAGA",       name: "佐賀アジアドリームズ",         shortName: "佐賀",       league: "九州アジアL",    leagueLevel: "LOW",  bg: "#0f766e", tier: "DEV", scoutMult: 0.76, growthBonus: 1.00, overseasBonus: 1.15, reqShift: -4.5, identity: "アジア多国籍軍団・国際色豊かな新興球団" },

  // さわかみ関西独立リーグ（下位・育成リーグ / 5球団）
  SAKAI:      { key: "SAKAI",      name: "堺シュライクス",               shortName: "堺",         league: "関西独立L",      leagueLevel: "LOW",  bg: "#0f172a", tier: "TOP", scoutMult: 0.92, growthBonus: 1.04, overseasBonus: 1.05, reqShift: -2.0, identity: "関西独立の王者・元NPB指導陣で育成" },
  OSAKA:      { key: "OSAKA",      name: "大阪ゼロロクブルズ",           shortName: "大阪",       league: "関西独立L",      leagueLevel: "LOW",  bg: "#1e40af", tier: "MID", scoutMult: 0.84, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -3.2, identity: "関西の老舗・実戦叩き上げ型" },
  HYOGO:      { key: "HYOGO",      name: "兵庫ブレイバーズ",             shortName: "兵庫",       league: "関西独立L",      leagueLevel: "LOW",  bg: "#7e22ce", tier: "MID", scoutMult: 0.84, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -3.2, identity: "関西独立L伝統球団・堅実な指導体制" },
  HIMEJI:     { key: "HIMEJI",     name: "姫路イーグレッターズ",         shortName: "姫路",       league: "関西独立L",      leagueLevel: "LOW",  bg: "#475569", tier: "DEV", scoutMult: 0.78, growthBonus: 1.01, overseasBonus: 1.00, reqShift: -4.2, identity: "新興球団・若手のアピール枠が豊富" },
  WAKAYAMA:   { key: "WAKAYAMA",   name: "和歌山ウェイブス",             shortName: "和歌山",     league: "関西独立L",      leagueLevel: "LOW",  bg: "#0284c7", tier: "DEV", scoutMult: 0.76, growthBonus: 1.01, overseasBonus: 1.00, reqShift: -4.5, identity: "地域密着・出場機会を掴みやすい環境" },

  // 北海道フロンティアリーグ（下位・育成リーグ / 4球団）
  ISHIKARI:   { key: "ISHIKARI",   name: "石狩レッドフェニックス",       shortName: "石狩",       league: "北海道FL",       leagueLevel: "LOW",  bg: "#dc2626", tier: "TOP", scoutMult: 0.88, growthBonus: 1.02, overseasBonus: 1.00, reqShift: -2.8, identity: "北海道FLの強豪・攻守のバランス型" },
  BIBAI:      { key: "BIBAI",      name: "美唄ブラックダイヤモンズ",     shortName: "美唄",       league: "北海道FL",       leagueLevel: "LOW",  bg: "#1e293b", tier: "DEV", scoutMult: 0.78, growthBonus: 1.01, overseasBonus: 1.00, reqShift: -4.2, identity: "北の大地で実戦を積む育成型" },
  SHIBETSU:   { key: "SHIBETSU",   name: "KAMIKAWA・士別サムライブレイズ", shortName: "士別",       league: "北海道FL",       leagueLevel: "LOW",  bg: "#0369a1", tier: "DEV", scoutMult: 0.78, growthBonus: 1.01, overseasBonus: 1.00, reqShift: -4.2, identity: "ハングリー精神あふれる道北の球団" },
  BETSUKAI:   { key: "BETSUKAI",   name: "別海パイロットスピリッツ",     shortName: "別海",       league: "北海道FL",       leagueLevel: "LOW",  bg: "#15803d", tier: "DEV", scoutMult: 0.74, growthBonus: 1.00, overseasBonus: 1.00, reqShift: -4.8, identity: "道東の新鋭・出場機会が豊富" }
};

function findIndieTeamProfile(teamKeyOrName) {
  if (!teamKeyOrName) return null;
  if (indieTeamsData[teamKeyOrName]) return indieTeamsData[teamKeyOrName];
  const raw = String(teamKeyOrName).split("(")[0].trim();
  const vals = Object.values(indieTeamsData);
  return vals.find(t => t.name === raw || raw.includes(t.name) || raw.includes(t.shortName)) || null;
}

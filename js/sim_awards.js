/**
 * 沢村賞の選考基準7項目（2026年新基準）をチェックし、達成数・達成項目リスト・受賞可否を返す
 */
function evaluateSawamuraAward7Criteria(c1, era, winPct, pitWAR = 0) {
  const ip = (c1.ipOuts || 0) / 3;
  const g = c1.g || 0;
  const gs = c1.gs || 0;
  const criteria = [
    { label: "25登板以上",   met: g >= 25,                             actual: `${g}登板` },
    { label: "8完投以上",    met: (c1.cg || 0) >= 8,                    actual: `${c1.cg || 0}完投` },
    { label: "15勝以上",     met: (c1.w || 0) >= 15,                    actual: `${c1.w || 0}勝` },
    { label: "勝率.600以上", met: winPct >= 0.600 && (c1.w || 0) >= 10, actual: winPct.toFixed(3).replace(/^0/, "") },
    { label: "180投球回以上", met: ip >= 180,                           actual: `${formatInnings(c1.ipOuts)}回` },
    { label: "150奪三振以上", met: (c1.so || 0) >= 150,                 actual: `${c1.so || 0}奪三振` },
    { label: "防御率2.50以下", met: !isNaN(era) && era <= 2.50 && ip >= 143, actual: isNaN(era) ? "-.--" : era.toFixed(2) }
  ];

  const metList = criteria.filter(c => c.met);
  const missedList = criteria.filter(c => !c.met);
  const count = metList.length;

  // 先発投手限定（先発率 GS / G >= 0.7）かつ規定投球回(143回)到達が大前提
  const isStarterRatioOk = g > 0 && (gs / g) >= 0.7;
  const isEligibleStarter = isStarterRatioOk && gs >= 15 && ip >= 143;
  let winProb = 0;

  if (isEligibleStarter) {
    if (count >= 6) {
      winProb = 1.00; // 6〜7項目達成は確定級
    } else if (count === 5) {
      winProb = (!isNaN(era) && era <= 2.50) ? 0.88 : 0.55; // 5項目達成でも防御率2.50超はやや厳格化
    } else if (count === 4 && (pitWAR >= 5.5 || (!isNaN(era) && era <= 2.00 && winPct >= 0.650))) {
      winProb = 0.45; // 4項目達成は圧倒的WAR/防御率時のみ（該当者なしの緊張感を維持）
    }
  }

  const won = Math.random() < winProb;
  const noWinner = !won && (!isEligibleStarter || (count <= 3 && pitWAR < 5.0)) && Math.random() < 0.35;
  return {
    eligible: isEligibleStarter && count >= 4,
    won,
    noWinner,
    count,
    metLabels: metList.map(c => `${c.label}(${c.actual})`),
    missedLabels: missedList.map(c => `${c.label}[実績:${c.actual}]`)
  };
}

/**
 * 4大リーグ共通：現代基準のMVP選考
 */
function evaluateSeasonMvpAward(titles, seasonWAR, isPitcher) {
  const lg = player.leagueMode || "NPB";
  if (!WAR_LEAGUE_CONSTANTS[lg]) return false;
  const isMLB = lg === "MLB";
  const suffix = isMLB ? "(MLB)" : (lg === "KBO" ? "(KBO)" : (lg === "CPBL" ? "(CPBL)" : ""));
  const teamRank = player.lastTeamRank || 3;
  const isTeamChamp = teamRank === 1;
  const isPlayoffTeam = teamRank <= 3;

  const majorTitleCount = (titles || []).filter(t => t && !t.name.startsWith("月間MVP") && !t.name.startsWith("GG") && !t.name.startsWith("金手套") && !t.name.startsWith("新人王") && !t.name.startsWith("B9") && !t.name.startsWith("SS")).length;

  let mvpProb = 0;
  const c1Ref = (player && player.current1) || {};
  if (isMLB) {
    const mlbRankPen = isPlayoffTeam ? 0 : -0.16;
    const hasCyYoung = (titles || []).some(t => t && t.name === "サイ・ヤング賞");
    if (isPitcher) {
      // 現代MLBの純投手MVPは2014年カーショウ以来不在の超レア枠（サイ・ヤング賞＋歴史的WARが前提）
      if (hasCyYoung && (seasonWAR >= 8.8 || (seasonWAR >= 8.2 && majorTitleCount >= 3))) {
        mvpProb = Math.max(0.10, Math.min(0.68, 0.24 + Math.max(0, seasonWAR - 8.2) * 0.22 + (isTeamChamp ? 0.08 : 0) + mlbRankPen));
      }
    } else {
      const mvpScore = seasonWAR * 10.0 + majorTitleCount * 2.5 + (isTeamChamp ? 3.5 : (isPlayoffTeam ? 1.5 : 0));
      if (seasonWAR >= 8.8 && (majorTitleCount >= 1 || seasonWAR >= 9.5)) {
        // Bクラス（PS逃し）でもWAR 8.8+級の歴史的成績なら受賞可能（DH専任も含む）
        mvpProb = Math.max(0.15, Math.min(0.92, 0.62 + Math.max(0, mvpScore - 88) * 0.02 + mlbRankPen));
      } else if (mvpScore >= 82 && seasonWAR >= 7.4) {
        mvpProb = Math.max(0.08, Math.min(0.84, 0.24 + (mvpScore - 82) * 0.038 + mlbRankPen));
      }
    }
  } else {
    const warNorm = lg === "CPBL" ? (seasonWAR * (143 / 120)) : seasonWAR;
    const pitAceAdj = (isPitcher && (lg === "KBO" || lg === "CPBL")) ? (majorTitleCount >= 1 ? 6.0 : 3.0) : 0;
    let reporterBatPen = 0;
    // Ver 4.28: NPB/KBO/CPBL野手MVPに記者投票らしい打撃インパクト基準（低打率・低OPS抑制）を適用
    if (!isPitcher) {
      const bStatM = (c1Ref && (c1Ref.ab || 0) > 0) ? c1Ref : (player.batCurrent1 || {});
      const abM = bStatM.ab || 0;
      const hM = bStatM.h || 0;
      const bbM = bStatM.bb || 0;
      const hbpM = bStatM.hbp || 0;
      const sfM = bStatM.sf || 0;
      const hrM = bStatM.hr || 0;
      const tbM = bStatM.tb || (hM + (bStatM.double || bStatM.b2 || 0) + (bStatM.triple || bStatM.b3 || 0) * 2 + hrM * 3);
      const avgM = abM > 0 ? hM / abM : 0;
      const obpDen = abM + bbM + hbpM + sfM;
      const opsM = (obpDen > 0 ? (hM + bbM + hbpM) / obpDen : 0) + (abM > 0 ? tbM / abM : 0);
      const hasCoreBatTitle = (titles || []).some(t => t && /^(?:首位打者|本塁打王|打点王)/.test(t.name));
      if (abM >= 200) {
        if (avgM < 0.250 && hrM < 35) {
          reporterBatPen += avgM < 0.235 ? 16.0 : 10.0;
        }
        if (!hasCoreBatTitle && opsM < 0.830) {
          reporterBatPen += opsM < 0.790 ? 10.0 : 5.0;
        }
      }
    }
    const mvpScore = warNorm * 8.5 + (isTeamChamp ? 12.0 : (teamRank === 2 ? 4.0 : 0)) + majorTitleCount * 3.5 + pitAceAdj - reporterBatPen;
    // BクラスからのMVPは2リーグ制後わずか4例（落合・バレンティン・岩隈ら）の超歴史的例外に限定
    const hasHistoricBClassFeat = majorTitleCount >= 2
      || seasonWAR >= 9.2
      || (isPitcher && (c1Ref.w || 0) >= 20)
      || (!isPitcher && Math.max(c1Ref.hr || 0, player.batCurrent1?.hr || 0) >= 45);
    const isBClassHero = teamRank >= 4 && seasonWAR >= 8.2 && hasHistoricBClassFeat;
    if (isBClassHero) {
      mvpProb = Math.min(0.75, 0.40 + Math.max(0, seasonWAR - 8.2) * 0.14);
    } else if (isTeamChamp && mvpScore >= 60) {
      mvpProb = Math.min(0.96, 0.42 + (mvpScore - 60) * 0.032);
    } else if (teamRank <= 3 && mvpScore >= 65) {
      mvpProb = Math.min(0.85, 0.25 + (mvpScore - 62) * 0.035);
    }
  }

  if (mvpProb > 0 && Math.random() < mvpProb) {
    if (!titles.some(t => t.name.startsWith("MVP"))) {
      titles.unshift({ name: `MVP${suffix}`, class: "t-awd" });
      if (isMLB) player.mlbMvpCount = (player.mlbMvpCount || 0) + 1;
      return true;
    }
  }
  return false;
}

function evaluateTitles() {
  let titles = [];
  const isMLB = player.leagueMode === "MLB";
  const isKBO = player.leagueMode === "KBO";
  const isCPBL = player.leagueMode === "CPBL";
  const isAsianOver = isKBO || isCPBL;
  const suffix = isMLB ? "(MLB)" : (isKBO ? "(KBO)" : (isCPBL ? "(CPBL)" : ""));
  const rawBallEnv = typeof getLeagueBallEnvironment === "function" ? getLeagueBallEnvironment() : 1.0;
  const env = Number.isFinite(rawBallEnv) ? rawBallEnv : 1.0;
  player.lastSawamuraReport = null;

  if (player.isPitcher) {
    const c1 = player.current1;
    const regIPOuts = getSeasonGames() * 3; // 規定投球回（NPB143 / MLB162 / KBO144 / CPBL120）
    const isRegIP = c1.ipOuts >= regIPOuts;
    const pr = calcPitcherRates(c1);
    const era = parseFloat(pr.era);
    const winPct = (c1.w + c1.l) > 0 ? (c1.w / (c1.w + c1.l)) : 0;
    const hp = (!isMLB && !isAsianOver) ? (c1.hld + (player.pitcherRole !== "SP" ? c1.w : 0)) : c1.hld;

    const topERA = (isMLB ? (2.45 + Math.random() * 0.45) : (isKBO ? (2.15 + Math.random() * 0.50) : (isCPBL ? (1.85 + Math.random() * 0.45) : (1.95 + Math.random() * 0.45)))) * env;
    const topW   = isMLB ? Math.floor(16 + Math.random() * 5) : (isKBO ? Math.floor(15 + Math.random() * 4) : (isCPBL ? Math.floor(12 + Math.random() * 4) : Math.floor(14 + Math.random() * 4)));
    const topSO  = isMLB ? Math.floor(215 + Math.random() * 45) : (isKBO ? Math.floor(180 + Math.random() * 45) : (isCPBL ? Math.floor(135 + Math.random() * 35) : Math.floor(165 + Math.random() * 40)));
    const topSV  = isMLB ? Math.floor(35 + Math.random() * 9) : (isKBO ? Math.floor(33 + Math.random() * 9) : (isCPBL ? Math.floor(26 + Math.random() * 8) : Math.floor(31 + Math.random() * 9)));
    const topHP  = isMLB
      ? Math.floor(33 + Math.random() * 8)
      : (isKBO
        ? Math.floor(31 + Math.random() * 8)
        : (isCPBL ? Math.floor(30 + Math.random() * 7) : Math.floor(36 + Math.random() * 10)));

    if (isRegIP && !isNaN(era) && era <= topERA) titles.push({ name: `最優秀防御率${suffix}`, class: "t-bat" });
    if (c1.w >= topW && c1.w > 0) titles.push({ name: `最多勝利${suffix}`, class: "t-bat" });
    if (c1.so >= topSO && c1.so > 0) titles.push({ name: `最多奪三振${suffix}`, class: "t-bat" });
    if (!isMLB && c1.w >= (isCPBL ? 10 : 13) && winPct >= (0.680 + Math.random() * 0.08)) {
      titles.push({ name: `最高勝率${suffix}`, class: "t-awd" });
    }
    const _eraInstAwd = (!isMLB && !isKBO && !isCPBL && typeof getEraInstitutionalRules === "function")
      ? getEraInstitutionalRules(player)
      : null;
    if ((!_eraInstAwd || _eraInstAwd.hasSave) && c1.sv >= topSV && c1.sv > 0) {
      titles.push({ name: `最多セーブ${suffix}`, class: "t-run" });
    }
    if (!isMLB && (!_eraInstAwd || _eraInstAwd.hasHold) && (player.pitcherRole === "RP" || (player.pitcherRole === "CP" && c1.hld > c1.sv)) && c1.hld >= (isCPBL ? 12 : 15) && hp >= topHP) {
      const holdTitleName = isKBO ? "最多ホールド(KBO)" : (isCPBL ? "中繼王(CPBL)" : "最優秀中継ぎ");
      titles.push({ name: holdTitleName, class: "t-run" });
    }

    if (isMLB) {
      player.mlbTitlesCount = (player.mlbTitlesCount || 0) + titles.length;
    }

    // 沢村賞（NPB先発・2026年新7項目選考基準） / サイ・ヤング賞（MLB・WAR最重視）
    const seasonPitWAR = typeof getSeasonTotalWAR === "function"
      ? getSeasonTotalWAR(player, player.calendarYear, player.leagueMode, c1)
      : 0;
    player.lastSawamuraReport = null;
    if (!isMLB && !isAsianOver) {
      const sawamura = evaluateSawamuraAward7Criteria(c1, era, winPct, seasonPitWAR);
      if (sawamura.count >= 4 || sawamura.won) {
        player.lastSawamuraReport = sawamura;
      }
      if (sawamura.won) {
        titles.push({ name: "沢村賞", class: "t-awd" });
      }
    } else if (isMLB) {
      const ipP = (c1.ipOuts || 0) / 3;
      const isStarterCy = (c1.g || 0) > 0 && ((c1.gs || 0) / c1.g) >= 0.5 && ipP >= 150;
      // 2014年創設のリベラ賞/ホフマン賞（最優秀救援投手賞）：守護神中心＋歴史的セットアッパー
      if (!isStarterCy && !isNaN(era)) {
        const isCloserRoy = (c1.sv || 0) >= 30 && era <= 2.35 && seasonPitWAR >= 1.8;
        const isSetupRoy = (c1.hld || 0) >= 28 && era <= 2.00 && seasonPitWAR >= 2.0;
        if (isCloserRoy || isSetupRoy) {
          const royRelProb = isCloserRoy
            ? Math.min(0.88, 0.42 + Math.max(0, 2.35 - era) * 0.22 + Math.max(0, (c1.sv || 0) - 30) * 0.014)
            : Math.min(0.55, 0.28 + Math.max(0, 2.00 - era) * 0.20);
          if (Math.random() < royRelProb && !titles.some(t => t && t.name === "最優秀救援(MLB)")) {
            titles.push({ name: "最優秀救援(MLB)", class: "t-run" });
            player.mlbTitlesCount = (player.mlbTitlesCount || 0) + 1;
          }
        }
      }
      // リリーフのサイ・ヤング賞は2003年ガニエ以来不在（2016ブリットン/2024クラセも落選）の超歴史的希少枠
      const k9Cy = ipP > 0 ? ((c1.so || 0) * 9 / ipP) : 0;
      const isHistRelieverCy = !isStarterCy && !isNaN(era) && era <= 0.85 && (c1.sv || 0) >= 48 && seasonPitWAR >= 4.5 && k9Cy >= 11.5;
      let cyWon = false;
      if (isStarterCy && !isNaN(era)) {
        const cyScore = seasonPitWAR * 11.0 + Math.max(0, (3.60 - era) * 8.0) + ((c1.so || 0) / 30) + (ipP / 35) + ((c1.w || 0) * 0.4);
        if (cyScore >= 94) cyWon = true;
        else if (cyScore >= 82) cyWon = Math.random() < Math.min(0.92, 0.35 + (cyScore - 82) * 0.05);
      } else if (isHistRelieverCy) {
        cyWon = Math.random() < 0.22;
      }
      if (cyWon) {
        titles.push({ name: "サイ・ヤング賞", class: "t-awd" });
        player.mlbTitlesCount = (player.mlbTitlesCount || 0) + 1;
      }
    }

    // 新人王（4大リーグ厳密資格チェック＋最低出場量＋WAR基準）
    const isRelieverRookieOk = (c1.sv || 0) >= 25 || (c1.hld || 0) >= 25;
    const rookieVolOkP = (c1.ipOuts || 0) >= (isCPBL ? 210 : 240) || (c1.g || 0) >= (isCPBL ? 30 : 35) || isRelieverRookieOk;
    if (!isMLB && !isAsianOver) {
      const prevIP = player.career1.ipOuts || 0;
      const isEligibleForRookie = !player.hasWonRookie && (player.proYear <= 5) && (prevIP <= 90) && !hasOtherProLeagueMainExperience(player, "NPB");
      if (isEligibleForRookie && rookieVolOkP && (seasonPitWAR >= 2.2 || (seasonPitWAR >= 1.5 && isRelieverRookieOk))) {
        if (Math.random() < (seasonPitWAR >= 3.0 ? 0.92 : 0.75)) {
          titles.push({ name: "新人王", class: "t-awd" });
          player.hasWonRookie = true;
        }
      }
    } else if (isKBO) {
      const prevIP = player.career1.ipOuts || 0;
      const isEligibleKboRookie = !player.hasWonKboRookie && (player.proYear <= 5) && (prevIP <= 90) && !hasOtherProLeagueMainExperience(player, "KBO");
      if (isEligibleKboRookie && rookieVolOkP && (seasonPitWAR >= 2.2 || (seasonPitWAR >= 1.5 && isRelieverRookieOk))) {
        if (Math.random() < (seasonPitWAR >= 3.0 ? 0.92 : 0.75)) {
          titles.push({ name: "新人王(KBO)", class: "t-awd" });
          player.hasWonKboRookie = true;
        }
      }
    } else if (isCPBL) {
      const prevIP = player.career1.ipOuts || 0;
      const isEligibleCpblRookie = !player.hasWonCpblRookie && ((player.proYear || 1) <= 2) && (prevIP < 120) && !hasOtherProLeagueMainExperience(player, "CPBL");
      if (isEligibleCpblRookie && rookieVolOkP && (seasonPitWAR >= 2.2 || (seasonPitWAR >= 1.5 && isRelieverRookieOk))) {
        if (Math.random() < (seasonPitWAR >= 3.0 ? 0.92 : 0.75)) {
          titles.push({ name: "新人王(CPBL)", class: "t-awd" });
          player.hasWonCpblRookie = true;
        }
      }
    } else if (isMLB) {
      // MLB新人王（NPB/KBO/CPBLからの移籍組もMLBでの前年までの通算投球回50回[150アウト]未満・登録45日未満なら対象）
      const priorMlb = getPriorMlbVolume(player);
      const isMlbRookieEligible = !player.hasWonMlbRookie && priorMlb.ipOuts < 150 && priorMlb.prevServiceDays < 45;
      const mlbRookieVolOkP = (c1.ipOuts || 0) >= 270 || (c1.g || 0) >= 40 || (c1.sv || 0) >= 22 || (c1.hld || 0) >= 24;
      if (isMlbRookieEligible && mlbRookieVolOkP && (seasonPitWAR >= 3.2 || (seasonPitWAR >= 2.0 && ((c1.sv || 0) >= 22 || (c1.hld || 0) >= 24)))) {
        if (Math.random() < (seasonPitWAR >= 4.0 ? 0.90 : 0.68)) {
          titles.push({ name: "新人王(MLB)", class: "t-awd" });
          player.hasWonMlbRookie = true;
          player.mlbTitlesCount = (player.mlbTitlesCount || 0) + 1;
          // 2022年CBA PPI特例：途中昇格の新人王受賞者は当該季サービスタイムを1.000年（172日）へ繰り上げ
          if ((player.mlbSeasonServiceDays || 0) < 172) {
            const addDaysPpi = 172 - (player.mlbSeasonServiceDays || 0);
            player.mlbSeasonServiceDays = 172;
            player.mlbServiceDays = (player.mlbServiceDays || 0) + addDaysPpi;
            recordCareerHighlight("🌟 MLB新人王受賞（CBA特例）により、今季サービスタイムが1.000年（172日）へ繰り上げ付与！");
          }
        }
      }
    }

    // 二刀流の1軍打撃タイトル判定（首位打者・本塁打王・打点王・盗塁王・ベストナイン(DH)）
    const isTwoWayAwards = typeof isTwoWayActive === "function" && isTwoWayActive(player) && player.batCurrent1;
    const batC1 = isTwoWayAwards ? player.batCurrent1 : null;
    const batPA = batC1 ? ((batC1.ab || 0) + (batC1.bb || 0) + (batC1.hbp || 0) + (batC1.sf || 0)) : 0;
    const hasTwoWayBatAwardQual = Boolean(isTwoWayAwards && (batPA >= 300 || (batC1.hr || 0) >= 25));
    if (hasTwoWayBatAwardQual) {
      const regPATw = isMLB ? 502 : (isKBO ? 446 : (isCPBL ? 372 : 443));
      const isRegPATw = batPA >= regPATw;
      const avgEnvMultTw = 1 + (env - 1) * 0.35;
      const hrRbiEnvMultTw = 1 + (env - 1) * 0.80;
      const topAVGTw = (isMLB ? (0.305 + Math.random() * 0.035) : (isKBO ? (0.328 + Math.random() * 0.032) : (isCPBL ? (0.315 + Math.random() * 0.030) : (0.310 + Math.random() * 0.035)))) * avgEnvMultTw;
      const topHRTw  = Math.floor((isMLB ? (40 + Math.random() * 14) : (isKBO ? (33 + Math.random() * 13) : (isCPBL ? (20 + Math.random() * 8) : (30 + Math.random() * 15)))) * hrRbiEnvMultTw);
      const topRBITw = Math.floor((isMLB ? (108 + Math.random() * 28) : (isKBO ? (105 + Math.random() * 27) : (isCPBL ? (78 + Math.random() * 20) : (90 + Math.random() * 30)))) * hrRbiEnvMultTw);
      const topSBTw  = isMLB ? Math.floor(38 + Math.random() * 20) : (isKBO ? Math.floor(34 + Math.random() * 15) : (isCPBL ? Math.floor(24 + Math.random() * 12) : Math.floor(30 + Math.random() * 15)));

      const twAVG = (batC1.ab || 0) > 0 ? ((batC1.h || 0) / batC1.ab) : 0;
      const twDenomOBP = (batC1.ab || 0) + (batC1.bb || 0) + (batC1.hbp || 0) + (batC1.sf || 0);
      const twOBP = twDenomOBP > 0 ? (((batC1.h || 0) + (batC1.bb || 0) + (batC1.hbp || 0)) / twDenomOBP) : 0;
      const twSLG = (batC1.ab || 0) > 0 ? ((batC1.tb || 0) / batC1.ab) : 0;
      const twOPS = twOBP + twSLG;
      const shortfallPATw = Math.max(0, regPATw - batPA);
      const shortfallAVGTw = (!isRegPATw && batPA > 0 && ((batC1.ab || 0) + shortfallPATw) > 0)
        ? ((batC1.h || 0) / ((batC1.ab || 0) + shortfallPATw))
        : 0;

      const twBatTitles = [];
      if ((isRegPATw && twAVG >= topAVGTw) || (!isRegPATw && shortfallAVGTw >= topAVGTw)) twBatTitles.push({ name: `首位打者${suffix}`, class: "t-bat" });
      if ((batC1.hr || 0) >= topHRTw && (batC1.hr || 0) > 0) twBatTitles.push({ name: `本塁打王${suffix}`, class: "t-bat" });
      if ((batC1.rbi || 0) >= topRBITw && (batC1.rbi || 0) > 0) twBatTitles.push({ name: `打点王${suffix}`, class: "t-bat" });
      if ((batC1.sb || 0) >= topSBTw && (batC1.sb || 0) > 0) twBatTitles.push({ name: `盗塁王${suffix}`, class: "t-run" });

      if (isMLB && twBatTitles.length > 0) {
        player.mlbTitlesCount = (player.mlbTitlesCount || 0) + twBatTitles.length;
      }
      twBatTitles.forEach(t => {
        if (!titles.some(ex => ex && ex.name === t.name)) titles.push(t);
      });

      const isTwDhLeague = typeof hasLeagueDhRule === "function" ? hasLeagueDhRule(player) : true;
      const twDhGames = Number(batC1.dhG) || 0;
      if (isTwDhLeague || twDhGames >= Math.round(getSeasonGames() * 0.30)) {
        const lgOpsBaseTw = (typeof WAR_LEAGUE_CONSTANTS !== "undefined" && WAR_LEAGUE_CONSTANTS[player.leagueMode]?.lgOPS)
          ? WAR_LEAGUE_CONSTANTS[player.leagueMode].lgOPS
          : 0.675;
        const b9EnvShiftTw = isMLB
          ? (env - 1) * 0.40
          : (lgOpsBaseTw - 0.665) * 0.75 + (env - 1) * 0.40;
        const dhThreshTw = (isMLB ? 0.875 : 0.820) + b9EnvShiftTw;
        const runB9BonusTw = isMLB
          ? Math.min(0.030, (batC1.sb || 0) * 0.0009)
          : Math.min(0.075, (batC1.sb || 0) * 0.0020);
        const dhScoreTw = twOPS + runB9BonusTw * 0.6;
        const twTeamRank = player.lastTeamRank || 3;
        const twFanAdj = ((player.fanSupport || 50) - 50) * 0.002;
        const twRankAdj = !isMLB ? (twTeamRank === 1 ? 0.08 : (twTeamRank === 2 ? 0.03 : 0)) : 0;
        const ssBaseTw = isMLB ? 0.46 : 0.58;
        const ssMaxTw = isMLB ? 0.86 : 0.94;
        const dhProbTw = Math.max(0.28, Math.min(ssMaxTw, ssBaseTw + Math.min(0.26, Math.max(0, dhScoreTw - dhThreshTw) * 1.3) + twFanAdj + twRankAdj));
        const eligibleDhB9Tw = isRegPATw || (batPA >= Math.round(regPATw * 0.85) && dhScoreTw >= dhThreshTw + 0.030);
        if (eligibleDhB9Tw && dhScoreTw >= dhThreshTw && Math.random() < dhProbTw) {
          const b9DhLabel = isMLB ? "SS(DH)" : (isKBO ? "GG(DH/KBO)" : (isCPBL ? "最佳十人(DH)" : "B9(DH)"));
          if (!titles.some(t => t && t.name === b9DhLabel)) {
            titles.push({ name: b9DhLabel, class: "t-awd" });
          }
        }
      }
    }

    // 投手MVP（現代WAR基準：二刀流で打撃実績ありの場合は合算WAR＋投打タイトルでMVP選考）
    evaluateSeasonMvpAward(titles, seasonPitWAR, !hasTwoWayBatAwardQual);

    // ゴールデングラブ賞（先発投手中心：規定投球回または先発率70%以上＋当季失策連動）
    const isStarterForGG = isRegIP || ((c1.gs || 0) >= 15 && (c1.g || 0) > 0 && ((c1.gs || 0) / c1.g) >= 0.70);
    const pErr = c1.e || 0;
    if (isStarterForGG && (player.stats.defense ?? 40) >= 68 && pErr <= 3) {
      const pGgProb = Math.max(0.10, Math.min(0.62,
        0.24 + Math.max(0, (player.stats.defense - 68) * 0.015) + (isRegIP ? 0.10 : 0) + (pErr === 0 ? 0.12 : (pErr <= 1 ? 0.05 : -0.10))
      ));
      if (Math.random() < pGgProb) {
        titles.push({ name: isKBO ? "GG(KBO)" : (isCPBL ? "金手套(CPBL)" : (isMLB ? "GG(MLB)" : "GG")), class: "t-awd" });
      }
    }

    // 投手ベストナイン（KBOはGGに統合、CPBLは最佳十人／現実はほぼ先発独占・リリーフは超歴史的例外のみ）
    const pTitleCount = titles.filter(t => !t.name.startsWith("GG") && !t.name.startsWith("金手套") && !t.name.startsWith("新人王") && !t.name.startsWith("B9") && !t.name.startsWith("SS") && !t.name.startsWith("最佳十人") && !t.name.startsWith("首位打者") && !t.name.startsWith("本塁打王") && !t.name.startsWith("打点王") && !t.name.startsWith("盗塁王")).length;
    const hasMajorPitchAward = titles.some(t => t.name === "沢村賞" || t.name === "サイ・ヤング賞");
    const pTeamRank = player.lastTeamRank || 3;
    const pRankB9Adj = !isMLB ? (pTeamRank === 1 ? 0.08 : (pTeamRank === 2 ? 0.03 : 0)) : 0;
    const isStarterB9 = isRegIP && !isNaN(era) && (hasMajorPitchAward || pTitleCount >= 1 || (era <= (isAsianOver ? 2.75 : 2.35) && c1.w >= (isCPBL ? 10 : 12)));
    const isRelieverB9 = !isRegIP && pTitleCount >= 1 && c1.g >= (isCPBL ? 50 : 58) && !isNaN(era) && era <= (isAsianOver ? 1.40 : 1.10) && (c1.sv || 0) >= (isCPBL ? 35 : 45);
    if (isStarterB9 || isRelieverB9) {
      let pB9Base = isRelieverB9 && !isStarterB9 ? 0.20 : 0.60;
      if (isRelieverB9 && !isStarterB9) {
        if (era <= 0.80 || pTitleCount >= 2) pB9Base = 0.35;
      } else {
        if (hasMajorPitchAward || pTitleCount >= 2) pB9Base = 0.85;
        else if (pTitleCount >= 1 || (!isNaN(era) && era <= 2.10 && c1.w >= 14)) pB9Base = 0.74;
      }
      const pFanAdj = ((player.fanSupport || 50) - 50) * 0.002;
      const pB9Prob = Math.max(0.15, Math.min(0.95, pB9Base + pFanAdj + pRankB9Adj));
      if (Math.random() < pB9Prob) {
        const b9Label = isMLB ? "B9(MLB)" : (isKBO ? "GG(KBO)" : (isCPBL ? "最佳十人(CPBL)" : "B9"));
        if (!titles.some(t => t.name === b9Label)) {
          titles.push({ name: b9Label, class: "t-awd" });
        }
      }
    }

    // カムバック賞（直近2年以内の全治70試合以上・手術等の重傷からの復活活躍 / 直メジャー帰国1年目は対象外）
    if (player.hadMajorInjuryForComeback && ((player.proYear || 1) - (player.majorInjuryProYear || 0)) > 2) {
      player.hadMajorInjuryForComeback = false;
    }
    if (player.hadMajorInjuryForComeback && (player.injuryGamesLeft || 0) === 0 && (player.seasonInjuryGames || 0) < 25 && !(!isMLB && player.justReturnedFromDirectMLB)) {
      const comebackOk = (isRegIP && !isNaN(era) && era <= 2.60 && c1.w >= 12)
        || (c1.g >= 50 && !isNaN(era) && era <= 2.20 && (c1.sv >= 28 || c1.hld >= 28));
      if (comebackOk) {
        player.hadMajorInjuryForComeback = false;
        titles.push({ name: `カムバック賞${suffix}`, class: "t-awd" });
        player.fanSupport = Math.min(100, player.fanSupport + 12);
        player.managerTrust = Math.min(100, player.managerTrust + 10);
        recordCareerHighlight(`🏆 大怪我からの完全復活を果たし「カムバック賞${suffix}」を受賞！`);
      } else if ((player.proYear || 1) > (player.majorInjuryProYear || 0) && ((c1.ip || 0) >= 80 || (c1.g || 0) >= 30)) {
        // すでに1軍で本格復帰シーズンを消化済みのため、次年度への持ち越しを防ぐ
        player.hadMajorInjuryForComeback = false;
      }
    }

    // 最優秀バッテリー賞（NPB先発）
    if (!isMLB && !isAsianOver && player.pitcherRole === "SP" && isRegIP && !isNaN(era) && era <= 2.55 && c1.w >= 12) {
      if (Math.random() < 0.55) {
        titles.push({ name: "最優秀バッテリー賞", class: "t-awd" });
      }
    }

    // 連盟特別表彰（NPB歴史的シーズン記録）
    if (!isMLB && !isAsianOver) {
      const hasPitchSpecialRecord = c1.w >= 20 || (isRegIP && !isNaN(era) && era <= 1.30) || c1.so >= 250 || c1.sv >= 45;
      if (hasPitchSpecialRecord) {
        titles.push({ name: "連盟特別表彰", class: "t-awd" });
      }
    }

    if (!isMLB && !isAsianOver && (player.seasonMonthlyMvpCount || 0) > 0) {
      const mLabel = player.seasonMonthlyMvpCount >= 2 ? `月間MVP×${player.seasonMonthlyMvpCount}` : "月間MVP";
      titles.push({ name: mLabel, class: "t-awd" });
    }

    if (titles.length > 0) {
      let bonus = titles.length * 10;
      if (titles.some(t => t.name.startsWith("MVP") || t.name === "沢村賞" || t.name === "サイ・ヤング賞")) bonus += 20;
      if (titles.some(t => t.name.startsWith("新人王"))) bonus += 15;
      player.fanSupport = Math.min(100, player.fanSupport + bonus);
      player.managerTrust = Math.min(100, player.managerTrust + bonus);
    }
    if (typeof updateReplayDexFromPlayer === "function") {
      const officialTitlesP = titles.filter(t => typeof isOfficialSeasonTitleName === "function"
        ? isOfficialSeasonTitleName(t)
        : (t && typeof t.name === "string" && !t.name.includes("月間MVP") && !t.name.startsWith("兵役完了") && !t.name.startsWith("2軍")));
      updateReplayDexFromPlayer(player, {
        year: player.calendarYear,
        leagueMode: player.leagueMode || "NPB",
        teamKey: player.teamKey,
        teamName: player.teamName,
        firstTeamPlayed: Boolean((player.current1 && (player.current1.g || 0) > 0) || (batC1 && (batC1.g || 0) > 0)),
        seasonTitles: officialTitlesP
      });
    }
    return titles;
  }

  const regPA = isMLB ? 502 : (isKBO ? 446 : (isCPBL ? 372 : 443));
  const pa = player.current1.ab + player.current1.bb + player.current1.hbp + player.current1.sf;
  const isRegPA = pa >= regPA;
  
  const avgEnvMult = 1 + (env - 1) * 0.35;
  const hrRbiEnvMult = 1 + (env - 1) * 0.80;
  const topAVG = (isMLB ? (0.305 + Math.random() * 0.035) : (isKBO ? (0.328 + Math.random() * 0.032) : (isCPBL ? (0.315 + Math.random() * 0.030) : (0.310 + Math.random() * 0.035)))) * avgEnvMult;
  const topHR  = Math.floor((isMLB ? (40 + Math.random() * 14) : (isKBO ? (33 + Math.random() * 13) : (isCPBL ? (20 + Math.random() * 8) : (30 + Math.random() * 15)))) * hrRbiEnvMult);
  const topRBI = Math.floor((isMLB ? (108 + Math.random() * 28) : (isKBO ? (105 + Math.random() * 27) : (isCPBL ? (78 + Math.random() * 20) : (90 + Math.random() * 30)))) * hrRbiEnvMult);
  const topSB  = isMLB ? Math.floor(38 + Math.random() * 20) : (isKBO ? Math.floor(34 + Math.random() * 15) : (isCPBL ? Math.floor(24 + Math.random() * 12) : Math.floor(30 + Math.random() * 15)));
  const topOBP = isMLB ? (0.385 + Math.random() * 0.040) : (isKBO ? (0.410 + Math.random() * 0.035) : (isCPBL ? (0.390 + Math.random() * 0.035) : (0.390 + Math.random() * 0.040)));
  const topH   = isKBO ? Math.floor(175 + Math.random() * 24) : (isCPBL ? Math.floor(142 + Math.random() * 22) : (!isMLB ? Math.floor(158 + Math.random() * 24) : 999));

  const myAVG = player.current1.ab > 0 ? (player.current1.h / player.current1.ab) : 0;
  const denomOBP = player.current1.ab + player.current1.bb + player.current1.hbp + player.current1.sf;
  const myOBP = denomOBP > 0 ? ((player.current1.h + player.current1.bb + player.current1.hbp) / denomOBP) : 0;
  const mySLG = player.current1.ab > 0 ? (player.current1.tb / player.current1.ab) : 0;
  const myOPS = myOBP + mySLG;

  // 公認野球規則 9.22(a): 規定打席不足でも、不足打席数を無安打打数として加算した仮想打率・出塁率が1位を上回ればタイトル獲得
  const shortfallPA = Math.max(0, regPA - pa);
  const shortfallAVG = (!isRegPA && pa > 0 && (player.current1.ab + shortfallPA) > 0)
    ? (player.current1.h / (player.current1.ab + shortfallPA))
    : 0;
  const shortfallOBP = (!isRegPA && pa > 0 && (denomOBP + shortfallPA) > 0)
    ? ((player.current1.h + player.current1.bb + player.current1.hbp) / (denomOBP + shortfallPA))
    : 0;
  if ((isRegPA && myAVG >= topAVG) || (!isRegPA && shortfallAVG >= topAVG)) titles.push({ name: `首位打者${suffix}`, class: "t-bat" });
  if (player.current1.hr >= topHR && player.current1.hr > 0) titles.push({ name: `本塁打王${suffix}`, class: "t-bat" });
  if (player.current1.rbi >= topRBI && player.current1.rbi > 0) titles.push({ name: `打点王${suffix}`, class: "t-bat" });
  if (player.current1.sb >= topSB && player.current1.sb > 0) titles.push({ name: `盗塁王${suffix}`, class: "t-run" });
  if ((isRegPA && myOBP >= topOBP) || (!isRegPA && shortfallOBP >= topOBP)) titles.push({ name: `最高出塁率${suffix}`, class: "t-bat" });
  if ((isKBO || isCPBL || !isMLB) && player.current1.h >= topH) {
    titles.push({ name: isKBO ? "最多安打(KBO)" : (isCPBL ? "安打王(CPBL)" : "最多安打"), class: "t-bat" });
  }

  if (isMLB) {
    player.mlbTitlesCount = (player.mlbTitlesCount || 0) + titles.length;
  }

  const isMainlyDH = player.current1.dhG >= Math.round(getSeasonGames() * 0.42);
  const bTeamRank = player.lastTeamRank || 3;
  const fanAdj = ((player.fanSupport || 50) - 50) * 0.002; // 支持率0〜100で -10%〜+10% の弱い補正
  const bRankB9Adj = !isMLB ? (bTeamRank === 1 ? 0.08 : (bTeamRank === 2 ? 0.03 : 0)) : 0;
  // MLBシルバースラッガー(SS)は純打撃賞のため守備ボーナスを除外し、NPB/KBO/CPBLは走塁・守備・優勝貢献も評価
  const runB9Bonus = isMLB
    ? Math.min(0.030, (player.current1.sb || 0) * 0.0009)
    : Math.min(0.075, (player.current1.sb || 0) * 0.0020);
  const defB9Bonus = (isMainlyDH || isMLB)
    ? 0
    : Math.max(0, Math.min(player.posKey === "C" ? 0.075 : 0.060, (player.current1.uzr || 0) * (player.posKey === "C" ? 0.0075 : 0.0055)));

  const lgOpsBase = (typeof WAR_LEAGUE_CONSTANTS !== "undefined" && WAR_LEAGUE_CONSTANTS[player.leagueMode]?.lgOPS)
    ? WAR_LEAGUE_CONSTANTS[player.leagueMode].lgOPS
    : 0.675;
  const b9EnvShift = isMLB
    ? (env - 1) * 0.40
    : (lgOpsBase - 0.665) * 0.75 + (env - 1) * 0.40;
  // 現代NPB投高打低（2025〜2026年実例：捕手・遊撃・外野3枠）およびMLB SS純打撃ラインに準拠
  const basePosThresh = isMLB
    ? { "C": 0.770, "SS": 0.800, "2B": 0.790, "3B": 0.835, "1B": 0.855, "OF": 0.840, "DH": 0.875 }
    : { "C": 0.630, "SS": 0.695, "2B": 0.735, "3B": 0.785, "1B": 0.805, "OF": 0.755, "DH": 0.820 };

  const ssBaseProb = isMLB ? 0.46 : 0.58;
  const ssMaxProb = isMLB ? 0.86 : 0.94;
  if (isMainlyDH) {
    const dhThresh = basePosThresh.DH + b9EnvShift;
    const dhScore = myOPS + runB9Bonus * 0.6;
    const dhProb = Math.max(0.28, Math.min(ssMaxProb, ssBaseProb + Math.min(0.26, Math.max(0, dhScore - dhThresh) * 1.3) + fanAdj + bRankB9Adj));
    if (isRegPA && dhScore >= dhThresh && Math.random() < dhProb) {
      titles.push({ name: isMLB ? "SS(DH)" : (isKBO ? "GG(DH/KBO)" : (isCPBL ? "最佳十人(DH)" : "B9(DH)")), class: "t-awd" });
    }
  } else {
    const isCatcherPos = player.posKey === "C";
    const thresh = (basePosThresh[player.posKey] ?? basePosThresh.OF) + b9EnvShift;
    // NPB/KBO/CPBLのB9は規定打席制限なし（捕手70%以上、その他も75%以上かつ走塁・守備・高OPSなら受賞可）
    const eligibleB9 = isRegPA
      || (isCatcherPos && pa >= Math.round(regPA * (isMLB ? 0.74 : 0.70)))
      || (!isMLB && pa >= Math.round(regPA * 0.75) && ((player.current1.sb || 0) >= 25 || (player.current1.uzr || 0) >= 5.0 || myOPS >= thresh + 0.050));
    const eligibleGG = isRegPA || (isCatcherPos && pa >= Math.round(regPA * 0.70)) || (!isMLB && (player.current1.g || 0) >= Math.round(getSeasonGames() * 0.50));
    const b9Score = myOPS + runB9Bonus + defB9Bonus;
    const catcherChampAdj = (!isMLB && isCatcherPos && bTeamRank === 1 && (player.current1.uzr || 0) >= 2.0) ? 0.05 : 0;
    const b9Prob = Math.max(0.28, Math.min(ssMaxProb, ssBaseProb + Math.min(0.26, Math.max(0, b9Score - thresh) * 1.3) + fanAdj + bRankB9Adj + catcherChampAdj));
    if (eligibleB9 && b9Score >= thresh && Math.random() < b9Prob) {
      titles.push({ name: isMLB ? "SS" : (isKBO ? "GG(KBO)" : (isCPBL ? "最佳十人(CPBL)" : "B9")), class: "t-awd" });
    }
    const ggUzrMin = ({ SS: 6.5, "2B": 6.0, "3B": 6.0, OF: 5.0, C: 4.5, "1B": 3.5 }[player.posKey] ?? 5.5) + (isMLB ? 2.5 : 0);
    const ggErrMax = { SS: 14, "2B": 12, "3B": 13, OF: 8, C: 10, "1B": 8 }[player.posKey] ?? 12;
    const ggProb = isMLB
      ? Math.max(0.35, Math.min(0.82, 0.45 + Math.max(0, (player.current1.uzr || 0) - ggUzrMin) * 0.045))
      : Math.max(0.55, Math.min(0.92, 0.58 + Math.max(0, (player.current1.uzr || 0) - ggUzrMin) * 0.045 + Math.max(0, (ggErrMax - (player.current1.e || 0)) * 0.01) + fanAdj + (bTeamRank === 1 ? 0.05 : 0)));
    if (!isKBO && eligibleGG && player.current1.uzr >= ggUzrMin && player.current1.e <= ggErrMax && Math.random() < ggProb) {
      titles.push({ name: isMLB ? "GG(MLB)" : (isCPBL ? "金手套(CPBL)" : "GG"), class: "t-awd" });
    }
  }

  // 最優秀バッテリー賞（NPB捕手）
  if (!isMLB && !isAsianOver && player.posKey === "C" && (player.current1.g || 0) >= 85 && (player.current1.uzr || 0) >= 2.5 && (player.current1.e || 0) <= 8) {
    if (Math.random() < 0.45) {
      titles.push({ name: "最優秀バッテリー賞", class: "t-awd" });
    }
  }

  // 連盟特別表彰（NPB歴史的記録・トリプルスリー等）
  if (!isMLB && !isAsianOver) {
    const isTripleThree = isRegPA && myAVG >= 0.300 && (player.current1.hr || 0) >= 30 && (player.current1.sb || 0) >= 30;
    const hasBatSpecialRecord = (isRegPA && myAVG >= 0.355) || (player.current1.hr || 0) >= 45 || (player.current1.sb || 0) >= 50 || (player.current1.h || 0) >= 200 || isTripleThree;
    if (hasBatSpecialRecord) {
      titles.push({ name: "連盟特別表彰", class: "t-awd" });
    }
  }

  if (!isMLB && !isAsianOver && (player.seasonMonthlyMvpCount || 0) > 0) {
    const mLabel = player.seasonMonthlyMvpCount >= 2 ? `月間MVP×${player.seasonMonthlyMvpCount}` : "月間MVP";
    titles.push({ name: mLabel, class: "t-awd" });
  }

  const seasonBatWAR = typeof getSeasonTotalWAR === "function"
    ? getSeasonTotalWAR(player, player.calendarYear, player.leagueMode, player.current1)
    : 0;

  if (!isMLB && !isAsianOver) {
    const previous1軍PA = player.career1.ab + player.career1.bb + player.career1.hbp + player.career1.sf;
    const isEligibleForRookie = !player.hasWonRookie && (player.proYear <= 5) && (previous1軍PA <= 60) && !hasOtherProLeagueMainExperience(player, "NPB");

    if (isEligibleForRookie && pa >= 220 && seasonBatWAR >= 2.2) {
      if (Math.random() < (seasonBatWAR >= 3.0 ? 0.92 : 0.78)) {
        titles.push({ name: "新人王", class: "t-awd" });
        player.hasWonRookie = true;
      }
    }
  } else if (isKBO) {
    const previous1軍PA = player.career1.ab + player.career1.bb + player.career1.hbp + player.career1.sf;
    const isEligibleKboRookie = !player.hasWonKboRookie && (player.proYear <= 5) && (previous1軍PA <= 60) && !hasOtherProLeagueMainExperience(player, "KBO");
    if (isEligibleKboRookie && pa >= 220 && seasonBatWAR >= 2.2) {
      if (Math.random() < (seasonBatWAR >= 3.0 ? 0.92 : 0.78)) {
        titles.push({ name: "新人王(KBO)", class: "t-awd" });
        player.hasWonKboRookie = true;
      }
    }
  } else if (isCPBL) {
    const previous1軍PA = player.career1.ab + player.career1.bb + player.career1.hbp + player.career1.sf;
    const isEligibleCpblRookie = !player.hasWonCpblRookie && ((player.proYear || 1) <= 2) && (previous1軍PA < 124) && !hasOtherProLeagueMainExperience(player, "CPBL");
    if (isEligibleCpblRookie && pa >= 185 && seasonBatWAR >= 2.2) {
      if (Math.random() < (seasonBatWAR >= 3.0 ? 0.92 : 0.78)) {
        titles.push({ name: "新人王(CPBL)", class: "t-awd" });
        player.hasWonCpblRookie = true;
      }
    }
  } else if (isMLB) {
    // MLB新人王（NPB/KBO/CPBLからの移籍組もMLBでの前年までの通算打数130打数未満・登録45日未満なら対象）
    const priorMlb = getPriorMlbVolume(player);
    const isMlbRookieEligible = !player.hasWonMlbRookie && priorMlb.ab < 130 && priorMlb.prevServiceDays < 45;
    if (isMlbRookieEligible && pa >= 260 && seasonBatWAR >= 3.2) {
      if (Math.random() < (seasonBatWAR >= 4.0 ? 0.90 : 0.68)) {
        titles.push({ name: "新人王(MLB)", class: "t-awd" });
        player.hasWonMlbRookie = true;
        player.mlbTitlesCount = (player.mlbTitlesCount || 0) + 1;
        // 2022年CBA PPI特例：途中昇格の新人王受賞者は当該季サービスタイムを1.000年（172日）へ繰り上げ
        if ((player.mlbSeasonServiceDays || 0) < 172) {
          const addDaysPpiB = 172 - (player.mlbSeasonServiceDays || 0);
          player.mlbSeasonServiceDays = 172;
          player.mlbServiceDays = (player.mlbServiceDays || 0) + addDaysPpiB;
          recordCareerHighlight("🌟 MLB新人王受賞（CBA特例）により、今季サービスタイムが1.000年（172日）へ繰り上げ付与！");
        }
      }
    }
  }

  evaluateSeasonMvpAward(titles, seasonBatWAR, false);

  // カムバック賞（直近2年以内の全治70試合以上・手術等の重傷からの復活活躍 / 直メジャー帰国1年目は対象外）
  if (player.hadMajorInjuryForComeback && ((player.proYear || 1) - (player.majorInjuryProYear || 0)) > 2) {
    player.hadMajorInjuryForComeback = false;
  }
  if (player.hadMajorInjuryForComeback && (player.injuryGamesLeft || 0) === 0 && (player.seasonInjuryGames || 0) < 25 && !(!isMLB && player.justReturnedFromDirectMLB)) {
    const comebackOk = isRegPA && (myOPS >= 0.860 || (myAVG >= 0.305 && player.current1.hr >= 20) || player.current1.hr >= 28);
    const comebackSeasonPA = (player.current1.ab || 0) + (player.current1.bb || 0) + (player.current1.hbp || 0) + (player.current1.sf || 0);
    if (comebackOk) {
      player.hadMajorInjuryForComeback = false;
      titles.push({ name: `カムバック賞${suffix}`, class: "t-awd" });
      player.fanSupport = Math.min(100, player.fanSupport + 12);
      player.managerTrust = Math.min(100, player.managerTrust + 10);
      recordCareerHighlight(`🏆 大怪我からの完全復活を果たし「カムバック賞${suffix}」を受賞！`);
    } else if ((player.proYear || 1) > (player.majorInjuryProYear || 0) && ((player.current1.g || 0) >= 80 || comebackSeasonPA >= 250)) {
      // すでに1軍で本格復帰シーズンを消化済みのため、次年度への持ち越しを防ぐ
      player.hadMajorInjuryForComeback = false;
    }
  }

  if (titles.length > 0) {
    let bonus = titles.length * 10;
    if (titles.some(t => t.name.startsWith("MVP"))) bonus += 20;
    if (titles.some(t => t.name.startsWith("新人王"))) bonus += 15;
    
    player.fanSupport = Math.min(100, player.fanSupport + bonus);
    player.managerTrust = Math.min(100, player.managerTrust + bonus);
  }
  if (typeof updateReplayDexFromPlayer === "function") {
    const officialTitlesB = titles.filter(t => typeof isOfficialSeasonTitleName === "function"
      ? isOfficialSeasonTitleName(t)
      : (t && typeof t.name === "string" && !t.name.includes("月間MVP") && !t.name.startsWith("兵役完了") && !t.name.startsWith("2軍")));
    updateReplayDexFromPlayer(player, {
      year: player.calendarYear,
      leagueMode: player.leagueMode || "NPB",
      teamKey: player.teamKey,
      teamName: player.teamName,
      firstTeamPlayed: Boolean(player.current1 && (player.current1.g || 0) > 0),
      seasonTitles: officialTitlesB
    });
  }

  return titles;
}

/**
 * 2軍（ファーム）タイトルを判定する。
 * @returns {Array<{name: string, class: string}>}
 */
function evaluateFarmTitles() {
  if (player.leagueMode === "MLB") return [];
  const c2 = player.current2;
  const titles = [];

  if (player.isPitcher) {
    const pr2 = calcPitcherRates(c2);
    const era2 = parseFloat(pr2.era);
    if (c2.ipOuts >= 180 && !isNaN(era2) && era2 <= 2.40) titles.push({ name: "2軍最優秀防御率", class: "t-bat" });
    if (c2.w >= 8) titles.push({ name: "2軍最多勝", class: "t-bat" });
    if (c2.so >= 80) titles.push({ name: "2軍最多奪三振", class: "t-bat" });
    if (c2.sv >= 12) titles.push({ name: "2軍最多セーブ", class: "t-run" });
  } else {
    const pa2 = c2.ab + c2.bb + (c2.hbp || 0) + (c2.sf || 0);
    const avg2 = c2.ab > 0 ? c2.h / c2.ab : 0;

    if (pa2 >= 200 && avg2 >= 0.320) titles.push({ name: "2軍首位打者", class: "t-bat" });
    if (c2.hr >= 15) titles.push({ name: "2軍本塁打王", class: "t-bat" });
    if (c2.rbi >= 55) titles.push({ name: "2軍打点王", class: "t-bat" });
    if (c2.sb >= 20) titles.push({ name: "2軍盗塁王", class: "t-run" });
  }

  if (titles.length > 0) {
    player.managerTrust = Math.min(100, player.managerTrust + titles.length * 4);
  }
  return titles;
}

/**
 * レギュラーシーズン終了時のチーム順位とプレイヤー貢献度を算出する。
 * @param {object} seasonStats
 * @returns {{rank: number, playerContrib: number}}
 */
function calcRegularSeasonTeamRank(seasonStats) {
  let playerContrib = 0;
  if (player.isPitcher) {
    if ((seasonStats.ipOuts || 0) >= 120) {
      const pr = calcPitcherRates(seasonStats);
      const eraNum = parseFloat(pr.era);
      if (!isNaN(eraNum)) {
        playerContrib = (3.60 - eraNum) * 5.5 + (seasonStats.w || 0) * 0.45 + (seasonStats.sv || 0) * 0.30 + (seasonStats.hld || 0) * 0.25;
      }
      if (player.managerTrust >= 75) playerContrib += 3;
    }
  } else {
    const pa = seasonStats.ab + seasonStats.bb + (seasonStats.hbp || 0) + (seasonStats.sf || 0);
    const rates = calcRates(seasonStats);
    const opsNum = parseFloat(rates.ops) || 0;
    if (pa >= 200) {
      playerContrib = (opsNum - 0.700) * 35 + Math.max(-5, Math.min(10, (seasonStats.uzr || 0) * 0.4));
      if (player.managerTrust >= 75) playerContrib += 3;
    }
  }
  let teamScore = (26 + Math.random() * 44) + Math.max(-8, Math.min(11, playerContrib));
  if (player.leagueMode === "NPB" && typeof getTeamIdentityProfile === "function") {
    const tProf = getTeamIdentityProfile(player.teamKey);
    teamScore += (tProf.teamStrength - 4.0) * 2.4;
    if (player.isPitcher && tProf.pitchWeight >= 1.10) teamScore += 1.5;
    if (!player.isPitcher && tProf.batWeight >= 1.10) teamScore += 1.5;
  }
  if (player.lateSeasonTeamState === "CONTENDING") {
    teamScore += 4;
  } else if (player.lateSeasonTeamState === "REBUILDING") {
    teamScore -= 5;
  }
  let rank = 6;
  if (player.leagueMode === "KBO") {
    if (teamScore >= 68) rank = 1;
    else if (teamScore >= 63) rank = 2;
    else if (teamScore >= 58) rank = 3;
    else if (teamScore >= 53) rank = 4;
    else if (teamScore >= 49) rank = 5;
    else if (teamScore >= 45) rank = 6;
    else if (teamScore >= 40) rank = 7;
    else if (teamScore >= 35) rank = 8;
    else if (teamScore >= 30) rank = 9;
    else rank = 10;
  } else {
    if (teamScore >= 66) rank = 1;
    else if (teamScore >= 59) rank = 2;
    else if (teamScore >= 52) rank = 3;
    else if (teamScore >= 45) rank = 4;
    else if (teamScore >= 37) rank = 5;
    if (player.leagueMode === "MLB") rank = Math.min(5, rank);
  }
  return { rank, playerContrib };
}

/**
 * ポストシーズン・国際大会（WBC）用の1試合シミュレーションを実行し、成績加算と試合貢献度を返す。
 * @param {object} targetStats
 * @param {{allowDH?: boolean, gameIndex?: number, isInternational?: boolean}} [options]
 * @returns {{played: boolean, matchContrib: number}}
 */
function simulateOneTournamentGame(targetStats, options = {}) {
  const allowDH = options.allowDH !== false;
  const gameIndex = options.gameIndex || 1;
  targetStats.teamG = (targetStats.teamG || 0) + 1;

  if (!options.isInternational && ((player.leagueMode === "NPB" && player.isIkusei) || (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS"))) {
    return { played: false, matchContrib: 0 };
  }

  const isLightInjuryAllowed = options.isInternational && (player.injuryGamesLeft || 0) > 0 && !hasUnhealedModerateOrWorseInjury(player);
  if (player.injuryGamesLeft > 0 && !isLightInjuryAllowed) {
    return { played: false, matchContrib: 0 };
  }

  const savedTrust = player.managerTrust;
  let played = false;
  let matchContrib = 0;
  let isEmergencyRelief = false;

  if (player.isPitcher) {
    const role = player.pitcherRole || "SP";
    const s = player.stats;
    const avgStat = (s.velocity + s.control + s.stamina + s.breaking + (s.recovery ?? 40) + (s.defense ?? 40)) / 6;
    let shouldPitch = false;
    const isWbcPitchRules = Boolean(options.isInternational && options.tournament === "WBC");
    const rpConsec = options.rpState && typeof options.rpState.consec === "number" ? options.rpState.consec : 0;

    const isPostseasonGame = !options.isInternational;
    const isMlbPS = isPostseasonGame && player.leagueMode === "MLB";

    if (role === "SP") {
      const isAce = (player.managerTrust >= 72 || avgStat >= 62);
      if (isAce) {
        shouldPitch = (gameIndex === 1 || gameIndex === 5 || (gameIndex === 7 && Math.random() < 0.55));
        // 短期決戦の王手・最終戦におけるエースのブルペン待機（中0〜3日救援）
        if (!shouldPitch && isPostseasonGame && (options.isEliminationOrClinch || (options.maxGames && gameIndex === options.maxGames))) {
          const reliefStandbyProb = options.isFinalChampionship ? 0.32 : 0.22;
          if (Math.random() < reliefStandbyProb) {
            shouldPitch = true;
            isEmergencyRelief = true;
          }
        }
      } else if (player.managerTrust >= 56 || avgStat >= 54) {
        shouldPitch = (gameIndex === 2 || gameIndex === 6);
      } else {
        shouldPitch = (gameIndex === 3 || gameIndex === 7);
      }
    } else {
      // WBCは2連投後の翌日登板禁止（3連投禁止）を厳格適用
      if (isWbcPitchRules && rpConsec >= 2) {
        shouldPitch = false;
        if (options.rpState) options.rpState.consec = 0;
      } else {
        let reliefProb = role === "CP" ? 0.64 : 0.58;
        if (isMlbPS) {
          reliefProb = role === "CP" ? 0.74 : 0.68;
        } else if (isPostseasonGame) {
          reliefProb = role === "CP" ? 0.70 : 0.62;
        }
        shouldPitch = Math.random() < reliefProb;
        if (isWbcPitchRules && options.rpState) {
          options.rpState.consec = shouldPitch ? (rpConsec + 1) : 0;
        }
      }
    }

    if (shouldPitch) {
      played = true;
      const beforeIP = targetStats.ipOuts || 0;
      const beforeER = targetStats.er || 0;
      const beforeSO = targetStats.so || 0;
      const beforeH = targetStats.h || 0;
      const beforeBB = targetStats.bb || 0;
      const beforeHR = targetStats.hr || 0;
      const beforeR = targetStats.r || 0;
      const beforeTbf = targetStats.tbf || 0;
      const effectiveRole = isEmergencyRelief ? (options.isFinalChampionship && Math.random() < 0.5 ? "CP" : "RP") : role;
      processPitcherGame(targetStats, effectiveRole, false, { isInternational: Boolean(options.isInternational) });
      if (Array.isArray(player.pendingPitcherHighlights)) {
        player.pendingPitcherHighlights = [];
      }
      let gameOuts = (targetStats.ipOuts || 0) - beforeIP;
      const rawGameER = (targetStats.er || 0) - beforeER;
      const trimPitcherOutingTo = (maxOutsCap) => {
        if (gameOuts > maxOutsCap) {
          const ratio = maxOutsCap / Math.max(1, gameOuts);
          const trimField = (k, beforeVal) => {
            const diff = (targetStats[k] || 0) - beforeVal;
            if (diff > 0) targetStats[k] = beforeVal + Math.round(diff * ratio);
          };
          targetStats.ipOuts = beforeIP + maxOutsCap;
          trimField("er", beforeER);
          trimField("r", beforeR);
          trimField("h", beforeH);
          trimField("bb", beforeBB);
          trimField("so", beforeSO);
          trimField("hr", beforeHR);
          trimField("tbf", beforeTbf);
          gameOuts = maxOutsCap;
        }
      };

      // WBC先発球数制限（1次R: 65球相当=4.0〜4.2回 / 準々決勝: 80球相当=5.0〜5.2回 / 準決・決勝: 95球相当=6.0〜6.2回）
      if (isWbcPitchRules && role === "SP") {
        const maxOutsWbc = gameIndex <= 4 ? (12 + Math.floor(Math.random() * 3)) : (gameIndex === 5 ? (15 + Math.floor(Math.random() * 3)) : (18 + Math.floor(Math.random() * 3)));
        trimPitcherOutingTo(maxOutsWbc);
      } else if (isMlbPS && role === "SP" && !isEmergencyRelief) {
        // 現代MLBポストシーズンの早期継投（2021-24平均4.25〜4.55回、エース好投時は6〜7回）
        let maxOutsMlbPs;
        if ((player.managerTrust >= 76 || avgStat >= 68) && rawGameER <= 1) {
          maxOutsMlbPs = 18 + Math.floor(Math.random() * 4);
        } else if (rawGameER >= 3) {
          maxOutsMlbPs = 10 + Math.floor(Math.random() * 4);
        } else {
          maxOutsMlbPs = 13 + Math.floor(Math.random() * 5);
        }
        trimPitcherOutingTo(maxOutsMlbPs);
      } else if (isPostseasonGame && role === "SP" && !isEmergencyRelief && rawGameER >= 3) {
        // NPB/KBO/CPBL短期決戦での失点時早め降板（4.0〜5.0回）
        trimPitcherOutingTo(12 + Math.floor(Math.random() * 4));
      }

      const gameER = (targetStats.er || 0) - beforeER;
      const gameSO = (targetStats.so || 0) - beforeSO;
      if (role === "SP" && !isEmergencyRelief) {
        if (isWbcPitchRules) {
          const reqGoodOuts = gameIndex <= 4 ? 12 : (gameIndex === 5 ? 15 : 18);
          if (gameOuts >= reqGoodOuts && gameER === 0) matchContrib = 0.22;
          else if (gameOuts >= reqGoodOuts && gameER <= 2) matchContrib = 0.14;
          else if (gameOuts >= reqGoodOuts - 3 && gameER <= 2) matchContrib = 0.07;
          else if (gameER >= 4) matchContrib = -0.14;
        } else if (isMlbPS) {
          if (gameOuts >= 15 && gameER === 0) matchContrib = 0.24;
          else if (gameOuts >= 15 && gameER <= 2) matchContrib = 0.16;
          else if (gameOuts >= 12 && gameER <= 2) matchContrib = 0.08;
          else if (gameER >= 4) matchContrib = -0.14;
        } else {
          if (gameOuts >= 18 && gameER === 0) matchContrib = 0.24;
          else if (gameOuts >= 18 && gameER <= 2) matchContrib = 0.16;
          else if (gameOuts >= 15 && gameER <= 3) matchContrib = 0.08;
          else if (gameER >= 4) matchContrib = -0.14;
        }
      } else {
        if (gameOuts >= 3 && gameER === 0) matchContrib = 0.14 + (gameSO >= 2 ? 0.04 : 0);
        else if (gameER >= 2) matchContrib = -0.14;
        else if (gameER === 1) matchContrib = -0.06;
      }
    }
  } else {
    const specRole = options.specialistRole || "";
    let app = determineAppearance();
    if (options.isInternational && specRole === "PINCH_RUN") {
      const r = Math.random();
      if (r < 0.76) app = "PINCH_RUN";
      else if (r < 0.92) app = "SUB";
      else app = "START";
    } else if (options.isInternational && specRole === "DEFENSE") {
      const r = Math.random();
      if (r < 0.72) app = "SUB";
      else if (r < 0.92) app = "START";
      else app = ((player.stats.speed || 50) >= 72 ? "PINCH_RUN" : "SUB");
    } else if ((app === "FARM" || app === "DNP") && (options.isInternational || player.managerTrust >= 52)) {
      app = player.managerTrust >= 62 ? "START" : ((player.stats.speed || 50) >= 75 ? "PINCH_RUN" : "SUB");
    }
    if (!allowDH && app === "START_DH") {
      app = (player.posKey !== "DH" || (player.stats.defense || 40) >= 48) ? "START" : "SUB";
    }

    const beforeAB = targetStats.ab || 0;
    const beforeH = targetStats.h || 0;
    const beforeHR = targetStats.hr || 0;
    const beforeRBI = targetStats.rbi || 0;
    const beforeBB = targetStats.bb || 0;
    const beforeSB = targetStats.sb || 0;

    if (app === "START" || app === "START_DH") {
      played = true;
      targetStats.g++;
      const lineup = typeof getBatterLineupContext === "function"
        ? getBatterLineupContext()
        : { spot: 4, fivePaProb: 0.28, threePaProb: 0.08 };
      const paRoll = Math.random();
      let atBatsToday = 4;
      if (paRoll < (lineup.fivePaProb || 0)) atBatsToday = 5;
      else if (paRoll < (lineup.fivePaProb || 0) + (lineup.threePaProb || 0)) atBatsToday = 3;

      for (let i = 0; i < atBatsToday; i++) processAtBat(targetStats, false);
      if (app === "START_DH") {
        targetStats.dhG = (targetStats.dhG || 0) + 1;
      } else {
        const defPosPs = typeof pickBatterDefensePosForGame === "function" ? pickBatterDefensePosForGame(player, "START") : player.posKey;
        if (typeof recordBatterPosGame === "function") recordBatterPosGame(targetStats, defPosPs);
        if (defPosPs !== "DH") simulateDefense(1.0, targetStats, defPosPs);
      }
    } else if (app === "PINCH_RUN") {
      played = true;
      targetStats.g++;
      const spd = player.stats.speed || 50;
      let attemptProb = Math.min(0.42, Math.max(0.15, 0.14 + Math.max(0, spd - 60) * 0.006));
      if (options.isInternational && specRole === "PINCH_RUN") attemptProb = Math.min(0.55, attemptProb + 0.12);
      if (player.posKey === "C") attemptProb *= 0.4;
      if (Math.random() < attemptProb) {
        const successProb = Math.min(90, Math.max(62, 54 + spd * 0.42));
        if (Math.random() * 100 < successProb) targetStats.sb++;
        else targetStats.batterCs = (targetStats.batterCs || 0) + 1;
      }
      if (Math.random() < 0.25) processAtBat(targetStats, false);
      if (player.posKey !== "DH" && Math.random() < 0.55) {
        const defPosPrPs = typeof pickBatterDefensePosForGame === "function" ? pickBatterDefensePosForGame(player, "PINCH_RUN") : player.posKey;
        if (typeof recordBatterPosGame === "function") recordBatterPosGame(targetStats, defPosPrPs);
        simulateDefense(0.25, targetStats, defPosPrPs);
      } else if (typeof recordBatterPosGame === "function") {
        recordBatterPosGame(targetStats, "PH");
      }
    } else if (app === "SUB") {
      played = true;
      targetStats.g++;
      if (options.isInternational && specRole === "DEFENSE") {
        if (Math.random() < 0.55) processAtBat(targetStats, false);
        if (player.posKey !== "DH") {
          const defPosSubPs = typeof pickBatterDefensePosForGame === "function" ? pickBatterDefensePosForGame(player, "DEFENSE_SUB") : player.posKey;
          if (typeof recordBatterPosGame === "function") recordBatterPosGame(targetStats, defPosSubPs);
          simulateDefense(0.35, targetStats, defPosSubPs);
        } else if (typeof recordBatterPosGame === "function") {
          recordBatterPosGame(targetStats, "PH");
        }
      } else {
        processAtBat(targetStats, false);
        if (player.posKey !== "DH" && Math.random() < 0.50) {
          const defPosPhPs = typeof pickBatterDefensePosForGame === "function" ? pickBatterDefensePosForGame(player, "SUB") : player.posKey;
          if (typeof recordBatterPosGame === "function") recordBatterPosGame(targetStats, defPosPhPs);
          simulateDefense(0.3, targetStats, defPosPhPs);
        } else if (typeof recordBatterPosGame === "function") {
          recordBatterPosGame(targetStats, "PH");
        }
      }
    }

    if (played) {
      const gAB = (targetStats.ab || 0) - beforeAB;
      const gH = (targetStats.h || 0) - beforeH;
      const gHR = (targetStats.hr || 0) - beforeHR;
      const gRBI = (targetStats.rbi || 0) - beforeRBI;
      const gBB = (targetStats.bb || 0) - beforeBB;
      const gSB = (targetStats.sb || 0) - beforeSB;
      matchContrib = Math.max(-0.08, Math.min(0.14,
        gHR * 0.085 + Math.max(0, gH - gHR) * 0.035 + gRBI * 0.020 + gBB * 0.012 + gSB * 0.020 - 0.045 - (gAB > 0 && gH === 0 && gBB === 0 ? 0.025 : 0)
      ));
    }
  }

  player.managerTrust = Math.max(10, Math.min(100, savedTrust + (player.managerTrust - savedTrust) * 0.4));
  return { played, matchContrib, isEmergencyRelief };
}

/**
 * 短期決戦（シリーズ・WBC）の成績サマリーHTMLを生成する。
 * @param {object} st
 * @param {boolean} isP
 * @param {string} labelTitle
 * @returns {string}
 */
function formatTournamentStatsSummaryHtml(st, isP, labelTitle = "個人成績") {
  if (isP) {
    const pr = calcPitcherRates(st);
    return `
      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; margin:10px 0;">
        <div style="font-weight:bold; color:#1e3a8a; font-size:13px; margin-bottom:4px;">⚾ ${labelTitle}</div>
        <div style="font-size:13.5px; color:#1e293b;">
          <b>${st.g || 0}登板(${st.gs || 0}先発)</b> / <b>${st.w || 0}勝${st.l || 0}敗 ${st.hld || 0}H ${st.sv || 0}S</b> /
          ${formatInnings(st.ipOuts || 0)}回 / ${st.so || 0}奪三振 / 自責${st.er || 0} /
          <b>防御率 ${pr.era}</b> (WHIP ${pr.whip})
        </div>
      </div>
    `;
  }
  const br = calcRates(st);
  const pa = (st.ab || 0) + (st.bb || 0) + (st.hbp || 0) + (st.sf || 0);
  return `
    <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; margin:10px 0;">
      <div style="font-weight:bold; color:#1e3a8a; font-size:13px; margin-bottom:4px;">🏏 ${labelTitle}</div>
      <div style="font-size:13.5px; color:#1e293b;">
        <b>${st.g || 0}試合(${pa}打席)</b> / <b>打率 ${br.avg}</b> (${st.ab || 0}打数${st.h || 0}安打) /
        <b>${st.hr || 0}本塁打</b> / <b>${st.rbi || 0}打点</b> / ${st.sb || 0}盗塁 / <b>OPS ${br.ops}</b>
      </div>
    </div>
  `;
}

/**
 * 対戦相手球団名を選出する（同リーグまたは別リーグ）。
 * @param {boolean} isSameLeague
 * @param {string[]} [excludeNames=[]]
 * @returns {string}
 */
function pickPostseasonOpponentName(isSameLeague = true, excludeNames = []) {
  const isMLB = player.leagueMode === "MLB";
  const isKBO = player.leagueMode === "KBO";
  const isCPBL = player.leagueMode === "CPBL";
  const poolObj = isMLB ? mlbTeamsData : (isKBO ? kboTeamsData : (isCPBL ? cpblTeamsData : teamsData));
  const mlbLeagueMap = typeof MLB_LEAGUE_MAP !== "undefined" ? MLB_LEAGUE_MAP : {
    NYY: "AL", BOS: "AL", SEA: "AL", TEX: "AL", TOR: "AL",
    LAD: "NL", SD: "NL", CHC: "NL", NYM: "NL", SF: "NL"
  };
  const getTeamLeague = (k, v) => isMLB ? (mlbLeagueMap[k] || "AL") : (v.league || "C");
  const myInfo = getTeamInfo(player.teamKey);
  const myLeague = isMLB ? (mlbLeagueMap[player.teamKey] || "AL") : (myInfo.league || "C");
  const excluded = new Set(Array.isArray(excludeNames) ? excludeNames : []);

  // NPBで今年度の順位表が生成済みなら、Aクラス上位球団から優先的に選出
  if (!isMLB && !isKBO && !isCPBL && player.lastNpbStandings && player.lastNpbStandings.year === player.calendarYear) {
    const targetLeague = isSameLeague ? myLeague : (myLeague === "C" ? "P" : "C");
    const rows = (player.lastNpbStandings[targetLeague] || []).filter(r => r.teamKey !== player.teamKey && !excluded.has(r.name));
    if (rows.length > 0) {
      const aClass = rows.filter(r => r.rank <= 3);
      const pool = aClass.length > 0 ? aClass : rows;
      if (!isSameLeague) {
        // 日本シリーズ相手は1位が最有力（65%で1位、残りは下剋上2〜3位）
        const r1 = pool.find(r => r.rank === 1);
        if (r1 && Math.random() < 0.65) return r1.name;
      }
      return pool[Math.floor(Math.random() * pool.length)].name;
    }
  }

  let candidates = Object.entries(poolObj)
    .filter(([k, v]) => k !== player.teamKey && !excluded.has(v.name) && (isSameLeague || isKBO || isCPBL ? getTeamLeague(k, v) === myLeague : getTeamLeague(k, v) !== myLeague))
    .map(([, v]) => v.name);
  if (candidates.length === 0) {
    candidates = Object.entries(poolObj)
      .filter(([k, v]) => k !== player.teamKey && (isSameLeague || isKBO || isCPBL ? getTeamLeague(k, v) === myLeague : getTeamLeague(k, v) !== myLeague))
      .map(([, v]) => v.name);
  }
  if (candidates.length === 0) return "ライバル球団";
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * シリーズ1ステージ分を一括シミュレートし、結果モーダルを表示する。
 */
async function playPostseasonSeriesStage(cfg, psYearStats, psAwards) {
  const seriesStats = createStatObject(player.isPitcher);
  let myWins = cfg.initialWins || 0;
  let oppWins = cfg.initialLosses || 0;
  const gameResults = [];
  if (myWins > 0) gameResults.push(`アドバンテージ:⚪+${myWins}勝`);
  if (oppWins > 0) gameResults.push(`相手アドバンテージ:⚫+${oppWins}勝`);

  const curTeamStint1G = player.stintBase1
    ? Math.max(0, (player.current1.g || 0) - (player.stintBase1.g || 0))
    : (player.current1.g || 0);
  const curTeamStint1IpOuts = player.stintBase1
    ? Math.max(0, (player.current1.ipOuts || 0) - (player.stintBase1.ipOuts || 0))
    : (player.current1.ipOuts || 0);
  const isSpotStarterOnly = Boolean(player.isPitcher && player.pitcherRole === "SP" && curTeamStint1G < 6 && curTeamStint1IpOuts < 90);
  const canPlayPS = curTeamStint1G >= 1
    && !(isSpotStarterOnly && curTeamStint1G <= 3 && (player.managerTrust || 50) < 60)
    && !(player.leagueMode === "NPB" && player.isIkusei)
    && !(player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS")
    && !player._mlbPsExcludedThisYear
    && !player.asianMidSeasonReleased
    && (player.injuryGamesLeft || 0) === 0
    && (player.rehabGamesLeft || 0) === 0;

  let gameNo = 0;
  let hadEmergencyRelief = false;
  const momentumSpread = typeof cfg.momentumSpread === "number" ? cfg.momentumSpread : 0.04;
  const seriesMomentum = (Math.random() - 0.5) * momentumSpread;
  while (myWins < cfg.winsNeeded && oppWins < cfg.winsNeeded && gameNo < cfg.maxGames) {
    gameNo++;
    const allowDH = typeof cfg.allowDHFn === "function" ? cfg.allowDHFn(gameNo) : true;
    const beforeW = seriesStats.w || 0;
    const beforeL = seriesStats.l || 0;
    const beforeSV = seriesStats.sv || 0;
    const beforeHLD = seriesStats.hld || 0;
    let matchContrib = 0;
    const isEliminationOrClinch = (myWins === cfg.winsNeeded - 1) || (oppWins === cfg.winsNeeded - 1) || (gameNo === cfg.maxGames);
    if (canPlayPS && !(isSpotStarterOnly && (seriesStats.g || 0) >= 1)) {
      const gRes = simulateOneTournamentGame(seriesStats, {
        allowDH,
        gameIndex: gameNo,
        maxGames: cfg.maxGames,
        isInternational: false,
        isFinalChampionship: Boolean(cfg.isFinalChampionship),
        isEliminationOrClinch
      });
      matchContrib = gRes.matchContrib || 0;
      if (gRes.isEmergencyRelief) hadEmergencyRelief = true;
    } else {
      seriesStats.teamG = (seriesStats.teamG || 0) + 1;
    }
    const winProb = Math.min(0.74, Math.max(0.24, cfg.baseWinProb + seriesMomentum + matchContrib));
    const won = Math.random() < winProb;
    if (won) {
      myWins++;
      if ((seriesStats.l || 0) > beforeL) seriesStats.l = beforeL;
    } else {
      oppWins++;
      if ((seriesStats.w || 0) > beforeW) seriesStats.w = beforeW;
      if ((seriesStats.sv || 0) > beforeSV) seriesStats.sv = beforeSV;
      if ((seriesStats.hld || 0) > beforeHLD) seriesStats.hld = beforeHLD;
    }
    gameResults.push(`第${gameNo}戦:${won ? "⚪勝" : "⚫負"}`);
  }

  for (let k in seriesStats) {
    psYearStats[k] = (psYearStats[k] || 0) + (seriesStats[k] || 0);
  }

  const seriesWon = myWins >= cfg.winsNeeded;
  let mvpAwarded = false;
  let mvpBonus = 0;

  if (seriesWon && cfg.mvpTitleName) {
    if (player.isPitcher) {
      const pr = calcPitcherRates(seriesStats);
      const eraNum = parseFloat(pr.era);
      if (player.pitcherRole === "SP") {
        mvpAwarded = (seriesStats.ipOuts >= 36 && !isNaN(eraNum) && eraNum <= 1.35 && seriesStats.w >= 2)
          || (seriesStats.ipOuts >= 30 && !isNaN(eraNum) && eraNum <= 1.80 && seriesStats.w >= 2)
          || (hadEmergencyRelief && seriesStats.ipOuts >= 30 && !isNaN(eraNum) && eraNum <= 1.50 && (seriesStats.w >= 2 || (seriesStats.w >= 1 && (seriesStats.sv || 0) >= 1)))
          || (!cfg.isFinalChampionship && seriesStats.ipOuts >= 24 && !isNaN(eraNum) && eraNum <= 0.90 && seriesStats.w >= 1 && seriesStats.so >= 8);
      } else {
        mvpAwarded = (seriesStats.ipOuts >= 12 && !isNaN(eraNum) && eraNum <= 0.75 && (seriesStats.sv >= 3 || (seriesStats.sv + seriesStats.hld >= 4 && seriesStats.w >= 1)))
          || (seriesStats.ipOuts >= 11 && !isNaN(eraNum) && eraNum <= 2.25 && seriesStats.sv >= 4)
          || (seriesStats.ipOuts >= 15 && !isNaN(eraNum) && eraNum <= 0.60 && (seriesStats.w >= 2 || (seriesStats.sv + seriesStats.hld) >= 3));
      }
    } else {
      const br = calcRates(seriesStats);
      const opsNum = parseFloat(br.ops) || 0;
      const avgNum = parseFloat(br.avg) || 0;
      if (cfg.isFinalChampionship) {
        mvpAwarded = (seriesStats.ab >= 15 && (
          (opsNum >= 1.180 && seriesStats.rbi >= 5) ||
          (seriesStats.hr >= 3 && seriesStats.rbi >= 5 && opsNum >= 1.000) ||
          (seriesStats.rbi >= 7 && avgNum >= 0.340) ||
          (avgNum >= 0.420 && seriesStats.h >= 8 && seriesStats.rbi >= 4)
        ));
      } else {
        mvpAwarded = (seriesStats.ab >= 12 && (
          (opsNum >= 1.150 && seriesStats.rbi >= 4) ||
          (seriesStats.hr >= 3 && opsNum >= 0.950) ||
          (seriesStats.rbi >= 6 && avgNum >= 0.333) ||
          (avgNum >= 0.420 && seriesStats.h >= 6 && seriesStats.rbi >= 3)
        ));
      }
    }
    if (mvpAwarded) {
      mvpBonus = cfg.mvpBonus || 1000;
      player.funds = getFunds() + mvpBonus;
      player.fanSupport = Math.min(100, player.fanSupport + (cfg.mvpFanBoost || 8));
      psAwards.push(cfg.mvpTitleName);
      if (cfg.isFinalChampionship) {
        player.seriesMvpCount = (player.seriesMvpCount || 0) + 1;
        recordCareerHighlight(`🏆 ${cfg.mvpTitleName}を獲得！`);
      } else {
        player.csMvpCount = (player.csMvpCount || 0) + 1;
      }
    }
  }

  const bannerBg = seriesWon ? (cfg.isFinalChampionship ? "#b7791f" : "#2b6cb0") : "#4a5568";
  const outcomeTitle = seriesWon
    ? (cfg.isFinalChampionship ? `🏆 ${cfg.stageName} 制覇！！` : `🔥 ${cfg.stageName} 突破！`)
    : `💧 ${cfg.stageName} 敗退…`;

  let modalHtml = `
    <div style="background:${bannerBg}; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:10px;">
      <div style="font-size:12px; opacity:0.9;">${cfg.subTitle || "ポストシーズン"}</div>
      <div style="font-size:16px; font-weight:bold;">${ cfg.myTeamName } ${myWins}勝 - ${oppWins}敗 ${ cfg.opponentName }</div>
    </div>
    <div style="font-size:12.5px; color:#475569; background:#f1f5f9; padding:7px 10px; border-radius:6px; margin-bottom:8px;">
      <b>試合経過:</b> ${gameResults.join(" / ")}
    </div>
    ${canPlayPS
      ? formatTournamentStatsSummaryHtml(seriesStats, Boolean(player.isPitcher), `今シリーズ成績（${cfg.stageName}）`)
      : `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; margin:10px 0; font-size:13px; color:#64748b;">※1軍登録外（未出場・育成・マイナー・負傷離脱中）のため、今シリーズはベンチ外（出場なし）でチームの結果を見守りました。</div>`}
  `;

  if (seriesWon && cfg.winRewardBonus > 0) {
    modalHtml += `<div style="color:#b7791f; font-weight:bold; font-size:13.5px; margin-top:6px;">💰 ${cfg.winRewardLabel || "シリーズ突破ボーナス"}: +${formatMoney(cfg.winRewardBonus)}円</div>`;
  }
  if (mvpAwarded) {
    modalHtml += `<div style="background:#fefcbf; border:1px solid #ecc94b; color:#744210; padding:8px 12px; border-radius:6px; margin-top:8px; font-weight:bold; font-size:13.5px;">👑 【${cfg.mvpTitleName} 受賞！】圧巻の活躍でシリーズMVPに選出されました！（賞金 +${formatMoney(mvpBonus)}円 / 支持率UP）</div>`;
  }

  if (canPlayPS) {
    await triggerEvent({
      title: outcomeTitle,
      html: modalHtml,
      wide: true,
      choices: [{ label: seriesWon && cfg.nextBtnLabel ? cfg.nextBtnLabel : "次へ進む", value: true }]
    });
  }

  return { seriesWon, myWins, oppWins, mvpAwarded, mvpBonus };
}

/**
 * レギュラーシーズン終了後のポストシーズン（CS・日本シリーズ / MLBプレーオフ・WS）を一括進行する。
 * @param {number} yearPlayed
 * @param {string} teamPlayedName
 * @param {number} rank
 * @param {number} playerContrib
 * @returns {Promise<{rank: number, log: string}>}
 */
async function runPostseasonFlow(yearPlayed, teamPlayedName, rank, playerContrib) {
  const isMLB = player.leagueMode === "MLB";
  const isKBO = player.leagueMode === "KBO";
  const isCPBL = player.leagueMode === "CPBL";
  let log = "";

  const psCutoff = isKBO ? 6 : 4;
  if (rank >= psCutoff) {
    if (isMLB) {
      log += `<span style="color: #718096;">📊【MLBチーム成績】 ${teamPlayedName}は地区 ${rank}位でシーズン終了（プレーオフ進出ならず）。</span><br>`;
    } else if (isKBO) {
      log += `<span style="color: #718096;">📊【KBOチーム成績】 ${teamPlayedName}は ${rank}位（PS圏外）でシーズンを終えました。</span><br>`;
    } else if (isCPBL) {
      log += `<span style="color: #718096;">📊【CPBLチーム成績】 ${teamPlayedName}は ${rank}位（PS圏外）でシーズンを終えました。</span><br>`;
    } else {
      log += `<span style="color: #718096;">📊【チーム成績】 ${teamPlayedName}は ${rank}位（Bクラス）でシーズンを終えました。</span><br>`;
    }
    return { rank, log };
  }

  if (!player.careerPS) player.careerPS = createStatObject(player.isPitcher);
  if (!Array.isArray(player.psHistory)) player.psHistory = [];
  const replayChampsBefore =
    (player.leagueChampions || 0) +
    (player.japanChampions || 0) +
    (player.wsChampions || 0) +
    (player.kboChampions || 0) +
    (player.cpblChampions || 0);

  const psYearStats = createStatObject(player.isPitcher);
  const psAwards = [];
  let finalStageLabel = "";
  const seasonBaseAdj = Math.max(-0.03, Math.min(0.03, playerContrib * 0.0025));

  player._mlbPsExcludedThisYear = Boolean(player._mlbPsExcludedThisYear);
  if (!player._mlbPsExcludedThisYear && isMLB && player.mlbRosterStatus === "MAJOR" && player.mlbSeptemberCallupThisYear) {
    if (player.mlbSeptemberFirst40ManThisYear) {
      const ilSubProb = (player.managerTrust || 50) >= 70 ? 0.25 : 0.15;
      if (Math.random() < ilSubProb) {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🩹【PS特例登録】9月拡大枠での初昇格でしたが、負傷者の代役特例枠としてポストシーズン26人枠に登録されました！</span><br>`;
      } else {
        player._mlbPsExcludedThisYear = true;
        log += `<span style="color: #718096;">ℹ️【PSロースター資格外】9月1日以降の40人枠入りのため、ポストシーズン26人枠には登録されませんでした。</span><br>`;
      }
    } else {
      const ps26Prob = (player.managerTrust || 50) >= 58 ? 0.78 : 0.58;
      if (Math.random() >= ps26Prob) {
        player._mlbPsExcludedThisYear = true;
        log += `<span style="color: #718096;">ℹ️【PSロースター外】28人枠からPS用26人枠への絞り込みに漏れ、ポストシーズン出場はありませんでした。</span><br>`;
      }
    }
  }

  const curTeamStintContribG = player.stintBase1
    ? Math.max(0, (player.current1.g || 0) - (player.stintBase1.g || 0))
    : (player.current1.g || 0);
  const isFirstTeamContrib = !(player.leagueMode === "NPB" && player.isIkusei)
    && !(player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS")
    && !player._mlbPsExcludedThisYear
    && (curTeamStintContribG >= 1);

  if (isMLB) {
    if (rank === 1) {
      if (isFirstTeamContrib) {
        player.funds = getFunds() + 2000;
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【地区優勝】 ${teamPlayedName}が地区優勝を達成！（ボーナス +2,000万円 / 地区シリーズへ進出）</span><br>`;
      } else {
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【地区優勝】 ${teamPlayedName}が地区優勝を達成！（※マイナー所属/未出場のためボーナス対象外）</span><br>`;
      }
    } else {
      log += `<span style="color: #2b6cb0; font-weight: bold;">📊【MLBチーム成績】 ${teamPlayedName}は地区 ${rank}位（ワイルドカードシリーズ進出！）</span><br>`;
    }

    let alive = true;
    const facedMlbOpps = [];
    if (rank >= 2) {
      const wcOpp = pickPostseasonOpponentName(true, facedMlbOpps);
      facedMlbOpps.push(wcOpp);
      const wcRes = await playPostseasonSeriesStage({
        stageName: "MLB ワイルドカードシリーズ (WC)",
        subTitle: `${yearPlayed} MLB Postseason - Wild Card (3戦2勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: wcOpp,
        maxGames: 3,
        winsNeeded: 2,
        baseWinProb: (rank === 2 ? 0.51 : 0.46) + seasonBaseAdj,
        nextBtnLabel: "🔥 地区シリーズ (DS) へ進む！"
      }, psYearStats, psAwards);

      if (!wcRes.seriesWon) {
        alive = false;
        finalStageLabel = `WC敗退(${wcRes.myWins}勝${wcRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【WC敗退】 ワイルドカードシリーズで ${wcOpp} に ${wcRes.myWins}勝${wcRes.oppWins}敗 で敗退しました。</span><br>`;
      } else {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🔥【WC突破】 ${wcOpp} を ${wcRes.myWins}勝${wcRes.oppWins}敗 で下し、地区シリーズ進出！</span><br>`;
      }
    }

    if (alive) {
      const dsOpp = pickPostseasonOpponentName(true, facedMlbOpps);
      facedMlbOpps.push(dsOpp);
      const dsRes = await playPostseasonSeriesStage({
        stageName: "MLB 地区シリーズ (DS)",
        subTitle: `${yearPlayed} MLB Postseason - Division Series (5戦3勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: dsOpp,
        maxGames: 5,
        winsNeeded: 3,
        baseWinProb: (rank === 1 ? 0.515 : 0.485) + seasonBaseAdj,
        momentumSpread: 0.05,
        nextBtnLabel: "🔥 リーグ優勝決定シリーズ (LCS) へ！"
      }, psYearStats, psAwards);

      if (!dsRes.seriesWon) {
        alive = false;
        finalStageLabel = `DS敗退(${dsRes.myWins}勝${dsRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【DS敗退】 地区シリーズで ${dsOpp} に ${dsRes.myWins}勝${dsRes.oppWins}敗 で敗退しました。</span><br>`;
      } else {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🔥【DS突破】 ${dsOpp} を ${dsRes.myWins}勝${dsRes.oppWins}敗 で撃破し、リーグ優勝決定シリーズ進出！</span><br>`;
      }
    }

    if (alive) {
      const lcsOpp = pickPostseasonOpponentName(true, facedMlbOpps);
      facedMlbOpps.push(lcsOpp);
      const lcsRes = await playPostseasonSeriesStage({
        stageName: "MLB リーグ優勝決定シリーズ (LCS)",
        subTitle: `${yearPlayed} MLB Postseason - League Championship (7戦4勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: lcsOpp,
        maxGames: 7,
        winsNeeded: 4,
        baseWinProb: 0.50 + seasonBaseAdj,
        mvpTitleName: "LCS MVP",
        mvpBonus: 1000,
        mvpFanBoost: 8,
        nextBtnLabel: "💍 ワールドシリーズ (WS) へ進む！"
      }, psYearStats, psAwards);

      if (!lcsRes.seriesWon) {
        alive = false;
        finalStageLabel = `LCS敗退(${lcsRes.myWins}勝${lcsRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【LCS敗退】 リーグ優勝決定シリーズで ${lcsOpp} に ${lcsRes.myWins}勝${lcsRes.oppWins}敗 で敗れました。</span><br>`;
      } else {
        if (isFirstTeamContrib) {
          player.leagueChampions = (player.leagueChampions || 0) + 1;
        }
        log += `<span style="color: #dd6b20; font-weight: bold;">🏆【リーグ制覇・WS進出】 ${lcsOpp} を ${lcsRes.myWins}勝${lcsRes.oppWins}敗 で破りワールドシリーズ進出！${lcsRes.mvpAwarded ? "（👑LCS MVP受賞！）" : ""}</span><br>`;
      }
    }

    if (alive) {
      const wsOpp = pickPostseasonOpponentName(false);
      const wsRes = await playPostseasonSeriesStage({
        stageName: "MLB ワールドシリーズ (WS)",
        subTitle: `${yearPlayed} MLB World Series - 頂上決戦 (7戦4勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: wsOpp,
        maxGames: 7,
        winsNeeded: 4,
        baseWinProb: 0.50 + seasonBaseAdj,
        isFinalChampionship: true,
        winRewardBonus: isFirstTeamContrib ? 5000 : 0,
        winRewardLabel: "ワールドシリーズ制覇ボーナス",
        mvpTitleName: "WS MVP",
        mvpBonus: 3000,
        mvpFanBoost: 15
      }, psYearStats, psAwards);

      if (wsRes.seriesWon) {
        if (isFirstTeamContrib) {
          player.wsChampions = (player.wsChampions || 0) + 1;
          player.funds = getFunds() + 5000;
          recordCareerHighlight(`💍 ${teamPlayedName}の一員としてワールドシリーズ制覇！`);
        }
        finalStageLabel = `💍 WS制覇(${wsRes.myWins}勝${wsRes.oppWins}敗)`;
        log += `<span style="color: #c53030; font-weight: bold; font-size: 14px;">💍【ワールドシリーズ制覇！】 ${wsOpp} を ${wsRes.myWins}勝${wsRes.oppWins}敗 で下し世界一に輝きました！！（${isFirstTeamContrib ? "特別ボーナス +5,000万円" : "※マイナー所属のためボーナス対象外"}${wsRes.mvpAwarded ? " / 👑WS MVP受賞！" : ""}）</span><br>`;
      } else {
        finalStageLabel = `🥈 WS準優勝(${wsRes.myWins}勝${wsRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">🥈【ワールドシリーズ敗退】 ${wsOpp} に ${wsRes.myWins}勝${wsRes.oppWins}敗 で惜敗し、あと一歩で世界一を逃しました…。</span><br>`;
      }
    }
  } else if (!isKBO && !isCPBL) {
    // NPB クライマックスシリーズ ＆ 日本シリーズ
    const myLeague = getTeamInfo(player.teamKey).league || "C";
    const isPacific = myLeague === "P";
    const _eraInstPs = typeof getEraInstitutionalRules === "function" ? getEraInstitutionalRules(player, yearPlayed) : null;
    const _eraHasCS = !_eraInstPs || _eraInstPs.hasCS;

    if (rank === 1) {
      if (isFirstTeamContrib) {
        player.leagueChampions = (player.leagueChampions || 0) + 1;
        player.funds = getFunds() + 1000;
        const _champAdvTxt = _eraHasCS ? "CSファイナル進出・アドバンテージ有" : "日本シリーズ進出！";
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【リーグ優勝】 ${teamPlayedName}がリーグ制覇！（優勝ボーナス +1,000万円 / ${_champAdvTxt}）</span><br>`;
        const _rivalDynasty = typeof getActiveDynastyRivalLabel === "function"
          ? getActiveDynastyRivalLabel(myLeague, player.teamKey, yearPlayed, player)
          : "";
        if (_rivalDynasty) {
          log += `<span style="color: #b7791f; font-weight: bold;">🏛️【歴史的番狂わせ】 黄金期「${_rivalDynasty}」の牙城を崩してリーグ制覇を成し遂げました！</span><br>`;
        }
      } else {
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【リーグ優勝】 ${teamPlayedName}がリーグ制覇！（※育成・1軍未出場のため優勝ボーナス対象外）</span><br>`;
      }
    } else if (!_eraHasCS) {
      log += `<span style="color: #2b6cb0; font-weight: bold;">📊【チーム成績】 ${teamPlayedName}は ${rank}位（Aクラス / CS導入前のため日本シリーズ進出ならず）</span><br>`;
      return { rank, log };
    } else {
      log += `<span style="color: #2b6cb0; font-weight: bold;">📊【チーム成績】 ${teamPlayedName}は ${rank}位（Aクラス / CSファーストステージ進出！）</span><br>`;
    }

    let alive = true;
    const facedNpbOpps = [];
    if (_eraHasCS && rank >= 2) {
      const cs1Opp = pickPostseasonOpponentName(true, facedNpbOpps);
      facedNpbOpps.push(cs1Opp);
      const cs1Res = await playPostseasonSeriesStage({
        stageName: "CS ファーストステージ",
        subTitle: `${yearPlayed} クライマックスシリーズ 1st (3戦2勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: cs1Opp,
        maxGames: 3,
        winsNeeded: 2,
        baseWinProb: (rank === 2 ? 0.52 : 0.46) + seasonBaseAdj,
        allowDHFn: () => isDhRuleActiveForPlayer(player),
        nextBtnLabel: "🔥 CS ファイナルステージへ進む！"
      }, psYearStats, psAwards);

      if (!cs1Res.seriesWon) {
        alive = false;
        finalStageLabel = `CS 1st敗退(${cs1Res.myWins}勝${cs1Res.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【CS 1st敗退】 ${cs1Opp} に ${cs1Res.myWins}勝${cs1Res.oppWins}敗 で敗れ、CSファーストステージ敗退となりました。</span><br>`;
      } else {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🔥【CS 1st突破】 ${cs1Opp} を ${cs1Res.myWins}勝${cs1Res.oppWins}敗 で破り、CSファイナルステージ進出！</span><br>`;
      }
    }

    if (_eraHasCS && alive) {
      const csFinalOpp = pickPostseasonOpponentName(true, facedNpbOpps);
      facedNpbOpps.push(csFinalOpp);
      const csMvpBonus = 500 + Math.floor(Math.random() * 6) * 100;
      // 2026年〜 CS新ルール：突破球団が首位と10ゲーム差以上または勝率5割未満の場合、1位に2勝アドバンテージ
      let csAdvWins = 1;
      if (yearPlayed >= 2026 && player.lastNpbStandings && player.lastNpbStandings.year === yearPlayed) {
        const lRows = player.lastNpbStandings[myLeague] || [];
        const challengerRow = rank === 1
          ? (lRows.find(r => r.name === csFinalOpp) || lRows[1])
          : lRows.find(r => r.teamKey === player.teamKey);
        if (challengerRow) {
          const chGb = parseFloat(challengerRow.gb);
          const chPct = parseFloat(challengerRow.pct);
          if ((!isNaN(chGb) && chGb >= 10.0) || (!isNaN(chPct) && chPct < 0.500)) {
            csAdvWins = 2;
          }
        }
      }
      const csFinalRes = await playPostseasonSeriesStage({
        stageName: "CS ファイナルステージ",
        subTitle: `${yearPlayed} クライマックスシリーズ Final (6戦4勝先勝・1位に${csAdvWins}勝アドバンテージ${csAdvWins === 2 ? "※新ルール適用" : ""})`,
        myTeamName: teamPlayedName,
        opponentName: csFinalOpp,
        maxGames: 6,
        winsNeeded: 4,
        initialWins: rank === 1 ? csAdvWins : 0,
        initialLosses: rank === 1 ? 0 : csAdvWins,
        baseWinProb: (rank === 1 ? 0.57 : 0.43) + seasonBaseAdj,
        allowDHFn: () => isDhRuleActiveForPlayer(player),
        mvpTitleName: "CS MVP",
        mvpBonus: csMvpBonus,
        mvpFanBoost: 8,
        nextBtnLabel: "🇯🇵 日本シリーズへ進む！"
      }, psYearStats, psAwards);

      if (!csFinalRes.seriesWon) {
        alive = false;
        finalStageLabel = `CS Final敗退(${csFinalRes.myWins}勝${csFinalRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【CSファイナル敗退】 ${csFinalOpp} に ${csFinalRes.myWins}勝${csFinalRes.oppWins}敗 で敗れ、日本シリーズ進出を逃しました。</span><br>`;
      } else {
        const gekokujoTxt = rank >= 2 ? `${rank}位からの下剋上で` : "王者の貫禄で";
        log += `<span style="color: #dd6b20; font-weight: bold;">🔥【CS突破・日本シリーズ進出】 ${csFinalOpp} を ${csFinalRes.myWins}勝${csFinalRes.oppWins}敗 で破り、${gekokujoTxt}日本シリーズ進出！${csFinalRes.mvpAwarded ? "（👑CS MVP受賞！）" : ""}</span><br>`;
      }
    }

    if (alive) {
      const jsOpp = pickPostseasonOpponentName(false);
      const jsMvpBonus = 1500 + Math.floor(Math.random() * 4) * 500;
      const jsRes = await playPostseasonSeriesStage({
        stageName: "日本シリーズ",
        subTitle: yearPlayed >= 2027 ? `${yearPlayed} SMBC日本シリーズ - 頂上決戦 (7戦4勝先勝・全試合DH有)` : `${yearPlayed} SMBC日本シリーズ - 頂上決戦 (7戦4勝先勝・パ主催試合DH有)`,
        myTeamName: teamPlayedName,
        opponentName: jsOpp,
        maxGames: 7,
        winsNeeded: 4,
        baseWinProb: 0.50 + seasonBaseAdj,
        allowDHFn: (gNo) => yearPlayed >= 2027 ? true : (isPacific ? (gNo === 1 || gNo === 2 || gNo === 6 || gNo === 7) : (gNo === 3 || gNo === 4 || gNo === 5)),
        isFinalChampionship: true,
        winRewardBonus: isFirstTeamContrib ? 2000 : 0,
        winRewardLabel: "日本一ボーナス",
        mvpTitleName: "日本シリーズMVP",
        mvpBonus: jsMvpBonus,
        mvpFanBoost: 12
      }, psYearStats, psAwards);

      if (jsRes.seriesWon) {
        if (isFirstTeamContrib) {
          player.japanChampions = (player.japanChampions || 0) + 1;
          player.funds = getFunds() + 2000;
        }
        finalStageLabel = `🇯🇵 日本一(${jsRes.myWins}勝${jsRes.oppWins}敗)`;
        log += `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🇯🇵【日本一達成！】 ${jsOpp} を ${jsRes.myWins}勝${jsRes.oppWins}敗 で下し日本シリーズを制覇！！（${isFirstTeamContrib ? "日本一ボーナス +2,000万円" : "※育成・1軍未出場のためボーナス対象外"}${jsRes.mvpAwarded ? " / 👑日本シリーズMVP受賞！" : ""}）</span><br>`;
      } else {
        finalStageLabel = `🥈 日本S敗退(${jsRes.myWins}勝${jsRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">🥈【日本シリーズ敗退】 ${jsOpp} に ${jsRes.myWins}勝${jsRes.oppWins}敗 で惜敗し、あと一歩で日本一を逃しました…。</span><br>`;
      }
    }
  }

  if (isKBO) {
    if (isFirstTeamContrib) {
      player.kboPostseasonPlayed = true;
    }
    const facedKboOpps = [];
    let alive = true;
    if (rank === 1) {
      if (isFirstTeamContrib) {
        player.leagueChampions = (player.leagueChampions || 0) + 1;
        player.funds = getFunds() + 1000;
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【KBOレギュラーシーズン1位】 ${teamPlayedName}が韓国シリーズ直行！（ボーナス +1,000万円）</span><br>`;
      } else {
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【KBOレギュラーシーズン1位】 ${teamPlayedName}が韓国シリーズ直行！（※未出場のためボーナス対象外）</span><br>`;
      }
    } else {
      log += `<span style="color: #2b6cb0; font-weight: bold;">📊【KBOチーム成績】 ${teamPlayedName}は ${rank}位でポストシーズン進出！</span><br>`;
    }

    if (rank >= 4 && alive) {
      const wcOpp = pickPostseasonOpponentName(true, facedKboOpps);
      facedKboOpps.push(wcOpp);
      const wcRes = await playPostseasonSeriesStage({
        stageName: "KBO ワイルドカード決定戦",
        subTitle: `${yearPlayed} KBO Wild Card (4位に1勝アドバンテージ・2戦先勝)`,
        myTeamName: teamPlayedName,
        opponentName: wcOpp,
        maxGames: 2,
        winsNeeded: 2,
        initialWins: rank === 4 ? 1 : 0,
        initialLosses: rank === 4 ? 0 : 1,
        baseWinProb: (rank === 4 ? 0.52 : 0.48) + seasonBaseAdj,
        allowDHFn: () => true,
        nextBtnLabel: "🔥 準プレーオフへ進む！"
      }, psYearStats, psAwards);
      if (!wcRes.seriesWon) {
        alive = false;
        finalStageLabel = `KBO WC敗退(${wcRes.myWins}勝${wcRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【KBO WC敗退】 ${wcOpp} に ${wcRes.myWins}勝${wcRes.oppWins}敗 で敗退しました。</span><br>`;
      } else {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🔥【KBO WC突破】 ${wcOpp} を ${wcRes.myWins}勝${wcRes.oppWins}敗 で下し、準プレーオフ進出！</span><br>`;
      }
    }

    if (rank >= 3 && alive) {
      const semiOpp = pickPostseasonOpponentName(true, facedKboOpps);
      facedKboOpps.push(semiOpp);
      const semiRes = await playPostseasonSeriesStage({
        stageName: "KBO 準プレーオフ",
        subTitle: `${yearPlayed} KBO Semi-Playoff (5戦3勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: semiOpp,
        maxGames: 5,
        winsNeeded: 3,
        baseWinProb: (rank === 3 ? 0.52 : 0.48) + seasonBaseAdj,
        allowDHFn: () => true,
        nextBtnLabel: "🔥 プレーオフへ進む！"
      }, psYearStats, psAwards);
      if (!semiRes.seriesWon) {
        alive = false;
        finalStageLabel = `KBO 準PO敗退(${semiRes.myWins}勝${semiRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【KBO 準PO敗退】 ${semiOpp} に ${semiRes.myWins}勝${semiRes.oppWins}敗 で敗退しました。</span><br>`;
      } else {
        log += `<span style="color: #2b6cb0; font-weight: bold;">🔥【KBO 準PO突破】 ${semiOpp} を ${semiRes.myWins}勝${semiRes.oppWins}敗 で下し、プレーオフ進出！</span><br>`;
      }
    }

    if (rank >= 2 && alive) {
      const poOpp = pickPostseasonOpponentName(true, facedKboOpps);
      facedKboOpps.push(poOpp);
      const poRes = await playPostseasonSeriesStage({
        stageName: "KBO プレーオフ",
        subTitle: `${yearPlayed} KBO Playoff (5戦3勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: poOpp,
        maxGames: 5,
        winsNeeded: 3,
        baseWinProb: (rank === 2 ? 0.52 : 0.47) + seasonBaseAdj,
        allowDHFn: () => true,
        nextBtnLabel: "🇰🇷 韓国シリーズへ進む！"
      }, psYearStats, psAwards);
      if (!poRes.seriesWon) {
        alive = false;
        finalStageLabel = `KBO PO敗退(${poRes.myWins}勝${poRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【KBO PO敗退】 ${poOpp} に ${poRes.myWins}勝${poRes.oppWins}敗 で敗れ、韓国シリーズ進出を逃しました。</span><br>`;
      } else {
        log += `<span style="color: #dd6b20; font-weight: bold;">🔥【KBO PO突破】 ${poOpp} を ${poRes.myWins}勝${poRes.oppWins}敗 で破り、韓国シリーズ進出！</span><br>`;
      }
    }

    if (alive) {
      const ksOpp = pickPostseasonOpponentName(true, facedKboOpps);
      const ksRes = await playPostseasonSeriesStage({
        stageName: "韓国シリーズ (Korean Series)",
        subTitle: `${yearPlayed} KBO Korean Series (7戦4勝先勝)`,
        myTeamName: teamPlayedName,
        opponentName: ksOpp,
        maxGames: 7,
        winsNeeded: 4,
        baseWinProb: (rank === 1 ? 0.53 : 0.48) + seasonBaseAdj,
        allowDHFn: () => true,
        isFinalChampionship: true,
        winRewardBonus: isFirstTeamContrib ? 2500 : 0,
        winRewardLabel: "韓国シリーズ制覇ボーナス",
        mvpTitleName: "韓国シリーズMVP",
        mvpBonus: 1200,
        mvpFanBoost: 12
      }, psYearStats, psAwards);

      if (isFirstTeamContrib) {
        player.kboSeriesPlayed = true;
      }
      if (ksRes.seriesWon) {
        if (isFirstTeamContrib) {
          player.kboChampions = (player.kboChampions || 0) + 1;
          player.funds = getFunds() + 2500;
          recordCareerHighlight(`🇰🇷 ${teamPlayedName}の一員として韓国シリーズ制覇！`);
        }
        finalStageLabel = `🇰🇷 韓国S制覇(${ksRes.myWins}勝${ksRes.oppWins}敗)`;
        log += `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🇰🇷【韓国シリーズ制覇！】 ${ksOpp} を ${ksRes.myWins}勝${ksRes.oppWins}敗 で下しKBO王者に輝きました！！（${isFirstTeamContrib ? "優勝ボーナス +2,500万円" : "※1軍未出場のためボーナス対象外"}${ksRes.mvpAwarded ? " / 👑韓国シリーズMVP受賞！" : ""}）</span><br>`;
      } else {
        finalStageLabel = `🥈 韓国S敗退(${ksRes.myWins}勝${ksRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">🥈【韓国シリーズ敗退】 ${ksOpp} に ${ksRes.myWins}勝${ksRes.oppWins}敗 で惜敗しました…。</span><br>`;
      }
    }
  } else if (isCPBL) {
    const facedCpblOpps = [];
    let alive = true;
    const wonFirstHalf = Boolean(player.cpblFirstHalfWon);
    const wonSecondHalf = !wonFirstHalf && (rank <= 2 || Math.random() < 0.28);
    player.cpblSecondHalfWon = wonSecondHalf;
    const isSameBothHalfWinner = (rank === 1 && wonFirstHalf && Math.random() < 0.45);
    const hasHalfCrown = wonFirstHalf || wonSecondHalf || rank <= 2;
    if (rank === 1) {
      if (isFirstTeamContrib) {
        player.leagueChampions = (player.leagueChampions || 0) + 1;
        player.funds = getFunds() + 600;
        log += isSameBothHalfWinner
          ? `<span style="color: #d69e2e; font-weight: bold;">🏆【CPBL 前後期完全優勝（年間1位）】 ${teamPlayedName}が前後期を制覇！台湾シリーズ直行＆1勝アドバンテージ獲得！（ボーナス +600万円）</span><br>`
          : `<span style="color: #d69e2e; font-weight: bold;">🏆【CPBL 半期優勝（年間勝率1位）】 ${teamPlayedName}が台湾シリーズへ直行！（ボーナス +600万円）</span><br>`;
      } else {
        log += `<span style="color: #d69e2e; font-weight: bold;">🏆【CPBL年間1位】 ${teamPlayedName}が台湾シリーズ直行！（※未出場のためボーナス対象外）</span><br>`;
      }
    } else if (hasHalfCrown) {
      const halfTag = wonFirstHalf ? "前期優勝" : (wonSecondHalf ? "後期優勝" : "年間勝率上位・WC枠");
      const poSeedNote = (wonFirstHalf || wonSecondHalf || rank === 2) ? `（${halfTag}・1勝アドバンテージ有）` : `（${halfTag}）`;
      log += `<span style="color: #2b6cb0; font-weight: bold;">📊【CPBLチーム成績】 ${teamPlayedName}は年間${rank}位${poSeedNote}でプレーオフチャレンジ進出！</span><br>`;
    } else {
      alive = false;
      log += `<span style="color: #718096;">📊【CPBLチーム成績】 ${teamPlayedName}は前後期ともに優勝を逃し（年間${rank}位）、プレーオフ進出ならず。</span><br>`;
    }
    if (alive && isFirstTeamContrib) {
      player.cpblPostseasonPlayed = true;
    }

    if (rank >= 2 && alive) {
      const poOpp = pickPostseasonOpponentName(true, facedCpblOpps);
      facedCpblOpps.push(poOpp);
      const poRes = await playPostseasonSeriesStage({
        stageName: "CPBL プレーオフチャレンジ (季後挑戰賽)",
        subTitle: `${yearPlayed} CPBL Playoff Series (5戦3勝先勝${rank === 2 ? "・半期優勝枠に1勝アドバンテージ" : ""})`,
        myTeamName: teamPlayedName,
        opponentName: poOpp,
        maxGames: 5,
        winsNeeded: 3,
        initialWins: rank === 2 ? 1 : 0,
        initialLosses: rank === 2 ? 0 : 1,
        baseWinProb: (rank === 2 ? 0.52 : 0.48) + seasonBaseAdj,
        allowDHFn: () => true,
        nextBtnLabel: "🇹🇼 台湾シリーズへ進む！"
      }, psYearStats, psAwards);
      if (!poRes.seriesWon) {
        alive = false;
        finalStageLabel = `CPBL PO敗退(${poRes.myWins}勝${poRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">💧【CPBL PO敗退】 ${poOpp} に ${poRes.myWins}勝${poRes.oppWins}敗 で敗退しました。</span><br>`;
      } else {
        log += `<span style="color: #dd6b20; font-weight: bold;">🔥【CPBL PO突破】 ${poOpp} を ${poRes.myWins}勝${poRes.oppWins}敗 で下し、台湾シリーズ進出！</span><br>`;
      }
    }

    if (alive) {
      const tsOpp = pickPostseasonOpponentName(true, facedCpblOpps);
      const tsRes = await playPostseasonSeriesStage({
        stageName: "台湾シリーズ (Taiwan Series)",
        subTitle: `${yearPlayed} CPBL Taiwan Series (7戦4勝先勝${isSameBothHalfWinner ? "・前後期完全優勝チームに1勝アドバンテージ" : ""})`,
        myTeamName: teamPlayedName,
        opponentName: tsOpp,
        maxGames: 7,
        winsNeeded: 4,
        initialWins: isSameBothHalfWinner ? 1 : 0,
        initialLosses: 0,
        baseWinProb: (rank === 1 ? 0.53 : 0.48) + seasonBaseAdj,
        allowDHFn: () => true,
        isFinalChampionship: true,
        winRewardBonus: isFirstTeamContrib ? 1500 : 0,
        winRewardLabel: "台湾シリーズ制覇ボーナス",
        mvpTitleName: "台湾シリーズMVP",
        mvpBonus: 800,
        mvpFanBoost: 12
      }, psYearStats, psAwards);

      if (isFirstTeamContrib) {
        player.cpblSeriesPlayed = true;
      }
      if (tsRes.seriesWon) {
        if (isFirstTeamContrib) {
          player.cpblChampions = (player.cpblChampions || 0) + 1;
          player.funds = getFunds() + 1500;
          recordCareerHighlight(`🇹🇼 ${teamPlayedName}の一員として台湾シリーズ制覇！`);
        }
        finalStageLabel = `🇹🇼 台湾S制覇(${tsRes.myWins}勝${tsRes.oppWins}敗)`;
        log += `<span style="color: #c53030; font-weight: bold; font-size: 14px;">🇹🇼【台湾シリーズ制覇！】 ${tsOpp} を ${tsRes.myWins}勝${tsRes.oppWins}敗 で下しCPBL王者に輝きました！！（${isFirstTeamContrib ? "優勝ボーナス +1,500万円" : "※1軍未出場のためボーナス対象外"}${tsRes.mvpAwarded ? " / 👑台湾シリーズMVP受賞！" : ""}）</span><br>`;
      } else {
        finalStageLabel = `🥈 台湾S敗退(${tsRes.myWins}勝${tsRes.oppWins}敗)`;
        log += `<span style="color: #4a5568;">🥈【台湾シリーズ敗退】 ${tsOpp} に ${tsRes.myWins}勝${tsRes.oppWins}敗 で惜敗しました…。</span><br>`;
      }
    }
  }

  for (let k in psYearStats) {
    player.careerPS[k] = (player.careerPS[k] || 0) + (psYearStats[k] || 0);
  }
  const psTeamGames = psYearStats.teamG || 0;
  const stageDisplayLabel = psTeamGames > 0 ? `${finalStageLabel} (PS全${psTeamGames}戦)` : finalStageLabel;
  if ((psYearStats.g || 0) > 0) {
    player.psHistory.push({
      year: yearPlayed,
      age: player.age,
      leagueMode: player.leagueMode || "NPB",
      teamName: teamPlayedName,
      teamRank: rank,
      stageLabel: stageDisplayLabel,
      stats: { ...psYearStats },
      titles: [...psAwards]
    });
  }
  if (typeof updateReplayDexFromPlayer === "function") {
    const replayChampsAfter =
      (player.leagueChampions || 0) +
      (player.japanChampions || 0) +
      (player.wsChampions || 0) +
      (player.kboChampions || 0) +
      (player.cpblChampions || 0);
    const modeNow = player.leagueMode || "NPB";
    const lblNow = String(finalStageLabel || "");
    const psWonChamp = Boolean(isFirstTeamContrib && (
      replayChampsAfter > replayChampsBefore ||
      (modeNow === "MLB"
        ? /WS制覇|WS準優勝|AL優勝|NL優勝|LCS制覇/.test(lblNow)
        : (modeNow === "KBO"
          ? (/韓国S制覇/.test(lblNow) || rank === 1)
          : (modeNow === "CPBL"
            ? (/台湾S制覇/.test(lblNow) || rank === 1)
            : ((/日本一/.test(lblNow) && !/敗退/.test(lblNow)) || rank === 1))))
    ));
    if (psWonChamp && Array.isArray(player.history)) {
      const targetHist = [...player.history].reverse().find(h =>
        h && !h.isMidSeasonStint && Number(h.year) === Number(yearPlayed) && h.teamName === teamPlayedName
      );
      if (targetHist) {
        targetHist.wonChamp = true;
      }
    }
    updateReplayDexFromPlayer(player, {
      year: yearPlayed,
      leagueMode: modeNow,
      teamKey: player.teamKey,
      teamName: teamPlayedName,
      teamRank: rank,
      wonChamp: psWonChamp,
      firstTeamPlayed: Boolean(isFirstTeamContrib),
      officialPlayed: Boolean(isFirstTeamContrib),
      seasonTitles: psAwards
    });
  }
  updateUI();

  return { rank, log };
}

/**
 * WBC（国際大会）の代表招集選考を行う。
 * @returns {{selected: boolean, reasonLabel: string, lastSeasonSummary: string}}
 */
function evaluateWBCSelection() {
  if (!player || player.proYear < 2) return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  if (player.leagueMode === "JP_INDIE" || player.leagueMode === "NPB_FARM_EXP") return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  if (hasUnhealedModerateOrWorseInjury(player)) return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  const hcWbcChk = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : (player.nationality === "USA" ? "US" : "JP");
  if (hcWbcChk === "US" && (player.leagueMode !== "MLB" || player.mlbRosterStatus !== "MAJOR")) {
    return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  }
  if (hcWbcChk === "JP" && (player.leagueMode === "KBO" || player.leagueMode === "CPBL")) {
    return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  }

  const lastHist = Array.isArray(player.history) && player.history.length > 0
    ? player.history[player.history.length - 1]
    : null;
  if (!lastHist || !lastHist.stats1) return { selected: false, reasonLabel: "", lastSeasonSummary: "" };

  const s1 = lastHist.stats1;
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = Math.round(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length);
  const isMlbMajor = player.leagueMode === "MLB" && player.mlbRosterStatus === "MAJOR";
  const histLgWbc = lastHist.leagueMode || player.leagueMode || "NPB";
  const isKboWbc = histLgWbc === "KBO";
  const isCpblWbc = histLgWbc === "CPBL";
  const wbcVolScale = isCpblWbc ? (120 / 143) : 1.0;
  const wbcEraAdj = isCpblWbc ? -0.15 : (isKboWbc ? -0.25 : 0);
  const wbcOpsAdj = isCpblWbc ? 0.050 : (isKboWbc ? 0.070 : 0);
  const wbcAvgAdj = isCpblWbc ? 0.015 : (isKboWbc ? 0.015 : 0);
  const wbcHrAdj = isCpblWbc ? 2 : (isKboWbc ? 5 : 0);
  const wbcRbiAdj = isCpblWbc ? 8 : (isKboWbc ? 15 : 0);
  const wbcOvrAdj = isCpblWbc ? 3 : (isKboWbc ? 3 : 0);
  const regBonus = Boolean(player.samuraiRegularBonus);
  const regTag = regBonus ? "・代表常連補正有" : "";

  // 育成・マイナー選手は前年に1軍/MLBで規定到達級の圧倒的実績がない限り招集対象外
  if (player.leagueMode === "NPB" && player.isIkusei) {
    return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  }

  if (player.isPitcher) {
    const ip = (s1.ipOuts || 0) / 3;
    const g = s1.g || 0;
    const pr = calcPitcherRates(s1);
    const eraNum = parseFloat(pr.era);
    const k9Num = parseFloat(pr.k9) || 0;
    const role = player.pitcherRole || "SP";
    const summary = `前年(${lastHist.teamName}): ${g}登板 ${s1.w || 0}勝${s1.l || 0}敗 ${s1.hld || 0}H ${s1.sv || 0}S / ${formatInnings(s1.ipOuts || 0)}回 防御率${pr.era}`;

    if (player.leagueMode === "MLB") {
      if (player.mlbRosterStatus === "MINORS") {
        return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
      }
      if (hcWbcChk !== "US") {
        // 日・韓・台のMLBメジャー投手は定着クラスなら代表の核として即招集
        if (role === "SP" && ip >= 100 && !isNaN(eraNum) && eraNum <= 4.30) {
          return { selected: true, reasonLabel: `MLBメジャー定着先発枠（前年${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, lastSeasonSummary: summary };
        }
        if (role !== "SP" && g >= 40 && !isNaN(eraNum) && eraNum <= 3.80) {
          return { selected: true, reasonLabel: `MLBメジャー定着ブルペン枠（前年${g}登板・防御率${pr.era}）`, lastSeasonSummary: summary };
        }
        return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
      }
      // 米国代表（US）：主力先発/救援＋役割特化ブルペン＋U25若手剛腕枠
      if (role === "SP" && ip >= 145 && !isNaN(eraNum) && (eraNum <= 3.40 || (s1.w || 0) >= 12)) {
        return { selected: true, reasonLabel: `米国代表MLB主力先発枠（前年${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, lastSeasonSummary: summary };
      }
      if (role === "SP" && (player.age || 28) <= 25 && ip >= 70 && !isNaN(eraNum) && eraNum <= 3.50 && k9Num >= 10.0) {
        return { selected: true, reasonLabel: `米国代表・若手剛腕抜擢枠（${player.age}歳・奪三振率${pr.k9}）`, lastSeasonSummary: summary };
      }
      if (role !== "SP" && g >= 50 && !isNaN(eraNum) && (eraNum <= 3.10 || k9Num >= 10.5 || (s1.sv || 0) >= 24 || (s1.hld || 0) >= 24)) {
        return { selected: true, reasonLabel: `米国代表MLBブルペン枠（前年${g}登板・防御率${pr.era}）`, lastSeasonSummary: summary };
      }
      if (role !== "SP" && (player.age || 28) <= 25 && g >= 35 && !isNaN(eraNum) && eraNum <= 3.20 && k9Num >= 10.8) {
        return { selected: true, reasonLabel: `米国代表・若手剛腕リリーフ枠（${player.age}歳・奪三振率${pr.k9}）`, lastSeasonSummary: summary };
      }
      return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
    }
    const reqIp = Math.round((regBonus ? 120 : 130) * wbcVolScale);
    const reqG = Math.round((regBonus ? 45 : 50) * wbcVolScale);
    const reqMinIpRp = Math.round(65 * wbcVolScale);
    const isU25PowerSp = role === "SP" && (player.age || 28) <= 25 && ip >= Math.round(95 * wbcVolScale) && !isNaN(eraNum) && eraNum <= (2.70 + wbcEraAdj) && ((s.velocity || 0) >= 78 || k9Num >= 9.0);
    if (role === "SP" && ip < reqIp && !isU25PowerSp) {
      return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
    }
    if (role !== "SP" && g < reqG && ip < reqMinIpRp) {
      return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
    }

    if (role === "SP") {
      const reqEra = (regBonus ? 2.60 : 2.45) + wbcEraAdj;
      if (ip >= reqIp && ((!isNaN(eraNum) && eraNum <= reqEra) || (!isNaN(eraNum) && eraNum <= ((regBonus ? 2.75 : 2.60) + wbcEraAdj) && k9Num >= 8.8))) {
        const kTag = k9Num >= 8.8 ? `・奪三振率${pr.k9}` : "";
        return { selected: true, reasonLabel: `${histLgWbc}先発エース枠（前年${formatInnings(s1.ipOuts)}回・防御率${pr.era}${kTag}${regTag}）`, lastSeasonSummary: summary };
      }
      if (isU25PowerSp) {
        return { selected: true, reasonLabel: `${histLgWbc}若手剛腕抜擢枠（${player.age}歳・前年${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, lastSeasonSummary: summary };
      }
    } else {
      const reqEra = (regBonus ? 1.85 : 1.70) + wbcEraAdj;
      const reqSH = Math.round((regBonus ? 26 : 30) * wbcVolScale);
      if (g >= reqG && ((!isNaN(eraNum) && eraNum <= reqEra) || (((s1.sv || 0) >= reqSH || (s1.hld || 0) >= reqSH) && !isNaN(eraNum) && eraNum <= ((regBonus ? 2.10 : 2.00) + wbcEraAdj)) || (!isNaN(eraNum) && eraNum <= ((regBonus ? 2.00 : 1.90) + wbcEraAdj) && (s.velocity || 0) >= 80))) {
        const velTag = (s.velocity || 0) >= 80 ? `・最速${calcPitchSpeedKmh(s.velocity)}km/h剛腕` : "";
        return { selected: true, reasonLabel: `${histLgWbc}勝ちパターン救援・守護神枠（前年${g}登板・防御率${pr.era}${velTag}${regTag}）`, lastSeasonSummary: summary };
      }
    }
    const starPitchOk = role === "SP"
      ? (ip >= Math.round(140 * wbcVolScale) && !isNaN(eraNum) && eraNum <= (2.35 + wbcEraAdj))
      : (g >= Math.round(48 * wbcVolScale) && !isNaN(eraNum) && eraNum <= (1.95 + wbcEraAdj));
    if (avgStat >= ((regBonus ? 70 : 73) + wbcOvrAdj) && starPitchOk) {
      return { selected: true, reasonLabel: `トップスター代表招集枠（${histLgWbc}・総合OVR ${avgStat}${regTag}）`, lastSeasonSummary: summary };
    }
    return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  } else {
    const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    const br = calcRates(s1);
    const opsNum = parseFloat(br.ops) || 0;
    const avgNum = parseFloat(br.avg) || 0;
    const summary = `前年(${lastHist.teamName}): ${s1.g || 0}試合(${pa}打席) 打率${br.avg} ${s1.hr || 0}本塁打 ${s1.rbi || 0}打点 ${s1.sb || 0}盗塁 OPS ${br.ops}`;

    if (player.leagueMode === "MLB") {
      if (player.mlbRosterStatus === "MINORS") {
        return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
      }
      if (hcWbcChk !== "US") {
        // 日・韓・台のMLBメジャー野手は定着クラスなら代表の核として招集
        if (pa >= 320 && opsNum >= 0.720) {
          return { selected: true, reasonLabel: `MLBメジャー定着野手枠（前年${pa}打席・OPS ${br.ops}）`, lastSeasonSummary: summary };
        }
        if ((player.posKey === "C" || player.posKey === "SS") && pa >= 280 && (s.defense || 0) >= 72 && opsNum >= 0.660) {
          return { selected: true, specialistRole: "DEFENSE", reasonLabel: `MLBメジャー守備型代表枠（${player.posName}・前年${pa}打席）`, lastSeasonSummary: summary };
        }
        return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
      }
      // 米国代表（US）：主力＋守備ユーティリティ＋U25若手抜擢枠
      if (pa >= 480 && (opsNum >= 0.810 || avgNum >= 0.285 || (s1.hr || 0) >= 24 || (s1.sb || 0) >= 28)) {
        return { selected: true, reasonLabel: `米国代表MLB主力野手枠（前年${pa}打席・OPS ${br.ops}）`, lastSeasonSummary: summary };
      }
      if (pa >= 350 && (s.defense || 0) >= 76 && opsNum >= 0.720) {
        return { selected: true, specialistRole: "DEFENSE", reasonLabel: `米国代表・守備ユーティリティ枠（前年${pa}打席・守備力${s.defense}）`, lastSeasonSummary: summary };
      }
      if ((player.age || 28) <= 25 && pa >= 300 && opsNum >= 0.790) {
        return { selected: true, reasonLabel: `米国代表・若手ブレイク抜擢枠（${player.age}歳・OPS ${br.ops}）`, lastSeasonSummary: summary };
      }
      return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
    }
    const minPaWbc = Math.round((regBonus ? 340 : 360) * wbcVolScale);
    const isCatcherDefSpec = player.posKey === "C" && pa >= Math.round(260 * wbcVolScale) && (((s.defense || 0) >= 72 && opsNum >= (0.600 + wbcOpsAdj * 0.3)) || ((s.defense || 0) >= 78 && opsNum >= (0.550 + wbcOpsAdj * 0.3)));
    const isSpeedSpec = (s.speed || 0) >= (regBonus ? 81 : 83) && (s1.sb || 0) >= Math.round((regBonus ? 26 : 30) * wbcVolScale) && (pa >= Math.round(300 * wbcVolScale) || (s1.g || 0) >= Math.round(110 * wbcVolScale)) && opsNum >= (0.680 + wbcOpsAdj * 0.4);
    const isDefSpec = (player.posKey === "SS" || player.posKey === "2B" || player.posKey === "CF") && (s.defense || 0) >= (regBonus ? 74 : 76) && pa >= Math.round(340 * wbcVolScale) && opsNum >= (0.670 + wbcOpsAdj * 0.5);
    const isUtilitySpec = (getSubPositions(player).length >= 2 || isSuperUtilityPlayer(player)) && (s.defense || 0) >= 68 && pa >= Math.round(340 * wbcVolScale) && opsNum >= (0.760 + wbcOpsAdj * 0.7);
    if (pa < minPaWbc && !isCatcherDefSpec && !isSpeedSpec && !isDefSpec && !isUtilitySpec) {
      return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
    }

    const reqMainPa = Math.round((regBonus ? 370 : 400) * wbcVolScale);
    const reqOps = (regBonus ? 0.790 : 0.815) + wbcOpsAdj;
    const reqAvg = (regBonus ? 0.285 : 0.295) + wbcAvgAdj;
    const reqHr = Math.round((regBonus ? 20 : 22) * wbcVolScale) + wbcHrAdj;
    const reqRbi = Math.round((regBonus ? 72 : 78) * wbcVolScale) + wbcRbiAdj;
    if (pa >= reqMainPa && (opsNum >= reqOps || avgNum >= reqAvg || (s1.hr || 0) >= reqHr || (s1.rbi || 0) >= reqRbi)) {
      return { selected: true, reasonLabel: `${histLgWbc}主力打者枠（前年 ${pa}打席・打率${br.avg}・${s1.hr || 0}本・OPS ${br.ops}${regTag}）`, lastSeasonSummary: summary };
    }
    if (isCatcherDefSpec) {
      return { selected: true, specialistRole: "DEFENSE", reasonLabel: `${histLgWbc}代表捕手・扇の要枠（守備力${s.defense}・${pa}打席・OPS ${br.ops}${regTag}）`, lastSeasonSummary: summary };
    }
    if (isDefSpec) {
      return { selected: true, specialistRole: "DEFENSE", reasonLabel: `${histLgWbc}守備重視レギュラー枠（${player.posName}・守備力${s.defense}・${pa}打席${regTag}）`, lastSeasonSummary: summary };
    }
    if (isUtilitySpec) {
      return { selected: true, reasonLabel: `${histLgWbc}複数ポジション対応・超ユーティリティ枠（${formatPlayerPosWithSub(player)}・${pa}打席${regTag}）`, lastSeasonSummary: summary };
    }
    if (isSpeedSpec) {
      return { selected: true, specialistRole: "PINCH_RUN", reasonLabel: `${histLgWbc}代走・機動力スペシャリスト枠（走力${s.speed}・前年${s1.sb}盗塁${regTag}）`, lastSeasonSummary: summary };
    }
    if (avgStat >= ((regBonus ? 70 : 73) + wbcOvrAdj) && pa >= reqMainPa && opsNum >= (0.820 + wbcOpsAdj)) {
      return { selected: true, reasonLabel: `トップスター代表招集枠（${histLgWbc}・総合OVR ${avgStat}${regTag}）`, lastSeasonSummary: summary };
    }
    return { selected: false, reasonLabel: "", lastSeasonSummary: "" };
  }
}

/**
 * MLB所属選手のWBC出場に対する「球団許可・WBC保険審査」を判定する。
 * 現実のMLB/MLBPA規定およびWBC保険審査（故障歴・投手負荷・移籍初年度・大型長期契約）に基づく。
 */
function evaluateMlbClubWbcClearance(p = player) {
  if (!p || p.leagueMode !== "MLB") {
    return { approved: true, prob: 1.0, reason: "" };
  }
  const isP = Boolean(p.isPitcher);
  const role = p.pitcherRole || "SP";
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const s1 = (lastHist && lastHist.stats1) || p.current1 || {};
  const age = p.age || 27;
  const sal = p.salary || 0;
  const yrsLeft = p.contractYearsLeft || 0;
  const mlbYrs = p.mlbYearsCount || 1;
  const isNewTeam = Boolean(lastHist && lastHist.teamKey && p.teamKey && lastHist.teamKey !== p.teamKey);
  const recentInjury = Boolean(
    p.hadMajorInjuryLastYear
    || (p.lastSeasonInjuryDays || 0) >= 30
    || (lastHist && (lastHist.injuredDays || 0) >= 30)
  );

  // 基礎許可率：野手は原則承認（92%）、投手は肩肘リスクで慎重（先発72% / 救援80%）
  let prob = isP ? (role === "SP" ? 0.72 : 0.80) : 0.92;
  const reasons = [];

  // ① 前年IL入り・長期離脱歴（現実のWBC保険審査における最大のブロック要因）
  if (recentInjury) {
    prob -= isP ? 0.48 : 0.28;
    reasons.push("前年IL入り・故障歴に伴うWBC保険審査の不承認");
  }

  // ② 投手の前年登板負荷
  if (isP) {
    const ip = (s1.ipOuts || 0) / 3;
    const g = s1.g || 0;
    if (role === "SP" && ip >= 190) {
      prob -= 0.15;
      reasons.push(`前年${Math.round(ip)}投球回の負荷懸念`);
    } else if (role !== "SP" && g >= 65) {
      prob -= 0.10;
      reasons.push(`前年${g}登板の勤続疲労懸念`);
    }
  }

  // ③ MLB1年目・新球団移籍初年度（キャンプ適応・ローテ調整優先）
  if (mlbYrs <= 1) {
    prob -= isP ? 0.25 : 0.12;
    reasons.push("MLB挑戦1年目のキャンプ適応・調整優先");
  } else if (isNewTeam) {
    prob -= isP ? 0.18 : 0.08;
    reasons.push("新球団移籍初年度のチーム合流優先");
  }

  // ④ 大型長期契約（年俸30億円以上＋残り3年以上）による保険引受厳格化
  if (sal >= 300000 && yrsLeft >= 3) {
    prob -= isP ? 0.15 : 0.05;
    reasons.push("大型長期契約に伴うWBC保険補償リスク");
  }

  // ⑤ ベテラン投手の肩肘保護
  if (isP && age >= 34) {
    prob -= (age >= 37 ? 0.22 : 0.12);
    reasons.push("ベテラン投手の肩肘保護方針");
  }

  prob = Math.max(0.10, Math.min(0.96, prob));
  const approved = Math.random() < prob;
  const reason = reasons[0] || (isP ? "球団の投手起用・コンディショニング方針" : "球団の春季キャンプ調整方針");
  return { approved, prob, reason };
}

/**
 * 4年ごとの春（2026, 2030, 2034...）開幕直前にWBC代表招集判定と大会一括進行を行う。
 * @returns {Promise<string>}
 */
async function checkAndRunWBCTournament() {
  if (!player || player.proYear < 2) return "";
  const _isWbcYr = typeof isEraWbcYear === "function"
    ? isEraWbcYear(player.calendarYear, player)
    : ((player.calendarYear - 2026) % 4 === 0);
  if (!_isWbcYr) return "";
  if (player.wbcCheckedYear === player.calendarYear) return "";
  player.wbcCheckedYear = player.calendarYear;

  const sel = evaluateWBCSelection();
  if (!sel.selected) return "";

  const hcWbc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : (player.nationality === "USA" ? "US" : "JP");
  const wbcCountryMeta = {
    US: { flag: "🇺🇸", name: "Team USA（アメリカ代表）" },
    KR: { flag: "🇰🇷", name: "韓国代表（KBOスター軍団）" },
    TW: { flag: "🇹🇼", name: "チャイニーズ・タイペイ代表（台湾代表）" },
    DO: { flag: "🇩🇴", name: "ドミニカ共和国代表" },
    VE: { flag: "🇻🇪", name: "ベネズエラ代表" },
    CU: { flag: "🇨🇺", name: "キューバ代表" },
    JP: { flag: "🇯🇵", name: "侍ジャパン（日本代表）" }
  };
  const wbcMeta = wbcCountryMeta[hcWbc] || wbcCountryMeta.JP;
  const natFlag = wbcMeta.flag;
  const natTeamName = wbcMeta.name;

  // MLB所属選手は球団の出場許可・WBC保険審査を通過する必要がある
  let mlbClearanceLine = "";
  if (player.leagueMode === "MLB") {
    const clearance = evaluateMlbClubWbcClearance(player);
    if (!clearance.approved) {
      const deniedHtml = `
        <div style="background:#7f1d1d; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:8px;">
          <div style="font-size:15px; font-weight:bold;">🚫 ${player.calendarYear} WBC 所属MLB球団から出場不許可</div>
        </div>
        <div style="font-size:13px; line-height:1.6; color:#1e293b;">
          <p style="margin:4px 0 8px;">${natFlag} <b>${natTeamName}</b>の代表候補に選出されましたが、所属球団・WBC保険審査の結果、今大会への出場許可が下りませんでした。</p>
          <div style="background:#fef2f2; border-left:4px solid #dc2626; padding:8px 10px; margin:6px 0;">
            <b>📌 選出枠:</b> ${sel.reasonLabel.replace("侍ジャパン", natTeamName)}<br>
            <b>⚠️ 不許可理由:</b> ${clearance.reason}
          </div>
          <span style="font-size:12px; color:#64748b;">※今大会は辞退扱いとなり、所属球団の春季キャンプに専念します。</span>
        </div>
      `;
      await triggerEvent({
        title: `🚫 ${player.calendarYear} WBC 出場見送り（MLB球団不許可）`,
        html: deniedHtml,
        wide: true,
        choices: [{ label: "了解（春季キャンプに専念する）", value: "DENIED" }]
      });
      return `<div style="background:#fef2f2; color:#991b1b; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #dc2626;"><b>🚫 【${player.calendarYear} WBC 出場不許可】</b> ${natTeamName}に選出されましたが、${clearance.reason}により所属MLB球団から出場許可が下りず辞退となりました。</div>`;
    }
    mlbClearanceLine = `<br><span style="color:#15803d; font-weight:bold;">✅ 所属MLB球団・WBC保険審査：出場許可済</span>`;
  }

  const inviteHtml = `
    <div style="background:#1e3a8a; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:8px;">
      <div style="font-size:15px; font-weight:bold;">${natFlag} ${player.calendarYear} WBC ${natTeamName}選出</div>
    </div>
    <div style="font-size:13px; line-height:1.6; color:#1e293b;">
      <div style="background:#f8fafc; border-left:4px solid #2563eb; padding:8px 10px; margin:6px 0;">
        <b>📌 選出枠:</b> ${sel.reasonLabel.replace("侍ジャパン", natTeamName)}<br>
        <b>📊 ${sel.lastSeasonSummary}</b>${mlbClearanceLine}
      </div>
      <span style="font-size:12px; color:#64748b;">※大会終了後、疲労により開幕時の調子が1段階低下します。</span>
    </div>
  `;

  const choice = await triggerEvent({
    title: `${natFlag} ${player.calendarYear} WBC 代表招集`,
    html: inviteHtml,
    wide: true,
    choices: [
      { label: `${natFlag} 出場する（最大7試合 / 開幕調子-1）`, value: "JOIN" },
      { label: "🛡️ 辞退する", value: "DECLINE" }
    ]
  });

  if (choice !== "JOIN") {
    return `<div style="background:#f8fafc; color:#475569; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #94a3b8;"><b>🛡️ 【${player.calendarYear} WBC 代表辞退】</b> シーズン開幕に向けたコンディショニングを優先し、${natTeamName}招集を辞退しました。</div>`;
  }

  if (!player.careerWBC) player.careerWBC = createStatObject(player.isPitcher);
  if (!Array.isArray(player.wbcHistory)) player.wbcHistory = [];

  const wbcStats = createStatObject(player.isPitcher);
  const matchLogs = [];
  const selfCountryLabelWbc = hcWbc === "US" ? "アメリカ" : (hcWbc === "KR" ? "韓国" : (hcWbc === "TW" ? "チャイニーズ・タイペイ" : "日本"));
  const wbcOppStrengthMod = (opp) => {
    if (["アメリカ", "日本", "ドミニカ共和国"].includes(opp)) return -0.03;
    if (["ベネズエラ", "プエルトリコ", "メキシコ"].includes(opp)) return 0.0;
    if (["キューバ", "イタリア", "オランダ", "韓国", "チャイニーズ・タイペイ"].includes(opp)) return 0.04;
    return 0.07;
  };
  const pickRandomOpp = (pool, excludeList) => {
    const cands = pool.filter(c => !excludeList.includes(c));
    const src = cands.length > 0 ? cands : pool;
    return src[Math.floor(Math.random() * src.length)];
  };
  const wbcBaseRates = {
    JP: { pool: 0.76, qf: 0.66, sf: 0.60, fin: 0.56 },
    US: { pool: 0.77, qf: 0.68, sf: 0.62, fin: 0.57 },
    KR: { pool: 0.47, qf: 0.38, sf: 0.32, fin: 0.28 },
    TW: { pool: 0.44, qf: 0.35, sf: 0.29, fin: 0.25 }
  };
  const wbcRpState = { consec: 0 };
  const wbcRate = wbcBaseRates[hcWbc] || wbcBaseRates.JP;

  const poolOpponents = hcWbc === "US"
    ? ["メキシコ", "カナダ", "イギリス", "コロンビア"]
    : (hcWbc === "KR"
      ? ["日本", "チャイニーズ・タイペイ", "オーストラリア", "チェコ"]
      : (hcWbc === "TW"
        ? ["日本", "韓国", "オーストラリア", "オランダ"]
        : ["チャイニーズ・タイペイ", "韓国", "オーストラリア", "チェコ"]));
  let poolWins = 0;
  let poolLosses = 0;

  for (let i = 0; i < 4; i++) {
    const gRes = simulateOneTournamentGame(wbcStats, { allowDH: true, gameIndex: i + 1, isInternational: true, tournament: "WBC", rpState: wbcRpState, specialistRole: sel.specialistRole || "" });
    const winProb = Math.min(0.92, Math.max(0.20, wbcRate.pool + wbcOppStrengthMod(poolOpponents[i]) + gRes.matchContrib));
    const won = Math.random() < winProb;
    if (won) poolWins++;
    else poolLosses++;
    matchLogs.push(`1次R第${i + 1}戦(vs${poolOpponents[i]}):${won ? "⚪勝" : "⚫負"}`);
  }

  let stageLabel = "1次R敗退";
  const advancedPool = poolWins >= 3 || (poolWins === 2 && Math.random() < 0.45);

  if (advancedPool) {
    const usedKoOpps = [selfCountryLabelWbc];
    // 準々決勝（第5戦）
    const qfOpp = pickRandomOpp(["ベネズエラ", "プエルトリコ", "メキシコ", "キューバ", "イタリア", "オランダ"], usedKoOpps);
    usedKoOpps.push(qfOpp);
    const qfRes = simulateOneTournamentGame(wbcStats, { allowDH: true, gameIndex: 5, isInternational: true, tournament: "WBC", rpState: wbcRpState, specialistRole: sel.specialistRole || "" });
    const qfWon = Math.random() < Math.min(0.88, Math.max(0.18, wbcRate.qf + wbcOppStrengthMod(qfOpp) + qfRes.matchContrib));
    matchLogs.push(`準々決勝(vs${qfOpp}):${qfWon ? "⚪勝" : "⚫負"}`);
    if (!qfWon) {
      stageLabel = "ベスト8";
    } else {
      // 準決勝（第6戦）
      const sfOpp = pickRandomOpp(["ドミニカ共和国", "アメリカ", "ベネズエラ", "メキシコ", "プエルトリコ", "日本"], usedKoOpps);
      usedKoOpps.push(sfOpp);
      const sfRes = simulateOneTournamentGame(wbcStats, { allowDH: true, gameIndex: 6, isInternational: true, tournament: "WBC", rpState: wbcRpState, specialistRole: sel.specialistRole || "" });
      const sfWon = Math.random() < Math.min(0.84, Math.max(0.16, wbcRate.sf + wbcOppStrengthMod(sfOpp) + sfRes.matchContrib));
      matchLogs.push(`準決勝(vs${sfOpp}):${sfWon ? "⚪勝" : "⚫負"}`);
      if (!sfWon) {
        stageLabel = "🥉 ベスト4";
      } else {
        // 決勝（第7戦）
        const finalOppWbc = pickRandomOpp(["アメリカ", "ドミニカ共和国", "ベネズエラ", "プエルトリコ", "日本", "メキシコ"], usedKoOpps);
        const fRes = simulateOneTournamentGame(wbcStats, { allowDH: true, gameIndex: 7, isInternational: true, tournament: "WBC", rpState: wbcRpState, specialistRole: sel.specialistRole || "" });
        const fWon = Math.random() < Math.min(0.82, Math.max(0.15, wbcRate.fin + wbcOppStrengthMod(finalOppWbc) + fRes.matchContrib));
        matchLogs.push(`決勝(vs${finalOppWbc}):${fWon ? "⚪勝" : "⚫負"}`);
        stageLabel = fWon ? "🏆 世界一" : "🥈 準優勝";
      }
    }
  }

  const wbcTitles = [];
  let isGreatWBC = false;
  let isMvpWBC = false;
  if (player.isPitcher) {
    const pr = calcPitcherRates(wbcStats);
    const eraNum = parseFloat(pr.era);
    const greatPitchCand = (wbcStats.ipOuts >= 30 && !isNaN(eraNum) && eraNum <= 1.20 && wbcStats.w >= 2 && wbcStats.so >= 10)
      || (wbcStats.ipOuts >= 15 && !isNaN(eraNum) && eraNum <= 0.60 && (wbcStats.sv >= 3 || wbcStats.hld >= 4 || (wbcStats.w + wbcStats.sv + wbcStats.hld >= 4 && wbcStats.so >= 9)));
    const dominantPitchB9 = (wbcStats.ipOuts >= 36 && !isNaN(eraNum) && eraNum <= 0.50 && wbcStats.w >= 2)
      || (wbcStats.ipOuts >= 18 && !isNaN(eraNum) && eraNum === 0 && wbcStats.sv >= 3);
    isGreatWBC = greatPitchCand && (dominantPitchB9 || Math.random() < 0.65);

    const mvpPitchCand = (stageLabel === "🏆 世界一") && (
      (wbcStats.ipOuts >= 36 && !isNaN(eraNum) && eraNum <= 0.75 && wbcStats.w >= 2 && wbcStats.so >= 13) ||
      (wbcStats.ipOuts >= 18 && !isNaN(eraNum) && eraNum === 0 && wbcStats.sv >= 3 && wbcStats.so >= 10)
    );
    const dominantPitchMvp = (wbcStats.ipOuts >= 42 && !isNaN(eraNum) && eraNum <= 0.30 && wbcStats.w >= 3);
    isMvpWBC = mvpPitchCand && (dominantPitchMvp || Math.random() < 0.55);
  } else {
    const br = calcRates(wbcStats);
    const opsNum = parseFloat(br.ops) || 0;
    const avgNum = parseFloat(br.avg) || 0;
    const greatBatCand = (wbcStats.ab >= 18 && (
      (opsNum >= 1.150 && wbcStats.rbi >= 6) ||
      (wbcStats.hr >= 3 && wbcStats.rbi >= 7 && opsNum >= 1.000) ||
      (avgNum >= 0.420 && wbcStats.h >= 9 && wbcStats.rbi >= 4)
    )) || (wbcStats.ab >= 16 && avgNum >= 0.375 && wbcStats.sb >= 5);
    const dominantBatB9 = wbcStats.ab >= 18 && opsNum >= 1.350 && wbcStats.rbi >= 7;
    isGreatWBC = greatBatCand && (dominantBatB9 || Math.random() < 0.65);

    const mvpBatCand = (stageLabel === "🏆 世界一") && (wbcStats.ab >= 20 && (
      (opsNum >= 1.350 && wbcStats.rbi >= 8) ||
      (wbcStats.hr >= 4 && wbcStats.rbi >= 9 && opsNum >= 1.150) ||
      (wbcStats.rbi >= 11 && avgNum >= 0.380) ||
      (avgNum >= 0.480 && wbcStats.h >= 11 && wbcStats.rbi >= 7)
    ));
    const dominantBatMvp = wbcStats.ab >= 20 && opsNum >= 1.550 && wbcStats.rbi >= 9;
    isMvpWBC = mvpBatCand && (dominantBatMvp || Math.random() < 0.55);
  }

  let rewardBonus = 0;
  let fanGain = 2;
  if (stageLabel === "🏆 世界一") {
    player.wbcChampions = (player.wbcChampions || 0) + 1;
    rewardBonus += 2000;
    fanGain += 10;
    recordCareerHighlight(`🌍 ${player.calendarYear} WBC ${natTeamName}の一員として世界一を達成！`);
  } else if (stageLabel === "🥈 準優勝") {
    rewardBonus += 800;
    fanGain += 6;
  } else if (stageLabel === "🥉 ベスト4") {
    rewardBonus += 400;
    fanGain += 4;
  } else if (stageLabel === "ベスト8") {
    rewardBonus += 200;
  }

  if (isGreatWBC) {
    wbcTitles.push("WBCベストナイン");
    rewardBonus += 500;
    fanGain += 4;
  }
  if (isMvpWBC) {
    wbcTitles.push("WBC大会MVP");
    player.wbcMvpCount = (player.wbcMvpCount || 0) + 1;
    rewardBonus += 1500;
    fanGain += 8;
    recordCareerHighlight(`👑 ${player.calendarYear} WBC 大会MVPに選出！`);
  }

  if (isGreatWBC || isMvpWBC) {
    player.samuraiAppealCount = (player.samuraiAppealCount || 0) + 1;
    if (player.samuraiAppealCount >= 2) {
      player.samuraiRegularBonus = true;
    }
  }
  let newlyProvenMlb = false;
  if (player.leagueMode !== "MLB" && !player.wbcProven && (isGreatWBC || isMvpWBC || stageLabel === "🏆 世界一")) {
    player.wbcProven = true;
    newlyProvenMlb = true;
  }

  if (rewardBonus > 0) player.funds = getFunds() + rewardBonus;
  player.fanSupport = Math.min(100, player.fanSupport + fanGain);
  // WBC出場後の開幕コンディション分岐（早期仕上がり好調／疲労／極低確率の軽傷）
  const wbcInjProb = player.isPitcher ? 0.025 : 0.015;
  const wbcFatigueProb = player.isPitcher ? 0.34 : 0.24;
  const wbcBoostProb = 0.26;
  const condRoll = Math.random();
  let wbcPostCondNote = "";
  if (condRoll < wbcInjProb) {
    const rawWbcInj = 10 + Math.floor(Math.random() * 11);
    const injGames = typeof scaleInjuryGames === "function" ? scaleInjuryGames(rawWbcInj, 4, player) : rawWbcInj;
    player.injuryGamesLeft = Math.max(player.injuryGamesLeft || 0, injGames);
    shiftCondition(-1);
    wbcPostCondNote = `🏥 大会中の無理が祟り軽傷（開幕約${injGames}試合の出遅れ）`;
  } else if (condRoll < wbcInjProb + wbcFatigueProb) {
    shiftCondition(-1);
    wbcPostCondNote = `⚠️ 大会疲労により開幕の調子が1段階低下（現在: ${conditionData[player.conditionIdx].name}）`;
  } else if (condRoll < wbcInjProb + wbcFatigueProb + wbcBoostProb) {
    shiftCondition(1);
    wbcPostCondNote = `🔥 実戦を早期に仕上げた好調スタート！開幕の調子が1段階UP（現在: ${conditionData[player.conditionIdx].name}）`;
  } else {
    wbcPostCondNote = `✅ 順調な仕上がりでペナント開幕へ（現在: ${conditionData[player.conditionIdx].name}）`;
  }

  for (let k in wbcStats) {
    player.careerWBC[k] = (player.careerWBC[k] || 0) + (wbcStats[k] || 0);
  }
  player.wbcHistory.push({
    year: player.calendarYear,
    age: player.age,
    tournamentName: "WBC",
    stageLabel,
    stats: { ...wbcStats },
    titles: [...wbcTitles]
  });
  updateUI();

  const headerBg = stageLabel === "🏆 世界一" ? "#b7791f" : "#1e3a8a";
  const krWbcMilitaryNote = (hcWbc === "KR" && (player.militaryStatus || "PENDING") === "PENDING")
    ? `<div style="margin-top:6px; font-size:12px; color:#b45309; font-weight:bold;">※WBCは兵役特例の対象外のため、引き続き入隊義務あり</div>`
    : "";
  let resHtml = `
    <div style="background:${headerBg}; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:10px;">
      <div style="font-size:12px; opacity:0.9;">${player.calendarYear} WORLD BASEBALL CLASSIC</div>
      <div style="font-size:16px; font-weight:bold;">${natFlag} ${natTeamName} 最終成績：${stageLabel}（1次R ${poolWins}勝${poolLosses}敗）</div>
    </div>
    <div style="font-size:12px; color:#475569; background:#f1f5f9; padding:7px 10px; border-radius:6px; margin-bottom:8px;">
      <b>大会経過:</b> ${matchLogs.join(" / ")}
    </div>
    ${formatTournamentStatsSummaryHtml(wbcStats, Boolean(player.isPitcher), `${player.calendarYear} WBC 大会個人成績`)}
  `;
  if (rewardBonus > 0) {
    resHtml += `<div style="color:#b7791f; font-weight:bold; font-size:13.5px; margin-top:6px;">💰 大会報奨金合計: +${formatMoney(rewardBonus)}円 / ファン支持率 +${fanGain}</div>`;
  }
  if (wbcTitles.length > 0) {
    resHtml += `<div style="background:#fefcbf; border:1px solid #ecc94b; color:#744210; padding:6px 10px; border-radius:6px; margin-top:6px; font-weight:bold; font-size:13px;">👑 タイトル：【${wbcTitles.join("・")}】</div>`;
  }
  if (newlyProvenMlb) {
    resHtml += `<div style="background:#ebf8ff; border:1px solid #90cdf4; color:#2b6cb0; padding:6px 10px; border-radius:6px; margin-top:6px; font-size:12.5px;">🗽 <b>海外スカウト評価急上昇！</b>（MLB/NPB挑戦オファー・ポスティング評価UP）</div>`;
  }
  resHtml += `<div style="font-size:12px; color:#334155; margin-top:6px;">${wbcPostCondNote}</div>`;

  await triggerEvent({
    title: `${natFlag} ${player.calendarYear} WBC 大会結果レポート`,
    html: resHtml,
    wide: true,
    choices: [{ label: "ペナントレース開幕へ！", value: true }]
  });

  const titleTxt = wbcTitles.length > 0 ? ` / 👑<b>${wbcTitles.join("・")}</b>` : "";
  const mlbTxt = newlyProvenMlb ? ` / 🗽海外スカウト評価急上昇` : "";
  const milWbcTxt = (hcWbc === "KR" && (player.militaryStatus || "PENDING") === "PENDING")
    ? ` <span style="color:#b45309;">（※WBCは兵役特例の対象外のため、引き続き入隊義務あり）</span>`
    : "";
  return `<div style="background:#eff6ff; color:#1e3a8a; padding:8px 12px; border-radius:6px; margin:6px 0; border-left:4px solid #2563eb;"><b>${natFlag} 【${player.calendarYear} WBC ${natTeamName}】</b> 最終結果: <b>${stageLabel}</b>（報奨金+${formatMoney(rewardBonus)}円${titleTxt}${mlbTxt}）${milWbcTxt}</div>`;
}

/**
 * プレミア12（2027, 2031, 2035... / year % 4 === 3）の選出判定を行う。
 * @param {object} s1 当季1軍成績
 * @returns {{selected: boolean, reasonLabel: string, seasonSummary: string}}
 */
function evaluatePremier12Selection(s1) {
  const isForeignInCur = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player?.leagueMode) : false;
  const isMlbNon40Minor = Boolean(player && player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS" && !player.mlbHasReached40Man);
  if (!player || (player.leagueMode === "MLB" && !isMlbNon40Minor) || player.isIkusei || isForeignInCur) {
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
  if (hasUnhealedModerateOrWorseInjury(player) || !s1) {
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
  // MLB傘下マイナー（非40人枠）：WBSC規定でプレミア12出場可能（2A/3A有望株枠）
  if (isMlbNon40Minor) {
    const teamNameMlb = getTeamInfo(player.teamKey).name;
    if (player.isPitcher) {
      const ipM = (s1.ipOuts || 0) / 3;
      const gM = s1.g || 0;
      const prM = calcPitcherRates(s1);
      const eraM = parseFloat(prM.era);
      const sumM = `今季(${teamNameMlb}傘下): ${gM}登板 / ${formatInnings(s1.ipOuts || 0)}回 防御率${prM.era}`;
      if ((ipM >= 55 && !isNaN(eraM) && eraM <= 3.70) || (gM >= 35 && !isNaN(eraM) && eraM <= 3.20)) {
        return { selected: true, reasonLabel: `MLB非40人枠・マイナー有望株投手枠（${formatInnings(s1.ipOuts || 0)}回・防御率${prM.era}）`, seasonSummary: sumM };
      }
      return { selected: false, reasonLabel: "", seasonSummary: "" };
    } else {
      const paM = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
      const brM = calcRates(s1);
      const opsM = parseFloat(brM.ops) || 0;
      const sumM = `今季(${teamNameMlb}傘下): ${s1.g || 0}試合(${paM}打席) 打率${brM.avg} ${s1.hr || 0}本 OPS ${brM.ops}`;
      if (paM >= 240 && (opsM >= 0.790 || ((player.posKey === "C" || player.posKey === "SS") && (player.stats.defense || 0) >= 72 && opsM >= 0.700))) {
        return { selected: true, reasonLabel: `MLB非40人枠・マイナー有望株野手枠（${paM}打席・OPS ${brM.ops}）`, seasonSummary: sumM };
      }
      return { selected: false, reasonLabel: "", seasonSummary: "" };
    }
  }
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = Math.round(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length);
  const regBonus = Boolean(player.samuraiRegularBonus);
  const hcP12Sel = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const p12TeamLabelSel = hcP12Sel === "KR" ? "韓国代表" : (hcP12Sel === "TW" ? "台湾代表" : "侍ジャパン");
  const regTag = regBonus ? "・代表常連評価補正有" : "";
  const teamName = getTeamInfo(player.teamKey).name;
  const isVeteran33 = (player.age || 18) >= 33;
  const p12VolScale = player.leagueMode === "CPBL" ? (120 / 143) : 1.0;

  if (player.isPitcher) {
    const ip = (s1.ipOuts || 0) / 3;
    const g = s1.g || 0;
    const pr = calcPitcherRates(s1);
    const eraNum = parseFloat(pr.era);
    const k9Num = parseFloat(pr.k9) || 0;
    const role = player.pitcherRole || "SP";
    const summary = `今季(${teamName}): ${g}登板 ${s1.w || 0}勝${s1.l || 0}敗 ${s1.hld || 0}H ${s1.sv || 0}S / ${formatInnings(s1.ipOuts || 0)}回 防御率${pr.era}`;

    // 33歳以上のベテランは原則オフ休養優先（タイトル級・防御率2.00以下のみ招集）
    if (isVeteran33) {
      if (role === "SP" && ip >= Math.round(130 * p12VolScale) && !isNaN(eraNum) && eraNum <= 2.00) {
        return { selected: true, reasonLabel: `ベテランタイトル級特別招集枠（${player.age}歳・防御率${pr.era}）`, seasonSummary: summary };
      }
      if (role !== "SP" && g >= Math.round(45 * p12VolScale) && !isNaN(eraNum) && eraNum <= 1.75) {
        return { selected: true, reasonLabel: `ベテラン守護神・タイトル級特別招集枠（${player.age}歳・防御率${pr.era}）`, seasonSummary: summary };
      }
      return { selected: false, reasonLabel: "", seasonSummary: "" };
    }

    if (role === "SP") {
      const reqIp = Math.round((regBonus ? 105 : 115) * p12VolScale);
      const reqEra = regBonus ? 2.75 : 2.60;
      if (ip >= reqIp && ((!isNaN(eraNum) && eraNum <= reqEra) || (!isNaN(eraNum) && eraNum <= (regBonus ? 2.85 : 2.75) && k9Num >= 8.2))) {
        const kTag = k9Num >= 8.2 ? `・奪三振率${pr.k9}` : "";
        return { selected: true, reasonLabel: `国内トップ先発ローテ枠（今季${formatInnings(s1.ipOuts)}回・防御率${pr.era}${kTag}${regTag}）`, seasonSummary: summary };
      }
      if ((player.age || 28) <= 25 && ip >= Math.round(90 * p12VolScale) && !isNaN(eraNum) && eraNum <= 2.95) {
        return { selected: true, reasonLabel: `若手ブレイク先発枠（${player.age}歳・今季${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, seasonSummary: summary };
      }
    } else {
      const reqG = Math.round((regBonus ? 36 : 40) * p12VolScale);
      const reqEra = regBonus ? 2.35 : 2.20;
      const reqSH = Math.round((regBonus ? 18 : 20) * p12VolScale);
      if (g >= reqG && ((!isNaN(eraNum) && eraNum <= reqEra) || (((s1.sv || 0) >= reqSH || (s1.hld || 0) >= reqSH) && !isNaN(eraNum) && eraNum <= (regBonus ? 2.55 : 2.45)) || (!isNaN(eraNum) && eraNum <= (regBonus ? 2.45 : 2.35) && (s.velocity || 0) >= 74))) {
        return { selected: true, reasonLabel: `国内トップ救援・守護神枠（今季${g}登板・防御率${pr.era}${regTag}）`, seasonSummary: summary };
      }
    }
    const p12StarPitchOk = role === "SP"
      ? (ip >= Math.round(115 * p12VolScale) && !isNaN(eraNum) && eraNum <= 2.80)
      : (g >= Math.round(38 * p12VolScale) && !isNaN(eraNum) && eraNum <= 2.40);
    if (avgStat >= (regBonus ? 64 : 67) && p12StarPitchOk) {
      return { selected: true, reasonLabel: `${p12TeamLabelSel}主力招集枠（総合OVR ${avgStat}${regTag}）`, seasonSummary: summary };
    }
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  } else {
    const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    const br = calcRates(s1);
    const opsNum = parseFloat(br.ops) || 0;
    const avgNum = parseFloat(br.avg) || 0;
    const summary = `今季(${teamName}): ${s1.g || 0}試合(${pa}打席) 打率${br.avg} ${s1.hr || 0}本塁打 ${s1.rbi || 0}打点 ${s1.sb || 0}盗塁 OPS ${br.ops}`;

    // 33歳以上のベテランは原則オフ休養優先（OPS .860以上のタイトル級のみ招集）
    if (isVeteran33) {
      if (pa >= Math.round(400 * p12VolScale) && opsNum >= 0.860) {
        return { selected: true, reasonLabel: `ベテランタイトル級特別招集枠（${player.age}歳・OPS ${br.ops}）`, seasonSummary: summary };
      }
      return { selected: false, reasonLabel: "", seasonSummary: "" };
    }

    const reqPa = Math.round((regBonus ? 350 : 380) * p12VolScale);
    const reqOps = regBonus ? 0.765 : 0.785;
    const reqAvg = regBonus ? 0.278 : 0.285;
    const reqHr = Math.round((regBonus ? 16 : 18) * p12VolScale);
    const reqRbi = Math.round((regBonus ? 62 : 68) * p12VolScale);
    const isCatcherDefSpec = player.posKey === "C" && (s.defense || 0) >= 70 && pa >= Math.round(220 * p12VolScale) && opsNum >= 0.570;
    const isU25BreakoutBat = (player.age || 28) <= 25 && pa >= Math.round(300 * p12VolScale) && opsNum >= 0.750;
    const isSpeedSpec = (s.speed || 0) >= 76 && (s1.sb || 0) >= Math.round(22 * p12VolScale) && (pa >= Math.round(260 * p12VolScale) || (s1.g || 0) >= Math.round(95 * p12VolScale));
    const isDefSpec = (player.posKey === "SS" || player.posKey === "2B") && (s.defense || 0) >= 72 && pa >= Math.round(300 * p12VolScale) && opsNum >= 0.650;
    const isUtilitySpec = (getSubPositions(player).length >= 2 || isSuperUtilityPlayer(player)) && (s.defense || 0) >= 62 && pa >= Math.round(300 * p12VolScale) && opsNum >= 0.730;

    if (pa >= reqPa && (opsNum >= reqOps || avgNum >= reqAvg || (s1.hr || 0) >= reqHr || (s1.rbi || 0) >= reqRbi)) {
      return { selected: true, reasonLabel: `国内トップ主力打者枠（今季 ${pa}打席・打率${br.avg}・${s1.hr || 0}本・OPS ${br.ops}${regTag}）`, seasonSummary: summary };
    }
    if (isCatcherDefSpec) {
      return { selected: true, specialistRole: "DEFENSE", reasonLabel: `代表捕手・扇の要枠（守備力${s.defense}・今季${pa}打席・OPS ${br.ops}${regTag}）`, seasonSummary: summary };
    }
    if (isU25BreakoutBat) {
      return { selected: true, reasonLabel: `若手ブレイク代表枠（${player.age}歳・今季${pa}打席・OPS ${br.ops}）`, seasonSummary: summary };
    }
    if (isDefSpec) {
      return { selected: true, specialistRole: "DEFENSE", reasonLabel: `守備重視レギュラー枠（${player.posName}・守備力${s.defense}・${pa}打席${regTag}）`, seasonSummary: summary };
    }
    if (isUtilitySpec) {
      return { selected: true, reasonLabel: `複数ポジション対応・ユーティリティ代表枠（${formatPlayerPosWithSub(player)}・${pa}打席${regTag}）`, seasonSummary: summary };
    }
    if (isSpeedSpec) {
      return { selected: true, specialistRole: "PINCH_RUN", reasonLabel: `機動力・代走スペシャリスト枠（走力${s.speed}・今季${s1.sb}盗塁${regTag}）`, seasonSummary: summary };
    }
    if (avgStat >= (regBonus ? 64 : 67) && pa >= Math.round(350 * p12VolScale) && opsNum >= 0.750) {
      return { selected: true, reasonLabel: `${p12TeamLabelSel}主力招集枠（総合OVR ${avgStat}${regTag}）`, seasonSummary: summary };
    }
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
}

/**
 * 侍ジャパン強化試合（2028, 2029, 2032, 2033... / year % 4 === 0 or 1 / NPB限定）の選出判定を行う。
 * @param {object} s1 当季1軍成績
 * @param {number} [yearPlayed] シーズン年
 * @returns {{selected: boolean, reasonLabel: string, seasonSummary: string}}
 */
function evaluateSamuraiExhibitionSelection(s1, yearPlayed) {
  if (!player || player.leagueMode !== "NPB" || player.isIkusei) {
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
  if (hasUnhealedModerateOrWorseInjury(player) || !s1) {
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = Math.round(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length);
  const teamName = getTeamInfo(player.teamKey).name;
  const curYear = yearPlayed || player.calendarYear || 2028;
  const isWbcPreYear = (curYear % 4 === 1); // 翌春にWBCを控える年（2029, 2033...）
  const majorIntlCount = Array.isArray(player.wbcHistory)
    ? player.wbcHistory.filter(h => h && h.tournamentName !== "侍ジャパン強化試合").length
    : 0;
  const age = player.age || 18;
  const isYoung25 = age <= 25;
  const isFreshRegular28 = age <= 28 && majorIntlCount <= 1;
  const isPreWbcCore31 = isWbcPreYear && age <= 31;

  // 対象外：29歳以上の代表経験者（WBC前年でも32歳以上は休養、WBC非前年は26歳以上の代表常連も休養）
  if (!isYoung25 && !isFreshRegular28 && !isPreWbcCore31) {
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }

  if (player.isPitcher) {
    const ip = (s1.ipOuts || 0) / 3;
    const g = s1.g || 0;
    const pr = calcPitcherRates(s1);
    const eraNum = parseFloat(pr.era);
    const k9Num = parseFloat(pr.k9) || 0;
    const role = player.pitcherRole || "SP";
    const summary = `今季(${teamName}): ${g}登板 ${s1.w || 0}勝${s1.l || 0}敗 ${s1.hld || 0}H ${s1.sv || 0}S / ${formatInnings(s1.ipOuts || 0)}回 防御率${pr.era}`;

    if (isYoung25) {
      if (role === "SP" && ip >= 85 && !isNaN(eraNum) && (eraNum <= 3.00 || (eraNum <= 3.20 && k9Num >= 8.0))) {
        return { selected: true, reasonLabel: `若手先発ブレイク・登竜門枠（${age}歳・今季${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, seasonSummary: summary };
      }
      if (role !== "SP" && g >= 30 && !isNaN(eraNum) && (eraNum <= 2.60 || (((s1.sv || 0) >= 12 || (s1.hld || 0) >= 12) && eraNum <= 2.85))) {
        return { selected: true, reasonLabel: `若手リリーフブレイク・登竜門枠（${age}歳・今季${g}登板・防御率${pr.era}）`, seasonSummary: summary };
      }
    }
    if (isFreshRegular28 || isPreWbcCore31) {
      const slotLabel = isFreshRegular28 ? "新戦力テスト招集枠" : "翌春WBC候補・最終調整枠";
      if (role === "SP" && ip >= 110 && !isNaN(eraNum) && (eraNum <= 2.75 || (eraNum <= 2.95 && k9Num >= 8.2))) {
        return { selected: true, reasonLabel: `先発ローテ・${slotLabel}（${age}歳・今季${formatInnings(s1.ipOuts)}回・防御率${pr.era}）`, seasonSummary: summary };
      }
      if (role !== "SP" && g >= 38 && !isNaN(eraNum) && (eraNum <= 2.35 || (((s1.sv || 0) >= 16 || (s1.hld || 0) >= 16) && eraNum <= 2.55))) {
        return { selected: true, reasonLabel: `勝ちパターン救援・${slotLabel}（${age}歳・今季${g}登板・防御率${pr.era}）`, seasonSummary: summary };
      }
    }
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  } else {
    const pa = (s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0);
    const br = calcRates(s1);
    const opsNum = parseFloat(br.ops) || 0;
    const avgNum = parseFloat(br.avg) || 0;
    const summary = `今季(${teamName}): ${s1.g || 0}試合(${pa}打席) 打率${br.avg} ${s1.hr || 0}本塁打 ${s1.rbi || 0}打点 ${s1.sb || 0}盗塁 OPS ${br.ops}`;

    if (isYoung25 && pa >= 280 && (opsNum >= 0.735 || avgNum >= 0.275 || (s1.hr || 0) >= 12 || (s1.sb || 0) >= 15)) {
      return { selected: true, reasonLabel: `若手野手ブレイク・登竜門枠（${age}歳・今季${pa}打席・打率${br.avg}・OPS ${br.ops}）`, seasonSummary: summary };
    }
    if ((isFreshRegular28 || isPreWbcCore31) && pa >= 360 && (opsNum >= 0.770 || avgNum >= 0.280 || (s1.hr || 0) >= 16 || (s1.rbi || 0) >= 60)) {
      const slotLabel = isFreshRegular28 ? "新戦力レギュラーテスト招集枠" : "翌春WBC候補・主力最終調整枠";
      return { selected: true, reasonLabel: `${slotLabel}（${age}歳・今季${pa}打席・打率${br.avg}・OPS ${br.ops}）`, seasonSummary: summary };
    }
    if (age <= 28 && (player.posKey === "C" || player.posKey === "SS" || player.posKey === "2B") && (s.defense || 0) >= 70 && pa >= 260 && opsNum >= 0.660) {
      return { selected: true, specialistRole: "DEFENSE", reasonLabel: `センターライン守備テスト招集枠（${player.posName}・守備力${s.defense}・${pa}打席）`, seasonSummary: summary };
    }
    if (age <= 28 && (getSubPositions(player).length >= 2 || isSuperUtilityPlayer(player)) && (s.defense || 0) >= 60 && pa >= 240 && opsNum >= 0.710) {
      return { selected: true, reasonLabel: `ユーティリティ適性テスト招集枠（${formatPlayerPosWithSub(player)}・${pa}打席）`, seasonSummary: summary };
    }
    if (age <= 26 && (s.speed || 0) >= 75 && (s1.sb || 0) >= 16 && (pa >= 220 || (s1.g || 0) >= 85)) {
      return { selected: true, specialistRole: "PINCH_RUN", reasonLabel: `若手スピード＆代走スペシャリスト枠（${age}歳・走力${s.speed}・今季${s1.sb}盗塁）`, seasonSummary: summary };
    }
    return { selected: false, reasonLabel: "", seasonSummary: "" };
  }
}

/**
 * 秋（ポストシーズン終了後〜契約更改前）に開催される「プレミア12」または「侍ジャパン強化試合」を進行する。
 * @param {number} yearPlayed
 * @param {object} seasonStats
 * @returns {Promise<string>}
 */
async function checkAndRunAutumnSamuraiEvent(yearPlayed, seasonStats) {
  const isForeignInCur = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, player?.leagueMode) : false;
  if (!player || player.leagueMode === "MLB" || player.isIkusei || isForeignInCur) return "";
  const hcP12 = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const p12Flag = hcP12 === "KR" ? "🇰🇷" : (hcP12 === "TW" ? "🇹🇼" : "🇯🇵");
  const p12TeamName = hcP12 === "KR" ? "韓国代表" : (hcP12 === "TW" ? "台湾代表" : "侍ジャパン");
  const _isWbcAutumnSkip = typeof isEraWbcYear === "function" ? isEraWbcYear(yearPlayed, player) : (yearPlayed % 4 === 2);
  if (_isWbcAutumnSkip) return ""; // WBC開催年は春に実施済み

  if (!player.careerWBC) player.careerWBC = createStatObject(player.isPitcher);
  if (!Array.isArray(player.wbcHistory)) player.wbcHistory = [];

  // ① 2015, 2019, 2024, 2027, 2031...：🏆 WBSC プレミア12（全9試合）
  const _isP12Yr = typeof isEraPremier12Year === "function" ? isEraPremier12Year(yearPlayed, player) : (yearPlayed % 4 === 3);
  if (_isP12Yr) {
    const sel = evaluatePremier12Selection(seasonStats);
    if (!sel.selected) return "";

    const inviteHtml = `
      <div style="background:#0f766e; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:8px;">
        <div style="font-size:15px; font-weight:bold;">🏆 ${yearPlayed} WBSCプレミア12 ${p12TeamName}選出</div>
      </div>
      <div style="font-size:13px; line-height:1.6; color:#1e293b;">
        <div style="background:#f0fdfa; border-left:4px solid #0d9488; padding:8px 10px; margin:6px 0;">
          <b>📌 選出枠:</b> ${sel.reasonLabel}<br>
          <b>📊 ${sel.seasonSummary}</b>
        </div>
        <span style="font-size:12px; color:#64748b;">※大会終了後、疲労により調子が1段階低下します。</span>
      </div>
    `;

    const choice = await triggerEvent({
      title: `🏆 ${yearPlayed} プレミア12 代表招集`,
      html: inviteHtml,
      wide: true,
      choices: [
        { label: `${p12Flag} 出場する（最大8試合 / 調子-1）`, value: "JOIN" },
        { label: "🛡️ 辞退する", value: "DECLINE" }
      ]
    });

    if (choice !== "JOIN") {
      return `<span style="color: #64748b;">🛡️【プレミア12辞退】 シーズン疲労を考慮し、秋のWBSCプレミア12代表招集を辞退しました。</span><br>`;
    }

    const p12Stats = createStatObject(player.isPitcher);
    const matchLogs = [];
    const selfCountryLabelP12 = hcP12 === "KR" ? "韓国" : (hcP12 === "TW" ? "チャイニーズ・タイペイ" : "日本");
    const p12OppStrengthMod = (opp) => {
      if (["日本", "アメリカ"].includes(opp)) return -0.03;
      if (["チャイニーズ・タイペイ", "韓国", "ベネズエラ", "メキシコ", "ドミニカ共和国"].includes(opp)) return 0.0;
      return 0.05;
    };
    const pickP12Opp = (pool, excludeList) => {
      const cands = pool.filter(c => !excludeList.includes(c));
      const src = cands.length > 0 ? cands : pool;
      return src[Math.floor(Math.random() * src.length)];
    };
    const p12BaseRates = {
      JP: { op: 0.76, sr: 0.68, fin: 0.58, br: 0.64 },
      TW: { op: 0.54, sr: 0.48, fin: 0.42, br: 0.48 },
      KR: { op: 0.52, sr: 0.46, fin: 0.40, br: 0.46 }
    };
    const p12Rate = p12BaseRates[hcP12] || p12BaseRates.JP;

    const opOpponents = hcP12 === "KR"
      ? ["日本", "チャイニーズ・タイペイ", "オーストラリア", "キューバ", "ドミニカ共和国"]
      : (hcP12 === "TW"
        ? ["韓国", "日本", "オーストラリア", "キューバ", "ドミニカ共和国"]
        : ["オーストラリア", "韓国", "チャイニーズ・タイペイ", "キューバ", "ドミニカ共和国"]);
    let opWins = 0;
    let opLosses = 0;

    // オープニングラウンド（5試合）
    for (let i = 0; i < 5; i++) {
      const gRes = simulateOneTournamentGame(p12Stats, { allowDH: true, gameIndex: i + 1, isInternational: true, specialistRole: sel.specialistRole || "" });
      const winProb = Math.min(0.92, Math.max(0.20, p12Rate.op + p12OppStrengthMod(opOpponents[i]) + gRes.matchContrib));
      const won = Math.random() < winProb;
      if (won) opWins++;
      else opLosses++;
      matchLogs.push(`OP第${i + 1}戦(vs${opOpponents[i]}):${won ? "⚪勝" : "⚫負"}`);
    }

    let stageLabel = "OPラウンド敗退";
    const advancedSuper = opWins >= 3 || (opWins === 2 && Math.random() < 0.25);

    if (advancedSuper) {
      // スーパーラウンド（3試合・全9試合制・ランダム対戦国）
      const srPool = ["アメリカ", "ベネズエラ", "メキシコ", "キューバ", "ドミニカ共和国", "チャイニーズ・タイペイ", "韓国", "日本"];
      const usedSrOpps = [selfCountryLabelP12];
      const srOpponents = [];
      for (let j = 0; j < 3; j++) {
        const opp = pickP12Opp(srPool, usedSrOpps);
        usedSrOpps.push(opp);
        srOpponents.push(opp);
      }
      let srWins = 0;
      for (let j = 0; j < 3; j++) {
        const srRes = simulateOneTournamentGame(p12Stats, { allowDH: true, gameIndex: 6 + j, isInternational: true, specialistRole: sel.specialistRole || "" });
        const srWon = Math.random() < Math.min(0.88, Math.max(0.18, p12Rate.sr + p12OppStrengthMod(srOpponents[j]) + srRes.matchContrib));
        if (srWon) srWins++;
        matchLogs.push(`スーパーR第${j + 1}戦(vs${srOpponents[j]}):${srWon ? "⚪勝" : "⚫負"}`);
      }

      const toFinal = srWins >= 2 || (srWins === 1 && opWins >= 4 && Math.random() < 0.35);
      if (toFinal) {
        // 決勝戦（第9戦・ランダム強豪）
        const finalOpp = pickP12Opp(["アメリカ", "ベネズエラ", "チャイニーズ・タイペイ", "メキシコ", "韓国", "日本"], [selfCountryLabelP12]);
        const fRes = simulateOneTournamentGame(p12Stats, { allowDH: true, gameIndex: 9, isInternational: true, specialistRole: sel.specialistRole || "" });
        const fWon = Math.random() < Math.min(0.84, Math.max(0.16, p12Rate.fin + p12OppStrengthMod(finalOpp) + fRes.matchContrib));
        matchLogs.push(`決勝(vs${finalOpp}):${fWon ? "⚪勝" : "⚫負"}`);
        stageLabel = fWon ? "🏆 世界一" : "🥈 準優勝";
      } else {
        // 3位決定戦（第9戦・ランダム対戦国）
        const bronzeOpp = pickP12Opp(["アメリカ", "ベネズエラ", "メキシコ", "キューバ", "チャイニーズ・タイペイ", "韓国"], [selfCountryLabelP12]);
        const bRes = simulateOneTournamentGame(p12Stats, { allowDH: true, gameIndex: 9, isInternational: true, specialistRole: sel.specialistRole || "" });
        const bWon = Math.random() < Math.min(0.84, Math.max(0.20, p12Rate.br + p12OppStrengthMod(bronzeOpp) + bRes.matchContrib));
        matchLogs.push(`3位決定戦(vs${bronzeOpp}):${bWon ? "⚪勝" : "⚫負"}`);
        stageLabel = bWon ? "🥉 3位" : "4位(スーパーR)";
      }
    }

    const p12Titles = [];
    let isGreatP12 = false;
    let isMvpP12 = false;
    if (player.isPitcher) {
      const pr = calcPitcherRates(p12Stats);
      const eraNum = parseFloat(pr.era);
      const greatPitchCand = (p12Stats.ipOuts >= 33 && !isNaN(eraNum) && eraNum <= 1.25 && p12Stats.w >= 2 && p12Stats.so >= 10)
        || (p12Stats.ipOuts >= 15 && !isNaN(eraNum) && eraNum <= 0.60 && (p12Stats.sv >= 3 || p12Stats.hld >= 4 || (p12Stats.w + p12Stats.sv + p12Stats.hld >= 4 && p12Stats.so >= 9)));
      const dominantPitchB9 = (p12Stats.ipOuts >= 39 && !isNaN(eraNum) && eraNum <= 0.50 && p12Stats.w >= 2)
        || (p12Stats.ipOuts >= 18 && !isNaN(eraNum) && eraNum === 0 && p12Stats.sv >= 3);
      isGreatP12 = greatPitchCand && (dominantPitchB9 || Math.random() < 0.70);

      const mvpPitchCand = (stageLabel === "🏆 世界一") && (
        (p12Stats.ipOuts >= 39 && !isNaN(eraNum) && eraNum <= 0.80 && p12Stats.w >= 2 && p12Stats.so >= 13) ||
        (p12Stats.ipOuts >= 18 && !isNaN(eraNum) && eraNum === 0 && p12Stats.sv >= 3 && p12Stats.so >= 10)
      );
      const dominantPitchMvp = (p12Stats.ipOuts >= 45 && !isNaN(eraNum) && eraNum <= 0.30 && p12Stats.w >= 3);
      isMvpP12 = mvpPitchCand && (dominantPitchMvp || Math.random() < 0.60);
    } else {
      const br = calcRates(p12Stats);
      const opsNum = parseFloat(br.ops) || 0;
      const avgNum = parseFloat(br.avg) || 0;
      const greatBatCand = (p12Stats.ab >= 20 && (
        (opsNum >= 1.120 && p12Stats.rbi >= 6) ||
        (p12Stats.hr >= 3 && p12Stats.rbi >= 7 && opsNum >= 0.980) ||
        (avgNum >= 0.410 && p12Stats.h >= 10 && p12Stats.rbi >= 4)
      )) || (p12Stats.ab >= 18 && avgNum >= 0.370 && p12Stats.sb >= 5);
      const dominantBatB9 = p12Stats.ab >= 20 && opsNum >= 1.320 && p12Stats.rbi >= 8;
      isGreatP12 = greatBatCand && (dominantBatB9 || Math.random() < 0.70);

      const mvpBatCand = (stageLabel === "🏆 世界一") && (p12Stats.ab >= 22 && (
        (opsNum >= 1.320 && p12Stats.rbi >= 9) ||
        (p12Stats.hr >= 4 && p12Stats.rbi >= 9 && opsNum >= 1.120) ||
        (p12Stats.rbi >= 12 && avgNum >= 0.370) ||
        (avgNum >= 0.470 && p12Stats.h >= 12 && p12Stats.rbi >= 7)
      ));
      const dominantBatMvp = p12Stats.ab >= 22 && opsNum >= 1.500 && p12Stats.rbi >= 10;
      isMvpP12 = mvpBatCand && (dominantBatMvp || Math.random() < 0.60);
    }

    let rewardBonus = 0;
    let fanGain = 2;
    if (stageLabel === "🏆 世界一") {
      player.premier12Champions = (player.premier12Champions || 0) + 1;
      rewardBonus += 1500;
      fanGain += 8;
      recordCareerHighlight(`🏆 ${yearPlayed} WBSCプレミア12 ${p12TeamName}の一員として世界一を達成！`);
    } else if (stageLabel === "🥈 準優勝") {
      rewardBonus += 600;
      fanGain += 5;
    } else if (stageLabel === "🥉 3位") {
      rewardBonus += 300;
      fanGain += 3;
    } else if (stageLabel === "4位(スーパーR)") {
      rewardBonus += 150;
    }

    if (isGreatP12) {
      p12Titles.push("プレミア12 ベストナイン");
      rewardBonus += 400;
      fanGain += 4;
      player.samuraiAppealCount = (player.samuraiAppealCount || 0) + 1;
      if (player.samuraiAppealCount >= 2) {
        player.samuraiRegularBonus = true;
      }
    }
    if (isMvpP12) {
      p12Titles.push("プレミア12 大会MVP");
      player.premier12MvpCount = (player.premier12MvpCount || 0) + 1;
      rewardBonus += 1200;
      fanGain += 8;
      if (!isGreatP12) {
        player.samuraiAppealCount = (player.samuraiAppealCount || 0) + 1;
        if (player.samuraiAppealCount >= 2) {
          player.samuraiRegularBonus = true;
        }
      }
      recordCareerHighlight(`👑 ${yearPlayed} WBSCプレミア12 大会MVPに選出！`);
    }

    let newlyProvenMlb = false;
    if (!player.wbcProven && (isGreatP12 || isMvpP12 || stageLabel === "🏆 世界一")) {
      player.wbcProven = true;
      newlyProvenMlb = true;
    }

    if (rewardBonus > 0) player.funds = getFunds() + rewardBonus;
    player.fanSupport = Math.min(100, player.fanSupport + fanGain);
    shiftCondition(-1);

    for (let k in p12Stats) {
      player.careerWBC[k] = (player.careerWBC[k] || 0) + (p12Stats[k] || 0);
    }
    player.wbcHistory.push({
      year: yearPlayed,
      age: player.age,
      tournamentName: "プレミア12",
      stageLabel,
      stats: { ...p12Stats },
      titles: [...p12Titles]
    });
    updateUI();

    const headerBg = stageLabel === "🏆 世界一" ? "#b7791f" : "#0f766e";
    let resHtml = `
      <div style="background:${headerBg}; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:10px;">
        <div style="font-size:12px; opacity:0.9;">${yearPlayed} WBSC PREMIER12</div>
        <div style="font-size:16px; font-weight:bold;">${p12Flag} ${p12TeamName} 最終成績：${stageLabel}（OPラウンド ${opWins}勝${opLosses}敗）</div>
      </div>
      <div style="font-size:12px; color:#475569; background:#f1f5f9; padding:7px 10px; border-radius:6px; margin-bottom:8px;">
        <b>大会経過:</b> ${matchLogs.join(" / ")}
      </div>
      ${formatTournamentStatsSummaryHtml(p12Stats, Boolean(player.isPitcher), `${yearPlayed} プレミア12 大会個人成績`)}
    `;
    if (rewardBonus > 0) {
      resHtml += `<div style="color:#b7791f; font-weight:bold; font-size:13.5px; margin-top:6px;">💰 大会報奨金合計: +${formatMoney(rewardBonus)}円 / ファン支持率 +${fanGain}</div>`;
    }
    if (p12Titles.length > 0) {
      resHtml += `<div style="background:#fefcbf; border:1px solid #ecc94b; color:#744210; padding:6px 10px; border-radius:6px; margin-top:6px; font-weight:bold; font-size:13px;">👑 タイトル：【${p12Titles.join("・")}】</div>`;
    }
    if (newlyProvenMlb) {
      resHtml += `<div style="background:#ebf8ff; border:1px solid #90cdf4; color:#2b6cb0; padding:6px 10px; border-radius:6px; margin-top:6px; font-size:12.5px;">🗽 <b>海外スカウト評価急上昇！</b>（海外移籍・ポスティング評価UP）</div>`;
    }
    const titleTxt = p12Titles.length > 0 ? ` / 👑<b>${p12Titles.join("・")}</b>` : "";
    const p12StatTxt = player.isPitcher
      ? `${p12Stats.g || 0}登板 ${p12Stats.w || 0}勝${p12Stats.l || 0}敗 ${p12Stats.sv || 0}S ${formatInnings(p12Stats.ipOuts || 0)}回 防御率${calcPitcherRates(p12Stats).era}`
      : `${p12Stats.g || 0}試合 ${p12Stats.ab || 0}打数${p12Stats.h || 0}安打 ${p12Stats.hr || 0}本 ${p12Stats.rbi || 0}打点 打率${calcRates(p12Stats).avg}`;
    const p12MlbTxt = newlyProvenMlb ? " / 🗽海外スカウト評価UP" : "";
    return `<span style="color: #0f766e; font-weight: bold;">🏆【${yearPlayed} WBSCプレミア12】 ${p12TeamName}最終結果: ${stageLabel}</span>（個人: ${p12StatTxt} / 報奨金 +${formatMoney(rewardBonus)}円${titleTxt}${p12MlbTxt} / 大会疲労により調子-1）<br>`;
  }

  // ② 2028, 2029, 2032, 2033... (year % 4 === 0 or 1)：🇯🇵 侍ジャパン強化試合（日本限定・秋・全3試合）
  if (player.leagueMode !== "NPB" || hcP12 !== "JP") return "";
  if (typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(player, yearPlayed).hasWBC) return "";
  const exSel = evaluateSamuraiExhibitionSelection(seasonStats, yearPlayed);
  if (!exSel.selected) return "";

  const seriesTheme = (yearPlayed % 2 === 0)
    ? "侍ジャパンシリーズ（vs 欧州代表・チェコ代表 3連戦）"
    : "侍ジャパン強化試合（vs 韓国・台湾・豪州 3連戦）";

  const exInviteHtml = `
    <div style="background:#2563eb; color:#fff; padding:10px 14px; border-radius:8px; margin-bottom:8px;">
      <div style="font-size:15px; font-weight:bold;">🇯🇵 ${yearPlayed} ${seriesTheme}</div>
    </div>
    <div style="font-size:13px; line-height:1.6; color:#1e293b;">
      <div style="background:#eff6ff; border-left:4px solid #3b82f6; padding:8px 10px; margin:6px 0;">
        <b>📌 選出枠:</b> ${exSel.reasonLabel}<br>
        <b>📊 ${exSel.seasonSummary}</b>
      </div>
      <span style="font-size:12px; color:#2f855a; font-weight:bold;">✨ 疲労リスクなし（活躍でWBC・プレミア12本戦の選出評価UP）</span>
    </div>
  `;

  const exChoice = await triggerEvent({
    title: `🇯🇵 ${yearPlayed} 侍ジャパン強化試合 招集`,
    html: exInviteHtml,
    wide: true,
    choices: [
      { label: "🇯🇵 出場する（3試合 / 疲労なし）", value: "JOIN" },
      { label: "🛡️ 辞退する", value: "DECLINE" }
    ]
  });

  if (exChoice !== "JOIN") {
    return `<span style="color: #64748b;">🛡️【侍ジャパン強化試合辞退】 オフの自主トレ・調整を優先し、秋季強化試合の招集を辞退しました。</span><br>`;
  }

  const exStats = createStatObject(player.isPitcher);
  const exOpps = (yearPlayed % 2 === 0)
    ? ["欧州代表", "欧州代表", "チェコ代表"]
    : ["韓国代表", "チャイニーズ・タイペイ", "オーストラリア"];
  const exLogs = [];
  let exWins = 0;
  let exLosses = 0;

  for (let i = 0; i < 3; i++) {
    const gRes = simulateOneTournamentGame(exStats, { allowDH: true, gameIndex: i + 1, isInternational: true, specialistRole: exSel.specialistRole || "" });
    const winProb = Math.min(0.88, Math.max(0.40, 0.66 + gRes.matchContrib));
    const won = Math.random() < winProb;
    if (won) exWins++;
    else exLosses++;
    exLogs.push(`第${i + 1}戦(vs${exOpps[i]}):${won ? "⚪勝" : "⚫負"}`);
  }

  let isGoodAppeal = false;
  if (player.isPitcher) {
    isGoodAppeal = (exStats.ipOuts >= 3 && (exStats.er || 0) <= 1) || (exStats.w || 0) >= 1 || (exStats.sv || 0) >= 1 || (exStats.hld || 0) >= 1 || (exStats.so || 0) >= 3;
  } else {
    isGoodAppeal = (exStats.h || 0) >= 2 || (exStats.hr || 0) >= 1 || (exStats.rbi || 0) >= 2 || (exStats.sb || 0) >= 1;
  }

  let newlyRegular = false;
  if (isGoodAppeal) {
    player.samuraiAppealCount = (player.samuraiAppealCount || 0) + 1;
    if (player.samuraiAppealCount >= 2 && !player.samuraiRegularBonus) {
      player.samuraiRegularBonus = true;
      newlyRegular = true;
    }
  }

  const exBonus = isGoodAppeal ? 350 : 200;
  const exFanGain = isGoodAppeal ? 6 : 3;
  player.funds = getFunds() + exBonus;
  player.fanSupport = Math.min(100, player.fanSupport + exFanGain);

  const exStageLabel = exWins >= 2 ? `${exWins}勝${exLosses}敗(勝ち越し)` : `${exWins}勝${exLosses}敗`;
  const exTitles = isGoodAppeal ? ["代表アピール成功"] : [];

  for (let k in exStats) {
    player.careerWBC[k] = (player.careerWBC[k] || 0) + (exStats[k] || 0);
  }
  player.wbcHistory.push({
    year: yearPlayed,
    age: player.age,
    tournamentName: "強化試合",
    stageLabel: exStageLabel,
    stats: { ...exStats },
    titles: exTitles
  });
  updateUI();

  const exStatTxt = player.isPitcher
    ? `${exStats.g || 0}登板 ${exStats.w || 0}勝${exStats.l || 0}敗 ${exStats.sv || 0}S ${formatInnings(exStats.ipOuts || 0)}回 防御率${calcPitcherRates(exStats).era}`
    : `${exStats.g || 0}試合 ${exStats.ab || 0}打数${exStats.h || 0}安打 ${exStats.hr || 0}本 ${exStats.rbi || 0}打点 打率${calcRates(exStats).avg}`;
  const exNoteTxt = newlyRegular
    ? " / ✨侍ジャパン常連評価獲得！"
    : (isGoodAppeal && !player.samuraiRegularBonus ? " / 📣代表アピール成功" : "");
  return `<span style="color: #2563eb; font-weight: bold;">🇯🇵【${yearPlayed} 侍ジャパン強化試合】 ${exStageLabel}</span>（個人: ${exStatTxt} / 出場手当 +${formatMoney(exBonus)}円${exNoteTxt}）<br>`;
}

/**
 * 称号・マイルストーンの達成状況を判定し、新規獲得時にログ出力を行う。
 * @param {object|null} seasonStats シーズン終了時の単年1軍成績スナップショット
 * @param {Array} seasonTitles シーズン獲得タイトル配列
 */
function checkMilestones(seasonStats = null, seasonTitles = []) {
  if (!Array.isArray(player.milestones)) player.milestones = [];
  if (Array.isArray(player.rareMilestones)) {
    player.rareMilestones.forEach(id => {
      if (id && !player.milestones.includes(id)) player.milestones.push(id);
    });
  }
  const officialSeasonTitles = Array.isArray(seasonTitles)
    ? seasonTitles.filter(t => typeof isOfficialSeasonTitleName === "function"
      ? isOfficialSeasonTitleName(t)
      : (t && typeof t.name === "string" && !t.name.includes("月間MVP") && !t.name.startsWith("兵役完了") && !t.name.startsWith("2軍")))
    : [];
  const bgHistCheck = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? amateur.backgroundHistory : "";
  const amaRecsCheck = Array.isArray(player.amateurRecords) ? player.amateurRecords : [];
  if (!player.hadIndieExperience && (
    player.leagueMode === "JP_INDIE" ||
    Boolean(player.indieOriginType) ||
    bgHistCheck.includes("独立") ||
    amaRecsCheck.some(r => (r.category || "").includes("独立") || (r.teamName || "").includes("独立") || (r.teamLabel || "").includes("独立")) ||
    (Array.isArray(player.history) && player.history.some(h => h.leagueMode === "JP_INDIE"))
  )) {
    player.hadIndieExperience = true;
  }
  if (!player.hadIkuseiExperience && (
    Boolean(player.wasDraftedIkusei) ||
    player.draftRank === "IKUSEI" ||
    (player.totalIkuseiYears || 0) > 0 ||
    (player.ikuseiYears || 0) > 0 ||
    Boolean(player.cuOfficialIkuseiStart) ||
    Boolean(player.isIkusei) ||
    (Array.isArray(player.history) && player.history.some(h => Boolean(h && h.isIkusei)))
  )) {
    player.hadIkuseiExperience = true;
  }

  if (typeof buildAsianCareerMilestoneContext === "function") {
    const asianCtx = buildAsianCareerMilestoneContext(player, seasonStats, officialSeasonTitles);
    if (asianCtx.byLeague.NPB.played1stTeam) player.hasPlayedNPB = true;
    if (asianCtx.byLeague.KBO.played1stTeam) player.hasPlayedKBO = true;
    if (asianCtx.byLeague.CPBL.played1stTeam) player.hasPlayedCPBL = true;
  }

  const isP = Boolean(player.isPitcher);
  const isNonTopLeagueNow = player.leagueMode === "JP_INDIE" || player.leagueMode === "NPB_FARM_EXP";
  const cur1Safe = (player._inOffseasonWrap || isNonTopLeagueNow) ? {} : (player.current1 || {});
  const combined = {
    g:   (player.career1?.g || 0)   + (cur1Safe.g || 0),
    h:   (player.career1?.h || 0)   + (cur1Safe.h || 0),
    double: (player.career1?.double || 0) + (cur1Safe.double || 0),
    hr:  (player.career1?.hr || 0)  + (cur1Safe.hr || 0),
    rbi: (player.career1?.rbi || 0) + (cur1Safe.rbi || 0),
    bb:  (player.career1?.bb || 0)  + (cur1Safe.bb || 0),
    sb:  (player.career1?.sb || 0)  + (cur1Safe.sb || 0),
    w:   (player.career1?.w || 0)   + (cur1Safe.w || 0),
    sv:  (player.career1?.sv || 0)  + (cur1Safe.sv || 0),
    hld: (player.career1?.hld || 0) + (cur1Safe.hld || 0),
    so:  (player.career1?.so || 0)  + (cur1Safe.so || 0),
    ipOuts: (player.career1?.ipOuts || 0) + (cur1Safe.ipOuts || 0),
    sho: (player.career1?.sho || 0) + (cur1Safe.sho || 0),
    noHitters:    (player.career1?.noHitters || 0)    + (cur1Safe.noHitters || 0),
    perfectGames: (player.career1?.perfectGames || 0) + (cur1Safe.perfectGames || 0),
    totalSalary:  player.totalSalary || 0,
    totalTitles:  player.totalTitles || 0
  };

  const newlyUnlocked = [];
  milestoneDefs.forEach(def => {
    if (def.role === "batter" && isP) return;
    if (def.role === "pitcher" && !isP) return;
    if (!player.milestones.includes(def.id) && def.check(combined, player, seasonStats, officialSeasonTitles)) {
      player.milestones.push(def.id);
      newlyUnlocked.push(def);
    }
  });

  const newlyUnlockedRare = [];
  if (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS)) {
    RARE_MILESTONE_DEFS.forEach(def => {
      if (def.role === "batter" && isP) return;
      if (def.role === "pitcher" && !isP) return;
      if (!player.milestones.includes(def.id) && def.check(combined, player, seasonStats, officialSeasonTitles)) {
        player.milestones.push(def.id);
        newlyUnlockedRare.push(def);
      }
    });
  }

  if (player.milestones.length > 0 && typeof unlockMilestonesInDex === "function") {
    unlockMilestonesInDex(player.milestones, player);
  }

  if (newlyUnlocked.length > 0) {
    let logHtml = `<div style="background: #fffaf0; color: #744210; padding: 10px; border-radius: 6px; margin: 8px 0; border-left: 4px solid #d69e2e;">`;
    newlyUnlocked.forEach(m => {
      logHtml += `<div><b>🎖️【称号獲得】${m.icon} ${m.name}</b> — ${m.desc}</div>`;
    });
    logHtml += `</div>`;
    const gameLogEl = document.getElementById("gameLog");
    if (gameLogEl) gameLogEl.innerHTML = logHtml + gameLogEl.innerHTML;
    const hasMeikyukai = newlyUnlocked.some(m => /2000本?安打|200勝|250セーブ|名球会/.test(`${m.name || ""} ${m.desc || ""}`));
    if (hasMeikyukai && typeof triggerCelebrationEffect === "function") {
      triggerCelebrationEffect("👑 名球会達成！", "gold");
    }
    const bigMilestoneRegex = /1000本?安打|1500本?安打|2000本?安打|2500本?安打|3000本?安打|200本塁打|300本塁打|400本塁打|500本塁打|600本塁打|100勝|150勝|200勝|250勝|300勝|150セーブ|200セーブ|250セーブ|300セーブ|400セーブ|2000奪三振|2500奪三振|3000奪三振|4000奪三振|2000投球回|3000投球回|名球会|ノーヒットノーラン|完全試合|三冠王|トリプルスリー/;
    const bigMilestones = [];
    const midMilestones = [];
    newlyUnlocked.forEach(m => {
      const mLabel = `${m.name || ""} ${m.desc || ""}`;
      const isBig = bigMilestoneRegex.test(mLabel);
      if (isBig) bigMilestones.push(m);
      else midMilestones.push(m);
      if (typeof recordSeasonHighlight === "function") {
        // タイトル・AS・海外移籍などの汎用バッジは個別に記録されるため、記録系マイルストーンを中心に今季ハイライトへ記録
        if (!/^(all_star|league_champ|japan_champ|ws_champ|kbo_champ|cpbl_champ|mlb_player)$/.test(m.id || "")) {
          recordSeasonHighlight(`通算・節目記録「${m.name}」を達成`, {
            priority: isBig ? "S" : "A",
            type: "record",
            dedupeKey: `milestone_${m.id || m.name}`
          });
        }
      }
    });
    if (bigMilestones.length > 0 && Array.isArray(player._pendingPlaySeasonAlerts) && typeof queuePlaySeasonAlert === "function") {
      const mText = bigMilestones.map(m => `${m.icon} ${m.name}：${m.desc}`).join("\n");
      queuePlaySeasonAlert("🎖️ 【歴史的大記録達成！】", `シーズン中に歴史的な大記録・マイルストーンを達成しました！\n\n${mText}`, "歴史に名を刻む！", { policyKey: "career_milestone_major", forceShow: true });
    } else if (midMilestones.length > 0 && typeof shouldToastInFastForward === "function" && shouldToastInFastForward("medium_milestone") && typeof pushGameToast === "function") {
      const midTxt = midMilestones.map(m => `${m.icon}${m.name}`).join("・");
      pushGameToast("🎖️ マイルストーン達成！", midTxt);
    }
  }

  if (newlyUnlockedRare.length > 0) {
    let rareLogHtml = `<div style="background: linear-gradient(135deg, #2e1065 0%, #7c2d12 100%); color: #fef3c7; padding: 11px 13px; border-radius: 8px; margin: 8px 0; border-left: 4px solid #f59e0b; box-shadow: 0 2px 8px rgba(180,83,9,0.25);">`;
    newlyUnlockedRare.forEach(m => {
      const tierBadge = m.tier === "mythic" ? "MYTHIC" : "RARE";
      rareLogHtml += `<div><b>🌟 レア称号獲得！[${tierBadge}] ${m.icon} ${m.name}</b> — ${m.desc}</div>`;
      if (typeof recordCareerHighlight === "function") {
        recordCareerHighlight(`🌟 レア称号『${m.name}』を獲得！（${m.desc}）`);
      }
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`レア称号『${m.name}』を獲得`, { priority: "S", type: "record", dedupeKey: `rare_${m.id || m.name}` });
      }
    });
    rareLogHtml += `</div>`;
    const gameLogEl = document.getElementById("gameLog");
    if (gameLogEl) gameLogEl.innerHTML = rareLogHtml + gameLogEl.innerHTML;
    if (typeof showRareMilestoneToast === "function") {
      showRareMilestoneToast(newlyUnlockedRare);
    }
    if (typeof triggerCelebrationEffect === "function") {
      const topRare = newlyUnlockedRare[0];
      triggerCelebrationEffect(`🌟 レア称号獲得！ ${topRare.icon} ${topRare.name}`, "gold");
    }
    if (Array.isArray(player._pendingPlaySeasonAlerts) && typeof queuePlaySeasonAlert === "function") {
      const rText = newlyUnlockedRare.map(m => `${m.icon} ${m.name} [${m.tier === "mythic" ? "MYTHIC" : "RARE"}]：${m.desc}`).join("\n");
      queuePlaySeasonAlert("🌟 【レア称号獲得！】", `極めて希少なレア称号を達成しました！\n\n${rText}`, "偉業を称える！", { policyKey: "career_milestone_major", forceShow: true });
    }
  }

  if (
    !player._inOffseasonWrap &&
    !player.isRetired &&
    ["NPB", "MLB", "KBO", "CPBL"].includes(player.leagueMode) &&
    typeof updateCareerMyRecords === "function"
  ) {
    const recRes = updateCareerMyRecords(player, { includeCurrent: true });
    if (recRes && Array.isArray(recRes.brokenList) && recRes.brokenList.length > 0) {
      const summaryTxt = recRes.brokenList
        .map(b => `${b.label} ${b.current.display}（旧:${b.prev.display}）`)
        .join(" / ");
      if (typeof recordSeasonHighlight === "function") {
        recordSeasonHighlight(`通算自己歴代レコード更新（${recRes.brokenList.map(b => b.label).slice(0, 2).join("・")}）`, {
          priority: "A",
          type: "record",
          dedupeKey: "career_my_record_break"
        });
      }
      if (typeof pushGameToast === "function") {
        pushGameToast("🏆 自己歴代レコード更新！", summaryTxt);
      }
      const recLogHtml = `<div style="background: #fffbeb; color: #78350f; padding: 10px; border-radius: 6px; margin: 8px 0; border: 1px solid #f59e0b; border-left: 4px solid #d97706;">` +
        recRes.brokenList.map(b => `<div><b>🏆【自己歴代レコード更新】${b.label}：${b.current.display}</b>（旧記録: ${b.prev.display} / ${b.prev.playerName}）</div>`).join("") +
        `</div>`;
      const gameLogEl = document.getElementById("gameLog");
      if (gameLogEl) gameLogEl.innerHTML = recLogHtml + gameLogEl.innerHTML;
    }
  }

  return { newlyUnlocked, newlyUnlockedRare };
}
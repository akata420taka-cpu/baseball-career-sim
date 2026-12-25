/**
 * 国籍×移籍イベント別 他リーグオファー確率の統一算出関数
 * （投手・野手のポジション補正は一切入れない）
 */
function calculateCrossLeagueOfferChance(p = player, targetLeague = "NPB", context = {}) {
  if (!p || !targetLeague) return 0;
  const eventType = context.eventType || "MINOR_FA";
  const fromLeague = context.fromLeague || p.leagueMode || "NPB";
  const month = typeof context.month === "number" ? context.month : estimateCurrentMonth(p);
  if (targetLeague === fromLeague && eventType !== "MAJOR_FA") return 0;

  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const homeLg = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(p) : "NPB";
  const hasPlayedHomeTarget = typeof hasPlayedHomeLeague === "function"
    ? hasPlayedHomeLeague(p, targetLeague)
    : (targetLeague === "NPB" ? Boolean(p.hasPlayedNPB) : (targetLeague === "KBO" ? Boolean(p.hasPlayedKBO) : Boolean(p.hasPlayedCPBL)));

  // ① 絶対禁止・期限ガード
  // 1. 母国ドラフト経由必須ガード（米独立LからのMLBマイナー契約買い取りを除く）
  if (targetLeague === homeLg && !hasPlayedHomeTarget && !(fromLeague === "US_INDIE" && targetLeague === "MLB" && eventType === "INDIE_MIDSEASON_BUYOUT")) return 0;
  // 2. 韓国兵役未了ガード
  if (hc === "KR" && p.militaryStatus === "PENDING" && targetLeague !== "KBO") return 0;
  // 3. MLB1年目・メジャー契約バイアウト禁止
  if (eventType === "BUYOUT" && fromLeague === "MLB") {
    if (p.mlbContractType === "MAJOR_GUARANTEED" || p.mlbContractType === "MAJOR" || p.mlbRosterStatus === "40MAN"
      || (p.mlbYearsCount || 1) <= 1 || (p.salary || 0) >= 20000) {
      return 0;
    }
  }
  // 4. シーズン途中獲得期限ガード
  if (eventType === "BUYOUT" || eventType === "MIDSEASON_DFA") {
    if (targetLeague === "NPB" && month > 7) return 0;
    if ((targetLeague === "CPBL" || targetLeague === "KBO") && month > 8) return 0;
  }
  if (eventType === "INDIE_MIDSEASON_BUYOUT") {
    if (targetLeague === "NPB" && month > 7) return 0;
    if ((targetLeague === "MLB" || targetLeague === "KBO" || targetLeague === "CPBL") && month > 8) return 0;
  }

  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const age = p.age || 25;

  // 独立リーグ固有イベント（INDIE_MIDSEASON_BUYOUT / INDIE_OFFSEASON_OFFER / TO_US_INDIE_INVITE）
  if (eventType === "TO_US_INDIE_INVITE") {
    if (hc === "KR" && p.militaryStatus === "PENDING") return 0;
    const isUsOrMlbInvite = hc === "US" || Boolean(p.hasPlayedMLB) || p.leagueMode === "MLB";
    const invAgeMult = age >= 37 ? 0.65 : 1.00;
    if (isUsOrMlbInvite) {
      const invHigh = 0.65 + Math.min(0.23, Math.max(0, ovr - 46) * 0.012);
      return Math.max(0.65, Math.min(0.88, invHigh * (age >= 37 ? 0.85 : 1.00)));
    }
    const invLow = 0.08 + Math.min(0.10, Math.max(0, ovr - 46) * 0.005);
    return Math.max(0.08, Math.min(0.18, invLow * invAgeMult));
  }

  if (eventType === "INDIE_MIDSEASON_BUYOUT" || eventType === "INDIE_OFFSEASON_OFFER") {
    const indOps = typeof context.indieOps === "number" ? context.indieOps : null;
    const indEra = typeof context.indieEra === "number" ? context.indieEra : null;
    const hasMajorOrNpb1st = Boolean(p.hasPlayedMLB && (p.career1?.g || 0) >= 1)
      || (hasPlayedHomeLeague(p, "NPB") && (p.career1?.g || 0) >= 30);
    const isUsIndieToMlb = fromLeague === "US_INDIE" && targetLeague === "MLB";
    const isPoorIndiePerf = p.isPitcher
      ? (indEra !== null && indEra > 3.80)
      : (indOps !== null && indOps < 0.780);
    if (!isUsIndieToMlb && isPoorIndiePerf && !hasMajorOrNpb1st) return 0;

    let indBase = 0;
    const ovrIndNorm = Math.max(0, Math.min(1, (ovr - 48) / 20));
    const isHomeIndTarget = targetLeague === homeLg && hasPlayedHomeTarget;
    if (fromLeague === "US_INDIE") {
      if (targetLeague === "MLB") {
        const isUsInd = hc === "US";
        const isGoodUsInd = p.isPitcher
          ? (indEra !== null && indEra <= 3.30)
          : (indOps !== null && indOps >= 0.820);
        const isAvgUsInd = !isGoodUsInd && (p.isPitcher
          ? (indEra !== null && indEra <= 4.30)
          : (indOps !== null && indOps >= 0.720));
        if (!isGoodUsInd && !isAvgUsInd) {
          return (isUsInd && hasMajorOrNpb1st && age <= 28) ? 0.04 : 0;
        }
        const tierAdj = context.indieLeagueTier === "3A" ? 0.04 : (context.indieLeagueTier === "2A" ? 0.01 : -0.04);
        let usIndProb = 0;
        if (isGoodUsInd) {
          usIndProb = Math.max(0.30, Math.min(0.42, 0.31 + ovrIndNorm * 0.07 + tierAdj));
        } else {
          usIndProb = Math.max(0.12, Math.min(0.20, 0.14 + ovrIndNorm * 0.04 + (tierAdj * 0.5)));
        }
        if (age >= 35) {
          usIndProb = isGoodUsInd ? usIndProb * Math.max(0.15, 0.35 - (age - 35) * 0.08) : 0;
        } else if (age === 34) {
          usIndProb *= 0.55;
        } else if (age >= 32) {
          usIndProb *= 0.75;
        }
        if (!isUsInd) usIndProb *= 0.70;
        return Math.max(0, Math.min(0.42, usIndProb));
      } else if (targetLeague === "NPB") {
        indBase = isHomeIndTarget ? (0.25 + ovrIndNorm * 0.25) : (0.10 + ovrIndNorm * 0.18);
      } else if (targetLeague === "KBO") {
        indBase = isHomeIndTarget ? (0.25 + ovrIndNorm * 0.25) : (0.18 + ovrIndNorm * 0.22);
      } else if (targetLeague === "CPBL") {
        indBase = isHomeIndTarget ? (0.35 + ovrIndNorm * 0.30) : (0.30 + ovrIndNorm * 0.28);
      }
    } else if (fromLeague === "JP_INDIE") {
      if (targetLeague === "NPB") {
        const isMidJp = eventType === "INDIE_MIDSEASON_BUYOUT";
        const lgLvlJp = context.indieLeagueLevel
          || (typeof getIndieTeamProfile === "function" && typeof getTeamInfo === "function"
            ? (getIndieTeamProfile((getTeamInfo(p.teamKey) || {}).name || "").leagueLevel || "MID")
            : "MID");
        const hasTitleJp = Boolean(context.hasIndieTitle || (context.indieTitlesCount || 0) > 0);
        const isDomJp = hasTitleJp || (p.isPitcher
          ? (indEra !== null && indEra <= 1.90)
          : (indOps !== null && indOps >= 0.950));
        const isGoodJp = !isDomJp && (p.isPitcher
          ? (indEra !== null && indEra <= 2.60)
          : (indOps !== null && indOps >= 0.850));

        let jpNpbProb = 0;
        if (lgLvlJp === "LOW") {
          if (isDomJp) {
            jpNpbProb = isMidJp ? (0.02 + ovrIndNorm * 0.02) : (0.03 + ovrIndNorm * 0.05);
          } else {
            jpNpbProb = isMidJp ? 0 : (isPoorIndiePerf ? 0 : (0.005 + ovrIndNorm * 0.015));
          }
        } else {
          if (isDomJp) {
            jpNpbProb = isMidJp ? (0.08 + ovrIndNorm * 0.06) : (0.16 + ovrIndNorm * 0.10);
          } else if (isGoodJp) {
            jpNpbProb = isMidJp ? (0.03 + ovrIndNorm * 0.03) : (0.08 + ovrIndNorm * 0.06);
          } else if (!isPoorIndiePerf) {
            jpNpbProb = isMidJp ? (ovrIndNorm * 0.02) : (0.02 + ovrIndNorm * 0.04);
          } else {
            jpNpbProb = (hasMajorOrNpb1st && !isMidJp) ? 0.005 : 0;
          }
        }

        let jpAgeMult = 1.0;
        if (age === 30) jpAgeMult = 0.80;
        else if (age === 31) jpAgeMult = 0.62;
        else if (age === 32) jpAgeMult = 0.45;
        else if (age >= 33) {
          jpAgeMult = isDomJp ? Math.max(0.10, 0.35 - (age - 33) * 0.12) : Math.max(0, 0.02 - (age - 33) * 0.01);
        }
        const stayYrJp = Math.max(1, p.indieYearsInRow || 1);
        const jpStayMult = stayYrJp === 1 ? 1.0 : (stayYrJp === 2 ? 0.78 : 0.48);
        jpNpbProb = jpNpbProb * jpAgeMult * jpStayMult;
        if (age >= 33 && !isDomJp) jpNpbProb = Math.min(0.01, jpNpbProb);
        return Math.max(0, Math.min(isMidJp ? 0.18 : 0.35, jpNpbProb));
      } else if (targetLeague === "KBO") {
        const isAsiaSlot = hc === "JP" || hc === "TW";
        indBase = (isHomeIndTarget || isAsiaSlot) ? (0.05 + ovrIndNorm * 0.13) : (0.03 + ovrIndNorm * 0.09);
      } else if (targetLeague === "CPBL") {
        indBase = 0.12 + ovrIndNorm * 0.18;
      } else if (targetLeague === "MLB") {
        indBase = (age <= 24 && ovr >= 62) ? (0.02 + Math.min(0.04, (ovr - 62) * 0.005)) : 0;
      }
    } else if (fromLeague === "KR_INDIE") {
      if (targetLeague === "KBO") {
        indBase = isHomeIndTarget ? (0.12 + ovrIndNorm * 0.20) : 0;
      } else if (targetLeague === "CPBL") {
        indBase = 0.08 + ovrIndNorm * 0.14;
      } else if (targetLeague === "NPB") {
        indBase = (hasPlayedHomeTarget || typeof isForeignPlayerInLeague !== "function" || isForeignPlayerInLeague(p, "NPB"))
          ? (0.02 + ovrIndNorm * 0.08)
          : 0;
      } else if (targetLeague === "MLB") {
        indBase = (age <= 23 && ovr >= 62) ? (0.01 + Math.min(0.02, (ovr - 62) * 0.004)) : 0;
      }
    }
    if (indBase <= 0) return 0;

    // 4つの独立リーグ特有補正係数
    let indiePerfMult = 0.95;
    if (p.isPitcher && indEra !== null) {
      indiePerfMult = indEra <= 2.20 ? 1.25 : (indEra <= 3.00 ? 0.95 : 0.35);
    } else if (!p.isPitcher && indOps !== null) {
      indiePerfMult = indOps >= 0.950 ? 1.25 : (indOps >= 0.850 ? 0.95 : 0.35);
    }

    const hasAnyProExp = Boolean(p.hasPlayedMLB || p.hasPlayedNPB || p.hasPlayedKBO || p.hasPlayedCPBL || (p.proYear || 0) > 0);
    const hasMajorOrNpbKboMain = Boolean(p.hasPlayedMLB && (p.career1?.g || 0) >= 1)
      || ((p.hasPlayedNPB || p.hasPlayedKBO) && (p.career1?.g || 0) >= 50);
    const proPedigreeMult = hasMajorOrNpbKboMain ? 1.30 : (hasAnyProExp ? 1.00 : 0.65);

    const stayYr = Math.max(1, p.indieYearsInRow || 1);
    const indieStayMult = stayYr === 1 ? 1.00 : (stayYr === 2 ? 0.70 : (stayYr === 3 ? 0.35 : 0.12));

    let indAgeMult = 1.00;
    if (age <= 27) indAgeMult = 1.00;
    else if (age <= 30) indAgeMult = 0.82;
    else if (age <= 33) indAgeMult = 0.48;
    else if (age <= 35) indAgeMult = 0.20;
    else indAgeMult = 0.05 + (hasMajorOrNpbKboMain ? 0.10 : 0);

    const midBuyoutMult = eventType === "INDIE_MIDSEASON_BUYOUT" ? 0.75 : 1.00;
    let indFinal = indBase * indiePerfMult * proPedigreeMult * indieStayMult * indAgeMult * midBuyoutMult;
    if (isPoorIndiePerf && hasMajorOrNpb1st) indFinal = Math.min(0.05, indFinal);
    const maxCapInd = targetLeague === "MLB" ? 0.25 : 0.95;
    return Math.max(0, Math.min(maxCapInd, indFinal));
  }

  // 5. 格上リーグへの戦力外ステップアップ禁止
  const leagueRank = { MLB: 4, NPB: 3, KBO: 2, CPBL: 1, US_INDIE: 0, JP_INDIE: 0, KR_INDIE: 0, INDIE: 0 };
  const fromRank = leagueRank[fromLeague] ?? 0;
  const targetRank = leagueRank[targetLeague] ?? 0;
  const isYouthStepUpException = eventType === "RELEASE" && targetRank > fromRank
    && age <= 23 && ovr >= 58 && (targetLeague === "MLB" || targetLeague === "NPB");
  if (eventType === "RELEASE" && targetRank > fromRank && !isYouthStepUpException) {
    return 0;
  }

  // ② イベント種別 × リーグ間のベース確率（ポジション補正なし）
  const isHomeTarget = targetLeague === homeLg && hasPlayedHomeTarget;
  const isAsianCountry = hc === "JP" || hc === "KR" || hc === "TW";
  const ovrNorm = Math.max(0, Math.min(1, (ovr - 48) / 24));
  let baseProb = 0;

  const vetPedC = getTopLeagueVeteranPedigree(p);
  const mlbLegC = vetPedC.mlbLegacy || getMlbVeteranLegacyTier(p);
  if (eventType === "BUYOUT") {
    if (isHomeTarget) {
      baseProb = 0.15 + ovrNorm * 0.05;
    } else if (isAsianCountry) {
      baseProb = 0.10 + ovrNorm * 0.06;
    } else if (targetLeague === "NPB") {
      baseProb = 0.10 + ovrNorm * 0.08;
    } else if (targetLeague === "KBO") {
      baseProb = 0.12 + ovrNorm * 0.08;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.13 + ovrNorm * 0.07;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, 0.20);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.18);
    }
  } else if (eventType === "MIDSEASON_DFA") {
    if (isHomeTarget) {
      baseProb = 0.55 + ovrNorm * 0.30;
    } else if (targetLeague === "NPB") {
      baseProb = 0.25 + ovrNorm * 0.25;
    } else if (targetLeague === "KBO") {
      baseProb = 0.30 + ovrNorm * 0.25;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.35 + ovrNorm * 0.25;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, 0.86);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.68);
    }
  } else if (eventType === "MINOR_FA") {
    if (isHomeTarget) {
      baseProb = 0.65 + ovrNorm * 0.25;
    } else if (isAsianCountry) {
      baseProb = 0.16 + ovrNorm * 0.20;
    } else if (targetLeague === "NPB") {
      baseProb = ovr >= 58 ? (0.14 + ovrNorm * 0.18) : 0.06;
    } else if (targetLeague === "KBO") {
      baseProb = 0.18 + ovrNorm * 0.22;
    } else if (targetLeague === "CPBL") {
      baseProb = 0.24 + ovrNorm * 0.24;
    }
    if (fromLeague === "MLB" && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL")) {
      if (mlbLegC.isLegend) baseProb = Math.max(baseProb, targetLeague === "NPB" ? 0.85 : 0.78);
      else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.62);
    }
  } else if (eventType === "RELEASE") {
    const has1stExp = (p.career1?.g || 0) >= 20 || (p.current1?.g || 0) >= 10 || (p.career1?.ipOuts || 0) >= 60;
    const isForeignOrigin = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, fromLeague);
    if (fromLeague === "NPB") {
      if (isHomeTarget && (hc === "KR" || hc === "TW")) {
        baseProb = 0.60 + ovrNorm * 0.25;
      } else if (has1stExp && ovr >= 54) {
        if (isForeignOrigin) {
          baseProb = targetLeague === "KBO" ? (0.25 + ovrNorm * 0.25) : (targetLeague === "CPBL" ? (0.35 + ovrNorm * 0.25) : (0.05 + ovrNorm * 0.10));
        } else {
          baseProb = targetLeague === "KBO" ? (0.22 + ovrNorm * 0.23) : (targetLeague === "CPBL" ? (0.30 + ovrNorm * 0.25) : (ovrNorm * 0.06));
        }
      } else {
        baseProb = targetLeague === "KBO" ? (ovrNorm * 0.10) : (targetLeague === "CPBL" ? (0.08 + ovrNorm * 0.14) : 0);
      }
    } else if (fromLeague === "MLB") {
      if (isHomeTarget) {
        baseProb = 0.65 + ovrNorm * 0.25;
      } else if (targetLeague === "NPB") {
        baseProb = mlbLegC.isLegend ? 0.85 : (mlbLegC.isProven ? 0.66 : (ovr >= 58 ? (0.14 + ovrNorm * 0.18) : 0.05));
      } else if (targetLeague === "KBO") {
        baseProb = mlbLegC.isLegend ? 0.80 : (mlbLegC.isProven ? 0.60 : (0.18 + ovrNorm * 0.20));
      } else if (targetLeague === "CPBL") {
        baseProb = mlbLegC.isLegend ? 0.76 : (mlbLegC.isProven ? 0.58 : (0.24 + ovrNorm * 0.22));
      }
    } else if (fromLeague === "KBO") {
      if (targetLeague === "NPB") {
        if (typeof evaluateLowerLeagueReleaseNpbOffer === "function") {
          return evaluateLowerLeagueReleaseNpbOffer(p, "KBO", { isSlotOrAgeCut: age >= 28 }).totalProb;
        }
        baseProb = hasPlayedHomeTarget ? (0.12 + ovrNorm * 0.12) : 0;
      } else if (targetLeague === "CPBL") {
        baseProb = 0.25 + ovrNorm * 0.25;
      } else {
        baseProb = isYouthStepUpException ? 0.08 : 0;
      }
    } else if (fromLeague === "CPBL") {
      if (targetLeague === "NPB") {
        if (typeof evaluateLowerLeagueReleaseNpbOffer === "function") {
          return evaluateLowerLeagueReleaseNpbOffer(p, "CPBL", { isSlotOrAgeCut: age >= 28 }).totalProb;
        }
        baseProb = hasPlayedHomeTarget ? (0.08 + ovrNorm * 0.10) : 0;
      } else if (targetLeague === "KBO" && hasPlayedHomeTarget) {
        baseProb = 0.10 + ovrNorm * 0.15;
      } else {
        baseProb = isYouthStepUpException ? 0.08 : 0;
      }
    } else {
      baseProb = isYouthStepUpException ? 0.08 : 0.15;
    }
  } else if (eventType === "MAJOR_FA" || eventType === "POSTING") {
    if (fromLeague === "MLB") {
      baseProb = targetLeague === "NPB" ? (0.45 + ovrNorm * 0.30) : (targetLeague === "KBO" ? (0.50 + ovrNorm * 0.28) : (0.60 + ovrNorm * 0.25));
      if (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL") {
        if (mlbLegC.isLegend) baseProb = Math.max(baseProb, targetLeague === "NPB" ? 0.92 : (targetLeague === "KBO" ? 0.86 : 0.84));
        else if (mlbLegC.isProven) baseProb = Math.max(baseProb, 0.74);
      }
      if (isHomeTarget) baseProb += 0.20;
    } else if (fromLeague === "NPB" && targetLeague === "MLB") {
      baseProb = ovr >= 66 ? (0.65 + ovrNorm * 0.30) : (0.20 + ovrNorm * 0.25);
    } else if (fromLeague === "KBO") {
      baseProb = targetLeague === "MLB" ? (ovr >= 68 ? (0.35 + ovrNorm * 0.40) : 0.15) : (targetLeague === "NPB" ? (0.30 + ovrNorm * 0.30) : 0.20);
    } else if (fromLeague === "CPBL") {
      baseProb = targetLeague === "NPB" ? (0.25 + ovrNorm * 0.30) : (targetLeague === "KBO" ? (0.30 + ovrNorm * 0.25) : (0.15 + ovrNorm * 0.25));
    }
  }

  if (baseProb <= 0) return 0;

  // ③ 共通補正係数（枠・年齢・直近成績・連続戦力外ペナルティ）
  let slotMult = 1.00;
  if (targetLeague === "NPB" && (hc === "JP" || p.studyAbroadLocalLeague === "NPB")) {
    slotMult = 1.20;
  } else if (targetLeague === "KBO" && (hc === "JP" || hc === "TW")) {
    slotMult = 0.85;
  } else if (isHomeTarget) {
    slotMult = 1.25;
  }

  const isForeignSlotTarget = targetLeague !== homeLg && !(targetLeague === "NPB" && p.studyAbroadLocalLeague === "NPB");
  const hasRecentTitle = (p.mlbTitlesCount || 0) > 0 || (p.totalTitles || 0) > 0;
  let ageMult = 1.00;
  if (mlbLegC.isLegend || (vetPedC.isTopLeagueLegendTier && (targetLeague === "NPB" || targetLeague === "KBO" || targetLeague === "CPBL"))) {
    if (isForeignSlotTarget) {
      if (age <= 33) ageMult = 1.00;
      else if (age <= 35) ageMult = 0.96;
      else if (age <= 37) ageMult = 0.90;
      else if (age === 38) ageMult = 0.80;
      else ageMult = 0.45;
    } else {
      if (age <= 35) ageMult = 1.00;
      else if (age <= 37) ageMult = 0.92;
      else if (age === 38) ageMult = 0.82;
      else ageMult = 0.50;
    }
  } else if (mlbLegC.isProven || vetPedC.hasEliteTopLeaguePedigree) {
    if (isForeignSlotTarget) {
      if (age <= 33) ageMult = 0.96;
      else if (age <= 35) ageMult = 0.86;
      else if (age <= 37) ageMult = 0.72;
      else if (age === 38) ageMult = 0.54;
      else ageMult = 0.22;
    } else {
      if (age <= 35) ageMult = 0.96;
      else if (age <= 37) ageMult = 0.80;
      else if (age === 38) ageMult = 0.62;
      else ageMult = 0.32;
    }
  } else if (isForeignSlotTarget) {
    if (age <= 31) ageMult = 1.00;
    else if (age <= 33) ageMult = 0.82;
    else if (age <= 35) ageMult = 0.50;
    else if (age <= 37) ageMult = 0.20;
    else ageMult = 0.05 + (hasRecentTitle ? 0.15 : 0);
  } else {
    if (age <= 33) ageMult = 1.00;
    else if (age <= 35) ageMult = 0.75;
    else if (age <= 37) ageMult = 0.45;
    else ageMult = 0.20 + (hasRecentTitle ? 0.15 : 0);
  }

  // 直近成績補正（ポジション間の優劣なし）
  let perfMult = 1.00;
  const c1 = p.current1 || {};
  const c2 = p.current2 || {};
  if (p.isPitcher) {
    const era1 = parseFloat(calcPitcherRates(c1).era);
    const era2 = parseFloat(calcPitcherRates(c2).era);
    if ((c1.ipOuts || 0) >= 30 && !isNaN(era1) && era1 <= 3.20) perfMult = 1.25;
    else if ((c1.ipOuts || 0) === 0 && (c2.ipOuts || 0) >= 24 && !isNaN(era2) && era2 > 4.80) perfMult = 0.22;
  } else {
    const ops1 = parseFloat(calcRates(c1).ops) || 0;
    const ops2 = parseFloat(calcRates(c2).ops) || 0;
    if ((c1.ab || 0) >= 40 && ops1 >= 0.800) perfMult = 1.25;
    else if ((c1.ab || 0) === 0 && (c2.ab || 0) >= 30 && ops2 < 0.650) perfMult = 0.22;
  }
  if ((mlbLegC.isLegend || vetPedC.isTopLeagueLegendTier) && age <= 38) {
    perfMult = Math.max(0.90, perfMult);
  } else if ((mlbLegC.isProven || vetPedC.hasEliteTopLeaguePedigree) && age <= 38) {
    perfMult = Math.max(0.76, perfMult);
  }

  // 連続戦力外（たらい回し）ペナルティ
  const curYr = p.calendarYear || 2026;
  const relCnt = Array.isArray(p.recentReleaseYears)
    ? p.recentReleaseYears.filter(y => y >= curYr - 3).length
    : 0;
  let releaseMult = relCnt === 0 ? 1.00 : (relCnt === 1 ? 0.65 : (relCnt === 2 ? 0.28 : 0.08));
  if ((mlbLegC.isLegend || mlbLegC.isProven) && age <= 38 && relCnt === 1) {
    releaseMult = Math.max(mlbLegC.isLegend ? 0.92 : 0.84, releaseMult);
  }

  let finalProb = baseProb * slotMult * ageMult * perfMult * releaseMult;
  if (mlbLegC.isThin && !vetPedC.hasStrongNpbPedigree && isForeignSlotTarget && age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
    finalProb = Math.min(age >= 36 ? 0.18 : 0.28, finalProb);
  }
  if (isYouthStepUpException) finalProb = Math.min(0.08, finalProb);
  if (eventType === "BUYOUT") return Math.max(0, Math.min(0.20, finalProb));
  return Math.max(0, Math.min(0.98, finalProb));
}

/**
 * 国籍と元々所属していたリーグに応じた「オファー探索・オファー到着」文言コンテキストを返す
 */
function getOfferWordingContext(p = player, targetLeague = "NPB") {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const homeLg = typeof getHomeLeagueMode === "function" ? getHomeLeagueMode(p) : "NPB";
  const originLg = getOriginLeagueMode(p);
  const hist = Array.isArray(p?.history) ? p.history : [];
  const hasPlayedTarget = targetLeague === "NPB"
    ? (typeof hasNpbDraftOrPlayHistory === "function" ? hasNpbDraftOrPlayHistory(p) : Boolean(p?.hasPlayedNPB))
    : (targetLeague === "KBO"
      ? (Boolean(p?.hasPlayedKBO) || hist.some(h => h && h.leagueMode === "KBO"))
      : (targetLeague === "CPBL"
        ? (Boolean(p?.hasPlayedCPBL) || hist.some(h => h && h.leagueMode === "CPBL"))
        : (Boolean(p?.hasPlayedMLB) || hist.some(h => h && h.leagueMode === "MLB"))));

  const isForeignSlot = typeof isForeignPlayerInLeague === "function"
    ? isForeignPlayerInLeague({ ...p, leagueMode: targetLeague }, targetLeague)
    : (targetLeague !== homeLg);

  const lgMeta = {
    NPB: { flag: "🇯🇵", name: "日本球界（NPB）", short: "NPB" },
    MLB: { flag: "🇺🇸", name: "MLB（メジャー）", short: "MLB" },
    KBO: { flag: "🇰🇷", name: "韓国球界（KBO）", short: "KBO" },
    CPBL: { flag: "🇹🇼", name: "台湾球界（CPBL）", short: "CPBL" }
  };
  const meta = lgMeta[targetLeague] || { flag: "🌏", name: targetLeague, short: targetLeague };
  const isHomeTarget = targetLeague === homeLg;
  const isOriginTarget = targetLeague === originLg;

  let searchBtnLabel = "";
  let offerTitle = "";
  let offerArriveText = "";

  if (isHomeTarget) {
    if (hasPlayedTarget) {
      searchBtnLabel = `${meta.flag} 母国・${meta.name}への復帰オファーを探す`;
      offerTitle = `${meta.flag} 【${meta.short} 母国復帰オファー】`;
      offerArriveText = `母国・${meta.name}から復帰オファーが届きました！`;
    } else {
      searchBtnLabel = `${meta.flag} 母国・${meta.name}への入団ルートを探す`;
      offerTitle = `${meta.flag} 【${meta.short} 帰国・入団オファー】`;
      offerArriveText = `母国・${meta.name}への入団ルート・獲得打診が届きました！`;
    }
  } else if (targetLeague === "MLB" && p && p.leagueMode === "MLB") {
    searchBtnLabel = "🗽 MLB他球団からの獲得オファーを探す";
    offerTitle = "🗽 【MLB 獲得オファー】";
    offerArriveText = "MLBでの実績が評価され、MLB球団から獲得オファーが届きました！";
  } else if (isOriginTarget || hasPlayedTarget) {
    const slotTag = isForeignSlot ? "（外国人枠）" : "";
    searchBtnLabel = `${meta.flag} 元所属リーグ・${meta.short}${slotTag}への復帰オファーを探す`;
    offerTitle = `${meta.flag} 【${meta.short}古巣リーグ復帰${slotTag}】`;
    offerArriveText = `かつて所属していた${meta.name}から${isForeignSlot ? "外国人枠での" : ""}復帰オファーが届きました！`;
  } else if (targetLeague === "MLB") {
    searchBtnLabel = `🗽 ${originLg}からMLBへの移籍オファーを探す`;
    offerTitle = `🗽 【MLB 獲得オファー】`;
    offerArriveText = `${originLg}等での実績が評価され、MLB球団から獲得オファーが届きました！`;
  } else {
    const slotLabel = (targetLeague === "KBO" && (hc === "JP" || hc === "TW")) ? "アジアクォーター／外国人枠" : "外国人枠（助っ人）";
    searchBtnLabel = `${meta.flag} ${meta.name}への助っ人移籍オファーを探す`;
    offerTitle = `${meta.flag} 【${meta.short} 助っ人外国人オファー】`;
    offerArriveText = `${meta.name}から${slotLabel}としての獲得オファーが届きました！`;
  }

  return {
    hc,
    homeLg,
    originLg,
    hasPlayedTarget,
    isHomeTarget,
    isOriginTarget,
    isForeignSlot,
    searchBtnLabel,
    offerTitle,
    offerArriveText
  };
}

function getCrossLeagueOfferReasonText(p = player, targetLeague = "NPB", context = {}) {
  const eventType = context.eventType || "MINOR_FA";
  const fromLeague = context.fromLeague || p.leagueMode || "MLB";
  const ctxW = getOfferWordingContext(p, targetLeague);

  if (eventType === "MIDSEASON_DFA") {
    if (ctxW.isHomeTarget) {
      return `💬「${fromLeague}でDFAとなった直後、母国${targetLeague}球団が期限前の緊急復帰オファーを打診」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「${fromLeague}でDFAとなった直後、元所属リーグ${targetLeague}球団が外国人枠での緊急復帰を打診」`;
    }
    return `💬「${fromLeague}でDFAとなった直後、${targetLeague}球団が期限前の緊急助っ人として獲得を打診」`;
  }
  if (eventType === "BUYOUT") {
    if (ctxW.isHomeTarget) {
      return `💬「マイナー（3A）での好成績が評価され、母国${targetLeague}球団がバイアウトで復帰オファー」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「マイナー（3A）での好成績を受け、元所属${targetLeague}球団がバイアウトで再獲得をオファー」`;
    }
    return `💬「マイナー（3A）での好成績が評価され、${targetLeague}球団が契約買い取り（バイアウト）で途中獲得をオファー」`;
  }
  if (eventType === "RELEASE") {
    const slotNote = (targetLeague === "KBO" && (ctxW.hc === "JP" || ctxW.hc === "TW")) ? "アジアクォーター枠での" : (ctxW.isForeignSlot ? "外国人枠での" : "");
    if (ctxW.isHomeTarget) {
      return `💬「${fromLeague}戦力外を受け、母国${targetLeague}球団が復帰オファーを打診」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「${fromLeague}戦力外を受け、元所属リーグ${targetLeague}球団が${slotNote}再獲得を打診」`;
    }
    return `💬「${fromLeague}戦力外を受け、${targetLeague}球団が${slotNote}獲得を打診」`;
  }
  if (eventType === "MINOR_FA") {
    if (ctxW.isHomeTarget) {
      return `💬「マイナーFAとなったタイミングで、母国${targetLeague}の古巣・他球団から復帰オファーが到着」`;
    }
    if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
      return `💬「マイナーFAとなったタイミングで、かつて所属した${targetLeague}球団から再獲得オファーが到着」`;
    }
    return `💬「マイナーFAとなったタイミングで、${targetLeague}球団から助っ人獲得オファーが到着」`;
  }
  if (ctxW.isHomeTarget) {
    return `💬「${fromLeague}での実績を受け、母国${targetLeague}球団から復帰オファーが到着」`;
  }
  if (ctxW.isOriginTarget || ctxW.hasPlayedTarget) {
    return `💬「${fromLeague}での実績を受け、元所属リーグ${targetLeague}球団から再獲得オファーが到着」`;
  }
  return `💬「${fromLeague}での実績を受け、${targetLeague}球団から正式オファーが到着」`;
}

/**
 * 統合オファーボード（パターン1：サマリー比較＋「← 統合ボードに戻る」付き詳細画面）
 * @param {object} config { title, text, directActionsTop, groups, directActionsBottom }
 */
async function openUnifiedOfferBoard(config = {}) {
  const {
    title = "📋 【統合オファーボード】移籍・進路比較",
    text = "",
    directActionsTop = [],
    groups = [],
    directActionsBottom = [],
    enableAuction = true
  } = config;

  // Ver 4.26: 日米韓台「一斉入札オークション（3秒決着＋🔥もう一声煽る）」自動発動
  const validGroupsInit = Array.isArray(groups) ? groups.filter(g => g && Array.isArray(g.offers) && g.offers.length > 0) : [];
  const _auctionDevEnabled = typeof isDevPreviewUnlocked === "function" && isDevPreviewUnlocked();
  if (_auctionDevEnabled && enableAuction && typeof showGlobalAuctionModal === "function" && validGroupsInit.length >= 2) {
    const parseSalFromText = (str) => {
      const s = String(str || "");
      const oku = s.match(/(\d+)億(?:(\d+)万)?/);
      if (oku) return Number(oku[1]) * 10000 + (oku[2] ? Number(oku[2]) : 0);
      const man = s.match(/(\d[\d,]*)万/);
      if (man) return Number(man[1].replace(/,/g, ""));
      return 0;
    };
    const parseYrsFromText = (str) => {
      const m = String(str || "").match(/(\d+)年契約|(\d+)年総額/);
      return m ? Math.max(1, Number(m[1] || m[2] || 1)) : 1;
    };
    const detectLeague = (grp, off) => {
      const src = `${grp.summaryLabel || ""} ${grp.detailTitle || ""} ${off.label || ""}`;
      if (/MLB|メジャー|🗽/.test(src)) return "MLB";
      if (/KBO|韓国|🇰🇷/.test(src)) return "KBO";
      if (/CPBL|台湾|🇹🇼/.test(src)) return "CPBL";
      return "NPB";
    };
    const extractTeamName = (off, lg) => {
      const v = off && off.value && typeof off.value === "object" ? off.value : {};
      if (v.teamName) return v.teamName;
      if (v.offer && v.offer.teamName) return v.offer.teamName;
      if (v.displayTeamName) return v.displayTeamName;
      const lbl = String(off.label || "").replace(/^[🗽🇯🇵🇰🇷🇹🇼🇺🇸🔥⚡🤝✈️🌟👑🌎📋\s]+/, "");
      const m = lbl.match(/(?:【[^】]+】\s*)?([^\s（(【｜|]+)/);
      return (m && m[1]) ? m[1] : `${lg}代表球団`;
    };

    const auctionCands = [];

    // ① 残留／宣言残留枠（directActionsTop から自動抽出して先頭1マスへ配置）
    const stayAction = Array.isArray(directActionsTop)
      ? directActionsTop.find(a => a && /残留|再契約/.test(String(a.label || "")))
      : null;
    if (stayAction) {
      const curLgStay = (typeof player !== "undefined" && player && player.leagueMode) ? player.leagueMode : "NPB";
      const curTeamDispStay = (typeof getTeamDisplayName === "function" && player && player.teamKey)
        ? getTeamDisplayName(player.teamKey)
        : "現球団";
      const staySalParsed = parseSalFromText(stayAction.label) || (player && player.salary) || 5000;
      const stayYrsParsed = parseYrsFromText(stayAction.label) || 1;
      auctionCands.push({
        id: "stay_slot",
        league: curLgStay,
        teamName: `${curTeamDispStay}（残留）`,
        salary: staySalParsed,
        years: stayYrsParsed,
        roleNote: "現球団への残留・再契約",
        extraPerk: "🏠 現球団の誠意ある残留提示",
        isStay: true,
        rawOffer: stayAction
      });
    }

    // ② MLB他球団（最大5マス）・日本（NPB）・韓国（KBO）・台湾（CPBL）を実際の球団数に応じて動的展開
    const mlbSlots = [];
    const npbSlots = [];
    const kboSlots = [];
    const cpblSlots = [];

    validGroupsInit.forEach((grp, gIdx) => {
      const offersArr = Array.isArray(grp.offers) ? grp.offers : [];
      if (offersArr.length === 0) return;
      const firstLg = detectLeague(grp, offersArr[0]);
      const takeCount = firstLg === "MLB" ? 5 : (firstLg === "NPB" && (player && player.leagueMode === "NPB") ? 2 : 1);
      offersArr.slice(0, takeCount).forEach((off, oIdx) => {
        const lg = detectLeague(grp, off);
        const v = off.value && typeof off.value === "object" ? off.value : {};
        const inner = (v.offer && typeof v.offer === "object")
          ? v.offer
          : ((v.mlbOffer && typeof v.mlbOffer === "object")
            ? v.mlbOffer
            : ((v.prebuiltOffer && typeof v.prebuiltOffer === "object") ? v.prebuiltOffer : v));
        const sal = Number(inner.annualSalary || inner.salary || inner.majorSalary || parseSalFromText(off.label) || 5000);
        const yrs = Number(inner.years || inner.displayYears || parseYrsFromText(off.label) || 1);
        const wbBonus = typeof getReverseImportWarpBonus === "function" ? getReverseImportWarpBonus(player, lg) : null;
        const perkTxt = (wbBonus && wbBonus.applied) ? wbBonus.note : (inner.promisedRole ? `主力確約（${inner.promisedRole}）` : "");
        const candObj = {
          id: `grp_${gIdx}_${oIdx}`,
          league: lg,
          teamName: extractTeamName(off, lg),
          salary: sal,
          years: yrs,
          roleNote: String(off.label || "").slice(0, 48),
          extraPerk: perkTxt,
          rawOffer: off
        };
        if (lg === "MLB") mlbSlots.push(candObj);
        else if (lg === "NPB") npbSlots.push(candObj);
        else if (lg === "KBO") kboSlots.push(candObj);
        else cpblSlots.push(candObj);
      });
    });

    // 並び順：残留(0-1) → MLB他球団(最大5) → 日本(NPB) → 韓国(KBO) → 台湾(CPBL)（最大8〜9マスを球団数に応じて動的表示）
    auctionCands.push(...mlbSlots.slice(0, 5), ...npbSlots.slice(0, 2), ...kboSlots.slice(0, 1), ...cpblSlots.slice(0, 1));
    const finalCands = auctionCands.slice(0, 9);

    const distinctLeagues = new Set(finalCands.map(c => c.league));
    if (finalCands.length >= 2 && (distinctLeagues.size >= 2 || mlbSlots.length >= 2)) {
      const aucRes = await showGlobalAuctionModal({
        title: `🌎 【日米韓台 一斉入札オークション】全${finalCands.length}枠の大争奪戦！`,
        subtitle: "残留・MLB他球団・日本・韓国・台湾が一画面で3秒間競り合います（球団数に応じて自動レイアウト）",
        mode: "GLOBAL",
        allowFallbackBoard: true,
        candidates: finalCands
      });
      if (aucRes && !aucRes.fallbackBoard && aucRes.chosen && aucRes.chosen.raw) {
        const pickedOff = aucRes.chosen.raw;
        const val = pickedOff.value;
        // 吊り上げ結果を元オファーへ安全に反映
        if (val && typeof val === "object") {
          const targetObj = (val.offer && typeof val.offer === "object")
            ? val.offer
            : ((val.mlbOffer && typeof val.mlbOffer === "object")
              ? val.mlbOffer
              : ((val.prebuiltOffer && typeof val.prebuiltOffer === "object") ? val.prebuiltOffer : val));
          if (typeof targetObj.salary === "number" && aucRes.finalSalary > targetObj.salary) {
            targetObj.salary = aucRes.finalSalary;
          }
          if (typeof targetObj.annualSalary === "number" && aucRes.finalSalary > targetObj.annualSalary) {
            targetObj.annualSalary = aucRes.finalSalary;
          }
          if (typeof targetObj.majorSalary === "number" && aucRes.finalSalary > targetObj.majorSalary) {
            targetObj.majorSalary = aucRes.finalSalary;
          }
          if (typeof targetObj.years === "number" && aucRes.finalYears > targetObj.years) {
            targetObj.years = aucRes.finalYears;
          }
        }
        return val;
      }
    }
  }

  while (true) {
    const boardChoices = [];
    if (Array.isArray(directActionsTop) && directActionsTop.length > 0) {
      boardChoices.push(...directActionsTop);
    }

    const validGroups = Array.isArray(groups) ? groups.filter(g => g && Array.isArray(g.offers) && g.offers.length > 0) : [];
    validGroups.forEach((grp, idx) => {
      if (grp.offers.length === 1 && !grp.alwaysDetail) {
        const single = grp.offers[0];
        const singleLabel = grp.singlePrefix ? `${grp.singlePrefix}${single.label}` : single.label;
        boardChoices.push({ label: singleLabel, value: single.value });
      } else {
        boardChoices.push({
          label: `${grp.summaryLabel} ➔ 詳細（${grp.offers.length}件）を見る`,
          value: { __unifiedGroupIdx: idx }
        });
      }
    });

    if (Array.isArray(directActionsBottom) && directActionsBottom.length > 0) {
      boardChoices.push(...directActionsBottom);
    }

    const picked = await triggerEvent({
      title,
      text,
      choices: boardChoices
    });

    if (picked && typeof picked === "object" && typeof picked.__unifiedGroupIdx === "number") {
      const targetGrp = validGroups[picked.__unifiedGroupIdx];
      if (!targetGrp) continue;
      const detailChoices = [
        ...targetGrp.offers.map(o => ({ label: o.label, value: o.value })),
        { label: "⬅️ 統合オファーボードに戻る", value: "__BACK_TO_UNIFIED_BOARD__" }
      ];
      const detailPicked = await triggerEvent({
        title: targetGrp.detailTitle || targetGrp.summaryLabel,
        text: targetGrp.detailText || "提示されているオファーを比較して選択するか、統合オファーボードに戻って他リーグを確認してください。",
        choices: detailChoices
      });
      if (detailPicked === "__BACK_TO_UNIFIED_BOARD__") {
        continue;
      }
      return detailPicked;
    }

    return picked;
  }
}

/**
 * MLB・KBO・CPBLからのNPB復帰・移籍査定（年俸・契約年数・実績区分・NPB実績フロア・古巣補正）を統一算出する。
 */
function calculateNpbReturnContract(p = player, opts = {}) {
  const sourceLeague = opts.sourceLeague || (p.leagueMode === "KBO" ? "KBO" : (p.leagueMode === "CPBL" ? "CPBL" : "MLB"));
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / Math.max(1, keys.length);
  const mlbPed = getMlbPedigreeForNpb(p);
  const mlbGames = Math.max(getMlbCareerGames(p), mlbPed.mlbCareerG || 0);
  const age = p.age || 25;
  const legacy = evaluatePreTransferNpbLegacy(p);
  const isReleasedTeam = isReleasedByTeam(p, opts.teamKey);
  const isFormerTeam = !isReleasedTeam && !opts.isExceptionalReacquire && Boolean(
    opts.isFormerTeam || (opts.teamKey && legacy.lastNpbTeamKey && opts.teamKey === legacy.lastNpbTeamKey)
  );
  const hasPlayedNpb = typeof hasNpbDraftOrPlayHistory === "function"
    ? hasNpbDraftOrPlayHistory(p)
    : Boolean(p.hasPlayedNPB || (p.npbServiceYears || 0) > 0);
  const has40ManOrMajor = mlbGames > 0
    || mlbPed.hasMlbPedigree
    || Boolean(p.mlbHasReached40Man)
    || p.mlbContractType === "MAJOR"
    || p.mlbContractType === "MAJOR_GUARANTEED";

  if (hc === "JP" && !hasPlayedNpb && !opts.allowStudyAbroadDirect) {
    return {
      requiresDraft: true,
      isForeign: false,
      tier: "NPB_DRAFT_REQUIRED",
      tierLabel: "NPBドラフト必須（直海外・NPB未経験）",
      salary: 0,
      minSal: 1000,
      maxSal: 1600,
      years: 0,
      minYears: 0,
      maxYears: 0,
      draftSalary: Math.round((1000 + Math.min(600, Math.max(0, ovr - 45) * 30)) / 100) * 100,
      isBiddingWar: false,
      ikuseiSalary: 0,
      legacy,
      sourceLeague,
      isFormerTeam: false
    };
  }

  let leagueFactor = 1.00;
  if (sourceLeague === "KBO") {
    leagueFactor = legacy.tier === "S" ? 0.95 : (legacy.tier === "A" ? 0.91 : (legacy.tier === "B" ? 0.85 : 0.78));
  } else if (sourceLeague === "CPBL") {
    leagueFactor = legacy.tier === "S" ? 0.92 : (legacy.tier === "A" ? 0.86 : (legacy.tier === "B" ? 0.78 : 0.72));
  }

  const hist = Array.isArray(p.history) ? p.history : [];
  let latestSourceHist = null;
  for (let i = hist.length - 1; i >= 0; i--) {
    const row = hist[i];
    if (!row) continue;
    if ((row.leagueMode || "NPB") === sourceLeague) {
      latestSourceHist = row;
      break;
    }
  }
  const latestAnyHist = hist.length > 0 ? hist[hist.length - 1] : null;
  const curHasActivity = p.current1 && ((p.current1.g || 0) >= 5 || (p.current1.ipOuts || 0) >= 15 || (p.current1.ab || 0) >= 15);
  const refStats = opts.lastSeasonStats
    || (curHasActivity ? p.current1 : null)
    || (latestSourceHist && latestSourceHist.stats1)
    || (latestAnyHist && latestAnyHist.stats1)
    || p.current1
    || {};
  const rawRefTitles = (Array.isArray(opts.lastTitles) && opts.lastTitles.length > 0)
    ? opts.lastTitles
    : ((latestSourceHist && Array.isArray(latestSourceHist.titles)) ? latestSourceHist.titles : []);
  const recentTitles = rawRefTitles.filter(t => isValidPreTransferNpbSeasonTitle(t));

  let perfGrade = "AVERAGE";
  if (p.isPitcher) {
    const ipR = (refStats.ipOuts || 0) / 3;
    const gR = refStats.g || 0;
    const eraR = parseFloat(calcPitcherRates(refStats).era);
    const svR = refStats.sv || 0;
    const hldR = refStats.hld || 0;
    if (sourceLeague === "MLB") {
      if (!isNaN(eraR) && ((ipR >= 140 && eraR <= 2.90) || (gR >= 50 && eraR <= 2.40 && (svR + hldR) >= 25)) || (p.mlbMvpCount || 0) > 0) {
        perfGrade = "DOMINANT";
      } else if (!isNaN(eraR) && ((ipR >= 100 && eraR <= 3.60) || (gR >= 40 && eraR <= 3.10))) {
        perfGrade = "GREAT";
      } else if (!isNaN(eraR) && ((ipR >= 50 && eraR <= 4.30) || (gR >= 25 && eraR <= 3.80))) {
        perfGrade = "GOOD";
      } else if ((ipR < 20 && gR < 10) || (!isNaN(eraR) && eraR >= 5.20)) {
        perfGrade = "POOR";
      }
    } else {
      if ((!isNaN(eraR) && ((ipR >= 120 && eraR <= 2.45) || (gR >= 45 && eraR <= 2.00 && svR >= 25))) || recentTitles.length >= 2) {
        perfGrade = "DOMINANT";
      } else if ((!isNaN(eraR) && ((ipR >= 100 && eraR <= 3.10) || (gR >= 40 && eraR <= 2.60 && (svR + hldR) >= 20))) || (recentTitles.length >= 1 && ipR >= 60)) {
        perfGrade = "GREAT";
      } else if (!isNaN(eraR) && ((ipR >= 75 && eraR <= 3.70) || (gR >= 32 && eraR <= 3.20))) {
        perfGrade = "GOOD";
      } else if ((ipR < 30 && gR < 15) || (!isNaN(eraR) && eraR >= 4.70)) {
        perfGrade = "POOR";
      }
    }
  } else {
    const gR = refStats.g || 0;
    const paR = (refStats.ab || 0) + (refStats.bb || 0) + (refStats.hbp || 0) + (refStats.sf || 0);
    const opsR = parseFloat(calcRates(refStats).ops) || 0;
    const hrR = refStats.hr || 0;
    if (sourceLeague === "MLB") {
      if ((paR >= 400 && opsR >= 0.850) || (paR >= 350 && hrR >= 25) || (p.mlbMvpCount || 0) > 0) {
        perfGrade = "DOMINANT";
      } else if (paR >= 320 && opsR >= 0.770) {
        perfGrade = "GREAT";
      } else if (paR >= 180 && opsR >= 0.690) {
        perfGrade = "GOOD";
      } else if ((paR < 60 && gR < 25) || opsR < 0.600) {
        perfGrade = "POOR";
      }
    } else {
      if ((paR >= 350 && (opsR >= 0.960 || hrR >= 30)) || recentTitles.length >= 2) {
        perfGrade = "DOMINANT";
      } else if ((paR >= 300 && (opsR >= 0.860 || hrR >= 22)) || (recentTitles.length >= 1 && paR >= 250)) {
        perfGrade = "GREAT";
      } else if (paR >= 220 && opsR >= 0.770) {
        perfGrade = "GOOD";
      } else if ((paR < 100 && gR < 35) || opsR < 0.660) {
        perfGrade = "POOR";
      }
    }
  }

  const npbHistYears = legacy.npbSeasons;
  const npbTitles = legacy.npbMajorTitles;
  const isJp = hc === "JP" || Boolean(p.hasNpbDomesticForeignExempt) || Boolean(opts.allowStudyAbroadDirect && p.studyAbroadLocalLeague === "NPB");
  const isVeteran = age >= 35;
  const vetPedNpb = getTopLeagueVeteranPedigree(p);
  const mlbLegNpb = vetPedNpb.mlbLegacy || getMlbVeteranLegacyTier(p);
  const isSlumpOrLowWarNpb = mlbLegNpb.isRecentSlumpOrLowWar;
  const minorEval = evaluateRecentMinorPerfAndPedigree(p);

  const hasMajorInjuryGuard = (p.injuryGamesLeft || 0) >= 35
    || Boolean(p.hadMajorInjuryForComeback)
    || (p.seasonInjuryGames || 0) >= 60;
  const isExtremeDecline = ovr < 44 || (age >= 38 && (ovr < 50 || (perfGrade === "POOR" && !(mlbLegNpb.isLegend && ovr >= 55 && age <= 39))));

  let legacyFloor = 0;
  if (["S", "A", "B"].includes(legacy.tier) && legacy.peakNpbSalary > 0 && !isExtremeDecline) {
    const baseKeepRatio = legacy.tier === "S"
      ? ((legacy.hasNpbMvpOrSawamura || legacy.npbMajorTitles >= 2) ? 0.66 : 0.62)
      : (legacy.tier === "A" ? 0.54 : 0.44);
    const effectivePeak = legacy.peakNpbSalary > 60000
      ? 60000 + (legacy.peakNpbSalary - 60000) * 0.45
      : legacy.peakNpbSalary;
    const ageFloorDecay = age <= 33
      ? 1.00
      : (age === 34 ? 0.93 : (age === 35 ? 0.85 : (age === 36 ? 0.75 : (age === 37 ? 0.64 : Math.max(0.28, 0.50 - (age - 38) * 0.10)))));
    const ovYrs = legacy.overseasYears;
    const blankFloorDecay = ovYrs <= 1
      ? 1.00
      : (ovYrs === 2 ? 0.94 : (ovYrs === 3 ? 0.88 : (ovYrs === 4 ? 0.81 : Math.max(0.55, 0.81 - (ovYrs - 4) * 0.06))));
    let injOrSlumpMult = 1.00;
    if (age >= 38) injOrSlumpMult *= 0.60;
    if (hasMajorInjuryGuard) injOrSlumpMult *= 0.60;
    else if (perfGrade === "POOR") injOrSlumpMult *= 0.85;
    const tierFloorCap = legacy.tier === "S"
      ? (hasMajorInjuryGuard || age >= 38 ? 12000 : 30000)
      : (legacy.tier === "A"
        ? (hasMajorInjuryGuard || age >= 38 ? 7000 : 18000)
        : (hasMajorInjuryGuard || age >= 38 ? 3000 : 6000));
    legacyFloor = Math.min(
      tierFloorCap,
      Math.round((effectivePeak * baseKeepRatio * ageFloorDecay * blankFloorDecay * leagueFactor * injOrSlumpMult) / 100) * 100
    );
  }

  let tier = "MINOR_ONLY";
  let tierLabel = "マイナーのみ";
  let minSal = 3500;
  let maxSal = 10000;
  let salary = 5000;
  let minYears = 1;
  let maxYears = 1;
  let years = 1;
  let isBiddingWar = false;
  let ikuseiSalary = 0;

  if (sourceLeague === "MLB") {
    const isRelieverRet = Boolean(p.isPitcher && (p.pitcherRole || "SP") !== "SP");
    const isPrimeJp = isJp && age >= 26 && age <= 34 && hasPlayedNpb
      && has40ManOrMajor && perfGrade !== "POOR"
      && (ovr >= 72 || (mlbGames >= 250 && p.mlbRosterStatus === "MAJOR") || mlbPed.mlbCareerWar >= 5.0 || (p.mlbTitlesCount || 0) > 0 || (p.mlbMvpCount || 0) > 0);
    const isPrimeForeign = !isJp && age <= 33 && hasPlayedNpb
      && (npbTitles > 0 || npbHistYears >= 2 || ovr >= 64);

    const isMinorToNpbReturnJp = isJp
      && hasPlayedNpb
      && !isPrimeJp
      && !mlbLegNpb.isLegend
      && !mlbLegNpb.isProven
      && !mlbPed.hasMlbPedigree
      && mlbGames < 20
      && (p.mlbRosterStatus === "MINORS" || !has40ManOrMajor);

    if (!isJp && minorEval.isMinorJourneyWithoutTopTier && !vetPedNpb.hasEliteTopLeaguePedigree && mlbLegNpb.isThin && legacy.tier === "C") {
      minYears = 1;
      maxYears = 1;
      years = 1;
      isBiddingWar = false;
      const isGood3ANpb = minorEval.minorRank === "GREAT" || minorEval.minorRank === "GOOD" || opts.minorPerfTier === "GOOD";
      tier = "MINOR_ONLY";
      tierLabel = isGood3ANpb ? "3A主力・新外国人枠" : "3Aデプス・格安助っ人枠";
      if (isGood3ANpb) {
        minSal = 9000;
        maxSal = 18000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((9500 + Math.max(0, ovr - 50) * 450 + (minorEval.minorRank === "GREAT" ? 2000 : 0)) / 500) * 500));
      } else {
        minSal = 4800;
        maxSal = 9500;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((5000 + Math.max(0, ovr - 46) * 300) / 100) * 100));
      }
      if (age <= 25 && !mlbPed.forbidNpbIkusei) {
        ikuseiSalary = Math.max(350, Math.min(900, Math.round((420 + Math.max(0, ovr - 42) * 35) / 10) * 10));
      }
    } else if (isJp) {
      if (isMinorToNpbReturnJp) {
        // マイナーからNPB復帰時は移籍前のNPB実績（ピーク年俸・通算1軍成績・タイトル・WAR）を基準に査定
        const npbVolRet = legacy.npbFirstTeamVolume || {};
        const npbCareerWarRet = Math.max(0, vetPedNpb.npbCareerWar || 0);
        const npbMajorAwardsRet = vetPedNpb.npbMajorAwards || 0;
        const hasNpbSubstantial1st = p.isPitcher
          ? ((npbVolRet.ip || 0) >= 30 || (npbVolRet.g || 0) >= 20)
          : ((npbVolRet.g || 0) >= 40 || (npbVolRet.ab || 0) >= 90);
        const fallbackPeakNpb = legacy.tier === "S"
          ? 20000
          : (legacy.tier === "A" ? 8500 : (legacy.tier === "B" ? 4000 : (hasNpbSubstantial1st ? 1500 : 600)));
        const peakNpbSal = legacy.peakNpbSalary > 0 ? legacy.peakNpbSalary : fallbackPeakNpb;
        const effPeakNpb = peakNpbSal > 30000 ? 30000 + (peakNpbSal - 30000) * 0.45 : peakNpbSal;

        const npbVolScore = p.isPitcher
          ? ((npbVolRet.ip || 0) / 150 + (npbVolRet.w || 0) / 15 + ((npbVolRet.sv || 0) + (npbVolRet.hld || 0)) / 40)
          : ((npbVolRet.h || 0) / 150 + (npbVolRet.hr || 0) / 25 + (npbVolRet.g || 0) / 150);

        let keepRatio = 0.78;
        let npbTrackBonus = 0;
        const isShortStintPrimeRet = (legacy.overseasYears || 0) <= 2 && age <= 32 && !isExtremeDecline && !hasMajorInjuryGuard && ovr >= 60;
        if (legacy.tier === "S") {
          keepRatio = isShortStintPrimeRet ? 0.85 : ((legacy.hasNpbMvpOrSawamura || npbTitles >= 2) ? 0.72 : 0.66);
          npbTrackBonus = Math.min(4500, npbTitles * 800 + (legacy.hasNpbMvpOrSawamura ? 1500 : 0) + Math.round(npbCareerWarRet * 35) + (isShortStintPrimeRet ? 1500 : 0));
        } else if (legacy.tier === "A") {
          keepRatio = isShortStintPrimeRet ? 0.86 : (npbTitles >= 1 ? 0.66 : 0.60);
          npbTrackBonus = Math.min(4500, npbTitles * 600 + npbMajorAwardsRet * 800 + Math.round(npbCareerWarRet * 40) + (isShortStintPrimeRet ? 3000 : 0));
        } else if (legacy.tier === "B") {
          keepRatio = 0.62;
          npbTrackBonus = Math.min(700, Math.round(npbVolScore * 160));
        } else if (hasNpbSubstantial1st) {
          keepRatio = 0.78;
          npbTrackBonus = Math.min(350, Math.round(npbVolScore * 140));
        } else {
          keepRatio = 0.90;
          npbTrackBonus = minorEval.minorRank === "GREAT" && age <= 32
            ? Math.min(700, Math.round(Math.max(0, ovr - 48) * 45 + 250))
            : (minorEval.minorRank === "GOOD" ? Math.min(350, Math.round(Math.max(0, ovr - 46) * 25 + 100)) : 0);
        }

        const minorPerfMultRet = minorEval.minorRank === "GREAT"
          ? 1.10
          : (minorEval.minorRank === "GOOD" ? 1.04 : (minorEval.minorRank === "POOR" ? 0.82 : 0.95));
        const ageDecayMinorRet = age <= 32
          ? 1.00
          : (age === 33 ? 0.95 : (age === 34 ? 0.90 : (age === 35 ? 0.82 : (age === 36 ? 0.73 : (age === 37 ? 0.63 : Math.max(0.32, 0.50 - (age - 38) * 0.08))))));
        const ovYrsMinorRet = legacy.overseasYears || 0;
        const blankDecayMinorRet = ovYrsMinorRet <= 1
          ? 1.00
          : (ovYrsMinorRet === 2 ? 0.94 : (ovYrsMinorRet === 3 ? 0.88 : (ovYrsMinorRet === 4 ? 0.82 : Math.max(0.58, 0.82 - (ovYrsMinorRet - 4) * 0.06))));
        const injDeclineMinorRet = hasMajorInjuryGuard ? 0.72 : (isExtremeDecline ? 0.58 : (ovr < 50 && legacy.tier !== "C" ? 0.85 : 1.00));
        const fortyManNudge = has40ManOrMajor ? 1.06 : 1.00;

        const rawMinorRetSal = (effPeakNpb * keepRatio + npbTrackBonus)
          * minorPerfMultRet
          * ageDecayMinorRet
          * blankDecayMinorRet
          * injDeclineMinorRet
          * fortyManNudge;

        if (legacy.tier === "S") {
          tier = "MINOR_RETURN_NPB_S";
          tierLabel = "マイナー復帰（元NPBスター実績）";
          minSal = (isExtremeDecline || hasMajorInjuryGuard || age >= 38) ? 3500 : 8000;
          maxSal = 36000;
          minYears = 1;
          maxYears = (!isExtremeDecline && !hasMajorInjuryGuard && age <= 35) ? 3 : 1;
          years = (!isExtremeDecline && !hasMajorInjuryGuard && age <= 34) ? (ovr >= 62 ? 3 : 2) : 1;
          isBiddingWar = age <= 35 && !isExtremeDecline;
        } else if (legacy.tier === "A") {
          tier = "MINOR_RETURN_NPB_A";
          tierLabel = "マイナー復帰（元NPB主力実績）";
          const isUnprovenMinorSlumpRet = mlbGames === 0 && (minorEval.minorRank === "POOR" || (age >= 32 && ovr < 52 && minorEval.minorRank !== "GREAT" && minorEval.minorRank !== "GOOD"));
          minSal = (isExtremeDecline || hasMajorInjuryGuard || age >= 38 || isUnprovenMinorSlumpRet) ? 2000 : 4000;
          maxSal = isUnprovenMinorSlumpRet
            ? Math.max(3500, Math.round((peakNpbSal * 0.65) / 100) * 100)
            : (isShortStintPrimeRet ? 28000 : 22000);
          minYears = 1;
          maxYears = (!isExtremeDecline && !hasMajorInjuryGuard && !isUnprovenMinorSlumpRet && age <= 35) ? (isShortStintPrimeRet ? 4 : 2) : 1;
          years = (!isExtremeDecline && !hasMajorInjuryGuard && !isUnprovenMinorSlumpRet && age <= 34 && ovr >= 56) ? (isShortStintPrimeRet ? 3 : 2) : 1;
          isBiddingWar = age <= 34 && !isExtremeDecline && !isUnprovenMinorSlumpRet;
        } else if (legacy.tier === "B") {
          tier = "MINOR_RETURN_NPB_B";
          tierLabel = "マイナー復帰（元NPB中堅実績）";
          minSal = (isExtremeDecline || hasMajorInjuryGuard || age >= 38) ? 800 : 1600;
          maxSal = Math.max(4000, Math.min(9500, Math.round((peakNpbSal * 1.15) / 100) * 100));
          minYears = 1;
          maxYears = (age <= 31 && minorEval.minorRank === "GREAT" && !isExtremeDecline) ? 2 : 1;
          years = 1;
          isBiddingWar = false;
        } else if (hasNpbSubstantial1st) {
          tier = "MINOR_RETURN_NPB_C";
          tierLabel = "マイナー復帰（NPB1軍実績少・再起枠）";
          minSal = 550;
          maxSal = Math.max(1800, Math.min(4000, Math.round((peakNpbSal * 1.15 + (minorEval.minorRank === "GREAT" ? 500 : 0)) / 100) * 100));
          minYears = 1;
          maxYears = 1;
          years = 1;
          isBiddingWar = false;
          if ((age >= 34 || minorEval.minorRank === "POOR" || (age >= 30 && ovr < 49)) && !mlbPed.forbidNpbIkusei) {
            ikuseiSalary = Math.max(350, Math.min(450, Math.round((360 + Math.max(0, ovr - 42) * 5) / 10) * 10));
          }
        } else {
          tier = "MINOR_JOURNEY_REBUILD";
          tierLabel = "マイナー帰り・再起枠";
          minSal = 500;
          maxSal = Math.max(1000, Math.min(1800, Math.round((peakNpbSal * 1.25 + (minorEval.minorRank === "GREAT" ? 600 : 300)) / 50) * 50));
          minYears = 1;
          maxYears = 1;
          years = 1;
          isBiddingWar = false;
          if ((age >= 34 || minorEval.minorRank === "POOR" || (age >= 30 && ovr < 49)) && !mlbPed.forbidNpbIkusei) {
            ikuseiSalary = Math.max(350, Math.min(450, Math.round((360 + Math.max(0, ovr - 42) * 5) / 10) * 10));
          }
        }

        const unprovenMinorSlumpDisc = (mlbGames === 0 && (minorEval.minorRank === "POOR" || (age >= 32 && ovr < 52 && minorEval.minorRank !== "GREAT" && minorEval.minorRank !== "GOOD")))
          ? (minorEval.minorRank === "POOR" ? 0.72 : 0.82)
          : 1.00;
        const adjMinorRetSal = rawMinorRetSal * unprovenMinorSlumpDisc;
        const unitMinRet = adjMinorRetSal < 1000 ? 50 : 100;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(adjMinorRetSal / unitMinRet) * unitMinRet));
        if (mlbGames === 0 && age >= 36) {
          const seniorNoMlbCap = age >= 38 ? 12000 : 15000;
          salary = Math.min(salary, seniorNoMlbCap);
          maxSal = Math.min(maxSal, seniorNoMlbCap);
          years = 1;
          maxYears = 1;
        }
      } else if (mlbLegNpb.isLegend && age >= 34 && age <= 43 && !isExtremeDecline) {
        tier = "VETERAN_RETURN";
        const relRetMult = isRelieverRet ? 0.62 : 1.00;
        const seniorLegDisc = age <= 36 ? 1.00 : (age <= 38 ? 0.92 : (age === 39 ? 0.84 : (age === 40 ? 0.78 : (age === 41 ? 0.70 : (age === 42 ? 0.62 : 0.56)))));
        if (isSlumpOrLowWarNpb) {
          tierLabel = "MLBレジェンド大物復帰（不振緩和）";
          minSal = Math.round((12000 * relRetMult) / 500) * 500;
          maxSal = Math.round((30000 * relRetMult) / 500) * 500;
          const rawLegJpS = (16000 + Math.max(0, ovr - 50) * 650 + Math.min(6000, mlbLegNpb.mlbCareerWar * 250)) * relRetMult;
          const discLegJpS = age <= 35 ? 0.94 : (age <= 37 ? 0.88 : (age <= 39 ? 0.80 : 0.72));
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegJpS * discLegJpS) / 500) * 500));
          const can2YrLegSlump = !isRelieverRet && age <= 38 && ovr >= 57 && !hasMajorInjuryGuard;
          minYears = 1; maxYears = can2YrLegSlump ? 2 : 1; years = can2YrLegSlump ? 2 : 1;
        } else {
          tierLabel = "MLBレジェンド大物復帰";
          minSal = Math.round((18000 * relRetMult) / 500) * 500;
          maxSal = Math.round((45000 * relRetMult) / 500) * 500;
          const rawLegJp = (24000 + Math.max(0, ovr - 52) * 900 + Math.min(10000, mlbLegNpb.mlbCareerWar * 400)) * relRetMult * seniorLegDisc;
          salary = Math.max(minSal, Math.min(maxSal, Math.round(rawLegJp / 500) * 500));
          minYears = 1; maxYears = age <= 36 ? 2 : 1; years = age <= 36 ? 2 : 1;
        }
        isBiddingWar = age <= 38;
      } else if (mlbLegNpb.isProven && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (age >= 35 && isSlumpOrLowWarNpb) {
          tierLabel = "MLB主力実績ベテラン復帰（中堅再起）";
          minSal = 6000;
          maxSal = 13000;
          const rawProvJpS = 7500 + Math.max(0, ovr - 50) * 400 + Math.min(2500, mlbLegNpb.mlbCareerWar * 220);
          const discProvJpS = age <= 35 ? 0.92 : (age <= 37 ? 0.84 : 0.76);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawProvJpS * discProvJpS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "MLB主力実績ベテラン復帰";
          minSal = 12000;
          maxSal = age >= 36 ? 20000 : 25000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((13000 + Math.max(0, ovr - 52) * 600 + Math.min(4000, mlbLegNpb.mlbCareerWar * 300)) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isVeteran) {
        if ((vetPedNpb.hasStrongNpbPedigree || legacy.tier === "S" || legacy.tier === "A") && age <= 38) {
          tier = "VETERAN_RETURN";
          tierLabel = "上位リーグ主力実績ベテラン復帰";
          minSal = legacy.tier === "S" ? 12000 : 8500;
          maxSal = isSlumpOrLowWarNpb ? 16000 : 26000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((10500 + Math.max(0, ovr - 52) * 550 + Math.min(4000, vetPedNpb.npbCareerWar * 180)) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else if (mlbLegNpb.isThin && isSlumpOrLowWarNpb) {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン復帰（実績薄・再起査定）";
          minSal = age >= 36 ? 3000 : 2500;
          maxSal = age >= 36 ? 6000 : 7000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((minSal + Math.max(0, ovr - 48) * 180 + Math.min(800, mlbGames * 3)) / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン帰り（35歳以上）";
          minSal = 4500;
          maxSal = 12000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((4500 + Math.max(0, ovr - 50) * 320 + Math.min(2000, mlbGames * 5)) / 100) * 100));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isPrimeJp) {
        tier = "PRIME_RETURN";
        const isMlbAcePrimeRet = !isRelieverRet && (mlbGames >= 150 || mlbPed.mlbCareerWar >= 10.0) && ovr >= 74;
        tierLabel = isMlbAcePrimeRet ? "全盛期MLBエース格大物復帰" : "全盛期帰り";
        const primeRelMult = isRelieverRet ? 0.72 : 1.00;
        minSal = Math.round((35000 * primeRelMult) / 500) * 500;
        maxSal = Math.round(((isMlbAcePrimeRet ? 75000 : 60000) * primeRelMult) / 500) * 500;
        const aceRetBonus = isMlbAcePrimeRet ? Math.min(16000, Math.round(mlbPed.mlbCareerWar * 700)) : 0;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(((35000 + Math.max(0, ovr - 68) * 1800 + Math.min(8000, mlbGames * 15) + aceRetBonus + ((p.mlbTitlesCount || 0) * 3000)) * primeRelMult) / 500) * 500));
        minYears = 2; maxYears = 4;
        years = (ovr >= 76 || (p.mlbTitlesCount || 0) > 0) ? 4 : (ovr >= 72 ? 3 : 2);
        isBiddingWar = true;
      } else if (has40ManOrMajor) {
        tier = "MLB_40MAN";
        const isMlbSemiRegJp = mlbPed.hasMlbPedigree;
        const npbCareerWarJp = Math.max(0, vetPedNpb.npbCareerWar || 0);
        const npbMajorAwardsJp = vetPedNpb.npbMajorAwards || 0;
        const npbPrevBonus = Math.min(
          12000,
          npbCareerWarJp * 350 + npbTitles * 1800 + npbMajorAwardsJp * 3500 + npbHistYears * 450
        );
        const hasStrongNpbPrev = vetPedNpb.hasStrongNpbPedigree || legacy.tier === "S" || legacy.tier === "A" || npbPrevBonus >= 8000 || npbTitles >= 2 || npbMajorAwardsJp >= 1;
        tierLabel = isMlbSemiRegJp
          ? "MLB準レギュラー〜主力帰り"
          : (hasStrongNpbPrev ? "40人枠経験・元NPB主力帰り" : "40人枠経験あり");
        const isSevereMlbSlump40 = perfGrade === "POOR" && p.mlbRosterStatus === "MINORS";
        const isShortPrimeRebound40 = !isRelieverRet && (legacy.overseasYears || 0) <= 2 && age <= 31 && ovr >= 66 && hasStrongNpbPrev && !hasMajorInjuryGuard;
        const rel40Mult = isRelieverRet ? 0.78 : 1.00;
        minSal = (isSevereMlbSlump40 && !isShortPrimeRebound40)
          ? (legacy.tier === "S" ? 10000 : 5000)
          : Math.max(
            isMlbSemiRegJp ? 10000 : 12000,
            legacy.tier === "S" || vetPedNpb.isNpbLegendTier ? 16000 : (hasStrongNpbPrev ? 11000 : 0)
          );
        maxSal = Math.min(45000, 35000 + Math.round((npbPrevBonus >= 4000 ? (npbPrevBonus - 2000) : 0) / 500) * 500);
        const warBoostJp = Math.max(0, mlbPed.mlbCareerWar) * 3500;
        const slumpMult40 = isShortPrimeRebound40
          ? 0.94
          : (isSevereMlbSlump40 ? (ovr < 62 ? 0.48 : 0.62) : (perfGrade === "POOR" ? 0.72 : (perfGrade === "AVERAGE" ? 0.84 : 1.00)));
        const shortPrimeBonus40 = isShortPrimeRebound40 ? 6000 : 0;
        const rawSal40 = (11000 + Math.max(0, ovr - 52) * 700 + warBoostJp + Math.min(6000, mlbGames * 30) + npbPrevBonus + shortPrimeBonus40) * slumpMult40 * rel40Mult;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(rawSal40 / 500) * 500));
        minYears = 1;
        if (isSevereMlbSlump40 && !isShortPrimeRebound40 && ovr < 63) {
          const isStarMultiSlump = legacy.tier === "S" && age <= 34 && (legacy.overseasYears || 0) <= 4 && !hasMajorInjuryGuard;
          maxYears = isStarMultiSlump ? 3 : (legacy.tier === "S" ? 2 : 1);
          years = isStarMultiSlump ? 3 : 1;
        } else {
          maxYears = hasStrongNpbPrev && age <= 33 ? 4 : 3;
          if (hasStrongNpbPrev && age <= 32 && (ovr >= 66 || vetPedNpb.isNpbLegendTier || npbMajorAwardsJp >= 1 || legacy.tier === "S") && !isSevereMlbSlump40) {
            years = 4;
          } else if (ovr >= 66 || npbHistYears >= 5 || mlbPed.mlbCareerWar >= 2.0 || hasStrongNpbPrev) {
            years = 3;
          } else if (ovr >= 58 || mlbGames >= 30 || isMlbSemiRegJp || npbHistYears >= 3 || npbTitles >= 1) {
            years = 2;
          } else {
            years = 1;
          }
        }
        if ((isMlbSemiRegJp || hasStrongNpbPrev) && age <= 33) isBiddingWar = true;
      } else {
        tier = "MINOR_ONLY";
        const npbCareerWarMin = Math.max(0, vetPedNpb.npbCareerWar || 0);
        const npbMajorAwardsMin = vetPedNpb.npbMajorAwards || 0;
        const npbPrevBonusMin = Math.min(
          10000,
          npbCareerWarMin * 280 + npbTitles * 1400 + npbMajorAwardsMin * 2800 + npbHistYears * 350
        );
        const hasSolidNpbPrev = legacy.tier === "B" || npbHistYears >= 3 || npbTitles > 0 || npbCareerWarMin >= 5.0 || vetPedNpb.hasStrongNpbPedigree;
        const hasStrongNpbMinorPrev = legacy.tier === "S" || legacy.tier === "A" || vetPedNpb.hasStrongNpbPedigree || npbPrevBonusMin >= 5500 || npbTitles >= 2 || npbMajorAwardsMin >= 1;
        tierLabel = hasStrongNpbMinorPrev ? "マイナーのみ（元NPB主力実績）" : "マイナーのみ";
        minSal = hasStrongNpbMinorPrev ? (legacy.tier === "S" ? 12000 : 8000) : (hasSolidNpbPrev ? 6000 : 3500);
        maxSal = hasStrongNpbMinorPrev
          ? Math.min(25000, 14000 + Math.round(npbPrevBonusMin / 500) * 500)
          : (hasSolidNpbPrev ? Math.min(15000, 10000 + Math.round((npbPrevBonusMin * 0.5) / 500) * 500) : 6000);
        const baseMinorSal = (hasStrongNpbMinorPrev ? 8500 : (hasSolidNpbPrev ? 6000 : 3500)) + Math.max(0, ovr - 48) * 220 + (hasSolidNpbPrev || hasStrongNpbMinorPrev ? npbPrevBonusMin : 0);
        salary = Math.max(minSal, Math.min(maxSal, Math.round(baseMinorSal / 100) * 100));
        minYears = 1;
        maxYears = hasStrongNpbMinorPrev ? (legacy.tier === "S" ? 3 : 2) : 1;
        years = (hasStrongNpbMinorPrev && (ovr >= 58 || vetPedNpb.isNpbLegendTier || npbMajorAwardsMin >= 1 || legacy.tier === "A" || legacy.tier === "S")) ? 2 : 1;
        if (hasStrongNpbMinorPrev && age <= 33) isBiddingWar = true;
      }
    } else {
      if (mlbLegNpb.isLegend && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (isSlumpOrLowWarNpb) {
          tierLabel = "大物MLBレジェンド助っ人（不振緩和・大型枠）";
          minSal = 18000;
          maxSal = 30000;
          const rawLegFS = 20000 + Math.max(0, ovr - 50) * 650 + Math.min(6000, mlbLegNpb.mlbCareerWar * 250);
          const discLegFS = age <= 35 ? 0.94 : (age <= 37 ? 0.88 : 0.82);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegFS * discLegFS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "大物MLBレジェンド助っ人";
          minSal = 22000;
          maxSal = vetPedNpb.hasStrongNpbPedigree ? 48000 : 38000;
          const rawLegF = 24000 + Math.max(0, ovr - 54) * 850 + Math.min(9000, mlbLegNpb.mlbCareerWar * 400);
          const discLegF = age <= 36 ? 0.92 : (age === 37 ? 0.85 : 0.78);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawLegF * discLegF) / 500) * 500));
          minYears = 1; maxYears = age <= 36 ? 2 : 1; years = age <= 36 ? 2 : 1;
        }
        isBiddingWar = true;
      } else if (mlbLegNpb.isProven && age >= 34 && age <= 38) {
        tier = "VETERAN_RETURN";
        if (age >= 35 && isSlumpOrLowWarNpb) {
          tierLabel = "MLB主力実績ベテラン助っ人（中堅〜準大型）";
          minSal = 10000;
          maxSal = 16000;
          const rawProvFS = 11000 + Math.max(0, ovr - 50) * 350 + Math.min(2500, mlbLegNpb.mlbCareerWar * 200);
          const discProvFS = age <= 35 ? 0.94 : (age <= 37 ? 0.88 : 0.82);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawProvFS * discProvFS) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tierLabel = "MLB主力実績ベテラン助っ人";
          minSal = 12000;
          maxSal = 20000;
          const rawStarF = 13500 + Math.max(0, ovr - 52) * 500 + Math.min(3500, mlbLegNpb.mlbCareerWar * 280);
          const discStarF = age <= 35 ? 0.94 : (age <= 37 ? 0.86 : 0.78);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawStarF * discStarF) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isVeteran) {
        if (mlbLegNpb.isThin && !vetPedNpb.hasStrongNpbPedigree && isSlumpOrLowWarNpb) {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン外国人・格安再起査定";
          minSal = 6000;
          maxSal = 9500;
          const rawThinF = 6500 + Math.max(0, ovr - 48) * 180 + Math.min(800, mlbGames * 3);
          salary = Math.max(minSal, Math.min(maxSal, Math.round(rawThinF / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        } else {
          tier = "VETERAN_RETURN";
          tierLabel = "ベテラン外国人（35歳以上）";
          minSal = 6000;
          maxSal = 11000;
          const rawVetF = 7000 + Math.max(0, ovr - 52) * 280 + Math.min(1800, mlbGames * 5);
          const discVetF = getForeignAgeDiscount(age, (p.mlbTitlesCount || 0) > 0 || npbTitles > 0);
          salary = Math.max(minSal, Math.min(maxSal, Math.round((rawVetF * discVetF) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else if (isPrimeForeign) {
        tier = "PRIME_RETURN";
        tierLabel = "NPB実績あり再復帰";
        minSal = 25000;
        maxSal = 50000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round((25000 + Math.max(0, ovr - 60) * 1400 + npbTitles * 4000) / 500) * 500));
        minYears = 1; maxYears = 2;
        years = (ovr >= 68 || npbTitles >= 1) ? 2 : 1;
        isBiddingWar = true;
      } else if (has40ManOrMajor || mlbLegNpb.isLegend || mlbLegNpb.isProven) {
        tier = "MLB_40MAN";
        const isSuperMlbForeign = mlbLegNpb.isLegend || (ovr >= 72 && mlbGames >= 200) || mlbPed.mlbCareerWar >= 5.0 || (p.mlbTitlesCount || 0) > 0;
        const isMlbSemiRegForeign = mlbLegNpb.isProven || mlbPed.hasMlbPedigree || mlbGames >= 60;
        if (isSuperMlbForeign) {
          tierLabel = "大物MLBスター級助っ人";
          minSal = 22000;
          maxSal = 38000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((23000 + Math.max(0, ovr - 64) * 800 + Math.min(8000, mlbPed.mlbCareerWar * 650)) / 500) * 500));
          minYears = 1; maxYears = 2;
          years = age <= 33 ? 2 : 1;
          isBiddingWar = true;
        } else if (isMlbSemiRegForeign || (has40ManOrMajor && (mlbGames >= 20 || ovr >= 60))) {
          tierLabel = "標準主力候補（MLB経験・3A主力級）";
          minSal = 12000;
          maxSal = 25000;
          const warScoreF = Math.max(0, Math.min(4.5, mlbPed.mlbCareerWar)) * 2000;
          const gameScoreF = Math.min(3500, mlbGames * 16);
          const ovrScoreF = Math.max(0, ovr - 52) * 500;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((12000 + warScoreF + gameScoreF + ovrScoreF) / 500) * 500));
          minYears = 1; maxYears = 2;
          years = (age <= 31 && (ovr >= 62 || mlbPed.mlbCareerWar >= 1.6 || mlbGames >= 150)) ? 2 : 1;
          isBiddingWar = true;
        } else {
          tierLabel = "3Aデプス・格安助っ人枠";
          minSal = 6000;
          maxSal = 11000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((6500 + Math.max(0, ovr - 52) * 450 + mlbGames * 40) / 500) * 500));
          minYears = 1; maxYears = 1; years = 1;
        }
      } else {
        const isGood3ANpbF = minorEval.minorRank === "GREAT" || minorEval.minorRank === "GOOD" || opts.minorPerfTier === "GOOD";
        tier = "MINOR_ONLY";
        tierLabel = isGood3ANpbF ? "3A主力・新外国人枠" : "3Aデプス・若手助っ人枠";
        if (isGood3ANpbF) {
          minSal = 9000;
          maxSal = 18000;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((9500 + Math.max(0, ovr - 50) * 450 + (minorEval.minorRank === "GREAT" ? 2000 : 0)) / 500) * 500));
        } else {
          minSal = 4800;
          maxSal = 9500;
          salary = Math.max(minSal, Math.min(maxSal, Math.round((5000 + Math.max(0, ovr - 46) * 300) / 100) * 100));
        }
        minYears = 1; maxYears = 1; years = 1;
        if (age <= 24 && !mlbPed.forbidNpbIkusei) {
          ikuseiSalary = Math.max(350, Math.min(900, Math.round((420 + Math.max(0, ovr - 42) * 35) / 10) * 10));
        }
      }
    }
  } else {
    // KBO / CPBL → NPB 復帰・移籍査定（リーグ係数 × 移籍前NPB実績ティア連動）
    const ageDiscAsian = age <= 33 ? 1.00
      : (age === 34 ? 0.94 : (age === 35 ? 0.86 : (age === 36 ? 0.76 : (age === 37 ? 0.66 : 0.52))));
    const wbcMultAsian = p.wbcProven ? 1.12 : 1.00;
    const perfMapS = { DOMINANT: 24000, GREAT: 18000, GOOD: 14000, AVERAGE: 10000, POOR: 6500 };
    const perfMapA = { DOMINANT: 15000, GREAT: 11500, GOOD: 8500, AVERAGE: 6000, POOR: 3500 };
    const perfMapB = { DOMINANT: 8000, GREAT: 5800, GOOD: 4000, AVERAGE: 2500, POOR: 1400 };
    const perfMapCLocal = { DOMINANT: 2800, GREAT: 2000, GOOD: 1300, AVERAGE: 850, POOR: 550 };
    const perfMapCForeign = { DOMINANT: 22000, GREAT: 14000, GOOD: 8500, AVERAGE: 6500, POOR: 6000 };

    if (legacy.tier === "S") {
      tier = "NPB_LEGACY_S";
      tierLabel = `${sourceLeague}経由・元NPBスター(S級)復帰`;
      const rawS = (perfMapS[perfGrade] + Math.max(0, ovr - 54) * 360 + recentTitles.length * 1500 + Math.min(4000, legacy.npbMajorTitles * 800)) * leagueFactor * ageDiscAsian * wbcMultAsian;
      minSal = 8000;
      maxSal = (!isJp || legacy.hasNpbMvpOrSawamura || vetPedNpb.isNpbLegendTier) ? 50000 : 45000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(rawS / 500) * 500));
      isBiddingWar = !isExtremeDecline && age <= 36;
    } else if (legacy.tier === "A") {
      tier = "NPB_LEGACY_A";
      tierLabel = `${sourceLeague}経由・元NPB主力(A級)復帰`;
      const rawA = (perfMapA[perfGrade] + Math.max(0, ovr - 52) * 300 + recentTitles.length * 1200 + Math.min(2000, legacy.npbSeasons * 250)) * leagueFactor * ageDiscAsian * wbcMultAsian;
      minSal = 5000;
      maxSal = 28000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(rawA / 500) * 500));
      isBiddingWar = !isExtremeDecline && age <= 35;
    } else if (legacy.tier === "B") {
      tier = "NPB_LEGACY_B";
      tierLabel = `${sourceLeague}経由・元NPB戦力(B級)復帰`;
      const rawB = (perfMapB[perfGrade] + Math.max(0, ovr - 48) * 200 + recentTitles.length * 700) * leagueFactor * ageDiscAsian * wbcMultAsian;
      const baseForeignBumpB = !isJp ? 3500 : 0;
      minSal = !isJp ? 6000 : 1000;
      maxSal = !isJp ? 16000 : 13000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round((rawB + baseForeignBumpB) / 500) * 500));
    } else if (!isJp && (mlbLegNpb.isLegend || mlbLegNpb.isProven)) {
      tier = "MLB_PEDIGREE_ASIAN_TRANSFER";
      tierLabel = `${sourceLeague}経由・MLB実績助っ人`;
      const baseMlbA = mlbLegNpb.isLegend ? 24000 : 14000;
      const perfBonusMlbA = perfGrade === "DOMINANT" ? 6000 : (perfGrade === "GREAT" ? 3000 : (perfGrade === "POOR" ? -2000 : 0));
      minSal = mlbLegNpb.isLegend ? 22000 : 12000;
      maxSal = mlbLegNpb.isLegend ? 38000 : 20000;
      salary = Math.max(minSal, Math.min(maxSal, Math.round(((baseMlbA + perfBonusMlbA + Math.max(0, ovr - 54) * 350) * leagueFactor * ageDiscAsian) / 500) * 500));
      isBiddingWar = age <= 36;
    } else if (!isJp && ((hc === "KR" && sourceLeague === "KBO") || (hc === "TW" && sourceLeague === "CPBL")) && (perfGrade === "DOMINANT" || perfGrade === "GREAT" || (sourceLeague === "CPBL" && perfGrade === "GOOD"))) {
      tier = "ASIAN_STAR_IMPORT";
      tierLabel = sourceLeague === "CPBL" ? "CPBL旅外ポスティング移籍" : `${sourceLeague}スター助っ人移籍`;
      if (sourceLeague === "CPBL") {
        // CPBL旅外ポスティング→NPB（古林睿煬・徐若熙パターン）：6,000万〜1.8億円 × 2〜3年契約
        const cpblStarBase = perfGrade === "DOMINANT" ? 13000 : (perfGrade === "GREAT" ? 9500 : 6500);
        minSal = 6000;
        maxSal = 18000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(((cpblStarBase + recentTitles.length * 1800 + Math.max(0, ovr - 54) * 350) * ageDiscAsian * wbcMultAsian) / 500) * 500));
        isBiddingWar = perfGrade === "DOMINANT" && age <= 32;
      } else {
        const isKboMvpTier = perfGrade === "DOMINANT" || recentTitles.length >= 2;
        const starBase = isKboMvpTier ? 24000 : 14000;
        minSal = isKboMvpTier ? 22000 : 12000;
        maxSal = isKboMvpTier ? 38000 : 20000;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(((starBase + recentTitles.length * 2500 + Math.max(0, ovr - 56) * 400) * leagueFactor * ageDiscAsian * wbcMultAsian) / 500) * 500));
        isBiddingWar = perfGrade === "DOMINANT" && age <= 32;
      }
    } else {
      tier = isJp ? "UNPROVEN_LOCAL_RETURN" : "ASIAN_IMPORT";
      tierLabel = isJp ? `${sourceLeague}経由・再起復帰（NPB1軍実績薄）` : `${sourceLeague}経由・外国人助っ人`;
      if (isJp) {
        const baseC = perfMapCLocal[perfGrade] + Math.max(0, ovr - 48) * 100 + recentTitles.length * 500;
        const rawC = baseC * leagueFactor * ageDiscAsian * wbcMultAsian;
        const unitC = rawC < 1000 ? 50 : 100;
        minSal = 550;
        maxSal = perfGrade === "DOMINANT" ? 5000 : 3500;
        salary = Math.max(minSal, Math.min(maxSal, Math.round(rawC / unitC) * unitC));
        if (!mlbPed.forbidNpbIkusei && age <= 28 && (perfGrade === "POOR" || (perfGrade === "AVERAGE" && ovr < 48))) {
          ikuseiSalary = 380;
        }
      } else {
        const baseCF = perfMapCForeign[perfGrade] + Math.max(0, ovr - 52) * 280 + recentTitles.length * 1400;
        const rawCF = baseCF * leagueFactor * ageDiscAsian * wbcMultAsian;
        if (perfGrade === "DOMINANT") {
          minSal = sourceLeague === "KBO" ? 22000 : 12000;
          maxSal = sourceLeague === "KBO" ? 38000 : 20000;
        } else if (perfGrade === "GREAT") {
          minSal = 12000;
          maxSal = 20000;
        } else {
          minSal = 6000;
          maxSal = 11000;
        }
        salary = Math.max(minSal, Math.min(maxSal, Math.round(rawCF / 500) * 500));
        if (!mlbPed.forbidNpbIkusei && age <= 26 && (perfGrade === "POOR" || (perfGrade === "AVERAGE" && ovr < 48))) {
          ikuseiSalary = Math.max(350, Math.min(900, Math.round((420 + Math.max(0, ovr - 42) * 35) / 10) * 10));
        }
      }
    }

    // 契約年数（KBO / CPBL復帰：S・Aは複数年解放、CPBL旅外は2〜3年契約標準、Cは原則単年中心で無双時2年）
    if (isExtremeDecline || hasMajorInjuryGuard || age >= 38) {
      minYears = 1; maxYears = 1; years = 1;
    } else if (!isJp && hc === "TW" && sourceLeague === "CPBL" && (tier === "ASIAN_STAR_IMPORT" || perfGrade === "DOMINANT" || perfGrade === "GREAT" || perfGrade === "GOOD")) {
      minYears = 2;
      maxYears = 3;
      years = (perfGrade === "DOMINANT" || ovr >= 66 || recentTitles.length >= 1) ? 3 : 2;
    } else if (legacy.tier === "S") {
      if (ovr >= 54 && perfGrade !== "POOR") {
        maxYears = age <= 34 ? 4 : (age <= 36 ? 2 : 1);
        years = (age <= 33 && (perfGrade === "DOMINANT" || perfGrade === "GREAT"))
          ? Math.min(maxYears, ovr >= 68 ? 4 : 3)
          : (age <= 35 ? Math.min(maxYears, 2) : 1);
      } else {
        minYears = 1; maxYears = 1; years = 1;
      }
    } else if (legacy.tier === "A") {
      if (ovr >= 52 && perfGrade !== "POOR") {
        maxYears = age <= 34 ? 3 : (age <= 36 ? 2 : 1);
        years = (age <= 34 && (perfGrade === "DOMINANT" || perfGrade === "GREAT" || perfGrade === "GOOD"))
          ? Math.min(maxYears, (ovr >= 64 && perfGrade === "DOMINANT") ? 3 : 2)
          : 1;
      } else {
        minYears = 1; maxYears = 1; years = 1;
      }
    } else if (legacy.tier === "B") {
      maxYears = (age <= 33 && (perfGrade === "DOMINANT" || perfGrade === "GREAT")) ? 2 : 1;
      years = (age <= 31 && perfGrade === "DOMINANT") ? 2 : 1;
    } else {
      const can2YrC = perfGrade === "DOMINANT" && age <= 32 && ovr >= 55;
      minYears = 1;
      maxYears = can2YrC ? 2 : 1;
      years = can2YrC ? 2 : 1;
    }
  }

  if (opts.isFromDFA && tier !== "VETERAN_RETURN") {
    const dfaMult = sourceLeague === "MLB" ? 0.85 : 0.88;
    const unitD = salary < 1000 ? 50 : 100;
    salary = Math.max(minSal, Math.round((salary * dfaMult) / unitD) * unitD);
  }

  // 移籍前ピークNPB年俸による実績フロアで下支え
  if (legacyFloor > 0) {
    maxSal = Math.max(maxSal, legacyFloor);
    salary = Math.max(salary, legacyFloor);
  }

  // 古巣NPB球団補正（S: +15〜20%、A: +10〜15% ＋ 複数年優先）
  if (isFormerTeam && !isExtremeDecline) {
    let formerMult = 1.00;
    if (legacy.tier === "S") {
      formerMult = 1.15 + (opts.applyMarketVariance ? Math.random() * 0.05 : 0.025);
      if (!hasMajorInjuryGuard && age <= 36) {
        const isHealthyVetStar = age <= 36 && ovr >= 64 && perfGrade !== "POOR";
        maxYears = Math.max(maxYears, age <= 34 ? 4 : (isHealthyVetStar ? 3 : 2));
        minYears = Math.max(minYears, age <= 34 ? 2 : 1);
        years = Math.min(maxYears, Math.max(years, age <= 34 ? 3 : (isHealthyVetStar ? 3 : 2)));
      }
    } else if (legacy.tier === "A") {
      formerMult = 1.10 + (opts.applyMarketVariance ? Math.random() * 0.05 : 0.025);
      if (!hasMajorInjuryGuard && age <= 35) {
        maxYears = Math.max(maxYears, age <= 34 ? 3 : 2);
        minYears = Math.max(minYears, age <= 34 ? 2 : 1);
        years = Math.min(maxYears, Math.max(years, age <= 34 ? 2 : 1));
      }
    } else if (legacy.tier === "B") {
      formerMult = 1.05 + (opts.applyMarketVariance ? Math.random() * 0.03 : 0.015);
    } else {
      formerMult = 1.03;
    }
    const unitF = salary < 1000 ? 50 : 100;
    salary = Math.round((salary * formerMult) / unitF) * unitF;
    maxSal = Math.max(maxSal, salary);
  } else if (opts.applyMarketVariance) {
    const unitV = salary < 1000 ? 50 : 100;
    const jitter = 0.94 + Math.random() * 0.12;
    salary = Math.max(minSal, Math.min(maxSal, Math.round((salary * jitter) / unitV) * unitV));
  }

  // S/A級が極端な衰えでない場合、MLB復帰でもKBO/CPBL復帰でも契約年数の下限整合を確保
  if (sourceLeague === "MLB" && !isExtremeDecline && !hasMajorInjuryGuard && age <= 34) {
    if (legacy.tier === "S" && ovr >= 56 && perfGrade !== "POOR") {
      maxYears = Math.max(maxYears, 4);
      years = Math.max(years, 2);
    } else if (legacy.tier === "A" && ovr >= 54 && perfGrade !== "POOR") {
      maxYears = Math.max(maxYears, 3);
      years = Math.max(years, 2);
    }
  }
  years = Math.max(minYears, Math.min(maxYears, years));

  const _eraRetScale = typeof getHistoricalSalaryScale === "function"
    ? getHistoricalSalaryScale(p ? p.calendarYear : null, p)
    : 1.0;
  if (_eraRetScale && Math.abs(_eraRetScale - 1.0) >= 0.001) {
    const _scaleNpb = (v) => Math.max(400, Math.round((Number(v || 0) * _eraRetScale) / 50) * 50);
    salary = _scaleNpb(salary);
    minSal = _scaleNpb(minSal);
    maxSal = Math.max(minSal, _scaleNpb(maxSal));
  }

  // Ver 4.26: 逆輸入・世界ブランド補正（非日本選手の逆輸入ワープ＆全国籍ワールドスター）
  if (typeof getReverseImportWarpBonus === "function") {
    const _wbNpb = getReverseImportWarpBonus(p, "NPB");
    if (_wbNpb && _wbNpb.applied && _wbNpb.salaryMult > 1.0) {
      salary = Math.round((salary * _wbNpb.salaryMult) / 50) * 50;
      minSal = Math.round((minSal * _wbNpb.salaryMult) / 50) * 50;
      maxSal = Math.max(minSal, Math.round((maxSal * _wbNpb.salaryMult) / 50) * 50);
      if (tierLabel && !tierLabel.includes(_wbNpb.badgeText)) {
        tierLabel = `${tierLabel}・${_wbNpb.badgeText}`;
      }
    }
  }

  return {
    requiresDraft: false,
    isForeign: !isJp,
    tier,
    tierLabel,
    salary,
    minSal,
    maxSal,
    years,
    minYears,
    maxYears,
    draftSalary: 0,
    isBiddingWar,
    ikuseiSalary,
    legacy,
    legacyFloor,
    leagueFactor,
    perfGrade,
    sourceLeague,
    isFormerTeam
  };
}

/**
 * MLB→NPB復帰・来日の年俸・契約年数・実績区分（2026年基準）算出（calculateNpbReturnContract へ委譲）
 */
function calculateNpbReturnOffer(p = player, opts = {}) {
  return calculateNpbReturnContract(p, { sourceLeague: "MLB", ...opts });
}

/**
 * MLB→KBO復帰・移籍の年俸・契約年数・ドラフト要否算出（2026年基準）
 */
function calculateKboReturnOffer(p = player, opts = {}) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const mlbGames = getMlbCareerGames(p);
  const age = p.age || 25;
  const minorEvalK = evaluateRecentMinorPerfAndPedigree(p);
  const vetPedK = getTopLeagueVeteranPedigree(p);
  const mlbLegK = vetPedK.mlbLegacy || getMlbVeteranLegacyTier(p);

  if (hc === "KR") {
    const hasPlayedKbo = typeof hasPlayedHomeLeague === "function"
      ? hasPlayedHomeLeague(p, "KBO")
      : Boolean(p.hasPlayedKBO || (p.kboYearsCount || 0) > 0);
    if (!hasPlayedKbo) {
      return {
        requiresDraft: true,
        slotType: "DOMESTIC",
        salary: 0,
        years: 0,
        displayYears: 0,
        yearsLabel: "ドラフト指名",
        draftSalary: 330,
        tier: "KBO_DRAFT_REQUIRED",
        tierLabel: "KBO新人ドラフト必須",
        restrictedTeamKey: null
      };
    }

    const restrictedTeamKey = (p.kboPostedFromTeamKey && kboTeamsData[p.kboPostedFromTeamKey])
      ? p.kboPostedFromTeamKey
      : null;

    let salary = 4500;
    let years = 1;
    let tier = "MINOR_ONLY";
    let tierLabel = "マイナーのみ帰り";

    if (minorEvalK.isMinorJourneyWithoutTopTier && !vetPedK.hasEliteTopLeaguePedigree) {
      years = 1;
      tier = "MINOR_JOURNEY_REBUILD";
      tierLabel = "マイナー帰り・再起枠";
      if (age >= 35 || minorEvalK.minorRank === "POOR") {
        salary = Math.max(330, Math.min(600, Math.round((330 + Math.max(0, ovr - 44) * 14) / 10) * 10));
      } else if (minorEvalK.minorRank === "AVERAGE") {
        salary = Math.max(450, Math.min(850, Math.round((480 + Math.max(0, ovr - 45) * 20) / 10) * 10));
      } else if (minorEvalK.minorRank === "GREAT" && age <= 32) {
        salary = Math.max(900, Math.min(1400, Math.round((950 + Math.max(0, ovr - 48) * 30) / 50) * 50));
      } else {
        salary = Math.max(600, Math.min(1150, Math.round((650 + Math.max(0, ovr - 46) * 28) / 50) * 50));
      }
    } else if (vetPedK.isMlbLegendTier || (vetPedK.hasStrongMlbPedigree && ovr >= 62) || ovr >= 72 || (mlbGames >= 250 && ovr >= 66) || (p.mlbMvpCount || 0) > 0 || (p.mlbTitlesCount || 0) > 0) {
      salary = Math.max(20000, Math.min(30000, Math.round((20000 + Math.max(0, ovr - 64) * 900 + Math.min(4000, mlbGames * 8) + Math.min(4000, vetPedK.mlbCareerWar * 250)) / 500) * 500));
      years = (ovr >= 78 || (p.mlbMvpCount || 0) > 0) ? 6 : (ovr >= 74 ? 5 : 4);
      if (age >= 38) years = 1;
      else if (age >= 36) years = Math.min(2, years);
      else if (age >= 35) years = Math.min(3, years);
      tier = "MLB_LEGEND";
      tierLabel = "MLBレジェンド帰り";
    } else if (mlbGames > 0 || p.mlbHasReached40Man || vetPedK.hasStrongMlbPedigree) {
      const strongFloorKr = (vetPedK.hasStrongMlbPedigree && age <= 38) ? 13000 : 10000;
      salary = Math.max(strongFloorKr, Math.min(18000, Math.round((10000 + Math.max(0, ovr - 55) * 450 + Math.min(3500, mlbGames * 25)) / 500) * 500));
      years = ovr >= 66 ? 4 : ((mlbGames >= 60 || ovr >= 61) ? 3 : ((mlbGames >= 15 || ovr >= 57) ? 2 : 1));
      if (age >= 37) years = 1;
      else if (age >= 35) years = Math.min(2, years);
      tier = "MLB_40MAN";
      tierLabel = "MLB 40人枠経験帰り";
    } else {
      const shallowKbo = (p.kboYearsCount || 0) <= 3 && ovr < 54;
      if (shallowKbo) {
        salary = Math.max(3000, Math.min(4500, Math.round((3000 + Math.max(0, ovr - 45) * 160) / 100) * 100));
      } else {
        salary = Math.max(4500, Math.min(8000, Math.round((4500 + Math.max(0, ovr - 48) * 280) / 100) * 100));
      }
      years = 1;
      tier = "MINOR_ONLY";
      tierLabel = "マイナーのみ帰り";
    }

    return {
      requiresDraft: false,
      slotType: "DOMESTIC",
      salary,
      years,
      displayYears: years,
      yearsLabel: years === 1 ? "単年" : `${years}年`,
      tier,
      tierLabel,
      restrictedTeamKey
    };
  }

  // 外国人選手（通常外国人枠 / アジアクォーター枠）
  const slotType = (opts.forceSlotType === "FOREIGN" || opts.forceSlotType === "ASIA_QUARTER")
    ? opts.forceSlotType
    : ((hc === "JP" || hc === "TW") ? "ASIA_QUARTER" : "FOREIGN");

  let salary = slotType === "FOREIGN" ? 9000 : 2400;
  let tier = slotType;
  let tierLabel = "";
  if (minorEvalK.isMinorJourneyWithoutTopTier && !vetPedK.hasEliteTopLeaguePedigree && mlbLegK.isThin) {
    if (slotType === "FOREIGN") {
      const isGood3AKbo = minorEvalK.minorRank === "GREAT" || minorEvalK.minorRank === "GOOD" || opts.minorPerfTier === "GOOD";
      if (isGood3AKbo) {
        salary = Math.max(9000, Math.min(15000, Math.round((9500 + Math.max(0, ovr - 50) * 300 + (minorEvalK.minorRank === "GREAT" ? 1500 : 0)) / 100) * 100));
      } else {
        salary = Math.max(9000, Math.min(11500, Math.round((9000 + Math.max(0, ovr - 48) * 160) / 100) * 100));
      }
      tierLabel = "一般外国人枠（3A・マイナー再起｜初年度9,000万〜1.5億円）";
    } else {
      if (age >= 35 || minorEvalK.minorRank === "POOR") {
        salary = Math.max(2200, Math.min(2400, Math.round((2200 + Math.max(0, ovr - 44) * 10) / 100) * 100));
      } else if (minorEvalK.minorRank === "GREAT" && age <= 32) {
        salary = Math.max(2500, Math.min(3000, Math.round((2500 + Math.max(0, ovr - 48) * 35) / 100) * 100));
      } else {
        salary = Math.max(2200, Math.min(2700, Math.round((2200 + Math.max(0, ovr - 45) * 30) / 100) * 100));
      }
      tierLabel = "アジアクォーター枠（マイナー再起）";
    }
  } else if (slotType === "ASIA_QUARTER") {
    salary = Math.max(2200, Math.min(3000, Math.round((2200 + Math.max(0, ovr - 48) * 60 + (mlbGames > 0 ? 300 : 0)) / 100) * 100));
    if ((mlbLegK.isLegend || mlbLegK.isProven) && age <= 38) {
      salary = Math.max(mlbLegK.isLegend ? 2700 : 2500, Math.min(3000, salary));
      tierLabel = "アジアクォーター枠・上位実績特例（上限20万ドル）";
    } else if (mlbLegK.isThin && age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
      salary = Math.max(2200, Math.min(2600, Math.round((salary * 0.85) / 100) * 100));
      tierLabel = "アジアクォーター枠（ベテラン再起）";
    } else {
      if (age >= 35) {
        const disc = getForeignAgeDiscount(age, false);
        salary = Math.max(2200, Math.min(3000, Math.round((salary * disc) / 100) * 100));
      }
      tierLabel = "アジアクォーター枠（上限20万ドル）";
    }
  } else {
    salary = Math.max(9000, Math.min(15000, Math.round((9000 + Math.max(0, ovr - 52) * 350 + Math.min(2000, mlbGames * 15)) / 100) * 100));
    if (mlbLegK.isLegend && age <= 38) {
      const kboLegFloor = mlbLegK.isRecentSlumpOrLowWar ? 11500 : 13000;
      const kboLegCeil = mlbLegK.isRecentSlumpOrLowWar ? 14500 : 15000;
      salary = Math.max(kboLegFloor, Math.min(kboLegCeil, Math.round((12000 + Math.max(0, ovr - 50) * 120) / 100) * 100));
      tierLabel = "一般外国人枠・大物MLBレジェンド（初年度上限100万ドル）";
    } else if (mlbLegK.isProven && age <= 38) {
      if (age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
        salary = Math.max(9000, Math.min(13000, Math.round((9500 + Math.max(0, ovr - 50) * 160) / 100) * 100));
        tierLabel = "一般外国人枠・MLB実績ベテラン（中堅査定）";
      } else {
        salary = Math.max(10500, Math.min(15000, Math.round((10500 + Math.max(0, ovr - 52) * 200) / 100) * 100));
        tierLabel = "一般外国人枠・MLB実績ベテラン（初年度上限100万ドル）";
      }
    } else if (mlbLegK.isThin && age >= 35 && mlbLegK.isRecentSlumpOrLowWar) {
      salary = Math.max(9000, Math.min(11500, Math.round((9000 + Math.max(0, ovr - 48) * 120) / 100) * 100));
      tierLabel = "一般外国人枠・ベテラン実績薄（再起査定）";
    } else {
      if (age >= 35) {
        const disc = getForeignAgeDiscount(age, ovr >= 68);
        salary = Math.max(9000, Math.min(15000, Math.round((salary * disc) / 100) * 100));
      }
      tierLabel = "一般外国人枠（初年度上限100万ドル）";
    }
  }

  return {
    requiresDraft: false,
    slotType,
    salary,
    years: 1,
    displayYears: 1,
    yearsLabel: "単年",
    tier,
    tierLabel,
    restrictedTeamKey: null
  };
}

/**
 * MLB→CPBL復帰・移籍の年俸・契約年数・ドラフト要否算出（2026年基準）
 */
function calculateCpblReturnOffer(p = player, opts = {}) {
  const hc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const keys = getStatKeys(p.isPitcher);
  const ovr = keys.reduce((acc, k) => acc + (p.stats?.[k] || 0), 0) / keys.length;
  const mlbGames = getMlbCareerGames(p);
  const mlbYearsWithGames = getMlbYearsWithGames(p);
  const age = p.age || 25;
  const minorEvalC = evaluateRecentMinorPerfAndPedigree(p);
  const vetPedC = getTopLeagueVeteranPedigree(p);
  const mlbLegC = vetPedC.mlbLegacy || getMlbVeteranLegacyTier(p);

  if (hc === "TW") {
    const hasPlayedCpbl = typeof hasPlayedHomeLeague === "function"
      ? hasPlayedHomeLeague(p, "CPBL")
      : Boolean(p.hasPlayedCPBL || (p.cpblServiceYears || 0) > 0);
    const requiresDraft = !hasPlayedCpbl;
    const isMidSeasonDraft = Boolean(opts.isMidSeasonDraft || requiresDraft);

    let salary = 2000;
    let years = 1;
    let tier = "MINOR_ONLY";
    let tierLabel = "マイナーのみ組";

    if (minorEvalC.isMinorJourneyWithoutTopTier && !vetPedC.hasEliteTopLeaguePedigree) {
      years = 1;
      tier = "MINOR_JOURNEY_REBUILD";
      tierLabel = "マイナー帰り・再起枠";
      if (age >= 35 || minorEvalC.minorRank === "POOR") {
        salary = Math.max(280, Math.min(500, Math.round((280 + Math.max(0, ovr - 44) * 12) / 10) * 10));
      } else if (minorEvalC.minorRank === "AVERAGE") {
        salary = Math.max(380, Math.min(700, Math.round((400 + Math.max(0, ovr - 45) * 18) / 10) * 10));
      } else if (minorEvalC.minorRank === "GREAT" && age <= 32) {
        salary = Math.max(700, Math.min(1100, Math.round((750 + Math.max(0, ovr - 48) * 25) / 50) * 50));
      } else {
        salary = Math.max(480, Math.min(900, Math.round((520 + Math.max(0, ovr - 46) * 22) / 50) * 50));
      }
    } else if (vetPedC.isMlbLegendTier || (vetPedC.hasStrongMlbPedigree && ovr >= 60) || ((mlbYearsWithGames >= 2 || mlbGames >= 120) && ovr >= 70)) {
      salary = Math.max(9500, Math.min(13000, Math.round((10000 + Math.max(0, ovr - 64) * 320 + Math.min(1200, mlbGames * 4)) / 100) * 100));
      years = age >= 37 ? 1 : (age >= 35 ? 2 : 3);
      tier = "MLB_STAR";
      tierLabel = "MLB主力実績組";
    } else if (mlbGames > 0 || p.mlbHasReached40Man || vetPedC.hasStrongMlbPedigree) {
      const strongFloorTw = (vetPedC.hasStrongMlbPedigree && age <= 38) ? 6500 : 4500;
      salary = Math.max(strongFloorTw, Math.min(7500, Math.round((4500 + Math.max(0, ovr - 55) * 200 + Math.min(1200, mlbGames * 15)) / 100) * 100));
      years = (age >= 36) ? 1 : ((ovr >= 62 || mlbGames >= 40) ? 3 : 2);
      tier = "MLB_40MAN";
      tierLabel = "MLB 40人枠経験組";
    } else if (age <= 23 || ovr < 48) {
      salary = Math.max(1200, Math.min(2000, Math.round((1200 + Math.max(0, ovr - 40) * 90) / 100) * 100));
      years = 1;
      tier = "MINOR_YOUNG";
      tierLabel = "マイナー若手組";
    } else {
      salary = Math.max(2000, Math.min(3800, Math.round((2000 + Math.max(0, ovr - 48) * 150) / 100) * 100));
      years = ovr >= 54 ? 2 : 1;
      tier = "MINOR_ONLY";
      tierLabel = "マイナーのみ組";
    }

    const displayYears = isMidSeasonDraft ? years + 0.5 : years;
    return {
      requiresDraft,
      slotType: "DOMESTIC",
      salary,
      years,
      displayYears,
      yearsLabel: `${displayYears}年`,
      tier,
      tierLabel
    };
  }

  // 洋將枠（外国人選手：現実の月2〜6万ドル＝年3,000〜9,000万円水準、最低保証2,800万円・上限9,500万円）
  let salary = 3600;
  let tier = "FOREIGN_3A";
  let tierLabel = "洋將枠（3A・標準）";
  if (minorEvalC.isMinorJourneyWithoutTopTier && !vetPedC.hasEliteTopLeaguePedigree && mlbLegC.isThin) {
    tier = "MINOR_JOURNEY_REBUILD";
    tierLabel = "洋將枠（3A・標準再起）";
    const isGood3ACpbl = minorEvalC.minorRank === "GREAT" || minorEvalC.minorRank === "GOOD" || opts.minorPerfTier === "GOOD";
    if (age >= 35 || (minorEvalC.minorRank === "POOR" && opts.minorPerfTier !== "GOOD")) {
      salary = Math.max(2800, Math.min(3500, Math.round((2800 + Math.max(0, ovr - 44) * 40) / 100) * 100));
    } else if (isGood3ACpbl) {
      if (minorEvalC.minorRank === "GREAT" && age <= 33) {
        salary = Math.max(4500, Math.min(7500, Math.round((4800 + Math.max(0, ovr - 50) * 200) / 100) * 100));
      } else {
        salary = Math.max(3500, Math.min(6500, Math.round((3600 + Math.max(0, ovr - 48) * 180) / 100) * 100));
      }
    } else {
      salary = Math.max(3000, Math.min(4500, Math.round((3000 + Math.max(0, ovr - 45) * 90) / 100) * 100));
    }
  } else if (mlbLegC.isLegend && age <= 38) {
    if (mlbLegC.isRecentSlumpOrLowWar) {
      salary = Math.max(5500, Math.min(8500, Math.round((6000 + Math.max(0, ovr - 50) * 130) / 100) * 100));
      tierLabel = "洋將枠（大物MLBレジェンド・不振緩和）";
    } else {
      salary = Math.max(7500, Math.min(9000, Math.round((7800 + Math.max(0, ovr - 52) * 120) / 100) * 100));
      tierLabel = "洋將枠（大物MLBレジェンド級）";
    }
    tier = "FOREIGN_MLB_STAR";
  } else if (mlbLegC.isProven && age <= 38) {
    if (age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
      salary = Math.max(4800, Math.min(6800, Math.round((5000 + Math.max(0, ovr - 50) * 110) / 100) * 100));
      tierLabel = "洋將枠（MLB実績ベテラン・中堅査定）";
    } else {
      salary = Math.max(5500, Math.min(7500, Math.round((5800 + Math.max(0, ovr - 52) * 140) / 100) * 100));
      tierLabel = "洋將枠（MLB主力実績ベテラン）";
    }
    tier = "FOREIGN_MLB_STAR";
  } else if (mlbLegC.isThin && age >= 35 && mlbLegC.isRecentSlumpOrLowWar) {
    salary = Math.max(2800, Math.min(4500, Math.round((3000 + Math.max(0, ovr - 48) * 100) / 100) * 100));
    tier = "FOREIGN_3A";
    tierLabel = "洋將枠（ベテラン実績薄・再起査定）";
  } else {
    if (mlbGames >= 120 || ovr >= 68 || (p.mlbTitlesCount || 0) > 0) {
      salary = Math.max(7500, Math.min(9000, Math.round((7500 + Math.max(0, ovr - 64) * 160 + Math.min(600, mlbGames * 3)) / 100) * 100));
      tier = "FOREIGN_MLB_STAR";
      tierLabel = "洋將枠（MLBエース・タイトル級）";
    } else if (mlbGames >= 40 || ovr >= 60) {
      salary = Math.max(5000, Math.min(7500, Math.round((5200 + Math.max(0, ovr - 56) * 200 + Math.min(800, mlbGames * 8)) / 100) * 100));
      tier = "FOREIGN_MLB_STAR";
      tierLabel = "洋將枠（MLB主力実績級）";
    } else {
      salary = Math.max(3000, Math.min(5000, Math.round((3000 + Math.max(0, ovr - 48) * 160) / 100) * 100));
    }
    if (age >= 35) {
      const disc = getForeignAgeDiscount(age, ovr >= 68);
      salary = Math.max(2800, Math.min(9500, Math.round((salary * disc) / 100) * 100));
    }
  }

  return {
    requiresDraft: false,
    slotType: "FOREIGN",
    salary,
    years: 1,
    displayYears: 1,
    yearsLabel: "単年",
    tier,
    tierLabel
  };
}

function evaluateAsianImportOffersForMlbPlayer(p = player, opts = {}) {
  const mlbPed = getMlbPedigreeForNpb(p);
  const isAtLeast3A = (p.mlbRosterStatus === "MAJOR") || (getMlbMinorLevel(p) === "3A") || ((p.career1?.g || 0) >= 1) || mlbPed.hasMlbPedigree;
  const s = p.stats || {};
  const keys = getStatKeys(p.isPitcher);
  const avgStat = keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length;
  const age = p.age || 27;

  const hcImp = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(p) : "JP";
  const blockDirectNpbForUnplayedJp = hcImp === "JP" && !hasNpbDraftOrPlayHistory(p);
  const blockDirectKboForUnplayedKr = hcImp === "KR" && (typeof hasPlayedHomeLeague === "function" ? !hasPlayedHomeLeague(p, "KBO") : !p.hasPlayedKBO);
  const blockDirectCpblForUnplayedTw = hcImp === "TW" && (typeof hasPlayedHomeLeague === "function" ? !hasPlayedHomeLeague(p, "CPBL") : !p.hasPlayedCPBL);
  const hasProTitlesMlb = (p.mlbTitlesCount || 0) > 0 || (p.totalTitles || 0) > 0;
  if (isDslOrRookieMinor(p)) {
    if (!mlbPed.forbidNpbIkusei && !blockDirectNpbForUnplayedJp && !(hcImp === "KR" && p.militaryStatus === "PENDING") && !opts.requireGood3APerf && !hasProTitlesMlb && isEligibleForMinorToNpbIkuseiOffer(p)) {
      const ikCountDsl = age <= 23 && avgStat >= 52 ? 2 : 1;
      const ikKeysDsl = Object.keys(teamsData).filter(k => !isReleasedByTeam(p, k)).sort(() => Math.random() - 0.5).slice(0, ikCountDsl);
      const npbIkDslOffers = ikKeysDsl.map(k => ({
        league: "NPB",
        teamKey: k,
        name: (typeof getEraTeamName === "function" ? getEraTeamName(k) : null) || teamsData[k].name,
        salary: Math.max(350, Math.min(900, Math.round((420 + Math.max(0, avgStat - 45) * 30 + Math.random() * 60) / 10) * 10)),
        years: 1,
        isIkusei: true
      }));
      return { isAtLeast3A: false, npbOffers: npbIkDslOffers, kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
    }
    return { isAtLeast3A: false, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
  }
  if (!isAtLeast3A) {
    if (!mlbPed.forbidNpbIkusei && !blockDirectNpbForUnplayedJp && !(hcImp === "KR" && p.militaryStatus === "PENDING") && !opts.requireGood3APerf && !hasProTitlesMlb && isEligibleForMinorToNpbIkuseiOffer(p)) {
      const ikCount = age <= 23 && avgStat >= 52 ? 2 : 1;
      const ikKeys = Object.keys(teamsData).filter(k => !isReleasedByTeam(p, k)).sort(() => Math.random() - 0.5).slice(0, ikCount);
      const npbIkOffers = ikKeys.map(k => ({
        league: "NPB",
        teamKey: k,
        name: (typeof getEraTeamName === "function" ? getEraTeamName(k) : null) || teamsData[k].name,
        salary: Math.max(350, Math.min(900, Math.round((420 + Math.max(0, avgStat - 45) * 30 + Math.random() * 60) / 10) * 10)),
        years: 1,
        isIkusei: true
      }));
      return { isAtLeast3A: false, npbOffers: npbIkOffers, kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
    }
    return { isAtLeast3A: false, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary: "" };
  }

  // 直近の3A成績（または今季2軍/3A成績）およびMLB 1軍実績を参照
  const lastHist = Array.isArray(p.history) && p.history.length > 0 ? p.history[p.history.length - 1] : null;
  const c2Cur = (p.current2ByLevel && p.current2ByLevel["3A"] && ((p.current2ByLevel["3A"].ab || 0) >= 40 || (p.current2ByLevel["3A"].ipOuts || 0) >= 30))
    ? p.current2ByLevel["3A"]
    : p.current2;
  const c2Hist = (lastHist && lastHist.stats2ByLevel && lastHist.stats2ByLevel["3A"] && ((lastHist.stats2ByLevel["3A"].ab || 0) >= 40 || (lastHist.stats2ByLevel["3A"].ipOuts || 0) >= 30))
    ? lastHist.stats2ByLevel["3A"]
    : (lastHist ? lastHist.stats2 : null);
  const s3A = ((c2Cur && ((c2Cur.ab || 0) >= 50 || (c2Cur.ipOuts || 0) >= 36)) ? c2Cur : c2Hist) || {};

  const c1Mlb = (p.current1 && ((p.current1.ab || 0) >= 60 || (p.current1.ipOuts || 0) >= 45))
    ? p.current1
    : ((lastHist && lastHist.stats1 && ((lastHist.stats1.ab || 0) >= 60 || (lastHist.stats1.ipOuts || 0) >= 45)) ? lastHist.stats1 : mlbPed.lastMlbStats1);
  const useMlbEval = Boolean(c1Mlb && (mlbPed.hasMlbPedigree || !((s3A.ab || 0) >= 60 || (s3A.ipOuts || 0) >= 45)));
  const evalStats = useMlbEval ? c1Mlb : s3A;
  const evalPrefix = useMlbEval ? "MLB" : "3A";

  let hasGood3A = false;
  let perfTier3A = "POOR";
  let perfSummary = "";

  if (p.isPitcher) {
    const ipO = evalStats.ipOuts || 0;
    const era = parseFloat(calcPitcherRates(evalStats).era);
    if (ipO >= 45 && !isNaN(era)) {
      perfSummary = `${evalPrefix} ${formatInnings(ipO)}回 防御率${era.toFixed(2)}`;
      if (era <= (useMlbEval ? 3.80 : 3.40)) { perfTier3A = "GOOD"; hasGood3A = true; }
      else if (era <= (useMlbEval ? 4.80 : 4.20)) { perfTier3A = "AVERAGE"; }
      else { perfTier3A = "POOR"; }
    } else if (avgStat >= 60) {
      perfTier3A = "AVERAGE";
    }
  } else {
    const ab = evalStats.ab || 0;
    const r3 = calcRates(evalStats);
    const ops = parseFloat(r3.ops) || 0;
    if (ab >= 60) {
      perfSummary = `${evalPrefix} 打率${r3.avg} ${evalStats.hr || 0}本 OPS ${r3.ops}`;
      if (ops >= (useMlbEval ? 0.740 : 0.830)) { perfTier3A = "GOOD"; hasGood3A = true; }
      else if (ops >= (useMlbEval ? 0.660 : 0.740)) { perfTier3A = "AVERAGE"; }
      else { perfTier3A = "POOR"; }
    } else if (avgStat >= 60) {
      perfTier3A = "AVERAGE";
    }
  }
  const vetPedImp = getTopLeagueVeteranPedigree(p);
  const mlbLegImp = vetPedImp.mlbLegacy || getMlbVeteranLegacyTier(p);
  const isThinOldSlumpImp = mlbLegImp.isThin && age >= 35 && mlbLegImp.isRecentSlumpOrLowWar;
  if (mlbLegImp.isLegend || mlbLegImp.isProven) {
    hasGood3A = true;
    if (!perfSummary) {
      perfSummary = `MLB通算 ${mlbLegImp.mlbCareerG}試合 / WAR ${mlbLegImp.mlbCareerWar.toFixed(1)}`;
    }
  } else if (mlbPed.hasMlbPedigree && !isThinOldSlumpImp && perfTier3A !== "POOR") {
    hasGood3A = true;
    if (!perfSummary) {
      perfSummary = `MLB通算 ${mlbPed.mlbCareerG}試合 / WAR ${mlbPed.mlbCareerWar.toFixed(1)}`;
    }
  }

  if (opts.requireGood3APerf && !hasGood3A) {
    return { isAtLeast3A: true, npbOffers: [], kboOffers: [], cpblOffers: [], hasGood3A: false, perfSummary };
  }

  // 3A好成績（OPS .830+ / ERA 3.40以下）なら合計55〜70%、並成績なら15〜30%（KBO/CPBL中心）、不振かつMLB実績薄なら0〜5%
  let npbProbImp = 0;
  let kboProbImp = 0;
  let cpblProbImp = 0;
  if (mlbLegImp.isLegend && age <= 38) {
    npbProbImp = 0.85;
    kboProbImp = 0.75;
    cpblProbImp = 0.65;
  } else if (mlbLegImp.isProven && age <= 38 && !isThinOldSlumpImp) {
    npbProbImp = 0.58;
    kboProbImp = 0.52;
    cpblProbImp = 0.45;
  } else if (perfTier3A === "GOOD" || (mlbPed.hasMlbPedigree && perfTier3A !== "POOR" && !isThinOldSlumpImp)) {
    npbProbImp = avgStat >= 56 ? 0.24 : 0.18;
    kboProbImp = 0.32;
    cpblProbImp = 0.35;
  } else if (perfTier3A === "AVERAGE") {
    npbProbImp = avgStat >= 58 ? 0.05 : 0.03;
    kboProbImp = 0.09;
    cpblProbImp = 0.13;
  } else {
    if (!mlbPed.hasMlbPedigree) {
      npbProbImp = 0;
      kboProbImp = (age <= 32 && avgStat >= 52) ? 0.02 : 0;
      cpblProbImp = (age <= 33 && avgStat >= 48) ? 0.03 : 0.01;
    } else {
      npbProbImp = isThinOldSlumpImp ? 0.04 : 0.12;
      kboProbImp = isThinOldSlumpImp ? 0.06 : 0.16;
      cpblProbImp = isThinOldSlumpImp ? 0.08 : 0.20;
    }
  }
  if (!(mlbLegImp.isLegend || mlbLegImp.isProven) && age >= 35) {
    const oldScaleImp = age >= 37 ? 0.25 : 0.55;
    npbProbImp *= oldScaleImp;
    kboProbImp *= oldScaleImp;
    cpblProbImp *= oldScaleImp;
  }
  // KBO/CPBLの外国人投手枠は先発（SP）・守護神（CP）が最優先のため、中継ぎ専任（RP）助っ人へのオファー率を現実的に抑制
  const isPureForeignRpKbo = Boolean(p.isPitcher && (p.pitcherRole || "SP") === "RP" && hcImp !== "KR" && !mlbLegImp.isLegend);
  const isPureForeignRpCpbl = Boolean(p.isPitcher && (p.pitcherRole || "SP") === "RP" && hcImp !== "TW" && !mlbLegImp.isLegend);
  if (isPureForeignRpKbo) kboProbImp *= mlbLegImp.isProven ? 0.55 : 0.28;
  if (isPureForeignRpCpbl) cpblProbImp *= mlbLegImp.isProven ? 0.65 : 0.38;

  let npbCount = (!blockDirectNpbForUnplayedJp && Math.random() < npbProbImp)
    ? ((mlbLegImp.isLegend && age <= 38) ? 3 : ((mlbLegImp.isProven || perfTier3A === "GOOD") ? (Math.random() < 0.55 ? 2 : 1) : 1))
    : 0;
  let kboCount = (!blockDirectKboForUnplayedKr && !(hcImp === "KR" && p.militaryStatus === "PENDING") && Math.random() < kboProbImp)
    ? ((mlbLegImp.isLegend || perfTier3A === "GOOD") && Math.random() < 0.45 ? 2 : 1)
    : 0;
  let cpblCount = (!blockDirectCpblForUnplayedTw && !(hcImp === "KR" && p.militaryStatus === "PENDING") && Math.random() < cpblProbImp)
    ? ((mlbLegImp.isLegend || perfTier3A === "GOOD") && Math.random() < 0.45 ? 2 : 1)
    : 0;

  const legacyImp = typeof evaluatePreTransferNpbLegacy === "function" ? evaluatePreTransferNpbLegacy(p) : { lastNpbTeamKey: null };
  const rawFormerKeyImp = (p.npbLastTeamKey && teamsData[p.npbLastTeamKey])
    ? p.npbLastTeamKey
    : (legacyImp.lastNpbTeamKey && teamsData[legacyImp.lastNpbTeamKey] ? legacyImp.lastNpbTeamKey : null);
  const formerKeyImp = (rawFormerKeyImp && !isReleasedByTeam(p, rawFormerKeyImp)) ? rawFormerKeyImp : null;
  const pickKeys = (obj, n, firstKey = null) => {
    const rest = Object.keys(obj)
      .filter(k => k !== firstKey && !(obj === teamsData && isReleasedByTeam(p, k)))
      .sort(() => Math.random() - 0.5);
    if (firstKey && obj[firstKey] && !(obj === teamsData && isReleasedByTeam(p, firstKey)) && n > 0) {
      return [firstKey, ...rest.slice(0, Math.max(0, n - 1))];
    }
    return rest.slice(0, n);
  };
  const srcLgImp = opts.sourceLeague || ((p.leagueMode === "KBO" || p.leagueMode === "CPBL") ? p.leagueMode : "MLB");
  const npbCalcImp = calculateNpbReturnContract(p, { sourceLeague: srcLgImp, isFromDFA: Boolean(opts.isFromDFA), minorPerfTier: perfTier3A });
  const refTitlesImp = (lastHist && Array.isArray(lastHist.titles)) ? lastHist.titles : [];
  const exceptionalKeyImp = (!npbCalcImp.requiresDraft && npbCount > 0)
    ? rollExceptionalReacquireTeam(p, evalStats, refTitlesImp, { perfGrade: npbCalcImp.perfGrade, excludeKey: formerKeyImp })
    : null;
  const pickedNpbKeysImp = npbCalcImp.requiresDraft ? [] : pickKeys(teamsData, npbCount, formerKeyImp);
  if (exceptionalKeyImp && !pickedNpbKeysImp.includes(exceptionalKeyImp)) {
    if (pickedNpbKeysImp.length < npbCount) pickedNpbKeysImp.push(exceptionalKeyImp);
    else if (pickedNpbKeysImp.length > 0) pickedNpbKeysImp[pickedNpbKeysImp.length - 1] = exceptionalKeyImp;
  }
  let npbOffers = pickedNpbKeysImp.map(k => {
    const isExceptionalImp = Boolean(exceptionalKeyImp && k === exceptionalKeyImp);
    const isFormerImp = !isExceptionalImp && Boolean(formerKeyImp && k === formerKeyImp);
    const teamCalc = calculateNpbReturnContract(p, {
      sourceLeague: srcLgImp,
      teamKey: k,
      isFormerTeam: isFormerImp,
      isExceptionalReacquire: isExceptionalImp,
      isFromDFA: Boolean(opts.isFromDFA),
      applyMarketVariance: !isFormerImp,
      minorPerfTier: perfTier3A
    });
    return {
      league: "NPB",
      leagueMode: "NPB",
      teamKey: k,
      name: (typeof getEraTeamName === "function" ? getEraTeamName(k) : null) || teamsData[k].name,
      salary: teamCalc.salary,
      years: teamCalc.years || 1,
      isFormerTeam: isFormerImp,
      isExceptionalReacquire: isExceptionalImp,
      isIkusei: false,
      isLegendImport: vetPedImp.isMlbLegendTier || teamCalc.legacy?.tier === "S",
      isStarImport: vetPedImp.hasStrongMlbPedigree || teamCalc.legacy?.tier === "A"
    };
  });
  if (!mlbPed.forbidNpbIkusei && !vetPedImp.hasStrongMlbPedigree && !blockDirectNpbForUnplayedJp && !opts.requireGood3APerf && !hasProTitlesMlb && npbOffers.length === 0 && perfTier3A !== "POOR" && isEligibleForMinorToNpbIkuseiOffer(p)) {
    const ikCount3A = age <= 25 && avgStat >= 48 ? 2 : 1;
    const ikBaseSal = (npbCalcImp.ikuseiSalary > 0 && npbCalcImp.ikuseiSalary <= 900)
      ? npbCalcImp.ikuseiSalary
      : Math.max(350, Math.min(900, Math.round((420 + Math.max(0, avgStat - 42) * 30 + Math.random() * 60) / 10) * 10));
    npbOffers = pickKeys(teamsData, ikCount3A).map(k => ({
      league: "NPB",
      leagueMode: "NPB",
      teamKey: k,
      name: (typeof getEraTeamName === "function" ? getEraTeamName(k) : null) || teamsData[k].name,
      salary: ikBaseSal,
      years: 1,
      isIkusei: true
    }));
  }
  const kboCalcImp = calculateKboReturnOffer(p, { minorPerfTier: perfTier3A });
  const kboRpCapSal = isPureForeignRpKbo ? (mlbLegImp.isProven ? 9000 : 6500) : Infinity;
  const kboOffers = (kboCalcImp.requiresDraft ? [] : pickKeys(kboTeamsData, kboCount)).map(k => ({
    league: "KBO",
    leagueMode: "KBO",
    teamKey: k,
    name: kboTeamsData[k].name,
    salary: Math.min(kboCalcImp.salary, kboRpCapSal),
    years: kboCalcImp.years || 1,
    kboSlotType: kboCalcImp.slotType === "DOMESTIC" ? null : kboCalcImp.slotType,
    isLegendImport: vetPedImp.isMlbLegendTier,
    isStarImport: vetPedImp.hasStrongMlbPedigree
  }));
  const cpblCalcImp = calculateCpblReturnOffer(p, { minorPerfTier: perfTier3A });
  const cpblRpCapSal = isPureForeignRpCpbl ? (mlbLegImp.isProven ? 4200 : 2600) : Infinity;
  const cpblOffers = (cpblCalcImp.requiresDraft ? [] : pickKeys(cpblTeamsData, cpblCount)).map(k => ({
    league: "CPBL",
    leagueMode: "CPBL",
    teamKey: k,
    name: cpblTeamsData[k].name,
    salary: Math.min(cpblCalcImp.salary, cpblRpCapSal),
    years: cpblCalcImp.years || 1,
    isLegendImport: vetPedImp.isMlbLegendTier,
    isStarImport: vetPedImp.hasStrongMlbPedigree
  }));
  return { isAtLeast3A: true, npbOffers, kboOffers, cpblOffers, hasGood3A, perfSummary };
}
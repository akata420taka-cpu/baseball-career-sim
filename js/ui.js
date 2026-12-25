const FAST_MODE_STORAGE_KEY = "baseball_career_sim_fast_mode_v1";
let isFastForwardMode = false;
try {
  isFastForwardMode = localStorage.getItem(FAST_MODE_STORAGE_KEY) === "1";
} catch (_) {}

function syncFastForwardButtons() {
  const topBtn = document.getElementById("fastModeToggleTop");
  if (topBtn) {
    topBtn.classList.toggle("active", isFastForwardMode);
    topBtn.innerText = isFastForwardMode ? "⚡ サクサク進行: ON" : "⚡ サクサク進行: OFF";
  }
}

const PRO_HEADER_DETAILS_STORAGE_KEY = "baseball_career_sim_header_details_v1";
let isProHeaderDetailsOpen = false;
try {
  isProHeaderDetailsOpen = localStorage.getItem(PRO_HEADER_DETAILS_STORAGE_KEY) === "1";
} catch (_) {}

function syncProHeaderDetailsState() {
  const detailsEl = document.getElementById("proHeaderDetails");
  const toggleBtn = document.getElementById("proHeaderToggleBtn");
  if (detailsEl) {
    detailsEl.classList.toggle("is-collapsed", !isProHeaderDetailsOpen);
  }
  if (toggleBtn) {
    toggleBtn.classList.toggle("is-open", isProHeaderDetailsOpen);
    toggleBtn.setAttribute("aria-expanded", isProHeaderDetailsOpen ? "true" : "false");
    toggleBtn.innerText = isProHeaderDetailsOpen ? "▲ 詳細ステータスを閉じる" : "▼ 詳細ステータスを開く（FA・評価）";
  }
}

function toggleProHeaderDetails() {
  isProHeaderDetailsOpen = !isProHeaderDetailsOpen;
  try {
    localStorage.setItem(PRO_HEADER_DETAILS_STORAGE_KEY, isProHeaderDetailsOpen ? "1" : "0");
  } catch (_) {}
  syncProHeaderDetailsState();
}

const HIDE_MILESTONES_STORAGE_KEY = "baseball_career_sim_hide_milestones_v1";
let isMilestonesHidden = false;
try {
  isMilestonesHidden = localStorage.getItem(HIDE_MILESTONES_STORAGE_KEY) === "1";
} catch (_) {}

function syncMilestoneBarToggleState() {
  const listEl = document.getElementById("milestoneBadgeList");
  const toggleBtn = document.getElementById("milestoneToggleBtn");
  const hasBadges = Boolean(listEl && listEl.children.length > 0);
  if (listEl) {
    listEl.style.display = (!isMilestonesHidden && hasBadges) ? "flex" : "none";
  }
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", isMilestonesHidden ? "false" : "true");
    toggleBtn.innerText = isMilestonesHidden ? "▼ 称号を表示" : "▲ 称号を折りたたむ";
  }
}

function toggleMilestoneBar() {
  isMilestonesHidden = !isMilestonesHidden;
  try {
    localStorage.setItem(HIDE_MILESTONES_STORAGE_KEY, isMilestonesHidden ? "1" : "0");
  } catch (_) {}
  if (typeof player !== "undefined" && player && player.name) {
    renderMilestoneBar();
  } else {
    syncMilestoneBarToggleState();
  }
}

function toggleFastForwardMode() {
  isFastForwardMode = !isFastForwardMode;
  try {
    localStorage.setItem(FAST_MODE_STORAGE_KEY, isFastForwardMode ? "1" : "0");
  } catch (_) {}
  syncFastForwardButtons();
  pushGameToast(
    isFastForwardMode ? "⚡ サクサク進行モード ON" : "⏸️ サクサク進行モード OFF",
    isFastForwardMode
      ? "契約更改・FA・戦力外・節目では必ず停止し、昇降格や通常通知はトーストで流してテンポよく進行します。"
      : "すべてのイベント・成績ポップアップを通常表示します。"
  );
}

function pushGameToast(title, bodyText = "") {
  const container = document.getElementById("gameToastContainer");
  if (!container) return;
  while (container.children.length >= 3) {
    container.removeChild(container.firstChild);
  }
  const toast = document.createElement("div");
  toast.className = "game-toast";
  const cleanBody = String(bodyText || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  toast.innerHTML = `<div class="game-toast-title">${title}</div>${cleanBody ? `<div class="game-toast-body">${cleanBody}</div>` : ""}`;
  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }, 2600);
}

function triggerCelebrationEffect(label = "🎉 節目達成！", tone = "gold") {
  if (typeof document === "undefined" || !document.body) return;
  if (typeof isFastForwardMode !== "undefined" && isFastForwardMode) {
    if (label && typeof pushGameToast === "function") {
      pushGameToast(label, "");
    }
    return;
  }
  const targets = [
    document.getElementById("proHeaderArea"),
    document.querySelector(".pro-main-card"),
    document.getElementById("eventModal")?.style.display === "flex" ? document.querySelector("#eventModal .modal-content") : null
  ].filter(Boolean);
  targets.forEach(el => {
    el.classList.remove("celebration-gold-flash");
    void el.offsetWidth;
    el.classList.add("celebration-gold-flash");
    setTimeout(() => el.classList.remove("celebration-gold-flash"), 1150);
  });

  const layer = document.createElement("div");
  layer.className = "celebration-confetti-layer";
  const colors = tone === "crimson"
    ? ["#ef4444", "#f59e0b", "#fde047", "#3b82f6", "#ffffff"]
    : ["#f59e0b", "#fbbf24", "#fde047", "#10b981", "#3b82f6"];
  for (let i = 0; i < 24; i++) {
    const p = document.createElement("span");
    p.className = "celebration-confetti-piece";
    p.style.left = `${Math.round(5 + Math.random() * 90)}vw`;
    p.style.backgroundColor = colors[i % colors.length];
    p.style.animationDelay = `${(Math.random() * 0.25).toFixed(2)}s`;
    p.style.animationDuration = `${(1.05 + Math.random() * 0.45).toFixed(2)}s`;
    p.style.transform = `rotate(${Math.round(Math.random() * 360)}deg)`;
    layer.appendChild(p);
  }
  if (label) {
    const banner = document.createElement("div");
    banner.className = "celebration-banner";
    banner.textContent = label;
    layer.appendChild(banner);
  }
  document.body.appendChild(layer);
  setTimeout(() => {
    if (layer.parentNode) layer.parentNode.removeChild(layer);
  }, 1850);
}

function escapeEventModalHtml(val) {
  if (val === undefined || val === null) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeFormatEventMoney(val) {
  if (typeof val === "number" && Number.isFinite(val)) {
    return typeof formatMoney === "function" ? formatMoney(val) : `${val.toLocaleString()}万`;
  }
  if (typeof val === "string") {
    const trimmed = val.trim().replace(/円$/, "");
    return trimmed || "";
  }
  return "";
}

function detectEventPhaseInfo(evData) {
  const ev = evData && typeof evData === "object" ? evData : {};
  const explicitTone = ["neutral", "positive", "warning", "special", "gold", "danger", "teal"].includes(ev.tone) ? ev.tone : "";
  if (ev.phaseLabel && typeof ev.phaseLabel === "string") {
    return {
      key: ev.phase || "custom",
      label: ev.phaseLabel.trim(),
      icon: typeof ev.phaseIcon === "string" ? ev.phaseIcon : "⚾",
      tone: explicitTone || "neutral"
    };
  }

  const title = String(ev.title ?? "");
  const body = String(ev.text ?? "");
  const combined = `${title} ${body}`;

  if (/順位表|球団カラー|移籍ルール|契約枠ガイド/.test(title)) {
    return { key: "info", label: "球界情報", icon: "🏟️", tone: explicitTone || "neutral" };
  }
  if (/シーズン成績レポート|年間成績/.test(title)) {
    return { key: "summary", label: "シーズン総括", icon: "📊", tone: explicitTone || "neutral" };
  }
  if (/現役引退|引退勧告|引退決断|セカンドキャリア|競技生活|キャリアの決断/.test(title)) {
    return { key: "retire", label: "引退・重大決断", icon: "💐", tone: explicitTone || "warning" };
  }
  if (/FA権|FA宣言|FA交渉|FA市場|FAオファー|海外FA|フリーエージェント|クオリファイング|QO|マイナーFA|残留交渉|FA移籍/.test(combined)) {
    return { key: "fa", label: "FA交渉", icon: "✍️", tone: explicitTone || "special" };
  }
  if (/トレード|現役ドラフト|ポスティング|移籍オファー|移籍先|移籍交渉|球団オファー|他球団.*獲得|MLB挑戦|海外移籍|入団オファー|戦力外.*オファー|統合オファーボード/.test(combined)) {
    return { key: "transfer", label: "トレード・移籍", icon: "🔁", tone: explicitTone || "special" };
  }
  if (/契約更改|年俸調停|年俸査定|契約更新|複数年契約|オプトアウト|契約交渉|年俸提示|保留/.test(combined)) {
    return { key: "contract", label: "契約更改", icon: "💴", tone: explicitTone || "special" };
  }
  if (/戦力外|自由契約|ノンテンダー|DFA|ウェーバー|トライアウト|育成再契約|オフシーズン|秋季キャンプ|自主トレ|契約満了/.test(combined)) {
    return { key: "offseason", label: "オフ・戦力外", icon: "🍂", tone: explicitTone || "warning" };
  }
  if (/ドラフト|支配下.*昇格|支配下登録|入団交渉|進路/.test(title)) {
    return { key: "draft", label: "ドラフト・入団", icon: "🧢", tone: explicitTone || "special" };
  }
  if (/要望|直訴|コンバート|起用法/.test(title)) {
    return { key: "petition", label: "起用・直訴", icon: "🗣️", tone: explicitTone || "neutral" };
  }
  if (/結果（失敗）|長期離脱|手術|ケガ|負傷|アクシデント/.test(title)) {
    return { key: "event_warn", label: "医療・アクシデント", icon: "🩹", tone: explicitTone || "warning" };
  }
  if (/結果（成功）|覚醒|開眼|チャレンジ達成/.test(title)) {
    return { key: "event_good", label: "成果・トピック", icon: "✨", tone: explicitTone || "positive" };
  }
  if (/削除|やり直す/.test(title)) {
    return { key: "confirm", label: "確認", icon: "⚠️", tone: explicitTone || "warning" };
  }
  return { key: "event", label: "育成・日常イベント", icon: "⚾", tone: explicitTone || "neutral" };
}

function normalizeOfferLeagueCode(rawLeague, tInfo, fallbackText = "") {
  const src = String(rawLeague || "").trim();
  if (src === "C" || src === "P" || src === "セ" || src === "パ" || /NPB|セ・リーグ|パ・リーグ/i.test(src)) return "NPB";
  if (src === "AL" || src === "NL" || /MLB|メジャー|マイナー|3A|2A|1A/i.test(src)) return "MLB";
  if (/KBO/i.test(src)) return "KBO";
  if (/CPBL/i.test(src)) return "CPBL";
  if (/NPB_FARM_EXP|オイシックス|ハヤテ|2軍参入/i.test(src)) return "NPB2軍";
  if (/JP_INDIE|独立/i.test(src)) return "独立L";
  if (tInfo && tInfo.league) {
    if (tInfo.league === "C" || tInfo.league === "P") return "NPB";
    if (tInfo.league === "AL" || tInfo.league === "NL") return "MLB";
    if (tInfo.league === "E" || tInfo.league === "W") return "NPB2軍";
  }
  const fb = String(fallbackText || "");
  if (!fb) return "";
  // 現役引退やアマチュア進路（高校・大学・社会人等）の選択肢にプロリーグバッジが誤付与されるのを防ぐ
  if (/現役引退|退団エンド/.test(fb)) return "";
  if (/独立L|独立リーグ|京畿道独立|米独立|フロンティア|アトランティック/.test(fb)) return "独立L";
  if (/オイシックス|ハヤテ|2軍参入/.test(fb)) return "NPB2軍";
  if (/大学|高校|高卒|大卒|社会人|城市隊|木棒組|ミッドメジャー校|JUCO|NCAA|サイバー大|Uリーグ|UBL/.test(fb)) return "";
  if (/\bMLB\b|(?<!ミッド)メジャー|3A|マイナー|🇺🇸/i.test(fb)) return "MLB";
  if (/\bKBO\b|🇰🇷/i.test(fb)) return "KBO";
  if (/\bCPBL\b|🇹🇼/i.test(fb)) return "CPBL";
  if (/\bNPB\b|セ・リーグ|パ・リーグ|支配下|育成枠|🇯🇵/.test(fb)) return "NPB";
  return "";
}

function lookupTeamMetaForOffer(teamKey, teamName, rawLabel, leagueHint = "") {
  if (typeof resolveTeamMetaStrict === "function") {
    return resolveTeamMetaStrict(teamKey, teamName, leagueHint, rawLabel);
  }
  const dicts = [
    { league: "NPB", map: typeof teamsData !== "undefined" ? teamsData : null },
    { league: "MLB", map: typeof mlbTeamsData !== "undefined" ? mlbTeamsData : null },
    { league: "KBO", map: typeof kboTeamsData !== "undefined" ? kboTeamsData : null },
    { league: "CPBL", map: typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null },
    { league: "独立L", map: typeof indieTeamsData !== "undefined" ? indieTeamsData : null },
    { league: "NPB2軍", map: typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : null }
  ];

  if (teamKey && typeof getTeamInfo === "function") {
    const tInfo = getTeamInfo(teamKey);
    if (tInfo && tInfo.name && tInfo.name !== "不明") {
      let foundLg = "";
      for (let i = 0; i < dicts.length; i++) {
        if (dicts[i].map && dicts[i].map[teamKey]) {
          foundLg = dicts[i].league;
          break;
        }
      }
      return { teamKey, name: tInfo.name, bg: tInfo.bg || "", league: foundLg || normalizeOfferLeagueCode(leagueHint, tInfo, rawLabel) };
    }
  }
  return null;
}

function getLeagueDefaultAccentColor(lgCode) {
  if (lgCode === "NPB") return "#15803d";
  if (lgCode === "MLB") return "#1e3a8a";
  if (lgCode === "KBO") return "#0f766e";
  if (lgCode === "CPBL") return "#b45309";
  if (lgCode === "独立L") return "#4f46e5";
  if (lgCode === "NPB2軍") return "#0284c7";
  return "#475569";
}

function getPlayerCurrentTeamTrailSafe(p) {
  if (!p) return [];
  if (typeof collectPlayerTeamTrail === "function") {
    try {
      return collectPlayerTeamTrail(p) || [];
    } catch (e) { /* fallback below */ }
  }
  const seen = new Set();
  const list = [];
  const pushTeam = (tn) => {
    const clean = String(tn || "").split("(")[0].trim();
    if (!clean || clean === "不明" || /兵役|尚武/.test(clean) || seen.has(clean)) return;
    seen.add(clean);
    list.push(clean);
  };
  if (Array.isArray(p.history)) p.history.forEach(h => h && pushTeam(h.teamName));
  if (p.teamName) pushTeam(p.teamName);
  return list;
}

function collectPlayerContextBadges(opts = {}) {
  const res = [];
  const p = typeof player !== "undefined" && player && typeof player === "object" ? player : null;
  if (!p || !p.name) return res;

  const {
    targetLeague = "",
    targetTeamKey = "",
    targetTeamName = "",
    targetSalary = 0,
    isStayChoice = false,
    isTransferChoice = false,
    isOffseasonPhase = false
  } = opts;

  // 1. 球団制覇（NPB12球団制覇 / KBO・CPBLやりこみ図鑑）判定
  if (targetLeague === "NPB" && typeof loadNpb12Mastery === "function" && typeof resolveNpb12TeamKey === "function") {
    try {
      const mData = loadNpb12Mastery();
      const n12Key = resolveNpb12TeamKey(targetTeamKey, targetTeamName, "NPB");
      if (n12Key && mData && mData.teams && mData.teams[n12Key]) {
        const rec = mData.teams[n12Key];
        if (!rec.played) {
          res.push({ text: "12球団未所属", cls: "badge-mastery" });
        } else if (!rec.champ) {
          res.push({ text: "12球団未優勝", cls: "badge-mastery" });
        }
      }
    } catch (e) { /* safe ignore */ }
  } else if ((targetLeague === "KBO" || targetLeague === "CPBL") && typeof loadReplayDex === "function" && typeof resolveTeamKeyForReplayDex === "function") {
    try {
      const dex = loadReplayDex();
      const resolvedDexTeam = resolveTeamKeyForReplayDex(targetTeamKey, targetTeamName, targetLeague);
      if (resolvedDexTeam && resolvedDexTeam.teamKey) {
        const rec = dex && dex.teams ? dex.teams[resolvedDexTeam.teamKey] : null;
        if (!rec || !rec.played) {
          res.push({ text: "未所属球団", cls: "badge-mastery" });
        } else if (!(rec.champ || rec.wonTitleOrChamp)) {
          res.push({ text: "未制覇球団", cls: "badge-mastery" });
        }
      }
    } catch (e) { /* safe ignore */ }
  }

  // 2. 縛り称号との関わり判定
  const trail = getPlayerCurrentTeamTrailSafe(p);
  const trailLen = trail.length;
  const curTeamObj = typeof getTeamInfo === "function" && p.teamKey ? getTeamInfo(p.teamKey) : null;
  const curTeamBase = String((curTeamObj && curTeamObj.name) || p.teamName || "").split("(")[0].trim();
  const curNormLg = typeof normalizeStrictLeagueCode === "function" ? normalizeStrictLeagueCode(p.leagueMode || "") : (p.leagueMode || "");
  const tgtNormLg = typeof normalizeStrictLeagueCode === "function" ? normalizeStrictLeagueCode(targetLeague || "") : (targetLeague || "");
  const targetBase = String(targetTeamName || "").replace(/^【[^】]+】/, "").split("(")[0].trim();
  const targetDist = (typeof formatOfferTeamName === "function" && targetTeamKey && tgtNormLg)
    ? formatOfferTeamName(targetTeamKey, tgtNormLg, targetBase)
    : targetBase;
  const isSameByKeyAndLg = Boolean(targetTeamKey && p.teamKey && tgtNormLg && curNormLg && String(targetTeamKey) === String(p.teamKey) && tgtNormLg === curNormLg);
  const isDiffByKeyOrLg = Boolean((tgtNormLg && curNormLg && tgtNormLg !== curNormLg) || (targetTeamKey && p.teamKey && String(targetTeamKey) !== String(p.teamKey)));
  const isDifferentTeam = isSameByKeyAndLg
    ? false
    : (isDiffByKeyOrLg ? true : Boolean(targetBase && curTeamBase && targetBase !== curTeamBase));
  const isSingleTeamAlive = trailLen <= 1 && (p.proYear || 0) >= 2 && !p.hasChangedTeam;

  const isInTrail = Boolean(
    (targetTeamKey && Array.isArray(p.history) && p.history.some(h => h && String(h.teamKey || "") === String(targetTeamKey) && (!tgtNormLg || !h.leagueMode || (typeof normalizeStrictLeagueCode === "function" ? normalizeStrictLeagueCode(h.leagueMode) === tgtNormLg : h.leagueMode === tgtNormLg))))
    || (targetDist && trail.includes(targetDist))
    || (!tgtNormLg && targetBase && trail.includes(targetBase))
  );

  if (isSingleTeamAlive && isStayChoice) {
    res.push({ text: "一生一球団継続", cls: "badge-challenge" });
  } else if (isSingleTeamAlive && isTransferChoice && isDifferentTeam) {
    res.push({ text: "単一球団途切れ", cls: "badge-warning" });
  } else if (isTransferChoice && isDifferentTeam && trailLen >= 2 && trailLen < 6 && targetBase && !isInTrail) {
    res.push({ text: `旅人(${trailLen + 1}/6球団)`, cls: "badge-challenge" });
  }

  if (targetLeague === "MLB" && !p.hasPlayedMLB && p.leagueMode !== "MLB") {
    if (Boolean(p.wasDraftedIkusei || p.draftRank === "IKUSEI" || p.isIkusei)) {
      res.push({ text: "育成→MLB挑戦", cls: "badge-challenge" });
    } else {
      res.push({ text: "4大L未踏(MLB)", cls: "badge-challenge" });
    }
  } else if (targetLeague === "KBO" && !p.hasPlayedKBO && p.leagueMode !== "KBO") {
    res.push({ text: "4大L未踏(KBO)", cls: "badge-challenge" });
  } else if (targetLeague === "CPBL" && !p.hasPlayedCPBL && p.leagueMode !== "CPBL") {
    res.push({ text: "4大L未踏(CPBL)", cls: "badge-challenge" });
  } else if (targetLeague === "NPB" && !p.hasPlayedNPB && p.leagueMode !== "NPB") {
    res.push({ text: "4大L未踏(NPB)", cls: "badge-challenge" });
  }

  if ((p.senryokugaiAge || 0) >= 28 && targetSalary >= 10000) {
    res.push({ text: "1億下剋上圏", cls: "badge-challenge" });
  }

  return res;
}

function buildEventSummarySpecData(evData, phaseInfo, currentFunds, hasPaidChoice, parsedChoices = []) {
  const ev = evData && typeof evData === "object" ? evData : {};
  const htmlStr = String(ev.html ?? "");
  if (/draft-contract-grid|season-summary-card|season-summary-wrap|preseason-report-hero/i.test(htmlStr) || phaseInfo.key === "info") {
    return null;
  }

  if (Array.isArray(ev.summaryItems) && ev.summaryItems.length > 0) {
    const details = ev.summaryItems
      .filter(it => it && it.label)
      .map(it => ({
        label: String(it.label),
        value: it.value !== undefined && it.value !== null && it.value !== "" ? String(it.value) : "—",
        tone: it.tone || ""
      }));
    return details.length > 0 ? { kpis: [], details, tags: [] } : null;
  }

  const p = typeof player !== "undefined" && player && typeof player === "object" ? player : null;
  const textStr = String(ev.text ?? "");
  const titleStr = String(ev.title ?? "");
  const isMarketPhase = ["contract", "fa", "transfer", "offseason", "draft"].includes(phaseInfo.key);
  const kpis = [];
  const details = [];
  const tags = [];

  // 1. KPI（年俸・契約年数・総額・増減）抽出：オファー比較 > 本文交渉テキスト
  const offerSpecs = Array.isArray(parsedChoices) ? parsedChoices.filter(pc => pc && pc.isOfferCard) : [];
  if (offerSpecs.length > 0) {
    const salNums = offerSpecs.map(o => o.salaryNum).filter(n => typeof n === "number" && n > 0);
    const yrNums = offerSpecs.map(o => o.yearsNum).filter(n => typeof n === "number" && n > 0);
    const totNums = offerSpecs.map(o => o.totalNum).filter(n => typeof n === "number" && n > 0);
    const maxSal = salNums.length > 0 ? Math.max(...salNums) : 0;
    const minSal = salNums.length > 0 ? Math.min(...salNums) : 0;
    const maxTot = totNums.length > 0 ? Math.max(...totNums) : 0;
    const minYr = yrNums.length > 0 ? Math.min(...yrNums) : 0;
    const maxYr = yrNums.length > 0 ? Math.max(...yrNums) : 0;

    if (maxSal > 0) {
      kpis.push({
        label: offerSpecs.length >= 2 ? "最高提示年俸" : "提示年俸",
        value: safeFormatEventMoney(maxSal) || "—",
        tone: "primary",
        subHint: offerSpecs.length >= 2 && minSal !== maxSal ? `最低 ${safeFormatEventMoney(minSal)}` : ""
      });
    } else {
      const firstSal = offerSpecs.find(o => o.salaryText)?.salaryText;
      kpis.push({ label: "提示年俸", value: firstSal || "条件提示", tone: "primary" });
    }

    if (maxYr > 0) {
      const yrText = minYr === maxYr
        ? (maxYr === 1 ? "単年(1年)" : `${maxYr}年`)
        : `${minYr}〜${maxYr}年`;
      kpis.push({ label: "契約年数", value: yrText, tone: "" });
    } else {
      const firstYr = offerSpecs.find(o => o.yearsText)?.yearsText;
      kpis.push({ label: "契約年数", value: firstYr || "—", tone: "" });
    }

    if (maxTot > 0 && !(maxYr === 1 && maxTot === maxSal)) {
      kpis.push({
        label: offerSpecs.length >= 2 ? "最高契約総額" : "契約総額",
        value: safeFormatEventMoney(maxTot) || "—",
        tone: "special"
      });
    } else if (p && typeof p.salary === "number" && Number.isFinite(p.salary) && p.salary > 0) {
      kpis.push({ label: "今季年俸", value: safeFormatEventMoney(p.salary) || "—", tone: "" });
    }
  } else if (isMarketPhase) {
    const propSalaryMatch = textStr.match(/(?:提示年俸|年俸提示|来季年俸|査定年俸|合意年俸|提示)\s*】?\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
    const diffMatch = textStr.match(/([▲▼+\-±]\s*[0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万)円?(?:\s*[（(][+\-±]?[0-9.]+%[）)])?)/);
    const yrMatch = `${titleStr} ${textStr}`.match(/(\d+)\s*年契約/);
    const totMatch = textStr.match(/(?:契約)?総額\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);

    if (propSalaryMatch && propSalaryMatch[1]) {
      kpis.push({ label: /合意年俸/.test(propSalaryMatch[0]) ? "合意年俸" : "提示年俸", value: propSalaryMatch[1], tone: "primary" });
    } else if (p && typeof p.salary === "number" && Number.isFinite(p.salary) && p.salary > 0) {
      kpis.push({ label: "今季年俸", value: safeFormatEventMoney(p.salary), tone: "" });
    }

    if (yrMatch && yrMatch[1]) {
      kpis.push({ label: "契約年数", value: `${yrMatch[1]}年`, tone: "" });
    } else if (p && typeof p.contractYearsLeft === "number" && p.contractYearsLeft > 0) {
      kpis.push({ label: "契約年数", value: p.isMultiYearContract ? `残${p.contractYearsLeft}年` : "単年", tone: "" });
    } else if (phaseInfo.key === "contract") {
      kpis.push({ label: "契約年数", value: "単年更改", tone: "" });
    }

    if (totMatch && totMatch[1]) {
      kpis.push({ label: "契約総額", value: totMatch[1], tone: "special" });
    } else if (diffMatch && diffMatch[1]) {
      const dTxt = diffMatch[1].replace(/円/g, "").trim();
      const isUp = /^[▲+]/.test(dTxt);
      const isDown = /^[▼\-]/.test(dTxt);
      kpis.push({ label: "年俸増減", value: dTxt, tone: isUp ? "up" : (isDown ? "down" : "") });
    } else if (/現状維持/.test(textStr)) {
      kpis.push({ label: "年俸増減", value: "現状維持", tone: "" });
    }
  }

  // 2. 所属・役割・条件の2列グリッド明細
  if (isMarketPhase && p && p.name) {
    const aObj = typeof amateur !== "undefined" && amateur && typeof amateur === "object" ? amateur : {};
    const isAmateurStage = Boolean(
      (typeof isAmateur !== "undefined" && isAmateur) ||
      (typeof currentPhase !== "undefined" && currentPhase === "amateur") ||
      (!(p.proYear > 0) && !p.teamKey && !p.leagueMode && aObj.stage)
    );
    if (isAmateurStage) {
      const stageMap = {
        HS: `高校${aObj.year || 1}年${aObj.hsTeamLabel ? `・${aObj.hsTeamLabel}` : ""}`,
        US_HS: `米国高校${aObj.year || 1}年${aObj.hsTeamLabel ? `・${aObj.hsTeamLabel}` : ""}`,
        HS_DECISION: `高校3年${aObj.hsTeamLabel ? `・${aObj.hsTeamLabel}` : ""}`,
        COLLEGE: aObj.collegeTeamLabel || "大学野球",
        COLLEGE_DECISION: aObj.collegeTeamLabel || "大学野球",
        CORPORATE: aObj.corpTeamLabel || "社会人野球",
        INDIE: aObj.indieTeamName || "独立リーグ",
        US_COLLEGE_D1: "米国大学(NCAA D1)",
        US_JUCO: "米国短大(JUCO)",
        US_INDIE: aObj.usIndieBaseLabel || "米国独立リーグ",
        LMB: "メキシカンリーグ(LMB)"
      };
      const amatAffil = stageMap[aObj.stage] || aObj.backgroundHistory || "アマチュア";
      const amatSlot = (aObj.stage === "INDIE" || aObj.stage === "US_INDIE" || aObj.stage === "LMB") ? "独立・マイナー" : "アマチュア";
      details.push({
        label: "現在の所属／枠",
        value: `${amatAffil}（${amatSlot}）`
      });
    } else {
      const elig = typeof getPlayerEligibility === "function"
        ? getPlayerEligibility(p, aObj)
        : null;
      const tInfo = typeof getTeamInfo === "function" && p.teamKey ? getTeamInfo(p.teamKey) : null;
      const lgLabel = (elig && elig.currentLeague) || (p.leagueMode ? String(p.leagueMode) : "");
      const teamLabel = tInfo && tInfo.name && tInfo.name !== "不明" ? tInfo.name : "";
      const slotLabel = elig && elig.slotLabel ? elig.slotLabel : (p.isIkusei ? "育成枠" : "支配下");
      if (lgLabel || teamLabel) {
        details.push({
          label: "現在の所属／枠",
          value: `${[lgLabel, teamLabel].filter(Boolean).join("・")}（${slotLabel}）`
        });
      }
    }

    if (offerSpecs.length >= 2) {
      const roles = [...new Set(offerSpecs.map(o => o.roleText).filter(Boolean))];
      details.push({
        label: "オファー・期待役割",
        value: `${offerSpecs.length}件提示${roles.length > 0 ? `（${roles.slice(0, 2).join("・")}等）` : ""}`
      });
    } else if (p.posName) {
      details.push({
        label: "登録ポジション",
        value: `${String(p.posName)}${p.age ? `（${p.age}歳）` : ""}`
      });
    }

    if (p.salary > 0 && kpis.every(k => k.label !== "今季年俸")) {
      details.push({ label: "現行年俸", value: safeFormatEventMoney(p.salary) || "—" });
    }

    const condParts = [];
    if ((p.leagueMode === "KBO" || p.leagueMode === "CPBL") && (typeof isForeignPlayerInLeague !== "function" || !isForeignPlayerInLeague(p, p.leagueMode))) {
      const faStModal = typeof getAsianFaStatus === "function"
        ? getAsianFaStatus(p, typeof amateur !== "undefined" ? amateur : null, p.leagueMode)
        : null;
      if (faStModal && faStModal.isEligible) {
        condParts.push("国内FA取得済");
      } else if (faStModal && faStModal.isReacquireMode) {
        condParts.push(`FA再取得あと${faStModal.remainYears}年`);
      }
    } else if (p.hasDomesticFA) {
      condParts.push("国内FA取得済");
    }
    if (p.mlbIsVeteranFA) condParts.push("MLB FA資格");
    if (p.isMultiYearContract && (p.contractYearsLeft || 0) > 0) condParts.push(`複数年残${p.contractYearsLeft}年`);
    if (p.pendingIncentiveBonus) condParts.push("出来高条項中");
    const evalM = textStr.match(/査定[:：]\s*([^\n]+)/);
    if (evalM && evalM[1]) {
      condParts.push(evalM[1].trim().slice(0, 22));
    }
    if (condParts.length > 0) {
      details.push({ label: "契約・資格条件", value: condParts.slice(0, 2).join(" / "), tone: "special" });
    }
  }

  if (hasPaidChoice && Number.isFinite(currentFunds)) {
    details.push({
      label: "現在の所持金",
      value: safeFormatEventMoney(currentFunds) || "0万",
      tone: "special"
    });
  }

  // 3. 球団制覇・縛り称号リンクタグ（過度に増やさず最大3個）
  if (isMarketPhase && p && p.name) {
    if (typeof loadNpb12Mastery === "function" && (p.leagueMode === "NPB" || offerSpecs.some(o => o.leagueCode === "NPB"))) {
      try {
        const mSum = typeof getNpb12MasterySummary === "function" ? getNpb12MasterySummary() : null;
        if (mSum && mSum.total) {
          tags.push({ text: `🏆 NPB制覇 ${mSum.playedCount}/${mSum.total}球団（V:${mSum.champCount}）`, cls: "is-mastery" });
        }
      } catch (e) { /* safe ignore */ }
    }
    const hasUnplayedOffer = offerSpecs.some(o => o.badges && o.badges.some(b => /12球団未所属|12球団未優勝/.test(b.text)));
    if (hasUnplayedOffer) {
      tags.push({ text: "🆕 未制覇NPB球団オファーあり", cls: "is-mastery" });
    }
    const trail = getPlayerCurrentTeamTrailSafe(p);
    if (trail.length <= 1 && (p.proYear || 0) >= 2 && !p.hasChangedTeam) {
      tags.push({ text: "🏟️ 一生フランチャイズ維持中", cls: "is-challenge" });
    } else if (trail.length >= 2 && trail.length < 6) {
      tags.push({ text: `🧳 球団遍歴 ${trail.length}/6球団`, cls: "is-challenge" });
    }
    if (p.agentPolicy === "MONEY") {
      tags.push({ text: "💰 MONEY代理人方針", cls: "is-challenge" });
    }
  }

  const hasContent = kpis.length > 0 || details.length >= 2 || (hasPaidChoice && details.length >= 1) || tags.length > 0;
  if (!hasContent) return null;
  if (kpis.length === 0 && details.length < 2 && !hasPaidChoice) return null;
  return { kpis: kpis.slice(0, 3), details: details.slice(0, 4), tags: tags.slice(0, 3) };
}

function buildEventSummarySpecItems(evData, phaseInfo, currentFunds, hasPaidChoice) {
  const data = buildEventSummarySpecData(evData, phaseInfo, currentFunds, hasPaidChoice, []);
  if (!data) return [];
  const merged = [];
  data.kpis.forEach(k => merged.push({ label: k.label, value: k.value, tone: k.tone === "up" ? "positive" : (k.tone === "down" ? "warning" : (k.tone === "primary" || k.tone === "special" ? "special" : "")) }));
  data.details.forEach(d => merged.push(d));
  return merged;
}

function splitChoiceTopLevelSegments(str) {
  if (!str) return [];
  const res = [];
  let buf = "";
  let depthParen = 0;
  let depthBracket = 0;
  let depthQuote = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "(" || ch === "（") depthParen++;
    else if ((ch === ")" || ch === "）") && depthParen > 0) depthParen--;
    else if (ch === "[" || ch === "【") depthBracket++;
    else if ((ch === "]" || ch === "】") && depthBracket > 0) depthBracket--;
    else if (ch === "「") depthQuote++;
    else if (ch === "」" && depthQuote > 0) depthQuote--;

    if (depthParen === 0 && depthBracket === 0 && depthQuote === 0) {
      if (ch === "｜" || ch === "|" || ch === "／") {
        const t = buf.trim();
        if (t) res.push(t);
        buf = "";
        continue;
      }
      if (ch === "/" && i > 0 && /\s/.test(str[i - 1]) && i + 1 < str.length && /\s/.test(str[i + 1])) {
        const t = buf.trim();
        if (t) res.push(t);
        buf = "";
        continue;
      }
    }
    buf += ch;
  }
  const tail = buf.trim();
  if (tail) res.push(tail);
  return res;
}

function extractTrailingChoiceParen(text) {
  const s = String(text || "").trim();
  if (!s.endsWith("）") && !s.endsWith(")")) return null;
  let depth = 0;
  let openIdx = -1;
  for (let i = s.length - 1; i >= 0; i--) {
    const ch = s[i];
    if (ch === "）" || ch === ")") depth++;
    else if (ch === "（" || ch === "(") {
      depth--;
      if (depth === 0) {
        openIdx = i;
        break;
      }
    }
  }
  if (openIdx <= 0) return null;
  const main = s.slice(0, openIdx).trim();
  const inner = s.slice(openIdx + 1, -1).trim();
  if (!main || !inner) return null;
  if (main.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]/gu, "").length < 2) return null;
  return { main, inner };
}

function parseJapanMoneyTokenToMan(token) {
  const s = String(token || "").replace(/,/g, "").replace(/円/g, "").trim();
  if (!s) return NaN;
  const okuM = s.match(/^([0-9]+(?:\.[0-9]+)?)\s*億(?:\s*([0-9]+(?:\.[0-9]+)?)\s*万)?$/);
  if (okuM) {
    return Math.round(parseFloat(okuM[1]) * 10000 + (okuM[2] ? parseFloat(okuM[2]) : 0));
  }
  const manM = s.match(/^([0-9]+(?:\.[0-9]+)?)\s*万$/);
  if (manM) {
    return Math.round(parseFloat(manM[1]));
  }
  return NaN;
}

function parseChoiceCardData(rawChoice, evData, phaseInfo, currentFunds) {
  const c = typeof rawChoice === "string"
    ? { label: rawChoice, value: rawChoice }
    : (rawChoice && typeof rawChoice === "object" ? rawChoice : {});

  const rawLabel = c.label !== undefined && c.label !== null ? String(c.label) : "";
  const cost = typeof c.cost === "number" && Number.isFinite(c.cost) ? c.cost : 0;
  const isInsufficient = cost > 0 && currentFunds < cost;
  const isExplicitDisabled = Boolean(c.disabled);
  const isDisabled = isInsufficient || isExplicitDisabled;

  // 構造化オファーデータ（mlbOffer / offer / prebuiltOffer / value直接）を安全にアンラップ
  const rawVal = c.value && typeof c.value === "object" ? c.value : null;
  const nestedVal = rawVal
    ? (rawVal.mlbOffer || rawVal.offer || rawVal.prebuiltOffer || rawVal)
    : null;
  const offerObj = nestedVal && typeof nestedVal === "object" ? nestedVal : {};
  const wrapperType = String((rawVal && rawVal.type) || offerObj.type || "");
  const isUnifiedGroupSummary = Boolean(rawVal && typeof rawVal.__unifiedGroupIdx === "number");
  const isBackAction = c.value === "__BACK_TO_UNIFIED_BOARD__" || /^⬅️|^←|統合オファーボードに戻る/.test(rawLabel);

  const lines = rawLabel.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const extraLines = lines.slice(1);

  let title = c.title ? String(c.title).trim() : firstLine;
  let headTag = c.league || c.leagueMode || offerObj.targetMode || offerObj.leagueMode || offerObj.league || "";
  const noteParts = [];
  if (c.subtitle || c.desc || c.note) {
    noteParts.push(String(c.subtitle || c.desc || c.note).trim());
  }

  const conditionTokens = [];
  if (!c.title && firstLine) {
    const segs = splitChoiceTopLevelSegments(firstLine);
    if (segs.length >= 2) {
      title = segs[0];
      conditionTokens.push(...segs.slice(1));
    }
  }
  extraLines.forEach(line => {
    const segs = splitChoiceTopLevelSegments(line);
    conditionTokens.push(...segs);
  });

  if (!c.title) {
    const paren = extractTrailingChoiceParen(title);
    if (paren) {
      const inner = paren.inner;
      const isShortTag = /^[A-Za-z0-9・/＋+\-]{1,5}$/.test(inner);
      const hasNoteCue = /[｜|/／・、：:]|年俸|総額|\d+年|単年|費用|維持|増|減|枠|リーグ|MLB|NPB|KBO|CPBL|注目|倍率|競争|成長|消費|見送|保証|勝てば|負ければ|最大|調子|最短|目安|現在|適応|来季|評価|腕を磨く|残\d+/.test(inner);
      if (!isShortTag && (hasNoteCue || inner.length >= 7)) {
        if (/^(?:セ・リーグ|パ・リーグ|MLB|NPB|KBO|CPBL|独立L|独立リーグ|育成|支配下)$/i.test(inner)) {
          if (!headTag) headTag = inner;
          title = paren.main;
        } else {
          title = paren.main;
          const innerSegs = splitChoiceTopLevelSegments(inner);
          conditionTokens.unshift(...innerSegs);
        }
      }
    }
  }
  if (!title) title = rawLabel || "選択する";

  // 球団情報の解決（leagueMode + teamKey 最優先、同名衝突を防止）
  const rawTeamKey = c.teamKey || offerObj.teamKey || offerObj.pickedKey || (rawVal && (rawVal.teamKey || rawVal.pickedKey)) || "";
  const rawTeamName = c.teamName || offerObj.teamName || (offerObj.league ? offerObj.name : "") || (rawVal && rawVal.teamName) || "";
  const explicitLgRaw = headTag || offerObj.targetMode || offerObj.leagueMode || offerObj.league || offerObj.leagueLabel || "";
  const leagueFallbackText = title || rawLabel;
  const inferredLgHint = normalizeOfferLeagueCode(explicitLgRaw, null, leagueFallbackText);
  const teamLookup = lookupTeamMetaForOffer(rawTeamKey, rawTeamName, rawLabel, inferredLgHint);
  const resolvedTeamKey = rawTeamKey || (teamLookup ? teamLookup.teamKey : "");
  const resolvedTeamName = rawTeamName || (teamLookup ? teamLookup.name : "");
  const resolvedTeamInfo = resolvedTeamKey && typeof getTeamInfo === "function" ? getTeamInfo(resolvedTeamKey) : null;
  const leagueCode = normalizeOfferLeagueCode(
    explicitLgRaw || (teamLookup && teamLookup.league) || "",
    resolvedTeamInfo,
    leagueFallbackText
  );
  const npbTeamEntry = (leagueCode === "NPB" && resolvedTeamKey && typeof teamsData !== "undefined" && teamsData[resolvedTeamKey])
    ? teamsData[resolvedTeamKey]
    : resolvedTeamInfo;
  const rawNpbDiv = (npbTeamEntry && (npbTeamEntry.league === "C" || npbTeamEntry.league === "P"))
    ? npbTeamEntry.league
    : (offerObj.leagueLabel || (/セ・リーグ|[（(\s・/]セ(?=[・/\s)）])/.test(rawLabel) ? "C" : (/パ・リーグ|[（(\s・/]パ(?=[・/\s)）])/.test(rawLabel) ? "P" : "")));
  const npbDivLabel = (rawNpbDiv === "C" || rawNpbDiv === "セ") ? "セ" : ((rawNpbDiv === "P" || rawNpbDiv === "パ") ? "パ" : "");
  const teamColor = c.teamBg || offerObj.teamBg || (teamLookup && teamLookup.bg) || getLeagueDefaultAccentColor(leagueCode);

  if (!headTag && leagueCode) headTag = leagueCode;

  // 数値スペックの抽出（構造化優先 → テキストフォールバック）
  let salaryNum = NaN;
  const rawSalaryProp = c.salary ?? c.annualSalary ?? c.offerSalary ?? offerObj.annualSalary ?? offerObj.salary ?? offerObj.majorSalary;
  if (typeof rawSalaryProp === "number" && Number.isFinite(rawSalaryProp) && rawSalaryProp > 0) {
    salaryNum = rawSalaryProp;
  }
  let salaryText = safeFormatEventMoney(rawSalaryProp);

  let yearsNum = NaN;
  const rawYearsProp = c.years ?? offerObj.years;
  if (typeof rawYearsProp === "number" && Number.isFinite(rawYearsProp) && rawYearsProp > 0) {
    yearsNum = rawYearsProp;
  }
  let yearsText = Number.isFinite(yearsNum)
    ? (yearsNum === 1 ? "単年(1年)" : `${yearsNum}年`)
    : (typeof rawYearsProp === "string" ? rawYearsProp.trim() : "");

  let totalNum = NaN;
  const rawTotalProp = c.total ?? c.totalValue ?? c.totalSalary ?? offerObj.totalValue ?? offerObj.totalSalary;
  if (typeof rawTotalProp === "number" && Number.isFinite(rawTotalProp) && rawTotalProp > 0) {
    totalNum = rawTotalProp;
  }
  let totalText = safeFormatEventMoney(rawTotalProp);
  const rawMajorSalaryProp = c.majorSalary ?? offerObj.majorSalary;
  const majorSalaryNum = (typeof rawMajorSalaryProp === "number" && Number.isFinite(rawMajorSalaryProp) && rawMajorSalaryProp > 0)
    ? rawMajorSalaryProp
    : NaN;
  let majorSalaryText = Number.isFinite(majorSalaryNum) ? safeFormatEventMoney(majorSalaryNum) : "";

  const rawMinorSalaryProp = c.minorSalary ?? offerObj.minorSalary;
  const minorSalaryNum = (typeof rawMinorSalaryProp === "number" && Number.isFinite(rawMinorSalaryProp) && rawMinorSalaryProp > 0)
    ? rawMinorSalaryProp
    : NaN;
  let minorSalaryText = Number.isFinite(minorSalaryNum) ? safeFormatEventMoney(minorSalaryNum) : "";

  if (!majorSalaryText) {
    const majM = rawLabel.match(/(?:メジャー時|昇格時)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
    if (majM && majM[1]) majorSalaryText = majM[1];
  }
  if (!minorSalaryText) {
    const minM = rawLabel.match(/(?:マイナー時|マイナー|3A時|2A時|1A時|R時|DSL時)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
    if (minM && minM[1]) minorSalaryText = minM[1];
  }

  const rawSigningBonusProp = c.signingBonus ?? offerObj.signingBonus;
  const signingBonusNum = (typeof rawSigningBonusProp === "number" && Number.isFinite(rawSigningBonusProp) && rawSigningBonusProp > 0)
    ? rawSigningBonusProp
    : NaN;
  const signingBonusText = Number.isFinite(signingBonusNum) ? safeFormatEventMoney(signingBonusNum) : "";

  let diffText = c.diff !== undefined && c.diff !== null ? String(c.diff).trim() : "";
  let roleText = c.role || c.roleLabel || c.expectedRole || offerObj.promisedRole || "";
  roleText = roleText ? String(roleText).trim() : "";
  let rivalCompText = "";
  let rivalCompTone = "";
  const rawRivalRating = c.rivalRating ?? offerObj.rivalRating;
  if (typeof rawRivalRating === "number" && Number.isFinite(rawRivalRating)) {
    const highR = leagueCode === "MLB" ? 72 : 64;
    const lowR = leagueCode === "MLB" ? 66 : 51;
    if (rawRivalRating >= highR) {
      rivalCompText = "激戦";
      rivalCompTone = "is-down";
    } else if (rawRivalRating <= lowR) {
      rivalCompText = "穴場";
      rivalCompTone = "is-up";
    } else {
      rivalCompText = "標準";
      rivalCompTone = "";
    }
  }

  const isContractLikePhase = ["contract", "fa", "transfer", "offseason", "draft"].includes(phaseInfo.key);
  const evTitleStr = String((evData && evData.title) || "");
  const evBodyStr = String((evData && evData.text) || "");
  const isTrainingCampEvent = /自主トレ|合宿/.test(evTitleStr) || (/自主トレ|合宿/.test(evBodyStr) && !/契約更改|年俸|オファー|ドラフト/.test(`${evTitleStr} ${evBodyStr}`));
  const isOfferLikeChoice = Boolean(
    resolvedTeamKey || resolvedTeamName || offerObj.contractType || offerObj.promisedRole ||
    offerObj.isIkuseiOffer !== undefined || offerObj.annualSalary || offerObj.salary ||
    c.salary || c.annualSalary || c.offerSalary
  );
  const allowBareMoneyAsSalary = isContractLikePhase && !(cost > 0 && !isOfferLikeChoice) && !isTrainingCampEvent;
  const leftoverNotes = [];
  conditionTokens.forEach(tok => {
    if (!tok) return;
    let remaining = tok;

    const rivalM = remaining.match(/定位置\s*[:：]\s*(穴場|標準|激戦)(?:\s*[（(]\s*\d+\s*[)）])?/);
    if (rivalM && rivalM[1]) {
      if (!rivalCompText) {
        rivalCompText = rivalM[1];
        rivalCompTone = rivalM[1] === "激戦" ? "is-down" : (rivalM[1] === "穴場" ? "is-up" : "");
      }
      if ((leagueCode === "NPB" || leagueCode === "KBO" || leagueCode === "CPBL") && (yearsNum === 1 || Number(offerObj.years) === 1 || (!/単年選択可/.test(rawLabel) && /(?:^|[\s・/｜|(（])単年(?:契約)?(?=$|[\s・/｜|)）(（])/.test(rawLabel)))) {
        remaining = remaining.replace(rivalM[0], "").trim();
      }
    }

    if (!salaryText) {
      const sM = remaining.match(/(?:提示|最高)?(?:年俸|年額)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
      if (sM && sM[1]) {
        salaryText = sM[1];
        if (isNaN(salaryNum)) salaryNum = parseJapanMoneyTokenToMan(sM[1]);
        remaining = remaining.replace(sM[0], "").trim();
      } else {
        const mOnly = remaining.match(/^([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?$/);
        if (mOnly && mOnly[1] && allowBareMoneyAsSalary) {
          salaryText = mOnly[1];
          if (isNaN(salaryNum)) salaryNum = parseJapanMoneyTokenToMan(mOnly[1]);
          remaining = "";
        }
      }
    }
    if (!yearsText) {
      const yExplicitM = remaining.match(/(\d+)\s*年契約|×\s*(\d+)\s*年|(\d+)\s*年プラン/);
      const yPlainM = isContractLikePhase
        ? remaining.match(/(?:^|[\s・])(\d+)\s*年(?!(?:目|後|前|間|ぶり|生|連続|以内|以上|以下|未満))(?=$|[\s・])/)
        : null;
      const yM = yExplicitM || yPlainM;
      const yNum = yM ? Number(yM[1] || yM[2] || yM[3]) : NaN;
      if (Number.isFinite(yNum) && yNum >= 1 && yNum <= 20) {
        yearsNum = yNum;
        yearsText = yNum === 1 ? "単年(1年)" : `${yNum}年`;
        remaining = remaining.replace(yM[0], "").trim();
      } else {
        const singleYM = !/単年選択可/.test(remaining)
          ? remaining.match(/(?:^|[\s・/｜|(（])(単年(?:契約)?)(?=$|[\s・/｜|)）(（])/)
          : null;
        if (singleYM && singleYM[1]) {
          yearsNum = 1;
          yearsText = "単年(1年)";
          remaining = remaining.replace(singleYM[1], "").trim();
        }
      }
    }
    if (!totalText) {
      const tM = remaining.match(/(?:契約)?総額\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
      if (tM && tM[1]) {
        totalText = tM[1];
        if (isNaN(totalNum)) totalNum = parseJapanMoneyTokenToMan(tM[1]);
        remaining = remaining.replace(tM[0], "").trim();
      }
    }
    if (!diffText && isContractLikePhase) {
      const dM = remaining.match(/(?:^|\s)([▲▼+\-±]\s*[0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万)円?(?:\s*[（(][+\-±]?[0-9.]+%[）)])?)(?=$|\s)/);
      if (dM && dM[1]) {
        diffText = dM[1].replace(/円/g, "").trim();
        remaining = remaining.replace(dM[0], "").trim();
      } else if (/^(?:現状維持|大幅増|大幅アップ|大幅減|減俸)$/.test(remaining.trim())) {
        diffText = remaining.trim();
        remaining = "";
      }
    }
    if (!roleText) {
      const rExplicit = remaining.match(/(?:役割|起用|ポジション|枠)\s*[:：]\s*(.+)/);
      if (rExplicit && rExplicit[1]) {
        roleText = rExplicit[1].trim();
        remaining = "";
      } else if (/^(?:エース格|主力枠|主力|レギュラー保証|レギュラー|先発ローテ|先発|守護神|抑え|勝ちパターン|セットアッパー|中継ぎ|リリーフ|代打の切り札|ユーティリティ|プラトーン|控え|2軍調整|育成枠|育成契約|支配下|支配下選手契約|メジャー契約|マイナー契約|招待選手|4番候補|クリーンナップ)$/.test(remaining.trim())) {
        roleText = remaining.trim();
        remaining = "";
      }
    }

    let cleanedLeftover = remaining;
    let prevLeftover;
    do {
      prevLeftover = cleanedLeftover;
      cleanedLeftover = cleanedLeftover
        .replace(/\(\s*[\s・,、/｜|]*\s*\)/g, "")
        .replace(/（\s*[\s・,、/｜|]*\s*）/g, "")
        .replace(/\[\s*[\s・,、/｜|]*\s*\]/g, "")
        .replace(/【\s*[\s・,、/｜|]*\s*】/g, "")
        .replace(/^[\s・,、/｜|]+|[\s・,、/｜|]+$/g, "")
        .trim();
    } while (cleanedLeftover !== prevLeftover);
    if (cleanedLeftover) {
      leftoverNotes.push(cleanedLeftover);
    }
  });

  if (Number.isFinite(salaryNum) && Number.isFinite(yearsNum) && yearsNum >= 1 && !totalText) {
    totalNum = salaryNum * yearsNum;
    totalText = safeFormatEventMoney(totalNum);
  }
  if (Number.isFinite(salaryNum) && !salaryText) salaryText = safeFormatEventMoney(salaryNum);
  // 育成 / マイナー / 外国人枠等の所属枠ラベル決定
  const isIkusei = Boolean(c.isIkusei || offerObj.isIkuseiOffer || offerObj.isIkusei || offerObj.isIkuseiContract || wrapperType === "IKUSEI" || /育成・|育成契約|育成枠|育成オファー|育成洋將/.test(rawLabel));
  const isSplitContract = Boolean(
    offerObj.contractType === "SPLIT_CONTRACT" ||
    offerObj.contractType === "SPLIT" ||
    /スプリット/.test(rawLabel)
  );
  const isMinorOffer = Boolean(
    !isSplitContract &&
    offerObj.contractType !== "MAJOR_GUARANTEED" &&
    offerObj.contractType !== "MAJOR" &&
    (
      offerObj.contractType === "MINOR" ||
      offerObj.contractType === "MINOR_INVITE" ||
      offerObj.contractType === "UNDER_25_RULE" ||
      offerObj.startStatus === "MINORS" ||
      (!offerObj.contractType && offerObj.offeredMinorLevel) ||
      /マイナー契約|招待選手|マイナー招待/.test(rawLabel)
    )
  );

  if ((leagueCode === "NPB" || leagueCode === "KBO" || leagueCode === "CPBL" || leagueCode === "NPB2軍" || (leagueCode === "MLB" && !isMinorOffer && !isSplitContract))
      && !diffText && Number.isFinite(salaryNum)
      && typeof player !== "undefined" && player && typeof player.salary === "number" && Number.isFinite(player.salary) && player.salary > 0) {
    const salDiffMan = Math.round(salaryNum - player.salary);
    if (salDiffMan > 0) diffText = `▲${safeFormatEventMoney(salDiffMan)}`;
    else if (salDiffMan < 0) diffText = `▼${safeFormatEventMoney(Math.abs(salDiffMan))}`;
    else diffText = "現状維持";
  }

  let slotTag = "";
  let slotClass = "";
  if (leagueCode === "MLB") {
    if (isSplitContract) {
      slotTag = "スプリット（変動）";
      slotClass = "is-mlb";
    } else if (isMinorOffer) {
      slotTag = `マイナー契約（${offerObj.offeredMinorLevel || "3A"}）`;
      slotClass = "is-minor";
    } else {
      slotTag = "メジャー保証";
      slotClass = "is-mlb";
    }
  } else if (leagueCode === "NPB") {
    const npbPrefix = npbDivLabel ? `NPB(${npbDivLabel})` : "NPB";
    slotTag = isIkusei ? `${npbPrefix}・育成枠` : `${npbPrefix}・支配下`;
    slotClass = isIkusei ? "is-ikusei" : "is-npb";
  } else if (leagueCode === "KBO") {
    const rawSubKbo = String(offerObj.shortSlot || offerObj.kboSlotType || "");
    const isDomKboFallback = !rawSubKbo && offerObj.kboSlotType == null && typeof isForeignPlayerInLeague === "function" && typeof player !== "undefined" && !isForeignPlayerInLeague(player, "KBO");
    if (/ローカル|DOMESTIC/.test(rawSubKbo) || isDomKboFallback || (/ローカル枠/.test(rawLabel) && !/アジア|外国人/.test(rawSubKbo))) {
      slotTag = "KBO・ローカル枠";
    } else if (offerObj.kboSlotType === "ASIA_QUARTER" || /ASIA_QUARTER|アジア/.test(rawSubKbo) || /アジア(?:クォーター)?枠/.test(rawLabel)) {
      slotTag = "KBO・アジア枠";
    } else {
      slotTag = "KBO・一般外国人枠";
    }
    slotClass = "is-asian";
  } else if (leagueCode === "CPBL") {
    const rawSubCpbl = String(offerObj.shortSlot || "");
    const isDomCpblFallback = !rawSubCpbl && !isIkusei && typeof isForeignPlayerInLeague === "function" && typeof player !== "undefined" && !isForeignPlayerInLeague(player, "CPBL");
    if (isIkusei || /育成/.test(rawSubCpbl)) {
      slotTag = "CPBL・育成洋將";
      slotClass = "is-ikusei";
    } else if (/ローカル/.test(rawSubCpbl) || isDomCpblFallback || (/ローカル枠/.test(rawLabel) && !/洋將|外国人/.test(rawSubCpbl))) {
      slotTag = "CPBL・ローカル枠";
      slotClass = "is-asian";
    } else {
      slotTag = "CPBL・洋將枠";
      slotClass = "is-asian";
    }
  } else if (leagueCode === "NPB2軍") {
    const farmDiv = resolvedTeamInfo && resolvedTeamInfo.league === "E"
      ? "イースタン"
      : (resolvedTeamInfo && resolvedTeamInfo.league === "W" ? "ウエスタン" : "");
    slotTag = farmDiv ? `NPB2軍・${farmDiv}` : "NPB2軍参入";
    slotClass = "is-ikusei";
  } else if (leagueCode) {
    slotTag = leagueCode;
  }

  // 退団・引退・戻る判定
  const parsedYearsNum = Number.isFinite(yearsNum) ? yearsNum : 0;
  const hasContinueOrMoveIntent = /NPB|KBO|CPBL|日本球界|日本へ戻る|復帰|移籍|海外挑戦|アジア|独立|オファー|探す|再起|トライアウト|ドラフト/.test(rawLabel);
  const isDestructiveExitText = /(?:やり直す|削除する|すべて削除|履歴をクリア)/.test(rawLabel) &&
    !/撤回|取り消|続行|キャンセル/.test(rawLabel);
  const isCareerExitText = /(?:現役引退|引退する|引退へ|引退を受け入れ|引退を決断|セカンドキャリア|自由契約を選|自由契約へ|戦力外.*受け入れ|交渉決裂|断念)/.test(rawLabel) &&
    !hasContinueOrMoveIntent &&
    !/撤回|取り消|続行|キャンセル/.test(rawLabel);
  const isExitChoice = Boolean(
    c.tone === "danger" ||
    c.tone === "exit" ||
    c.isExit ||
    wrapperType === "retire" ||
    isDestructiveExitText ||
    isCareerExitText
  );
  const isStayPhase = ["contract", "fa", "transfer", "offseason"].includes(phaseInfo.key);
  const curTeamObjStay = typeof player !== "undefined" && player && player.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey) : null;
  const curTeamNameStay = String((curTeamObjStay && curTeamObjStay.name) || (typeof player !== "undefined" && player && player.teamName) || "").split("(")[0].trim();
  const targetTeamNameStay = String(resolvedTeamName || "").replace(/^【[^】]+】/, "").split("(")[0].trim();
  const curLgStay = typeof player !== "undefined" && player && typeof normalizeStrictLeagueCode === "function"
    ? normalizeStrictLeagueCode(player.leagueMode || "")
    : (typeof player !== "undefined" && player ? (player.leagueMode || "") : "");
  const tgtLgStay = typeof normalizeStrictLeagueCode === "function" ? normalizeStrictLeagueCode(leagueCode || "") : leagueCode;
  const isOtherTeamOfferForStay = (typeof player !== "undefined" && player && resolvedTeamKey && player.teamKey && tgtLgStay && curLgStay)
    ? (String(resolvedTeamKey) !== String(player.teamKey) || tgtLgStay !== curLgStay)
    : Boolean(targetTeamNameStay && curTeamNameStay && targetTeamNameStay !== curTeamNameStay);
  const isExplicitNonStayAction = Boolean(
    isExitChoice ||
    isBackAction ||
    isUnifiedGroupSummary ||
    isOtherTeamOfferForStay ||
    /他球団.*(?:移籍|交渉|オファー|探)|(?:FA宣言|FA権.*行使)(?!.*残留)|ポスティング.*(?:申請|挑戦|移籍|目指|希望)|メジャー挑戦|海外挑戦|現役引退|引退する/.test(rawLabel)
  );
  const hasStayCue = Boolean(
    c.value !== "holdout" && (
      c.value === "stay" ||
      c.value === "sign" ||
      c.value === "incentive" ||
      wrapperType === "mlb_stay" ||
      wrapperType === "asian_fa_stay" ||
      wrapperType === "stay_minor" ||
      /宣言残留|現球団.*残留|残留する|残留交渉|再契約/.test(rawLabel)
    )
  );
  const isStayChoice = Boolean(isStayPhase && hasStayCue && !isExplicitNonStayAction);

  // オファーカード対象判定（構造化オファー or 球団獲得オファー）
  const hasStructuredOffer = Boolean(
    !isExitChoice &&
    !isBackAction &&
    !isUnifiedGroupSummary &&
    (resolvedTeamKey || resolvedTeamName || offerObj.contractType || offerObj.promisedRole || offerObj.isIkuseiOffer !== undefined || (offerObj.annualSalary && (leagueCode || yearsText || totalText))) &&
    !(c.value === "sign" || c.value === "holdout" || c.value === "incentive" || rawVal === null)
  );
  const isOfferCard = Boolean(
    hasStructuredOffer ||
    (!isExitChoice && !isBackAction && !isUnifiedGroupSummary && !isStayChoice && resolvedTeamName && (salaryText || yearsText || totalText || roleText) && ["fa", "transfer", "offseason", "draft"].includes(phaseInfo.key))
  );

  // オファータイトル整形（球団名＋簡潔な特徴、重複する球団名プレフィックスを整理＆同名衝突球団を識別表記）
  let displayTeamTitle = title;
  if (isOfferCard && resolvedTeamName) {
    const oldTag = /【古巣】/.test(rawLabel) ? "【古巣】" : "";
    const stayTag = wrapperType === "asian_fa_stay" ? "【現球団・引き留め】" : "";
    const rankStr = offerObj.lastRankText ? ` ${offerObj.lastRankText}` : "";
    const distinguishedTeam = typeof formatOfferTeamName === "function"
      ? formatOfferTeamName(resolvedTeamKey, leagueCode, resolvedTeamName)
      : resolvedTeamName;
    displayTeamTitle = `${stayTag}${oldTag}${distinguishedTeam}${rankStr}`.trim();
  }

  const isMlbStructuredOffer = Boolean(
    isOfferCard &&
    leagueCode === "MLB" &&
    (offerObj.contractType || offerObj.startStatus || offerObj.phaseShort || offerObj.marketLabel || offerObj.hrLabel)
  );
  const rawStartStatus = String(offerObj.startStatus || "").toUpperCase();
  const startStatusLabel = (leagueCode === "MLB" && isOfferCard)
    ? ((rawStartStatus === "MAJOR" || rawStartStatus === "MAJORS" || (!rawStartStatus && !isMinorOffer && !isSplitContract))
      ? "開幕メジャー"
      : `${offerObj.offeredMinorLevel || "3A"}スタート`)
    : "";

  // 期待される役割・契約条件タグ
  if (isOfferCard && !roleText) {
    if (startStatusLabel) roleText = startStatusLabel;
    else if (isIkusei) roleText = "支配下昇格狙い";
    else if (isMinorOffer) roleText = `${offerObj.offeredMinorLevel || "3A"}スタート`;
    else if (offerObj.isLegendImport) roleText = "レジェンド助っ人";
    else if (offerObj.isStarImport) roleText = "主力助っ人";
    else if (offerObj.contenderLabel) roleText = offerObj.contenderLabel;
    else if (leagueCode === "KBO" || leagueCode === "CPBL") roleText = "一軍戦力";
    else if (leagueCode === "NPB2軍") roleText = "2軍公式戦(130試合)";
    else roleText = "支配下戦力";
  }

  const termTags = [];
  const pushTermTag = (t) => {
    if (t && !termTags.includes(t) && termTags.length < 3) termTags.push(t);
  };
  if (offerObj.hasOptOut || /オプトアウト/.test(rawLabel)) pushTermTag(offerObj.optOutYear ? `${offerObj.optOutYear}年目オプトアウト` : "オプトアウト付");
  if (offerObj.hasNTC || /NTC|トレード拒否/.test(rawLabel)) pushTermTag("NTC");
  if (offerObj.isDeferredContract || /後払い/.test(rawLabel)) {
    pushTermTag(typeof offerObj.deferredTotal === "number" && offerObj.deferredTotal > 0
      ? `後払い総額${safeFormatEventMoney(offerObj.deferredTotal)}`
      : "年俸後払いあり");
  }
  if (signingBonusText && !(isOfferCard && (isSplitContract || isMinorOffer))) {
    pushTermTag(`契約金${signingBonusText}`);
  }
  if (offerObj.isUnder25Posting || /25歳未満ルール/.test(rawLabel)) pushTermTag("25歳未満ルール");
  if (!isMlbStructuredOffer && isSplitContract) pushTermTag("メジャー/マイナー連動");
  if (leagueCode === "KBO") {
    const kboGradeMatch = offerObj.kboFaGrade
      ? [null, String(offerObj.kboFaGrade)]
      : String(offerObj.tag || rawLabel).match(/([ABC])等級/);
    if (kboGradeMatch && kboGradeMatch[1]) pushTermTag(`${kboGradeMatch[1]}等級`);
  } else if (leagueCode === "CPBL") {
    const cpblGradeMatch = offerObj.cpblFaGrade
      ? [null, String(offerObj.cpblFaGrade)]
      : String(offerObj.tag || rawLabel).match(/([AB])級/);
    if (cpblGradeMatch && cpblGradeMatch[1]) pushTermTag(`${cpblGradeMatch[1]}級`);
    if (offerObj.is100NT || /10年破億/.test(rawLabel)) pushTermTag("10年破億級");
  }
  if (leagueCode === "KBO" || leagueCode === "CPBL") {
    const asianTagSrc = String(offerObj.tag || "");
    if (/ステップアップ/.test(asianTagSrc)) pushTermTag("ステップアップ");
    else if (/保留権放棄/.test(asianTagSrc)) pushTermTag("保留権放棄・自由契約");
    else if (/自由契約/.test(asianTagSrc)) pushTermTag("自由契約");
    else if (/母国復帰/.test(asianTagSrc)) pushTermTag("母国復帰");
  }
  if (isOfferCard && !isMlbStructuredOffer && termTags.length === 0) {
    if (offerObj.styleTag) pushTermTag(String(offerObj.styleTag));
    else if (parsedYearsNum >= 2) pushTermTag("複数年保証");
    else if (parsedYearsNum === 1) pushTermTag("単年契約");
  }

  // メリット／リスク／コレクション・縛りバッジ抽出（優先順位順に最大4個）
  const badges = [];
  const normalizeBadgeKey = (txt) => {
    const k = String(txt || "")
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F]/gu, "")
      .replace(/\s+/g, "")
      .trim();
    if (/^(?:主力確約|主力・中核保証)$/.test(k)) return "主力確約";
    if (/^最高額条件$/.test(k)) return "最高額条件";
    if (/^(?:12球団未所属|12球団未優勝|未所属球団|未制覇球団)$/.test(k)) return "球団制覇";
    if (/^(?:一生一球団継続|単一球団途切れ)$/.test(k)) return "単一球団";
    return k;
  };
  const pushBadge = (text, cls, prio = 50) => {
    const cleanText = String(text || "").trim();
    if (!cleanText) return;
    const bKey = normalizeBadgeKey(cleanText);
    if (!bKey || badges.some(b => b.text === cleanText || normalizeBadgeKey(b.text) === bKey)) return;
    badges.push({ text: cleanText, cls, prio });
  };

  if (isInsufficient) pushBadge("資金不足", "badge-danger", 5);
  else if (isExplicitDisabled) pushBadge(c.disabledReason ? String(c.disabledReason) : "選択不可", "badge-danger", 5);

  if (Array.isArray(c.badges)) {
    c.badges.forEach(b => {
      if (typeof b === "string" && b.trim()) pushBadge(b.trim(), "badge-neutral", 20);
      else if (b && b.text) pushBadge(String(b.text), b.cls || "badge-neutral", 20);
    });
  }
  if (Array.isArray(c.pros)) c.pros.forEach(pr => { if (pr) pushBadge(String(pr), "badge-positive", 20); });
  if (Array.isArray(c.cons)) c.cons.forEach(co => { if (co) pushBadge(String(co), "badge-warning", 20); });

  if (cost > 0) {
    const costLabel = `費用 ${safeFormatEventMoney(cost)}`;
    const isHighCost = currentFunds > 0 && cost > currentFunds * 0.5 && !isInsufficient;
    pushBadge(costLabel, isInsufficient ? "badge-danger" : (isHighCost ? "badge-warning" : "badge-neutral"), 22);
    if (isHighCost) pushBadge("資金注意", "badge-warning", 23);
  }

  if (isExitChoice) {
    if (/引退|セカンドキャリア/.test(rawLabel)) pushBadge("キャリア終了", "badge-danger", 10);
    else if (/自由契約/.test(rawLabel)) pushBadge("退団・自由契約", "badge-danger", 10);
    else if (/撤退|辞退|断念|見送/.test(rawLabel)) pushBadge("見送り・撤退", "badge-danger", 10);
    else pushBadge("要注意操作", "badge-danger", 10);
  } else if (!isBackAction) {
    // 契約形態リスク（最優先）
    if (!(leagueCode === "MLB" && isOfferCard)) {
      if (isIkusei) pushBadge("育成スタート", "badge-warning", 12);
      else if (isMinorOffer) pushBadge("マイナー契約", "badge-warning", 12);
      else if (isSplitContract) pushBadge("スプリット条件", "badge-warning", 12);
      else if (!isOfferCard && parsedYearsNum === 1 && ["contract", "fa", "transfer"].includes(phaseInfo.key)) pushBadge("単年契約", "badge-warning", 60);
    }

    // 球団制覇・縛り称号関連バッジ
    const ctxBadges = collectPlayerContextBadges({
      targetLeague: leagueCode,
      targetTeamKey: resolvedTeamKey,
      targetTeamName: resolvedTeamName,
      targetSalary: Number.isFinite(salaryNum) ? salaryNum : 0,
      isStayChoice,
      isTransferChoice: isOfferCard || (phaseInfo.key === "transfer" && !isStayChoice),
      isOffseasonPhase: phaseInfo.key === "offseason"
    });
    ctxBadges.forEach(b => {
      const pVal = /単一球団途切れ/.test(b.text)
        ? 14
        : (/12球団未所属|12球団未優勝|未所属球団|未制覇球団/.test(b.text) ? 32 : (/一生一球団継続/.test(b.text) ? 34 : 45));
      pushBadge(b.text, b.cls, pVal);
    });

    // メリット判定（オファーカード時は下の専用比較バッジと重複しないよう絞る）
    const curSalPlayer = typeof player !== "undefined" && player && typeof player.salary === "number" ? player.salary : 0;
    if (!isOfferCard && (offerObj.isNeedMatch || /補強最優先/.test(rawLabel))) pushBadge("補強最優先", "badge-positive", 25);
    if (!isOfferCard && /主力|主戦力|主軸|レギュラー(?:保証|確約)|起用確約|エース|4番|守護神/.test(`${offerObj.promisedRole || ""} ${!isMlbStructuredOffer ? roleText : ""} ${rawLabel}`)) {
      pushBadge("主力確約", "badge-positive", 28);
    }
    if (!isOfferCard && (!isMlbStructuredOffer || (!isMinorOffer && !isSplitContract)) && ((Number.isFinite(salaryNum) && curSalPlayer > 0 && salaryNum >= curSalPlayer * 1.15) || /^▲/.test(diffText) || /大幅昇給|大幅増|破格/.test(rawLabel))) {
      pushBadge("年俸UP", "badge-positive", 38);
    } else if (parsedYearsNum >= 2 && !isOfferCard) {
      pushBadge(`複数年(${parsedYearsNum}年)`, "badge-special", 42);
    }
    if (!isMlbStructuredOffer && (offerObj.hasOptOut || offerObj.hasNTC)) pushBadge("選手有利条項", "badge-positive", 44);

    if (!(isMlbStructuredOffer && (isMinorOffer || isSplitContract)) && ((Number.isFinite(salaryNum) && curSalPlayer > 0 && salaryNum < curSalPlayer * 0.9) || /^▼/.test(diffText) || /減俸|減額/.test(rawLabel))) {
      pushBadge("減額条件", "badge-warning", 48);
    }
    if (!isOfferCard && /競争激化|競争が激|定位置争い|控え/.test(rawLabel)) pushBadge("競争注意", "badge-warning", 55);
    if (/出来高|インセンティブ/.test(rawLabel)) pushBadge("出来高条件", "badge-warning", 55);
    if (/信頼低下|リスク|故障|ケガ.*リスク/.test(rawLabel)) pushBadge("リスク注意", "badge-warning", 55);

    // FA残留時の将来手形バッジ
    if (isStayChoice && /将来手形|指導者.*確約/.test(rawLabel)) {
      pushBadge("📜将来手形付", "badge-special", 11);
    }

    // Ver 4.30: FA・移籍オファー比較バッジ（①契約 ②起用 ③環境 の3軸から各最大1個＝計3個に厳選）
    if (isOfferCard && !isBackAction && !isExitChoice) {
      const isJpNat = (typeof player !== "undefined" && player && (player.nationality || "JP") === "JP");
      const isBatPlayer = typeof player !== "undefined" && player && !player.isPitcher;

      // 軸① 金額・契約の決め手（1個）
      let contractTag = null;
      if (offerObj.isHighestSalary || /最高額/.test(rawLabel)) {
        contractTag = { text: "💰最高年俸", cls: "badge-positive", prio: 8 };
      } else if (offerObj.isHighestTotal) {
        contractTag = { text: "💎最高総額", cls: "badge-positive", prio: 9 };
      } else if (offerObj.isLongestYears && parsedYearsNum >= 2) {
        contractTag = { text: `📅最長${parsedYearsNum}年`, cls: "badge-special", prio: 10 };
      } else if (/短期高額/.test(offerObj.styleTag || "")) {
        contractTag = { text: "🔥短期高額", cls: "badge-special", prio: 12 };
      } else if (/証明契約/.test(offerObj.styleTag || "")) {
        contractTag = { text: "🩺証明契約", cls: "badge-warning", prio: 12 };
      } else if (leagueCode === "MLB" && (isMinorOffer || isSplitContract || (parsedYearsNum === 1 && !offerObj.hasOptOut))) {
        contractTag = { text: "🌶️シビア単年", cls: "badge-warning", prio: 14 };
      } else if (Number.isFinite(salaryNum) && curSalPlayer > 0 && salaryNum >= curSalPlayer * 1.25) {
        contractTag = { text: "💰高年俸", cls: "badge-positive", prio: 15 };
      } else if (parsedYearsNum >= 2) {
        contractTag = { text: `📈${parsedYearsNum}年保証`, cls: "badge-special", prio: 16 };
      }
      if (contractTag) pushBadge(contractTag.text, contractTag.cls, contractTag.prio);

      // 軸② 起用・出場機会（1個）
      let roleTag = null;
      if (/エース|守護神格確約|主軸・不動/.test(offerObj.promisedRole || "")) {
        roleTag = { text: "👑主軸確約", cls: "badge-positive", prio: 17 };
      } else if (offerObj.isNeedMatch || /補強最優先/.test(rawLabel)) {
        roleTag = { text: "🎯補強最優先", cls: "badge-positive", prio: 18 };
      } else if (/競争/.test(offerObj.promisedRole || "") || (typeof offerObj.rivalRating === "number" && offerObj.rivalRating >= 68)) {
        roleTag = { text: "⚔️定位置争い", cls: "badge-warning", prio: 19 };
      } else if (typeof offerObj.rivalRating === "number" && offerObj.rivalRating <= 50) {
        roleTag = { text: "🚪出場機会◎", cls: "badge-positive", prio: 19 };
      } else if (/主力|主戦力|レギュラー(?:保証|確約)|スタメン確約/.test(`${offerObj.promisedRole || ""} ${rawLabel}`)) {
        roleTag = { text: "🛡️スタメン確約", cls: "badge-positive", prio: 20 };
      }
      if (roleTag) pushBadge(roleTag.text, roleTag.cls, roleTag.prio);

      // 軸③ チーム状況・球場環境（1個）
      let envTag = null;
      const contStr = String(offerObj.contenderLabel || "");
      if (/優勝候補/.test(contStr) || (leagueCode === "NPB" && /優勝|首位|強豪/.test(rawLabel))) {
        envTag = { text: "🏆優勝候補", cls: "badge-positive", prio: 21 };
      } else if (offerObj.hrLabel === "本塁打○") {
        envTag = { text: isBatPlayer ? "🏟️打者有利" : "🏟️被弾注意", cls: isBatPlayer ? "badge-positive" : "badge-warning", prio: 22 };
      } else if (offerObj.hrLabel === "本塁打△") {
        envTag = { text: isBatPlayer ? "🏟️広い球場" : "🏟️投手有利", cls: isBatPlayer ? "badge-neutral" : "badge-positive", prio: 22 };
      } else if (leagueCode === "NPB" && offerObj.leagueLabel === "パ" && isBatPlayer) {
        envTag = { text: "⚾DH制あり", cls: "badge-neutral", prio: 23 };
      } else if (/再建|育成期/.test(contStr)) {
        envTag = { text: "🌱再建期", cls: "badge-neutral", prio: 24 };
      } else if (/Aクラス/.test(contStr)) {
        envTag = { text: "📈Aクラス圏", cls: "badge-neutral", prio: 24 };
      } else if (leagueCode === "KBO" || leagueCode === "CPBL") {
        envTag = { text: !isJpNat ? "🚀MLB注目" : "🔥打高天国", cls: "badge-special", prio: 22 };
      }
      if (envTag) pushBadge(envTag.text, envTag.cls, envTag.prio);
    }
  }
  badges.sort((a, b) => (a.prio ?? 50) - (b.prio ?? 50));
  const maxBadges = 3;
  if (badges.length > maxBadges) badges.length = maxBadges;

  // 補足行は最大1〜2節の簡潔な1〜2行テキストへ整形（重複語句・長文を抑制）
  const stripNoteKey = (str) => String(str || "")
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F]/gu, "")
    .replace(/[【】\[\]()（）]/g, "")
    .replace(/\s+/g, "")
    .trim();
  const displayedNoteKeys = isOfferCard
    ? [
        slotTag,
        roleText,
        startStatusLabel,
        headTag,
        (leagueCode === "NPB" || leagueCode === "KBO" || leagueCode === "CPBL" || leagueCode === "NPB2軍") && yearsNum === 1 ? rivalCompText : "",
        (leagueCode === "NPB" || leagueCode === "KBO" || leagueCode === "CPBL" || leagueCode === "NPB2軍") && yearsNum === 1 && rivalCompText ? "定位置競争" : "",
        ...termTags,
        ...badges.map(b => b.text)
      ]
        .map(stripNoteKey)
        .filter(k => k.length >= 2)
    : [];
  const redundantOfferNoteRe = /^(?:単年(?:契約)?|複数年(?:契約|保証)?|マイナー(?:契約|招待)?(?:3A|2A|1A|R|DSL)?|招待選手|スプリット(?:変動|契約|条件)?|メジャー(?:保証|契約|\/マイナー連動)|オプトアウト付?|\d+年目オプトアウト|NTC|トレード拒否権?|25歳未満ルール|年俸後払い(?:あり)?|育成(?:・?単年|枠|契約|オファー|スタート|枠・支配下昇格狙い)?|支配下(?:・?単年|登録|戦力|選手契約|契約)?|支配下昇格狙い|一軍戦力|開幕メジャー|(?:3A|2A|1A|R|DSL)スタート|外国人枠(?:・育成契約|・主力助っ人)?|一般外国人枠|アジアクォーター枠|アジア枠|洋將枠|ローカル枠|育成洋將|NPB(?:\([セパ]\))?(?:・?(?:支配下|育成枠?))?|NPB2軍(?:・?(?:イースタン|ウエスタン|参入))?|イースタン(?:・?リーグ(?:参入)?)?|ウエスタン(?:・?リーグ(?:参入)?)?|2軍公式戦(?:\(130試合\))?|KBO(?:・?(?:ローカル枠|アジア枠|一般外国人枠))?|CPBL(?:・?(?:ローカル枠|洋將枠|育成洋將))?|NPB移籍|MLB|KBO|CPBL|セ|パ|セ・リーグ|パ・リーグ|古巣|元所属|補強ポジション合致|補強最優先|主力(?:確約|・中核保証|枠|助っ人)?|レジェンド助っ人|[ABC]等級|[AB]級|10年破億級(?:超大型契約)?|ステップアップ|保留権放棄・?自由契約|自由契約(?:\(1\/15(?:議約期限)?後\))?|1\/15(?:議約期限)?後|母国復帰|海外移籍|12球団未所属|12球団未優勝|未所属球団|未制覇球団|単一球団途切れ|一生一球団継続|定位置[:：]?(?:穴場|標準|激戦)(?:\(\d+\))?)$/;
  const filterOfferNoteSegment = (rawSeg) => {
    const trimmed = String(rawSeg || "").trim();
    if (!trimmed) return "";
    if (!isOfferCard) return trimmed;
    if (/^💬|「[^」]+」/.test(trimmed)) {
      const k = stripNoteKey(trimmed);
      return displayedNoteKeys.includes(k) ? "" : trimmed;
    }
    const subParts = trimmed.split(/\s*(?:\/|｜|\||・)\s*/).map(s => s.trim()).filter(Boolean);
    const kept = subParts.filter(part => {
      const key = stripNoteKey(part);
      if (!key) return false;
      if (redundantOfferNoteRe.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "年俸UP") && /^(?:大幅昇給|大幅増)$/.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "減額条件") && /^(?:減俸|減額|前年比減)$/.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "競争注意") && /^(?:競争激化|定位置争い)$/.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "補強最優先") && /^補強/.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "主力確約") && /^(?:主力|主戦力・起用確約|レギュラー(?:保証|確約))/.test(key)) return false;
      if (badges.some(b => normalizeBadgeKey(b.text) === "育成スタート") && /^育成/.test(key)) return false;
      if (displayedNoteKeys.some(dk => dk === key || (key.length >= 3 && dk.includes(key)) || (dk.length >= 4 && key.includes(dk)))) {
        return false;
      }
      return true;
    });
    if (kept.length === 0) return "";
    return kept.length === subParts.length ? trimmed : kept.join("・");
  };

  if (isMlbStructuredOffer) {
    const mlbTeamMetaParts = [];
    const pm = [offerObj.phaseShort, offerObj.marketLabel].filter(Boolean).join("・");
    if (pm) mlbTeamMetaParts.push(pm);
    if (offerObj.hrLabel) mlbTeamMetaParts.push(offerObj.hrLabel);
    if (typeof offerObj.rivalRating === "number" && typeof getRivalLabel === "function") {
      mlbTeamMetaParts.push(getRivalLabel(offerObj.rivalRating, true));
    }
    if (rawStartStatus === "MINORS" && offerObj.promoHint) {
      mlbTeamMetaParts.push(offerObj.promoHint);
    }
    if (mlbTeamMetaParts.length > 0 && !noteParts.includes(mlbTeamMetaParts.join(" / "))) {
      noteParts.push(mlbTeamMetaParts.join(" / "));
    }
  } else if (isOfferCard) {
    const prioritizedNotes = [];
    const pushPrioritizedNote = (rawSeg) => {
      const cleaned = filterOfferNoteSegment(rawSeg);
      if (!cleaned) return;
      const key = stripNoteKey(cleaned);
      if (!key) return;
      if (prioritizedNotes.some(existing => stripNoteKey(existing) === key)) return;
      prioritizedNotes.push(cleaned);
    };
    const scoutNotes = [];
    const otherLeftovers = [];
    leftoverNotes.forEach(n => {
      if (/^💬|「[^」]+」/.test(String(n || "").trim())) scoutNotes.push(n);
      else otherLeftovers.push(n);
    });
    // 要点（スカウト評・球団特徴）を優先して追加
    scoutNotes.forEach(pushPrioritizedNote);
    if (offerObj.identity) pushPrioritizedNote(offerObj.identity);
    noteParts.splice(0, noteParts.length).forEach(pushPrioritizedNote);
    otherLeftovers.forEach(pushPrioritizedNote);
    prioritizedNotes.forEach(pNote => noteParts.push(pNote));
  } else {
    if (offerObj.identity && !noteParts.includes(offerObj.identity)) noteParts.push(offerObj.identity);
    leftoverNotes.forEach(n => {
      if (n && !noteParts.includes(n)) noteParts.push(n);
    });
  }
  let note = noteParts.filter(Boolean).join(" / ");
  if (isOfferCard && note.length > 64) {
    const clippedParts = [];
    let totalLen = 0;
    for (let i = 0; i < noteParts.length && clippedParts.length < 2; i++) {
      const seg = String(noteParts[i] || "").trim();
      if (!seg) continue;
      const sepLen = clippedParts.length > 0 ? 3 : 0;
      const remain = 64 - totalLen - sepLen;
      if (remain <= 8) break;
      if (seg.length <= remain) {
        clippedParts.push(seg);
        totalLen += sepLen + seg.length;
      } else {
        clippedParts.push(`${seg.slice(0, remain - 1)}…`);
        totalLen += sepLen + remain;
        break;
      }
    }
    note = clippedParts.join(" / ");
  }

  const isMoveOrReturnChoice = Boolean(
    !isExitChoice &&
    hasContinueOrMoveIntent &&
    /自由契約|リリース|復帰|移籍|海外挑戦|アジア|独立|再起|トライアウト/.test(rawLabel)
  );
  let tone = "neutral";
  if (["neutral", "positive", "warning", "special", "exit", "gold"].includes(c.tone)) {
    tone = c.tone;
  } else if (isExitChoice) {
    tone = "exit";
  } else if (isOfferCard || parsedYearsNum >= 2 || isMoveOrReturnChoice || /MLB|ポスティング|FA宣言|FA行使|大型|メジャー契約/.test(rawLabel)) {
    tone = "special";
  } else if (badges.some(b => b.cls === "badge-positive") && !badges.some(b => b.cls === "badge-warning")) {
    tone = "positive";
  } else if (badges.some(b => b.cls === "badge-warning") || /保留|再交渉/.test(rawLabel)) {
    tone = "warning";
  }

  const hasAnySpec = Boolean(salaryText || yearsText || totalText || roleText || diffText);
  return {
    title,
    displayTeamTitle,
    headTag,
    leagueCode,
    slotTag,
    slotClass,
    teamColor,
    salaryText,
    salaryNum,
    majorSalaryText,
    majorSalaryNum,
    minorSalaryText,
    minorSalaryNum,
    signingBonusText,
    signingBonusNum,
    yearsText,
    yearsNum,
    totalText,
    totalNum,
    diffText,
    rivalCompText,
    rivalCompTone,
    roleText,
    startStatusLabel,
    isMlbStructuredOffer,
    salaryCellLabel: offerObj.isDeferredContract ? "即時年俸" : (leagueCode === "MLB" ? "年俸" : "提示年俸"),
    totalCellLabel: leagueCode === "MLB" ? "総額" : "契約総額",
    termTags,
    hasAnySpec,
    isSplitContract,
    isMinorOffer,
    isOfferCard,
    isUnifiedGroupSummary,
    isBackAction,
    isStayChoice,
    badges,
    note,
    tone,
    isExitChoice,
    isDisabled,
    isSelectedDefault: Boolean(c.selected || c.isSelected),
    rawLabel
  };
}

let _eventModalTail = Promise.resolve();

function triggerEvent(evData) {
  if (typeof activeDraftBroadcastCleanup === "function") {
    activeDraftBroadcastCleanup();
  }
  evData = typeof formatEventForRole === "function" ? formatEventForRole(evData) : evData;
  evData = evData && typeof evData === "object" ? evData : { title: "イベント", text: "", choices: [] };

  const choicesPre = Array.isArray(evData.choices) ? evData.choices : [];
  const currentFundsRawPre = typeof getFunds === "function" ? getFunds() : 0;
  const currentFundsPre = typeof currentFundsRawPre === "number" && Number.isFinite(currentFundsRawPre) ? currentFundsRawPre : 0;
  const ffDecision = typeof resolveFastForwardEventDecision === "function"
    ? resolveFastForwardEventDecision(evData)
    : ((isFastForwardMode && choicesPre.length === 1 && !evData.forceShow) ? { mode: "toast" } : { mode: "show" });

  // サクサク進行モード：一元ポリシーにより toast / skip 判定となった単発モーダルを自動通過
  if (ffDecision.mode !== "show" && choicesPre.length <= 1) {
    const c0 = choicesPre[0] && typeof choicesPre[0] === "object" ? choicesPre[0] : { label: String(choicesPre[0] ?? "OK"), value: true };
    const c0Cost = typeof c0.cost === "number" && Number.isFinite(c0.cost) ? c0.cost : 0;
    if (c0Cost <= currentFundsPre && !c0.disabled) {
      if (ffDecision.mode === "toast") {
        pushGameToast(evData.title || "📋 イベント通過", evData.text || evData.html || "");
      }
      return new Promise((resolve) => {
        setTimeout(() => {
          const result = c0.action ? c0.action() : c0.value;
          resolve(result);
        }, 0);
      });
    }
  }

  const prevTail = _eventModalTail;
  let releaseLock = null;
  _eventModalTail = new Promise((res) => { releaseLock = res; });

  return prevTail.then(() => new Promise((resolve) => {
    const safeReleaseLock = () => {
      if (releaseLock) {
        const rel = releaseLock;
        releaseLock = null;
        rel();
      }
    };
    try {
    const choices = Array.isArray(evData.choices) ? evData.choices : [];
    const currentFundsRaw = typeof getFunds === "function" ? getFunds() : 0;
    const currentFunds = typeof currentFundsRaw === "number" && Number.isFinite(currentFundsRaw) ? currentFundsRaw : 0;
    if (choices.length === 0) {
      if (releaseLock) {
        const rel = releaseLock;
        releaseLock = null;
        rel();
      }
      resolve(null);
      return;
    }

    const phaseInfo = detectEventPhaseInfo(evData);
    const parsedChoices = choices.map(ch => parseChoiceCardData(ch, evData, phaseInfo, currentFunds));
    const offerCards = parsedChoices.filter(p => p.isOfferCard);
    const offerCardsCount = offerCards.length;
    const specCardsCount = parsedChoices.filter(p => p.hasAnySpec && !p.isBackAction && !p.isExitChoice).length;
    const useOfferGrid = offerCardsCount >= 2 || (specCardsCount >= 2 && ["fa", "transfer", "offseason", "contract"].includes(phaseInfo.key));

    // 複数オファー比較時は最高総額（または最高年俸）カードを控えめに強調
    let bestOfferIdx = -1;
    if (offerCardsCount >= 2) {
      let bestScore = 0;
      parsedChoices.forEach((p, idx) => {
        if (!p.isOfferCard) return;
        const baseSc = Number.isFinite(p.totalNum) && p.totalNum > 0 ? p.totalNum : (Number.isFinite(p.salaryNum) ? p.salaryNum : 0);
        const bonusSc = Number.isFinite(p.signingBonusNum) && p.signingBonusNum > 0 ? p.signingBonusNum : 0;
        const sc = baseSc + bonusSc;
        if (sc > bestScore) {
          bestScore = sc;
          bestOfferIdx = idx;
        }
      });
    }

    const modalContent = document.querySelector("#eventModal .modal-content");
    if (modalContent) {
      modalContent.classList.toggle("modal-wide", Boolean(evData.wide || useOfferGrid));
      modalContent.setAttribute("data-phase", phaseInfo.key || "event");
      modalContent.classList.remove("event-tone-neutral", "event-tone-positive", "event-tone-warning", "event-tone-special", "event-tone-gold", "event-tone-danger", "event-tone-teal");
      modalContent.classList.add(`event-tone-${phaseInfo.tone}`);
    }

    const phaseRow = document.getElementById("eventPhaseRow");
    const phaseLbl = document.getElementById("eventPhaseLabel");
    const phaseMeta = document.getElementById("eventPhaseMeta");
    if (phaseRow && phaseLbl) {
      phaseLbl.textContent = `${phaseInfo.icon} ${phaseInfo.label}`;
      if (phaseMeta) {
        if (offerCardsCount >= 2) {
          phaseMeta.textContent = `${offerCardsCount}球団オファー比較`;
        } else if (typeof player !== "undefined" && player && player.name && ["contract", "fa", "transfer", "offseason"].includes(phaseInfo.key)) {
          const isAmateurMeta = Boolean(
            (typeof isAmateur !== "undefined" && isAmateur) ||
            (typeof currentPhase !== "undefined" && currentPhase === "amateur") ||
            (!(player.proYear > 0) && !player.teamKey && !player.leagueMode && typeof amateur !== "undefined" && amateur && amateur.stage)
          );
          phaseMeta.textContent = isAmateurMeta
            ? (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory ? amateur.backgroundHistory : "アマチュア")
            : `${player.leagueMode || "NPB"}${player.proYear ? ` ・ プロ${player.proYear}年目` : ""}`;
        } else {
          phaseMeta.textContent = "";
        }
      }
      phaseRow.style.display = "flex";
    }

    const hasPaidChoice = choices.some(c => c && typeof c.cost === "number" && Number.isFinite(c.cost) && c.cost > 0);
    const titleEl = document.getElementById("eventTitle");
    if (titleEl) {
      titleEl.innerText = evData.title !== undefined && evData.title !== null ? String(evData.title) : "";
    }

    const summaryEl = document.getElementById("eventSpecSummary");
    const summaryData = buildEventSummarySpecData(evData, phaseInfo, currentFunds, hasPaidChoice, parsedChoices);
    if (summaryEl) {
      if (summaryData) {
        const kpiHtml = summaryData.kpis.length > 0
          ? `<div class="event-spec-kpi-row ${summaryData.kpis.length === 2 ? "cols-2" : ""}">${summaryData.kpis.map(k => {
              const cardCls = k.tone === "primary" ? "is-primary" : (k.tone === "up" ? "is-up" : (k.tone === "down" ? "is-down" : ""));
              const valCls = k.tone === "up" ? "is-up" : (k.tone === "down" ? "is-down" : (k.tone === "primary" || k.tone === "special" ? "is-special" : ""));
              return `<div class="event-spec-kpi-card ${cardCls}"><span class="event-spec-kpi-lbl">${escapeEventModalHtml(k.label)}</span><span class="event-spec-kpi-val ${valCls}">${escapeEventModalHtml(k.value)}</span></div>`;
            }).join("")}</div>`
          : "";
        const gridHtml = summaryData.details.length > 0
          ? `<div class="event-spec-summary-grid">${summaryData.details.map(it => {
              const toneCls = it.tone === "positive" ? "is-positive" : (it.tone === "warning" ? "is-warning" : (it.tone === "special" ? "is-special" : ""));
              return `<div class="event-spec-kv"><span class="event-spec-k">${escapeEventModalHtml(it.label)}</span><span class="event-spec-v ${toneCls}">${escapeEventModalHtml(it.value)}</span></div>`;
            }).join("")}</div>`
          : "";
        const tagsHtml = summaryData.tags.length > 0
          ? `<div class="event-spec-tags">${summaryData.tags.map(tg => `<span class="event-spec-tag ${tg.cls || ""}">${escapeEventModalHtml(tg.text)}</span>`).join("")}</div>`
          : "";
        summaryEl.innerHTML = `<div class="event-spec-summary-head"><span>${escapeEventModalHtml(evData.summaryTitle || "📋 状況・条件サマリー")}</span></div>${kpiHtml}${gridHtml}${tagsHtml}`;
        summaryEl.style.display = "block";
      } else {
        summaryEl.innerHTML = "";
        summaryEl.style.display = "none";
      }
    }

    const textEl = document.getElementById("eventText");
    if (textEl) {
      if (evData.html) {
        textEl.style.whiteSpace = "normal";
        textEl.innerHTML = evData.html;
      } else {
        textEl.style.whiteSpace = "pre-line";
        const bodyTxt = evData.text !== undefined && evData.text !== null ? String(evData.text) : "";
        textEl.innerText = (hasPaidChoice && !summaryData)
          ? `${bodyTxt}\n\n💰 現在の所持金: ${safeFormatEventMoney(currentFunds)}`.trim()
          : bodyTxt;
      }
    }

    const choicesContainer = document.getElementById("eventChoices");
    let settled = false;
    if (choicesContainer) {
      choicesContainer.innerHTML = "";
      choicesContainer.classList.toggle("is-offer-grid", useOfferGrid);
      const isComparisonModal = specCardsCount >= 2 || offerCardsCount >= 2;
      const useDiffCol = isComparisonModal && parsedChoices.some(p => Boolean(p.diffText));

      parsedChoices.forEach((parsed, idx) => {
        const rawChoice = choices[idx] && typeof choices[idx] === "object"
          ? choices[idx]
          : { label: parsed.rawLabel, value: choices[idx] };
        const btn = document.createElement("button");
        btn.type = "button";
        const spanFull = useOfferGrid && !parsed.isOfferCard;
        const isHighlighted = idx === bestOfferIdx && offerCardsCount >= 2;
        btn.className = [
          "modal-choice-btn",
          `choice-tone-${parsed.tone}`,
          parsed.isOfferCard ? "is-offer-card" : "",
          isHighlighted ? "is-highlighted-offer" : "",
          parsed.isSelectedDefault ? "is-selected" : "",
          spanFull ? "choice-span-full" : ""
        ].filter(Boolean).join(" ");

        if (parsed.isOfferCard && parsed.teamColor) {
          btn.style.setProperty("--offer-team-color", parsed.teamColor);
        }
        if (parsed.rawLabel) {
          btn.title = parsed.rawLabel;
        }

        if (parsed.isOfferCard) {
          // 統一3段オファーカード（全オファー同一順序・同一構造）
          const topSlotHtml = parsed.slotTag
            ? `<span class="offer-slot-pill ${parsed.slotClass || ""}">${escapeEventModalHtml(parsed.slotTag)}</span>`
            : "";
          const topHtml = `
            <div class="offer-card-top">
              <div class="offer-team-wrap">
                <span class="offer-team-dot"></span>
                <span class="offer-team-name">${escapeEventModalHtml(parsed.displayTeamTitle || parsed.title)}</span>
              </div>
              <div class="offer-top-right">${topSlotHtml}</div>
            </div>
          `;

          const yrCellVal = parsed.yearsText || "—";
          let specsHtml = "";
          if ((parsed.isSplitContract || parsed.isMinorOffer) && (parsed.majorSalaryText || parsed.minorSalaryText)) {
            const majCellVal = parsed.majorSalaryText || "—";
            const minCellVal = parsed.minorSalaryText || parsed.salaryText || "—";
            const bonusSubHtml = parsed.signingBonusText
              ? `<div style="grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; border-top:1px dashed #e2e8f0; padding-top:3px; margin-top:1px; font-size:11px; font-variant-numeric:tabular-nums;"><span style="color:#64748b; font-weight:700;">契約金</span><span style="color:#b45309; font-weight:800;">${escapeEventModalHtml(parsed.signingBonusText)}</span></div>`
              : "";
            specsHtml = `
              <div class="offer-card-specs">
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">メジャー時</span>
                  <span class="offer-spec-val ${majCellVal === "—" ? "is-muted" : "is-salary"}">${escapeEventModalHtml(majCellVal)}</span>
                </div>
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">マイナー時</span>
                  <span class="offer-spec-val ${minCellVal === "—" ? "is-muted" : ""}">${escapeEventModalHtml(minCellVal)}</span>
                </div>
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">契約年数</span>
                  <span class="offer-spec-val ${yrCellVal === "—" ? "is-muted" : ""}">${escapeEventModalHtml(yrCellVal)}</span>
                </div>
                ${bonusSubHtml}
              </div>
            `;
          } else {
            const salCellVal = parsed.salaryText || "—";
            const salLbl = parsed.salaryCellLabel || "提示年俸";
            let thirdLbl = parsed.totalCellLabel || "契約総額";
            let thirdVal = parsed.totalText || "—";
            let thirdCls = thirdVal === "—" ? "is-muted" : "is-total";
            if ((parsed.leagueCode === "NPB" || parsed.leagueCode === "KBO" || parsed.leagueCode === "CPBL" || parsed.leagueCode === "MLB" || parsed.leagueCode === "NPB2軍") && parsed.yearsNum === 1) {
              if (parsed.rivalCompText) {
                thirdLbl = "定位置競争";
                thirdVal = parsed.rivalCompText;
                thirdCls = parsed.rivalCompTone || "";
              } else if (parsed.diffText) {
                thirdLbl = "年俸増減";
                thirdVal = parsed.diffText;
                thirdCls = /^▲|^\+/.test(thirdVal) ? "is-up" : (/^▼|^-/.test(thirdVal) ? "is-down" : "");
              } else {
                thirdLbl = "定位置競争";
                thirdVal = "標準";
                thirdCls = "";
              }
            } else if (useDiffCol && parsed.diffText && !parsed.totalText) {
              thirdLbl = "年俸増減";
              thirdVal = parsed.diffText;
              thirdCls = /^▲|^\+/.test(thirdVal) ? "is-up" : (/^▼|^-/.test(thirdVal) ? "is-down" : "");
            }
            const subItems = [];
            if (thirdLbl !== "年俸増減" && parsed.diffText) {
              const isSameLgDiff = typeof player !== "undefined" && player && parsed.leagueCode && player.leagueMode === parsed.leagueCode;
              const diffSubLbl = isSameLgDiff ? (parsed.yearsNum >= 2 ? "前年比(単年)" : "前年比") : "現年俸比";
              const diffSubCls = /^▲|^\+/.test(parsed.diffText) ? "is-up" : (/^▼|^-/.test(parsed.diffText) ? "is-down" : "");
              subItems.push(`<span class="offer-spec-sub-item"><span class="offer-spec-sub-lbl">${diffSubLbl}</span> <span class="offer-spec-sub-val ${diffSubCls}">${escapeEventModalHtml(parsed.diffText)}</span></span>`);
            }
            if (parsed.signingBonusText) {
              subItems.push(`<span class="offer-spec-sub-item"><span class="offer-spec-sub-lbl">契約金</span> <span class="offer-spec-sub-val is-total">${escapeEventModalHtml(parsed.signingBonusText)}</span></span>`);
            }
            const specSubRowHtml = subItems.length > 0
              ? `<div class="offer-spec-subrow">${subItems.join("")}</div>`
              : "";
            specsHtml = `
              <div class="offer-card-specs">
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">${escapeEventModalHtml(salLbl)}</span>
                  <span class="offer-spec-val ${salCellVal === "—" ? "is-muted" : "is-salary"}">${escapeEventModalHtml(salCellVal)}</span>
                </div>
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">契約年数</span>
                  <span class="offer-spec-val ${yrCellVal === "—" ? "is-muted" : ""}">${escapeEventModalHtml(yrCellVal)}</span>
                </div>
                <div class="offer-spec-cell">
                  <span class="offer-spec-lbl">${escapeEventModalHtml(thirdLbl)}</span>
                  <span class="offer-spec-val ${thirdCls}">${escapeEventModalHtml(thirdVal)}</span>
                </div>
                ${specSubRowHtml}
              </div>
            `;
          }

          const stripLeadEmoji = (str) => String(str || "")
            .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu, "")
            .trim();
          const renderBadges = ((isHighlighted && !parsed.badges.some(b => /最高額条件/.test(b.text)))
            ? [...parsed.badges, { text: "最高額条件", cls: "badge-positive", prio: 24 }]
                .sort((a, b) => (a.prio ?? 50) - (b.prio ?? 50))
                .slice(0, 3)
            : parsed.badges).map(b => ({ ...b, text: stripLeadEmoji(b.text) || b.text }));
          const cleanRoleText = stripLeadEmoji(parsed.roleText || "") || "チーム査定";
          const rolePillText = parsed.startStatusLabel
            ? parsed.startStatusLabel
            : `役割: ${cleanRoleText}`;
          const termsHtml = `
            <div class="offer-role-terms">
              <span class="offer-role-pill">${escapeEventModalHtml(rolePillText)}</span>
              ${parsed.termTags.map(t => `<span class="offer-term-pill">${escapeEventModalHtml(stripLeadEmoji(t) || t)}</span>`).join("")}
            </div>
          `;
          const badgeRowHtml = renderBadges.length > 0
            ? `<div class="choice-badge-row">${renderBadges.map(b => `<span class="choice-badge ${b.cls}">${escapeEventModalHtml(b.text)}</span>`).join("")}</div>`
            : "";
          const noteHtml = parsed.note
            ? `<div class="choice-row-note">${escapeEventModalHtml(parsed.note)}</div>`
            : "";
          const bottomHtml = `<div class="offer-card-bottom">${termsHtml}${badgeRowHtml}${noteHtml}</div>`;

          btn.innerHTML = `${topHtml}${specsHtml}${bottomHtml}`;
        } else {
          // 一般選択肢・契約更改・グループ選択・戻る/引退カード
          const headTagHtml = parsed.headTag
            ? `<span class="choice-head-tag ${parsed.isExitChoice ? "is-exit" : (parsed.tone === "special" ? "is-special" : "")}">${escapeEventModalHtml(parsed.headTag)}</span>`
            : "";
          const headHtml = `<div class="choice-row-head"><span class="choice-title">${escapeEventModalHtml(parsed.title)}</span>${headTagHtml}</div>`;

          let specGridHtml = "";
          const showSpecGrid = parsed.hasAnySpec && !parsed.isBackAction && !parsed.isExitChoice &&
            ([parsed.salaryText, parsed.yearsText, parsed.totalText, parsed.roleText, parsed.diffText].filter(Boolean).length >= 2);
          if (showSpecGrid) {
            const cells = [];
            if (parsed.salaryText) cells.push({ lbl: "提示年俸", val: parsed.salaryText });
            if (parsed.yearsText) cells.push({ lbl: "契約年数", val: parsed.yearsText });
            if (parsed.diffText) {
              const dCls = /^▲|^\+/.test(parsed.diffText) ? "is-up" : (/^▼|^-/.test(parsed.diffText) ? "is-down" : "");
              cells.push({ lbl: "年俸増減", val: parsed.diffText, cls: dCls });
            }
            if (parsed.totalText && parsed.yearsNum >= 2) {
              cells.push({ lbl: "契約総額", val: parsed.totalText, cls: "is-total" });
            }
            if (parsed.roleText) cells.push({ lbl: "期待役割", val: parsed.roleText });
            const colsCls = cells.length === 2 ? "cols-2" : (cells.length === 3 ? "cols-3" : "");
            const cellsHtml = cells.map(cell => {
              const valCls = cell.val === "—" ? "is-muted" : (cell.cls || "");
              return `<div class="choice-spec-item"><span class="choice-spec-lbl">${escapeEventModalHtml(cell.lbl)}</span><span class="choice-spec-val ${valCls}">${escapeEventModalHtml(cell.val)}</span></div>`;
            }).join("");
            specGridHtml = `<div class="choice-spec-grid ${colsCls}">${cellsHtml}</div>`;
          } else if (parsed.hasAnySpec && !parsed.isBackAction) {
            if (parsed.salaryText) parsed.badges.unshift({ text: `年俸 ${parsed.salaryText}`, cls: "badge-special" });
            if (parsed.yearsText) parsed.badges.unshift({ text: parsed.yearsText, cls: "badge-neutral" });
            if (parsed.diffText) parsed.badges.unshift({ text: parsed.diffText, cls: /^▲|^\+/.test(parsed.diffText) ? "badge-positive" : (/^▼|^-/.test(parsed.diffText) ? "badge-warning" : "badge-neutral") });
            if (parsed.roleText) parsed.badges.unshift({ text: parsed.roleText, cls: "badge-neutral" });
          }

          const badgeRowHtml = parsed.badges.length > 0
            ? `<div class="choice-badge-row">${parsed.badges.slice(0, 4).map(b => `<span class="choice-badge ${b.cls}">${escapeEventModalHtml(b.text)}</span>`).join("")}</div>`
            : "";
          const metaHtml = (specGridHtml || badgeRowHtml)
            ? `<div class="choice-row-meta">${specGridHtml}${badgeRowHtml}</div>`
            : "";
          const noteHtml = parsed.note
            ? `<div class="choice-row-note">${escapeEventModalHtml(parsed.note)}</div>`
            : "";

          btn.innerHTML = `${headHtml}${metaHtml}${noteHtml}`;
        }

        if (parsed.isDisabled) {
          btn.disabled = true;
        } else {
          btn.onclick = () => {
            if (settled) return;
            settled = true;
            choicesContainer.querySelectorAll(".modal-choice-btn").forEach(el => {
              el.disabled = true;
              el.classList.remove("is-selected");
            });
            btn.classList.add("is-selected");
            const closeDelay = isFastForwardMode ? 0 : 60;
            setTimeout(() => {
              const modalEl = document.getElementById("eventModal");
              if (modalEl) modalEl.style.display = "none";
              const result = typeof rawChoice.action === "function" ? rawChoice.action() : rawChoice.value;
              if (releaseLock) {
                const rel = releaseLock;
                releaseLock = null;
                rel();
              }
              resolve(result);
            }, closeDelay);
          };
        }
        choicesContainer.appendChild(btn);
      });
    } else {
      if (releaseLock) {
        const rel = releaseLock;
        releaseLock = null;
        rel();
      }
      resolve(null);
      return;
    }

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    const modalEl = document.getElementById("eventModal");
    if (modalEl) modalEl.style.display = "flex";
    } catch (err) {
      console.error("[triggerEvent] modal render error:", err);
      const modalEl = document.getElementById("eventModal");
      if (modalEl) modalEl.style.display = "none";
      safeReleaseLock();
      resolve(null);
    }
  }));
}

function showAlertModal(title, text, btnLabel = "OK", extraOpts = null) {
  const opts = (extraOpts && typeof extraOpts === "object") ? extraOpts : {};
  return triggerEvent({
    ...opts,
    title,
    text,
    choices: [{ label: btnLabel, value: true }]
  });
}

function showConfirmModal(title, text, okLabel = "はい", cancelLabel = "いいえ", extraOpts = null) {
  const opts = (extraOpts && typeof extraOpts === "object") ? extraOpts : {};
  const okChoice = opts.okChoiceOpts && typeof opts.okChoiceOpts === "object"
    ? { ...opts.okChoiceOpts, label: okLabel, value: true }
    : { label: okLabel, value: true };
  const cancelChoice = opts.cancelChoiceOpts && typeof opts.cancelChoiceOpts === "object"
    ? { ...opts.cancelChoiceOpts, label: cancelLabel, value: false }
    : { label: cancelLabel, value: false };
  return triggerEvent({
    ...opts,
    title,
    text,
    choices: [okChoice, cancelChoice]
  });
}

let activeDraftBroadcastCleanup = null;

function showDraftBroadcastModal(steps, titleText = "📺 プロ野球ドラフト会議 中継", options = {}) {
  if (typeof isFastForwardMode !== "undefined" && isFastForwardMode) {
    return Promise.resolve();
  }
  const normalizedSteps = Array.isArray(steps)
    ? steps
        .map(item => {
          if (typeof item === "string") {
            const txt = item.trim();
            if (!txt) return null;
            const isDecision = /🎊|🔥\s*【外れ1位】|🌱\s*【育成ドラフト/.test(txt);
            const isSnubEnd = /全12球団の選択を終了|指名はなし|指名なし/.test(txt);
            const isHighlight = isDecision || isSnubEnd || /📢|✉️|📩|🌱\s*支配下での指名はなし|全12球団が支配下|全球団、支配下選手の選択を終了/.test(txt);
            return { text: txt, isDecision, isSnubEnd, isHighlight };
          }
          if (item && typeof item === "object" && item.text) {
            const txt = String(item.text).trim();
            if (!txt) return null;
            const isDecision = Boolean(item.isDecision || item.decision);
            const isSnubEnd = Boolean(item.isSnubEnd || item.snubEnd);
            const isHighlight = Boolean(isDecision || isSnubEnd || item.highlight || item.isHighlight);
            return { text: txt, isDecision, isSnubEnd, isHighlight };
          }
          return null;
        })
        .filter(Boolean)
    : [];

  if (normalizedSteps.length === 0) {
    return Promise.resolve();
  }

  if (typeof activeDraftBroadcastCleanup === "function") {
    activeDraftBroadcastCleanup();
  }

  return new Promise((resolve) => {
    let settled = false;
    let timerId = null;

    const cleanup = (shouldCloseModal = true) => {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (activeDraftBroadcastCleanup === forceAbort) {
        activeDraftBroadcastCleanup = null;
      }
      if (shouldCloseModal) {
        const modalEl = document.getElementById("eventModal");
        if (modalEl) modalEl.style.display = "none";
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup(true);
      resolve();
    };

    const forceAbort = () => {
      if (settled) return;
      settled = true;
      cleanup(true);
      resolve();
    };
    activeDraftBroadcastCleanup = forceAbort;

    const modalContent = document.querySelector("#eventModal .modal-content");
    if (modalContent) {
      modalContent.classList.remove("modal-wide");
      modalContent.setAttribute("data-phase", "draft");
      modalContent.classList.remove("event-tone-neutral", "event-tone-positive", "event-tone-warning", "event-tone-special", "event-tone-gold", "event-tone-danger", "event-tone-teal");
      modalContent.classList.add("event-tone-special");
    }

    const phaseRow = document.getElementById("eventPhaseRow");
    const phaseLbl = document.getElementById("eventPhaseLabel");
    const phaseMeta = document.getElementById("eventPhaseMeta");
    if (phaseRow && phaseLbl) {
      phaseLbl.textContent = "📡 ドラフト会議 ライブ中継";
      if (phaseMeta) phaseMeta.textContent = "LIVE";
      phaseRow.style.display = "flex";
    }

    const titleEl = document.getElementById("eventTitle");
    if (titleEl) {
      titleEl.innerText = titleText !== undefined && titleText !== null
        ? String(titleText)
        : "📺 プロ野球ドラフト会議 中継";
    }

    const summaryEl = document.getElementById("eventSpecSummary");
    if (summaryEl) {
      summaryEl.innerHTML = "";
      summaryEl.style.display = "none";
    }

    const textEl = document.getElementById("eventText");
    let logListEl = null;
    let statusBadgeEl = null;
    if (textEl) {
      textEl.style.whiteSpace = "normal";
      textEl.innerHTML = `
        <div style="background:linear-gradient(180deg, #0b1220 0%, #111c33 100%); border:1px solid #334155; border-radius:10px; overflow:hidden; box-shadow:inset 0 1px 0 rgba(255,255,255,0.06);">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; background:#090f1a; border-bottom:1px solid #1e293b; font-size:12px;">
            <span style="color:#94a3b8; font-weight:700; letter-spacing:0.04em;">DRAFT BROADCAST BOARD</span>
            <span id="draftBroadcastLiveBadge" style="display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; background:rgba(239,68,68,0.18); color:#fca5a5; font-weight:700; font-size:11px;">🔴 LIVE 中継中</span>
          </div>
          <div id="draftBroadcastLogList" style="max-height:280px; min-height:170px; overflow-y:auto; padding:10px 12px; display:flex; flex-direction:column; gap:6px;"></div>
        </div>
      `;
      logListEl = document.getElementById("draftBroadcastLogList");
      statusBadgeEl = document.getElementById("draftBroadcastLiveBadge");
    }

    const choicesContainer = document.getElementById("eventChoices");
    let actionBtn = null;
    if (choicesContainer) {
      choicesContainer.innerHTML = "";
      choicesContainer.classList.remove("is-offer-grid");
      actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "modal-choice-btn choice-tone-neutral";
      actionBtn.style.textAlign = "center";
      actionBtn.style.fontWeight = "700";
      actionBtn.textContent = "⏩ 結果までスキップ";
      actionBtn.onclick = () => finish();
      choicesContainer.appendChild(actionBtn);
    }

    const appendStep = (step) => {
      if (!logListEl || !step) return;
      const row = document.createElement("div");
      const isIkuseiDecision = step.isDecision && /🌱/.test(step.text);
      if (step.isSnubEnd) {
        row.style.cssText = "padding:8px 10px; border-radius:6px; background:rgba(239,68,68,0.16); border-left:4px solid #f87171; color:#fecaca; font-size:14px; font-weight:700; line-height:1.5;";
      } else if (step.isDecision) {
        row.style.cssText = isIkuseiDecision
          ? "padding:8px 10px; border-radius:6px; background:rgba(16,185,129,0.16); border-left:4px solid #34d399; color:#6ee7b7; font-size:14px; font-weight:700; line-height:1.5;"
          : "padding:8px 10px; border-radius:6px; background:rgba(250,204,21,0.14); border-left:4px solid #fbbf24; color:#fde047; font-size:14px; font-weight:700; line-height:1.5;";
      } else if (step.isHighlight) {
        row.style.cssText = "padding:6px 10px; border-radius:6px; background:rgba(56,189,248,0.10); border-left:3px solid #38bdf8; color:#bae6fd; font-size:13px; font-weight:600; line-height:1.5;";
      } else {
        row.style.cssText = "padding:5px 10px; border-radius:6px; background:rgba(255,255,255,0.03); border-left:3px solid #475569; color:#e2e8f0; font-size:13px; font-weight:400; line-height:1.5;";
      }
      row.innerHTML = escapeEventModalHtml(step.text);
      logListEl.appendChild(row);
      logListEl.scrollTop = logListEl.scrollHeight;
    };

    const markBroadcastCompleted = () => {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (statusBadgeEl) {
        statusBadgeEl.style.background = options.isSnub ? "rgba(248,113,113,0.18)" : "rgba(16,185,129,0.18)";
        statusBadgeEl.style.color = options.isSnub ? "#fca5a5" : "#6ee7b7";
        statusBadgeEl.textContent = options.doneBadgeText || "✅ 速報完了";
      }
      if (phaseMeta) {
        phaseMeta.textContent = options.doneMetaText || "指名確定";
      }
      if (actionBtn) {
        actionBtn.className = options.isSnub ? "modal-choice-btn choice-tone-warning" : "modal-choice-btn choice-tone-special";
        actionBtn.textContent = options.doneButtonText || "🎤 指名結果・交渉権を確認する";
      }
    };

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    const modalEl = document.getElementById("eventModal");
    if (modalEl) modalEl.style.display = "flex";

    let stepIdx = 0;
    appendStep(normalizedSteps[stepIdx++]);

    if (stepIdx >= normalizedSteps.length) {
      markBroadcastCompleted();
    } else {
      timerId = setInterval(() => {
        if (settled) {
          cleanup(false);
          return;
        }
        if (stepIdx < normalizedSteps.length) {
          appendStep(normalizedSteps[stepIdx++]);
        }
        if (stepIdx >= normalizedSteps.length) {
          markBroadcastCompleted();
        }
      }, 600);
    }
  });
}

/**
 * NPBドラフト「指名漏れ」時に、支配下1位〜選択終了→育成ドラフト→全日程終了までを
 * ライブ中継風に段階表示する共通演出関数。
 */
async function playNpbDraftSnubBroadcast(opts = {}) {
  if (typeof isFastForwardMode !== "undefined" && isFastForwardMode) {
    return;
  }
  const stageLabel = opts.stageLabel || "候補";
  const scoutPt = typeof opts.scoutPt === "number" ? opts.scoutPt : (typeof amateur !== "undefined" && amateur && typeof amateur.scoutPoint === "number" ? amateur.scoutPoint : 25);
  const posLabel = opts.posName || (typeof player !== "undefined" && player ? (player.posName || (player.isPitcher ? "投手" : "野手")) : "選手");
  const candName = (typeof player !== "undefined" && player && player.name) ? player.name : "候補者";

  let qTeamNames = [];
  const _resolveQTeamName = (tk, fallback) => (tk && typeof getEraTeamName === "function" ? getEraTeamName(tk) : null) || (tk && typeof teamsData !== "undefined" && teamsData[tk]?.name) || fallback || "";
  if (Array.isArray(opts.qTeams) && opts.qTeams.length > 0) {
    qTeamNames = opts.qTeams.map(q => (typeof q === "string" ? q : _resolveQTeamName(q && q.teamKey, q && q.name))).filter(Boolean);
  } else if (typeof amateur !== "undefined" && amateur && amateur.draftQuestionnaires && Array.isArray(amateur.draftQuestionnaires.teams) && typeof teamsData !== "undefined") {
    qTeamNames = [...new Set(amateur.draftQuestionnaires.teams.map(qt => qt && qt.teamKey && _resolveQTeamName(qt.teamKey, "")).filter(Boolean))];
  }

  const steps = [
    `🎙️ 【${stageLabel}】本年のNPBプロ野球ドラフト会議 生中継が始まりました。`,
    scoutPt >= 50
      ? `📸 中継カメラが${candName}の待機室をとらえる…事前評価は高く、上位〜中位での指名はなるか。`
      : (scoutPt >= 32
        ? `📋 ${qTeamNames.length > 0 ? `調査書のあった${qTeamNames.slice(0, 2).join("・")}などの` : "各球団の"}動向を見守りながら、支配下中位〜下位での指名を静かに待つ。`
        : "⏳ 支配下下位〜育成枠でのサプライズ指名を信じ、緊張の面持ちでモニターを見つめる。"),
    "📢 【支配下 1〜3巡目】12球団の1位入札・上位指名が確定。まだ名前は呼ばれない……",
    qTeamNames.length > 0
      ? `😰 【支配下 4巡目〜】他球団が次々と同ポジション（${posLabel}）を指名。調査書のあった${qTeamNames[0]}も別選手を選択……`
      : `😰 【支配下 4巡目〜】同ポジション（${posLabel}）の指名が相次ぎ、各球団の残り枠が狭まっていく……`,
    { text: "🔕 「全球団、支配下選手の選択を終了いたしました…」——支配下での名前は呼ばれず、舞台は育成ドラフトへ。", isHighlight: true },
    opts.isLowIndie
      ? "🌱 【育成ドラフト 1巡目〜最終巡目】育成指名が次々と進む中、下位リーグからの逆転指名を祈り待つが……"
      : "🌱 【育成ドラフト 1巡目〜最終巡目】育成1巡目から順に名前が読み上げられていく中、選択終了を告げる球団が相次ぐ……",
    { text: "📭 「これをもって、本年のプロ野球ドラフト会議・全12球団の選択を終了いたします」", isSnubEnd: true }
  ];

  await showDraftBroadcastModal(
    steps,
    opts.titleText || "📺 NPBプロ野球ドラフト会議 生中継",
    {
      isSnub: true,
      doneMetaText: "全日程終了",
      doneBadgeText: "📋 中継終了",
      doneButtonText: "📋 指名結果・今後を確認する"
    }
  );
}

function isImportantEventResult(evTitle, resultText, explicitOutcome = null) {
  if (explicitOutcome) return true;
  const combined = `${evTitle || ""} ${resultText || ""}`;
  return /長期離脱|重症|手術|全治|登録抹消|骨折|靭帯|肉離れ|戦線離脱|大怪我|精密検査|支配下登録|支配下昇格|ドラフト|FA権|トレード|契約更改|自由契約|戦力外|ポスティング|メジャー挑戦|移籍|引退|解雇|改造|転向|名球会/.test(combined);
}

function showEventResultModal(evTitle, resultText, explicitOutcome = null) {
  const txt = String(resultText || "");
  let isFailure = false;
  let isSuccess = false;
  if (explicitOutcome === "FAIL") {
    isFailure = true;
  } else if (explicitOutcome === "SUCCESS" || explicitOutcome === "GREAT") {
    isSuccess = true;
  } else if (/【大成功】|【成功】/.test(txt)) {
    isSuccess = true;
  } else {
    const failCheckTxt = txt.replace(/リスク[^\n。、]*低下/g, "");
    isFailure = /失敗|アクシデント|離脱|ダウン|低下|裏目|落として|崩し|炎上|悪化|スランプ|痛め|不振|絶不調|重荷|空回り|おろそか|迷走|失って|オーバーウェイト|痛感|悔や|見送り|却下/.test(failCheckTxt)
      && !/ケガ防止|ケガ予防|離脱なし|不振脱出|スランプ脱出|絶好調|万全/.test(txt);
    isSuccess = !isFailure && /成功|上昇|アップ|UP|覚醒|開眼|突破|完全吸収|絶好調|獲得|習得|伸び|回復|改善|プラス|\+\d/i.test(txt);
  }

  // 通常イベント（能力増減・調子・支持率など）はモーダルを出さず右上トースト＋ログ追記のみで即進行
  if (!isImportantEventResult(evTitle, txt, explicitOutcome)) {
    const toastTitle = isFailure
      ? `❌ ${evTitle}`
      : (isSuccess ? `✨ ${evTitle}` : `📋 ${evTitle}`);
    pushGameToast(toastTitle, txt);
    return Promise.resolve(true);
  }

  let badgeHtml = `<div style="display:inline-block; padding:4px 12px; border-radius:999px; font-weight:bold; font-size:13px; margin-bottom:10px; background:#edf2f7; color:#4a5568;">📋 イベント結果</div>`;
  let modalTitle = `📋 結果：${evTitle}`;
  if (isFailure) {
    badgeHtml = `<div style="display:inline-block; padding:4px 12px; border-radius:999px; font-weight:bold; font-size:13px; margin-bottom:10px; background:#fed7d7; color:#c53030;">❌ 失敗・アクシデント</div>`;
    modalTitle = `❌ 結果（失敗）：${evTitle}`;
  } else if (isSuccess) {
    badgeHtml = `<div style="display:inline-block; padding:4px 12px; border-radius:999px; font-weight:bold; font-size:13px; margin-bottom:10px; background:#c6f6d5; color:#22543d;">✨ 大成功・好結果！</div>`;
    modalTitle = `✨ 結果（成功）：${evTitle}`;
  }

  return triggerEvent({
    title: modalTitle,
    html: `${badgeHtml}<div style="line-height:1.6; font-size:14px;">${txt}</div>`,
    choices: [{ label: "確認する", value: true }]
  });
}

/**
 * シーズン終了時に年間成績と月別成績をポップアップ表示する。
 */
function getTypeCardEntries(isPitcher) {
  if (isPitcher) {
    return [
      { value: "powerPitcher",    title: "🔥 速球派",          desc: "球速○・剛速球型" },
      { value: "controlPitcher",  title: "🎯 技巧派",          desc: "制球と守備○" },
      { value: "sinkerAce",       title: "🌀 軟投派",          desc: "変化球○・多彩な球種" },
      { value: "ironman",         title: "💪 本格派",          desc: "スタミナと回復○" },
      { value: "doctorK",         title: "⚡ ドクターK型",     desc: "球速と変化球○" },
      { value: "allRoundPitcher", title: "⚖️ バランス型",      desc: "総合力○・万能型" },
      { value: "groundballer",    title: "🧱 省エネ職人",       desc: "制球・スタミナ・守備○" },
      { value: "trickster",       title: "🪄 変則魔球マスター", desc: "変化球極振り・変則向き" }
    ];
  }
  return [
    { value: "slugger",    title: "💥 スラッガー",         desc: "パワー○・長距離砲" },
    { value: "contact",    title: "🏏 アベレージヒッター", desc: "ミートと選球眼○" },
    { value: "speedstar",  title: "🏃 スピードスター",     desc: "走力○・盗塁と守備範囲" },
    { value: "defender",   title: "🛡️ 守備職人",           desc: "守備と肩力○" },
    { value: "athlete",    title: "🌟 アスリート",         desc: "身体能力○・走攻守型" },
    { value: "allRounder", title: "⚖️ バランス型",         desc: "総合力○・万能型" },
    { value: "obpMaster",  title: "👁️ 出塁の鬼",           desc: "選球眼極振り" },
    { value: "powerSpeed", title: "⚡ 核弾頭スラッガー",   desc: "パワー＆走力" }
  ];
}

function renderCreateTypeCards(isPitcher) {
  const typeSelect = document.getElementById("inputType");
  const container = document.getElementById("typeQuickCards");
  if (!typeSelect || !container) return;
  const entries = getTypeCardEntries(isPitcher);
  const curVal = typeSelect.value;
  container.innerHTML = entries.map(e => `
    <button type="button" class="type-select-card ${e.value === curVal ? "selected" : ""}" onclick="selectCreateType('${e.value}')">
      <span class="t-title">${e.title}</span>
      <span class="t-desc">${e.desc}</span>
    </button>
  `).join("");
}

const PITCH_FORM_FEATURES = {
  OVER: { label: "オーバースロー", desc: "球速上限+2km/h・奪三振率×1.06 / 肩肘故障率×1.10" },
  THREE_QUARTER: { label: "スリークォーター", desc: "すべて標準（×1.00）、成長バランス最良" },
  SIDE: { label: "サイドスロー", desc: "球速-3km/h・与四球×0.92・被本塁打×0.94・リリーフ適性◎" },
  UNDER: { label: "アンダースロー", desc: "球速-8km/h・与四球×0.88・被本塁打×0.85・国際大会/移籍初年度初見殺し" }
};

function formatPlayerThrowsBats(p = player) {
  if (!p) return "右投右打";
  const tLbl = p.throws === "L" ? "左投" : "右投";
  const bLbl = p.bats === "L" ? "左打" : (p.bats === "S" ? "両打" : "右打");
  if (p.isPitcher) {
    const fInfo = PITCH_FORM_FEATURES[p.pitchForm || "THREE_QUARTER"] || PITCH_FORM_FEATURES.THREE_QUARTER;
    return `${tLbl}${bLbl}（${fInfo.label}）`;
  }
  return `${tLbl}${bLbl}`;
}

function getPitchFormCardEntries() {
  return [
    { value: "OVER",          title: "🔥 オーバースロー",   desc: "本格派・剛速球＆奪三振型" },
    { value: "THREE_QUARTER", title: "⚖️ スリークォーター", desc: "標準・成長バランス最良" },
    { value: "SIDE",          title: "🌀 サイドスロー",     desc: "制球・ゴロ打ち◎／リリーフ適性" },
    { value: "UNDER",         title: "🪄 アンダースロー",   desc: "技巧派・被本塁打少＆初見殺し" }
  ];
}

function renderCreatePitchFormCards() {
  const pfEl = document.getElementById("inputPitchForm");
  const container = document.getElementById("pitchFormQuickCards");
  if (!pfEl || !container) return;
  const curVal = pfEl.value || "THREE_QUARTER";
  const entries = getPitchFormCardEntries();
  container.innerHTML = entries.map(e => `
    <button type="button" class="type-select-card ${e.value === curVal ? "selected" : ""}" onclick="selectCreatePitchForm('${e.value}')">
      <span class="t-title">${e.title}</span>
      <span class="t-desc">${e.desc}</span>
    </button>
  `).join("");
}

function selectCreatePitchForm(formCode) {
  const pfEl = document.getElementById("inputPitchForm");
  if (!pfEl) return;
  pfEl.value = formCode;
  onPitchFormSelectChange();
}

function onPitchFormSelectChange() {
  const pfEl = document.getElementById("inputPitchForm");
  const noteEl = document.getElementById("pitchFormFeatureNote");
  if (!pfEl || !noteEl) return;
  const info = PITCH_FORM_FEATURES[pfEl.value] || PITCH_FORM_FEATURES.THREE_QUARTER;
  noteEl.innerText = `特徴：${info.desc}`;
  renderCreatePitchFormCards();
  if (typeof renderCreatePreview === "function") renderCreatePreview();
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function onThrowsOrBatsChange() {
  const throwsEl = document.getElementById("inputThrows");
  const posSelect = document.getElementById("inputPosition");
  const noticeEl = document.getElementById("leftThrowPosNotice");
  const isLeftThrow = throwsEl && throwsEl.value === "L";
  const restrictedForLeft = ["C", "2B", "3B", "SS"];

  if (posSelect) {
    Array.from(posSelect.options).forEach(opt => {
      const blocked = isLeftThrow && restrictedForLeft.includes(opt.value);
      opt.disabled = blocked;
      opt.title = blocked ? "左投げは送球構造上、一塁・外野・投手・DHが基本です" : "";
    });
    if (isLeftThrow && restrictedForLeft.includes(posSelect.value)) {
      posSelect.value = "1B";
      if (noticeEl) {
        noticeEl.style.display = "block";
        noticeEl.innerText = "⚠️ 左投げを選択したため、守備位置を一塁手（1B）へ自動変更しました（捕手・二塁・三塁・遊撃は選択不可）。";
      }
      if (typeof onPositionSelectChange === "function") onPositionSelectChange();
    } else if (noticeEl) {
      noticeEl.style.display = "none";
      noticeEl.innerText = "";
    }
  }
  renderCreatePosCards();
  if (typeof renderCreatePreview === "function") renderCreatePreview();
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function renderCreatePosCards() {
  const posSelect = document.getElementById("inputPosition");
  const container = document.getElementById("posQuickCards");
  const throwsEl = document.getElementById("inputThrows");
  if (!posSelect || !container) return;
  const isLeftThrow = throwsEl && throwsEl.value === "L";
  const restrictedForLeft = ["C", "2B", "3B", "SS"];
  const items = [
    { code: "C",  label: "捕手",     isP: false },
    { code: "1B", label: "一塁手",   isP: false },
    { code: "2B", label: "二塁手",   isP: false },
    { code: "3B", label: "三塁手",   isP: false },
    { code: "SS", label: "遊撃手",   isP: false },
    { code: "OF", label: "外野手",   isP: false },
    { code: "SP", label: "先発投手", isP: true },
    { code: "RP", label: "中継ぎ",   isP: true }
  ];
  const curPos = posSelect.value;
  container.innerHTML = items.map(it => {
    const isBlocked = isLeftThrow && restrictedForLeft.includes(it.code);
    const titleAttr = isBlocked ? `title="左投げは送球構造上、一塁・外野・投手・DHが基本です"` : "";
    const disabledStyle = isBlocked ? `style="opacity:0.42; cursor:not-allowed;" disabled` : "";
    return `
      <button type="button" class="pos-chip-btn ${it.isP ? "is-pitcher" : ""} ${it.code === curPos ? "selected" : ""}" ${titleAttr} ${disabledStyle} onclick="selectCreatePos('${it.code}')">
        <span class="pos-code">${it.code}</span>
        <span>${it.label}</span>
      </button>
    `;
  }).join("");
}

function selectCreatePos(posCode) {
  const throwsEl = document.getElementById("inputThrows");
  if (throwsEl && throwsEl.value === "L" && ["C", "2B", "3B", "SS"].includes(posCode)) return;
  const noticeEl = document.getElementById("leftThrowPosNotice");
  if (noticeEl) {
    noticeEl.style.display = "none";
    noticeEl.innerText = "";
  }
  const posSelect = document.getElementById("inputPosition");
  if (!posSelect) return;
  posSelect.value = posCode;
  onPositionSelectChange();
}

function getWeaknessCardEntries(isPitcher) {
  if (typeof weaknessData === "undefined") return [];
  return Object.keys(weaknessData)
    .filter(k => weaknessData[k].isPitcher === null || weaknessData[k].isPitcher === isPitcher)
    .map(k => ({
      value: k,
      title: `${weaknessData[k].icon} ${weaknessData[k].name}`,
      desc: weaknessData[k].desc
    }));
}

function renderCreateWeaknessCards(isPitcher) {
  const wSelect = document.getElementById("inputWeakness");
  const container = document.getElementById("weaknessQuickCards");
  if (!wSelect) return;
  const entries = getWeaknessCardEntries(isPitcher);
  const prevVal = wSelect.value || "none";
  wSelect.innerHTML = entries.map(e => `<option value="${e.value}">${e.title}（${e.desc}）</option>`).join("");
  if (entries.some(e => e.value === prevVal)) {
    wSelect.value = prevVal;
  } else {
    wSelect.value = "none";
  }
  if (!container) return;
  const curVal = wSelect.value;
  container.innerHTML = entries.map(e => `
    <button type="button" class="type-select-card ${e.value === curVal ? "selected" : ""}" onclick="selectCreateWeakness('${e.value}')">
      <span class="t-title">${e.title}</span>
      <span class="t-desc">${e.desc}</span>
    </button>
  `).join("");
}

function selectCreateWeakness(wCode) {
  const wSelect = document.getElementById("inputWeakness");
  if (!wSelect) return;
  wSelect.value = wCode;
  onWeaknessSelectChange();
}

function onWeaknessSelectChange() {
  const posSelect = document.getElementById("inputPosition");
  const pData = posSelect ? posData[posSelect.value] : null;
  const isP = Boolean(pData && pData.isPitcher);
  renderCreateWeaknessCards(isP);
  renderCreatePreview();
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function selectCreateType(typeCode) {
  const typeSelect = document.getElementById("inputType");
  if (!typeSelect) return;
  typeSelect.value = typeCode;
  onTypeSelectChange();
}

function onTypeSelectChange() {
  const posSelect = document.getElementById("inputPosition");
  const pData = posSelect ? posData[posSelect.value] : null;
  const isP = Boolean(pData && pData.isPitcher);
  renderCreateTypeCards(isP);
  renderCreatePreview();
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function renderCreatePreview() {
  const posSelect = document.getElementById("inputPosition");
  const typeSelect = document.getElementById("inputType");
  const barsEl = document.getElementById("createPreviewBars");
  const titleEl = document.getElementById("createPreviewTitle");
  if (!posSelect || !typeSelect || !barsEl || typeof posData === "undefined") return;

  const posKey = posSelect.value || "SS";
  const pInfo = posData[posKey] || { name: "遊撃手", isPitcher: false };
  const isP = Boolean(pInfo.isPitcher);
  const tMap = isP ? pitcherTypeData : typeData;
  const tInfo = tMap[typeSelect.value] || Object.values(tMap)[0];
  if (!tInfo) return;

  const wSelect = document.getElementById("inputWeakness");
  const wKey = wSelect ? (wSelect.value || "none") : "none";
  const wInfo = (typeof weaknessData !== "undefined" && weaknessData[wKey] && (weaknessData[wKey].isPitcher === null || weaknessData[wKey].isPitcher === isP))
    ? weaknessData[wKey]
    : null;

  if (titleEl) {
    const wSuffix = (wInfo && wKey !== "none") ? ` × ${wInfo.name}` : "";
    const twOn = isP && Boolean(document.getElementById("inputTwoWay")?.checked);
    titleEl.innerText = `${pInfo.name} × ${tInfo.name}${wSuffix}${twOn ? "（⚡二刀流）" : ""}`;
  }

  const keys = getStatKeys(isP);
  const jpNames = getStatNamesJP(isP);
  const guarList = Array.isArray(tInfo.guarantee) ? tInfo.guarantee : [];
  const adjInitMap = (typeof getPosAdjustedInitStats === "function")
    ? getPosAdjustedInitStats(posKey, typeSelect.value, wKey)
    : tInfo.init;

  barsEl.innerHTML = keys.map(k => {
    const baseVal = adjInitMap[k] ?? tInfo.init[k] ?? 25;
    const r = getRankInfo(baseVal);
    const isGuar = guarList.includes(k);
    const star = isGuar ? `<span style="color:#d97706; font-size:11px;" title="得意・潜在保証項目">★</span>` : "";
    return `
      <div class="preview-stat-row">
        <span class="preview-stat-lbl">${jpNames[k]}${star}</span>
        <span class="rank-badge" style="background:${r.color}; color:${r.textColor || "#fff"}; margin:0; height:20px; font-size:11px;">${r.rank}</span>
        <span class="preview-stat-num">${baseVal}</span>
        <div class="preview-bar-bg">
          <div class="preview-bar-fill" style="width:${Math.min(100, baseVal)}%; background:${r.color};"></div>
        </div>
      </div>
    `;
  }).join("");
}

const DAILY_GENIUS_STORAGE_KEY = "gbc_daily_genius_used_date";

function getDailyGeniusTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isDailyGeniusAvailable() {
  try {
    return localStorage.getItem(DAILY_GENIUS_STORAGE_KEY) !== getDailyGeniusTodayKey();
  } catch (e) {
    return true;
  }
}

function markDailyGeniusUsed() {
  try {
    localStorage.setItem(DAILY_GENIUS_STORAGE_KEY, getDailyGeniusTodayKey());
  } catch (e) {}
  renderDailyGeniusButton();
}

function renderDailyGeniusButton() {
  const btn = document.getElementById("dailyGeniusStartBtn");
  if (!btn) return;
  const avail = isDailyGeniusAvailable();
  btn.disabled = !avail;
  if (avail) {
    btn.textContent = "🌟 1日1回限定：天才確定でスタート";
    btn.style.background = "linear-gradient(135deg, #f59e0b, #d97706)";
    btn.style.color = "#ffffff";
    btn.style.cursor = "pointer";
    btn.style.opacity = "1";
  } else {
    btn.textContent = "🌟 本日の天才確定は使用済み（明日0:00リセット）";
    btn.style.background = "#cbd5e1";
    btn.style.color = "#475569";
    btn.style.cursor = "not-allowed";
    btn.style.opacity = "0.85";
  }
}

function ensureCreateScreenExtensions() {
  const latamEnabled = typeof isLatamCareerRoutesEnabled === "function" && isLatamCareerRoutesEnabled();
  const natSelect = document.getElementById("inputNationality");
  if (natSelect) {
    if (latamEnabled) {
      if (!natSelect.querySelector('option[value="DOM"]')) {
        const latamOpts = [
          { value: "DOM", label: "🇩🇴 ドミニカ共和国（16歳国際FA・DSLスタート）" },
          { value: "VEN", label: "🇻🇪 ベネズエラ（16歳国際FA・DSLスタート）" },
          { value: "CUB", label: "🇨🇺 キューバ（18歳公式派遣 / 亡命 / LMB）" }
        ];
        latamOpts.forEach(o => {
          const optEl = document.createElement("option");
          optEl.value = o.value;
          optEl.textContent = o.label;
          natSelect.appendChild(optEl);
        });
      }
    } else {
      ["DOM", "DO", "VEN", "VE", "CUB", "CU"].forEach(val => {
        const opt = natSelect.querySelector(`option[value="${val}"]`);
        if (opt) opt.remove();
      });
      if (!["JPN", "KOR", "TWN", "USA"].includes(natSelect.value)) {
        natSelect.value = "JPN";
        if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();
      }
    }
  }

  const startBtn = document.getElementById("startCareerBtn");
  if (startBtn && !document.getElementById("dailyGeniusStartWrap")) {
    const gWrap = document.createElement("div");
    gWrap.id = "dailyGeniusStartWrap";
    gWrap.style.cssText = "margin: 8px 0 6px 0;";
    gWrap.innerHTML = `<button type="button" id="dailyGeniusStartBtn" onclick="startHighSchool({ forceGenius: true })" style="width:100%; padding:10px 14px; border:none; border-radius:8px; font-size:13.5px; font-weight:800; cursor:pointer; transition:opacity 0.15s;"></button>`;
    startBtn.parentNode.insertBefore(gWrap, startBtn);
  }
  if (typeof renderSpecialModeLauncherUi === "function") {
    renderSpecialModeLauncherUi(startBtn);
  }
  if (typeof renderDailyGeniusButton === "function") {
    renderDailyGeniusButton();
  }
  if (startBtn && !document.getElementById("eraSetupBox") && typeof ERA_PRESETS !== "undefined") {
    const eraBox = document.createElement("div");
    eraBox.id = "eraSetupBox";
    eraBox.style.cssText = "margin: 10px 0 6px 0; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; text-align: left;";
    const eraOptsHtml = Object.values(ERA_PRESETS).map(ep =>
      `<option value="${ep.id}">${ep.label}</option>`
    ).join("");
    eraBox.innerHTML = `
      <label for="inputEraId" style="display:block; font-size:12.5px; font-weight:700; color:#1e293b; margin-bottom:4px;">🕰️ 時代設定（試合数・ボール環境・年俸相場・球速相場）</label>
      <select id="inputEraId" style="width:100%; padding:8px 10px; min-height:40px; border-radius:8px; border:1px solid #cbd5e1; font-size:13px; background:#fff;">
        ${eraOptsHtml}
      </select>
      <div id="eraSetupDesc" style="margin-top:5px; font-size:11.5px; color:#475569; line-height:1.45;"></div>
    `;
    startBtn.parentNode.insertBefore(eraBox, startBtn);
    const eraSel = document.getElementById("inputEraId");
    if (eraSel) {
      eraSel.addEventListener("change", () => {
        if (typeof syncEraSelectorAvailability === "function") syncEraSelectorAvailability();
        if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
      });
    }
    if (typeof syncEraSelectorAvailability === "function") syncEraSelectorAvailability();
  }
  if (startBtn && !document.getElementById("challengeAgentSetupBox")) {
    const box = document.createElement("div");
    box.id = "challengeAgentSetupBox";
    box.style.cssText = "margin: 10px 0; padding: 10px 12px; border-radius: 8px; border: 1px solid #dbe4f0; background: #f8fafc; text-align: left;";
    const challengeList = typeof getActiveChallengesCatalog === "function"
      ? getActiveChallengesCatalog()
      : (typeof CHALLENGES_CATALOG !== "undefined" ? CHALLENGES_CATALOG : []);
    const chalOptionsHtml = challengeList.map((ch, idx) =>
      `<option value="${ch.id}">${idx + 1}. ${ch.badge} ${ch.title}</option>`
    ).join("");
    box.innerHTML = `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; align-items: start;">
        <div>
          <label for="inputAgentPolicy" style="display:block; font-size:12.5px; font-weight:700; color:#1e293b; margin-bottom:4px;">🤝 代理人方針（生涯年俸・契約交渉）</label>
          <select id="inputAgentPolicy" style="width:100%; padding:8px 10px; min-height:40px; border-radius:8px; border:1px solid #cbd5e1; font-size:13px; background:#fff;">
            <option value="BALANCED">⚖️ BALANCED（標準・堅実交渉）</option>
            <option value="MONEY">💰 MONEY型代理人（高額年俸・FA査定+12%）</option>
            <option value="LOYAL">🛡️ LOYAL型（球団愛・長期信頼重視）</option>
          </select>
        </div>
        <div>
          <label style="display:flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:#1e293b; margin-bottom:4px; cursor:pointer;">
            <input type="checkbox" id="inputChallengeMode">
            <span>🏆 チャレンジモード（全${challengeList.length}種のお題に挑戦）</span>
          </label>
          <select id="inputChallengeTarget" disabled style="width:100%; padding:8px 10px; min-height:40px; border-radius:8px; border:1px solid #cbd5e1; font-size:13px; background:#fff; opacity:0.6;">
            ${chalOptionsHtml}
          </select>
          <div id="challengeTargetDesc" style="margin-top:4px; font-size:11.5px; color:#475569;">通常モード（全${challengeList.length}種の達成実績も自動記録されます）</div>
        </div>
      </div>
    `;
    startBtn.parentNode.insertBefore(box, startBtn);

    const chk = document.getElementById("inputChallengeMode");
    const sel = document.getElementById("inputChallengeTarget");
    const descEl = document.getElementById("challengeTargetDesc");
    const syncChalDesc = () => {
      if (!chk || !sel || !descEl) return;
      sel.disabled = !chk.checked;
      sel.style.opacity = chk.checked ? "1" : "0.6";
      if (!chk.checked) {
        descEl.textContent = `通常モード（全${challengeList.length}種の達成実績も自動記録されます）`;
        descEl.style.color = "#475569";
      } else {
        const picked = challengeList.find(c => c.id === sel.value) || challengeList[0];
        descEl.textContent = picked ? `目標：${picked.desc}` : "";
        descEl.style.color = "#b45309";
      }
    };
    if (chk) chk.addEventListener("change", syncChalDesc);
    if (sel) sel.addEventListener("change", syncChalDesc);
  }
}

const START_RANDOM_TARGET_DEFS = [
  { key: "nationality", label: "出身国" },
  { key: "name", label: "選手名" },
  { key: "throws", label: "投げ手" },
  { key: "bats", label: "打ち手" },
  { key: "position", label: "守備位置" },
  { key: "pitchForm", label: "投球フォーム" },
  { key: "type", label: "素質タイプ" },
  { key: "weakness", label: "弱点・クセ" },
  { key: "agentPolicy", label: "代理人方針" },
  { key: "challenge", label: "チャレンジ" }
];

let createRandomTargets = typeof getDefaultStartSettings === "function"
  ? { ...getDefaultStartSettings().randomTargets }
  : {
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
let isRandomTargetsPanelOpen = false;
let _isRestoringStartSettings = false;

function renderRandomTargetChips() {
  const container = document.getElementById("randomTargetChips");
  const toggleBtn = document.getElementById("toggleRandomTargetsBtn");
  let onCount = 0;
  START_RANDOM_TARGET_DEFS.forEach(def => {
    if (createRandomTargets[def.key]) onCount++;
  });
  if (toggleBtn) {
    toggleBtn.textContent = `⚙️ 抽選対象 (${onCount}/${START_RANDOM_TARGET_DEFS.length})`;
    toggleBtn.classList.toggle("is-open", Boolean(isRandomTargetsPanelOpen));
    toggleBtn.setAttribute("aria-expanded", isRandomTargetsPanelOpen ? "true" : "false");
  }
  if (!container) return;
  container.innerHTML = START_RANDOM_TARGET_DEFS.map(def => {
    const isOn = Boolean(createRandomTargets[def.key]);
    return `<button type="button" class="random-target-chip ${isOn ? "is-on" : "is-off"}" aria-pressed="${isOn ? "true" : "false"}" onclick="toggleRandomTarget('${def.key}')">${isOn ? "✓" : "🔒"} ${def.label}</button>`;
  }).join("");
}

function syncRandomTargetsPanelState() {
  const panel = document.getElementById("randomTargetsPanel");
  if (panel) {
    panel.style.display = isRandomTargetsPanelOpen ? "block" : "none";
  }
  renderRandomTargetChips();
}

function toggleRandomTargetsPanel() {
  isRandomTargetsPanelOpen = !isRandomTargetsPanelOpen;
  syncRandomTargetsPanelState();
  saveCurrentStartSettings();
}

function toggleRandomTarget(key) {
  if (!Object.prototype.hasOwnProperty.call(createRandomTargets, key)) return;
  createRandomTargets[key] = !createRandomTargets[key];
  renderRandomTargetChips();
  saveCurrentStartSettings();
}

function setAllRandomTargets(flag) {
  const next = Boolean(flag);
  START_RANDOM_TARGET_DEFS.forEach(def => {
    createRandomTargets[def.key] = next;
  });
  renderRandomTargetChips();
  saveCurrentStartSettings();
}

function collectStartSettingsFromUI() {
  const natEl = document.getElementById("inputNationality");
  const nameEl = document.getElementById("inputName");
  const throwsEl = document.getElementById("inputThrows");
  const batsEl = document.getElementById("inputBats");
  const posEl = document.getElementById("inputPosition");
  const pitchFormEl = document.getElementById("inputPitchForm");
  const typeEl = document.getElementById("inputType");
  const weakEl = document.getElementById("inputWeakness");
  const eraEl = document.getElementById("inputEraId");
  const agentEl = document.getElementById("inputAgentPolicy");
  const chalModeEl = document.getElementById("inputChallengeMode");
  const chalTargetEl = document.getElementById("inputChallengeTarget");

  return {
    version: 1,
    nationality: natEl ? natEl.value : "JPN",
    name: nameEl ? nameEl.value : "",
    throws: throwsEl ? throwsEl.value : "R",
    bats: batsEl ? batsEl.value : "R",
    position: posEl ? posEl.value : "SS",
    pitchForm: pitchFormEl ? pitchFormEl.value : "THREE_QUARTER",
    type: typeEl ? typeEl.value : "slugger",
    weakness: weakEl ? weakEl.value : "none",
    eraId: ((natEl ? natEl.value : "JPN") === "JPN" && eraEl) ? eraEl.value : "MODERN_2026",
    agentPolicy: agentEl ? agentEl.value : "BALANCED",
    challengeMode: Boolean(chalModeEl && chalModeEl.checked),
    challengeTargetId: chalTargetEl ? chalTargetEl.value : "CH01_WORLD_TRAVELER",
    randomTargets: { ...createRandomTargets },
    randomTargetsOpen: Boolean(isRandomTargetsPanelOpen)
  };
}

function saveCurrentStartSettings() {
  if (_isRestoringStartSettings) return false;
  if (typeof saveLastStartSettings !== "function") return false;
  return saveLastStartSettings(collectStartSettingsFromUI());
}

function applyStartSettingsToUI(rawSettings, options = {}) {
  const safe = typeof sanitizeStartSettings === "function"
    ? sanitizeStartSettings(rawSettings)
    : (rawSettings || {});
  _isRestoringStartSettings = true;
  try {
    ensureCreateScreenExtensions();

    const natEl = document.getElementById("inputNationality");
    if (natEl && Array.from(natEl.options).some(o => o.value === safe.nationality)) {
      natEl.value = safe.nationality;
    }
    if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();

    const nameEl = document.getElementById("inputName");
    if (nameEl) nameEl.value = typeof safe.name === "string" ? safe.name : "";

    const throwsEl = document.getElementById("inputThrows");
    if (throwsEl && (safe.throws === "R" || safe.throws === "L")) throwsEl.value = safe.throws;

    const batsEl = document.getElementById("inputBats");
    if (batsEl && ["R", "L", "S"].includes(safe.bats)) batsEl.value = safe.bats;

    const posEl = document.getElementById("inputPosition");
    if (posEl && Array.from(posEl.options).some(o => o.value === safe.position)) {
      posEl.value = safe.position;
    }
    if (typeof onPositionSelectChange === "function") onPositionSelectChange();
    if (typeof onThrowsOrBatsChange === "function") onThrowsOrBatsChange();

    const pitchFormEl = document.getElementById("inputPitchForm");
    if (pitchFormEl && Array.from(pitchFormEl.options).some(o => o.value === safe.pitchForm)) {
      pitchFormEl.value = safe.pitchForm;
    }
    if (typeof onPitchFormSelectChange === "function") onPitchFormSelectChange();

    const typeEl = document.getElementById("inputType");
    if (typeEl && Array.from(typeEl.options).some(o => o.value === safe.type)) {
      typeEl.value = safe.type;
    }
    if (typeof onTypeSelectChange === "function") onTypeSelectChange();

    const weakEl = document.getElementById("inputWeakness");
    if (weakEl && Array.from(weakEl.options).some(o => o.value === safe.weakness)) {
      weakEl.value = safe.weakness;
    }
    if (typeof onWeaknessSelectChange === "function") onWeaknessSelectChange();

    const eraEl = document.getElementById("inputEraId");
    if (eraEl && Array.from(eraEl.options).some(o => o.value === safe.eraId)) {
      eraEl.value = (safe.nationality === "JPN" || !safe.nationality) ? safe.eraId : "MODERN_2026";
    }
    if (typeof syncEraSelectorAvailability === "function") syncEraSelectorAvailability();
    const agentEl = document.getElementById("inputAgentPolicy");
    if (agentEl && Array.from(agentEl.options).some(o => o.value === safe.agentPolicy)) {
      agentEl.value = safe.agentPolicy;
    }

    const chalTargetEl = document.getElementById("inputChallengeTarget");
    if (chalTargetEl && Array.from(chalTargetEl.options).some(o => o.value === safe.challengeTargetId)) {
      chalTargetEl.value = safe.challengeTargetId;
    }
    const chalModeEl = document.getElementById("inputChallengeMode");
    if (chalModeEl) {
      chalModeEl.checked = Boolean(safe.challengeMode);
      chalModeEl.dispatchEvent(new Event("change"));
    }

    if (safe.randomTargets && typeof safe.randomTargets === "object") {
      START_RANDOM_TARGET_DEFS.forEach(def => {
        if (typeof safe.randomTargets[def.key] === "boolean") {
          createRandomTargets[def.key] = safe.randomTargets[def.key];
        }
      });
    }
    isRandomTargetsPanelOpen = Boolean(safe.randomTargetsOpen);
    syncRandomTargetsPanelState();
    renderCreatePreview();
  } catch (err) {
    console.warn("スタート設定の反映中にエラーが発生しました:", err);
  } finally {
    _isRestoringStartSettings = false;
  }
  if (options && options.save) {
    saveCurrentStartSettings();
  }
}

function restoreLastStartSettingsToUI() {
  try {
    const saved = typeof loadLastStartSettings === "function" ? loadLastStartSettings() : null;
    if (saved) {
      applyStartSettingsToUI(saved, { save: false });
      return true;
    }
    const def = typeof getDefaultStartSettings === "function" ? getDefaultStartSettings() : null;
    if (def) {
      applyStartSettingsToUI(def, { save: false });
    }
  } catch (err) {
    console.warn("前回スタート設定の復元に失敗しました:", err);
  }
  return false;
}

function resetCreateStartSettingsToDefault() {
  if (typeof clearLastStartSettings === "function") clearLastStartSettings();
  const def = typeof getDefaultStartSettings === "function" ? getDefaultStartSettings() : {};
  applyStartSettingsToUI(def, { save: false });
  if (typeof pushGameToast === "function") {
    pushGameToast("↺ 初期設定に戻しました", "選手作成フォームと抽選対象を初期状態へリセットしました。");
  }
}

function bindCreateStartSettingsListeners() {
  const nameEl = document.getElementById("inputName");
  if (nameEl && !nameEl.dataset.startPersistBound) {
    nameEl.dataset.startPersistBound = "1";
    nameEl.addEventListener("input", () => saveCurrentStartSettings());
  }
  ["inputAgentPolicy", "inputChallengeMode", "inputChallengeTarget"].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.startPersistBound) {
      el.dataset.startPersistBound = "1";
      el.addEventListener("change", () => saveCurrentStartSettings());
    }
  });
}

function initCreateScreenCards() {
  ensureCreateScreenExtensions();
  bindCreateStartSettingsListeners();
  renderCreatePosCards();
  renderCreatePitchFormCards();
  const posSelect = document.getElementById("inputPosition");
  const pData = posSelect ? posData[posSelect.value] : null;
  const isP = Boolean(pData && pData.isPitcher);
  syncCreateTwoWayToggle(isP);
  renderCreateTypeCards(isP);
  renderCreateWeaknessCards(isP);
  syncRandomTargetsPanelState();
  renderCreatePreview();
}

function randomizeCreatePlayer() {
  const natSelect = document.getElementById("inputNationality");
  const nameInput = document.getElementById("inputName");
  const posSelect = document.getElementById("inputPosition");
  const throwsSelect = document.getElementById("inputThrows");
  const batsSelect = document.getElementById("inputBats");
  const formSelect = document.getElementById("inputPitchForm");
  const typeSelect = document.getElementById("inputType");
  const weakSelect = document.getElementById("inputWeakness");
  const agentSelect = document.getElementById("inputAgentPolicy");
  const chalModeEl = document.getElementById("inputChallengeMode");
  const chalTargetEl = document.getElementById("inputChallengeTarget");

  const t = createRandomTargets || {};
  const anyEnabled = START_RANDOM_TARGET_DEFS.some(def => Boolean(t[def.key]));
  if (!anyEnabled) {
    if (typeof pushGameToast === "function") {
      pushGameToast("🔒 すべて固定中", "抽選対象がすべてOFFのため、現在の設定を維持しました。");
    }
    return;
  }

  _isRestoringStartSettings = true;
  try {
    if (t.nationality && natSelect && natSelect.options.length > 0) {
      const natIdx = Math.floor(Math.random() * natSelect.options.length);
      natSelect.selectedIndex = natIdx;
      if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();
    }
    const natVal = natSelect ? natSelect.value : "JPN";

    if (t.name && nameInput) {
      if (natVal === "DOM" || natVal === "VEN" || natVal === "CUB") {
        const latamFirst = ["フアン", "フリオ", "カルロス", "ルイス", "ミゲル", "ロナルド", "ホセ", "ラファエル", "フェルナンド", "エリアス", "ヨルダン", "アロルディス"];
        const latamLast = ["ソト", "ロドリゲス", "コレア", "アクーニャ", "タティス", "ゲレーロ", "マルティネス", "アルトゥーベ", "ペレス", "カブレラ", "アルバレス", "チャップマン"];
        nameInput.value = `${latamFirst[Math.floor(Math.random() * latamFirst.length)]}・${latamLast[Math.floor(Math.random() * latamLast.length)]}`;
      } else {
        nameInput.value = typeof generateRandomPlayerName === "function" ? generateRandomPlayerName(natVal) : "";
      }
    }

    const restrictedForLeft = ["C", "2B", "3B", "SS"];
    if (t.throws && throwsSelect) {
      const curPosFixed = !t.position && posSelect ? posSelect.value : "";
      if (curPosFixed && restrictedForLeft.includes(curPosFixed)) {
        throwsSelect.value = "R";
      } else {
        throwsSelect.value = Math.random() < 0.28 ? "L" : "R";
      }
    }

    const isLeftThrowNow = throwsSelect && throwsSelect.value === "L";
    if (t.position && posSelect && posSelect.options.length > 0) {
      const allPosOpts = Array.from(posSelect.options).map(o => o.value);
      const validPosOpts = isLeftThrowNow
        ? allPosOpts.filter(v => !restrictedForLeft.includes(v))
        : allPosOpts;
      const pool = validPosOpts.length > 0 ? validPosOpts : allPosOpts;
      posSelect.value = pool[Math.floor(Math.random() * pool.length)];
    }

    if (typeof onPositionSelectChange === "function") onPositionSelectChange();
    if (typeof onThrowsOrBatsChange === "function") onThrowsOrBatsChange();

    if (t.bats && batsSelect) {
      const rBat = Math.random();
      batsSelect.value = isLeftThrowNow
        ? (rBat < 0.78 ? "L" : (rBat < 0.90 ? "S" : "R"))
        : (rBat < 0.56 ? "R" : (rBat < 0.88 ? "L" : "S"));
    }

    if (t.pitchForm && formSelect) {
      const rForm = Math.random();
      formSelect.value = rForm < 0.45 ? "THREE_QUARTER" : (rForm < 0.80 ? "OVER" : (rForm < 0.94 ? "SIDE" : "UNDER"));
    }
    if (typeof onPitchFormSelectChange === "function") onPitchFormSelectChange();

    if (t.type && typeSelect && typeSelect.options.length > 0) {
      typeSelect.selectedIndex = Math.floor(Math.random() * typeSelect.options.length);
    }
    if (t.weakness && weakSelect && weakSelect.options.length > 0) {
      weakSelect.selectedIndex = Math.floor(Math.random() * weakSelect.options.length);
    }

    if (t.agentPolicy && agentSelect && agentSelect.options.length > 0) {
      agentSelect.selectedIndex = Math.floor(Math.random() * agentSelect.options.length);
    }
    if (t.challenge && chalModeEl && chalTargetEl) {
      const enableChallenge = Math.random() < 0.5;
      chalModeEl.checked = enableChallenge;
      if (chalTargetEl.options.length > 0) {
        chalTargetEl.selectedIndex = Math.floor(Math.random() * chalTargetEl.options.length);
      }
      chalModeEl.dispatchEvent(new Event("change"));
    }

    const pData = posSelect ? posData[posSelect.value] : null;
    const isP = Boolean(pData && pData.isPitcher);
    renderCreateTypeCards(isP);
    renderCreateWeaknessCards(isP);
    renderCreatePreview();
  } finally {
    _isRestoringStartSettings = false;
  }
  saveCurrentStartSettings();
}

function syncCreateTwoWayToggle(isPitcher) {
  const wrap = document.getElementById("inputTwoWayWrap");
  const chk = document.getElementById("inputTwoWay");
  if (!wrap || !chk) return;
  if (isPitcher) {
    wrap.style.display = "block";
    chk.disabled = false;
  } else {
    wrap.style.display = "none";
    chk.checked = false;
    chk.disabled = true;
  }
}

function onPositionSelectChange() {
  const posSelect = document.getElementById("inputPosition");
  const typeSelect = document.getElementById("inputType");
  if (!posSelect || !typeSelect) return;
  const prevType = typeSelect.value;
  const pData = posData[posSelect.value];
  const isP = Boolean(pData && pData.isPitcher);

  if (isP) {
    typeSelect.innerHTML = `
      <option value="powerPitcher">速球派（球速特化・剛速球エース）</option>
      <option value="controlPitcher">技巧派（制球・フィールディング特化）</option>
      <option value="sinkerAce">軟投派（変化球特化・多彩な変化球）</option>
      <option value="ironman">本格派（スタミナ・回復特化の完投型）</option>
      <option value="doctorK">ドクターK型（球速・変化球特化の奪三振型）</option>
      <option value="allRoundPitcher">バランス型（総合力重視の万能投手）</option>
      <option value="groundballer">省エネ職人（制球・スタミナ・守備重視の打たせて取る型）</option>
      <option value="trickster">変則魔球マスター（変化球極振り・サイド/アンダー好相性）</option>
    `;
  } else {
    typeSelect.innerHTML = `
      <option value="slugger">スラッガー（パワー特化・長距離砲）</option>
      <option value="contact">アベレージヒッター（ミート・選球眼重視）</option>
      <option value="speedstar">スピードスター（走力特化・盗塁＆広い守備範囲）</option>
      <option value="defender">守備職人（守備力・肩力特化）</option>
      <option value="athlete">アスリート（身体能力重視・走攻守の素材型）</option>
      <option value="allRounder">バランス型（弱点の少ない万能タイプ）</option>
      <option value="obpMaster">出塁の鬼（選球眼極振り）</option>
      <option value="powerSpeed">核弾頭スラッガー（パワー＆走力）</option>
    `;
  }
  if (Array.from(typeSelect.options).some(o => o.value === prevType)) {
    typeSelect.value = prevType;
  }
  const pfGroup = document.getElementById("pitchFormGroup");
  if (pfGroup) {
    pfGroup.style.display = isP ? "block" : "none";
  }
  syncCreateTwoWayToggle(isP);
  renderCreatePosCards();
  renderCreatePitchFormCards();
  renderCreateTypeCards(isP);
  renderCreateWeaknessCards(isP);
  renderCreatePreview();
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function renderNpbStandingsHtml(standingsObj, collapsible = false) {
  if (!standingsObj || (!Array.isArray(standingsObj.C) && !Array.isArray(standingsObj.P))) return "";
  const buildLeagueTable = (leagueTitle, headerBg, rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return "";
    const trHtml = rows.map((r, idx) => {
      const rowBg = r.isPlayerTeam ? "background:#eff6ff; font-weight:700;" : (idx % 2 === 1 ? "background:#f8fafc;" : "");
      const borderBottom = idx === 2 ? "border-bottom:2px dashed #94a3b8;" : "border-bottom:1px solid #e2e8f0;";
      const meTag = r.isPlayerTeam ? ` <span style="color:#1d4ed8; font-size:10px;">★自球団</span>` : "";
      const eraStandingsName = (r.teamKey && typeof getEraTeamName === "function") ? (getEraTeamName(r.teamKey, standingsObj.year || null) || r.name) : r.name;
      return `
        <tr style="${rowBg} ${borderBottom}">
          <td style="padding:5px 4px; text-align:center; font-weight:700;">${r.rank}</td>
          <td style="padding:5px 4px;">
            <span style="display:inline-block; padding:1px 6px; border-radius:4px; color:#fff; background:${r.bg || "#334155"}; font-size:11px; font-weight:700;">${eraStandingsName}</span>${meTag}
            <div style="font-size:10px; color:#64748b; margin-top:1px;">${r.identity || ""}</div>
          </td>
          <td style="padding:5px 4px; text-align:center;">${r.wins}</td>
          <td style="padding:5px 4px; text-align:center;">${r.losses}</td>
          <td style="padding:5px 4px; text-align:center;">${r.draws}</td>
          <td style="padding:5px 4px; text-align:center; font-weight:700;">${r.pct}</td>
          <td style="padding:5px 4px; text-align:center; color:#475569;">${r.gb}</td>
        </tr>
      `;
    }).join("");
    return `
      <div style="flex:1; min-width:290px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:${headerBg}; color:#fff; padding:6px 10px; font-weight:700; font-size:12.5px;">${leagueTitle}</div>
        <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin:0;">
          <thead>
            <tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;">
              <th style="padding:4px; text-align:center;">順</th>
              <th style="padding:4px; text-align:left;">球団・カラー</th>
              <th style="padding:4px; text-align:center;">勝</th>
              <th style="padding:4px; text-align:center;">敗</th>
              <th style="padding:4px; text-align:center;">分</th>
              <th style="padding:4px; text-align:center;">勝率</th>
              <th style="padding:4px; text-align:center;">差</th>
            </tr>
          </thead>
          <tbody>${trHtml}</tbody>
        </table>
      </div>
    `;
  };
  const tablesHtml = `
    <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:6px;">
      ${buildLeagueTable("セ・リーグ", "#15803d", standingsObj.C)}
      ${buildLeagueTable("パ・リーグ", "#0369a1", standingsObj.P)}
    </div>
    <div style="font-size:10.5px; color:#64748b; text-align:right; margin-top:4px;">点線＝A/Bクラス境界</div>
  `;
  if (collapsible) {
    return `
      <details class="standings-accordion">
        <summary class="standings-accordion-summary">
          <span>🏆 ${standingsObj.year || ""}年 NPB公式戦 順位表を見る</span>
          <span class="standings-accordion-hint">▼ タップで開閉</span>
        </summary>
        <div class="standings-accordion-body">
          ${tablesHtml}
        </div>
      </details>
    `;
  }
  return `
    <div style="margin-top:10px;">
      <div style="font-weight:700; color:#0f2942; margin-bottom:2px; font-size:13px;">🏆 ${standingsObj.year || ""}年 NPB公式戦 順位表</div>
      ${tablesHtml}
    </div>
  `;
}

function renderMlbStandingsHtml(standingsObj, collapsible = false) {
  if (!standingsObj || (!standingsObj.divisions && !Array.isArray(standingsObj.AL) && !Array.isArray(standingsObj.NL))) return "";
  const buildDivTable = (leagueTitle, headerBg, rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return "";
    const trHtml = rows.map((r, idx) => {
      const rowBg = r.isPlayerTeam ? "background:#eff6ff; font-weight:700;" : (idx % 2 === 1 ? "background:#f8fafc;" : "");
      const borderBottom = idx === 0 ? "border-bottom:2px solid #94a3b8;" : "border-bottom:1px solid #e2e8f0;";
      const meTag = r.isPlayerTeam ? ` <span style="color:#1d4ed8; font-size:10px;">★自球団</span>` : "";
      return `
        <tr style="${rowBg} ${borderBottom}">
          <td style="padding:4px; text-align:center; font-weight:700;">${r.rank}</td>
          <td style="padding:4px;">
            <span style="display:inline-block; padding:1px 6px; border-radius:4px; color:#fff; background:${r.bg || "#334155"}; font-size:11px; font-weight:700;">${r.name}</span>${meTag}
          </td>
          <td style="padding:4px; text-align:center;">${r.wins}</td>
          <td style="padding:4px; text-align:center;">${r.losses}</td>
          <td style="padding:4px; text-align:center; font-weight:700;">${r.pct}</td>
          <td style="padding:4px; text-align:center; color:#475569;">${r.gb}</td>
        </tr>
      `;
    }).join("");
    return `
      <div style="flex:1; min-width:255px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:${headerBg}; color:#fff; padding:5px 10px; font-weight:700; font-size:12px;">${leagueTitle}</div>
        <table style="width:100%; border-collapse:collapse; font-size:11px; margin:0;">
          <thead>
            <tr style="background:#f1f5f9; color:#334155; font-size:10px; border-bottom:1px solid #cbd5e1;">
              <th style="padding:4px; text-align:center;">順</th>
              <th style="padding:4px; text-align:left;">球団</th>
              <th style="padding:4px; text-align:center;">勝</th>
              <th style="padding:4px; text-align:center;">敗</th>
              <th style="padding:4px; text-align:center;">勝率</th>
              <th style="padding:4px; text-align:center;">差</th>
            </tr>
          </thead>
          <tbody>${trHtml}</tbody>
        </table>
      </div>
    `;
  };
  let tablesHtml = "";
  if (standingsObj.divisions && typeof MLB_DIVISIONS_META !== "undefined") {
    const divBoxes = MLB_DIVISIONS_META.map(d => buildDivTable(d.title, d.bg, standingsObj.divisions[d.code])).join("");
    tablesHtml = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(255px, 1fr)); gap:8px; margin-top:6px;">
        ${divBoxes}
      </div>
      <div style="font-size:10.5px; color:#64748b; text-align:right; margin-top:4px;">太線＝地区優勝（1位）</div>
    `;
  } else {
    tablesHtml = `
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:6px;">
        ${buildDivTable("アメリカン・リーグ (AL)", "#1e3a8a", standingsObj.AL)}
        ${buildDivTable("ナショナル・リーグ (NL)", "#991b1b", standingsObj.NL)}
      </div>
    `;
  }
  if (collapsible) {
    return `
      <details class="standings-accordion">
        <summary class="standings-accordion-summary">
          <span>🏆 ${standingsObj.year || ""}年 MLBレギュラーシーズン 順位表（30球団）を見る</span>
          <span class="standings-accordion-hint">▼ タップで開閉</span>
        </summary>
        <div class="standings-accordion-body">${tablesHtml}</div>
      </details>
    `;
  }
  return `
    <div style="margin-top:10px;">
      <div style="font-weight:700; color:#0f2942; margin-bottom:2px; font-size:13px;">🏆 ${standingsObj.year || ""}年 MLBレギュラーシーズン 順位表（30球団）</div>
      ${tablesHtml}
    </div>
  `;
}

function renderForeignStandingsHtml(standingsObj, collapsible = false) {
  if (!standingsObj || !Array.isArray(standingsObj.rows) || standingsObj.rows.length === 0) return "";
  const lg = standingsObj.leagueMode || "KBO";
  const psCutIdx = lg === "KBO" ? 4 : 2;
  const headerBg = lg === "KBO" ? "#1d4ed8" : "#047857";
  const trHtml = standingsObj.rows.map((r, idx) => {
    const rowBg = r.isPlayerTeam ? "background:#eff6ff; font-weight:700;" : (idx % 2 === 1 ? "background:#f8fafc;" : "");
    const borderBottom = idx === psCutIdx ? "border-bottom:2px dashed #94a3b8;" : "border-bottom:1px solid #e2e8f0;";
    const meTag = r.isPlayerTeam ? ` <span style="color:#1d4ed8; font-size:10px;">★自球団</span>` : "";
    return `
      <tr style="${rowBg} ${borderBottom}">
        <td style="padding:5px 4px; text-align:center; font-weight:700;">${r.rank}</td>
        <td style="padding:5px 4px;"><span style="display:inline-block; padding:1px 6px; border-radius:4px; color:#fff; background:${r.bg || "#334155"}; font-size:11px; font-weight:700;">${r.name}</span>${meTag}</td>
        <td style="padding:5px 4px; text-align:center;">${r.wins}</td>
        <td style="padding:5px 4px; text-align:center;">${r.losses}</td>
        <td style="padding:5px 4px; text-align:center;">${r.draws}</td>
        <td style="padding:5px 4px; text-align:center; font-weight:700;">${r.pct}</td>
        <td style="padding:5px 4px; text-align:center; color:#475569;">${r.gb}</td>
      </tr>
    `;
  }).join("");
  const tableHtml = `
    <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff; margin-top:6px;">
      <div style="background:${headerBg}; color:#fff; padding:6px 10px; font-weight:700; font-size:12.5px;">${lg} 公式戦</div>
      <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin:0;">
        <thead>
          <tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;">
            <th style="padding:4px; text-align:center;">順</th><th style="padding:4px; text-align:left;">球団</th><th style="padding:4px; text-align:center;">勝</th><th style="padding:4px; text-align:center;">敗</th><th style="padding:4px; text-align:center;">分</th><th style="padding:4px; text-align:center;">勝率</th><th style="padding:4px; text-align:center;">差</th>
          </tr>
        </thead>
        <tbody>${trHtml}</tbody>
      </table>
    </div>
  `;
  if (collapsible) {
    return `
      <details class="standings-accordion">
        <summary class="standings-accordion-summary">
          <span>🏆 ${standingsObj.year || ""}年 ${lg}公式戦 順位表を見る</span>
          <span class="standings-accordion-hint">▼ タップで開閉</span>
        </summary>
        <div class="standings-accordion-body">${tableHtml}</div>
      </details>
    `;
  }
  return `<div style="margin-top:10px;"><div style="font-weight:700; color:#0f2942; margin-bottom:2px; font-size:13px;">🏆 ${standingsObj.year || ""}年 ${lg}公式戦 順位表</div>${tableHtml}</div>`;
}

function getLeagueEnvBannerHtml(leagueOrMinor = "NPB") {
  const map = {
    DSL:  "※DSL（ドミニカン・サマーリーグ）は16〜18歳中心の国際育成リーグです。",
    R:    "※MLBマイナー(R)は超粗削り・四球多め・実力差大の育成環境です。",
    "1A": "※MLBマイナー(1A)は粗削り・四球多めの若手育成環境です。",
    "2A": "※MLBマイナー(2A)は有望株がぶつかり合う3Aより投高の関門です。",
    "3A": "※3Aは打者天国（HR・四球・BABIPが高く、投手は防御率が悪化しやすい環境）です。",
    CPBL: "※CPBLはコンタクト・安打が出やすく三振少なめの打者寄り環境です。",
    KBO:  "※KBOはNPBより明確な打高投低リーグ（打率・出塁・HRすべて出やすい環境）です。",
    NPB:  "※NPBは世界屈指の投高打低リーグ（基準1.00：打率は抑えめ・投手は好防御率が出やすい環境）です。",
    MLB:  "※MLBは最高難度リーグ（打者は三振増・打率減、投手は被長打・失点増の環境）です。"
  };
  const note = map[leagueOrMinor] || map.NPB;
  return `<div style="margin-bottom:8px; padding:6px 10px; border-radius:6px; background:#eff6ff; border-left:3px solid #2563eb; color:#1e3a8a; font-size:12px; font-weight:700;">${note}</div>`;
}

async function openNpbStandingsAndColorsModal() {
  if (typeof player !== "undefined" && player && player.leagueMode === "MLB" && typeof mlbTeamsData !== "undefined") {
    const divMeta = typeof MLB_DIVISIONS_META !== "undefined" ? MLB_DIVISIONS_META : [
      { code: "AL", title: "アメリカン・リーグ (AL)", bg: "#1e3a8a" },
      { code: "NL", title: "ナショナル・リーグ (NL)", bg: "#991b1b" }
    ];
    const divMap = typeof MLB_DIVISION_MAP !== "undefined" ? MLB_DIVISION_MAP : (typeof MLB_LEAGUE_MAP !== "undefined" ? MLB_LEAGUE_MAP : {});
    const renderMlbDivBox = (d) => {
      const keys = Object.keys(mlbTeamsData).filter(k => (divMap[k] || "NL_W") === d.code);
      const rows = keys.map(k => {
        const tm = mlbTeamsData[k];
        const isMe = player.teamKey === k;
        const strNum = Math.max(1, Math.min(6, Math.round(tm.teamStrength || 4)));
        const stars = "★".repeat(strNum) + "☆".repeat(6 - strNum);
        const pTag = (tm.pitchWeight || 1) >= 1.08 ? "投◎" : ((tm.pitchWeight || 1) <= 0.94 ? "投△" : "投○");
        const bTag = (tm.batWeight || 1) >= 1.08 ? "打◎" : ((tm.batWeight || 1) <= 0.94 ? "打△" : "打○");
        const tmProf = typeof getMlbTeamProfile === "function" ? getMlbTeamProfile(k, player) : null;
        const phaseBadge = tmProf
          ? `<span style="display:inline-block; padding:1px 5px; border-radius:4px; font-size:10px; font-weight:700; color:${tmProf.phaseColor}; background:${tmProf.phaseBg}; border:1px solid ${tmProf.phaseColor}33;">${tmProf.phaseIcon}${tmProf.phaseShort}</span> <span style="display:inline-block; padding:1px 5px; border-radius:4px; font-size:10px; font-weight:700; color:${tmProf.marketColor}; background:${tmProf.marketBg}; border:1px solid ${tmProf.marketColor}33;">${tmProf.marketIcon}${tmProf.marketLabel}</span>`
          : "";
        const parkName = (typeof findParkDynamicConfig === "function" && tm.parkId && findParkDynamicConfig(tm.parkId)?.name) || "";
        return `
          <tr style="${isMe ? "background:#eff6ff; font-weight:700;" : ""} border-bottom:1px solid #e2e8f0;">
            <td style="padding:5px; vertical-align:top;">
              <span style="display:inline-block; padding:2px 6px; border-radius:4px; color:#fff; background:${tm.bg}; font-size:11px; font-weight:700;">${tm.name}</span>${isMe ? ` <span style="font-size:10px; color:#1d4ed8;">★</span>` : ""}
              <div style="font-size:10px; color:#b45309; margin-top:2px;">${stars} <span style="color:#475569;">(${pTag}/${bTag})</span></div>
              ${phaseBadge ? `<div style="margin-top:2px;">${phaseBadge}</div>` : ""}
            </td>
            <td style="padding:5px; font-size:11px; vertical-align:top;">
              <div style="font-weight:700; color:#0f2942;">${tm.identity || ""}</div>
              <div style="font-size:10px; color:#475569;">🏟️ ${parkName}（HR ${tm.pfHR}）</div>
              <div style="font-size:10px; color:#64748b;">${tm.parkNote || ""}</div>
            </td>
          </tr>
        `;
      }).join("");
      return `
        <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
          <div style="background:${d.bg}; color:#fff; padding:5px 10px; font-weight:700; font-size:12px;">${d.title}</div>
          <table style="width:100%; border-collapse:collapse; margin:0; text-align:left;"><tbody>${rows}</tbody></table>
        </div>
      `;
    };
    const divGridHtml = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:8px; margin-bottom:10px;">${divMeta.map(renderMlbDivBox).join("")}</div>`;
    const standingsHtml = player.lastMlbStandings
      ? renderMlbStandingsHtml(player.lastMlbStandings)
      : `<div style="font-size:12px; color:#64748b; margin-top:4px;">※MLB公式戦順位表はシーズン終了後に表示されます。</div>`;
    const mlbEnvKey = player.mlbRosterStatus === "MINORS" && typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "MLB";
    const envBannerMlb = getLeagueEnvBannerHtml(mlbEnvKey);
    await triggerEvent({
      title: "🏟️ MLB 30球団・本拠地＆順位表",
      html: `${envBannerMlb}${divGridHtml}${standingsHtml}`,
      wide: true,
      forceShow: true,
      choices: [{ label: "閉じる", value: true }]
    });
    return;
  }

  if (typeof player !== "undefined" && player && (player.leagueMode === "KBO" || player.leagueMode === "CPBL")) {
    const lg = player.leagueMode;
    const src = lg === "KBO" ? (typeof kboTeamsData !== "undefined" ? kboTeamsData : {}) : (typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {});
    const stObj = lg === "KBO" ? player.lastKboStandings : player.lastCpblStandings;
    const rows = Object.keys(src).map(k => {
      const tm = src[k];
      const isMe = player.teamKey === k;
      const strNum = Math.max(1, Math.min(6, Math.round(tm.teamStrength || 4)));
      const stars = "★".repeat(strNum) + "☆".repeat(6 - strNum);
      const pTag = (tm.pitchWeight || 1) >= 1.08 ? "投◎" : ((tm.pitchWeight || 1) <= 0.94 ? "投△" : "投○");
      const bTag = (tm.batWeight || 1) >= 1.08 ? "打◎" : ((tm.batWeight || 1) <= 0.94 ? "打△" : "打○");
      const parkName = (typeof findParkDynamicConfig === "function" && tm.parkId && findParkDynamicConfig(tm.parkId)?.name) || "";
      return `
        <tr style="${isMe ? "background:#eff6ff; font-weight:700;" : ""} border-bottom:1px solid #e2e8f0;">
          <td style="padding:5px; white-space:nowrap;">
            <span style="display:inline-block; padding:2px 7px; border-radius:4px; color:#fff; background:${tm.bg}; font-size:11.5px; font-weight:700;">${tm.name}</span>${isMe ? ` <span style="font-size:10px; color:#1d4ed8;">★</span>` : ""}
          </td>
          <td style="padding:5px; font-size:11px;">
            <div style="font-weight:700; color:#0f2942;">${tm.identity || ""}</div>
            <div style="font-size:10px; color:#64748b;">${tm.needNote || ""}</div>
          </td>
          <td style="padding:5px; font-size:11px;">
            <div style="font-weight:700; color:#334155;">🏟️ ${parkName}（HR ${tm.pfHR}）</div>
            <div style="font-size:10px; color:#64748b;">${tm.parkNote || ""}</div>
          </td>
          <td style="padding:5px; font-size:11px; white-space:nowrap;">
            <div style="color:#b45309;">${stars}</div>
            <div style="color:#475569;">${pTag} / ${bTag}</div>
          </td>
        </tr>
      `;
    }).join("");
    const standingsHtml = stObj
      ? renderForeignStandingsHtml(stObj)
      : `<div style="font-size:12px; color:#64748b; margin-top:4px;">※${lg}公式戦順位表はシーズン終了後に表示されます。</div>`;
    const envBannerAsian = getLeagueEnvBannerHtml(lg);
    await triggerEvent({
      title: `🏟️ ${lg} 球団カラー・本拠地＆順位表`,
      html: `${envBannerAsian}<div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff; margin-bottom:10px;"><div style="background:#1e40af; color:#fff; padding:5px 10px; font-weight:700; font-size:12px;">${lg} 参加球団（球団カラー＆本拠地）</div><div style="overflow-x:auto;"><table style="width:100%; border-collapse:collapse; margin:0; text-align:left;"><thead><tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;"><th style="padding:4px 5px;">球団</th><th style="padding:4px 5px;">カラー・方針</th><th style="padding:4px 5px;">本拠地特徴</th><th style="padding:4px 5px;">戦力・投打</th></tr></thead><tbody>${rows}</tbody></table></div></div>${standingsHtml}`,
      wide: true,
      forceShow: true,
      choices: [{ label: "閉じる", value: true }]
    });
    return;
  }

  if (typeof teamsData === "undefined") return;
  if (typeof ensureNpbTeamDynamics === "function" && typeof player !== "undefined" && player) {
    ensureNpbTeamDynamics(player);
  }
  const styleLabelMap = {
    BALANCED: "⚖️バランス",
    OFFENSE: "🔥攻撃",
    DEFENSE: "🛡️守備",
    YOUTH: "🌱育成",
    VETERAN: "👑実績"
  };
  const renderLeagueColors = (leagueCode, leagueTitle, headerBg) => {
    const keys = Object.keys(teamsData).filter(k => teamsData[k].league === leagueCode);
    const rows = keys.map(k => {
      const base = teamsData[k];
      const prof = typeof getTeamIdentityProfile === "function" ? getTeamIdentityProfile(k) : base;
      const isMe = typeof player !== "undefined" && player && player.leagueMode === "NPB" && player.teamKey === k;
      const strNum = Math.max(1, Math.min(6, Math.round(prof.teamStrength || 4)));
      const stars = "★".repeat(strNum) + "☆".repeat(6 - strNum);
      const pw = prof.pitchWeight || 1.0;
      const bw = prof.batWeight || 1.0;
      const pTag = pw >= 1.10 ? "投◎" : (pw <= 0.94 ? "投△" : "投○");
      const bTag = bw >= 1.10 ? "打◎" : (bw <= 0.94 ? "打△" : "打○");
      const stPoolTxt = (prof.stylePool || ["BALANCED"]).map(s => styleLabelMap[s] || s).join("・");
      const lastRankTxt = prof.lastRank ? `${prof.lastRank}位` : "-";
      return `
        <tr style="${isMe ? "background:#eff6ff; font-weight:700;" : ""} border-bottom:1px solid #e2e8f0;">
          <td style="padding:5px; white-space:nowrap;">
            <span style="display:inline-block; padding:2px 7px; border-radius:4px; color:#fff; background:${base.bg}; font-size:11.5px; font-weight:700;">${base.name}</span>
            ${isMe ? `<span style="font-size:10px; color:#1d4ed8; margin-left:3px;">★</span>` : ""}
          </td>
          <td style="padding:5px; font-size:11.5px;">
            <div style="font-weight:700; color:#0f2942;">${prof.identity || ""}</div>
            <div style="font-size:10px; color:#64748b;">${prof.needNote || ""}</div>
          </td>
          <td style="padding:5px; font-size:11px; white-space:nowrap;">
            <div style="color:#b45309;">${stars}</div>
            <div style="color:#475569;">${pTag} / ${bTag}（前年${lastRankTxt}）</div>
          </td>
          <td style="padding:5px; font-size:11px; color:#334155; white-space:nowrap;">${stPoolTxt}</td>
        </tr>
      `;
    }).join("");
    return `
      <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff; margin-bottom:10px;">
        <div style="background:${headerBg}; color:#fff; padding:5px 10px; font-weight:700; font-size:12px;">${leagueTitle}</div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; margin:0; text-align:left;">
            <thead>
              <tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;">
                <th style="padding:4px 5px;">球団</th>
                <th style="padding:4px 5px;">カラー・方針</th>
                <th style="padding:4px 5px;">戦力・投打</th>
                <th style="padding:4px 5px;">監督傾向</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  const standingsHtml = (typeof player !== "undefined" && player && player.lastNpbStandings)
    ? renderNpbStandingsHtml(player.lastNpbStandings)
    : `<div style="font-size:12px; color:#64748b; margin-top:4px;">※公式戦順位表はシーズン終了後に表示されます。</div>`;

  const modalHtml = `
    ${getLeagueEnvBannerHtml("NPB")}
    ${renderLeagueColors("C", "セ・リーグ（球団カラー＆戦力）", "#15803d")}
    ${renderLeagueColors("P", "パ・リーグ（球団カラー＆戦力）", "#0369a1")}
    ${standingsHtml}
  `;

  await triggerEvent({
    title: "🏟️ NPB 12球団・順位表",
    html: modalHtml,
    wide: true,
    forceShow: true,
    choices: [{ label: "閉じる", value: true }]
  });
}

function showSeasonSummaryModal(yearPlayed, teamPlayedName, stats1, stats2, monthlyStats, teamLogHtml, titlesWon, salaryPreview = null, extra = {}) {
  let html = `<div class="season-summary-wrap">`;
  const isP = Boolean(player.isPitcher);
  const opt = (extra && typeof extra === "object") ? extra : {};
  const ps = opt.postingStatus && typeof opt.postingStatus === "object" ? opt.postingStatus : null;
  const isMobileSummaryCollapse = true;

  const ovReqDaysPost = player.faRequirementDays === 580 ? 580 : 1305;
  const ovDaysPost = typeof getOverseasFaDays === "function"
    ? getOverseasFaDays()
    : (typeof player.overseasFaDays === "number" ? player.overseasFaDays : (player.faTotalDays || 0));
  const hasOverseasFaPost = Boolean(player.hasOverseasFA) || ovDaysPost >= ovReqDaysPost || Boolean(player.hasNpbDomesticForeignExempt);
  const isForeignNpbPost = typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB");
  const _eraHasPostingUi = typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting;
  const canShowPostingPetition = _eraHasPostingUi
    && !player.isRetired
    && player.leagueMode === "NPB"
    && (player.proYear || 1) >= 4
    && !hasOverseasFaPost
    && !isForeignNpbPost
    && (player.contractYearsLeft || 0) <= 1
    && !player.postingApproved;

  const isMlbReport = player.leagueMode === "MLB";
  const majorLabel = isMlbReport ? "MLB" : "1軍";
  const minorLabel = isMlbReport
    ? `マイナー(${(Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0) ? player.mlbMinorSeasonHistory.join("→") : (typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "3A")})`
    : "2軍";

  const sumCsBadge = renderContractStatusBadgeHtml(getCurrentSeasonContractStatus(player), false);
  html += `<div class="season-summary-card">`;
  html += `<div style="font-weight:700; color:#1e40af; margin-bottom:4px;">【年間成績】（${teamPlayedName}${sumCsBadge}）</div>`;
  if (_eraHasPostingUi && !player.isRetired && (ps || canShowPostingPetition)) {
    let postTagHtml = "";
    if (ps && ps.approved) {
      postTagHtml = `<span class="summary-posting-pill is-approved">🗽 ポスティング：球団容認済${ps.isUnder25Or6Rule ? "（25歳ルール）" : ""}</span>`;
    } else if (ps && ps.canPetitionPosting) {
      postTagHtml = `<span class="summary-posting-pill is-petition">🗽 ポスティング：直訴で容認見込</span>`;
    } else if (ps && ps.petitionRejectedThisYear) {
      postTagHtml = `<span class="summary-posting-pill is-rejected">🗽 ポスティング：今季直訴見送り</span>`;
    } else if (canShowPostingPetition) {
      postTagHtml = `<span class="summary-posting-pill is-rejected">🗽 ポスティング：直訴可（条件要確認）</span>`;
    }
    if (postTagHtml) {
      html += `<div class="summary-posting-line">${postTagHtml}</div>`;
    }
  }
  if (isP) {
    const pr1 = calcPitcherRates(stats1);
    if (stats1.g > 0) {
      const reliefG1 = Math.max(0, (stats1.g || 0) - (stats1.gs || 0));
      html += `${majorLabel}登板: <b>${stats1.g}試合</b>（先発${stats1.gs || 0} / 救援${reliefG1}） / <b>${stats1.w}勝${stats1.l}敗</b> ${stats1.hld}H ${stats1.sv}S / <b>${formatInnings(stats1.ipOuts)}回</b> <b>${stats1.so}奪三振</b><br>`;
      if (typeof formatPitcherRoleGamesText === "function") {
        const sumPitchRoleText = formatPitcherRoleGamesText(stats1, player.posName, { compact: false });
        if (sumPitchRoleText) {
          html += `起用・順序別: <b>${sumPitchRoleText}</b><br>`;
        }
      }
      html += `防御率: <b>${pr1.era}</b> ｜ WHIP: <b>${pr1.whip}</b> ｜ 奪三振率: <b>${pr1.k9}</b> ｜ 勝率: <b>${pr1.winPct}</b>`;
      if ((stats1.gs || 0) > 0) {
        const qsPct = Math.round(((stats1.qs || 0) / stats1.gs) * 100);
        html += ` ｜ QS: <b>${stats1.qs || 0}回 (${qsPct}%)</b>`;
      }
      if ((stats1.perfectGames || 0) > 0) {
        html += `<br><span style="color:#b7791f; font-weight:bold;">👑 完全試合達成（${stats1.perfectGames}回）</span>`;
      } else if ((stats1.noHitters || 0) > 0) {
        html += `<br><span style="color:#c53030; font-weight:bold;">🚫 ノーヒットノーラン達成（${stats1.noHitters}回）</span>`;
      }
    } else {
      const pr2 = calcPitcherRates(stats2);
      html += `${majorLabel}登板なし（${minorLabel}: <b>${stats2.g}登板</b> / ${stats2.w}勝${stats2.l}敗 ${stats2.sv}S / ${formatInnings(stats2.ipOuts)}回 ${stats2.so}奪三振 / 防御率 <b>${pr2.era}</b>）`;
    }
    if (player.batCurrent1 && (player.batCurrent1.g || 0) > 0) {
      const twBrSum = calcRates(player.batCurrent1);
      html += `<div style="margin-top:5px; font-size:13px; color:#1e3a8a;">⚡ <b>二刀流（1軍打撃）：</b><b>${player.batCurrent1.g}試合</b> 打率<b>${twBrSum.avg}</b> <b>${player.batCurrent1.hr || 0}本</b> <b>${player.batCurrent1.rbi || 0}打点</b> OPS<b>${twBrSum.ops}</b></div>`;
    }
  } else {
    const r1 = calcRates(stats1);
    if (stats1.g > 0) {
      const sbAtt1 = (stats1.sb || 0) + (stats1.batterCs || 0);
      const sbPctTxt1 = sbAtt1 > 0 ? `<b>${r1.sbPct}</b> (${stats1.sb || 0}/${sbAtt1})` : `<b>-</b>`;
      const warBd1 = typeof calculateBatterWARBreakdown === "function"
        ? calculateBatterWARBreakdown(stats1, player, player.leagueMode || "NPB")
        : null;
      const warBdTxt1 = warBd1
        ? ` ｜ WAR: <b>${warBd1.total.toFixed(1)}</b>（打撃 ${warBd1.bat.toFixed(1)} / 走塁 ${warBd1.bsr.toFixed(1)} / 守備 ${warBd1.fld.toFixed(1)}）`
        : "";
      html += `${majorLabel}出場: <b>${stats1.g}試合</b> / ${stats1.ab}打数 <b>${stats1.h}安打</b> <b>${stats1.hr}本塁打</b> <b>${stats1.rbi}打点</b> ${stats1.sb}盗塁<br>`;
      if (typeof formatBatterPosGamesText === "function") {
        const sumPosText = formatBatterPosGamesText(stats1, player.posKey, player.posName, { compact: false });
        if (sumPosText) {
          html += `ポジション別出場: <b>${sumPosText}</b><br>`;
        }
      }
      html += `打率: <b>${r1.avg}</b> ｜ 出塁率: <b>${r1.obp}</b> ｜ 長打率: <b>${r1.slg}</b> ｜ OPS: <b>${r1.ops}</b>`;
      html += `<br>盗塁成功率: ${sbPctTxt1}${warBdTxt1}`;
    } else {
      const r2 = calcRates(stats2);
      html += `${majorLabel}出場なし（${minorLabel}: <b>${stats2.g}試合</b> / ${stats2.ab}打数 ${stats2.h}安打 ${stats2.hr}本塁打 / 打率 <b>${r2.avg}</b>）`;
    }
  }
  const seasonInjG = player.seasonInjuryGames || 0;
  const remInjG = player.injuryGamesLeft || 0;
  const rawInjNames = Array.isArray(player.seasonInjuryNames) ? player.seasonInjuryNames.filter(Boolean) : [];
  const injCounts = {};
  rawInjNames.forEach(n => { injCounts[n] = (injCounts[n] || 0) + 1; });
  const injLabels = Object.entries(injCounts).map(([n, c]) => (c > 1 ? `${n}×${c}` : n));
  if (injLabels.length === 0 && (seasonInjG > 0 || remInjG > 0) && player.lastInjuryName) {
    injLabels.push(player.lastInjuryName);
  }
  const injTypeSuffix = injLabels.length > 0
    ? ` <span style="color:#7f1d1d; font-weight:600;">【${injLabels.map(x => escapeEventModalHtml(x)).join(" / ")}】</span>`
    : "";
  const injStatusText = (seasonInjG > 0 || remInjG > 0)
    ? `<span style="color:#c53030; font-weight:700;">今季 ${seasonInjG}試合離脱${remInjG > 0 ? `（現在も負傷中・残り約${remInjG}試合）` : ""}</span>${injTypeSuffix}`
    : `<span style="color:#047857; font-weight:700;">なし（全試合健康）</span>`;
  html += `<div style="margin-top:6px; font-size:13px;">🏥 <b>ケガ・離脱:</b> ${injStatusText}</div>`;
  if (salaryPreview) {
    html += `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1;">`;
    if (salaryPreview.newSal === null) {
      html += `💴 今季年俸: <b>${formatMoney(salaryPreview.curSal)}円</b> ｜ 来季年俸: <span style="color:#047857; font-weight:700;">${salaryPreview.note}</span>`;
    } else {
      const pctNum = parseFloat(salaryPreview.pct);
      let changeHtml = `<span style="color:#475569; font-weight:700;">現状維持（±0.0%）</span>`;
      if (salaryPreview.diff > 0) {
        changeHtml = `<span style="color:#15803d; font-weight:700;">▲ ${formatMoney(salaryPreview.diff)}円（+${salaryPreview.pct}%）</span>`;
      } else if (salaryPreview.diff < 0) {
        changeHtml = `<span style="color:#b91c1c; font-weight:700;">▼ ${formatMoney(Math.abs(salaryPreview.diff))}円（${pctNum}%）</span>`;
      }
      html += `💴 来季年俸見込み: <b style="font-size:15px;">${formatMoney(salaryPreview.newSal)}円</b>（今季 ${formatMoney(salaryPreview.curSal)}円 → ${changeHtml}）`;
      if (salaryPreview.note) {
        html += `<br><span style="font-size:12px; color:#64748b;">※${salaryPreview.note}</span>`;
      }
    }
    if (salaryPreview.incentivePreview) {
      const incP = salaryPreview.incentivePreview;
      if (incP.achieved && incP.bonusAmount > 0) {
        html += `<div style="margin-top:4px; font-size:12.5px; color:#b45309; font-weight:700;">🎯 出来高判定：達成見込み（+${formatMoney(incP.bonusAmount)}円）${incP.targetLabel ? ` <span style="font-weight:500; color:#64748b;">[${escapeEventModalHtml(incP.targetLabel)}]</span>` : ""}</div>`;
      } else {
        html += `<div style="margin-top:4px; font-size:12.5px; color:#64748b; font-weight:700;">🎯 出来高判定：未達見込み${incP.targetLabel ? ` <span style="font-weight:500;">（目標: ${escapeEventModalHtml(incP.targetLabel)}）</span>` : ""}</div>`;
      }
    }
    html += `</div>`;
  }
  html += `</div>`;

  // ② 表彰・レア称号・総括（沢村賞・ファームタイトル・V字復活・巡り合わせ）
  const summaryTopics = [];
  if (Array.isArray(opt.newlyUnlockedRare) && opt.newlyUnlockedRare.length > 0) {
    opt.newlyUnlockedRare.forEach(m => {
      const tierLabel = m.tier === "mythic" ? "MYTHIC" : "RARE";
      summaryTopics.push({
        icon: m.icon || "🌟",
        tone: "special",
        title: `新規レア称号獲得 [${tierLabel}]：${m.name}`,
        text: m.desc || ""
      });
    });
  }
  if (Array.isArray(titlesWon) && titlesWon.length > 0) {
    summaryTopics.push({
      icon: "👑",
      tone: "special",
      title: `獲得タイトル：${titlesWon.map(t => t.name).join("・")}`,
      text: opt.mlbBonusNote || ""
    });
  }
  if (Array.isArray(opt.farmTitlesWon) && opt.farmTitlesWon.length > 0) {
    summaryTopics.push({
      icon: "🏅",
      tone: "good",
      title: `ファームタイトル：${opt.farmTitlesWon.map(t => t.name).join("・")}`,
      text: player.leagueMode === "NPB" ? "監督信頼+6 / 来季春季キャンプA班抜擢ボーナス" : "監督信頼+6"
    });
  }
  if (opt.sawamuraReport) {
    const sw = opt.sawamuraReport;
    if (sw.noWinner && !sw.won) {
      summaryTopics.push({
        icon: "📋",
        tone: "info",
        title: "沢村賞：該当者なし",
        text: `選考基準 ${sw.count}/7項目達成（先発陣全体が規定水準に届かず）`
      });
    } else {
      const missedTxt = sw.missedLabels && sw.missedLabels.length > 0
        ? ` / 未達: ${sw.missedLabels.join("・")}`
        : " / 満場一致・7項目達成";
      summaryTopics.push({
        icon: sw.won ? "🏆" : "📋",
        tone: sw.won ? "special" : "info",
        title: sw.won ? `沢村賞受賞（${sw.count}/7項目達成）` : `沢村賞選考（${sw.count}/7項目達成・選外）`,
        text: `達成: ${(sw.metLabels || []).join("・")}${missedTxt}`
      });
    }
  }
  if (player.selectedAllStarThisYear || player._allStarSummaryThisYear) {
    const asInfo = player._allStarSummaryThisYear || {};
    const asTag = asInfo.titleTag || (player.leagueMode === "MLB" ? "MLB オールスター" : (player.leagueMode === "KBO" ? "KBO オールスター" : (player.leagueMode === "CPBL" ? "CPBL 台湾明星賽" : "オールスター")));
    const asRoute = asInfo.routeLabel || "選出";
    const asCnt = asInfo.count || player.allStarCount || 1;
    const asBonusTxt = asInfo.bonus ? `賞金 ${formatMoney(asInfo.bonus)}円` : "";
    const asNoteTxt = [asBonusTxt, asInfo.routeNote || ""].filter(Boolean).join(" / ");
    summaryTopics.push({
      icon: "✨",
      tone: "special",
      title: `${asTag} ${asRoute}（通算${asCnt}回目）`,
      text: asNoteTxt || `${asTag}に出場しました。`
    });
  }
  if (player._freshAllStarSummaryThisYear) {
    const fr = player._freshAllStarSummaryThisYear;
    const frTitle = fr.awardTag
      ? `フレッシュオールスター【${fr.awardTag}】受賞（通算${fr.count || player.freshAllStarCount || 1}回目）`
      : `フレッシュオールスター出場（通算${fr.count || player.freshAllStarCount || 1}回目）`;
    const frParts = [];
    if (fr.money > 0) frParts.push(`賞金 ${fr.money}万円`);
    frParts.push(`ファン支持+${fr.fan || 0} / 監督信頼+${fr.trust || 0}`);
    if (fr.isIkusei) frParts.push("育成アピール評価UP");
    summaryTopics.push({
      icon: "🌟",
      tone: fr.awardTag ? "special" : "good",
      title: frTitle,
      text: frParts.join(" / ")
    });
  }
  if (opt.isVComebackSeason) {
    summaryTopics.push({
      icon: "✨",
      tone: "good",
      title: "スランプ脱出・V字復活シーズン",
      text: "昨季までの苦境を乗り越え、見事な復活の成績を残しました。"
    });
  }
  if (opt.varianceHintHtml) {
    const plainVar = String(opt.varianceHintHtml).replace(/<[^>]*>/g, "").replace(/^([✨🌧️]\s*)?【今季の巡り合わせ】\s*/, "").trim();
    const isGoodVar = String(opt.varianceHintHtml).includes("✨");
    summaryTopics.push({
      icon: isGoodVar ? "✨" : "🌧️",
      tone: isGoodVar ? "good" : "warn",
      title: "今季の巡り合わせ",
      text: plainVar
    });
  }
  if (summaryTopics.length > 0) {
    html += `<div class="preseason-report-section">`;
    html += `<div class="preseason-report-sec-title">🏆 表彰・称号・シーズン総括</div>`;
    html += `<div class="preseason-report-list">${renderPreseasonReportItemsHtml(summaryTopics)}</div>`;
    html += `</div>`;
  }

  if (teamLogHtml) {
    if (isMobileSummaryCollapse) {
      html += `<details class="standings-accordion">`;
      html += `<summary class="standings-accordion-summary"><span>🏟️ チーム成績・PS・代表結果を見る</span><span class="standings-accordion-hint">▼ タップで開閉</span></summary>`;
      html += `<div class="standings-accordion-body"><div style="font-size:12.5px; line-height:1.6; color:#0f172a;">${teamLogHtml}</div></div>`;
      html += `</details>`;
    } else {
      html += `<div class="preseason-report-section">`;
      html += `<div class="preseason-report-sec-title">🏟️ チーム成績・ポストシーズン・代表結果</div>`;
      html += `<div style="font-size:13px; line-height:1.65; color:#0f172a;">${teamLogHtml}</div>`;
      html += `</div>`;
    }
  }

  const displayHighlights = typeof getDisplaySeasonHighlights === "function"
    ? getDisplaySeasonHighlights(player, 6)
    : [];
  const highlightsListHtml = displayHighlights.map(hl => {
    const colorGroup = typeof getSeasonHighlightColorGroup === "function"
      ? getSeasonHighlightColorGroup(hl.type)
      : "normal";
    const prioBadge = hl.priority === "S" ? `<span class="hl-prio-badge">重要</span>` : "";
    return `<div class="season-highlight-item hl-${colorGroup}${hl.priority === "S" ? " is-priority-s" : ""}">`
      + `<span class="hl-month">[${hl.month}月]</span>`
      + prioBadge
      + `<span class="hl-text">${escapeEventModalHtml(hl.text)}</span>`
      + `</div>`;
  }).join("");
  if (isMobileSummaryCollapse && displayHighlights.length > 0) {
    html += `<details class="standings-accordion">`;
    html += `<summary class="standings-accordion-summary"><span>✨ 今季ハイライト（${displayHighlights.length}件）を見る</span><span class="standings-accordion-hint">▼ タップで開閉</span></summary>`;
    html += `<div class="standings-accordion-body"><div class="season-highlights-list">${highlightsListHtml}</div></div>`;
    html += `</details>`;
  } else {
    html += `<div class="season-highlights-box">`;
    html += `<div class="season-highlights-title">✨ 今季ハイライト</div>`;
    html += `<div class="season-highlights-list">${highlightsListHtml}</div></div>`;
  }
  if (Array.isArray(monthlyStats) && monthlyStats.length > 0) {
    const hasAnyMajorInMonthly = monthlyStats.some(ms => (ms.g || 0) > 0 && ms.leagueMode !== "JP_INDIE");
    const hasMajorAppearances = Boolean((stats1 && (stats1.g || 0) > 0) || hasAnyMajorInMonthly);
    const useFarmMonthly = !hasMajorAppearances;
    const monthLabelMap = {
      1: "3・4月",
      2: "5月",
      3: "6月",
      4: "7月",
      5: "8月",
      6: "9・10月"
    };
    const distinctLeagues = new Set(monthlyStats.map(ms => ms && ms.leagueMode).filter(Boolean));
    const hasCrossLeagueMonthly = distinctLeagues.size >= 2 || monthlyStats.some(ms => Boolean(ms && ms.movedAfterMonth));
    const getMonthLeagueBadge = (ms) => {
      if (!hasCrossLeagueMonthly || !ms || !ms.leagueMode) return "";
      const lgTag = ms.leagueMode === "JP_INDIE" ? "独立L" : ms.leagueMode;
      return ` <span style="font-size:10px; font-weight:600; color:#475569; background:#e2e8f0; padding:1px 4px; border-radius:3px;">${escapeEventModalHtml(lgTag)}</span>`;
    };
    const getMonthlyRowLabel = (ms) => {
      const base = (ms && ms.monthLabel) || monthLabelMap[ms?.monthNo] || `${ms?.monthNo}ヶ月目`;
      return `<b>${base}</b>${getMonthLeagueBadge(ms)}`;
    };
    const fallbackRow = isP
      ? { g: 0, w: 0, l: 0, hld: 0, sv: 0, ipOuts: 0, so: 0, era: "-.--" }
      : { g: 0, ab: 0, h: 0, hr: 0, rbi: 0, sb: 0, avg: ".000" };

    const isMobileMonthlyCollapse = isMobileSummaryCollapse;

    if (isMobileMonthlyCollapse) {
      html += `<details class="standings-accordion">`;
      html += `<summary class="standings-accordion-summary"><span>📊 月別成績（${useFarmMonthly ? minorLabel : majorLabel}）を見る</span><span class="standings-accordion-hint">▼ タップで開閉</span></summary>`;
      html += `<div class="standings-accordion-body">`;
    } else {
      html += `<div class="preseason-report-section">`;
      html += `<div class="preseason-report-sec-title">📊 月別成績（${useFarmMonthly ? minorLabel : majorLabel}）</div>`;
    }
    html += `<div class="stat-table-wrap"><table style="margin-top:0;"><thead><tr>`;
    if (isP) {
      html += `<th>月</th><th>登板</th><th>勝</th><th>敗</th><th>H</th><th>S</th><th>投球回</th><th>奪三振</th><th>防御率</th>`;
      html += `</tr></thead><tbody>`;
      monthlyStats.forEach(ms => {
        const isIndieRow = Boolean(ms && ms.leagueMode === "JP_INDIE");
        const row = (useFarmMonthly && !isIndieRow) ? (ms.farm || fallbackRow) : ms;
        html += `<tr>`;
        html += `<td>${getMonthlyRowLabel(ms)}</td>`;
        html += `<td>${row.g || 0}</td><td>${row.w || 0}</td><td>${row.l || 0}</td><td>${row.hld || 0}</td><td>${row.sv || 0}</td><td>${formatInnings(row.ipOuts || 0)}</td><td>${row.so || 0}</td><td><b>${row.era || "-.--"}</b></td>`;
        html += `</tr>`;
      });
    } else {
      html += `<th>月</th><th>試合</th><th>打数</th><th>安打</th><th>本塁打</th><th>打点</th><th>盗塁</th><th>打率</th>`;
      html += `</tr></thead><tbody>`;
      monthlyStats.forEach(ms => {
        const isIndieRow = Boolean(ms && ms.leagueMode === "JP_INDIE");
        const row = (useFarmMonthly && !isIndieRow) ? (ms.farm || fallbackRow) : ms;
        html += `<tr>`;
        html += `<td>${getMonthlyRowLabel(ms)}</td>`;
        html += `<td>${row.g || 0}</td><td>${row.ab || 0}</td><td>${row.h || 0}</td><td>${row.hr || 0}</td><td>${row.rbi || 0}</td><td>${row.sb || 0}</td><td><b>${row.avg || ".000"}</b></td>`;
        html += `</tr>`;
      });
    }
    html += `</tbody></table></div>`;
    if (hasCrossLeagueMonthly) {
      html += `<div style="font-size:12px; color:#475569; line-height:1.5; margin-top:6px;">※シーズン途中のリーグ移籍に伴い、移籍決定月で出場を打ち切り、移籍準備・契約交渉期間を経て翌月から新リーグに出場しています。</div>`;
    }
    html += isMobileMonthlyCollapse ? `</div></details>` : `</div>`;
  }

  if (player.leagueMode === "NPB" && player.lastNpbStandings && player.lastNpbStandings.year === yearPlayed) {
    html += renderNpbStandingsHtml(player.lastNpbStandings, true);
  } else if (player.leagueMode === "MLB" && player.lastMlbStandings && player.lastMlbStandings.year === yearPlayed) {
    html += renderMlbStandingsHtml(player.lastMlbStandings, true);
  } else if (player.leagueMode === "KBO" && player.lastKboStandings && player.lastKboStandings.year === yearPlayed) {
    html += renderForeignStandingsHtml(player.lastKboStandings, true);
  } else if (player.leagueMode === "CPBL" && player.lastCpblStandings && player.lastCpblStandings.year === yearPlayed) {
    html += renderForeignStandingsHtml(player.lastCpblStandings, true);
  }

  if (typeof renderSpecialModeSummarySectionHtml === "function") {
    html += renderSpecialModeSummarySectionHtml();
  }
  if (_eraHasPostingUi && ps && ps.approved && !player.isRetired) {
    const under25Txt = ps.isUnder25Or6Rule
      ? `<div style="font-size:12px; color:#475569; margin-top:4px;">※25歳未満またはプロ実働6年未満のため、MLBのインターナショナル・ボーナスプール規定によりマイナー契約からのスタートになります。</div>`
      : "";
    const _eraPostRulesUi = typeof getEraPostingRules === "function" ? getEraPostingRules(player) : null;
    const _eraPostNoteUi = (_eraPostRulesUi && _eraPostRulesUi.detail) ? `<div style="font-size:11.5px; color:#1e40af; margin-top:4px;">📜 ${_eraPostRulesUi.label}：${_eraPostRulesUi.detail}</div>` : "";
    const postApproveBody = (ps.approvedByPetition
      ? "球団フロントが事前の約束通りポスティングによるMLB挑戦を正式に容認しました。MLB球団からのオファーを確認しますか？"
      : "今季の活躍を受け、球団がポスティングシステムによるメジャー挑戦を容認しました。MLB球団からのオファーを確認しますか？") + _eraPostNoteUi;
    html += `<div class="preseason-report-section">`;
    html += `<div class="preseason-report-sec-title" style="color:#1e40af;">🗽 ポスティング挑戦の容認</div>`;
    html += `<div class="preseason-report-item tone-info"><div class="preseason-report-item-body" style="margin-top:0; color:#1e293b;">${postApproveBody}${under25Txt}</div></div>`;
    html += `</div>`;
  } else if (_eraHasPostingUi && ps && ps.canPetitionPosting && !player.isRetired) {
    html += `<div class="preseason-report-section">`;
    html += `<div class="preseason-report-sec-title" style="color:#92400e;">🗽 ポスティング移籍について</div>`;
    html += `<div class="preseason-report-item tone-special"><div class="preseason-report-item-body" style="margin-top:0; color:#78350f;">ポスティングによるMLB挑戦を球団から容認してもらえる見込みがあります。挑戦を目指す場合は、下の「🗣️ 球団・監督へ要望（直訴）する」から申請できます。<div style="font-size:12px; color:#92400e; margin-top:3px;">（※球団のポスティング姿勢・通算/今季成績・監督信頼度によって容認されるか判断されます）</div></div></div>`;
    html += `</div>`;
  } else if (_eraHasPostingUi && ps && ps.petitionRejectedThisYear && !player.isRetired) {
    html += `<div class="preseason-report-section">`;
    html += `<div class="preseason-report-sec-title" style="color:#475569;">🗽 ポスティング移籍について</div>`;
    html += `<div class="preseason-report-item tone-normal"><div class="preseason-report-item-body" style="margin-top:0; color:#334155;">今オフのポスティング容認は得られませんでした。通常の契約更改・オフシーズンへ進みます。</div></div>`;
    html += `</div>`;
  }
  html += `</div>`;

  const summaryChoices = [];
  if (_eraHasPostingUi && ps && ps.approved && !player.isRetired) {
    summaryChoices.push({ label: "✈️ ポスティングでMLBオファーを聞く", value: "posting_go" });
    summaryChoices.push({ label: "🇯🇵 まだ日本球界で記録を追い続ける（通常オフへ）", value: "posting_skip" });
    if (!player.petitionUsedThisYear) {
      summaryChoices.push({ label: "🗣️ 球団・監督へ要望（直訴）する（コンバート・起用法）", value: "petition" });
    }
  } else {
    if (!player.petitionUsedThisYear && !player.isRetired) {
      summaryChoices.push({ label: canShowPostingPetition ? "🗣️ 球団・監督へ要望（直訴）する（コンバート・起用法・ポスティング）" : "🗣️ 球団・監督へ要望（直訴）する（コンバート・起用法）", value: "petition" });
    }
    summaryChoices.push({ label: player.isRetired ? "🎤 現役引退・セカンドキャリアへ進む" : "➡️ オフシーズン（契約更改）へ進む", value: "next" });
  }

  return triggerEvent({
    title: `📊 ${yearPlayed}年 シーズン成績レポート`,
    policyKey: "career_milestone_major",
    forceShow: true,
    html,
    wide: true,
    choices: summaryChoices
  });
}

function renderPreseasonReportItemsHtml(items = []) {
  if (!Array.isArray(items) || items.length === 0) return "";
  return items.map(it => {
    const toneCls = ["good", "warn", "info", "special"].includes(it.tone) ? `tone-${it.tone}` : "tone-normal";
    const icon = escapeEventModalHtml(it.icon || "📰");
    const title = escapeEventModalHtml(it.title || "");
    const text = escapeEventModalHtml(it.text || "");
    return `
      <div class="preseason-report-item ${toneCls}">
        <div class="preseason-report-item-head">${icon} <span>${title}</span></div>
        ${text ? `<div class="preseason-report-item-body">${text}</div>` : ""}
      </div>
    `;
  }).join("");
}

function renderPreseasonReportHtml(report) {
  if (!report) return "";
  const safeTeam = escapeEventModalHtml(report.teamName || "");
  const safeOutlook = escapeEventModalHtml(report.teamOutlookText || "");
  const safeSub = escapeEventModalHtml(report.teamSubText || "");
  const safeRoster = escapeEventModalHtml(report.rosterBadgeText || "");
  const safeRole = escapeEventModalHtml(report.roleText || "");
  const safeContract = escapeEventModalHtml(report.contractText || "");

  let html = `
    <div class="preseason-report-wrap">
      <div class="preseason-report-hero">
        <div class="preseason-report-hero-top">
          <div>
            <div class="preseason-report-team">${safeTeam}</div>
            <div class="preseason-report-sub">${safeOutlook}${safeSub ? ` ｜ ${safeSub}` : ""}</div>
          </div>
          <span class="preseason-report-roster-badge">${safeRoster}</span>
        </div>
        <div class="preseason-report-meta-row">
          <div><b>予想起用：</b>${safeRole}</div>
          <div><b>契約・背番号：</b>${safeContract}</div>
        </div>
      </div>
  `;

  if (Array.isArray(report.campItems) && report.campItems.length > 0) {
    html += `
      <div class="preseason-report-section">
        <div class="preseason-report-sec-title">🏕️ 春季キャンプ・オープン戦結果</div>
        <div class="preseason-report-list">${renderPreseasonReportItemsHtml(report.campItems)}</div>
      </div>
    `;
  }

  html += `
    <div class="preseason-report-section">
      <div class="preseason-report-sec-title">🏟️ 球団・補強・首脳陣トピック</div>
      <div class="preseason-report-list">${renderPreseasonReportItemsHtml(report.teamItems)}</div>
    </div>
    <div class="preseason-report-section">
      <div class="preseason-report-sec-title">🎯 コンディション＆今季の焦点</div>
      <div class="preseason-report-list">${renderPreseasonReportItemsHtml(report.conditionItems)}</div>
    </div>
  `;

  if (Array.isArray(report.recordItems) && report.recordItems.length > 0) {
    html += `
      <div class="preseason-report-section">
        <div class="preseason-report-sec-title">🔥 達成目前の記録・球界トピック</div>
        <div class="preseason-report-list">${renderPreseasonReportItemsHtml(report.recordItems)}</div>
      </div>
    `;
  }
  html += `</div>`;
  return html;
}

function renderPreseasonReportLogCard(report) {
  if (!report) return "";
  const safeTeam = escapeEventModalHtml(report.teamName || "");
  const safeRoster = escapeEventModalHtml(report.rosterBadgeText || "");
  const safeRole = escapeEventModalHtml(report.roleText || "");
  const allHighlights = [
    ...(Array.isArray(report.campItems) ? report.campItems : []),
    ...(Array.isArray(report.teamItems) ? report.teamItems : []),
    ...(Array.isArray(report.conditionItems) ? report.conditionItems : []),
    ...(Array.isArray(report.recordItems) ? report.recordItems : [])
  ];
  const linesHtml = allHighlights.map(it => {
    const ic = escapeEventModalHtml(it.icon || "📰");
    const tt = escapeEventModalHtml(it.title || "");
    const tx = escapeEventModalHtml(it.text || "");
    return `<div class="preseason-log-line">${ic} <b>${tt}</b>${tx ? `：${tx}` : ""}</div>`;
  }).join("");

  return `
    <div class="preseason-log-card">
      <div class="preseason-log-head">
        <span>📰 【${report.year}年 シーズン開幕前展望レポート】 ${safeTeam}</span>
        <span class="preseason-log-badge">${safeRoster}</span>
      </div>
      <div class="preseason-log-sub">${escapeEventModalHtml(report.teamOutlookText || "")} ／ ${safeRole}</div>
      ${linesHtml}
    </div>
  `;
}

function showPreseasonReportModal(report) {
  if (!report) return Promise.resolve("start");
  return triggerEvent({
    title: `📰 ${report.year}年 シーズン開幕前展望レポート`,
    phaseLabel: `プロ${report.proYear}年目・${report.age}歳`,
    phaseIcon: "⚾",
    html: renderPreseasonReportHtml(report),
    wide: true,
    forceShow: true,
    choices: [{ label: "⚾ シーズン開幕へ進む！", value: "start" }]
  });
}

function logAmateur(msg) {
  const box = document.getElementById("amatLogBox");
  box.innerHTML = `<div>${msg}</div>` + box.innerHTML;
}

function syncPlayerStatDeltas(statKeys) {
  if (!player || !player.stats) return {};
  if (!player._lastStatSnapshot) {
    player._lastStatSnapshot = {};
    statKeys.forEach(k => { player._lastStatSnapshot[k] = player.stats[k] || 0; });
    player._lastStatDelta = {};
    return player._lastStatDelta;
  }
  let changed = false;
  const newDelta = {};
  statKeys.forEach(k => {
    const cur = player.stats[k] || 0;
    const prev = player._lastStatSnapshot[k];
    if (typeof prev === "number") {
      const diff = cur - prev;
      if (diff !== 0) changed = true;
      newDelta[k] = diff;
    } else {
      newDelta[k] = 0;
    }
  });
  if (changed) {
    player._lastStatDelta = newDelta;
    statKeys.forEach(k => { player._lastStatSnapshot[k] = player.stats[k] || 0; });
  }
  return player._lastStatDelta || {};
}

function applyStatDeltaBadge(statBox, deltaVal) {
  if (!statBox) return;
  let deltaEl = statBox.querySelector(".stat-delta");
  if (!deltaEl) {
    deltaEl = document.createElement("span");
    deltaEl.className = "stat-delta";
    const barEl = statBox.querySelector(".stat-bar");
    if (barEl) {
      statBox.insertBefore(deltaEl, barEl);
    } else {
      statBox.appendChild(deltaEl);
    }
  }
  statBox.classList.remove("stat-flash-up", "stat-flash-down");
  if (!deltaVal) {
    deltaEl.textContent = "";
    deltaEl.className = "stat-delta";
    deltaEl.style.display = "none";
  } else if (deltaVal > 0) {
    deltaEl.textContent = `+${deltaVal}`;
    deltaEl.className = "stat-delta is-up";
    deltaEl.style.display = "inline-block";
    void statBox.offsetWidth;
    statBox.classList.add("stat-flash-up");
  } else {
    deltaEl.textContent = `${deltaVal}`;
    deltaEl.className = "stat-delta is-down";
    deltaEl.style.display = "inline-block";
    void statBox.offsetWidth;
    statBox.classList.add("stat-flash-down");
  }
}

function updateAmateurStatsDisplay() {
  const isP = Boolean(player.isPitcher);
  const statsKeys = getStatKeys(isP);
  const deltaMap = syncPlayerStatDeltas(statsKeys);
  const namesMap = getStatNamesJP(isP);
  const slotSuffixes = ["Contact", "Power", "Eye", "Speed", "Arm", "Defense"];
  statsKeys.forEach((k, idx) => {
    const val = player.stats[k] || 0;
    const r = getRankInfo(val);
    const lblEl = document.getElementById(`amatLabel${idx}`);
    if (lblEl) lblEl.innerText = namesMap[k];
    const suf = slotSuffixes[idx];
    const rEl = document.getElementById(`amatRank${suf}`);
    rEl.innerText = r.rank;
    rEl.style.backgroundColor = r.color;
    rEl.style.color = r.textColor || "#ffffff";
    const valEl = document.getElementById(`amatStat${suf}`);
    valEl.innerHTML = (isP && k === "velocity")
      ? `${val}<span style="font-size:11px; display:block; color:#64748b;">${calcPitchSpeedKmh(val)}km/h</span>`
      : val;
    const statBox = valEl.closest(".stat-box");
    if (statBox) {
      applyStatDeltaBadge(statBox, deltaMap[k] || 0);
      const fill = statBox.querySelector(".stat-bar-fill");
      if (fill) {
        fill.style.width = `${Math.max(0, Math.min(100, val))}%`;
        fill.style.backgroundColor = r.color;
      }
    }
  });

  const sBadge = document.getElementById("scoutBadge");
  const pt = amateur.scoutPoint;
  let sRank = "E";
  let sColor = "#718096";
  if (pt >= 80) { sRank = "S (ドラ1筆頭候補)"; sColor = "#d69e2e"; }
  else if (pt >= 65) { sRank = "A (上位指名候補)"; sColor = "#e53e3e"; }
  else if (pt >= 50) { sRank = "B (中位本指名圏)"; sColor = "#3182ce"; }
  else if (pt >= 35) { sRank = "C (下位・素材型)"; sColor = "#38a169"; }
  else if (pt >= 20) { sRank = "D (下位・育成圏)"; sColor = "#805ad5"; }
  else { sRank = "E (指名圏外)"; sColor = "#718096"; }

  sBadge.innerText = `スカウト評価: ${sRank} [${pt}pt]`;
  sBadge.style.backgroundColor = sColor;
  if (typeof renderTwoWayAmateurBatStatsGrid === "function") {
    renderTwoWayAmateurBatStatsGrid();
  }
}

function syncEraSelectorAvailability() {
  const eraBox = document.getElementById("eraSetupBox");
  const eraSel = document.getElementById("inputEraId");
  const descEl = document.getElementById("eraSetupDesc");
  if (!eraSel) return;
  const devOpen = typeof isDevPreviewUnlocked === "function" && isDevPreviewUnlocked();
  if (eraBox) eraBox.style.display = devOpen ? "block" : "none";
  if (!devOpen) {
    eraSel.value = "MODERN_2026";
    return;
  }
  const nat = document.getElementById("inputNationality")?.value || "JPN";
  const isJapan = nat === "JPN";
  if (!isJapan) {
    eraSel.value = "MODERN_2026";
    eraSel.disabled = true;
    eraSel.style.background = "#e2e8f0";
    eraSel.style.color = "#64748b";
    eraSel.style.cursor = "not-allowed";
    if (eraBox) eraBox.style.opacity = "0.75";
    if (descEl) {
      descEl.textContent = "※ 時代設定（歴史・未来モード）は日本（NPB）スタート専用です。海外出身は現代（2026年〜）固定になります。";
    }
  } else {
    eraSel.disabled = false;
    eraSel.style.background = "#fff";
    eraSel.style.color = "";
    eraSel.style.cursor = "";
    if (eraBox) eraBox.style.opacity = "1";
    const ep = (typeof ERA_PRESETS !== "undefined" && ERA_PRESETS[eraSel.value])
      ? ERA_PRESETS[eraSel.value]
      : (typeof ERA_PRESETS !== "undefined" ? ERA_PRESETS.MODERN_2026 : null);
    if (descEl && ep) descEl.textContent = ep.description || "";
  }
}

function onNationalitySelectChange() {
  const nat = document.getElementById("inputNationality")?.value || "JPN";
  if (typeof syncEraSelectorAvailability === "function") syncEraSelectorAvailability();
  const btn = document.getElementById("startCareerBtn");
  const heroH2 = document.querySelector(".create-hero h2");
  const noteEl = document.getElementById("createPreviewNote");
  if (nat === "USA") {
    if (btn) btn.textContent = "🇺🇸 米国高校に入学してMLBを目指す";
    if (heroH2) heroH2.textContent = "🇺🇸 新規選手作成（アメリカ学生野球スタート）";
    if (noteEl) noteEl.textContent = "米国高校入学時点の基礎能力目安（※ショーケース・NCAA・JUCOを経てMLBへ）";
  } else if (nat === "DOM" || nat === "DO") {
    if (btn) btn.textContent = "🇩🇴 16歳・ドミニカ国際FA市場から始める";
    if (heroH2) heroH2.textContent = "🇩🇴 新規選手作成（ドミニカ16歳・DSLスタート）";
    if (noteEl) noteEl.textContent = "16歳でMLB国際FA（DSL➔R➔1A➔2A➔3A➔MLB｜契約漏れ時は再挑戦・NPBアカデミー・LMBルート）";
  } else if (nat === "VEN" || nat === "VE") {
    if (btn) btn.textContent = "🇻🇪 16歳・ベネズエラ国際FA市場から始める";
    if (heroH2) heroH2.textContent = "🇻🇪 新規選手作成（ベネズエラ16歳・DSLスタート）";
    if (noteEl) noteEl.textContent = "16歳でMLB国際FA（DSL➔R➔1A➔2A➔3A➔MLB｜契約漏れ時は再挑戦・NPBアカデミー・LMBルート）";
  } else if (nat === "CUB" || nat === "CU") {
    if (btn) btn.textContent = "🇨🇺 18歳・キューバ球界から世界へ挑む";
    if (heroH2) heroH2.textContent = "🇨🇺 新規選手作成（キューバ18歳・3ルート分岐）";
    if (noteEl) noteEl.textContent = "①連盟公式派遣(NPB育成/支配下) / ②亡命MLB国際FA(25歳・6年基準) / ③国内・LMB経由";
  } else if (nat === "KOR") {
    if (btn) btn.textContent = "🇰🇷 高校に入学してKBOを目指す";
    if (heroH2) heroH2.textContent = "🇰🇷 新規選手作成（韓国キャリアスタート）";
    if (noteEl) noteEl.textContent = "高校入学時点の基礎能力目安（※進路・ドラフト先はKBOになります）";
  } else if (nat === "TWN") {
    if (btn) btn.textContent = "🇹🇼 高校に入学してCPBLを目指す";
    if (heroH2) heroH2.textContent = "🇹🇼 新規選手作成（台湾キャリアスタート）";
    if (noteEl) noteEl.textContent = "高校入学時点の基礎能力目安（※進路・ドラフト先はCPBLになります）";
  } else {
    if (btn) btn.textContent = "🏫 高校に入学して野球人生を始める";
    if (heroH2) heroH2.textContent = "⚾ 新規選手作成（高校野球編スタート）";
    if (noteEl) noteEl.textContent = "高校入学時点の基礎能力目安（※個人差・天才肌補正あり）";
  }
  if (typeof saveCurrentStartSettings === "function") saveCurrentStartSettings();
}

function renderAmateurUI() {
  updateAmateurStatsDisplay();

  const resKey = player.injuryResilience || "C";
  const resInfo = (typeof injuryResilienceData !== "undefined" && injuryResilienceData[resKey]) ? injuryResilienceData[resKey] : { rank: "C", label: "普通" };
  const amatTwSuffix = (typeof isTwoWayActive === "function" && isTwoWayActive(player)) ? " / ⚡二刀流" : "";
  const _jhShortMap = {
    "中学硬式（シニア／ボーイズ）全国大会ベスト4・U-15代表候補クラス": "硬式全国4強・U-15代表級",
    "中学硬式・全国大会出場チームの主力／県選抜クラス": "硬式全国出場・県選抜",
    "中学硬式クラブのレギュラー／軟式県大会上位校の主力クラス": "硬式主力・軟式県上位",
    "地元中学野球部（軟式）の主力・地区大会上位クラス": "地元軟式・地区上位",
    "地元中学野球部（軟式）のレギュラー・地区大会出場クラス（硬式転向1年目）": "地元軟式・地区出場"
  };
  const _jhDisp = player.jhBackground ? (_jhShortMap[player.jhBackground] || player.jhBackground) : "";
  const amatJhSuffix = _jhDisp ? ` / 中学実績: ${_jhDisp}` : "";
  document.getElementById("amatPlayerSub").innerText = `${player.name} (${player.posName})${amatTwSuffix} / ${formatPlayerThrowsBats(player)} / 素質: ${player.type} / ケガ耐性: ${resInfo.rank} (${resInfo.label})${amatJhSuffix}`;
  const actionArea = document.getElementById("amatActionArea");
  actionArea.innerHTML = "";

  if (amateur.stage === "US_HS") {
    let usStepName = "";
    if (amateur.seasonStep === "SPRING_PRACTICE") usStepName = "春期練習";
    else if (amateur.seasonStep === "US_SPRING_STATE") usStepName = "春・州大会 (State Championship)";
    else if (amateur.seasonStep === "US_SUMMER_SHOWCASE") usStepName = "夏・全米ショーケース & トラベルボール";

    document.getElementById("amatPhaseTitle").innerText = `🇺🇸 米国高校${amateur.year}年 ・ ${usStepName}`;
    if (amateur.seasonStep === "SPRING_PRACTICE") {
      if (player.isPitcher) {
        actionArea.innerHTML = `
          <p style="font-weight: bold; margin-bottom: 10px;">今期のトレーニング方針を選択してください：</p>
          <div class="practice-grid">
            <div class="practice-card" onclick="doAmateurPractice('pitching')"><h4>⚾ 球速・制球強化</h4><p>フォーシームの球威とコマンドを磨き、ショーケースに備える。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('breaking')"><h4>🌀 変化球・スピン強化</h4><p>決め球のキレを磨き、三振を奪える投球を目指す。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('stamina')"><h4>🏃 フィジカル・体力強化</h4><p>スタミナと潜在能力の上限を引き上げる。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('fielding')"><h4>🛡️ 守備・回復力強化</h4><p>牽制・フィールディングとリカバリー能力を高める。</p></div>
            ${(typeof isTwoWayActive === "function" && isTwoWayActive(player)) ? `
            <div class="practice-card" style="border-color:#d97706; background:#fffbeb;" onclick="doAmateurPractice('tw_hybrid')"><h4>⚡ 二刀流ハイブリッド調整</h4><p>投球と打撃をバランス良く鍛え、投打双方の潜在上限を伸ばす。</p></div>
            <div class="practice-card" style="border-color:#ea580c; background:#fff7ed;" onclick="doAmateurPractice('tw_batting')"><h4>🏏 二刀流・打撃特化</h4><p>ミート・パワー・選球眼・走力を集中的に強化（投手は維持調整）。</p></div>
            ` : ""}
          </div>
        `;
      } else {
        actionArea.innerHTML = `
          <p style="font-weight: bold; margin-bottom: 10px;">今期のトレーニング方針を選択してください：</p>
          <div class="practice-grid">
            <div class="practice-card" onclick="doAmateurPractice('batting')"><h4>🏏 打撃・打球速度強化</h4><p>コンタクトと長打力（Exit Velocity）を伸ばす。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('defense')"><h4>🛡️ 守備・60yd走強化</h4><p>守備力・肩力・スピードを向上させる。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('physical')"><h4>🏋️ パワー＆フィジカル</h4><p>身体能力と潜在上限を引き上げる。</p></div>
            <div class="practice-card" onclick="doAmateurPractice('tactics')"><h4>🧠 選球眼・アプローチ</h4><p>選球眼とバットコントロールを磨く。</p></div>
          </div>
        `;
      }
    } else if (amateur.seasonStep === "US_SPRING_STATE") {
      actionArea.innerHTML = `
        <div style="background: #eff6ff; padding: 20px; border-radius: 8px; text-align: center; border: 1px solid #bfdbfe;">
          <h3 style="color: #1e3a8a;">⚾ 米国高校${amateur.year}年・春 州大会（State Championship）</h3>
          <p>春の公式戦「州トーナメント」に挑み、スカウトへのアピールを狙います！</p>
          <button onclick="playUsHsSpringState()" style="background: #1d4ed8; color:#fff; font-size: 16px; padding: 12px 30px; font-weight: bold;">🏆 州大会を戦う</button>
        </div>
      `;
    } else if (amateur.seasonStep === "US_SUMMER_SHOWCASE") {
      actionArea.innerHTML = `
        <div style="background: #fffbeb; padding: 20px; border-radius: 8px; text-align: center; border: 1px solid #fde68a;">
          <h3 style="color: #92400e;">🌟 米国高校${amateur.year}年・夏 ショーケース（Perfect Game等）</h3>
          <p>全米のスカウトが集う測定会＆トラベルボールで★評価を高めます！${amateur.year === 3 ? "<br><b>※終了後、7月MLBドラフト＆大学進路選択へ進みます！</b>" : ""}</p>
          <button onclick="playUsHsSummerShowcase()" style="background: #d97706; color:#fff; font-size: 16px; padding: 12px 30px; font-weight: bold;">🔥 ショーケースへ出場する</button>
        </div>
      `;
    }
    return;
  }

  if (amateur.stage === "HS") {
    let stepName = "";
    if (amateur.seasonStep === "SPRING_PRACTICE") stepName = "春季練習";
    else if (amateur.seasonStep === "SUMMER_TOURNAMENT") {
      stepName = amateur.hsCountry === "KR" ? "全国4大大会（黄金獅子旗・青龍旗）" : (amateur.hsCountry === "TW" ? "高中棒球聯賽（木棒/鋁棒聯賽）" : "夏の甲子園予選");
    } else if (amateur.seasonStep === "FALL_TOURNAMENT") {
      stepName = amateur.hsCountry === "KR" ? "秋季リーグ・大統領杯" : (amateur.hsCountry === "TW" ? "黒豹旗・玉山盃" : "秋季大会（選抜への道）");
    }

    document.getElementById("amatPhaseTitle").innerText = `高校${amateur.year}年生 ・ ${stepName}`;

    if (amateur.seasonStep === "SPRING_PRACTICE") {
      if (player.isPitcher) {
        actionArea.innerHTML = `
          <p style="font-weight: bold; margin-bottom: 10px;">今期の練習重点方針を選択してください：</p>
          <div class="practice-grid">
            <div class="practice-card" onclick="doAmateurPractice('pitching')">
              <h4>⚾ ブルペン投球強化（球速・制球）</h4>
              <p>ストレートの球速とコントロールを磨き、本格派投手としてアピールする。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('breaking')">
              <h4>🌀 変化球研究（キレ・制球）</h4>
              <p>決め球となる変化球の精度と落差を高め、三振を奪える投球を目指す。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('stamina')">
              <h4>🏃 走り込み＆体力強化（スタミナ・潜在）</h4>
              <p>強靭な下半身とスタミナを作り上げ、潜在能力の上限を引き上げる。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('fielding')">
              <h4>🛡️ 守備・コンディショニング（守備・回復）</h4>
              <p>バント処理や牽制などのフィールディングと、連投・故障に強い回復力を養う。</p>
            </div>
            ${(typeof isTwoWayActive === "function" && isTwoWayActive(player)) ? `
            <div class="practice-card" style="border-color:#d97706; background:#fffbeb;" onclick="doAmateurPractice('tw_hybrid')">
              <h4>⚡ 二刀流ハイブリッド調整（投打両面）</h4>
              <p>投球と打撃をバランス良く鍛え、投打双方の能力と潜在上限を引き上げる。</p>
            </div>
            <div class="practice-card" style="border-color:#ea580c; background:#fff7ed;" onclick="doAmateurPractice('tw_batting')">
              <h4>🏏 二刀流・打撃特化（バッティング強化）</h4>
              <p>ミート・パワー・選球眼・走力を集中的に鍛え上げる（投手能力は維持調整）。</p>
            </div>
            ` : ""}
          </div>
        `;
      } else {
        actionArea.innerHTML = `
          <p style="font-weight: bold; margin-bottom: 10px;">今期の練習重点方針を選択してください：</p>
          <div class="practice-grid">
            <div class="practice-card" onclick="doAmateurPractice('batting')">
              <h4>🏏 打撃特訓（バッティング強化）</h4>
              <p>ミート・パワーを中心に鍛え上げ、強打者としてのアピールを狙う。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('defense')">
              <h4>🛡️ 守備・走塁強化</h4>
              <p>守備力・肩力・走力を向上させ、センターラインの要を目指す。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('physical')">
              <h4>🏋️ フィジカル強化（筋トレ・基礎体力）</h4>
              <p>潜在能力の上限を引き上げ、ケガに強い強靭な肉体をつくる。</p>
            </div>
            <div class="practice-card" onclick="doAmateurPractice('tactics')">
              <h4>🧠 実戦・メンタル強化（選球眼・勝負強さ）</h4>
              <p>選球眼と得点圏での集中力を養い、実戦での勝負強さを身につける。</p>
            </div>
          </div>
        `;
      }
    } else if (amateur.seasonStep === "SUMMER_TOURNAMENT") {
      const hsC = amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
      const sumTitle = hsC === "KR"
        ? `☀️ 高校${amateur.year}年・前期週末リーグ＆全国大会（黄金獅子旗・青龍旗）`
        : (hsC === "TW"
          ? `☀️ 高校${amateur.year}年・高中棒球聯賽${amateur.year === 3 ? "＆玉山盃選抜" : ""}`
          : `☀️ 高校${amateur.year}年・夏の大会（甲子園地方予選）`);
      const sumDesc = hsC === "KR"
        ? "前期週末リーグを勝ち抜き、伝統の全国大会（黄金獅子旗・青龍旗）制覇を目指します！"
        : (hsC === "TW"
          ? `台湾高校野球・高中棒球聯賽の舞台に挑戦します！${amateur.year === 3 ? "3年夏は県市オールスター「玉山盃」招集のチャンスもあります。" : ""}`
          : "これまでの練習の成果を発揮し、聖地・甲子園を目指します！");
      const sumBtn = hsC === "KR"
        ? "🔥 週末リーグ・全国大会に挑む (一括進行)"
        : (hsC === "TW" ? "🔥 高中棒球聯賽に挑む (一括進行)" : "🔥 夏の大会に挑む (一括進行)");
      actionArea.innerHTML = `
        <div style="background: #edf2f7; padding: 20px; border-radius: 8px; text-align: center;">
          <h3 style="color: #c53030;">${sumTitle}</h3>
          <p>${sumDesc}</p>
          <button onclick="playHSTournament('summer')" style="background: #e53e3e; font-size: 16px; padding: 12px 30px; font-weight: bold;">${sumBtn}</button>
        </div>
      `;
    } else if (amateur.seasonStep === "FALL_TOURNAMENT") {
      const hsC = amateur.hsCountry || (typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP");
      const fallTitle = hsC === "KR"
        ? `🍁 高校${amateur.year}年・後期週末リーグ＆大統領杯・鳳凰大旗`
        : (hsC === "TW"
          ? `🍁 高校${amateur.year}年・中信盃 黒豹旗（全島トーナメント）`
          : `🍁 高校${amateur.year}年・秋季大会（センバツ選考）`);
      const fallDesc = hsC === "KR"
        ? "新チームで挑む後期週末リーグと大統領杯・鳳凰大旗！来季のドラフト評価に直結する重要な舞台です。"
        : (hsC === "TW"
          ? "木棒組・鋁棒組が同じトーナメントで激突する「台湾の甲子園」黒豹旗に挑戦します！"
          : "新チームで挑む秋の公式戦。好成績を残せば春のセンバツ甲子園出場が決定します！");
      const fallBtn = hsC === "KR"
        ? "🍂 後期週末リーグ・全国大会へ (一括進行)"
        : (hsC === "TW" ? "🍂 黒豹旗に挑む (一括進行)" : "🍂 秋季大会に挑む (一括進行)");
      actionArea.innerHTML = `
        <div style="background: #edf2f7; padding: 20px; border-radius: 8px; text-align: center;">
          <h3 style="color: #2b6cb0;">${fallTitle}</h3>
          <p>${fallDesc}</p>
          <button onclick="playHSTournament('fall')" style="background: #2b6cb0; font-size: 16px; padding: 12px 30px; font-weight: bold;">${fallBtn}</button>
        </div>
      `;
    }
  } else if (amateur.stage === "HS_DECISION" || amateur.stage === "COLLEGE_DECISION") {
    document.getElementById("amatPhaseTitle").innerText = amateur.stage === "HS_DECISION"
      ? "高校3年・秋 進路選択"
      : "大学卒業・秋 進路選択";
    const decData = typeof buildAmateurDecisionChoices === "function"
      ? buildAmateurDecisionChoices(amateur.stage, player, amateur)
      : { headerTitle: "進路選択", headerDesc: "", borderColor: "#d69e2e", titleColor: "#744210", choices: [] };
    const buttonsHtml = decData.choices.map(c => {
      const bdr = c.borderColor ? `border: 2px solid ${c.borderColor};` : "";
      return `
        <button onclick="chooseCareer('${c.action}')" class="choice-btn-2line amat-decision-btn" style="background:${c.color || "#2b6cb0"}; color:#fff; ${bdr}">
          <span class="choice-main-line">${c.title}</span>
          ${c.subtitle ? `<span class="choice-sub-line">${c.subtitle}</span>` : ""}
        </button>
      `;
    }).join("");
    const qData = (amateur && amateur.draftQuestionnaires && Array.isArray(amateur.draftQuestionnaires.teams)
      && (!amateur.draftQuestionnaires.stage || amateur.draftQuestionnaires.stage === amateur.stage))
      ? amateur.draftQuestionnaires
      : null;
    let questionnaireHtml = "";
    if (qData) {
      const qTeams = qData.teams;
      const qCount = qTeams.length;
      const countBadgeHtml = qCount > 0
        ? `<span style="display:inline-block; padding:2px 9px; border-radius:999px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-size:12px; font-weight:800;">📩 調査書：${qCount}球団から到着</span>`
        : `<span style="display:inline-block; padding:2px 9px; border-radius:999px; background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; font-size:12px; font-weight:800;">📭 調査書：0球団（指名漏れ濃厚）</span>`;
      const iconMap = { TOP: "🔥", NORMAL: "⚾", LOW: "🌱" };
      const labelMap = { TOP: "上位候補・面談済", NORMAL: "本指名圏", LOW: "下位・育成含み" };
      const pubTeams = qTeams.filter(t => t && t.isPublicizedFirst === true);
      const escName = (raw) => (typeof escapeEventModalHtml === "function" ? escapeEventModalHtml(raw) : raw);
      const publicizedRowHtml = pubTeams.length > 0
        ? `<div style="background:#fffbeb; border:1.5px solid #f59e0b; border-radius:6px; padding:5px 9px; margin:6px 0 4px 0; font-size:11.5px; font-weight:800; color:#92400e;">📢 【ドラフト1位公言】${pubTeams.map(t => escName(t.name || t.teamKey || "")).join("・")} が1位指名を事前公表！</div>`
        : "";
      const badgesHtml = qCount > 0
        ? `<div style="display:flex; flex-wrap:wrap; justify-content:center; gap:5px; margin:8px 0 6px 0;">${qTeams.map(t => {
            const icon = iconMap[t.interest] || "⚾";
            const isPub = Boolean(t.isPublicizedFirst);
            const lbl = (t.label || labelMap[t.interest] || "調査書") + (isPub ? "・1位公言" : "");
            const rawName = t.name || t.teamKey || "";
            const tName = escName(rawName);
            const tTitle = escName(`${rawName}（${lbl}）`);
            const pubBadgeTag = isPub ? ` <span style="background:rgba(255,255,255,0.22); border-radius:4px; padding:0 4px; font-size:10px;">📢1位公言</span>` : "";
            const pubBorder = isPub ? "border:1.5px solid #fde047; " : "";
            return `<span style="display:inline-flex; align-items:center; gap:3px; padding:3px 8px; border-radius:6px; ${pubBorder}background:${t.bg || "#334155"}; color:#ffffff; font-size:11.5px; font-weight:800; text-shadow:0 1px 2px rgba(0,0,0,0.45); box-shadow:0 1px 2px rgba(15,23,42,0.14);" title="${tTitle}">${icon} ${tName}${pubBadgeTag}</span>`;
          }).join("")}</div>
          ${publicizedRowHtml}
          <div style="font-size:10.5px; color:#475569; margin-bottom:4px;">🔥 上位候補・面談済　⚾ 本指名圏　🌱 下位・育成含み</div>`
        : `<div style="font-size:12px; color:#991b1b; margin:6px 0 4px 0; font-weight:600;">現時点でNPB球団からの調査書到着はありません。</div>`;
      questionnaireHtml = `
        <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:9px; padding:10px 12px; margin-bottom:14px; text-align:center; box-shadow:0 1px 3px rgba(15,23,42,0.05);">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; padding-bottom:6px; border-bottom:1px dashed #cbd5e1;">
            <span style="font-size:13px; font-weight:800; color:#0f2942;">📩 NPB球団からの調査書</span>
            ${countBadgeHtml}
          </div>
          ${badgesHtml}
          <div style="font-size:11px; color:#64748b; line-height:1.4;">※調査書は指名検討の目安であり、届いても指名漏れする場合があります</div>
        </div>
      `;
    }
    actionArea.innerHTML = `
      <div style="background: #fffaf0; border: 2px solid ${decData.borderColor}; padding: 18px; border-radius: 10px; text-align: center;">
        <h3 style="color: ${decData.titleColor}; margin-bottom: 8px;">${decData.headerTitle}</h3>
        <p style="margin-bottom: 14px; color: #4a5568; line-height: 1.55; font-size: 13.5px;">${decData.headerDesc}</p>
        ${questionnaireHtml}
        <div class="amat-decision-list">${buttonsHtml}</div>
      </div>
    `;
  } else {
    const stageLabels = {
      COLLEGE: "大学野球 進行中",
      CORPORATE: "社会人野球 進行中",
      INDIE: "独立リーグ 進行中",
      US_INDIE: "🇺🇸 米国独立リーグ 進行中",
      LMB: "🇲🇽 メキシカンリーグ (LMB) 進行中",
      US_COLLEGE_D1: "🇺🇸 米国大学(NCAA D1) 進行中",
      US_JUCO: "🇺🇸 米国短大(JUCO) 進行中"
    };
    const stLabel = stageLabels[amateur.stage] || "アマチュアキャリア 進行中";
    document.getElementById("amatPhaseTitle").innerText = stLabel;
    actionArea.innerHTML = `
      <div style="background: #eff6ff; border: 2px solid #93c5fd; padding: 20px; border-radius: 10px; text-align: center;">
        <h3 style="color: #1e3a8a; margin-bottom: 8px;">⚾ ${stLabel}</h3>
        <p style="margin-bottom: 14px; color: #475569; font-size: 13.5px;">途中保存されたデータから再開しました。下のボタンを押して続きを進行してください。</p>
        <button onclick="resumeAmateurFromSavedStage()" style="background: #2563eb; color: #fff; font-size: 16px; padding: 12px 30px; font-weight: bold;">▶ 続きを進める</button>
      </div>
    `;
  }
}

async function resetGame() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    clearSaveData();
    currentPhase = "create";
    player = {};
    amateur = {};
    document.getElementById("gameScreen").style.display = "none";
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("retirementScreen").style.display = "none";
    document.getElementById("resetBtn").style.display = "none";
    document.getElementById("createScreen").style.display = "block";
    document.getElementById("gameLog").innerHTML = "試合を行うとここに実況と成長イベントが表示されます。";
    const twChkReset = document.getElementById("inputTwoWay");
    if (twChkReset) twChkReset.checked = false;
    ["twoWayProBatStatsWrap", "twoWayAmatBatStatsWrap", "twoWayBatStatsTableWrap", "playerTwoWayConvertBadge"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    if (typeof initCreateScreenCards === "function") initCreateScreenCards();
    if (typeof restoreLastStartSettingsToUI === "function") restoreLastStartSettingsToUI();
    if (typeof renderDailyGeniusButton === "function") renderDailyGeniusButton();
    if (typeof switchMobileProTab === "function") switchMobileProTab("home");
    if (typeof switchTab === "function") switchTab("1軍");
    currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
    renderResumeBanner();
    renderArchiveSection();
  } finally {
    isProcessing = false;
  }
}

function startNewCareerFromRetirement() {
  if (typeof isProcessing !== "undefined" && isProcessing) return;
  if (typeof clearSaveData === "function") clearSaveData();
  currentPhase = "create";
  player = {};
  amateur = {};
  const setDisp = (id, val) => { const el = document.getElementById(id); if (el) el.style.display = val; };
  setDisp("gameScreen", "none");
  setDisp("amateurScreen", "none");
  setDisp("retirementScreen", "none");
  setDisp("resetBtn", "none");
  setDisp("createScreen", "block");
  const logEl = document.getElementById("gameLog");
  if (logEl) logEl.innerHTML = "試合を行うとここに実況と成長イベントが表示されます。";
  const twChkRet = document.getElementById("inputTwoWay");
  if (twChkRet) twChkRet.checked = false;
  setDisp("twoWayProBatStatsWrap", "none");
  setDisp("twoWayAmatBatStatsWrap", "none");
  setDisp("twoWayBatStatsTableWrap", "none");
  setDisp("playerTwoWayConvertBadge", "none");
  if (typeof initCreateScreenCards === "function") initCreateScreenCards();
  if (typeof restoreLastStartSettingsToUI === "function") restoreLastStartSettingsToUI();
  if (typeof switchMobileProTab === "function") switchMobileProTab("home");
  if (typeof switchTab === "function") switchTab("1軍");
  currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
  if (typeof renderResumeBanner === "function") renderResumeBanner();
  if (typeof renderArchiveSection === "function") renderArchiveSection();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

let currentStatsTab = '1軍';

function formatUZR(uzrVal) {
  const safeVal = Math.abs(uzrVal || 0) < 0.05 ? 0 : (uzrVal || 0);
  const formatted = (safeVal > 0 ? "+" : "") + safeVal.toFixed(1);
  return { text: formatted, cls: safeVal >= 0 ? "uzr-plus" : "uzr-minus" };
}

function renderUZRCellHtml(statsObj, posKeyOrName = "", isCareer = false) {
  const s = statsObj || {};
  const isDHPos = posKeyOrName === "DH" || posKeyOrName === "指名打者";
  const allDH = (s.g || 0) > 0 && (s.dhG || 0) >= (s.g || 0);
  const noDefScore = Math.abs(s.uzr || 0) < 0.05;
  if ((!isCareer && isDHPos) || (allDH && noDefScore) || (isCareer && isDHPos && (s.g || 0) === 0)) {
    return `<span style="color:#94a3b8;">-</span>`;
  }
  const u = formatUZR(s.uzr);
  return `<span class="${u.cls}">${u.text}</span>`;
}

function renderTitles(titlesArr) {
  if (!titlesArr || titlesArr.length === 0) return "-";
  const shortNames = {
    "MVP": "MVP", "MVP(MLB)": "MVP", "MVP(KBO)": "MVP", "MVP(CPBL)": "MVP",
    "新人王": "新", "新人王(MLB)": "新", "新人王(KBO)": "新", "新人王(CPBL)": "新",
    "B9": "B9", "B9(DH)": "B9(DH)", "SS": "SS", "SS(DH)": "SS(DH)",
    "最佳十人(CPBL)": "十人", "最佳十人(DH)": "十人(DH)",
    "GG": "GG", "GG(MLB)": "GG", "GG(KBO)": "GG", "GG(DH/KBO)": "GG(DH)", "金手套(CPBL)": "GG",
    "首位打者": "首", "本塁打王": "本", "打点王": "打", "盗塁王": "盗", "最高出塁率": "出",
    "首位打者(MLB)": "首", "本塁打王(MLB)": "本", "打点王(MLB)": "打", "盗塁王(MLB)": "盗", "最高出塁率(MLB)": "出",
    "首位打者(KBO)": "首", "本塁打王(KBO)": "本", "打点王(KBO)": "打", "盗塁王(KBO)": "盗", "最高出塁率(KBO)": "出", "最多安打(KBO)": "安",
    "首位打者(CPBL)": "首", "本塁打王(CPBL)": "本", "打点王(CPBL)": "打", "盗塁王(CPBL)": "盗", "最高出塁率(CPBL)": "出", "安打王(CPBL)": "安",
    "2軍首位打者": "2首", "2軍本塁打王": "2本", "2軍打点王": "2打", "2軍盗塁王": "2盗",
    "最優秀防御率": "防", "最多勝利": "勝", "最多奪三振": "振", "最高勝率": "率", "最多セーブ": "S", "最優秀中継ぎ": "H", "沢村賞": "沢",
    "最優秀防御率(MLB)": "防", "最多勝利(MLB)": "勝", "最多奪三振(MLB)": "振", "最多セーブ(MLB)": "S", "最優秀救援(MLB)": "救", "サイ・ヤング賞": "CY",
    "最優秀防御率(KBO)": "防", "最多勝利(KBO)": "勝", "最多奪三振(KBO)": "振", "最高勝率(KBO)": "率", "最多セーブ(KBO)": "S", "最多ホールド(KBO)": "H",
    "最優秀防御率(CPBL)": "防", "最多勝利(CPBL)": "勝", "最多奪三振(CPBL)": "振", "最高勝率(CPBL)": "率", "最多セーブ(CPBL)": "S", "中繼王(CPBL)": "H",
    "2軍最優秀防御率": "2防", "2軍最多勝": "2勝", "2軍最多奪三振": "2振", "2軍最多セーブ": "2S"
  };
  return titlesArr.map(t => `<span class="title-badge ${t.class}" title="${t.name}">${shortNames[t.name] || t.name}</span>`).join("");
}

function updateOVR() {
  if (typeof player === "undefined" || !player || !player.stats) return;
  const badge = document.getElementById("ovrBadge");
  if (!badge) return;
  const s = player.stats;
  const keys = getStatKeys(player.isPitcher);
  const avgStat = typeof getPlayerOvr === "function"
    ? getPlayerOvr(player)
    : (keys.length > 0 ? Math.round(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length) : 0);
  const rInfo = getRankInfo(avgStat);
  badge.innerText = `OVR ${avgStat} [${rInfo.rank}]`;
  badge.style.backgroundColor = rInfo.color;
  badge.style.color = rInfo.textColor || "#ffffff";
}

function updateStatBadge(elementId, valueId, value) {
  const info = getRankInfo(value);
  const badge = document.getElementById(elementId);
  badge.innerText = info.rank;
  badge.style.backgroundColor = info.color;
  badge.style.color = info.textColor || "#ffffff";
  const valEl = document.getElementById(valueId);
  valEl.innerText = value;
  const statBox = valEl.closest(".stat-box");
  if (statBox) {
    const fill = statBox.querySelector(".stat-bar-fill");
    if (fill) {
      fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
      fill.style.backgroundColor = info.color;
    }
  }
}

function getTransferRulesLines(p = player, a = amateur) {
  const elig = typeof getPlayerEligibility === "function"
    ? getPlayerEligibility(p, a)
    : { homeCountry: "JP", homeLeague: "NPB", currentLeague: "NPB", isForeign: false, slotLabel: "ローカル枠", mustEnterHomeDraft: false };
  const lg = elig.currentLeague;
  const isF = elig.isForeign;
  const is4YrCol = typeof isFourYearCollegeGradPlayer === "function"
    ? isFourYearCollegeGradPlayer(p, a)
    : Boolean(p && p.isFourYearCollegeGrad);
  const lines = [];

  if (lg === "MLB") {
    const srvY = typeof getMlbServiceYears === "function" ? getMlbServiceYears(p) : 0;
    const in40 = p.mlbRosterStatus !== "MINORS" || (p.mlbHasReached40Man && p.mlbContractType !== "MINOR_INVITE");
    lines.push({ k: "現在の立場", v: `🇺🇸 MLB ${in40 ? "40人枠内" : "40人枠外(マイナー)"}（ST ${srvY}年目）` });
    lines.push({ k: "国内移籍", v: srvY >= 6 ? "MLB FA権取得済：全30球団と自由交渉可能" : `ST 6年でMLB FA取得（マイナーのみ在籍7年でマイナーFA可）` });
    lines.push({ k: "海外移籍", v: elig.mustEnterHomeDraft ? `DFA／自由契約後は母国(${elig.homeLeague})のドラフト経由で復帰` : "DFA／自由契約後はNPB・KBO・CPBL等へ移籍可能" });
    lines.push({ k: "特例", v: srvY >= 5 ? "ST5年以上でマイナー降格拒否権あり（10-5権利でトレード拒否権）" : "40人枠内オプション切れ時は降格不可（要DFA）" });
  } else if (lg === "KBO") {
    if (isF) {
      const cap = typeof getKboSalaryCap === "function" ? formatMoney(getKboSalaryCap(p)) : "1億5,000万";
      lines.push({ k: "現在の立場", v: `🇰🇷 KBO ${elig.slotLabel}（年俸上限 ${cap}円）` });
      lines.push({ k: "国内移籍", v: "契約満了（自由契約）後、KBO他球団からオファーがあれば移籍可能" });
      lines.push({ k: "海外移籍", v: "ポスティング不要で、オフにNPB・MLB・CPBLへ移籍可能" });
      lines.push({ k: "特例", v: elig.mustEnterHomeDraft ? `母国(${elig.homeLeague})未経験のため、母国復帰時はドラフト経由が必須` : "アジア枠は2年目以降に一般外国人枠へ昇格可能" });
    } else {
      const yrs = p.kboYearsCount || 1;
      const kboFaSt = typeof getAsianFaStatus === "function"
        ? getAsianFaStatus(p, typeof amateur !== "undefined" ? amateur : null, "KBO")
        : { isReacquireMode: false, reqYears: is4YrCol ? 7 : 8, remainYears: Math.max(0, (is4YrCol ? 7 : 8) - yrs), isEligible: yrs >= (is4YrCol ? 7 : 8) };
      lines.push({ k: "現在の立場", v: `🇰🇷 KBO ローカル枠（在籍 ${yrs}年目）` });
      lines.push({
        k: "国内移籍",
        v: kboFaSt.isEligible
          ? "国内FA権取得済：KBO他球団と交渉可能"
          : (kboFaSt.isReacquireMode
            ? `FA行使後・再取得まであと${kboFaSt.remainYears}年（4シーズン規定）`
            : `在籍${kboFaSt.reqYears}年でKBO FA権取得（現在あと${kboFaSt.remainYears}年・FAランクA〜C補償あり）`)
      });
      lines.push({
        k: "海外移籍",
        v: p.militaryStatus === "PENDING"
          ? "兵役未了のため完了・特例免除までポスティング不可"
          : ((p.militaryStatus === "SANGMU" || p.militaryStatus === "ACTIVE_DUTY")
            ? "兵役服務中のため完了後にポスティング解禁"
            : (yrs >= 7 ? "ポスティング資格あり（球団承認でMLB・NPB挑戦可）" : `在籍7年でポスティング移籍解禁（現在あと${Math.max(1, 7 - yrs)}年）`))
      });
      lines.push({ k: "特例", v: p.militaryStatus === "PENDING" ? "兵役未了：27歳前後までに尚武/現役兵の完了が必要" : "隔年2次ドラフト（保護枠35人外）による移籍制度あり" });
    }
  } else if (lg === "CPBL") {
    if (isF) {
      const remLoree = Math.max(1, 9 - (p.cpblImportYears || 0));
      lines.push({ k: "現在の立場", v: `🇹🇼 CPBL 外国人登録枠（831大限対象・単年契約中心）` });
      lines.push({ k: "国内移籍", v: "契約満了（自由契約）後、CPBL他球団からオファーがあれば移籍可能" });
      lines.push({ k: "海外移籍", v: "ポスティング不要で、オフにNPB・KBO・MLBへ移籍可能" });
      lines.push({ k: "特例", v: `CPBL一軍在籍9年で「羅力條款」（外国人枠免除）適用（あと${remLoree}年）` });
    } else {
      const yrs = p.cpblServiceYears || 0;
      const cpblFaSt = typeof getAsianFaStatus === "function"
        ? getAsianFaStatus(p, typeof amateur !== "undefined" ? amateur : null, "CPBL")
        : { isReacquireMode: false, reqYears: is4YrCol ? 8 : 9, remainYears: Math.max(0, (is4YrCol ? 8 : 9) - yrs), isEligible: yrs >= (is4YrCol ? 8 : 9) };
      lines.push({ k: "現在の立場", v: `🇹🇼 CPBL ${p.hasCpblDomesticForeignExempt ? "羅力條款(本土洋將)" : "ローカル枠"}（一軍在籍 ${yrs}年）` });
      lines.push({
        k: "国内移籍",
        v: cpblFaSt.isEligible
          ? "国内FA権取得済：CPBL他球団と自由交渉可能"
          : (cpblFaSt.isReacquireMode
            ? `FA行使後・再取得まであと${cpblFaSt.remainYears}年（4シーズン規定）`
            : `一軍在籍${cpblFaSt.reqYears}年で国内FA権取得（現在あと${cpblFaSt.remainYears}年・60人保留外でノンテンダー移籍も可）`)
      });
      lines.push({ k: "海外移籍", v: yrs >= 3 ? "旅外球員資格（3年）取得済：ポスティングでMLB/NPB/KBO挑戦可" : `一軍在籍3年で「旅外球員資格」解禁（あと${Math.max(1, 3 - yrs)}年）` });
      lines.push({ k: "特例", v: "前期60試合・後期60試合の半期優勝制（半期優勝でPS進出確定）" });
    }
  } else if (lg === "JP_INDIE") {
    lines.push({ k: "現在の立場", v: `🔥 日本独立リーグ（${p.isIndieTrainee ? "練習生" : "選手契約"} / ${p.indieYearsInRow || 1}年目）` });
    lines.push({ k: "NPB挑戦", v: "毎年秋のNPBドラフト会議で支配下・育成指名の獲得を目指す" });
    lines.push({ k: "海外・移籍", v: "好成績を残せばオフにKBO・CPBL等から獲得オファーが届く場合あり" });
    lines.push({ k: "特例", v: isF ? "外国人枠でのプレー（NPBドラフト時は外国人枠対象）" : "日本人枠としてNPBドラフト指名対象" });
  } else if (lg === "NPB_FARM_EXP") {
    lines.push({ k: "現在の立場", v: `⚾ NPB2軍参入球団（130試合制 / ${p.farmExpYearsInRow || 1}年目）` });
    lines.push({ k: "NPB挑戦", v: "イースタン／ウエスタン公式戦で結果を残し、秋のNPBドラフト指名（または戦力外組はNPB支配下復帰）を目指す" });
    lines.push({ k: "海外・移籍", v: "オフに海外プロリーグ（MLB・KBO・CPBL）や独立リーグ等への移籍選択も可能" });
    lines.push({ k: "特例", v: p.farmExpOriginType === "PRO_RETURN" ? "元NPBプロ経験者：支配下復帰・他リーグ復帰対象" : "アマチュア出身：秋のNPBドラフト指名対象" });
  } else {
    if (isF) {
      const remExYears = Math.max(0, 8 - (p.npbImportYears || 0));
      const remExDays = Math.max(0, 1160 - (p.faTotalDays || 0));
      const remEx = Math.min(remExYears, Math.ceil(remExDays / 145));
      const remExTxt = remEx <= 0
        ? "今季オフに移行条件到達"
        : `あと${remEx}年（または1軍登録あと${remExDays}日）`;
      lines.push({ k: "現在の立場", v: `🌏 NPB 外国人枠（${p.isIkusei ? "育成" : "支配下"}）` });
      lines.push({ k: "国内移籍", v: "契約満了（自由契約）後、NPB他球団からオファーがあれば移籍可能" });
      lines.push({ k: "海外移籍", v: "ポスティング不要で、オフにMLB・KBO・CPBLへ移籍可能" });
      lines.push({ k: "特例", v: `NPB通算8年または1軍登録1160日で「日本人枠（FA権）」扱いへ移行（${remExTxt}）` });
    } else {
      const isIk = Boolean(p.isIkusei);
      const isFormerShihaikaRules = isIk && Boolean(
        p.wasShihaika ||
        p.ikuseiType === "REHAB" ||
        p.ikuseiType === "DEMOTED_VETERAN" ||
        p.ikuseiType === "DEMOTED" ||
        p.ikuseiType === "LAST_CHANCE"
      );
      const ikRuleDesc = isFormerShihaikaRules
        ? "7月末までに支配下復帰を目指す（元支配下からの育成契約は10月末で一度自由契約・再契約/他球団移籍判定）"
        : "7月末までに支配下登録を目指す（3年経過で自由契約・再契約判定／元支配下からの育成契約は10月末で一度自由契約）";
      lines.push({ k: "現在の立場", v: `🇯🇵 NPB ローカル枠（${isIk ? "育成選手" : "支配下登録"}）` });
      lines.push({ k: "国内移籍", v: isIk ? ikRuleDesc : "国内FA権取得で他球団と交渉可（1軍負傷時は最大60日の故障者特例あり）" });
      lines.push({ k: "海外移籍", v: isIk ? "支配下昇格後にポスティング／海外FA資格が進行" : "海外FA権取得、または球団承認によるポスティングでMLB等へ挑戦可能（大型契約には満25歳以上・プロ6年以上＋NPB1軍での約3年以上の継続活躍が目安）" });
      lines.push({ k: "特例", v: p.studyAbroadLocalLeague ? `野球留学特例により ${elig.localEligibleLeagues.join("・")} でローカル枠扱い` : "オフに現役ドラフト・FA人的補償の対象となる場合あり" });
    }
  }
  return lines;
}

function openTransferRulesModal() {
  if (typeof player === "undefined" || !player || !player.name) return;
  const lines = getTransferRulesLines(player, typeof amateur !== "undefined" ? amateur : {});
  const listHtml = lines.map(item => `
    <div style="padding:7px 10px; border-bottom:1px solid #e2e8f0; font-size:13px; line-height:1.5;">
      <b style="color:#1e3a8a;">【${item.k}】</b> ${item.v}
    </div>
  `).join("");
  const postingChecklistHtml = (player.leagueMode === "NPB" && typeof renderPostingChecklistHtml === "function")
    ? renderPostingChecklistHtml(player)
    : "";
  triggerEvent({
    title: "📋 現在の移籍ルール・契約枠ガイド",
    html: `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; text-align:left;">${listHtml}</div>${postingChecklistHtml}`,
    forceShow: true,
    choices: [{ label: "閉じる", value: true }]
  });
}

function openGameGuideModal() {
  const guideItems = [
    { k: "OVR（総合評価）", v: "主要基礎能力（6項目）の平均値とランク（S〜G）。試合出場や起用序列、年俸査定の基礎になります。" },
    { k: "WAR（勝利貢献度）", v: "打撃・走塁・守備（投手は投球内容）から、控え水準の選手と比べて何勝分チームに貢献したかを示す指標です。" },
    { k: "Peak7", v: "キャリアの中で最も活躍した7シーズンのWAR合計値。通算WARとの平均（JAWS）と合わせて殿堂入り・永久欠番評価に使われます。" },
    { k: "球界格", v: "現在の能力・単年成績・通算実績・年俸から決まる球界内の格付けです。序列やFA・移籍評価に影響します。" },
    { k: "FA・サービスタイム・オプション", v: "NPB等は1軍登録日数・年数で国内/海外FA権を取得。MLBは1軍登録日数（ST・6年でFA）と40人枠選手のマイナー降格残回数（オプション）で昇降格やDFAが決まります。" },
    { k: "⚡ サクサク進行", v: "画面上部のボタンをONにすると、確認だけの単発通知を自動スキップしてテンポよく進行します（選択イベントや重要な節目では停止します）。" }
  ];
  const listHtml = guideItems.map(item => `
    <li style="padding:7px 2px; border-bottom:1px solid #e2e8f0; font-size:13px; line-height:1.55;">
      <b style="color:#1e3a8a;">${item.k}：</b>${item.v}
    </li>
  `).join("");
  return triggerEvent({
    title: "📖 用語・システムガイド",
    phaseLabel: "ゲームガイド",
    phaseIcon: "📖",
    tone: "neutral",
    html: `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:6px 14px; text-align:left;"><ul style="margin:0; padding-left:18px;">${listHtml}</ul></div>`,
    forceShow: true,
    choices: [{ label: "閉じる", value: true }]
  });
}

let currentRecordsAndDexTab = "records";
let isMyRecordsResetConfirmOpen = false;
let currentCollectionLeagueFilter = "ALL";
let currentCollectionStatusFilter = "ALL";
let isReplayDexResetConfirmOpen = false;
let currentNpb12MasteryFilter = "all";
let isNpb12MasteryResetConfirmOpen = false;

function buildRecordsTabHtml() {
  const recs = typeof loadMyRecords === "function" ? loadMyRecords() : { singleSeason: {}, career: {} };
  const singleDefs = [
    { key: "avg",    label: "最高打率",       note: "規定打席到達" },
    { key: "h",      label: "最多安打",       note: "1軍公式戦" },
    { key: "hr",     label: "最多本塁打",     note: "1軍公式戦" },
    { key: "rbi",    label: "最多打点",       note: "1軍公式戦" },
    { key: "sb",     label: "最多盗塁",       note: "1軍公式戦" },
    { key: "obp",    label: "最高出塁率",     note: "規定打席到達" },
    { key: "ops",    label: "最高OPS",        note: "規定打席到達" },
    { key: "w",      label: "最多勝",         note: "1軍公式戦" },
    { key: "era",    label: "最優秀防御率",   note: "規定投球回・低い順" },
    { key: "so",     label: "最多奪三振",     note: "1軍公式戦" },
    { key: "k9",     label: "最高奪三振率",   note: "規定投球回到達" },
    { key: "sv",     label: "最多セーブ",     note: "1軍公式戦" },
    { key: "hold",   label: "最多ホールド",   note: "1軍公式戦" },
    { key: "war",    label: "最高単年WAR",    note: "1軍公式戦" },
    { key: "salary", label: "最高年俸",       note: "単年契約年俸" }
  ];
  const careerDefs = [
    { key: "h",           label: "通算安打",               note: "1軍通算" },
    { key: "hr",          label: "通算本塁打",             note: "1軍通算" },
    { key: "rbi",         label: "通算打点",               note: "1軍通算" },
    { key: "sb",          label: "通算盗塁",               note: "1軍通算" },
    { key: "w",           label: "通算勝利",               note: "1軍通算" },
    { key: "sv",          label: "通算セーブ",             note: "1軍通算" },
    { key: "hold",        label: "通算ホールド",           note: "1軍通算" },
    { key: "so",          label: "通算奪三振",             note: "1軍通算" },
    { key: "ip",          label: "通算投球回",             note: "1軍通算" },
    { key: "g",           label: "通算試合出場",           note: "1軍通算" },
    { key: "titleCount",  label: "通算個人タイトル獲得数", note: "1軍個人タイトル" },
    { key: "war",         label: "通算WAR",                note: "1軍公式戦通算" },
    { key: "totalSalary", label: "生涯獲得年俸",           note: "プロ通算総額" }
  ];

  const renderRows = (defs, bucket) => defs.map((d, idx) => {
    const r = bucket && bucket[d.key];
    const rowBg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
    if (!r) {
      return `<tr style="background:${rowBg}; border-bottom:1px solid #e2e8f0;">
        <td style="padding:5px 7px; font-weight:700; color:#1e293b; white-space:nowrap;">${d.label}<div style="font-size:10px; font-weight:400; color:#64748b;">${d.note}</div></td>
        <td style="padding:5px 7px; text-align:right; font-weight:700; color:#94a3b8; white-space:nowrap;">—</td>
        <td style="padding:5px 7px; font-size:11.5px; color:#94a3b8;">未記録</td>
      </tr>`;
    }
    const lgBadge = r.leagueMode
      ? `<span style="display:inline-block; padding:1px 5px; border-radius:4px; background:#e2e8f0; color:#334155; font-size:10px; font-weight:700; margin-left:4px;">${escapeEventModalHtml(r.leagueMode)}</span>`
      : "";
    const meta = `${escapeEventModalHtml(r.playerName || "不明")} (${escapeEventModalHtml(r.posName || "-")}) ｜ ${r.year || "-"}年(${r.age || "-"}歳) ｜ ${escapeEventModalHtml(r.teamName || "-")}${lgBadge}`;
    return `<tr style="background:${rowBg}; border-bottom:1px solid #e2e8f0;">
      <td style="padding:5px 7px; font-weight:700; color:#1e293b; white-space:nowrap;">${d.label}<div style="font-size:10px; font-weight:400; color:#64748b;">${d.note}</div></td>
      <td style="padding:5px 7px; text-align:right; font-weight:800; color:#b45309; white-space:nowrap;">${escapeEventModalHtml(r.display || "—")}</td>
      <td style="padding:5px 7px; font-size:11.5px; color:#334155;">${meta}</td>
    </tr>`;
  }).join("");

  const resetPanelHtml = isMyRecordsResetConfirmOpen
    ? `<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#fef2f2; border:1px solid #fca5a5; border-radius:8px; margin-top:8px;">
        <span style="font-size:12px; font-weight:700; color:#991b1b;">⚠️ 保存されている単年・通算マイレコードをすべてリセットしますか？</span>
        <div style="display:flex; gap:6px;">
          <button type="button" onclick="confirmResetMyRecordsInModal()" style="background:#dc2626; color:#fff; border:none; padding:5px 10px; border-radius:6px; font-size:11.5px; font-weight:700; cursor:pointer; margin:0;">はい、リセットする</button>
          <button type="button" onclick="toggleMyRecordsResetConfirm(false)" style="background:#e2e8f0; color:#334155; border:none; padding:5px 10px; border-radius:6px; font-size:11.5px; font-weight:700; cursor:pointer; margin:0;">キャンセル</button>
        </div>
      </div>`
    : `<div style="text-align:right; margin-top:8px;">
        <button type="button" onclick="toggleMyRecordsResetConfirm(true)" style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; padding:5px 12px; border-radius:6px; font-size:11.5px; font-weight:700; cursor:pointer; margin:0;">🗑️ マイレコードをリセット</button>
      </div>`;

  return `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:10px;">
      <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:#1e3a8a; color:#fff; padding:6px 10px; font-weight:700; font-size:12.5px;">🔥 単年レコード（15部門・1軍公式戦）</div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; font-size:12px; margin:0; text-align:left;">
            <thead><tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;"><th style="padding:4px 7px;">部門</th><th style="padding:4px 7px; text-align:right;">記録</th><th style="padding:4px 7px;">保持選手・詳細</th></tr></thead>
            <tbody>${renderRows(singleDefs, recs.singleSeason)}</tbody>
          </table>
        </div>
      </div>
      <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:#0f766e; color:#fff; padding:6px 10px; font-weight:700; font-size:12.5px;">🏛️ 通算レコード（13部門・キャリア累計）</div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; font-size:12px; margin:0; text-align:left;">
            <thead><tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;"><th style="padding:4px 7px;">部門</th><th style="padding:4px 7px; text-align:right;">記録</th><th style="padding:4px 7px;">保持選手・詳細</th></tr></thead>
            <tbody>${renderRows(careerDefs, recs.career)}</tbody>
          </table>
        </div>
      </div>
    </div>
    ${resetPanelHtml}
  `;
}

function buildMilestoneDexTabHtml() {
  if (typeof milestoneDefs === "undefined") {
    return `<div style="padding:12px; color:#64748b;">称号データを読み込めませんでした。</div>`;
  }
  if (typeof player !== "undefined" && player && Array.isArray(player.milestones) && player.milestones.length > 0 && typeof unlockMilestonesInDex === "function") {
    unlockMilestonesInDex(player.milestones, player);
  }
  const rareDefs = (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS)) ? RARE_MILESTONE_DEFS : [];
  const rareIdSet = new Set(rareDefs.map(r => r.id));
  const normalDefs = milestoneDefs.filter(m => !rareIdSet.has(m.id));
  const dex = typeof loadMilestoneDex === "function" ? loadMilestoneDex() : { unlocked: {} };
  const unlockedMap = dex.unlocked || {};
  const totalCount = normalDefs.length + rareDefs.length;
  const unlockedCount = normalDefs.filter(m => Boolean(unlockedMap[m.id])).length + rareDefs.filter(r => Boolean(unlockedMap[r.id])).length;
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const rareCatLabels = {
    batter: "🏏 打撃・走塁",
    pitcher: "⚾ 投手",
    career: "🛤️ キャリア境遇・やりこみ",
    asia: "🌏 アジア・KBO/CPBL",
    mythic: "👑 超高難易度・WAR/マネー"
  };
  const rareUnlockedCount = rareDefs.filter(r => Boolean(unlockedMap[r.id])).length;
  const rareCardsHtml = rareDefs.map(r => {
    const info = unlockedMap[r.id];
    const isMythic = r.tier === "mythic";
    const tierBadgeText = isMythic ? "MYTHIC" : "RARE";
    const catLabel = rareCatLabels[r.category] || "🌟 レア";
    if (info) {
      const metaTxt = `${escapeEventModalHtml(info.firstPlayerName || "不明")}・${info.firstYear || "-"}年(${escapeEventModalHtml(info.firstTeamName || "-")})`;
      const cardBg = isMythic
        ? "background:linear-gradient(135deg, #3b0764 0%, #7c2d12 100%); border:1.5px solid #f59e0b; color:#fef3c7;"
        : "background:linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); border:1.5px solid #a78bfa; color:#eef2ff;";
      const tierBg = isMythic ? "background:linear-gradient(90deg,#f59e0b,#ef4444); color:#fff;" : "background:#7c3aed; color:#fff;";
      const subColor = isMythic ? "#fde68a" : "#c7d2fe";
      const metaBorder = isMythic ? "#b45309" : "#6366f1";
      return `
        <div style="${cardBg} border-radius:8px; padding:7px 9px; font-size:11.5px; line-height:1.4; box-shadow:0 2px 6px rgba(15,23,42,0.18);">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; font-weight:800;">
            <span>${r.icon || "🌟"} ${escapeEventModalHtml(r.name)}</span>
            <span style="font-size:9.5px; padding:1px 6px; border-radius:999px; ${tierBg} font-weight:800;">${tierBadgeText}</span>
          </div>
          <div style="font-size:10px; color:${subColor}; opacity:0.9; margin-top:1px;">${catLabel}</div>
          <div style="font-size:10.5px; margin-top:3px;">${escapeEventModalHtml(r.desc)}</div>
          <div style="font-size:10px; color:${subColor}; margin-top:4px; border-top:1px dashed ${metaBorder}; padding-top:3px;">初獲得: ${metaTxt}</div>
        </div>
      `;
    }
    return `
      <div style="border:1px solid #94a3b8; background:linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%); border-radius:8px; padding:7px 9px; font-size:11.5px; line-height:1.4; opacity:0.88;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; font-weight:700; color:#334155;">
          <span>🔒 ${escapeEventModalHtml(r.name)}</span>
          <span style="font-size:9.5px; padding:1px 6px; border-radius:999px; background:${isMythic ? "#cbd5e1" : "#e2e8f0"}; color:#475569; font-weight:800;">${tierBadgeText}</span>
        </div>
        <div style="font-size:10px; color:#64748b; margin-top:1px;">${catLabel}</div>
        <div style="font-size:10.5px; color:#475569; margin-top:3px;">条件: ${escapeEventModalHtml(r.desc)}</div>
      </div>
    `;
  }).join("");

  const rareSectionHtml = rareDefs.length > 0 ? `
    <div style="margin-bottom:12px; border:1.5px solid #f59e0b; border-radius:9px; overflow:hidden; background:#fffdf7; box-shadow:0 2px 8px rgba(180,83,9,0.12);">
      <div style="background:linear-gradient(90deg, #4c1d95 0%, #9a3412 100%); color:#fef3c7; padding:6px 11px; font-weight:800; font-size:12.5px; display:flex; justify-content:space-between; align-items:center;">
        <span>🌟 レア・超高難易度称号コレクション（全${rareDefs.length}種）</span>
        <span style="font-size:11px; background:rgba(255,255,255,0.16); padding:1px 8px; border-radius:999px;">${rareUnlockedCount} / ${rareDefs.length}</span>
      </div>
      <div style="padding:9px; display:grid; grid-template-columns: repeat(auto-fill, minmax(205px, 1fr)); gap:8px;">
        ${rareCardsHtml}
      </div>
    </div>
  ` : "";

  const groups = [
    { key: "batter", title: "🏏 野手称号", color: "#1d4ed8", items: normalDefs.filter(m => m.role === "batter") },
    { key: "pitcher", title: "⚾ 投手称号", color: "#0f766e", items: normalDefs.filter(m => m.role === "pitcher") },
    { key: "common", title: "🌟 共通称号", color: "#b45309", items: normalDefs.filter(m => !m.role) }
  ];

  const groupsHtml = groups.map(g => {
    const gDone = g.items.filter(m => Boolean(unlockedMap[m.id])).length;
    const cardsHtml = g.items.map(m => {
      const info = unlockedMap[m.id];
      if (info) {
        const metaTxt = `${escapeEventModalHtml(info.firstPlayerName || "不明")}・${info.firstYear || "-"}年(${escapeEventModalHtml(info.firstTeamName || "-")})`;
        return `
          <div style="border:1px solid #f59e0b; background:linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border-radius:7px; padding:6px 8px; font-size:11.5px; line-height:1.4;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; font-weight:800; color:#92400e;">
              <span>${m.icon} ${escapeEventModalHtml(m.name)}</span>
              <span style="font-size:10px; padding:1px 5px; border-radius:999px; background:#f59e0b; color:#fff;">達成</span>
            </div>
            <div style="font-size:10.5px; color:#78350f; margin-top:2px;">${escapeEventModalHtml(m.desc)}</div>
            <div style="font-size:10px; color:#b45309; margin-top:3px; border-top:1px dashed #fcd34d; padding-top:2px;">初獲得: ${metaTxt}</div>
          </div>
        `;
      }
      return `
        <div style="border:1px solid #cbd5e1; background:#f1f5f9; border-radius:7px; padding:6px 8px; font-size:11.5px; line-height:1.4; opacity:0.86;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; font-weight:700; color:#475569;">
            <span>🔒 ${escapeEventModalHtml(m.name)}</span>
            <span style="font-size:10px; padding:1px 5px; border-radius:999px; background:#cbd5e1; color:#475569;">未解放</span>
          </div>
          <div style="font-size:10.5px; color:#64748b; margin-top:2px;">条件: ${escapeEventModalHtml(m.desc)}</div>
        </div>
      `;
    }).join("");

    return `
      <div style="margin-bottom:10px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:${g.color}; color:#fff; padding:5px 10px; font-weight:700; font-size:12.5px; display:flex; justify-content:space-between; align-items:center;">
          <span>${g.title}</span>
          <span style="font-size:11px; opacity:0.95;">${gDone} / ${g.items.length}</span>
        </div>
        <div style="padding:8px; display:grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap:7px;">
          ${cardsHtml}
        </div>
      </div>
    `;
  }).join("");

  return `
    <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:9px 12px; margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
        <span style="font-weight:800; color:#0f2942; font-size:13px;">🎖️ 全称号・マイルストーン図鑑 達成率</span>
        <span style="font-weight:800; color:#b45309; font-size:13.5px;">${unlockedCount} / ${totalCount} 達成 (${pct}%)</span>
      </div>
      <div style="width:100%; height:8px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
        <div style="width:${pct}%; height:100%; background:linear-gradient(90deg, #f59e0b 0%, #d97706 100%); border-radius:999px;"></div>
      </div>
    </div>
    ${rareSectionHtml}
    ${groupsHtml}
  `;
}

function buildLegendBenchmarksTabHtml() {
  if (typeof LEGEND_RECORD_BENCHMARKS === "undefined") {
    return `<div style="padding:12px; color:#64748b;">歴代記録マスターが見つかりません。</div>`;
  }
  const isActiveOrRetiredPro = Boolean(
    typeof player !== "undefined" &&
    player &&
    player.name &&
    (currentPhase === "pro" || currentPhase === "retired" || (player.proYear || 0) > 0)
  );
  const progressAll = (isActiveOrRetiredPro && typeof evaluateLegendRecordProgress === "function")
    ? evaluateLegendRecordProgress(player, { includeUnplayed: false })
    : [];
  const progressMap = {};
  progressAll.forEach(item => {
    progressMap[`${item.league}:${item.key}`] = item;
  });

  const statOrder = ["h", "hr", "rbi", "sb", "w", "sv", "so"];
  const renderLeagueSection = (lgKey, title, headerBg, isMlb) => {
    const bmSet = LEGEND_RECORD_BENCHMARKS[lgKey];
    if (!bmSet) return "";
    const hasMyProgress = progressAll.some(it => it.league === lgKey);
    const rowsHtml = statOrder.map((k, idx) => {
      const bm = bmSet[k];
      if (!bm) return "";
      const prog = progressMap[`${lgKey}:${k}`] || null;
      const isHighlighted = Boolean(prog && prog.stageLevel >= 1);
      const rowBg = isHighlighted ? "#fffbeb" : (idx % 2 === 1 ? "#f8fafc" : "#ffffff");
      let myCellHtml = "";
      if (hasMyProgress) {
        if (prog) {
          const stBadge = prog.stageText
            ? `<div style="display:inline-block; padding:1px 6px; border-radius:999px; background:${prog.stageLevel >= 3 ? "#fef3c7" : "#dbeafe"}; color:${prog.stageLevel >= 3 ? "#92400e" : "#1e40af"}; font-weight:800; font-size:10.5px; margin-top:2px;">${escapeEventModalHtml(prog.stageText)}</div>`
            : "";
          const nextTxt = prog.nextGoalText
            ? `<div style="font-size:10.5px; color:#475569; margin-top:2px;">次目標: ${escapeEventModalHtml(prog.nextGoalText)}</div>`
            : "";
          myCellHtml = `<td style="padding:5px 7px; font-size:11.5px; vertical-align:top;">
            <b style="color:#0f2942;">${prog.current.toLocaleString()}${bm.unit}</b>
            ${stBadge}${nextTxt}
          </td>`;
        } else {
          myCellHtml = `<td style="padding:5px 7px; font-size:11px; color:#94a3b8;">対象外</td>`;
        }
      }
      return `
        <tr style="background:${rowBg}; border-bottom:1px solid #e2e8f0;">
          <td style="padding:5px 7px; font-weight:700; color:#1e293b; white-space:nowrap;">${bm.label}</td>
          <td style="padding:5px 7px; text-align:right; white-space:nowrap;">${bm.top10.toLocaleString()}${bm.unit}</td>
          <td style="padding:5px 7px; text-align:right; white-space:nowrap;">${bm.top5.toLocaleString()}${bm.unit}</td>
          <td style="padding:5px 7px; text-align:right; font-weight:800; color:#b45309; white-space:nowrap;">${bm.first.toLocaleString()}${bm.unit}<div style="font-size:10px; font-weight:600; color:#64748b;">${escapeEventModalHtml(bm.firstHolder)}</div></td>
          ${myCellHtml}
        </tr>
      `;
    }).join("");

    return `
      <div style="border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff; margin-bottom:10px;">
        <div style="background:${headerBg}; color:#fff; padding:6px 10px; font-weight:700; font-size:12.5px; display:flex; justify-content:space-between; align-items:center;">
          <span>${title}</span>
          ${hasMyProgress ? `<span style="font-size:11px; background:rgba(255,255,255,0.2); padding:1px 7px; border-radius:999px;">現在選手の${lgKey}通算を表示中</span>` : ""}
        </div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; font-size:12px; margin:0; text-align:left;">
            <thead>
              <tr style="background:#f1f5f9; color:#334155; font-size:10.5px; border-bottom:1px solid #cbd5e1;">
                <th style="padding:4px 7px;">部門</th>
                <th style="padding:4px 7px; text-align:right;">${isMlb ? "節目 / TOP圏" : "TOP10目安"}</th>
                <th style="padding:4px 7px; text-align:right;">${isMlb ? "TOP10目安" : "TOP5目安"}</th>
                <th style="padding:4px 7px; text-align:right;">歴代1位</th>
                ${hasMyProgress ? `<th style="padding:4px 7px;">${escapeEventModalHtml(player.name || "現在選手")}の通算進捗</th>` : ""}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  let highlightBanner = "";
  if (isActiveOrRetiredPro && progressAll.length > 0) {
    const achieved = progressAll.filter(it => it.stageLevel >= 1);
    const achHtml = achieved.length > 0
      ? `<div style="margin-bottom:4px;"><b>🏆 到達済み：</b>${achieved.map(it => `<span style="display:inline-block; padding:1px 7px; margin:2px 4px 2px 0; border-radius:999px; background:#fef3c7; border:1px solid #f59e0b; color:#92400e; font-size:11px; font-weight:700;">${escapeEventModalHtml(it.label)}: ${escapeEventModalHtml(it.stageText)}</span>`).join("")}</div>`
      : "";
    const nearest = progressAll
      .filter(it => it.remaining !== null && it.remaining > 0)
      .sort((a, b) => (a.remaining / (a.nextTargetValue || 1)) - (b.remaining / (b.nextTargetValue || 1)))
      .slice(0, 2);
    const nearHtml = nearest.length > 0
      ? `<div style="font-size:11.5px; color:#1e3a8a;"><b>🎯 次の大目標：</b>${nearest.map(it => `${escapeEventModalHtml(it.label)} ${escapeEventModalHtml(it.nextGoalText)}`).join(" ／ ")}</div>`
      : "";
    if (achHtml || nearHtml) {
      highlightBanner = `<div style="background:#eff6ff; border:1px solid #bfdbfe; border-left:4px solid #2563eb; border-radius:8px; padding:8px 10px; margin-bottom:10px; font-size:12px;">${achHtml}${nearHtml}</div>`;
    }
  }

  return `
    ${highlightBanner}
    ${renderLeagueSection("NPB", "🇯🇵 NPB（日本プロ野球）歴代記録目安", "#1e3a8a", false)}
    ${renderLeagueSection("MLB", "🇺🇸 MLB（メジャーリーグ）歴代記録目安", "#991b1b", true)}
  `;
}

function switchCollectionLeagueFilter(leagueId) {
  currentCollectionLeagueFilter = leagueId || "ALL";
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("collection");
}

function switchCollectionStatusFilter(statusId) {
  currentCollectionStatusFilter = statusId || "ALL";
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("collection");
}

function toggleReplayDexResetConfirm(show) {
  isReplayDexResetConfirmOpen = Boolean(show);
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("collection");
}

function confirmResetReplayDexInModal() {
  if (typeof clearReplayDex === "function") clearReplayDex();
  isReplayDexResetConfirmOpen = false;
  const root = document.getElementById("recordsDexModalRoot");
  if (root && root.parentNode) {
    root.outerHTML = buildRecordsAndDexModalHtml("collection");
  }
  if (typeof pushGameToast === "function") {
    pushGameToast("🗑️ 踏破記録をリセット", "球団・経路・ポジション踏破記録を初期化しました。");
  }
}

function buildReplayCollectionTabHtml() {
  if (
    typeof updateReplayDexFromPlayer === "function" &&
    typeof player !== "undefined" &&
    player &&
    player.name &&
    ((player.proYear || 0) > 0 || (Array.isArray(player.history) && player.history.length > 0))
  ) {
    updateReplayDexFromPlayer(player);
  }

  const dex = typeof loadReplayDex === "function" ? loadReplayDex() : { teams: {}, paths: {}, positions: {} };
  const summary = typeof getReplayDexSummaryStats === "function"
    ? getReplayDexSummaryStats(dex)
    : {
        totalTeams: 0, playedTeamsCount: 0, champTeamsCount: 0, byLeague: {},
        totalPaths: 0, clearedPathsCount: 0, champPathsCount: 0,
        totalPositions: 0, playedPositionsCount: 0, titlePositionsCount: 0, champPositionsCount: 0
      };
  const groups = typeof getReplayTeamGroups === "function" ? getReplayTeamGroups() : [];
  const pathDefs = typeof REPLAY_PATH_DEFS !== "undefined" ? REPLAY_PATH_DEFS : [];
  const posDefs = typeof REPLAY_POSITION_DEFS !== "undefined" ? REPLAY_POSITION_DEFS : [];

  const pct = (num, den) => den > 0 ? Math.round((num / den) * 100) : 0;
  const teamPlayedPct = pct(summary.playedTeamsCount, summary.totalTeams);
  const teamChampPct = pct(summary.champTeamsCount, summary.totalTeams);
  const pathPct = pct(summary.clearedPathsCount, summary.totalPaths);
  const posPct = pct(summary.playedPositionsCount, summary.totalPositions);

  const chipStyle = (active, activeBg = "#1e3a8a") => active
    ? `background:${activeBg}; color:#fff; border:1px solid ${activeBg}; padding:4px 10px; border-radius:999px; font-size:11.5px; font-weight:700; cursor:pointer; margin:0; box-shadow:none;`
    : "background:#f8fafc; color:#334155; border:1px solid #cbd5e1; padding:4px 10px; border-radius:999px; font-size:11.5px; font-weight:600; cursor:pointer; margin:0; box-shadow:none;";

  const leagueTabs = [
    { id: "ALL", label: `全リーグ (${summary.playedTeamsCount}/${summary.totalTeams})` },
    { id: "NPB", label: `NPB (${summary.byLeague.NPB ? `${summary.byLeague.NPB.played}/${summary.byLeague.NPB.total}` : "0/12"})` },
    { id: "MLB", label: `MLB (${summary.byLeague.MLB ? `${summary.byLeague.MLB.played}/${summary.byLeague.MLB.total}` : "0/30"})` },
    { id: "KBO", label: `KBO (${summary.byLeague.KBO ? `${summary.byLeague.KBO.played}/${summary.byLeague.KBO.total}` : "0/10"})` },
    { id: "CPBL", label: `CPBL (${summary.byLeague.CPBL ? `${summary.byLeague.CPBL.played}/${summary.byLeague.CPBL.total}` : "0/6"})` },
    { id: "NPB_FARM_EXP", label: `NPB2軍 (${summary.byLeague.NPB_FARM_EXP ? `${summary.byLeague.NPB_FARM_EXP.played}/${summary.byLeague.NPB_FARM_EXP.total}` : "0/2"})` },
    { id: "JP_INDIE", label: `独立L (${summary.byLeague.JP_INDIE ? `${summary.byLeague.JP_INDIE.played}/${summary.byLeague.JP_INDIE.total}` : "0"})` }
  ];

  const statusTabs = [
    { id: "ALL", label: "すべて" },
    { id: "CHAMP", label: "👑 優勝・制覇" },
    { id: "PLAYED", label: "✅ 在籍済" },
    { id: "UNPLAYED", label: "🔒 未踏破" }
  ];

  const filteredGroups = groups.filter(g => currentCollectionLeagueFilter === "ALL" || g.id === currentCollectionLeagueFilter);
  const teamSectionsHtml = filteredGroups.map(g => {
    const filteredTeams = g.teams.filter(t => {
      const rec = dex.teams && dex.teams[t.teamKey];
      const played = Boolean(rec && rec.played);
      const champ = Boolean(rec && rec.wonTitleOrChamp);
      if (currentCollectionStatusFilter === "CHAMP") return champ;
      if (currentCollectionStatusFilter === "PLAYED") return played;
      if (currentCollectionStatusFilter === "UNPLAYED") return !played;
      return true;
    });
    if (filteredTeams.length === 0) return "";
    const stInfo = summary.byLeague[g.id] || { played: 0, champ: 0, total: g.teams.length };

    const cardsHtml = filteredTeams.map(t => {
      const rec = dex.teams && dex.teams[t.teamKey];
      const played = Boolean(rec && rec.played);
      const champ = Boolean(rec && rec.wonTitleOrChamp);
      const cardBg = champ ? "#fffbeb" : (played ? "#f0f9ff" : "#f8fafc");
      const cardBorder = champ ? "#f59e0b" : (played ? "#38bdf8" : "#e2e8f0");
      const statusBadge = champ
        ? `<span style="font-size:10.5px; font-weight:800; padding:1px 6px; border-radius:999px; background:#f59e0b; color:#fff;">👑 制覇${rec.championshipsCount > 1 ? `×${rec.championshipsCount}` : ""}</span>`
        : (played
          ? `<span style="font-size:10.5px; font-weight:700; padding:1px 6px; border-radius:999px; background:#0284c7; color:#fff;">✅ 在籍</span>`
          : `<span style="font-size:10.5px; font-weight:600; padding:1px 6px; border-radius:999px; background:#e2e8f0; color:#64748b;">🔒 未踏破</span>`);

      const detailHtml = played
        ? `
          <div style="font-size:11px; color:#334155; margin-top:4px; line-height:1.45; font-variant-numeric:tabular-nums;">
            <div>在籍: <b>${rec.yearsCount || 1}年</b>${rec.wonPersonalTitle ? ` ・ <span style="color:#b45309; font-weight:700;">タイトル有</span>` : ""}</div>
            ${rec.bestSummary ? `<div style="color:#1e3a8a; font-weight:700;">代表: ${escapeEventModalHtml(rec.bestSummary)}</div>` : ""}
            ${rec.bestPlayerName ? `<div style="font-size:10.5px; color:#64748b;">(${escapeEventModalHtml(rec.bestPlayerName)})</div>` : ""}
          </div>
        `
        : `<div style="font-size:10.5px; color:#94a3b8; margin-top:4px;">${escapeEventModalHtml(t.subLabel || "未所属")}</div>`;

      return `
        <div style="border:1px solid ${cardBorder}; background:${cardBg}; border-radius:8px; padding:7px 9px; display:flex; flex-direction:column; justify-content:space-between;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:4px;">
            <div style="display:flex; align-items:center; gap:5px; min-width:0;">
              <span style="width:9px; height:9px; border-radius:999px; background:${escapeEventModalHtml(t.color || "#334155")}; flex-shrink:0;"></span>
              <b style="font-size:12px; color:${played ? "#0f172a" : "#64748b"}; line-height:1.25;">${escapeEventModalHtml(t.name)}</b>
            </div>
            ${statusBadge}
          </div>
          ${detailHtml}
        </div>
      `;
    }).join("");

    return `
      <div style="margin-bottom:12px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#fff;">
        <div style="background:#f1f5f9; padding:6px 10px; border-bottom:1px solid #cbd5e1; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <b style="font-size:12.5px; color:#0f172a;">${escapeEventModalHtml(g.label)}</b>
          <span style="font-size:11.5px; color:#334155; font-variant-numeric:tabular-nums;">在籍 <b>${stInfo.played}/${stInfo.total}</b> ・ 優勝/制覇 <b style="color:#b45309;">${stInfo.champ}/${stInfo.total}</b></span>
        </div>
        <div style="padding:8px; display:grid; grid-template-columns:repeat(auto-fill, minmax(185px, 1fr)); gap:7px;">
          ${cardsHtml}
        </div>
      </div>
    `;
  }).filter(Boolean).join("");

  const pathCardsHtml = pathDefs.map(def => {
    const rec = dex.paths && dex.paths[def.id];
    const cleared = Boolean(rec && rec.cleared);
    const champ = Boolean(rec && rec.wonChamp);
    const bg = champ ? "#fffbeb" : (cleared ? "#f0fdf4" : "#f8fafc");
    const bd = champ ? "#f59e0b" : (cleared ? "#34d399" : "#e2e8f0");
    const badges = [];
    if (cleared) badges.push(`<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:700; background:#16a34a; color:#fff;">✅ 踏破</span>`);
    else badges.push(`<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:600; background:#e2e8f0; color:#64748b;">🔒 未踏破</span>`);
    if (rec && rec.firstTeamPlayed) badges.push(`<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:700; background:#dbeafe; color:#1e40af;">1軍出場</span>`);
    if (rec && rec.wonTitle) badges.push(`<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:700; background:#fef3c7; color:#92400e;">タイトル</span>`);
    if (champ) badges.push(`<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:800; background:#f59e0b; color:#fff;">👑 優勝</span>`);

    return `
      <div style="border:1px solid ${bd}; background:${bg}; border-radius:8px; padding:8px 10px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
          <div>
            <span style="font-size:10px; font-weight:700; color:#475569; background:#e2e8f0; padding:1px 5px; border-radius:4px;">${escapeEventModalHtml(def.category)}</span>
            <div style="font-size:12.5px; font-weight:800; color:${cleared ? "#0f172a" : "#64748b"}; margin-top:2px;">${escapeEventModalHtml(def.label)}</div>
          </div>
        </div>
        <div style="font-size:11px; color:#64748b; margin:3px 0 5px;">${escapeEventModalHtml(def.desc)}</div>
        <div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center;">
          ${badges.join("")}
          ${cleared ? `<span style="font-size:10.5px; color:#334155; margin-left:auto; font-variant-numeric:tabular-nums;">${rec.runsCount || 1}回${rec.bestPlayerName ? ` / 代表:${escapeEventModalHtml(rec.bestPlayerName)}` : ""}</span>` : ""}
        </div>
      </div>
    `;
  }).join("");

  const renderPosGroup = (title, roleType) => {
    const items = posDefs.filter(d => d.roleType === roleType);
    const cards = items.map(def => {
      const rec = dex.positions && dex.positions[def.id];
      const played = Boolean(rec && rec.firstTeamPlayed);
      const hasTitle = Boolean(rec && rec.wonTitle);
      const hasChamp = Boolean(rec && rec.wonChamp);
      const bg = hasChamp ? "#fffbeb" : (played ? "#eff6ff" : "#f8fafc");
      const bd = hasChamp ? "#f59e0b" : (played ? "#60a5fa" : "#e2e8f0");
      const pill = (ok, text, okBg, okCol) =>
        `<span style="padding:1px 6px; border-radius:999px; font-size:10.5px; font-weight:700; background:${ok ? okBg : "#e2e8f0"}; color:${ok ? okCol : "#94a3b8"};">${ok ? "✓ " : ""}${text}</span>`;

      return `
        <div style="border:1px solid ${bd}; background:${bg}; border-radius:8px; padding:8px 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
            <b style="font-size:12.5px; color:${played ? "#0f172a" : "#64748b"};">${escapeEventModalHtml(def.label)} <span style="font-size:11px; color:#64748b;">(${escapeEventModalHtml(def.id)})</span></b>
            ${rec && rec.runsCount ? `<span style="font-size:10.5px; color:#475569; font-variant-numeric:tabular-nums;">${rec.runsCount}人</span>` : ""}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:4px;">
            ${pill(played, "1軍出場", "#2563eb", "#fff")}
            ${pill(hasTitle, "タイトル", "#d97706", "#fff")}
            ${pill(hasChamp, "優勝/制覇", "#b91c1c", "#fff")}
          </div>
          ${rec && rec.bestPlayerName ? `<div style="font-size:10.5px; color:#475569; margin-top:4px;">代表選手: <b>${escapeEventModalHtml(rec.bestPlayerName)}</b></div>` : ""}
        </div>
      `;
    }).join("");
    return `
      <div style="margin-bottom:8px;">
        <div style="font-size:12px; font-weight:800; color:#1e3a8a; margin-bottom:5px;">${title}</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:7px;">${cards}</div>
      </div>
    `;
  };

  const resetBarHtml = isReplayDexResetConfirmOpen
    ? `
      <div style="margin-top:10px; padding:8px 10px; border-radius:8px; background:#fef2f2; border:1px solid #fecaca; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px;">
        <span style="color:#991b1b; font-weight:700;">⚠️ すべての球団・経路・ポジション踏破記録を初期化しますか？</span>
        <div style="display:flex; gap:6px;">
          <button type="button" onclick="confirmResetReplayDexInModal()" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; margin:0;">初期化する</button>
          <button type="button" onclick="toggleReplayDexResetConfirm(false)" style="background:#e2e8f0; color:#334155; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; margin:0;">キャンセル</button>
        </div>
      </div>
    `
    : `
      <div style="margin-top:10px; display:flex; justify-content:flex-end;">
        <button type="button" onclick="toggleReplayDexResetConfirm(true)" style="background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1; border-radius:6px; padding:4px 10px; font-size:11px; margin:0; box-shadow:none;">🗑️ 踏破記録をリセット</button>
      </div>
    `;

  return `
    <div style="background:linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%); border:1px solid #bfdbfe; border-radius:8px; padding:10px 12px; margin-bottom:10px;">
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px; font-variant-numeric:tabular-nums;">
        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:7px 9px;">
          <div style="font-size:11px; color:#64748b; font-weight:700;">🏟️ 全球団 在籍 / 制覇</div>
          <div style="font-size:15px; font-weight:800; color:#0f172a;">${summary.playedTeamsCount} <span style="font-size:11.5px; color:#64748b;">/ ${summary.totalTeams} (${teamPlayedPct}%)</span></div>
          <div style="font-size:11px; color:#b45309; font-weight:700;">👑 優勝・制覇: ${summary.champTeamsCount}球団 (${teamChampPct}%)</div>
        </div>
        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:7px 9px;">
          <div style="font-size:11px; color:#64748b; font-weight:700;">🛤️ スタート経路踏破</div>
          <div style="font-size:15px; font-weight:800; color:#0f766e;">${summary.clearedPathsCount} <span style="font-size:11.5px; color:#64748b;">/ ${summary.totalPaths} (${pathPct}%)</span></div>
          <div style="font-size:11px; color:#475569;">優勝達成経路: ${summary.champPathsCount}種類</div>
        </div>
        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:7px 9px;">
          <div style="font-size:11px; color:#64748b; font-weight:700;">⚾ ポジション・役割踏破</div>
          <div style="font-size:15px; font-weight:800; color:#1d4ed8;">${summary.playedPositionsCount} <span style="font-size:11.5px; color:#64748b;">/ ${summary.totalPositions} (${posPct}%)</span></div>
          <div style="font-size:11px; color:#475569;">タイトル ${summary.titlePositionsCount} ・ 優勝 ${summary.champPositionsCount}</div>
        </div>
      </div>
    </div>

    <div style="margin-bottom:14px;">
      <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:6px;">🏟️ 球団・リーグ制覇コレクション</div>
      <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;">
        ${leagueTabs.map(t => `<button type="button" style="${chipStyle(currentCollectionLeagueFilter === t.id, "#1e3a8a")}" onclick="switchCollectionLeagueFilter('${t.id}')">${escapeEventModalHtml(t.label)}</button>`).join("")}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:9px;">
        ${statusTabs.map(s => `<button type="button" style="${chipStyle(currentCollectionStatusFilter === s.id, "#0f766e")}" onclick="switchCollectionStatusFilter('${s.id}')">${escapeEventModalHtml(s.label)}</button>`).join("")}
      </div>
      ${teamSectionsHtml || `<div style="padding:14px; text-align:center; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; color:#64748b; font-size:12px;">条件に一致する球団はありません。</div>`}
    </div>

    <div style="margin-bottom:14px; padding-top:10px; border-top:1px solid #e2e8f0;">
      <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:6px;">🛤️ スタート経路別踏破記録 (${summary.clearedPathsCount}/${summary.totalPaths})</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:7px;">
        ${pathCardsHtml}
      </div>
    </div>

    <div style="padding-top:10px; border-top:1px solid #e2e8f0;">
      <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:6px;">⚾ ポジション・投手役割別踏破記録 (${summary.playedPositionsCount}/${summary.totalPositions})</div>
      ${renderPosGroup("🏏 野手ポジション", "batter")}
      ${renderPosGroup("🔥 投手役割", "pitcher")}
    </div>
    ${resetBarHtml}
  `;
}

function switchNpb12MasteryFilter(filterKey) {
  currentNpb12MasteryFilter = ["all", "champ", "unclaimed"].includes(filterKey) ? filterKey : "all";
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("npb12");
}

function toggleNpb12MasteryResetConfirm(show) {
  isNpb12MasteryResetConfirmOpen = Boolean(show);
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("npb12");
}

function confirmResetNpb12MasteryInModal() {
  if (typeof clearNpb12Mastery === "function") clearNpb12Mastery();
  isNpb12MasteryResetConfirmOpen = false;
  const root = document.getElementById("recordsDexModalRoot");
  if (root && root.parentNode) {
    root.outerHTML = buildRecordsAndDexModalHtml("npb12");
  }
  renderNpb12QuickSummaryBar();
  if (typeof pushGameToast === "function") {
    pushGameToast("🗑️ NPB12球団制覇をリセット", "NPB12球団の出場・優勝記録を初期化しました。");
  }
}

function buildNpb12MasteryTabHtml() {
  if (
    typeof updateNpb12MasteryFromPlayer === "function" &&
    typeof player !== "undefined" &&
    player &&
    player.name &&
    ((player.proYear || 0) > 0 || (Array.isArray(player.history) && player.history.length > 0))
  ) {
    updateNpb12MasteryFromPlayer(player);
  }

  const summary = typeof getNpb12MasterySummary === "function"
    ? getNpb12MasterySummary()
    : { total: 12, playedCount: 0, champCount: 0, centralPlayed: 0, centralChamp: 0, pacificPlayed: 0, pacificChamp: 0, items: [] };

  const filterKey = ["all", "champ", "unclaimed"].includes(currentNpb12MasteryFilter) ? currentNpb12MasteryFilter : "all";
  const playedPct = summary.total > 0 ? Math.round((summary.playedCount / summary.total) * 100) : 0;
  const champPct = summary.total > 0 ? Math.round((summary.champCount / summary.total) * 100) : 0;

  const filterBtnStyle = (active) => active
    ? "background:#1e3a8a; color:#fff; border:1px solid #1e3a8a; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:700; cursor:pointer; margin:0; box-shadow:none;"
    : "background:#f8fafc; color:#334155; border:1px solid #cbd5e1; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:600; cursor:pointer; margin:0; box-shadow:none;";

  const renderLeagueColumn = (leagueCode, leagueTitle, headerBg, lgPlayed, lgChamp) => {
    const lgItems = summary.items.filter(it => it.league === leagueCode);
    const visibleItems = lgItems.filter(it => {
      if (filterKey === "champ") return Boolean(it.champ);
      if (filterKey === "unclaimed") return !it.champ;
      return true;
    });

    const cardsHtml = visibleItems.length > 0
      ? visibleItems.map(it => {
          const isChamp = Boolean(it.champ);
          const isPlayed = Boolean(it.played);
          const cardBg = isChamp ? "#fffbeb" : (isPlayed ? "#f0f9ff" : "#f8fafc");
          const cardBorder = isChamp ? "#f59e0b" : (isPlayed ? "#7dd3fc" : "#e2e8f0");
          const statusBadge = isChamp
            ? `<span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:800; background:#d97706; color:#fff; white-space:nowrap;">👑 制覇済</span>`
            : (isPlayed
              ? `<span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:700; background:#0284c7; color:#fff; white-space:nowrap;">✅ 出場済</span>`
              : `<span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; background:#e2e8f0; color:#64748b; white-space:nowrap;">🔒 未到達</span>`);

          const champDetails = [];
          if ((it.leagueChampCount || 0) > 0) champDetails.push(`🏆 リーグ優勝${it.leagueChampCount}回`);
          if ((it.japanSeriesChampCount || 0) > 0) champDetails.push(`👑 日本一${it.japanSeriesChampCount}回`);
          const line2Right = isChamp
            ? `<span style="color:#b45309; font-weight:700;">${champDetails.join("・") || "🏆 優勝経験あり"}</span>`
            : (isPlayed ? `<span style="color:#475569;">優勝・日本一 未達成</span>` : `<span style="color:#94a3b8;">1軍出場・在籍なし</span>`);

          const memoLine = isPlayed && it.bestPlayer
            ? `代表：<b>${escapeEventModalHtml(it.bestPlayer)}</b>${it.bestYear ? `（${it.bestYear}年）` : ""}${it.bestNote ? ` ・ ${escapeEventModalHtml(it.bestNote)}` : ""}`
            : (isPlayed ? "在籍記録あり" : "まだ所属履歴がありません");

          return `
            <div style="border:1px solid ${cardBorder}; border-left:4px solid ${escapeEventModalHtml(it.color || "#334155")}; background:${cardBg}; border-radius:8px; padding:8px 10px; font-variant-numeric:tabular-nums;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                  <span style="width:9px; height:9px; border-radius:999px; background:${escapeEventModalHtml(it.color || "#334155")}; flex-shrink:0; border:1px solid rgba(15,23,42,0.18);"></span>
                  <b style="font-size:13px; color:${isPlayed ? "#0f172a" : "#64748b"}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeEventModalHtml(it.name)}</b>
                  <span style="font-size:11px; color:#64748b; flex-shrink:0;">(${escapeEventModalHtml(it.shortName)})</span>
                </div>
                ${statusBadge}
              </div>
              <div style="font-size:11.5px; color:#334155; margin-top:4px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px;">
                <span>在籍：<b>${it.years || 0}年</b></span>
                <span>${line2Right}</span>
              </div>
              <div style="font-size:11px; color:${isPlayed ? "#1e3a8a" : "#94a3b8"}; margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeEventModalHtml(memoLine.replace(/<[^>]+>/g, ""))}">
                ${memoLine}
              </div>
            </div>
          `;
        }).join("")
      : `<div style="padding:14px; text-align:center; color:#64748b; font-size:12px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px;">該当する球団はありません。</div>`;

    return `
      <div style="border:1px solid #cbd5e1; border-radius:10px; overflow:hidden; background:#fff;">
        <div style="background:${headerBg}; color:#fff; padding:7px 11px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-variant-numeric:tabular-nums;">
          <b style="font-size:13px;">${leagueTitle}（6球団）</b>
          <span style="font-size:11.5px; background:rgba(255,255,255,0.16); padding:2px 8px; border-radius:999px;">出場 ${lgPlayed}/6 ・ 👑 制覇 ${lgChamp}/6</span>
        </div>
        <div style="padding:9px; display:grid; grid-template-columns:1fr; gap:7px;">
          ${cardsHtml}
        </div>
      </div>
    `;
  };

  const resetBarHtml = isNpb12MasteryResetConfirmOpen
    ? `
      <div style="margin-top:12px; padding:8px 10px; border-radius:8px; background:#fef2f2; border:1px solid #fecaca; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:12px;">
        <span style="color:#991b1b; font-weight:700;">⚠️ NPB12球団の出場・制覇記録を初期化しますか？</span>
        <div style="display:flex; gap:6px;">
          <button type="button" onclick="confirmResetNpb12MasteryInModal()" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; margin:0;">初期化する</button>
          <button type="button" onclick="toggleNpb12MasteryResetConfirm(false)" style="background:#e2e8f0; color:#334155; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; margin:0;">キャンセル</button>
        </div>
      </div>
    `
    : `
      <div style="margin-top:12px; display:flex; justify-content:flex-end;">
        <button type="button" onclick="toggleNpb12MasteryResetConfirm(true)" style="background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1; border-radius:6px; padding:4px 10px; font-size:11px; margin:0; box-shadow:none;">🗑️ 12球団記録をリセット</button>
      </div>
    `;

  return `
    <div style="background:linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%); border:1px solid #bfdbfe; border-radius:10px; padding:10px 12px; margin-bottom:10px; font-variant-numeric:tabular-nums;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
          <div style="background:#fff; border:1px solid #bae6fd; border-radius:8px; padding:6px 12px;">
            <div style="font-size:10.5px; color:#0369a1; font-weight:700;">✅ 1軍出場・在籍</div>
            <div style="font-size:15px; font-weight:800; color:#0f172a;">出場：${summary.playedCount} / ${summary.total}球団 <span style="font-size:11.5px; color:#64748b;">(${playedPct}%)</span></div>
          </div>
          <div style="background:#fff; border:1px solid #fde68a; border-radius:8px; padding:6px 12px;">
            <div style="font-size:10.5px; color:#b45309; font-weight:700;">👑 リーグ優勝・日本一</div>
            <div style="font-size:15px; font-weight:800; color:#b45309;">👑 制覇：${summary.champCount} / ${summary.total}球団 <span style="font-size:11.5px; color:#92400e;">(${champPct}%)</span></div>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
          <button type="button" style="${filterBtnStyle(filterKey === "all")}" onclick="switchNpb12MasteryFilter('all')">すべて (12)</button>
          <button type="button" style="${filterBtnStyle(filterKey === "champ")}" onclick="switchNpb12MasteryFilter('champ')">👑 制覇済 (${summary.champCount})</button>
          <button type="button" style="${filterBtnStyle(filterKey === "unclaimed")}" onclick="switchNpb12MasteryFilter('unclaimed')">🔒 未制覇 (${summary.total - summary.champCount})</button>
        </div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px;">
      ${renderLeagueColumn("C", "セ・リーグ", "#1e3a8a", summary.centralPlayed, summary.centralChamp)}
      ${renderLeagueColumn("P", "パ・リーグ", "#0f766e", summary.pacificPlayed, summary.pacificChamp)}
    </div>
    ${resetBarHtml}
  `;
}

function buildRecordsAndDexModalHtml(activeTab = "records") {
  const tab = ["records", "dex", "npb12", "collection", "legends"].includes(activeTab) ? activeTab : "records";
  currentRecordsAndDexTab = tab;
  const tabBtnStyle = (isAct) => isAct
    ? "background:#1e3a8a; color:#fff; border:1px solid #1e3a8a; padding:6px 12px; border-radius:999px; font-size:12px; font-weight:700; cursor:pointer; margin:0; box-shadow:none;"
    : "background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; padding:6px 12px; border-radius:999px; font-size:12px; font-weight:700; cursor:pointer; margin:0; box-shadow:none;";

  let contentHtml = "";
  if (tab === "records") contentHtml = buildRecordsTabHtml();
  else if (tab === "dex") contentHtml = buildMilestoneDexTabHtml();
  else if (tab === "npb12") contentHtml = buildNpb12MasteryTabHtml();
  else if (tab === "collection") contentHtml = buildReplayCollectionTabHtml();
  else contentHtml = buildLegendBenchmarksTabHtml();

  return `
    <div id="recordsDexModalRoot" style="text-align:left;">
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #e2e8f0;">
        <button type="button" style="${tabBtnStyle(tab === "records")}" onclick="switchRecordsAndDexTab('records')">🏆 歴代マイレコード</button>
        <button type="button" style="${tabBtnStyle(tab === "dex")}" onclick="switchRecordsAndDexTab('dex')">🎖️ 全称号図鑑</button>
        <button type="button" style="${tabBtnStyle(tab === "npb12")}" onclick="switchRecordsAndDexTab('npb12')">🏟️ NPB12球団制覇</button>
        <button type="button" style="${tabBtnStyle(tab === "collection")}" onclick="switchRecordsAndDexTab('collection')">🗺️ 全球団・経路踏破</button>
        <button type="button" style="${tabBtnStyle(tab === "legends")}" onclick="switchRecordsAndDexTab('legends')">📊 NPB・MLB歴代目安</button>
      </div>
      <div>${contentHtml}</div>
    </div>
  `;
}

function switchRecordsAndDexTab(tabKey) {
  isMyRecordsResetConfirmOpen = false;
  isReplayDexResetConfirmOpen = false;
  isNpb12MasteryResetConfirmOpen = false;
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml(tabKey);
}

function toggleMyRecordsResetConfirm(show) {
  isMyRecordsResetConfirmOpen = Boolean(show);
  const root = document.getElementById("recordsDexModalRoot");
  if (!root || !root.parentNode) return;
  root.outerHTML = buildRecordsAndDexModalHtml("records");
}

function confirmResetMyRecordsInModal() {
  if (typeof clearMyRecords === "function") clearMyRecords();
  isMyRecordsResetConfirmOpen = false;
  const root = document.getElementById("recordsDexModalRoot");
  if (root && root.parentNode) {
    root.outerHTML = buildRecordsAndDexModalHtml("records");
  }
  if (typeof pushGameToast === "function") {
    pushGameToast("🗑️ マイレコードをリセット", "歴代マイレコードを初期化しました。");
  }
}

function openRecordsAndDexModal(activeTab = "records") {
  const modal = document.getElementById("eventModal");
  if (modal && modal.style.display === "flex") {
    if (typeof pushGameToast === "function") {
      pushGameToast("ℹ️ お知らせ", "表示中のダイアログを閉じてから記録帳・図鑑を開いてください。");
    }
    return;
  }
  isMyRecordsResetConfirmOpen = false;
  return triggerEvent({
    title: "🏆 記録帳・全称号図鑑",
    phaseLabel: "キャリア記録帳",
    phaseIcon: "🏆",
    tone: "neutral",
    html: buildRecordsAndDexModalHtml(activeTab),
    wide: true,
    forceShow: true,
    choices: [{ label: "閉じる", value: true }]
  });
}

function getNextActionTickerInfo() {
  if (!player || player.isRetired) return null;
  const c1 = player.current1 || {};
  const c2 = player.current2 || {};
  const car1 = player.career1 || {};
  const seasonMaxG = typeof getSeasonGames === "function" ? getSeasonGames(player.leagueMode || "NPB") : 143;
  const teamG = c1.teamG || 0;

  // 0. 今季限りでの現役引退表明済み
  if (player.retireAtSeasonEnd) {
    return { text: "💐 今季限りで現役引退を表明済み（シーズン終了時に引退／再押下で撤回可）", cls: "is-alert" };
  }

  // 1. 育成選手で7月末期限（6〜7月）または3年目以降終盤（自動自由契約の節目）の場合
  if (player.isIkusei && player.leagueMode === "NPB") {
    const ikYrsTicker = Math.max(1, Number(player.ikuseiYears) || 1);
    if (teamG >= 50 && teamG < 100) {
      return { text: "⚠️ 7月31日の支配下登録期限が迫る — 2軍でのアピールが不可欠", cls: "is-alert" };
    }
    if (ikYrsTicker >= 3 && teamG >= 100) {
      return { text: `📋 育成${ikYrsTicker}年目終盤：今オフはNPB規約による自動自由契約の節目です`, cls: "is-alert" };
    }
  }

  // 2. マイルストーン直前（あと20以内）
  const inOffWrap = Boolean(player._inOffseasonWrap);
  const msVal = (key) => (car1[key] || 0) + (inOffWrap ? 0 : (c1[key] || 0));
  const milestones = player.isPitcher
    ? [
        { val: msVal("w"), targets: [50, 100, 150, 200], unit: "勝" },
        { val: msVal("sv"), targets: [50, 100, 150, 200, 250], unit: "セーブ" },
        { val: msVal("so"), targets: [500, 1000, 1500, 2000, 2500, 3000], unit: "奪三振" },
        { val: msVal("g"), targets: [300, 500, 700, 1000], unit: "登板" }
      ]
    : [
        { val: msVal("h"), targets: [500, 1000, 1500, 2000, 2500], unit: "安打" },
        { val: msVal("hr"), targets: [50, 100, 150, 200, 300, 400, 500], unit: "本塁打" },
        { val: msVal("rbi"), targets: [500, 1000, 1500], unit: "打点" },
        { val: msVal("sb"), targets: [100, 200, 300], unit: "盗塁" },
        { val: msVal("g"), targets: [500, 1000, 1500, 2000], unit: "試合出場" }
      ];
  let bestNear = null;
  for (const m of milestones) {
    for (const t of m.targets) {
      const rem = t - m.val;
      if (rem > 0 && rem <= 20) {
        if (!bestNear || rem < bestNear.rem) {
          bestNear = { rem, text: `🎯 通算${t}${m.unit}まであと${rem}` };
        }
        break;
      }
    }
  }
  if (bestNear) {
    return { text: bestNear.text, cls: "is-hot" };
  }

  // 2.5. NPB/MLB 実在レジェンド記録目安への接近通知
  if ((player.leagueMode === "NPB" || player.leagueMode === "MLB") && typeof evaluateLegendRecordProgress === "function") {
    const legList = evaluateLegendRecordProgress(player, { includeUnplayed: false });
    let bestLeg = null;
    legList.forEach(item => {
      if (item.league !== player.leagueMode || item.remaining === null || item.remaining <= 0) return;
      const thresh = (item.key === "h" || item.key === "so") ? 50 : 15;
      if (item.remaining <= thresh) {
        if (!bestLeg || item.remaining < bestLeg.remaining) {
          bestLeg = item;
        }
      }
    });
    if (bestLeg && bestLeg.nextGoalText) {
      return { text: `📊 ${bestLeg.nextGoalText}`, cls: "is-hot" };
    }
  }

  // 3. 2軍（またはマイナー）で好成績
  if ((c1.g || 0) === 0 || player.isIkusei || player.mlbRosterStatus === "MINORS") {
    if (!player.isPitcher && (c2.ab || 0) >= 20) {
      const ops2 = parseFloat(calcRates(c2).ops) || 0;
      if (ops2 >= 0.800) {
        return { text: `📈 ファームで好調維持（OPS ${ops2.toFixed(3)}）— 1軍昇格圏内`, cls: "is-hot" };
      }
    } else if (player.isPitcher && (c2.ipOuts || 0) >= 30) {
      const era2 = parseFloat(calcPitcherRates(c2).era);
      if (!isNaN(era2) && era2 <= 2.50) {
        return { text: `📈 ファームで圧巻の投球（防御率 ${era2.toFixed(2)}）— 1軍昇格圏内`, cls: "is-hot" };
      }
    }
  }

  // 3.5. 長期不振・故障後遺症の通知（離脱中でない通常時）
  if (player.seasonSlump && (player.injuryGamesLeft || 0) === 0 && typeof getSeasonSlumpMeta === "function") {
    const sMeta = getSeasonSlumpMeta(player.seasonSlump.kind);
    if (sMeta) {
      const sYr = Math.max(1, Number(player.seasonSlump.streak) || 1);
      const sIcon = player.seasonSlump.kind === "INJURY_AFTEREFFECT" ? "🩹" : "🌀";
      const sHint = sYr >= 2
        ? `${sIcon} ${sMeta.label}・長期化（${sYr}年目）— 移籍や配置転換・役割変更など環境の変化が突破口に`
        : `${sIcon} ${sMeta.label}（${sMeta.detail}／${sYr}年目）— 復調の糸口を探る段階`;
      return {
        text: sHint,
        cls: "is-alert"
      };
    }
  }

  // 4. 絶好調・終盤Aクラス争い・タイトル圏内・シーズン佳境
  if (player.conditionIdx === 0) {
    return { text: "🔥 コンディション絶好調 — 成績上積みの好機", cls: "is-hot" };
  }
  if (teamG >= seasonMaxG - 30 && teamG < seasonMaxG) {
    if ((player.lastTeamRank || 4) <= 3) {
      return { text: "🏆 シーズン最終盤 — Aクラス・ポストシーズン争いが佳境", cls: "is-hot" };
    }
    return { text: `⚡ シーズン最終盤（残り約${seasonMaxG - teamG}試合）— 終盤戦へ`, cls: "" };
  }
  if ((c1.g || 0) > 0) {
    if (!player.isPitcher) {
      const r1 = calcRates(c1);
      if ((c1.ab || 0) >= 80 && (parseFloat(r1.avg) >= 0.310 || (c1.hr || 0) >= 20)) {
        return { text: "✨ タイトル争い圏内 — 安定した好ペースを維持", cls: "is-hot" };
      }
    } else if ((c1.ipOuts || 0) >= 90) {
      const era1 = parseFloat(calcPitcherRates(c1).era);
      if (!isNaN(era1) && era1 <= 2.30) {
        return { text: "✨ タイトル争い圏内 — 安定感ある投球が続く", cls: "is-hot" };
      }
    }
  }
  // 4.5. FA権接近・ポスティング容認・契約最終年・若手ガイド（チュートリアルはプロ1〜2年目限定）
  const proYrTicker = Math.max(1, Number(player.proYear) || 1);
  if (player.leagueMode === "NPB" && !player.isIkusei) {
    if (player.postingApproved && (typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting)) {
      return { text: "🗽 ポスティング容認済 — 今季の活躍がMLB市場の評価に直結します", cls: "is-hot" };
    }
    const faReqTicker = player.faRequirementDays || 1160;
    const remDomTicker = faReqTicker - (player.faTotalDays || 0);
    if (remDomTicker > 0 && remDomTicker <= 145) {
      return { text: `📋 国内FA権取得まで残り${remDomTicker}日 — 1軍登録日数の積み上げが焦点です`, cls: "is-hot" };
    }
    const ovReqTicker = player.faRequirementDays === 580 ? 580 : 1305;
    const ovDaysTicker = typeof getOverseasFaDays === "function" ? getOverseasFaDays() : (player.overseasFaDays ?? player.faTotalDays ?? 0);
    const remOvTicker = ovReqTicker - ovDaysTicker;
    if (remOvTicker > 0 && remOvTicker <= 145) {
      return { text: `🌎 海外FA権取得まで残り${remOvTicker}日 — 権利到達を見据えたシーズンです`, cls: "is-hot" };
    }
  }
  if (player.isMultiYearContract && (player.contractYearsLeft || 0) === 1) {
    return { text: "📝 複数年契約の最終年 — 来季の去就と査定を懸けたシーズンです", cls: "" };
  }
  if (proYrTicker <= 2 && teamG === 0) {
    return { text: `⚾ プロ${proYrTicker}年目開幕 — 「1ヶ月進める」（Spaceキー／タップ）でシーズンが進行します`, cls: "" };
  }
  if (proYrTicker <= 2 && teamG > 0 && teamG < 45) {
    return { text: `▶ プロ${proYrTicker}年目序盤 — 1ヶ月ごとの進行で結果と成長が記録されます`, cls: "" };
  }
  if (teamG === 0) {
    return { text: `⚾ ${player.calendarYear || ""}年シーズン開幕準備完了 — 1ヶ月進行で公式戦開始`, cls: "" };
  }
  if ((player.lastTeamRank || 4) <= 3 && teamG >= 60) {
    return { text: "⚾ Aクラス圏内で折り返し — 上位争いの終盤戦が続きます", cls: "" };
  }
  if (player.isMultiYearContract && (player.contractYearsLeft || 0) >= 2) {
    return { text: `📋 複数年契約継続中（残${player.contractYearsLeft}年）— 安定した主力稼働が求められます`, cls: "" };
  }
  if ((player.age || 25) >= 33) {
    return { text: "⚾ ペナントレース進行中 — ベテランとして一戦一戦の積み重ねが鍵となります", cls: "" };
  }
  return { text: "▶ ペナントレース進行中 — 次の1ヶ月へ", cls: "" };
}

function updateNextActionTicker() {
  const isProActive = typeof currentPhase !== "undefined" && currentPhase === "pro" && typeof player !== "undefined" && player && player.name && !player.isRetired;
  const info = isProActive ? getNextActionTickerInfo() : null;
  const isMobile = typeof isMobileUiEffective === "function"
    ? isMobileUiEffective()
    : (typeof document !== "undefined" && document.body && document.body.classList.contains("mobile-ui"));
  const els = [
    document.getElementById("nextActionTicker"),
    document.getElementById("mobileNextActionTicker")
  ];
  els.forEach((el, idx) => {
    if (!el) return;
    const isActiveForMode = idx === (isMobile ? 1 : 0);
    if (!isActiveForMode || !info) {
      el.style.display = "none";
      return;
    }
    el.style.display = "block";
    el.textContent = info.text;
    el.className = (idx === 0 ? "next-action-ticker" : "mobile-next-action-ticker") + (info.cls ? ` ${info.cls}` : "");
  });
}

function getNpbPostingOutlookInfo(p = player) {
  if (!p || p.leagueMode !== "NPB" || p.isIkusei) return null;
  if (typeof getEraInstitutionalRules === "function" && !getEraInstitutionalRules(p).hasPosting) return null;
  if (typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(p, "NPB")) return null;
  if (p.npbJoinedAsForeign && !p.hasNpbDomesticForeignExempt) return null;
  if (p.postingApproved) {
    return { label: "容認済", detail: "球団がポスティングによるMLB挑戦を容認済みです" };
  }
  if ((p.contractYearsLeft || 0) > 1) {
    return { label: "契約期間中", detail: `複数年契約（残${p.contractYearsLeft}年）のため契約満了後に申請可能です` };
  }
  if ((p.proYear || 1) < 4) {
    return { label: "時期尚早", detail: "ポスティング直訴はプロ4年目以降が目安です" };
  }
  if (typeof evaluatePostingPetitionApproval !== "function") return null;
  const ev = evaluatePostingPetitionApproval(p);
  if (ev.autoApproved) {
    return { label: "容認の公算大", detail: "実績・球団方針ともに自動容認水準に達しています" };
  }
  if (ev.approved) {
    return { label: "容認圏内", detail: "直訴によりポスティング容認が見込める水準です" };
  }
  if (ev.tol <= 0.72 && ((p.proYear || 1) < 8 || (p.totalTitles || 0) < 2 || (p.japanChampions || 0) < 1)) {
    return { label: "時期尚早", detail: ev.perfLackReason || "球団方針により原則海外FA権取得後の挑戦となります" };
  }
  if (ev.tol <= 0.85 && (p.proYear || 1) < 7) {
    return { label: "時期尚早", detail: ev.perfLackReason || "球団方針としてポスティング容認はプロ7年目以降が目安です" };
  }
  if (ev.isUnder25Rule && ev.tol < 1.15) {
    return { label: "時期尚早", detail: ev.perfLackReason || "25歳未満・6年未満の移籍は球団方針上厳格です" };
  }
  if (ev.postScore >= ev.reqThreshold - 8 && (ev.hasCareerTrack || ev.hasGoodRecentPerf)) {
    return { label: "交渉次第", detail: ev.perfLackReason || "今季・直近成績と信頼度次第で容認の余地があります" };
  }
  return { label: "時期尚早", detail: ev.perfLackReason || "一軍での通算・直近実績の積み上げが必要です" };
}

function buildTwoWayBatStatsSectionHtml(p) {
  const batPosKey = (p && p.batPosKey) || "DH";
  const batPosLabel = (typeof posData !== "undefined" && posData[batPosKey] && posData[batPosKey].name)
    ? posData[batPosKey].name
    : (batPosKey === "DH" ? "指名打者(DH)" : batPosKey);
  const batOvr = typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(p) : 0;
  const batOvrRank = typeof getRankInfo === "function" ? getRankInfo(batOvr) : { rank: "-", color: "#64748b", textColor: "#fff" };

  const statDefs = [
    { key: "contact", label: "ミート" },
    { key: "power",   label: "パワー" },
    { key: "eye",     label: "選球眼" },
    { key: "speed",   label: "走力" },
    { key: "arm",     label: "肩力" },
    { key: "defense", label: "守備力" }
  ];
  const boxesHtml = statDefs.map(sd => {
    const v = Math.round(Number(p.batStats[sd.key]) || 0);
    const r = typeof getRankInfo === "function" ? getRankInfo(v) : { rank: "-", color: "#64748b", textColor: "#fff" };
    const pct = Math.max(0, Math.min(100, v));
    return `<div class="stat-box"><span>${sd.label}</span><br><span class="rank-badge" style="background:${r.color}; color:${r.textColor || "#fff"};">${r.rank}</span><b class="stat-val">${v}</b><div class="stat-bar"><div class="stat-bar-fill" style="width:${pct}%; background-color:${r.color};"></div></div></div>`;
  }).join("");

  return `
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
      <span style="font-size:12px; font-weight:800; color:#92400e;">⚡ 二刀流・野手能力（守備位置：${escapeEventModalHtml(batPosLabel)} / 打撃OVR：${batOvr} <span class="rank-badge" style="background:${batOvrRank.color}; color:${batOvrRank.textColor || "#fff"}; margin:0 0 0 2px; min-width:20px; height:18px; padding:0 5px; font-size:11px;">${batOvrRank.rank}</span>）</span>
    </div>
    <div class="stats-grid stats-grid-6col" style="margin:0;">
      ${boxesHtml}
    </div>
  `;
}

function renderTwoWayProBatStatsGrid() {
  const existing = document.getElementById("twoWayProBatStatsWrap");
  const active = typeof player !== "undefined" && player
    && typeof isTwoWayActive === "function" && isTwoWayActive(player)
    && Boolean(player.batStats);
  if (!active) {
    if (existing) existing.style.display = "none";
    return;
  }
  let wrap = existing;
  if (!wrap) {
    const anchor = document.getElementById("proStatsGrid");
    if (!anchor || !anchor.parentNode) return;
    wrap = document.createElement("div");
    wrap.id = "twoWayProBatStatsWrap";
    wrap.style.cssText = "margin:6px 0 8px 0;";
    anchor.insertAdjacentElement("afterend", wrap);
  }
  wrap.innerHTML = buildTwoWayBatStatsSectionHtml(player);
  wrap.style.display = "block";
}

function renderTwoWayAmateurBatStatsGrid() {
  const existing = document.getElementById("twoWayAmatBatStatsWrap");
  const active = typeof player !== "undefined" && player
    && typeof isTwoWayActive === "function" && isTwoWayActive(player)
    && Boolean(player.batStats);
  if (!active) {
    if (existing) existing.style.display = "none";
    return;
  }
  let wrap = existing;
  if (!wrap) {
    const statEl = document.getElementById("amatStatContact");
    const anchor = (statEl && statEl.closest(".stats-grid")) || document.querySelector("#amateurScreen > .stats-grid");
    if (!anchor || !anchor.parentNode) return;
    wrap = document.createElement("div");
    wrap.id = "twoWayAmatBatStatsWrap";
    wrap.style.cssText = "margin:6px 0 8px 0;";
    anchor.insertAdjacentElement("afterend", wrap);
  }
  wrap.innerHTML = buildTwoWayBatStatsSectionHtml(player);
  wrap.style.display = "block";
}

let currentTwoWaySubTab = "pitcher";

function hasTwoWayBatStatRecord(s) {
  if (!s || typeof s !== "object") return false;
  const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
  return (s.g || 0) > 0 || (s.ab || 0) > 0 || pa > 0;
}

function shouldShowTwoWayBatTabs(p = (typeof player !== "undefined" ? player : null)) {
  if (!p || p.isPitcher !== true) return false;
  const isTwNow = typeof isTwoWayActive === "function" && isTwoWayActive(p);
  const hasBatCurOrCar = hasTwoWayBatStatRecord(p.batCareer1)
    || hasTwoWayBatStatRecord(p.batCareer2)
    || hasTwoWayBatStatRecord(p.batCurrent1)
    || hasTwoWayBatStatRecord(p.batCurrent2);
  const hasBatHist = Array.isArray(p.history)
    && p.history.some(h => h && (hasTwoWayBatStatRecord(h.batStats1) || hasTwoWayBatStatRecord(h.batStats2)));
  const isProPhasePlayer = Boolean(
    (p.proYear || 0) > 0
    || p.leagueMode === "JP_INDIE"
    || p.leagueMode === "NPB_FARM_EXP"
    || hasBatHist
    || hasTwoWayBatStatRecord(p.batCareer1)
    || hasTwoWayBatStatRecord(p.batCareer2)
  );
  return Boolean(isProPhasePlayer && (isTwNow || hasBatCurOrCar || hasBatHist));
}

function buildTwoWaySubTabInlineHtml(extraStyle = "") {
  const isBat = currentTwoWaySubTab === "batter";
  const pStyle = isBat
    ? "padding:3px 9px; font-size:11.5px; font-weight:700; border-radius:6px; border:1px solid #cbd5e1; background:#fff; color:#334155; cursor:pointer; margin:0; box-shadow:none; white-space:nowrap;"
    : "padding:3px 9px; font-size:11.5px; font-weight:700; border-radius:6px; border:1px solid #1e3a8a; background:#1e3a8a; color:#fff; cursor:pointer; margin:0; box-shadow:none; white-space:nowrap;";
  const bStyle = isBat
    ? "padding:3px 9px; font-size:11.5px; font-weight:700; border-radius:6px; border:1px solid #1e3a8a; background:#1e3a8a; color:#fff; cursor:pointer; margin:0; box-shadow:none; white-space:nowrap;"
    : "padding:3px 9px; font-size:11.5px; font-weight:700; border-radius:6px; border:1px solid #cbd5e1; background:#fff; color:#334155; cursor:pointer; margin:0; box-shadow:none; white-space:nowrap;";
  return `<span class="tw-subtab-inline" style="display:inline-flex; align-items:center; gap:4px; flex-shrink:0;${extraStyle}">`
    + `<button type="button" class="tw-subtab-btn${!isBat ? " active" : ""}" data-subtab="pitcher" onclick="switchTwoWaySubTab('pitcher')" style="${pStyle}">⚾ 投手成績</button>`
    + `<button type="button" class="tw-subtab-btn${isBat ? " active" : ""}" data-subtab="batter" onclick="switchTwoWaySubTab('batter')" style="${bStyle}">🏏 野手成績</button>`
    + `</span>`;
}

function syncTwoWaySubTabBarUI(visible) {
  const isBat = currentTwoWaySubTab === "batter";
  ["twoWaySubTabSlotP2", "twoWaySubTabSlotBat2"].forEach(slotId => {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    if (!visible) {
      slot.style.display = "none";
      slot.innerHTML = "";
    } else {
      slot.innerHTML = buildTwoWaySubTabInlineHtml();
      slot.style.display = "inline-flex";
    }
  });
  document.querySelectorAll(".tw-subtab-inline").forEach(wrap => {
    if (wrap.parentElement && (wrap.parentElement.id === "twoWaySubTabSlotP2" || wrap.parentElement.id === "twoWaySubTabSlotBat2")) return;
    wrap.style.display = visible ? "inline-flex" : "none";
  });
  document.querySelectorAll(".tw-subtab-btn").forEach(btn => {
    const isActive = btn.dataset.subtab === (isBat ? "batter" : "pitcher");
    btn.classList.toggle("active", isActive);
    btn.style.background = isActive ? "#1e3a8a" : "#fff";
    btn.style.color = isActive ? "#fff" : "#334155";
    btn.style.borderColor = isActive ? "#1e3a8a" : "#cbd5e1";
  });
}

function switchTwoWaySubTab(subTab) {
  currentTwoWaySubTab = subTab === "batter" ? "batter" : "pitcher";
  switchTab(currentStatsTab);
}

function isPitcherHistoryRecord(rec, targetStats = null) {
  if (!rec || typeof rec !== "object") return false;
  if (rec.isPitcher === true) return true;
  const checkStat = (s) => {
    if (!s || typeof s !== "object") return false;
    if ((s.ab || 0) > 0) return false;
    if (typeof s.ipOuts === "number" && (s.ipOuts > 0 || (s.gs || 0) > 0)) return true;
    if (typeof s.ipOuts === "number" && s.ab === undefined) return true;
    return false;
  };
  if (targetStats) {
    return checkStat(targetStats);
  }
  const s1 = rec.stats1 || rec.s1;
  const s2 = rec.stats2 || rec.s2;
  if (checkStat(s1)) return true;
  if (!(s1 && (s1.ab || 0) > 0) && checkStat(s2)) return true;
  return false;
}

function renderConvertedPitcherHistorySections() {
  const sec1Existing = document.getElementById("convertedPitcherHistorySection1");
  const sec2Existing = document.getElementById("convertedPitcherHistorySection2");
  const isConvBatter = Boolean(
    typeof player !== "undefined"
    && player
    && player.isPitcher === false
    && player.convertedFromPitcher === true
  );
  if (!isConvBatter) {
    if (sec1Existing) sec1Existing.style.display = "none";
    if (sec2Existing) sec2Existing.style.display = "none";
    return;
  }

  const hasPitStat = (s) => Boolean(
    s && typeof s === "object" && ((s.g || 0) > 0 || (s.gs || 0) > 0 || (s.ipOuts || 0) > 0)
  );
  const rawHist = Array.isArray(player.history) ? player.history : [];
  const pitHist = rawHist.filter(h => h && !h.isSeasonTotalRow && !h.tot && isPitcherHistoryRecord(h));
  const pitHist2 = pitHist.filter(h => hasPitStat(h.stats2));
  const pitCar1 = hasPitStat(player.pitcherCareer1BeforeConvert) ? player.pitcherCareer1BeforeConvert : null;
  const pitCar2 = hasPitStat(player.pitcherCareer2BeforeConvert) ? player.pitcherCareer2BeforeConvert : null;

  const sumPitStats = (list) => {
    const acc = typeof createStatObject === "function"
      ? createStatObject(true)
      : { g: 0, gs: 0, w: 0, l: 0, hld: 0, sv: 0, ipOuts: 0, h: 0, hr: 0, so: 0, bb: 0, hbp: 0, er: 0 };
    list.forEach(s => {
      if (!s || typeof s !== "object") return;
      Object.keys(acc).forEach(k => {
        if (typeof s[k] === "number") acc[k] += s[k];
      });
    });
    return acc;
  };

  const allTeams = {
    ...(typeof teamsData !== "undefined" ? teamsData : {}),
    ...(typeof mlbTeamsData !== "undefined" ? mlbTeamsData : {}),
    ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}),
    ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}),
    ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}),
    ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {})
  };
  const buildTeamBadge = (h) => {
    let tBg = h.teamName === "MLB" ? "#1a365d" : "#4a5568";
    for (const k in allTeams) {
      const tm = allTeams[k];
      if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) {
        tBg = tm.bg;
        break;
      }
    }
    const rankSuffix = (typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
    const csTag = renderContractStatusBadgeHtml(h, false);
    return `<span class="table-team" style="background:${tBg};">${escapeEventModalHtml(h.teamName || "-")}${rankSuffix}</span>${csTag}`;
  };

  // 1軍：転向前・投手時代セクション
  const tableTeam1 = document.getElementById("tableTeam1");
  if (tableTeam1 && (pitHist.length > 0 || pitCar1)) {
    let sec1 = sec1Existing;
    const wasOpen1 = Boolean(sec1 && sec1.querySelector("details")?.open);
    if (!sec1) {
      sec1 = document.createElement("div");
      sec1.id = "convertedPitcherHistorySection1";
      sec1.style.cssText = "margin-top:12px;";
      tableTeam1.appendChild(sec1);
    }
    const car1Disp = pitCar1 || sumPitStats(pitHist.map(h => h.stats1));
    const car1Rates = calcPitcherRates(car1Disp);
    const convAgeNote = (typeof player.convertAge === "number" && Number.isFinite(player.convertAge))
      ? `${player.convertAge}歳で野手転向`
      : "野手転向";
    const rowsHtml1 = pitHist.map(h => {
      const s = h.stats1 || {};
      const r = calcPitcherRates(s);
      const warTxt = typeof h.war === "number" && !Number.isNaN(h.war)
        ? h.war.toFixed(1)
        : (typeof h.pitWar === "number" && !Number.isNaN(h.pitWar) ? h.pitWar.toFixed(1) : "—");
      const salCell = formatSalaryCellWithContract(h.salary, Boolean(h.isMultiYear), Boolean(h.isContinuationStint));
      return `<tr class="history-row">
        <td>${h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.year ?? "-")}</td>
        <td>${h.age ?? "-"}</td>
        <td>${buildTeamBadge(h)}</td>
        <td class="money-text">${salCell}</td>
        <td>${s.g || 0}(${s.gs || 0})</td>
        <td>${s.w || 0}</td>
        <td>${s.l || 0}</td>
        <td>${s.hld || 0}</td>
        <td>${s.sv || 0}</td>
        <td>${formatInnings(s.ipOuts || 0)}</td>
        <td>${s.h || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.so || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.er || 0}</td>
        <td>${r.era}</td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${warTxt}</td>
        <td>${renderTitles(h.titles)}</td>
      </tr>`;
    }).join("");
    const pitWarTotal = pitHist.reduce((acc, h) => {
      const wv = typeof h.war === "number" && !Number.isNaN(h.war)
        ? h.war
        : (typeof h.pitWar === "number" && !Number.isNaN(h.pitWar) ? h.pitWar : null);
      return wv !== null ? acc + wv : acc;
    }, 0);
    const hasPitWarTotal = pitHist.some(h => (typeof h.war === "number" && !Number.isNaN(h.war)) || (typeof h.pitWar === "number" && !Number.isNaN(h.pitWar)));
    sec1.innerHTML = `
      <details${wasOpen1 ? " open" : ""} style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:8px 10px;">
        <summary style="cursor:pointer; font-size:12.5px; font-weight:800; color:#1e3a8a; user-select:none;">
          🔄 転向前・投手時代の1軍成績（${convAgeNote}｜通算 ${car1Disp.g || 0}登板(${car1Disp.gs || 0}先発) ${car1Disp.w || 0}勝${car1Disp.l || 0}敗 ${car1Disp.hld || 0}H ${car1Disp.sv || 0}S / ${formatInnings(car1Disp.ipOuts || 0)}回 / 防御率 ${car1Rates.era}）
        </summary>
        <div style="overflow-x:auto; margin-top:8px;">
          <table>
            <thead>
              <tr>
                <th>年度</th><th>年齢</th><th>球団</th><th>年俸</th><th>登板(先発)</th>
                <th>勝</th><th>敗</th><th>HLD</th><th>S</th><th>投球回</th>
                <th>被安</th><th>被本</th><th>奪三振</th><th>四死球</th><th>自責</th>
                <th>防御率</th><th>WHIP</th><th>奪三振率</th><th>WAR</th><th>タイトル</th>
              </tr>
            </thead>
            <tbody>${rowsHtml1}</tbody>
            <tbody>
              <tr class="career-row">
                <td colspan="4">転向前・投手1軍通算</td>
                <td>${car1Disp.g || 0}(${car1Disp.gs || 0})</td>
                <td>${car1Disp.w || 0}</td>
                <td>${car1Disp.l || 0}</td>
                <td>${car1Disp.hld || 0}</td>
                <td>${car1Disp.sv || 0}</td>
                <td>${formatInnings(car1Disp.ipOuts || 0)}</td>
                <td>${car1Disp.h || 0}</td>
                <td>${car1Disp.hr || 0}</td>
                <td>${car1Disp.so || 0}</td>
                <td>${(car1Disp.bb || 0) + (car1Disp.hbp || 0)}</td>
                <td>${car1Disp.er || 0}</td>
                <td>${car1Rates.era}</td>
                <td>${car1Rates.whip}</td>
                <td>${car1Rates.k9}</td>
                <td>${hasPitWarTotal ? pitWarTotal.toFixed(1) : "—"}</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    `;
    sec1.style.display = "block";
  } else if (sec1Existing) {
    sec1Existing.style.display = "none";
  }

  // 2軍：転向前・投手時代セクション
  const tableTeam2 = document.getElementById("tableTeam2");
  if (tableTeam2 && (pitHist2.length > 0 || pitCar2)) {
    let sec2 = sec2Existing;
    const wasOpen2 = Boolean(sec2 && sec2.querySelector("details")?.open);
    if (!sec2) {
      sec2 = document.createElement("div");
      sec2.id = "convertedPitcherHistorySection2";
      sec2.style.cssText = "margin-top:12px;";
      tableTeam2.appendChild(sec2);
    }
    const car2Disp = pitCar2 || sumPitStats(pitHist2.map(h => h.stats2));
    const car2Rates = calcPitcherRates(car2Disp);
    const rowsHtml2 = pitHist2.map(h => {
      const s = h.stats2 || {};
      const r = calcPitcherRates(s);
      return `<tr class="history-row">
        <td>${h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.year ?? "-")}</td>
        <td>${h.age ?? "-"}</td>
        <td>${buildTeamBadge(h)}</td>
        <td>${s.g || 0}試合</td>
        <td>${s.w || 0}</td>
        <td>${s.l || 0}</td>
        <td>${s.sv || 0}</td>
        <td>${formatInnings(s.ipOuts || 0)}</td>
        <td>${s.h || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.so || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.er || 0}</td>
        <td>${r.era}</td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${renderTitles(h.farmTitles)}</td>
      </tr>`;
    }).join("");
    sec2.innerHTML = `
      <details${wasOpen2 ? " open" : ""} style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:8px 10px;">
        <summary style="cursor:pointer; font-size:12.5px; font-weight:800; color:#1e3a8a; user-select:none;">
          🔄 転向前・投手時代の2軍成績（通算 ${car2Disp.g || 0}登板 ${car2Disp.w || 0}勝${car2Disp.l || 0}敗 ${car2Disp.sv || 0}S / ${formatInnings(car2Disp.ipOuts || 0)}回 / 防御率 ${car2Rates.era}）
        </summary>
        <div style="overflow-x:auto; margin-top:8px;">
          <table>
            <thead>
              <tr>
                <th>年度</th><th>年齢</th><th>球団</th><th>登板</th>
                <th>勝</th><th>敗</th><th>S</th><th>投球回</th>
                <th>被安</th><th>被本</th><th>奪三振</th><th>四死球</th><th>自責</th>
                <th>防御率</th><th>WHIP</th><th>奪三振率</th><th>タイトル</th>
              </tr>
            </thead>
            <tbody>${rowsHtml2}</tbody>
            <tbody>
              <tr class="career-row">
                <td colspan="3">転向前・投手2軍通算</td>
                <td>${car2Disp.g || 0}試合</td>
                <td>${car2Disp.w || 0}</td>
                <td>${car2Disp.l || 0}</td>
                <td>${car2Disp.sv || 0}</td>
                <td>${formatInnings(car2Disp.ipOuts || 0)}</td>
                <td>${car2Disp.h || 0}</td>
                <td>${car2Disp.hr || 0}</td>
                <td>${car2Disp.so || 0}</td>
                <td>${(car2Disp.bb || 0) + (car2Disp.hbp || 0)}</td>
                <td>${car2Disp.er || 0}</td>
                <td>${car2Rates.era}</td>
                <td>${car2Rates.whip}</td>
                <td>${car2Rates.k9}</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    `;
    sec2.style.display = "block";
  } else if (sec2Existing) {
    sec2Existing.style.display = "none";
  }
}

function updateUI() {
  if (typeof player === "undefined" || !player) return;
  if (typeof ensureIkuseiState === "function") ensureIkuseiState(player);
  syncProHeaderDetailsState();
  if (typeof updateSpecialModeTrackerBanner === "function") updateSpecialModeTrackerBanner();
  const yearLabelDisp = (player.leagueMode === "JP_INDIE" && (player.proYear || 0) === 0)
    ? `日本独立L ${player.indieYearsInRow || 1}年目`
    : ((player.leagueMode === "NPB_FARM_EXP" && (player.proYear || 0) === 0)
      ? `NPB2軍参入 ${player.farmExpYearsInRow || 1}年目`
      : `プロ${player.proYear}年目`);
  const playerNameEl = document.getElementById("playerName");
  if (playerNameEl) {
    playerNameEl.innerText = `${player.name || ""} (${yearLabelDisp} / ${player.age || 0}歳)`;
  }
  const posBadgeEl = document.getElementById("playerPosBadge");
  const posDispText = typeof formatPlayerPosWithSub === "function" ? formatPlayerPosWithSub(player) : (player.posName || "-");
  if (posBadgeEl) {
    posBadgeEl.innerText = player.isIkusei ? `🌱育成 / ${posDispText}` : posDispText;
    posBadgeEl.style.backgroundColor = player.isIkusei ? "#047857" : "";
    let twConvBadge = document.getElementById("playerTwoWayConvertBadge");
    const activeTwoWayNow = typeof isTwoWayActive === "function" && isTwoWayActive(player);
    const convertedFromPNow = player.convertedFromPitcher === true;
    if (activeTwoWayNow || convertedFromPNow) {
      if (!twConvBadge) {
        twConvBadge = document.createElement("span");
        twConvBadge.id = "playerTwoWayConvertBadge";
        posBadgeEl.insertAdjacentElement("afterend", twConvBadge);
      }
      twConvBadge.style.display = "inline-flex";
      twConvBadge.style.alignItems = "center";
      twConvBadge.style.padding = "2px 8px";
      twConvBadge.style.borderRadius = "999px";
      twConvBadge.style.fontSize = "11.5px";
      twConvBadge.style.fontWeight = "800";
      twConvBadge.style.whiteSpace = "nowrap";
      if (activeTwoWayNow) {
        twConvBadge.innerText = "⚡二刀流";
        twConvBadge.style.background = "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)";
        twConvBadge.style.color = "#ffffff";
        twConvBadge.style.border = "1px solid #b45309";
        twConvBadge.title = "二刀流（投手＋打者）として活動中";
      } else {
        const cAgeTxt = typeof player.convertAge === "number" && Number.isFinite(player.convertAge)
          ? `（${player.convertAge}歳転向）`
          : "";
        twConvBadge.innerText = `🔄元投手${cAgeTxt}`;
        twConvBadge.style.background = "#eff6ff";
        twConvBadge.style.color = "#1e40af";
        twConvBadge.style.border = "1px solid #93c5fd";
        twConvBadge.title = `投手から野手へ転向${cAgeTxt}`;
      }
    } else if (twConvBadge) {
      twConvBadge.style.display = "none";
    }

    // Ver 4.26: 逆輸入・世界ブランドバッジ（非日本選手は逆輸入ワープ可視化、全国籍でワールドスター表示）
    let wbBadge = document.getElementById("playerWorldBrandBadge");
    const wbInfoNow = typeof getWorldBrandInfo === "function" ? getWorldBrandInfo(player) : null;
    if (wbInfoNow && wbInfoNow.tier > 0) {
      if (!wbBadge) {
        wbBadge = document.createElement("span");
        wbBadge.id = "playerWorldBrandBadge";
        const anchorEl = (twConvBadge && twConvBadge.style.display !== "none") ? twConvBadge : posBadgeEl;
        anchorEl.insertAdjacentElement("afterend", wbBadge);
      }
      wbBadge.style.display = "inline-flex";
      wbBadge.style.alignItems = "center";
      wbBadge.style.padding = "2px 8px";
      wbBadge.style.marginLeft = "4px";
      wbBadge.style.borderRadius = "999px";
      wbBadge.style.fontSize = "11.5px";
      wbBadge.style.fontWeight = "800";
      wbBadge.style.whiteSpace = "nowrap";
      wbBadge.style.background = wbInfoNow.bg || "#e0f2fe";
      wbBadge.style.color = wbInfoNow.color || "#075985";
      wbBadge.style.border = `1px solid ${wbInfoNow.border || "#38bdf8"}`;
      wbBadge.innerText = wbInfoNow.badgeText;
      wbBadge.title = wbInfoNow.tooltip || "";
    } else if (wbBadge) {
      wbBadge.style.display = "none";
    }
  }
  const showDraftLbl = player.leagueMode === "NPB" && player.draftRank;
  const draftLabel = (player.draftRank === "IKUSEI" && player.leagueMode === "NPB")
    ? `育成ドラフト / 背番号${player.uniformNumber} / `
    : (showDraftLbl ? `ドラフト${player.draftRank}位 / 背番号${player.uniformNumber} / ` : `背番号${player.uniformNumber} / `);
  const pitchLabel = player.isPitcher ? ` / 決め球: ${getSignaturePitch(player)}` : "";
  const platoonLabel = (!player.isPitcher && player.platoonProfile && player.platoonProfile.type && player.platoonProfile.type !== "BALANCED")
    ? ` / 相性: ${player.platoonProfile.label}`
    : "";
  const handFormLabel = formatPlayerThrowsBats(player);
  const typeLabelEl = document.getElementById("playerTypeLabel");
  if (typeLabelEl) {
    typeLabelEl.innerText = `${draftLabel}${handFormLabel} / タイプ: ${player.type || "-"}${platoonLabel}${pitchLabel}`;
  }
  const seasonGames = typeof getSeasonGames === "function" ? getSeasonGames() : 143;
  const playedG = (player.current1 && player.current1.teamG) || 0;
  const pct = seasonGames > 0 ? Math.min(100, Math.round((playedG / seasonGames) * 100)) : 0;
  const seasonProgEl = document.getElementById("seasonProgress");
  if (seasonProgEl) {
    seasonProgEl.innerText = `チーム試合消化: ${playedG} / ${seasonGames}試合`;
  }
  const progPctEl = document.getElementById("seasonProgressPct");
  if (progPctEl) progPctEl.innerText = `${pct}%`;
  const progFill = document.getElementById("seasonProgressFill");
  if (progFill) {
    progFill.style.width = `${pct}%`;
  }
  const playMonthBtn = document.getElementById("playMonthBtn");
  const mobilePlayMonthBtn = document.getElementById("mobilePlayMonthBtn");
  updateNextActionTicker();
  const mGames = player.leagueMode === "MLB" ? 27 : (player.leagueMode === "CPBL" ? 20 : (player.leagueMode === "JP_INDIE" ? 12 : (player.leagueMode === "NPB_FARM_EXP" ? 22 : 24)));
  if (playMonthBtn) {
    playMonthBtn.innerText = `▶ 1ヶ月（約${mGames}試合）進める`;
  }
  if (mobilePlayMonthBtn) {
    mobilePlayMonthBtn.innerText = `▶ 1ヶ月(${mGames}試)`;
  }
  const canRetireNow = typeof canVoluntarilyRetireNow === "function" ? canVoluntarilyRetireNow() : false;
  const isRetireReserved = Boolean(player && player.retireAtSeasonEnd);
  const rBtn = document.getElementById("retireBtn");
  if (rBtn) {
    rBtn.disabled = !canRetireNow;
    rBtn.style.opacity = canRetireNow ? "" : "0.45";
    rBtn.style.cursor = canRetireNow ? "" : "not-allowed";
    rBtn.classList.toggle("is-retire-reserved", isRetireReserved);
    rBtn.innerText = isRetireReserved ? "引退表明済" : "現役引退";
    rBtn.title = canRetireNow
      ? (isRetireReserved ? "今季限りでの引退を表明済み（クリックで撤回可）" : "現役を引退する（シーズン中はシーズン終了時に引退）")
      : "現在は引退手続きできません";
  }

  const quickBar = document.getElementById("quickSeasonStatsBar");
  if (quickBar) {
    const c1q = player.current1 || {};
    const c2q = player.current2 || {};
    const useMain = (c1q.g || 0) > 0;
    const sq = useMain ? c1q : c2q;
    let isFarmRoleQuick = false;
    if (player.leagueMode !== "MLB" && (c1q.g || 0) === 0 && !player.isIkusei) {
      const qRole = player.isPitcher
        ? (typeof getPitcherRoleInfo === "function" ? getPitcherRoleInfo(c1q, player.posName, player.leagueMode === "MLB", true) : null)
        : (typeof getRoleInfo === "function" ? getRoleInfo(0, 0, 0, 0, false, c1q, "", { posName: player.posName, age: player.age, ovr: getPlayerOvr(player), isCurrent: true }) : null);
      if (qRole && qRole.name === "2軍調整") isFarmRoleQuick = true;
    }
    const isMinorOrIkusei = (player.leagueMode !== "MLB" && (player.isIkusei || isFarmRoleQuick || player.leagueMode === "NPB_FARM_EXP")) || (player.leagueMode === "MLB" && player.mlbRosterStatus === "MINORS");
    const stageTag = (sq.g || 0) === 0
      ? (isMinorOrIkusei
          ? (player.leagueMode === "MLB" ? `今季${typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "マイナー"}` : "今季2軍")
          : (player.leagueMode === "MLB" ? "今季MLB" : "今季1軍"))
      : (useMain
          ? (player.leagueMode === "MLB" ? "今季MLB" : "今季1軍")
          : (player.leagueMode === "MLB" ? `今季${typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "マイナー"}` : "今季2軍"));
    let seasonHtml = "";
    if ((sq.g || 0) === 0) {
      seasonHtml = `<span class="qs-tag">${stageTag}</span> <span class="qs-muted">開幕待機中</span>`;
    } else if (player.isPitcher) {
      const prq = calcPitcherRates(sq);
      seasonHtml = `<span class="qs-tag">${stageTag}</span> <b>${sq.g}登板</b> ｜ <b>${sq.w || 0}勝${sq.l || 0}敗</b> ${sq.hld || 0}H ${sq.sv || 0}S ｜ 防御率 <b>${prq.era}</b> ｜ ${formatInnings(sq.ipOuts || 0)}回 ｜ ${sq.so || 0}K`;
    } else {
      const rq = calcRates(sq);
      seasonHtml = `<span class="qs-tag">${stageTag}</span> <b>${sq.g}試合</b> ｜ 打率 <b>${rq.avg}</b> ｜ <b>${sq.hr || 0}本</b> ｜ <b>${sq.rbi || 0}打点</b> ｜ ${sq.sb || 0}盗 ｜ OPS <b>${rq.ops}</b>`;
    }
    const car1 = player.career1 || {};
    let careerHtml = "";
    if (player.isPitcher) {
      const carPr = calcPitcherRates(car1);
      careerHtml = `<span class="qs-tag qs-tag-career">通算</span> <b>${car1.w || 0}勝${car1.l || 0}敗</b> ${car1.sv || 0}S ｜ <b>${car1.so || 0}奪三振</b> ｜ 防 <b>${carPr.era}</b>`;
    } else {
      careerHtml = `<span class="qs-tag qs-tag-career">通算</span> <b>${car1.h || 0}安打</b> ｜ <b>${car1.hr || 0}本</b> ｜ <b>${car1.rbi || 0}打点</b>`;
    }
    quickBar.innerHTML = `<div class="qs-season">${seasonHtml}</div><div class="qs-career">${careerHtml}</div>`;
  }
  
  const tInfo = (typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey) : null) || { name: "-", bg: "#334155" };
  const tBadge = document.getElementById("playerTeamBadge");
  if (tBadge) {
    tBadge.innerText = tInfo.name;
    tBadge.style.backgroundColor = tInfo.bg;
  }
  const tIdentityBadge = document.getElementById("playerTeamIdentityBadge");
  if (tIdentityBadge) {
    if (player.leagueMode === "NPB" && typeof getTeamIdentityProfile === "function") {
      const tProfUi = getTeamIdentityProfile(player.teamKey);
      const shortIdentity = (tProfUi.identity || "").split("・")[0];
      tIdentityBadge.style.display = "inline-flex";
      tIdentityBadge.innerText = `🎨 ${shortIdentity} ▸`;
      tIdentityBadge.title = `${tInfo.name}｜${tProfUi.identity}（${tProfUi.needNote}）※クリックで球団カラー・順位表を表示`;
    } else if (player.leagueMode === "MLB" && typeof getMlbTeamProfile === "function") {
      const mlbProfUi = getMlbTeamProfile(player.teamKey, player);
      tIdentityBadge.style.display = "inline-flex";
      tIdentityBadge.innerText = `${mlbProfUi.phaseIcon} ${mlbProfUi.phaseShort}・${mlbProfUi.marketLabel} ▸`;
      tIdentityBadge.title = `${tInfo.name}｜フェーズ: ${mlbProfUi.phaseLabel} / 資金力: ${mlbProfUi.marketLabel}（クリックでMLB順位表・30球団カラーを表示）`;
    } else if (player.leagueMode === "MLB" || player.leagueMode === "KBO" || player.leagueMode === "CPBL") {
      tIdentityBadge.style.display = "inline-flex";
      tIdentityBadge.innerText = `🎨 ${player.leagueMode}球団カラー ▸`;
      tIdentityBadge.title = `${tInfo.name}｜クリックで${player.leagueMode}球団カラー・順位表を表示`;
    } else {
      tIdentityBadge.style.display = "none";
    }
  }
  const accentBar = document.getElementById("teamAccentBar");
  if (accentBar && tInfo.bg) {
    accentBar.style.background = `linear-gradient(90deg, ${tInfo.bg} 0%, #2563eb 100%)`;
  }

  const mTrust = Math.round(player.managerTrust ?? 50);
  const fSupp = Math.round(player.fanSupport ?? 50);
  const rankBadgeEl = document.getElementById("playerRankBadge");
  if (rankBadgeEl && typeof getPlayerRankInfo === "function") {
    const rInfo = getPlayerRankInfo(player);
    const faRankInfo = typeof getPlayerFARankInfo === "function" ? getPlayerFARankInfo(player) : null;
    rankBadgeEl.innerText = `球界格: ${rInfo.tier} (${rInfo.meta.title})`;
    rankBadgeEl.style.background = rInfo.meta.bg;
    rankBadgeEl.title = `球界内評価スコア: ${rInfo.score}/100` + (faRankInfo ? ` | NPB FAランク: ${faRankInfo.faRank} (${faRankInfo.compText})` : "");
  }
  const roleBadgeEl = document.getElementById("roleStatusBadge");
  if (roleBadgeEl && typeof getCurrentProjectedRole === "function") {
    const projRole = getCurrentProjectedRole();
    const lineupSuffix = (!player.isPitcher && typeof getBatterLineupContext === "function")
      ? ` / 仮想打順: ${getBatterLineupContext().label}`
      : "";
    roleBadgeEl.innerText = `序列: ${projRole.name}${lineupSuffix}`;
    roleBadgeEl.style.backgroundColor = projRole.cls === "role-ace" ? "#d69e2e"
      : (projRole.cls === "role-main" ? "#2b6cb0"
      : (projRole.cls === "role-reg" ? "#0d9488"
      : (projRole.cls === "role-plat" ? "#dd6b20"
      : (projRole.cls === "role-farm" ? "#64748b" : "#4a5568"))));
    if (player.isPitcher && (player.pitcherRole === "RP" || player.pitcherRole === "CP") && typeof getBullpenTier === "function") {
      const bpTierNow = getBullpenTier(false);
      const bpLabels = { CLOSER: "守護神（抑え）", SETUP: "勝ちパターン（セットアッパー）", MIDDLE: "接戦・中継ぎ", MOPUP: "敗戦処理・ビハインド" };
      roleBadgeEl.title = `現在のブルペン起用序列: ${bpLabels[bpTierNow] || bpTierNow}（敗戦処理 → 接戦・中継ぎ → 勝ちパターン → 抑え）`;
    } else {
      roleBadgeEl.title = "現在のチーム内起用序列";
    }
  }
  const rivalBadgeEl = document.getElementById("rivalBadge");
  if (rivalBadgeEl && typeof getRivalLabel === "function") {
    const isMLBMode = player.leagueMode === "MLB";
    const rVal = Math.round(player.rivalRating || (isMLBMode ? 68 : 54));
    rivalBadgeEl.innerText = `⚔️ ${getRivalLabel(rVal, isMLBMode)}`;
    const highR = isMLBMode ? 72 : 64;
    const lowR = isMLBMode ? 66 : 51;
    rivalBadgeEl.style.backgroundColor = "#ffffff";
    rivalBadgeEl.style.color = rVal >= highR ? "#b91c1c" : (rVal <= lowR ? "#0f766e" : "#334155");
    rivalBadgeEl.style.borderColor = rVal >= highR ? "#fca5a5" : (rVal <= lowR ? "#99f6e4" : "#cbd5e1");
  }
  const mBadge = document.getElementById("managerTrustBadge");
  const mStyleBadge = document.getElementById("managerStyleBadge");
  const fBadge = document.getElementById("fanSupportBadge");
  
  if (mBadge) {
    mBadge.innerText = `🤝 信頼 ${mTrust}`;
    mBadge.style.backgroundColor = "#ffffff";
    mBadge.style.color = mTrust >= 75 ? "#15803d" : (mTrust <= 30 ? "#b91c1c" : "#334155");
    mBadge.style.borderColor = mTrust >= 75 ? "#86efac" : (mTrust <= 30 ? "#fca5a5" : "#cbd5e1");
  }

  if (mStyleBadge) {
    const sKey = player.managerStyle || "BALANCED";
    const sInfo = (typeof managerStyleData !== "undefined" && managerStyleData[sKey])
      ? managerStyleData[sKey]
      : { label: "⚖️ バランス型", shortLabel: "⚖️バランス", color: "#334155", borderColor: "#cbd5e1", desc: "" };
    const tenureYr = player.managerTenure || 1;
    mStyleBadge.innerText = `監督: ${sInfo.shortLabel}`;
    mStyleBadge.title = `${sInfo.label}（在任${tenureYr}年目）${sInfo.desc ? "｜" + sInfo.desc : ""}`;
    mStyleBadge.style.backgroundColor = "#ffffff";
    mStyleBadge.style.color = sInfo.color || "#334155";
    mStyleBadge.style.borderColor = sInfo.borderColor || "#cbd5e1";
  }
  
  if (fBadge) {
    fBadge.innerText = `📣 支持 ${fSupp}`;
    fBadge.style.backgroundColor = "#ffffff";
    fBadge.style.color = fSupp >= 75 ? "#15803d" : (fSupp <= 30 ? "#b91c1c" : "#334155");
    fBadge.style.borderColor = fSupp >= 75 ? "#86efac" : (fSupp <= 30 ? "#fca5a5" : "#cbd5e1");
  }

  const faBadge = document.getElementById("faBadge");
  const faMiniBar = document.getElementById("faMiniBar");
  const faMiniFill = document.getElementById("faMiniFill");
  let faPct = null;
  if (faBadge) {
    faBadge.style.background = "transparent";
  }
  const multiYearSuffix = player.isMultiYearContract
    ? ((player.contractYearsLeft || 0) >= 2
      ? ` [複数年 残${player.contractYearsLeft}年]`
      : ((player.contractYearsLeft || 0) === 1 ? " [複数年 最終年]" : ""))
    : "";
  if (faBadge) {
    if (player.leagueMode === "MLB") {
      const srvY = typeof getMlbServiceYears === "function" ? getMlbServiceYears(player) : 0;
      const totalSrvDays = typeof player.mlbServiceDays === "number" ? player.mlbServiceDays : srvY * 172;
      faPct = player.mlbIsVeteranFA ? 100 : Math.min(100, Math.round((totalSrvDays / (6 * 172)) * 100));
      const mLvlFa = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : (player.mlbMinorLevel || "3A");
      const ilStateFa = player.mlbIlStatus;
      const isMajorActive = player.mlbRosterStatus === "MAJOR" || player.mlbRosterStatus === "MAJORS";
      const in40Short = ilStateFa !== "60_DAY" && (isMajorActive || (player.mlbHasReached40Man && player.mlbContractType !== "MINOR_INVITE"));
      let roster40StatusTxt = `非40人枠（${mLvlFa}マイナー）`;
      if (ilStateFa === "60_DAY") {
        roster40StatusTxt = "60日IL（40人枠外）";
      } else if (ilStateFa === "15_DAY") {
        roster40StatusTxt = "40人枠（15日IL）";
      } else if (isMajorActive) {
        roster40StatusTxt = "40人枠（メジャー26人枠）";
      } else if (in40Short) {
        roster40StatusTxt = `40人枠（${mLvlFa}待機）`;
      }
      const contractTagFa = player.mlbContractType === "SPLIT_CONTRACT" ? "｜スプリット" : "";
      faBadge.innerText = `🇺🇸 MLB ${roster40StatusTxt}${contractTagFa}${multiYearSuffix}`;
      faBadge.title = `MLB ${player.mlbYearsCount || 1}年目｜${roster40StatusTxt}${contractTagFa}${multiYearSuffix}`;
      faBadge.style.color = ilStateFa ? "#b45309" : (player.mlbRosterStatus === "MINORS" && !in40Short ? "#475569" : "#1e3a8a");
    } else if (player.leagueMode === "KBO") {
      const isForeignKbo = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "KBO") : true;
      if (player.isIkusei) {
        const ikYrsKbo = Math.max(1, Number(player.ikuseiYears) || 1);
        const totalIkYrsKbo = Math.max(ikYrsKbo, Number(player.totalIkuseiYears) || ikYrsKbo);
        faBadge.innerText = `🇰🇷 育成枠（${ikYrsKbo}年目/通算${totalIkYrsKbo}年） ｜ 支配下昇格でFA年数加算${multiYearSuffix}`;
      } else if (isForeignKbo) {
        const kboSlotLbl = player.kboSlotType === "FOREIGN" ? "外国人枠" : "アジア枠";
        const kboCapTxt = typeof getKboSalaryCap === "function" ? `(上限${formatMoney(getKboSalaryCap(player))})` : "";
        faBadge.innerText = `🇰🇷 ${kboSlotLbl}${kboCapTxt} ｜ オフ自由契約でNPB/他L移籍可${multiYearSuffix}`;
      } else {
        const hcK = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "KR";
        const milSt = player.militaryStatus || "PENDING";
        const milTag = hcK === "KR"
          ? (milSt === "EXEMPT"
            ? " ｜ 🏅 兵役特例（免除）"
            : (milSt === "COMPLETED" || milSt === "SERVED"
              ? " ｜ ✅ 兵役満了"
              : (milSt === "SANGMU"
                ? ` ｜ 🎖️ 尚武服務中（除隊まで残${player.krMilitaryYearsLeft || 1}年）`
                : (milSt === "ACTIVE_DUTY" ? " ｜ 🪖 現役兵服務中" : " ｜ 🪖 兵役未了（27歳までに入隊義務）"))))
          : "";
        const kboYrs = player.kboYearsCount || 1;
        const kboFaSt = typeof getAsianFaStatus === "function"
          ? getAsianFaStatus(player, typeof amateur !== "undefined" ? amateur : null, "KBO")
          : { isReacquireMode: false, reqYears: (typeof isFourYearCollegeGradPlayer === "function" ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null) : Boolean(player.isFourYearCollegeGrad)) ? 7 : 8, remainYears: 1, isEligible: false, pct: 0 };
        faPct = kboFaSt.pct;
        const kboFaTxt = kboFaSt.isEligible
          ? "国内FA取得"
          : (kboFaSt.isReacquireMode ? `FA再取得: 残${kboFaSt.remainYears}年` : `国内FA: 残${kboFaSt.remainYears}年`);
        const isKrMilPending = hcK === "KR" && milSt === "PENDING";
        const isKrMilServing = hcK === "KR" && (milSt === "SANGMU" || milSt === "ACTIVE_DUTY");
        let kboPostTxt = "";
        if (kboYrs >= 7) {
          if (isKrMilPending) {
            kboPostTxt = "ポスティング: 兵役後可（7年満了済）";
          } else if (isKrMilServing) {
            kboPostTxt = "ポスティング: 服務完了後可（7年満了済）";
          } else {
            kboPostTxt = "ポスティング可";
          }
        } else {
          const remPostYrs = Math.max(1, 7 - kboYrs);
          kboPostTxt = isKrMilServing
            ? `ポスティング: 残${remPostYrs}年（服務完了後可）`
            : `ポスティング: 残${remPostYrs}年`;
        }
        faBadge.innerText = `🇰🇷 ローカル枠 ｜ ${kboFaTxt} / ${kboPostTxt}${milTag}${multiYearSuffix}`;
      }
      faBadge.style.color = "#0f766e";
    } else if (player.leagueMode === "CPBL") {
      const isForeignCpbl = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "CPBL") : true;
      const ikYrsCpbl = Math.max(1, Number(player.ikuseiYears) || 1);
      const totalIkYrsCpbl = Math.max(ikYrsCpbl, Number(player.totalIkuseiYears) || ikYrsCpbl);
      if (player.isIkusei && isForeignCpbl) {
        faBadge.innerText = `🇹🇼 育成洋將（${ikYrsCpbl}年目/通算${totalIkYrsCpbl}年） ｜ 831大限まで2軍調整${multiYearSuffix}`;
      } else if (player.isIkusei) {
        faBadge.innerText = `🇹🇼 自主培訓（${ikYrsCpbl}年目/通算${totalIkYrsCpbl}年） ｜ 支配下昇格で年数加算${multiYearSuffix}`;
      } else if (isForeignCpbl) {
        const remLoree = Math.max(1, 9 - (player.cpblImportYears || 0));
        faPct = Math.min(100, Math.round(((player.cpblImportYears || 0) / 9) * 100));
        faBadge.innerText = `🇹🇼 外国人枠(831大限対象) ｜ オフ自由契約で移籍可（羅力條款まで残${remLoree}年）${multiYearSuffix}`;
      } else if (player.hasCpblDomesticForeignExempt) {
        faPct = 100;
        faBadge.innerText = `🇹🇼 羅力條款(本土洋將) ｜ 外国人枠免除・国内FA対象${multiYearSuffix}`;
      } else {
        const cpblYrs = player.cpblServiceYears || 0;
        const cpblFaSt = typeof getAsianFaStatus === "function"
          ? getAsianFaStatus(player, typeof amateur !== "undefined" ? amateur : null, "CPBL")
          : { isReacquireMode: false, reqYears: (typeof isFourYearCollegeGradPlayer === "function" ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null) : Boolean(player.isFourYearCollegeGrad)) ? 8 : 9, remainYears: 1, isEligible: false, pct: 0 };
        faPct = cpblFaSt.pct;
        const cpblFaTxt = cpblFaSt.isEligible
          ? "国内FA取得"
          : (cpblFaSt.isReacquireMode ? `FA再取得: 残${cpblFaSt.remainYears}年` : `国内FA: 残${cpblFaSt.remainYears}年`);
        const kaigaiTag = cpblYrs >= 3 ? "旅外資格済" : `旅外資格: 残${Math.max(1, 3 - cpblYrs)}年`;
        const twMilTag = player.twMilitaryDone ? "" : " / 兵役未";
        faBadge.innerText = `🇹🇼 ローカル枠 ｜ ${kaigaiTag} / ${cpblFaTxt}${twMilTag}${multiYearSuffix}`;
      }
      faBadge.style.color = "#b45309";
    } else if (player.leagueMode === "NPB" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB")) {
      const pctByYears = ((player.npbImportYears || 0) / 8) * 100;
      const pctByDays = ((player.faTotalDays || 0) / 1160) * 100;
      faPct = Math.min(100, Math.round(Math.max(pctByYears, pctByDays)));
      const cuLockTag = (player.cuGovDispatch && !player.cuDefected) ? " ｜ 🇨🇺 公式派遣(MLBロック)" : "";
      faBadge.innerText = `🌏 外国人枠(${player.isIkusei ? "育成" : "支配下"}) ｜ オフ自由契約で他球団・海外移籍可${cuLockTag}${multiYearSuffix}`;
      faBadge.style.color = "#b45309";
    } else if (player.leagueMode === "NPB_FARM_EXP") {
      faBadge.innerText = `⚾ NPB2軍参入球団（130試合制）｜ オフにNPBドラフト/支配下・海外移籍挑戦`;
      faBadge.style.color = "#c2410c";
      faPct = null;
    } else if (player.leagueMode === "JP_INDIE") {
      faBadge.innerText = `🔥 日本独立リーグ（${player.isIndieTrainee ? "練習生" : "選手契約"}）｜ 秋のNPBドラフト指名を目指す`;
      faBadge.style.color = "#b45309";
      faPct = null;
    } else if (player.hasDomesticFA || player.faTotalDays >= player.faRequirementDays) {
      faPct = 100;
      const faRankInfo = typeof getPlayerFARankInfo === "function" ? getPlayerFARankInfo(player) : null;
      const rankTag = faRankInfo ? ` [${faRankInfo.faRank}]` : "";
      faBadge.innerText = `🇯🇵 ローカル枠 ｜ ⭐ 国内FA権 取得済${rankTag}${multiYearSuffix}`;
      if (faRankInfo && faRankInfo.compText) {
        faBadge.title = faRankInfo.compText;
      }
      faBadge.style.color = "#b45309";
    } else {
      const reqDays = Math.max(1, player.faRequirementDays || 1160);
      faPct = Math.min(100, Math.round(((player.faTotalDays || 0) / reqDays) * 100));
      const remainDays = (player.faRequirementDays || 1160) - (player.faTotalDays || 0);
      const remainYears = Math.floor(remainDays / 145);
      const remainDaysInYear = remainDays % 145;
      const nextFaLabel = player.faRequirementDays === 580 ? "FA再取得" : "国内FA";
      faBadge.innerText = `🇯🇵 ローカル枠 ｜ ${nextFaLabel}: 残${remainYears}年${remainDaysInYear}日${multiYearSuffix}`;
      faBadge.style.color = "#0f766e";
    }
  }
  if (faMiniBar && faMiniFill) {
    if (faPct === null) {
      faMiniBar.style.display = "none";
    } else {
      faMiniBar.style.display = "block";
      faMiniFill.style.width = `${faPct}%`;
    }
  }

  const overseasBadge = document.getElementById("overseasFaBadge");
  const ovMiniBar = document.getElementById("overseasFaMiniBar");
  const ovMiniFill = document.getElementById("overseasFaMiniFill");
  if (overseasBadge) {
    let ovPct = null;
    overseasBadge.style.background = "transparent";
    const statKeysForMlb = getStatKeys(Boolean(player.isPitcher));
    const avgMlbStat = statKeysForMlb.reduce((acc, k) => acc + (player.stats[k] || 0), 0) / statKeysForMlb.length;
    let mlbScore = avgMlbStat;

    const c1 = player.current1 || {};
    const hist = Array.isArray(player.history) ? player.history : [];
    const lastHist = hist.length > 0 ? hist[hist.length - 1] : null;
    const isP = Boolean(player.isPitcher);
    const hasCurSample = isP
      ? ((c1.ipOuts || 0) >= 60 || (c1.g || 0) >= 15)
      : ((c1.ab || 0) >= 80 || (c1.g || 0) >= 25);
    const refStats = hasCurSample ? c1 : (lastHist ? lastHist.stats1 : null);

    if (refStats) {
      if (isP) {
        const refIpOuts = refStats.ipOuts || 0;
        const refG = refStats.g || 0;
        const refEra = parseFloat(calcPitcherRates(refStats).era);
        if (!hasCurSample && refIpOuts < 150 && refG < 20) {
          mlbScore -= 6;
        } else if (!isNaN(refEra)) {
          if (refEra <= 2.20) mlbScore += 8;
          else if (refEra <= 2.90) mlbScore += 4;
          else if (refEra >= 4.60) mlbScore -= 10;
          else if (refEra >= 3.80) mlbScore -= 5;
        }
      } else {
        const refG = refStats.g || 0;
        const refOps = parseFloat(calcRates(refStats).ops) || 0;
        if (!hasCurSample && refG < 45) {
          mlbScore -= 6;
        } else if ((refStats.ab || 0) >= 40) {
          if (refOps >= 0.900) mlbScore += 8;
          else if (refOps >= 0.820) mlbScore += 4;
          else if (refOps < 0.650) mlbScore -= 10;
          else if (refOps < 0.720) mlbScore -= 5;
        }
      }
    }
    if (player.isIkusei) mlbScore -= 15;
    if ((player.age || 18) >= 34) mlbScore -= ((player.age - 33) * 2);

    const mlbAtt = typeof getMlbAttentionProfile === "function" ? getMlbAttentionProfile(player) : null;
    if (mlbAtt) mlbScore = mlbAtt.score;
    const mlbInterestLabel = mlbAtt ? mlbAtt.tier : (mlbScore >= 76 ? "特" : (mlbScore >= 66 ? "高" : (mlbScore >= 55 ? "中" : "低")));
    if (player.leagueMode === "MLB") {
      const ilState = player.mlbIlStatus;
      const isMajorUi = player.mlbRosterStatus === "MAJOR" || player.mlbRosterStatus === "MAJORS";
      const srvDays = typeof player.mlbServiceDays === "number"
        ? player.mlbServiceDays
        : Math.max(0, ((player.mlbYearsCount || 1) - 1) * 172);
      ovPct = player.mlbIsVeteranFA ? 100 : Math.min(100, Math.round((srvDays / (6 * 172)) * 100));
      const srvY = Math.floor(srvDays / 172);
      const srvD = srvDays % 172;
      const stFormatted = `${srvY}.${String(srvD).padStart(3, "0")}年`;
      const isSup2Ui = Boolean(player.isMlbSuperTwo);
      let stPhaseLabel = "";
      if (srvDays >= 1032 || player.mlbIsVeteranFA) {
        stPhaseLabel = "（FA資格）";
      } else if (srvY >= 3 || isSup2Ui) {
        const arbYrUi = isSup2Ui ? Math.min(4, Math.max(1, srvY - 1)) : Math.min(3, Math.max(1, srvY - 2));
        stPhaseLabel = isSup2Ui && srvY < 3 ? "（Super 2）" : `（調停${arbYrUi}年目）`;
      } else if (player.mlbRosterStatus === "MINORS") {
        const remMfaOv = Math.max(0, 7 - (player.mlbYearsCount || 1));
        stPhaseLabel = remMfaOv === 0 ? "（マイナーFA可）" : `（マイナーFA残${remMfaOv}年）`;
      } else {
        stPhaseLabel = "（調停前）";
      }
      const vetoInfo = typeof hasMlbTradeVetoRight === "function" ? hasMlbTradeVetoRight(player) : { canVeto: false };
      const vetoTag = vetoInfo.canVeto ? (srvY >= 10 ? "｜🛡️10-5" : "｜🛡️NTC") : "";
      const qoTag = player.hasReceivedMlbQO ? "｜📜QO済" : "";
      const optsLeft = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : 3);
      const optUsedUi = Boolean(player._mlbOptionUsedThisSeason || player.mlbOptionUsedThisYear);
      const optDemUi = player._mlbOptionDemotionsThisSeason || 0;
      const hasConsentRight = typeof hasMlbMinorDemotionConsentRight === "function" ? hasMlbMinorDemotionConsentRight(player) : srvDays >= 860;
      const hasRefusalRight = hasConsentRight || player.mlbContractType === "MAJOR_GUARANTEED";
      const in40Man = ilState !== "60_DAY" && (isMajorUi || (player.mlbHasReached40Man && player.mlbContractType !== "MINOR_INVITE"));
      let optTag = "";
      let optTitleDetail = "";
      if (in40Man) {
        optTitleDetail = `｜残Opt ${optsLeft}回（${optUsedUi ? "今季使用済" : "未使用"}・今季降格${optDemUi}/5回）`;
        if (hasConsentRight) optTag = "｜🛡️降格拒否権";
        else if (player.mlbContractType === "MAJOR_GUARANTEED") optTag = "｜降格不可";
        else if (optsLeft <= 0 && !optUsedUi) optTag = "｜⚠️Opt切れ(要DFA)";
        else optTag = `｜Opt残${optsLeft}回`;
      }
      overseasBadge.innerText = `ST ${stFormatted}${stPhaseLabel}${optTag}${qoTag}${vetoTag}`;
      overseasBadge.title = `MLB ${player.mlbYearsCount || 1}年目｜ST ${stFormatted}${stPhaseLabel}${optTitleDetail}${qoTag}${vetoTag}`;
      overseasBadge.style.color = (in40Man && optsLeft <= 0 && !hasRefusalRight)
        ? "#b91c1c"
        : (ilState ? "#b45309" : (player.mlbRosterStatus === "MINORS" ? "#475569" : "#1e3a8a"));
    } else if (player.leagueMode === "NPB" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB")) {
      const remExYears = Math.max(0, 8 - (player.npbImportYears || 0));
      const remExDays = Math.max(0, 1160 - (player.faTotalDays || 0));
      const remExOv = Math.min(remExYears, Math.ceil(remExDays / 145));
      const remExOvLabel = remExOv <= 0
        ? "今季オフに日本人枠移行可"
        : `日本人枠移行まで残${remExOv}年（FA日数あと${remExDays}日）`;
      overseasBadge.innerText = player.isIkusei ? "" : `${remExOvLabel} ｜ MLB注目: ${mlbInterestLabel}`;
      overseasBadge.style.color = "#1e40af";
    } else if (player.leagueMode === "JP_INDIE") {
      overseasBadge.innerText = "🇯🇵 独立L挑戦中（秋のNPBドラフト待ち）";
      overseasBadge.style.color = "#b45309";
    } else if (player.leagueMode === "NPB_FARM_EXP") {
      overseasBadge.innerText = player.farmExpOriginType === "PRO_RETURN"
        ? "⚾ NPB2軍参入球団（支配下・他L復帰挑戦）"
        : "⚾ NPB2軍参入球団（秋のNPBドラフト待ち）";
      overseasBadge.style.color = "#c2410c";
    } else if (player.leagueMode === "KBO" || player.leagueMode === "CPBL") {
      overseasBadge.innerText = player.isIkusei ? "" : `MLB注目: ${mlbInterestLabel}`;
      overseasBadge.style.color = "#1e40af";
    } else if (player.hasPlayedMLB) {
      overseasBadge.innerText = player.isIkusei ? "MLB経験有" : `MLB経験有 ｜ MLB注目: ${mlbInterestLabel}`;
      overseasBadge.style.color = "#475569";
    } else {
      const _eraFaBadge = typeof getEraFaRules === "function" ? getEraFaRules(player) : null;
      const ovReqDays = (_eraFaBadge && _eraFaBadge.hasFA) ? _eraFaBadge.overseasReqDays : (player.faRequirementDays === 580 ? 580 : 1305);
      const ovDays = typeof getOverseasFaDays === "function" ? getOverseasFaDays() : (player.overseasFaDays ?? player.faTotalDays ?? 0);
      const _faKindLabel = (_eraFaBadge && _eraFaBadge.isUnifiedFaEra) ? `FA権(${Math.round(ovReqDays / 145)}年統一制)` : "海外FA";
      ovPct = Math.min(100, Math.round((ovDays / ovReqDays) * 100));
      if (_eraFaBadge && !_eraFaBadge.hasFA) {
        overseasBadge.innerText = `FA制度導入前（〜1992年）｜ MLB注目: ${mlbInterestLabel}`;
        overseasBadge.style.color = "#64748b";
      } else if (ovDays >= ovReqDays) {
        overseasBadge.innerText = `🌎 ${_faKindLabel} 取得済（MLB交渉可）｜ MLB注目: ${mlbInterestLabel}`;
        overseasBadge.style.color = "#b45309";
      } else {
        const remainOv = ovReqDays - ovDays;
        const remainOvY = Math.floor(remainOv / 145);
        const remainOvD = remainOv % 145;
        const postingOutlook = !player.isIkusei ? getNpbPostingOutlookInfo(player) : null;
        if (player.isIkusei) {
          overseasBadge.innerText = `海外FA: 残${remainOvY}年${remainOvD}日`;
        } else if (player.postingApproved && (typeof getEraInstitutionalRules !== "function" || getEraInstitutionalRules(player).hasPosting)) {
          overseasBadge.innerText = `海外FA: 残${remainOvY}年${remainOvD}日（ポスティング容認済）｜ MLB注目: ${mlbInterestLabel}`;
        } else if (postingOutlook && player.leagueMode === "NPB") {
          overseasBadge.innerText = `海外FA: 残${remainOvY}年${remainOvD}日 ｜ ポスティング: ${postingOutlook.label} ｜ MLB注目: ${mlbInterestLabel}`;
        } else {
          overseasBadge.innerText = `海外FA: 残${remainOvY}年${remainOvD}日｜ MLB注目: ${mlbInterestLabel}`;
        }
        overseasBadge.style.color = "#1e40af";
        const titleParts = [];
        if (postingOutlook && player.leagueMode === "NPB") {
          titleParts.push(`ポスティング見通し: ${postingOutlook.label}（${postingOutlook.detail}）`);
        }
        if (mlbAtt && mlbAtt.npbTrack && !player.isIkusei) {
          titleParts.push(`NPB1軍継続活躍: ${mlbAtt.npbTrack.consecutiveActiveYears}年（通算${mlbAtt.npbTrack.activeYearsTotal}年 / MLB大型契約目安: 継続3年）`);
        }
        overseasBadge.title = titleParts.join(" ｜ ");
      }
      if (ovDays >= ovReqDays) {
        if (mlbAtt && mlbAtt.npbTrack && !player.isIkusei) {
          overseasBadge.title = `NPB1軍継続活躍: ${mlbAtt.npbTrack.consecutiveActiveYears}年（通算${mlbAtt.npbTrack.activeYearsTotal}年 / MLB大型契約目安: 継続3年）`;
        } else {
          overseasBadge.title = "";
        }
      }
    }
    if (ovMiniBar && ovMiniFill) {
      if (ovPct === null) {
        ovMiniBar.style.display = "none";
      } else {
        ovMiniBar.style.display = "block";
        ovMiniFill.style.width = `${ovPct}%`;
      }
    }
  }

  const tab1Btn = document.getElementById("tab1軍");
  const tab2Btn = document.getElementById("tab2軍");
  const tabWbcBtn = document.getElementById('tabWBC');
  const wbcHeadingEl = document.getElementById('wbcSectionHeading');
  if (tabWbcBtn || wbcHeadingEl) {
    const hcTab = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const tabFlag = hcTab === "KR" ? "🇰🇷" : (hcTab === "TW" ? "🇹🇼" : (hcTab === "US" ? "🇺🇸" : "🇯🇵"));
    const friendHdr = hcTab === "KR" ? "韓国代表強化試合" : (hcTab === "TW" ? "台湾代表強化試合" : (hcTab === "US" ? "米国代表強化試合" : "侍ジャパン強化試合"));
    if (tabWbcBtn) tabWbcBtn.innerText = `${tabFlag} 国際大会`;
    if (wbcHeadingEl) wbcHeadingEl.innerText = `${tabFlag} 国際大会（WBC・プレミア12・${friendHdr}） 年度別・通算成績`;
  }
  if (tab1Btn && tab2Btn) {
    if (player.leagueMode === "MLB") {
      tab1Btn.innerText = "MLB成績";
      tab2Btn.innerText = "マイナー(1A〜3A合算)成績";
    } else if (player.leagueMode === "JP_INDIE") {
      tab1Btn.innerText = "独立L公式戦成績";
      tab2Btn.innerText = "2軍（ファーム）成績";
    } else if (player.leagueMode === "NPB_FARM_EXP") {
      tab1Btn.innerText = "1軍成績";
      tab2Btn.innerText = "2軍参入公式戦成績";
    } else {
      tab1Btn.innerText = "1軍成績";
      tab2Btn.innerText = "2軍（ファーム）成績";
    }
  }
  const showMinorFilter = Boolean(player.leagueMode === "MLB" || player.hasPlayedMLB);
  if (!showMinorFilter && minorLevelFilter !== "ALL") minorLevelFilter = "ALL";
  document.querySelectorAll(".minor-level-filter-bar").forEach(bar => {
    bar.style.display = showMinorFilter ? "flex" : "none";
  });

  const splitBtn = document.getElementById("leagueSplitToggleBtn");
  if (currentStatsTab === 'summary') {
    renderCareerReport('tabSalaryChart', 'tabTimelineList');
  } else if (currentStatsTab === 'amateur' && typeof renderAmateurStatsTab === 'function') {
    renderAmateurStatsTab();
  }
  if (splitBtn) {
    const hasHist = Array.isArray(player.history) && player.history.length > 0;
    splitBtn.style.display = hasHist ? "inline-block" : "none";
  }

  const cond = (typeof conditionData !== "undefined" && conditionData[player.conditionIdx])
    ? conditionData[player.conditionIdx]
    : { name: "普通", bg: "#e2e8f0", color: "#334155" };
  const condBadge = document.getElementById("conditionBadge");
  if (condBadge) {
    condBadge.innerText = `調子: ${cond.name}`;
    condBadge.style.backgroundColor = cond.bg;
    condBadge.style.color = cond.color;
  }

  const resBadge = document.getElementById("resilienceBadge");
  if (resBadge) {
    const resKey = player.injuryResilience || "C";
    const resInfo = (typeof injuryResilienceData !== "undefined" && injuryResilienceData[resKey]) ? injuryResilienceData[resKey] : { rank: "C", label: "普通", bg: "#64748b", color: "white" };
    resBadge.innerText = `ケガ耐性: ${resInfo.rank} (${resInfo.label})`;
    resBadge.style.backgroundColor = "#ffffff";
    resBadge.style.color = (resKey === "A" || resKey === "B") ? "#0f766e" : ((resKey === "D" || resKey === "E") ? "#b91c1c" : "#334155");
    resBadge.style.borderColor = (resKey === "A" || resKey === "B") ? "#99f6e4" : ((resKey === "D" || resKey === "E") ? "#fca5a5" : "#cbd5e1");
  }

  const careBadge = document.getElementById("careBadge");
  if (careBadge) {
    careBadge.style.display = (player.injuryHalvedNextSeason && !player.isRetired) ? "inline-block" : "none";
  }

  const slumpBadge = document.getElementById("slumpBadge");
  if (slumpBadge) {
    const sObj = !player.isRetired && player.seasonSlump ? player.seasonSlump : null;
    const sMeta = (sObj && typeof getSeasonSlumpMeta === "function") ? getSeasonSlumpMeta(sObj.kind) : null;
    if (sObj && sMeta) {
      const sYr = Math.max(1, Number(sObj.streak) || 1);
      const sIcon = sObj.kind === "INJURY_AFTEREFFECT" ? "🩹" : "🌀";
      slumpBadge.style.display = "inline-block";
      if (sYr >= 2) {
        slumpBadge.classList.add("slump-badge-chronic");
        slumpBadge.style.background = "";
        slumpBadge.innerText = `${sIcon} ${sMeta.short}・長期化（${sYr}年目）`;
      } else {
        slumpBadge.classList.remove("slump-badge-chronic");
        slumpBadge.style.background = sMeta.badgeBg;
        slumpBadge.innerText = `${sIcon} ${sMeta.short}（${sYr}年目）`;
      }
      slumpBadge.title = `${sMeta.label}（${sYr}年目）: ${sMeta.detail}`;
    } else {
      slumpBadge.classList.remove("slump-badge-chronic");
      slumpBadge.style.display = "none";
      slumpBadge.title = "";
    }
  }
  const ikuseiBadge = document.getElementById("ikuseiBadge");
  if (ikuseiBadge) {
    if (!player.isRetired && player.isIkusei) {
      const ikType = player.ikuseiType || "DRAFT";
      const ikYrs = Math.max(1, Number(player.ikuseiYears) || 1);
      const totalIkYrs = Math.max(ikYrs, Number(player.totalIkuseiYears) || ikYrs);
      const hasPrevNum = player.previousUniformNumber !== null && player.previousUniformNumber !== undefined && player.previousUniformNumber !== "";
      const prevNumTxt = hasPrevNum ? `（元#${player.previousUniformNumber}）` : "";
      const isNpbIk = player.leagueMode === "NPB";
      const isFormerShihaikaIk = Boolean(
        player.wasShihaika ||
        ikType === "REHAB" ||
        ikType === "DEMOTED_VETERAN" ||
        ikType === "DEMOTED" ||
        ikType === "LAST_CHANCE"
      );
      const oct31TitleNote = isNpbIk
        ? "｜元支配下からの育成契約は毎年10月末で一度自由契約（再契約・他球団移籍判定）となります"
        : "";
      ikuseiBadge.className = "condition-badge";
      ikuseiBadge.style.display = "inline-block";
      if (ikType === "REHAB") {
        ikuseiBadge.classList.add("ikusei-badge-rehab");
        ikuseiBadge.innerText = `🩹 育成・リハビリ退避${prevNumTxt}${isNpbIk ? "（10月末自由契約）" : ""}`;
        ikuseiBadge.title = `故障リハビリのための育成契約${prevNumTxt}（育成${ikYrs}年目${totalIkYrs > ikYrs ? `/通算${totalIkYrs}年` : ""}）${oct31TitleNote}`;
      } else if (ikType === "TRANSFER") {
        ikuseiBadge.classList.add("ikusei-badge-transfer");
        ikuseiBadge.innerText = `🌱 育成移籍（再起挑戦${isFormerShihaikaIk && isNpbIk ? "・10月末自由契約" : ""}）`;
        ikuseiBadge.title = `育成${ikYrs}年目（移籍再起枠${totalIkYrs > ikYrs ? `/通算${totalIkYrs}年` : ""}）${isFormerShihaikaIk ? oct31TitleNote : ""}`;
      } else if (ikType === "DEMOTED_VETERAN" || ikType === "DEMOTED" || ikType === "LAST_CHANCE" || ikType === "RELEASE_RESIGN") {
        ikuseiBadge.classList.add("ikusei-badge-demoted");
        ikuseiBadge.innerText = `🌱 育成・再調整中${prevNumTxt}${isFormerShihaikaIk && isNpbIk ? "（10月末自由契約）" : ""}`;
        ikuseiBadge.title = `支配下からの育成再契約${prevNumTxt}（育成${ikYrs}年目${totalIkYrs > ikYrs ? `/通算${totalIkYrs}年` : ""}）${isFormerShihaikaIk ? oct31TitleNote : ""}`;
      } else {
        if (ikYrs >= 3) {
          ikuseiBadge.classList.add("ikusei-badge-draft-urgent");
          ikuseiBadge.innerText = `🌱 育成${ikYrs}年目（今オフ自動自由契約）`;
          ikuseiBadge.title = "育成規約により今オフ保留者名簿から外れ自由契約となります";
        } else if (ikYrs === 2) {
          ikuseiBadge.classList.add("ikusei-badge-draft-warn");
          ikuseiBadge.innerText = `🌱 育成${ikYrs}年目（来季オフ自由契約）`;
          ikuseiBadge.title = "育成3年目終了時のオフに自動自由契約となります";
        } else {
          ikuseiBadge.classList.add("ikusei-badge-draft");
          ikuseiBadge.innerText = `🌱 育成${ikYrs}年目`;
          ikuseiBadge.title = `育成契約 ${ikYrs}年目`;
        }
      }
    } else {
      ikuseiBadge.className = "condition-badge";
      ikuseiBadge.style.display = "none";
      ikuseiBadge.title = "";
    }
  }

  const injBadge = document.getElementById("injuryBadge");
  if (injBadge) {
    if ((player.injuryGamesLeft || 0) > 0 && !player.isRetired) {
      injBadge.style.display = "inline-block";
      injBadge.style.background = "#dc2626";
      injBadge.innerText = `ケガ離脱中 (残り${player.injuryGamesLeft}試合)`;
    } else if ((player.rehabGamesLeft || 0) > 0 && !player.isRetired) {
      injBadge.style.display = "inline-block";
      injBadge.style.background = "#d97706";
      const mLvlRehab = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : (player.mlbMinorLevel || "3A");
      const farmLbl = player.leagueMode === "MLB" ? `${mLvlRehab}リハビリ中` : "2軍リハビリ中";
      injBadge.innerText = `🩹 ${farmLbl} (残り${player.rehabGamesLeft}試合)`;
    } else {
      injBadge.style.display = "none";
    }
  }

  const salaryBadgeEl = document.getElementById("salaryBadge");
  const isMlbSplitOrNri = player.leagueMode === "MLB" && (player.mlbContractType === "SPLIT_CONTRACT" || player.mlbContractType === "MINOR_INVITE" || (player.mlbContractType === "UNDER_25_RULE" && (player.mlbYearsCount || 1) <= 3));
  if (salaryBadgeEl) {
    if (isMlbSplitOrNri) {
      const mLvlSal = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : (player.mlbMinorLevel || "3A");
      salaryBadgeEl.innerText = `見込 ${formatMoney(player.salary || 0)}円 (${player.mlbRosterStatus === "MINORS" ? `${mLvlSal}:${formatMoney(player.mlbMinorSalary || player.salary || 0)}` : `MLB:${formatMoney(player.mlbMajorSalary || player.salary || 0)}`})`;
    } else {
      salaryBadgeEl.innerText = `${formatMoney(player.salary || 0)}円`;
    }
  }
  const fundsBadgeEl = document.getElementById("fundsBadge");
  if (fundsBadgeEl) {
    fundsBadgeEl.innerText = `${formatMoney(typeof getFunds === "function" ? getFunds() : 0)}円`;
  }
  
  const cBadge = document.getElementById("contractBadge");
  if (cBadge) {
    if ((player.contractYearsLeft || 0) > 0) {
      cBadge.style.display = "inline-block";
      cBadge.innerText = (player.leagueMode === "MLB" && player.hasMlbOptOut)
        ? (player.mlbOptOutAfterYear1
          ? `残り${player.contractYearsLeft}年 (1年目終了後オプトアウト権有)`
          : `残り${player.contractYearsLeft}年 (${player.mlbOptOutYear ? `${player.mlbOptOutYear}年目後` : ""}オプトアウト権有)`)
        : `残り${player.contractYearsLeft}年`;
    } else {
      cBadge.style.display = "none";
    }
  }

  const phase = typeof getAgePhase === "function" ? getAgePhase(player.age, player.growthCurve) : { label: "---" };
  const pBadge = document.getElementById("agePhaseBadge");
  if (pBadge) {
    pBadge.innerText = `成長: ${phase.label}`;
    const curveInfo = (typeof curveData !== "undefined" && (curveData[player.growthCurve] || curveData.normal)) || { peakStart: 27, peakEnd: 29, declineStart: 32 };
    const pStart = curveInfo.peakStart || curveInfo.peak || 27;
    const pEnd = curveInfo.peakEnd || curveInfo.peak || 29;
    pBadge.style.background = "#ffffff";
    if ((player.age || 0) >= curveInfo.declineStart + 6) { pBadge.style.color = "#475569"; pBadge.style.borderColor = "#94a3b8"; } 
    else if ((player.age || 0) >= pStart && (player.age || 0) <= pEnd) { pBadge.style.color = "#b45309"; pBadge.style.borderColor = "#fcd34d"; } 
    else if ((player.age || 0) >= curveInfo.declineStart) { pBadge.style.color = "#64748b"; pBadge.style.borderColor = "#cbd5e1"; } 
    else { pBadge.style.color = "#1d4ed8"; pBadge.style.borderColor = "#bfdbfe"; }
  }

  const isP = Boolean(player.isPitcher);
  const statKeys = getStatKeys(isP);
  const deltaMap = syncPlayerStatDeltas(statKeys);
  const statNamesMap = getStatNamesJP(isP);
  const proSlots = [
    { rank: "rankContact", val: "statContact" },
    { rank: "rankPower",   val: "statPower" },
    { rank: "rankEye",     val: "statEye" },
    { rank: "rankSpeed",   val: "statSpeed" },
    { rank: "rankArm",     val: "statArm" },
    { rank: "rankDefense", val: "statDefense" }
  ];
  statKeys.forEach((k, idx) => {
    const lblEl = document.getElementById(`proLabel${idx}`);
    if (lblEl) lblEl.innerText = statNamesMap[k];
    const v = player.stats[k] || 0;
    const slot = proSlots[idx];
    updateStatBadge(slot.rank, slot.val, v);
    const valEl = document.getElementById(slot.val);
    if (isP && k === "velocity" && valEl) {
      valEl.innerHTML = `${v}<span style="font-size:11px; display:block; color:#64748b;">${calcPitchSpeedKmh(v)}km/h</span>`;
    }
    if (valEl) {
      applyStatDeltaBadge(valEl.closest(".stat-box"), deltaMap[k] || 0);
    }
  });
  updateOVR();
  renderTwoWayProBatStatsGrid();
  switchTab(currentStatsTab);

  if (isP) {
    renderConvertedPitcherHistorySections();
    updatePitcherTables(tInfo);
    updateTwoWayBatterTables(tInfo);
    renderLeagueSplitRows();
    document.querySelectorAll(".current-row").forEach(row => {
      row.style.display = (player.isRetired || player._inOffseasonWrap) ? "none" : "";
    });
    const standingsBtnEl = document.getElementById("npbStandingsBtn");
  if (standingsBtnEl) {
    standingsBtnEl.textContent = getStandingsAndColorsButtonLabel(player.leagueMode);
  }

  renderMilestoneBar();
    return;
  }

  const formatSbCellHtml = (st, r) => {
    const sb = (st && st.sb) || 0;
    const sbAtt = sb + ((st && st.batterCs) || 0);
    return sbAtt > 0 ? `${sb} <span style="font-size:10px; color:#64748b;">(${r.sbPct})</span>` : `${sb}`;
  };
  const formatWarBreakdownTitle = (bd) => `打撃: ${bd.bat.toFixed(1)} / 走塁: ${bd.bsr.toFixed(1)} / 守備: ${bd.fld.toFixed(1)}（※合計WARには代替水準の加算が含まれます）`;
  const formatWarBreakdownHtml = (warVal, bd) => {
    if (typeof warVal !== "number") return "—";
    if (!bd) return warVal.toFixed(1);
    return `${warVal.toFixed(1)}<div style="font-size:9.5px; color:#64748b; line-height:1.1;">打${bd.bat.toFixed(1)}/走${bd.bsr.toFixed(1)}/守${bd.fld.toFixed(1)}</div>`;
  };
  const buildPosSublineHtml = (posMapOrStats, fallbackPosKey, fallbackPosName) => {
    if (typeof formatBatterPosGamesText !== "function") return "";
    const compactTxt = formatBatterPosGamesText(posMapOrStats, fallbackPosKey, fallbackPosName, { compact: true });
    if (!compactTxt) return "";
    const fullTxt = formatBatterPosGamesText(posMapOrStats, fallbackPosKey, fallbackPosName, { compact: false });
    return `<div class="pos-subline" title="ポジション別出場: ${fullTxt}">${compactTxt}</div>`;
  };
  const buildPosPillsHtml = (posMap) => {
    if (typeof getBatterPosGamesEntries !== "function") return "";
    const entries = getBatterPosGamesEntries(posMap);
    if (entries.length === 0) return "";
    return entries.map(e => {
      const cls = e.key === "DH" ? " is-dh" : (e.key === "PH" ? " is-ph" : "");
      return `<span class="pos-game-pill${cls}">${e.label} ${e.count}</span>`;
    }).join("");
  };

  const hasMidStints = !player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints) && player.currentSeasonStints.length > 0;
  const curDisplay1 = (hasMidStints && typeof diffStatObjects === "function")
    ? diffStatObjects(player.current1, player.stintBase1)
    : player.current1;
  const curRates1 = calcRates(curDisplay1);
  const curUZR1 = formatUZR(curDisplay1.uzr);
  const curPA1 = curDisplay1.ab + curDisplay1.bb + curDisplay1.hbp + curDisplay1.sf;
  const curLineupLabel = (!player.isPitcher && typeof getBatterLineupContext === "function") ? getBatterLineupContext().label : "";
  const curRole1 = getRoleInfo(curDisplay1.ab, curDisplay1.bb, curDisplay1.hbp, curDisplay1.sf, player.leagueMode === "MLB", curDisplay1, curLineupLabel, { posName: player.posName, age: player.age, ovr: getPlayerOvr(player), isCurrent: true });

  const curCsBadgeB = renderContractStatusBadgeHtml(getCurrentSeasonContractStatus(player), false);
  document.getElementById("statYear1").innerHTML = hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("statAge1").innerText = player.age;
  document.getElementById("statTeam1").innerHTML = (hasMidStints
    ? `${tInfo.name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">途中</span>`
    : tInfo.name) + curCsBadgeB;
  const isCurMultiYearB = Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1);
  document.getElementById("statSalary1").innerHTML = formatSalaryCellWithContract(player.salary, isCurMultiYearB, hasMidStints);
  const curPosSubHtml = (curDisplay1.g || 0) > 0 ? buildPosSublineHtml(curDisplay1, player.posKey, player.posName) : "";
  document.getElementById("statGPPA1").innerHTML = `${curDisplay1.g} / ${curPA1} <span class="role-badge ${curRole1.cls}">${curRole1.name}</span>${curPosSubHtml}`;
  document.getElementById("statAB1").innerText = curDisplay1.ab;
  document.getElementById("statH1").innerText = curDisplay1.h;
  document.getElementById("stat2B1").innerText = curDisplay1.double;
  document.getElementById("stat3B1").innerText = curDisplay1.triple;
  document.getElementById("statHR1").innerText = curDisplay1.hr;
  document.getElementById("statRBI1").innerText = curDisplay1.rbi;
  document.getElementById("statBB1").innerText = curDisplay1.bb;
  document.getElementById("statHBP1").innerText = curDisplay1.hbp;
  document.getElementById("statSO1").innerText = curDisplay1.so;
  document.getElementById("statGDP1").innerText = curDisplay1.gdp;
  document.getElementById("statSB1").innerHTML = formatSbCellHtml(curDisplay1, curRates1);
  document.getElementById("statAVG1").innerText = curRates1.avg;
  document.getElementById("statRISP1").innerText = curRates1.risp;
  document.getElementById("statOBP1").innerText = curRates1.obp;
  document.getElementById("statSLG1").innerText = curRates1.slg;
  document.getElementById("statOPS1").innerText = curRates1.ops;
  document.getElementById("statE1").innerText = player.posKey === "DH" ? "-" : curDisplay1.e;
  document.getElementById("statUZR1").innerHTML = renderUZRCellHtml(curDisplay1, player.posKey, false);
  document.getElementById("statCSPCT1").innerText = player.posKey === "C" ? curRates1.csPct : "-";

  const carRates1 = calcRates(player.career1);
  const carUZR1 = formatUZR(player.career1.uzr);
  const carPA1 = player.career1.ab + player.career1.bb + player.career1.hbp + player.career1.sf;
  const defBalBat = Number(player.mlbDeferredBalance) || 0;
  document.getElementById("careerTotalSalary").innerText = defBalBat > 0
    ? `${formatMoney(player.totalSalary)} (うち後払い残高 ${formatMoney(defBalBat)})`
    : formatMoney(player.totalSalary);
  const careerPosMap1 = typeof getCareerBatterPosGamesMap === "function" ? getCareerBatterPosGamesMap(player, { includeCurrent: true }) : null;
  const careerPosSubHtml = (player.career1.g || 0) > 0 && careerPosMap1 ? buildPosSublineHtml(careerPosMap1, player.posKey, player.posName) : "";
  document.getElementById("careerGPPA1").innerHTML = `${player.career1.g} / ${carPA1}${careerPosSubHtml}`;
  document.getElementById("careerAB1").innerText = player.career1.ab;
  document.getElementById("careerH1").innerText = player.career1.h;
  document.getElementById("career2B1").innerText = player.career1.double;
  document.getElementById("career3B1").innerText = player.career1.triple;
  document.getElementById("careerHR1").innerText = player.career1.hr;
  document.getElementById("careerRBI1").innerText = player.career1.rbi;
  document.getElementById("careerBB1").innerText = player.career1.bb;
  document.getElementById("careerHBP1").innerText = player.career1.hbp;
  document.getElementById("careerSO1").innerText = player.career1.so;
  document.getElementById("careerGDP1").innerText = player.career1.gdp;
  document.getElementById("careerSB1").innerHTML = formatSbCellHtml(player.career1, carRates1);
  document.getElementById("careerAVG1").innerText = carRates1.avg;
  document.getElementById("careerRISP1").innerText = carRates1.risp;
  document.getElementById("careerOBP1").innerText = carRates1.obp;
  document.getElementById("careerSLG1").innerText = carRates1.slg;
  document.getElementById("careerOPS1").innerText = carRates1.ops;
  document.getElementById("careerE1").innerText = player.career1.e;
  document.getElementById("careerUZR1").innerHTML = renderUZRCellHtml(player.career1, player.posKey, true);
  document.getElementById("careerCSPCT1").innerText = player.posKey === "C" ? carRates1.csPct : "-";
  if (typeof calculateHistoryRecordWAR === "function" && typeof getCareerWARSummary === "function") {
    const curWarB = calculateHistoryRecordWAR({ leagueMode: player.leagueMode || "NPB", teamKey: player.teamKey, posName: player.posName, posKey: player.posKey, stats1: curDisplay1 }, player);
    const curWarBd = typeof calculateBatterWARBreakdown === "function"
      ? calculateBatterWARBreakdown(curDisplay1, player, player.leagueMode || "NPB")
      : null;
    const statWarElB = document.getElementById("statWAR1");
    if (statWarElB) {
      const curWarVal = (curWarB && typeof curWarB.war === "number") ? curWarB.war : null;
      statWarElB.innerHTML = formatWarBreakdownHtml(curWarVal, curWarBd);
      statWarElB.title = curWarBd ? formatWarBreakdownTitle(curWarBd) : "";
    }
    const carWarSumB = getCareerWARSummary(player);
    let carBat = 0, carBsr = 0, carFld = 0, hasCarBd = false;
    if (typeof calculateBatterWARBreakdown === "function") {
      const addCarBd = (bd) => {
        if (!bd) return;
        carBat += bd.bat; carBsr += bd.bsr; carFld += bd.fld; hasCarBd = true;
      };
      (player.history || []).forEach(h => {
        if (!h) return;
        if (player.convertedFromPitcher === true && isPitcherHistoryRecord(h)) return;
        const rawTeamName = String(h.teamName || "");
        if (rawTeamName.includes("兵役") || rawTeamName.includes("尚武")) return;
        const lg = h.leagueMode || "NPB";
        if (!WAR_LEAGUE_CONSTANTS[lg]) return;
        const ctxP = { ...player, posKey: h.posKey || "", posName: h.posName || player.posName, stats: h.statsSnapshot || player.stats, teamKey: h.teamKey || player.teamKey };
        addCarBd(calculateBatterWARBreakdown(h.stats1 || {}, ctxP, lg));
      });
      if (!player._inOffseasonWrap && !player.isRetired && player.current1 && WAR_LEAGUE_CONSTANTS[player.leagueMode || "NPB"]) {
        addCarBd(calculateBatterWARBreakdown(player.current1, player, player.leagueMode || "NPB"));
      }
    }
    const carBd = hasCarBd ? { bat: carBat, bsr: carBsr, fld: carFld } : null;
    const carWarElB = document.getElementById("careerWAR1");
    if (carWarElB) {
      carWarElB.innerHTML = formatWarBreakdownHtml(carWarSumB.total, carBd);
      const baseCarTitle = typeof formatCareerWARText === "function" ? formatCareerWARText(carWarSumB) : "";
      carWarElB.title = carBd
        ? (baseCarTitle ? `${formatWarBreakdownTitle(carBd)} | ${baseCarTitle}` : formatWarBreakdownTitle(carBd))
        : baseCarTitle;
    }
  }
  document.getElementById("careerTitlesCount").innerText = `計 ${player.totalTitles}個`;
  const batPosSumEl = document.getElementById("batterPosGamesSummary");
  if (batPosSumEl) {
    const carPills = careerPosMap1 ? buildPosPillsHtml(careerPosMap1) : "";
    const curPosMap = (typeof getBatterPosGamesMap === "function" && (curDisplay1.g || 0) > 0)
      ? getBatterPosGamesMap(curDisplay1, player.posKey, player.posName)
      : null;
    const curPills = curPosMap ? buildPosPillsHtml(curPosMap) : "";
    const shareBtnHtml = `<button type="button" onclick="copyCurrentCareerStatsTable(this)" style="margin-left:auto; background:#0f172a; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap;">📋 成績表をコピー</button>`;
    if (!carPills && !curPills) {
      if (Array.isArray(player.history) && player.history.length > 0) {
        batPosSumEl.innerHTML = `<div class="pos-games-row" style="width:100%; align-items:center;">${shareBtnHtml}</div>`;
        batPosSumEl.style.display = "flex";
      } else {
        batPosSumEl.style.display = "none";
        batPosSumEl.innerHTML = "";
      }
    } else {
      let sumHtml = "";
      if (carPills) {
        sumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">🛡️ 1軍通算 ポジション別出場:</span>${carPills}${shareBtnHtml}</div>`;
      }
      if (curPills) {
        sumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">📌 今季内訳:</span>${curPills}${!carPills ? shareBtnHtml : ""}</div>`;
      }
      batPosSumEl.innerHTML = sumHtml;
      batPosSumEl.style.display = "flex";
    }
  }
  renderLeagueSplitRows();

  const mViewB = getFilteredMinorViewData(false);
  const curRates2 = calcRates(mViewB.cur);
  document.getElementById("statYear2").innerHTML = hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("statAge2").innerText = player.age;
  const baseTeam2Name = mViewB.curLevelTag ? `${tInfo.name} (${mViewB.curLevelTag})` : tInfo.name;
  document.getElementById("statTeam2").innerHTML = (hasMidStints
    ? `${baseTeam2Name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">移籍後</span>`
    : baseTeam2Name) + curCsBadgeB;
  document.getElementById("statG2").innerText = `${mViewB.cur.g}試合`;
  document.getElementById("statAB2").innerText = mViewB.cur.ab;
  document.getElementById("statH2").innerText = mViewB.cur.h;
  document.getElementById("stat2B2").innerText = mViewB.cur.double;
  document.getElementById("stat3B2").innerText = mViewB.cur.triple;
  document.getElementById("statHR2").innerText = mViewB.cur.hr;
  document.getElementById("statRBI2").innerText = mViewB.cur.rbi;
  document.getElementById("statBB2").innerText = mViewB.cur.bb + mViewB.cur.hbp;
  document.getElementById("statSO2").innerText = mViewB.cur.so;
  document.getElementById("statSB2").innerHTML = formatSbCellHtml(mViewB.cur, curRates2);
  document.getElementById("statAVG2").innerText = curRates2.avg;
  document.getElementById("statRISP2").innerText = curRates2.risp;
  document.getElementById("statOBP2").innerText = curRates2.obp;
  document.getElementById("statSLG2").innerText = curRates2.slg;
  document.getElementById("statOPS2").innerText = curRates2.ops;

  const carRates2 = calcRates(mViewB.car);
  const totalFarmTitles = (player.history || []).reduce((acc, h) => acc + ((player.convertedFromPitcher === true && isPitcherHistoryRecord(h)) ? 0 : (h.farmTitles ? h.farmTitles.length : 0)), 0);
  document.getElementById("careerG2").innerText = `${mViewB.car.g}試合`;
  document.getElementById("careerAB2").innerText = mViewB.car.ab;
  document.getElementById("careerH2").innerText = mViewB.car.h;
  document.getElementById("career2B2").innerText = mViewB.car.double;
  document.getElementById("career3B2").innerText = mViewB.car.triple;
  document.getElementById("careerHR2").innerText = mViewB.car.hr;
  document.getElementById("careerRBI2").innerText = mViewB.car.rbi;
  document.getElementById("careerBB2").innerText = mViewB.car.bb + mViewB.car.hbp;
  document.getElementById("careerSO2").innerText = mViewB.car.so;
  document.getElementById("careerSB2").innerHTML = formatSbCellHtml(mViewB.car, carRates2);
  document.getElementById("careerAVG2").innerText = carRates2.avg;
  document.getElementById("careerRISP2").innerText = carRates2.risp;
  document.getElementById("careerOBP2").innerText = carRates2.obp;
  document.getElementById("careerSLG2").innerText = carRates2.slg;
  document.getElementById("careerOPS2").innerText = carRates2.ops;
  document.getElementById("careerFarmTitlesCount").innerText = `計 ${totalFarmTitles}個`;

  const buildHistoryRowsWithSeasonTotals = (rawList, isPitcherFlag) => {
    const out = [];
    const byYearIdx = {};
    rawList.forEach(item => {
      if (!item) return;
      const yKey = `${item.year || ""}_${resolveRowLeagueMode(item)}`;
      if (!byYearIdx[yKey]) {
        byYearIdx[yKey] = [];
        out.push({ _groupKey: yKey, items: byYearIdx[yKey] });
      }
      byYearIdx[yKey].push(item);
    });
    const flat = [];
    out.forEach(g => {
      const items = g.items;
      const hasCommittedMid = items.length >= 2 && items.every(x => !x._isInProgressStint);
      if (hasCommittedMid) {
        const totStats = createStatObject(isPitcherFlag);
        let totWar = 0;
        let hasWar = false;
        let totSal = 0;
        const totTitles = [];
        const totPosMap = (!isPitcherFlag && typeof getBatterPosGamesMap === "function" && typeof mergeBatterPosGamesMaps === "function")
          ? { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 }
          : null;
        items.forEach(st => {
          const stS = st.stats1 || {};
          Object.keys(totStats).forEach(k => { totStats[k] += (stS[k] || 0); });
          if (totPosMap) {
            mergeBatterPosGamesMaps(totPosMap, getBatterPosGamesMap(stS, st.posKey, st.posName));
          }
          totSal = Math.max(totSal, st.salary || 0);
          const wVal = typeof st.war === "number"
            ? st.war
            : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(st, player)?.war : null);
          if (typeof wVal === "number") { totWar += wVal; hasWar = true; }
          if (Array.isArray(st.titles)) totTitles.push(...st.titles);
        });
        if (totPosMap && typeof BATTER_POS_GAME_META !== "undefined") {
          BATTER_POS_GAME_META.forEach(m => { totStats[m.field] = totPosMap[m.key] || 0; });
        }
        const lastSt = items[items.length - 1];
        flat.push({
          ...items[0],
          isSeasonTotalRow: true,
          stintTeamCount: items.length,
          isContinuationStint: false,
          teamName: `${items.length}球団計`,
          teamRank: lastSt.teamRank,
          posName: lastSt.posName || items[0].posName,
          salary: totSal,
          stats1: totStats,
          war: hasWar ? Number(totWar.toFixed(1)) : null,
          titles: totTitles
        });
        items.forEach((st, idx) => {
          flat.push({
            ...st,
            isContinuationStint: true,
            stintSubLabel: idx === 0 ? "移籍前" : (idx === items.length - 1 ? "移籍後" : "途中")
          });
        });
      } else {
        items.forEach(st => flat.push(st));
      }
    });
    return flat;
  };

  const tbody1 = document.getElementById("historyTableBody1");
  if (tbody1) {
    tbody1.innerHTML = "";
    const inProgressStintsB = (!player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints))
      ? player.currentSeasonStints.map((st, idx) => ({ ...st, isContinuationStint: idx > 0, _isInProgressStint: true }))
      : [];
    const rawHistListB = Array.isArray(player.history) ? player.history : [];
    const histListB = player.convertedFromPitcher === true
      ? rawHistListB.reduce((arr, h) => {
          if (!h) return arr;
          if (!isPitcherHistoryRecord(h)) {
            arr.push(h);
          } else if (h.batStats1 && ((h.batStats1.g || 0) > 0 || (h.batStats1.ab || 0) > 0)) {
            arr.push({
              ...h,
              stats1: h.batStats1,
              posName: h.batPosName || "二刀流(打)",
              war: typeof h.batWar === "number" ? h.batWar : undefined,
              _isPreConvertTwoWayBat: true
            });
          }
          return arr;
        }, [])
      : rawHistListB;
    buildHistoryRowsWithSeasonTotals([...histListB, ...inProgressStintsB], false).forEach(h => {
      if (!h || !h.stats1) return;
      const r = calcRates(h.stats1);
      const pa = (h.stats1.ab || 0) + (h.stats1.bb || 0) + (h.stats1.hbp || 0) + (h.stats1.sf || 0);
      const isRowMLB = !h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB");
      const role = getRoleInfo(h.stats1.ab, h.stats1.bb, h.stats1.hbp, h.stats1.sf, isRowMLB, h.stats1, h.lineupLabel || "", { posName: h.posName, age: h.age, ovr: h.ovr, isCurrent: false });
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));
      
      let tBg = h.isSeasonTotalRow ? "#334155" : (h.teamName === "MLB" ? "#1a365d" : "#4a5568");
      const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}), ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {}) };
      if (!h.isSeasonTotalRow) {
        for (let k in allTeams) {
          const tm = allTeams[k];
          if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) { tBg = tm.bg; break; }
        }
      }
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">MLB</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTag = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagRow1 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${h.stintSubLabel ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}${csTagRow1}`;
      const pBadgeHtml = `<span style="font-size:10px; background:#e2e8f0; color:#4a5568; padding:2px 4px; border-radius:3px; margin-left:3px;">${h.posName}</span>`;
      const yearCell = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const salaryCell = formatSalaryCellWithContract(h.salary, Boolean(h.isMultiYear), Boolean(h.isContinuationStint));
      const hWarVal = typeof h.war === "number"
        ? h.war
        : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(h, player)?.war : null);
      const hLg = resolveRowLeagueMode(h);
      const hCtxP = {
        ...(player || {}),
        posKey: h.posKey || "",
        posName: h.posName || (player && player.posName),
        stats: h.statsSnapshot || (player && player.stats),
        teamKey: h.teamKey || (player && player.teamKey)
      };
      const hWarBd = (typeof hWarVal === "number" && typeof calculateBatterWARBreakdown === "function")
        ? calculateBatterWARBreakdown(h.stats1, hCtxP, hLg)
        : null;
      const hWarColor = (hWarVal === null || typeof hWarVal !== "number") ? "#64748b" : (hWarVal >= 4.0 ? "#1d4ed8" : (hWarVal < 0 ? "#c53030" : "#1e293b"));
      const hWarTitleAttr = hWarBd ? ` title="${formatWarBreakdownTitle(hWarBd)}"` : "";

      const hPosSubHtml = (h.stats1.g || 0) > 0 ? buildPosSublineHtml(h.stats1, h.posKey || "", h.posName || "") : "";

      tr.innerHTML = `
        <td>${yearCell}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td class="money-text">${salaryCell}</td>
        <td>${h.stats1.g} / ${pa} <span class="role-badge ${role.cls}">${role.name}</span>${pBadgeHtml}${hPosSubHtml}</td>
        <td>${h.stats1.ab}</td>
        <td>${h.stats1.h}</td>
        <td>${h.stats1.double}</td>
        <td>${h.stats1.triple}</td>
        <td>${h.stats1.hr}</td>
        <td>${h.stats1.rbi}</td>
        <td>${h.stats1.bb}</td>
        <td>${h.stats1.hbp}</td>
        <td>${h.stats1.so}</td>
        <td>${h.stats1.gdp}</td>
        <td>${formatSbCellHtml(h.stats1, r)}</td>
        <td>${r.avg}</td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td>${r.ops}</td>
        <td>${(h.posName === "指名打者" || h.posName === "DH") ? "-" : h.stats1.e}</td>
        <td>${renderUZRCellHtml(h.stats1, h.posName, false)}</td>
        <td>${h.posName === "捕手" ? r.csPct : "-"}</td>
        <td style="font-weight:bold; color:${hWarColor};"${hWarTitleAttr}>${formatWarBreakdownHtml(hWarVal, hWarBd)}</td>
        <td>${h.vComeback ? `<span class="season-award-tag is-comeback" title="長期スランプから脱出し翌季見事なV字復活">✨ V字復活</span>` : ""}${(h.vComeback && (!h.titles || h.titles.length === 0)) ? "" : renderTitles(h.titles)}</td>
      `;
      tbody1.appendChild(tr);
    });
  }

  const tbody2 = document.getElementById("historyTableBody2");
  if (tbody2) {
    tbody2.innerHTML = "";
    mViewB.rows.forEach(({ h, st, levelTag }) => {
      if (!h || !st) return;
      const r = calcRates(st);
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));

      let tBg = h.isSeasonTotalRow ? "#334155" : (h.teamName === "MLB" ? "#1a365d" : "#4a5568");
      const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}), ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {}) };
      if (!h.isSeasonTotalRow) {
        for (let k in allTeams) {
          const tm = allTeams[k];
          if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) { tBg = tm.bg; break; }
        }
      }
      const isRowMLB = (!h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB"))
        || (h.isSeasonTotalRow && (h.leagueMode === "MLB" || Boolean(levelTag)));
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">${levelTag ? levelTag : "MLB"}</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTag = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagB2 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${(h.stintSubLabel && !h._isInProgressStint) ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}${csTagB2}`;
      const yearCell2 = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);

      tr.innerHTML = `
        <td>${yearCell2}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td>${st.g}試合</td>
        <td>${st.ab}</td>
        <td>${st.h}</td>
        <td>${st.double || 0}</td>
        <td>${st.triple || 0}</td>
        <td>${st.hr}</td>
        <td>${st.rbi}</td>
        <td>${st.bb + st.hbp}</td>
        <td>${st.so}</td>
        <td>${formatSbCellHtml(st, r)}</td>
        <td>${r.avg}</td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td>${r.ops}</td>
        <td>${renderTitles(h.farmTitles)}</td>
      `;
      tbody2.appendChild(tr);
    });
  }

  const curLgCls = getCareerRowLeagueClass(player.leagueMode, tInfo && tInfo.name, false);
  document.querySelectorAll("#tableTeam1 .current-row, #tableTeam2 .current-row").forEach(row => {
    setRowLeagueBarClass(row, curLgCls);
  });
  decorateCareerStatsTable(document.getElementById("tableTeam1"), "team1");
  decorateCareerStatsTable(document.getElementById("tableTeam2"), "team2");
  renderConvertedPitcherHistorySections();

  document.querySelectorAll(".current-row").forEach(row => {
    row.style.display = (player.isRetired || player._inOffseasonWrap) ? "none" : "";
  });

  const standingsBtnEl = document.getElementById("npbStandingsBtn");
  if (standingsBtnEl) {
    standingsBtnEl.textContent = getStandingsAndColorsButtonLabel(player.leagueMode);
  }

  renderMilestoneBar();
}

function getStandingsAndColorsButtonLabel(leagueMode) {
  const lm = leagueMode || "NPB";
  if (lm === "MLB") return "🎨 MLB球団カラー・順位表";
  if (lm === "KBO") return "🎨 KBO球団カラー・順位表";
  if (lm === "CPBL") return "🎨 CPBL球団カラー・順位表";
  return "🎨 球団カラー・順位表";
}

let minorLevelFilter = "ALL";

function resolveRowLeagueMode(st) {
  if (!st) return "";
  if (st.leagueMode) return st.leagueMode;
  if (typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === st.teamName)) return "MLB";
  if (typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(k => k.name === st.teamName)) return "KBO";
  if (typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(c => c.name === st.teamName)) return "CPBL";
  return "NPB";
}

function getCurrentSeasonContractStatus(p = player) {
  if (!p) return "shihaika";
  const lg = p.leagueMode || "NPB";
  if (lg !== "NPB" && lg !== "CPBL") return "shihaika";
  if (p.isIkusei) return "ikusei";
  if (p._promotedFromIkuseiCalendarYear === p.calendarYear) return "ikusei_promoted";
  return "shihaika";
}

function renderContractStatusBadgeHtml(rowOrStatus, isSeasonTotal = false) {
  if (isSeasonTotal) return "";
  const status = typeof rowOrStatus === "string"
    ? rowOrStatus
    : (typeof resolveHistoryContractStatus === "function"
      ? resolveHistoryContractStatus(rowOrStatus, typeof player !== "undefined" ? player : null)
      : ((rowOrStatus && (rowOrStatus.cs || rowOrStatus.contractStatus)) || "shihaika"));
  if (status === "ikusei") {
    return `<span class="contract-status-badge is-ikusei" title="育成選手契約">育</span>`;
  }
  if (status === "ikusei_promoted") {
    return `<span class="contract-status-badge is-ikusei-promoted" title="シーズン途中に育成から支配下登録へ昇格">育→支</span>`;
  }
  return "";
}

/** 成績テーブルの年俸セルをフォーマットし、複数年契約中は [複] タグを付記する */
function formatSalaryCellWithContract(salary, isMultiYear, isContinuation = false) {
  if (isContinuation) return `<span style="color:#64748b;">-</span>`;
  const salTxt = formatMoney(salary);
  return isMultiYear
    ? `${salTxt}<span style="font-size:9.5px; color:#0369a1; font-weight:700; margin-left:2px;" title="複数年契約中（年俸固定）">[複]</span>`
    : salTxt;
}

function setMinorLevelFilter(lvl) {
  minorLevelFilter = (lvl === "DSL" || lvl === "R" || lvl === "1A" || lvl === "2A" || lvl === "3A") ? lvl : "ALL";
  document.querySelectorAll(".minor-lvl-btn").forEach(btn => {
    const isAct = btn.getAttribute("data-level") === minorLevelFilter;
    btn.classList.toggle("active", isAct);
    btn.style.background = isAct ? "#1a365d" : "#e2e8f0";
    btn.style.color = isAct ? "#fff" : "#2d3748";
  });
  updateUI();
}

function buildMinorRowsWithSeasonTotals(rawRows, isP) {
  const groups = [];
  const byYear = {};
  rawRows.forEach(item => {
    if (!item || !item.h) return;
    const yk = String(item.h.year || "");
    if (!byYear[yk]) {
      byYear[yk] = [];
      groups.push(byYear[yk]);
    }
    byYear[yk].push(item);
  });

  const levelOrder = ["DSL", "R", "1A", "2A", "3A"];
  const flat = [];
  groups.forEach(items => {
    const hasCommittedMulti = items.length >= 2 && items.every(x => !x.h._isInProgressStint);
    if (hasCommittedMulti) {
      const totStats = createStatObject(isP);
      const totFarmTitles = [];
      const lvlSet = new Set();
      items.forEach(it => {
        const s = it.st || {};
        for (const k in totStats) {
          if (typeof totStats[k] === "number" && typeof s[k] === "number") {
            totStats[k] += s[k];
          }
        }
        if (Array.isArray(it.h.farmTitles)) totFarmTitles.push(...it.h.farmTitles);
        if (it.levelTag) {
          String(it.levelTag).split("→").forEach(lv => {
            const trimmed = lv.trim();
            if (trimmed) lvlSet.add(trimmed);
          });
        }
      });
      const mergedLvl = levelOrder.filter(lv => lvlSet.has(lv)).join("→")
        || Array.from(lvlSet).join("→");
      const lastItem = items[items.length - 1];
      const allMlb = items.every(it => it.h.leagueMode === "MLB");
      flat.push({
        h: {
          ...items[0].h,
          leagueMode: allMlb ? "MLB" : (lastItem.h.leagueMode || items[0].h.leagueMode),
          isSeasonTotalRow: true,
          stintTeamCount: items.length,
          isContinuationStint: false,
          stintSubLabel: "",
          teamName: `${items.length}球団計`,
          teamRank: lastItem.h.teamRank,
          farmTitles: totFarmTitles
        },
        st: totStats,
        levelTag: mergedLvl
      });
      items.forEach((it, idx) => {
        flat.push({
          h: {
            ...it.h,
            isSeasonTotalRow: false,
            isContinuationStint: true,
            stintSubLabel: idx === 0 ? "移籍前" : (idx === items.length - 1 ? "移籍後" : "途中")
          },
          st: it.st,
          levelTag: it.levelTag
        });
      });
    } else {
      items.forEach(it => flat.push(it));
    }
  });
  return flat;
}

function getFilteredMinorViewData(isP) {
  const rawHist = (player && player.history) ? player.history : [];
  const hist = (!isP && player && player.convertedFromPitcher === true)
    ? rawHist.reduce((arr, h) => {
        if (!h) return arr;
        if (!isPitcherHistoryRecord(h)) {
          arr.push(h);
        } else if (h.batStats2 && ((h.batStats2.g || 0) > 0 || (h.batStats2.ab || 0) > 0)) {
          arr.push({
            ...h,
            stats2: h.batStats2,
            posName: h.batPosName || "二刀流(打)",
            _isPreConvertTwoWayBat: true
          });
        }
        return arr;
      }, [])
    : rawHist;
  const hasMidStints = Boolean(player && !player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints) && player.currentSeasonStints.length > 0);
  if (minorLevelFilter === "ALL") {
    const curStint2 = (hasMidStints && typeof diffStatObjects === "function")
      ? diffStatObjects(player.current2, player.stintBase2)
      : player.current2;
    const stintRows = hasMidStints
      ? player.currentSeasonStints.map((st, idx) => ({
          h: {
            ...st,
            isContinuationStint: idx > 0,
            _isInProgressStint: true,
            stintSubLabel: idx === 0 ? "移籍前" : "途中"
          },
          st: st.stats2 || createStatObject(isP),
          levelTag: st.minorLevelLabel || ""
        }))
      : [];
    const curLvlTag = (player.leagueMode === "MLB" && hasMidStints && typeof diffMinorByLevelMap === "function" && typeof buildMinorLevelLabelFromMap === "function")
      ? buildMinorLevelLabelFromMap(diffMinorByLevelMap(player.current2ByLevel, player.stintBase2ByLevel, isP))
      : ((player.leagueMode === "MLB" && Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0)
        ? player.mlbMinorSeasonHistory.join("→")
        : "");
    const combinedRows = buildMinorRowsWithSeasonTotals([
      ...hist.map(h => ({ h, st: h.stats2 || createStatObject(isP), levelTag: h.minorLevelLabel || "" })),
      ...stintRows
    ], isP);
    return {
      cur: curStint2,
      car: player.career2,
      rows: combinedRows,
      curLevelTag: curLvlTag
    };
  }
  const emptyStat = () => createStatObject(isP);
  const rawCurLvl = (player.leagueMode === "MLB" && player.current2ByLevel && player.current2ByLevel[minorLevelFilter])
    ? player.current2ByLevel[minorLevelFilter]
    : emptyStat();
  const cur = (hasMidStints && player.leagueMode === "MLB" && player.stintBase2ByLevel && typeof diffStatObjects === "function")
    ? diffStatObjects(rawCurLvl, player.stintBase2ByLevel[minorLevelFilter])
    : rawCurLvl;
  const car = emptyStat();
  const addInto = (dst, src) => {
    if (!src) return;
    for (const k in dst) {
      if (typeof dst[k] === "number" && typeof src[k] === "number") {
        dst[k] += src[k];
      }
    }
  };
  const rawRows = [];
  hist.forEach(h => {
    let st = null;
    if (h.stats2ByLevel && h.stats2ByLevel[minorLevelFilter]) {
      st = h.stats2ByLevel[minorLevelFilter];
    } else if (!h.stats2ByLevel && h.leagueMode === "MLB" && minorLevelFilter === "3A") {
      st = h.stats2;
    }
    if (st && ((st.g || 0) > 0 || (st.ab || 0) > 0 || (st.ipOuts || 0) > 0)) {
      addInto(car, st);
      rawRows.push({ h, st, levelTag: minorLevelFilter });
    }
  });
  if (hasMidStints) {
    player.currentSeasonStints.forEach((stItem, idx) => {
      const stLvl = stItem.stats2ByLevel && stItem.stats2ByLevel[minorLevelFilter];
      if (stLvl && ((stLvl.g || 0) > 0 || (stLvl.ab || 0) > 0 || (stLvl.ipOuts || 0) > 0)) {
        rawRows.push({
          h: {
            ...stItem,
            isContinuationStint: idx > 0,
            _isInProgressStint: true,
            stintSubLabel: idx === 0 ? "移籍前" : "途中"
          },
          st: stLvl,
          levelTag: minorLevelFilter
        });
      }
    });
  }
  addInto(car, rawCurLvl);
  return { cur, car, rows: buildMinorRowsWithSeasonTotals(rawRows, isP), curLevelTag: minorLevelFilter };
}

function updatePitcherTables(tInfo) {
  const buildPitchSublineHtml = (roleMapOrStats, fallbackPosName) => {
    if (typeof formatPitcherRoleGamesText !== "function") return "";
    const compactTxt = formatPitcherRoleGamesText(roleMapOrStats, fallbackPosName, { compact: true });
    if (!compactTxt) return "";
    const fullTxt = formatPitcherRoleGamesText(roleMapOrStats, fallbackPosName, { compact: false });
    return `<div class="pos-subline" title="起用・順序別登板: ${fullTxt}">${compactTxt}</div>`;
  };
  const buildPitchPillsHtml = (roleMap) => {
    if (typeof getPitcherRoleGamesEntries !== "function") return "";
    const entries = getPitcherRoleGamesEntries(roleMap);
    if (entries.length === 0) return "";
    return entries.map(e => {
      const cls = e.pillCls ? ` ${e.pillCls}` : "";
      return `<span class="pos-game-pill${cls}">${e.label} ${e.count}</span>`;
    }).join("");
  };

  const hasMidStintsP = !player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints) && player.currentSeasonStints.length > 0;
  const c1 = (hasMidStintsP && typeof diffStatObjects === "function")
    ? diffStatObjects(player.current1, player.stintBase1)
    : player.current1;
  const cr1 = calcPitcherRates(c1);
  const curPRole1 = getPitcherRoleInfo(c1, player.posName, player.leagueMode === "MLB", true);
  const curCsBadgeP = renderContractStatusBadgeHtml(getCurrentSeasonContractStatus(player), false);
  document.getElementById("pStatYear1").innerHTML = hasMidStintsP ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("pStatAge1").innerText = player.age;
  document.getElementById("pStatTeam1").innerHTML = (hasMidStintsP
    ? `${tInfo.name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">途中</span>`
    : tInfo.name) + curCsBadgeP;
  const isCurMultiYearP = Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1);
  document.getElementById("pStatSalary1").innerHTML = formatSalaryCellWithContract(player.salary, isCurMultiYearP, hasMidStintsP);
  const curPitchSubHtml = (c1.g || 0) > 0 ? buildPitchSublineHtml(c1, player.posName) : "";
  document.getElementById("pStatG1").innerHTML = `${c1.g}(${c1.gs || 0}) <span class="role-badge ${curPRole1.cls}">${curPRole1.name}</span>${curPitchSubHtml}`;
  document.getElementById("pStatW1").innerText = c1.w;
  document.getElementById("pStatL1").innerText = c1.l;
  document.getElementById("pStatHLD1").innerText = c1.hld;
  document.getElementById("pStatSV1").innerText = c1.sv;
  const fmtSho = (st) => {
    let txt = `${st.sho || 0}`;
    if ((st.perfectGames || 0) > 0) txt += ` <span style="font-size:10px; color:#b7791f; font-weight:bold;">(完全${st.perfectGames})</span>`;
    else if ((st.noHitters || 0) > 0) txt += ` <span style="font-size:10px; color:#c53030; font-weight:bold;">(ノーノー${st.noHitters})</span>`;
    return txt;
  };
  document.getElementById("pStatCG1").innerText = c1.cg;
  document.getElementById("pStatSHO1").innerHTML = fmtSho(c1);
  document.getElementById("pStatIP1").innerText = formatInnings(c1.ipOuts);
  document.getElementById("pStatH1").innerText = c1.h;
  document.getElementById("pStatHR1").innerText = c1.hr;
  document.getElementById("pStatSO1").innerText = c1.so;
  document.getElementById("pStatBB1").innerText = c1.bb + (c1.hbp || 0);
  document.getElementById("pStatR1").innerText = c1.r;
  document.getElementById("pStatER1").innerText = c1.er;
  document.getElementById("pStatERA1").innerText = cr1.era;
  document.getElementById("pStatWHIP1").innerText = cr1.whip;
  document.getElementById("pStatK91").innerText = cr1.k9;
  document.getElementById("pStatWPCT1").innerText = cr1.winPct;

  const car1 = player.career1;
  const carR1 = calcPitcherRates(car1);
  const defBalPit = Number(player.mlbDeferredBalance) || 0;
  document.getElementById("pCareerTotalSalary").innerText = defBalPit > 0
    ? `${formatMoney(player.totalSalary)} (うち後払い残高 ${formatMoney(defBalPit)})`
    : formatMoney(player.totalSalary);
  const careerPitchMap1 = typeof getCareerPitcherRoleGamesMap === "function" ? getCareerPitcherRoleGamesMap(player, { includeCurrent: true }) : null;
  const careerPitchSubHtml = (car1.g || 0) > 0 && careerPitchMap1 ? buildPitchSublineHtml(careerPitchMap1, player.posName) : "";
  document.getElementById("pCareerG1").innerHTML = `${car1.g}(${car1.gs || 0})${careerPitchSubHtml}`;
  document.getElementById("pCareerW1").innerText = car1.w;
  document.getElementById("pCareerL1").innerText = car1.l;
  document.getElementById("pCareerHLD1").innerText = car1.hld;
  document.getElementById("pCareerSV1").innerText = car1.sv;
  document.getElementById("pCareerCG1").innerText = car1.cg;
  document.getElementById("pCareerSHO1").innerHTML = fmtSho(car1);
  document.getElementById("pCareerIP1").innerText = formatInnings(car1.ipOuts);
  document.getElementById("pCareerH1").innerText = car1.h;
  document.getElementById("pCareerHR1").innerText = car1.hr;
  document.getElementById("pCareerSO1").innerText = car1.so;
  document.getElementById("pCareerBB1").innerText = car1.bb + (car1.hbp || 0);
  document.getElementById("pCareerR1").innerText = car1.r;
  document.getElementById("pCareerER1").innerText = car1.er;
  document.getElementById("pCareerERA1").innerText = carR1.era;
  document.getElementById("pCareerWHIP1").innerText = carR1.whip;
  document.getElementById("pCareerK91").innerText = carR1.k9;
  document.getElementById("pCareerWPCT1").innerText = carR1.winPct;
  if (typeof calculateHistoryRecordWAR === "function" && typeof getCareerWARSummary === "function") {
    const curWarP = calculateHistoryRecordWAR({ leagueMode: player.leagueMode || "NPB", posName: player.posName, posKey: player.posKey, stats1: c1 }, player);
    const statWarElP = document.getElementById("pStatWAR1");
    if (statWarElP) statWarElP.innerText = (curWarP && typeof curWarP.war === "number") ? curWarP.war.toFixed(1) : "—";
    const carWarSumP = getCareerWARSummary(player);
    const carWarElP = document.getElementById("pCareerWAR1");
    if (carWarElP) {
      carWarElP.innerText = carWarSumP.total.toFixed(1);
      carWarElP.title = typeof formatCareerWARText === "function" ? formatCareerWARText(carWarSumP) : "";
    }
  }
  document.getElementById("pCareerTitlesCount").innerText = `計 ${player.totalTitles}個`;
  const pitRoleSumEl = document.getElementById("pitcherRoleGamesSummary");
  if (pitRoleSumEl) {
    const carPillsP = careerPitchMap1 ? buildPitchPillsHtml(careerPitchMap1) : "";
    const curPitchMap = (typeof getPitcherRoleGamesMap === "function" && (c1.g || 0) > 0)
      ? getPitcherRoleGamesMap(c1, player.posName)
      : null;
    const curPillsP = curPitchMap ? buildPitchPillsHtml(curPitchMap) : "";
    const showTwSwitchP = typeof shouldShowTwoWayBatTabs === "function" && shouldShowTwoWayBatTabs(player);
    const twSwitchHtmlP = showTwSwitchP ? buildTwoWaySubTabInlineHtml(" margin-left:6px;") : "";
    const shareBtnHtmlP = `<button type="button" onclick="copyCurrentCareerStatsTable(this)" style="margin-left:auto; background:#0f172a; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap;">📋 成績表をコピー</button>`;
    if (!carPillsP && !curPillsP) {
      if ((Array.isArray(player.history) && player.history.length > 0) || showTwSwitchP) {
        const hasHistP = Array.isArray(player.history) && player.history.length > 0;
        pitRoleSumEl.innerHTML = `<div class="pos-games-row" style="width:100%; align-items:center;">${twSwitchHtmlP}${hasHistP ? shareBtnHtmlP : ""}</div>`;
        pitRoleSumEl.style.display = "flex";
      } else {
        pitRoleSumEl.style.display = "none";
        pitRoleSumEl.innerHTML = "";
      }
    } else {
      let pSumHtml = "";
      if (carPillsP) {
        pSumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">⚾ 1軍通算 起用・順序別登板:</span>${carPillsP}${twSwitchHtmlP}${shareBtnHtmlP}</div>`;
      }
      if (curPillsP) {
        pSumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">📌 今季内訳:</span>${curPillsP}${!carPillsP ? `${twSwitchHtmlP}${shareBtnHtmlP}` : ""}</div>`;
      }
      pitRoleSumEl.innerHTML = pSumHtml;
      pitRoleSumEl.style.display = "flex";
    }
  }

  const mViewP = getFilteredMinorViewData(true);
  const c2 = mViewP.cur;
  const cr2 = calcPitcherRates(c2);
  document.getElementById("pStatYear2").innerHTML = hasMidStintsP ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("pStatAge2").innerText = player.age;
  const basePTeam2Name = mViewP.curLevelTag ? `${tInfo.name} (${mViewP.curLevelTag})` : tInfo.name;
  document.getElementById("pStatTeam2").innerHTML = (hasMidStintsP
    ? `${basePTeam2Name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">移籍後</span>`
    : basePTeam2Name) + curCsBadgeP;
  document.getElementById("pStatG2").innerText = `${c2.g}試合`;
  document.getElementById("pStatW2").innerText = c2.w;
  document.getElementById("pStatL2").innerText = c2.l;
  document.getElementById("pStatSV2").innerText = c2.sv;
  document.getElementById("pStatIP2").innerText = formatInnings(c2.ipOuts);
  document.getElementById("pStatH2").innerText = c2.h;
  document.getElementById("pStatHR2").innerText = c2.hr;
  document.getElementById("pStatSO2").innerText = c2.so;
  document.getElementById("pStatBB2").innerText = c2.bb + (c2.hbp || 0);
  document.getElementById("pStatER2").innerText = c2.er;
  document.getElementById("pStatERA2").innerText = cr2.era;
  document.getElementById("pStatWHIP2").innerText = cr2.whip;
  document.getElementById("pStatK92").innerText = cr2.k9;

  const car2 = mViewP.car;
  const carR2 = calcPitcherRates(car2);
  const totalFarmTitles = (player.history || []).reduce((acc, h) => acc + (h.farmTitles ? h.farmTitles.length : 0), 0);
  document.getElementById("pCareerG2").innerText = `${car2.g}試合`;
  document.getElementById("pCareerW2").innerText = car2.w;
  document.getElementById("pCareerL2").innerText = car2.l;
  document.getElementById("pCareerSV2").innerText = car2.sv;
  document.getElementById("pCareerIP2").innerText = formatInnings(car2.ipOuts);
  document.getElementById("pCareerH2").innerText = car2.h;
  document.getElementById("pCareerHR2").innerText = car2.hr;
  document.getElementById("pCareerSO2").innerText = car2.so;
  document.getElementById("pCareerBB2").innerText = car2.bb + (car2.hbp || 0);
  document.getElementById("pCareerER2").innerText = car2.er;
  document.getElementById("pCareerERA2").innerText = carR2.era;
  document.getElementById("pCareerWHIP2").innerText = carR2.whip;
  document.getElementById("pCareerK92").innerText = carR2.k9;
  document.getElementById("pCareerFarmTitlesCount").innerText = `計 ${totalFarmTitles}個`;

  const tbody1 = document.getElementById("pHistoryTableBody1");
  if (tbody1) {
    tbody1.innerHTML = "";
    const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}), ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {}) };
    const inProgressStintsP = hasMidStintsP
      ? player.currentSeasonStints.map((st, idx) => ({ ...st, isContinuationStint: idx > 0, _isInProgressStint: true }))
      : [];
    const buildPitcherSeasonList = (rawList) => {
      const out = [];
      const byYear = {};
      rawList.forEach(item => {
        if (!item) return;
        const yk = `${item.year || ""}_${resolveRowLeagueMode(item)}`;
        if (!byYear[yk]) { byYear[yk] = []; out.push(byYear[yk]); }
        byYear[yk].push(item);
      });
      const flat = [];
      out.forEach(items => {
        if (items.length >= 2 && items.every(x => !x._isInProgressStint)) {
          const totS = createStatObject(true);
          let totWar = 0, hasWar = false, totSal = 0;
          const totTitles = [];
          items.forEach(st => {
            const s = st.stats1 || {};
            Object.keys(totS).forEach(k => { totS[k] += (s[k] || 0); });
            totSal = Math.max(totSal, st.salary || 0);
            const wVal = typeof st.war === "number" ? st.war : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(st, player)?.war : null);
            if (typeof wVal === "number") { totWar += wVal; hasWar = true; }
            if (Array.isArray(st.titles)) totTitles.push(...st.titles);
          });
          const lastSt = items[items.length - 1];
          flat.push({
            ...items[0],
            isSeasonTotalRow: true,
            isContinuationStint: false,
            teamName: `${items.length}球団計`,
            teamRank: lastSt.teamRank,
            posName: lastSt.posName || items[0].posName,
            salary: totSal,
            stats1: totS,
            war: hasWar ? Number(totWar.toFixed(1)) : null,
            titles: totTitles
          });
          items.forEach((st, idx) => {
            flat.push({
              ...st,
              isContinuationStint: true,
              stintSubLabel: idx === 0 ? "移籍前" : (idx === items.length - 1 ? "移籍後" : "途中")
            });
          });
        } else {
          items.forEach(st => flat.push(st));
        }
      });
      return flat;
    };
    const pHistList = Array.isArray(player.history) ? player.history : [];
    buildPitcherSeasonList([...pHistList, ...inProgressStintsP]).forEach(h => {
      if (!h || !h.stats1) return;
      const s1 = h.stats1;
      const r = calcPitcherRates(s1);
      let tBg = h.isSeasonTotalRow ? "#334155" : (h.teamName === "MLB" ? "#1a365d" : "#4a5568");
      if (!h.isSeasonTotalRow) {
        for (let k in allTeams) {
          const tm = allTeams[k];
          if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) { tBg = tm.bg; break; }
        }
      }
      const isRowMLB = !h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB");
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const rowRole = getPitcherRoleInfo(s1, h.posName, isRowMLB, false, { age: h.age, ovr: h.ovr });
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">MLB</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTag = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagRow1 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${h.stintSubLabel ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}${csTagRow1}`;
      const pBadgeHtml = `<span style="font-size:10px; background:#e2e8f0; color:#4a5568; padding:2px 4px; border-radius:3px; margin-left:3px;">${h.posName}</span>`;
      const yearCellP1 = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const salaryCellP1 = formatSalaryCellWithContract(h.salary, Boolean(h.isMultiYear), Boolean(h.isContinuationStint));
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));
      const hPitchSubHtml = (s1.g || 0) > 0 ? buildPitchSublineHtml(s1, h.posName || "") : "";
      tr.innerHTML = `
        <td>${yearCellP1}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td class="money-text">${salaryCellP1}</td>
        <td>${s1.g}(${s1.gs || 0}) <span class="role-badge ${rowRole.cls}">${rowRole.name}</span>${pBadgeHtml}${hPitchSubHtml}</td>
        <td>${s1.w}</td>
        <td>${s1.l}</td>
        <td>${s1.hld}</td>
        <td>${s1.sv}</td>
        <td>${s1.cg}</td>
        <td>${fmtSho(s1)}</td>
        <td>${formatInnings(s1.ipOuts)}</td>
        <td>${s1.h}</td>
        <td>${s1.hr}</td>
        <td>${s1.so}</td>
        <td>${s1.bb + (s1.hbp || 0)}</td>
        <td>${s1.r}</td>
        <td>${s1.er}</td>
        <td>${r.era}</td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${r.winPct}</td>
        <td style="font-weight:bold; color:${(() => { const w = typeof h.war === "number" ? h.war : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(h, player)?.war : null); return w === null ? "#64748b" : (w >= 4.0 ? "#1d4ed8" : (w < 0 ? "#c53030" : "#1e293b")); })()};">${(() => { const w = typeof h.war === "number" ? h.war : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(h, player)?.war : null); return typeof w === "number" ? w.toFixed(1) : "—"; })()}</td>
        <td>${h.vComeback ? `<span class="season-award-tag is-comeback" title="長期スランプから脱出し翌季見事なV字復活">✨ V字復活</span>` : ""}${(h.vComeback && (!h.titles || h.titles.length === 0)) ? "" : renderTitles(h.titles)}</td>
      `;
      tbody1.appendChild(tr);
    });
  }

  const tbody2 = document.getElementById("pHistoryTableBody2");
  if (tbody2) {
    const allTeamsP2 = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}), ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {}) };
    tbody2.innerHTML = "";
    mViewP.rows.forEach(({ h, st: s2, levelTag }) => {
      if (!h || !s2) return;
      const r = calcPitcherRates(s2);
      let tBg = h.isSeasonTotalRow ? "#334155" : (h.teamName === "MLB" ? "#1a365d" : "#4a5568");
      if (!h.isSeasonTotalRow) {
        for (let k in allTeamsP2) {
          const tm = allTeamsP2[k];
          if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) { tBg = tm.bg; break; }
        }
      }
      const isRowMLB = (!h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB"))
        || (h.isSeasonTotalRow && (h.leagueMode === "MLB" || Boolean(levelTag)));
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">${levelTag ? levelTag : "MLB"}</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTagP2 = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagP2 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${(h.stintSubLabel && !h._isInProgressStint) ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTagP2}${csTagP2}`;
      const yearCellP2 = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));
      tr.innerHTML = `
        <td>${yearCellP2}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td>${s2.g}試合</td>
        <td>${s2.w}</td>
        <td>${s2.l}</td>
        <td>${s2.sv}</td>
        <td>${formatInnings(s2.ipOuts)}</td>
        <td>${s2.h}</td>
        <td>${s2.hr}</td>
        <td>${s2.so}</td>
        <td>${s2.bb + (s2.hbp || 0)}</td>
        <td>${s2.er}</td>
        <td>${r.era}</td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${renderTitles(h.farmTitles)}</td>
      `;
      tbody2.appendChild(tr);
    });
  }

  const curLgClsP = getCareerRowLeagueClass(player.leagueMode, tInfo && tInfo.name, false);
  document.querySelectorAll("#tablePitcher1 .current-row, #tablePitcher2 .current-row").forEach(row => {
    setRowLeagueBarClass(row, curLgClsP);
  });
  decorateCareerStatsTable(document.getElementById("tablePitcher1"), "pitcher1");
  decorateCareerStatsTable(document.getElementById("tablePitcher2"), "pitcher2");
}

function updateTwoWayBatterTables(tInfo) {
  if (!player || !shouldShowTwoWayBatTabs(player)) return;
  const table1 = document.getElementById("tableTwoWayBat1");
  const table2 = document.getElementById("tableTwoWayBat2");
  if (!table1 && !table2) return;

  const normalizeBatStat = (raw) => ({ ...createStatObject(false), ...(raw && typeof raw === "object" ? raw : {}) });
  const posNameMapTw = { C: "捕手", "1B": "一塁手", "2B": "二塁手", "3B": "三塁手", SS: "遊撃手", OF: "外野手", DH: "指名打者" };
  const resolveTwoWayPosInfo = (stObj, fallbackKey) => {
    const s = stObj || {};
    const fieldG = (s.gC || 0) + (s.g1B || 0) + (s.g2B || 0) + (s.g3B || 0) + (s.gSS || 0) + (s.gOF || 0);
    const rawKey = fallbackKey || player.batPosKey || "DH";
    const posKey = fieldG > 0
      ? (["C", "1B", "2B", "3B", "SS", "OF"].includes(rawKey) ? rawKey : "OF")
      : ((s.dhG || 0) > 0 ? "DH" : (["C", "1B", "2B", "3B", "SS", "OF", "DH"].includes(rawKey) ? rawKey : "DH"));
    return { posKey, posName: posNameMapTw[posKey] || "指名打者" };
  };
  const makeTwoWayBatCtx = (posInfo, statsSnap, teamKey) => ({
    ...player,
    isPitcher: false,
    posKey: posInfo.posKey,
    posName: posInfo.posName,
    stats: statsSnap || player.batStats || {},
    statsSnapshot: statsSnap || player.batStats || {},
    teamKey: teamKey || player.teamKey
  });

  const formatSbCellHtml = (st, r) => {
    const sb = (st && st.sb) || 0;
    const sbAtt = sb + ((st && st.batterCs) || 0);
    return sbAtt > 0 ? `${sb} <span style="font-size:10px; color:#64748b;">(${r.sbPct})</span>` : `${sb}`;
  };
  const formatWarBreakdownTitle = (bd) => `打撃: ${bd.bat.toFixed(1)} / 走塁: ${bd.bsr.toFixed(1)} / 守備: ${bd.fld.toFixed(1)}（※合計WARには代替水準の加算が含まれます）`;
  const formatWarBreakdownHtml = (warVal, bd) => {
    if (typeof warVal !== "number") return "—";
    if (!bd) return warVal.toFixed(1);
    return `${warVal.toFixed(1)}<div style="font-size:9.5px; color:#64748b; line-height:1.1;">打${bd.bat.toFixed(1)}/走${bd.bsr.toFixed(1)}/守${bd.fld.toFixed(1)}</div>`;
  };
  const buildPosSublineHtml = (posMapOrStats, fallbackPosKey, fallbackPosName) => {
    if (typeof formatBatterPosGamesText !== "function") return "";
    const compactTxt = formatBatterPosGamesText(posMapOrStats, fallbackPosKey, fallbackPosName, { compact: true });
    if (!compactTxt) return "";
    const fullTxt = formatBatterPosGamesText(posMapOrStats, fallbackPosKey, fallbackPosName, { compact: false });
    return `<div class="pos-subline" title="ポジション別出場: ${fullTxt}">${compactTxt}</div>`;
  };
  const buildPosPillsHtml = (posMap) => {
    if (typeof getBatterPosGamesEntries !== "function") return "";
    const entries = getBatterPosGamesEntries(posMap);
    if (entries.length === 0) return "";
    return entries.map(e => {
      const cls = e.key === "DH" ? " is-dh" : (e.key === "PH" ? " is-ph" : "");
      return `<span class="pos-game-pill${cls}">${e.label} ${e.count}</span>`;
    }).join("");
  };

  const hasMidStints = !player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints) && player.currentSeasonStints.length > 0;
  const rawBatCur1 = normalizeBatStat(player.batCurrent1);
  const curDisplay1 = (hasMidStints && player.batStintBase1 && typeof diffStatObjects === "function")
    ? normalizeBatStat(diffStatObjects(rawBatCur1, player.batStintBase1))
    : rawBatCur1;
  const curRates1 = calcRates(curDisplay1);
  const curPA1 = curDisplay1.ab + curDisplay1.bb + curDisplay1.hbp + curDisplay1.sf;
  const curPosInfo1 = resolveTwoWayPosInfo(curDisplay1, player.batPosKey);
  const curBatOvr = typeof getTwoWayBatOvr === "function" ? getTwoWayBatOvr(player) : getPlayerOvr(player);
  const curRole1 = getRoleInfo(curDisplay1.ab, curDisplay1.bb, curDisplay1.hbp, curDisplay1.sf, player.leagueMode === "MLB", curDisplay1, "", { posName: curPosInfo1.posName, age: player.age, ovr: curBatOvr, isCurrent: true });

  const curCsBadgeTw = renderContractStatusBadgeHtml(getCurrentSeasonContractStatus(player), false);
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

  setHtml("twBatStatYear1", hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear);
  setText("twBatStatAge1", player.age);
  setHtml("twBatStatTeam1", (hasMidStints
    ? `${tInfo.name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">途中</span>`
    : tInfo.name) + curCsBadgeTw);
  const isCurMultiYearTw = Boolean(player.isMultiYearContract && (player.contractYearsLeft || 0) >= 1);
  setHtml("twBatStatSalary1", formatSalaryCellWithContract(player.salary, isCurMultiYearTw, hasMidStints));
  const curPosSubHtml = (curDisplay1.g || 0) > 0 ? buildPosSublineHtml(curDisplay1, curPosInfo1.posKey, curPosInfo1.posName) : "";
  setHtml("twBatStatGPPA1", `${curDisplay1.g} / ${curPA1} <span class="role-badge ${curRole1.cls}">${curRole1.name}</span>${curPosSubHtml}`);
  setText("twBatStatAB1", curDisplay1.ab);
  setText("twBatStatH1", curDisplay1.h);
  setText("twBatStat2B1", curDisplay1.double);
  setText("twBatStat3B1", curDisplay1.triple);
  setText("twBatStatHR1", curDisplay1.hr);
  setText("twBatStatRBI1", curDisplay1.rbi);
  setText("twBatStatBB1", curDisplay1.bb);
  setText("twBatStatHBP1", curDisplay1.hbp);
  setText("twBatStatSO1", curDisplay1.so);
  setText("twBatStatGDP1", curDisplay1.gdp);
  setHtml("twBatStatSB1", formatSbCellHtml(curDisplay1, curRates1));
  setText("twBatStatAVG1", curRates1.avg);
  setText("twBatStatRISP1", curRates1.risp);
  setText("twBatStatOBP1", curRates1.obp);
  setText("twBatStatSLG1", curRates1.slg);
  setText("twBatStatOPS1", curRates1.ops);
  setText("twBatStatE1", curPosInfo1.posKey === "DH" ? "-" : curDisplay1.e);
  setHtml("twBatStatUZR1", renderUZRCellHtml(curDisplay1, curPosInfo1.posKey, false));
  setText("twBatStatCSPCT1", curPosInfo1.posKey === "C" ? curRates1.csPct : "-");

  const batCar1 = normalizeBatStat(player.batCareer1);
  const carRates1 = calcRates(batCar1);
  const carPA1 = batCar1.ab + batCar1.bb + batCar1.hbp + batCar1.sf;
  const carPosInfo1 = resolveTwoWayPosInfo(batCar1, player.batPosKey);
  const defBalTw = Number(player.mlbDeferredBalance) || 0;
  setText("twBatCareerTotalSalary", defBalTw > 0
    ? `${formatMoney(player.totalSalary)} (うち後払い残高 ${formatMoney(defBalTw)})`
    : formatMoney(player.totalSalary));

  let careerPosMap1 = null;
  if (typeof getBatterPosGamesMap === "function" && typeof mergeBatterPosGamesMaps === "function") {
    careerPosMap1 = { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 };
    (player.history || []).forEach(h => {
      if (!h || !h.batStats1 || !hasTwoWayBatStatRecord(h.batStats1)) return;
      const hp = resolveTwoWayPosInfo(h.batStats1, h.batPosKey);
      mergeBatterPosGamesMaps(careerPosMap1, getBatterPosGamesMap(h.batStats1, hp.posKey, hp.posName));
    });
    if (!player.isRetired && !player._inOffseasonWrap && (rawBatCur1.g || 0) > 0) {
      const cp = resolveTwoWayPosInfo(rawBatCur1, player.batPosKey);
      mergeBatterPosGamesMaps(careerPosMap1, getBatterPosGamesMap(rawBatCur1, cp.posKey, cp.posName));
    }
  }
  const careerPosSubHtml = (batCar1.g || 0) > 0 && careerPosMap1 ? buildPosSublineHtml(careerPosMap1, carPosInfo1.posKey, carPosInfo1.posName) : "";
  setHtml("twBatCareerGPPA1", `${batCar1.g} / ${carPA1}${careerPosSubHtml}`);
  setText("twBatCareerAB1", batCar1.ab);
  setText("twBatCareerH1", batCar1.h);
  setText("twBatCareer2B1", batCar1.double);
  setText("twBatCareer3B1", batCar1.triple);
  setText("twBatCareerHR1", batCar1.hr);
  setText("twBatCareerRBI1", batCar1.rbi);
  setText("twBatCareerBB1", batCar1.bb);
  setText("twBatCareerHBP1", batCar1.hbp);
  setText("twBatCareerSO1", batCar1.so);
  setText("twBatCareerGDP1", batCar1.gdp);
  setHtml("twBatCareerSB1", formatSbCellHtml(batCar1, carRates1));
  setText("twBatCareerAVG1", carRates1.avg);
  setText("twBatCareerRISP1", carRates1.risp);
  setText("twBatCareerOBP1", carRates1.obp);
  setText("twBatCareerSLG1", carRates1.slg);
  setText("twBatCareerOPS1", carRates1.ops);
  setText("twBatCareerE1", carPosInfo1.posKey === "DH" && (batCar1.e || 0) === 0 ? "-" : batCar1.e);
  setHtml("twBatCareerUZR1", renderUZRCellHtml(batCar1, carPosInfo1.posKey, true));
  setText("twBatCareerCSPCT1", carPosInfo1.posKey === "C" ? carRates1.csPct : "-");

  if (typeof calculateBatterWARBreakdown === "function") {
    const curLg = player.leagueMode || "NPB";
    const curBatCtx = makeTwoWayBatCtx(curPosInfo1, player.batStats, player.teamKey);
    const curWarBd = (typeof WAR_LEAGUE_CONSTANTS !== "undefined" && WAR_LEAGUE_CONSTANTS[curLg])
      ? calculateBatterWARBreakdown(curDisplay1, curBatCtx, curLg)
      : null;
    const statWarElTw = document.getElementById("twBatStatWAR1");
    if (statWarElTw) {
      const curWarVal = curWarBd ? curWarBd.total : null;
      statWarElTw.innerHTML = formatWarBreakdownHtml(curWarVal, curWarBd);
      statWarElTw.title = curWarBd ? formatWarBreakdownTitle(curWarBd) : "";
    }

    let carBat = 0, carBsr = 0, carFld = 0, carTotalWar = 0, hasCarBd = false;
    const byLeagueWar = { NPB: 0, MLB: 0, KBO: 0, CPBL: 0 };
    const playedWarLeagues = new Set();
    const addCarWarBd = (bd, lg, savedBatWar) => {
      if (bd) {
        carBat += bd.bat; carBsr += bd.bsr; carFld += bd.fld; hasCarBd = true;
      }
      const wVal = (typeof savedBatWar === "number" && !Number.isNaN(savedBatWar))
        ? savedBatWar
        : (bd ? bd.total : null);
      if (typeof wVal === "number" && !Number.isNaN(wVal)) {
        carTotalWar = Math.round((carTotalWar + wVal) * 10) / 10;
        if (byLeagueWar[lg] !== undefined) {
          byLeagueWar[lg] = Math.round((byLeagueWar[lg] + wVal) * 10) / 10;
          playedWarLeagues.add(lg);
        }
      }
    };
    (player.history || []).forEach(h => {
      if (!h || !h.batStats1 || !hasTwoWayBatStatRecord(h.batStats1)) return;
      const rawTeamName = String(h.teamName || "");
      if (rawTeamName.includes("兵役") || rawTeamName.includes("尚武")) return;
      const lg = h.leagueMode || "NPB";
      if (typeof WAR_LEAGUE_CONSTANTS === "undefined" || !WAR_LEAGUE_CONSTANTS[lg]) return;
      const hPos = resolveTwoWayPosInfo(h.batStats1, h.batPosKey);
      const hCtx = makeTwoWayBatCtx(hPos, h.batStatsSnapshot || player.batStats, h.teamKey);
      const bd = calculateBatterWARBreakdown(h.batStats1, hCtx, lg);
      addCarWarBd(bd, lg, h.batWar);
    });
    if (!player._inOffseasonWrap && !player.isRetired && hasTwoWayBatStatRecord(rawBatCur1) && typeof WAR_LEAGUE_CONSTANTS !== "undefined" && WAR_LEAGUE_CONSTANTS[curLg]) {
      const curFullPos = resolveTwoWayPosInfo(rawBatCur1, player.batPosKey);
      const curFullCtx = makeTwoWayBatCtx(curFullPos, player.batStats, player.teamKey);
      const curFullBd = calculateBatterWARBreakdown(rawBatCur1, curFullCtx, curLg);
      addCarWarBd(curFullBd, curLg, null);
    }
    const carBd = hasCarBd ? { bat: carBat, bsr: carBsr, fld: carFld } : null;
    const carWarElTw = document.getElementById("twBatCareerWAR1");
    if (carWarElTw) {
      carWarElTw.innerHTML = formatWarBreakdownHtml(carTotalWar, carBd);
      const activeLgs = ["NPB", "MLB", "KBO", "CPBL"].filter(lg => playedWarLeagues.has(lg));
      const baseCarTitle = typeof formatCareerWARText === "function"
        ? formatCareerWARText({ total: carTotalWar, byLeague: byLeagueWar, activeLeagues: activeLgs })
        : "";
      carWarElTw.title = carBd
        ? (baseCarTitle ? `${formatWarBreakdownTitle(carBd)} | ${baseCarTitle}` : formatWarBreakdownTitle(carBd))
        : baseCarTitle;
    }
  }
  setText("twBatCareerTitlesCount", `計 ${player.totalTitles}個`);

  const batPosSumEl = document.getElementById("twBatPosGamesSummary");
  if (batPosSumEl) {
    const carPills = careerPosMap1 ? buildPosPillsHtml(careerPosMap1) : "";
    const curPosMap = (typeof getBatterPosGamesMap === "function" && (curDisplay1.g || 0) > 0)
      ? getBatterPosGamesMap(curDisplay1, curPosInfo1.posKey, curPosInfo1.posName)
      : null;
    const curPills = curPosMap ? buildPosPillsHtml(curPosMap) : "";
    const twSwitchHtmlB = buildTwoWaySubTabInlineHtml(" margin-left:6px;");
    const shareBtnHtml = `<button type="button" onclick="copyCurrentCareerStatsTable(this)" style="margin-left:auto; background:#0f172a; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap;">📋 成績表をコピー</button>`;
    if (!carPills && !curPills) {
      const hasBatHist1 = Array.isArray(player.history) && player.history.some(h => h && hasTwoWayBatStatRecord(h.batStats1));
      batPosSumEl.innerHTML = `<div class="pos-games-row" style="width:100%; align-items:center;">${twSwitchHtmlB}${hasBatHist1 ? shareBtnHtml : ""}</div>`;
      batPosSumEl.style.display = "flex";
    } else {
      let sumHtml = "";
      if (carPills) {
        sumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">🛡️ 1軍通算 ポジション別出場:</span>${carPills}${twSwitchHtmlB}${shareBtnHtml}</div>`;
      }
      if (curPills) {
        sumHtml += `<div class="pos-games-row" style="width:100%; align-items:center;"><span class="pos-games-label">📌 今季内訳:</span>${curPills}${!carPills ? `${twSwitchHtmlB}${shareBtnHtml}` : ""}</div>`;
      }
      batPosSumEl.innerHTML = sumHtml;
      batPosSumEl.style.display = "flex";
    }
  }

  // 2軍・今季行／通算行
  const rawBatCur2 = normalizeBatStat(player.batCurrent2);
  const curDisplay2 = (hasMidStints && player.batStintBase2 && typeof diffStatObjects === "function")
    ? normalizeBatStat(diffStatObjects(rawBatCur2, player.batStintBase2))
    : rawBatCur2;
  const curRates2 = calcRates(curDisplay2);
  setHtml("twBatStatYear2", hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear);
  setText("twBatStatAge2", player.age);
  const curLvlTag2 = (player.leagueMode === "MLB" && Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0)
    ? player.mlbMinorSeasonHistory.join("→")
    : "";
  const baseTeam2Name = curLvlTag2 ? `${tInfo.name} (${curLvlTag2})` : tInfo.name;
  setHtml("twBatStatTeam2", (hasMidStints
    ? `${baseTeam2Name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">移籍後</span>`
    : baseTeam2Name) + curCsBadgeTw);
  setText("twBatStatG2", `${curDisplay2.g}試合`);
  setText("twBatStatAB2", curDisplay2.ab);
  setText("twBatStatH2", curDisplay2.h);
  setText("twBatStat2B2", curDisplay2.double);
  setText("twBatStat3B2", curDisplay2.triple);
  setText("twBatStatHR2", curDisplay2.hr);
  setText("twBatStatRBI2", curDisplay2.rbi);
  setText("twBatStatBB2", curDisplay2.bb + curDisplay2.hbp);
  setText("twBatStatSO2", curDisplay2.so);
  setHtml("twBatStatSB2", formatSbCellHtml(curDisplay2, curRates2));
  setText("twBatStatAVG2", curRates2.avg);
  setText("twBatStatRISP2", curRates2.risp);
  setText("twBatStatOBP2", curRates2.obp);
  setText("twBatStatSLG2", curRates2.slg);
  setText("twBatStatOPS2", curRates2.ops);

  const batCar2 = normalizeBatStat(player.batCareer2);
  const carRates2 = calcRates(batCar2);
  const totalFarmTitles = (player.history || []).reduce((acc, h) => acc + (h.farmTitles ? h.farmTitles.length : 0), 0);
  setText("twBatCareerG2", `${batCar2.g}試合`);
  setText("twBatCareerAB2", batCar2.ab);
  setText("twBatCareerH2", batCar2.h);
  setText("twBatCareer2B2", batCar2.double);
  setText("twBatCareer3B2", batCar2.triple);
  setText("twBatCareerHR2", batCar2.hr);
  setText("twBatCareerRBI2", batCar2.rbi);
  setText("twBatCareerBB2", batCar2.bb + batCar2.hbp);
  setText("twBatCareerSO2", batCar2.so);
  setHtml("twBatCareerSB2", formatSbCellHtml(batCar2, carRates2));
  setText("twBatCareerAVG2", carRates2.avg);
  setText("twBatCareerRISP2", carRates2.risp);
  setText("twBatCareerOBP2", carRates2.obp);
  setText("twBatCareerSLG2", carRates2.slg);
  setText("twBatCareerOPS2", carRates2.ops);
  setText("twBatCareerFarmTitlesCount", `計 ${totalFarmTitles}個`);

  const allTeamsTw = {
    ...teamsData,
    ...mlbTeamsData,
    ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}),
    ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}),
    ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}),
    ...(typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : {})
  };
  const lookupTeamBg = (h) => {
    if (h.isSeasonTotalRow) return "#334155";
    let tBg = h.teamName === "MLB" ? "#1a365d" : "#4a5568";
    for (let k in allTeamsTw) {
      const tm = allTeamsTw[k];
      if (tm && (tm.name === h.teamName || tm.fullName === h.teamName || (Array.isArray(tm.legacyNames) && tm.legacyNames.includes(h.teamName)))) {
        tBg = tm.bg;
        break;
      }
    }
    return tBg;
  };

  const inProgressStintsTw = hasMidStints
    ? player.currentSeasonStints.map((st, idx) => ({ ...st, isContinuationStint: idx > 0, _isInProgressStint: true }))
    : [];
  const histAllTw = [...(Array.isArray(player.history) ? player.history : []), ...inProgressStintsTw];

  // 1軍・年度別履歴行
  const tbody1 = document.getElementById("twBatHistoryTableBody1");
  if (tbody1) {
    tbody1.innerHTML = "";
    const rawBatHist1 = histAllTw.filter(h => h && hasTwoWayBatStatRecord(h.batStats1));
    const grouped1 = [];
    const byYear1 = {};
    rawBatHist1.forEach(item => {
      const yKey = `${item.year || ""}_${resolveRowLeagueMode(item)}`;
      if (!byYear1[yKey]) {
        byYear1[yKey] = [];
        grouped1.push(byYear1[yKey]);
      }
      byYear1[yKey].push(item);
    });
    const flat1 = [];
    grouped1.forEach(items => {
      if (items.length >= 2 && items.every(x => !x._isInProgressStint)) {
        const totStats = createStatObject(false);
        let totWar = 0, hasWar = false, totSal = 0;
        const totTitles = [];
        const totPosMap = (typeof getBatterPosGamesMap === "function" && typeof mergeBatterPosGamesMaps === "function")
          ? { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 }
          : null;
        items.forEach(st => {
          const bs = normalizeBatStat(st.batStats1);
          Object.keys(totStats).forEach(k => { totStats[k] += (bs[k] || 0); });
          if (totPosMap) {
            const sp = resolveTwoWayPosInfo(bs, st.batPosKey);
            mergeBatterPosGamesMaps(totPosMap, getBatterPosGamesMap(bs, sp.posKey, sp.posName));
          }
          totSal = Math.max(totSal, st.salary || 0);
          let wVal = (typeof st.batWar === "number" && !Number.isNaN(st.batWar)) ? st.batWar : null;
          if (wVal === null && typeof calculateHistoryRecordWAR === "function") {
            const cw = calculateHistoryRecordWAR(st, player);
            if (cw && typeof cw.batWar === "number") wVal = cw.batWar;
          }
          if (typeof wVal === "number") { totWar += wVal; hasWar = true; }
          if (Array.isArray(st.titles)) totTitles.push(...st.titles);
        });
        if (totPosMap && typeof BATTER_POS_GAME_META !== "undefined") {
          BATTER_POS_GAME_META.forEach(m => { totStats[m.field] = totPosMap[m.key] || 0; });
        }
        const lastSt = items[items.length - 1];
        flat1.push({
          ...items[0],
          isSeasonTotalRow: true,
          stintTeamCount: items.length,
          isContinuationStint: false,
          teamName: `${items.length}球団計`,
          teamRank: lastSt.teamRank,
          batPosKey: lastSt.batPosKey || items[0].batPosKey || player.batPosKey || "DH",
          salary: totSal,
          batStats1: totStats,
          batWar: hasWar ? Number(totWar.toFixed(1)) : null,
          titles: totTitles
        });
        items.forEach((st, idx) => {
          flat1.push({
            ...st,
            isContinuationStint: true,
            stintSubLabel: idx === 0 ? "移籍前" : (idx === items.length - 1 ? "移籍後" : "途中")
          });
        });
      } else {
        items.forEach(st => flat1.push(st));
      }
    });

    flat1.forEach(h => {
      const s1 = normalizeBatStat(h.batStats1);
      const r = calcRates(s1);
      const pa = s1.ab + s1.bb + s1.hbp + s1.sf;
      const hPos = resolveTwoWayPosInfo(s1, h.batPosKey);
      const isRowMLB = !h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB");
      const role = getRoleInfo(s1.ab, s1.bb, s1.hbp, s1.sf, isRowMLB, s1, "", { posName: hPos.posName, age: h.age, ovr: h.batOvr ?? h.ovr, isCurrent: false });
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));

      const tBg = lookupTeamBg(h);
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">MLB</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTag = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagRow1 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${h.stintSubLabel ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}${csTagRow1}`;
      const pBadgeHtml = `<span style="font-size:10px; background:#e2e8f0; color:#4a5568; padding:2px 4px; border-radius:3px; margin-left:3px;">${hPos.posName}</span>`;
      const yearCell = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const salaryCell = formatSalaryCellWithContract(h.salary, Boolean(h.isMultiYear), Boolean(h.isContinuationStint));

      const hLg = resolveRowLeagueMode(h);
      const hCtxP = makeTwoWayBatCtx(hPos, h.batStatsSnapshot || player.batStats, h.teamKey);
      const hWarBd = (typeof calculateBatterWARBreakdown === "function" && typeof WAR_LEAGUE_CONSTANTS !== "undefined" && WAR_LEAGUE_CONSTANTS[hLg])
        ? calculateBatterWARBreakdown(s1, hCtxP, hLg)
        : null;
      const hWarVal = (typeof h.batWar === "number" && !Number.isNaN(h.batWar))
        ? h.batWar
        : (hWarBd ? hWarBd.total : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(h, player)?.batWar ?? null : null));
      const hWarColor = (hWarVal === null || typeof hWarVal !== "number") ? "#64748b" : (hWarVal >= 4.0 ? "#1d4ed8" : (hWarVal < 0 ? "#c53030" : "#1e293b"));
      const hWarTitleAttr = hWarBd ? ` title="${formatWarBreakdownTitle(hWarBd)}"` : "";
      const hPosSubHtml = (s1.g || 0) > 0 ? buildPosSublineHtml(s1, hPos.posKey, hPos.posName) : "";

      tr.innerHTML = `
        <td>${yearCell}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td class="money-text">${salaryCell}</td>
        <td>${s1.g} / ${pa} <span class="role-badge ${role.cls}">${role.name}</span>${pBadgeHtml}${hPosSubHtml}</td>
        <td>${s1.ab}</td>
        <td>${s1.h}</td>
        <td>${s1.double}</td>
        <td>${s1.triple}</td>
        <td>${s1.hr}</td>
        <td>${s1.rbi}</td>
        <td>${s1.bb}</td>
        <td>${s1.hbp}</td>
        <td>${s1.so}</td>
        <td>${s1.gdp}</td>
        <td>${formatSbCellHtml(s1, r)}</td>
        <td>${r.avg}</td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td>${r.ops}</td>
        <td>${hPos.posKey === "DH" ? "-" : s1.e}</td>
        <td>${renderUZRCellHtml(s1, hPos.posKey, false)}</td>
        <td>${hPos.posKey === "C" ? r.csPct : "-"}</td>
        <td style="font-weight:bold; color:${hWarColor};"${hWarTitleAttr}>${formatWarBreakdownHtml(hWarVal, hWarBd)}</td>
        <td>${h.vComeback ? `<span class="season-award-tag is-comeback" title="長期スランプから脱出し翌季見事なV字復活">✨ V字復活</span>` : ""}${(h.vComeback && (!h.titles || h.titles.length === 0)) ? "" : renderTitles(h.titles)}</td>
      `;
      tbody1.appendChild(tr);
    });
  }

  // 2軍・年度別履歴行
  const tbody2 = document.getElementById("twBatHistoryTableBody2");
  if (tbody2) {
    tbody2.innerHTML = "";
    const rawBatHist2 = histAllTw.filter(h => h && hasTwoWayBatStatRecord(h.batStats2));
    const grouped2 = [];
    const byYear2 = {};
    rawBatHist2.forEach(item => {
      const yKey = `${item.year || ""}_${resolveRowLeagueMode(item)}`;
      if (!byYear2[yKey]) {
        byYear2[yKey] = [];
        grouped2.push(byYear2[yKey]);
      }
      byYear2[yKey].push(item);
    });
    const flat2 = [];
    grouped2.forEach(items => {
      if (items.length >= 2 && items.every(x => !x._isInProgressStint)) {
        const totStats2 = createStatObject(false);
        const totFarmTitles = [];
        const lvlSet = new Set();
        const levelOrder = ["R", "1A", "2A", "3A"];
        items.forEach(st => {
          const bs2 = normalizeBatStat(st.batStats2);
          Object.keys(totStats2).forEach(k => { totStats2[k] += (bs2[k] || 0); });
          if (Array.isArray(st.farmTitles)) totFarmTitles.push(...st.farmTitles);
          if (st.minorLevelLabel) {
            String(st.minorLevelLabel).split("→").forEach(lv => {
              const trimmed = lv.trim();
              if (trimmed) lvlSet.add(trimmed);
            });
          }
        });
        const mergedLvl = levelOrder.filter(lv => lvlSet.has(lv)).join("→") || Array.from(lvlSet).join("→");
        const lastItem = items[items.length - 1];
        flat2.push({
          h: {
            ...items[0],
            leagueMode: items.every(it => it.leagueMode === "MLB") ? "MLB" : (lastItem.leagueMode || items[0].leagueMode),
            isSeasonTotalRow: true,
            stintTeamCount: items.length,
            isContinuationStint: false,
            stintSubLabel: "",
            teamName: `${items.length}球団計`,
            teamRank: lastItem.teamRank,
            farmTitles: totFarmTitles
          },
          st: totStats2,
          levelTag: mergedLvl
        });
        items.forEach((st, idx) => {
          flat2.push({
            h: {
              ...st,
              isSeasonTotalRow: false,
              isContinuationStint: true,
              stintSubLabel: idx === 0 ? "移籍前" : (idx === items.length - 1 ? "移籍後" : "途中")
            },
            st: normalizeBatStat(st.batStats2),
            levelTag: st.minorLevelLabel || ""
          });
        });
      } else {
        items.forEach(st => flat2.push({
          h: st,
          st: normalizeBatStat(st.batStats2),
          levelTag: st.minorLevelLabel || ""
        }));
      }
    });

    flat2.forEach(({ h, st, levelTag }) => {
      const r = calcRates(st);
      const tr = document.createElement("tr");
      tr.className = "history-row";
      if (h.isSeasonTotalRow) {
        tr.style.backgroundColor = "#f1f5f9";
        tr.dataset.isSeasonTotal = "1";
        tr.classList.add("is-season-total-row");
      } else if (h.stintSubLabel) {
        tr.style.backgroundColor = "#fafafa";
        tr.classList.add("is-sub-stint-row");
      }
      setRowLeagueBarClass(tr, getCareerRowLeagueClass(h.leagueMode, h.teamName, Boolean(h.isSeasonTotalRow)));

      const tBg = lookupTeamBg(h);
      const isRowMLB = (!h.isSeasonTotalRow && (Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === h.teamName)) || h.teamName === "MLB"))
        || (h.isSeasonTotalRow && (h.leagueMode === "MLB" || Boolean(levelTag)));
      const isRowKBO = !h.isSeasonTotalRow && (h.leagueMode === "KBO" || Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(k => k.name === h.teamName)));
      const isRowCPBL = !h.isSeasonTotalRow && (h.leagueMode === "CPBL" || Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(c => c.name === h.teamName)));
      const mlbTag = isRowMLB
        ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">${levelTag ? levelTag : "MLB"}</span>`
        : (isRowKBO
          ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
          : (isRowCPBL ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
      const rankSuffix = (!h.isSeasonTotalRow && typeof h.teamRank === "number" && h.teamRank >= 1) ? `[${h.teamRank}]` : "";
      const stintTag = h.isSeasonTotalRow
        ? `<span style="font-size:9px; background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:1px 4px; border-radius:3px; margin-left:3px;">通算</span>`
        : (h.stintSubLabel
          ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">${h.stintSubLabel}</span>`
          : (h.isContinuationStint ? `<span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px; margin-left:3px;">途中</span>` : ""));
      const csTagB2 = renderContractStatusBadgeHtml(h, Boolean(h.isSeasonTotalRow));
      const tBadgeHtml = `${(h.stintSubLabel && !h._isInProgressStint) ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}${csTagB2}`;
      const yearCell2 = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);

      tr.innerHTML = `
        <td>${yearCell2}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td>${st.g}試合</td>
        <td>${st.ab}</td>
        <td>${st.h}</td>
        <td>${st.double || 0}</td>
        <td>${st.triple || 0}</td>
        <td>${st.hr}</td>
        <td>${st.rbi}</td>
        <td>${st.bb + st.hbp}</td>
        <td>${st.so}</td>
        <td>${formatSbCellHtml(st, r)}</td>
        <td>${r.avg}</td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td>${r.ops}</td>
        <td>${renderTitles(h.farmTitles)}</td>
      `;
      tbody2.appendChild(tr);
    });
  }

  const curLgClsTw = getCareerRowLeagueClass(player.leagueMode, tInfo && tInfo.name, false);
  document.querySelectorAll("#tableTwoWayBat1 .current-row, #tableTwoWayBat2 .current-row").forEach(row => {
    setRowLeagueBarClass(row, curLgClsTw);
  });
  decorateCareerStatsTable(table1, "team1");
  decorateCareerStatsTable(table2, "team2");
}

function showRareMilestoneToast(rareList) {
  if (!Array.isArray(rareList) || rareList.length === 0 || typeof document === "undefined") return;
  let host = document.getElementById("rareMilestoneToastHost");
  if (!host) {
    host = document.createElement("div");
    host.id = "rareMilestoneToastHost";
    host.style.cssText = "position:fixed; top:16px; right:16px; z-index:99999; display:flex; flex-direction:column; gap:8px; max-width:340px; pointer-events:none;";
    document.body.appendChild(host);
  }
  rareList.forEach(m => {
    const isMythic = m.tier === "mythic";
    const toast = document.createElement("div");
    toast.style.cssText = isMythic
      ? "background:linear-gradient(135deg,#3b0764 0%,#7c2d12 100%); color:#fef3c7; border:1.5px solid #f59e0b; border-radius:10px; padding:10px 13px; box-shadow:0 8px 24px rgba(0,0,0,0.32); pointer-events:auto; transition:opacity 0.35s ease, transform 0.35s ease; font-size:12.5px;"
      : "background:linear-gradient(135deg,#1e1b4b 0%,#312e81 100%); color:#eef2ff; border:1.5px solid #a78bfa; border-radius:10px; padding:10px 13px; box-shadow:0 8px 24px rgba(0,0,0,0.28); pointer-events:auto; transition:opacity 0.35s ease, transform 0.35s ease; font-size:12.5px;";
    const tierBadge = isMythic
      ? `<span style="background:linear-gradient(90deg,#f59e0b,#ef4444); color:#fff; font-size:10px; font-weight:800; padding:1px 6px; border-radius:999px; margin-left:6px;">MYTHIC</span>`
      : `<span style="background:#7c3aed; color:#fff; font-size:10px; font-weight:800; padding:1px 6px; border-radius:999px; margin-left:6px;">RARE</span>`;
    toast.innerHTML = `
      <div style="font-weight:800; font-size:12px; color:#fde68a; margin-bottom:2px;">🌟 レア称号獲得！${tierBadge}</div>
      <div style="font-weight:800; font-size:13.5px;">${m.icon || "🌟"} ${escapeEventModalHtml(m.name)}</div>
      <div style="font-size:11px; opacity:0.92; margin-top:2px;">${escapeEventModalHtml(m.desc)}</div>
    `;
    host.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-6px)";
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 380);
    }, 5200);
  });
}

function buildRareMilestoneBadgeHtml(m, compact = false) {
  const isMythic = m.tier === "mythic";
  const bg = isMythic
    ? "background:linear-gradient(135deg,#4c1d95 0%,#9a3412 100%); color:#fef3c7; border:1px solid #f59e0b; box-shadow:0 1px 4px rgba(217,119,6,0.35);"
    : "background:linear-gradient(135deg,#312e81 0%,#4338ca 100%); color:#eef2ff; border:1px solid #a78bfa; box-shadow:0 1px 4px rgba(79,70,229,0.28);";
  const tierLabel = isMythic ? "MYTHIC" : "RARE";
  const pad = compact ? "2px 8px" : "3px 9px";
  return `<span class="milestone-badge milestone-badge-rare" style="display:inline-flex; align-items:center; gap:4px; padding:${pad}; border-radius:999px; font-weight:800; font-size:11.5px; ${bg}" title="${escapeEventModalHtml(m.desc)}"><span style="font-size:9px; padding:0 4px; border-radius:4px; background:rgba(255,255,255,0.22);">${tierLabel}</span>${m.icon || "🌟"} ${escapeEventModalHtml(m.name)}</span>`;
}

function getUnlockedMilestoneObjects() {
  if (typeof getUnlockedNormalMilestoneObjects === "function") {
    return getUnlockedNormalMilestoneObjects(player);
  }
  const ids = (player && Array.isArray(player.milestones)) ? player.milestones : [];
  const rareIds = new Set(
    (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS))
      ? RARE_MILESTONE_DEFS.map(r => r.id)
      : []
  );
  return milestoneDefs.filter(m => !rareIds.has(m.id) && ids.includes(m.id));
}

function renderMilestoneBar() {
  const bar = document.getElementById("milestoneBar");
  if (!bar) return;
  bar.style.display = "";
  const isP = Boolean(player.isPitcher);
  const rareDefs = (typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS)) ? RARE_MILESTONE_DEFS : [];
  const rareIdSet = new Set(rareDefs.map(r => r.id));
  const eligibleNormalTotal = milestoneDefs.filter(m => !rareIdSet.has(m.id) && (!m.role || m.role === (isP ? "pitcher" : "batter"))).length;
  const eligibleRareTotal = rareDefs.filter(m => !m.role || m.role === (isP ? "pitcher" : "batter")).length;
  const eligibleTotal = eligibleNormalTotal + eligibleRareTotal;

  const unlockedNormal = getUnlockedMilestoneObjects();
  const unlockedRare = typeof getUnlockedRareMilestoneObjects === "function"
    ? getUnlockedRareMilestoneObjects(player)
    : [];
  const totalUnlocked = unlockedNormal.length + unlockedRare.length;

  let summaryEl = document.getElementById("milestoneBarSummary");
  let listEl = document.getElementById("milestoneBadgeList");
  if (!summaryEl || !listEl) {
    bar.innerHTML = `
      <div class="milestone-bar-header" style="display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%;">
        <span id="milestoneBarSummary"></span>
        <button type="button" id="milestoneToggleBtn" onclick="toggleMilestoneBar()" aria-expanded="true" aria-controls="milestoneBadgeList" style="background:#ffffff; color:#92400e; border:1px solid #f59e0b; border-radius:999px; padding:2px 10px; font-size:11px; font-weight:700; cursor:pointer; margin:0; box-shadow:none; white-space:nowrap;">▲ 称号を折りたたむ</button>
      </div>
      <div id="milestoneBadgeList" style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; width:100%;"></div>
    `;
    summaryEl = document.getElementById("milestoneBarSummary");
    listEl = document.getElementById("milestoneBadgeList");
  }

  const rareSummaryTag = unlockedRare.length > 0
    ? ` <span style="display:inline-block; background:linear-gradient(90deg,#7c3aed,#d97706); color:#fff; padding:1px 7px; border-radius:999px; font-size:10.5px; font-weight:800; margin-left:4px;">🌟 レア ${unlockedRare.length}/${eligibleRareTotal}</span>`
    : "";

  if (totalUnlocked === 0) {
    summaryEl.innerHTML = isMilestonesHidden
      ? `<b>🎖️ 獲得称号 (0/${eligibleTotal}):</b> <span style="opacity:0.75;">折りたたみ中</span>`
      : `<b>🎖️ 獲得称号:</b> まだありません`;
    listEl.innerHTML = "";
  } else {
    summaryEl.innerHTML = isMilestonesHidden
      ? `<b>🎖️ 獲得称号 (${totalUnlocked}/${eligibleTotal}):</b>${rareSummaryTag} <span style="opacity:0.75;">折りたたみ中</span>`
      : `<b>🎖️ 獲得称号 (${totalUnlocked}/${eligibleTotal}):</b>${rareSummaryTag}`;
    const rareHtml = unlockedRare.map(m => buildRareMilestoneBadgeHtml(m, true)).join("");
    const normalHtml = unlockedNormal
      .map(m => `<span class="milestone-badge" title="${escapeEventModalHtml(m.desc)}">${m.icon} ${escapeEventModalHtml(m.name)}</span>`)
      .join("");
    listEl.innerHTML = rareHtml + normalHtml;
  }
  syncMilestoneBarToggleState();
}

function getCareerHighlights() {
  const hist = player.history || [];
  if (hist.length === 0) return null;

  // 年度ごとに分割行（途中移籍）を合算してから単年キャリアハイを判定する
  const yearlyMap = new Map();
  hist.forEach(h => {
    if (!h || !h.stats1) return;
    const yKey = h.year;
    if (!yearlyMap.has(yKey)) {
      const mergedStats = {};
      for (const k in h.stats1) {
        if (typeof h.stats1[k] === "number") mergedStats[k] = h.stats1[k];
      }
      yearlyMap.set(yKey, {
        year: h.year,
        age: h.age,
        salary: h.salary || 0,
        stats1: mergedStats,
        titles: Array.isArray(h.titles) ? [...h.titles] : []
      });
    } else {
      const acc = yearlyMap.get(yKey);
      acc.salary = Math.max(acc.salary, h.salary || 0);
      for (const k in h.stats1) {
        if (typeof h.stats1[k] === "number") {
          acc.stats1[k] = (acc.stats1[k] || 0) + h.stats1[k];
        }
      }
      if (Array.isArray(h.titles) && h.titles.length > 0) {
        acc.titles.push(...h.titles);
      }
    }
  });

  let bestH = null;
  let bestScore = -999999;

  yearlyMap.forEach(h => {
    const s = h && h.stats1;
    if (!s) return;
    const titlesCnt = Array.isArray(h.titles)
      ? h.titles.filter(t => t && typeof t.name === "string" && !t.name.startsWith("月間MVP")).length
      : 0;

    if (player.isPitcher) {
      const ipOuts = s.ipOuts || 0;
      const g = s.g || 0;
      if (ipOuts === 0 && g === 0) return;
      const ip = ipOuts / 3;
      const era = ipOuts > 0 ? ((s.er || 0) * 27) / ipOuts : 6.00;
      const isSp = (s.gs || 0) >= g * 0.4 || (player.pitcherRole || "SP") === "SP";
      let score = 0;
      if (isSp) {
        score = ip * 0.25 + Math.max(0, 4.50 - era) * 14 + (s.w || 0) * 2.2 + (s.so || 0) * 0.08;
      } else {
        score = g * 0.65 + Math.max(0, 4.20 - era) * 12 + (s.hld || 0) * 1.4 + (s.sv || 0) * 1.6 + (s.so || 0) * 0.1;
      }
      score += titlesCnt * 12;
      if (score > bestScore) {
        bestScore = score;
        bestH = h;
      }
    } else {
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      const g = s.g || 0;
      if (pa === 0 && g === 0) return;
      const r = calcRates(s);
      const ops = parseFloat(r.ops) || 0;
      const avg = parseFloat(r.avg) || 0;
      const score = Math.min(1.1, pa / 443) * (ops * 45 + avg * 20) + (s.h || 0) * 0.12 + (s.hr || 0) * 1.2 + (s.rbi || 0) * 0.35 + (s.sb || 0) * 0.25 + titlesCnt * 12;
      if (score > bestScore) {
        bestScore = score;
        bestH = h;
      }
    }
  });

  if (!bestH || !bestH.stats1) return null;
  const bs = bestH.stats1;
  const yearLabel = `${bestH.year}年・${bestH.age}歳`;

  if (player.isPitcher) {
    const eraStr = (bs.ipOuts || 0) > 0 ? (((bs.er || 0) * 27) / bs.ipOuts).toFixed(2) : "-.--";
    return {
      isPitcher: true,
      yearLabel,
      eraStr,
      w: bs.w || 0,
      hld: bs.hld || 0,
      sv: bs.sv || 0,
      so: bs.so || 0,
      salary: bestH.salary || 0
    };
  }

  const avgStr = (bs.ab || 0) > 0 ? ((bs.h || 0) / bs.ab).toFixed(3).replace(/^0/, "") : ".000";
  return {
    isPitcher: false,
    yearLabel,
    avgStr,
    h: bs.h || 0,
    hr: bs.hr || 0,
    rbi: bs.rbi || 0,
    salary: bestH.salary || 0
  };
}

function drawSalaryTrendChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.getContext || typeof player === "undefined") return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isMlbTeam = (name) => Boolean(typeof mlbTeamsData !== "undefined" && Object.values(mlbTeamsData).some(m => m.name === name)) || name === "MLB";
  const isKboTeam = (name) => Boolean(typeof kboTeamsData !== "undefined" && Object.values(kboTeamsData).some(m => m.name === name));
  const isCpblTeam = (name) => Boolean(typeof cpblTeamsData !== "undefined" && Object.values(cpblTeamsData).some(m => m.name === name));
  const getLeagueColor = (mode, name) => {
    if (mode === "MLB" || isMlbTeam(name)) return "#d97706";
    if (mode === "KBO" || isKboTeam(name)) return "#0f766e";
    if (mode === "CPBL" || isCpblTeam(name)) return "#b45309";
    return "#2563eb";
  };
  const hist = Array.isArray(player.history) ? player.history : [];
  const pointsMap = new Map();
  hist.forEach(item => {
    if (!item || typeof item.year === "undefined") return;
    const col = getLeagueColor(item.leagueMode, item.teamName);
    if (!pointsMap.has(item.year)) {
      pointsMap.set(item.year, {
        year: item.year,
        age: item.age,
        salary: item.salary || 0,
        color: col,
        teamName: item.teamName
      });
    } else {
      const prev = pointsMap.get(item.year);
      prev.salary = Math.max(prev.salary, item.salary || 0);
      prev.color = col;
      prev.teamName = item.teamName;
      prev.age = item.age;
    }
  });
  const points = Array.from(pointsMap.values());
  if (!player.isRetired && player.calendarYear && !points.some(p => p.year === player.calendarYear)) {
    points.push({
      year: player.calendarYear,
      age: player.age,
      salary: player.salary || 0,
      color: getLeagueColor(player.leagueMode, getTeamInfo(player.teamKey).name),
      teamName: getTeamInfo(player.teamKey).name
    });
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  if (points.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("プロ入り後の年俸データがまだありません", w / 2, h / 2);
    return;
  }

  const isMobChart = typeof isMobileUiEffective === "function" ? isMobileUiEffective() : false;
  const axisFont = isMobChart ? "12.5px sans-serif" : "11px sans-serif";
  const boldFont = isMobChart ? "bold 12px sans-serif" : "bold 11px sans-serif";
  const padL = isMobChart ? 80 : 74, padR = 24, padT = 30, padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxSalRaw = Math.max(...points.map(p => p.salary), 1000);
  const maxSal = Math.ceil(maxSalRaw * 1.15 / 500) * 500;

  // グリッドとY軸目盛
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.font = axisFont;
  ctx.fillStyle = "#475569";
  ctx.textAlign = "right";
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const val = Math.round((maxSal / ticks) * i);
    const y = padT + plotH - (plotH * i) / ticks;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillText(formatMoney(val), padL - 8, y + 4);
  }

  const getXY = (idx, sal) => {
    const x = points.length === 1
      ? padL + plotW / 2
      : padL + (plotW * idx) / (points.length - 1);
    const y = padT + plotH - (plotH * sal) / maxSal;
    return { x, y };
  };

  // エリア塗りつぶし（薄青）
  if (points.length > 1) {
    ctx.beginPath();
    const firstXY = getXY(0, points[0].salary);
    ctx.moveTo(firstXY.x, padT + plotH);
    points.forEach((p, idx) => {
      const xy = getXY(idx, p.salary);
      ctx.lineTo(xy.x, xy.y);
    });
    const lastXY = getXY(points.length - 1, points[points.length - 1].salary);
    ctx.lineTo(lastXY.x, padT + plotH);
    ctx.closePath();
    ctx.fillStyle = "rgba(37, 99, 235, 0.08)";
    ctx.fill();
  }

  // 折れ線（NPB: 青 / MLB: 金 / KBO: 緑 / CPBL: 茶）
  for (let i = 1; i < points.length; i++) {
    const p0 = getXY(i - 1, points[i - 1].salary);
    const p1 = getXY(i, points[i].salary);
    ctx.beginPath();
    ctx.strokeStyle = points[i].color || "#2563eb";
    ctx.lineWidth = 2.6;
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  // 頂点と最高年俸マーカー
  let peakIdx = 0;
  points.forEach((p, idx) => {
    if (p.salary >= points[peakIdx].salary) peakIdx = idx;
  });

  points.forEach((p, idx) => {
    const xy = getXY(idx, p.salary);
    ctx.beginPath();
    ctx.arc(xy.x, xy.y, idx === peakIdx ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = p.color || "#2563eb";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  const peakPt = points[peakIdx];
  const peakXY = getXY(peakIdx, peakPt.salary);
  const peakLabel = `👑 最高 ${formatMoney(peakPt.salary)}円 (${peakPt.age}歳)`;
  ctx.font = boldFont;
  ctx.fillStyle = "#b45309";
  ctx.textAlign = peakXY.x > w * 0.65 ? "right" : (peakXY.x < w * 0.35 ? "left" : "center");
  ctx.fillText(peakLabel, peakXY.x, Math.max(15, peakXY.y - 10));

  // X軸ラベル（最初・中間・最後）
  ctx.font = axisFont;
  ctx.fillStyle = "#475569";
  const labelIndices = new Set([0, points.length - 1]);
  if (points.length >= 6) labelIndices.add(Math.floor(points.length / 2));
  if (points.length >= 12) {
    labelIndices.add(Math.floor(points.length / 3));
    labelIndices.add(Math.floor((points.length * 2) / 3));
  }
  Array.from(labelIndices).sort((a, b) => a - b).forEach(idx => {
    const pt = points[idx];
    const xy = getXY(idx, pt.salary);
    ctx.textAlign = idx === 0 ? "left" : (idx === points.length - 1 ? "right" : "center");
    ctx.fillText(`${pt.year}(${pt.age}歳)`, xy.x, h - 10);
  });

  // 凡例
  ctx.font = boldFont;
  ctx.textAlign = "right";
  ctx.fillStyle = "#2563eb";
  ctx.fillText("● NPB", w - (isMobChart ? 205 : 185), 16);
  ctx.fillStyle = "#0f766e";
  ctx.fillText("● KBO", w - (isMobChart ? 145 : 130), 16);
  ctx.fillStyle = "#b45309";
  ctx.fillText("● CPBL", w - (isMobChart ? 78 : 70), 16);
  ctx.fillStyle = "#d97706";
  ctx.fillText("● MLB", w - 18, 16);
}

/**
 * 年齢ごとの能力値（OVR・主要3能力）推移を折れ線グラフで描画する。
 */
function drawAbilityTrendChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.getContext || typeof player === "undefined") return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isP = Boolean(player.isPitcher);
  const seriesDefs = isP
    ? [
        { key: "__ovr",     label: "OVR",   color: "#0f172a", width: 2.8 },
        { key: "velocity",  label: "球速",  color: "#dc2626", width: 1.8 },
        { key: "control",   label: "制球",  color: "#2563eb", width: 1.8 },
        { key: "breaking",  label: "変化球", color: "#16a34a", width: 1.8 }
      ]
    : [
        { key: "__ovr",     label: "OVR",   color: "#0f172a", width: 2.8 },
        { key: "contact",   label: "ミート", color: "#dc2626", width: 1.8 },
        { key: "power",     label: "パワー", color: "#2563eb", width: 1.8 },
        { key: "speed",     label: "走力",  color: "#16a34a", width: 1.8 }
      ];

  const hist = Array.isArray(player.history) ? player.history : [];
  const abMap = new Map();
  hist.forEach(item => {
    if (item && item.statsSnapshot && typeof item.ovr === "number") {
      abMap.set(item.year, {
        year: item.year,
        age: item.age,
        __ovr: item.ovr,
        ...item.statsSnapshot
      });
    }
  });
  const points = Array.from(abMap.values());
  if (!player.isRetired && player.calendarYear && player.stats && !points.some(p => p.year === player.calendarYear)) {
    const curOvr = typeof getPlayerOvr === "function" ? getPlayerOvr(player) : 50;
    points.push({
      year: player.calendarYear,
      age: player.age,
      __ovr: curOvr,
      ...player.stats
    });
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  if (points.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("能力推移データがまだありません（シーズン終了ごとに記録されます）", w / 2, h / 2);
    return;
  }

  const isMobAb = typeof isMobileUiEffective === "function" ? isMobileUiEffective() : false;
  const abAxisFont = isMobAb ? "12.5px sans-serif" : "11px sans-serif";
  const abBoldFont = isMobAb ? "bold 12px sans-serif" : "bold 11px sans-serif";
  const padL = 44, padR = 24, padT = 34, padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.font = abAxisFont;
  const yTicks = [0, 20, 40, 60, 80, 100];
  yTicks.forEach(val => {
    const y = padT + plotH - (plotH * val) / 100;
    ctx.strokeStyle = val === 60 || val === 80 ? "#cbd5e1" : "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = "#475569";
    ctx.textAlign = "right";
    ctx.fillText(String(val), padL - 8, y + 4);
  });

  const getXY = (idx, val) => {
    const x = points.length === 1
      ? padL + plotW / 2
      : padL + (plotW * idx) / (points.length - 1);
    const clamped = Math.max(0, Math.min(100, val || 0));
    const y = padT + plotH - (plotH * clamped) / 100;
    return { x, y };
  };

  // 下位シリーズから描画し、最後に OVR 太線を描画
  for (let sIdx = seriesDefs.length - 1; sIdx >= 0; sIdx--) {
    const def = seriesDefs[sIdx];
    ctx.beginPath();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = def.width;
    points.forEach((p, idx) => {
      const xy = getXY(idx, p[def.key]);
      if (idx === 0) ctx.moveTo(xy.x, xy.y);
      else ctx.lineTo(xy.x, xy.y);
    });
    ctx.stroke();

    points.forEach((p, idx) => {
      const xy = getXY(idx, p[def.key]);
      ctx.beginPath();
      ctx.arc(xy.x, xy.y, def.key === "__ovr" ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fillStyle = def.color;
      ctx.fill();
    });
  }

  // OVRピークマーカー
  let peakIdx = 0;
  points.forEach((p, idx) => {
    if ((p.__ovr || 0) >= (points[peakIdx].__ovr || 0)) peakIdx = idx;
  });
  const peakPt = points[peakIdx];
  const peakXY = getXY(peakIdx, peakPt.__ovr);
  ctx.beginPath();
  ctx.arc(peakXY.x, peakXY.y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#d97706";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = abBoldFont;
  ctx.fillStyle = "#b45309";
  ctx.textAlign = peakXY.x > w * 0.68 ? "right" : (peakXY.x < w * 0.32 ? "left" : "center");
  ctx.fillText(`👑 全盛期 OVR ${peakPt.__ovr} (${peakPt.age}歳)`, peakXY.x, Math.max(25, peakXY.y - 10));

  // X軸ラベル
  ctx.font = abAxisFont;
  ctx.fillStyle = "#475569";
  const labelIndices = new Set([0, points.length - 1]);
  if (points.length >= 6) labelIndices.add(Math.floor(points.length / 2));
  if (points.length >= 12) {
    labelIndices.add(Math.floor(points.length / 3));
    labelIndices.add(Math.floor((points.length * 2) / 3));
  }
  Array.from(labelIndices).sort((a, b) => a - b).forEach(idx => {
    const pt = points[idx];
    const xy = getXY(idx, 0);
    ctx.textAlign = idx === 0 ? "left" : (idx === points.length - 1 ? "right" : "center");
    ctx.fillText(`${pt.age}歳`, xy.x, h - 10);
  });

  // 凡例（右上）
  ctx.font = abBoldFont;
  ctx.textAlign = "right";
  let legendX = w - 18;
  for (let i = seriesDefs.length - 1; i >= 0; i--) {
    const def = seriesDefs[i];
    const txt = `● ${def.label}`;
    ctx.fillStyle = def.color;
    ctx.fillText(txt, legendX, 15);
    legendX -= ctx.measureText(txt).width + 12;
  }
}

function buildCareerHighlightEntries() {
  const entries = [];
  const rawTimeline = Array.isArray(player.careerTimeline) ? player.careerTimeline : [];
  rawTimeline.forEach(ev => {
    if (ev && ev.text && !/で監督交代。|の一員として日本一を達成/.test(ev.text)) {
      entries.push({ year: ev.year, age: ev.age, text: ev.text });
    }
  });

  const hist = Array.isArray(player.history) ? player.history : [];
  const isP = Boolean(player.isPitcher);
  const isMlbTeam = (name) => Boolean(typeof mlbTeamsData !== "undefined" && Object.values(mlbTeamsData).some(m => m.name === name)) || name === "MLB";

  // 履歴が空でない場合、旧データ互換＋成績節目を自動補足
  if (entries.length === 0 && hist.length > 0) {
    const first = hist[0];
    entries.push({ year: first.year, age: first.age, text: `⚾ ${first.teamName}でプロキャリアをスタート（年俸${formatMoney(first.salary || 0)}円）。` });
  }

  let gotFirstTitle = entries.some(e => /プロ初タイトル|MVP|沢村賞|サイ・ヤング賞/.test(e.text || ""));
  let gotFirstMvp = entries.some(e => /初の.*(MVP|沢村賞|サイ・ヤング賞)/.test(e.text || ""));
  let hit1000 = false, hit2000 = false, hr200 = false, hr400 = false;
  let win100 = false, win200 = false, sv100 = false, sv250 = false, k2000 = false;
  let sal1Oku = entries.some(e => /【?1億円】?/.test(e.text || ""));
  let sal5Oku = entries.some(e => /【?5億円】?/.test(e.text || ""));
  let sal10Oku = entries.some(e => /【?10億円】?/.test(e.text || ""));
  let cumH = 0, cumHR = 0, cumW = 0, cumSV = 0, cumK = 0;
  let npbMlbH = 0, npbMlbW = 0, npbMlbSV = 0;
  let hasNpbPlayedInHist = Boolean(player.hasPlayedNPB) || hist.some(rec => rec && (rec.leagueMode || (isMlbTeam(rec.teamName) ? "MLB" : "NPB")) === "NPB");

  hist.forEach(h => {
    const s = h.stats1 || {};
    const titles = Array.isArray(h.titles) ? h.titles : [];
    const tNames = titles.map(t => t.name);
    const rowLgH = h.leagueMode || (isMlbTeam(h.teamName) ? "MLB" : "NPB");
    const isNpbOrMlbRow = rowLgH === "NPB" || rowLgH === "MLB";
    if (rowLgH === "NPB") hasNpbPlayedInHist = true;
    const mlbTag = isMlbTeam(h.teamName) ? " (MLB)" : "";

    const timelineTexts = entries.map(e => e.text || "");
    if (!sal1Oku && (h.salary || 0) >= 10000) {
      sal1Oku = true;
      if (!timelineTexts.some(t => t.includes("1億円"))) {
        entries.push({ year: h.year, age: h.age, text: `💴 年俸が1億円の大台を突破（${formatMoney(h.salary)}円）。` });
      }
    }
    if (!sal5Oku && (h.salary || 0) >= 50000) {
      sal5Oku = true;
      if (!timelineTexts.some(t => t.includes("5億円"))) {
        entries.push({ year: h.year, age: h.age, text: `💎 年俸5億円を超えるスーパースターへ到達（${formatMoney(h.salary)}円）。` });
      }
    }
    if (!sal10Oku && (h.salary || 0) >= 100000) {
      sal10Oku = true;
      if (!timelineTexts.some(t => t.includes("10億円"))) {
        entries.push({ year: h.year, age: h.age, text: `👑 年俸10億円プレーヤーに仲間入り（${formatMoney(h.salary)}円）。` });
      }
    }

    const seasonOnlyNames = tNames.filter(n => n && !n.includes("月間MVP") && !n.startsWith("兵役完了"));
    const hasMvpOrSawamura = seasonOnlyNames.some(n => n.includes("MVP") || n === "沢村賞" || n === "サイ・ヤング賞");
    if (hasMvpOrSawamura && !gotFirstMvp) {
      gotFirstMvp = true;
      gotFirstTitle = true;
      const perfText = isP
        ? `${s.w || 0}勝${s.l || 0}敗 防御率${calcPitcherRates(s).era}`
        : `打率${calcRates(s).avg}・${s.hr || 0}本・${s.rbi || 0}打点`;
      entries.push({ year: h.year, age: h.age, text: `🏆 ${perfText}の圧巻の成績で初の${seasonOnlyNames.filter(n => n.includes("MVP") || n === "沢村賞" || n === "サイ・ヤング賞").join("・")}を受賞！` });
    } else if (!gotFirstTitle && seasonOnlyNames.length > 0) {
      gotFirstTitle = true;
      entries.push({ year: h.year, age: h.age, text: `👑 ${h.teamName}${mlbTag}でプロ初タイトル（${seasonOnlyNames.join("・")}）を獲得！` });
    }

    if (!isP) {
      cumH += (s.h || 0);
      cumHR += (s.hr || 0);
      if (isNpbOrMlbRow) npbMlbH += (s.h || 0);
      if (!hit1000 && cumH >= 1000) {
        hit1000 = true;
        entries.push({ year: h.year, age: h.age, text: `🎯 通算1000本安打を達成！` });
      }
      if (!hit2000 && cumH >= 2000) {
        hit2000 = true;
        const hit2000Text = (hasNpbPlayedInHist && npbMlbH >= 2000)
          ? `🌟 偉業！日米通算2000本安打を達成し名球会入り確定！`
          : `🌟 偉業！通算2000本安打を達成！`;
        entries.push({ year: h.year, age: h.age, text: hit2000Text });
      }
      if (!hr200 && cumHR >= 200) {
        hr200 = true;
        entries.push({ year: h.year, age: h.age, text: `💥 通算200本塁打に到達！` });
      }
      if (!hr400 && cumHR >= 400) {
        hr400 = true;
        entries.push({ year: h.year, age: h.age, text: `🌟 球史に残る通算400本塁打を達成！` });
      }
    } else {
      cumW += (s.w || 0);
      cumSV += (s.sv || 0);
      cumK += (s.so || 0);
      if (isNpbOrMlbRow) {
        npbMlbW += (s.w || 0);
        npbMlbSV += (s.sv || 0);
      }
      if (!win100 && cumW >= 100) {
        win100 = true;
        entries.push({ year: h.year, age: h.age, text: `🎯 通算100勝を達成！` });
      }
      if (!win200 && cumW >= 200) {
        win200 = true;
        const win200Text = (hasNpbPlayedInHist && npbMlbW >= 200)
          ? `🌟 歴史的快挙！日米通算200勝を達成し名球会入り！`
          : `🌟 歴史的快挙！通算200勝を達成！`;
        entries.push({ year: h.year, age: h.age, text: win200Text });
      }
      if (!sv100 && cumSV >= 100) {
        sv100 = true;
        entries.push({ year: h.year, age: h.age, text: `🔥 守護神として通算100セーブを達成！` });
      }
      if (!sv250 && cumSV >= 250) {
        sv250 = true;
        const sv250Text = (hasNpbPlayedInHist && npbMlbSV >= 250)
          ? `🌟 大記録！日米通算250セーブを達成し名球会入り！`
          : `🌟 大記録！通算250セーブを達成！`;
        entries.push({ year: h.year, age: h.age, text: sv250Text });
      }
      if (!k2000 && cumK >= 2000) {
        k2000 = true;
        entries.push({ year: h.year, age: h.age, text: `⚡ ドクターK！通算2000奪三振を達成！` });
      }
    }
  });

  if (player.isRetired && (player.proYear || 0) > 0) {
    entries.push({
      year: player.calendarYear,
      age: player.age,
      text: `🎤 プロ${player.proYear}年間の現役生活に幕を下ろす（生涯獲得年俸: ${formatMoney(player.totalSalary || 0)}円）。`
    });
  }

  entries.sort((a, b) => (a.year - b.year) || (a.age - b.age));
  return entries;
}

function buildChallengesBadgeHtml(p = player, showAllOnRetire = false) {
  if (!p || typeof CHALLENGES_CATALOG === "undefined") return "";
  const unlockedIds = Array.isArray(p.challengesUnlocked) ? p.challengesUnlocked : [];
  const visibleCatalog = typeof getActiveChallengesCatalog === "function"
    ? getActiveChallengesCatalog(unlockedIds)
    : CHALLENGES_CATALOG;
  const doneItems = visibleCatalog.filter(c => unlockedIds.includes(c.id));
  const targetOnlyItems = visibleCatalog.filter(c => !unlockedIds.includes(c.id) && p.challengeMode && p.challengeTargetId === c.id);
  const remainingItems = visibleCatalog.filter(c => !unlockedIds.includes(c.id) && !(p.challengeMode && p.challengeTargetId === c.id));

  if (!showAllOnRetire && doneItems.length === 0 && targetOnlyItems.length === 0) return "";
  if (showAllOnRetire && visibleCatalog.length === 0) return "";

  const renderChallengePill = (c, mode) => {
    const isDone = mode === "done";
    const isTarget = mode === "target";
    const bg = isDone
      ? "linear-gradient(135deg, #ecfdf5 0%, #fef3c7 100%)"
      : (isTarget ? "#eff6ff" : "#f8fafc");
    const border = isDone ? "#10b981" : (isTarget ? "#3b82f6" : "#cbd5e1");
    const col = isDone ? "#065f46" : (isTarget ? "#1e40af" : "#64748b");
    const prefix = isDone ? "🔒 " : (isTarget ? "🎯 " : "");
    return `<span title="${escapeEventModalHtml(c.desc)}" style="display:inline-flex; align-items:center; gap:3px; padding:3px 9px; border-radius:999px; background:${bg}; border:1px solid ${border}; color:${col}; font-size:11.5px; font-weight:700;">${prefix}${c.badge} ${escapeEventModalHtml(c.title)}</span>`;
  };

  const mainItemsHtml = [
    ...doneItems.map(c => renderChallengePill(c, "done")),
    ...targetOnlyItems.map(c => renderChallengePill(c, "target"))
  ].join("");

  const policyBadge = p.challengeMode && p.agentPolicy === "MONEY"
    ? ` <span style="display:inline-block; padding:1px 7px; border-radius:999px; background:#fef3c7; border:1px solid #f59e0b; color:#92400e; font-size:11px; font-weight:700;">💰 MONEY型代理人縛り</span>`
    : "";

  const unachievedDetailsHtml = showAllOnRetire && remainingItems.length > 0
    ? `<details style="margin-top:6px;">
        <summary style="cursor:pointer; font-size:11.5px; font-weight:700; color:#475569; user-select:none;">未達成の縛り称号一覧 (${remainingItems.length}個)</summary>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
          ${remainingItems.map(c => renderChallengePill(c, "pending")).join("")}
        </div>
      </details>`
    : "";

  const headerLabel = showAllOnRetire ? "🔒 獲得縛り称号・チャレンジ実績" : "🔒 獲得縛り称号";
  const boxBg = doneItems.length > 0
    ? "linear-gradient(135deg, #f0fdf4 0%, #fffbeb 100%)"
    : "#f8fafc";
  const boxBorder = doneItems.length > 0 ? "#86efac" : "#cbd5e1";
  const headerColor = doneItems.length > 0 ? "#065f46" : "#334155";

  return `<div style="margin-top:8px; padding:8px 10px; border-radius:8px; background:${boxBg}; border:1px solid ${boxBorder};">
    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; font-size:12px; font-weight:800; color:${headerColor}; margin-bottom:${(doneItems.length + targetOnlyItems.length) > 0 ? "5px" : "2px"};">
      <span>${headerLabel} (${doneItems.length} / ${visibleCatalog.length})</span>${policyBadge}
    </div>
    ${(doneItems.length + targetOnlyItems.length) > 0
      ? `<div style="display:flex; flex-wrap:wrap; gap:5px;">${mainItemsHtml}</div>`
      : `<div style="font-size:11.5px; color:#64748b;">獲得済みの縛り称号はまだありません</div>`}
    ${unachievedDetailsHtml}
  </div>`;
}

function buildActiveCareerProgressCardHtml(p = player) {
  if (!p || !p.name || (p.proYear || 0) <= 0) return "";
  const isP = Boolean(p.isPitcher);
  const c1Base = p.career1 || {};
  const cur1 = (!p._inOffseasonWrap && !p.isRetired && p.current1) ? p.current1 : {};
  const live = {
    g: (c1Base.g || 0) + (cur1.g || 0),
    h: (c1Base.h || 0) + (cur1.h || 0),
    hr: (c1Base.hr || 0) + (cur1.hr || 0),
    rbi: (c1Base.rbi || 0) + (cur1.rbi || 0),
    sb: (c1Base.sb || 0) + (cur1.sb || 0),
    w: (c1Base.w || 0) + (cur1.w || 0),
    sv: (c1Base.sv || 0) + (cur1.sv || 0),
    hld: (c1Base.hld || 0) + (cur1.hld || 0),
    so: (c1Base.so || 0) + (cur1.so || 0)
  };
  const reliever = typeof isPrimaryReliever === "function"
    ? isPrimaryReliever(p)
    : (isP && (p.pitcherRole || "SP") !== "SP");

  // 1. 名球会メーター（NPB在籍歴＋日米通算）
  const mStats = typeof getMeikyukaiNpbMlbStats === "function"
    ? getMeikyukaiNpbMlbStats(p)
    : { hasNpb: Boolean(p.hasPlayedNPB || p.leagueMode === "NPB"), h: live.h, w: live.w, sv: live.sv };
  let meiTitle = "👑 名球会進捗";
  let meiCur = 0;
  let meiTarget = 2000;
  let meiUnit = "安打";
  if (isP) {
    if (reliever || mStats.sv >= 50) {
      meiCur = mStats.sv;
      meiTarget = 250;
      meiUnit = "S";
    } else {
      meiCur = mStats.w;
      meiTarget = 200;
      meiUnit = "勝";
    }
  } else {
    meiCur = mStats.h;
    meiTarget = 2000;
    meiUnit = "安打";
  }
  const meiPct = Math.min(100, Math.round((meiCur / meiTarget) * 100));
  const meiDone = mStats.hasNpb && meiCur >= meiTarget;
  const meiValTxt = meiDone
    ? `達成済 (${meiCur.toLocaleString()}${meiUnit})`
    : `${meiCur.toLocaleString()} / ${meiTarget.toLocaleString()}${meiUnit}`;
  const meiSubTxt = !mStats.hasNpb
    ? `※NPB在籍歴＋日米通算が対象（現在NPB未在籍）`
    : (meiDone
      ? `日米通算で名球会基準をクリア！`
      : `あと ${(meiTarget - meiCur).toLocaleString()}${meiUnit}${isP && (reliever || live.hld >= 30) ? `（参考: ホールド ${live.hld}/300）` : ""}`);

  // 2. 殿堂入り・JAWS＆球団別永久欠番メーター（現役シーズン中WARも合算）
  const hist = Array.isArray(p.history) ? p.history : [];
  const curYr = p.calendarYear;
  const hasCurInHist = Boolean(curYr && hist.some(h => h && h.year === curYr));
  const curLg = p.leagueMode || "NPB";
  const isProOfficialLg = typeof WAR_LEAGUE_CONSTANTS !== "undefined" ? Boolean(WAR_LEAGUE_CONSTANTS[curLg]) : ["NPB", "MLB", "KBO", "CPBL"].includes(curLg);
  const curHasStats = Boolean(!p._inOffseasonWrap && !p.isRetired && !hasCurInHist && isProOfficialLg && ((cur1.g || 0) > 0 || (cur1.ipOuts || 0) > 0));
  const curLiveWar = (curHasStats && typeof getSeasonTotalWAR === "function")
    ? getSeasonTotalWAR(p, curYr, curLg, cur1)
    : 0;

  const jawsAll = typeof calculateCareerJAWS === "function"
    ? calculateCareerJAWS(p, null)
    : { careerWAR: 0, peak7WAR: 0, jaws: 0, seasons: 0, yearlyWARs: [], byTeamWAR: {} };
  const liveYearlyAll = jawsAll.yearlyWARs.slice();
  if (curHasStats) liveYearlyAll.push(curLiveWar);
  const liveCareerWARAll = Math.round(liveYearlyAll.reduce((a, b) => a + b, 0) * 10) / 10;
  const livePeak7All = Math.round(liveYearlyAll.slice().sort((a, b) => b - a).slice(0, 7).reduce((a, b) => a + b, 0) * 10) / 10;
  const liveJawsAll = Math.round(((liveCareerWARAll + livePeak7All) / 2) * 10) / 10;

  const getLgLive = (lgCode) => {
    const base = typeof calculateCareerJAWS === "function"
      ? calculateCareerJAWS(p, lgCode)
      : { careerWAR: 0, peak7WAR: 0, jaws: 0, seasons: 0, yearlyWARs: [] };
    const yrs = base.yearlyWARs.slice();
    if (curHasStats && curLg === lgCode) yrs.push(curLiveWar);
    const war = Math.round(yrs.reduce((a, b) => a + b, 0) * 10) / 10;
    const peak7 = Math.round(yrs.slice().sort((a, b) => b - a).slice(0, 7).reduce((a, b) => a + b, 0) * 10) / 10;
    const jaws = Math.round(((war + peak7) / 2) * 10) / 10;
    return { war, peak7, jaws, seasons: yrs.length };
  };

  const npbLive = getLgLive("NPB");
  const mlbLive = getLgLive("MLB");
  const kboLive = getLgLive("KBO");
  const cpblLive = getLgLive("CPBL");

  let hofLabel = "🏛️ 殿堂目安";
  let hofValTxt = "";
  let hofSubTxt = "";
  let hofPct = 0;
  let hofDone = false;

  const mlbPosAdjUi = (!isP && p.posKey === "C") ? -5.0 : ((!isP && (p.posKey === "1B" || p.posKey === "DH")) ? 4.0 : 0);
  if (mlbLive.seasons >= npbLive.seasons && mlbLive.seasons > 0 && (curLg === "MLB" || mlbLive.seasons >= 5)) {
    hofLabel = "🏛️ MLB殿堂目安";
    const targetJaws = reliever ? 28.0 : (52.0 + mlbPosAdjUi);
    hofPct = Math.min(100, Math.round((mlbLive.jaws / targetJaws) * 100));
    hofDone = mlbLive.seasons >= 10 && mlbLive.jaws >= targetJaws;
    hofValTxt = `JAWS ${mlbLive.jaws.toFixed(1)} / ${targetJaws.toFixed(1)}`;
    hofSubTxt = `MLB実働 ${mlbLive.seasons}/10年 ・ WAR ${mlbLive.war.toFixed(1)}`;
  } else if (npbLive.seasons > 0 || curLg === "NPB") {
    hofLabel = "🏛️ NPB殿堂目安";
    const targetWar = reliever ? 25.0 : 58.0;
    hofPct = Math.min(100, Math.round((npbLive.war / targetWar) * 100));
    hofDone = npbLive.seasons >= 5 && (npbLive.war >= targetWar || (!reliever && npbLive.jaws >= 48.0));
    hofValTxt = `WAR ${npbLive.war.toFixed(1)} / ${targetWar.toFixed(1)}`;
    hofSubTxt = `NPB実働 ${npbLive.seasons}/5年 ・ JAWS ${npbLive.jaws.toFixed(1)}${!reliever ? " (目安48.0)" : ""}`;
  } else if (curLg === "KBO" || kboLive.seasons > 0) {
    hofLabel = "🏛️ KBO殿堂目安";
    const targetWar = reliever ? 20.0 : 45.0;
    hofPct = Math.min(100, Math.round((kboLive.war / targetWar) * 100));
    hofDone = kboLive.seasons >= 8 && (kboLive.war >= targetWar || (!reliever && kboLive.jaws >= 38.0));
    hofValTxt = `WAR ${kboLive.war.toFixed(1)} / ${targetWar.toFixed(1)}`;
    hofSubTxt = `KBO実働 ${kboLive.seasons}/8年 ・ JAWS ${kboLive.jaws.toFixed(1)}`;
  } else if (curLg === "CPBL" || cpblLive.seasons > 0) {
    hofLabel = "🏛️ CPBL殿堂目安";
    const targetWar = reliever ? 18.0 : 42.0;
    hofPct = Math.min(100, Math.round((cpblLive.war / targetWar) * 100));
    hofDone = cpblLive.seasons >= 8 && (cpblLive.war >= targetWar || (!reliever && cpblLive.jaws >= 36.0));
    hofValTxt = `WAR ${cpblLive.war.toFixed(1)} / ${targetWar.toFixed(1)}`;
    hofSubTxt = `CPBL実働 ${cpblLive.seasons}/8年 ・ JAWS ${cpblLive.jaws.toFixed(1)}`;
  } else {
    hofValTxt = `通算WAR ${liveCareerWARAll.toFixed(1)}`;
    hofSubTxt = `Peak7 ${livePeak7All.toFixed(1)} / JAWS ${liveJawsAll.toFixed(1)}`;
  }

  // 3. 永久欠番（同一球団在籍年数・球団別WAR）
  const teamMap = {};
  Object.values(jawsAll.byTeamWAR || {}).forEach(t => {
    teamMap[`${t.leagueMode}:${t.teamName}`] = { ...t };
  });
  const curTeamName = typeof getTeamInfo === "function" ? getTeamInfo(p.teamKey).name : "";
  if (curHasStats && curTeamName && curTeamName !== "不明") {
    const gk = `${curLg}:${curTeamName}`;
    if (!teamMap[gk]) {
      teamMap[gk] = { teamKey: p.teamKey, teamName: curTeamName, leagueMode: curLg, years: 0, war: 0, saves: 0 };
    }
    teamMap[gk].years += 1;
    teamMap[gk].war = Math.round((teamMap[gk].war + curLiveWar) * 10) / 10;
    teamMap[gk].saves += (cur1.sv || 0);
  }
  const teamList = Object.values(teamMap).sort((a, b) => b.war - a.war);
  const curTeamEntry = teamList.find(t => t.teamName === curTeamName && t.leagueMode === curLg) || teamList[0] || {
    teamName: curTeamName || "現球団",
    years: 1,
    war: 0,
    saves: 0
  };
  const isNpbRetUi = (curTeamEntry.leagueMode || curLg) === "NPB";
  const retTargetYears = isNpbRetUi ? 15 : 10;
  const retTargetWar = isNpbRetUi ? (reliever ? 28.0 : 72.0) : (reliever ? 20.0 : 50.0);
  const retTargetSaves = isNpbRetUi ? 350 : 250;
  const retHofYears = isNpbRetUi ? 12 : 8;
  const retHofWar = isNpbRetUi ? (reliever ? 24.0 : 60.0) : (reliever ? 18.0 : 38.0);
  const retHofSaves = 300;
  const retDone = (curTeamEntry.years >= retTargetYears && (reliever ? (curTeamEntry.war >= retTargetWar && curTeamEntry.saves >= retTargetSaves) : curTeamEntry.war >= retTargetWar))
    || (hofDone && curTeamEntry.years >= retHofYears && (reliever ? (curTeamEntry.war >= retHofWar && (!isNpbRetUi || curTeamEntry.saves >= retHofSaves)) : curTeamEntry.war >= retHofWar));
  const retPct = Math.min(100, Math.round(Math.min(1, curTeamEntry.years / retTargetYears) * 40 + Math.min(1, Math.max(0, curTeamEntry.war) / retTargetWar) * 60));

  // 4. 通算マイルストーン進捗（次の節目）
  const pickNextGoal = (label, cur, thresholds, unit) => {
    const next = thresholds.find(t => cur < t);
    if (!next) {
      const top = thresholds[thresholds.length - 1];
      return { text: `${label}: ${cur.toLocaleString()}${unit} (👑${top.toLocaleString()}達成)`, done: true };
    }
    return { text: `${label}: ${cur.toLocaleString()} / ${next.toLocaleString()}${unit}`, done: false };
  };
  const msChips = isP
    ? [
        pickNextGoal("勝", live.w, [50, 100, 150, 200, 250, 300], ""),
        pickNextGoal("K", live.so, [500, 1000, 2000, 2500, 3000], ""),
        reliever || live.sv >= 20
          ? pickNextGoal("S", live.sv, [50, 150, 250, 300, 400], "")
          : pickNextGoal("登板", live.g, [200, 400, 600, 800], "試"),
        ...(live.hld >= 20 ? [pickNextGoal("H", live.hld, [100, 200, 300], "")] : [])
      ]
    : [
        pickNextGoal("安打", live.h, [500, 1000, 1500, 2000, 2500, 3000], ""),
        pickNextGoal("HR", live.hr, [100, 200, 300, 400, 500], ""),
        pickNextGoal("打点", live.rbi, [500, 1000, 1500, 2000], ""),
        pickNextGoal("出場", live.g, [1000, 1500, 2000, 2500], "試")
      ];

  let twoWayConvertSummaryLine = "";
  if (isP && p.batCareer1 && (p.batCareer1.g || 0) > 0) {
    const bcSum = p.batCareer1;
    const bcRates = calcRates(bcSum);
    twoWayConvertSummaryLine = `<div style="margin-top:8px; padding-top:6px; border-top:1px dashed #cbd5e1; font-size:12px; color:#1e3a8a;">⚡ <b>二刀流・1軍打撃通算:</b> ${bcSum.g}試合 / ${bcSum.h || 0}安打 / ${bcSum.hr || 0}本塁打 / ${bcSum.rbi || 0}打点 / 打率 ${bcRates.avg} / OPS ${bcRates.ops}</div>`;
  } else if (!isP && p.pitcherCareer1BeforeConvert && (p.pitcherCareer1BeforeConvert.g || 0) > 0) {
    const pcSum = p.pitcherCareer1BeforeConvert;
    const pcRates = calcPitcherRates(pcSum);
    const cAgeNote = (typeof p.convertAge === "number" && Number.isFinite(p.convertAge)) ? `（${p.convertAge}歳転向）` : "";
    twoWayConvertSummaryLine = `<div style="margin-top:8px; padding-top:6px; border-top:1px dashed #cbd5e1; font-size:12px; color:#1e3a8a;">🔄 <b>転向前・1軍投手通算${cAgeNote}:</b> ${pcSum.g}登板 ${pcSum.w || 0}勝${pcSum.l || 0}敗 ${pcSum.hld || 0}H ${pcSum.sv || 0}S / ${formatInnings(pcSum.ipOuts || 0)}回 ${pcSum.so || 0}奪三振 / 防御率 ${pcRates.era}</div>`;
  }

  return `<div class="career-progress-card">
    <div class="career-progress-head">
      <span>🏅 現役キャリア節目・殿堂メーター</span>
      <span style="font-size:11.5px; color:#475569; font-weight:700;">通算WAR ${liveCareerWARAll.toFixed(1)} / Peak7 ${livePeak7All.toFixed(1)} / JAWS ${liveJawsAll.toFixed(1)}</span>
    </div>
    <div class="career-progress-grid">
      <div class="career-meter-box">
        <div class="career-meter-title"><span>${meiTitle}</span><span class="career-meter-val">${meiValTxt}</span></div>
        <div class="career-meter-bar"><div class="career-meter-fill${meiDone ? " is-done" : ""}" style="width:${meiPct}%;"></div></div>
        <div class="career-meter-sub">${meiSubTxt}</div>
      </div>
      <div class="career-meter-box">
        <div class="career-meter-title"><span>${hofLabel}</span><span class="career-meter-val">${hofValTxt}</span></div>
        <div class="career-meter-bar"><div class="career-meter-fill${hofDone ? " is-done" : ""}" style="width:${hofPct}%;"></div></div>
        <div class="career-meter-sub">${hofSubTxt}</div>
      </div>
      <div class="career-meter-box" style="grid-column: 1 / -1;">
        <div class="career-meter-title"><span>🎗️ 永久欠番目安（${escapeEventModalHtml(curTeamEntry.teamName)}）</span><span class="career-meter-val">${curTeamEntry.years}年 / WAR ${curTeamEntry.war.toFixed(1)}</span></div>
        <div class="career-meter-bar"><div class="career-meter-fill${retDone ? " is-done" : ""}" style="width:${retPct}%;"></div></div>
        <div class="career-meter-sub">基準: 同一球団${retTargetYears}年以上＆WAR ${reliever ? `${retTargetWar.toFixed(1)}・${retTargetSaves}S` : retTargetWar.toFixed(1)}（殿堂入り時は${retHofYears}年以上＆WAR ${reliever ? `${retHofWar.toFixed(1)}${isNpbRetUi ? `・${retHofSaves}S` : ""}` : retHofWar.toFixed(1)}）${retDone ? " — ✅ 基準到達！" : ""}</div>
      </div>
    </div>
    <div class="career-milestone-chips">${msChips.map(ch => `<span class="career-ms-chip${ch.done ? " is-done" : ""}">${ch.text}</span>`).join("")}</div>
    ${twoWayConvertSummaryLine}
  </div>`;
}

function renderCareerReport(canvasId, listId, abilityCanvasId = null) {
  if (canvasId === "tabSalaryChart") {
    const sumEl = document.getElementById("tabCareerProgressSummary");
    if (sumEl) {
      sumEl.innerHTML = buildActiveCareerProgressCardHtml(player);
    }
  }
  drawSalaryTrendChart(canvasId);
  const abCanvas = abilityCanvasId || (canvasId === "retireSalaryChart" ? "retireAbilityChart" : (canvasId === "tabSalaryChart" ? "tabAbilityChart" : null));
  if (abCanvas) {
    drawAbilityTrendChart(abCanvas);
  }
  const listEl = document.getElementById(listId);
  if (!listEl) return;
  const challengeBadgesHtml = buildChallengesBadgeHtml(player, false);
  const entries = buildCareerHighlightEntries();
  if (entries.length === 0) {
    listEl.innerHTML = challengeBadgesHtml + `<div style="color:#64748b;">まだハイライト記録がありません。シーズンを進めるとここに野球人生の転機が刻まれます。</div>`;
    return;
  }
  listEl.innerHTML = challengeBadgesHtml + entries.map(e =>
    `<div style="padding:4px 0; border-bottom:1px dashed #e2e8f0;"><span style="color:#1e40af; font-weight:700;">${e.year}年（${e.age}歳）：</span>${e.text}</div>`
  ).join("");
}

function collectPlayerTeamTrail(p) {
  const list = [];
  const seen = new Set();
  if (!p) return list;
  const formatTrailItem = (tKey, tName, lgMode) => {
    const base = String(tName || "").replace(/^【[^】]+】/, "").split("(")[0].trim();
    if (!base || base === "不明" || base.includes("兵役") || base.includes("尚武")) return null;
    const normLg = typeof normalizeStrictLeagueCode === "function" ? normalizeStrictLeagueCode(lgMode || "") : (lgMode || "");
    const resolvedMeta = (!tKey || !normLg) && typeof resolveTeamMetaStrict === "function"
      ? resolveTeamMetaStrict(tKey || "", base, normLg, base)
      : null;
    const useKey = tKey || (resolvedMeta ? resolvedMeta.teamKey : "");
    const useLg = normLg || (resolvedMeta ? resolvedMeta.league : "");
    const disp = (typeof formatOfferTeamName === "function" && useKey && useLg)
      ? formatOfferTeamName(useKey, useLg, base)
      : base;
    const dedupKey = (useLg && useKey) ? `${useLg}:${useKey}` : disp;
    return { disp, dedupKey };
  };
  const hist = Array.isArray(p.history) ? p.history : [];
  hist.forEach(h => {
    if (!h) return;
    const tn = (h.teamName || (h.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(h.teamKey)?.name : "") || "").trim();
    const item = formatTrailItem(h.teamKey || "", tn, h.leagueMode || (h.isMLB ? "MLB" : ""));
    if (item && !seen.has(item.dedupKey)) {
      seen.add(item.dedupKey);
      list.push(item.disp);
    }
  });
  const curName = p.teamKey && typeof getTeamInfo === "function" ? (getTeamInfo(p.teamKey)?.name || "").split("(")[0].trim() : "";
  const curItem = formatTrailItem(p.teamKey || "", curName, p.leagueMode || "");
  if (curItem && !seen.has(curItem.dedupKey)) {
    seen.add(curItem.dedupKey);
    list.push(curItem.disp);
  }
  return list;
}

function collectPlayerTitleSummary(p) {
  const map = {};
  if (!p || !Array.isArray(p.history)) return [];
  p.history.forEach(h => {
    if (!h || !Array.isArray(h.titles)) return;
    h.titles.forEach(t => {
      if (!t) return;
      const tn = typeof t === "string" ? t.trim() : String(t.name || "").trim();
      if (!tn || tn.startsWith("兵役完了")) return;
      const tc = (typeof t === "object" && t.class) ? String(t.class) : "t-awd";
      if (!map[tn]) map[tn] = { name: tn, class: tc, count: 0 };
      map[tn].count += 1;
    });
  });
  return Object.values(map).sort((a, b) => {
    const aMonthly = a.name.startsWith("月間MVP") ? 1 : 0;
    const bMonthly = b.name.startsWith("月間MVP") ? 1 : 0;
    if (aMonthly !== bMonthly) return aMonthly - bMonthly;
    return b.count - a.count;
  });
}

function selectLegacyTopHighlights(entries, maxCount = 5) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  if (entries.length <= maxCount) return entries;
  const ranked = entries.map((e, idx) => {
    const txt = String((e && e.text) || "");
    let w = 0;
    if (/殿堂|名球会|永久欠番|2000本|200勝|250セーブ|400本|300勝|三冠王/.test(txt)) w += 100;
    if (/MVP|沢村賞|サイ・ヤング|日本一|ワールドシリーズ|WS|WBC|世界一/.test(txt)) w += 70;
    if (/MLB|メジャー|ポスティング|FA/.test(txt)) w += 45;
    if (/初タイトル|1000本|100勝|100セーブ|200本|2000奪三振|10億円|5億円/.test(txt)) w += 35;
    if (/ドラフト|プロキャリア|1億円/.test(txt)) w += 20;
    if (/現役生活に幕/.test(txt)) w += 15;
    return { e, w, idx };
  });
  ranked.sort((a, b) => (b.w - a.w) || (b.idx - a.idx));
  const pickedIdx = new Set(ranked.slice(0, maxCount).map(x => x.idx));
  return entries.filter((_, idx) => pickedIdx.has(idx));
}

function processRetirement() {
  if (typeof player !== "undefined" && player) {
    player.careerPeakSalary = Math.max(player.careerPeakSalary || 0, player.salary || 0);
    const remBuyoutYrsRet = Math.max(0, Math.floor(Number(player.mlbBuyoutGuaranteedYears) || 0));
    const remBuyoutAnnRet = Math.max(0, Number(player.mlbBuyoutGuaranteedAnnual) || 0);
    if (remBuyoutYrsRet > 0 && remBuyoutAnnRet > 0) {
      const settleBuyoutAmt = remBuyoutYrsRet * remBuyoutAnnRet;
      player.totalSalary = (Number(player.totalSalary) || 0) + settleBuyoutAmt;
      player.funds = (typeof getFunds === "function" ? getFunds() : (Number(player.funds) || 0)) + settleBuyoutAmt;
      player.mlbBuyoutRetiredSettlement = (Number(player.mlbBuyoutRetiredSettlement) || 0) + settleBuyoutAmt;
      player.mlbBuyoutGuaranteedYears = 0;
      player.mlbBuyoutGuaranteedAnnual = 0;
      delete player._mlbBuyoutStartYear;
    }
  }
  document.getElementById("actionButtons").style.display = "none";
  const retScreen = document.getElementById("retirementScreen");
  retScreen.style.display = "block";

  const isAmateurRetire = (player.proYear || 0) === 0;
  if (isAmateurRetire) {
    document.getElementById("proHeaderArea").style.display = "none";
    document.getElementById("proStatsGrid").style.display = "none";
    document.getElementById("milestoneBar").style.display = "none";
    ["twoWayProBatStatsWrap", "twoWayAmatBatStatsWrap", "twoWaySubTabSlotP2", "twoWaySubTabSlotBat2"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    document.getElementById("proLogCard").style.display = "none";
    document.getElementById("proStatsCard").style.display = "block";
    const t1 = document.getElementById("tab1軍");
    const t2 = document.getElementById("tab2軍");
    const tAmat = document.getElementById("tabAmateur");
    if (t1) t1.style.display = "";
    if (t2) t2.style.display = "";
    if (tAmat) tAmat.style.display = "";
    switchTab("amateur");
    renderAmateurStatsTab();
  }

  const isP = Boolean(player.isPitcher);
  const tSalary = player.totalSalary || 0;
  const c1 = player.career1 || createStatObject(isP);
  const c2 = player.career2 || createStatObject(isP);
  const cG1 = c1.g || 0;
  const cG2 = c2.g || 0;

  const amatRecsForScore = Array.isArray(player.amateurRecords) && player.amateurRecords.length > 0
    ? player.amateurRecords
    : (typeof amateur !== "undefined" && amateur && Array.isArray(amateur.seasonRecords) ? amateur.seasonRecords : []);
  const isAmatP = Boolean(
    isP ||
    player.convertedFromPitcher ||
    amatRecsForScore.some(r => r && (r.ipOuts > 0 || r.ipStr) && !(r.ab > 0))
  );
  let finalScore = 0;
  if (isAmateurRetire) {
    amatRecsForScore.forEach(r => {
      if (isAmatP) {
        finalScore += (r.w || 0) * 280 + (r.sv || 0) * 180 + (r.so || 0) * 18 + Math.floor((r.ipOuts || 0) / 3) * 15 + (r.g || 0) * 10;
      } else {
        finalScore += (r.h || 0) * 24 + (r.hr || 0) * 90 + (r.rbi || 0) * 18 + (r.sb || 0) * 18 + (r.g || 0) * 8;
      }
      if (Array.isArray(r.titles)) finalScore += r.titles.length * 1200;
    });
    finalScore = Math.floor(finalScore);
  } else {
    finalScore = calculateCareerScore();
  }
  
  document.getElementById("retirePlayerName").innerText = isAmateurRetire
    ? `${player.name} (アマチュア引退 / 最終年齢: ${player.age}歳)`
    : `${player.name} (プロ${player.proYear}年 / 最終年齢: ${player.age}歳)`;
  document.getElementById("retireScore").innerText = `⭐ キャリアスコア: ${finalScore.toLocaleString()} pt`;

  let statsHtml = isAmateurRetire ? `<b>【アマチュア・独立リーグ通算成績】</b><br>` : `<b>【通算成績】</b><br>`;
  const allAmatAchievements = [
    ...(amateur.hsTitles || []),
    ...(amateur.collegeTitles || []),
    ...(amateur.corpTitles || []),
    ...(amateur.indTitles || [])
  ];
  const amatSuffix = allAmatAchievements.length > 0 ? `（実績: ${allAmatAchievements.join("・")}）` : "";
  statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>出身経歴:</b> ${amateur.backgroundHistory}${amatSuffix}</span><br>`;
  if (isAmateurRetire) {
    const amatRecs = Array.isArray(player.amateurRecords) && player.amateurRecords.length > 0
      ? player.amateurRecords
      : (Array.isArray(amateur.seasonRecords) ? amateur.seasonRecords : []);
    if (isAmatP) {
      let aG = 0, aW = 0, aL = 0, aSV = 0, aIpO = 0, aSO = 0;
      amatRecs.forEach(r => { aG += r.g || 0; aW += r.w || 0; aL += r.l || 0; aSV += r.sv || 0; aIpO += r.ipOuts || 0; aSO += r.so || 0; });
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>アマ・独立L通算:</b> ${aG}登板 ${aW}勝${aL}敗 ${aSV}S / ${Math.floor(aIpO / 3)}.${aIpO % 3}回 / ${aSO}奪三振</span><br>`;
    } else {
      let aG = 0, aAB = 0, aH = 0, aHR = 0, aRBI = 0, aSB = 0;
      amatRecs.forEach(r => { aG += r.g || 0; aAB += r.ab || 0; aH += r.h || 0; aHR += r.hr || 0; aRBI += r.rbi || 0; aSB += r.sb || 0; });
      const aAvg = aAB > 0 ? (aH / aAB).toFixed(3).replace(/^0/, "") : ".000";
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>アマ・独立L通算:</b> ${aG}試合 ${aAB}打数 ${aH}安打 (打率${aAvg}) / ${aHR}本塁打 / ${aRBI}打点 / ${aSB}盗塁</span><br>`;
    }
    statsHtml += `<span style="display:inline-block; margin-top:5px; color:#475569;">※画面下部の「🏫 アマ・独立L成績」テーブルで全年度別の詳細成績を確認できます。</span>`;
  } else if (isP) {
    const pr = calcPitcherRates(c1);
    const cRel1 = Math.max(0, cG1 - (c1.gs || 0));
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍登板:</b> ${cG1}試合（先発 ${c1.gs || 0} / 救援 ${cRel1} / ${formatInnings(c1.ipOuts)}回） / <b>2軍登板:</b> ${cG2}試合</span><br>`;
    if (typeof getCareerPitcherRoleGamesMap === "function" && typeof formatPitcherRoleGamesText === "function") {
      const retPitchMap = getCareerPitcherRoleGamesMap(player, { includeCurrent: false });
      const retPitchText = formatPitcherRoleGamesText(retPitchMap, player.posName, { compact: false });
      if (retPitchText) {
        statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍起用・順序別:</b> ${retPitchText}</span><br>`;
      }
    }
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>通算:</b> ${c1.w || 0}勝${c1.l || 0}敗 ${c1.hld || 0}H ${c1.sv || 0}S / ${c1.so || 0}奪三振 / 防御率 ${pr.era} / WHIP ${pr.whip} / K/9 ${pr.k9}</span><br>`;
    if ((c1.gs || 0) > 0 || (c1.noHitters || 0) > 0 || (c1.perfectGames || 0) > 0) {
      let extraP = [];
      if ((c1.gs || 0) > 0) extraP.push(`QS ${c1.qs || 0}回`);
      if ((c1.noHitters || 0) > 0) extraP.push(`ノーヒットノーラン ${c1.noHitters}回`);
      if ((c1.perfectGames || 0) > 0) extraP.push(`完全試合 ${c1.perfectGames}回`);
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>投球記録:</b> ${extraP.join(" / ")}</span><br>`;
    }
    if (player.batCareer1 && (player.batCareer1.g || 0) > 0) {
      const bcRet = player.batCareer1;
      const bcRetR = calcRates(bcRet);
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#1e3a8a;"><b>⚡ 二刀流・1軍打撃通算:</b> ${bcRet.g}試合 / ${bcRet.h || 0}安打 / ${bcRet.hr || 0}本塁打 / ${bcRet.rbi || 0}打点 / 打率 ${bcRetR.avg} / OPS ${bcRetR.ops}</span><br>`;
    }
  } else {
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍出場:</b> ${cG1}試合 / <b>2軍出場:</b> ${cG2}試合</span><br>`;
    if (typeof getCareerBatterPosGamesMap === "function" && typeof formatBatterPosGamesText === "function") {
      const retPosMap = getCareerBatterPosGamesMap(player, { includeCurrent: false });
      const retPosText = formatBatterPosGamesText(retPosMap, player.posKey, player.posName, { compact: false });
      if (retPosText) {
        statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍ポジション別:</b> ${retPosText}</span><br>`;
      }
    }
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍通算:</b> 安打 ${c1.h || 0} / 本塁打 ${c1.hr || 0} / 打点 ${c1.rbi || 0} / 盗塁 ${c1.sb || 0}</span><br>`;
    if (player.pitcherCareer1BeforeConvert && (player.pitcherCareer1BeforeConvert.g || 0) > 0) {
      const pcRet = player.pitcherCareer1BeforeConvert;
      const pcRetR = calcPitcherRates(pcRet);
      const convAgeNote = (typeof player.convertAge === "number" && Number.isFinite(player.convertAge)) ? `（${player.convertAge}歳転向）` : "";
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#1e3a8a;"><b>🔄 転向前・1軍投手通算${convAgeNote}:</b> ${pcRet.g}登板 ${pcRet.w || 0}勝${pcRet.l || 0}敗 ${pcRet.hld || 0}H ${pcRet.sv || 0}S / ${formatInnings(pcRet.ipOuts || 0)}回 ${pcRet.so || 0}奪三振 / 防御率 ${pcRetR.era}</span><br>`;
    }
  }
  const unlockedMilestones = !isAmateurRetire ? getUnlockedMilestoneObjects() : [];
  if (!isAmateurRetire) {
    if (typeof unlockMilestonesInDex === "function") {
      unlockMilestonesInDex(player.milestones || [], player);
    }
    if (typeof updateCareerMyRecords === "function") {
      updateCareerMyRecords(player, { includeCurrent: false });
    }
    const histList = Array.isArray(player.history) ? player.history : [];
    const teamPath = [];
    histList.forEach(h => {
      const tName = (h && h.teamName) || (h && h.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(h.teamKey)?.name : "");
      if (tName && tName !== "不明" && teamPath[teamPath.length - 1] !== tName) {
        teamPath.push(tName);
      }
    });
    const curTeamName = player.teamKey && typeof getTeamInfo === "function" ? getTeamInfo(player.teamKey)?.name : "";
    if (curTeamName && curTeamName !== "不明" && teamPath[teamPath.length - 1] !== curTeamName) {
      teamPath.push(curTeamName);
    }
    if (teamPath.length > 0) {
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>球団遍歴:</b> ${teamPath.join(" → ")}</span><br>`;
    }
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>獲得タイトル:</b> 計${player.totalTitles || 0}個</span><br>`;
    const legacy = typeof evaluateRetirementLegacy === "function" ? evaluateRetirementLegacy(player) : null;
    if (legacy) {
      player.careerLegacy = legacy;
      if (legacy.retiredNumbers && legacy.retiredNumbers.length > 0) {
        player.isRetiredNumber = true;
      }
      if (legacy.mlbHof && legacy.mlbHof.inducted) {
        player.mlbHofInducted = true;
      }
      if (legacy.npbHof && legacy.npbHof.meikyukai) {
        player.isMeikyukai = true;
      }
    }
    if (typeof checkMilestones === "function") {
      checkMilestones(null, []);
    }
    const unlockedMilestonesAfterLegacy = getUnlockedMilestoneObjects();
    const unlockedRareAfterLegacy = typeof getUnlockedRareMilestoneObjects === "function"
      ? getUnlockedRareMilestoneObjects(player)
      : [];
    if (typeof evaluateAndUnlockChallenges === "function") {
      evaluateAndUnlockChallenges(player, {
        mlbHofInducted: Boolean(legacy && legacy.mlbHof && legacy.mlbHof.inducted),
        isRetiredNumber: Boolean(legacy && legacy.retiredNumbers && legacy.retiredNumbers.length > 0),
        isMeikyukai: Boolean(legacy && legacy.npbHof && legacy.npbHof.meikyukai)
      });
    }
    if (typeof updateReplayDexFromPlayer === "function") {
      updateReplayDexFromPlayer(player, { isRetired: true });
    }
    if (typeof updateNpb12MasteryFromPlayer === "function") {
      updateNpb12MasteryFromPlayer(player, { isRetired: true });
    }
    if (unlockedRareAfterLegacy.length > 0) {
      const rareStr = unlockedRareAfterLegacy.map(m => `${m.icon || "🌟"}${m.name}`).join("・");
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#6d28d9;"><b>🌟 獲得レア称号 (${unlockedRareAfterLegacy.length}個):</b> ${rareStr}</span><br>`;
    }
    if (unlockedMilestonesAfterLegacy.length > 0) {
      const mStr = unlockedMilestonesAfterLegacy.map(m => `${m.icon}${m.name}`).join("・");
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>獲得称号 (${unlockedMilestonesAfterLegacy.length}個):</b> ${mStr}</span><br>`;
    }
    const highlights = getCareerHighlights();
    if (highlights) {
      if (highlights.isPitcher) {
        statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>キャリアハイ (${highlights.yearLabel}):</b> 防御率 ${highlights.eraStr} / ${highlights.w}勝 / ${highlights.hld}H / ${highlights.sv}S / ${highlights.so}奪三振 / 年俸 ${formatMoney(highlights.salary)}円</span><br>`;
      } else {
        statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>キャリアハイ (${highlights.yearLabel}):</b> 打率 ${highlights.avgStr} / ${highlights.h}安打 / ${highlights.hr}本塁打 / ${highlights.rbi}打点 / 年俸 ${formatMoney(highlights.salary)}円</span><br>`;
      }
    }
    if (typeof getCareerWARSummary === "function" && typeof formatCareerWARText === "function") {
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#1d4ed8; font-weight:bold;">${formatCareerWARText(getCareerWARSummary(player))}</span><br>`;
    }
    if ((Number(player.mlbDeferredBalance) || 0) > 0) {
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#0f766e; font-weight:bold;">🏦 後払い契約精算（引退後受取予定総額：${formatMoney(player.mlbDeferredBalance)}円）</span><br>`;
    }
    if ((Number(player.mlbBuyoutRetiredSettlement) || 0) > 0) {
      statsHtml += `<span style="display:inline-block; margin-top:5px; color:#0f766e; font-weight:bold;">💼 MLB解雇後・残余保証年俸精算（引退時一括計上：${formatMoney(player.mlbBuyoutRetiredSettlement)}円）</span><br>`;
    }
    statsHtml += `<span style="display:inline-block; margin-top:5px; color:#b7791f; font-weight:bold;">生涯獲得年俸: ${formatMoney(tSalary)}円</span>`;
  }
  
  ensureRetireTableShareButton();
  const retireSummaryEl = document.getElementById("retireStatsSummary");
  retireSummaryEl.innerHTML = statsHtml;

  let legacyCardEl = document.getElementById("retireLegacyCard");
  if (!legacyCardEl && retireSummaryEl && retireSummaryEl.parentNode) {
    legacyCardEl = document.createElement("div");
    legacyCardEl.id = "retireLegacyCard";
    legacyCardEl.style.cssText = "margin: 12px auto; padding: 14px 16px; border-radius: 10px; border: 1px solid #cbd5e1; background: linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%); max-width: 780px; text-align: left; font-size: 13.5px; line-height: 1.75; color: #1e293b;";
    retireSummaryEl.insertAdjacentElement("afterend", legacyCardEl);
  }
  if (legacyCardEl) {
    const leg = !isAmateurRetire ? (player.careerLegacy || (typeof evaluateRetirementLegacy === "function" ? evaluateRetirementLegacy(player) : null)) : null;
    if (!isAmateurRetire && leg) {
      const legacyScore = resolveArchiveScoreValue({
        careerScore: finalScore,
      scoreFormulaVersion: 5,
        scoreFormulaVersion: 5,
        totalSalary: tSalary,
        hits: c1.h || 0,
        hr: c1.hr || 0,
        rbi: c1.rbi || 0,
        sb: c1.sb || 0,
        wins: c1.w || 0,
        saves: c1.sv || 0,
        holds: c1.hld || 0,
        so: c1.so || 0,
        games: cG1,
        titlesCount: player.totalTitles || 0,
        legacyGrade: leg.grade,
        isPitcher: isP
      });
      const legacyScoreTier = getArchiveScoreTier(legacyScore);
      legacyCardEl.style.display = "block";
      legacyCardEl.style.border = legacyScoreTier.cardBorder;
      legacyCardEl.style.borderLeft = legacyScoreTier.cardBorderLeft;
      legacyCardEl.style.background = legacyScoreTier.legacyCardBg;
      const gradeColors = {
        SSS: "#b91c1c", SS: "#b45309", S: "#1d4ed8", A: "#0f766e", B: "#334155", C: "#475569", D: "#64748b"
      };
      const gCol = gradeColors[leg.grade] || "#334155";
      const leagueOrder = [
        { key: "NPB", label: "🇯🇵 NPB" },
        { key: "MLB", label: "🇺🇸 MLB" },
        { key: "KBO", label: "🇰🇷 KBO" },
        { key: "CPBL", label: "🇹🇼 CPBL" }
      ];
      const lgRows = leagueOrder
        .filter(item => leg.byLeague[item.key] && leg.byLeague[item.key].seasons > 0)
        .map(item => {
          const d = leg.byLeague[item.key];
          return `<span style="display:inline-block; margin-right:12px;"><b>${item.label}</b>(${d.seasons}年): WAR ${d.careerWAR.toFixed(1)} / Peak7 ${d.peak7WAR.toFixed(1)} / JAWS ${d.jaws.toFixed(1)}</span>`;
        });
      const hofBadges = [];
      if (leg.npbHof?.meikyukai) {
        const meiLabel = leg.npbHof.meikyukaiSpecial ? "🌟 日本プロ野球名球会（特例入会）" : "🌟 日本プロ野球名球会認定";
        hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#fef3c7; color:#92400e; font-weight:700; margin-right:6px;">${meiLabel}</span>`);
      }
      if (leg.npbHof?.inducted) {
        hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#dbeafe; color:#1e40af; font-weight:700; margin-right:6px;">${leg.npbHof.statusText || "🏛️ NPB野球殿堂入り"}</span>`);
      } else if (leg.npbHof?.statusText) {
        hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#f1f5f9; color:#475569; font-weight:700; margin-right:6px;">${leg.npbHof.statusText}</span>`);
      }
      if (leg.kboHof?.inducted) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#e0f2fe; color:#0369a1; font-weight:700; margin-right:6px;">${leg.kboHof.statusText}</span>`);
      if (leg.cpblHof?.inducted) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#ede9fe; color:#5b21b6; font-weight:700; margin-right:6px;">${leg.cpblHof.statusText}</span>`);
      const mlbHofHtml = leg.mlbHof?.eligible
        ? `<div><b>🇺🇸 MLB殿堂選考:</b> <span style="font-weight:700; color:${leg.mlbHof.inducted ? "#b45309" : "#475569"};">${leg.mlbHof.statusText}</span>${leg.mlbHof.note ? `<br><span style="font-size:12px; color:#64748b;">${leg.mlbHof.note}</span>` : ""}</div>`
        : `<div style="font-size:12.5px; color:#64748b;"><b>🇺🇸 MLB殿堂選考:</b> ${leg.mlbHof?.statusText || "資格対象外"}</div>`;
      const retiredNumHtml = leg.retiredNumbers && leg.retiredNumbers.length > 0
        ? `<div><b>🏅 永久欠番決定:</b> ${leg.retiredNumbers.map(r => `<span style="color:#b45309; font-weight:700;">${r.teamName}${r.uniformNumber ? `（#${r.uniformNumber}）` : ""}</span>[${r.years}年 / WAR ${r.war.toFixed(1)}]`).join("・")}</div>`
        : `<div><b>🏅 永久欠番:</b> <span style="color:#64748b;">該当なし</span></div>`;

      let legendBenchmarkHtml = "";
      if (typeof evaluateLegendRecordProgress === "function") {
        const legProg = evaluateLegendRecordProgress(player, { includeUnplayed: false });
        const reached = legProg.filter(it => it.stageLevel >= 1).sort((a, b) => b.stageLevel - a.stageLevel);
        const nearList = legProg
          .filter(it => it.remaining !== null && it.remaining > 0 && ((it.key === "h" || it.key === "so") ? it.remaining <= 50 : it.remaining <= 15))
          .sort((a, b) => a.remaining - b.remaining);
        const lines = [];
        if (reached.length > 0) {
          lines.push(`<div><b>📊 歴代レジェンド記録目安：</b>${reached.slice(0, 4).map(it => `<span style="display:inline-block; padding:1px 7px; margin:1px 4px 1px 0; border-radius:999px; background:#fef3c7; border:1px solid #f59e0b; color:#92400e; font-size:11.5px; font-weight:700;">${escapeEventModalHtml(it.label)}(${it.current.toLocaleString()}${it.unit}): ${escapeEventModalHtml(it.stageText)}</span>`).join("")}</div>`);
        }
        if (nearList.length > 0) {
          const prefix = reached.length > 0 ? "<b>到達目前：</b>" : "<b>📊 歴代レジェンド記録目安（到達目前）：</b>";
          lines.push(`<div style="font-size:12px; color:#475569;">${prefix}${nearList.slice(0, 2).map(it => `${escapeEventModalHtml(it.label)} ${escapeEventModalHtml(it.nextGoalText)}`).join(" ／ ")}</div>`);
        }
        if (lines.length > 0) {
          legendBenchmarkHtml = `<div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1;">${lines.join("")}</div>`;
        }
      }

      const retiredRareList = (typeof getUnlockedRareMilestoneObjects === "function"
        ? getUnlockedRareMilestoneObjects(player)
        : []).slice().sort((a, b) => ((b.tier === "mythic" ? 1 : 0) - (a.tier === "mythic" ? 1 : 0)));
      const retiredNormalList = typeof getUnlockedMilestoneObjects === "function"
        ? getUnlockedMilestoneObjects()
        : [];
      const legacyTeamList = collectPlayerTeamTrail(player);
      const legacyTitleSummary = collectPlayerTitleSummary(player).filter(t => !t.name.startsWith("月間MVP"));
      const totalChampsLeg =
        (player.leagueChampions || 0) +
        (player.japanChampions || 0) +
        (player.wsChampions || 0) +
        (player.kboChampions || 0) +
        (player.cpblChampions || 0);
      const champParts = [];
      if ((player.japanChampions || 0) > 0) champParts.push(`日本一${player.japanChampions}回`);
      if ((player.wsChampions || 0) > 0) champParts.push(`WS制覇${player.wsChampions}回`);
      if ((player.kboChampions || 0) > 0) champParts.push(`韓国S制覇${player.kboChampions}回`);
      if ((player.cpblChampions || 0) > 0) champParts.push(`台湾S制覇${player.cpblChampions}回`);
      if ((player.leagueChampions || 0) > 0) champParts.push(`リーグ優勝${player.leagueChampions}回`);
      const retiredChallengeIds = Array.isArray(player.challengesUnlocked) ? player.challengesUnlocked : [];
      const highlightGridHtml = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:6px; margin-bottom:8px; font-variant-numeric:tabular-nums;">
          <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px;">
            <div style="font-size:10.5px; color:#64748b; font-weight:700;">🏟️ 在籍球団数</div>
            <div style="font-size:13px; font-weight:800; color:#0f172a;">${legacyTeamList.length || 1}球団${player.hasPlayedMLB ? ` <span class="title-badge" style="background:#1a365d;">MLB</span>` : ""}</div>
            ${legacyTeamList.length > 0 ? `<div style="font-size:10.5px; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeEventModalHtml(legacyTeamList.join(" → "))}">${escapeEventModalHtml(legacyTeamList.join(" → "))}</div>` : ""}
          </div>
          <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px;">
            <div style="font-size:10.5px; color:#64748b; font-weight:700;">👑 主要実績・優勝</div>
            <div style="font-size:13px; font-weight:800; color:${totalChampsLeg > 0 ? "#1d4ed8" : "#0f172a"};">優勝${totalChampsLeg}回 / タイトル${player.totalTitles || 0}個</div>
            <div style="font-size:10.5px; color:#475569;">${champParts.length > 0 ? escapeEventModalHtml(champParts.join("・")) : "チーム優勝未経験"}</div>
          </div>
          <div style="background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px;">
            <div style="font-size:10.5px; color:#64748b; font-weight:700;">🌟 獲得称号サマリー</div>
            <div style="font-size:13px; font-weight:800; color:${retiredRareList.length > 0 ? "#b45309" : "#0f172a"};">レア ${retiredRareList.length} / 縛り ${retiredChallengeIds.length} / 通常 ${retiredNormalList.length}</div>
            <div style="font-size:10.5px; color:#b7791f; font-weight:700;">生涯年俸 ${formatMoney(tSalary)}円</div>
          </div>
        </div>
      `;

      const legacyTitleBadgesHtml = legacyTitleSummary.length > 0
        ? legacyTitleSummary.map(t => {
            const cntTxt = t.count > 1 ? ` ×${t.count}` : "";
            return `<span class="title-badge ${escapeEventModalHtml(t.class || "t-awd")}" style="font-size:11px; margin:1px 3px 1px 0;">👑 ${escapeEventModalHtml(t.name)}${cntTxt}</span>`;
          }).join("")
        : ((player.totalTitles || 0) > 0
            ? `<span style="font-size:12px; color:#334155; font-weight:700;">計 ${player.totalTitles}個</span>`
            : `<span style="font-size:12px; color:#64748b;">獲得タイトルなし</span>`);

      const legacyAchievementsBoxHtml = `
        <div style="margin-top:8px; padding:9px 11px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; font-variant-numeric:tabular-nums;">
          <div style="font-weight:800; font-size:12.5px; color:#0f172a; margin-bottom:5px;">🏆 主要実績・殿堂・タイトル</div>
          <div><b>📊 通算JAWS（1軍公式戦）:</b> <span style="color:#1d4ed8; font-weight:800;">通算WAR ${leg.total.careerWAR.toFixed(1)}</span> / <b>Peak7 ${leg.total.peak7WAR.toFixed(1)}</b> / <b style="color:#0f766e;">JAWS ${leg.total.jaws.toFixed(1)}</b></div>
          ${lgRows.length > 0 ? `<div style="font-size:12px; color:#334155; margin-top:2px;">${lgRows.join("")}</div>` : ""}
          <div style="margin-top:5px;"><b>👑 獲得タイトル:</b> ${legacyTitleBadgesHtml}</div>
          ${hofBadges.length > 0 ? `<div style="margin-top:5px;">${hofBadges.join("")}</div>` : ""}
          <div style="margin-top:4px;">${mlbHofHtml}</div>
          <div style="margin-top:3px;">${retiredNumHtml}</div>
        </div>
      `;

      const legCareerHigh = typeof getCareerHighlights === "function" ? getCareerHighlights() : null;
      const legCareerHighText = legCareerHigh
        ? (legCareerHigh.isPitcher
          ? `${legCareerHigh.yearLabel}: 防御率 ${legCareerHigh.eraStr} / ${legCareerHigh.w}勝 / ${legCareerHigh.hld}H / ${legCareerHigh.sv}S / ${legCareerHigh.so}振`
          : `${legCareerHigh.yearLabel}: 打率 ${legCareerHigh.avgStr} / ${legCareerHigh.h}安 / ${legCareerHigh.hr}本 / ${legCareerHigh.rbi}点`)
        : "";
      const legHighlightEntries = typeof buildCareerHighlightEntries === "function" ? buildCareerHighlightEntries() : [];
      const topHighlightLines = selectLegacyTopHighlights(legHighlightEntries, 5);
      const careerHighlightsSummaryHtml = (legCareerHighText || topHighlightLines.length > 0)
        ? `
          <div style="margin-top:8px; padding:8px 10px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; font-variant-numeric:tabular-nums;">
            <div style="font-weight:800; font-size:12.5px; color:#0f172a; margin-bottom:4px;">✨ キャリアハイ＆主なハイライト</div>
            ${legCareerHighText ? `<div style="font-size:12px; color:#1e40af; font-weight:700; margin-bottom:${topHighlightLines.length > 0 ? "4px" : "0"};">🔥 キャリアハイ（${escapeEventModalHtml(legCareerHighText)}）</div>` : ""}
            ${topHighlightLines.length > 0 ? `<div style="display:flex; flex-direction:column; gap:2px; font-size:11.5px; color:#334155;">${topHighlightLines.map(e => `<div>• <b>${e.year}年(${e.age}歳)</b> ${e.text}</div>`).join("")}</div>` : ""}
          </div>
        `
        : "";

      const retiredRareHtml = retiredRareList.length > 0
        ? `
          <div style="margin-top:8px; padding:8px 10px; border-radius:8px; background:linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border:1.5px solid #f59e0b;">
            <div style="font-weight:800; font-size:12.5px; color:#92400e; margin-bottom:5px;">🌟 獲得レア・超高難易度称号 (${retiredRareList.length}個)</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${retiredRareList.map(m => buildRareMilestoneBadgeHtml(m, false)).join("")}
            </div>
          </div>
        `
        : "";
      const retiredNormalHtml = retiredNormalList.length > 0
        ? `
          <div style="margin-top:8px; padding:8px 10px; border-radius:8px; background:#f8fafc; border:1px solid #cbd5e1;">
            <div style="font-weight:800; font-size:12.5px; color:#334155; margin-bottom:5px;">🎖️ 獲得通常称号 (${retiredNormalList.length}個)</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${retiredNormalList.map(m => `<span class="milestone-badge" title="${escapeEventModalHtml(m.desc)}">${m.icon} ${escapeEventModalHtml(m.name)}</span>`).join("")}
            </div>
          </div>
        `
        : "";
      legacyCardEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-bottom:1px solid ${legacyScoreTier.headerDivider}; padding-bottom:8px; margin-bottom:8px;">
          <b style="font-size:15px; color:#0f172a;">🏛️ キャリアレガシー＆殿堂・JAWS評価</b>
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-variant-numeric:tabular-nums;">
            <span style="display:inline-flex; align-items:center; padding:3px 10px; border-radius:999px; font-size:12.5px; font-weight:800; white-space:nowrap; ${legacyScoreTier.badgeStyle}" title="キャリアスコア帯: ${escapeEventModalHtml(legacyScoreTier.label)}">⭐ ${legacyScore.toLocaleString()} pt（${escapeEventModalHtml(legacyScoreTier.label)}）</span>
            <span style="padding:3px 10px; border-radius:999px; background:${gCol}; color:#fff; font-weight:800; font-size:13px; white-space:nowrap;">総合評価 ${leg.grade}（${leg.gradeLabel}${leg.isPrimaryReliever ? " / リリーフ専任基準" : ""}）</span>
          </div>
        </div>
        ${highlightGridHtml}
        ${legacyAchievementsBoxHtml}
        ${careerHighlightsSummaryHtml}
        ${retiredRareHtml}
        ${buildChallengesBadgeHtml(player, true)}
        ${retiredNormalHtml}
        ${legendBenchmarkHtml}
      `;
    } else {
      legacyCardEl.style.display = "none";
    }
  }

  let rank = "プロ野球選手";
  let desc = "";

  if (isAmateurRetire) {
    const dRoute = (typeof amateur !== "undefined" && amateur) ? amateur.dedicatedRoute : null;
    const amatRecsAll = Array.isArray(player.amateurRecords) && player.amateurRecords.length > 0
      ? player.amateurRecords
      : (Array.isArray(amateur.seasonRecords) ? amateur.seasonRecords : []);
    const totalAmatTitles = amatRecsAll.reduce((acc, r) => acc + (Array.isArray(r.titles) ? r.titles.length : 0), 0);
    if (dRoute === "CORPORATE") {
      if (totalAmatTitles >= 4 || (amateur.corpTitles || []).some(t => t.includes("橋戸賞") || t.includes("10年"))) {
        rank = "🏆 ミスター社会人（伝説の都市対抗王者）";
        desc = `プロ入りには進みませんでしたが、社会人野球に生涯を捧げ数々の栄冠を掴みました。都市対抗・日本選手権を沸かせたその姿は「ミスター社会人」として語り継がれます。`;
      } else {
        rank = "🏢 社会人野球を支えた名選手";
        desc = `社会人野球に専念し、企業チームの主力として長くグラウンドに立ち続けました。社業と野球の両立を貫いた誇り高きキャリアです。`;
      }
    } else if (dRoute === "INDIE") {
      if (totalAmatTitles >= 4) {
        rank = "👑 独立リーグの伝説（レジェンド）";
        desc = `独立リーグに専念し、圧倒的な成績と数々のタイトルで地方球団の観客を熱狂させました。独立リーグの歴史に名を刻む偉大なスーパースターです。`;
      } else {
        rank = "🌟 独立リーグを愛した鉄人";
        desc = `ハングリー精神を胸に独立リーグでプレーを続け、ファンや若手選手を牽引しました。地域に愛され続けた素晴らしい野球人生です。`;
      }
    } else {
      rank = "夢を追い続けたアマチュア球児";
      desc = "プロ入りは叶いませんでしたが、高校・大学・社会人と白球を追いかけた日々はかけがえのない財産です。次のステージでの活躍を祈ります。";
    }
  } else if (!isAmateurRetire && typeof amateur !== "undefined" && amateur && amateur.dedicatedRoute === "PRO_TO_CORP") {
    const corpBonusPt = player.proToCorpBonus || 0;
    const baseCareerTxt = `プロ${player.proYear}年（通算${cG1}試合出場）を経て社会人野球へ転身。`;
    rank = corpBonusPt >= 6500 ? "🏢 社業と野球を極めたミスター社会人" : "🏢 社会人野球へ転身した名選手（社業専念）";
    desc = `${baseCareerTxt} 企業・クラブチームで培った経験を発揮し、現役引退後は大手正社員・社業専念として安定したセカンドキャリアへ進みました（安定ボーナス +${corpBonusPt.toLocaleString()}pt）。`;
  } else if (isP) {
    const pr = calcPitcherRates(c1);
    const cW = c1.w || 0, cSV = c1.sv || 0, cHLD = c1.hld || 0, cSO = c1.so || 0;
    const isStarterMain = (c1.gs || 0) >= (cG1 * 0.35);
    desc = `プロ${player.proYear}年間の現役生活、本当にお疲れ様でした。通算${cW}勝${c1.l || 0}敗 ${cHLD}H ${cSV}S（防御率${pr.era}）を記録し、生涯で約${formatMoney(tSalary)}円を稼ぎ出しました。`;
    const isMeikyukaiP = Boolean(
      (player.careerLegacy && player.careerLegacy.npbHof && player.careerLegacy.npbHof.meikyukai)
      || (typeof getMeikyukaiNpbMlbStats === "function" && (() => { const m = getMeikyukaiNpbMlbStats(player); return m.hasNpb && (m.w >= 200 || m.sv >= 250); })())
    );
    if (isMeikyukaiP) {
      rank = "レジェンド (名球会入り)";
      desc = `通算${cW}勝・${cHLD}ホールド・${cSV}セーブ・${cSO}奪三振（防御率${pr.era}）。日米通算の偉大な投球記録により名球会入りを果たし、球史に永遠に語り継がれる大投手となりました。`;
    } else if (cW >= 200 || cSV >= 250 || cHLD >= 300) {
      rank = "球史のレジェンド投手";
      desc = `通算${cW}勝・${cHLD}ホールド・${cSV}セーブ・${cSO}奪三振（防御率${pr.era}）。あなたの残した偉大な投球記録は球史に永遠に語り継がれることでしょう。殿堂入り級の大投手です。`;
    } else if (tSalary >= 500000) {
      rank = "球界の至宝・超大物レジェンド";
      desc = `生涯年俸は圧巻の${formatMoney(tSalary)}円に到達。プロ野球の第一線で長年にわたり輝き続けた、一時代を象徴する大投手です。`;
    } else if (tSalary >= 350000 || player.totalTitles >= 5) {
      rank = isStarterMain ? "球界を代表する大エース" : "球界屈指の絶対的リリーバー";
      const titlePhrase = (player.totalTitles || 0) > 0 ? "数々の投手タイトルを手にしました" : "長年にわたりチームの大黒柱として投げ続けました";
      desc = isStarterMain
        ? `生涯年俸は${formatMoney(tSalary)}円に達し、${titlePhrase}。マウンドの主役として長年ファンを魅了した素晴らしいキャリアでした。`
        : `生涯年俸は${formatMoney(tSalary)}円に達し、鉄壁の救援投手としてブルペンを支え続けました。チームの勝利を守り抜いた素晴らしいキャリアでした。`;
    } else if (cG1 >= 400 || (c1.ipOuts || 0) >= 3000 || cW >= 100 || cSV >= 100 || cHLD >= 150) {
      rank = "1軍の頼れる主力投手";
      desc = `1軍で長年にわたりマウンドを守り続けました。多くの監督とファンから厚い信頼を寄せられた立派なプロ野球人生でした。`;
    } else if (cG1 >= 150 || (c1.ipOuts || 0) >= 1200) {
      rank = "1軍の貴重な戦力投手";
      desc = `1軍の舞台で確かな足跡を残しました。厳しいプロの世界で立派に生き抜いたキャリアです。`;
    } else if (cG2 > cG1 && cG2 >= 200) {
      rank = "2軍の帝王";
      desc = `ファームでは無双の投球を見せましたが、惜しくも1軍定着には至りませんでした。しかし、あなたの姿は多くの後輩に影響を与えました。`;
    } else {
      rank = "プロの壁に泣いた男";
      desc = `厳しいプロの世界。怪我や不調に苦しみ、思い描いたような結果は残せなかったかもしれません。しかし、プロのマウンドに立った誇りは永遠です。`;
    }
  } else {
    const cHits = c1.h || 0, cHR = c1.hr || 0;
    desc = `プロ${player.proYear}年間の現役生活、本当にお疲れ様でした。通算で${cHits}本の安打を放ち、生涯で約${formatMoney(tSalary)}円を稼ぎ出しました。`;
    const isMeikyukaiB = Boolean(
      (player.careerLegacy && player.careerLegacy.npbHof && player.careerLegacy.npbHof.meikyukai)
      || (typeof getMeikyukaiNpbMlbStats === "function" && (() => { const m = getMeikyukaiNpbMlbStats(player); return m.hasNpb && m.h >= 2000; })())
    );
    if (isMeikyukaiB) {
      rank = "レジェンド (名球会入り)";
      desc = `通算${cHits}安打、${cHR}本塁打。日米通算2000本安打の偉業により名球会入りを果たし、あなたの名は球史に永遠に語り継がれることでしょう。殿堂入り確実の大打者です。`;
    } else if (cHits >= 2000 || cHR >= 400) {
      rank = "球史のレジェンド打者";
      desc = `通算${cHits}安打、${cHR}本塁打。あなたの残した偉大な打撃記録は色褪せることなく、球史に永遠に語り継がれることでしょう。殿堂入り級の大打者です。`;
    } else if (tSalary >= 500000) {
      rank = "球界の至宝・超大物レジェンド";
      desc = `生涯年俸は圧巻の${formatMoney(tSalary)}円に到達。球団やリーグを背負って立ち続けた、球史に名を刻むスーパースターでした。`;
    } else if (tSalary >= 350000 || player.totalTitles >= 5) {
      rank = "球界を代表する一流選手";
      const titlePhrase = (player.totalTitles || 0) > 0 ? "数々のタイトルを手にしました" : "長年にわたりチームの主力として活躍を続けました";
      desc = `生涯年俸は${formatMoney(tSalary)}円に達し、${titlePhrase}。チームの顔として長年ファンを熱狂させた、素晴らしいキャリアでした。`;
    } else if (cG1 >= 1000) {
      rank = "1軍の頼れるレギュラー";
      desc = `1軍で1000試合以上に出場し、長きにわたりチームを支え続けました。派手さこそ少なく、いぶし銀の働きで多くの監督から信頼されたプロ野球人生でした。`;
    } else if (cG1 >= 300) {
      rank = "1軍のバイプレーヤー";
      desc = `時にスタメン、時に代打や守備固めとして、1軍の舞台で確かな足跡を残しました。厳しいプロの世界で立派に生き抜いたキャリアです。`;
    } else if (cG2 > cG1 && cG2 >= 500) {
      rank = "2軍の帝王";
      desc = `ファームでは無双の活躍を見せ若手の高い壁となりましたが、惜しくも1軍定着には至りませんでした。しかし、あなたの泥臭い背中は多くの後輩に影響を与えました。`;
    } else {
      rank = "プロの壁に泣いた男";
      desc = `厳しいプロの世界。怪我やスランプに苦しみ、思い描いたような結果は残せなかったかもしれません。しかし、プロ野球選手としてグラウンドに立った誇りは永遠です。`;
    }
  }

  document.getElementById("retireRankTitle").innerText = `肩書: ${rank}`;
  let epilogueText = "";
  if (!isAmateurRetire) {
    const trust = player.managerTrust || 50;
    const fan = player.fanSupport || 50;
    const funds = typeof getFunds === "function" ? getFunds() : (player.funds || 0);
    const titles = player.totalTitles || 0;
    const isLegend = isP
      ? ((c1.w || 0) >= 150 || (c1.sv || 0) >= 200 || titles >= 4)
      : ((c1.h || 0) >= 1500 || (c1.hr || 0) >= 300 || titles >= 4);
    let epilogue = "";
    if (player.secondCareer) {
      const sc = String(player.secondCareer);
      if (sc.includes("解説")) {
        epilogue = "現役時代の豊富な実績と軽妙な語り口を活かし、野球解説者・評論家や代表スタッフとして広く球界の発展に貢献している。";
      } else if (sc.includes("フロント") || sc.includes("スカウト")) {
        epilogue = "現役で培った眼力と人脈を評価され、球団フロント・編成スカウトとしてチーム強化や次世代の原石発掘に手腕を振るっている。";
      } else if (sc.includes("独立") || sc.includes("社会人野球")) {
        epilogue = "独立リーグや社会人野球の現場で指導者として若手の育成に情熱を注ぎ、再びプロの世界へ選手を送り出すべく奔走している。";
      } else if (sc.includes("コーチ") || sc.includes("スタッフ")) {
        epilogue = "現役時代の経験と指導力を買われ、プロ球団のコーチや現場スタッフとして次世代の主力育成に尽力している。";
      } else if (sc.includes("学生野球")) {
        epilogue = "学生野球資格を回復し、高校・大学のグラウンドで球児たちに技術と野球の楽しさを伝える熱血指導者として第二の人生を歩んでいる。";
      } else if (sc.includes("YouTuber") || sc.includes("配信")) {
        epilogue = "元プロならではの深い視点とトーク力を武器に、動画配信やSNSを通じて野球ファンを沸かせる人気クリエイターとして活躍している。";
      } else if (sc.includes("アンバサダー")) {
        epilogue = "ファンに愛された人柄を活かし、球団アンバサダーや地域スポーツ振興の顔として子どもから大人まで笑顔を届け続けている。";
      } else if (sc.includes("飲食") || sc.includes("実業家")) {
        epilogue = "現役時代の勝負強さと人脈を活かし、飲食店のオーナーや実業家として新たなビジネスのフィールドで存在感を放っている。";
      } else if (sc.includes("審判") || sc.includes("記録") || sc.includes("機構")) {
        epilogue = "誰よりもルールと現場を知るプロフェッショナルとして、審判員やリーグ機構の立場で試合の公正さと球界の未来を支えている。";
      } else if (sc.includes("データアナリスト") || sc.includes("スコアラー")) {
        epilogue = "現役の感覚と最新のトラッキングデータを掛け合わせ、データアナリストとしてチームの勝利戦略を裏側から支えている。";
      } else if (sc.includes("公務員") || sc.includes("警察") || sc.includes("消防")) {
        epilogue = "プロで鍛え上げた強靭な肉体と使命感を活かし、市民の安心と安全を守る公務員として新たな誇りを胸に働いている。";
      } else if (sc.includes("トレーナー") || sc.includes("医療")) {
        epilogue = "自身の経験と専門知識を活かし、アスレチックトレーナーや治療家として選手・利用者の身体を支える頼れる存在となっている。";
      } else if (sc.includes("一般社会人")) {
        epilogue = "プロの世界で培った不屈の精神と規律を胸に、一般企業でビジネスパーソンとして新たな第二の人生を力強く歩み始めている。";
      } else {
        epilogue = `${sc}としての新たなステージで、現役時代に培った経験と情熱を存分に発揮している。`;
      }
    } else if (player.hasPlayedMLB && isLegend && trust >= 70) {
      epilogue = "日米双方での実績を買われ、MLB球団フロント入り（アドバイザー兼国際スカウト）として世界を飛び回っている。";
    } else if (isLegend && trust >= 75) {
      epilogue = "球団幹部・監督からの絶大な信頼を受け、指導者を経て将来の「一軍監督候補」として現場復帰を果たした。";
    } else if (isLegend && fan >= 75) {
      epilogue = "圧倒的な人気と実績を背景に、WBC代表コーチ招集や人気野球解説者・評論家としてメディアで引っ張りだこの日々を送っている。";
    } else if (trust >= 70 || (c1.g || 0) >= 800) {
      epilogue = "豊富な経験と指導力を見込まれ、古巣球団の1・2軍コーチや編成スカウトとして次世代の原石育成に尽力している。";
    } else if (funds >= 30000) {
      epilogue = "現役時代に築いた潤沢な資産を元手に、野球アカデミー経営や実業家としてのセカンドキャリアを成功させている。";
    } else if (fan >= 65) {
      epilogue = "ファンに愛された人柄を活かし、球団アンバサダーや野球解説・地域スポーツ振興の現場で精力的に活動している。";
    } else {
      epilogue = "野球界で培った不屈の精神を胸に、球団スタッフや一般社会人の世界で新たな第二の人生を力強く歩み始めている。";
    }
    if (player.secondCareer) {
      epilogueText = `\n\n【引退後の歩み】${player.secondCareer}\n${epilogue}`;
    } else {
      epilogueText = `\n\n【引退後の歩み】\n${epilogue}`;
    }
  }
  document.getElementById("retireDescription").innerText = desc + epilogueText;

  const retireReportEl = document.getElementById("retireCareerReport");
  const retireChartsEl = document.getElementById("retireChartsSection");
  if (retireReportEl) {
    if (!isAmateurRetire && (player.history || []).length > 0) {
      retireReportEl.style.display = "block";
      if (retireChartsEl) retireChartsEl.style.display = "block";
      renderCareerReport("retireSalaryChart", "retireTimelineList");
    } else if (isAmateurRetire && amatRecsForScore.length > 0) {
      retireReportEl.style.display = "block";
      if (retireChartsEl) retireChartsEl.style.display = "none";
      const tlEl = document.getElementById("retireTimelineList");
      if (tlEl) {
        tlEl.innerHTML = amatRecsForScore.map(r => {
          const statText = isP
            ? `${r.g || 0}登板 ${r.w || 0}勝${r.l || 0}敗 ${(r.sv || 0) > 0 ? `${r.sv}S ` : ""}${r.ipStr || "0.0"}回 ${r.so || 0}振 防御率${r.era || "-"}`
            : `${r.g || 0}試 打率${r.avg || ".000"} ${r.hr || 0}本 ${r.rbi || 0}点 ${r.sb || 0}盗`;
          const titleTag = Array.isArray(r.titles) && r.titles.length > 0 ? ` <span style="color:#b45309; font-weight:bold;">🏆[${r.titles.join("・")}]</span>` : "";
          return `<div style="padding:6px 8px; border-bottom:1px solid #e2e8f0; font-size:12.5px;"><b>${r.yearLabel} (${r.age}歳)</b>｜${r.teamLabel || r.category}：${statText}${titleTag}</div>`;
        }).join("");
      }
    } else {
      retireReportEl.style.display = "none";
    }
  }

  if (!isAmateurRetire && !player.archived) {
    player.archived = true;
    const prSummary = isP ? calcPitcherRates(c1) : null;
    const brSummary = !isP ? calcRates(c1) : null;
    const hldPart = (c1.hld || 0) > 0 ? `${c1.hld}H ` : "";
    const statsSummaryText = isP
      ? `${c1.w || 0}勝${c1.l || 0}敗 ${hldPart}${c1.sv || 0}S ${c1.so || 0}振 (${prSummary.era})`
      : `${c1.h || 0}安 ${c1.hr || 0}本 ${c1.rbi || 0}点`;
    const finalNormalMilestones = typeof getUnlockedMilestoneObjects === "function" ? getUnlockedMilestoneObjects() : unlockedMilestones;
    const finalRareMilestones = typeof getUnlockedRareMilestoneObjects === "function" ? getUnlockedRareMilestoneObjects(player) : [];
    const legArchive = player.careerLegacy || (typeof evaluateRetirementLegacy === "function" ? evaluateRetirementLegacy(player) : null);
    const totalChampsArchive =
      (player.leagueChampions || 0) +
      (player.japanChampions || 0) +
      (player.wsChampions || 0) +
      (player.kboChampions || 0) +
      (player.cpblChampions || 0);
    const uniqueTeamNamesArchive = collectPlayerTeamTrail(player);

    const unlockedChallengeIdsArchive = Array.isArray(player.challengesUnlocked) ? [...player.challengesUnlocked] : [];
    const challengeCatalogRef = typeof CHALLENGES_CATALOG !== "undefined" ? CHALLENGES_CATALOG : [];
    const unlockedChallengeObjsArchive = unlockedChallengeIdsArchive
      .map(cid => challengeCatalogRef.find(c => c.id === cid))
      .filter(Boolean);
    const champHighlightParts = [];
    if ((player.japanChampions || 0) > 0) champHighlightParts.push(`日本一${player.japanChampions}回`);
    if ((player.wsChampions || 0) > 0) champHighlightParts.push(`WS制覇${player.wsChampions}回`);
    if ((player.kboChampions || 0) > 0) champHighlightParts.push(`韓国S制覇${player.kboChampions}回`);
    if ((player.cpblChampions || 0) > 0) champHighlightParts.push(`台湾S制覇${player.cpblChampions}回`);
    if ((player.leagueChampions || 0) > 0) champHighlightParts.push(`リーグ優勝${player.leagueChampions}回`);

    const seasonHistoryArchive = typeof buildCompactSeasonHistoryForArchive === "function"
      ? buildCompactSeasonHistoryForArchive(player.history, player.psHistory, isP)
      : [];

    const archDraftRank = (player.initialDraftRank !== undefined && player.initialDraftRank !== null)
      ? player.initialDraftRank
      : player.draftRank;
    const startPathPartsArchive = [];
    if (amateur && amateur.backgroundHistory) startPathPartsArchive.push(amateur.backgroundHistory);
    if (player.wasDraftedIkusei || archDraftRank === "IKUSEI") {
      startPathPartsArchive.push("育成ドラフト入団");
    } else if (archDraftRank) {
      startPathPartsArchive.push(`ドラフト${archDraftRank}位`);
    }
    if (player.hadIndieExperience && !startPathPartsArchive.some(s => String(s).includes("独立"))) {
      startPathPartsArchive.push("独立リーグ経由");
    }
    if (player.studyAbroadLocalLeague) {
      startPathPartsArchive.push(`海外留学(${player.studyAbroadLocalLeague})`);
    }
    const startPathLabelArchive = startPathPartsArchive.join(" / ");

    const rawHlArchive = typeof buildCareerHighlightEntries === "function" ? buildCareerHighlightEntries() : [];
    const highlightLinesArchive = rawHlArchive
      .filter(ev => ev && ev.text)
      .slice(0, 16)
      .map(ev => (ev.year ? `${ev.year}年(${ev.age || "-"}歳) ` : "") + String(ev.text).trim());

    const titleSummaryArchive = collectPlayerTitleSummary(player);

    const warByLgArchive = typeof getCareerWARSummary === "function" ? getCareerWARSummary(player)?.byLeague : null;
    const retiredNumsArchive = Array.isArray(player.retiredNumbers)
      ? player.retiredNumbers
      : (legArchive && Array.isArray(legArchive.retiredNumbers) ? legArchive.retiredNumbers : []);

    const oneLinerPartsArchive = [];
    if (legArchive && legArchive.grade) oneLinerPartsArchive.push(`総合${legArchive.grade}評価`);
    if (rank) oneLinerPartsArchive.push(rank);
    if (finalRareMilestones.length > 0) oneLinerPartsArchive.push(`🌟${finalRareMilestones[0].name}`);
    else if (champHighlightParts.length > 0) oneLinerPartsArchive.push(`🏆${champHighlightParts[0]}`);
    else if ((player.totalTitles || 0) > 0) oneLinerPartsArchive.push(`👑タイトル${player.totalTitles}回`);
    if (statsSummaryText) oneLinerPartsArchive.push(statsSummaryText);

    const rankPos = savePlayerToArchive({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      appVersion: typeof APP_VERSION !== "undefined" ? APP_VERSION : null,
      createdVersion: (player && typeof player.createdVersion === "string" && player.createdVersion.trim()) ? player.createdVersion.trim() : null,
      retiredYear: player.calendarYear || null,
      name: player.name,
      isPitcher: isP,
      posName: player.posName,
      type: player.type,
      throws: player.throws || null,
      bats: player.bats || null,
      pitchForm: player.pitchForm || null,
      backgroundHistory: amateur.backgroundHistory,
      draftRank: player.draftRank || null,
      wasDraftedIkusei: Boolean(player.wasDraftedIkusei || player.draftRank === "IKUSEI"),
      hadIndieExperience: Boolean(player.hadIndieExperience),
      startPathLabel: startPathLabelArchive,
      proYear: player.proYear,
      age: player.age,
      careerScore: finalScore,
      scoreFormulaVersion: 5,
      totalSalary: tSalary,
      hits: c1.h || 0,
      hr: c1.hr || 0,
      rbi: c1.rbi || 0,
      sb: c1.sb || 0,
      wins: c1.w || 0,
      losses: c1.l || 0,
      holds: c1.hld || 0,
      saves: c1.sv || 0,
      so: c1.so || 0,
      era: prSummary ? prSummary.era : null,
      avg: brSummary ? brSummary.avg : null,
      ops: brSummary ? brSummary.ops : null,
      statsSummaryText,
      games: cG1,
      titlesCount: player.totalTitles || 0,
      titleSummary: titleSummaryArchive,
      championshipsCount: totalChampsArchive,
      japanChampions: player.japanChampions || 0,
      wsChampions: player.wsChampions || 0,
      kboChampions: player.kboChampions || 0,
      cpblChampions: player.cpblChampions || 0,
      leagueChampions: player.leagueChampions || 0,
      champSummaryText: champHighlightParts.join("・"),
      hasChampion: totalChampsArchive > 0,
      hasTitleOrChamp: totalChampsArchive > 0 || (player.totalTitles || 0) > 0,
      milestonesCount: finalNormalMilestones.length,
      milestoneIds: finalNormalMilestones.map(m => m.id).filter(Boolean),
      normalMilestoneNames: finalNormalMilestones.map(m => m.name),
      rareMilestonesCount: finalRareMilestones.length,
      rareMilestoneIds: finalRareMilestones.map(m => m.id).filter(Boolean),
      rareMilestoneNames: finalRareMilestones.map(m => m.name),
      challengesUnlocked: unlockedChallengeIdsArchive,
      challengeTitles: unlockedChallengeObjsArchive.map(c => ({ id: c.id, title: c.title, badge: c.badge, desc: c.desc })),
      challengesCount: unlockedChallengeIdsArchive.length,
      challengeMode: Boolean(player.challengeMode),
      challengeTargetId: player.challengeTargetId || null,
      agentPolicy: player.agentPolicy || null,
      totalMilestonesCount: finalNormalMilestones.length + finalRareMilestones.length + unlockedChallengeIdsArchive.length,
      teamsCount: uniqueTeamNamesArchive.length || 1,
      teamNames: uniqueTeamNamesArchive,
      legacyGrade: legArchive ? legArchive.grade : null,
      careerWAR: legArchive && legArchive.total ? Number(legArchive.total.careerWAR.toFixed(1)) : null,
      jaws: legArchive && legArchive.total ? Number(legArchive.total.jaws.toFixed(1)) : null,
      careerWarByLeague: warByLgArchive,
      npbHof: Boolean(legArchive && legArchive.npbHof && legArchive.npbHof.inducted),
      meikyukai: Boolean(legArchive && legArchive.npbHof && legArchive.npbHof.meikyukai),
      mlbHof: Boolean(legArchive && legArchive.mlbHof && legArchive.mlbHof.inducted),
      hasHof: Boolean(
        (legArchive && legArchive.npbHof && (legArchive.npbHof.inducted || legArchive.npbHof.meikyukai)) ||
        (legArchive && legArchive.mlbHof && legArchive.mlbHof.inducted)
      ),
      retiredNumbers: retiredNumsArchive,
      secondCareer: player.secondCareer || null,
      rankTitle: rank,
      hasPlayedMLB: Boolean(player.hasPlayedMLB),
      careerOneLiner: oneLinerPartsArchive.join(" ／ "),
      highlightLines: highlightLinesArchive,
      seasonHistory: seasonHistoryArchive
    });
    if (rankPos > 0) {
      document.getElementById("retireScore").innerText = `⭐ キャリアスコア: ${finalScore.toLocaleString()} pt（歴代 ${rankPos}位！）`;
    }
  }
}

let showLeagueSplit = false;

function toggleLeagueSplit() {
  showLeagueSplit = !showLeagueSplit;
  const label = showLeagueSplit ? "📊 リーグ別通算の内訳を隠す" : "📊 リーグ別通算の内訳を表示";
  const btn = document.getElementById("leagueSplitToggleBtn");
  if (btn) btn.innerText = label;
  renderLeagueSplitRows();
}

function renderLeagueSplitRows() {
  const isP = Boolean(player && player.isPitcher);
  const tbody = document.getElementById(isP ? "pLeagueSplitBody1" : "leagueSplitBody1");
  const otherBody = document.getElementById(isP ? "leagueSplitBody1" : "pLeagueSplitBody1");
  const tbody2 = document.getElementById(isP ? "pLeagueSplitBody2" : "leagueSplitBody2");
  const otherBody2 = document.getElementById(isP ? "leagueSplitBody2" : "pLeagueSplitBody2");
  const twBatBody1 = document.getElementById("twBatLeagueSplitBody1");
  const twBatBody2 = document.getElementById("twBatLeagueSplitBody2");
  if (otherBody) otherBody.style.display = "none";
  if (otherBody2) otherBody2.style.display = "none";
  if (!tbody) return;

  if (!showLeagueSplit || !player) {
    tbody.style.display = "none";
    tbody.innerHTML = "";
    if (tbody2) {
      tbody2.style.display = "none";
      tbody2.innerHTML = "";
    }
    if (twBatBody1) {
      twBatBody1.style.display = "none";
      twBatBody1.innerHTML = "";
    }
    if (twBatBody2) {
      twBatBody2.style.display = "none";
      twBatBody2.innerHTML = "";
    }
    return;
  }

  const isMlbTeamName = (name) => Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === name)) || name === "MLB";
  const isKboTeamName = (name) => Boolean(typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(m => m.name === name)) || name === "尚武(KBO兵役)" || name === "尚武フェニックス(兵役)" || name === "一般現役兵(実戦離脱)";
  const isCpblTeamName = (name) => Boolean(typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(m => m.name === name));
  const hist = Array.isArray(player.history) ? player.history : [];

  const sumBucket = (targetLg) => {
    const acc = createStatObject(isP);
    const posAcc = (!isP && typeof getBatterPosGamesMap === "function")
      ? { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 }
      : null;
    const pitchRoleAcc = (isP && typeof getPitcherRoleGamesMap === "function")
      ? { SP: 0, CLOSER: 0, SETUP: 0, MIDDLE: 0, MOPUP: 0, RELIEF: 0 }
      : null;
    let titlesCount = 0;
    const yearSalaryMap = {};
    let warSum = 0;
    let rowsCount = 0;
    hist.forEach((h, idx) => {
      if (h.isSeasonTotalRow) return;
      const isPreConvTwBat1 = !isP && player.convertedFromPitcher === true && isPitcherHistoryRecord(h);
      if (isPreConvTwBat1 && !(h.batStats1 && ((h.batStats1.g || 0) > 0 || (h.batStats1.ab || 0) > 0))) return;
      let rowLg = h.leagueMode;
      if (isMlbTeamName(h.teamName)) rowLg = "MLB";
      else if (isKboTeamName(h.teamName)) rowLg = "KBO";
      else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
      else if (!rowLg) rowLg = "NPB";
      if (rowLg !== targetLg) return;
      rowsCount++;
      const s = (isPreConvTwBat1 ? h.batStats1 : h.stats1) || {};
      Object.keys(acc).forEach(k => { acc[k] += (s[k] || 0); });
      if (posAcc && (s.g || 0) > 0 && typeof mergeBatterPosGamesMaps === "function") {
        mergeBatterPosGamesMaps(posAcc, getBatterPosGamesMap(s, h.posKey || "", h.posName || ""));
      }
      if (pitchRoleAcc && (s.g || 0) > 0 && typeof mergePitcherRoleGamesMaps === "function") {
        mergePitcherRoleGamesMaps(pitchRoleAcc, getPitcherRoleGamesMap(s, h.posName || ""));
      }
      titlesCount += Array.isArray(h.titles)
        ? h.titles.filter(t => t && typeof t.name === "string" && !t.name.startsWith("月間MVP") && !t.name.startsWith("兵役完了")).length
        : 0;
      const salKey = h.year != null ? String(h.year) : `row_${idx}`;
      yearSalaryMap[salKey] = Math.max(yearSalaryMap[salKey] || 0, h.salary || 0);
      if (typeof h.war === "number" && !Number.isNaN(h.war)) {
        warSum += h.war;
      } else if (typeof calculateHistoryRecordWAR === "function") {
        const calcW = calculateHistoryRecordWAR(h, player);
        warSum += calcW && typeof calcW.war === "number" ? calcW.war : 0;
      }
    });
    const salarySum = Object.values(yearSalaryMap).reduce((sum, v) => sum + v, 0);
    return { stats: acc, posAcc, pitchRoleAcc, titlesCount, salarySum, warSum, rowsCount };
  };

  const npb = sumBucket("NPB");
  const mlb = sumBucket("MLB");
  const kbo = sumBucket("KBO");
  const cpbl = sumBucket("CPBL");

  const buildRowHtml = (label, bg, data) => {
    const s = data.stats;
    const warText = Number(data.warSum || 0).toFixed(1);
    if (isP) {
      const r = calcPitcherRates(s);
      const lgPitchSub = (data.pitchRoleAcc && (s.g || 0) > 0 && typeof formatPitcherRoleGamesText === "function")
        ? (() => {
            const cTxt = formatPitcherRoleGamesText(data.pitchRoleAcc, "", { compact: true });
            const fTxt = formatPitcherRoleGamesText(data.pitchRoleAcc, "", { compact: false });
            return cTxt ? `<div class="pos-subline" title="起用・順序別登板: ${fTxt}">${cTxt}</div>` : "";
          })()
        : "";
      return `<tr style="background:${bg}; font-weight:700;">
        <td colspan="3">${label}</td>
        <td class="money-text">${formatMoney(data.salarySum)}</td>
        <td>${s.g}(${s.gs || 0})${lgPitchSub}</td>
        <td>${s.w}</td><td>${s.l}</td><td>${s.hld}</td><td>${s.sv}</td><td>${s.cg}</td><td>${s.sho}</td>
        <td>${formatInnings(s.ipOuts)}</td><td>${s.h}</td><td>${s.hr}</td><td>${s.so}</td>
        <td>${s.bb + (s.hbp || 0)}</td><td>${s.r}</td><td>${s.er}</td>
        <td>${r.era}</td><td>${r.whip}</td><td>${r.k9}</td><td>${r.winPct}</td>
        <td>${warText}</td>
        <td>計 ${data.titlesCount}個</td>
      </tr>`;
    }
    const r = calcRates(s);
    const u = formatUZR(s.uzr);
    const pa = s.ab + s.bb + (s.hbp || 0) + (s.sf || 0);
    const csPct = (s.sba || 0) > 0 ? r.csPct : "-";
    const lgPosSub = (data.posAcc && (s.g || 0) > 0 && typeof formatBatterPosGamesText === "function")
      ? (() => {
          const cTxt = formatBatterPosGamesText(data.posAcc, "", "", { compact: true });
          const fTxt = formatBatterPosGamesText(data.posAcc, "", "", { compact: false });
          return cTxt ? `<div class="pos-subline" title="ポジション別出場: ${fTxt}">${cTxt}</div>` : "";
        })()
      : "";
    return `<tr style="background:${bg}; font-weight:700;">
      <td colspan="3">${label}</td>
      <td class="money-text">${formatMoney(data.salarySum)}</td>
      <td>${s.g} / ${pa}${lgPosSub}</td>
      <td>${s.ab}</td><td>${s.h}</td><td>${s.double}</td><td>${s.triple}</td><td>${s.hr}</td>
      <td>${s.rbi}</td><td>${s.bb}</td><td>${s.hbp || 0}</td><td>${s.so}</td><td>${s.gdp}</td><td>${s.sb}</td>
      <td>${r.avg}</td><td>${r.risp}</td><td>${r.obp}</td><td>${r.slg}</td><td>${r.ops}</td>
      <td>${s.e}</td><td>${renderUZRCellHtml(s, player.posKey, true)}</td><td>${csPct}</td>
      <td>${warText}</td>
      <td>計 ${data.titlesCount}個</td>
    </tr>`;
  };

  let splitHtml = "";
  if (npb.rowsCount > 0) splitHtml += buildRowHtml("🇯🇵 NPB通算 (確定分)", "#f0f9ff", npb);
  if (mlb.rowsCount > 0) splitHtml += buildRowHtml("🇺🇸 MLB通算 (確定分)", "#eff6ff", mlb);
  if (kbo.rowsCount > 0) splitHtml += buildRowHtml("🇰🇷 KBO通算 (確定分)", "#fefce8", kbo);
  if (cpbl.rowsCount > 0) splitHtml += buildRowHtml("🇹🇼 CPBL通算 (確定分)", "#f0fdf4", cpbl);
  tbody.innerHTML = splitHtml || buildRowHtml("🇯🇵 NPB通算 (確定分)", "#f0f9ff", npb);
  tbody.style.display = "";

  if (tbody2) {
    const sumFarmBucket = (targetLg) => {
      const acc2 = createStatObject(isP);
      let titlesCount2 = 0;
      let rowsCount2 = 0;
      hist.forEach(h => {
        const isPreConvTwBat2 = !isP && player.convertedFromPitcher === true && isPitcherHistoryRecord(h);
        if (isPreConvTwBat2 && !(h.batStats2 && ((h.batStats2.g || 0) > 0 || (h.batStats2.ab || 0) > 0))) return;
        let rowLg = h.leagueMode;
        if (h.leagueMode === "NPB_FARM_EXP") rowLg = "NPB_FARM_EXP";
        else if (isMlbTeamName(h.teamName)) rowLg = "MLB";
        else if (isKboTeamName(h.teamName)) rowLg = "KBO";
        else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
        else if (!rowLg) rowLg = "NPB";
        if (rowLg !== targetLg) return;
        const s2 = (isPreConvTwBat2 ? h.batStats2 : h.stats2) || {};
        if ((s2.g || 0) === 0 && (s2.ab || 0) === 0 && (s2.ipOuts || 0) === 0) return;
        rowsCount2++;
        Object.keys(acc2).forEach(k => { acc2[k] += (s2[k] || 0); });
        titlesCount2 += Array.isArray(h.farmTitles) ? h.farmTitles.length : 0;
      });
      return { stats: acc2, titlesCount: titlesCount2, rowsCount: rowsCount2 };
    };
    const buildFarmRowHtml = (label, bg, data) => {
      const s = data.stats;
      if (isP) {
        const r = calcPitcherRates(s);
        return `<tr style="background:${bg}; font-weight:700;">
          <td colspan="3">${label}</td>
          <td>${s.g}試合</td><td>${s.w}</td><td>${s.l}</td><td>${s.sv}</td>
          <td>${formatInnings(s.ipOuts)}</td><td>${s.h}</td><td>${s.hr}</td><td>${s.so}</td>
          <td>${s.bb + (s.hbp || 0)}</td><td>${s.er}</td>
          <td>${r.era}</td><td>${r.whip}</td><td>${r.k9}</td>
          <td>計 ${data.titlesCount}個</td>
        </tr>`;
      }
      const r = calcRates(s);
      return `<tr style="background:${bg}; font-weight:700;">
        <td colspan="3">${label}</td>
        <td>${s.g}試合</td><td>${s.ab}</td><td>${s.h}</td><td>${s.double}</td><td>${s.triple}</td><td>${s.hr}</td>
        <td>${s.rbi}</td><td>${s.bb + (s.hbp || 0)}</td><td>${s.so}</td><td>${s.sb}</td>
        <td>${r.avg}</td><td>${r.risp}</td><td>${r.obp}</td><td>${r.slg}</td><td>${r.ops}</td>
        <td>計 ${data.titlesCount}個</td>
      </tr>`;
    };
    const fNpb = sumFarmBucket("NPB");
    const fNpbFarmExp = sumFarmBucket("NPB_FARM_EXP");
    const fMlb = sumFarmBucket("MLB");
    const fKbo = sumFarmBucket("KBO");
    const fCpbl = sumFarmBucket("CPBL");
    let splitHtml2 = "";
    if (fNpb.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇯🇵 NPB 2軍通算", "#f0f9ff", fNpb);
    if (fNpbFarmExp.rowsCount > 0) splitHtml2 += buildFarmRowHtml("⚾ NPB2軍参入通算", "#fff7ed", fNpbFarmExp);
    if (fMlb.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇺🇸 MLBマイナー通算", "#eff6ff", fMlb);
    if (fKbo.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇰🇷 KBO 2軍通算", "#fefce8", fKbo);
    if (fCpbl.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇹🇼 CPBL 2軍通算", "#f0fdf4", fCpbl);
    tbody2.innerHTML = splitHtml2;
    tbody2.style.display = splitHtml2 ? "" : "none";
  }

  // 二刀流・野手テーブル用のリーグ別通算内訳
  if (twBatBody1 || twBatBody2) {
    const showTwSplit = isP && typeof shouldShowTwoWayBatTabs === "function" && shouldShowTwoWayBatTabs(player);
    if (!showTwSplit) {
      if (twBatBody1) { twBatBody1.style.display = "none"; twBatBody1.innerHTML = ""; }
      if (twBatBody2) { twBatBody2.style.display = "none"; twBatBody2.innerHTML = ""; }
    } else {
      if (twBatBody1) {
        const sumTwBatBucket = (targetLg) => {
          const acc = createStatObject(false);
          const posAcc = typeof getBatterPosGamesMap === "function"
            ? { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 }
            : null;
          let titlesCount = 0;
          const yearSalaryMap = {};
          let warSum = 0;
          let rowsCount = 0;
          hist.forEach((h, idx) => {
            if (!h || h.isSeasonTotalRow || !hasTwoWayBatStatRecord(h.batStats1)) return;
            let rowLg = h.leagueMode;
            if (isMlbTeamName(h.teamName)) rowLg = "MLB";
            else if (isKboTeamName(h.teamName)) rowLg = "KBO";
            else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
            else if (!rowLg) rowLg = "NPB";
            if (rowLg !== targetLg) return;
            rowsCount++;
            const s = h.batStats1 || {};
            Object.keys(acc).forEach(k => { acc[k] += (s[k] || 0); });
            if (posAcc && (s.g || 0) > 0 && typeof mergeBatterPosGamesMaps === "function") {
              mergeBatterPosGamesMaps(posAcc, getBatterPosGamesMap(s, h.batPosKey || player.batPosKey || "DH", ""));
            }
            titlesCount += Array.isArray(h.titles)
              ? h.titles.filter(t => t && typeof t.name === "string" && !t.name.startsWith("月間MVP") && !t.name.startsWith("兵役完了")).length
              : 0;
            const salKey = h.year != null ? String(h.year) : `row_${idx}`;
            yearSalaryMap[salKey] = Math.max(yearSalaryMap[salKey] || 0, h.salary || 0);
            if (typeof h.batWar === "number" && !Number.isNaN(h.batWar)) {
              warSum += h.batWar;
            } else if (typeof calculateHistoryRecordWAR === "function") {
              const calcW = calculateHistoryRecordWAR(h, player);
              warSum += (calcW && typeof calcW.batWar === "number") ? calcW.batWar : 0;
            }
          });
          const salarySum = Object.values(yearSalaryMap).reduce((sum, v) => sum + v, 0);
          return { stats: acc, posAcc, titlesCount, salarySum, warSum, rowsCount };
        };
        const buildTwBatRowHtml = (label, bg, data) => {
          const s = data.stats;
          const r = calcRates(s);
          const pa = s.ab + s.bb + (s.hbp || 0) + (s.sf || 0);
          const csPct = (s.sba || 0) > 0 ? r.csPct : "-";
          const warText = Number(data.warSum || 0).toFixed(1);
          const lgPosSub = (data.posAcc && (s.g || 0) > 0 && typeof formatBatterPosGamesText === "function")
            ? (() => {
                const cTxt = formatBatterPosGamesText(data.posAcc, "", "", { compact: true });
                const fTxt = formatBatterPosGamesText(data.posAcc, "", "", { compact: false });
                return cTxt ? `<div class="pos-subline" title="ポジション別出場: ${fTxt}">${cTxt}</div>` : "";
              })()
            : "";
          return `<tr style="background:${bg}; font-weight:700;">
            <td colspan="3">${label}</td>
            <td class="money-text">${formatMoney(data.salarySum)}</td>
            <td>${s.g} / ${pa}${lgPosSub}</td>
            <td>${s.ab}</td><td>${s.h}</td><td>${s.double}</td><td>${s.triple}</td><td>${s.hr}</td>
            <td>${s.rbi}</td><td>${s.bb}</td><td>${s.hbp || 0}</td><td>${s.so}</td><td>${s.gdp}</td><td>${s.sb}</td>
            <td>${r.avg}</td><td>${r.risp}</td><td>${r.obp}</td><td>${r.slg}</td><td>${r.ops}</td>
            <td>${s.e}</td><td>${renderUZRCellHtml(s, player.batPosKey || "DH", true)}</td><td>${csPct}</td>
            <td>${warText}</td>
            <td>計 ${data.titlesCount}個</td>
          </tr>`;
        };
        const twNpb = sumTwBatBucket("NPB");
        const twMlb = sumTwBatBucket("MLB");
        const twKbo = sumTwBatBucket("KBO");
        const twCpbl = sumTwBatBucket("CPBL");
        let twSplitHtml = "";
        if (twNpb.rowsCount > 0) twSplitHtml += buildTwBatRowHtml("🇯🇵 NPB通算 (確定分)", "#f0f9ff", twNpb);
        if (twMlb.rowsCount > 0) twSplitHtml += buildTwBatRowHtml("🇺🇸 MLB通算 (確定分)", "#eff6ff", twMlb);
        if (twKbo.rowsCount > 0) twSplitHtml += buildTwBatRowHtml("🇰🇷 KBO通算 (確定分)", "#fefce8", twKbo);
        if (twCpbl.rowsCount > 0) twSplitHtml += buildTwBatRowHtml("🇹🇼 CPBL通算 (確定分)", "#f0fdf4", twCpbl);
        twBatBody1.innerHTML = twSplitHtml || buildTwBatRowHtml("🇯🇵 NPB通算 (確定分)", "#f0f9ff", twNpb);
        twBatBody1.style.display = "";
      }

      if (twBatBody2) {
        const sumTwFarmBucket = (targetLg) => {
          const acc2 = createStatObject(false);
          let titlesCount2 = 0;
          let rowsCount2 = 0;
          hist.forEach(h => {
            if (!h || h.isSeasonTotalRow || !hasTwoWayBatStatRecord(h.batStats2)) return;
            let rowLg = h.leagueMode;
            if (h.leagueMode === "NPB_FARM_EXP") rowLg = "NPB_FARM_EXP";
            else if (isMlbTeamName(h.teamName)) rowLg = "MLB";
            else if (isKboTeamName(h.teamName)) rowLg = "KBO";
            else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
            else if (!rowLg) rowLg = "NPB";
            if (rowLg !== targetLg) return;
            rowsCount2++;
            const s2 = h.batStats2 || {};
            Object.keys(acc2).forEach(k => { acc2[k] += (s2[k] || 0); });
            titlesCount2 += Array.isArray(h.farmTitles) ? h.farmTitles.length : 0;
          });
          return { stats: acc2, titlesCount: titlesCount2, rowsCount: rowsCount2 };
        };
        const buildTwFarmRowHtml = (label, bg, data) => {
          const s = data.stats;
          const r = calcRates(s);
          return `<tr style="background:${bg}; font-weight:700;">
            <td colspan="3">${label}</td>
            <td>${s.g}試合</td><td>${s.ab}</td><td>${s.h}</td><td>${s.double}</td><td>${s.triple}</td><td>${s.hr}</td>
            <td>${s.rbi}</td><td>${s.bb + (s.hbp || 0)}</td><td>${s.so}</td><td>${s.sb}</td>
            <td>${r.avg}</td><td>${r.risp}</td><td>${r.obp}</td><td>${r.slg}</td><td>${r.ops}</td>
            <td>計 ${data.titlesCount}個</td>
          </tr>`;
        };
        const tfNpb = sumTwFarmBucket("NPB");
        const tfNpbFarmExp = sumTwFarmBucket("NPB_FARM_EXP");
        const tfMlb = sumTwFarmBucket("MLB");
        const tfKbo = sumTwFarmBucket("KBO");
        const tfCpbl = sumTwFarmBucket("CPBL");
        let twSplitHtml2 = "";
        if (tfNpb.rowsCount > 0) twSplitHtml2 += buildTwFarmRowHtml("🇯🇵 NPB 2軍通算", "#f0f9ff", tfNpb);
        if (tfNpbFarmExp.rowsCount > 0) twSplitHtml2 += buildTwFarmRowHtml("⚾ NPB2軍参入通算", "#fff7ed", tfNpbFarmExp);
        if (tfMlb.rowsCount > 0) twSplitHtml2 += buildTwFarmRowHtml("🇺🇸 MLBマイナー通算", "#eff6ff", tfMlb);
        if (tfKbo.rowsCount > 0) twSplitHtml2 += buildTwFarmRowHtml("🇰🇷 KBO 2軍通算", "#fefce8", tfKbo);
        if (tfCpbl.rowsCount > 0) twSplitHtml2 += buildTwFarmRowHtml("🇹🇼 CPBL 2軍通算", "#f0fdf4", tfCpbl);
        twBatBody2.innerHTML = twSplitHtml2;
        twBatBody2.style.display = twSplitHtml2 ? "" : "none";
      }
    }
  }
}

function downloadResultImage() {
  const targetElement = document.getElementById("retireCard");
  
  html2canvas(targetElement, {
    scale: 2, 
    backgroundColor: "#fffaf0",
    ignoreElements: (el) => Boolean(
      el &&
      ((el.getAttribute && el.getAttribute("data-html2canvas-ignore") === "true") ||
        (el.classList && el.classList.contains("no-capture")))
    )
  }).then(canvas => {
    const link = document.createElement("a");
    link.download = `${player.name}_GBC_キャリア結果.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });
}

function copyResultText() {
  const nameText = document.getElementById("retirePlayerName")?.innerText || player.name;
  const rankText = document.getElementById("retireRankTitle")?.innerText || "";
  const scoreText = document.getElementById("retireScore")?.innerText || "";
  const summaryEl = document.getElementById("retireStatsSummary");
  const summaryLines = summaryEl ? summaryEl.innerText.trim() : "";
  const shareText = `⚾ GLOBAL BASEBALL CAREER (GBC) 結果\n${nameText}\n${rankText}\n${scoreText}\n\n${summaryLines}\n\n#GBC`;

  const btn = document.getElementById("copyResultBtn");
  const markCopied = () => {
    if (!btn) return;
    const orig = btn.innerText;
    btn.innerText = "✅ コピーしました！";
    setTimeout(() => { btn.innerText = orig; }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareText).then(markCopied).catch(() => {});
  } else {
    const ta = document.createElement("textarea");
    ta.value = shareText;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    markCopied();
  }
}

function copyTextWithFallback(text, btnEl, copiedLabel = "✅ コピーしました！") {
  const markCopied = () => {
    if (!btnEl) return;
    const orig = btnEl.dataset.origLabel || btnEl.innerText;
    btnEl.dataset.origLabel = orig;
    btnEl.innerText = copiedLabel;
    setTimeout(() => { btnEl.innerText = orig; }, 2000);
  };
  const fallbackCopy = () => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      markCopied();
    } catch (e) {}
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }
}

function resolveShareRowRole(h, isPitcher) {
  if (!h || typeof h !== "object") return "-";
  const explicit = h.role ?? h.r;
  if (explicit && explicit !== "-") return String(explicit);
  if (h.tot || h.isSeasonTotal) return "計";
  const s1 = h.stats1 || h.s1 || {};
  const s2 = h.stats2 || h.s2 || null;
  const rawPos = String(h.pitcherRole || h.posKey || h.pos || h.posName || "").trim();
  if (isPitcher) {
    const g = Number(s1.g) || 0;
    const gs = Number(s1.gs) || 0;
    const sv = Number(s1.sv) || 0;
    const hld = Number(s1.hld) || 0;
    if (g > 0) {
      if (gs > 0 && gs >= g * 0.5) return "SP";
      if (sv >= 10 || (sv >= 5 && sv >= hld && gs === 0)) return "CP";
      if (gs > 0) return "SP/RP";
      return "RP";
    }
    if (/^(SP|RP|CP)$/.test(rawPos)) return rawPos;
    if (s2 && ((Number(s2.g) || 0) > 0 || (Number(s2.ipOuts) || 0) > 0)) return "2軍";
    return "-";
  }
  const lineup = String(h.lineupLabel || "").trim();
  if (lineup) return lineup;
  const posLbl = String(h.posName || h.pos || h.posKey || "").trim();
  if (posLbl) return posLbl;
  return "-";
}

function normalizeHistoryRowForShare(h, isPitcher = false) {
  if (!h || typeof h !== "object") return {};
  return {
    year: h.year ?? h.y ?? "-",
    age: h.age ?? h.a ?? "-",
    teamName: h.teamName ?? h.tm ?? "-",
    teamRank: h.teamRank ?? h.rk ?? "",
    isIkusei: Boolean(h.isIkusei ?? h.ik) || h.contractStatus === "ikusei",
    salary: h.salary ?? h.sal ?? 0,
    isContinuationStint: Boolean(h.isContinuationStint || h.mc),
    role: resolveShareRowRole(h, isPitcher),
    posKey: h.posKey || "",
    posName: h.posName || h.pos || "",
    tot: Boolean(h.tot || h.isSeasonTotal),
    ovr: h.ovr ?? "-",
    war: h.war ?? null,
    stats1: h.stats1 || h.s1 || {},
    stats2: h.stats2 || h.s2 || null,
    batStats1: h.batStats1 || null,
    batStats2: h.batStats2 || null,
    titles: Array.isArray(h.titles) ? h.titles : (Array.isArray(h.t) ? h.t : []),
    _isCurrent: Boolean(h._isCurrent)
  };
}

function resolveCareerPrimaryPositionForShare(allRows, p, isP) {
  if (!Array.isArray(allRows) || allRows.length === 0) return "";
  if (isP) {
    const weights = { SP: 0, RP: 0, CP: 0 };
    allRows.forEach(h => {
      if (!h || h.tot) return;
      const s1 = h.stats1 || {};
      const g = Number(s1.g) || 0;
      const gs = Number(s1.gs) || 0;
      const sv = Number(s1.sv) || 0;
      const hld = Number(s1.hld) || 0;
      const ipOuts = Number(s1.ipOuts) || 0;
      if (g <= 0 && ipOuts <= 0) return;
      const w = ipOuts > 0 ? ipOuts : g * 3;
      if (gs > 0 && gs >= g * 0.5) {
        weights.SP += w;
      } else if (sv >= 10 || (sv >= 5 && sv >= hld && gs === 0)) {
        weights.CP += w;
      } else if (gs > 0 && g > gs) {
        const spRatio = gs / g;
        weights.SP += w * spRatio;
        weights.RP += w * (1 - spRatio);
      } else {
        weights.RP += w;
      }
    });
    let bestRole = "";
    let bestW = 0;
    ["SP", "RP", "CP"].forEach(rk => {
      if (weights[rk] > bestW) {
        bestW = weights[rk];
        bestRole = rk;
      }
    });
    return bestRole;
  }
  const counts = {};
  allRows.forEach(h => {
    if (!h || h.tot) return;
    const label = String(h.posKey || h.posName || "").trim();
    if (!label) return;
    const g = Number((h.stats1 || {}).g) || 0;
    counts[label] = (counts[label] || 0) + (g > 0 ? g : 1);
  });
  let bestPos = "";
  let bestG = 0;
  Object.keys(counts).forEach(k => {
    if (counts[k] > bestG) {
      bestG = counts[k];
      bestPos = k;
    }
  });
  return bestPos;
}

function formatCareerStatsShareText(pObj, amObj = null) {
  const p = pObj || (typeof player !== "undefined" ? player : null);
  if (!p || !p.name) return "";
  const isP = Boolean(p.isPitcher);
  const am = amObj || (typeof amateur !== "undefined" ? amateur : {});
  const curveName = (typeof curveData !== "undefined" && curveData[p.growthCurve]) ? curveData[p.growthCurve].name : (p.growthCurve || "-");
  const ovrNow = (p.stats && typeof getPlayerOvr === "function") ? getPlayerOvr(p) : (p.ovr ?? "-");
  const statKeys = typeof getStatKeys === "function" ? getStatKeys(isP) : [];
  const statMap = isP
    ? (typeof pitcherStatNamesJP !== "undefined" ? pitcherStatNamesJP : {})
    : (typeof statNamesJP !== "undefined" ? statNamesJP : {});
  const statLine = statKeys.length > 0 && p.stats
    ? statKeys.map(k => `${statMap[k] || k}:${Math.round(p.stats[k] || 0)}`).join(" / ")
    : "-";
  const draftRankStr = p.draftRank != null ? String(p.draftRank).trim() : "";
  const draftText = draftRankStr
    ? (draftRankStr.toUpperCase() === "IKUSEI"
      ? "育成ドラフト"
      : `ドラフト${draftRankStr}位${p.wasDraftedIkusei ? "(育成)" : ""}`)
    : (p.wasDraftedIkusei ? "育成ドラフト" : "-");
  const bgText = p.backgroundHistory || (am && am.backgroundHistory) || "-";
  const earnVal = p.totalSalary ?? p.totalEarnings ?? 0;
  const totalEarn = typeof formatMoney === "function" ? formatMoney(earnVal) : `${earnVal}万`;
  const fmtSal = (v) => typeof formatMoney === "function" ? formatMoney(v || 0) : `${v || 0}万`;
  const fmtIp = (outs) => {
    const o = Math.max(0, Math.round(outs || 0));
    const full = Math.floor(o / 3);
    const rem = o % 3;
    return rem === 0 ? `${full}.0` : `${full}.${rem}`;
  };

  const isPitcherRow = (h, s) => {
    const st = s || {};
    const y = Number(h && (h.year ?? h.y)) || 0;
    if (p.convertedFromPitcher && p.convertYear && y > 0 && y <= p.convertYear) return true;
    return ((st.ipOuts || 0) > 0 && !((st.ab || 0) > 0));
  };

  const rawHistShare = Array.isArray(p.history) ? p.history : [];
  const hist = rawHistShare.map(h => {
    const rowIsP = isP || (!isP && isPitcherRow(h, h && (h.stats1 || h.s1)));
    return normalizeHistoryRowForShare(h, rowIsP);
  });
  const cur1 = p.current1 || null;
  const hasCur1 = cur1 && ((cur1.g || 0) > 0 || (cur1.ipOuts || 0) > 0);
  const allRows = hist.slice();
  if (hasCur1 && !p.isRetired && (typeof currentPhase === "undefined" || currentPhase !== "retired")) {
    allRows.push(normalizeHistoryRowForShare({
      year: p.calendarYear || p.proYear,
      age: p.age,
      teamName: (typeof getTeamInfo === "function" && p.teamKey) ? getTeamInfo(p.teamKey).name : (p.teamKey || "-"),
      teamRank: p.lastTeamRank || "-",
      salary: p.salary || 0,
      role: "今季進行中",
      ovr: ovrNow,
      stats1: cur1,
      stats2: p.current2 || null,
      titles: [],
      _isCurrent: true
    }, isP));
  }

  const subs = typeof getSubPositions === "function" ? getSubPositions(p) : (Array.isArray(p.subPositions) ? p.subPositions : []);
  const curPos = isP ? (p.pitcherRole || p.pos || p.posKey || "-") : (p.pos || p.posKey || p.posName || "-");
  const primaryPosRows = !isP ? allRows.filter(h => !isPitcherRow(h, h.stats1)) : allRows;
  const primaryPos = resolveCareerPrimaryPositionForShare(primaryPosRows, p, isP);
  const isDifferentPrimary = Boolean(
    primaryPos &&
    curPos !== "-" &&
    primaryPos !== curPos &&
    primaryPos !== p.posName &&
    primaryPos !== p.posKey
  );
  const posBase = isDifferentPrimary ? `${curPos} / 主:${primaryPos}` : curPos;
  const filteredSubs = subs.filter(sp => sp && sp !== curPos && sp !== primaryPos && sp !== p.posName && sp !== p.posKey);
  const posText = posBase + (filteredSubs.length > 0 ? `（サブ:${filteredSubs.join(",")}）` : "");

  const lines = [];
  lines.push(`【選手成績レポート】${p.name}（${p.nationality || "JPN"} / ${posText}）`);
  lines.push(`タイプ: ${p.type || "-"} / 成長型: ${curveName}${p.isGenius ? " / ★天才型" : ""} / 経歴: ${bgText}（${draftText}）`);
  lines.push(`年齢: ${p.age || "-"}歳（プロ${p.proYear || "-"}年目） / OVR: ${ovrNow} / 生涯獲得: ${totalEarn}`);
  if (statLine !== "-") lines.push(`能力: ${statLine}`);
  lines.push("");

  const pushBatter1Table = (rows, getStat = (h) => h.stats1 || {}, useStatWarOnly = false) => {
    lines.push("| 年度 | 年齢 | 所属 | 年俸 | 役割 | OVR | 試合 | 打席 | 安打 | 本 | 打点 | 四球 | 盗塁 | 打率 | OPS | UZR | WAR | 特記 |");
    lines.push("| :--- | ---: | :--- | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |");
    rows.forEach(h => {
      const s = getStat(h) || {};
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      const r = typeof calcRates === "function" ? calcRates(s) : { avg: ".000", ops: ".000" };
      const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${h.isIkusei ? "育" : ""}`;
      const war = useStatWarOnly
        ? (s.war != null ? Number(s.war).toFixed(1) : "-")
        : (h.war != null ? Number(h.war).toFixed(1) : (s.war != null ? Number(s.war).toFixed(1) : "-"));
      const uzr = s.uzr != null ? Number(s.uzr).toFixed(1) : "-";
      const note = Array.isArray(h.titles) && h.titles.length > 0
        ? h.titles.map(t => typeof t === "string" ? t : (t.n || t.name || "")).filter(Boolean).join(",")
        : (h._isCurrent ? "進行中" : "-");
      const roleDisp = (s.g || 0) > 0 ? (h.role || "-") : "-";
      const salDisp = h.isContinuationStint ? "-" : fmtSal(h.salary);
      lines.push(`| ${h.year || "-"} | ${h.age || "-"} | ${team} | ${salDisp} | ${roleDisp} | ${h.ovr ?? "-"} | ${s.g || 0} | ${pa} | ${s.h || 0} | ${s.hr || 0} | ${s.rbi || 0} | ${s.bb || 0} | ${s.sb || 0} | ${r.avg} | ${r.ops} | ${uzr} | ${war} | ${note} |`);
    });
  };
  const pushPitcher1Table = (rows) => {
    lines.push("| 年度 | 年齢 | 所属 | 年俸 | 役割 | OVR | 登板 | 先発 | 投球回 | 勝-敗 | HLD | SV | 防御率 | 奪三振 | 四球 | WHIP | WAR | 特記 |");
    lines.push("| :--- | ---: | :--- | ---: | :--- | ---: | ---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |");
    rows.forEach(h => {
      const s = h.stats1 || {};
      const r = typeof calcPitcherRates === "function" ? calcPitcherRates(s) : { era: "-", whip: "-" };
      const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${h.isIkusei ? "育" : ""}`;
      const war = h.war != null ? Number(h.war).toFixed(1) : (s.war != null ? Number(s.war).toFixed(1) : "-");
      const note = Array.isArray(h.titles) && h.titles.length > 0
        ? h.titles.map(t => typeof t === "string" ? t : (t.n || t.name || "")).filter(Boolean).join(",")
        : (h._isCurrent ? "進行中" : "-");
      const roleDisp = (s.g || 0) > 0 ? (h.role || "-") : "-";
      const salDisp = h.isContinuationStint ? "-" : fmtSal(h.salary);
      lines.push(`| ${h.year || "-"} | ${h.age || "-"} | ${team} | ${salDisp} | ${roleDisp} | ${h.ovr ?? "-"} | ${s.g || 0} | ${s.gs || 0} | ${fmtIp(s.ipOuts)} | ${s.w || 0}-${s.l || 0} | ${s.hld || 0} | ${s.sv || 0} | ${r.era} | ${s.so || 0} | ${s.bb || 0} | ${r.whip} | ${war} | ${note} |`);
    });
  };

  lines.push("### 1軍年度別成績");
  if (!isP) {
    const preConvertPitRows1 = allRows.filter(h => isPitcherRow(h, h.stats1));
    if (preConvertPitRows1.length > 0) {
      const batterRows1 = allRows.filter(h => !isPitcherRow(h, h.stats1));
      pushBatter1Table(batterRows1);
      lines.push("");
      lines.push("### 1軍年度別成績（転向前・投手時代）");
      pushPitcher1Table(preConvertPitRows1);
      const preConvertTwoWayBatRows1 = preConvertPitRows1.filter(h => h.batStats1 && ((h.batStats1.g || 0) > 0 || (h.batStats1.ab || 0) > 0));
      if (preConvertTwoWayBatRows1.length > 0) {
        lines.push("");
        lines.push("### 1軍年度別成績（転向前・二刀流打撃）");
        pushBatter1Table(preConvertTwoWayBatRows1, h => h.batStats1, true);
      }
    } else {
      pushBatter1Table(allRows);
    }
  } else {
    pushPitcher1Table(allRows);
  }

  const pushBatter2Table = (rows, getStat = (h) => h.stats2 || {}) => {
    lines.push("| 年度 | 年齢 | 試合 | 打数 | 安打 | 本 | 打点 | 四球 | 盗塁 | 打率 | OPS |");
    lines.push("| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
    rows.forEach(h => {
      const s = getStat(h) || {};
      const r = typeof calcRates === "function" ? calcRates(s) : { avg: ".000", ops: ".000" };
      lines.push(`| ${h.year || "-"} | ${h.age || "-"} | ${s.g || 0} | ${s.ab || 0} | ${s.h || 0} | ${s.hr || 0} | ${s.rbi || 0} | ${s.bb || 0} | ${s.sb || 0} | ${r.avg} | ${r.ops} |`);
    });
  };
  const pushPitcher2Table = (rows) => {
    lines.push("| 年度 | 年齢 | 登板 | 投球回 | 勝-敗 | SV | 防御率 | 奪三振 | 四球 | WHIP |");
    lines.push("| :--- | ---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: | ---: |");
    rows.forEach(h => {
      const s = h.stats2 || {};
      const r = typeof calcPitcherRates === "function" ? calcPitcherRates(s) : { era: "-", whip: "-" };
      lines.push(`| ${h.year || "-"} | ${h.age || "-"} | ${s.g || 0} | ${fmtIp(s.ipOuts)} | ${s.w || 0}-${s.l || 0} | ${s.sv || 0} | ${r.era} | ${s.so || 0} | ${s.bb || 0} | ${r.whip} |`);
    });
  };

  const farmRows = allRows.filter(h => h.stats2 && ((h.stats2.g || 0) > 0 || (h.stats2.ipOuts || 0) > 0));
  const preConvertTwoWayBatRows2 = !isP
    ? allRows.filter(h => isPitcherRow(h, h.stats2 || h.stats1) && h.batStats2 && ((h.batStats2.g || 0) > 0 || (h.batStats2.ab || 0) > 0))
    : [];
  if (farmRows.length > 0 || preConvertTwoWayBatRows2.length > 0) {
    if (!isP) {
      const farmPitRows = farmRows.filter(h => isPitcherRow(h, h.stats2));
      if (farmPitRows.length > 0 || preConvertTwoWayBatRows2.length > 0) {
        const farmBatRows = farmRows.filter(h => !isPitcherRow(h, h.stats2));
        if (farmBatRows.length > 0) {
          lines.push("");
          lines.push("### 2軍年度別成績（出場年のみ）");
          pushBatter2Table(farmBatRows);
        }
        if (farmPitRows.length > 0) {
          lines.push("");
          lines.push("### 2軍年度別成績（転向前・投手時代）");
          pushPitcher2Table(farmPitRows);
        }
        if (preConvertTwoWayBatRows2.length > 0) {
          lines.push("");
          lines.push("### 2軍年度別成績（転向前・二刀流打撃）");
          pushBatter2Table(preConvertTwoWayBatRows2, h => h.batStats2);
        }
      } else {
        lines.push("");
        lines.push("### 2軍年度別成績（出場年のみ）");
        pushBatter2Table(farmRows);
      }
    } else {
      lines.push("");
      lines.push("### 2軍年度別成績（出場年のみ）");
      pushPitcher2Table(farmRows);
    }
  }

  return lines.join("\n");
}

function copyCurrentCareerStatsTable(btnEl) {
  const text = formatCareerStatsShareText(player, amateur);
  if (!text) return;
  copyTextWithFallback(text, btnEl, "✅ 成績表をコピーしました！");
}

function copyArchiveStatsTableByKey(entryKey, btnEl) {
  const list = typeof loadArchive === "function" ? loadArchive() : [];
  const item = list.find((x, idx) => (typeof getArchiveEntryKey === "function" ? getArchiveEntryKey(x, idx) : String(x.id || idx)) === String(entryKey));
  if (!item) return;
  const resolved = typeof resolveArchiveEntryDetails === "function" ? resolveArchiveEntryDetails(item) : null;
  const pseudoPlayer = {
    name: item.name,
    nationality: item.nationality || "JPN",
    pos: item.pos || item.posName || "-",
    posKey: item.posKey || "",
    isPitcher: Boolean(item.isPitcher),
    convertedFromPitcher: Boolean(item.convertedFromPitcher),
    convertYear: item.convertYear ?? null,
    type: item.type || "-",
    growthCurve: item.growthCurve || "-",
    isGenius: Boolean(item.isGenius),
    backgroundHistory: (resolved && resolved.startPathLabel) || item.backgroundHistory || "-",
    draftRank: item.draftRank || null,
    isIkusei: Boolean(item.isIkusei),
    isRetired: true,
    age: item.retireAge || item.age || "-",
    proYear: item.proYear || (resolved && resolved.seasonHistory ? resolved.seasonHistory.length : "-"),
    totalSalary: item.totalSalary || item.totalEarnings || 0,
    stats: item.peakStats || item.stats || null,
    history: (resolved && Array.isArray(resolved.seasonHistory)) ? resolved.seasonHistory : (Array.isArray(item.seasonHistory) ? item.seasonHistory : [])
  };
  const text = formatCareerStatsShareText(pseudoPlayer, {});
  if (!text) return;
  copyTextWithFallback(text, btnEl, "✅ 成績表をコピーしました！");
}

function formatDeveloperDebugDumpText(p, ama) {
  if (!p || typeof p !== "object") return "";
  const ver = (typeof APP_VERSION === "string" && APP_VERSION.trim()) ? APP_VERSION.trim() : "-";
  const lines = [];
  lines.push(`## 🛠️ 開発者用 裏データダンプ (${ver})`);
  const _dumpEra = typeof getActiveEraPreset === "function" ? getActiveEraPreset(p) : null;
  const _dumpEraTxt = _dumpEra ? ` / 時代: ${_dumpEra.shortLabel} (${_dumpEra.id})` : "";
  lines.push(`- 選手名: ${p.name || "-"} / 国籍: ${p.nationality || "-"} / 年齢: ${p.age ?? "-"}歳 / プロ${p.proYear ?? "-"}年目 (${p.calendarYear ?? "-"}年)${_dumpEraTxt}`);
  const dumpLeague = p.leagueMode || p.lastRecordedLeagueMode || p.league || "-";
  const dumpTeam = p.teamName || p.team || p.teamKey || "-";
  const lastHistYr = Array.isArray(p.history) && p.history.length > 0 ? (p.history[p.history.length - 1]?.year || 0) : 0;
  const retiredAfterIndie = Boolean(p.isRetired && p.hadIndieExperience && lastHistYr > 0 && (p.calendarYear || 0) > lastHistYr);
  const dumpAffilText = retiredAfterIndie
    ? `独立リーグ等で引退（最終プロ所属: ${dumpLeague} / ${dumpTeam} #${p.uniformNumber ?? "-"}・${lastHistYr}年）`
    : `${dumpLeague} / ${dumpTeam} / 背番号: #${p.uniformNumber ?? "-"} (旧: ${p.previousUniformNumber ?? "-"})`;
  lines.push(`- 所属: ${dumpAffilText} / 育成: ${Boolean(p.isIkusei)} / 引退: ${Boolean(p.isRetired)}`);
  lines.push(`- ポジション: ${p.posName || p.pos || "-"} (posKey=${p.posKey || "-"}, subPos=${JSON.stringify(p.subPos || p.subPositions || [])}, pitcherRole=${p.pitcherRole || "-"}, pitchForm=${p.pitchForm || "-"})`);
  const dumpBgHist = p.backgroundHistory || (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) || "-";
  lines.push(`- 経歴・ドラフト: ${dumpBgHist} / draftRank=${p.draftRank ?? "-"} (initial=${p.initialDraftRank ?? "-"}) / mlbDraft=${p.mlbDraftRound ? `R${p.mlbDraftRound} (#${p.mlbDraftOverall})` : "-"}`);
  const dumpClubOpt = p.hasMlbClubOption ? ` / 球団OP=あり(行使${p.mlbClubOptionSalary || 0} / バイアウト${p.mlbClubOptionBuyout || 0})` : "";
  const dumpDeferred = ((Number(p.mlbDeferredBalance) || 0) > 0 || (Number(p.mlbDeferredAnnualAmount) || 0) > 0)
    ? ` / 後払い=年${p.mlbDeferredAnnualAmount || 0}(比率${Math.round((Number(p.mlbDeferredRatio) || 0) * 100)}% / 累計残高${p.mlbDeferredBalance || 0})`
    : "";
  const isDumpMinorOrSplit = p.leagueMode === "MLB" && (p.mlbContractType === "MINOR_INVITE" || p.mlbContractType === "SPLIT_CONTRACT");
  const dumpContractPart = isDumpMinorOrSplit
    ? `年俸=${p.salary ?? "-"} / 契約形態=${p.mlbContractType} (メジャー時=${p.mlbMajorSalary ?? p.contractAnnualSalary ?? "-"} / マイナー時=${p.mlbMinorSalary ?? p.salary ?? "-"})`
    : `年俸=${p.salary ?? "-"} / 契約年俸=${p.contractAnnualSalary ?? "-"}`;
  lines.push(`- 契約・FA: ${dumpContractPart} / 複数年=${Boolean(p.isMultiYearContract)} (残${p.contractYearsLeft ?? 0}年) / 通算年俸=${p.totalSalary ?? 0}${dumpClubOpt}${dumpDeferred}`);
  const faUsedNote = p.hasUsedDomesticFA ? "行使済 / " : "";
  lines.push(`- FA/ポスティング: 国内FA=${Boolean(p.hasDomesticFA)} (${faUsedNote}日数:${p.faTotalDays ?? 0}/${p.faRequirementDays ?? "-"}) / 海外FA=${Boolean(p.hasOverseasFA)} (日数:${p.overseasFaDays ?? 0}) / ポスティング容認=${Boolean(p.postingApproved)}`);
  lines.push("");

  // 成長・素質・隠しパラメータ
  const curveObj = (typeof curveData !== "undefined" && p.growthCurve && curveData[p.growthCurve]) ? curveData[p.growthCurve] : null;
  lines.push("### 1. 成長カーブ・素質・裏パラメータ");
  lines.push(`- growthCurve: ${p.growthCurve || "-"}${curveObj ? ` (peak:${curveObj.peakStart}-${curveObj.peakEnd}, declineStart:${curveObj.declineStart}, earlyMult:${curveObj.earlyMult}, burstMult:${curveObj.burstMult}, declineMult:${curveObj.declineMult}, targetRetire:${curveObj.targetRetire})` : ""}`);
  lines.push(`- type: ${p.type || "-"} / isGenius: ${Boolean(p.isGenius)} / growthSpeedMult: ${p.growthSpeedMult ?? "-"}`);
  lines.push(`- hiddenPotential: ${p.hiddenPotential ?? "-"} / hiddenRankTier: ${p.hiddenRankTier ?? "-"} / initAbilityTier: ${p.initAbilityTier ?? "-"}${p.jhBackground ? ` (${p.jhBackground})` : ""} / injuryResilience: ${p.injuryResilience ?? "-"}`);
  const dumpWeakness = p.weaknessName ? `${p.weaknessName}(${p.weaknessKey || "-"})` : JSON.stringify(p.flaw ?? p.weakness ?? null);
  lines.push(`- 弱点・特性: weakness=${dumpWeakness} / traits=${JSON.stringify(p.traits ?? null)} / seasonTrait=${JSON.stringify(p.seasonTrait ?? null)}`);
  lines.push(`- 衰え・調子: declineProfile=${JSON.stringify(p.declineProfile ?? null)} / seasonSlump=${JSON.stringify(p.seasonSlump ?? null)} / slumpEnvBoostPending=${JSON.stringify(p.slumpEnvBoostPending ?? null)}`);
  lines.push("");

  // 現在能力 vs 潜在上限
  lines.push("### 2. 現在能力 / 潜在上限 (stats vs potentials)");
  const st = (p.stats && typeof p.stats === "object") ? p.stats : {};
  const pot = (p.potentials && typeof p.potentials === "object") ? p.potentials : {};
  const statKeys = Array.from(new Set([...Object.keys(st), ...Object.keys(pot)]));
  if (statKeys.length > 0) {
    lines.push("| 項目 | 現在値 | 潜在上限 |");
    lines.push("| :--- | ---: | ---: |");
    statKeys.forEach(k => {
      const curV = st[k] !== undefined ? st[k] : "-";
      const potV = pot[k] !== undefined ? pot[k] : "-";
      lines.push(`| ${k} | ${typeof curV === "object" ? JSON.stringify(curV) : curV} | ${typeof potV === "object" ? JSON.stringify(potV) : potV} |`);
    });
  } else {
    lines.push("- (能力データなし)");
  }
  lines.push("");

  // 蓄積疲労・ケガ・フォーム・背番号・適応
  lines.push("### 3. 蓄積疲労・ケガ・フォーム改造・背番号・適応");
  lines.push(`- 蓄積疲労連続年数: SP=${p.spHighWorkloadStreak ?? 0}, 捕手=${p.catcherHighWorkloadStreak ?? 0}, 二遊間=${p.miHighWorkloadStreak ?? 0}, リリーフ=${p.rpHighWorkloadStreak ?? 0}`);
  lines.push(`- 疲労倍率/影響: _workloadFatigueInjuryMult=${p._workloadFatigueInjuryMult ?? 1}, _rpFatigueInjuryMult=${p._rpFatigueInjuryMult ?? 1}, _reliefFatigueLoss=${JSON.stringify(p._reliefFatigueLoss ?? null)}, wlFatigueNextSeason=${JSON.stringify(p.wlFatigueNextSeason ?? null)}`);
  lines.push(`- ケガ・リハ: injuryGamesLeft=${p.injuryGamesLeft ?? 0}, injurySeverity=${p.injurySeverity ?? "-"}, seasonInjuryGames=${p.seasonInjuryGames ?? 0}, rehabTier=${p.rehabTier ?? "-"}, pendingRehabTier=${p.pendingRehabTier ?? "-"}, noInjury=${Boolean(p.noInjury)}, sandboxNoInjury=${Boolean(p.sandboxNoInjury)}`);
  lines.push(`- フォーム改造: formChangedCareer=${Boolean(p.formChangedCareer)}, formChangedVeteranCareer=${Boolean(p.formChangedVeteranCareer)}, formOfferCooldownYears=${p.formOfferCooldownYears ?? 0}, formSwitchAdaptYears=${p.formSwitchAdaptYears ?? 0}, subPosOfferCooldownYears=${p.subPosOfferCooldownYears ?? 0}, closerOfferCooldownYears=${p.closerOfferCooldownYears ?? 0}`);
  lines.push(`- 背番号履歴: uniformChangedTeams=${JSON.stringify(p.uniformChangedTeams ?? [])}, faJoinedTeams=${JSON.stringify(p.faJoinedTeams ?? [])}, declinedUniformUpgrade=${Boolean(p.declinedUniformUpgrade)}, _promotedUniformOnce=${Boolean(p._promotedUniformOnce)}`);
  const dumpTrust = (typeof p.managerTrust === "number" && Number.isFinite(p.managerTrust)) ? p.managerTrust.toFixed(1) : (p.managerTrust ?? "-");
  const dumpFan = (typeof p.fanSupport === "number" && Number.isFinite(p.fanSupport)) ? p.fanSupport.toFixed(1) : (p.fanSupport ?? "-");
  lines.push(`- 監督・人気・適応: managerTrust=${dumpTrust}, managerStyle=${p.managerStyle ?? "-"}, fanSupport=${dumpFan}, mlbAdapt=${JSON.stringify(p.mlbAdaptationProfile ?? null)}, npbAdapt=${JSON.stringify(p.npbAdaptationProfile ?? null)}, asiaAdapt=${JSON.stringify(p.asiaAdaptationProfile ?? null)}, npbReturnRustMult=${p.npbReturnRustMult ?? "-"}`);
  lines.push("");

  // 既存の年度別成績表を先に出力（長大キャリアでも成績表が途切れないよう優先配置）
  if (typeof formatCareerStatsShareText === "function") {
    const statsText = formatCareerStatsShareText(p, ama);
    if (statsText) {
      lines.push("### 4. 成績表");
      lines.push(statsText);

      // 二刀流選手の野手年度別・通算成績を併記（通常投手・通常野手には一切影響しない）
      if (p.isPitcher === true) {
        const hasBatRec = (s) => Boolean(
          s && typeof s === "object" && (
            (s.g || 0) > 0 || (s.ab || 0) > 0 || (s.h || 0) > 0 || (s.bb || 0) > 0 || (s.hbp || 0) > 0 || (s.sf || 0) > 0
          )
        );
        const rawHist = Array.isArray(p.history) ? p.history : [];
        const isInProgress = !p.isRetired && (typeof currentPhase === "undefined" || currentPhase !== "retired");
        const hasCurBat1 = isInProgress && hasBatRec(p.batCurrent1);
        const hasCurBat2 = isInProgress && hasBatRec(p.batCurrent2);
        const bat1HistRows = rawHist.filter(h => h && !h.isSeasonTotalRow && !h.tot && hasBatRec(h.batStats1));
        const bat2HistRows = rawHist.filter(h => h && !h.isSeasonTotalRow && !h.tot && hasBatRec(h.batStats2));
        const hasTwoWayBatDump = Boolean(
          (typeof isTwoWayActive === "function" && isTwoWayActive(p))
          || hasBatRec(p.batCareer1)
          || hasBatRec(p.batCareer2)
          || bat1HistRows.length > 0
          || bat2HistRows.length > 0
          || hasCurBat1
          || hasCurBat2
        );

        if (hasTwoWayBatDump) {
          const calcBatDumpRates = (s) => {
            if (typeof calcRates === "function") {
              const r = calcRates(s || {});
              return { avg: r.avg || ".000", obp: r.obp || ".000", slg: r.slg || ".000", ops: r.ops || ".000" };
            }
            const ab = (s && s.ab) || 0;
            const h = (s && s.h) || 0;
            const bb = (s && s.bb) || 0;
            const hbp = (s && s.hbp) || 0;
            const sf = (s && s.sf) || 0;
            const tb = (s && s.tb) || (h + ((s && s.double) || 0) + 2 * ((s && s.triple) || 0) + 3 * ((s && s.hr) || 0));
            const obpDen = ab + bb + hbp + sf;
            const avgN = ab > 0 ? h / ab : 0;
            const obpN = obpDen > 0 ? (h + bb + hbp) / obpDen : 0;
            const slgN = ab > 0 ? tb / ab : 0;
            const fmt3 = (n) => n.toFixed(3).replace(/^0(?=\.)/, "");
            return { avg: fmt3(avgN), obp: fmt3(obpN), slg: fmt3(slgN), ops: fmt3(obpN + slgN) };
          };
          const sumBatStatsList = (list) => {
            const acc = { g: 0, ab: 0, h: 0, double: 0, triple: 0, hr: 0, rbi: 0, sb: 0, bb: 0, hbp: 0, sf: 0, so: 0, tb: 0 };
            list.forEach(s => {
              if (!s || typeof s !== "object") return;
              Object.keys(acc).forEach(k => { acc[k] += (Number(s[k]) || 0); });
            });
            return acc;
          };
          const formatTwoWayBatDumpRow = (yearLbl, ageLbl, teamLbl, s) => {
            const stObj = s || {};
            const ab = stObj.ab || 0;
            const pa = ab + (stObj.bb || 0) + (stObj.hbp || 0) + (stObj.sf || 0);
            const r = calcBatDumpRates(stObj);
            return `| ${yearLbl} | ${ageLbl} | ${teamLbl} | ${stObj.g || 0} | ${pa} | ${ab} | ${stObj.h || 0} | ${stObj.hr || 0} | ${stObj.rbi || 0} | ${stObj.sb || 0} | ${stObj.bb || 0} | ${r.avg} | ${r.obp} | ${r.slg} | ${r.ops} |`;
          };
          const curTeamLabel = (typeof getTeamInfo === "function" && p.teamKey)
            ? getTeamInfo(p.teamKey).name
            : (p.teamName || p.teamKey || "-");

          if (bat1HistRows.length > 0 || hasCurBat1 || hasBatRec(p.batCareer1)) {
            lines.push("");
            lines.push("### 二刀流・1軍野手年度別成績");
            lines.push("| 年度 | 年齢 | 所属 | 試合 | 打席 | 打数 | 安打 | 本塁打 | 打点 | 盗塁 | 四球 | 打率 | 出塁率 | 長打率 | OPS |");
            lines.push("| :--- | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
            bat1HistRows.forEach(h => {
              const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${h.isIkusei ? "育" : ""}`;
              lines.push(formatTwoWayBatDumpRow(h.year ?? "-", h.age ?? "-", team, h.batStats1));
            });
            if (hasCurBat1) {
              lines.push(formatTwoWayBatDumpRow(`${p.calendarYear || p.proYear || "-"}(進行中)`, p.age ?? "-", curTeamLabel, p.batCurrent1));
            }
            const carBat1 = hasBatRec(p.batCareer1)
              ? p.batCareer1
              : sumBatStatsList([...bat1HistRows.map(h => h.batStats1), ...(hasCurBat1 ? [p.batCurrent1] : [])]);
            lines.push(formatTwoWayBatDumpRow("通算", "-", "-", carBat1));
          }

          if (bat2HistRows.length > 0 || hasCurBat2 || hasBatRec(p.batCareer2)) {
            lines.push("");
            lines.push("### 二刀流・2軍野手年度別成績（出場年のみ）");
            lines.push("| 年度 | 年齢 | 所属 | 試合 | 打席 | 打数 | 安打 | 本塁打 | 打点 | 盗塁 | 四球 | 打率 | 出塁率 | 長打率 | OPS |");
            lines.push("| :--- | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
            bat2HistRows.forEach(h => {
              const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${h.isIkusei ? "育" : ""}`;
              lines.push(formatTwoWayBatDumpRow(h.year ?? "-", h.age ?? "-", team, h.batStats2));
            });
            if (hasCurBat2) {
              lines.push(formatTwoWayBatDumpRow(`${p.calendarYear || p.proYear || "-"}(進行中)`, p.age ?? "-", curTeamLabel, p.batCurrent2));
            }
            const carBat2 = hasBatRec(p.batCareer2)
              ? p.batCareer2
              : sumBatStatsList([...bat2HistRows.map(h => h.batStats2), ...(hasCurBat2 ? [p.batCurrent2] : [])]);
            lines.push(formatTwoWayBatDumpRow("通算", "-", "-", carBat2));
          }
        }
      } else if (p.convertedFromPitcher === true && !String(statsText || "").includes("（転向前・投手時代）")) {
        const hasPitDumpRec = (s) => Boolean(
          s && typeof s === "object" && ((s.g || 0) > 0 || (s.gs || 0) > 0 || (s.ipOuts || 0) > 0)
        );
        const rawHistConv = Array.isArray(p.history) ? p.history : [];
        const pitHistRows = rawHistConv.filter(h => h && !h.isSeasonTotalRow && !h.tot && isPitcherHistoryRecord(h));
        const pit2HistRows = pitHistRows.filter(h => hasPitDumpRec(h.stats2));
        const pitCar1 = hasPitDumpRec(p.pitcherCareer1BeforeConvert) ? p.pitcherCareer1BeforeConvert : null;
        const pitCar2 = hasPitDumpRec(p.pitcherCareer2BeforeConvert) ? p.pitcherCareer2BeforeConvert : null;

        if (pitHistRows.length > 0 || pitCar1 || pit2HistRows.length > 0 || pitCar2) {
          const fmtIpDump = (outs) => {
            const o = Math.max(0, Math.round(outs || 0));
            const full = Math.floor(o / 3);
            const rem = o % 3;
            return rem === 0 ? `${full}.0` : `${full}.${rem}`;
          };
          const fmtSalDump = (v) => typeof formatMoney === "function" ? formatMoney(v || 0) : `${v || 0}万`;
          const calcPitDumpRates = (s) => {
            if (typeof calcPitcherRates === "function") {
              const r = calcPitcherRates(s || {});
              return { era: r.era || "-.--", whip: r.whip || "-.--" };
            }
            const outs = (s && s.ipOuts) || 0;
            const era = outs > 0 ? ((((s && s.er) || 0) * 27) / outs).toFixed(2) : "-.--";
            const whip = outs > 0 ? (((((s && s.h) || 0) + ((s && s.bb) || 0) + ((s && s.hbp) || 0)) * 3) / outs).toFixed(2) : "-.--";
            return { era, whip };
          };
          const sumPitStatsList = (list) => {
            const acc = { g: 0, gs: 0, w: 0, l: 0, ipOuts: 0, h: 0, hr: 0, so: 0, bb: 0, hbp: 0, er: 0 };
            list.forEach(s => {
              if (!s || typeof s !== "object") return;
              Object.keys(acc).forEach(k => { acc[k] += (Number(s[k]) || 0); });
            });
            return acc;
          };

          lines.push("");
          lines.push("### 転向前・投手時代 1軍／2軍年度別成績");

          if (pitHistRows.length > 0 || pitCar1) {
            lines.push("#### 1軍（投手時代）");
            lines.push("| 年度 | 年齢 | 所属 | 年俸 | 登板 | 先発 | 投球回 | 勝-敗 | 防御率 | 奪三振 | 四球 | WHIP | WAR |");
            lines.push("| :--- | ---: | :--- | ---: | ---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: | ---: |");
            let warSumPit = 0;
            let hasWarPit = false;
            pitHistRows.forEach(h => {
              const s = h.stats1 || {};
              const r = calcPitDumpRates(s);
              const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${(h.isIkusei || h.contractStatus === "ikusei") ? "育" : ""}`;
              const salDisp = h.isContinuationStint ? "-" : fmtSalDump(h.salary);
              const wVal = (typeof h.war === "number" && !Number.isNaN(h.war))
                ? h.war
                : ((typeof h.pitWar === "number" && !Number.isNaN(h.pitWar)) ? h.pitWar : null);
              if (wVal !== null) { warSumPit += wVal; hasWarPit = true; }
              const warDisp = wVal !== null ? Number(wVal).toFixed(1) : "-";
              lines.push(`| ${h.year ?? "-"} | ${h.age ?? "-"} | ${team} | ${salDisp} | ${s.g || 0} | ${s.gs || 0} | ${fmtIpDump(s.ipOuts)} | ${s.w || 0}-${s.l || 0} | ${r.era} | ${s.so || 0} | ${s.bb || 0} | ${r.whip} | ${warDisp} |`);
            });
            const totPit1 = pitCar1 || sumPitStatsList(pitHistRows.map(h => h.stats1));
            const totPit1R = calcPitDumpRates(totPit1);
            lines.push(`| 通算 | - | - | - | ${totPit1.g || 0} | ${totPit1.gs || 0} | ${fmtIpDump(totPit1.ipOuts)} | ${totPit1.w || 0}-${totPit1.l || 0} | ${totPit1R.era} | ${totPit1.so || 0} | ${totPit1.bb || 0} | ${totPit1R.whip} | ${hasWarPit ? warSumPit.toFixed(1) : "-"} |`);
          }

          if (pit2HistRows.length > 0 || pitCar2) {
            lines.push("");
            lines.push("#### 2軍（投手時代・出場年のみ）");
            lines.push("| 年度 | 年齢 | 所属 | 登板 | 先発 | 投球回 | 勝-敗 | 防御率 | 奪三振 | 四球 | WHIP |");
            lines.push("| :--- | ---: | :--- | ---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: |");
            pit2HistRows.forEach(h => {
              const s = h.stats2 || {};
              const r = calcPitDumpRates(s);
              const team = `${h.teamName || "-"}${h.teamRank ? `[${h.teamRank}]` : ""}${(h.isIkusei || h.contractStatus === "ikusei") ? "育" : ""}`;
              lines.push(`| ${h.year ?? "-"} | ${h.age ?? "-"} | ${team} | ${s.g || 0} | ${s.gs || 0} | ${fmtIpDump(s.ipOuts)} | ${s.w || 0}-${s.l || 0} | ${r.era} | ${s.so || 0} | ${s.bb || 0} | ${r.whip} |`);
            });
            const totPit2 = pitCar2 || sumPitStatsList(pit2HistRows.map(h => h.stats2));
            const totPit2R = calcPitDumpRates(totPit2);
            lines.push(`| 通算 | - | - | ${totPit2.g || 0} | ${totPit2.gs || 0} | ${fmtIpDump(totPit2.ipOuts)} | ${totPit2.w || 0}-${totPit2.l || 0} | ${totPit2R.era} | ${totPit2.so || 0} | ${totPit2.bb || 0} | ${totPit2R.whip} |`);
          }
        }
      }
    }
  }
    // 内部フィールド要約（順位表・球団ダイナミクス等の巨大データや既定値0/false/nullを省いて軽量化）
  const omitKeys = new Set([
    "history", "logs", "careerHighlights", "monthlyLogs", "yearlyLogs", "seasonStatsLog",
    "postseasonHistory", "allStarHistory", "awardHistory", "stats", "potentials",
    "stats1", "stats2", "farmStats", "amateurRecords",
    "lastNpbStandings", "lastMlbStandings", "lastKboStandings", "lastCpblStandings",
    "npbTeamDynamics", "mlbTeamDynamics", "kboTeamDynamics", "cpblTeamDynamics",
    "current2ByLevel", "currentMonthlyStats", "currentSeasonStints", "mlbMinorSeasonHistory",
    "psHistory", "wbcHistory", "mlbTeamPhases", "npbTeamPhases", "kboTeamPhases", "cpblTeamPhases",
    "_lastStatSnapshot", "_lastStatDelta", "_preseasonReportQueue", "_notifiedCareerRecordKeys"
  ]);
  if (p.isRetired) {
    ["current1", "current2", "batCurrent1", "batCurrent2", "batStintBase1", "batStintBase2"].forEach(k => omitKeys.add(k));
  }
  const extraSnapshot = {};
  Object.keys(p).sort().forEach(k => {
    if (omitKeys.has(k)) return;
    let v = p[k];
    if (typeof v === "function" || v === undefined || v === null || v === false || v === 0 || v === "") return;
    if (Array.isArray(v)) {
      if (v.length === 0) return;
      if (v.length > 30) {
        extraSnapshot[k] = `[Array(${v.length})]`;
        return;
      }
    } else if (typeof v === "object") {
      if (Object.keys(v).length === 0) return;
      if (k === "careerLegacy" && v.byLeague && typeof v.byLeague === "object") {
        const activeByLg = {};
        Object.keys(v.byLeague).forEach(lg => {
          if (v.byLeague[lg] && (v.byLeague[lg].seasons || 0) > 0) activeByLg[lg] = v.byLeague[lg];
        });
        v = { ...v, byLeague: activeByLg };
      }
    }
    extraSnapshot[k] = v;
  });
  lines.push("");
  if (Array.isArray(p.amateurRecords) && p.amateurRecords.length > 0) {
    const proIndieRecs = p.amateurRecords.filter(r => r && String(r.category || "").includes("独立"));
    if (proIndieRecs.length > 0) {
      const hasTopProHistory = (p.proYear || 0) > 0
        || (Array.isArray(p.history) && p.history.some(h => h && h.leagueMode && !["NPB_FARM_EXP", "JP_INDIE", "US_INDIE"].includes(h.leagueMode)));
      const isPostProIndie = hasTopProHistory && (
        Boolean(p.senryokugaiAge)
        || proIndieRecs.some(r => /米独立|再起/.test(String(r.category || "")))
      );
      lines.push(isPostProIndie ? "### 独立リーグ年度別成績（プロ後再起）" : "### 独立リーグ年度別成績");
      proIndieRecs.forEach(r => {
        const statDetail = typeof r.ab === "number"
          ? `${r.g ?? 0}試 打率${r.avg ?? ".---"} (${r.ab ?? 0}-${r.h ?? 0}) ${r.hr ?? 0}本 ${r.rbi ?? 0}打点 OPS ${r.ops ?? ".---"}`
          : `${r.g ?? 0}登板 ${r.w ?? 0}勝${r.l ?? 0}敗 ${r.ipStr ?? "0.0"}回 防御率${r.era ?? "-.--"}`;
        lines.push(`- ${r.yearLabel || "-"} (${r.age ?? "-"}歳) ${r.teamLabel || r.category || "独立L"}: ${statDetail}${r.note ? ` [${r.note}]` : ""}`);
      });
      lines.push("");
    }
  }
  lines.push("### 5. player 内部フィールド要約 (軽量JSON)");
  lines.push("```json");
  try {
    lines.push(JSON.stringify(extraSnapshot));
  } catch (e) {
    lines.push(`{"error":"JSON serialize failed: ${String(e)}"}`);
  }
  lines.push("```");

  return lines.join("\n");
}

function showDevCopyToast(message) {
  try {
    let el = document.getElementById("devDebugCopyToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "devDebugCopyToast";
      el.style.cssText = "position:fixed; right:16px; bottom:18px; z-index:99999; background:rgba(15,23,42,0.92); color:#f8fafc; padding:10px 14px; border-radius:8px; font-size:12.5px; font-weight:700; box-shadow:0 6px 20px rgba(0,0,0,0.28); pointer-events:none; opacity:0; transition:opacity 0.2s ease;";
      document.body.appendChild(el);
    }
    el.textContent = message || "✅ 裏データをコピーしました";
    el.style.opacity = "1";
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => { el.style.opacity = "0"; }, 2400);
  } catch (_) {}
}

function copyDeveloperDebugData(btnEl) {
  const hasPlayer = (typeof player !== "undefined" && player && typeof player === "object" && (player.name || player.age || player.pos));
  if (!hasPlayer) {
    showDevCopyToast("⚠️ 選手データがまだ作成されていません");
    return;
  }
  const text = formatDeveloperDebugDumpText(player, typeof amateur !== "undefined" ? amateur : {});
  if (!text) return;
  copyTextWithFallback(text, btnEl || null, "✅ 裏データをコピーしました！");
  if (!btnEl) showDevCopyToast("🛠️ 裏データをコピーしました");
}

// 隠しショートカット: Ctrl+Shift+D (Macは Cmd+Shift+D も可) で開発者用裏データをコピー
(function bindHiddenDeveloperDebugTriggers() {
  if (typeof window === "undefined" || window._devDebugTriggersBound) return;
  window._devDebugTriggersBound = true;

  document.addEventListener("keydown", function (e) {
    if (!e) return;
    const isModifier = (e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey;
    if (isModifier && String(e.key || "").toLowerCase() === "d") {
      e.preventDefault();
      copyDeveloperDebugData(null);
    }
  });

  // 更新履歴モーダル内の最新バージョン表記 (.changelog-ver-pill) を5回連続タップ:
  // スタート画面(createScreen表示中)では天才確定スタートをトグル、プレイ中/引退後は裏データをコピー
  let tapCount = 0;
  let lastTapAt = 0;
  document.addEventListener("click", function (e) {
    const target = e && e.target && e.target.closest ? e.target.closest("#changelogList .changelog-entry.is-latest .changelog-ver-pill") : null;
    if (!target) return;
    const now = Date.now();
    if (now - lastTapAt > 1800) tapCount = 0;
    lastTapAt = now;
    tapCount += 1;
    if (tapCount >= 5) {
      tapCount = 0;
      const createEl = document.getElementById("createScreen");
      const isStartScreen = Boolean(
        createEl &&
        createEl.style.display !== "none" &&
        (typeof window.getComputedStyle !== "function" || window.getComputedStyle(createEl).display !== "none")
      );
      if (isStartScreen) {
        window._secretForceGeniusStart = !window._secretForceGeniusStart;
        showDevCopyToast(window._secretForceGeniusStart ? "🌟 天才確定スタートをONにしました" : "通常スタートに戻しました");
      } else {
        copyDeveloperDebugData(null);
      }
    }
  });
})();

function ensureCareerTableShareButton(tbodyId = "historyTableBody1", barId = "shareCareerTableBar") {
  const tbody1 = document.getElementById(tbodyId);
  if (!tbody1 || document.getElementById(barId)) return;
  const tbl = tbody1.closest("table");
  const host = (tbl && tbl.parentNode) ? tbl.parentNode : tbody1.parentNode;
  if (!host || !host.parentNode) return;
  const bar = document.createElement("div");
  bar.id = barId;
  bar.style.cssText = "display:flex; justify-content:flex-end; margin:4px 0 6px 0;";
  bar.innerHTML = `<button type="button" onclick="copyCurrentCareerStatsTable(this)" style="background:#0f172a; color:#fff; border:none; border-radius:6px; padding:6px 12px; font-size:12px; font-weight:700; cursor:pointer;">📋 成績表をコピー（共有用）</button>`;
  host.parentNode.insertBefore(bar, host);
}

function ensureRetireTableShareButton() {
  const copyBtn = document.getElementById("copyResultBtn");
  if (!copyBtn || document.getElementById("copyFullTableResultBtn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "copyFullTableResultBtn";
  btn.className = "no-capture";
  btn.textContent = "📋 年度別成績表をコピー";
  btn.style.cssText = "background:#0f172a; color:#fff; border:none; border-radius:8px; padding:8px 14px; font-size:13px; font-weight:700; cursor:pointer; margin-left:6px;";
  btn.onclick = function () { copyCurrentCareerStatsTable(this); };
  copyBtn.insertAdjacentElement("afterend", btn);

}

/**
 * オートセーブインジケーターの表示を更新する。
 * @param {string|null} savedAt ISO 8601 日時文字列
 */
function updateSaveIndicator(savedAt) {
  const badge = document.getElementById("saveStatusBadge");
  if (!badge) return;
  if (!savedAt) {
    badge.style.display = "none";
    return;
  }
  const d = new Date(savedAt);
  const timeStr = isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
  badge.innerText = timeStr ? `💾 オートセーブ済 (${timeStr})` : "💾 オートセーブ済";
  badge.style.display = "inline-block";
}

/**
 * セーブデータの概要テキストを生成する。
 * @param {object} data
 * @returns {string}
 */
function describeSavedPhase(data) {
  const p = data.player || {};
  const a = data.amateur || {};
  const savedDate = data.savedAt ? new Date(data.savedAt).toLocaleString("ja-JP") : "不明";

  let statusText = "";
  if (data.phase === "amateur") {
    if (a.stage === "US_HS") {
      const usStepLabels = {
        SPRING_PRACTICE: "春期練習",
        US_SPRING_STATE: "春の州大会",
        US_SUMMER_SHOWCASE: "夏のショーケース"
      };
      statusText = `🇺🇸 米国高校${a.year}年・${usStepLabels[a.seasonStep] || ""}`;
    } else if (a.stage === "HS") {
      const stepLabels = {
        SPRING_PRACTICE: "春季練習",
        SUMMER_TOURNAMENT: "夏の甲子園予選",
        FALL_TOURNAMENT: "秋季大会"
      };
      statusText = `高校${a.year}年・${stepLabels[a.seasonStep] || ""}`;
    } else if (a.stage === "HS_DECISION") {
      statusText = "高校3年・秋（進路選択）";
    } else if (a.stage === "COLLEGE_DECISION") {
      statusText = "大学4年・秋（進路選択）";
    } else if (a.stage === "COLLEGE") {
      statusText = "大学野球（在学中）";
    } else if (a.stage === "CORPORATE") {
      statusText = "社会人野球";
    } else if (a.stage === "INDIE") {
      statusText = "独立リーグ";
    } else if (a.stage === "LMB") {
      statusText = "メキシカンリーグ（LMB）";
    } else if (a.stage === "US_COLLEGE_D1") {
      statusText = "米国大学野球（NCAA D1）";
    } else if (a.stage === "US_JUCO") {
      statusText = "米国短大（JUCO）";
    } else if (a.stage === "US_INDIE") {
      statusText = "米国独立リーグ";
    }
  } else if (data.phase === "pro") {
    const teamName = getTeamInfo(p.teamKey).name;
    const games = (p.current1 && p.current1.teamG) || 0;
    const maxG = p.leagueMode === "MLB" ? 162 : (p.leagueMode === "KBO" ? 144 : (p.leagueMode === "CPBL" ? 120 : (p.leagueMode === "JP_INDIE" ? 68 : (p.leagueMode === "NPB_FARM_EXP" ? 130 : 143))));
    const phaseYrLabel = p.leagueMode === "JP_INDIE"
      ? `日本独立L ${p.indieYearsInRow || 1}年目`
      : (p.leagueMode === "NPB_FARM_EXP" ? `NPB2軍参入 ${p.farmExpYearsInRow || 1}年目` : `プロ${p.proYear}年目`);
    statusText = `${teamName} / ${phaseYrLabel} (${p.age}歳) ・ ${games}/${maxG}試合`;
  } else if (data.phase === "retired") {
    statusText = (p.proYear || 0) > 0
      ? `現役引退済み（プロ${p.proYear}年 / 最終${p.age}歳）`
      : `現役引退済み（アマチュア引退 / ${p.age}歳）`;
  }

  return `${p.name || "名無し"}（${p.posName || "-"}）｜${statusText}\n保存日時: ${savedDate}`;
}

/**
 * 新規作成画面の「続きから再開」バナーを描画する。
 */
function renderResumeBanner() {
  const banner = document.getElementById("resumeBanner");
  if (!banner) return;

  const data = loadGameState();
  if (!data) {
    banner.style.display = "none";
    banner.innerHTML = "";
    updateSaveIndicator(null);
    return;
  }

  banner.style.display = "flex";
  const summary = describeSavedPhase(data).replace(/\n/g, "<br>");
  banner.innerHTML = `
    <div class="resume-info">
      <h3>💾 前回の続きから再開できます</h3>
      <p>${summary}</p>
    </div>
    <div class="resume-actions">
      <button onclick="resumeSavedGame()" style="background: #2f855a; font-weight: bold;">▶ 続きから再開</button>
      <button onclick="deleteSavedGame()" style="background: #e53e3e;">🗑️ 削除</button>
    </div>
  `;
  updateSaveIndicator(data.savedAt);
}

/**
 * 保存されたゲーム状態を復元して画面を切り替える。
 */
function resumeSavedGame() {
  const data = loadGameState();
  if (!data) {
    renderResumeBanner();
    return;
  }

  player = data.player;
  amateur = data.amateur;
  currentPhase = data.phase;

  if (typeof updatePlayerRank === "function" && data.phase === "pro") {
    const floorKeep = typeof player.hiddenRankScore === "number" ? player.hiddenRankScore : null;
    updatePlayerRank(player, { minScoreFloor: floorKeep });
  }

  document.getElementById("createScreen").style.display = "none";
  document.getElementById("resetBtn").style.display = "block";

  if (data.phase === "amateur") {
    document.getElementById("gameScreen").style.display = "none";
    document.getElementById("amateurScreen").style.display = "block";
    document.getElementById("amatLogBox").innerHTML = data.amatLogHtml || "";
    renderAmateurUI();
  } else if (data.phase === "pro") {
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    document.getElementById("proHeaderArea").style.display = "";
    document.getElementById("proStatsGrid").style.display = "";
    document.getElementById("proLogCard").style.display = "";
    document.getElementById("proStatsCard").style.display = "";
    document.getElementById("actionButtons").style.display = "block";
    document.getElementById("retirementScreen").style.display = "none";
    document.getElementById("gameLog").innerHTML = data.gameLogHtml || "";
    updateUI();
  } else if (data.phase === "retired") {
    document.getElementById("amateurScreen").style.display = "none";
    document.getElementById("gameScreen").style.display = "block";
    document.getElementById("proHeaderArea").style.display = "";
    document.getElementById("proStatsGrid").style.display = "";
    document.getElementById("proLogCard").style.display = "";
    document.getElementById("proStatsCard").style.display = "";
    document.getElementById("gameLog").innerHTML = data.gameLogHtml || "";
    if ((player.proYear || 0) > 0 || player.leagueMode === "JP_INDIE" || player.leagueMode === "NPB_FARM_EXP") {
      updateUI();
    }
    processRetirement();
  }

  updateSaveIndicator(data.savedAt);
}

async function deleteSavedGame() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const ok = await showConfirmModal(
      "🗑️ セーブデータの削除",
      "保存されている前回のプレイデータを削除しますか？",
      "削除する",
      "キャンセル"
    );
    if (ok) {
      clearSaveData();
      renderResumeBanner();
    }
  } finally {
    isProcessing = false;
  }
}

let currentArchiveFilter = "all";
let currentArchiveVersionFilter = "all";
const ARCHIVE_PAGE_SIZE = 20;
const ARCHIVE_LOAD_STEP = 30;
let currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;

const ARCHIVE_SCORE_TIERS = [
  {
    key: "legend",
    label: "伝説級",
    minScore: 1000000,
    cardBorder: "1.5px solid #d97706",
    cardBorderLeft: "4px solid #b45309",
    cardBg: "linear-gradient(135deg, #ffffff 0%, #fef6d8 100%)",
    legacyCardBg: "linear-gradient(135deg, #fffef8 0%, #fef3c7 100%)",
    headerDivider: "#fcd34d",
    badgeStyle: "background:linear-gradient(135deg,#fef3c7 0%,#fde68a 100%); color:#78350f; border:1.5px solid #d97706;"
  },
  {
    key: "star",
    label: "好成績",
    minScore: 450000,
    cardBorder: "1.5px solid #f59e0b",
    cardBorderLeft: "4px solid #f59e0b",
    cardBg: "linear-gradient(135deg, #ffffff 0%, #fffbeb 100%)",
    legacyCardBg: "linear-gradient(135deg, #ffffff 0%, #fffbeb 100%)",
    headerDivider: "#fde68a",
    badgeStyle: "background:#fffbeb; color:#92400e; border:1px solid #f59e0b;"
  },
  {
    key: "solid",
    label: "主力・中堅",
    minScore: 150000,
    cardBorder: "1px solid #93c5fd",
    cardBorderLeft: "4px solid #3b82f6",
    cardBg: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)",
    legacyCardBg: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)",
    headerDivider: "#bfdbfe",
    badgeStyle: "background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe;"
  },
  {
    key: "standard",
    label: "標準・挑戦",
    minScore: 0,
    cardBorder: "1px solid #cbd5e1",
    cardBorderLeft: "4px solid #94a3b8",
    cardBg: "#ffffff",
    legacyCardBg: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
    headerDivider: "#cbd5e1",
    badgeStyle: "background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;"
  }
];

function resolveArchiveScoreValue(scoreOrItem) {
  if (typeof scoreOrItem === "number") {
    return Number.isFinite(scoreOrItem) ? Math.max(0, Math.floor(scoreOrItem)) : 0;
  }
  if (!scoreOrItem || typeof scoreOrItem !== "object") {
    const numVal = Number(scoreOrItem);
    return Number.isFinite(numVal) ? Math.max(0, Math.floor(numVal)) : 0;
  }

  const rawScore = scoreOrItem.careerScore;
  if (rawScore !== undefined && rawScore !== null && rawScore !== "") {
    const parsedScore = Number(rawScore);
    if (Number.isFinite(parsedScore) && parsedScore > 0) {
      return Math.floor(parsedScore);
    }
  }

  // careerScore が未保存・0・不正な過去データ向けの安全フォールバック算出
  const sumStr = String(scoreOrItem.statsSummaryText || "");
  const isP = typeof scoreOrItem.isPitcher === "boolean"
    ? scoreOrItem.isPitcher
    : (/勝.*敗|奪三振|振/.test(sumStr) || ["投手", "先発", "中継ぎ", "抑え"].some(k => String(scoreOrItem.posName || "").includes(k)));
  const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  let est = typeof calcCareerSalaryScore === "function"
    ? calcCareerSalaryScore(safeNum(scoreOrItem.totalSalary))
    : Math.min(280000, safeNum(scoreOrItem.totalSalary) * 0.45);
  const c1 = scoreOrItem.career1 && typeof scoreOrItem.career1 === "object" ? scoreOrItem.career1 : null;
  if (isP) {
    const w = safeNum(scoreOrItem.wins ?? (c1 ? c1.w : (sumStr.match(/(\d+)勝/) || [])[1]));
    const sv = safeNum(scoreOrItem.saves ?? (c1 ? c1.sv : (sumStr.match(/(\d+)S/) || [])[1]));
    const hld = safeNum(scoreOrItem.holds ?? (c1 ? c1.hld : (sumStr.match(/(\d+)H/) || [])[1]));
    const so = safeNum(scoreOrItem.so ?? (c1 ? c1.so : (sumStr.match(/(\d+)振/) || [])[1]));
    const g = safeNum(scoreOrItem.games ?? (c1 ? c1.g : 0));
    const ip = c1 && safeNum(c1.ipOuts) > 0 ? Math.floor(safeNum(c1.ipOuts) / 3) : 0;
    est += w * 1000 + sv * 1520 + hld * 1250 + so * 68 + ip * 52 + g * 90;
  } else {
    const h = safeNum(scoreOrItem.hits ?? (c1 ? c1.h : (sumStr.match(/(\d+)安/) || [])[1]));
    const hr = safeNum(scoreOrItem.hr ?? (c1 ? c1.hr : (sumStr.match(/(\d+)本/) || [])[1]));
    const rbi = safeNum(scoreOrItem.rbi ?? (c1 ? c1.rbi : (sumStr.match(/(\d+)点/) || [])[1]));
    const sb = safeNum(scoreOrItem.sb ?? (c1 ? c1.sb : 0));
    const g = safeNum(scoreOrItem.games ?? (c1 ? c1.g : 0));
    est += h * 110 + hr * 420 + rbi * 90 + sb * 105 + g * 32;
  }

  const titles = safeNum(scoreOrItem.titlesCount ?? scoreOrItem.totalTitles);
  const milestones = safeNum(scoreOrItem.milestonesCount) + safeNum(scoreOrItem.rareMilestonesCount);
  const champs = safeNum(scoreOrItem.championshipsCount);
  est += titles * 13000 + milestones * 4000 + champs * 10000;

  if (est <= 0 && scoreOrItem.legacyGrade) {
    const gradeFallbackScore = { SSS: 1150000, SS: 800000, S: 500000, A: 260000, B: 150000, C: 50000, D: 0 };
    est = gradeFallbackScore[String(scoreOrItem.legacyGrade)] || 0;
  }
  return Number.isFinite(est) ? Math.max(0, Math.floor(est)) : 0;
}

function getArchiveScoreTier(scoreOrItem) {
  const score = resolveArchiveScoreValue(scoreOrItem);
  const tier = ARCHIVE_SCORE_TIERS.find(t => score >= t.minScore) || ARCHIVE_SCORE_TIERS[ARCHIVE_SCORE_TIERS.length - 1];
  return { ...tier, score };
}

function getArchiveItemDerived(rawItem) {
  const item = rawItem && typeof rawItem === "object" ? rawItem : {};
  const sumStr = String(item.statsSummaryText || "");
  const isPitcher = typeof item.isPitcher === "boolean"
    ? item.isPitcher
    : (/勝.*敗|奪三振|振/.test(sumStr) || ["投手", "先発", "中継ぎ", "抑え", "SP", "RP", "CP"].some(k => String(item.posName || "").includes(k)));

  const seasonHist = Array.isArray(item.seasonHistory) ? item.seasonHistory : [];
  let histHits = 0, histHr = 0, histRbi = 0, histAb = 0, histBb = 0, histHbp = 0, histSf = 0, histTb = 0;
  let histWins = 0, histLosses = 0, histHolds = 0, histSaves = 0, histSo = 0, histIpOuts = 0, histEr = 0, histG = 0;
  const histTeams = [];
  const seenHistTeams = new Set();
  let histHasTitleOrChamp = false;

  if (seasonHist.length > 0) {
    const yearsWithNonTot = new Set(seasonHist.filter(r => r && !r.tot && r.y).map(r => r.y));
    seasonHist.forEach(row => {
      if (!row) return;
      const tmBase = String(row.tm || "").split("(")[0].trim();
      if (tmBase && tmBase !== "不明" && !tmBase.includes("兵役") && !tmBase.includes("尚武") && !seenHistTeams.has(tmBase)) {
        seenHistTeams.add(tmBase);
        histTeams.push(tmBase);
      }
      if (row.wc || row.rk === 1 || (Array.isArray(row.t) && row.t.some(t => {
        const tn = typeof t === "string" ? t : (t && (t.n || t.name) ? (t.n || t.name) : "");
        return tn && !tn.startsWith("兵役完了");
      }))) {
        histHasTitleOrChamp = true;
      }
      if (row.tot && yearsWithNonTot.has(row.y)) return;
      const s1 = row.s1 || {};
      histG += Number(s1.g || 0);
      if (isPitcher) {
        histWins += Number(s1.w || 0);
        histLosses += Number(s1.l || 0);
        histHolds += Number(s1.hld || 0);
        histSaves += Number(s1.sv || 0);
        histSo += Number(s1.so || 0);
        histIpOuts += Number(s1.ipOuts || 0);
        histEr += Number(s1.er || 0);
      } else {
        const h = Number(s1.h || 0);
        const hr = Number(s1.hr || 0);
        histHits += h;
        histHr += hr;
        histRbi += Number(s1.rbi || 0);
        histAb += Number(s1.ab || 0);
        histBb += Number(s1.bb || 0);
        histHbp += Number(s1.hbp || 0);
        histSf += Number(s1.sf || 0);
        histTb += s1.tb !== undefined ? Number(s1.tb || 0) : (h + Number(s1.double || 0) + Number(s1.triple || 0) * 2 + hr * 3);
      }
    });
  }

  const hits = typeof item.hits === "number"
    ? item.hits
    : (!isPitcher ? (Number((sumStr.match(/(\d+)安/) || [])[1] || 0) || histHits) : 0);
  const hr = typeof item.hr === "number"
    ? item.hr
    : (!isPitcher ? (Number((sumStr.match(/(\d+)本/) || [])[1] || 0) || histHr) : 0);
  const rbi = typeof item.rbi === "number"
    ? item.rbi
    : (!isPitcher ? (Number((sumStr.match(/(\d+)点/) || [])[1] || 0) || histRbi) : 0);
  const wins = typeof item.wins === "number"
    ? item.wins
    : (isPitcher ? (Number((sumStr.match(/(\d+)勝/) || [])[1] || 0) || histWins) : 0);
  const losses = typeof item.losses === "number"
    ? item.losses
    : (isPitcher ? (/(\d+)敗/.test(sumStr) ? Number((sumStr.match(/(\d+)敗/) || [])[1] || 0) : (seasonHist.length > 0 ? histLosses : null)) : null);
  const holds = typeof item.holds === "number"
    ? item.holds
    : (isPitcher ? (Number((sumStr.match(/(\d+)H/) || [])[1] || 0) || histHolds) : 0);
  const saves = typeof item.saves === "number"
    ? item.saves
    : (isPitcher ? (Number((sumStr.match(/(\d+)S/) || [])[1] || 0) || histSaves) : 0);
  const so = typeof item.so === "number"
    ? item.so
    : (isPitcher ? (Number((sumStr.match(/(\d+)振/) || [])[1] || 0) || histSo) : 0);

  let era = item.era != null && item.era !== ""
    ? String(item.era)
    : (isPitcher ? ((sumStr.match(/\(([^)]+)\)/) || [])[1] || null) : null);
  if (isPitcher && !era && histIpOuts > 0) {
    era = (((histEr * 9) / (histIpOuts / 3))).toFixed(2);
  }
  const fmtRate3 = (v) => (v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, ""));
  let avg = item.avg != null && item.avg !== "" ? String(item.avg) : null;
  if (!isPitcher && !avg && histAb > 0) {
    avg = fmtRate3(histHits / histAb);
  }
  let ops = item.ops != null && item.ops !== "" ? String(item.ops) : null;
  if (!isPitcher && !ops && histAb > 0) {
    const den = histAb + histBb + histHbp + histSf;
    const obpV = den > 0 ? (histHits + histBb + histHbp) / den : 0;
    const slgV = histTb / histAb;
    ops = fmtRate3(obpV + slgV);
  }

  const rDefsRef = typeof RARE_MILESTONE_DEFS !== "undefined" && Array.isArray(RARE_MILESTONE_DEFS) ? RARE_MILESTONE_DEFS : [];
  const rareKeySet = new Set();
  let hasMythic = false;
  if (Array.isArray(item.rareMilestoneIds)) {
    item.rareMilestoneIds.forEach(rid => {
      if (!rid) return;
      const found = rDefsRef.find(d => d.id === rid || d.name === rid);
      if (found) {
        rareKeySet.add(String(found.id));
        if (found.tier === "mythic") hasMythic = true;
      } else {
        rareKeySet.add(String(rid));
      }
    });
  }
  if (Array.isArray(item.rareMilestoneNames)) {
    item.rareMilestoneNames.forEach(rname => {
      if (!rname) return;
      const found = rDefsRef.find(d => d.name === rname || d.id === rname);
      if (found) {
        rareKeySet.add(String(found.id));
        if (found.tier === "mythic") hasMythic = true;
      } else {
        rareKeySet.add(String(rname));
      }
    });
  }
  const rareCount = Math.max(Number(item.rareMilestonesCount || 0), rareKeySet.size);

  const nDefsRef = typeof milestoneDefs !== "undefined" && Array.isArray(milestoneDefs) ? milestoneDefs : [];
  const normalKeySet = new Set();
  if (Array.isArray(item.milestoneIds)) {
    item.milestoneIds.forEach(mid => {
      if (!mid) return;
      const found = nDefsRef.find(d => d.id === mid || d.name === mid);
      normalKeySet.add(found ? String(found.id) : String(mid));
    });
  }
  if (Array.isArray(item.normalMilestoneNames)) {
    item.normalMilestoneNames.forEach(mname => {
      if (!mname) return;
      const found = nDefsRef.find(d => d.name === mname || d.id === mname);
      normalKeySet.add(found ? String(found.id) : String(mname));
    });
  }
  const normalCount = Math.max(Number(item.milestonesCount || 0), normalKeySet.size);

  const catalogRef = typeof CHALLENGES_CATALOG !== "undefined" ? CHALLENGES_CATALOG : [];
  let challengeTitlesList = [];
  if (Array.isArray(item.challengeTitles) && item.challengeTitles.length > 0) {
    challengeTitlesList = item.challengeTitles;
  } else if (Array.isArray(item.challengesUnlocked) && item.challengesUnlocked.length > 0) {
    challengeTitlesList = item.challengesUnlocked.map(cid => {
      const found = catalogRef.find(c => c.id === cid);
      return found ? { id: found.id, title: found.title, badge: found.badge } : { id: cid, title: cid, badge: "🔒" };
    });
  }
  const challengeCount = Math.max(
    Number(item.challengesCount || 0),
    Array.isArray(item.challengesUnlocked) ? item.challengesUnlocked.length : 0,
    challengeTitlesList.length
  );
  const hasChallenge = challengeCount > 0;
  const totalMilestonesCount = Math.max(
    typeof item.totalMilestonesCount === "number" ? item.totalMilestonesCount : 0,
    normalCount + rareCount + challengeCount
  );

  const champsBreakdownSum =
    Number(item.japanChampions || 0) +
    Number(item.wsChampions || 0) +
    Number(item.kboChampions || 0) +
    Number(item.cpblChampions || 0) +
    Number(item.leagueChampions || 0);
  const champsCount = Math.max(Number(item.championshipsCount || 0), champsBreakdownSum);
  const titleSummaryList = Array.isArray(item.titleSummary) ? item.titleSummary.filter(t => t && t.name) : [];
  const titleSummarySum = titleSummaryList.reduce((acc, t) => acc + (Number(t.count) || 1), 0);
  const titlesCount = Math.max(Number(item.titlesCount || 0), titleSummarySum);
  const hasTitleOrChamp = Boolean(
    item.hasTitleOrChamp ||
    champsCount > 0 ||
    titlesCount > 0 ||
    (item.champSummaryText && String(item.champSummaryText).trim()) ||
    histHasTitleOrChamp
  );

  const teamNames = (Array.isArray(item.teamNames) && item.teamNames.filter(Boolean).length > 0)
    ? item.teamNames.filter(Boolean)
    : histTeams;
  const gamesCount = item.games != null ? Number(item.games) : (seasonHist.length > 0 ? histG : null);
  const hasPlayedFirstTeam = gamesCount != null
    ? gamesCount > 0
    : (isPitcher ? (wins > 0 || (losses || 0) > 0 || holds > 0 || saves > 0 || so > 0) : (hits > 0 || hr > 0 || rbi > 0 || (item.sb || 0) > 0));

  const gradeOrderMap = { SSS: 7, SS: 6, S: 5, A: 4, B: 3, C: 2, D: 1 };
  const gradeRank = item.legacyGrade && gradeOrderMap[item.legacyGrade] ? gradeOrderMap[item.legacyGrade] : 0;
  const hrOrWins = isPitcher ? wins : hr;
  const savedAtMs = new Date(item.savedAt || 0).getTime() || 0;
  const scoreValue = resolveArchiveScoreValue(item);

  return {
    isPitcher,
    hits,
    hr,
    rbi,
    wins,
    losses,
    holds,
    saves,
    so,
    era,
    avg,
    ops,
    hrOrWins,
    hasPlayedFirstTeam,
    gamesCount,
    teamNames,
    rareCount,
    hasMythic,
    normalCount,
    challengeTitlesList,
    challengeCount,
    hasChallenge,
    totalMilestonesCount,
    champsCount,
    titlesCount,
    titleSummaryList,
    hasTitleOrChamp,
    gradeRank,
    savedAtMs,
    scoreValue
  };
}

const expandedArchiveIds = new Set();
const archiveRenderedEntryMap = new Map();

function getArchiveEntryKey(item, idx = 0) {
  if (item && item.id) return String(item.id);
  const name = (item && item.name) ? String(item.name) : "player";
  const stamp = (item && (item.savedAt || item.retiredYear || item.careerScore)) ? String(item.savedAt || item.retiredYear || item.careerScore) : String(idx);
  return `${name}_${stamp}_${idx}`;
}

function handleArchiveCardSummaryClickFromEl(el, event) {
  if (event && event.target && event.target.closest("button, a, input, select, textarea, .archive-detail-panel")) {
    return;
  }
  toggleArchiveCardDetailFromEl(el, event);
}

function toggleArchiveCardDetailFromEl(el, event) {
  if (event && typeof event.stopPropagation === "function") {
    event.stopPropagation();
  }
  const cardEl = el && typeof el.closest === "function" ? el.closest(".archive-card") : null;
  if (!cardEl) return;
  const archiveId = cardEl.getAttribute("data-archive-id");
  if (!archiveId) return;

  if (expandedArchiveIds.has(archiveId)) {
    expandedArchiveIds.delete(archiveId);
  } else {
    expandedArchiveIds.add(archiveId);
  }

  const isExpanded = expandedArchiveIds.has(archiveId);
  cardEl.classList.toggle("is-expanded", isExpanded);
  const btn = cardEl.querySelector(".archive-expand-btn");
  if (btn) {
    btn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
    btn.textContent = isExpanded ? "▲ 詳細を閉じる" : "▼ 詳細を見る";
  }

  const existingPanel = cardEl.querySelector(".archive-detail-panel");
  if (!isExpanded) {
    if (existingPanel) existingPanel.remove();
    return;
  }

  const entryObj = archiveRenderedEntryMap.get(archiveId);
  if (!entryObj) {
    renderArchiveSection();
    return;
  }
  if (!existingPanel) {
    const html = renderArchiveDetailPanelHtml(entryObj.item, entryObj.d);
    cardEl.insertAdjacentHTML("beforeend", html);
    syncAllArchiveYearlyTablesSticky(cardEl);
  }
}

function syncArchiveFilterChips(filterKey) {
  const chips = document.querySelectorAll("#archiveFilterChips .archive-filter-chip");
  chips.forEach(chip => {
    const isActive = chip.getAttribute("data-archive-filter") === filterKey;
    chip.classList.toggle("is-active", isActive);
    chip.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function setArchiveFilter(filterKey) {
  currentArchiveFilter = filterKey || "all";
  currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
  const filterEl = document.getElementById("archiveFilterSelect");
  if (filterEl) filterEl.value = currentArchiveFilter;
  syncArchiveFilterChips(currentArchiveFilter);
  renderArchiveSection();
}

function getArchiveVersionInfo(item) {
  try {
    const rawVer = item && typeof item.appVersion === "string" ? item.appVersion.trim() : "";
    const rawCreated = item && typeof item.createdVersion === "string" ? item.createdVersion.trim() : "";
    if (!rawVer) {
      return {
        key: "__legacy__",
        label: "旧Ver",
        detailText: rawCreated ? `開始 ${rawCreated} / 登録 旧Ver` : "旧Ver（記録なし）",
        isLegacy: true
      };
    }
    const hasDiffCreated = Boolean(rawCreated && rawCreated !== rawVer);
    return {
      key: rawVer,
      label: rawVer,
      detailText: hasDiffCreated ? `登録 ${rawVer}（開始 ${rawCreated}）` : rawVer,
      isLegacy: false
    };
  } catch (_) {
    return { key: "__legacy__", label: "旧Ver", detailText: "旧Ver", isLegacy: true };
  }
}

function onArchiveControlsChange() {
  const filterEl = document.getElementById("archiveFilterSelect");
  if (filterEl && filterEl.value) {
    currentArchiveFilter = filterEl.value;
  }
  const verEl = document.getElementById("archiveVersionSelect");
  if (verEl && verEl.value) {
    currentArchiveVersionFilter = verEl.value;
  }
  currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
  syncArchiveFilterChips(currentArchiveFilter);
  renderArchiveSection();
}

function resetArchiveControls() {
  currentArchiveFilter = "all";
  currentArchiveVersionFilter = "all";
  currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
  const filterEl = document.getElementById("archiveFilterSelect");
  if (filterEl) filterEl.value = "all";
  const verEl = document.getElementById("archiveVersionSelect");
  if (verEl) verEl.value = "all";
  const sortEl = document.getElementById("archiveSortSelect");
  if (sortEl) sortEl.value = "savedAt";
  syncArchiveFilterChips("all");
  renderArchiveSection();
}

function showMoreArchiveEntries(step = ARCHIVE_LOAD_STEP) {
  const add = typeof step === "number" && step > 0 ? step : ARCHIVE_LOAD_STEP;
  currentArchiveDisplayLimit = Number.isFinite(currentArchiveDisplayLimit)
    ? currentArchiveDisplayLimit + add
    : ARCHIVE_PAGE_SIZE + add;
  renderArchiveSection();
}

function showAllArchiveEntries() {
  currentArchiveDisplayLimit = Infinity;
  renderArchiveSection();
}

function collapseArchiveListToDefault() {
  currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
  renderArchiveSection();
}

function renderNpb12QuickSummaryBar() {
  const barEl = document.getElementById("npb12MasteryQuickBar");
  if (!barEl || typeof getNpb12MasterySummary !== "function") return;
  const summary = getNpb12MasterySummary();
  barEl.style.display = "block";

  const miniDotsHtml = summary.items.map(it => {
    const bg = it.champ ? "#fef3c7" : (it.played ? "#e0f2fe" : "#f1f5f9");
    const bd = it.champ ? "#f59e0b" : (it.played ? "#38bdf8" : "#cbd5e1");
    const col = it.champ ? "#92400e" : (it.played ? "#0369a1" : "#94a3b8");
    const icon = it.champ ? "👑" : (it.played ? "✓" : "");
    return `<span style="display:inline-flex; align-items:center; gap:3px; padding:2px 6px; border-radius:6px; background:${bg}; border:1px solid ${bd}; border-left:3px solid ${escapeEventModalHtml(it.color || "#334155")}; color:${col}; font-size:11px; font-weight:700;">${icon}${escapeEventModalHtml(it.shortName)}</span>`;
  }).join("");

  barEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-variant-numeric:tabular-nums;">
      <div style="display:flex; align-items:center; flex-wrap:wrap; gap:10px;">
        <b style="font-size:14px; color:#0f172a;">🏟️ NPB12球団制覇</b>
        <span style="font-size:12.5px; color:#0369a1; font-weight:700;">出場：${summary.playedCount} / ${summary.total}球団</span>
        <span style="font-size:12.5px; color:#b45309; font-weight:800;">👑 制覇：${summary.champCount} / ${summary.total}球団</span>
      </div>
      <button type="button" onclick="openRecordsAndDexModal('npb12')" style="background:#1e3a8a; color:#fff; font-size:12px; font-weight:700; padding:5px 12px; margin:0; border-radius:6px;">🏟️ 12球団制覇ボードを見る</button>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:7px;">
      ${miniDotsHtml}
    </div>
  `;
}

function computeArchiveBatterRates(s1) {
  const s = s1 || {};
  const ab = Number(s.ab) || 0;
  const h = Number(s.h) || 0;
  const dbl = Number(s.double) || 0;
  const tpl = Number(s.triple) || 0;
  const hr = Number(s.hr) || 0;
  const bb = Number(s.bb) || 0;
  const hbp = Number(s.hbp) || 0;
  const sf = Number(s.sf) || 0;
  const tb = s.tb !== undefined ? (Number(s.tb) || 0) : (h + dbl + tpl * 2 + hr * 3);
  const pa = ab + bb + hbp + sf;
  const normS = { ...s, ab, h, double: dbl, triple: tpl, hr, bb, hbp, sf, tb };
  const base = typeof calcRates === "function" ? calcRates(normS) : null;
  const fmt3 = (v) => (v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, ""));
  const denom = ab + bb + hbp + sf;
  const obpVal = denom > 0 ? (h + bb + hbp) / denom : 0;
  const slgVal = ab > 0 ? tb / ab : 0;
  return {
    pa,
    avg: (base && base.avg) ? base.avg : (ab > 0 ? fmt3(h / ab) : ".000"),
    obp: (base && base.obp) ? base.obp : fmt3(obpVal),
    slg: (base && base.slg) ? base.slg : fmt3(slgVal),
    ops: (base && base.ops) ? base.ops : fmt3(obpVal + slgVal)
  };
}

function computeArchivePitcherRates(s1) {
  const s = s1 || {};
  const ipOuts = Number(s.ipOuts) || 0;
  const er = Number(s.er) || 0;
  const h = Number(s.h) || 0;
  const bb = Number(s.bb) || 0;
  const so = Number(s.so) || 0;
  const normS = { ...s, ipOuts, er, h, bb, so };
  const base = typeof calcPitcherRates === "function" ? calcPitcherRates(normS) : null;
  const ip = ipOuts / 3;
  const ipStr = typeof formatInnings === "function"
    ? formatInnings(ipOuts)
    : `${Math.floor(ipOuts / 3)}${ipOuts % 3 ? `.${ipOuts % 3}` : ""}`;
  return {
    ipStr,
    era: (base && base.era) ? base.era : (ip > 0 ? ((er * 9) / ip).toFixed(2) : "-.--"),
    whip: (base && base.whip) ? base.whip : (ip > 0 ? (((h + bb) / ip)).toFixed(2) : "-.--"),
    k9: (base && base.k9) ? base.k9 : (ip > 0 ? ((so * 9) / ip).toFixed(2) : "-.--")
  };
}

function ensureArchiveYearlyTableStyles() {
  if (typeof document === "undefined" || !document.head) return;
  if (document.getElementById("archiveYearlyTableEnhancedStyles")) return;
  const style = document.createElement("style");
  style.id = "archiveYearlyTableEnhancedStyles";
  style.textContent = `
    .archive-stats-scroll {
      position: relative;
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
    }
    table.archive-yearly-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 11.5px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      margin: 0;
    }
    table.archive-yearly-table th,
    table.archive-yearly-table td {
      font-variant-numeric: tabular-nums;
      border-right: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
    }
    table.archive-yearly-table th {
      border-right-color: #334155;
      border-bottom-color: #334155;
    }
    table.archive-yearly-table th:last-child,
    table.archive-yearly-table td:last-child {
      border-right: none;
    }
    table.archive-yearly-table th.col-center,
    table.archive-yearly-table td.col-center {
      text-align: center;
    }
    table.archive-yearly-table th.col-sticky {
      position: sticky;
      z-index: 4;
      background-color: #0f172a;
      color: #f8fafc;
      background-clip: padding-box;
    }
    table.archive-yearly-table tbody tr,
    table.archive-yearly-table tbody tr:nth-child(even),
    table.archive-yearly-table tbody tr.is-title-year,
    table.archive-yearly-table tbody tr.is-champ-year,
    table.archive-yearly-table tbody tr.is-title-year.is-champ-year {
      background: transparent;
      box-shadow: none;
    }
    table.archive-yearly-table tbody tr > td,
    table.archive-yearly-table tbody tr > td.col-sticky {
      background-color: #ffffff;
      background-image: none;
    }
    table.archive-yearly-table tbody tr:nth-child(even) > td,
    table.archive-yearly-table tbody tr:nth-child(even) > td.col-sticky {
      background-color: #f8fafc;
    }
    table.archive-yearly-table tbody tr.is-sub-stint-row > td,
    table.archive-yearly-table tbody tr.is-sub-stint-row > td.col-sticky {
      background-color: #fafafa;
    }
    table.archive-yearly-table tbody tr.is-season-total-row > td,
    table.archive-yearly-table tbody tr.is-season-total-row > td.col-sticky {
      background-color: #f1f5f9;
      font-weight: 700;
    }
    table.archive-yearly-table tbody tr:hover > td,
    table.archive-yearly-table tbody tr:hover > td.col-sticky {
      background-color: #eff6ff;
    }
    table.archive-yearly-table tbody tr.is-title-year > td,
    table.archive-yearly-table tbody tr.is-title-year > td.col-sticky {
      background-color: #fefce8;
      border-bottom-color: #fde047;
    }
    table.archive-yearly-table tbody tr.is-title-year:hover > td,
    table.archive-yearly-table tbody tr.is-title-year:hover > td.col-sticky {
      background-color: #fef9c3;
    }
    table.archive-yearly-table tbody tr.is-champ-year > td,
    table.archive-yearly-table tbody tr.is-champ-year > td.col-sticky {
      background-color: #fffbeb;
      border-bottom-color: #fcd34d;
    }
    table.archive-yearly-table tbody tr.is-champ-year:hover > td,
    table.archive-yearly-table tbody tr.is-champ-year:hover > td.col-sticky {
      background-color: #fef3c7;
    }
    table.archive-yearly-table tbody tr.is-series-champ-year > td,
    table.archive-yearly-table tbody tr.is-series-champ-year > td.col-sticky,
    table.archive-yearly-table tbody tr.is-mvp-year > td,
    table.archive-yearly-table tbody tr.is-mvp-year > td.col-sticky,
    table.archive-yearly-table tbody tr.is-title-year.is-champ-year > td,
    table.archive-yearly-table tbody tr.is-title-year.is-champ-year > td.col-sticky {
      background-color: #fef3c7;
      border-bottom-color: #f59e0b;
    }
    table.archive-yearly-table tbody tr.is-series-champ-year:hover > td,
    table.archive-yearly-table tbody tr.is-series-champ-year:hover > td.col-sticky,
    table.archive-yearly-table tbody tr.is-mvp-year:hover > td,
    table.archive-yearly-table tbody tr.is-mvp-year:hover > td.col-sticky,
    table.archive-yearly-table tbody tr.is-title-year.is-champ-year:hover > td,
    table.archive-yearly-table tbody tr.is-title-year.is-champ-year:hover > td.col-sticky {
      background-color: #fde68a;
    }
    table.archive-yearly-table tbody td.col-sticky {
      position: sticky;
      z-index: 2;
      background-clip: padding-box;
    }
    table.archive-yearly-table tbody td.archive-col-year {
      padding-left: 10px;
      font-weight: 800;
      color: #0f172a;
      box-shadow: inset 4px 0 0 var(--archive-lg-color, #1d4ed8);
    }
    table.archive-yearly-table th.col-sticky-last {
      box-shadow: inset -1.5px 0 0 rgba(255, 255, 255, 0.24), 3px 0 6px -2px rgba(15, 23, 42, 0.28);
    }
    table.archive-yearly-table td.col-sticky-last {
      box-shadow: inset -1.5px 0 0 #cbd5e1, 3px 0 6px -2px rgba(15, 23, 42, 0.14);
    }
    table.archive-yearly-table tbody td.archive-col-year.col-sticky-last {
      box-shadow: inset 4px 0 0 var(--archive-lg-color, #1d4ed8), inset -1.5px 0 0 #cbd5e1, 3px 0 6px -2px rgba(15, 23, 42, 0.14);
    }
    table.archive-yearly-table tfoot td {
      background-color: #f1f5f9;
      font-weight: 800;
      color: #0f172a;
      border-top: 1.5px solid #94a3b8;
      border-bottom: none;
    }
    table.archive-yearly-table tfoot td.col-sticky {
      position: sticky;
      z-index: 3;
      background-color: #e2e8f0;
      background-clip: padding-box;
    }
    table.archive-yearly-table tbody tr:nth-child(n) > td.archive-career-high {
      font-weight: 800;
      color: #0369a1;
      background-color: #e0f2fe;
      text-decoration: underline;
      text-decoration-color: rgba(3, 105, 161, 0.4);
      text-underline-offset: 2px;
    }
    table.archive-yearly-table tbody tr.is-title-year:nth-child(n) > td.archive-career-high,
    table.archive-yearly-table tbody tr.is-champ-year:nth-child(n) > td.archive-career-high,
    table.archive-yearly-table tbody tr.is-series-champ-year:nth-child(n) > td.archive-career-high,
    table.archive-yearly-table tbody tr.is-mvp-year:nth-child(n) > td.archive-career-high {
      background-color: #fde68a;
      color: #9a3412;
      text-decoration-color: rgba(154, 52, 18, 0.45);
    }
    table.archive-yearly-table tbody tr:nth-child(n) > td.archive-career-high.archive-sal-cell {
      color: #b45309;
      background-color: #fef3c7;
      text-decoration-color: rgba(180, 83, 9, 0.45);
    }
    .archive-lg-pill {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      line-height: 1.25;
      padding: 1px 5px;
      border-radius: 4px;
      margin-right: 4px;
      vertical-align: middle;
      letter-spacing: 0.02em;
    }
    .archive-team-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 2px;
      margin-right: 4px;
      vertical-align: middle;
    }
    .archive-year-badge.is-champ-gold {
      background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
      color: #92400e;
      border: 1px solid #d97706;
    }
    .archive-year-badge.is-mvp {
      background: linear-gradient(135deg, #b45309 0%, #dc2626 100%);
      color: #ffffff;
      border: 1px solid #92400e;
    }
    .archive-award-icon {
      display: inline-block;
      margin-left: 3px;
      font-size: 10.5px;
      line-height: 1;
      vertical-align: middle;
    }
  `;
  document.head.appendChild(style);
}

function resolveArchiveRowStageMeta(row) {
  const r = row || {};
  const tm = String(r.tm || "");
  const lgRaw = String(r.lg || "").trim();

  let teamColor = "#475569";
  if (r.tk && typeof getTeamInfo === "function") {
    const tInfo = getTeamInfo(r.tk);
    if (tInfo && tInfo.bg && tInfo.name !== "不明") teamColor = tInfo.bg;
  }
  const teamPools = [
    typeof teamsData !== "undefined" ? teamsData : null,
    typeof mlbTeamsData !== "undefined" ? mlbTeamsData : null,
    typeof kboTeamsData !== "undefined" ? kboTeamsData : null,
    typeof cpblTeamsData !== "undefined" ? cpblTeamsData : null,
    typeof indieTeamsData !== "undefined" ? indieTeamsData : null,
    typeof NPB_FARM_EXP_TEAMS !== "undefined" ? NPB_FARM_EXP_TEAMS : null
  ];
  if (teamColor === "#475569" && tm) {
    for (let i = 0; i < teamPools.length; i++) {
      const pool = teamPools[i];
      if (!pool) continue;
      const hit = Object.values(pool).find(t => t && t.name === tm);
      if (hit && hit.bg) {
        teamColor = hit.bg;
        break;
      }
    }
  }

  if (r.tot) {
    return {
      leagueKey: lgRaw || "TOTAL",
      label: "計",
      barColor: "#475569",
      pillBg: "#e2e8f0",
      pillColor: "#334155",
      pillBorder: "#cbd5e1",
      teamColor
    };
  }

  if (tm.includes("兵役") || tm.includes("尚武") || tm.includes("一般現役兵")) {
    return {
      leagueKey: "MILITARY",
      label: "兵役",
      barColor: "#64748b",
      pillBg: "#f1f5f9",
      pillColor: "#475569",
      pillBorder: "#cbd5e1",
      teamColor
    };
  }
  if (/大学|Uリーグ|UBL|サイバー大|中堅大|一般大|NCAA|JUCO/.test(tm)) {
    return {
      leagueKey: "COLLEGE",
      label: "大学",
      barColor: "#7c3aed",
      pillBg: "#ede9fe",
      pillColor: "#5b21b6",
      pillBorder: "#c4b5fd",
      teamColor: teamColor === "#475569" ? "#7c3aed" : teamColor
    };
  }
  if (/高校|高卒/.test(tm)) {
    return {
      leagueKey: "HIGHSCHOOL",
      label: "高校",
      barColor: "#16a34a",
      pillBg: "#dcfce7",
      pillColor: "#166534",
      pillBorder: "#86efac",
      teamColor: teamColor === "#475569" ? "#16a34a" : teamColor
    };
  }
  if (/社会人|成棒|城市隊|合作金庫|台湾電力/.test(tm)) {
    return {
      leagueKey: "CORPORATE",
      label: "社会人",
      barColor: "#0d9488",
      pillBg: "#ccfbf1",
      pillColor: "#115e59",
      pillBorder: "#5eead4",
      teamColor: teamColor === "#475569" ? "#0d9488" : teamColor
    };
  }
  if (/無所属|浪人|リハビリ|自主トレ|練習生/.test(tm)) {
    return {
      leagueKey: "UNATTACHED",
      label: "無所属",
      barColor: "#64748b",
      pillBg: "#f1f5f9",
      pillColor: "#475569",
      pillBorder: "#cbd5e1",
      teamColor
    };
  }
  if (/独立|BCリーグ|四国IL|九州アジア|フロンティア|アトランティック|パイオニア|アメリカン・アソシエーション|メキシカン/.test(tm) || lgRaw === "US_INDIE") {
    return {
      leagueKey: "JP_INDIE",
      label: "独立L",
      barColor: "#d97706",
      pillBg: "#fef3c7",
      pillColor: "#92400e",
      pillBorder: "#fcd34d",
      teamColor: teamColor === "#475569" ? "#d97706" : teamColor
    };
  }

  let leagueKey = lgRaw;
  if (!leagueKey) {
    if (tm === "MLB" || (typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m && m.name === tm))) {
      leagueKey = "MLB";
    } else if (typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(k => k && k.name === tm)) {
      leagueKey = "KBO";
    } else if (typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(c => c && c.name === tm)) {
      leagueKey = "CPBL";
    } else if (typeof indieTeamsData !== "undefined" && indieTeamsData && Object.values(indieTeamsData).some(ind => ind && ind.name === tm)) {
      leagueKey = "JP_INDIE";
    } else if (typeof NPB_FARM_EXP_TEAMS !== "undefined" && NPB_FARM_EXP_TEAMS && Object.values(NPB_FARM_EXP_TEAMS).some(f => f && f.name === tm)) {
      leagueKey = "NPB_FARM_EXP";
    } else {
      leagueKey = "NPB";
    }
  }

  if (leagueKey === "MLB") {
    return {
      leagueKey,
      label: "MLB",
      barColor: r.tot ? "#475569" : "#dc2626",
      pillBg: "#1e3a8a",
      pillColor: "#ffffff",
      pillBorder: "#1e3a8a",
      teamColor
    };
  }
  if (leagueKey === "KBO") {
    return {
      leagueKey,
      label: "KBO",
      barColor: r.tot ? "#475569" : "#059669",
      pillBg: "#d1fae5",
      pillColor: "#065f46",
      pillBorder: "#6ee7b7",
      teamColor
    };
  }
  if (leagueKey === "CPBL") {
    return {
      leagueKey,
      label: "CPBL",
      barColor: r.tot ? "#475569" : "#ea580c",
      pillBg: "#ffedd5",
      pillColor: "#9a3412",
      pillBorder: "#fdba74",
      teamColor
    };
  }
  if (leagueKey === "JP_INDIE" || leagueKey === "INDIE") {
    return {
      leagueKey: "JP_INDIE",
      label: "独立L",
      barColor: r.tot ? "#475569" : "#d97706",
      pillBg: "#fef3c7",
      pillColor: "#92400e",
      pillBorder: "#fcd34d",
      teamColor
    };
  }
  if (leagueKey === "NPB_FARM_EXP") {
    return {
      leagueKey,
      label: "NPB2軍",
      barColor: r.tot ? "#475569" : "#0284c7",
      pillBg: "#e0f2fe",
      pillColor: "#0369a1",
      pillBorder: "#7dd3fc",
      teamColor
    };
  }
  return {
    leagueKey: "NPB",
    label: r.tot ? "計" : "NPB",
    barColor: r.tot ? "#475569" : "#1d4ed8",
    pillBg: r.tot ? "#e2e8f0" : "#dbeafe",
    pillColor: r.tot ? "#334155" : "#1e40af",
    pillBorder: r.tot ? "#cbd5e1" : "#93c5fd",
    teamColor
  };
}

function computeArchiveCareerHighRowFlags(rows, isPitcher) {
  const flagsByIndex = rows.map(() => new Set());
  if (!Array.isArray(rows) || rows.length < 2) return flagsByIndex;

  const yearsWithTot = new Set(rows.filter(r => r && r.tot && r.y).map(r => r.y));
  const compIndices = [];
  const firstTeamCompIndices = [];
  rows.forEach((r, idx) => {
    if (!r) return;
    if (r.y && yearsWithTot.has(r.y) && !r.tot) return;
    compIndices.push(idx);
    const s1 = r.s1 || {};
    if ((s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0) {
      firstTeamCompIndices.push(idx);
    }
  });

  const markBest = (indices, getter, mode = "max") => {
    const valid = [];
    indices.forEach(idx => {
      const v = getter(rows[idx]);
      if (typeof v !== "number" || !Number.isFinite(v)) return;
      if (mode === "min") {
        if (v < 0) return;
      } else {
        if (v <= 0) return;
      }
      valid.push({ idx, v });
    });
    if (valid.length === 0) return;
    const best = valid.reduce((acc, it) => (mode === "min" ? Math.min(acc, it.v) : Math.max(acc, it.v)), valid[0].v);
    valid.forEach(it => {
      if (Math.abs(it.v - best) < 1e-9) {
        flagsByIndex[it.idx].add(getter._key);
      }
    });
  };
  const withKey = (key, fn) => {
    fn._key = key;
    return fn;
  };

  const salValidCount = compIndices.filter(idx => !rows[idx].mc && typeof rows[idx].sal === "number" && rows[idx].sal > 0).length;
  if (salValidCount >= 2) {
    markBest(compIndices, withKey("sal", r => (!r.mc && typeof r.sal === "number") ? r.sal : null), "max");
  }

  if (firstTeamCompIndices.length < 2) return flagsByIndex;

  markBest(firstTeamCompIndices, withKey("war", r => typeof r.war === "number" ? r.war : null), "max");

  if (!isPitcher) {
    markBest(firstTeamCompIndices, withKey("g", r => Number((r.s1 || {}).g || 0)), "max");
    markBest(firstTeamCompIndices, withKey("h", r => Number((r.s1 || {}).h || 0)), "max");
    markBest(firstTeamCompIndices, withKey("hr", r => Number((r.s1 || {}).hr || 0)), "max");
    markBest(firstTeamCompIndices, withKey("rbi", r => Number((r.s1 || {}).rbi || 0)), "max");
    markBest(firstTeamCompIndices, withKey("sb", r => Number((r.s1 || {}).sb || 0)), "max");

    const hasRegularAB = firstTeamCompIndices.some(idx => Number((rows[idx].s1 || {}).ab || 0) >= 100);
    const minAb = hasRegularAB ? 100 : 30;
    const rateIndices = firstTeamCompIndices.filter(idx => Number((rows[idx].s1 || {}).ab || 0) >= minAb);
    if (rateIndices.length >= 2) {
      markBest(rateIndices, withKey("avg", r => parseFloat(computeArchiveBatterRates(r.s1).avg)), "max");
      markBest(rateIndices, withKey("ops", r => parseFloat(computeArchiveBatterRates(r.s1).ops)), "max");
    }
  } else {
    markBest(firstTeamCompIndices, withKey("g", r => Number((r.s1 || {}).g || 0)), "max");
    markBest(firstTeamCompIndices, withKey("w", r => Number((r.s1 || {}).w || 0)), "max");
    markBest(firstTeamCompIndices, withKey("hld", r => Number((r.s1 || {}).hld || 0)), "max");
    markBest(firstTeamCompIndices, withKey("sv", r => Number((r.s1 || {}).sv || 0)), "max");
    markBest(firstTeamCompIndices, withKey("ipOuts", r => Number((r.s1 || {}).ipOuts || 0)), "max");
    markBest(firstTeamCompIndices, withKey("so", r => Number((r.s1 || {}).so || 0)), "max");

    const hasQualIp = firstTeamCompIndices.some(idx => Number((rows[idx].s1 || {}).ipOuts || 0) >= 90);
    const minIpOuts = hasQualIp ? 90 : 30;
    const rateIndices = firstTeamCompIndices.filter(idx => Number((rows[idx].s1 || {}).ipOuts || 0) >= minIpOuts);
    if (rateIndices.length >= 2) {
      markBest(rateIndices, withKey("era", r => parseFloat(computeArchivePitcherRates(r.s1).era)), "min");
      markBest(rateIndices, withKey("whip", r => parseFloat(computeArchivePitcherRates(r.s1).whip)), "min");
    }
  }

  return flagsByIndex;
}

function syncArchiveYearlyTableSticky(table) {
  if (!table || !table.tHead || !table.tHead.rows || table.tHead.rows.length === 0) return;
  if (table.offsetParent === null) return;
  const headRow = table.tHead.rows[0];
  if (!headRow || !headRow.cells || headRow.cells.length < 3) return;

  const isMobile = typeof isMobileUiEffective === "function"
    ? isMobileUiEffective()
    : (typeof document !== "undefined" && document.body && document.body.classList.contains("mobile-ui"));
  const scrollWrap = typeof table.closest === "function" ? table.closest(".archive-stats-scroll") : null;
  const wrapWidth = scrollWrap ? scrollWrap.clientWidth : 0;

  let stickyCount = (isMobile || (wrapWidth > 0 && wrapWidth < 520)) ? 1 : 3;
  const widths = [];
  for (let i = 0; i < stickyCount && i < headRow.cells.length; i++) {
    const w = headRow.cells[i].getBoundingClientRect().width;
    if (!Number.isFinite(w) || w <= 0) return;
    widths.push(w);
  }
  if (stickyCount === 3 && wrapWidth > 0) {
    const sumW = widths.reduce((a, b) => a + b, 0);
    if (sumW > wrapWidth * 0.58) {
      stickyCount = 1;
      widths.length = 1;
    }
  }

  const leftOffsets = [];
  let acc = 0;
  for (let i = 0; i < stickyCount; i++) {
    leftOffsets.push(acc);
    acc += widths[i];
  }

  const applyToRow = (row) => {
    if (!row || !row.cells) return;
    for (let i = 0; i < row.cells.length; i++) {
      const cell = row.cells[i];
      if (!cell || (cell.colSpan || 1) > 1) continue;
      cell.classList.remove("col-sticky", "col-sticky-last");
      if (i < stickyCount) {
        cell.classList.add("col-sticky");
        if (i === stickyCount - 1) cell.classList.add("col-sticky-last");
        cell.style.left = `${leftOffsets[i]}px`;
      } else {
        cell.style.left = "";
      }
    }
  };

  Array.from(table.tHead.rows || []).forEach(applyToRow);
  Array.from(table.tBodies || []).forEach(tb => Array.from(tb.rows || []).forEach(applyToRow));
  if (table.tFoot) {
    Array.from(table.tFoot.rows || []).forEach(applyToRow);
  }
}

function syncAllArchiveYearlyTablesSticky(rootEl = document) {
  const scope = rootEl || document;
  if (!scope || typeof scope.querySelectorAll !== "function") return;
  scope.querySelectorAll("table.archive-yearly-table").forEach(tbl => syncArchiveYearlyTableSticky(tbl));
}

function renderArchiveDetailPanelHtml(item, d) {
  ensureArchiveYearlyTableStyles();
  const resolved = typeof resolveArchiveEntryDetails === "function"
    ? resolveArchiveEntryDetails(item)
    : {
      isPitcher: Boolean(item.isPitcher),
      hasYearlyStats: false,
      seasonHistory: [],
      normalMilestones: [],
      rareMilestones: [],
      challengeTitles: [],
      titleSummary: [],
      teamTrail: Array.isArray(item.teamNames) ? item.teamNames : [],
      startPathLabel: item.backgroundHistory || "情報なし",
      retiredNumbers: [],
      highlightLines: [],
      careerOneLiner: item.statsSummaryText || ""
    };

  // 1. キャリア概要＆ハイライト
  const handParts = [];
  if (item.throws && item.bats) handParts.push(`${item.throws}投${item.bats}打`);
  else if (item.throws) handParts.push(`${item.throws}投`);
  if (item.pitchForm) handParts.push(item.pitchForm);
  if (item.type) handParts.push(item.type);
  const profileText = handParts.length > 0 ? handParts.join(" / ") : (d.isPitcher ? "投手" : "野手");

  const warParts = [];
  if (item.careerWAR != null) warParts.push(`通算WAR ${Number(item.careerWAR).toFixed(1)}`);
  if (item.jaws != null) warParts.push(`JAWS ${Number(item.jaws).toFixed(1)}`);
  const warLgMap = item.careerWarByLeague && typeof item.careerWarByLeague === "object" ? item.careerWarByLeague : null;
  if (warLgMap) {
    const lgBreakdown = ["NPB", "MLB", "KBO", "CPBL"]
      .filter(lg => typeof warLgMap[lg] === "number" && warLgMap[lg] !== 0)
      .map(lg => `${lg} ${warLgMap[lg].toFixed(1)}`);
    if (lgBreakdown.length > 1) {
      warParts.push(`(${lgBreakdown.join(" / ")})`);
    }
  }
  const evalSummaryText = [
    item.legacyGrade ? `評価${item.legacyGrade}` : "",
    item.rankTitle || "",
    warParts.join("・")
  ].filter(Boolean).join(" ｜ ") || "-";

  const teamTrailHtml = resolved.teamTrail.length > 0
    ? escapeEventModalHtml(resolved.teamTrail.join(" → "))
    : "球団履歴なし";

  const hlListHtml = resolved.highlightLines.length > 0
    ? `<ul class="archive-highlight-list">${resolved.highlightLines.map(line => `<li>${escapeEventModalHtml(line)}</li>`).join("")}</ul>`
    : `<div style="font-size:11.5px; color:#64748b;">詳細なハイライト履歴は記録されていません。</div>`;

  const verInfo = getArchiveVersionInfo(item);
  const overviewHtml = `
    <div class="archive-detail-box">
      <div class="archive-detail-heading">
        <span>📌 キャリア概要＆ハイライト</span>
        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:5px;">
          ${item.secondCareer ? `<span style="font-size:11px; font-weight:700; color:#475569; background:#ffffff; border:1px solid #cbd5e1; border-radius:999px; padding:2px 8px;">🎤 引退後: ${escapeEventModalHtml(item.secondCareer)}</span>` : ""}
          <span class="archive-badge-version${verInfo.isLegacy ? " is-legacy" : ""}" title="${escapeEventModalHtml(verInfo.detailText)}">Ver: ${escapeEventModalHtml(verInfo.detailText)}</span>
        </div>
      </div>
      <div style="background:#eff6ff; border-left:3.5px solid #2563eb; border-radius:5px; padding:6px 9px; margin-bottom:8px; font-size:12px; font-weight:700; color:#1e3a8a;">
        ✨ ${escapeEventModalHtml(resolved.careerOneLiner)}
      </div>
      <div class="archive-overview-grid">
        <div class="archive-overview-item">
          <div class="archive-overview-label">🚪 スタート経路</div>
          <div class="archive-overview-val">${escapeEventModalHtml(resolved.startPathLabel)}</div>
        </div>
        <div class="archive-overview-item">
          <div class="archive-overview-label">🏟️ 在籍球団推移</div>
          <div class="archive-overview-val">${teamTrailHtml}</div>
        </div>
        <div class="archive-overview-item">
          <div class="archive-overview-label">💴 生涯獲得年俸</div>
          <div class="archive-overview-val"><span class="money-text">${formatMoney(item.totalSalary || 0)}円</span></div>
        </div>
        <div class="archive-overview-item">
          <div class="archive-overview-label">⚾ 特性・評価 / 指標</div>
          <div class="archive-overview-val">${escapeEventModalHtml(profileText)}<br><span style="font-size:11px; color:#334155;">${escapeEventModalHtml(evalSummaryText)}</span></div>
        </div>
      </div>
      <div style="margin-top:8px;">
        <div style="font-size:11px; font-weight:800; color:#475569;">📜 主なキャリアハイライト</div>
        ${hlListHtml}
      </div>
    </div>
  `;

  // 2. 獲得称号一覧（レア称号・縛り称号・通常称号）
  const milestoneGroupsHtml = [];
  if (resolved.rareMilestones.length > 0) {
    milestoneGroupsHtml.push(`
      <div class="archive-milestone-group">
        <div class="archive-milestone-group-label" style="color:#92400e;">🌟 レア称号（${resolved.rareMilestones.length}件）</div>
        <div class="archive-milestone-grid">
          ${resolved.rareMilestones.map(m => {
            const isMythic = m.tier === "mythic";
            const tierCls = isMythic ? "tier-mythic" : "tier-rare";
            const tierTag = isMythic
              ? `<span style="font-size:9.5px; font-weight:800; background:#7c2d12; color:#fef3c7; padding:1px 5px; border-radius:4px; margin-left:4px;">MYTHIC</span>`
              : `<span style="font-size:9.5px; font-weight:800; background:#b45309; color:#ffffff; padding:1px 5px; border-radius:4px; margin-left:4px;">RARE</span>`;
            return `
              <div class="archive-milestone-item ${tierCls}">
                <div class="archive-milestone-name">${escapeEventModalHtml(m.icon || "🌟")} ${escapeEventModalHtml(m.name)}${tierTag}</div>
                <div class="archive-milestone-desc">${escapeEventModalHtml(m.desc || "")}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `);
  }
  if (resolved.challengeTitles.length > 0) {
    milestoneGroupsHtml.push(`
      <div class="archive-milestone-group">
        <div class="archive-milestone-group-label" style="color:#065f46;">🔒 縛り称号（${resolved.challengeTitles.length}件）</div>
        <div class="archive-milestone-grid">
          ${resolved.challengeTitles.map(c => `
            <div class="archive-milestone-item tier-challenge">
              <div class="archive-milestone-name">${escapeEventModalHtml(c.badge || "🔒")} ${escapeEventModalHtml(c.title)}</div>
              <div class="archive-milestone-desc">${escapeEventModalHtml(c.desc || "")}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `);
  }
  if (resolved.normalMilestones.length > 0) {
    milestoneGroupsHtml.push(`
      <div class="archive-milestone-group">
        <div class="archive-milestone-group-label" style="color:#334155;">🎖️ 通常称号（${resolved.normalMilestones.length}件）</div>
        <div class="archive-milestone-grid">
          ${resolved.normalMilestones.map(m => `
            <div class="archive-milestone-item tier-normal">
              <div class="archive-milestone-name">${escapeEventModalHtml(m.icon || "🎖️")} ${escapeEventModalHtml(m.name)}</div>
              <div class="archive-milestone-desc">${escapeEventModalHtml(m.desc || "")}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `);
  }
  const totalMilestonesAll = resolved.rareMilestones.length + resolved.challengeTitles.length + resolved.normalMilestones.length;
  const milestonesSectionHtml = `
    <div class="archive-detail-box">
      <div class="archive-detail-heading">
        <span>🏅 獲得称号一覧（計 ${totalMilestonesAll}件）</span>
        <span style="font-size:11px; font-weight:700; color:#475569; font-variant-numeric:tabular-nums;">🌟 レア ${resolved.rareMilestones.length} / 🔒 縛り ${resolved.challengeTitles.length} / 🎖️ 通常 ${resolved.normalMilestones.length}</span>
      </div>
      ${milestoneGroupsHtml.length > 0 ? milestoneGroupsHtml.join("") : `<div style="font-size:11.5px; color:#64748b;">獲得した称号はありません。</div>`}
    </div>
  `;

  // 3. 主なタイトル・優勝・主要実績
  const champChips = [];
  if ((item.japanChampions || 0) > 0) champChips.push(`🇯🇵 日本一 ${item.japanChampions}回`);
  if ((item.wsChampions || 0) > 0) champChips.push(`💍 WS制覇 ${item.wsChampions}回`);
  if ((item.kboChampions || 0) > 0) champChips.push(`🇰🇷 韓国S制覇 ${item.kboChampions}回`);
  if ((item.cpblChampions || 0) > 0) champChips.push(`🇹🇼 台湾S制覇 ${item.cpblChampions}回`);
  if ((item.leagueChampions || 0) > 0) champChips.push(`🏆 リーグ優勝 ${item.leagueChampions}回`);
  if (champChips.length === 0 && item.champSummaryText) champChips.push(item.champSummaryText);

  const honorChips = [];
  if (item.meikyukai) honorChips.push(`<span class="title-badge" style="background:#b45309; font-size:11px;">👑 名球会</span>`);
  if (item.npbHof) honorChips.push(`<span class="title-badge" style="background:#92400e; font-size:11px;">🏛️ NPB野球殿堂</span>`);
  if (item.mlbHof) honorChips.push(`<span class="title-badge" style="background:#1e3a8a; font-size:11px;">🏛️ MLBアメリカ野球殿堂</span>`);
  if (honorChips.length === 0 && item.hasHof) honorChips.push(`<span class="title-badge" style="background:#b45309; font-size:11px;">🏛️ 殿堂入り</span>`);
  resolved.retiredNumbers.forEach(rn => {
    const numTxt = rn.uniformNumber !== undefined ? ` #${rn.uniformNumber}` : "";
    honorChips.push(`<span class="title-badge" style="background:#0f766e; font-size:11px;">🎗️ 永久欠番(${escapeEventModalHtml(rn.teamName)}${escapeEventModalHtml(numTxt)})</span>`);
  });

  const titleBadgesHtml = resolved.titleSummary.length > 0
    ? resolved.titleSummary.map(t => {
      const cntTxt = t.count > 1 ? ` ×${t.count}` : "";
      return `<span class="title-badge ${escapeEventModalHtml(t.class || "t-awd")}" style="font-size:11px; margin:2px 4px 2px 0;">👑 ${escapeEventModalHtml(t.name)}${cntTxt}</span>`;
    }).join("")
    : ((item.titlesCount || 0) > 0
      ? `<span style="font-size:11.5px; color:#334155; font-weight:700;">👑 個人タイトル・表彰 通算 ${item.titlesCount}回（※内訳は詳細保存前のデータです）</span>`
      : `<span style="font-size:11.5px; color:#64748b;">獲得タイトルなし</span>`);

  const psNotableYears = resolved.seasonHistory
    .filter(r => r && r.ps && !r.mc)
    .map(r => `${r.y}年 ${r.ps}`);

  const achievementsSectionHtml = `
    <div class="archive-detail-box">
      <div class="archive-detail-heading">
        <span>🏆 主なタイトル・優勝・主要実績</span>
        ${(item.games || 0) > 0 ? `<span style="font-size:11px; font-weight:700; color:#475569; font-variant-numeric:tabular-nums;">1軍通算 ${item.games.toLocaleString()}試合</span>` : ""}
      </div>
      <div style="display:flex; flex-direction:column; gap:6px; font-size:12px;">
        <div>
          <span style="font-size:11px; font-weight:800; color:#475569; margin-right:6px;">👑 獲得タイトル:</span>
          ${titleBadgesHtml}
        </div>
        <div>
          <span style="font-size:11px; font-weight:800; color:#475569; margin-right:6px;">🚩 優勝・シリーズ制覇:</span>
          ${champChips.length > 0
            ? champChips.map(ch => `<span class="archive-year-badge is-champ-gold" style="font-size:11px; padding:2px 7px;">${escapeEventModalHtml(ch)}</span>`).join("")
            : `<span style="font-size:11.5px; color:#64748b;">記録なし</span>`}
        </div>
        ${psNotableYears.length > 0 ? `
          <div style="font-size:11.5px; color:#334155; font-variant-numeric:tabular-nums;">
            <span style="font-size:11px; font-weight:800; color:#475569; margin-right:6px;">🔥 ポストシーズン戦績:</span>
            ${escapeEventModalHtml(psNotableYears.join(" ／ "))}
          </div>
        ` : ""}
        ${honorChips.length > 0 ? `
          <div>
            <span style="font-size:11px; font-weight:800; color:#475569; margin-right:6px;">🏛️ 栄誉・節目:</span>
            ${honorChips.join(" ")}
          </div>
        ` : ""}
      </div>
    </div>
  `;

  // 4. 年度別成績テーブル
  let yearlyTableHtml = "";
  if (!resolved.hasYearlyStats) {
    yearlyTableHtml = `
      <div style="background:#ffffff; border:1px dashed #cbd5e1; border-radius:7px; padding:10px 12px; font-size:12px; color:#475569;">
        <div style="font-weight:700; color:#334155; margin-bottom:4px;">📅 年度別成績データ未保存（過去バージョンのアーカイブ）</div>
        <div>この選手は年度別履歴保存対応前のアーカイブデータです。通算成績サマリー: <b style="color:#0f172a; font-variant-numeric:tabular-nums;">${escapeEventModalHtml(item.statsSummaryText || "-")}</b></div>
      </div>
    `;
  } else {
    const rows = resolved.seasonHistory.filter(Boolean);
    const yearsWithNonTot = new Set(rows.filter(r => !r.tot && r.y).map(r => r.y));
    const careerHighFlags = computeArchiveCareerHighRowFlags(rows, d.isPitcher);
    const sumStats = {
      g: 0, gs: 0, gCloser: 0, gSetup: 0, gMiddle: 0, gMopup: 0,
      ab: 0, h: 0, double: 0, triple: 0, hr: 0, rbi: 0, bb: 0, hbp: 0, sf: 0, sb: 0, so: 0, tb: 0,
      w: 0, l: 0, hld: 0, sv: 0, cg: 0, sho: 0, ipOuts: 0, er: 0
    };
    const sumPosMap = (!d.isPitcher && typeof getBatterPosGamesMap === "function")
      ? { C: 0, "1B": 0, "2B": 0, "3B": 0, SS: 0, OF: 0, DH: 0, PH: 0 }
      : null;
    const sumPitRoleMap = (d.isPitcher && typeof getPitcherRoleGamesMap === "function")
      ? { SP: 0, CLOSER: 0, SETUP: 0, MIDDLE: 0, MOPUP: 0, RELIEF: 0 }
      : null;
    let warSum = 0;
    let hasWarAny = false;
    const fmtMoneySafe = (v) => (typeof formatMoney === "function" ? formatMoney(v) : `${Number(v || 0).toLocaleString()}万`);

    const bodyRowsHtml = rows.map((row, idx) => {
      const s1 = row.s1 || {};
      const hasFirstTeam = (s1.g || 0) > 0 || (s1.ab || 0) > 0 || (s1.ipOuts || 0) > 0;
      const includeInSum = !(row.tot && yearsWithNonTot.has(row.y));
      if (includeInSum) {
        Object.keys(sumStats).forEach(k => {
          if (typeof s1[k] === "number") sumStats[k] += s1[k];
        });
        if (sumPosMap && (s1.g || 0) > 0 && typeof mergeBatterPosGamesMaps === "function") {
          mergeBatterPosGamesMaps(sumPosMap, getBatterPosGamesMap(s1, "", row.pos || item.posName || ""));
        }
        if (sumPitRoleMap && (s1.g || 0) > 0 && typeof mergePitcherRoleGamesMaps === "function") {
          mergePitcherRoleGamesMaps(sumPitRoleMap, getPitcherRoleGamesMap(s1, row.pos || item.posName || ""));
        }
        if (typeof row.war === "number" && Number.isFinite(row.war)) {
          warSum += row.war;
          hasWarAny = true;
        }
      }

      const hiSet = careerHighFlags[idx] || new Set();
      const hiAttr = (key, extraCls = "") => {
        const isHi = hiSet.has(key);
        const cls = [isHi ? "archive-career-high" : "", extraCls].filter(Boolean).join(" ");
        const clsAttr = cls ? ` class="${cls}"` : "";
        const ttlAttr = isHi ? ` title="自己最高記録（キャリアハイ）"` : "";
        return `${clsAttr}${ttlAttr}`;
      };

      const rowTitles = (Array.isArray(row.t) ? row.t : []).filter(t => {
        if (!t) return false;
        const tn = typeof t === "string" ? t : (t.n || t.name || "");
        return tn && !tn.startsWith("兵役完了");
      });
      const seasonAwardTitles = rowTitles.filter(t => {
        const tn = typeof t === "string" ? t : (t.n || t.name || "");
        return !/^月間MVP/.test(tn);
      });
      const isMvpYear = seasonAwardTitles.some(t => {
        const tn = typeof t === "string" ? t : (t.n || t.name || "");
        const tc = typeof t === "object" ? (t.c || t.class || "") : "";
        return tc === "t-mvp" || /MVP|沢村賞|サイ・ヤング/i.test(tn);
      });
      const hasTitleYear = seasonAwardTitles.length > 0;

      const psText = String(row.ps || "");
      const isSeriesChamp = Boolean(row.wc) || /日本一|WS制覇|ワールドシリーズ制覇|韓国S制覇|台湾S制覇/.test(psText);
      const isLeagueChamp = row.rk === 1 || /優勝|CS突破|地区優勝/.test(psText);
      const isChamp = isSeriesChamp || isLeagueChamp;

      const trClasses = [
        hasTitleYear ? "is-title-year" : "",
        isChamp ? "is-champ-year" : "",
        isSeriesChamp ? "is-series-champ-year" : "",
        isMvpYear ? "is-mvp-year" : "",
        row.tot ? "is-season-total-row" : "",
        row.mc ? "is-sub-stint-row" : ""
      ].filter(Boolean).join(" ");

      const stageMeta = resolveArchiveRowStageMeta(row);
      const awardIcon = isMvpYear
        ? `<span class="archive-award-icon" title="MVP・最高栄誉獲得年">👑</span>`
        : (hasTitleYear
          ? `<span class="archive-award-icon" title="個人タイトル・表彰獲得年">🏅</span>`
          : (isSeriesChamp ? `<span class="archive-award-icon" title="シリーズ制覇年">🏆</span>` : ""));

      const yearMain = row.mc
        ? `<span style="color:#64748b;">〃</span>`
        : `${row.y || "-"}`;
      const yearExtras = [];
      if (row.tot) {
        yearExtras.push(`<span class="archive-year-badge is-champ">計</span>`);
      } else if (row.st) {
        yearExtras.push(`<span class="archive-year-badge is-farm">${escapeEventModalHtml(row.st)}</span>`);
      }
      const yearHtml = `${yearMain}${awardIcon}${yearExtras.length > 0 ? ` ${yearExtras.join("")}` : ""}`;

      const teamText = row.tm || "-";
      const lgPillHtml = `<span class="archive-lg-pill" style="background:${stageMeta.pillBg}; color:${stageMeta.pillColor}; border:1px solid ${stageMeta.pillBorder};">${escapeEventModalHtml(stageMeta.label)}</span>`;
      const teamDotHtml = !row.tot
        ? `<span class="archive-team-dot" style="background:${escapeEventModalHtml(stageMeta.teamColor)};"></span>`
        : "";
      const prefixArrow = row.mc ? `<span style="color:#64748b; margin-right:2px;">↳</span>` : "";
      const csBadgeArch = renderContractStatusBadgeHtml(row, Boolean(row.tot));
      const teamCellHtml = `${prefixArrow}${lgPillHtml}${teamDotHtml}${escapeEventModalHtml(teamText)}${csBadgeArch}`;

      const salText = row.mc ? "—" : (row.sal > 0 ? `${fmtMoneySafe(row.sal)}円` : "-");
      const warText = typeof row.war === "number" && Number.isFinite(row.war) ? row.war.toFixed(1) : "-";

      const achParts = [];
      if (row.rk && !psText.includes(`${row.rk}位`)) {
        const rkBadge = row.rk === 1
          ? `<span class="archive-year-badge is-champ-gold">🥇1位</span>`
          : `<span style="font-size:10.5px; color:#64748b; margin-right:3px;">(${row.rk}位)</span>`;
        achParts.push(rkBadge);
      }
      if (psText) {
        const psCls = isSeriesChamp ? "is-champ-gold" : (isChamp ? "is-champ" : "is-farm");
        achParts.push(`<span class="archive-year-badge ${psCls}">${escapeEventModalHtml(psText)}</span>`);
      } else if (row.wc) {
        const wcLabel = (row.rk && row.rk >= 2)
          ? (row.lg === "MLB" ? "💍 WS制覇" : (row.lg === "NPB" ? "🇯🇵 日本一" : "🏆 シリーズ制覇"))
          : "🏆 優勝";
        achParts.push(`<span class="archive-year-badge is-champ-gold">${wcLabel}</span>`);
      }
      if (!hasFirstTeam && row.s2 && (row.s2.g || 0) > 0) {
        const fInfo = !d.isPitcher
          ? `2軍 ${row.s2.g || 0}試 打率${computeArchiveBatterRates(row.s2).avg} ${row.s2.hr || 0}本`
          : `2軍 ${row.s2.g || 0}登 ${row.s2.w || 0}勝${row.s2.l || 0}敗 防${computeArchivePitcherRates(row.s2).era}`;
        achParts.push(`<span class="archive-year-badge is-farm">${escapeEventModalHtml(fInfo)}</span>`);
      }
      if (d.isPitcher && hasFirstTeam) {
        if ((s1.perfectGames || 0) > 0) {
          achParts.push(`<span class="archive-year-badge is-champ-gold">✨ 完全試合${s1.perfectGames > 1 ? `×${s1.perfectGames}` : ""}</span>`);
        } else if ((s1.noHitters || 0) > 0) {
          achParts.push(`<span class="archive-year-badge is-title">🔥 ノーノー${s1.noHitters > 1 ? `×${s1.noHitters}` : ""}</span>`);
        }
      }
      rowTitles.forEach(t => {
        const tn = typeof t === "string" ? t : (t.n || t.name || "");
        const tc = (typeof t === "object" && (t.c || t.class)) ? (t.c || t.class) : "t-awd";
        achParts.push(`<span class="title-badge ${escapeEventModalHtml(tc)}" style="font-size:10px; padding:1px 5px; margin:0 2px 0 0;">👑 ${escapeEventModalHtml(tn)}</span>`);
      });
      const achHtml = achParts.length > 0 ? achParts.join("") : "-";

      if (!d.isPitcher) {
        const br = hasFirstTeam ? computeArchiveBatterRates(s1) : null;
        const posText = row.pos || item.posName || "-";
        let archPosSub = "";
        if (hasFirstTeam && typeof formatBatterPosGamesText === "function" && typeof getBatterPosGamesMap === "function") {
          const rowPosMap = getBatterPosGamesMap(s1, "", posText);
          const rowPosCompact = formatBatterPosGamesText(rowPosMap, "", posText, { compact: true });
          const rowPosFull = formatBatterPosGamesText(rowPosMap, "", posText, { compact: false });
          if (rowPosCompact) {
            archPosSub = `<div class="pos-subline" title="ポジション別出場: ${escapeEventModalHtml(rowPosFull)}">${escapeEventModalHtml(rowPosCompact)}</div>`;
          }
        }
        return `
          <tr class="${trClasses}">
            <td class="col-sticky archive-col-year" style="--archive-lg-color:${stageMeta.barColor};">${yearHtml}</td>
            <td class="col-sticky col-center">${row.a || "-"}</td>
            <td class="col-sticky col-sticky-last col-left">${teamCellHtml}</td>
            <td class="col-left">${escapeEventModalHtml(posText)}${archPosSub}</td>
            <td${hiAttr("sal", "archive-sal-cell")}>${escapeEventModalHtml(salText)}</td>
            <td${hiAttr("g")}>${hasFirstTeam ? (s1.g || 0) : "-"}</td>
            <td>${hasFirstTeam ? br.pa : "-"}</td>
            <td>${hasFirstTeam ? (s1.ab || 0) : "-"}</td>
            <td${hiAttr("h")}>${hasFirstTeam ? (s1.h || 0) : "-"}</td>
            <td${hiAttr("hr")}>${hasFirstTeam ? (s1.hr || 0) : "-"}</td>
            <td${hiAttr("rbi")}>${hasFirstTeam ? (s1.rbi || 0) : "-"}</td>
            <td${hiAttr("sb")}>${hasFirstTeam ? (s1.sb || 0) : "-"}</td>
            <td${hiAttr("avg")}>${br ? br.avg : "-"}</td>
            <td${hiAttr("ops")}>${br ? br.ops : "-"}</td>
            <td${hiAttr("war")}>${warText}</td>
            <td class="col-left">${achHtml}</td>
          </tr>
        `;
      } else {
        const pr = hasFirstTeam ? computeArchivePitcherRates(s1) : null;
        const roleFallback = hasFirstTeam
          ? ((s1.gs || 0) >= (s1.g || 1) * 0.4 ? "先発" : ((s1.sv || 0) > 0 ? "抑え" : "中継ぎ"))
          : "-";
        const roleText = row.pos || roleFallback;
        let archPitchSub = "";
        if (hasFirstTeam && typeof formatPitcherRoleGamesText === "function" && typeof getPitcherRoleGamesMap === "function") {
          const rowPitMap = getPitcherRoleGamesMap(s1, roleText);
          const rowPitCompact = formatPitcherRoleGamesText(rowPitMap, roleText, { compact: true });
          const rowPitFull = formatPitcherRoleGamesText(rowPitMap, roleText, { compact: false });
          if (rowPitCompact) {
            archPitchSub = `<div class="pos-subline" title="起用・順序別登板: ${escapeEventModalHtml(rowPitFull)}">${escapeEventModalHtml(rowPitCompact)}</div>`;
          }
        }
        return `
          <tr class="${trClasses}">
            <td class="col-sticky archive-col-year" style="--archive-lg-color:${stageMeta.barColor};">${yearHtml}</td>
            <td class="col-sticky col-center">${row.a || "-"}</td>
            <td class="col-sticky col-sticky-last col-left">${teamCellHtml}</td>
            <td class="col-left">${escapeEventModalHtml(roleText)}${archPitchSub}</td>
            <td${hiAttr("sal", "archive-sal-cell")}>${escapeEventModalHtml(salText)}</td>
            <td${hiAttr("g")}>${hasFirstTeam ? (s1.g || 0) : "-"}</td>
            <td${hiAttr("w")}>${hasFirstTeam ? (s1.w || 0) : "-"}</td>
            <td>${hasFirstTeam ? (s1.l || 0) : "-"}</td>
            <td${hiAttr("hld")}>${hasFirstTeam ? (s1.hld || 0) : "-"}</td>
            <td${hiAttr("sv")}>${hasFirstTeam ? (s1.sv || 0) : "-"}</td>
            <td${hiAttr("ipOuts")}>${pr ? pr.ipStr : "-"}</td>
            <td${hiAttr("so")}>${hasFirstTeam ? (s1.so || 0) : "-"}</td>
            <td${hiAttr("era")}>${pr ? pr.era : "-"}</td>
            <td${hiAttr("whip")}>${pr ? pr.whip : "-"}</td>
            <td${hiAttr("war")}>${warText}</td>
            <td class="col-left">${achHtml}</td>
          </tr>
        `;
      }
    }).join("");

    const footerWarText = item.careerWAR != null
      ? Number(item.careerWAR).toFixed(1)
      : (hasWarAny ? warSum.toFixed(1) : "-");
    const footerSalText = (item.totalSalary || 0) > 0 ? `${fmtMoneySafe(item.totalSalary)}円` : "-";

    let theadHtml = "";
    let tfootHtml = "";
    if (!d.isPitcher) {
      const totBr = computeArchiveBatterRates(sumStats);
      const totPa = totBr.pa > 0 ? totBr.pa.toLocaleString() : (sumStats.ab > 0 ? sumStats.ab.toLocaleString() : "-");
      theadHtml = `
        <tr>
          <th class="col-sticky col-left">年度</th>
          <th class="col-sticky col-center">年齢</th>
          <th class="col-sticky col-sticky-last col-left">所属球団</th>
          <th class="col-left">守備</th>
          <th>年俸</th>
          <th>試合</th>
          <th>打席</th>
          <th>打数</th>
          <th>安打</th>
          <th>本塁打</th>
          <th>打点</th>
          <th>盗塁</th>
          <th>打率</th>
          <th>OPS</th>
          <th>WAR</th>
          <th class="col-left">タイトル・優勝実績</th>
        </tr>
      `;
      const totPosSubFooter = (sumPosMap && typeof formatBatterPosGamesText === "function")
        ? (() => {
            const cTxt = formatBatterPosGamesText(sumPosMap, "", "", { compact: true });
            const fTxt = formatBatterPosGamesText(sumPosMap, "", "", { compact: false });
            return cTxt ? `<div class="pos-subline" title="ポジション別出場: ${escapeEventModalHtml(fTxt)}">${escapeEventModalHtml(cTxt)}</div>` : "-";
          })()
        : "-";
      tfootHtml = `
        <tr>
          <td class="col-sticky col-left">通算</td>
          <td class="col-sticky col-center">-</td>
          <td class="col-sticky col-sticky-last col-left">${item.proYear || rows.length}年</td>
          <td class="col-left">${totPosSubFooter}</td>
          <td>${escapeEventModalHtml(footerSalText)}</td>
          <td>${(sumStats.g || item.games || 0).toLocaleString()}</td>
          <td>${totPa}</td>
          <td>${sumStats.ab.toLocaleString()}</td>
          <td>${(sumStats.h || item.hits || 0).toLocaleString()}</td>
          <td>${(sumStats.hr || item.hr || 0).toLocaleString()}</td>
          <td>${(sumStats.rbi || item.rbi || 0).toLocaleString()}</td>
          <td>${(sumStats.sb || item.sb || 0).toLocaleString()}</td>
          <td>${sumStats.ab > 0 ? totBr.avg : (item.avg || "-")}</td>
          <td>${sumStats.ab > 0 ? totBr.ops : (item.ops || "-")}</td>
          <td>${footerWarText}</td>
          <td class="col-left">${(item.titlesCount || 0) > 0 ? `👑計${item.titlesCount}冠` : "-"}</td>
        </tr>
      `;
    } else {
      const totPr = computeArchivePitcherRates(sumStats);
      theadHtml = `
        <tr>
          <th class="col-sticky col-left">年度</th>
          <th class="col-sticky col-center">年齢</th>
          <th class="col-sticky col-sticky-last col-left">所属球団</th>
          <th class="col-left">役割</th>
          <th>年俸</th>
          <th>登板</th>
          <th>勝利</th>
          <th>敗戦</th>
          <th title="ホールド">HLD</th>
          <th title="セーブ">SV</th>
          <th>投球回</th>
          <th>奪三振</th>
          <th>防御率</th>
          <th>WHIP</th>
          <th>WAR</th>
          <th class="col-left">タイトル・優勝実績</th>
        </tr>
      `;
      const pitRoleSubFooter = (sumPitRoleMap && (sumStats.g || 0) > 0 && typeof formatPitcherRoleGamesText === "function")
        ? (() => {
            const cTxt = formatPitcherRoleGamesText(sumPitRoleMap, "", { compact: true });
            const fTxt = formatPitcherRoleGamesText(sumPitRoleMap, "", { compact: false });
            return cTxt ? `<div class="pos-subline" title="起用・順序別登板: ${escapeEventModalHtml(fTxt)}">${escapeEventModalHtml(cTxt)}</div>` : "-";
          })()
        : ((sumStats.g || 0) > 0
          ? `<div class="pos-subline">先発${sumStats.gs || 0} / 救援${Math.max(0, (sumStats.g || 0) - (sumStats.gs || 0))}</div>`
          : "-");
      tfootHtml = `
        <tr>
          <td class="col-sticky col-left">通算</td>
          <td class="col-sticky col-center">-</td>
          <td class="col-sticky col-sticky-last col-left">${item.proYear || rows.length}年</td>
          <td class="col-left">${pitRoleSubFooter}</td>
          <td>${escapeEventModalHtml(footerSalText)}</td>
          <td>${(sumStats.g || item.games || 0).toLocaleString()}</td>
          <td>${(sumStats.w || item.wins || 0).toLocaleString()}</td>
          <td>${(sumStats.l || item.losses || 0).toLocaleString()}</td>
          <td>${(sumStats.hld || item.holds || 0).toLocaleString()}</td>
          <td>${(sumStats.sv || item.saves || 0).toLocaleString()}</td>
          <td>${totPr.ipStr}</td>
          <td>${(sumStats.so || item.so || 0).toLocaleString()}</td>
          <td>${sumStats.ipOuts > 0 ? totPr.era : (item.era || "-")}</td>
          <td>${totPr.whip}</td>
          <td>${footerWarText}</td>
          <td class="col-left">${(item.titlesCount || 0) > 0 ? `👑計${item.titlesCount}冠` : "-"}</td>
        </tr>
      `;
    }

    yearlyTableHtml = `
      <div class="archive-stats-scroll">
        <table class="archive-yearly-table">
          <thead>${theadHtml}</thead>
          <tbody>${bodyRowsHtml}</tbody>
          <tfoot>${tfootHtml}</tfoot>
        </table>
      </div>
    `;
  }

  const yearlySectionHtml = `
    <div class="archive-detail-box">
      <div class="archive-detail-heading">
        <span>📊 年度別成績テーブル（1軍）</span>
        ${resolved.hasYearlyStats ? `<button type="button" onclick="copyArchiveStatsTableByKey('${escapeEventModalHtml(String(d.entryKey || ""))}', this)" style="background:#0f172a; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11px; font-weight:700; cursor:pointer; margin-left:auto;">📋 成績表をコピー</button>` : ""}
        <span style="font-size:10.5px; font-weight:700; color:#475569; display:inline-flex; flex-wrap:wrap; align-items:center; gap:4px;">
          <span class="archive-year-badge is-title">👑 タイトル獲得年</span>
          <span class="archive-year-badge is-champ-gold">🏆 優勝・制覇年</span>
          <span style="color:#0369a1; font-weight:800; text-decoration:underline; text-underline-offset:2px;">青字太字: 自己ベスト</span>
          <span style="color:#64748b;">※先頭列固定・横スクロール対応</span>
        </span>
      </div>
      ${yearlyTableHtml}
    </div>
  `;

  return `
    <div class="archive-detail-panel">
      ${overviewHtml}
      ${milestonesSectionHtml}
      ${achievementsSectionHtml}
      ${yearlySectionHtml}
    </div>
  `;
}

function renderArchiveCardHtml(entry, idx, isDefaultView) {
  const { item, scoreRank, d } = entry;
  const entryKey = getArchiveEntryKey(item, scoreRank);
  const isExpanded = expandedArchiveIds.has(entryKey);

  const gradeBadgeStyles = {
    SSS: "background:#b91c1c; color:#fff;",
    SS: "background:#b45309; color:#fff;",
    S: "background:#1d4ed8; color:#fff;",
    A: "background:#0f766e; color:#fff;",
    B: "background:#334155; color:#fff;",
    C: "background:#64748b; color:#fff;",
    D: "background:#94a3b8; color:#fff;"
  };

  const rankPill = isDefaultView
    ? `<span style="display:inline-flex; align-items:center; white-space:nowrap; flex-shrink:0; padding:2px 8px; border-radius:999px; background:#0f172a; color:#fff; font-size:11px; font-weight:800; font-variant-numeric:tabular-nums;">#${idx + 1}</span>`
    : `<span style="display:inline-flex; align-items:center; white-space:nowrap; flex-shrink:0; padding:2px 8px; border-radius:999px; background:#1e3a8a; color:#fff; font-size:11px; font-weight:800; font-variant-numeric:tabular-nums;">#${idx + 1} <span style="opacity:0.8; font-weight:600; margin-left:4px;">(総合${scoreRank}位)</span></span>`;

  const rawPosName = String(item.posName || "").trim();
  const roleLabel = d.isPitcher
    ? (rawPosName ? (rawPosName.includes("投手") ? rawPosName : `投手・${rawPosName}`) : "投手")
    : (rawPosName ? (rawPosName === "野手" ? "野手" : `野手・${rawPosName}`) : "野手");
  const handTag = (item.throws || item.bats)
    ? `${item.throws === "L" ? "左" : "右"}投${item.bats === "L" ? "左" : (item.bats === "S" ? "両" : "右")}打`
    : "";
  const roleBadge = d.isPitcher
    ? `<span title="${escapeEventModalHtml(handTag)}" style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:999px; background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; font-size:11px; font-weight:700;">⚾ ${escapeEventModalHtml(roleLabel)}</span>`
    : `<span title="${escapeEventModalHtml(handTag)}" style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:999px; background:#fff7ed; border:1px solid #fed7aa; color:#9a3412; font-size:11px; font-weight:700;">🏏 ${escapeEventModalHtml(roleLabel)}</span>`;

  const yearLabel = item.retiredYear ? `${item.retiredYear}年引退 / ` : "";
  const yearsInfo = `<span style="font-size:11.5px; color:#475569; font-weight:700; font-variant-numeric:tabular-nums;">📅 ${yearLabel}プロ${item.proYear || 0}年（${item.age || "-"}歳）</span>`;
  const verInfo = getArchiveVersionInfo(item);
  const verBadge = `<span class="archive-badge-version${verInfo.isLegacy ? " is-legacy" : ""}" title="保存バージョン: ${escapeEventModalHtml(verInfo.detailText)}">${escapeEventModalHtml(verInfo.label)}</span>`;

  const teamNames = d.teamNames;
  const teamsCount = item.teamsCount || teamNames.length || 1;
  let teamDisplay = `${teamsCount}球団`;
  if (teamNames.length > 0 && teamNames.length <= 3) {
    teamDisplay = teamNames.join(" → ");
  } else if (teamNames.length > 3) {
    teamDisplay = `${teamNames[0]} → … → ${teamNames[teamNames.length - 1]} (${teamsCount}球団)`;
  }
  const teamInfo = `<span style="font-size:11.5px; color:#334155; font-weight:600;" title="${escapeEventModalHtml(teamNames.join(" → "))}">🏟️ ${escapeEventModalHtml(teamDisplay)}</span>`;

  const gradeBadge = item.legacyGrade
    ? `<span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:11.5px; font-weight:800; ${gradeBadgeStyles[item.legacyGrade] || "background:#475569; color:#fff;"}">${escapeEventModalHtml(item.legacyGrade)}</span>`
    : "";

  const badges = [];
  if (d.rareCount > 0) {
    const rareNames = Array.isArray(item.rareMilestoneNames) ? item.rareMilestoneNames : [];
    const rarePreview = rareNames.length > 0
      ? `（${rareNames.slice(0, 2).join("・")}${rareNames.length > 2 ? ` 他${rareNames.length - 2}` : ""}）`
      : "";
    const mythicTag = d.hasMythic
      ? `<span style="font-size:9px; font-weight:900; background:#7c2d12; color:#fef3c7; padding:1px 5px; border-radius:4px; margin-left:2px;">MYTHIC</span>`
      : "";
    badges.push(
      `<span class="archive-badge-rare" title="${escapeEventModalHtml(rareNames.join(" / ") || "レア称号獲得")}">🌟 レア称号 ×${d.rareCount}${mythicTag}${escapeEventModalHtml(rarePreview)}</span>`
    );
  }
  if (d.hasTitleOrChamp) {
    const tcParts = [];
    if (d.titlesCount > 0) tcParts.push(`タイトル${d.titlesCount}`);
    if (d.champsCount > 0) tcParts.push(`優勝${d.champsCount}回`);
    badges.push(
      `<span class="archive-badge-title">👑 ${tcParts.join("・") || "タイトル・優勝あり"}</span>`
    );
  }
  if (d.hasChallenge) {
    const chNames = d.challengeTitlesList.map(c => c.title);
    const chPreview = chNames.length > 0
      ? `（${chNames.slice(0, 2).join("・")}${chNames.length > 2 ? ` 他${chNames.length - 2}` : ""}）`
      : "";
    badges.push(
      `<span class="archive-badge-challenge" title="${escapeEventModalHtml(chNames.join(" / ") || "縛り称号獲得")}">🔒 縛り称号 ×${d.challengeCount}${escapeEventModalHtml(chPreview)}</span>`
    );
  }
  if (d.normalCount > 0) {
    badges.push(
      `<span class="archive-badge-normal" title="${escapeEventModalHtml((item.normalMilestoneNames || []).join(" / ") || "通常称号")}">🎖️ 通常称号 ×${d.normalCount}</span>`
    );
  }
  if (item.meikyukai) {
    badges.push(`<span class="title-badge" style="background:#b45309; font-size:11px;">👑 名球会</span>`);
  }
  if (item.npbHof || item.mlbHof || (item.hasHof && !item.meikyukai)) {
    badges.push(`<span class="title-badge" style="background:#92400e; font-size:11px;">🏛️ 殿堂入り</span>`);
  }
  if (Array.isArray(item.retiredNumbers) && item.retiredNumbers.length > 0) {
    badges.push(`<span class="title-badge" style="background:#0f766e; font-size:11px;">🎗️ 永久欠番</span>`);
  }
  if (item.hasPlayedMLB) {
    badges.push(`<span class="title-badge" style="background:#1a365d; font-size:11px;">🇺🇸 MLB</span>`);
  }

  const statCell = (label, val, highlightColor = "#0f172a") =>
    `<div class="archive-stat-cell">
      <div class="archive-stat-label">${label}</div>
      <div class="archive-stat-val" style="color:${highlightColor};">${val}</div>
    </div>`;

  let statsCellsHtml = [];
  if (d.isPitcher) {
    const wlText = d.losses != null ? `${d.wins}勝${d.losses}敗` : `${d.wins}勝`;
    statsCellsHtml = [
      statCell("勝敗", wlText, d.wins >= 100 ? "#1d4ed8" : "#0f172a"),
      statCell("ホールド", `${d.holds}H`),
      statCell("セーブ", `${d.saves}S`),
      statCell("奪三振", `${d.so.toLocaleString()}`),
      statCell("防御率", d.era || "-")
    ];
    if (item.careerWAR != null) {
      statsCellsHtml.push(statCell("通算WAR", Number(item.careerWAR).toFixed(1), "#0f766e"));
    }
  } else {
    statsCellsHtml = [
      statCell("打率", d.avg || "-"),
      statCell("安打", `${d.hits.toLocaleString()}`, d.hits >= 2000 ? "#b45309" : "#0f172a"),
      statCell("本塁打", `${d.hr.toLocaleString()}`, d.hr >= 300 ? "#b91c1c" : "#0f172a"),
      statCell("打点", `${d.rbi.toLocaleString()}`),
      statCell("OPS", d.ops || "-")
    ];
    if (item.careerWAR != null) {
      statsCellsHtml.push(statCell("通算WAR", Number(item.careerWAR).toFixed(1), "#0f766e"));
    }
  }

  const highlightPieces = [];
  const mainTitlesPreview = d.titleSummaryList
    .filter(t => !t.name.startsWith("月間MVP"))
    .slice(0, 2)
    .map(t => `${t.name}${t.count > 1 ? `×${t.count}` : ""}`);
  if (mainTitlesPreview.length > 0) {
    highlightPieces.push(`👑 ${mainTitlesPreview.join("・")}`);
  }
  if (item.champSummaryText) {
    highlightPieces.push(item.champSummaryText);
  } else if (d.champsCount > 0) {
    highlightPieces.push(`チーム優勝${d.champsCount}回`);
  }
  if (item.backgroundHistory) highlightPieces.push(`出身: ${item.backgroundHistory}`);
  if ((d.gamesCount || 0) > 0) highlightPieces.push(`1軍${d.gamesCount.toLocaleString()}試合`);

  const scoreValue = d.scoreValue;
  const scoreTier = getArchiveScoreTier(scoreValue);

  return `
    <div class="archive-card ${isExpanded ? "is-expanded" : ""}" data-archive-id="${escapeEventModalHtml(entryKey)}" data-score-tier="${scoreTier.key}" style="border:${scoreTier.cardBorder}; border-left:${scoreTier.cardBorderLeft}; background:${scoreTier.cardBg};">
      <div class="archive-card-summary" onclick="handleArchiveCardSummaryClickFromEl(this, event)">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; padding-bottom:7px; border-bottom:1px dashed ${scoreTier.headerDivider};">
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
            ${rankPill}
            <span style="font-size:15.5px; font-weight:800; color:#0f172a;">${escapeEventModalHtml(item.name)}</span>
            ${roleBadge}
            ${yearsInfo}
            ${verBadge}
            ${teamInfo}
          </div>
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-variant-numeric:tabular-nums;">
            ${gradeBadge}
            <span style="font-size:12px; font-weight:700; color:#334155;">${escapeEventModalHtml(item.rankTitle || "-")}</span>
            <span style="display:inline-flex; align-items:center; font-size:12px; font-weight:800; padding:2px 8px; border-radius:999px; font-variant-numeric:tabular-nums; white-space:nowrap; ${scoreTier.badgeStyle}" title="スコア帯: ${escapeEventModalHtml(scoreTier.label)}">⭐ ${scoreValue.toLocaleString()} pt</span>
            <button type="button" class="archive-expand-btn" aria-expanded="${isExpanded ? "true" : "false"}" onclick="toggleArchiveCardDetailFromEl(this, event)">${isExpanded ? "▲ 詳細を閉じる" : "▼ 詳細を見る"}</button>
          </div>
        </div>

        ${badges.length > 0 ? `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin-top:7px;">${badges.join("")}</div>` : ""}

        <div class="archive-stat-grid">
          ${statsCellsHtml.join("")}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:8px; padding-top:6px; border-top:1px solid #f1f5f9; font-size:11.5px; color:#475569;">
          <div style="font-variant-numeric:tabular-nums;">
            💴 <b>生涯獲得年俸:</b> <span class="money-text" style="font-weight:800;">${formatMoney(item.totalSalary || 0)}円</span>
          </div>
          ${highlightPieces.length > 0 ? `<div style="color:#334155; font-weight:600; font-variant-numeric:tabular-nums;">✨ ${escapeEventModalHtml(highlightPieces.slice(0, 4).join(" ｜ "))}</div>` : ""}
        </div>
      </div>
      ${isExpanded ? renderArchiveDetailPanelHtml(item, d) : ""}
    </div>
  `;
}

function renderArchiveSection() {
  renderNpb12QuickSummaryBar();
  const section = document.getElementById("archiveSection");
  const listEl = document.getElementById("archiveCardList");
  if (!section || !listEl) return;

  const rawList = loadArchive();
  if (rawList.length === 0) {
    section.style.display = "none";
    listEl.innerHTML = "";
    const sumEl = document.getElementById("archiveHighlightSummary");
    if (sumEl) sumEl.style.display = "none";
    return;
  }

  section.style.display = "block";
  const maxArchive = typeof getArchiveMaxLimit === "function"
    ? getArchiveMaxLimit()
    : (typeof MAX_ARCHIVE_ENTRIES === "number" ? MAX_ARCHIVE_ENTRIES : 200);
  const headingEl = section.querySelector(".archive-header h3");
  if (headingEl) {
    headingEl.textContent = `🏛️ 歴代選手アーカイブ（キャリアスコア TOP${maxArchive}）`;
  }
  const filterEl = document.getElementById("archiveFilterSelect");
  const verEl = document.getElementById("archiveVersionSelect");
  const sortEl = document.getElementById("archiveSortSelect");
  const countEl = document.getElementById("archiveFilterCount");
  const summaryEl = document.getElementById("archiveHighlightSummary");
  const resetBtn = document.getElementById("archiveResetBtn");

  const filterKey = (filterEl && filterEl.value) ? filterEl.value : currentArchiveFilter;
  currentArchiveFilter = filterKey;
  syncArchiveFilterChips(filterKey);
  const sortKey = sortEl ? sortEl.value : "savedAt";

  const versionSet = new Set();
  let hasLegacyVersion = false;
  rawList.forEach(item => {
    const vInfo = getArchiveVersionInfo(item);
    if (vInfo.isLegacy) hasLegacyVersion = true;
    else versionSet.add(vInfo.key);
  });
  const sortedVersions = Array.from(versionSet).sort((a, b) => {
    const parseVerParts = (s) => String(s).replace(/^(?:ver\.?\s*|v)/i, "").split(".").map(n => parseInt(n, 10) || 0);
    const pa = parseVerParts(a);
    const pb = parseVerParts(b);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pb[i] || 0) - (pa[i] || 0);
      if (diff !== 0) return diff;
    }
    return String(b).localeCompare(String(a));
  });
  const validVersionKeys = new Set(["all", ...sortedVersions, ...(hasLegacyVersion ? ["__legacy__"] : [])]);
  const requestedVer = (verEl && verEl.value) ? verEl.value : currentArchiveVersionFilter;
  const versionFilter = validVersionKeys.has(requestedVer) ? requestedVer : "all";
  currentArchiveVersionFilter = versionFilter;
  if (verEl) {
    const optHtml = [
      `<option value="all">全バージョン</option>`,
      ...sortedVersions.map(v => `<option value="${escapeEventModalHtml(v)}">${escapeEventModalHtml(v)}</option>`),
      ...(hasLegacyVersion ? [`<option value="__legacy__">旧Ver</option>`] : [])
    ].join("");
    verEl.innerHTML = optHtml;
    verEl.value = versionFilter;
  }

  const indexed = rawList.map((item, idx) => ({
    item,
    scoreRank: idx + 1,
    d: getArchiveItemDerived(item)
  }));
  archiveRenderedEntryMap.clear();
  indexed.forEach((entry) => {
    archiveRenderedEntryMap.set(getArchiveEntryKey(entry.item, entry.scoreRank), entry);
  });

  const filtered = indexed.filter(({ item, d }) => {
    if (filterKey === "rare" && !(d.rareCount > 0)) return false;
    if (filterKey === "champ_title" && !d.hasTitleOrChamp) return false;
    if (filterKey === "challenge" && !d.hasChallenge) return false;
    if (filterKey === "mlb" && !item.hasPlayedMLB) return false;
    if (filterKey === "batter" && d.isPitcher) return false;
    if (filterKey === "pitcher" && !d.isPitcher) return false;
    if (versionFilter !== "all") {
      const vInfo = getArchiveVersionInfo(item);
      if (versionFilter === "__legacy__") {
        if (!vInfo.isLegacy) return false;
      } else if (vInfo.key !== versionFilter) {
        return false;
      }
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sortKey === "savedAt") {
      if (b.d.savedAtMs !== a.d.savedAtMs) return b.d.savedAtMs - a.d.savedAtMs;
      return (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "grade") {
      const aWar = typeof a.item.careerWAR === "number" ? a.item.careerWAR : -999;
      const bWar = typeof b.item.careerWAR === "number" ? b.item.careerWAR : -999;
      return (b.d.gradeRank - a.d.gradeRank)
        || (bWar - aWar)
        || (b.d.scoreValue - a.d.scoreValue)
        || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "salary") {
      return ((b.item.totalSalary || 0) - (a.item.totalSalary || 0))
        || (b.d.scoreValue - a.d.scoreValue)
        || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "hr_wins") {
      const aValid = a.d.hrOrWins > 0 && a.d.hasPlayedFirstTeam;
      const bValid = b.d.hrOrWins > 0 && b.d.hasPlayedFirstTeam;
      if (aValid !== bValid) return aValid ? -1 : 1;
      if (aValid && bValid && b.d.hrOrWins !== a.d.hrOrWins) {
        return b.d.hrOrWins - a.d.hrOrWins;
      }
      const aPlayed = a.d.hasPlayedFirstTeam ? 1 : 0;
      const bPlayed = b.d.hasPlayedFirstTeam ? 1 : 0;
      if (bPlayed !== aPlayed) return bPlayed - aPlayed;
      return (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "rareCount") {
      return (b.d.rareCount - a.d.rareCount)
        || (b.d.totalMilestonesCount - a.d.totalMilestonesCount)
        || (b.d.scoreValue - a.d.scoreValue)
        || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "totalMilestones") {
      return (b.d.totalMilestonesCount - a.d.totalMilestonesCount)
        || (b.d.rareCount - a.d.rareCount)
        || (b.d.scoreValue - a.d.scoreValue)
        || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "hr") {
      return (b.d.hr - a.d.hr) || (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "hits") {
      return (b.d.hits - a.d.hits) || (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "wins") {
      return (b.d.wins - a.d.wins) || (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    if (sortKey === "saves") {
      return (b.d.saves - a.d.saves) || (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
    }
    return (b.d.scoreValue - a.d.scoreValue) || (a.scoreRank - b.scoreRank);
  });

  const displayLimit = Number.isFinite(currentArchiveDisplayLimit)
    ? Math.max(ARCHIVE_PAGE_SIZE, currentArchiveDisplayLimit)
    : filtered.length;
  const visibleEntries = filtered.slice(0, displayLimit);
  const remainingCount = Math.max(0, filtered.length - visibleEntries.length);

  if (countEl) {
    if (remainingCount > 0) {
      countEl.textContent = `表示中：${visibleEntries.length} / ${filtered.length}人（全${rawList.length}人）`;
    } else {
      countEl.textContent = `表示中：${filtered.length} / ${rawList.length}人`;
    }
  }
  if (resetBtn) {
    const needsReset = filterKey !== "all" || versionFilter !== "all" || sortKey !== "savedAt" || filtered.length === 0;
    resetBtn.style.display = needsReset ? "inline-flex" : "none";
  }

  if (summaryEl) {
    const rareHolders = indexed.filter(x => x.d.rareCount > 0).length;
    const champTitleHolders = indexed.filter(x => x.d.hasTitleOrChamp).length;
    const challengeHolders = indexed.filter(x => x.d.hasChallenge).length;
    const topSalaryItem = [...rawList].sort((a, b) => (b.totalSalary || 0) - (a.totalSalary || 0))[0];
    const maxTeamsItem = [...rawList].sort((a, b) => (b.teamsCount || 1) - (a.teamsCount || 1))[0];
    summaryEl.style.display = "flex";
    summaryEl.style.flexWrap = "wrap";
    summaryEl.style.gap = "10px";
    summaryEl.style.fontVariantNumeric = "tabular-nums";
    summaryEl.innerHTML = `
      <span>🌟 レア称号持ち: <b>${rareHolders}人</b></span>
      <span>👑 タイトル・優勝あり: <b>${champTitleHolders}人</b></span>
      <span>🔒 縛り称号あり: <b>${challengeHolders}人</b></span>
      ${topSalaryItem ? `<span>💴 最高生涯年俸: <b>${escapeEventModalHtml(topSalaryItem.name)}</b> (<span class="money-text">${formatMoney(topSalaryItem.totalSalary || 0)}円</span>)</span>` : ""}
      ${maxTeamsItem && (maxTeamsItem.teamsCount || 0) > 1 ? `<span>🏟️ 最多在籍: <b>${escapeEventModalHtml(maxTeamsItem.name)}</b> (${maxTeamsItem.teamsCount}球団)</span>` : ""}
    `;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:18px 14px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; color:#475569;">
        <div style="font-weight:700; margin-bottom:8px;">選択した条件に該当する歴代選手はいません。</div>
        <button type="button" onclick="resetArchiveControls()" style="background:#1e3a8a; color:#fff; border:none; border-radius:999px; padding:6px 14px; font-size:12px; font-weight:700; margin:0; box-shadow:none; cursor:pointer;">↺ 全件表示に戻す</button>
      </div>
    `;
    return;
  }

  const isDefaultView = filterKey === "all" && versionFilter === "all" && sortKey === "savedAt";
  const cardsHtml = visibleEntries.map((entry, idx) => renderArchiveCardHtml(entry, idx, isDefaultView)).join("");
  const pagingFooterHtml = remainingCount > 0
    ? `
      <div style="display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:8px; padding:10px 12px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; font-variant-numeric:tabular-nums;">
        <span style="font-size:12px; color:#475569; font-weight:700;">残り ${remainingCount}人を表示できます</span>
        <button type="button" onclick="showMoreArchiveEntries(${ARCHIVE_LOAD_STEP})" style="background:#1e3a8a; color:#fff; border:1px solid #1e3a8a; border-radius:999px; padding:5px 14px; font-size:12px; font-weight:700; margin:0; box-shadow:none; cursor:pointer;">＋ さらに${Math.min(ARCHIVE_LOAD_STEP, remainingCount)}人表示</button>
        <button type="button" onclick="showAllArchiveEntries()" style="background:#fff; color:#1e3a8a; border:1px solid #93c5fd; border-radius:999px; padding:5px 14px; font-size:12px; font-weight:700; margin:0; box-shadow:none; cursor:pointer;">すべて表示（全${filtered.length}人）</button>
      </div>
    `
    : (filtered.length > ARCHIVE_PAGE_SIZE
      ? `
        <div style="display:flex; justify-content:center; align-items:center; padding:6px 10px; font-variant-numeric:tabular-nums;">
          <button type="button" onclick="collapseArchiveListToDefault()" style="background:#fff; color:#475569; border:1px solid #cbd5e1; border-radius:999px; padding:4px 12px; font-size:11.5px; font-weight:700; margin:0; box-shadow:none; cursor:pointer;">▲ 最初の${ARCHIVE_PAGE_SIZE}人に折りたたむ</button>
        </div>
      `
      : "");
  listEl.innerHTML = cardsHtml + pagingFooterHtml;
  syncAllArchiveYearlyTablesSticky(listEl);
}

async function clearArchiveWithConfirm() {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const ok = await showConfirmModal(
      "🗑️ 歴代アーカイブの削除",
      "保存されている歴代選手ランキングをすべて削除しますか？",
      "すべて削除する",
      "キャンセル"
    );
    if (ok) {
      clearArchive();
      expandedArchiveIds.clear();
      archiveRenderedEntryMap.clear();
      currentArchiveDisplayLimit = ARCHIVE_PAGE_SIZE;
      renderArchiveSection();
    }
  } finally {
    isProcessing = false;
  }
}

function parseStatNumberSafe(rawText) {
  if (rawText === null || rawText === undefined) return null;
  const s = String(rawText).replace(/,/g, "").trim();
  if (!s || s === "-" || s === "—" || s === "-.--" || s === "---") return null;
  const m = s.match(/^[+-]?(?:\d+\.?\d*|\.\d+)/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function parseJapaneseMoneySafe(rawText) {
  if (rawText === null || rawText === undefined) return null;
  const s = String(rawText).replace(/,/g, "").replace(/\s+/g, "").trim();
  if (!s || s === "-" || s === "—") return null;
  let total = 0;
  let matched = false;
  const okuM = s.match(/(\d+(?:\.\d+)?)億/);
  if (okuM) {
    const v = Number(okuM[1]);
    if (Number.isFinite(v)) { total += v * 10000; matched = true; }
  }
  const manM = s.match(/(?:億|^)(\d+(?:\.\d+)?)万?/);
  if (manM) {
    const v = Number(manM[1]);
    if (Number.isFinite(v)) { total += v; matched = true; }
  }
  return matched && Number.isFinite(total) ? total : null;
}

function getCareerRowLeagueClass(leagueMode, teamName = "", isSeasonTotalRow = false, category = "") {
  if (isSeasonTotalRow) return "league-bar-total";
  const cat = String(category || "");
  if (cat) {
    if (cat.includes("独立") || cat.includes("LMB")) return "league-bar-indie";
    if (cat.includes("社会人")) return "league-bar-corp";
    if (cat.includes("大学") || cat.includes("短大") || cat.includes("NCAA") || cat.includes("JUCO")) return "league-bar-college";
    if (cat.includes("高校")) return "league-bar-hs";
    return "league-bar-amat";
  }
  const lg = String(leagueMode || "");
  const tm = String(teamName || "");
  if (lg === "MLB" || tm === "MLB" || (typeof mlbTeamsData !== "undefined" && mlbTeamsData && Object.values(mlbTeamsData).some(m => m && m.name === tm))) {
    return "league-bar-mlb";
  }
  if (lg === "KBO" || (typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(k => k && k.name === tm))) {
    return "league-bar-kbo";
  }
  if (lg === "CPBL" || (typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(c => c && c.name === tm))) {
    return "league-bar-cpbl";
  }
  if (lg === "JP_INDIE" || (typeof indieTeamsData !== "undefined" && indieTeamsData && Object.values(indieTeamsData).some(i => i && i.name === tm))) {
    return "league-bar-indie";
  }
  if (lg === "NPB_FARM_EXP") return "league-bar-farm-exp";
  if (lg === "WBC") return "league-bar-wbc";
  if (lg === "PREMIER12") return "league-bar-p12";
  return "league-bar-npb";
}

function setRowLeagueBarClass(tr, cls) {
  if (!tr || !tr.classList) return;
  Array.from(tr.classList).forEach(c => {
    if (c.startsWith("league-bar-")) tr.classList.remove(c);
  });
  if (cls) tr.classList.add(cls);
}

const CAREER_TABLE_CONFIGS = {
  team1: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 25],
    mixedCols: [4],
    metrics: [
      { col: 3, mode: "max", parser: "money" },
      { col: 6, mode: "max" },
      { col: 9, mode: "max" },
      { col: 10, mode: "max" },
      { col: 15, mode: "max" },
      { col: 16, mode: "max", guardCol: 5, minGuard: 100 },
      { col: 18, mode: "max", guardCol: 5, minGuard: 100 },
      { col: 20, mode: "max", guardCol: 5, minGuard: 100 },
      { col: 24, mode: "max" }
    ]
  },
  team2: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 18],
    mixedCols: [],
    metrics: [
      { col: 5, mode: "max" },
      { col: 8, mode: "max" },
      { col: 9, mode: "max" },
      { col: 12, mode: "max" },
      { col: 13, mode: "max", guardCol: 4, minGuard: 50 },
      { col: 17, mode: "max", guardCol: 4, minGuard: 50 }
    ]
  },
  pitcher1: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 23],
    mixedCols: [4],
    metrics: [
      { col: 3, mode: "max", parser: "money" },
      { col: 5, mode: "max" },
      { col: 7, mode: "max" },
      { col: 8, mode: "max" },
      { col: 11, mode: "max" },
      { col: 14, mode: "max" },
      { col: 18, mode: "min", guardCol: 11, minGuard: 30 },
      { col: 19, mode: "min", guardCol: 11, minGuard: 30 },
      { col: 20, mode: "max", guardCol: 11, minGuard: 30 },
      { col: 22, mode: "max" }
    ]
  },
  pitcher2: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 16],
    mixedCols: [],
    metrics: [
      { col: 4, mode: "max" },
      { col: 6, mode: "max" },
      { col: 7, mode: "max" },
      { col: 10, mode: "max" },
      { col: 13, mode: "min", guardCol: 7, minGuard: 15 },
      { col: 14, mode: "min", guardCol: 7, minGuard: 15 },
      { col: 15, mode: "max", guardCol: 7, minGuard: 15 }
    ]
  },
  ps_batter: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 3, 19],
    mixedCols: [4],
    metrics: [
      { col: 6, mode: "max" },
      { col: 9, mode: "max" },
      { col: 10, mode: "max" },
      { col: 13, mode: "max" },
      { col: 14, mode: "max", guardCol: 5, minGuard: 10 },
      { col: 18, mode: "max", guardCol: 5, minGuard: 10 }
    ]
  },
  ps_pitcher: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 3, 18],
    mixedCols: [4],
    metrics: [
      { col: 5, mode: "max" },
      { col: 7, mode: "max" },
      { col: 8, mode: "max" },
      { col: 9, mode: "max" },
      { col: 12, mode: "max" },
      { col: 15, mode: "min", guardCol: 9, minGuard: 5 },
      { col: 16, mode: "min", guardCol: 9, minGuard: 5 },
      { col: 17, mode: "max", guardCol: 9, minGuard: 5 }
    ]
  },
  wbc_batter: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 3, 19],
    mixedCols: [4],
    metrics: [
      { col: 6, mode: "max" },
      { col: 9, mode: "max" },
      { col: 10, mode: "max" },
      { col: 13, mode: "max" },
      { col: 14, mode: "max", guardCol: 5, minGuard: 10 },
      { col: 18, mode: "max", guardCol: 5, minGuard: 10 }
    ]
  },
  wbc_pitcher: {
    stickyCount: 3,
    idCols: [0, 1],
    textCols: [2, 3, 18],
    mixedCols: [4],
    metrics: [
      { col: 5, mode: "max" },
      { col: 7, mode: "max" },
      { col: 8, mode: "max" },
      { col: 9, mode: "max" },
      { col: 12, mode: "max" },
      { col: 15, mode: "min", guardCol: 9, minGuard: 5 },
      { col: 16, mode: "min", guardCol: 9, minGuard: 5 },
      { col: 17, mode: "max", guardCol: 9, minGuard: 5 }
    ]
  },
  amat_batter: {
    stickyCount: 4,
    idCols: [0, 1],
    textCols: [2, 3, 12],
    mixedCols: [],
    metrics: [
      { col: 6, mode: "max" },
      { col: 7, mode: "max" },
      { col: 8, mode: "max" },
      { col: 9, mode: "max" },
      { col: 10, mode: "max", guardCol: 5, minGuard: 20 },
      { col: 11, mode: "max", guardCol: 5, minGuard: 20 }
    ]
  },
  amat_pitcher: {
    stickyCount: 4,
    idCols: [0, 1],
    textCols: [2, 3, 12],
    mixedCols: [],
    metrics: [
      { col: 5, mode: "max" },
      { col: 7, mode: "max" },
      { col: 8, mode: "max" },
      { col: 9, mode: "max" },
      { col: 10, mode: "min", guardCol: 8, minGuard: 10 },
      { col: 11, mode: "min", guardCol: 8, minGuard: 10 }
    ]
  }
};

function getEffectiveCareerStickyCount(cfg) {
  const isMobileSticky = typeof isMobileUiEffective === "function"
    ? isMobileUiEffective()
    : document.body.classList.contains("mobile-ui");
  return isMobileSticky ? 1 : ((cfg && cfg.stickyCount) || 3);
}

function applyStickyColumnClassesToTable(table) {
  if (!table || !table.tHead) return;
  const key = table.dataset ? table.dataset.careerTableKey : "";
  const cfg = CAREER_TABLE_CONFIGS[key];
  if (!cfg) return;
  const stickyCount = getEffectiveCareerStickyCount(cfg);
  const updateCell = (cell, idx) => {
    if (!cell) return;
    cell.classList.remove("is-sticky-col", "is-sticky-last");
    if (idx < stickyCount) {
      cell.classList.add("is-sticky-col");
      if (idx === stickyCount - 1) cell.classList.add("is-sticky-last");
    } else {
      cell.style.left = "";
    }
  };
  Array.from(table.tHead.rows || []).forEach(hRow => {
    Array.from(hRow.cells || []).forEach((th, idx) => {
      if ((th.colSpan || 1) > 1) return;
      updateCell(th, idx);
    });
  });
  Array.from(table.tBodies || []).forEach(tb => {
    Array.from(tb.rows || []).forEach(tr => {
      if (!tr || !tr.cells || tr.querySelector("td[colspan]")) return;
      Array.from(tr.cells).forEach((td, idx) => updateCell(td, idx));
    });
  });
}

function syncStickyTableOffsets(table) {
  if (!table || !table.tHead || !table.tHead.rows || table.tHead.rows.length === 0) return;
  const key = table.dataset ? table.dataset.careerTableKey : "";
  const cfg = CAREER_TABLE_CONFIGS[key];
  if (!cfg) return;
  applyStickyColumnClassesToTable(table);
  if (table.offsetParent === null) return;
  const stickyCount = getEffectiveCareerStickyCount(cfg);
  const headRow = table.tHead.rows[0];
  if (!headRow || !headRow.cells) return;

  const widths = [];
  for (let i = 0; i < stickyCount && i < headRow.cells.length; i++) {
    const w = headRow.cells[i].getBoundingClientRect().width;
    if (!Number.isFinite(w) || w <= 0) return;
    widths.push(w);
  }
  const leftOffsets = [];
  let acc = 0;
  widths.forEach(w => {
    leftOffsets.push(acc);
    acc += w;
  });

  for (let i = 0; i < headRow.cells.length; i++) {
    if ((headRow.cells[i].colSpan || 1) > 1) continue;
    headRow.cells[i].style.left = i < stickyCount ? `${leftOffsets[i]}px` : "";
  }
  Array.from(table.tBodies || []).forEach(tb => {
    Array.from(tb.rows || []).forEach(tr => {
      if (!tr || !tr.cells || tr.querySelector("td[colspan]")) return;
      for (let i = 0; i < tr.cells.length; i++) {
        tr.cells[i].style.left = i < stickyCount ? `${leftOffsets[i]}px` : "";
      }
    });
  });
}

function syncAllVisibleCareerTablesSticky(rootEl = document) {
  const scope = rootEl || document;
  if (!scope || typeof scope.querySelectorAll !== "function") return;
  scope.querySelectorAll("table.career-stats-table").forEach(tbl => syncStickyTableOffsets(tbl));
}

function decorateCareerStatsTable(tableOrContainer, configKey) {
  if (!tableOrContainer) return;
  const table = tableOrContainer.tagName === "TABLE" ? tableOrContainer : tableOrContainer.querySelector("table");
  if (!table || !table.tHead || !table.tBodies || table.tBodies.length === 0) return;
  const cfg = CAREER_TABLE_CONFIGS[configKey];
  if (!cfg) return;

  table.classList.add("career-stats-table");
  table.dataset.careerTableKey = configKey;
  const stickyCount = getEffectiveCareerStickyCount(cfg);
  const idSet = new Set(cfg.idCols || []);
  const textSet = new Set(cfg.textCols || []);
  const mixedSet = new Set(cfg.mixedCols || []);

  const applyColClasses = (cell, idx, isHeader) => {
    if (!cell) return;
    cell.classList.remove("cell-id", "cell-text", "cell-mixed", "cell-num", "is-sticky-col", "is-sticky-last");
    if (idSet.has(idx)) cell.classList.add("cell-id");
    else if (textSet.has(idx)) cell.classList.add("cell-text");
    else if (mixedSet.has(idx)) cell.classList.add("cell-mixed");
    else if (!isHeader) cell.classList.add("cell-num");

    if (idx < stickyCount) {
      cell.classList.add("is-sticky-col");
      if (idx === stickyCount - 1) cell.classList.add("is-sticky-last");
    }
  };

  Array.from(table.tHead.rows || []).forEach(hRow => {
    Array.from(hRow.cells || []).forEach((th, idx) => {
      if ((th.colSpan || 1) > 1) return;
      applyColClasses(th, idx, true);
    });
  });

  const comparableRows = [];
  Array.from(table.tBodies).forEach(tb => {
    Array.from(tb.rows || []).forEach(tr => {
      if (!tr || !tr.cells) return;
      tr.classList.remove("is-award-season", "is-mvp-season", "is-title-season");
      tr.querySelectorAll(".season-award-tag").forEach(tag => tag.remove());
      Array.from(tr.cells).forEach(cell => {
        cell.classList.remove("cell-career-high");
        if (cell.title === "自己最高記録（キャリアハイ）") {
          cell.removeAttribute("title");
        } else if (cell.title && cell.title.startsWith("【自己最高記録】")) {
          cell.title = cell.title.replace(/^【自己最高記録】/, "");
        }
      });

      const hasColspan = Boolean(tr.querySelector("td[colspan]"));
      if (hasColspan) {
        if (tr.cells[0]) {
          tr.cells[0].classList.add("cell-career-label");
          tr.cells[0].classList.remove("is-sticky-col", "is-sticky-last");
        }
        Array.from(tr.cells).forEach((cell, idx) => {
          if (idx === 0) return;
          cell.classList.add("cell-num");
        });
        return;
      }

      Array.from(tr.cells).forEach((td, idx) => applyColClasses(td, idx, false));

      const isCareerOrCurrent = tr.classList.contains("career-row") || tr.classList.contains("current-row");
      if (isCareerOrCurrent) return;

      const awardBadges = Array.from(tr.querySelectorAll(".title-badge")).filter(b => {
        const lbl = (b.getAttribute("title") || b.textContent || "").trim();
        return lbl && !/^月間MVP|^兵役完了/.test(lbl);
      });
      if (awardBadges.length > 0) {
        const isMvp = awardBadges.some(b => {
          const lbl = (b.getAttribute("title") || b.textContent || "").trim();
          return b.classList.contains("t-mvp") || /MVP|沢村賞|サイ・ヤング/.test(lbl);
        });
        tr.classList.add("is-award-season", isMvp ? "is-mvp-season" : "is-title-season");
        const firstCell = tr.cells[0];
        if (firstCell && !firstCell.querySelector(".season-award-tag")) {
          const tag = document.createElement("span");
          tag.className = `season-award-tag ${isMvp ? "is-mvp" : "is-title"}`;
          tag.textContent = isMvp ? "👑" : "🏅";
          tag.title = isMvp ? "MVP・最高栄誉獲得年" : "タイトル・表彰獲得年";
          firstCell.appendChild(tag);
        }
      }

      if (tr.dataset.isSeasonTotal !== "1") {
        comparableRows.push(tr);
      }
    });
  });

  if (comparableRows.length >= 2 && Array.isArray(cfg.metrics)) {
    cfg.metrics.forEach(rule => {
      const valid = [];
      comparableRows.forEach(tr => {
        const cell = tr.cells[rule.col];
        if (!cell) return;
        if (typeof rule.guardCol === "number") {
          const gCell = tr.cells[rule.guardCol];
          const gVal = gCell ? parseStatNumberSafe(gCell.textContent) : null;
          const minGuard = typeof rule.minGuard === "number" ? rule.minGuard : 0;
          if (!Number.isFinite(gVal) || gVal <= 0 || gVal < minGuard) return;
        }
        const rawText = cell.firstChild && cell.firstChild.nodeType === Node.TEXT_NODE
          ? cell.firstChild.textContent
          : cell.textContent;
        const val = rule.parser === "money"
          ? parseJapaneseMoneySafe(rawText)
          : parseStatNumberSafe(rawText);
        if (!Number.isFinite(val)) return;
        if (rule.mode === "min") {
          if (val < 0) return;
        } else {
          if (val <= 0) return;
        }
        valid.push({ cell, val });
      });
      if (valid.length === 0) return;
      const bestVal = valid.reduce((acc, item) => (
        rule.mode === "min" ? Math.min(acc, item.val) : Math.max(acc, item.val)
      ), valid[0].val);
      valid.forEach(({ cell, val }) => {
        if (Math.abs(val - bestVal) < 1e-9) {
          cell.classList.add("cell-career-high");
          if (!cell.title) {
            cell.title = "自己最高記録（キャリアハイ）";
          } else if (!cell.title.includes("自己最高記録")) {
            cell.title = `【自己最高記録】${cell.title}`;
          }
        }
      });
    });
  }

  syncStickyTableOffsets(table);
}

function renderAmateurStatsTab() {
  const proContainer = document.getElementById('amateurStatsTableContainer');
  const amatContainer = document.getElementById('amateurScreenStatsTableContainer');
  if (!proContainer && !amatContainer) return;
  const setBothHtml = (htmlStr) => {
    if (proContainer) proContainer.innerHTML = htmlStr;
    if (amatContainer) amatContainer.innerHTML = htmlStr;
  };
  const records = (typeof player !== "undefined" && player && Array.isArray(player.amateurRecords) && player.amateurRecords.length > 0)
    ? player.amateurRecords
    : ((typeof amateur !== "undefined" && amateur && Array.isArray(amateur.seasonRecords)) ? amateur.seasonRecords : []);
  const isP = Boolean(
    (typeof player !== "undefined" && player && (player.isPitcher || player.convertedFromPitcher)) ||
    records.some(r => r && (r.ipOuts > 0 || r.ipStr) && !(r.ab > 0))
  );

  if (!records || records.length === 0) {
    setBothHtml(`<div style="padding: 16px; color: #64748b; font-size: 13px; text-align: center; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px;">まだシーズン成績がありません（夏の大会終了時や大学・社会人・独立リーグ進行ごとに年度別・通算成績が記録されます）。</div>`);
    return;
  }

  const getCatBadge = (cat) => {
    const c = cat || "";
    const bg = c.includes("独立") ? "#c2410c" : (c.includes("社会人") ? "#0f766e" : (c.includes("大学") ? "#1d4ed8" : "#2563eb"));
    return `<span class="table-team" style="background:${bg};">${c}</span>`;
  };
  const formatTeamBadgeCell = (teamLabel) => {
    const lbl = teamLabel || "-";
    const indProf = typeof findIndieTeamProfile === "function" ? findIndieTeamProfile(lbl) : null;
    if (indProf && indProf.bg) {
      return `<span class="table-team" style="background:${indProf.bg};" title="${indProf.league}｜${indProf.identity}">${lbl}</span>`;
    }
    return lbl;
  };

  if (isP) {
    let totalG = 0, totalW = 0, totalL = 0, totalSV = 0, totalIpOuts = 0, totalSO = 0, totalTitles = 0;
    let eraWeightedSum = 0, eraIpOuts = 0, whipWeightedSum = 0, whipIpOuts = 0;
    const rowsHtml = records.map(rec => {
      const recIpOuts = (typeof rec.ipOuts === "number" && rec.ipOuts > 0)
        ? rec.ipOuts
        : (typeof rec.ipStr === "string" && rec.ipStr.includes(".")
          ? (() => { const [i, o] = rec.ipStr.split("."); return (parseInt(i, 10) || 0) * 3 + (parseInt(o, 10) || 0); })()
          : 0);
      totalG += (rec.g || 0);
      totalW += (rec.w || 0);
      totalL += (rec.l || 0);
      totalSV += (rec.sv || 0);
      totalIpOuts += recIpOuts;
      totalSO += (rec.so || 0);
      const eraVal = parseFloat(rec.era);
      if (recIpOuts > 0 && Number.isFinite(eraVal)) {
        eraWeightedSum += eraVal * recIpOuts;
        eraIpOuts += recIpOuts;
      }
      const whipVal = parseFloat(rec.whip);
      if (recIpOuts > 0 && Number.isFinite(whipVal)) {
        whipWeightedSum += whipVal * recIpOuts;
        whipIpOuts += recIpOuts;
      }
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const roleOnly = (rec.note || "").split(" / ")[0] || "";
      const roleSpan = roleOnly ? `<span style="color:#475569; font-size:11.5px; font-weight:600; margin-right:4px;">${roleOnly}</span>` : "";
      const noteHtml = tList.length > 0
        ? roleSpan + tList.map(t => `<span class="title-badge t-awd" style="margin-right:3px;">${t}</span>`).join("")
        : `<span style="color:#64748b; font-size:11.5px;">${rec.note || "-"}</span>`;
      const lgClsAmatP = getCareerRowLeagueClass("", "", false, rec.category);
      return `<tr class="history-row ${lgClsAmatP}">
        <td>${rec.yearLabel || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getCatBadge(rec.category)}</td>
        <td>${formatTeamBadgeCell(rec.teamLabel)}</td>
        <td>${rec.g || 0}登板</td>
        <td>${rec.w || 0}</td>
        <td>${rec.l || 0}</td>
        <td>${rec.sv || 0}</td>
        <td>${rec.ipStr || "0.0"}</td>
        <td>${rec.so || 0}</td>
        <td><b>${rec.era || "-.--"}</b></td>
        <td>${rec.whip || "-.--"}</td>
        <td>${noteHtml}</td>
      </tr>`;
    }).join("");

    const totalIpStr = `${Math.floor(totalIpOuts / 3)}.${totalIpOuts % 3}`;
    const totalEra = eraIpOuts > 0 ? (eraWeightedSum / eraIpOuts).toFixed(2) : "-";
    const totalWhip = whipIpOuts > 0 ? (whipWeightedSum / whipIpOuts).toFixed(2) : "-";
    setBothHtml(`
      <table>
        <thead>
          <tr>
            <th>年次</th>
            <th>年齢</th>
            <th>区分</th>
            <th>所属</th>
            <th>登板</th>
            <th>勝</th>
            <th>敗</th>
            <th>S</th>
            <th>投球回</th>
            <th>奪三振</th>
            <th>防御率</th>
            <th>WHIP</th>
            <th>タイトル・大会実績</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">アマ・独立L 通算</td>
            <td>${totalG}登板</td>
            <td>${totalW}</td>
            <td>${totalL}</td>
            <td>${totalSV}</td>
            <td>${totalIpStr}</td>
            <td>${totalSO}</td>
            <td>${totalEra}</td>
            <td>${totalWhip}</td>
            <td>計 ${totalTitles}個</td>
          </tr>
        </tbody>
      </table>
    `);
    decorateCareerStatsTable(proContainer, "amat_pitcher");
    decorateCareerStatsTable(amatContainer, "amat_pitcher");
  } else {
    let totalG = 0, totalAB = 0, totalH = 0, totalHR = 0, totalRBI = 0, totalSB = 0, totalTitles = 0;
    let opsWeightedSum = 0, opsAB = 0;
    const rowsHtml = records.map(rec => {
      const recAb = rec.ab || 0;
      totalG += (rec.g || 0);
      totalAB += recAb;
      totalH += (rec.h || 0);
      totalHR += (rec.hr || 0);
      totalRBI += (rec.rbi || 0);
      totalSB += (rec.sb || 0);
      const opsVal = parseFloat(rec.ops);
      if (recAb > 0 && Number.isFinite(opsVal)) {
        opsWeightedSum += opsVal * recAb;
        opsAB += recAb;
      }
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const roleOnly = (rec.note || "").split(" / ")[0] || "";
      const roleSpan = roleOnly ? `<span style="color:#475569; font-size:11.5px; font-weight:600; margin-right:4px;">${roleOnly}</span>` : "";
      const noteHtml = tList.length > 0
        ? roleSpan + tList.map(t => `<span class="title-badge t-awd" style="margin-right:3px;">${t}</span>`).join("")
        : `<span style="color:#64748b; font-size:11.5px;">${rec.note || "-"}</span>`;
      const lgClsAmatB = getCareerRowLeagueClass("", "", false, rec.category);
      return `<tr class="history-row ${lgClsAmatB}">
        <td>${rec.yearLabel || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getCatBadge(rec.category)}</td>
        <td>${formatTeamBadgeCell(rec.teamLabel)}</td>
        <td>${rec.g || 0}試合</td>
        <td>${rec.ab || 0}</td>
        <td>${rec.h || 0}</td>
        <td><b>${rec.hr || 0}</b></td>
        <td>${rec.rbi || 0}</td>
        <td>${rec.sb || 0}</td>
        <td><b>${rec.avg || ".000"}</b></td>
        <td>${rec.ops || ".000"}</td>
        <td>${noteHtml}</td>
      </tr>`;
    }).join("");

    const totalAvg = totalAB > 0 ? (totalH / totalAB).toFixed(3).replace(/^0/, "") : ".000";
    const totalOps = opsAB > 0 ? (opsWeightedSum / opsAB).toFixed(3).replace(/^0/, "") : "-";
    setBothHtml(`
      <table>
        <thead>
          <tr>
            <th>年次</th>
            <th>年齢</th>
            <th>区分</th>
            <th>所属</th>
            <th>試合</th>
            <th>打数</th>
            <th>安打</th>
            <th>本塁打</th>
            <th>打点</th>
            <th>盗塁</th>
            <th>打率</th>
            <th>OPS</th>
            <th>タイトル・大会実績</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">アマ・独立L 通算</td>
            <td>${totalG}試合</td>
            <td>${totalAB}</td>
            <td>${totalH}</td>
            <td>${totalHR}</td>
            <td>${totalRBI}</td>
            <td>${totalSB}</td>
            <td>${totalAvg}</td>
            <td>${totalOps}</td>
            <td>計 ${totalTitles}個</td>
          </tr>
        </tbody>
      </table>
    `);
    decorateCareerStatsTable(proContainer, "amat_batter");
    decorateCareerStatsTable(amatContainer, "amat_batter");
  }
}

const _baseUpdateAmateurStatsDisplay = updateAmateurStatsDisplay;
updateAmateurStatsDisplay = function() {
  _baseUpdateAmateurStatsDisplay();
  renderAmateurStatsTab();
};

function renderPSStatsTab() {
  const container = document.getElementById('psStatsTableContainer');
  if (!container) return;
  const isP = Boolean(typeof player !== "undefined" && player && player.isPitcher);
  const records = (typeof player !== "undefined" && player && Array.isArray(player.psHistory)) ? player.psHistory : [];

  if (!records || records.length === 0) {
    container.innerHTML = `<div style="padding: 16px; color: #64748b; font-size: 13px; text-align: center; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px;">まだポストシーズン出場記録がありません（レギュラーシーズンAクラス・3位以内でCS／MLBプレーオフに進出すると年度別・通算成績が記録されます）。</div>`;
    return;
  }

  const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}) };
  const getTeamBadge = (teamName, rank, leagueMode) => {
    let tBg = leagueMode === "MLB" ? "#1a365d" : (leagueMode === "KBO" ? "#0f766e" : (leagueMode === "CPBL" ? "#b45309" : "#4a5568"));
    for (let k in allTeams) {
      if (allTeams[k].name === teamName) { tBg = allTeams[k].bg; break; }
    }
    const rTag = (typeof rank === "number" && rank >= 1) ? `[${rank}]` : "";
    const mlbTag = leagueMode === "MLB"
      ? `<span style="font-size:9px; background:#1a365d; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">MLB</span>`
      : (leagueMode === "KBO"
        ? `<span style="font-size:9px; background:#0f766e; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">KBO</span>`
        : (leagueMode === "CPBL" ? `<span style="font-size:9px; background:#b45309; color:#fff; padding:1px 4px; border-radius:3px; margin-left:3px;">CPBL</span>` : ""));
    return `<span class="table-team" style="background:${tBg};">${teamName}${rTag}</span>${mlbTag}`;
  };

  const cPS = (player && player.careerPS) ? player.careerPS : createStatObject(isP);

  if (isP) {
    let totalTitles = 0;
    const rowsHtml = records.map(rec => {
      const s = rec.stats || {};
      const r = calcPitcherRates(s);
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const titleHtml = tList.length > 0
        ? tList.map(t => `<span class="title-badge t-mvp" style="margin-right:3px;">👑${t}</span>`).join("")
        : "-";
      const lgClsPsP = getCareerRowLeagueClass(rec.leagueMode, rec.teamName, false);
      return `<tr class="history-row ${lgClsPsP}">
        <td>${rec.year || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getTeamBadge(rec.teamName || "-", rec.teamRank, rec.leagueMode)}</td>
        <td><b>${rec.stageLabel || "-"}</b></td>
        <td>${s.g || 0}(${s.gs || 0})</td>
        <td>${s.w || 0}</td>
        <td>${s.l || 0}</td>
        <td>${s.hld || 0}</td>
        <td>${s.sv || 0}</td>
        <td>${formatInnings(s.ipOuts || 0)}</td>
        <td>${s.h || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.so || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.er || 0}</td>
        <td><b>${r.era}</b></td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${titleHtml}</td>
      </tr>`;
    }).join("");

    const cr = calcPitcherRates(cPS);
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>年度</th>
            <th>年齢</th>
            <th>球団</th>
            <th>最終結果</th>
            <th>登板(先発)</th>
            <th>勝</th>
            <th>敗</th>
            <th>HLD</th>
            <th>S</th>
            <th>投球回</th>
            <th>被安</th>
            <th>被本</th>
            <th>奪三振</th>
            <th>四死球</th>
            <th>自責</th>
            <th>防御率</th>
            <th>WHIP</th>
            <th>奪三振率</th>
            <th>シリーズ表彰</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">ポストシーズン 通算（日本一 ${(player.japanChampions || 0)}回 / 韓国S ${(player.kboChampions || 0)}回 / 台湾S ${(player.cpblChampions || 0)}回 / WS ${(player.wsChampions || 0)}回）</td>
            <td>${cPS.g || 0}(${cPS.gs || 0})</td>
            <td>${cPS.w || 0}</td>
            <td>${cPS.l || 0}</td>
            <td>${cPS.hld || 0}</td>
            <td>${cPS.sv || 0}</td>
            <td>${formatInnings(cPS.ipOuts || 0)}</td>
            <td>${cPS.h || 0}</td>
            <td>${cPS.hr || 0}</td>
            <td>${cPS.so || 0}</td>
            <td>${(cPS.bb || 0) + (cPS.hbp || 0)}</td>
            <td>${cPS.er || 0}</td>
            <td>${cr.era}</td>
            <td>${cr.whip}</td>
            <td>${cr.k9}</td>
            <td>MVP 計 ${totalTitles}個</td>
          </tr>
        </tbody>
      </table>
    `;
    decorateCareerStatsTable(container, "ps_pitcher");
  } else {
    let totalTitles = 0;
    const rowsHtml = records.map(rec => {
      const s = rec.stats || {};
      const r = calcRates(s);
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const titleHtml = tList.length > 0
        ? tList.map(t => `<span class="title-badge t-mvp" style="margin-right:3px;">👑${t}</span>`).join("")
        : "-";
      const lgClsPsB = getCareerRowLeagueClass(rec.leagueMode, rec.teamName, false);
      return `<tr class="history-row ${lgClsPsB}">
        <td>${rec.year || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getTeamBadge(rec.teamName || "-", rec.teamRank, rec.leagueMode)}</td>
        <td><b>${rec.stageLabel || "-"}</b></td>
        <td>${s.g || 0} / ${pa}</td>
        <td>${s.ab || 0}</td>
        <td>${s.h || 0}</td>
        <td>${s.double || 0}</td>
        <td>${s.triple || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.rbi || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.so || 0}</td>
        <td>${s.sb || 0}</td>
        <td><b>${r.avg}</b></td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td><b>${r.ops}</b></td>
        <td>${titleHtml}</td>
      </tr>`;
    }).join("");

    const cr = calcRates(cPS);
    const cPA = (cPS.ab || 0) + (cPS.bb || 0) + (cPS.hbp || 0) + (cPS.sf || 0);
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>年度</th>
            <th>年齢</th>
            <th>球団</th>
            <th>最終結果</th>
            <th>出場 / 打席</th>
            <th>打数</th>
            <th>安打</th>
            <th>二塁</th>
            <th>三塁</th>
            <th>本塁</th>
            <th>打点</th>
            <th>四死球</th>
            <th>三振</th>
            <th>盗塁</th>
            <th>打率</th>
            <th>得点圏</th>
            <th>出塁率</th>
            <th>長打率</th>
            <th>OPS</th>
            <th>シリーズ表彰</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">ポストシーズン 通算（日本一 ${(player.japanChampions || 0)}回 / 韓国S ${(player.kboChampions || 0)}回 / 台湾S ${(player.cpblChampions || 0)}回 / WS ${(player.wsChampions || 0)}回）</td>
            <td>${cPS.g || 0} / ${cPA}</td>
            <td>${cPS.ab || 0}</td>
            <td>${cPS.h || 0}</td>
            <td>${cPS.double || 0}</td>
            <td>${cPS.triple || 0}</td>
            <td>${cPS.hr || 0}</td>
            <td>${cPS.rbi || 0}</td>
            <td>${(cPS.bb || 0) + (cPS.hbp || 0)}</td>
            <td>${cPS.so || 0}</td>
            <td>${cPS.sb || 0}</td>
            <td>${cr.avg}</td>
            <td>${cr.risp}</td>
            <td>${cr.obp}</td>
            <td>${cr.slg}</td>
            <td>${cr.ops}</td>
            <td>MVP 計 ${totalTitles}個</td>
          </tr>
        </tbody>
      </table>
    `;
    decorateCareerStatsTable(container, "ps_batter");
  }
}

function renderWBCStatsTab() {
  const container = document.getElementById('wbcStatsTableContainer');
  if (!container) return;
  const isP = Boolean(typeof player !== "undefined" && player && player.isPitcher);
  const records = (typeof player !== "undefined" && player && Array.isArray(player.wbcHistory)) ? player.wbcHistory : [];

  if (!records || records.length === 0) {
    const hcWbc = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
    const friendLabel = hcWbc === "KR" ? "🇰🇷 韓国代表強化試合（秋）" : (hcWbc === "TW" ? "🇹🇼 台湾代表強化試合（秋）" : (hcWbc === "US" ? "🇺🇸 米国代表強化試合（秋）" : "🇯🇵 侍ジャパン強化試合（秋）"));
    container.innerHTML = `<div style="padding: 16px; color: #64748b; font-size: 13px; text-align: center; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px;">まだ国際大会・代表戦の出場記録がありません（4年周期で「🌎 WBC（春）」「🏆 プレミア12（秋）」「${friendLabel}」へ成績・能力に応じて招集されます）。</div>`;
    return;
  }

  const getTournamentBadge = (tName) => {
    const n = tName || "WBC";
    if (n.includes("プレミア")) return `<span class="table-team" style="background:#0f766e;">🏆 プレミア12</span>`;
    if (n.includes("強化")) return `<span class="table-team" style="background:#2563eb;">🇯🇵 強化試合</span>`;
    return `<span class="table-team" style="background:#1e3a8a;">🌎 WBC</span>`;
  };

  const sumByTournament = (filterFn) => {
    const acc = createStatObject(isP);
    let count = 0;
    let tCount = 0;
    records.forEach(r => {
      if (!filterFn(r.tournamentName || "WBC")) return;
      count++;
      const s = r.stats || {};
      Object.keys(acc).forEach(k => { acc[k] = (acc[k] || 0) + (s[k] || 0); });
      tCount += Array.isArray(r.titles) ? r.titles.length : 0;
    });
    return { stats: acc, count, tCount };
  };

  const wbcSplit = sumByTournament(n => n === "WBC");
  const p12Split = sumByTournament(n => n.includes("プレミア"));
  const exSplit = sumByTournament(n => n.includes("強化"));

  const hcWbcFlag = typeof normalizeHomeCountry === "function" ? normalizeHomeCountry(player) : "JP";
  const cWBC = (player && player.careerWBC) ? player.careerWBC : createStatObject(isP);
  const statusFlags = [];
  if (player.wbcChampions > 0) statusFlags.push(`世界一 ${player.wbcChampions}回`);
  if ((player.premier12Champions || 0) > 0) statusFlags.push(`プレミア12優勝 ${player.premier12Champions}回`);
  if (player.samuraiRegularBonus) statusFlags.push(hcWbcFlag === "JP" ? `✨侍常連評価` : `✨代表常連評価`);
  if (player.wbcProven) statusFlags.push(`🗽MLBスカウト高評価(+20%)`);
  const statusSuffix = statusFlags.length > 0 ? `（${statusFlags.join(" / ")}）` : "";

  if (isP) {
    let totalTitles = 0;
    const rowsHtml = records.map(rec => {
      const s = rec.stats || {};
      const r = calcPitcherRates(s);
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const titleHtml = tList.length > 0
        ? tList.map(t => `<span class="title-badge t-mvp" style="margin-right:3px;">👑${t}</span>`).join("")
        : "-";
      const tNameWbcP = String(rec.tournamentName || "");
      const lgClsWbcP = getCareerRowLeagueClass(tNameWbcP.includes("プレミア") ? "PREMIER12" : "WBC", "", false);
      return `<tr class="history-row ${lgClsWbcP}">
        <td>${rec.year || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getTournamentBadge(rec.tournamentName)}</td>
        <td><b>${rec.stageLabel || "-"}</b></td>
        <td>${s.g || 0}(${s.gs || 0})</td>
        <td>${s.w || 0}</td>
        <td>${s.l || 0}</td>
        <td>${s.hld || 0}</td>
        <td>${s.sv || 0}</td>
        <td>${formatInnings(s.ipOuts || 0)}</td>
        <td>${s.h || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.so || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.er || 0}</td>
        <td><b>${r.era}</b></td>
        <td>${r.whip}</td>
        <td>${r.k9}</td>
        <td>${titleHtml}</td>
      </tr>`;
    }).join("");

    const buildPitcherSplitRow = (label, bg, sp) => {
      if (sp.count === 0) return "";
      const sr = calcPitcherRates(sp.stats);
      const s = sp.stats;
      return `<tr style="background:${bg}; font-size:12px; color:#334155;">
        <td colspan="4" style="font-weight:bold;">└ ${label} (${sp.count}大会)</td>
        <td>${s.g || 0}(${s.gs || 0})</td>
        <td>${s.w || 0}</td>
        <td>${s.l || 0}</td>
        <td>${s.hld || 0}</td>
        <td>${s.sv || 0}</td>
        <td>${formatInnings(s.ipOuts || 0)}</td>
        <td>${s.h || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.so || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.er || 0}</td>
        <td><b>${sr.era}</b></td>
        <td>${sr.whip}</td>
        <td>${sr.k9}</td>
        <td>計 ${sp.tCount}個</td>
      </tr>`;
    };

    const cr = calcPitcherRates(cWBC);
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>開催年</th>
            <th>年齢</th>
            <th>大会区分</th>
            <th>大会結果</th>
            <th>登板(先発)</th>
            <th>勝</th>
            <th>敗</th>
            <th>HLD</th>
            <th>S</th>
            <th>投球回</th>
            <th>被安</th>
            <th>被本</th>
            <th>奪三振</th>
            <th>四死球</th>
            <th>自責</th>
            <th>防御率</th>
            <th>WHIP</th>
            <th>奪三振率</th>
            <th>国際大会表彰</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">${(typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "US") ? "🇺🇸 米国代表国際試合 通算" : ((typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR") ? "🇰🇷 韓国代表国際試合 通算" : ((typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "TW") ? "🇹🇼 台湾代表国際試合 通算" : "🇯🇵 侍ジャパン国際試合 通算"))}${statusSuffix}</td>
            <td>${cWBC.g || 0}(${cWBC.gs || 0})</td>
            <td>${cWBC.w || 0}</td>
            <td>${cWBC.l || 0}</td>
            <td>${cWBC.hld || 0}</td>
            <td>${cWBC.sv || 0}</td>
            <td>${formatInnings(cWBC.ipOuts || 0)}</td>
            <td>${cWBC.h || 0}</td>
            <td>${cWBC.hr || 0}</td>
            <td>${cWBC.so || 0}</td>
            <td>${(cWBC.bb || 0) + (cWBC.hbp || 0)}</td>
            <td>${cWBC.er || 0}</td>
            <td>${cr.era}</td>
            <td>${cr.whip}</td>
            <td>${cr.k9}</td>
            <td>表彰 計 ${totalTitles}個</td>
          </tr>
          ${buildPitcherSplitRow("🌎 WBC通算", "#eff6ff", wbcSplit)}
          ${buildPitcherSplitRow("🏆 プレミア12通算", "#f0fdfa", p12Split)}
          ${buildPitcherSplitRow("🇯🇵 強化試合通算", "#f8fafc", exSplit)}
        </tbody>
      </table>
    `;
    decorateCareerStatsTable(container, "wbc_pitcher");
  } else {
    let totalTitles = 0;
    const rowsHtml = records.map(rec => {
      const s = rec.stats || {};
      const r = calcRates(s);
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      const tList = Array.isArray(rec.titles) ? rec.titles : [];
      totalTitles += tList.length;
      const titleHtml = tList.length > 0
        ? tList.map(t => `<span class="title-badge t-mvp" style="margin-right:3px;">👑${t}</span>`).join("")
        : "-";
      const tNameWbcB = String(rec.tournamentName || "");
      const lgClsWbcB = getCareerRowLeagueClass(tNameWbcB.includes("プレミア") ? "PREMIER12" : "WBC", "", false);
      return `<tr class="history-row ${lgClsWbcB}">
        <td>${rec.year || "-"}</td>
        <td>${rec.age || "-"}</td>
        <td>${getTournamentBadge(rec.tournamentName)}</td>
        <td><b>${rec.stageLabel || "-"}</b></td>
        <td>${s.g || 0} / ${pa}</td>
        <td>${s.ab || 0}</td>
        <td>${s.h || 0}</td>
        <td>${s.double || 0}</td>
        <td>${s.triple || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.rbi || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.so || 0}</td>
        <td>${s.sb || 0}</td>
        <td><b>${r.avg}</b></td>
        <td>${r.risp}</td>
        <td>${r.obp}</td>
        <td>${r.slg}</td>
        <td><b>${r.ops}</b></td>
        <td>${titleHtml}</td>
      </tr>`;
    }).join("");

    const buildBatterSplitRow = (label, bg, sp) => {
      if (sp.count === 0) return "";
      const sr = calcRates(sp.stats);
      const s = sp.stats;
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      return `<tr style="background:${bg}; font-size:12px; color:#334155;">
        <td colspan="4" style="font-weight:bold;">└ ${label} (${sp.count}大会)</td>
        <td>${s.g || 0} / ${pa}</td>
        <td>${s.ab || 0}</td>
        <td>${s.h || 0}</td>
        <td>${s.double || 0}</td>
        <td>${s.triple || 0}</td>
        <td>${s.hr || 0}</td>
        <td>${s.rbi || 0}</td>
        <td>${(s.bb || 0) + (s.hbp || 0)}</td>
        <td>${s.so || 0}</td>
        <td>${s.sb || 0}</td>
        <td><b>${sr.avg}</b></td>
        <td>${sr.risp}</td>
        <td>${sr.obp}</td>
        <td>${sr.slg}</td>
        <td><b>${sr.ops}</b></td>
        <td>計 ${sp.tCount}個</td>
      </tr>`;
    };

    const cr = calcRates(cWBC);
    const cPA = (cWBC.ab || 0) + (cWBC.bb || 0) + (cWBC.hbp || 0) + (cWBC.sf || 0);
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>開催年</th>
            <th>年齢</th>
            <th>大会区分</th>
            <th>大会結果</th>
            <th>出場 / 打席</th>
            <th>打数</th>
            <th>安打</th>
            <th>二塁</th>
            <th>三塁</th>
            <th>本塁</th>
            <th>打点</th>
            <th>四死球</th>
            <th>三振</th>
            <th>盗塁</th>
            <th>打率</th>
            <th>得点圏</th>
            <th>出塁率</th>
            <th>長打率</th>
            <th>OPS</th>
            <th>国際大会表彰</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tbody>
          <tr class="career-row">
            <td colspan="4">${(typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "US") ? "🇺🇸 米国代表国際試合 通算" : ((typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "KR") ? "🇰🇷 韓国代表国際試合 通算" : ((typeof normalizeHomeCountry === "function" && normalizeHomeCountry(player) === "TW") ? "🇹🇼 台湾代表国際試合 通算" : "🇯🇵 侍ジャパン国際試合 通算"))}${statusSuffix}</td>
            <td>${cWBC.g || 0} / ${cPA}</td>
            <td>${cWBC.ab || 0}</td>
            <td>${cWBC.h || 0}</td>
            <td>${cWBC.double || 0}</td>
            <td>${cWBC.triple || 0}</td>
            <td>${cWBC.hr || 0}</td>
            <td>${cWBC.rbi || 0}</td>
            <td>${(cWBC.bb || 0) + (cWBC.hbp || 0)}</td>
            <td>${cWBC.so || 0}</td>
            <td>${cWBC.sb || 0}</td>
            <td>${cr.avg}</td>
            <td>${cr.risp}</td>
            <td>${cr.obp}</td>
            <td>${cr.slg}</td>
            <td>${cr.ops}</td>
            <td>表彰 計 ${totalTitles}個</td>
          </tr>
          ${buildBatterSplitRow("🌎 WBC通算", "#eff6ff", wbcSplit)}
          ${buildBatterSplitRow("🏆 プレミア12通算", "#f0fdfa", p12Split)}
          ${buildBatterSplitRow("🇯🇵 強化試合通算", "#f8fafc", exSplit)}
        </tbody>
      </table>
    `;
    decorateCareerStatsTable(container, "wbc_batter");
  }
}

function switchTab(target) {
  currentStatsTab = target;
  const isP = Boolean(typeof player !== "undefined" && player && player.isPitcher);
  const showTwSub = Boolean(isP && typeof shouldShowTwoWayBatTabs === "function" && shouldShowTwoWayBatTabs(player));
  const useTwBat = showTwSub && currentTwoWaySubTab === "batter";
  const b1 = document.getElementById('tableTeam1');
  const b2 = document.getElementById('tableTeam2');
  const p1 = document.getElementById('tablePitcher1');
  const p2 = document.getElementById('tablePitcher2');
  const tw1 = document.getElementById('tableTwoWayBat1');
  const tw2 = document.getElementById('tableTwoWayBat2');
  const psPanel = document.getElementById('psStatsTabPanel');
  const wbcPanel = document.getElementById('wbcStatsTabPanel');
  const amateurPanel = document.getElementById('amateurStatsTabPanel');
  const summaryPanel = document.getElementById('careerSummaryTabPanel');
  const tab1Btn = document.getElementById('tab1軍');
  const tab2Btn = document.getElementById('tab2軍');
  const tabPsBtn = document.getElementById('tabPS');
  const tabWbcBtn = document.getElementById('tabWBC');
  const tabAmatBtn = document.getElementById('tabAmateur');
  const tabSumBtn = document.getElementById('tabCareerSummary');

  if (tab1Btn) tab1Btn.classList.remove('active');
  if (tab2Btn) tab2Btn.classList.remove('active');
  if (tabPsBtn) tabPsBtn.classList.remove('active');
  if (tabWbcBtn) tabWbcBtn.classList.remove('active');
  if (tabAmatBtn) tabAmatBtn.classList.remove('active');
  if (tabSumBtn) tabSumBtn.classList.remove('active');

  if (b1) b1.style.display = 'none';
  if (b2) b2.style.display = 'none';
  if (p1) p1.style.display = 'none';
  if (p2) p2.style.display = 'none';
  if (tw1) tw1.style.display = 'none';
  if (tw2) tw2.style.display = 'none';
  if (psPanel) psPanel.style.display = 'none';
  if (wbcPanel) wbcPanel.style.display = 'none';
  if (amateurPanel) amateurPanel.style.display = 'none';
  if (summaryPanel) summaryPanel.style.display = 'none';

  const isProStatsTab = target === '1軍' || target === '2軍';
  if (typeof syncTwoWaySubTabBarUI === "function") {
    syncTwoWaySubTabBarUI(showTwSub && isProStatsTab);
  }

  if (target === '1軍') {
    if (b1) b1.style.display = isP ? 'none' : 'block';
    if (p1) p1.style.display = (isP && !useTwBat) ? 'block' : 'none';
    if (tw1) tw1.style.display = (isP && useTwBat) ? 'block' : 'none';
    if (tab1Btn) tab1Btn.classList.add('active');
    syncAllVisibleCareerTablesSticky(isP ? (useTwBat ? tw1 : p1) : b1);
  } else if (target === '2軍') {
    if (b2) b2.style.display = isP ? 'none' : 'block';
    if (p2) p2.style.display = (isP && !useTwBat) ? 'block' : 'none';
    if (tw2) tw2.style.display = (isP && useTwBat) ? 'block' : 'none';
    if (tab2Btn) tab2Btn.classList.add('active');
    syncAllVisibleCareerTablesSticky(isP ? (useTwBat ? tw2 : p2) : b2);
  } else if (target === 'ps') {
    if (psPanel) psPanel.style.display = 'block';
    if (tabPsBtn) tabPsBtn.classList.add('active');
    renderPSStatsTab();
  } else if (target === 'wbc') {
    if (wbcPanel) wbcPanel.style.display = 'block';
    if (tabWbcBtn) tabWbcBtn.classList.add('active');
    renderWBCStatsTab();
  } else if (target === 'amateur') {
    if (amateurPanel) amateurPanel.style.display = 'block';
    if (tabAmatBtn) tabAmatBtn.classList.add('active');
    renderAmateurStatsTab();
  } else {
    if (summaryPanel) summaryPanel.style.display = 'block';
    if (tabSumBtn) tabSumBtn.classList.add('active');
    renderCareerReport('tabSalaryChart', 'tabTimelineList');
  }
}

let currentGameLogFilter = "all";
let gameLogObserver = null;

function setGameLogFilter(filter) {
  currentGameLogFilter = filter || "all";
  const bar = document.getElementById("gameLogFilterBar");
  if (bar) {
    bar.querySelectorAll(".log-filter-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.filter === currentGameLogFilter);
    });
  }
  applyGameLogFilter();
}

function applyGameLogFilter() {
  const box = document.getElementById("gameLog");
  if (!box) return;
  const cards = box.querySelectorAll(".log-entry-card");
  let visibleCount = 0;
  cards.forEach(card => {
    const cat = card.dataset.logCat || "important";
    const show = currentGameLogFilter === "all" || cat === currentGameLogFilter;
    card.style.display = show ? "" : "none";
    if (show) visibleCount++;
  });
  box.querySelectorAll(".log-year-divider").forEach(div => {
    div.style.display = currentGameLogFilter === "all" ? "" : "none";
  });

  const existingEmpty = box.querySelector(".log-filter-empty");
  if (cards.length > 0 && visibleCount === 0) {
    if (!existingEmpty) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "log-filter-empty";
      emptyEl.style.cssText = "color:#64748b; text-align:center; padding:18px 8px; font-size:12.5px; border-bottom:none;";
      emptyEl.innerText = "このカテゴリのログはまだありません。";
      box.appendChild(emptyEl);
    }
  } else if (existingEmpty) {
    existingEmpty.remove();
  }
}

function classifyGameLogCard(text) {
  if (/1ヶ月経過/.test(text)) {
    return { cat: "monthly", badgeClass: "log-badge-monthly", badgeText: "月間" };
  }
  if (/【決断】|シーズン終盤の決断|直訴|要望|コンバート|役割転向/.test(text)) {
    return { cat: "event", badgeClass: "log-badge-event", badgeText: "決断" };
  }
  if (/月間MVP|覚醒|開眼|ブレイクスルー|スランプ|海外挑戦|独立L|2軍参入|キャンプ|特訓/.test(text)) {
    return { cat: "event", badgeClass: "log-badge-event", badgeText: "イベント" };
  }
  if (/契約更改|複数年|年俸|保留/.test(text)) {
    return { cat: "important", badgeClass: "log-badge-important", badgeText: "契約" };
  }
  if (/FA|ポスティング|トレード|現役ドラフト|移籍|ドラフト|支配下|昇格|降格/.test(text)) {
    return { cat: "important", badgeClass: "log-badge-important", badgeText: "移籍・昇格" };
  }
  if (/タイトル|MVP|ベストナイン|ゴールデングラブ|日本シリーズ|ワールドシリーズ|CS|WBC|侍ジャパン|オールスター|オフシーズン動向/.test(text)) {
    return { cat: "important", badgeClass: "log-badge-important", badgeText: "実績・オフ" };
  }
  if (/怪我|離脱|手術|リハビリ|復帰/.test(text)) {
    return { cat: "important", badgeClass: "log-badge-important", badgeText: "怪我・復帰" };
  }
  return { cat: "important", badgeClass: "log-badge-info", badgeText: "情報" };
}

function enhanceGameLogEntries() {
  const box = document.getElementById("gameLog");
  if (!box) return;
  if (gameLogObserver) gameLogObserver.disconnect();

  try {
    // 裸のテキスト（初期状態）のみなら触らない
    if (box.children.length === 0) {
      applyGameLogFilter();
      return;
    }

    // 直下の span / br 等が裸で入っている場合はカードに包む
    const rawChildren = Array.from(box.childNodes);
    let tempWrap = null;
    rawChildren.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE && (node.tagName === "DIV" || node.classList?.contains("log-year-divider"))) {
        tempWrap = null;
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "SPAN") {
        if (!tempWrap) {
          tempWrap = document.createElement("div");
          tempWrap.style.cssText = "background:#f8fafc; padding:8px 10px; border-radius:8px; border-left:4px solid #3b82f6;";
          box.insertBefore(tempWrap, node);
        }
        tempWrap.appendChild(node);
      } else if (tempWrap && node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR") {
        tempWrap.appendChild(node);
        tempWrap = null;
      }
    });

    const cards = Array.from(box.children).filter(el =>
      el.tagName === "DIV" && !el.classList.contains("log-year-divider") && !el.classList.contains("log-filter-empty")
    );

    cards.forEach(card => {
      if (!card.dataset.logEnhanced) {
        card.dataset.logEnhanced = "1";
        card.classList.add("log-entry-card");
        const txt = card.textContent || "";
        const info = classifyGameLogCard(txt);
        card.dataset.logCat = info.cat;

        if (info.cat === "monthly" && !card.querySelector(".log-month-details")) {
          const html = card.innerHTML;
          const brIdx = html.search(/<br\s*\/?>/i);
          if (brIdx > 0) {
            const headerHtml = html.slice(0, brIdx).replace(/■\s*/, "");
            const bodyHtml = html.slice(brIdx).replace(/^<br\s*\/?>/i, "");
            const upMatch = txt.match(/上昇:\s*(\d+)回/);
            const downMatch = txt.match(/衰え:\s*(\d+)回/);
            const statSummary = [
              upMatch ? `↑${upMatch[1]}` : "",
              downMatch ? `↓${downMatch[1]}` : ""
            ].filter(Boolean).join(" ");
            const summaryNote = statSummary ? `<span style="font-size:11px; color:#64748b; font-weight:600; margin-left:6px;">(${statSummary})</span>` : "";

            card.innerHTML = `<details class="log-month-details">` +
              `<summary class="log-month-summary"><span class="log-badge ${info.badgeClass}">${info.badgeText}</span>${headerHtml}${summaryNote}</summary>` +
              `<div class="log-month-body">${bodyHtml}</div>` +
              `</details>`;
          }
        } else if (!card.querySelector(".log-badge")) {
          const badge = document.createElement("span");
          badge.className = `log-badge ${info.badgeClass}`;
          badge.textContent = info.badgeText;
          card.insertBefore(badge, card.firstChild);
        }

        // 年度区切り（オフシーズン動向の直前）
        const yrMatch = txt.match(/(\d{4})年\s*オフシーズン動向/);
        if (yrMatch) {
          const yr = yrMatch[1];
          const prev = card.previousElementSibling;
          if (!prev || !prev.classList.contains("log-year-divider") || prev.dataset.yearDiv !== yr) {
            const divider = document.createElement("div");
            divider.className = "log-year-divider";
            divider.dataset.yearDiv = yr;
            divider.textContent = `${yr}年 シーズン総括・オフ`;
            box.insertBefore(divider, card);
          }
        }
      }
    });

    // 月間ログは最新1件だけ開いて、2件目以降は折りたたみ
    const monthDetails = Array.from(box.querySelectorAll(".log-month-details"));
    monthDetails.forEach((det, idx) => {
      if (!det.dataset.userToggled) {
        det.open = idx === 0;
      }
      const sum = det.querySelector(".log-month-summary");
      if (sum && !sum.dataset.clickBound) {
        sum.dataset.clickBound = "1";
        sum.addEventListener("click", () => {
          det.dataset.userToggled = "1";
        });
      }
    });

    applyGameLogFilter();
  } finally {
    if (gameLogObserver) {
      gameLogObserver.observe(box, { childList: true });
    }
  }
}

function initGameLogObserver() {
  const box = document.getElementById("gameLog");
  if (!box || gameLogObserver) return;
  gameLogObserver = new MutationObserver(() => {
    enhanceGameLogEntries();
  });
  enhanceGameLogEntries();
  gameLogObserver.observe(box, { childList: true });
}

const MOBILE_UI_STORAGE_KEY = "baseball_career_mobile_ui_mode";
let mobileUiPreference = localStorage.getItem(MOBILE_UI_STORAGE_KEY) || "auto"; // "auto" | "on" | "off"
let activeMobileProTab = "home";

function isMobileUiEffective() {
  if (mobileUiPreference === "on") return true;
  if (mobileUiPreference === "off") return false;
  return window.innerWidth <= 767;
}

function applyMobileUiMode() {
  const active = isMobileUiEffective();
  document.body.classList.toggle("mobile-ui", active);
  const btn = document.getElementById("mobileUiToggleBtn");
  if (btn) {
    const labelMap = { auto: "自動", on: "ON", off: "OFF" };
    btn.textContent = `📱 スマホUI: ${labelMap[mobileUiPreference] || "自動"}`;
    btn.classList.toggle("active", active);
  }
  switchMobileProTab(activeMobileProTab);
  if (typeof updateNextActionTicker === "function") updateNextActionTicker();
  syncAllVisibleCareerTablesSticky(document);
  syncAllArchiveYearlyTablesSticky(document);
}

function toggleMobileUiMode() {
  const order = ["auto", "on", "off"];
  const idx = order.indexOf(mobileUiPreference);
  mobileUiPreference = order[(idx + 1) % order.length];
  localStorage.setItem(MOBILE_UI_STORAGE_KEY, mobileUiPreference);
  applyMobileUiMode();
}

function switchMobileProTab(tabKey) {
  activeMobileProTab = tabKey || "home";
  document.body.setAttribute("data-mobile-tab", activeMobileProTab);
  document.querySelectorAll(".mobile-nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-mtab") === activeMobileProTab);
  });
  if (activeMobileProTab === "stats" || activeMobileProTab === "all") {
    syncAllVisibleCareerTablesSticky();
  }
  if (activeMobileProTab === "stats" && typeof renderCareerReport === "function") {
    const sumPanel = document.getElementById("careerSummaryTabPanel");
    if (sumPanel && sumPanel.style.display !== "none") {
      renderCareerReport("tabSalaryChart", "tabTimelineList", "tabAbilityChart");
    }
  }
}

window.addEventListener("resize", () => {
  if (mobileUiPreference === "auto") {
    applyMobileUiMode();
  } else {
    syncAllVisibleCareerTablesSticky();
    syncAllArchiveYearlyTablesSticky(document);
  }
});

function syncAppVersionBadges() {
  try {
    const ver = (typeof APP_VERSION === "string" && APP_VERSION.trim()) ? APP_VERSION.trim() : "Ver 4.18";
    document.querySelectorAll(".js-app-version-badge").forEach(el => {
      el.textContent = ver;
      el.style.display = "";
    });
  } catch (err) {
    console.warn("バージョン表示の更新に失敗しました:", err);
  }
}

function openChangelogModal() {
  try {
    const modal = document.getElementById("changelogModal");
    const listEl = document.getElementById("changelogList");
    if (!modal || !listEl) return;
    const entries = (typeof APP_CHANGELOG !== "undefined" && Array.isArray(APP_CHANGELOG)) ? APP_CHANGELOG : [];
    if (entries.length === 0) {
      listEl.innerHTML = `<div style="font-size:12.5px; color:#64748b; padding:10px 4px;">更新履歴はまだ登録されていません。</div>`;
    } else {
      listEl.innerHTML = entries.map((entry, idx) => {
        const safeVer = escapeEventModalHtml((entry && entry.version) ? String(entry.version) : "Ver不明");
        const safeDate = (entry && entry.date) ? escapeEventModalHtml(String(entry.date)) : "";
        const safeTitle = (entry && entry.title) ? escapeEventModalHtml(String(entry.title)) : "";
        const items = (entry && Array.isArray(entry.items)) ? entry.items : [];
        const itemsHtml = items.length > 0
          ? items.map(it => `<li>${escapeEventModalHtml(String(it || ""))}</li>`).join("")
          : `<li>更新内容の記載なし</li>`;
        const latestBadge = idx === 0 ? `<span class="changelog-latest-tag">最新</span>` : "";
        const titleHtml = safeTitle ? `<div class="changelog-entry-title">${safeTitle}</div>` : "";
        return `
          <div class="changelog-entry${idx === 0 ? " is-latest" : ""}">
            <div class="changelog-entry-head">
              <span class="changelog-ver-pill">${safeVer}${latestBadge}</span>
              ${safeDate ? `<span class="changelog-date">${safeDate}</span>` : ""}
            </div>
            ${titleHtml}
            <ul class="changelog-items">${itemsHtml}</ul>
          </div>
        `;
      }).join("");
    }
    listEl.scrollTop = 0;
    modal.style.display = "flex";
  } catch (err) {
    console.warn("更新履歴モーダルの表示に失敗しました:", err);
  }
}

function closeChangelogModal() {
  try {
    const modal = document.getElementById("changelogModal");
    if (modal) modal.style.display = "none";
  } catch (_) {}
}

window.addEventListener("DOMContentLoaded", () => {
  syncAppVersionBadges();
  applyMobileUiMode();
  syncFastForwardButtons();
  syncProHeaderDetailsState();
  syncMilestoneBarToggleState();
  initCreateScreenCards();
  restoreLastStartSettingsToUI();
  if (typeof syncDevPreviewUiVisibility === "function") syncDevPreviewUiVisibility();
  if (typeof initDevPreviewSecretTrigger === "function") initDevPreviewSecretTrigger();
  renderResumeBanner();
  renderArchiveSection();
  initGameLogObserver();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const clModal = document.getElementById("changelogModal");
    if (clModal && clModal.style.display === "flex") {
      closeChangelogModal();
      return;
    }
  }
  if (e.code !== "Space" && e.key !== " ") return;
  if (e.repeat) return;
  const ae = document.activeElement;
  if (ae && (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(ae.tagName) || ae.isContentEditable)) {
    return;
  }
  const hasOpenModal = Array.from(document.querySelectorAll(".modal-overlay")).some(m => {
    const d = m.style.display;
    return d === "flex" || d === "block";
  });
  if (hasOpenModal) return;
  if (typeof isProcessing !== "undefined" && isProcessing) return;
  if (typeof currentPhase === "undefined" || currentPhase !== "pro") return;
  if (!player || player.isRetired) return;
  const gameScreen = document.getElementById("gameScreen");
  const actionButtons = document.getElementById("actionButtons");
  const retireScreen = document.getElementById("retirementScreen");
  if (!gameScreen || gameScreen.style.display === "none") return;
  if (retireScreen && retireScreen.style.display === "block") return;
  if (actionButtons && actionButtons.style.display === "none") return;
  const playBtn = document.getElementById("playMonthBtn");
  if (playBtn && playBtn.disabled) return;
  e.preventDefault();
  if (typeof playMonth === "function") playMonth();
});
// ============================================================================
// Ver 5.10: スタート画面3タブ切替（オリジナル / なりきりIF 13モデル / 分岐点シナリオ 6本）
// ============================================================================
function renderSpecialModeLauncherUi(startBtn) {
  if (!startBtn || document.getElementById("gbcSpecialModeTabs")) return;
  const parent = startBtn.parentNode;
  if (!parent) return;

  const tabsWrap = document.createElement("div");
  tabsWrap.id = "gbcSpecialModeTabs";
  tabsWrap.style.cssText = "margin: 0 0 12px 0; text-align: left; display: " + ((typeof isDevPreviewUnlocked === "function" && isDevPreviewUnlocked()) ? "block;" : "none;");
  tabsWrap.innerHTML = `
    <div style="display:flex; gap:6px; margin-bottom:10px; flex-wrap:wrap;">
      <button type="button" id="gbcTabBtnOriginal" onclick="switchStartModeTab('original')" style="flex:1; min-width:95px; padding:8px 10px; border:1px solid #2563eb; border-radius:8px; background:#2563eb; color:#fff; font-weight:800; font-size:12.5px; cursor:pointer;">⚾ オリジナル</button>
      <button type="button" id="gbcTabBtnModels" onclick="switchStartModeTab('models')" style="flex:1; min-width:110px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; color:#1e293b; font-weight:800; font-size:12.5px; cursor:pointer;">🌟 なりきりIF (13)</button>
      <button type="button" id="gbcTabBtnScenarios" onclick="switchStartModeTab('scenarios')" style="flex:1; min-width:110px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; color:#1e293b; font-weight:800; font-size:12.5px; cursor:pointer;">⚡ 分岐点シナリオ (6)</button>
    </div>
    <div id="gbcModelsPanel" style="display:none; padding:10px; border-radius:10px; border:1px solid #bfdbfe; background:#eff6ff;">
      <div style="font-size:12px; color:#1e3a8a; font-weight:700; margin-bottom:8px;">🌟 実在モデル「なりきりIF」＆史実ゴースト超え（名前は自由に改名できます）</div>
      <div style="display:flex; gap:8px; margin-bottom:8px; flex-wrap:wrap; align-items:center;">
        <input id="gbcModelCustomName" type="text" placeholder="選手名（空欄ならデフォルト仮名）" style="flex:1; min-width:160px; padding:6px 8px; border-radius:6px; border:1px solid #93c5fd; font-size:12.5px;">
        <label style="font-size:12px; color:#1e3a8a; display:flex; align-items:center; gap:4px; cursor:pointer;">
          <input id="gbcModelRandomTeam" type="checkbox"> ランダム球団IF
        </label>
      </div>
      <div id="gbcModelsList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:8px; max-height:360px; overflow-y:auto;"></div>
    </div>
    <div id="gbcScenariosPanel" style="display:none; padding:10px; border-radius:10px; border:1px solid #fde68a; background:#fffbeb;">
      <div style="font-size:12px; color:#92400e; font-weight:700; margin-bottom:8px;">⚡ キャリア途中から乗っ取る「分岐点ショートシナリオ」（1プレイ5〜10分）</div>
      <div style="margin-bottom:8px;">
        <input id="gbcScenarioCustomName" type="text" placeholder="選手名（空欄ならデフォルト仮名）" style="width:100%; box-sizing:border-box; padding:6px 8px; border-radius:6px; border:1px solid #fcd34d; font-size:12.5px;">
      </div>
      <div id="gbcScenariosList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:8px; max-height:360px; overflow-y:auto;"></div>
    </div>
  `;
  parent.insertBefore(tabsWrap, parent.firstChild);
  populateSpecialModeCards();
}

function populateSpecialModeCards() {
  const recs = typeof getSpecialModeRecords === "function" ? getSpecialModeRecords() : { models: {}, scenarios: {} };
  const mList = document.getElementById("gbcModelsList");
  if (mList && typeof REAL_PLAYER_MODELS !== "undefined") {
    mList.innerHTML = REAL_PLAYER_MODELS.map(m => {
      const done = recs.models && recs.models[m.id] && recs.models[m.id].beaten;
      const badge = done ? `<span style="background:#fef08a; color:#854d0e; font-size:10.5px; padding:1px 5px; border-radius:4px; margin-left:4px;">🏅超え済</span>` : "";
      return `
        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:8px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
          <div>
            <div style="font-weight:800; font-size:13px; color:#0f172a;">${m.icon} ${m.modelLabel}${badge}</div>
            <div style="font-size:11px; color:#475569; margin-top:2px;">${m.startCalendarYear}年〜 / ${m.posKey} / ${m.isIkusei ? "育成" : `ドラ${m.draftRank}`} / ${m.aliasName}</div>
            <div style="font-size:11px; color:#334155; margin-top:4px; line-height:1.4;">${m.tagline}</div>
          </div>
          <button type="button" onclick="launchRealModelFromUi('${m.id}')" style="width:100%; padding:6px 8px; border:none; border-radius:6px; background:#1d4ed8; color:#fff; font-weight:700; font-size:12px; cursor:pointer;">このモデルで開始</button>
        </div>
      `;
    }).join("");
  }
  const sList = document.getElementById("gbcScenariosList");
  if (sList && typeof CAREER_SCENARIOS !== "undefined") {
    sList.innerHTML = CAREER_SCENARIOS.map(s => {
      const rec = recs.scenarios && recs.scenarios[s.id];
      const badge = rec && rec.cleared ? `<span style="background:#bbf7d0; color:#166534; font-size:10.5px; padding:1px 5px; border-radius:4px; margin-left:4px;">🏅${rec.bestRank || "済"}</span>` : "";
      return `
        <div style="background:#fff; border:1px solid #fcd34d; border-radius:8px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
          <div>
            <div style="font-weight:800; font-size:12.5px; color:#0f172a;">${s.icon} ${s.title}${badge}</div>
            <div style="font-size:11px; color:#92400e; margin-top:2px;">難易度 ${s.difficulty} ｜ ${s.durationLabel}</div>
            <div style="font-size:11px; color:#334155; margin-top:4px; line-height:1.4;">${s.summary}</div>
            <div style="font-size:11px; color:#1e40af; font-weight:700; margin-top:4px;">🎯 ${s.goalText}</div>
          </div>
          <button type="button" onclick="launchScenarioFromUi('${s.id}')" style="width:100%; padding:6px 8px; border:none; border-radius:6px; background:#d97706; color:#fff; font-weight:700; font-size:12px; cursor:pointer;">この分岐点から挑む</button>
        </div>
      `;
    }).join("");
  }
}

function switchStartModeTab(tab) {
  const mPanel = document.getElementById("gbcModelsPanel");
  const sPanel = document.getElementById("gbcScenariosPanel");
  const btnO = document.getElementById("gbcTabBtnOriginal");
  const btnM = document.getElementById("gbcTabBtnModels");
  const btnS = document.getElementById("gbcTabBtnScenarios");
  if (!mPanel || !sPanel) return;
  mPanel.style.display = tab === "models" ? "block" : "none";
  sPanel.style.display = tab === "scenarios" ? "block" : "none";
  const styleActive = (el, active, bg) => {
    if (!el) return;
    el.style.background = active ? bg : "#f8fafc";
    el.style.color = active ? "#fff" : "#1e293b";
    el.style.borderColor = active ? bg : "#cbd5e1";
  };
  styleActive(btnO, tab === "original", "#2563eb");
  styleActive(btnM, tab === "models", "#1d4ed8");
  styleActive(btnS, tab === "scenarios", "#d97706");
  if (tab !== "original") populateSpecialModeCards();
}

function launchRealModelFromUi(modelId) {
  const nameEl = document.getElementById("gbcModelCustomName");
  const rndEl = document.getElementById("gbcModelRandomTeam");
  if (typeof startRealModelCareer === "function") {
    startRealModelCareer(modelId, {
      customName: nameEl ? nameEl.value : "",
      randomTeam: rndEl ? Boolean(rndEl.checked) : false
    });
  }
}

function launchScenarioFromUi(scenarioId) {
  const nameEl = document.getElementById("gbcScenarioCustomName");
  if (typeof startCareerScenario === "function") {
    startCareerScenario(scenarioId, {
      customName: nameEl ? nameEl.value : ""
    });
  }
}

function updateSpecialModeTrackerBanner() {
  if (typeof document === "undefined" || typeof player === "undefined" || !player) return;
  const host = document.getElementById("milestoneBar");
  if (!host || !host.parentNode) return;
  let banner = document.getElementById("specialModeTrackerBanner");
  const hasGhost = Boolean(player.ghostModeState && player.ghostModeState.modelId);
  const hasScenario = Boolean(player.scenarioState && player.scenarioState.scenarioId);
  if (!hasGhost && !hasScenario) {
    if (banner) banner.style.display = "none";
    return;
  }
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "specialModeTrackerBanner";
    banner.style.cssText = "margin:6px 0; padding:8px 12px; border-radius:8px; font-size:12px; line-height:1.45;";
    host.parentNode.insertBefore(banner, host);
  }
  banner.style.display = "block";
  if (hasGhost) {
    const st = player.ghostModeState;
    const last = st.lastComparison;
    banner.style.background = "#eff6ff";
    banner.style.border = "1px solid #93c5fd";
    banner.style.color = "#1e3a8a";
    banner.innerHTML = `<b>${st.icon || "🌟"} なりきりIF：${st.modelLabel}</b> ｜ 史実ゴースト戦績: <b>${st.seasonsWon || 0}勝</b>/${st.seasonsTotal || 0}年 ｜ 塗り替えボーナス: <b>+${(st.bonusScore || 0).toLocaleString()}pt</b>${last && last.cumPaceText ? `<div style="font-size:11.5px; color:#334155; margin-top:2px;">${last.cumPaceText}</div>` : ""}`;
  } else if (hasScenario) {
    const st = player.scenarioState;
    const sc = typeof getCareerScenarioById === "function" ? getCareerScenarioById(st.scenarioId) : null;
    const lp = st.lastProgress;
    banner.style.background = st.cleared ? "#f0fdf4" : "#fffbeb";
    banner.style.border = st.cleared ? "1px solid #86efac" : "1px solid #fcd34d";
    banner.style.color = st.cleared ? "#166534" : "#92400e";
    const statusTag = st.cleared ? `🏆 クリア済（ランク${st.clearRank}）` : (st.failed ? "⌛ 期限終了" : `残り${lp ? lp.yearsLeft : (st.maxYears || 5)}年`);
    banner.innerHTML = `<b>${st.icon || "⚡"} シナリオ：${st.title}</b> ｜ <b>${statusTag}</b><div style="font-size:11.5px; color:#334155; margin-top:2px;">🎯 ${sc ? sc.goalText : ""}${lp && lp.detail ? `（${lp.detail}）` : ""}</div>`;
  }
}

function renderSpecialModeSummarySectionHtml() {
  if (typeof player === "undefined" || !player) return "";
  let out = "";
  if (player.ghostModeState && player.ghostModeState.lastComparison) {
    const c = player.ghostModeState.lastComparison;
    const badgeMap = { win: "🔥 史実ゴースト超え！（+5,000pt）", close: "⚔️ 史実ゴーストに肉薄", behind: "📈 史実ゴーストを追走中", none: "📋 史実データ対象外年齢" };
    out += `<div class="preseason-report-section">`;
    out += `<div class="preseason-report-sec-title" style="color:#1e40af;">${c.icon || "🌟"} 史実ゴースト比較（${c.modelLabel}）</div>`;
    out += `<div class="preseason-report-item tone-info"><div class="preseason-report-item-body" style="margin-top:0; color:#1e293b;"><b>${badgeMap[c.seasonResult] || ""}</b><div style="font-size:12px; margin-top:3px;">${c.seasonSummaryText || ""}</div><div style="font-size:12px; color:#1e3a8a; margin-top:2px;">${c.cumPaceText || ""}</div></div></div>`;
    out += `</div>`;
  }
  if (player.scenarioState && player.scenarioState.lastProgress) {
    const lp = player.scenarioState.lastProgress;
    out += `<div class="preseason-report-section">`;
    out += `<div class="preseason-report-sec-title" style="color:#92400e;">${lp.icon || "⚡"} シナリオ進捗（${lp.title}）</div>`;
    out += `<div class="preseason-report-item ${lp.cleared ? "tone-special" : "tone-normal"}"><div class="preseason-report-item-body" style="margin-top:0; color:#1e293b;"><b>${lp.cleared ? `🏆 クリア達成（ランク${lp.clearRank}）` : `達成度 ${lp.pct}%（残り${lp.yearsLeft}年）`}</b><div style="font-size:12px; margin-top:3px;">🎯 ${lp.goalText}</div><div style="font-size:12px; color:#475569; margin-top:2px;">${lp.detail}</div></div></div>`;
    out += `</div>`;
  }
  return out;
}

// ============================================================================
// 開発プレビューモード（時代設定・なりきりIF・分岐点シナリオの隠し解放トグル）
// ============================================================================
const GBC_DEV_PREVIEW_KEY = "gbc_dev_preview_unlocked";

function isDevPreviewUnlocked() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(GBC_DEV_PREVIEW_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function syncDevPreviewUiVisibility() {
  const open = isDevPreviewUnlocked();
  const tabs = document.getElementById("gbcSpecialModeTabs");
  if (tabs) tabs.style.display = open ? "block" : "none";
  if (!open && typeof switchStartModeTab === "function") {
    switchStartModeTab("original");
  }
  const eraBox = document.getElementById("eraSetupBox");
  const eraSel = document.getElementById("inputEraId");
  if (eraBox) eraBox.style.display = open ? "block" : "none";
  if (!open && eraSel) {
    eraSel.value = "MODERN_2026";
  }
  if (typeof syncEraSelectorAvailability === "function") {
    syncEraSelectorAvailability();
  }
}

function toggleDevPreviewMode() {
  const next = !isDevPreviewUnlocked();
  try {
    localStorage.setItem(GBC_DEV_PREVIEW_KEY, next ? "1" : "0");
  } catch (_) {}
  syncDevPreviewUiVisibility();
  if (next && typeof populateSpecialModeCards === "function") {
    populateSpecialModeCards();
  }
  const msg = next
    ? "🔓 開発プレビュー解放：時代設定・なりきりIF・分岐点シナリオを表示しました"
    : "🔒 開発プレビューを非表示にしました（標準モードに戻しました）";
  if (typeof pushGameToast === "function") {
    pushGameToast(msg, next ? "info" : "neutral");
  }
  return next;
}

function initDevPreviewSecretTrigger() {
  if (typeof document === "undefined" || document._gbcDevSecretBound) return;
  document._gbcDevSecretBound = true;

  let tapCount = 0;
  let lastTapAt = 0;
  const onSecretTap = () => {
    const now = Date.now();
    if (now - lastTapAt > 2500) tapCount = 0;
    lastTapAt = now;
    tapCount += 1;
    if (tapCount >= 5) {
      tapCount = 0;
      toggleDevPreviewMode();
    }
  };

  document.querySelectorAll("h1, .create-hero h2").forEach(el => {
    if (el && typeof el.addEventListener === "function") {
      el.addEventListener("click", onSecretTap);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!e) return;
    if ((e.ctrlKey || e.altKey) && e.shiftKey && (e.key === "V" || e.key === "v" || e.code === "KeyV")) {
      e.preventDefault();
      toggleDevPreviewMode();
    }
  });
}


// ============================================================================
// Ver 4.27: 日米韓台＆国内FA「一斉入札オークション」演出（総額強調・現在1位ハイライト・3秒決着＋🔥もう一声煽る）
// ============================================================================
function showGlobalAuctionModal(config = {}) {
  return new Promise((resolve) => {
    const title = config.title || "🔥 【一斉入札オークション】争奪戦開幕！";
    const subtitle = config.subtitle || "各球団が3秒間で条件を競り上げます（スキップ可）";
    const mode = config.mode || "GLOBAL"; // "GLOBAL" | "NPB_DOMESTIC"
    const allowFallbackBoard = Boolean(config.allowFallbackBoard);
    const rawCandidates = Array.isArray(config.candidates) ? config.candidates.slice(0, 9) : [];
    if (rawCandidates.length < 2) {
      resolve(null);
      return;
    }

    const fmtSal = (v) => {
      if (typeof formatMoney === "function") return `${formatMoney(Math.round(v))}円`;
      return `${Math.round(v)}万円`;
    };

    const isJpNat = (typeof player !== "undefined" && player && (player.nationality || "JP") === "JP");
    const leagueColorMap = {
      MLB: { bg: "#eff6ff", border: "#2563eb", badge: "#1d4ed8", bar: "#2563eb", flag: "🇺🇸" },
      NPB: { bg: "#fef2f2", border: "#dc2626", badge: "#b91c1c", bar: "#dc2626", flag: "🇯🇵" },
      KBO: { bg: "#f0fdf4", border: "#16a34a", badge: "#15803d", bar: "#16a34a", flag: "🇰🇷" },
      CPBL: { bg: "#fffbeb", border: "#d97706", badge: "#b45309", bar: "#d97706", flag: "🇹🇼" }
    };

    const state = rawCandidates.map((c, idx) => {
      const lg = c.league || "NPB";
      const baseSal = Math.max(500, Math.round(Number(c.salary) || 5000));
      const baseYrs = Math.max(1, Math.round(Number(c.years) || 1));
      const tags = Array.isArray(c.tags) ? c.tags.slice(0, 2) : [];
      if (tags.length < 2) {
        if (lg === "MLB" && baseYrs === 1) tags.push("🌶️超シビア単年");
        else if (baseYrs >= 2) tags.push("📈複数年保証");
        if (lg === "KBO" || lg === "CPBL") tags.push(isJpNat ? "🔥打高天国" : "🚀MLBスカウト注目");
        else if (lg === "NPB" && tags.length < 2) tags.push("🛡️スタメン確約");
      }
      return {
        idx,
        id: c.id || `cand_${idx}`,
        league: lg,
        teamName: c.teamName || "球団",
        salary: baseSal,
        initSalary: baseSal,
        years: baseYrs,
        initYears: baseYrs,
        roleNote: (() => {
          if (c.isStay) return "現球団からの誠意ある残留提示";
          const rawN = String(c.roleNote || "").trim();
          if (!rawN || /(?:年俸|総額|\d+億|\d+万)/.test(rawN)) {
            return lg === "MLB" ? "MLB獲得オファー" : "FA・移籍獲得オファー";
          }
          return rawN;
        })(),
        extraPerk: c.extraPerk || "",
        tags: tags.slice(0, 2),
        isStay: Boolean(c.isStay),
        dropped: false,
        flash: false,
        raw: c.rawOffer || c
      };
    });

    const getTotal = (s) => Math.round(s.salary * s.years);
    const getInitTotal = (s) => Math.round(s.initSalary * s.initYears);

    const overlay = document.createElement("div");
    overlay.id = "gbcAuctionOverlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.84);display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(3px);";

    const box = document.createElement("div");
    const modalMaxW = rawCandidates.length >= 5 ? "1080px" : "900px";
    box.style.cssText = `background:#ffffff;border-radius:16px;max-width:${modalMaxW};width:100%;max-height:94vh;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,0.48);padding:16px 18px;font-family:inherit;color:#0f172a;`;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    let phase = 0; // 0=STEP1, 1=STEP2, 2=STEP3, 3=FINISHED
    let pushedOnce = false;
    let tickerMsg = "📢 入札スタート！各球団が最初の契約総額を提示しました…";
    let timers = [];

    const clearAllTimers = () => {
      timers.forEach(t => clearTimeout(t));
      timers = [];
    };

    const cleanupAndResolve = (val) => {
      clearAllTimers();
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      resolve(val);
    };

    const applyWave1 = () => {
      state.forEach(s => { s.flash = false; });
      const active = state.filter(s => !s.dropped);
      const msgs = [];
      active.forEach((s) => {
        if (s.league === "MLB") {
          const bump = Math.max(500, Math.round(s.salary * (0.12 + Math.random() * 0.08) / 100) * 100);
          s.salary += bump;
          s.flash = true;
          msgs.push(`🇺🇸 ${s.teamName}が年俸+${fmtSal(bump)}上乗せ！（総額${fmtSal(getTotal(s))}）`);
        } else if (s.league === "NPB") {
          const bump = Math.max(200, Math.round(s.salary * (0.08 + Math.random() * 0.07) / 100) * 100);
          s.salary += bump;
          if (!s.isStay && s.years < 4 && Math.random() < 0.65) {
            s.years += 1;
            s.extraPerk = s.extraPerk ? `${s.extraPerk}・複数年延長` : `${s.years}年完全保証＆主軸確約`;
          } else {
            s.extraPerk = s.extraPerk || (s.isStay ? "背番号＆将来幹部候補提示" : "🛡️ 4番/エース完全確約＆主力背番号提示");
          }
          s.flash = true;
          msgs.push(`🇯🇵 ${s.teamName}が総額${fmtSal(getTotal(s))}（${s.years}年）へ引き上げ！`);
        } else if (s.league === "KBO" || s.league === "CPBL") {
          const bump = Math.max(100, Math.round(s.salary * 0.12 / 100) * 100);
          s.salary += bump;
          s.extraPerk = isJpNat ? "👑 絶対的主力＆打高無双環境" : "🚀 1年後MLB再挑戦オプトアウト自由＆絶対的主力";
          s.flash = true;
          msgs.push(`${(leagueColorMap[s.league] || {}).flag || "🌏"} ${s.teamName}が総額${fmtSal(getTotal(s))}＋特権提示！`);
        }
      });
      tickerMsg = "🔥 第1波：" + (msgs.slice(0, 2).join(" ／ ") || "各球団が一斉に条件を引き上げ！");
    };

    const applyWave2 = () => {
      state.forEach(s => { s.flash = false; });
      const nonStay = state.filter(s => !s.isStay && !s.dropped);
      let dropMsg = "";
      if (state.length >= 4 && nonStay.length >= 3) {
        const sortedAsc = [...nonStay].sort((a, b) => getTotal(a) - getTotal(b));
        const loser = sortedAsc[0];
        loser.dropped = true;
        dropMsg = `💸 ${loser.teamName}がマネーゲームから撤退！ `;
      }
      const survivors = state.filter(s => !s.dropped);
      if (survivors.length > 0) {
        const topPick = survivors[Math.floor(Math.random() * survivors.length)];
        const bump = Math.max(200, Math.round(topPick.salary * 0.08 / 100) * 100);
        topPick.salary += bump;
        topPick.flash = true;
        tickerMsg = `⚡ 最終局面：${dropMsg}${topPick.teamName}がラストスパート（総額 ${fmtSal(getTotal(topPick))}）！`;
      } else {
        tickerMsg = `⚡ 最終局面：${dropMsg}全条件が出揃いました！`;
      }
    };

    const finishAuction = () => {
      clearAllTimers();
      if (phase < 1) applyWave1();
      if (phase < 2) applyWave2();
      phase = 3;
      state.forEach(s => { s.flash = false; });
      tickerMsg = "🏁 3秒決着！最終条件が出揃いました。即決するか、1回だけ「🔥もう一声煽る」で勝負できます！";
      render();
    };

    const handlePushLuck = () => {
      if (pushedOnce || phase < 3) return;
      pushedOnce = true;
      const active = state.filter(s => !s.dropped);
      const nonStayActive = active.filter(s => !s.isStay);
      const success = Math.random() < 0.60;
      if (success) {
        active.forEach(s => {
          const mult = s.league === "MLB" ? 0.15 : 0.10;
          const add = Math.max(200, Math.round((s.salary * mult) / 100) * 100);
          s.salary += add;
          s.flash = true;
          if (s.league !== "MLB" && !s.extraPerk) {
            s.extraPerk = "🛡️ スタメン完全確約＋出来高ボーナス";
          }
        });
        tickerMsg = "💥 【代理人交渉・大成功！】各球団が「絶対に逃せない！」と契約総額をさらに上乗せしました！！";
      } else {
        if (nonStayActive.length >= 2 || (nonStayActive.length === 1 && active.length >= 2)) {
          const sortedDesc = [...nonStayActive].sort((a, b) => {
            const aMlb = a.league === "MLB" ? 1 : 0;
            const bMlb = b.league === "MLB" ? 1 : 0;
            if (mode === "GLOBAL" && aMlb !== bMlb) return bMlb - aMlb;
            return getTotal(b) - getTotal(a);
          });
          const walked = sortedDesc[0];
          walked.dropped = true;
          tickerMsg = `😱 【交渉決裂！】${walked.teamName}が「強欲すぎる！」と電撃撤退…残りの球団から選択してください！`;
        } else {
          const only = active[0];
          if (only) only.salary = Math.max(500, Math.round(only.salary * 0.92 / 100) * 100);
          tickerMsg = "😅 【交渉難航】球団の態度が硬化し、提示額がわずかに引き下げられました…";
        }
      }
      render();
    };

    const render = () => {
      const progressPct = phase === 0 ? 20 : (phase === 1 ? 52 : (phase === 2 ? 84 : 100));
      const stepLabel = phase === 0
        ? "STEP 1/3：初期入札"
        : (phase === 1 ? "STEP 2/3：条件吊り上げ" : (phase === 2 ? "STEP 3/3：最終決戦" : "🏁 決着！選択可能"));

      const activeList = state.filter(s => !s.dropped);
      const maxTotal = activeList.length > 0 ? Math.max(...activeList.map(getTotal)) : 1;
      const maxAnnual = activeList.length > 0 ? Math.max(...activeList.map(s => s.salary)) : 1;
      const topTotalClub = activeList.find(s => getTotal(s) === maxTotal);
      const topAnnualClub = activeList.find(s => s.salary === maxAnnual);

      const leaderBannerHtml = topTotalClub ? `
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:linear-gradient(135deg,#fffbeb 0%,#fef3c7 100%);border:2px solid #f59e0b;border-radius:10px;padding:10px 14px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="background:#d97706;color:#fff;font-size:11.5px;font-weight:900;padding:3px 8px;border-radius:999px;">👑 現在の総額TOP</span>
            <span style="font-size:15px;font-weight:900;color:#78350f;">${topTotalClub.teamName}</span>
            <span style="font-size:18px;font-weight:900;color:#b45309;">総額 ${fmtSal(maxTotal)}</span>
            <span style="font-size:12px;font-weight:700;color:#92400e;">（年俸${fmtSal(topTotalClub.salary)} × ${topTotalClub.years}年）</span>
          </div>
          ${topAnnualClub && topAnnualClub.idx !== topTotalClub.idx ? `
            <div style="font-size:12px;font-weight:800;color:#1e40af;background:#eff6ff;border:1px solid #93c5fd;padding:3px 9px;border-radius:999px;">
              💰 単年最高：${topAnnualClub.teamName}（${fmtSal(maxAnnual)}）
            </div>
          ` : ""}
        </div>
      ` : "";

      const cardsHtml = state.map((s) => {
        const theme = leagueColorMap[s.league] || leagueColorMap.NPB;
        const curTot = getTotal(s);
        const totDiff = curTot - getInitTotal(s);
        const isTotalTop = !s.dropped && curTot === maxTotal;
        const isAnnualTop = !s.dropped && s.salary === maxAnnual;
        const barPct = maxTotal > 0 ? Math.max(12, Math.round((curTot / maxTotal) * 100)) : 50;

        const diffBadge = totDiff > 0
          ? `<span style="color:#dc2626;font-weight:900;font-size:11.5px;background:#fee2e2;padding:1px 6px;border-radius:999px;margin-left:5px;">▲+${fmtSal(totDiff)}</span>`
          : "";
        const tagPills = s.tags.map(t => `<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:800;background:#ffffff;border:1px solid ${theme.border};color:${theme.badge};margin-right:4px;margin-bottom:3px;">${t}</span>`).join("");

        const cardBg = s.dropped ? "#f1f5f9" : (s.flash ? "#fef9c3" : (isTotalTop ? "#fffdf2" : theme.bg));
        const cardOp = s.dropped ? "0.48" : "1";
        const cardBorder = s.dropped ? "#94a3b8" : (isTotalTop ? "#f59e0b" : (s.flash ? "#eab308" : theme.border));
        const cardShadow = isTotalTop ? "0 6px 20px rgba(245,158,11,0.28)" : "none";
        const btnDisabled = (phase < 3 || s.dropped) ? "disabled" : "";
        const btnText = s.dropped ? "💸 交渉撤退" : (phase < 3 ? "⏳ 競り上げ中…" : (s.isStay ? "🤝 この条件で宣言残留" : "✍️ この球団と契約する"));
        const btnStyle = (phase < 3 || s.dropped)
          ? "background:#cbd5e1;color:#475569;cursor:not-allowed;"
          : `background:${isTotalTop ? "#d97706" : theme.badge};color:#ffffff;cursor:pointer;`;

        const topRibbon = isTotalTop
          ? `<div style="background:linear-gradient(90deg,#f59e0b,#d97706);color:#fff;font-size:11px;font-weight:900;text-align:center;padding:3px 6px;border-radius:6px;margin-bottom:7px;letter-spacing:0.04em;">👑 現在1位（契約総額TOP）</div>`
          : (isAnnualTop
            ? `<div style="background:#1d4ed8;color:#fff;font-size:11px;font-weight:900;text-align:center;padding:3px 6px;border-radius:6px;margin-bottom:7px;">💰 単年年俸TOP</div>`
            : `<div style="height:23px;margin-bottom:7px;"></div>`);

        return `
          <div style="background:${cardBg};opacity:${cardOp};border:${isTotalTop ? "3px" : "2px"} solid ${cardBorder};box-shadow:${cardShadow};border-radius:12px;padding:11px 12px;display:flex;flex-direction:column;justify-content:space-between;transition:all 0.25s ease;">
            <div>
              ${topRibbon}
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
                <span style="font-size:11px;font-weight:900;color:#fff;background:${theme.badge};padding:2px 7px;border-radius:6px;">${theme.flag} ${s.league}${s.isStay ? "・現球団" : ""}</span>
                <span style="font-size:11.5px;font-weight:800;color:#334155;">${s.years >= 2 ? `${s.years}年契約` : "単年契約"}</span>
              </div>
              <div style="font-size:15.5px;font-weight:900;color:#0f172a;margin-bottom:5px;">${s.teamName}</div>
              <div style="margin-bottom:7px;">${tagPills}</div>
              <div style="background:rgba(255,255,255,0.9);border:1px solid ${isTotalTop ? "#fcd34d" : "#e2e8f0"};border-radius:8px;padding:7px 9px;margin-bottom:7px;">
                <div style="font-size:10.5px;font-weight:800;color:#64748b;margin-bottom:1px;">契約総額</div>
                <div style="font-size:19px;font-weight:900;color:${isTotalTop ? "#b45309" : "#0f172a"};line-height:1.2;">
                  ${fmtSal(curTot)}${diffBadge}
                </div>
                <div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:3px;">
                  年俸 ${fmtSal(s.salary)} × ${s.years}年
                </div>
                <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-top:6px;">
                  <div style="height:100%;width:${barPct}%;background:${isTotalTop ? "#f59e0b" : theme.bar};transition:width 0.3s ease;"></div>
                </div>
              </div>
              <div style="font-size:11.5px;color:#334155;line-height:1.4;margin-bottom:6px;">${s.roleNote}</div>
              ${s.extraPerk ? `<div style="font-size:11.5px;font-weight:800;color:${theme.badge};background:rgba(255,255,255,0.9);padding:4px 7px;border-radius:6px;margin-bottom:8px;">✨ ${s.extraPerk}</div>` : ""}
            </div>
            <button data-auction-pick="${s.idx}" ${btnDisabled} style="width:100%;padding:9px 10px;border:none;border-radius:8px;font-size:13px;font-weight:900;${btnStyle}">${btnText}</button>
          </div>
        `;
      }).join("");

      const pushBtnHtml = (phase >= 3 && !pushedOnce && activeList.length >= 2)
        ? `<button id="gbcAuctionPushBtn" style="padding:10px 16px;border:none;border-radius:10px;background:linear-gradient(135deg,#dc2626,#ea580c);color:#fff;font-size:13.5px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(220,38,38,0.35);">🔥 もう一声煽る！（成功60%で全社上乗せ / 失敗40%で最有力撤退）</button>`
        : "";

      const skipBtnHtml = (phase < 3)
        ? `<button id="gbcAuctionSkipBtn" style="padding:7px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#334155;font-size:12px;font-weight:800;cursor:pointer;">⚡ 3秒演出をスキップ</button>`
        : "";

      const fallbackBtnHtml = (phase >= 3 && allowFallbackBoard)
        ? `<button id="gbcAuctionFallbackBtn" style="padding:9px 14px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;color:#334155;font-size:12.5px;font-weight:700;cursor:pointer;">📋 通常の統合ボードで全件確認する</button>`
        : "";

      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <div>
            <div style="font-size:18px;font-weight:900;color:#0f172a;">${title}</div>
            <div style="font-size:12.5px;color:#475569;">${subtitle}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:12px;font-weight:900;color:#b45309;background:#fef3c7;border:1px solid #fcd34d;padding:4px 10px;border-radius:999px;">${stepLabel}</span>
            ${skipBtnHtml}
          </div>
        </div>
        <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin:6px 0 10px;">
          <div style="height:100%;width:${progressPct}%;background:linear-gradient(90deg,#f59e0b,#dc2626);transition:width 0.35s ease;"></div>
        </div>
        ${leaderBannerHtml}
        <div style="background:#0f172a;color:#fef08a;padding:9px 12px;border-radius:8px;font-size:12.5px;font-weight:800;margin-bottom:12px;line-height:1.45;">
          ${tickerMsg}
        </div>
        <div style="display:grid;grid-template-columns:${state.length >= 5 ? "repeat(auto-fit,minmax(215px,1fr))" : "repeat(auto-fit,minmax(195px,1fr))"};gap:9px;margin-bottom:14px;">
          ${cardsHtml}
        </div>
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;">
          ${pushBtnHtml}
          ${fallbackBtnHtml}
        </div>
      `;

      box.querySelectorAll("[data-auction-pick]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.getAttribute("data-auction-pick"));
          const chosen = state[i];
          if (!chosen || chosen.dropped || phase < 3) return;
          cleanupAndResolve({
            chosen,
            finalSalary: chosen.salary,
            finalYears: chosen.years,
            finalPerk: chosen.extraPerk,
            pushed: pushedOnce
          });
        });
      });

      const skipEl = box.querySelector("#gbcAuctionSkipBtn");
      if (skipEl) skipEl.addEventListener("click", finishAuction);

      const pushEl = box.querySelector("#gbcAuctionPushBtn");
      if (pushEl) pushEl.addEventListener("click", handlePushLuck);

      const fbEl = box.querySelector("#gbcAuctionFallbackBtn");
      if (fbEl) fbEl.addEventListener("click", () => cleanupAndResolve({ fallbackBoard: true }));
    };

    render();
    timers.push(setTimeout(() => { phase = 1; applyWave1(); render(); }, 950));
    timers.push(setTimeout(() => { phase = 2; applyWave2(); render(); }, 1950));
    timers.push(setTimeout(() => { finishAuction(); }, 2900));
  });
}

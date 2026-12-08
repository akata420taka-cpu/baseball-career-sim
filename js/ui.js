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

function toggleFastForwardMode() {
  isFastForwardMode = !isFastForwardMode;
  try {
    localStorage.setItem(FAST_MODE_STORAGE_KEY, isFastForwardMode ? "1" : "0");
  } catch (_) {}
  syncFastForwardButtons();
  pushGameToast(
    isFastForwardMode ? "⚡ サクサク進行モード ON" : "⏸️ サクサク進行モード OFF",
    isFastForwardMode
      ? "確認のみの単発ポップアップを自動スキップし、テンポよく進行します（選択イベントでは止まります）。"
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
  const explicitTone = ["neutral", "positive", "warning", "special"].includes(ev.tone) ? ev.tone : "";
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
  if (/FA権|FA宣言|FA交渉|FA市場|FAオファー|フリーエージェント|クオリファイング|QO|マイナーFA|残留交渉/.test(combined)) {
    return { key: "fa", label: "FA交渉", icon: "✍️", tone: explicitTone || "special" };
  }
  if (/トレード|現役ドラフト|ポスティング|移籍オファー|移籍先|他球団.*獲得|MLB挑戦|海外移籍|入団オファー|戦力外.*オファー/.test(combined)) {
    return { key: "transfer", label: "トレード・移籍", icon: "🔁", tone: explicitTone || "special" };
  }
  if (/契約更改|年俸調停|年俸査定|契約更新|複数年契約|オプトアウト|契約交渉|年俸提示|保留/.test(combined)) {
    return { key: "contract", label: "契約更改", icon: "💴", tone: explicitTone || "special" };
  }
  if (/戦力外|自由契約|ノンテンダー|DFA|ウェーバー|トライアウト|育成再契約|オフシーズン|秋季キャンプ|自主トレ|契約満了/.test(combined)) {
    return { key: "offseason", label: "オフシーズン・戦力外", icon: "🍂", tone: explicitTone || "warning" };
  }
  if (/ドラフト|支配下.*昇格|支配下登録|入団交渉|進路/.test(title)) {
    return { key: "draft", label: "ドラフト・入団", icon: "🧢", tone: explicitTone || "special" };
  }
  if (/要望|直訴|コンバート|起用法/.test(title)) {
    return { key: "petition", label: "起用・直訴", icon: "🗣️", tone: explicitTone || "neutral" };
  }
  if (/結果（失敗）|長期離脱|手術|ケガ|負傷|アクシデント/.test(title)) {
    return { key: "event_warn", label: "アクシデント・医療", icon: "🩹", tone: explicitTone || "warning" };
  }
  if (/結果（成功）|覚醒|開眼|チャレンジ達成/.test(title)) {
    return { key: "event_good", label: "成果・トピック", icon: "✨", tone: explicitTone || "positive" };
  }
  if (/削除|やり直す/.test(title)) {
    return { key: "confirm", label: "確認", icon: "⚠️", tone: explicitTone || "warning" };
  }
  return { key: "event", label: "育成・日常イベント", icon: "⚾", tone: explicitTone || "neutral" };
}

function buildEventSummarySpecItems(evData, phaseInfo, currentFunds, hasPaidChoice) {
  const ev = evData && typeof evData === "object" ? evData : {};
  if (Array.isArray(ev.summaryItems) && ev.summaryItems.length > 0) {
    return ev.summaryItems
      .filter(it => it && it.label)
      .map(it => ({
        label: String(it.label),
        value: it.value !== undefined && it.value !== null && it.value !== "" ? String(it.value) : "—",
        tone: it.tone || ""
      }));
  }

  const htmlStr = String(ev.html ?? "");
  if (/draft-contract-grid|season-summary-card|<table/i.test(htmlStr)) {
    return [];
  }

  const items = [];
  const p = typeof player !== "undefined" && player && typeof player === "object" ? player : null;
  const textStr = String(ev.text ?? "");
  const isMarketPhase = ["contract", "fa", "transfer", "offseason"].includes(phaseInfo.key);

  if (isMarketPhase && p && p.name) {
    const tInfo = typeof getTeamInfo === "function" && p.teamKey ? getTeamInfo(p.teamKey) : null;
    const lgLabel = p.leagueMode ? String(p.leagueMode) : "";
    const teamLabel = tInfo && tInfo.name ? tInfo.name : "";
    if (lgLabel || teamLabel) {
      items.push({
        label: "現在の所属",
        value: [lgLabel, teamLabel].filter(Boolean).join(" / ")
      });
    }
    if (typeof p.salary === "number" && Number.isFinite(p.salary)) {
      items.push({
        label: "今季年俸",
        value: safeFormatEventMoney(p.salary) || "—"
      });
    }
    const yearsLeft = typeof p.contractYearsLeft === "number" && Number.isFinite(p.contractYearsLeft) ? p.contractYearsLeft : 0;
    if (yearsLeft > 0) {
      items.push({
        label: "契約状況",
        value: p.isMultiYearContract ? `複数年（残${yearsLeft}年）` : `残${yearsLeft}年`
      });
    } else if (p.posName) {
      items.push({
        label: "登録ポジション",
        value: String(p.posName)
      });
    }
  }

  const propSalaryMatch = textStr.match(/(?:提示年俸|年俸提示|来季年俸|査定年俸)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
  if (propSalaryMatch && propSalaryMatch[1]) {
    items.push({
      label: "提示年俸",
      value: propSalaryMatch[1],
      tone: "special"
    });
  }

  const diffMatch = textStr.match(/([▲▼+\-±]\s*[0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万)円?(?:\s*[（(][+\-±]?[0-9.]+%[）)])?)/);
  if (isMarketPhase && diffMatch && diffMatch[1]) {
    const dTxt = diffMatch[1].replace(/円/g, "").trim();
    const isUp = /^[▲+]/.test(dTxt);
    const isDown = /^[▼\-]/.test(dTxt);
    items.push({
      label: "増減目安",
      value: dTxt,
      tone: isUp ? "positive" : (isDown ? "warning" : "")
    });
  }

  if (hasPaidChoice && Number.isFinite(currentFunds)) {
    items.push({
      label: "現在の所持金",
      value: safeFormatEventMoney(currentFunds) || "0万",
      tone: "special"
    });
  }

  return items.length >= 2 || (hasPaidChoice && items.length >= 1) ? items : [];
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
  const closeCh = s[s.length - 1];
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
  // 括弧前の文字が助詞等のごく短い接頭辞のみなら分割しない
  if (main.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]/gu, "").length < 2) return null;
  return { main, inner };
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

  const lines = rawLabel.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const extraLines = lines.slice(1);

  let title = c.title ? String(c.title).trim() : firstLine;
  let headTag = c.league || c.leagueMode || "";
  const noteParts = [];
  if (c.subtitle || c.desc || c.note) {
    noteParts.push(String(c.subtitle || c.desc || c.note).trim());
  }

  // 1行目に括弧外の「｜」「 / 」で条件が続く場合、見出しと条件セグメントを分離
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

  // 見出し末尾の補足括弧を条件・補足側へ分離（短いポジション記号等は見出しに残す）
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

  // リーグ・球団タグ検出
  const combinedText = `${rawLabel} ${c.league || ""} ${c.team || ""} ${c.role || ""}`;
  if (!headTag) {
    const lgM = combinedText.match(/\b(MLB|NPB|KBO|CPBL)\b|(セ・リーグ|パ・リーグ|独立リーグ|独立L)/);
    if (lgM) headTag = lgM[1] || lgM[2];
  }

  // 構造化プロパティ優先 + テキスト抽出フォールバック
  let salaryText = safeFormatEventMoney(c.salary ?? c.annualSalary ?? c.offerSalary);
  let yearsText = (typeof c.years === "number" && Number.isFinite(c.years))
    ? (c.years === 1 ? "単年（1年）" : `${c.years}年`)
    : (typeof c.years === "string" ? c.years.trim() : "");
  let totalText = safeFormatEventMoney(c.total ?? c.totalValue ?? c.totalSalary);
  let diffText = c.diff !== undefined && c.diff !== null ? String(c.diff).trim() : "";
  let roleText = c.role || c.roleLabel || c.expectedRole ? String(c.role || c.roleLabel || c.expectedRole).trim() : "";

  const isContractLikePhase = ["contract", "fa", "transfer", "offseason", "draft"].includes(phaseInfo.key);
  const leftoverNotes = [];
  conditionTokens.forEach(tok => {
    if (!tok) return;
    let remaining = tok;

    if (!salaryText) {
      const sM = remaining.match(/(?:提示)?年俸\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
      if (sM && sM[1]) {
        salaryText = sM[1];
        remaining = remaining.replace(sM[0], "").trim();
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
        yearsText = yNum === 1 ? "単年（1年）" : `${yNum}年`;
        remaining = remaining.replace(yM[0], "").trim();
      } else if (/単年(?:契約)?/.test(remaining)) {
        yearsText = "単年（1年）";
        remaining = remaining.replace(/単年(?:契約)?/, "").trim();
      }
    }
    if (!totalText) {
      const tM = remaining.match(/(?:契約)?総額\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?(?:億(?:[0-9,]+万)?|万))円?/);
      if (tM && tM[1]) {
        totalText = tM[1];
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

    const cleanedLeftover = remaining.replace(/^[\s・,、/｜|]+|[\s・,、/｜|]+$/g, "").trim();
    if (cleanedLeftover) {
      leftoverNotes.push(cleanedLeftover);
    }
  });

  if (typeof c.salary === "number" && Number.isFinite(c.salary) && typeof c.years === "number" && Number.isFinite(c.years) && c.years >= 2 && !totalText) {
    totalText = safeFormatEventMoney(c.salary * c.years);
  }

  // 補足行は最大1〜2節の簡潔な1行テキストへ整形（空なら表示しない）
  leftoverNotes.forEach(n => {
    if (n && !noteParts.includes(n)) noteParts.push(n);
  });
  const note = noteParts.filter(Boolean).join(" / ");

  // メリット・リスクバッジ抽出
  const badges = [];
  const pushBadge = (text, cls) => {
    if (!text || badges.some(b => b.text === text)) return;
    if (badges.length < 4) badges.push({ text, cls });
  };

  if (isInsufficient) pushBadge("資金不足", "badge-danger");
  else if (isExplicitDisabled) pushBadge(c.disabledReason ? String(c.disabledReason) : "選択不可", "badge-danger");

  if (Array.isArray(c.badges)) {
    c.badges.forEach(b => {
      if (typeof b === "string" && b.trim()) pushBadge(b.trim(), "badge-neutral");
      else if (b && b.text) pushBadge(String(b.text), b.cls || "badge-neutral");
    });
  }
  if (Array.isArray(c.pros)) {
    c.pros.forEach(p => { if (p) pushBadge(String(p), "badge-positive"); });
  }
  if (Array.isArray(c.cons)) {
    c.cons.forEach(con => { if (con) pushBadge(String(con), "badge-warning"); });
  }

  if (cost > 0) {
    const costLabel = `費用 ${safeFormatEventMoney(cost)}`;
    const isHighCost = currentFunds > 0 && cost > currentFunds * 0.5 && !isInsufficient;
    pushBadge(costLabel, isInsufficient ? "badge-danger" : (isHighCost ? "badge-warning" : "badge-neutral"));
    if (isHighCost) pushBadge("資金注意", "badge-warning");
  }

  const parsedYearsNum = (() => {
    const m = String(yearsText || "").match(/(\d+)/);
    return m ? Number(m[1]) : (typeof c.years === "number" ? c.years : 0);
  })();
  const isExitChoice = Boolean(
    c.tone === "danger" ||
    c.tone === "exit" ||
    c.isExit ||
    (/(?:現役引退|引退する|引退へ|引退を受け入れ|引退を決断|セカンドキャリア|自由契約を選|自由契約へ|戦力外.*受け入れ|交渉決裂|断念|やり直す|削除する|すべて削除|履歴をクリア)/.test(rawLabel) &&
      !/撤回|取り消|続行|キャンセル/.test(rawLabel))
  );

  if (isExitChoice) {
    if (/引退|セカンドキャリア/.test(rawLabel)) pushBadge("キャリア終了", "badge-danger");
    else if (/自由契約/.test(rawLabel)) pushBadge("退団・自由契約", "badge-danger");
    else if (/撤退|辞退|断念|見送/.test(rawLabel)) pushBadge("見送り・撤退", "badge-danger");
    else pushBadge("要注意操作", "badge-danger");
  } else {
    if (parsedYearsNum >= 2) pushBadge(`複数年(${parsedYearsNum}年)`, "badge-special");
    else if (parsedYearsNum === 1 && ["contract", "fa", "transfer"].includes(phaseInfo.key)) pushBadge("単年契約", "badge-warning");

    if (/主力|レギュラー保証|エース|4番|守護神/.test(`${roleText} ${rawLabel}`)) pushBadge("主力・中核枠", "badge-positive");
    if (/高年俸|大型|年俸\s*[1-9]\d*億/.test(`${salaryText} ${rawLabel}`) || (typeof c.salary === "number" && c.salary >= 10000)) {
      pushBadge("大型・高年俸", "badge-special");
    }
    if (/出来高|インセンティブ/.test(rawLabel)) pushBadge("出来高条件", "badge-warning");
    if (/競争激化|競争が激|控え|育成|マイナー|降格/.test(rawLabel)) pushBadge("競争・立場注意", "badge-warning");
    if (/信頼低下|リスク|故障|ケガ.*リスク|減俸/.test(rawLabel) || /^▼/.test(diffText)) pushBadge("リスク注意", "badge-warning");
    if (/大幅増|昇格|支配下|オプトアウト|確定|保証/.test(rawLabel) || /^▲/.test(diffText)) pushBadge("好条件", "badge-positive");
  }

  let tone = "neutral";
  if (["neutral", "positive", "warning", "special", "exit"].includes(c.tone)) {
    tone = c.tone;
  } else if (isExitChoice) {
    tone = "exit";
  } else if (parsedYearsNum >= 2 || /MLB|ポスティング|FA宣言|FA行使|大型|メジャー契約/.test(rawLabel)) {
    tone = "special";
  } else if (badges.some(b => b.cls === "badge-positive") && !badges.some(b => b.cls === "badge-warning")) {
    tone = "positive";
  } else if (badges.some(b => b.cls === "badge-warning") || /保留|再交渉/.test(rawLabel)) {
    tone = "warning";
  }

  const hasAnySpec = Boolean(salaryText || yearsText || totalText || roleText || diffText);
  return {
    title,
    headTag,
    salaryText,
    yearsText,
    totalText,
    diffText,
    roleText,
    hasAnySpec,
    badges,
    note,
    tone,
    isExitChoice,
    isDisabled,
    rawLabel
  };
}

function triggerEvent(evData) {
  evData = typeof formatEventForRole === "function" ? formatEventForRole(evData) : evData;
  evData = evData && typeof evData === "object" ? evData : { title: "イベント", text: "", choices: [] };
  return new Promise((resolve) => {
    const choices = Array.isArray(evData.choices) ? evData.choices : [];
    const currentFundsRaw = typeof getFunds === "function" ? getFunds() : 0;
    const currentFunds = typeof currentFundsRaw === "number" && Number.isFinite(currentFundsRaw) ? currentFundsRaw : 0;

    // サクサク進行モード：選択肢が1つだけの単発確認モーダル（ドラフト指名・支配下昇格・開幕メジャー・順位縛り・アマ年度成績を除く）を自動通過
    if (isFastForwardMode && choices.length === 1 && !evData.forceShow) {
      const c0 = choices[0] && typeof choices[0] === "object" ? choices[0] : { label: String(choices[0] ?? "OK"), value: true };
      const c0Cost = typeof c0.cost === "number" && Number.isFinite(c0.cost) ? c0.cost : 0;
      const isProtectedMilestone = /ドラフト会議.*指名|競合ドラフト1位|支配下.*昇格|支配下選手登録|スプリングトレーニング.*開幕|開幕メジャー|順位縛り発動|大学\d+年.*成績|社会人\d+年目.*成績|独立L.*\d+年目|独立リーグ.*\d+年目|年俸調停.*結果|チャレンジ達成|キューバ|NPB2軍参入/.test(evData.title || "");
      if (c0Cost <= currentFunds && !c0.disabled && !isProtectedMilestone) {
        pushGameToast(evData.title || "📋 イベント通過", evData.text || evData.html || "");
        setTimeout(() => {
          const result = c0.action ? c0.action() : c0.value;
          resolve(result);
        }, 16);
        return;
      }
    }

    const phaseInfo = detectEventPhaseInfo(evData);
    const modalContent = document.querySelector("#eventModal .modal-content");
    if (modalContent) {
      modalContent.classList.toggle("modal-wide", Boolean(evData.wide));
      modalContent.classList.remove("event-tone-neutral", "event-tone-positive", "event-tone-warning", "event-tone-special");
      modalContent.classList.add(`event-tone-${phaseInfo.tone}`);
    }

    const phaseRow = document.getElementById("eventPhaseRow");
    const phaseLbl = document.getElementById("eventPhaseLabel");
    if (phaseRow && phaseLbl) {
      phaseLbl.textContent = `${phaseInfo.icon} ${phaseInfo.label}`;
      phaseRow.style.display = "flex";
    }

    const hasPaidChoice = choices.some(c => c && typeof c.cost === "number" && Number.isFinite(c.cost) && c.cost > 0);
    const titleEl = document.getElementById("eventTitle");
    if (titleEl) {
      titleEl.innerText = evData.title !== undefined && evData.title !== null ? String(evData.title) : "";
    }

    const summaryEl = document.getElementById("eventSpecSummary");
    const summaryItems = buildEventSummarySpecItems(evData, phaseInfo, currentFunds, hasPaidChoice);
    if (summaryEl) {
      if (summaryItems.length > 0) {
        const itemsHtml = summaryItems.map(it => {
          const toneCls = it.tone === "positive" ? "is-positive" : (it.tone === "warning" ? "is-warning" : (it.tone === "special" ? "is-special" : ""));
          return `<div class="event-spec-kv"><span class="event-spec-k">${escapeEventModalHtml(it.label)}</span><span class="event-spec-v ${toneCls}">${escapeEventModalHtml(it.value)}</span></div>`;
        }).join("");
        summaryEl.innerHTML = `<div class="event-spec-summary-head"><span>📋 状況・条件サマリー</span></div><div class="event-spec-summary-grid">${itemsHtml}</div>`;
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
        textEl.innerText = (hasPaidChoice && summaryItems.length === 0)
          ? `${bodyTxt}\n\n💰 現在の所持金: ${safeFormatEventMoney(currentFunds)}`.trim()
          : bodyTxt;
      }
    }

    const choicesContainer = document.getElementById("eventChoices");
    if (choicesContainer) {
      choicesContainer.innerHTML = "";
      const parsedChoices = choices.map(ch => parseChoiceCardData(ch, evData, phaseInfo, currentFunds));
      const offerCardsCount = parsedChoices.filter(p => p.hasAnySpec).length;
      const isComparisonModal = offerCardsCount >= 2;
      const useDiffCol = isComparisonModal && parsedChoices.some(p => Boolean(p.diffText));

      parsedChoices.forEach((parsed, idx) => {
        const rawChoice = choices[idx] && typeof choices[idx] === "object"
          ? choices[idx]
          : { label: parsed.rawLabel, value: choices[idx] };
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `modal-choice-btn choice-tone-${parsed.tone}`;
        if (parsed.rawLabel) {
          btn.title = parsed.rawLabel;
        }

        const headTagHtml = parsed.headTag
          ? `<span class="choice-head-tag ${parsed.isExitChoice ? "is-exit" : (parsed.tone === "special" ? "is-special" : "")}">${escapeEventModalHtml(parsed.headTag)}</span>`
          : "";
        const headHtml = `<div class="choice-row-head"><span class="choice-title">${escapeEventModalHtml(parsed.title)}</span>${headTagHtml}</div>`;

        let specGridHtml = "";
        const showSpecGrid = parsed.hasAnySpec && (isComparisonModal || [parsed.salaryText, parsed.yearsText, parsed.totalText, parsed.roleText, parsed.diffText].filter(Boolean).length >= 2);
        if (showSpecGrid) {
          const cells = [];
          if (isComparisonModal || parsed.salaryText) {
            cells.push({ lbl: "提示年俸", val: parsed.salaryText || "—" });
          }
          if (isComparisonModal || parsed.yearsText) {
            cells.push({ lbl: "契約年数", val: parsed.yearsText || "—" });
          }
          if (useDiffCol || parsed.diffText) {
            const dCls = /^▲|^\+/.test(parsed.diffText) ? "is-up" : (/^▼|^-/.test(parsed.diffText) ? "is-down" : "");
            cells.push({ lbl: "年俸増減", val: parsed.diffText || "—", cls: dCls });
          } else if (isComparisonModal || parsed.totalText) {
            cells.push({ lbl: "契約総額", val: parsed.totalText || "—" });
          }
          if (isComparisonModal || parsed.roleText) {
            cells.push({ lbl: "期待役割", val: parsed.roleText || "—" });
          }
          const colsCls = cells.length === 2 ? "cols-2" : (cells.length === 3 ? "cols-3" : "");
          const cellsHtml = cells.map(cell => {
            const valCls = cell.val === "—" ? "is-muted" : (cell.cls || "");
            return `<div class="choice-spec-item"><span class="choice-spec-lbl">${escapeEventModalHtml(cell.lbl)}</span><span class="choice-spec-val ${valCls}">${escapeEventModalHtml(cell.val)}</span></div>`;
          }).join("");
          specGridHtml = `<div class="choice-spec-grid ${colsCls}">${cellsHtml}</div>`;
        } else if (parsed.hasAnySpec) {
          // 単一項目のみの場合はバッジ群へ統合
          if (parsed.salaryText) parsed.badges.unshift({ text: `年俸 ${parsed.salaryText}`, cls: "badge-special" });
          if (parsed.yearsText) parsed.badges.unshift({ text: parsed.yearsText, cls: "badge-neutral" });
          if (parsed.diffText) parsed.badges.unshift({ text: parsed.diffText, cls: /^▲|^\+/.test(parsed.diffText) ? "badge-positive" : (/^▼|^-/.test(parsed.diffText) ? "badge-warning" : "badge-neutral") });
          if (parsed.roleText) parsed.badges.unshift({ text: parsed.roleText, cls: "badge-neutral" });
        }

        const badgeRowHtml = parsed.badges.length > 0
          ? `<div class="choice-badge-row">${parsed.badges.map(b => `<span class="choice-badge ${b.cls}">${escapeEventModalHtml(b.text)}</span>`).join("")}</div>`
          : "";

        const metaHtml = (specGridHtml || badgeRowHtml)
          ? `<div class="choice-row-meta">${specGridHtml}${badgeRowHtml}</div>`
          : "";

        const noteHtml = parsed.note
          ? `<div class="choice-row-note">${escapeEventModalHtml(parsed.note)}</div>`
          : "";

        btn.innerHTML = `${headHtml}${metaHtml}${noteHtml}`;

        if (parsed.isDisabled) {
          btn.disabled = true;
        } else {
          btn.onclick = () => {
            document.getElementById("eventModal").style.display = "none";
            const result = typeof rawChoice.action === "function" ? rawChoice.action() : rawChoice.value;
            resolve(result);
          };
        }
        choicesContainer.appendChild(btn);
      });
    }

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    document.getElementById("eventModal").style.display = "flex";
  });
}

function showAlertModal(title, text, btnLabel = "OK") {
  return triggerEvent({
    title,
    text,
    choices: [{ label: btnLabel, value: true }]
  });
}

function showConfirmModal(title, text, okLabel = "はい", cancelLabel = "いいえ") {
  return triggerEvent({
    title,
    text,
    choices: [
      { label: okLabel, value: true },
      { label: cancelLabel, value: false }
    ]
  });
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
  } else {
    isFailure = /失敗|アクシデント|離脱|ダウン|低下|裏目|落として|崩し|炎上|悪化|スランプ|痛め|不振|絶不調|重荷|空回り|おろそか|迷走|失って|オーバーウェイト|痛感|悔や|見送り|却下/.test(txt)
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
      { value: "powerPitcher",    title: "🔥 速球派",      desc: "球速○・剛速球型" },
      { value: "controlPitcher",  title: "🎯 技巧派",      desc: "制球と守備○" },
      { value: "sinkerAce",       title: "🌀 軟投派",      desc: "変化球○・多彩な球種" },
      { value: "ironman",         title: "💪 本格派",      desc: "スタミナと回復○" },
      { value: "doctorK",         title: "⚡ ドクターK型", desc: "球速と変化球○" },
      { value: "allRoundPitcher", title: "⚖️ バランス型",  desc: "総合力○・万能型" }
    ];
  }
  return [
    { value: "slugger",    title: "💥 スラッガー",         desc: "パワー○・長距離砲" },
    { value: "contact",    title: "🏏 アベレージヒッター", desc: "ミートと選球眼○" },
    { value: "speedstar",  title: "🏃 スピードスター",     desc: "走力○・盗塁と守備範囲" },
    { value: "defender",   title: "🛡️ 守備職人",           desc: "守備と肩力○" },
    { value: "athlete",    title: "🌟 アスリート",         desc: "身体能力○・走攻守型" },
    { value: "allRounder", title: "⚖️ バランス型",         desc: "総合力○・万能型" }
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
    } else if (noticeEl && !isLeftThrow) {
      noticeEl.style.display = "none";
      noticeEl.innerText = "";
    }
  }
  renderCreatePosCards();
  if (typeof renderCreatePreview === "function") renderCreatePreview();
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
    titleEl.innerText = `${pInfo.name} × ${tInfo.name}${wSuffix}`;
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

function initCreateScreenCards() {
  ensureCreateScreenExtensions();
  renderCreatePosCards();
  renderCreatePitchFormCards();
  const posSelect = document.getElementById("inputPosition");
  const pData = posSelect ? posData[posSelect.value] : null;
  const isP = Boolean(pData && pData.isPitcher);
  renderCreateTypeCards(isP);
  renderCreateWeaknessCards(isP);
  renderCreatePreview();
}

function randomizeCreatePlayer() {
  const natSelect = document.getElementById("inputNationality");
  const nameInput = document.getElementById("inputName");
  const posSelect = document.getElementById("inputPosition");
  const typeSelect = document.getElementById("inputType");
  const weakSelect = document.getElementById("inputWeakness");

  if (natSelect && natSelect.options.length > 0) {
    const natIdx = Math.floor(Math.random() * natSelect.options.length);
    natSelect.selectedIndex = natIdx;
    if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();
  }
  const natVal = natSelect ? natSelect.value : "JPN";
  if (nameInput) {
    if (natVal === "DOM" || natVal === "VEN" || natVal === "CUB") {
      const latamFirst = ["フアン", "フリオ", "カルロス", "ルイス", "ミゲル", "ロナルド", "ホセ", "ラファエル", "フェルナンド", "エリアス", "ヨルダン", "アロルディス"];
      const latamLast = ["ソト", "ロドリゲス", "コレア", "アクーニャ", "タティス", "ゲレーロ", "マルティネス", "アルトゥーベ", "ペレス", "カブレラ", "アルバレス", "チャップマン"];
      nameInput.value = `${latamFirst[Math.floor(Math.random() * latamFirst.length)]}・${latamLast[Math.floor(Math.random() * latamLast.length)]}`;
    } else {
      nameInput.value = typeof generateRandomPlayerName === "function" ? generateRandomPlayerName(natVal) : "";
    }
  }
  if (posSelect && posSelect.options.length > 0) {
    const posIdx = Math.floor(Math.random() * posSelect.options.length);
    posSelect.selectedIndex = posIdx;
    onPositionSelectChange();
  }
  const throwsSelect = document.getElementById("inputThrows");
  if (throwsSelect) {
    throwsSelect.value = Math.random() < 0.28 ? "L" : "R";
  }
  const batsSelect = document.getElementById("inputBats");
  if (batsSelect) {
    const isLeftThrow = throwsSelect && throwsSelect.value === "L";
    const rBat = Math.random();
    batsSelect.value = isLeftThrow
      ? (rBat < 0.78 ? "L" : (rBat < 0.90 ? "S" : "R"))
      : (rBat < 0.56 ? "R" : (rBat < 0.88 ? "L" : "S"));
  }
  const formSelect = document.getElementById("inputPitchForm");
  if (formSelect) {
    const rForm = Math.random();
    formSelect.value = rForm < 0.45 ? "THREE_QUARTER" : (rForm < 0.80 ? "OVER" : (rForm < 0.94 ? "SIDE" : "UNDER"));
  }
  if (typeof onThrowsOrBatsChange === "function") onThrowsOrBatsChange();
  if (typeof onPitchFormSelectChange === "function") onPitchFormSelectChange();
  if (typeSelect && typeSelect.options.length > 0) {
    typeSelect.selectedIndex = Math.floor(Math.random() * typeSelect.options.length);
  }
  if (weakSelect && weakSelect.options.length > 0) {
    weakSelect.selectedIndex = Math.floor(Math.random() * weakSelect.options.length);
  }
  const pData = posSelect ? posData[posSelect.value] : null;
  const isP = Boolean(pData && pData.isPitcher);
  renderCreateTypeCards(isP);
  renderCreateWeaknessCards(isP);
  renderCreatePreview();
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
    `;
  } else {
    typeSelect.innerHTML = `
      <option value="slugger">スラッガー（パワー特化・長距離砲）</option>
      <option value="contact">アベレージヒッター（ミート・選球眼重視）</option>
      <option value="speedstar">スピードスター（走力特化・盗塁＆広い守備範囲）</option>
      <option value="defender">守備職人（守備力・肩力特化）</option>
      <option value="athlete">アスリート（身体能力重視・走攻守の素材型）</option>
      <option value="allRounder">バランス型（弱点の少ない万能タイプ）</option>
    `;
  }
  if (Array.from(typeSelect.options).some(o => o.value === prevType)) {
    typeSelect.value = prevType;
  }
  const pfGroup = document.getElementById("pitchFormGroup");
  if (pfGroup) {
    pfGroup.style.display = isP ? "block" : "none";
  }
  renderCreatePosCards();
  renderCreatePitchFormCards();
  renderCreateTypeCards(isP);
  renderCreateWeaknessCards(isP);
  renderCreatePreview();
}

function renderNpbStandingsHtml(standingsObj, collapsible = false) {
  if (!standingsObj || (!Array.isArray(standingsObj.C) && !Array.isArray(standingsObj.P))) return "";
  const buildLeagueTable = (leagueTitle, headerBg, rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return "";
    const trHtml = rows.map((r, idx) => {
      const rowBg = r.isPlayerTeam ? "background:#eff6ff; font-weight:700;" : (idx % 2 === 1 ? "background:#f8fafc;" : "");
      const borderBottom = idx === 2 ? "border-bottom:2px dashed #94a3b8;" : "border-bottom:1px solid #e2e8f0;";
      const meTag = r.isPlayerTeam ? ` <span style="color:#1d4ed8; font-size:10px;">★自球団</span>` : "";
      return `
        <tr style="${rowBg} ${borderBottom}">
          <td style="padding:5px 4px; text-align:center; font-weight:700;">${r.rank}</td>
          <td style="padding:5px 4px;">
            <span style="display:inline-block; padding:1px 6px; border-radius:4px; color:#fff; background:${r.bg || "#334155"}; font-size:11px; font-weight:700;">${r.name}</span>${meTag}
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

function showSeasonSummaryModal(yearPlayed, teamPlayedName, stats1, stats2, monthlyStats, teamLogHtml, titlesWon, salaryPreview = null) {
  let html = "";
  const isP = Boolean(player.isPitcher);

  const isMlbReport = player.leagueMode === "MLB";
  const majorLabel = isMlbReport ? "MLB" : "1軍";
  const minorLabel = isMlbReport
    ? `マイナー(${(Array.isArray(player.mlbMinorSeasonHistory) && player.mlbMinorSeasonHistory.length > 0) ? player.mlbMinorSeasonHistory.join("→") : (typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "3A")})`
    : "2軍";

  html += `<div class="season-summary-card">`;
  html += `<div style="font-weight:700; color:#1e40af; margin-bottom:4px;">【年間成績】（${teamPlayedName}）</div>`;
  if (isP) {
    const pr1 = calcPitcherRates(stats1);
    if (stats1.g > 0) {
      html += `${majorLabel}登板: <b>${stats1.g}試合</b>（先発${stats1.gs || 0}） / <b>${stats1.w}勝${stats1.l}敗</b> ${stats1.hld}H ${stats1.sv}S / <b>${formatInnings(stats1.ipOuts)}回</b> <b>${stats1.so}奪三振</b><br>`;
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
      html += `打率: <b>${r1.avg}</b> ｜ 出塁率: <b>${r1.obp}</b> ｜ 長打率: <b>${r1.slg}</b> ｜ OPS: <b>${r1.ops}</b>`;
      html += `<br>盗塁成功率: ${sbPctTxt1}${warBdTxt1}`;
    } else {
      const r2 = calcRates(stats2);
      html += `${majorLabel}出場なし（${minorLabel}: <b>${stats2.g}試合</b> / ${stats2.ab}打数 ${stats2.h}安打 ${stats2.hr}本塁打 / 打率 <b>${r2.avg}</b>）`;
    }
  }
  if (teamLogHtml) {
    html += `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1;">${teamLogHtml}</div>`;
  }
  if (titlesWon && titlesWon.length > 0) {
    const titleNames = titlesWon.map(t => t.name).join("・");
    html += `<div style="margin-top:4px; color:#b45309; font-weight:700;">👑 獲得タイトル: ${titleNames}</div>`;
  }
  const seasonInjG = player.seasonInjuryGames || 0;
  const remInjG = player.injuryGamesLeft || 0;
  const injStatusText = (seasonInjG > 0 || remInjG > 0)
    ? `<span style="color:#c53030; font-weight:700;">今季 ${seasonInjG}試合離脱${remInjG > 0 ? `（現在も負傷中・残り約${remInjG}試合）` : ""}</span>`
    : `<span style="color:#047857; font-weight:700;">なし（全試合健康）</span>`;
  html += `<div style="margin-top:4px; font-size:13px;">🏥 <b>ケガ・離脱:</b> ${injStatusText}</div>`;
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
    html += `</div>`;
  }
  html += `</div>`;

  if (monthlyStats && monthlyStats.length > 0 && stats1.g > 0) {
    html += `<div style="font-weight:700; color:#0f2942; margin-bottom:4px; font-size:13px;">【月別成績（1軍）】</div>`;
    html += `<div class="stat-table-wrap"><table style="margin-top:0;"><thead><tr>`;
    if (isP) {
      html += `<th>月</th><th>登板</th><th>勝</th><th>敗</th><th>H</th><th>S</th><th>投球回</th><th>奪三振</th><th>防御率</th>`;
      html += `</tr></thead><tbody>`;
      monthlyStats.forEach(ms => {
        html += `<tr>`;
        html += `<td><b>${ms.monthNo}ヶ月目</b></td>`;
        html += `<td>${ms.g}</td><td>${ms.w}</td><td>${ms.l}</td><td>${ms.hld}</td><td>${ms.sv}</td><td>${formatInnings(ms.ipOuts)}</td><td>${ms.so}</td><td><b>${ms.era}</b></td>`;
        html += `</tr>`;
      });
    } else {
      html += `<th>月</th><th>試合</th><th>打数</th><th>安打</th><th>本塁打</th><th>打点</th><th>盗塁</th><th>打率</th>`;
      html += `</tr></thead><tbody>`;
      monthlyStats.forEach(ms => {
        html += `<tr>`;
        html += `<td><b>${ms.monthNo}ヶ月目</b></td>`;
        html += `<td>${ms.g}</td><td>${ms.ab}</td><td>${ms.h}</td><td>${ms.hr}</td><td>${ms.rbi}</td><td>${ms.sb}</td><td><b>${ms.avg}</b></td>`;
        html += `</tr>`;
      });
    }
    html += `</tbody></table></div>`;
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

  const summaryChoices = [];
  if (!player.petitionUsedThisYear && !player.isRetired) {
    summaryChoices.push({ label: player.leagueMode === "NPB" ? "🗣️ 球団・監督へ要望（直訴）する（コンバート・起用法・ポスティング）" : "🗣️ 球団・監督へ要望（直訴）する（コンバート・起用法）", value: "petition" });
  }
  summaryChoices.push({ label: player.isRetired ? "🎤 現役引退・セカンドキャリアへ進む" : "➡️ オフシーズン（契約更改）へ進む", value: "next" });

  return triggerEvent({
    title: `📊 ${yearPlayed}年 シーズン成績レポート`,
    html,
    wide: true,
    choices: summaryChoices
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
}

function onNationalitySelectChange() {
  const nat = document.getElementById("inputNationality")?.value || "JPN";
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
}

function renderAmateurUI() {
  updateAmateurStatsDisplay();

  const resKey = player.injuryResilience || "C";
  const resInfo = (typeof injuryResilienceData !== "undefined" && injuryResilienceData[resKey]) ? injuryResilienceData[resKey] : { rank: "C", label: "普通" };
  document.getElementById("amatPlayerSub").innerText = `${player.name} (${player.posName}) / ${formatPlayerThrowsBats(player)} / 素質: ${player.type} / ケガ耐性: ${resInfo.rank} (${resInfo.label})`;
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
    actionArea.innerHTML = `
      <div style="background: #fffaf0; border: 2px solid ${decData.borderColor}; padding: 18px; border-radius: 10px; text-align: center;">
        <h3 style="color: ${decData.titleColor}; margin-bottom: 8px;">${decData.headerTitle}</h3>
        <p style="margin-bottom: 14px; color: #4a5568; line-height: 1.55; font-size: 13.5px;">${decData.headerDesc}</p>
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
    const ok = await showConfirmModal(
      "🔄 最初からやり直す",
      "本当に最初からやり直しますか？\n現在のプレイデータ（およびオートセーブ）はすべて失われます。",
      "やり直す",
      "キャンセル"
    );
    if (ok) {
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
      const nameEl = document.getElementById("inputName");
      if (nameEl) nameEl.value = "";
      const posEl = document.getElementById("inputPosition");
      if (posEl) posEl.value = "SS";
      const natEl = document.getElementById("inputNationality");
      if (natEl) natEl.value = "JPN";
      const weakEl = document.getElementById("inputWeakness");
      if (weakEl) weakEl.value = "none";
      const throwsEl = document.getElementById("inputThrows");
      if (throwsEl) throwsEl.value = "R";
      const batsEl = document.getElementById("inputBats");
      if (batsEl) batsEl.value = "R";
      const pitchFormEl = document.getElementById("inputPitchForm");
      if (pitchFormEl) pitchFormEl.value = "THREE_QUARTER";
      const chalModeEl = document.getElementById("inputChallengeMode");
      if (chalModeEl) {
        chalModeEl.checked = false;
        chalModeEl.dispatchEvent(new Event("change"));
      }
      const chalTargetEl = document.getElementById("inputChallengeTarget");
      if (chalTargetEl) {
        chalTargetEl.disabled = true;
        chalTargetEl.style.opacity = "0.6";
        if (chalTargetEl.options.length > 0) chalTargetEl.selectedIndex = 0;
      }
      const agentPolicyEl = document.getElementById("inputAgentPolicy");
      if (agentPolicyEl) agentPolicyEl.value = "BALANCED";
      if (typeof onPositionSelectChange === "function") onPositionSelectChange();
      if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();
      if (typeof onWeaknessSelectChange === "function") onWeaknessSelectChange();
      if (typeof onThrowsOrBatsChange === "function") onThrowsOrBatsChange();
      if (typeof onPitchFormSelectChange === "function") onPitchFormSelectChange();
      if (typeof initCreateScreenCards === "function") initCreateScreenCards();
      if (typeof switchMobileProTab === "function") switchMobileProTab("home");
      if (typeof switchTab === "function") switchTab("1軍");
      renderResumeBanner();
      renderArchiveSection();
    }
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
  const nameEl = document.getElementById("inputName");
  if (nameEl) nameEl.value = "";
  const thrEl = document.getElementById("inputThrows");
  if (thrEl) thrEl.value = "R";
  const batEl = document.getElementById("inputBats");
  if (batEl) batEl.value = "R";
  const pfEl = document.getElementById("inputPitchForm");
  if (pfEl) pfEl.value = "THREE_QUARTER";
  const posEl = document.getElementById("inputPosition");
  if (posEl) posEl.value = "SS";
  const natEl = document.getElementById("inputNationality");
  if (natEl) natEl.value = "JPN";
  const weakEl = document.getElementById("inputWeakness");
  if (weakEl) weakEl.value = "none";
  const chalModeRetEl = document.getElementById("inputChallengeMode");
  if (chalModeRetEl) {
    chalModeRetEl.checked = false;
    chalModeRetEl.dispatchEvent(new Event("change"));
  }
  const chalTargetRetEl = document.getElementById("inputChallengeTarget");
  if (chalTargetRetEl) {
    chalTargetRetEl.disabled = true;
    chalTargetRetEl.style.opacity = "0.6";
    if (chalTargetRetEl.options.length > 0) chalTargetRetEl.selectedIndex = 0;
  }
  const agentPolicyRetEl = document.getElementById("inputAgentPolicy");
  if (agentPolicyRetEl) agentPolicyRetEl.value = "BALANCED";
  if (typeof onThrowsOrBatsChange === "function") onThrowsOrBatsChange();
  if (typeof onPitchFormSelectChange === "function") onPitchFormSelectChange();
  if (typeof onPositionSelectChange === "function") onPositionSelectChange();
  if (typeof onNationalitySelectChange === "function") onNationalitySelectChange();
  if (typeof onWeaknessSelectChange === "function") onWeaknessSelectChange();
  if (typeof initCreateScreenCards === "function") initCreateScreenCards();
  if (typeof switchMobileProTab === "function") switchMobileProTab("home");
  if (typeof switchTab === "function") switchTab("1軍");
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
    "MVP": "MVP", "MVP(MLB)": "MVP", "新人王": "新", "新人王(MLB)": "新",
    "B9": "B9", "B9(DH)": "B9(DH)", "SS": "SS", "SS(DH)": "SS(DH)",
    "GG": "GG", "GG(MLB)": "GG",
    "首位打者": "首", "本塁打王": "本", "打点王": "打", "盗塁王": "盗", "最高出塁率": "出",
    "首位打者(MLB)": "首", "本塁打王(MLB)": "本", "打点王(MLB)": "打", "盗塁王(MLB)": "盗", "最高出塁率(MLB)": "出",
    "2軍首位打者": "2首", "2軍本塁打王": "2本", "2軍打点王": "2打", "2軍盗塁王": "2盗",
    "最優秀防御率": "防", "最多勝利": "勝", "最多奪三振": "振", "最高勝率": "率", "最多セーブ": "S", "最優秀中継ぎ": "H", "沢村賞": "沢",
    "最優秀防御率(MLB)": "防", "最多勝利(MLB)": "勝", "最多奪三振(MLB)": "振", "最多セーブ(MLB)": "S", "最優秀救援(MLB)": "救", "サイ・ヤング賞": "CY",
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
  const avgStat = keys.length > 0 ? Math.floor(keys.reduce((acc, k) => acc + (s[k] || 0), 0) / keys.length) : 0;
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
      const kboFaReq = is4YrCol ? 7 : 8;
      lines.push({ k: "現在の立場", v: `🇰🇷 KBO ローカル枠（在籍 ${yrs}年目）` });
      lines.push({ k: "国内移籍", v: yrs >= kboFaReq ? "国内FA権取得済：KBO他球団と交渉可能" : `在籍${kboFaReq}年でKBO FA権取得（現在あと${Math.max(1, kboFaReq - yrs)}年・FAランクA〜C補償あり）` });
      lines.push({
        k: "海外移籍",
        v: p.militaryStatus === "PENDING"
          ? "兵役未了のため完了・特例免除までポスティング不可"
          : (yrs >= 7 ? "ポスティング資格あり（球団承認でMLB・NPB挑戦可）" : `在籍7年でポスティング移籍解禁（現在あと${Math.max(1, 7 - yrs)}年）`)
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
      const cpblFaReq = is4YrCol ? 8 : 9;
      lines.push({ k: "現在の立場", v: `🇹🇼 CPBL ${p.hasCpblDomesticForeignExempt ? "羅力條款(本土洋將)" : "ローカル枠"}（一軍在籍 ${yrs}年）` });
      lines.push({ k: "国内移籍", v: yrs >= cpblFaReq ? "国内FA権取得済：CPBL他球団と自由交渉可能" : `一軍在籍${cpblFaReq}年で国内FA権取得（現在あと${Math.max(1, cpblFaReq - yrs)}年・60人保留外でノンテンダー移籍も可）` });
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
      const remEx = Math.max(1, 8 - (p.npbImportYears || 0));
      lines.push({ k: "現在の立場", v: `🌏 NPB 外国人枠（${p.isIkusei ? "育成" : "支配下"}）` });
      lines.push({ k: "国内移籍", v: "契約満了（自由契約）後、NPB他球団からオファーがあれば移籍可能" });
      lines.push({ k: "海外移籍", v: "ポスティング不要で、オフにMLB・KBO・CPBLへ移籍可能" });
      lines.push({ k: "特例", v: `NPBで通算8年プレーすると「日本人枠（FA権）」扱いへ移行（あと${remEx}年）` });
    } else {
      const isIk = Boolean(p.isIkusei);
      lines.push({ k: "現在の立場", v: `🇯🇵 NPB ローカル枠（${isIk ? "育成選手" : "支配下登録"}）` });
      lines.push({ k: "国内移籍", v: isIk ? "7月末までに支配下登録を目指す（3年経過で自由契約・再契約判定）" : "国内FA権取得で他球団と交渉可（1軍負傷時は最大60日の故障者特例あり）" });
      lines.push({ k: "海外移籍", v: isIk ? "支配下昇格後にポスティング／海外FA資格が進行" : "海外FA権取得、または球団承認によるポスティングでMLB等へ挑戦可能" });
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
  triggerEvent({
    title: "📋 現在の移籍ルール・契約枠ガイド",
    html: `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; text-align:left;">${listHtml}</div>`,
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

  // 1. 育成選手で7月末期限（チーム約70〜99試合）が近い場合
  if (player.isIkusei && player.leagueMode === "NPB" && teamG >= 60 && teamG < 100) {
    return { text: "⚠️ 支配下登録期限（7月末）まであとわずか！", cls: "is-alert" };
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
          bestNear = { rem, text: `🎯 通算${t}${m.unit}まであと${rem}！` };
        }
        break;
      }
    }
  }
  if (bestNear) {
    return { text: bestNear.text, cls: "is-hot" };
  }

  // 3. 2軍（またはマイナー）で好成績
  if ((c1.g || 0) === 0 || player.isIkusei || player.mlbRosterStatus === "MINORS") {
    if (!player.isPitcher && (c2.ab || 0) >= 20) {
      const ops2 = parseFloat(calcRates(c2).ops) || 0;
      if (ops2 >= 0.800) {
        return { text: `👀 ファーム絶好調（OPS ${ops2.toFixed(3)}）！1軍昇格まであと一歩`, cls: "is-hot" };
      }
    } else if (player.isPitcher && (c2.ipOuts || 0) >= 30) {
      const era2 = parseFloat(calcPitcherRates(c2).era);
      if (!isNaN(era2) && era2 <= 2.50) {
        return { text: `👀 ファーム無双中（防御率 ${era2.toFixed(2)}）！1軍昇格まであと一歩`, cls: "is-hot" };
      }
    }
  }

  // 4. 絶好調・終盤Aクラス争い・タイトル圏内・シーズン佳境
  if (player.conditionIdx === 0) {
    return { text: "🔥 絶好調モード！この勢いで一気に成績を伸ばそう", cls: "is-hot" };
  }
  if (teamG >= seasonMaxG - 30 && teamG < seasonMaxG) {
    if ((player.lastTeamRank || 4) <= 3) {
      return { text: "🏆 シーズン最終盤・Aクラス＆ポストシーズン争い佳境！", cls: "is-hot" };
    }
    return { text: `⚡ シーズン最終盤（残り約${seasonMaxG - teamG}試合）！駆け抜けよう`, cls: "" };
  }
  if ((c1.g || 0) > 0) {
    if (!player.isPitcher) {
      const r1 = calcRates(c1);
      if ((c1.ab || 0) >= 80 && (parseFloat(r1.avg) >= 0.310 || (c1.hr || 0) >= 20)) {
        return { text: "✨ タイトル圏内の好ペース！次月もこの調子で", cls: "is-hot" };
      }
    } else if ((c1.ipOuts || 0) >= 90) {
      const era1 = parseFloat(calcPitcherRates(c1).era);
      if (!isNaN(era1) && era1 <= 2.30) {
        return { text: "✨ 圧巻の投球でタイトル圏内！次月も期待", cls: "is-hot" };
      }
    }
  }
  if (teamG === 0) {
    return { text: "⚾ 新シーズン開幕準備完了！Spaceキー or タップで進めよう", cls: "" };
  }
  return { text: "▶ あと1ヶ月進めてシーズンの行方を見届けよう", cls: "" };
}

function updateNextActionTicker() {
  const info = getNextActionTickerInfo();
  const els = [
    document.getElementById("nextActionTicker"),
    document.getElementById("mobileNextActionTicker")
  ];
  els.forEach((el, idx) => {
    if (!el) return;
    if (!info || currentPhase !== "pro" || player.isRetired) {
      el.style.display = "none";
      return;
    }
    el.style.display = "block";
    el.textContent = info.text;
    el.className = (idx === 0 ? "next-action-ticker" : "mobile-next-action-ticker") + (info.cls ? ` ${info.cls}` : "");
  });
}

function updateUI() {
  if (typeof player === "undefined" || !player) return;
  if (typeof ensureIkuseiState === "function") ensureIkuseiState(player);
  syncProHeaderDetailsState();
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
  }
  const showDraftLbl = player.leagueMode === "NPB" && player.draftRank;
  const draftLabel = (player.draftRank === "IKUSEI" && player.leagueMode === "NPB")
    ? `育成ドラフト / 背番号${player.uniformNumber} / `
    : (showDraftLbl ? `ドラフト${player.draftRank}位 / 背番号${player.uniformNumber} / ` : `背番号${player.uniformNumber} / `);
  const pitchLabel = player.isPitcher ? ` / 決め球: ${getSignaturePitch(player)}` : "";
  const handFormLabel = formatPlayerThrowsBats(player);
  const typeLabelEl = document.getElementById("playerTypeLabel");
  if (typeLabelEl) {
    typeLabelEl.innerText = `${draftLabel}${handFormLabel} / タイプ: ${player.type || "-"}${pitchLabel}`;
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
  ["retireBtn", "mobileRetireBtn"].forEach(btnId => {
    const rBtn = document.getElementById(btnId);
    if (!rBtn) return;
    rBtn.disabled = !canRetireNow;
    rBtn.style.opacity = canRetireNow ? "" : "0.45";
    rBtn.style.cursor = canRetireNow ? "" : "not-allowed";
    rBtn.classList.toggle("is-retire-reserved", isRetireReserved);
    if (btnId === "retireBtn") {
      rBtn.innerText = isRetireReserved ? "引退表明済" : "現役引退";
    } else {
      rBtn.innerText = isRetireReserved ? "引退予定" : "引退";
    }
    rBtn.title = canRetireNow
      ? (isRetireReserved ? "今季限りでの引退を表明済み（クリックで撤回可）" : "現役を引退する（シーズン中はシーズン終了時に引退）")
      : "現在は引退手続きできません";
  });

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
      tIdentityBadge.innerText = `🏟️ ${shortIdentity}`;
      tIdentityBadge.title = `${tInfo.name}｜${tProfUi.identity}（${tProfUi.needNote}）`;
    } else if (player.leagueMode === "MLB" && typeof getMlbTeamProfile === "function") {
      const mlbProfUi = getMlbTeamProfile(player.teamKey, player);
      tIdentityBadge.style.display = "inline-flex";
      tIdentityBadge.innerText = `${mlbProfUi.phaseIcon} ${mlbProfUi.phaseShort}・${mlbProfUi.marketLabel}`;
      tIdentityBadge.title = `${tInfo.name}｜フェーズ: ${mlbProfUi.phaseLabel} / 資金力: ${mlbProfUi.marketLabel}（クリックでMLB順位表・30球団情報を表示）`;
    } else if (player.leagueMode === "MLB" || player.leagueMode === "KBO" || player.leagueMode === "CPBL") {
      tIdentityBadge.style.display = "inline-flex";
      tIdentityBadge.innerText = `🏟️ ${player.leagueMode}順位表`;
      tIdentityBadge.title = `${tInfo.name}｜クリックで${player.leagueMode}順位表・球団情報を表示`;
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
  const multiYearSuffix = (player.isMultiYearContract && (player.contractYearsLeft || 0) >= 2)
    ? ` [複数年 残${player.contractYearsLeft}年]`
    : "";
  if (faBadge) {
    if (player.leagueMode === "MLB") {
      const srvY = typeof getMlbServiceYears === "function" ? getMlbServiceYears(player) : 0;
      const srvD = (typeof player.mlbServiceDays === "number" ? player.mlbServiceDays : 0) % 172;
      const totalSrvDays = typeof player.mlbServiceDays === "number" ? player.mlbServiceDays : srvY * 172;
      faPct = Math.min(100, Math.round((totalSrvDays / (6 * 172)) * 100));
      const isMajorActive = player.mlbRosterStatus === "MAJOR" || player.mlbRosterStatus === "MAJORS";
      const in40Short = player.mlbIlStatus !== "60_DAY" && (isMajorActive || (player.mlbHasReached40Man && player.mlbContractType !== "MINOR_INVITE"));
      const roster40StatusTxt = in40Short
        ? (isMajorActive ? "40人枠登録済（メジャー26人枠）" : `40人枠登録済（マイナー待機/${typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "3A"}）`)
        : `非40人枠（マイナー契約/${typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : "3A"}）`;
      let mlbFaNote = `ST ${srvY}年${srvD}日`;
      if (player.mlbRosterStatus === "MINORS" && srvY < 3) {
        const remMfa = Math.max(0, 7 - (player.mlbYearsCount || 1));
        mlbFaNote += remMfa === 0 ? " / マイナーFA可" : ` / マイナーFA残${remMfa}年`;
      } else if (srvY < 6) {
        mlbFaNote += ` / FAまで残${Math.max(1, 6 - srvY)}年`;
      } else {
        mlbFaNote += " / FA権有";
      }
      const optLeftDisp = typeof getMlbOptionsLeft === "function"
        ? getMlbOptionsLeft(player)
        : (typeof player.mlbOptionsRemaining === "number" ? player.mlbOptionsRemaining : 3);
      const optUsedBool = Boolean(player._mlbOptionUsedThisSeason || player.mlbOptionUsedThisYear);
      const optDemCount = player._mlbOptionDemotionsThisSeason || 0;
      const optTag = in40Short ? ` / 残OP ${optLeftDisp}回（${optUsedBool ? "今季使用済" : "今季未使用"}・今季降格 ${optDemCount}/5回）` : "";
      const consentTag = (typeof hasMlbMinorDemotionConsentRight === "function" ? hasMlbMinorDemotionConsentRight(player) : totalSrvDays >= 860)
        ? " / 🛡️ マイナー降格拒否権あり"
        : "";
      faBadge.innerText = `🇺🇸 MLB [${roster40StatusTxt}] ｜ ${mlbFaNote}${optTag}${consentTag}${multiYearSuffix}`;
      faBadge.title = `${roster40StatusTxt} | 残オプション: ${optLeftDisp}回（${optUsedBool ? "今季使用済" : "未使用"}・今季降格 ${optDemCount}/5回）${consentTag}`;
      faBadge.style.color = "#1e3a8a";
    } else if (player.leagueMode === "KBO") {
      const isForeignKbo = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "KBO") : true;
      if (player.isIkusei) {
        faBadge.innerText = `🇰🇷 育成枠 ｜ 支配下昇格でFA年数加算${multiYearSuffix}`;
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
        const is4YrColK = typeof isFourYearCollegeGradPlayer === "function"
          ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null)
          : Boolean(player.isFourYearCollegeGrad);
        const kboFaReq = is4YrColK ? 7 : 8;
        faPct = Math.min(100, Math.round((kboYrs / kboFaReq) * 100));
        const kboFaTxt = kboYrs >= kboFaReq ? "国内FA取得" : `国内FA: 残${Math.max(1, kboFaReq - kboYrs)}年`;
        const kboPostTxt = kboYrs >= 7 ? "ポスティング可" : `ポスティング: 残${Math.max(1, 7 - kboYrs)}年`;
        faBadge.innerText = `🇰🇷 ローカル枠 ｜ ${kboFaTxt} / ${kboPostTxt}${milTag}${multiYearSuffix}`;
      }
      faBadge.style.color = "#0f766e";
    } else if (player.leagueMode === "CPBL") {
      const isForeignCpbl = typeof isForeignPlayerInLeague === "function" ? isForeignPlayerInLeague(player, "CPBL") : true;
      if (player.isIkusei && isForeignCpbl) {
        faBadge.innerText = `🇹🇼 育成洋將 ｜ 831大限まで2軍調整${multiYearSuffix}`;
      } else if (player.isIkusei) {
        faBadge.innerText = `🇹🇼 自主培訓 ｜ 支配下昇格で年数加算${multiYearSuffix}`;
      } else if (isForeignCpbl) {
        const remLoree = Math.max(1, 9 - (player.cpblImportYears || 0));
        faPct = Math.min(100, Math.round(((player.cpblImportYears || 0) / 9) * 100));
        faBadge.innerText = `🇹🇼 外国人枠(831大限対象) ｜ オフ自由契約で移籍可（羅力條款まで残${remLoree}年）${multiYearSuffix}`;
      } else if (player.hasCpblDomesticForeignExempt) {
        faPct = 100;
        faBadge.innerText = `🇹🇼 羅力條款(本土洋將) ｜ 外国人枠免除・国内FA対象${multiYearSuffix}`;
      } else {
        const cpblYrs = player.cpblServiceYears || 0;
        const is4YrColC = typeof isFourYearCollegeGradPlayer === "function"
          ? isFourYearCollegeGradPlayer(player, typeof amateur !== "undefined" ? amateur : null)
          : Boolean(player.isFourYearCollegeGrad);
        const cpblFaReq = is4YrColC ? 8 : 9;
        faPct = Math.min(100, Math.round((cpblYrs / cpblFaReq) * 100));
        const cpblFaTxt = cpblYrs >= cpblFaReq ? "国内FA取得" : `国内FA: 残${Math.max(1, cpblFaReq - cpblYrs)}年`;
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
      const mLvl = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(player) : (player.mlbMinorLevel || "3A");
      const ilState = player.mlbIlStatus;
      const isMajorUi = player.mlbRosterStatus === "MAJOR" || player.mlbRosterStatus === "MAJORS";
      let rosterLabel = `非40人枠（マイナー契約/${mLvl}）`;
      if (ilState === "60_DAY") {
        rosterLabel = "60日IL(40人枠外)";
      } else if (ilState === "15_DAY") {
        rosterLabel = "15日IL(40人枠内)";
      } else if (isMajorUi) {
        rosterLabel = "40人枠登録済（メジャー26人枠）";
      } else if (player.mlbRosterStatus === "MINORS" && player.mlbHasReached40Man && player.mlbContractType !== "MINOR_INVITE") {
        rosterLabel = `40人枠登録済（マイナー待機/${mLvl}）`;
      }
      const srvDays = typeof player.mlbServiceDays === "number"
        ? player.mlbServiceDays
        : Math.max(0, ((player.mlbYearsCount || 1) - 1) * 172);
      ovPct = Math.min(100, Math.round((srvDays / (6 * 172)) * 100));
      const srvY = Math.floor(srvDays / 172);
      const srvD = srvDays % 172;
      const stFormatted = `${srvY}.${String(srvD).padStart(3, "0")}年`;
      const isSup2Ui = Boolean(player.isMlbSuperTwo);
      let stPhaseLabel = "";
      if (srvDays >= 1032 || player.mlbIsVeteranFA) {
        stPhaseLabel = "（FA資格）";
      } else if (srvY >= 3 || isSup2Ui) {
        const arbYrUi = isSup2Ui ? Math.min(4, Math.max(1, srvY - 1)) : Math.min(3, Math.max(1, srvY - 2));
        stPhaseLabel = isSup2Ui && srvY < 3 ? "（Super 2対象）" : `（調停${arbYrUi}年目）`;
      } else {
        stPhaseLabel = "（調停前）";
      }
      const vetoInfo = typeof hasMlbTradeVetoRight === "function" ? hasMlbTradeVetoRight(player) : { canVeto: false };
      const vetoTag = vetoInfo.canVeto ? (srvY >= 10 ? "｜🛡️10-5" : "｜🛡️NTC") : "";
      const qoTag = player.hasReceivedMlbQO ? "｜📜QO受領済" : "";
      const optsLeft = typeof getMlbOptionsLeft === "function" ? getMlbOptionsLeft(player) : (typeof player.mlbOptionsLeft === "number" ? player.mlbOptionsLeft : 3);
      const optUsedUi = Boolean(player._mlbOptionUsedThisSeason || player.mlbOptionUsedThisYear);
      const optDemUi = player._mlbOptionDemotionsThisSeason || 0;
      const hasConsentRight = typeof hasMlbMinorDemotionConsentRight === "function" ? hasMlbMinorDemotionConsentRight(player) : srvDays >= 860;
      const hasRefusalRight = hasConsentRight || player.mlbContractType === "MAJOR_GUARANTEED";
      const in40Man = ilState !== "60_DAY" && (isMajorUi || (player.mlbHasReached40Man && player.mlbContractType !== "MINOR_INVITE"));
      let optTag = "";
      if (in40Man) {
        const optDetail = `残${optsLeft}回（${optUsedUi ? "今季使用済" : "未使用"}・今季降格${optDemUi}/5回）`;
        if (hasConsentRight) optTag = `｜🛡️ マイナー降格拒否権あり`;
        else if (player.mlbContractType === "MAJOR_GUARANTEED") optTag = `｜契約上降格不可`;
        else if (optsLeft <= 0 && !optUsedUi) optTag = `｜⚠️オプション切れ(要DFA・${optDetail})`;
        else optTag = `｜Opt:${optDetail}`;
      }
      overseasBadge.innerText = `MLB ${player.mlbYearsCount || 1}年目[${rosterLabel}]｜ST ${stFormatted}${stPhaseLabel}${optTag}${qoTag}${vetoTag}`;
      overseasBadge.style.color = (in40Man && optsLeft <= 0 && !hasRefusalRight)
        ? "#b91c1c"
        : (ilState ? "#b45309" : (player.mlbRosterStatus === "MINORS" ? "#475569" : "#1e3a8a"));
    } else if (player.leagueMode === "NPB" && typeof isForeignPlayerInLeague === "function" && isForeignPlayerInLeague(player, "NPB")) {
      const remExOv = Math.max(1, 8 - (player.npbImportYears || 0));
      overseasBadge.innerText = player.isIkusei ? "" : `日本人枠移行まで残${remExOv}年 ｜ MLB注目: ${mlbInterestLabel}`;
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
      const ovReqDays = player.faRequirementDays === 580 ? 580 : 1305;
      const ovDays = typeof getOverseasFaDays === "function" ? getOverseasFaDays() : (player.overseasFaDays ?? player.faTotalDays ?? 0);
      ovPct = Math.min(100, Math.round((ovDays / ovReqDays) * 100));
      if (ovDays >= ovReqDays) {
        overseasBadge.innerText = `🌎 海外FA 取得済（ポスティング可）｜ MLB注目: ${mlbInterestLabel}`;
        overseasBadge.style.color = "#b45309";
      } else {
        const remainOv = ovReqDays - ovDays;
        const remainOvY = Math.floor(remainOv / 145);
        const remainOvD = remainOv % 145;
        overseasBadge.innerText = player.isIkusei
          ? `海外FA: 残${remainOvY}年${remainOvD}日`
          : `海外FA: 残${remainOvY}年${remainOvD}日（ポスティング可）｜ MLB注目: ${mlbInterestLabel}`;
        overseasBadge.style.color = "#1e40af";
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
  switchTab(currentStatsTab);

  if (isP) {
    updatePitcherTables(tInfo);
    renderLeagueSplitRows();
    document.querySelectorAll(".current-row").forEach(row => {
      row.style.display = (player.isRetired || player._inOffseasonWrap) ? "none" : "";
    });
    const standingsBtnEl = document.getElementById("npbStandingsBtn");
  if (standingsBtnEl) {
    const lm = player.leagueMode || "NPB";
    standingsBtnEl.textContent = lm === "MLB" ? "🏟️ MLB球団・順位表" : (lm === "KBO" ? "🏟️ KBO球団・順位表" : (lm === "CPBL" ? "🏟️ CPBL球団・順位表" : "🏟️ 12球団・順位表"));
  }

  renderMilestoneBar();
    return;
  }

  const formatSbCellHtml = (st, r) => {
    const sb = (st && st.sb) || 0;
    const sbAtt = sb + ((st && st.batterCs) || 0);
    return sbAtt > 0 ? `${sb} <span style="font-size:10px; color:#64748b;">(${r.sbPct})</span>` : `${sb}`;
  };
  const formatWarBreakdownTitle = (bd) => `打撃: ${bd.bat.toFixed(1)} / 走塁: ${bd.bsr.toFixed(1)} / 守備: ${bd.fld.toFixed(1)}`;
  const formatWarBreakdownHtml = (warVal, bd) => {
    if (typeof warVal !== "number") return "—";
    if (!bd) return warVal.toFixed(1);
    return `${warVal.toFixed(1)}<div style="font-size:9.5px; color:#64748b; line-height:1.1;">打${bd.bat.toFixed(1)}/走${bd.bsr.toFixed(1)}/守${bd.fld.toFixed(1)}</div>`;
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

  document.getElementById("statYear1").innerHTML = hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("statAge1").innerText = player.age;
  document.getElementById("statTeam1").innerHTML = hasMidStints
    ? `${tInfo.name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">途中</span>`
    : tInfo.name;
  document.getElementById("statSalary1").innerHTML = hasMidStints ? `<span style="color:#64748b;">-</span>` : formatMoney(player.salary);
  document.getElementById("statGPPA1").innerHTML = `${curDisplay1.g} / ${curPA1} <span class="role-badge ${curRole1.cls}">${curRole1.name}</span>`;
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
  document.getElementById("careerTotalSalary").innerText = formatMoney(player.totalSalary);
  document.getElementById("careerGPPA1").innerHTML = `${player.career1.g} / ${carPA1}`;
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
    const curWarB = calculateHistoryRecordWAR({ leagueMode: player.leagueMode || "NPB", posName: player.posName, stats1: curDisplay1 }, player);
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
  renderLeagueSplitRows();

  const mViewB = getFilteredMinorViewData(false);
  const curRates2 = calcRates(mViewB.cur);
  document.getElementById("statYear2").innerHTML = hasMidStints ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("statAge2").innerText = player.age;
  const baseTeam2Name = mViewB.curLevelTag ? `${tInfo.name} (${mViewB.curLevelTag})` : tInfo.name;
  document.getElementById("statTeam2").innerHTML = hasMidStints
    ? `${baseTeam2Name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">移籍後</span>`
    : baseTeam2Name;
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
  const totalFarmTitles = (player.history || []).reduce((acc, h) => acc + (h.farmTitles ? h.farmTitles.length : 0), 0);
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
        items.forEach(st => {
          const stS = st.stats1 || {};
          Object.keys(totStats).forEach(k => { totStats[k] += (stS[k] || 0); });
          totSal = Math.max(totSal, st.salary || 0);
          const wVal = typeof st.war === "number"
            ? st.war
            : (typeof calculateHistoryRecordWAR === "function" ? calculateHistoryRecordWAR(st, player)?.war : null);
          if (typeof wVal === "number") { totWar += wVal; hasWar = true; }
          if (Array.isArray(st.titles)) totTitles.push(...st.titles);
        });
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
    const histListB = Array.isArray(player.history) ? player.history : [];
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
      const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}) };
      if (!h.isSeasonTotalRow) {
        for (let k in allTeams) { if(allTeams[k].name === h.teamName) { tBg = allTeams[k].bg; break; } }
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
      const tBadgeHtml = `${h.stintSubLabel ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}`;
      const pBadgeHtml = `<span style="font-size:10px; background:#e2e8f0; color:#4a5568; padding:2px 4px; border-radius:3px; margin-left:3px;">${h.posName}</span>`;
      const yearCell = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const salaryCell = h.isContinuationStint ? `<span style="color:#64748b;">-</span>` : formatMoney(h.salary);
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

      tr.innerHTML = `
        <td>${yearCell}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td class="money-text">${salaryCell}</td>
        <td>${h.stats1.g} / ${pa} <span class="role-badge ${role.cls}">${role.name}</span>${pBadgeHtml}</td>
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
        <td>${renderTitles(h.titles)}</td>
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
      const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}) };
      if (!h.isSeasonTotalRow) {
        for (let k in allTeams) { if(allTeams[k].name === h.teamName) { tBg = allTeams[k].bg; break; } }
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
      const tBadgeHtml = `${(h.stintSubLabel && !h._isInProgressStint) ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}`;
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

  document.querySelectorAll(".current-row").forEach(row => {
    row.style.display = (player.isRetired || player._inOffseasonWrap) ? "none" : "";
  });

  const standingsBtnEl = document.getElementById("npbStandingsBtn");
  if (standingsBtnEl) {
    const lm = player.leagueMode || "NPB";
    standingsBtnEl.textContent = lm === "MLB" ? "🏟️ MLB球団・順位表" : (lm === "KBO" ? "🏟️ KBO球団・順位表" : (lm === "CPBL" ? "🏟️ CPBL球団・順位表" : "🏟️ 12球団・順位表"));
  }

  renderMilestoneBar();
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
  const hist = (player && player.history) ? player.history : [];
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
  const hasMidStintsP = !player.isRetired && !player._inOffseasonWrap && Array.isArray(player.currentSeasonStints) && player.currentSeasonStints.length > 0;
  const c1 = (hasMidStintsP && typeof diffStatObjects === "function")
    ? diffStatObjects(player.current1, player.stintBase1)
    : player.current1;
  const cr1 = calcPitcherRates(c1);
  const curPRole1 = getPitcherRoleInfo(c1, player.posName, player.leagueMode === "MLB", true);
  document.getElementById("pStatYear1").innerHTML = hasMidStintsP ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("pStatAge1").innerText = player.age;
  document.getElementById("pStatTeam1").innerHTML = hasMidStintsP
    ? `${tInfo.name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">途中</span>`
    : tInfo.name;
  document.getElementById("pStatSalary1").innerHTML = hasMidStintsP ? `<span style="color:#64748b;">-</span>` : formatMoney(player.salary);
  document.getElementById("pStatG1").innerHTML = `${c1.g}(${c1.gs || 0}) <span class="role-badge ${curPRole1.cls}">${curPRole1.name}</span>`;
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
  document.getElementById("pCareerTotalSalary").innerText = formatMoney(player.totalSalary);
  document.getElementById("pCareerG1").innerText = `${car1.g}(${car1.gs || 0})`;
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
    const curWarP = calculateHistoryRecordWAR({ leagueMode: player.leagueMode || "NPB", posName: player.posName, stats1: c1 }, player);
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

  const mViewP = getFilteredMinorViewData(true);
  const c2 = mViewP.cur;
  const cr2 = calcPitcherRates(c2);
  document.getElementById("pStatYear2").innerHTML = hasMidStintsP ? `<span style="color:#64748b;">〃</span>` : player.calendarYear;
  document.getElementById("pStatAge2").innerText = player.age;
  const basePTeam2Name = mViewP.curLevelTag ? `${tInfo.name} (${mViewP.curLevelTag})` : tInfo.name;
  document.getElementById("pStatTeam2").innerHTML = hasMidStintsP
    ? `${basePTeam2Name} <span style="font-size:9px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; padding:1px 4px; border-radius:3px;">移籍後</span>`
    : basePTeam2Name;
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
    const allTeams = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}) };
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
        for (let k in allTeams) { if (allTeams[k].name === h.teamName) { tBg = allTeams[k].bg; break; } }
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
      const tBadgeHtml = `${h.stintSubLabel ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTag}`;
      const pBadgeHtml = `<span style="font-size:10px; background:#e2e8f0; color:#4a5568; padding:2px 4px; border-radius:3px; margin-left:3px;">${h.posName}</span>`;
      const yearCellP1 = h.isContinuationStint ? `<span style="color:#94a3b8;">〃</span>` : (h.isSeasonTotalRow ? `<b>${h.year}</b>` : h.year);
      const salaryCellP1 = h.isContinuationStint ? `<span style="color:#64748b;">-</span>` : formatMoney(h.salary);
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
        <td>${yearCellP1}</td>
        <td>${h.age}</td>
        <td>${tBadgeHtml}</td>
        <td class="money-text">${salaryCellP1}</td>
        <td>${s1.g}(${s1.gs || 0}) <span class="role-badge ${rowRole.cls}">${rowRole.name}</span>${pBadgeHtml}</td>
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
        <td>${renderTitles(h.titles)}</td>
      `;
      tbody1.appendChild(tr);
    });
  }

  const tbody2 = document.getElementById("pHistoryTableBody2");
  if (tbody2) {
    const allTeamsP2 = { ...teamsData, ...mlbTeamsData, ...(typeof kboTeamsData !== "undefined" ? kboTeamsData : {}), ...(typeof cpblTeamsData !== "undefined" ? cpblTeamsData : {}), ...(typeof indieTeamsData !== "undefined" ? indieTeamsData : {}) };
    tbody2.innerHTML = "";
    mViewP.rows.forEach(({ h, st: s2, levelTag }) => {
      if (!h || !s2) return;
      const r = calcPitcherRates(s2);
      let tBg = h.isSeasonTotalRow ? "#334155" : (h.teamName === "MLB" ? "#1a365d" : "#4a5568");
      if (!h.isSeasonTotalRow) {
        for (let k in allTeamsP2) { if (allTeamsP2[k].name === h.teamName) { tBg = allTeamsP2[k].bg; break; } }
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
      const tBadgeHtml = `${(h.stintSubLabel && !h._isInProgressStint) ? `<span style="color:#64748b; margin-right:3px;">↳</span>` : ""}<span class="table-team" style="background:${tBg};">${h.teamName}${rankSuffix}</span>${mlbTag}${stintTagP2}`;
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

function getUnlockedMilestoneObjects() {
  const ids = player.milestones || [];
  return milestoneDefs.filter(m => ids.includes(m.id));
}

function renderMilestoneBar() {
  const bar = document.getElementById("milestoneBar");
  if (!bar) return;
  bar.style.display = "";
  const isP = Boolean(player.isPitcher);
  const eligibleTotal = milestoneDefs.filter(m => !m.role || m.role === (isP ? "pitcher" : "batter")).length;
  const unlocked = getUnlockedMilestoneObjects();
  if (unlocked.length === 0) {
    bar.innerHTML = `<span><b>🎖️ 獲得称号:</b> まだありません</span>`;
    return;
  }
  const badges = unlocked
    .map(m => `<span class="milestone-badge" title="${m.desc}">${m.icon} ${m.name}</span>`)
    .join("");
  bar.innerHTML = `<span><b>🎖️ 獲得称号 (${unlocked.length}/${eligibleTotal}):</b></span>${badges}`;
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

  const padL = 74, padR = 24, padT = 30, padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxSalRaw = Math.max(...points.map(p => p.salary), 1000);
  const maxSal = Math.ceil(maxSalRaw * 1.15 / 500) * 500;

  // グリッドとY軸目盛
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.font = "11px sans-serif";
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
  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = "#b45309";
  ctx.textAlign = peakXY.x > w * 0.65 ? "right" : (peakXY.x < w * 0.35 ? "left" : "center");
  ctx.fillText(peakLabel, peakXY.x, Math.max(15, peakXY.y - 10));

  // X軸ラベル（最初・中間・最後）
  ctx.font = "11px sans-serif";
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
  ctx.font = "11px sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = "#2563eb";
  ctx.fillText("● NPB", w - 185, 16);
  ctx.fillStyle = "#0f766e";
  ctx.fillText("● KBO", w - 130, 16);
  ctx.fillStyle = "#b45309";
  ctx.fillText("● CPBL", w - 70, 16);
  ctx.fillStyle = "#d97706";
  ctx.fillText("● MLB", w - 20, 16);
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

  const padL = 44, padR = 24, padT = 34, padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.font = "11px sans-serif";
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

  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = "#b45309";
  ctx.textAlign = peakXY.x > w * 0.68 ? "right" : (peakXY.x < w * 0.32 ? "left" : "center");
  ctx.fillText(`👑 全盛期 OVR ${peakPt.__ovr} (${peakPt.age}歳)`, peakXY.x, Math.max(25, peakXY.y - 10));

  // X軸ラベル
  ctx.font = "11px sans-serif";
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
  ctx.font = "bold 11px sans-serif";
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
  const items = showAllOnRetire
    ? visibleCatalog
    : visibleCatalog.filter(c => unlockedIds.includes(c.id) || (p.challengeMode && p.challengeTargetId === c.id));
  if (items.length === 0) return "";

  const pillsHtml = items.map(c => {
    const done = unlockedIds.includes(c.id);
    const isTarget = p.challengeMode && p.challengeTargetId === c.id;
    const bg = done ? "#fef3c7" : "#f1f5f9";
    const border = done ? "#f59e0b" : (isTarget ? "#3b82f6" : "#cbd5e1");
    const col = done ? "#92400e" : "#64748b";
    const prefix = done ? "✅ " : (isTarget ? "🎯 " : "");
    return `<span title="${c.desc}" style="display:inline-block; padding:2px 8px; margin:2px 4px 2px 0; border-radius:999px; background:${bg}; border:1px solid ${border}; color:${col}; font-size:11.5px; font-weight:700;">${prefix}${c.badge} ${c.title}</span>`;
  }).join("");

  return `<div style="margin-top:8px; padding:8px 10px; border-radius:8px; background:#fffbeb; border:1px solid #fde68a;">
    <div style="font-size:12px; font-weight:800; color:#92400e; margin-bottom:4px;">🏆 チャレンジ達成バッジ (${unlockedIds.length} / ${visibleCatalog.length})${p.challengeMode && p.agentPolicy === "MONEY" ? " ｜ 💰MONEY型" : ""}</div>
    <div>${pillsHtml}</div>
  </div>`;
}

function renderCareerReport(canvasId, listId, abilityCanvasId = null) {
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

function processRetirement() {
  document.getElementById("actionButtons").style.display = "none";
  const retScreen = document.getElementById("retirementScreen");
  retScreen.style.display = "block";

  const isAmateurRetire = (player.proYear || 0) === 0;
  if (isAmateurRetire) {
    document.getElementById("proHeaderArea").style.display = "none";
    document.getElementById("proStatsGrid").style.display = "none";
    document.getElementById("milestoneBar").style.display = "none";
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
  let finalScore = 0;
  if (isAmateurRetire) {
    amatRecsForScore.forEach(r => {
      if (isP) {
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
    if (isP) {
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
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍登板:</b> ${cG1}試合 (${formatInnings(c1.ipOuts)}回) / <b>2軍登板:</b> ${cG2}試合</span><br>`;
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>通算:</b> ${c1.w || 0}勝${c1.l || 0}敗 ${c1.hld || 0}H ${c1.sv || 0}S / ${c1.so || 0}奪三振 / 防御率 ${pr.era} / WHIP ${pr.whip} / K/9 ${pr.k9}</span><br>`;
    if ((c1.gs || 0) > 0 || (c1.noHitters || 0) > 0 || (c1.perfectGames || 0) > 0) {
      let extraP = [];
      if ((c1.gs || 0) > 0) extraP.push(`QS ${c1.qs || 0}回`);
      if ((c1.noHitters || 0) > 0) extraP.push(`ノーヒットノーラン ${c1.noHitters}回`);
      if ((c1.perfectGames || 0) > 0) extraP.push(`完全試合 ${c1.perfectGames}回`);
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>投球記録:</b> ${extraP.join(" / ")}</span><br>`;
    }
  } else {
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍出場:</b> ${cG1}試合 / <b>2軍出場:</b> ${cG2}試合</span><br>`;
    statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>1軍通算:</b> 安打 ${c1.h || 0} / 本塁打 ${c1.hr || 0} / 打点 ${c1.rbi || 0} / 盗塁 ${c1.sb || 0}</span><br>`;
  }
  const unlockedMilestones = !isAmateurRetire ? getUnlockedMilestoneObjects() : [];
  if (!isAmateurRetire) {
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
    if (typeof evaluateAndUnlockChallenges === "function") {
      evaluateAndUnlockChallenges(player, {
        mlbHofInducted: Boolean(legacy && legacy.mlbHof && legacy.mlbHof.inducted),
        isRetiredNumber: Boolean(legacy && legacy.retiredNumbers && legacy.retiredNumbers.length > 0),
        isMeikyukai: Boolean(legacy && legacy.npbHof && legacy.npbHof.meikyukai)
      });
    }
    if (unlockedMilestones.length > 0) {
      const mStr = unlockedMilestones.map(m => `${m.icon}${m.name}`).join("・");
      statsHtml += `<span style="display:inline-block; margin-top:5px;"><b>獲得称号 (${unlockedMilestones.length}個):</b> ${mStr}</span><br>`;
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
    statsHtml += `<span style="display:inline-block; margin-top:5px; color:#b7791f; font-weight:bold;">生涯獲得年俸: ${formatMoney(tSalary)}円</span>`;
  }
  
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
      legacyCardEl.style.display = "block";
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
      if (leg.npbHof?.meikyukai) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#fef3c7; color:#92400e; font-weight:700; margin-right:6px;">🌟 日本プロ野球名球会認定</span>`);
      if (leg.npbHof?.inducted) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#dbeafe; color:#1e40af; font-weight:700; margin-right:6px;">🏛️ NPB野球殿堂入り</span>`);
      if (leg.kboHof?.inducted) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#e0f2fe; color:#0369a1; font-weight:700; margin-right:6px;">${leg.kboHof.statusText}</span>`);
      if (leg.cpblHof?.inducted) hofBadges.push(`<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:#ede9fe; color:#5b21b6; font-weight:700; margin-right:6px;">${leg.cpblHof.statusText}</span>`);
      const mlbHofHtml = leg.mlbHof?.eligible
        ? `<div><b>🇺🇸 MLB殿堂選考:</b> <span style="font-weight:700; color:${leg.mlbHof.inducted ? "#b45309" : "#475569"};">${leg.mlbHof.statusText}</span>${leg.mlbHof.note ? `<br><span style="font-size:12px; color:#64748b;">${leg.mlbHof.note}</span>` : ""}</div>`
        : `<div style="font-size:12.5px; color:#64748b;"><b>🇺🇸 MLB殿堂選考:</b> ${leg.mlbHof?.statusText || "資格対象外"}</div>`;
      const retiredNumHtml = leg.retiredNumbers && leg.retiredNumbers.length > 0
        ? `<div><b>🏅 永久欠番決定:</b> ${leg.retiredNumbers.map(r => `<span style="color:#b45309; font-weight:700;">${r.teamName}${r.uniformNumber ? `（#${r.uniformNumber}）` : ""}</span>[${r.years}年 / WAR ${r.war.toFixed(1)}]`).join("・")}</div>`
        : `<div><b>🏅 永久欠番:</b> <span style="color:#64748b;">該当なし</span></div>`;

      legacyCardEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-bottom:1px solid #cbd5e1; padding-bottom:8px; margin-bottom:8px;">
          <b style="font-size:15px; color:#0f172a;">🏛️ キャリアレガシー＆殿堂・JAWS評価</b>
          <span style="padding:3px 10px; border-radius:999px; background:${gCol}; color:#fff; font-weight:800; font-size:13px;">総合評価 ${leg.grade}（${leg.gradeLabel}${leg.isPrimaryReliever ? " / リリーフ専任基準" : ""}）</span>
        </div>
        <div><b>📊 通算JAWS（1軍公式戦）:</b> <span style="color:#1d4ed8; font-weight:800;">通算WAR ${leg.total.careerWAR.toFixed(1)}</span> / <b>Peak7 ${leg.total.peak7WAR.toFixed(1)}</b> / <b style="color:#0f766e;">JAWS ${leg.total.jaws.toFixed(1)}</b></div>
        ${lgRows.length > 0 ? `<div style="font-size:12.5px; color:#334155; margin-top:2px;">${lgRows.join("")}</div>` : ""}
        ${hofBadges.length > 0 ? `<div style="margin-top:6px;">${hofBadges.join("")}</div>` : ""}
        <div style="margin-top:4px;">${mlbHofHtml}</div>
        <div style="margin-top:4px;">${retiredNumHtml}</div>
        ${buildChallengesBadgeHtml(player, true)}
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
      epilogueText = `\n\n【引退後の歩み（${player.secondCareer}）】 ${epilogue}`;
    } else {
      epilogueText = `\n\n【引退後の歩み】 ${epilogue}`;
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
    const hldPart = (c1.hld || 0) > 0 ? `${c1.hld}H ` : "";
    const statsSummaryText = isP
      ? `${c1.w || 0}勝${c1.l || 0}敗 ${hldPart}${c1.sv || 0}S ${c1.so || 0}振 (${prSummary.era})`
      : `${c1.h || 0}安 ${c1.hr || 0}本 ${c1.rbi || 0}点`;
    const rankPos = savePlayerToArchive({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      name: player.name,
      isPitcher: isP,
      posName: player.posName,
      type: player.type,
      backgroundHistory: amateur.backgroundHistory,
      proYear: player.proYear,
      age: player.age,
      careerScore: finalScore,
      totalSalary: tSalary,
      hits: c1.h || 0,
      hr: c1.hr || 0,
      rbi: c1.rbi || 0,
      sb: c1.sb || 0,
      statsSummaryText,
      games: cG1,
      titlesCount: player.totalTitles || 0,
      milestonesCount: unlockedMilestones.length,
      rankTitle: rank,
      hasPlayedMLB: Boolean(player.hasPlayedMLB)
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
    return;
  }

  const isMlbTeamName = (name) => Boolean(mlbTeamsData && Object.values(mlbTeamsData).some(m => m.name === name)) || name === "MLB";
  const isKboTeamName = (name) => Boolean(typeof kboTeamsData !== "undefined" && kboTeamsData && Object.values(kboTeamsData).some(m => m.name === name)) || name === "尚武(KBO兵役)" || name === "尚武フェニックス(兵役)" || name === "一般現役兵(実戦離脱)";
  const isCpblTeamName = (name) => Boolean(typeof cpblTeamsData !== "undefined" && cpblTeamsData && Object.values(cpblTeamsData).some(m => m.name === name));
  const hist = Array.isArray(player.history) ? player.history : [];

  const sumBucket = (targetLg) => {
    const acc = createStatObject(isP);
    let titlesCount = 0;
    const yearSalaryMap = {};
    let warSum = 0;
    let rowsCount = 0;
    hist.forEach((h, idx) => {
      let rowLg = h.leagueMode;
      if (isMlbTeamName(h.teamName)) rowLg = "MLB";
      else if (isKboTeamName(h.teamName)) rowLg = "KBO";
      else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
      else if (!rowLg) rowLg = "NPB";
      if (rowLg !== targetLg) return;
      rowsCount++;
      const s = h.stats1 || {};
      Object.keys(acc).forEach(k => { acc[k] += (s[k] || 0); });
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
    return { stats: acc, titlesCount, salarySum, warSum, rowsCount };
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
      return `<tr style="background:${bg}; font-weight:700;">
        <td colspan="3">${label}</td>
        <td class="money-text">${formatMoney(data.salarySum)}</td>
        <td>${s.g}(${s.gs || 0})</td>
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
    return `<tr style="background:${bg}; font-weight:700;">
      <td colspan="3">${label}</td>
      <td class="money-text">${formatMoney(data.salarySum)}</td>
      <td>${s.g} / ${pa}</td>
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
        let rowLg = h.leagueMode;
        if (isMlbTeamName(h.teamName)) rowLg = "MLB";
        else if (isKboTeamName(h.teamName)) rowLg = "KBO";
        else if (isCpblTeamName(h.teamName)) rowLg = "CPBL";
        else if (!rowLg) rowLg = "NPB";
        if (rowLg !== targetLg) return;
        const s2 = h.stats2 || {};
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
    const fMlb = sumFarmBucket("MLB");
    const fKbo = sumFarmBucket("KBO");
    const fCpbl = sumFarmBucket("CPBL");
    let splitHtml2 = "";
    if (fNpb.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇯🇵 NPB 2軍通算", "#f0f9ff", fNpb);
    if (fMlb.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇺🇸 MLBマイナー通算", "#eff6ff", fMlb);
    if (fKbo.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇰🇷 KBO 2軍通算", "#fefce8", fKbo);
    if (fCpbl.rowsCount > 0) splitHtml2 += buildFarmRowHtml("🇹🇼 CPBL 2軍通算", "#f0fdf4", fCpbl);
    tbody2.innerHTML = splitHtml2;
    tbody2.style.display = splitHtml2 ? "" : "none";
  }
}

function downloadResultImage() {
  const targetElement = document.getElementById("retireCard");
  
  html2canvas(targetElement, {
    scale: 2, 
    backgroundColor: "#fffaf0"
  }).then(canvas => {
    const link = document.createElement("a");
    link.download = `${player.name}_プロ野球人生の結果.png`;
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
  const shareText = `⚾ 野球キャリアシミュレーター 結果\n${nameText}\n${rankText}\n${scoreText}\n\n${summaryLines}`;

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

function renderArchiveSection() {
  const section = document.getElementById("archiveSection");
  const tbody = document.getElementById("archiveTableBody");
  if (!section || !tbody) return;

  const list = loadArchive();
  if (list.length === 0) {
    section.style.display = "none";
    tbody.innerHTML = "";
    return;
  }

  section.style.display = "block";
  tbody.innerHTML = "";
  list.forEach((item, idx) => {
    const tr = document.createElement("tr");
    const mlbTag = item.hasPlayedMLB ? ` <span class="title-badge" style="background:#1a365d;">MLB</span>` : "";
    const statsText = item.statsSummaryText || `${item.hits || 0}安 ${item.hr || 0}本 ${item.rbi || 0}点`;
    tr.innerHTML = `
      <td><b>${idx + 1}位</b></td>
      <td><b>${item.name}</b>${mlbTag}</td>
      <td>${item.posName || "-"}</td>
      <td>${item.backgroundHistory || "-"}</td>
      <td>${item.proYear}年(${item.age}歳)</td>
      <td style="white-space:nowrap;">${statsText}</td>
      <td class="money-text">${formatMoney(item.totalSalary || 0)}</td>
      <td>${item.milestonesCount || 0}個</td>
      <td><b>${(item.careerScore || 0).toLocaleString()}</b></td>
      <td>${item.rankTitle || "-"}</td>
    `;
    tbody.appendChild(tr);
  });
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
  const isP = Boolean(typeof player !== "undefined" && player && player.isPitcher);
  const records = (typeof player !== "undefined" && player && Array.isArray(player.amateurRecords) && player.amateurRecords.length > 0)
    ? player.amateurRecords
    : ((typeof amateur !== "undefined" && amateur && Array.isArray(amateur.seasonRecords)) ? amateur.seasonRecords : []);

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
    const rowsHtml = records.map(rec => {
      totalG += (rec.g || 0);
      totalW += (rec.w || 0);
      totalL += (rec.l || 0);
      totalSV += (rec.sv || 0);
      totalIpOuts += (rec.ipOuts || 0);
      totalSO += (rec.so || 0);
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
            <td>-</td>
            <td>-</td>
            <td>計 ${totalTitles}個</td>
          </tr>
        </tbody>
      </table>
    `);
    decorateCareerStatsTable(proContainer, "amat_pitcher");
    decorateCareerStatsTable(amatContainer, "amat_pitcher");
  } else {
    let totalG = 0, totalAB = 0, totalH = 0, totalHR = 0, totalRBI = 0, totalSB = 0, totalTitles = 0;
    const rowsHtml = records.map(rec => {
      totalG += (rec.g || 0);
      totalAB += (rec.ab || 0);
      totalH += (rec.h || 0);
      totalHR += (rec.hr || 0);
      totalRBI += (rec.rbi || 0);
      totalSB += (rec.sb || 0);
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
            <td>-</td>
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
  const b1 = document.getElementById('tableTeam1');
  const b2 = document.getElementById('tableTeam2');
  const p1 = document.getElementById('tablePitcher1');
  const p2 = document.getElementById('tablePitcher2');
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
  if (psPanel) psPanel.style.display = 'none';
  if (wbcPanel) wbcPanel.style.display = 'none';
  if (amateurPanel) amateurPanel.style.display = 'none';
  if (summaryPanel) summaryPanel.style.display = 'none';

  if (target === '1軍') {
    if (b1) b1.style.display = isP ? 'none' : 'block';
    if (p1) p1.style.display = isP ? 'block' : 'none';
    if (tab1Btn) tab1Btn.classList.add('active');
    syncAllVisibleCareerTablesSticky(isP ? p1 : b1);
  } else if (target === '2軍') {
    if (b2) b2.style.display = isP ? 'none' : 'block';
    if (p2) p2.style.display = isP ? 'block' : 'none';
    if (tab2Btn) tab2Btn.classList.add('active');
    syncAllVisibleCareerTablesSticky(isP ? p2 : b2);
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
  syncAllVisibleCareerTablesSticky(document);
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
  }
});

window.addEventListener("DOMContentLoaded", () => {
  applyMobileUiMode();
  syncFastForwardButtons();
  syncProHeaderDetailsState();
  initCreateScreenCards();
  renderResumeBanner();
  renderArchiveSection();
  initGameLogObserver();
});

document.addEventListener("keydown", (e) => {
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

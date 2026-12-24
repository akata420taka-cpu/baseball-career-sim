const APP_VERSION = "Ver 4.20";

// 新しい順（配列先頭）に追加してください
const APP_CHANGELOG = [
  {
    version: "Ver 4.20",
    date: "2026-12-24",
    title: "超晩成×長打残存の40代衰え・42歳以上年俸上限・アマ野手専念時の評価/成績バグ修正",
    items: [
      "衰え計算の複合減衰倍率（declineMult × declineProfile.mods）に下限0.55を設け、40歳以降のパワー・球速および42歳以降の超晩成型の加齢加速を引き上げて43〜45歳の非現実的な本塁打量産を抑制",
      "NPB 42歳以上（特にOVR40台）の契約更改において、単年タイトル獲得時でも昇給率上限（最大+5%〜+20%、44歳以上OVR48未満は上限据置）と年齢別年俸上限キャップ（42〜43歳5.5億／44歳4.5億／45歳以上3.5億、低OVR帯はさらに抑制）を適用",
      "大学・社会人での二刀流→野手（投手）一本化時に、転向後の実能力で perfRoll・addPt・entryAvg を再計算し、ドラフト実績評価（evaluateAmateurDraftPerformance）で転向前の投手レコードが野手成績に混入しないよう修正",
      "アマチュア転向時の convertAge / convertYear と守備位置指定（targetPosKey）の引き継ぎズレを修正"
    ]
  },
  {
    version: "Ver 4.19",
    date: "2026-12-24",
    title: "強化練習期間（体づくり専念）の完全自動拡張＆脚肩の先天性モデル・大学社会人＆MLB査定リアリズム調整",
    items: [
      "強化練習期間（3軍／2軍練習組）を1年目（OVR46未満）〜3年目若手（22歳以下・育成24歳以下でOVR42未満等）へ自動拡張し、2軍公式戦出場ゼロ化・実力ライン卒業・2年目以降の成長逓減・育成戦力外厳格化・時代別ラベルを実装",
      "野手の走力・肩力をアピールポイントと弱点に応じた高到達初期スタートへ刷新し、プロ通常時は低成長（走0.30倍・肩0.42倍）・強化練習期間のみ伸ばせるリアルな成長構造へ調整",
      "大学・社会人のプロ入り査定（新興校の多重ボーナス抑制・補強選手ボーナス修正・指名漏れ率の現実準拠化）と、守備難・強打捕手へのコンバート打診、3Aベテラン緊急昇格、36歳以上MLB出場なしNPB復帰年俸上限を実装",
      "MLB40人枠年数（mlb40ManYearsCount）の+1カウントズレ修正、33歳以上MLB非長距離野手の大型再契約インフレ抑制、DH固定コンバート要望の完全廃止、デバッグダンプ引退所属表示の修正"
    ]
  },
  {
    version: "Ver 4.18",
    date: "2026-12-23",
    title: "アマチュア成長・サブポジ提案・無償トレード・フォーム改造・セカンドキャリアの不具合修正",
    items: [
      "アマチュア成長時およびプロ入団時に、現在能力が潜在上限を上回った場合は潜在上限も現在値以上へ自動同期するよう修正（二刀流の打撃能力にも対応）",
      "弱点『鈍足』・走力55未満・31歳以上・負荷軽減コンバート済みの野手に対し、遊撃手（SS）・二塁手（2B）のサブポジション提案が発生しないよう除外フィルタを追加",
      "複数年契約が残2年以上かつ年俸1億5,000万円以上のベテラン選手に対して、高額契約丸抱えの無償トレードが発生しないようガードを追加",
      "打撃フォーム改造に成功した際、現在のフォーム種別（currentBatterFormStyle）を保存し、次回フォーム改造提案時に同じフォームが再提示されないよう修正",
      "27歳以下かつ1軍通算50試合未満で引退して社会人野球へ転身する際のセカンドキャリア表記を『社会人野球 社員選手』へ、中堅・実績組を『社会人野球 コーチ・スタッフ』へ出し分け、裏データダンプ上部の経歴表示漏れも修正"
    ]
  },
  {
    version: "Ver 4.17",
    date: "2026-12-23",
    title: "入学時スカウト初見レポート導入＆アマチュア成長・ドラフト評価のリアル化調整",
    items: [
      "高校入学時の初期能力・中学時代の実績・初期スカウト評価に幅広い個体差を導入し、日本・米国・韓国・台湾すべてに入学時『スカウト初見レポート』モーダルを追加",
      "アマチュア時代（高校練習・大学4年間・社会人野球）の能力成長に成長タイプ（超早熟〜超晩成）と成長速度を連動（倍率0.75〜1.32）",
      "大卒（22歳）のドラフト年齢ペナルティを撤廃（-2→0）し、大学進学時の高校スカウト評価持ち越し率を0.78→0.90へ引き上げ、大学日本代表ボーナス（+5pt）および大卒タイトル・全国大会実績加点（最大+8pt）を追加",
      "大卒社会人（24歳）の基礎年齢ペナルティを適正化（-3→-6、都市対抗・日本選手権タイトル保持時は-4へ緩和）し、現行NPBの進路別ドラフト順位分布を再現"
    ]
  },
  {
    version: "Ver 4.11",
    date: "2026-12-23",
    title: "SUPER_GEM独立L誤発火・重症手術リハビリ格下げ修正＆捕手衰え型／CPBL洋將査定の適正化",
    items: [
      "SUPER_GEM／GEMの『スカウトの目こぼし（ドラ1級の逸材）』判明演出が日本独立L・米国独立L・NPB2軍参入球団で誤発火しないようトップリーグ1軍限定ガードを追加",
      "アキレス腱断裂修復手術などの重症手術（isMajorSurgery）が独立L等の短期試合スケール補正でrehabTier=MODERATEに格下げされる不具合を修正（常にMAJOR維持）",
      "捕手（C）や低盗塁スラッガーに衰え型『韋駄天・代走特化型（SPEED_KEEP）』が付与されるミスマッチを除外",
      "CPBL外国人枠（洋將）の捕手オファー基準を厳格化し、NPB控えクラスからの移籍年俸相場を2,000万〜3,200万円帯（一般枠2,400万〜4,500万円帯）へ適正化",
      "オフイベント『長期キャリアを見据えた肉体再構築プロジェクト』が独立リーグ在籍中に発火しないようガードを追加"
    ]
  },
  {
    version: "Ver 4.10",
    date: "2026-12-23",
    title: "二刀流アマチュア編 完全本実装（専用練習・打撃成績＆タイトル・ドラフト評価＆入団時専念選択・大学/社会人一本化打診）",
    items: [
      "高校野球（日本・米国・韓国・台湾）の練習コマンドに二刀流専用メニュー2種『⚡ 二刀流ハイブリッド調整』『🏏 二刀流・打撃特化』を追加",
      "高校大会および大学・社会人・独立リーグのアマチュア年度成績に二刀流選手の打撃成績（打率・本塁打・打点）と打撃タイトル（リーグ首位打者／大学リーグ本塁打王／社会人ベストナイン(打)／独立L打撃タイトル）を実装",
      "ドラフト評価（calculateDraftEvalPt）に二刀流選手の打撃能力・アマ打撃タイトル加点（最大+6pt）を追加し、入団交渉時に『二刀流挑戦／投手専念／野手専念』を選べる確認イベントを実装",
      "大学2年次・社会人1年次に監督から『二刀流継続／投手一本化／野手一本化』を打診される進路相談イベントを追加"
    ]
  },
  {
    version: "Ver 4.05",
    date: "2026-12-23",
    title: "二刀流アマチュア成長の実装・20年称号誤発火＆成績表重複出力の修正",
    items: [
      "二刀流選手のアマチュア時代（高校練習・大学・社会人・独立リーグ）に打撃能力（batStats／batPotentials）が一切成長せず初期値のまま凍結されていた不具合を修正し、投手能力と並行して自然に成長・ログ表示されるよう対応",
      "レア称号『20年の鉄人キャリア』がシーズン途中移籍によるhistory行増でプロ20年未満でも誤発火する不具合を修正（ユニーク年度数で判定）",
      "開発者用裏データダンプの成績表で、投手→野手転向選手の『転向前・投手時代』1軍／2軍テーブルが2回重複出力される不具合を修正"
    ]
  },
  {
    version: "Ver 4.04",
    date: "2026-12-23",
    title: "34歳以上・低WAR時のFA移籍オファー年俸相場を適正化",
    items: [
      "34歳以上かつ直近WAR 1.5未満（タイトルなし）でFA移籍する場合、過去の大型複数年契約の旧年俸がそのまま高止まりアンカーにならないよう減額査定・市場価値重視に修正（35歳・3.47億・WAR 0.9のケースで1億〜1.7億円前後の現実相場に収束、好成績・タイトル持ちのベテランFA評価は維持）"
    ]
  },
  {
    version: "Ver 4.03",
    date: "2026-12-23",
    title: "独立Lイベント条件修正＆高卒上位の育成再契約打診調整",
    items: [
      "独立リーグ所属中にNPB1軍・高年俸スター向けイベント（大型寄付・冠基金設立、他球団の同世代スターとの食事会、大型CM、1軍抜擢アピール、ドキュメンタリー制作、年末テレビ特番）が発火しないよう条件を修正（大型寄付は所持金1億円以上・年俸8000万円以上に変更）",
      "高卒ドラフト上位（1〜2位）がプロ5年目以内・24歳以下かつ育成降格未経験で戦力外となった際、現球団からの育成再契約打診が現実のNPB水準に近くなるよう確率を上乗せ（最大85%）"
    ]
  },
  {
    version: "Ver 4.02",
    date: "2026-12-23",
    title: "二刀流オフTJ後のDH先行復帰修正・片方専念バランス＆CPBL旅外MLB移籍率の調整",
    items: [
      "二刀流選手がオフにトミー・ジョン手術等の肘・肩大手術を受けた際に、翌シーズン開幕〜5月（0〜25試合の回復幅）から打者（DH）限定で先行復帰できるトリガー（_twoWayDhOnlyTriggerAt）が未初期化だった不具合を修正し、オフ自然回復からの開幕リハビリ直行時にもDH限定出場を引き継ぐよう対応",
      "二刀流のオフ専念打診（野手専念／投手専念）について、投手専念側が2軍OPS条件や打撃OVR閾値の厳しさでほぼ発動していなかった不均衡を修正し、投打どちらかに明確な適性差がある場合にバランスよく打診が発生するよう調整",
      "CPBL「旅外球員資格（3年ポスティング）」のMLBオファー提示確率を現実の移籍実績（トップ層はNPB経由が主流、世代級スターのみ直接MLB挑戦）に即して調整し、不成立・見送り時の翌年再申請クールダウン（1年）を追加",
      "開発者用裏データダンプを軽量化・整理（成績表を先頭に配置し、順位表・球団ダイナミクス等の巨大データや既定値0/false/nullを省略、国内FA行使済表記を追加）",
      "ベテラン期（34〜38歳）の延命フォーム改造からサイド/アンダー→スリークォーターへの腕上げ選択肢を除外"
    ]
  },
  {
    version: "Ver 4.01",
    date: "2026-12-23",
    title: "MLB球団オプション満了クラッシュ修正＆Ver 4.00新要素の発動率チューニング",
    items: [
      "MLB球団オプション契約の満了判定時に calcMlbMarketAnnualSalary への引数順序誤りでランタイムエラーが発生していた不具合を修正し、タイトル配列の防御ガードを追加",
      "MLB球団オプションの付与条件を現実のFA市場準拠へ調整（1年＋球団オプション解禁・31歳以上/リリーフ/怪我明け対象拡大）し、提示率を適正水準（約20%）へ改善",
      "MLB最優秀救援投手賞（リベラ賞／ホフマン賞）の選考基準を2014〜2025年実受賞水準へ調整（守護神：30セーブ以上・防御率2.35以下・WAR1.8以上／セットアッパー：28ホールド以上・防御率2.00以下・WAR2.0以上）",
      "二刀流選手の36歳以降の打撃加齢衰えカーブ（applyTwoWayOffseasonBatGrowthAndDecline）を投手側・専業野手側と釣り合う強度へ調整し、40代での打撃能力高止まり・過剰延命を解消",
      "二刀流起用中の投打別・成績連動出場数調整を実装（投手不振時は1軍打者帯同を維持しつつ先発間隔拡大・リリーフ登板抑制、打撃好不調時はリーグ平均OPS基準で登板日DH・非登板日のスタメン出場率を動的に増減）"
    ]
  },
  {
    version: "Ver 4.00",
    date: "2026-12-23",
    title: "大型メジャーアプデ：二刀流＆投手→野手転向本実装・MLB制度・国際大会・加齢カーブ＆全リーグ全面刷新",
    items: [
      "二刀流＆投手→野手転向システムを本実装（キャラ作成時の二刀流開始、登板日・休養日の打者出場と2027年〜セ・リーグDH制対応、投打合算WAR/MVP・専用UIパネル＆成績レポート、シーズン途中での二刀流直訴・野手転向・球団からの転向打診に対応）",
      "MLB契約に球団オプション（バイアウト付き）および後払い（繰り延べ払い）契約を導入し、Pre-Arb/調停期の延長契約・マイナー昇格ペース・早期リリース/強豪球団の壁を現実水準へ調整",
      "MLBのDFA・ウェーバーを1モーダル完結フローへ刷新し、CBA準拠のアウトライト拒否権（3年未満/3〜5年/5年以上）、残余保証年俸オフセット精算（引退時精算含む）、クレーム後28試合保護猶予、若手40人枠プロスペクト保護、順位/フェーズ連動のウェーバー移籍先、複数年ベテランのバイアウト判定を実装",
      "KBO/CPBL国内FA市場を現実準拠化（CPBLの年齢別年数キャップ・A級補償の壁/B級優遇、KBOの35〜37歳レジェンド/C級3〜4年契約、球団予算ウェイトによる移籍先選定）",
      "MLB/NPB/3A/KBO/2A/CPBL/1A/Rのリーグ間レベル差およびMLB打撃・投球環境（BATTER_LEAGUE_ENV.MLB・投手上限値）を複数時代の移籍実例に基づき再調整し、リーグ階層差とMLBトップ層（MVP/サイ・ヤング級）の成績天井を両立",
      "リリーフ投手の1イニング全力投球・打順1巡目補正、守護神の勝敗バランス（同点サヨナラ勝ち／救援失敗時の敗戦率）と4月早期降格ガード、およびセットアッパーの代役セーブ機会を実装",
      "MLBベース拡大/牽制制限に準拠した盗塁成功率の適正化、FanGraphs基準の守備位置補正（C +12.0 / SS +7.5 / 1B -12.0 / DH -17.0等）、および盗塁・走塁得点価値（wSB/UBR）のWAR連動を強化",
      "MLB 7月末トレード・デッドライン＆オフに純レンタル移籍（QO対象外）・売り手球団の年俸負担（Salary Retention）・買い手マーケット重み付けを導入し、10-and-5／フルNTC／限定NTC（10球団拒否リスト）の3段階化および拒否権破棄ボーナス交渉を実装",
      "国際大会を現実規定準拠化（WBC球数制限65/80/95球相当・3連投禁止・大会後開幕コンディション分岐・日韓台と米国の招集基準分離・捕手/若手剛腕枠新設、プレミア12のMLB非40人枠マイナー解禁・スーパーR3試合の全9試合制・勝率バランス調整）",
      "ポストシーズン短期決戦を刷新（MLB先発の現代的早期継投4.1〜5.2回＆ブルペン連投強化・王手/最終戦のエース救援待機、MLB12球団制Bye揺らぎ＆NPB CS1位突破率8割準拠化、現代先発/守護神/セットアッパー対応のシリーズMVP基準改定）",
      "MLB年俸調停・Pre-Arbボーナス・ノンテンダーを現実CBA準拠へ精緻化（調停2年目以降のWAR1.5+前年ラチェット昇給保護、公聴会発生率18%化＋中間案合意/File-and-Trial球団/信頼-3、Pre-Arb表彰枠＋WAR上位100人比例配分、スーパー2年次境界変動、ノンテンダー後の古巣再契約解禁）",
      "表彰・タイトル選考を現代基準へ精緻化（MLBリリーフのサイ・ヤング賞をガニエ級超希少枠へ厳格化し最優秀救援賞[リベラ/ホフマン賞]を守護神へ解放、MLB新人王のCBAフルサービスタイム172日特例、投手GGの当季失策数/規定回連動）",
      "加齢カーブの質的変化と延命シフトを実装（衰退期前半の技巧派シフトによる制球・変化球・選球眼・ミート微増、先発→リリーフ転向時の全力投球リバウンド[球速+2〜4・再転向時解除]、遊撃/二塁/捕手の加齢コンバート閾値現実化と低負荷転向時の延命クッション[+1〜2年・疲労軽減]）",
      "実プレイ・大規模検証で判明した各種バグ・表示を修正（ウィンターリーグ挑戦時の未定義変数クラッシュ、二刀流から野手専念後の専念前打撃成績非表示、同一フォーム改造の重複出現、FA移籍時の指導者手形引き継ぎ漏れ、手術明け育成降格の理由誤表記・来季年俸表記、PS好投時の戦力外確率軽減、好投直後の投げ抹消抑制）",
      "怪我期間・リハビリ日数・オフ自然回復量・WBC軽傷を全リーグ＆MLBマイナー階層の実効試合数比（MLB 162 / 3A 150 / 2A 138 / 1A 132 / DSL 78 / R 60 / KBO 144 / NPB 143 / NPBファーム参入 130 / CPBL 120 / 日本独立L 68）で統一スケーリングし、マイナー所属時の離脱消費ペースを実試合レートへ同期",
      "日本独立Lの不具合・復帰挙動を修正（7月電撃NPB復帰時の前半戦成績保存・戦力外古巣球団の除外・育成復帰年俸240〜420万への適正化、元プロ経由時のproYear加算漏れ修正、0試合/負傷中のGCS MVP防止、seasonInjuryGamesリセット漏れ修正、潜在上限<現在値の逆転ガード追加）",
      "育成・表彰・FA・殿堂資格のリアリズムを微調整（支配下昇格翌年の2軍好成績プロテクト、フレッシュオールスター1年目の選出条件適正化、育成再契約年俸の2軍成績連動[低迷時は現状維持]、優勝チームNPB MVPハードル引き上げ[mvpScore 54→60]、35歳以上NPB FA移籍オファー年俸の年齢ディスカウント強化、npbHof.eligibleの実績要件整理）"
    ]
  },
  {
    version: "Ver 3.40",
    date: "2026-12-21",
    title: "強打者打率・3A無双昇格・社会人/独立L/CPBLバグ修正＆査定・表示の全面改善",
    items: [
      "弱点（身体系・技術系）の潜在能力上限キャップをアマチュア・ドラフト・才能開花/ブレイク解放へ全面適用し、公認野球規則9.22(a)の規定打席不足による首位打者・最高出塁率特例を追加",
      "高パワー打者の非HR BABIP二重ペナルティを緩和して打率推移を現実水準へ調整し、非40人枠からの3A無双（投手・野手両対応）によるMLBシーズン中/9月昇格率を強化",
      "CPBL/KBOのオフ支配下昇格時に所属リーグがNPBへ誤上書きされる重大バグを修正し、NPB育成の春季キャンプ昇格率適正化・シーズン中昇格時の年俸下限保証・戦力外後の再契約年俸上限/複数回戦力外査定の厳格化を実施",
      "社会人企業チーム復帰ルートを現行JABA規定準拠（1年目から公式戦出場可能）かつ潜在上限・加齢衰え連動へ刷新し、独立Lの年俸積算・高齢引退ガード・独立L/2軍参入球団のスランプ解除処理追加・1軍マイルストーン誤解放を修正",
      "1軍未出場選手のキャリア評価ランク誤判定（C→D）、「国民的スター」称号や一部オフイベント（弟子入り志願・個人ドキュメンタリー映画）の実績条件、および成績レポートの育成/途中移籍/独立L年齢表示バグを修正"
    ]
  },
  {
    version: "Ver 3.39",
    date: "2026-12-21",
    title: "MLBオプション/DFA猶予の現実準拠化・弱点潜在上限調整・CPBL831/独立Lバグ修正",
    items: [
      "MLBのマイナーオプション残0選手におけるサービスタイム5年以上同意降格の抜け道および9月拡大枠オフ3A自動戻しを修正し、規定通りDFA/ウェーバー経由へ統一",
      "MLB不振降格・DFA判定に期待値（ドラフト上位・プロスペクト格）・過去実績（通算/直近WAR・AS等）・オプション有無による猶予を導入し、押し出し枠・出番不足によるオプション切れDFA連発を緩和",
      "弱点（身体系：鈍足等／技術系：粗削り・ノーコン等）の潜在能力上限キャップを現実水準へ再調整（身体系は上限抑制、技術系は緩和）",
      "CPBL助っ人の1軍0試合・2軍暮らしにおける831期限解雇を強化（98%）、WL/LMBからの1Aリリース直後KBO助っ人直行を制限し、米独立/日本独立/LMB滞在中のproYear加算漏れ・潜在上限超過・33歳以降の衰え処理を修正"
    ]
  },
  {
    version: "Ver 3.38",
    date: "2026-12-21",
    title: "金属疲労連動の身体能力先行衰え・晩年カーブ改善・各種移籍/査定バグ修正",
    items: [
      "晩成・超晩成型の身体能力（走力・守備・肩／球速・スタミナ）に、通算の捕手/二遊間出場数・投球回・登板数・連続高負荷による金属疲労とケガ耐性補正を連動させた先行衰えを導入",
      "ベテラン期の能力低下に低能力帯の漸近緩和（下限20）を追加し、投手専用の衰えタイプ表記・好調時の自然スランプ抑制・32歳以上非Aランク極端低出場の戦力外査定強化・NPB12球団カラー多様化を反映",
      "独立リーグ（栃木等）入団時の即引退バグ、KBO/CPBL途中退団後のポストシーズン誤発生、LMB→NPB2軍参入球団の同一年二重進行バグを修正し、ハヤテ・オイシックス1年目好成績選手（投打）の即戦力外を防止",
      "MLB投手の与四球/被本塁打率、MLB FA不振・マイナー落ち時の契約年数/年俸査定、CPBL不振帰り助っ人年俸上限、スポット先発のPS連投制限を現実水準へ調整"
    ]
  },
  {
    version: "Ver 3.37",
    date: "2026-12-20",
    title: "KBOアジア枠・CPBL831大限・NPB育成10月末自動自由契約の実態準拠化",
    items: [
      "KBOアジアクォーター枠の再契約年俸上限加算を規定通りの年+$10万（1,500万円／2年目上限4,500万円）へ整合し、長期離脱時の代替選手規定もアジア枠専用（月給上限2万ドル）へ分離、2027年新規定のKBO最低年俸（3,300万ウォン＝約360万円）を反映",
      "CPBL831外国人最終登録期限の枠表記を実規定の「最終登録4枠（1軍枠3・同時出場2）」へ修正し、投高打低のCPBL実態に合わせて831見極めラインを投手ERA 4.65・野手OPS 0.720へ厳格化",
      "NPB育成選手の10月末自動自由契約において、完治済みのリハビリ育成組（OVR54+／2軍好成績）および元支配下育成移行組（1〜2年目好成績）のオフ支配下復帰率を現実水準（22〜38%）へ引き上げ"
    ]
  },
  {
    version: "Ver 3.36",
    date: "2026-12-20",
    title: "NPB現役ドラフト・MLBクオリファイングオファー・ノンテンダーFAの2026年実態準拠化",
    items: [
      "NPB現役ドラフトの対象を22歳以上へ適正化（高卒2〜3年目の誤選出を防止）し、2026年新規定の移籍条件と24〜31歳・ドラフト上位伸び悩み中堅／中堅実績組の選出傾向を反映",
      "MLBクオリファイング・オファー（QO）にリリーフ投手専用WAR基準（fWAR 1.7〜2.4+）と球団市場規模補正を追加し、クローザー／セットアッパーへのQO提示を再現",
      "MLBノンテンダーFAの予想調停下限を現実水準（1.8億円＝約$1.2M）へ調整し、長期離脱・手術明け調停選手の高確率ノンテンダーと低年俸プラスWAR選手の保護を追加",
      "オフシーズンの監督からのコンバート打診に残っていた指名打者（DH）への固定コンバート分岐を完全廃止"
    ]
  },
  {
    version: "Ver 3.35",
    date: "2026-12-20",
    title: "NPBポスティング容認条件・減額制限超過2段化・TJリハビリ育成再契約の現実準拠化",
    items: [
      "NPBポスティング球団容認条件を精密化（25歳ルール下の世代級エース特例、海外FA目前8〜9年目の緩和ライン＆先発ワークホース補正、原則不許可球団の厳格基準維持）",
      "NPB契約更改の減額制限超過ダウン率を2段階化（1軍稼働ありの不振は43〜58%／30〜46%、ほぼ全休・複数年明け等は62〜84%／48〜72%へ分離）",
      "戦力外・TJ手術リハビリ育成再契約を現実準拠へ調整（主力・若手リハビリの年俸維持率引き上げ、25歳以下TJのOVR下限43緩和、2度目TJの育成再契約率65%化、30〜32歳元主力枠の追加）"
    ]
  },
  {
    version: "Ver 3.34",
    date: "2026-12-20",
    title: "MLB→NPB逆輸入復帰・新外国人助っ人・育成落ちラインの査定精密化",
    items: [
      "MLB→NPB逆輸入の短期全盛期マイナー帰り（31歳以下・海外2年以内・元NPB主力）の大不振減額を緩和し、複数年・即戦力エース候補水準へ適正化",
      "元NPBスターS級のMLB不振帰り（34歳以下・海外4年以内）に年俸を抑えた最大3年契約を許容",
      "38〜39歳のMLBレジェンド先発/野手の直近不振を極端な衰え判定から除外し、不振緩和枠での2年契約に対応（あわせて36歳・古巣S級ベテランの最大3年契約を解放）",
      "新外国人助っ人枠の年俸帯を2025〜2026年実相場へ整合（3A主力枠0.9〜1.8億、MLB経験主力候補1.2〜2.5億で序列逆転を解消、格安3Aデプス下限を4,800万円へ調整）",
      "C級・1軍実績薄のマイナー帰り再起枠で「30歳以上かつ能力49未満」も育成契約提示の対象へ追加"
    ]
  },
  {
    version: "Ver 3.33",
    date: "2026-12-20",
    title: "表彰基準・大学スカウト評価の調整 ＆ 日米FA/年俸調停/逆輸入査定・トレード・功労者引退勧告の修正",
    items: [
      "ベストナイン・ゴールデングラブ賞の選出基準を現実準拠へ見直し、関連UI表示を整理",
      "大学野球（無名大学を含む各大学ランク）のスカウト評価上昇バランスを調整",
      "プロ初期（1〜4年目）の単年ブレイク・タイトル獲得時の年俸ジャンプ上限を適正化（低年俸帯からの急騰を抑制）",
      "NPB国内FA＆宣言残留査定を現実準拠へ刷新（29歳以下世代トップ級と30歳以上主力の分離、Cランク補償なしプレミアム＆最大5球団争奪、B/Cランク年数上限、リリーフ上限、古巣残留提示の複数年倍率調整）",
      "NPB→MLB海外FA・ポスティング査定を刷新（海外FA譲渡金不要分の年俸上乗せ・成約率/メジャー保証率の差別化、リリーフCORE基準緩和、routeLabel未定義バグ修正）",
      "MLB年俸調停（Arb 1〜3年目・スーパー2）に役割別WAR単価とステップ別上限（18億→31億→50億）を導入し、現実の歴代最高額・20%減額下限に整合",
      "MLB内部FAのエリート先発の年俸カーブと37歳以上レジェンド先発の下限を2025〜2026年実相場へ調整",
      "MLB→NPB復帰（逆輸入）査定を実例準拠へ見直し（全盛期MLBエース帰り上限拡張、42〜43歳レジェンド復帰枠対応、短期MLB挑戦からの全盛期復帰強化、リリーフ減額補正、MLB大不振・マイナー落ち帰りの抑制）",
      "NPB功労者・引退勧告の条件を厳格化（S/SSランク以外は在籍年数・球団貢献WARを要求し、短期在籍のFA移籍選手への誤発動を防止）",
      "シーズン中・オフの通常トレードがキャリア年表へ記録されない不具合と、移籍先で1軍未出場の選手がポストシーズンに出場してしまう不具合を修正",
      "支配下での球団移籍時に旧背番号（previousUniformNumber）が引き継がれてしまう不具合を修正"
    ]
  },
  {
    version: "Ver 3.32",
    date: "2026-12-20",
    title: "成長カーブ・フォーム改造・手術＆後遺症・コンバート/DH起用・蓄積疲労の刷新",
    items: [
      "成長カーブ6種のバランスを再調整（安定長期・早熟・普通・超晩成のピーク期間・初期伸び・衰え倍率を見直し、36歳以降の鉄人減衰緩和を超晩成専用に変更）",
      "フォーム改造イベントを全面刷新（サバイバル／殻破り／ベテラン延命の3シーン化、4腕角度対応の投手6種・野手3種、失敗時の適応ペナルティ廃止、クールダウン・ベテラン別枠を導入）",
      "背番号昇格・剥奪ルールを見直し（NPB昇格確率の引き下げ、背番号剥奪イベントの廃止、同球団での重複発動・FA移籍先球団・MLBでの発動を除外）",
      "先発投手・捕手・二遊間（遊撃・二塁）の蓄積疲労システムを追加（連続フル稼働や高投球回による故障リスク微増・緩やかな能力影響と、回復力・超晩成による軽減を実装）",
      "大怪我・手術システムを現実準拠へ強化（オフ手術の離脱期間適正化、長期手術の後遺症強化・重度後遺症と任意ドクターストップ引退選択、保存療法のリスク強化、カムバック賞の持ち越し修正）",
      "投手（先発⇔中継ぎ）および野手のコンバート打診を特殊イベントへ統合・刷新（若手C/SS→OFやベテラン負担軽減ルートを追加、DHへの固定コンバート廃止、2年クールダウン導入）",
      "DH起用ロジックを現実化（一塁手の低守備DH起用を2段階化し、大怪我・手術明けの主力打者向けDH保護起用を追加）",
      "シーズン終了後レポートの各詳細セクションをPC/スマホ共通で初期折りたたみ表示に統一し、オールスター／フレッシュオールスター選出をトースト通知＋シーズン終了後レポート表示へ整理"
    ]
  },
  {
    version: "Ver 3.31",
    date: "2026-12-19",
    title: "ポスティング修正・初期能力/高卒ドラフト/国際大会調整・MLB25歳ルール統一・戦力外/年俸査定の連続化",
    items: [
      "ポスティング関連の不具合を修正し、MLB 25歳ルール判定を共通関数に統一（独立リーグ・兵役除外、キューバ国内年数加算、アマ/独立からのMLB直行は年齢不問で国際ボーナスプール対象）",
      "初期能力・高卒ドラフト・上位指名後の伸び悩み（プロの壁型/アマ完成・早熟型の発生率）を調整し、甲子園・センバツ出場時の成長回数や実戦出場連動の成長を再調整",
      "WBC/プレミア12など国際大会のスーパーラウンド・決勝・3位決定戦の対戦国をランダム化し、MLBリリーフ（守護神）のFA相場・年数・WAR基準を実相場に整合",
      "MLB移籍1〜2年目の非米国出身選手のリーグ適応不振の抽選、MLBからNPB/KBO/CPBLへ帰国時の不振解消、先発の登板間隔（中6日＋時折中5日）・リリーフ連投の起用ロジックを調整",
      "戦力外判定を年齢・出場不足・通算実績薄の連続グラデーション式に刷新（26〜32歳対応、若手〜中堅の1軍出場による育成保護）し、NPB外国人枠の戦力外選手のオファー率を調整",
      "プロ入り初期〜遅咲き選手の年俸フロア査定を出場量×内容の連続式に再設計（捕手補正、低年俸帯からのプロ5年目以降ブレイクも対象）"
    ]
  },
  {
    version: "Ver 3.30",
    date: "2026-12-17",
    title: "ポスティング条件＆チェックリスト・契約更改査定UI・現役キャリア節目メーター・WBC保険審査",
    items: [
      "ポスティング容認条件を刷新（25歳ルール厳格化・球団方針反映・海外FA保有者/外国人枠の対象外化）し、直訴画面・移籍ガイドに「ポスティング容認チェックリスト」、ホーム画面に見通し表示を追加",
      "MLB所属選手のWBC出場に対する「球団許可・WBC保険審査」（前年故障歴・登板負荷・移籍初年度・大型契約等）を実装し、WBC選出基準およびホールド・最優秀中継ぎ・MVP査定を調整",
      "契約更改モーダルに「直近WAR推移」と「主な査定要因チップ」を追加し、年間総括の出来高達成見込み表示・複数年契約中の年俸[複]表示・NPB/MLB契約＆FA査定を再調整",
      "キャリアサマリーに「現役キャリア節目・殿堂メーター」（名球会・殿堂JAWS/WAR・永久欠番・通算マイルストーン進捗）を新設し、推移グラフのモバイル横スクロール表示を改善",
      "wOBAベースのWAR（v3）算出、得点圏・打順連動の打点計算、完投カーブ・投手登板日ケガ補正・連続衰え曲線、戦力外スペシャリスト評価＆獲得評価理由表示を導入",
      "年間総括のモバイル折りたたみ表示、オファーカード比較行（前年比・契約金）、モバイル操作バーのガイド導線を整備し、サバイバル再起ルートを専用モジュールへ分割"
    ]
  },
  {
    version: "Ver 3.20",
    date: "2026-12-16",
    title: "開幕前展望レポート・投手順序別登板・年次調子揺らぎ ＆ MLB継続査定",
    items: [
      "開幕直前に球団見通し・予想起用・春季キャンプ/OP戦結果・補強や新体制トピック・注目記録/球界環境を一覧表示する「シーズン開幕前展望レポート」を新設",
      "春季キャンプ・補強/有望株・監督交代・レア称号・侍ジャパン強化試合/プレミア12結果の個別ポップアップを削減・整理し、展望レポート・トースト通知・年間ログへ統合",
      "シーズンごとの成績揺らぎ（「今季の巡り合わせ」振り返り＆スランプ時の下振れ緩和）と、大型FA/ブレイク翌年の1軍「マーク」・不振翌年の「リバウンド」補正を導入",
      "投手1軍成績に起用・順序別の登板内訳（先発・抑え・勝ちパターン・中継ぎ・敗戦処理）を記録・各成績表やアーカイブへ表示し、ブルペン序列の昇降格基準を再調整",
      "NPB 1軍での継続活躍年数（約2〜3年基準）に応じたMLB注目度・オファー数・契約形態（メジャー/スプリット/マイナー）・年俸年数の段階査定を導入",
      "年間総括モーダルを「表彰・総括」「チーム・代表結果」へ再編し、サマリー画面からのポスティング挑戦/残留選択、1軍未出場時の月別ファーム成績表示、途中移籍（翌月合流）の月別同期に対応",
      "戦力外判定・オファー確率算出ロジックを専用モジュールへ分割整理"
    ]
  },
  {
    version: "Ver 3.10",
    date: "2026-12-16",
    title: "弱点・クセ拡充、育成/支配下バッジ表示 ＆ 起用・移籍査定刷新",
    items: [
      "選手作成の「弱点・クセ」を野手7種・投手6種へ拡張し、悪球打ち・非力・制球偏重を追加、俊足貧打（旧：非力・短打型）や鈍足の能力・成長補正を再調整",
      "通算成績表・年間総括・アーカイブの球団欄に育成（「育」）および同年途中の支配下昇格（「育→支」）バッジ表示と過去セーブデータの自動補完を追加",
      "低打率・不振時の1軍起用／スタメン率／打順降格、規定到達・低打率時の専用役職名、ベテランの高負荷ポジション休養＆DH起用、MLB昇降格判定を調整",
      "守護神（抑え）抜擢打診の条件を厳格化し、辞退時の2年間クールダウンを導入（先発→抑え転向条件も刷新）",
      "直近トップリーグ（NPB/MLB/KBO/CPBL）活躍ランクの共通判定を導入し、NPB戦力外やKBO/CPBL退団からのNPBオファー条件・枠制限を厳格化",
      "マイナーからのNPB復帰年俸査定を日本人（渡米前NPB実績基準）と外国人（3A実績基準）に分離し、NPB→MLB挑戦時の最低限1軍実績組に対する2Aスタート制限を追加",
      "アマチュア「訳あり大物（評価落ち）」イベントに経歴・実績の整合性チェックと評価下落幅の緩和を導入"
    ]
  },
  {
    version: "Ver 3.01",
    date: "2026-12-15",
    title: "今季ハイライト実装 ＆ サクサク進行の停止ルール整理・保留対応",
    items: [
      "シーズン成績レポートに「✨ 今季ハイライト」を新設し、昇降格・移籍・大ケガ・タイトル・自己キャリアハイ更新・スランプ脱出などの節目（重要度S/A・色分け）を月別自動記録",
      "サクサク進行（Fast-Forward）のイベント停止ポリシーを一元化し、重要イベントは必ず停止・軽微な昇降格や月間MVP等はトースト通知＆ハイライト記録、日常演出はスキップするよう整理",
      "サクサク進行中でも契約更改での保留・越年交渉、MLBオプトアウト／降格拒否権／トレード拒否権／4Aバイアウト移籍、大ケガ等で確実に停止するよう改善",
      "連続モーダル呼び出しの直列化ロックとボタン二重押し防止を実装し、サクサク進行時のモーダル遷移・祝賀演出待ちを短縮",
      "引退時にNPB/MLB/KBO/CPBLの野球殿堂・名球会入りを判定・表彰するレジェンド栄誉通知を追加"
    ]
  },
  {
    version: "Ver 3.00",
    date: "2026-12-15",
    title: "TTO打撃モデル刷新・新WAR校正・スタート画面＆Ver管理強化",
    items: [
      "打席計算をTTO分離（四死球・三振・本塁打・非HR安打）へ刷新し、低打率の大砲（選球眼型・フリースインガー型）の再現と1軍起用・降格のOPS連動を実装",
      "新WARの算出基準を現代NPB（投高打低）・MLBの現実水準に合わせて再校正し、数値インフレを是正",
      "スタート画面にランダム対象（固定／ランダム）の選択機能と、タイトル復帰時の前回設定自動復元を追加",
      "スタート画面・プレイ画面へのバージョン表示、過去全履歴を確認できる更新履歴モーダルを追加",
      "歴代選手アーカイブにプレイ時のバージョン記録・バッジ表示・バージョン別絞り込み機能を追加"
    ]
  },
  {
    version: "Ver 2.92",
    date: "2026-12-15",
    title: "バージョン表示・更新履歴・アーカイブVer管理",
    items: [
      "スタート画面・プレイ画面にバージョン表示と更新履歴モーダルを追加",
      "歴代選手アーカイブにプレイ時のバージョン記録・絞り込み機能を追加"
    ]
  },
  {
    version: "Ver 2.91",
    date: "2026-12-11",
    title: "守備型バランス調整",
    items: [
      "守備型選手の起用・評価バランスを調整"
    ]
  },
  {
    version: "Ver 2.90",
    date: "2026-12-10",
    title: "FA・契約査定・先発登板連動 ＆ ファーム専属球団",
    items: [
      "FA・契約査定、先発投手の登板数・イニング連動、好成績時の登板機会を調整",
      "36歳以降の衰えカーブおよび26〜29歳の見切り・延命抑制バランスを調整",
      "ファーム専属球団・下位指名ブレイク要素・リスタートボタンを追加",
      "GBCタイトル表記およびKBO/CPBL関連の不具合を修正"
    ]
  },
  {
    version: "Ver 2.81",
    date: "2026-12-09",
    title: "ファーム強化・アピールポイント更新・海外リーグ修正",
    items: [
      "ファームシステム強化、復帰評価およびアピールポイントを更新",
      "トライアウト前オファーやKBOのFA前上限・FA再取得まわりを改善",
      "重複オファーやリーグ間での球団名衝突などの不具合を修正"
    ]
  },
  {
    version: "Ver 2.80",
    date: "2026-12-08",
    title: "複数オファー比較UI改善 ＆ 全体バランス調整",
    items: [
      "複数オファー比較画面（年俸・年数・総額・役割・条件）を狭い画面向けに改善",
      "外国人ベテランの年俸査定と海外オファー基準を調整",
      "UI表示およびシミュレーション全体のバランスを調整"
    ]
  },
  {
    version: "Ver 2.71",
    date: "2026-12-03",
    title: "中南米ルート・チャレンジ・代理人 ＆ Web版公開",
    items: [
      "ドミニカ・ベネズエラ（16歳スタート）／キューバ出身キャリアとMLBマイナーDSL階級を導入",
      "NPB2軍参入球団（オイシックス新潟・くふうハヤテ静岡）の130試合制直接プレイルートを実装",
      "スタート画面に「チャレンジモード」と「代理人方針」（契約・年俸倍率補正）を追加",
      "MLBマイナーオプションの年1回消費制御・サービスタイムによる降格拒否権・NPB実績乏しい選手の3A除外を実装",
      "打者WAR内訳算出・選手個別の衰退プロファイル・マイナー⇄NPB復帰査定を拡充",
      "シミュレーションのモジュール分割を実施し、ブラウザ公開版を初回アップロード"
    ]
  },
  {
    version: "Ver 2.70",
    date: "2026-11-25",
    title: "スマホ専用アプリ風UI ＆ 簡易成績表示",
    items: [
      "スマホUI（自動 / ON / OFF）切替機能と下部固定ドック（進行ボタン＋4タブ切替）を実装",
      "ホーム画面にリアルタイムの今季簡易成績バーを追加、シーズン成績レポートへケガ・離脱欄＆MLB/マイナー表記を追加",
      "スマホテーブルの固定列・折り返し等のレイアウトを改善"
    ]
  },
  {
    version: "Ver 2.60",
    date: "2026-11-25",
    title: "MLBマイナー昇降格拡充 ＆ NPB 1軍登録サイクル導入",
    items: [
      "1Aのルール5対象外化、昇格条件への好成績＋守備追加、3A→2A・2A→1A降格、怪我IL扱い、大型保証契約の序盤DFA免除を実装",
      "Ver 2.61：NPBに1軍登録ロック＆抹消後7試合再登録不可（10日間ルール相当）と段階的昇降格評価を導入",
      "Ver 2.62：1軍未出場時のPS出場防止、月間ログへの2軍全項目出力、QO拒否後ルート、年俸見込みと育成降格リスク連動、プレミア12進行停止修正"
    ]
  },
  {
    version: "Ver 2.50",
    date: "2026-11-25",
    title: "NPB実例準拠の年俸査定刷新 ＆ 戦力外・精密検査の拡張",
    items: [
      "若手ブレイク（1,600万円以下特例・育成からの大幅昇給）や3〜5年目1億円突破を再現する年俸ロジックに刷新、MVP・複数冠時の減額防止を追加",
      "Ver 2.51：大社下位2年目戦力外緩和、高卒下位見切り強化、育成上限短縮、2軍の帝王見切り、32歳以上世代交代、チーム順位連動を追加",
      "Ver 2.52：戦力外直後の他球団オファー＆他球団育成移籍を追加、他球団獲得合算上限30%・海外活躍時NPB復帰上限40%へ調整",
      "Ver 2.53：オフ精密検査・手術を契約更改前後へ拡張し、契約更改前手術時のリハビリ育成契約打診を追加",
      "Ver 2.54：カムバック賞基準厳格化、代表常連評価の複数回活躍条件化、メジャー帰りNPBオファー数を成績・能力連動（0〜6球団）に刷新"
    ]
  },
  {
    version: "Ver 2.40",
    date: "2026-11-24",
    title: "選手作成「弱点・クセ」システムの実装",
    items: [
      "アピールポイントと組み合わせられるトレードオフ型の「弱点・クセ」機能を追加（投手・野手各6種）",
      "Ver 2.41：選手作成UIを横並び2列レイアウト化し、キャッチフレーズ表記を統一",
      "Ver 2.42：「身体能力特化」へ入替、弱点項目の成長上限低下、コントロール・選球眼と四球率（BB%）を調整"
    ]
  },
  {
    version: "Ver 2.30",
    date: "2026-11-24",
    title: "MLBマイナー1A・2A導入 ＆ 低評価時の海外留学ルート",
    items: [
      "マイナー1A・2A・3Aの3階級、段階昇格（2A→メジャー飛び級含む）、1A/2A保護、低評価時の海外留学（1Aスタート）を追加",
      "Ver 2.31：社会人のMLBスタートを2Aに変更、マイナー成績タブに階級別切替表示を追加",
      "Ver 2.32：初期能力OVRの正規化、成長速度ランダム化・成長幅調整、PSステージ表記改善、先発援護率調整"
    ]
  },
  {
    version: "Ver 2.20",
    date: "2026-11-24",
    title: "MLBドラフト刷新 ＆ NPBドラフト8位制細分化",
    items: [
      "高評価時の即メジャー挑戦を「海外留学・MLBドラフト（巡目・全体順位・スロット契約金・サイン拒否）」へ刷新",
      "NPBドラフトの支配下順位を1位〜8位に細分化"
    ]
  },
  {
    version: "Ver 2.10",
    date: "2026-11-23",
    title: "終盤戦起用変動 ＆ MLB制度の深掘り",
    items: [
      "9月以降のチーム状況（優勝争い／混戦／Bクラス消化試合の若手テスト起用）を導入",
      "MLBにマイナーオプション（3回）・DFA/アウトライト拡張・ルール5ドラフト・ノンテンダーFAを実装",
      "Ver 2.11：年俸2億円以下抑制、20代1軍経験者戦力外強化、ルール5年齢制限、MLB FA日米オファーなし時独立ルート、ポスティング×国内FA競合解消",
      "Ver 2.12：海外リーグNPB復帰率＆米独立3Aオファー率を調整",
      "Ver 2.13：通算育成年数制限、育成3年目以降の2軍成績更新化、専念ルート31歳以降衰退強化、高卒1年目＝2027年基準へ統一"
    ]
  },
  {
    version: "Ver 2.00",
    date: "2026-11-22",
    title: "ウインターリーグ ＆ 戦力外後の海外・社会人復帰ルート",
    items: [
      "若手ウインターリーグ派遣（プエルトリコ中堅向け含む）を実装",
      "戦力外後の新ルートとしてKBO・CPBL・米独立・メキシコLおよび社会人野球復帰ルートを追加",
      "Ver 2.01：1軍ベンチ連続年数による戦力外判定、低能力帯の1軍出場率調整、リリーフ戦力外率微増"
    ]
  },
  {
    version: "Ver 1.90",
    date: "2026-11-21",
    title: "監督カラー・アマ専念ルート・トミー・ジョン手術",
    items: [
      "監督交代とチームカラー（攻撃/守備/バランス）による起用方針システムを導入",
      "指名漏れ後の「社会人専念（ミスター社会人）」「独立リーグ専念」ルートを追加",
      "怪我発生率調整、オフ手術・トミー・ジョン手術（長期離脱）、2軍リハビリ試合を実装"
    ]
  },
  {
    version: "Ver 1.80",
    date: "2026-11-21",
    title: "ポストシーズン ＆ 国際大会（WBC・プレミア12）",
    items: [
      "CS・日本シリーズ／MLBプレーオフの一括進行と、通算テーブルのチーム順位表示を実装",
      "WBC・プレミア12・侍ジャパン強化試合の招集基準と専用成績タブを追加",
      "Ver 1.81：無名/中堅高校のメリット調整、控え・準レギュラー時の指名順位上限を設定"
    ]
  },
  {
    version: "Ver 1.70",
    date: "2026-11-20",
    title: "アマチュア編刷新（大学・社会人・独立リーグ）",
    items: [
      "「アマ・独立L成績」タブを新設し、大学・社会人の所属ランクと毎年成績シミュレーションを実装",
      "独立リーグ（開始時選択・指名漏れ駆け込み寺）と独立からの育成スピード昇格を追加",
      "Ver 1.71：FA取得日数の役割別調整、FA宣言前オファー数予測、ポジション別戦力外耐性、選手情報パネルUI改善",
      "Ver 1.72：独立リーグ復帰年齢・指名順位バランス調整、投手2軍年度別テーブルの表示修正"
    ]
  },
  {
    version: "Ver 1.60",
    date: "2026-11-19",
    title: "育成落ち・裏ランク（球界格）・スピードスター",
    items: [
      "支配下→育成落ち＆再昇格・戦力外判定、通算実績に基づく裏ランク（球界格）を導入",
      "野手アピールポイント「スピードスター」＆代走・守備固め出場ロジックを追加",
      "Ver 1.61：ドラフト順位による早期戦力外差異、連続トレード・現ドラ抑制、守備巧者の一塁コンバート抑止",
      "Ver 1.62：投手防御率バランス再調整、育成落ち時の他球団移籍選択を追加"
    ]
  },
  {
    version: "Ver 1.50",
    date: "2026-11-19",
    title: "フォーム変更・序列バッジ・キャリア総括UI",
    items: [
      "伸び悩み時のフォーム変更／投手役割転向イベント、MLB 3A長期滞在時のDFAリスクを追加",
      "ヘッダーの序列・ライバル数値バッジ常時表示と引退画面の「キャリア総括レポート」を実装",
      "Ver 1.51：フォーム変更失敗時の能力反映不具合修正、トライアウト一律年俸の廃止"
    ]
  },
  {
    version: "Ver 1.40",
    date: "2026-11-18",
    title: "MLB適応カーブ・球場特性・守備負担とコンバート",
    items: [
      "NPB→MLB移籍1年目の適応ペナルティ＆2〜3年目回復カーブ、MLB→NPB復帰時のリバウンド＆ブランク補正を実装",
      "本拠地球場のパークファクター、守備負担と加齢によるコンバート・DH転向を追加",
      "Ver 1.41：オフ時の球団への「直訴（コンバート・ポスティング要望）」機能を追加",
      "Ver 1.42：減額制限超え自由契約選択、国内FAオファー0〜5球団変動、FA取得日数の出身別適正化、DH守備得点修正"
    ]
  },
  {
    version: "Ver 1.30",
    date: "2026-11-17",
    title: "年俸相場刷新・即メジャー・現役ドラフト",
    items: [
      "現実相場に合わせた年俸システム調整、高評価時の即メジャー挑戦ルートを追加",
      "トレード・トライアウトのポップアップ化、現役ドラフトを実装",
      "Ver 1.31：称号の大幅追加（2000/3000安打、400/500本塁打など）"
    ]
  },
  {
    version: "Ver 1.20",
    date: "2026-11-17",
    title: "投手キャリア実装",
    items: [
      "投手パラメータ6項目・先発/中継ぎ/抑えの成績ロジック・投手イベントを追加",
      "Ver 1.21：先発の負け数・防御率バランス調整、MLB帰国時の年俸NaN不具合を修正"
    ]
  },
  {
    version: "Ver 1.10",
    date: "2026-11-17",
    title: "基本システム拡張（称号・FA選択・資金分離）",
    items: [
      "称号システム、FA移籍球団選択、所持金と生涯獲得年俸の分離を実装",
      "Ver 1.11：高校スカウト評価の初期値ランダム化、監督・ファン評価の活用幅を拡大",
      "Ver 1.12：2軍成績に基づく1軍昇格判定と2軍出場調整、高卒・大卒の1軍起用補正",
      "Ver 1.13：イベントログ・成績表レイアウト整理"
    ]
  },
  {
    version: "Ver 1.00",
    date: "2026-11-17",
    title: "初期ベース版",
    items: [
      "高校時代〜NPBプロ143試合〜引退までの基本シミュレーション基盤（野手）を実装"
    ]
  }
];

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
    teamStrength: (() => {
      const baseStr = typeof t.teamStrength === "number" ? t.teamStrength : 4;
      if (typeof teamsData !== "undefined" && teamsData[teamKey] && typeof getEraDynastyShift === "function") {
        const dShift = getEraDynastyShift(teamKey);
        if (dShift) return Math.max(1, Math.min(6.5, Number((baseStr + dShift).toFixed(2))));
      }
      return baseStr;
    })(),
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

      // 順位に応じた戦力（teamStrength）の年次変動（長期の世代交代・黄金期と再建期の循環を再現）
      let strDelta = (Math.random() * 0.72) - 0.36;
      if (rank === 1) {
        strDelta += (d.streakTop >= 5 ? -0.58 : (d.streakTop >= 3 ? -0.42 : 0.06));
      } else if (rank === 2) {
        strDelta += (d.streakTop >= 5 ? -0.42 : (d.streakTop >= 3 ? -0.26 : 0.03));
      } else if (rank === 3) {
        strDelta += (d.streakTop >= 5 ? -0.24 : 0);
      } else if (rank === 4) {
        strDelta += (d.streakBottom >= 4 ? 0.20 : -0.04);
      } else if (rank === 5) {
        strDelta += (d.streakBottom >= 4 ? 0.38 : (d.streakBottom >= 2 ? 0.24 : -0.06));
      } else if (rank === 6) {
        strDelta += (d.streakBottom >= 4 ? 0.52 : (d.streakBottom >= 2 ? 0.34 : -0.08));
      }
      // まれに大型補強や若手大ブレイク／主力流出で大きく動く
      const shockRoll = Math.random();
      if (shockRoll < 0.10) strDelta += 0.55;
      else if (shockRoll > 0.90) strDelta -= 0.55;

      // リーグ平均（4.0）への緩やかな平均回帰＋球団固有カラーの微弱アンカー
      const baseStr = typeof base.teamStrength === "number" ? base.teamStrength : 4;
      strDelta += (4.0 - d.teamStrength) * 0.11 + (baseStr - d.teamStrength) * 0.04;
      d.teamStrength = round2(clamp(d.teamStrength + strDelta, 2.2, 5.8));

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
      const strongPitch = d.pitchWeight >= 1.045 || ((d.pitchWeight - d.batWeight) >= 0.05 && d.pitchWeight >= 1.01);
      const strongBat = d.batWeight >= 1.045 || ((d.batWeight - d.pitchWeight) >= 0.05 && d.batWeight >= 1.01);
      const weakPitch = d.pitchWeight <= 0.96;
      const weakBat = d.batWeight <= 0.96;

      if (d.teamStrength >= 4.75) {
        if (strongPitch && strongBat) {
          d.identity = d.faAggression >= 1.12 ? "常勝・投打圧倒＆FA積極型" : "投打充実・黄金期型";
          d.stylePool = d.faAggression >= 1.12 ? ["VETERAN", "OFFENSE"] : ["BALANCED", "DEFENSE"];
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
      } else if (d.teamStrength <= 3.70 && rank >= 5) {
        d.identity = strongPitch ? "投手中心・打線再建型" : (strongBat ? "打線中心・投手再建型" : "再建・若手育成型");
        d.stylePool = ["YOUTH", strongPitch ? "DEFENSE" : "OFFENSE"];
      } else if (strongPitch && !strongBat) {
        d.identity = "投手王国・堅守型";
        d.stylePool = ["DEFENSE", "BALANCED"];
      } else if (strongBat && !strongPitch) {
        d.identity = "強力打線・攻撃型";
        d.stylePool = ["OFFENSE", "YOUTH"];
      } else if (d.faAggression >= 1.12) {
        d.identity = "FA積極・勝負重視型";
        d.stylePool = ["VETERAN", "BALANCED"];
      } else if (d.streakTop >= 2) {
        d.identity = "Aクラス定着・勝負期型";
        d.stylePool = ["BALANCED", "VETERAN"];
      } else if (d.streakBottom >= 2) {
        d.identity = "再建・若手抜擢型";
        d.stylePool = ["YOUTH", "BALANCED"];
      } else if (d.pitchWeight > d.batWeight + 0.025) {
        d.identity = "投手主導・堅守バランス型";
        d.stylePool = ["DEFENSE", "BALANCED"];
      } else if (d.batWeight > d.pitchWeight + 0.025) {
        d.identity = "打線重視・機動攻撃型";
        d.stylePool = ["OFFENSE", "YOUTH"];
      } else {
        d.identity = "若手育成・バランス型";
        d.stylePool = ["YOUTH", "BALANCED"];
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

// 各球団の永久欠番（および事実上の永久欠番）
const RETIRED_UNIFORM_NUMBERS = {
  // NPB
  YG: [1, 3, 4, 14, 16, 34],
  T: [10, 11, 23],
  D: [10, 15],
  C: [3, 8, 15],
  L: [24],
  E: [10, 77],
  F: [11, 100],
  M: [26],
  B: [51],
  H: [15, 89],
  // MLB（全球団共通）
  MLB_GLOBAL: [42],
  // CPBL
  CTBC: [23, 67],
  UL: [1, 56],
  FG: [39],
  RM: [10]
};

function getRetiredUniformNumbers(teamKey, leagueMode) {
  if (leagueMode === "MLB" || (typeof mlbTeamsData !== "undefined" && teamKey && mlbTeamsData[teamKey])) {
    return [...RETIRED_UNIFORM_NUMBERS.MLB_GLOBAL];
  }
  const list = teamKey && RETIRED_UNIFORM_NUMBERS[teamKey];
  return Array.isArray(list) ? [...list] : [];
}

const typeData = {
  slugger:    { name: "スラッガー",         init: { contact: 28, power: 48, eye: 28, speed: 30, defense: 26, arm: 46 }, growth: { contact: 2.2, power: 4.4, eye: 2.0, speed: 0.8, defense: 1.4, arm: 1.2 }, guarantee: ["power"], guaranteeMin: 62 },
  contact:    { name: "アベレージヒッター", init: { contact: 46, power: 22, eye: 36, speed: 40, defense: 26, arm: 36 }, growth: { contact: 4.2, power: 1.4, eye: 3.2, speed: 1.2, defense: 1.4, arm: 0.6 }, guarantee: ["contact", "eye"], guaranteeMin: 62 },
  speedstar:  { name: "スピードスター",     init: { contact: 35, power: 16, eye: 26, speed: 54, defense: 37, arm: 38 }, growth: { contact: 2.6, power: 0.8, eye: 2.0, speed: 3.6, defense: 2.4, arm: 0.6 }, guarantee: ["speed"], guaranteeMin: 62 },
  defender:   { name: "守備職人",           init: { contact: 24, power: 18, eye: 26, speed: 44, defense: 47, arm: 47 }, growth: { contact: 2.2, power: 1.0, eye: 2.0, speed: 1.4, defense: 4.2, arm: 1.2 }, guarantee: ["defense", "arm"], guaranteeMin: 62 },
  athlete:    { name: "アスリート",         init: { contact: 25, power: 34, eye: 22, speed: 49, defense: 30, arm: 46 }, growth: { contact: 2.6, power: 2.6, eye: 1.8, speed: 1.4, defense: 2.4, arm: 1.2 }, guarantee: ["speed", "arm", "power"], guaranteeMin: 62 },
  allRounder: { name: "バランス型",         init: { contact: 35, power: 34, eye: 34, speed: 35, defense: 34, arm: 34 }, growth: { contact: 2.4, power: 2.4, eye: 2.4, speed: 1.2, defense: 2.4, arm: 1.2 }, guarantee: ["contact", "power", "eye", "defense"], guaranteeMin: 62 },
  obpMaster:  { name: "出塁の鬼",           init: { contact: 42, power: 20, eye: 50, speed: 38, defense: 27, arm: 29 }, growth: { contact: 3.4, power: 1.0, eye: 4.4, speed: 1.2, defense: 1.4, arm: 0.6 }, guarantee: ["eye", "contact"], guaranteeMin: 62 },
  powerSpeed: { name: "核弾頭スラッガー",   init: { contact: 30, power: 44, eye: 27, speed: 48, defense: 26, arm: 31 }, growth: { contact: 2.2, power: 3.6, eye: 1.6, speed: 3.0, defense: 1.0, arm: 0.6 }, guarantee: ["power", "speed"], guaranteeMin: 62 }
};
Object.defineProperty(typeData, "leadoff", { value: typeData.contact, enumerable: false });

const pitcherTypeData = {
  powerPitcher:    { name: "速球派",     init: { velocity: 47, control: 27, stamina: 38, breaking: 34, recovery: 34, defense: 30 }, growth: { velocity: 4.0, control: 1.4, stamina: 2.2, breaking: 2.2, recovery: 1.4, defense: 0.8 }, guarantee: ["velocity"], guaranteeMin: 62 },
  controlPitcher:  { name: "技巧派",     init: { velocity: 28, control: 47, stamina: 36, breaking: 35, recovery: 30, defense: 34 }, growth: { velocity: 1.4, control: 4.2, stamina: 2.0, breaking: 2.0, recovery: 1.0, defense: 1.4 }, guarantee: ["control"], guaranteeMin: 62 },
  sinkerAce:       { name: "軟投派",     init: { velocity: 26, control: 38, stamina: 32, breaking: 47, recovery: 33, defense: 34 }, growth: { velocity: 1.2, control: 2.8, stamina: 1.6, breaking: 4.2, recovery: 1.0, defense: 1.2 }, guarantee: ["breaking"], guaranteeMin: 62 },
  ironman:         { name: "本格派",     init: { velocity: 37, control: 30, stamina: 45, breaking: 28, recovery: 42, defense: 28 }, growth: { velocity: 2.2, control: 1.6, stamina: 3.8, breaking: 1.4, recovery: 2.2, defense: 0.8 }, guarantee: ["stamina", "recovery"], guaranteeMin: 62 },
  doctorK:         { name: "ドクターK型",       init: { velocity: 45, control: 25, stamina: 31, breaking: 47, recovery: 34, defense: 28 }, growth: { velocity: 3.4, control: 1.2, stamina: 1.6, breaking: 3.6, recovery: 1.4, defense: 0.8 }, guarantee: ["velocity", "breaking"], guaranteeMin: 62 },
  allRoundPitcher: { name: "バランス型",       init: { velocity: 35, control: 35, stamina: 35, breaking: 35, recovery: 35, defense: 35 }, growth: { velocity: 2.2, control: 2.2, stamina: 2.2, breaking: 2.2, recovery: 1.6, defense: 1.6 }, guarantee: ["velocity", "control", "stamina", "breaking"], guaranteeMin: 62 },
  groundballer:    { name: "省エネ職人",       init: { velocity: 24, control: 44, stamina: 42, breaking: 32, recovery: 26, defense: 42 }, growth: { velocity: 1.0, control: 3.4, stamina: 2.8, breaking: 1.6, recovery: 1.0, defense: 2.2 }, guarantee: ["control", "stamina", "defense"], guaranteeMin: 62 },
  trickster:       { name: "変則魔球マスター", init: { velocity: 23, control: 40, stamina: 29, breaking: 51, recovery: 35, defense: 32 }, growth: { velocity: 0.8, control: 2.8, stamina: 1.6, breaking: 4.4, recovery: 1.4, defense: 1.0 }, guarantee: ["breaking"], guaranteeMin: 64 }
};

const posInitModData = {
  C:    { contact: -3, eye: 2, speed: -5, defense: 3, arm: 3 },
  "1B": { contact: 2, power: 4, eye: 2, speed: -3, defense: -3, arm: -2 },
  "2B": { contact: 2, power: -4, speed: 3, defense: 2, arm: -3 },
  "3B": { contact: -2, power: 4, speed: -3, defense: -2, arm: 3 },
  SS:   { contact: -3, power: -3, speed: 1, defense: 3, arm: 2 },
  OF:   { power: 1, eye: -3, speed: 2, defense: -3, arm: 3 },
  SP:   { velocity: -3, control: -1, stamina: 7, breaking: -4, recovery: 1 },
  RP:   { velocity: 4, control: -2, stamina: -10, breaking: 2, recovery: 6 }
};

/**
 * 選手作成時の弱点・クセ定義（初期OVRを保ったまま長所とトレードオフで個性を出す）。
 */
const weaknessData = {
  none:         { name: "標準",           isPitcher: null,  icon: "⚖️", desc: "クセのない標準型",           initMod: {},                                          growthMult: {} },
  // 野手用（7種）
  lowContact:   { name: "粗削り",         isPitcher: false, icon: "💥", desc: "確実性△・一発と強肩○",     initMod: { contact: -10, power: 7, arm: 3 },            growthMult: { contact: 0.85, power: 1.12, arm: 1.06 } },
  slowFoot:     { name: "鈍足",           isPitcher: false, icon: "🐢", desc: "走力△・パワーと選球眼○",   initMod: { speed: -10, power: 5, eye: 5 },              growthMult: { speed: 0.80, power: 1.10, eye: 1.10 } },
  poorFielding: { name: "守備難",         isPitcher: false, icon: "🩹", desc: "守備△・打撃センス○",       initMod: { defense: -7, arm: -3, contact: 6, eye: 4 },  growthMult: { defense: 0.82, contact: 1.10, eye: 1.08 } },
  armSpeedType: { name: "身体能力特化",   isPitcher: false, icon: "⚡", desc: "ミート△・脚と肩○",         initMod: { contact: -10, speed: 5, arm: 5 },          growthMult: { contact: 0.82, speed: 1.10, arm: 1.10 } },
  slapHitter:   { name: "俊足貧打",       isPitcher: false, icon: "👟", desc: "ミートとパワー△・走力○",   initMod: { speed: 10, contact: -5, power: -5 },         growthMult: { speed: 1.12, contact: 0.88, power: 0.88 } },
  freeSwinger:  { name: "悪球打ち",       isPitcher: false, icon: "😤", desc: "選球眼△・ミート○",         initMod: { eye: -10, contact: 10 },                     growthMult: { eye: 0.80, contact: 1.15 } },
  lowPower:     { name: "非力",           isPitcher: false, icon: "🪶", desc: "パワー△・走力と守備○",     initMod: { power: -10, speed: 5, defense: 5 },          growthMult: { power: 0.80, speed: 1.10, defense: 1.10 } },
  // 投手用（6種）
  wildPitch:    { name: "ノーコン",       isPitcher: true,  icon: "🔥", desc: "制球△・剛速球と変化○",     initMod: { control: -10, velocity: 6, breaking: 4 },    growthMult: { control: 0.82, velocity: 1.12, breaking: 1.08 } },
  slowBall:     { name: "軟投・遅球",     isPitcher: true,  icon: "🌀", desc: "球速△・変化球と制球○",     initMod: { velocity: -10, breaking: 6, control: 4 },    growthMult: { velocity: 0.80, breaking: 1.12, control: 1.10 } },
  lowStamina:   { name: "スタミナ不足",   isPitcher: true,  icon: "💨", desc: "スタミナ△・球速と変化○",   initMod: { stamina: -10, velocity: 6, breaking: 4 },    growthMult: { stamina: 0.82, velocity: 1.10, breaking: 1.08 } },
  fragileBody:  { name: "虚弱",           isPitcher: true,  icon: "🧊", desc: "回復△・制球と変化球○",     initMod: { recovery: -10, control: 5, breaking: 5 },    growthMult: { recovery: 0.82, control: 1.10, breaking: 1.10 } },
  straightOnly: { name: "直球ゴリ押し",   isPitcher: true,  icon: "🎈", desc: "変化球△・剛球とスタミナ○", initMod: { breaking: -10, velocity: 6, stamina: 4 },    growthMult: { breaking: 0.80, velocity: 1.12, stamina: 1.08 } },
  controlFirst: { name: "制球偏重",       isPitcher: true,  icon: "🪡", desc: "球速とスタミナ△・制球○", initMod: { velocity: -5, stamina: -5, control: 10 },    growthMult: { velocity: 0.88, stamina: 0.88, control: 1.15 } }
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
  "ドクターK型":       ["フォーク", "縦スライダー", "スプリット", "高速スライダー"],
  "バランス型":        ["スライダー", "フォーク", "チェンジアップ", "カットボール", "カーブ"],
  "省エネ職人":        ["ツーシーム", "シンカー", "カットボール", "シュート"],
  "変則魔球マスター":  ["ナックルカーブ", "シンカー", "パーム", "魔球スライダー", "チェンジアップ"],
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
  B: { rank: "B", label: "丈夫",         mult: 0.68, heavyMod: 0.72, bg: "#2563eb", color: "white" },
  C: { rank: "C", label: "普通",         mult: 0.90, heavyMod: 0.86, bg: "#64748b", color: "white" },
  D: { rank: "D", label: "やや脆い",     mult: 1.45, heavyMod: 1.2, bg: "#d97706", color: "white" },
  E: { rank: "E", label: "ガラス体質",   mult: 2.00, heavyMod: 1.45, bg: "#dc2626", color: "white" }
};

const curveData = {
  super_early: { name: "早熟・閃光型",   peakStart: 23, peakEnd: 25, declineStart: 27, targetRetire: 33, earlyMult: 1.45, burstMult: 1.65, declineMult: 1.35 },
  early:       { name: "早熟・持続型",   peakStart: 24, peakEnd: 28, declineStart: 30, targetRetire: 36, earlyMult: 1.10, burstMult: 1.28, declineMult: 1.08 },
  normal:      { name: "普通・王道型",   peakStart: 26, peakEnd: 30, declineStart: 31, targetRetire: 37, earlyMult: 0.80, burstMult: 1.25, declineMult: 1.00 },
  steady:      { name: "安定・長期型",   peakStart: 26, peakEnd: 30, declineStart: 32, targetRetire: 39, earlyMult: 0.68, burstMult: 1.05, declineMult: 0.82 },
  late:        { name: "大器晩成型",     peakStart: 30, peakEnd: 33, declineStart: 35, targetRetire: 40, earlyMult: 0.55, burstMult: 1.55, declineMult: 1.05 },
  super_late:  { name: "超晩成・鉄人型", peakStart: 32, peakEnd: 35, declineStart: 37, targetRetire: 42, earlyMult: 0.52, burstMult: 1.25, declineMult: 0.72 }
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
          player.injuryGamesLeft = scaleInjuryGames(20 + Math.floor(Math.random() * 26), 5);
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
          player.injuryGamesLeft = scaleInjuryGames(10 + Math.floor(Math.random() * 11), 3);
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
        cost: 100,
        label: "自費 100万で通訳・専用サポートを手配（走力+2・信頼+5）",
        pLabel: "自費 100万で通訳・専用サポートを手配（回復+2・信頼+5）",
        action: withPaidCost(100, () => {
          addStat(isPitcherNow() ? "recovery" : "speed", 2);
          addTrust(5);
          return "サポート体制を整えたことで移動疲れが激減し、コーチとの連携もスムーズになった！";
        })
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
    condition: (p) => p.leagueMode !== "JP_INDIE" && (p.current1.g || 0) > 0 && p.fanSupport >= 60,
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
        label: "野球に集中するため丁重に辞退する（監督信頼+8 / ミート+1）",
        pLabel: "野球に集中するため丁重に辞退する（監督信頼+8 / 球速+1）",
        action: () => {
          addTrust(8);
          addStat(isPitcherNow() ? "velocity" : "contact", 1);
          return "「今は野球一本で勝負したい」というストイックな姿勢が首脳陣から絶賛された！";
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
        cost: 300,
        label: "自費 300万でチーム全員の食事会を開く（監督信頼+8・支持率+6）",
        action: withPaidCost(300, () => {
          addTrust(8);
          addFan(6);
          return "豪華な決起集会でチームが一丸に！首脳陣からもリーダーシップを高く評価された。";
        })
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
        cost: 200,
        label: "自費 200万で特注グラブをオーダー（守備力+2）",
        action: withPaidCost(200, () => {
          addStat("defense", 2);
          return "手に吸い付くような特注グラブが完成！捕球と持ち替えのスピードが格段に上がった！";
        })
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
        cost: 500,
        label: "自費 500万で最新リカバリー機器・特別手配（走力+2・調子+1）",
        pLabel: "自費 500万で最新リカバリー機器・特別手配（回復+2・調子+1）",
        action: withPaidCost(500, () => {
          addStat(isPitcherNow() ? "recovery" : "speed", 2);
          shiftCondition(1);
          return "最新の疲労回復メソッドを導入し、タフなメジャー日程でもベストコンディションを維持！";
        })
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
        label: "MLBのテンポとゾーンに積極適応する（75%: 選球眼+2・監督信頼+4 / 25%: 調子↓）",
        pLabel: "MLBのテンポとゾーンに積極適応する（75%: 制球+2・監督信頼+4 / 25%: 調子↓）",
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
    condition: (p) => p.leagueMode !== "JP_INDIE" && p.proYear >= 2 && (p.current1.g || 0) >= 15,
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
        label: "経験と技術でポジションを死守する（守備+2・監督信頼+5 / 調子-1段階）",
        pLabel: "経験と技術でポジションを死守する（制球+2・監督信頼+5 / 調子-1段階）",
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
  },
  {
    title: "🌙 選手寮の夜間自主トレ",
    condition: (p) => (p.proYear || 1) <= 3 && (p.age || 20) <= 23,
    text: "消灯後の選手寮や室内練習場が静まり返っています。もうひと振り追い込んでライバルに差をつけますか？",
    pText: "消灯後の選手寮や室内練習場が静まり返っています。シャドーピッチングや体幹トレでもう一踏ん張りしますか？",
    choices: [
      {
        label: "限界まで居残り追い込み（ミート＆上限UP / 疲労・信頼低下リスク）",
        pLabel: "限界まで居残り追い込み（制球＆上限UP / 疲労・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          const mainKey = isPitcherNow() ? "control" : "contact";
          if (r < 0.20) {
            addPot(mainKey, 2);
            addStat(mainKey, 2);
            return "【大成功】静かな夜間の反復で理想の感覚を掴み、技術と限界値が大きく伸びた！";
          }
          if (r < 0.75) {
            addStat(mainKey, 2);
            shiftCondition(-1);
            return "【成功】深夜まで集中してフォームを固め、確かな手応えを得た！（少し疲労が残った）";
          }
          shiftCondition(-2);
          addTrust(-3);
          return "【失敗】寝不足のまま翌日の練習を迎えてしまい、動きが重く首脳陣の目も厳しくなった…。";
        }
      },
      {
        label: "睡眠管理を徹底して回復を優先する（調子+1・走力+1）",
        pLabel: "睡眠管理を徹底して回復を優先する（調子+1・回復+1）",
        action: () => {
          shiftCondition(1);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "質の高い睡眠で疲労を完全に抜き、軽やかなコンディションを取り戻した！";
        }
      }
    ]
  },
  {
    title: "🔥 2軍鬼コーチの地獄の特守・投げ込み",
    condition: (p) => Boolean(p.isIkusei) || (p.leagueMode === "MLB" && p.mlbRosterStatus === "MINORS") || (p.current1?.g || 0) === 0,
    text: "2軍の名物鬼コーチが「覚悟があるなら徹底的に鍛えてやるぞ！」と特守メニューに誘ってきました。",
    pText: "2軍の名物鬼コーチが「覚悟があるなら徹底的に鍛えてやるぞ！」とブルペンでの投げ込みメニューに誘ってきました。",
    choices: [
      {
        label: "鬼メニューに食らいつく（守備＆上限大幅UP・信頼UP / 軽傷リスク）",
        pLabel: "鬼メニューに食らいつく（スタミナ＆上限大幅UP・信頼UP / 軽傷リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "stamina" : "defense";
          if (r < 0.20) {
            addPot(key, 2);
            addStat(key, 3);
            addTrust(10);
            return "【大成功】限界を超えた先に壁を突破！鬼コーチも唸る成長を遂げ、首脳陣からの評価が急上昇した！";
          }
          if (r < 0.75) {
            addStat(key, 2);
            addTrust(6);
            shiftCondition(-1);
            return "【成功】泥まみれになりながらメニューを完遂し、粘り強い姿勢が高く評価された！（疲労は残った）";
          }
          player.injuryGamesLeft = scaleInjuryGames(7 + Math.floor(Math.random() * 8), 2);
          shiftCondition(-1);
          return `<span style="color:#c53030; font-weight:bold;">【失敗】オーバーワークで張りが出てしまい、大事をとって軽傷離脱となった…（全治${player.injuryGamesLeft}試合）。</span>`;
        }
      },
      {
        label: "無理せずフォーム確認に徹する（ミート+1・監督信頼+4）",
        pLabel: "無理せずフォーム確認に徹する（制球+1・監督信頼+4）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          addTrust(4);
          return "基礎のバランスを丁寧に確かめ、安定した動きでコーチに好印象を与えた。";
        }
      }
    ]
  },
  {
    title: "🌟 1軍抜擢チャンスの実戦アピール",
    condition: (p) => p.leagueMode !== "JP_INDIE" && (p.proYear || 1) <= 3 && (p.current1?.g || 0) < 25,
    text: "首脳陣が若手のテスト起用を検討しています。限られたチャンスでどうアピールしますか？",
    choices: [
      {
        label: "一発や全力プレーで魅せる（信頼・支持＆パワーUP / 信頼・調子低下リスク）",
        pLabel: "剛球や全力投球で魅せる（信頼・支持＆球速UP / 信頼・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addTrust(14);
            addFan(10);
            addStat(isPitcherNow() ? "velocity" : "power", 1);
            return "【大成功】圧巻のフルパワーで首脳陣とファンの度肝を抜き、1軍定着へ大きく前進した！";
          }
          if (r < 0.70) {
            addTrust(8);
            addFan(4);
            return "【成功】ハツラツとした積極プレーが光り、ベンチからの期待値が高まった！";
          }
          addTrust(-6);
          shiftCondition(-1);
          return "【失敗】気負いが空回りしてミスを連発…。ほろ苦いアピールとなってしまった。";
        }
      },
      {
        label: "堅実なチームプレーで信頼を積む（選球眼+1・監督信頼+5）",
        pLabel: "堅実な投球と役割遂行で信頼を積む（制球+1・監督信頼+5）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 1);
          addTrust(5);
          return "派手さはなくとも手堅い仕事ぶりで、首脳陣に計算できる戦力だと印象づけた。";
        }
      }
    ]
  },
  {
    title: "🧤 捕手限定：配球ノート＆盗塁阻止特訓",
    condition: (p) => !p.isPitcher && p.posKey === "C",
    text: "正捕手の座を盤石にするため、バッテリーコーチから「スローイングの抜本見直し」か「配球ノートの徹底研究」を提案されました。",
    choices: [
      {
        label: "盗塁阻止へスローイング改造（肩力＆上限・守備UP / 肩力・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("arm", 2);
            addStat("arm", 3);
            addStat("defense", 2);
            return "【大成功】握り替えからステップまで完璧に噛み合い、二塁へ矢のような送球が炸裂する強肩捕手へ進化した！";
          }
          if (r < 0.75) {
            addStat("arm", 2);
            addStat("defense", 1);
            return "【成功】無駄の少ないスローイングが身につき、盗塁阻止の精度が向上した！";
          }
          addStat("arm", -1);
          shiftCondition(-1);
          return "【失敗】ステップのタイミングが狂って送球が乱れ、肩の感覚も少し鈍ってしまった…。";
        }
      },
      {
        label: "相手打者の配球ノートを徹底研究する（選球眼+2・監督信頼+6）",
        action: () => {
          addStat("eye", 2);
          addTrust(6);
          return "緻密なデータと配球の組み立てが投手陣の信頼を集め、打席での読みも鋭くなった！";
        }
      }
    ]
  },
  {
    title: "👁️ 究極の選球眼・ゾーン見極め特訓",
    condition: (p) => !p.isPitcher && (p.typeKey === "obpMaster" || (p.stats?.eye || 0) >= 65),
    text: "ボール1個分の見極めをさらに極めるため、高速マシンを使った視認・選球眼の特殊トレーニングの機会を得ました。",
    choices: [
      {
        label: "極限のゾーン見極め特訓（選球眼＆上限・ミートUP / ミート・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("eye", 2);
            addStat("eye", 3);
            addStat("contact", 2);
            return "【大成功】投手の指先から球種とコースが丸見えに！出塁率を支配する究極の選球眼を手に入れた！";
          }
          if (r < 0.75) {
            addStat("eye", 2);
            addStat("contact", 1);
            return "【成功】際どいコースの見極めがさらに洗練され、打席での余裕が生まれた！";
          }
          addStat("contact", -1);
          shiftCondition(-1);
          return "【失敗】ボールを見ようとしすぎて踏み込みが甘くなり、スイングのタイミングを崩してしまった…。";
        }
      },
      {
        label: "狙い球を絞るオーソドックスな打撃練習（ミート+1・選球眼+1）",
        action: () => {
          addStat("contact", 1);
          addStat("eye", 1);
          return "甘い球を一発で仕留める意識を確かめ、確実性と選球眼をバランスよく伸ばした。";
        }
      }
    ]
  },
  {
    title: "⚡ 走攻のギア調整・トリプルスリーへの道",
    condition: (p) => !p.isPitcher && (p.typeKey === "powerSpeed" || ((p.stats?.power || 0) >= 60 && (p.stats?.speed || 0) >= 65)),
    text: "長打力と機動力を高い次元で両立させるため、スプリントとフルスイングを融合させる高負荷メニューが組まれました。",
    choices: [
      {
        label: "走攻のギアを一段引き上げる（パワー・走力＆上限UP / 疲労・走力低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("power", 1);
            addPot("speed", 1);
            addStat("power", 2);
            addStat("speed", 2);
            return "【大成功】爆発的な出力とスピードが完全に噛み合い、走攻で相手バッテリーを圧倒する領域へ突入した！";
          }
          if (r < 0.75) {
            addStat("power", 2);
            addStat("speed", 1);
            shiftCondition(-1);
            return "【成功】力強い打球と鋭い走塁の手応えを掴んだ！（ハードワークでやや疲労が残った）";
          }
          addStat("speed", -1);
          shiftCondition(-2);
          return "【失敗】下半身に強い疲労が溜まり、持ち味のスピードとキレを落としてしまった…。";
        }
      },
      {
        label: "盗塁スタートの精度を集中して磨く（走力+2・支持+4）",
        action: () => {
          addStat("speed", 2);
          addFan(4);
          return "リスクを抑えつつ一歩目の加速と帰塁技術を磨き、ファンの声援をさらに集めた！";
        }
      }
    ]
  },
  {
    title: "🩺 ベテランの肉体メンテナンス革命",
    condition: (p) => (p.age || 20) >= 34,
    text: "年齢を重ねて回復の遅れを感じる中、ベテラン選手向けの最新コンディショニング専門クリニックを紹介されました。",
    choices: [
      {
        cost: 300,
        label: "最新ケアを導入する（300万｜ケガ耐性・走力・調子UP / 不発リスク）",
        pLabel: "最新ケアを導入する（300万｜ケガ耐性・回復・調子UP / 不発リスク）",
        action: withPaidCost(300, () => {
          const r = Math.random();
          const statKey = isPitcherNow() ? "recovery" : "speed";
          if (r < 0.25) {
            addStat(statKey, 2);
            shiftCondition(1);
            const newRes = typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
            if (newRes) {
              return `【大成功】体質改善メソッドが完璧に定着し、ケガ耐性が「${newRes}」へ上昇！身体の軽さと調子も劇的に上向いた！`;
            }
            addPot(statKey, 2);
            return "【大成功】既に最高クラスの頑丈な肉体（ケガ耐性A）がさらに研ぎ澄まされ、潜在上限+2とともにコンディションが急上昇した！";
          }
          if (r < 0.80) {
            addStat(statKey, 2);
            shiftCondition(1);
            return "【成功】丁寧なボディケアが功を奏し、年齢を感じさせないキレと調子を取り戻した！";
          }
          shiftCondition(-1);
          return "【失敗】慣れない施術に身体が馴染まず、逆に軽い張りを残してしまった…。";
        })
      },
      {
        label: "休養とストレッチで堅実に体調維持（調子+1・監督信頼+3）",
        action: () => {
          shiftCondition(1);
          addTrust(3);
          return "無理な冒険は避け、長年の経験に基づいた入念なストレッチでコンディションを整えた。";
        }
      }
    ]
  },
  {
    title: "🎯 熟練の代打・ワンポイントの極意",
    condition: (p) => (p.age || 20) >= 33,
    text: "ベテランの経験値が光る勝負どころ。限られた出番でも一振りで決める集中力をどう磨きますか？",
    pText: "ベテランの経験値が光る勝負どころ。ピンチやワンポイントでも一球で仕留める集中力をどう磨きますか？",
    choices: [
      {
        label: "一発勝負の集中特訓に挑む（ミート・選球眼大幅UP / 調子低下リスク）",
        pLabel: "一発勝負の集中特訓に挑む（変化球・制球大幅UP / 調子低下リスク）",
        action: () => {
          const r = Math.random();
          const k1 = isPitcherNow() ? "breaking" : "contact";
          const k2 = isPitcherNow() ? "control" : "eye";
          if (r < 0.20) {
            addStat(k1, 3);
            addStat(k2, 2);
            return "【大成功】極限の集中状態を自在に作れるようになり、勝負どころでの精度が飛躍的に高まった！";
          }
          if (r < 0.75) {
            addStat(k1, 2);
            addStat(k2, 1);
            return "【成功】ベテランらしい老獪な間合いを掴み、少ないチャンスで結果を残す感覚が研ぎ澄まされた！";
          }
          shiftCondition(-2);
          return "【失敗】力みすぎて感覚を崩してしまい、コンディションを大きく落としてしまった…。";
        }
      },
      {
        label: "ベンチの精神的支柱に徹してチームを鼓舞する（監督信頼+10・支持+6）",
        action: () => {
          addTrust(10);
          addFan(6);
          return "ベンチからの的確な声掛けと気配りでチームをまとめ上げ、監督・ファン双方から厚い信頼を得た！";
        }
      }
    ]
  },
  {
    title: "📰 大記録目前のメディア殺到と重圧",
    condition: (p) => (p.proYear || 1) >= 8 || (p.career1?.h || 0) >= 900 || (p.career1?.hr || 0) >= 180 || (p.career1?.w || 0) >= 90 || (p.career1?.sv || 0) >= 90,
    text: "大きな節目や実績にメディアとファンの視線が集中しています。高まる注目とプレッシャーにどう向き合いますか？",
    choices: [
      {
        label: "注目を力に堂々と宣言する（支持率・パワー大幅UP / 重圧で調子・支持低下リスク）",
        pLabel: "注目を力に堂々と宣言する（支持率・球速大幅UP / 重圧で調子・支持低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addFan(25);
            addStat(key, 2);
            shiftCondition(1);
            return "【大成功】大舞台の重圧をエネルギーに変え、圧巻のオーラで球場全体を味方につけた！";
          }
          if (r < 0.70) {
            addFan(14);
            addStat(key, 1);
            return "【成功】堂々たる受け答えがファンの心を掴み、プレーの力強さも増した！";
          }
          shiftCondition(-2);
          addFan(-6);
          return "【失敗】周囲の期待と報道陣の視線に硬くなってしまい、重圧で空回りしてしまった…。";
        }
      },
      {
        label: "雑音を遮断して平常心を貫く（選球眼+2・調子+1）",
        pLabel: "雑音を遮断して平常心を貫く（制球+2・調子+1）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 2);
          shiftCondition(1);
          return "自分のルーティンを淡々とこなし、落ち着いた状態で試合に臨めるようになった！";
        }
      }
    ]
  },
  {
    title: "🗽 【MLB】ロッカールームの洗礼とチーム融和",
    condition: (p) => p.leagueMode === "MLB",
    text: "多国籍なスター選手が揃うメジャーのクラブハウスで、さらにチーム内の絆を深める絶好の機会が巡ってきました。",
    choices: [
      {
        cost: 300,
        label: "差し入れ＆食事会を主催（300万｜信頼・支持率大幅UP / 気疲れリスク）",
        action: withPaidCost(300, () => {
          const r = Math.random();
          if (r < 0.25) {
            addTrust(14);
            addFan(12);
            shiftCondition(1);
            return "【大成功】ジョークを交えた粋な気配りがクラブハウスで大ウケ！チームのムードメーカーとして一気に信頼を勝ち取った！";
          }
          if (r < 0.80) {
            addTrust(8);
            addFan(6);
            return "【成功】チームメイトたちと打ち解けて距離が縮まり、首脳陣からの評価も上がった！";
          }
          shiftCondition(-1);
          addTrust(3);
          return "【失敗】英語でのコミュニケーションに全力を注いだ結果、少し気疲れしてしまった…（姿勢は評価された）。";
        })
      },
      {
        label: "言葉よりグラウンドの結果で認めさせる（パワー+1・監督信頼+4）",
        pLabel: "言葉よりグラウンドの結果で認めさせる（球速+1・監督信頼+4）",
        action: () => {
          addStat(isPitcherNow() ? "velocity" : "power", 1);
          addTrust(4);
          return "黙々と結果を追求するプロフェッショナルな姿勢が、チームメイトと首脳陣に認められた。";
        }
      }
    ]
  },
  {
    title: "🏟️ 【MLB】真夏の祭典・オールスターブレイク",
    condition: (p) => p.leagueMode === "MLB" && p.mlbRosterStatus !== "MINORS" && (p.current1?.g || 0) > 0,
    text: "長いMLBシーズンの折り返しとなるオールスターブレイクに入りました。この数日間をどう過ごしますか？",
    choices: [
      {
        label: "メディア・イベントに積極参加（支持率・パワーUP / 疲労・ミート低下リスク）",
        pLabel: "メディア・イベントに積極参加（支持率・球速UP / 疲労・制球低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addFan(25);
            addStat(isPitcherNow() ? "velocity" : "power", 2);
            return "【大成功】全米のファンを魅了する華やかな立ち振る舞いとパフォーマンスで、一躍スターの座を確立した！";
          }
          if (r < 0.75) {
            addFan(14);
            shiftCondition(-1);
            return "【成功】ファンサービスとイベント出演が好評を博し人気が上昇！（休養不足で疲れは残った）";
          }
          shiftCondition(-2);
          addStat(isPitcherNow() ? "control" : "contact", -1);
          return "【失敗】イベントづくめの移動で疲労が抜けず、後半戦入りに向けてフォームの感覚を乱してしまった…。";
        }
      },
      {
        label: "後半戦へ向け完全休養をとる（調子+2・走力+1）",
        pLabel: "後半戦へ向け完全休養をとる（調子+2・回復+1）",
        action: () => {
          shiftCondition(2);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "真夏の過密日程の前に心身を完全にリフレッシュし、万全の状態で後半戦を迎えた！";
        }
      }
    ]
  },
  {
    title: "💍 人生の伴侶・家族の支え",
    condition: (p) => (p.age || 18) >= 24 && !p._marriedEventDone,
    text: "長年支えてくれたパートナーとの結婚を決意する時期がやってきました。この節目をどのように迎えますか？",
    choices: [
      {
        label: "結婚を公開発表して祝福を分かち合う（支持・調子UP・来季ケガ半減 / 気疲れリスク）",
        action: () => {
          player._marriedEventDone = true;
          const r = Math.random();
          if (r < 0.25) {
            addFan(20);
            shiftCondition(2);
            player.injuryHalvedNextSeason = true;
            return "【大成功】球界挙げての祝福ムードに包まれ、家族の徹底サポートにより心身ともに最高の充実期を迎えた！";
          }
          if (r < 0.85) {
            addFan(10);
            shiftCondition(1);
            player.injuryHalvedNextSeason = true;
            return "【成功】多くのファンから温かい祝福が届き、手厚い栄養・体調管理でコンディションも上向いた！";
          }
          addFan(8);
          shiftCondition(-1);
          return "【失敗】注目が過熱し対応に追われたことで少し気疲れが残ったが、温かな祝福の声に背中を押された。";
        }
      },
      {
        label: "静かに家族と歩み、生活面を支えてもらう（ミート+1・選球眼+1・監督信頼+8・来季ケガ率半減）",
        pLabel: "静かに家族と歩み、生活面を支えてもらう（制球+1・回復+1・監督信頼+8・来季ケガ率半減）",
        action: () => {
          player._marriedEventDone = true;
          if (isPitcherNow()) {
            addStat("control", 1);
            addStat("recovery", 1);
          } else {
            addStat("contact", 1);
            addStat("eye", 1);
          }
          addTrust(8);
          player.injuryHalvedNextSeason = true;
          return "落ち着いた家庭環境と徹底した健康管理により、野球へ100%集中できる盤石の土台が整った！";
        }
      }
    ]
  },
  {
    title: "🔥 宿命のライバルとの直接対決",
    condition: (p) => (p.proYear || 1) >= 2 && (p.current1?.g || 0) >= 20,
    text: "リーグ内でも注目される宿命のライバルとの直接対決が巡ってきました。どんなスタンスで真っ向からぶつかりますか？",
    choices: [
      {
        label: "プライドを懸けて真っ向勝負（パワー・支持大幅UP / 調子・信頼低下リスク）",
        pLabel: "プライドを懸けて真っ向勝負（球速・支持大幅UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addStat(key, 3);
            addFan(16);
            shiftCondition(1);
            return "【大成功】宿命の対決で完勝！球界の主役は自分だと証明し、圧倒的な出力と人気を手にした！";
          }
          if (r < 0.70) {
            addStat(key, 2);
            addFan(8);
            return "【成功】火花散る名勝負を繰り広げ、限界を引き出すような成長とファンの喝采を得た！";
          }
          shiftCondition(-2);
          addTrust(-4);
          return "【失敗】力みから返り討ちに遭い、悔しさとともにコンディションと首脳陣の評価を落としてしまった…。";
        }
      },
      {
        label: "徹底したデータ頭脳戦で攻略する（選球眼+2・監督信頼+6）",
        pLabel: "徹底したデータ頭脳戦で抑え込む（制球+2・監督信頼+6）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 2);
          addTrust(6);
          return "感情に流されずデータ通り冷静に対処し、首脳陣から試合巧者ぶりを高く評価された！";
        }
      }
    ]
  },
  {
    title: "🔥 優勝・CS争いの天王山（直接対決3連戦）",
    condition: (p) => p.lateSeasonTeamState === "CONTENDING" && (p.current1?.g || 0) > 0,
    text: "ペナントレースの行方を大きく左右する、上位ライバルとの直接対決3連戦が幕を開けました。どんな姿勢でこの天王山に臨みますか？",
    choices: [
      {
        label: "大一番で主役を奪いにいく（信頼・支持・ミートUP / 調子・信頼低下リスク）",
        pLabel: "大一番で主役を奪いにいく（信頼・支持・制球UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat(isPitcherNow() ? "control" : "contact", 2);
            addTrust(15);
            addFan(15);
            return "【大成功】重圧をはねのけて千両役者の大活躍！天王山を制し、首脳陣とファンの心を完全に掴んだ！";
          }
          if (r < 0.75) {
            addTrust(8);
            addFan(6);
            return "【成功】気迫あふれるプレーでチームを鼓舞し、大舞台での勝負強さをアピールした！";
          }
          shiftCondition(-2);
          addTrust(-4);
          return "【失敗】大一番の空気に力みすぎて完全に空回りし、コンディションと首脳陣の信頼を落としてしまった…。";
        }
      },
      {
        label: "普段通りのルーティンを貫く（調子+1・選球眼+1）",
        pLabel: "普段通りのルーティンを貫く（調子+1・制球+1）",
        action: () => {
          shiftCondition(1);
          addStat(isPitcherNow() ? "control" : "eye", 1);
          return "周囲の熱狂に呑まれることなく平常心を保ち、落ち着いたプレーでチームを支えた！";
        }
      }
    ]
  },
  {
    title: "⚔️ 交流戦・異リーグ最強エース／主砲との初対決",
    condition: (p) => p.leagueMode === "NPB" && (p.current1?.teamG || 0) >= 45 && (p.current1?.teamG || 0) <= 78 && (p.current1?.g || 0) > 0,
    text: "交流戦の注目カードで、別リーグを代表する最強エースとの初対決を迎えました。普段と違う舞台でどう立ち向かいますか？",
    pText: "交流戦の注目カードで、別リーグを代表する最強スラッガーとの初対決を迎えました。普段と違う舞台でどう立ち向かいますか？",
    choices: [
      {
        label: "相手の看板に真っ向勝負する（パワー＆上限・支持UP / 調子・信頼低下リスク）",
        pLabel: "相手の看板に真っ向勝負する（球速＆上限・支持UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addPot(key, 2);
            addStat(key, 2);
            addFan(10);
            return "【大成功】異リーグの看板選手を真正面から撃破！自分の壁を打ち破り、限界値まで大きく引き上げた！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            addFan(5);
            return "【成功】見応えのある力勝負を繰り広げ、交流戦ならではの刺激を受けて一回り成長した！";
          }
          shiftCondition(-1);
          addTrust(-3);
          return "【失敗】相手の凄みに押されて返り討ちに遭い、悔しさからリズムを崩してしまった…。";
        }
      },
      {
        label: "データ班の資料を徹底して頭に叩き込む（選球眼+1・監督信頼+4）",
        pLabel: "データ班の資料を徹底して頭に叩き込む（変化球+1・監督信頼+4）",
        action: () => {
          addStat(isPitcherNow() ? "breaking" : "eye", 1);
          addTrust(4);
          return "初見の相手に対しても事前の情報分析を徹底し、抜け目のない対応力でベンチの信頼を得た！";
        }
      }
    ]
  },
  {
    title: "🌧️ チーム大型連敗中の緊急ミーティング",
    condition: (p) => (p.current1?.g || 0) >= 15,
    text: "チームが泥沼の連敗に陥り、試合後に重苦しい空気の中で緊急選手ミーティングが開かれました。どう振る舞いますか？",
    choices: [
      {
        label: "率先して発言しチームを鼓舞（監督信頼・調子UP / 空回りリスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addTrust(16);
            shiftCondition(2);
            return "【大成功】心のこもった熱弁がチームメイトの闘志に火をつけた！首脳陣からもリーダーシップを高く評価された！";
          }
          if (r < 0.75) {
            addTrust(8);
            addFan(4);
            return "【成功】前向きな言葉がロッカーの空気をわずかに和らげ、反撃への意識を共有できた！";
          }
          shiftCondition(-1);
          addTrust(-4);
          return "【失敗】気負いすぎた発言が空回りして気まずい空気が残り、かえって疲労感を背負ってしまった…。";
        }
      },
      {
        label: "言葉より練習と基本の確認に集中する（ミート+1・信頼+5）",
        pLabel: "言葉より調整と基本の確認に集中する（制球+1・信頼+5）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          addTrust(5);
          return "余計なことを言わず、己の役割を黙々と磨く姿勢を見せて首脳陣からの信頼を積み上げた！";
        }
      }
    ]
  },
  {
    title: "📣 応援歌・登場曲の新アレンジお披露目",
    condition: (p) => (p.current1?.g || 0) > 0 && (p.fanSupport || 50) >= 55,
    text: "ファンからの人気が高まり、球場の応援歌や登場曲に迫力ある新アレンジが加えられることになりました。どう応えますか？",
    choices: [
      {
        label: "大歓声を力に派手なプレーを狙う（パワー・支持大幅UP / 調子低下リスク）",
        pLabel: "大歓声を力に圧巻の投球を狙う（球速・支持大幅UP / 調子低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addStat(key, 2);
            addFan(14);
            return "【大成功】新しい音頭に乗せて球場が揺れるような会心の活躍！スター性が一気に開花した！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            addFan(6);
            return "【成功】スタンドの熱気と一体になり、心地よい高揚感の中で力強いパフォーマンスを発揮した！";
          }
          shiftCondition(-2);
          return "【失敗】格好いいところを見せようと力みすぎ、本来のリズムを見失ってしまった…。";
        }
      },
      {
        label: "歓声に感謝しつつ平常心でプレーする（選球眼+1・調子+1）",
        pLabel: "歓声に感謝しつつ平常心で投球する（制球+1・調子+1）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 1);
          shiftCondition(1);
          return "ファンの声援を静かに胸へ刻み、安定したリズムでいつも通りの仕事を果たした！";
        }
      }
    ]
  },
  {
    title: "🧤 二遊間の超ファインプレー特訓",
    condition: (p) => !p.isPitcher && (p.posKey === "2B" || p.posKey === "SS"),
    text: "二遊間の守備範囲と併殺処理の精度をさらに高めるため、試合前練習でコーチから難易度の高いノックを提案されました。",
    choices: [
      {
        label: "ギリギリの打球に挑む限界特訓（守備＆上限大幅UP / 守備・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("defense", 2);
            addStat("defense", 3);
            addFan(8);
            return "【大成功】一歩目の反応とグラブ捌きが劇的に進化！華麗な守備で球場を沸かせる感覚を掴んだ！";
          }
          if (r < 0.75) {
            addStat("defense", 2);
            addTrust(5);
            return "【成功】厳しい打球を体で止め続け、センターラインの要としての守備力が大きく向上した！";
          }
          addStat("defense", -1);
          shiftCondition(-1);
          return "【失敗】無理な体勢での送球を繰り返してバランスを崩し、守備のリズムを乱してしまった…。";
        }
      },
      {
        label: "基本のステップと捕球姿勢を反復する（守備+1・信頼+5）",
        action: () => {
          addStat("defense", 1);
          addTrust(5);
          return "堅実なフットワークと確実な送球を徹底し、首脳陣から「計算できる二遊間」と評価された！";
        }
      }
    ]
  },
  {
    title: "🚀 外野からのレーザービーム補殺チャレンジ",
    condition: (p) => !p.isPitcher && p.posKey === "OF",
    text: "走者の進塁を阻む強肩アピールのため、外野からのバックホーム送球を徹底的に鍛え上げる機会が巡ってきました。",
    choices: [
      {
        label: "限界のフルスローで強肩を磨く（肩力・守備・支持UP / 故障離脱リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat("defense", 2);
            addStat("arm", 2);
            addFan(12);
            return "【大成功】地を這うようなレーザービームを連発！クッション処理から送球まで完璧な外野手に進化した！";
          }
          if (r < 0.75) {
            addStat("arm", 2);
            addFan(5);
            return "【成功】助走とリリースの噛み合いが良くなり、相手走者が二の足を踏む強肩を手に入れた！";
          }
          player.injuryGamesLeft = scaleInjuryGames(5 + Math.floor(Math.random() * 6), 2);
          return `【失敗】遠投で無理な力を入れすぎ、肩の張りで${player.injuryGamesLeft}試合の離脱を余儀なくされた…。`;
        }
      },
      {
        label: "中継プレーの正確さと打球判断を磨く（守備+1・肩力+1）",
        action: () => {
          addStat("defense", 1);
          addStat("arm", 1);
          return "カットマンへの正確な送球と安定した守備位置取りを身につけ、失点を防ぐ外野守備を固めた！";
        }
      }
    ]
  },
  {
    title: "💥 主軸（一塁・DH）への徹底シフト攻略",
    condition: (p) => !p.isPitcher && (p.posKey === "1B" || p.posKey === "DH") && (p.stats?.power || 0) >= 60,
    text: "長打力を警戒する相手バッテリーが、極端な守備シフトと厳しい内角攻めを敷いてきました。どう攻略しますか？",
    choices: [
      {
        label: "シフトを越す弾道を追求する（パワー＆上限大幅UP / 選球眼・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("power", 2);
            addStat("power", 3);
            addFan(10);
            return "【大成功】内野シフトなど無意味と言わんばかりの特大弾を連発！主軸としての破壊力が突き抜けた！";
          }
          if (r < 0.75) {
            addStat("power", 2);
            shiftCondition(-1);
            return "【成功】強引な振り込みが実を結び、相手のシフトを嘲笑うような力強い打球が増えた！（少し疲労が残った）";
          }
          addStat("eye", -1);
          shiftCondition(-1);
          return "【失敗】大振りを意識しすぎてボール球に手を出す悪癖がつき、打席での見極めが雑になってしまった…。";
        }
      },
      {
        label: "逆方向への意識と四球選びで揺さぶる（選球眼+2・信頼+5）",
        action: () => {
          addStat("eye", 2);
          addTrust(5);
          return "シフトの空いたコースと冷静な選球眼で相手投手にプレッシャーをかけ、チーム打線に繋がりを生んだ！";
        }
      }
    ]
  },
  {
    title: "📺 地元ローカルCM・スポーツ番組へのゲスト出演",
    condition: (p) => (p.current1?.g || 0) > 0,
    text: "休養日を利用して、地元テレビ局のスポーツ特集や地域CMへのゲスト出演オファーが届きました。どう対応しますか？",
    choices: [
      {
        label: "ファンサービス全開で番組収録（パワーUP・臨時収入 / 疲労で調子低下リスク）",
        pLabel: "ファンサービス全開で番組収録（球速UP・臨時収入 / 疲労で調子低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addStat(key, 2);
            player.funds = getFunds() + 500;
            return "【大成功】堂々としたトークと魅力が大反響！モチベーションが最高潮に達し、出演料として500万を受け取った！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            player.funds = getFunds() + 300;
            return "【成功】お茶の間に爽やかな印象を届けつつ充実した時間を過ごし、臨時収入300万を得た！";
          }
          shiftCondition(-2);
          return "【失敗】慣れない長時間のスタジオ収録で休養日を丸々潰してしまい、疲れがどっと残ってしまった…。";
        }
      },
      {
        label: "無理のない短時間コメント出演に留める（調子+1・ミート+1）",
        pLabel: "無理のない短時間コメント出演に留める（調子+1・制球+1）",
        action: () => {
          shiftCondition(1);
          addStat(isPitcherNow() ? "control" : "contact", 1);
          return "体力温存を最優先しつつスマートに対応し、すっきりとした状態で次の試合へ向かった！";
        }
      }
    ]
  },
  {
    title: "🍽️ 遠征先での完全カスタマイズ栄養管理",
    condition: (p) => (p.current1?.g || 0) > 0 || (p.leagueMode === "MLB" && p.mlbRosterStatus === "MINORS"),
    text: "過酷な遠征続きで食事のバランスが崩れがちな時期です。専属栄養士と連携して遠征先の食事管理を見直しますか？",
    choices: [
      {
        cost: 200,
        label: "専属栄養士と食事プログラム（200万｜選球眼＆上限・ミートUP / 調子低下リスク）",
        pLabel: "専属栄養士と食事プログラム（200万｜制球＆上限・変化球UP / 調子低下リスク）",
        action: withPaidCost(200, () => {
          const r = Math.random();
          if (r < 0.20) {
            const key = isPitcherNow() ? "control" : "eye";
            addPot(key, 2);
            addStat(key, 3);
            return "【大成功】徹底した栄養設計が体質に完璧に合致！終盤まで集中力が切れなくなり、潜在上限も引き上がった！";
          }
          if (r < 0.75) {
            if (isPitcherNow()) {
              addStat("control", 2);
              addStat("breaking", 1);
            } else {
              addStat("eye", 2);
              addStat("contact", 1);
            }
            return "【成功】遠征中の疲労回復と集中力が安定し、精密な技術を発揮できる体づくりが進んだ！";
          }
          shiftCondition(-2);
          return "【失敗】急激な食生活の変更が体に合わず胃腸の調子を崩してしまい、せっかくの投資が空回りした…。";
        })
      },
      {
        cost: 0,
        label: "球団食堂とホテルの食事を堅実に摂る（費用0 / 調子+1・信頼+2）",
        action: () => {
          shiftCondition(1);
          addTrust(2);
          return "食べ慣れたメニューで無理なく体力を保ち、安定した自己管理を評価された！";
        }
      }
    ]
  },
  {
    title: "💆 連戦の合間の特別リラクゼーション・メンタルケア",
    condition: (p) => (p.conditionIdx ?? 2) >= 3 || (p.proYear || 1) >= 3,
    text: "連戦の蓄積疲労とプレッシャーが少しずつ溜まってきました。次のカードに向けて心身のメンテナンスを行いますか？",
    choices: [
      {
        label: "瞑想・集中リカバリー法を導入（調子大幅UP・支持UP / 不発リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            shiftCondition(3);
            addFan(10);
            return "【大成功】雑念が完全に消え去り、ゾーンに入るような研ぎ澄まされた状態に！表情の精悍さも話題になった！";
          }
          if (r < 0.75) {
            shiftCondition(2);
            addFan(4);
            return "【成功】深い休息とメンタルリセットに成功し、軽やかな足取りで球場に戻ることができた！";
          }
          shiftCondition(-1);
          return "【失敗】慣れないケア法に違和感があり、かえって神経が張り詰めてしまった…。";
        }
      },
      {
        label: "軽めの調整と丁寧なケアに徹する（ミート+1・調子+1）",
        pLabel: "軽めの調整と丁寧なケアに徹する（制球+1・調子+1）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          shiftCondition(1);
          return "無理をせず体を整えながら感覚を確かめ、心地よくコンディションを上向かせた！";
        }
      }
    ]
  },
  {
    title: "🌧️ 屋外球場の雨中・強風決戦の適応",
    condition: (p) => p.leagueMode === "NPB" || p.leagueMode === "KBO" || p.leagueMode === "CPBL",
    text: "屋外球場特有の強い風と雨が吹きつける悪天候の中で試合が始まろうとしています。どんな戦略で臨みますか？",
    choices: [
      {
        label: "悪天候を逆手に攻撃的アプローチ（パワー大幅UP・支持UP / ミート低下リスク）",
        pLabel: "悪天候を逆手に攻めの投球を仕掛ける（変化球大幅UP・支持UP / 制球低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat(isPitcherNow() ? "breaking" : "power", 3);
            addFan(6);
            return "【大成功】強風さえ味方につける圧巻の適応力！悪条件の試合を一人で支配し、ファンを唸らせた！";
          }
          if (r < 0.75) {
            addStat(isPitcherNow() ? "breaking" : "power", 2);
            return "【成功】風と濡れたグラウンドの特性を巧みに読み切り、力強いプレーを見せつけた！";
          }
          addStat(isPitcherNow() ? "control" : "contact", -1);
          return "【失敗】雨で滑る足元やボールに感覚を狂わされ、本来の精度を崩してしまった…。";
        }
      },
      {
        label: "泥臭く状況に応じた安全第一のプレーを徹底する（信頼+6・支持+4）",
        action: () => {
          addTrust(6);
          addFan(4);
          return "悪条件でもミスを出さない堅実な立ち回りを見せ、ベンチから「雨天でも頼りになる」と称賛された！";
        }
      }
    ]
  },
  {
    title: "🔄 古巣チームとの凱旋対決（移籍後初対戦）",
    condition: (p) => (p.current1?.g || 0) > 0 && (p.lastTeamMovedYear != null || (Array.isArray(p.history) && new Set(p.history.map(h => h && h.teamName).filter(Boolean)).size >= 2)),
    text: "かつて在籍していた古巣チームとの注目の一戦が巡ってきました。見知った顔ぶれやファンが見守る中でどう戦いますか？",
    choices: [
      {
        label: "古巣へ成長を叩きつける全力勝負（支持・信頼・ミートUP / 調子低下リスク）",
        pLabel: "古巣へ成長を叩きつける全力勝負（支持・信頼・球速UP / 調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat(isPitcherNow() ? "velocity" : "contact", 2);
            addFan(16);
            addTrust(8);
            return "【大成功】古巣を相手にこれ以上ない恩返しとなる大活躍！敵味方のファンから温かい拍手が湧き起こった！";
          }
          if (r < 0.75) {
            addFan(8);
            addTrust(4);
            return "【成功】新天地で磨いたプレーをしっかり披露し、両軍ファンに成長した姿を見せつけた！";
          }
          shiftCondition(-2);
          return "【失敗】古巣への意識が強すぎて力が入ってしまい、思うようなパフォーマンスを出せず悔しさを味わった…。";
        }
      },
      {
        label: "一試合として淡々と仕事に徹する（信頼+6・調子+1）",
        action: () => {
          addTrust(6);
          shiftCondition(1);
          return "感傷を挟まずプロとして自分の仕事を全うし、現チームの首脳陣から高いプロ意識を評価された！";
        }
      }
    ]
  },
  {
    title: "🏅 シーズン終盤のタイトル争い・記録への重圧",
    condition: (p) => (p.current1?.teamG || 0) >= 100 && (p.current1?.g || 0) >= 30,
    text: "シーズンも残りわずかとなり、個人の成績や記録、タイトル争いに向けた周囲の注目とプレッシャーが一気に高まっています。",
    choices: [
      {
        label: "記録とタイトルを正面から狙う（打力・調子・支持UP / 調子・信頼低下リスク）",
        pLabel: "記録とタイトルを正面から狙う（球速・変化球・調子UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            if (isPitcherNow()) {
              addStat("velocity", 2);
              addStat("breaking", 2);
            } else {
              addStat("contact", 2);
              addStat("power", 2);
            }
            shiftCondition(2);
            return "【大成功】終盤の重圧を最高のエネルギーに変えてギアが一段上がった！記録達成へ向け視界良好だ！";
          }
          if (r < 0.75) {
            addStat(isPitcherNow() ? "velocity" : "power", 1);
            addFan(8);
            return "【成功】勝負所で見せる気迫のプレーがファンの胸を打ち、タイトル候補として名を高めた！";
          }
          shiftCondition(-2);
          addTrust(-3);
          return "【失敗】数字を意識しすぎて持ち味を失い、終盤の大事な場面で空回りしてしまった…。";
        }
      },
      {
        label: "個人成績よりチームの勝利を最優先する（信頼+10・選球眼+1）",
        pLabel: "個人成績よりチームの勝利を最優先する（信頼+10・制球+1）",
        action: () => {
          addTrust(10);
          addStat(isPitcherNow() ? "control" : "eye", 1);
          return "チームのために粘り強い役割を貫き通し、首脳陣からの絶対的な信頼を勝ち取った！";
        }
      }
    ]
  },
  {
    title: "🏕️ 地方遠征の長距離バス移動とハングリー精神",
    condition: (p) => p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP",
    text: "地方球場を巡る長距離のバス移動が続いています。決して恵まれているとは言えない環境で、どう時間を使いますか？",
    choices: [
      {
        label: "移動後すぐ球場で自主トレを積む（パワー大幅UP・信頼UP / 疲労リスク）",
        pLabel: "移動後すぐ球場で自主トレを積む（球速大幅UP・信頼UP / 疲労リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addStat(key, 3);
            addTrust(10);
            return "【大成功】誰よりも早く体を動かし続けるハングリー精神が爆発！凄まじい出力の向上を遂げた！";
          }
          if (r < 0.75) {
            addStat(key, 2);
            addTrust(5);
            return "【成功】限られた環境の中でも執念の鍛錬を重ね、首脳陣に強い上昇志向を印象づけた！";
          }
          shiftCondition(-2);
          return "【失敗】移動疲れが抜けないまま無理に追い込みすぎてしまい、体に強い倦怠感が残ってしまった…。";
        }
      },
      {
        label: "移動中のストレッチと睡眠確保で回復を優先する（調子+2・走力+1）",
        pLabel: "移動中のストレッチと睡眠確保で回復を優先する（調子+2・回復+1）",
        action: () => {
          shiftCondition(2);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "狭い座席でも工夫して体をほぐし、遠征先のグラウンドにフレッシュな状態で立った！";
        }
      }
    ]
  },
  {
    title: "🔎 独立・2軍戦に詰めかけたNPBスカウト陣の視線",
    condition: (p) => p.leagueMode === "JP_INDIE" || p.leagueMode === "NPB_FARM_EXP",
    text: "本日の試合のネット裏には、スピードガンとノートを手にしたNPBスカウト陣の姿が並んでいます。このアピールの機会にどう臨みますか？",
    choices: [
      {
        label: "一芸特化のフルアピールを仕掛ける（パワー＆上限・信頼UP / 調子・信頼低下リスク）",
        pLabel: "一芸特化のフルアピールを仕掛ける（球速＆上限・信頼UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "power";
          if (r < 0.20) {
            addPot(key, 2);
            addStat(key, 2);
            addTrust(12);
            return "【大成功】スカウト陣が一斉にメモを走らせる圧巻のパフォーマンス！秘めた才能の天井ごと大きく広がった！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            addTrust(6);
            return "【成功】持ち前の武器をしっかり見せつけ、関係者の評価リストに名前を刻んだ！";
          }
          shiftCondition(-1);
          addTrust(-4);
          return "【失敗】アピールを意識しすぎて力みが目立ち、荒さばかりが目につく結果になってしまった…。";
        }
      },
      {
        label: "堅実な守備・走塁と状況判断で完成度を魅せる（守備+2・信頼+6）",
        pLabel: "堅実な制球と試合運びで完成度を魅せる（制球+2・信頼+6）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "defense", 2);
          addTrust(6);
          return "派手さはなくてもミスなく計算できる野球IQと安定感を示し、現場の評価を高めた！";
        }
      }
    ]
  },
  {
    title: "🏟️ 独立L・地元密着ファンイベント＆スポンサー交流",
    condition: (p) => p.leagueMode === "JP_INDIE",
    text: "地域のお祭りと地元スポンサー交流会が同日に開かれました。地域に支えられる独立リーガーとして、どのように振る舞いますか？",
    choices: [
      {
        label: "壇上パフォーマンスで会場を沸かせる（支持・信頼UP＆奨励金 / 疲労リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addFan(15);
            addTrust(8);
            shiftCondition(1);
            player.funds = getFunds() + 15;
            return `【大成功】地元ファンの心を鷲掴みにし、スポンサー企業からも特別奨励金（${formatMoney(15)}円）と厚い支援を取り付けた！`;
          }
          if (r < 0.75) {
            addFan(8);
            addTrust(4);
            player.funds = getFunds() + 5;
            return `【成功】地域密着の姿勢が好評を博し、地元応援団とスポンサーから激励（${formatMoney(5)}円）を受けた！`;
          }
          shiftCondition(-2);
          addFan(-3);
          return "【失敗】気合を入れすぎて長時間のファン対応で疲労が蓄積し、言葉も空回りして調子を落としてしまった…。";
        }
      },
      {
        label: "控えめながら一人ひとりに丁寧なサインと感謝を届ける（支持率+6・信頼+5）",
        action: () => {
          addFan(6);
          addTrust(5);
          return "誠実なファンサービスと礼儀正しい立ち回りが評価され、地元の温かな応援と首脳陣の信頼を深めた！";
        }
      }
    ]
  },
  {
    title: "🧑‍🏫 独立L・元NPB名将／コーチの臨時指導",
    condition: (p) => p.leagueMode === "JP_INDIE",
    text: "元NPBの著名な監督・コーチが臨時指導員としてグラウンドを訪れました。限られた時間でどんな指導を受けますか？",
    choices: [
      {
        label: "実戦フォームの大幅改造に挑む（ミート＆上限・信頼UP / 迷走リスク）",
        pLabel: "投球フォームの大幅改造に挑む（変化球＆上限・信頼UP / 迷走リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "breaking" : "contact";
          if (r < 0.20) {
            addPot(key, 2);
            addStat(key, 2);
            addTrust(8);
            return "【大成功】名伯楽のひと言で長年掴めなかった感覚が完全に開花！技術の上限ごと劇的に引き上がった！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            addTrust(5);
            return "【成功】NPB基準の細かなアドバイスを吸収し、実戦で通用する確実な手応えを掴んだ！";
          }
          shiftCondition(-1);
          addTrust(-3);
          return "【失敗】新しい理論を急ぎすぎて本来の感覚が狂ってしまい、フォームの迷いに陥ってしまった…。";
        }
      },
      {
        label: "今の長所を崩さず、状況に応じた配球・選球の考え方を教わる（選球眼+1・信頼+5）",
        pLabel: "今の長所を崩さず、カウント別配球と制球の考え方を教わる（制球+1・信頼+5）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 1);
          addTrust(5);
          return "自分の武器を活かす実戦的なアプローチを学び、冷静なゲーム運びを身につけた！";
        }
      }
    ]
  },
  {
    title: "🔥 独立L・練習生からの下剋上アピール",
    condition: (p) => p.leagueMode === "JP_INDIE" && p.isIndieTrainee,
    text: "無給の練習生枠から支配下選手契約（ベンチ入り）を勝ち取るため、首脳陣の前で最後の紅白戦・実戦テストを迎えました。",
    choices: [
      {
        label: "フルスイング＆全力疾走で猛アピール（走力＆上限・信頼UP / 調子・信頼低下リスク）",
        pLabel: "自己最速狙いの全力投球で猛アピール（球速＆上限・信頼UP / 調子・信頼低下リスク）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "velocity" : "speed";
          if (r < 0.20) {
            addPot(key, 2);
            addStat(key, 2);
            addTrust(15);
            addFan(5);
            return "【大成功】ハングリー精神が炸裂した圧巻のプレー！『すぐに選手契約へ上げろ』とベンチがどよめいた！";
          }
          if (r < 0.75) {
            addStat(key, 1);
            addTrust(8);
            return "【成功】練習生とは思えない鋭い動きを見せ、選手契約昇格候補として名前が最上位に挙がった！";
          }
          shiftCondition(-1);
          addTrust(-5);
          return "【失敗】結果を焦るあまり空回りしてしまい、昇格へのアピール機会を活かしきれなかった…。";
        }
      },
      {
        label: "裏方の準備・守備サポートを完璧にこなし、堅実に実戦へ備える（守備+1・信頼+6）",
        pLabel: "裏方の準備・投げ込みの質を極め、堅実に実戦へ備える（スタミナ+1・信頼+6）",
        action: () => {
          addStat(isPitcherNow() ? "stamina" : "defense", 1);
          addTrust(6);
          return "腐らず黙々とチームを支え続ける姿勢と確かな基礎力が首脳陣の心に響いた！";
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
        label: "沖縄・離島合宿に参加（1,500万｜パワー大幅UP / 走力低下リスク）",
        pLabel: "沖縄・離島合宿に参加（1,500万｜球速大幅UP / スタミナ低下リスク）",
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
    condition: (p) => p && p.leagueMode === "NPB",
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
    condition: (p) => {
      if (!p || p.isIkusei) return false;
      const g1 = (p.career1 && p.career1.g) || 0;
      const minG = p.isPitcher ? 80 : 250;
      const hasTrackRecord = Math.max(p.salary || 0, p.careerPeakSalary || 0) >= 3000 || g1 >= minG || (p.totalTitles || 0) >= 1;
      return (p.proYear || 0) >= 4 && (p.age || 0) >= 24 && hasTrackRecord;
    },
    text: "有望な後輩選手から「オフの自主トレに弟子入りさせてください！」と懇願されました。滞在費や食事代・スタッフ人件費は先輩持ちです。",
    choices: [
      {
        cost: 1000,
        label: "後輩を自主トレに帯同させる（1,000万｜選球眼・信頼・支持UP / 調整遅れリスク）",
        pLabel: "後輩を自主トレに帯同させる（1,000万｜変化球・信頼・支持UP / 調整遅れリスク）",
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
    condition: (p) => p && p.leagueMode !== "MLB" && getFunds() >= 4000,
    text: "最新のバイオメカニクス解析を備えたアメリカの打撃・動作解析ラボへの長期留学の案内が届きました。",
    pText: "最新のバイオメカニクス解析を備えたアメリカの投球・動作解析ラボへの長期留学の案内が届きました。",
    choices: [
      {
        cost: 8000,
        label: "米・最新解析ラボへ長期留学（8,000万｜ランダム2能力＆上限大幅UP）",
        action: withPaidCost(8000, () => {
          const picked = pickRandomStats(2);
          const namesMap = getStatNamesJP();
          const names = picked.map(k => namesMap[k]).join("・");
          const r = Math.random();
          if (r < 0.20) {
            picked.forEach(k => { addPot(k, 6); addStat(k, 3); });
            return `メジャー流の最先端メソッドが完璧にハマった！【${names}】の限界値+6＆現在値+3！`;
          }
          if (r < 0.95) {
            picked.forEach(k => { addPot(k, 1); addStat(k, 2); });
            return `充実した留学期間を過ごし、【${names}】の限界値+1＆現在値がそれぞれ+2上昇した！`;
          }
          picked.forEach(k => addStat(k, 1));
          return `環境の違いに少し戸惑いつつも地道な解析が実を結び、【${names}】がそれぞれ+1成長した。`;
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
        label: "専属トレーナー・医療チームと契約（2億｜来季ケガ半減・走肩＆上限UP）",
        pLabel: "専属トレーナー・医療チームと契約（2億｜来季ケガ半減・スタミナ＆回復UP）",
        action: withPaidCost(20000, () => {
          const r = Math.random();
          player.injuryHalvedNextSeason = true;
          if (r < 0.20) {
            addPot("speed", 8); addStat("speed", 4);
            addPot("arm", 8);   addStat("arm", 4);
            return isPitcherNow()
              ? "最高峰のケア体制を構築！スタミナ・回復の限界値+8＆現在値+4に加え、来季ケガ率が半減する！"
              : "最高峰のケア体制を構築！走力・肩力の限界値+8＆現在値+4に加え、来季ケガ率が半減する！";
          }
          if (r < 0.95) {
            addPot("speed", 2); addStat("speed", 3);
            addPot("arm", 2);   addStat("arm", 3);
            return isPitcherNow()
              ? "入念なコンディショニングでスタミナ・回復の限界値+2＆現在値+3！さらに来季のケガ発生率が半減する！"
              : "入念なコンディショニングで走力・肩力の限界値+2＆現在値+3！さらに来季のケガ発生率が半減する！";
          }
          return "大幅な数値アップこそ見送られたが、緻密な体調管理により来季のケガ発生率を半減させた！";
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
    condition: (p) => Boolean(p) && p.leagueMode !== "JP_INDIE" && getFunds() >= 10000 && (p.salary || 0) >= 8000,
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
        label: "専属データアナリストと契約（1億｜選球眼・ミート＆上限大幅UP）",
        pLabel: "専属データアナリストと契約（1億｜変化球・制球＆上限大幅UP）",
        action: withPaidCost(10000, () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("eye", 6);     addStat("eye", 3);
            addPot("contact", 2); addStat("contact", 2);
            return isPitcherNow()
              ? "極限のデータ配球術を手に入れた！変化球の限界値+6＆現在値+3、さらに制球も限界値+2＆現在値+2！"
              : "極限の配球眼を手に入れた！選球眼の限界値+6＆現在値+3、さらにミートも限界値+2＆現在値+2！";
          }
          if (r < 0.95) {
            addPot("eye", 2); addStat("eye", 2);
            addStat("contact", 1);
            return isPitcherNow()
              ? "データ分析で球質と配球を改善し、変化球上限+2＆現在+2・制球+1と投球の完成度が高まった！"
              : "データ分析で弱点を克服し、選球眼上限+2＆現在+2・ミート+1と打撃の確実性が高まった！";
          }
          addStat("eye", 1);
          return isPitcherNow()
            ? "膨大なデータの整理に時間はかかったものの、配球面の気づきにより変化球+1の収穫を得た。"
            : "膨大なデータの整理に時間はかかったものの、配球面の気づきにより選球眼+1の収穫を得た。";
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
        label: "私設室内練習場を建設する（5億｜ミート・パワー＆上限大幅UP・支持UP）",
        pLabel: "私設室内練習場を建設する（5億｜制球・球速＆上限大幅UP・支持UP）",
        action: withPaidCost(50000, () => {
          const r = Math.random();
          if (r < 0.25) {
            addPot("contact", 8); addStat("contact", 4);
            addPot("power", 8);   addStat("power", 4);
            addFan(12);
            return isPitcherNow()
              ? "夢の専用城が完成！制球・球速ともに限界値+8＆現在値+4の超覚醒を果たし、地元ファンも大歓喜！"
              : "夢の専用城が完成！ミート・パワーともに限界値+8＆現在値+4の超覚醒を果たし、地元ファンも大歓喜！";
          }
          addPot("contact", 3); addStat("contact", 3);
          addPot("power", 3);   addStat("power", 3);
          addFan(10);
          return isPitcherNow()
            ? "充実した設備で連日投げ込み、制球・球速が限界値+3＆現在値+3＆地元人気も上昇した！"
            : "充実した設備で連日打ち込み、ミート・パワーが限界値+3＆現在値+3＆地元人気も上昇した！";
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
        label: "レジェンドOBを個人コーチ招聘（2億｜パワー・ミート＆上限UP / 感覚ズレリスク）",
        pLabel: "レジェンドOBを個人コーチ招聘（2億｜球速・制球＆上限UP / 感覚ズレリスク）",
        action: withPaidCost(20000, () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("power", 8);   addStat("power", 4);
            addPot("contact", 3); addStat("contact", 2);
            return isPitcherNow()
              ? "レジェンドの極意を完全吸収！球速の限界値+8＆現在値+4、制球も限界値+3＆現在値+2の特大ブレイク！"
              : "レジェンドの極意を完全吸収！パワーの限界値+8＆現在値+4、ミートも限界値+3＆現在値+2の特大ブレイク！";
          }
          if (r < 0.95) {
            addPot("power", 2); addStat("power", 3);
            addStat("contact", 1);
            return isPitcherNow()
              ? "マンツーマン指導で球威と体重移動の秘密を掴み、球速上限+2＆現在+3・制球+1の成長を遂げた！"
              : "マンツーマン指導で飛距離の秘密を掴み、パワー上限+2＆現在+3・ミート+1の成長を遂げた！";
          }
          addStat("power", -1);
          return isPitcherNow()
            ? "レジェンド特有の感覚論に少し戸惑い、わずかに球速を落としてしまった…。"
            : "レジェンド特有の感覚論に少し戸惑い、わずかに長打力を落としてしまった…。";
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
    condition: (p) => Boolean(p) && p.leagueMode !== "JP_INDIE" && !p.isIkusei && getFunds() >= 2500 && (Math.max(p.salary || 0, p.careerPeakSalary || 0) >= 5000 || (p.fanSupport || 0) >= 70 || (p.allStarCount || 0) >= 1),
    text: "プロ野球選手としての素顔や挑戦を追う、個人ドキュメンタリー映像の制作プロジェクトを提案されました。",
    choices: [
      {
        cost: 5000,
        label: "個人ドキュメンタリー制作と契約（5,000万｜支持率大幅UP / 炎上・疲労リスク）",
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
        label: "技術指導に専念して原点を見つめ直す（費用0円 / 守備+1・支持率+5）",
        pLabel: "技術指導に専念して原点を見つめ直す（費用0円 / 制球+1・支持率+5）",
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
        cost: 500,
        label: "専門トレーナーとパワー強化合宿（費用500万円 / 80%: パワー+2・走力+1 / 20%: パワー+1のみ）",
        pLabel: "専門トレーナーと球速強化合宿（費用500万円 / 80%: 球速+2・回復+1 / 20%: 球速+1のみ）",
        action: withPaidCost(500, () => {
          if (Math.random() < 0.80) {
            addStat(isPitcherNow() ? "velocity" : "power", 2);
            addStat(isPitcherNow() ? "recovery" : "speed", 1);
            return isPitcherNow()
              ? "専門トレーナーの指導で理想的な肉体改造に成功し、球速+2・回復+1と大きく成長した！"
              : "専門トレーナーの指導で理想的な肉体改造に成功し、パワー+2・走力+1と大きく成長した！";
          }
          addStat(isPitcherNow() ? "velocity" : "power", 1);
          return isPitcherNow()
            ? "ハードなトレーニングに体が順応しきれず、成果は球速+1にとどまった。"
            : "ハードなトレーニングに体が順応しきれず、成果はパワー+1にとどまった。";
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
  },
  {
    title: "🏟️ 海外専用トレーニング拠点の設立",
    condition: () => getFunds() >= 100000,
    text: "長年の夢だった、海外の温暖な地域に自分専用の最先端トレーニング拠点を設立する大型プロジェクトを提案されました。",
    choices: [
      {
        cost: 100000,
        label: "海外専用トレーニング拠点を設立（10億｜ミート・パワー＆上限大幅UP・ケガ耐性UP）",
        pLabel: "海外専用トレーニング拠点を設立（10億｜球速・制球＆上限大幅UP・ケガ耐性UP）",
        action: withPaidCost(100000, () => {
          const r = Math.random();
          const k1 = isPitcherNow() ? "velocity" : "contact";
          const k2 = isPitcherNow() ? "control" : "power";
          const statNamesTxt = isPitcherNow() ? "球速・制球" : "ミート・パワー";
          if (r < 0.25) {
            addPot(k1, 8);
            addStat(k1, 4);
            addPot(k2, 8);
            addStat(k2, 4);
            const newRes = typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
            const resTxt = newRes
              ? `さらにケガ耐性も「${newRes}」へ向上！`
              : "既に最高峰のケガ耐性(A)を維持する万全の仕上がりとなった！";
            return `【大成功】世界最高峰の個人拠点が完成！${statNamesTxt}が限界値+8＆現在値+4と覚醒し、${resTxt}`;
          }
          if (r < 0.85) {
            addPot(k1, 4);
            addStat(k1, 3);
            addPot(k2, 4);
            addStat(k2, 3);
            return `【成功】温暖な専用環境で充実したオフを過ごし、${statNamesTxt}が限界値+4＆現在値+3と大きく成長した！`;
          }
          addStat(k1, 1);
          addStat(k2, 1);
          shiftCondition(-1);
          return `【不発】施設の設営と機材の調整に手間取ってしまい、${statNamesTxt}が+1に留まり疲労も残った…。`;
        })
      },
      {
        cost: 0,
        label: "球団施設で個人メニューをこなす（費用0 / ミート+1・調子+1）",
        pLabel: "球団施設で個人メニューをこなす（費用0 / 制球+1・調子+1）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          shiftCondition(1);
          return "巨額の出費を避け、馴染みの施設で堅実に技術とコンディションを整えた。";
        }
      }
    ]
  },
  {
    title: "🧬 最先端スポーツ科学チーム専属契約",
    condition: () => getFunds() >= 150000,
    text: "世界トップクラスのバイオメカニクス学者・医師・栄養士からなる最先端スポーツ科学チームとの専属契約が持ちかけられました。",
    choices: [
      {
        cost: 150000,
        label: "専属科学チームと契約（15億｜ケガ耐性UP・来季ケガ半減・能力大幅強化）",
        action: withPaidCost(150000, () => {
          const r = Math.random();
          const namesMap = getStatNamesJP();
          player.injuryHalvedNextSeason = true;
          if (r < 0.25) {
            const picked = pickRandomStats(2);
            picked.forEach(k => {
              addPot(k, 7);
              addStat(k, 4);
            });
            const names = picked.map(k => namesMap[k]).join("・");
            const newRes = typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
            const resTxt = newRes ? `ケガ耐性「${newRes}」上昇＆` : "ケガ耐性A維持＆";
            return `【大成功】科学チームの徹底解析が完璧にハマった！${resTxt}来季ケガ率半減に加え、【${names}】の限界値+7＆現在値+4！`;
          }
          if (r < 0.85) {
            const picked = pickRandomStats(2);
            picked.forEach(k => {
              addPot(k, 4);
              addStat(k, 3);
            });
            const names = picked.map(k => namesMap[k]).join("・");
            const newRes = typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
            const resTxt = newRes ? `ケガ耐性「${newRes}」上昇＆` : "ケガ耐性A維持＆";
            return `【成功】全身のデータ解析に基づき肉体を最適化！${resTxt}来季ケガ率半減に加え、【${names}】が限界値+4＆現在値+3！`;
          }
          const picked = pickRandomStats(1);
          picked.forEach(k => addStat(k, 2));
          const name = namesMap[picked[0]];
          return `【不発】各専門家との連携調整に時間がかかったものの、来季ケガ率半減と【${name}】+2の成果を得た。`;
        })
      },
      {
        cost: 0,
        label: "球団メディカルと連携して調整する（費用0 / 走力+1・監督信頼+5）",
        pLabel: "球団メディカルと連携して調整する（費用0 / 回復+1・監督信頼+5）",
        action: () => {
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          addTrust(5);
          return "球団のメディカルスタッフと密に連絡を取り合い、堅実な体づくりと信頼を築いた。";
        }
      }
    ]
  },
  {
    title: "🎗️ チャリティオークション＆社会貢献",
    condition: (p) => (p.fanSupport || 50) >= 60,
    text: "高い人気を活かし、オフのチャリティオークションや社会貢献イベントの主催を打診されました。",
    choices: [
      {
        cost: 500,
        label: "チャリティイベントを主催（500万｜支持率・信頼大幅UP / 気疲れリスク）",
        action: withPaidCost(500, () => {
          const r = Math.random();
          if (r < 0.25) {
            addFan(30);
            addTrust(12);
            return "【大成功】チャリティ活動が全国で大きな感動を呼び、ファン支持率と球界内外の信頼が急上昇した！";
          }
          if (r < 0.80) {
            addFan(18);
            addTrust(6);
            return "【成功】多くのファンの協力でイベントは大盛況となり、温かな好感度が大きく広がった！";
          }
          addFan(5);
          shiftCondition(-1);
          return "【失敗】当日の運営トラブル対応に追われて少し気疲れしてしまったが、善意の取り組み自体は評価された。";
        })
      },
      {
        cost: 0,
        label: "サイン入り用具を寄付して参加する（費用0 / 支持+8・監督信頼+4）",
        action: () => {
          addFan(8);
          addTrust(4);
          return "実使用のサイン入り用具を寄贈し、ファンと首脳陣から好感を持たれた！";
        }
      }
    ]
  },
  {
    title: "🏫 恩師・ゆかりの地へのオフ表敬訪問",
    condition: (p) => (p.proYear || 1) >= 5,
    text: "プロ5年目以上を迎え、かつて世話になった恩師やゆかりの地への表敬訪問を計画しました。どんなオフの過ごし方をしますか？",
    choices: [
      {
        cost: 0,
        label: "恩師の指導を受け原点に立ち返る（ランダム2能力＆上限・調子UP / 疲労リスク）",
        action: () => {
          const r = Math.random();
          const namesMap = getStatNamesJP();
          if (r < 0.20) {
            const picked = pickRandomStats(2);
            picked.forEach(k => {
              addPot(k, 2);
              addStat(k, 2);
            });
            shiftCondition(1);
            const names = picked.map(k => namesMap[k]).join("・");
            return `【大成功】恩師のひと言で初心と本質を思い出した！調子が上向くとともに、【${names}】がそれぞれ+2＆限界値+2成長した！`;
          }
          if (r < 0.75) {
            const picked = pickRandomStats(2);
            picked.forEach(k => addStat(k, 1));
            shiftCondition(1);
            addTrust(4);
            const names = picked.map(k => namesMap[k]).join("・");
            return `【成功】温かな激励を受けて心身がリフレッシュされ、【${names}】+1とともに首脳陣からの印象も良くなった！`;
          }
          shiftCondition(-2);
          return "【失敗】母校の練習に飛び入り参加して張り切りすぎ、ひどい筋肉痛でしばらく動きが鈍くなってしまった…。";
        }
      },
      {
        cost: 0,
        label: "ゆかりの地で地元ファン交流会を開く（費用0 / 支持+12・調子+1）",
        action: () => {
          addFan(12);
          shiftCondition(1);
          return "地元ファンの笑顔に元気をもらい、リフレッシュした最高の状態で来季へ向けた一歩を踏み出した！";
        }
      }
    ]
  },
  {
    title: "🇺🇸 メジャー流プライベートの秘密合宿（バイオメカニクス施設）",
    condition: (p) => (p.proYear || 1) >= 4 && getFunds() >= 2000,
    text: "最新の動作解析機器を完備したプライベート施設でのオフ秘密合宿に招待されました。来季の飛躍を懸けて大金を投じますか？",
    choices: [
      {
        cost: 2000,
        label: "バイオメカニクス秘密合宿を決行（2,000万｜ランダム2能力＆上限大幅UP / 疲労リスク）",
        action: withPaidCost(2000, () => {
          const r = Math.random();
          const namesMap = getStatNamesJP();
          if (r < 0.25) {
            const picked = pickRandomStats(2);
            picked.forEach(k => {
              addPot(k, 4);
              addStat(k, 3);
            });
            addFan(10);
            const names = picked.map(k => namesMap[k]).join("・");
            return `【大成功】超高精度の動作解析が理想のフォームと完全に合致！【${names}】がそれぞれ+3＆限界値+4という劇的進化を遂げた！`;
          }
          if (r < 0.80) {
            const picked = pickRandomStats(2);
            picked.forEach(k => {
              addPot(k, 1);
              addStat(k, 2);
            });
            const names = picked.map(k => namesMap[k]).join("・");
            return `【成功】科学的アプローチで体の使い方が洗練され、【${names}】が+2＆限界値+1成長した！`;
          }
          const picked = pickRandomStats(1);
          addStat(picked[0], 1);
          shiftCondition(-1);
          return `【失敗】新しい動作の習得に時間がかかりすぎて疲労が抜けきらず、【${namesMap[picked[0]]}】+1に留まった…。`;
        })
      },
      {
        cost: 0,
        label: "高額合宿は見送り球団施設で基礎を磨く（費用0 / 監督信頼+6・ミート+1）",
        pLabel: "高額合宿は見送り球団施設で基礎を磨く（費用0 / 監督信頼+6・制球+1）",
        action: () => {
          addTrust(6);
          addStat(isPitcherNow() ? "control" : "contact", 1);
          return "流行に飛びつかず堅実な基礎反復を選択し、首脳陣からも堅実な調整姿勢を評価された！";
        }
      }
    ]
  },
  {
    title: "🧘 長期キャリアを見据えた肉体再構築プロジェクト",
    condition: () => getFunds() >= 3000 && player.leagueMode !== "JP_INDIE" && player.leagueMode !== "US_INDIE",
    text: "これから先も一線で戦い続けるため、専属トレーナー陣と組んで全身の関節・筋連動を作り直す大掛かりな肉体再構築プランが持ち上がりました。",
    choices: [
      {
        cost: 3000,
        label: "肉体再構築プランを実行（3,000万｜ケガ耐性・走力UP・来季ケガ半減）",
        pLabel: "肉体再構築プランを実行（3,000万｜ケガ耐性・回復UP・来季ケガ半減）",
        action: withPaidCost(3000, () => {
          const r = Math.random();
          const statKey = isPitcherNow() ? "recovery" : "speed";
          const statName = isPitcherNow() ? "回復力" : "走力";
          if (r < 0.25) {
            const upgraded = typeof improveInjuryResilience === "function" ? improveInjuryResilience() : null;
            addStat(statKey, 3);
            player.injuryHalvedNextSeason = true;
            if (upgraded) {
              return `【大成功】全身の連動性が生まれ変わり、ケガ耐性が【${upgraded}】へ向上！${statName}+3に加え、来季の故障リスクも大幅に低下した！`;
            }
            return `【大成功】すでに最高ランクのケガ耐性【A】をさらに盤石にし、${statName}+3と来季の徹底した故障予防体制を完成させた！`;
          }
          if (r < 0.80) {
            addStat(statKey, 2);
            player.injuryHalvedNextSeason = true;
            return `【成功】柔軟性と体幹の強さが大幅に改善し、${statName}+2とともに来季のケガ防止策を整えた！`;
          }
          addStat(statKey, 1);
          return `【失敗】大きな体質変化には至らず期待ほどの成果は出なかったが、基礎的な${statName}+1の底上げには繋がった…。`;
        })
      },
      {
        cost: 0,
        label: "自前のストレッチと休養で体調を整える（費用0 / 調子+1・走力+1）",
        pLabel: "自前のストレッチと休養で体調を整える（費用0 / 調子+1・回復+1）",
        action: () => {
          shiftCondition(1);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "大きな出費は抑えつつ毎日の丁寧なケアを続け、軽やかなコンディションでオフを過ごした！";
        }
      }
    ]
  },
  {
    title: "⚾ 地元小学生への大規模野球教室＆用具寄贈",
    condition: (p) => (p.proYear || 1) >= 5 && (p.fanSupport || 50) >= 50,
    text: "中堅・ベテランの域に達したオフ、地元の子どもたちへ向けた大規模な野球教室と用具寄贈イベントの主催を打診されました。",
    choices: [
      {
        cost: 0,
        label: "子どもたちに全力で野球教室指導（支持・選球眼UP＆謝礼 / 空回りリスク）",
        pLabel: "子どもたちに全力で野球教室指導（支持・制球UP＆謝礼 / 空回りリスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.25) {
            addFan(22);
            addStat(isPitcherNow() ? "control" : "eye", 2);
            player.funds = getFunds() + 800;
            return "【大成功】教えることで自分自身の基本も再確認！子どもたちの笑顔と地域の大絶賛を受け、イベント関連収入800万も手にした！";
          }
          if (r < 0.80) {
            addFan(12);
            player.funds = getFunds() + 500;
            return "【成功】丁寧な指導が保護者やファンから好評を博し、地域支持の拡大と出演・関連収入500万を得た！";
          }
          addFan(-6);
          player.funds = getFunds() + 300;
          return "【失敗】気合いが空回りして専門的すぎる指導になってしまい一部で不評を買ったが、契約分の謝礼300万は受け取った…。";
        }
      },
      {
        cost: 0,
        label: "用具の提供と簡潔な挨拶に留めて調整を優先する（費用0 / ミート+1・信頼+5）",
        pLabel: "用具の提供と簡潔な挨拶に留めて調整を優先する（費用0 / 制球+1・信頼+5）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "contact", 1);
          addTrust(5);
          return "社会貢献をスマートに果たしつつ自主トレの時間を確保し、首脳陣からも節度あるプロ姿勢を評価された！";
        }
      }
    ]
  },
  {
    title: "🎤 年末テレビ特番・バラエティ番組の密着取材",
    condition: (p) => Boolean(p) && p.leagueMode !== "JP_INDIE" && !p.isIkusei && (p.fanSupport || 50) >= 55,
    text: "年末の大型スポーツ特番やバラエティ番組から、オフの素顔に迫る密着取材とスタジオ収録のオファーが舞い込みました。",
    choices: [
      {
        cost: 0,
        label: "体を張った企画やトークで番組出演（支持率大幅UP・信頼UP / 疲労リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.25) {
            addFan(24);
            shiftCondition(1);
            addTrust(6);
            return "【大成功】抜群のトークセンスと人間味が全国のお茶の間で大バズり！球界随一の人気者として一気に名を広めた！";
          }
          if (r < 0.80) {
            addFan(14);
            addTrust(4);
            return "【成功】親しみやすい素顔を見せて好感度が大きく上昇し、来季の注目度もぐっと高まった！";
          }
          addFan(8);
          shiftCondition(-2);
          return "【失敗】知名度は上がったものの、連日の収録と慣れないロケでオフの休養が削られ体調を崩してしまった…。";
        }
      },
      {
        cost: 0,
        label: "練習風景のインタビューのみ丁寧に応じる（費用0 / 支持+6・調子+1）",
        action: () => {
          addFan(6);
          shiftCondition(1);
          return "野球への真摯な姿勢を静かに伝えつつ自身の調整ペースを守り抜き、心身とも万全のまま新年を迎えた！";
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
  },
  {
    title: "🧱 ゴロ量産・省エネ投球術",
    condition: (p) => p.typeKey === "groundballer" || ((p.stats?.control || 0) >= 65 && (p.stats?.defense || 0) >= 60),
    text: "打たせて取る省エネ投球を極めるため、低めの出し入れとツーシーム・ゴロアウト量産の精度を見直します。",
    choices: [
      {
        label: "手元で沈む球を徹底的に磨く（制球＆上限・変化球UP / 制球・調子低下リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("control", 2);
            addStat("control", 3);
            addStat("breaking", 2);
            return "【大成功】打者の芯を完璧に外す極上のシンキング軌道を習得し、省エネ投球が異次元の域に達した！";
          }
          if (r < 0.75) {
            addStat("control", 2);
            addStat("breaking", 1);
            return "【成功】低めへの制球と変化のキレが増し、凡打の山を築けるようになった！";
          }
          addStat("control", -1);
          shiftCondition(-1);
          return "【失敗】ボールを動かそうと意識しすぎて高めに浮き、制球感覚を崩してしまった…。";
        }
      },
      {
        label: "守備陣とのフィールディング＆併殺連携を固める（守備+2・スタミナ+1）",
        action: () => {
          addStat("defense", 2);
          addStat("stamina", 1);
          return "投手前ゴロの反応と二遊間との連携を徹底確認し、少ない球数でイニングを稼ぐ基盤が固まった！";
        }
      }
    ]
  },
  {
    title: "🪄 変則フォームの魔球軌道研究",
    condition: (p) => p.typeKey === "trickster" || p.pitchForm === "SIDE" || p.pitchForm === "UNDER",
    text: "変則投法の持ち味である独特な角度と軌道をさらに進化させるため、ブルペンで新軌道の研究に取り組んでいます。",
    choices: [
      {
        label: "変則魔球の軌道を突き詰める（変化球＆上限・制球UP / 乱調リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addPot("breaking", 3);
            addStat("breaking", 3);
            addStat("control", 2);
            return "【大成功】打者の視界から消えるような変則魔球が完成！変化球の潜在限界までも引き上げられた！";
          }
          if (r < 0.70) {
            addStat("breaking", 2);
            addStat("control", 1);
            shiftCondition(-1);
            return "【成功】角度のある変化球がコーナーに決まるようになり、打者を翻弄できた！（試行錯誤で少し疲れた）";
          }
          addStat("control", -2);
          addStat("breaking", -1);
          return "【失敗】変則軌道を求めすぎてリリースポイントが迷走し、制球も変化球も荒れてしまった…。";
        }
      },
      {
        label: "間合いと緩急のバランスを調整する（変化球+1・回復+1）",
        action: () => {
          addStat("breaking", 1);
          addStat("recovery", 1);
          return "無理のないリリースで緩急を自在に操れるようになり、連戦に耐えるコンディションも維持した！";
        }
      }
    ]
  },
  {
    title: "🔥 先発完投・中4日登板への志願",
    condition: (p) => p.pitcherRole === "SP" && (p.current1?.g || 0) > 0,
    text: "過密日程の中で先発ローテーションが苦しい状況になり、首脳陣から先発完投や中4日での前倒し登板の可能性を打診されました。",
    choices: [
      {
        label: "「自分が行きます」と志願登板（信頼大幅UP・スタミナUP / 疲労・離脱リスク）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addStat("stamina", 2);
            addStat("recovery", 2);
            addTrust(16);
            return "【大成功】男気の志願登板でタフな投球を完遂！首脳陣の絶対的な信頼とエース級のスタミナ・回復力を示した！";
          }
          if (r < 0.75) {
            addTrust(10);
            addFan(6);
            shiftCondition(-1);
            return "【成功】気迫でマウンドを守り抜き、チームを救う姿にファンと監督が大きく胸を打たれた！（消耗は大きかった）";
          }
          shiftCondition(-2);
          if (Math.random() < 0.50) {
            player.injuryGamesLeft = scaleInjuryGames(7 + Math.floor(Math.random() * 7), 2);
            return `【失敗】連戦の疲労が限界を超え、肩肘の強い張りで${player.injuryGamesLeft}試合の離脱を余儀なくされてしまった…。`;
          }
          return "【失敗】疲労が抜けきらないまま強行して球威が上がらず、大きくコンディションを落としてしまった…。";
        }
      },
      {
        label: "コンディション優先で通常ローテを守る（調子+1・制球+1・信頼-3）",
        action: () => {
          shiftCondition(1);
          addStat("control", 1);
          addTrust(-3);
          return "無理を避けて万全の調整を優先したためベンチには少し渋い顔をされたが、投球精度と体調はしっかり保った！";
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

/**
 * タイトル名（またはタイトルオブジェクト）が「月間MVP」「兵役完了」「2軍タイトル」等を除いた
 * 年間1軍公式タイトルかどうかを判定する。
 * @param {string|{name?: string}|null|undefined} titleOrName
 * @returns {boolean}
 */
function isOfficialSeasonTitleName(titleOrName) {
  const name = typeof titleOrName === "string"
    ? titleOrName
    : (titleOrName && typeof titleOrName.name === "string" ? titleOrName.name : "");
  return Boolean(name) && !name.includes("月間MVP") && !name.startsWith("兵役完了") && !name.startsWith("2軍");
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
  { id: "p_so_2500",    role: "pitcher", icon: "🌪️", name: "2500奪三振",      desc: "1軍通算2500奪三振達成",         check: (c) => c.so >= 2500 },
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
  { id: "p_best_relief",role: "pitcher", icon: "🛡️", name: "ブルペンの支配者", desc: "最優秀中継ぎまたは最多セーブを受賞", check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => isOfficialSeasonTitleName(t) && (t.name.includes("最優秀中継ぎ") || t.name.includes("最多セーブ") || t.name.includes("最優秀救援"))) },
  {
    id: "p_triple_crown",
    role: "pitcher",
    icon: "👑",
    name: "投手三冠王",
    desc: "同一シーズンに最優秀防御率・最多勝利・最多奪三振を独占",
    check: (c, p, s1, titles) => {
      const officialTitles = Array.isArray(titles) ? titles.filter(isOfficialSeasonTitleName) : [];
      if (officialTitles.length === 0) return false;
      const names = officialTitles.map(t => t.name);
      return names.some(n => n.startsWith("最優秀防御率")) &&
             names.some(n => n.startsWith("最多勝利")) &&
             names.some(n => n.startsWith("最多奪三振"));
    }
  },
  { id: "p_sawamura",   role: "pitcher", icon: "🏆", name: "沢村賞",          desc: "シーズン沢村賞を受賞",          check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => isOfficialSeasonTitleName(t) && t.name.includes("沢村賞")) },
  { id: "p_cy_young",   role: "pitcher", icon: "🇺🇸", name: "サイ・ヤング賞", desc: "MLBサイ・ヤング賞を受賞",       check: (c, p, s1, titles) => Array.isArray(titles) && titles.some(t => isOfficialSeasonTitleName(t) && t.name.includes("サイ・ヤング賞")) },

  // 共通マイルストーン
  { id: "first_title",  icon: "🏅", name: "初タイトル獲得",  desc: "1軍で初の個人タイトル・表彰を獲得", check: (c, p, s1, titles) => ((c && c.totalTitles) || 0) >= 1 || ((p && p.totalTitles) || 0) >= 1 || (Array.isArray(titles) && titles.some(t => isOfficialSeasonTitleName(t))) },
  { id: "oku_player",   icon: "💰", name: "1億円プレーヤー", desc: "年俸1億円以上に到達",           check: (c, p) => p.salary >= 10000 },
  { id: "salary_5oku",  icon: "🏦", name: "球界の顔(5億円)", desc: "年俸5億円以上に到達",           check: (c, p) => p.salary >= 50000 },
  { id: "salary_10oku", icon: "💎", name: "10億円プレーヤー", desc: "年俸10億円以上に到達",          check: (c, p) => p.salary >= 100000 },
  { id: "total_salary_30oku", icon: "💎", name: "生涯年俸30億円", desc: "生涯獲得年俸30億円を突破",    check: (c, p) => Math.max((c && c.totalSalary) || 0, (p && p.totalSalary) || 0) >= 300000 },
  { id: "total_salary_50oku", icon: "👑", name: "生涯年俸50億円", desc: "生涯獲得年俸50億円を突破",    check: (c, p) => Math.max((c && c.totalSalary) || 0, (p && p.totalSalary) || 0) >= 500000 },
  { id: "popular_star", icon: "⭐", name: "国民的スター",    desc: "ファン支持率95以上＆球宴選出/タイトル/年俸1億円以上/通算WAR15以上のいずれかを達成", check: (c, p) => (p.fanSupport || 0) >= 95 && (Boolean(p.selectedAllStarThisYear) || (p.allStarCount || 0) >= 1 || ((c && c.totalTitles) || 0) >= 1 || (p.totalTitles || 0) >= 1 || Math.max(p.salary || 0, p.careerPeakSalary || 0) >= 10000 || ((p.careerLegacy && p.careerLegacy.total && p.careerLegacy.total.careerWAR) || 0) >= 15) },
  { id: "iron_trust",   icon: "🤝", name: "絶対的信頼",      desc: "監督信頼度95以上に到達",        check: (c, p) => p.managerTrust >= 95 },
  { id: "all_star",     icon: "✨", name: "球宴のスター",    desc: "オールスターゲームに選出",      check: (c, p) => Boolean(p.selectedAllStarThisYear) },
  { id: "league_champ", icon: "🏆", name: "優勝請負人",      desc: "所属球団でリーグ優勝を達成",    check: (c, p) => (p.leagueChampions || 0) >= 1 },
  { id: "japan_champ",  icon: "🇯🇵", name: "日本一メンバー",  desc: "日本シリーズ制覇を達成",        check: (c, p) => (p.japanChampions || 0) >= 1 },
  { id: "series_mvp",   icon: "🔥", name: "シリーズ男(MVP)", desc: "日本シリーズMVPまたはWS MVPを獲得", check: (c, p) => (p.seriesMvpCount || 0) >= 1 },
  { id: "wbc_champ",    icon: "🌍", name: "世界一メンバー",  desc: "国際大会(WBC)で世界一を達成",   check: (c, p) => (p.wbcChampions || 0) >= 1 },
  { id: "wbc_mvp",      icon: "👑", name: "世界のMVP",       desc: "国際大会(WBC)で大会MVPを獲得",  check: (c, p) => (p.wbcMvpCount || 0) >= 1 },
  { id: "mlb_direct",   icon: "🌊", name: "パイオニア",      desc: "日本球界を経由せず直接MLBに挑戦", check: () => Boolean(typeof amateur !== "undefined" && amateur && String(amateur.backgroundHistory || "").includes("MLB直行")) },
  { id: "mlb_player",   icon: "🗽", name: "メジャーリーガー", desc: "MLB（メジャーリーグ）の舞台に到達", check: (c, p, s1) => {
      if (!p) return false;
      const curInMlbMajor = p.leagueMode === "MLB" && p.mlbRosterStatus === "MAJOR" && (((s1 && (s1.g || s1.ab || s1.ipOuts)) || (p.current1 && (p.current1.g || p.current1.ab || p.current1.ipOuts)) || 0) > 0);
      if (curInMlbMajor) return true;
      const hist = Array.isArray(p.history) ? p.history : [];
      return hist.some(h => h && (h.leagueMode === "MLB" || h.isMLB) && !h.isMinor && (((h.stats1?.g || 0) > 0) || ((h.stats1?.ab || 0) > 0) || ((h.stats1?.ipOuts || 0) > 0)));
    } },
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
      const officialTitles = Array.isArray(titles) ? titles.filter(isOfficialSeasonTitleName) : [];
      if (officialTitles.length === 0) return false;
      const names = officialTitles.map(t => t.name);
      return names.some(n => n.startsWith("首位打者")) &&
             names.some(n => n.startsWith("本塁打王")) &&
             names.some(n => n.startsWith("打点王"));
    }
  },
  // ===== KBO・CPBL・アジア横断ルート通常称号 (10種) =====
  {
    id: "kbo_first_team",
    icon: "🇰🇷",
    name: "KBOデビュー",
    desc: "KBO（韓国プロ野球）の1軍公式戦に出場",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.KBO.played1stTeam;
    }
  },
  {
    id: "kbo_mainstay",
    icon: "🐯",
    name: "KBOの主力戦士",
    desc: "KBOで規定打席・規定投球回到達または主力級（45登板等）の1軍シーズンを完走",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.KBO.hasMainstaySeason;
    }
  },
  {
    id: "kbo_series_stage",
    icon: "🏟️",
    name: "韓国シリーズの舞台",
    desc: "KBOポストシーズン（韓国シリーズ等）に出場またはシリーズ制覇",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.KBO.hasSeriesAppearOrChamp;
    }
  },
  {
    id: "kbo_title",
    icon: "🏅",
    name: "KBOタイトルホルダー",
    desc: "KBOで個人タイトル・MVP・GG賞または新人王を獲得",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.KBO.majorTitleCount >= 1;
    }
  },
  {
    id: "cpbl_first_team",
    icon: "🇹🇼",
    name: "CPBLデビュー",
    desc: "CPBL（台湾プロ野球）の1軍公式戦に出場",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.CPBL.played1stTeam;
    }
  },
  {
    id: "cpbl_mainstay",
    icon: "🐉",
    name: "CPBLの中心戦力",
    desc: "CPBLで規定打席・規定投球回到達または主力級（40登板等）の1軍シーズンを完走",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.CPBL.hasMainstaySeason;
    }
  },
  {
    id: "cpbl_series_stage",
    icon: "🏮",
    name: "台湾シリーズの舞台",
    desc: "CPBLポストシーズン（台湾シリーズ等）に出場またはシリーズ制覇",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.CPBL.hasSeriesAppearOrChamp;
    }
  },
  {
    id: "cpbl_title",
    icon: "🏆",
    name: "CPBLタイトルホルダー",
    desc: "CPBLで個人タイトル・MVP・ベストナイン/GG賞または新人王を獲得",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.CPBL.majorTitleCount >= 1;
    }
  },
  {
    id: "asia_two_leagues",
    icon: "🌏",
    name: "アジア・クロスボーダー",
    desc: "NPB・KBO・CPBLのうち2リーグ以上で1軍公式戦に出場",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.asiaThreeCount >= 2;
    }
  },
  {
    id: "asia_step_up",
    icon: "🛫",
    name: "アジア発ステップアップ",
    desc: "KBO・CPBLを経由してNPB/MLBの1軍に出場、またはKBO/CPBLを含む複数リーグで主力・タイトル級として活躍",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      if (!ctx.playedKboOrCpbl) return false;
      if (ctx.steppedUpFromAsianLeague) return true;
      const kboCpblMainstay = Boolean(
        ctx.byLeague.KBO.hasMainstaySeason || ctx.byLeague.KBO.majorTitleCount >= 1 ||
        ctx.byLeague.CPBL.hasMainstaySeason || ctx.byLeague.CPBL.majorTitleCount >= 1
      );
      const isMlbFirstVeteran = ctx.firstProLeague === "MLB" && ctx.byLeague.MLB.seasons.length >= 5;
      return kboCpblMainstay && ctx.activeMainstayOrTitleLeagues >= 2 && !isMlbFirstVeteran;
    }
  }
];

const RARE_PRO_LEAGUES = ["NPB", "MLB", "KBO", "CPBL"];
const RARE_REG_PA_BY_LEAGUE = { NPB: 443, MLB: 502, KBO: 446, CPBL: 372 };
const RARE_REG_OUTS_BY_LEAGUE = { NPB: 429, MLB: 486, KBO: 432, CPBL: 360 };

/**
 * 選手オブジェクトの経歴・成績から KBO / CPBL / アジア横断ルート称号判定用の集計コンテキストを構築する。
 * 兵役ダミー行を除外し、同年の同一リーグ移籍スティントは合算して単年・リーグ通算を評価する。
 * @param {object} p
 * @param {object|null} seasonStats
 * @param {Array} seasonTitles
 * @returns {object}
 */
function buildAsianCareerMilestoneContext(p, seasonStats = null, seasonTitles = []) {
  const leagues = ["NPB", "MLB", "KBO", "CPBL"];
  const isMilitaryRow = (h) => {
    const tName = String(h?.teamName || "");
    const tKey = String(h?.teamKey || "");
    if (/尚武|兵役|一般現役兵/.test(tName)) return true;
    if (tKey.includes("MILITARY") || tKey.includes("SANGMU")) return true;
    const tArr = Array.isArray(h?.titles) ? h.titles : [];
    return tArr.some(t => /兵役完了/.test(typeof t === "string" ? t : (t?.name || "")));
  };
  const createTotals = () => ({
    g: 0, ab: 0, h: 0, double: 0, triple: 0, hr: 0, bb: 0, hbp: 0, sf: 0,
    tb: 0, sb: 0, rbi: 0, ipOuts: 0, er: 0, w: 0, l: 0, sv: 0, hld: 0, so: 0
  });
  const addStats = (dst, src) => {
    if (!src) return;
    dst.g += (src.g || 0);
    dst.ab += (src.ab || 0);
    dst.h += (src.h || 0);
    dst.double += (src.double || 0);
    dst.triple += (src.triple || 0);
    dst.hr += (src.hr || 0);
    dst.bb += (src.bb || 0);
    dst.hbp += (src.hbp || 0);
    dst.sf += (src.sf || 0);
    const addTb = src.tb ?? ((src.h || 0) + (src.double || 0) + (src.triple || 0) * 2 + (src.hr || 0) * 3);
    dst.tb += addTb;
    dst.sb += (src.sb || 0);
    dst.rbi += (src.rbi || 0);
    dst.ipOuts += (src.ipOuts || 0);
    dst.er += (src.er || 0);
    dst.w += (src.w || 0);
    dst.l += (src.l || 0);
    dst.sv += (src.sv || 0);
    dst.hld += (src.hld || 0);
    dst.so += (src.so || 0);
  };

  const byLeague = {};
  leagues.forEach(lg => {
    byLeague[lg] = {
      played1stTeam: false,
      seasons: [],
      totals: createTotals(),
      majorTitles: [],
      majorTitleCount: 0,
      hasMainstaySeason: false,
      hasSeriesAppearOrChamp: false
    };
  });

  const hist = Array.isArray(p?.history) ? p.history : [];
  const psHist = Array.isArray(p?.psHistory) ? p.psHistory : [];
  const yearBuckets = new Map();
  const chronologicalProLeagues = [];

  const pushBucket = (yearVal, lg, s, titlesArr, warVal, isChampFlag, isCompletedSeason) => {
    if (!leagues.includes(lg)) return;
    const key = `${yearVal}__${lg}`;
    if (!yearBuckets.has(key)) {
      yearBuckets.set(key, {
        year: yearVal,
        leagueMode: lg,
        stats: createTotals(),
        titles: [],
        warSum: 0,
        hasWar: false,
        isChamp: false,
        isCompletedSeason: false
      });
    }
    const b = yearBuckets.get(key);
    addStats(b.stats, s);
    if (Array.isArray(titlesArr)) {
      titlesArr.forEach(t => {
        const name = typeof t === "string" ? t : (t?.name || "");
        if (isOfficialSeasonTitleName(name)) b.titles.push(name);
      });
    }
    if (typeof warVal === "number" && !isNaN(warVal)) {
      b.warSum += warVal;
      b.hasWar = true;
    }
    if (isChampFlag) b.isChamp = true;
    if (isCompletedSeason) b.isCompletedSeason = true;
  };

  hist.forEach((h, idx) => {
    if (!h || isMilitaryRow(h)) return;
    const lg = h.leagueMode || "NPB";
    if (!leagues.includes(lg)) return;
    const s = h.stats1 || h;
    const played = (s.g || 0) > 0 || (s.ab || 0) > 0 || (s.ipOuts || 0) > 0;
    if (played) {
      chronologicalProLeagues.push(lg);
    }
    const yr = h.year || `hist_${idx}`;
    const isChamp = Boolean(h.isChamp || h.isJapanChamp || h.isWsChamp || h.wonChampionship);
    const wVal = typeof h.war === "number"
      ? h.war
      : (typeof calculateHistoryRecordWAR === "function" ? (calculateHistoryRecordWAR(h, p)?.war ?? null) : null);
    pushBucket(yr, lg, s, h.titles, wVal, isChamp, true);
  });

  const liveS = seasonStats || p?.current1 || null;
  if (liveS && ((liveS.g || 0) > 0 || (liveS.ab || 0) > 0 || (liveS.ipOuts || 0) > 0)) {
    const liveLg = liveS._leagueMode || p?.leagueMode || "NPB";
    const liveYear = liveS._year || p?.calendarYear || "live";
    const isDuplicateSnap = Boolean(
      liveS._isSeasonSnapshot &&
      hist.some(h => !isMilitaryRow(h) && (h.year === liveYear) && ((h.leagueMode || "NPB") === liveLg))
    );
    if (!isDuplicateSnap && leagues.includes(liveLg)) {
      chronologicalProLeagues.push(liveLg);
      const isSnapCompleted = Boolean(liveS._isSeasonSnapshot);
      const liveWar = typeof calculateHistoryRecordWAR === "function"
        ? (calculateHistoryRecordWAR({ leagueMode: liveLg, posName: p?.posName, posKey: p?.posKey, teamKey: p?.teamKey, stats1: liveS }, p)?.war ?? null)
        : null;
      pushBucket(liveYear, liveLg, liveS, seasonTitles, liveWar, false, isSnapCompleted);
    }
  }

  yearBuckets.forEach(b => {
    const info = byLeague[b.leagueMode];
    const s = b.stats;
    const played = (s.g || 0) > 0 || (s.ab || 0) > 0 || (s.ipOuts || 0) > 0;
    if (played) info.played1stTeam = true;
    addStats(info.totals, s);

    const majorTitlesInBucket = b.titles.filter(name => isOfficialSeasonTitleName(name));
    if (majorTitlesInBucket.length > 0) {
      info.majorTitles.push(...majorTitlesInBucket);
      info.majorTitleCount += majorTitlesInBucket.length;
    }

    const war = b.hasWar
      ? b.warSum
      : (typeof calculateHistoryRecordWAR === "function" ? (calculateHistoryRecordWAR({ leagueMode: b.leagueMode, posName: p?.posName, posKey: p?.posKey, teamKey: p?.teamKey, stats1: s }, p)?.war ?? 0) : 0);
    const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
    const avg = (s.ab || 0) > 0 ? (s.h || 0) / s.ab : 0;
    const obp = pa > 0 ? ((s.h || 0) + (s.bb || 0) + (s.hbp || 0)) / pa : 0;
    const slg = (s.ab || 0) > 0 ? (s.tb || 0) / s.ab : 0;
    const ops = obp + slg;
    const era = (s.ipOuts || 0) > 0 ? ((s.er || 0) * 27) / s.ipOuts : 99;
    const regPA = RARE_REG_PA_BY_LEAGUE[b.leagueMode] || 443;
    const regOuts = RARE_REG_OUTS_BY_LEAGUE[b.leagueMode] || 429;

    const seasonEntry = {
      ...b,
      pa,
      avg,
      obp,
      slg,
      ops,
      era,
      war,
      regPA,
      regOuts,
      majorTitles: majorTitlesInBucket
    };
    info.seasons.push(seasonEntry);

    if (b.isCompletedSeason && played) {
      let mainstay = majorTitlesInBucket.length > 0 || war >= 2.0 || b.isChamp;
      if (!mainstay) {
        if (!p?.isPitcher) {
          mainstay = pa >= regPA || ((s.g || 0) >= (b.leagueMode === "CPBL" ? 85 : 100) && pa >= regPA * 0.75 && (ops >= 0.700 || avg >= 0.255 || (s.hr || 0) >= 12));
        } else {
          mainstay = (s.ipOuts || 0) >= regOuts || ((s.g || 0) >= (b.leagueMode === "CPBL" ? 40 : 45) && (era <= 4.20 || ((s.sv || 0) + (s.hld || 0)) >= 10));
        }
      }
      if (mainstay) info.hasMainstaySeason = true;
    }
  });

  if ((p?.kboChampions || 0) >= 1 || Boolean(p?.kboSeriesPlayed) || Boolean(p?.kboPostseasonPlayed) || psHist.some(ps => ps && ps.leagueMode === "KBO") || byLeague.KBO.majorTitles.some(n => /韓国シリーズ/.test(n))) {
    byLeague.KBO.hasSeriesAppearOrChamp = true;
  }
  if ((p?.cpblChampions || 0) >= 1 || Boolean(p?.cpblSeriesPlayed) || Boolean(p?.cpblPostseasonPlayed) || psHist.some(ps => ps && ps.leagueMode === "CPBL") || byLeague.CPBL.majorTitles.some(n => /台湾シリーズ/.test(n))) {
    byLeague.CPBL.hasSeriesAppearOrChamp = true;
  }
  if (Boolean(p?.hasWonKboRookie)) byLeague.KBO.majorTitleCount = Math.max(byLeague.KBO.majorTitleCount, 1);
  if (Boolean(p?.hasWonCpblRookie)) byLeague.CPBL.majorTitleCount = Math.max(byLeague.CPBL.majorTitleCount, 1);

  psHist.forEach(ps => {
    if (!ps || !Array.isArray(ps.titles)) return;
    const lg = ps.leagueMode || "";
    if (lg === "KBO" || lg === "CPBL") {
      ps.titles.forEach(t => {
        const name = typeof t === "string" ? t : (t?.name || "");
        if (isOfficialSeasonTitleName(name) && !byLeague[lg].majorTitles.includes(name)) {
          byLeague[lg].majorTitles.push(name);
          byLeague[lg].majorTitleCount += 1;
        }
      });
    }
  });

  const asiaThreeCount = ["NPB", "KBO", "CPBL"].filter(lg => byLeague[lg].played1stTeam).length;
  const firstKboCpblIdx = chronologicalProLeagues.findIndex(lg => lg === "KBO" || lg === "CPBL");
  const hasLaterNpbMlb = firstKboCpblIdx >= 0 && chronologicalProLeagues.slice(firstKboCpblIdx + 1).some(lg => lg === "NPB" || lg === "MLB");
  const hasAsianOriginStepUpFlag = (Boolean(p?.kboPostedFromTeamKey) || Boolean(p?.wasKboPostedToMlb) || Boolean(p?.cpblOriginTeam)) && (byLeague.NPB.played1stTeam || byLeague.MLB.played1stTeam);
  const steppedUpFromAsianLeague = hasLaterNpbMlb || hasAsianOriginStepUpFlag;

  const activeMainstayOrTitleLeagues = leagues.filter(lg => byLeague[lg].hasMainstaySeason || byLeague[lg].majorTitleCount >= 1).length;
  const playedKboOrCpbl = byLeague.KBO.played1stTeam || byLeague.CPBL.played1stTeam;

  return {
    byLeague,
    asiaThreeCount,
    playedKboOrCpbl,
    steppedUpFromAsianLeague,
    activeMainstayOrTitleLeagues,
    firstProLeague: chronologicalProLeagues[0] || null
  };
}

/**
 * 選手オブジェクトの経歴・シーズン成績群からレア称号判定用の共通コンテキストを構築する。
 * @param {object} p
 * @param {object|null} seasonStats
 * @param {Array} seasonTitles
 * @returns {object}
 */
function buildRareMilestoneEvalContext(p, seasonStats = null, seasonTitles = []) {
  const hist = Array.isArray(p?.history) ? p.history : [];
  const amaRecs = Array.isArray(p?.amateurRecords) ? p.amateurRecords : [];
  const rawEntries = [];
  const histIndieYearKeys = new Set();

  hist.forEach(h => {
    if (!h) return;
    const s = h.stats1 || h;
    const lg = h.leagueMode || "NPB";
    const yr = Number(h.year || h.calendarYear || 0) || null;
    const isJpInd = lg === "JP_INDIE";
    const isInd = isJpInd || String(h.leagueLabel || "").includes("独立");
    if (isInd && yr) histIndieYearKeys.add(`${yr}:${isJpInd ? "JP" : "IND"}`);
    rawEntries.push({
      leagueMode: lg,
      year: yr,
      age: h.age || 0,
      isIkusei: Boolean(h.isIkusei),
      isChamp: Boolean(h.isChamp || h.isJapanChamp || h.isWsChamp || h.wonChampionship),
      isIndieEntry: isInd,
      isJpIndieEntry: isJpInd,
      isFinalizedSeason: true,
      titles: Array.isArray(h.titles) ? h.titles : [],
      war: typeof h.war === "number" ? h.war : null,
      rawHistory: h,
      stats: s,
      _sortBucket: isInd ? 0 : 1,
      _origOrder: rawEntries.length
    });
  });

  amaRecs.forEach(r => {
    if (!r) return;
    const cat = String(r.category || "");
    const tName = String(r.teamName || "");
    const tLabel = String(r.teamLabel || "");
    const isIndRec = cat.includes("独立") || tName.includes("独立") || tLabel.includes("独立");
    if (!isIndRec) return;
    const isJpIndRec = cat.includes("日本独立") || cat.includes("JP_INDIE");
    const ym = String(r.yearLabel || "").match(/(\d{4})/);
    const recYear = ym ? Number(ym[1]) : null;
    if (recYear && histIndieYearKeys.has(`${recYear}:${isJpIndRec ? "JP" : "IND"}`)) return;
    rawEntries.push({
      leagueMode: isJpIndRec ? "JP_INDIE" : "INDIE",
      year: recYear,
      age: Number(r.age || 0) || 0,
      isIkusei: false,
      isChamp: false,
      isIndieEntry: true,
      isJpIndieEntry: isJpIndRec,
      isFinalizedSeason: true,
      titles: Array.isArray(r.titles) ? r.titles : [],
      war: null,
      rawHistory: null,
      _isAmateurIndieRec: true,
      stats: {
        g: Number(r.g || 0),
        ab: Number(r.ab || 0),
        ipOuts: Number(r.ipOuts || 0)
      },
      _sortBucket: 0,
      _origOrder: rawEntries.length
    });
  });

  const liveS = seasonStats || (!p?._inOffseasonWrap ? p?.current1 : null) || null;
  if (liveS && ((liveS.g || 0) > 0 || (liveS.ab || 0) > 0 || (liveS.ipOuts || 0) > 0)) {
    const liveLg = liveS._leagueMode || p?.leagueMode || "NPB";
    const liveAge = liveS._age || p?.age || 0;
    const liveYear = Number(liveS._year || p?.calendarYear || 0) || null;
    const isDuplicateLast = hist.length > 0 && liveS._isSeasonSnapshot &&
      hist[hist.length - 1].year === (liveS._year || p?.calendarYear);
    if (!isDuplicateLast) {
      rawEntries.push({
        leagueMode: liveLg,
        year: liveYear,
        age: liveAge,
        isIkusei: Boolean(p?.isIkusei),
        isChamp: false,
        isIndieEntry: liveLg === "JP_INDIE",
        isJpIndieEntry: liveLg === "JP_INDIE",
        isFinalizedSeason: Boolean(liveS._isSeasonSnapshot),
        titles: Array.isArray(seasonTitles) ? seasonTitles : [],
        war: null,
        rawHistory: null,
        stats: liveS,
        _sortBucket: 2,
        _origOrder: rawEntries.length
      });
    }
  }

  const entries = [...rawEntries].sort((a, b) => {
    if (a.year && b.year && a.year !== b.year) return a.year - b.year;
    if (a.year && b.year && a.year === b.year && a._sortBucket !== b._sortBucket) {
      return a._sortBucket - b._sortBucket;
    }
    if ((!a.year || !b.year) && a.age > 0 && b.age > 0 && a.age !== b.age) {
      return a.age - b.age;
    }
    return a._origOrder - b._origOrder;
  });

  const proEntries = entries.filter(e => RARE_PRO_LEAGUES.includes(e.leagueMode));
  const bgHist = (typeof amateur !== "undefined" && amateur && amateur.backgroundHistory) ? amateur.backgroundHistory : "";
  const hasIndieExp = Boolean(
    p?.hadIndieExperience ||
    p?.leagueMode === "JP_INDIE" ||
    p?.indieOriginType ||
    bgHist.includes("独立") ||
    amaRecs.some(r => (r.category || "").includes("独立") || (r.teamName || "").includes("独立") || (r.teamLabel || "").includes("独立")) ||
    entries.some(e => e.isIndieEntry)
  );
  const hasIkuseiExp = Boolean(
    p?.hadIkuseiExperience ||
    p?.wasDraftedIkusei ||
    p?.initialDraftRank === "IKUSEI" ||
    p?.draftRank === "IKUSEI" ||
    (p?.totalIkuseiYears || 0) > 0 ||
    (p?.ikuseiYears || 0) > 0 ||
    p?.cuOfficialIkuseiStart ||
    p?.isIkusei ||
    entries.some(e => e.isIkusei)
  );

  // プロ入り時の出自（途中・晩年の育成再契約や独立L在籍と明確に分離する）
  const firstProEntry = entries.find(e => !e.isIndieEntry && RARE_PRO_LEAGUES.includes(e.leagueMode)) || null;
  const effDraftRank = (p?.initialDraftRank !== undefined && p?.initialDraftRank !== null)
    ? p.initialDraftRank
    : p?.draftRank;
  const draftRankNum = (effDraftRank !== null && effDraftRank !== undefined && effDraftRank !== "" && effDraftRank !== "IKUSEI")
    ? Number(effDraftRank)
    : NaN;
  const hasLowDraftOrigin = Number.isFinite(draftRankNum) && draftRankNum >= 4;
  const hasFarmExpOrigin = Boolean(p?.wasDraftedViaFarmExp);

  const isIkuseiOrigin = Boolean(
    p?.wasDraftedIkusei ||
    p?.initialDraftRank === "IKUSEI" ||
    p?.draftRank === "IKUSEI" ||
    p?.cuOfficialIkuseiStart ||
    p?.ikuseiType === "DRAFT" ||
    p?.ikuseiType === "INDEPENDENT" ||
    p?.ikuseiType === "DRAFTED" ||
    (firstProEntry ? firstProEntry.isIkusei : Boolean(p?.isIkusei && (p?.proYear || 1) <= 1))
  );

  const isEntryPlayed = (e) => Boolean(e && ((e.stats?.g || 0) >= 1 || (e.stats?.ab || 0) >= 1 || (e.stats?.ipOuts || 0) >= 1));
  const firstNonIndieProIdx = entries.findIndex(e => !e.isIndieEntry && RARE_PRO_LEAGUES.includes(e.leagueMode));
  const firstIndieIdx = entries.findIndex(e => e.isIndieEntry && isEntryPlayed(e));
  const firstJpIndieIdx = entries.findIndex(e => e.isJpIndieEntry && isEntryPlayed(e));
  const startedFromAmateurIndie = Boolean(bgHist.includes("独立") || p?.indieOriginType === "AMATEUR" || p?.wasIndieStart);
  const startedFromAmateurJpIndie = Boolean(
    bgHist.includes("日本独立") ||
    (bgHist.includes("独立") && !bgHist.includes("米独立") && !bgHist.includes("韓国独立")) ||
    (p?.indieOriginType === "AMATEUR" && !bgHist.includes("米独立") && !bgHist.includes("韓国独立"))
  );
  const isIndieOrigin = Boolean(
    startedFromAmateurIndie ||
    (firstIndieIdx >= 0 && (firstNonIndieProIdx < 0 || firstIndieIdx < firstNonIndieProIdx)) ||
    (!firstProEntry && entries.length === 0 && (p?.leagueMode === "JP_INDIE" || p?.hadIndieExperience) && p?.indieOriginType !== "PRO_RETURN")
  );

  const calcEntryWar = (e) => {
    if (typeof e.war === "number") return e.war;
    if (e.rawHistory && typeof calculateHistoryRecordWAR === "function") {
      return calculateHistoryRecordWAR(e.rawHistory, p)?.war ?? 0;
    }
    if (typeof calculateHistoryRecordWAR === "function" && e.stats) {
      return calculateHistoryRecordWAR({ leagueMode: e.leagueMode || "NPB", posName: p?.posName, posKey: p?.posKey, teamKey: p?.teamKey, stats1: e.stats }, p)?.war ?? 0;
    }
    return 0;
  };

  const titleNamesFromEntry = (e) => {
    return (e.titles || [])
      .map(t => typeof t === "string" ? t : (t?.name || ""))
      .filter(name => isOfficialSeasonTitleName(name));
  };

  const isMainstaySeason = (e) => {
    const s = e.stats || {};
    const lg = e.leagueMode || "NPB";
    const tNames = titleNamesFromEntry(e);
    if (tNames.length > 0) return true;
    const war = calcEntryWar(e);
    if (war >= 2.5) return true;
    if (!p?.isPitcher) {
      const regPA = RARE_REG_PA_BY_LEAGUE[lg] || 443;
      const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      if (pa < regPA * 0.85) return false;
      const avg = (s.ab || 0) > 0 ? (s.h || 0) / s.ab : 0;
      const obpDen = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
      const obp = obpDen > 0 ? ((s.h || 0) + (s.bb || 0) + (s.hbp || 0)) / obpDen : 0;
      const tb = s.tb ?? ((s.h || 0) + (s.double || 0) + (s.triple || 0) * 2 + (s.hr || 0) * 3);
      const slg = (s.ab || 0) > 0 ? tb / s.ab : 0;
      return (obp + slg) >= 0.750 || avg >= 0.270 || (s.hr || 0) >= 20;
    } else {
      const regOuts = RARE_REG_OUTS_BY_LEAGUE[lg] || 429;
      const ipOuts = s.ipOuts || 0;
      const era = ipOuts > 0 ? ((s.er || 0) * 27) / ipOuts : 99;
      return (ipOuts >= regOuts * 0.80 && era <= 3.50) || ((s.g || 0) >= 45 && era <= 3.00);
    }
  };

  return {
    entries,
    proEntries,
    hasIndieExp,
    hasIkuseiExp,
    isIndieOrigin,
    isIkuseiOrigin,
    hasLowDraftOrigin,
    firstIndieIdx,
    firstJpIndieIdx,
    startedFromAmateurIndie,
    startedFromAmateurJpIndie,
    isUnderdogOrigin: isIndieOrigin || isIkuseiOrigin || hasLowDraftOrigin || hasFarmExpOrigin,
    calcEntryWar,
    titleNamesFromEntry,
    isMainstaySeason
  };
}

/**
 * レア・超高難易度称号マスター（全26種・通常称号と重複しない専用コレクション）
 */
const RARE_MILESTONE_DEFS = [
  // ===== 打撃・走塁系 (5種) =====
  {
    id: "rare_hr_60",
    name: "単年60本塁打",
    category: "batter",
    role: "batter",
    tier: "mythic",
    icon: "🌋",
    desc: "1軍公式戦で1シーズン60本塁打以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.hr || 0) >= 60);
    }
  },
  {
    id: "rare_obp_450",
    name: "異次元の選球眼",
    category: "batter",
    role: "batter",
    tier: "rare",
    icon: "👁️",
    desc: "1軍で規定打席に到達し、単年出塁率.450以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => {
        const s = e.stats || {};
        const regPA = RARE_REG_PA_BY_LEAGUE[e.leagueMode] || 443;
        const pa = (s.ab || 0) + (s.bb || 0) + (s.hbp || 0) + (s.sf || 0);
        if (pa < regPA) return false;
        const obp = ((s.h || 0) + (s.bb || 0) + (s.hbp || 0)) / pa;
        return obp >= 0.450;
      });
    }
  },
  {
    id: "rare_bb_120",
    name: "四球製造機",
    category: "batter",
    role: "batter",
    tier: "rare",
    icon: "🚶",
    desc: "1軍公式戦で1シーズン120四球以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.bb || 0) >= 120);
    }
  },
  {
    id: "rare_hit_4000",
    name: "通算4000安打",
    category: "batter",
    role: "batter",
    tier: "mythic",
    icon: "💫",
    desc: "プロ1軍通算4000安打の金字塔を達成",
    check: (c) => (c.h || 0) >= 4000
  },
  {
    id: "rare_hr500_sb500",
    name: "500-500クラブ",
    category: "batter",
    role: "batter",
    tier: "mythic",
    icon: "⚡",
    desc: "プロ1軍通算500本塁打＆通算500盗塁を同時達成",
    check: (c) => (c.hr || 0) >= 500 && (c.sb || 0) >= 500
  },

  // ===== 投手系 (6種) =====
  {
    id: "rare_sv_40",
    name: "絶対的守護神",
    category: "pitcher",
    role: "pitcher",
    tier: "rare",
    icon: "🔒",
    desc: "1軍公式戦で1シーズン40セーブ以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.sv || 0) >= 40);
    }
  },
  {
    id: "rare_so_250",
    name: "単年250奪三振",
    category: "pitcher",
    role: "pitcher",
    tier: "rare",
    icon: "🔥",
    desc: "1軍公式戦で1シーズン250奪三振以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.so || 0) >= 250);
    }
  },
  {
    id: "rare_so_300",
    name: "ドクターK・300",
    category: "pitcher",
    role: "pitcher",
    tier: "mythic",
    icon: "⚡",
    desc: "1軍公式戦で1シーズン300奪三振以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.so || 0) >= 300);
    }
  },
  {
    id: "rare_cg5_era200",
    name: "孤高の完投エース",
    category: "pitcher",
    role: "pitcher",
    tier: "rare",
    icon: "🛡️",
    desc: "1軍で規定投球回到達・単年5完投以上・防御率2.00以下を同時達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => {
        if (!e.isFinalizedSeason) return false;
        const s = e.stats || {};
        const regOuts = RARE_REG_OUTS_BY_LEAGUE[e.leagueMode] || 429;
        const ipOuts = s.ipOuts || 0;
        if (ipOuts < regOuts || (s.cg || 0) < 5) return false;
        const officialEra = typeof calcPitcherRates === "function"
          ? parseFloat(calcPitcherRates(s).era)
          : Number((((s.er || 0) * 27) / ipOuts).toFixed(2));
        return !isNaN(officialEra) && officialEra <= 2.00;
      });
    }
  },
  {
    id: "rare_win_20",
    name: "20勝エース",
    category: "pitcher",
    role: "pitcher",
    tier: "rare",
    icon: "🦁",
    desc: "1軍公式戦で1シーズン20勝以上を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.stats?.w || 0) >= 20);
    }
  },
  {
    id: "rare_100w_100h_100s",
    name: "トリプル100（100勝100H100S）",
    category: "pitcher",
    role: "pitcher",
    tier: "mythic",
    icon: "🔱",
    desc: "プロ1軍通算100勝・100ホールド・100セーブをすべて達成",
    check: (c) => (c.w || 0) >= 100 && (c.hld || 0) >= 100 && (c.sv || 0) >= 100
  },

  // ===== キャリア境遇・やりこみ系 (11種) =====
  {
    id: "rare_indie_to_pro",
    name: "雑草魂の逆襲",
    category: "career",
    tier: "rare",
    icon: "🌱",
    desc: "独立リーグ経験後にNPB支配下またはMLBで1軍公式戦出場を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      if (!ctx.hasIndieExp) return false;
      if (ctx.firstIndieIdx < 0 && !ctx.startedFromAmateurIndie) return false;
      const startAfterIdx = ctx.firstIndieIdx >= 0 ? ctx.firstIndieIdx + 1 : 0;
      return ctx.entries.slice(startAfterIdx).some(e =>
        RARE_PRO_LEAGUES.includes(e.leagueMode) &&
        ((e.leagueMode === "NPB" && !e.isIkusei) || e.leagueMode === "MLB") &&
        (e.stats?.g || 0) >= 1
      );
    }
  },
  {
    id: "rare_jp_indie_to_mlb",
    name: "独立L発・世界最高峰行き",
    category: "career",
    tier: "mythic",
    icon: "🦅",
    desc: "日本独立リーグを経由してMLB 1軍公式戦出場を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      if (!ctx.hasIndieExp) return false;
      if (ctx.firstJpIndieIdx < 0 && !ctx.startedFromAmateurJpIndie) return false;
      const startAfterIdx = ctx.firstJpIndieIdx >= 0 ? ctx.firstJpIndieIdx + 1 : 0;
      return ctx.entries.slice(startAfterIdx).some(e =>
        e.leagueMode === "MLB" &&
        (e.stats?.g || 0) >= 1
      );
    }
  },
  {
    id: "rare_three_leagues",
    name: "3リーグ制覇の旅人",
    category: "career",
    tier: "rare",
    icon: "🌏",
    desc: "NPB・MLB・KBO・CPBLのうち3リーグ以上で1軍公式戦出場を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      const played = new Set();
      ctx.proEntries.forEach(e => {
        if ((e.stats?.g || 0) >= 1) played.add(e.leagueMode);
      });
      return played.size >= 3;
    }
  },
  {
    id: "rare_multi_league_mainstay",
    name: "国境なき主力・優勝請負人",
    category: "career",
    tier: "rare",
    icon: "🌐",
    desc: "複数リーグ（2リーグ以上）で優勝または主力実績（規定級好成績/WAR2.5以上等）を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      const leagues = new Set();
      ctx.proEntries.forEach(e => {
        if (e.isChamp || ctx.isMainstaySeason(e)) {
          leagues.add(e.leagueMode);
        }
      });
      return leagues.size >= 2;
    }
  },
  {
    id: "rare_multi_league_title",
    name: "クロスリーグ・タイトルホルダー",
    category: "career",
    tier: "mythic",
    icon: "🏅",
    desc: "2つ以上のリーグ（NPB/MLB/KBO/CPBL）で1軍個人タイトルまたはMVP・沢村賞/CY賞を獲得",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      const titleLeagues = new Set();
      ctx.proEntries.forEach(e => {
        if (ctx.titleNamesFromEntry(e).length > 0) {
          titleLeagues.add(e.leagueMode);
        }
      });
      return titleLeagues.size >= 2;
    }
  },
  {
    id: "rare_npb_mlb_champs",
    name: "日米頂点制覇",
    category: "career",
    tier: "mythic",
    icon: "🏆",
    desc: "NPB日本一とMLBワールドシリーズ制覇の両方を達成",
    check: (c, p) => {
      const hist = Array.isArray(p?.history) ? p.history : [];
      const hasNpbChamp = (p?.japanChampions || 0) >= 1 || hist.some(h => h.leagueMode === "NPB" && Boolean(h.isJapanChamp || (h.isChamp && /日本一/.test(h.champNote || ""))));
      const hasWsChamp = (p?.wsChampions || 0) >= 1 || hist.some(h => h.leagueMode === "MLB" && Boolean(h.isWsChamp || h.isChamp));
      return hasNpbChamp && hasWsChamp;
    }
  },
  {
    id: "rare_ikusei_title",
    name: "育成の星・頂点へ",
    category: "career",
    tier: "rare",
    icon: "💎",
    desc: "育成出身としてプロ入り後、1軍で主要個人タイトル・MVP・沢村賞/CY賞のいずれかを獲得",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      if (!ctx.isIkuseiOrigin) return false;
      const hasProTitle = (c.totalTitles || p?.totalTitles || 0) >= 1 ||
        ctx.proEntries.some(e => ctx.titleNamesFromEntry(e).length > 0);
      return hasProTitle;
    }
  },
  {
    id: "rare_underdog_pinnacle",
    name: "這い上がりの伝説",
    category: "career",
    tier: "mythic",
    icon: "🌠",
    desc: "ドラフト下位（4位以下）・育成・独立LスタートからMVP・沢村賞/CY賞・殿堂入りのいずれかに到達",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      if (!ctx.isUnderdogOrigin) return false;
      const wonApexAward = ctx.proEntries.some(e =>
        ctx.titleNamesFromEntry(e).some(n => isOfficialSeasonTitleName(n) && /^(MVP|沢村賞|サイ・ヤング)/.test(n))
      );
      if (wonApexAward) return true;
      const leg = p?.careerLegacy || (p?.isRetired && typeof evaluateRetirementLegacy === "function" ? evaluateRetirementLegacy(p) : null);
      return Boolean(leg && (leg.npbHof?.inducted || leg.mlbHof?.inducted || leg.kboHof?.inducted || leg.cpblHof?.inducted));
    }
  },
  {
    id: "rare_pro_20_years",
    name: "20年の鉄人キャリア",
    category: "career",
    tier: "rare",
    icon: "⏳",
    desc: "プロ通算20年以上の現役生活を達成",
    check: (c, p) => {
      if ((p?.proYear || 0) >= 20) return true;
      if (!Array.isArray(p?.history)) return false;
      const uniqYears = new Set(p.history.map(h => h && h.year).filter(y => y != null));
      return uniqYears.size >= 20;
    }
  },
  {
    id: "rare_age35_mainstay",
    name: "衰え知らずの大ベテラン",
    category: "career",
    tier: "rare",
    icon: "🛡️",
    desc: "35歳以上のシーズンで1軍主力級の成績を維持（規定級好成績/WAR2.5以上/タイトル）",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.age || 0) >= 35 && ctx.isMainstaySeason(e));
    }
  },
  {
    id: "rare_age40_first_team",
    name: "不惑の現役戦士",
    category: "career",
    tier: "rare",
    icon: "🦅",
    desc: "40歳以上のシーズンで1軍公式戦に出場",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => (e.age || 0) >= 40 && (e.stats?.g || 0) >= 1);
    }
  },

  // ===== 超高難易度・WAR / マネー系 (4種) =====
  {
    id: "rare_mlb_war_6",
    name: "メジャー年間MVP級インパクト",
    category: "mythic",
    tier: "mythic",
    icon: "🗽",
    desc: "MLB 1軍で単年WAR 6.0以上を記録",
    check: (c, p, s1, titles) => {
      const ctx = buildRareMilestoneEvalContext(p, s1, titles);
      return ctx.proEntries.some(e => e.leagueMode === "MLB" && ctx.calcEntryWar(e) >= 6.0);
    }
  },
  {
    id: "rare_salary_100oku",
    name: "100億円プレーヤー",
    category: "mythic",
    tier: "rare",
    icon: "💰",
    desc: "生涯獲得年俸100億円を突破",
    check: (c, p) => (c.totalSalary || p?.totalSalary || 0) >= 1000000
  },
  {
    id: "rare_salary_300oku",
    name: "300億のスーパースター",
    category: "mythic",
    tier: "mythic",
    icon: "💎",
    desc: "生涯獲得年俸300億円を突破",
    check: (c, p) => (c.totalSalary || p?.totalSalary || 0) >= 3000000
  },
  {
    id: "rare_salary_500oku",
    name: "500億の伝説的億万長者",
    category: "mythic",
    tier: "mythic",
    icon: "👑",
    desc: "生涯獲得年俸500億円を突破",
    check: (c, p) => (c.totalSalary || p?.totalSalary || 0) >= 5000000
  },

  // ===== KBO・CPBL・アジア横断ルートレア称号 (5種) =====
  {
    id: "rare_kbo_elite_season",
    name: "KBO絶対的主砲・大エース",
    category: "asia",
    tier: "rare",
    icon: "🐯",
    desc: "KBO 1軍単年で規定打席到達＆OPS .950以上または30本塁打以上、あるいは規定投球回到達＆防御率2.50以下を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.KBO.seasons.some(yr => {
        const s = yr.stats || {};
        if (!p?.isPitcher) {
          return (yr.pa >= 446 && yr.ops >= 0.950) || (s.hr || 0) >= 30;
        }
        return (s.ipOuts || 0) >= 432 && yr.era <= 2.50;
      });
    }
  },
  {
    id: "rare_kbo_career_legend",
    name: "韓流球界のレジェンド",
    category: "asia",
    tier: "rare",
    icon: "🇰🇷",
    desc: "KBO 1軍通算1000安打・150本塁打・100勝・100セーブのいずれかを達成",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      const t = ctx.byLeague.KBO.totals;
      return t.h >= 1000 || t.hr >= 150 || t.w >= 100 || t.sv >= 100;
    }
  },
  {
    id: "rare_cpbl_elite_season",
    name: "台湾球界の無双スター",
    category: "asia",
    tier: "rare",
    icon: "🐉",
    desc: "CPBL 1軍単年で規定打席到達＆OPS .950以上または25本塁打以上、あるいは規定投球回到達＆防御率2.80以下を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.CPBL.seasons.some(yr => {
        const s = yr.stats || {};
        if (!p?.isPitcher) {
          return (yr.pa >= 372 && yr.ops >= 0.950) || (s.hr || 0) >= 25;
        }
        return (s.ipOuts || 0) >= 360 && yr.era <= 2.80;
      });
    }
  },
  {
    id: "rare_cpbl_career_legend",
    name: "CPBL不滅の伝説",
    category: "asia",
    tier: "rare",
    icon: "🇹🇼",
    desc: "CPBL 1軍通算800安打・120本塁打・80勝・80セーブのいずれかを達成",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      const t = ctx.byLeague.CPBL.totals;
      return t.h >= 800 || t.hr >= 120 || t.w >= 80 || t.sv >= 80;
    }
  },
  {
    id: "rare_asia_triple_leagues",
    name: "日韓台トライアングル",
    category: "asia",
    tier: "mythic",
    icon: "🌏",
    desc: "NPB・KBO・CPBLの3リーグすべてで1軍公式戦出場を達成",
    check: (c, p, s1, titles) => {
      const ctx = buildAsianCareerMilestoneContext(p, s1, titles);
      return ctx.byLeague.NPB.played1stTeam &&
             ctx.byLeague.KBO.played1stTeam &&
             ctx.byLeague.CPBL.played1stTeam;
    }
  }
];

/** NPB / MLB 実在レジェンド通算記録目安マスター */
const LEGEND_RECORD_BENCHMARKS = {
  NPB: {
    label: "🇯🇵 NPB 歴代記録目安",
    h:   { label: "通算安打",   unit: "安打",   top10: 2450, top5: 2543, first: 3085, firstHolder: "張本勲" },
    hr:  { label: "通算本塁打", unit: "本塁打", top10: 481,  top5: 525,  first: 868,  firstHolder: "王貞治" },
    rbi: { label: "通算打点",   unit: "打点",   top10: 1500, top5: 1600, first: 2170, firstHolder: "王貞治" },
    sb:  { label: "通算盗塁",   unit: "盗塁",   top10: 380,  top5: 500,  first: 1065, firstHolder: "福本豊" },
    w:   { label: "通算勝利",   unit: "勝",     top10: 250,  top5: 310,  first: 400,  firstHolder: "金田正一" },
    sv:  { label: "通算セーブ", unit: "セーブ", top10: 228,  top5: 250,  first: 407,  firstHolder: "岩瀬仁紀" },
    so:  { label: "通算奪三振", unit: "奪三振", top10: 2500, top5: 2987, first: 4490, firstHolder: "金田正一" }
  },
  MLB: {
    label: "🇺🇸 MLB 歴代記録目安",
    h:   { label: "通算安打",   unit: "安打",   top10: 3000, top5: 3300, first: 4256, firstHolder: "ピート・ローズ",       top10Label: "MLB 3000安打クラブ" },
    hr:  { label: "通算本塁打", unit: "本塁打", top10: 500,  top5: 600,  first: 762,  firstHolder: "バリー・ボンズ",       top10Label: "MLB 500本塁打クラブ" },
    rbi: { label: "通算打点",   unit: "打点",   top10: 1500, top5: 1850, first: 2297, firstHolder: "ハンク・アーロン",     top10Label: "MLB 1500打点達成" },
    sb:  { label: "通算盗塁",   unit: "盗塁",   top10: 500,  top5: 740,  first: 1406, firstHolder: "リッキー・ヘンダーソン", top10Label: "MLB 500盗塁達成" },
    w:   { label: "通算勝利",   unit: "勝",     top10: 300,  top5: 340,  first: 511,  firstHolder: "サイ・ヤング",         top10Label: "MLB 300勝クラブ" },
    sv:  { label: "通算セーブ", unit: "セーブ", top10: 300,  top5: 400,  first: 652,  firstHolder: "マリアノ・リベラ",     top10Label: "MLB 300セーブ達成" },
    so:  { label: "通算奪三振", unit: "奪三振", top10: 3000, top5: 3500, first: 5714, firstHolder: "ノーラン・ライアン",   top10Label: "MLB 3000奪三振クラブ" }
  }
};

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
        label: "🥩 サムゲタンや栄養管理でスタミナを徹底補給する（走力+2）",
        pLabel: "🥩 サムゲタンや栄養管理でスタミナを徹底補給する（スタミナ+2）",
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
  },
  {
    title: "🌶️ 【KBO】韓国のスタミナ食・現地適応",
    text: "KBOのハードな連戦を乗り切るため、現地の仲間から本格的な韓国スタミナ料理の食事会に誘われました。",
    choices: [
      {
        label: "激辛＆本場のスタミナ料理を味わい尽くす（25% 大成功: 走力+3・調子+2 / 55% 成功: 走力+2・調子+1 / 20% 失敗: 調子↓↓）",
        pLabel: "激辛＆本場のスタミナ料理を味わい尽くす（25% 大成功: 回復+3・調子+2 / 55% 成功: 回復+2・調子+1 / 20% 失敗: 調子↓↓）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "recovery" : "speed";
          if (r < 0.25) {
            addStat(key, 3);
            shiftCondition(2);
            return "【大成功】本場の滋養料理が体質に完璧にマッチ！漲るスタミナでコンディションが絶好調に跳ね上がった！";
          }
          if (r < 0.80) {
            addStat(key, 2);
            shiftCondition(1);
            return "【成功】現地の味にもすっかり馴染み、疲れ知らずの動きを取り戻した！";
          }
          shiftCondition(-2);
          return "【失敗】刺激が強すぎてお腹を壊してしまい、数日間コンディションを大きく崩してしまった…。";
        }
      },
      {
        label: "球団栄養士のメニューを厳守する（選球眼+2・監督信頼+4）",
        pLabel: "球団栄養士のメニューを厳守する（制球+2・監督信頼+4）",
        action: () => {
          addStat(isPitcherNow() ? "control" : "eye", 2);
          addTrust(4);
          return "徹底した自己管理で体調を崩さず、首脳陣からプロ意識の高さを評価された！";
        }
      }
    ]
  },
  {
    title: "🎙️ 【KBO】韓国メディアの密着取材＆SNS発信",
    text: "韓国のスポーツメディアから特集インタビューとSNS向け企画のオファーが届きました。注目度を高めるチャンスです。",
    choices: [
      {
        label: "韓国語でのサービス発言やSNS発信に挑戦（20% 大成功: 支持+22・調子+1 / 55% 成功: 支持+12・調子↓ / 25% 失敗: 支持-8・調子↓）",
        action: () => {
          const r = Math.random();
          if (r < 0.20) {
            addFan(22);
            shiftCondition(1);
            return "【大成功】親しみやすい発言とユーモアが韓国中で大バズり！スタジアム中から熱い声援が送られた！";
          }
          if (r < 0.75) {
            addFan(12);
            shiftCondition(-1);
            return "【成功】誠実な取材対応で韓国ファンからの好感度が上がった！（取材続きで少し疲れは残った）";
          }
          addFan(-8);
          shiftCondition(-1);
          return "【失敗】ニュアンスの誤解からSNSでプチ炎上してしまい、気疲れと批判を受ける羽目になった…。";
        }
      },
      {
        label: "取材は最小限にしてストイックに野球へ集中（監督信頼+7・ミート+1）",
        pLabel: "取材は最小限にしてストイックに野球へ集中（監督信頼+7・変化球+1）",
        action: () => {
          addTrust(7);
          addStat(isPitcherNow() ? "breaking" : "contact", 1);
          return "グラウンドでの練習に全力を注ぐ姿勢が評価され、首脳陣の信頼が厚くなった。";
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
  },
  {
    title: "☔ 【CPBL】南国の気候と球場コンディション対策",
    text: "台湾特有の強い日差しと湿気、突然のスコールでグラウンドコンディションが変わりやすい日が続いています。",
    choices: [
      {
        label: "荒れたグラウンドや湿気の中で実戦練習を強行（20% 大成功: 守備+3・監督信頼+8 / 55% 成功: 守備+2・監督信頼+4 / 25% 失敗: 調子↓↓）",
        pLabel: "湿気やマウンドの緩さに合わせて投げ込みを強行（20% 大成功: 制球+3・監督信頼+8 / 55% 成功: 制球+2・監督信頼+4 / 25% 失敗: 調子↓↓）",
        action: () => {
          const r = Math.random();
          const key = isPitcherNow() ? "control" : "defense";
          if (r < 0.20) {
            addStat(key, 3);
            addTrust(8);
            return "【大成功】悪条件をものともしない順応力を発揮！どんな球場でも結果を出せる自信と信頼を掴んだ！";
          }
          if (r < 0.75) {
            addStat(key, 2);
            addTrust(4);
            return "【成功】台湾特有の湿度や打球・ボールの感覚に慣れ、安定感が一段と増した！";
          }
          shiftCondition(-2);
          return "【失敗】蒸し暑さの中で無理をした結果、夏バテ気味になり大きく調子を落としてしまった…。";
        }
      },
      {
        label: "屋内調整で体力を温存する（調子+1・走力+1）",
        pLabel: "屋内調整で体力を温存する（調子+1・回復+1）",
        action: () => {
          shiftCondition(1);
          addStat(isPitcherNow() ? "recovery" : "speed", 1);
          return "涼しい室内施設で効率よく体を動かし、シーズンを戦い抜く体力を温存できた！";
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

/**
 * 周回やりこみコレクション用: スタート経路定義
 */
const REPLAY_PATH_DEFS = [
  { id: "DRAFT_TOP", label: "ドラフト上位指名（1〜3位）", category: "ドラフト", desc: "NPB/KBO/CPBLドラフト1〜3位で入団し1軍出場" },
  { id: "DRAFT_MID_LOW", label: "ドラフト中・下位指名（4位以下）", category: "ドラフト", desc: "ドラフト4位以下でのプロ入りから這い上がる" },
  { id: "IKUSEI_START", label: "育成契約スタート", category: "ドラフト", desc: "育成ドラフト／育成契約から支配下・1軍昇格" },
  { id: "HS_GRAD", label: "高卒ルート", category: "出身・経歴", desc: "高校卒業からプロの世界へ挑戦" },
  { id: "COLLEGE_GRAD", label: "大卒ルート", category: "出身・経歴", desc: "大学野球（日本・米国）を経てプロ入り" },
  { id: "CORPORATE_GRAD", label: "社会人野球ルート", category: "出身・経歴", desc: "社会人野球を経てプロ入り" },
  { id: "JP_INDIE_START", label: "日本独立リーグ経由", category: "特別経路", desc: "日本独立リーグでプレーした経歴を持つ" },
  { id: "NPB_FARM_EXP_START", label: "NPB2軍参入球団経由", category: "特別経路", desc: "オイシックス／ハヤテベンチャーズ静岡でプレー" },
  { id: "MLB_DIRECT_OR_STUDY", label: "米国高卒・MLB直行ルート", category: "海外経路", desc: "米国高校・MLBドラフト等から海外挑戦" },
  { id: "ASIAN_ROUTE", label: "KBO・CPBL出身／アジア経路", category: "海外経路", desc: "KBO・CPBL起源またはアジア圏リーグを経由" }
];

/**
 * 周回やりこみコレクション用: ポジション・投手役割定義
 */
const REPLAY_POSITION_DEFS = [
  { id: "C", label: "捕手", short: "捕", roleType: "batter" },
  { id: "1B", label: "一塁手", short: "一", roleType: "batter" },
  { id: "2B", label: "二塁手", short: "二", roleType: "batter" },
  { id: "3B", label: "三塁手", short: "三", roleType: "batter" },
  { id: "SS", label: "遊撃手", short: "遊", roleType: "batter" },
  { id: "OF", label: "外野手", short: "外", roleType: "batter" },
  { id: "DH", label: "指名打者", short: "指", roleType: "batter" },
  { id: "SP", label: "先発投手", short: "先", roleType: "pitcher" },
  { id: "RP", label: "中継ぎ投手", short: "中", roleType: "pitcher" },
  { id: "CP", label: "抑え投手", short: "抑", roleType: "pitcher" }
];

/**
 * 周回やりこみコレクション用: リーグ別球団カタログ定義
 */
const REPLAY_LEAGUE_CATALOG_META = [
  { id: "NPB", label: "NPB（12球団）", badge: "🇯🇵 NPB" },
  { id: "MLB", label: "MLB（30球団）", badge: "🇺🇸 MLB" },
  { id: "KBO", label: "KBO（10球団）", badge: "🇰🇷 KBO" },
  { id: "CPBL", label: "CPBL（6球団）", badge: "🇹🇼 CPBL" },
  { id: "NPB_FARM_EXP", label: "NPB2軍参入（2球団）", badge: "🌱 2軍参入" },
  { id: "JP_INDIE", label: "日本独立リーグ", badge: "🔥 独立L" }
];

/**
 * 既存球団データからコレクション確認用のリーグ別球団一覧を返す
 */
function getReplayTeamGroups() {
  const groups = [];

  if (typeof teamsData !== "undefined") {
    const npbTeams = Object.entries(teamsData).map(([key, t]) => ({
      teamKey: key,
      name: (t && (t.name || t.shortName)) || key,
      subLabel: (t && t.league) || "",
      color: (t && (t.color || t.bg)) || "#1e3a8a",
      leagueMode: "NPB"
    }));
    groups.push({ id: "NPB", label: "NPB（12球団）", teams: npbTeams });
  }

  if (typeof mlbTeamsData !== "undefined") {
    const mlbTeams = Object.entries(mlbTeamsData).map(([key, t]) => {
      const lg = (typeof MLB_LEAGUE_MAP !== "undefined" && MLB_LEAGUE_MAP[key]) || (t && t.league) || "";
      const div = (typeof MLB_DIVISION_MAP !== "undefined" && MLB_DIVISION_MAP[key]) || "";
      return {
        teamKey: key,
        name: (t && (t.name || t.shortName)) || key,
        subLabel: [lg, div].filter(Boolean).join(" "),
        color: (t && t.color) || "#0f172a",
        leagueMode: "MLB"
      };
    });
    groups.push({ id: "MLB", label: "MLB（30球団）", teams: mlbTeams });
  }

  if (typeof kboTeamsData !== "undefined") {
    const kboTeams = Object.entries(kboTeamsData).map(([key, t]) => ({
      teamKey: key,
      name: (t && (t.name || t.shortName)) || key,
      subLabel: "KBO",
      color: (t && t.color) || "#1d4ed8",
      leagueMode: "KBO"
    }));
    groups.push({ id: "KBO", label: "KBO（10球団）", teams: kboTeams });
  }

  if (typeof cpblTeamsData !== "undefined") {
    const cpblTeams = Object.entries(cpblTeamsData).map(([key, t]) => ({
      teamKey: key,
      name: (t && (t.name || t.shortName)) || key,
      subLabel: "CPBL",
      color: (t && t.color) || "#0f766e",
      leagueMode: "CPBL"
    }));
    groups.push({ id: "CPBL", label: "CPBL（6球団）", teams: cpblTeams });
  }

  if (typeof NPB_FARM_EXP_TEAMS !== "undefined") {
    const farmTeams = Object.entries(NPB_FARM_EXP_TEAMS).map(([key, t]) => ({
      teamKey: key,
      name: (t && (t.name || t.shortName)) || key,
      subLabel: (t && t.league) || "NPB2軍",
      color: (t && t.color) || "#0369a1",
      leagueMode: "NPB_FARM_EXP"
    }));
    groups.push({ id: "NPB_FARM_EXP", label: "NPB2軍参入（2球団）", teams: farmTeams });
  }

  if (typeof indieTeamsData !== "undefined") {
    const indieTeams = Object.entries(indieTeamsData).map(([key, t]) => ({
      teamKey: key,
      name: (t && (t.name || t.shortName)) || key,
      subLabel: (t && t.league) || "独立L",
      color: (t && t.color) || "#b45309",
      leagueMode: "JP_INDIE"
    }));
    groups.push({ id: "JP_INDIE", label: `日本独立リーグ（${indieTeams.length}球団）`, teams: indieTeams });
  }

  return groups;
}

/**
 * NPB12球団制覇コレクション用マスター定義（teamsData のキー・リーグ区分・カラーと整合）
 */
const NPB12_TEAMS_MASTER = [
  { teamKey: "YG", name: "読売ジャイアンツ",         shortName: "巨人",         league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.YG && teamsData.YG.bg) || "#f68b1e" },
  { teamKey: "T",  name: "阪神タイガース",           shortName: "阪神",         league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.T  && teamsData.T.bg)  || "#ecc94b" },
  { teamKey: "DB", name: "横浜DeNAベイスターズ",     shortName: "DeNA",         league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.DB && teamsData.DB.bg) || "#2b6cb0" },
  { teamKey: "C",  name: "広島東洋カープ",           shortName: "広島",         league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.C  && teamsData.C.bg)  || "#c53030" },
  { teamKey: "S",  name: "東京ヤクルトスワローズ",   shortName: "ヤクルト",     league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.S  && teamsData.S.bg)  || "#38a169" },
  { teamKey: "D",  name: "中日ドラゴンズ",           shortName: "中日",         league: "C", leagueName: "セ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.D  && teamsData.D.bg)  || "#2c5282" },
  { teamKey: "B",  name: "オリックス・バファローズ", shortName: "オリックス",   league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.B  && teamsData.B.bg)  || "#2a4365" },
  { teamKey: "M",  name: "千葉ロッテマリーンズ",     shortName: "ロッテ",       league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.M  && teamsData.M.bg)  || "#1a202c" },
  { teamKey: "H",  name: "福岡ソフトバンクホークス", shortName: "ソフトバンク", league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.H  && teamsData.H.bg)  || "#d69e2e" },
  { teamKey: "E",  name: "東北楽天ゴールデンイーグルス", shortName: "楽天",     league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.E  && teamsData.E.bg)  || "#9b2c2c" },
  { teamKey: "L",  name: "埼玉西武ライオンズ",       shortName: "西武",         league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.L  && teamsData.L.bg)  || "#234e52" },
  { teamKey: "F",  name: "北海道日本ハムファイターズ", shortName: "日本ハム",   league: "P", leagueName: "パ・リーグ", color: (typeof teamsData !== "undefined" && teamsData.F  && teamsData.F.bg)  || "#4299e1" }
];

function getNpb12TeamMasterList() {
  return NPB12_TEAMS_MASTER.map(item => ({ ...item }));
}

function getNpb12TeamsByLeague(leagueCode) {
  return NPB12_TEAMS_MASTER.filter(item => item.league === leagueCode).map(item => ({ ...item }));
}
// =========================================================
// 実証データ準拠 怪我カタログ & 部位別能力適用ヘルパー
// =========================================================
const INJURY_CATALOG = {
  pitcher: {
    LIGHT: [
      { id: "p_blister", name: "指のマメ・爪割れ", weight: 35, minGames: 5, maxGames: 10 },
      { id: "p_back_mild", name: "軽度腰痛・腰部張り", weight: 30, minGames: 7, maxGames: 14, underPitchBonus: 1.5 },
      { id: "p_hamstring_g1", name: "ハムストリング軽度肉離れ", weight: 20, minGames: 6, maxGames: 12 },
      { id: "p_contusion", name: "打撲・足首捻挫", weight: 15, minGames: 5, maxGames: 12 }
    ],
    MODERATE: [
      { id: "p_forearm", name: "前腕屈筋群の張り", weight: 35, minGames: 20, maxGames: 40, highVeloBonus: 1.4, setsConservativeRisk: true },
      { id: "p_oblique", name: "腹斜筋（脇腹）肉離れ", weight: 30, minGames: 25, maxGames: 35 },
      { id: "p_lat_mild", name: "広背筋（Lat）肉離れ", weight: 20, minGames: 45, maxGames: 65, highVeloBonus: 1.3 },
      { id: "p_pars", name: "腰椎分離症", weight: 15, minGames: 40, maxGames: 55 }
    ],
    SEVERE: [
      {
        id: "p_elbow_clean", name: "肘クリーニング手術（骨棘・遊離体除去）", weight: 30, offseasonWeight: 35,
        minGames: 55, maxGames: 90, offMinGames: 40, offMaxGames: 70,
        isMajorSurgery: false, isTJ: false, isShoulder: false, rehabBoostType: "ELBOW_CLEAN",
        baseDrops: { stamina: [1, 1] }, severeExtraDrops: null
      },
      {
        id: "p_tj_standard", name: "トミー・ジョン手術（UCL再建術）", weight: 28, offseasonWeight: 32,
        seasonRatioRange: [1.30, 1.55], offRatioRange: [1.02, 1.18],
        highVeloBonus: 1.5, consRiskBonus: 1.5,
        isMajorSurgery: true, isTJ: true, isShoulder: false, rehabBoostType: "TJ",
        baseDrops: { stamina: [2, 3], recovery: [1, 2] },
        severeExtraDrops: { velocity: [3, 5], breaking: [3, 6], control: [3, 5], stamina: [2, 3] }
      },
      {
        id: "p_tj_ib", name: "トミー・ジョン手術（インターナルブレース併用）", weight: 12, offseasonWeight: 13,
        minGames: 90, maxGames: 120, offMinGames: 75, offMaxGames: 105,
        highVeloBonus: 1.3, consRiskBonus: 1.3,
        isMajorSurgery: true, isTJ: true, isShoulder: false, rehabBoostType: "TJ_IB",
        baseDrops: { stamina: [1, 2], recovery: [1, 1] },
        severeExtraDrops: { velocity: [2, 4], breaking: [2, 4], control: [2, 4] }
      },
      {
        id: "p_shoulder_slap", name: "肩関節唇修復手術（SLAP）", weight: 14, offseasonWeight: 14,
        seasonRatioRange: [1.05, 1.35], offRatioRange: [1.00, 1.20],
        isMajorSurgery: true, isTJ: false, isShoulder: true, rehabBoostType: "",
        baseDrops: { velocity: [2, 4], control: [2, 3], stamina: [2, 3], recovery: [1, 2] },
        severeExtraDrops: { velocity: [3, 5], control: [3, 5], breaking: [3, 5], stamina: [2, 3] }
      },
      {
        id: "p_rotator_cuff", name: "肩腱板断裂修復手術", weight: 8, offseasonWeight: 6,
        seasonRatioRange: [1.10, 1.40], offRatioRange: [1.05, 1.25],
        age30Bonus: 1.5,
        isMajorSurgery: true, isTJ: false, isShoulder: true, rehabBoostType: "",
        baseDrops: { velocity: [3, 6], control: [2, 4], stamina: [3, 4], recovery: [2, 2] },
        severeExtraDrops: { velocity: [4, 6], control: [3, 5], breaking: [3, 5], stamina: [2, 4] }
      },
      {
        id: "p_tos", name: "胸郭出口症候群（TOS）手術", weight: 5, offseasonWeight: 0,
        minGames: 110, maxGames: 150, offMinGames: 95, offMaxGames: 130,
        isMajorSurgery: true, isTJ: false, isShoulder: true, rehabBoostType: "",
        baseDrops: { velocity: [3, 5], control: [2, 4], recovery: [1, 2] },
        severeExtraDrops: { velocity: [3, 5], control: [3, 5], breaking: [2, 4] }
      },
      {
        id: "p_achilles", name: "アキレス腱断裂修復手術", weight: 3, offseasonWeight: 0,
        minGames: 145, maxGames: 175, offMinGames: 115, offMaxGames: 145,
        age30Bonus: 1.4,
        isMajorSurgery: true, isTJ: false, isShoulder: false, rehabBoostType: "",
        baseDrops: { stamina: [3, 4], recovery: [3, 4], defense: [2, 3] },
        severeExtraDrops: { velocity: [2, 3], control: [2, 3], stamina: [2, 3] }
      }
    ]
  },
  batter: {
    LIGHT: [
      { id: "b_contusion", name: "死球打撲・足首捻挫", weight: 35, minGames: 5, maxGames: 12 },
      { id: "b_hamstring_g1", name: "ハムストリング軽度肉離れ", weight: 30, minGames: 6, maxGames: 12, highSpeedBonus: 1.4 },
      { id: "b_back_mild", name: "軽度腰痛・腰部張り", weight: 25, minGames: 7, maxGames: 14 },
      { id: "b_concussion", name: "脳震盪", weight: 10, minGames: 7, maxGames: 15, catcherBonus: 2.0 }
    ],
    MODERATE: [
      { id: "b_hamstring_g2", name: "ハムストリング中度肉離れ", weight: 35, minGames: 20, maxGames: 38, highSpeedBonus: 1.4 },
      { id: "b_oblique", name: "腹斜筋（脇腹）肉離れ", weight: 30, minGames: 18, maxGames: 25, highPowerBonus: 1.3 },
      { id: "b_hamate", name: "有鈎骨骨折（摘出術）", weight: 20, minGames: 35, maxGames: 45, highPowerBonus: 1.3 },
      { id: "b_pars", name: "腰椎分離症", weight: 15, minGames: 40, maxGames: 55 }
    ],
    SEVERE: [
      {
        id: "b_meniscus", name: "膝半月板縫合手術", weight: 35, offseasonWeight: 40,
        minGames: 80, maxGames: 115, offMinGames: 50, offMaxGames: 80,
        catcherBonus: 1.6,
        isMajorSurgery: false, isTJ: false, isShoulder: false, rehabBoostType: "",
        baseDrops: { speed: [1, 2], defense: [1, 2] }, severeExtraDrops: null
      },
      {
        id: "b_acl", name: "膝前十字靭帯（ACL）再建手術", weight: 25, offseasonWeight: 30,
        seasonRatioRange: [1.00, 1.20], offRatioRange: [0.72, 0.90],
        highSpeedBonus: 1.3,
        isMajorSurgery: true, isTJ: false, isShoulder: false, rehabBoostType: "ACL_BATTER",
        baseDrops: { speed: [3, 5], defense: [2, 3] },
        severeExtraDrops: { speed: [3, 5], defense: [2, 4], power: [2, 3] }
      },
      {
        id: "b_shoulder_slap", name: "肩関節唇修復手術", weight: 20, offseasonWeight: 20,
        minGames: 90, maxGames: 125, offMinGames: 65, offMaxGames: 95,
        isMajorSurgery: false, isTJ: false, isShoulder: true, rehabBoostType: "",
        baseDrops: { arm: [2, 4] }, severeExtraDrops: null
      },
      {
        id: "b_achilles", name: "アキレス腱断裂修復手術", weight: 15, offseasonWeight: 10,
        minGames: 150, maxGames: 180, offMinGames: 110, offMaxGames: 140,
        age30Bonus: 1.5,
        isMajorSurgery: true, isTJ: false, isShoulder: false, rehabBoostType: "",
        baseDrops: { speed: [5, 8], defense: [3, 5] },
        severeExtraDrops: { speed: [3, 5], defense: [2, 4], power: [2, 3] }
      },
      {
        id: "b_ucl_batter", name: "肘内側側副靭帯再建手術（野手TJ）", weight: 5, offseasonWeight: 0,
        minGames: 90, maxGames: 120, offMinGames: 70, offMaxGames: 95,
        isMajorSurgery: false, isTJ: true, isShoulder: false, rehabBoostType: "",
        baseDrops: { arm: [1, 2] }, severeExtraDrops: null
      }
    ]
  }
};

function getEffectiveInjurySeasonGames(p = (typeof player !== "undefined" ? player : null), opts = {}) {
  const target = p || (typeof player !== "undefined" ? player : null);
  const mode = (opts && opts.leagueMode) || (target && target.leagueMode) || "NPB";
  if (mode === "JP_INDIE") return 68;
  if (mode === "CPBL") return 120;
  if (mode === "NPB_FARM_EXP") return 130;
  if (mode === "KBO") return 144;
  if (mode === "MLB") {
    const isMinor = Boolean(target && target.mlbRosterStatus === "MINORS");
    if (isMinor && !(opts && opts.forceMajor)) {
      const lv = typeof getMlbMinorLevel === "function" ? getMlbMinorLevel(target) : (target.mlbMinorLevel || "3A");
      if (lv === "R") return 60;
      if (lv === "DSL") return 78;
      if (lv === "1A") return 132;
      if (lv === "2A") return 138;
      return 150;
    }
    return 162;
  }
  return 143;
}

function getInjuryDurationScale(p = (typeof player !== "undefined" ? player : null), opts = {}) {
  return getEffectiveInjurySeasonGames(p, opts) / 143;
}

function scaleInjuryGames(baseNpbGames, minFloor = 1, p = (typeof player !== "undefined" ? player : null), opts = {}) {
  return Math.max(minFloor, Math.round(baseNpbGames * getInjuryDurationScale(p, opts)));
}

function pickInjuryFromCatalog(p, severity, options = {}) {
  const isPitcher = Boolean(p && p.isPitcher);
  const sevKey = (severity === "LIGHT" || severity === "MODERATE" || severity === "SEVERE") ? severity : "LIGHT";
  const isOffseason = Boolean(options.isOffseason);
  const list = (INJURY_CATALOG[isPitcher ? "pitcher" : "batter"] && INJURY_CATALOG[isPitcher ? "pitcher" : "batter"][sevKey]) || [];
  if (!list.length) {
    return { entry: { id: "generic", name: "故障", isMajorSurgery: false, isTJ: false, isShoulder: false, rehabBoostType: "" }, days: 10 };
  }
  const s = (p && p.stats) || {};
  const age = (p && p.age) || 25;
  const posKey = (p && p.posKey) || "";
  const isConsRisk = Boolean(p && p._conservativeTherapyRisk);
  const highWorkload = Boolean(p && ((p._rpFatigueInjuryMult || 1) > 1.1 || (p._workloadFatigueInjuryMult || 1) > 1.1));

  const weighted = list.map(entry => {
    let w = isOffseason && typeof entry.offseasonWeight === "number" ? entry.offseasonWeight : (entry.weight || 1);
    if (w <= 0) return { entry, w: 0 };
    if (entry.underPitchBonus && isPitcher && p && p.pitchForm === "UNDER") w *= entry.underPitchBonus;
    if (entry.highVeloBonus && isPitcher && ((s.velocity || 0) >= 75 || highWorkload)) w *= entry.highVeloBonus;
    if (entry.consRiskBonus && isConsRisk) w *= entry.consRiskBonus;
    if (entry.highSpeedBonus && !isPitcher && (s.speed || 0) >= 75) w *= entry.highSpeedBonus;
    if (entry.highPowerBonus && !isPitcher && (s.power || 0) >= 75) w *= entry.highPowerBonus;
    if (entry.catcherBonus && !isPitcher && posKey === "C") w *= entry.catcherBonus;
    if (entry.age30Bonus && age >= 30) w *= entry.age30Bonus;
    return { entry, w };
  }).filter(x => x.w > 0);

  const totalW = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = Math.random() * totalW;
  let picked = weighted[weighted.length - 1].entry;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) {
      picked = item.entry;
      break;
    }
  }

  const effSeasonG = getEffectiveInjurySeasonGames(p);
  const durScale = effSeasonG / 143;
  let rawDays = 10;
  if (isOffseason && Array.isArray(picked.offRatioRange)) {
    const [lo, hi] = picked.offRatioRange;
    rawDays = Math.round(effSeasonG * (lo + Math.random() * (hi - lo)));
  } else if (!isOffseason && Array.isArray(picked.seasonRatioRange)) {
    const [lo, hi] = picked.seasonRatioRange;
    rawDays = Math.round(effSeasonG * (lo + Math.random() * (hi - lo)));
  } else if (isOffseason && typeof picked.offMinGames === "number" && typeof picked.offMaxGames === "number") {
    rawDays = picked.offMinGames + Math.floor(Math.random() * (picked.offMaxGames - picked.offMinGames + 1));
    rawDays = Math.max(10, Math.round(rawDays * durScale));
  } else {
    const lo = picked.minGames || 5;
    const hi = picked.maxGames || lo;
    rawDays = lo + Math.floor(Math.random() * (hi - lo + 1));
    const minFloor = sevKey === "LIGHT" ? 1 : (sevKey === "MODERATE" ? Math.max(4, Math.round(7 * durScale)) : Math.max(10, Math.round(15 * durScale)));
    rawDays = Math.max(minFloor, Math.round(rawDays * durScale));
  }
  return { entry: picked, days: Math.max(1, rawDays) };
}

function applyInjuryStatEffects(p, entry, hitSevereSequela = false) {
  if (!p || !p.stats || !entry || !entry.baseDrops) return "";
  const labels = {
    velocity: "球速", control: "制球", breaking: "変化", stamina: "スタミナ", recovery: "回復",
    contact: "ミート", power: "パワー", eye: "選球眼", speed: "走力", defense: "守備", arm: "肩力"
  };
  const totals = {};
  const rollRange = (range) => {
    const lo = range[0], hi = range[1];
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  };
  for (const [k, range] of Object.entries(entry.baseDrops)) {
    const d = rollRange(range);
    if (d > 0) totals[k] = (totals[k] || 0) + d;
  }
  if (hitSevereSequela && entry.severeExtraDrops) {
    for (const [k, range] of Object.entries(entry.severeExtraDrops)) {
      const d = rollRange(range);
      if (d > 0) totals[k] = (totals[k] || 0) + d;
    }
  }
  const parts = [];
  for (const [k, drop] of Object.entries(totals)) {
    if (typeof p.stats[k] === "number" || k in p.stats) {
      const cur = typeof p.stats[k] === "number" ? p.stats[k] : 40;
      const next = Math.max(20, cur - drop);
      const actualDrop = cur - next;
      p.stats[k] = next;
      if (actualDrop > 0) {
        parts.push(`${labels[k] || k}-${actualDrop}`);
      }
    }
  }
  if (!parts.length) return "";
  const prefix = hitSevereSequela ? "🚨深刻な後遺症: " : "後遺症: ";
  return `【${prefix}${parts.join("・")}】`;
}

// ============================================================================
// Ver 5.00 時代エンジン（6時代プリセット定義）
// ============================================================================
const ERA_PRESETS = {
  MODERN_2026: {
    id: "MODERN_2026",
    useHistoricalRules: false,
    startYear: 2027,
    label: "現代NPB（2026年〜・標準）",
    shortLabel: "2026現代",
    description: "現代NPB基準（143試合・標準ボール・現行年俸相場・6人ローテ）。Ver 4.18以前と完全互換の標準モード。",
    dynamicHistory: false,
    useHistoricalSalary: false,
    useHistoricalGames: false,
    ballEnvBias: 0.00,
    soMult: 1.00,
    sbMult: 1.00,
    velDisplayOffset: 0,
    spWorkloadMult: 1.00
  },
  CLASSIC_1958: {
    id: "CLASSIC_1958",
    useHistoricalRules: true,
    startYear: 1958,
    label: "昭和黎明期（1958年〜・鉄腕と長嶋元年）",
    shortLabel: "1958昭和黎明",
    description: "130試合制・投高打低・超完投文化（先発負荷1.45倍）・三振少/盗塁多・球速表示-6km/h・昭和年俸相場。",
    dynamicHistory: true,
    useHistoricalSalary: true,
    useHistoricalGames: true,
    ballEnvBias: -0.09,
    soMult: 0.72,
    sbMult: 1.35,
    velDisplayOffset: -6,
    spWorkloadMult: 1.45
  },
  HISTORIC_1985: {
    id: "HISTORIC_1985",
    useHistoricalRules: true,
    startYear: 1985,
    label: "昭和後期〜平成実史通過（1985年〜・打高から統一球へ）",
    shortLabel: "1985実史通過",
    description: "1985年打高からラビット球・統一球へ西暦とともに環境が実史推移。試合数130→135→140→144試合、年俸相場も急上昇。",
    dynamicHistory: true,
    useHistoricalSalary: true,
    useHistoricalGames: true,
    ballEnvBias: 0.03,
    soMult: 0.82,
    sbMult: 1.20,
    velDisplayOffset: -4,
    spWorkloadMult: 1.22
  },
  RABBIT_2000: {
    id: "RABBIT_2000",
    useHistoricalRules: true,
    startYear: 2000,
    label: "ラビットボール時代（2000年〜・空前の打高投低）",
    shortLabel: "2000ラビット",
    description: "135→140試合制・反発係数+0.06の超打高環境から2011年統一球へ突入。球速表示-2km/h・年俸は現代の約0.72倍から推移。",
    dynamicHistory: true,
    useHistoricalSalary: true,
    useHistoricalGames: true,
    ballEnvBias: 0.06,
    soMult: 0.92,
    sbMult: 0.95,
    velDisplayOffset: -2,
    spWorkloadMult: 1.08
  },
  DEADBALL_2011: {
    id: "DEADBALL_2011",
    useHistoricalRules: true,
    startYear: 2011,
    label: "統一球デッドボール時代（2011年〜・極限の投高打低）",
    shortLabel: "2011統一球",
    description: "144→143試合制・反発係数-0.07の極限投高環境から現代NPBへ推移。球速表示-1km/h・年俸は現代の約0.78倍から推移。",
    dynamicHistory: true,
    useHistoricalSalary: true,
    useHistoricalGames: true,
    ballEnvBias: -0.07,
    soMult: 0.96,
    sbMult: 1.05,
    velDisplayOffset: -1,
    spWorkloadMult: 1.02
  },
  FUTURE_2040: {
    id: "FUTURE_2040",
    useHistoricalRules: false,
    startYear: 2040,
    label: "近未来ベースボール（2040年〜・高速化＆分業極致）",
    shortLabel: "2040近未来",
    description: "143試合制・球速表示+2km/h・三振増/先発短イニング分業（負荷0.86倍）・年俸相場1.50倍のハイインフレ時代。",
    dynamicHistory: false,
    useHistoricalSalary: true,
    useHistoricalGames: false,
    ballEnvBias: -0.01,
    soMult: 1.12,
    sbMult: 1.10,
    velDisplayOffset: 2,
    spWorkloadMult: 0.86
  }
};

// ============================================================================
// Ver 5.00 Phase 2: NPB 12球団 時代別球団名テーブル（西暦連動）
// ============================================================================
const ERA_TEAM_NAME_HISTORY = {
  YG: [ { maxYear: 9999, name: "巨人" } ],
  T:  [ { maxYear: 1960, name: "大阪" }, { maxYear: 9999, name: "阪神" } ],
  DB: [ { maxYear: 1977, name: "大洋" }, { maxYear: 1992, name: "横浜大洋" }, { maxYear: 2011, name: "横浜" }, { maxYear: 9999, name: "DeNA" } ],
  C:  [ { maxYear: 9999, name: "広島" } ],
  S:  [ { maxYear: 1964, name: "国鉄" }, { maxYear: 1968, name: "サンケイ" }, { maxYear: 1969, name: "アトムズ" }, { maxYear: 9999, name: "ヤクルト" } ],
  D:  [ { maxYear: 9999, name: "中日" } ],
  B:  [ { maxYear: 1988, name: "阪急" }, { maxYear: 9999, name: "オリックス" } ],
  M:  [ { maxYear: 1963, name: "大毎" }, { maxYear: 1968, name: "東京" }, { maxYear: 9999, name: "ロッテ" } ],
  H:  [ { maxYear: 1988, name: "南海" }, { maxYear: 2004, name: "ダイエー" }, { maxYear: 9999, name: "ソフトバンク" } ],
  E:  [ { maxYear: 2004, name: "近鉄" }, { maxYear: 9999, name: "楽天" } ],
  L:  [ { maxYear: 1972, name: "西鉄" }, { maxYear: 1976, name: "太平洋" }, { maxYear: 1978, name: "クラウン" }, { maxYear: 9999, name: "西武" } ],
  F:  [ { maxYear: 1972, name: "東映" }, { maxYear: 1973, name: "日拓" }, { maxYear: 9999, name: "日本ハム" } ]
};

// ============================================================================
// Ver 5.00: 球界重大ニュース（歴史的転換点モーダル定義）
// ============================================================================
const ERA_LEAGUE_MILESTONE_EVENTS = {
  1965: {
    title: "📜 【球界重大ニュース】1965年 ドラフト会議制度の導入",
    body: "契約金高騰と戦力均衡の是正を目的に、日本プロ野球史上初となる「新人選手選択会議（ドラフト会議）」が導入されました。\n\n【制度変更】\n・自由競争による入団からドラフト指名制へ移行\n・球界の勢力図と新人獲得の常識が大きく塗り替わります。"
  },
  1974: {
    title: "🔥 【球界重大ニュース】1974年 セーブ記録の公式導入",
    body: "試合終盤を守り抜くリリーフ投手の価値を正当に評価するため、日本プロ野球で「セーブ」記録が公式導入されました。\n\n【制度変更】\n・救援投手のタイトル（最優秀救援投手）と査定評価が本格化\n・先発完投一辺倒から「抑えの切り札」が脚光を浴びる時代が始まります。"
  },
  1975: {
    title: "💥 【球界重大ニュース】1975年 パ・リーグ指名打者（DH）制導入",
    body: "攻撃野球の魅力を高め観客動員を伸ばすため、パシフィック・リーグで「指名打者（DH）制」が導入されました。\n\n【制度変更】\n・パ・リーグでは投手に代わって打撃専任のDHが出場\n・強打者・ベテラン野手の活躍の場が広がり、セ・パの野球スタイルが明確に分かれます。"
  },
  1982: {
    title: "🇰🇷 【球界重大ニュース】1982年 韓国プロ野球（KBO）開幕",
    body: "隣国・韓国でプロ野球リーグ「KBO」が6球団で華々しく開幕しました。\n\n【制度変更】\n・アジア球界に新たなプロリーグが誕生\n・将来的な海外挑戦・移籍先の選択肢としてKBOが歴史に刻まれます。"
  },
  1989: {
    title: "🏟️ 【球界重大ニュース】1989年 平成幕開け・名門球団の身売り再編",
    body: "元号が「平成」へと変わる節目の年、パ・リーグの名門2球団が相次いで身売りし、球団名が一新されました。\n\n【球団名変更】\n・阪急ブレーブス → オリックス・ブレーブス\n・南海ホークス → 福岡ダイエーホークス\n昭和の象徴だった鉄道系球団の時代が大きな転換点を迎えています。"
  },
  1990: {
    title: "🇹🇼 【球界重大ニュース】1990年 台湾プロ野球（CPBL）開幕",
    body: "台湾でプロ野球リーグ「中華職棒（CPBL）」が4球団で開幕しました。\n\n【制度変更】\n・アジア球界の裾野がさらに拡大\n・将来的な海外移籍・再起の舞台としてCPBLが加わります。"
  },
  1993: {
    title: "📋 【球界重大ニュース】1993年 フリーエージェント（FA）制度導入",
    body: "選手に球団選択の権利を認める「フリーエージェント（FA）制度」がついに日本プロ野球へ導入されました。\n\n【制度変更】\n・一定の1軍登録日数を満たした選手は国内外の球団と自由交渉が可能に\n・ドラフト会議でも「逆指名制度」が導入され、年俸高騰と移籍市場の活性化が一気に加速します。"
  },
  1998: {
    title: "🗽 【球界重大ニュース】1998年 ポスティングシステム導入",
    body: "日米野球協定の改定により、FA権取得前でも球団の容認があればメジャーリーグへ挑戦できる「ポスティングシステム」が創設されました。\n\n【制度変更】\n・NPB所属選手によるポスティングでのMLB挑戦・直訴が解禁\n・日本のトップ選手が全盛期のうちに海を渡る新時代が幕を開けます。"
  },
  2004: {
    title: "⚡ 【球界重大ニュース】2004年 球界再編騒動・史上初のストライキ",
    body: "大阪近鉄バファローズとオリックス・ブルーウェーブの合併発表に端を発し、1リーグ制移行への反対からプロ野球史上初のストライキが決行されました。\n\n【影響と変更】\n・今季はストライキの影響により短縮日程（138試合制）で実施\n・選手会とファンの強い声を受け、2リーグ12球団制の維持と新規参入への道が開かれました。"
  },
  2005: {
    title: "🌟 【球界重大ニュース】2005年 球界大改革元年（楽天参入・交流戦・育成制度）",
    body: "球界再編の激動を経て、日本プロ野球は50年ぶりの新規参入球団と数々の新制度を迎えました。\n\n【主な変革】\n・東北楽天ゴールデンイーグルス新規参入（近鉄消滅）／福岡ソフトバンクホークス誕生\n・セ・パ交流戦の創設、ホールド記録の公式化\n・育成選手制度（3桁背番号）と国内独立リーグの創設"
  },
  2006: {
    title: "🌏 【球界重大ニュース】2006年 第1回WBC（ワールド・ベースボール・クラシック）開催",
    body: "MLB機構と選手会が主導する真の野球世界一決定戦「第1回WBC」が初開催されました。\n\n【影響】\n・侍ジャパンとして世界と戦う国際大会が本格始動\n・世界のスカウトがNPB選手を直接視察する大きな舞台となります。"
  },
  2007: {
    title: "🏆 【球界重大ニュース】2007年 クライマックスシリーズ（CS）導入",
    body: "セ・パ両リーグの上位3球団が日本シリーズ進出を懸けて戦うポストシーズン制度「クライマックスシリーズ（CS）」が導入されました。\n\n【制度変更】\n・Aクラス（3位以内）入りが日本一への挑戦権に直結\n・終盤の順位争いと短期決戦のドラマが毎年の見どころとなります。"
  },
  2015: {
    title: "🌐 【球界重大ニュース】2015年 WBSCプレミア12 初開催",
    body: "世界野球ソフトボール連盟（WBSC）ランキング上位12の国と地域が激突する国際大会「プレミア12」が初開催されました。\n\n【影響】\n・WBCと並ぶ主要国際大会として、日本代表選出の機会がさらに拡大します。"
  },
  2020: {
    title: "😷 【球界重大ニュース】2020年 新型コロナウイルス感染拡大・120試合短縮シーズン",
    body: "世界的な新型コロナウイルス感染拡大の影響を受け、プロ野球の開幕は6月へと大幅に延期され、無観客試合からスタートする異例のシーズンとなりました。\n\n【影響と変更】\n・レギュラーシーズンは120試合制に短縮（セ・パ交流戦も中止）\n・過密日程の中でのコンディショニングが問われます。"
  },
  2024: {
    title: "🌱 【球界重大ニュース】2024年 NPBファーム新規2球団参入",
    body: "ウエスタン・リーグに「くふうハヤテベンチャーズ静岡」、イースタン・リーグに「オイシックス新潟アルビレックスBC」が新規参入しました。\n\n【制度変更】\n・NPB2軍リーグが14球団体制へ拡大\n・戦力外からの再起や若手のアピールの場として、ファーム新規参入球団での挑戦が可能になります。"
  }
};


// ============================================================================
// Ver 5.00 Phase 3: NPB 12球団 時代別本拠地球場＆HRパークファクター変遷
// ============================================================================
const ERA_BALLPARK_HISTORY = {
  YG: [ { maxYear: 1987, name: "後楽園球場", pfHR: 1.24 }, { maxYear: 9999, name: "東京ドーム", pfHR: 1.20 } ],
  T:  [ { maxYear: 1991, name: "甲子園球場（ラッキーゾーン有）", pfHR: 1.02 }, { maxYear: 9999, name: "甲子園球場", pfHR: 0.75 } ],
  DB: [ { maxYear: 1977, name: "川崎球場", pfHR: 1.18 }, { maxYear: 9999, name: "横浜スタジアム", pfHR: 1.28 } ],
  C:  [ { maxYear: 2008, name: "広島市民球場", pfHR: 1.25 }, { maxYear: 9999, name: "マツダスタジアム", pfHR: 0.90 } ],
  S:  [ { maxYear: 1963, name: "後楽園球場", pfHR: 1.24 }, { maxYear: 9999, name: "神宮球場", pfHR: 1.38 } ],
  D:  [ { maxYear: 1996, name: "ナゴヤ球場", pfHR: 1.12 }, { maxYear: 9999, name: "バンテリンドーム ナゴヤ", pfHR: 0.70 } ],
  B:  [ { maxYear: 1990, name: "阪急西宮球場", pfHR: 1.12 }, { maxYear: 2004, name: "グリーンスタジアム神戸", pfHR: 0.95 }, { maxYear: 9999, name: "京セラドーム大阪", pfHR: 0.88 } ],
  M:  [ { maxYear: 1972, name: "東京スタジアム", pfHR: 1.14 }, { maxYear: 1991, name: "川崎球場", pfHR: 1.16 }, { maxYear: 9999, name: "ZOZOマリンスタジアム", pfHR: 0.90 } ],
  H:  [ { maxYear: 1988, name: "大阪球場", pfHR: 1.15 }, { maxYear: 1992, name: "平和台球場", pfHR: 1.10 }, { maxYear: 9999, name: "みずほPayPayドーム", pfHR: 1.06 } ],
  E:  [ { maxYear: 1996, name: "藤井寺球場", pfHR: 1.22 }, { maxYear: 2004, name: "大阪ドーム", pfHR: 0.96 }, { maxYear: 9999, name: "楽天モバイルパーク宮城", pfHR: 0.95 } ],
  L:  [ { maxYear: 1978, name: "平和台球場", pfHR: 1.08 }, { maxYear: 1998, name: "西武ライオンズ球場", pfHR: 1.12 }, { maxYear: 9999, name: "ベルーナドーム", pfHR: 1.00 } ],
  F:  [ { maxYear: 1987, name: "後楽園球場", pfHR: 1.22 }, { maxYear: 2003, name: "東京ドーム", pfHR: 1.20 }, { maxYear: 2022, name: "札幌ドーム", pfHR: 0.82 }, { maxYear: 9999, name: "エスコンフィールドHOKKAIDO", pfHR: 1.15 } ]
};

// ============================================================================
// Ver 5.00 Phase 4: NPB 時代別球団ダイナスティ（黄金期）テーブル
// ============================================================================
const ERA_TEAM_DYNASTY_WINDOWS = [
  { teamKey: "L",  minYear: 1958, maxYear: 1958, shift: 1.5, label: "西鉄黄金期" },
  { teamKey: "H",  minYear: 1959, maxYear: 1966, shift: 1.5, label: "南海黄金期" },
  { teamKey: "YG", minYear: 1965, maxYear: 1973, shift: 2.0, label: "V9巨人" },
  { teamKey: "B",  minYear: 1967, maxYear: 1978, shift: 1.8, label: "阪急黄金期" },
  { teamKey: "C",  minYear: 1975, maxYear: 1986, shift: 1.5, label: "赤ヘル黄金期" },
  { teamKey: "E",  minYear: 1979, maxYear: 1989, shift: 1.0, label: "いてまえ近鉄" },
  { teamKey: "L",  minYear: 1982, maxYear: 1994, shift: 2.0, label: "西武黄金期" },
  { teamKey: "T",  minYear: 1985, maxYear: 1985, shift: 1.5, label: "猛虎打線" },
  { teamKey: "YG", minYear: 1987, maxYear: 1990, shift: 1.0, label: "藤田巨人" },
  { teamKey: "S",  minYear: 1992, maxYear: 2001, shift: 1.5, label: "IDヤクルト黄金期" },
  { teamKey: "B",  minYear: 1995, maxYear: 1996, shift: 1.2, label: "仰木オリックス" },
  { teamKey: "H",  minYear: 1999, maxYear: 2003, shift: 1.2, label: "ダイエー打線黄金期" },
  { teamKey: "D",  minYear: 2004, maxYear: 2011, shift: 1.5, label: "落合中日黄金期" },
  { teamKey: "F",  minYear: 2006, maxYear: 2016, shift: 1.2, label: "日本ハム黄金期" },
  { teamKey: "H",  minYear: 2011, maxYear: 2020, shift: 1.8, label: "ソフトバンク常勝軍団" },
  { teamKey: "YG", minYear: 2012, maxYear: 2014, shift: 1.0, label: "原巨人3連覇" },
  { teamKey: "C",  minYear: 2016, maxYear: 2018, shift: 1.5, label: "広島3連覇" },
  { teamKey: "B",  minYear: 2021, maxYear: 2023, shift: 1.5, label: "オリックス3連覇" }
];
// ============================================================================
// Ver 5.10: 実在選手モデル「なりきりIF」＆史実ゴーストデータ（全13モデル）
// ============================================================================
const REAL_PLAYER_MODELS = [
  {
    id: "ichiro",
    aliasName: "鈴木 一朗太",
    modelLabel: "イチロー型",
    icon: "⚡",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1992,
    startAge: 18,
    teamKey: "B",
    posKey: "OF",
    isPitcher: false,
    isTwoWay: false,
    throws: "R",
    bats: "L",
    draftRank: 4,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 51,
    initSalary: 430,
    signBonus: 4000,
    growthCurve: "early",
    injuryResilience: "S",
    typeLabel: "安打製造機・レーザービーム",
    tagline: "1992年ドラフト4位から日米通算4,367安打・MLB262安打へ挑む安打の求道者。",
    stats: { contact: 58, power: 36, eye: 50, speed: 68, arm: 66, defense: 60 },
    potentials: { contact: 99, power: 72, eye: 90, speed: 98, arm: 99, defense: 96 },
    ghostCareer: { h: 4367, hr: 235, sb: 708, avg: 0.322, label: "日米通算4,367安打 / 708盗塁" },
    ghostByAge: {
      18: { h: 24, hr: 0, sb: 3, avg: 0.253 },
      19: { h: 12, hr: 1, sb: 3, avg: 0.188 },
      20: { h: 210, hr: 13, sb: 29, avg: 0.385 },
      21: { h: 179, hr: 25, sb: 49, avg: 0.342 },
      22: { h: 193, hr: 16, sb: 35, avg: 0.356 },
      23: { h: 185, hr: 17, sb: 39, avg: 0.345 },
      24: { h: 181, hr: 13, sb: 11, avg: 0.358 },
      25: { h: 141, hr: 21, sb: 12, avg: 0.343 },
      26: { h: 153, hr: 12, sb: 21, avg: 0.387 },
      27: { h: 242, hr: 8, sb: 56, avg: 0.350 },
      28: { h: 208, hr: 8, sb: 31, avg: 0.321 },
      29: { h: 212, hr: 13, sb: 34, avg: 0.312 },
      30: { h: 262, hr: 8, sb: 36, avg: 0.372 },
      31: { h: 206, hr: 15, sb: 33, avg: 0.303 },
      32: { h: 224, hr: 9, sb: 45, avg: 0.322 },
      33: { h: 238, hr: 6, sb: 37, avg: 0.351 },
      34: { h: 213, hr: 6, sb: 43, avg: 0.310 },
      35: { h: 225, hr: 11, sb: 26, avg: 0.352 },
      36: { h: 214, hr: 6, sb: 42, avg: 0.315 },
      37: { h: 184, hr: 5, sb: 40, avg: 0.272 },
      38: { h: 178, hr: 9, sb: 29, avg: 0.283 },
      39: { h: 136, hr: 7, sb: 20, avg: 0.262 },
      40: { h: 102, hr: 1, sb: 15, avg: 0.284 },
      41: { h: 91, hr: 1, sb: 11, avg: 0.229 },
      42: { h: 95, hr: 1, sb: 10, avg: 0.291 },
      43: { h: 50, hr: 3, sb: 1, avg: 0.255 },
      44: { h: 9, hr: 0, sb: 0, avg: 0.205 },
      45: { h: 0, hr: 0, sb: 0, avg: 0.000 }
    },
    milestones: [
      { id: "ich_210", label: "シーズン210安打超え", bonus: 30000, check: (p, s1) => (s1.h || 0) >= 210 },
      { id: "ich_385", label: "シーズン打率.380以上（規定）", bonus: 35000, check: (p, s1) => (s1.ab || 0) >= 350 && ((s1.h || 0) / Math.max(1, s1.ab)) >= 0.380 },
      { id: "ich_3000", label: "通算3,000安打突破", bonus: 40000, check: (p) => ((p.career1 && p.career1.h) || 0) >= 3000 }
    ]
  },
  {
    id: "ohtani",
    aliasName: "大泉 翔馬",
    modelLabel: "大谷翔平型",
    icon: "🦄",
    eraId: "HISTORIC_1985",
    startCalendarYear: 2013,
    startAge: 18,
    teamKey: "F",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: true,
    throws: "R",
    bats: "L",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 11,
    initSalary: 1500,
    signBonus: 10000,
    growthCurve: "early",
    injuryResilience: "B",
    typeLabel: "異次元二刀流ユニコーン",
    tagline: "2013年ドラフト1位・二刀流で日米の常識を破壊し、50-50＆満票MVP級の伝説へ。",
    stats: { velocity: 68, control: 42, stamina: 54, breaking: 58, recovery: 56, defense: 58 },
    batStats: { contact: 50, power: 62, eye: 48, speed: 60, arm: 68, defense: 48 },
    potentials: { velocity: 99, control: 84, stamina: 90, breaking: 96, recovery: 88, defense: 80 },
    batPotentials: { contact: 92, power: 99, eye: 94, speed: 94, arm: 96, defense: 78 },
    ghostCareer: { w: 80, so: 1232, hr: 273, era: 2.82, label: "日米80勝＆273本塁打超・二刀流MVP" },
    ghostByAge: {
      18: { w: 3, era: 4.23, so: 46, hr: 3, h: 45 },
      19: { w: 11, era: 2.61, so: 179, hr: 10, h: 58 },
      20: { w: 15, era: 2.24, so: 196, hr: 5, h: 22 },
      21: { w: 10, era: 1.86, so: 174, hr: 22, h: 104 },
      22: { w: 3, era: 3.20, so: 29, hr: 8, h: 67 },
      23: { w: 4, era: 3.31, so: 63, hr: 22, h: 93 },
      24: { w: 0, era: 0.00, so: 0, hr: 18, h: 110 },
      25: { w: 0, era: 37.8, so: 3, hr: 7, h: 29 },
      26: { w: 9, era: 3.18, so: 156, hr: 46, h: 138 },
      27: { w: 15, era: 2.33, so: 219, hr: 34, h: 160 },
      28: { w: 10, era: 3.14, so: 167, hr: 44, h: 151 },
      29: { w: 0, era: 0.00, so: 0, hr: 54, h: 197 },
      30: { w: 5, era: 2.80, so: 80, hr: 48, h: 175 }
    },
    milestones: [
      { id: "oht_10w10hr", label: "同一シーズン2桁勝利＆2桁本塁打", bonus: 30000, check: (p, s1) => (s1.w || 0) >= 10 && ((p.twoWayBatCurrent1 && p.twoWayBatCurrent1.hr) || s1.hr || 0) >= 10 },
      { id: "oht_45hr", label: "シーズン45本塁打突破", bonus: 35000, check: (p, s1) => ((p.twoWayBatCurrent1 && p.twoWayBatCurrent1.hr) || s1.hr || 0) >= 45 },
      { id: "oht_100w", label: "通算100勝達成", bonus: 35000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 100 }
    ]
  },
  {
    id: "matsui",
    aliasName: "松原 秀剛",
    modelLabel: "松井秀喜型",
    icon: "🦖",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1993,
    startAge: 18,
    teamKey: "YG",
    posKey: "OF",
    isPitcher: false,
    isTwoWay: false,
    throws: "R",
    bats: "L",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 55,
    initSalary: 720,
    signBonus: 12000,
    growthCurve: "early",
    injuryResilience: "A",
    typeLabel: "鉄人スラッガー・ゴジラ",
    tagline: "1993年ドラフト1位。NPB50本塁打からヤンキースの主軸＆WS MVPへ駆け上がる。",
    stats: { contact: 50, power: 64, eye: 52, speed: 46, arm: 54, defense: 48 },
    potentials: { contact: 90, power: 98, eye: 95, speed: 68, arm: 76, defense: 74 },
    ghostCareer: { h: 2643, hr: 507, sb: 59, avg: 0.293, label: "日米通算507本塁打 / 2,643安打" },
    ghostByAge: {
      18: { h: 41, hr: 11, sb: 1, avg: 0.223 },
      19: { h: 123, hr: 20, sb: 6, avg: 0.294 },
      20: { h: 142, hr: 22, sb: 9, avg: 0.283 },
      21: { h: 153, hr: 38, sb: 7, avg: 0.314 },
      22: { h: 144, hr: 37, sb: 9, avg: 0.298 },
      23: { h: 142, hr: 34, sb: 3, avg: 0.292 },
      24: { h: 143, hr: 42, sb: 0, avg: 0.304 },
      25: { h: 150, hr: 42, sb: 5, avg: 0.316 },
      26: { h: 160, hr: 36, sb: 3, avg: 0.333 },
      27: { h: 167, hr: 50, sb: 3, avg: 0.334 },
      28: { h: 179, hr: 16, sb: 2, avg: 0.287 },
      29: { h: 174, hr: 31, sb: 3, avg: 0.298 },
      30: { h: 192, hr: 23, sb: 2, avg: 0.305 },
      31: { h: 52, hr: 8, sb: 1, avg: 0.302 },
      32: { h: 156, hr: 25, sb: 4, avg: 0.285 },
      33: { h: 99, hr: 9, sb: 0, avg: 0.294 },
      34: { h: 125, hr: 28, sb: 0, avg: 0.274 },
      35: { h: 132, hr: 21, sb: 0, avg: 0.274 }
    },
    milestones: [
      { id: "mat_50hr", label: "シーズン50本塁打達成", bonus: 35000, check: (p, s1) => (s1.hr || 0) >= 50 },
      { id: "mat_500hr", label: "通算500本塁打達成", bonus: 40000, check: (p) => ((p.career1 && p.career1.hr) || 0) >= 500 },
      { id: "mat_ws", label: "MLBワールドシリーズ制覇", bonus: 35000, check: (p) => (p.wsChampions || 0) >= 1 }
    ]
  },
  {
    id: "darvish",
    aliasName: "有馬 達也",
    modelLabel: "ダルビッシュ有型",
    icon: "🔥",
    eraId: "HISTORIC_1985",
    startCalendarYear: 2005,
    startAge: 18,
    teamKey: "F",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 11,
    initSalary: 1500,
    signBonus: 10000,
    growthCurve: "early",
    injuryResilience: "B",
    typeLabel: "七色の変化球・本格派エース",
    tagline: "2005年ドラフト1位。NPB5年連続防御率1点台から日米通算200勝＆3,000奪三振へ。",
    stats: { velocity: 62, control: 46, stamina: 58, breaking: 64, recovery: 60, defense: 56 },
    potentials: { velocity: 95, control: 88, stamina: 95, breaking: 99, recovery: 88, defense: 82 },
    ghostCareer: { w: 203, so: 3257, era: 2.90, label: "日米通算203勝 / 3,257奪三振" },
    ghostByAge: {
      18: { w: 5, era: 3.53, so: 52 },
      19: { w: 12, era: 2.89, so: 115 },
      20: { w: 15, era: 1.82, so: 210 },
      21: { w: 16, era: 1.88, so: 208 },
      22: { w: 15, era: 1.73, so: 167 },
      23: { w: 12, era: 1.78, so: 222 },
      24: { w: 18, era: 1.44, so: 276 },
      25: { w: 16, era: 3.90, so: 221 },
      26: { w: 13, era: 2.83, so: 277 },
      27: { w: 10, era: 3.06, so: 182 },
      29: { w: 7, era: 3.41, so: 132 },
      30: { w: 10, era: 3.86, so: 209 },
      32: { w: 6, era: 3.98, so: 229 },
      33: { w: 8, era: 2.01, so: 93 },
      34: { w: 8, era: 4.22, so: 199 },
      35: { w: 16, era: 3.10, so: 197 },
      36: { w: 8, era: 4.56, so: 141 }
    },
    milestones: [
      { id: "dar_era1", label: "規定投球回で防御率1点台", bonus: 30000, check: (p, s1) => (s1.ipOuts || 0) >= 420 && ((s1.er || 0) * 27 / Math.max(1, s1.ipOuts)) < 2.00 },
      { id: "dar_250so", label: "シーズン250奪三振突破", bonus: 30000, check: (p, s1) => (s1.so || 0) >= 250 },
      { id: "dar_200w", label: "通算200勝達成", bonus: 40000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 200 }
    ]
  },
  {
    id: "oh",
    aliasName: "大野 貞次",
    modelLabel: "王貞治型",
    icon: "👑",
    eraId: "CLASSIC_1958",
    startCalendarYear: 1959,
    startAge: 18,
    teamKey: "YG",
    posKey: "1B",
    isPitcher: false,
    isTwoWay: false,
    throws: "L",
    bats: "L",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 1,
    initSalary: 144,
    signBonus: 1800,
    growthCurve: "normal",
    injuryResilience: "S",
    typeLabel: "世界のホームラン王・一本足",
    tagline: "1959年昭和の投高時代から開幕。シーズン55本・世界記録868本塁打の頂へ。",
    stats: { contact: 42, power: 60, eye: 58, speed: 42, arm: 56, defense: 54 },
    potentials: { contact: 94, power: 99, eye: 99, speed: 62, arm: 78, defense: 88 },
    ghostCareer: { h: 2786, hr: 868, sb: 84, avg: 0.301, label: "通算868本塁打 / 2,786安打" },
    ghostByAge: {
      18: { h: 31, hr: 7, sb: 3, avg: 0.161 },
      19: { h: 115, hr: 17, sb: 5, avg: 0.270 },
      20: { h: 100, hr: 13, sb: 10, avg: 0.253 },
      21: { h: 135, hr: 38, sb: 6, avg: 0.272 },
      22: { h: 146, hr: 40, sb: 9, avg: 0.305 },
      23: { h: 151, hr: 55, sb: 6, avg: 0.320 },
      24: { h: 138, hr: 42, sb: 2, avg: 0.322 },
      25: { h: 123, hr: 48, sb: 9, avg: 0.311 },
      26: { h: 139, hr: 47, sb: 3, avg: 0.326 },
      27: { h: 144, hr: 49, sb: 5, avg: 0.326 },
      28: { h: 156, hr: 44, sb: 5, avg: 0.345 },
      29: { h: 138, hr: 47, sb: 1, avg: 0.325 },
      30: { h: 120, hr: 39, sb: 8, avg: 0.276 },
      31: { h: 135, hr: 48, sb: 2, avg: 0.296 },
      32: { h: 152, hr: 51, sb: 2, avg: 0.355 },
      33: { h: 128, hr: 49, sb: 1, avg: 0.332 },
      34: { h: 112, hr: 33, sb: 1, avg: 0.285 },
      35: { h: 130, hr: 49, sb: 3, avg: 0.325 },
      36: { h: 140, hr: 50, sb: 1, avg: 0.324 },
      37: { h: 132, hr: 39, sb: 1, avg: 0.300 },
      38: { h: 116, hr: 33, sb: 1, avg: 0.285 },
      39: { h: 105, hr: 30, sb: 0, avg: 0.236 }
    },
    milestones: [
      { id: "oh_55hr", label: "シーズン55本塁打達成", bonus: 35000, check: (p, s1) => (s1.hr || 0) >= 55 },
      { id: "oh_triple", label: "三冠王（打率.320・40本・100打点）", bonus: 35000, check: (p, s1) => (s1.ab || 0) >= 350 && ((s1.h || 0) / Math.max(1, s1.ab)) >= 0.320 && (s1.hr || 0) >= 40 && (s1.rbi || 0) >= 100 },
      { id: "oh_756hr", label: "通算756本塁打（世界記録）", bonus: 45000, check: (p) => ((p.career1 && p.career1.hr) || 0) >= 756 }
    ]
  },
  {
    id: "ochiai",
    aliasName: "落合 博之",
    modelLabel: "落合博満型",
    icon: "🎯",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1979,
    startAge: 25,
    teamKey: "M",
    posKey: "3B",
    isPitcher: false,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 3,
    isIkusei: false,
    backgroundHistory: "社会人",
    uniformNumber: 6,
    initSalary: 360,
    signBonus: 2400,
    growthCurve: "late",
    injuryResilience: "A",
    typeLabel: "孤高の三冠王・オレ流打法",
    tagline: "25歳社会人ドラ3からの遅咲き覚醒。史上初の三冠王3度＆両リーグ本塁打王へ。",
    stats: { contact: 58, power: 58, eye: 64, speed: 38, arm: 52, defense: 48 },
    potentials: { contact: 98, power: 98, eye: 99, speed: 56, arm: 72, defense: 74 },
    ghostCareer: { h: 2371, hr: 510, sb: 65, avg: 0.311, label: "通算510本塁打 / 打率.311 / 三冠王3度" },
    ghostByAge: {
      25: { h: 15, hr: 2, sb: 1, avg: 0.234 },
      26: { h: 79, hr: 15, sb: 2, avg: 0.283 },
      27: { h: 138, hr: 33, sb: 6, avg: 0.326 },
      28: { h: 150, hr: 32, sb: 8, avg: 0.325 },
      29: { h: 142, hr: 25, sb: 6, avg: 0.332 },
      30: { h: 143, hr: 33, sb: 8, avg: 0.314 },
      31: { h: 169, hr: 52, sb: 5, avg: 0.367 },
      32: { h: 150, hr: 50, sb: 5, avg: 0.360 },
      33: { h: 143, hr: 28, sb: 1, avg: 0.331 },
      34: { h: 132, hr: 32, sb: 3, avg: 0.293 },
      35: { h: 153, hr: 40, sb: 4, avg: 0.321 },
      36: { h: 133, hr: 34, sb: 3, avg: 0.290 },
      37: { h: 127, hr: 37, sb: 4, avg: 0.340 },
      38: { h: 112, hr: 22, sb: 2, avg: 0.292 },
      39: { h: 113, hr: 17, sb: 1, avg: 0.285 },
      40: { h: 125, hr: 15, sb: 0, avg: 0.280 },
      41: { h: 124, hr: 17, sb: 1, avg: 0.311 }
    },
    milestones: [
      { id: "och_50hr360", label: "打率.350以上＆50本塁打", bonus: 35000, check: (p, s1) => (s1.ab || 0) >= 350 && ((s1.h || 0) / Math.max(1, s1.ab)) >= 0.350 && (s1.hr || 0) >= 50 },
      { id: "och_2000h", label: "通算2,000安打達成", bonus: 30000, check: (p) => ((p.career1 && p.career1.h) || 0) >= 2000 },
      { id: "och_500hr", label: "通算500本塁打達成", bonus: 40000, check: (p) => ((p.career1 && p.career1.hr) || 0) >= 500 }
    ]
  },
  {
    id: "nomo",
    aliasName: "野村 英男",
    modelLabel: "野茂英雄型",
    icon: "🌪️",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1990,
    startAge: 21,
    teamKey: "E",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "社会人",
    uniformNumber: 11,
    initSalary: 1200,
    signBonus: 12000,
    growthCurve: "early",
    injuryResilience: "A",
    typeLabel: "トルネード剛腕・パイオニア",
    tagline: "1990年8球団競合ドラ1。奪三振の嵐を巻き起こし、海を渡ってMLBの扉をこじ開ける。",
    stats: { velocity: 68, control: 42, stamina: 70, breaking: 68, recovery: 70, defense: 52 },
    potentials: { velocity: 94, control: 74, stamina: 97, breaking: 98, recovery: 94, defense: 72 },
    ghostCareer: { w: 201, so: 3122, era: 3.74, label: "日米通算201勝 / 3,122奪三振" },
    ghostByAge: {
      21: { w: 18, era: 2.91, so: 287 },
      22: { w: 17, era: 3.05, so: 287 },
      23: { w: 18, era: 2.66, so: 228 },
      24: { w: 17, era: 3.70, so: 276 },
      25: { w: 8, era: 3.63, so: 126 },
      26: { w: 13, era: 2.54, so: 236 },
      27: { w: 16, era: 3.19, so: 234 },
      28: { w: 14, era: 4.25, so: 233 },
      29: { w: 6, era: 4.92, so: 167 },
      30: { w: 12, era: 4.54, so: 161 },
      31: { w: 8, era: 4.74, so: 181 },
      32: { w: 13, era: 4.50, so: 220 },
      33: { w: 16, era: 3.39, so: 193 },
      34: { w: 16, era: 3.09, so: 177 }
    },
    milestones: [
      { id: "nom_280so", label: "シーズン280奪三振突破", bonus: 30000, check: (p, s1) => (s1.so || 0) >= 280 },
      { id: "nom_mlb15w", label: "MLBでシーズン15勝達成", bonus: 35000, check: (p, s1) => p.leagueMode === "MLB" && (s1.w || 0) >= 15 },
      { id: "nom_200w", label: "日米通算200勝達成", bonus: 40000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 200 }
    ]
  },
  {
    id: "senga",
    aliasName: "千田 滉太",
    modelLabel: "千賀滉大型",
    icon: "👻",
    eraId: "HISTORIC_1985",
    startCalendarYear: 2011,
    startAge: 18,
    teamKey: "H",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "R",
    bats: "L",
    draftRank: "IKUSEI",
    isIkusei: true,
    backgroundHistory: "高卒",
    uniformNumber: 128,
    initSalary: 270,
    signBonus: 300,
    growthCurve: "normal",
    injuryResilience: "B",
    typeLabel: "育成下剋上・お化けフォーク",
    tagline: "2011年育成ドラフト4位（背番号128）から日本一エース、そして海外FAでMLBへ。",
    stats: { velocity: 52, control: 36, stamina: 44, breaking: 50, recovery: 50, defense: 46 },
    potentials: { velocity: 97, control: 82, stamina: 90, breaking: 99, recovery: 86, defense: 76 },
    ghostCareer: { w: 100, so: 1455, era: 2.66, label: "育成出身・日米100勝超＆MLBオールスター" },
    ghostByAge: {
      18: { w: 0, era: 0.00, so: 0 },
      19: { w: 0, era: 9.64, so: 1 },
      20: { w: 1, era: 2.40, so: 85 },
      21: { w: 1, era: 1.99, so: 28 },
      22: { w: 2, era: 0.40, so: 21 },
      23: { w: 12, era: 2.61, so: 181 },
      24: { w: 13, era: 2.64, so: 151 },
      25: { w: 13, era: 3.51, so: 163 },
      26: { w: 13, era: 2.79, so: 227 },
      27: { w: 11, era: 2.16, so: 149 },
      28: { w: 10, era: 2.66, so: 90 },
      29: { w: 11, era: 1.94, so: 156 },
      30: { w: 12, era: 2.98, so: 202 }
    },
    milestones: [
      { id: "sen_reg", label: "育成から支配下登録を勝ち取る", bonus: 25000, check: (p) => !p.isIkusei },
      { id: "sen_200so", label: "シーズン200奪三振突破", bonus: 30000, check: (p, s1) => (s1.so || 0) >= 200 },
      { id: "sen_mlb12w", label: "MLBでシーズン12勝＆防御率2点台", bonus: 40000, check: (p, s1) => p.leagueMode === "MLB" && (s1.w || 0) >= 12 && (s1.ipOuts || 0) >= 360 && ((s1.er || 0) * 27 / Math.max(1, s1.ipOuts)) < 3.00 }
    ]
  },
  {
    id: "yamada",
    aliasName: "山崎 哲平",
    modelLabel: "山田哲人型",
    icon: "💫",
    eraId: "HISTORIC_1985",
    startCalendarYear: 2011,
    startAge: 18,
    teamKey: "S",
    posKey: "2B",
    isPitcher: false,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 23,
    initSalary: 720,
    signBonus: 8000,
    growthCurve: "early",
    injuryResilience: "B",
    typeLabel: "トリプルスリー製造機",
    tagline: "2011年外れ1位から史上初のトリプルスリー3度へ。走攻守を極める最強二塁手。",
    stats: { contact: 48, power: 48, eye: 50, speed: 60, arm: 52, defense: 50 },
    potentials: { contact: 90, power: 94, eye: 94, speed: 94, arm: 78, defense: 86 },
    ghostCareer: { h: 1650, hr: 300, sb: 200, avg: 0.275, label: "トリプルスリー3度 / 通算300本塁打超" },
    ghostByAge: {
      18: { h: 0, hr: 0, sb: 0, avg: 0.000 },
      19: { h: 11, hr: 1, sb: 0, avg: 0.250 },
      20: { h: 99, hr: 3, sb: 9, avg: 0.283 },
      21: { h: 193, hr: 29, sb: 15, avg: 0.324 },
      22: { h: 183, hr: 38, sb: 34, avg: 0.329 },
      23: { h: 146, hr: 38, sb: 30, avg: 0.304 },
      24: { h: 130, hr: 24, sb: 14, avg: 0.247 },
      25: { h: 165, hr: 34, sb: 33, avg: 0.315 },
      26: { h: 141, hr: 35, sb: 33, avg: 0.271 },
      27: { h: 85, hr: 12, sb: 8, avg: 0.254 },
      28: { h: 134, hr: 34, sb: 4, avg: 0.272 },
      29: { h: 114, hr: 23, sb: 10, avg: 0.243 },
      30: { h: 87, hr: 14, sb: 4, avg: 0.231 }
    },
    milestones: [
      { id: "yam_333", label: "トリプルスリー達成（.300・30本・30盗塁）", bonus: 35000, check: (p, s1) => (s1.ab || 0) >= 350 && ((s1.h || 0) / Math.max(1, s1.ab)) >= 0.300 && (s1.hr || 0) >= 30 && (s1.sb || 0) >= 30 },
      { id: "yam_190h", label: "シーズン190安打突破", bonus: 30000, check: (p, s1) => (s1.h || 0) >= 190 },
      { id: "yam_300hr", label: "通算300本塁打達成", bonus: 35000, check: (p) => ((p.career1 && p.career1.hr) || 0) >= 300 }
    ]
  },
  {
    id: "furuta",
    aliasName: "古川 敦志",
    modelLabel: "古田敦也型",
    icon: "🧠",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1990,
    startAge: 24,
    teamKey: "S",
    posKey: "C",
    isPitcher: false,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 2,
    isIkusei: false,
    backgroundHistory: "社会人",
    uniformNumber: 27,
    initSalary: 840,
    signBonus: 7000,
    growthCurve: "normal",
    injuryResilience: "A",
    typeLabel: "ID野球の頭脳・強肩強打捕手",
    tagline: "1990年社会人ドラ2。捕手初の首位打者・MVP、そして大学/社会人経由で2,000安打へ。",
    stats: { contact: 58, power: 48, eye: 58, speed: 44, arm: 76, defense: 74 },
    potentials: { contact: 93, power: 84, eye: 90, speed: 60, arm: 99, defense: 99 },
    ghostCareer: { h: 2097, hr: 217, sb: 70, avg: 0.294, label: "通算2,097安打 / 捕手首位打者＆MVP" },
    ghostByAge: {
      24: { h: 70, hr: 3, sb: 1, avg: 0.250 },
      25: { h: 140, hr: 11, sb: 4, avg: 0.340 },
      26: { h: 150, hr: 30, sb: 3, avg: 0.316 },
      27: { h: 161, hr: 17, sb: 11, avg: 0.308 },
      28: { h: 70, hr: 5, sb: 2, avg: 0.239 },
      29: { h: 138, hr: 21, sb: 6, avg: 0.294 },
      30: { h: 112, hr: 11, sb: 6, avg: 0.256 },
      31: { h: 164, hr: 9, sb: 9, avg: 0.322 },
      32: { h: 135, hr: 9, sb: 5, avg: 0.275 },
      33: { h: 146, hr: 13, sb: 10, avg: 0.302 },
      34: { h: 138, hr: 14, sb: 5, avg: 0.278 },
      35: { h: 143, hr: 15, sb: 1, avg: 0.324 },
      36: { h: 134, hr: 9, sb: 4, avg: 0.300 },
      37: { h: 146, hr: 23, sb: 2, avg: 0.287 },
      38: { h: 147, hr: 24, sb: 1, avg: 0.306 }
    },
    milestones: [
      { id: "fur_340", label: "捕手で打率.330以上（規定）", bonus: 35000, check: (p, s1) => (s1.ab || 0) >= 350 && ((s1.h || 0) / Math.max(1, s1.ab)) >= 0.330 },
      { id: "fur_30hr", label: "捕手でシーズン30本塁打", bonus: 30000, check: (p, s1) => (s1.hr || 0) >= 30 },
      { id: "fur_2000h", label: "通算2,000安打達成（名球会）", bonus: 40000, check: (p) => ((p.career1 && p.career1.h) || 0) >= 2000 }
    ]
  },
  {
    id: "tanaka",
    aliasName: "田村 将太",
    modelLabel: "田中将大型",
    icon: "🦅",
    eraId: "HISTORIC_1985",
    startCalendarYear: 2007,
    startAge: 18,
    teamKey: "E",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "R",
    bats: "R",
    draftRank: 1,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 18,
    initSalary: 1500,
    signBonus: 10000,
    growthCurve: "early",
    injuryResilience: "A",
    typeLabel: "無敗神話・大舞台エース",
    tagline: "2007年ドラフト1位。伝説の24勝0敗・日本一からヤンキース6年連続2桁勝利、日米200勝へ。",
    stats: { velocity: 60, control: 52, stamina: 62, breaking: 60, recovery: 64, defense: 58 },
    potentials: { velocity: 92, control: 92, stamina: 96, breaking: 96, recovery: 92, defense: 84 },
    ghostCareer: { w: 200, so: 2740, era: 3.12, label: "24勝0敗神話 / 日米通算200勝" },
    ghostByAge: {
      18: { w: 11, era: 3.82, so: 196 },
      19: { w: 9, era: 3.49, so: 159 },
      20: { w: 15, era: 2.33, so: 171 },
      21: { w: 11, era: 2.50, so: 119 },
      22: { w: 19, era: 1.27, so: 241 },
      23: { w: 10, era: 1.87, so: 169 },
      24: { w: 24, era: 1.27, so: 183 },
      25: { w: 13, era: 2.77, so: 141 },
      26: { w: 12, era: 3.51, so: 139 },
      27: { w: 14, era: 3.07, so: 165 },
      28: { w: 13, era: 4.74, so: 194 },
      29: { w: 12, era: 3.75, so: 159 },
      30: { w: 11, era: 4.45, so: 149 },
      32: { w: 4, era: 3.01, so: 126 },
      33: { w: 9, era: 3.31, so: 126 }
    },
    milestones: [
      { id: "tan_20w", label: "シーズン20勝＆防御率1点台", bonus: 35000, check: (p, s1) => (s1.w || 0) >= 20 && (s1.ipOuts || 0) >= 420 && ((s1.er || 0) * 27 / Math.max(1, s1.ipOuts)) < 2.00 },
      { id: "tan_mlb12w", label: "MLBでシーズン12勝以上", bonus: 30000, check: (p, s1) => p.leagueMode === "MLB" && (s1.w || 0) >= 12 },
      { id: "tan_200w", label: "日米通算200勝達成", bonus: 40000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 200 }
    ]
  },
  {
    id: "yamamoto_masa",
    aliasName: "山元 昌広",
    modelLabel: "山本昌型",
    icon: "🌀",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1984,
    startAge: 18,
    teamKey: "D",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "L",
    bats: "L",
    draftRank: 5,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 34,
    initSalary: 300,
    signBonus: 2000,
    growthCurve: "super_late",
    injuryResilience: "S",
    typeLabel: "超晩成レジェンド・スクリュー",
    tagline: "1984年ドラフト5位。4年間0勝から米国留学で覚醒し、50歳まで投げ抜いた219勝の鉄人左腕。",
    stats: { velocity: 46, control: 42, stamina: 50, breaking: 48, recovery: 62, defense: 54 },
    potentials: { velocity: 78, control: 92, stamina: 94, breaking: 96, recovery: 96, defense: 82 },
    ghostCareer: { w: 219, so: 2310, era: 3.45, label: "50歳現役 / 通算219勝＆ノーヒットノーラン" },
    ghostByAge: {
      18: { w: 0, era: 0.00, so: 0 },
      19: { w: 0, era: 0.00, so: 0 },
      20: { w: 0, era: 12.15, so: 2 },
      21: { w: 0, era: 0.00, so: 0 },
      22: { w: 5, era: 0.71, so: 24 },
      23: { w: 9, era: 3.01, so: 109 },
      24: { w: 10, era: 3.55, so: 125 },
      25: { w: 2, era: 4.21, so: 19 },
      26: { w: 13, era: 3.46, so: 112 },
      27: { w: 17, era: 2.05, so: 132 },
      28: { w: 19, era: 3.49, so: 148 },
      29: { w: 2, era: 5.56, so: 14 },
      30: { w: 7, era: 3.50, so: 58 },
      31: { w: 18, era: 2.92, so: 159 },
      32: { w: 9, era: 3.66, so: 134 },
      33: { w: 8, era: 2.98, so: 90 },
      34: { w: 11, era: 2.52, so: 111 },
      35: { w: 10, era: 3.65, so: 112 },
      36: { w: 7, era: 3.98, so: 87 },
      37: { w: 9, era: 3.55, so: 125 },
      38: { w: 13, era: 3.15, so: 120 },
      39: { w: 7, era: 4.92, so: 69 },
      40: { w: 11, era: 3.32, so: 98 },
      42: { w: 11, era: 3.18, so: 96 }
    },
    milestones: [
      { id: "ym_18w", label: "シーズン18勝以上＆沢村賞級活躍", bonus: 30000, check: (p, s1) => (s1.w || 0) >= 18 },
      { id: "ym_age40", label: "40歳以上でシーズン2桁勝利", bonus: 35000, check: (p, s1) => (p.age || 0) >= 40 && (s1.w || 0) >= 10 },
      { id: "ym_200w", label: "通算200勝達成（名球会）", bonus: 40000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 200 }
    ]
  },
  {
    id: "kudo",
    aliasName: "久堂 公博",
    modelLabel: "工藤公康型",
    icon: "🏆",
    eraId: "HISTORIC_1985",
    startCalendarYear: 1982,
    startAge: 18,
    teamKey: "L",
    posKey: "SP",
    isPitcher: true,
    isTwoWay: false,
    throws: "L",
    bats: "L",
    draftRank: 6,
    isIkusei: false,
    backgroundHistory: "高卒",
    uniformNumber: 47,
    initSalary: 280,
    signBonus: 2000,
    growthCurve: "super_late",
    injuryResilience: "S",
    typeLabel: "優勝請負人・剛球カーブ左腕",
    tagline: "1982年ドラフト6位から3球団で日本一＆通算224勝。47歳まで投げ続けた不屈のサウスポー。",
    stats: { velocity: 54, control: 38, stamina: 54, breaking: 56, recovery: 64, defense: 58 },
    potentials: { velocity: 88, control: 88, stamina: 95, breaking: 97, recovery: 95, defense: 86 },
    ghostCareer: { w: 224, so: 2859, era: 3.45, label: "通算224勝 / 日本一11度・優勝請負人" },
    ghostByAge: {
      18: { w: 1, era: 3.31, so: 29 },
      19: { w: 2, era: 3.29, so: 18 },
      20: { w: 7, era: 3.63, so: 88 },
      21: { w: 8, era: 2.76, so: 104 },
      22: { w: 10, era: 3.22, so: 138 },
      23: { w: 15, era: 2.41, so: 175 },
      24: { w: 10, era: 3.79, so: 94 },
      25: { w: 4, era: 4.96, so: 94 },
      26: { w: 9, era: 3.41, so: 89 },
      27: { w: 16, era: 2.82, so: 151 },
      28: { w: 11, era: 3.52, so: 133 },
      29: { w: 15, era: 2.06, so: 130 },
      30: { w: 11, era: 3.44, so: 124 },
      31: { w: 12, era: 3.64, so: 138 },
      32: { w: 8, era: 3.51, so: 178 },
      33: { w: 11, era: 3.35, so: 146 },
      34: { w: 7, era: 3.12, so: 104 },
      35: { w: 11, era: 2.38, so: 196 },
      36: { w: 12, era: 3.11, so: 148 },
      38: { w: 9, era: 2.91, so: 151 },
      40: { w: 10, era: 4.67, so: 114 },
      41: { w: 11, era: 4.70, so: 130 }
    },
    milestones: [
      { id: "kud_champ3", label: "日本一を3度以上経験", bonus: 30000, check: (p) => (p.japanChampions || 0) >= 3 },
      { id: "kud_age40", label: "40歳以上でシーズン2桁勝利", bonus: 35000, check: (p, s1) => (p.age || 0) >= 40 && (s1.w || 0) >= 10 },
      { id: "kud_200w", label: "通算200勝達成（名球会）", bonus: 40000, check: (p) => ((p.career1 && p.career1.w) || 0) >= 200 }
    ]
  }
];

// ============================================================================
// Ver 5.10: キャリア途中乗っ取り「分岐点ショートシナリオ」（全6本）
// ============================================================================
const CAREER_SCENARIOS = [
  {
    id: "fa_night",
    title: "FA宣言の夜 — 運命の残留か、禁断の移籍か",
    icon: "📋",
    difficulty: "★★☆",
    durationLabel: "残り5シーズン",
    maxYears: 5,
    aliasName: "橘 健太郎",
    posKey: "3B",
    isPitcher: false,
    throws: "R",
    bats: "R",
    teamKey: "M",
    age: 29,
    proYear: 11,
    salary: 22000,
    uniformNumber: 5,
    isIkusei: false,
    faTotalDays: 1210,
    overseasFaDays: 1210,
    hasDomesticFA: true,
    hasOverseasFA: false,
    stats: { contact: 76, power: 82, eye: 78, speed: 62, arm: 72, defense: 68 },
    potentials: { contact: 82, power: 86, eye: 84, speed: 66, arm: 75, defense: 72 },
    seedCareer1: { g: 1280, ab: 4820, h: 1450, double: 260, triple: 15, hr: 260, rbi: 810, bb: 620, hbp: 45, so: 980, sb: 42, tb: 2520 },
    summary: "通算1,450安打・260本塁打で国内FA権を取得した29歳の主砲。残留か大型移籍かを選び、5年以内に頂点を掴め。",
    goalText: "5年以内に「通算2,000安打」＋「日本一またはMVP」達成",
    evaluate: (p) => {
      const h = (p.career1 && p.career1.h) || 0;
      const gotPeak = (p.japanChampions || 0) >= 1 || (p.totalTitles || 0) >= 1;
      const pct = Math.min(100, Math.round((Math.min(2000, h) - 1450) / 550 * 75 + (gotPeak ? 25 : 0)));
      const cleared = h >= 2000 && gotPeak;
      const rank = cleared ? ((p.japanChampions || 0) >= 1 && h >= 2100 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `通算安打 ${h}/2,000 ｜ 日本一/タイトル: ${gotPeak ? "達成" : "未達"}` };
    }
  },
  {
    id: "tj_ikusei_comeback",
    title: "大手術・育成降格からの大逆襲",
    icon: "🩹",
    difficulty: "★★★",
    durationLabel: "残り5シーズン",
    maxYears: 5,
    aliasName: "相沢 陸",
    posKey: "SP",
    isPitcher: true,
    throws: "R",
    bats: "R",
    teamKey: "DB",
    age: 26,
    proYear: 8,
    salary: 650,
    uniformNumber: 118,
    isIkusei: true,
    faTotalDays: 420,
    overseasFaDays: 420,
    hasDomesticFA: false,
    hasOverseasFA: false,
    stats: { velocity: 64, control: 58, stamina: 56, breaking: 66, recovery: 62, defense: 56 },
    potentials: { velocity: 86, control: 80, stamina: 82, breaking: 88, recovery: 84, defense: 76 },
    seedCareer1: { g: 82, gs: 76, w: 32, l: 28, sv: 0, hld: 0, ipOuts: 1410, er: 175, so: 410, bb: 145, h: 430, hr: 38 },
    summary: "かつてのローテ右腕がトミー・ジョン手術を経て育成（背番号118）へ降格。5年以内に支配下復帰＆復活の10勝（or 30S）を掴め。",
    goalText: "5年以内に支配下復帰し、1軍で「シーズン10勝」または「30セーブ」達成",
    evaluate: (p, s1) => {
      const reg = !p.isIkusei;
      const w = (s1 && s1.w) || 0;
      const sv = (s1 && s1.sv) || 0;
      const bestW = Math.max(w, ...(p.history || []).slice(p._scenarioStartHistLen || 0).map(x => (x && x.w) || 0));
      const bestSv = Math.max(sv, ...(p.history || []).slice(p._scenarioStartHistLen || 0).map(x => (x && x.sv) || 0));
      const cleared = reg && (bestW >= 10 || bestSv >= 30);
      const pct = Math.min(100, (reg ? 35 : 0) + Math.round(Math.max(bestW / 10, bestSv / 30) * 65));
      const rank = cleared ? (bestW >= 13 || bestSv >= 35 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `支配下: ${reg ? "復帰済" : "育成"} ｜ 復帰後最高 ${bestW}勝 / ${bestSv}S` };
    }
  },
  {
    id: "senryokugai_tryout",
    title: "戦力外・トライアウトの崖っぷち",
    icon: "✂️",
    difficulty: "★★★",
    durationLabel: "残り4シーズン",
    maxYears: 4,
    aliasName: "黒木 翔",
    posKey: "OF",
    isPitcher: false,
    throws: "R",
    bats: "L",
    teamKey: "C",
    age: 28,
    proYear: 7,
    salary: 800,
    uniformNumber: 124,
    isIkusei: true,
    faTotalDays: 120,
    overseasFaDays: 120,
    hasDomesticFA: false,
    hasOverseasFA: false,
    stats: { contact: 64, power: 58, eye: 62, speed: 66, arm: 60, defense: 62 },
    potentials: { contact: 78, power: 72, eye: 76, speed: 74, arm: 68, defense: 72 },
    seedCareer1: { g: 112, ab: 245, h: 56, double: 9, triple: 2, hr: 4, rbi: 21, bb: 22, hbp: 3, so: 58, sb: 8, tb: 81 },
    summary: "戦力外通告から拾われた育成契約の崖っぷち28歳。4年以内に1軍規定打席＆年俸5,000万円超を勝ち取れ。",
    goalText: "4年以内にNPB1軍で「規定打席(400打席以上)」かつ「年俸5,000万円以上」達成",
    evaluate: (p, s1) => {
      const pa = s1 ? ((s1.ab || 0) + (s1.bb || 0) + (s1.hbp || 0) + (s1.sf || 0)) : 0;
      const sal = p.salary || 0;
      const cleared = !p.isIkusei && pa >= 400 && sal >= 5000;
      const pct = Math.min(100, Math.round(Math.min(1, pa / 400) * 50 + Math.min(1, sal / 5000) * 50));
      const rank = cleared ? (sal >= 8000 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `今季打席 ${pa}/400 ｜ 現在年俸 ${Math.round(sal)}万/5,000万` };
    }
  },
  {
    id: "mlb_last_chance",
    title: "30歳・ラストチャンスのMLB挑戦",
    icon: "✈️",
    difficulty: "★★☆",
    durationLabel: "残り5シーズン",
    maxYears: 5,
    aliasName: "神谷 宗一郎",
    posKey: "SP",
    isPitcher: true,
    throws: "R",
    bats: "R",
    teamKey: "H",
    age: 30,
    proYear: 12,
    salary: 38000,
    uniformNumber: 18,
    isIkusei: false,
    faTotalDays: 1450,
    overseasFaDays: 1450,
    hasDomesticFA: true,
    hasOverseasFA: true,
    stats: { velocity: 82, control: 80, stamina: 78, breaking: 84, recovery: 80, defense: 72 },
    potentials: { velocity: 84, control: 84, stamina: 80, breaking: 88, recovery: 86, defense: 78 },
    seedCareer1: { g: 248, gs: 245, w: 128, l: 64, sv: 0, hld: 0, ipOuts: 4920, er: 460, so: 1520, bb: 390, h: 1380, hr: 112 },
    summary: "NPB通算128勝のエースが30歳で海外FA権を行使。衰えと戦いながら、5年以内にMLBで栄冠（10勝以上 or WS制覇）を掴め。",
    goalText: "5年以内にMLBへ移籍し「MLBシーズン10勝以上」または「ワールドシリーズ制覇」",
    evaluate: (p, s1) => {
      const inMlb = p.hasPlayedMLB || p.leagueMode === "MLB";
      const mlbW = (p.leagueMode === "MLB" && s1) ? (s1.w || 0) : 0;
      const ws = p.wsChampions || 0;
      const cleared = inMlb && (mlbW >= 10 || ws >= 1);
      const pct = Math.min(100, (inMlb ? 40 : 0) + Math.round(Math.min(1, Math.max(mlbW / 10, ws)) * 60));
      const rank = cleared ? (ws >= 1 || mlbW >= 15 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `MLB挑戦: ${inMlb ? "挑戦中" : "海外FA待機"} ｜ MLB今季${mlbW}勝 / WS ${ws}回` };
    }
  },
  {
    id: "farm_king_awakening",
    title: "ドラ1・25歳、二軍の帝王の覚醒",
    icon: "🔄",
    difficulty: "★★☆",
    durationLabel: "残り5シーズン",
    maxYears: 5,
    aliasName: "佐伯 蓮",
    posKey: "1B",
    isPitcher: false,
    throws: "R",
    bats: "R",
    teamKey: "YG",
    age: 25,
    proYear: 7,
    salary: 1400,
    uniformNumber: 33,
    isIkusei: false,
    faTotalDays: 180,
    overseasFaDays: 180,
    hasDomesticFA: false,
    hasOverseasFA: false,
    stats: { contact: 60, power: 72, eye: 56, speed: 52, arm: 58, defense: 52 },
    potentials: { contact: 82, power: 92, eye: 80, speed: 62, arm: 68, defense: 66 },
    seedCareer1: { g: 135, ab: 320, h: 69, double: 14, triple: 1, hr: 11, rbi: 34, bb: 28, hbp: 4, so: 105, sb: 2, tb: 118 },
    summary: "高卒ドラ1で入団するも1軍通算打率.215と伸び悩む25歳の大砲候補。5年以内にベストナイン（or 30本）＆年俸1億円突破で覚醒を証明せよ。",
    goalText: "5年以内に「年俸1億円突破」かつ「シーズン25本塁打以上（またはタイトル獲得）」",
    evaluate: (p, s1, titles) => {
      const sal = p.salary || 0;
      const hr = (s1 && s1.hr) || 0;
      const hasTitle = (Array.isArray(titles) && titles.length > 0) || (p.totalTitles || 0) > 0;
      const cleared = sal >= 10000 && (hr >= 25 || hasTitle);
      const pct = Math.min(100, Math.round(Math.min(1, sal / 10000) * 50 + Math.min(1, Math.max(hr / 25, hasTitle ? 1 : 0)) * 50));
      const rank = cleared ? (hr >= 35 || sal >= 18000 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `年俸 ${Math.round(sal)}万/1億 ｜ 今季${hr}本 / タイトル${hasTitle ? "有" : "無"}` };
    }
  },
  {
    id: "meikyukai_last_run",
    title: "38歳・通算1,880安打、名球会へのラストラン",
    icon: "🏟️",
    difficulty: "★★★",
    durationLabel: "引退まで（残り約3〜4年）",
    maxYears: 5,
    aliasName: "藤堂 誠司",
    posKey: "OF",
    isPitcher: false,
    throws: "R",
    bats: "L",
    teamKey: "D",
    age: 38,
    proYear: 20,
    salary: 8500,
    uniformNumber: 8,
    isIkusei: false,
    faTotalDays: 2400,
    overseasFaDays: 2400,
    hasDomesticFA: true,
    hasOverseasFA: true,
    stats: { contact: 66, power: 54, eye: 74, speed: 44, arm: 52, defense: 50 },
    potentials: { contact: 72, power: 62, eye: 78, speed: 50, arm: 58, defense: 56 },
    seedCareer1: { g: 1940, ab: 6520, h: 1880, double: 325, triple: 28, hr: 175, rbi: 790, bb: 740, hbp: 60, so: 1020, sb: 145, tb: 2786 },
    summary: "名球会まであと120安打に迫った38歳のベテラン。衰えと戦力外の足音を振り切り、引退までに通算2,000安打の金字塔を打ち立てろ。",
    goalText: "現役引退までに「通算2,000安打」達成（残り120本）",
    evaluate: (p) => {
      const h = (p.career1 && p.career1.h) || 0;
      const cleared = h >= 2000;
      const pct = Math.min(100, Math.max(0, Math.round((h - 1880) / 120 * 100)));
      const rank = cleared ? ((p.age || 40) <= 39 ? "S" : "A") : null;
      return { cleared, rank, pct, detail: `通算安打 ${h}/2,000（残り ${Math.max(0, 2000 - h)}本）` };
    }
  }
];

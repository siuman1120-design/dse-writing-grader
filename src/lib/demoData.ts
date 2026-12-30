import type {
  RewriteCheckResult,
  RoastLevel,
  WritingGradeReport,
} from "@/types/writing";

export const DEMO_PROMPT =
  "Some people argue that smartphones should be completely banned in Hong Kong secondary schools to improve students' academic performance and mental health. Write an argumentative essay stating whether you agree or disagree with this view. (About 250-350 words)";

export const DEMO_ESSAY_TEXT = `Nowadays, smartphone is very popular among Hong Kong teenagers. Many students bring their phones to school every day and play games in class. Therefore, I very agree that schools should completely ban smartphones, because if students use phones in school, they will definitely fail the DSE exam and become homeless in the future.

First of all, smartphones makes students lose concentration during lessons. When the teacher is teaching, many student secretly scroll Instagram or watch YouTube under their desks. Yesterday, my classmate plays mobile games during English lesson and got caught by the teacher. This proof that smartphones are the main reason why students cannot focus in class. Besides, using too much phone will make students' eyesight become very bad and ruin their health.

Secondly, banning phones can help students build better relationship with their friends. At recess, nobody talk to each other anymore because everyone just look at their own screen like zombies. If schools ban phones, students will have no choice but to chat face-to-face and play basketball together. In addition, some students use social media to cyberbully others, which makes school life become very miserable.

However, some people say that smartphones are useful for searching information and contacting parents. I think this idea is totally wrong because students can just use the school library books and payphones. Every school in Hong Kong still has plenty of public payphones outside the general office, right?

In conclusion, banning smartphones in secondary schools is a must. It can help students get better grades, protect their eyes, and stop them from becoming homeless. Schools should start this rule tomorrow without any hesitation.`;

const HEADLINE_BY_ROAST: Record<RoastLevel, string> = {
  mild: "論點好熱血，不過啲 Grammar 同神邏輯要扶一扶",
  medium: "由玩手機直接跳去露宿街頭？考評局睇到都要飲返杯涼茶定驚",
  nuclear: "你個因果跳躍攞到奧運跳遠金牌，Grammar 仲要宣布全體罷工！",
};

const SUMMARY_BY_ROAST: Record<RoastLevel, string> = {
  mild: "呢篇文結構清晰，立場都幾鮮明，算係好易跟嘅好開頭！不過內容方面有少少太極端（「玩手機 = 瞓街」真係嚇親人），另外有幾粒經典 DSE 文法失誤（主謂一致、中式英文、時態亂飛），執好佢即刻可以升一兩個 Grade。",
  medium:
    "好消息：你立場夠堅定，分段都有板有眼，起碼唔會離題。壞消息：你將『玩手機』同『瞓街』連埋一條直線，中間跳過咗大約 47 個合理推論！加上 `I very agree`、`This proof that`、`student plays` 輪流出場，紅筆阿Sir 改到一半真係想開杯二十四味降降火。",
  nuclear:
    "阿Sir 睇完你第一段就差啲掉咗支紅筆——原來香港中學生只要上堂碌兩下 IG，人生就即刻直奔橋底？仲有你問香港學校門口係咪仲有好多公用電話亭，你係咪坐咗時光機返去 1998 年交呢篇文？文法方面，主謂一致同中式英文集體暴動，快啲跟我逐句執藥啦！",
};

export function getDemoReport(roastLevel: RoastLevel = "medium"): WritingGradeReport {
  return {
    essayTitle: "Should Smartphones Be Completely Banned in HK Secondary Schools?",
    textType: "Argumentative Essay（議論文）",
    wordCount: DEMO_ESSAY_TEXT.trim().split(/\s+/).length,
    targetWords: 300,
    roastLevel,
    ocrUsed: false,
    essayText: DEMO_ESSAY_TEXT,
    overall: {
      total: 11,
      max: 21,
      estimatedLevel: "Level 3",
      headline: HEADLINE_BY_ROAST[roastLevel],
      roastSummary: SUMMARY_BY_ROAST[roastLevel],
    },
    scores: {
      content: {
        score: 4,
        max: 7,
        label: "Content (內容)",
        summary:
          "有回應題目同俾到立場，但部分論點太誇張、有滑坡謬誤，仲出現『每間學校都有好多公共電話亭』呢啲脫離現實嘅論據。",
        strengths: [
          "立場明確，開頭結尾一致支持禁用手機",
          "有試圖加入反駁段（Counter-argument）回应反對聲音",
        ],
        weaknesses: [
          "滑坡謬誤嚴重：用玩手機直接推論到 fail DSE 兼露宿街頭",
          "缺乏真實統計數據或時事政策例子，全靠個人印象同誇張例子",
          "反駁段論據脫離 2020s 香港校園現實",
        ],
      },
      language: {
        score: 3,
        max: 7,
        label: "Language (語言)",
        summary:
          "中式英文同基礎文法錯誤偏多，特別係 Subject-Verb Agreement、時態一致同詞性混用（proof vs proves），嚴重拉低 Accuracy 分數。",
        strengths: [
          "基本詞彙夠用，讀者大概理解到你嘅意思",
          "有嘗試使用比較生動嘅比喻（like zombies）",
        ],
        weaknesses: [
          "大量主謂不一致（smartphones makes、many student、nobody talk）",
          "明顯中式英文（I very agree、too much phone、become very bad）",
          "時態跳躍（Yesterday, my classmate plays...）",
        ],
      },
      organization: {
        score: 4,
        max: 7,
        label: "Organization (組織)",
        summary:
          "五段式經典議論文架構完整（引言 → 兩段論點 → 反駁段 → 結尾），連接詞齊全，但段內焦點間中分散。",
        strengths: [
          "段落分工清晰，有適當使用 First of all / Secondly / However / In conclusion",
          "每段開頭基本都有 Topic Sentence 帶出中心思想",
        ],
        weaknesses: [
          "第 2 段尾無端端由「上堂分心」跳去「近視」，論點有啲雜亂",
          "第 3 段同時講社交同網絡欺凌，兩個論點應分開鋪陳或收斂",
        ],
      },
    },
    highlights: [
      {
        id: "h1",
        exactQuote: "smartphone is very popular",
        paragraphIndex: 0,
        category: "grammar",
        severity: "moderate",
        issueLabel: "單複數錯誤",
        explanation:
          "講緊泛指成類產品（智能手機），英文應該用複數 `smartphones are`，而唔係得一部手機喺全香港流行。",
        corrected: "smartphones are ubiquitous",
        patternTip: "泛指一類事物時，可數名詞多數要用 Plural + are。",
      },
      {
        id: "h2",
        exactQuote: "I very agree",
        paragraphIndex: 0,
        category: "chinglish",
        severity: "critical",
        issueLabel: "經典中式英文",
        explanation:
          "「我好同意」唔可以直譯做 `I very agree`！`very` 係形容 adjective/adverb，唔可以直接修飾 verb `agree`。",
        corrected: "I strongly agree",
        patternTip: "agree / support / believe 前面用 strongly / firmly，唔好用 very。",
      },
      {
        id: "h3",
        exactQuote:
          "they will definitely fail the DSE exam and become homeless in the future",
        paragraphIndex: 0,
        category: "logic",
        severity: "critical",
        issueLabel: "滑坡謬誤 (Slippery Slope)",
        explanation:
          "嘩，由喺學校用手機一嘢跳到考唔到 DSE 兼露宿街頭？中間省略咗成套人生劇情！議論文要講理性推論，唔係寫嚇人鬼故。",
        corrected:
          "their academic performance and long-term study habits may be seriously undermined",
        patternTip: "避免極端誇張詞（definitely / become homeless），改用 may / can undermine + 合理結果。",
      },
      {
        id: "h4",
        exactQuote: "smartphones makes students lose concentration",
        paragraphIndex: 1,
        category: "grammar",
        severity: "critical",
        issueLabel: "主謂不一致 (SVA)",
        explanation:
          "`smartphones` 已經係複數，點解後面個 `makes` 仲要加 s？兩個一齊爭 s 呀？",
        corrected: "smartphones distract students",
        patternTip: "主語有 -s（複數），現在式動詞就唔好再加 -s。",
      },
      {
        id: "h5",
        exactQuote: "many student secretly scroll",
        paragraphIndex: 1,
        category: "grammar",
        severity: "moderate",
        issueLabel: "漏咗複數 -s",
        explanation:
          "`many` 後面一定跟可數名詞複數，`student` 漏咗 `-s` 佢好孤單。",
        corrected: "many students secretly scroll",
        patternTip: "many / several / numerous + 複數名詞 (-s)。",
      },
      {
        id: "h6",
        exactQuote: "Yesterday, my classmate plays mobile games during English lesson and got caught",
        paragraphIndex: 1,
        category: "tense",
        severity: "critical",
        issueLabel: "時態混亂 (Tense Shift)",
        explanation:
          "開頭講明 `Yesterday`，句尾又 `got caught`，唯獨中間個 `plays` 穿越返去現在式，你個同學部手機有時光機功能？",
        corrected:
          "Yesterday, my classmate played mobile games during an English lesson and got caught",
        patternTip: "見到 Yesterday / last week，成句過去動作都要統一用 Past Simple。",
      },
      {
        id: "h7",
        exactQuote: "This proof that",
        paragraphIndex: 1,
        category: "grammar",
        severity: "critical",
        issueLabel: "詞性混用 (Noun vs Verb)",
        explanation:
          "`proof` 係名詞（證據），`prove` 先係動詞（證明）。呢度需要動詞，加埋 `This` 係單數，所以應該係 `proves`！",
        corrected: "This proves that",
        patternTip: "proof (n. 證據) vs prove (v. 證明) — DSE 最常混淆字之一。",
      },
      {
        id: "h8",
        exactQuote: "using too much phone will make students' eyesight become very bad",
        paragraphIndex: 1,
        category: "chinglish",
        severity: "moderate",
        issueLabel: "中式英文 & 用字平淡",
        explanation:
          "`too much phone` 唔自然，而且 `become very bad` 似小學生作文，喺 DSE Paper 2 唔夠精準。",
        corrected: "excessive screen time can cause severe eye strain and myopia",
        patternTip: "用 excessive screen time / deteriorate / eyesight problems 提升用字層次。",
      },
      {
        id: "h9",
        exactQuote: "nobody talk to each other",
        paragraphIndex: 2,
        category: "grammar",
        severity: "critical",
        issueLabel: "不定代名詞主謂一致",
        explanation:
          "`nobody`、`everyone`、`someone` 全部喺英文當**單數**處理！所以動詞要加 `-s`。",
        corrected: "nobody talks to one another",
        patternTip: "nobody / everyone / each 永遠跟單數動詞（talks / looks / is）。",
      },
      {
        id: "h10",
        exactQuote: "everyone just look at their own screen",
        paragraphIndex: 2,
        category: "grammar",
        severity: "critical",
        issueLabel: "主謂不一致 (SVA)",
        explanation:
          "同上面一樣中伏！`everyone` 係單數，後面接 `looks` 而唔係 `look`。",
        corrected: "everyone simply stares at their own screen",
        patternTip: "記實：every- / any- / no- / some- 開頭嘅字都當「一個人」看待，加 -s。",
      },
      {
        id: "h11",
        exactQuote: "makes school life become very miserable",
        paragraphIndex: 2,
        category: "awkward",
        severity: "polish",
        issueLabel: "冗字表達",
        explanation:
          "`make + object + adj.` 已經有「令到⋯⋯變得」嘅意思，唔使加多個 `become`。",
        corrected: "makes school life unbearable",
        patternTip: "make something + adj.（刪除多餘嘅 become）。",
      },
      {
        id: "h12",
        exactQuote:
          "Every school in Hong Kong still has plenty of public payphones outside the general office, right?",
        paragraphIndex: 3,
        category: "logic",
        severity: "critical",
        issueLabel: "事實脫節 & 語氣過於口語",
        explanation:
          "2026 年香港啲中學校門口仲邊度有「大量公用電話亭」？而且句尾加個 `, right?` 似喺茶餐廳傾偈，唔夠正式議論文語氣！",
        corrected:
          "schools can provide designated tablets for classroom research and maintain a clear office phone line for urgent parent communication",
        patternTip: "議論文反駁段要俾出**切合現實嘅替代方案**，避免反問句口語尾音。",
      },
      {
        id: "h13",
        exactQuote: "stop them from becoming homeless",
        paragraphIndex: 4,
        category: "logic",
        severity: "moderate",
        issueLabel: "首尾呼應但依然太誇張",
        explanation:
          "雖然你有做到首尾呼應，不過喺結論再講多次「唔禁用手機就會瞓街」，考評局可能真係會忍唔住笑出聲。",
        corrected: "help safeguard their academic focus and overall well-being",
        patternTip: "結尾應該重申核心、合理嘅價值主張，唔好重複誇張口號。",
      },
    ],
    paragraphFeedback: [
      {
        paragraphIndex: 0,
        role: "引言 (Introduction)",
        logicVerdict: "fallacy",
        logicVerdictLabel: "滑坡謬誤",
        ideaRoast:
          "開頭背景夠簡單直接，立場清晰係加分嘅。但最尾一句由「上堂用手機」瞬間加速去到「考衰 DSE 變露宿者」，中間完全冇講因果，連荷里活編劇都覺得跳得太快！",
        organizationNote:
          "Hook → Context → Thesis Statement 基本齊全，但 Thesis 要寫得專業少少，預告後面兩三個實質論點。",
        searchQuery: "Hong Kong secondary school smartphone ban guidelines Education Bureau 2024 2025",
        currentAffairs: {
          headline: "全球多國及地區相繼收緊校園手機政策，聯合國教科文組織倡「課室禁手機」",
          summary:
            "UNESCO 發表報告指出全球已有約 40% 教育制度推行唔同程度嘅校園手機禁令，荷蘭、英國等地更發現禁手機後學生專注力同社交明顯改善——呢啲真實國際趨勢先夠說服力，好過講「瞓街」！",
          englishSentence:
            "According to UNESCO's Global Education Monitoring Report, around 40% of education systems worldwide have introduced smartphone restrictions in schools to curb classroom distraction and improve learning outcomes.",
          howToConnect:
            "將呢句放喺引言最後或第 2 段開頭，即刻幫你由「個人恐嚇」升級成「國際政策趨勢」。",
          sources: [
            {
              title: "UNESCO — Technology in Education: Smartphone Bans in Schools",
              url: "https://www.unesco.org/gem-report/en",
            },
          ],
        },
      },
      {
        paragraphIndex: 1,
        role: "論點段 1 (Body 1 · 學習專注力)",
        logicVerdict: "weak",
        logicVerdictLabel: "例子太單薄 / 離題",
        ideaRoast:
          "「我同學琴日上堂打機俾老師捉咗」屬於個人小故事，說服力有限。最尾突然跳去講「近視」，變咗健康議題，令呢段唔夠集中！",
        organizationNote:
          "Topic sentence 清楚，但建議全段集中火力講「專注力與認知負荷」，將視力健康留返另起一段或刪除。",
        searchQuery: "students smartphone distraction test scores PISA OECD report",
        currentAffairs: {
          headline: "OECD PISA 報告：課堂頻繁用手機學生，數學成績顯著落後",
          summary:
            "OECD 嘅 PISA 國際學生評估數據發現，喺課堂容易受數碼裝置分心嘅學生，平均數學表現會顯著下跌——有晒跨國數據撐腰，唔使再靠「我個同學琴日」喇！",
          englishSentence:
            "Data from the OECD's PISA assessment shows that students who are distracted by digital devices during lessons tend to score significantly lower in mathematics than those who study in distraction-free classrooms.",
          howToConnect:
            "用 PISA 數據取代同學打機例子，直接證明「分心 → 學業成績受影響」呢條合理因果鏈。",
          sources: [
            {
              title: "OECD — PISA 2022 Results: Digital Devices in Class",
              url: "https://www.oecd.org/en/topics/pisa.html",
            },
          ],
        },
      },
      {
        paragraphIndex: 2,
        role: "論點段 2 (Body 2 · 社交與心理健康)",
        logicVerdict: "vague",
        logicVerdictLabel: "論點過於分散",
        ideaRoast:
          "「個個低頭睇螢幕好似喪屍」呢個畫面感唔錯，阿Sir 都覺得幾貼切。不過段尾突然插入 Cyberbullying，未解釋點解「學校禁用手機」就能夠解決放學後嘅網絡欺凌，有少少一帶而過。",
        organizationNote:
          "建議呢段集中講「校園面對面社交」，如果要講網絡欺凌，就要補一句解釋點解減少課間使用能降低即時拍攝及群組惡意流傳。",
        searchQuery: "Australia under 16 social media ban school phone ban mental health",
        currentAffairs: {
          headline: "澳洲及歐美學校禁手機後，教師觀察學生小息面對面互動回升",
          summary:
            "近年澳洲新南威爾斯州同荷蘭等多個地區全面喺校園禁手機，唔少學校反映實施後操場重新熱鬧返，欺凌同課堂衝突個案亦有所回落，正好呼應你「小息傾偈打波」嘅論點！",
          englishSentence:
            "Following statewide school phone bans in regions such as New South Wales in Australia, school leaders reported a noticeable rise in face-to-face socialising at recess and fewer instances of phone-related bullying.",
          howToConnect:
            "直接插喺「zombies」比喻後面，令你對「小息重新打波傾偈」嘅願景唔再只係幻想。",
          sources: [
            {
              title: "NSW Department of Education — Mobile Phones in Schools Policy",
              url: "https://education.nsw.gov.au/policy-library/policies/pd-2023-0480",
            },
          ],
        },
      },
      {
        paragraphIndex: 3,
        role: "反駁段 (Counter-argument & Rebuttal)",
        logicVerdict: "fallacy",
        logicVerdictLabel: "脫離現實 / 反問過口語",
        ideaRoast:
          "有寫到反駁段值得讚！但你話香港間間學校門口都有大量公共電話亭，呢個論據恐怕比 dinosaurs 仲稀有。考評局改到呢句應該會懷疑你係咪好耐冇出過街。",
        organizationNote:
          "用 `However` 轉折合理，但 Rebuttal 建議改用「學校校務處熱線」＋「統一管理嘅平板電腦」做實際替代方案。",
      },
      {
        paragraphIndex: 4,
        role: "結論 (Conclusion)",
        logicVerdict: "weak",
        logicVerdictLabel: "重複極端字眼",
        ideaRoast:
          "結論簡短有力，可惜又再一次召喚「露宿街頭」大法。下次收尾試下用宏觀、理性嘅呼籲語氣，成篇文即刻成熟好多！",
        organizationNote:
          "重申立場 → 總結核心好處 → 給予可行建議（例如試行一學期或設緊急聯絡機制）會更加完滿。",
      },
    ],
    top3Grammar: [
      {
        rank: 1,
        id: "g1",
        title: "Subject-Verb Agreement (主謂不一致)",
        urgencyReason:
          "全篇連續中伏最少 4 次（`smartphones makes`、`nobody talk`、`everyone look`、`smartphone is`），屬於 DSE 考官一望即扣 Accuracy 分嘅「重災區」。",
        errorCount: 4,
        formulaCorrect: "複數主語 + 原形動詞 (students play) ｜ 單數/everyone/nobody + 動詞(-s) (everyone looks)",
        formulaTrap: "千萬唔好見複數又加 -s（smartphones makes ❌）或者見 everyone 唔加 -s（everyone look ❌）",
        cantoneseLesson:
          "記住一個超易入腦嘅口訣：「`-s` 唔可以雙飛，亦唔可以失蹤！」主語已經複數（smartphones），動詞就唔要 `-s`；至於 `everyone / nobody / someone / each` 雖然意思好多人，但英文永遠當佢係「一個代表」，所以動詞必須乖乖加 `-s`！",
        essayExamples: [
          {
            wrong: "smartphones makes students lose concentration",
            right: "smartphones distract students",
            note: "smartphones 係複數，make 唔需要加 -s",
          },
          {
            wrong: "everyone just look at their own screen",
            right: "everyone simply stares at their own screen",
            note: "everyone 當單數，stares 要加 -s",
          },
        ],
        practicePrompt: {
          brokenSentence:
            "At recess, nobody talk to each other because smartphones makes them ignore real friends.",
          hint: "檢查兩個主語：`nobody`（單數！）同 `smartphones`（複數！）。",
          modelAnswer:
            "At recess, nobody talks to each other because smartphones make them ignore real friends.",
          whyItWorks:
            "`nobody` 配合單數動詞 `talks`，而複數名詞 `smartphones` 配合原形動詞 `make`，兩個位都完全對稱。",
        },
      },
      {
        rank: 2,
        id: "g2",
        title: "Chinglish Collations & Word Forms (中式英文與詞性)",
        urgencyReason:
          "出現 `I very agree`、`This proof that`、`using too much phone` 等高頻 DSE 扣分句，令人覺得句式直接由廣東話字對字翻譯。",
        errorCount: 3,
        formulaCorrect: "副詞 + 動詞：I strongly agree ｜ 名詞證據：proof ｜ 動詞證明：prove(s)",
        formulaTrap: "I very agree ❌ ｜ This proof that ❌ ｜ too much phone ❌",
        cantoneseLesson:
          "廣東話成日講「我好同意」，結果好多人自然寫出 `I very agree`，但英文 `very` 係形容詞拍檔，動詞嘅拍檔係 `strongly / firmly / completely`！至於 `proof` vs `prove`，記住「proof 係一張紙（名詞），prove 係一個動作（動詞）」，下次唔會再撈亂。",
        essayExamples: [
          {
            wrong: "I very agree that schools should ban phones.",
            right: "I strongly agree that schools should ban phones.",
            note: "修飾動詞 agree 要用 strongly",
          },
          {
            wrong: "This proof that smartphones are harmful.",
            right: "This proves that smartphones are harmful.",
            note: "動詞位要用 proves",
          },
        ],
        practicePrompt: {
          brokenSentence:
            "I very agree with the policy because recent data proof that too much phone makes our eyes become very bad.",
          hint: "留意 3 個位：`very agree`、`data proof`、`too much phone / become very bad`。",
          modelAnswer:
            "I strongly agree with the policy because recent data prove that excessive screen time severely damages our eyesight.",
          whyItWorks:
            "用 `strongly agree`、`prove`（注意 data 可搭複數 prove）、`excessive screen time` 同 `damages our eyesight`，即刻脫離中式英文升上 Level 5 味道。",
        },
      },
      {
        rank: 3,
        id: "g3",
        title: "Tense Consistency (時態一致性)",
        urgencyReason:
          "敘述過去真實事件時無端端跳返現在式（`Yesterday, my classmate plays... and got caught`），會直接影響文章嘅清晰度同流暢度。",
        errorCount: 2,
        formulaCorrect: "時間標記 (Yesterday / last week) → 全句統一用 Past Simple (played ... and got caught)",
        formulaTrap: "同一件事上半句 plays（現在），下半句 got caught（過去）❌",
        cantoneseLesson:
          "寫例子嘅時候，先問自己一句：「呢件事係**啱啱／尋日發生**，定係**長期事實**？」如果係尋日發生嘅小故事（Yesterday / Last Monday），就好似搭咗時光機返過去，全句所有動詞都要統一換過去式，千祈唔好一半喺今日、一半喺尋日！",
        essayExamples: [
          {
            wrong:
              "Yesterday, my classmate plays mobile games during English lesson and got caught.",
            right:
              "Yesterday, my classmate played mobile games during an English lesson and got caught.",
            note: "played 同 got caught 統一用過去式",
          },
        ],
        practicePrompt: {
          brokenSentence:
            "Last week, a student hides his phone under the desk and scrolls social media until the teacher sees him.",
          hint: "見到 `Last week`，將三個動詞 `hides / scrolls / sees` 全部轉成過去式！",
          modelAnswer:
            "Last week, a student hid his phone under his desk and scrolled through social media until the teacher caught him.",
          whyItWorks:
            "三個過去動作 `hid → scrolled → caught` 時態完全一致，成句順暢好多。",
        },
      },
    ],
    modelParagraphRewrite: {
      targetParagraphIndex: 0,
      originalText:
        "Nowadays, smartphone is very popular among Hong Kong teenagers. Many students bring their phones to school every day and play games in class. Therefore, I very agree that schools should completely ban smartphones, because if students use phones in school, they will definitely fail the DSE exam and become homeless in the future.",
      upgradedText:
        "In today's hyper-connected society, smartphones have become virtually indispensable to Hong Kong teenagers. However, their growing presence inside classrooms has sparked heated debate over distracted learning and declining well-being. I strongly believe that secondary schools should enforce a clear daytime ban on smartphones, as evidence suggests unrestricted phone use undermines both academic focus and meaningful peer interaction.",
      keyUpgrades: [
        "將 `smartphone is very popular` 升級做 `smartphones have become virtually indispensable`（複數 + 地道高階詞彙）",
        "刪除中式英文 `I very agree`，改為 `I strongly believe`",
        "刪除誇張滑坡謬誤 `fail the DSE and become homeless`，改用理性平衡嘅論點預告（`undermines both academic focus and meaningful peer interaction`）",
        "加入 `However` 轉折，自然帶出社會爭議背景，符合 DSE Level 5** 引言標準",
      ],
    },
    webSearchPowered: true,
    webSearchNote: "Demo 模式：已示範真實機構報告連結（UNESCO / OECD PISA / NSW Education）。連接你嘅 Gemini API Key 後，系統會即時使用 Google Search 為你嘅作文段落搵最新新聞時事！",
  };
}

export function getDemoRewriteCheck(
  studentRewrite: string,
  brokenSentence: string,
  modelAnswer: string
): RewriteCheckResult {
  const cleaned = studentRewrite.trim().toLowerCase();
  const hasVeryAgree = cleaned.includes("very agree");
  const hasSmartphonesMakes = cleaned.includes("smartphones makes");
  const hasNobodyTalk = /nobody\s+talk\b/.test(cleaned);
  const hasDataProof = /\bproof\s+that\b/.test(cleaned);
  const hasHides = /\bhides\b/.test(cleaned) && cleaned.includes("last week");

  const remaining: string[] = [];
  if (hasVeryAgree) remaining.push("仲見到 `very agree`，記得改用 `strongly agree`！");
  if (hasSmartphonesMakes)
    remaining.push("`smartphones makes` 依然雙飛 `-s`，複數後面應該用 `make`！");
  if (hasNobodyTalk) remaining.push("`nobody` 係單數，後面要加 `-s` 寫成 `talks`！");
  if (hasDataProof) remaining.push("`proof` 係名詞，動詞位置要用 `prove` / `proves`！");
  if (hasHides) remaining.push("見到 `Last week`，`hides` 要轉做過去式 `hid`！");

  if (cleaned === brokenSentence.trim().toLowerCase()) {
    return {
      passed: false,
      score: 10,
      verdictLabel: "喂，你原封不動貼返上嚟？",
      cantoneseFeedback:
        "阿Sir 對眼仲未花呀！你完全未改過句嘢就撳驗收，唔好偷懶啦，試下跟住提示改返個錯處先！",
      remainingIssues: ["句式尚未有任何修改"],
      polishedVersion: modelAnswer,
    };
  }

  if (remaining.length === 0 && cleaned.length >= 12) {
    return {
      passed: true,
      score: 92,
      verdictLabel: "過關！呢句似返樣啦！",
      cantoneseFeedback:
        "正！原本嗰幾粒大蟲已經俾你清晒，成句睇落順眼過之前十倍。如果下次考場都保持到呢個警覺性，Language 分一定有得升！",
      remainingIssues: [],
      polishedVersion: modelAnswer,
    };
  }

  return {
    passed: false,
    score: 58,
    verdictLabel: "差少少！仲有小蟲走甩咗",
    cantoneseFeedback:
      "你有進步、有郁手改係抵讚嘅，不過仲有一兩個關鍵位未捉實，睇下下面提示再改多次包你過關！",
    remainingIssues:
      remaining.length > 0
        ? remaining
        : ["句式太短或仲未完整表達原句意思，可以參考提示補全主語同動詞。"],
    polishedVersion: modelAnswer,
  };
}

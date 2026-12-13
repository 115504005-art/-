import { MarineCharacter } from '../types/game';

export const HERO_BACKDROP_IMAGE =
  '/src/assets/images/hero_deep_sea_abyss_1795871519901.jpg';

export const SCENE_IMAGES = {
  plastic: '/src/assets/images/challenge_plastic_pollution_1795871520136.jpg',
  warming: '/src/assets/images/challenge_ocean_warming_1795871519321.jpg',
  coral: '/src/assets/images/challenge_coral_bleaching_1795871520271.jpg',
  habitat: '/src/assets/images/challenge_habitat_loss_1795871520658.jpg',
};

export const CHARACTERS: MarineCharacter[] = [
  {
    id: 'turtle',
    name: '綠蠵龜',
    englishName: 'Green Sea Turtle',
    scientificName: 'Chelonia mydas',
    imagePath: '/assets/aistudio/_________-1_0c479175.png',
    tagline: '橫渡大洋的長壽旅人',
    habitat: '熱帶與亞熱帶珊瑚礁、海草床',
    trait: '以海草與海藻為主食，台灣小琉球與蘭嶼皆有穩定棲息族群',
    primaryColor: '#10B981',
    accentColor: '#34D399',
    skill: {
      id: 'shield',
      name: '防禦護盾',
      effectText: '3秒內抵擋一次碰撞傷害',
      durationSec: 3,
      cooldownSec: 10,
    },
    quiz: [
      {
        id: 'turtle-q1',
        categoryLabel: '基礎知識',
        question: '為什麼「綠蠵龜」的名字裡有一個「綠」字？',
        options: [
          '因為龜殼會發出綠色螢光',
          '因為吃海草海藻讓體內脂肪呈綠色',
          '因為只生活在綠色湖泊裡',
        ],
        correctIndex: 1,
        hint: '想想看成年綠蠵龜每天吃進肚子裡的主要食物是什麼植物？',
        explanation:
          '成年綠蠵龜主要以海草與海藻為食，食物中的葉綠素長期累積，使牠體內的脂肪呈現淡綠色，因此才被稱作綠蠵龜喔！',
      },
      {
        id: 'turtle-q2',
        categoryLabel: '生態習性',
        question: '母綠蠵龜長大準備產卵時，通常會游回哪裡？',
        options: [
          '游回當年自己出生的故鄉沙灘',
          '直接把蛋生在深海珊瑚礁上',
          '隨便找一片岩石海岸產卵',
        ],
        correctIndex: 0,
        hint: '綠蠵龜擁有像 GPS 一樣的地球磁場感應能力，非常戀家喔！',
        explanation:
          '綠蠵龜能感應地球磁場導航，即使在大海生活二、三十年，成熟後仍會千里迢迢游回當年孵化的故鄉沙灘產卵繁衍。',
      },
      {
        id: 'turtle-q3',
        categoryLabel: '環境危機應用',
        question: '海龜最容易把海面上哪種垃圾誤認成水母而吃下肚？',
        options: ['廢棄玻璃瓶', '半透明白色塑膠袋', '生鏽的鐵罐'],
        correctIndex: 1,
        hint: '哪一種垃圾在水中漂浮時，外型軟軟白白的最像水母？',
        explanation:
          '半透明塑膠袋在海中漂動時極像水母，海龜誤食後無法消化會堵塞腸道。減少使用一次性塑膠袋能直接守護海龜生命！',
        sceneImagePath: SCENE_IMAGES.plastic,
      },
    ],
    oilImpactNote:
      '綠蠵龜必須定期浮上海面呼吸空氣，浮在表層的原油會黏住牠的鼻孔、眼睛與龜甲，同時污染牠賴以為生的近岸海草床。',
    oilPreventionNote:
      '預防海洋石油污染需要落實油輪雙層船殼規範、嚴格取締船隻偷排廢油，並在日常生活中節約能源、減少對化石燃料的依賴。',
    warmingImpactNote:
      '海龜蛋的性別由沙灘溫度決定！氣候暖化讓沙灘過熱，會造成孵出的小海龜幾乎全為雌性，長期下來可能導致族群斷層。',
    overfishingImpactNote:
      '需要換氣的綠蠵龜常在海中誤觸刺網或底拖網（混獲），若無法及時掙脫就會在水中窒息；遇到受困海龜請立刻通報 118 海巡或專業救援團隊！',
  },
  {
    id: 'shark',
    name: '大白鯊',
    englishName: 'Great White Shark',
    scientificName: 'Carcharodon carcharias',
    imagePath: '/assets/aistudio/_________-2_17d091f9.png',
    tagline: '維持海洋食物網平衡的頂級掠食者',
    habitat: '溫帶至亞熱帶大陸棚與遠洋海域',
    trait: '擁有敏銳的電場感應器官「勞倫氏壺腹」，負責清除老弱病殘獵物',
    primaryColor: '#64748B',
    accentColor: '#38BDF8',
    skill: {
      id: 'dash',
      name: '高速衝刺',
      effectText: '2秒內移動速度增加60%',
      durationSec: 2,
      cooldownSec: 8,
    },
    quiz: [
      {
        id: 'shark-q1',
        categoryLabel: '基礎知識',
        question: '大白鯊在海洋食物鏈中扮演哪一種關鍵角色？',
        options: [
          '維持食物網平衡的頂級掠食者',
          '只吃海底沙石的分解者',
          '靠陽光行光合作用的生產者',
        ],
        correctIndex: 0,
        hint: '大白鯊站在食物鏈的哪個位置，能控制其他獵物族群的健康？',
        explanation:
          '大白鯊是海洋頂級掠食者，會優先捕食生病或虛弱的動物，防止單一物種過度繁殖，幫助整個海洋生態系保持健康平衡。',
      },
      {
        id: 'shark-q2',
        categoryLabel: '生態習性',
        question: '大白鯊吻部的小孔「勞倫氏壺腹」有什麼偵測功能？',
        options: [
          '像手電筒一樣發光照明',
          '能感應其他生物的微弱生物電場',
          '用來儲存額外的氧氣',
        ],
        correctIndex: 1,
        hint: '生物的心跳與肌肉跳動都會產生一種看不見的能量訊號喔！',
        explanation:
          '即使獵物躲在海底沙層或混濁水域中，大白鯊也能透過勞倫氏壺腹感應心跳與肌肉產生的微弱電流，精準掌握周遭環境。',
      },
      {
        id: 'shark-q3',
        categoryLabel: '環境危機應用',
        question: '為什麼大白鯊被過度捕撈後，族群數量極難恢復？',
        options: [
          '因為繁殖速度極快、數量太多',
          '因為成熟慢且胎數少，又遭魚翅與誤捕威脅',
          '因為每年都會集體爬上陸地',
        ],
        correctIndex: 1,
        hint: '大白鯊要花十幾年才長大成年，一次能生的寶寶數量並不多！',
        explanation:
          '大白鯊生長緩慢、需十多年才具備繁殖力，且每胎幼鯊極少。拒絕食用魚翅並減少遠洋延繩釣混獲，才能保護這位海洋守護者！',
        sceneImagePath: SCENE_IMAGES.habitat,
      },
    ],
    oilImpactNote:
      '油污毒素會透過小魚與海豹一路向上累積到大白鯊體內（生物放大作用），傷害牠的肝臟功能與敏銳的電場感官。',
    oilPreventionNote:
      '落實海上貨輪航道監控、建立快速除油污應變機制，並減少塑膠與石化燃料消耗，能從源頭降低漏油事故風險。',
    warmingImpactNote:
      '海水升溫會改變洋流與魚群遷徙路線，迫使大白鯊游向陌生的海域追尋食物，消耗大量能量並增加擱淺與衝突風險。',
    overfishingImpactNote:
      '魚翅貿易與遠洋延繩釣混獲讓全球鯊魚大幅減少；當頂級掠食者消失，整個海洋食物網將失去控制而崩解。',
  },
  {
    id: 'dolphin',
    name: '白海豚',
    englishName: 'Indo-Pacific Humpback Dolphin',
    scientificName: 'Sousa chinensis',
    imagePath: '/assets/aistudio/_________-3_6b3907aa.png',
    tagline: '台灣西海岸的粉紅海洋精靈',
    habitat: '淺海河口、台灣西部近岸水域',
    trait: '幼年深灰、成年後呈現白色甚至粉紅色，極度依賴聲納回聲定位',
    primaryColor: '#F472B6',
    accentColor: '#FDA4AF',
    skill: {
      id: 'sonar',
      name: '聲波探測',
      effectText: '提前顯示未來3秒的障礙位置',
      durationSec: 3,
      cooldownSec: 8,
    },
    quiz: [
      {
        id: 'dolphin-q1',
        categoryLabel: '基礎知識',
        question: '台灣西岸的中華白海豚為何有時看起來呈現金粉紅色？',
        options: [
          '吃太多紅色的珊瑚礁染色',
          '運動散熱時皮下微血管充血透出粉色',
          '因為被太陽曬傷脫皮',
        ],
        correctIndex: 1,
        hint: '就像人類跑步臉會紅通通一樣，跟體溫調節與血管有關喔！',
        explanation:
          '白海豚出生時為深灰色，成年後色素消退變白；當牠快速游泳散熱時，皮膚表層微血管擴張充血，就會呈現夢幻的粉紅色！',
      },
      {
        id: 'dolphin-q2',
        categoryLabel: '生態習性',
        question: '白海豚在混濁的河口淺海中，主要靠什麼找路與覓食？',
        options: [
          '發射高頻聲波進行「回聲定位」',
          '用胸鰭摸索海床石頭',
          '等夜光藻發亮才看得見',
        ],
        correctIndex: 0,
        hint: '海豚就像自備聲納系統一樣，會發出聲波聽回音判斷距離！',
        explanation:
          '白海豚發出高頻喀噠聲並接收反彈回音，在腦中描繪出立體海底地圖。因此海上的工程與船隻噪音會嚴重干擾牠們生活。',
      },
      {
        id: 'dolphin-q3',
        categoryLabel: '環境危機應用',
        question: '台灣的中華白海豚目前面臨最迫切的生存危機是什麼？',
        options: [
          '數量超過一萬隻完全不缺棲地',
          '西岸族群僅剩數十隻，急需守護近岸棲地',
          '可以輕鬆搬到淡水溪流生活',
        ],
        correctIndex: 1,
        hint: '牠們只住在台灣西部水深 30 公尺以內的近海，數量其實非常稀少！',
        explanation:
          '台灣白海豚受海岸開發、水質污染、海底噪音與近岸流刺網威脅，族群僅剩數十隻，已被列為極度瀕危的重要保育物種。',
        sceneImagePath: SCENE_IMAGES.habitat,
      },
    ],
    oilImpactNote:
      '白海豚活動在離岸不遠的河口淺海，漏油會立刻阻礙牠們水面換氣，並毒害近岸魚蝦使牠們找不到乾淨食物。',
    oilPreventionNote:
      '加強沿海工業區廢水與港區油污監測、確保港灣船舶依規定回收廢機油，是守護近岸白海豚棲地的重要防線。',
    warmingImpactNote:
      '氣候變遷帶來的極端強降雨與暖化會急劇改變河口鹽度與魚群數量，讓本就稀少的白海豚面臨雙重生存壓力。',
    overfishingImpactNote:
      '近岸流刺網不僅搶走白海豚的魚類食物，更常造成白海豚被網具割傷或纏繞溺水；發現擱淺鯨豚請立即通報海巡 118！',
  },
  {
    id: 'flyingfish',
    name: '飛魚',
    englishName: 'Flying Fish',
    scientificName: 'Exocoetidae',
    imagePath: '/assets/aistudio/_______-4_0890ddcc.png',
    tagline: '乘風滑翔海面的銀藍翼者',
    habitat: '熱帶與亞熱帶表層開放水域（如台灣蘭嶼周邊黑潮）',
    trait: '展開寬大如翅膀的胸鰭，可在海面上滑翔超過數十公尺躲避天敵',
    primaryColor: '#0EA5E9',
    accentColor: '#38BDF8',
    skill: {
      id: 'glide',
      name: '躍出滑翔',
      effectText: '2秒內避開部分水下障礙',
      durationSec: 2,
      cooldownSec: 8,
    },
    quiz: [
      {
        id: 'flyingfish-q1',
        categoryLabel: '基礎知識',
        question: '飛魚躍出水面在空中移動，其實是利用哪種方式？',
        options: [
          '像麻雀一樣不斷拍動胸鰭',
          '展開寬大胸鰭借氣流進行「滑翔」',
          '把空氣吸進肚子裡當熱氣球',
        ],
        correctIndex: 1,
        hint: '就像紙飛機一樣，飛魚在空中並沒有一直拍翅膀喔！',
        explanation:
          '飛魚先在水中高速衝刺、擺尾躍出水面，再張開寬大的胸鰭當作滑翔翼，藉著海面風勢滑翔數十至上百公尺！',
      },
      {
        id: 'flyingfish-q2',
        categoryLabel: '生態習性',
        question: '飛魚為什麼經常成群躍出水面滑翔？',
        options: [
          '為了躲避鬼頭刀、鮪魚等水下天敵',
          '為了飛到海岸樹上築巢',
          '因為牠們用肺部呼吸空氣',
        ],
        correctIndex: 0,
        hint: '海面下有許多游得飛快的大型肉食魚類正在追捕牠們！',
        explanation:
          '面對水下鬼頭刀與鮪魚的追擊，飛魚會瞬間衝出水面進入空氣中滑翔，藉此甩開無法離開水面的掠食者。',
      },
      {
        id: 'flyingfish-q3',
        categoryLabel: '環境危機應用',
        question: '台灣蘭嶼達悟族的「飛魚季」文化傳達了什麼保育智慧？',
        options: [
          '全年無休使用流刺網大量捕撈',
          '依季節規範捕撈與休養，實踐永續共存',
          '把飛魚卵全部撈光販售',
        ],
        correctIndex: 1,
        hint: '在特定月份結束捕撈，是為了讓海洋生命有機會休息與繁殖！',
        explanation:
          '達悟族文化在飛魚季期間遵守傳統規範、只取所需，並在季節結束後停止捕捉，讓魚群得以繁衍，展現人與海洋永續共存的智慧。',
        sceneImagePath: SCENE_IMAGES.warming,
      },
    ],
    oilImpactNote:
      '飛魚生活在海水最表層，海面油污會直接沾黏牠寬大的胸鰭，使牠失去滑翔逃生能力並吸入有毒油氣。',
    oilPreventionNote:
      '透過衛星遙測即時監控遠洋航道油污、嚴格執行海上廢油回收管理，能避免表層洄游魚類棲地遭到破壞。',
    warmingImpactNote:
      '飛魚跟隨黑潮溫暖洋流洄游；全球暖化會改變黑潮水溫與浮游生物分佈，直接影響飛魚繁殖季節與迴游數量。',
    overfishingImpactNote:
      '在產卵期使用高強度集魚燈與細網目大量撈捕飛魚及魚卵，會切斷遠洋大型魚類的食物鏈，影響整個海洋資源永續。',
  },
  {
    id: 'clownfish',
    name: '小丑魚',
    englishName: 'Clownfish',
    scientificName: 'Amphiprioninae',
    imagePath: '/assets/aistudio/__________9c13d1f5.png',
    tagline: '珊瑚礁與海葵的共生守護者',
    habitat: '熱帶淺海珊瑚礁與海葵群落',
    trait: '體表擁有特殊黏液保護，能與有毒刺絲胞的海葵互利共生',
    primaryColor: '#F97316',
    accentColor: '#FB923C',
    skill: {
      id: 'shrink',
      name: '靈巧閃避',
      effectText: '3秒內縮小碰撞範圍40%',
      durationSec: 3,
      cooldownSec: 8,
    },
    quiz: [
      {
        id: 'clownfish-q1',
        categoryLabel: '基礎知識',
        question: '小丑魚躲在有毒的海葵觸手裡，為什麼不會被刺傷？',
        options: [
          '因為牠身上長著堅硬鐵甲',
          '體表特殊黏液不會觸發海葵刺絲胞',
          '因為海葵白天都在睡覺',
        ],
        correctIndex: 1,
        hint: '這層秘密武器包覆在小丑魚光滑的皮膚表面喔！',
        explanation:
          '小丑魚皮膚表面有一層特殊的保護性黏液，讓海葵誤以為觸碰到自己而不會發射毒刺，雙方成為互利共生的好夥伴。',
      },
      {
        id: 'clownfish-q2',
        categoryLabel: '生態習性',
        question: '小丑魚與海葵「互利共生」時，小丑魚會為海葵做什麼？',
        options: [
          '替海葵趕走掠食者並清理殘渣',
          '幫海葵搬家到淡水河流',
          '把海葵的觸手全部剪掉',
        ],
        correctIndex: 0,
        hint: '海葵提供安全的家，小丑魚則扮演「守門員兼清潔工」！',
        explanation:
          '海葵用毒刺保護小丑魚不被大魚吃掉，小丑魚則會驅趕想咬海葵的小魚、清除髒污並帶來水流氧氣，彼此互相幫忙。',
      },
      {
        id: 'clownfish-q3',
        categoryLabel: '環境危機應用',
        question: '當海水暖化造成珊瑚與海葵「白化」時，小丑魚會如何？',
        options: [
          '變得更強壯完全不受影響',
          '失去共生家園庇護，生存與繁殖大受威脅',
          '可以立刻改住到深海海溝',
        ],
        correctIndex: 1,
        hint: '小丑魚幾乎離不開海葵，一旦海葵白化死亡會發生什麼事？',
        explanation:
          '海葵與珊瑚一樣依賴共生藻提供養分。海水過熱導致白化死亡後，小丑魚失去藏身處極易被吃掉，所以減碳降溫非常關鍵！',
        sceneImagePath: SCENE_IMAGES.coral,
      },
    ],
    oilImpactNote:
      '淺海珊瑚礁若被油污覆蓋，會阻擋共生藻需要的陽光並毒害海葵觸手，使小丑魚的家園在短時間內崩解。',
    oilPreventionNote:
      '嚴格管制沿岸港灣油污排放、選用海洋友善生活用品並減少石化消耗，能幫淺海珊瑚礁留住乾淨的水質。',
    warmingImpactNote:
      '海水只要持續升溫 1–2°C 就可能引發珊瑚與海葵白化；對高度依賴海葵的小丑魚而言，這等同於整個家園消失！',
    overfishingImpactNote:
      '不當捕捉野生小丑魚作為觀賞魚（甚至使用毒藥捕魚），會一次摧毀珊瑚礁與無數小生命。支持人工繁養與保育才是正解！',
  },
  {
    id: 'whale',
    name: '抹香鯨',
    englishName: 'Sperm Whale',
    scientificName: 'Physeter macrocephalus',
    imagePath: '/assets/aistudio/_________-5_3937c49d.png',
    tagline: '潛入深淵的海洋固碳巨人',
    habitat: '全球深海海域與台灣花蓮外海深水區',
    trait: '地球上腦部最大的動物，能閉氣潛入 2,000 公尺深海獵食大王烏賊',
    primaryColor: '#3B82F6',
    accentColor: '#60A5FA',
    skill: {
      id: 'dive',
      name: '深海潛行',
      effectText: '3秒內避開部分淺水區障礙',
      durationSec: 3,
      cooldownSec: 10,
    },
    quiz: [
      {
        id: 'whale-q1',
        categoryLabel: '基礎知識',
        question: '抹香鯨最厲害的深海潛水能力可以潛到多深？',
        options: [
          '超過 1,000 至 2,000 公尺的漆黑深海',
          '只能在水深 5 公尺的沙灘旁',
          '像飛魚一樣飛上天空',
        ],
        correctIndex: 0,
        hint: '抹香鯨是大王烏賊的天敵，必須潛到非常深的海底才找得到獵物！',
        explanation:
          '抹香鯨是深海潛水冠軍，可閉氣超過一小時，潛入超過 1,000 公尺深的漆黑海域，用響亮的生物聲納尋找大王烏賊。',
      },
      {
        id: 'whale-q2',
        categoryLabel: '生態習性',
        question: '為什麼科學家稱鯨魚是對抗地球暖化的「固碳英雄」？',
        options: [
          '牠們會把海底煤炭挖出來',
          '體內儲存碳且排泄物能滋養浮游植物吸碳',
          '會用嘴巴吹出冷氣降溫',
        ],
        correctIndex: 1,
        hint: '這叫做「鯨泵效應」，跟浮游植物成長吸收二氧化碳有關！',
        explanation:
          '抹香鯨在深海吃飽後回到海面排便，提供富含鐵與氮的養分給浮游植物，幫助海洋吸收大量二氧化碳，是減緩暖化的幕後功臣。',
      },
      {
        id: 'whale-q3',
        categoryLabel: '環境危機應用',
        question: '研究人員在擱淺抹香鯨的胃裡，最常發現哪種致命垃圾？',
        options: [
          '數十公斤的塑膠袋與廢棄漁網',
          '閃閃發光的金色貝殼',
          '深海發光水母',
        ],
        correctIndex: 0,
        hint: '這些人類丟棄的物品無法被胃消化，會讓鯨魚誤以為吃飽而餓死！',
        explanation:
          '多起抹香鯨擱淺解剖中，胃裡都塞滿數十公斤塑膠袋與幽靈漁網。從生活中減塑與不亂丟垃圾，能真正救牠們一命。',
        sceneImagePath: SCENE_IMAGES.plastic,
      },
    ],
    oilImpactNote:
      '抹香鯨需要浮上海面換氣，表層原油會刺激牠的呼吸道與皮膚，毒素也會順著深海食物鏈影響幼鯨發育。',
    oilPreventionNote:
      '強化遠洋船舶安全與油污追蹤系統、推動乾淨再生能源轉型，能大幅減少海洋石油污染帶來的連鎖生態傷害。',
    warmingImpactNote:
      '海水升溫會打亂深海溫鹽環流與大王烏賊的棲息分佈，同時降低表層浮游植物生長效率，削弱海洋固碳能力。',
    overfishingImpactNote:
      '大型廢棄漁網纏繞、高速航行船隻撞擊以及水下噪音干擾聲納通訊，是現代大型鯨豚最常遭遇的人類活動危機。',
  },
];

export const STAGE_EDUCATIONAL_DEBRIEFS = {
  oil: {
    title: '認識石油污染的危害與預防方法',
    summary:
      '海上漏油事故或船隻違法排油會在海面形成厚重油膜，不僅阻斷陽光與氧氣交換，有毒物質還會沿著食物鏈長期殘留。',
    impacts: [
      {
        title: '阻斷陽光與溶氧',
        detail: '油膜遮蔽陽光使浮游植物無法行光合作用，海水溶氧下降導致生物窒息。',
      },
      {
        title: '黏附體表與中毒',
        detail: '原油黏住換氣孔、魚鰓與海鳥羽毛，造成失溫、呼吸困難與器官中毒。',
      },
      {
        title: '如何預防海洋油污',
        detail: '落實船舶安全檢查、嚴禁偷排廢油，並在生活中節能減碳降低石化運輸量。',
      },
    ],
  },
  warming: {
    title: '為什麼「海洋升溫」會威脅所有海洋生命？',
    summary:
      '本關設定 30°C 作為遊戲警戒線，但實際上不同海洋生物的耐熱上限各不相同！例如許多珊瑚與冷水魚類，只要水溫異常升高 1～2°C 就會出現嚴重熱壓力。',
    impacts: [
      {
        title: '不是所有生物都能忍到 30°C',
        detail: '珊瑚、海葵與深海冷水生物對溫度極度敏感，長期偏高就會白化或遷徙失敗。',
      },
      {
        title: '高溫會減少水中氧氣',
        detail: '水溫越熱能溶解的氧氣越少，海洋生物更容易疲勞與缺氧。',
      },
      {
        title: '減碳需要長期累積',
        detail: '節電與搭乘大眾運輸能減少溫室氣體，雖不會讓海水瞬間降溫，卻能守住未來！',
      },
    ],
  },
  overfishing: {
    title: '認識「過度捕撈」與正確的海洋救援觀念',
    summary:
      '大型底拖網、長距離延繩釣與遺失在海中的幽靈漁網，常以超過海洋恢復力的速度捕撈魚群，並誤傷海龜、鯨豚與鯊魚。',
    impacts: [
      {
        title: '底拖網與混獲傷害',
        detail: '拖網會摧毀海床珊瑚與海草床，無差別漁具更會誤捕非目標的保育類生物。',
      },
      {
        title: '幽靈漁網持續漂流',
        detail: '遺失的塑膠漁網會在海中持續纏繞生物數十年，成為隱形海底陷阱。',
      },
      {
        title: '遇到受困海洋生物怎麼辦？',
        detail: '現實中發現擱淺或受困生物，應撥打 118 海巡專線通報專業救援單位，切勿自行下水拉扯，以免造成二次傷害或自身危險！',
      },
    ],
  },
};

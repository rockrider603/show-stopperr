/* AFTERGLOW - curated demo catalogue
   Focus: Korean, Japanese and Thai series/films, Boys' Love, and books.
   Metadata is community-compiled for demonstration. Availability varies by
   region and changes over time - always verify on the linked service.
   Where a fact was uncertain, the field was omitted rather than invented. */

window.AFTERGLOW_DATA = {
  meta: {
    brand: "SHOW STOPPER",
    tagline: "Where every story leaves something behind.",
    disclaimer:
      "A curated demo catalogue. Titles, creators and genres are real; platform notes are community-compiled and may change by region. No ratings or release claims are invented - missing fields were omitted. Cover art is original procedural illustration, not official posters."
  },

  heroIds: ["queen-of-tears", "eternal-love", "bad-buddy"],

  heroLines: [
    "A marriage on the brink, and a love that refuses to be buried.",
    "Three lifetimes, one promise, and a love that keeps finding its way back.",
    "Rival families, one dorm, and bickering that slowly turns tender."
  ],


  /* On-screen pairings only. Actors are listed as performers; nothing here
     describes their private lives. Characters belong to the named title. */
  pairings: [
    {
      id: "hyun-bin-son-ye-jin",
      actors: ["Hyun Bin", "Son Ye-jin"],
      entries: [{ titleId: "crash-landing-on-you", characters: ["Ri Jeong-hyeok", "Yoon Se-ri"] }]
    },
    {
      id: "gong-yoo-kim-go-eun",
      actors: ["Gong Yoo", "Kim Go-eun"],
      entries: [{ titleId: "goblin", characters: ["Kim Shin", "Ji Eun-tak"] }]
    },
    {
      id: "kim-soo-hyun-kim-ji-won",
      actors: ["Kim Soo-hyun", "Kim Ji-won"],
      entries: [{ titleId: "queen-of-tears", characters: ["Baek Hyun-woo", "Hong Hae-in"] }]
    },
    {
      id: "byeon-woo-seok-kim-hye-yoon",
      actors: ["Byeon Woo-seok", "Kim Hye-yoon"],
      entries: [{ titleId: "lovely-runner", characters: ["Ryu Sun-jae", "Im Sol"] }]
    },
    {
      id: "bright-win",
      actors: ["Bright Vachirawit", "Win Metawin"],
      entries: [{ titleId: "2gether", characters: ["Sarawat", "Tine"] }]
    },
    {
      id: "ohm-nanon",
      actors: ["Ohm Pawat", "Nanon Korapat"],
      entries: [{ titleId: "bad-buddy", characters: ["Pat", "Pran"] }]
    },
    {
      id: "mile-apo",
      actors: ["Mile Phakphum", "Apo Nattawin"],
      entries: [{ titleId: "kinnporsche", characters: ["Kinn", "Porsche"] }]
    },
    {
      id: "earth-mix",
      actors: ["Earth Pirapat", "Mix Sahaphap"],
      entries: [
        { titleId: "a-tale-of-thousand-stars", characters: ["Phupha", "Tian"] },
        { titleId: "moonlight-chicken", characters: ["Jim", "Wen"] }
      ]
    },
    {
      id: "billkin-pp",
      actors: ["Billkin Putthipong", "PP Krit"],
      entries: [{ titleId: "i-told-sunset-about-you", characters: ["Teh", "Oh-aew"] }]
    },
    {
      id: "park-seo-ham-park-jae-chan",
      actors: ["Park Seo-ham", "Park Jae-chan"],
      entries: [{ titleId: "semantic-error", characters: ["Jang Jae-young", "Chu Sang-woo"] }]
    },
    {
      id: "akaso-machida",
      actors: ["Akaso Eiji", "Machida Keita"],
      entries: [{ titleId: "cherry-magic", characters: ["Adachi", "Kurosawa"] }]
    },
    {
      id: "singto-krist",
      actors: ["Singto Prachaya", "Krist Perawat"],
      entries: [{ titleId: "sotus", characters: ["Kongpob", "Arthit"] }]
    },
    {
      id: "gun-off",
      actors: ["Gun Atthaphan", "Off Jumpol"],
      entries: [{ titleId: "not-me", characters: ["White / Black", "Sean"] }]
    },
    {
      id: "mitsushima-sato",
      actors: ["Mitsushima Hikari", "Sato Takeru"],
      entries: [{ titleId: "first-love", characters: ["Noguchi Yae", "Namiki Harumichi"] }]
    },
    {
      id: "xiao-zhan-wang-yibo",
      actors: ["Xiao Zhan", "Wang Yibo"],
      entries: [{ titleId: "the-untamed", characters: ["Wei Wuxian", "Lan Wangji"] }]
    },
    {
      id: "zhang-zhehan-gong-jun",
      actors: ["Zhang Zhehan", "Gong Jun"],
      entries: [{ titleId: "word-of-honor", characters: ["Zhou Zishu", "Wen Kexing"] }]
    },
    {
      id: "yang-mi-mark-chao",
      actors: ["Yang Mi", "Mark Chao"],
      entries: [{ titleId: "eternal-love", characters: ["Bai Qian", "Ye Hua"] }]
    },
    {
      id: "yang-zi-deng-lun",
      actors: ["Yang Zi", "Deng Lun"],
      entries: [{ titleId: "ashes-of-love", characters: ["Jin Mi", "Xu Feng"] }]
    },
    {
      id: "yu-shuxin-dylan-wang",
      actors: ["Yu Shuxin", "Dylan Wang"],
      entries: [{ titleId: "love-between-fairy-and-devil", characters: ["Xiao Lanhua", "Dongfang Qingcang"] }]
    },
    {
      id: "zhao-lusi-chen-zheyuan",
      actors: ["Zhao Lusi", "Chen Zheyuan"],
      entries: [{ titleId: "hidden-love", characters: ["Sang Zhi", "Duan Jiaxu"] }]
    },
    {
      id: "dilraba-yang-yang",
      actors: ["Dilraba Dilmurat", "Yang Yang"],
      entries: [{ titleId: "you-are-my-glory", characters: ["Qiao Jingjing", "Yu Tu"] }]
    }
  ],

  moods: [
    { id: "butterflies", label: "Butterflies", blurb: "Give me romance.", accent: "#F6CED8" },
    { id: "heartbreak", label: "Heartbreak", blurb: "I want to cry.", accent: "#C6DEEF" },
    { id: "comfort", label: "Comfort", blurb: "Something peaceful.", accent: "#D3E3BC" },
    { id: "adventure", label: "Adventure", blurb: "Take me somewhere else.", accent: "#FAEDAA" },
    { id: "chemistry", label: "Intense chemistry", blurb: "A couple I cannot stop thinking about.", accent: "#F6CED8" },
    { id: "addictive", label: "Addictive", blurb: "One more episode. Just one more.", accent: "#E3D2B2" },
    { id: "bittersweet", label: "Beautifully bittersweet", blurb: "Something that stays with me.", accent: "#F6CED8" },
    { id: "happy-ending", label: "Happy ending", blurb: "I need a little hope.", accent: "#D3E3BC" }
  ],

  /* scope: general | kdrama | cdrama | bl */
  /* scope: general | kdrama | cdrama | bl */
  collections: [
    {
      id: "two-am",
      title: "The 2 AM Collection",
      eyebrow: "COLLECTION · VOL. 01",
      scope: "general",
      description: "Stories that keep you watching long after bedtime - and the books that do the same.",
      note: "For the hours when the plot finally clicks and sleep stops being an option.",
      accent: "#C6DEEF",
      coverId: "squid-game",
      titleIds: ["signal", "kingdom", "the-glory", "squid-game", "alice-in-borderland", "girl-from-nowhere", "omniscient-readers-viewpoint", "solo-leveling"]
    },
    {
      id: "love-another-lifetime",
      title: "Love in Another Lifetime",
      eyebrow: "COLLECTION · VOL. 02",
      scope: "general",
      description: "Destiny, reincarnation and romance that outlives its era.",
      note: "For when you want the love story to be older than the people living it.",
      accent: "#E3D2B2",
      coverId: "goblin",
      titleIds: ["goblin", "hotel-del-luna", "moon-lovers", "heaven-officials-blessing", "grandmaster-of-demonic-cultivation", "eternal-love", "ashes-of-love", "love-between-fairy-and-devil"]
    },
    {
      id: "green-flag",
      title: "The Green Flag Collection",
      eyebrow: "COLLECTION · VOL. 03",
      scope: "general",
      description: "Relationships built on respect, communication and care.",
      note: "Softness is not the absence of stakes - these stories earn their warmth.",
      accent: "#D3E3BC",
      coverId: "reply-1988",
      titleIds: ["reply-1988", "attorney-woo", "2gether", "hidden-love", "you-are-my-glory"]
    },
    {
      id: "chemistry-department",
      title: "The Chemistry Department",
      eyebrow: "COLLECTION · VOL. 04",
      scope: "general",
      description: "Couples whose glances do the talking.",
      note: "A study in eye contact, timing and the spaces between lines.",
      accent: "#F6CED8",
      coverId: "bad-buddy",
      titleIds: ["crash-landing-on-you", "queen-of-tears", "lovely-runner", "bad-buddy", "kinnporsche", "2gether", "semantic-error", "cherry-magic", "eternal-love", "the-untamed"]
    },
    {
      id: "beautifully-broken",
      title: "Beautifully Broken",
      eyebrow: "COLLECTION · VOL. 05",
      scope: "general",
      description: "Emotional stories that stay with you longer than they should.",
      note: "Keep the tissues nearby and the lights low.",
      accent: "#F6CED8",
      coverId: "goblin",
      titleIds: ["goblin", "my-mister", "the-glory", "moon-lovers", "word-of-honor", "ashes-of-love"]
    },
    {
      id: "little-sunshine",
      title: "A Little Bit of Sunshine",
      eyebrow: "COLLECTION · VOL. 06",
      scope: "general",
      description: "Warm, lighthearted comfort watches for when the world is loud.",
      accent: "#FAEDAA",
      coverId: "reply-1988",
      titleIds: ["reply-1988", "attorney-woo", "lovely-runner", "2gether", "cherry-magic", "hidden-love", "before-the-coffee-gets-cold"]
    },
    {
      id: "slow-burn-society",
      title: "The Slow Burn Society",
      eyebrow: "COLLECTION · VOL. 07",
      scope: "general",
      description: "Stories where every glance matters and patience is rewarded.",
      accent: "#C6DEEF",
      coverId: "my-mister",
      titleIds: ["my-mister", "twenty-five-twenty-one", "i-told-sunset-about-you", "word-of-honor", "story-of-minglan"]
    },
    {
      id: "between-the-lines",
      title: "Between the Lines",
      eyebrow: "COLLECTION · VOL. 08",
      scope: "bl",
      description: "A reading list for the BL shelf - from danmei epics to quiet contemporary romance.",
      accent: "#F6CED8",
      coverId: "heaven-officials-blessing",
      titleIds: ["heaven-officials-blessing", "grandmaster-of-demonic-cultivation", "husky-white-cat-shizun", "song-of-achilles", "red-white-royal-blue"]
    },
    {
      id: "tokyo-rain",
      title: "Tokyo Rain",
      eyebrow: "COLLECTION · VOL. 09",
      scope: "general",
      description: "Quiet Japanese stories for grey afternoons.",
      accent: "#C6DEEF",
      coverId: "first-love",
      titleIds: ["first-love", "midnight-diner", "shoplifters", "kotaro-lives-alone", "convenience-store-woman", "before-the-coffee-gets-cold"]
    },
    {
      id: "bangkok-heat",
      title: "Bangkok Heat",
      eyebrow: "COLLECTION · VOL. 10",
      scope: "general",
      description: "Thai stories with sun, salt and stubborn hearts.",
      accent: "#FAEDAA",
      coverId: "kinnporsche",
      titleIds: ["bad-buddy", "kinnporsche", "i-told-sunset-about-you", "a-tale-of-thousand-stars", "moonlight-chicken", "2gether", "sotus", "not-me"]
    },
    {
      id: "seoul-after-dark",
      title: "Seoul After Dark",
      eyebrow: "K-DRAMA · VOL. 01",
      scope: "kdrama",
      description: "City lights, rain, warm cafés and contemporary Korean romance.",
      accent: "#D3E3BC",
      coverId: "crash-landing-on-you",
      titleIds: ["crash-landing-on-you", "my-mister", "itaewon-class", "queen-of-tears", "reply-1988"]
    },
    {
      id: "first-love-lasting",
      title: "First Love, Lasting Memories",
      eyebrow: "K-DRAMA · VOL. 02",
      scope: "kdrama",
      description: "The ones that made ordinary moments feel like the whole world.",
      accent: "#F6CED8",
      coverId: "twenty-five-twenty-one",
      titleIds: ["twenty-five-twenty-one", "reply-1988", "lovely-runner", "moon-lovers", "goblin"]
    },
    {
      id: "comfort-watchlist",
      title: "The Comfort Watchlist",
      eyebrow: "K-DRAMA · VOL. 03",
      scope: "kdrama",
      description: "Gentle stories for tired days.",
      accent: "#D3E3BC",
      coverId: "reply-1988",
      titleIds: ["reply-1988", "attorney-woo", "move-to-heaven", "twenty-five-twenty-one"]
    },
    {
      id: "weekend-binge",
      title: "The Perfect Weekend Binge",
      eyebrow: "K-DRAMA · VOL. 04",
      scope: "kdrama",
      description: "Tight pacing, big hooks and one more episode.",
      accent: "#C6DEEF",
      coverId: "squid-game",
      titleIds: ["squid-game", "kingdom", "signal", "the-glory"]
    },
    {
      id: "strong-female-leads",
      title: "Strong Female Leads",
      eyebrow: "K-DRAMA · VOL. 05",
      scope: "kdrama",
      description: "Women who carry their own stories - and the screen with them.",
      accent: "#D3E3BC",
      coverId: "the-glory",
      titleIds: ["the-glory", "attorney-woo", "queen-of-tears", "hotel-del-luna", "twenty-five-twenty-one"]
    },
    {
      id: "unforgettable-second-leads",
      title: "The Unforgettable Second Lead",
      eyebrow: "K-DRAMA · VOL. 06",
      scope: "kdrama",
      description: "The characters who stole the scene, if not the ending.",
      accent: "#F6CED8",
      coverId: "reply-1988",
      titleIds: ["reply-1988", "moon-lovers", "queen-of-tears", "hotel-del-luna"]
    },
    {
      id: "best-slow-burns",
      title: "The Best Slow Burns",
      eyebrow: "K-DRAMA · VOL. 07",
      scope: "kdrama",
      description: "Every glance matters.",
      accent: "#C6DEEF",
      coverId: "my-mister",
      titleIds: ["my-mister", "reply-1988", "twenty-five-twenty-one", "moon-lovers"]
    },
    {
      id: "rewatch-ritual",
      title: "The Rewatch Ritual",
      eyebrow: "K-DRAMA · VOL. 08",
      scope: "kdrama",
      description: "The dramas people return to again and again.",
      accent: "#FAEDAA",
      coverId: "goblin",
      titleIds: ["goblin", "reply-1988", "crash-landing-on-you", "attorney-woo", "lovely-runner"]
    },
    {
      id: "immortal-love",
      title: "Immortal Love",
      eyebrow: "C-DRAMA · VOL. 01",
      scope: "cdrama",
      description: "Immortality, destiny and reincarnation across a thousand lifetimes.",
      accent: "#E3D2B2",
      coverId: "eternal-love",
      titleIds: ["eternal-love", "ashes-of-love", "love-between-fairy-and-devil", "the-untamed"]
    },
    {
      id: "across-the-dynasties",
      title: "Across the Dynasties",
      eyebrow: "C-DRAMA · VOL. 02",
      scope: "cdrama",
      description: "Historical romance from palace halls to moonlit gardens.",
      accent: "#FAEDAA",
      coverId: "story-of-yanxi-palace",
      titleIds: ["story-of-yanxi-palace", "story-of-minglan", "ruyi-royal-love", "nirvana-in-fire", "rise-of-phoenixes"]
    },
    {
      id: "wuxia-chronicles",
      title: "The Wuxia Chronicles",
      eyebrow: "C-DRAMA · VOL. 03",
      scope: "cdrama",
      description: "Martial arts, honour and adventure on the road.",
      accent: "#A9C49A",
      coverId: "word-of-honor",
      titleIds: ["nirvana-in-fire", "word-of-honor"]
    },
    {
      id: "tales-of-the-palace",
      title: "Tales of the Palace",
      eyebrow: "C-DRAMA · VOL. 04",
      scope: "cdrama",
      description: "Court politics, complicated families and relationships that survive them.",
      accent: "#F6CED8",
      coverId: "ruyi-royal-love",
      titleIds: ["story-of-yanxi-palace", "ruyi-royal-love", "rise-of-phoenixes", "story-of-minglan"]
    },
    {
      id: "mortal-divine",
      title: "Between Mortal and Divine",
      eyebrow: "C-DRAMA · VOL. 05",
      scope: "cdrama",
      description: "Fantasy worlds, impossible love and the space between gods and people.",
      accent: "#E3D2B2",
      coverId: "love-between-fairy-and-devil",
      titleIds: ["eternal-love", "ashes-of-love", "love-between-fairy-and-devil", "guardian"]
    },
    {
      id: "modern-hearts",
      title: "Modern Hearts",
      eyebrow: "C-DRAMA · VOL. 06",
      scope: "cdrama",
      description: "Contemporary Chinese romance for the everyday.",
      accent: "#FAEDAA",
      coverId: "hidden-love",
      titleIds: ["hidden-love", "you-are-my-glory"]
    },
    {
      id: "bl-university",
      title: "University Romance",
      eyebrow: "BETWEEN THE LINES · 01",
      scope: "bl",
      description: "Lecture halls, shared notes and the slow realisation.",
      accent: "#F6CED8",
      coverId: "2gether",
      titleIds: ["2gether", "semantic-error", "kieta-hatsukoi"]
    },
    {
      id: "bl-office",
      title: "Office Romance",
      eyebrow: "BETWEEN THE LINES · 02",
      scope: "bl",
      description: "Desks, deadlines and feelings filed under 'later'.",
      accent: "#F6CED8",
      coverId: "cherry-magic",
      titleIds: ["cherry-magic", "old-fashion-cupcake"]
    },
    {
      id: "bl-friends-lovers",
      title: "Friends to Lovers",
      eyebrow: "BETWEEN THE LINES · 03",
      scope: "bl",
      description: "The terrifying, tender moment a friendship changes shape.",
      accent: "#FAEDAA",
      coverId: "bad-buddy",
      titleIds: ["bad-buddy", "2gether", "i-told-sunset-about-you"]
    },
    {
      id: "bl-enemies-lovers",
      title: "Enemies to Lovers",
      eyebrow: "BETWEEN THE LINES · 04",
      scope: "bl",
      description: "Sparks that start as arguments.",
      accent: "#F6CED8",
      coverId: "semantic-error",
      titleIds: ["semantic-error", "bad-buddy"]
    },
    {
      id: "bl-historical",
      title: "Historical BL",
      eyebrow: "BETWEEN THE LINES · 05",
      scope: "bl",
      description: "Robes, politics and devotion that outlast the era.",
      accent: "#E3D2B2",
      coverId: "word-of-honor",
      titleIds: ["word-of-honor", "the-untamed"]
    },
    {
      id: "bl-slow-burn",
      title: "Slow Burn",
      eyebrow: "BETWEEN THE LINES · 06",
      scope: "bl",
      description: "When the almost is the whole point.",
      accent: "#C6DEEF",
      coverId: "i-told-sunset-about-you",
      titleIds: ["i-told-sunset-about-you", "my-beautiful-man", "word-of-honor"]
    },
    {
      id: "bl-second-chance",
      title: "Second Chance",
      eyebrow: "BETWEEN THE LINES · 07",
      scope: "bl",
      description: "Meeting again, with more history this time.",
      accent: "#D3E3BC",
      coverId: "i-told-sunset-about-you",
      titleIds: ["i-told-sunset-about-you", "moonlight-chicken"]
    },
    {
      id: "bl-coming-of-age",
      title: "Coming of Age",
      eyebrow: "BETWEEN THE LINES · 08",
      scope: "bl",
      description: "Learning who you are, and who you want to be beside.",
      accent: "#F6CED8",
      coverId: "my-beautiful-man",
      titleIds: ["i-told-sunset-about-you", "kieta-hatsukoi", "my-beautiful-man", "bad-buddy"]
    },
    {
      id: "bl-mystery-romance",
      title: "Mystery and Romance",
      eyebrow: "BETWEEN THE LINES · 09",
      scope: "bl",
      description: "A case to solve and a person to trust.",
      accent: "#C6DEEF",
      coverId: "kinnporsche",
      titleIds: ["not-me", "kinnporsche", "the-untamed", "word-of-honor"]
    },
    {
      id: "bl-comfort",
      title: "Comfort Stories",
      eyebrow: "BETWEEN THE LINES · 10",
      scope: "bl",
      description: "Gentle, warm and safe to come back to.",
      accent: "#FAEDAA",
      coverId: "cherry-magic",
      titleIds: ["cherry-magic", "old-fashion-cupcake", "to-my-star", "moonlight-chicken"]
    }
  ],

  titles: [
    /* ---------------- KOREAN ---------------- */
    {
      id: "crash-landing-on-you",
      type: "show",
      title: "Crash Landing on You",
      originalTitle: "사랑의 불시착",
      country: "South Korea",
      language: "Korean",
      year: 2019,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Melodrama", "Comedy"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      collectionIds: ["seoul-after-dark", "chemistry-department"],
      trending: true,
      synopsis:
        "A South Korean heiress is swept into North Korea by a paragliding accident and sheltered by an army captain, forcing the pair to hide her presence while their feelings grow.",
      cast: [
        { actor: "Hyun Bin", role: "Ri Jeong-hyeok" },
        { actor: "Son Ye-jin", role: "Yoon Se-ri" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "goblin",
      type: "show",
      title: "Goblin",
      originalTitle: "도깨비",
      country: "South Korea",
      language: "Korean",
      year: 2016,
      network: "tvN",
      episodes: 16,
      genres: ["Fantasy", "Romance", "Melodrama"],
      bl: false,
      moods: ["bittersweet", "heartbreak"],
      collectionIds: ["love-another-lifetime"],
      trending: true,
      synopsis:
        "A cursed immortal goblin searches for the bride who can end his life, while a grim reaper and a bright young woman become entangled in his long story.",
      cast: [
        { actor: "Gong Yoo", role: "Kim Shin" },
        { actor: "Kim Go-eun", role: "Ji Eun-tak" },
        { actor: "Lee Dong-wook", role: "Grim Reaper" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "reply-1988",
      type: "show",
      title: "Reply 1988",
      originalTitle: "응답하라 1988",
      country: "South Korea",
      language: "Korean",
      year: 2015,
      network: "tvN",
      episodes: 20,
      genres: ["Slice of Life", "Comedy", "Romance", "Family"],
      bl: false,
      moods: ["comfort"],
      collectionIds: ["comfort-watchlist", "seoul-after-dark"],
      synopsis:
        "Five families in one Seoul neighbourhood share the small joys, jokes and worries of the late 1980s, while their children stumble through friendship and first love.",
      cast: [
        { actor: "Lee Hye-ri", role: "Sung Deok-sun" },
        { actor: "Park Bo-gum", role: "Choi Taek" },
        { actor: "Ryu Jun-yeol", role: "Kim Jung-hwan" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "signal",
      type: "show",
      title: "Signal",
      originalTitle: "시그널",
      country: "South Korea",
      language: "Korean",
      year: 2016,
      network: "tvN",
      episodes: 16,
      genres: ["Thriller", "Mystery", "Crime", "Fantasy"],
      bl: false,
      moods: ["addictive"],
      collectionIds: ["two-am"],
      synopsis:
        "A profiler finds an old walkie-talkie that lets him speak with a detective from the past, and together they reopen cases that were never solved.",
      cast: [
        { actor: "Lee Je-hoon", role: "Park Hae-young" },
        { actor: "Kim Hye-soo", role: "Cha Soo-hyun" },
        { actor: "Cho Jin-woong", role: "Lee Jae-han" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "my-mister",
      type: "show",
      title: "My Mister",
      originalTitle: "나의 아저씨",
      country: "South Korea",
      language: "Korean",
      year: 2018,
      network: "tvN",
      episodes: 16,
      genres: ["Drama", "Slice of Life"],
      bl: false,
      moods: ["bittersweet"],
      collectionIds: ["seoul-after-dark"],
      synopsis:
        "A weary middle-aged man and a young woman carrying heavy debt form an unlikely, quiet connection in a Seoul apartment block.",
      cast: [
        { actor: "Lee Sun-kyun", role: "Park Dong-hoon" },
        { actor: "IU", role: "Lee Ji-an" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "hotel-del-luna",
      type: "show",
      title: "Hotel del Luna",
      originalTitle: "호텔 델루나",
      country: "South Korea",
      language: "Korean",
      year: 2019,
      network: "tvN",
      episodes: 16,
      genres: ["Fantasy", "Romance", "Comedy"],
      bl: false,
      moods: ["adventure", "bittersweet"],
      collectionIds: ["love-another-lifetime"],
      synopsis:
        "A hotel for the dead is run by a centuries-old woman who hires a reluctant human manager, and their worlds slowly fold into each other.",
      cast: [
        { actor: "IU", role: "Jang Man-wol" },
        { actor: "Yeo Jin-goo", role: "Gu Chan-sung" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "itaewon-class",
      type: "show",
      title: "Itaewon Class",
      originalTitle: "이태원 클라쓰",
      country: "South Korea",
      language: "Korean",
      year: 2020,
      network: "JTBC",
      episodes: 16,
      genres: ["Drama", "Romance", "Coming of Age"],
      bl: false,
      moods: ["adventure"],
      collectionIds: ["seoul-after-dark"],
      synopsis:
        "After a devastating loss, a young man builds a restaurant business in Itaewon while seeking justice against a powerful food conglomerate.",
      cast: [
        { actor: "Park Seo-joon", role: "Park Sae-ro-yi" },
        { actor: "Kim Da-mi", role: "Jo Yi-seo" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "kingdom",
      type: "show",
      title: "Kingdom",
      originalTitle: "킹덤",
      country: "South Korea",
      language: "Korean",
      year: 2019,
      network: "Netflix",
      episodes: 6,
      genres: ["Historical", "Thriller", "Horror", "Action"],
      bl: false,
      moods: ["addictive"],
      collectionIds: ["two-am"],
      synopsis:
        "In Joseon-era Korea, a mysterious plague turns the dead into ravenous creatures as a crown prince investigates his father's fate.",
      cast: [
        { actor: "Ju Ji-hoon", role: "Crown Prince Lee Chang" },
        { actor: "Bae Doona", role: "Seo-bi" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "squid-game",
      type: "show",
      title: "Squid Game",
      originalTitle: "오징어 게임",
      country: "South Korea",
      language: "Korean",
      year: 2021,
      network: "Netflix",
      episodes: 9,
      genres: ["Thriller", "Survival", "Drama", "Action"],
      bl: false,
      moods: ["addictive"],
      collectionIds: ["two-am"],
      trending: true,
      synopsis:
        "Hundreds of debt-ridden participants compete in deadly children's games for a life-changing prize.",
      cast: [
        { actor: "Lee Jung-jae", role: "Seong Gi-hun" },
        { actor: "Park Hae-soo", role: "Cho Sang-woo" },
        { actor: "Jung Ho-yeon", role: "Kang Sae-byeok" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "move-to-heaven",
      type: "show",
      title: "Move to Heaven",
      originalTitle: "무브 투 헤븐",
      country: "South Korea",
      language: "Korean",
      year: 2021,
      network: "Netflix",
      episodes: 10,
      genres: ["Drama", "Slice of Life"],
      bl: false,
      moods: ["heartbreak", "comfort"],
      collectionIds: [],
      synopsis:
        "A trauma cleaner on the autism spectrum and his ex-convict guardian tidy up the belongings of the dead - and, in the process, tell the stories they left behind.",
      cast: [
        { actor: "Lee Je-hoon", role: "Jo Sang-gu" },
        { actor: "Tang Jun-sang", role: "Han Geu-ru" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "attorney-woo",
      type: "show",
      title: "Extraordinary Attorney Woo",
      originalTitle: "이상한 변호사 우영우",
      country: "South Korea",
      language: "Korean",
      year: 2022,
      network: "ENA",
      episodes: 16,
      genres: ["Legal", "Drama", "Comedy"],
      bl: false,
      moods: ["comfort"],
      collectionIds: ["comfort-watchlist"],
      trending: true,
      synopsis:
        "A brilliant rookie lawyer on the autism spectrum navigates a large Seoul law firm and takes on difficult, often unusual cases.",
      cast: [
        { actor: "Park Eun-bin", role: "Woo Young-woo" },
        { actor: "Kang Tae-oh", role: "Lee Jun-ho" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "twenty-five-twenty-one",
      type: "show",
      title: "Twenty-Five Twenty-One",
      originalTitle: "스물다섯 스물하나",
      country: "South Korea",
      language: "Korean",
      year: 2022,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Coming of Age", "Drama"],
      bl: false,
      moods: ["bittersweet"],
      collectionIds: [],
      synopsis:
        "A fencing prodigy and a young man rebuilding his life meet during the late-1990s financial crisis and grow alongside each other.",
      cast: [
        { actor: "Kim Tae-ri", role: "Na Hee-do" },
        { actor: "Nam Joo-hyuk", role: "Baek Yi-jin" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "the-glory",
      type: "show",
      title: "The Glory",
      originalTitle: "더 글로리",
      country: "South Korea",
      language: "Korean",
      year: 2022,
      network: "Netflix",
      episodes: 16,
      genres: ["Thriller", "Drama", "Revenge"],
      bl: false,
      moods: ["addictive", "heartbreak"],
      collectionIds: ["two-am"],
      synopsis:
        "A woman who survived brutal school bullying becomes a teacher while methodically plotting revenge on her tormentors.",
      cast: [
        { actor: "Song Hye-kyo", role: "Moon Dong-eun" },
        { actor: "Lee Do-hyun", role: "Joo Yeo-jeong" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "queen-of-tears",
      type: "show",
      title: "Queen of Tears",
      originalTitle: "눈물의 여왕",
      country: "South Korea",
      language: "Korean",
      year: 2024,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Melodrama", "Comedy"],
      bl: false,
      moods: ["butterflies", "heartbreak"],
      collectionIds: ["seoul-after-dark", "chemistry-department"],
      trending: true,
      synopsis:
        "A married couple on the edge of divorce - he from a rural legal family, she an heiress - rediscover their bond amid a corporate crisis.",
      cast: [
        { actor: "Kim Soo-hyun", role: "Baek Hyun-woo" },
        { actor: "Kim Ji-won", role: "Hong Hae-in" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "lovely-runner",
      type: "show",
      title: "Lovely Runner",
      originalTitle: "선재 업고 튀어",
      country: "South Korea",
      language: "Korean",
      year: 2024,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Fantasy", "Comedy"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      collectionIds: ["chemistry-department"],
      trending: true,
      synopsis:
        "A devoted fan travels back in time to save the life of the idol-turned-actor she admires.",
      cast: [
        { actor: "Byeon Woo-seok", role: "Ryu Sun-jae" },
        { actor: "Kim Hye-yoon", role: "Im Sol" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "semantic-error",
      type: "show",
      title: "Semantic Error",
      originalTitle: "시맨틱 에러",
      country: "South Korea",
      language: "Korean",
      year: 2022,
      network: "Watcha",
      episodes: 8,
      genres: ["Romance", "Comedy", "Drama"],
      bl: true,
      moods: ["chemistry"],
      collectionIds: ["chemistry-department"],
      synopsis:
        "A rigid computer science student and a rebellious design student clash over a group project, then keep colliding outside it.",
      cast: [
        { actor: "Park Seo-ham", role: "Jang Jae-young" },
        { actor: "Park Jae-chan", role: "Chu Sang-woo" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "to-my-star",
      type: "show",
      title: "To My Star",
      country: "South Korea",
      language: "Korean",
      year: 2021,
      episodes: 9,
      genres: ["Romance", "Drama"],
      bl: true,
      moods: ["chemistry", "comfort"],
      collectionIds: [],
      synopsis:
        "A famous actor and a quiet chef end up as housemates, and their opposite personalities slowly draw them together.",
      cast: [
        { actor: "Son Woo-hyun", role: "Kang Seo-joon" },
        { actor: "Kim Kang-min", role: "Han Ji-woo" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "moon-lovers",
      type: "show",
      title: "Moon Lovers: Scarlet Heart Ryeo",
      originalTitle: "달의 연인 – 보보경심 려",
      country: "South Korea",
      language: "Korean",
      year: 2016,
      network: "SBS",
      episodes: 20,
      genres: ["Historical", "Romance", "Melodrama", "Fantasy"],
      bl: false,
      moods: ["heartbreak"],
      collectionIds: ["love-another-lifetime"],
      synopsis:
        "A modern woman wakes in Goryeo-era Korea and becomes entangled with the princes fighting for the throne.",
      cast: [
        { actor: "Lee Joon-gi", role: "Wang So" },
        { actor: "IU", role: "Go Ha-jin / Hae Soo" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },

    /* ---------------- CHINESE ---------------- */
    {
      id: "eternal-love",
      type: "show",
      title: "Eternal Love",
      originalTitle: "三生三世十里桃花",
      country: "China",
      language: "Chinese",
      year: 2017,
      episodes: 58,
      genres: ["Xianxia", "Fantasy", "Romance", "Historical"],
      bl: false,
      moods: ["butterflies", "heartbreak"],
      synopsis:
        "A fox immortal and a celestial prince fall in love across three lifetimes of mistaken identity, sacrifice and memory.",
      cast: [
        { actor: "Yang Mi", role: "Bai Qian" },
        { actor: "Mark Chao", role: "Ye Hua" }
      ],
      availability: []
    },
    {
      id: "ashes-of-love",
      type: "show",
      title: "Ashes of Love",
      originalTitle: "香蜜沉沉烬如霜",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 63,
      genres: ["Xianxia", "Romance", "Fantasy", "Historical"],
      bl: false,
      moods: ["heartbreak", "butterflies"],
      synopsis:
        "A sheltered flower fairy, raised without the ability to love, is caught between two heavenly brothers as war and destiny close in.",
      cast: [
        { actor: "Yang Zi", role: "Jin Mi" },
        { actor: "Deng Lun", role: "Xu Feng" }
      ],
      availability: []
    },
    {
      id: "the-untamed",
      type: "show",
      title: "The Untamed",
      originalTitle: "陈情令",
      country: "China",
      language: "Chinese",
      year: 2019,
      network: "Tencent Video",
      episodes: 50,
      genres: ["Xianxia", "Mystery", "Historical", "Fantasy"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      trending: true,
      synopsis:
        "A carefree cultivator resurfaces after death in a new body and reopens the mystery that turned the cultivation world against him, alongside the stoic Lan Wangji.",
      cast: [
        { actor: "Xiao Zhan", role: "Wei Wuxian" },
        { actor: "Wang Yibo", role: "Lan Wangji" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "story-of-yanxi-palace",
      type: "show",
      title: "Story of Yanxi Palace",
      originalTitle: "延禧攻略",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 70,
      genres: ["Palace", "Historical", "Drama", "Romance"],
      bl: false,
      moods: ["addictive", "adventure"],
      synopsis:
        "A clever embroiderer enters the Forbidden City to uncover her sister's death and rises through the imperial court while navigating its intrigue.",
      cast: [
        { actor: "Wu Jinyan", role: "Wei Yingluo" },
        { actor: "Nie Yuan", role: "Qianlong" }
      ],
      availability: []
    },
    {
      id: "nirvana-in-fire",
      type: "show",
      title: "Nirvana in Fire",
      originalTitle: "琅琊榜",
      country: "China",
      language: "Chinese",
      year: 2015,
      episodes: 54,
      genres: ["Wuxia", "Historical", "Mystery", "Drama"],
      bl: false,
      moods: ["addictive", "bittersweet"],
      synopsis:
        "A strategist returns to the capital under a new identity to clear a wrongly condemned general's name and reshape the imperial succession.",
      cast: [
        { actor: "Hu Ge", role: "Mei Changsu" },
        { actor: "Liu Tao", role: "Mu Nihuang" },
        { actor: "Wang Kai", role: "Prince Jing" }
      ],
      availability: []
    },
    {
      id: "love-between-fairy-and-devil",
      type: "show",
      title: "Love Between Fairy and Devil",
      originalTitle: "苍兰诀",
      country: "China",
      language: "Chinese",
      year: 2022,
      episodes: 36,
      genres: ["Xianxia", "Romance", "Fantasy"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      synopsis:
        "A naive fairy accidentally frees an imprisoned demon lord, and their fates become bound as they travel between realms.",
      cast: [
        { actor: "Yu Shuxin", role: "Xiao Lanhua" },
        { actor: "Dylan Wang", role: "Dongfang Qingcang" }
      ],
      availability: [
        { service: "iQIYI", kind: "stream", source: "official", note: "Original platform - region varies" }
      ]
    },
    {
      id: "word-of-honor",
      type: "show",
      title: "Word of Honor",
      originalTitle: "山河令",
      country: "China",
      language: "Chinese",
      year: 2021,
      episodes: 36,
      genres: ["Wuxia", "Historical", "Romance", "Mystery"],
      bl: true,
      moods: ["chemistry", "bittersweet"],
      synopsis:
        "A former assassin leaves his organisation and crosses paths with a mysterious wanderer as they seek a legendary armoury and reckon with their pasts.",
      cast: [
        { actor: "Zhang Zhehan", role: "Zhou Zishu" },
        { actor: "Gong Jun", role: "Wen Kexing" }
      ],
      availability: []
    },
    {
      id: "joy-of-life",
      type: "show",
      title: "Joy of Life",
      originalTitle: "庆余年",
      country: "China",
      language: "Chinese",
      year: 2019,
      episodes: 46,
      genres: ["Historical", "Fantasy", "Comedy", "Political"],
      bl: false,
      moods: ["adventure", "addictive"],
      synopsis:
        "A young man raised in a distant county returns to the capital of a fictional empire and is pulled into court politics, hidden conspiracies and his own mysterious origins.",
      cast: [
        { actor: "Zhang Ruoyun", role: "Fan Xian" }
      ],
      availability: []
    },
    {
      id: "story-of-minglan",
      type: "show",
      title: "The Story of Minglan",
      originalTitle: "知否知否应是绿肥红瘦",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 73,
      genres: ["Historical", "Family", "Romance", "Slice of Life"],
      bl: false,
      moods: ["comfort", "bittersweet"],
      synopsis:
        "A thoughtfully raised daughter navigates family politics in the Song dynasty and builds her own household with patience and quiet resolve.",
      cast: [
        { actor: "Zhao Liying", role: "Sheng Minglan" },
        { actor: "Feng Shaofeng", role: "Gu Tingye" }
      ],
      availability: []
    },
    {
      id: "guardian",
      type: "show",
      title: "Guardian",
      originalTitle: "镇魂",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 40,
      genres: ["Fantasy", "Mystery", "Modern", "Drama"],
      bl: false,
      moods: ["adventure", "addictive"],
      synopsis:
        "A city investigator and a reserved professor team up against supernatural cases that echo a buried past.",
      cast: [
        { actor: "Bai Yu", role: "Zhao Yunlan" },
        { actor: "Zhu Yilong", role: "Shen Wei" }
      ],
      availability: []
    },
    {
      id: "ruyi-royal-love",
      type: "show",
      title: "Ruyi's Royal Love in the Palace",
      originalTitle: "如懿传",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 87,
      genres: ["Palace", "Historical", "Drama", "Romance"],
      bl: false,
      moods: ["heartbreak", "bittersweet"],
      synopsis:
        "The marriage of Emperor Qianlong and Ruyi slowly unravels amid the rituals and rivalries of the Qing court.",
      cast: [
        { actor: "Zhou Xun", role: "Ruyi" },
        { actor: "Wallace Huo", role: "Qianlong" }
      ],
      availability: []
    },
    {
      id: "rise-of-phoenixes",
      type: "show",
      title: "The Rise of Phoenixes",
      originalTitle: "天盛长歌",
      country: "China",
      language: "Chinese",
      year: 2018,
      episodes: 70,
      genres: ["Historical", "Political", "Romance", "Palace"],
      bl: false,
      moods: ["adventure", "bittersweet"],
      synopsis:
        "A young woman raised as a man enters imperial service and becomes entangled with a calculating prince during a struggle for the throne.",
      cast: [
        { actor: "Chen Kun", role: "Ning Yi" },
        { actor: "Ni Ni", role: "Feng Zhiwei" }
      ],
      availability: []
    },
    {
      id: "hidden-love",
      type: "show",
      title: "Hidden Love",
      originalTitle: "偷偷藏不住",
      country: "China",
      language: "Chinese",
      year: 2023,
      episodes: 25,
      genres: ["Modern", "Romance", "Coming of Age"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      trending: true,
      synopsis:
        "A high-school girl nurses a secret crush on her brother's older friend, and years later they meet again as adults.",
      cast: [
        { actor: "Zhao Lusi", role: "Sang Zhi" },
        { actor: "Chen Zheyuan", role: "Duan Jiaxu" }
      ],
      availability: []
    },
    {
      id: "you-are-my-glory",
      type: "show",
      title: "You Are My Glory",
      originalTitle: "你是我的荣耀",
      country: "China",
      language: "Chinese",
      year: 2021,
      episodes: 32,
      genres: ["Modern", "Romance", "Slice of Life"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      synopsis:
        "A famous actress and an aerospace engineer reconnect through a game they both love, and their old school-day feelings resurface.",
      cast: [
        { actor: "Dilraba Dilmurat", role: "Qiao Jingjing" },
        { actor: "Yang Yang", role: "Yu Tu" }
      ],
      availability: []
    },

    /* ---------------- JAPANESE ---------------- */
    {
      id: "first-love",
      type: "show",
      title: "First Love",
      originalTitle: "First Love 初恋",
      country: "Japan",
      language: "Japanese",
      year: 2022,
      network: "Netflix",
      episodes: 9,
      genres: ["Romance", "Drama"],
      bl: false,
      moods: ["butterflies", "bittersweet"],
      collectionIds: ["tokyo-rain"],
      trending: true,
      synopsis:
        "Two former classmates reconnect with the memories of a first love that shaped their lives, told across different seasons of the heart.",
      cast: [
        { actor: "Mitsushima Hikari", role: "Noguchi Yae" },
        { actor: "Sato Takeru", role: "Namiki Harumichi" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "alice-in-borderland",
      type: "show",
      title: "Alice in Borderland",
      originalTitle: "今際の国のアリス",
      country: "Japan",
      language: "Japanese",
      year: 2020,
      network: "Netflix",
      episodes: 8,
      genres: ["Thriller", "Survival", "Action", "Fantasy"],
      bl: false,
      moods: ["addictive"],
      collectionIds: ["two-am"],
      trending: true,
      synopsis:
        "A group of friends wake in a deserted Tokyo where they must survive deadly games to stay alive.",
      cast: [
        { actor: "Yamazaki Kento", role: "Arisu" },
        { actor: "Tsuchiya Tao", role: "Usagi" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "cherry-magic",
      type: "show",
      title: "Cherry Magic",
      originalTitle: "30歳まで童貞だと魔法使いになれるらしい",
      country: "Japan",
      language: "Japanese",
      year: 2020,
      network: "TV Tokyo",
      episodes: 12,
      genres: ["Romance", "Comedy", "Fantasy"],
      bl: true,
      moods: ["chemistry", "comfort"],
      collectionIds: ["chemistry-department"],
      synopsis:
        "A shy office worker gains the ability to hear others' thoughts after remaining a virgin for thirty years - and discovers a popular colleague's feelings.",
      cast: [
        { actor: "Akaso Eiji", role: "Adachi" },
        { actor: "Machida Keita", role: "Kurosawa" }
      ],
      availability: [
        { service: "Crunchyroll", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "old-fashion-cupcake",
      type: "show",
      title: "Old Fashion Cupcake",
      country: "Japan",
      language: "Japanese",
      year: 2022,
      episodes: 5,
      genres: ["Romance", "Slice of Life"],
      bl: true,
      moods: ["comfort", "chemistry"],
      collectionIds: [],
      synopsis:
        "A manager stuck in routine is pulled out of it by a younger colleague who invites him out for pancakes - and something more.",
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "my-beautiful-man",
      type: "show",
      title: "My Beautiful Man",
      originalTitle: "美しい彼",
      country: "Japan",
      language: "Japanese",
      year: 2021,
      episodes: 6,
      genres: ["Romance", "Drama"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      collectionIds: [],
      synopsis:
        "A quiet, stuttering student and the popular classmate he obsessively admires navigate a lopsided relationship.",
      cast: [
        { actor: "Hagiwara Riku", role: "Hira" },
        { actor: "Yagi Yusei", role: "Kiyoi" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "kieta-hatsukoi",
      type: "show",
      title: "My Love Mix-Up!",
      originalTitle: "消えた初恋",
      country: "Japan",
      language: "Japanese",
      year: 2021,
      network: "TV Asahi",
      episodes: 10,
      genres: ["Romance", "Comedy"],
      bl: true,
      moods: ["butterflies", "happy-ending"],
      collectionIds: [],
      synopsis:
        "A lovesick student is mistaken for someone else when a borrowed eraser reveals a crush, setting off a tangled school romance.",
      cast: [
        { actor: "Michieda Shunsuke", role: "Aoki" },
        { actor: "Meguro Ren", role: "Ida" }
      ],
      availability: [
        { service: "Viki", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "shoplifters",
      type: "movie",
      title: "Shoplifters",
      originalTitle: "万引き家族",
      country: "Japan",
      language: "Japanese",
      year: 2018,
      minutes: 121,
      genres: ["Drama", "Family", "Crime"],
      bl: false,
      moods: ["heartbreak", "bittersweet"],
      collectionIds: ["tokyo-rain"],
      synopsis:
        "A makeshift family in Tokyo survives by shoplifting until a discovered child forces their fragile arrangement into the open.",
      cast: [
        { actor: "Lily Franky", role: "Osamu Shibata" },
        { actor: "Ando Sakura", role: "Nobuyo Shibata" },
        { actor: "Matsuoka Mayu", role: "Lin" }
      ],
      availability: []
    },
    {
      id: "your-name",
      type: "movie",
      title: "Your Name",
      originalTitle: "君の名は。",
      country: "Japan",
      language: "Japanese",
      year: 2016,
      minutes: 106,
      genres: ["Animation", "Romance", "Fantasy"],
      bl: false,
      moods: ["butterflies", "happy-ending"],
      collectionIds: [],
      trending: true,
      synopsis:
        "Two teenagers who have never met begin swapping bodies, and their connection grows into something that spans time and disaster.",
      cast: [
        { actor: "Kamiki Ryunosuke", role: "Taki (voice)" },
        { actor: "Kamishiraishi Mone", role: "Mitsuha (voice)" }
      ],
      availability: [
        { service: "Crunchyroll", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "midnight-diner",
      type: "show",
      title: "Midnight Diner",
      originalTitle: "深夜食堂",
      country: "Japan",
      language: "Japanese",
      year: 2009,
      episodes: 10,
      genres: ["Drama", "Slice of Life"],
      bl: false,
      moods: ["comfort"],
      collectionIds: ["tokyo-rain", "comfort-watchlist"],
      synopsis:
        "A late-night Tokyo diner and its enigmatic owner serve comfort food and listen to the stories of the city's night people.",
      cast: [
        { actor: "Kobayashi Kaoru", role: "The Master" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "kotaro-lives-alone",
      type: "show",
      title: "Kotaro Lives Alone",
      originalTitle: "コタローは1人暮らし",
      country: "Japan",
      language: "Japanese",
      year: 2022,
      network: "Netflix",
      episodes: 10,
      genres: ["Comedy", "Drama", "Slice of Life"],
      bl: false,
      moods: ["comfort", "heartbreak"],
      collectionIds: ["tokyo-rain", "comfort-watchlist"],
      synopsis:
        "A four-year-old boy moves into an apartment alone, and his neighbours gradually become his makeshift family.",
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },

    /* ---------------- THAI ---------------- */
    {
      id: "2gether",
      type: "show",
      title: "2gether: The Series",
      originalTitle: "เพราะเราคู่กัน",
      country: "Thailand",
      language: "Thai",
      year: 2020,
      network: "GMMTV",
      episodes: 13,
      genres: ["Rom-com", "Romance", "Comedy"],
      bl: true,
      moods: ["chemistry", "comfort"],
      collectionIds: ["chemistry-department", "bangkok-heat"],
      synopsis:
        "A college freshman asks a popular senior to fake-date him to escape a persistent admirer - and the pretend relationship starts to feel real.",
      cast: [
        { actor: "Bright Vachirawit", role: "Sarawat" },
        { actor: "Win Metawin", role: "Tine" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "bad-buddy",
      type: "show",
      title: "Bad Buddy",
      originalTitle: "แค่เพื่อนครับเพื่อน",
      country: "Thailand",
      language: "Thai",
      year: 2021,
      network: "GMMTV",
      episodes: 12,
      genres: ["Rom-com", "Romance", "Drama"],
      bl: true,
      moods: ["chemistry", "happy-ending"],
      collectionIds: ["chemistry-department", "bangkok-heat"],
      trending: true,
      synopsis:
        "Two boys whose families are rivals end up at the same university, and their bickering turns into something deeper.",
      cast: [
        { actor: "Ohm Pawat", role: "Pat" },
        { actor: "Nanon Korapat", role: "Pran" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "kinnporsche",
      type: "show",
      title: "KinnPorsche",
      country: "Thailand",
      language: "Thai",
      year: 2022,
      network: "iQIYI",
      episodes: 14,
      genres: ["Action", "Romance", "Crime"],
      bl: true,
      moods: ["chemistry", "addictive"],
      collectionIds: ["bangkok-heat", "chemistry-department"],
      trending: true,
      synopsis:
        "A bartender is pulled into the dangerous world of a mafia family and becomes bodyguard to its heir.",
      cast: [
        { actor: "Mile Phakphum", role: "Kinn" },
        { actor: "Apo Nattawin", role: "Porsche" }
      ],
      availability: [
        { service: "iQIYI", kind: "stream", source: "official", note: "Original platform - region varies" }
      ]
    },
    {
      id: "i-told-sunset-about-you",
      type: "show",
      title: "I Told Sunset About You",
      originalTitle: "แปลรักฉันด้วยใจเธอ",
      country: "Thailand",
      language: "Thai",
      year: 2020,
      network: "Nadao Bangkok",
      episodes: 5,
      genres: ["Drama", "Romance", "Coming of Age"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "Two childhood friends in Phuket - one chasing an acting dream, the other a scholarship - drift apart and back together during a charged summer.",
      cast: [
        { actor: "Billkin Putthipong", role: "Teh" },
        { actor: "PP Krit", role: "Oh-aew" }
      ],
      availability: []
    },
    {
      id: "a-tale-of-thousand-stars",
      type: "show",
      title: "A Tale of Thousand Stars",
      originalTitle: "นิทานพันดาว",
      country: "Thailand",
      language: "Thai",
      year: 2021,
      network: "GMMTV",
      episodes: 10,
      genres: ["Romance", "Drama"],
      bl: true,
      moods: ["butterflies", "comfort"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "After a heart transplant, a wealthy young man follows the donor's wish to volunteer as a teacher in a remote mountain village.",
      cast: [
        { actor: "Earth Pirapat", role: "Phupha" },
        { actor: "Mix Sahaphap", role: "Tian" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "moonlight-chicken",
      type: "show",
      title: "Moonlight Chicken",
      country: "Thailand",
      language: "Thai",
      year: 2023,
      network: "GMMTV",
      episodes: 8,
      genres: ["Drama", "Slice of Life", "Romance"],
      bl: true,
      moods: ["comfort", "bittersweet"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "A chicken-rice shop owner in Pattaya and the people around him navigate love, family and change.",
      cast: [
        { actor: "Earth Pirapat", role: "Jim" },
        { actor: "Mix Sahaphap", role: "Wen" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "girl-from-nowhere",
      type: "show",
      title: "Girl from Nowhere",
      originalTitle: "เด็กใหม่",
      country: "Thailand",
      language: "Thai",
      year: 2018,
      network: "GMM 25",
      episodes: 13,
      genres: ["Thriller", "Mystery", "Anthology"],
      bl: false,
      moods: ["addictive"],
      collectionIds: ["two-am", "bangkok-heat"],
      synopsis:
        "A mysterious girl named Nanno appears at schools and exposes the secrets and hypocrisy of students and teachers.",
      cast: [
        { actor: "Chicha Amatayakul", role: "Nanno" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "community", note: "Region varies" }
      ]
    },
    {
      id: "f4-thailand",
      type: "show",
      title: "F4 Thailand: Boys Over Flowers",
      country: "Thailand",
      language: "Thai",
      year: 2021,
      network: "GMMTV",
      episodes: 16,
      genres: ["Romance", "Comedy", "Drama"],
      bl: false,
      moods: ["butterflies"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "A working-class girl wins a scholarship to an elite school and clashes with its four wealthy rulers.",
      cast: [
        { actor: "Tu Tontawan", role: "Gorya" },
        { actor: "Bright Vachirawit", role: "Thyme" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "hormones",
      type: "show",
      title: "Hormones",
      country: "Thailand",
      language: "Thai",
      year: 2013,
      network: "GTH",
      episodes: 13,
      genres: ["Teen", "Drama", "Romance"],
      bl: false,
      moods: ["adventure"],
      collectionIds: [],
      synopsis:
        "Teenagers at a Bangkok high school confront love, identity, family and friendship.",
      availability: []
    },
    {
      id: "sotus",
      type: "show",
      title: "SOTUS",
      originalTitle: "พี่ว้ากตัวร้ายกับนายปีหนึ่ง",
      country: "Thailand",
      language: "Thai",
      year: 2016,
      network: "GMMTV",
      episodes: 15,
      genres: ["Romance", "Comedy", "Drama"],
      bl: true,
      moods: ["chemistry"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "A hazing tradition pits a freshman against the head of the senior engineering hazing team, and attraction sneaks in.",
      cast: [
        { actor: "Singto Prachaya", role: "Kongpob" },
        { actor: "Krist Perawat", role: "Arthit" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },
    {
      id: "not-me",
      type: "show",
      title: "Not Me",
      country: "Thailand",
      language: "Thai",
      year: 2021,
      network: "GMMTV",
      episodes: 14,
      genres: ["Action", "Drama", "Romance"],
      bl: true,
      moods: ["adventure", "chemistry"],
      collectionIds: ["bangkok-heat"],
      synopsis:
        "A young man impersonates his twin brother and joins a group of activists, uncovering injustice and unexpected love.",
      cast: [
        { actor: "Gun Atthaphan", role: "White / Black" },
        { actor: "Off Jumpol", role: "Sean" }
      ],
      availability: [
        { service: "GMMTV YouTube", kind: "stream", source: "official", note: "Official channel - some episodes region-locked" }
      ]
    },

    /* ---------------- BOOKS ---------------- */
    {
      id: "omniscient-readers-viewpoint",
      type: "book",
      title: "Omniscient Reader's Viewpoint",
      author: "Sing Shong",
      country: "South Korea",
      language: "Korean",
      year: 2018,
      genres: ["Fantasy", "Action", "Adventure"],
      bl: false,
      moods: ["adventure", "addictive"],
      collectionIds: ["two-am"],
      book: {
        status: "Complete",
        format: "Web novel",
        chapters: 551,
        note: "Serialized 2018-2020. A manhwa adaptation also exists."
      },
      synopsis:
        "An ordinary office worker who has read a web novel to its end finds himself living inside its apocalyptic story - and knows more about what comes next than anyone should.",
      availability: [
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" },
        { service: "Webtoon", kind: "read", source: "official", note: "Manhwa adaptation" }
      ]
    },
    {
      id: "solo-leveling",
      type: "book",
      title: "Solo Leveling",
      author: "Chugong",
      country: "South Korea",
      language: "Korean",
      year: 2016,
      genres: ["Fantasy", "Action"],
      bl: false,
      moods: ["adventure", "addictive"],
      collectionIds: ["two-am"],
      book: {
        status: "Complete",
        format: "Web novel",
        chapters: 270,
        note: "A popular manhwa adaptation also exists."
      },
      synopsis:
        "The weakest hunter in a world of monster gates gains a strange leveling system - and begins to grow stronger than anyone believed possible.",
      availability: [
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" }
      ]
    },
    {
      id: "trash-of-the-counts-family",
      type: "book",
      title: "Trash of the Count's Family",
      author: "Yoo Ryeo Han",
      country: "South Korea",
      language: "Korean",
      year: 2018,
      genres: ["Fantasy", "Adventure"],
      bl: false,
      moods: ["comfort", "adventure"],
      collectionIds: [],
      book: {
        status: "Ongoing",
        format: "Web novel",
        note: "A long-running serial. Check the source for the current status."
      },
      synopsis:
        "A man wakes up as a minor villain in a fantasy novel - the kind who is meant to die early - and decides to live comfortably instead.",
      availability: [
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" }
      ]
    },
    {
      id: "heaven-officials-blessing",
      type: "book",
      title: "Heaven Official's Blessing",
      originalTitle: "天官赐福",
      author: "Mo Xiang Tong Xiu",
      country: "China",
      language: "Chinese",
      year: 2017,
      genres: ["Fantasy", "Romance", "Historical"],
      bl: true,
      moods: ["butterflies", "heartbreak"],
      collectionIds: ["love-another-lifetime", "between-the-lines"],
      book: {
        status: "Complete",
        format: "Web novel",
        note: "Official English editions are published by Seven Seas in multiple volumes. Animated and comic adaptations exist; no live-action drama is claimed here."
      },
      synopsis:
        "A scrap-collecting god ascends to heaven for the third time and crosses paths with the ghost king whose devotion has followed him across centuries.",
      availability: [
        { service: "Seven Seas", kind: "buy", source: "official", note: "Official English editions" },
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" }
      ]
    },
    {
      id: "grandmaster-of-demonic-cultivation",
      type: "book",
      title: "Grandmaster of Demonic Cultivation",
      originalTitle: "魔道祖师",
      author: "Mo Xiang Tong Xiu",
      country: "China",
      language: "Chinese",
      year: 2015,
      genres: ["Fantasy", "Mystery", "Historical"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      collectionIds: ["between-the-lines", "love-another-lifetime"],
      book: {
        status: "Complete",
        format: "Web novel",
        relationship: "Original novel",
        adaptationIds: ["the-untamed"],
        note: "Published in English by Seven Seas as Mo Dao Zu Shi. Adaptations include animation, audio drama and the live-action The Untamed."
      },
      synopsis:
        "A notorious cultivator is reborn years after his death and must untangle old mysteries with the righteous cultivator who once stood against him.",
      availability: [
        { service: "Seven Seas", kind: "buy", source: "official", note: "Official English editions" },
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" }
      ]
    },
    {
      id: "husky-white-cat-shizun",
      type: "book",
      title: "The Husky and His White Cat Shizun",
      originalTitle: "二哈和他的白猫师尊",
      author: "Rou Bao Bu Chi Rou",
      country: "China",
      language: "Chinese",
      genres: ["Fantasy", "Romance", "Historical"],
      bl: true,
      moods: ["heartbreak", "chemistry"],
      collectionIds: ["between-the-lines"],
      book: {
        status: "Complete",
        format: "Web novel",
        note: "Official English editions are releasing in volumes."
      },
      synopsis:
        "A reborn emperor returns to the sect that raised him, where the cold teacher he once resented becomes the centre of a much older, painful story.",
      availability: [
        { service: "Seven Seas", kind: "buy", source: "official", note: "Official English editions" },
        { service: "NovelUpdates", kind: "read", source: "community", note: "Web novel database" }
      ]
    },
    {
      id: "song-of-achilles",
      type: "book",
      title: "The Song of Achilles",
      author: "Madeline Miller",
      country: "United States",
      language: "English",
      year: 2011,
      genres: ["Romance", "Mythology", "Historical"],
      bl: true,
      moods: ["heartbreak", "bittersweet"],
      collectionIds: ["between-the-lines"],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone retelling of the Iliad from Patroclus's perspective."
      },
      synopsis:
        "The story of Achilles, greatest of the Greeks, told through the eyes of Patroclus - the companion who loved him.",
      availability: []
    },
    {
      id: "red-white-royal-blue",
      type: "book",
      title: "Red, White & Royal Blue",
      author: "Casey McQuiston",
      country: "United States",
      language: "English",
      year: 2019,
      genres: ["Romance", "Contemporary", "Comedy"],
      bl: true,
      moods: ["butterflies", "happy-ending"],
      collectionIds: ["between-the-lines"],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone romance with a film adaptation."
      },
      synopsis:
        "The son of the US president and a British prince start as international rivals, then fall into a secret romance that could upend both of their families.",
      availability: []
    },
    {
      id: "kim-jiyoung-1982",
      type: "book",
      title: "Kim Jiyoung, Born 1982",
      author: "Cho Nam-joo",
      country: "South Korea",
      language: "Korean",
      year: 2016,
      genres: ["Contemporary", "Drama"],
      bl: false,
      moods: ["heartbreak"],
      collectionIds: [],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone novel."
      },
      synopsis:
        "A young Korean woman's life is traced from childhood to motherhood, exposing the everyday inequalities that accumulate along the way.",
      availability: []
    },
    {
      id: "almond",
      type: "book",
      title: "Almond",
      author: "Son Won-pyung",
      country: "South Korea",
      language: "Korean",
      year: 2017,
      genres: ["Contemporary", "Coming of Age", "Drama"],
      bl: false,
      moods: ["heartbreak", "comfort"],
      collectionIds: [],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone novel."
      },
      synopsis:
        "A boy who cannot feel fear or recognize many emotions forms an unexpected friendship, and learns something about being human.",
      availability: []
    },
    {
      id: "convenience-store-woman",
      type: "book",
      title: "Convenience Store Woman",
      author: "Sayaka Murata",
      country: "Japan",
      language: "Japanese",
      year: 2016,
      genres: ["Contemporary", "Slice of Life"],
      bl: false,
      moods: ["comfort"],
      collectionIds: ["tokyo-rain", "comfort-watchlist"],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone novel."
      },
      synopsis:
        "Keiko has worked at a Tokyo convenience store for eighteen years, and her quiet contentment unsettles everyone around her.",
      availability: []
    },
    {
      id: "before-the-coffee-gets-cold",
      type: "book",
      title: "Before the Coffee Gets Cold",
      author: "Toshikazu Kawaguchi",
      country: "Japan",
      language: "Japanese",
      year: 2015,
      genres: ["Fantasy", "Slice of Life", "Drama"],
      bl: false,
      moods: ["comfort", "bittersweet"],
      collectionIds: ["tokyo-rain", "comfort-watchlist"],
      book: {
        status: "Complete",
        format: "Novel",
        note: "First novel in an ongoing series - this story is complete, but more books follow."
      },
      synopsis:
        "In a small Tokyo café, customers can travel back in time - briefly, and only to one moment - before the coffee gets cold.",
      availability: []
    },
    {
      id: "i-want-to-eat-your-pancreas",
      type: "book",
      title: "I Want to Eat Your Pancreas",
      author: "Yoru Sumino",
      country: "Japan",
      language: "Japanese",
      year: 2015,
      genres: ["Romance", "Drama", "Coming of Age"],
      bl: false,
      moods: ["heartbreak", "bittersweet"],
      collectionIds: [],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A standalone novel with film and animation adaptations."
      },
      synopsis:
        "A boy who keeps to himself discovers that a cheerful classmate is hiding a terminal illness, and their secret friendship changes him.",
      availability: []
    },

    /* ---------------- ROUND 2: BOOKS ON SCREEN & READING ROOM ---------------- */
    {
      id: "marry-my-husband-drama",
      type: "show",
      title: "Marry My Husband",
      originalTitle: "내 남편과 결혼해줘",
      country: "South Korea",
      language: "Korean",
      year: 2024,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Revenge", "Drama", "Fantasy"],
      bl: false,
      moods: ["addictive", "heartbreak"],
      synopsis:
        "After betrayal and death, a woman wakes years in the past and sets out to rewrite her marriage, her career and her ending.",
      cast: [
        { actor: "Park Min-young", role: "Kang Ji-won" },
        { actor: "Na In-woo", role: "Yu Ji-hyuk" },
        { actor: "Lee Yi-kyung", role: "Park Min-hwan" },
        { actor: "Song Ha-yoon", role: "Jung Su-min" }
      ],
      availability: []
    },
    {
      id: "true-beauty-drama",
      type: "show",
      title: "True Beauty",
      originalTitle: "여신강림",
      country: "South Korea",
      language: "Korean",
      year: 2020,
      network: "tvN",
      episodes: 16,
      genres: ["Romance", "Comedy", "Coming of Age"],
      bl: false,
      moods: ["butterflies", "comfort"],
      synopsis:
        "A student who hides behind careful make-up transfers schools and finds herself caught between two classmates who see different versions of her.",
      cast: [
        { actor: "Moon Ga-young", role: "Lim Ju-kyung" },
        { actor: "Cha Eun-woo", role: "Lee Su-ho" },
        { actor: "Hwang In-youp", role: "Han Seo-jun" }
      ],
      availability: []
    },
    {
      id: "sweet-home-drama",
      type: "show",
      title: "Sweet Home",
      originalTitle: "스위트홈",
      country: "South Korea",
      language: "Korean",
      year: 2020,
      network: "Netflix",
      episodes: 10,
      genres: ["Horror", "Thriller", "Survival", "Fantasy"],
      bl: false,
      moods: ["addictive"],
      synopsis:
        "When people begin turning into monsters, the residents of a Seoul apartment block barricade themselves in and discover that survival depends on each other.",
      cast: [
        { actor: "Song Kang", role: "Cha Hyun-soo" },
        { actor: "Lee Jin-wook", role: "Pyeon Sang-wook" },
        { actor: "Lee Si-young", role: "Seo Yi-kyung" }
      ],
      availability: [
        { service: "Netflix", kind: "stream", source: "official", note: "Netflix original - region varies" }
      ]
    },
    {
      id: "weak-hero-class-1",
      type: "show",
      title: "Weak Hero Class 1",
      originalTitle: "약한 영웅 Class 1",
      country: "South Korea",
      language: "Korean",
      year: 2022,
      network: "Wavve",
      episodes: 8,
      genres: ["Action", "School", "Drama"],
      bl: false,
      moods: ["heartbreak", "adventure"],
      synopsis:
        "A quiet, brilliant student transfers schools and finds that the violence around him cannot be avoided by staying out of it.",
      cast: [
        { actor: "Park Ji-hoon", role: "Yeon Si-eun" }
      ],
      availability: []
    },
    {
      id: "marry-my-husband",
      type: "book",
      title: "Marry My Husband",
      author: "Sungsojak",
      country: "South Korea",
      language: "Korean",
      genres: ["Romance", "Revenge", "Drama"],
      bl: false,
      moods: ["addictive", "heartbreak"],
      book: {
        status: "Complete",
        format: "Web novel",
        relationship: "Original web novel",
        adaptationIds: ["marry-my-husband-drama"],
        note: "A Korean web novel later adapted as a webtoon and a television drama. Preserve the full chain when citing sources."
      },
      synopsis:
        "After betrayal and death, a woman gets a second chance in the past and begins rearranging the lives of everyone who wronged her.",
      availability: []
    },
    {
      id: "true-beauty",
      type: "book",
      title: "True Beauty",
      author: "Yaongyi",
      country: "South Korea",
      language: "Korean",
      genres: ["Romance", "Comedy", "Coming of Age"],
      bl: false,
      moods: ["butterflies", "comfort"],
      book: {
        format: "Webtoon",
        relationship: "Based on a webtoon",
        adaptationIds: ["true-beauty-drama"],
        note: "A WEBTOON comic, not a prose novel. The Korean drama adaptation aired in 2020-21."
      },
      synopsis:
        "A high-schooler transforms herself with make-up and learns that beauty, friendship and honesty are more tangled than they look.",
      availability: []
    },
    {
      id: "sweet-home",
      type: "book",
      title: "Sweet Home",
      author: "Carnby Kim & Youngchan Hwang",
      country: "South Korea",
      language: "Korean",
      genres: ["Horror", "Thriller", "Survival"],
      bl: false,
      moods: ["addictive"],
      book: {
        format: "Webtoon",
        relationship: "Based on a webtoon",
        adaptationIds: ["sweet-home-drama"],
        note: "A WEBTOON comic. The Netflix drama adaptation expands the story."
      },
      synopsis:
        "Apartment residents confront a world where hidden desires turn people into monsters.",
      availability: []
    },
    {
      id: "weak-hero",
      type: "book",
      title: "Weak Hero",
      author: "Seopass & Kim Jin-seok",
      country: "South Korea",
      language: "Korean",
      genres: ["Action", "School", "Drama"],
      bl: false,
      moods: ["adventure"],
      book: {
        format: "Webtoon",
        relationship: "Based on a webtoon",
        adaptationIds: ["weak-hero-class-1"],
        note: "A WEBTOON comic. The Wavve drama adaptation is Weak Hero Class 1."
      },
      synopsis:
        "A quiet student uses intelligence rather than strength to survive a school ruled by violence.",
      availability: []
    },
    {
      id: "k-drama-school",
      type: "book",
      title: "K-Drama School",
      author: "Grace Jung",
      country: "United States",
      language: "English",
      genres: ["Non-fiction", "Film & TV", "Culture"],
      bl: false,
      moods: [],
      book: {
        status: "Complete",
        format: "Non-fiction",
        relationship: "Non-fiction companion",
        note: "A cultural study of K-drama conventions, themes and fandom."
      },
      synopsis:
        "A comedian and scholar explores the conventions, emotions and cultural significance of Korean television drama.",
      availability: [
        {
          service: "Hachette",
          kind: "buy",
          source: "official",
          note: "Publisher page",
          url: "https://www.littlebrown.co.uk/titles/grace-jung/k-drama-school/9780762488162/"
        }
      ]
    },
    {
      id: "transnational-korean-television",
      type: "book",
      title: "Transnational Korean Television",
      author: "Hyejung Ju",
      country: "United States",
      language: "English",
      genres: ["Non-fiction", "Film & TV", "Academic"],
      bl: false,
      moods: [],
      book: {
        status: "Complete",
        format: "Non-fiction",
        relationship: "Non-fiction companion",
        note: "Academic study of Korean television drama, production, distribution and audiences."
      },
      synopsis:
        "A scholarly look at how Korean television drama travels, what it tells, and who it reaches.",
      availability: [
        {
          service: "Bloomsbury",
          kind: "buy",
          source: "official",
          note: "Publisher page",
          url: "https://www.bloomsbury.com/us/transnational-korean-television-9781978750616/"
        }
      ]
    },
    {
      id: "rise-of-k-dramas",
      type: "book",
      title: "The Rise of K-Dramas",
      author: "JaeYoon Park & Ann-Gee Lee (eds.)",
      country: "United States",
      language: "English",
      genres: ["Non-fiction", "Film & TV", "Academic"],
      bl: false,
      moods: [],
      book: {
        status: "Complete",
        format: "Non-fiction",
        relationship: "Non-fiction companion",
        note: "Edited essays on Korean television and its global consumption."
      },
      synopsis:
        "Essays on the craft, fandom and global spread of Korean drama.",
      availability: []
    },
    {
      id: "faraway-wanderers",
      type: "book",
      title: "Faraway Wanderers",
      originalTitle: "天涯客",
      author: "Priest",
      country: "China",
      language: "Chinese",
      genres: ["Wuxia", "Historical", "Romance", "Danmei"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      book: {
        status: "Complete",
        format: "Novel",
        relationship: "Original novel",
        adaptationIds: ["word-of-honor"],
        note: "The danmei source novel for Word of Honor. Screen adaptations may change relationships and plot."
      },
      synopsis:
        "A dying assassin and a mysterious wanderer cross paths in the jianghu and find an unexpected reason to keep going.",
      availability: []
    },
    {
      id: "silent-reading",
      type: "book",
      title: "Silent Reading",
      originalTitle: "默读",
      author: "Priest",
      country: "China",
      language: "Chinese",
      genres: ["Mystery", "Crime", "Modern", "Danmei"],
      bl: true,
      moods: ["addictive", "chemistry"],
      book: {
        status: "Complete",
        format: "Novel",
        note: "A modern crime danmei novel. Screen adaptation rights and releases are complicated - verify any adaptation record before linking it."
      },
      synopsis:
        "A police investigator and a complex consultant work cases that keep circling the same buried questions.",
      availability: []
    },
    {
      id: "battle-through-the-heavens",
      type: "book",
      title: "Battle Through the Heavens",
      originalTitle: "斗破苍穹",
      author: "Heavenly Silkworm Potato",
      country: "China",
      language: "Chinese",
      genres: ["Xuanhuan", "Fantasy", "Action", "Adventure"],
      bl: false,
      moods: ["adventure", "addictive"],
      book: {
        format: "Web novel",
        relationship: "Original web novel",
        note: "A long-running Chinese web novel with animation and drama adaptations, including Fights Break Sphere."
      },
      synopsis:
        "A young cultivator rises from humiliation through alchemy, training and the many realms above him.",
      availability: []
    },
    {
      id: "2gether-novel",
      type: "book",
      title: "2gether",
      author: "JittiRain",
      country: "Thailand",
      language: "Thai",
      genres: ["Romance", "Comedy", "Campus"],
      bl: true,
      moods: ["chemistry", "comfort"],
      book: {
        status: "Complete",
        format: "Novel",
        relationship: "Original novel",
        adaptationIds: ["2gether"],
        note: "The Thai BL novel associated with the GMMTV series. Check the edition and language before linking a purchase."
      },
      synopsis:
        "A college freshman asks a popular senior to fake-date him, and the pretence starts to feel dangerously real.",
      availability: [
        { service: "Lunarwrite", kind: "read", source: "official", note: "Official English edition advertised by MEB's Lunarwrite app" },
        { service: "Mebmarket", kind: "buy", source: "official", note: "Thai ebook marketplace" }
      ]
    },
    {
      id: "gap-novel",
      type: "book",
      title: "GAP",
      author: "Chao Planoy",
      country: "Thailand",
      language: "Thai",
      genres: ["Romance", "Drama", "GL"],
      bl: false,
      moods: ["butterflies", "heartbreak"],
      book: {
        status: "Complete",
        format: "Novel",
        relationship: "Original novel",
        note: "A Thai GL novel adapted as GAP The Series. GL is distinct from BL and is tagged separately."
      },
      synopsis:
        "An office romance between two women with a lopsided power dynamic becomes something neither expected.",
      availability: [
        { service: "Lunarwrite", kind: "read", source: "official", note: "Official English edition advertised by MEB's Lunarwrite app" }
      ]
    },
    {
      id: "scum-villains-self-saving-system",
      type: "book",
      title: "The Scum Villain's Self-Saving System",
      originalTitle: "人渣反派自救系统",
      author: "Mo Xiang Tong Xiu",
      country: "China",
      language: "Chinese",
      genres: ["Xianxia", "Comedy", "Romance", "Danmei"],
      bl: true,
      moods: ["bittersweet", "chemistry"],
      book: {
        status: "Complete",
        format: "Web novel",
        note: "Official English editions are published by Seven Seas. No live-action drama is claimed here."
      },
      synopsis:
        "A reader wakes inside a web novel as its doomed villain and must survive the plot he knows too well.",
      availability: [
        { service: "Seven Seas", kind: "buy", source: "official", note: "Official English editions" }
      ]
    }
  ],

  bookShelves: [
    {
      id: "from-page-to-screen",
      title: "From Page to Screen",
      description: "Verified book-to-drama relationships only.",
      accent: "#C6A66B",
      titleIds: ["grandmaster-of-demonic-cultivation", "faraway-wanderers", "2gether-novel", "true-beauty", "sweet-home", "weak-hero", "marry-my-husband"]
    },
    {
      id: "danmei-library",
      title: "The Danmei Library",
      description: "Chinese BL fiction in print, web and translation.",
      accent: "#A99ACB",
      titleIds: ["grandmaster-of-demonic-cultivation", "heaven-officials-blessing", "husky-white-cat-shizun", "scum-villains-self-saving-system", "silent-reading", "faraway-wanderers"]
    },
    {
      id: "thai-bl-gl",
      title: "Thai BL & GL Stories",
      description: "Thai source novels and official translations.",
      accent: "#D5A36A",
      titleIds: ["2gether-novel", "gap-novel"]
    },
    {
      id: "korean-stories",
      title: "Korean Stories Worth Reading",
      description: "Web novels, webtoons and print fiction from Korea.",
      accent: "#C58E9B",
      titleIds: ["omniscient-readers-viewpoint", "solo-leveling", "kim-jiyoung-1982", "almond", "convenience-store-woman", "before-the-coffee-gets-cold", "i-want-to-eat-your-pancreas", "k-drama-school", "marry-my-husband", "true-beauty", "sweet-home", "weak-hero"]
    },
    {
      id: "immortal-realms-books",
      title: "Palaces, Prophecies & Immortal Realms",
      description: "Historical fantasy, wuxia and xianxia shelves.",
      accent: "#E3D2B2",
      titleIds: ["heaven-officials-blessing", "grandmaster-of-demonic-cultivation", "husky-white-cat-shizun", "battle-through-the-heavens", "scum-villains-self-saving-system"]
    },
    {
      id: "romance-books",
      title: "A Little More Romance",
      description: "Romance-first books across regions.",
      accent: "#FAEDAA",
      titleIds: ["song-of-achilles", "red-white-royal-blue", "2gether-novel", "gap-novel"]
    },
    {
      id: "beyond-romance-books",
      title: "Beyond the Romance",
      description: "Mystery, drama, essays and slice of life.",
      accent: "#C6DEEF",
      titleIds: ["kim-jiyoung-1982", "almond", "silent-reading", "transnational-korean-television", "trash-of-the-counts-family"]
    },
    {
      id: "behind-the-drama-books",
      title: "Behind the Drama",
      description: "Non-fiction and academic books about the industry.",
      accent: "#D3E3BC",
      titleIds: ["k-drama-school", "transnational-korean-television", "rise-of-k-dramas"]
    }
  ],

  /* Editions are kept separate from the work so languages, formats and
     access models do not get collapsed into one "buy" link (books.md 5). */
  bookEditions: {
    "grandmaster-of-demonic-cultivation": [
      { language: "English", format: "Paperback / ebook", publisher: "Seven Seas", access: "Buy", url: "https://sevenseasentertainment.com/?s=Grandmaster+of+Demonic+Cultivation" }
    ],
    "heaven-officials-blessing": [
      { language: "English", format: "Paperback / ebook", publisher: "Seven Seas", access: "Buy", url: "https://sevenseasentertainment.com/?s=Heaven+Official%27s+Blessing" }
    ],
    "scum-villains-self-saving-system": [
      { language: "English", format: "Paperback / ebook", publisher: "Seven Seas", access: "Buy", url: "https://sevenseasentertainment.com/?s=Scum+Villain" }
    ],
    "2gether-novel": [
      { language: "English", format: "App edition", publisher: "Lunarwrite (MEB)", access: "Check platform", url: "https://play.google.com/store/apps/details?id=com.meb.lunarwrite" },
      { language: "Thai", format: "Ebook", publisher: "Mebmarket", access: "Buy", url: "https://www.mebmarket.com/" }
    ],
    "gap-novel": [
      { language: "English", format: "App edition", publisher: "Lunarwrite (MEB)", access: "Check platform", url: "https://play.google.com/store/apps/details?id=com.meb.lunarwrite" }
    ],
    "k-drama-school": [
      { language: "English", format: "Print / ebook", publisher: "Hachette / Little, Brown", access: "Buy", url: "https://www.littlebrown.co.uk/titles/grace-jung/k-drama-school/9780762488162/" }
    ],
    "transnational-korean-television": [
      { language: "English", format: "Print / ebook", publisher: "Bloomsbury", access: "Buy", url: "https://www.bloomsbury.com/us/transnational-korean-television-9781978750616/" }
    ]
  }
};

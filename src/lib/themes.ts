export type FruitId =
  | "tomato"
  | "apple"
  | "greenapple"
  | "mango"
  | "lemon"
  | "lime"
  | "orange"
  | "strawberry"
  | "blueberry"
  | "grapes"
  | "cherry"
  | "peach"
  | "pear"
  | "banana"
  | "pineapple"
  | "watermelon"
  | "kiwi";

export type GroupId = "classic" | "citrus" | "berry" | "orchard" | "exotic";

export interface FruitGroup {
  id: GroupId;
  label: string;
  emoji: string;
}

export const GROUPS: FruitGroup[] = [
  { id: "classic", label: "Classic", emoji: "🍅" },
  { id: "citrus", label: "Citrus", emoji: "🍋" },
  { id: "berry", label: "Berry", emoji: "🍓" },
  { id: "orchard", label: "Orchard", emoji: "🍐" },
  { id: "exotic", label: "Exotic", emoji: "🍍" },
];

export interface FruitPalette {
  /** body gradient stops */
  from: string;
  via: string;
  to: string;
  /** the "juice" that drains away as time passes */
  liquidTop: string;
  liquidBottom: string;
  liquidOpacity: number;
  /** specular highlight strength */
  gloss: string;
  /** stems / leaves / calyx */
  leaf: string;
  leafDark: string;
  stem: string;
  /** outer glow + accents */
  glow: string;
  ring: string;
  /** readable ink colour drawn on top of this fruit */
  ink: string;
  /** css gradient used by picker chips */
  chip: string;
}

export interface FruitTheme {
  id: FruitId;
  name: string;
  emoji: string;
  group: GroupId;
  blurb: string;
  /** label shown on the widget for a focus session */
  mode: string;
  viewBox: string;
  /** [top y, bottom y] of the body — drives the draining juice level */
  fillRange: [number, number];
  body: string;
  stem?: string;
  leaf?: string;
  leaf2?: string;
  calyx?: string;
  creases?: string[];
  seeds?: string;
  /** dotted texture (citrus dimples, strawberry achenes) */
  dots?: string;
  palette: FruitPalette;
}

/* ------------------------------------------------------------------ *
 * Every fruit lives in a 200 x 240 viewBox so the countdown "juice"
 * maths stays identical across all themes.
 * ------------------------------------------------------------------ */
export const FRUITS: FruitTheme[] = [
  /* ---------------------------------------------------- classic */
  {
    id: "tomato",
    name: "Tomato",
    emoji: "🍅",
    group: "classic",
    blurb: "The original Pomodoro. Glossy red with a star calyx.",
    mode: "Pomodoro",
    viewBox: "0 0 200 240",
    fillRange: [62, 214],
    body:
      "M100 62 C 52 62 16 92 16 132 C 16 176 54 214 100 214 " +
      "C 146 214 184 176 184 132 C 184 92 148 62 100 62 Z",
    creases: [
      "M100 64 C 92 108 92 168 100 212",
      "M46 82 C 40 124 46 174 66 205",
      "M154 82 C 160 124 154 174 134 205",
    ],
    seeds:
      "M60 130 c 8 10 8 26 0 36 M100 138 c 9 12 9 30 0 42 M140 130 c 8 10 8 26 0 36",
    calyx:
      "M100 40 L 84 78 C 90 84 110 84 116 78 Z " +
      "M100 40 L 118 74 L 142 62 Z " +
      "M100 40 L 82 74 L 58 62 Z " +
      "M100 40 L 128 80 L 152 84 Z " +
      "M100 40 L 72 80 L 48 84 Z",
    stem: "M96 44 C 92 26 96 14 104 6 C 110 14 108 30 104 44 Z",
    palette: {
      from: "#ff8a73",
      via: "#f2482f",
      to: "#c81e14",
      liquidTop: "#ffd9cf",
      liquidBottom: "#ff6a4d",
      liquidOpacity: 0.34,
      gloss: "rgba(255,255,255,0.34)",
      leaf: "#4caf50",
      leafDark: "#2f7d33",
      stem: "#5d8f3a",
      glow: "rgba(242,72,47,0.55)",
      ring: "rgba(255,138,115,0.75)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ff8a73,#c81e14)",
    },
  },
  {
    id: "apple",
    name: "Apple",
    emoji: "🍎",
    group: "classic",
    blurb: "Crimson apple with a glossy single leaf accent.",
    mode: "Focus",
    viewBox: "0 0 200 240",
    fillRange: [50, 209],
    body:
      "M100 74 C 84 48 40 46 26 86 C 12 126 34 182 70 202 " +
      "C 86 211 114 211 130 202 C 166 182 188 126 174 86 C 160 46 116 48 100 74 Z",
    creases: ["M100 76 C 96 118 96 172 100 208"],
    leaf: "M112 56 C 128 30 160 22 182 28 C 178 54 154 74 126 74 C 118 74 113 66 112 56 Z",
    leaf2: "M112 56 C 132 46 156 36 180 30",
    stem: "M96 74 C 94 56 96 40 102 26 C 110 34 108 58 106 74 Z",
    palette: {
      from: "#ff6b74",
      via: "#d81e34",
      to: "#8b0f22",
      liquidTop: "#ffdfe3",
      liquidBottom: "#e0243a",
      liquidOpacity: 0.36,
      gloss: "rgba(255,255,255,0.38)",
      leaf: "#57b85a",
      leafDark: "#2f7d33",
      stem: "#6b4423",
      glow: "rgba(216,30,52,0.55)",
      ring: "rgba(255,107,116,0.75)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ff6b74,#8b0f22)",
    },
  },
  {
    id: "greenapple",
    name: "Green Apple",
    emoji: "🍏",
    group: "classic",
    blurb: "Crisp Granny Smith — sharp, bright, freshly cut.",
    mode: "Grind",
    viewBox: "0 0 200 240",
    fillRange: [50, 209],
    body:
      "M100 74 C 84 48 40 46 26 86 C 12 126 34 182 70 202 " +
      "C 86 211 114 211 130 202 C 166 182 188 126 174 86 C 160 46 116 48 100 74 Z",
    creases: ["M100 76 C 96 118 96 172 100 208"],
    leaf: "M112 56 C 128 30 160 22 182 28 C 178 54 154 74 126 74 C 118 74 113 66 112 56 Z",
    leaf2: "M112 56 C 132 46 156 36 180 30",
    stem: "M96 74 C 94 56 96 40 102 26 C 110 34 108 58 106 74 Z",
    palette: {
      from: "#eaffb0",
      via: "#84cc16",
      to: "#3f6212",
      liquidTop: "#f4ffd6",
      liquidBottom: "#a3e635",
      liquidOpacity: 0.34,
      gloss: "rgba(255,255,255,0.42)",
      leaf: "#22c55e",
      leafDark: "#15803d",
      stem: "#6b4423",
      glow: "rgba(132,204,22,0.5)",
      ring: "rgba(234,255,176,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#eaffb0,#3f6212)",
    },
  },
  {
    id: "mango",
    name: "Mango",
    emoji: "🥭",
    group: "classic",
    blurb: "Golden-orange gradient with a slender mango leaf.",
    mode: "Deep Work",
    viewBox: "0 0 200 240",
    fillRange: [78, 219],
    body:
      "M64 86 C 28 104 16 156 46 192 C 76 226 140 224 168 188 " +
      "C 194 154 186 106 150 88 C 122 74 92 74 64 86 Z",
    creases: [
      "M58 110 C 84 128 96 166 92 200",
      "M150 104 C 130 124 122 156 126 194",
    ],
    leaf: "M100 62 C 118 26 160 8 192 14 C 190 48 158 76 122 78 C 108 78 100 72 100 62 Z",
    leaf2: "M104 64 C 130 44 160 28 190 16",
    stem: "M92 72 C 88 52 92 36 100 22 C 108 34 104 58 102 74 Z",
    palette: {
      from: "#ffe066",
      via: "#ffab1f",
      to: "#f2660d",
      liquidTop: "#fff3c4",
      liquidBottom: "#ff9500",
      liquidOpacity: 0.4,
      gloss: "rgba(255,255,255,0.4)",
      leaf: "#3f9e57",
      leafDark: "#1f6b38",
      stem: "#7a9b4a",
      glow: "rgba(255,171,31,0.55)",
      ring: "rgba(255,224,102,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ffe066,#f2660d)",
    },
  },

  /* ---------------------------------------------------- citrus */
  {
    id: "lemon",
    name: "Lemon",
    emoji: "🍋",
    group: "citrus",
    blurb: "Zesty yellow citrus for short, sharp sprints.",
    mode: "Sprint",
    viewBox: "0 0 200 240",
    fillRange: [70, 206],
    body:
      "M6 138 C 6 128 12 120 20 118 C 22 88 58 70 100 70 " +
      "C 142 70 178 88 180 118 C 188 120 194 128 194 138 " +
      "C 194 148 188 156 180 158 C 178 188 142 206 100 206 " +
      "C 58 206 22 188 20 158 C 12 156 6 148 6 138 Z",
    dots:
      "M40 118 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M70 100 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M120 104 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M152 126 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M56 156 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M112 172 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M148 164 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M92 128 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
    leaf: "M100 66 C 112 36 140 20 168 20 C 168 50 142 74 112 78 C 104 78 100 74 100 66 Z",
    leaf2: "M104 68 C 124 50 146 34 166 22",
    stem: "M96 70 C 94 50 96 34 100 20 C 108 30 106 54 104 72 Z",
    palette: {
      from: "#fff9c4",
      via: "#fdd835",
      to: "#f0a500",
      liquidTop: "#ffffff",
      liquidBottom: "#fbc02d",
      liquidOpacity: 0.42,
      gloss: "rgba(255,255,255,0.5)",
      leaf: "#4caf50",
      leafDark: "#2f7d33",
      stem: "#8bc34a",
      glow: "rgba(253,216,53,0.55)",
      ring: "rgba(255,249,196,0.85)",
      ink: "#3b2f04",
      chip: "linear-gradient(140deg,#fff59d,#f0a500)",
    },
  },
  {
    id: "lime",
    name: "Lime",
    emoji: "🍈",
    group: "citrus",
    blurb: "Cool green citrus — perfect for long break timers.",
    mode: "Recharge",
    viewBox: "0 0 200 240",
    fillRange: [62, 214],
    body:
      "M100 62 C 50 62 20 96 20 136 C 20 178 56 214 100 214 " +
      "C 144 214 180 178 180 136 C 180 96 150 62 100 62 Z",
    creases: [
      "M52 92 C 40 130 44 176 68 204",
      "M148 92 C 160 130 156 176 132 204",
    ],
    dots:
      "M60 116 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 M130 108 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 M84 168 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 M144 158 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 M60 168 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0",
    leaf: "M100 58 C 114 24 148 8 180 12 C 178 46 148 72 114 76 C 104 76 100 68 100 58 Z",
    leaf2: "M104 60 C 128 42 152 28 178 14",
    stem: "M96 66 C 94 46 96 30 100 16 C 108 26 106 50 104 68 Z",
    palette: {
      from: "#eaff9e",
      via: "#a3e635",
      to: "#4d7c0f",
      liquidTop: "#f2ffe0",
      liquidBottom: "#84cc16",
      liquidOpacity: 0.38,
      gloss: "rgba(255,255,255,0.42)",
      leaf: "#22c55e",
      leafDark: "#15803d",
      stem: "#65a30d",
      glow: "rgba(163,230,53,0.5)",
      ring: "rgba(234,255,158,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#d9f99d,#4d7c0f)",
    },
  },
  {
    id: "orange",
    name: "Orange",
    emoji: "🍊",
    group: "citrus",
    blurb: "Sun-warmed navel orange with a dewy leaf.",
    mode: "Momentum",
    viewBox: "0 0 200 240",
    fillRange: [66, 214],
    body:
      "M100 66 C 52 66 20 98 20 140 C 20 182 56 214 100 214 " +
      "C 144 214 180 182 180 140 C 180 98 148 66 100 66 Z",
    dots:
      "M52 116 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M92 96 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M138 110 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M64 162 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M116 180 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M150 152 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 " +
      "M96 140 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0",
    leaf: "M104 56 C 122 24 158 10 190 16 C 186 50 154 74 120 76 C 108 76 104 68 104 56 Z",
    leaf2: "M108 58 C 132 40 158 28 188 18",
    stem: "M96 66 C 94 46 96 30 100 16 C 108 26 106 50 104 68 Z",
    palette: {
      from: "#ffd8a8",
      via: "#ff8c1a",
      to: "#d9480f",
      liquidTop: "#fff0dd",
      liquidBottom: "#ff922b",
      liquidOpacity: 0.4,
      gloss: "rgba(255,255,255,0.38)",
      leaf: "#37b24d",
      leafDark: "#1f7a33",
      stem: "#7a9b4a",
      glow: "rgba(255,140,26,0.55)",
      ring: "rgba(255,216,168,0.85)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ffd8a8,#d9480f)",
    },
  },

  /* ---------------------------------------------------- berry */
  {
    id: "strawberry",
    name: "Strawberry",
    emoji: "🍓",
    group: "berry",
    blurb: "Sweet, seeded and just a little bit sharp.",
    mode: "Burst",
    viewBox: "0 0 200 240",
    fillRange: [78, 218],
    body:
      "M100 78 C 60 78 30 96 32 128 C 34 166 66 206 100 218 " +
      "C 134 206 166 166 168 128 C 170 96 140 78 100 78 Z",
    seeds:
      "M64 116 l 4 8 M92 108 l 4 8 M126 110 l 4 8 M150 128 l 4 8 " +
      "M56 148 l 4 8 M88 146 l 4 8 M122 148 l 4 8 M148 164 l 4 8 " +
      "M76 180 l 4 8 M108 182 l 4 8 M132 186 l 4 8",
    calyx:
      "M100 46 L 88 88 C 94 92 106 92 112 88 Z " +
      "M100 46 L 114 84 L 138 70 Z " +
      "M100 46 L 86 84 L 62 70 Z " +
      "M100 46 L 126 88 L 148 88 Z " +
      "M100 46 L 74 88 L 52 88 Z",
    stem: "M96 48 C 92 30 96 16 104 6 C 110 16 108 32 104 48 Z",
    palette: {
      from: "#ffa8b8",
      via: "#f43f5e",
      to: "#9f1239",
      liquidTop: "#ffe0e6",
      liquidBottom: "#fb7185",
      liquidOpacity: 0.36,
      gloss: "rgba(255,255,255,0.36)",
      leaf: "#3fae52",
      leafDark: "#1f6b38",
      stem: "#4d8f3a",
      glow: "rgba(244,63,94,0.55)",
      ring: "rgba(255,168,184,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ffa8b8,#9f1239)",
    },
  },
  {
    id: "blueberry",
    name: "Blueberry",
    emoji: "🫐",
    group: "berry",
    blurb: "Dusty indigo with a flared crown — calm and steady.",
    mode: "Flow",
    viewBox: "0 0 200 240",
    fillRange: [70, 214],
    body:
      "M100 70 C 52 70 22 102 22 142 C 22 182 58 214 100 214 " +
      "C 142 214 178 182 178 142 C 178 102 148 70 100 70 Z",
    calyx:
      "M100 58 L 92 78 L 108 78 Z M100 58 L 116 74 L 128 66 Z M100 58 L 84 74 L 72 66 Z",
    creases: ["M100 74 C 94 120 94 172 100 210"],
    dots:
      "M62 128 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 " +
      "M130 120 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 " +
      "M86 176 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 " +
      "M142 164 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0",
    stem: "M97 60 C 95 44 97 30 101 18 C 107 28 105 46 103 62 Z",
    palette: {
      from: "#a5b4fc",
      via: "#6366f1",
      to: "#312e81",
      liquidTop: "#e0e7ff",
      liquidBottom: "#818cf8",
      liquidOpacity: 0.4,
      gloss: "rgba(255,255,255,0.34)",
      leaf: "#4f46e5",
      leafDark: "#312e81",
      stem: "#6d7a4a",
      glow: "rgba(99,102,241,0.55)",
      ring: "rgba(165,180,252,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#a5b4fc,#312e81)",
    },
  },
  {
    id: "grapes",
    name: "Grapes",
    emoji: "🍇",
    group: "berry",
    blurb: "A tight violet cluster — many small wins, one goal.",
    mode: "Cluster",
    viewBox: "0 0 200 240",
    fillRange: [73, 187],
    body:
      "M45 100 A21 21 0 0 1 87 100 A21 21 0 0 1 45 100 Z " +
      "M113 100 A21 21 0 0 1 155 100 A21 21 0 0 1 113 100 Z " +
      "M79 94 A21 21 0 0 1 121 94 A21 21 0 0 1 79 94 Z " +
      "M62 133 A21 21 0 0 1 104 133 A21 21 0 0 1 62 133 Z " +
      "M96 133 A21 21 0 0 1 138 133 A21 21 0 0 1 96 133 Z " +
      "M79 166 A21 21 0 0 1 121 166 A21 21 0 0 1 79 166 Z",
    leaf: "M104 52 C 118 22 148 8 178 12 C 176 44 148 68 116 70 C 108 70 104 62 104 52 Z",
    leaf2: "M108 54 C 130 38 152 26 176 14",
    stem: "M97 62 C 95 42 97 26 101 12 C 108 22 105 46 103 64 Z",
    palette: {
      from: "#e9d5ff",
      via: "#a855f7",
      to: "#581c87",
      liquidTop: "#f3e8ff",
      liquidBottom: "#c084fc",
      liquidOpacity: 0.38,
      gloss: "rgba(255,255,255,0.4)",
      leaf: "#3f9e57",
      leafDark: "#1f6b38",
      stem: "#7a6a3a",
      glow: "rgba(168,85,247,0.55)",
      ring: "rgba(233,213,255,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#e9d5ff,#581c87)",
    },
  },
  {
    id: "cherry",
    name: "Cherry",
    emoji: "🍒",
    group: "berry",
    blurb: "Twin glossy drupes on a shared stem — pair up.",
    mode: "Double",
    viewBox: "0 0 200 240",
    fillRange: [122, 208],
    body:
      "M34 165 A38 38 0 0 1 110 165 A38 38 0 0 1 34 165 Z " +
      "M92 158 A40 40 0 0 1 172 158 A40 40 0 0 1 92 158 Z",
    stem:
      "M70 130 C 72 96 84 60 104 34 M132 122 C 128 94 118 60 104 34",
    leaf: "M104 34 C 122 10 154 0 184 6 C 180 38 150 60 118 60 C 108 60 104 46 104 34 Z",
    creases: ["M72 140 C 66 158 68 178 76 194", "M132 134 C 126 152 128 172 136 188"],
    palette: {
      from: "#fda4af",
      via: "#e11d48",
      to: "#831843",
      liquidTop: "#ffe4e6",
      liquidBottom: "#fb7185",
      liquidOpacity: 0.36,
      gloss: "rgba(255,255,255,0.42)",
      leaf: "#3fae52",
      leafDark: "#1f6b38",
      stem: "#5f8f3a",
      glow: "rgba(225,29,72,0.55)",
      ring: "rgba(253,164,175,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#fda4af,#831843)",
    },
  },

  /* ---------------------------------------------------- orchard */
  {
    id: "peach",
    name: "Peach",
    emoji: "🍑",
    group: "orchard",
    blurb: "Velvet blush with a deep suture line. Gentle focus.",
    mode: "Soft Focus",
    viewBox: "0 0 200 240",
    fillRange: [70, 216],
    body:
      "M100 70 C 56 66 22 100 24 140 C 26 182 62 214 100 216 " +
      "C 138 214 174 182 176 140 C 178 100 144 66 100 70 Z",
    creases: ["M100 70 C 90 116 90 172 100 216"],
    leaf: "M100 58 C 116 26 150 10 182 14 C 180 48 150 72 116 76 C 106 76 100 70 100 58 Z",
    leaf2: "M104 60 C 128 42 154 28 180 16",
    stem: "M96 68 C 94 48 96 32 100 18 C 108 28 106 52 104 70 Z",
    palette: {
      from: "#ffd9c0",
      via: "#fb923c",
      to: "#db2777",
      liquidTop: "#fff1e6",
      liquidBottom: "#fb923c",
      liquidOpacity: 0.38,
      gloss: "rgba(255,255,255,0.4)",
      leaf: "#3f9e57",
      leafDark: "#1f6b38",
      stem: "#7a6a3a",
      glow: "rgba(251,146,60,0.55)",
      ring: "rgba(255,217,192,0.85)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#ffd9c0,#db2777)",
    },
  },
  {
    id: "pear",
    name: "Pear",
    emoji: "🍐",
    group: "orchard",
    blurb: "Buttery yellow-green, speckled and mellow.",
    mode: "Steady",
    viewBox: "0 0 200 240",
    fillRange: [66, 206],
    body:
      "M100 66 C 92 96 74 106 62 126 C 46 150 52 186 76 202 " +
      "C 92 212 108 212 124 202 C 148 186 154 150 138 126 " +
      "C 126 106 108 96 100 66 Z",
    dots:
      "M78 148 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M108 140 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M96 176 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M126 166 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M68 178 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M112 192 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
    leaf: "M104 56 C 120 24 152 8 184 12 C 182 46 152 70 118 74 C 108 74 104 68 104 56 Z",
    leaf2: "M108 58 C 132 40 158 26 182 14",
    stem: "M96 66 C 94 46 96 30 100 16 C 108 26 106 50 104 68 Z",
    palette: {
      from: "#fef9a0",
      via: "#b5cc18",
      to: "#4d7c0f",
      liquidTop: "#fbffd6",
      liquidBottom: "#bef264",
      liquidOpacity: 0.34,
      gloss: "rgba(255,255,255,0.44)",
      leaf: "#3f9e57",
      leafDark: "#1f6b38",
      stem: "#6b4423",
      glow: "rgba(181,204,24,0.5)",
      ring: "rgba(254,249,160,0.85)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#fef9a0,#4d7c0f)",
    },
  },
  {
    id: "banana",
    name: "Banana",
    emoji: "🍌",
    group: "orchard",
    blurb: "Curved energy boost for quick, punchy rounds.",
    mode: "Boost",
    viewBox: "0 0 200 240",
    fillRange: [80, 212],
    body:
      "M44 84 C 30 138 62 190 122 208 C 150 216 174 210 180 198 " +
      "C 148 194 106 176 84 138 C 68 110 62 92 60 82 " +
      "C 54 72 46 74 44 84 Z",
    creases: [
      "M56 96 C 56 132 82 172 128 194",
      "M68 92 C 70 126 96 166 142 190",
    ],
    stem: "M46 76 C 40 62 40 48 44 34 C 54 42 56 62 54 78 Z",
    palette: {
      from: "#fff3b0",
      via: "#fde047",
      to: "#ca8a04",
      liquidTop: "#fffbe6",
      liquidBottom: "#facc15",
      liquidOpacity: 0.42,
      gloss: "rgba(255,255,255,0.46)",
      leaf: "#65a30d",
      leafDark: "#3f6212",
      stem: "#7a6a3a",
      glow: "rgba(253,224,71,0.55)",
      ring: "rgba(255,243,176,0.85)",
      ink: "#3b2f04",
      chip: "linear-gradient(140deg,#fff3b0,#ca8a04)",
    },
  },

  /* ---------------------------------------------------- exotic */
  {
    id: "pineapple",
    name: "Pineapple",
    emoji: "🍍",
    group: "exotic",
    blurb: "Spiky crown, diamond lattice, tropical sunshine.",
    mode: "Tropical",
    viewBox: "0 0 200 240",
    fillRange: [92, 212],
    body:
      "M100 92 C 142 92 166 118 166 152 C 166 188 136 212 100 212 " +
      "C 64 212 34 188 34 152 C 34 118 58 92 100 92 Z",
    creases: [
      "M40 128 L 160 176 M34 156 L 156 200 M48 106 L 166 152",
      "M160 128 L 40 176 M166 156 L 44 200 M152 106 L 34 152",
    ],
    dots:
      "M78 132 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 " +
      "M118 128 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 " +
      "M96 162 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 " +
      "M130 166 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0 " +
      "M64 164 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0",
    calyx:
      "M100 22 L 88 84 C 94 90 106 90 112 84 Z " +
      "M100 22 L 116 80 L 148 58 Z " +
      "M100 22 L 84 80 L 52 58 Z " +
      "M100 22 L 130 84 L 166 92 Z " +
      "M100 22 L 70 84 L 34 92 Z",
    palette: {
      from: "#fff0a0",
      via: "#facc15",
      to: "#c2740c",
      liquidTop: "#fffbe0",
      liquidBottom: "#fbbf24",
      liquidOpacity: 0.4,
      gloss: "rgba(255,255,255,0.34)",
      leaf: "#2f9e44",
      leafDark: "#1b6b2c",
      stem: "#2f9e44",
      glow: "rgba(250,204,21,0.55)",
      ring: "rgba(255,240,160,0.85)",
      ink: "#3b2f04",
      chip: "linear-gradient(140deg,#fff0a0,#c2740c)",
    },
  },
  {
    id: "watermelon",
    name: "Watermelon",
    emoji: "🍉",
    group: "exotic",
    blurb: "Striped rind, summer-picnic energy. Big long blocks.",
    mode: "Long Haul",
    viewBox: "0 0 200 240",
    fillRange: [58, 216],
    body:
      "M100 58 C 48 58 14 96 14 138 C 14 180 52 216 100 216 " +
      "C 148 216 186 180 186 138 C 186 96 152 58 100 58 Z",
    creases: [
      "M100 60 C 90 110 90 168 100 214",
      "M56 74 C 42 118 44 172 62 206",
      "M144 74 C 158 118 156 172 138 206",
      "M26 116 C 20 142 22 168 32 190",
      "M174 116 C 180 142 178 168 168 190",
    ],
    stem:
      "M96 58 C 90 40 92 24 102 10 C 112 20 108 44 104 58 Z " +
      "M104 44 C 116 34 132 30 148 32",
    palette: {
      from: "#a7f3d0",
      via: "#22c55e",
      to: "#14532d",
      liquidTop: "#ffe4e6",
      liquidBottom: "#f43f5e",
      liquidOpacity: 0.42,
      gloss: "rgba(255,255,255,0.36)",
      leaf: "#16a34a",
      leafDark: "#14532d",
      stem: "#4d7c0f",
      glow: "rgba(34,197,94,0.5)",
      ring: "rgba(167,243,208,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#a7f3d0,#14532d)",
    },
  },
  {
    id: "kiwi",
    name: "Kiwi",
    emoji: "🥝",
    group: "exotic",
    blurb: "Fuzzy brown coat, vivid green heart. Quiet endurance.",
    mode: "Endurance",
    viewBox: "0 0 200 240",
    fillRange: [84, 210],
    body:
      "M100 84 C 148 84 176 110 176 146 C 176 182 142 210 100 210 " +
      "C 58 210 24 182 24 146 C 24 110 52 84 100 84 Z",
    dots:
      "M58 130 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M96 106 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M140 126 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M74 172 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M118 182 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M148 168 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 " +
      "M96 146 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
    creases: ["M100 86 C 92 126 92 172 100 208"],
    leaf: "M102 74 C 116 42 146 24 178 26 C 176 60 148 84 114 86 C 106 86 102 82 102 74 Z",
    stem: "M97 74 C 95 56 97 40 101 26 C 108 36 105 58 103 76 Z",
    palette: {
      from: "#e7d3b5",
      via: "#a3865f",
      to: "#5f4c2e",
      liquidTop: "#d9f99d",
      liquidBottom: "#65a30d",
      liquidOpacity: 0.5,
      gloss: "rgba(255,255,255,0.3)",
      leaf: "#65a30d",
      leafDark: "#3f6212",
      stem: "#8d7a54",
      glow: "rgba(163,134,95,0.5)",
      ring: "rgba(231,211,181,0.8)",
      ink: "#ffffff",
      chip: "linear-gradient(140deg,#e7d3b5,#5f4c2e)",
    },
  },
];

export const fruitById = (id: FruitId | string): FruitTheme =>
  FRUITS.find((f) => f.id === id) ?? FRUITS[0];

export const fruitsByGroup = (group: GroupId | "all") =>
  group === "all" ? FRUITS : FRUITS.filter((f) => f.group === group);

export interface Preset {
  label: string;
  minutes: number;
  kind: "focus" | "break";
}

export const PRESETS: Preset[] = [
  { label: "Micro", minutes: 5, kind: "focus" },
  { label: "Sprint", minutes: 10, kind: "focus" },
  { label: "Short", minutes: 15, kind: "focus" },
  { label: "Pomodoro", minutes: 25, kind: "focus" },
  { label: "Deep", minutes: 45, kind: "focus" },
  { label: "Long", minutes: 60, kind: "focus" },
  { label: "Break", minutes: 5, kind: "break" },
  { label: "Rest", minutes: 15, kind: "break" },
];

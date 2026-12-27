/**
 * Grounded storytelling & non-repeating multi-step conversations for Harini's Enchanted Kingdom.
 *
 * Every creature introduces its place clearly on first meeting, remembers choices & visit count,
 * never repeats the same welcome speech, and removes choices already asked so every conversation
 * feels fresh, personal, and genuinely alive.
 */

export interface MemoryItem {
  id: string;
  title: string;
  place: string;
  text: string;
  x: number;
  z: number;
  style: 'lantern' | 'musicbox' | 'bench' | 'ribbon' | 'stone' | 'cup';
}

export const MEMORIES: MemoryItem[] = [
  {
    id: 'snapchat',
    title: 'Where It Quietly Began',
    place: 'Whispering Meadow Arch',
    text: 'Our very first Snapchat conversation — simple messages at first, yet somehow the quiet beginning of a little world I never expected to treasure this much.',
    x: -3.8,
    z: 19.5,
    style: 'lantern',
  },
  {
    id: 'late-night',
    title: 'When the Night Stayed Soft',
    place: 'Moonlit Riverbend Seat',
    text: 'Late-night conversations when the rest of the world had gone quiet — unhurried talks that made even ordinary evenings feel easy to stay inside.',
    x: 9.2,
    z: 10.6,
    style: 'bench',
  },
  {
    id: 'personal',
    title: 'Things Shared Gently',
    place: 'Crystal Waterfall Stone',
    text: 'The trust of sharing personal things with each other — the quiet honesty of knowing someone is truly listening without rushing or judging.',
    x: -14.8,
    z: -4.2,
    style: 'musicbox',
  },
  {
    id: 'college',
    title: 'Between Classes & Footsteps',
    place: 'White Blossom Walkway',
    text: 'Our college moments — ordinary days woven with small smiles, familiar corridors, and pauses that somehow turned into the warmest parts of the week.',
    x: 4.5,
    z: -4.8,
    style: 'ribbon',
  },
  {
    id: 'private-time',
    title: 'A Corner Just for Two',
    place: 'Secluded Jasmine Alcove',
    text: 'Spending time together privately, away from everyone else — those peaceful unannounced moments that belonged entirely to us without friends knowing.',
    x: -11.5,
    z: 13.8,
    style: 'bench',
  },
  {
    id: 'tea-moments',
    title: 'The Quiet Warmth of Tea',
    place: 'Rose Pergola Entrance',
    text: 'Our tea-shop conversations and moments — simple, calm, unhurried, like pausing inside an afternoon that didn’t need anything grander than good company.',
    x: 16.4,
    z: -7.8,
    style: 'lantern',
  },
  {
    id: 'harini-tea-wish',
    title: 'A Wish You Once Shared',
    place: 'Sunlit Tea Table',
    text: 'You once said you wanted to spend time together at a tea shop — and somehow that small, sweet wish became one of my favourite places to imagine.',
    x: 19.8,
    z: -7.5,
    style: 'cup',
  },
  {
    id: 'nitheesh-tea-wish',
    title: 'The Same Quiet Wish',
    place: 'Beside the Porcelain Teapot',
    text: 'I wanted the exact same thing — just sitting across from you over two warm cups of tea, letting time slow down for a little while.',
    x: 21.2,
    z: -7.5,
    style: 'cup',
  },
  {
    id: 'more-moments',
    title: 'Looking Ahead',
    place: 'Castle Valley Overlook',
    text: 'More quiet conversations, more warm cups of tea, more ordinary days turned gentle — simply the wish to keep sharing more moments together.',
    x: -9.8,
    z: -24.5,
    style: 'stone',
  },
];

export type CreatureAction =
  | 'wave'
  | 'bow'
  | 'kneelOffer'
  | 'offerFlower'
  | 'dance'
  | 'follow'
  | 'guideBridge'
  | 'guideWaterfall'
  | 'guideTea'
  | 'guideTree'
  | 'guideMeadowArch'
  | 'calm';

export interface DialogueChoice {
  id: string;
  label: string;
  reply: string;
  action: CreatureAction;
  rememberKey?: string;
  endsDialogue?: boolean;
  revealMemoryId?: string;
  nextChoices?: DialogueChoice[];
}

export interface CreatureProfile {
  id: string;
  name: string;
  role: string;
  placeName: string;
  personality: 'playful' | 'shy' | 'warm' | 'curious' | 'gentle';
  bodyColor: number;
  accentColor: number;
  capColor: number;
  eyeColor: number;
  homeX: number;
  homeZ: number;
  facing: number;
  greeting: string;
  followUpGreetings: string[];
  choices: DialogueChoice[];
  repeatChoices: DialogueChoice[];
}

export const CREATURE_PROFILES: CreatureProfile[] = [
  {
    id: 'luma',
    name: 'Luma',
    role: 'Keeper of the Whispering Meadow',
    placeName: 'Whispering Meadow',
    personality: 'playful',
    bodyColor: 0xf8f2e4,
    accentColor: 0xe6ac98,
    capColor: 0x5c8b4e,
    eyeColor: 0x3b6c4a,
    homeX: 1.9,
    homeZ: 20.6,
    facing: -0.35,
    greeting:
      'Welcome to the Whispering Meadow, Princess Harini! These delicate white flowers bloom whenever someone truly cherished steps inside. Here you can stroll through the breeze, watch the butterflies, touch the glowing keepsakes tucked along the arch, and then follow the stepping stones north toward the Moonlight Bridge.',
    followUpGreetings: [
      'Oh, it’s lovely having you pause near me again, Princess! The breeze smells extra sweet now.',
      'I just picked another tiny white petal for your crown, Princess. Ready for another stroll?',
      'The butterflies have been circling overhead hoping you’ll dance across the meadow again.',
    ],
    choices: [
      {
        id: 'luma_flower',
        label: 'Can I have one of the white flowers?',
        reply: 'On one knee for you, Princess! This soft ivory blossom was blooming in the morning sun just for you. Keep it close as you explore.',
        action: 'kneelOffer',
        rememberKey: 'luma_flower',
        nextChoices: [
          {
            id: 'luma_arch',
            label: 'Show me what’s hidden by the meadow arch.',
            reply: 'Right this way, Princess! I’ll skip over and show you the glowing lantern waiting beside the white blossom arch.',
            action: 'guideMeadowArch',
            endsDialogue: true,
          },
          {
            id: 'luma_bridge_after',
            label: 'Lead me to the Moonlight Bridge.',
            reply: 'Follow me, Princess! I’ll glance back along the stepping stones to make sure you’re right behind.',
            action: 'guideBridge',
            endsDialogue: true,
          },
          {
            id: 'luma_bye',
            label: 'Thank you, I’ll wander here for a moment.',
            reply: 'Take all the time you love, Princess! Call me whenever you’d like company.',
            action: 'bow',
            endsDialogue: true,
          },
        ],
      },
      {
        id: 'luma_hidden',
        label: 'Show me something hidden here.',
        reply: 'Look just left of the blossom arch — a glowing stone lantern holds the very first memory tucked inside this kingdom. Follow me!',
        action: 'guideMeadowArch',
        rememberKey: 'luma_guided',
        endsDialogue: true,
      },
      {
        id: 'luma_dance',
        label: 'Show me a happy little dance.',
        reply: 'A royal welcome dance just for you, Princess — one spin, two hops, and a shower of petals!',
        action: 'dance',
        rememberKey: 'luma_danced',
        endsDialogue: true,
      },
      {
        id: 'luma_bridge',
        label: 'Let’s walk to the bridge together.',
        reply: 'With pleasure, Princess! Stay close behind me as we follow the stones toward the river.',
        action: 'guideBridge',
        endsDialogue: true,
      },
    ],
    repeatChoices: [
      {
        id: 'luma_rep_follow',
        label: 'Walk with me for a while.',
        reply: 'I’d love nothing more, Princess! Lead the way through your kingdom.',
        action: 'follow',
        endsDialogue: true,
      },
      {
        id: 'luma_rep_wf',
        label: 'Point me toward the big waterfall.',
        reply: 'Cross the bridge and follow the river west — you’ll hear the roaring Crystal Waterfall before you even see its rainbow!',
        action: 'wave',
        endsDialogue: true,
      },
      {
        id: 'luma_rep_done',
        label: 'Just saying hello!',
        reply: 'That always makes my day brighter, Princess. Enjoy every breeze out here!',
        action: 'bow',
        endsDialogue: true,
      },
    ],
  },
  {
    id: 'pip',
    name: 'Pip',
    role: 'Spirit of the Moonlight Bridge',
    placeName: 'Moonlight Bridge',
    personality: 'shy',
    bodyColor: 0xe6eff4,
    accentColor: 0xde9ea8,
    capColor: 0x4c7e93,
    eyeColor: 0x355c7d,
    homeX: -3.2,
    homeZ: 1.0,
    facing: 0.72,
    greeting:
      'Oh… welcome to the Moonlight Bridge, Princess Harini. This river carries shimmering reflections from the valley and opens west to the great Crystal Waterfall. You can pause on the arch to listen, discover the riverbend bench, or let me guide you past the lilies toward the roaring cascade.',
    followUpGreetings: [
      'Still listening to the river’s song, Princess? The mist from the Crystal Waterfall feels cool even from here.',
      'I saved a quiet spot by the lilies whenever you want to rest, Princess.',
      'At night the moonlight turns this whole stream into silver ribbons. Have you seen it yet?',
    ],
    choices: [
      {
        id: 'pip_river',
        label: 'Tell me about this river.',
        reply: 'It pours down from the great Crystal Waterfall on the western cliffs, winds gently under this arch, and reflects every star at night.',
        action: 'wave',
        rememberKey: 'pip_kind',
        nextChoices: [
          {
            id: 'pip_go_wf',
            label: 'Lead me to the Crystal Waterfall.',
            reply: 'Oh, I’d love to! Stay near the mossy river stones — I’ll walk ahead and check back for you.',
            action: 'guideWaterfall',
            endsDialogue: true,
          },
          {
            id: 'pip_stay',
            label: 'I’ll enjoy the bridge view for now.',
            reply: 'Of course, Princess. Listen softly to the ripples from up here.',
            action: 'bow',
            endsDialogue: true,
          },
        ],
      },
      {
        id: 'pip_waterfall',
        label: 'Let’s visit the Crystal Waterfall.',
        reply: 'Follow the riverbank trail right behind me, Princess! You’ll see the towering cliff and rainbow mist in just a moment.',
        action: 'guideWaterfall',
        rememberKey: 'pip_kind',
        endsDialogue: true,
      },
      {
        id: 'pip_beyond',
        label: 'What lies beyond the bridge?',
        reply: 'Straight ahead the path splits in two: east leads to the warm Tea Corner with two steaming cups, and northwest winds into the Whispering Forest toward the Ancient Tree.',
        action: 'bow',
        rememberKey: 'pip_kind',
        endsDialogue: true,
      },
      {
        id: 'pip_follow',
        label: 'Keep me company for a while.',
        reply: 'I would truly love that, Princess… I’ll skip quietly beside you for a little bit.',
        action: 'follow',
        endsDialogue: true,
      },
    ],
    repeatChoices: [
      {
        id: 'pip_rep_wf',
        label: 'Guide me back to the waterfall.',
        reply: 'Right this way along the reeds, Princess.',
        action: 'guideWaterfall',
        endsDialogue: true,
      },
      {
        id: 'pip_rep_tea',
        label: 'Where was the tea corner again?',
        reply: 'Just follow the stone lane east after crossing the bridge — look for the white rose pergola!',
        action: 'wave',
        endsDialogue: true,
      },
      {
        id: 'pip_rep_bye',
        label: 'See you in a little while, Pip.',
        reply: 'I’ll be right here watching the ripples for you, Princess.',
        action: 'kneelOffer',
        endsDialogue: true,
      },
    ],
  },
  {
    id: 'milo',
    name: 'Milo',
    role: 'Host of the Sunlit Tea Corner',
    placeName: 'Sunlit Tea Corner',
    personality: 'warm',
    bodyColor: 0xf4e8d4,
    accentColor: 0xd99672,
    capColor: 0x876442,
    eyeColor: 0x6f4d2e,
    homeX: 18.6,
    homeZ: -5.2,
    facing: -0.9,
    greeting:
      'Welcome to our peaceful Tea Corner, Princess Harini! Everything under this rose pergola was prepared for an unhurried pause — the porcelain teapot is warm, two separate cups are poured and steaming, and hidden right at the table are two sweet memories about a shared wish. Afterwards, the forest path northwest leads to the Ancient Tree.',
    followUpGreetings: [
      'The kettle’s still warm whenever you’d like to pause beneath the roses, Princess.',
      'I just trimmed a fresh white stem for the table vase. Everything stays peaceful here for you.',
      'Have you watched the lanterns wake above the teacups under the moonlit sky yet, Princess?',
    ],
    choices: [
      {
        id: 'milo_special',
        label: 'What’s so special about this place?',
        reply: 'This little table exists because of a quiet wish you once shared — and the exact same wish someone else held too. Tap either cup or the porcelain teapot to read both memories.',
        action: 'bow',
        rememberKey: 'milo_afternoon',
        revealMemoryId: 'harini-tea-wish',
        endsDialogue: true,
      },
      {
        id: 'milo_tea',
        label: 'Tell me about the evening glow here.',
        reply: 'Switch the sky to moonlit night whenever you wish, Princess — warm amber lanterns wake above these roses, fireflies drift past, and both cups shimmer in soft candlelight.',
        action: 'wave',
        rememberKey: 'milo_evening',
        endsDialogue: true,
      },
      {
        id: 'milo_next',
        label: 'Can you guide me toward the Ancient Tree?',
        reply: 'With honour, Princess! Walk with me back along the blossom path toward the western grove where the oldest tree keeps its secret.',
        action: 'guideTree',
        endsDialogue: true,
      },
    ],
    repeatChoices: [
      {
        id: 'milo_rep_tree',
        label: 'Walk me toward the Ancient Tree.',
        reply: 'Gladly, Princess! Stay just behind me through the blossoms.',
        action: 'guideTree',
        endsDialogue: true,
      },
      {
        id: 'milo_rep_stay',
        label: 'I’ll sit by the tea table a bit longer.',
        reply: 'Of course, Princess. No hurry anywhere under these roses.',
        action: 'kneelOffer',
        endsDialogue: true,
      },
    ],
  },
  {
    id: 'sylva',
    name: 'Sylva',
    role: 'Guide of the Whispering Forest',
    placeName: 'Whispering Forest',
    personality: 'curious',
    bodyColor: 0xeaf2e4,
    accentColor: 0xd0a894,
    capColor: 0x45703e,
    eyeColor: 0x3b6040,
    homeX: -5.8,
    homeZ: -17.2,
    facing: 0.45,
    greeting:
      'Welcome into the Whispering Forest, Princess Harini! Beyond these mossy trees stands the oldest, grandest tree in the entire kingdom — its roots cradle a real hollow chamber inside. Along the overlook stone nearby rests another memory, and if you wish, I can guide you straight to the arched opening.',
    followUpGreetings: [
      'Listen closely — even the leaves grow softer near the heart of the grove, Princess.',
      'The golden sunbeams look loveliest drifting across the moss right now.',
      'Whenever you’re ready to step inside the hollow trunk, I’ll happily lead the way.',
    ],
    choices: [
      {
        id: 'sylva_tree',
        label: 'Guide me to the Ancient Tree.',
        reply: 'Right this way, Princess! Follow me softly between the mossy stones — Faye is waiting beside the roots.',
        action: 'guideTree',
        rememberKey: 'sylva_guided',
        endsDialogue: true,
      },
      {
        id: 'sylva_secret',
        label: 'What’s hidden inside its trunk?',
        reply: 'Something folded gently with care — a secret letter waiting only for Harini to open and read. Let me show you the entrance.',
        action: 'guideTree',
        rememberKey: 'sylva_guided',
        endsDialogue: true,
      },
      {
        id: 'sylva_dance',
        label: 'Do the forest spirits celebrate here?',
        reply: 'Only when the true princess passes beneath the leaves! Watch this happy twirl!',
        action: 'dance',
        endsDialogue: true,
      },
    ],
    repeatChoices: [
      {
        id: 'sylva_rep_go',
        label: 'Walk with me to the hollow entrance.',
        reply: 'Right ahead through the sunlit moss, Princess!',
        action: 'guideTree',
        endsDialogue: true,
      },
      {
        id: 'sylva_rep_bye',
        label: 'I’ll explore the glade softly.',
        reply: 'The forest loves a quiet footstep, Princess. Enjoy every beam of light.',
        action: 'kneelOffer',
        endsDialogue: true,
      },
    ],
  },
  {
    id: 'faye',
    name: 'Faye',
    role: 'Guardian of the Ancient Heart Tree',
    placeName: 'Ancient Heart Tree',
    personality: 'gentle',
    bodyColor: 0xf8f3eb,
    accentColor: 0xebbfb0,
    capColor: 0x8ea993,
    eyeColor: 0x8c6d36,
    homeX: -12.6,
    homeZ: -27.2,
    facing: 0.55,
    greeting:
      'You found the heart of the kingdom, Princess Harini. This Ancient Heart Tree has watched over every blossom and quiet memory here. Inside its open hollow trunk floats a folded parchment written secretly by Nitheesh — walk gently through the arched root doorway and touch the letter whenever you’re ready.',
    followUpGreetings: [
      'The warm light inside the hollow keeps your letter safe, Princess.',
      'You may return and unfold those words as many times as your heart wishes.',
      'All of this — the white flowers, the waterfall, the quiet tea table — was gathered just for you.',
    ],
    choices: [
      {
        id: 'faye_inside',
        label: 'Thank you — I’ll step inside now.',
        reply: 'The chamber welcomes you warmly, Princess. Take all the time your heart needs inside.',
        action: 'kneelOffer',
        endsDialogue: true,
      },
      {
        id: 'faye_about',
        label: 'Why was this letter kept hidden here?',
        reply: 'Because the most sincere gifts are meant to be discovered slowly, at your own pace — like reaching the quiet center of a fairytale made just for you.',
        action: 'offerFlower',
        endsDialogue: true,
      },
      {
        id: 'faye_stay',
        label: 'Stay close and watch over this place.',
        reply: 'Always, Princess. It is my deepest honour to guard your secret.',
        action: 'wave',
        endsDialogue: true,
      },
    ],
    repeatChoices: [
      {
        id: 'faye_rep_read',
        label: 'I’ll step inside once more.',
        reply: 'Softly through the roots, Princess — it’s glowing right inside for you.',
        action: 'bow',
        endsDialogue: true,
      },
      {
        id: 'faye_rep_bye',
        label: 'Thank you, Faye.',
        reply: 'With all my warmth, Princess Harini.',
        action: 'kneelOffer',
        endsDialogue: true,
      },
    ],
  },
];

export const NITHEESH_LETTER = {
  salutation: 'Dear Harini,',
  paragraphs: [
    'If you found your way through the meadow, past the river and the quiet tea table, and straight into the hollow of this old tree — then this little secret is finally yours.',
    'I wanted to build something gentle that felt like stepping away from everything loud for a few minutes. A quiet kingdom full of white flowers, calm water, and small creatures who simply notice you and smile. Because honestly, that is the easiest way I could describe the warmth you bring into ordinary days.',
    'Every small memory hidden along these paths is real — our first Snapchat conversation, the late-night talks that slowed the night down, sharing personal things honestly, our college moments, the quiet time spent privately without everyone else knowing, and that sweet little wish we both shared about spending time together at a tea shop.',
    'Nothing here was meant to be grand or overwhelming. I didn’t make this as a game to finish or a checklist to clear. I just secretly wanted to give you a peaceful little place that belongs entirely to you — where you are welcomed as the princess of it, and where you can feel how sincerely our moments matter to me.',
    'More than looking back, I hope we keep adding quiet, unhurried chapters to all of this — more warm cups of tea, more easy conversations, and more simple moments we get to share together.',
  ],
  closing: 'With love,',
  signature: 'Nitheesh ♡',
};

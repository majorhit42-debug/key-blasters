// STORY MODE: "The Great Key Heist". GLITCH, BYTE's corrupted copy, has stolen
// every letter in the galaxy. Each chapter mixes talking with typing challenges.
//
// A beat is either talk  { who, say }
//                 or type { who, say, type, hit? }
// `say` on a type beat is the prompt shown while typing. `hit` damages the boss.
// {NAME} becomes the pilot's name.

export const CAST = {
  byte: { name: 'BYTE', color: '#55ffff' },
  glitch: { name: 'GLITCH', color: '#ff55ff' },
  bread: { name: 'CHEF CRUMB', color: '#ff8800' },
  korok: { name: 'KOROK', color: '#55ff55' },
  hermes: { name: 'HERMES', color: '#ffff55' },
}

export const CHAPTERS = [
  {
    title: 'ALARM AT THE ACADEMY',
    blurb: 'Someone has broken into the Star Academy. Wake up your ship and give chase!',
    threat: 'GLITCH ESCAPING',
    beats: [
      { who: 'byte', say: 'Pilot {NAME}! Wake up! Something is wrong at the Star Academy!' },
      { who: 'glitch', say: 'HA HA HA! I am GLITCH! I just stole every letter in the galaxy!' },
      { who: 'glitch', say: 'Without letters, nobody can type. Nobody can talk. The galaxy will be SILENT!' },
      { who: 'byte', say: 'Oh no. We have to chase him! Type the start-up code to wake the ship.' },
      { who: 'byte', say: 'Wake the ship!', type: 'power on' },
      { who: 'byte', say: 'Now the shields!', type: 'shields up' },
      { who: 'byte', say: 'Warm up the engines!', type: 'engines ready' },
      { who: 'byte', say: 'He is getting away! Launch!', type: 'launch the ship now' },
      { who: 'glitch', say: 'You will never catch me, tiny pilot! Try the Home Row Highway... if you dare!' },
      { who: 'byte', say: 'The Home Row Highway is full of asteroids. Buckle up, {NAME}. Chapter 2 is open!' },
    ],
  },
  {
    title: 'THE HOME ROW HIGHWAY',
    blurb: 'An asteroid belt where every rock is a home row word. Zap them all!',
    threat: 'ASTEROID INCOMING',
    beats: [
      { who: 'byte', say: 'This is the Home Row Highway. The asteroids here are made of home row words!' },
      { who: 'byte', say: 'Type each word to zap the asteroid before it hits us. Fingers on A S D F and J K L!' },
      { who: 'byte', say: 'Here comes one!', type: 'ask dad' },
      { who: 'byte', say: 'Two more!', type: 'a sad lad' },
      { who: 'byte', say: 'A big one!', type: 'fall hall glass' },
      { who: 'byte', say: 'Keep going!', type: 'a flash a dash' },
      { who: 'byte', say: 'The last asteroid!', type: 'half a salad' },
      { who: 'glitch', say: 'Grrr! Those were my best asteroids!' },
      { who: 'byte', say: 'Look! He dropped some letters. We got A, S, D and F back!' },
      { who: 'byte', say: 'His ship is leaking crumbs. I think he flew to the Bakery Moon.' },
    ],
  },
  {
    title: 'THE BAKERY MOON',
    blurb: 'GLITCH froze every oven on the Bakery Moon. Type the recipe to fire them back up.',
    threat: 'OVENS COOLING',
    beats: [
      { who: 'bread', say: 'Help, help! I am Chef Crumb. GLITCH froze my ovens and stole my recipe!' },
      { who: 'bread', say: 'Without the recipe, the whole moon goes hungry. Can you type it for me before the ovens go cold?' },
      { who: 'bread', say: 'Step one!', type: 'mix the flour' },
      { who: 'bread', say: 'Step two!', type: 'add the warm water' },
      { who: 'bread', say: 'Step three!', type: 'knead the dough' },
      { who: 'bread', say: 'Into the oven!', type: 'bake it nice and hot' },
      { who: 'bread', say: 'Now the secret ingredient!', type: 'fresh bread for everyone' },
      { who: 'bread', say: 'My ovens are glowing again! You saved breakfast for the whole moon!' },
      { who: 'bread', say: 'GLITCH ran into the Yellow Halls. Be careful in there. Here, take a loaf for the trip.' },
      { who: 'byte', say: 'Mmm. I do not eat, but it smells amazing.' },
    ],
  },
  {
    title: 'THE YELLOW HALLS',
    blurb: 'Endless yellow hallways and humming lights. Can you find the way out?',
    threat: 'LIGHTS FLICKERING',
    hum: true,
    beats: [
      { who: 'byte', say: 'These halls go on forever. The lights hum. Stay close to me, {NAME}.' },
      { who: 'korok', say: 'Yahaha! You found me! Are you lost?' },
      { who: 'korok', say: 'I know the way out. Type the path I tell you, before the lights go dark!' },
      { who: 'korok', say: 'First...', type: 'left then right' },
      { who: 'korok', say: 'Then...', type: 'down the long hall' },
      { who: 'korok', say: 'Do not stop!', type: 'past the humming lights' },
      { who: 'korok', say: 'Almost there!', type: 'up the twisty stairs' },
      { who: 'korok', say: 'The exit!', type: 'through the red door' },
      { who: 'glitch', say: 'What?! Nobody finds the exit! NOBODY!' },
      { who: 'korok', say: 'Yahaha! Good luck, pilot!' },
      { who: 'byte', say: 'GLITCH is headed for Olympus Station. That is where the fastest messenger in the stars lives.' },
    ],
  },
  {
    title: 'OLYMPUS STATION',
    blurb: 'Race Hermes, the fastest messenger in the stars, to learn where GLITCH is hiding.',
    threat: 'HERMES IS AHEAD',
    pace: 1.3,
    beats: [
      { who: 'hermes', say: 'Greetings, {NAME}! I am Hermes, the fastest messenger in the stars.' },
      { who: 'hermes', say: 'GLITCH stole the letters off my winged boots! I know where his fortress is...' },
      { who: 'hermes', say: '...but I only tell pilots who can beat me in a race!' },
      { who: 'byte', say: 'A typing race? Show him what you can do!' },
      { who: 'hermes', say: 'Ready? GO!', type: 'the gods watch from the clouds' },
      { who: 'hermes', say: 'Not bad! Faster!', type: 'zeus throws the lightning' },
      { who: 'hermes', say: 'Keep up!', type: 'athena is wise and brave' },
      { who: 'hermes', say: 'The final stretch!', type: 'hermes runs faster than the wind' },
      { who: 'hermes', say: 'By Zeus! You are FAST! The fortress of GLITCH is at the very edge of the galaxy.' },
      { who: 'hermes', say: 'Go, {NAME}. Bring back the letters!' },
    ],
  },
  {
    title: 'THE GLITCH FORTRESS',
    blurb: 'The final battle. Type faster than GLITCH can glitch and set every letter free!',
    threat: 'GLITCH ATTACK',
    boss: 'glitch',
    beats: [
      { who: 'glitch', say: 'So. You made it, little pilot. But you cannot type without letters!' },
      { who: 'byte', say: 'We got lots of letters back on the way. Every one you saved is on our side!' },
      { who: 'glitch', say: 'Then let us battle! Type faster than I can glitch!' },
      { who: 'byte', say: 'Zap his shields!', type: 'zap the virus', hit: 20 },
      { who: 'glitch', say: 'Ouch! Lucky shot.' },
      { who: 'byte', say: 'Again!', type: 'return the letters', hit: 20 },
      { who: 'byte', say: 'He is slowing down!', type: 'every key is free', hit: 20 },
      { who: 'glitch', say: 'N-no! My c0de is cr4shing!' },
      { who: 'byte', say: 'Type the sentence with EVERY letter in it to set them all free!', type: 'the quick brown fox jumps over the lazy dog', hit: 40 },
      { who: 'glitch', say: 'Error... error... I just wanted... someone to type with...' },
      { who: 'byte', say: 'Hey, GLITCH. You can come to the Academy. Anyone can learn to type.' },
      { who: 'glitch', say: 'Really? ...Okay. I am sorry I stole the letters.' },
      { who: 'byte', say: 'Every letter is home. The galaxy can talk again! {NAME}, you are a hero!' },
    ],
  },
]

export function chapterUnlocked(p, i) {
  return i === 0 || (p.story?.done || []).includes(i - 1)
}

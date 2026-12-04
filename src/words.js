// Kid-friendly word bank. Lessons filter it down to the letters a player has learned,
// so it needs plenty of words that use only the early keys (home row, then g h, e i...).

const RAW = `
a ad add adds ads all as ask asks dad dads fad fall falls flask lad lads lass sad salad salads alas alfalfa
gas had has hall halls glad flag flags half shall dash flash slash sash hash lag gag ash gash jag gals
see seed seeds feel feels like side hide life kids kid sled sleds idea ideas field fields lake lakes sale ill hill hills
fish dish dig digs jig his is if he she fig figs egg eggs age edge glee flee leaf deal heal seal heel head sea skill
skid ski skies file fake aid said hike hikes jelly lid lids dime file fill gift gifts kiss lie leg legs keg less
rug rugs sure rude ride rides rid red read real rule rules rush rash fur sugar dark jar jars her here hear dear fear far
rake ruler user use used us huge fuel hug hugs dug jug slug glue due sue fresh shark sharks grass hurdle rider
the they that this it at yes yell yard tea eat sat set hat fat rat tree trees true stay day days say tidy sky key keys
sly shy fly gray year yet tiger kitty daisy ready tasty salty dusty heart start great treat street sister fruit light
right sight first just must dirt shirt hurt thirsty eight hat yesterday style tasty turkey turtle little tiny dirty
we was who how what word world work wow slow low show grow row toy toys dog dogs frog frogs go so do of or out our
hour sword wolf owl owls tower flower water house food good look hook foot root story those whose wood would
should yellow hollow follow two too tooth goat goats wild wish window ooh oops sofa shadow worry forty
quiet quit quilt quest squad squid pup pop top stop ship shop help happy puppy sleep play paper pet pets put up pie
pig pool sport power purple apple apples park spot super people pirate pirates pillow pepper hippo party potato
cat cats cake cool cookie catch school pick quick rock sock duck truck clock class cup cute picture castle circle
dice race face ice juice secret rocket pocket chip chips cheese chicken couch crab cloud clouds coach color cookies
move love have give five live very ever over mom me my map time game home more make same some mud mice music milk
smile swim team dream storm video movie vase camp comet magic monster moose mouse summer camera hamster vampire
fox fix six mix taxi exit extra box wax relax max axe
zoo zip zap zero lazy crazy pizza puzzle size prize freeze buzz fizz zigzag zombie lizard wizard blizzard
and in on no not now nine ten one run fun sun bat bed big bug bus book ball bike bird bear blue brown best
an any can man men pan fan tan van win spin twin fin bin den hen pen ten tin bun sunny funny bunny dinosaur
banana bench bean bone boat bubble button bottle dance dinner jungle kind lemon lion moon nest night noise
snake snow spoon star stars stone think tiny train uncle under unicorn winter wonder yarn zebra
asteroid astronaut adventure keyboard champion telescope universe gravity satellite spaceship galaxy planet
planets orbit laser captain mission explorer journey friendly wonderful butterfly volcano treasure mountain
rainbow thunder lightning computer robot robots dragon dragons knight wizard pyramid penguin dolphin elephant
giraffe kangaroo chocolate birthday sandwich basketball football soccer baseball skateboard trampoline
spaceman meteor meteors starship rocketship launch blaster blasters cadet cadets commander admiral control
engine fuel signal radar shield shields cosmic nebula jupiter saturn mars venus mercury neptune pluto
crystal diamond emerald adventure discovery invention experiment science scientist detective mystery
favorite incredible fantastic amazing awesome brilliant excellent perfect practice keyboard faster
zeus hera athena apollo hermes poseidon hades ares artemis olympus hydra medusa pegasus titan cyclops minotaur
hercules perseus korok seed link zelda hyrule paraglider shrine stamina ladybug miraculous kwami tikki plagg
paris akuma bread barber haircut bagel muffin croissant baguette cricket tilly remy gramma farm beyblade launcher
xtreme burst stadium backrooms noclip almond hum
`

export const WORDS = [...new Set(RAW.split(/\s+/).filter(Boolean))]

// Short and simple, for cadets.
export const KID_SENTENCES = [
  'The cat sat on the mat.',
  'I like to play outside.',
  'My dog can run very fast.',
  'We had pizza for dinner.',
  'The sun is hot and bright.',
  'A big frog sat on a log.',
  'I can see the moon at night.',
  'The fish swim in the lake.',
  'Mom made a cake for me.',
  'The red ball is in the box.',
  'I have two cats and a dog.',
  'We go to school on the bus.',
  'The bird sang a happy song.',
  'Dad likes to fix old cars.',
  'Look at the stars in the sky.',
  'The rocket went up to space.',
  'I read a book in my bed.',
  'The duck jumps in the pond.',
  'My sister has a pink bike.',
  'The robot can dance and sing.',
  'Snow is cold and white.',
  'We built a fort in the yard.',
  'The puppy wants to play.',
  'I put on my socks and shoes.',
  'The tiger has big stripes.',
  'Ice cream is a cold treat.',
  'The quick brown fox jumps over the lazy dog.',
  'A green turtle swam to shore.',
  'Six zebras ran past the zoo.',
  'Jack and Max fixed the van.',
  'Cricket and Tilly Green moved to the Big City.',
  'Ladybug and Cat Noir keep Paris safe.',
  'Three, two, one, let it rip!',
  'Link found a Korok hiding under a rock.',
  'Zeus throws lightning from Mount Olympus.',
  'Hermes has wings on his sandals.',
  'Bread gave the cake a fancy new haircut.',
  'Do not noclip into the Backrooms!',
]

// Longer, with more punctuation, for aces.
export const ACE_SENTENCES = [
  'The quick brown fox jumps over the lazy dog.',
  'Pack my box with five dozen jugs of juice.',
  'Practice makes progress, not perfection.',
  'Slow is smooth, and smooth is fast.',
  'Every expert was once a beginner.',
  'The best time to start was yesterday; the next best time is now.',
  'Keep your eyes on the screen and your fingers on the home row.',
  'Accuracy comes first. Speed follows on its own.',
  'Astronauts train for years before they ever leave the ground.',
  'Jupiter is so large that every other planet could fit inside it.',
  'Light from the sun takes about eight minutes to reach the earth.',
  'A good typist rarely looks down at the keyboard.',
  'She sells seashells by the seashore, or so the story goes.',
  'Great things are done by a series of small things brought together.',
  'If you can dream it, you can probably type it faster than you think.',
  'The mission control team counted down from ten to zero.',
  'Waltz, bad nymph, for quick jigs vex.',
  'How vexingly quick daft zebras jump!',
  'Sphinx of black quartz, judge my vow.',
  'Rest your wrists lightly and let your fingers do the work.',
  'Typing is a skill you will use for the rest of your life.',
  'The comet blazed across the night sky, leaving a trail of ice and dust.',
  'Do not rush. Rhythm beats bursts of speed every single time.',
  'Captain, the shields are holding, but the meteors keep coming!',
  'Saturn has rings made mostly of ice, rock, and dust.',
  'Small daily improvements lead to stunning long-term results.',
  'Hercules fought the Hydra, which grew two heads for every one he cut off.',
  'Perseus used a shiny shield so he never had to look straight at Medusa.',
  'In Beyblade X, an Xtreme Finish is worth three points.',
  'Link glided across Hyrule on his paraglider, hunting for Korok seeds.',
  "Marinette and Adrien never guess each other's secret identities.",
  'Gramma Alice has no patience for nonsense, but she loves her family.',
  'In Level 0 of the Backrooms, the fluorescent lights never stop humming.',
  'Bread runs the most stylish barbershop in town, and his customers are pastries.',
]

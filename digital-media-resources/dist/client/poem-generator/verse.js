import {details, suggestWord} from './prompts.js';

// The CMU dictionary is already shipped with Viseme Lab. Only the student's
// own words are looked up. Suggestions come from a small classroom word bank.
let pronunciation = {};
export function useDictionary(dictionary) { pronunciation = dictionary; }
const words = text => text.toLowerCase().replaceAll('’', "'").match(/\p{L}+(?:'\p{L}+)*/gu) || [];
const sounds = word => Object.hasOwn(pronunciation, word) ? pronunciation[word] : '';

export function syllables(text) {
  return words(text).reduce((total, word) => {
    const stress = sounds(word).match(/\d/g);
    if (stress) return total + stress.length;
    const simplified = word.replace(/(?:[^aeiouy]e|[aeiouy]ed|[^dt]ed|[^sxz]es)$/,'');
    return total + Math.max(1, (simplified.match(/[aeiouy]+/g) || []).length);
  }, 0);
}

const wordBank = `ace place face space chase race trace grace bass glass class grass pass last fast past cast vast
air hair care bear share chair stare there square fair pair flare dare wear rare pair art heart start part chart
ark bark dark park spark mark shark lark star far car guitar are bright flight light right night sight height bite
kite white write fight might tight delight midnight tonight fright quite invite high fly sky cry lie dry why eye try
tie reply sigh pie my by blue true two new grew you through do drew flew zoo few too glue clue view dew shoe knew
bay day clay play way gray say stay away today display spray sway ray tray gray may parade shade made blade fade
rain train plain again chain lane grain main plane pain cane moon tune soon noon spoon balloon June dune room bloom
broom zoom gloom loom sun fun run one done begun won none out shout trout doubt about cloud loud proud crowd
ground round found sound brown crown town down clown now bow how snow glow grow show slow know flow go low throw
below row home roam foam alone stone bone phone grown own known road toad load code rose nose goes knows chose
close those tree bee sea me free key knee be we green seen dream stream gleam beam team clean queen screen between
sleep deep sheep keep sweep leap sweet feet meet street seat heat beat neat treat beach reach teach peach each
lightning spring wing sing thing bring king swing ring string everything morning song long strong belong along wrong
ball all fall wall small tall call hall leaf brief reef belief life knife cat hat bat sat flat that mat chat rat
dog log fog frog bog fox box rocks socks clocks locks blocks red bed said head thread bread spread read instead
bird heard word third stir fur purr blur her land sand hand stand band grand end friend bend send spend lend
cold gold told hold old bold fold wild child smile mile style while ride tide side wide hide guide inside fire wire
higher tire mice ice nice twice slice wave brave cave save gave whale trail sail tail pale scale tale snail hill still
fill thrill chill spill wind pinned skin thin chin win begin spin grin in book look took shook brook cook hook see
wood good stood could food mood great late gate wait plate skate fate date warm storm form near clear dear cheer fear
here hear year appear ear roar door more shore floor explore before four store core soar roar just trust dust must
best rest nest chest west quest beat seat sheet white find mind kind behind blind shine mine line pine fine sign
time rhyme climb chime sky blue pink think blink sink drink wink song heart love dove above glove rain lane
boat float coat note wrote sand hand map cap tap lap snap clap dream tiny stream school pool cool rule tool jewel
mouse house quiet riot back track black pack snack crack stack bright bread old treasure measure pleasure weather
feather together silver river shiver giver star jar far car guitar train plain purple turtle shell bell tell well spell
lake shake cake take make wake snake flake brake break fake bake awake lakes shakes cakes takes makes wakes snakes flakes breaks
light lights nights sights heights kites flights sings rings wings things swings springs strings trees sleep sleeps keeps deep steep
face space chase race place grace trace place raincoat note boat float wrote sound found ground around pound wide side glide tide hide
rock clock dock block knock walk talk chalk hawk dark bark park spark start heart part snowflakes snowflake one fun two true
dream dreams beams teams streams seems cheeks weeks peaks seeks walk walks talks hawks rain trains lanes plains chains rains
mouse house blouse horse course source sky fire higher desire wire tire choir leaves sleeves weaves breeze freeze please cheese knees
island coast toast most ghost host stand trees breeze cheese knees please freeze seas crown down frown town`;
const bank = [...new Set(words(wordBank))];
function rime(word) {
  const p = sounds(word).split(' ');
  let i = p.findLastIndex(s => /[12]$/.test(s));
  if (i < 0) i = p.findLastIndex(s => /0$/.test(s));
  return i < 0 ? '' : p.slice(i).join(' ').replace(/\d/g, '');
}
export function rhymes(text) {
  const target = words(text).at(-1);
  if (!target) return [];
  const ending = rime(target);
  const fallback = target.match(/[aeiouy]+[^aeiouy]*e?$/)?.[0];
  return bank.filter(w => w !== target && (ending ? rime(w) === ending : fallback && w.endsWith(fallback)));
}

export const forms = {
  quick: ['Quick poem', 'Tell a story in pairs of rhyming lines.', 'Popular'],
  free: ['Free verse', 'Follow an image or a feeling without a set rhyme or beat.', 'Popular'],
  line: ['Line by line', 'Pick a suggestion or write your own next line.', 'Popular'],
  haiku: ['Haiku', 'Capture a moment in 5, 7 and 5 syllables.', 'Short forms'],
  acrostic: ['Acrostic', 'The first letters spell out your topic from top to bottom.', 'Short forms'],
  cinquain: ['Didactic cinquain', 'A noun, two adjectives, three actions, four words and a final noun.', 'Short forms'],
  tanka: ['Tanka', 'Five lines with 5, 7, 5, 7 and 7 syllables.', 'Short forms'],
  limerick: ['Limerick', 'Five playful lines with an AABBA rhyme pattern.', 'Rhyme'],
  couplets: ['Rhyming couplets', 'Each pair of lines ends in a rhyme.', 'Rhyme'],
  sonnet: ['Sonnet', 'Fourteen lines that rhyme ABAB CDCD EFEF GG.', 'Rhyme'],
  villanelle: ['Villanelle', 'Two lines take turns returning in this 19-line poem.', 'Rhyme'],
  narrative: ['Narrative poem', 'Tell a story in four short scenes.', 'More styles'],
  love: ['Love poem', 'Write a warm dedication to someone or something you love.', 'More styles'],
  concrete: ['Concrete poem', 'Arrange your words into a shape. Save a picture to keep the spacing.', 'More styles'],
  alliteration: ['Alliteration', 'Play with words that start with the same letter as your topic.', 'Word play']
};
export const moods = {
  dreamy: {
    label:'Dreamy', adjective:'sleepy', noun:'dream', verbs:['drifting','dreaming','floating','waking'],
    phrase:'I forget the time', color:'silver', object:'a folded moon', sound:'a distant lullaby',
    lines:['A cloud unbuttons its white coat.', 'The moon has left a light on for us.', 'Somewhere a bell is half asleep.', 'I catch the last of the sunlight in a jar.'],
    pairs:[['A silver river curls from sight,','Unspooling ribbons through the night.'],['The moon unties a silver thread','And sews a pillow for my head.'],['The clouds unroll a secret stair.','My feet forget they need the air.'],['A little lantern starts to sway.','I watch it float a dream away.']],
    haiku:['stars drift out of reach','soft dawn breaks the mist','one cloud coming loose'],
    turns:['I wake with a star in hand','how long have I been dreaming?','I have been this small before']
  },
  funny: {
    label:'Funny', adjective:'silly', noun:'giggles', verbs:['bouncing','sneezing','wobbling','giggling'],
    phrase:'My cheeks hurt again', color:'lemon', object:'a dancing sock', sound:'a hiccup in a tuba',
    lines:['A duck clears its throat in the front row.', 'Somebody has taught my shoes to sing.', 'The mayor arrives in pajamas.', 'My left sock takes a bow.'],
    pairs:[['A frog in boots begins to sing.','A snail applauds with everything.'],['My hat takes off to join the show','And leaves my hair with nowhere to go.'],['A sandwich asks me for a bite.','I tell it that would be impolite.'],['A duck insists on being heard.','Its speech is just a single word.']],
    haiku:['my shoes start to laugh','a frog takes a bow','one spoon starts to dance'],
    turns:['I try to keep a straight face','even the moon starts to laugh','now my socks are telling jokes']
  },
  mystery: {
    label:'Mysterious', adjective:'hidden', noun:'secret', verbs:['hiding','listening','creeping','searching'],
    phrase:'Who left these footprints?', color:'violet', object:'a nameless key', sound:'three knocks from under the floor',
    lines:['I count one shadow too many.', 'Somebody has written my name in the dust.', 'One door is missing from the map.', 'The wind whispers a name I almost know.'],
    pairs:[['A crooked key, a lock of stone,','A ticking clock with hands of bone.'],['A shadow slips beneath the stair.','I turn around. Nobody’s there.'],['A window blinks across the street.','The footprints stop beneath my feet.'],['I find a note beneath a chair.','It says to look for what isn’t there.']],
    haiku:['footsteps in the fog','one door left ajar','two shadows, one voice'],
    turns:['why is there one extra chair?','someone else has found the key','I can hear my name again']
  },
  bold: {
    label:'Adventurous', adjective:'fearless', noun:'courage', verbs:['racing','jumping','climbing','diving'],
    phrase:'We make our way', color:'golden', object:'a windblown map', sound:'the snap of a sail',
    lines:['We trade our last coins for a compass.', 'The trail vanishes under a waterfall.', 'I tighten the laces on both of my boots.', 'There is still sky above the highest peak.'],
    pairs:[['The map runs out. We walk till dawn','To find the footprints of a fawn.'],['The compass spins, the mountains call.','We climb the tallest one of all.'],['The river roars. We raise the sail','And race the thunder down the trail.'],['A hundred miles of open sky,','A running start, a chance to fly.']],
    haiku:['new trails lead us on','wind fills the white sails','one last peak to climb'],
    turns:['I take the long way back home','we can see beyond the hills','no one has been here before']
  }
};

export const prompts = [
  ['fox','quiet','pine forest','forest'], ['whale','gentle','open sea','coast'],
  ['balloon','striped','old town','sky'], ['robot','rusty','clock shop','sky'],
  ['turtle','tiny','coral reef','coast'], ['dragon','shy','moonlit cave','forest'],
  ['pencil','lucky','classroom','sky'], ['frog','bright','lily pond','forest'],
  ['kite','red','rooftop','sky'], ['snowflake','silver','frozen lake','forest'],
  ['crab','grumpy','tide pool','coast'], ['owl','wise','oak tree','forest'],
  ['comet','glowing','night sky','sky'], ['dolphin','curious','blue lagoon','coast'],
  ['lantern','golden','meadow','forest'], ['sailboat','brave','harbor','coast']
];
export function pick(items) { return items[Math.floor(Math.random() * items.length)]; }
export function sample(items, size) {
  const list = [...items];
  const result = [];
  while (list.length && result.length < size) result.push(list.splice(Math.floor(Math.random()*list.length),1)[0]);
  return result;
}
const cap = t => t.charAt(0).toUpperCase()+t.slice(1);
const titleCase = s => s.split(' ').map((w,i)=>i && /^(of|the|in|a|an|at|and|to|on)$/.test(w) ? w : cap(w)).join(' ');
const trim = s => s.trim().replace(/\s+/g,' ').replace(/[!.,;:?\s]+$/,'');
const bare = s => trim(s).replace(/^(?:the|an?)\s+/i,'');
const definite = s => /^(my|our|their|her|his|your|this|that|these|those|some)\s/i.test(s) || /^[A-Z]/.test(s) ? s : 'the '+s;
const article = s => /^(hour|honest|heir)/i.test(s) || (/^[aeiou]/i.test(s) && !/^(?:uni[vc]|user|one)/i.test(s)) ? 'an ' : 'a ';
const join = (...stanzas) => stanzas.map(lines=>lines.join('\n')).join('\n\n');
function context(input) {
  const subject = input.form==='acrostic' ? trim(input.topic) : bare(input.topic);
  if (!/[\p{L}\p{N}]/u.test(subject)) throw new Error('Enter a topic in words or try Surprise me.');
  const key = Object.hasOwn(moods,input.mood) ? input.mood : 'dreamy';
  const mood = moods[key];
  const adj = trim(input.detail||'')||mood.adjective;
  const location = bare(input.place||'')||'garden';
  const place = definite(location);
  const full = adj+' '+bare(subject);
  const terms=Object.fromEntries(Object.keys(details).map(k=>[k,trim(input.words?.[k]||'')||suggestWord(k)]));
  for (const k of ['animal','object','treasure']) terms[k]=bare(terms[k])||suggestWord(k);
  return { key, subject, mood, adj, location, place, full, words:terms, thing: definite(bare(subject)), named:titleCase(subject), setting:titleCase(location) };
}

const sketches = [
  [/\b(?:fox|cat|kitten|dog|puppy|wolf|bear|rabbit|bunny|tiger|lion|squirrel)s?\b/i,
    ['A pair of ears, a flash of gold,','A trail of paw prints in the cold.'],
    ['One padded step, a pause, a leap,','And all the leaves are wide awake from sleep.']],
  [/\b(?:whale|dolphin|turtle|shark|ocean|sea|fish|beach|crab|sailboat|wave)s?\b/i,
    ['A wave rolled in, a shell rolled out,','A silver tail made one last spout.'],
    ['We found a shell beside the shore','That held the ocean’s longest roar.']],
  [/\b(?:dragon|flame|fire|castle|knight|wizard|witch|magic|dinosaur)s?\b/i,
    ['One little spark, a smoky ring,','A sudden rush of scale and wing.'],
    ['A tower trembled on the hill.','The guard forgot to stand quite still.']],
  [/\b(?:owl|bird|eagle|parrot|kite|balloon|plane|butterfly|bees?)s?\b/i,
    ['The rooftops shrank to squares of red,','A paper town, a tiny shed.'],
    ['We traced a circle on the breeze','And saw the tops of all the trees.']],
  [/\b(?:robot|computer|game|pixel|camera|phone|code|car|train)s?\b/i,
    ['A tiny bulb began to blink.','I nearly heard the circuits think.'],
    ['A box of gears, a twist of wire,','A spark as small as candle fire.']],
  [/\b(?:school|book|pencil|pen|teacher|class|desk|notebook|paper|library)s?\b/i,
    ['A page curled up, a sentence flew,','The ink ran off and stained my shoe.'],
    ['A pencil scratched a little tune.','A letter grew into a moon.']],
  [/\b(?:space|moon|comet|star|mars|sun|rocket|galaxy|planet)s?\b/i,
    ['We watched a star forget to land','And caught a planet in one hand.'],
    ['The earth became a marble, small','Enough to roll along the hall.']],
  [/\b(?:soccer|basketball|football|baseball|hockey|ball|tennis|sport)s?\b/i,
    ['One second left, a breath, a shout,','A crowded room turned inside out.'],
    ['I heard the thunder of the crowd','And felt my heart beat twice as loud.']]
];

// Pick a pair of rhyming lines as a unit. Vary both the shape of a
// sentence and what happens in it, while keeping the student's words.
const choose = list => pick(list.split('|'));
const noun = s => article(s)+s;
function palette(c) {
  const moods = {
    dreamy:['mist|moonlight|starlight|silence|snow|sunlight|dawn|music|twilight','velvet|sleepy|silver|cloudy|quiet|gentle|misty|drowsy','dreams|stars|wishes|feathers|snowflakes|petals|seeds|notes'],
    funny:['jelly|popcorn|laughter|lemonade|gravy|bubble gum|jazz|glitter','rubber|dizzy|crooked|wobbly|cheeky|clumsy|squeaky|silly','socks|spoons|bananas|jokes|buttons|giggles|tacos|bubbles'],
    mystery:['fog|shadow|silence|midnight|mist|thunder|smoke|frost','hidden|secret|hollow|crooked|strange|shadowy|ghostly|silent','clues|keys|whispers|footprints|secrets|riddles|shadows|masks'],
    bold:['thunder|lightning|sunlight|wind|fire|rain|gold|ice','wild|roaring|fearless|rugged|mighty|stormy|restless|daring','flags|maps|treasures|sails|sparks|arrows|stories|kites']
  };
  const [air,texture,things]=moods[c.key];
  return { air:choose(air), texture:choose(texture), things:choose(things),
    when:choose('At dawn|At first light|One night|Last spring|At noon|One day|At dusk|Last fall|At ten|One May|At three|Last night'),
    where:choose('hill|road|wall|bridge|mill|trail|gate|stream|lake|shore|wood|field|pond|pier|lane|well|brook|creek'),
    verb:choose('found|met|saw|drew|heard|watched|spied') };
}
function quickPairs(c,n) {
  const {place,thing,full,words:w}=c;
  const hero=noun(full), friend=noun(w.quality+' '+w.animal), gift=noun(w.color+' '+w.object);
  const {air,texture,things,when,where,verb}=palette(c);
  const start=pick([
    [`${when} I ${verb} ${hero} by the gate,`,`Counting ${things} on a plate.`],
    [`${when} I saw ${hero} take flight,`,`A flash of ${air} in the ${texture} light.`],
    [`${when} I drew ${hero} in blue,`,`Then ${air} split the page in two.`],
    [`${when} I dreamed of ${hero} by a stream,`,`With ${things} caught in every seam.`],
    [`${when} I wrote “${full}” in the sand,`,`And felt the ${air} take my hand.`],
    [`${when} I ${verb} ${hero} on the floor`,`Behind a ${texture} little door.`],
    [`From the ${where} I heard ${hero} call,`,`A ${texture} voice that shook the wall.`],
    [`${cap(hero)} came to town,`,`Wearing ${things} for a crown.`],
    [`Who put ${hero} in my shoe`,`With all those ${things} tucked in too?`],
    [`${cap(hero)} stole my hat`,`And traded it for ${noun(texture)} cat.`],
    [`I followed ${thing}, ${c.adj} and slow,`,`Where little rivers of ${air} flow.`],
    [`${cap(hero)} crossed the ${where} at night,`,`A trail of ${things} shining bright.`],
    [`${when} a letter came by sea`,`From ${hero} addressed to me.`],
    [`${when} ${hero} sailed away`,`On waves of ${air} across the bay.`],
    [`${cap(hero)} heard the news`,`And packed a pair of ${texture} shoes.`],
    [`${when} I made ${hero} a bed`,`With ${things} for a pillow by its head.`]
  ]);
  const motion=pick([
    [`Near ${place}, ${w.action} high,`,`We left a trail of ${things} across the sky.`],
    [`We went ${w.action} through ${place} in the rain,`,`And caught the last ${texture} train.`],
    [`Past ${place} we went ${w.action} in a line,`,`With ${air} on our sleeves like bits of vine.`],
    [`In ${place}, ${w.action} to a tune,`,`We sent a bag of ${things} to the moon.`],
    [`${cap(w.action)} on past ${place}, round the bend,`,`I hoped this ${texture} day would never end.`],
    [`We left ${place} far behind,`,`${cap(w.action)} down the only path that we could find.`],
    [`Beyond ${place} the ${air} turned to gold,`,`We kept on ${w.action} in the cold.`],
    [`${cap(w.action)} by ${place} in the sun,`,`We gathered ${things} one by one.`],
    [`The ${where} by ${place} led the way,`,`We followed, ${w.action} half the day.`],
    [`In ${place} we went ${w.action} by a tree`,`That shook a shower of ${things} over me.`],
    [`${cap(w.action)} past ${place}, side by side,`,`We rode a wave of ${air} like a tide.`],
    [`We went ${w.action} near ${place} after dark,`,`Each footstep glowing like ${noun(texture)} spark.`]
  ]);
  const discovery=pick([
    [`I heard ${noun(w.sound)} behind a stone,`,`${cap(gift)} lay there all alone.`],
    [`${cap(gift)} caught the light,`,`Its ${w.sound} sent ${things} into flight.`],
    [`Then came ${noun(w.sound)} behind the wall,`,`And out rolled ${gift}, ${texture} and small.`],
    [`I held ${gift} very near,`,`And heard ${noun(w.sound)}, so sharp and clear.`],
    [`We found ${gift} by the track,`,`I gave ${noun(w.sound)}. It answered back.`],
    [`${cap(w.sound)}! A flash of ${air}, then a glow,`,`${cap(gift)} rose up from below.`],
    [`I turned ${gift} like a key,`,`And ${noun(w.sound)} came skipping out to sea.`],
    [`${cap(gift)} full of ${things} fell down,`,`Its ${w.sound} woke up the whole wide town.`],
    [`${cap(gift)} washed ashore,`,`One ${w.sound}, then two, then twenty more.`],
    [`Beside the ${where} we heard ${noun(w.sound)} at last,`,`And watched ${gift} hurry past.`],
    [`Out of the ${air} with ${noun(w.sound)} of delight,`,`${cap(gift)} came into sight.`],
    [`I hid ${gift} in a tree,`,`Its ${w.sound} still follows after me.`]
  ]);
  const ending=pick([
    [`${cap(friend)} took me by the hand,`,`And showed me where the ${things} land.`],
    [`Then ${friend} swept out of sight,`,`And left the ${where} wrapped up in white.`],
    [`I asked ${friend} what to do.`,`“${choose('Look up|Look down|Turn round|Hold on|Step back|Wake up')},” it said. “It’s up to you.”`],
    [`${cap(friend)} softly shut the door.`,`But I could hear the ${things} once more.`],
    [`I waved to ${friend} by the track,`,`And promised I’d come ${w.action} back.`],
    [`${cap(friend)} winked at me,`,`Then vanished in the ${air} by the sea.`],
    [`${cap(friend)} led me home to bed,`,`With ${things} still circling my head.`],
    [`${cap(friend)} stopped to write my name`,`In letters made of ${texture} flame.`],
    [`${cap(friend)} by the ${where} began to sing.`,`I shut my eyes and felt the world take wing.`],
    [`And even now, when ${things} fill the sky,`,`I see ${friend} go ${w.action} by.`],
    [`${cap(friend)} watched the ${air} turn blue.`,`I saved the ${w.object} just for you.`],
    [`${cap(friend)} pointed to the sun.`,`Our ${texture} journey had just begun.`],
    [`And who was there beside the ${where} to see?`,`Just ${friend}, ${thing} and me.`],
    [`${cap(friend)} took the ${w.object} away,`,`I still can hear that ${w.sound} today.`]
  ]);
  const image=sketches.find(([pattern])=>pattern.test(c.subject))?.slice(1);
  const extras=[
    ...c.mood.pairs,...(image||[]),
    [`Along the ${where} we found a trail`,`Of ${things} left behind a snail.`],
    [`A cloud of ${air} caught my eye,`,`It had the shape of ${noun(texture)} pie.`],
    [`I watched ${thing} plant a seed,`,`It grew into a book at lightning speed.`],
    [`Our shadows stretched across the ground,`,`But only ${thing} made a sound.`],
    [`A hundred ${things} came into view,`,`I tried to count them all with you.`],
    [`The ${where} was washed in ${w.color} light,`,`A little island in the night.`],
    [`The ${w.animal} raised a paper sail`,`And steered us through a ${texture} gale.`],
    [`I thought of ${place} long ago,`,`Half buried in the ${texture} snow.`],
    [`We heard the ${w.sound} ring loud and clear`,`Our ${w.animal} guide was drawing near.`]
  ];
  const fill=sample(extras,2*n-4);
  const pairs=[start,motion,...fill.slice(0,n-2),discovery,...fill.slice(n-2),ending];
  return pairs;
}

function couplets(c,n) {
  const {words:w,place,full}=c;
  const gift=noun(w.color+' '+w.object), friend=noun(w.quality+' '+w.animal);
  const {when,where,air,things,texture}=palette(c);
  return [
    pick([
      [`${cap(noun(full))} by ${place} at night`,`Held ${gift} to the light.`],
      [`${when} I saw ${noun(full)} by the sea`,`Bring ${gift} from ${place} to me.`],
      [`In ${place}, ${noun(full)} found`,`${cap(gift)} buried underground.`],
      [`${cap(noun(full))} came through ${place} at noon`,`With ${gift} and a silver spoon.`],
      [`${when} ${noun(full)} stopped by ${place} to play`,`And gave ${gift} away.`],
      [`${cap(noun(full))} brought ${gift} to town`,`And turned ${place} upside down.`],
      [`Near ${place}, ${noun(full)} dreamed of flight`,`On ${gift} as light as a kite.`]
    ]),
    pick([
      [`${cap(friend)} by the ${where} stood still,`,`Watching the ${air} roll down the hill.`],
      [`${cap(friend)} dressed in blue`,`Left a trail of ${things} and dew.`],
      [`${cap(friend)} took a chance`,`And taught the ${things} how to dance.`],
      [`Out of the ${air} with a terrible roar`,`Came ${friend} through the door.`],
      [`${cap(friend)} ran past my feet,`,`Chasing its ${texture} shadow down the street.`]
    ]),
    pick([
      [`I heard ${noun(w.sound||'chime')} from the ${where} last night,`,`${cap(w.action||'dancing')} in the ${texture} light.`],
      [`A little ${w.sound} rang through the air,`,`We went ${w.action} up a ${texture} stair.`],
      [`Then ${w.action} through the ${air} in town,`,`We heard ${noun(w.sound||'chime')} and all sat down.`],
      [`There came ${noun(w.sound||'chime')} across the bay,`,`That sent us ${w.action} on our way.`]
    ]),
    pick([
      [`${w.friend} brought ${w.food} for us to share,`,`We ate beneath the ${texture} branches there.`],
      [`${w.friend} packed some ${w.food} for the ride,`,`With half a dozen ${things} tucked inside.`],
      [`And ${w.friend} set some ${w.food} upon a plate,`,`Beside the ${where} where we agreed to wait.`]
    ]),
    pick([[`At ${w.time} came the ${w.weather}, soft and slow,`,`And we were off to see the ${air} glow.`],
      [`By ${w.time} all the ${w.weather} passed us by,`,`And left a trail of ${things} in the sky.`]]),
    pick([[`The scent of ${w.smell} lingered in the air,`,`I still keep the ${w.treasure} that we found there.`],
      [`I took the ${w.treasure} back across the foam,`,`The smell of ${w.smell} followed me home.`]])
  ].slice(0,n);
}

function freeStanzas(c) {
  const {thing, full, mood:m, place, words:w}=c;
  const {air,texture,things,when,where}=palette(c);
  const gift=noun(w.color+' '+w.object);
  const [first,second,third]=sample(m.lines,3);
  return [
    pick([
      [`In ${place} at ${w.time},`,`${noun(full)} is ${w.action}`,`as if the ${w.weather} were music.`],
      [`${cap(noun(full))} at ${w.time}.`,`The ${w.weather} has come ${w.action}`,`all the way to ${place}.`],
      [`By ${w.time}, ${place} is full of ${w.weather}.`,`I draw ${noun(full)}`,`${w.action} in the ${air}.`],
      [`The ${w.weather} begins at ${w.time}.`,`Here is ${place}, here is ${thing},`,`${c.adj} and ${w.action} among the ${things}.`],
      [`I dreamed of ${place} at ${w.time}.`,`In my dream, ${noun(full)}`,`was ${w.action} under a sky full of ${w.weather}.`],
      [`${cap(w.action)} through ${place},`,`I lost the ${w.weather} and found ${noun(full)}.`,`That was just before ${w.time}.`]
    ]),
    pick([
      [`I hear ${noun(w.sound)} inside ${gift}.`,`It smells of ${w.smell} and ${air}.`,`Is this what ${w.feeling} sounds like?`],
      [`${cap(w.sound)}. ${cap(w.sound)}. ${cap(w.sound)}.`,`On the ${where}, ${gift}`,`full of ${w.smell} and ${w.feeling}.`],
      [`${cap(w.feeling)} has the shape of ${gift},`,`the smell of ${w.smell},`,`the ${w.sound} of a door letting in ${air}.`],
      [`There is ${gift} on the ${where}.`,`One ${w.sound} and the air fills with ${w.smell}.`,`I have no other word for it but ${w.feeling}.`]
    ]),
    [pick([`How ${c.adj} it all seems now.`,`I listen for ${thing}.`,`${cap(w.time)} again.`,`Even the ${where} holds its breath.`]),
      first,pick([`I tuck ${m.object}`,`I fold the ${w.weather}`,`I slip a handful of ${things}`]),
      pick([`into my coat pocket.`,`between the pages of my book.`,`into the last envelope.`,`under my pillow.`])],
    [`${when} I go back to ${place}.`,second,`The ${where} is still ${w.color}.`],
    [`On the far side of the ${where},`,`a little ${air} clings to ${thing}.`,third],
    [`No more ${w.sound}.`,`Just the ${texture} hush of ${place}`,`and the scent of ${w.smell} on my hands.`]
  ];
}

export function nextLines(input,body='',recent=[]) {
  const c=context({...input,form:'line'});
  const {thing,place,full,mood:m,words:w}=c;
  const {when,where,air,things,texture}=palette(c);
  const lines=[...m.lines,`I could hear ${m.sound}.`,`I found ${m.object} inside my shoe.`,
    `I followed ${thing} to ${place}.`,`We stood at the edge of ${place}.`,
    `“What do you see?” I asked ${thing}.`,`I wrote “${full}” in the sand.`,
    `${w.friend} went ${w.action} down the ${where}.`,`At ${w.time}, we heard ${noun(w.sound)} from the ${where}.`,
    `A little ${w.animal} brought us ${noun(w.object)}.`,`${w.friend} and I counted the ${things}.`,
    `${cap(noun(w.animal))} came ${w.action} out of the ${air}.`,`The ${w.object} felt strangely ${texture}.`,
    `${when} ${w.friend} called me back to ${place}.`,`Every ${w.sound} sounded like ${noun(w.animal)}.`,
    `We filled the ${w.object} with ${things}.`,`I held the door for the ${air}.`,
    `Then the world tipped sideways.`,`We took the long way home.`,`I put my ear to the ground.`];
  const used=new Set([...body.split('\n'),...recent]);
  return sample(lines.filter(line=>!used.has(line)),3);
}

// The blanks are chosen by spoken length. The title can hold a phrase
// that's too long to fit on one line without cutting the student's words.
function fit(word, size, patterns) {
  const candidates = patterns.map(p => p.replace('_', () => word)).filter(s => syllables(s)===size);
  return candidates.length ? pick(candidates) : '';
}
function shortVerse(c,tanka) {
  const {location,adj,subject,mood:m,full,words:w}=c;
  const {air,where,things}=palette(c);
  const places=['_','the _','near _','by the _','past the _','_ at dawn','the _ sleeps','the _ wakes','_ in bloom',
    'beyond the _','light on the _','dusk in the _','the _ at dusk','first snow on the _','mist above the _',
    'night folds round the _','dawn across the _','_ after rain','_ at night','_ in spring','_ at noon','under the _',
    'leaves on the _','_ in the rain','sunrise at the _','last light on the _','the edge of the _','the _ turns gold'];
  const nouns=['_','the _','one _','your _','my _','this _','that _','lost _','still _','no _','each _','our _',
    'the _ takes flight','a _ floats by','my _ makes no sound','the _ drifts away','the _ slips through rain','the _ in my hand',
    'the _ in the grass','_ against the sky','where the _ once stood','under the _ again','a single _','only the _','_ at dusk','the _ moves','the _ waits',
    'the _ drifts past','the _ turns back','the _ holds its breath','the _ slips away','the _ looks up at me',
    'the _ leaves a thin trail','the _ is gone with the wind','the _ waits for the moon','the _ melts into night',
    'I see the _ fade from view','the _ turns toward the light','the _ at rest','one last _','the first _',
    'the _ shines','_ in bloom','_ in the mist','_ on the wind','the _ in flight','_ in the rain','the _ alone'];
  const verbs=['_','the _','one _','my _','that _','as the _','once the _','the _ here','my _ here',
    'one _ at dusk','my _ at dawn','the _ in snow','a _ in mist','the _ so still','first the _ twice',
    'the _ out loud','the _ up high','the _ down low','the _ nearby','the _ alone','the _ to me','now the _','and the _','the last _','the _ twice','the _ here','the _ once more',
    'the _ at dawn','the _ at night','the _ in spring','the _ in rain','the _ by the lake','below me the _',
    'the _ in the sun','overhead the _','the _ in the wind','by the stream the _','the _ in my dream',
    'the _ under the moon','the _ in the first light','beyond the gate the _','once again the _'];
  const object=w.quality+' '+w.object;
  const locationLine=fit(location,5,places);
  const objectLine=fit(object,5,nouns) || fit(w.object,5,nouns);
  const subjectLine=fit(full+' '+w.verb,7,verbs) || fit(subject+' '+w.verb,7,verbs) || fit(full,7,nouns) || fit(subject,7,nouns);
  const start=locationLine || fit(adj,5,nouns) || 'a break in the clouds';
  const end=objectLine || pick(m.haiku.filter(s=>syllables(s)===5)) || 'the sun sinks from view';
  const lines=pick([[start,subjectLine||'a leaf turns the sky over',end],[end,subjectLine||'a leaf turns the sky over',start]]);
  if (tanka) {
    const animal=w.color+' '+w.animal;
    const fourth=fit(animal,7,nouns)||fit(w.animal,7,nouns);
    const fifth=fit(w.action,7,['I go _ in the rain','we go _ through the mist','_ on the edge of spring','_ in the last of day',
      'still _ after the storm','_ past the open gate','I go _ with the sun','_ till the moon comes out','_ all the way to school','_ where the shadows grow','I keep _ all the way','_ into the night','_ under the moon','still _ by the stream',
      '_ past the old gate','_ home in the rain','_ all the way home','_ through the woods','_ in the sun','_ in the rain',
      '_ till dawn','_ again','still _','_','I am _ tonight','_ to the sea','_ next to me','_ into the mist','_ across the field',
      `_ past the ${where}`,`_ through the ${air}`,`_ with the ${things}`]);
    lines.push(fourth||pick(m.turns.filter(s=>syllables(s)===7))||'I take the long way back home',fifth||'the road back is full of stars');
  }
  const body=lines.join('\n');
  const missing=[adj,subject,location,w.object,w.quality,w.verb,...(tanka?[w.color,w.animal,w.action]:[])].filter(word=>!body.includes(word));
  return {title:titleCase((body.includes(full)?subject:full)+' · '+location),body,
    hint:missing.length?'Some words didn’t fit the syllable pattern. Try shorter words or add them with Edit.':''};
}

const alphabet = {
  a:'amber|airy|acorns|awaken|At dusk|Around the bend',
  b:'brave|blue|birds|bounce|By the bridge|Beneath the waves',
  c:'clever|curious|cats|climb|Close to home|Cloud by cloud',
  d:'daring|drowsy|dragons|dance|Down the road|Deep in the woods',
  e:'eager|emerald|elves|explore|Even now|Early in the day',
  f:'fancy|fearless|foxes|fly|Far from home|For one breath',
  g:'green|gentle|geese|glide|Glancing up|Guided by starlight',
  h:'happy|hungry|horses|hide|Here at last|High on the hill',
  i:'icy|indigo|iguanas|imagine|In the distance|Inside my dream',
  j:'jolly|jittery|jays|jump|Just then|Just past the gate',
  k:'kind|keen|kittens|kick|Knee-deep in grass|Keeping very still',
  l:'lucky|little|lizards|leap|Late at night|Long before dawn',
  m:'mighty|merry|mice|march|Miles away|Mile after mile',
  n:'noisy|nimble|newts|nap|Near the window|Now and then',
  o:'orange|odd|otters|orbit|Out of sight|Once upon a time',
  p:'proud|purple|penguins|parade|Past the trees|Peeking out',
  q:'quiet|quirky|quails|quiver|Quietly|Quick as a wink',
  r:'red|restless|rabbits|race|Right there|Round the corner',
  s:'silver|sleepy|snakes|slide|Somewhere nearby|Softly',
  t:'tiny|timid|turtles|travel|Through the mist|Tonight',
  u:'unusual|upbeat|unicorns|unite|Under the stars|Up on the roof',
  v:'velvet|violet|vines|vanish|Very slowly|Venturing outside',
  w:'wild|wise|wolves|wander|Without a sound|When evening falls',
  x:'xylophone|x-ray|fish|swim|X marks the spot where|X is the place where',
  y:'yellow|young|yaks|yawn|Yesterday|Year after year',
  z:'zany|zigzag|zebras|zoom|Zipping along|Zigzagging home'
};
function letterKey(char) {
  return char.toLowerCase().normalize('NFD').charAt(0);
}
function acrostic(c) {
  const letters = Array.from(c.subject).filter(l=>/\p{L}/u.test(l));
  if (!letters.length) throw new Error('Type a word with letters for the acrostic.');
  if (letters.length>32) throw new Error('Choose a word or phrase with up to 32 letters.');
  const {mood:m,full,place,thing,words:w} = c;
  const {air,texture,where,things}=palette(c);
  const fragments = [
    pick([`I see ${noun(full)} ${w.action}`,`${noun(full)} comes ${w.action} by`,`I dream of ${thing}, ${c.adj} and ${w.action}`]),
    pick([`I hear ${noun(w.sound)} near ${place}`,`${place} rings with ${noun(w.sound)}`,`${noun(w.sound)} rolls across ${place}`]),
    pick([`${noun(w.animal)} carries ${noun(w.object)}`,`I give ${noun(w.object)} to ${noun(w.animal)}`,`${noun(w.animal)} guards my ${w.object}`]),
    `I find ${m.object}`, `I listen to the ${air}`, `I hold out my hands for ${things}`, `I think about ${thing}`,
    `I let the ${texture} day slip by`, `I draw a map of ${place}`, `I count the ${things}`, `I follow a ${texture} trail`,
    `I leave a note by the ${where}`,`I take another step`,`I watch the light go by`,`I call your name`,`I close my eyes`
  ];
  const start = sample(fragments.slice(0,3),3);
  const rest = sample(fragments.slice(3),fragments.length);
  const pool = [...start,...rest];
  const lines = letters.map((letter,i)=>{
    const key = letterKey(letter);
    const row = alphabet[key]?.split('|');
    const entry = row ? row[4+(i>=pool.length?1:Math.floor(Math.random()*2))] : letter.toUpperCase()+' —';
    const lead = letter.toUpperCase()+entry.slice(1);
    return lead+(row && key!=='x'?', ':' ')+pool[i%pool.length]+'.';
  });
  return { title:c.named, body:lines.join('\n') };
}
function alliteration(c) {
  const key = letterKey(words(c.subject)[0]||'');
  const entry = alphabet[key];
  if (!entry) throw new Error('Start your topic with a letter from A to Z.');
  const [a,b,n,v] = entry.split('|');
  const [one,two] = sample([a,b],2);
  const first = key==='x' ? 'X-ray fish play xylophones.' : pick([
    `${cap(one)} ${two} ${n} ${v}.`, `${cap(n)} in a ${one} line,`,
    `${cap(one)} as the ${two} ${n},`, `${cap(two)} ${n} love to ${v}.`
  ]);
  const w=c.words;
  const middle = pick([
    [`${cap(c.adj)} ${c.subject}, can you hear`,`${noun(w.sound)} near ${c.place}?`],
    [`By ${c.place}, ${noun(w.sound)} all around,`,`I draw ${noun(c.full)} on the ground.`],
    [`${cap(c.adj)} ${c.subject}, come with me.`,`${cap(noun(w.sound))} in ${c.place}! What could it be?`],
    [`${cap(c.place)} rings with ${noun(w.sound)} tonight.`,`${cap(c.adj)} ${c.subject}, hold on tight!`]
  ]);
  const friend=noun(w.color+' '+w.animal);
  const last = pick([
    [`${cap(friend)} comes ${w.action} by,`,`${one} ${n} ${v} sky-high!`],
    [`${cap(friend)} ${w.action} slow,`,`${one} ${n}, go, go, go!`],
    [`${cap(v)} to the left, ${v} to the right,`,`${friend} ${w.action} out of sight!`],
    [`${cap(two)} ${n} here and there,`,`${friend} ${w.action} everywhere!`]
  ]);
  return {title:`Playing With ${key.toUpperCase()}`, body:[first,...middle,...last].join('\n')};
}
function limerick(c, useName) {
  const {full,place} = c;
  const name=useName ? cap(c.adj)+' '+c.named : cap(noun(full));
  const s=name+' '+c.words.past+pick([' and',', then']);
  const who = useName ? 'They' : 'It';
  const [a,b,e] = pick([
    [`${s} took to the sky,`,`Past ${place}, up high.`,`${who} landed right inside a pie!`],
    [`${s} went in search of a tune`,`Sailed over ${place} at noon.`,`${who} played the trombone on the moon!`],
    [`${s} went looking for a hat`,`Near ${place}, and asked a cat.`,`${who} came home in a pink welcome mat!`],
    [`${s} began to sing`,`Left ${place} one spring.`,`${who} sang to a fish on a swing!`],
    [`${s} went out in the rain`,`Near ${place} to catch a train.`,`${who} boarded a paper airplane!`],
    [`${s} set off with a cake`,`From ${place} down to the lake.`,`${who} fed the whole thing to a snake!`],
    [`${s} bought dancing shoes`,`In ${place} and made the news.`,`${who} could tap dance in twos with the kangaroos!`],
    [`${s} arrived with a goat`,`At ${place} in a green boat.`,`${who} taught it to knit its own coat!`],
    [`${s} began to explore`,`Near ${place}, behind a blue door.`,`${who} discovered a sock dinosaur!`],
    [`${s} turned up with a drum`,`In ${place}, ready to hum.`,`${who} played with two sticks of pink gum!`],
    [`${s} went out for a treat`,`Past ${place} and down the street.`,`${who} found ice cream that tickled both feet!`],
    [`${s} had plans for a show`,`In ${place}, deep in the snow.`,`${who} hired a snowman to glow!`]
  ]);
  const w=c.words;
  const friend=noun(w.color+' '+w.animal);
  const bridge=pick([
    [`With ${w.food} for a sail`,`And ${friend} on the trail,`],
    [`With ${w.food} on a plate`,`And ${friend} at the gate,`],
    [`With ${friend} in tow`,`And some ${w.food} to go,`],
    [`After sharing some ${w.food} with a bear`,`And ${friend} in a chair,`],
    [`With ${w.food} piled up high`,`And ${friend} nearby,`],
    [`With ${friend} for a guide`,`And some ${w.food} tucked inside,`],
    [`With ${w.food} on the floor`,`And ${friend} at the door,`],
    [`With ${friend} on a sled`,`And some ${w.food} overhead,`],
    [`With ${friend} dressed in white`,`And some ${w.food} held tight,`],
    [`With ${w.food} for a snack`,`And ${friend} out back,`],
    [`With ${friend} on a chair`,`And some ${w.food} in the air,`],
    [`With ${w.food} for the trip`,`And ${friend} on the ship,`]
  ].filter(pair=>rime(words(pair[0]).at(-1))!==rime(words(a).at(-1)) || !rime(words(a).at(-1))));
  return {title:useName?titleCase(name):`The ${titleCase(full)}`, body:[a,b,...bridge,e].join('\n')};
}

function sonnet(c) {
  const {place,full,adj} = c;
  // Meter is approximate. Preserve the topic and rhyme when long phrases
  // make a ten-syllable line impractical.
  const beat=choose('soft|pale|white|lost|new|bright|warm|gold|wild|slow|late|red|dim|clear|thin|cold');
  const verb=choose('watch|see|draw|find|sketch|paint|trace');
  const a = fit(full,10,[`I ${verb} the _ against the sun,`,`The _ waits beneath the ${beat} sun,`,
    `I ${verb} the _ facing the sun,`,`My _ turns toward the ${beat} sun,`,`The _ looks into the sun,`,
    `I ${verb} the _ underneath the sun,`,`The _ moves beneath the ${beat} sun,`,`Beneath the _ lies the ${beat} sun,`,'My _ greets the rising sun,','The _ waits beneath the sun,','The _ wakes beneath a golden sun,',
    'I see the _ facing the sun,','The _ meets the sun,','The _ and the sun,','The _ at dawn, the sun,','The _ in the sun,','_ in the sun,'])
    || `I watched ${c.thing} meet the rising sun,`;
  const b = fit(place,10,[`From _ I can ${verb} the sky.`,`Beyond _ the ${beat} and open sky.`,
    `And _ is still beneath the ${beat} sky.`,`Above _ the ${beat} and cloudless sky.`,
    `Past _ a bird cuts through the sky.`,`Above _ the ${beat} blue sky.`,`And _ beneath a ${beat} sky.`,
    `By _ I ${verb} the ${beat} sky.`,`A ${beat} cloud hangs above _ on high.`,'Above _ I can see the sky.','Beyond _ I can touch the sky.','And _ is still beneath the sky.',
    'By _ I look up at the sky.','Above _ the open sky.','Above _ the sky.','Past _, the sky.','_ beneath the sky.','_ and the sky.'])
    || `Above ${place} the clouds sail through the sky.`;
  const w=c.words;
  const metered=(word,patterns)=>fit(word,10,patterns)||patterns.at(-1).replace('_',()=>word);
  const first=[a,b,
    metered(w.month,[`In _ the ${beat} stars gather one by one.`,`In _ the ${beat} clouds drift by one by one.`,
      `In _ I ${choose('watch|see')} two rivers blend as one.`,`In _ two ${beat} rivers flow as one.`,`In _ two ${beat} rivers meet as one.`,
      `In _ the ${beat} march has begun.`,`In _ the ${beat} day has begun.`,`In _ the ${beat} stars rise as one.`,'In _ the little rivers race as one.','In _ the bells ring out as one.','In _ all the hills blaze as one.','In _ the hills glow as one.','In _ another day’s begun.','In _ the day’s begun.','In _ our journey has begun.','In _ the race has just begun.','In _ the race is won.']),
    metered(w.feature,[`I ${verb} your _ against the clouds on high.`,`I ${verb} your _ as the stars drift by.`,
      `Your _ is like a ${beat} bird flying by.`,`I ${verb} your _ as the world goes by.`,`Your _ against the ${beat} clouds on high.`,'I see your _ against the clouds on high.','I see your _ as the clouds go by.','Your _ makes me wish that I could fly.',
      'Your _ lifts my heart up so high.','Your _ makes me long to fly.','Your _ lifts my thoughts on high.','Your _ seems to fly.','Your _ as the clouds go by.','Your _ lifts my heart on high.','Your _ lifts me high.'])];
  const second=[
    metered(w.object,[`I ${verb} the _ in your outstretched hand,`,`I ${verb} the _ in the ${beat} white sand,`,
      `I ${verb} the _ hidden in the sand,`,`I ${verb} the _ in my open hand,`,`I ${verb} the _ lying on the sand,`,
      `I ${verb} the _ in the ${beat} sand,`,`I ${verb} the _ in your hand,`,'I take the _ I found beneath the sand,','I hold the _ in my open hand,','I hold the _ in my hand,','I lift the _ in my right hand,','I clasp the _ in one hand,','I turn the _ in my hand,','The _ is in my hand,','The _ in my hand,']),
    metered(w.color,[`The _ light falls on the ${beat} stone lane.`,`The _ shadows fill the ${beat} lane.`,`The _ light spills down the ${beat} lane.`,'And see the _ ribbon cross the lane.','The _ ribbon marks the long and winding lane.','The _ ribbon marks the winding lane.','The _ ribbon marks the winding old lane.','The _ thread runs down the old lane.','The _ thread runs down the lane.','The _ light along the lane.','The _ light upon the lane.','A streak of _ stretches down the lane.','The _ ribbon twists along the lane.','The _ ribbon winds along the lane.','The _ ribbon marks the lane.','The _ ribbon down the lane.','The _ path along the lane.','The _ lane.']),
    metered(w.action,[`I go _ across this ${beat} green land,`,`I go _ through this ${beat} wide land,`,
      `We go _ through this ${beat} land,`,`We go _ across a ${beat} land,`,`Still _ to the edge of this ${beat} land,`,
      `I go _ across the ${beat} flat land,`,`I go _ through this ${beat} and open land,`,'I go _ through this enchanted land,','I go _ through a distant land,','I go _ through a foreign land,','I go _ through this silent land,','Still _ through this land,','And _ through this land,','Still _ through the empty land,','I go _ across the land,','I go _ over land,']),
    metered(w.feeling,[`I taste the _ in the ${beat} spring rain.`,`I feel the _ in the ${beat} rain.`,
      `I taste the _ in the ${beat} and ${choose('sweet|light|cool|fresh')} rain.`,'I taste _ in every drop of rain.','I feel the _ in the soft rain.','I feel the _ in every drop of rain.','I taste the _ in the drops of rain.','I feel the _ in the rain.','I feel _ in the rain.','With _ comes rain.','With _ and rain.','With _ in every little drop of rain.','With _ in every drop of falling rain.','With _ in every drop of rain.','With _ in the falling rain.','With _ in the rain.','I feel the _ in the falling rain.','I taste the _ in the steady rain.','I taste the _ in the rain.'])];
  const turn = {
    dreamy:['And now the world is lighter than a song.','A cloud has put its chin upon a hill.','I close my eyes and let it drift along.','The air is warm. The leaves are standing still.'],
    mystery:['But who has carved a doorway in the stone?','And who has turned a shadow to a key?','I thought that I was walking here alone,','Yet someone takes a step in time with me.'],
    funny:['And then a duck in boots begins to dance.','A flock of geese applauds with great delight.','I ask my feet to take a little chance,','But both of them insist on turning right.'],
    bold:['But now I see the next unbroken ridge.','The light beyond is calling out my name.','My heartbeat shakes the timbers of the bridge.','I take a step and cross it all the same.']
  };
  const turns=[turn[c.key],
    ['I thought I knew the pattern of the stream,','A flock of leaves takes off above the wall.','The water takes the color of a dream,','I wait to hear the last small circle fall.'],
    ['A leaf no bigger than a postage stamp','Has found a way to sail across the lake.','I hold my hand around a little lamp','And watch the path the tiny ripples make.'],
    ['But then the wind begins to shake the trees.','The clouds are thick. The world is growing small.','I find a folded letter on the breeze,','And see your name above the garden wall.'],
    ['The last bird leaves the shelter of the nest.','A drop of light is caught inside a stone.','The day folds up its wings and comes to rest.','I hear a sound that might have been my own.']];
  const last = pick([
    ['I leave a little room upon the page','For what I might discover as I age.'],
    ['I write it down before the day is through,','And fold the page to send it home to you.'],
    ['I take no gold, I carry home no prize,','Except the day reflected in my eyes.']
  ]);
  return {title:`Sonnet for ${titleCase(adj)} ${c.named}`, body:join(first,second,pick(turns),last)};
}

function villanelle(c) {
  const {thing,place,adj,words:w}=c;
  const {air,where,things,texture}=palette(c);
  const one=pick([`I hear ${thing} calling through the night.`,`I watch ${thing} in the fading light.`,
    `Come back, ${thing}, before the first daylight.`,`${cap(thing)} turns the ${air} into light.`]);
  const two=pick([`How ${adj} is the world just out of sight.`,`How ${adj} are the stars that burn so bright.`,
    `The ${adj} river curls away to the right.`,`${cap(noun(adj))} sky turns ${w.color}, then turns white.`]);
  const a=sample([`A flock of ${things} takes a sudden flight,`,`The clouds put on their ragged coats of white,`,
    `${w.hero} lets go the string of one red kite,`,`${cap(noun(texture))} river turns off to the right,`,`I open up my notebook and I write,`,
    `The ${where} is silver in the pale moonlight,`,`${w.friend} ties the last few knots up tight,`,`A little patch of ${air} comes into sight,`],5);
  const b=sample([`Beyond ${place}, past the oldest tree,`,`I keep the ${w.color} ${w.object} close to me.`,
    `${w.hero} takes the long road to the sea.`,`${w.friend} turns the lock with half a key.`,
    `${cap(noun(w.quality+' '+w.animal))} slips away, set free.`,`There’s more to every shadow than we see.`],6);
  return {title:`Beyond ${titleCase(place)}`,body:join([one,b[0],two],[a[0],b[1],one],[a[1],b[2],two],
    [a[2],b[3],one],[a[3],b[4],two],[a[4],b[5],one,two])};
}
export function generate(input) {
  const c = context(input);
  const {subject,full,thing,mood:m,adj,place,named,setting} = c;
  const w=c.words;
  const count=Math.min(6,Math.max(1,Math.trunc(input.count)||3));
  const title = titleCase(pick([`The ${full}`,`A Song for ${thing}`,`Beyond ${place}`,
    `Where ${thing} Went`,`What I Found in ${place}`,`${c.named} and the ${w.object}`,
    `The ${w.color} ${w.object}`,`${noun(w.sound)} in ${c.setting}`,`${c.named} at ${w.time}`]));
  switch (input.form) {
    case 'quick': {
      const n=input.count?Math.max(2,count):2;
      const pairs=quickPairs(c,n);
      return {title,body:join(...Array.from({length:n},(_,i)=>[...pairs[i*2],...pairs[i*2+1]]))};
    }
    case 'couplets': return {title,body:join(...couplets(c,count))};
    case 'free': {
      const list=freeStanzas(c);
      if (count===1) list[0].push(...list[1]);
      return {title,body:join(...list.slice(0,count))};
    }
    case 'line': {
      const {air,where,when,things}=palette(c);
      const opening=pick([`At ${w.time}`,when,`On the ${where}`,`Beyond ${place}`,`In a cloud of ${air}`,`In search of ${things}`]);
      const line=pick([`I met ${noun(full)} in ${place}.`,`I dreamed of ${noun(full)} near ${place}.`,
        `${thing} disappeared from ${place}.`,`${w.friend} drew ${noun(full)} beside ${place}.`,
        `I found ${noun(w.object)} next to ${thing}.`,`I heard ${noun(w.sound)} coming from ${place}.`,
        `${noun(w.animal)} came ${w.action} past ${thing}.`,`${w.friend} and I heard ${thing} ${w.action}.`]);
      return {title:`The ${titleCase(full)}`,body:opening+', '+line,hint:'Your words also guide the suggestions below.'};
    }
    case 'haiku': case 'tanka': return shortVerse(c, input.form==='tanka');
    case 'acrostic': return acrostic(c);
    case 'alliteration': return alliteration(c);
    case 'limerick': return limerick(c,input.character==='name');
    case 'sonnet': return sonnet(c);
    case 'villanelle': return villanelle(c);
    case 'cinquain': {
      const topic=subject.split(' ').at(-1);
      const adjectives=sample([adj.split(' ')[0],w.quality.split(' ')[0]],2);
      const action=w.action.split(' ')[0];
      const actions=sample([action,...sample(m.verbs.filter(v=>v!==action),2)],3);
      const feeling=w.feeling.split(' ')[0];
      const emotion=pick([`I feel ${feeling} again`,`My heart holds ${feeling}`,`${cap(feeling)} fills my hands`,
        `I breathe in ${feeling}`,`${cap(feeling)} takes me home`,`We meet in ${feeling}`,`${cap(feeling)} follows me everywhere`,
        `I sing with ${feeling}`,`A moment of ${feeling}`]);
      const last=pick([m.noun,w.feeling.split(' ')[0],c.location.split(' ').at(-1),palette(c).air.split(' ').at(-1)]);
      return {title:`${named} at ${titleCase(place)}`,body:[cap(topic),cap(adjectives.join(', ')),cap(actions.join(', ')),emotion,cap(last)].join('\n')};
    }
    case 'narrative': {
      const {where,air,things,texture}=palette(c);
      const gift=noun(w.color+' '+w.object), friend=noun(w.animal);
      const [hero,other]=sample([w.hero,w.friend],2);
      const meet=pick([
        [`At ${w.time}, just outside ${place},`,`${hero} and ${other} saw ${noun(full)}`,`${w.action} through the ${w.weather}.`],
        [`The ${w.weather} let up at ${w.time}.`,`In ${place}, ${noun(full)}`,`came ${w.action} toward ${hero} and ${other}.`],
        [`${hero} found ${other} ${w.action} near ${place}.`,`They were following ${noun(full)}`,`through the last of the ${w.weather} at ${w.time}.`],
        [`By ${w.time}, ${hero} and ${other} were lost.`,`“Follow me,” called ${noun(full)},`,`${w.action} through the ${w.weather} toward ${place}.`]
      ]);
      const find=pick([
        [`Then came ${noun(w.sound)} from the ${where}.`,`Under a pile of ${things}`,`lay ${gift}.`],
        [`“Did you hear that ${w.sound}?” asked ${hero}.`,`${other} brushed the ${air} away.`,`There was ${gift}.`],
        [`They heard ${noun(w.sound)} in the ${air}.`,`A shower of ${things} fell from above,`,`and with it, ${gift}.`],
        [`${other} stopped beside the ${where}.`,`“That ${w.sound} is coming from here!”`,`${hero} bent down and picked up ${gift}.`]
      ]);
      const encounter=pick([
        [`${cap(friend)} appeared, sniffing the air.`,`“A little ${w.food},” it said,`,`“and I’ll tell you what that ${w.object} can do.”`],
        [`They traded the last of their ${w.food}`,`for a lesson from ${friend}`,`in the proper use of ${noun(w.object)}.`],
        [`${cap(friend)} came over the ${where},`,`carrying a plate of ${w.food}.`,`“Watch this,” it said, tapping the ${w.object}.`]
      ]);
      const ending=pick([
        [`One turn of the ${w.object},`,`and the ${where} folded up like a map.`,`They were home before the last crease closed.`],
        [`The ${w.object} made a second ${w.sound}.`,`A door opened in the ${air}.`,`On the other side stood ${hero} and ${other}.`],
        [`When ${hero} lifted the ${w.object},`,`all the ${things} rose at once.`,`${other} reached up and flew along.`],
        [`${other} whispered into the ${w.object}.`,`To this day, if you visit ${place},`,`you can hear that ${texture} voice.`],
        [`The ${w.object} lit up like a star.`,`${hero} could see all the way to tomorrow.`,`${other} was already there.`]
      ]);
      return {title:titleCase(pick([`The ${setting} Mystery`,`${hero} and the ${w.color} ${w.object}`,`The ${w.animal}’s Secret`,`${setting} at ${w.time}`])),
        body:join(meet,find,encounter,ending)};
    }
    case 'love': {
      const opening=pick([`For ${subject}, with love`,`Dear ${subject}`,`A Letter to ${subject}`,`${subject} in ${w.month}`]);
      const {air,things,where}=palette(c);
      const first=pick([
        [`I think of you in ${place},`,`your ${adj} ${w.feature} in my mind,`,`the ${w.color} light of ${w.month}`,`and all the ${things} we left behind.`],
        [`I keep a picture of ${place}`,`where we could talk the whole day through.`,`Your ${adj} ${w.feature}, a ${w.color} sky,`,`a day in ${w.month} with you.`],
        [`${cap(w.month)} paints ${place} ${w.color}.`,`The ${where} comes back in view.`,`I see your ${adj} ${w.feature} there`,`and everything feels new.`],
        [`In ${w.month} I walk to ${place}`,`to see the ${w.color} light.`,`I can almost see your ${adj} ${w.feature}`,`in the ${air} tonight.`]
      ]);
      const last=pick([
        [`If I could wrap ${w.feeling} in string,`,`I know exactly what I’d do.`,`I’d send it ${w.action} through the ${air}`,`with the scent of ${w.smell} to you.`],
        [`I’d trade my ${things} for an hour,`,`a minute or a moment more,`,`${w.action} by the scent of ${w.smell},`,`with ${w.feeling} waiting at the door.`],
        [`The air is sweet with ${w.smell}.`,`I feel that ${w.feeling} too,`,`like ${air} ${w.action} past the ${where},`,`the way we used to do.`],
        [`I make a wish on every train`,`and every breeze that carries ${w.smell}.`,`My wish is simple. I want ${w.feeling},`,`${w.action} here with you.`]
      ]);
      return {title:titleCase(opening),body:join(first,last)};
    }
    case 'concrete': {
      const {things,air}=palette(c);
      const rise=['I',choose('see|find|draw|paint|sketch|spy|watch|trace'),`${c.adj} ${subject}`,`${w.action} with ${noun(w.color+' '+w.object)}`];
      const middle=`${choose('just beyond|high over|on the edge of|in the heart of|somewhere past|deep inside')} ${place}`;
      const fall=pick([[`in a cloud of ${things}`,`out of sight`,`away`,`…`],[`through the ${air}`,`into the`,`blue`,`…`],
        [`into a sky of ${things}`,`one last`,`glow`,`…`],[`in ${m.color} light`,`far from`,`home`,`…`]]);
      const lines=input.shape==='hourglass'?[middle,...fall,...rise,`at the very edge of ${air}`]:[...rise,middle,...fall];
      return {title:`${named} in Motion`,body:lines.join('\n'),center:true};
    }
    default: throw new Error('Choose a poem type.');
  }
}


// Favor lines the student hasn't seen recently. Some forms require repeating
// a refrain or keeping the same initial letters, so compare whole poems too.
export function freshPoem(input, recent=[]) {
  const drafts = recent.filter(d => d.input.form===input.form).slice(0,30);
  if (!drafts.length) return generate(input);
  const previousLines = drafts.map(d=>new Set(d.body.split('\n')));
  let best, lowest=Infinity;
  for (let attempt=0; attempt<36; attempt++) {
    const candidate=generate(input);
    if (candidate.body===drafts[0].body && (best || attempt<35)) continue;
    const lines=candidate.body.split('\n').filter(Boolean);
    const cost=drafts.reduce((score,d,i)=>{
      const repeated = lines.filter(l=>previousLines[i].has(l)).length;
      return score + ((candidate.body===d.body ? 1000 : 0)+repeated/lines.length)/(i+1);
    },0);
    if (cost < lowest) {
      best=candidate;
      lowest=cost;
      if (!cost) break;
    }
  }
  return best;
}

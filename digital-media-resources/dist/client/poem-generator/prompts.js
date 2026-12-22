// Each poem type asks only for words it can use. The example is also a
// placeholder when a student clears the form to write from scratch.
export const details = {
  quality: ['Second adjective','tiny','curious|daring|gentle|polished|lively|grumpy|silent|fierce|tangled|glowing|bashful|restless|young|patient|quick|velvety|spotted|stubborn|freckled|sleepy'],
  object: ['Object','lantern','thimble|marble|snow globe|sketchbook|telescope|button|backpack|tuning fork|clock|pocket watch|feather|seashell|matchbox|kite|bottle|suitcase|compass|ribbon|paintbrush|teacup|drum|puzzle|necklace|mirror|notebook|bicycle'],
  color: ['Color','golden','turquoise|blue|moss green|pink|crimson|yellow|indigo|pearl white|ruby|peach|silver|copper|violet|orange|scarlet|emerald|midnight blue|lilac|rust red|purple|rose|coral|amber|mint green'],
  action: ['Verb ending in -ing','dancing','sailing|leaping|tiptoeing|twirling|wandering|cartwheeling|whistling|singing|splashing|floating|bouncing|marching|running|laughing|skipping|soaring|tumbling|gliding|racing|strolling|sliding|hopping|swaying|climbing|spinning'],
  sound: ['Sound','chime','tap|buzz|rustle|squeak|boom|snap|chirp|pop|click|crackle|roar|hoot|rumble|whisper|giggle|splash|sigh|hum|hiss|peep|purr|rattle|whistle|clang|thud|drip|squeal|knock|howl|whoosh'],
  animal: ['Animal','owl','badger|bee|heron|otter|snail|frog|mouse|hare|salamander|raccoon|robin|beetle|seal|ibis|falcon|donkey|panda|deer|squirrel|bat|wren|crane|monkey|cricket|gecko|tiger|toad|ant|finch|parrot'],
  time: ['Time of day','dusk','sunrise|dawn|noon|midnight|daybreak|nightfall|sunset|lunchtime|first light|twilight|sundown|daylight|bedtime'],
  smell: ['A scent','cinnamon','fresh bread|pine needles|wood smoke|rain|lemon peel|cut grass|pancakes|cedar|oranges|cocoa|salt water|apples|basil|vanilla|lilacs|peppermint|wet earth|popcorn|ginger|roses'],
  feeling: ['Feeling','wonder','delight|hope|joy|surprise|peace|excitement|curiosity|courage|pride|relief|unease|doubt|trust|awe|love|bliss|longing|shyness|warmth|happiness|calm'],
  friend: ['Friend’s name','Sky','Lee|Nova|Ash|Sam|River|Sunny|Bea|Remy|Alex|Max|Casey|Ari|Riley|Pip|Skyler|Finn|Kai|Sage|Rose|Rowan|Parker|Rae|Cam|Jay'],
  hero: ['Character name','Zoe','Quinn|Arlo|June|Maya|Beau|Jules|Kit|Alexis|Luna|Jade|Felix|Robin|Theo|Ezra|Kai|Will|Ivy|Fern|Jack|Mel|Drew|Leo|Olive|Ada'],
  food: ['Favorite food','pie','pudding|cake|rice|toast|cheese|soup|pizza|waffles|grapes|jam|cookies|muffins|carrots|ice cream|pancakes|popcorn|pears|beans|honey|tacos|peaches|fries|lemonade'],
  past: ['Past tense verb','danced','ran|swam|skipped|spun|hopped|flew|tripped|slid|sang|raced|jumped|leapt|fell|dived|whistled|laughed|tumbled|skated|bowed|waved|marched|yawned'],
  verb: ['Verb like “sings”','sings','flies|runs|turns|dives|leaps|sleeps|waits|dreams|shines|stirs|wakes|spins|glows|drifts|dips|jumps|sways|calls|hums|floats|swims|sighs'],
  month: ['Month','June','January|February|March|April|May|July|August|September|October|November|December'],
  feature: ['A small detail','tail','smile|voice|shadow|outline|name|shape|footprint|glow|color|song|spark|reflection|silhouette|sound|size|mark'],
  weather: ['Weather','rain','sunshine|hail|fog|mist|snow|sleet|frost|thunder|lightning|drizzle|wind|ice|heat|sunlight|clouds|snowflakes|moonlight|starlight'],
  treasure: ['Another object','key','penny|book|drum|hat|bell|flute|sail|flag|lock|shell|rose|map|note|torch|bag|stone|quill|boat|gem|cup|pen|shoe|jar|pearl|ring']
};

export function promptFields(form,count) {
  switch (form) {
    case 'quick': return ['quality','animal','color','object','action','sound'];
    case 'free': return ['time','weather','color','object','action','sound','smell','feeling'];
    case 'line': return ['time','friend','object','action','sound','animal'];
    case 'haiku': return ['quality','object','verb'];
    case 'tanka': return ['quality','object','verb','color','animal','action'];
    case 'cinquain': return ['quality','action','feeling'];
    case 'acrostic': return ['object','animal','action','sound'];
    case 'couplets': return ['color','object','quality','animal','action','sound','friend','food','time','weather','treasure','smell'].slice(0,2*count);
    case 'limerick': return ['past','food','animal','color'];
    case 'sonnet': return ['month','feature','color','object','action','feeling'];
    case 'villanelle': return ['hero','friend','quality','animal','color','object'];
    case 'narrative': return ['hero','friend','time','weather','color','object','action','sound','food','animal'];
    case 'love': return ['month','color','feature','smell','action','feeling'];
    case 'concrete': return ['action','object','color'];
    case 'alliteration': return ['animal','action','sound','color'];
    default: return [];
  }
}

export function suggestWord(key,avoid=[]) {
  const [,example,words]=details[key];
  const pool=[example,...words.split('|')].filter(word=>!avoid.includes(word));
  return pool[Math.floor(Math.random()*pool.length)] || example;
}

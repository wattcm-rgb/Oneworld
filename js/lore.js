// The words history is told in: inventions, faiths, wonders, books, wars.
(function (root) {
const W = root.W;
// id, name, what it needs, how hard it is, how it was found. $p person, $c city.
W.TECH = [
  ['pottery', 'fired clay', [], .5, 'A bowl left too near the hearth at $c comes out hard as stone. $p does it again on purpose.'],
  ['boats', 'river boats', [], .6, '$p of $c burns out a log, sits in it, and floats.'],
  ['bronze', 'bronze', ['pottery'], 1.2, 'In a kiln at $c, $p melts two soft metals together and gets a hard one.'],
  ['wheel', 'the wheel', ['pottery'], 1.2, '$p, a potter at $c, turns the potter’s wheel on its side.'],
  ['kings', 'kingship', ['pottery'], .4, 'At $c the granary needs a keeper, and the keeper, $p, needs guards. Nobody calls it a crown yet.'],
  ['writing', 'writing', ['kings'], 2.2, 'Tired of arguing about sheep, $p of $c scratches a mark for each one. The marks outlive the sheep.'],
  ['sail', 'the sail', ['boats'], 1.6, '$p hangs a hide from a pole on the water off $c and is home before the rowers.'],
  ['law', 'written law', ['writing'], 2.2, '$p has the customs of $c cut into stone, so that nobody can remember them conveniently.'],
  ['iron', 'iron', ['bronze'], 3, 'The smiths of $c, under $p, coax a grey metal out of red earth.'],
  ['calendar', 'the calendar', ['writing'], 2.6, 'After thirty years of watching, $p of $c can say on which day the sun will turn back.'],
  ['coin', 'coinage', ['law', 'bronze'], 2.8, '$p of $c stamps a face on a lump of silver, and strangers start to trust each other.'],
  ['road', 'paved roads', ['wheel', 'law'], 2.6, 'The road out of $c is paved for the first time, on the orders of $p.'],
  ['geometry', 'geometry', ['calendar'], 3.4, '$p measures a hill near $c without climbing it, and writes down why that works.'],
  ['aqueduct', 'aqueducts', ['geometry', 'road'], 3.2, '$p walks a mountain spring forty miles down to $c, on arches.'],
  ['medicine', 'the study of medicine', ['calendar'], 3.6, '$p of $c starts writing down which patients live.'],
  ['ships', 'ocean ships', ['sail', 'iron', 'calendar'], 4.4, '$p, a shipwright at $c, lays down a hull meant to lose sight of land.'],
  ['zero', 'a sign for nothing', ['geometry', 'coin'], 4, '$p of $c needs a mark for an empty column, and invents nothing.'],
  ['mill', 'water mills', ['aqueduct'], 3.6, 'A river at $c is put to work grinding flour. $p, who built the wheel, sleeps late for the first time.'],
  ['paper', 'paper', ['mill'], 3.6, '$p of $c boils rags to pulp and lifts out a sheet.'],
  ['compass', 'the compass', ['ships'], 4.2, '$p of $c hangs a sliver of stone from a thread. However it is spun, it points the same way.'],
  ['lens', 'the lens', ['zero', 'paper'], 4.6, '$p, a glassmaker at $c, holds two discs in a line and sees the mountains on the moon.'],
  ['powder', 'gunpowder', ['medicine', 'paper'], 4.6, '$p of $c, mixing a cure for age, removes the roof.'],
  ['printing', 'printing', ['paper', 'iron'], 5, '$p of $c cuts the letters apart, so that they can be put back in any order. A book now costs a week’s wage.'],
  ['gravity', 'the law of falling', ['lens', 'printing'], 5.6, '$p of $c shows that the moon is falling, and always has been.'],
  ['cells', 'the small world', ['lens', 'printing'], 5.6, '$p puts a drop of pond water from $c under a lens. It is full.'],
  ['steam', 'the steam engine', ['gravity', 'mill'], 6.4, 'In a flooded mine near $c, $p makes boiling water lift cold water.'],
  ['vaccine', 'inoculation', ['cells', 'medicine'], 6.4, '$p of $c gives a child a small sickness to keep off a great one. The child lives, and so do the next ten thousand.'],
  ['rail', 'railways', ['steam'], 6.4, 'An engine built by $p leaves $c with nine wagons and arrives with nine wagons.'],
  ['electric', 'electric light', ['steam'], 7, '$p lights one street in $c. People walk up and down it all night.'],
  ['deep', 'deep time', ['gravity', 'cells'], 7, '$p, reading the cliffs near $c, works out that the world is a great deal older than anyone had said.'],
  ['flight', 'flight', ['electric'], 7.6, '$p leaves the ground outside $c and comes down again eleven seconds later, in one piece.'],
  ['radio', 'radio', ['electric'], 7.6, '$p of $c says a word into a wire, and it is heard across the water.'],
  ['germ', 'antibiotics', ['vaccine', 'electric'], 7.8, 'A mould spoils $p’s work at $c. $p looks more closely at the mould.'],
  ['atom', 'the splitting of the atom', ['radio', 'deep'], 8.4, 'Under a sports ground in $c, $p pulls out the last rod, writes down a number, and is very quiet at dinner.'],
  ['computer', 'thinking machines', ['radio', 'zero'], 8.4, '$p’s machine at $c fills a hall and adds up faster than the whole city.'],
  ['space', 'spaceflight', ['flight', 'computer', 'gravity'], 9.4, '']
];
W.TI = {}; W.TECH.forEach((t, i) => W.TI[t[0]] = i);

W.SACRED = [ // thing, when it fits, creation line
  ['river', c => c.river, 'The world was poured, not made, and it is still being poured.'],
  ['moon', c => c.moons === 1, 'The moon is the eye of something that has not yet decided to wake.'],
  ['moon', c => c.moons > 1, 'The moons are the children of the sea, and she is always reaching for them.'],
  ['ring', c => c.ring, 'The ring is the road of the dead, and on clear nights you can see that it is crowded.'],
  ['ring', c => c.ring, 'A god promised to come back, and left the ring in the sky as a pledge.'],
  ['sea', c => c.coast, 'Everything was borrowed from the sea, and she keeps careful accounts.'],
  ['mountain', c => c.high, 'The first people were carved, and the mountains are the ones who did not wake up.'],
  ['fire', () => 1, 'There is only one fire, and every flame is a door to it.'],
  ['star', () => 1, 'Each soul is lit from a star, and must be carried home carefully.'],
  ['stone', () => 1, 'Stones are the oldest thoughts, still being thought.'],
  ['wind', c => c.dry, 'The wind is the only prayer that was ever answered.'],
  ['bee', () => 1, 'The world is a hive, and nobody has seen the queen.'],
  ['tree', c => c.wood, 'The dead stand up again as trees, which is why the forest is never quite quiet.'],
  ['snow', c => c.cold, 'The world was once perfect and white, and every footprint is a story and a small sin.'],
  ['shadow', () => 1, 'Light was made second, and by somebody else.'],
  ['song', () => 1, 'The world is being sung. If the song stops, that is all.'],
  ['well', c => c.dry, 'Under the desert there is another sky, and wells are its windows.'],
  ['bread', () => 1, 'The holy thing is bread, because it takes many hands and is gone by evening.']
];
W.FAITH_FORM = ['the Way of the $', 'the House of the $', 'the Children of the $', 'the Keepers of the $', 'the Listeners', 'the $ Covenant', 'the Quiet $', 'the Order of the $', 'the $ Lodge', 'the People of the $'];
W.TENET = ['No lie may be told near water.', 'Every door must be opened to a stranger once.', 'The dead are to be spoken to by name for nine years, and then let go.', 'Nothing may be counted twice.', 'A debt older than a child is forgiven.', 'One day in eleven, nobody commands and nobody obeys.', 'Bread is broken, never cut.', 'Birds are not to be caged.', 'The first fruit goes to whoever is hungriest.', 'Iron stays outside the temple.', 'You may not swear by anything you can see.', 'Children name themselves at twelve.', 'Fires are lit from other fires, never struck.', 'The oldest woman in the room speaks first.', 'No wall may be built higher than a tree.', 'Letters from the dead must be read aloud.', 'All mirrors are turned to the wall at midwinter.', 'Every seventh field is left to the hares.', 'Whoever wins an argument must cook.', 'A killer must raise a child.'];
W.AFTER = ['After death you walk back through your life in the other direction, and this time you may stop where you like.', 'The good are born again as rain.', 'You are weighed against your own name.', 'Nobody dies who is still owed something.', 'There is one more house, and everyone you fed is in it.', 'Nothing comes after, which is why the bread matters.', 'The dead become the hour before dawn.', 'You wait at a gate until somebody who wronged you comes, and then you go in together.'];

W.WONDER = [
  ['lighthouse', c => c.coast, 'the Lamp of $', 'a lighthouse of white stone, seen by sailors before they see the land'],
  ['library', c => c.t.writing, 'the House of Scrolls at $', 'a library with one rule, that every ship must lend its books to be copied'],
  ['stair', c => c.high, 'the Long Stair of $', 'four thousand steps cut into the mountain, ending at a small room with no roof'],
  ['bridge', c => c.river && c.t.geometry, 'the Hanging Bridge of $', 'a single span over the river, that hums in the wind'],
  ['tomb', c => c.t.kings, 'the Hill of $', 'a tomb the size of a hill, for one person and four hundred lamps'],
  ['garden', c => c.dry || c.river, 'the Water Gardens of $', 'nine terraces of orange trees, fed by a stream that runs uphill, or seems to'],
  ['tower', c => c.t.bronze, 'the Singing Tower of $', 'a bronze tower pierced so that every wind plays a different chord'],
  ['observatory', c => c.t.calendar, 'the Star Court of $', 'a ring of forty stones where the sky is measured every night, without missing one, for centuries'],
  ['wall', c => c.t.law, 'the Wall of $', 'a wall nine days’ walk from end to end'],
  ['dome', c => c.t.geometry, 'the Great Dome of $', 'a dome so wide that clouds form inside it on cold mornings'],
  ['bell', c => c.t.iron, 'the Bell of $', 'a bell that took a town’s worth of metal and can be heard in the next kingdom'],
  ['granary', c => 1, 'the Deep Granary of $', 'a granary dug into rock, meant to feed the city for seven bad years'],
  ['station', c => c.t.rail, 'the Glass Station at $', 'a station roofed in glass, where the whole city says goodbye'],
  ['cable', c => c.t.radio, 'the Needle at $', 'a mast that talks to every ship on the sea']
];
W.BOOKS = ['On the Weight of Shadows', 'A Short History of the Long War', 'The Beekeeper’s Reply', 'Forty Ways to Cross a River', 'What the Tide Said', 'The Book of Small Hours', 'Against Kings', 'In Praise of Kings', 'Letters to a Drowned Brother', 'The Motions of the Lights', 'A Dictionary of Silence', 'The Salt Road', 'Songs for Carrying Stone', 'The Cook’s Astronomy', 'The Year Without Summer', 'How to Leave a City', 'Instructions for My Daughter', 'The Hare and the Magistrate', 'The Unfinished Map', 'On Bread', 'Dialogues with a Wall', 'The Second Moon', 'Notes from the Siege', 'A Garden in Winter', 'The Widow’s Arithmetic', 'Everything I Got Wrong'];
W.CAUSE = ['a disputed marriage', 'the tolls on a river', 'an insult at a funeral', 'a stolen horse', 'the grazing rights to one valley', 'an unpaid dowry', 'a map drawn carelessly', 'the murder of an envoy', 'a silver mine', 'who should inherit a throne neither of them held', 'a letter that was never sent', 'the price of salt', 'a well', 'an old defeat', 'a bad harvest and a full granary next door'];
W.EPI = { win: ['the Conqueror', 'the Lion', 'Ironhand', 'the Tall', 'the Unbeaten'], lose: ['the Unlucky', 'the Beaten', 'Lackland', 'the Late'], build: ['the Builder', 'the Great', 'the Mason'], cruel: ['the Cruel', 'the Wolf', 'the Red', 'Salt-the-Earth'], good: ['the Good', 'the Just', 'the Gentle', 'Breadgiver'], brief: ['the Brief', 'of One Summer', 'the Boy'], long: ['the Old', 'the Evergreen', 'Grandfather'], wise: ['the Wise', 'the Reader', 'the Patient'], dull: ['the Quiet', 'the Careful', 'the Stout', 'the Sleepless', 'the Bald', 'the Stammerer', 'Two-Coats'], pious: ['the Devout', 'the Barefoot', 'Candle'] };
W.PLAGUE = ['the Grey Cough', 'the Sleeping Sickness', 'the Red Spring', 'the Whispering Fever', 'the Blue Lips', 'the Long Sweat', 'the Salt Fever', 'the Weeping', 'the Summer Death', 'the Black Thirst'];
W.DEMON = ['Kingdom', 'Empire'];
W.SPACE_LINE = ['It is so quiet. I can see my mother’s house. I can see everybody’s mother’s house.', 'There are no lines on it. We drew them all.', 'Tell the children it is round, and that it is small, and that they should be careful with it.', 'I had a speech. I have forgotten it. Look at it. Just look at it.', 'It is the colour of a wet leaf, and it is all there is.'];
W.CALL_LINE = ['We were here. We argued a great deal. We made bread. Is anyone there?', 'This is a small world, and we are its people. We have learned to say hello in every one of our languages.', 'We do not know how long we will last. If you hear this, remember that we sang.', 'We have forgotten most of our dead. Here are the names that we still have.'];
})(typeof self !== 'undefined' ? self : globalThis);

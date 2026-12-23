// A hundred questions in four groups of 25. Every founder gets one from each group, picked at random.
// Inside a group the four answers always stand for the same four kinds of people, in the same order,
// so whichever questions come up, everybody has the same chance of becoming each people.
(function (root) {
const W = root.W, w = 0, f = 1, t = 2, d = 3, s = 4, p = 5; // warrior farmer thinker trader seafarer pioneer
W.WEIGHTS = [
  [{ [f]: 2, [d]: 1 }, { [w]: 2, [s]: 1 }, { [t]: 2, [p]: 1 }, { [d]: 2, [s]: 1 }],
  [{ [s]: 2, [p]: 1 }, { [w]: 2, [f]: 1 }, { [p]: 2, [t]: 1 }, { [f]: 2, [d]: 1 }],
  [{ [t]: 2, [f]: 1 }, { [p]: 2, [w]: 1 }, { [s]: 2, [d]: 1 }, { [d]: 2, [t]: 1 }],
  [{ [w]: 3, [p]: 1 }, { [f]: 2, [d]: 2 }, { [t]: 3, [p]: 1 }, { [s]: 3, [p]: 2 }]
];
const Q = [
// farmer | warrior | thinker | trader
`A stranger arrives at your gate in a storm. What do you do first?|Put bread on the table|Keep one hand on your sword|Ask what they have seen|Ask what is in the bag
A bear is asleep in your kitchen. What now?|Leave it some honey and close the door|Wake it up, loudly|Work out how it got in|Charge people to come and look
You find a coin in the road. What do you do?|Buy seeds with it|Guard it until its owner comes back|Find out whose face is on it|Turn it into two coins
Your neighbour’s goat has eaten your hat. What do you say?|“It must be hungry. Give it lunch.”|“Send the goat out here.”|“Why my hat?”|“That will be one goat, please.”
It is your turn to cook for the whole village. What happens?|Everybody gets seconds|Nobody dares to complain|You try something never tried before|You swap jobs with the baker
A dragon moves into the hill. Who do you send?|Somebody with a very large pie|Somebody with a very large axe|Somebody with a notebook|Somebody who knows what gold is worth
Two children are fighting over one toy. How do you end it?|Give them both a biscuit|Whoever wins, wins|Ask each of them why|Sell them a second toy
You wake up and it is snowing in July. First thought?|“Cover the vegetables.”|“Perfect. A snowball fight.”|“That is not supposed to happen.”|“Who needs a coat?”
There is one slice of cake left. What do you do?|Cut it so that everybody gets some|Take it. You were quickest|Ask who made it, and how|Swap it for tomorrow’s pudding
A giant wants to be your friend. What do you give him?|A very big dinner|A wrestling match|A riddle|A job carrying things
Something is knocking under the floor. What do you do?|Leave out some milk|Lift the floorboards, stick in hand|Knock back, and count the answers|Rent it the cellar
The king is visiting tomorrow. What do you get ready?|The best table in the valley|The guard, in clean boots|Three awkward questions|A list of things for him to buy
Your boots have a hole in them. What do you do?|Patch them, like always|March anyway|Invent a better boot|Swap them with somebody in a hurry
A lost dog follows you home. What do you call it?|Dumpling|Fang|Question|Bargain
It has not rained for a month. What is your plan?|Share out the water, a cup each|Guard the well|Dig where the ants are digging|Bring water in by the cartload
A wizard offers you one small wish. What is it?|Soup that never runs out|A shield that never breaks|A book that answers back|A purse that is never empty
Your team is losing at half-time. What do you say?|“Who needs an orange?”|“Again. Harder.”|“They always go left.”|“Can we borrow their goalkeeper?”
You are given a field full of stones. What do you do?|Clear it, and plant beans|Build a wall|Work out where they came from|Sell stones
A ghost lives in your attic. What do you tell it?|“Come down, supper is ready.”|“This is my house.”|“What was it like in your day?”|“You could scare people for a fee.”
The bridge is broken and everybody is cross. What do you bring?|Sandwiches|A loud voice and a rope|A drawing of a better bridge|A boat, and a price list
You have to look after a very grumpy baby. How?|Feed it|Out-shout it|Find out what it is looking at|Swap it for a quieter one
A band of robbers wants to come in. What do you say?|“Wipe your feet. There is stew.”|“Try it.”|“Who taught you to rob?”|“What would you pay not to?”
You get a parcel that is ticking. What do you do?|Put it gently in the garden|Hit it|Take it apart, slowly|Sell it to a clockmaker
Your best friend is sad. What do you do?|Make them their favourite dinner|Go and find whoever did it|Listen until it makes sense|Swap them a joke for a smile
Winter is coming early. What do you check first?|The larder|The gate|The stars|The price of firewood`,
// seafarer | warrior | pioneer | farmer
`Your great-great-grandparents left you one thing. What is it?|A boat much too big for the river|A wall that nobody has ever climbed|A map with one corner missing|A jar of seeds, sealed with wax
What did you find at the bottom of the garden?|A stream that goes somewhere|A rusty helmet that fits|A tunnel|The best soil in the country
What is always in your pocket?|A bit of rope|A stone, for throwing|A key to something, somewhere|A sandwich
You inherit a very old house. What is the best room?|The one with the sea outside|The one with the thick door|The one nobody can find|The kitchen
What is carved over your family’s front door?|A wave|A fist|An arrow, pointing away|A loaf
Which smell reminds you of home?|Salt and tar|Hot iron|Wet leaves on a path nobody uses|Bread
What did your grandmother do that nobody else could?|Smell the wind changing|Win any argument, standing up|Never get lost|Grow anything, anywhere
Your village has one statue. Who is it?|A captain, looking out|A guard who never sat down|Somebody walking off the edge of the plinth|A cow. It was a very good cow
What is your family’s oldest rule?|Never turn your back on the tide|Never step back|Never go home the same way|Never waste a crust
You are packing for a year. What goes in first?|A sail|A shield|An empty notebook, for maps|A bag of onions
What was your first word?|“Boat”|“Mine”|“There”|“More”
You find an old chest. What do you hope is inside?|A compass that points out to sea|Armour|Letters from a place that is not on the map|Recipes
What game did you always win?|Skimming stones|King of the castle|Hide and seek|Growing the tallest sunflower
What animal would your family be?|A seal|A badger|A swift|An ox
What does your grandfather say in every story?|“And then the wind got up”|“So I stood my ground”|“Nobody had ever been there before”|“And we all had enough to eat”
There is a door in the oldest tree. Where does it go?|Down to the water|Into a fort|Nobody has come back to say|Into a larder
What do you keep from every birthday?|A shell|A scar|A ticket|A pip, to plant
What song did they sing you to sleep with?|A rowing song|A marching song|A song with a different ending every night|A harvest song
Somebody painted your family. What are they doing?|Pulling in nets|Standing in a line, not smiling|Walking out of the picture|Having lunch
What is the best present you ever got?|An oar|A drum|A telescope|A spade
What do people always borrow from your house?|A bucket and a rope|The ladder and the big hammer|A lantern|Sugar
Where did you go to sulk when you were small?|Under the pier|The top of the wall|Further than you were allowed|The hayloft
What is your lucky charm?|A fish hook|A broken arrowhead|A feather from a bird nobody knows|A dried bean
What did your people bring with them when they first came here?|Wet feet|Their own gate|No idea of where they were|A cow and two hens
What is written on the first page of the family book?|“Low tide at six”|“We are still here”|“Turn left at the end of the world”|“Plant in March”`,
// thinker | pioneer | seafarer | trader
`A flood takes the lowlands. The elders argue all night. Who wins?|“Dig channels. Make the water work for us.”|“There is always another valley.”|“Build rafts, and see where it goes.”|“Sell sandbags to the neighbours.”
A mountain is in the way. What do you do?|Work out what it is made of|Go over it, to see the other side|Go round, by water|Put a toll on the pass
The road splits in three. How do you choose?|Look at the footprints|Take the one with no footprints|Follow the river|Ask which one goes to a market
Your village is too full. What is the answer?|Build upwards|Half of us go and look for somewhere new|Houseboats|Raise the rent
A comet crosses the sky. What does it mean?|It means there are things to measure|It is pointing somewhere. Follow it|High tides. Get the boats in|It means telescopes will sell
Someone invents the wheel. What do you say?|“What if there were four?”|“How far does it go?”|“Does it float?”|“How many can you make by Friday?”
An island appears overnight. What do you do?|Find out why|Put a flag on it|Row round it twice|Open a shop on it
The well has run dry. What next?|Draw a map of where the water went|Move on. There is always another well|Fetch it from the coast, by boat|Buy the next village’s well
You are lost in fog. How do you get out?|Listen, and count the echoes|Keep walking. Fog ends somewhere|Follow the sound of water|Pay somebody who lives there
There is a locked door and no key. What do you do?|Take the lock apart|Find another way in, or another door|Try the window on the river side|Make the owner an offer
A strange machine falls from the sky. What is it for?|Nobody knows yet, and that is the good part|Getting to wherever it came from|Crossing water, with some changes|Whoever wants it most can say
The harvest is twice as big as usual. What do you do with the rest?|Try storing it six different ways|Pack it and go exploring|Load a ship|Wait until the price goes up
A river changes course and leaves you dry. What now?|Change it back|Leave with it|Follow it down to the sea|Sell the old riverbed. Good stones
Nobody can agree on a new leader. How do you settle it?|Set a test|Whoever comes back from furthest away|Whoever can steer in a storm|Whoever keeps a promise and a budget
You hear music from under a lake. What do you do?|Write down the tune|Walk in and see|Get the boat|Sell tickets
A bridge would take ten years. What do you decide?|Good. Start drawing|Too long. Live on the other side|Boats|Build it, and charge by the leg
The moon goes missing. Who do you ask?|The person who has been counting|The person who left yesterday|The fishermen|The lamp seller
Your map turns out to be wrong. How do you feel?|Curious|Delighted|Fine. We steer by the stars|I want my money back
A volcano starts to smoke. What is the plan?|Measure it every morning|Go. Now. Somewhere green|Everybody into the boats|Sell the hot baths, then go
A bird brings you a letter in a language nobody knows. What do you do?|Work it out, one word at a time|Follow the bird|See which way the wind was blowing|Find somebody who collects letters
You have one day to get ready for a storm. What do you do?|Work out which way it will turn|Be somewhere else by tonight|Take down the sails and tie everything twice|Buy all the rope
The clock tower stops at noon. What do you do?|Climb up and look inside|Enjoy it. Go for a very long walk|Go by the tide instead|Sell watches
You are given a hundred horses. What are they for?|Finding out which is fastest, and why|Finding the edge of the map|Swapping for ten ships|Lending, at a fair price
A tunnel goes further than your torch. What now?|Make a better torch|Go on without it|Listen for the sea|Send in somebody with something to gain
Two villages want the same hill. What do you suggest?|A school on top of it|There are better hills. Let us go and see|Let them have it. We will take the bay|Tuesdays and Thursdays, for a fee`,
// warrior | farmer | thinker | seafarer
`In five hundred years, what should they say about you?|“Nobody ever beat them.”|“Nobody ever left hungry.”|“They asked what nobody else asked.”|“They were always first over the horizon.”
What should be on your flag?|A lion, awake|A tree with fruit on it|An open eye|A ship
What does a perfect day end with?|A win|A full table|A new idea|A sunset over water
What makes a good leader?|They go first|They eat last|They change their mind when they are wrong|They know the way in the dark
What would you build with a thousand people?|A fortress|A barn as big as a hill|A library|A harbour
What are you most afraid of?|Backing down|An empty cupboard|Never knowing|Staying in one place
What do you want people to feel when they see you coming?|A little nervous|Hungry, in a good way|Curious|The wind changing
Which holiday would you invent?|The Day of the Great Shout|The Feast of Seconds|The Night of Questions|Launching Day
What is the best sound in the world?|Drums|A full pot, bubbling|“Aha!”|Waves on the side of a boat
What is worth getting up early for?|Being ready before anyone else|Fresh bread|A quiet hour to think|The tide
Which superpower would you choose?|Never losing|Making anything grow|Knowing how everything works|Breathing under water
How do you want to win this game?|By winning every fight|By having more of everything|By a plan nobody saw|From a direction nobody was watching
What is the worst thing about peace?|It is boring|Nothing. Pass the potatoes|Nobody writes down how it was done|Everybody stays at home
What would your statue be holding?|A sword|A basket|A question mark|A rope
Somebody writes a song about you. What is it about?|The battle on the bridge|The winter you fed everybody|The night you worked it out|The time you came back
What is your motto?|“Stand.”|“There is enough.”|“Why?”|“Further out.”
What do you do on your last day as ruler?|One more charge|Hand out everything in the store|Finish the book|Set sail
What would you never sell?|My shield|My field|My notes|My boat
What would your people be famous for?|Never running away|Their soup|Being annoyingly right|Turning up where nobody expected them
Which door do you open?|The one with the scratches on it|The warm one|The one with writing on it|The one that smells of the sea
What do you put at the centre of your city?|A training ground|A market garden|A clock that shows the planets|A canal
What is the best thing to teach a child?|To stand up straight|To grow their own dinner|To ask again|To swim
What would you like to be called?|The Unbeaten|The Generous|The Clever|The Far-Travelled
What do your enemies say about you?|“Do not start a fight with them.”|“Annoyingly well fed.”|“They already knew.”|“Where did they come from?”
The world ends tomorrow. What do you do tonight?|Stand on the wall and wait for it|Cook for everybody|Work out how to stop it|Launch the boat`];
W.QUESTIONS = Q.map((g, i) => g.split('\n').map(x => { const [q, ...a] = x.split('|'); return { q, a: a.map((y, k) => [y, W.WEIGHTS[i][k]]) }; }));
W.pickQuestions = (seen = {}) => W.QUESTIONS.map((g, i) => { let old = seen[i] || []; if (old.length >= g.length - 1) old = []; const free = g.map((x, k) => k).filter(k => !old.includes(k)); return free[Math.floor(Math.random() * free.length)]; });
// what answers like these led to, by the kind of people they point at. Used when the founder had a different question from the first.
W.DEEDS = [
  ['A quarrel at the gate of {cap} ends before it starts. {name} had simply stood up.', 'A raiding party comes down the valley, sees who is waiting, and asks for directions instead.', '{name} loses a fight, once, and talks about it for the rest of a long life.', 'The young of {cap} race to the top of the wall every spring. The wall is made higher, so that it stays interesting.', 'Three towers go up in one summer. Nobody will say what they are expecting.'],
  ['A hungry year comes. {cap} puts out one long table and lets everybody sit down.', '{name} crosses two bad apples and gets a good one.', 'The first full barn in {cap} is opened with a speech, which is short, because of the smell of dinner.', 'Bees move into the roof of the meeting hall. They are given a vote.', 'A stranger asks for the recipe and is given a field instead.'],
  ['{name} asks one question too many at supper, and the whole of {cap} is up until dawn.', 'Somebody in {cap} writes down everything that everybody knows. It takes one winter, and it is mostly about goats.', 'A child proves that the elders are wrong, politely, with pebbles.', '{name} builds a machine that does nothing at all, very precisely. People come from miles away.', 'The bridge falls down. The second bridge does not, and now they know why.'],
  ['{name} swaps a goat for a cart, the cart for a barn, and the barn for two goats.', 'The market of {cap} spills into the next street, and then becomes the next street.', 'A handshake in {cap} is now worth more than a wall anywhere else.', 'A caravan arrives with things that nobody needs. They are gone by noon.', '{name} buys a hill that everybody laughs at. It is full of copper.'],
  ['{name} sleeps in a boat for a year, to see if it can be done. It can.', 'The people of {cap} learn to read the sky, and are unbearable about it.', 'A boat comes home with a new fruit, a new song and one more passenger than it left with.', 'The harbour at {cap} is dug by hand, by people who had only been told about the sea.', 'A light is kept burning on the headland. It has never gone out, except on the night of the party.'],
  ['{name} says “back by supper” and is right, eleven years later.', 'Half of {cap} moves over the hill to see what is there. The other half follows, to ask them.', 'A path is worn to a place that had no name. It has one now.', 'The first map of {people} is drawn on a cloak. The edges are left blank on purpose.', '{name} plants a flag, and then has to explain to some very old trees what a flag is.']
];
})(typeof self !== 'undefined' ? self : globalThis);

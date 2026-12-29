const searchItems = [
  {title:'blue-db',description:'A fast, keyboard-first database client for PostgreSQL, MySQL and SQL Server. Download for Mac.',href:'#blue-db',keywords:'blue-db bluedb pg-blue database client sql postgres postgresql mysql sql server rust gpu native mac macos desktop app download dmg keyboard software project work'},
  {title:'Dad Jokes Vault',description:'908 dad jokes with drum-roll punchlines. Available for iPhone and iPad.',href:'#dad-jokes-vault',keywords:'dad father jokes humor funny comedy software work project app store iphone ipad ios punchline groan vault'},
  {title:'Total Chaos',description:'Party games and trivia for friends and family. Available for iPhone.',href:'#total-chaos',keywords:'total chaos project work app store iphone ios trivia games friends family party most likely'},
  {title:'Devprompt',description:'Daily developer questions and explanations that help you keep learning.',href:'#devprompt',keywords:'devprompt dev prompt developer software project code work app store iphone ios learning education questions knowledge'},
  {title:'Mac terminal aliases',description:'Blog: copy-and-paste aliases for zsh. Also in Portuguese.',href:'/blogs/en/mac-terminals-alias/',keywords:'blog post snippet code download copy paste mac macos terminal alias aliases zsh shell git shortcuts portuguese'},
  {title:'Blog',description:'Code, snippets and terminal tricks, ready to copy and paste.',href:'/blogs/en/',keywords:'blog posts articles snippets code download tutorials'},
  {title:'Play with Blue',description:'Type a trick or throw the ball. A neon golden retriever does the rest.',href:'/blue/',keywords:'blue dog golden retriever neon play game toy ball fetch tug tricks sit roll over backflip squirrel 2027 happy new year cachorro brincar'},
  {title:'The human behind the code',description:'Florida-based developer, Purdue Boilermaker grad, husband, father of two, and Blue’s human.',href:'#about',keywords:'about tony schaffert husband married marriage wife blue golden retriever dog pet spouse best friend family father dad two kids children biography human developing purdue boilermaker graduate grad university florida education home location'},
  {title:'while(alive) { keepLearning() }',description:'Stay curious. Keep building. Never stop learning.',href:'#keep-learning',keywords:'slogan motto learning learn alive curiosity philosophy'},
  {title:'Things I’ve built',description:'Explore my apps and projects.',href:'#work',keywords:'portfolio work projects developing software things built'},
  // effects:start (written by scripts/build-effects.mjs)
  {title:'Effects',description:'Background and text effects to copy, in plain JavaScript or React.',href:'/effects/',keywords:'effects motion design animation library components backgrounds text samples code free copy react'},
  {title:"Neon dogs",description:"Background: Two dogs pull a cord until it springs up as your word.",href:'/effects/neon-dogs/',keywords:"effect motion animation Neon dogs background dog dogs puppy golden retriever dachshund corgi poodle dalmatian bulldog husky chihuahua neon rope tug of war 2027 new year number word trampoline elastic rubber playful canvas"},
  {title:"Gas worlds",description:"Background: Nine worlds of drifting gas around a small sun.",href:'/effects/gas-worlds/',keywords:"effect motion animation Planets orbiting background space planets orbit solar system sun saturn rings moons nebula stars galaxy webgl shader 3d"},
  {title:"Milky whale",description:"Background: The Milky Way wakes up and swims off as a whale.",href:'/effects/milky-whale/',keywords:"effect motion animation Galaxy whale background whale milky way galaxy stars night sky space ocean dream slow motion particles webgl shader magical"},
  {title:"Slow bloom",description:"Background: A galaxy that opens like a flower.",href:'/effects/slow-bloom/',keywords:"effect motion animation Galaxy flower background flower lotus bloom galaxy stars petals light water reflection slow motion particles webgl magical romantic"},
  {title:"Night flight",description:"Background: City lights from a plane window, until the city swims away.",href:'/effects/night-flight/',keywords:"effect motion animation City lights background city lights night airplane window streets jellyfish ocean glow slow motion particles webgl magical"},
  {title:"Solar wind",description:"Background: Blows light along the strands of any picture you give it.",href:'/effects/solar-wind/',keywords:"effect motion animation Animated image background particles flow field image animate fire sparks webgl shader hero"},
  {title:"Heat lightning",description:"Background: A summer storm too far away to hear.",href:'/effects/heat-lightning/',keywords:"effect motion animation Lightning storm background storm clouds thunder sky night weather florida webgl shader"},
  {title:"Rimshot",description:"Background: Ba dum tss, in dots.",href:'/effects/rimshot/',keywords:"effect motion animation Halftone dot wave background dots halftone ripple wave drum joke canvas pattern grid"},
  {title:"Tide lines",description:"Background: A sea chart that keeps redrawing itself.",href:'/effects/tide-lines/',keywords:"effect motion animation Topographic contour line background topographic contour map waves water ocean lines sea webgl shader"},
  {title:"Index scan",description:"Background: What a database does while you wait.",href:'/effects/index-scan/',keywords:"effect motion animation Database table scan background database table rows data sql query grid blue-db canvas loading"},
  {title:"Game board",description:"Background: Every tile is the same. The paths never are.",href:'/effects/game-board/',keywords:"effect motion animation Truchet tile maze background truchet tiles maze pattern puzzle game rotate canvas geometric"},
  {title:"Trampoline",description:"Background: Everything you drop on it comes back.",href:'/effects/trampoline/',keywords:"effect motion animation Bouncing trampoline net background elastic bounce spring physics net grid mesh balls trampoline canvas playful"},
  {title:"Open strings",description:"Background: Twelve strings that catch on your cursor and slip off.",href:'/effects/open-strings/',keywords:"effect motion animation Guitar string background you can pluck elastic strings guitar pluck strum vibrate wave physics lines canvas music"},
  {title:"Night swim",description:"Background: Dark water that lights up wherever something moves.",href:'/effects/night-swim/',keywords:"effect motion animation Glowing water background water fluid glow bioluminescence plankton ocean night neon blue fish cursor trail webgl shader"},
  {title:"Sprinkler",description:"Background: Waters the lawn until it turns green.",href:'/effects/sprinkler/',keywords:"effect motion animation Lawn sprinkler background grass lawn water drops summer garden green nature particles rainbow canvas playful"},
  {title:"Merge day",description:"Background: A code history that keeps branching and always comes home.",href:'/effects/merge-day/',keywords:"effect motion animation Git branch graph background git github branch merge commit graph timeline subway metro map lines developer code canvas"},
  {title:"Spark landing",description:"Text effect: Sparks blow in and set the word alight.",href:'/effects/spark-landing/',keywords:"effect motion animation Text lit by flying sparks text reveal particles sparks fire gradient headline entrance"},
  {title:"Loose letters",description:"Text effect: Each letter hangs from its own nail.",href:'/effects/loose-letters/',keywords:"effect motion animation Swinging letters text effect text physics swing pendulum hover interactive letters"},
  {title:"Hot road",description:"Text effect: August asphalt, with a mirage under it.",href:'/effects/hot-road/',keywords:"effect motion animation Heat haze and mirage text effect text heat haze mirage reflection distortion shimmer webgl shader"},
  {title:"Neon sign",description:"Text effect: Lights up tube by tube. One of them never settles.",href:'/effects/neon-sign/',keywords:"effect motion animation Flickering neon sign text effect text neon glow flicker sign light retro"},
  {title:"Typed by hand",description:"Text effect: A typewriter effect that makes mistakes.",href:'/effects/typed-by-hand/',keywords:"effect motion animation Typewriter text effect with typos text typewriter typing code terminal caret cursor realistic"},
  {title:"Punchline",description:"Text effect: Setup, pause, impact.",href:'/effects/punchline/',keywords:"effect motion animation Slam-in punchline text effect text slam impact joke bounce squash kinetic typography entrance"},
  {title:"Taffy",description:"Text effect: Grab a word and pull. It stretches, then snaps back.",href:'/effects/taffy/',keywords:"effect motion animation Stretchy elastic text effect elastic stretch text pull drag rubber jelly candy physics interactive webgl"},
  {title:"Rubber neon",description:"Text effect: Your name in neon tubes that stretch.",href:'/effects/rubber-neon/',keywords:"effect motion animation Stretchy neon text effect elastic neon tube text name sign pull drag spring physics glow interactive"},
  {title:"Ribbon",description:"Text effect: Your words as one folded ribbon, one color on each side.",href:'/effects/ribbon/',keywords:"effect motion animation Folded ribbon text effect text ribbon fold logo lettering calligraphy twist unroll draw canvas two color"},
  {title:"Pool float",description:"Text effect: Letters you blow up and push around the pool.",href:'/effects/pool-float/',keywords:"effect motion animation Inflated balloon text effect text inflate balloon puffy 3d float pool summer foil vinyl drag physics webgl"},
  {title:"Fridge magnets",description:"Text effect: Plastic letters that stick wherever you leave them.",href:'/effects/fridge-magnets/',keywords:"effect motion animation Draggable letters text effect text drag letters magnets fridge kids toy playful physics throw snap alphabet"},
  {title:"Coil",description:"Text effect: Pull the word out and the rest comes after it.",href:'/effects/coil/',keywords:"effect motion animation Spring and rainbow coil text effect elastic text spring coil rainbow stretch 3d extrude layers drag bounce toy physics canvas"}
  // effects:end
];
const dialog = document.querySelector('#site-search');
const input = document.querySelector('#search-input');
const results = document.querySelector('#search-results');
const count = document.querySelector('#search-count');
function renderSearch(){
  const terms = input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matches = searchItems.filter(item => terms.every(term => `${item.title} ${item.description} ${item.keywords}`.toLocaleLowerCase().includes(term)));
  results.replaceChildren();
  count.textContent = terms.length ? `${matches.length} result${matches.length === 1 ? '' : 's'}` : 'EXPLORE THE SITE';
  for(const item of matches){
    const li=document.createElement('li');
    const a=document.createElement('a');
    a.href=item.href;
    const title=document.createElement('strong');title.textContent=item.title;
    const desc=document.createElement('p');desc.textContent=item.description;
    a.append(title,desc);
    a.addEventListener('click',()=>dialog.close());
    li.append(a);results.append(li);
  }
  if(!matches.length){const empty=document.createElement('li');empty.className='search-empty';empty.textContent='Nothing here yet. Try “projects”, “family”, or “dad jokes”.';results.append(empty);}
}
function openSearch(){if(dialog.open)return;input.value='';renderSearch();dialog.showModal();document.body.classList.add('search-open');input.focus();}
document.querySelector('.search-trigger').addEventListener('click',openSearch);
document.querySelector('.search-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>document.body.classList.remove('search-open'));
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
input.addEventListener('input',renderSearch);
input.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('a')?.focus();}if(event.key==='Enter'){const first=results.querySelector('a');if(first){dialog.close();location.href=first.href;}}});
document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();dialog.open?dialog.close():openSearch();}});
if(!/Mac|iPhone|iPad/.test(navigator.platform))document.querySelector('.search-trigger kbd').textContent='Ctrl K';
document.querySelector('#year').textContent=new Date().getFullYear();

### michal pšenčík

i'm mike, a product engineer in czechia. typescript and react on top, node underneath, and i'd rather own the whole slice, api to ui, than half of it. agents write most of my code: i pick the problem, scope and direct the work, review it, test it live and own what ships.

independent since september 2026. i'm the founding engineer of [nexiflow](https://nexiflow.cz), an ai customer-support chatbot saas, and i take contract and hourly project work beside it: remote, cet hours, english or czech. the [portfolio](https://thatmike1.dev) is the long version, with a red pen; [/hire](https://thatmike1.dev/hire) is the short one.

#### the desk

the tools i run a pile of agents with, open on my screen every day.

- **[oneset](https://github.com/thatmike1/oneset)** lets a node app write each action once. the page, an http api, an mcp server, a cli and a claude code skill all serve that one definition, so a person and their agent reach the same thing. it's the core of the workspace my business partner and i share with our agents, pulled out as a library. mit, [on npm](https://www.npmjs.com/package/oneset).
- **[beadside](https://github.com/thatmike1/beadside)** is where i read my agents' backlog and talk back. a local board over beads: find a thing, read what happened, leave a note the next session reads first. it stays live without twitching on every write, because the page only hears "changed" when a hash of the store's export actually moves.
- **[tally](https://github.com/thatmike1/tally)** tells me which session ate my five-hour limit. it lines the usage meter up with my local agent transcripts and splits each measured jump by the sessions' share of the cost. there's no honest formula from tokens to meter points, so it never invents one.
- **[t3 code, forked](https://t3.thatmike1.dev/)** is the agent-thread app i live in, with the things it was missing: ctrl+tab between threads, a model on one key, the five-hour meter in the sidebar, replies read aloud, script-fed sidebar widgets. the link is a click-through tour of the extras; the [source](https://github.com/thatmike1/t3code) is the fork.

#### out in the world

- **[nexiflow](https://nexiflow.cz)** lets a business set up a support chatbot that answers from its own knowledge base and e-shop data and hands off to human operators. my partner owns the product and the customers, i lead the engineering. i started with a whole-repo audit that found the launch blockers, fixed them and took over: next.js, supabase with row-level security, the ai provider layer, backups, releases. the repo is private.
- **[barkestra](https://barkestra.me/)** makes a christmas card sung by your dog from one photo and one bark, pitched up and down for every note of the carol.
- **[tapeline size chart](https://size-chart.thatmike1.dev/)** is a shopify app i built solo that puts a collection's size chart straight into the product page, so opening the guide never calls my server.
- **[36 data actors on the apify store](https://apify.com/thatmike1)**: pay-per-event scrapers for sports results, betting odds, tech-stack detection and a batch of public-data watchers. most came out of an actor factory i set up: a template repo, agent builds, live-api tests, me reviewing and publishing.
- **[good cookie](https://goodcookie.app/)** sells privacy pages and a consent banner for $29 once, then you host them yourself. the banner catches scripts injected after load at appendChild and keeps them inert until consent.
- **[messscribe](https://www.ssscribe.app/)** is the facebook messenger bot i made myself so i could forward it a voice note and get the text back in the same chat.

#### the choosers

three public things for making a choice, no account needed.

- **[model map](https://models.thatmike1.dev/)** plots every model at every reasoning effort by intelligence score against what a whole benchmark task costs, because price per token is a bad way to pick a model.
- **[font tinder](https://fonts.thatmike1.dev/)** hides font names so you choose with your eyes. every font is sized to the same x-height, and the next card is preloaded for both a yes and a no swipe, so it's simply there.
- **[diskzokej](https://diskzokej.thatmike1.dev/)** started as my own spotify dj and became a public dial of about sixty internet radio stations. ask for a mood and one model call picks a station, from a schema that only allows stations actually on the dial.

#### different itches

- **[spillway](https://github.com/thatmike1/spillway)** is a first-person momentum game in godot: bunny-hop and air-strafe through checkpoint courses and chase clean times, with a ghost of your fastest clean run. linux and windows builds are in the [releases](https://github.com/thatmike1/spillway/releases). the slow test tier replays 48 plays against frozen fixtures of the original maps and allows zero differences.
- **[silent mutant](https://github.com/thatmike1/micro1-hackathon)** is a code-review agent from a hackathon. it may report a bug only with a test that fails on the changed code and passes on the original, and an outside gate decides.
- **[breakbeat loom](https://breakbeat.thatmike1.dev/)** is a browser drum loom for chopped, swung breaks. every change renders the whole loop to samples and swaps it in at the loop boundary, so a busy tab can't make it stumble.
- **[powder lab](https://powder.thatmike1.dev/)** ([source](https://github.com/thatmike1/powder-lab)) is falling sand with reacting materials and lockstep multiplayer, where only inputs cross the wire.

smaller and older, still standing: [photo lab](https://photos.thatmike1.dev/), [pixel patrol](https://github.com/thatmike1/pixel-patrol), [cc-bench](https://github.com/thatmike1/cc-bench), [cc-browse](https://github.com/thatmike1/cc-browse), [aw-watcher-git](https://github.com/thatmike1/aw-watcher-git), [humanizer-cz](https://github.com/thatmike1/humanizer-cz), [claude-skills](https://github.com/thatmike1/claude-skills).

#### before this

full-stack react and react native apps for clients, two and a half years on a remote contract.

reach me at misa.psencik@gmail.com or through the [portfolio](https://thatmike1.dev).

# The review

You cannot judge your own page well: you know what you meant. Somebody who has never seen it sees what is there. That happens three
times: with the opening, before anything rests on it; with the page in grey, when only its story can be judged (`example.md`); and
with the whole page. Their answers are kept word for word in `.depthsmith/readers/`, and `done.mjs` reads them.

`scripts/look.mjs` prepares all three. It shoots the page, numbers the pictures, puts them in a folder away from the project, and
prints the letter to send to a fresh reader (SKILL.md, "An independent reviewer"). Send that letter as it is. Do not name the
product, explain the idea or say what you think of it. One who writes that they know the page is no reader: start another.

## The first look

At the end of step 3:

```bash
node <skill>/scripts/look.mjs <address> --until '#<the opening's id>' --stops 12 --bar '<a best-in-class first screen>=0'
```

What a reader calls fake in the main picture is repaired once. When the next fresh reader calls the same thing fake, whatever the reason
this time, it is not polished again: it is replaced by something that can be made (`three.md`, "Where the object comes from"), or the next concept takes its place.
A page never recovers from a wrong main picture.

## What holds a page back

Walk this list yourself, on the shots, before anybody else looks. A review that finds what you could have seen is wasted. The first
group sinks a page:

- a living thing or food that is modelled, or anything in a main picture that looks fake;
- something of the old page, or of the facts list, that is gone and not on the list the user is asked about;
- a scene that covers a word or makes one unreadable, at any tested size;
- a mistake in how the work, a tool or a figure of the trade is shown;
- a page that never shows the product, or a section that is only a heading, text and cards;
- a story that ends after the opening: the thread (`concept.md`) is gone, and what follows would do under any other opening.

The second keeps a good page ordinary:

- **A flat second half:** the pictures stop where the story does (`shoot.mjs --walk` names the sections, and says where the thread is
  gone). A row of `--at joins` that is a cut is where it began. A picture that is named and
  not shown (a file name, "photo 1"), a wide empty ground beside a card, a stock list of questions: these are the screens a reader
  scores lowest.
- **Focus:** two things that ask to be looked at first, or a screen so full that its one thing is not found at 200px wide.
- **Sameness:** two sections in a row with the same composition; every section entering the same way; the same object whole and at the same
  size on more than a third of the screens; a second section selling what another has sold.
- **Truth:** two places that show the same thing with different values; a product frame with marketing copy, or with a screen, an action
  or a style the product does not have; something the page promises in words and breaks in a picture.
- **3D:** an object that floats, with no shadow and nothing it stands on; one skin on everything; a scene that does none of the jobs in
  `trade.md`, section 4; a pasted-on look where a model meets a photograph.
- **Niche:** without its words, the trade cannot be told; a device from the history with no reason of its own (`concept.md`).
- **Phone:** what carries the idea on a desktop is missing or too small at 375; a control and what it changes do not fit on one screen.
- **Ending:** no proof before the pricing; a close or a peak that `layout.md` planned and the page does not have; a footer that is only
  links.

## The review

At step 5, once the page is complete. One review, done properly, and one second look at what was made anew. It is not a loop: the
first finds nearly everything, and later ones cost as much and move the score by a fraction.

1. **Clear what you can see yourself:** `verify.md`, the detail pass and the removal pass (`craft.md`, section 7), and the list above.
2. **Two fresh readers at the same time:**
   - the **outside reader,** with the letter and three pairs. Each pair is two screens with the same job: the first screen beside a
     first screen, the peak of our story beside the best chapter of theirs, our prices or densest section beside a dense one that
     is good. Look at the bar's sheets, and say which of ours each stands beside. Leave out no pair because ours would lose it.

     ```bash
     node <skill>/scripts/look.mjs <address> --bar '.depthsmith/bar/<a>/w1440-p000.png=0,.depthsmith/bar/<b>/w1440-p040.png=#<our peak>,.depthsmith/bar/<c>/w1440-p070.png=#<our prices>'
     ```
   - the **insider** (`trade.md`, section 5): add `--insider "<who does this work>"` to the same line, and it prints their letter too.
3. **Put everything they found on one list,** `.depthsmith/fixes.md`, a line each that begins with what you will do about it:
   `- [ ] replace, 04: the lamp looks like plastic ==> film it in brass`. The five kinds:
   - *cut:* the page is better without it. Try this first;
   - *replace:* the picture, the shot or the form is wrong, and more detail will not help. What was called fake at the first look and
     again now is always here;
   - *repair:* a fault with a known cure, and a first "fake" when you can name what gives it away;
   - *ask:* only the user has it: a photograph, a price, a yes. Its line stays open as `- [?]`;
   - *leave:* they are mistaken, or the user has decided it. Say why in the line, and strike it off.
4. **Work through it by scene,** not by line, so that each scene is changed, rendered and shot once. A line is struck off (`- [x]`)
   when the new shot lies beside the old one and is better. When it is not better, take the old one back, or cut.
5. **Check what changed,** at full size, and its neighbours. Then `verify.md` once more on the whole page.
6. **The second look.** The letter is strict: a page people call premium gets about 7 from it. When the score was under 7, when the
   story broke before 60% of the way, when no pair was won, or when anything on the list was replaced: the three weakest
   screens are made anew first, not polished, and then one fresh reader gets the letter for the whole page. That answer is
   `readers/again.md`. There is no third.
7. **Run `scripts/done.mjs`,** and do what it says is owed.
8. **Show the user the page:** the score as it was given and by whom, what was changed after it, the *ask* lines, and what you would
   replace next. Write the same into `state.md`.

Under that bar, or with something in a main picture still called fake, do not offer the page as finished, whatever its tests say: that
sentence comes first, then what is wrong, and which concept or picture you would take instead. Passed tests are no answer to "is it
good?". Another round comes only when the user, who has seen the page, asks for one.

**On a port** there is no second review, only the parity check: put the port's sheets beside the example's at the same stops. Any
difference that is not a constraint of the stack is a bug; fix it.

**When no fresh reader can be started,** read the letter yourself, save the answer as `readers/own.md`, and say in the report that the
score is your own: `done.mjs` never calls such a page finished. Open only the
pictures, never the code, answer the pairs first, and take two points off: a builder's own 9 has been a jury's 7. The idea is what you
see, and the making is what they see.

## When the user says it is not good enough

"Still not premium", "it looks like every other page", "the other sites are better": the answer is never colours, type, spacing or
one more animation. The fault lies a level higher than the one you worked on last.

1. **Run `done.mjs`** first. What it owes is usually the answer: a page without a storyboard, a ranking or an outside reader was never
   made by this skill. Say so, and begin at the first step that is owed.
2. **Look at what they compare it with,** from the first screen to the last, with `shoot.mjs --walk --clean`, beside your own. For
   each of theirs write one line: what goes through the page, what happens to it, and where it is at the prices. Then the same line
   for yours. Where yours breaks off is where the work begins.
3. **Name the level,** and go back to it:

   | What is seen | The fault lies in | Go back to |
   | --- | --- | --- |
   | A strong opening, then tables and text; parts that could change places | the thread or the storyboard | step 4, the plan and the page in grey |
   | Any company could use it; nobody can say what it was about | the concept | step 3, another concept; the old sections stay behind |
   | The idea is good and the picture is not believed | the making | the hero object, or another way to make it (`three.md`) |
   | All of it is there, and nothing stands out | focus | cut, one thing on every screen (`craft.md`, section 1) |

4. **Tell the user in two sentences** which it is and what you will do, and do it. A second round on the same level that did not
   help is the proof that the fault lies one higher.

## What a reader may not overrule

- Decisions the user made: the identity, the concept, and anything they asked for or rejected.
- Accessibility and SEO requirements.
- Real content. A reader may ask for clearer words, never for invented proof.

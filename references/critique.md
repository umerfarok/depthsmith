# The review

You cannot judge your own page well: you know what you meant. Somebody who has never seen it sees what is there. That happens twice:
once with the opening, before anything rests on it, and once with the whole page.

`scripts/look.mjs` prepares both. It shoots the page, numbers the pictures, puts them in a folder away from the project, and prints the
letter to send to a fresh reader (SKILL.md, "An independent reviewer"). Send that letter as it is. Do not name the product, explain the
idea or say what you think of it.

## The first look

At the end of step 3:

```bash
node <skill>/scripts/look.mjs <address> --until '#<the opening's id>' --stops 12 --bar <a best-in-class first screen>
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
- a page that never shows the product, or a section that is only a heading, text and cards.

The second keeps a good page ordinary:

- **A flat second half:** the pictures stop where the story does (`shoot.mjs --walk` names the sections). A picture that is named and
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

At step 5, once the page is complete. One review, done properly, and not a loop: the first finds nearly everything, and later ones cost
as much and move the score by a fraction.

1. **Clear what you can see yourself:** `verify.md`, the detail pass and the removal pass (`craft.md`, section 7), and the list above.
2. **Two fresh readers at the same time:**
   - the **outside reader,** with the letter and three pairs. The bar's pictures come from different places: a first screen, a chapter, a
     dense section.

     ```bash
     node <skill>/scripts/look.mjs <address> --bar .depthsmith/bar/<a>/w1440-p000.png,.depthsmith/bar/<b>/w1440-p050.png,.depthsmith/bar/<c>/w1440-p070.png
     ```
   - the **insider** (`trade.md`, section 5): add `--insider "<who does this work>"` to the same line, and it prints their letter too.
3. **Put everything they found on one list,** `.depthsmith/fixes.md`, a line each: the screen, what is wrong, and what you will do:
   - *cut:* the page is better without it. Try this first;
   - *replace:* the picture, the shot or the form is wrong, and more detail will not help. What was called fake at the first look and
     again now is always here;
   - *repair:* a fault with a known cure, and a first "fake" when you can name what gives it away;
   - *ask:* only the user has it: a photograph, a price, a yes;
   - *leave:* they are mistaken, or the user has decided it. Say why in the line.
4. **Work through it by scene,** not by line, so that each scene is changed, rendered and shot once. A line is struck off when the new shot
   lies beside the old one and is better. When it is not better, take the old one back, or cut.
5. **Check what changed,** at full size, and its neighbours. Then `verify.md` once more on the whole page.
6. **Show the user the page:** the score as it was given and by whom, what was changed after it, the *ask* lines, and what you would
   replace next. Write the same into `state.md`.

Below 7, or with something in a main picture still called fake, do not offer the page as finished: say what is wrong, and which concept or
picture you would take instead. Another round comes only when the user, who has seen the page, asks for one.

**On a port** there is no second review, only the parity check: put the port's sheets beside the example's at the same stops. Any
difference that is not a constraint of the stack is a bug; fix it.

**When no fresh reader can be started,** read the letter yourself, and say in the report that the score is your own. Open only the
pictures, never the code, answer the pairs first, and take two points off: a builder's own 9 has been a jury's 7. The idea is what you
see, and the making is what they see.

## What a reader may not overrule

- Decisions the user made: the identity, the concept, and anything they asked for or rejected.
- Accessibility and SEO requirements.
- Real content. A reader may ask for clearer words, never for invented proof.

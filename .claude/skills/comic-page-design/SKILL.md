---
name: comic-page-design
description: Design or rework a topic page of this portfolio (Projects, Experience, Skills, Education, Contacts) or add a new kind of information to one, in its comic-page language. Use before changing a page's composition, adding a section, or proposing new layouts. Not for a colour or spacing fix.
---

# Designing a comic page

The canon (tokens, one look per kind of information, one-screen rule, transitions) is in CLAUDE.md, "Stage" and "Styling". This is how to get to a page that respects it.

## Order of work

1. **What must be understood in five seconds?** Write it as one sentence per page. That thing gets the largest panel; the rest supports it.
2. **Sort the content by kind**: when, what a panel is, technology, result, what can be pressed. Use the existing primitive for each. A new kind of information gets a new look only if none fits, and then on every page.
3. **Give the page a shape that means something**: a strip for work that follows in time, steps for a path, three panels for problem, solution and construction. Two pages with the same shape read as one.
4. **Mock it with the real text, in both languages**, at 1280x665 and on a phone, before touching components. For a new direction show several finished and truly different versions.
5. **Build it to share the height** (below), then follow `site-browser-check` on every item.

## Fitting one screen

- Panels share the height with `minmax(0, 1fr)`; pictures give way first, then type, which follows `svh` down to 15px.
- Never fit by cutting: no hidden overflow on text, no scrollbars inside a panel. `min-height: min-content` lets the page grow for enlarged text; if it grows at a normal size, the page is wrong.
- The opposite is a fault too: at 1920x950 and over, type and panels must grow with the window.
- On narrow screens the page is one column and may scroll; only Contacts stays in one screen.
- What belongs to the figure (the balloon, the seat) is placed by the same measure as the figure, so that the two never part.

## What has been rejected

- Studio photo beside the illustration, white haze over the picture, a figure where it has nothing to say.
- Technologies as comma text, yellow used for anything but the bars and dates, results louder than titles.
- A course's hours dressed up as a result. Only facts in the descriptors: do not invent interests, numbers or outcomes.
- Effects without a reason in the content. A change of view is one gesture, with nothing that reflows or overlaps.

import test from "node:test";
import assert from "node:assert";

import { clickPath, mountBeatList, mountBeatView, selectWithin, settle, toolbarOf } from "./support/beatViewHarness";
import { mountEditor } from "./support/editorHarness";
import { BEAT_TYPES, makeBeat } from "../src/beatHelpers";
import { LAYOUT_TYPES, makeSlide } from "../src/editorHelpers";

/**
 * The editor paints its own light surfaces, so it must also say what colour text goes on them.
 * A host reset (Tailwind preflight) gives form controls `color: inherit`; without a colour of our
 * own between the control and the host, a dark-themed host's light text lands on our white field.
 *
 * jsdom computes no Tailwind, so this checks the CLASS that decides it: every form control has a
 * text-colour utility on itself or on an ancestor inside the mounted component. The rendered
 * colour is measured in a browser; the PR has the numbers.
 */
const TEXT_COLOUR = /(^|\s)text-(black|white|(stone|red)-\d{3})(\s|$)/;

/** `boundary` is the component's own outermost element, or the element it was mounted into. */
const controlsWithoutOwnColour = (host: Element, boundary: Element | null = host): string[] =>
  [...host.querySelectorAll("input:not([type=checkbox]), textarea, select, button")]
    .filter((control) => {
      const chain: Element[] = [];
      for (let el: Element | null = control; el && el !== boundary; el = el.parentElement) chain.push(el);
      return !chain.some((el) => TEXT_COLOUR.test(el.getAttribute("class") ?? ""));
    })
    .map((control) => control.outerHTML.slice(0, 120));

test("every control the list editor renders sits under a text colour of the editor's own", async () => {
  for (const type of BEAT_TYPES) {
    const view = await mountBeatList([makeBeat(type)]);
    const controls = view.host.querySelectorAll("input, textarea, select").length;
    const bare = controlsWithoutOwnColour(view.host);
    view.unmount();
    assert.ok(controls > 0, `${type}: the pane rendered no fields, so this case checks nothing`);
    assert.deepStrictEqual(bare, [], `${type}: these controls inherit the host's text colour`);
  }
});

test("every control the Inspector renders sits under a text colour of the editor's own", async () => {
  for (const layout of LAYOUT_TYPES) {
    const mounted = await mountEditor("Inspector", makeSlide(layout));
    const controls = mounted.root.querySelectorAll("input, textarea, select").length;
    const bare = controlsWithoutOwnColour(mounted.root);
    mounted.unmount();
    assert.ok(controls > 0, `${layout}: the Inspector rendered no fields, so this case checks nothing`);
    assert.deepStrictEqual(bare, [], `${layout}: these controls inherit the host's text colour`);
  }
});

test("the inline toolbar a standalone BeatView shows carries a text colour of its own", async () => {
  // BeatView is exported on its own, so its toolbar may sit under none of the editor's roots.
  const view = await mountBeatView({ text: "", image: { type: "slide", slide: { layout: "title", title: "Before" } } }, { editable: true });
  clickPath(view, "title");
  selectWithin(view, "title");
  await settle();
  const toolbar = toolbarOf(view);
  const buttons = toolbar?.querySelectorAll("button").length ?? 0;
  const bare = toolbar ? controlsWithoutOwnColour(toolbar, toolbar.parentElement) : [];
  view.unmount();
  assert.ok(toolbar && buttons > 0, "no toolbar appeared, so this case checks nothing");
  assert.deepStrictEqual(bare, [], "these toolbar buttons inherit the host's text colour");
});

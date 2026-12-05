# fix: form fields inherit the host's text colour (#99)

## Problem
The editor paints light surfaces (`bg-white`, `bg-stone-50`) but sets no text colour. A host reset
that gives form controls `color: inherit` (Tailwind preflight) hands them the host's text colour, so
on a dark-themed host (mulmoterminal: `rgb(230,230,240)`) values and placeholders vanish.

## Fix
Whoever paints the surface owns the text colour: `text-stone-900` on the roots of the exported
components that render fields — `BeatListEditor`, `BeatEditorPane`, and `InspectorForm` (behind
`Inspector`). Labels keep their explicit `text-stone-*` and are unchanged.

## Verification
- `test/test_fieldTextColour.ts`: every control in the list editor (each beat type) and in the
  Inspector (each layout) has a text-colour utility on itself or an ancestor inside the component.
  Red on the unmodified roots.
- Browser: dev page with `body { color: rgb(230,230,240) }`; pane fields' computed colour before
  and after.

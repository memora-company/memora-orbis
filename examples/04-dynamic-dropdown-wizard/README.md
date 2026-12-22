# Example 04: Dependent Dropdowns Without Broken Locators

A common automation failure: you select a country, a State dropdown appears, and every element after it moves down one place. Scripts that count positions ("the third control is the submit button") now click the wrong thing. This example shows how to handle it with Orbis.

The form is loaded with `page.setContent()`, so the example runs offline.

## The problem

Choosing "India" inserts a new control in the middle of the form. Orbis action IDs (`@1`, `@2`, ...) stay with their element until the page navigates, and new elements get the next free number:

| Place on the page | Before choosing a country | After choosing "India" |
| :--- | :--- | :--- |
| 1 | `@1` Full Name | `@1` Full Name |
| 2 | `@2` Country | `@2` Country |
| 3 | `@3` Complete Registration | `@4` **State / Province** (new) |
| 4 | | `@3` Complete Registration |

## The solution

1. **Stable locators for scripted steps.** `label:Country`, `label:State / Province`, `placeholder:Enter full name` and `text=Complete Registration` find the same element no matter how many fields appear before it. See [Locators](../../docs/locators.md).
2. **`diff()` for agents.** After an action, `agent.diff()` lists only what changed, with their action IDs, so a language model can continue without re-reading the whole page.
3. **`selectOption()` for `<select>`.** It matches by option value, then exact text, then partial text (case-insensitive), marks the option selected and fires `input` and `change`, so the page's `onchange` handler runs.

```typescript
agent.selectOption('label:Country', 'India');      // fires change -> page reveals State
const delta = agent.diff();                         // delta.addedActions -> [@4 <select id="state">]
agent.selectOption('label:State / Province', 'Maharashtra');
agent.act('placeholder:Enter full name', 'Priya Sharma');
agent.act('text=Complete Registration');            // type="button" + onclick: a click event is enough
```

## Run it

```bash
npm install
npm start
```

Expected output:

```text
1. Initial action map:
=== INTERACTIVE ACTION MAP (3 elements) ===
[@1] [input] "Full Name" placeholder="Enter full name"
[@2] [select] "Country" type="select"
[@3] [button] "Complete Registration" type="button"

2. selectOption('label:Country', 'India') -> true

3. Diff after choosing a country:
=== PAGE STATE DELTA ===

Added (1 elements):
  + [@4] [select] "State / Province" (selector: #state)
   new element: @4 <select> selector=#state

4. "Complete Registration" was @3, now @3

5. state selected=true, name typed=true
6. Status: Submitted: Priya Sharma / MH
   Page console errors: 0
```

## On real websites

The page's own script uses `this.value` and `style.display`, the usual way to build a dependent dropdown, and both work in Orbis. If a dependent field does not appear on another site:

- Check the page console with `agent.page.getLogs()`: a script error stops the handler.
- For assistants using MCP, run the server with `--engine chrome`.

Details: [Limitations](../../docs/limitations.md) and [Troubleshooting](../../docs/troubleshooting.md).

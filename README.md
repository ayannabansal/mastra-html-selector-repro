# @mastra/rag: html `headers` / `sections` only work with a bare tag name

The chunk reference describes `headers` and `sections` as an "Array of
[selector, metadata key] pairs". With any selector other than a bare
lower-case tag name (`h2.s`, `[class=s]`, `body > h2`):

- the metadata key is the string `"undefined"` instead of the configured key;
- a chunk does not stop at the next matching heading, so it also contains the
  next heading and its text.

With `headers`, an upper-case tag (`H2`) returns no chunks at all.

No model or network calls are needed.

## Run

```
npm install
node repro.mjs
```

## Output (@mastra/rag 2.8.3, Node v26.8.2)

```
html: <h2 class="s">One</h2><p>alpha</p><h2 class="s">Two</h2><p>bravo</p>

OK     CONTROL  tag name          headers: [['h2', 'section']]
         chunk: "alpha" {"section":"One"}
         chunk: "bravo" {"section":"Two"}
WRONG  BUG      class selector    headers: [['h2.s', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
WRONG  BUG      attribute         headers: [['[class=s]', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
WRONG  BUG      child selector    headers: [['body > h2', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
OK     CONTROL  tag name          sections: [['h2', 'section']]
         chunk: "alpha" {"section":"One"}
         chunk: "bravo" {"section":"Two"}
WRONG  BUG      class selector    sections: [['h2.s', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
WRONG  BUG      attribute         sections: [['[class=s]', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
WRONG  BUG      child selector    sections: [['body > h2', 'section']]
         chunk: "alpha Two bravo" {"undefined":"One"}
         chunk: "bravo" {"undefined":"Two"}
WRONG  BUG      upper-case tag    headers: [['H2', 'section']]
         (no chunks)
```

## Cause

In `packages/rag/src/document/transformers/html.ts` the elements are found
with `root.querySelectorAll(selector)`, but the metadata key and the "next
heading" check both use the element's tag name:

- `headerMapping[header.tagName.toLowerCase()]` (and
  `this.headersToSplitOn[section.tagName.toLowerCase()]` for sections) has no
  entry for `h2` when the configured selector is `h2.s`, so the key is
  `undefined`;
- `headerFilter.includes(node.tagName.toLowerCase())` is never true, so the
  loop does not stop at the next heading.

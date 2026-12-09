// @mastra/rag html strategy: `headers` and `sections` take [selector, metadata key]
// pairs, but only a bare tag name works. With any other selector the metadata
// key becomes "undefined" and a chunk runs on into the next section.
// No model or network calls.
import { MDocument } from '@mastra/rag';

const html = '<h2 class="s">One</h2><p>alpha</p><h2 class="s">Two</h2><p>bravo</p>';
const expected = JSON.stringify([
  ['alpha', { section: 'One' }],
  ['bravo', { section: 'Two' }],
]);

async function run(label, option, selector, source = html) {
  const chunks = await MDocument.fromHTML(source).chunk({
    strategy: 'html',
    [option]: [[selector, 'section']],
  });
  const got = chunks.map(c => {
    const { xpath, ...meta } = c.metadata;
    return [c.text, meta];
  });
  const ok = JSON.stringify(got) === expected;
  console.log(`${ok ? 'OK   ' : 'WRONG'}  ${label}  ${option}: [['${selector}', 'section']]`);
  for (const [text, meta] of got) console.log(`         chunk: ${JSON.stringify(text)} ${JSON.stringify(meta)}`);
  if (got.length === 0) console.log('         (no chunks)');
}

console.log(`html: ${html}\n`);
for (const option of ['headers', 'sections']) {
  await run('CONTROL  tag name        ', option, 'h2');
  await run('BUG      class selector  ', option, 'h2.s');
  await run('BUG      attribute       ', option, '[class=s]');
  await run('BUG      child selector  ', option, 'body > h2', `<body>${html}</body>`);
}
await run('BUG      upper-case tag  ', 'headers', 'H2');

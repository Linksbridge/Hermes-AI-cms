# CMS Embed Context

Drop this into the CLAUDE.md of any project that embeds CMS-generated pages.
Replace `{{DISPLAY_URL}}` with the actual display site origin before committing.

---

## Embedding CMS pages

Display site origin: `{{DISPLAY_URL}}` (e.g. `https://display.yourcms.internal`)

### Two embed options

**Live — resolves to current published version (updates within ~60s of publish):**
```html
<iframe
  src="{{DISPLAY_URL}}/pages/{slug}"
  width="100%"
  height="600"
  frameborder="0"
  title="...">
</iframe>
```

**Pinned — locked to a specific version hash (use for audited/approved snapshots):**
```html
<iframe
  src="{{DISPLAY_URL}}/bundle/{hash}"
  width="100%"
  height="600"
  frameborder="0"
  title="...">
</iframe>
```

Get the hash from the CMS admin UI or the `upload_version` MCP tool response.

### Passing data into a bundle

Bundles accept props two ways. Check the page manifest to see which props are declared.

**URL params — initial state, deep-linking, shareable URLs:**
```html
<iframe src="{{DISPLAY_URL}}/pages/my-dashboard?region=africa&year=2023" ...>
```

**postMessage — dynamic updates without reloading the iframe:**
```js
const iframe = document.getElementById('cms-frame');

// send after iframe has loaded
iframe.addEventListener('load', () => {
  iframe.contentWindow.postMessage(
    { type: 'cms:props', region: 'africa', year: 2023 },
    '{{DISPLAY_URL}}'
  );
});

// send on filter change
function onFilterChange(filters) {
  iframe.contentWindow.postMessage(
    { type: 'cms:props', ...filters },
    '{{DISPLAY_URL}}'   // always specify target origin, never '*'
  );
}
```

Always pass the display site origin as the second argument to `postMessage` — never use `'*'`.

### CSP on this site

Your site's Content-Security-Policy must allow iframes from the display origin:
```
frame-src {{DISPLAY_URL}};
```

If your site has no CSP yet, add one. Without `frame-src` the iframe will be blocked.

### Sizing

Iframes need an explicit height or a resize listener. The bundle cannot resize itself — it
runs in a sandboxed context with no access to the parent DOM.

**Fixed height (simple):**
```html
<iframe src="..." height="600" style="width:100%;border:none;">
```

**Auto-height via postMessage (bundles that support it emit `cms:resize`):**
```js
window.addEventListener('message', (e) => {
  if (e.origin !== '{{DISPLAY_URL}}') return;
  if (e.data?.type !== 'cms:resize') return;
  document.getElementById('cms-frame').height = e.data.height;
});
```

### What you cannot do

- Share cookies or localStorage with the bundle — different origin, sandboxed iframe
- Read the bundle's DOM from the parent
- Load the bundle URL in the same origin as your app (CSP on the bundle requires its own origin)
- Inject scripts into the iframe after load
- Bypass the display site and serve bundle files directly — CSP headers must come from the display server

### Security notes

- The display site enforces `connect-src: none` — bundles cannot make network calls
- Bundles are content-hash addressed — the same hash always returns the same content
- Never put the display site on the same origin as your app or admin UI
- If a bundle needs live data, it must be re-generated through the CMS with updated static data,
  or the host app must pass data in via postMessage from a trusted source

### React / framework helper (optional pattern)

```tsx
interface CmsFrameProps {
  slug: string;
  props?: Record<string, unknown>;
  height?: number;
}

export function CmsFrame({ slug, props, height = 600 }: CmsFrameProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const displayUrl = process.env.NEXT_PUBLIC_CMS_DISPLAY_URL; // {{DISPLAY_URL}}

  useEffect(() => {
    if (!props || !ref.current?.contentWindow) return;
    ref.current.contentWindow.postMessage(
      { type: 'cms:props', ...props },
      displayUrl
    );
  }, [props]);

  return (
    <iframe
      ref={ref}
      src={`${displayUrl}/pages/${slug}`}
      height={height}
      style={{ width: '100%', border: 'none' }}
      title={slug}
    />
  );
}
```

Usage:
```tsx
<CmsFrame slug="global-health-dashboard" props={{ region: 'africa', year: 2023 }} />
```

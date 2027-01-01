# SiteNav

The floating bar at the top of a public page: the name, a few places, one action.

```html
<nav class="om-site-nav" aria-label="Main">
  <a class="om-site-brand" href="/">… Folio</a>
  <div class="om-site-links"><a href="#workflow">Workflow</a><a href="#faq">FAQ</a></div>
  <a class="om-cta-main om-sm" href="/start">Open demo</a>
</nav>
```

- Inside `om-site`. It stays in view while the page scrolls.
- Two to four links. On a phone the mark stands in for the full name, so the brand needs one.

See it: [`examples/components/SiteNav.html`](../../examples/components/SiteNav.html)

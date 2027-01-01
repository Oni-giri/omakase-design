# Hero

Opens a public page: what it is, who it is for, and one thing to do.

```html
<header class="om-hero">
  <h1 class="om-hero-title">Client projects,<br>from brief to sign-off.</h1>
  <p class="om-hero-lead">See what’s in progress, what needs a client’s eye and what’s ready to hand over.</p>
  <div class="om-cta">
    <a class="om-cta-main" href="/start">Open demo</a>
    <a class="om-cta-more" href="#how">See how it works</a>
  </div>
</header>
<figure class="om-showcase">…the product itself…</figure>
```

- The title is a plain claim in two short lines. The lead adds one sentence, not a list.
- One `CallToAction`. Follow with the real product in `om-showcase`, never a stock picture.
- For a faint pattern behind it, add `om-ground`. For a dark opening, use `EdgeLight` instead of this part.
- `om-hero-art` is optional: one small drawing in the page’s own greys.

See it: [`examples/components/Hero.html`](../../examples/components/Hero.html)

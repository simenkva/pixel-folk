# Pixel folk

Animated pixel-art characters for 2D web games, drawn by code: people, kids, aliens and giants, critters, animals, birds and bats. There are no image files. A character is a small recipe, and `pixelfolk.js` draws every frame from it.

## Start

Open `index.html` in a browser. It works offline.

The game kit download includes a copy of the engine only when the page comes from a server:

```sh
python3 -m http.server      # then open http://localhost:8000
```

## Use it in a game

```html
<script src="pixelfolk.js"></script>
<script>
  const hero = new PixelFolk.Actor(PixelFolk.presets.santa);
  const boss = new PixelFolk.Actor({ ...PixelFolk.aliens.krag, giant: 4 });

  // every tick, after your physics:
  hero.update(dt, { vx, vy, grounded });
  hero.draw(ctx, x, y, { scale: 3 });   // x, y is where the feet are
</script>
```

`PixelFolk.create(recipe)` gives you the right kind of live character for any recipe. The maker page shows code for each kind under the export section.

## Tests

```sh
npm test               # every character's frames against a stored reference, and nothing cut off (plain Node)
npm install && npx playwright install chromium
npm run test:page      # the page in a real browser at iPad and phone size
```

Look at characters without a browser:

```sh
node tools/snap.cjs santa,krag,yeti idle,walk --giant 2 --out look.png
```

## Licences

The fonts in `fonts/` are Figtree and Pixelify Sans, both under the SIL Open Font License (the licence texts are next to them).

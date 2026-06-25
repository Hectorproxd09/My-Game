const SPRITE_PATHS = [
  './assets/damage-0.png',
  './assets/damage-1.png',
  './assets/damage-2.png',
  './assets/damage-3.png'
];

export default class DamageEffects {
  constructor() {
    this.effects = [];
    this.images = SPRITE_PATHS.map((path) => {
      const img = new Image();
      img.src = path;
      return img;
    });
  }

  spawn(x, y) {
    const variant = Math.floor(Math.random() * this.images.length);
    this.effects.push({
      x,
      y,
      variant,
      timer: 0,
      duration: 0.42,
      size: 40 + Math.floor(Math.random() * 10),
      offsetY: -6 - Math.floor(Math.random() * 6)
    });
  }

  update(delta) {
    this.effects = this.effects.filter((effect) => {
      effect.timer += delta;
      return effect.timer < effect.duration;
    });
  }

  draw(ctx) {
    this.effects.forEach((effect) => {
      const img = this.images[effect.variant];
      if (!img.complete || img.width === 0) {
        return;
      }

      const progress = effect.timer / effect.duration;
      const alpha = 1 - progress * progress;
      const size = effect.size * (1 + progress * 0.08);

      ctx.save();
      ctx.translate(effect.x, effect.y + effect.offsetY);
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    });
  }
}

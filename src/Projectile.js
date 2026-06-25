export default class Projectile {
  constructor(x, y, targetX, targetY, config) {
    this.x = x;
    this.y = y;
    this.owner = config.owner;
    this.damage = config.damage || 10;
    this.speed = config.speed || 400;
    this.maxDistance = config.maxDistance || 500;
    this.radius = config.radius || 5;
    this.type = config.type || 'bolt';
    
    const dx = (targetX || 0) - x;
    const dy = (targetY || 0) - y;
    this.angle = Math.atan2(dy, dx);
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    
    this.distanceTraveled = 0;
    this.active = true;
    this.isBroken = false;
    this.lifeTimer = 6.0; // Desaparece tras 6 segundos en el suelo

    if (config.sprite) {
      this.img = new Image();
      this.img.src = config.sprite;
      this.brokenImg = new Image();
      this.brokenImg.src = config.brokenSprite;
    }
  }

  update(delta) {
    if (this.isBroken) {
      this.lifeTimer -= delta;
      if (this.lifeTimer <= 0) this.active = false;
      return;
    }

    const moveX = this.vx * delta;
    const moveY = this.vy * delta;
    this.x += moveX;
    this.y += moveY;
    
    this.distanceTraveled += Math.hypot(moveX, moveY);

    if (this.distanceTraveled >= this.maxDistance) {
      this.break();
    }
  }

  break() {
    this.isBroken = true;
    this.speed = 0;
    this.vx = 0;
    this.vy = 0;
  }

  draw(ctx) {
    if (!this.active) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    
    // La flecha normal apunta a la izquierda (requiere +PI).
    // La flecha rota apunta a la derecha, por lo que solo necesita el ángulo de trayectoria.
    const rotationOffset = this.isBroken ? 0 : Math.PI;
    ctx.rotate(this.angle + rotationOffset);

    const currentImg = (this.isBroken && this.brokenImg) ? this.brokenImg : this.img;

    if (currentImg && currentImg.complete && currentImg.width > 0) {
      // Dibujamos con el mismo centrado y escala para que la transición a "rota" sea fluida
      ctx.drawImage(currentImg, -20, -5, 40, 10);
    } else {
      // Fallback si la imagen no carga
      ctx.fillStyle = this.isBroken ? '#666' : '#ffe08f';
      ctx.fillRect(-this.radius, -2, this.radius * 2, 4);
    }

    ctx.restore();
  }

  // Verifica si el proyectil debe ser eliminado del array
  isExpired() {
    return !this.active;
  }

  // Método para que el motor de colisiones sepa si debe ignorarla
  isSolid() {
    return !this.isBroken;
  }
}
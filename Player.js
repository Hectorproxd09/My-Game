// src/Player.js
class Player {
  constructor(canvas, spriteSheet) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.x = canvas.width / 2;
    this.y = canvas.height / 2;
    this.speed = 5;
    this.currentFrame = 0;
    this.spriteWidth = 64; // Width of each sprite frame in the sheet
    this.spriteHeight = 64; // Height of each sprite frame in the sheet
    this.frameRate = 8; // Frames per second for animation

    this.direction = 'center'; // Initial direction
    this.image = new Image();
    this.image.src = spriteSheet;

    this.draw();
  }

  draw() {
    const frameWidth = this.spriteWidth;
    const frameHeight = this.spriteHeight;
    const x = this.x - frameWidth / 2;
    const y = this.y - frameHeight / 2;

    // Clear the previous frame
    this.ctx.clearRect(x, y, frameWidth, frameHeight);

    // Draw the current frame
    this.ctx.drawImage(
      this.image,
      this.currentFrame * frameWidth,
      (this.direction - 1) * frameHeight,
      frameWidth,
      frameHeight,
      x,
      y,
      frameWidth,
      frameHeight
    );
  }

  update() {
    const frameTime = 1000 / this.frameRate;
    const timeSinceLastFrame = new Date().getTime() - this.lastFrameTime;

    if (timeSinceLastFrame > frameTime) {
      this.currentFrame = (this.currentFrame + 1) % 4; // Assuming 4 frames per direction
      this.draw();
      this.lastFrameTime = new Date().getTime();
    }
  }

  move(direction) {
    switch (direction) {
      case 'up':
        this.y -= this.speed;
        this.direction = 'north';
        break;
      case 'down':
        this.y += this.speed;
        this.direction = 'south';
        break;
      case 'left':
        this.x -= this.speed;
        this.direction = 'west';
        break;
      case 'right':
        this.x += this.speed;
        this.direction = 'east';
        break;
      case 'up-left':
        this.y -= this.speed;
        this.x -= this.speed;
        this.direction = 'north-west';
        break;
      case 'up-right':
        this.y -= this.speed;
        this.x += this.speed;
        this.direction = 'north-east';
        break;
      case 'down-left':
        this.y += this.speed;
        this.x -= this.speed;
        this.direction = 'south-west';
        break;
      case 'down-right':
        this.y += this.speed;
        this.x += this.speed;
        this.direction = 'south-east';
        break;
    }
  }
}

export default Player;

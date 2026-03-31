export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.isGameOver = false;

    // =========================
    // 背景
    // =========================
    this.add.rectangle(480, 270, 960, 540, 0x87ceeb);
    this.add.rectangle(480, 500, 960, 80, 0x4caf50);

    // =========================
    // 地面
    // =========================
    this.ground = this.physics.add.staticGroup();
    this.ground.create(480, 520, null)
      .setDisplaySize(960, 40)
      .refreshBody();

    // 地面の見た目
    const groundGraphics = this.add.graphics();
    groundGraphics.fillStyle(0x6b8e23, 1);
    groundGraphics.fillRect(0, 500, 960, 40);

    // =========================
    // プレイヤー
    // =========================
    this.player = this.physics.add.sprite(120, 430, null);
    this.player.setDisplaySize(50, 70);
    this.player.setTint(0x1e88e5);
    this.player.setCollideWorldBounds(true);

    // プレイヤー見た目
    this.playerGraphics = this.add.rectangle(this.player.x, this.player.y, 50, 70, 0x1e88e5);

    // =========================
    // 敵
    // =========================
    this.enemy = this.physics.add.sprite(800, 430, null);
    this.enemy.setDisplaySize(60, 80);
    this.enemy.setTint(0xe53935);
    this.enemy.setCollideWorldBounds(true);
    this.enemy.body.allowGravity = false;
    this.enemy.body.immovable = true;

    this.enemyGraphics = this.add.rectangle(this.enemy.x, this.enemy.y, 60, 80, 0xe53935);

    // =========================
    // HP
    // =========================
    this.playerHP = 100;
    this.enemyHP = 100;

    this.playerHPText = this.add.text(20, 20, `自分HP: ${this.playerHP}`, {
      fontSize: '24px',
      color: '#000'
    });

    this.enemyHPText = this.add.text(720, 20, `敵HP: ${this.enemyHP}`, {
      fontSize: '24px',
      color: '#000'
    });

    this.infoText = this.add.text(20, 60, '← → で移動 / 1=サバ / 2=フグ / スペースで投げる', {
      fontSize: '20px',
      color: '#000'
    });

    this.resultText = this.add.text(480, 180, '', {
      fontSize: '48px',
      color: '#000',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.selectedFish = 'saba';
    this.fishLabelText = this.add.text(20, 95, '選択中: サバ', {
      fontSize: '22px',
      color: '#000'
    });

    // =========================
    // 入力
    // =========================
    this.cursors = this.input.keyboard.createCursorKeys();
    this.key1 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
    this.key2 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // =========================
    // 魚グループ
    // =========================
    this.fishes = this.physics.add.group();

    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.fishes, this.ground, this.onFishHitGround, null, this);
    this.physics.add.overlap(this.fishes, this.enemy, this.onFishHitEnemy, null, this);

    // プレイヤーの投げクールタイム
    this.canThrow = true;

    // 軽い敵AI
    this.time.addEvent({
      delay: 1800,
      loop: true,
      callback: this.enemyThrowFish,
      callbackScope: this
    });
  }

  update() {
    if (this.isGameOver) {
      return;
    }

    // =========================
    // プレイヤー見た目同期
    // =========================
    this.playerGraphics.x = this.player.x;
    this.playerGraphics.y = this.player.y;

    this.enemyGraphics.x = this.enemy.x;
    this.enemyGraphics.y = this.enemy.y;

    // =========================
    // 移動
    // =========================
    const speed = 220;

    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-speed);
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(speed);
    } else {
      this.player.setVelocityX(0);
    }

    // =========================
    // 魚選択
    // =========================
    if (Phaser.Input.Keyboard.JustDown(this.key1)) {
      this.selectedFish = 'saba';
      this.fishLabelText.setText('選択中: サバ');
    }

    if (Phaser.Input.Keyboard.JustDown(this.key2)) {
      this.selectedFish = 'fugu';
      this.fishLabelText.setText('選択中: フグ');
    }

    // =========================
    // 投げる
    // =========================
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey) && this.canThrow) {
      this.throwFish(this.player.x + 30, this.player.y - 20, 420, -250, this.selectedFish, 'player');
      this.canThrow = false;

      this.time.delayedCall(500, () => {
        this.canThrow = true;
      });
    }

    // =========================
    // 画面外の魚削除
    // =========================
    this.fishes.children.each((fish) => {
      if (!fish.active) return;

      if (fish.x < -100 || fish.x > 1060 || fish.y > 700) {
        fish.destroy();
      }
    });
  }

  throwFish(x, y, vx, vy, type, owner) {
    const fish = this.fishes.create(x, y, null);
    fish.owner = owner;
    fish.fishType = type;

    if (type === 'saba') {
      fish.setDisplaySize(40, 20);
      fish.setTint(0x90a4ae);
      fish.damage = 15;
      fish.isExplosive = false;
    } else if (type === 'fugu') {
      fish.setDisplaySize(28, 28);
      fish.setTint(0xffeb3b);
      fish.damage = 10;
      fish.isExplosive = true;
      fish.explosionRadius = 100;
      fish.explosionDamage = 25;
    }

    fish.setBounce(0.5);
    fish.setCollideWorldBounds(false);
    fish.setVelocity(vx, vy);
    fish.setAngularVelocity(300);

    // 魚っぽい見た目の補助
    const fishBody = this.add.ellipse(fish.x, fish.y, fish.displayWidth, fish.displayHeight, fish.tintTopLeft);
    fish.customVisual = fishBody;
  }

  onFishHitGround(fish) {
    if (!fish.active) return;

    if (fish.fishType === 'fugu') {
      this.explodeFish(fish);
    } else {
      this.splashEffect(fish.x, 500, 0x90a4ae);
      this.removeFish(fish);
    }
  }

  onFishHitEnemy(fish, enemy) {
    if (!fish.active) return;
    if (fish.owner !== 'player') return;

    if (fish.fishType === 'fugu') {
      this.explodeFish(fish);
      return;
    }

    this.damageEnemy(fish.damage);
    this.hitFlash(enemy);
    this.cameraShakeSmall();
    this.splashEffect(fish.x, fish.y, 0x90a4ae);

    this.removeFish(fish);
  }

  enemyThrowFish() {
    if (this.isGameOver) return;

    const type = Phaser.Math.Between(0, 1) === 0 ? 'saba' : 'fugu';
    const fish = this.fishes.create(this.enemy.x - 40, this.enemy.y - 10, null);

    fish.owner = 'enemy';
    fish.fishType = type;

    if (type === 'saba') {
      fish.setDisplaySize(40, 20);
      fish.setTint(0x90a4ae);
      fish.damage = 12;
      fish.isExplosive = false;
    } else {
      fish.setDisplaySize(28, 28);
      fish.setTint(0xffeb3b);
      fish.damage = 8;
      fish.isExplosive = true;
      fish.explosionRadius = 100;
      fish.explosionDamage = 20;
    }

    fish.setBounce(0.5);
    fish.setVelocity(-300, -220);
    fish.setAngularVelocity(-300);

    const fishBody = this.add.ellipse(fish.x, fish.y, fish.displayWidth, fish.displayHeight, fish.tintTopLeft);
    fish.customVisual = fishBody;

    this.physics.add.overlap(fish, this.player, () => {
      if (!fish.active || fish.owner !== 'enemy') return;

      if (fish.fishType === 'fugu') {
        this.explodeFish(fish);
      } else {
        this.damagePlayer(fish.damage);
        this.hitFlash(this.player);
        this.cameraShakeSmall();
        this.splashEffect(fish.x, fish.y, 0x90a4ae);
        this.removeFish(fish);
      }
    });
  }

  explodeFish(fish) {
    if (!fish.active) return;

    const x = fish.x;
    const y = fish.y;
    const radius = fish.explosionRadius || 100;
    const damage = fish.explosionDamage || 20;

    // 爆発演出
    const boom = this.add.circle(x, y, 10, 0xff9800);
    this.tweens.add({
      targets: boom,
      radius: radius,
      alpha: 0,
      duration: 220,
      onComplete: () => boom.destroy()
    });

    const flash = this.add.circle(x, y, radius * 0.6, 0xffffff, 0.8);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 120,
      onComplete: () => flash.destroy()
    });

    this.cameraShakeBig();

    // プレイヤー被弾
    const distToPlayer = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y);
    if (distToPlayer <= radius) {
      this.damagePlayer(damage);
      this.hitFlash(this.player);
    }

    // 敵被弾
    const distToEnemy = Phaser.Math.Distance.Between(x, y, this.enemy.x, this.enemy.y);
    if (distToEnemy <= radius) {
      this.damageEnemy(damage);
      this.hitFlash(this.enemy);
    }

    // 爆発の破片っぽい演出
    for (let i = 0; i < 8; i++) {
      const particle = this.add.circle(x, y, Phaser.Math.Between(3, 7), 0xff5722);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(80, 180);

      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        duration: 300,
        onComplete: () => particle.destroy()
      });
    }

    this.removeFish(fish);
  }

  splashEffect(x, y, color) {
    for (let i = 0; i < 5; i++) {
      const s = this.add.circle(x, y, Phaser.Math.Between(3, 6), color);
      const angle = Phaser.Math.FloatBetween(-2.5, -0.5);
      const dist = Phaser.Math.Between(20, 60);

      this.tweens.add({
        targets: s,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        duration: 250,
        onComplete: () => s.destroy()
      });
    }
  }

  hitFlash(target) {
    if (target === this.player) {
      this.playerGraphics.setFillStyle(0xffffff);
      this.time.delayedCall(80, () => {
        if (this.playerGraphics) this.playerGraphics.setFillStyle(0x1e88e5);
      });
    } else if (target === this.enemy) {
      this.enemyGraphics.setFillStyle(0xffffff);
      this.time.delayedCall(80, () => {
        if (this.enemyGraphics) this.enemyGraphics.setFillStyle(0xe53935);
      });
    }
  }

  cameraShakeSmall() {
    this.cameras.main.shake(100, 0.005);
  }

  cameraShakeBig() {
    this.cameras.main.shake(180, 0.012);
  }

  damagePlayer(amount) {
    this.playerHP = Math.max(0, this.playerHP - amount);
    this.playerHPText.setText(`自分HP: ${this.playerHP}`);

    if (this.playerHP <= 0) {
      this.endGame('敗北...');
    }
  }

  damageEnemy(amount) {
    this.enemyHP = Math.max(0, this.enemyHP - amount);
    this.enemyHPText.setText(`敵HP: ${this.enemyHP}`);

    if (this.enemyHP <= 0) {
      this.endGame('勝利！！');
    }
  }

  endGame(message) {
    if (this.isGameOver) return;

    this.isGameOver = true;
    this.resultText.setText(message);

    this.player.setVelocity(0, 0);
    this.enemy.setVelocity(0, 0);
  }

  removeFish(fish) {
    if (fish.customVisual) {
      fish.customVisual.destroy();
    }
    fish.destroy();
  }
}
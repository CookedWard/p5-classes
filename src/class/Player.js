import { Animator } from "./Animator.js";
import { GameObject } from "./GameObject.js";

const BASE_GRAVITY = 0.00007;
const TERMINAL_VEL = 0.06;
const WALLSLIDE_VEL = 0.006;
const JUMP_VEL = 0.027;
const WALL_JUMP_VEL = 0.025;
const GROUND_ACC = 0.0002;
const AIR_ACC = 0.00015;
const GROUND_DEC = 0.0002;
const AIR_DEC = 0.00005;
const MAX_SPEED = 0.015;
const JUMP_BUFFER_TIME = 50;
const COYOTE_TIME = 100;
const DASH_COOLDOWN = 500;
const slash_COOLDOWN = 250;

const ANIM_CLIP_LIST = {
	idle: {
		animID: 2,
		frames: [0,1,2,3],
		fps: 6,
		loopFrom: 0,
	},
	idle_to_run: {
		animID: 3,
		frames: [0,1,2,3,4],
		fps: 12,
		switchOnEnd: "run",
	},
	run: {
		animID: 6,
		frames: [0,1,2,3,4,5,6,7],
		fps: 12,
		loopFrom: 0,
	},
	run_to_idle: {
		animID: 7,
		frames: [0,1,2,3,4,5],
		fps: 24,
		switchOnEnd: "idle",
	},
	jump: {
		animID: 4,
		frames: [0,1,2,3,4,5],
		fps: 12,
		switchOnEnd: "fall",
	},
	fall: {
		animID: 1,
		frames: [0,1,2,3,4,5],
		fps: 16,
		loopFrom: 3,
	},
	land: {
		animID: 5,
		frames: [0,1,2],
		fps: 12,
		switchOnEnd: "idle",
	},
	sideslash: {
		animID: 8,
		frames: [0,1,2,3,4,5],
		fps: 20,
	},
	upslash: {
		animID: 9,
		frames: [0,1,2,3,4,5],
		fps: 20,
	},
	downslash: {
		animID: 0,
		frames: [0,1,2,3,4,5],
		fps: 20,
	},
};

const EFFECT_CLIP_LIST = {
	sideslash: {
		animID: 1,
		frames: [0,1,2],
		fps: 10,
	},
	upslash: {
		animID: 2 ,
		frames: [0,1,2],
		fps: 10,
	},
	downslash: {
		animID: 0,
		frames: [0,1,2],
		fps: 10,
	},
};

export class Player extends GameObject {
	playerState = "GROUNDED"
	vel = [0,0]
	cameraOffset = [0,0]
	gravityMultiplier = 1
	facingDir = [1,0]
	moveDir = 0

	jumpBufferTimer = 0
	coyoteTimer = 0
	invulnerabilityTimer = 0
	dashCooldownTimer = 0
	wallJumpReducedAccTimer = 0
	wallJumpNoSlideTimer = 0
	slashCooldownTimer = 0
	slashDamageTimer = 0

	slashDir = null

	isGrounded = false
	wallContact = 0
	dashUsed = false
	wallJumpLastSide = 0

	maxHealth = 5
	health = this.maxHealth

	maxMagic = 6
	magic = this.maxMagic

	abilities = {
		dash: false,
		wallJump: false,
		doubleJump: false,
		slam: false,
		explosion: false,
		blastProjectile: false,
		extraMagic: false,
		healthRegen: false,
	}

	constructor(pos, knightAtlas, effectAtlas) {
		super(pos, null, 1, 2);
		this.pos = pos;
		this.atlas = knightAtlas;
		this.animator = new Animator(knightAtlas, ANIM_CLIP_LIST, 2, 2);
		this.effectAnimator = new Animator(effectAtlas, EFFECT_CLIP_LIST, 4, 4);
		this.animator.playBaseClip("idle");
	}

	registerCombatBoxes(combatManager) {
		combatManager.registerHurtbox(this, {
			x: 0,
			y: 0,
			width: this.width,
			height: this.height,
			team: "player",
		});
		if (this.slashDamageTimer < 0 && this.slashDir != null) {
			switch (this.slashDir) {
				case "UP": 
					combatManager.registerHitbox(this, {
						x: 0,
						y: -1,
						width: 1.5,
						height: 1.2,
						team: "player",
					});
					break;
				case "SIDE": 
					combatManager.registerHitbox(this, {
						x: 1.1*this.facingDir[0],
						y: 0.4,
						width: 1.3,
						height: 1,
						team: "player",
					});
					break;
				case "DOWN": 
					combatManager.registerHitbox(this, {
						x: 0,
						y: 1.3,
						width: 1.5,
						height: 1.2,
						team: "player",
					});
					break;
			}
		}
	}

	updateTimers() {
		this.jumpBufferTimer -= deltaTime;
		this.coyoteTimer -= deltaTime;
		this.invulnerabilityTimer -= deltaTime;
		this.landRecoverTimer -= deltaTime;
		this.dashCooldownTimer -= deltaTime;
		this.wallJumpReducedAccTimer -= deltaTime;
		this.wallJumpNoSlideTimer -= deltaTime;
		this.slashCooldownTimer -= deltaTime;
		this.slashDamageTimer -= deltaTime;
	}

	updateContacts(world) {
		const wasGrounded = this.isGrounded;
		this.isGrounded = this.overlapsSolid(world, [0, 0.01]);
		// Start coyote timer when leaving ground, but not jumping
		if (wasGrounded && !this.isGrounded && this.playerState !== "JUMPING") {
			this.coyoteTimer = COYOTE_TIME;
		}

		if (this.overlapsSolid(world, [-0.01, 0])) {
			this.wallContact = -1;
		} else if (this.overlapsSolid(world, [0.01, 0])) {
			this.wallContact = 1;
		} else {
			this.wallContact = 0;
		}
		
	}

	processActions(input, grid) {
		// JUMP
		const jumpRequested = input.press.jump || this.jumpBufferTimer > 0; // Jump button held, or previous press buffered
		const jumpPossible = this.isGrounded || this.coyoteTimer > 0; // On ground, or coyote time not expired

		if (jumpRequested && jumpPossible) {
			// Reset timers
			this.coyoteTimer = 0;
			this.jumpBufferTimer = 0;

			this.playerState = "JUMPING";
			this.animator.playBaseClip("jump");

			this.vel[1] = -JUMP_VEL;
		}

		// Save jump in buffer when trying to jump while in air
		if (input.press.jump && !this.isGrounded) this.jumpBufferTimer = JUMP_BUFFER_TIME;

		// Dampen movement when button released -> variable jump height
		if (this.playerState === "JUMPING" && input.release.jump) {
			this.vel[1] = max(this.vel[1], -abs(this.vel[1]*0.5));
		}

		// WALL JUMP
		if (input.press.jump && this.playerState === "SLIDING") {
			this.playerState = "JUMPING";
			this.animator.playBaseClip("jump");
			this.vel[1] = -WALL_JUMP_VEL;
			this.vel[0] += WALL_JUMP_VEL * -this.moveDir;
			this.wallJumpReducedAccTimer = 250; // Prevent player from moving back towards the wall quickly
			this.wallJumpNoSlideTimer = 2000;
			this.wallJumpLastSide = this.moveDir;
		}

		// Reset same wall prevention when grounded
		if (this.isGrounded) {
			this.wallJumpReducedAccTimer = 0;
			this.wallJumpNoSlideTimer = 0;
			this.wallJumpLastSide = 0;
		}

		// DASH
		if (input.press.ability1 && !this.dashUsed && this.moveDir != 0) {
			this.vel = [0,0];
			this.moveAxis(grid, 0, 4 * this.moveDir);
			this.dashUsed = true;
			this.dashCooldownTimer = DASH_COOLDOWN;
			this.animator.playBaseClip("idle");
		}

		if (this.dashCooldownTimer < 0 && this.isGrounded) this.dashUsed = false;

		// SLAM

		// EXPLOSION

		// BLAST PROJECTILE

		// UPSLASH
		if (input.press.attack && this.slashCooldownTimer < 0 && this.facingDir[1] === -1) {
			this.slashCooldownTimer = slash_COOLDOWN;
			this.slashTimer = 0.2;
			this.slashDir = "UP";
			this.animator.playActionClip("upslash");
			this.effectAnimator.playActionClip("upslash");
		}

		// SIDESLASH
		if (input.press.attack && this.slashCooldownTimer < 0 && this.facingDir[1] === 0) {
			console.log("sideslash");
			this.slashCooldownTimer = slash_COOLDOWN;
			this.slashTimer = 0.2;
			this.slashDir = "SIDE";
			this.animator.playActionClip("sideslash");
			this.effectAnimator.playActionClip("sideslash");
		}

		// DOWNSLASH
		if (input.press.attack && this.slashCooldownTimer < 0 && this.facingDir[1] === 1 && !this.isGrounded) {
			this.slashCooldownTimer = slash_COOLDOWN;
			this.slashTimer = 0.2;
			this.slashDir = "DOWN";
			this.animator.playActionClip("downslash");
			this.effectAnimator.playActionClip("downslash");
		}

	}

	moveAxis(grid, axis, distance) {
		const direction = Math.sign(distance);
		let remaining = Math.abs(distance);
		const maxStep = 0.25;

		while (remaining > 0) {
			const step = Math.min(remaining, maxStep);
			this.pos[axis] += direction * step;

			if (!this.overlapsSolid(grid)) {
				remaining -= step;
				continue;
			}

			this.pos[axis] -= direction * step;
			let safe = 0;
			let blocked = step;
			for (let i = 0; i < 20; i++) {
				const midpoint = (safe + blocked) / 2;
				this.pos[axis] += direction * midpoint;
				const overlaps = this.overlapsSolid(grid);
				this.pos[axis] -= direction * midpoint;

				if (overlaps) blocked = midpoint;
				else safe = midpoint;
			}

			this.pos[axis] += direction * safe;
			this.vel[axis] = 0;
			return;
		}
	}

	updateMovementState() {
		if (this.playerState === "JUMPING" && this.vel[1] > 0) {
			this.playerState = "FALLING";
			this.animator.playBaseClip("fall");
		}

		if ((this.playerState === "FALLING" || this.playerState === "SLIDING") && this.isGrounded) {
			this.animator.playBaseClip("land");
			this.playerState = "GROUNDED";
		}
	}

	updatePhysics(input) {
		this.moveDir = (input.hold.right ? 1 : 0) - (input.hold.left ? 1 : 0);

		// Reduce gravity during upward part of jump
		this.gravityMultiplier = this.playerState === "JUMPING" ? 0.6 : 1;
		let maxFallSpeed = TERMINAL_VEL;
		if (this.wallContact != 0 && this.wallContact === this.moveDir && this.vel[1] > 0 && !(this.wallJumpNoSlideTimer > 0 && this.wallContact === this.wallJumpLastSide)) {
			maxFallSpeed = WALLSLIDE_VEL;
			this.playerState = "SLIDING";
			this.animator.playBaseClip("fall");
		} else if (this.vel[1] > 0) {
			this.playerState = "FALLING";
			this.animator.playBaseClip("fall");
		}

		// Apply gravity and terminal velocity
		this.vel[1] += BASE_GRAVITY * this.gravityMultiplier * deltaTime;
		this.vel[1] = min(maxFallSpeed, this.vel[1]);

		

		// PLAYER RUN
		if (this.moveDir !== 0) {
			this.facingDir[0] = this.moveDir;
			let acceleration = this.isGrounded ? GROUND_ACC : AIR_ACC;

			// Cancel velocity when changing direction (Expept after wall jump)
			if (this.wallJumpReducedAccTimer <= 0) {
				if (this.vel[0] !== 0 && Math.sign(this.vel[0]) !== this.moveDir) this.vel[0] = 0;
			} else {
				acceleration = AIR_ACC * 0.2;
			}

			this.vel[0] += this.moveDir * acceleration * deltaTime;
			this.vel[0] = max(-MAX_SPEED, min(MAX_SPEED, this.vel[0]));
		} else {
			const deceleration = this.isGrounded ? GROUND_DEC : AIR_DEC;

			if (this.vel[0] > 0) {
				this.vel[0] = max(0, this.vel[0] - deceleration * deltaTime);
			} else if (this.vel[0] < 0) {
				this.vel[0] = min(0, this.vel[0] + deceleration * deltaTime);
			}
		}

		this.facingDir[1] = (input.hold.down ? 1 : 0) - (input.hold.up ? 1 : 0);
	}

	moveAndResolveCollisions(world) {
		this.moveAxis(world, 0, this.vel[0] * deltaTime);
		this.moveAxis(world, 1, this.vel[1] * deltaTime);
	}

	updateAnimation() {
		this.animator.update();
		this.effectAnimator.update();

		if (this.playerState !== "GROUNDED") return;

		const currentClip = this.animator.baseTrack.clipID;

		if (this.moveDir !== 0) {
			if (currentClip === "idle") {
				this.animator.playBaseClip("idle_to_run");
			} else if (currentClip === "run_to_idle" || this.vel[0] == MAX_SPEED) {
				this.animator.playBaseClip("run");
			}
		} else if (currentClip === "run" || currentClip === "idle_to_run") {
			this.animator.playBaseClip("run_to_idle");
		}
	}

	updateCamera(input, world) {
		const targetOffset = [0, 0];

		if (input.hold.lookUp) {
			targetOffset[1] = -5;
		} else if (input.hold.lookDown) {
			targetOffset[1] = 5;
		} else if (this.isGrounded) {
			let left;
			let right;
			if (this.facingDir[0] === 1) {
				left = this.pos[0] + 3;
				right = this.pos[0] + 5.5;
			} else {
				right = this.pos[0] - 3;
				left = this.pos[0] - 5.5;
			}

			const top = this.pos[1];
			const bottom = this.pos[1] + 5;
			const groundAhead = world.getBoxFill(left, right, top, bottom);
			if (!groundAhead) targetOffset[1] = 5;
		} else if (this.playerState === "FALLING") {
			targetOffset[1] = max(0, this.vel[1] * 100 - 4);
		}

		const speed = targetOffset[0] === 0 && targetOffset[1] === 0 ? 0.006 : 0.003;
		const alpha = 1 - exp(-speed * deltaTime);
		this.cameraOffset[1] += (targetOffset[1] - this.cameraOffset[1]) * alpha;
	}

	tick(input, world) {
		this.updateTimers();
		this.updateContacts(world);
		this.processActions(input, world);
		this.updateMovementState();
		this.updatePhysics(input);
		this.moveAndResolveCollisions(world);
		this.updateContacts(world);
		this.updateAnimation();
		this.updateCamera(input, world);
		// console.log(this.playerState);
	}

	draw(cam) {
		let flipX = this.facingDir[0] === 1;
		this.animator.drawFrame(cam, this.pos, flipX);
		this.effectAnimator.drawFrame(cam, this.pos, flipX);
	}
}

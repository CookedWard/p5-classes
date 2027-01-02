export class CombatManager {
	hurtboxes = [];
	hitboxes = [];
	debugHurtboxes = null;
	debugHitboxes = null;

    // Register box where this entiry will be damaged by other entities' hitboxes
	registerHurtbox(entity, box) {
		this.hurtboxes.push(this.#createWorldBox(entity, box));
	}

    // Register box where other entities will take damage
	registerHitbox(entity, box) {
		this.hitboxes.push({
			...this.#createWorldBox(entity, box),
			damage: box.damage,
		});
	}

	resolve() {
		const hitboxes = this.hitboxes;
		const hurtboxes = this.hurtboxes;
		const hitTargetsByEntity = new Map();
		const damageEvents = [];

		for (const hitbox of hitboxes) {
			let hitTargets = hitTargetsByEntity.get(hitbox.entity);
			if (!hitTargets) {
				hitTargets = new Set();
				hitTargetsByEntity.set(hitbox.entity, hitTargets);
			}

			for (const hurtbox of hurtboxes) {
				// Ignore self-hits, teammates, and targets already hit by this entity this frame.
				if (
					hitbox.entity === hurtbox.entity ||
					hitbox.team === hurtbox.team ||
					hitTargets.has(hurtbox.entity)
				) continue;
				if (!this.#overlaps(hitbox, hurtbox)) continue;

				hitTargets.add(hurtbox.entity);
				damageEvents.push({
					target: hurtbox.entity,
					amount: hitbox.damage,
					sourcePos: hitbox.sourcePos,
				});
			}
		}

		// Apply queued damage after checking all hitbox/hurtbox pairs.
		for (const event of damageEvents) {
			event.target.damage(event.amount, event.sourcePos);
		}

		this.debugHurtboxes = hurtboxes;
		this.debugHitboxes = hitboxes;

		// Registrations are only valid for this frame.
		this.hurtboxes = [];
		this.hitboxes = [];
	}

	drawDebug(cam) {
		const hurtboxes = this.debugHurtboxes ?? this.hurtboxes;
		const hitboxes = this.debugHitboxes ?? this.hitboxes;
		const drawBoxes = (boxes, color) => {
			stroke(...color);
			for (const box of boxes) {
				const x = ((box.left + box.right) / 2 - cam.pos[0]) * cam.scale;
				const y = ((box.top + box.bottom) / 2 - cam.pos[1]) * cam.scale;
				const width = (box.right - box.left) * cam.scale;
				const height = (box.bottom - box.top) * cam.scale;
				rect(x, y, width, height);
			}
		};

		push();
		noFill();
		rectMode(CENTER);
		strokeWeight(2);
		drawBoxes(hurtboxes, [50, 255, 100]);
		drawBoxes(hitboxes, [255, 70, 70]);
		pop();
	}

	#createWorldBox(entity, box) {
		const centerX = entity.pos[0] + (box.x ?? 0);
		const centerY = entity.pos[1] + (box.y ?? 0);

		return {
			entity,
			team: box.team,
			left: centerX - box.width / 2,
			right: centerX + box.width / 2,
			top: centerY - box.height / 2,
			bottom: centerY + box.height / 2,
			sourcePos: [...entity.pos],
		};
	}

	#overlaps(a, b) {
		return a.left < b.right && a.right > b.left &&
			a.top < b.bottom && a.bottom > b.top;
	}
}
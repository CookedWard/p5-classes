import { Animator } from "./Animator";
import { GameObject } from "./GameObject";

export class Enemy extends GameObject{
    vel = [0,0]
    team = "enemy"
    contactDamage = 1

    constructor(pos, health, atlas, animClips, width, height) {
        super(pos, null, width, height);
        this.animator = new Animator(atlas);
        this.maxHealth = health;
        this.health = health;
    }

    tick(world) {

    }

    registerCombatBoxes(combatManager) {
        const box = {
            x: 0,
            y: 0,
            width: this.width,
            height: this.height,
            team: this.team,
        };

        combatManager.registerHurtbox(this, box);
        combatManager.registerHitbox(this, {
            ...box,
            damage: this.contactDamage,
        });
    }

    damage(amount, sourcePos) {

    }
}
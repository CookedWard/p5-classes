export class GameCamera {
	constructor(pos, scale) {
		this.pos = pos;
		this.scale = scale; // Size of one level tile in px
	}

	/*
	Interpolates the position of the camera towards the target position, when outside the deadzone
	Length units are in level tiles
	*/
	move(targetPos, speed, deadWidth, deadHeight) {
		let alpha = 1 - exp(-speed * deltaTime); // Calculate interpolation factor

		let goal = [...this.pos];

		// Apply X deadzone
		if (targetPos[0] > this.pos[0] + deadWidth/2) {
			goal[0] = targetPos[0] - deadWidth/2;
		} else if (targetPos[0] < this.pos[0] - deadWidth/2) {
			goal[0] = targetPos[0] + deadWidth/2;
		}

		// Apply Y deadzone
		if (targetPos[1] > this.pos[1] + deadHeight/2) {
			goal[1] = targetPos[1] - deadHeight/2;
		} else if (targetPos[1] < this.pos[1] - deadHeight/2) {
			goal[1] = targetPos[1] + deadHeight/2;
		}
		
		// Move camera position
		this.pos[0] = this.pos[0] + (goal[0] - this.pos[0]) * alpha; // x
		this.pos[1] = this.pos[1] + (goal[1] - this.pos[1]) * alpha; // y
	}
}

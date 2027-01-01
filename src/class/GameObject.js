export class GameObject {
	constructor(pos, img, w, h) {
		this.pos = pos;
		this.img = img;
		this.width = w;
		this.height = h;
	}

	draw(cam) {
		let drawPos = [];
		drawPos[0] = (this.pos[0] - cam.pos[0]) * cam.scale;
		drawPos[1] = (this.pos[1] - cam.pos[1]) * cam.scale;
		image(this.img, drawPos[0], drawPos[1], cam.scale*this.width, cam.scale*this.height);
	}

	overlapsSolid(grid, offset = [0, 0]) {
		// Calculate object bounds
		let left = this.pos[0] + offset[0] - this.width / 2;
		let right = this.pos[0] + offset[0] + this.width / 2;
		let top = this.pos[1] + offset[1] - this.height / 2;
		let bottom = this.pos[1] + offset[1] + this.height / 2;
		
		return grid.getBoxFill(left, right, top, bottom);
	}

	overlapsGameObject(obj, offset = [0, 0]) {
		if (abs(this.pos[0] + offset[0] - obj.pos[0]) <= (this.width + obj.width) / 2) {
			// Objects are in line horizontally
			if (abs(this.pos[1] + offset[1] - obj.pos[1]) <= (this.height + obj.height) / 2) {
				// Objects are in line vertically
				return true;
			}
		}
		return false;
	}
}

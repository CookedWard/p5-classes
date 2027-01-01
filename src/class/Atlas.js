export class Altas {
	constructor(img, tileX, tileY) {
		this.img = img;
		this.tileX = tileX;
		this.tileY = tileY;
	}

	showImage(cam, pos, width, height, atlasX, atlasY, flipX = false) {
		push();
		translate(
			(pos[0] - cam.pos[0]) * cam.scale,
			(pos[1] - cam.pos[1]) * cam.scale
		);
		if (flipX) scale(-1, 1);

		image(
			this.img,
			0,
			0,
			width*cam.scale,
			height*cam.scale,
			atlasX*this.tileX,
			atlasY*this.tileY,
			this.tileX,
			this.tileY
		);
		pop();
	}
}

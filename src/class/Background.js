const MIN_CAMERA_Y = 0;
const MAX_CAMERA_Y = 40;

function drawLayer(layerImg, layerColor, cam, cameraY, parallaxFactor) {
	let offsetX = (cam.pos[0] * cam.scale * parallaxFactor) % CANVAS_WIDTH;
	offsetX = (offsetX + CANVAS_WIDTH) % CANVAS_WIDTH;

	let offsetY = -cameraY*cam.scale*parallaxFactor;

	// Set image height so that image edges dont show when at max y scroll
	let minOffsetY = -MAX_CAMERA_Y*cam.scale*parallaxFactor;
	let maxOffsetY = -MIN_CAMERA_Y*cam.scale*parallaxFactor;
	let overscanTop = Math.max(0, maxOffsetY);
	let overscanBottom = Math.max(0, -minOffsetY);
	let layerHeight = CANVAS_HEIGHT + overscanTop + overscanBottom;

	let x = -CANVAS_WIDTH/2 - offsetX;
	let y = -CANVAS_HEIGHT/2 + offsetY - overscanTop;

	push();
	tint(layerColor);

	// Extend background layer right until screen full
	while (x < CANVAS_WIDTH/2) {
		image(layerImg, x + CANVAS_WIDTH/2, y + layerHeight/2, CANVAS_WIDTH, layerHeight);
		x += CANVAS_WIDTH;
	}
	pop();
}

export class Background {
	constructor(frontColor, midColor, backColor, farbackColor, bgColor, frontImg, midImg, backImg, farbackImg) {
		// Color
		this.frontColor = frontColor;
		this.midColor = midColor;
		this.backColor = backColor;
		this.farbackColor = farbackColor;
		this.bgColor = bgColor;

		// Graphic to use
		this.frontImg = frontImg;
		this.midImg = midImg;
		this.backImg = backImg;
		this.farbackImg = farbackImg;
	}

	draw(cam) {
		let cameraY = Math.max(MIN_CAMERA_Y, Math.min(cam.pos[1], MAX_CAMERA_Y)); // Prevent y parallax beyond maximum
		background(this.bgColor);
		drawLayer(this.farbackImg, this.farbackColor, cam, cameraY, 0.05);
		drawLayer(this.backImg, this.backColor, cam, cameraY, 0.1);
		drawLayer(this.midImg, this.midColor, cam, cameraY, 0.25);
		drawLayer(this.frontImg, this.frontColor, cam, cameraY, 0.4);
	}
}

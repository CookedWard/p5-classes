function getTileVariation(x, y) {
	let hash = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(y, 0x5f356495);
	hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
	return (hash ^ (hash >>> 16)) >>> 0;
}

function toMask(a, b, c, d) {
	return (
		((a ? 1 : 0) << 3) |
		((b ? 1 : 0) << 2) |
		((c ? 1 : 0) << 1) |
		 (d ? 1 : 0)
	);
}

export class LevelGrid {
	#tileGrid
	constructor(width, height, atlas) {
		this.width = width;
		this.height = height;
		this.atlas = atlas;

		// Initialise tile grid with true
		this.#tileGrid = Array.from({ length: width }, () => Array(height).fill(false));

		this.setBoxFill(true, 0, 8, 10, 15);
		this.setBoxFill(true, 0, 0, 10, 3);

		this.setBoxFill(true, 20, 0, 22, 35);
		this.setBoxFill(true, 27, 0, 29, 35);

		// this.#tileGrid = Array.from({ length: width }, () =>
		// 	Array.from({ length: height }, () => random() < 0.5)
		// );


	}

	setBoxFill(state, xMin, yMin, xMax, yMax) {
		for (let x = xMin; x <= xMax; x++) {
			for (let y = yMin; y <= yMax; y++) {
				this.#tileGrid[x][y] = state;
			}
		}
	}

	// Tile definitions and atlas coordinates
	static #atlasCoords = [
		[0, 3], // 0000 No corners
		[1, 3], // 0001 Outer bottom-right corner
		[0, 0], // 0010 Outer bottom-left corner
		[3, 0], // 0011 Bottom edge
		[0, 2], // 0100 Outer top-right corner
		[1, 0], // 0101 Right edge
		[2, 3], // 0110 Bottom-left top-right corners
		[1, 1], // 0111 Inner bottom-right corner
		[3, 3], // 1000 Outer top-left corner
		[0, 1], // 1001 Top-left down-right corners
		[3, 2], // 1010 Left edge
		[2, 0], // 1011 Inner bottom-left corner
		[1, 2], // 1100 Top edge
		[2, 2], // 1101 Inner top-right corner
		[3, 1], // 1110 Inner top-left corner
		[2, 1], // 1111 All corners
	]

	draw(cam) {
		// Calculate visible region of the level grid
		let halfViewWidth = CANVAS_WIDTH / cam.scale / 2;
		let halfViewHeight = CANVAS_HEIGHT / cam.scale / 2;
		let xMin = Math.floor(cam.pos[0] - halfViewWidth) - 1;
		let xMax = Math.ceil(cam.pos[0] + halfViewWidth) + 1;
		let yMin = Math.floor(cam.pos[1] - halfViewHeight) - 1;
		let yMax = Math.ceil(cam.pos[1] + halfViewHeight) + 1;

		// Draw tiles at grid corners
		push();
		noStroke();
		textureMode(IMAGE);
		texture(this.atlas);
		beginShape(QUADS);
		for (let x = Math.floor(xMin); x < xMax; x++) {
			for (let y = Math.floor(yMin); y < yMax; y++) {
				// Get surrounding tiles around corner
				let br = this.getTileAtPos([x  , y  ]);
				let bl = this.getTileAtPos([x-1, y  ]);
				let tr = this.getTileAtPos([x  , y-1]);
				let tl = this.getTileAtPos([x-1, y-1]);

				let atlasPos = LevelGrid.#atlasCoords[toMask(tl, tr, bl, br)];
				// Apply random texture variations, depending on tile position
				let variation = getTileVariation(x, y);
				let atlasX = atlasPos[0]*8 + (variation & 1)*32;
				let atlasY = atlasPos[1]*8 + ((variation >>> 1) & 1)*32;

				// Calculate screen position
				let dx = (x - cam.pos[0] - 0.5) * cam.scale;
				let dy = (y - cam.pos[1] - 0.5) * cam.scale;

				// Add one tile to shape
				vertex(dx, dy, 0, atlasX, atlasY);
				vertex(dx + cam.scale, dy, 0, atlasX + 8, atlasY);
				vertex(dx + cam.scale, dy + cam.scale, 0, atlasX + 8, atlasY + 8);
				vertex(dx, dy + cam.scale, 0, atlasX, atlasY + 8);
			}
		}
		endShape();
		pop();
	}

	getTileAtPos(pos) {
		let x = Math.floor(pos[0]);
		let y = Math.floor(pos[1]);

		if (x < 0 || x >= this.width-1 || y < 0 || y >= this.height) {
			// Tile is outside the defined grid
			return true;
		} else {
			return this.#tileGrid[x][y];
		}
	}

	getBoxFill(left, right, top, bottom) {
		for (let x = Math.floor(left); x < Math.ceil(right); x++) {
			for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
				if (this.getTileAtPos([x, y])) return true;
			}
		}
		return false;
	}
}

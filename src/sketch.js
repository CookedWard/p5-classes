import { Altas } from "./class/Atlas.js";
import { Background } from "./class/Background.js";
import { CombatManager } from "./class/CombatManager.js";
import { GameCamera } from "./class/GameCamera.js";
import { GameObject } from "./class/GameObject.js";
import { LevelGrid } from "./class/LevelGrid.js";
import { Player } from "./class/Player.js";
import { PlayerInput } from "./class/PlayerInput.js";

const CAMERA_FOLLOW_SPEED = 0.01;
const CAMERA_DEADZONE = [4, 2];

let game;

async function loadAssets(canvas) {
	const [
		font,
		debugImage,
		mapTiles,
		playerAtlasImage,
		playerEffectAtlasImage,
		frontImage,
		midImage,
		backImage,
		farbackImage,
	] = await Promise.all([
		loadFont("../gfx/font/LiberationSans-Regular.ttf"),
		loadImage("../gfx/test.png"),
		loadImage("../gfx/tilemap.png"),
		loadImage("../gfx/knight_atlas.png"),
		loadImage("../gfx/knight_effect_atlas.png"),
		loadImage("../gfx/cave_front.png"),
		loadImage("../gfx/cave_mid.png"),
		loadImage("../gfx/cave_back.png"),
		loadImage("../gfx/cave_farback.png"),
	]);

	textFont(font);

	const tileTexture = canvas.getTexture(mapTiles);
	tileTexture.setInterpolation(NEAREST, NEAREST);

	for (const image of [frontImage, midImage, backImage, farbackImage]) {
		canvas.getTexture(image).setInterpolation(NEAREST, NEAREST);
	}

	return {
		debugImage,
		mapTiles,
		playerAtlas: new Altas(playerAtlasImage, 256, 256),
		playerEffectAtlas: new Altas(playerEffectAtlasImage, 256, 256),
		backgroundImages: [frontImage, midImage, backImage, farbackImage],
	};
}

function createBackground([frontImage, midImage, backImage, farbackImage]) {
	return new Background(
		color(30, 30, 30),
		color(25, 25, 27),
		color(20, 20, 24),
		color(17, 17, 22),
		color(15, 15, 20),
		frontImage,
		midImage,
		backImage,
		farbackImage,
	);
}

function updateGame() {
	const { camera, combatManager, input, player, grid } = game;

	input.refresh();
	player.tick(input, grid);
	player.registerCombatBoxes(combatManager);
	combatManager.resolve();

	camera.move(
		[
			player.pos[0] + player.cameraOffset[0],
			player.pos[1] + player.cameraOffset[1],
		],
		CAMERA_FOLLOW_SPEED,
		CAMERA_DEADZONE[0],
		CAMERA_DEADZONE[1],
	);
}

function drawGame() {
	const { background, camera, combatManager, debugObject, grid, player } = game;

	background.draw(camera);
	grid.draw(camera);
	debugObject.draw(camera);
	player.draw(camera);
	combatManager.drawDebug(camera);
}

window.setup = async function () {
	const canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT, WEBGL);
	imageMode(CENTER);

	const assets = await loadAssets(canvas);
	game = {
		camera: new GameCamera([0, 0], CANVAS_WIDTH / GRID_WIDTH_TILES),
		combatManager: new CombatManager(),
		background: createBackground(assets.backgroundImages),
		debugObject: new GameObject([2, 2], assets.debugImage, 1, 1),
		grid: new LevelGrid(160, 40, assets.mapTiles),
		player: new Player([5, 5], assets.playerAtlas, assets.playerEffectAtlas),
		input: new PlayerInput(),
	};
};

window.draw = function () {
	updateGame();
	drawGame();
};

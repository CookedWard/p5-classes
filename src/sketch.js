import { Altas } from "./class/Atlas.js";
import { Background } from "./class/Background.js";
import { GameCamera } from "./class/GameCamera.js";
import { GameObject } from "./class/GameObject.js";
import { LevelGrid } from "./class/LevelGrid.js";
import { Player } from "./class/Player.js";
import { PlayerInput } from "./class/PlayerInput.js";

let cam;
let obj;
let obj2;
let grid;
let bg;
let playerInput;

window.setup = async function () {
	const canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT, WEBGL);
	let font = await loadFont("../gfx/font/LiberationSans-Regular.ttf");
	textFont(font);
	imageMode(CENTER);

	let img = await loadImage('../gfx/test.png');
	let mapTiles = await loadImage('../gfx/tilemap.png');
	let atl = await loadImage('../gfx/knight_atlas.png');
	let knightAtlas = new Altas(atl, 256, 256);
	let tex = canvas.getTexture(mapTiles);
	
	let front = await loadImage('../gfx/cave_front.png');
	let mid = await loadImage('../gfx/cave_mid.png');
	let back = await loadImage('../gfx/cave_back.png');
	let farback = await loadImage('../gfx/cave_farback.png');
	canvas.getTexture(front).setInterpolation(NEAREST, NEAREST);
	canvas.getTexture(mid).setInterpolation(NEAREST, NEAREST);
	canvas.getTexture(back).setInterpolation(NEAREST, NEAREST);
	canvas.getTexture(farback).setInterpolation(NEAREST, NEAREST);

	bg = new Background(
		color(30, 30, 30),
		color(25, 25, 27),
		color(20, 20, 24),
		color(17, 17, 22),
		color(15, 15, 20),
		front,
		mid,
		back,
		farback
	);
	tex.setInterpolation(NEAREST, NEAREST);
	cam = new GameCamera([0, 0], CANVAS_WIDTH/GRID_WIDTH_TILES);
	obj = new GameObject([2, 2], img, 1, 1);
	obj2 = new Player([5, 5], knightAtlas);
	grid = new LevelGrid(160, 40, mapTiles);
	playerInput = new PlayerInput();
};

window.draw = function () {
	playerInput.refresh();


	obj2.tick(playerInput, grid);
	cam.move([
		obj2.pos[0] + obj2.cameraOffset[0],
		obj2.pos[1] + obj2.cameraOffset[1]
	], 0.01, 4, 2);
	bg.draw(cam);
	grid.draw(cam);
	obj.draw(cam);
	obj2.draw(cam);
};

export class PlayerInput {
	activeDevice = "keyboard";
	deadzone = 0.25;
	heldKeys = new Set();

	press = {
		jump: false, up: false, down: false, left: false, right: false,
		attack: false, menu: false, lookUp: false, lookDown: false,
		ability1: false, ability2: false,
	};
	release = { ...this.press };
	hold = { ...this.press };

	// Keyboard Default
	keys = {
		up: ["ArrowUp", "KeyW"],
		down: ["ArrowDown", "KeyS"],
		left: ["ArrowLeft", "KeyA"],
		right: ["ArrowRight", "KeyD"],
		jump: ["Space", "KeyZ"],
		attack: ["KeyJ", "KeyX"],
		ability1: ["KeyK", "KeyC"],
		ability2: ["KeyL", "KeyV"],
		lookUp: ["KeyI"],
		lookDown: ["KeyM"],
		menu: ["Enter", "Escape"],
	};

	// Controller Default
	// padMap = {
	// 	up: [{ btn: 12 }, { axis: 1, dir: -1 }],
	// 	down: [{ btn: 13 }, { axis: 1, dir: 1 }],
	// 	left: [{ btn: 14 }, { axis: 0, dir: -1 }],
	// 	right: [{ btn: 15 }, { axis: 0, dir: 1 }],
	// 	jump: [{ btn: 0 }],
	// 	attack: [{ btn: 2 }],
	// 	ability1: [{ btn: 3 }],
	// 	ability2: [{ btn: 1 }],
	// 	menu: [{ btn: 9 }],
	// 	lookUp: [{ axis: 3, dir: -1 }],
	// 	lookDown: [{ axis: 3, dir: 1 }],
	// };

	padMap = { // My weird controller
		up: [{ btn: 12 }, { axis: 1, dir: -1 }],
		down: [{ btn: 13 }, { axis: 1, dir: 1 }],
		left: [{ btn: 14 }, { axis: 0, dir: -1 }],
		right: [{ btn: 15 }, { axis: 0, dir: 1 }],
		jump: [{ btn: 1 }],
		attack: [{ btn: 3 }],
		ability1: [{ btn: 2 }],
		ability2: [{ btn: 0 }],
		menu: [{ btn: 9 }],
		lookUp: [{ axis: 3, dir: -1 }],
		lookDown: [{ axis: 3, dir: 1 }],
	};


	constructor() {
		// Create event listener and prevent inputs from scrolling browser window
		window.addEventListener("keydown", (e) => {
			if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
				e.preventDefault();
			}
			this.heldKeys.add(e.code);
		});
		window.addEventListener("keyup", (e) => this.heldKeys.delete(e.code));
	}

	// Remap keyboard binding
	remapKey(action, codes) {
		if (action in this.keys) this.keys[action] = [].concat(codes);
	}

	// Remap controller binding
	remapPad(action, bindings) {
		if (action in this.padMap) this.padMap[action] = [].concat(bindings);
	}

	// Read state of all mapped keyboard actions 
	_readKeyboard() {
		const state = {};
		let active = false;
		for (const action in this.hold) {
			const down = (this.keys[action] || []).some((code) => this.heldKeys.has(code));
			state[action] = down;
			if (down) active = true;
		}
		return { state, active };
	}

	// Read state of all mapped controller actions 
	_readPad(gamePad) {
		const state = {};
		let active = false;
		if (!gamePad) return { state, active };

		for (const action in this.hold) {
			const down = (this.padMap[action] || []).some((m) => {
				if (m.btn !== undefined) return Boolean(gamePad.buttons[m.btn]?.pressed);
				const v = gamePad.axes[m.axis] ?? 0;
				return m.dir < 0 ? v < -this.deadzone : v > this.deadzone;
			});
			state[action] = down;
			if (down) active = true;
		}

		if (!active && gamePad.axes) {
			active = gamePad.axes.some((v) => Math.abs(v) > this.deadzone);
		}
		return { state, active };
	}

	// Update state variables with current player inputs
	refresh(pad = null) {
		const prev = { ...this.hold };
		const gamePad = pad ?? navigator.getGamepads?.().find((g) => g?.connected) ?? null;

		const keyboard = this._readKeyboard();
		const controller = this._readPad(gamePad);

		if (controller.active) this.activeDevice = "controller";
		else if (keyboard.active) this.activeDevice = "keyboard";

		const next = this.activeDevice === "controller" ? controller.state : keyboard.state;

		for (const action in this.hold) {
			this.hold[action] = Boolean(next[action]);
			this.press[action] = this.hold[action] && !prev[action];
			this.release[action] = prev[action] && !this.hold[action];
		}
	}
}

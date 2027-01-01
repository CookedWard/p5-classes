export class Animator {
	baseTrack = this.createTrack();
	actionTrack = this.createTrack();

	constructor(atlas, animClips, width, height) {
		this.atlas = atlas;
		this.animClips = animClips;
		this.width = width;
		this.height = height;
	}

	update() {
		this.updateTrack(this.baseTrack, deltaTime);
		this.updateTrack(this.actionTrack, deltaTime);
	}

	drawFrame(cam, pos, flipX) {
		const track = this.actionTrack.clip ? this.actionTrack : this.baseTrack;
		if (!track.clip) return;

		const frame = track.clip.frames[track.frameIndex];
		this.atlas.showImage(cam, pos, this.width, this.height, frame, track.clip.animID, flipX);
	}

	// Start an animation clip on the base track
	playBaseClip(clipID) {
		if (this.baseTrack.clipID === clipID) return;
		this.setTrackClip(this.baseTrack, clipID);
	}

	// Start an animation clip on the action track
	playActionClip(clipID) {
		this.setTrackClip(this.actionTrack, clipID);
	}

	createTrack() {
		return {
			clip: null,
			clipID: null,
			frameIndex: 0,
			timeElapsed: 0,
		};
	}

	setTrackClip(track, clipID, resetElapsed = true) {
		track.clipID = clipID;
		track.clip = this.animClips[clipID];
		track.frameIndex = 0;
		if (resetElapsed) track.timeElapsed = 0;
	}

	updateTrack(track, deltaTime) {
		if (!track.clip) return;

		track.timeElapsed += deltaTime;

		// Only if clip exists on that channel
		while (track.clip) {
			// Make animation play at speed independent of frame rate
			const frameDuration = 1000 / track.clip.fps;
			if (track.timeElapsed < frameDuration) break;

			track.timeElapsed -= frameDuration;

			if (track.frameIndex < track.clip.frames.length - 1) {
				// Clip not finished -> next frame
				track.frameIndex++;
			} else if (track.clip.loopFrom !== undefined) {
				// Clip finished -> go to loop point
				track.frameIndex = track.clip.loopFrom;
			} else if (track.clip.switchOnEnd) {
				// Clip finished -> go to next clip specified
				this.setTrackClip(track, track.clip.switchOnEnd, false);
			} else {
				// Clip finished -> deactivate the track
				track.clip = null;
				track.clipID = null;
				track.frameIndex = 0;
				track.timeElapsed = 0;
			}
		}
	}
}

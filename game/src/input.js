// Input: keyboard and mouse. One job: translate presses into game verbs.
// Left flipper: Z / Left Shift / ArrowLeft. Right flipper: / / Right Shift
// / ArrowRight. Plunger: hold Space or Down, release to launch. Nudge:
// A / D / W nudge the table (SLAG meter). Enter starts, R restarts, P pauses.
export class Input {
  constructor(game) {
    this.game = game;
    this.keys = new Set();
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      const g = this.game;
      if (e.code === 'KeyZ' || e.code === 'ShiftLeft' || e.code === 'ArrowLeft') g.setFlipper('left', true);
      if (e.code === 'Slash' || e.code === 'ShiftRight' || e.code === 'ArrowRight') g.setFlipper('right', true);
      if (e.code === 'Space' || e.code === 'ArrowDown') {
        e.preventDefault();
        g.plungerDown();
      }
      if (e.code === 'Enter') g.startOrContinue();
      if (e.code === 'KeyR') g.restart();
      if (e.code === 'KeyP') g.togglePause();
      if (e.code === 'KeyA') g.nudge(-1, 0);
      if (e.code === 'KeyD') g.nudge(1, 0);
      if (e.code === 'KeyW') g.nudge(0, -1);
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
      const g = this.game;
      if (e.code === 'KeyZ' || e.code === 'ShiftLeft' || e.code === 'ArrowLeft') g.setFlipper('left', false);
      if (e.code === 'Slash' || e.code === 'ShiftRight' || e.code === 'ArrowRight') g.setFlipper('right', false);
      if (e.code === 'Space' || e.code === 'ArrowDown') g.plungerUp();
    };
    this.onMouseDown = (e) => {
      const rect = this.game.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * 800;
      if (x < 400) this.game.setFlipper('left', true);
      else this.game.setFlipper('right', true);
    };
    this.onMouseUp = () => {
      this.game.setFlipper('left', false);
      this.game.setFlipper('right', false);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }
}

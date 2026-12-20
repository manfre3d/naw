const WIDTH = 2048;
const HEIGHT = 1400;
const LINE_WIDTH = 1880;
// One per line of the name: the tallest type that fits, and the baseline.
const LINES = [{ maxSize: 700, baseline: 650 }, { maxSize: 720, baseline: 1310 }];
const FACE = 'Bangers, Impact, "Arial Narrow", sans-serif';

// The name on two lines, as a mask for the sign's shader: the outline in red, the letters in green.
export async function drawSign(name: string): Promise<HTMLCanvasElement> {
  const words = name.toUpperCase().split(' ');
  await document.fonts.load('200px Bangers', name.toUpperCase()).catch(() => []);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const pen = canvas.getContext('2d')!;
  pen.textAlign = 'center';
  pen.lineJoin = 'round';
  pen.globalCompositeOperation = 'lighter';
  LINES.forEach(({ maxSize, baseline }, i) => {
    const text = i ? words.slice(1).join(' ') : words[0];
    pen.font = `100px ${FACE}`;
    pen.font = `${Math.min((100 * LINE_WIDTH) / pen.measureText(text).width, maxSize)}px ${FACE}`;
    pen.save();
    pen.translate(WIDTH / 2, baseline);
    pen.scale(LINE_WIDTH / pen.measureText(text).width, 1);
    pen.lineWidth = 58;
    pen.strokeStyle = '#f00';
    pen.strokeText(text, 0, 0);
    pen.fillStyle = '#0f0';
    pen.fillText(text, 0, 0);
    pen.restore();
  });
  return canvas;
}

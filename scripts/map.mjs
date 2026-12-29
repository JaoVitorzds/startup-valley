import fs from 'node:fs';
const w = 13,
  layers = [];
let id = 1;
function group(name, ps) {
  layers.push({
    id: layers.length + 1,
    name,
    type: 'objectgroup',
    draworder: 'topdown',
    opacity: 1,
    visible: true,
    x: 0,
    y: 0,
    objects: ps.map(([name, x, y]) => ({
      name,
      id: id++,
      visible: true,
      type: '',
      point: true,
      x: x * 32 + 16,
      y: y * 32 + 16,
      width: 0,
      height: 0,
      rotation: 0,
    })),
  });
}
const cells = Array.from({ length: w * w }, (_, i) => [i % w, Math.floor(i / w)]);
const objects = [
  ['desk', 2, 8],
  ['bar', 8, 2],
  ['left', 6, 12],
  ['right', 12, 6],
  ['poster', 4, 8],
  ['plant', 4, 11],
  ['palm', 11, 4],
  ['tableL', 8, 12],
  ['tableR', 12, 8],
  ['greenL', 1, 5],
  ['greenR', 5, 1],
];
layers.push({
  id: 1,
  name: 'floor',
  type: 'tilelayer',
  width: w,
  height: w,
  x: 0,
  y: 0,
  opacity: 1,
  visible: true,
  data: cells.map(([x, y]) => ((x + y) % 2) + 1),
});
group('walls', [['center', 2, 2]]);
group(
  'blockers',
  cells
    .filter(
      ([x, y]) =>
        x + y < 5 ||
        x === 0 ||
        y === 0 ||
        (x <= 3 && y >= 6 && y <= 10) ||
        (y <= 3 && x >= 6 && x <= 10) ||
        objects.some(([, i, j]) => x === i && y === j) ||
        (x === 12 && y === 5) ||
        (x === 5 && y === 12),
    )
    .map((p) => ['solid', ...p]),
);
group('furniture', objects);
group('interaction', [
  ['lift', 3, 3],
  ['bar', 8, 4],
  ['desk', 4, 7],
  ['poster', 5, 8],
  ['left', 6, 11],
  ['right', 11, 6],
]);
group('spawn', [['guest', 7, 7]]);
group('exits', [['lift', 2, 2]]);
group('light', [
  ['west', 2, 7],
  ['east', 7, 2],
]);
fs.writeFileSync(
  'packages/content/lobby.json',
  JSON.stringify({
    type: 'map',
    version: '1.10',
    tiledversion: '1.12.2',
    orientation: 'isometric',
    renderorder: 'right-down',
    width: w,
    height: w,
    tilewidth: 64,
    tileheight: 32,
    infinite: false,
    nextobjectid: id,
    nextlayerid: layers.length + 1,
    layers,
    tilesets: [
      {
        firstgid: 1,
        name: 'Ladrilho',
        columns: 2,
        image: 'ladrilho.png',
        imagewidth: 128,
        imageheight: 32,
        tilewidth: 64,
        tileheight: 32,
        tilecount: 2,
        spacing: 0,
        margin: 0,
      },
    ],
  }),
);
import { PNG } from 'pngjs';
const png = new PNG({ width: 128, height: 32 });
for (let y = 0; y < 32; y++)
  for (let x = 0; x < 128; x++)
    if (Math.abs((x % 64) - 31.5) + 2 * Math.abs(y - 15.5) < 32)
      png.data.set(x < 64 ? [255, 222, 176, 255] : [241, 179, 137, 255], (y * 128 + x) * 4);
fs.writeFileSync('packages/content/ladrilho.png', PNG.sync.write(png));

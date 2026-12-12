// Crops single bracelets out of the product photos the owner supplied.
// Regions are in source pixels: [left, top, width, height].
import sharp from 'sharp';

const SRC = 'src/assets/photos/';
const OUT = 'src/assets/photos/crops/';

const crops = [
  ['pink-yellow-packaged.png', 'pink-card.png', [128, 190, 512, 485]],
  ['pink-yellow-packaged.png', 'yellow-card.png', [655, 190, 515, 485]],
  ['four-bracelets-packaged.png', 'yellow-top.png', [190, 60, 340, 340]],
  ['four-bracelets-packaged.png', 'black-flower.png', [355, 360, 370, 345]],
  ['four-bracelets-packaged.png', 'green-olive.png', [300, 690, 370, 300]],
  ['four-bracelets-packaged.png', 'pink-top.png', [255, 965, 330, 290]],
];

for (const [src, out, [left, top, width, height]] of crops) {
  await sharp(SRC + src).extract({ left, top, width, height }).toFile(OUT + out);
  console.log('wrote', out);
}

import * as THREE from 'three';

/**
 * High-craft zero-404 procedural PBR & painterly botanical texture library.
 * Provides richly painted multi-leaf foliage cutout sprays, blossom boughs,
 * lush grass blades, fern fronds, layered bark, mossy stones, porcelain glaze,
 * soft animated waterfall mist puffs, and antique parchment.
 */

export interface KingdomTextures {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  porcelainMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  parchmentMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  steamPuff: THREE.CanvasTexture;
  mistPuff: THREE.CanvasTexture;
  foliageCardMap: THREE.CanvasTexture;
  blossomCardMap: THREE.CanvasTexture;
  grassTuftMap: THREE.CanvasTexture;
  fernFrondMap: THREE.CanvasTexture;
  flowerPetal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function finalizeCutoutTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function drawPaintedLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  fillTop: string,
  fillBot: string,
  veinColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grd = ctx.createLinearGradient(0, -len * 0.5, 0, len * 0.5);
  grd.addColorStop(0, fillTop);
  grd.addColorStop(1, fillBot);
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.55);
  ctx.bezierCurveTo(wid * 0.9, -len * 0.25, wid * 0.85, len * 0.28, 0, len * 0.55);
  ctx.bezierCurveTo(-wid * 0.85, len * 0.28, -wid * 0.9, -len * 0.25, 0, -len * 0.55);
  ctx.fill();

  ctx.strokeStyle = veinColor;
  ctx.lineWidth = Math.max(0.9, wid * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.42);
  ctx.lineTo(0, len * 0.48);
  ctx.stroke();
  ctx.restore();
}

export function createKingdomTextures(maxAniso: number): KingdomTextures {
  // 1. Rich painterly storybook meadow ground texture
  const [gCan, gCtx] = makeCanvas(512, 512);
  const [gbCan, gbCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#477a39';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 340; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 14 + Math.random() * 48;
    const grd = gCtx.createRadialGradient(x, y, 2, x, y, r);
    const tone =
      i % 4 === 0
        ? 'rgba(116, 158, 66, 0.26)'
        : i % 4 === 1
          ? 'rgba(46, 86, 42, 0.28)'
          : i % 4 === 2
            ? 'rgba(134, 174, 80, 0.16)'
            : 'rgba(84, 114, 56, 0.22)';
    grd.addColorStop(0, tone);
    grd.addColorStop(1, 'rgba(71,122,57,0)');
    gCtx.fillStyle = grd;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  for (let i = 0; i < 7200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 5 + Math.random() * 11;
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.65;
    const light = Math.random();
    gCtx.strokeStyle =
      light > 0.78
        ? 'rgba(164, 198, 102, 0.48)'
        : light > 0.42
          ? 'rgba(76, 126, 54, 0.45)'
          : 'rgba(34, 68, 30, 0.46)';
    gCtx.lineWidth = 1.15;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 + 1.5, y + Math.sin(ang) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    gCtx.stroke();

    if (i < 2200) {
      const bx = x * 0.5;
      const by = y * 0.5;
      gbCtx.strokeStyle = light > 0.5 ? 'rgba(220,220,220,0.48)' : 'rgba(60,60,60,0.45)';
      gbCtx.beginPath();
      gbCtx.moveTo(bx, by);
      gbCtx.lineTo(bx + Math.cos(ang) * 4.5, by + Math.sin(ang) * 4.5);
      gbCtx.stroke();
    }
  }
  // Tiny sunlit fallen white petals dappled across meadow
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    gCtx.fillStyle = i % 3 === 0 ? 'rgba(255, 250, 236, 0.45)' : 'rgba(244, 240, 224, 0.28)';
    gCtx.beginPath();
    gCtx.ellipse(x, y, 2.2, 1.3, Math.random() * Math.PI, 0, Math.PI * 2);
    gCtx.fill();
  }
  const grassMap = finalizeColorTex(gCan, 28, 28, maxAniso);
  const grassBump = finalizeDataTex(gbCan, 28, 28);

  // 2. Deep furrowed mossy storybook bark texture
  const [bCan, bCtx] = makeCanvas(512, 512);
  const [bbCan, bbCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#4a3829';
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#7c7c7c';
  bbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 512;
    const w = 3 + Math.random() * 14;
    const dark = Math.random() > 0.42;
    bCtx.strokeStyle = dark ? 'rgba(30, 22, 15, 0.72)' : 'rgba(128, 102, 76, 0.5)';
    bCtx.lineWidth = w * 0.55;
    bbCtx.strokeStyle = dark ? 'rgba(28,28,28,0.72)' : 'rgba(224,224,224,0.6)';
    bbCtx.lineWidth = w * 0.55;
    bCtx.beginPath();
    bbCtx.beginPath();
    let cx = x;
    bCtx.moveTo(cx, 0);
    bbCtx.moveTo(cx, 0);
    for (let y = 0; y <= 512; y += 28) {
      cx += (Math.random() - 0.5) * 10;
      bCtx.lineTo(cx, y);
      bbCtx.lineTo(cx, y);
    }
    bCtx.stroke();
    bbCtx.stroke();
  }
  for (let i = 0; i < 72; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 28;
    const grd = bCtx.createRadialGradient(x, y, 2, x, y, r);
    grd.addColorStop(0, 'rgba(78, 122, 54, 0.56)');
    grd.addColorStop(1, 'rgba(78, 122, 54, 0)');
    bCtx.fillStyle = grd;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }
  const barkMap = finalizeColorTex(bCan, 3, 2, maxAniso);
  const barkBump = finalizeDataTex(bbCan, 3, 2);

  // 3. Aged fairytale limestone masonry
  const [sCan, sCtx] = makeCanvas(512, 512);
  const [sbCan, sbCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#c2b7a2';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#555555';
  sbCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -40;
    while (x < 512) {
      const w = 64 + Math.random() * 56;
      const shade = 182 + Math.floor((Math.random() - 0.5) * 34);
      sCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.94)}, ${Math.floor(shade * 0.84)})`;
      sCtx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);
      sCtx.strokeStyle = 'rgba(92, 84, 70, 0.5)';
      sCtx.lineWidth = 3;
      sCtx.strokeRect(x + 3, r * rowH + 3, w - 6, rowH - 6);
      if (Math.random() > 0.65) {
        sCtx.fillStyle = 'rgba(84, 114, 58, 0.25)';
        sCtx.fillRect(x + 4, r * rowH + rowH - 12, w * 0.45, 9);
      }
      sbCtx.fillStyle = 'rgb(206,206,206)';
      sbCtx.fillRect((x + 3) * 0.5, (r * rowH + 3) * 0.5, (w - 6) * 0.5, (rowH - 6) * 0.5);
      x += w;
    }
  }
  const stoneMap = finalizeColorTex(sCan, 2, 2, maxAniso);
  const stoneBump = finalizeDataTex(sbCan, 2, 2);

  // 4. Delicate ceramic porcelain teapot glaze with cobalt & gold botanicals
  const [pCan, pCtx] = makeCanvas(512, 256);
  const pg = pCtx.createLinearGradient(0, 0, 0, 256);
  pg.addColorStop(0, '#fcfaf4');
  pg.addColorStop(0.65, '#f4ecde');
  pg.addColorStop(1, '#e4d6be');
  pCtx.fillStyle = pg;
  pCtx.fillRect(0, 0, 512, 256);
  pCtx.fillStyle = '#c49d56';
  pCtx.fillRect(0, 32, 512, 6);
  pCtx.fillRect(0, 200, 512, 5);
  for (let i = 0; i < 12; i++) {
    const cx = i * (512 / 12) + 21;
    const cy = 122 + Math.sin(i * 1.4) * 6;
    pCtx.fillStyle = '#4e7194';
    pCtx.beginPath();
    pCtx.ellipse(cx - 10, cy + 4, 8.5, 3.6, -0.5, 0, Math.PI * 2);
    pCtx.ellipse(cx + 10, cy + 4, 8.5, 3.6, 0.5, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.fillStyle = '#7395b6';
    pCtx.beginPath();
    pCtx.arc(cx, cy - 3, 5.5, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.fillStyle = '#d3b26a';
    pCtx.beginPath();
    pCtx.arc(cx, cy - 3, 2.1, 0, Math.PI * 2);
    pCtx.fill();
  }
  const porcelainMap = finalizeColorTex(pCan, 1, 1, maxAniso);

  // 5. Warm honeyed oak wood
  const [wCan, wCtx] = makeCanvas(512, 512);
  for (let y = 0; y < 512; y += 2) {
    const v = Math.sin(y * 0.085) * 15 + Math.cos(y * 0.24) * 7;
    wCtx.fillStyle = `rgb(${Math.round(138 + v)}, ${Math.round(97 + v * 0.7)}, ${Math.round(62 + v * 0.45)})`;
    wCtx.fillRect(0, y, 512, 2);
  }
  const woodMap = finalizeColorTex(wCan, 1, 1, maxAniso);

  // 6. Real physical 3D parchment texture (opaque antique ivory)
  const [lCan, lCtx] = makeCanvas(512, 640);
  lCtx.fillStyle = '#f5ecda';
  lCtx.fillRect(0, 0, 512, 640);
  const lg = lCtx.createRadialGradient(256, 320, 60, 256, 320, 380);
  lg.addColorStop(0, 'rgba(255,250,238,0.82)');
  lg.addColorStop(1, 'rgba(182,148,104,0.55)');
  lCtx.fillStyle = lg;
  lCtx.fillRect(0, 0, 512, 640);
  lCtx.strokeStyle = 'rgba(128,94,56,0.45)';
  lCtx.lineWidth = 4;
  lCtx.strokeRect(24, 24, 464, 592);
  lCtx.lineWidth = 1.5;
  lCtx.strokeRect(34, 34, 444, 572);
  lCtx.fillStyle = '#3b2b1d';
  lCtx.font = 'italic 30px Georgia, serif';
  lCtx.fillText('Dear Harini,', 62, 118);
  lCtx.strokeStyle = 'rgba(58, 42, 28, 0.58)';
  lCtx.lineWidth = 2.2;
  for (let row = 0; row < 12; row++) {
    const yy = 166 + row * 28;
    const len = row === 4 || row === 11 ? 260 : 350 + Math.sin(row * 2.1) * 26;
    lCtx.beginPath();
    lCtx.moveTo(64, yy);
    for (let lx = 64; lx < 64 + len; lx += 18) {
      lCtx.lineTo(lx, yy + Math.sin(lx * 0.14 + row) * 2.2);
    }
    lCtx.stroke();
  }
  lCtx.font = 'italic 26px Georgia, serif';
  lCtx.fillText('With love,', 64, 535);
  lCtx.font = 'italic 34px Georgia, serif';
  lCtx.fillText('Nitheesh ♡', 64, 572);
  const parchmentMap = finalizeCutoutTex(lCan, maxAniso);

  // 7. Contact shadow & soft tea steam
  const [csCan, csCtx] = makeCanvas(128, 128);
  const csg = csCtx.createRadialGradient(64, 64, 8, 64, 64, 58);
  csg.addColorStop(0, 'rgba(18, 28, 16, 0.62)');
  csg.addColorStop(0.55, 'rgba(18, 28, 16, 0.25)');
  csg.addColorStop(1, 'rgba(18, 28, 16, 0)');
  csCtx.fillStyle = csg;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csCan);

  const [stCan, stCtx] = makeCanvas(128, 128);
  const stg = stCtx.createRadialGradient(64, 64, 4, 64, 64, 58);
  stg.addColorStop(0, 'rgba(255, 252, 244, 0.42)');
  stg.addColorStop(0.55, 'rgba(255, 250, 238, 0.14)');
  stg.addColorStop(1, 'rgba(255, 250, 238, 0)');
  stCtx.fillStyle = stg;
  stCtx.fillRect(0, 0, 128, 128);
  const steamPuff = new THREE.CanvasTexture(stCan);

  // 8. Soft layered waterfall mist cloud puff (billowy organic alpha)
  const [msCan, msCtx] = makeCanvas(256, 256);
  msCtx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 7; i++) {
    const ox = 128 + (Math.cos(i * 1.1) * 32);
    const oy = 128 + (Math.sin(i * 1.6) * 26);
    const rad = 52 + (i % 3) * 22;
    const mg = msCtx.createRadialGradient(ox, oy, 6, ox, oy, rad);
    mg.addColorStop(0, 'rgba(242, 249, 252, 0.34)');
    mg.addColorStop(0.5, 'rgba(224, 240, 246, 0.14)');
    mg.addColorStop(1, 'rgba(224, 240, 246, 0)');
    msCtx.fillStyle = mg;
    msCtx.beginPath();
    msCtx.arc(ox, oy, rad, 0, Math.PI * 2);
    msCtx.fill();
  }
  const mistPuff = new THREE.CanvasTexture(msCan);

  // 9. PAINTERLY LAYERED BOTANICAL LEAF SPRAY CUTOUT CARD (replaces green blobs!)
  const [fcCan, fcCtx] = makeCanvas(512, 512);
  fcCtx.clearRect(0, 0, 512, 512);
  // Subtle dark woody interior twigs holding the spray together
  fcCtx.strokeStyle = '#3b3022';
  fcCtx.lineWidth = 7;
  fcCtx.beginPath();
  fcCtx.moveTo(256, 465);
  fcCtx.quadraticCurveTo(252, 320, 240, 170);
  fcCtx.moveTo(254, 340);
  fcCtx.quadraticCurveTo(175, 290, 118, 225);
  fcCtx.moveTo(250, 320);
  fcCtx.quadraticCurveTo(330, 265, 392, 215);
  fcCtx.stroke();

  const leafTones: Array<[string, string, string]> = [
    ['#2b5526', '#1f3f1d', '#3e6e35'],
    ['#3d7130', '#2b5324', '#568c42'],
    ['#548e3a', '#3b6a2c', '#74aa50'],
    ['#75ab49', '#528034', '#98c46a'],
    ['#90bf58', '#68943c', '#b4da7c'],
  ];
  for (let i = 0; i < 64; i++) {
    const r = Math.pow(Math.random(), 0.65) * 195;
    const ang = Math.random() * Math.PI * 2;
    const lx = 256 + Math.cos(ang) * r * 1.05;
    const ly = 256 + Math.sin(ang) * r * 0.92;
    const shadeIdx = Math.min(4, Math.max(0, Math.floor((1 - ly / 512) * 3.8 + (Math.random() - 0.35) * 2.0)));
    const [top, bot, vein] = leafTones[shadeIdx];
    drawPaintedLeaf(
      fcCtx,
      lx,
      ly,
      54 + Math.random() * 44,
      26 + Math.random() * 20,
      ang + (Math.random() - 0.5) * 1.1,
      top,
      bot,
      vein
    );
  }
  const foliageCardMap = finalizeCutoutTex(fcCan, maxAniso);

  // 10. Painterly WHITE BLOSSOM & LEAF CANOPY SPRAY CUTOUT CARD
  const [bcCan, bcCtx] = makeCanvas(512, 512);
  bcCtx.drawImage(fcCan, 0, 0);
  for (let b = 0; b < 22; b++) {
    const r = Math.pow(Math.random(), 0.65) * 175;
    const ang = Math.random() * Math.PI * 2;
    const bx = 256 + Math.cos(ang) * r;
    const by = 240 + Math.sin(ang) * r * 0.85;
    const petLen = 14 + Math.random() * 10;
    bcCtx.save();
    bcCtx.translate(bx, by);
    bcCtx.rotate(Math.random() * Math.PI * 2);
    for (let p = 0; p < 5; p++) {
      bcCtx.rotate((Math.PI * 2) / 5);
      const pgd = bcCtx.createLinearGradient(0, 0, 0, -petLen);
      pgd.addColorStop(0, '#f2ead9');
      pgd.addColorStop(1, '#fffdf9');
      bcCtx.fillStyle = pgd;
      bcCtx.beginPath();
      bcCtx.ellipse(0, -petLen * 0.55, petLen * 0.44, petLen * 0.65, 0, 0, Math.PI * 2);
      bcCtx.fill();
    }
    bcCtx.fillStyle = '#e6b84c';
    bcCtx.beginPath();
    bcCtx.arc(0, 0, petLen * 0.28, 0, Math.PI * 2);
    bcCtx.fill();
    bcCtx.restore();
  }
  const blossomCardMap = finalizeCutoutTex(bcCan, maxAniso);

  // 11. Lush individual arched GRASS TUFT alpha cutout card
  const [gtCan, gtCtx] = makeCanvas(256, 256);
  gtCtx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {
    const bx = 38 + (i / 17) * 180 + (Math.random() - 0.5) * 12;
    const h = 115 + Math.random() * 125;
    const lean = (bx - 128) * 0.42 + (Math.random() - 0.5) * 44;
    const tipX = bx + lean;
    const tipY = 256 - h;
    const grd = gtCtx.createLinearGradient(bx, 256, tipX, tipY);
    grd.addColorStop(0, '#2a5123');
    grd.addColorStop(0.55, '#548c3d');
    grd.addColorStop(1, '#92c260');
    gtCtx.fillStyle = grd;
    gtCtx.beginPath();
    gtCtx.moveTo(bx - 5.5, 256);
    gtCtx.quadraticCurveTo(bx + lean * 0.28 - 2, 256 - h * 0.58, tipX, tipY);
    gtCtx.quadraticCurveTo(bx + lean * 0.28 + 3.5, 256 - h * 0.58, bx + 5.5, 256);
    gtCtx.closePath();
    gtCtx.fill();
  }
  const grassTuftMap = finalizeCutoutTex(gtCan, maxAniso);

  // 12. Graceful woodland FERN FROND cutout card
  const [ffCan, ffCtx] = makeCanvas(256, 256);
  ffCtx.clearRect(0, 0, 256, 256);
  ffCtx.strokeStyle = '#2d5724';
  ffCtx.lineWidth = 4;
  ffCtx.beginPath();
  ffCtx.moveTo(128, 250);
  ffCtx.quadraticCurveTo(132, 130, 128, 18);
  ffCtx.stroke();
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const py = 228 - t * 195;
    const len = Math.sin((1 - t * 0.85) * Math.PI * 0.82) * 84 + 14;
    drawPaintedLeaf(ffCtx, 128 - len * 0.52, py, len, 13 - t * 5, -Math.PI / 2 - 0.25, '#5c9341', '#2c5826', '#7cb356');
    drawPaintedLeaf(ffCtx, 128 + len * 0.52, py, len, 13 - t * 5, Math.PI / 2 + 0.25, '#689e48', '#2c5826', '#88bc64');
  }
  const fernFrondMap = finalizeCutoutTex(ffCan, maxAniso);

  // 13. Delicate drifting petal sprite
  const [flCan, flCtx] = makeCanvas(64, 64);
  const flg = flCtx.createRadialGradient(32, 32, 2, 32, 32, 28);
  flg.addColorStop(0, '#fffdf7');
  flg.addColorStop(0.72, '#f8f5ec');
  flg.addColorStop(1, 'rgba(248, 245, 236, 0)');
  flCtx.fillStyle = flg;
  flCtx.fillRect(0, 0, 64, 64);
  const flowerPetal = new THREE.CanvasTexture(flCan);
  flowerPetal.colorSpace = THREE.SRGBColorSpace;

  const all = [
    grassMap, grassBump, barkMap, barkBump, stoneMap, stoneBump, porcelainMap,
    woodMap, parchmentMap, contactShadow, steamPuff, mistPuff,
    foliageCardMap, blossomCardMap, grassTuftMap, fernFrondMap, flowerPetal,
  ];

  return {
    grassMap,
    grassBump,
    barkMap,
    barkBump,
    stoneMap,
    stoneBump,
    porcelainMap,
    woodMap,
    parchmentMap,
    contactShadow,
    steamPuff,
    mistPuff,
    foliageCardMap,
    blossomCardMap,
    grassTuftMap,
    fernFrondMap,
    flowerPetal,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

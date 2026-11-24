import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xedb88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[n] = c;
  }
  return table;
}

const crcTable = createCrcTable();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcBuf = Buffer.alloc(4);
  const typeAndData = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(typeAndData), 0);

  return Buffer.concat([lenBuf, typeAndData, crcBuf]);
}

function generatePng(width, height, isSplash = false) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8 bits per channel
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // Deflate
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Non-interlaced
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // Raw image data with filter byte per row
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);

  const cx = width / 2;
  const cy = height / 2;
  const cubeSize = width * 0.28;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter: None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Primary color: #780000 (120, 0, 0)
      // Cube: white #ffffff (255, 255, 255)
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);

      let r = 120, g = 0, b = 0, a = 255;

      if (isSplash) {
        // Splash background transparent/white with Crimson cube
        r = 255; g = 255; b = 255; a = 0;
        if (dx <= cubeSize && dy <= cubeSize) {
          r = 120; g = 0; b = 0; a = 255;
          // Inner box
          if (dx <= cubeSize * 0.75 && dy <= cubeSize * 0.75 && (dx > cubeSize * 0.65 || dy > cubeSize * 0.65)) {
            r = 255; g = 255; b = 255; a = 255;
          }
        }
      } else {
        // App icon: Crimson background with white cube
        if (dx <= cubeSize && dy <= cubeSize) {
          r = 255; g = 255; b = 255; a = 255;
          // Inner detail
          if (dx <= cubeSize * 0.8 && dy <= cubeSize * 0.8 && (dx > cubeSize * 0.7 || dy > cubeSize * 0.7)) {
            r = 120; g = 0; b = 0; a = 255;
          }
        }
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', deflated);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const assetsDir = path.resolve('apps/mobile/assets');
fs.writeFileSync(path.join(assetsDir, 'icon.png'), generatePng(512, 512, false));
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), generatePng(512, 512, false));
fs.writeFileSync(path.join(assetsDir, 'splash-icon.png'), generatePng(256, 256, true));
fs.writeFileSync(path.join(assetsDir, 'favicon.png'), generatePng(48, 48, false));

console.log('Successfully generated high-resolution KeepSpace icons!');

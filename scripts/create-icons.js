const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const png2icons = require('png2icons');

/**
 * ICON GENERATOR
 *
 * Generates app icons from a source PNG image for all platforms:
 * - Windows: icon.ico (multiple sizes)
 * - macOS: icon.icns (multiple sizes)
 * - Linux: PNG files in various sizes
 */

const buildDir = path.join(__dirname, '..', 'build');
const iconsDir = path.join(buildDir, 'icons');
const sourceImage = path.join(buildDir, 'img.png');

// Required icon sizes for different platforms
const iconSizes = [16, 32, 48, 64, 128, 256, 512, 1024];

async function generatePngIcons() {
  console.log('Generating PNG icons...');

  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  for (const size of iconSizes) {
    const outputPath = path.join(iconsDir, `${size}x${size}.png`);
    await sharp(sourceImage)
      .resize(size, size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toFile(outputPath);
    console.log(`Created: ${outputPath}`);
  }
}

async function generateIcoFile() {
  console.log('Generating Windows ICO file...');

  // Read the 256x256 PNG for ICO (Windows standard)
  const png256Path = path.join(iconsDir, '256x256.png');
  const png256Buffer = fs.readFileSync(png256Path);

  // Generate ICO from PNG
  const icoBuffer = png2icons.createICO(png256Buffer, png2icons.BILINEAR, false, true);
  if (icoBuffer) {
    const icoPath = path.join(buildDir, 'icon.ico');
    fs.writeFileSync(icoPath, icoBuffer);
    console.log(`Created: ${icoPath}`);
  } else {
    console.error('Failed to generate ICO file');
  }
}

async function generateIcnsFile() {
  console.log('Generating macOS ICNS file...');

  // Read the 1024x1024 PNG for ICNS (macOS standard)
  const png1024Path = path.join(iconsDir, '1024x1024.png');
  const png1024Buffer = fs.readFileSync(png1024Path);

  // Generate ICNS from PNG
  const icnsBuffer = png2icons.createICNS(png1024Buffer, png2icons.BILINEAR, false);
  if (icnsBuffer) {
    const icnsPath = path.join(buildDir, 'icon.icns');
    fs.writeFileSync(icnsPath, icnsBuffer);
    console.log(`Created: ${icnsPath}`);
  } else {
    console.error('Failed to generate ICNS file');
  }
}

async function main() {
  try {
    // Check if source image exists
    if (!fs.existsSync(sourceImage)) {
      console.error(`Source image not found: ${sourceImage}`);
      console.error('Please place a 1024x1024 PNG image at build/img.png');
      process.exit(1);
    }

    // Verify source image dimensions
    const metadata = await sharp(sourceImage).metadata();
    if (metadata.width !== 1024 || metadata.height !== 1024) {
      console.warn(`Warning: Source image is ${metadata.width}x${metadata.height}, expected 1024x1024`);
      console.warn('Icons may not display optimally at all sizes');
    }

    console.log('Starting icon generation...');
    console.log(`Source image: ${sourceImage}`);
    console.log('');

    // Generate all icons
    await generatePngIcons();
    await generateIcoFile();
    await generateIcnsFile();

    console.log('');
    console.log('*** ICON GENERATION COMPLETE ***');
    console.log('All icons have been generated from the source image.');
    console.log('');
    console.log('Generated files:');
    console.log(`  - ${iconSizes.length} PNG icons in ${iconsDir}`);
    console.log(`  - Windows ICO: ${path.join(buildDir, 'icon.ico')}`);
    console.log(`  - macOS ICNS: ${path.join(buildDir, 'icon.icns')}`);

  } catch (error) {
    console.error('Error generating icons:', error);
    process.exit(1);
  }
}

// Run the script
main();
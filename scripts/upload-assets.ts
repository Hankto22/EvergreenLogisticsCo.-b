import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cloudinary from '../src/config/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.join(__dirname, '../../frontend/src/assets');

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'];
const VIDEO_EXTENSIONS = ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mkv'];

function getAllFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

function isMediaFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return IMAGE_EXTENSIONS.includes(ext) || VIDEO_EXTENSIONS.includes(ext);
}

async function uploadFile(filePath: string): Promise<string> {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      resource_type: VIDEO_EXTENSIONS.includes(path.extname(filePath).toLowerCase()) ? 'video' : 'image',
    });
    return result.secure_url;
  } catch (error) {
    console.error(`Failed to upload ${filePath}:`, error);
    throw error;
  }
}

async function main() {
  const allFiles = getAllFiles(ASSETS_DIR);
  const mediaFiles = allFiles.filter(file => {
    const relativePath = path.relative(ASSETS_DIR, file);
    return isMediaFile(file) && !relativePath.includes('react.svg');
  });

  const mapping: Record<string, string> = {};

  for (const file of mediaFiles) {
    const relativePath = path.relative(ASSETS_DIR, file);
    console.log(`Uploading ${relativePath}...`);
    try {
      const url = await uploadFile(file);
      mapping[relativePath] = url;
      console.log(`Uploaded ${relativePath} to ${url}`);
    } catch (error) {
      console.error(`Skipping ${relativePath} due to upload failure:`, error);
    }
  }

  console.log('Upload mapping:');
  console.log(JSON.stringify(mapping, null, 2));
}

main().catch(console.error);
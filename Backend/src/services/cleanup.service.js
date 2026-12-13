// File: backend/src/services/cleanup.service.js

import fs from 'fs';

/**
 * Safely unlinks an array of file paths. Swallows errors so main response never fails.
 */
export async function cleanupFiles(filePaths = []) {
  for (const filePath of filePaths) {
    if (filePath && typeof filePath === 'string') {
      try {
        if (fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
        }
      } catch (err) {
        console.warn(`Could not delete temp file: ${filePath}`);
      }
    }
  }
}
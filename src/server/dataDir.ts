import path from 'path';

// The same folder from src/server and from dist/server, so a build never loses the data.
export const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data');

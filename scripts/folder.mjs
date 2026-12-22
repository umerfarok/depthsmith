// Where a run's files go when a script is not told: .depthsmith in the folder it is started from, or that folder itself when it is
// started from inside .depthsmith.
import { basename, resolve } from 'node:path';
export const runFolder = (...path) => resolve(basename(process.cwd()) === '.depthsmith' ? '.' : '.depthsmith', ...path);

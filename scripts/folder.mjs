// Where a run's files go when a script is not told: .depthsmith in the folder it is started from, or that folder itself when it is
// started from inside .depthsmith.
import { appendFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
export const runFolder = (...path) => resolve(basename(process.cwd()) === '.depthsmith' ? '.' : '.depthsmith', ...path);

// Every check writes down that it ran, on what, and how it ended: a line in .depthsmith/receipts.jsonl, where there is a run.
// done.mjs reads them, so that "I checked it" is something the run can show.
export const receipt = (check, ok, about = {}) => {
  if (existsSync(runFolder())) appendFileSync(runFolder('receipts.jsonl'), `${JSON.stringify({ check, ok, at: new Date().toISOString(), ...about })}\n`);
};

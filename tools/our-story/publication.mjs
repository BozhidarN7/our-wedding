import { privateInput } from './publicationFiles.mjs';
import { createFixture, preparePublication } from './preparePublication.mjs';
import {
  publicationModes,
  summarize,
  verifyPublication,
} from './publicationManifest.mjs';

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'fixture' && args.length === 1) {
    await createFixture(args[0]);
    console.log(
      'Created labeled private fixture inputs and fixture approval file.',
    );
  } else if (
    command === 'prepare' &&
    args.length === 3 &&
    publicationModes.includes(args[0])
  ) {
    console.log(
      JSON.stringify(
        summarize(await preparePublication(args[1], args[2], args[0])),
        null,
        2,
      ),
    );
  } else if (
    command === 'verify' &&
    args.length === 2 &&
    publicationModes.includes(args[0])
  ) {
    console.log(
      JSON.stringify(
        summarize(
          await verifyPublication(await privateInput(args[1]), args[0]),
        ),
        null,
        2,
      ),
    );
  } else {
    throw new Error(
      'Usage: publication.mjs fixture <new-directory> | prepare <fixture|approved> <input-directory> <new-output-directory> | verify <fixture|approved> <output-directory>',
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

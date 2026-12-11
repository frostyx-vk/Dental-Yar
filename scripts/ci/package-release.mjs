import {createReadStream} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=process.env.GITHUB_SHA;
if(!/^[0-9a-f]{40}$/.test(sha||''))throw Error('Full commit SHA required');
const hash=createHash('sha256');for await(const chunk of createReadStream('var/release/images.tar.gz'))hash.update(chunk);
await writeFile('var/release/manifest.json',JSON.stringify({sha,imagesSha256:hash.digest('hex')}));

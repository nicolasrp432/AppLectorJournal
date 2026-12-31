// Run from the project root. Only public, version-checked model bytes go into the build.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const target = join(process.argv[2] || 'public', 'voz', 'es-v1');
await mkdir(target, {recursive:true});
for (const [file, name, sha] of [
  ['web/tinyasr.wasm','engine','feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'],
  ['models/silero_vad.onnx.gz','vad','4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13'],
  ['models/en-es-it-pt.tzf.gz','es','7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20']
]) {
  const local = process.env.VOICE_SOURCE;
  const url = file.startsWith('models/') ? 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/' : 'https://dkaraush.github.io/tinyasr/';
  let raw;
  if(local) raw=await readFile(join(local,file.split('/')[1]));
  else {
    const response=await fetch(url+file,{signal:AbortSignal.timeout(90000)});
    if(!response.ok)throw Error('Descarga de voz no disponible: '+file);
    raw=Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(raw).digest('hex') !== sha) throw Error('Revisar versión de '+file);
  if(name === 'es'){
    const middle = Math.ceil(raw.length/2);
    await writeFile(join(target,'es1.bin'),raw.subarray(0,middle));
    await writeFile(join(target,'es2.bin'),raw.subarray(middle));
  } else await writeFile(join(target,name+'.bin'),raw);
}

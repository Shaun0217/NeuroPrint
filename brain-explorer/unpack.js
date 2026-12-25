/* Reads the compact brain files (brain-explorer/brain.bin, film/brain.bin, film/crowd.bin).
   Made by tools/brain. Stored as small differences and gzipped.
   groups = triangles in the outer surface, the middle parts, and the cut faces (the film and explorer files only).
   On cut faces the first shade value is how far below the surface that point is.
   ao = baked shade, once for the closed brain and once for the pulled-apart one. */
export async function unpackBrain(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw Error(`${url}: ${res.status}`);
  let body = res.body;
  if (onProgress) {
    const total = +res.headers.get('content-length') || 1; let got = 0;
    body = body.pipeThrough(new TransformStream({ transform(c, out) { got += c.length; onProgress(Math.min(1, got / total)); out.enqueue(c); } }));
  }
  const buf = await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  const all = new Uint8Array(buf, 4 + len), { v: n, t: groups, ib } = head.meshes[0]; let o = 0;
  const take = k => all.subarray(o, o += k);
  const position = new Float32Array(n * 3), normal = new Int8Array(n * 3), ao = new Uint8Array(n * 2), piece = new Uint8Array(n);
  for (let k = 0; k < 3; k++) {
    const lo = take(n), hi = take(n); let p = 0;
    for (let i = 0; i < n; i++) { const z = lo[i] | hi[i] << 8; p += z >>> 1 ^ -(z & 1); position[i * 3 + k] = p / head.scale; }
  }
  for (let k = 0; k < 3; k++) { const b = take(n); let p = 0; for (let i = 0; i < n; i++) normal[i * 3 + k] = p = p + b[i] << 24 >> 24; }
  for (let k = 0; k < 2; k++) { const b = take(n); let p = 0; for (let i = 0; i < n; i++) ao[i * 2 + k] = p = p + b[i] & 255; }
  { const b = take(n); let p = 0; for (let i = 0; i < n; i++) piece[i] = p = p + b[i] & 255; }
  const src = take(ib), count = groups.reduce((a, b) => a + b) * 3, index = n < 65536 ? new Uint16Array(count) : new Uint32Array(count);
  for (let i = 0, j = 0, high = 0; i < count; i++) {
    let d = 0, s = 0, b; do { b = src[j++]; d |= (b & 127) << s; s += 7; } while (b & 128);
    index[i] = high - d; if (!d) high++;
  }
  const sum = [];
  for (let i = 0; i < n; i++) { const s = sum[piece[i]] ||= [0, 0, 0, 0]; for (let k = 0; k < 3; k++) s[k] += position[i * 3 + k]; s[3]++; }
  return { n, position, normal, ao, piece, index, groups, parts: head.parts, cortexTris: head.cortexTris, center: sum.map(s => s && [s[0] / s[3], s[1] / s[3], s[2] / s[3]]) };
}

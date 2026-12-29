// A small kit for drawing shapes with WebGL. Without WebGL, gl is null and el's own background shows.
function glkit(el, onSize, { maxDpr = 1.5, antialias = false } = {}) {
  let sharp = 1, frames = 0, spent = 0;
  const box = fill(el, (w, h, dpr) => {
    const c = box.canvas; if (sharp < 1) { c.width = Math.round(c.width * sharp); c.height = Math.round(c.height * sharp); }
    gl?.viewport(0, 0, c.width, c.height); onSize(w, h, dpr);
  }, { maxDpr });
  const gl = box.canvas.getContext('webgl', { antialias, premultipliedAlpha: true, powerPreference: 'low-power' });
  const many = gl?.getExtension('ANGLE_instanced_arrays');
  gl?.getExtension('OES_standard_derivatives');
  return {
    gl, size: box.size,
    // Call it every frame. If the device can not keep up, the picture gets a little softer instead of slower.
    keepUp(dt) { if (!dt || (spent += dt, ++frames < 45)) return; if (spent / frames > 0.021 && sharp > 0.5) { sharp *= 0.82; box.size(); } frames = spent = 0; },
    // shape({ name: [numbers per point, data] }, { index, each }): `each` names the lists that move on once per copy, not once per point.
    shape(lists, { index, each = [] } = {}) {
      const put = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; }, at = {};
      for (const [name, [n, data]] of Object.entries(lists)) at[name] = { n, buffer: put(gl.ARRAY_BUFFER, data), each: each.includes(name) ? 1 : 0, count: data.length / n };
      const [per] = Object.values(at).filter(a => !a.each), [copy] = Object.values(at).filter(a => a.each);
      return { at, index: index && put(gl.ELEMENT_ARRAY_BUFFER, index), count: index ? index.length : per.count, copies: copy?.count };
    },
    program(vertex, fragment) {
      const pr = gl.createProgram(), places = {};
      for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, code); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      return {
        // Numbers, arrays, 4x4 grids and '#rrggbb' colors
        set(values) {
          gl.useProgram(pr);
          for (const [name, value] of Object.entries(values)) {
            const place = places[name] ??= gl.getUniformLocation(pr, name), v = typeof value === 'string' ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255) : [value].flat();
            if (v.length === 16) gl.uniformMatrix4fv(place, false, v); else gl[`uniform${v.length}f`](place, ...v);
          }
          return this;
        },
        draw(shape, mode = gl.TRIANGLES, share = 1) {
          gl.useProgram(pr);
          const used = [];
          for (const [name, a] of Object.entries(shape.at)) {
            const place = gl.getAttribLocation(pr, name); if (place < 0) continue;
            gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, a.n, gl.FLOAT, false, 0, 0);
            many?.vertexAttribDivisorANGLE(place, a.each); used.push(place);
          }
          if (shape.index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.index);
          const n = shape.copies ? shape.count : Math.floor(shape.count * share), copies = Math.floor(shape.copies * share);
          if (shape.copies) shape.index ? many?.drawElementsInstancedANGLE(mode, n, gl.UNSIGNED_SHORT, 0, copies) : many?.drawArraysInstancedANGLE(mode, 0, n, copies);
          else if (shape.index) gl.drawElements(mode, n, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(mode, 0, n);
          for (const place of used) { many?.vertexAttribDivisorANGLE(place, 0); gl.disableVertexAttribArray(place); }
        },
      };
    },
    remove() { gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); },
  };
}

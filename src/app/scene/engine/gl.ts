import type { Mesh } from '../mesh';

export interface Model {
  vao: WebGLVertexArrayObject;
  count: number;
  type: number;
}

type UniformValue = number | readonly number[];
export type Uniforms = Record<string, UniformValue>;

export class Program {
  private readonly program: WebGLProgram;
  private readonly shaders: WebGLShader[];
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  constructor(private readonly gl: WebGL2RenderingContext, source: { vertex: string; fragment: string }) {
    this.program = gl.createProgram()!;
    this.shaders = [[gl.VERTEX_SHADER, source.vertex], [gl.FRAGMENT_SHADER, source.fragment]].map(([kind, text]) => {
      const shader = gl.createShader(kind as number)!;
      gl.shaderSource(shader, text as string);
      gl.compileShader(shader);
      gl.attachShader(this.program, shader);
      return shader;
    });
    gl.linkProgram(this.program);
  }

  // Asking for the result blocks, so ask once every program is compiling.
  check(): void {
    const { gl } = this;
    if (gl.getProgramParameter(this.program, gl.LINK_STATUS)) return;
    const logs = this.shaders.map((s) => gl.getShaderInfoLog(s));
    throw new Error([gl.getProgramInfoLog(this.program), ...logs].filter(Boolean).join('\n'));
  }

  use(): void {
    this.gl.useProgram(this.program);
  }

  // A number, a vector or a 4x4 matrix, told apart by length.
  set(uniforms: Uniforms): void {
    const { gl } = this;
    for (const [name, value] of Object.entries(uniforms)) {
      const at = this.location(name);
      if (typeof value === 'number') gl.uniform1f(at, value);
      else if (value.length === 16) gl.uniformMatrix4fv(at, false, value);
      else if (value.length === 4) gl.uniform4fv(at, value);
      else if (value.length === 3) gl.uniform3fv(at, value);
      else gl.uniform2fv(at, value);
    }
  }

  setTexture(name: string, unit: number): void {
    this.gl.uniform1i(this.location(name), unit);
  }

  private location(name: string): WebGLUniformLocation | null {
    let at = this.locations.get(name);
    if (at === undefined) this.locations.set(name, (at = this.gl.getUniformLocation(this.program, name)));
    return at;
  }
}

export function uploadMesh(gl: WebGL2RenderingContext, mesh: Mesh): Model {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const attribute = (location: number, size: number, type: number, normalized: boolean, data: ArrayBufferView<ArrayBuffer>) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, type, normalized, 0, 0);
  };
  attribute(0, 3, gl.SHORT, false, mesh.position as Int16Array<ArrayBuffer>);
  attribute(1, 3, gl.BYTE, true, mesh.normal as Int8Array<ArrayBuffer>);
  if (mesh.uv) attribute(2, 2, gl.UNSIGNED_SHORT, true, mesh.uv as Uint16Array<ArrayBuffer>);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    vao,
    count: mesh.index.length,
    type: mesh.index instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT,
  };
}

export function uploadTexture(gl: WebGL2RenderingContext, unit: number, source: TexImageSource): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic');
  if (anisotropic) gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}

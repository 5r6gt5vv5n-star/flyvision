import { rad, type Camera } from "./earth";

// The same orthographic projection as geometry(), sampled continuously by the GPU.
const vertex = `#version 300 es
void main(){
 vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
 gl_Position=vec4(p,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 camera;
uniform sampler2D dayMap,nightMap,cloudMap;
out vec4 color;
void main(){
 float radius=min(size.x,size.y)*.425*camera.z;
 vec2 p=(gl_FragCoord.xy-.5*size)/radius;
 float distancePx=(1.-length(p))*radius;
 // Transparent black outside the sphere keeps Safari compositing clean.
 if(distancePx <= -1.) { color=vec4(0.); return; }
 float z=sqrt(max(0.,1.-dot(p,p)));
 float s=sin(camera.y), c=cos(camera.y);
 float lon=atan(p.x,z*c-p.y*s)+camera.x;
 float lat=asin(clamp(p.y*c+z*s,-1.,1.));
 vec2 uv=vec2(.5+lon/6.28318530718,.5-lat/3.14159265359);
 float light=clamp(dot(vec3(p,z),vec3(-.78,.49,.37))*1.45+.319,0.,1.03);
 float edge=pow(1.-z,3.);
 vec3 day=texture(dayMap,uv).rgb;
 float glow=texture(nightMap,uv).r*max(0.,1.-light*1.7);
 float haze=texture(cloudMap,uv).a*.49*light;
 vec3 rgb=day*(.15+.82*light)*vec3(.87,.93,1.)+haze+
   glow*vec3(1.4,.92,.4)+edge*vec3(.267,.627,.922)+vec3(0.,.024,.078);
 float coverage=smoothstep(-1.,1.,distancePx);
 color=vec4(clamp(rgb,0.,1.)*coverage,coverage);
}`;

export async function gpuSurface(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: false,
  });
  if (!gl) throw Error("WebGL unavailable");
  const program = gl.createProgram()!;
  const textures: WebGLTexture[] = [];
  const dispose = () => {
    textures.forEach((t) => gl.deleteTexture(t));
    gl.deleteProgram(program);
  };
  try {
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program) || "Shader error");
    const images = await Promise.all(
      [
        "earth_atmos_2048.jpg",
        "earth_lights_2048.png",
        "earth_clouds_1024.png",
      ].map(async (file) => {
        const img = new Image();
        img.src = "/atlas/" + file;
        await img.decode();
        return img;
      }),
    );
    gl.useProgram(program);
    images.forEach((img, i) => {
      const tex = gl.createTexture()!;
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(
        gl.getUniformLocation(program, ["dayMap", "nightMap", "cloudMap"][i]),
        i,
      );
    });
    const size = gl.getUniformLocation(program, "size"),
      camera = gl.getUniformLocation(program, "camera");
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
      throw Error("Texture upload failed");
    return {
      dispose,
      draw(cam: Camera) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, canvas.width, canvas.height);
        gl.uniform3f(camera, cam.lon * rad, cam.lat * rad, cam.zoom);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

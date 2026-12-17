// SkSL adaptation of NaughtyDuk/liquidGL, WebGLBackend (MIT).
export const lensShader = `
uniform shader scene;
uniform float2 size, origin, bounds, texel, tilt;
uniform float radius, refraction, depth, widthRatio, frost, aberration, magnify;
uniform float4 tint;
uniform float time;

half4 sampleAt(float2 uv, float2 split) {
  half4 c = scene.eval(uv);
  if (aberration > 0.0) {
    c.r = scene.eval(uv - split).r;
    c.b = scene.eval(uv + split).b;
  }
  return c;
}

half4 main(float2 xy) {
  float2 b = size * 0.5;
  float2 p = xy - b;
  float2 q = abs(p) - b + radius;
  float2 m = max(q, float2(0));
  float d = length(m) + min(max(q.x,q.y),0.0) - radius;
  float edge = 1.0 - smoothstep(0.0, max(0.001,widthRatio*min(size.x,size.y)), -d);
  float2 dir = p / max(length(p),0.0001);
  if (min(m.x,m.y) > 0.0) {
    float w = smoothstep(0.0,max(radius*0.5,1.0),min(m.x,m.y));
    dir = normalize(mix(dir,sign(p)*normalize(m),w));
  }
  float strength = edge*refraction + pow(edge,10.0)*depth;
  // Original lens UV has upward Y, the captured texture has downward Y.
  float2 shift = dir*float2(1,-1)*strength*smoothstep(0.15,0.45,length(p)/size.y);
  float2 mapped = origin + b + p/magnify;
  float2 delta = (shift - tilt)*bounds;
  float2 uv = (mapped + delta)/bounds;
  float2 excess = max(-uv,uv-1.0);
  float blend = 1.0-smoothstep(0.0,0.01,max(excess.x,excess.y));
  float2 pos = mapped + delta*blend;
  float2 split = shift*bounds*aberration;
  half4 c = half4(0);
  if (frost > 0.0) {
    float seed = fract(sin(dot(xy,float2(12.9898,78.233)))*43758.5453)*6.283185;
    for (int i=0; i<16; i++) {
      float a = seed + float(i)*2.399963;
      float2 off = float2(cos(a),sin(a))*sqrt((float(i)+0.5)/16.0)*4.0*frost*texel;
      c += sampleAt(pos+off,split);
    }
    c *= 0.0625;
  } else {
    float2 dx = float2(texel.x,0), dy = float2(0,texel.y);
    c = (scene.eval(pos)+scene.eval(pos+dx)+scene.eval(pos-dx)
        +scene.eval(pos+dy)+scene.eval(pos-dy))*0.2;
    if (aberration > 0.0) {
      c.r = scene.eval(pos-split).r;
      c.b = scene.eval(pos+split).b;
    }
  }
  if (c.a < 0.1) c = scene.eval(mapped);
  c.rgb *= mix(float3(1),tint.rgb,tint.a);
  if (time >= 0.0) {
    float2 l1 = float2(sin(time*0.2),cos(time*0.3))*0.6+0.5;
    float2 l2 = float2(sin(-time*0.4+1.5),cos(time*0.25-0.5))*0.6+0.5;
    float2 v = float2(xy.x/size.x,1.0-xy.y/size.y);
    c.rgb += c.a*(0.1*(1.0-smoothstep(0.0,0.4,distance(v,l1)))
               +0.08*(1.0-smoothstep(0.0,0.5,distance(v,l2))));
  }
  return half4(min(c.rgb,half3(c.a)),c.a);
}
`;

import type { Params } from '../presets/types';
import type { Trail, Take } from './trails';

type Controls = Record<string, number>;
function defaults(kind: Trail, p: Params): Controls {
  return {
    Influence: 100,
    'Artwork Size': 100,
    ...(kind === 'trail'
      ? {
          'Delay (ms)': 35,
          Stiffness: p.stiffness,
          Damping: p.damping,
          Taper: p.falloff * 100,
          'Velocity Stretch': p.stretch * 100,
          Orient: 0,
        }
      : {
          'Interval (ms)': p.dropMs,
          'Lifetime (ms)': 830,
          'Fade (ms)': 240,
          Pop: 12,
          'Exit Rotation': 8,
          Rise: 12,
        }),
  };
}

// Each follower samples only the driver. Never evaluate the previous follower
// recursively, even when an artist reorders or duplicates layers.
export function expressions(
  kind: Trail,
  p: Params,
  rig = false
): Record<string, string> {
  const cursor = kind === 'trail';
  const settings = defaults(kind, p);
  const control = (name: string) =>
    rig
      ? `driver.effect("${name}")(1).value`
      : String(+settings[name].toFixed(4));
  const prefix = rig
    ? `var driver = effect("Arie Driver")(1);
var slot = Math.max(0, Math.round(effect("Arie Order")(1).value) - 1);
var count = Math.max(1, Math.round(driver.effect("Layers")(1).value));`
    : `var driver = thisComp.layer("Arie Path");
var slot = Math.max(0, index - driver.index - 1);
var count = ${cursor ? p.count : p.maxLive};`;
  const base = `${prefix}
var path = driver.transform.position;
var amount = clamp(${control('Influence')} / 100, 0, 1);`;
  const timing = cursor
    ? `var t = time - slot * Math.max(0, ${control('Delay (ms)')}) / 1000;`
    : `var first = path.numKeys ? path.key(1).time : driver.inPoint;
var end = path.numKeys > 1 ? path.key(path.numKeys).time : driver.outPoint;
var step = Math.max(0.001, ${control('Interval (ms)')} / 1000);
var period = count * step;
var initial = first + slot * step;
var born = initial + Math.max(0, Math.floor((Math.min(time, end) - initial) / period)) * period;
var age = time - born;
var life = Math.max(0.001, Math.min(period, ${control('Lifetime (ms)')} / 1000));
var fade = clamp(${control('Fade (ms)')} / 1000, 0.001, life);
var exit = clamp((age - life + fade) / fade, 0, 1);`;
  const head = base + '\n' + timing + '\n';
  const size = `var size = Math.max(0, ${control('Artwork Size')} / 100);`;
  const position = rig ? 'value - ARIE_ORIGIN' : '[0,0]';
  const move = `var offset = ${position};
value + (target + offset - value) * amount;`;
  if (cursor)
    return {
      Position:
        head +
        `var stiffness = clamp(${control('Stiffness')}, 1, 1000);
var damping = clamp(${control('Damping')}, 1, 80);
var target = path.valueAtTime(t - 0.6);
var v = [0,0];
for (var i = 1; i <= 36; i++) {
  var goal = path.valueAtTime(t - (36 - i) / 60);
  for (var j = 0; j < 2; j++) {
    v = v + ((goal - target) * stiffness - v * damping) / 120;
    target = target + v / 120;
  }
}
${move}`,
      Scale:
        head +
        `${size}
var taper = clamp(${control('Taper')} / 100, 0, 1);
var s = size * Math.max(0, 1 - taper * slot / count);
var stretch = Math.max(0, ${control('Velocity Stretch')} / 100);
var speed = Math.min(1.6, path.speedAtTime(t) / 1600);
var target = [value[0] * s * (1 + speed * stretch), value[1] * s];
value + (target - value) * amount;`,
      Rotation:
        head +
        `var v = path.velocityAtTime(t);
var angle = radiansToDegrees(Math.atan2(v[1], v[0]));
value + angle * amount * clamp(${rig ? control('Orient') : '100'} / 100, 0, 1);`,
    };
  return {
    Position:
      head +
      `var target = path.valueAtTime(born) - [0, ${control('Rise')} * exit * exit];
${move}`,
    Scale:
      head +
      `${size}
var u = clamp(age / Math.min(0.15, life / 2), 0, 1);
var pop = ${control('Pop')} / 100;
var s = size * (1 + pop * Math.sin(u * Math.PI) - 0.2 * exit * exit);
value * (1 + (s - 1) * amount);`,
    Rotation:
      head +
      `value + (slot % 2 ? -1 : 1) * ${control('Exit Rotation')} * exit * exit * amount;`,
    Opacity:
      head +
      `var appear = clamp(age / Math.min(0.075, life / 4), 0, 1);
var visibility = born <= end ? appear * (1 - exit) : 0;
value * (1 + (visibility - 1) * amount);`,
  };
}

type PathKey = [time: number, x: number, y: number];

// Retain pauses and direction changes. Compare against the position at the
// same time on a straight segment, not just the distance to its line.
function simplify(path: PathKey[], width: number, height: number) {
  const result = [path[0]];
  function segment(from: number, to: number) {
    const a = path[from],
      b = path[to];
    let worst = 0.75,
      split = -1;
    for (let i = from + 1; i < to; i++) {
      const key = path[i],
        k = (key[0] - a[0]) / (b[0] - a[0]);
      const error = Math.hypot(
        (key[1] - a[1] - (b[1] - a[1]) * k) * width,
        (key[2] - a[2] - (b[2] - a[2]) * k) * height
      );
      if (error > worst) {
        worst = error;
        split = i;
      }
    }
    if (split < 0) result.push(b);
    else {
      segment(from, split);
      segment(split, to);
    }
  }
  segment(0, path.length - 1);
  return result;
}

export function liveRig(
  kind: Trail,
  p: Params,
  take: Take,
  start = 0,
  end = Infinity
) {
  const { samples, width, height } = take;
  const last = Math.min(end, samples[samples.length - 1].t);
  if (last <= start)
    throw new Error('Include some pointer movement in your trim.');
  let i = 0;
  const steps = Math.max(1, Math.ceil((last - start) * 60 - 1e-8));
  const path = Array.from({ length: steps + 1 }, (_, frame): PathKey => {
    const t = frame === steps ? last : start + frame / 60;
    while (i + 1 < samples.length && samples[i + 1].t <= t) i++;
    const a = samples[i],
      b = samples[i + 1] ?? a;
    const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
    return [
      t - start,
      (a.x + (b.x - a.x) * k) / width,
      (a.y + (b.y - a.y) * k) / height,
    ];
  });
  const data = {
    name: kind === 'trail' ? 'Cursor Trail' : 'Badge Trail',
    copies: kind === 'trail' ? p.count : p.maxLive,
    controls: defaults(kind, p),
    expressions: expressions(kind, p, true),
    path: simplify(path, width, height),
    aspect: width / height,
  };
  return installer + '(' + JSON.stringify(data) + ');';
}

// ES3 for the host. Validate the entire selection before touching the comp.
const installer = String.raw`// Arie | Select artwork in a composition, then run this script.
(function (data) {
  var comp = app.project && app.project.activeItem;
  if (!(comp instanceof CompItem) || !comp.selectedLayers.length) {
    alert("Open a composition and select one or more 2D artwork layers.");
    return;
  }
  var layers=comp.selectedLayers;
  layers.sort(function(a,b){return a.index-b.index;});
  var names={Position:"Position", Scale:"Scale", Rotation:"Rotate Z", Opacity:"Opacity"};
  function prop(layer,key) {
    return layer.property("ADBE Transform Group").property("ADBE "+names[key]);
  }
  function validate(layer) {
    if (!(layer instanceof AVLayer || layer instanceof TextLayer || layer instanceof ShapeLayer) || !layer.hasVideo || layer.locked || layer.threeDLayer ||
        layer.parent || layer.nullLayer || layer.adjustmentLayer || layer.isTrackMatte ||
        layer.hasTrackMatte)
      return "Select unlocked, unparented 2D artwork without track mattes.";
    if (prop(layer,"Position").dimensionsSeparated) return "Combine Position dimensions first.";
    var effects=layer.property("ADBE Effect Parade");
    if (!effects || effects.property("Arie Driver") || effects.property("Arie Order"))
      return "Select artwork without existing Arie controls.";
    for (var key in data.expressions) {
      var target=prop(layer,key);
      if (!target.canSetExpression || target.expression) return key+" already has an expression or cannot be rigged.";
    }
    return "";
  }
  var i;
  for (i=0;i<layers.length;i++) {
    var reason=validate(layers[i]);
    if (reason) {alert(layers[i].name+": "+reason);return;}
  }
  function add(layer,type,name,value) {
    var e=layer.property("ADBE Effect Parade").addProperty("ADBE "+type+" Control");
    e.name=name;
    e.property(1).setValue(value);
  }
  app.beginUndoGroup("Apply Arie "+data.name);
  try {
    var start=comp.time;
    if (layers.length===1) {
      var source=layers[0];
      while (layers.length<data.copies) {
        var copy=source.duplicate();
        if (copy.hasAudio) copy.audioEnabled=false;
        copy.moveAfter(layers[layers.length-1]);
        layers.push(copy);
      }
    }
    var driver=comp.layers.addNull(comp.duration);
    driver.name="Arie "+data.name;
    driver.startTime=0;
    driver.inPoint=0;
    driver.outPoint=comp.duration;
    var w=Math.min(comp.width,comp.height*data.aspect),h=w/data.aspect;
    var times=[],points=[];
    for(i=0;i<data.path.length;i++){
      var row=data.path[i];
      times.push(start+row[0]);
      points.push([comp.width/2+(row[1]-0.5)*w,comp.height/2+(row[2]-0.5)*h]);
    }
    var position=prop(driver,"Position");
    position.setValuesAtTimes(times,points);
    var tangent=position.keyInSpatialTangent(1).length===3 ? [0,0,0] : [0,0];
    for(i=1;i<=position.numKeys;i++){
      position.setSpatialAutoBezierAtKey(i,false);
      position.setSpatialTangentsAtKey(i,tangent,tangent);
      position.setInterpolationTypeAtKey(i,KeyframeInterpolationType.LINEAR,KeyframeInterpolationType.LINEAR);
    }
    for(var name in data.controls) add(driver,"Slider",name,data.controls[name]);
    add(driver,"Slider","Layers",layers.length);
    for(i=0;i<layers.length;i++){
      var layer=layers[i];
      add(layer,"Layer","Arie Driver",driver.index);
      add(layer,"Slider","Arie Order",i+1);
      var origin = prop(layer,"Position").valueAtTime(start,true);
      var anchor="["+origin[0]+","+origin[1]+"]";
      for(var key in data.expressions){
        var target=prop(layer,key);
        target.expression=data.expressions[key].replace("ARIE_ORIGIN",anchor);
        target.valueAtTime(start,false);
        if(target.expressionError)throw new Error(key+": "+target.expressionError);
      }
      layer.selected=false;
    }
    driver.selected=true;
  } catch (err) {
    alert("Arie failed at line "+err.line+": "+err.toString()+". Undo once to revert this rig.");
  } finally {
    app.endUndoGroup();
  }
})`;

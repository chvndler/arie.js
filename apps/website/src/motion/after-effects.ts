import type { Item, Take } from './trails';

export function afterEffects(take: Take, frames: Item[][], fps: number) {
  const tracks = new Map<
    number,
    { item: Item; start: number; keys: number[][]; letters: string[] }
  >();
  const count = Math.ceil((frames.length * fps) / 60);
  for (let i = 0; i < count; i++) {
    for (const item of frames[Math.floor((i * 60) / fps)]) {
      let track = tracks.get(item.id);
      if (!track) {
        track = { item, start: i, keys: [], letters: [] };
        tracks.set(item.id, track);
      }
      track.keys.push([
        item.x,
        item.y,
        item.sx * 100,
        item.sy * 100,
        item.rotation,
        item.opacity * 100,
      ]);
      if (item.display !== item.text)
        track.letters[i - track.start] = item.display!;
    }
  }
  if (![...tracks.values()].some(track => track.keys.some(key => key[5] > 0)))
    throw new Error(
      'No artwork in this range. Extend the trim to include the trail.'
    );
  const data = {
    width: take.width,
    height: take.height,
    fps,
    count,
    tracks: [...tracks.values()],
  };
  const json = JSON.stringify(data, (_, v) =>
    typeof v === 'number' ? Math.round(v * 10000) / 10000 : v
  ).replace(
    /[^\x20-\x7e]/g,
    c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')
  );
  return script + '(' + json + ');';
}

// ExtendScript uses ES3. Keep the payload separate from executable source.
const script = String.raw`// Arie | File > Scripts > Run Script File
(function (data) {
  app.beginUndoGroup("Import Arie trail");
  try {
    if (!app.project) app.newProject();
    var active = app.project.activeItem;
    var duration = data.count / data.fps;
    var title = data.tracks[0].item.text ? "Badge Trail" : "Cursor Trail";
    var comp = app.project.items.addComp("Arie - " + title, 1920, 1080, 1, duration, data.fps);
    var fit = Math.min(comp.width / data.width, comp.height / data.height);
    var root = comp.layers.addNull(duration);
    root.name = "Arie Controls";
    function transform(layer, name) {
      return layer.property("ADBE Transform Group").property("ADBE " + name);
    }
    transform(root,"Anchor Point").setValue([data.width/2,data.height/2]);
    transform(root,"Position").setValue([comp.width/2,comp.height/2]);
    transform(root,"Scale").setValue([fit*100,fit*100]);
    var size = root.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
    size.name = "Artwork Size";
    size.property(1).setValue(100);
    function attach(layer, parent, start, end) {
      layer.setParentWithJump(parent);
      layer.inPoint = start;
      layer.outPoint = end;
      transform(layer,"Anchor Point").setValue([0,0]);
      transform(layer,"Position").setValue([0,0]);
    }
    function animate(layer, name, times, values) {
      var prop = transform(layer,name);
      if (times.length === 1) prop.setValue(values[0]);
      else prop.setValuesAtTimes(times,values);
    }
    function build(track,index) {
      var item = track.item;
      var start = track.start/data.fps, end = (track.start + track.keys.length)/data.fps;
      var layer = comp.layers.addShape();
      layer.name = item.text ? "Badge " + (index+1) : "Dot " + (index+1);
      attach(layer,root,start,end);
      var contents = layer.property("ADBE Root Vectors Group");
      if (item.text) {
        var rect = contents.addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([item.width,item.height]);
        rect.property("ADBE Vector Rect Roundness").setValue(item.radius);
      } else {
        var ellipse = contents.addProperty("ADBE Vector Shape - Ellipse");
        ellipse.property("ADBE Vector Ellipse Size").setValue([item.width,item.height]);
      }
      var paint = item.outlined ? "Stroke" : "Fill";
      var graphic = contents.addProperty("ADBE Vector Graphic - " + paint);
      var color = graphic.property("ADBE Vector " + paint + " Color");
      color.setValue(color.value.length === 4 ? item.color.concat([1]) : item.color);
      if (item.outlined) graphic.property("ADBE Vector Stroke Width").setValue(1);
      var times=[], positions=[], scales=[], rotations=[], opacity=[];
      for (var j=0; j<track.keys.length; j++) {
        var key=track.keys[j];
        times.push((track.start+j)/data.fps);
        positions.push([key[0],key[1]]);
        scales.push([key[2],key[3]]);
        rotations.push(key[4]);
        opacity.push(key[5]);
      }
      animate(layer,"Position",times,positions);
      animate(layer,"Scale",times,scales);
      transform(layer,"Scale").expression = 'value * (parent.effect("Artwork Size")(1) / 100)';
      if (item.text || index===0) animate(layer,"Rotate Z",times,rotations);
      if (item.text) {
        animate(layer,"Opacity",times,opacity);
        var label = comp.layers.addText(item.text);
        attach(label,layer,start,end);
        var source = label.property("ADBE Text Properties").property("ADBE Text Document");
        var doc = source.value;
        doc.resetCharStyle();
        if (app.fonts && app.fonts.getFontsByPostScriptName("PaperMono-Regular").length) {
          doc.font = "PaperMono-Regular";
        }
        doc.fontSize = 11;
        doc.applyFill = true;
        doc.applyStroke = false;
        doc.fillColor = item.outlined ? item.color : [0,0,0];
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        source.setValue(doc);
        if (track.letters.length) {
          var words=[];
          for (var n=0;n<track.letters.length;n++) words.push('"' + (track.letters[n] || item.text).replace(/[^A-Z0-9#*\/]/g, "") + '"');
          source.expression = 'var a=[' + words.join(',') + ']; var i=Math.round((time-inPoint)*' + data.fps + '); i>=0 && i<a.length ? a[i] : value';
        }
        transform(label,"Anchor Point").expression = 'var r=sourceRectAtTime(time,false); [r.left+r.width/2,r.top+r.height/2]';
        transform(label,"Opacity").expression = "parent.transform.opacity";
      }
    }
    for (var i=0;i<data.tracks.length;i++) build(data.tracks[i],i);
    root.moveToBeginning();
    if (active instanceof CompItem && active.time < active.duration) {
      var precomp = active.layers.add(comp);
      precomp.startTime = active.time;
      var scale = 100*Math.min(active.width/comp.width,active.height/comp.height);
      transform(precomp,"Scale").setValue([scale,scale]);
    }
    comp.openInViewer();
  } catch (error) {
    alert("Arie import failed at line " + error.line + ": " + error.toString() + ". Undo to remove any partial import.");
  } finally {
    app.endUndoGroup();
  }
})`;

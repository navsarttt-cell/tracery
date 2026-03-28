function runTracker(jsonString) {
  try {
    var settings = JSON.parse(jsonString);
    var comp = app.project.activeItem;
    if (!comp || !(comp instanceof CompItem)) {
      return "No active composition found. Open a comp first.";
    }
    app.beginUndoGroup("Tracery Track");
    var fps        = comp.frameRate;
    var startFrame = settings.workAreaOnly ? Math.round(comp.workAreaStart * fps) : 0;
    var endFrame   = settings.workAreaOnly
                      ? Math.round((comp.workAreaStart + comp.workAreaDuration) * fps)
                      : Math.round(comp.duration * fps);
    var tc = hexToRGB(settings.targetColor);
    var frameData = [];
    for (var f = startFrame; f < endFrame; f++) {
      var time    = f / fps;
      var regions = findColorRegions(comp, time, tc, settings);
      frameData.push({ frame: f, time: time, regions: regions });
    }
    if (frameData.length === 0 || frameData[0].regions.length === 0) {
      app.endUndoGroup();
      return "No matching color regions found. Try adjusting threshold.";
    }
    var maxR = 0;
    for (var i = 0; i < frameData.length; i++) {
      if (frameData[i].regions.length > maxR) maxR = frameData[i].regions.length;
    }
    maxR = Math.min(maxR, settings.maxTargets);
    var overlayLayers = [];
    for (var r = 0; r < maxR; r++) {
      var ol = createOverlayLayer(comp, r, settings);
      overlayLayers.push(ol);
    }
    for (var f = 0; f < frameData.length; f++) {
      var fd = frameData[f];
      for (var r = 0; r < maxR; r++) {
        if (r < fd.regions.length) {
          var reg = fd.regions[r];
          writeRegionKeyframe(overlayLayers[r], fd.time, reg, settings, comp);
        }
      }
    }
    app.endUndoGroup();
    return "Done! Tracked " + maxR + " region(s) across " + frameData.length + " frames.";
  } catch(e) {
    return "Error: " + e.toString();
  }
}

function findColorRegions(comp, time, targetRGB, settings) {
  var w = comp.width;
  var h = comp.height;
  var thresh = settings.threshold / 100.0;
  var regions = [];
  var step = 4 + settings.blur;
  var matched = [];
  for (var x = 0; x < w; x += step) {
    for (var y = 0; y < h; y += step) {
      var px = comp.sampleImage([x, y], [0.5, 0.5], true, time);
      if (colorDistance(px, targetRGB) < thresh) {
        matched.push([x, y]);
      }
    }
  }
  if (matched.length === 0) return regions;
  var clusters = clusterPoints(matched, step * 3, settings.maxTargets);
  for (var c = 0; c < clusters.length; c++) {
    var cluster = clusters[c];
    var xs = [], ys = [];
    for (var p = 0; p < cluster.length; p++) {
      xs.push(cluster[p][0]);
      ys.push(cluster[p][1]);
    }
    var x1 = Math.min.apply(null, xs);
    var y1 = Math.min.apply(null, ys);
    var x2 = Math.max.apply(null, xs);
    var y2 = Math.max.apply(null, ys);
    regions.push({
      cx: (x1 + x2) / 2,
      cy: (y1 + y2) / 2,
      x1: x1, y1: y1, x2: x2, y2: y2,
      w:  x2 - x1 + step,
      h:  y2 - y1 + step
    });
  }
  return regions;
}

function clusterPoints(points, radius, maxClusters) {
  var clusters = [];
  var used = [];
  for (var i = 0; i < points.length; i++) used.push(false);
  for (var i = 0; i < points.length; i++) {
    if (used[i]) continue;
    if (clusters.length >= maxClusters) break;
    var cluster = [points[i]];
    used[i] = true;
    for (var j = i + 1; j < points.length; j++) {
      if (used[j]) continue;
      var dx = points[i][0] - points[j][0];
      var dy = points[i][1] - points[j][1];
      if (Math.sqrt(dx*dx + dy*dy) < radius) {
        cluster.push(points[j]);
        used[j] = true;
      }
    }
    clusters.push(cluster);
  }
  return clusters;
}

function createOverlayLayer(comp, index, settings) {
  var layer = comp.layers.addShape();
  layer.name = "Tracery_Region_" + (index + 1);
  layer.label = 3;
  layer.shy = true;
  var contents = layer.property("Contents");
  if (settings.showBBox) {
    var rectGroup = contents.addProperty("ADBE Vector Group");
    rectGroup.name = "BBox";
    var rectShape = rectGroup.property("Contents").addProperty("ADBE Vector Shape - Rect");
    var stroke = rectGroup.property("Contents").addProperty("ADBE Vector Graphic - Stroke");
    var sc = hexToRGB255(settings.bboxColor);
    stroke.property("Color").setValue([sc[0]/255, sc[1]/255, sc[2]/255, 1]);
    stroke.property("Stroke Width").setValue(settings.borderWidth);
    if (settings.fillOpacity > 0) {
      var fill = rectGroup.property("Contents").addProperty("ADBE Vector Graphic - Fill");
      fill.property("Color").setValue([sc[0]/255, sc[1]/255, sc[2]/255, 1]);
      fill.property("Opacity").setValue(settings.fillOpacity);
    }
  }
  if (settings.markerType !== "none") {
    addMarker(contents, settings);
  }
  return layer;
}

function writeRegionKeyframe(layer, time, region, settings, comp) {
  layer.property("Transform").property("Position").setValueAtTime(
    time, [region.cx, region.cy]
  );
  if (settings.showBBox) {
    try {
      var rectGroup = layer.property("Contents").property("BBox");
      var rectShape = rectGroup.property("Contents").property("Rectangle Path 1");
      rectShape.property("Size").setValueAtTime(time, [region.w, region.h]);
    } catch(e) {}
  }
}

function addMarker(contents, settings) {
  var mc = hexToRGB255(settings.markerColor);
  var s  = settings.markerSize;
  var mGroup = contents.addProperty("ADBE Vector Group");
  mGroup.name = "Marker";
  if (settings.markerType === "dot") {
    var ellipse = mGroup.property("Contents").addProperty("ADBE Vector Shape - Ellipse");
    ellipse.property("Size").setValue([s, s]);
    var fill = mGroup.property("Contents").addProperty("ADBE Vector Graphic - Fill");
    fill.property("Color").setValue([mc[0]/255, mc[1]/255, mc[2]/255, 1]);
  } else {
    var bar1 = mGroup.property("Contents").addProperty("ADBE Vector Shape - Rect");
    bar1.property("Size").setValue(settings.markerType === "plus" ? [2, s] : [s, 2]);
    var bar2 = mGroup.property("Contents").addProperty("ADBE Vector Shape - Rect");
    bar2.property("Size").setValue(settings.markerType === "plus" ? [s, 2] : [2, s]);
    var fill = mGroup.property("Contents").addProperty("ADBE Vector Graphic - Fill");
    fill.property("Color").setValue([mc[0]/255, mc[1]/255, mc[2]/255, 1]);
  }
}

function clearOverlays() {
  var comp = app.project.activeItem;
  if (!comp || !(comp instanceof CompItem)) return "No active comp.";
  app.beginUndoGroup("Tracery Clear");
  var removed = 0;
  for (var i = comp.layers.length; i >= 1; i--) {
    if (comp.layers[i].name.indexOf("Tracery_") === 0) {
      comp.layers[i].remove();
      removed++;
    }
  }
  app.endUndoGroup();
  return "Removed " + removed + " Tracery layer(s).";
}

function hexToRGB(hex) {
  var r = parseInt(hex.slice(1,3), 16) / 255;
  var g = parseInt(hex.slice(3,5), 16) / 255;
  var b = parseInt(hex.slice(5,7), 16) / 255;
  return [r, g, b];
}

function hexToRGB255(hex) {
  return [
    parseInt(hex.slice(1,3), 16),
    parseInt(hex.slice(3,5), 16),
    parseInt(hex.slice(5,7), 16)
  ];
}

function colorDistance(px, target) {
  var dr = px[0] - target[0];
  var dg = px[1] - target[1];
  var db = px[2] - target[2];
  return Math.sqrt(dr*dr + dg*dg + db*db) / 1.732;
}
```

7. Press **Ctrl+V** then **Ctrl+S**

---

Then go back to PowerShell and run just this one command:
```
Copy-Item -Path "$env:APPDATA\Adobe\CEP\extensions\com.tracery.plugin\jsx\hostscript.jsx" -Destination "C:\Program Files\Common Files\Adobe\CEP\extensions\com.tracery.plugin\jsx\" -Force
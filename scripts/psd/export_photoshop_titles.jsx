#target photoshop
#include "photoshop-title-plan.jsxinc"

// Native Photoshop rendering for export_photoshop_titles.py. Run that entry point
// to preserve backdrop-dependent glows when exporting the complete catalog.
(function (settings) {
    var originalDialogs = app.displayDialogs;
    var originalDocument = app.documents.length ? app.activeDocument : null;
    var sourceRoot = settings.downloads ? Folder(settings.downloads) : File($.fileName).parent.parent.parent.parent;
    var output = settings.destination ? Folder(settings.destination) : Folder(File($.fileName).parent.parent.parent.fsName + '/Photoshop无字切图');
    var complete = 0, skipped = 0, details = [];
    var options = new PNGSaveOptions();
    options.compression = 6;
    options.interlaced = false;

    function makeFolder(folder) {
        if (folder.exists) return;
        if (!folder.parent.exists) makeFolder(folder.parent);
        if (!folder.create()) throw new Error('无法创建目录 ' + folder.fsName);
    }

    function matches(id) {
        if (!settings.ids) return true;
        for (var i = 0; i < settings.ids.length; i++) if (settings.ids[i] === id) return true;
        return false;
    }

    function targetFor(item) { return File(output.fsName + '/' + item.file); }

    function pixelRect(rect) {
        return [UnitValue(rect[0], 'px'), UnitValue(rect[1], 'px'), UnitValue(rect[2], 'px'), UnitValue(rect[3], 'px')];
    }

    function savePlate(doc, item, suffix) {
        var copy = doc.duplicate('Plate-' + item.id + '-' + suffix, true);
        try {
            copy.crop(pixelRect(item.rect));
            copy.saveAs(File(output.fsName + '/' + item.id + '-' + suffix + '.png'), options, true, Extension.LOWERCASE);
        } finally {
            copy.close(SaveOptions.DONOTSAVECHANGES);
            app.activeDocument = doc;
        }
    }

    function selectLayer(id) {
        var ref = new ActionReference(), select = new ActionDescriptor();
        ref.putIdentifier(charIDToTypeID('Lyr '), id);
        select.putReference(charIDToTypeID('null'), ref);
        select.putBoolean(charIDToTypeID('MkVs'), false);
        executeAction(charIDToTypeID('slct'), select, DialogModes.NO);
    }

    // Photoshop evaluates non-normal blending against the original sheet pixels.
    // A second exposure on white separates additive light from an opaque dark fill.
    function renderMattes(doc, item, matte) {
        visibility(matte.backdrop, true);
        savePlate(doc, item, 'observed');
        visibility(item.groups, false);
        savePlate(doc, item, 'base');
        visibility(item.show, true);
        visibility(item.hide, false);
        visibility(matte.backdrop, false);
        var container = doc;
        if (matte.parent) {
            selectLayer(matte.parent);
            container = doc.activeLayer;
        }
        var bottom = container.layers[container.layers.length - 1];
        var white = container.artLayers.add();
        var beforeBackground = bottom.typename === 'ArtLayer' && bottom.isBackgroundLayer;
        white.move(bottom, beforeBackground ? ElementPlacement.PLACEBEFORE : ElementPlacement.PLACEAFTER);
        doc.activeLayer = white;
        var r = pixelRect(item.rect), color = new SolidColor();
        color.rgb.hexValue = 'FFFFFF';
        doc.selection.select([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]);
        doc.selection.fill(color, ColorBlendMode.NORMAL, 100, false);
        doc.selection.deselect();
        savePlate(doc, item, 'white');
    }

    function validPng(file, rect) {
        if (!file.exists || file.length < 45) return false;
        file.encoding = 'BINARY';
        if (!file.open('r')) return false;
        var h;
        try { h = file.read(26); } finally { file.close(); }
        function u32(p) {
            return ((h.charCodeAt(p) * 256 + h.charCodeAt(p + 1)) * 256 + h.charCodeAt(p + 2)) * 256 + h.charCodeAt(p + 3);
        }
        return h.length === 26 && h.substr(0, 8) === '\x89PNG\r\n\x1a\n' && h.substr(12, 4) === 'IHDR' &&
            u32(16) === rect[2] - rect[0] && u32(20) === rect[3] - rect[1];
    }

    function visibility(ids, enabled) {
        if (!ids.length) return;
        var layers = new ActionList();
        for (var i = 0; i < ids.length; i++) {
            var ref = new ActionReference();
            ref.putIdentifier(charIDToTypeID('Lyr '), ids[i]);
            layers.putReference(ref);
        }
        var request = new ActionDescriptor();
        request.putList(charIDToTypeID('null'), layers);
        executeAction(charIDToTypeID(enabled ? 'Shw ' : 'Hd  '), request, DialogModes.NO);
    }

    function captureVisibility(item, initial) {
        var ids = item.outside.concat(item.show, item.hide);
        var seen = {}, on = [], off = [];
        var visible = stringIDToTypeID('visible');
        for (var i = 0; i < ids.length; i++) {
            var id = ids[i];
            if (seen[id]) continue;
            seen[id] = true;
            if (initial[id] === undefined) {
                var ref = new ActionReference();
                ref.putProperty(charIDToTypeID('Prpr'), visible);
                ref.putIdentifier(charIDToTypeID('Lyr '), id);
                initial[id] = executeActionGet(ref).getBoolean(visible);
            }
            (initial[id] ? on : off).push(id);
        }
        return {on: on, off: off};
    }

    // When the source is open, read the saved PSD via a separate working copy.
    function openWorkingDocument(file) {
        var copy = null;
        for (var i = 0; i < app.documents.length; i++) {
            var openDoc = app.documents[i], path;
            try { path = openDoc.fullName.fsName; } catch (_) { continue; }
            if (path === file.fsName) {
                copy = File(Folder.temp.fsName + '/PSD-cutout-' + new Date().getTime() + '.psd');
                if (copy.exists) throw new Error('临时文件名已占用');
                if (!file.copy(copy.fsName)) {
                    if (copy.exists) copy.remove();
                    throw new Error('无法创建 PSD 工作副本');
                }
                break;
            }
        }
        try {
            var doc = app.open(copy || file);
            if (!doc) throw new Error('Photoshop 未能打开 ' + file.fsName);
            return {document: doc, copy: copy};
        } catch (error) {
            if (copy && copy.exists) copy.remove();
            throw error;
        }
    }

    function cut(doc, item, target, initialVisibility) {
        // Some Photoshop installations exclude visibility changes from History.
        // Shared panels and nested scene groups must start from their original state.
        var original = settings.groupFile ? null : captureVisibility(item, initialVisibility);
        var tmp = File(target.parent.fsName + '/.ps-cut-' + item.id + '-' + new Date().getTime() + '.png');
        var flattened = null;
        try {
            visibility(item.outside, false);
            visibility(item.show, true);
            visibility(item.hide, false);
            if (settings.mattes) {
                renderMattes(doc, item, settings.mattes);
                return;
            }
            // Bake canvas-aligned gradients and layer effects at the source dimensions.
            // The empty layer also permits Merge Visible for one-layer styles.
            var canvas = doc;
            if (settings.groupFile) {
                doc.artLayers.add();
                doc.mergeVisibleLayers();
            } else {
                // Only the visible pixels need to be cropped. Keep the original sheet
                // and all its unrelated hidden layers out of the crop history.
                flattened = doc.duplicate('Title-cutout-' + item.id, true);
                canvas = flattened;
            }
            var r = item.rect;
            canvas.crop(pixelRect(r));
            makeFolder(target.parent);
            canvas.saveAs(tmp, options, true, Extension.LOWERCASE);
            if (!validPng(tmp, r)) throw new Error('PNG 像素尺寸或文件签名无效');
            if (target.exists) throw new Error('目标位置存在其他文件 ' + target.fsName);
            if (!tmp.rename(target.name)) throw new Error('无法发布 PNG ' + target.fsName);
        } finally {
            // File.rename may change the File object's own path.
            if (tmp.fsName !== target.fsName && tmp.exists) tmp.remove();
            if (flattened) flattened.close(SaveOptions.DONOTSAVECHANGES);
            if (original) {
                visibility(original.on, true);
                visibility(original.off, false);
            }
        }
    }

    function processSource(batch) {
        var jobs = [];
        for (var j = 0; j < batch.items.length; j++) {
            var item = batch.items[j];
            if (!matches(item.id)) continue;
            if (validPng(targetFor(item), item.rect)) skipped++;
            else jobs.push(item);
        }
        if (!jobs.length) return;
        var working = null;
        var initialVisibility = {};
        try {
            var file = File(sourceRoot.fsName + '/' + batch.source);
            if (!file.exists) throw new Error('找不到源 PSD ' + file.fsName);
            working = openWorkingDocument(file);
            for (var k = 0; k < jobs.length; k++) {
                try { cut(working.document, jobs[k], targetFor(jobs[k]), initialVisibility); complete++; }
                catch (error) {
                    if (/暂存盘|scratch disk/i.test(error.message)) throw error;
                    details.push(jobs[k].id + '  ' + error.message);
                }
            }
        } finally {
            if (working) {
                working.document.close(SaveOptions.DONOTSAVECHANGES);
                if (working.copy) working.copy.remove();
            }
        }
    }

    try {
        app.displayDialogs = DialogModes.NO;
        // Check native scratch availability before trying to load a large sheet.
        if (!settings.groupFile) {
            var check = app.documents.add(UnitValue(8, 'px'), UnitValue(8, 'px'), 72, 'PSD-cutout-check', NewDocumentMode.RGB, DocumentFill.TRANSPARENT);
            check.close(SaveOptions.DONOTSAVECHANGES);
        }
        for (var i = 0; i < titleCutoutSources.length; i++) {
            try { processSource(titleCutoutSources[i]); }
            catch (sourceError) {
                if (/暂存盘|scratch disk/i.test(sourceError.message)) throw sourceError;
                details.push(titleCutoutSources[i].source + '  ' + sourceError.message);
            }
        }
    } catch (error) {
        details.push(error.message);
    } finally {
        if (originalDocument) app.activeDocument = originalDocument;
        app.displayDialogs = originalDialogs;
    }
    var msg = 'Photoshop ' + app.version + '  新导出 ' + complete + ' 张，已有 ' + skipped + ' 张。';
    if (details.length) msg += '\n' + details.join('\n');
    if (!settings.quiet) alert(msg);
    return msg;
}(typeof titleCutoutSettings === 'undefined' ? {} : titleCutoutSettings))

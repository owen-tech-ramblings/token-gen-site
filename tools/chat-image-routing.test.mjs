import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const chatJs = readFileSync(new URL("../chat.js", import.meta.url), "utf8");

test("Auto delegates image intent to the server while explicit Image uses the native editor", () => {
  assert.match(chatJs, /routing: \{ mode: "auto", tool_options:/);
  assert.match(chatJs, /const image = mode === "image"/);
  assert.doesNotMatch(chatJs, /IMAGE_(?:EDIT_)?INTENT_PATTERN/);
});

test("Iterate selects variation defaults before submitting another edit", () => {
  assert.match(
    chatJs,
    /function applyImageIterationDefaults\(\)\s*{[\s\S]*?imageSourceMode\.value\s*=\s*"edit";[\s\S]*?imageEditPreservation\.value\s*=\s*"flexible";[\s\S]*?imageEditStrength\.value\s*=\s*"0\.58";[\s\S]*?syncImageEditStrengthValue\(\);[\s\S]*?}/,
    "Iteration must request a visibly different edit instead of retaining Precise / 0.20 defaults",
  );

  const iterateHandler = chatJs.slice(
    chatJs.indexOf('const button = event.target.closest("[data-image-iterate]")'),
    chatJs.indexOf("els.imageSourcePreview.addEventListener", chatJs.indexOf('const button = event.target.closest("[data-image-iterate]")')),
  );
  assert.match(iterateHandler, /applyImageIterationDefaults\(\)/);
  assert.match(iterateHandler, /Create a distinct variation of this image/);
});

test("comparison keeps every ordered attachment while edits use only the explicit target", () => {
  assert.match(chatJs, /from "\.\/chat-multimodal-options\.mjs"/, "chat must use the shared ordered image helpers");
  assert.match(chatJs, /visionContentParts\(resolvedImages\)/, "comparison payloads must include labelled images in composer order");
  assert.match(chatJs, /const source = sourceVisionImages\.find\(\(image\) => image\.editTarget\)/, "image edits must choose the explicit target");
  assert.match(chatJs, /sendImageMessage\(content, source \? \[source\] : \[\]\)/, "image edits must retain only the selected source attachment");
  assert.doesNotMatch(chatJs, /const source = sourceVisionImages\[0\]/, "image edits must not silently use the first attachment");
});

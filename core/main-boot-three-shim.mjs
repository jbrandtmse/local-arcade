// Story 2.3 QA boot tier: the "three" seam main.ts sees under
// core/main-boot-qa.test.ts's module.registerHooks. Real three for every-
// thing headless-safe (the math/geometry/objects tier the real-three tests
// already trust); WebGLRenderer (the one DOM-coupled constructor boot
// touches) becomes a recording stub, and PointLight construction is
// recorded so the boot test can observe the shipped rig graph's lights.
// Story 2.4 adds the PerspectiveCamera record: the Settings rows feed the
// camera at CONSTRUCTION (fov) and at commit (fov + projection) — the boot
// test reads the live camera's own scalar off the recorded instance.
// Story 2.5 grows the recording domElement: an attrs map + setAttribute
// recorder (the canvas entry label — role="img" + aria-label — must be
// readable at the boot tier; without the recorder boot THROWS on
// main.ts's label line, arcadeDebug stays undefined, and every downstream
// boot leg reddens out of context) and a tag so the body-append record can
// tell the canvas from the page. FakeUiElement's own webgl2 getContext
// seam lives in the test file (the probe gate's answer is test state).
// Story 2.5 also grows the fail-after-append seam: with
// globalThis.__threeShimThrow === "after-append", the FIRST PointLight
// construction (the room builds its lights only AFTER main.ts has appended
// the renderer canvas) throws — driving the boot catch's page-handoff leg
// with an already-appended canvas, the exact fault shape 1.9's every-path
// law names. The seam answers "at-construction" too: the WebGLRenderer
// constructor itself throws (the boot gate's usual thrower — renderer
// construction), driving the catch's NO-canvas-appended shape: the
// bootCanvas receipt stays null and the catch's guard must never call
// removeCanvas with it.
// Story 3.7 grows the stub for the two new boot-tier witnesses: the
// domElement gains a focus() recorder (DW-65 — the entry control's click
// lands focus on the canvas, observed at the boot tier), and the renderer
// stub mirrors three 0.187's outputColorSpace default "srgb" so the
// arcadeDebug posture row (DW-44: tone curve / exposure / colour space /
// max anisotropy) reads the shipped posture instead of undefined fields.
// Reached ONLY via the hook (parentURL guard below) from that one test
// file; every other suite boots in its own process and sees real three.
export * from "three";
import { PerspectiveCamera as RealPerspectiveCamera, PointLight as RealPointLight } from "three";

export const pointLightsBuilt = [];
export const camerasBuilt = [];

export class PerspectiveCamera extends RealPerspectiveCamera {
  // The CONSTRUCTION-time fov, frozen before any boot-time applyRows can
  // overwrite it — the eager-order pin must see the constructor argument,
  // not the live scalar (2.4 review: a hardcoded 60 in main.ts must read
  // red here even though applyRows re-applies the row moments later).
  ctorFov = this.fov;
  constructor(...args) {
    super(...args);
    camerasBuilt.push(this);
  }
}

export class PointLight extends RealPointLight {
  constructor(color, intensity, distance) {
    super(color, intensity, distance);
    // 2.5 fail-after-append seam: the room's lights build only after main.ts
    // has appended the renderer canvas, so the FIRST throw lands on the boot
    // catch with a canvas already in the body (the "boot throw after append"
    // matrix row). Off by default; the boot test arms it for its own import.
    if (globalThis.__threeShimThrow === "after-append") {
      throw new Error("three-shim: injected post-append boot fault");
    }
    pointLightsBuilt.push(this);
  }
}

export class WebGLRenderer {
  constructor() {
    // 2.5 QA fail-at-construction seam: renderer construction is the boot
    // gate's USUAL thrower (1.9's wording) — throwing HERE drives the catch
    // with bootCanvas never receipted (the before-append shape).
    if (globalThis.__threeShimThrow === "at-construction") {
      throw new Error("three-shim: injected construction-time boot fault");
    }
    this.domElement = {
      tag: "canvas", // 2.5: the body-append record reads the canvas by tag (page-vs-canvas order)
      width: 0,
      height: 0,
      style: {},
      attrs: new Map(), // 2.5 (AC2): attribute recorder — boot sets role/aria-label HERE
      setAttribute(name, value) {
        this.attrs.set(name, value);
      },
      addEventListener() {},
      requestPointerLock() {},
      // 3.7 (DW-65): the site page's Enter closes the page and FOCUSES the
      // canvas (the canvas is tabindex="-1": tab-inert, programmatically
      // focusable). The boot tier must see the landing, not just the call
      // substring — the recorder counts per element.
      focusCalls: 0,
      focus() {
        this.focusCalls += 1;
      },
    };
    this.capabilities = { getMaxAnisotropy: () => 1 };
    this.toneMapping = 0;
    this.toneMappingExposure = 1;
    // 3.7 (DW-44 posture row): arcadeDebug reads the renderer's own
    // posture. three 0.187's WebGLRenderer defaults outputColorSpace to
    // SRGBColorSpace ("srgb") and main.ts never assigns it — the stub
    // mirrors the default so the row reads the shipped value at the boot
    // tier (an absent field would read undefined and the row lie).
    // toneMapping starts 0 (three's NoToneMapping default) exactly like
    // the real renderer; main.ts's ACES assignment overwrites it before
    // the row is taken, which is what the posture pin witnesses.
    this.outputColorSpace = "srgb";
  }
  setClearColor() {}
  setSize() {}
  setPixelRatio() {}
  render() {}
}

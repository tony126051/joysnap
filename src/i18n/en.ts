import type { TranslationResources } from './zh-TW'

const en: TranslationResources = {
  common: {
    appName: 'JoySnap',
    tagline: 'Avatar photo editor',
    close: 'Close',
    cancel: 'Cancel',
    backHome: 'Back to home',
    import: 'Import',
    export: 'Export',
    undo: 'Undo',
    redo: 'Redo',
    reset: 'Reset',
    loading: 'Working…'
  },
  ipc: {
    checking: 'Checking…',
    ok: 'IPC connected',
    error: 'IPC unavailable'
  },
  theme: {
    toDark: 'Switch to dark mode',
    toLight: 'Switch to light mode'
  },
  language: {
    switchTo: 'Switch language',
    zhTW: '繁體中文',
    en: 'English'
  },
  home: {
    title: 'Take a great profile photo',
    subtitle:
      'Capture or import a photo, then remove the background, swap it, and fine-tune it in one place.',
    camera: 'Use camera',
    cameraHint: 'Countdown, mirrored preview, safe-area guides',
    import: 'Import photo',
    importHint: 'JPG, PNG, WebP, HEIC and RAW supported',
    pickFile: 'Or choose a file…',
    fileInputLabel: 'Import a photo from file',
    privacy: 'Everything is processed on your computer. Nothing is uploaded.'
  },
  camera: {
    title: 'Camera',
    subtitle: 'Center yourself in the safe area and keep the lighting even.',
    starting: 'Starting camera…',
    shoot: 'Take photo',
    retake: 'Retake',
    use: 'Use this photo',
    mirrorOn: 'Mirror: on',
    mirrorOff: 'Mirror: off',
    device: 'Camera device',
    defaultDevice: 'Default camera',
    deviceN: 'Camera {{n}}',
    switchToImport: 'Import a photo instead',
    retry: 'Try again',
    countdown: 'Countdown',
    off: 'Off',
    seconds: '{{n}}s',
    preview: 'Camera preview',
    capturedPreview: 'Captured photo preview',
    errors: {
      denied: 'Camera permission was denied. Import a photo instead.',
      unavailable: 'No camera was found. Import a photo instead.',
      busy: 'The camera is being used by another app. Close it and try again.',
      unsupported: 'This environment does not support a camera. Import a photo instead.',
      unknown: 'The camera failed to start. Import a photo instead.'
    }
  },
  editor: {
    untitled: 'Untitled photo',
    desktopEditor: 'Desktop editor',
    crop: 'Crop',
    cutout: 'Cutout',
    adjust: 'Adjust',
    pureSignalShort: 'Pure',
    aspect: 'Aspect ratio',
    zoom: 'Zoom',
    rotate: 'Rotate',
    flipH: 'Flip horizontally',
    flipV: 'Flip vertically',
    rotate90: 'Rotate 90°',
    mask: 'Mask',
    square: 'Square',
    circle: 'Circle',
    compareHint: 'Hold Space to compare · Scroll to zoom · Drag to move',
    loadingPreview: 'Loading preview…',
    noPhoto: 'No photo loaded',
    photoPreview: 'Photo preview: {{name}}',
    brushCanvas: 'Brush canvas'
  },
  cutout: {
    title: 'AI cutout',
    enable: 'Enable',
    running: 'Working… {{percent}}% (the model downloads on first use)',
    cancel: 'Cancel',
    run: 'Remove background',
    rerun: 'Run again',
    maskSize: 'Mask {{width}} × {{height}}',
    failed: 'Background removal failed',
    errors: {
      worker: 'The background-removal worker failed. Please try again.',
      unknown: 'Background removal failed. Please try again.'
    },
    brush: 'Brush refinement',
    brushOff: 'Off',
    brushRestore: 'Restore',
    brushErase: 'Erase',
    brushSize: 'Brush size',
    brushHardness: 'Brush hardness',
    brushKeyboardHint: 'Arrow keys move the brush, Enter paints, [ ] changes the size',
    feather: 'Edge feather',
    edgeShift: 'Edge shift',
    background: 'Background',
    backgrounds: {
      transparent: 'Transparent',
      solid: 'Solid',
      gradient: 'Gradient',
      blur: 'Blur',
      original: 'Original',
      image: 'Image'
    },
    backgroundColor: 'Background color',
    gradientFrom: 'Start color',
    gradientTo: 'End color',
    angle: 'Angle',
    blurAmount: 'Blur amount',
    chooseImage: 'Choose background image'
  },
  adjust: {
    filter: 'Filter',
    groups: {
      tone: 'Tone',
      color: 'Color',
      presence: 'Presence',
      detail: 'Detail',
      effects: 'Effects'
    },
    histogram: 'Histogram',
    filters: {
      original: 'Original',
      bright: 'Bright',
      soft: 'Soft',
      warm: 'Warm',
      cool: 'Cool',
      mono: 'Mono',
      comic: 'Comic',
      sketch: 'Sketch',
      halftone: 'Halftone',
      vintage: 'Vintage',
      pixelate: 'Pixelate',
      glitch: 'Glitch',
      emboss: 'Emboss',
      neon: 'Neon',
      oil: 'Oil paint',
      watercolor: 'Watercolor'
    },
    brightness: 'Brightness',
    contrast: 'Contrast',
    saturation: 'Saturation',
    temperature: 'Temperature',
    exposure: 'Exposure',
    highlights: 'Highlights',
    shadows: 'Shadows',
    whites: 'Whites',
    blacks: 'Blacks',
    vibrance: 'Vibrance',
    clarity: 'Clarity',
    dehaze: 'Dehaze',
    texture: 'Texture',
    noiseLuma: 'Noise reduction (luma)',
    noiseColor: 'Noise reduction (color)',
    sharpenMask: 'Sharpening mask',
    curve: 'Curve',
    channels: { rgb: 'RGB', red: 'R', green: 'G', blue: 'B' },
    hsl: 'HSL color',
    colors: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      aqua: 'Aqua',
      blue: 'Blue',
      purple: 'Purple',
      magenta: 'Magenta'
    },
    hue: 'Hue',
    luminance: 'Luminance',
    colorGrade: 'Color grading',
    grade: { shadows: 'Shadows', midtones: 'Midtones', highlights: 'Highlights' },
    sharpen: 'Sharpen',
    smooth: 'Smooth',
    comic: 'Comic',
    lineArt: 'Line art',
    halftone: 'Halftone',
    vintage: 'Vintage film',
    pixelate: 'Pixelate',
    glitch: 'Glitch',
    emboss: 'Emboss',
    neon: 'Neon',
    oilPaint: 'Oil paint',
    watercolor: 'Watercolor',
    resetAll: 'Reset all',
    hint: 'Filters are the base; sliders add on top. Double-click a slider to reset it.'
  },
  export: {
    title: 'Export avatar',
    description: 'Choose a size and format. Output: {{width}} × {{height}} px.',
    format: 'Format',
    quality: 'Quality',
    circular: 'Circular output (transparent PNG)',
    circularHint: 'Circular output always uses transparent PNG.',
    save: 'Save file',
    saving: 'Saving…',
    estimate: 'Estimate file size',
    estimated: 'Estimate: {{size}}',
    customSize: 'Custom size',
    width: 'Width',
    height: 'Height',
    sizeHint: 'Size must be between {{min}}–{{max}} px',
    presets: {
      social: 'Social',
      resume: 'Resume / LinkedIn',
      hires: 'High resolution',
      idPhoto: '2-inch ID photo'
    },
    saved: 'Avatar saved',
    failed: 'Export failed'
  },
  toast: {
    photoLoaded: 'Photo loaded',
    photoLoadFailed: 'Could not load photo',
    fileOpenFailed: 'Could not open file',
    fileReadError: 'Something went wrong while reading the file.',
    backgroundLoadFailed: 'Could not load background image',
    backgroundLoadFailedHint: 'Please check that the file is a valid image.',
    unknownError: 'Something went wrong. Please try again.',
    importStarted: 'Loading photo…'
  },
  errors: {
    EMPTY_FILE: 'The file is empty. Choose another photo.',
    FILE_TOO_LARGE: 'The file is too large. Compress it or choose a smaller file.',
    UNSUPPORTED_TYPE: 'Unsupported file format. Use JPG, PNG, WebP, HEIC or RAW.',
    DECODE_FAILED: 'Could not read the photo. The file may be corrupted.',
    HEIC_DECODE_FAILED:
      'Could not decode the HEIC photo. The file may be corrupted or unsupported.',
    RAW_DECODE_FAILED:
      'Could not decode the RAW file. The camera format may be unsupported or the file corrupted.',
    ENCODE_FAILED: 'Image processing failed. Please try again.'
  },
  draft: {
    saved: 'Your last edit was saved automatically',
    continue: 'Continue editing',
    restart: 'Start over',
    clear: 'Clear local data',
    cleared: 'Local data cleared',
    clearConfirm: 'Clear the local draft and settings?'
  },
  guide: {
    title: 'Three steps to your avatar',
    step1: 'Capture or import a photo',
    step2: 'Crop, remove the background, pick a background',
    step3: 'Choose a size and export',
    dismiss: 'Got it'
  },
  pureSignal: {
    hint: 'PureSignal targets high-ISO noise: keep detail while reducing grain and color speckles.',
    presets: 'Presets',
    presetNames: { light: 'Light', medium: 'Medium', strong: 'Strong' },
    reset: 'Turn denoise off',
    detailHint: 'Denoise first, then fine-tune sharpening and clarity in Adjust.'
  },
  a11y: {
    notificationClose: 'Close notification',
    skipToContent: 'Skip to main content'
  }
}

export default en

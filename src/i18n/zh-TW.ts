const zhTW = {
  common: {
    appName: 'JoySnap',
    tagline: '大頭貼製作工具',
    close: '關閉',
    cancel: '取消',
    backHome: '返回首頁',
    import: '匯入',
    export: '匯出',
    undo: '復原',
    redo: '重做',
    reset: '重設',
    loading: '處理中…'
  },
  ipc: {
    checking: '檢查中…',
    ok: 'IPC 連線正常',
    error: 'IPC 無法連線'
  },
  theme: {
    toDark: '切換為深色模式',
    toLight: '切換為淺色模式'
  },
  language: {
    switchTo: '切換語言',
    zhTW: '繁體中文',
    en: 'English'
  },
  home: {
    title: '拍一張好看的大頭貼',
    subtitle: '拍攝或匯入照片，去背、換背景、微調修圖，一次完成。',
    camera: '使用相機拍攝',
    cameraHint: '倒數計時、鏡像預覽、安全區輔助框',
    import: '匯入照片',
    importHint: '支援 JPG、PNG、WebP、HEIC',
    pickFile: '或從檔案選取…',
    fileInputLabel: '從檔案匯入照片',
    privacy: '所有影像處理都在你的電腦上完成，不會上傳。'
  },
  camera: {
    title: '相機拍攝',
    subtitle: '對準安全區，保持光線充足。',
    starting: '正在啟動相機…',
    shoot: '拍照',
    retake: '重拍',
    use: '使用這張',
    mirrorOn: '鏡像：開',
    mirrorOff: '鏡像：關',
    device: '相機裝置',
    defaultDevice: '預設相機',
    deviceN: '相機 {{n}}',
    switchToImport: '改用匯入照片',
    retry: '重試',
    countdown: '倒數計時',
    off: '關',
    seconds: '{{n}} 秒',
    preview: '相機預覽',
    capturedPreview: '拍攝結果預覽',
    errors: {
      denied: '無法取得相機權限，請改用匯入照片。',
      unavailable: '找不到可用的相機，請改用匯入照片。',
      busy: '相機被其他程式占用，請關閉後重試。',
      unsupported: '此環境不支援相機，請改用匯入照片。',
      unknown: '相機啟動失敗，請改用匯入照片。'
    }
  },
  editor: {
    untitled: '未命名照片',
    desktopEditor: '桌面編輯器',
    crop: '裁切',
    cutout: '去背',
    adjust: '調整',
    aspect: '裁切比例',
    zoom: '縮放',
    rotate: '旋轉',
    flipH: '水平翻轉',
    flipV: '垂直翻轉',
    rotate90: '旋轉 90°',
    mask: '遮罩',
    square: '方形',
    circle: '圓形',
    compareHint: '按住 Space 比較原圖 · 滾輪縮放 · 拖曳移動',
    loadingPreview: '載入預覽…',
    noPhoto: '尚未載入照片',
    photoPreview: '照片預覽：{{name}}',
    brushCanvas: '筆刷畫布'
  },
  cutout: {
    title: 'AI 去背',
    enable: '啟用',
    running: '處理中… {{percent}}%（首次使用需下載模型）',
    cancel: '取消',
    run: '一鍵去背',
    rerun: '重新去背',
    maskSize: '遮罩 {{width}} × {{height}}',
    failed: '去背失敗',
    errors: {
      worker: '去背程序發生錯誤，請再試一次。',
      unknown: '去背失敗，請再試一次。'
    },
    brush: '筆刷微調',
    brushOff: '關閉',
    brushRestore: '還原',
    brushErase: '移除',
    brushSize: '筆刷大小',
    brushHardness: '筆刷硬度',
    brushKeyboardHint: '方向鍵移動筆刷、Enter 塗抹、[ ] 調整大小',
    feather: '邊緣羽化',
    edgeShift: '邊緣位移',
    background: '背景',
    backgrounds: {
      transparent: '透明',
      solid: '純色',
      gradient: '漸層',
      blur: '模糊',
      original: '原圖',
      image: '圖片'
    },
    backgroundColor: '背景顏色',
    gradientFrom: '起始色',
    gradientTo: '結束色',
    angle: '角度',
    blurAmount: '模糊強度',
    chooseImage: '選擇背景圖片'
  },
  adjust: {
    filter: '濾鏡',
    groups: {
      tone: '色調',
      color: '色彩',
      presence: '存在感',
      detail: '細節',
      effects: '特效'
    },
    filters: {
      original: '原圖',
      bright: '明亮',
      soft: '柔和',
      warm: '暖色',
      cool: '冷色',
      mono: '黑白',
      comic: '漫畫',
      sketch: '線稿',
      halftone: '網點',
      vintage: '復古',
      pixelate: '像素化',
      glitch: '故障',
      emboss: '浮雕',
      neon: '霓虹',
      oil: '油畫',
      watercolor: '水彩'
    },
    brightness: '亮度',
    contrast: '對比',
    saturation: '飽和度',
    temperature: '色溫',
    exposure: '曝光',
    highlights: '亮部',
    shadows: '陰影',
    whites: '白色',
    blacks: '黑色',
    vibrance: '自然飽和度',
    clarity: '清晰度',
    dehaze: '去朦朧',
    texture: '紋理',
    sharpen: '銳化',
    smooth: '柔化',
    comic: '漫畫化',
    lineArt: '線條化',
    halftone: '網點',
    vintage: '復古底片',
    pixelate: '像素化',
    glitch: '故障',
    emboss: '浮雕',
    neon: '霓虹',
    oilPaint: '油畫',
    watercolor: '水彩',
    resetAll: '重設全部',
    hint: '濾鏡為基底，滑桿為疊加。雙擊滑桿可重設單項。'
  },
  export: {
    title: '匯出大頭貼',
    description: '選擇尺寸與格式，輸出 {{width}} × {{height}} px。',
    format: '格式',
    quality: '品質',
    circular: '圓形輸出（透明 PNG）',
    circularHint: '圓形輸出固定使用透明 PNG。',
    save: '儲存檔案',
    saving: '儲存中…',
    estimate: '預估檔案大小',
    estimated: '預估：{{size}}',
    customSize: '自訂尺寸',
    width: '寬度',
    height: '高度',
    sizeHint: '尺寸須介於 {{min}}–{{max}} px',
    presets: {
      social: '社群通用',
      resume: '履歷／LinkedIn',
      hires: '高解析',
      idPhoto: '兩吋證件照'
    },
    saved: '已儲存大頭貼',
    failed: '匯出失敗'
  },
  toast: {
    photoLoaded: '已載入照片',
    photoLoadFailed: '無法載入照片',
    fileOpenFailed: '無法開啟檔案',
    fileReadError: '讀取檔案時發生錯誤。',
    backgroundLoadFailed: '無法載入背景圖片',
    backgroundLoadFailedHint: '請確認檔案是有效的圖片。',
    unknownError: '發生未知錯誤，請再試一次。',
    importStarted: '正在載入照片…'
  },
  errors: {
    EMPTY_FILE: '檔案是空的，請選擇其他照片。',
    FILE_TOO_LARGE: '檔案超過 25MB，請先壓縮後再匯入。',
    UNSUPPORTED_TYPE: '不支援這個檔案格式，請使用 JPG、PNG、WebP 或 HEIC。',
    DECODE_FAILED: '無法讀取照片，檔案可能損毀。',
    HEIC_DECODE_FAILED: '無法解碼 HEIC 照片，檔案可能損毀或不受支援。',
    ENCODE_FAILED: '影像處理失敗，請再試一次。'
  },
  draft: {
    saved: '已自動儲存上次的編輯',
    continue: '繼續編輯',
    restart: '重新開始',
    clear: '清除本機資料',
    cleared: '已清除本機資料',
    clearConfirm: '確定要清除本機草稿與設定嗎？'
  },
  guide: {
    title: '三步驟完成大頭貼',
    step1: '拍攝或匯入照片',
    step2: '裁切、去背、換背景',
    step3: '選尺寸並匯出',
    dismiss: '知道了'
  },
  a11y: {
    notificationClose: '關閉通知',
    skipToContent: '跳至主要內容'
  }
}

export type TranslationResources = typeof zhTW

export default zhTW

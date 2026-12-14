const fontLoadTimeout = 2500
const cyrillicAndLatin = 'Аa'
const fallback = 'system-ui, sans-serif'

async function loadFont(specification: string) {
  try {
    const faces = await document.fonts.load(specification, cyrillicAndLatin)
    return faces.length > 0
  } catch {
    return false
  }
}

export async function loadSiteFonts() {
  let textFont = fallback
  let displayFont = fallback

  const loadTextFont = async () => {
    const weights = await Promise.all([
      loadFont('500 18px Montserrat'),
      loadFont('600 18px Montserrat'),
    ])
    if (weights.every(Boolean)) textFont = `"Montserrat", ${fallback}`
  }

  const loadDisplayFont = async () => {
    if (await loadFont('700 50px "Druk Wide Cyr"')) {
      displayFont = `"Druk Wide Cyr", ${fallback}`
    } else if (await loadFont('900 50px Unbounded')) {
      displayFont = `"Unbounded", ${fallback}`
    }
  }

  const fontsReady = Promise.all([loadTextFont(), loadDisplayFont()])
  let deadline: number | undefined
  try {
    await Promise.race([
      fontsReady,
      new Promise<void>((resolve) => {
        deadline = window.setTimeout(resolve, fontLoadTimeout)
      }),
    ])
  } finally {
    window.clearTimeout(deadline)
  }

  const rootStyle = document.documentElement.style
  rootStyle.setProperty('--site-text-font', textFont)
  rootStyle.setProperty('--site-display-font', displayFont)
}

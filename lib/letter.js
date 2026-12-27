// Only a sample belongs in the public repository. The personal letter stays on the server.
const sample = {
  en: [
    'To my family and friends,',
    'Thank you for being here. If you have a favorite memory we shared this year, I’d love to read it on Gena morning.',
    'Melkam Gena!'
  ],
  am: [
    'ለቤተሰቦቼና ለጓደኞቼ፣',
    'እዚህ ስለተገኛችሁ አመሰግናለሁ። ዘንድሮ አብረን ካሳለፍናቸው ጊዜያት አንድ የምትወዱትን ትዝታ ብትጽፉልኝ በገና ጠዋት ሳነበው ደስ ይለኛል።',
    'መልካም ገና!'
  ]
}

export function readLetter(raw) {
  if (!raw) return sample
  const data = JSON.parse(raw)
  for (const key of ['en', 'am']) {
    const paragraphs = data?.[key]
    if (!Array.isArray(paragraphs) || paragraphs.length < 2 ||
        !paragraphs.every(text => typeof text === 'string' && text.trim())) {
      throw new Error('Invalid letter configuration')
    }
  }
  return {en: data.en, am: data.am}
}

export const letter = readLetter(process.env.GENA_LETTER)

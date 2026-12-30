const $ = (selector) => document.querySelector(selector)

for (const radio of document.querySelectorAll('[name=hero-effect]')) {
  radio.addEventListener('change', () => $('#hero').setAttribute('effect', radio.value))
}
// 再読み込み時にブラウザが選択を復元した場合に合わせる
$('#hero').setAttribute('effect', $('[name=hero-effect]:checked').value)

const form = $('#maker')
const defaults = { emoji: '🙏', label: '', burst: '', effect: 'float', amount: '8' }
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

function update() {
  const values = Object.fromEntries(new FormData(form))
  form.elements['amount-text'].value = values.amount
  const button = document.createElement('pray-button')
  const lines = []
  for (const [name, fallback] of Object.entries(defaults)) {
    const value = values[name].trim()
    if (!value || value === fallback) continue
    button.setAttribute(name, value)
    lines.push(`  ${name}="${escape(value)}"`)
  }
  $('#stage').replaceChildren(button)
  $('#code').textContent = lines.length ? `<pray-button\n${lines.join('\n')}\n></pray-button>` : '<pray-button></pray-button>'
}
form.addEventListener('input', update)
form.addEventListener('submit', (event) => event.preventDefault())
update()

$('#copy').addEventListener('click', async (event) => {
  const button = event.currentTarget
  try {
    await navigator.clipboard.writeText($('#code').textContent)
    button.textContent = 'コピーしました'
  } catch {
    button.textContent = 'コピーできませんでした。選択してコピーしてください'
  }
  setTimeout(() => (button.textContent = 'コードをコピー'), 2000)
})

// OS の共有画面を開く。使えないブラウザではリンクをコピーする
$('#share').addEventListener('click', async (event) => {
  const button = event.currentTarget
  const url = 'https://pray.szn.jp/'
  if (navigator.share) {
    await navigator.share({ title: 'pray-button', text: '押すと🙏が湧くボタン', url }).catch(() => {}) // キャンセルも来る
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    button.textContent = 'リンクをコピーしました'
  } catch {
    button.textContent = 'コピーできませんでした'
  }
  setTimeout(() => (button.textContent = 'シェアする'), 2000)
})

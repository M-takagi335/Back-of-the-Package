'use strict';

const byId = (id) => document.getElementById(id);
const templates = [
  { id: 'pantry', name: '食品ラベル', paper: '#f4ecd2', ink: '#292b21', accent: '#465237', line: '#555843', rule: '#c5bea0', tint: '#e7dec0', tag: 'ORIGINAL PRODUCT', font: '"Yu Gothic", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif' },
  { id: 'lab', name: 'ラボ仕様', paper: '#e4f4ef', ink: '#173d42', accent: '#16535d', line: '#407479', rule: '#9bc3c0', tint: '#cde6df', tag: 'PRODUCT DATA SHEET', font: 'system-ui, "Hiragino Kaku Gothic ProN", sans-serif' },
  { id: 'retro', name: 'レトロ商店', paper: '#fbe6c7', ink: '#51291d', accent: '#8b392a', line: '#a6533e', rule: '#d7a790', tint: '#f4d5b3', tag: 'レトロ商店謹製', font: '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", serif' }
];

const fields = {
  basics: [
    ['name', '商品名', '例：ねむけブレンド', 65],
    ['tagline', 'キャッチコピー', '例：毎日眠い人におすすめ', 90],
    ['description', '商品説明', '例：目覚ましを３回止めた朝のために。', 420, true],
    ['amount', '内容量', '例：二度寝２回分', 80]
  ],
  details: [
    ['storage', '保存方法', '例：休日は布団の中で保管してください。', 260, true],
    ['warning', '使用上の注意', '例：空腹時は機嫌が悪くなる場合があります。', 320, true],
    ['maker', '製造者情報', '例：株式会社あと５分', 200, true]
  ]
};

const groups = {
  materials: { title: '原材料名', examples: ['例：睡眠不足', '例：たっぷり'] },
  nutrition: { title: '栄養成分表示', examples: ['例：やる気', '例：3 mg'] },
  custom: { title: '自由記入欄', examples: ['例：お問い合わせ', '例：寝言にて受付中'] }
};

const samples = [
  { name: 'ねむけブレンド', tagline: '毎日眠い人におすすめ。', description: '起床直後のぼんやり感をそのまま封入。二度寝のお供に、目を閉じたままお召し上がりください。', amount: '二度寝２回分', storage: '直射日光と目覚ましを避け、休日は布団の中で保管してください。', warning: '開封後は、あと５分が３０分になる場合があります。', maker: '株式会社あと５分', materials: [{ label: '睡眠不足' }, { label: '面倒くさがり' }, { label: 'やる気', value: '微量' }], nutrition: [{ label: '眠気', value: '98%' }, { label: 'やる気', value: '3 mg' }, { label: '布団への愛', value: '測定不能' }] },
  { name: '返信保留シロップ', tagline: '「あとで返す」を、ひとさじ。', description: '返信の下書きと、送信ボタンを押すまでの長い間をじっくり煮詰めました。', amount: '未送信１２件分', storage: '通知を切って、涼しい受信箱の奥へ。', warning: '既読になると粘度が上がります。', maker: '未送信研究所', materials: [{ label: '考えすぎ' }, { label: '絵文字', value: '２個' }], nutrition: [{ label: '言い訳', value: '42 g' }, { label: '送信力', value: '0 mg' }], custom: [{ label: '推奨ペアリング', value: '返事を待たない友人' }] },
  { name: '月曜のかけら', tagline: '週末の余韻を、ひとかけ。', description: '日曜の夜からこぼれ落ちた「あした休みだったら」を固めました。', amount: '出社１回分', storage: 'カレンダーの赤い日を避けて保管。', warning: '火曜日まで効果が続くことがあります。', maker: '日曜日商店', materials: [{ label: '冷めたコーヒー' }, { label: '週末の余韻' }], nutrition: [{ label: '移動力', value: '2 kcal' }, { label: '帰りたい気持ち', value: '100%' }] }
];

const draft = { materials: [{}], nutrition: [{}], custom: [{}] };
const rowLimit = 12;
let selectedTemplate = 0;
let selectedSample = 0;
let editingStarted = false;
let currentFrame = 0;
let previewVisible = false;

function element(tag, properties = {}) {
  return Object.assign(document.createElement(tag), properties);
}

function field(group, [key, title, placeholder, maxLength, multiline]) {
  const id = 'field-' + key;
  const wrapper = element('div', { className: 'field' });
  const input = element(multiline ? 'textarea' : 'input', {
    id, placeholder, maxLength, value: draft[key] || ''
  });
  if (multiline) input.rows = 2;
  input.addEventListener('input', () => {
    draft[key] = input.value;
    updateDraft();
  });
  wrapper.append(element('label', { htmlFor: id, textContent: title }), input);
  byId(group).append(wrapper);
}

function makeGroup(key, parent) {
  const config = groups[key];
  const section = element('section', { className: 'group' });
  const list = element('div');
  const add = element('button', { type: 'button', className: 'outline add', textContent: '＋ 行を追加' });
  add.setAttribute('aria-label', config.title + 'の行を追加');
  const title = element('h3', { className: 'group-title', textContent: config.title, id: key + '-title' });
  section.setAttribute('aria-labelledby', title.id);
  section.append(title, list, add);
  parent.append(section);

  function renderRows() {
    list.replaceChildren();
    draft[key].forEach((row, index) => {
      const line = element('div', { className: 'row' });
      const inputFields = ['label', 'value'].map((property, column) => {
        const input = element('input', { value: row[property] || '', placeholder: config.examples[column], maxLength: column === 0 ? 45 : 100 });
        input.setAttribute('aria-label', config.title + ' ' + (index + 1) + '行目の' + (column === 0 ? '項目名' : '内容'));
        input.addEventListener('input', () => {
          row[property] = input.value;
          updateDraft();
        });
        return input;
      });
      const remove = element('button', { type: 'button', className: 'outline', textContent: '×' });
      remove.setAttribute('aria-label', config.title + 'の' + (index + 1) + '行目を削除');
      remove.addEventListener('click', () => {
        draft[key].splice(index, 1);
        renderRows();
        const next = list.children[Math.min(index, list.children.length - 1)];
        (next?.querySelector('input') || add).focus();
        updateDraft();
      });
      line.append(...inputFields, remove);
      list.append(line);
    });
    add.disabled = draft[key].length >= rowLimit;
  }

  add.addEventListener('click', () => {
    draft[key].push({});
    renderRows();
    list.lastElementChild.querySelector('input').focus();
  });
  renderRows();
}

function activateTab(tab) {
  document.querySelectorAll('[role="tab"]').forEach((button) => {
    const active = button === tab;
    button.setAttribute('aria-selected', active);
    button.tabIndex = active ? 0 : -1;
    byId(button.getAttribute('aria-controls')).hidden = !active;
  });
}

for (const [group, definitions] of Object.entries(fields)) {
  definitions.forEach((definition) => field(group, definition));
}
makeGroup('materials', byId('ingredients'));
makeGroup('nutrition', byId('ingredients'));
makeGroup('custom', byId('details'));
const tabs = [...document.querySelectorAll('[role="tab"]')];
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    const moves = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 };
    const target = tabs[moves[event.key]];
    if (target) {
      event.preventDefault();
      activateTab(target);
      target.focus();
    }
  });
});

function choices(container, items, createContents, onSelect) {
  return items.map((item, index) => {
    const button = element('button', { type: 'button' });
    button.setAttribute('aria-pressed', index === 0);
    createContents(button, item);
    button.addEventListener('click', () => {
      for (const child of container.children) child.setAttribute('aria-pressed', child === button);
      onSelect(index);
    });
    container.append(button);
    return button;
  });
}

choices(byId('templates'), templates, (button, template) => {
  button.className = 'template';
  const swatch = element('span', { className: 'swatch ' + template.id });
  swatch.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 3; index++) swatch.append(element('i'));
  button.append(swatch, document.createTextNode(template.name));
}, (index) => {
  selectedTemplate = index;
  refresh();
});

choices(byId('sample-buttons'), samples, (button, sample) => {
  button.className = 'outline';
  button.textContent = sample.name;
}, (index) => {
  selectedSample = index;
  refreshSample();
});

function openSamples(open) {
  byId('sample').hidden = !open;
  byId('examples').setAttribute('aria-expanded', open);
  if (open) {
    refreshSample();
    byId('sample-buttons').querySelector('[aria-pressed="true"]').focus();
  } else {
    byId('examples').focus();
  }
}

byId('examples').addEventListener('click', () => openSamples(byId('sample').hidden));
byId('close-sample').addEventListener('click', () => openSamples(false));
byId('sample').addEventListener('keydown', (event) => {
  if (event.key === 'Escape') openSamples(false);
});

const clean = (value) => (value || '').trim();
function visibleRows(data, key) {
  return (data[key] || []).map(({ label, value }) => [clean(label), clean(value)])
    .filter(([label, value]) => label || value);
}
function hasContent(data) {
  return Object.values(data).some((value) => Array.isArray(value)
    ? value.some((row) => clean(row.label) || clean(row.value))
    : clean(value));
}

const measure = document.createElement('canvas').getContext('2d');
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null;
const opening = /^[（「『【〈《［〔｛“‘(]/u;
const closing = /^[、。，．！？）」』】〉》］〕｝：；ー…!?.,:;)]/u;

function wrap(value, maxWidth, font) {
  measure.font = font;
  return value.split(/\r?\n/u).flatMap((paragraph) => {
    const lines = [];
    const characters = segmenter ? Array.from(segmenter.segment(paragraph), (part) => part.segment) : Array.from(paragraph);
    let line = '';
    for (const character of characters) {
      if (line && measure.measureText(line + character).width > maxWidth) {
        const previous = Array.from(line).at(-1);
        if (closing.test(character) && line !== previous) {
          lines.push(line.slice(0, -previous.length));
          line = previous;
        } else if (opening.test(previous) && line !== previous) {
          lines.push(line.slice(0, -previous.length));
          line = previous;
        } else {
          lines.push(line.trimEnd());
          line = '';
        }
      }
      if (line || character !== ' ') line += character;
    }
    lines.push(line.trimEnd());
    return lines;
  });
}

function drawPackage(canvas, data, theme) {
  const width = 540;
  const margin = 29;
  const inner = width - 2 * margin;
  const operations = [];
  const isLab = theme.id === 'lab';
  const isRetro = theme.id === 'retro';
  let y = 27;
  const fill = (x, top, w, h, color) => operations.push((context) => {
    context.fillStyle = color;
    context.fillRect(x, top, w, h);
  });
  const border = (x, top, w, h, color, weight = 1) => operations.push((context) => {
    context.strokeStyle = color;
    context.lineWidth = weight;
    context.strokeRect(x, top, w, h);
  });
  function block(value, maxWidth, size, weight = 500, leading = Math.ceil(size * 1.45), face = theme.font) {
    const font = weight + ' ' + size + 'px ' + face;
    const lines = wrap(value, maxWidth, font);
    return {
      height: lines.length * leading,
      draw(x, top, color = theme.ink, align = 'left') {
        operations.push((context) => {
          context.fillStyle = color;
          context.font = font;
          context.textAlign = align;
          context.textBaseline = 'middle';
          lines.forEach((line, index) => context.fillText(line, x, top + (index + 0.5) * leading, maxWidth));
        });
      }
    };
  }
  function table(rows, top, x, tableWidth, { nutrition = false } = {}) {
    let bottom = top;
    rows.forEach(([label, value], index) => {
      const labelWidth = nutrition ? tableWidth * .58 : tableWidth * .27;
      const padding = 9;
      const hasBoth = Boolean(label && value);
      const first = label && block(label, (hasBoth ? labelWidth : tableWidth) - padding * 2, 15, 700);
      const second = value && block(value, (hasBoth ? tableWidth - labelWidth : tableWidth) - padding * 2, 15);
      const height = Math.max(first?.height || 0, second?.height || 0) + padding * 2;
      if (index > 0) fill(x, bottom, tableWidth, 1, theme.rule);
      if (hasBoth && !nutrition && !isLab) {
        fill(x, bottom + 1, labelWidth, height - 1, theme.tint);
        fill(x + labelWidth, bottom, 1, height, theme.rule);
      }
      first?.draw(x + padding, bottom + padding);
      if (second) second.draw(nutrition ? x + tableWidth - padding : x + (hasBoth ? labelWidth : 0) + padding,
        bottom + padding, theme.ink, nutrition ? 'right' : 'left');
      bottom += height;
    });
    if (!isLab) border(x, top, tableWidth, bottom - top, theme.line);
    else fill(x, bottom, tableWidth, 1, theme.line);
    return bottom;
  }

  if (isLab) {
    fill(margin, y, inner, 29, theme.accent);
    block(theme.tag, inner - 20, 12, 800, 29, 'monospace').draw(margin + 11, y, theme.paper);
    y += 40;
  } else {
    block(theme.tag, inner, 12, 800, 20, isRetro ? theme.font : 'monospace')
      .draw(isRetro ? width / 2 : margin, y, theme.accent, isRetro ? 'center' : 'left');
    y += 22;
  }

  for (const [key, size, weight] of [['name', isRetro ? 46 : 48, 800], ['tagline', 20, 700], ['description', 16, 500]]) {
    const value = clean(data[key]);
    if (!value) continue;
    const text = block(value, inner, size, weight, key === 'name' ? 59 : undefined);
    text.draw(isRetro ? width / 2 : margin, y, key === 'tagline' ? theme.accent : theme.ink, isRetro ? 'center' : 'left');
    y += text.height + (key === 'tagline' ? 9 : 4);
  }

  y += 7;
  fill(margin, y, inner, isRetro ? 3 : 2, theme.accent);
  y += 13;

  const materials = visibleRows(data, 'materials').map(([label, value]) => [label, value].filter(Boolean).join('（') + (label && value ? '）' : '')).join('、');
  const declarations = [
    ['原材料名', materials], ['内容量', clean(data.amount)], ['保存方法', clean(data.storage)],
    ['製造者', clean(data.maker)], ].filter(([, value]) => value).concat(visibleRows(data, 'custom'));

  const nutrition = visibleRows(data, 'nutrition');
  function drawNutrition() {
    const height = 28;
    fill(margin, y, inner, height, theme.accent);
    block('栄養成分表示', inner - 20, 15, 800, height).draw(margin + 10, y, theme.paper);
    y = table(nutrition, y + height, margin, inner, { nutrition: true }) + 12;
  }
  if (isLab && nutrition.length) drawNutrition();
  if (declarations.length) y = table(declarations, y, margin, inner) + 12;
  if (!isLab && nutrition.length) drawNutrition();
  const warning = clean(data.warning);
  if (warning) {
    const title = block('使用上の注意', inner - 18, 14, 800);
    const note = block(warning, inner - 18, 14);
    if (isRetro) fill(margin, y, inner, title.height + note.height + 15, theme.tint);
    else border(margin, y, inner, title.height + note.height + 15, theme.line);
    title.draw(margin + 9, y + 7, theme.accent);
    note.draw(margin + 9, y + title.height + 7);
    y += title.height + note.height + 27;
  }

  y += 3;
  fill(margin, y, inner, 1, theme.line);
  y += 10;
  block('架空商品  /  FICTIONAL PRODUCT', inner - 140, 11, 700).draw(margin, y + 4, theme.accent);
  let barX = width - margin - 110;
  for (const barWidth of [2, 1, 4, 2, 3, 1, 2, 4, 1, 1, 3, 2, 1, 4, 2, 3, 1, 3, 2, 4, 1, 2, 3, 2]) {
    fill(barX, y + 1, barWidth, 20, theme.ink);
    barX += barWidth + 2;
  }
  const height = y + 44;
  if (isRetro) {
    border(10, 10, width - 20, height - 20, theme.line, 2);
    border(15, 15, width - 30, height - 30, theme.rule);
  }
  const scale = Math.min(2, 16000 / height);
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const context = canvas.getContext('2d');
  context.scale(scale, scale);
  context.fillStyle = theme.paper;
  context.fillRect(0, 0, width, height);
  operations.forEach((draw) => draw(context));
  canvas.setAttribute('aria-label', [clean(data.name), clean(data.tagline), clean(data.description),
    ...declarations.flat(), ...nutrition.flat(), warning].filter(Boolean).join('。') || 'パッケージ');
}

function refreshSample() {
  drawPackage(byId('sample-package'), samples[selectedSample], templates[selectedSample]);
}

function updateMobilePreview() {
  const dock = byId('mobile-preview');
  dock.hidden = previewVisible || !hasContent(draft);
  if (dock.hidden) return;
  const full = byId('package');
  const mini = byId('mobile-package');
  const scale = Math.min(72 / full.width, 84 / full.height);
  mini.width = Math.max(1, Math.round(full.width * scale));
  mini.height = Math.max(1, Math.round(full.height * scale));
  mini.getContext('2d').drawImage(full, 0, 0, mini.width, mini.height);
}

function refresh() {
  const canvas = byId('package');
  const filled = hasContent(draft);
  const initial = !editingStarted;
  canvas.hidden = !filled && !initial;
  byId('empty').hidden = !canvas.hidden;
  byId('save').disabled = !filled;
  byId('mode').textContent = initial ? '完成見本' : '編集中';
  if (!canvas.hidden) {
    drawPackage(canvas, initial ? samples[selectedTemplate] : draft, templates[selectedTemplate]);
  }
  byId('dimensions').textContent = filled ? canvas.width + ' × ' + canvas.height + ' px' : '';
  updateMobilePreview();
}

function updateDraft() {
  editingStarted = true;
  byId('status').textContent = '';
  cancelAnimationFrame(currentFrame);
  currentFrame = requestAnimationFrame(refresh);
}

byId('save').addEventListener('click', () => {
  if (!hasContent(draft)) return;
  const canvas = byId('package');
  const status = byId('status');
  drawPackage(canvas, draft, templates[selectedTemplate]);
  const filename = clean(draft.name).replace(/[<>:"/\\|?*\u0000-\u001f]/gu, '_') || 'パッケージ';
  canvas.toBlob((blob) => {
    if (!blob) {
      status.textContent = '画像を作成できませんでした。もう一度お試しください。';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = element('a', { href: url, download: filename + '.png' });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, 'image/png');
});
if (typeof IntersectionObserver === 'function') {
  new IntersectionObserver(([entry]) => {
    previewVisible = entry.isIntersecting;
    updateMobilePreview();
  }).observe(byId('preview'));
}
refresh();

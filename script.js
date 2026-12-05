// =========================================
// スペルブック：呪文（単語・プロンプト・関数）を保存するアプリ
// =========================================

// localStorage（ブラウザの中にある小さな保存箱）で使う名前
const STORAGE_KEY = 'spellbook-spells';

// 系統の表示名
const TYPE_LABELS = {
  word: '📜 単語',
  prompt: '🔮 プロンプト',
  function: '⚙️ 関数',
  other: '✨ その他',
};

// ----- HTMLの部品を取り出しておく -----
const form = document.getElementById('spell-form');
const formTitle = document.getElementById('form-title');
const idInput = document.getElementById('spell-id');
const nameInput = document.getElementById('spell-name');
const typeInput = document.getElementById('spell-type');
const bodyInput = document.getElementById('spell-body');
const noteInput = document.getElementById('spell-note');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const searchInput = document.getElementById('search');
const filterSelect = document.getElementById('filter-type');
const list = document.getElementById('spell-list');
const countText = document.getElementById('count');
const emptyMessage = document.getElementById('empty-message');
const toast = document.getElementById('toast');

// すべての呪文が入る配列（リスト）
let spells = loadSpells();

// =========================================
// 保存と読み込み
// =========================================

// localStorage から呪文を読み込む
function loadSpells() {
  const saved = localStorage.getItem(STORAGE_KEY);

  // 初めて開いたときは、見本の呪文を2つ用意する
  if (saved === null) {
    return createSamples();
  }

  try {
    return JSON.parse(saved); // 文字列 → 配列 に戻す
  } catch (error) {
    console.error('保存データが壊れていたため、空の状態で始めます', error);
    return [];
  }
}

// localStorage に呪文を保存する
function saveSpells() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(spells)); // 配列 → 文字列 にして保存
}

// 見本の呪文
function createSamples() {
  const now = Date.now();
  return [
    {
      id: makeId(),
      name: '要約の呪文',
      type: 'prompt',
      body: '次の文章を、小学生にもわかる言葉で3行に要約してください。\n\n【文章】\n',
      note: '長い記事やメールの内容をざっくり知りたいときに使う',
      favorite: true,
      updatedAt: now,
    },
    {
      id: makeId(),
      name: 'querySelector',
      type: 'function',
      body: "document.querySelector('.class名')",
      note: 'CSSと同じ書き方で、HTMLの部品を1つ取り出すJavaScriptの関数',
      favorite: false,
      updatedAt: now - 1000,
    },
  ];
}

// 呪文ごとに重ならない番号（ID）を作る
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// =========================================
// 画面に表示する
// =========================================

function render() {
  const keyword = searchInput.value.trim().toLowerCase();
  const type = filterSelect.value;

  // 検索と系統で絞り込む
  const visible = spells
    .filter((spell) => type === 'all' || spell.type === type)
    .filter((spell) => {
      if (keyword === '') return true;
      const text = `${spell.name} ${spell.body} ${spell.note}`.toLowerCase();
      return text.includes(keyword);
    })
    // お気に入りを上に、そのあとは新しい順
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt);

  // 一覧を作り直す
  list.innerHTML = '';
  visible.forEach((spell) => {
    list.appendChild(createCard(spell));
  });

  countText.textContent = `全 ${spells.length} 個のうち ${visible.length} 個の呪文を表示中`;

  // 1つも表示されないときのメッセージ
  if (visible.length === 0) {
    emptyMessage.hidden = false;
    emptyMessage.textContent =
      spells.length === 0
        ? 'まだ呪文が記されていません。上のフォームから最初の呪文を書き込みましょう。'
        : '条件に合う呪文が見つかりません。';
  } else {
    emptyMessage.hidden = true;
  }
}

// 呪文1つ分のカードを作る
// ※ 文字は textContent で入れる（innerHTMLだと、入力した <script> などがHTMLとして動いてしまう危険があるため）
function createCard(spell) {
  const li = document.createElement('li');
  li.className = 'spell-card';
  li.dataset.id = spell.id;

  // 上の段：名前・系統・お気に入り
  const head = document.createElement('div');
  head.className = 'card-head';

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = spell.name;

  const badge = document.createElement('span');
  badge.className = `badge ${spell.type}`;
  badge.textContent = TYPE_LABELS[spell.type] || TYPE_LABELS.other;

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = 'fav-btn';
  favBtn.dataset.action = 'favorite';
  favBtn.textContent = spell.favorite ? '★' : '☆';
  favBtn.setAttribute('aria-label', spell.favorite ? 'お気に入りから外す' : 'お気に入りにする');

  head.append(title, badge, favBtn);

  // 本文
  const body = document.createElement('pre');
  body.className = 'card-body';
  body.textContent = spell.body;

  li.append(head, body);

  // メモ（書いてあるときだけ）
  if (spell.note) {
    const note = document.createElement('p');
    note.className = 'card-note';
    note.textContent = spell.note;
    li.appendChild(note);
  }

  // 更新日
  const date = document.createElement('p');
  date.className = 'card-date';
  date.textContent = `記した日：${new Date(spell.updatedAt).toLocaleDateString('ja-JP')}`;
  li.appendChild(date);

  // ボタン
  const actions = document.createElement('div');
  actions.className = 'card-actions';
  actions.append(
    makeButton('📋 コピー', 'copy'),
    makeButton('✒️ 書き直す', 'edit'),
    makeButton('🔥 消し去る', 'delete', 'delete-btn')
  );
  li.appendChild(actions);

  return li;
}

function makeButton(label, action, className = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.action = action;
  if (className) button.className = className;
  return button;
}

// =========================================
// フォーム（追加・編集）
// =========================================

form.addEventListener('submit', (event) => {
  event.preventDefault(); // ページの再読み込みを止める

  const name = nameInput.value.trim();
  const body = bodyInput.value.trim();

  if (name === '' || body === '') {
    showToast('名前と詠唱（本文）を書いてください');
    return;
  }

  const editingId = idInput.value;

  if (editingId) {
    // 編集：同じIDの呪文を書き換える
    const spell = spells.find((s) => s.id === editingId);
    if (spell) {
      spell.name = name;
      spell.type = typeInput.value;
      spell.body = body;
      spell.note = noteInput.value.trim();
      spell.updatedAt = Date.now();
    }
    showToast('✨ 呪文を書き直しました');
  } else {
    // 新規：配列に追加する
    spells.push({
      id: makeId(),
      name: name,
      type: typeInput.value,
      body: body,
      note: noteInput.value.trim(),
      favorite: false,
      updatedAt: Date.now(),
    });
    showToast('✨ 魔導書に記しました');
  }

  saveSpells();
  resetForm();
  render();
});

cancelBtn.addEventListener('click', resetForm);

// フォームを「新規作成」の状態に戻す
function resetForm() {
  form.reset();
  idInput.value = '';
  typeInput.value = 'prompt';
  formTitle.textContent = '✒️ 新しい呪文を書き込む';
  submitBtn.textContent = '魔導書に記す';
  cancelBtn.hidden = true;
}

// 呪文の内容をフォームに入れて「編集」の状態にする
function startEdit(spell) {
  idInput.value = spell.id;
  nameInput.value = spell.name;
  typeInput.value = spell.type;
  bodyInput.value = spell.body;
  noteInput.value = spell.note;
  formTitle.textContent = '✒️ 呪文を書き直す';
  submitBtn.textContent = '書き直しを記す';
  cancelBtn.hidden = false;

  document.getElementById('form-panel').scrollIntoView({ behavior: 'smooth' });
  nameInput.focus({ preventScroll: true });
}

// =========================================
// カードのボタン（コピー・編集・削除・お気に入り）
// 一覧全体で1回だけクリックを受け取り、どのボタンかを見分ける
// =========================================

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const id = button.closest('.spell-card').dataset.id;
  const spell = spells.find((s) => s.id === id);
  if (!spell) return;

  const action = button.dataset.action;

  if (action === 'copy') {
    copyText(spell.body);
  } else if (action === 'edit') {
    startEdit(spell);
  } else if (action === 'delete') {
    if (confirm(`「${spell.name}」を魔導書から消し去りますか？\n（元に戻せません）`)) {
      spells = spells.filter((s) => s.id !== id);
      if (idInput.value === id) resetForm(); // 編集中のものを消したらフォームも戻す
      saveSpells();
      render();
      showToast('🔥 呪文を消し去りました');
    }
  } else if (action === 'favorite') {
    spell.favorite = !spell.favorite;
    saveSpells();
    render();
  }
});

// クリップボードにコピーする
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast('📋 詠唱をコピーしました'))
      .catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

// 古いブラウザなど、上の方法が使えないときの予備のコピー方法
function fallbackCopy(text) {
  const temp = document.createElement('textarea');
  temp.value = text;
  temp.style.position = 'fixed';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  temp.select();
  try {
    document.execCommand('copy');
    showToast('📋 詠唱をコピーしました');
  } catch (error) {
    showToast('コピーできませんでした。本文を選んでコピーしてください');
  }
  document.body.removeChild(temp);
}

// =========================================
// 検索・絞り込み
// =========================================

searchInput.addEventListener('input', render);
filterSelect.addEventListener('change', render);

// =========================================
// 通知（トースト）を少しの間だけ表示する
// =========================================

let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2000);
}

// =========================================
// 最初の表示
// =========================================

saveSpells(); // 見本の呪文もここで保存しておく
render();

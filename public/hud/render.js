const SIL =
  '<svg viewBox="0 0 100 120" aria-hidden="true"><circle cx="50" cy="42" r="22"/><path d="M8 120c0-30 19-50 42-50s42 20 42 50z"/></svg>'
const roles = {
  don: 'Дон',
  mafia: 'Мафия',
  sheriff: 'Шериф',
  civilian: 'Мирный',
  unassigned: 'Мирный',
}
const icons = {
  don: 'don.svg',
  mafia: 'mafia.png',
  sheriff: 'sheriff.svg',
  shot: 'shot.svg',
}
const icon = (key) =>
  Object.hasOwn(icons, key)
    ? `<img src="/hud/` +
      icons[key] +
      `" alt="` +
      (roles[key] || 'Отстрел') +
      `">`
    : ''
const team = (r) =>
  !r ? 'norole' : r === 'don' || r === 'mafia' ? 'black' : 'red'
const color = (r) =>
  r === 'sheriff' ? 'sher' : r === 'don' ? 'don' : r ? team(r) : 'none'
const media = (id) => '/api/v1/images/' + encodeURIComponent(id)
const outcomes = {
  mafia: 'ПОБЕДА МАФИИ',
  civilian: 'ПОБЕДА МИРНЫХ',
  draw: 'НИЧЬЯ',
}
const status = { killed: 'УБИТ', voted: 'ЗАГОЛОСОВАН', removed: 'УДАЛЁН' }
const stage = document.getElementById('stage'),
  q = (s) => stage.querySelector(s),
  row = q('.row')
let scene = null,
  moveT = null,
  flipT = null
const banner = (sc) => {
  const w = q('.wb .win')
  w.className = 'win ' + sc
  w.firstChild.textContent =
    sc === 'red' ? 'ПОБЕДА МИРНЫХ' : sc === 'draw' ? 'НИЧЬЯ' : 'ПОБЕДА МАФИИ'
}
// переходы включаются только на время смены сцены, чтобы ползунки размеров в пульте работали без задержки
function setScene(sc) {
  if (sc === scene) return
  const first = scene === null,
    was = scene
  scene = sc
  const win = sc === 'red' || sc === 'black' || sc === 'draw',
    wb = q('.wb') // экран победы; экраны итогов показываются отдельно (sc-res)
  clearTimeout(moveT)
  clearTimeout(flipT)
  wb.classList.remove('flip')
  if (!first) {
    stage.classList.add('moving')
    moveT = setTimeout(() => stage.classList.remove('moving'), 2200)
  }
  // с одной победы на другую: надпись схлопывается и раскрывается уже в цвете другой команды
  if (win && !first && (was === 'red' || was === 'black')) {
    wb.classList.add('flip')
    flipT = setTimeout(() => {
      banner(sc)
      wb.classList.remove('flip')
    }, 350)
  } else if (win) banner(sc)
  stage.classList.toggle('sc-win', win)
  stage.classList.toggle('sc-res', sc === 'gameres' || sc === 'standings')
}
// название турнира: в игре в правом верхнем углу, на экране победы над надписью по центру
function placeScene(u) {
  const info = q('.info'),
    nb = q('.nights'),
    wb = q('.wb'),
    win = scene !== 'game',
    res = scene === 'gameres' || scene === 'standings'
  const iw = info.offsetWidth,
    ih = info.offsetHeight,
    bh = q('.wb .win').offsetHeight
  const k = Math.max(1.3, u.is * 1.3),
    gap = 40,
    titleH = info.style.display === 'none' ? 0 : ih * k + gap
  // на экранах итогов название наверху, под ним таблица; на экране победы — над надписью в середине
  const room = 1080 - u.mb - u.th - 30,
    top = res ? 36 : Math.max(30, (room - titleH - bh) / 2)
  wb.style.top = top + titleH + 'px'
  q('.resb').style.top = top + titleH + 'px'
  // точка привязки .info — правый верхний угол (right:40px, top:36px)
  info.style.transform = win
    ? `translate(${960 + (iw * k) / 2 - 1880}px,${top - 36}px) scale(${k})`
    : u.is === 1
      ? ''
      : `scale(${u.is})`
  nb.style.transform = win
    ? `translate(-130%,-60px) rotate(-12deg) scale(${u.ns})`
    : u.ns === 1
      ? ''
      : `scale(${u.ns})`
}
const tiles = Array.from({ length: 10 }, (_, i) => {
  const t = document.createElement('article')
  t.innerHTML = `<div class="body"><div class="ph"></div><div class="accent"></div><div class="badge"></div><div class="rp"><span></span></div>
        <div class="bot"><div class="num">${i + 1}</div><div class="nick"><span></span></div></div></div><div class="st"></div><div class="fc"></div><div class="lhp"></div>`
  row.appendChild(t)
  return t
})
const paintNow = (el, p) => {
  el.style.backgroundImage = p ? `url("${p}")` : 'none'
  el.innerHTML = p ? '' : SIL
}
const paint = (el, p) => {
  if (el._p === p) return
  const first = el._p === undefined,
    prev = el._p
  el._p = p
  if (first) {
    paintNow(el, p)
    return
  }
  if (el._swap) {
    clearTimeout(el._swap)
    el._swap = null
    paintNow(el, prev)
  } // прошлая смена ещё идёт: сразу её завершаем
  const id = (el._id = (el._id || 0) + 1)
  const start = () => {
    if (el._id !== id) return // пока фото декодировалось, его уже сменили
    const l = document.createElement('div')
    l.className = 'swap'
    if (p) l.style.backgroundImage = `url("${p}")`
    else {
      l.style.backgroundColor = '#26262c'
      l.innerHTML = SIL
    }
    el.appendChild(l)
    // таймер, а не animationend: в скрытом источнике OBS анимация может не дойти до конца
    el._swap = setTimeout(() => {
      if (p) el.style.backgroundImage = `url("${p}")` // слой снимаем чуть позже, когда под ним уже новое фото
      el._swap = setTimeout(() => {
        el._swap = null
        paintNow(el, p)
      }, 80)
    }, 700)
  }
  // слой запускается только с готовой картинкой, иначе виден кадр без фото
  if (p) {
    const im = new Image()
    im.src = p
    im.decode().then(start, start)
  } else start()
}
function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080)
  stage.style.transform =
    'translate(' +
    (innerWidth - 1920 * k) / 2 +
    'px,' +
    (innerHeight - 1080 * k) / 2 +
    'px) scale(' +
    k +
    ')'
}
fit()
addEventListener('resize', fit)
let clock, received, lastTable, lastBrand
function tick() {
  const ms = clock
    ? clock.remainingMs - (clock.running ? performance.now() - received : 0)
    : 0
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  q('.spk').classList.toggle('on', seconds > 0)
  q('.clk').textContent =
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  tiles.forEach((t, i) =>
    t.classList.toggle('speak', seconds > 0 && clock.speaker === i + 1),
  )
}
setInterval(tick, 120)

function results(data) {
  const table = data.scene === 'standings'
  const all = table ? data.standings || [] : data.players
  const pages = Math.max(1, Math.ceil(all.length / 12))
  const page = Math.min(data.settings.page, pages)
  const rows = table ? all.slice(12 * (page - 1), 12 * page) : all
  const key = JSON.stringify([
    data.scene,
    rows,
    page,
    pages,
    data.outcome,
    data.settings.points,
    data.ci,
  ])
  if (lastTable === key) return
  lastTable = key
  const head = q('.rh'),
    body = q('.rt')
  head.replaceChildren()
  body.replaceChildren()
  if (!table) {
    const title = document.createElement('span')
    title.className =
      'wn ' + (data.outcome === 'draw' ? 'draw' : team(data.outcome))
    title.textContent = outcomes[data.outcome]
    head.append(title)
  }
  if (!rows.length) {
    const msg = document.createElement('div')
    msg.className = 'empty'
    msg.textContent = 'Пока нет результатов'
    body.append(msg)
    return
  }
  const columns = [
    ['#', '56px'],
    ['Игрок', 'minmax(0,1fr)'],
  ]
  if (table) columns.push(['Игр', '120px', 'games'], ['Побед', '120px', 'wins'])
  else if (rows.some((r) => r.role)) columns.push(['Роль', '90px', 'role'])
  if (data.settings.points) {
    if (!table) {
      columns.push(
        ['ЛХ', '84px', 'move'],
        ['Допы', '88px', 'bonus'],
        ['Штраф', '116px', 'penalty'],
      )
      if (data.ci) columns.push(['Ci', '90px', 'ci'])
    }
    columns.push(['Баллы', '112px', 'points'])
  }
  body.style.setProperty('--cols', columns.map((c) => c[1]).join(' '))
  for (const [index, r] of [null, ...rows].entries()) {
    const line = document.createElement('div')
    line.className = r ? 'rr in' : 'rr in hd'
    line.style.animationDelay = index * 42 + 'ms'
    for (const [i, [title, , field]] of columns.entries()) {
      const cell = document.createElement('span')
      if (field === 'role') cell.className = 'role'
      else if (i > 1) cell.className = 'r' + (field === 'points' ? ' sum' : '')
      if (!r) cell.textContent = title
      else if (!i) {
        cell.className = table ? 'pl p' + r.rank : 'ch'
        cell.textContent = table ? r.rank : r.place
      } else if (i === 1) cell.textContent = r.name || '—'
      else if (field === 'role') {
        cell.innerHTML = icon(r.role)
        if (!cell.firstChild && roles[r.role]) {
          cell.setAttribute('role', 'img')
          cell.setAttribute('aria-label', roles[r.role])
        }
      } else if (!table && field !== 'points' && r[field] === 0) {
        cell.classList.add('zero')
        cell.textContent = '–'
      } else {
        cell.textContent =
          r[field]?.toLocaleString('ru-RU', {
            minimumFractionDigits: !table && field === 'points' ? 2 : 0,
            maximumFractionDigits: 3,
          }) ?? '—'
      }
      line.append(cell)
    }
    body.append(line)
  }
  if (pages > 1) {
    const pg = document.createElement('div')
    pg.className = 'pg'
    pg.textContent = page + ' / ' + pages
    body.append(pg)
  }
}

function brand(data) {
  const key = JSON.stringify([data.logo, data.sponsors])
  if (key === lastBrand) return
  lastBrand = key
  const img = q('.info img')
  img.hidden = !data.logo
  if (data.logo) img.src = media(data.logo)
  q('.sponsors').replaceChildren(
    ...(data.sponsors || []).map((id) => {
      const image = new Image()
      image.src = media(id)
      return image
    }),
  )
}
export function render(data) {
  const off = !data || data.scene === 'off'
  stage.hidden = off
  if (off) {
    clock = null
    row.replaceChildren()
    return
  }
  if (!row.children.length) row.append(...tiles)
  const h = data.settings
  const game = data.scene === 'table',
    win = data.scene === 'victory'
  const sc = game
    ? 'game'
    : win
      ? data.outcome === 'draw'
        ? 'draw'
        : team(data.outcome)
      : data.scene === 'result'
        ? 'gameres'
        : 'standings'
  const scale = Math.min(
    1,
    h.height / 208,
    (1920 - 2 * h.side - 9 * h.gap) / 1550,
  )
  for (const [key, value] of Object.entries({
    th: h.height + 'px',
    ts: scale,
    side: h.side + 'px',
    mb: h.bottom + 'px',
    gap: h.gap + 'px',
    red: h.red,
    black: h.black,
    accent: h.red,
  }))
    stage.style.setProperty('--' + key, value)
  q('.spk').style.transform = 'translateX(-50%) scale(' + h.timer / 100 + ')'
  q('.info .t').textContent = data.title
  q('.info .g').hidden = sc === 'gameres'
  q('.info .g').textContent =
    sc === 'standings'
      ? 'Турнирная таблица'
      : [
          data.round && 'Тур ' + data.round,
          data.table && 'Стол ' + data.table,
          'Игра ' + data.number,
          game && 'Круг ' + data.day,
        ]
          .filter(Boolean)
          .join(' · ')
  brand(data)
  setScene(sc)
  placeScene({ th: h.height, mb: h.bottom, is: 1, ns: 1 })
  if (sc === 'standings' || sc === 'gameres') results(data)
  const players = data.players
  const chip = (n) =>
    n
      ? '<span class="chip ' +
        color(players[n - 1]?.role) +
        '">' +
        Number(n) +
        '</span>'
      : '<span class="chip none">×</span>'
  const nights = (data.nights || []).slice()
  while (nights.length && !Object.keys(nights.at(-1)).length) nights.pop()
  const nb = q('.nights')
  nb.classList.toggle('on', nights.length > 0)
  nb.innerHTML = nights.length
    ? ['shot', 'don', 'sheriff']
        .map(
          (key) =>
            '<div class="nr"><span class="ni">' +
            icon(key) +
            '</span>' +
            nights
              .slice(-9)
              .map((n) => chip(n[key]))
              .join('') +
            '</div>',
        )
        .join('')
    : ''
  tiles.forEach((t, i) => {
    const p = players[i] || {}
    const role = p.role
    const winner = win && (sc === 'draw' || team(role) === sc)
    const out = game && p.status !== 'alive'
    t.className =
      'tile team-' +
      team(role) +
      ' r-' +
      (role || 'none') +
      ' s-' +
      p.status +
      (out ? ' out' : '') +
      (game && p.nominated ? ' nom' : '') +
      (game ? '' : winner ? ' winner' : ' loser')
    t.querySelector('.nick span').textContent = p.name || '—'
    paint(t.querySelector('.ph'), p.avatar ? media(p.avatar) : '')
    const badge = t.querySelector('.badge')
    if (badge.dataset.role !== (role || '')) {
      const rp = t.querySelector('.rp')
      clearTimeout(rp.timeout)
      rp.classList.toggle(
        'on',
        !!(game && badge.dataset.role !== undefined && icon(role)),
      )
      rp.firstChild.textContent = roles[role] || ''
      rp.timeout = setTimeout(() => rp.classList.remove('on'), 4000)
      badge.dataset.role = role || ''
      badge.innerHTML = icon(role)
    }
    const state = t.querySelector('.st')
    state.innerHTML = p.status === 'killed' ? icon('shot') : ''
    state.append(status[p.status] || '')
    const fc = t.querySelector('.fc')
    fc.className = 'fc' + (game && p.fouls ? ' on f' + p.fouls : '')
    fc.textContent = p.fouls || ''
    const lh = t.querySelector('.lhp')
    lh.classList.toggle('on', !!p.bestMove?.length)
    lh.innerHTML = p.bestMove
      ? '<span class="lb">ЛХ</span>' + p.bestMove.map(chip).join('')
      : ''
  })
  const wins = tiles.filter((t) => t.classList.contains('winner'))
  const step = tiles[0].offsetWidth + h.gap,
    start = (row.clientWidth - (wins.length * step - h.gap)) / 2
  tiles.forEach((t) => {
    const k = wins.indexOf(t)
    t.style.transform =
      k < 0 ? '' : 'translateX(' + (start + k * step - t.offsetLeft) + 'px)'
  })
  clock = data.clock
  received = performance.now()
  q('.sw').textContent = clock?.speaker
    ? clock.speaker + ' · ' + (players[clock.speaker - 1]?.name || '')
    : ''
  tick()
}

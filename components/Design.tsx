'use client';

import { useEffect, useState } from 'react';
import { ART } from '@/lib/art';
import { freeHour, setHour } from '@/lib/light';
import type { Drop } from '@/lib/types';
import { Icon } from './Icon';
import { useShop } from './Shop';
import { DropWall } from './show/Drop';
import { Prop } from './show/Prop';

const COLOURS = { uz: ['Matn', 'Devor', 'Tugma va qog‘oz', 'Chiroq'], ru: ['Текст', 'Стена', 'Кнопка и бумага', 'Лампа'] };
const SWATCHES = [['text', 'mute', 'faint', 'warn'], ['ground', 'panel', 'seal', 'sheet'], ['pill', 'pill-ink', 'paper', 'ink'], ['lamp', 'lamp-on', 'lamp-edge', 'amber', 'beam', 'halo']];
const LETTERS = ['t-title', 't-scene', 't-7', 't-6', 't-5', 't-4', 't-3', 't-2', 't-1'];
const MOVES = [['d-1', 'ease'], ['d-2', 'ease'], ['d-3', 'ease'], ['d-3', 'drop'], ['d-3', 'spring'], ['d-camera', 'camera']];

/** Every token and part of the shop in one place. The values themselves are in app/tokens.css. */
export function Design() {
  const { lang, products } = useShop();
  const L = (uz: string, ru: string) => (lang === 'ru' ? ru : uz);
  const [hour, setH] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [demo, setDemo] = useState<Drop | null>(null);
  useEffect(() => () => freeHour(), []);
  const shown = hour ?? 13;
  const show = () => setDemo({ at: Date.now() + 6000, title: { uz: 'Yangi kolleksiya (namuna)', ru: 'Новая коллекция (образец)' }, items: products.slice(0, 4) });

  return (
    <div className="design show">
      <header><h1 className="h2">{L('Dizayn tizimi', 'Дизайн-система')}</h1><p className="doc__intro">{L('Sayt shu qismlardan yig‘iladi. Qiymatlar bitta faylda turadi: app/tokens.css.', 'Из этих частей собран сайт. Все значения в одном файле: app/tokens.css.')}</p></header>

      <section>
        <h2>{L('Kun va tun', 'День и ночь')}</h2>
        <label className="design__hour"><span>{L('Soat', 'Час')} <b>{hour === null ? L('hozirgi', 'сейчас') : `${String(Math.floor(shown)).padStart(2, '0')}:${shown % 1 ? '30' : '00'}`}</b></span>
          <input type="range" min={0} max={23.5} step={0.5} value={shown} onChange={(e) => { setH(Number(e.target.value)); setHour(Number(e.target.value)); }} /></label>
        <button type="button" className="text-btn" onClick={() => { setH(null); freeHour(); }}>{L('Hozirgi soatga qaytarish', 'Вернуть текущий час')}</button>
      </section>

      <section>
        <h2>{L('Tokcha', 'Полка')}</h2>
        <ul className="design__props">
          <li><Prop of="cloth" sizes="20vw" /><p>{L('Tinch', 'Спокойная')}</p></li>
          <li><Prop of="phone" sizes="20vw" lit /><p>{L('Tanlangan', 'Выбранная')}</p></li>
          {products[0] && <li><Prop of={products[0]} sizes="20vw" lit /><p>{L('Mahsulot', 'Товар')}</p></li>}
          <li><Prop of="box" sizes="20vw" lit /><p>{L('Quti', 'Коробка')}</p></li>
        </ul>
      </section>

      <section>
        <h2>{L('Ranglar', 'Цвета')}</h2>
        <div className="design__colours">{SWATCHES.map((group, i) => <div key={i}><h3>{COLOURS[lang][i]}</h3><ul>{group.map((c) => <li key={c}><i style={{ background: `var(--${c})` }} />--{c}</li>)}</ul></div>)}</div>
      </section>

      <section>
        <h2>{L('Harflar', 'Шрифт')}</h2>
        <ul className="design__letters">{LETTERS.map((x) => <li key={x}><small>--{x}</small><span style={{ fontSize: `var(--${x})` }}>{L('Javonni bosing', 'Нажмите на полку')} 350 000</span></li>)}</ul>
      </section>

      <section>
        <h2>{L('Tugmalar', 'Кнопки')}</h2>
        <div className="design__row">
          <button type="button" className="pill"><span>{L('Savatga qo‘shish', 'Добавить в корзину')}</span><i><Icon name="bag" size={18} /></i></button>
          <button type="button" className="btn">{L('Asosiy', 'Основная')}</button>
          <button type="button" className="btn btn--line">{L('Ikkinchi', 'Вторая')}</button>
          <button type="button" className="filter-btn"><Icon name="sliders" size={17} />{L('Filtr', 'Фильтр')}</button>
          <button type="button" className="chip" aria-pressed="false">M</button>
          <button type="button" className="chip" aria-pressed="true">L</button>
          <button type="button" className="mini" aria-label={L('Lupa', 'Лупа')}><Icon name="loupe" size={18} /></button>
          <button type="button" className="icon-btn" aria-label={L('Saqlash', 'Сохранить')}><Icon name="heart" /></button>
          <button type="button" className="text-btn">{L('Matnli', 'Текстовая')}</button>
        </div>
        <label className="field design__field"><span>{L('Maydon', 'Поле')}</span><input placeholder={L('Yozing', 'Введите')} /></label>
      </section>

      <section>
        <h2>{L('Harakat', 'Движение')}</h2>
        <button type="button" className="btn btn--line" onClick={() => setRun(run + 1)}>{L('Ko‘rsatish', 'Показать')}</button>
        <ul className="design__moves">{MOVES.map(([d, e], i) => <li key={i}><small>--{d}, --{e}</small><span><i key={run} data-run={run > 0 || undefined} style={{ animationDuration: `calc(var(--${d}) * 2.4)`, animationTimingFunction: `var(--${e})` }} /></span></li>)}</ul>
      </section>

      <section>
        <h2>{L('Buyumlar', 'Предметы')}</h2>
        <ul className="design__props">{(Object.keys(ART) as (keyof typeof ART)[]).filter((a) => a !== 'lid' && a !== 'box').map((a) => <li key={a}><Prop of={a} sizes="20vw" /></li>)}</ul>
      </section>

      <section>
        <h2>{L('Yangi kolleksiya ochilishi', 'Открытие коллекции')}</h2>
        <button type="button" className="btn btn--line" onClick={show}>{L('6 soniyalik namuna', 'Пример на 6 секунд')}</button>
        {demo && <DropWall key={demo.at} drop={demo} as="h2" demo />}
      </section>
    </div>
  );
}

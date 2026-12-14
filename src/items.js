// 物品系统：行囊。目前收纳幻境地图，后续可扩展装备、灵石等（kind 区分）。
const KEY = 'ssfml.items.v1';
export const BAG_CAP = 240;

export class Inventory {
  constructor() {
    this.state = { seq: 1, items: [] };
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 忽略 */ }
    this.onAdd = null;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ } }
  get items() { return this.state.items; }
  list(kind) { return this.state.items.filter((it) => !kind || it.kind === kind); }
  get(uid) { return this.state.items.find((it) => it.uid === uid) || null; }
  /** 放入行囊；满了返回 null */
  add(item) {
    if (this.state.items.length >= BAG_CAP) return null;
    const it = { ...item, uid: this.state.seq++, t: Date.now() };
    this.state.items.push(it);
    this.save();
    this.onAdd?.(it);
    return it;
  }
  remove(uid) {
    const i = this.state.items.findIndex((it) => it.uid === uid);
    if (i < 0) return null;
    const [it] = this.state.items.splice(i, 1);
    this.save();
    return it;
  }
  clear() { this.state.items = []; this.save(); }
}

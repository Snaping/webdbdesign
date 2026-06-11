// ═══════ Event-Driven Store ═══════
import { saveState } from './services/storage.js';

/** @typedef {{ id:string, name:string, type:string, nullable:boolean, primaryKey:boolean }} Field */
/** @typedef {{ id:string, name:string, fields:Field[], x:number, y:number, isJunction:boolean }} Table */
/** @typedef {{ id:string, type:'fk', sourceTableId:string, sourceFieldId:string, targetTableId:string, targetFieldId:string }} FKRelation */
/** @typedef {{ id:string, type:'m2m', tableAId:string, tableBId:string, junctionTableId:string }} M2MRelation */

class Store {
  constructor() {
    /** @type {Table[]} */
    this.tables = [];
    /** @type {(FKRelation|M2MRelation)[]} */
    this.relations = [];
    /** @type {string|null} */
    this.selectedTableId = null;
    /** @type {string|null} */
    this.editingTableId = null;
    this.sqlDialect = 'mysql';

    this._listeners = {};
  }

  // ── Event system ──────────────────────────────────────
  on(event, fn) {
    (this._listeners[event] ||= []).push(fn);
  }

  _emit(event, data) {
    (this._listeners[event] || []).forEach(fn => fn(data));
  }

  // ── Table operations ──────────────────────────────────
  addTable(table) {
    this.tables.push(table);
    this._emit('tables:changed');
    this._persist();
  }

  updateTable(id, updates) {
    const t = this.tables.find(t => t.id === id);
    if (!t) return;
    Object.assign(t, updates);
    this._emit('tables:changed');
    this._persist();
  }

  removeTable(id) {
    this.tables = this.tables.filter(t => t.id !== id);
    this.relations = this.relations.filter(r => {
      if (r.type === 'fk') return r.sourceTableId !== id && r.targetTableId !== id;
      if (r.type === 'm2m') return r.tableAId !== id && r.tableBId !== id && r.junctionTableId !== id;
      return true;
    });
    if (this.selectedTableId === id) this.selectedTableId = null;
    this._emit('tables:changed');
    this._emit('relations:changed');
    this._persist();
  }

  getTable(id) {
    return this.tables.find(t => t.id === id) || null;
  }

  // ── Relation operations ───────────────────────────────
  addRelation(relation) {
    this.relations.push(relation);
    this._emit('relations:changed');
    this._persist();
  }

  removeRelation(id) {
    this.relations = this.relations.filter(r => r.id !== id);
    this._emit('relations:changed');
    this._emit('tables:changed'); // FK badges need re-render
    this._persist();
  }

  getFKRelations() {
    return this.relations.filter(r => r.type === 'fk');
  }

  // ── Selection ─────────────────────────────────────────
  selectTable(id) {
    this.selectedTableId = id;
    this._emit('selection:changed', id);
  }

  // ── Bulk state (import / collab) ──────────────────────
  loadState(tables, relations) {
    this.tables = tables || [];
    this.relations = relations || [];
    this._emit('tables:changed');
    this._emit('relations:changed');
    this._persist();
  }

  getSnapshot() {
    return {
      tables: JSON.parse(JSON.stringify(this.tables)),
      relations: JSON.parse(JSON.stringify(this.relations)),
    };
  }

  // ── Internal ──────────────────────────────────────────
  _persist() {
    saveState({ tables: this.tables, relations: this.relations });
  }
}

export const store = new Store();

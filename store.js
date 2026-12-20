(() => {
  'use strict';

  function decision(row, autoEnabled) {
    return row.decision || (autoEnabled && row.auto === true ? 'auto' : '');
  }

  function merge(existingMap, incomingRows) {
    const added = [];
    const seen = new Set();
    let skipped = 0;
    for (const row of incomingRows) {
      if (existingMap.has(row.id) || seen.has(row.id)) {
        skipped++;
      } else {
        seen.add(row.id);
        added.push(row);
      }
    }
    return { added, skipped };
  }

  function storage(db) {
    // Resolve only after commit. A malformed later row must also roll back earlier puts.
    function transaction(mode, run) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(['rows', 'meta'], mode);
        tx.onabort = () => reject(tx.error || new Error('本地存储事务已取消'));
        try {
          const result = run(tx.objectStore('rows'), tx.objectStore('meta'));
          tx.oncomplete = () => resolve(result?.());
        } catch (error) {
          tx.abort();
          reject(error);
        }
      });
    }

    function load() {
      return transaction('readonly', (rows, meta) => {
        const all = rows.getAll();
        const settings = meta.get('settings');
        return () => ({ rows: all.result, settings: settings.result ?? {} });
      });
    }

    function save(changes, settings) {
      return transaction('readwrite', (rows, meta) => {
        for (const row of changes) rows.put(row);
        if (settings !== undefined) meta.put(settings, 'settings');
      });
    }

    return { load, save, close:()=>db.close() };
  }

  function open(namespace) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('FigureAtlas:' + namespace, 1);
      let blocked = false;
      request.onblocked = () => {
        blocked = true;
        reject(new Error('本地图库正在被其他窗口占用'));
      };
      request.onerror = () => reject(request.error);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('rows', { keyPath: 'id' });
        request.result.createObjectStore('meta');
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) return db.close();
        db.onversionchange = () => db.close();
        resolve(storage(db));
      };
    });
  }

  globalThis.AtlasStore = { open, merge, decision };
})();

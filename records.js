// A game's records (progress, stars, best times) live in a file on the STEMRUSH server, under the
// signed-in account: game_saves/<account>/<game>.json. The browser keeps them only
//   - while signed out: they wait here and move to the account at the next sign-in, and
//   - for the moment a change is on its way to the server (or the server can't be reached); once it
//     arrives, this browser's copy is removed.
import { Account } from './account.js';

/**
 * game: the server's name for it ('fishing', 'diorama', 'well')
 * empty(): a record with nothing in it
 * merge(account, browser): one record from the account's and this browser's (either may be null)
 * onLoad(record): the record changed under the game (signing in or out, another device's progress)
 * legacyKey: where the game used to keep its records in the browser, to carry them over
 */
export function makeRecords(game, { empty, merge, onLoad = () => {}, legacyKey = null }) {
  const KEY = 'records.' + game;
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) { /* private mode: memory only */ } };
  const drop = () => { try { localStorage.removeItem(KEY); } catch (_) { /* fine */ } };
  // the old place is read once: after that its records are here or in the account (not again after signing out)
  if (legacyKey && !localStorage.getItem(KEY + '.moved')) {
    const old = read(legacyKey);
    if (old && read(KEY) === null) keep(old);
    try { localStorage.setItem(KEY + '.moved', '1'); } catch (_) { /* fine */ }
  }
  const R = {
    data: { ...empty(), ...(read(KEY) || {}) },
    /** 'account': kept on the server; 'browser': signed out, kept here; 'waiting': signed in, the server can't be reached yet */
    where: Account.signedIn ? 'waiting' : 'browser',
    ready: null,
    save(d) {
      R.data = d;
      const json = JSON.stringify(d);
      if (json === sent) return;
      keep(d); // until the server has it
      if (R.where === 'account') { clearTimeout(timer); timer = setTimeout(push, 1200); }
    },
    /** send anything still on its way (the page is closing) */
    flush() { if (R.where === 'account' && JSON.stringify(R.data) !== sent) { clearTimeout(timer); push(); } },
  };
  let sent = null, timer = 0, busy = null;
  async function push() {
    const json = JSON.stringify(R.data);
    if (json === sent) { drop(); return; }
    if (await Account.save(game, R.data)) {
      sent = json;
      if (JSON.stringify(R.data) === json) drop();
    } else { R.where = 'waiting'; retry(); }
  }
  function retry() { clearTimeout(retry.t); retry.t = setTimeout(sync, 30000); }
  async function sync() {
    if (busy) return busy;
    busy = (async () => {
      if (!Account.signedIn) {
        // signed out: what's here is a guest's (an account's records left with it)
        const was = R.where; R.where = 'browser'; sent = null;
        if (was !== 'browser') { R.data = { ...empty(), ...(read(KEY) || {}) }; onLoad(R.data); }
        return;
      }
      const name = await Account.check();
      if (name === null) { R.where = 'waiting'; retry(); return; } // the server is away; try again later
      if (!Account.signedIn) return sync();
      const cloud = await Account.load(game), here = read(KEY);
      const d = { ...empty(), ...(merge(cloud, here) || {}) };
      const changed = JSON.stringify(d) !== JSON.stringify(R.data);
      R.data = d; R.where = 'account';
      sent = cloud ? JSON.stringify({ ...empty(), ...cloud }) : null;
      if (changed) onLoad(d);
      if (cloud || here) await push(); // a game never played makes no file
    })().finally(() => { busy = null; });
    return busy;
  }
  R.ready = sync();
  Account.onChange(() => { R.where = Account.signedIn ? 'waiting' : R.where; sync(); });
  addEventListener('pagehide', () => R.flush());
  addEventListener('visibilitychange', () => { if (document.hidden) R.flush(); });
  return R;
}

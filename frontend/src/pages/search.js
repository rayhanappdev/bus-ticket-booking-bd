// Search results with operator/coach/fare filters and sorting.
import { api, queryString } from '../services/api.js';
import { esc, toast } from '../utils/dom.js';
import { loading, emptyState, errorState, tripCard } from '../components/ui.js';
import { searchFormHtml, bindSearchForm } from './home.js';
import { prettyDate } from '../utils/format.js';

export async function searchPage(root, params) {
  root.innerHTML = `<div class="container page"><div class="search-card" style="margin-top:0" id="search-box">${loading()}</div>
    <div id="results" style="margin-top:1.4rem">${loading('Searching buses…')}</div></div>`;
  try {
    const meta = await api.get('/api/meta');
    root.querySelector('#search-box').innerHTML = searchFormHtml(meta.cities, params);
    bindSearchForm(root);
    const filters = { sort: 'departure', maxFare: '', operators: new Set() };
    async function load() {
      const box = root.querySelector('#results');
      box.innerHTML = loading('Searching buses…');
      try {
        const data = await api.get(`/api/trips/search${queryString({
          ...params, sort: filters.sort, maxFare: filters.maxFare,
          operators: [...filters.operators].join(','),
        })}`);
        box.innerHTML = `
          <div class="section-head"><div><h2>${esc(params.from || 'All cities')} → ${esc(params.to || 'All cities')}</h2>
          <p class="muted">${prettyDate(data.journeyDate)} · ${data.count} bus${data.count === 1 ? '' : 'es'} found</p></div></div>
          <div class="filters card">
            <div class="field"><label>Sort by</label><select class="input" id="f-sort">
              ${[['departure', 'Departure time'], ['fare-low', 'Fare: low to high'], ['fare-high', 'Fare: high to low'], ['rating', 'Operator rating']]
                .map(([v, l]) => `<option value="${v}" ${filters.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="field"><label>Max fare (৳)</label><input class="input" id="f-fare" type="number" min="100" step="50" placeholder="Any" value="${esc(filters.maxFare)}" /></div>
            <div class="field grow"><label>Operators</label><div class="operator-checks">
              ${meta.operators.map((o) => `<label><input type="checkbox" value="${esc(o.id)}" ${filters.operators.has(o.id) ? 'checked' : ''} /> ${esc(o.name.split(' ')[0])}</label>`).join('')}
            </div></div>
          </div>
          ${data.trips.length ? data.trips.map(tripCard).join('') : emptyState('No buses found', 'Try another date, coach type or route.')}`;
        box.querySelector('#f-sort').addEventListener('change', (e) => { filters.sort = e.target.value; load(); });
        box.querySelector('#f-fare').addEventListener('change', (e) => { filters.maxFare = e.target.value; load(); });
        box.querySelectorAll('.operator-checks input').forEach((cb) => cb.addEventListener('change', () => {
          cb.checked ? filters.operators.add(cb.value) : filters.operators.delete(cb.value);
          load();
        }));
      } catch (err) { box.innerHTML = errorState(err.message); }
    }
    await load();
  } catch (err) {
    root.querySelector('#results').innerHTML = errorState(err.message);
    toast(err.message, 'error');
  }
}
